import { describe, expect, it } from 'vitest';
import { evenHueBreaks, geometriesForHueBands, geometryForColor, polygonsForColor, redGreenHue } from './traceColorZones';

describe('polygonsForColor', () => {
  it('builds one polygon for a red block and ignores the background', () => {
    const width = 20;
    const height = 20;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 4; y < 14; y += 1) {
      for (let x = 4; x < 14; x += 1) {
        const i = (y * width + x) * 4;
        data[i] = 220;
        data[i + 1] = 20;
        data[i + 2] = 20;
        data[i + 3] = 255;
      }
    }
    const polygons = polygonsForColor({
      data,
      width,
      height,
      color: { r: 210, g: 30, b: 25 },
      tolerance: 30,
      bounds: [
        [-33.92, 115.07],
        [-33.91, 115.08],
      ],
      minPixels: 8,
    });
    expect(polygons).toHaveLength(1);
    expect(polygons[0].coordinates[0].length).toBeGreaterThan(3);
  });

  it('puts separate patches of one colour into one zone', () => {
    const width = 40;
    const height = 20;
    const data = new Uint8ClampedArray(width * height * 4);
    const paint = (x0: number, y0: number) => {
      for (let y = y0; y < y0 + 8; y += 1) {
        for (let x = x0; x < x0 + 8; x += 1) {
          const i = (y * width + x) * 4;
          data[i] = 220;
          data[i + 1] = 20;
          data[i + 2] = 20;
          data[i + 3] = 255;
        }
      }
    };
    paint(2, 4);
    paint(28, 4);
    const geom = geometryForColor({
      data,
      width,
      height,
      color: { r: 210, g: 30, b: 25 },
      tolerance: 30,
      bounds: [
        [-33.92, 115.07],
        [-33.91, 115.08],
      ],
      minPixels: 8,
    });
    expect(geom?.type).toBe('MultiPolygon');
    if (geom?.type === 'MultiPolygon') expect(geom.coordinates).toHaveLength(2);
  });

  it('splits red and green into two hue zones at the default break', () => {
    expect(redGreenHue(220, 20, 20)).toBe(0);
    expect(redGreenHue(0, 180, 0)).toBeCloseTo(120);
    expect(redGreenHue(40, 140, 50)).toBe(120);
    expect(evenHueBreaks(3)).toEqual([40, 80]);
    const width = 40;
    const height = 16;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        const green = x >= width / 2;
        data[i] = green ? 0 : 220;
        data[i + 1] = green ? 180 : 20;
        data[i + 2] = green ? 0 : 20;
        data[i + 3] = 255;
      }
    }
    const bands = geometriesForHueBands({
      data,
      width,
      height,
      bounds: [
        [-33.92, 115.07],
        [-33.91, 115.08],
      ],
      breaks: [60],
      minPixels: 8,
    });
    expect(bands).toHaveLength(2);
    expect(bands[0].hue).toBeLessThan(60);
    expect(bands[1].hue).toBeGreaterThan(60);
  });

  it('groups every patch in one hue band into a single zone', () => {
    const width = 48;
    const height = 24;
    const data = new Uint8ClampedArray(width * height * 4);
    const paint = (x0: number, y0: number, rgb: [number, number, number]) => {
      for (let y = y0; y < y0 + 8; y += 1) {
        for (let x = x0; x < x0 + 8; x += 1) {
          const i = (y * width + x) * 4;
          data[i] = rgb[0];
          data[i + 1] = rgb[1];
          data[i + 2] = rgb[2];
          data[i + 3] = 255;
        }
      }
    };
    paint(2, 2, [220, 30, 20]);
    paint(14, 2, [220, 30, 20]);
    paint(26, 2, [220, 200, 20]);
    paint(38, 2, [40, 140, 50]);
    paint(38, 14, [40, 140, 50]);
    const bands = geometriesForHueBands({
      data,
      width,
      height,
      bounds: [
        [-33.92, 115.07],
        [-33.91, 115.08],
      ],
      breaks: [40, 80],
      minPixels: 8,
    });
    expect(bands).toHaveLength(3);
    expect(bands[0].geom.type).toBe('MultiPolygon');
    expect(bands[2].geom.type).toBe('MultiPolygon');
    if (bands[0].geom.type === 'MultiPolygon') expect(bands[0].geom.coordinates).toHaveLength(2);
    if (bands[2].geom.type === 'MultiPolygon') expect(bands[2].geom.coordinates).toHaveLength(2);
  });
});