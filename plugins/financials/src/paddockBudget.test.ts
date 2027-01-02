import { describe, expect, it } from 'vitest';
import { commodityBudgetRows, paddockBudgetRow } from './paddockBudget';
import type { CropPlan } from './cropPlan';
import type { CommodityBudget } from './commodityBudget';
import type { PlanInput } from './planInput';

const plan = (partial: Partial<CropPlan> & Pick<CropPlan, 'id' | 'blockId' | 'crop' | 'plantedHa'>): CropPlan => ({
  season: '2027',
  createdAt: '2026-01-01T00:00:00.000Z',
  createdBy: 'u1',
  ...partial,
});

const canolaPrices: CommodityBudget = {
  id: '2027_canola',
  season: '2027',
  commodity: 'Canola',
  priceLow: 600,
  priceMid: 700,
  priceHigh: 800,
  createdAt: '2026-01-01T00:00:00.000Z',
  createdBy: 'u1',
};

describe('paddockBudgetRow', () => {
  it('builds a paddock matrix from that paddock yield and the commodity price', () => {
    const north = plan({
      id: 'p1',
      blockId: 'north',
      crop: 'Canola',
      plantedHa: 10,
      yieldLow: 1,
      yieldMid: 2,
      yieldHigh: 3,
    });
    const inputs: PlanInput[] = [
      {
        id: 'i1',
        season: '2027',
        cropPlanId: 'p1',
        blockId: 'north',
        productName: 'Urea',
        rate: 80,
        rateUnit: 'kg/ha',
        unitPrice: 1,
        priceUnit: 'kg',
        cost: 800,
        createdAt: '2026-01-01T00:00:00.000Z',
        createdBy: 'u1',
      },
    ];
    const row = paddockBudgetRow({
      plan: north,
      plans: [north],
      inputs,
      budgets: [canolaPrices],
      shares: new Map([['north', { ha: 10, fuel: 200, labour: 0 }]]),
      labourLines: new Map(),
      blockName: 'North',
    });
    expect(row.totalCost).toBe(1000);
    expect(row.costPerHa).toBe(100);
    expect(row.tonnes.mid).toBe(20);
    expect(row.valueMid).toBe(14000);
    expect(row.profitMid).toBe(13000);
    expect(row.breakevenYieldAtMidPrice).toBe(0.14);
    expect(row.matrix[1][1].profit).toBe(13000);
    expect(row.matrix[0][0].profit).toBe(5000);
  });
});

describe('commodityBudgetRows', () => {
  it('rolls paddock tonnes up and leaves a blank yield out of the commodity yield', () => {
    const north = paddockBudgetRow({
      plan: plan({
        id: 'p1',
        blockId: 'north',
        crop: 'Canola',
        plantedHa: 10,
        yieldLow: 1,
        yieldMid: 2,
        yieldHigh: 3,
      }),
      plans: [],
      inputs: [],
      budgets: [canolaPrices],
      shares: new Map(),
      labourLines: new Map(),
      blockName: 'North',
    });
    const south = paddockBudgetRow({
      plan: plan({ id: 'p2', blockId: 'south', crop: 'Canola', plantedHa: 10 }),
      plans: [],
      inputs: [],
      budgets: [canolaPrices],
      shares: new Map(),
      labourLines: new Map(),
      blockName: 'South',
    });
    north.totalCost = 1000;
    const [commodity] = commodityBudgetRows([north, south], [canolaPrices]);
    expect(commodity.tonnes.mid).toBe(20);
    expect(commodity.yields.mid).toBe(2);
    expect(commodity.missingYieldPaddocks).toEqual(['South']);
  });
});
