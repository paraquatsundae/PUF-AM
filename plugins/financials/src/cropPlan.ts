/**
 * A crop plan is one crop on one block for one season.
 * The hectares on a block must not add up to more than the block.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 2
 */

export type CropPlan = {
  id: string;
  season: string;
  blockId: string;
  crop: string;
  plantedHa: number;
  /** Blank means no harvest recorded. Zero is a recorded harvest. */
  harvestedHa?: number;
  /** Blank is not zero. */
  tonnes?: number;
  /** Tonnes actually sold. Blank is not zero, and unsold grain is not revenue. */
  soldTonnes?: number;
  /** Budget yield for this paddock plan. Blank is not zero. */
  yieldLow?: number;
  yieldMid?: number;
  yieldHigh?: number;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
};

/** Drop blank harvest fields so a save does not store them as zero. */
export function cropPlanDocument(plan: CropPlan): CropPlan {
  const doc: CropPlan = {
    id: plan.id,
    season: plan.season,
    blockId: plan.blockId,
    crop: plan.crop,
    plantedHa: plan.plantedHa,
    createdAt: plan.createdAt,
    createdBy: plan.createdBy,
  };
  if (plan.harvestedHa != null) doc.harvestedHa = plan.harvestedHa;
  if (plan.tonnes != null) doc.tonnes = plan.tonnes;
  if (plan.soldTonnes != null) doc.soldTonnes = plan.soldTonnes;
  if (plan.yieldLow != null) doc.yieldLow = plan.yieldLow;
  if (plan.yieldMid != null) doc.yieldMid = plan.yieldMid;
  if (plan.yieldHigh != null) doc.yieldHigh = plan.yieldHigh;
  if (plan.updatedAt) doc.updatedAt = plan.updatedAt;
  return doc;
}

function roundHa(n: number): number {
  return Math.round(n * 100) / 100;
}

export function plantedHaOnBlock(plans: CropPlan[], blockId: string, ignoreId?: string): number {
  const total = plans
    .filter((plan) => plan.blockId === blockId && plan.id !== ignoreId)
    .reduce((sum, plan) => sum + (Number(plan.plantedHa) || 0), 0);
  return roundHa(total);
}

/**
 * How many hectares the draft would sit over the block.
 * Null means the draft fits. A block with no area cannot take a plan.
 */
export function cropPlanHaOver(
  plans: CropPlan[],
  blockId: string,
  plantedHa: number,
  areaHa: number,
  ignoreId?: string
): number | null {
  const next = roundHa(plantedHaOnBlock(plans, blockId, ignoreId) + plantedHa);
  const area = roundHa(areaHa);
  if (!(area > 0)) return next;
  if (next > area) return roundHa(next - area);
  return null;
}
