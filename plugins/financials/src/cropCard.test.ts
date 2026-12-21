import { describe, expect, it } from 'vitest';
import { cropCards } from './cropCard';
import type { CropPlan } from './cropPlan';

function plan(partial: Partial<CropPlan> & Pick<CropPlan, 'id' | 'blockId' | 'crop' | 'plantedHa'>): CropPlan {
  return {
    season: '2026',
    createdAt: '2026-01-01T00:00:00.000Z',
    createdBy: 'u1',
    ...partial,
  };
}

describe('cropCards', () => {
  it('prices a crop from the block cost and its planted hectares', () => {
    const cards = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 10 })],
      [{ blockId: 'north', inputs: 1000, revenue: 0, overhead: 0 }]
    );
    expect(cards[0].costPerHa).toBe(100);
    expect(cards[0].marginPerHa).toBe(-100);
    expect(cards[0].unsoldTonnes).toBeNull();
    expect(cards[0].yieldPerHa).toBeNull();
    expect(cards[0].costPerTonne).toBeNull();
    expect(cards[0].averagePrice).toBeNull();
  });

  it('includes overhead and says yield is on planted hectares when harvest is blank', () => {
    const cards = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 10, tonnes: 4 })],
      [{ blockId: 'north', inputs: 0, revenue: 0, overhead: 970 }]
    );
    expect(cards[0]).toMatchObject({
      cost: 970,
      costPerHa: 97,
      yieldPerHa: 0.4,
      yieldOn: 'planted',
      costPerTonne: 242.5,
      marginPerHa: null,
      unsoldTonnes: 4,
      unsoldCost: 970,
    });
  });

  it('uses harvested hectares for yield when they were entered', () => {
    const cards = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 10, harvestedHa: 8, tonnes: 4 })],
      [{ blockId: 'north', inputs: 0, revenue: 0, overhead: 0 }]
    );
    expect(cards[0].yieldPerHa).toBe(0.5);
    expect(cards[0].yieldOn).toBe('harvested');
  });

  it('leaves cost per tonne blank when tonnes are zero', () => {
    const cards = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 10, tonnes: 0 })],
      [{ blockId: 'north', inputs: 100, revenue: 0, overhead: 0 }]
    );
    expect(cards[0].tonnes).toBe(0);
    expect(cards[0].costPerTonne).toBeNull();
    expect(cards[0].yieldPerHa).toBe(0);
  });

  it('splits one block across two crops instead of charging both the full cost', () => {
    const cards = cropCards(
      [
        plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 80 }),
        plan({ id: 'b', blockId: 'north', crop: 'Wheat', plantedHa: 20 }),
      ],
      [{ blockId: 'north', inputs: 1000, revenue: 0, overhead: 0 }]
    );
    expect(cards.find((card) => card.crop === 'Canola')?.cost).toBe(800);
    expect(cards.find((card) => card.crop === 'Wheat')?.cost).toBe(200);
  });

  it('prices sold tonnes from revenue and leaves unsold grain unpriced', () => {
    const cards = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 10, tonnes: 4, soldTonnes: 2 })],
      [{ blockId: 'north', inputs: 0, revenue: 880, overhead: 0 }]
    );
    expect(cards[0].averagePrice).toBe(440);
    expect(cards[0].marginPerHa).toBe(88);
    expect(cards[0].unsoldTonnes).toBe(2);
    expect(cards[0].unsoldCost).toBe(0);
    const unsold = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 10, tonnes: 4 })],
      [{ blockId: 'north', inputs: 0, revenue: 880, overhead: 0 }]
    );
    expect(unsold[0].averagePrice).toBeNull();
    expect(unsold[0].revenue).toBe(880);
    expect(unsold[0].marginPerHa).toBeNull();
  });

  it('puts only the sold share of cost into the margin', () => {
    const cards = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Canola', plantedHa: 10, tonnes: 4, soldTonnes: 2 })],
      [{ blockId: 'north', inputs: 970, revenue: 880, overhead: 0 }]
    );
    expect(cards[0].marginPerHa).toBe(39.5);
    expect(cards[0].unsoldCost).toBe(485);
  });

  it('keeps the cost of unsold tonnes out of the margin', () => {
    const cards = cropCards(
      [plan({ id: 'a', blockId: 'north', crop: 'Wheat', plantedHa: 10, tonnes: 4, soldTonnes: 0 })],
      [{ blockId: 'north', inputs: 4550, revenue: 0, overhead: 0 }]
    );
    expect(cards[0].marginPerHa).toBe(0);
    expect(cards[0].unsoldTonnes).toBe(4);
    expect(cards[0].unsoldCost).toBe(4550);
  });

  it('does not put a block with no crop plan onto a card', () => {
    expect(
      cropCards([], [{ blockId: 'north', inputs: 1000, revenue: 500, overhead: 0 }])
    ).toEqual([]);
  });
});
