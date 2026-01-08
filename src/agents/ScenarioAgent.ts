import { BatchContext } from '../types';

export const runScenarioAgent = (context: BatchContext): string => {
  return context.request.scenario ?? 'default';
};
