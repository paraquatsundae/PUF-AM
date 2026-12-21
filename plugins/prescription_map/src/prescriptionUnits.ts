/** Application rate is always per hectare; totals use the product amount unit. */
export type ProductAmountUnit = 'L' | 'kg' | 't';

export const PRODUCT_AMOUNT_UNITS: ProductAmountUnit[] = ['L', 'kg', 't'];

export const RATE_UNIT_OPTIONS = [
  { value: 'L/ha', product: 'L' as const },
  { value: 'kg/ha', product: 'kg' as const },
  { value: 't/ha', product: 't' as const },
] as const;

export const DEFAULT_RATE_UNIT = 'kg/ha';
export const DEFAULT_PRODUCT_UNIT: ProductAmountUnit = 'kg';

export function parseRateNumerator(rateUnit: string): ProductAmountUnit | null {
  const raw = rateUnit.trim().toLowerCase().replace(/\/ha$/, '').replace(/\s+/g, '');
  if (raw === 'l' || raw === 'litre' || raw === 'litres' || raw === 'liter' || raw === 'liters') {
    return 'L';
  }
  if (raw === 'kg' || raw === 'kilogram' || raw === 'kilograms') return 'kg';
  if (raw === 't' || raw === 'tonne' || raw === 'tonnes' || raw === 'ton' || raw === 'tons') {
    return 't';
  }
  return null;
}

export function productUnitFromRateUnit(rateUnit: string): ProductAmountUnit {
  return parseRateNumerator(rateUnit) ?? DEFAULT_PRODUCT_UNIT;
}

export function convertProductAmount(
  amountInRateNumerator: number,
  from: ProductAmountUnit,
  to: ProductAmountUnit
): number | null {
  if (!Number.isFinite(amountInRateNumerator)) return null;
  if (from === to) return amountInRateNumerator;
  if (from === 'kg' && to === 't') return amountInRateNumerator / 1000;
  if (from === 't' && to === 'kg') return amountInRateNumerator * 1000;
  return null;
}

/** Total product for a zone: rate (per ha) × area (ha), shown in `productUnit`. */
export function zoneProductTotal(
  ratePerHa: number,
  areaHa: number,
  rateUnit: string,
  productUnit: ProductAmountUnit
): number | null {
  if (!Number.isFinite(ratePerHa) || !Number.isFinite(areaHa) || areaHa <= 0) return null;
  const raw = ratePerHa * areaHa;
  const numer = parseRateNumerator(rateUnit);
  if (!numer) {
    return Number(raw.toFixed(2));
  }
  const converted = convertProductAmount(raw, numer, productUnit);
  if (converted == null) return null;
  return Number(converted.toFixed(2));
}

export function formatProductAmount(value: number, unit: ProductAmountUnit): string {
  return `${value} ${unit}`;
}

export function totalColumnHeading(productName: string, productUnit: ProductAmountUnit): string {
  const base = productName.trim() ? `${productName.trim()} total` : 'Product total';
  return `${base} (${productUnit})`;
}