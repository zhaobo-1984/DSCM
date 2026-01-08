import { BatchContext, DegradedSnapshot, DegradationSummary } from '../types';

export class DegradationService {
  loadSnapshot(context: BatchContext): { snapshot: DegradedSnapshot; summary: DegradationSummary } {
    const snapshot: DegradedSnapshot = {
      schemaVersion: '1.0.0',
      configVersion: '2024.06.01',
      ruleVersion: '2024.06.01',
      configChecksum: 'mock-checksum',
      degradedAt: new Date().toISOString(),
      source: 'mock',
      payload: {
        scenario: context.request.scenario ?? 'default',
        fallback: true
      }
    };

    const summary: DegradationSummary = {
      status: 'ok',
      reason: 'snapshot loaded',
      appliedRules: ['mock-rule']
    };

    return { snapshot, summary };
  }
}
