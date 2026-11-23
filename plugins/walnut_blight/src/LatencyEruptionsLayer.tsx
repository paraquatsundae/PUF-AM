import { Area, Bar, YAxis } from 'recharts';

export const JI_LATENCY_TITLE =
  'Incubating tissue (latent, S3) and the days those symptoms erupt (S3→S4). This is the Ji cascade already on these charts, drawn on the right-hand scale so the infection-risk line stays put. It is not the sandbox GDD queue.';

export function LatencyEruptionsToggle({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div
      className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200"
      title={JI_LATENCY_TITLE}
    >
      <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Latency / eruptions</span>
      <button
        type="button"
        id={id}
        aria-label="Latency / eruptions"
        onClick={() => onChange(!checked)}
        className={`w-10 h-5 rounded-full transition-colors relative ${checked ? 'bg-amber-500' : 'bg-slate-300'}`}
        aria-pressed={checked}
      >
        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${checked ? 'left-6' : 'left-1'}`} />
      </button>
    </div>
  );
}

/** Incubating pool and daily eruptions. Own axis so they do not squash the infection-risk scale. */
export function LatencyEruptionsSeries() {
  return (
    <>
      <YAxis
        yAxisId="latency"
        orientation="right"
        domain={[0, 'auto']}
        axisLine={false}
        tickLine={false}
        tick={{ fill: '#b45309', fontSize: 11 }}
        width={36}
      />
      <Area
        yAxisId="latency"
        type="monotone"
        dataKey="latentThreat"
        name="Incubating"
        fill="#fef3c7"
        fillOpacity={0.55}
        stroke="#d97706"
        strokeWidth={1}
        strokeDasharray="5 5"
      />
      <Bar yAxisId="latency" dataKey="eruptingThreat" name="Eruptions" fill="#b91c1c" barSize={4} />
    </>
  );
}
