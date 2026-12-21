/**
 * Compare two reference maps: keep areas where map A meets a high threshold
 * and map B meets a low threshold (e.g. high biomass, low yield).
 */
import * as turf from '@turf/turf';
import type { PrescriptionZone } from './prescriptionMapTypes';
import { newZoneId } from './prescriptionMapTypes';

export type CompareThresholds = {
  mapAHighMin: number;
  mapBLowMax: number;
};

export type CompareOptions = CompareThresholds & {
  label?: string;
  rate?: number | null;
};

function zoneFeature(
  zone: PrescriptionZone
): GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null {
  if (!zone.geojson) return null;
  return { type: 'Feature', properties: {}, geometry: zone.geojson };
}

function passesHigh(zone: PrescriptionZone, min: number): boolean {
  return typeof zone.value === 'number' && Number.isFinite(zone.value) && zone.value >= min;
}

function passesLow(zone: PrescriptionZone, max: number): boolean {
  return typeof zone.value === 'number' && Number.isFinite(zone.value) && zone.value <= max;
}

/** Intersect qualifying zones from A with qualifying zones from B; return new prescription zones. */
export function compareReferenceMaps(
  zonesA: PrescriptionZone[],
  zonesB: PrescriptionZone[],
  options: CompareOptions
): PrescriptionZone[] {
  const highs = zonesA.filter((z) => passesHigh(z, options.mapAHighMin));
  const lows = zonesB.filter((z) => passesLow(z, options.mapBLowMax));
  if (highs.length === 0 || lows.length === 0) return [];

  const out: PrescriptionZone[] = [];
  let index = 0;
  for (const a of highs) {
    const featA = zoneFeature(a);
    if (!featA) continue;
    for (const b of lows) {
      const featB = zoneFeature(b);
      if (!featB) continue;
      let inter: GeoJSON.Feature | null = null;
      try {
        const raw = turf.intersect(
          turf.featureCollection([
            featA as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>,
            featB as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>,
          ])
        );
        if (raw?.geometry) {
          inter = raw as GeoJSON.Feature;
        }
      } catch {
        /* invalid geometry pair */
      }
      if (!inter?.geometry) continue;
      if (inter.geometry.type !== 'Polygon' && inter.geometry.type !== 'MultiPolygon') continue;
      const area = turf.area(inter);
      if (area < 1) continue;
      index += 1;
      out.push({
        id: newZoneId(),
        label: options.label ?? `Diff ${index}`,
        groupId: null,
        rate: options.rate ?? null,
        value: null,
        geojson: inter.geometry,
      });
    }
  }
  return out;
}