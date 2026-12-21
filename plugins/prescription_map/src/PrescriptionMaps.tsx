import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, Map as MapIcon } from 'lucide-react';
import { canWriteFarmData } from '../../../shared/auth/farmModules';
import { isPackActive } from '../../../shared/farm/cropPacks';
import { PRESCRIPTION_MAP_PACK_ID } from '../../../shared/farm/prescriptionMapPackage';
import { useAuth } from '../../../src/contexts/AuthContext';
import { blocksToLeafletBounds } from '../../../src/lib/farmBounds';
import { useMapStore } from '../../../src/lib/mapStore';
import { PrescriptionMapCanvas } from './PrescriptionMapCanvas';
import { TraceOverlayControls } from './TraceOverlay';
import { PrescriptionMapTools } from './PrescriptionMapTools';
import { computePaddockTotals } from './prescriptionMapTotals';
import { PrescriptionTotalsTable } from './PrescriptionTotalsTable';
import { PrescriptionZoneList } from './PrescriptionZoneList';
import { productUnitFromRateUnit } from './prescriptionUnits';
import { RxMapsLibrary } from './RxMapsLibrary';
import { SaveRxMapDialog } from './SaveRxMapDialog';
import { usePrescriptionMapCommands } from './usePrescriptionMapCommands';
import { usePrescriptionMaps } from './usePrescriptionMaps';
import { usePrescriptionMapSession } from './usePrescriptionMapSession';
import { isHandDrawnMap } from './prescriptionMapLibrary';
import { usePrescriptionZoneDraw } from './usePrescriptionZoneDraw';
import { useTraceOverlay } from './useTraceOverlay';
import { saveTraceImageAsReference } from './traceReferenceSave';
import { placementFromBounds } from './tracePlacement';

export function PrescriptionMaps() {
  const { farmCropPacks, userData } = useAuth();
  const farmId = userData?.farmId;
  const canEdit = canWriteFarmData(userData?.role);
  const { blocks, loadData } = useMapStore();
  const { maps: storedMaps, loading } = usePrescriptionMaps(farmId);
  const maps = useMemo(() => storedMaps.filter(isHandDrawnMap), [storedMaps]);
  const session = usePrescriptionMapSession(farmId, maps, blocks);
  const commands = usePrescriptionMapCommands(session, { farmId, canEdit, maps, blocks });

  const {
    selectedMapId,
    setSelectedMapId,
    draft,
    paddockId,
    paddockBlock,
    selectedZoneIds,
    saving,
    dirty,
    toggleZone,
    onPaddockChange,
  } = session;

  useEffect(() => {
    if (!farmId) return;
    void loadData(farmId);
  }, [farmId, loadData]);

  const draw = usePrescriptionZoneDraw({
    onZoneGeometry: commands.applyDrawnGeometry,
  });
  const trace = useTraceOverlay();
  const [shapeEditId, setShapeEditId] = useState<string | null>(null);
  const [savingReference, setSavingReference] = useState(false);
  const traceZones = useMemo(() => {
    if (!trace.underlayMapId) return [];
    return maps.find((map) => map.id === trace.underlayMapId)?.zones ?? [];
  }, [maps, trace.underlayMapId]);

  const referenceMaps = useMemo(() => maps.filter((m) => m.kind === 'reference'), [maps]);
  const editingZone = useMemo(() => {
    if (!shapeEditId || !draft) return null;
    const zone = draft.zones.find((item) => item.id === shapeEditId);
    if (!zone || zone.isPaddockBase) return null;
    return zone;
  }, [draft, shapeEditId]);

  useEffect(() => {
    if (shapeEditId && !editingZone) setShapeEditId(null);
  }, [shapeEditId, editingZone]);

  useEffect(() => {
    const ids = [
      draft?.kind === 'reference' ? draft.id : '',
      trace.underlayMapId,
    ].filter(Boolean);
    void trace.syncSavedOverlays(maps, ids);
  }, [draft?.id, draft?.kind, maps, trace.underlayMapId, trace.syncSavedOverlays]);

  const commitZoneShape = useCallback(
    (geojson: GeoJSON.Polygon | GeoJSON.MultiPolygon) => {
      if (!shapeEditId) return;
      commands.replaceZoneGeometry(shapeEditId, geojson);
    },
    [commands, shapeEditId]
  );

  const totals = useMemo(
    () =>
      draft
        ? computePaddockTotals(
            draft.zones,
            draft.rateUnit,
            draft.productUnit ?? productUnitFromRateUnit(draft.rateUnit)
          )
        : null,
    [draft]
  );

  if (!isPackActive(farmCropPacks, PRESCRIPTION_MAP_PACK_ID)) {
    return (
      <div className="p-6">
        <p className="text-slate-600">Install the Prescription maps pack under Settings → Plugins.</p>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 w-full min-w-0 space-y-3 pb-24 lg:pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold text-slate-900 mr-auto">Prescription maps</h1>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void commands.createMap('prescription')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold"
            >
              <MapIcon className="w-4 h-4" /> New map
            </button>
            <button
              type="button"
              onClick={() => void commands.createMap('reference')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium"
            >
              <Layers className="w-4 h-4" /> Reference layer
            </button>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-4">
        <div className="space-y-3 min-w-0">
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-500 block mb-1">Open map</label>
              <select
                className="w-full max-w-md rounded-lg border px-3 py-2 text-sm"
                value={selectedMapId ?? ''}
                onChange={(e) => setSelectedMapId(e.target.value || null)}
                disabled={loading || maps.length === 0}
              >
                {maps.length === 0 && <option value="">No maps yet</option>}
                {maps.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.kind === 'reference' ? 'reference' : 'rx'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 block mb-1">Paddock</label>
              <select
                className="w-full max-w-md rounded-lg border px-3 py-2 text-sm"
                value={paddockId ?? draft?.paddockId ?? ''}
                onChange={(e) => onPaddockChange(e.target.value || null)}
              >
                <option value="">Select paddock (required for rx)</option>
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!paddockId && draft?.kind === 'prescription' && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Select a paddock to create Zone 1 and draw clipped zones.
            </p>
          )}

          {draft && (
            <PrescriptionMapCanvas
              farmId={farmId}
              blocks={blocks}
              paddockId={paddockId}
              zones={draft.zones}
              selectedZoneIds={selectedZoneIds}
              canDraw={canEdit && Boolean(paddockBlock)}
              onMap={draw.setMapInstance}
              drawing={draw.drawing}
              drawMode={draw.drawMode}
              onDrawMode={draw.setDrawMode}
              draftGeo={draw.draftGeo}
              onAcceptStroke={draw.acceptPaintStroke}
              onUndo={draw.undoPaint}
              canUndo={draw.canUndoPaint}
              onCommitPaint={draw.commitDraft}
              onCancelDraw={draw.cancelDraw}
              editingZone={editingZone}
              onZoneShape={commitZoneShape}
              traceImages={trace.images}
              traceSelectedId={trace.selectedId}
              onTraceMove={trace.setImagePlacement}
              traceMapOpacity={trace.mapOpacity}
              traceZones={traceZones}
            />
          )}

          {draft && canEdit && (
            <PrescriptionMapTools
              draft={draft}
              maps={maps}
              referenceMaps={referenceMaps}
              paddockReady={Boolean(paddockBlock)}
              importing={commands.importing}
              compareOpen={commands.compareOpen}
              compareAId={commands.compareAId}
              compareBId={commands.compareBId}
              compareHigh={commands.compareHigh}
              compareLow={commands.compareLow}
              draw={draw}
              onImport={(file) => void commands.handleImport(file)}
              onCopy={commands.copyFromExisting}
              onToggleCompare={() => commands.setCompareOpen((v) => !v)}
              onCompareA={commands.setCompareAId}
              onCompareB={commands.setCompareBId}
              onCompareHigh={commands.setCompareHigh}
              onCompareLow={commands.setCompareLow}
              onRunCompare={commands.runCompare}
              onExport={() => void commands.exportShapefile()}
            />
          )}

          {draft && (
            <details className="rounded-lg border bg-white px-3 py-2 text-sm">
              <summary className="cursor-pointer font-medium text-slate-700">Trace underlay</summary>
              <div className="pt-2">
                <TraceOverlayControls
                  images={trace.images}
                  selectedId={trace.selectedId}
                  underlayMapId={trace.underlayMapId}
                  mapOpacity={trace.mapOpacity}
                  maps={maps}
                  currentMapId={draft.id}
                  paddockBounds={
                    paddockBlock ? blocksToLeafletBounds([paddockBlock]) : null
                  }
                  canUndoColorZones={commands.canUndoColorZones}
                  canSaveReference={canEdit}
                  savingReference={savingReference}
                  onAdd={(file) => void trace.addImageFile(file)}
                  onRemove={trace.removeImage}
                  onSelect={trace.setSelectedId}
                  onOpacity={trace.setImageOpacity}
                  onPlacement={trace.setImagePlacement}
                  onSaveReference={(id) => {
                    const image = trace.images.find((item) => item.id === id);
                    if (!image || !farmId) return;
                    const placement =
                      image.placement ??
                      (image.bounds ? placementFromBounds(image.bounds) : null);
                    if (!placement) {
                      window.alert('Place the image on the map before saving it as a reference layer.');
                      return;
                    }
                    const existing =
                      (image.savedMapId
                        ? maps.find((map) => map.id === image.savedMapId) ?? null
                        : null) ?? (draft?.kind === 'reference' ? draft : null);
                    setSavingReference(true);
                    void saveTraceImageAsReference({
                      farmId,
                      paddockId: paddockId ?? draft?.paddockId ?? null,
                      image,
                      placement,
                      existing,
                    })
                      .then((saved) => {
                        trace.markImageSaved(image.id, saved.id);
                        if (draft?.id === saved.id) session.hydrateDraft(saved);
                        window.alert(`Saved "${saved.name}" as a reference layer.`);
                      })
                      .catch((err) => {
                        window.alert(
                          err instanceof Error
                            ? err.message
                            : 'Could not save the reference layer — check sign-in and permissions.'
                        );
                      })
                      .finally(() => setSavingReference(false));
                  }}
                  onUnderlayMap={trace.setUnderlayMapId}
                  onMapOpacity={trace.setMapOpacity}
                  onCreateColorZones={commands.addColorZones}
                  onUndoColorZones={commands.undoColorZones}
                />
              </div>
            </details>
          )}

          {draft && totals && draft.kind === 'prescription' && (
            <PrescriptionTotalsTable
              totals={totals}
              rateUnit={draft.rateUnit}
              productName={draft.productLabel}
            />
          )}
        </div>

        <aside className="rounded-xl border bg-white p-3 space-y-3 shadow-sm h-fit">
          {draft ? (
            <PrescriptionZoneList
              draft={draft}
              canEdit={canEdit}
              selectedZoneIds={selectedZoneIds}
              saving={saving}
              dirty={dirty}
              onToggle={toggleZone}
              onUpdateZone={commands.updateZone}
              onMergeSelected={commands.mergeSelectedZones}
              onRemoveSelected={commands.removeSelectedZones}
              saveDisabled={!commands.canSaveRx}
              onSave={commands.openSaveDialog}
              onUpdateDraft={commands.updateDraftField}
              onUpdateDraftFields={commands.updateDraftFields}
              shapeEditId={shapeEditId}
              onEditShape={setShapeEditId}
            />
          ) : (
            <p className="text-sm text-slate-500">Create or select a map to begin.</p>
          )}
        </aside>
      </div>

      <RxMapsLibrary
        maps={maps}
        paddockName={(id) => blocks.find((block) => block.id === id)?.name ?? 'Paddock'}
        selectedId={selectedMapId}
        canEdit={canEdit}
        busyId={commands.deleteBusyId}
        onOpen={setSelectedMapId}
        onDelete={(m) => void commands.handleDeleteRxMap(m)}
      />

      <SaveRxMapDialog
        open={commands.saveDialogOpen}
        defaultName={commands.suggestedSaveName}
        busy={saving}
        error={commands.saveError}
        onCancel={() => {
          if (!saving) commands.setSaveDialogOpen(false);
        }}
        onConfirm={(name) => void commands.confirmSaveRxMap(name)}
      />
    </div>
  );
}
