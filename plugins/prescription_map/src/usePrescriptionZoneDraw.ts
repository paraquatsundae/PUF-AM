/**
 * Zone drawing for prescription maps — same click-points / paint modes as map highlights.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Map as LeafletMap } from 'leaflet';
import L from '../../../src/lib/leaflet-setup';
import {
  cancelActiveDrawer,
  startActiveDrawer,
  type LeafletDrawHandler,
} from '../../../src/lib/mapDrawHelpers';
import {
  HIGHLIGHT_PAINT_DEFAULT_WIDTH_M,
  appendPaintStroke,
  cancelPaintSession,
  defaultHighlightDrawMode,
  emptyHighlightPaintSession,
  readStoredHighlightDrawMode,
  undoLastPaintStroke,
  writeStoredHighlightDrawMode,
  type HighlightDrawMode,
  type HighlightLatLng,
  type HighlightPaintSession,
} from '../../../src/lib/highlightPaintStroke';

const ZONE_POLY_STYLE = {
  color: '#c2410c',
  fillColor: '#ea580c',
  fillOpacity: 0.28,
  weight: 2,
};

const DRAW_MODE_KEY = 'pufam.prescriptionDrawMode';

function coarsePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

function sessionStorageOrNull(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

function readStoredMode(): HighlightDrawMode | null {
  const storage = sessionStorageOrNull();
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAW_MODE_KEY);
    if (raw === 'points' || raw === 'paint') return raw;
  } catch {
    /* ignore */
  }
  return null;
}

function writeStoredMode(mode: HighlightDrawMode): void {
  const storage = sessionStorageOrNull();
  if (!storage) return;
  try {
    storage.setItem(DRAW_MODE_KEY, mode);
  } catch {
    /* ignore */
  }
}

export function usePrescriptionZoneDraw({
  onZoneGeometry,
}: {
  onZoneGeometry: (geo: GeoJSON.Polygon | GeoJSON.MultiPolygon) => void;
}) {
  const [mapInstance, setMapInstance] = useState<LeafletMap | null>(null);
  const activeDrawerRef = useRef<LeafletDrawHandler | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [draftGeo, setDraftGeo] = useState<GeoJSON.Feature | GeoJSON.Geometry | null>(null);
  const [drawMode, setDrawModeState] = useState<HighlightDrawMode>(() => {
    return readStoredMode() ?? defaultHighlightDrawMode(coarsePointer());
  });
  const [paintSession, setPaintSession] = useState<HighlightPaintSession>(
    emptyHighlightPaintSession
  );
  const [paintWidthM, setPaintWidthM] = useState(HIGHLIGHT_PAINT_DEFAULT_WIDTH_M);

  const drawingRef = useRef(false);
  drawingRef.current = drawing;
  const modeRef = useRef(drawMode);
  modeRef.current = drawMode;
  const paintSessionRef = useRef(paintSession);
  paintSessionRef.current = paintSession;

  const startPointsDrawer = useCallback(() => {
    if (!mapInstance) return false;
    if (!(L as { Draw?: unknown }).Draw) return false;
    try {
      startActiveDrawer(
        activeDrawerRef,
        new (L as any).Draw.Polygon(mapInstance, { shapeOptions: ZONE_POLY_STYLE })
      );
      return true;
    } catch {
      cancelActiveDrawer(activeDrawerRef);
      return false;
    }
  }, [mapInstance, activeDrawerRef]);

  const beginPlacement = useCallback(
    (mode: HighlightDrawMode) => {
      setPaintSession(emptyHighlightPaintSession());
      setDraftGeo(null);
      if (mode === 'points') {
        if (!startPointsDrawer()) {
          setDrawing(false);
          return;
        }
      } else {
        cancelActiveDrawer(activeDrawerRef);
      }
      setDrawing(true);
    },
    [activeDrawerRef, startPointsDrawer]
  );

  const startDraw = useCallback(() => {
    if (!mapInstance) return;
    beginPlacement(modeRef.current);
  }, [mapInstance, beginPlacement]);

  const cancelDraw = useCallback(() => {
    const cleared = cancelPaintSession();
    setPaintSession(cleared.session);
    setDraftGeo(cleared.draft);
    setDrawing(false);
    cancelActiveDrawer(activeDrawerRef);
  }, [activeDrawerRef]);

  const setDrawMode = useCallback(
    (mode: HighlightDrawMode) => {
      setDrawModeState(mode);
      writeStoredMode(mode);
      if (!drawingRef.current) return;
      if (mode === 'paint') {
        cancelActiveDrawer(activeDrawerRef);
        return;
      }
      if (paintSessionRef.current.strokes.length > 0) {
        cancelActiveDrawer(activeDrawerRef);
        return;
      }
      if (!startPointsDrawer()) setDrawing(false);
    },
    [activeDrawerRef, startPointsDrawer]
  );

  const acceptPaintStroke = useCallback((stroke: HighlightLatLng[], widthM: number) => {
    if (!drawingRef.current || modeRef.current !== 'paint') return false;
    const width = widthM > 0 ? widthM : HIGHLIGHT_PAINT_DEFAULT_WIDTH_M;
    const next = appendPaintStroke(paintSessionRef.current, stroke, width);
    if (!next.accepted) return false;
    setPaintWidthM(width);
    setPaintSession(next.session);
    setDraftGeo(next.draft);
    return true;
  }, []);

  const undoPaint = useCallback(() => {
    const next = undoLastPaintStroke(paintSessionRef.current, paintWidthM);
    setPaintSession(next.session);
    setDraftGeo(next.draft);
    if (next.session.strokes.length === 0 && modeRef.current === 'points') {
      startPointsDrawer();
    }
  }, [paintWidthM, startPointsDrawer]);

  const commitDraft = useCallback(() => {
    if (!draftGeo) return;
    const geom =
      draftGeo.type === 'Feature'
        ? draftGeo.geometry
        : (draftGeo as GeoJSON.Geometry);
    if (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon') return;
    onZoneGeometry(geom);
    setDraftGeo(null);
    setPaintSession(emptyHighlightPaintSession());
    setDrawing(false);
    cancelActiveDrawer(activeDrawerRef);
  }, [draftGeo, onZoneGeometry, activeDrawerRef]);

  useEffect(() => {
    if (!mapInstance) return;
    const DrawEvent = (L as unknown as { Draw?: { Event?: Record<string, string> } }).Draw?.Event;
    const CREATED = DrawEvent?.CREATED || 'draw:created';
    const onCreated = (e: {
      layerType?: string;
      layer: L.Layer & { toGeoJSON?: () => GeoJSON.Feature; remove?: () => void };
    }) => {
      if (!drawingRef.current || modeRef.current !== 'points') return;
      if (e.layerType && e.layerType !== 'polygon') return;
      try {
        const geojson = e.layer.toGeoJSON?.();
        if (geojson?.geometry) {
          const g = geojson.geometry;
          if (g.type === 'Polygon' || g.type === 'MultiPolygon') {
            onZoneGeometry(g);
          }
        }
      } catch {
        /* ignore */
      }
      try {
        e.layer.remove?.();
        mapInstance.removeLayer(e.layer);
      } catch {
        /* ignore */
      }
      cancelActiveDrawer(activeDrawerRef);
      setDrawing(false);
      setDraftGeo(null);
    };
    mapInstance.on(CREATED, onCreated as L.LeafletEventHandlerFn);
    return () => {
      mapInstance.off(CREATED, onCreated as L.LeafletEventHandlerFn);
    };
  }, [mapInstance, activeDrawerRef, onZoneGeometry]);

  return {
    drawing,
    draftGeo,
    drawMode,
    setDrawMode,
    startDraw,
    cancelDraw,
    acceptPaintStroke,
    undoPaint,
    canUndoPaint: paintSession.strokes.length > 0,
    commitDraft,
    setMapInstance,
  };
}