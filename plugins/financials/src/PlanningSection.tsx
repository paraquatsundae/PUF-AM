import { useCallback, useEffect, useMemo, useState } from 'react';
import { CropPlanPanel } from './CropPlanPanel';
import { CommodityPricePanel } from './CommodityPricePanel';
import { ProductLibraryPanel } from './ProductLibraryPanel';
import { PlanMatrixTable } from './PlanMatrixTable';
import { commodityBudgetRows, paddockBudgetRow } from './paddockBudget';
import { listCommodityBudgets } from './commodityBudgetStore';
import { listPlanInputs } from './planInputStore';
import { listCropPlans } from './cropPlanStore';
import { downloadSeasonPlanCsv, downloadSeasonPlanPdf } from './seasonPlanExport';
import { moneyExact } from './financialsView';
import { overheadShares } from './overhead';
import { labourByBlock, type LabourEntry } from './labour';
import type { CropPlan } from './cropPlan';
import type { CommodityBudget } from './commodityBudget';
import type { PlanInput } from './planInput';
import type { LibraryProduct } from './productLibrary';
import type { FinancialSettings } from './financialSettings';

type BlockOption = { id: string; name?: string; areaHa?: number };

export function PlanningSection({
  farmId,
  farmName,
  season,
  blocks,
  canEdit,
  uid,
  settings,
  labourEntries,
  hoursMode,
  onPlansChange,
}: {
  farmId: string;
  farmName: string;
  season: number;
  blocks: BlockOption[];
  canEdit: boolean;
  uid: string | undefined;
  settings: FinancialSettings;
  labourEntries: LabourEntry[];
  hoursMode: boolean;
  onPlansChange?: (plans: CropPlan[]) => void;
}) {
  const seasonId = String(season);
  const [plans, setPlans] = useState<CropPlan[]>([]);
  const [budgets, setBudgets] = useState<CommodityBudget[]>([]);
  const [inputs, setInputs] = useState<PlanInput[]>([]);
  const [products, setProducts] = useState<LibraryProduct[]>([]);

  const reload = useCallback(() => {
    void Promise.all([
      listCropPlans(farmId, seasonId),
      listCommodityBudgets(farmId, seasonId),
      listPlanInputs(farmId, seasonId),
    ]).then(([nextPlans, nextBudgets, nextInputs]) => {
      setPlans(nextPlans);
      setBudgets(nextBudgets);
      setInputs(nextInputs);
    });
  }, [farmId, seasonId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const shares = useMemo(
    () =>
      overheadShares(plans, {
        fuelPricePerL: settings.fuelPricePerL,
        fuelLitresPerHa: settings.fuelLitresPerHa,
        wagePool: hoursMode ? 0 : settings.wagePool,
      }),
    [plans, hoursMode, settings.fuelPricePerL, settings.fuelLitresPerHa, settings.wagePool]
  );
  const labourLines = useMemo(
    () => (hoursMode ? labourByBlock(labourEntries) : new Map()),
    [hoursMode, labourEntries]
  );
  const blockName = (id: string) => blocks.find((block) => block.id === id)?.name || 'Unknown block';
  const paddocks = useMemo(
    () =>
      plans.map((plan) =>
        paddockBudgetRow({
          plan,
          plans,
          inputs,
          budgets,
          shares,
          labourLines,
          blockName: blockName(plan.blockId),
        })
      ),
    [plans, inputs, budgets, shares, labourLines, blocks]
  );
  const commodities = useMemo(() => commodityBudgetRows(paddocks, budgets), [paddocks, budgets]);

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        Planning is a budget. These costs stay out of the cash book and can change through the year.
      </p>
      <ProductLibraryPanel farmId={farmId} canEdit={canEdit} onProductsChange={setProducts} />
      <CommodityPricePanel
        farmId={farmId}
        season={season}
        commodities={plans.map((plan) => plan.crop)}
        canEdit={canEdit}
        uid={uid}
        onBudgetsChange={setBudgets}
      />
      <CropPlanPanel
        farmId={farmId}
        season={season}
        blocks={blocks}
        canEdit={canEdit}
        uid={uid}
        products={products}
        inputs={inputs}
        onInputsChange={setInputs}
        onPlansChange={(next) => {
          setPlans(next);
          onPlansChange?.(next);
        }}
      />

      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Plan result · {season}</h2>
            <p className="text-xs text-slate-500 mt-1">
              Headline is medium yield and medium price. Breakeven uses direct cost plus overhead.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium"
              onClick={() =>
                downloadSeasonPlanCsv({
                  farmName,
                  season,
                  paddocks,
                  commodities,
                  inputs,
                  budgets,
                })
              }
            >
              Export CSV
            </button>
            <button
              type="button"
              className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium"
              onClick={() => downloadSeasonPlanPdf({ farmName, season, paddocks, commodities })}
            >
              Export PDF
            </button>
          </div>
        </div>
        {paddocks.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-400">No paddock plans for {season}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50">
                  <th className="px-4 py-2.5 font-semibold">Paddock</th>
                  <th className="px-4 py-2.5 font-semibold">Commodity</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Cost</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Mid profit</th>
                  <th className="px-4 py-2.5 font-semibold text-right">BE yield</th>
                  <th className="px-4 py-2.5 font-semibold text-right">BE price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paddocks.map((row) => (
                  <tr key={row.planId}>
                    <td className="px-4 py-2">{row.blockName}</td>
                    <td className="px-4 py-2">{row.commodity}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{moneyExact(row.totalCost)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {row.profitMid == null ? '—' : moneyExact(row.profitMid)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {row.breakevenYieldAtMidPrice == null ? '—' : `${row.breakevenYieldAtMidPrice} t/ha`}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {row.breakevenPriceAtMidYield == null ? '—' : `${moneyExact(row.breakevenPriceAtMidYield)}/t`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {commodities.map((row) => (
        <section key={row.commodity} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h3 className="font-bold text-slate-900">{row.commodity}</h3>
          <p className="text-sm text-slate-600">
            {row.plantedHa} ha · cost {moneyExact(row.totalCost)}
            {row.profitMid != null ? ` · medium profit ${moneyExact(row.profitMid)}` : ''}
          </p>
          {row.missingYieldPaddocks.length > 0 && (
            <p className="text-xs text-amber-800">
              Left out of the commodity yield until yields are entered: {row.missingYieldPaddocks.join(', ')}.
            </p>
          )}
          <PlanMatrixTable title={`${row.commodity} profit / loss`} matrix={row.matrix} />
        </section>
      ))}

      {paddocks
        .filter((row) => row.yieldsComplete && row.pricesComplete)
        .map((row) => (
          <section key={`matrix-${row.planId}`} className="bg-white rounded-xl border border-slate-200 p-4">
            <PlanMatrixTable
              title={`${row.blockName} · ${row.commodity}`}
              matrix={row.matrix}
            />
          </section>
        ))}
    </div>
  );
}
