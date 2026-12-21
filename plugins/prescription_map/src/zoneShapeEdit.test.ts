import { describe, expect, it } from 'vitest';
import { deleteRingVertex, insertRingVertex, moveRingVertex, outerRingOf } from './zoneShapeEdit';

const square: GeoJSON.Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 0],
    ],
  ],
};

describe('zoneShapeEdit', () => {
  it('moves, inserts, and refuses to delete a triangle', () => {
    const ring = outerRingOf(square);
    expect(ring).toHaveLength(4);
    const moved = moveRingVertex(ring!, 1, [2, 0]);
    expect(moved[1]).toEqual([2, 0]);
    const inserted = insertRingVertex(moved, 0, [1, 0]);
    expect(inserted).toHaveLength(5);
    const triangle = deleteRingVertex(ring!, 0);
    expect(triangle).toHaveLength(3);
    expect(deleteRingVertex(triangle!, 0)).toBeNull();
    expect(deleteRingVertex(inserted, 1)).toHaveLength(4);
  });
});
