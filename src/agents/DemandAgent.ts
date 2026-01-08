export const runDemandAgent = (scenario: string): Record<string, unknown> => {
  return {
    scenario,
    demandScore: 0.82,
    generatedAt: new Date().toISOString()
  };
};
