export interface BatchRequest {
  scenario?: string;
  payload?: Record<string, unknown>;
}

export interface DegradedSnapshot {
  schemaVersion: string;
  configVersion: string;
  ruleVersion: string;
  configChecksum: string;
  degradedAt: string;
  source: string;
  payload: Record<string, unknown>;
}

export interface DegradationSummary {
  status: 'ok' | 'degraded';
  reason: string;
  appliedRules: string[];
  note?: string;
}

export interface BatchContext {
  batchId: string;
  idempotencyKey: string;
  request: BatchRequest;
  snapshot?: DegradedSnapshot;
  summary?: DegradationSummary;
}

export interface BatchResult {
  scenario: string;
  demand: Record<string, unknown>;
  orderPlan: Record<string, unknown>;
}

export interface BatchResponse {
  batchId: string;
  status: 'SUCCESS' | 'DEDUPLICATED';
  result?: BatchResult;
  snapshot?: DegradedSnapshot;
  summary?: DegradationSummary;
  schemaVersion?: string;
  configVersion?: string;
  ruleVersion?: string;
  configChecksum?: string;
}

export interface DispatchResult {
  deduplicated: boolean;
}
