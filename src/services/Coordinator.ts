import { BatchContext, BatchRequest } from '../types';
import { randomUUID } from 'crypto';

export class Coordinator {
  initContext(request: BatchRequest, idempotencyKey: string): BatchContext {
    return {
      batchId: `batch_${Date.now()}_${randomUUID().slice(0, 8)}`,
      idempotencyKey,
      request
    };
  }
}
