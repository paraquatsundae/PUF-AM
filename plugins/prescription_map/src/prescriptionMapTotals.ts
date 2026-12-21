import type { PrescriptionZone } from './prescriptionMapTypes';
import { zoneAreaHa } from './prescriptionMapGeometry';
import type { ProductAmountUnit } from './prescriptionUnits';
import { zoneProductTotal } from './prescriptionUnits';

export type ZoneRowTotal = {
  zoneId: string;
  label: string;
  areaHa: number;
  rate: number | null;
  productAmount: number | null;
  colorStroke: string;
  colorFill: string;
};

export type PaddockTotals = {
  rows: ZoneRowTotal[];
  totalAreaHa: number;
  totalProduct: number | null;
  averageRate: number | null;
  productUnit: ProductAmountUnit;
};

export function computePaddockTotals(
  zones: PrescriptionZone[],
  rateUnit: string,
  productUnit: ProductAmountUnit
): PaddockTotals {
  const rows: ZoneRowTotal[] = zones.map((z) => {
    const areaHa = zoneAreaHa(z.geojson);
    const rate = typeof z.rate === 'number' && Number.isFinite(z.rate) ? z.rate : null;
    const productAmount =
      rate != null ? zoneProductTotal(rate, areaHa, rateUnit, productUnit) : null;
    return {
      zoneId: z.id,
      label: z.label,
      areaHa,
      rate,
      productAmount,
      colorStroke: z.color?.stroke ?? '#64748b',
      colorFill: z.color?.fill ?? '#94a3b8',
    };
  });

  const totalAreaHa = Number(rows.reduce((sum, r) => sum + r.areaHa, 0).toFixed(3));
  const rated = rows.filter((r) => r.rate != null && r.productAmount != null);
  const totalProduct =
    rated.length > 0
      ? Number(rated.reduce((sum, r) => sum + (r.productAmount ?? 0), 0).toFixed(2))
      : null;
  const weighted =
    rated.length > 0 && totalAreaHa > 0
      ? rated.reduce((sum, r) => sum + (r.rate ?? 0) * r.areaHa, 0) / totalAreaHa
      : null;
  const averageRate = weighted != null ? Number(weighted.toFixed(2)) : null;

  return { rows, totalAreaHa, totalProduct, averageRate, productUnit };
}