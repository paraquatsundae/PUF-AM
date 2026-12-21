import shp from 'shpjs';
import type { PrescriptionZone } from './prescriptionMapTypes';
import { newZoneId } from './prescriptionMapTypes';
import { DEFAULT_PRODUCT_UNIT, DEFAULT_RATE_UNIT, productUnitFromRateUnit } from './prescriptionUnits';
import { zoneColorForIndex } from './prescriptionZoneColors';

function geometryFromFeature(
  feature: GeoJSON.Feature
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  const g = feature.geometry;
  if (!g) return null;
  if (g.type === 'Polygon' || g.type === 'MultiPolygon') return g;
  return null;
}

function readNumber(props: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const v = props[key];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

function readString(props: Record<string, unknown>, keys: string[], fallback: string): string {
  for (const key of keys) {
    const v = props[key];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return fallback;
}

export function zonesFromFeatureCollection(
  fc: GeoJSON.FeatureCollection,
  prefix = 'Imported'
): PrescriptionZone[] {
  const zones: PrescriptionZone[] = [];
  let i = 0;
  for (const feature of fc.features) {
    const geom = geometryFromFeature(feature);
    if (!geom) continue;
    i += 1;
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    zones.push({
      id: newZoneId(),
      label: readString(props, ['LABEL', 'label', 'NAME', 'name'], `${prefix} ${i}`),
      groupId: readString(props, ['GROUP_ID', 'groupId', 'GROUP'], '') || null,
      rate: readNumber(props, [
        'L_p_ha',
        'kg_p_ha',
        'tonnes_p_h',
        'RxRate',
        'RATE',
        'rate',
        'Rate',
        'APPLRATE',
        'VR',
      ]),
      value: readNumber(props, ['VALUE', 'value', 'YIELD', 'BIOMASS']),
      isPaddockBase: false,
      color: zoneColorForIndex(i - 1),
      geojson: geom,
    });
  }
  return zones;
}

export async function parseGeoJsonText(text: string): Promise<{
  zones: PrescriptionZone[];
  productLabel: string;
  rateUnit: string;
  productUnit: import('./prescriptionUnits').ProductAmountUnit;
}> {
  const parsed = JSON.parse(text) as GeoJSON.GeoJSON;
  let fc: GeoJSON.FeatureCollection;
  if (parsed.type === 'FeatureCollection') {
    fc = parsed;
  } else if (parsed.type === 'Feature') {
    fc = { type: 'FeatureCollection', features: [parsed] };
  } else {
    fc = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: parsed }],
    };
  }
  return {
    zones: zonesFromFeatureCollection(fc),
    productLabel: '',
    rateUnit: DEFAULT_RATE_UNIT,
    productUnit: DEFAULT_PRODUCT_UNIT,
  };
}

export async function parseShapefileBuffer(buffer: ArrayBuffer): Promise<{
  zones: PrescriptionZone[];
  productLabel: string;
  rateUnit: string;
  productUnit: import('./prescriptionUnits').ProductAmountUnit;
}> {
  const parsed = await shp(buffer);
  const collection = Array.isArray(parsed)
    ? ({ type: 'FeatureCollection', features: parsed } as GeoJSON.FeatureCollection)
    : (parsed as GeoJSON.FeatureCollection);
  const product =
    collection.features[0]?.properties &&
    readString(collection.features[0].properties as Record<string, unknown>, ['PRODUCT', 'product'], '');
  const rateUnit =
    collection.features[0]?.properties &&
    readString(collection.features[0].properties as Record<string, unknown>, ['RATEUNIT', 'UNIT'], DEFAULT_RATE_UNIT);
  const productUnitRaw =
    collection.features[0]?.properties &&
    readString(collection.features[0].properties as Record<string, unknown>, ['PRODUNIT'], '');
  const productUnit =
    productUnitRaw === 'L' || productUnitRaw === 'kg' || productUnitRaw === 't'
      ? productUnitRaw
      : productUnitFromRateUnit(rateUnit || DEFAULT_RATE_UNIT);
  return {
    zones: zonesFromFeatureCollection(collection),
    productLabel: product,
    rateUnit: rateUnit || DEFAULT_RATE_UNIT,
    productUnit,
  };
}

export async function readImportFile(file: File): Promise<{
  zones: PrescriptionZone[];
  productLabel: string;
  rateUnit: string;
  productUnit: import('./prescriptionUnits').ProductAmountUnit;
}> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.geojson') || lower.endsWith('.json')) {
    const text = await file.text();
    return parseGeoJsonText(text);
  }
  if (lower.endsWith('.zip') || lower.endsWith('.shp')) {
    const buffer = await file.arrayBuffer();
    return parseShapefileBuffer(buffer);
  }
  throw new Error('Use .geojson, .json, .shp, or a .zip containing shapefiles.');
}