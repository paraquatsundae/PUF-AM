import { describe, expect, it } from 'vitest';
import { planInputCost } from './planInput';

describe('planInputCost', () => {
  it('prices 2 L/ha of a $4/L product on 10 ha at $80', () => {
    expect(
      planInputCost({ rate: 2, rateUnit: 'L/ha', plantedHa: 10, unitPrice: 4, priceUnit: 'L' })
    ).toBe(80);
  });

  it('converts a tonne price to a kilogram rate', () => {
    expect(
      planInputCost({ rate: 80, rateUnit: 'kg/ha', plantedHa: 10, unitPrice: 700, priceUnit: 't' })
    ).toBe(560);
  });

  it('refuses a mass rate against a litre price', () => {
    expect(
      planInputCost({ rate: 2, rateUnit: 'kg/ha', plantedHa: 10, unitPrice: 4, priceUnit: 'L' })
    ).toBeNull();
  });
});
