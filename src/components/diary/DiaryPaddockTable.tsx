import { Fragment, useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { DiaryEvent } from '../../lib/farmDiary';
import { summarizeDiaryEvents, type DiaryEventTotals, type DiarySection } from '../../lib/farmDiaryView';
import type { OrchardBlock } from '../../lib/mapStore';
import { cn } from '../../lib/utils';
import { DiaryTimelineEventCard } from './DiaryTimelineEventCard';

type Props = {
  farmId: string | undefined;
  blocks: OrchardBlock[];
  sections: DiarySection[];
  focusBlockId: string | null;
  focusEventId?: string | null;
  canEdit: boolean;
  deleteConfirmId: string | null;
  onAskDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (event: DiaryEvent) => void;
  onAcceptSafety: (id: string) => void;
  onMarkDone: (event: DiaryEvent) => void;
  onCancelPlan: (event: DiaryEvent) => void;
  onUnlinkIssue: (event: DiaryEvent) => void;
};

const COLUMNS = ['Paddock', 'Cultivar', 'Area', 'Sprays', 'Water', 'Nutrition', 'Plans', 'Last', 'Entries'] as const;

function formatAmount(value: number, unit: string): string {
  if (!value) return '—';
  const rounded = Math.round(value * 10) / 10;
  return `${rounded} ${unit}`;
}

function formatCount(value: number): string {
  return value ? String(value) : '—';
}

function formatLast(date: string | null): string {
  if (!date) return '—';
  const parsed = new Date(`${date.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

function addTotals(sum: DiaryEventTotals, row: DiaryEventTotals): DiaryEventTotals {
  return {
    sprays: sum.sprays + row.sprays,
    waterMm: sum.waterMm + row.waterMm,
    nutrition: sum.nutrition + row.nutrition,
    plans: sum.plans + row.plans,
    entries: sum.entries + row.entries,
    lastDate: !sum.lastDate || (row.lastDate && row.lastDate > sum.lastDate) ? row.lastDate : sum.lastDate,
  };
}

export function DiaryPaddockTable({
  farmId,
  blocks,
  sections,
  focusBlockId,
  focusEventId,
  canEdit,
  deleteConfirmId,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
  onAcceptSafety,
  onMarkDone,
  onCancelPlan,
  onUnlinkIssue,
}: Props) {
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(focusBlockId ? [focusBlockId] : []));

  useEffect(() => {
    if (!focusBlockId) return;
    setOpenIds((current) => {
      if (current.has(focusBlockId)) return current;
      const next = new Set(current);
      next.add(focusBlockId);
      return next;
    });
  }, [focusBlockId]);

  useEffect(() => {
    if (!focusEventId) return;
    const section = sections.find((item) => item.events.some((event) => event.id === focusEventId));
    if (!section) return;
    setOpenIds((current) => {
      if (current.has(section.id)) return current;
      const next = new Set(current);
      next.add(section.id);
      return next;
    });
  }, [focusEventId, sections]);

  const rows = sections.map((section) => ({
    section,
    block: blocks.find((item) => item.id === section.id),
    totals: summarizeDiaryEvents(section.events),
  }));
  const grand = rows.reduce(
    (sum, row) => addTotals(sum, row.totals),
    { sprays: 0, waterMm: 0, nutrition: 0, plans: 0, entries: 0, lastDate: null } satisfies DiaryEventTotals
  );
  const areaHa = rows.reduce((sum, row) => sum + (row.block?.areaHa ?? 0), 0);
  const paddockCount = rows.filter((row) => row.block).length;

  const toggle = (id: string) => {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[760px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {COLUMNS.map((column) => (
              <th
                key={column}
                className={cn('px-3 py-2.5 font-semibold', column === 'Paddock' || column === 'Cultivar' || column === 'Last' ? 'text-left' : 'text-right')}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ section, block, totals }) => {
            const open = openIds.has(section.id);
            return (
              <Fragment key={section.id}>
                <tr
                  id={`diary-block-${section.id}`}
                  className={cn('border-b border-slate-100 hover:bg-slate-50', open && 'bg-slate-50')}
                >
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => toggle(section.id)}
                      className="flex items-center gap-1.5 text-left font-semibold text-slate-900"
                    >
                      <ChevronRight className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-90')} />
                      {section.title}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-slate-600">{block?.cultivar || '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                    {block?.areaHa != null ? `${block.areaHa} ha` : '—'}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCount(totals.sprays)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatAmount(totals.waterMm, 'mm')}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCount(totals.nutrition)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCount(totals.plans)}</td>
                  <td className="px-3 py-2 text-slate-600">{formatLast(totals.lastDate)}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-medium text-slate-900">{totals.entries}</td>
                </tr>
                {open && (
                  <tr className="border-b border-slate-100">
                    <td colSpan={COLUMNS.length} className="bg-slate-50 px-3 py-3">
                      {section.events.length === 0 ? (
                        <p className="text-sm text-slate-500">No diary entries for this paddock yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {section.events.map((event) => (
                            <DiaryTimelineEventCard
                              key={event.id}
                              event={event}
                              farmId={farmId}
                              showRail={false}
                              focused={focusEventId === event.id}
                              canEdit={canEdit}
                              deleteConfirmId={deleteConfirmId}
                              onAskDelete={onAskDelete}
                              onCancelDelete={onCancelDelete}
                              onConfirmDelete={onConfirmDelete}
                              onAcceptSafety={onAcceptSafety}
                              onMarkDone={onMarkDone}
                              onCancelPlan={onCancelPlan}
                              onUnlinkIssue={onUnlinkIssue}
                            />
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 text-sm font-semibold text-slate-800">
            <td className="px-3 py-2.5" colSpan={2}>
              {paddockCount === 0 ? 'Farm-wide' : `${paddockCount} ${paddockCount === 1 ? 'paddock' : 'paddocks'}`}
            </td>
            <td className="px-3 py-2.5 text-right tabular-nums">{areaHa ? `${Math.round(areaHa * 10) / 10} ha` : '—'}</td>
            <td className="px-3 py-2.5 text-right tabular-nums">{grand.sprays}</td>
            <td className="px-3 py-2.5 text-right tabular-nums">{formatAmount(grand.waterMm, 'mm')}</td>
            <td className="px-3 py-2.5 text-right tabular-nums">{grand.nutrition}</td>
            <td className="px-3 py-2.5 text-right tabular-nums">{grand.plans}</td>
            <td className="px-3 py-2.5">{formatLast(grand.lastDate)}</td>
            <td className="px-3 py-2.5 text-right tabular-nums">{grand.entries}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
