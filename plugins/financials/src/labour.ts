/**
 * Advanced labour: hours on a block for one operation, priced at the operator's rate.
 * The line keeps the rate it was logged at. It is overhead, not a transaction.
 * Plans/FINANCIALS_AND_INPUTS.md Phase 4
 */

export type LabourOperator = {
  id: string;
  name: string;
  ratePerHour: number;
  createdAt: string;
  createdBy: string;
};

export type LabourEntry = {
  id: string;
  season: string;
  blockId: string;
  operation: string;
  operatorId: string;
  operatorName: string;
  ratePerHour: number;
  hours: number;
  createdAt: string;
  createdBy: string;
};

export type LabourLine = {
  id: string;
  operation: string;
  operatorName: string;
  hours: number;
  ratePerHour: number;
  cost: number;
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function labourCost(hours: number, ratePerHour: number): number {
  const h = Number(hours) || 0;
  const rate = Number(ratePerHour) || 0;
  if (!(h > 0) || !(rate >= 0)) return 0;
  return round2(h * rate);
}

export function labourByBlock(entries: LabourEntry[]): Map<string, LabourLine[]> {
  const byBlock = new Map<string, LabourLine[]>();
  for (const entry of entries) {
    const hours = Number(entry.hours) || 0;
    if (!(hours > 0) || !entry.blockId) continue;
    const line: LabourLine = {
      id: entry.id,
      operation: entry.operation,
      operatorName: entry.operatorName,
      hours: round2(hours),
      ratePerHour: round2(Number(entry.ratePerHour) || 0),
      cost: labourCost(hours, entry.ratePerHour),
    };
    const rows = byBlock.get(entry.blockId) ?? [];
    rows.push(line);
    byBlock.set(entry.blockId, rows);
  }
  return byBlock;
}
