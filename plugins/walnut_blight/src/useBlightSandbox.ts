import { useMemo, useState } from 'react';
import { SEASONS } from '../../../src/constants';
import { resolveBudbreak } from '../../../shared/weather/jiBlightModel';
import { hostStageFactor } from './treePhenology';
import {
  blocksForBlightSelection,
  resolveCanopyGeometry,
  runBlightModel,
  type ApplicationMethod,
  type CalibrationParams,
  type GrowthStage,
  type SprayType,
  type WeatherData,
} from './blightModel';

export type SandboxSprayMap = Record<string, { type: SprayType; method: ApplicationMethod }>;

export type SandboxScenario = {
  id: string;
  name: string;
  sprays: SandboxSprayMap;
  irrigation: Record<string, number>;
  treeHeight: number | null;
  canopyWidth: number | null;
  rowSpacing: number | null;
  color: string;
  /**
   * When set, `sprays` is the whole program for this scenario (a diary snapshot
   * you can edit). Otherwise diary sprays stay underneath and `sprays` are extras.
   */
  ownsSprayProgram?: boolean;
};

export const SANDBOX_SCENARIO_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

/** Diary sprays, unless this scenario already owns a copied program. */
export function spraysForSandboxScenario(
  scenario: Pick<SandboxScenario, 'sprays' | 'ownsSprayProgram'>,
  recorded: SandboxSprayMap
): SandboxSprayMap {
  if (scenario.ownsSprayProgram) return scenario.sprays;
  return { ...recorded, ...scenario.sprays };
}

export function nextScenarioId(scenarios: { id: string }[]): string {
  const nums = scenarios.map((s) => Number(s.id)).filter((n) => Number.isFinite(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return String(max + 1);
}

export function nextRecordedScenarioName(scenarios: { name: string }[]): string {
  const base = 'Recorded sprays';
  if (!scenarios.some((s) => s.name === base)) return base;
  let n = 2;
  while (scenarios.some((s) => s.name === `${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

const EMPTY_SCENARIOS: SandboxScenario[] = [
  {
    id: '1',
    name: 'Scenario 1',
    sprays: {},
    irrigation: {},
    treeHeight: null,
    canopyWidth: null,
    rowSpacing: null,
    color: '#6366f1',
  },
  {
    id: '2',
    name: 'Scenario 2',
    sprays: {},
    irrigation: {},
    treeHeight: null,
    canopyWidth: null,
    rowSpacing: null,
    color: '#10b981',
  },
];

export function useBlightSandbox() {
  const [sandboxView, setSandboxView] = useState<'forecast' | 'historical'>('forecast');
  const [sandboxUseSecondaryLatency, setSandboxUseSecondaryLatency] = useState(false);
  const [sandboxShowEfficacyLines, setSandboxShowEfficacyLines] = useState(true);
  const [scenarios, setScenarios] = useState<SandboxScenario[]>(EMPTY_SCENARIOS);
  const [activeScenarioId, setActiveScenarioId] = useState('1');
  const [compareAllScenarios, setCompareAllScenarios] = useState(false);

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeScenarioId) || scenarios[0],
    [scenarios, activeScenarioId]
  );

  const setSandboxSprays = (newSprays: Record<string, { type: SprayType; method: ApplicationMethod }>) => {
    setScenarios((prev) => prev.map((s) => (s.id === activeScenarioId ? { ...s, sprays: newSprays } : s)));
  };
  const setSandboxIrrigation = (newIrrigation: Record<string, number>) => {
    setScenarios((prev) =>
      prev.map((s) => (s.id === activeScenarioId ? { ...s, irrigation: newIrrigation } : s))
    );
  };
  const setSandboxHeight = (newHeight: number | null) => {
    setScenarios((prev) => prev.map((s) => (s.id === activeScenarioId ? { ...s, treeHeight: newHeight } : s)));
  };
  const setSandboxWidth = (newWidth: number | null) => {
    setScenarios((prev) =>
      prev.map((s) => (s.id === activeScenarioId ? { ...s, canopyWidth: newWidth } : s))
    );
  };
  const setSandboxSpacing = (newSpacing: number | null) => {
    setScenarios((prev) =>
      prev.map((s) => (s.id === activeScenarioId ? { ...s, rowSpacing: newSpacing } : s))
    );
  };

  const handleCloneScenario = (sourceId: string) => {
    const source = scenarios.find((s) => s.id === sourceId);
    if (!source) return;
    const targetId = activeScenarioId;
    setScenarios((prev) =>
      prev.map((s) =>
        s.id === targetId
          ? {
              ...s,
              sprays: { ...source.sprays },
              irrigation: { ...source.irrigation },
              treeHeight: source.treeHeight,
              canopyWidth: source.canopyWidth,
              rowSpacing: source.rowSpacing,
              ownsSprayProgram: source.ownsSprayProgram,
            }
          : s
      )
    );
  };

  /** New scenario whose spray days are a copy of the diary, editable here only. */
  const handleAddRecordedScenario = (recorded: SandboxSprayMap) => {
    if (Object.keys(recorded).length === 0) return;
    const id = nextScenarioId(scenarios);
    const scenario: SandboxScenario = {
      id,
      name: nextRecordedScenarioName(scenarios),
      sprays: { ...recorded },
      irrigation: {},
      treeHeight: null,
      canopyWidth: null,
      rowSpacing: null,
      color: SANDBOX_SCENARIO_COLORS[scenarios.length % SANDBOX_SCENARIO_COLORS.length],
      ownsSprayProgram: true,
    };
    setScenarios((prev) => [...prev, scenario]);
    setActiveScenarioId(id);
  };

  const handleAutoDistribute = ({
    type = 'chem',
    selectedSeason,
    todayDate,
    todayStr,
    scoutingStage,
    selectedBlockIds,
    blocks,
    weatherData,
    irrigationEvents,
    irrigationSystemType,
    debouncedParams,
  }: {
    type?: SprayType;
    selectedSeason: string;
    todayDate: Date;
    todayStr: string;
    scoutingStage: GrowthStage | null;
    selectedBlockIds: readonly string[];
    blocks: { id: string; treeHeight?: number; canopyWidth?: number; rowSpacing?: number; areaHa?: number }[];
    weatherData: Record<string, WeatherData>;
    irrigationEvents: Record<string, number>;
    irrigationSystemType: 'micro' | 'surface_drip' | 'sub_surface' | 'flood' | undefined;
    debouncedParams: { growthStage: GrowthStage | 'auto'; calib: CalibrationParams };
  }) => {
    if (!activeScenario) return;
    const isHistorical = sandboxView === 'historical';
    let startYear: number;
    let endDate: Date;
    if (isHistorical) {
      startYear = parseInt(selectedSeason.split('-')[0], 10);
      endDate = new Date(`${startYear + 1}-06-30T23:59:59Z`);
      if (endDate.getTime() > todayDate.getTime()) endDate = new Date(todayDate);
    } else {
      startYear = parseInt(SEASONS[0].split('-')[0], 10);
      endDate = new Date(todayDate);
      endDate.setDate(endDate.getDate() + 30);
    }
    const startDate = new Date(`${startYear}-06-01T12:00:00Z`);
    const chosenBlocks = blocksForBlightSelection(blocks, selectedBlockIds);
    const canopy = resolveCanopyGeometry({
      selectedBlock: chosenBlocks.length === 1 ? chosenBlocks[0] : null,
      blocks: chosenBlocks,
      overrides: {
        treeHeight: activeScenario.treeHeight,
        canopyWidth: activeScenario.canopyWidth,
        rowSpacing: activeScenario.rowSpacing,
      },
      fallback: {
        treeHeight: debouncedParams.calib.treeHeight,
        canopyWidth: debouncedParams.calib.canopyWidth,
        rowSpacing: debouncedParams.calib.rowSpacing,
      },
    });
    const canopyCoverage = Math.min(1, canopy.canopyWidth / canopy.rowSpacing);
    const dynamicCalib = {
      ...debouncedParams.calib,
      treeHeight: canopy.treeHeight,
      canopyWidth: canopy.canopyWidth,
      rowSpacing: canopy.rowSpacing,
      cropCoefficient: 0.2 + 0.8 * canopyCoverage,
    };

    const currentSprays = { ...activeScenario.sprays };
    let iterations = 0;
    const maxIterations = isHistorical ? 100 : 30;
    const threshold = 0.8;

    while (iterations < maxIterations) {
      const results = runBlightModel(
        startDate,
        endDate,
        'bloom',
        currentSprays,
        weatherData,
        irrigationEvents,
        irrigationSystemType || 'micro',
        dynamicCalib,
        {
          includeProtection: true,
          phenologyMode: 'fixed',
          useCanopyMicroclimate: canopy.useCanopyMicroclimate,
          stageFactorForDay: (date: Date) =>
            hostStageFactor(
              date,
              resolveBudbreak(debouncedParams.calib.budbreakMonth, debouncedParams.calib.budbreakDay),
              scoutingStage ? { stage: scoutingStage, fromDate: todayStr } : null,
            ),
        }
      );
      const firstBreach = results.find(
        (d) =>
          (isHistorical ? d.timestamp >= startDate.getTime() : d.fullDate >= todayStr) &&
          d.threat > threshold
      );
      if (!firstBreach) break;

      const breachDate = new Date(firstBreach.timestamp);
      let foundSlot = false;
      for (let dOffset = 1; dOffset <= 4; dOffset++) {
        const sprayDate = new Date(breachDate);
        sprayDate.setDate(breachDate.getDate() - dOffset);
        const year = sprayDate.getFullYear();
        const month = String(sprayDate.getMonth() + 1).padStart(2, '0');
        const day = String(sprayDate.getDate()).padStart(2, '0');
        let sprayDateStr = `${year}-${month}-${day}`;
        if (!isHistorical && sprayDateStr < todayStr) sprayDateStr = todayStr;
        const startYearN = startDate.getFullYear();
        const startMonth = String(startDate.getMonth() + 1).padStart(2, '0');
        const startDay = String(startDate.getDate()).padStart(2, '0');
        const startDateStr = `${startYearN}-${startMonth}-${startDay}`;
        if (isHistorical && sprayDateStr < startDateStr) sprayDateStr = startDateStr;
        if (!currentSprays[sprayDateStr]) {
          currentSprays[sprayDateStr] = { type, method: 'ground' };
          foundSlot = true;
          break;
        }
        if (sprayDateStr <= (isHistorical ? startDateStr : todayStr)) break;
      }
      if (!foundSlot) break;
      iterations++;
    }
    setSandboxSprays(currentSprays);
  };

  return {
    sandboxView,
    setSandboxView,
    sandboxUseSecondaryLatency,
    setSandboxUseSecondaryLatency,
    sandboxShowEfficacyLines,
    setSandboxShowEfficacyLines,
    scenarios,
    setScenarios,
    activeScenarioId,
    setActiveScenarioId,
    compareAllScenarios,
    setCompareAllScenarios,
    activeScenario,
    setSandboxSprays,
    setSandboxIrrigation,
    setSandboxHeight,
    setSandboxWidth,
    setSandboxSpacing,
    handleCloneScenario,
    handleAddRecordedScenario,
    handleAutoDistribute,
  };
}
