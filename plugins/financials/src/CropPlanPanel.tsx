import { useEffect, useMemo, useState } from 'react';
import { cropPlanHaOver, plantedHaOnBlock, type CropPlan } from './cropPlan';
import { deleteCropPlan, listCropPlans, saveCropPlan } from './cropPlanStore';
import { deletePlanInputsForCrop } from './planInputStore';
import { PlanInputEditor } from './PlanInputEditor';
import type { PlanInput } from './planInput';
import type { LibraryProduct } from './productLibrary';

function harvestText(value: number | undefined): string {
  return value == null ? '' : String(value);
}

function YieldFields({
  plan,
  onCommit,
}: {
  plan: CropPlan;
  onCommit: (patch: { yieldLow?: number; yieldMid?: number; yieldHigh?: number }) => void;
}) {
  const commit = (raw: string, key: 'yieldLow' | 'yieldMid' | 'yieldHigh') => {
    const text = raw.trim();
    if (!text) {
      onCommit({ [key]: undefined });
      return;
    }
    const next = Number(text);
    if (!Number.isFinite(next) || next < 0) return;
    onCommit({ [key]: Math.round(next * 100) / 100 });
  };
  return (
    <div className="mt-2 grid grid-cols-3 gap-2">
      {(
        [
          ['yieldLow', 'Low t/ha'],
          ['yieldMid', 'Medium t/ha'],
          ['yieldHigh', 'High t/ha'],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {label}
          <input
            inputMode="decimal"
            defaultValue={harvestText(plan[key])}
            onBlur={(e) => commit(e.target.value, key)}
            className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-800 normal-case"
          />
        </label>
      ))}
    </div>
  );
}

function HarvestFields({
  plan,
  onCommit,
}: {
  plan: CropPlan;
  onCommit: (patch: { harvestedHa?: number; tonnes?: number; soldTonnes?: number }) => void;
}) {
  const [harvested, setHarvested] = useState(harvestText(plan.harvestedHa));
  const [tonnes, setTonnes] = useState(harvestText(plan.tonnes));
  const [sold, setSold] = useState(harvestText(plan.soldTonnes));
  useEffect(() => {
    setHarvested(harvestText(plan.harvestedHa));
    setTonnes(harvestText(plan.tonnes));
    setSold(harvestText(plan.soldTonnes));
  }, [plan.harvestedHa, plan.tonnes, plan.soldTonnes]);

  const commit = (raw: string, key: 'harvestedHa' | 'tonnes' | 'soldTonnes') => {
    const text = raw.trim();
    if (!text) {
      onCommit({ [key]: undefined });
      return;
    }
    const next = Number(text);
    if (!Number.isFinite(next) || next < 0) return;
    onCommit({ [key]: Math.round(next * 100) / 100 });
  };

  return (
    <div className="mt-2 grid grid-cols-3 gap-2">
      <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        Harvested ha
        <input
          inputMode="decimal"
          value={harvested}
          onChange={(e) => setHarvested(e.target.value)}
          onBlur={() => commit(harvested, 'harvestedHa')}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-800 normal-case"
        />
      </label>
      <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        Tonnes
        <input
          inputMode="decimal"
          value={tonnes}
          onChange={(e) => setTonnes(e.target.value)}
          onBlur={() => commit(tonnes, 'tonnes')}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-800 normal-case"
        />
      </label>
      <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        Sold t
        <input
          inputMode="decimal"
          value={sold}
          onChange={(e) => setSold(e.target.value)}
          onBlur={() => commit(sold, 'soldTonnes')}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-800 normal-case"
        />
      </label>
    </div>
  );
}

type BlockOption = { id: string; name?: string; areaHa?: number };

export function CropPlanPanel({
  farmId,
  season,
  blocks,
  canEdit,
  uid,
  onPlansChange,
  products = [],
  inputs = [],
  onInputsChange,
}: {
  farmId: string;
  season: number;
  blocks: BlockOption[];
  canEdit: boolean;
  uid: string | undefined;
  onPlansChange?: (plans: CropPlan[]) => void;
  products?: LibraryProduct[];
  inputs?: PlanInput[];
  onInputsChange?: (rows: PlanInput[]) => void;
}) {
  const seasonId = String(season);
  const [plans, setPlans] = useState<CropPlan[]>([]);
  useEffect(() => {
    onPlansChange?.(plans);
  }, [plans, onPlansChange]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blockId, setBlockId] = useState('');
  const [crop, setCrop] = useState('');
  const [planted, setPlanted] = useState('');

  const sortedBlocks = useMemo(
    () => [...blocks].sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id)),
    [blocks]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void listCropPlans(farmId, seasonId)
      .then((rows) => {
        if (!cancelled) setPlans(rows);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load the crop plan.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [farmId, seasonId]);

  const blockName = (id: string) => sortedBlocks.find((block) => block.id === id)?.name || 'Unknown block';
  const areaOf = (id: string) => sortedBlocks.find((block) => block.id === id)?.areaHa || 0;

  const addPlan = async () => {
    if (!canEdit || !uid) return;
    const name = crop.trim();
    const hectares = Number(planted);
    if (!blockId || !name || !(hectares > 0)) {
      setError('Choose a block, name the crop, and enter the hectares.');
      return;
    }
    const area = areaOf(blockId);
    const over = cropPlanHaOver(plans, blockId, hectares, area);
    if (over != null) {
      const already = plantedHaOnBlock(plans, blockId);
      setError(
        area > 0
          ? `${blockName(blockId)} is ${area} ha. ${already} ha is already planned, so ${hectares} ha is ${over} ha over.`
          : `${blockName(blockId)} has no area on the map, so a crop plan cannot be saved.`
      );
      return;
    }
    const id = crypto.randomUUID();
    const next: CropPlan = {
      id,
      season: seasonId,
      blockId,
      crop: name,
      plantedHa: Math.round(hectares * 100) / 100,
      createdAt: new Date().toISOString(),
      createdBy: uid,
    };
    try {
      await saveCropPlan(farmId, next);
      setPlans((rows) => [...rows, next]);
      setCrop('');
      setPlanted('');
      setError(null);
    } catch {
      setError('Could not save the crop plan.');
    }
  };

  const saveHarvest = async (
    plan: CropPlan,
    patch: {
      harvestedHa?: number;
      tonnes?: number;
      soldTonnes?: number;
      yieldLow?: number;
      yieldMid?: number;
      yieldHigh?: number;
    }
  ) => {
    if (!canEdit) return;
    const next: CropPlan = {
      ...plan,
      updatedAt: new Date().toISOString(),
    };
    if ('harvestedHa' in patch) next.harvestedHa = patch.harvestedHa;
    if ('tonnes' in patch) next.tonnes = patch.tonnes;
    if ('soldTonnes' in patch) next.soldTonnes = patch.soldTonnes;
    if ('yieldLow' in patch) next.yieldLow = patch.yieldLow;
    if ('yieldMid' in patch) next.yieldMid = patch.yieldMid;
    if ('yieldHigh' in patch) next.yieldHigh = patch.yieldHigh;
    try {
      await saveCropPlan(farmId, next);
      setPlans((rows) => rows.map((row) => (row.id === plan.id ? next : row)));
      setError(null);
    } catch {
      setError('Could not save the harvest.');
    }
  };

  const removePlan = async (plan: CropPlan) => {
    if (!canEdit) return;
    try {
      await deleteCropPlan(farmId, plan.id);
      await deletePlanInputsForCrop(farmId, plan.id);
      setPlans((rows) => rows.filter((row) => row.id !== plan.id));
      onInputsChange?.(inputs.filter((row) => row.cropPlanId !== plan.id));
      setError(null);
    } catch {
      setError('Could not remove that crop.');
    }
  };

  const rows = [...plans].sort((a, b) => {
    const byBlock = blockName(a.blockId).localeCompare(blockName(b.blockId));
    return byBlock || a.crop.localeCompare(b.crop);
  });

  return (
    <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-bold text-slate-900">Paddock plans · {season}</h2>
        <p className="text-xs text-slate-500 mt-1">
          One crop on a block, or a split. The hectares cannot add up to more than the block.
          Each paddock has its own low, medium, and high yield.
        </p>
      </div>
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
                  {block.areaHa ? ` · ${block.areaHa.toFixed(1)} ha` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide flex-1">
            Crop
            <input
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              placeholder="Canola"
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide w-full sm:w-28">
            Hectares
            <input
              type="number"
              min="0"
              step="0.01"
              value={planted}
              onChange={(e) => setPlanted(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800"
            />
          </label>
          <button
            type="button"
            onClick={() => void addPlan()}
            className="min-h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold"
          >
            Add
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
      ) : rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-400">No crop planned for {season}.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((plan) => {
            const area = areaOf(plan.blockId);
            const used = plantedHaOnBlock(plans, plan.blockId);
            const left = Math.round((area - used) * 100) / 100;
            return (
              <li key={plan.id} className="px-4 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {plan.crop}
                    <span className="text-slate-500 font-normal"> · {plan.plantedHa} ha</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {blockName(plan.blockId)}
                    {area > 0 ? ` · ${used} of ${area} ha planned · ${left} ha left` : ''}
                  </p>
                  {canEdit ? (
                    <>
                      <YieldFields plan={plan} onCommit={(patch) => void saveHarvest(plan, patch)} />
                      <HarvestFields plan={plan} onCommit={(patch) => void saveHarvest(plan, patch)} />
                      <PlanInputEditor
                        farmId={farmId}
                        season={seasonId}
                        plan={plan}
                        inputs={inputs}
                        products={products}
                        canEdit={canEdit}
                        uid={uid}
                        onChange={(rows) => onInputsChange?.(rows)}
                      />
                    </>
                  ) : (
                    <p className="text-xs text-slate-500 mt-1">
                      {plan.harvestedHa != null ? `${plan.harvestedHa} ha harvested` : 'Harvest not recorded'}
                      {plan.tonnes != null ? ` · ${plan.tonnes} t` : ''}
                      {plan.soldTonnes != null ? ` · ${plan.soldTonnes} t sold` : ''}
                    </p>
                  )}
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => void removePlan(plan)}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-700"
                  >
                    Remove
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
