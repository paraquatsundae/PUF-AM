import { Download, GitCompare, Upload } from 'lucide-react';
import type { PrescriptionMapDoc } from './prescriptionMapTypes';

type DrawControls = {
  startDraw: () => void;
};

type Props = {
  draft: PrescriptionMapDoc;
  maps: PrescriptionMapDoc[];
  referenceMaps: PrescriptionMapDoc[];
  paddockReady: boolean;
  importing: boolean;
  compareOpen: boolean;
  compareAId: string;
  compareBId: string;
  compareHigh: string;
  compareLow: string;
  draw: DrawControls;
  onImport: (file: File) => void;
  onCopy: (sourceId: string) => void;
  onToggleCompare: () => void;
  onCompareA: (id: string) => void;
  onCompareB: (id: string) => void;
  onCompareHigh: (value: string) => void;
  onCompareLow: (value: string) => void;
  onRunCompare: () => void;
  onExport: () => void;
};

export function PrescriptionMapTools({
  draft,
  maps,
  referenceMaps,
  paddockReady,
  importing,
  compareOpen,
  compareAId,
  compareBId,
  compareHigh,
  compareLow,
  draw,
  onImport,
  onCopy,
  onToggleCompare,
  onCompareA,
  onCompareB,
  onCompareHigh,
  onCompareLow,
  onRunCompare,
  onExport,
}: Props) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!paddockReady}
          onClick={draw.startDraw}
          className="px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold disabled:opacity-40"
        >
          Draw zone
        </button>
        <label
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm ${paddockReady ? 'cursor-pointer' : 'opacity-40'}`}
        >
          <Upload className="w-4 h-4" />
          Import
          <input
            type="file"
            className="sr-only"
            accept=".geojson,.json,.zip,.shp"
            disabled={importing || !paddockReady}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onImport(file);
            }}
          />
        </label>
        <select
          className="rounded-lg border px-2 py-2 text-sm"
          defaultValue=""
          onChange={(e) => {
            const id = e.target.value;
            e.target.value = '';
            if (id) onCopy(id);
          }}
        >
          <option value="">Copy zones from…</option>
          {maps
            .filter((m) => m.id !== draft.id)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
        </select>
        <button
          type="button"
          onClick={onToggleCompare}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm"
        >
          <GitCompare className="w-4 h-4" /> Compare layers
        </button>
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm"
        >
          <Download className="w-4 h-4" /> Export shapefile
        </button>
      </div>

      {compareOpen && (
        <div className="rounded-xl border bg-violet-50 p-3 text-sm space-y-2">
          <span className="font-semibold block">High on A, low on B</span>
          <div className="grid sm:grid-cols-2 gap-2">
            <select
              className="rounded border px-2 py-1.5"
              value={compareAId}
              onChange={(e) => onCompareA(e.target.value)}
            >
              <option value="">Reference A (high)</option>
              {referenceMaps.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              className="rounded border px-2 py-1.5"
              value={compareBId}
              onChange={(e) => onCompareB(e.target.value)}
            >
              <option value="">Reference B (low)</option>
              {referenceMaps.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              className="rounded border px-2 py-1.5"
              placeholder="A ≥ (e.g. biomass 0.7)"
              value={compareHigh}
              onChange={(e) => onCompareHigh(e.target.value)}
            />
            <input
              className="rounded border px-2 py-1.5"
              placeholder="B ≤ (e.g. yield 2 t/ha)"
              value={compareLow}
              onChange={(e) => onCompareLow(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={onRunCompare}
            className="px-3 py-1.5 rounded-lg bg-violet-700 text-white text-sm font-semibold"
          >
            Add difference zones
          </button>
        </div>
      )}
    </>
  );
}
