import { describe, expect, it } from 'vitest';
import { isHandDrawnMap } from '../../prescription_map/src/prescriptionMapLibrary';
import { encodePrescriptionMapForFirestore } from '../../prescription_map/src/prescriptionMapSanitize';
import { buildWeedPrescription } from './buildWeedPrescription';
import { bandForArea, DEFAULT_WEED_BANDS } from './weedBands';
import { areaM2FromPixels, groundSampleDistanceM, pixelOffsetToEnu } from './weedGround';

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

function weed(area: number, lon: number, lat: number): {
  areaM2: number;
  geometry: GeoJSON.Polygon;
} {
  const d = 0.00001;
  return {
    areaM2: area,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [lon, lat],
          [lon + d, lat],
          [lon + d, lat + d],
          [lon, lat + d],
          [lon, lat],
        ],
      ],
    },
  };
}

describe('weed RX', () => {
  it('assigns size bands on the stated edges', () => {
    expect(bandForArea(0.019, DEFAULT_WEED_BANDS)?.id).toBe('b1');
    expect(bandForArea(0.02, DEFAULT_WEED_BANDS)?.id).toBe('b2');
    expect(bandForArea(0.05, DEFAULT_WEED_BANDS)?.id).toBe('b3');
    expect(bandForArea(1, DEFAULT_WEED_BANDS)?.id).toBe('b3');
  });

  it('converts pixel area with the same GSD as the photo job', () => {
    const gsd = groundSampleDistanceM(30, 8.8, 6.3, 4000);
    expect(gsd).toBeCloseTo((6.3 / 8.8) * (30 / 4000));
    expect(areaM2FromPixels(100, gsd)).toBeCloseTo(100 * gsd * gsd);
    const east = pixelOffsetToEnu(10, 0, 0.1, 0);
    expect(east.eastM).toBeCloseTo(1);
    expect(east.northM).toBeCloseTo(0);
  });

  it('keeps weed zones and covers the rest of the paddock at the blanket rate', () => {
    const map = buildWeedPrescription({
      id: 'pm_weed',
      name: 'weeds',
      paddockId: 'block',
      rateUnit: 'L/ha',
      bands: DEFAULT_WEED_BANDS,
      paddock,
      blanketRate: 5,
      features: [
        weed(0.01, 115.075, -33.915),
        weed(0.03, 115.075, -33.915),
        weed(0.2, 116, -34),
      ],
      now: '2026-12-07T00:00:00.000Z',
    });
    expect(map.spot).toBe(true);
    expect(map.folder).toBe('Weed_rx');
    expect(isHandDrawnMap(map)).toBe(false);
    const blanket = map.zones.find((zone) => zone.isPaddockBase);
    expect(blanket?.rate).toBe(5);
    expect(blanket?.label).toBe('Blanket');
    expect(map.zones.filter((zone) => !zone.isPaddockBase).map((zone) => zone.rate)).toEqual([30, 60]);
    const wire = encodePrescriptionMapForFirestore(map);
    expect(wire.spot).toBe(true);
    expect(Array.isArray(wire.zones)).toBe(true);
  });
});