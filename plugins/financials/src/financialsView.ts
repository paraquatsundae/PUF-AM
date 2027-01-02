export type FinancialTx = {
  id: string;
  date: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  blockId?: string;
  createdAt?: string;
  createdBy?: string;
};

export type FinancialBlockRow = {
  key: string;
  name: string;
  areaHa: number;
  inputs: number;
  revenue: number;
};

export function money(n: number) {
  return n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 });
}

export function moneyExact(n: number) {
  return n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: 2 });
}

/** Dollars per hectare. Blank when the row has no area, including whole-farm lines. */
export function amountPerHa(amount: number, areaHa: number): number | null {
  if (!(areaHa > 0)) return null;
  return amount / areaHa;
}

/** Calendar year. Anything else is a crop season named for the year it ends. */
export const CALENDAR_SEASON_START = '01-01';

const MONTH_LENGTHS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** `MM-DD`, or 1 January when the stored value is missing or not a real day. */
export function parseSeasonStart(raw: unknown): string {
  if (typeof raw !== 'string') return CALENDAR_SEASON_START;
  const match = raw.trim().match(/^(\d{2})-(\d{2})$/);
  if (!match) return CALENDAR_SEASON_START;
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > MONTH_LENGTHS[month]) {
    return CALENDAR_SEASON_START;
  }
  return `${match[1]}-${match[2]}`;
}

/**
 * Season label for a `YYYY-MM-DD` date.
 * Start `11-01` puts 15 Nov 2025 in season 2026, and 1 Jan keeps the calendar year.
 */
export function seasonForDate(isoDate: string, start: unknown): number | null {
  const year = Number(isoDate?.slice(0, 4));
  const monthDay = isoDate?.slice(5, 10);
  if (!year || !/^\d{2}-\d{2}$/.test(monthDay || '')) return null;
  const startMd = parseSeasonStart(start);
  if (startMd === CALENDAR_SEASON_START) return year;
  return monthDay >= startMd ? year + 1 : year;
}

/** Inclusive first and last day of a season. */
export function seasonWindow(season: number, start: unknown): { from: string; to: string } {
  const startMd = parseSeasonStart(start);
  if (startMd === CALENDAR_SEASON_START) {
    return { from: `${season}-01-01`, to: `${season}-12-31` };
  }
  const from = `${season - 1}-${startMd}`;
  const month = Number(startMd.slice(0, 2));
  const day = Number(startMd.slice(3, 5));
  const end = new Date(Date.UTC(season, month - 1, day));
  end.setUTCDate(end.getUTCDate() - 1);
  return { from, to: end.toISOString().slice(0, 10) };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatSeasonDay(isoDate: string): string {
  const year = Number(isoDate.slice(0, 4));
  const month = Number(isoDate.slice(5, 7));
  const day = Number(isoDate.slice(8, 10));
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

export function financialSeasonOptions(
  transactions: FinancialTx[],
  start: unknown,
  todayIso: string
): number[] {
  const current = seasonForDate(todayIso, start) ?? Number(todayIso.slice(0, 4));
  const seasons = new Set<number>([current + 1, current, current - 1, current - 2]);
  transactions.forEach((t) => {
    const season = seasonForDate(t.date, start);
    if (season) seasons.add(season);
  });
  return Array.from(seasons).sort((a, b) => b - a);
}

export function financialYearOptions(transactions: FinancialTx[], currentYear: number): number[] {
  return financialSeasonOptions(transactions, CALENDAR_SEASON_START, `${currentYear}-06-15`);
}

export function financialsForSeason(
  transactions: FinancialTx[],
  season: number,
  start: unknown
): FinancialTx[] {
  return transactions.filter((t) => seasonForDate(t.date, start) === season);
}

export function financialsForYear(transactions: FinancialTx[], year: number): FinancialTx[] {
  return financialsForSeason(transactions, year, CALENDAR_SEASON_START);
}

export function financialTotals(yearTxs: FinancialTx[]) {
  let inputs = 0;
  let revenue = 0;
  for (const t of yearTxs) {
    const amt = Number(t.amount) || 0;
    if (t.type === 'income') revenue += amt;
    else inputs += amt;
  }
  return { inputs, revenue, margin: revenue - inputs };
}

export function financialBlockRows(
  yearTxs: FinancialTx[],
  blocks: { id: string; name?: string; areaHa?: number }[]
): FinancialBlockRow[] {
  const map = new Map<string, FinancialBlockRow>();

  for (const b of blocks) {
    map.set(b.id, {
      key: b.id,
      name: b.name || b.id,
      areaHa: b.areaHa || 0,
      inputs: 0,
      revenue: 0,
    });
  }
  map.set('__unallocated__', {
    key: '__unallocated__',
    name: 'Whole farm / unallocated',
    areaHa: 0,
    inputs: 0,
    revenue: 0,
  });

  for (const t of yearTxs) {
    const key = t.blockId && map.has(t.blockId) ? t.blockId : '__unallocated__';
    const row = map.get(key)!;
    const amt = Number(t.amount) || 0;
    if (t.type === 'income') row.revenue += amt;
    else row.inputs += amt;
  }

  return Array.from(map.values())
    .filter((r) => r.key !== '__unallocated__' || r.inputs > 0 || r.revenue > 0 || blocks.length === 0)
    .sort((a, b) => {
      if (a.key === '__unallocated__') return 1;
      if (b.key === '__unallocated__') return -1;
      return a.name.localeCompare(b.name);
    });
}
