import { BatchContext, DispatchResult } from '../types';
import { redisClient } from '../infra/redisClient';

const DEDUPE_WINDOW_SECONDS = 300;

export class EventRouter {
  async dispatch(context: BatchContext): Promise<DispatchResult> {
    const dedupeKey = `idempotency:${context.idempotencyKey}`;
    const setResult = await redisClient.set(dedupeKey, context.batchId, {
      NX: true,
      EX: DEDUPE_WINDOW_SECONDS
    });

    return { deduplicated: setResult === null };
  }
}
