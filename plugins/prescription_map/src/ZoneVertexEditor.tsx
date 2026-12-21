import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from '../../../src/lib/leaflet-setup';
import type { PrescriptionZone } from './prescriptionMapTypes';
import {
  deleteRingVertex,
  geometryWithOuterRing,
  insertRingVertex,
  moveRingVertex,
  outerRingOf,
} from './zoneShapeEdit';

function dot(selected: boolean, small: boolean): L.DivIcon {
  const size = small ? 12 : selected ? 18 : 14;
  const bg = small ? '#ffffff' : selected ? '#0f172a' : '#ea580c';
  return L.divIcon({
    className: 'rx-zone-vertex',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35)"></div>`,
  });
}

/**
 * Edit one zone's outer ring. The paddock boundary layer is not part of this editor.
 */
export function ZoneVertexEditor({
  zone,
  onCommit,
}: {
  zone: PrescriptionZone;
  onCommit: (geojson: GeoJSON.Polygon | GeoJSON.MultiPolygon) => void;
}) {
  const map = useMap();
  const selectedRef = useRef<number | null>(null);
  const ringRef = useRef<GeoJSON.Position[]>([]);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  useEffect(() => {
    const initial = outerRingOf(zone.geojson);
    if (!initial) return;
    ringRef.current = initial;
    selectedRef.current = null;
    const markers: L.Marker[] = [];
    const polygon = L.polygon(
      initial.map(([lng, lat]) => [lat, lng] as [number, number]),
      {
        color: zone.color?.stroke ?? '#ea580c',
        weight: 3,
        dashArray: '6 4',
        fillColor: zone.color?.fill ?? '#fb923c',
        fillOpacity: 0.2,
        interactive: false,
      }
    ).addTo(map);

    const commit = (next: GeoJSON.Position[]) => {
      const geo = geometryWithOuterRing(zone.geojson, next);
      if (geo) onCommitRef.current(geo);
    };

    const paint = () => {
      const ring = ringRef.current;
      polygon.setLatLngs(ring.map(([lng, lat]) => [lat, lng] as [number, number]));
      for (const marker of markers) {
        marker.off();
        map.removeLayer(marker);
      }
      markers.length = 0;
      ring.forEach((point, index) => {
        const marker = L.marker([point[1], point[0]], {
          draggable: true,
          icon: dot(selectedRef.current === index, false),
          zIndexOffset: 1000,
          keyboard: false,
        });
        marker.on('click', (event: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(event);
          selectedRef.current = index;
          paint();
        });
        marker.on('drag', () => {
          const ll = marker.getLatLng();
          polygon.setLatLngs(
            moveRingVertex(ring, index, [ll.lng, ll.lat]).map(
              ([lng, lat]) => [lat, lng] as [number, number]
            )
          );
        });
        marker.on('dragend', () => {
          const ll = marker.getLatLng();
          ringRef.current = moveRingVertex(ringRef.current, index, [ll.lng, ll.lat]);
          selectedRef.current = index;
          commit(ringRef.current);
        });
        marker.addTo(map);
        markers.push(marker);
      });
      ring.forEach((point, index) => {
        const next = ring[(index + 1) % ring.length];
        const mid: [number, number] = [(point[1] + next[1]) / 2, (point[0] + next[0]) / 2];
        const edge = L.marker(mid, {
          draggable: true,
          icon: dot(false, true),
          zIndexOffset: 900,
          keyboard: false,
        });
        edge.on('dragend', () => {
          const ll = edge.getLatLng();
          ringRef.current = insertRingVertex(ringRef.current, index, [ll.lng, ll.lat]);
          selectedRef.current = index + 1;
          commit(ringRef.current);
        });
        edge.addTo(map);
        markers.push(edge);
      });
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (selectedRef.current == null) return;
      const next = deleteRingVertex(ringRef.current, selectedRef.current);
      if (!next) return;
      event.preventDefault();
      ringRef.current = next;
      selectedRef.current = Math.min(selectedRef.current, next.length - 1);
      commit(next);
    };

    paint();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      for (const marker of markers) {
        marker.off();
        map.removeLayer(marker);
      }
      map.removeLayer(polygon);
    };
  }, [map, zone]);

  return null;
}
