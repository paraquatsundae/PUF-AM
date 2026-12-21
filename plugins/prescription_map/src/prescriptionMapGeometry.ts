/**
 * Clip zones to paddock, split overlaps into separate zones, keep Zone 1 as paddock remainder.
 */
import * as turf from '@turf/turf';
import { asFeature } from '../../../src/lib/paddockExclusions';
import type { PrescriptionZone } from './prescriptionMapTypes';
import { newZoneId } from './prescriptionMapTypes';
import { zoneColorForIndex, type ZoneColor } from './prescriptionZoneColors';

const MIN_ZONE_AREA_M2 = 4;

export function zoneAreaHa(geojson: GeoJSON.Polygon | GeoJSON.MultiPolygon): number {
  try {
    return Number((turf.area({ type: 'Feature', properties: {}, geometry: geojson }) / 10000).toFixed(3));
  } catch {
    return 0;
  }
}

function toFeature(
  geom: GeoJSON.Polygon | GeoJSON.MultiPolygon
): GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> {
  return { type: 'Feature', properties: {}, geometry: geom };
}

function geomFromFeature(
  f: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  if (!f?.geometry) return null;
  if (f.geometry.type !== 'Polygon' && f.geometry.type !== 'MultiPolygon') return null;
  return f.geometry;
}

function intersectGeom(
  a: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  b: GeoJSON.Polygon | GeoJSON.MultiPolygon
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  try {
    const raw = turf.intersect(turf.featureCollection([toFeature(a), toFeature(b)]));
    return geomFromFeature(raw as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null);
  } catch {
    return null;
  }
}

function differenceGeom(
  a: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  b: GeoJSON.Polygon | GeoJSON.MultiPolygon
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  try {
    const raw = turf.difference(turf.featureCollection([toFeature(a), toFeature(b)]));
    return geomFromFeature(raw as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null);
  } catch {
    return a;
  }
}

export function unionZoneGeometry(
  geoms: Array<GeoJSON.Polygon | GeoJSON.MultiPolygon>
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  return unionGeoms(geoms);
}

function unionGeoms(
  geoms: Array<GeoJSON.Polygon | GeoJSON.MultiPolygon>
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  if (geoms.length === 0) return null;
  let acc: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null = toFeature(geoms[0]);
  for (let i = 1; i < geoms.length; i += 1) {
    if (!acc) break;
    try {
      const next = turf.union(turf.featureCollection([acc, toFeature(geoms[i])]));
      acc = next as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null;
    } catch {
      /* skip bad union */
    }
  }
  return geomFromFeature(acc);
}

export function clipGeometryToPaddock(
  geom: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  paddockGeo: unknown
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  const paddock = asFeature(paddockGeo);
  if (!paddock?.geometry) return null;
  const clipped = intersectGeom(geom, paddock.geometry);
  if (!clipped || turf.area(toFeature(clipped)) < MIN_ZONE_AREA_M2) return null;
  return clipped;
}

function splitOverlapsAmongDrawn(zones: PrescriptionZone[]): PrescriptionZone[] {
  let list = zones.map((z) => ({ ...z }));
  let safety = 0;
  while (safety < 48) {
    safety += 1;
    let merged = false;
    outer: for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const overlap = intersectGeom(list[i].geojson, list[j].geojson);
        if (!overlap || turf.area(toFeature(overlap)) < MIN_ZONE_AREA_M2) continue;
        const aRemain = differenceGeom(list[i].geojson, overlap);
        const bRemain = differenceGeom(list[j].geojson, overlap);
        const rateA = list[i].rate;
        const rateB = list[j].rate;
        let overlapRate: number | null = null;
        if (typeof rateA === 'number' && typeof rateB === 'number') {
          overlapRate = Math.max(rateA, rateB);
        } else if (typeof rateA === 'number') overlapRate = rateA;
        else if (typeof rateB === 'number') overlapRate = rateB;
        const overlapZone: PrescriptionZone = {
          id: newZoneId(),
          label: '',
          groupId: null,
          rate: overlapRate,
          value: null,
          color: zoneColorForIndex(list.length),
          isPaddockBase: false,
          geojson: overlap,
        };
        const next: PrescriptionZone[] = [];
        for (let k = 0; k < list.length; k += 1) {
          if (k === i || k === j) continue;
          next.push(list[k]);
        }
        if (aRemain && turf.area(toFeature(aRemain)) >= MIN_ZONE_AREA_M2) {
          next.push({ ...list[i], geojson: aRemain });
        }
        if (bRemain && turf.area(toFeature(bRemain)) >= MIN_ZONE_AREA_M2) {
          next.push({ ...list[j], geojson: bRemain });
        }
        next.push(overlapZone);
        list = next;
        merged = true;
        break outer;
      }
    }
    if (!merged) break;
  }
  return list;
}

export function createPaddockBaseZone(
  paddockGeo: unknown,
  existingRate: number | null = null
): PrescriptionZone | null {
  const paddock = asFeature(paddockGeo);
  if (!paddock?.geometry) return null;
  return {
    id: newZoneId(),
    label: 'Zone 1',
    groupId: null,
    rate: existingRate,
    value: null,
    color: zoneColorForIndex(0),
    isPaddockBase: true,
    geojson: paddock.geometry,
  };
}

/** Paddock polygon with the given shapes removed. Used so a drone map has no gaps. */
export function paddockWithCutouts(
  paddockGeo: unknown,
  cutouts: Array<GeoJSON.Polygon | GeoJSON.MultiPolygon>
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  const paddock = asFeature(paddockGeo);
  if (!paddock?.geometry) return null;
  let remain: GeoJSON.Polygon | GeoJSON.MultiPolygon = paddock.geometry;
  for (const geom of cutouts) {
    const next = differenceGeom(remain, geom);
    if (next) remain = next;
  }
  if (turf.area(toFeature(remain)) < MIN_ZONE_AREA_M2) return paddock.geometry;
  return remain;
}

function recomputeBaseGeometry(
  base: PrescriptionZone,
  paddockGeo: unknown,
  others: PrescriptionZone[]
): PrescriptionZone {
  const paddock = asFeature(paddockGeo);
  if (!paddock?.geometry) return base;
  const carved = others.filter((z) => !z.isPaddockBase).map((z) => z.geojson);
  const remain = paddockWithCutouts(paddockGeo, carved);
  if (!remain) return base;
  return { ...base, geojson: remain };
}

export function renumberZones(zones: PrescriptionZone[]): PrescriptionZone[] {
  const base = zones.find((z) => z.isPaddockBase);
  const rest = zones.filter((z) => !z.isPaddockBase);
  const ordered = base ? [base, ...rest] : [...rest];
  return ordered.map((z, index) => ({
    ...z,
    label: `Zone ${index + 1}`,
    color: z.color ?? zoneColorForIndex(index),
  }));
}

/** Full pipeline for prescription maps tied to a paddock. */
export function reconcilePrescriptionZones(
  zones: PrescriptionZone[],
  paddockGeo: unknown,
  opts?: { ensureBase?: boolean }
): PrescriptionZone[] {
  if (!paddockGeo) return renumberZones(zones);

  let working = zones.map((z) => ({ ...z }));

  if (opts?.ensureBase !== false) {
    const hasBase = working.some((z) => z.isPaddockBase);
    if (!hasBase) {
      const base = createPaddockBaseZone(paddockGeo);
      if (base) working = [base, ...working];
    }
  }

  const base = working.find((z) => z.isPaddockBase);
  const drawn = working.filter((z) => !z.isPaddockBase);
  const split = splitOverlapsAmongDrawn(drawn);
  let withBase = base ? [recomputeBaseGeometry(base, paddockGeo, split), ...split] : split;
  withBase = withBase.filter((z) => zoneAreaHa(z.geojson) > 0.0001);
  return renumberZones(withBase);
}

export function addDrawnZoneToMap(
  zones: PrescriptionZone[],
  paddockGeo: unknown,
  newGeom: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  kind: 'prescription' | 'reference',
  color?: ZoneColor
): PrescriptionZone[] {
  const clipped = clipGeometryToPaddock(newGeom, paddockGeo);
  if (!clipped) return reconcilePrescriptionZones(zones, paddockGeo);

  const fresh: PrescriptionZone = {
    id: newZoneId(),
    label: '',
    groupId: null,
    rate: null,
    value: kind === 'reference' ? 0 : null,
    color: color ?? zoneColorForIndex(zones.length),
    isPaddockBase: false,
    geojson: clipped,
  };

  const base = zones.find((z) => z.isPaddockBase);
  const rest = zones.filter((z) => !z.isPaddockBase);
  const next = base ? [base, ...rest, fresh] : [...rest, fresh];
  return reconcilePrescriptionZones(next, paddockGeo);
}