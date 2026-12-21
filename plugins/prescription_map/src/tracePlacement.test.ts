import { describe, expect, it } from 'vitest';
import { offsetMetresToLatLon } from '../../weed_rx/src/weedGround';
import {
  boundsFromPlacement,
  handleLatLon,
  lonLatOnPlacement,
  placementFromBounds,
  resizePlacement,
  rotatePlacementToward,
} from './tracePlacement';

const bounds: [[number, number], [number, number]] = [
  [-33.92, 115.07],
  [-33.91, 115.08],
];

describe('trace placement', () => {
  it('keeps the centre of an unrotated image at the centre of its bounds', () => {
    const placement = placementFromBounds(bounds);
    const [lon, lat] = lonLatOnPlacement(9.5, 9.5, 20, 20, placement);
    expect(lat).toBeCloseTo(-33.915, 4);
    expect(lon).toBeCloseTo(115.075, 4);
  });

  it('turns the top of the image toward the east after a quarter turn', () => {
    const placement = { ...placementFromBounds(bounds), rotationDeg: 90 };
    const [lon, lat] = lonLatOnPlacement(10, 0, 20, 20, placement);
    expect(lon).toBeGreaterThan(placement.lon);
    expect(Math.abs(lat - placement.lat)).toBeLessThan(0.0003);
    const box = boundsFromPlacement(placement);
    expect(box[0][0]).toBeLessThan(placement.lat);
    expect(box[1][0]).toBeGreaterThan(placement.lat);
  });

  it('stretches the east edge and leaves the west edge where it was', () => {
    const start = {
      lat: -33.915,
      lon: 115.075,
      widthM: 100,
      heightM: 50,
      rotationDeg: 0,
    };
    const east = handleLatLon(start, 'e');
    const [lon] = offsetMetresToLatLon(east[0], east[1], 20, 0);
    const next = resizePlacement(start, 'e', east[0], lon);
    expect(next.widthM).toBeCloseTo(120, 1);
    expect(next.heightM).toBeCloseTo(50, 1);
    const westBefore = handleLatLon(start, 'w');
    const westAfter = handleLatLon(next, 'w');
    expect(westAfter[0]).toBeCloseTo(westBefore[0], 6);
    expect(westAfter[1]).toBeCloseTo(westBefore[1], 6);
  });

  it('stretches a corner and leaves the opposite corner where it was', () => {
    const start = {
      lat: -33.915,
      lon: 115.075,
      widthM: 100,
      heightM: 50,
      rotationDeg: 0,
    };
    const ne = handleLatLon(start, 'ne');
    const [lon, lat] = offsetMetresToLatLon(ne[0], ne[1], 10, 10);
    const next = resizePlacement(start, 'ne', lat, lon);
    expect(next.widthM).toBeCloseTo(110, 1);
    expect(next.heightM).toBeCloseTo(60, 1);
    const swBefore = handleLatLon(start, 'sw');
    const swAfter = handleLatLon(next, 'sw');
    expect(swAfter[0]).toBeCloseTo(swBefore[0], 6);
    expect(swAfter[1]).toBeCloseTo(swBefore[1], 6);
  });

  it('turns the image so the top points toward the rotate handle', () => {
    const start = {
      lat: -33.915,
      lon: 115.075,
      widthM: 100,
      heightM: 50,
      rotationDeg: 0,
    };
    const [lon, lat] = offsetMetresToLatLon(start.lat, start.lon, 40, 0);
    const next = rotatePlacementToward(start, lat, lon);
    expect(next.rotationDeg).toBeCloseTo(90, 0);
    expect(next.widthM).toBe(start.widthM);
    expect(next.lat).toBe(start.lat);
  });
});
