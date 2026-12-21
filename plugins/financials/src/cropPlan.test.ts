import { describe, expect, it } from 'vitest';
import { cropPlanHaOver, type CropPlan } from './cropPlan';

function plan(partial: Partial<CropPlan> & Pick<CropPlan, 'id' | 'blockId' | 'plantedHa'>): CropPlan {
  return {
    season: '2026',
    crop: 'Canola',
    createdAt: '2026-01-01T00:00:00.000Z',
    createdBy: 'u1',
    ...partial,
  };
}

describe('cropPlanHaOver', () => {
  it('allows a split that fits the block and refuses the hectare that overruns it', () => {
    const plans = [plan({ id: 'a', blockId: 'north', plantedHa: 80 })];
    expect(cropPlanHaOver(plans, 'north', 20, 100)).toBeNull();
    const fitted = [...plans, plan({ id: 'b', blockId: 'north', plantedHa: 20 })];
    expect(cropPlanHaOver(fitted, 'north', 30, 100)).toBe(30);
  });

  it('refuses two 80 ha plans on a 100 ha block', () => {
    const plans = [plan({ id: 'a', blockId: 'north', plantedHa: 80 })];
    expect(cropPlanHaOver(plans, 'north', 80, 100)).toBe(60);
  });

  it('refuses any plan on a block with no area', () => {
    expect(cropPlanHaOver([], 'north', 10, 0)).toBe(10);
  });

  it('ignores the plan being edited when checking the remainder', () => {
    const plans = [plan({ id: 'a', blockId: 'north', plantedHa: 80 })];
    expect(cropPlanHaOver(plans, 'north', 90, 100, 'a')).toBeNull();
  });
});
