import { describe, expect, it } from 'vitest';
import { compareReferenceMaps } from './prescriptionMapCompare';
import type { PrescriptionZone } from './prescriptionMapTypes';

const square = (
  id: string,
  value: number,
  minLng: number,
  minLat: number
): PrescriptionZone => ({
  id,
  label: id,
  groupId: null,
  rate: null,
  value,
  geojson: {
    type: 'Polygon',
    coordinates: [
      [
        [minLng, minLat],
        [minLng + 0.001, minLat],
        [minLng + 0.001, minLat + 0.001],
        [minLng, minLat + 0.001],
        [minLng, minLat],
      ],
    ],
  },
});

describe('compareReferenceMaps', () => {
  it('returns intersection when A is high and B is low on overlapping squares', () => {
    const a = [square('a1', 0.9, 115.07, -33.92)];
    const b = [square('b1', 1.5, 115.0702, -33.9202)];
    const diff = compareReferenceMaps(a, b, { mapAHighMin: 0.8, mapBLowMax: 2 });
    expect(diff.length).toBeGreaterThan(0);
  });

  it('returns empty when thresholds do not match', () => {
    const a = [square('a1', 0.2, 115.07, -33.92)];
    const b = [square('b1', 5, 115.07, -33.92)];
    const diff = compareReferenceMaps(a, b, { mapAHighMin: 0.8, mapBLowMax: 2 });
    expect(diff).toEqual([]);
  });
});