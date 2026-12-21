import { describe, expect, it } from 'vitest';
import {
  addDrawnZoneToMap,
  reconcilePrescriptionZones,
  zoneAreaHa,
} from './prescriptionMapGeometry';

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

describe('prescriptionMapGeometry', () => {
  it('creates Zone 1 covering paddock', () => {
    const zones = reconcilePrescriptionZones([], paddock);
    expect(zones).toHaveLength(1);
    expect(zones[0].label).toBe('Zone 1');
    expect(zones[0].isPaddockBase).toBe(true);
    expect(zoneAreaHa(zones[0].geojson)).toBeGreaterThan(0);
  });

  it('shrinks Zone 1 when a sub-zone is added', () => {
    const after = addDrawnZoneToMap([], paddock, inner, 'prescription');
    const base = after.find((z) => z.isPaddockBase);
    expect(base).toBeTruthy();
    expect(after.length).toBeGreaterThan(1);
    const baseArea = base ? zoneAreaHa(base.geojson) : 0;
    const paddockArea = zoneAreaHa(paddock);
    expect(baseArea).toBeLessThan(paddockArea);
  });

  it('keeps the colour passed in for a drawn zone', () => {
    const after = addDrawnZoneToMap([], paddock, inner, 'prescription', {
      fill: '#22c55e',
      stroke: '#15803d',
    });
    const drawn = after.find((zone) => !zone.isPaddockBase);
    expect(drawn?.color).toEqual({ fill: '#22c55e', stroke: '#15803d' });
  });

  it('splits overlapping drawn zones into a third zone', () => {
    const overlap: GeoJSON.Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [115.072, -33.918],
          [115.074, -33.918],
          [115.074, -33.916],
          [115.072, -33.916],
          [115.072, -33.918],
        ],
      ],
    };
    const a: GeoJSON.Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [115.071, -33.919],
          [115.0735, -33.919],
          [115.0735, -33.916],
          [115.071, -33.916],
          [115.071, -33.919],
        ],
      ],
    };
    const b: GeoJSON.Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [115.0725, -33.9185],
          [115.076, -33.9185],
          [115.076, -33.9155],
          [115.0725, -33.9155],
          [115.0725, -33.9185],
        ],
      ],
    };
    void overlap;
    let zones = reconcilePrescriptionZones([], paddock);
    zones = addDrawnZoneToMap(zones, paddock, a, 'prescription');
    zones = addDrawnZoneToMap(zones, paddock, b, 'prescription');
    const drawn = zones.filter((z) => !z.isPaddockBase);
    expect(drawn.length).toBeGreaterThanOrEqual(3);
  });
});