/**
 * Season budget prices for one commodity.
 * Low, medium, and high dollars per tonne. Yield lives on the paddock plan.
 * Plans/FINANCIALS_AND_INPUTS.md Planning
 */

export type CommodityBudget = {
  id: string;
  season: string;
  commodity: string;
  priceLow?: number;
  priceMid?: number;
  priceHigh?: number;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
};

export function commodityKey(name: string): string {
  return name.trim().toLowerCase();
}

export function commodityBudgetId(season: string, commodity: string): string {
  const slug = commodityKey(commodity).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'commodity';
  return `${season}_${slug}`.slice(0, 99);
}

export function commodityBudgetDocument(row: CommodityBudget): CommodityBudget {
  const doc: CommodityBudget = {
    id: row.id,
    season: row.season,
    commodity: row.commodity.trim(),
    createdAt: row.createdAt,
    createdBy: row.createdBy,
  };
  if (row.priceLow != null) doc.priceLow = row.priceLow;
  if (row.priceMid != null) doc.priceMid = row.priceMid;
  if (row.priceHigh != null) doc.priceHigh = row.priceHigh;
  if (row.updatedAt) doc.updatedAt = row.updatedAt;
  return doc;
}

export function findCommodityBudget(
  rows: CommodityBudget[],
  commodity: string
): CommodityBudget | undefined {
  const key = commodityKey(commodity);
  return rows.find((row) => commodityKey(row.commodity) === key);
}

export function pricesComplete(row: CommodityBudget | undefined): boolean {
  return Boolean(
    row &&
      row.priceLow != null &&
      row.priceMid != null &&
      row.priceHigh != null &&
      row.priceLow >= 0 &&
      row.priceMid >= 0 &&
      row.priceHigh >= 0
  );
}
