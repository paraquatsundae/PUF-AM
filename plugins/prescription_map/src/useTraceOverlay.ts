import { useCallback, useEffect, useRef, useState } from 'react';
import { getBytes, ref } from 'firebase/storage';
import { storage } from '../../../src/firebase';
import { readPhotoGps } from '../../weed_rx/src/photoGps';
import { photoFootprintMetres } from '../../weed_rx/src/weedGround';
import { boundsFromPlacement, placementFromBounds, type TracePlacement } from './tracePlacement';
import { placementFromOverlay } from './traceOverlayRecord';
import type { PrescriptionMapDoc, TraceOverlayRecord } from './prescriptionMapTypes';
import { isTiffFile, tiffFileToOverlay, type TraceImageBounds } from './traceTiff';

const MANUAL_PHOTO_WIDTH_M = 80;

const DEFAULT_OPACITY = 0.55;
const SAMPLE_EDGE = 512;

export type { TraceImageBounds };

export type TraceImage = {
  id: string;
  name: string;
  url: string;
  bounds: TraceImageBounds | null;
  placement: TracePlacement | null;
  opacity: number;
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
  /** Set when this image was loaded from a saved reference map. */
  savedMapId?: string;
};

async function sampleImageFile(file: File): Promise<{
  url: string;
  bounds: TraceImageBounds | null;
  placement: TracePlacement | null;
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
}> {
  if (isTiffFile(file)) {
    const overlay = await tiffFileToOverlay(file);
    const placement = overlay.bounds ? placementFromBounds(overlay.bounds) : null;
    return {
      url: overlay.url,
      bounds: overlay.bounds,
      placement,
      width: overlay.width,
      height: overlay.height,
      pixels: overlay.pixels,
    };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const gps = readPhotoGps(bytes);
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, SAMPLE_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not read that image.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  let bounds: TraceImageBounds | null = null;
  let placement: TracePlacement | null = null;
  if (gps) {
    const footprint = photoFootprintMetres({
      imageWidthPx: bitmap.width,
      imageHeightPx: bitmap.height,
      altitudeM: gps.altitudeM,
      manualWidthM: MANUAL_PHOTO_WIDTH_M,
      scale: 1,
    });
    placement = {
      lat: gps.lat,
      lon: gps.lon,
      widthM: footprint.widthM,
      heightM: footprint.heightM,
      rotationDeg: gps.yawDeg ?? 0,
    };
    bounds = boundsFromPlacement(placement);
  }
  bitmap.close();
  return {
    url: URL.createObjectURL(file),
    bounds,
    placement,
    width,
    height,
    pixels: ctx.getImageData(0, 0, width, height).data,
  };
}

async function loadSavedOverlayBlob(overlay: TraceOverlayRecord): Promise<Blob> {
  try {
    const response = await fetch(overlay.imageUrl);
    if (response.ok) return await response.blob();
  } catch {
    // Download URLs can fail CORS; the Storage SDK still reads the farm file.
  }
  const bytes = await getBytes(ref(storage, overlay.storagePath), 8 * 1024 * 1024);
  return new Blob([bytes], { type: 'image/jpeg' });
}

async function sampleSavedOverlay(overlay: TraceOverlayRecord): Promise<{
  url: string;
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
}> {
  const blob = await loadSavedOverlayBlob(overlay);
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, SAMPLE_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Could not read the saved trace image.');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return {
    url: URL.createObjectURL(blob),
    width,
    height,
    pixels: ctx.getImageData(0, 0, width, height).data,
  };
}

/** Session tracing underlays, plus saved reference overlays loaded from the farm. */
export function useTraceOverlay() {
  const [images, setImages] = useState<TraceImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [underlayMapId, setUnderlayMapId] = useState('');
  const [mapOpacity, setMapOpacity] = useState(DEFAULT_OPACITY);
  const urlsRef = useRef<string[]>([]);
  const imagesRef = useRef<TraceImage[]>([]);
  const loadingSavedRef = useRef(new Set<string>());
  const dismissedSavedRef = useRef(new Set<string>());
  imagesRef.current = images;

  const addImageFile = async (file: File) => {
    const namedImage = file.type.startsWith('image/') || isTiffFile(file);
    if (!namedImage) {
      window.alert('Use a PNG, JPEG, WebP, or TIFF image.');
      return;
    }
    try {
      const sampled = await sampleImageFile(file);
      urlsRef.current.push(sampled.url);
      const id = `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const next: TraceImage = {
        id,
        name: file.name,
        url: sampled.url,
        bounds: sampled.bounds,
        placement: sampled.placement,
        opacity: DEFAULT_OPACITY,
        width: sampled.width,
        height: sampled.height,
        pixels: sampled.pixels,
      };
      setImages((prev) => [...prev, next]);
      setSelectedId(id);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not read that image.');
    }
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const found = prev.find((image) => image.id === id);
      if (found) {
        if (found.savedMapId) dismissedSavedRef.current.add(found.savedMapId);
        URL.revokeObjectURL(found.url);
        urlsRef.current = urlsRef.current.filter((url) => url !== found.url);
      }
      return prev.filter((image) => image.id !== id);
    });
    setSelectedId((current) => (current === id ? null : current));
  };

  const setImageOpacity = (id: string, opacity: number) => {
    setImages((prev) => prev.map((image) => (image.id === id ? { ...image, opacity } : image)));
  };

  const setImagePlacement = (id: string, placement: TracePlacement) => {
    setImages((prev) =>
      prev.map((image) =>
        image.id === id ? { ...image, placement, bounds: boundsFromPlacement(placement) } : image
      )
    );
  };

  const markImageSaved = (id: string, savedMapId: string) => {
    setImages((prev) => prev.map((image) => (image.id === id ? { ...image, savedMapId } : image)));
  };

  const syncSavedOverlays = useCallback(async (maps: PrescriptionMapDoc[], mapIds: string[]) => {
    const wanted = new Set(mapIds.filter(Boolean));
    for (const id of [...dismissedSavedRef.current]) {
      if (!wanted.has(id)) dismissedSavedRef.current.delete(id);
    }
    setImages((prev) => {
      const kept = prev.filter(
        (image) => image.id !== `saved_${image.savedMapId}` || wanted.has(image.savedMapId ?? '')
      );
      for (const image of prev) {
        if (image.id === `saved_${image.savedMapId}` && image.savedMapId && !wanted.has(image.savedMapId)) {
          URL.revokeObjectURL(image.url);
          urlsRef.current = urlsRef.current.filter((url) => url !== image.url);
        }
      }
      return kept;
    });
    for (const mapId of wanted) {
      const map = maps.find((item) => item.id === mapId);
      const overlay = map?.traceOverlay;
      if (!overlay || loadingSavedRef.current.has(mapId) || dismissedSavedRef.current.has(mapId)) continue;
      if (imagesRef.current.some((image) => image.savedMapId === mapId)) continue;
      loadingSavedRef.current.add(mapId);
      try {
        const sampled = await sampleSavedOverlay(overlay);
        urlsRef.current.push(sampled.url);
        const placement = placementFromOverlay(overlay);
        setImages((prev) => {
          if (prev.some((image) => image.savedMapId === mapId)) {
            URL.revokeObjectURL(sampled.url);
            urlsRef.current = urlsRef.current.filter((url) => url !== sampled.url);
            return prev;
          }
          const next: TraceImage = {
            id: `saved_${mapId}`,
            name: overlay.name,
            url: sampled.url,
            bounds: boundsFromPlacement(placement),
            placement,
            opacity: overlay.opacity,
            width: sampled.width,
            height: sampled.height,
            pixels: sampled.pixels,
            savedMapId: mapId,
          };
          return [...prev, next];
        });
        setSelectedId((current) => current ?? `saved_${mapId}`);
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Could not load the saved trace image.');
      } finally {
        loadingSavedRef.current.delete(mapId);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
    };
  }, []);

  return {
    images,
    selectedId,
    setSelectedId,
    underlayMapId,
    setUnderlayMapId,
    mapOpacity,
    setMapOpacity,
    addImageFile,
    removeImage,
    setImageOpacity,
    setImagePlacement,
    markImageSaved,
    syncSavedOverlays,
    active: images.length > 0 || Boolean(underlayMapId),
  };
}
