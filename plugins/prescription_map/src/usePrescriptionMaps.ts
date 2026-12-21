import { useEffect, useState } from 'react';
import type { PrescriptionMapDoc } from './prescriptionMapTypes';
import { subscribePrescriptionMaps } from './prescriptionMapFirestore';

export function usePrescriptionMaps(farmId: string | undefined) {
  const [maps, setMaps] = useState<PrescriptionMapDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!farmId) {
      setMaps([]);
      setLoading(false);
      return;
    }
    setMaps([]);
    setLoading(true);
    const unsub = subscribePrescriptionMaps(farmId, (next) => {
      setMaps(next);
      setLoading(false);
    });
    return () => unsub();
  }, [farmId]);

  return { maps, loading };
}