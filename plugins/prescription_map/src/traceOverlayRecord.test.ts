import { describe, expect, it } from 'vitest';
import { parseTraceOverlay, referenceNameFromImage } from './traceOverlayRecord';

describe('trace overlay record', () => {
  it('keeps a placed overlay and drops a record with no image', () => {
    const overlay = parseTraceOverlay({
      imageUrl: 'https://example.test/overlay.jpg',
      storagePath: 'farms/farm_1/prescription_maps/pm_ref/overlay.jpg',
      name: 'block.tif',
      opacity: 0.4,
      lat: -33.9,
      lon: 115.1,
      widthM: 90,
      heightM: 60,
      rotationDeg: -8,
    });
    expect(overlay?.heightM).toBe(60);
    expect(parseTraceOverlay({ name: 'missing image' })).toBeNull();
  });

  it('names the reference layer from the image file', () => {
    expect(referenceNameFromImage('DJI_0978.JPG')).toBe('DJI_0978');
  });
});
