/**
 * Tree-stage presentation for the Ji blight charts.
 *
 * Ji et al. 2025 does not model host growth. These weights are the existing
 * workshop susceptibilities (dormant 0.1 … bloom 2.0), hung off the farm bud-burst
 * date instead of a fixed month. Neighbouring stages share a 10-day ramp so a
 * change is a blend, not a calendar step. The Ji cascade itself is not rerun —
 * the factor scales the chart output.
 */
import type { BudbreakDay } from '../../../shared/weather/jiBlightModel';
import { growthStageLabel, type GrowthStage } from './blightModel';

export const STAGE_BLEND_DAYS = 10;

/** Day lengths follow the old month table (Sep-length bud break, Oct-length bloom, …). */
export const TREE_CYCLE = [
  { stage: 'bud_break' as const, days: 30, susceptibility: 1.5 },
  { stage: 'bloom' as const, days: 31, susceptibility: 2.0 },
  { stage: 'post_bloom' as const, days: 92, susceptibility: 1.0 },
  { stage: 'shell_hardening' as const, days: 89, susceptibility: 0.3 },
  { stage: 'dormant' as const, days: 123, susceptibility: 0.1 },
];

export const TREE_CYCLE_DAYS = TREE_CYCLE.reduce((sum, row) => sum + row.days, 0);

const STAGE_HEX: Record<GrowthStage, string> = {
  dormant: '#cbd5e1',
  bud_break: '#a3e635',
  bloom: '#34d399',
  post_bloom: '#60a5fa',
  shell_hardening: '#fbbf24',
};

export function stageColor(stage: GrowthStage): string {
  return STAGE_HEX[stage];
}

type Span = { stage: GrowthStage; start: number; end: number; susceptibility: number };

function spans(): Span[] {
  let cursor = 0;
  return TREE_CYCLE.map((row) => {
    const start = cursor;
    cursor += row.days;
    return { stage: row.stage, start, end: cursor, susceptibility: row.susceptibility };
  });
}

function smoothstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export type TreeStageReading = {
  dayInCycle: number;
  /** Stage whose nominal window contains this day. Transition days still belong here once. */
  owner: GrowthStage;
  weights: Record<GrowthStage, number>;
  susceptibility: number;
  label: string;
  blending: boolean;
};

const EMPTY_WEIGHTS = (): Record<GrowthStage, number> => ({
  dormant: 0,
  bud_break: 0,
  bloom: 0,
  post_bloom: 0,
  shell_hardening: 0,
});

/** Stage blend for a day count since bud burst (0 = bud-burst morning). */
export function treeStageAtDay(dayInCycle: number): TreeStageReading {
  const rows = spans();
  const day = Math.min(TREE_CYCLE_DAYS - 1, Math.max(0, Math.floor(dayInCycle)));
  const owner = rows.find((row) => day >= row.start && day < row.end) ?? rows[rows.length - 1];
  const index = rows.indexOf(owner);
  const prev = rows[(index - 1 + rows.length) % rows.length];
  const next = rows[(index + 1) % rows.length];
  const distToStart = day - owner.start;
  const distToEnd = owner.end - day;

  let own = 1;
  let prevW = 0;
  let nextW = 0;
  if (distToStart < STAGE_BLEND_DAYS) {
    const arrived = 0.5 + 0.5 * smoothstep(distToStart / STAGE_BLEND_DAYS);
    own = arrived;
    prevW = 1 - arrived;
  }
  if (distToEnd < STAGE_BLEND_DAYS) {
    const staying = 0.5 + 0.5 * smoothstep(distToEnd / STAGE_BLEND_DAYS);
    nextW = 1 - staying;
    own = Math.min(own, staying);
  }
  const sum = own + prevW + nextW || 1;
  const weights = EMPTY_WEIGHTS();
  weights[owner.stage] += own / sum;
  weights[prev.stage] += prevW / sum;
  weights[next.stage] += nextW / sum;

  const susceptibility = rows.reduce((acc, row) => acc + weights[row.stage] * row.susceptibility, 0);
  const blending = prevW / sum >= 0.05 || nextW / sum >= 0.05;
  let label = growthStageLabel(owner.stage);
  if (prevW / sum >= 0.05) {
    label = `${growthStageLabel(prev.stage)} blending into ${growthStageLabel(owner.stage)}`;
  } else if (nextW / sum >= 0.05) {
    label = `${growthStageLabel(owner.stage)} blending into ${growthStageLabel(next.stage)}`;
  }

  return { dayInCycle: day, owner: owner.stage, weights, susceptibility, label, blending };
}

function calendarDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Days after the most recent bud burst. The day before the next one stays in late dormant. */
export function daysSinceBudburst(date: Date, budbreak: BudbreakDay): number {
  const year = date.getFullYear();
  const thisBurst = new Date(year, budbreak.month, budbreak.day);
  const start = calendarDay(date) >= calendarDay(thisBurst) ? thisBurst : new Date(year - 1, budbreak.month, budbreak.day);
  const days = Math.round((calendarDay(date) - calendarDay(start)) / 86400000);
  if (days <= 0) return 0;
  if (days >= TREE_CYCLE_DAYS) return TREE_CYCLE_DAYS - 1;
  return days;
}

export function treeStageForDate(date: Date, budbreak: BudbreakDay): TreeStageReading {
  return treeStageAtDay(daysSinceBudburst(date, budbreak));
}

export function autoStageFactor(date: Date, budbreak: BudbreakDay): number {
  return treeStageForDate(date, budbreak).susceptibility;
}

function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Same host factor the Forecast and Historical charts use.
 * Auto follows bud burst (with the 10-day blend). A set stage pins that factor from `fromDate`.
 */
export function hostStageFactor(
  date: Date,
  budbreak: BudbreakDay,
  pin?: { stage: GrowthStage; fromDate: string } | null,
): number {
  if (pin && localDateKey(date) >= pin.fromDate) return pureStage(pin.stage).susceptibility;
  return autoStageFactor(date, budbreak);
}

export function pureStage(stage: GrowthStage, label?: string): TreeStageReading {
  const weights = EMPTY_WEIGHTS();
  weights[stage] = 1;
  const susceptibility = TREE_CYCLE.find((row) => row.stage === stage)?.susceptibility ?? 1;
  return {
    dayInCycle: 0,
    owner: stage,
    weights,
    susceptibility,
    label: label ?? growthStageLabel(stage),
    blending: false,
  };
}

export function dateFromFullDate(fullDate: string): Date {
  const [year, month, day] = fullDate.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

/**
 * Infected tissue sitting between latent sites (S3) and symptoms (S4).
 * Empty pools are not "between" — there is nothing erupting.
 */
export function siteSpan(latent: number, severity: number): {
  eruptedShare: number | null;
  betweenS3AndS4: boolean;
  note: string | null;
} {
  const s3 = Math.max(0, latent);
  const s4 = Math.max(0, severity);
  const pool = s3 + s4;
  if (pool < 0.005) return { eruptedShare: null, betweenS3AndS4: false, note: null };
  const eruptedShare = s4 / pool;
  const betweenS3AndS4 = eruptedShare > 0.2 && eruptedShare < 0.8;
  const note = betweenS3AndS4
    ? `Infected tissue is between latent (S3) and symptoms (S4) — ${Math.round(eruptedShare * 100)}% has erupted.`
    : null;
  return { eruptedShare, betweenS3AndS4, note };
}

export type TreeStageFields = {
  stageLabel: string;
  stageSusceptibility: number;
  stageBlending: boolean;
  stageThreat: number;
  eruptedShare: number | null;
  betweenS3AndS4: boolean;
  siteNote: string | null;
};

export function annotateTreeStage(
  day: { fullDate: string; threat: number; latentThreat: number; diseaseSeverity?: number },
  budbreak: BudbreakDay,
  pin?: { stage: GrowthStage; fromDate: string } | null,
): TreeStageFields {
  const reading =
    pin && day.fullDate >= pin.fromDate
      ? pureStage(pin.stage, `Scouted ${growthStageLabel(pin.stage)}`)
      : treeStageForDate(dateFromFullDate(day.fullDate), budbreak);
  const sites = siteSpan(day.latentThreat, day.diseaseSeverity ?? 0);
  const showSites = reading.blending && sites.betweenS3AndS4;
  return {
    stageLabel: reading.label,
    stageSusceptibility: reading.susceptibility,
    stageBlending: reading.blending,
    stageThreat: day.threat * reading.susceptibility,
    eruptedShare: sites.eruptedShare,
    betweenS3AndS4: showSites,
    siteNote: showSites ? sites.note : null,
  };
}

export type StageTally = {
  stage: GrowthStage;
  name: string;
  weight: number;
  rawSum: number;
  stageSum: number;
  sprays: number;
  highRiskDays: number;
};

/**
 * Averages are split by blend weight, so a transition day counts on both stages.
 * Sprays and high-risk days stay on the stage that owns the day, so they are not counted twice.
 */
export function tallyStages(
  days: { fullDate: string; threat: number; stageThreat: number }[],
  sprays: Set<string>,
  highRiskAt: number,
  riskView: 'raw' | 'tree',
  budbreak: BudbreakDay,
  pin?: { stage: GrowthStage; fromDate: string } | null,
): StageTally[] {
  const acc = new Map<GrowthStage, StageTally>();
  for (const row of TREE_CYCLE) {
    acc.set(row.stage, {
      stage: row.stage,
      name: growthStageLabel(row.stage),
      weight: 0,
      rawSum: 0,
      stageSum: 0,
      sprays: 0,
      highRiskDays: 0,
    });
  }
  for (const day of days) {
    const reading =
      pin && day.fullDate >= pin.fromDate
        ? pureStage(pin.stage)
        : treeStageForDate(dateFromFullDate(day.fullDate), budbreak);
    const viewed = riskView === 'tree' ? day.stageThreat : day.threat;
    for (const row of TREE_CYCLE) {
      const weight = reading.weights[row.stage];
      if (weight <= 0) continue;
      const tally = acc.get(row.stage)!;
      tally.weight += weight;
      tally.rawSum += weight * day.threat;
      tally.stageSum += weight * day.stageThreat;
    }
    const owner = acc.get(reading.owner)!;
    if (sprays.has(day.fullDate)) owner.sprays += 1;
    if (viewed > highRiskAt) owner.highRiskDays += 1;
  }
  return TREE_CYCLE.map((row) => acc.get(row.stage)!);
}
