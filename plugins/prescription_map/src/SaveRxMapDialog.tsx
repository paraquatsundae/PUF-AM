import { useEffect, useState } from 'react';

type Props = {
  open: boolean;
  defaultName: string;
  busy: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: (name: string) => void;
};

export function SaveRxMapDialog({ open, defaultName, busy, error, onCancel, onConfirm }: Props) {
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    if (open) setName(defaultName);
  }, [open, defaultName]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/40">
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-md p-4 space-y-3"
        role="dialog"
        aria-labelledby="save-rx-title"
      >
        <h2 id="save-rx-title" className="text-lg font-semibold text-slate-900">
          Save to Rx_maps
        </h2>
        <p className="text-sm text-slate-600">
          Name this map for your farm library. The downloaded zip follows John Deere’s{' '}
          <span className="font-mono text-xs">Rx/</span> folder layout for Operations Center.
        </p>
        <label className="block text-xs font-medium text-slate-500" htmlFor="rx-map-name">
          Map name
        </label>
        <input
          id="rx-map-name"
          className="w-full rounded-lg border px-3 py-2 text-sm"
          value={name}
          disabled={busy}
          onChange={(e) => setName(e.target.value)}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            className="px-3 py-2 rounded-lg border text-sm"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold disabled:opacity-50"
            disabled={busy || !name.trim()}
            onClick={() => onConfirm(name.trim())}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}