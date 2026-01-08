import express from 'express';
import { collectDefaultMetrics, Registry, Counter } from 'prom-client';
import { Coordinator } from './services/Coordinator';
import { DegradationService } from './services/DegradationService';
import { EventRouter } from './services/EventRouter';
import { AgentDAG } from './services/AgentDAG';
import { BatchRequest, BatchResponse } from './types';
import { connectRedis } from './infra/redisClient';

const app = express();
app.use(express.json());

const registry = new Registry();
collectDefaultMetrics({ register: registry });

const batchCounter = new Counter({
  name: 'dscm_batch_requests_total',
  help: 'Total number of batch requests',
  registers: [registry],
  labelNames: ['status'] as const
});

const coordinator = new Coordinator();
const degradationService = new DegradationService();
const eventRouter = new EventRouter();
const agentDag = new AgentDAG();

const batchResults = new Map<string, BatchResponse>();
const idempotencyResults = new Map<string, BatchResponse>();

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.post('/api/v1/batch', async (req, res) => {
  const body = (req.body ?? {}) as BatchRequest;
  const idempotencyKey =
    req.header('Idempotency-Key') ?? `auto-${Date.now()}-${Math.random()}`;

  const context = coordinator.initContext(body, idempotencyKey);
  const { snapshot, summary } = degradationService.loadSnapshot(context);
  context.snapshot = snapshot;
  context.summary = summary;

  const dispatch = await eventRouter.dispatch(context);
  if (dispatch.deduplicated) {
    const cached = idempotencyResults.get(idempotencyKey);
    if (cached) {
      batchCounter.inc({ status: 'deduplicated' });
      return res.json({ ...cached, status: 'DEDUPLICATED' });
    }

    batchCounter.inc({ status: 'deduplicated' });
    return res.status(202).json({
      batchId: context.batchId,
      status: 'DEDUPLICATED'
    });
  }

  const result = agentDag.run(context);
  const response: BatchResponse = {
    batchId: context.batchId,
    status: 'SUCCESS',
    result,
    snapshot,
    summary,
    schemaVersion: snapshot.schemaVersion,
    configVersion: snapshot.configVersion,
    ruleVersion: snapshot.ruleVersion,
    configChecksum: snapshot.configChecksum
  };

  batchResults.set(context.batchId, response);
  idempotencyResults.set(idempotencyKey, response);
  batchCounter.inc({ status: 'success' });

  return res.json(response);
});

app.get('/api/v1/batch/:batchId/result', (req, res) => {
  const batchId = req.params.batchId;
  const result = batchResults.get(batchId);
  if (!result) {
    return res.status(404).json({ message: 'Batch result not found' });
  }

  return res.json(result);
});

app.get('/api/v1/metrics', async (_req, res) => {
  res.set('Content-Type', registry.contentType);
  res.send(await registry.metrics());
});

const port = Number(process.env.PORT ?? 3000);

connectRedis()
  .then(() => {
    app.listen(port, () => {
      console.log(`DSCM MVP backend listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error('Failed to connect to Redis', error);
    process.exit(1);
  });
