import { Fragment } from 'react';
import { Download, Search, X } from 'lucide-react';
import type { DiaryEvent } from '../../lib/farmDiary';
import {
  DIARY_FILTER_TABS,
  type DiaryArrange,
  type DiaryFilter,
  type DiarySection,
} from '../../lib/farmDiaryView';
import type { OrchardBlock } from '../../lib/mapStore';
import { cn } from '../../lib/utils';
import { DiaryPaddockTable } from './DiaryPaddockTable';
import { DiaryTimelineEventCard } from './DiaryTimelineEventCard';

type Props = {
  farmId: string | undefined;
  blocks: OrchardBlock[];
  filter: DiaryFilter;
  onFilter: (filter: DiaryFilter) => void;
  searchQuery: string;
  onSearchQuery: (value: string) => void;
  filteredEvents: DiaryEvent[];
  arrange: DiaryArrange;
  onArrange: (arrange: DiaryArrange) => void;
  sections: DiarySection[];
  focusBlockId: string | null;
  focusEventId?: string | null;
  onFocusBlock: (blockId: string | null) => void;
  /** The filtered view on screen. */
  onExportCsv: () => void;
  exportBusy: 'json' | 'csv' | null;
  onExportJson: () => void;
  /** Every diary row held on this device, unfiltered. */
  onExportAllCsv: () => void;
  canEdit: boolean;
  deleteConfirmId: string | null;
  onAskDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (event: DiaryEvent) => void;
  onAcceptSafety: (id: string) => void;
  onMarkDone: (event: DiaryEvent) => void;
  onCancelPlan: (event: DiaryEvent) => void;
  onUnlinkIssue: (event: DiaryEvent) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
};

export function DiaryTimeline({
  farmId,
  blocks,
  filter,
  onFilter,
  searchQuery,
  onSearchQuery,
  filteredEvents,
  arrange,
  onArrange,
  sections,
  focusBlockId,
  focusEventId,
  onFocusBlock,
  onExportCsv,
  exportBusy,
  onExportJson,
  onExportAllCsv,
  canEdit,
  deleteConfirmId,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
  onAcceptSafety,
  onMarkDone,
  onCancelPlan,
  onUnlinkIssue,
  hasMore,
  isLoadingMore,
  onLoadMore,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200" role="group" aria-label="Arrange diary">
        <button
          type="button"
          aria-pressed={arrange === 'paddocks'}
          onClick={() => onArrange('paddocks')}
          className={cn(
            'px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all',
            arrange === 'paddocks' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          )}
        >
          Paddocks
        </button>
        <button
          type="button"
          aria-pressed={arrange === 'date'}
          onClick={() => onArrange('date')}
          className={cn(
            'px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all',
            arrange === 'date' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          )}
        >
          Date
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex max-w-full bg-slate-100 p-1 rounded-xl border border-slate-200 w-full sm:w-auto overflow-x-auto scrollbar-hide">
          {DIARY_FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onFilter(t.id)}
              className={cn(
                // shrink-0 so labels keep natural width and the row scrolls — flex-1 was
                // squeezing chips until NUTRITION/WORK painted past the viewport.
                'shrink-0 px-2.5 sm:px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider sm:tracking-widest rounded-lg transition-all whitespace-nowrap',
                filter === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
          <div className="relative flex-1 min-w-0 sm:w-56 sm:flex-none">
            <input
              type="text"
              placeholder="Search…"
              value={searchQuery}
              onChange={(e) => onSearchQuery(e.target.value)}
              className="w-full min-w-0 pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/5 focus:border-slate-400"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-100 rounded-full"
              >
                <X className="w-3 h-3 text-slate-400" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={filteredEvents.length === 0}
            className="shrink-0 p-2 bg-white border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 disabled:opacity-40"
            title="Export diary CSV (filtered view)"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!farmId || !!exportBusy}
            title="Export JSON (local) — all diary rows on device"
            onClick={onExportJson}
            className="shrink-0 px-2 py-2 bg-white border border-slate-200 text-[10px] font-semibold uppercase tracking-wide text-slate-600 rounded-xl hover:bg-slate-50 disabled:opacity-40"
          >
            {exportBusy === 'json' ? '…' : 'JSON'}
          </button>
          <button
            type="button"
            disabled={!farmId || !!exportBusy}
            title="Export CSV (local) — all diary rows on device, opens in Excel or Sheets"
            onClick={onExportAllCsv}
            className="shrink-0 px-2 py-2 bg-white border border-slate-200 text-[10px] font-semibold uppercase tracking-wide text-slate-600 rounded-xl hover:bg-slate-50 disabled:opacity-40"
          >
            {exportBusy === 'csv' ? '…' : 'CSV'}
          </button>
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="py-20 text-center space-y-3">
          <p className="text-sm text-slate-500">
            {searchQuery || filter !== 'all'
              ? 'No matching entries.'
              : focusBlockId
                ? 'No diary entries for this block yet. Add a plan or log above.'
                : 'No diary entries yet. Add a plan or log above.'}
          </p>
          {focusBlockId && (
            <button
              type="button"
              onClick={() => onFocusBlock(null)}
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Show all farm blocks
            </button>
          )}
        </div>
      ) : arrange === 'paddocks' ? (
        <DiaryPaddockTable
          farmId={farmId}
          blocks={blocks}
          sections={sections}
          focusBlockId={focusBlockId}
          focusEventId={focusEventId}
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
      ) : (
      <div className="relative">
        <div className="absolute left-6 top-0 bottom-0 w-px bg-slate-200" />

        <div className="space-y-8">
            {sections.map((section) => (
                <div key={section.id} id={section.id} className="relative">
                  <div className="mb-3 flex items-center gap-3 bg-white px-4 py-2.5 rounded-xl border border-slate-200">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 tracking-tight">
                        {section.title}
                      </h2>
                      <p className="text-xs text-slate-500">{section.detail}</p>
                    </div>
                  </div>

                  <div className="relative ml-6 pl-10 border-l border-slate-200 space-y-2">
                    {section.events.map((event) => {
                      const block = blocks.find((item) => item.id === event.blockId);
                      return (
                        <Fragment key={event.id}>
                          <DiaryTimelineEventCard
                            event={event}
                            farmId={farmId}
                            placeLabel={block?.name || 'Farm-wide'}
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
                        </Fragment>
                      );
                    })}
                  </div>
                </div>
            ))}
        </div>
      </div>
      )}

      {hasMore && (
        <div className={cn('mt-8 flex justify-center', arrange !== 'paddocks' && 'ml-16')}>
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="px-6 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            {isLoadingMore ? 'Loading...' : 'Load older events'}
          </button>
        </div>
      )}
    </div>
  );
}
