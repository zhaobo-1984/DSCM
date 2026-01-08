export const runOrderBuilderAgent = (
  demand: Record<string, unknown>
): Record<string, unknown> => {
  return {
    demand,
    orders: [
      {
        sku: 'SKU-001',
        quantity: 10
      }
    ]
  };
};
