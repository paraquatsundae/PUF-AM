import { moneyExact } from './financialsView';
import type { CropCard } from './cropCard';

function yieldLabel(card: CropCard): string {
  if (card.yieldOn === 'harvested') return 'on harvested hectares';
  if (card.yieldOn === 'mixed') return 'on planted and harvested hectares';
  return 'on planted hectares';
}

export function CropCards({ cards }: { cards: CropCard[] }) {
  if (cards.length === 0) return null;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-bold text-slate-900">Crops</h2>
        <p className="text-xs text-slate-500 mt-1">
          Cost includes the block's inputs and overhead, split by the planted hectares. Unsold tonnes stay out of the margin. A blank cost per tonne means there are no tonnes yet.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {cards.map((card) => (
          <article key={card.crop} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <h3 className="font-bold text-slate-900">{card.crop}</h3>
            <p className="text-sm text-slate-600">
              {card.plantedHa} ha planted
              {card.harvestedHa != null ? ` · ${card.harvestedHa} ha harvested` : ''}
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Cost / ha</dt>
                <dd className="tabular-nums text-slate-900">
                  {card.costPerHa == null ? '—' : moneyExact(card.costPerHa)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Margin / ha</dt>
                <dd className="tabular-nums text-slate-900">
                  {card.marginPerHa == null ? '—' : moneyExact(card.marginPerHa)}
                  {card.unsoldTonnes != null && card.unsoldTonnes > 0 && (
                    <span className="block text-xs text-slate-500 font-normal normal-case">
                      {card.soldTonnes == null
                        ? `${card.unsoldTonnes} t not marked sold. The margin stays open until sold tonnes are entered.`
                        : `${card.unsoldTonnes} t unsold. ${moneyExact(card.unsoldCost ?? 0)} of cost stays out of this margin.`}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Yield</dt>
                <dd className="text-slate-900">
                  {card.yieldPerHa == null ? (
                    '—'
                  ) : (
                    <>
                      <span className="tabular-nums">{card.yieldPerHa.toFixed(2)} t/ha</span>
                      <span className="block text-xs text-slate-500">{yieldLabel(card)}</span>
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Cost / t</dt>
                <dd className="tabular-nums text-slate-900">
                  {card.costPerTonne == null ? '—' : moneyExact(card.costPerTonne)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sold</dt>
                <dd className="tabular-nums text-slate-900">
                  {card.soldTonnes == null ? '—' : `${card.soldTonnes} t`}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Average price</dt>
                <dd className="tabular-nums text-slate-900">
                  {card.averagePrice == null ? '—' : `${moneyExact(card.averagePrice)}/t`}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
