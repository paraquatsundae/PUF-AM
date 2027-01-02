import { useEffect, useState } from 'react';
import {
  commodityBudgetId,
  type CommodityBudget,
} from './commodityBudget';
import { listCommodityBudgets, saveCommodityBudget } from './commodityBudgetStore';

function priceText(value: number | undefined): string {
  return value == null ? '' : String(value);
}

export function CommodityPricePanel({
  farmId,
  season,
  commodities,
  canEdit,
  uid,
  onBudgetsChange,
}: {
  farmId: string;
  season: number;
  commodities: string[];
  canEdit: boolean;
  uid: string | undefined;
  onBudgetsChange?: (rows: CommodityBudget[]) => void;
}) {
  const seasonId = String(season);
  const [rows, setRows] = useState<CommodityBudget[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void listCommodityBudgets(farmId, seasonId)
      .then((next) => {
        if (!cancelled) {
          setRows(next);
          onBudgetsChange?.(next);
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load commodity prices.');
      });
    return () => {
      cancelled = true;
    };
  }, [farmId, seasonId, onBudgetsChange]);

  const names = [...new Set([...commodities, ...rows.map((row) => row.commodity)])].sort((a, b) =>
    a.localeCompare(b)
  );

  const savePrice = async (commodity: string, key: 'priceLow' | 'priceMid' | 'priceHigh', raw: string) => {
    if (!canEdit || !uid) return;
    const existing = rows.find((row) => row.commodity.trim().toLowerCase() === commodity.trim().toLowerCase());
    const text = raw.trim();
    const nextValue = text === '' ? undefined : Number(text);
    if (nextValue != null && (!Number.isFinite(nextValue) || nextValue < 0)) return;
    const next: CommodityBudget = {
      id: existing?.id ?? commodityBudgetId(seasonId, commodity),
      season: seasonId,
      commodity,
      priceLow: existing?.priceLow,
      priceMid: existing?.priceMid,
      priceHigh: existing?.priceHigh,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      createdBy: existing?.createdBy ?? uid,
      updatedAt: new Date().toISOString(),
    };
    next[key] = nextValue;
    try {
      await saveCommodityBudget(farmId, next);
      const updated = [...rows.filter((row) => row.id !== next.id), next];
      setRows(updated);
      onBudgetsChange?.(updated);
      setError(null);
    } catch {
      setError('Could not save that price.');
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-bold text-slate-900">Commodity prices · {season}</h2>
        <p className="text-xs text-slate-500 mt-1">
          Low, medium, and high dollars per tonne. The same prices apply to every paddock of that commodity.
        </p>
      </div>
      {error && (
        <p role="alert" className="px-4 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
      {names.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-400">Add a paddock plan to name a commodity.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50">
                <th className="px-4 py-2.5 font-semibold">Commodity</th>
                <th className="px-4 py-2.5 font-semibold">Low $/t</th>
                <th className="px-4 py-2.5 font-semibold">Medium $/t</th>
                <th className="px-4 py-2.5 font-semibold">High $/t</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {names.map((commodity) => {
                const row = rows.find(
                  (item) => item.commodity.trim().toLowerCase() === commodity.trim().toLowerCase()
                );
                return (
                  <tr key={commodity}>
                    <td className="px-4 py-2 font-medium text-slate-900">{commodity}</td>
                    {(['priceLow', 'priceMid', 'priceHigh'] as const).map((key) => (
                      <td key={key} className="px-4 py-2">
                        <input
                          key={`${commodity}-${key}-${row?.[key] ?? ''}`}
                          inputMode="decimal"
                          disabled={!canEdit}
                          defaultValue={priceText(row?.[key])}
                          onBlur={(e) => void savePrice(commodity, key, e.target.value)}
                          className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
