/**
 * farms/{farmId}/settings/financial
 * defaultLabourRate is the wage pool in dollars. The field name stays.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 1 and Phase 4
 */
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../../src/firebase';
import { isLocalOnlyFarmSession } from '../../../src/lib/workshopMode';
import { CALENDAR_SEASON_START, parseSeasonStart } from './financialsView';

export type LabourMode = 'pool' | 'hours';

export type FinancialSettings = {
  seasonStart: string;
  fuelPricePerL: number;
  fuelLitresPerHa: number;
  wagePool: number;
  labourMode: LabourMode;
};

export const EMPTY_FINANCIAL_SETTINGS: FinancialSettings = {
  seasonStart: CALENDAR_SEASON_START,
  fuelPricePerL: 0,
  fuelLitresPerHa: 0,
  wagePool: 0,
  labourMode: 'pool',
};

const localKey = (farmId: string) => `pufam.financialSeasonStart.${farmId}`;

function nonNegative(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function financialSettingsFromUnknown(raw: unknown): FinancialSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_FINANCIAL_SETTINGS, seasonStart: parseSeasonStart(raw) };
  }
  const data = raw as Record<string, unknown>;
  return {
    seasonStart: parseSeasonStart(data.seasonStart ?? data.financialYearStart),
    fuelPricePerL: nonNegative(data.fuelPricePerL ?? data.defaultFuelPrice),
    fuelLitresPerHa: nonNegative(data.fuelLitresPerHa),
    wagePool: nonNegative(data.wagePool ?? data.defaultLabourRate),
    labourMode: data.labourMode === 'hours' ? 'hours' : 'pool',
  };
}

function readLocal(farmId: string): FinancialSettings {
  if (typeof localStorage === 'undefined') return { ...EMPTY_FINANCIAL_SETTINGS };
  const raw = localStorage.getItem(localKey(farmId));
  if (!raw) return { ...EMPTY_FINANCIAL_SETTINGS };
  try {
    return financialSettingsFromUnknown(JSON.parse(raw));
  } catch {
    return { ...EMPTY_FINANCIAL_SETTINGS, seasonStart: parseSeasonStart(raw) };
  }
}

export async function readFinancialSettings(farmId: string): Promise<FinancialSettings> {
  if (isLocalOnlyFarmSession()) return readLocal(farmId);
  const snap = await getDoc(doc(db, 'farms', farmId, 'settings', 'financial'));
  if (!snap.exists()) return { ...EMPTY_FINANCIAL_SETTINGS };
  return financialSettingsFromUnknown(snap.data());
}

export async function writeFinancialSettings(farmId: string, settings: FinancialSettings): Promise<void> {
  const parsed = financialSettingsFromUnknown(settings);
  if (isLocalOnlyFarmSession()) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(localKey(farmId), JSON.stringify(parsed));
    }
    return;
  }
  const ref = doc(db, 'farms', farmId, 'settings', 'financial');
  const snap = await getDoc(ref);
  const currency =
    snap.exists() && typeof snap.data().currency === 'string' && snap.data().currency
      ? snap.data().currency
      : 'AUD';
  await setDoc(
    ref,
    {
      currency,
      financialYearStart: parsed.seasonStart,
      defaultFuelPrice: parsed.fuelPricePerL,
      fuelLitresPerHa: parsed.fuelLitresPerHa,
      defaultLabourRate: parsed.wagePool,
      labourMode: parsed.labourMode,
    },
    { merge: true }
  );
}
