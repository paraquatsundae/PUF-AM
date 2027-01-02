# Financials and the input library

**Product:** PUF-AM — Ag Manager
**Status:** Active plan — farm pack through Phase 4 is in the tree, including the crop card and labour hours. Planning (commodity prices, paddock yields, planned inputs, matrix, breakevens, CSV/PDF) landed 2027-01-02. Phase 5 actual product-use posting is still not.
**Date:** 2026-12-07
**Guide:** a read of the 2026 Harvest Profit books for Clare Downs (dashboard, profit and loss, Products & Varieties, Overhead). The numbers in that read are a guide for the ratios, not data to import.

Financials stays a paddock book. It gains a season, one crop plan per block, a product price list, and two overhead spreads (fuel and labour). It does not become grain accounting.

**Decision — 2026-12-07 (farm pack):** This is a farm pack, not a core module and not a crop pack. Pack id `financials`, kind `farm`, category `generic`. The module id stays `financials` and the route stays `/financials`, so a PIN that already says financials still opens the same place. Copy the shape of [`plugins/farm_feed/`](../plugins/farm_feed/), not a crop pack.

The page, the sums, the transaction hook, and the inventory modal move to `plugins/financials/src/`. The pack registers the route and a Records nav item. Core drops the hand-written route in `App.tsx` and the Financials row in `navConfig.ts`. `AuthContext` does not import the pack.

It is offered on a farm until an admin deactivates it, same as farm feed, so today's books do not wait on Install. It is **not** in `FARM_KIND_MEMBER_MODULES`. Farm feed is handed to every member. The books are not. An admin sees them while the pack is active. Anyone else still needs `financials` on their grant.

Deactivate hides the nav and the route. The documents stay. Delete clears `settings/financial` only. It does not delete `financial_transactions`, `inventory`, `crop_plans`, `labour_operators`, `labour_entries`, or `budgets`.

## What is already there

Use these. Do not add a parallel ledger.

| Already | Where | What this plan does with it |
|---------|--------|------------------------------|
| Income and expense lines, optional block | `farms/{farmId}/financial_transactions/{id}` | Stays the only place money is stored. `referenceId` links a line back to a product use |
| Calendar year, margin = revenue − expenses | `plugins/financials/src/financialsView.ts`, `plugins/financials/src/Financials.tsx` | Phase 0 adds $/ha. Phase 1 changes which lines fall in a year |
| Block hectares | `areaHa` on the map block | The denominator. Never invent hectares |
| Enterprise on a block | `cropKind` | Leave it. It means orchard / broadacre, not canola |
| Variety sketch | `cultivar`, `seasonLabel`, `cultivarParts` | Leave them. A season plan is a separate document |
| Season start, fuel price, labour rate | `farms/{farmId}/settings/financial` | Phase 1 and Phase 4. The UI does not read this doc today |
| Category budget envelope | `farms/{farmId}/budgets/{id}` | Leave it. A year and a category total. No crop, no tonnes |
| Product row, unused by any page | `farms/{farmId}/inventory/{id}` and `plugins/financials/src/ManageInventoryModal.tsx` | Phase 3 turns this into the library |
| Prescription product name and L / kg / t | prescription maps | May pick a library product later. Not this plan |
| Aggregate function | `functions/src/financialAggregate.ts` | Leave it. It is not deployed, and it sums calendar months. These phases compute on the client |

Categories the rules already allow on a transaction: Paddock Inputs, Machinery, Labour, Energy, Production, Marketing, R&D, Other.

## Decisions — 2026-12-07

1. **Two libraries.** A product has a price per unit and is used on a block. Fuel and labour are overhead: a rate or a pool, spread across hectares, shown as their own lines. A spray and a wage do not share a row type.
2. **The transaction list is the money.** Overhead is calculated for the report. It is not copied into `financial_transactions` unless someone records a real payment. A product use does write one expense, because that is a real input cost.
3. **Planted hectares cannot exceed the block.** The sum of crop-plan hectares on one block in one season must be less than or equal to `areaHa`. Saving a plan that breaks this fails. This is the rule that keeps every later ratio honest.
4. **Yield says which hectares.** Cost per tonne is blank when tonnes are zero. A yield is labelled planted hectares or harvested hectares. Unsold grain is not revenue.
5. **No new Cloud Function.** Reads stay on the client. `FIREBASE_BILLING.md` still applies.
6. **Out of this plan.** Futures and basis, landlord shares, a balance sheet, practices, crop insurance, an equipment calculator, purchases and average price, negative stock, copying a year, and a budget price for unsold grain. The category `budgets` collection is not the budget-price switch.

## Ratios

These are the checks from the 2026 read, in paddock form.

- Cost per hectare = (expenses on the block + that block's overhead share) ÷ planted hectares.
- Margin per hectare = (revenue on the block − that cost) ÷ planted hectares.
- Fuel share = dollars per litre × litres per hectare × planted hectares in the filter.
- Labour share = wage pool × this block's planted hectares ÷ planted hectares in the filter.
- Cost per tonne = cost ÷ tonnes, and only when tonnes are above zero.
- A block with no crop plan uses `areaHa` for its own $/ha and does not enter a crop total.
- Whole-farm lines (no `blockId`) stay on the unallocated row. They are not divided by a made-up area.

## Phases

Build in order. Each phase is usable on its own. Rules and `NAMING.md` change in the same work as the collection they describe. `npm run deploy:rules` only when asked.

### Phase 0 — Dollars per hectare

No schema change.

On the block table, show inputs per hectare, revenue per hectare, and margin per hectare from `areaHa`. A missing area shows a dash, not zero. The unallocated row has no per-hectare figures.

Tests live next to `financialsView.ts`.

### Phase 1 — Season

Read `settings/financial.financialYearStart`. It is `MM-DD`. Missing or `01-01` means the calendar year, which is today's behaviour.

Season **Y** with a later start runs from that month and day in year Y−1 through the day before it in year Y. Start `11-01` makes season 2026 run 1 Nov 2025 through 31 Oct 2026. The year control on Financials selects that season. Lines keep their `date`.

An admin can set the start from Financials. Currency stays whatever the doc already has. Do not add a second settings document.

### Phase 2 — Crop plan

New documents at `farms/{farmId}/crop_plans/{id}`:

| Field | Meaning |
|-------|---------|
| `season` | Four-digit season label, the Y from Phase 1 |
| `blockId` | Map block |
| `crop` | Short name, such as Canola or Wheat |
| `plantedHa` | Hectares of that crop on that block |
| `harvestedHa` | Optional. Blank means no harvest recorded |
| `tonnes` | Optional. Blank is not zero. Production, not sales |
| `soldTonnes` | Optional. Blank is not zero. Average price uses this, not `tonnes` |

One document is one crop on one block. A block may have several crops. The save is refused when the sum of `plantedHa` for that block and season is greater than `areaHa`.

Financials gains a crop card: hectares, cost per hectare, yield if tonnes are present, sold tonnes, average price, and margin per hectare. Yield is tonnes ÷ harvested hectares when that was entered, otherwise tonnes ÷ planted hectares, and the card says which. Cost per tonne stays blank when tonnes are blank or zero. Average price is the crop's share of block revenue ÷ sold tonnes, and stays blank when sold tonnes are blank, so unsold grain is not given a price. A block's inputs and overhead are split across its crops by planted hectares.

**Decision — 2026-12-07 (unsold grain):** The crop-card margin counts cost only for tonnes marked sold. The cost of the remainder is named on the card and left out. There is no budget price for that grain. If tonnes are recorded and sold tonnes are still blank, the margin stays blank. A crop with no tonnes yet keeps the cash margin, revenue minus cost. The block table stays the cash book: revenue minus the entries.

Do not write `cropKind`, `cultivar`, or `seasonLabel` from this screen.

### Phase 3 — Product library

Grow `inventory`, and put a library page on Financials. The modal exists and no page opens it.

A product stores:

| Field | Meaning |
|-------|---------|
| `name` | What the operator typed |
| `kind` | `seed`, `fertiliser`, or `chemical` |
| `chemicalType` | For chemical only: additive, fungicide, herbicide, insecticide, other |
| `crop` | For seed only. Blank means any crop |
| `price` | Number, zero allowed |
| `unit` | `kg`, `t`, `g`, `L`, `mL` |
| `activeIngredient` | Optional, already on the doc |

The rules today also require `category` (Organic or Conventional), `quantity`, and `type` from an orchard spray list. Phase 3 widens the validator so a seed with no stock quantity is valid. Keep old documents readable: Herbicide, Fertiliser, Adjuvant/Surfactant, Fungicide, Insecticide still load. Map Fertiliser to `fertiliser`, Adjuvant/Surfactant to chemical/additive, and the spray types to chemical. Bactercide stays chemical/other. Organic / Conventional can remain, defaulting Conventional when the form does not ask.

Show the price and the same price per kilogram or per litre beside it, so $7/kg is obviously not a tonne price. Grams and millilitres convert. Tonnes convert to kilograms. A litre price is not shown per kilogram.

Merging two products is a later control on this page, not a second catalog. Deleting a product that a transaction's `referenceId` still points at asks first.

Prescription maps are unchanged in this phase.

### Phase 4 — Fuel and labour

Use `settings/financial`:

| Field | Already in the rules | Meaning |
|-------|----------------------|---------|
| `defaultFuelPrice` | yes | Dollars per litre |
| `defaultLabourRate` | yes, but a rate | This plan stores the **wage pool in dollars** here. The name stays, so the rules do not need a new key. The label in the UI says wage pool, not an hourly rate |
| `fuelLitresPerHa` | add | Litres per hectare. With $2.50 and 18 L/ha the spread is $45/ha |

The filter for this phase is the whole season: every crop-plan hectare. A per-crop filter waits.

The crop card and the block table show fuel and labour as separate lines under the direct costs. They are not written as transactions.

**Decision — 2026-12-07 (labour hours):** The wage pool stays the simple spread. An admin can switch wages to hours on each block. An operator is a name and dollars per hour (`labour_operators`). A line is a block, an operation, an operator, and the hours (`labour_entries`). Cost is hours × the rate stored on that line, so a later rate change does not rewrite it. Example: paddock 3, spraying, 5 h, George at $35/hr is $175. While hours mode is on, the wage pool is not spread. Fuel is unchanged. The lines stay overhead.

### Planning — 2027-01-02

Season planning lives on Financials → Planning. It is a budget, not the cash book.

- Each commodity has low, medium, and high `$ / t` for the season (`commodity_budgets`).
- Each paddock plan has its own low, medium, and high yield t/ha (`crop_plans`).
- Planned inputs cost `rate × hectares × price` and stay on `plan_inputs`. They are not written to `financial_transactions`.
- The paddock and commodity 3×3 matrix is yield × price. Headline is medium × medium.
- Breakeven uses direct cost plus overhead.
- Actual yield stays later.
- CSV zip and PDF export the selected season plan.

`npm run deploy:rules` only when asked. The new collections cannot be written on a hosted farm until those rules are deployed.

### Phase 5 — Using a product on a block

A use is rate per hectare, the block, the season, and the product. Cost = rate × planted hectares of that crop plan × product price, converted into the product's unit.

That writes one `financial_transactions` expense: category Paddock Inputs, `blockId` set, `referenceId` set to the product id, description naming the product and the rate. Editing the use edits that transaction. Deleting the use deletes the transaction.

This is the only new money path. It does not create a second cost total.

## Acceptance

- Phase 0: a block of 100 ha with $1,000 of expenses shows $10/ha. Unallocated does not.
- Phase 1: a line dated 15 Nov 2025 is in season 2026 when the start is 1 Nov, and in 2025 when the start is 1 Jan.
- Phase 2: 80 ha and 20 ha on a 100 ha block save. Another 30 ha does not. Two plans of 80 ha on that block do not. A crop with tonnes and no harvested hectares shows yield against planted hectares and says so. Four tonnes with none sold leaves that cost out of the margin. Blank sold tonnes leaves the margin blank.
- Phase 3: urea at $7/kg shows $7,000/t beside it. A litre product does not show a per-kilogram price.
- Phase 4: fuel $2.50 × 18 L/ha on 10 ha is $450, and labour $260,000 across 5,000 ha puts $520 on that 10 ha. Neither appears in the transaction list. With wages set to hours, 5 h of spraying at $35/hr is $175 on that block and the wage pool is not spread.
- Phase 5: 2 L/ha of a $4/L product on 10 ha writes one $80 Paddock Inputs line with `referenceId`.

## Where the code lives

The first change of this work is the move. Phases 0–5 land in the pack, not in a core page. The move is in the tree: core no longer owns `/financials`.

| Piece | Lives in |
|-------|----------|
| `plugin.json`, catalog row, module already named `financials` | `plugins/financials/`, `shared/farm/financialsPackage.ts`, `FARM_PACKS` |
| Page, crop card, library, overhead form | `plugins/financials/src/` |
| Pure sums and tests | Beside that code, or `src/lib/` only when a non-pack caller needs them. Nothing outside the pack needs these sums |
| Firestore paths | Unchanged. `financial_transactions`, `inventory`, `settings/financial`, `budgets`, and the new `crop_plans` stay under `farms/{farmId}/…` |

No function deploy. The pack does not own a Cloud Function.
