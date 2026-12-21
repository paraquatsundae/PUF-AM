/** Saved drone maps stay out of the hand-drawn Rx_maps library. */
export const WEED_RX_FOLDER = 'Weed_rx' as const;

/** Ground-area bands. maxM2 is exclusive; null means no upper bound. */

export type WeedBand = {
  id: string;
  label: string;
  minM2: number;
  maxM2: number | null;
  rate: number;
};

export const DEFAULT_WEED_BANDS: WeedBand[] = [
  { id: 'b1', label: 'Band 1', minM2: 0, maxM2: 0.02, rate: 30 },
  { id: 'b2', label: 'Band 2', minM2: 0.02, maxM2: 0.05, rate: 60 },
  { id: 'b3', label: 'Band 3', minM2: 0.05, maxM2: null, rate: 90 },
];

export function bandForArea(areaM2: number, bands: WeedBand[]): WeedBand | null {
  if (!Number.isFinite(areaM2) || areaM2 < 0) return null;
  const ordered = [...bands].sort((a, b) => a.minM2 - b.minM2);
  for (const band of ordered) {
    if (areaM2 < band.minM2) continue;
    if (band.maxM2 == null || areaM2 < band.maxM2) return band;
  }
  return null;
}
