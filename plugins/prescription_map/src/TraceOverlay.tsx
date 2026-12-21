import { Fragment, useEffect, useRef, useState } from 'react';
import { useMap } from 'react-leaflet';
import { blocksToLeafletBounds } from '../../../src/lib/farmBounds';
import L from '../../../src/lib/leaflet-setup';
import type { OrchardBlock } from '../../../src/lib/mapStoreTypes';
import { HueZoneControls } from './HueZoneControls';
import { TraceImageHandles } from './TraceImageHandles';
import { zoneColorFromHex } from './prescriptionZoneColors';
import type { PrescriptionMapDoc, PrescriptionZone } from './prescriptionMapTypes';
import { geometryForColor, parseHexColor } from './traceColorZones';
import { offsetMetresToLatLon } from '../../weed_rx/src/weedGround';
import { nudgePlacement, placementFromBounds, type TracePlacement } from './tracePlacement';
import type { TraceImage, TraceImageBounds } from './useTraceOverlay';
import type { ColoredZoneGeometry } from './usePrescriptionMapCommands';

const TRACE_PANE = 'rxTrace';

function ensureTracePane(map: L.Map): string {
  if (!map.getPane(TRACE_PANE)) {
    const pane = map.createPane(TRACE_PANE);
    pane.style.zIndex = '350';
  }
  return TRACE_PANE;
}

function placementForImage(
  image: TraceImage,
  fallback: TraceImageBounds | null
): TracePlacement | null {
  if (image.placement) return image.placement;
  const bounds = image.bounds ?? fallback;
  return bounds ? placementFromBounds(bounds) : null;
}

function PlacedTraceImage({
  image,
  placement,
  draggable,
  onMove,
}: {
  image: TraceImage;
  placement: TracePlacement;
  draggable: boolean;
  onMove: (placement: TracePlacement) => void;
}) {
  const map = useMap();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const placementRef = useRef(placement);
  const onMoveRef = useRef(onMove);
  placementRef.current = placement;
  onMoveRef.current = onMove;

  useEffect(() => {
    const pane = map.getPane('rxTrace') ?? map.getPanes().overlayPane;
    const img = document.createElement('img');
    img.className = 'leaflet-image-layer leaflet-interactive';
    img.src = image.url;
    img.alt = image.name;
    img.style.position = 'absolute';
    img.style.maxWidth = 'none';
    img.style.maxHeight = 'none';
    img.style.transformOrigin = 'center center';
    pane.appendChild(img);
    imgRef.current = img;

    const onPointerDown = (event: PointerEvent) => {
      if (img.style.pointerEvents !== 'auto') return;
      event.preventDefault();
      event.stopPropagation();
      map.dragging.disable();
      const start = map.mouseEventToLatLng(event);
      const origin = placementRef.current;
      const move = (ev: PointerEvent) => {
        const now = map.mouseEventToLatLng(ev);
        const northM = (now.lat - start.lat) * 111_320;
        const eastM = (now.lng - start.lng) * 111_320 * Math.cos((origin.lat * Math.PI) / 180);
        onMoveRef.current(nudgePlacement(origin, eastM, northM));
      };
      const up = () => {
        map.dragging.enable();
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    };
    img.addEventListener('pointerdown', onPointerDown);
    return () => {
      img.removeEventListener('pointerdown', onPointerDown);
      img.remove();
      imgRef.current = null;
      map.dragging.enable();
    };
  }, [map, image.url, image.name]);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    img.style.opacity = String(image.opacity);
    img.style.pointerEvents = draggable ? 'auto' : 'none';
    img.style.cursor = draggable ? 'move' : 'default';
    const update = () => {
      const current = placementRef.current;
      const center = map.latLngToLayerPoint([current.lat, current.lon]);
      const [eastLon, eastLat] = offsetMetresToLatLon(current.lat, current.lon, current.widthM / 2, 0);
      const [northLon, northLat] = offsetMetresToLatLon(current.lat, current.lon, 0, current.heightM / 2);
      const east = map.latLngToLayerPoint([eastLat, eastLon]);
      const north = map.latLngToLayerPoint([northLat, northLon]);
      const halfW = Math.hypot(east.x - center.x, east.y - center.y);
      const halfH = Math.hypot(north.x - center.x, north.y - center.y);
      img.style.width = `${halfW * 2}px`;
      img.style.height = `${halfH * 2}px`;
      const topLeft = L.point(center.x - halfW, center.y - halfH);
      L.DomUtil.setPosition(img, topLeft);
      img.style.transform = `translate3d(${topLeft.x}px, ${topLeft.y}px, 0) rotate(${current.rotationDeg}deg)`;
    };
    update();
    map.on('move zoom viewreset', update);
    return () => {
      map.off('move zoom viewreset', update);
    };
  }, [map, image.opacity, placement, draggable]);

  return null;
}

export function TraceOverlayLayers({
  images,
  mapOpacity,
  zones,
  blocks,
  paddockId,
  selectedId,
  moving,
  onMove,
}: {
  images: TraceImage[];
  mapOpacity: number;
  zones: PrescriptionZone[];
  blocks: OrchardBlock[];
  paddockId: string | null;
  selectedId?: string | null;
  moving?: boolean;
  onMove?: (id: string, placement: TracePlacement) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (images.length === 0) return;
    ensureTracePane(map);
  }, [map, images.length]);

  const chosen = paddockId ? blocks.filter((b) => b.id === paddockId) : blocks;
  const fallback = blocksToLeafletBounds(chosen.length > 0 ? chosen : blocks);

  useEffect(() => {
    if (zones.length === 0) return;
    const pane = ensureTracePane(map);
    const group = L.featureGroup().addTo(map);
    for (const zone of zones) {
      L.geoJSON(
        { type: 'Feature', properties: {}, geometry: zone.geojson } as GeoJSON.Feature,
        {
          pane,
          style: {
            color: zone.color?.stroke ?? '#0f172a',
            weight: 1,
            fillColor: zone.color?.fill ?? '#64748b',
            fillOpacity: mapOpacity,
          },
        }
      ).addTo(group);
    }
    return () => {
      map.removeLayer(group);
    };
  }, [map, zones, mapOpacity]);

  return (
    <>
      {images.map((image) => {
        const placement = placementForImage(image, fallback);
        if (!placement) return null;
        const selected = Boolean(moving && image.id === selectedId && onMove);
        return (
          <Fragment key={image.id}>
            <PlacedTraceImage
              image={image}
              placement={placement}
              draggable={selected}
              onMove={(next) => onMove?.(image.id, next)}
            />
            {selected && onMove && (
              <TraceImageHandles
                placement={placement}
                onChange={(next) => onMove(image.id, next)}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
}

function TracePlacementControls({
  image,
  paddockBounds,
  onPlacement,
}: {
  image: TraceImage;
  paddockBounds: TraceImageBounds | null;
  onPlacement: (placement: TracePlacement) => void;
}) {
  const placement =
    image.placement ??
    (image.bounds ?? paddockBounds ? placementFromBounds((image.bounds ?? paddockBounds) as TraceImageBounds) : null);
  if (!placement) {
    return <p className="text-xs text-slate-500">Select a paddock to place this image.</p>;
  }
  return (
    <div className="space-y-1 pt-1">
      {paddockBounds && (
        <button
          type="button"
          className="rounded border px-2 py-0.5 text-xs"
          onClick={() => onPlacement(placementFromBounds(paddockBounds))}
        >
          Fit to paddock
        </button>
      )}
      <p className="text-xs text-slate-600 tabular-nums">
        {Math.round(placement.widthM)} × {Math.round(placement.heightM)} m · {Math.round(placement.rotationDeg)}°
      </p>
      <p className="text-xs text-slate-500">
        Drag a corner or edge handle on the map to stretch the image. Drag the centre grip or the
        image itself to move it. Drag the blue handle to rotate.
      </p>
    </div>
  );
}

export function TraceOverlayControls({
  images,
  selectedId,
  underlayMapId,
  mapOpacity,
  maps,
  currentMapId,
  paddockBounds,
  canUndoColorZones,
  canSaveReference,
  savingReference,
  onAdd,
  onRemove,
  onSelect,
  onOpacity,
  onPlacement,
  onSaveReference,
  onUnderlayMap,
  onMapOpacity,
  onCreateColorZones,
  onUndoColorZones,
}: {
  images: TraceImage[];
  selectedId: string | null;
  underlayMapId: string;
  mapOpacity: number;
  maps: PrescriptionMapDoc[];
  currentMapId: string;
  paddockBounds: TraceImageBounds | null;
  canUndoColorZones: boolean;
  canSaveReference: boolean;
  savingReference: boolean;
  onAdd: (file: File) => void;
  onRemove: (id: string) => void;
  onSelect: (id: string) => void;
  onOpacity: (id: string, value: number) => void;
  onPlacement: (id: string, placement: TracePlacement) => void;
  onSaveReference: (id: string) => void;
  onUnderlayMap: (id: string) => void;
  onMapOpacity: (value: number) => void;
  onCreateColorZones: (zones: ColoredZoneGeometry[]) => void;
  onUndoColorZones: () => void;
}) {
  const [color, setColor] = useState('#e11d48');
  const [tolerance, setTolerance] = useState(32);
  const choices = maps.filter(
    (map) => map.id !== currentMapId && (map.zones.length > 0 || Boolean(map.traceOverlay))
  );
  const selected = images.find((image) => image.id === selectedId) ?? null;

  const createFromColor = () => {
    if (!selected) {
      window.alert('Select a trace image first.');
      return;
    }
    const bounds = selected.bounds ?? paddockBounds;
    const placement = selected.placement ?? (bounds ? placementFromBounds(bounds) : null);
    if (!bounds || !placement) {
      window.alert('Select a paddock so the image has a place on the map.');
      return;
    }
    const rgb = parseHexColor(color);
    if (!rgb) return;
    const geom = geometryForColor({
      data: selected.pixels,
      width: selected.width,
      height: selected.height,
      color: rgb,
      tolerance,
      bounds,
      placement,
    });
    if (!geom) {
      window.alert('No areas of that colour were large enough to become a zone.');
      return;
    }
    onCreateColorZones([{ geom, color: zoneColorFromHex(color) }]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-sm cursor-pointer">
          Add image
          <input
            type="file"
            accept="image/*,.tif,.tiff"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              e.target.value = '';
              if (file) onAdd(file);
            }}
          />
        </label>
        <select
          className="rounded-lg border px-2 py-1.5 text-sm"
          value={underlayMapId}
          onChange={(e) => onUnderlayMap(e.target.value)}
        >
          <option value="">No map underlay</option>
          {choices.map((map) => (
            <option key={map.id} value={map.id}>
              {map.name}
            </option>
          ))}
        </select>
      </div>
      {images.map((image) => (
        <div key={image.id} className="rounded-lg border px-2 py-2 space-y-1">
          <div className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="trace-image"
              checked={image.id === selectedId}
              onChange={() => onSelect(image.id)}
              aria-label={`Use ${image.name} for colour zones`}
            />
            <span className="truncate flex-1">{image.name}</span>
            <button type="button" className="text-xs underline" onClick={() => onRemove(image.id)}>
              Remove
            </button>
          </div>
          <label className="flex items-center gap-3 text-xs text-slate-600">
            <span className="w-16">Opacity</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(image.opacity * 100)}
              onChange={(e) => onOpacity(image.id, Number(e.target.value) / 100)}
              className="flex-1"
            />
            <span className="w-8 tabular-nums">{Math.round(image.opacity * 100)}</span>
          </label>
          {image.id === selectedId && (
            <TracePlacementControls
              image={image}
              paddockBounds={paddockBounds}
              onPlacement={(placement) => onPlacement(image.id, placement)}
            />
          )}
          {image.id === selectedId && canSaveReference && (
            <button
              type="button"
              className="rounded border px-2 py-0.5 text-xs disabled:opacity-40"
              disabled={savingReference}
              onClick={() => onSaveReference(image.id)}
            >
              {savingReference ? 'Saving…' : 'Save as reference layer'}
            </button>
          )}
        </div>
      ))}
      {underlayMapId && (
        <label className="flex items-center gap-3 text-xs text-slate-600">
          <span className="w-16">Map</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(mapOpacity * 100)}
            onChange={(e) => onMapOpacity(Number(e.target.value) / 100)}
            className="flex-1"
          />
          <span className="w-8 tabular-nums">{Math.round(mapOpacity * 100)}</span>
        </label>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs text-slate-600 flex items-center gap-2">
          Colour
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        <label className="text-xs text-slate-600 flex items-center gap-2">
          Match
          <input
            type="range"
            min={0}
            max={80}
            value={tolerance}
            onChange={(e) => setTolerance(Number(e.target.value))}
          />
        </label>
        <button
          type="button"
          className="px-2 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40"
          disabled={!selected}
          onClick={createFromColor}
        >
          Zone from colour
        </button>
        <button
          type="button"
          className="px-2 py-1.5 rounded-lg border text-xs disabled:opacity-40"
          disabled={!canUndoColorZones}
          onClick={onUndoColorZones}
        >
          Undo colour zones
        </button>
      </div>
      <HueZoneControls
        image={selected}
        bounds={selected?.bounds ?? paddockBounds}
        placement={
          selected?.placement ??
          (selected?.bounds ?? paddockBounds
            ? placementFromBounds((selected?.bounds ?? paddockBounds) as TraceImageBounds)
            : null)
        }
        onCreate={onCreateColorZones}
      />
      <p className="text-xs text-slate-500">
        Tick an image, then stretch it with the corner and edge handles until it fits the paddock.
        Drag the image or the centre grip to move it. Pick a colour to make one zone, drawn in that
        colour. Hue zones split the image from red to green. A JPEG or PNG with GPS starts at that
        location. Save as reference layer keeps the placed image so it can be opened again.
      </p>
    </div>
  );
}
