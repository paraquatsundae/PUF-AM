import { useEffect, useState } from 'react';
import {
  PRODUCT_KINDS,
  PRODUCT_UNITS,
  type LibraryProduct,
  type ProductKind,
  type ProductUnit,
} from './productLibrary';
import { deleteLibraryProduct, listLibraryProducts, saveLibraryProduct } from './productLibraryStore';
import { moneyExact } from './financialsView';

export function ProductLibraryPanel({
  farmId,
  canEdit,
  onProductsChange,
}: {
  farmId: string;
  canEdit: boolean;
  onProductsChange?: (rows: LibraryProduct[]) => void;
}) {
  const [rows, setRows] = useState<LibraryProduct[]>([]);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ProductKind>('chemical');
  const [unit, setUnit] = useState<ProductUnit>('L');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);

  const reload = () =>
    listLibraryProducts(farmId)
      .then((next) => {
        setRows(next);
        onProductsChange?.(next);
      })
      .catch(() => setError('Could not load the product library.'));

  useEffect(() => {
    void reload();
    // The library is farm-wide, not season-scoped.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmId]);

  const add = async () => {
    if (!canEdit) return;
    const trimmed = name.trim();
    const unitPrice = Number(price);
    if (!trimmed || !Number.isFinite(unitPrice) || unitPrice < 0) {
      setError('Name the product and enter a price of zero or more.');
      return;
    }
    const product: LibraryProduct = {
      id: crypto.randomUUID(),
      name: trimmed,
      kind,
      unit,
      price: unitPrice,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveLibraryProduct(farmId, product);
      setName('');
      setPrice('');
      setError(null);
      await reload();
    } catch {
      setError('Could not save that product.');
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-bold text-slate-900">Product library</h2>
        <p className="text-xs text-slate-500 mt-1">
          Names and prices for planned inputs. A plan line keeps the price it was saved with.
        </p>
      </div>
      {canEdit && (
        <div className="px-4 py-3 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-5 gap-2 sm:items-end">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide sm:col-span-2">
            Product
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Kind
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as ProductKind)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 normal-case"
            >
              {PRODUCT_KINDS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Unit
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as ProductUnit)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800"
            >
              {PRODUCT_UNITS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Price
            <input
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800"
            />
          </label>
          <button
            type="button"
            onClick={() => void add()}
            className="min-h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold sm:col-span-5 sm:w-fit"
          >
            Add product
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="px-4 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-400">No products yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((row) => (
            <li key={row.id} className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-slate-900">{row.name}</p>
                <p className="text-xs text-slate-500">
                  {row.kind} · {moneyExact(row.price)} / {row.unit}
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  className="text-xs font-semibold text-slate-500 hover:text-rose-700"
                  onClick={() =>
                    void deleteLibraryProduct(farmId, row.id)
                      .then(() => reload())
                      .catch(() => setError('Could not remove that product.'))
                  }
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
