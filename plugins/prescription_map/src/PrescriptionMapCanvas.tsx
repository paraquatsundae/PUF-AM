import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, useMap } from 'react-leaflet';
import { getBasemapPack, type BasemapPack } from '../../../src/lib/basemapPack';
import { blocksToLeafletBounds } from '../../../src/lib/farmBounds';
import L from '../../../src/lib/leaflet-setup';
import { blockPolygonPathStyle } from '../../../src/lib/mapBlockAnalytics';
import type { OrchardBlock } from '../../../src/lib/mapStore';
import { asFeature } from '../../../src/lib/paddockExclusions';
import { OrchardMapBasemapLayers } from '../../../src/components/map/OrchardMapBasemapLayers';
import { PaddockNameLayer } from '../../../src/components/map/PaddockNameLayer';
import { HighlightDrawModeBar } from '../../../src/components/map/HighlightDrawModeBar';
import { HighlightPaintLayer } from '../../../src/components/map/HighlightPaintLayer';
import type { PrescriptionZone } from './prescriptionMapTypes';
import { TraceOverlayLayers } from './TraceOverlay';
import type { TraceImage } from './useTraceOverlay';
import type { TraceImageBounds } from './traceTiff';
import { ZoneVertexEditor } from './ZoneVertexEditor';
import type { HighlightDrawMode, HighlightLatLng } from '../../../src/lib/highlightPaintStroke';

function PaddockOutline({
  blocks,
  selectedPaddockId,
  traceActive,
}: {
  blocks: OrchardBlock[];
  selectedPaddockId: string | null;
  traceActive: boolean;
}) {
  const map = useMap();
  useEffect(() => {
    const group = L.featureGroup().addTo(map);
    for (const block of blocks) {
      const feature = asFeature(block.geojson);
      if (!feature) continue;
      const style = blockPolygonPathStyle({
        isHighlighted: block.id === selectedPaddockId,
        showRiskHeat: false,
        analyticsView: 'risk',
      });
      const layer = L.geoJSON(feature, {
        style: traceActive ? { ...style, fill: false, fillOpacity: 0 } : style,
      });
      layer.addTo(group);
    }
    return () => {
      map.removeLayer(group);
    };
  }, [map, blocks, selectedPaddockId, traceActive]);
  return null;
}

function ZoneLayers({
  zones,
  selectedIds,
  highlightDiff,
  traceActive,
}: {
  zones: PrescriptionZone[];
  selectedIds: Set<string>;
  highlightDiff: boolean;
  traceActive: boolean;
}) {
  const map = useMap();
  useEffect(() => {
    const group = L.featureGroup().addTo(map);
    for (const zone of zones) {
      const feature = { type: 'Feature' as const, properties: {}, geometry: zone.geojson };
      const selected = selectedIds.has(zone.id);
      const stroke = zone.color?.stroke;
      const fill = zone.color?.fill;
      L.geoJSON(feature, {
        style: {
          color: highlightDiff ? '#7c3aed' : selected ? '#0f172a' : (stroke ?? '#ea580c'),
          weight: selected ? 3 : 2,
          fillColor: highlightDiff ? '#a78bfa' : (fill ?? '#f97316'),
          fillOpacity: traceActive ? 0.12 : selected ? 0.5 : 0.32,
        },
      }).addTo(group);
    }
    return () => {
      map.removeLayer(group);
    };
  }, [map, zones, selectedIds, highlightDiff, traceActive]);
  return null;
}

function FramePaddock({
  blocks,
  paddockId,
  imageBounds,
  frameKey,
}: {
  blocks: OrchardBlock[];
  paddockId: string | null;
  imageBounds: TraceImageBounds[];
  frameKey: string;
}) {
  const map = useMap();
  const imageBoundsRef = useRef(imageBounds);
  imageBoundsRef.current = imageBounds;
  useEffect(() => {
    map.invalidateSize();
    const located = imageBoundsRef.current;
    if (located.length > 0) {
      let south = Infinity;
      let west = Infinity;
      let north = -Infinity;
      let east = -Infinity;
      for (const [[s, w], [n, e]] of located) {
        south = Math.min(south, s);
        west = Math.min(west, w);
        north = Math.max(north, n);
        east = Math.max(east, e);
      }
      map.fitBounds(
        [
          [south, west],
          [north, east],
        ],
        { padding: [48, 48], maxZoom: 24, animate: false }
      );
      return;
    }
    const chosen = paddockId ? blocks.filter((b) => b.id === paddockId) : blocks;
    const bounds = blocksToLeafletBounds(chosen.length > 0 ? chosen : blocks);
    if (!bounds) return;
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 17, animate: false });
    // Fit when the paddock or the set of trace images changes. Overlay stretch
    // and move rewrite image bounds; those edits must not reset the zoom.
  }, [map, blocks, paddockId, frameKey]);
  return null;
}

export function MapInstanceBridge({ onMap }: { onMap: (map: L.Map | null) => void }) {
  const map = useMap();
  useEffect(() => {
    onMap(map);
    return () => onMap(null);
  }, [map, onMap]);
  return null;
}

type Props = {
  farmId?: string;
  blocks: OrchardBlock[];
  paddockId: string | null;
  zones: PrescriptionZone[];
  selectedZoneIds: Set<string>;
  highlightDiff?: boolean;
  canDraw: boolean;
  onMap: (map: L.Map | null) => void;
  drawing: boolean;
  drawMode: HighlightDrawMode;
  onDrawMode: (mode: HighlightDrawMode) => void;
  draftGeo: GeoJSON.Feature | GeoJSON.Geometry | null;
  onAcceptStroke: (stroke: HighlightLatLng[], widthM: number) => void;
  onUndo: () => void;
  canUndo: boolean;
  onCommitPaint: () => void;
  onCancelDraw: () => void;
  traceImages?: TraceImage[];
  traceSelectedId?: string | null;
  onTraceMove?: (id: string, placement: import('./tracePlacement').TracePlacement) => void;
  traceMapOpacity?: number;
  traceZones?: PrescriptionZone[];
  editingZone?: PrescriptionZone | null;
  onZoneShape?: (geojson: GeoJSON.Polygon | GeoJSON.MultiPolygon) => void;
};

export function PrescriptionMapCanvas(props: Props) {
  const {
    farmId,
    blocks,
    paddockId,
    zones,
    selectedZoneIds,
    highlightDiff = false,
    canDraw,
    onMap,
    drawing,
    drawMode,
    onDrawMode,
    draftGeo,
    onAcceptStroke,
    onUndo,
    canUndo,
    onCommitPaint,
    onCancelDraw,
    traceImages = [],
    traceSelectedId = null,
    onTraceMove,
    traceMapOpacity = 0.55,
    traceZones = [],
    editingZone = null,
    onZoneShape,
  } = props;
  const traceActive = traceImages.length > 0 || traceZones.length > 0;
  const imageFrameKey = traceImages.map((image) => image.id).join('|');
  const locatedKey = traceImages
    .map((image) => (image.bounds ? image.bounds.flat().join(',') : ''))
    .filter(Boolean)
    .join('|');
  const locatedBounds = useMemo(
    () => traceImages.flatMap((image) => (image.bounds ? [image.bounds] : [])),
    [locatedKey]
  );

  const [basemapPack, setBasemapPack] = useState<BasemapPack | null>(null);
  const [packReady, setPackReady] = useState(!farmId);

  const center = useMemo(() => {
    const bounds = blocksToLeafletBounds(blocks);
    if (!bounds) return [-33.9249, 115.075] as [number, number];
    return [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2] as [
      number,
      number,
    ];
  }, [blocks]);

  useEffect(() => {
    if (!farmId) {
      setBasemapPack(null);
      setPackReady(true);
      return;
    }
    let cancelled = false;
    setPackReady(false);
    getBasemapPack(farmId).then(
      (pack) => {
        if (!cancelled) {
          setBasemapPack(pack);
          setPackReady(true);
        }
      },
      () => {
        if (!cancelled) {
          setBasemapPack(null);
          setPackReady(true);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [farmId]);

  const paintMode = drawMode === 'paint';

  return (
    <div className="relative h-[min(78vh,920px)] min-h-[560px] w-full rounded-xl overflow-hidden border border-slate-200">
      <MapContainer center={center} zoom={15} maxZoom={24} className="h-full w-full">
        {packReady && (
          <OrchardMapBasemapLayers
            farmId={farmId || ''}
            mapLayer="satellite"
            basemapPack={basemapPack}
            isOnline={typeof navigator === 'undefined' ? true : navigator.onLine}
          />
        )}
        <MapInstanceBridge onMap={onMap} />
        <TraceOverlayLayers
          images={traceImages}
          mapOpacity={traceMapOpacity}
          zones={traceZones}
          blocks={blocks}
          paddockId={paddockId}
          selectedId={traceSelectedId}
          moving
          onMove={onTraceMove}
        />
        <PaddockOutline
          blocks={blocks}
          selectedPaddockId={paddockId}
          traceActive={traceActive}
        />
        <ZoneLayers
          zones={editingZone ? zones.filter((zone) => zone.id !== editingZone.id) : zones}
          selectedIds={selectedZoneIds}
          highlightDiff={highlightDiff}
          traceActive={traceActive}
        />
        {editingZone && onZoneShape && (
          <ZoneVertexEditor zone={editingZone} onCommit={onZoneShape} />
        )}
        <PaddockNameLayer blocks={blocks} />
        <FramePaddock
          blocks={blocks}
          paddockId={paddockId}
          imageBounds={locatedBounds}
          frameKey={imageFrameKey}
        />
        {canDraw && paintMode && drawing && (
          <HighlightPaintLayer
            painting
            draftGeo={draftGeo}
            onStrokeEnd={onAcceptStroke}
          />
        )}
      </MapContainer>

      {canDraw && drawing && (
        <>
          <HighlightDrawModeBar mode={drawMode} onMode={onDrawMode} />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1100] flex flex-wrap justify-center gap-2 pointer-events-auto max-w-full px-2">
            {paintMode && draftGeo && (
              <button
                type="button"
                onClick={onCommitPaint}
                className="px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold shadow"
              >
                Add zone
              </button>
            )}
            {canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="px-3 py-2 rounded-lg bg-white/95 border text-sm font-medium shadow"
              >
                Undo stroke
              </button>
            )}
            <button
              type="button"
              onClick={onCancelDraw}
              className="px-3 py-2 rounded-lg bg-white/95 border text-sm font-medium shadow"
            >
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  );
}