import type { PrescriptionMapDoc } from './prescriptionMapTypes';
import { RX_MAPS_FOLDER } from './prescriptionMapNaming';

/** Drone weed maps are a separate pack. The hand-drawn editor does not open them. */
export function isHandDrawnMap(map: PrescriptionMapDoc): boolean {
  return map.spot !== true;
}

export function isRxLibraryMap(map: PrescriptionMapDoc): boolean {
  if (!isHandDrawnMap(map)) return false;
  if (map.kind !== 'prescription') return false;
  if (!map.folder) return true;
  return map.folder === RX_MAPS_FOLDER;
}

export type RxLibraryGroup = {
  key: string;
  title: string;
  maps: PrescriptionMapDoc[];
};

/** Saved prescriptions, one group per paddock. Maps with no paddock sit last. */
export function groupRxMapsByPaddock(
  maps: PrescriptionMapDoc[],
  paddockName: (id: string) => string
): RxLibraryGroup[] {
  const buckets = new Map<string, PrescriptionMapDoc[]>();
  for (const map of maps) {
    if (!isRxLibraryMap(map)) continue;
    const key = map.paddockId ?? '';
    const list = buckets.get(key) ?? [];
    list.push(map);
    buckets.set(key, list);
  }
  const groups: RxLibraryGroup[] = [];
  for (const [key, list] of buckets) {
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    groups.push({
      key: key || 'none',
      title: key ? paddockName(key) || 'Paddock' : 'No paddock',
      maps: list,
    });
  }
  groups.sort((a, b) => {
    if (a.key === 'none') return 1;
    if (b.key === 'none') return -1;
    return a.title.localeCompare(b.title);
  });
  return groups;
}

export function referenceLibraryMaps(maps: PrescriptionMapDoc[]): PrescriptionMapDoc[] {
  return maps
    .filter((map) => map.kind === 'reference')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
