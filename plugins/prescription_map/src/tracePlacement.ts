import { offsetMetresToLatLon } from '../../weed_rx/src/weedGround';
import type { TraceImageBounds } from './traceTiff';

const METRES_PER_DEGREE_LAT = 111_320;

/** Where one trace image sits on the map. Rotation is degrees clockwise. */
export type TracePlacement = {
  lat: number;
  lon: number;
  widthM: number;
  heightM: number;
  rotationDeg: number;
};

export function placementFromBounds(
  bounds: TraceImageBounds,
  rotationDeg = 0
): TracePlacement {
  const [[south, west], [north, east]] = bounds;
  const lat = (south + north) / 2;
  const lon = (west + east) / 2;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  return {
    lat,
    lon,
    widthM: Math.max(1, (east - west) * METRES_PER_DEGREE_LAT * Math.abs(cosLat)),
    heightM: Math.max(1, (north - south) * METRES_PER_DEGREE_LAT),
    rotationDeg,
  };
}

function cornerOffset(placement: TracePlacement, eastM: number, northM: number): [number, number] {
  const rad = (placement.rotationDeg * Math.PI) / 180;
  const east = eastM * Math.cos(rad) + northM * Math.sin(rad);
  const north = -eastM * Math.sin(rad) + northM * Math.cos(rad);
  return offsetMetresToLatLon(placement.lat, placement.lon, east, north);
}

/** Axis-aligned box around the rotated image, for framing the map. */
export function boundsFromPlacement(placement: TracePlacement): TraceImageBounds {
  const halfW = placement.widthM / 2;
  const halfH = placement.heightM / 2;
  const corners = [
    cornerOffset(placement, -halfW, -halfH),
    cornerOffset(placement, halfW, -halfH),
    cornerOffset(placement, halfW, halfH),
    cornerOffset(placement, -halfW, halfH),
  ];
  const lons = corners.map((corner) => corner[0]);
  const lats = corners.map((corner) => corner[1]);
  return [
    [Math.min(...lats), Math.min(...lons)],
    [Math.max(...lats), Math.max(...lons)],
  ];
}

/** Image pixel to [lon, lat], honouring stretch and rotation. */
export function lonLatOnPlacement(
  x: number,
  y: number,
  width: number,
  height: number,
  placement: TracePlacement
): [number, number] {
  const eastM = ((x + 0.5) / width - 0.5) * placement.widthM;
  const northM = (0.5 - (y + 0.5) / height) * placement.heightM;
  return cornerOffset(placement, eastM, northM);
}

export function nudgePlacement(
  placement: TracePlacement,
  eastM: number,
  northM: number
): TracePlacement {
  const [lon, lat] = offsetMetresToLatLon(placement.lat, placement.lon, eastM, northM);
  return { ...placement, lat, lon };
}

export const TRACE_STRETCH_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;
export type TraceStretchHandle = (typeof TRACE_STRETCH_HANDLES)[number];
export type TraceAdjustHandle = TraceStretchHandle | 'move' | 'rotate';

const MIN_SIZE_M = 1;

const OPPOSITE_HANDLE: Record<TraceStretchHandle, TraceStretchHandle> = {
  nw: 'se',
  n: 's',
  ne: 'sw',
  e: 'w',
  se: 'nw',
  s: 'n',
  sw: 'ne',
  w: 'e',
};

/** Local image axes: +x is image right, +y is image top, before rotation. */
function localFromLatLon(placement: TracePlacement, lat: number, lon: number): { x: number; y: number } {
  const north = (lat - placement.lat) * METRES_PER_DEGREE_LAT;
  const east =
    (lon - placement.lon) * METRES_PER_DEGREE_LAT * Math.cos((placement.lat * Math.PI) / 180);
  const rad = (placement.rotationDeg * Math.PI) / 180;
  return {
    x: east * Math.cos(rad) - north * Math.sin(rad),
    y: east * Math.sin(rad) + north * Math.cos(rad),
  };
}

function latLonFromLocal(placement: TracePlacement, eastM: number, northM: number): [number, number] {
  const [lon, lat] = cornerOffset(placement, eastM, northM);
  return [lat, lon];
}

function handleLocal(
  handle: TraceStretchHandle | 'rotate',
  placement: TracePlacement
): { x: number; y: number } {
  const halfW = placement.widthM / 2;
  const halfH = placement.heightM / 2;
  switch (handle) {
    case 'nw':
      return { x: -halfW, y: halfH };
    case 'n':
      return { x: 0, y: halfH };
    case 'ne':
      return { x: halfW, y: halfH };
    case 'e':
      return { x: halfW, y: 0 };
    case 'se':
      return { x: halfW, y: -halfH };
    case 's':
      return { x: 0, y: -halfH };
    case 'sw':
      return { x: -halfW, y: -halfH };
    case 'w':
      return { x: -halfW, y: 0 };
    case 'rotate':
      return { x: 0, y: halfH + Math.max(8, placement.heightM * 0.12) };
  }
}

/** Leaflet [lat, lon] of a stretch, move, or rotate handle. */
export function handleLatLon(placement: TracePlacement, handle: TraceAdjustHandle): [number, number] {
  if (handle === 'move') return [placement.lat, placement.lon];
  const local = handleLocal(handle, placement);
  return latLonFromLocal(placement, local.x, local.y);
}

/** Four image corners as Leaflet [lat, lon], clockwise from the north-west. */
export function placementCorners(placement: TracePlacement): [number, number][] {
  return (['nw', 'ne', 'se', 'sw'] as const).map((handle) => handleLatLon(placement, handle));
}

/**
 * Stretch from one handle. The opposite corner or edge stays put.
 * Dragging past that fixed side stops at 1 m rather than flipping the image.
 */
export function resizePlacement(
  start: TracePlacement,
  handle: TraceStretchHandle,
  lat: number,
  lon: number
): TracePlacement {
  const fixedLatLon = handleLatLon(start, OPPOSITE_HANDLE[handle]);
  const pointer = localFromLatLon(start, lat, lon);
  const fixed = localFromLatLon(start, fixedLatLon[0], fixedLatLon[1]);
  const eastSide = handle === 'e' || handle === 'ne' || handle === 'se';
  const westSide = handle === 'w' || handle === 'nw' || handle === 'sw';
  const northSide = handle === 'n' || handle === 'ne' || handle === 'nw';
  const southSide = handle === 's' || handle === 'se' || handle === 'sw';

  let widthM = start.widthM;
  let heightM = start.heightM;
  let cx = 0;
  let cy = 0;

  if (eastSide || westSide) {
    const span = eastSide ? pointer.x - fixed.x : fixed.x - pointer.x;
    widthM = Math.max(MIN_SIZE_M, span);
    cx = eastSide ? fixed.x + widthM / 2 : fixed.x - widthM / 2;
  }
  if (northSide || southSide) {
    const span = northSide ? pointer.y - fixed.y : fixed.y - pointer.y;
    heightM = Math.max(MIN_SIZE_M, span);
    cy = northSide ? fixed.y + heightM / 2 : fixed.y - heightM / 2;
  }

  const [nextLat, nextLon] = latLonFromLocal(start, cx, cy);
  return {
    lat: nextLat,
    lon: nextLon,
    widthM,
    heightM,
    rotationDeg: start.rotationDeg,
  };
}

/** Point the top of the image toward the dragged rotate handle. */
export function rotatePlacementToward(
  start: TracePlacement,
  lat: number,
  lon: number
): TracePlacement {
  const north = (lat - start.lat) * METRES_PER_DEGREE_LAT;
  const east =
    (lon - start.lon) * METRES_PER_DEGREE_LAT * Math.cos((start.lat * Math.PI) / 180);
  if (Math.hypot(east, north) < 0.5) return start;
  return { ...start, rotationDeg: (Math.atan2(east, north) * 180) / Math.PI };
}

/** Shift the image so a grabbed point follows the pointer. */
export function movePlacementByGrab(
  start: TracePlacement,
  grabLat: number,
  grabLon: number,
  lat: number,
  lon: number
): TracePlacement {
  return {
    ...start,
    lat: start.lat + (lat - grabLat),
    lon: start.lon + (lon - grabLon),
  };
}
