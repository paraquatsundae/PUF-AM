import { lonLatOnPlacement, type TracePlacement } from './tracePlacement';
import type { TraceImageBounds } from './traceTiff';

export type Rgb = { r: number; g: number; b: number };

function closeEnough(r: number, g: number, b: number, target: Rgb, tolerance: number): boolean {
  const dr = r - target.r;
  const dg = g - target.g;
  const db = b - target.b;
  return dr * dr + dg * dg + db * db <= tolerance * tolerance;
}

function cross(o: [number, number], a: [number, number], b: [number, number]): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

function convexHull(points: [number, number][]): [number, number][] {
  const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  if (sorted.length <= 2) return sorted;
  const lower: [number, number][] = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper: [number, number][] = [];
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const point = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function polygonsToGeometry(
  polygons: GeoJSON.Polygon[]
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  if (polygons.length === 0) return null;
  if (polygons.length === 1) return polygons[0];
  return { type: 'MultiPolygon', coordinates: polygons.map((polygon) => polygon.coordinates) };
}

function componentPolygons(args: {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  bounds: TraceImageBounds;
  placement?: TracePlacement | null;
  matches: (r: number, g: number, b: number) => boolean;
  minPixels: number;
  maxRegions: number;
}): GeoJSON.Polygon[] {
  const { data, width, height, bounds, placement, matches, minPixels, maxRegions } = args;
  const locate = (x: number, y: number): [number, number] =>
    placement
      ? lonLatOnPlacement(x, y, width, height, placement)
      : pixelToLonLat(x, y, width, height, bounds);
  const seen = new Uint8Array(width * height);
  const regions: [number, number][][] = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x;
      if (seen[start]) continue;
      const i = start * 4;
      if (data[i + 3] < 16 || !matches(data[i], data[i + 1], data[i + 2])) {
        seen[start] = 1;
        continue;
      }
      const stack = [start];
      const cells: [number, number][] = [];
      seen[start] = 1;
      while (stack.length > 0) {
        const index = stack.pop() as number;
        const cx = index % width;
        const cy = (index - cx) / width;
        cells.push([cx, cy]);
        const neighbours = [index - 1, index + 1, index - width, index + width];
        for (const next of neighbours) {
          if (next < 0 || next >= width * height || seen[next]) continue;
          const nx = next % width;
          const ny = (next - nx) / width;
          if (Math.abs(nx - cx) + Math.abs(ny - cy) !== 1) continue;
          const p = next * 4;
          seen[next] = 1;
          if (data[p + 3] >= 16 && matches(data[p], data[p + 1], data[p + 2])) stack.push(next);
        }
      }
      if (cells.length >= minPixels) regions.push(cells);
    }
  }

  regions.sort((a, b) => b.length - a.length);
  const polygons: GeoJSON.Polygon[] = [];
  for (const cells of regions.slice(0, maxRegions)) {
    const hull = convexHull(cells);
    if (hull.length < 3) continue;
    const ring = hull.map(([x, y]) => locate(x, y));
    ring.push(ring[0]);
    polygons.push({ type: 'Polygon', coordinates: [ring] });
  }
  return polygons;
}

function pixelToLonLat(
  x: number,
  y: number,
  width: number,
  height: number,
  bounds: TraceImageBounds
): [number, number] {
  const [[south, west], [north, east]] = bounds;
  const lon = west + ((x + 0.5) / width) * (east - west);
  const lat = north - ((y + 0.5) / height) * (north - south);
  return [lon, lat];
}

const HUE_MAX = 120;

/** Hue on the red-to-green ramp. Grey and blue are ignored. Deep red counts as red. */
export function redGreenHue(r: number, g: number, b: number): number | null {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (max < 18 || delta / max < 0.18) return null;
  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  if (hue >= 330) return 0;
  // Leaf green often sits past 120. Keep it with the green end of the slider.
  if (hue > 165) return null;
  if (hue > HUE_MAX) return HUE_MAX;
  return hue;
}

/** Interior breaks, evenly spaced from red (0) to green (120). */
export function evenHueBreaks(zoneCount: number): number[] {
  const count = Math.max(2, Math.min(8, Math.round(zoneCount)));
  const step = HUE_MAX / count;
  return Array.from({ length: count - 1 }, (_, i) => Math.round(step * (i + 1)));
}

/** Connected regions of one colour, as polygons on the image bounds. */
export function polygonsForColor(args: {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  color: Rgb;
  tolerance: number;
  bounds: TraceImageBounds;
  placement?: TracePlacement | null;
  minPixels?: number;
  maxRegions?: number;
}): GeoJSON.Polygon[] {
  return componentPolygons({
    data: args.data,
    width: args.width,
    height: args.height,
    bounds: args.bounds,
    placement: args.placement,
    minPixels: args.minPixels ?? 12,
    maxRegions: args.maxRegions ?? 40,
    matches: (r, g, b) => closeEnough(r, g, b, args.color, args.tolerance),
  });
}

/** Every matching patch as one zone geometry. */
export function geometryForColor(args: {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  color: Rgb;
  tolerance: number;
  bounds: TraceImageBounds;
  placement?: TracePlacement | null;
  minPixels?: number;
}): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  return polygonsToGeometry(polygonsForColor({ ...args, maxRegions: 200 }));
}

export type HueBandGeometry = {
  geom: GeoJSON.Polygon | GeoJSON.MultiPolygon;
  hue: number;
};

/** One geometry per hue band between red and green. */
export function geometriesForHueBands(args: {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  bounds: TraceImageBounds;
  placement?: TracePlacement | null;
  breaks: number[];
  minPixels?: number;
}): HueBandGeometry[] {
  const edges = [0, ...args.breaks, HUE_MAX];
  const bands: HueBandGeometry[] = [];
  for (let i = 0; i < edges.length - 1; i += 1) {
    const start = edges[i];
    const end = edges[i + 1];
    const last = i === edges.length - 2;
    const polygons = componentPolygons({
      data: args.data,
      width: args.width,
      height: args.height,
      bounds: args.bounds,
      placement: args.placement,
      minPixels: args.minPixels ?? 12,
      maxRegions: 400,
      matches: (r, g, b) => {
        const hue = redGreenHue(r, g, b);
        if (hue == null) return false;
        return last ? hue >= start && hue <= end : hue >= start && hue < end;
      },
    });
    const geom = polygonsToGeometry(polygons);
    if (!geom) continue;
    bands.push({ geom, hue: (start + end) / 2 });
  }
  return bands;
}

export function parseHexColor(hex: string): Rgb | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const n = Number.parseInt(match[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
