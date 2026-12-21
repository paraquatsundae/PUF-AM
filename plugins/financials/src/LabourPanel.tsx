import { useEffect, useMemo, useState } from 'react';
import { moneyExact } from './financialsView';
import { labourCost, type LabourEntry, type LabourOperator } from './labour';
import {
  deleteLabourEntry,
  deleteLabourOperator,
  listLabourEntries,
  listLabourOperators,
  saveLabourEntry,
  saveLabourOperator,
} from './labourStore';

type BlockOption = { id: string; name?: string };

export function LabourPanel({
  farmId,
  season,
  blocks,
  canEdit,
  uid,
  onEntriesChange,
}: {
  farmId: string;
  season: number;
  blocks: BlockOption[];
  canEdit: boolean;
  uid: string | undefined;
  onEntriesChange?: (entries: LabourEntry[]) => void;
}) {
  const seasonId = String(season);
  const [operators, setOperators] = useState<LabourOperator[]>([]);
  const [entries, setEntries] = useState<LabourEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [operatorName, setOperatorName] = useState('');
  const [rate, setRate] = useState('');
  const [blockId, setBlockId] = useState('');
  const [operation, setOperation] = useState('');
  const [operatorId, setOperatorId] = useState('');
  const [hours, setHours] = useState('');

  useEffect(() => {
    onEntriesChange?.(entries);
  }, [entries, onEntriesChange]);

  const sortedBlocks = useMemo(
    () => [...blocks].sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id)),
    [blocks]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void Promise.all([listLabourOperators(farmId), listLabourEntries(farmId, seasonId)])
      .then(([people, lines]) => {
        if (cancelled) return;
        setOperators(people);
        setEntries(lines);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load labour.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [farmId, seasonId]);

  const blockName = (id: string) => sortedBlocks.find((block) => block.id === id)?.name || 'Unknown block';

  const addOperator = async () => {
    if (!canEdit || !uid) return;
    const name = operatorName.trim();
    const ratePerHour = Number(rate);
    if (!name || !(ratePerHour >= 0) || !Number.isFinite(ratePerHour)) {
      setError('Name the operator and enter dollars per hour.');
      return;
    }
    const next: LabourOperator = {
      id: crypto.randomUUID(),
      name,
      ratePerHour: Math.round(ratePerHour * 100) / 100,
      createdAt: new Date().toISOString(),
      createdBy: uid,
    };
    try {
      await saveLabourOperator(farmId, next);
      setOperators((rows) => [...rows, next]);
      setOperatorName('');
      setRate('');
      setOperatorId(next.id);
      setError(null);
    } catch {
      setError('Could not save that operator.');
    }
  };

  const removeOperator = async (operator: LabourOperator) => {
    if (!canEdit) return;
    try {
      await deleteLabourOperator(farmId, operator.id);
      setOperators((rows) => rows.filter((row) => row.id !== operator.id));
      setError(null);
    } catch {
      setError('Could not remove that operator.');
    }
  };

  const addEntry = async () => {
    if (!canEdit || !uid) return;
    const job = operation.trim();
    const worked = Number(hours);
    const operator = operators.find((row) => row.id === operatorId);
    if (!blockId || !job || !operator || !(worked > 0)) {
      setError('Choose a block and an operator, name the operation, and enter the hours.');
      return;
    }
    const next: LabourEntry = {
      id: crypto.randomUUID(),
      season: seasonId,
      blockId,
      operation: job,
      operatorId: operator.id,
      operatorName: operator.name,
      ratePerHour: operator.ratePerHour,
      hours: Math.round(worked * 100) / 100,
      createdAt: new Date().toISOString(),
      createdBy: uid,
    };
    try {
      await saveLabourEntry(farmId, next);
      setEntries((rows) => [...rows, next]);
      setOperation('');
      setHours('');
      setError(null);
    } catch {
      setError('Could not save those hours.');
    }
  };

  const removeEntry = async (entry: LabourEntry) => {
    if (!canEdit) return;
    try {
      await deleteLabourEntry(farmId, entry.id);
      setEntries((rows) => rows.filter((row) => row.id !== entry.id));
      setError(null);
    } catch {
      setError('Could not remove those hours.');
    }
  };

  const people = [...operators].sort((a, b) => a.name.localeCompare(b.name));
  const lines = [...entries].sort((a, b) => {
    const byBlock = blockName(a.blockId).localeCompare(blockName(b.blockId));
    return byBlock || a.operation.localeCompare(b.operation);
  });

  return (
    <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-bold text-slate-900">Labour hours · {season}</h2>
        <p className="text-xs text-slate-500 mt-1">
          Hours on a block for one operation, at that operator's rate. These lines are not entries.
        </p>
      </div>
      {canEdit && (
        <div className="px-4 py-3 border-b border-slate-100 flex flex-col sm:flex-row gap-2 sm:items-end">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide flex-1">
            Operator
            <input
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              placeholder="George"
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide w-full sm:w-28">
            $/hr
            <input
              inputMode="decimal"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="35"
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800"
            />
          </label>
          <button
            type="button"
            onClick={() => void addOperator()}
            className="min-h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold"
          >
            Add operator
          </button>
        </div>
      )}
      {people.length > 0 && (
        <ul className="divide-y divide-slate-100 border-b border-slate-100">
          {people.map((operator) => (
            <li key={operator.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-800">
                {operator.name}
                <span className="text-slate-500"> · {moneyExact(operator.ratePerHour)}/hr</span>
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => void removeOperator(operator)}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-700"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && sortedBlocks.length > 0 && (
        <div className="px-4 py-3 border-b border-slate-100 flex flex-col sm:flex-row gap-2 sm:items-end">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide flex-1">
            Block
            <select
              value={blockId}
              onChange={(e) => setBlockId(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
            >
              <option value="">Choose</option>
              {sortedBlocks.map((block) => (
                <option key={block.id} value={block.id}>
                  {block.name || block.id}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide flex-1">
            Operation
            <input
              value={operation}
              onChange={(e) => setOperation(e.target.value)}
              placeholder="Spraying"
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide flex-1">
            Operator
            <select
              value={operatorId}
              onChange={(e) => setOperatorId(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
            >
              <option value="">Choose</option>
              {people.map((operator) => (
                <option key={operator.id} value={operator.id}>
                  {operator.name} · {moneyExact(operator.ratePerHour)}/hr
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide w-full sm:w-24">
            Hours
            <input
              inputMode="decimal"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="5"
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800"
            />
          </label>
          <button
            type="button"
            onClick={() => void addEntry()}
            className="min-h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold"
          >
            Add hours
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="px-4 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
      {loading ? (
        <p className="px-4 py-6 text-sm text-slate-400">Loading…</p>
      ) : lines.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-400">No hours logged for {season}.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {lines.map((entry) => (
            <li key={entry.id} className="px-4 py-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">
                  {blockName(entry.blockId)}
                  <span className="text-slate-500 font-normal"> · {entry.operation}</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {entry.operatorName} · {entry.hours} h × {moneyExact(entry.ratePerHour)}/hr ={' '}
                  {moneyExact(labourCost(entry.hours, entry.ratePerHour))}
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => void removeEntry(entry)}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-700"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
