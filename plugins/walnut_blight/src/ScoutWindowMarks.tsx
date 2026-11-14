import { ReferenceArea } from 'recharts';
import { scoutNoteForDate, scoutWindowLabel, type ScoutWindow } from './jiBlightBands';

export function attachScoutNotes<T extends { fullDate: string }>(
  rows: T[],
  windows: ScoutWindow[],
): Array<T & { scoutNote?: string }> {
  if (windows.length === 0) return rows;
  return rows.map((row) => {
    const note = scoutNoteForDate(row.fullDate, windows);
    return note ? { ...row, scoutNote: note } : row;
  });
}

export const JI_SCOUT_WINDOW_TITLE =
  'Yellow hazard stripes: days lesions from an uncovered Watch or Action spell should show, 15–21 days later.';

export const JI_CHECK_SPRAY_TITLE =
  'Flat fluoro green: the same 15–21 day lag after a spell a spray covered. Walk the block and see if it held. This can overlap the scout stripes.';

export const SANDBOX_SCOUT_WINDOW_TITLE =
  'Yellow hazard stripes after the crest of the unsprayed baseline, when no spray covered that spell. The legacy sandbox index, not the Ji rate.';

export const SANDBOX_CHECK_SPRAY_TITLE =
  'Flat fluoro green for the same lag when a spray covered the spell. The band stays so you can see if that spray held, and it can overlap the scout stripes.';

export type WindowShade = 'scout' | 'check';

export function windowsForShade(windows: ScoutWindow[], shade: WindowShade): ScoutWindow[] {
  return windows.filter((window) => (shade === 'check' ? window.checkSpray : !window.checkSpray));
}

export function ScoutWindowToggle({
  id,
  checked,
  onChange,
  title,
  empty,
  label = 'Scout windows',
  tone = 'scout',
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  title: string;
  empty?: boolean;
  label?: string;
  tone?: WindowShade;
}) {
  return (
    <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg" title={title}>
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={`w-4 h-4 rounded ${
          tone === 'check' ? 'text-lime-500 focus:ring-lime-500' : 'text-amber-600 focus:ring-amber-500'
        }`}
      />
      <label htmlFor={id} className="text-sm font-medium text-slate-700 cursor-pointer whitespace-nowrap">
        {label}
      </label>
      {checked && empty && (
        <span className="text-[11px] text-slate-500 whitespace-nowrap">None on this chart</span>
      )}
    </div>
  );
}

/** Scout keeps the hazard stripe. Check spray is a flat fluoro wash at the same opacity. */
const SCOUT_HAZARD_PATTERN_ID = 'puf-scout-hazard';
const CHECK_SPRAY_FILL = '#39ff14';
const SHADE_OPACITY = 0.18;

function ScoutHazardPattern() {
  return (
    <defs>
      <pattern
        id={SCOUT_HAZARD_PATTERN_ID}
        patternUnits="userSpaceOnUse"
        width="14"
        height="14"
        patternTransform="rotate(-45)"
      >
        <g opacity={SHADE_OPACITY}>
          <rect width="14" height="14" fill="#facc15" />
          <rect width="7" height="14" fill="#111827" />
        </g>
      </pattern>
    </defs>
  );
}

/**
 * Shaded time spans. zIndex 0 is the chart's default layer, behind Area (100)
 * and Line (400), and in front of the grid (-100). Scout is drawn first.
 * Check sits on top of it, with its label one line under the scout label.
 */
export function ScoutWindowBands({
  windows,
  xAxisId,
  variant,
}: {
  windows: ScoutWindow[];
  xAxisId?: string | number;
  variant: WindowShade;
}) {
  if (windows.length === 0) return null;
  const check = variant === 'check';
  return (
    <>
      {check ? null : <ScoutHazardPattern />}
      {windows.map((window) => (
        <ReferenceArea
          key={`${variant}-${window.startDate}-${window.endDate}`}
          x1={window.startTs}
          x2={window.endTs}
          {...(xAxisId != null ? { xAxisId } : {})}
          zIndex={0}
          ifOverflow="hidden"
          fill={check ? CHECK_SPRAY_FILL : `url(#${SCOUT_HAZARD_PATTERN_ID})`}
          fillOpacity={check ? SHADE_OPACITY : 1}
          stroke="none"
          label={{
            value: scoutWindowLabel(window),
            position: 'insideTop',
            offset: check ? 16 : 4,
            fill: check ? '#14532d' : '#1c1917',
            fontSize: 10,
            fontWeight: 'bold',
          }}
        />
      ))}
    </>
  );
}
