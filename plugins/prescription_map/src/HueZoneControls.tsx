import { useState } from 'react';
import { zoneColorFromHue } from './prescriptionZoneColors';
import { evenHueBreaks, geometriesForHueBands } from './traceColorZones';
import type { TracePlacement } from './tracePlacement';
import type { TraceImage, TraceImageBounds } from './useTraceOverlay';
import type { ColoredZoneGeometry } from './usePrescriptionMapCommands';

const HUE_MAX = 120;

export function HueZoneControls({
  image,
  bounds,
  placement,
  onCreate,
}: {
  image: TraceImage | null;
  bounds: TraceImageBounds | null;
  placement: TracePlacement | null;
  onCreate: (zones: ColoredZoneGeometry[]) => void;
}) {
  const [count, setCount] = useState(3);
  const [breaks, setBreaks] = useState(() => evenHueBreaks(3));
  const edges = [0, ...breaks, HUE_MAX];

  const setZoneCount = (value: number) => {
    const next = Math.max(2, Math.min(8, Math.round(value)));
    setCount(next);
    setBreaks(evenHueBreaks(next));
  };

  const moveBreak = (index: number, hue: number) => {
    setBreaks((prev) => {
      const next = [...prev];
      const min = index === 0 ? 1 : prev[index - 1] + 1;
      const max = index === prev.length - 1 ? HUE_MAX - 1 : prev[index + 1] - 1;
      next[index] = Math.min(max, Math.max(min, Math.round(hue)));
      return next;
    });
  };

  const create = () => {
    if (!image || !bounds) {
      window.alert('Select a trace image first.');
      return;
    }
    const bands = geometriesForHueBands({
      data: image.pixels,
      width: image.width,
      height: image.height,
      bounds,
      placement,
      breaks,
    });
    if (bands.length === 0) {
      window.alert('No red-to-green colour was large enough to become a zone.');
      return;
    }
    onCreate(bands.map((band) => ({ geom: band.geom, color: zoneColorFromHue(band.hue) })));
  };

  return (
    <div className="space-y-2 rounded-lg border px-2 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs text-slate-600 flex items-center gap-2">
          Hue zones
          <input
            type="number"
            min={2}
            max={8}
            className="w-14 rounded border px-1.5 py-1"
            value={count}
            onChange={(e) => setZoneCount(Number(e.target.value))}
          />
        </label>
        <button
          type="button"
          className="px-2 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40"
          disabled={!image}
          onClick={create}
        >
          Create hue zones
        </button>
      </div>
      <div
        className="relative h-8 rounded-lg border"
        style={{
          background: 'linear-gradient(90deg, hsl(0 72% 48%), hsl(60 72% 48%), hsl(120 72% 42%))',
        }}
      >
        {breaks.map((hue, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Hue break ${index + 1}`}
            className="absolute top-0 h-full w-4 -translate-x-1/2 cursor-ew-resize touch-none"
            style={{ left: `${(hue / HUE_MAX) * 100}%` }}
            onPointerDown={(event) => {
              event.preventDefault();
              const track = event.currentTarget.parentElement;
              if (!track) return;
              const move = (ev: PointerEvent) => {
                const rect = track.getBoundingClientRect();
                if (rect.width <= 0) return;
                moveBreak(index, ((ev.clientX - rect.left) / rect.width) * HUE_MAX);
              };
              const up = () => {
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
              };
              window.addEventListener('pointermove', move);
              window.addEventListener('pointerup', up);
            }}
          >
            <span className="mx-auto block h-full w-1 rounded bg-slate-900" />
          </button>
        ))}
      </div>
      <div className="flex gap-1">
        {edges.slice(0, -1).map((start, index) => {
          const end = edges[index + 1];
          return (
            <span
              key={`${start}-${end}`}
              className="h-2 flex-1 rounded-sm"
              style={{ background: zoneColorFromHue((start + end) / 2).fill }}
              title={`Hue ${start} to ${end}`}
            />
          );
        })}
      </div>
      <p className="text-xs text-slate-500">
        Drag the breaks on the red-to-green bar. Every patch between two breaks becomes one zone,
        so the red areas share a zone, the yellow areas share a zone, and the green areas share a zone.
      </p>
    </div>
  );
}
