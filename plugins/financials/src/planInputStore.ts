/**
 * Planned inputs: farms/{farmId}/plan_inputs/{id}.
 * Workshop mode keeps the same list locally. Not the cash book.
 */
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from '../../../src/firebase';
import { isLocalOnlyFarmSession } from '../../../src/lib/workshopMode';
import { planInputDocument, type PlanInput } from './planInput';

const localKey = (farmId: string) => `pufam.planInputs.${farmId}`;

function readLocal(farmId: string): PlanInput[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(localKey(farmId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PlanInput[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(farmId: string, rows: PlanInput[]) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(localKey(farmId), JSON.stringify(rows));
}

export async function listPlanInputs(farmId: string, season: string): Promise<PlanInput[]> {
  if (isLocalOnlyFarmSession()) return readLocal(farmId).filter((row) => row.season === season);
  const snap = await getDocs(
    query(collection(db, 'farms', farmId, 'plan_inputs'), where('season', '==', season))
  );
  return snap.docs.map((row) => ({ id: row.id, ...row.data() }) as PlanInput);
}

export async function savePlanInput(farmId: string, row: PlanInput): Promise<void> {
  const docRow = planInputDocument(row);
  if (isLocalOnlyFarmSession()) {
    const all = readLocal(farmId).filter((item) => item.id !== docRow.id);
    writeLocal(farmId, [...all, docRow]);
    return;
  }
  await setDoc(doc(db, 'farms', farmId, 'plan_inputs', docRow.id), docRow);
}

export async function deletePlanInput(farmId: string, id: string): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    writeLocal(
      farmId,
      readLocal(farmId).filter((row) => row.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'farms', farmId, 'plan_inputs', id));
}

export async function deletePlanInputsForCrop(farmId: string, cropPlanId: string): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    writeLocal(
      farmId,
      readLocal(farmId).filter((row) => row.cropPlanId !== cropPlanId)
    );
    return;
  }
  const snap = await getDocs(
    query(collection(db, 'farms', farmId, 'plan_inputs'), where('cropPlanId', '==', cropPlanId))
  );
  await Promise.all(snap.docs.map((row) => deleteDoc(row.ref)));
}
