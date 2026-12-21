import { describe, expect, it } from 'vitest';
import type { DiaryEvent } from './farmDiary';
import {
  diaryEventStatus,
  diaryEventsToCsv,
  filterDiaryEvents,
  groupEventsByBlock,
  buildDiarySections,
  sortDiaryBlockIds,
  summarizeDiaryEvents,
  todayInputDate,
} from './farmDiaryView';

function ev(partial: Partial<DiaryEvent> & Pick<DiaryEvent, 'id' | 'date' | 'type'>): DiaryEvent {
  return partial as DiaryEvent;
}

describe('farmDiaryView', () => {
  it('formats a local calendar date for inputs and CSV names', () => {
    expect(todayInputDate(new Date(2026, 7, 27))).toBe('2026-08-27');
  });

  it('defaults work to planned and other types to done', () => {
    expect(diaryEventStatus({ type: 'work' })).toBe('planned');
    expect(diaryEventStatus({ type: 'spray' })).toBe('done');
    expect(diaryEventStatus({ type: 'work', status: 'done' })).toBe('done');
  });

  it('filters by type, planned-only, search, and focused block', () => {
    const events = [
      ev({ id: '1', date: '2026-08-01', type: 'work', status: 'planned', title: 'Fix drip', blockId: 'b1' }),
      ev({ id: '2', date: '2026-08-02', type: 'work', status: 'done', title: 'Fixed drip', blockId: 'b1' }),
      ev({ id: '3', date: '2026-08-03', type: 'spray', sprayType: 'chem', agentName: 'Copper', blockId: 'b2' }),
      ev({ id: '4', date: '2026-08-04', type: 'irrigation', irrigationAmount: 8, notes: 'overnight' }),
    ];

    expect(filterDiaryEvents(events, { filter: 'plans', searchQuery: '', focusBlockId: null }).map((e) => e.id)).toEqual([
      '1',
    ]);
    expect(filterDiaryEvents(events, { filter: 'work', searchQuery: '', focusBlockId: null }).map((e) => e.id)).toEqual([
      '1',
      '2',
    ]);
    expect(filterDiaryEvents(events, { filter: 'spray', searchQuery: 'copper', focusBlockId: null }).map((e) => e.id)).toEqual([
      '3',
    ]);
    expect(filterDiaryEvents(events, { filter: 'all', searchQuery: '', focusBlockId: 'b1' }).map((e) => e.id)).toEqual([
      '1',
      '2',
    ]);
  });

  it('groups by block and sorts focus, then general, then name', () => {
    const grouped = groupEventsByBlock([
      ev({ id: '1', date: '2026-08-01', type: 'spray', blockId: 'north' }),
      ev({ id: '2', date: '2026-08-02', type: 'work' }),
      ev({ id: '3', date: '2026-08-03', type: 'spray', blockId: 'south' }),
    ]);
    expect(Object.keys(grouped)).toEqual(['north', 'general', 'south']);

    const blocks = [
      { id: 'south', name: 'South' },
      { id: 'north', name: 'North' },
    ];
    expect(sortDiaryBlockIds(grouped, null, blocks)).toEqual(['general', 'north', 'south']);
    expect(sortDiaryBlockIds(grouped, 'south', blocks)).toEqual(['south', 'general', 'north']);
    expect(sortDiaryBlockIds({}, 'empty', blocks)).toEqual(['empty']);
  });

  it('groups a day together so every paddock on that date is in one section', () => {
    const events = [
      ev({ id: 'a', date: '2026-10-02', type: 'spray', blockId: 'b14' }),
      ev({ id: 'b', date: '2026-10-01', type: 'spray', blockId: 'b9' }),
      ev({ id: 'c', date: '2026-10-02', type: 'spray', blockId: 'b3' }),
      ev({ id: 'd', date: '2026-10-02', type: 'irrigation', blockId: 'b14' }),
      ev({ id: 'e', date: '2026-10-02', type: 'spray' }),
    ];
    const blocks = [
      { id: 'b14', name: '14', areaHa: 2, cultivar: 'Howard' },
      { id: 'b3', name: '3', areaHa: 1, cultivar: 'Howard' },
      { id: 'b9', name: '9', areaHa: 1, cultivar: 'Howard' },
    ];
    const byDate = buildDiarySections('date', events, blocks, null);
    expect(byDate.map((section) => section.id)).toEqual(['date-2026-10-02', 'date-2026-10-01']);
    expect(byDate[0].events.map((event) => event.id)).toEqual(['c', 'a', 'd', 'e']);
    expect(byDate[0].detail).toContain('4 entries');
    expect(byDate[0].detail).toContain('3 paddocks');

    const byPaddock = buildDiarySections('paddocks', events, blocks, null);
    expect(byPaddock.map((section) => section.title)).toEqual(['General / Unassigned', '3', '9', '14']);
    expect(byPaddock.find((section) => section.id === 'b14')?.events.map((event) => event.id)).toEqual(['a', 'd']);
  });
  it('totals sprays, water, nutrition, and open plans for a paddock row', () => {
    const totals = summarizeDiaryEvents([
      ev({ id: 'a', date: '2026-10-02', type: 'spray', blockId: 'b3' }),
      ev({ id: 'b', date: '2026-10-07', type: 'spray', blockId: 'b3' }),
      ev({ id: 'c', date: '2026-10-02', type: 'irrigation', irrigationAmount: 8, blockId: 'b3' }),
      ev({ id: 'd', date: '2026-09-01', type: 'work', status: 'planned', title: 'Prune', blockId: 'b3' }),
      ev({ id: 'e', date: '2026-09-02', type: 'work', status: 'done', title: 'Pruned', blockId: 'b3' }),
      ev({ id: 'f', date: '2026-10-01', type: 'nutrition', productName: 'MAP', blockId: 'b3' }),
    ]);
    expect(totals).toEqual({
      sprays: 2,
      waterMm: 8,
      nutrition: 1,
      plans: 1,
      entries: 6,
      lastDate: '2026-10-07',
    });
  });

  it('builds a quoted CSV with NPK and title fallbacks', () => {
    const csv = diaryEventsToCsv([
      ev({
        id: '1',
        date: '2026-08-01',
        type: 'nutrition',
        productName: 'MAP',
        rate: 120,
        rateUnit: 'kg/ha',
        nRate: 10,
        pRate: 22,
        notes: 'east rows',
      }),
      ev({ id: '2', date: '2026-08-02', type: 'work', title: 'Scout' }),
    ]);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('Title/Product');
    expect(lines[1]).toContain('"MAP"');
    expect(lines[1]).toContain('"120 kg/ha"');
    expect(lines[1]).toContain('"N10 P22"');
    expect(lines[2]).toContain('"Scout"');
    expect(lines[2]).toContain('"planned"');
  });
});
