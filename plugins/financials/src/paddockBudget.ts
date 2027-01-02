/**
 * Season planning maths: paddock cost, 3x3 yield x price matrix, breakevens,
 * and commodity / farm roll-up. Plan figures only — not the cash book.
 * Plans/FINANCIALS_AND_INPUTS.md Planning
 */
import type { CommodityBudget } from './commodityBudget';
import { findCommodityBudget, pricesComplete } from './commodityBudget';
import type { CropPlan } from './cropPlan';
import { directCostForPlan, type PlanInput } from './planInput';
import type { OverheadShare } from './overhead';
import type { LabourLine } from './labour';

export const YIELD_BANDS = ['low', 'mid', 'high'] as const;
export const PRICE_BANDS = ['low', 'mid', 'high'] as const;
export type YieldBand = (typeof YIELD_BANDS)[number];
export type PriceBand = (typeof PRICE_BANDS)[number];

export type BandTriple = { low: number | null; mid: number | null; high: number | null };

export type MatrixCell = {
  yieldBand: YieldBand;
  priceBand: PriceBand;
  yieldTHa: number | null;
  priceT: number | null;
  tonnes: number | null;
  value: number | null;
  profit: number | null;
};

export type PaddockBudgetRow = {
  planId: string;
  blockId: string;
  blockName: string;
  commodity: string;
  plantedHa: number;
  yields: BandTriple;
  prices: BandTriple;
  directCost: number;
  overhead: number;
  totalCost: number;
  costPerHa: number | null;
  tonnes: BandTriple;
  valueMid: number | null;
  profitMid: number | null;
  profitMidPerHa: number | null;
  breakevenYieldAtMidPrice: number | null;
  breakevenPriceAtMidYield: number | null;
  yieldGap: number | null;
  priceGap: number | null;
  matrix: MatrixCell[][];
  yieldsComplete: boolean;
  pricesComplete: boolean;
};

export type CommodityBudgetRow = {
  commodity: string;
  plantedHa: number;
  totalCost: number;
  costPerHa: number | null;
  yields: BandTriple;
  prices: BandTriple;
  tonnes: BandTriple;
  valueMid: number | null;
  profitMid: number | null;
  breakevenYieldAtMidPrice: number | null;
  breakevenPriceAtMidYield: number | null;
  matrix: MatrixCell[][];
  missingYieldPaddocks: string[];
  pricesComplete: boolean;
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function recorded(value: number | undefined): number | null {
  const n = Number(value);
  return value != null && Number.isFinite(n) && n >= 0 ? n : null;
}

export function yieldTriple(plan: CropPlan): BandTriple {
  return {
    low: recorded(plan.yieldLow),
    mid: recorded(plan.yieldMid),
    high: recorded(plan.yieldHigh),
  };
}

export function priceTriple(row: CommodityBudget | undefined): BandTriple {
  return {
    low: recorded(row?.priceLow),
    mid: recorded(row?.priceMid),
    high: recorded(row?.priceHigh),
  };
}

export function yieldsComplete(yields: BandTriple): boolean {
  return yields.low != null && yields.mid != null && yields.high != null;
}

export function breakevenYield(costPerHa: number | null, priceT: number | null): number | null {
  if (costPerHa == null || priceT == null || !(priceT > 0)) return null;
  return round2(costPerHa / priceT);
}

export function breakevenPrice(costPerHa: number | null, yieldTHa: number | null): number | null {
  if (costPerHa == null || yieldTHa == null || !(yieldTHa > 0)) return null;
  return round2(costPerHa / yieldTHa);
}

export function matrixFor(
  plantedHa: number,
  totalCost: number,
  yields: BandTriple,
  prices: BandTriple
): MatrixCell[][] {
  return YIELD_BANDS.map((yieldBand) =>
    PRICE_BANDS.map((priceBand) => {
      const yieldTHa = yields[yieldBand];
      const priceT = prices[priceBand];
      if (yieldTHa == null || priceT == null || !(plantedHa > 0)) {
        return { yieldBand, priceBand, yieldTHa, priceT, tonnes: null, value: null, profit: null };
      }
      const tonnes = round2(yieldTHa * plantedHa);
      const value = round2(tonnes * priceT);
      return {
        yieldBand,
        priceBand,
        yieldTHa,
        priceT,
        tonnes,
        value,
        profit: round2(value - totalCost),
      };
    })
  );
}

function overheadForPlan(
  plan: CropPlan,
  plans: CropPlan[],
  shares: Map<string, OverheadShare>,
  labourLines: Map<string, LabourLine[]>
): number {
  const blockHa = plans
    .filter((row) => row.blockId === plan.blockId)
    .reduce((sum, row) => sum + (Number(row.plantedHa) || 0), 0);
  const share = blockHa > 0 ? (Number(plan.plantedHa) || 0) / blockHa : 0;
  const fuelLabour = shares.get(plan.blockId);
  const hours = (labourLines.get(plan.blockId) ?? []).reduce((sum, line) => sum + line.cost, 0);
  return round2(((fuelLabour?.fuel ?? 0) + (fuelLabour?.labour ?? 0) + hours) * share);
}

export function paddockBudgetRow(opts: {
  plan: CropPlan;
  plans: CropPlan[];
  inputs: PlanInput[];
  budgets: CommodityBudget[];
  shares: Map<string, OverheadShare>;
  labourLines: Map<string, LabourLine[]>;
  blockName: string;
}): PaddockBudgetRow {
  const { plan } = opts;
  const budget = findCommodityBudget(opts.budgets, plan.crop);
  const yields = yieldTriple(plan);
  const prices = priceTriple(budget);
  const directCost = directCostForPlan(opts.inputs, plan.id);
  const overhead = overheadForPlan(plan, opts.plans, opts.shares, opts.labourLines);
  const totalCost = round2(directCost + overhead);
  const plantedHa = Number(plan.plantedHa) || 0;
  const costPerHa = plantedHa > 0 ? round2(totalCost / plantedHa) : null;
  const tonnes: BandTriple = {
    low: yields.low != null ? round2(yields.low * plantedHa) : null,
    mid: yields.mid != null ? round2(yields.mid * plantedHa) : null,
    high: yields.high != null ? round2(yields.high * plantedHa) : null,
  };
  const valueMid = tonnes.mid != null && prices.mid != null ? round2(tonnes.mid * prices.mid) : null;
  const profitMid = valueMid != null ? round2(valueMid - totalCost) : null;
  const beYield = breakevenYield(costPerHa, prices.mid);
  const bePrice = breakevenPrice(costPerHa, yields.mid);
  return {
    planId: plan.id,
    blockId: plan.blockId,
    blockName: opts.blockName,
    commodity: plan.crop,
    plantedHa,
    yields,
    prices,
    directCost,
    overhead,
    totalCost,
    costPerHa,
    tonnes,
    valueMid,
    profitMid,
    profitMidPerHa: profitMid != null && plantedHa > 0 ? round2(profitMid / plantedHa) : null,
    breakevenYieldAtMidPrice: beYield,
    breakevenPriceAtMidYield: bePrice,
    yieldGap: yields.mid != null && beYield != null ? round2(yields.mid - beYield) : null,
    priceGap: prices.mid != null && bePrice != null ? round2(prices.mid - bePrice) : null,
    matrix: matrixFor(plantedHa, totalCost, yields, prices),
    yieldsComplete: yieldsComplete(yields),
    pricesComplete: pricesComplete(budget),
  };
}

export function commodityBudgetRows(
  paddocks: PaddockBudgetRow[],
  budgets: CommodityBudget[]
): CommodityBudgetRow[] {
  const groups = new Map<string, PaddockBudgetRow[]>();
  for (const row of paddocks) {
    const key = row.commodity.trim();
    if (!key) continue;
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }
  const out: CommodityBudgetRow[] = [];
  for (const [commodity, rows] of groups) {
    const budget = findCommodityBudget(budgets, commodity);
    const prices = priceTriple(budget);
    const missingYieldPaddocks = rows.filter((row) => !row.yieldsComplete).map((row) => row.blockName);
    const ready = rows.filter((row) => row.yieldsComplete);
    const plantedHa = round2(ready.reduce((sum, row) => sum + row.plantedHa, 0));
    const totalCost = round2(rows.reduce((sum, row) => sum + row.totalCost, 0));
    const costPerHa = plantedHa > 0 ? round2(ready.reduce((sum, row) => sum + row.totalCost, 0) / plantedHa) : null;
    const tonnes: BandTriple = {
      low: ready.length ? round2(ready.reduce((sum, row) => sum + (row.tonnes.low ?? 0), 0)) : null,
      mid: ready.length ? round2(ready.reduce((sum, row) => sum + (row.tonnes.mid ?? 0), 0)) : null,
      high: ready.length ? round2(ready.reduce((sum, row) => sum + (row.tonnes.high ?? 0), 0)) : null,
    };
    const yields: BandTriple = {
      low: plantedHa > 0 && tonnes.low != null ? round2(tonnes.low / plantedHa) : null,
      mid: plantedHa > 0 && tonnes.mid != null ? round2(tonnes.mid / plantedHa) : null,
      high: plantedHa > 0 && tonnes.high != null ? round2(tonnes.high / plantedHa) : null,
    };
    const valueMid = tonnes.mid != null && prices.mid != null ? round2(tonnes.mid * prices.mid) : null;
    const profitMid = valueMid != null ? round2(valueMid - totalCost) : null;
    out.push({
      commodity,
      plantedHa: round2(rows.reduce((sum, row) => sum + row.plantedHa, 0)),
      totalCost,
      costPerHa,
      yields,
      prices,
      tonnes,
      valueMid,
      profitMid,
      breakevenYieldAtMidPrice: breakevenYield(costPerHa, prices.mid),
      breakevenPriceAtMidYield: breakevenPrice(costPerHa, yields.mid),
      matrix: matrixFor(plantedHa, totalCost, yields, prices),
      missingYieldPaddocks,
      pricesComplete: pricesComplete(budget),
    });
  }
  return out.sort((a, b) => a.commodity.localeCompare(b.commodity));
}
