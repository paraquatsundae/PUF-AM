/**
 * Product library: farms/{farmId}/inventory/{id}.
 * Workshop mode keeps the same list locally.
 */
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../../../src/firebase';
import { isLocalOnlyFarmSession } from '../../../src/lib/workshopMode';
import { inventoryDocument, libraryProductFromUnknown, type LibraryProduct } from './productLibrary';

const localKey = (farmId: string) => `pufam.productLibrary.${farmId}`;

function readLocal(farmId: string): LibraryProduct[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(localKey(farmId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LibraryProduct[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(farmId: string, rows: LibraryProduct[]) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(localKey(farmId), JSON.stringify(rows));
}

export async function listLibraryProducts(farmId: string): Promise<LibraryProduct[]> {
  if (isLocalOnlyFarmSession()) return readLocal(farmId);
  const snap = await getDocs(collection(db, 'farms', farmId, 'inventory'));
  return snap.docs
    .map((row) => libraryProductFromUnknown(row.id, row.data() as Record<string, unknown>))
    .filter((row): row is LibraryProduct => row != null)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveLibraryProduct(farmId: string, product: LibraryProduct): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    const all = readLocal(farmId).filter((row) => row.id !== product.id);
    writeLocal(farmId, [...all, product].sort((a, b) => a.name.localeCompare(b.name)));
    return;
  }
  await setDoc(doc(db, 'farms', farmId, 'inventory', product.id), inventoryDocument(product));
}

export async function deleteLibraryProduct(farmId: string, id: string): Promise<void> {
  if (isLocalOnlyFarmSession()) {
    writeLocal(
      farmId,
      readLocal(farmId).filter((row) => row.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'farms', farmId, 'inventory', id));
}
