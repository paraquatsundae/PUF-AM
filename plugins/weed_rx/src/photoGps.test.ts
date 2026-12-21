import { describe, expect, it } from 'vitest';
import { readPhotoGps } from './photoGps';
import { photoFootprintMetres, photoLeafletBounds } from './weedGround';

function gpsJpeg(): Uint8Array {
  const pack = (...ns: number[]) => {
    const out = new Uint8Array(ns.length * 4);
    const view = new DataView(out.buffer);
    ns.forEach((n, i) => view.setUint32(i * 4, n, true));
    return out;
  };
  const rationals = pack(33, 1, 55, 1, 0, 1, 115, 1, 4, 1, 0, 1, 30, 1);
  const entry = (tag: number, typ: number, count: number, value: number) => {
    const out = new Uint8Array(12);
    const view = new DataView(out.buffer);
    view.setUint16(0, tag, true);
    view.setUint16(2, typ, true);
    view.setUint32(4, count, true);
    view.setUint32(8, value, true);
    return out;
  };
  const ascii = (text: string) => {
    const raw = new Uint8Array(4);
    raw[0] = text.charCodeAt(0);
    return new DataView(raw.buffer).getUint32(0, true);
  };
  const gpsEntries = [
    entry(1, 2, 2, ascii('S')),
    entry(2, 5, 3, 104),
    entry(3, 2, 2, ascii('E')),
    entry(4, 5, 3, 128),
    entry(5, 2, 2, ascii('0')),
    entry(6, 5, 1, 152),
  ];
  const gpsIfd = new Uint8Array(2 + gpsEntries.length * 12 + 4);
  new DataView(gpsIfd.buffer).setUint16(0, 6, true);
  gpsEntries.forEach((item, i) => gpsIfd.set(item, 2 + i * 12));
  const ifd0 = new Uint8Array(2 + 12 + 4);
  new DataView(ifd0.buffer).setUint16(0, 1, true);
  ifd0.set(entry(0x8825, 4, 1, 26), 2);
  const header = new Uint8Array(8);
  header[0] = 0x49;
  header[1] = 0x49;
  header[2] = 0x2a;
  new DataView(header.buffer).setUint32(4, 8, true);
  const body = new Uint8Array(header.length + ifd0.length + gpsIfd.length + rationals.length);
  body.set(header, 0);
  body.set(ifd0, 8);
  body.set(gpsIfd, 26);
  body.set(rationals, 104);
  const payload = new Uint8Array(6 + body.length);
  payload.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 0);
  payload.set(body, 6);
  const app = new Uint8Array(4 + payload.length);
  app[0] = 0xff;
  app[1] = 0xe1;
  new DataView(app.buffer).setUint16(2, payload.length + 2, false);
  app.set(payload, 4);
  const xmp = new TextEncoder().encode('drone-dji:RelativeAltitude="28.5" drone-dji:FlightYawDegree="90"');
  const jpeg = new Uint8Array(2 + app.length + xmp.length + 2);
  jpeg[0] = 0xff;
  jpeg[1] = 0xd8;
  jpeg.set(app, 2);
  jpeg.set(xmp, 2 + app.length);
  jpeg[jpeg.length - 2] = 0xff;
  jpeg[jpeg.length - 1] = 0xd9;
  return jpeg;
}

describe('photo GPS and footprint', () => {
  it('reads GPS, relative altitude, and yaw from a jpeg', () => {
    const gps = readPhotoGps(gpsJpeg());
    expect(gps?.lat).toBeCloseTo(-(33 + 55 / 60), 5);
    expect(gps?.lon).toBeCloseTo(115 + 4 / 60, 5);
    expect(gps?.altitudeM).toBeCloseTo(28.5);
    expect(gps?.yawDeg).toBe(90);
  });

  it('reads a drone XMP location when the jpeg has no EXIF GPS block', () => {
    const jpeg = new TextEncoder().encode(
      'drone-dji:GpsLatitude="-33.91" drone-dji:GpsLongitude="115.08" drone-dji:RelativeAltitude="42"'
    );
    const gps = readPhotoGps(jpeg);
    expect(gps?.lat).toBeCloseTo(-33.91);
    expect(gps?.lon).toBeCloseTo(115.08);
    expect(gps?.altitudeM).toBe(42);
  });

  it('builds a footprint around the photo coordinates', () => {
    const [[south, west], [north, east]] = photoLeafletBounds({
      lat: -33.9,
      lon: 115,
      widthM: 1000,
      heightM: 500,
    });
    expect(south).toBeLessThan(-33.9);
    expect(north).toBeGreaterThan(-33.9);
    expect(west).toBeLessThan(115);
    expect(east).toBeGreaterThan(115);
    expect((north - south) * 111320).toBeGreaterThan(490);
    expect((north - south) * 111320).toBeLessThan(510);
  });

  it('uses the manual width when altitude is missing, then the scale', () => {
    const sized = photoFootprintMetres({
      imageWidthPx: 4000,
      imageHeightPx: 3000,
      altitudeM: null,
      manualWidthM: 80,
      scale: 2,
    });
    expect(sized.widthM).toBe(160);
    expect(sized.heightM).toBe(120);
  });
});