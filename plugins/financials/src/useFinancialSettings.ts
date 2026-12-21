import { useEffect, useRef, useState } from 'react';
import {
  EMPTY_FINANCIAL_SETTINGS,
  readFinancialSettings,
  writeFinancialSettings,
  type FinancialSettings,
} from './financialSettings';

export function useFinancialSettings(farmId: string | undefined, canEdit: boolean) {
  const [settings, setSettings] = useState<FinancialSettings>(EMPTY_FINANCIAL_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    if (!farmId) return;
    let cancelled = false;
    void readFinancialSettings(farmId)
      .then((value) => {
        if (!cancelled) setSettings(value);
      })
      .catch(() => {
        if (!cancelled) setError('Could not read the financial settings.');
      });
    return () => {
      cancelled = true;
    };
  }, [farmId]);

  const save = async (patch: Partial<FinancialSettings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    if (!farmId || !canEdit) return;
    try {
      await writeFinancialSettings(farmId, next);
      setError(null);
    } catch {
      setError('Could not save the financial settings.');
    }
  };

  return { settings, error, save };
}
