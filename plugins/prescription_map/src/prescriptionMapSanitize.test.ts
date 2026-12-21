import { describe, expect, it } from 'vitest';
import type { PrescriptionZone } from './prescriptionMapTypes';
import {
  decodePrescriptionMapFromFirestore,
  encodePrescriptionMapForFirestore,
  encodeZoneForFirestore,
  decodeZoneFromFirestore,
} from './prescriptionMapSanitize';

const sampleZone: PrescriptionZone = {
  id: 'z1',
  label: 'Zone 1',
  groupId: null,
  rate: 10,
  value: null,
  isPaddockBase: true,
  geojson: {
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
  },
};

describe('prescriptionMapSanitize', () => {
  it('stringifies geojson for Firestore', () => {
    const encoded = encodeZoneForFirestore(sampleZone);
    expect(typeof encoded.geojson).toBe('string');
    expect(Array.isArray(encoded.geojson)).toBe(false);
  });

  it('round-trips zones through firestore wire format', () => {
    const encoded = encodeZoneForFirestore(sampleZone);
    const decoded = decodeZoneFromFirestore(encoded);
    expect(decoded?.geojson.type).toBe('Polygon');
    expect(decoded?.rate).toBe(10);
  });

  it('round-trips a full map document', () => {
    const wire = encodePrescriptionMapForFirestore({
      id: 'pm_test',
      name: 'test',
      folder: 'Rx_maps',
      paddockId: 'block_1',
      kind: 'prescription',
      productLabel: 'Urea',
      rateUnit: 'kg/ha',
      productUnit: 'kg',
      zones: [sampleZone],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    const decoded = decodePrescriptionMapFromFirestore(wire);
    expect(decoded?.zones).toHaveLength(1);
    expect(decoded?.zones[0].geojson.coordinates).toHaveLength(1);
  });

  it('round-trips a saved trace overlay on a reference map', () => {
    const wire = encodePrescriptionMapForFirestore({
      id: 'pm_ref',
      name: 'Drone trace',
      folder: null,
      paddockId: 'block_1',
      kind: 'reference',
      productLabel: '',
      rateUnit: 'kg/ha',
      productUnit: 'kg',
      zones: [],
      traceOverlay: {
        imageUrl: 'https://example.test/overlay.jpg',
        storagePath: 'farms/farm_1/prescription_maps/pm_ref/overlay.jpg',
        name: 'DJI_0978.JPG',
        opacity: 0.55,
        lat: -33.915,
        lon: 115.075,
        widthM: 120,
        heightM: 80,
        rotationDeg: 12,
      },
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    const decoded = decodePrescriptionMapFromFirestore(wire);
    expect(decoded?.kind).toBe('reference');
    expect(decoded?.traceOverlay?.widthM).toBe(120);
    expect(decoded?.traceOverlay?.rotationDeg).toBe(12);
    expect(decoded?.traceOverlay?.storagePath).toContain('overlay.jpg');
  });
});