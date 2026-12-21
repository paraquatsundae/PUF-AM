import type { TraceOverlayRecord } from './prescriptionMapTypes';
import type { TracePlacement } from './tracePlacement';

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function parseTraceOverlay(raw: unknown): TraceOverlayRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const data = raw as Record<string, unknown>;
  const lat = finiteNumber(data.lat);
  const lon = finiteNumber(data.lon);
  const widthM = finiteNumber(data.widthM);
  const heightM = finiteNumber(data.heightM);
  const rotationDeg = finiteNumber(data.rotationDeg);
  const opacity = finiteNumber(data.opacity);
  if (
    typeof data.imageUrl !== 'string' ||
    data.imageUrl.length === 0 ||
    data.imageUrl.length > 2000 ||
    typeof data.storagePath !== 'string' ||
    data.storagePath.length === 0 ||
    data.storagePath.length > 400 ||
    typeof data.name !== 'string' ||
    lat == null ||
    lon == null ||
    widthM == null ||
    heightM == null ||
    rotationDeg == null
  ) {
    return null;
  }
  return {
    imageUrl: data.imageUrl,
    storagePath: data.storagePath,
    name: data.name.slice(0, 200) || 'Trace image',
    opacity: opacity == null ? 0.55 : Math.min(1, Math.max(0, opacity)),
    lat,
    lon,
    widthM: Math.max(1, widthM),
    heightM: Math.max(1, heightM),
    rotationDeg,
  };
}

export function placementFromOverlay(overlay: TraceOverlayRecord): TracePlacement {
  return {
    lat: overlay.lat,
    lon: overlay.lon,
    widthM: overlay.widthM,
    heightM: overlay.heightM,
    rotationDeg: overlay.rotationDeg,
  };
}

export function overlayStoragePath(farmId: string, mapId: string): string {
  return `farms/${farmId}/prescription_maps/${mapId}/overlay.jpg`;
}

export function referenceNameFromImage(fileName: string): string {
  const trimmed = fileName.replace(/\.[^.]+$/, '').trim();
  return (trimmed || 'Trace image').slice(0, 180);
}
