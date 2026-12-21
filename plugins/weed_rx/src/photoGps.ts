export type PhotoGps = {
  lat: number;
  lon: number;
  altitudeM: number | null;
  yawDeg: number | null;
};

function dmsToDeg(parts: number[], ref: string): number {
  const deg = parts[0] + parts[1] / 60 + (parts[2] ?? 0) / 3600;
  return ref === 'S' || ref === 'W' ? -deg : deg;
}

function rationals(view: DataView, offset: number, count: number, little: boolean): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const at = offset + i * 8;
    const n = view.getUint32(at, little);
    const d = view.getUint32(at + 4, little);
    out.push(d ? n / d : 0);
  }
  return out;
}

function ifdMap(view: DataView, offset: number, little: boolean): Map<number, [number, number, number]> {
  const count = view.getUint16(offset, little);
  const entries = new Map<number, [number, number, number]>();
  let pos = offset + 2;
  for (let i = 0; i < count; i += 1) {
    const tag = view.getUint16(pos, little);
    const typ = view.getUint16(pos + 2, little);
    const n = view.getUint32(pos + 4, little);
    const val = view.getUint32(pos + 8, little);
    entries.set(tag, [typ, n, val]);
    pos += 12;
  }
  return entries;
}

function ascii(view: DataView, entry: [number, number, number], little: boolean): string {
  const [, n, val] = entry;
  const bytes: number[] = [];
  if (n <= 4) {
    const packed = new DataView(new ArrayBuffer(4));
    packed.setUint32(0, val, little);
    for (let i = 0; i < n; i += 1) bytes.push(packed.getUint8(i));
  } else {
    for (let i = 0; i < n; i += 1) bytes.push(view.getUint8(val + i));
  }
  return String.fromCharCode(...bytes).split('\u0000')[0];
}

export function gpsFromTiff(bytes: Uint8Array): Omit<PhotoGps, 'yawDeg'> & { yawDeg: number | null } | null {
  if (bytes.length < 16) return null;
  const little = bytes[0] === 0x49 && bytes[1] === 0x49;
  const big = bytes[0] === 0x4d && bytes[1] === 0x4d;
  if (!little && !big) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ifd0 = view.getUint32(4, little);
  const root = ifdMap(view, ifd0, little);
  const gpsPtr = root.get(0x8825);
  if (!gpsPtr) return null;
  const gps = ifdMap(view, gpsPtr[2], little);
  const lat = gps.get(2);
  const lon = gps.get(4);
  if (!lat || !lon) return null;
  const latRef = gps.get(1) ? ascii(view, gps.get(1) as [number, number, number], little) : 'N';
  const lonRef = gps.get(3) ? ascii(view, gps.get(3) as [number, number, number], little) : 'E';
  let altitudeM: number | null = null;
  if (gps.get(6)) {
    altitudeM = rationals(view, (gps.get(6) as [number, number, number])[2], 1, little)[0];
    if (gps.get(5) && ascii(view, gps.get(5) as [number, number, number], little) === '1') {
      altitudeM = -altitudeM;
    }
  }
  return {
    lat: dmsToDeg(rationals(view, lat[2], 3, little), latRef),
    lon: dmsToDeg(rationals(view, lon[2], 3, little), lonRef),
    altitudeM,
    yawDeg: null,
  };
}

function xmpNumber(text: string, key: string): number | null {
  const token = `${key}="`;
  const at = text.indexOf(token);
  if (at < 0) return null;
  const start = at + token.length;
  const end = text.indexOf('"', start);
  if (end < 0) return null;
  const value = Number(text.slice(start, end));
  return Number.isFinite(value) ? value : null;
}

function xmpFields(bytes: Uint8Array): {
  altitudeM?: number;
  yawDeg?: number;
  lat?: number;
  lon?: number;
} {
  const text = new TextDecoder('latin1').decode(bytes);
  const out: { altitudeM?: number; yawDeg?: number; lat?: number; lon?: number } = {};
  const altitudeM = xmpNumber(text, 'RelativeAltitude');
  const yawDeg = xmpNumber(text, 'FlightYawDegree');
  const lat = xmpNumber(text, 'GpsLatitude');
  const lon = xmpNumber(text, 'GpsLongitude');
  if (altitudeM != null) out.altitudeM = altitudeM;
  if (yawDeg != null) out.yawDeg = yawDeg;
  if (lat != null) out.lat = lat;
  if (lon != null) out.lon = lon;
  return out;
}

function findExifTiff(bytes: Uint8Array): Uint8Array | null {
  const marker = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
  for (let i = 0; i < bytes.length - 8; i += 1) {
    let match = true;
    for (let j = 0; j < marker.length; j += 1) {
      if (bytes[i + j] !== marker[j]) {
        match = false;
        break;
      }
    }
    if (match) return bytes.subarray(i + marker.length);
  }
  return null;
}

export function readPhotoGps(bytes: Uint8Array): PhotoGps | null {
  const tiff = findExifTiff(bytes);
  const gps = tiff ? gpsFromTiff(tiff) : null;
  const extra = xmpFields(bytes);
  const lat = gps && Number.isFinite(gps.lat) ? gps.lat : extra.lat;
  const lon = gps && Number.isFinite(gps.lon) ? gps.lon : extra.lon;
  if (lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return {
    lat,
    lon,
    altitudeM: extra.altitudeM ?? gps?.altitudeM ?? null,
    yawDeg: extra.yawDeg ?? gps?.yawDeg ?? null,
  };
}
