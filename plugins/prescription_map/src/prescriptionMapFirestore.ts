import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  deleteDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../../../src/firebase';
import {
  PRESCRIPTION_MAPS_COLLECTION,
  type PrescriptionMapDoc,
  type PrescriptionMapKind,
  type PrescriptionZone,
  newMapId,
} from './prescriptionMapTypes';
import { DEFAULT_PRODUCT_UNIT, DEFAULT_RATE_UNIT } from './prescriptionUnits';
import {
  decodePrescriptionMapFromFirestore,
  encodePrescriptionMapForFirestore,
  sanitizePrescriptionMapForFirestore,
} from './prescriptionMapSanitize';

export function emptyPrescriptionMap(
  overrides: Partial<PrescriptionMapDoc> & { name: string }
): PrescriptionMapDoc {
  const now = new Date().toISOString();
  const id = overrides.id ?? newMapId();
  return {
    id,
    name: overrides.name,
    paddockId: overrides.paddockId ?? null,
    kind: overrides.kind ?? 'prescription',
    productLabel: overrides.productLabel ?? '',
    rateUnit: overrides.rateUnit ?? DEFAULT_RATE_UNIT,
    productUnit: overrides.productUnit ?? DEFAULT_PRODUCT_UNIT,
    zones: overrides.zones ?? [],
    traceOverlay: overrides.traceOverlay ?? null,
    createdAt: overrides.createdAt ?? now,
    updatedAt: now,
  };
}

export function subscribePrescriptionMaps(
  farmId: string,
  onData: (maps: PrescriptionMapDoc[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'farms', farmId, PRESCRIPTION_MAPS_COLLECTION),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const maps: PrescriptionMapDoc[] = [];
      snap.forEach((d) => {
        const decoded = decodePrescriptionMapFromFirestore(d.data() as Record<string, unknown>);
        if (!decoded) return;
        maps.push(decoded);
      });
      onData(maps);
    },
    (err) => {
      console.error('[prescription_map] subscribe failed', err);
      onData([]);
    }
  );
}

export async function savePrescriptionMap(
  farmId: string,
  map: PrescriptionMapDoc
): Promise<PrescriptionMapDoc> {
  const updatedAt = new Date().toISOString();
  const inMemory = sanitizePrescriptionMapForFirestore({
    ...map,
    paddockId: map.paddockId ?? null,
    updatedAt,
  });
  const wire = encodePrescriptionMapForFirestore(inMemory);
  await setDoc(doc(db, 'farms', farmId, PRESCRIPTION_MAPS_COLLECTION, map.id), wire);
  return inMemory;
}

export async function deletePrescriptionMap(farmId: string, mapId: string): Promise<void> {
  await deleteDoc(doc(db, 'farms', farmId, PRESCRIPTION_MAPS_COLLECTION, mapId));
}

export function duplicateMapForEdit(
  source: PrescriptionMapDoc,
  name: string,
  kind: PrescriptionMapKind = 'prescription'
): PrescriptionMapDoc {
  const zones: PrescriptionZone[] = source.zones.map((z) => ({
    ...z,
    id: `${z.id}_copy`,
  }));
  return emptyPrescriptionMap({
    name,
    paddockId: source.paddockId,
    kind,
    productLabel: source.productLabel,
    rateUnit: source.rateUnit,
    zones,
  });
}