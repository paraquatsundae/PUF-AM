import { parsePossiblyStringifiedGeojson } from '../../../src/lib/paddockExclusions';
import type { PrescriptionMapDoc, PrescriptionZone } from './prescriptionMapTypes';
import { DEFAULT_PRODUCT_UNIT } from './prescriptionUnits';
import { parseTraceOverlay } from './traceOverlayRecord';

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out = { ...obj };
  for (const key of Object.keys(out)) {
    if (out[key] === undefined) delete out[key];
  }
  return out;
}

export function parseZoneGeojson(
  raw: unknown
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  const parsed = parsePossiblyStringifiedGeojson(raw);
  if (!parsed || typeof parsed !== 'object') return null;
  const g = parsed as { type?: string };
  if (g.type === 'Polygon' || g.type === 'MultiPolygon') {
    return parsed as GeoJSON.Polygon | GeoJSON.MultiPolygon;
  }
  return null;
}

export function sanitizeZone(zone: PrescriptionZone): PrescriptionZone {
  return stripUndefined({
    ...zone,
    groupId: zone.groupId ?? null,
    rate: zone.rate ?? null,
    value: zone.value ?? null,
  }) as PrescriptionZone;
}

/** Firestore wire shape — geojson is a string (polygon coords are nested arrays). */
export function encodeZoneForFirestore(zone: PrescriptionZone): Record<string, unknown> {
  const clean = sanitizeZone(zone);
  return {
    ...clean,
    geojson: JSON.stringify(zone.geojson),
  };
}

export function decodeZoneFromFirestore(raw: unknown): PrescriptionZone | null {
  if (!raw || typeof raw !== 'object') return null;
  const z = raw as Record<string, unknown>;
  if (typeof z.id !== 'string') return null;
  const geojson = parseZoneGeojson(z.geojson);
  if (!geojson) return null;
  return sanitizeZone({
    id: z.id,
    label: typeof z.label === 'string' ? z.label : 'Zone',
    groupId: typeof z.groupId === 'string' ? z.groupId : null,
    rate: typeof z.rate === 'number' && Number.isFinite(z.rate) ? z.rate : null,
    value: typeof z.value === 'number' && Number.isFinite(z.value) ? z.value : null,
    isPaddockBase: z.isPaddockBase === true,
    color:
      z.color && typeof z.color === 'object' && !Array.isArray(z.color)
        ? (z.color as PrescriptionZone['color'])
        : undefined,
    geojson,
  });
}

const INLINE_ZONE_LIMIT = 200;
const ZONE_PAYLOAD_LIMIT = 900_000;

export function encodePrescriptionMapForFirestore(map: PrescriptionMapDoc): Record<string, unknown> {
  const encodedZones = map.zones.map(encodeZoneForFirestore);
  const payload = JSON.stringify(encodedZones);
  const spill = encodedZones.length >= INLINE_ZONE_LIMIT || payload.length > 700_000;
  if (spill && payload.length >= ZONE_PAYLOAD_LIMIT) {
    throw new Error('This weed map is too large for one farm document. Split the photo set.');
  }
  const wire: Record<string, unknown> = {
    id: map.id,
    name: map.name.trim(),
    folder: map.folder ?? null,
    paddockId: map.paddockId ?? null,
    kind: map.kind,
    productLabel: map.productLabel ?? '',
    rateUnit: map.rateUnit,
    productUnit: map.productUnit ?? DEFAULT_PRODUCT_UNIT,
    zones: spill ? [] : encodedZones,
    createdAt: map.createdAt,
    updatedAt: map.updatedAt,
  };
  if (map.spot === true) wire.spot = true;
  if (spill) wire.zonePayload = payload;
  const overlay = parseTraceOverlay(map.traceOverlay);
  if (overlay) wire.traceOverlay = overlay;
  return wire;
}

export function decodePrescriptionMapFromFirestore(
  data: Record<string, unknown>
): PrescriptionMapDoc | null {
  if (typeof data.id !== 'string') return null;
  let zonesRaw: unknown[] = Array.isArray(data.zones) ? data.zones : [];
  if (typeof data.zonePayload === 'string' && data.zonePayload.trim()) {
    try {
      const parsed = JSON.parse(data.zonePayload) as unknown;
      if (Array.isArray(parsed)) zonesRaw = parsed;
    } catch {
      zonesRaw = [];
    }
  }
  const zones = zonesRaw
    .map((z) => decodeZoneFromFirestore(z))
    .filter((z): z is PrescriptionZone => z != null);
  return {
    id: data.id,
    name: typeof data.name === 'string' ? data.name : 'Prescription map',
    folder: typeof data.folder === 'string' ? data.folder : null,
    paddockId: typeof data.paddockId === 'string' ? data.paddockId : null,
    kind: data.kind === 'reference' ? 'reference' : 'prescription',
    productLabel: typeof data.productLabel === 'string' ? data.productLabel : '',
    rateUnit: typeof data.rateUnit === 'string' ? data.rateUnit : 'kg/ha',
    productUnit:
      data.productUnit === 'L' || data.productUnit === 'kg' || data.productUnit === 't'
        ? data.productUnit
        : DEFAULT_PRODUCT_UNIT,
    spot: data.spot === true,
    traceOverlay: parseTraceOverlay(data.traceOverlay),
    zones,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
  };
}

/** In-memory doc normalized for save (object geojson; encode at write). */
export function sanitizePrescriptionMapForFirestore(map: PrescriptionMapDoc): PrescriptionMapDoc {
  return {
    id: map.id,
    name: map.name.trim(),
    folder: map.folder ?? null,
    paddockId: map.paddockId ?? null,
    kind: map.kind,
    productLabel: map.productLabel ?? '',
    rateUnit: map.rateUnit,
    productUnit: map.productUnit ?? DEFAULT_PRODUCT_UNIT,
    spot: map.spot === true,
    traceOverlay: parseTraceOverlay(map.traceOverlay),
    zones: map.zones.map(sanitizeZone),
    createdAt: map.createdAt,
    updatedAt: map.updatedAt,
  };
}