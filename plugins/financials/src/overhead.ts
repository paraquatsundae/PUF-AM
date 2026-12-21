/**
 * Fuel and wages are overhead. They are not transactions.
 * Fuel is a rate per planned hectare. The wage pool is split by those hectares.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 4
 */

export type OverheadRates = {
  fuelPricePerL: number;
  fuelLitresPerHa: number;
  wagePool: number;
};

export type OverheadShare = {
  ha: number;
  fuel: number;
  labour: number;
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function overheadShares(
  plans: { blockId: string; plantedHa: number }[],
  rates: OverheadRates
): Map<string, OverheadShare> {
  const haByBlock = new Map<string, number>();
  for (const plan of plans) {
    const ha = Number(plan.plantedHa) || 0;
    if (!(ha > 0)) continue;
    haByBlock.set(plan.blockId, (haByBlock.get(plan.blockId) || 0) + ha);
  }
  let totalHa = 0;
  for (const ha of haByBlock.values()) totalHa += ha;
  const fuelPerHa = (Number(rates.fuelPricePerL) || 0) * (Number(rates.fuelLitresPerHa) || 0);
  const pool = Number(rates.wagePool) || 0;
  const shares = new Map<string, OverheadShare>();
  for (const [blockId, ha] of haByBlock) {
    shares.set(blockId, {
      ha: round2(ha),
      fuel: round2(fuelPerHa * ha),
      labour: totalHa > 0 ? round2((pool * ha) / totalHa) : 0,
    });
  }
  return shares;
}
