import { useMemo, useState } from 'react';
import { fieldBinDayKey } from '../../../shared/farm/fieldBinHistory';
import {
  formatMoisture,
  formatTonnes,
  roundTonnes,
  type FieldBinMovement,
  type FieldBinMovementLine,
  type FieldBinSettings,
} from '../../../shared/farm/fieldBinStock';
import { fieldBinPlaces } from '../../../shared/farm/fieldBinPlace';
import type { InfrastructurePin, OrchardBlock } from '../../../src/lib/mapStore';
import { FieldBinModeSwitch, type FieldBinMode } from './FieldBinModeSwitch';
import { FieldBinPaddockSelect } from './FieldBinPaddockSelect';

type KindFilter = 'truck' | 'chaser';

function dayLabel(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  if (!year || !month || !date) return day;
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function loadTime(at: string): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
}

function isVehicleLoad(movement: FieldBinMovement): boolean {
  return !movement.clear && !movement.setLevel && !movement.setMoisture;
}

type DraftLine = { tonnes: string; sourcePaddockId: string };

/** Timeline of truck and chaser loads, with edit and undo. */
export function FieldBinLoadDiary({
  pins,
  blocks,
  settings,
  movements,
  disabled,
  onMode,
  onUpdate,
  onUndo,
}: {
  pins: InfrastructurePin[];
  blocks: OrchardBlock[];
  settings: FieldBinSettings;
  movements: FieldBinMovement[];
  disabled: boolean;
  onMode: (mode: FieldBinMode) => void;
  onUpdate: (movement: FieldBinMovement) => Promise<{ ok: boolean; error?: string }>;
  onUndo: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [kind, setKind] = useState<KindFilter>('truck');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLines, setDraftLines] = useState<DraftLine[]>([]);
  const [draftMoisture, setDraftMoisture] = useState('');
  const [undoId, setUndoId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bins = useMemo(() => fieldBinPlaces(pins, settings), [pins, settings]);
  const binName = (id: string) => bins.find((pin) => pin.id === id)?.name || 'Field bin';
  const paddockName = (id: string | undefined) => {
    if (!id) return '';
    return blocks.find((block) => block.id === id)?.name || 'Paddock removed';
  };
  const vehicleName = (id: string) => settings.vehicles.find((row) => row.id === id)?.name || 'Vehicle';
  const loads = useMemo(() => {
    const vehicleKind = new Map(settings.vehicles.map((row) => [row.id, row.kind]));
    return movements
      .filter((movement) => isVehicleLoad(movement) && vehicleKind.get(movement.vehicleId) === kind)
      .sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
  }, [kind, movements, settings.vehicles]);
  const byDay = useMemo(() => {
    const groups = new Map<string, FieldBinMovement[]>();
    for (const movement of loads) {
      const day = fieldBinDayKey(movement.at, timeZone);
      if (!day) continue;
      const rows = groups.get(day) ?? [];
      rows.push(movement);
      groups.set(day, rows);
    }
    return groups;
  }, [loads, timeZone]);

  const startEdit = (movement: FieldBinMovement) => {
    setError(null);
    setUndoId(null);
    setEditingId(movement.id);
    setDraftLines(
      movement.lines.map((line) => ({
        tonnes: String(line.tonnes),
        sourcePaddockId: line.sourcePaddockId ?? '',
      })),
    );
    const moist = movement.direction === 'in' ? movement.moisture : movement.mixMoisture;
    setDraftMoisture(moist == null ? '' : String(Math.round(moist * 10) / 10));
  };

  const saveEdit = (movement: FieldBinMovement) => {
    const lines: FieldBinMovementLine[] = [];
    for (let i = 0; i < movement.lines.length; i += 1) {
      const line = movement.lines[i];
      const draft = draftLines[i];
      const tonnes = roundTonnes(Number(draft?.tonnes));
      if (!Number.isFinite(tonnes) || tonnes <= 0 || tonnes > 5000) {
        setError('Each line needs tonnes above 0.');
        return;
      }
      lines.push({
        ...line,
        tonnes,
        ...(draft?.sourcePaddockId ? { sourcePaddockId: draft.sourcePaddockId } : { sourcePaddockId: undefined }),
      });
    }
    const moist = draftMoisture.trim() === '' ? undefined : Number(draftMoisture);
    if (movement.direction === 'in' && (moist == null || !Number.isFinite(moist) || moist < 0 || moist > 100)) {
      setError('Enter a moisture from 0 to 100%.');
      return;
    }
    if (moist != null && (!Number.isFinite(moist) || moist < 0 || moist > 100)) {
      setError('Moisture must be from 0 to 100%.');
      return;
    }
    const next: FieldBinMovement = {
      ...movement,
      lines,
      ...(movement.direction === 'in'
        ? { moisture: moist }
        : moist != null
          ? { mixMoisture: moist }
          : { mixMoisture: undefined }),
    };
    setBusy(true);
    void onUpdate(next)
      .then((result) => {
        if (!result.ok) {
          setError(result.error ?? 'Could not save that load.');
          return;
        }
        setError(null);
        setEditingId(null);
      })
      .catch(() => setError('Could not save that load.'))
      .finally(() => setBusy(false));
  };

  const confirmUndo = (id: string) => {
    setBusy(true);
    void onUndo(id)
      .then((result) => {
        if (!result.ok) {
          setError(result.error ?? 'Could not undo that load.');
          return;
        }
        setError(null);
        setUndoId(null);
        if (editingId === id) setEditingId(null);
      })
      .catch(() => setError('Could not undo that load.'))
      .finally(() => setBusy(false));
  };

  return (
    <div className="relative flex flex-1 min-h-0 flex-col bg-slate-100">
      <header className="flex items-center gap-2 px-3 py-2 bg-white border-b border-slate-200">
        <FieldBinModeSwitch mode="loads" onChange={onMode} />
      </header>
      <div className="flex-1 overflow-auto p-4 w-full min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Loads</h2>
            <p className="text-xs text-slate-500">
              Trucks and chasers, newest first. Filling from is the paddock chosen on the bin when the load was recorded.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
            {(['truck', 'chaser'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={kind === item}
                onClick={() => {
                  setKind(item);
                  setEditingId(null);
                  setUndoId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                  kind === item ? 'bg-amber-700 text-white' : 'text-slate-700'
                }`}
              >
                {item === 'truck' ? 'Trucks' : 'Chasers'}
              </button>
            ))}
          </div>
        </div>
        {loads.length === 0 ? (
          <p className="text-sm text-slate-500">No {kind === 'truck' ? 'truck' : 'chaser'} loads yet.</p>
        ) : (
          [...byDay.entries()].map(([day, rows]) => (
            <section key={day} className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-800">{dayLabel(day)}</h3>
              <ul className="space-y-2">
                {rows.map((movement) => {
                  const tonnes = movement.lines.reduce((sum, line) => sum + line.tonnes, 0);
                  const moist = movement.direction === 'in' ? movement.moisture : movement.mixMoisture;
                  const editing = editingId === movement.id;
                  return (
                    <li key={movement.id} className="rounded-xl bg-white border border-slate-200 px-3 py-3 space-y-2">
                      <p className="font-semibold text-slate-900">
                        {loadTime(movement.at)} · {vehicleName(movement.vehicleId)} ·{' '}
                        {movement.direction === 'in' ? 'Into bins' : 'Out of bins'}
                      </p>
                      <p className="text-sm text-slate-700">
                        {formatTonnes(tonnes)}
                        {moist != null ? ` · ${formatMoisture(moist)}` : ''}
                      </p>
                      {!editing && (
                        <p className="text-xs text-slate-500">
                          {movement.lines
                            .map((line) => {
                              const from = paddockName(line.sourcePaddockId);
                              return `${binName(line.binId)} ${formatTonnes(line.tonnes)}${from ? ` from ${from}` : ''}`;
                            })
                            .join(' · ')}
                        </p>
                      )}
                      {editing && (
                        <div className="space-y-2">
                          {movement.lines.map((line, index) => (
                            <div key={`${line.binId}-${line.trailerId ?? index}`} className="grid grid-cols-2 gap-2">
                              <label className="block">
                                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                  {binName(line.binId)} (t)
                                </span>
                                <input
                                  inputMode="decimal"
                                  value={draftLines[index]?.tonnes ?? ''}
                                  onChange={(event) =>
                                    setDraftLines((current) =>
                                      current.map((row, rowIndex) =>
                                        rowIndex === index ? { ...row, tonnes: event.target.value } : row,
                                      ),
                                    )
                                  }
                                  className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                                />
                              </label>
                              <FieldBinPaddockSelect
                                blocks={blocks}
                                label="From"
                                value={draftLines[index]?.sourcePaddockId || null}
                                disabled={disabled || busy}
                                onChange={(blockId) =>
                                  setDraftLines((current) =>
                                    current.map((row, rowIndex) =>
                                      rowIndex === index ? { ...row, sourcePaddockId: blockId ?? '' } : row,
                                    ),
                                  )
                                }
                              />
                            </div>
                          ))}
                          <label className="block">
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              {movement.direction === 'in' ? 'Moisture %' : 'Mix moisture %'}
                            </span>
                            <input
                              inputMode="decimal"
                              value={draftMoisture}
                              onChange={(event) => setDraftMoisture(event.target.value)}
                              className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                            />
                          </label>
                        </div>
                      )}
                      {!disabled && (
                        <div className="flex flex-wrap gap-2">
                          {editing ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => saveEdit(movement)}
                                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEdit(movement)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                            >
                              Edit
                            </button>
                          )}
                          {undoId === movement.id ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => confirmUndo(movement.id)}
                                className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold"
                              >
                                Undo whole load
                              </button>
                              <button
                                type="button"
                                onClick={() => setUndoId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                              >
                                Keep
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setUndoId(movement.id);
                                setError(null);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700"
                            >
                              Undo
                            </button>
                          )}
                        </div>
                      )}
                      {undoId === movement.id && (
                        <p className="text-xs text-slate-500">
                          Takes this whole load off the record. Bin and vehicle levels are worked out again from the loads that remain.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
        {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}
      </div>
    </div>
  );
}
