export const PRESCRIPTION_MAPS_COLLECTION = 'prescription_maps' as const;

export type PrescriptionMapKind = 'prescription' | 'reference';

import type { ZoneColor } from './prescriptionZoneColors';
import type { ProductAmountUnit } from './prescriptionUnits';

export type PrescriptionZone = {
  id: string;
  label: string;
  groupId: string | null;
  rate: number | null;
  /** Optional scalar for reference layers (biomass index, yield t/ha, …). */
  value: number | null;
  /** Zone 1 — remainder of paddock after other zones are carved out. */
  isPaddockBase?: boolean;
  color?: ZoneColor;
  geojson: GeoJSON.Polygon | GeoJSON.MultiPolygon;
};

/** A placed trace image saved on a reference map. Bytes live in Storage. */
export type TraceOverlayRecord = {
  imageUrl: string;
  storagePath: string;
  name: string;
  opacity: number;
  lat: number;
  lon: number;
  widthM: number;
  heightM: number;
  rotationDeg: number;
};

export type PrescriptionMapDoc = {
  id: string;
  name: string;
  /** Library folder — prescription saves use `Rx_maps`. */
  folder?: string | null;
  paddockId: string | null;
  kind: PrescriptionMapKind;
  productLabel: string;
  /** e.g. L/ha, kg/ha, t/ha */
  rateUnit: string;
  /** Total product column: L, kg, or t (tonnes). */
  productUnit: ProductAmountUnit;
  /**
   * Spot map (weed RX): zones are the targets only. Do not invent a paddock-base zone.
   */
  spot?: boolean;
  /** Saved trace image and placement, used when this map is a reference layer. */
  traceOverlay?: TraceOverlayRecord | null;
  zones: PrescriptionZone[];
  createdAt: string;
  updatedAt: string;
};

export function newZoneId(): string {
  return `z_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newMapId(): string {
  return `pm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newGroupId(): string {
  return `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}