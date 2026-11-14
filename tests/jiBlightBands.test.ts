import { describe, it, expect } from 'vitest';
import type { DailyData } from '../plugins/walnut_blight/src/blightModel';
import {
  bandFromRisk,
  detectInfectionEvents,
  summarizeNext7Days,
  computeSymptomOnsetSeries,
  symptomWindowForEvent,
  scoutWindowsFromSeries,
  sandboxScoutThreshold,
  sandboxScoutThresholdForView,
  scoutNoteForDate,
  scoutWindowLabel,
  INCUBATION_MIN_DAYS,
  INCUBATION_MAX_DAYS,
  JI_WATCH_THRESHOLD,
  JI_ACTION_THRESHOLD,
} from '../plugins/walnut_blight/src/jiBlightBands';

function day(fullDate: string, threat: number, extras: Partial<DailyData> = {}): DailyData {
  const [y, m, d] = fullDate.split('-').map(Number);
  const ts = new Date(y, m - 1, d).getTime();
  return {
    dateStr: fullDate,
    fullDate,
    timestamp: ts,
    year: y,
    month: m - 1,
    threat,
    latentThreat: 0,
    eruptingThreat: 0,
    daysToEruption: null,
    chem: 0,
    bio: 0,
    isSprayDay: false,
    T: 18,
    RH: 90,
    R: 5,
    WD: 12,
    ...extras,
  };
}

/**
 * Representative risk for each band, derived from the thresholds so that
 * re-tuning the bands does not require rewriting the grouping tests below.
 */
const QUIET = JI_WATCH_THRESHOLD / 2;
const WATCH = (JI_WATCH_THRESHOLD + JI_ACTION_THRESHOLD) / 2;
const ACTION = JI_ACTION_THRESHOLD * 1.5;

describe('bandFromRisk', () => {
  it('maps Quiet / Watch / Action', () => {
    expect(bandFromRisk(0)).toBe('quiet');
    expect(bandFromRisk(JI_WATCH_THRESHOLD)).toBe('watch');
    expect(bandFromRisk(JI_ACTION_THRESHOLD)).toBe('action');
  });

  it('bands are ordered and sit on Ji\u2019s 0\u20131 rate scale', () => {
    expect(JI_WATCH_THRESHOLD).toBeGreaterThan(0);
    expect(JI_ACTION_THRESHOLD).toBeGreaterThan(JI_WATCH_THRESHOLD);
    expect(JI_ACTION_THRESHOLD).toBeLessThan(1);
    expect(bandFromRisk(QUIET)).toBe('quiet');
    expect(bandFromRisk(WATCH)).toBe('watch');
    expect(bandFromRisk(ACTION)).toBe('action');
  });
});

describe('detectInfectionEvents', () => {
  it('groups contiguous Watch+ days and picks peak drivers', () => {
    const series = [
      day('2025-10-01', 0),
      day('2025-10-02', WATCH, { T: 16, R: 2, WD: 8 }),
      day('2025-10-03', ACTION, { T: 17, R: 12, WD: 14 }),
      day('2025-10-04', WATCH),
      day('2025-10-05', 0),
      day('2025-10-08', ACTION, { T: 19, R: 8, WD: 11 }),
    ];
    const events = detectInfectionEvents(series);
    expect(events).toHaveLength(2);
    expect(events[0].dayCount).toBe(3);
    expect(events[0].band).toBe('action');
    expect(events[0].peakDate).toBe('2025-10-03');
    expect(events[0].R).toBe(12);
    expect(events[1].peakDate).toBe('2025-10-08');
  });
});

describe('computeSymptomOnsetSeries', () => {
  it('lags a single infection spike into the 15–21 day window', () => {
    // One unit of infection risk on 2025-10-01, dry otherwise.
    const series: DailyData[] = [];
    for (let i = 0; i < 40; i++) {
      const d = String(i + 1).padStart(2, '0');
      series.push(day(`2025-10-${d}`, i === 0 ? 0.7 : 0));
    }
    const onset = computeSymptomOnsetSeries(series);

    // Before the incubation window opens: nothing.
    expect(onset.get('2025-10-15')).toBe(0); // 14 days after → still latent
    // Inside the window (15–21 days after 10-01 → 10-16 .. 10-22): spread value.
    const perDay = 0.7 / (INCUBATION_MAX_DAYS - INCUBATION_MIN_DAYS + 1);
    expect(onset.get('2025-10-16')).toBeCloseTo(perDay, 10); // exactly 15 days later
    expect(onset.get('2025-10-22')).toBeCloseTo(perDay, 10); // exactly 21 days later
    // After the window closes: back to zero.
    expect(onset.get('2025-10-23')).toBe(0);
  });

  it('conserves total infection mass across the lag', () => {
    const series: DailyData[] = [];
    for (let i = 0; i < 60; i++) {
      const d = new Date(2025, 9, 1 + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      series.push(day(iso, i < 5 ? 0.2 : 0));
    }
    const onset = computeSymptomOnsetSeries(series);
    const totalIn = series.reduce((s, d) => s + d.threat, 0);
    const totalOut = [...onset.values()].reduce((s, v) => s + v, 0);
    // Uniform spread conserves mass except for events whose window runs past the series end.
    expect(totalOut).toBeCloseTo(totalIn, 6);
  });
});

describe('symptomWindowForEvent', () => {
  it('offsets the event by the incubation window', () => {
    const w = symptomWindowForEvent({
      startDate: '2025-10-01',
      endDate: '2025-10-03',
      peakDate: '2025-10-02',
    });
    expect(w.startDate).toBe('2025-10-16'); // +15
    expect(w.endDate).toBe('2025-10-24'); // +21
    expect(w.peakDate).toBe('2025-10-20'); // +18 (midpoint)
  });
});

function span(startIso: string, count: number, threatOn: Record<string, number> = {}): DailyData[] {
  const [y, m, d] = startIso.split('-').map(Number);
  const out: DailyData[] = [];
  for (let i = 0; i < count; i++) {
    const dt = new Date(y, m - 1, d + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    out.push(day(iso, threatOn[iso] ?? 0));
  }
  return out;
}

describe('scoutWindowsFromSeries', () => {
  it('shades the 15–21 day symptom window after an infection spell', () => {
    const series = span('2025-10-01', 40, { '2025-10-01': ACTION });
    const windows = scoutWindowsFromSeries(series);
    expect(windows).toHaveLength(1);
    expect(windows[0].startDate).toBe('2025-10-16');
    expect(windows[0].endDate).toBe('2025-10-22');
    expect(windows[0].band).toBe('action');
    expect(windows[0].checkSpray).toBe(false);
    expect(windows[0].startTs).toBe(series.find((d) => d.fullDate === '2025-10-16')?.timestamp);
    expect(scoutWindowLabel(windows[0])).toBe('Scout');
    expect(scoutNoteForDate('2025-10-16', windows)).toMatch(/scout for lesions/i);
    expect(scoutNoteForDate('2025-10-15', windows)).toBeNull();
  });

  it('merges overlapping spells and keeps the worse band', () => {
    const series = span('2025-10-01', 45, {
      '2025-10-01': WATCH,
      '2025-10-02': WATCH,
      '2025-10-08': ACTION,
    });
    const windows = scoutWindowsFromSeries(series);
    expect(windows).toHaveLength(1);
    expect(windows[0].startDate).toBe('2025-10-16');
    expect(windows[0].endDate).toBe('2025-10-29');
    expect(windows[0].band).toBe('action');
    expect(windows[0].eventCount).toBe(2);
  });

  it('marks a window Check spray when a spray covered the infection', () => {
    const series = span('2025-10-01', 40, { '2025-10-03': ACTION });
    const covered = scoutWindowsFromSeries(series, { sprayDates: ['2025-09-25'] });
    expect(covered[0].checkSpray).toBe(true);
    expect(scoutWindowLabel(covered[0])).toBe('Check');
    expect(scoutNoteForDate('2025-10-18', covered)).toMatch(/spray held/i);

    const tooEarly = scoutWindowsFromSeries(series, { sprayDates: ['2025-09-01'] });
    expect(tooEarly[0].checkSpray).toBe(false);

    const duringSpell = scoutWindowsFromSeries(series, { sprayDates: ['2025-10-03'] });
    expect(duringSpell[0].checkSpray).toBe(true);
  });

  it('keeps a sprayed spell separate when its window overlaps an uncovered one', () => {
    const series = span('2025-10-01', 50, {
      '2025-10-10': ACTION,
      '2025-10-16': ACTION,
    });
    const windows = scoutWindowsFromSeries(series, { sprayDates: ['2025-09-27'] });
    const covered = windows.filter((w) => w.checkSpray);
    const open = windows.filter((w) => !w.checkSpray);
    expect(covered).toHaveLength(1);
    expect(open).toHaveLength(1);
    expect(covered[0].startDate).toBe('2025-10-25');
    expect(covered[0].endDate).toBe('2025-10-31');
    expect(open[0].startDate).toBe('2025-10-31');
    expect(open[0].endDate).toBe('2025-11-06');
    expect(scoutNoteForDate('2025-10-31', windows)).toMatch(/overlap/i);
  });

  it('clips windows to the chart and drops ones that miss it', () => {
    const series = span('2025-10-01', 40, { '2025-10-01': ACTION });
    const clipped = scoutWindowsFromSeries(series, {
      viewStart: '2025-10-20',
      viewEnd: '2025-10-28',
    });
    expect(clipped).toHaveLength(1);
    expect(clipped[0].startDate).toBe('2025-10-20');
    expect(clipped[0].endDate).toBe('2025-10-22');

    const missed = scoutWindowsFromSeries(series, {
      viewStart: '2025-11-01',
      viewEnd: '2025-11-10',
    });
    expect(missed).toHaveLength(0);

    const oneDay = scoutWindowsFromSeries(series, {
      viewStart: '2025-10-18',
      viewEnd: '2025-10-18',
    });
    expect(oneDay[0].startDate).toBe('2025-10-18');
    expect(oneDay[0].endDate).toBe('2025-10-18');
    expect(oneDay[0].endTs).toBeGreaterThan(oneDay[0].startTs);
  });

  it('opens sandbox windows on the crest of the unsprayed index', () => {
    const series = span('2025-10-01', 40, { '2025-10-02': 0.1, '2025-10-04': 0.2 });
    expect(sandboxScoutThreshold(series)).toBeCloseTo(0.14);
    const sandbox = scoutWindowsFromSeries(series, { threshold: sandboxScoutThreshold(series) });
    expect(sandbox).toHaveLength(1);
    expect(sandbox[0].startDate).toBe('2025-10-19');
    // Both days clear the Ji watch line, so their symptom windows merge.
    const ji = scoutWindowsFromSeries(series);
    expect(ji).toHaveLength(1);
    expect(ji[0].startDate).toBe('2025-10-17');
    expect(ji[0].eventCount).toBe(2);
  });

  it('does not let an older sandbox peak hide the season on screen', () => {
    const series = span('2024-10-01', 40, { '2024-10-04': 1 });
    series.push(...span('2025-10-01', 40, { '2025-10-04': 0.2 }));
    const threshold = sandboxScoutThresholdForView(series, '2025-10-01', '2025-11-09');
    expect(threshold).toBeCloseTo(0.14);
    const windows = scoutWindowsFromSeries(series, {
      threshold,
      viewStart: '2025-10-01',
      viewEnd: '2025-11-09',
    });
    expect(windows).toHaveLength(1);
    expect(windows[0].startDate).toBe('2025-10-19');
  });
});

describe('summarizeNext7Days', () => {
  it('counts bands and finds next Action day', () => {
    const days = [
      day('2026-07-18', QUIET),
      day('2026-07-19', WATCH),
      day('2026-07-20', ACTION),
      day('2026-07-21', 0),
    ];
    const o = summarizeNext7Days(days);
    expect(o.outlookBand).toBe('action');
    expect(o.actionDays).toBe(1);
    expect(o.watchDays).toBe(1);
    expect(o.nextAction?.fullDate).toBe('2026-07-20');
    expect(o.isPersistence).toBe(true);
  });
});
