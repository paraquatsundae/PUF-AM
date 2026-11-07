import type { OrchardBlock } from '../../../src/lib/mapStore';

/** Current paddock a bin is being filled from. Does not rewrite recorded loads. */
export function FieldBinPaddockSelect({
  blocks,
  value,
  disabled,
  onChange,
  label = 'Filling from',
}: {
  blocks: OrchardBlock[];
  value: string | null;
  disabled: boolean;
  onChange: (blockId: string | null) => void;
  label?: string;
}) {
  const named = [...blocks].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  return (
    <label className="block">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <select
        aria-label={label}
        value={value ?? ''}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value || null)}
        className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-60"
      >
        <option value="">Not set</option>
        {named.map((block) => (
          <option key={block.id} value={block.id}>
            {block.name || 'Paddock'}
          </option>
        ))}
      </select>
    </label>
  );
}
