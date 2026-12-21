/**
 * John Deere Operations Center prescription shapefiles — developer.deere.com dev-docs/files (Rx folder).
 */
import { reconcilePrescriptionZones, zoneAreaHa } from './prescriptionMapGeometry';
import type { PrescriptionMapDoc, PrescriptionZone } from './prescriptionMapTypes';

/** DBF column name (≤10 chars) encoding rate units for Deere rate-column selection. */
export function deereRateFieldName(rateUnit: string): string {
  const normalized = rateUnit.toLowerCase().replace(/\s/g, '');
  if (normalized === 'l/ha') return 'L_p_ha';
  if (normalized === 'kg/ha') return 'kg_p_ha';
  if (normalized === 't/ha') return 'tonnes_p_h';
  return 'RxRate';
}

export function effectiveZoneRate(zone: PrescriptionZone, all: PrescriptionZone[]): number {
  if (zone.groupId) {
    const grouped = all.find(
      (z) => z.groupId === zone.groupId && typeof z.rate === 'number' && Number.isFinite(z.rate)
    );
    if (grouped?.rate != null) return grouped.rate;
  }
  if (typeof zone.rate === 'number' && Number.isFinite(zone.rate)) return zone.rate;
  return 0;
}

export function preparePrescriptionZonesForExport(
  map: PrescriptionMapDoc,
  paddockGeo: unknown | undefined
): PrescriptionZone[] {
  let zones = map.zones;
  if (map.kind === 'prescription' && paddockGeo && !map.spot) {
    zones = reconcilePrescriptionZones(zones, paddockGeo);
  }
  const minHa = map.spot ? 1e-8 : 0.0001;
  return zones.filter((z) => zoneAreaHa(z.geojson) > minHa);
}

function closeRing(ring: GeoJSON.Position[]): GeoJSON.Position[] {
  if (ring.length === 0) return ring;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return ring;
  return [...ring, first];
}

function dist2(a: GeoJSON.Position, b: GeoJSON.Position): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

/** Join a hole into the exterior so the result is one ring. Shapefile writers and John Deere drop interior rings. */
function bridgeHole(outer: GeoJSON.Position[], hole: GeoJSON.Position[]): GeoJSON.Position[] {
  const o = outer.slice(0, -1);
  const h = hole.slice(0, -1);
  if (o.length < 3 || h.length < 3) return closeRing(outer);
  let best = Infinity;
  let oi = 0;
  let hi = 0;
  for (let i = 0; i < o.length; i += 1) {
    for (let j = 0; j < h.length; j += 1) {
      const d = dist2(o[i], h[j]);
      if (d < best) {
        best = d;
        oi = i;
        hi = j;
      }
    }
  }
  const rotated = h.slice(hi).concat(h.slice(0, hi));
  return closeRing([
    ...o.slice(0, oi + 1),
    ...rotated,
    rotated[0],
    o[oi],
    ...o.slice(oi + 1),
  ]);
}

/** Positive means counter-clockwise (GeoJSON). Shapefiles need the opposite. */
export function signedRingArea(ring: GeoJSON.Position[]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return sum / 2;
}

/** John Deere’s area-weighted average is 0 when exterior rings are counter-clockwise. */
function clockwiseExterior(ring: GeoJSON.Position[]): GeoJSON.Position[] {
  const closed = closeRing(ring);
  if (signedRingArea(closed) > 0) return [...closed].reverse();
  return closed;
}

function polygonToSingleRings(poly: GeoJSON.Polygon): GeoJSON.Polygon[] {
  const rings = poly.coordinates.filter((ring) => ring.length >= 4);
  if (rings.length === 0) return [];
  let outer = closeRing(rings[0]);
  for (let i = 1; i < rings.length; i += 1) {
    outer = bridgeHole(outer, closeRing(rings[i]));
  }
  if (outer.length < 4) return [];
  return [{ type: 'Polygon', coordinates: [clockwiseExterior(outer)] }];
}

/**
 * One simple polygon per piece. Zone 1 is a paddock with holes (and sometimes a
 * MultiPolygon). shp-write writes MultiPolygon over the top of Polygon, and
 * John Deere skips holed rings, so the base rate never arrives.
 */
export function explodeZonePolygons(
  geom: GeoJSON.Polygon | GeoJSON.MultiPolygon
): GeoJSON.Polygon[] {
  if (geom.type === 'Polygon') return polygonToSingleRings(geom);
  return geom.coordinates.flatMap((rings) =>
    polygonToSingleRings({ type: 'Polygon', coordinates: rings })
  );
}

export function prescriptionMapToDeereFeatureCollection(
  map: PrescriptionMapDoc,
  zones: PrescriptionZone[]
): GeoJSON.FeatureCollection {
  const rateField = deereRateFieldName(map.rateUnit);
  const features: GeoJSON.Feature[] = [];
  zones.forEach((zone, index) => {
    const rate = effectiveZoneRate(zone, zones);
    // Rate is the only number. A leading ZONE column is what Operations Center
    // applies (1, 2, 3…) and the real rate is left behind.
    const props: Record<string, number | string> = {
      [rateField]: rate,
      ZoneName: String(index + 1),
    };
    for (const geometry of explodeZonePolygons(zone.geojson)) {
      features.push({
        type: 'Feature',
        properties: { ...props },
        geometry,
      });
    }
  });
  return { type: 'FeatureCollection', features };
}

export const DEERE_RX_FOLDER = 'Rx' as const;