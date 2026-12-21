import { describe, expect, it } from 'vitest';
import { defaultRxMapName, slugForRxMapName } from './prescriptionMapNaming';

describe('prescriptionMapNaming', () => {
  it('builds paddock_product_ddmmyyyy', () => {
    const at = new Date(2026, 11, 4);
    expect(defaultRxMapName('Block 18', 'Summer knockdown', at)).toBe(
      'block_18_summer_knockdown_04122026'
    );
  });

  it('slugs awkward paddock names', () => {
    expect(slugForRxMapName('North-West 2')).toBe('north_west_2');
  });
});