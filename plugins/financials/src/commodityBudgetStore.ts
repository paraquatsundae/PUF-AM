/**
 * Commodity budget prices: farms/{farmId}/commodity_budgets/{id}.
 * Workshop mode keeps the same list locally.
 */
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from '../../../src/firebase';
import { isLocalOnlyFarmSession } from '../../../src/lib/workshopMode';
import { commodityBudgetDocument, type CommodityBudget } from './commodityBudget';

const localKey = (farmId: string) => `pufam.commodityBudgets.${farmId}`;

function readLocal(farmId: string): CommodityBudget[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(localKey(farmId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CommodityBudget[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(farmId: string, rows: CommodityBudget[]) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(localKey(farmId), JSON.stringify(rows));
}

export async function listCommodityBudgets(farmId: string, season: string): Promise<CommodityBudget[]> {
  if (isLocalOnlyFarmSession()) return readLocal(farmId).filter((row) => row.season === season);
  const snap = await getDocs(
    query(collection(db, 'farms', farmId, 'commodity_budgets'), where('season', '==', season))
  );
  return snap.docs.map((row) => ({ id: row.id, ...row.data() }) as CommodityBudget);
}

export async function saveCommodityBudget(farmId: string, row: CommodityBudget): Promise<void> {
  const docRow = commodityBudgetDocument(row);
  if (isLocalOnlyFarmSession()) {
    const all = readLocal(farmId).filter((item) => item.id !== docRow.id);
    writeLocal(farmId, [...all, docRow]);
    return;
  }
  await setDoc(doc(db, 'farms', farmId, 'commodity_budgets', docRow.id), docRow);
}

export async function deleteCommodityBudget(farmId: string, id: string): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    writeLocal(
      farmId,
      readLocal(farmId).filter((row) => row.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'farms', farmId, 'commodity_budgets', id));
}
