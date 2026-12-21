/**
 * Pure edits for an open prescription draft. The page and hooks call these
 * so zone clipping, rates, and names stay in one place.
 */
import { compareReferenceMaps } from './prescriptionMapCompare';
import { addDrawnZoneToMap, reconcilePrescriptionZones, unionZoneGeometry } from './prescriptionMapGeometry';
import { defaultRxMapName, RX_MAPS_FOLDER, slugForRxMapName } from './prescriptionMapNaming';
import type { PrescriptionMapDoc, PrescriptionZone } from './prescriptionMapTypes';
import { newZoneId } from './prescriptionMapTypes';
import { zoneColorForIndex, type ZoneColor } from './prescriptionZoneColors';
import { DEFAULT_PRODUCT_UNIT, productUnitFromRateUnit } from './prescriptionUnits';

export function draftFromServerMap(
  map: PrescriptionMapDoc,
  paddockGeo: unknown | null
): PrescriptionMapDoc {
  const paddockId = map.paddockId ?? null;
  const zones = map.zones.map((z) => ({ ...z }));
  return {
    ...map,
    paddockId,
    productUnit: map.productUnit ?? productUnitFromRateUnit(map.rateUnit) ?? DEFAULT_PRODUCT_UNIT,
    zones:
      map.kind === 'prescription' && paddockGeo && !map.spot
        ? reconcilePrescriptionZones(zones, paddockGeo)
        : zones,
  };
}

export function zonesAfterDraw(
  draft: PrescriptionMapDoc,
  paddockGeo: unknown,
  geo: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  color?: ZoneColor
): PrescriptionZone[] {
  if (draft.kind === 'prescription') {
    return addDrawnZoneToMap(draft.zones, paddockGeo, geo, draft.kind, color);
  }
  return [
    ...draft.zones,
    {
      id: newZoneId(),
      label: `Zone ${draft.zones.length + 1}`,
      groupId: null,
      rate: null,
      value: 0,
      color: color ?? zoneColorForIndex(draft.zones.length),
      geojson: geo,
    },
  ];
}

/** Tick two or more zones and combine them. The kept zone is the first ticked one in the list. */
export function zonesAfterMerge(
  draft: PrescriptionMapDoc,
  selectedIds: ReadonlySet<string>,
  paddockGeo: unknown
): PrescriptionZone[] {
  const chosen = draft.zones.filter((zone) => selectedIds.has(zone.id) && !zone.isPaddockBase);
  if (chosen.length < 2) return draft.zones;
  const united = unionZoneGeometry(chosen.map((zone) => zone.geojson));
  if (!united) return draft.zones;
  const keep = chosen[0];
  const drop = new Set(chosen.slice(1).map((zone) => zone.id));
  const remaining = draft.zones
    .filter((zone) => !drop.has(zone.id))
    .map((zone) => (zone.id === keep.id ? { ...zone, geojson: united } : zone));
  if (draft.kind === 'prescription' && !draft.spot) {
    return reconcilePrescriptionZones(remaining, paddockGeo);
  }
  return remaining;
}

export function zonesAfterRemove(
  draft: PrescriptionMapDoc,
  selectedIds: ReadonlySet<string>,
  paddockGeo: unknown
): PrescriptionZone[] {
  const remaining = draft.zones.filter((z) => !selectedIds.has(z.id) || z.isPaddockBase);
  if (draft.kind === 'prescription') {
    return reconcilePrescriptionZones(remaining, paddockGeo);
  }
  return remaining;
}

export function draftAfterImport(
  draft: PrescriptionMapDoc,
  parsed: {
    zones: PrescriptionZone[];
    productLabel: string;
    rateUnit: string;
    productUnit: PrescriptionMapDoc['productUnit'];
  },
  paddockGeo: unknown
): PrescriptionMapDoc {
  let zones = [...draft.zones, ...parsed.zones];
  if (draft.kind === 'prescription') {
    zones = reconcilePrescriptionZones(zones, paddockGeo);
  }
  return {
    ...draft,
    zones,
    productLabel: parsed.productLabel || draft.productLabel,
    rateUnit: parsed.rateUnit || draft.rateUnit,
    productUnit: parsed.productUnit || draft.productUnit,
  };
}

export function draftAfterCopy(
  draft: PrescriptionMapDoc,
  source: PrescriptionMapDoc,
  paddockGeo: unknown
): PrescriptionMapDoc {
  let zones = source.zones.map((z) => ({ ...z, id: newZoneId() }));
  if (draft.kind === 'prescription') {
    zones = reconcilePrescriptionZones(zones, paddockGeo);
  }
  return {
    ...draft,
    zones,
    productLabel: source.productLabel,
    rateUnit: source.rateUnit,
  };
}

export function draftAfterCompare(
  draft: PrescriptionMapDoc,
  mapA: PrescriptionMapDoc,
  mapB: PrescriptionMapDoc,
  high: number,
  low: number,
  paddockGeo: unknown
): PrescriptionMapDoc | null {
  const diff = compareReferenceMaps(mapA.zones, mapB.zones, {
    mapAHighMin: high,
    mapBLowMax: low,
    label: 'Target',
  }).map((z, i) => ({ ...z, color: zoneColorForIndex(draft.zones.length + i) }));
  if (diff.length === 0) return null;
  return {
    ...draft,
    kind: 'prescription',
    zones: reconcilePrescriptionZones([...draft.zones, ...diff], paddockGeo),
  };
}

export function suggestedRxSaveName(draft: PrescriptionMapDoc, paddockName: string): string {
  const seed =
    draft.name && !draft.name.toLowerCase().includes('prescription map')
      ? slugForRxMapName(draft.name)
      : '';
  return seed || defaultRxMapName(paddockName, draft.productLabel);
}

export function exportZipFilename(mapName: string): string {
  return `${mapName.replace(/[^\w.-]+/g, '_') || 'prescription'}.zip`;
}

export function savedRxZipFilename(mapName: string): string {
  const fileStem = slugForRxMapName(mapName) || 'prescription';
  return `${RX_MAPS_FOLDER}_${fileStem}.zip`;
}

export function canSavePrescription(args: {
  draft: PrescriptionMapDoc | null;
  farmId: string | undefined;
  canEdit: boolean;
  paddockReady: boolean;
}): boolean {
  const { draft, farmId, canEdit, paddockReady } = args;
  return Boolean(draft && farmId && canEdit && (draft.kind !== 'prescription' || paddockReady));
}
