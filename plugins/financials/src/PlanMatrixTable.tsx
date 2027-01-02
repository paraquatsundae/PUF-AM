import { moneyExact } from './financialsView';
import type { MatrixCell } from './paddockBudget';

export function PlanMatrixTable({ title, matrix }: { title: string; matrix: MatrixCell[][] }) {
  return (
    <div className="overflow-x-auto">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">{title}</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50">
            <th className="px-3 py-2 font-semibold">Yield \ price</th>
            <th className="px-3 py-2 font-semibold text-right">Low</th>
            <th className="px-3 py-2 font-semibold text-right">Medium</th>
            <th className="px-3 py-2 font-semibold text-right">High</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {matrix.map((line, i) => (
            <tr key={line[0]?.yieldBand ?? i}>
              <td className="px-3 py-2 font-medium text-slate-700">
                {['Low', 'Medium', 'High'][i]} yield
              </td>
              {line.map((cell) => (
                <td
                  key={`${cell.yieldBand}-${cell.priceBand}`}
                  className={`px-3 py-2 text-right tabular-nums ${
                    cell.profit == null
                      ? 'text-slate-400'
                      : cell.profit >= 0
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                  }`}
                >
                  {cell.profit == null ? '—' : moneyExact(cell.profit)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
