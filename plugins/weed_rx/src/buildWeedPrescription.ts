import { paddockWithCutouts } from '../../prescription_map/src/prescriptionMapGeometry';
import type { PrescriptionMapDoc, PrescriptionZone } from '../../prescription_map/src/prescriptionMapTypes';
import { zoneColorForIndex } from '../../prescription_map/src/prescriptionZoneColors';
import { DEFAULT_PRODUCT_UNIT, productUnitFromRateUnit } from '../../prescription_map/src/prescriptionUnits';
import { bandForArea, WEED_RX_FOLDER, type WeedBand } from './weedBands';

export type WeedFeature = {
  areaM2: number;
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
};

function ringOf(geom: GeoJSON.Polygon | GeoJSON.MultiPolygon): GeoJSON.Position[] | null {
  const ring = geom.type === 'Polygon' ? geom.coordinates[0] : geom.coordinates[0]?.[0];
  return ring && ring.length >= 4 ? ring : null;
}

export function centroidOf(geom: GeoJSON.Polygon | GeoJSON.MultiPolygon): [number, number] | null {
  const ring = ringOf(geom);
  if (!ring) return null;
  const open =
    ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
      ? ring.slice(0, -1)
      : ring;
  if (open.length === 0) return null;
  const lon = open.reduce((sum, p) => sum + p[0], 0) / open.length;
  const lat = open.reduce((sum, p) => sum + p[1], 0) / open.length;
  return [lon, lat];
}

/** Ray cast. Ring is [lon, lat]. */
export function pointInRing(lon: number, lat: number, ring: GeoJSON.Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInPaddock(
  lon: number,
  lat: number,
  paddock: GeoJSON.Polygon | GeoJSON.MultiPolygon | null
): boolean {
  if (!paddock) return true;
  if (paddock.type === 'Polygon') return pointInRing(lon, lat, paddock.coordinates[0]);
  return paddock.coordinates.some((poly) => pointInRing(lon, lat, poly[0]));
}

export function buildWeedPrescription(args: {
  id: string;
  name: string;
  paddockId: string | null;
  rateUnit: string;
  productLabel?: string;
  features: WeedFeature[];
  bands: WeedBand[];
  paddock?: GeoJSON.Polygon | GeoJSON.MultiPolygon | null;
  /** Rate for the rest of the paddock, so John Deere does not treat gaps as out of zone. */
  blanketRate?: number | null;
  now?: string;
}): PrescriptionMapDoc {
  const now = args.now ?? new Date().toISOString();
  const zones: PrescriptionZone[] = [];
  args.features.forEach((feature, index) => {
    const band = bandForArea(feature.areaM2, args.bands);
    if (!band) return;
    const centre = centroidOf(feature.geometry);
    if (centre && !pointInPaddock(centre[0], centre[1], args.paddock ?? null)) return;
    zones.push({
      id: `weed_${index}`,
      label: band.label,
      groupId: band.id,
      rate: band.rate,
      value: feature.areaM2,
      isPaddockBase: false,
      color: zoneColorForIndex(zones.length),
      geojson: feature.geometry,
    });
  });
  if (args.paddock && typeof args.blanketRate === 'number' && Number.isFinite(args.blanketRate)) {
    const remain = paddockWithCutouts(
      args.paddock,
      zones.map((zone) => zone.geojson)
    );
    if (remain) {
      zones.unshift({
        id: 'blanket',
        label: 'Blanket',
        groupId: null,
        rate: args.blanketRate,
        value: null,
        isPaddockBase: true,
        color: zoneColorForIndex(0),
        geojson: remain,
      });
    }
  }
  return {
    id: args.id,
    name: args.name,
    folder: WEED_RX_FOLDER,
    paddockId: args.paddockId,
    kind: 'prescription',
    productLabel: args.productLabel ?? 'Weed',
    rateUnit: args.rateUnit,
    productUnit: productUnitFromRateUnit(args.rateUnit) ?? DEFAULT_PRODUCT_UNIT,
    spot: true,
    zones,
    createdAt: now,
    updatedAt: now,
  };
}
