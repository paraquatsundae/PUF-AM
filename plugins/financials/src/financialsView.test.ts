import { describe, expect, it } from 'vitest';
import {
  amountPerHa,
  financialBlockRows,
  financialsForSeason,
  financialsForYear,
  financialTotals,
  financialYearOptions,
  seasonForDate,
  seasonWindow,
  type FinancialTx,
} from './financialsView';

function tx(partial: Partial<FinancialTx> & Pick<FinancialTx, 'id' | 'date' | 'type' | 'amount'>): FinancialTx {
  return {
    category: 'other',
    description: '',
    ...partial,
  };
}

describe('financialsView', () => {
  it('keeps current and prior years plus years present on rows', () => {
    const rows = [
      tx({ id: '1', date: '2024-01-01', type: 'expense', amount: 1 }),
      tx({ id: '2', date: '2021-06-01', type: 'income', amount: 2 }),
    ];
    expect(financialYearOptions(rows, 2026)).toEqual([2027, 2026, 2025, 2024, 2021]);
  });

  it('filters a year and totals income vs expense', () => {
    const rows = [
      tx({ id: '1', date: '2026-01-01', type: 'income', amount: 100 }),
      tx({ id: '2', date: '2026-02-01', type: 'expense', amount: 40 }),
      tx({ id: '3', date: '2025-02-01', type: 'expense', amount: 9 }),
    ];
    const year = financialsForYear(rows, 2026);
    expect(year.map((t) => t.id)).toEqual(['1', '2']);
    expect(financialTotals(year)).toEqual({ inputs: 40, revenue: 100, margin: 60 });
  });

  it('rolls unallocated txs onto the whole-farm row', () => {
    const rows = financialBlockRows(
      [tx({ id: '1', date: '2026-01-01', type: 'expense', amount: 10, description: 'fuel' })],
      [{ id: 'b1', name: 'North', areaHa: 2 }]
    );
    expect(rows.find((r) => r.key === '__unallocated__')?.inputs).toBe(10);
    expect(rows.find((r) => r.key === 'b1')?.name).toBe('North');
  });

  it('divides a block by its hectares and leaves a whole-farm line blank', () => {
    const rows = financialBlockRows(
      [
        tx({ id: '1', date: '2026-01-01', type: 'expense', amount: 1000, blockId: 'b1' }),
        tx({ id: '2', date: '2026-01-01', type: 'income', amount: 2500, blockId: 'b1' }),
        tx({ id: '3', date: '2026-01-01', type: 'expense', amount: 50 }),
      ],
      [{ id: 'b1', name: 'North', areaHa: 100 }]
    );
    const north = rows.find((r) => r.key === 'b1')!;
    expect(amountPerHa(north.inputs, north.areaHa)).toBe(10);
    expect(amountPerHa(north.revenue, north.areaHa)).toBe(25);
    expect(amountPerHa(north.revenue - north.inputs, north.areaHa)).toBe(15);
    const whole = rows.find((r) => r.key === '__unallocated__')!;
    expect(amountPerHa(whole.inputs, whole.areaHa)).toBeNull();
  });

  it('puts 15 Nov 2025 in season 2026 when the year starts on 1 Nov', () => {
    expect(seasonForDate('2025-11-15', '11-01')).toBe(2026);
    expect(seasonForDate('2026-10-31', '11-01')).toBe(2026);
    expect(seasonForDate('2026-11-01', '11-01')).toBe(2027);
    expect(seasonWindow(2026, '11-01')).toEqual({ from: '2025-11-01', to: '2026-10-31' });
    const rows = [
      tx({ id: 'nov', date: '2025-11-15', type: 'expense', amount: 1 }),
      tx({ id: 'jan', date: '2026-01-02', type: 'expense', amount: 1 }),
      tx({ id: 'next', date: '2026-11-01', type: 'expense', amount: 1 }),
    ];
    expect(financialsForSeason(rows, 2026, '11-01').map((t) => t.id)).toEqual(['nov', 'jan']);
  });

  it('keeps 15 Nov 2025 in 2025 when the year starts on 1 Jan', () => {
    expect(seasonForDate('2025-11-15', '01-01')).toBe(2025);
    expect(seasonForDate('2025-11-15', '')).toBe(2025);
    expect(seasonWindow(2025, '01-01')).toEqual({ from: '2025-01-01', to: '2025-12-31' });
  });
});
