import { fromBlob } from 'geotiff';

const MAX_EDGE = 4096;

export type TraceImageBounds = [[number, number], [number, number]];

export function isTiffFile(file: { name: string; type: string }): boolean {
  const name = file.name.toLowerCase();
  return (
    name.endsWith('.tif') ||
    name.endsWith('.tiff') ||
    file.type === 'image/tiff' ||
    file.type === 'image/tif'
  );
}

/** Leaflet bounds [[south, west], [north, east]] when the file is longitude/latitude. */
export function leafletBoundsFromGeoTiff(
  bbox: number[],
  geoKeys: Record<string, unknown> | null
): TraceImageBounds | null {
  if (bbox.length < 4) return null;
  const [minX, minY, maxX, maxY] = bbox;
  if (![minX, minY, maxX, maxY].every((n) => Number.isFinite(n))) return null;
  const projected = Number(geoKeys?.ProjectedCSTypeGeoKey);
  const geographic = Number(geoKeys?.GeographicTypeGeoKey);
  const looksLikeDegrees =
    Math.abs(minX) <= 180 &&
    Math.abs(maxX) <= 180 &&
    Math.abs(minY) <= 90 &&
    Math.abs(maxY) <= 90;
  const isWgs84 = geographic === 4326 || projected === 4326 || (!projected && looksLikeDegrees);
  if (!isWgs84) return null;
  return [
    [minY, minX],
    [maxY, maxX],
  ];
}

function toByte(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  if (max <= 1) return Math.max(0, Math.min(255, Math.round(value * 255)));
  if (max <= 255) return Math.max(0, Math.min(255, Math.round(value)));
  return Math.max(0, Math.min(255, Math.round((value / max) * 255)));
}

async function rasterToPngBlob(
  width: number,
  height: number,
  samples: number,
  values: ArrayLike<number>
): Promise<{ blob: Blob; pixels: Uint8ClampedArray }> {
  let max = 0;
  const limit = Math.min(values.length, width * height * samples);
  for (let i = 0; i < limit; i += 1) {
    if (values[i] > max) max = values[i];
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not draw the TIFF.');
  const image = ctx.createImageData(width, height);
  const pixels = width * height;
  for (let i = 0; i < pixels; i += 1) {
    const base = i * samples;
    const r = toByte(values[base] ?? 0, max);
    const g = toByte(values[samples > 1 ? base + 1 : base] ?? 0, max);
    const b = toByte(values[samples > 2 ? base + 2 : base] ?? 0, max);
    image.data[i * 4] = r;
    image.data[i * 4 + 1] = g;
    image.data[i * 4 + 2] = b;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not draw the TIFF.');
  return { blob, pixels: image.data };
}

export async function tiffFileToOverlay(file: File): Promise<{
  url: string;
  bounds: [[number, number], [number, number]] | null;
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
}> {
  const tiff = await fromBlob(file);
  const image = await tiff.getImage();
  const fullW = image.getWidth();
  const fullH = image.getHeight();
  const scale = Math.min(1, MAX_EDGE / Math.max(fullW, fullH));
  const width = Math.max(1, Math.round(fullW * scale));
  const height = Math.max(1, Math.round(fullH * scale));
  const samples = Math.min(image.getSamplesPerPixel(), 3);
  const raster = await image.readRasters({ width, height, interleave: true, samples: [...Array(samples).keys()] });
  const drawn = await rasterToPngBlob(width, height, samples, raster as ArrayLike<number>);
  const keys = image.getGeoKeys();
  return {
    url: URL.createObjectURL(drawn.blob),
    bounds: leafletBoundsFromGeoTiff(image.getBoundingBox(), keys),
    width,
    height,
    pixels: drawn.pixels,
  };
}
