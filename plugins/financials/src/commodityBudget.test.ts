import { describe, expect, it } from 'vitest';
import { commodityBudgetId, findCommodityBudget, pricesComplete } from './commodityBudget';

describe('commodityBudget', () => {
  it('matches a commodity without caring about case', () => {
    const rows = [
      {
        id: '2027_canola',
        season: '2027',
        commodity: 'Canola',
        priceLow: 1,
        priceMid: 2,
        priceHigh: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
        createdBy: 'u1',
      },
    ];
    expect(findCommodityBudget(rows, ' canola ')?.id).toBe('2027_canola');
    expect(pricesComplete(rows[0])).toBe(true);
    expect(commodityBudgetId('2027', 'Canola')).toBe('2027_canola');
  });
});
