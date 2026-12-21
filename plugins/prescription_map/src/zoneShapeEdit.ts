/** Outer-ring edits for a prescription zone. Does not touch the paddock boundary. */

export function openRing(ring: GeoJSON.Position[]): GeoJSON.Position[] {
  if (ring.length < 2) return ring.slice();
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1);
  return ring.slice();
}

export function closeRing(ring: GeoJSON.Position[]): GeoJSON.Position[] {
  if (ring.length === 0) return ring;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return ring.slice();
  return [...ring, first];
}

export function outerRingOf(geom: GeoJSON.Polygon | GeoJSON.MultiPolygon): GeoJSON.Position[] | null {
  const rings = geom.type === 'Polygon' ? geom.coordinates : geom.coordinates[0];
  if (!rings || rings.length === 0 || rings[0].length < 4) return null;
  return openRing(rings[0]);
}

export function geometryWithOuterRing(
  geom: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  open: GeoJSON.Position[]
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  if (open.length < 3) return null;
  const closed = closeRing(open);
  if (geom.type === 'Polygon') {
    return { type: 'Polygon', coordinates: [closed, ...geom.coordinates.slice(1)] };
  }
  const [first, ...rest] = geom.coordinates;
  if (!first) return { type: 'Polygon', coordinates: [closed] };
  return {
    type: 'MultiPolygon',
    coordinates: [[closed, ...first.slice(1)], ...rest],
  };
}

export function moveRingVertex(
  ring: GeoJSON.Position[],
  index: number,
  point: GeoJSON.Position
): GeoJSON.Position[] {
  return ring.map((p, i) => (i === index ? point : p));
}

export function deleteRingVertex(ring: GeoJSON.Position[], index: number): GeoJSON.Position[] | null {
  if (ring.length <= 3) return null;
  return ring.filter((_, i) => i !== index);
}

export function insertRingVertex(
  ring: GeoJSON.Position[],
  afterIndex: number,
  point: GeoJSON.Position
): GeoJSON.Position[] {
  const next = ring.slice();
  next.splice(afterIndex + 1, 0, point);
  return next;
}
