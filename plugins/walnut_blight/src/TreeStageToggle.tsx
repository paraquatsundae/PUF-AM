import React from 'react';
import { cn } from '../../../src/lib/utils';
import { stageColor, TREE_CYCLE, type TreeStageReading } from './treePhenology';

export type RiskView = 'raw' | 'tree';

export function TreeStageToggle({
  view,
  onChange,
  reading,
  siteNote,
}: {
  view: RiskView;
  onChange: (view: RiskView) => void;
  reading: TreeStageReading | null;
  siteNote: string | null;
}) {
  return (
    <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Tree stage</p>
          <p className="text-xs font-semibold text-slate-800 truncate">
            {reading ? reading.label : 'Set a bud-burst date to place the cycle'}
          </p>
        </div>
        <div className="inline-flex items-center gap-0.5 p-0.5 bg-white rounded-lg border border-slate-200">
          {(
            [
              { id: 'raw' as const, label: 'Raw risk' },
              { id: 'tree' as const, label: 'With tree stage' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              className={cn(
                'px-2.5 py-1 rounded-md text-[11px] font-semibold',
                view === option.id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {reading && (
        <div className="flex h-2 rounded-full overflow-hidden bg-white" aria-hidden>
          {TREE_CYCLE.map((row) =>
            reading.weights[row.stage] > 0.02 ? (
              <div
                key={row.stage}
                style={{ flex: reading.weights[row.stage], background: stageColor(row.stage) }}
              />
            ) : null,
          )}
        </div>
      )}
      <p className="text-[11px] text-slate-500 leading-relaxed">
        {view === 'tree'
          ? `Real-world effect scales the Ji index by today’s host susceptibility${
              reading ? ` (×${reading.susceptibility.toFixed(2)})` : ''
            }. Stages run from bud burst and blend for 10 days either side of a change. The dashed line is the raw index.`
          : 'Raw Ji infection risk, before the tree-stage factor. The dashed line is the stage-adjusted index.'}
        {siteNote ? ` ${siteNote}` : ''}
      </p>
    </div>
  );
}
