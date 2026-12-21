import { useEffect, useState } from 'react';
import { money } from './financialsView';
import type { LabourMode } from './financialSettings';

export function OverheadCard({
  isAdmin,
  fuelPricePerL,
  fuelLitresPerHa,
  wagePool,
  labourMode,
  plannedHa,
  onSave,
}: {
  isAdmin: boolean;
  fuelPricePerL: number;
  fuelLitresPerHa: number;
  wagePool: number;
  labourMode: LabourMode;
  plannedHa: number;
  onSave: (patch: {
    fuelPricePerL?: number;
    fuelLitresPerHa?: number;
    wagePool?: number;
    labourMode?: LabourMode;
  }) => void;
}) {
  const fuelPerHa = fuelPricePerL * fuelLitresPerHa;
  const fuelTotal = fuelPerHa * plannedHa;
  const hoursMode = labourMode === 'hours';
  if (!isAdmin && fuelPerHa === 0 && (hoursMode || wagePool === 0)) return null;
  return (
    <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-bold text-slate-900">Overhead</h2>
        <p className="text-xs text-slate-500 mt-1">
          Fuel is spread across the crop-plan hectares. Wages are a pool, or hours on each block.
          These lines are not entries.
        </p>
      </div>
      {isAdmin && (
        <div className="px-4 py-3 border-b border-slate-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <NumberField
              label="Fuel $/L"
              value={fuelPricePerL}
              onCommit={(value) => onSave({ fuelPricePerL: value })}
            />
            <NumberField
              label="Fuel L/ha"
              value={fuelLitresPerHa}
              onCommit={(value) => onSave({ fuelLitresPerHa: value })}
            />
            {!hoursMode && (
              <NumberField
                label="Wage pool"
                value={wagePool}
                onCommit={(value) => onSave({ wagePool: value })}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Wages</span>
            <button
              type="button"
              onClick={() => onSave({ labourMode: 'pool' })}
              className={
                hoursMode
                  ? 'px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-700'
                  : 'px-3 py-1.5 rounded-lg bg-slate-900 text-sm font-semibold text-white'
              }
            >
              Spread a pool
            </button>
            <button
              type="button"
              onClick={() => onSave({ labourMode: 'hours' })}
              className={
                hoursMode
                  ? 'px-3 py-1.5 rounded-lg bg-slate-900 text-sm font-semibold text-white'
                  : 'px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-700'
              }
            >
              Hours on each block
            </button>
          </div>
        </div>
      )}
      <div className="px-4 py-3 text-sm text-slate-700 space-y-1">
        <p>
          Fuel {money(fuelPricePerL)}/L × {fuelLitresPerHa} L/ha = {money(fuelPerHa)}/ha
          {plannedHa > 0 ? ` · ${money(fuelTotal)} on ${plannedHa} ha` : ''}
        </p>
        {hoursMode ? (
          <p>Wages are hours logged on each block.</p>
        ) : (
          <p>
            Wages {money(wagePool)}
            {plannedHa > 0 ? ` across ${plannedHa} ha` : ''}
          </p>
        )}
        {plannedHa <= 0 && (fuelPerHa > 0 || (!hoursMode && wagePool > 0)) && (
          <p className="text-xs text-slate-500">Add a crop plan to spread this across the blocks.</p>
        )}
      </div>
    </section>
  );
}

function NumberField({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (value: number) => void;
}) {
  const [text, setText] = useState(value ? String(value) : '');
  useEffect(() => {
    setText(value ? String(value) : '');
  }, [value]);
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide">
      {label}
      <input
        inputMode="decimal"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          const next = Number(text);
          onCommit(Number.isFinite(next) && next >= 0 ? next : 0);
        }}
        className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
      />
    </label>
  );
}
