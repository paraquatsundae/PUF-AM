import shpwrite from '@mapbox/shp-write';
import {
  DEERE_RX_FOLDER,
  preparePrescriptionZonesForExport,
  prescriptionMapToDeereFeatureCollection,
} from './prescriptionMapDeere';
import type { PrescriptionMapDoc } from './prescriptionMapTypes';
import { slugForRxMapName } from './prescriptionMapNaming';

export type ShapefileExportOptions = {
  baseName?: string;
  /** Paddock boundary GeoJSON — reconciles zones to non-overlapping pieces before export. */
  paddockGeo?: unknown;
};

export function deereShapefileBaseName(map: PrescriptionMapDoc, override?: string): string {
  const fromName = slugForRxMapName(map.name);
  const fromParts = slugForRxMapName(
    [map.productLabel, fromName].filter(Boolean).join('_') || 'prescription'
  );
  const base = (override ?? fromParts ?? fromName ?? 'prescription').replace(/[^\w]+/g, '_');
  return base.slice(0, 80) || 'prescription';
}

/** Zip with `Rx/*.shp` + `.shx` + `.dbf` for John Deere Operations Center (WGS84, no .prj). */
export async function buildPrescriptionShapefileZip(
  map: PrescriptionMapDoc,
  options: ShapefileExportOptions = {}
): Promise<Blob> {
  const zones = preparePrescriptionZonesForExport(map, options.paddockGeo);
  if (zones.length === 0) {
    throw new Error('No exportable zones after clipping to the paddock.');
  }
  const shpBase = deereShapefileBaseName(map, options.baseName);
  const fc = prescriptionMapToDeereFeatureCollection(map, zones);
  const blob = (await shpwrite.zip(fc, {
    folder: DEERE_RX_FOLDER,
    filename: `${shpBase}.zip`,
    outputType: 'blob',
    compression: 'STORE',
    types: { polygon: shpBase },
  })) as Blob;
  return blob;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}