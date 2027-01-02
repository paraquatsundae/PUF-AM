/**
 * Product library rows on farms/{farmId}/inventory.
 * Planning reads name, unit, and price. Old orchard spray rows still load.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 3 and Planning
 */

export const PRODUCT_KINDS = ['seed', 'fertiliser', 'chemical'] as const;
export const PRODUCT_UNITS = ['kg', 't', 'g', 'L', 'mL'] as const;

export type ProductKind = (typeof PRODUCT_KINDS)[number];
export type ProductUnit = (typeof PRODUCT_UNITS)[number];

export type LibraryProduct = {
  id: string;
  name: string;
  kind: ProductKind;
  unit: ProductUnit;
  price: number;
  activeIngredient?: string;
  updatedAt: string;
};

const KIND_TO_TYPE: Record<ProductKind, string> = {
  seed: 'Seed',
  fertiliser: 'Fertiliser',
  chemical: 'Herbicide',
};

export function kindFromInventoryType(type: unknown): ProductKind {
  const value = String(type || '');
  if (value === 'Seed' || value === 'seed') return 'seed';
  if (value === 'Fertiliser' || value === 'fertiliser') return 'fertiliser';
  return 'chemical';
}

export function unitFromInventory(unit: unknown): ProductUnit {
  const value = String(unit || '');
  if ((PRODUCT_UNITS as readonly string[]).includes(value)) return value as ProductUnit;
  if (value === 'Litres' || value === 'litre') return 'L';
  return 'kg';
}

export function libraryProductFromUnknown(id: string, raw: Record<string, unknown>): LibraryProduct | null {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return null;
  const priceRaw = raw.price ?? raw.unitCost;
  const price = typeof priceRaw === 'number' ? priceRaw : Number(priceRaw);
  return {
    id,
    name,
    kind: (PRODUCT_KINDS as readonly string[]).includes(String(raw.kind))
      ? (raw.kind as ProductKind)
      : kindFromInventoryType(raw.type),
    unit: unitFromInventory(raw.unit),
    price: Number.isFinite(price) && price >= 0 ? price : 0,
    activeIngredient: typeof raw.activeIngredient === 'string' ? raw.activeIngredient : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

/** Firestore inventory document. Old required fields stay so existing rules and rows keep working. */
export function inventoryDocument(product: LibraryProduct): Record<string, unknown> {
  const doc: Record<string, unknown> = {
    id: product.id,
    name: product.name.trim(),
    type: KIND_TO_TYPE[product.kind],
    category: 'Conventional',
    quantity: 0,
    unit: product.unit,
    unitCost: product.price,
    kind: product.kind,
    price: product.price,
    updatedAt: product.updatedAt,
  };
  if (product.activeIngredient?.trim()) doc.activeIngredient = product.activeIngredient.trim();
  return doc;
}

export function defaultRateUnit(unit: ProductUnit): `${ProductUnit}/ha` {
  return `${unit}/ha`;
}
