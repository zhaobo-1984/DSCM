import { BatchContext, BatchResult } from '../types';
import { runScenarioAgent } from '../agents/ScenarioAgent';
import { runDemandAgent } from '../agents/DemandAgent';
import { runOrderBuilderAgent } from '../agents/OrderBuilderAgent';

export class AgentDAG {
  run(context: BatchContext): BatchResult {
    const scenario = runScenarioAgent(context);
    const demand = runDemandAgent(scenario);
    const orderPlan = runOrderBuilderAgent(demand);

    return {
      scenario,
      demand,
      orderPlan
    };
  }
}
