import { useState } from 'react';
import type { CropPlan } from './cropPlan';
import {
  PLAN_PRICE_UNITS,
  PLAN_RATE_UNITS,
  planInputCost,
  type PlanInput,
  type PlanPriceUnit,
  type PlanRateUnit,
} from './planInput';
import { defaultRateUnit, type LibraryProduct } from './productLibrary';
import { deletePlanInput, savePlanInput } from './planInputStore';
import { moneyExact } from './financialsView';

export function PlanInputEditor({
  farmId,
  season,
  plan,
  inputs,
  products,
  canEdit,
  uid,
  onChange,
}: {
  farmId: string;
  season: string;
  plan: CropPlan;
  inputs: PlanInput[];
  products: LibraryProduct[];
  canEdit: boolean;
  uid: string | undefined;
  onChange: (rows: PlanInput[]) => void;
}) {
  const [productId, setProductId] = useState('');
  const [rate, setRate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mine = inputs.filter((row) => row.cropPlanId === plan.id);
  const product = products.find((row) => row.id === productId);

  const add = async () => {
    if (!canEdit || !uid || !product) return;
    const rateN = Number(rate);
    if (!(rateN > 0)) {
      setError('Enter a rate above zero.');
      return;
    }
    const rateUnit = defaultRateUnit(product.unit) as PlanRateUnit;
    const priceUnit = product.unit as PlanPriceUnit;
    const cost = planInputCost({
      rate: rateN,
      rateUnit,
      plantedHa: plan.plantedHa,
      unitPrice: product.price,
      priceUnit,
    });
    if (cost == null) {
      setError('That rate and price unit cannot be costed together.');
      return;
    }
    const row: PlanInput = {
      id: crypto.randomUUID(),
      season,
      cropPlanId: plan.id,
      blockId: plan.blockId,
      productId: product.id,
      productName: product.name,
      rate: rateN,
      rateUnit,
      unitPrice: product.price,
      priceUnit,
      cost,
      createdAt: new Date().toISOString(),
      createdBy: uid,
    };
    try {
      await savePlanInput(farmId, row);
      onChange([...inputs, row]);
      setProductId('');
      setRate('');
      setError(null);
    } catch {
      setError('Could not save that input.');
    }
  };

  return (
    <div className="mt-3 space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Planned inputs</p>
      {mine.map((row) => (
        <div key={row.id} className="flex items-center justify-between gap-2 text-sm">
          <span>
            {row.productName} · {row.rate} {row.rateUnit} · {moneyExact(row.cost)}
          </span>
          {canEdit && (
            <button
              type="button"
              className="text-xs font-semibold text-slate-500 hover:text-rose-700"
              onClick={() =>
                void deletePlanInput(farmId, row.id)
                  .then(() => onChange(inputs.filter((item) => item.id !== row.id)))
                  .catch(() => setError('Could not remove that input.'))
              }
            >
              Remove
            </button>
          )}
        </div>
      ))}
      {canEdit && (
        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm"
          >
            <option value="">Choose product</option>
            {products.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name} · {row.price}/{row.unit}
              </option>
            ))}
          </select>
          <input
            inputMode="decimal"
            placeholder="Rate / ha"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="w-full sm:w-28 bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => void add()}
            className="min-h-10 px-3 rounded-lg bg-slate-900 text-white text-sm font-semibold"
          >
            Add input
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
      <p className="sr-only">
        {PLAN_RATE_UNITS.join(',')} {PLAN_PRICE_UNITS.join(',')}
      </p>
    </div>
  );
}
