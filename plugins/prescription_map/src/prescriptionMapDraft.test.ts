import { describe, expect, it } from 'vitest';
import {
  canSavePrescription,
  draftFromServerMap,
  suggestedRxSaveName,
  zonesAfterMerge,
  zonesAfterRemove,
} from './prescriptionMapDraft';
import type { PrescriptionMapDoc, PrescriptionZone } from './prescriptionMapTypes';

const paddock: GeoJSON.Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [115.07, -33.92],
      [115.08, -33.92],
      [115.08, -33.91],
      [115.07, -33.91],
      [115.07, -33.92],
    ],
  ],
};

const inner: GeoJSON.Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [115.071, -33.919],
      [115.075, -33.919],
      [115.075, -33.915],
      [115.071, -33.915],
      [115.071, -33.919],
    ],
  ],
};

function zone(geo: GeoJSON.Polygon, rate: number, base = false): PrescriptionZone {
  return {
    id: base ? 'base' : 'inner',
    label: base ? 'Zone 1' : 'Zone 2',
    groupId: null,
    rate,
    value: null,
    isPaddockBase: base,
    geojson: geo,
  };
}

function map(zones: PrescriptionZone[]): PrescriptionMapDoc {
  return {
    id: 'pm_1',
    name: 'warranty_summer_knock_04122026',
    folder: 'Rx_maps',
    paddockId: 'warranty',
    kind: 'prescription',
    productLabel: 'Summer Knock',
    rateUnit: 'L/ha',
    productUnit: 'L',
    zones,
    createdAt: '2026-12-04T00:00:00.000Z',
    updatedAt: '2026-12-04T00:00:00.000Z',
  };
}

describe('prescriptionMapDraft', () => {
  it('keeps the paddock base rate when loading a saved map', () => {
    const loaded = draftFromServerMap(map([zone(paddock, 45, true), zone(inner, 80)]), paddock);
    const base = loaded.zones.find((z) => z.isPaddockBase);
    expect(base?.rate).toBe(45);
    expect(loaded.zones.some((z) => z.rate === 80)).toBe(true);
  });

  it('does not delete Zone 1 when other zones are removed', () => {
    const draft = map([zone(paddock, 45, true), zone(inner, 80)]);
    const next = zonesAfterRemove(draft, new Set(['inner', 'base']), paddock);
    expect(next.some((z) => z.isPaddockBase && z.rate === 45)).toBe(true);
    expect(next.some((z) => z.id === 'inner')).toBe(false);
  });

  it('merges ticked zones into one and keeps the first zone colour', () => {
    const other: GeoJSON.Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [115.076, -33.919],
          [115.079, -33.919],
          [115.079, -33.916],
          [115.076, -33.916],
          [115.076, -33.919],
        ],
      ],
    };
    const first = { ...zone(inner, 80), id: 'a', color: { fill: '#e11d48', stroke: '#9f1239' } };
    const second = { ...zone(other, 40), id: 'b', color: { fill: '#22c55e', stroke: '#15803d' } };
    const next = zonesAfterMerge(
      map([zone(paddock, 10, true), first, second]),
      new Set(['a', 'b']),
      paddock
    );
    const drawn = next.filter((item) => !item.isPaddockBase);
    expect(drawn).toHaveLength(1);
    expect(drawn[0].color?.fill).toBe('#e11d48');
    expect(drawn[0].rate).toBe(80);
    expect(drawn[0].geojson.type === 'MultiPolygon' || drawn[0].geojson.type === 'Polygon').toBe(true);
  });

  it('keeps a real map name as the save default', () => {
    expect(suggestedRxSaveName(map([]), 'Warranty')).toBe('warranty_summer_knock_04122026');
  });

  it('refuses save until a prescription has a paddock', () => {
    expect(
      canSavePrescription({
        draft: map([]),
        farmId: 'farm_1',
        canEdit: true,
        paddockReady: false,
      })
    ).toBe(false);
    expect(
      canSavePrescription({
        draft: map([]),
        farmId: 'farm_1',
        canEdit: true,
        paddockReady: true,
      })
    ).toBe(true);
  });
});