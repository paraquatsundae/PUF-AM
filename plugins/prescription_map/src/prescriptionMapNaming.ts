/** Saved prescription maps live under this folder label (farm cloud library). */
export const RX_MAPS_FOLDER = 'Rx_maps' as const;

export function slugForRxMapName(part: string): string {
  return part
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

/** e.g. block_18_summer_knockdown_04122026 (dd/mm/yyyy → ddmmyyyy) */
export function defaultRxMapName(
  paddockName: string,
  productName: string,
  at: Date = new Date()
): string {
  const paddock = slugForRxMapName(paddockName || 'paddock') || 'paddock';
  const product = slugForRxMapName(productName || 'product') || 'product';
  const dd = String(at.getDate()).padStart(2, '0');
  const mm = String(at.getMonth() + 1).padStart(2, '0');
  const yyyy = String(at.getFullYear());
  return `${paddock}_${product}_${dd}${mm}${yyyy}`;
}

export function rxMapZipFilename(mapName: string): string {
  const base = mapName.replace(/[^\w.-]+/g, '_').slice(0, 80) || 'prescription';
  return `${RX_MAPS_FOLDER}/${base}.zip`;
}