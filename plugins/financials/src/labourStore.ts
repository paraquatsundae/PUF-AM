/**
 * Labour operators and hour lines.
 * farms/{farmId}/labour_operators/{id}
 * farms/{farmId}/labour_entries/{id}
 * Workshop mode keeps the same lists locally.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 4
 */
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from '../../../src/firebase';
import { isLocalOnlyFarmSession } from '../../../src/lib/workshopMode';
import type { LabourEntry, LabourOperator } from './labour';

const operatorsKey = (farmId: string) => `pufam.labourOperators.${farmId}`;
const entriesKey = (farmId: string) => `pufam.labourEntries.${farmId}`;

function readList<T>(key: string): T[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, rows: T[]) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(rows));
}

export async function listLabourOperators(farmId: string): Promise<LabourOperator[]> {
  if (isLocalOnlyFarmSession()) return readList<LabourOperator>(operatorsKey(farmId));
  const snap = await getDocs(collection(db, 'farms', farmId, 'labour_operators'));
  return snap.docs.map((row) => ({ id: row.id, ...row.data() }) as LabourOperator);
}

export async function saveLabourOperator(farmId: string, operator: LabourOperator): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    const all = readList<LabourOperator>(operatorsKey(farmId)).filter((row) => row.id !== operator.id);
    writeList(operatorsKey(farmId), [...all, operator]);
    return;
  }
  await setDoc(doc(db, 'farms', farmId, 'labour_operators', operator.id), operator);
}

export async function deleteLabourOperator(farmId: string, operatorId: string): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    writeList(
      operatorsKey(farmId),
      readList<LabourOperator>(operatorsKey(farmId)).filter((row) => row.id !== operatorId)
    );
    return;
  }
  await deleteDoc(doc(db, 'farms', farmId, 'labour_operators', operatorId));
}

export async function listLabourEntries(farmId: string, season: string): Promise<LabourEntry[]> {
  if (isLocalOnlyFarmSession()) {
    return readList<LabourEntry>(entriesKey(farmId)).filter((row) => row.season === season);
  }
  const snap = await getDocs(
    query(collection(db, 'farms', farmId, 'labour_entries'), where('season', '==', season))
  );
  return snap.docs.map((row) => ({ id: row.id, ...row.data() }) as LabourEntry);
}

export async function saveLabourEntry(farmId: string, entry: LabourEntry): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    const all = readList<LabourEntry>(entriesKey(farmId)).filter((row) => row.id !== entry.id);
    writeList(entriesKey(farmId), [...all, entry]);
    return;
  }
  await setDoc(doc(db, 'farms', farmId, 'labour_entries', entry.id), entry);
}

export async function deleteLabourEntry(farmId: string, entryId: string): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    writeList(
      entriesKey(farmId),
      readList<LabourEntry>(entriesKey(farmId)).filter((row) => row.id !== entryId)
    );
    return;
  }
  await deleteDoc(doc(db, 'farms', farmId, 'labour_entries', entryId));
}
