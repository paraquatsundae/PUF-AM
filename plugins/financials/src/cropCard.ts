/**
 * One card per crop name for the season.
 * Block expenses and overhead are split by planted hectares, so two crops
 * on one block do not each take the whole cost.
 * Yield uses harvested hectares when that plan recorded them, otherwise planted.
 * Cost per tonne is blank unless production is above zero.
 * Average price is revenue ÷ sold tonnes. Unsold tonnes are not priced.
 * Their cost stays out of the margin until sold tonnes are entered.
 * There is no budget price for unsold grain.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 2
 */
import type { CropPlan } from './cropPlan';

export type BlockSpend = {
  blockId: string;
  inputs: number;
  revenue: number;
  overhead: number;
};

export type CropCard = {
  crop: string;
  plantedHa: number;
  harvestedHa: number | null;
  cost: number;
  revenue: number;
  costPerHa: number | null;
  /** Blank when tonnes are recorded and sold tonnes are still blank. */
  marginPerHa: number | null;
  /** Tonnes of production not marked sold. Null when no tonnes are recorded. */
  unsoldTonnes: number | null;
  /** Cost of those tonnes. Left out of the margin. */
  unsoldCost: number | null;
  tonnes: number | null;
  yieldPerHa: number | null;
  /** Which hectares the yield divided by. Null when there are no tonnes. */
  yieldOn: 'planted' | 'harvested' | 'mixed' | null;
  costPerTonne: number | null;
  soldTonnes: number | null;
  averagePrice: number | null;
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function saleMargin(
  cost: number,
  revenue: number,
  tonnes: number | null,
  sold: number | null,
  plantedHa: number
): { marginPerHa: number | null; unsoldTonnes: number | null; unsoldCost: number | null } {
  if (tonnes == null || !(tonnes > 0)) {
    const margin = round2(revenue - cost);
    return {
      marginPerHa: plantedHa > 0 ? round2(margin / plantedHa) : null,
      unsoldTonnes: tonnes == null ? null : 0,
      unsoldCost: tonnes == null ? null : 0,
    };
  }
  if (sold == null) {
    return { marginPerHa: null, unsoldTonnes: tonnes, unsoldCost: cost };
  }
  const soldOfCrop = Math.min(sold, tonnes);
  const soldCost = round2(cost * (soldOfCrop / tonnes));
  const margin = round2(revenue - soldCost);
  return {
    marginPerHa: plantedHa > 0 ? round2(margin / plantedHa) : null,
    unsoldTonnes: round2(tonnes - soldOfCrop),
    unsoldCost: round2(cost - soldCost),
  };
}

function recorded(value: number | undefined): number | null {
  const n = Number(value);
  return value != null && Number.isFinite(n) && n >= 0 ? n : null;
}

export function cropCards(plans: CropPlan[], spend: BlockSpend[]): CropCard[] {
  const spendByBlock = new Map(spend.map((row) => [row.blockId, row]));
  const plantedByBlock = new Map<string, number>();
  for (const plan of plans) {
    const ha = Number(plan.plantedHa) || 0;
    if (!(ha > 0)) continue;
    plantedByBlock.set(plan.blockId, (plantedByBlock.get(plan.blockId) || 0) + ha);
  }

  const groups = new Map<string, CropPlan[]>();
  for (const plan of plans) {
    const name = plan.crop.trim();
    if (!name || !((Number(plan.plantedHa) || 0) > 0)) continue;
    const rows = groups.get(name) ?? [];
    rows.push(plan);
    groups.set(name, rows);
  }

  const cards: CropCard[] = [];
  for (const [crop, rows] of groups) {
    let plantedHa = 0;
    let harvestedHa = 0;
    let harvestedPlans = 0;
    let cost = 0;
    let revenue = 0;
    let tonnes = 0;
    let tonnePlans = 0;
    let yieldHa = 0;
    let yieldHarvested = 0;
    let yieldPlanted = 0;
    let soldTonnes = 0;
    let soldPlans = 0;

    for (const plan of rows) {
      const ha = Number(plan.plantedHa) || 0;
      plantedHa += ha;
      const blockHa = plantedByBlock.get(plan.blockId) || 0;
      const block = spendByBlock.get(plan.blockId);
      const share = block && blockHa > 0 ? ha / blockHa : 0;
      if (block) {
        cost += share * ((Number(block.inputs) || 0) + (Number(block.overhead) || 0));
        revenue += share * (Number(block.revenue) || 0);
      }
      const harvested = recorded(plan.harvestedHa);
      if (harvested != null) {
        harvestedHa += harvested;
        harvestedPlans += 1;
      }
      const produced = recorded(plan.tonnes);
      if (produced != null) {
        tonnes += produced;
        tonnePlans += 1;
        if (harvested != null) {
          yieldHa += harvested;
          yieldHarvested += 1;
        } else {
          yieldHa += ha;
          yieldPlanted += 1;
        }
      }
      const sold = recorded(plan.soldTonnes);
      if (sold != null) {
        soldTonnes += sold;
        soldPlans += 1;
      }
    }

    plantedHa = round2(plantedHa);
    cost = round2(cost);
    revenue = round2(revenue);
    const tonnesValue = tonnePlans > 0 ? round2(tonnes) : null;
    const soldValue = soldPlans > 0 ? round2(soldTonnes) : null;
    const margin = saleMargin(cost, revenue, tonnesValue, soldValue, plantedHa);
    const yieldOn =
      tonnesValue == null
        ? null
        : yieldHarvested > 0 && yieldPlanted > 0
          ? 'mixed'
          : yieldHarvested > 0
            ? 'harvested'
            : 'planted';
    cards.push({
      crop,
      plantedHa,
      harvestedHa: harvestedPlans > 0 ? round2(harvestedHa) : null,
      cost,
      revenue,
      costPerHa: plantedHa > 0 ? round2(cost / plantedHa) : null,
      marginPerHa: margin.marginPerHa,
      unsoldTonnes: margin.unsoldTonnes,
      unsoldCost: margin.unsoldCost,
      tonnes: tonnesValue,
      yieldPerHa: tonnesValue != null && yieldHa > 0 ? round2(tonnesValue / yieldHa) : null,
      yieldOn,
      costPerTonne: tonnesValue != null && tonnesValue > 0 ? round2(cost / tonnesValue) : null,
      soldTonnes: soldValue,
      averagePrice: soldValue != null && soldValue > 0 ? round2(revenue / soldValue) : null,
    });
  }

  return cards.sort((a, b) => a.crop.localeCompare(b.crop));
}
