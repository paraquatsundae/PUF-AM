/**
 * Season planning CSV zip and PDF. Budget figures only.
 * Plans/FINANCIALS_AND_INPUTS.md Planning
 */
import { zipSync } from 'fflate';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CommodityBudgetRow, PaddockBudgetRow } from './paddockBudget';
import type { PlanInput } from './planInput';
import type { CommodityBudget } from './commodityBudget';

const UTF8_BOM = '\uFEFF';

function csvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (!/[",\r\n]/.test(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

function csvFromRows(rows: Record<string, unknown>[], columns: string[]): string {
  const lines = [
    columns.map(csvField).join(','),
    ...rows.map((row) => columns.map((col) => csvField(row[col])).join(',')),
  ];
  return `${UTF8_BOM}${lines.join('\r\n')}\r\n`;
}

function downloadBytes(bytes: Uint8Array, filename: string, type: string) {
  const blob = new Blob([bytes], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function seasonPlanCsvSheets(opts: {
  farmName: string;
  season: number;
  paddocks: PaddockBudgetRow[];
  commodities: CommodityBudgetRow[];
  inputs: PlanInput[];
  budgets: CommodityBudget[];
}): Record<string, string> {
  return {
    'commodity-prices.csv': csvFromRows(
      opts.budgets.map((row) => ({
        commodity: row.commodity,
        priceLow: row.priceLow ?? '',
        priceMid: row.priceMid ?? '',
        priceHigh: row.priceHigh ?? '',
      })),
      ['commodity', 'priceLow', 'priceMid', 'priceHigh']
    ),
    'paddock-plans.csv': csvFromRows(
      opts.paddocks.map((row) => ({
        paddock: row.blockName,
        commodity: row.commodity,
        plantedHa: row.plantedHa,
        yieldLow: row.yields.low ?? '',
        yieldMid: row.yields.mid ?? '',
        yieldHigh: row.yields.high ?? '',
        directCost: row.directCost,
        overhead: row.overhead,
        totalCost: row.totalCost,
        costPerHa: row.costPerHa ?? '',
        valueMid: row.valueMid ?? '',
        profitMid: row.profitMid ?? '',
        breakevenYield: row.breakevenYieldAtMidPrice ?? '',
        breakevenPrice: row.breakevenPriceAtMidYield ?? '',
      })),
      [
        'paddock',
        'commodity',
        'plantedHa',
        'yieldLow',
        'yieldMid',
        'yieldHigh',
        'directCost',
        'overhead',
        'totalCost',
        'costPerHa',
        'valueMid',
        'profitMid',
        'breakevenYield',
        'breakevenPrice',
      ]
    ),
    'input-lines.csv': csvFromRows(
      opts.inputs.map((row) => ({
        cropPlanId: row.cropPlanId,
        productName: row.productName,
        rate: row.rate,
        rateUnit: row.rateUnit,
        unitPrice: row.unitPrice,
        priceUnit: row.priceUnit,
        cost: row.cost,
      })),
      ['cropPlanId', 'productName', 'rate', 'rateUnit', 'unitPrice', 'priceUnit', 'cost']
    ),
    'commodity-summary.csv': csvFromRows(
      opts.commodities.map((row) => ({
        commodity: row.commodity,
        plantedHa: row.plantedHa,
        totalCost: row.totalCost,
        yieldMid: row.yields.mid ?? '',
        priceMid: row.prices.mid ?? '',
        valueMid: row.valueMid ?? '',
        profitMid: row.profitMid ?? '',
        breakevenYield: row.breakevenYieldAtMidPrice ?? '',
        breakevenPrice: row.breakevenPriceAtMidYield ?? '',
      })),
      [
        'commodity',
        'plantedHa',
        'totalCost',
        'yieldMid',
        'priceMid',
        'valueMid',
        'profitMid',
        'breakevenYield',
        'breakevenPrice',
      ]
    ),
    'matrix.csv': csvFromRows(
      opts.commodities.flatMap((row) =>
        row.matrix.flatMap((line) =>
          line.map((cell) => ({
            commodity: row.commodity,
            yieldBand: cell.yieldBand,
            priceBand: cell.priceBand,
            yieldTHa: cell.yieldTHa ?? '',
            priceT: cell.priceT ?? '',
            profit: cell.profit ?? '',
          }))
        )
      ),
      ['commodity', 'yieldBand', 'priceBand', 'yieldTHa', 'priceT', 'profit']
    ),
    'meta.csv': csvFromRows(
      [
        { key: 'farm', value: opts.farmName },
        { key: 'season', value: String(opts.season) },
        { key: 'kind', value: 'plan' },
        { key: 'exportedAt', value: new Date().toISOString() },
      ],
      ['key', 'value']
    ),
  };
}

export function downloadSeasonPlanCsv(opts: {
  farmName: string;
  season: number;
  paddocks: PaddockBudgetRow[];
  commodities: CommodityBudgetRow[];
  inputs: PlanInput[];
  budgets: CommodityBudget[];
}): void {
  const encoder = new TextEncoder();
  const files: Record<string, Uint8Array> = {};
  for (const [name, csv] of Object.entries(seasonPlanCsvSheets(opts))) {
    files[name] = encoder.encode(csv);
  }
  const safe = opts.farmName.replace(/[^\w-]+/g, '_').slice(0, 40) || 'farm';
  downloadBytes(zipSync(files), `${safe}_season-${opts.season}_plan.zip`, 'application/zip');
}

export function downloadSeasonPlanPdf(opts: {
  farmName: string;
  season: number;
  paddocks: PaddockBudgetRow[];
  commodities: CommodityBudgetRow[];
}): void {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Season plan', 14, 18);
  doc.setFontSize(10);
  doc.text(`Farm: ${opts.farmName}`, 14, 26);
  doc.text(`Season: ${opts.season}`, 14, 31);
  doc.text(`Exported: ${new Date().toLocaleString('en-AU')}`, 14, 36);
  doc.text('Budget only. Not the cash book.', 14, 41);

  autoTable(doc, {
    startY: 46,
    head: [['Commodity', 'ha', 'Cost', 'Mid t/ha', 'Mid $/t', 'Mid profit', 'BE yield', 'BE price']],
    body: opts.commodities.map((row) => [
      row.commodity,
      String(row.plantedHa),
      String(row.totalCost),
      row.yields.mid ?? '—',
      row.prices.mid ?? '—',
      row.profitMid ?? '—',
      row.breakevenYieldAtMidPrice ?? '—',
      row.breakevenPriceAtMidYield ?? '—',
    ]),
  });

  autoTable(doc, {
    head: [['Paddock', 'Commodity', 'ha', 'Cost', 'Mid yield', 'Mid profit', 'BE yield']],
    body: opts.paddocks.map((row) => [
      row.blockName,
      row.commodity,
      String(row.plantedHa),
      String(row.totalCost),
      row.yields.mid ?? '—',
      row.profitMid ?? '—',
      row.breakevenYieldAtMidPrice ?? '—',
    ]),
  });

  for (const row of opts.commodities) {
    autoTable(doc, {
      head: [[`${row.commodity} matrix`, 'Low price', 'Mid price', 'High price']],
      body: row.matrix.map((line, i) => [
        `${['Low', 'Mid', 'High'][i]} yield`,
        line[0].profit ?? '—',
        line[1].profit ?? '—',
        line[2].profit ?? '—',
      ]),
    });
  }

  const safe = opts.farmName.replace(/[^\w-]+/g, '_').slice(0, 40) || 'farm';
  doc.save(`${safe}_season-${opts.season}_plan.pdf`);
}
