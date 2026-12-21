import { describe, expect, it } from 'vitest';
import { isTiffFile, leafletBoundsFromGeoTiff } from './traceTiff';

describe('traceTiff', () => {
  it('recognises tiff names even when the browser leaves the type blank', () => {
    expect(isTiffFile({ name: 'block.tif', type: '' })).toBe(true);
    expect(isTiffFile({ name: 'block.TIFF', type: 'application/octet-stream' })).toBe(true);
    expect(isTiffFile({ name: 'block.jpg', type: 'image/jpeg' })).toBe(false);
  });

  it('places a longitude-latitude tiff on its own bounds', () => {
    const bounds = leafletBoundsFromGeoTiff(
      [115.07, -33.92, 115.08, -33.91],
      { GeographicTypeGeoKey: 4326 }
    );
    expect(bounds).toEqual([
      [-33.92, 115.07],
      [-33.91, 115.08],
    ]);
  });

  it('does not treat a projected grid as longitude and latitude', () => {
    expect(
      leafletBoundsFromGeoTiff([400000, 6200000, 401000, 6201000], { ProjectedCSTypeGeoKey: 32750 })
    ).toBeNull();
  });
});