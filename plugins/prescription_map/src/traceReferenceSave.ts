import { deleteObject, ref } from 'firebase/storage';
import { storage } from '../../../src/firebase';
import { storageApi } from '../../../src/services/storage';
import { emptyPrescriptionMap, savePrescriptionMap } from './prescriptionMapFirestore';
import type { PrescriptionMapDoc, TraceOverlayRecord } from './prescriptionMapTypes';
import {
  overlayStoragePath,
  referenceNameFromImage,
} from './traceOverlayRecord';
import { boundsFromPlacement, type TracePlacement } from './tracePlacement';
import type { TraceImage } from './useTraceOverlay';

const SAVE_EDGE = 4096;
const SAVE_MAX_BYTES = 8 * 1024 * 1024;

async function jpegForSave(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not read the trace image.');
  const source = await response.blob();
  const bitmap = await createImageBitmap(source);
  const scale = Math.min(1, SAVE_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && source.type === 'image/jpeg' && source.size <= SAVE_MAX_BYTES) {
    bitmap.close();
    return source;
  }
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Could not prepare the trace image.');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob) throw new Error('Could not prepare the trace image.');
  if (blob.size > SAVE_MAX_BYTES) throw new Error('That trace image is too large to save.');
  return blob;
}

export async function saveTraceImageAsReference(args: {
  farmId: string;
  paddockId: string | null;
  image: TraceImage;
  placement: TracePlacement;
  existing?: PrescriptionMapDoc | null;
}): Promise<PrescriptionMapDoc> {
  const map =
    args.existing?.kind === 'reference'
      ? args.existing
      : emptyPrescriptionMap({
          name: referenceNameFromImage(args.image.name),
          kind: 'reference',
          paddockId: args.paddockId,
          zones: [],
        });
  const storagePath = overlayStoragePath(args.farmId, map.id);
  const blob = await jpegForSave(args.image.url);
  const imageUrl = await storageApi.uploadFile(storagePath, blob);
  const traceOverlay: TraceOverlayRecord = {
    imageUrl,
    storagePath,
    name: args.image.name,
    opacity: args.image.opacity,
    lat: args.placement.lat,
    lon: args.placement.lon,
    widthM: args.placement.widthM,
    heightM: args.placement.heightM,
    rotationDeg: args.placement.rotationDeg,
  };
  return savePrescriptionMap(args.farmId, {
    ...map,
    name: map.name || referenceNameFromImage(args.image.name),
    kind: 'reference',
    paddockId: args.paddockId ?? map.paddockId,
    traceOverlay,
  });
}

export async function deleteTraceOverlayFile(storagePath: string | undefined): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.error('[prescription_map] overlay delete failed', err);
  }
}

export function overlayBounds(placement: TracePlacement) {
  return boundsFromPlacement(placement);
}
