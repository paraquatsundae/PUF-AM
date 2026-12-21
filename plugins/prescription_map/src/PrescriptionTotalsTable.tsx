import type { PaddockTotals } from './prescriptionMapTotals';
import { formatProductAmount, totalColumnHeading } from './prescriptionUnits';

export function PrescriptionTotalsTable({
  totals,
  rateUnit,
  productName,
}: {
  totals: PaddockTotals;
  rateUnit: string;
  productName: string;
}) {
  if (totals.rows.length === 0) return null;

  const productCol = totalColumnHeading(productName, totals.productUnit);

  return (
    <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-600">
          <tr>
            <th className="px-3 py-2 font-semibold">Zone</th>
            <th className="px-3 py-2 font-semibold">Area (ha)</th>
            <th className="px-3 py-2 font-semibold">Rate ({rateUnit})</th>
            <th className="px-3 py-2 font-semibold">{productCol}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {totals.rows.map((row) => (
            <tr key={row.zoneId}>
              <td className="px-3 py-2">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-sm border shrink-0"
                    style={{ backgroundColor: row.colorFill, borderColor: row.colorStroke }}
                    aria-hidden
                  />
                  {row.label}
                </span>
              </td>
              <td className="px-3 py-2 tabular-nums">{row.areaHa.toFixed(3)}</td>
              <td className="px-3 py-2 tabular-nums">{row.rate != null ? row.rate : '—'}</td>
              <td className="px-3 py-2 tabular-nums">
                {row.productAmount != null
                  ? formatProductAmount(row.productAmount, totals.productUnit)
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-slate-50 font-semibold text-sm">
          <tr>
            <td className="px-3 py-2">Paddock total</td>
            <td className="px-3 py-2 tabular-nums">{totals.totalAreaHa.toFixed(3)}</td>
            <td className="px-3 py-2 tabular-nums">
              {totals.averageRate != null ? `${totals.averageRate} ${rateUnit} avg` : '—'}
            </td>
            <td className="px-3 py-2 tabular-nums">
              {totals.totalProduct != null
                ? formatProductAmount(totals.totalProduct, totals.productUnit)
                : '—'}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}