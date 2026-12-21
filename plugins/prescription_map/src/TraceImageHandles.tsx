import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from '../../../src/lib/leaflet-setup';
import {
  handleLatLon,
  movePlacementByGrab,
  placementCorners,
  resizePlacement,
  rotatePlacementToward,
  TRACE_STRETCH_HANDLES,
  type TraceAdjustHandle,
  type TracePlacement,
  type TraceStretchHandle,
} from './tracePlacement';

const HANDLE_PANE = 'rxTraceHandles';

function ensureHandlePane(map: L.Map): string {
  if (!map.getPane(HANDLE_PANE)) {
    const pane = map.createPane(HANDLE_PANE);
    pane.style.zIndex = '650';
    pane.style.pointerEvents = 'none';
  }
  return HANDLE_PANE;
}

function handleIcon(handle: TraceAdjustHandle): L.DivIcon {
  const size = handle === 'move' || handle === 'rotate' ? 22 : handle.length === 1 ? 18 : 20;
  const round = handle === 'n' || handle === 'e' || handle === 's' || handle === 'w' || handle === 'move' || handle === 'rotate';
  const bg = handle === 'rotate' ? '#1d4ed8' : handle === 'move' ? '#0f172a' : '#ffffff';
  const border = handle === 'move' || handle === 'rotate' ? '#ffffff' : '#0f172a';
  const cursor =
    handle === 'move'
      ? 'move'
      : handle === 'rotate'
        ? 'grab'
        : handle === 'n' || handle === 's'
          ? 'ns-resize'
          : handle === 'e' || handle === 'w'
            ? 'ew-resize'
            : handle === 'nw' || handle === 'se'
              ? 'nwse-resize'
              : 'nesw-resize';
  return L.divIcon({
    className: 'rx-trace-handle',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:${round ? '9999px' : '2px'};background:${bg};border:2px solid ${border};box-shadow:0 1px 3px rgba(0,0,0,.4);cursor:${cursor}"></div>`,
  });
}

function isStretchHandle(handle: TraceAdjustHandle): handle is TraceStretchHandle {
  return (TRACE_STRETCH_HANDLES as readonly string[]).includes(handle);
}

/**
 * Corner and midpoint handles stretch the selected trace image.
 * The centre grip moves it; the handle above the top edge rotates it.
 */
export function TraceImageHandles({
  placement,
  onChange,
}: {
  placement: TracePlacement;
  onChange: (placement: TracePlacement) => void;
}) {
  const map = useMap();
  const placementRef = useRef(placement);
  const onChangeRef = useRef(onChange);
  const draggingRef = useRef<TraceAdjustHandle | null>(null);
  const paintRef = useRef<(skip?: TraceAdjustHandle | null) => void>(() => {});
  if (!draggingRef.current) placementRef.current = placement;
  onChangeRef.current = onChange;

  useEffect(() => {
    const pane = ensureHandlePane(map);
    const outline = L.polygon(placementCorners(placementRef.current), {
      pane,
      color: '#0f172a',
      weight: 1,
      dashArray: '5 4',
      fill: false,
      interactive: false,
    }).addTo(map);
    const stem = L.polyline(
      [handleLatLon(placementRef.current, 'n'), handleLatLon(placementRef.current, 'rotate')],
      { pane, color: '#1d4ed8', weight: 2, interactive: false }
    ).addTo(map);

    const handles: TraceAdjustHandle[] = [...TRACE_STRETCH_HANDLES, 'move', 'rotate'];
    const markers = new Map<TraceAdjustHandle, L.Marker>();
    let dragOrigin: TracePlacement | null = null;
    let dragGrab: [number, number] | null = null;

    const paint = (skip?: TraceAdjustHandle | null) => {
      const current = placementRef.current;
      outline.setLatLngs(placementCorners(current));
      stem.setLatLngs([handleLatLon(current, 'n'), handleLatLon(current, 'rotate')]);
      for (const handle of handles) {
        if (handle === skip) continue;
        markers.get(handle)?.setLatLng(handleLatLon(current, handle));
      }
    };
    paintRef.current = paint;

    for (const handle of handles) {
      const marker = L.marker(handleLatLon(placementRef.current, handle), {
        pane,
        draggable: true,
        icon: handleIcon(handle),
        keyboard: false,
        zIndexOffset: handle === 'move' ? 20 : 40,
      });
      marker.on('dragstart', () => {
        draggingRef.current = handle;
        dragOrigin = placementRef.current;
        dragGrab = handleLatLon(dragOrigin, handle);
        map.dragging.disable();
      });
      marker.on('drag', () => {
        const start = dragOrigin ?? placementRef.current;
        const ll = marker.getLatLng();
        let next = start;
        if (handle === 'move') {
          const grab = dragGrab ?? handleLatLon(start, 'move');
          next = movePlacementByGrab(start, grab[0], grab[1], ll.lat, ll.lng);
        } else if (handle === 'rotate') {
          next = rotatePlacementToward(start, ll.lat, ll.lng);
        } else if (isStretchHandle(handle)) {
          next = resizePlacement(start, handle, ll.lat, ll.lng);
        }
        placementRef.current = next;
        onChangeRef.current(next);
        paint(handle);
        if (handle === 'move' || handle === 'rotate') {
          marker.setLatLng(handleLatLon(next, handle));
        }
      });
      marker.on('dragend', () => {
        draggingRef.current = null;
        dragOrigin = null;
        dragGrab = null;
        map.dragging.enable();
        paint();
      });
      marker.addTo(map);
      markers.set(handle, marker);
    }

    paint();
    return () => {
      paintRef.current = () => {};
      draggingRef.current = null;
      map.dragging.enable();
      map.removeLayer(outline);
      map.removeLayer(stem);
      for (const marker of markers.values()) {
        marker.off();
        map.removeLayer(marker);
      }
    };
  }, [map]);

  useEffect(() => {
    if (draggingRef.current) return;
    paintRef.current();
  }, [placement]);

  return null;
}
