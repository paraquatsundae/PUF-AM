import type { DiaryEvent } from './farmDiary';

export type DiaryFilter = 'all' | 'plans' | 'spray' | 'irrigation' | 'nutrition' | 'work';
export type LogTab = 'spray' | 'irrigation' | 'plan';
export type DiaryPageMode = 'timeline' | 'issues';
/** Timeline sections: one paddock each, or one calendar day each. */
export type DiaryArrange = 'paddocks' | 'date';

export type DiarySection = {
  id: string;
  title: string;
  detail: string;
  events: DiaryEvent[];
};

type DiaryBlockRef = { id: string; name?: string; areaHa?: number; cultivar?: string };

export const DIARY_FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'plans', label: 'Plans' },
  { id: 'spray', label: 'Spray' },
  { id: 'irrigation', label: 'Water' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'work', label: 'Work' },
] as const satisfies ReadonlyArray<{ id: DiaryFilter; label: string }>;

export const DIARY_CSV_HEADERS = [
  'Date',
  'Type',
  'Status',
  'Title/Product',
  'Assignee',
  'Amount (MM)',
  'Duration (Mins)',
  'Rate',
  'NPK',
  'Notes',
] as const;

export function todayInputDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diaryEventStatus(event: Pick<DiaryEvent, 'status' | 'type'>): string {
  return event.status ?? (event.type === 'work' ? 'planned' : 'done');
}

export function diaryEventMatchesSearch(event: DiaryEvent, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    event.notes?.toLowerCase().includes(q) ||
    event.agentName?.toLowerCase().includes(q) ||
    event.productName?.toLowerCase().includes(q) ||
    event.title?.toLowerCase().includes(q) ||
    event.assignedToName?.toLowerCase().includes(q) ||
    event.createdByName?.toLowerCase().includes(q) ||
    (event.type === 'spray' && !!event.sprayType?.toLowerCase().includes(q))
  );
}

export function filterDiaryEvents(
  events: DiaryEvent[],
  opts: { filter: DiaryFilter; searchQuery: string; focusBlockId: string | null }
): DiaryEvent[] {
  return events.filter((event) => {
    const status = diaryEventStatus(event);
    const matchesFilter =
      opts.filter === 'all' ||
      (opts.filter === 'plans' && event.type === 'work' && status === 'planned') ||
      (opts.filter === 'work' && event.type === 'work') ||
      (opts.filter !== 'plans' && opts.filter !== 'work' && event.type === opts.filter);
    const matchesSearch = diaryEventMatchesSearch(event, opts.searchQuery);
    const matchesBlock = !opts.focusBlockId || (event.blockId || 'general') === opts.focusBlockId;
    return matchesFilter && matchesSearch && matchesBlock;
  });
}

export function groupEventsByBlock(events: DiaryEvent[]): Record<string, DiaryEvent[]> {
  return events.reduce((acc, event) => {
    const blockId = event.blockId || 'general';
    if (!acc[blockId]) acc[blockId] = [];
    acc[blockId].push(event);
    return acc;
  }, {} as Record<string, DiaryEvent[]>);
}

export function groupEventsByDate(events: DiaryEvent[]): Record<string, DiaryEvent[]> {
  return events.reduce((acc, event) => {
    const date = event.date || 'undated';
    if (!acc[date]) acc[date] = [];
    acc[date].push(event);
    return acc;
  }, {} as Record<string, DiaryEvent[]>);
}

/** Newest day first. Undated rows sit at the end. */
export function sortDiaryDates(grouped: Record<string, DiaryEvent[]>): string[] {
  return Object.keys(grouped).sort((a, b) => {
    if (a === 'undated') return 1;
    if (b === 'undated') return -1;
    return b.localeCompare(a);
  });
}

export function formatDiaryDay(date: string): string {
  if (date === 'undated') return 'No date';
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export type DiaryEventTotals = {
  sprays: number;
  waterMm: number;
  nutrition: number;
  plans: number;
  entries: number;
  lastDate: string | null;
};

/** Column totals for one paddock row in the paddock table. */
export function summarizeDiaryEvents(events: DiaryEvent[]): DiaryEventTotals {
  let sprays = 0;
  let waterMm = 0;
  let nutrition = 0;
  let plans = 0;
  let lastDate: string | null = null;
  for (const event of events) {
    if (event.type === 'spray') sprays += 1;
    if (event.type === 'irrigation') waterMm += event.irrigationAmount ?? 0;
    if (event.type === 'nutrition') nutrition += 1;
    if (event.type === 'work' && (event.status ?? 'planned') === 'planned') plans += 1;
    if (event.date && event.date !== 'undated' && (!lastDate || event.date > lastDate)) lastDate = event.date;
  }
  return { sprays, waterMm, nutrition, plans, entries: events.length, lastDate };
}

function entryCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'entry' : 'entries'}`;
}

function paddockSortName(event: DiaryEvent, blocks: DiaryBlockRef[]): string {
  if (!event.blockId) return '\uffff';
  return blocks.find((block) => block.id === event.blockId)?.name || event.blockId;
}

/** Same-day rows sit together by paddock name so a multi-block spray is easy to scan. */
function sortEventsOnDate(events: DiaryEvent[], blocks: DiaryBlockRef[]): DiaryEvent[] {
  return [...events].sort((a, b) => {
    const byPaddock = paddockSortName(a, blocks).localeCompare(paddockSortName(b, blocks), undefined, {
      numeric: true,
    });
    if (byPaddock !== 0) return byPaddock;
    return a.id.localeCompare(b.id);
  });
}

export function buildDiarySections(
  arrange: DiaryArrange,
  events: DiaryEvent[],
  blocks: DiaryBlockRef[],
  focusBlockId: string | null
): DiarySection[] {
  if (arrange === 'date') {
    const grouped = groupEventsByDate(events);
    return sortDiaryDates(grouped).map((date) => {
      const dayEvents = sortEventsOnDate(grouped[date], blocks);
      const paddocks = new Set(dayEvents.map((event) => event.blockId || 'general')).size;
      return {
        id: `date-${date}`,
        title: formatDiaryDay(date),
        detail: `${entryCountLabel(dayEvents.length)} · ${paddocks} ${paddocks === 1 ? 'paddock' : 'paddocks'}`,
        events: dayEvents,
      };
    });
  }

  const grouped = groupEventsByBlock(events);
  return sortDiaryBlockIds(grouped, focusBlockId, blocks).map((blockId) => {
    const block = blocks.find((item) => item.id === blockId);
    const blockEvents = [...(grouped[blockId] || [])].sort((a, b) => b.date.localeCompare(a.date));
    const count = entryCountLabel(blockEvents.length);
    return {
      id: blockId,
      title: block?.name || 'General / Unassigned',
      detail: block ? `${block.areaHa} ha · ${block.cultivar} · ${count}` : `Farm-wide · ${count}`,
      events: blockEvents,
    };
  });
}

export function sortDiaryBlockIds(
  grouped: Record<string, DiaryEvent[]>,
  focusBlockId: string | null,
  blocks: { id: string; name?: string }[]
): string[] {
  const ids = Object.keys(grouped);
  if (focusBlockId && !ids.includes(focusBlockId)) ids.unshift(focusBlockId);
  return ids.sort((a, b) => {
    if (focusBlockId) {
      if (a === focusBlockId) return -1;
      if (b === focusBlockId) return 1;
    }
    if (a === 'general') return -1;
    if (b === 'general') return 1;
    const blockA = blocks.find((bl) => bl.id === a)?.name || '';
    const blockB = blocks.find((bl) => bl.id === b)?.name || '';
    return blockA.localeCompare(blockB, undefined, { numeric: true });
  });
}

export function diaryEventToCsvRow(e: DiaryEvent): string[] {
  const npk = [
    e.nRate != null ? `N${e.nRate}` : '',
    e.pRate != null ? `P${e.pRate}` : '',
    e.kRate != null ? `K${e.kRate}` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return [
    e.date,
    e.type,
    e.status || (e.type === 'work' ? 'planned' : 'done'),
    e.title || e.productName || e.agentName || (e.type === 'spray' ? e.sprayType : '') || '',
    e.assignedToName || '',
    e.irrigationAmount ? String(e.irrigationAmount) : '',
    e.durationMinutes ? String(e.durationMinutes) : '',
    e.rate != null ? `${e.rate}${e.rateUnit ? ` ${e.rateUnit}` : ''}` : '',
    npk,
    e.notes || '',
  ];
}

export function diaryEventsToCsv(events: DiaryEvent[]): string {
  return [
    DIARY_CSV_HEADERS.join(','),
    ...events.map((e) => diaryEventToCsvRow(e).map((cell) => `"${cell}"`).join(',')),
  ].join('\n');
}

export function downloadDiaryCsv(events: DiaryEvent[], now = new Date()): void {
  const csvContent = diaryEventsToCsv(events);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `farm_log_export_${todayInputDate(now)}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
