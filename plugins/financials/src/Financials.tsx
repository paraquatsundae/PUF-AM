import React, { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { canWriteFarmData } from '../../../shared/auth/farmModules';
import { useAuth } from '../../../src/contexts/AuthContext';
import { useMapStore } from '../../../src/lib/mapStore';
import { AddTransactionModal } from './AddTransactionModal';
import { DollarSign, Plus, Trash2, TrendingDown, TrendingUp, Map as MapIcon } from 'lucide-react';
import { cn } from '../../../src/lib/utils';
import { useFinancialTransactions } from './useFinancialTransactions';
import {
  amountPerHa,
  financialBlockRows,
  financialSeasonOptions,
  financialsForSeason,
  financialTotals,
  formatSeasonDay,
  parseSeasonStart,
  seasonForDate,
  seasonWindow,
  money,
  moneyExact,
} from './financialsView';
import { useFinancialSettings } from './useFinancialSettings';
import { PlanningSection } from './PlanningSection';
import { listCropPlans } from './cropPlanStore';
import { cropCards } from './cropCard';
import { CropCards } from './CropCards';
import { overheadShares } from './overhead';
import { labourByBlock, type LabourEntry } from './labour';
import { OverheadCard } from './OverheadCard';
import { LabourPanel } from './LabourPanel';
import type { CropPlan } from './cropPlan';

const SEASON_MONTHS: { value: number; label: string }[] = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

function daysInSeasonMonth(month: number): number {
  return [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month] ?? 31;
}

export function Financials() {
  const { user, userData, isAdmin } = useAuth();
  const { blocks } = useMapStore();
  const farmId = userData?.farmId;
  const { transactions, loading, addTransaction, deleteTransaction } = useFinancialTransactions(
    farmId,
    user?.uid
  );
  const { settings, error: seasonError, save: saveSettings } = useFinancialSettings(
    farmId,
    Boolean(isAdmin)
  );
  const start = settings.seasonStart;
  const [cropPlans, setCropPlans] = useState<CropPlan[]>([]);
  const [labourEntries, setLabourEntries] = useState<LabourEntry[]>([]);

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const [pickedSeason, setPickedSeason] = useState<number | null>(null);
  const season = pickedSeason ?? seasonForDate(todayIso, start) ?? Number(todayIso.slice(0, 4));
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'expense' | 'income'>('expense');
  const [tab, setTab] = useState<'books' | 'planning'>('books');

  const yearOptions = useMemo(() => {
    const options = financialSeasonOptions(transactions, start, todayIso);
    if (!options.includes(season)) options.unshift(season);
    return options;
  }, [transactions, start, todayIso, season]);
  const yearTxs = useMemo(
    () => financialsForSeason(transactions, season, start),
    [transactions, season, start]
  );
  const windowLabel = seasonWindow(season, start);
  const startParts = parseSeasonStart(start);
  const startMonth = Number(startParts.slice(0, 2));
  const startDay = Number(startParts.slice(3, 5));
  const blockRows = useMemo(() => financialBlockRows(yearTxs, blocks), [blocks, yearTxs]);
  const hoursMode = settings.labourMode === 'hours';

  useEffect(() => {
    if (!farmId) return;
    let cancelled = false;
    void listCropPlans(farmId, String(season)).then((rows) => {
      if (!cancelled) setCropPlans(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [farmId, season]);
  const shares = useMemo(
    () =>
      overheadShares(cropPlans, {
        fuelPricePerL: settings.fuelPricePerL,
        fuelLitresPerHa: settings.fuelLitresPerHa,
        wagePool: hoursMode ? 0 : settings.wagePool,
      }),
    [cropPlans, hoursMode, settings.fuelPricePerL, settings.fuelLitresPerHa, settings.wagePool]
  );
  const labourLines = useMemo(
    () => (hoursMode ? labourByBlock(labourEntries) : new Map()),
    [hoursMode, labourEntries]
  );
  const totals = useMemo(() => financialTotals(yearTxs), [yearTxs]);
  const cards = useMemo(() => {
    const spend = blockRows
      .filter((row) => row.key !== '__unallocated__')
      .map((row) => {
        const share = shares.get(row.key);
        const hours = (labourLines.get(row.key) ?? []).reduce((sum, line) => sum + line.cost, 0);
        return {
          blockId: row.key,
          inputs: row.inputs,
          revenue: row.revenue,
          overhead: (share?.fuel ?? 0) + (share?.labour ?? 0) + hours,
        };
      });
    return cropCards(cropPlans, spend);
  }, [blockRows, cropPlans, labourLines, shares]);

  const blockName = (blockId?: string) => {
    if (!blockId) return 'Whole farm';
    return blocks.find((b) => b.id === blockId)?.name || 'Unknown block';
  };

  if (!farmId) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-slate-500">
        Sign in with a farm account to use financials.
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50">
      <div className="w-full min-w-0 px-4 sm:px-6 py-6 space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Financials</h1>
            <p className="text-sm text-slate-500 mt-1 max-w-xl">
              High-level paddock budget by block — not full accounting.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Season {season}: {formatSeasonDay(windowLabel.from)} – {formatSeasonDay(windowLabel.to)}
            </p>
          </div>
          <div className="flex flex-col gap-2 self-start sm:self-auto">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Season
              <select
                value={season}
                onChange={(e) => setPickedSeason(Number(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-800 normal-case"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
            {isAdmin && (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <span>Starts</span>
                <select
                  aria-label="Season start month"
                  value={startMonth}
                  onChange={(e) =>
                    void saveSettings({
                      seasonStart: `${String(Number(e.target.value)).padStart(2, '0')}-${String(
                        Math.min(startDay, daysInSeasonMonth(Number(e.target.value)))
                      ).padStart(2, '0')}`,
                    })
                  }
                  className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-800 normal-case"
                >
                  {SEASON_MONTHS.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Season start day"
                  value={startDay}
                  onChange={(e) =>
                    void saveSettings({
                      seasonStart: `${String(startMonth).padStart(2, '0')}-${String(Number(e.target.value)).padStart(2, '0')}`,
                    })
                  }
                  className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-800"
                >
                  {Array.from({ length: daysInSeasonMonth(startMonth) }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {seasonError && (
              <p role="alert" className="text-xs text-rose-700 normal-case">
                {seasonError}
              </p>
            )}
          </div>
        </header>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('books')}
            className={
              tab === 'books'
                ? 'px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold'
                : 'px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700'
            }
          >
            Books
          </button>
          <button
            type="button"
            onClick={() => setTab('planning')}
            className={
              tab === 'planning'
                ? 'px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold'
                : 'px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700'
            }
          >
            Planning
          </button>
        </div>

        {tab === 'planning' && farmId && (
          <PlanningSection
            farmId={farmId}
            farmName="Farm"
            season={season}
            blocks={blocks}
            canEdit={canWriteFarmData(userData?.role)}
            uid={userData?.uid ?? user?.uid}
            settings={settings}
            labourEntries={labourEntries}
            hoursMode={hoursMode}
            onPlansChange={setCropPlans}
          />
        )}

        {tab === 'books' && (
        <>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
              Inputs
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{money(totals.inputs)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              Revenue
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{money(totals.revenue)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <DollarSign className="w-3.5 h-3.5 text-slate-500" />
              Margin
            </div>
            <p
              className={cn(
                'mt-2 text-2xl font-bold tabular-nums',
                totals.margin >= 0 ? 'text-emerald-700' : 'text-rose-700'
              )}
            >
              {money(totals.margin)}
            </p>
          </div>
        </div>

        {/* Soft keys — primary actions in the main body (tablet-friendly) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setModalType('expense');
              setModalOpen(true);
            }}
            className="flex items-center gap-4 min-h-[4.5rem] px-5 py-4 rounded-2xl bg-white border-2 border-slate-200 text-left shadow-sm hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99] transition-all"
          >
            <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-slate-900 text-white shrink-0">
              <Plus className="w-6 h-6" />
            </span>
            <span>
              <span className="block text-base font-bold text-slate-900">Log input</span>
              <span className="block text-sm text-slate-500 mt-0.5">Spray, fert, labour, fuel — cost against a block</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setModalType('income');
              setModalOpen(true);
            }}
            className="flex items-center gap-4 min-h-[4.5rem] px-5 py-4 rounded-2xl bg-white border-2 border-emerald-200 text-left shadow-sm hover:border-emerald-400 hover:bg-emerald-50/50 active:scale-[0.99] transition-all"
          >
            <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-emerald-600 text-white shrink-0">
              <Plus className="w-6 h-6" />
            </span>
            <span>
              <span className="block text-base font-bold text-slate-900">Log revenue</span>
              <span className="block text-sm text-slate-500 mt-0.5">Production payment or sale — income by block</span>
            </span>
          </button>
        </section>

        <OverheadCard
          isAdmin={Boolean(isAdmin)}
          fuelPricePerL={settings.fuelPricePerL}
          fuelLitresPerHa={settings.fuelLitresPerHa}
          wagePool={settings.wagePool}
          labourMode={settings.labourMode}
          plannedHa={cropPlans.reduce((sum, plan) => sum + (Number(plan.plantedHa) || 0), 0)}
          onSave={(patch) => void saveSettings(patch)}
        />

        {hoursMode && (
          <LabourPanel
            farmId={farmId}
            season={season}
            blocks={blocks}
            canEdit={canWriteFarmData(userData?.role)}
            uid={userData?.uid ?? user?.uid}
            onEntriesChange={setLabourEntries}
          />
        )}

        <CropCards cards={cards} />

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">By block</h2>
            {blocks.length === 0 && (
              <Link
                to="/map"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <MapIcon className="w-3.5 h-3.5" />
                Add blocks on the map
              </Link>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50">
                  <th className="px-4 py-2.5 font-semibold">Block</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Area (ha)</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Inputs</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Inputs / ha</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Revenue</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Revenue / ha</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Margin</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Margin / ha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      Loading…
                    </td>
                  </tr>
                ) : blockRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      No blocks or entries yet for {season}.
                    </td>
                  </tr>
                ) : (
                  blockRows.map((row) => {
                    const margin = row.revenue - row.inputs;
                    const per = (amount: number) => {
                      const value = amountPerHa(amount, row.areaHa);
                      return value == null ? '—' : money(value);
                    };
                    const share = shares.get(row.key);
                    const lines = labourLines.get(row.key) ?? [];
                    const showFuel = Boolean(share && share.fuel > 0);
                    const showPoolWages = Boolean(share && share.labour > 0);
                    return (
                      <Fragment key={row.key}>
                      <tr className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-medium text-slate-900">{row.name}</td>
                        <td className="px-4 py-3 text-right text-slate-500 tabular-nums">
                          {row.areaHa ? row.areaHa.toFixed(1) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                          {money(row.inputs)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500 tabular-nums">
                          {per(row.inputs)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                          {money(row.revenue)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500 tabular-nums">
                          {per(row.revenue)}
                        </td>
                        <td
                          className={cn(
                            'px-4 py-3 text-right font-semibold tabular-nums',
                            margin >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          )}
                        >
                          {money(margin)}
                        </td>
                        <td
                          className={cn(
                            'px-4 py-3 text-right tabular-nums',
                            amountPerHa(margin, row.areaHa) == null
                              ? 'text-slate-400'
                              : margin >= 0
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                          )}
                        >
                          {per(margin)}
                        </td>
                      </tr>
                      {showFuel && share && (
                        <tr className="bg-slate-50/60">
                          <td colSpan={2} className="px-4 pb-1 pl-8 text-xs text-slate-500">
                            Fuel
                          </td>
                          <td className="px-4 pb-1 text-right text-xs tabular-nums text-slate-700">
                            {money(share.fuel)}
                          </td>
                          <td colSpan={5} className="px-4 pb-1 text-xs text-slate-400">
                            Overhead · not an entry · {share.ha} ha
                          </td>
                        </tr>
                      )}
                      {showPoolWages && share && (
                        <tr className="bg-slate-50/60">
                          <td colSpan={2} className="px-4 pb-2 pl-8 text-xs text-slate-500">
                            Wages
                          </td>
                          <td className="px-4 pb-2 text-right text-xs tabular-nums text-slate-700">
                            {money(share.labour)}
                          </td>
                          <td colSpan={5} className="px-4 pb-2 text-xs text-slate-400">
                            Overhead · not an entry
                          </td>
                        </tr>
                      )}
                      {lines.map((line) => (
                        <tr key={line.id} className="bg-slate-50/60">
                          <td colSpan={2} className="px-4 pb-1 pl-8 text-xs text-slate-500">
                            {line.operation}
                          </td>
                          <td className="px-4 pb-1 text-right text-xs tabular-nums text-slate-700">
                            {moneyExact(line.cost)}
                          </td>
                          <td colSpan={5} className="px-4 pb-1 text-xs text-slate-400">
                            {line.operatorName} · {line.hours} h × {moneyExact(line.ratePerHour)}/hr · overhead · not an entry
                          </td>
                        </tr>
                      ))}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Recent entries · {season}</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {yearTxs.length === 0 && !loading && (
              <li className="px-4 py-8 text-center text-sm text-slate-400">
                No entries yet. Use Log input or Log revenue.
              </li>
            )}
            {yearTxs.slice(0, 40).map((tx) => (
              <li key={tx.id} className="px-4 py-3 flex items-start gap-3">
                <div
                  className={cn(
                    'mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                    tx.type === 'income' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                  )}
                >
                  {tx.type === 'income' ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium text-slate-900 truncate">{tx.description}</p>
                    <p
                      className={cn(
                        'font-semibold tabular-nums shrink-0',
                        tx.type === 'income' ? 'text-emerald-700' : 'text-slate-800'
                      )}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {moneyExact(Number(tx.amount) || 0)}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tx.date} · {blockName(tx.blockId)}
                    {tx.type === 'expense' ? ` · ${tx.category}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteTransaction(tx)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg shrink-0"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
        </>
        )}
      </div>

      <AddTransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialType={modalType}
        blocks={blocks.map((b) => ({ id: b.id, name: b.name || b.id }))}
        onAdd={addTransaction}
      />
    </div>
  );
}
