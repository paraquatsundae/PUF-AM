import { describe, it, expect } from "vitest";
import {
  runBlightModel,
  resolveCanopyGeometry,
  hasExplicitCanopyGeometry,
  growthStageFromDate,
  resolveGrowthStageForDay,
  SH_WALNUT_PHENOLOGY_BY_MONTH,
  defaultCalibration,
  type WeatherData,
} from "./blightModel";

function buildFavorableWeather(start: string, days: number): Record<string, WeatherData> {
  const weather: Record<string, WeatherData> = {};
  const startDate = new Date(start);
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    weather[key] = {
      T: 18,
      RH: 92,
      R: 2,
      WD: 12,
      maxHourlyRain: 1.5,
      windSpeed: 8,
      ET0: 3,
    };
  }
  return weather;
}

describe("runBlightModel", () => {
  it("returns one row per day in the date range", () => {
    const results = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-07"),
      "bloom",
      {},
      buildFavorableWeather("2026-03-01", 7)
    );

    expect(results).toHaveLength(7);
    expect(results[0].fullDate).toBe("2026-03-01");
    expect(results[results.length - 1].fullDate).toBe("2026-03-07");
  });

  it("increases threat under favorable bloom conditions", () => {
    const results = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-14"),
      "bloom",
      {},
      buildFavorableWeather("2026-03-01", 14),
      {},
      "micro",
      undefined,
      { phenologyMode: "fixed" }
    );

    const firstThreat = results[0].threat;
    const lastThreat = results[results.length - 1].threat;
    expect(lastThreat).toBeGreaterThan(firstThreat);
    expect(lastThreat).toBeGreaterThan(0.1);
    expect(lastThreat).toBeLessThanOrEqual(1.5);
  });

  it("ignores sprays on the default forecast path", () => {
    const sprayEvents = {
      "2026-03-05": { type: "chem" as const, method: "helicopter" as const },
    };

    const results = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-07"),
      "bloom",
      sprayEvents,
      buildFavorableWeather("2026-03-01", 7)
    );

    const sprayDay = results.find((r) => r.fullDate === "2026-03-05");
    expect(sprayDay?.isSprayDay).toBe(false);
    expect(sprayDay?.chem).toBe(0);
    expect(sprayDay?.bio).toBe(0);
  });

  it("records chemical protection on spray days only when includeProtection is on", () => {
    const sprayEvents = {
      "2026-03-05": { type: "chem" as const, method: "helicopter" as const },
    };

    const results = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-07"),
      "bloom",
      sprayEvents,
      buildFavorableWeather("2026-03-01", 7),
      {},
      "micro",
      undefined,
      { includeProtection: true, phenologyMode: "fixed" }
    );

    const sprayDay = results.find((r) => r.fullDate === "2026-03-05");
    expect(sprayDay?.isSprayDay).toBe(true);
    expect(sprayDay?.chem).toBeGreaterThan(0);
  });

  it("does not decay same-day spray below application strength", () => {
    const sprayEvents = {
      "2026-03-05": { type: "chem" as const, method: "helicopter" as const },
    };

    const results = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-07"),
      "bloom",
      sprayEvents,
      buildFavorableWeather("2026-03-01", 7),
      {},
      "micro",
      undefined,
      { includeProtection: true, phenologyMode: "fixed" }
    );

    const sprayDay = results.find((r) => r.fullDate === "2026-03-05");
    expect(sprayDay?.chem).toBeGreaterThanOrEqual(0.9);
  });

  it("produces lower threat in dormant stage than bloom under same weather", () => {
    const weather = buildFavorableWeather("2026-03-01", 7);
    const fixed = { phenologyMode: "fixed" as const };
    const dormant = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-07"),
      "dormant",
      {},
      weather,
      {},
      "micro",
      undefined,
      fixed
    );
    const bloom = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-07"),
      "bloom",
      {},
      weather,
      {},
      "micro",
      undefined,
      fixed
    );

    const dormantLast = dormant[dormant.length - 1].threat;
    const bloomLast = bloom[bloom.length - 1].threat;
    expect(bloomLast).toBeGreaterThan(dormantLast);
    expect(dormantLast).toBeGreaterThanOrEqual(0);
    expect(dormantLast).toBeLessThanOrEqual(1.5);
  });

  it("uses the bud-burst blend when a day factor is supplied", () => {
    const weather = buildFavorableWeather("2026-10-01", 3);
    const blended = runBlightModel(
      new Date("2026-10-01"),
      new Date("2026-10-03"),
      "dormant",
      {},
      weather,
      {},
      "micro",
      undefined,
      { phenologyMode: "fixed", stageFactorForDay: () => 1.5 }
    );
    const locked = runBlightModel(
      new Date("2026-10-01"),
      new Date("2026-10-03"),
      "dormant",
      {},
      weather,
      {},
      "micro",
      undefined,
      { phenologyMode: "fixed" }
    );
    expect(blended[blended.length - 1].threat).toBeGreaterThan(locked[locked.length - 1].threat);
  });

  it("does not run GDD latency / secondary eruptions by default", () => {
    const results = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-25"),
      "bloom",
      {},
      buildFavorableWeather("2026-03-01", 25),
      {},
      "micro",
      undefined,
      { phenologyMode: "fixed" }
    );

    expect(results.every((r) => r.latentThreat === 0)).toBe(true);
    expect(results.every((r) => r.eruptingThreat === 0)).toBe(true);
  });

  it("erupts latent infections when useSecondaryLatency is on", () => {
    // T=18 → ~8 GDD/day; threshold 120 → eruptions after ~15 days
    const results = runBlightModel(
      new Date("2026-03-01"),
      new Date("2026-03-25"),
      "bloom",
      {},
      buildFavorableWeather("2026-03-01", 25),
      {},
      "micro",
      undefined,
      { phenologyMode: "fixed", useSecondaryLatency: true }
    );

    const withEruption = results.find((r) => r.eruptingThreat > 0);
    expect(withEruption).toBeDefined();
    expect(withEruption!.fullDate >= "2026-03-15").toBe(true);
  });

  it("uses calendar phenology so October bloom is not stuck on July dormant", () => {
    const weather = buildFavorableWeather("2025-07-01", 130);
    const results = runBlightModel(
      new Date("2025-07-01"),
      new Date("2025-11-07"),
      "dormant",
      {},
      weather,
      {},
      "micro",
      undefined,
      { phenologyMode: "calendar" }
    );

    const july = results.find((r) => r.fullDate === "2025-07-15");
    const october = results.filter((r) => r.fullDate >= "2025-10-01" && r.fullDate <= "2025-10-31");
    const maxOctThreat = Math.max(...october.map((r) => r.threat));

    expect(july?.threat ?? 0).toBeLessThan(0.2);
    expect(maxOctThreat).toBeGreaterThan(0.15);
  });

  it("applies scouting override only from scoutingEffectiveFrom onward", () => {
    const weather = buildFavorableWeather("2025-07-01", 20);
    const withScout = runBlightModel(
      new Date("2025-07-01"),
      new Date("2025-07-20"),
      "dormant",
      {},
      weather,
      {},
      "micro",
      undefined,
      {
        phenologyMode: "calendar",
        scoutingStage: "bloom",
        scoutingEffectiveFrom: "2025-07-10",
      }
    );
    const calendarOnly = runBlightModel(
      new Date("2025-07-01"),
      new Date("2025-07-20"),
      "dormant",
      {},
      weather,
      {},
      "micro",
      undefined,
      { phenologyMode: "calendar" }
    );

    const earlyScout = withScout.find((r) => r.fullDate === "2025-07-05")!;
    const earlyCal = calendarOnly.find((r) => r.fullDate === "2025-07-05")!;
    const lateScout = withScout.find((r) => r.fullDate === "2025-07-18")!;
    const lateCal = calendarOnly.find((r) => r.fullDate === "2025-07-18")!;

    expect(earlyScout.threat).toBeCloseTo(earlyCal.threat, 2);
    expect(lateScout.threat).toBeGreaterThan(lateCal.threat);
  });

  it("still produces spring signal in a later season without inoculum gating", () => {
    const start = new Date("2023-06-01");
    const end = new Date("2024-11-01");
    const days =
      Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const weather = buildFavorableWeather("2023-06-01", days);

    const results = runBlightModel(
      start,
      end,
      "dormant",
      {},
      weather,
      {},
      "micro",
      undefined,
      { phenologyMode: "calendar" }
    );

    const season2Bloom = results.filter(
      (r) => r.fullDate >= "2024-10-01" && r.fullDate <= "2024-10-31"
    );
    const maxThreat = Math.max(...season2Bloom.map((r) => r.threat));
    expect(maxThreat).toBeGreaterThan(0.15);
  });

  it("keeps canopy microclimate off by default", () => {
    const weather = buildFavorableWeather("2026-10-01", 10);
    // Hold research knobs at 1.0 so both runs stay under the 1.5 threat cap;
    // DEFAULT_MODEL_PARAMS splash/humidity can saturate the series and hide the delta.
    const denseCalib = {
      ...defaultCalibration,
      treeHeight: 8,
      canopyWidth: 7,
      rowSpacing: 5,
      humidityGradientFactor: 1.0,
      splashMultiplier: 1.0,
    };

    const off = runBlightModel(
      new Date("2026-10-01"),
      new Date("2026-10-10"),
      "bloom",
      {},
      weather,
      {},
      "micro",
      denseCalib,
      { phenologyMode: "fixed" }
    );
    const on = runBlightModel(
      new Date("2026-10-01"),
      new Date("2026-10-10"),
      "bloom",
      {},
      weather,
      {},
      "micro",
      denseCalib,
      { phenologyMode: "fixed", useCanopyMicroclimate: true }
    );

    const offThreat = off[off.length - 1]!.threat;
    const onThreat = on[on.length - 1]!.threat;
    expect(onThreat).toBeGreaterThan(offThreat);
  });
});

describe("resolveCanopyGeometry", () => {
  const fallback = {
    treeHeight: defaultCalibration.treeHeight,
    canopyWidth: defaultCalibration.canopyWidth,
    rowSpacing: defaultCalibration.rowSpacing,
  };

  it("does not enable microclimate from fallback defaults alone", () => {
    const g = resolveCanopyGeometry({ blocks: [], fallback });
    expect(g.useCanopyMicroclimate).toBe(false);
    expect(hasExplicitCanopyGeometry(fallback)).toBe(true); // defaults are positive numbers…
    expect(g.treeHeight).toBe(fallback.treeHeight);
  });

  it("enables microclimate when a block has height, width, and spacing", () => {
    const g = resolveCanopyGeometry({
      selectedBlock: { treeHeight: 5, canopyWidth: 4, rowSpacing: 7 },
      fallback,
    });
    expect(g.useCanopyMicroclimate).toBe(true);
    expect(g.treeHeight).toBe(5);
  });

  it("enables microclimate only when sandbox overrides all three dimensions", () => {
    const partial = resolveCanopyGeometry({
      overrides: { treeHeight: 6, canopyWidth: null, rowSpacing: null },
      fallback,
    });
    expect(partial.useCanopyMicroclimate).toBe(false);

    const full = resolveCanopyGeometry({
      overrides: { treeHeight: 6, canopyWidth: 5, rowSpacing: 8 },
      fallback,
    });
    expect(full.useCanopyMicroclimate).toBe(true);
    expect(full.treeHeight).toBe(6);
  });
});

describe("SH calendar phenology", () => {
  it("maps documented months to stages", () => {
    expect(growthStageFromDate(new Date("2026-07-15T12:00:00"))).toBe("dormant");
    expect(growthStageFromDate(new Date("2026-09-15T12:00:00"))).toBe("bud_break");
    expect(growthStageFromDate(new Date("2026-10-15T12:00:00"))).toBe("bloom");
    expect(growthStageFromDate(new Date("2026-12-15T12:00:00"))).toBe("post_bloom");
    expect(growthStageFromDate(new Date("2026-03-15T12:00:00"))).toBe("shell_hardening");
    expect(SH_WALNUT_PHENOLOGY_BY_MONTH).toHaveLength(5);
  });

  it("resolveGrowthStageForDay respects fixed, calendar, and scouting window", () => {
    const jul = new Date("2025-07-05T12:00:00");
    const julLate = new Date("2025-07-15T12:00:00");
    expect(resolveGrowthStageForDay(jul, "bloom", { phenologyMode: "fixed" })).toBe("bloom");
    expect(resolveGrowthStageForDay(jul, "bloom", { phenologyMode: "calendar" })).toBe("dormant");
    expect(
      resolveGrowthStageForDay(jul, "dormant", {
        phenologyMode: "calendar",
        scoutingStage: "bloom",
        scoutingEffectiveFrom: "2025-07-10",
      })
    ).toBe("dormant");
    expect(
      resolveGrowthStageForDay(julLate, "dormant", {
        phenologyMode: "calendar",
        scoutingStage: "bloom",
        scoutingEffectiveFrom: "2025-07-10",
      })
    ).toBe("bloom");
  });
});
