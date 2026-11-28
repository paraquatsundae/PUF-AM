import { describe, expect, it } from 'vitest';
import { DEFAULT_SH_BUDBREAK } from '../../../shared/weather/jiBlightModel';
import {
  annotateTreeStage,
  daysSinceBudburst,
  hostStageFactor,
  siteSpan,
  STAGE_BLEND_DAYS,
  tallyStages,
  TREE_CYCLE_DAYS,
  treeStageAtDay,
  treeStageForDate,
} from './treePhenology';

describe('tree stage cycle', () => {
  it('covers a full year from bud burst', () => {
    expect(TREE_CYCLE_DAYS).toBe(365);
  });

  it('uses the bud-burst blend until a set stage takes over', () => {
    const budburst = new Date(2026, 9, 1);
    const later = new Date(2026, 9, 20);
    const pin = { stage: 'dormant' as const, fromDate: '2026-10-10' };
    expect(hostStageFactor(budburst, DEFAULT_SH_BUDBREAK, pin)).not.toBe(0.1);
    expect(hostStageFactor(later, DEFAULT_SH_BUDBREAK, pin)).toBe(0.1);
    expect(hostStageFactor(later, DEFAULT_SH_BUDBREAK, null)).not.toBe(0.1);
  });

  it('is half dormant and half bud break on bud-burst morning', () => {
    const reading = treeStageAtDay(0);
    expect(reading.owner).toBe('bud_break');
    expect(reading.blending).toBe(true);
    expect(reading.weights.bud_break).toBeCloseTo(0.5, 5);
    expect(reading.weights.dormant).toBeCloseTo(0.5, 5);
    expect(reading.susceptibility).toBeCloseTo(0.8, 5);
    expect(reading.label).toBe('Dormant blending into Bud break');
  });

  it('is pure bud break once the ramp has finished', () => {
    const reading = treeStageAtDay(STAGE_BLEND_DAYS);
    expect(reading.blending).toBe(false);
    expect(reading.weights.bud_break).toBeCloseTo(1, 5);
    expect(reading.susceptibility).toBeCloseTo(1.5, 5);
  });

  it('blends bud break into bloom across the boundary', () => {
    const onBoundary = treeStageAtDay(30);
    expect(onBoundary.owner).toBe('bloom');
    expect(onBoundary.weights.bud_break).toBeCloseTo(0.5, 5);
    expect(onBoundary.weights.bloom).toBeCloseTo(0.5, 5);
    expect(onBoundary.susceptibility).toBeCloseTo(1.75, 5);
    expect(onBoundary.label).toBe('Bud break blending into Bloom');

    const inside = treeStageAtDay(30 + STAGE_BLEND_DAYS);
    expect(inside.blending).toBe(false);
    expect(inside.susceptibility).toBeCloseTo(2, 5);
  });

  it('anchors the cycle to the farm bud-burst date', () => {
    const budbreak = { month: 9, day: 1 };
    expect(daysSinceBudburst(new Date(2026, 9, 1), budbreak)).toBe(0);
    expect(treeStageForDate(new Date(2026, 9, 11), budbreak).label).toBe('Bud break');
    const dayBefore = treeStageForDate(new Date(2026, 8, 26), budbreak);
    expect(dayBefore.blending).toBe(true);
    expect(dayBefore.label).toContain('Bud break');
  });

  it('uses the default 1 October bud burst', () => {
    expect(DEFAULT_SH_BUDBREAK).toEqual({ month: 9, day: 1 });
    expect(treeStageForDate(new Date(2026, 9, 1), DEFAULT_SH_BUDBREAK).owner).toBe('bud_break');
  });
});

describe('S3 to S4 presentation', () => {
  it('flags tissue that is part way from latent to symptoms', () => {
    const mid = siteSpan(0.04, 0.04);
    expect(mid.betweenS3AndS4).toBe(true);
    expect(mid.note).toContain('50%');
    expect(siteSpan(0, 0.2).betweenS3AndS4).toBe(false);
    expect(siteSpan(0.001, 0.001).betweenS3AndS4).toBe(false);
  });

  it('scales the output and only mentions S3–S4 while a stage is blending', () => {
    const blended = annotateTreeStage(
      { fullDate: '2026-10-01', threat: 0.04, latentThreat: 0.05, diseaseSeverity: 0.05 },
      { month: 9, day: 1 },
    );
    expect(blended.stageBlending).toBe(true);
    expect(blended.stageThreat).toBeCloseTo(0.04 * 0.8, 5);
    expect(blended.betweenS3AndS4).toBe(true);
    expect(blended.siteNote).toContain('S3');

    const pure = annotateTreeStage(
      { fullDate: '2026-10-15', threat: 0.04, latentThreat: 0.05, diseaseSeverity: 0.05 },
      { month: 9, day: 1 },
    );
    expect(pure.stageBlending).toBe(false);
    expect(pure.betweenS3AndS4).toBe(false);
    expect(pure.siteNote).toBeNull();
    expect(pure.stageThreat).toBeCloseTo(0.06, 5);
    expect(pure.stageLabel).toBe('Bud break');
  });
});

describe('tallyStages', () => {
  it('shares a transition day across both stages without double-counting a spray', () => {
    const rows = tallyStages(
      [{ fullDate: '2026-10-01', threat: 0.1, stageThreat: 0.08 }],
      new Set(['2026-10-01']),
      0.05,
      'raw',
      { month: 9, day: 1 },
    );
    const bud = rows.find((row) => row.stage === 'bud_break')!;
    const dormant = rows.find((row) => row.stage === 'dormant')!;
    expect(bud.weight).toBeCloseTo(0.5, 5);
    expect(dormant.weight).toBeCloseTo(0.5, 5);
    expect(bud.sprays + dormant.sprays).toBe(1);
    expect(bud.sprays).toBe(1);
    expect(bud.highRiskDays).toBe(1);
  });
});
