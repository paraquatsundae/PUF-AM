# Financials (farm pack)

Paddock books: income and expense lines, a season crop plan, fuel and labour overhead, and the product list. An admin sees it. A field PIN needs `financials` on the grant.

**Not a crop pack. Not Freenet. Not a `.pufom` farm pack.** Settings tile says **Financials**.

The route stays `/financials`. Core does not own that page. Deactivate hides the nav and the route. Delete clears `settings/financial` only. Ledger documents stay.

| File | Owns |
|------|------|
| `plugin.json` | Catalog row (`kind: farm`, `category: generic`, `/financials`) |
| `src/Financials.tsx` | Records page |
| `src/financialsView.ts` | Season sums, margin, $/ha |
| `src/cropPlan.ts` | One crop on one block, area cap |
| `src/labour.ts` | Wage pool or hours on a block |
| `src/overhead.ts` | Fuel spread |

Plan: [`Plans/FINANCIALS_AND_INPUTS.md`](../../Plans/FINANCIALS_AND_INPUTS.md). Paths: [`Plans/NAMING.md`](../../Plans/NAMING.md).

`plugins/.gitignore` allow-lists this folder (`!financials/` + `!financials/**`).

```bash
npm run plugins:verify -- plugins/financials
```
