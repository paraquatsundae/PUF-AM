import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { WALNUT_DISTRICTS } from '../../../src/constants';
import { cn } from '../../../src/lib/utils';
import {
  growthStageLabel,
  type GrowthStage,
} from './blightModel';
import type { WeatherSource } from '../../../src/lib/weatherService';
import type { CalibrationParams } from './modelParameters';
import type { TreeStageReading } from './treePhenology';
import { BlightProductionSettingsPanel } from './BlightProductionSettingsPanel';
import { BlightEngineSciencePanel } from './BlightEngineScience';

export type BlightStation = {
  stationCode?: string;
  code?: string;
  stationName: string;
  distToFarm: number;
};

function blockLabel(block: { id: string; name?: string }) {
  return block.name || `Block ${block.id.slice(0, 4)}`;
}

function BlockMultiSelect({
  blocks,
  selectedIds,
  onChange,
}: {
  blocks: { id: string; name?: string }[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = new Set(selectedIds);
  const summary =
    selectedIds.length === 0
      ? 'All blocks'
      : selectedIds.length === 1
        ? blockLabel(blocks.find((block) => block.id === selectedIds[0]) ?? { id: selectedIds[0] })
        : `${selectedIds.length} blocks`;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (id: string) => {
    onChange(selected.has(id) ? selectedIds.filter((current) => current !== id) : [...selectedIds, id]);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((current) => !current)}
        className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-rose-400 min-w-[120px] text-left"
      >
        {summary}
      </button>
      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-30 mt-1 w-56 max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg p-1"
        >
          <label className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedIds.length === 0}
              onChange={() => onChange([])}
              className="w-3.5 h-3.5 text-rose-600 rounded"
            />
            <span className="text-xs font-medium text-slate-700">All blocks</span>
          </label>
          {blocks.map((block) => (
            <label
              key={block.id}
              className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selected.has(block.id)}
                onChange={() => toggle(block.id)}
                className="w-3.5 h-3.5 text-rose-600 rounded"
              />
              <span className="text-xs font-medium text-slate-700 truncate">{blockLabel(block)}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlightPageHeader({
  lastCalculated,
  calculating,
  isOverLimit,
  onRefresh,
  selectedBlockIds,
  setSelectedBlockIds,
  blocks,
  scoutingStage,
  setScoutingStage,
  todayStage,
  weatherSource,
  setWeatherSource,
  locationId,
  setLocationId,
  isFetchingStations,
  processedStations,
  weatherMeta,
  farmId,
  calib,
  setCalib,
  isAdmin,
}: {
  lastCalculated: Date | null;
  calculating: boolean;
  isOverLimit: boolean;
  onRefresh: () => void;
  selectedBlockIds: string[];
  setSelectedBlockIds: (ids: string[]) => void;
  blocks: { id: string; name?: string }[];
  scoutingStage: GrowthStage | null;
  setScoutingStage: (s: GrowthStage | null) => void;
  todayStage: TreeStageReading;
  weatherSource: WeatherSource;
  setWeatherSource: (s: WeatherSource) => void;
  locationId: string;
  setLocationId: (id: string) => void;
  isFetchingStations: boolean;
  processedStations: BlightStation[];
  weatherMeta: { lastUpdated?: string; isStale?: boolean } | null;
  farmId: string | undefined;
  calib: CalibrationParams;
  setCalib: React.Dispatch<React.SetStateAction<CalibrationParams>>;
  isAdmin: boolean;
}) {
  const handleCalculate = onRefresh;
  return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Blight risk</h1>
            <p className="text-sm text-slate-500 mt-1">
              Ji et al. 2025 infection risk — spray efficacy is sandbox what-if only.
              {lastCalculated ? ` · Updated ${lastCalculated.toLocaleTimeString()}` : ''}
            </p>
          </div>
          <button 
            onClick={handleCalculate}
            disabled={calculating || isOverLimit}
            className="flex items-center justify-center self-start px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all text-xs font-semibold disabled:opacity-50"
          >
            {calculating ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            )}
            Refresh
          </button>
        </div>

        {/* Block + infrequently changed model inputs */}
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Block</span>
            <BlockMultiSelect
              blocks={blocks}
              selectedIds={selectedBlockIds}
              onChange={setSelectedBlockIds}
            />
          </div>

          <div className="flex flex-col gap-0.5 min-w-0">
            <span
              className="text-[9px] font-bold text-slate-400 uppercase tracking-wide"
              title="From the bud-burst date. Neighbouring stages blend for 10 days. Forecast, Historical, and Sandbox use this same cycle."
            >
              Tree stage
            </span>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 min-w-[140px]">
              {scoutingStage ? growthStageLabel(scoutingStage) : todayStage.label}
            </div>
          </div>
          <label className="flex flex-col gap-0.5 min-w-0">
            <span
              className="text-[9px] font-bold text-slate-400 uppercase tracking-wide"
              title="Pins the host factor from today on Forecast, Historical, and Sandbox. Auto keeps the blend from bud burst."
            >
              Set stage
            </span>
            <select
              value={scoutingStage ?? ''}
              onChange={(e) =>
                setScoutingStage(e.target.value ? (e.target.value as GrowthStage) : null)
              }
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-rose-400 min-w-[140px] max-w-[200px]"
            >
              <option value="">Auto</option>
              <option value="dormant">Dormant</option>
              <option value="bud_break">Bud break</option>
              <option value="bloom">Bloom</option>
              <option value="post_bloom">Post-bloom</option>
              <option value="shell_hardening">Shell hardening</option>
            </select>
          </label>

          <label className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Weather</span>
            <select 
              value={weatherSource}
              onChange={(e) => setWeatherSource(e.target.value as WeatherSource)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-rose-400"
            >
              <option value="DPIRD">DPIRD</option>
              <option value="Manual">Manual</option>
            </select>
          </label>

          <label className="flex flex-col gap-0.5 min-w-0 flex-1 sm:flex-none">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Station</span>
            <select 
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-rose-400 min-w-[140px] max-w-[240px]"
              disabled={weatherSource === 'DPIRD' && isFetchingStations}
            >
              {weatherSource === 'DPIRD' ? (
                isFetchingStations ? (
                  <option value="">Loading…</option>
                ) : processedStations.length > 0 ? (
                  <>
                    <optgroup label="Closest">
                      <option value={processedStations[0].stationCode || processedStations[0].code}>
                        {processedStations[0].stationName} ({Math.round(processedStations[0].distToFarm)}km)
                      </option>
                    </optgroup>
                    {processedStations.length > 1 && (
                      <optgroup label="Nearby">
                        {processedStations.slice(1).map(s => (
                          <option key={s.stationCode || s.code} value={s.stationCode || s.code}>
                            {s.stationName} ({Math.round(s.distToFarm)}km)
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </>
                ) : (
                  <option value="">No stations</option>
                )
              ) : (
                WALNUT_DISTRICTS.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))
              )}
            </select>
          </label>

          {weatherMeta?.lastUpdated && (
            <span className={cn(
              "text-[10px] pb-1.5",
              weatherMeta.isStale ? "text-amber-600" : "text-slate-400"
            )}>
              Cache {new Date(weatherMeta.lastUpdated).toLocaleDateString()}
              {weatherMeta.isStale ? ' · stale' : ''}
            </span>
          )}
        </div>

        <BlightProductionSettingsPanel
          farmId={farmId}
          calib={calib}
          setCalib={setCalib}
          canEdit={Boolean(isAdmin && farmId)}
        />

        <BlightEngineSciencePanel />
      </div>
  );
}
