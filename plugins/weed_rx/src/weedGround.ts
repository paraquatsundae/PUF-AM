/** Metres on the ground for one photo pixel, and a local east/north offset. */

export function groundSampleDistanceM(
  altitudeM: number,
  focalMm: number,
  sensorWidthMm: number,
  imageWidthPx: number
): number {
  if (altitudeM <= 0 || focalMm <= 0 || sensorWidthMm <= 0 || imageWidthPx <= 0) return 0;
  return (sensorWidthMm / focalMm) * (altitudeM / imageWidthPx);
}

/** Ground width and height of one photo. Manual width is used when altitude is missing, then multiplied by scale. */
export function photoFootprintMetres(args: {
  imageWidthPx: number;
  imageHeightPx: number;
  altitudeM: number | null;
  focalMm?: number;
  sensorWidthMm?: number;
  manualWidthM: number;
  scale: number;
}): { widthM: number; heightM: number } {
  const focal = args.focalMm ?? 8.8;
  const sensor = args.sensorWidthMm ?? 6.3;
  const aspect = args.imageWidthPx > 0 ? args.imageHeightPx / args.imageWidthPx : 1;
  const fromAltitude =
    args.altitudeM != null && args.altitudeM > 0
      ? groundSampleDistanceM(args.altitudeM, focal, sensor, args.imageWidthPx) * args.imageWidthPx
      : 0;
  const base = fromAltitude > 0 ? fromAltitude : Math.max(args.manualWidthM, 1);
  const widthM = base * (args.scale > 0 ? args.scale : 1);
  return { widthM, heightM: widthM * aspect };
}

export function areaM2FromPixels(pixelArea: number, gsdM: number): number {
  if (pixelArea <= 0 || gsdM <= 0) return 0;
  return pixelArea * gsdM * gsdM;
}

const METRES_PER_DEGREE_LAT = 111_320;

export function offsetMetresToLatLon(
  lat: number,
  lon: number,
  eastM: number,
  northM: number
): [number, number] {
  const dLat = northM / METRES_PER_DEGREE_LAT;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const dLon = eastM / (METRES_PER_DEGREE_LAT * (Math.abs(cosLat) < 1e-6 ? 1e-6 : cosLat));
  return [lon + dLon, lat + dLat];
}

/** Leaflet bounds [[south, west], [north, east]] centred on the photo, independent of any paddock. */
export function photoLeafletBounds(args: {
  lat: number;
  lon: number;
  widthM: number;
  heightM: number;
}): [[number, number], [number, number]] {
  const [westLon] = offsetMetresToLatLon(args.lat, args.lon, -args.widthM / 2, 0);
  const [eastLon] = offsetMetresToLatLon(args.lat, args.lon, args.widthM / 2, 0);
  const [, southLat] = offsetMetresToLatLon(args.lat, args.lon, 0, -args.heightM / 2);
  const [, northLat] = offsetMetresToLatLon(args.lat, args.lon, 0, args.heightM / 2);
  return [
    [Math.min(southLat, northLat), Math.min(westLon, eastLon)],
    [Math.max(southLat, northLat), Math.max(westLon, eastLon)],
  ];
}

/** Image x right, y down. Yaw degrees clockwise from north. Returns east, north metres. */
export function pixelOffsetToEnu(
  dxPx: number,
  dyPx: number,
  gsdM: number,
  yawDeg: number
): { eastM: number; northM: number } {
  const east = dxPx * gsdM;
  const north = -dyPx * gsdM;
  const yaw = (yawDeg * Math.PI) / 180;
  return {
    eastM: east * Math.cos(yaw) + north * Math.sin(yaw),
    northM: -east * Math.sin(yaw) + north * Math.cos(yaw),
  };
}
