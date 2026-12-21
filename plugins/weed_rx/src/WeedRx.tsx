import { useEffect, useMemo, useState } from 'react';
import { isPackActive } from '../../../shared/farm/cropPacks';
import { WEED_RX_PACK_ID } from '../../../shared/farm/weedRxPackage';
import { useAuth } from '../../../src/contexts/AuthContext';
import { canWriteFarmData } from '../../../shared/auth/farmModules';
import { useMapStore } from '../../../src/lib/mapStore';
import { savePrescriptionMap } from '../../prescription_map/src/prescriptionMapFirestore';
import { buildPrescriptionShapefileZip, downloadBlob } from '../../prescription_map/src/prescriptionMapExport';
import { newMapId } from '../../prescription_map/src/prescriptionMapTypes';
import { bandForArea, DEFAULT_WEED_BANDS, type WeedBand } from './weedBands';
import { buildWeedPrescription, type WeedFeature } from './buildWeedPrescription';
import { readPhotoGps } from './photoGps';
import { WeedRxPhotoMap, type PlacedPhoto } from './WeedRxPhotoMap';

const BANDS_KEY = 'pufam.weedRxBands';

function loadBands(): WeedBand[] {
  try {
    const raw = localStorage.getItem(BANDS_KEY);
    if (!raw) return DEFAULT_WEED_BANDS;
    const parsed = JSON.parse(raw) as WeedBand[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_WEED_BANDS;
    return parsed;
  } catch {
    return DEFAULT_WEED_BANDS;
  }
}

function readFeatures(text: string): WeedFeature[] {
  const parsed = JSON.parse(text) as GeoJSON.FeatureCollection;
  const features: WeedFeature[] = [];
  for (const feature of parsed.features ?? []) {
    const geom = feature.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
    const area = Number((feature.properties as { areaM2?: unknown } | null)?.areaM2);
    if (!Number.isFinite(area)) continue;
    features.push({ areaM2: area, geometry: geom });
  }
  return features;
}

export function WeedRx() {
  const { farmCropPacks, userData } = useAuth();
  const farmId = userData?.farmId;
  const canEdit = canWriteFarmData(userData?.role);
  const { blocks, loadData } = useMapStore();
  const [paddockId, setPaddockId] = useState<string | null>(null);
  const [bands, setBands] = useState<WeedBand[]>(loadBands);
  const [rateUnit, setRateUnit] = useState('L/ha');
  const [blanketRate, setBlanketRate] = useState(0);
  const [features, setFeatures] = useState<WeedFeature[]>([]);
  const [photos, setPhotos] = useState<PlacedPhoto[]>([]);
  const [manualWidthM, setManualWidthM] = useState(80);
  const [photoScale, setPhotoScale] = useState(1);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (!farmId) return;
    void loadData(farmId);
  }, [farmId, loadData]);

  const paddock = blocks.find((block) => block.id === paddockId) ?? null;
  const preview = useMemo(() => {
    if (features.length === 0) return null;
    return buildWeedPrescription({
      id: 'preview',
      name: 'preview',
      paddockId,
      rateUnit,
      features,
      bands,
      paddock: paddock?.geojson ?? null,
      blanketRate: paddock ? blanketRate : null,
    });
  }, [features, bands, paddockId, rateUnit, paddock, blanketRate]);

  const counts = useMemo(() => {
    const rows = bands.map((band) => ({ band, count: 0, area: 0 }));
    for (const zone of preview?.zones ?? []) {
      const row = rows.find((item) => item.band.id === zone.groupId);
      if (!row) continue;
      row.count += 1;
      row.area += zone.value ?? 0;
    }
    return rows;
  }, [bands, preview]);

  if (!isPackActive(farmCropPacks, WEED_RX_PACK_ID)) {
    return (
      <div className="p-6">
        <p className="text-slate-600">Install the Weed RX pack under Settings → Plugins.</p>
      </div>
    );
  }

  const updateBand = (id: string, patch: Partial<WeedBand>) => {
    const next = bands.map((band) => (band.id === id ? { ...band, ...patch } : band));
    setBands(next);
    localStorage.setItem(BANDS_KEY, JSON.stringify(next));
  };

  const importFiles = async (files: File[]) => {
    const placed: PlacedPhoto[] = [];
    const skipped: string[] = [];
    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json') || lower.endsWith('.geojson')) {
        setFeatures(readFeatures(await file.text()));
        setFileName(file.name);
        continue;
      }
      if (!/\.(jpe?g|png)$/.test(lower)) continue;
      const gps = readPhotoGps(new Uint8Array(await file.arrayBuffer()));
      if (!gps) {
        skipped.push(file.name);
        continue;
      }
      const bitmap = await createImageBitmap(file);
      placed.push({
        id: `ph_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        url: URL.createObjectURL(file),
        lat: gps.lat,
        lon: gps.lon,
        yawDeg: gps.yawDeg ?? 0,
        altitudeM: gps.altitudeM,
        widthPx: bitmap.width,
        heightPx: bitmap.height,
      });
      bitmap.close();
    }
    if (placed.length > 0) setPhotos((prev) => [...prev, ...placed]);
    setError(skipped.length > 0 ? `No GPS location in ${skipped.join(', ')}` : null);
  };

  const saveMap = async () => {
    if (!farmId || !canEdit || !preview || preview.zones.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await savePrescriptionMap(farmId, {
        ...preview,
        id: newMapId(),
        name: `${paddock?.name ?? 'paddock'}_weeds`.replace(/\s+/g, '_').toLowerCase(),
      });
      setSavedId(saved.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Weed RX</h1>
        <p className="text-sm text-slate-500 mt-1">
          Import JPEG or PNG photos to place them from their GPS tags, or import a weed GeoJSON.
          Each photo is drawn at its own location. Use the width and size scale when a photo has no
          altitude. Empty ground is not given a rate.
        </p>
        <p className="text-xs text-slate-500 mt-1 font-mono">
          python3 scripts/weed_rx/weed_rx.py assess --photos ./flight --out ./flight-assessed
          <br />
          python3 scripts/weed_rx/weed_rx.py build --assessed ./flight-assessed --out weeds.geojson
        </p>
      </div>

      <label className="block text-sm">
        <span className="text-xs font-medium text-slate-500">Paddock</span>
        <select
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={paddockId ?? ''}
          onChange={(e) => setPaddockId(e.target.value || null)}
        >
          <option value="">All detections</option>
          {blocks.map((block) => (
            <option key={block.id} value={block.id}>
              {block.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm">
        <span className="text-xs font-medium text-slate-500">Rate unit</span>
        <select
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={rateUnit}
          onChange={(e) => setRateUnit(e.target.value)}
        >
          <option value="L/ha">L/ha</option>
          <option value="kg/ha">kg/ha</option>
          <option value="t/ha">t/ha</option>
        </select>
      </label>

      <label className="block text-sm">
        <span className="text-xs font-medium text-slate-500">Paddock blanket rate</span>
        <input
          type="number"
          step="any"
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={blanketRate}
          onChange={(e) => setBlanketRate(Number(e.target.value))}
        />
        <span className="text-xs text-slate-500">
          Applied to the rest of the selected paddock so empty ground is still inside the map.
        </span>
      </label>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-800">Size bands (m²)</h2>
        {bands.map((band) => (
          <div key={band.id} className="grid grid-cols-4 gap-2 items-center">
            <input
              className="rounded border px-2 py-1 text-sm"
              value={band.label}
              onChange={(e) => updateBand(band.id, { label: e.target.value })}
            />
            <input
              type="number"
              step="any"
              className="rounded border px-2 py-1 text-sm"
              value={band.minM2}
              onChange={(e) => updateBand(band.id, { minM2: Number(e.target.value) })}
            />
            <input
              type="number"
              step="any"
              className="rounded border px-2 py-1 text-sm"
              placeholder="no max"
              value={band.maxM2 ?? ''}
              onChange={(e) =>
                updateBand(band.id, { maxM2: e.target.value === '' ? null : Number(e.target.value) })
              }
            />
            <input
              type="number"
              step="any"
              className="rounded border px-2 py-1 text-sm"
              value={band.rate}
              onChange={(e) => updateBand(band.id, { rate: Number(e.target.value) })}
            />
          </div>
        ))}
        <button
          type="button"
          className="text-sm underline"
          onClick={() => {
            const next = [
              ...bands,
              {
                id: `b${bands.length + 1}`,
                label: `Band ${bands.length + 1}`,
                minM2: bands[bands.length - 1]?.maxM2 ?? 0,
                maxM2: null,
                rate: 0,
              },
            ];
            setBands(next);
            localStorage.setItem(BANDS_KEY, JSON.stringify(next));
          }}
        >
          Add band
        </button>
      </div>

      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer">
        Import photos or GeoJSON
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,.jpg,.jpeg,.png,.geojson,.json"
          className="sr-only"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = '';
            void importFiles(files);
          }}
        />
      </label>
      <label className="block text-sm">
        <span className="text-xs font-medium text-slate-500">
          Manual image width (m), used when a photo has no altitude
        </span>
        <input
          type="number"
          min={1}
          step="any"
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={manualWidthM}
          onChange={(e) => setManualWidthM(Number(e.target.value))}
        />
      </label>
      <label className="flex items-center gap-3 text-sm text-slate-600">
        <span className="w-24 text-xs">Size scale</span>
        <input
          type="range"
          min={20}
          max={300}
          value={Math.round(photoScale * 100)}
          onChange={(e) => setPhotoScale(Number(e.target.value) / 100)}
          className="flex-1"
        />
        <span className="w-12 tabular-nums text-xs">{photoScale.toFixed(2)}</span>
      </label>
      {photos.length > 0 && (
        <WeedRxPhotoMap
          farmId={farmId}
          blocks={blocks}
          photos={photos}
          manualWidthM={manualWidthM}
          scale={photoScale}
        />
      )}
      {fileName && (
        <p className="text-xs text-slate-500">
          {fileName}: {features.length} weeds, {preview?.zones.length ?? 0} inside the paddock and a
          band. Sample band for 0.03 m²:{' '}
          {bandForArea(0.03, bands)?.label ?? 'none'}.
        </p>
      )}

      {preview && (
        <ul className="text-sm space-y-1">
          {preview.zones
            .filter((zone) => zone.isPaddockBase)
            .map((zone) => (
              <li key={zone.id}>
                Blanket: rest of paddock at {zone.rate} {rateUnit}
              </li>
            ))}
          {counts.map((row) => (
            <li key={row.band.id}>
              {row.band.label}: {row.count} weeds, {row.area.toFixed(3)} m², rate {row.band.rate}{' '}
              {rateUnit}
            </li>
          ))}
        </ul>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap gap-3 items-center">
        <button
          type="button"
          disabled={!canEdit || saving || !preview || preview.zones.length === 0}
          onClick={() => void saveMap()}
          className="px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold disabled:opacity-40"
        >
          {saving ? 'Saving…' : 'Save weed map'}
        </button>
        <button
          type="button"
          disabled={!preview || preview.zones.length === 0}
          onClick={() => {
            if (!preview) return;
            const name = `${paddock?.name ?? 'paddock'}_weeds`.replace(/\s+/g, '_').toLowerCase();
            void buildPrescriptionShapefileZip({ ...preview, name }).then((blob) =>
              downloadBlob(blob, `${name}.zip`)
            );
          }}
          className="px-3 py-2 rounded-lg border text-sm disabled:opacity-40"
        >
          Export shapefile
        </button>
        {savedId && <p className="text-xs text-slate-500">Saved in Weed RX. It is not opened in Prescription maps.</p>}
      </div>
    </div>
  );
}
