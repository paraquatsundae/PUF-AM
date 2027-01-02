/**
 * A planned input on one paddock crop plan.
 * Cost is stored on the line so a later library price does not rewrite the budget.
 * These lines are not financial_transactions.
 * Plans/FINANCIALS_AND_INPUTS.md Planning
 */

export const PLAN_RATE_UNITS = ['kg/ha', 't/ha', 'g/ha', 'L/ha', 'mL/ha'] as const;
export const PLAN_PRICE_UNITS = ['kg', 't', 'g', 'L', 'mL'] as const;

export type PlanRateUnit = (typeof PLAN_RATE_UNITS)[number];
export type PlanPriceUnit = (typeof PLAN_PRICE_UNITS)[number];

export type PlanInput = {
  id: string;
  season: string;
  cropPlanId: string;
  blockId: string;
  productId?: string;
  productName: string;
  rate: number;
  rateUnit: PlanRateUnit;
  unitPrice: number;
  priceUnit: PlanPriceUnit;
  cost: number;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
};

const MASS_IN_GRAMS: Record<string, number> = { g: 1, kg: 1000, t: 1_000_000 };
const VOLUME_IN_ML: Record<string, number> = { mL: 1, L: 1000 };

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function unitOfRate(rateUnit: PlanRateUnit): string {
  return rateUnit.replace('/ha', '');
}

/** Cost of one planned input. Null when the rate unit and price unit cannot convert. */
export function planInputCost(opts: {
  rate: number;
  rateUnit: PlanRateUnit;
  plantedHa: number;
  unitPrice: number;
  priceUnit: PlanPriceUnit;
}): number | null {
  const rate = Number(opts.rate);
  const ha = Number(opts.plantedHa);
  const price = Number(opts.unitPrice);
  if (!(rate >= 0) || !(ha > 0) || !(price >= 0)) return null;
  const rateUnit = unitOfRate(opts.rateUnit);
  const massRate = MASS_IN_GRAMS[rateUnit];
  const massPrice = MASS_IN_GRAMS[opts.priceUnit];
  if (massRate && massPrice) {
    const grams = rate * massRate * ha;
    return round2((grams / massPrice) * price);
  }
  const volRate = VOLUME_IN_ML[rateUnit];
  const volPrice = VOLUME_IN_ML[opts.priceUnit];
  if (volRate && volPrice) {
    const ml = rate * volRate * ha;
    return round2((ml / volPrice) * price);
  }
  return null;
}

export function planInputDocument(row: PlanInput): PlanInput {
  const doc: PlanInput = {
    id: row.id,
    season: row.season,
    cropPlanId: row.cropPlanId,
    blockId: row.blockId,
    productName: row.productName.trim(),
    rate: row.rate,
    rateUnit: row.rateUnit,
    unitPrice: row.unitPrice,
    priceUnit: row.priceUnit,
    cost: row.cost,
    createdAt: row.createdAt,
    createdBy: row.createdBy,
  };
  if (row.productId) doc.productId = row.productId;
  if (row.updatedAt) doc.updatedAt = row.updatedAt;
  return doc;
}

export function inputsForPlan(rows: PlanInput[], cropPlanId: string): PlanInput[] {
  return rows.filter((row) => row.cropPlanId === cropPlanId);
}

export function directCostForPlan(rows: PlanInput[], cropPlanId: string): number {
  return round2(inputsForPlan(rows, cropPlanId).reduce((sum, row) => sum + (Number(row.cost) || 0), 0));
}
