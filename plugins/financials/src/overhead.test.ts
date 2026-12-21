import { describe, expect, it } from 'vitest';
import { overheadShares } from './overhead';

describe('overheadShares', () => {
  it('prices fuel per planned hectare and splits the wage pool by those hectares', () => {
    const shares = overheadShares(
      [
        { blockId: 'north', plantedHa: 10 },
        { blockId: 'south', plantedHa: 4990 },
      ],
      { fuelPricePerL: 2.5, fuelLitresPerHa: 18, wagePool: 260000 }
    );
    expect(shares.get('north')).toEqual({ ha: 10, fuel: 450, labour: 520 });
    expect(shares.get('south')?.labour).toBe(259480);
  });

  it('gives a block nothing when it has no crop plan', () => {
    const shares = overheadShares([], {
      fuelPricePerL: 2.5,
      fuelLitresPerHa: 18,
      wagePool: 260000,
    });
    expect(shares.size).toBe(0);
  });
});
