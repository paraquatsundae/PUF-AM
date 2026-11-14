/**
 * Grower-facing bands and infection events for Ji daily infection risk.
 * Thresholds are workshop defaults (tunable later with WA scouting) — not % blight.
 */

import type { DailyData } from './blightModel';

export type RiskBand = 'quiet' | 'watch' | 'action';

/**
 * Bands sit on the S2→S3 flow — the fraction of host tissue newly infected in a day,
 * which is the "infection severity" Ji plots as grey bars in Figs. 5–8.
 *
 *   Watch  1% of tissue infected in a day
 *   Action 5% of tissue infected in a day
 *
 * Calibrated for frequency rather than picked off the scale: across 40 synthetic
 * Manjimup Sep–Dec seasons at k=1 these fire on ~19 and ~7.5 days respectively, and
 * 5–10 copper applications per season is the cadence Ji describes as standard
 * practice. Provisional until WA scouting data exists — and note Ji reports
 * specificity of 0.130, so expect false alarms at any threshold.
 *
 * These are dose-model dependent: they were an order of magnitude different before
 * the site cascade landed. Re-derive them if the model structure changes again.
 */

/** Below this: Quiet. At/above: Watch. */
export const JI_WATCH_THRESHOLD = 0.01;
/** At/above: Action. */
export const JI_ACTION_THRESHOLD = 0.05;

/** @deprecated prefer JI_ACTION_THRESHOLD — kept for existing imports */
export const JI_HIGH_RISK_THRESHOLD = JI_ACTION_THRESHOLD;

export const RISK_BAND_LABEL: Record<RiskBand, string> = {
  quiet: 'Quiet',
  watch: 'Watch',
  action: 'Action',
};

export function bandFromRisk(risk: number): RiskBand {
  if (risk >= JI_ACTION_THRESHOLD) return 'action';
  if (risk >= JI_WATCH_THRESHOLD) return 'watch';
  return 'quiet';
}

export function bandRank(band: RiskBand): number {
  if (band === 'action') return 2;
  if (band === 'watch') return 1;
  return 0;
}

export function worstBand(a: RiskBand, b: RiskBand): RiskBand {
  return bandRank(a) >= bandRank(b) ? a : b;
}

export type InfectionEvent = {
  startDate: string;
  endDate: string;
  startLabel: string;
  endLabel: string;
  peakDate: string;
  peakLabel: string;
  peakRisk: number;
  band: RiskBand;
  /** Sum of daily risk over the spell (relative event weight). */
  cumulativeRisk: number;
  dayCount: number;
  T: number;
  RH: number;
  R: number;
  WD: number;
};

/**
 * Contiguous spells where daily risk ≥ `threshold` (Watch, unless a caller
 * passes another scale — the legacy sandbox index is not the Ji 0–1 rate).
 * Peak day supplies weather drivers for the event card.
 */
export function detectInfectionEvents(
  series: DailyData[],
  threshold = JI_WATCH_THRESHOLD
): InfectionEvent[] {
  const sorted = [...series].sort((a, b) => a.timestamp - b.timestamp);
  const events: InfectionEvent[] = [];
  let i = 0;
  while (i < sorted.length) {
    if (sorted[i].threat < threshold) {
      i++;
      continue;
    }
    const start = i;
    while (i < sorted.length && sorted[i].threat >= threshold) i++;
    const spell = sorted.slice(start, i);
    let peak = spell[0];
    let cum = 0;
    for (const d of spell) {
      cum += d.threat;
      if (d.threat > peak.threat) peak = d;
    }
    events.push({
      startDate: spell[0].fullDate,
      endDate: spell[spell.length - 1].fullDate,
      startLabel: spell[0].dateStr,
      endLabel: spell[spell.length - 1].dateStr,
      peakDate: peak.fullDate,
      peakLabel: peak.dateStr,
      peakRisk: peak.threat,
      band: bandFromRisk(peak.threat),
      cumulativeRisk: cum,
      dayCount: spell.length,
      T: peak.T,
      RH: peak.RH,
      R: peak.R,
      WD: peak.WD,
    });
  }
  return events;
}

export type SevenDayOutlook = {
  /** Worst band in the next 7 days (including today if present). */
  outlookBand: RiskBand;
  actionDays: number;
  watchDays: number;
  quietDays: number;
  /** First Action day in window, if any. */
  nextAction: DailyData | null;
  /** First Watch-or-higher day if no Action. */
  nextWatch: DailyData | null;
  dayCount: number;
  /** Persistence of last known weather — not a NWP forecast. */
  isPersistence: true;
};

/** B1 — next 7 days outlook from forecast series (sorted ascending). */
export function summarizeNext7Days(forecastAscending: DailyData[]): SevenDayOutlook {
  const window = forecastAscending.slice(0, 7);
  let outlookBand: RiskBand = 'quiet';
  let actionDays = 0;
  let watchDays = 0;
  let quietDays = 0;
  let nextAction: DailyData | null = null;
  let nextWatch: DailyData | null = null;

  for (const d of window) {
    const b = bandFromRisk(d.threat);
    outlookBand = worstBand(outlookBand, b);
    if (b === 'action') {
      actionDays++;
      if (!nextAction) nextAction = d;
    } else if (b === 'watch') {
      watchDays++;
      if (!nextWatch) nextWatch = d;
    } else {
      quietDays++;
    }
  }

  return {
    outlookBand,
    actionDays,
    watchDays,
    quietDays,
    nextAction,
    nextWatch,
    dayCount: window.length,
    isPersistence: true,
  };
}

export function eventSeverityPhrase(band: RiskBand): string {
  if (band === 'action') return 'Strong primary infection pressure';
  if (band === 'watch') return 'Light primary infection pressure';
  return 'No infection event';
}

/**
 * Ji et al. 2025 incubation: symptoms appear ~15–21 days after infection.
 * The paper notes this delay is not (yet) temperature-dependent, so we model it
 * as a fixed calendar-day window.
 */
export const INCUBATION_MIN_DAYS = 15;
export const INCUBATION_MAX_DAYS = 21;

function addDaysISO(fullDate: string, days: number): string {
  const [y, m, d] = fullDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Expected symptom-onset pressure ("when to scout") from the daily infection-risk
 * series. Each day's infection risk is spread forward as a uniform lag over the
 * 15–21 day incubation window; the value on day t is the mean infection risk of
 * the days that would erupt into visible lesions around t.
 *
 * This is a symptom-timing overlay for historic review — it is NOT new infection
 * and NOT the cascade's S3→S4 flow (that lives on `eruptingThreat` / `diseaseSeverity`).
 *
 * Returns a map keyed by `fullDate`. Pass the full contiguous season series (not a
 * filtered slice) so the lag window can see infection days before the view start.
 */
export function computeSymptomOnsetSeries(
  series: DailyData[],
  minLag = INCUBATION_MIN_DAYS,
  maxLag = INCUBATION_MAX_DAYS
): Map<string, number> {
  const sorted = [...series].sort((a, b) => a.timestamp - b.timestamp);
  const risk = sorted.map((d) => d.threat);
  const windowSize = maxLag - minLag + 1;
  const out = new Map<string, number>();
  for (let t = 0; t < sorted.length; t++) {
    let sum = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      const src = t - lag;
      if (src >= 0) sum += risk[src];
    }
    out.set(sorted[t].fullDate, sum / windowSize);
  }
  return out;
}

export type SymptomWindow = {
  /** First day symptoms from this event could appear (event start + minLag). */
  startDate: string;
  /** Last day symptoms are expected (event end + maxLag). */
  endDate: string;
  /** Most-likely scouting day (peak infection + midpoint of incubation). */
  peakDate: string;
};

/** Calendar window in which an infection event's symptoms are expected to show. */
export function symptomWindowForEvent(
  event: Pick<InfectionEvent, 'startDate' | 'endDate' | 'peakDate'>,
  minLag = INCUBATION_MIN_DAYS,
  maxLag = INCUBATION_MAX_DAYS
): SymptomWindow {
  const mid = Math.round((minLag + maxLag) / 2);
  return {
    startDate: addDaysISO(event.startDate, minLag),
    endDate: addDaysISO(event.endDate, maxLag),
    peakDate: addDaysISO(event.peakDate, mid),
  };
}

/**
 * Floor for sandbox scout windows. The legacy index (0–1.5, red line at 1.0)
 * often crests well below the 0.8 Auto-Plan target, so a fixed 0.8 line never
 * opens a window. {@link sandboxScoutThreshold} uses the crest of the run
 * instead, and will not go below this floor.
 */
export const SANDBOX_SCOUT_THRESHOLD = 0.08;

/** Days at or above ~70% of this run's peak, and at least the floor. */
export function sandboxScoutThreshold(series: DailyData[]): number {
  let max = 0;
  for (const day of series) {
    if (day.threat > max) max = day.threat;
  }
  return Math.max(SANDBOX_SCOUT_THRESHOLD, max * 0.7);
}

/**
 * Crest of the days that can still open a window inside the chart.
 * A multi-year peak must not set the bar for the season on screen.
 */
export function sandboxScoutThresholdForView(
  series: DailyData[],
  viewStart: string,
  viewEnd: string
): number {
  const from = addDaysISO(viewStart, -INCUBATION_MAX_DAYS);
  const relevant = series.filter((day) => day.fullDate >= from && day.fullDate <= viewEnd);
  return sandboxScoutThreshold(relevant.length > 0 ? relevant : series);
}

/**
 * A diary or scenario spray within this many days before an infection spell,
 * or on the spell itself, counts as cover. Matches the status strip's
 * "protected" window (14 days since the last spray).
 */
export const SPRAY_COVER_DAYS = 14;

export type ScoutWindow = {
  /** First shaded day (clipped to the chart). */
  startDate: string;
  /** Last shaded day (clipped to the chart). */
  endDate: string;
  startTs: number;
  endTs: number;
  /** Worst infection band folded into this window. */
  band: RiskBand;
  eventCount: number;
  /**
   * A spray covered the infection that feeds this window.
   * The visit is then a check of whether that spray held.
   */
  checkSpray: boolean;
};

export type ScoutWindowOptions = {
  /** Infection-day threshold. Default {@link JI_WATCH_THRESHOLD}. */
  threshold?: number;
  minLag?: number;
  maxLag?: number;
  /** Inclusive YYYY-MM-DD. Windows that miss this span are dropped; the rest are clipped. */
  viewStart?: string;
  viewEnd?: string;
  /** Spray dates (diary or sandbox scenario). */
  sprayDates?: Iterable<string>;
};

function seriesDates(sorted: DailyData[]): string[] {
  return sorted.map((d) => d.fullDate);
}

function clipWindowDates(
  start: string,
  end: string,
  dates: string[],
  viewStart?: string,
  viewEnd?: string
): { start: string; end: string } | null {
  const lo = viewStart && viewStart > start ? viewStart : start;
  const hi = viewEnd && viewEnd < end ? viewEnd : end;
  if (lo > hi) return null;
  let first: string | null = null;
  let last: string | null = null;
  for (const date of dates) {
    if (date < lo) continue;
    if (date > hi) break;
    if (!first) first = date;
    last = date;
  }
  if (!first || !last) return null;
  return { start: first, end: last };
}

type OpenWindow = {
  startDate: string;
  endDate: string;
  band: RiskBand;
  eventCount: number;
  checkSpray: boolean;
};

/** Merge touching spells of one kind. Scout and check-spray stay separate so the shades can overlap. */
function mergeScoutRun(open: OpenWindow[]): OpenWindow[] {
  const sorted = [...open].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const merged: OpenWindow[] = [];
  for (const next of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && next.startDate <= addDaysISO(prev.endDate, 1)) {
      if (next.endDate > prev.endDate) prev.endDate = next.endDate;
      prev.band = worstBand(prev.band, next.band);
      prev.eventCount += next.eventCount;
    } else {
      merged.push({ ...next });
    }
  }
  return merged;
}

function mergeScoutWindows(open: OpenWindow[]): OpenWindow[] {
  return [
    ...mergeScoutRun(open.filter((window) => !window.checkSpray)),
    ...mergeScoutRun(open.filter((window) => window.checkSpray)),
  ].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

function sprayCoveredEvent(event: InfectionEvent, sprayDates: string[]): boolean {
  if (sprayDates.length === 0) return false;
  const coverFrom = addDaysISO(event.startDate, -SPRAY_COVER_DAYS);
  return sprayDates.some((date) => date >= coverFrom && date <= event.endDate);
}

/**
 * Shaded calendar spans in which symptoms from an earlier infection spell
 * should be visible (Ji 15–21 day incubation). Touching spells of the same kind
 * merge. A sprayed spell stays a check-spray window even when it overlaps an
 * uncovered one, so the two shades can be drawn together.
 *
 * Pass the full series, not the sliced chart: a spell just before the view
 * still opens a window inside it. `viewStart` / `viewEnd` clip the shading
 * to the days the chart actually draws.
 *
 * On the legacy sandbox index, pass `threshold: sandboxScoutThreshold(series)`.
 * That index is not Ji's daily infection rate.
 */
export function scoutWindowsFromSeries(
  series: DailyData[],
  options: ScoutWindowOptions = {}
): ScoutWindow[] {
  const sorted = [...series].sort((a, b) => a.fullDate.localeCompare(b.fullDate));
  if (sorted.length === 0) return [];

  const threshold = options.threshold ?? JI_WATCH_THRESHOLD;
  const sprays = options.sprayDates ? [...options.sprayDates] : [];
  const events = detectInfectionEvents(sorted, threshold);
  const open: OpenWindow[] = events.map((event) => {
    const span = symptomWindowForEvent(event, options.minLag, options.maxLag);
    return {
      startDate: span.startDate,
      endDate: span.endDate,
      band: event.band,
      eventCount: 1,
      checkSpray: sprayCoveredEvent(event, sprays),
    };
  });
  const merged = mergeScoutWindows(open);

  const dates = seriesDates(sorted);
  const ts = new Map(sorted.map((d) => [d.fullDate, d.timestamp]));
  const out: ScoutWindow[] = [];
  for (const window of merged) {
    const clipped = clipWindowDates(
      window.startDate,
      window.endDate,
      dates,
      options.viewStart,
      options.viewEnd
    );
    if (!clipped) continue;
    const startTs = ts.get(clipped.start);
    const endTs = ts.get(clipped.end);
    if (startTs == null || endTs == null) continue;
    let drawnEnd = endTs;
    if (drawnEnd <= startTs) {
      const idx = dates.indexOf(clipped.end);
      const nextTs = idx >= 0 ? ts.get(dates[idx + 1] ?? '') : undefined;
      drawnEnd = nextTs != null ? nextTs - 1 : startTs + 18 * 60 * 60 * 1000;
    }
    out.push({
      startDate: clipped.start,
      endDate: clipped.end,
      startTs,
      endTs: drawnEnd,
      band: window.band,
      eventCount: window.eventCount,
      checkSpray: window.checkSpray,
    });
  }
  return out;
}

export function scoutWindowLabel(window: ScoutWindow): string {
  return window.checkSpray ? 'Check' : 'Scout';
}

/** Tooltip line for a day that falls inside a scout window. */
export function scoutNoteForDate(fullDate: string, windows: ScoutWindow[]): string | null {
  let scout = false;
  let check = false;
  for (const window of windows) {
    if (fullDate < window.startDate || fullDate > window.endDate) continue;
    if (window.checkSpray) check = true;
    else scout = true;
  }
  if (check && scout) {
    return 'Scout window and a spray check overlap here — walk the trees and see if the spray held.';
  }
  if (check) return 'Symptom window — walk the trees and check whether the spray held.';
  if (scout) return 'Symptom window — scout for lesions from an earlier infection.';
  return null;
}
