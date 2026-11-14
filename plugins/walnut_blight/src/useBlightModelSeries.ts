import { useMemo } from 'react';
import { SEASONS } from '../../../src/constants';
import {
  resolveCanopyGeometry,
  runBlightModel,
  growthStageLabel,
  type ApplicationMethod,
  type CalibrationParams,
  type DailyData,
  type GrowthStage,
  type SprayType,
  type WeatherData,
} from './blightModel';
import { runJiBlightSeries } from './runJiBlightSeries';
import { kFromInoculumLevel, resolveBudbreak, type BudbreakDay } from '../../../shared/weather/jiBlightModel';
import {
  bandFromRisk,
  computeSymptomOnsetSeries,
  detectInfectionEvents,
  JI_HIGH_RISK_THRESHOLD,
  scoutWindowsFromSeries,
  summarizeNext7Days,
  type ScoutWindow,
} from './jiBlightBands';
import {
  addDaysIso,
  BLIGHT_STAGE_CHIP,
  filterBySeasonAndRange,
  FORECAST_HORIZON_DAYS,
  mergeObservedAndForecast,
  type BlightTimeRange,
} from './blightSeason';
import { spraysForSandboxScenario, type SandboxScenario } from './useBlightSandbox';
import { annotateTreeStage, autoStageFactor, dateFromFullDate, pureStage, tallyStages, treeStageForDate, type TreeStageReading } from './treePhenology';
import type { RiskView } from './TreeStageToggle';

export type BlightStageBreakdown = {
  name: string;
  stage: GrowthStage;
  color: string;
  textColor: string;
  avgThreat: string;
  rawAvg: string;
  stageAvg: string;
  sprays: number;
  highRiskDays: number;
  count: number;
};

function withViewedThreat(
  series: DailyData[],
  riskView: RiskView,
  budbreak: BudbreakDay,
  stagePin: { stage: GrowthStage; fromDate: string } | null,
): DailyData[] {
  if (riskView !== 'tree') return series;
  return series.map((day) => {
    const extra = annotateTreeStage(day, budbreak, stagePin);
    return { ...day, threat: extra.stageThreat };
  });
}

export type BlightHistoricalStats = {
  highRiskDays: number;
  totalSprays: number;
  avgThreat: string;
  stageBreakdown: BlightStageBreakdown[];
};

export function useBlightModelSeries({
  weatherData,
  forecastWeather,
  activeTab,
  sandboxView,
  todayDate,
  todayStr,
  selectedBlockId,
  blocks,
  debouncedParams,
  irrigationEvents,
  sprayEvents,
  irrigationSystemType,
  sandboxUseSecondaryLatency,
  scenarios,
  activeScenarioId,
  compareAllScenarios,
  selectedSeason,
  timeRange,
  customStartMonth,
  customEndMonth,
  compareWithPrevious,
  events,
  riskView,
  scoutingStage,
}: {
  weatherData: Record<string, WeatherData>;
  forecastWeather: Record<string, WeatherData>;
  activeTab: 'forecast' | 'historical' | 'sandbox';
  sandboxView: 'forecast' | 'historical';
  todayDate: Date;
  todayStr: string;
  selectedBlockId: string | null;
  blocks: { id: string; treeHeight?: number; canopyWidth?: number; rowSpacing?: number }[];
  debouncedParams: { growthStage: GrowthStage | 'auto'; calib: CalibrationParams };
  irrigationEvents: Record<string, number>;
  sprayEvents: Record<string, { type: SprayType; method: ApplicationMethod }>;
  irrigationSystemType: 'micro' | 'surface_drip' | 'sub_surface' | 'flood' | undefined;
  sandboxUseSecondaryLatency: boolean;
  scenarios: SandboxScenario[];
  activeScenarioId: string;
  compareAllScenarios: boolean;
  selectedSeason: string;
  timeRange: BlightTimeRange;
  customStartMonth: number;
  customEndMonth: number;
  compareWithPrevious: boolean;
  events: { type: string; date: string }[];
  riskView: RiskView;
  scoutingStage: GrowthStage | null;
}) {
  const modelWeather = useMemo(
    () => mergeObservedAndForecast(weatherData || {}, forecastWeather),
    [weatherData, forecastWeather]
  );

  const budbreak = useMemo(
    () => resolveBudbreak(debouncedParams.calib.budbreakMonth, debouncedParams.calib.budbreakDay),
    [debouncedParams.calib.budbreakMonth, debouncedParams.calib.budbreakDay]
  );
  const stagePin = useMemo(
    () => (scoutingStage ? { stage: scoutingStage, fromDate: todayStr } : null),
    [scoutingStage, todayStr],
  );

  const allData = useMemo(() => {
    if (!weatherData || Object.keys(weatherData).length === 0) return [];
    let startYear: number;
    if (activeTab === 'forecast' || (activeTab === 'sandbox' && sandboxView === 'forecast')) {
      startYear = parseInt(SEASONS[0].split('-')[0], 10);
    } else {
      startYear = parseInt(SEASONS[SEASONS.length - 1].split('-')[0], 10);
    }
    const startDate = new Date(`${startYear}-06-01T12:00:00Z`);
    const endDate = new Date(todayDate);
    endDate.setDate(endDate.getDate() + 30);

    if (activeTab === 'sandbox') {
      const selectedBlock = selectedBlockId ? blocks.find((b) => b.id === selectedBlockId) : null;
      const canopy = resolveCanopyGeometry({
        selectedBlock,
        blocks,
        fallback: {
          treeHeight: debouncedParams.calib.treeHeight,
          canopyWidth: debouncedParams.calib.canopyWidth,
          rowSpacing: debouncedParams.calib.rowSpacing,
        },
      });
      const canopyCoverage = Math.min(1, canopy.canopyWidth / canopy.rowSpacing);
      return runBlightModel(
        startDate,
        endDate,
        debouncedParams.growthStage === 'auto' ? 'bloom' : debouncedParams.growthStage,
        {},
        weatherData,
        irrigationEvents,
        irrigationSystemType,
        {
          ...debouncedParams.calib,
          treeHeight: canopy.treeHeight,
          canopyWidth: canopy.canopyWidth,
          rowSpacing: canopy.rowSpacing,
          cropCoefficient: 0.2 + 0.8 * canopyCoverage,
        },
        {
          includeProtection: false,
          phenologyMode: 'fixed',
          ...(debouncedParams.growthStage === 'auto'
            ? { stageFactorForDay: (date: Date) => autoStageFactor(date, budbreak) }
            : {}),
          useCanopyMicroclimate: canopy.useCanopyMicroclimate,
        }
      );
    }

    return runJiBlightSeries(startDate, endDate, modelWeather, {
      orchard: { k: kFromInoculumLevel(debouncedParams.calib.orchardInoculumLevel) },
      budbreak: resolveBudbreak(
        debouncedParams.calib.budbreakMonth,
        debouncedParams.calib.budbreakDay
      ),
    });
  }, [
    weatherData,
    modelWeather,
    activeTab,
    sandboxView,
    todayDate,
    selectedBlockId,
    blocks,
    debouncedParams,
    budbreak,
    irrigationEvents,
    irrigationSystemType,
  ]);

  const historicalData = useMemo(
    () => allData.filter((d) => d.fullDate <= todayStr),
    [allData, todayStr]
  );

  const lastObservedDateStr = useMemo(() => {
    const observedKeys = Object.keys(weatherData).filter((k) => k <= todayStr);
    return observedKeys.length ? observedKeys.sort()[observedKeys.length - 1] : todayStr;
  }, [weatherData, todayStr]);

  const forecastKeys = useMemo(
    () => Object.keys(forecastWeather).filter((k) => k > lastObservedDateStr).sort(),
    [forecastWeather, lastObservedDateStr]
  );
  const hasRealForecast = forecastKeys.length > 0;
  const lastForecastDateStr = hasRealForecast ? forecastKeys[forecastKeys.length - 1] : undefined;
  const forecastHorizonEndStr = useMemo(() => {
    if (lastForecastDateStr) return lastForecastDateStr;
    return addDaysIso(lastObservedDateStr, FORECAST_HORIZON_DAYS);
  }, [lastObservedDateStr, lastForecastDateStr]);

  const forecastData = useMemo(
    () =>
      allData
        .filter((d) => d.fullDate >= todayStr && d.fullDate <= forecastHorizonEndStr)
        .map((d) => {
          const isForecast = d.fullDate > lastObservedDateStr && !!forecastWeather[d.fullDate];
          return { ...d, isForecast, isPersistence: d.fullDate > lastObservedDateStr && !isForecast };
        }),
    [allData, todayStr, forecastHorizonEndStr, lastObservedDateStr, forecastWeather]
  );

  const sandboxScenariosData = useMemo(() => {
    if (activeTab !== 'sandbox' || !weatherData || Object.keys(weatherData).length === 0) return {};
    const startYear =
      sandboxView === 'forecast'
        ? parseInt(SEASONS[0].split('-')[0], 10)
        : parseInt(SEASONS[SEASONS.length - 1].split('-')[0], 10);
    const startDate = new Date(`${startYear}-06-01T12:00:00Z`);
    const endDate = new Date(todayDate);
    endDate.setDate(endDate.getDate() + 30);
    const results: Record<string, DailyData[]> = {};

    scenarios.forEach((scenario) => {
      if (!compareAllScenarios && scenario.id !== activeScenarioId) return;
      const canopy = resolveCanopyGeometry({
        selectedBlock: selectedBlockId ? blocks.find((b) => b.id === selectedBlockId) : null,
        blocks,
        overrides: {
          treeHeight: scenario.treeHeight,
          canopyWidth: scenario.canopyWidth,
          rowSpacing: scenario.rowSpacing,
        },
        fallback: {
          treeHeight: debouncedParams.calib.treeHeight,
          canopyWidth: debouncedParams.calib.canopyWidth,
          rowSpacing: debouncedParams.calib.rowSpacing,
        },
      });
      const scenarioCoverage = Math.min(1, canopy.canopyWidth / canopy.rowSpacing);
      const combinedSprays = spraysForSandboxScenario(scenario, sprayEvents);
      const combinedIrrigation = { ...irrigationEvents, ...scenario.irrigation };
      results[scenario.id] = runBlightModel(
        startDate,
        endDate,
        debouncedParams.growthStage === 'auto' ? 'bloom' : debouncedParams.growthStage,
        combinedSprays,
        weatherData,
        combinedIrrigation,
        irrigationSystemType,
        {
          ...debouncedParams.calib,
          treeHeight: canopy.treeHeight,
          canopyWidth: canopy.canopyWidth,
          rowSpacing: canopy.rowSpacing,
          cropCoefficient: 0.2 + 0.8 * scenarioCoverage,
        },
        {
          includeProtection: true,
          phenologyMode: 'fixed',
          ...(debouncedParams.growthStage === 'auto'
            ? { stageFactorForDay: (date: Date) => autoStageFactor(date, budbreak) }
            : {}),
          useCanopyMicroclimate: canopy.useCanopyMicroclimate,
          useSecondaryLatency: sandboxUseSecondaryLatency,
        }
      );
    });
    return results;
  }, [
    debouncedParams,
    budbreak,
    sprayEvents,
    irrigationEvents,
    irrigationSystemType,
    sandboxUseSecondaryLatency,
    weatherData,
    activeTab,
    blocks,
    selectedBlockId,
    scenarios,
    activeScenarioId,
    compareAllScenarios,
    sandboxView,
    todayDate,
  ]);

  const sandboxModelData = useMemo(
    () => sandboxScenariosData[activeScenarioId] || [],
    [sandboxScenariosData, activeScenarioId]
  );

  const rangeOpts = {
    selectedSeason,
    timeRange,
    customStartMonth,
    customEndMonth,
  };

  const sandboxHistoricalStats = useMemo(() => {
    const results: Record<string, { highRiskDays: number; totalSprays: number; avgThreat: string }> = {};
    Object.keys(sandboxScenariosData).forEach((id) => {
      const data = sandboxScenariosData[id];
      const seasonData = filterBySeasonAndRange<DailyData>(data, { ...rangeOpts, todayStr });
      const highRiskDays = seasonData.filter((d) => d.threat > JI_HIGH_RISK_THRESHOLD).length;
      const totalSprays = seasonData.filter((d) => d.isSprayDay).length;
      const avgThreat = seasonData.length
        ? (seasonData.reduce((acc, curr) => acc + curr.threat, 0) / seasonData.length).toFixed(2)
        : '0.00';
      results[id] = { highRiskDays, totalSprays, avgThreat };
    });
    return results;
  }, [sandboxScenariosData, selectedSeason, timeRange, customStartMonth, customEndMonth, todayStr]);

  const sandboxForecastData = useMemo(
    () => sandboxModelData.filter((d) => d.fullDate >= todayStr),
    [sandboxModelData, todayStr]
  );
  const sandboxHistoricalData = useMemo(
    () => filterBySeasonAndRange(sandboxModelData, { ...rangeOpts, todayStr }),
    [sandboxModelData, selectedSeason, timeRange, customStartMonth, customEndMonth, todayStr]
  );
  const filteredHistoricalData = useMemo(
    () => filterBySeasonAndRange(historicalData, rangeOpts),
    [historicalData, selectedSeason, timeRange, customStartMonth, customEndMonth]
  );

  const historicalStats = useMemo(() => {
    const stagedDays = filteredHistoricalData.map((day) => ({
      ...day,
      ...annotateTreeStage(day, budbreak, stagePin),
    }));
    const viewedThreat = (day: { threat: number; stageThreat: number }) =>
      riskView === 'tree' ? day.stageThreat : day.threat;
    const highRiskDays = stagedDays.filter((day) => viewedThreat(day) > JI_HIGH_RISK_THRESHOLD).length;
    const dateSet = new Set(filteredHistoricalData.map((d) => d.fullDate));
    const totalSprays = events.filter((e) => e.type === 'spray' && dateSet.has(e.date)).length;
    const avgOf = (pick: (day: { threat: number; stageThreat: number }) => number) =>
      stagedDays.length
        ? (stagedDays.reduce((acc, day) => acc + pick(day), 0) / stagedDays.length).toFixed(3)
        : '0.000';
    const sprayDates = new Set(events.filter((e) => e.type === 'spray').map((e) => e.date));
    const tallies = tallyStages(stagedDays, sprayDates, JI_HIGH_RISK_THRESHOLD, riskView, budbreak, stagePin);
    const stageBreakdown = tallies.map((row) => {
      const chip = BLIGHT_STAGE_CHIP[row.stage];
      const rawAvg = row.weight > 0 ? (row.rawSum / row.weight).toFixed(3) : '0.000';
      const stageAvg = row.weight > 0 ? (row.stageSum / row.weight).toFixed(3) : '0.000';
      return {
        name: row.name,
        stage: row.stage,
        color: chip.color,
        textColor: chip.textColor,
        avgThreat: riskView === 'tree' ? stageAvg : rawAvg,
        rawAvg,
        stageAvg,
        sprays: row.sprays,
        highRiskDays: row.highRiskDays,
        count: Math.round(row.weight),
      };
    });
    return {
      highRiskDays,
      totalSprays,
      avgThreat: avgOf(viewedThreat),
      stageBreakdown,
    };
  }, [filteredHistoricalData, events, budbreak, riskView, stagePin]);

  const comparisonData = useMemo(() => {
    if (!compareWithPrevious || filteredHistoricalData.length === 0) return [];
    return filteredHistoricalData.map((d) => {
      const date = new Date(d.timestamp);
      date.setFullYear(date.getFullYear() - 1);
      const prevPoint = allData.find((p) => {
        const pDate = new Date(p.timestamp);
        return pDate.getUTCMonth() === date.getUTCMonth() && pDate.getUTCDate() === date.getUTCDate();
      });
      return {
        dateStr: d.dateStr,
        prevThreat: prevPoint?.threat || 0,
        prevChem: prevPoint?.chem || 0,
        prevBio: prevPoint?.bio || 0,
      };
    });
  }, [filteredHistoricalData, allData, compareWithPrevious]);

  const symptomOnsetByDate = useMemo(
    () => computeSymptomOnsetSeries(historicalData),
    [historicalData]
  );
  const stageSymptomOnsetByDate = useMemo(() => {
    const staged = historicalData.map((day) => {
      const extra = annotateTreeStage(day, budbreak, stagePin);
      return { ...day, threat: extra.stageThreat };
    });
    return computeSymptomOnsetSeries(staged);
  }, [historicalData, budbreak, stagePin]);

  const chartData = useMemo(() => {
    const base = filteredHistoricalData.map((d) => ({
      ...d,
      ...annotateTreeStage(d, budbreak, stagePin),
      symptomOnset: symptomOnsetByDate.get(d.fullDate) ?? 0,
      stageSymptomOnset: stageSymptomOnsetByDate.get(d.fullDate) ?? 0,
    }));
    if (!compareWithPrevious) return base;
    return base.map((d, i) => ({
      ...d,
      prevThreat: comparisonData[i]?.prevThreat,
      prevChem: comparisonData[i]?.prevChem,
      prevBio: comparisonData[i]?.prevBio,
    }));
  }, [filteredHistoricalData, comparisonData, compareWithPrevious, symptomOnsetByDate, stageSymptomOnsetByDate, budbreak, stagePin]);

  const forecastSorted = useMemo(
    () =>
      [...forecastData]
        .map((day) => ({ ...day, ...annotateTreeStage(day, budbreak, stagePin) }))
        .sort((a, b) => a.timestamp - b.timestamp),
    [forecastData, budbreak, stagePin]
  );
  const viewedForecast = useMemo(
    () => forecastSorted.map((day) => (riskView === 'tree' ? { ...day, threat: day.stageThreat } : day)),
    [forecastSorted, riskView]
  );
  const rawRisk = forecastSorted[0]?.threat || 0;
  const stageRisk = forecastSorted[0]?.stageThreat || 0;
  const currentRisk = riskView === 'tree' ? stageRisk : rawRisk;
  const todayBand = bandFromRisk(currentRisk);
  const sevenDayOutlook = useMemo(() => summarizeNext7Days(viewedForecast), [viewedForecast]);
  const todayStage: TreeStageReading = useMemo(
    () =>
      stagePin
        ? pureStage(stagePin.stage, `Scouted ${growthStageLabel(stagePin.stage)}`)
        : treeStageForDate(dateFromFullDate(todayStr), budbreak),
    [todayStr, budbreak, stagePin]
  );
  const todaySiteNote = forecastSorted[0]?.betweenS3AndS4 ? forecastSorted[0].siteNote : null;

  const sprayDates = useMemo(
    () => events.filter((event) => event.type === 'spray').map((event) => event.date),
    [events],
  );

  const forecastScoutWindows = useMemo((): ScoutWindow[] => {
    if (forecastSorted.length === 0) return [];
    return scoutWindowsFromSeries(withViewedThreat(allData, riskView, budbreak, stagePin), {
      viewStart: forecastSorted[0].fullDate,
      viewEnd: forecastSorted[forecastSorted.length - 1].fullDate,
      sprayDates,
    });
  }, [allData, forecastSorted, riskView, budbreak, stagePin, sprayDates]);

  const historicalScoutWindows = useMemo((): ScoutWindow[] => {
    if (filteredHistoricalData.length === 0) return [];
    const dates = [...filteredHistoricalData].sort((a, b) => a.fullDate.localeCompare(b.fullDate));
    return scoutWindowsFromSeries(withViewedThreat(historicalData, riskView, budbreak, stagePin), {
      viewStart: dates[0].fullDate,
      viewEnd: dates[dates.length - 1].fullDate,
      sprayDates,
    });
  }, [historicalData, filteredHistoricalData, riskView, budbreak, stagePin, sprayDates]);

  const recentInfectionEvents = useMemo(() => {
    const cutoff = new Date(todayDate);
    cutoff.setDate(cutoff.getDate() - 21);
    const cutKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    const window = allData
      .filter((d) => d.fullDate >= cutKey && d.fullDate <= todayStr)
      .map((day) => {
        const extra = annotateTreeStage(day, budbreak, stagePin);
        return riskView === 'tree' ? { ...day, ...extra, threat: extra.stageThreat } : { ...day, ...extra };
      });
    return detectInfectionEvents(window);
  }, [allData, todayDate, todayStr, budbreak, riskView, stagePin]);
  const latestEvent = recentInfectionEvents[recentInfectionEvents.length - 1] ?? null;
  const currentWeather = forecastSorted[0] || { T: 0, RH: 0, R: 0, WD: 0 };

  return {
    allData,
    historicalData,
    lastObservedDateStr,
    hasRealForecast,
    lastForecastDateStr,
    forecastHorizonEndStr,
    forecastData,
    sandboxScenariosData,
    sandboxModelData,
    sandboxHistoricalStats,
    sandboxForecastData,
    sandboxHistoricalData,
    filteredHistoricalData,
    historicalStats,
    comparisonData,
    chartData,
    forecastSorted,
    currentRisk,
    rawRisk,
    stageRisk,
    todayBand,
    todayStage,
    todaySiteNote,
    sevenDayOutlook,
    recentInfectionEvents,
    latestEvent,
    currentWeather,
    forecastScoutWindows,
    historicalScoutWindows,
  };
}
