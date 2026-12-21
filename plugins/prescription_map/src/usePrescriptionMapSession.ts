import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OrchardBlock } from '../../../src/lib/mapStoreTypes';
import { draftFromServerMap } from './prescriptionMapDraft';
import { reconcilePrescriptionZones } from './prescriptionMapGeometry';
import type { PrescriptionMapDoc } from './prescriptionMapTypes';

/**
 * The open map: which id is selected, the editable draft, and when Firestore
 * or paddock blocks are allowed to replace it.
 */
export function usePrescriptionMapSession(
  farmId: string | undefined,
  maps: PrescriptionMapDoc[],
  blocks: OrchardBlock[]
) {
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PrescriptionMapDoc | null>(null);
  const [paddockId, setPaddockId] = useState<string | null>(null);
  const [selectedZoneIds, setSelectedZoneIds] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const hydratedMapIdRef = useRef<string | null>(null);
  const lastServerUpdatedAtRef = useRef<string | null>(null);
  const blocksReconciledKeyRef = useRef<string | null>(null);
  const pendingSelectMapIdRef = useRef<string | null>(null);

  const paddockBlock = useMemo(
    () => (paddockId ? blocks.find((b) => b.id === paddockId) ?? null : null),
    [blocks, paddockId]
  );

  const geoFor = useCallback(
    (id: string | null) => (id ? blocks.find((b) => b.id === id)?.geojson ?? null : null),
    [blocks]
  );

  useEffect(() => {
    setSelectedMapId(null);
    setDraft(null);
    setPaddockId(null);
    setSelectedZoneIds(new Set());
    setDirty(false);
    hydratedMapIdRef.current = null;
    lastServerUpdatedAtRef.current = null;
    blocksReconciledKeyRef.current = null;
    pendingSelectMapIdRef.current = null;
  }, [farmId]);

  useEffect(() => {
    const pending = pendingSelectMapIdRef.current;
    if (pending) {
      if (maps.some((m) => m.id === pending)) {
        pendingSelectMapIdRef.current = null;
      } else {
        return;
      }
    }
    if (maps.length === 0) {
      if (selectedMapId != null && !pending) setSelectedMapId(null);
      return;
    }
    if (!selectedMapId || !maps.some((m) => m.id === selectedMapId)) {
      setSelectedMapId(maps[0].id);
    }
  }, [maps, selectedMapId]);

  const hydrateDraft = useCallback(
    (map: PrescriptionMapDoc) => {
      const next = draftFromServerMap(map, geoFor(map.paddockId ?? null));
      pendingSelectMapIdRef.current = map.id;
      hydratedMapIdRef.current = map.id;
      lastServerUpdatedAtRef.current = map.updatedAt;
      blocksReconciledKeyRef.current = null;
      setSelectedMapId(map.id);
      setPaddockId(next.paddockId);
      setSelectedZoneIds(new Set());
      setDirty(false);
      setDraft(next);
    },
    [geoFor]
  );

  useEffect(() => {
    if (!selectedMapId) {
      setDraft(null);
      hydratedMapIdRef.current = null;
      lastServerUpdatedAtRef.current = null;
      return;
    }
    const map = maps.find((m) => m.id === selectedMapId);
    if (!map) {
      if (pendingSelectMapIdRef.current === selectedMapId) return;
      setDraft(null);
      return;
    }

    const switched = hydratedMapIdRef.current !== selectedMapId;
    const serverChanged = lastServerUpdatedAtRef.current !== map.updatedAt;

    if (switched) {
      hydratedMapIdRef.current = selectedMapId;
      lastServerUpdatedAtRef.current = map.updatedAt;
      blocksReconciledKeyRef.current = null;
      const next = draftFromServerMap(map, geoFor(map.paddockId ?? null));
      setPaddockId(next.paddockId);
      setSelectedZoneIds(new Set());
      setDirty(false);
      setDraft(next);
      return;
    }

    if (dirty || saving) return;

    if (serverChanged) {
      lastServerUpdatedAtRef.current = map.updatedAt;
      const next = draftFromServerMap(map, geoFor(map.paddockId ?? null));
      setPaddockId(next.paddockId);
      setDraft(next);
    }
  }, [maps, selectedMapId, dirty, saving, geoFor]);

  useEffect(() => {
    if (dirty || saving || !draft || draft.spot || draft.kind !== 'prescription' || !draft.paddockId) return;
    if (!blocks.length) return;
    const block = blocks.find((b) => b.id === draft.paddockId);
    if (!block) return;
    const key = `${draft.id}:${draft.paddockId}:${blocks.length}`;
    if (blocksReconciledKeyRef.current === key) return;
    blocksReconciledKeyRef.current = key;
    setDraft((prev) =>
      prev ? { ...prev, zones: reconcilePrescriptionZones(prev.zones, block.geojson) } : prev
    );
  }, [blocks, dirty, saving, draft?.id, draft?.paddockId, draft?.kind]);

  const toggleZone = (id: string) => {
    setSelectedZoneIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const replaceDraft = (next: PrescriptionMapDoc) => {
    setDraft(next);
    setDirty(true);
  };

  const onPaddockChange = (id: string | null) => {
    setPaddockId(id);
    setDirty(true);
    if (!draft) return;
    const block = id ? blocks.find((b) => b.id === id) : null;
    if (draft.kind === 'prescription' && block && !draft.spot) {
      setDraft({
        ...draft,
        paddockId: id,
        zones: reconcilePrescriptionZones(draft.zones, block.geojson),
      });
    } else {
      setDraft({ ...draft, paddockId: id });
    }
  };

  return {
    selectedMapId,
    setSelectedMapId,
    draft,
    setDraft,
    paddockId,
    paddockBlock,
    selectedZoneIds,
    setSelectedZoneIds,
    dirty,
    setDirty,
    saving,
    setSaving,
    hydrateDraft,
    toggleZone,
    replaceDraft,
    onPaddockChange,
    geoFor,
  };
}
