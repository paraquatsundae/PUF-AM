import { describe, expect, it } from 'vitest';
import { zoneProductTotal } from './prescriptionUnits';

describe('zoneProductTotal', () => {
  it('multiplies rate × ha in litres', () => {
    expect(zoneProductTotal(120, 10.5, 'L/ha', 'L')).toBe(1260);
  });

  it('converts kg/ha totals to tonnes', () => {
    expect(zoneProductTotal(100, 10, 'kg/ha', 't')).toBe(1);
  });

  it('keeps kg when product unit is kg', () => {
    expect(zoneProductTotal(50, 20, 'kg/ha', 'kg')).toBe(1000);
  });

  it('does not convert L to kg', () => {
    expect(zoneProductTotal(10, 5, 'L/ha', 'kg')).toBeNull();
  });
});