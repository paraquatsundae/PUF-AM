/**
 * Crop plans: farms/{farmId}/crop_plans/{id}.
 * Workshop mode keeps the same list locally.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 2
 */
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from '../../../src/firebase';
import { isLocalOnlyFarmSession } from '../../../src/lib/workshopMode';
import { cropPlanDocument, type CropPlan } from './cropPlan';

const localKey = (farmId: string) => `pufam.cropPlans.${farmId}`;

function readLocal(farmId: string): CropPlan[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(localKey(farmId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CropPlan[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(farmId: string, plans: CropPlan[]) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(localKey(farmId), JSON.stringify(plans));
}

export async function listCropPlans(farmId: string, season: string): Promise<CropPlan[]> {
  if (isLocalOnlyFarmSession()) {
    return readLocal(farmId).filter((plan) => plan.season === season);
  }
  const snap = await getDocs(
    query(collection(db, 'farms', farmId, 'crop_plans'), where('season', '==', season))
  );
  return snap.docs.map((row) => ({ id: row.id, ...row.data() }) as CropPlan);
}

export async function saveCropPlan(farmId: string, plan: CropPlan): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    const all = readLocal(farmId).filter((row) => row.id !== plan.id);
    writeLocal(farmId, [...all, cropPlanDocument(plan)]);
    return;
  }
  await setDoc(doc(db, 'farms', farmId, 'crop_plans', plan.id), cropPlanDocument(plan));
}

export async function deleteCropPlan(farmId: string, planId: string): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    writeLocal(
      farmId,
      readLocal(farmId).filter((plan) => plan.id !== planId)
    );
    return;
  }
  await deleteDoc(doc(db, 'farms', farmId, 'crop_plans', planId));
}
