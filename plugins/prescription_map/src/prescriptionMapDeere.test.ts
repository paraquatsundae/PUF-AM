import { describe, expect, it } from 'vitest';
import * as turf from '@turf/turf';
import type { PrescriptionMapDoc, PrescriptionZone } from './prescriptionMapTypes';
import {
  deereRateFieldName,
  prescriptionMapToDeereFeatureCollection,
  preparePrescriptionZonesForExport,
  signedRingArea,
} from './prescriptionMapDeere';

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
    id: `z_${rate}`,
    label: 'Zone',
    groupId: null,
    rate,
    value: null,
    isPaddockBase: base,
    geojson: geo,
  };
}

describe('prescriptionMapDeere', () => {
  it('maps rate units to Deere DBF column names', () => {
    expect(deereRateFieldName('L/ha')).toBe('L_p_ha');
    expect(deereRateFieldName('kg/ha')).toBe('kg_p_ha');
    expect(deereRateFieldName('t/ha')).toBe('tonnes_p_h');
  });

  it('partitions zones for export (no double-counted paddock base)', () => {
    const map: PrescriptionMapDoc = {
      id: 'pm_1',
      name: 'summer_knock',
      folder: 'Rx_maps',
      paddockId: 'block',
      kind: 'prescription',
      productLabel: 'Summer Knock',
      rateUnit: 'L/ha',
      productUnit: 'L',
      zones: [zone(paddock, 45, true), zone(inner, 80)],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const prepared = preparePrescriptionZonesForExport(map, paddock);
    expect(prepared.length).toBe(2);
    const fc = prescriptionMapToDeereFeatureCollection(map, prepared);
    const rates = fc.features.map((f) => f.properties?.L_p_ha);
    expect(rates).toContain(45);
    expect(rates).toContain(80);
    expect(rates).not.toContain(1);
    expect(rates).not.toContain(2);
    for (const feature of fc.features) {
      const props = feature.properties ?? {};
      expect(Object.keys(props)[0]).toBe('L_p_ha');
      const numeric = Object.entries(props).filter(([, value]) => typeof value === 'number');
      expect(numeric.map(([key]) => key)).toEqual(['L_p_ha']);
    }
    expect(fc.features.every((f) => f.geometry.type === 'Polygon')).toBe(true);
    expect(
      fc.features.every(
        (f) => f.geometry.type === 'Polygon' && f.geometry.coordinates.length === 1
      )
    ).toBe(true);
    const base = fc.features.filter((f) => f.properties?.L_p_ha === 45);
    const inHole = turf.point([115.073, -33.917]);
    const inBase = turf.point([115.0705, -33.9195]);
    expect(base.some((f) => turf.booleanPointInPolygon(inHole, f as GeoJSON.Feature<GeoJSON.Polygon>))).toBe(
      false
    );
    expect(base.some((f) => turf.booleanPointInPolygon(inBase, f as GeoJSON.Feature<GeoJSON.Polygon>))).toBe(
      true
    );
    for (const feature of fc.features) {
      if (feature.geometry.type !== 'Polygon') continue;
      expect(signedRingArea(feature.geometry.coordinates[0])).toBeLessThan(0);
    }
  });
});