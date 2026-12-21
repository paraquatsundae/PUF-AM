# Crop pack authoring

**Product:** PUF-AM — Ag Manager  
**Status:** Active — how-to for adding a crop pack  
**Date:** 2026-09-03  
**Contract / history:** [`CROP_PACK_PLUGIN.md`](CROP_PACK_PLUGIN.md)  
**Limits / debug / audit:** [`CODEBASE_HEALTH.md`](CODEBASE_HEALTH.md)  
**Not this:** Freenet / network pack ([`NAMING.md`](NAMING.md) §1) — a `kind: network` pack follows [`NETWORK_PACK_PLUGIN.md`](NETWORK_PACK_PLUGIN.md) instead (same folder layout and discovery, no modules, host capability, per-farm enable). **Also not this:** farm feed / For you and financials — those are **farm packs** (`farm_feed`, `financials`), not crop packs and not `freenet_host`. Plans: [`FARM_MESSAGING.md`](FARM_MESSAGING.md), [`FINANCIALS_AND_INPUTS.md`](FINANCIALS_AND_INPUTS.md). Copy chill portions **shape**; `kind`/`category` stay farm / `generic`. Farm feed Phase 0 + Phase 1 shipped 2026-09-15. Financials moved out of core 2026-12-07.  
**Layout change done (2026-09-03):** [`PLUGIN_PACK_LAYOUT.md`](PLUGIN_PACK_LAYOUT.md) moved every pack's code from `src/packs/<id>/` + `src/components/<id>/` into `plugins/<id>/src/`, and `registry.ts` now discovers packs instead of listing them — **a pack's code is one folder, and its UI wires itself.** Routes, nav and surfaces need no edit to `src/packs/registry.ts`, `App.tsx` or `navConfig.ts`. You still hand-add the three `shared/` pieces in §2–§4 below — the adapter, the module id, and the catalog row — so "no core edit" is true of the UI wiring, not of the whole job. Folding those in is Phase 2. Still statically compiled: discovery is a build-time glob, so the "Must not → hot-load" rule below **stands**.

**Decision — 2026-09-15:** chill weather reference brought in line with the current DPIRD path (day-run §3). Copy [`plugins/chill_portions/`](../plugins/chill_portions/), **not** walnut blight. `DPIRD_API_KEY` is server-only — never `VITE_DPIRD_API_KEY`. A BYO owner's key is never in Firestore, the client, or George's Secret Manager. A BYO farm with no weather endpoint fails closed (never falls back to `am.pufworks.farm`). Details under § Template pack.

**Decision — 2026-09-15 (farm pack):** farm feed + For you is **not** a crop pack. Id `farm_feed`, `kind: farm` in `plugin.manifest.v1.schema.json` and `PLUGIN_PACKAGE_KINDS`, Settings `category: generic`. Catalog row is `FARM_PACKS` / `shared/farm/farmPacks.ts`, not `CROP_PACKS`. Same discovery (`plugins/<id>/` + `plugin.json` + `src/index.ts`). Do not stuff it into `freenet_host`. **Phase 0 + Phase 1 farm chat shipped** — [`FARM_MESSAGING.md`](FARM_MESSAGING.md). Chat is **not** a settings doc (`settingsDocId` stays `null`); hosted path is `farms/{farmId}/farm_chat/log` (last 5 + sealed today); archives are `farm_chat_archives/{date}`.

**Decision — 2026-09-15 (farm-kind default-on):** kind `farm` is on unless the farm-doc row is explicitly `inactive`. Crew / non-admin must see Farm feed without Settings → Plugins → Install (admin-only, and they cannot write `cropPacks`). `FARM_KIND_MEMBER_MODULES` grants `farm_feed` when offered — not `ALWAYS_ON_MODULES`, not a silent `migrateLegacy` of crops. Admin Deactivate / Delete writes an inactive tombstone so hide still works.

Start here when adding a pack. The contract file is the why and the acceptance bar. This file is the file list.

---

## What a pack is (v1)

A crop pack is **in-app code** plus a **disk package** the catalog reads. Unpacking a zip does **not** register a pack. Settings → Plugins lists crop ids in `shared/farm/cropPacks.ts` and farm-pack ids in `shared/farm/farmPacks.ts` (same farm-doc `cropPacks` map).

| Layer | Lives in | Job |
|-------|----------|-----|
| Disk package | `plugins/<id>/` | `plugin.json` catalog row; optional `engine.json` numbers |
| TS adapter | `shared/farm/<id>Package.ts` | Parse the package; export id, modules, path, owned keys |
| Catalog | `shared/farm/cropPacks.ts` | Install / Activate / Deactivate / Delete; `canInstall` hint |
| Module id | `shared/auth/farmModules.ts` | Nav atom. Packs **offer** modules; they do not grant users |
| UI | `plugins/<id>/src/` | Routes, nav, pack surfaces. Discovered automatically; App already maps `allPackRoutes()` |
| Settings | `farms/{id}/settings/<settingsDocId>` | Farm knobs. Delete wipes this doc (or listed keys only) |
| Rules | `firestore.rules` | `isValid…` for that settings doc |

**Copy [`plugins/chill_portions/`](../plugins/chill_portions/)** for an engine pack, or [`plugins/water/`](../plugins/water/) for a thin ops pack (no `engine.json`). A pack is one folder now — manifest and code together.  
Do **not** copy walnut blight as the template — it still shares `settings/model_params` with farm economics.

[`plugins/_skeleton/`](../plugins/_skeleton/) is `plugin.json` only. It does not wire the app.

---

## File checklist

Replace `<id>` with a snake_case pack id (`apple_scab`). Module id can match the pack (`chill`) or be shorter (`blight`) — pick one and use it everywhere.

### 1. Disk package

| File | Required | Notes |
|------|----------|--------|
| `plugins/<id>/plugin.json` | Yes | Schema: `shared/farm/plugin.manifest.v1.schema.json` |
| `plugins/<id>/engine.json` | If the pack has numbers | Constants / defaults only. No React |
| `plugins/<id>/README.md` | Should | What the folder owns vs what stays in the app |
| `plugins/.gitignore` allow-list | Yes | `*/` ignores new folders; add `!<id>/` and `!<id>/**` |

```json
{
  "schemaVersion": 1,
  "kind": "crop_pack",
  "id": "<id>",
  "version": "0.1.0",
  "label": "Human name",
  "blurb": "One sentence for Settings → Plugins.",
  "category": "crop",
  "modules": ["<moduleId>"],
  "settingsDocId": "<id>",
  "settingsOwnedKeys": ["knobA", "knobB"],
  "primaryPath": "/<route>",
  "author": "PUF-AM",
  "license": "MIT"
}
```

- `kind`: `crop_pack` \| `farm` \| `network` \| `system`. Farm feed is **`farm`**.
- `category`: `crop` \| `network` \| `generic`. Use `generic` if unsure. Do **not** use `network` — that row is Freenet. Farm feed (`farm_feed`) uses **`generic`** and is a **farm pack**, not a crop — [`FARM_MESSAGING.md`](FARM_MESSAGING.md). Category is Settings → Plugins grouping only — shell menu is `navItems.groupId` ([`CODEBASE_HEALTH.md`](CODEBASE_HEALTH.md)). Do **not** add a Settings category named scout or plan.
- **Crop menu section** (`navItems.section`, 2026-09-30): required when `groupId` is `crop`. `scout` is a field check (blight, chill portions, wheat yield). `plan` is a record or a budget (water, nutrition, drying). Harvest stays `groupId: 'records'` and does not set a section. Field and system items do not set one either. The phone bar stays four groups.
- `settingsDocId`: dedicated doc id for new packs (`<id>`). Use `null` if there are no farm knobs.
- `settingsOwnedKeys`: list every field Delete may wipe. Required when sharing a doc (legacy blight only).
- `modules`: must already exist on `FARM_MODULE_IDS` after step 3, or the adapter must fail closed.

```bash
npm run plugins:verify                 # all first-party folders (health gate)
npm run plugins:verify -- plugins/<id>
```

### 2. TS adapter

New file `shared/farm/<id>Package.ts` — copy `chillPortionsPackage.ts` and strip chill-only types.

Must export:

- `<ID>_PACK_ID` (same string as `plugin.json` `id`)
- `<ID>_PRIMARY_PATH`
- `<ID>_SETTINGS_OWNED_KEYS` (empty array if `settingsDocId` is null)
- `*Manifest`, `*Modules`
- Fail if `plugin.json` id / kind / modules / owned keys disagree with the adapter

`cropPacks.ts` **reads** this adapter. Do not re-type label, blurb, or module lists by hand.

### 3. Module id

In `shared/auth/farmModules.ts`:

1. Add the id to `FARM_MODULE_IDS`
2. Add `MODULE_LABELS` and `MODULE_BLURBS`
3. If field workers should see it, add it to `WORK_MODULES` and (if it is a scout tool) `CROP_SCOUT_MODULES`

Do **not** add a new `FOO_PACK_MODULES` array. Ownership is `CropPackDef.modules`. `defaultModulesWithoutCropPacks()` and PIN exclude (`packModulesToExclude`) read that list.

Never put a pack module in `ALWAYS_ON_MODULES`. Kind `farm` (`farm_feed`) uses `FARM_KIND_MEMBER_MODULES` instead — every member sees it when the catalog offers it, and admin Deactivate / Delete can still hide it. Do not put crop packs on that list.

### 4. Catalog

**Crop pack:** `shared/farm/cropPacks.ts` — import the adapter, append to `CROP_PACK_IDS` / `CROP_PACKS`.

**Farm pack** (not a crop — `farm_feed`, `financials`): `shared/farm/farmPacks.ts` — append to `FARM_PACK_IDS` / `FARM_PACKS`. Same Install map (`cropPacks` on the farm doc). Do not put a farm pack on `CROP_PACKS`. Financials is not in `FARM_KIND_MEMBER_MODULES`; a field PIN still needs `financials` on the grant.

For a crop pack in `shared/farm/cropPacks.ts`:

1. Import the adapter
2. Append the id to `CROP_PACK_IDS`
3. Append one `CropPackDef` to `CROP_PACKS`

```ts
{
  id: FOO_PACK_ID,
  label: fooManifest.label,
  blurb: fooManifest.blurb,
  category: fooManifest.category,
  modules: fooModules,
  settingsDocId: fooManifest.settingsDocId,
  settingsOwnedKeys: FOO_SETTINGS_OWNED_KEYS,
  primaryPath: FOO_PRIMARY_PATH,
  canInstall: (ctx) => {
    // Soft hint only. Return { ok: true } even when the farm has no matching crop.
    // Set hard: true only when Install must stay disabled.
  },
}
```

No `onInstall` / `onActivate` / `onDelete` hooks. Delete already wipes `settingsDocId` (whole doc, or `settingsOwnedKeys` if set). Seed defaults on first read of the pack page.

Do **not** add `migrateLegacy…` unless you are extracting a feature that already shipped in core.

### 5. UI

| File | Job |
|------|-----|
| `plugins/<id>/src/index.ts` | **`export const packUi: CropPackUiRegistration`** — routes, nav, surfaces |
| `plugins/<id>/src/…` | The page + knobs, beside the registration |

**Nothing to append.** `src/packs/registry.ts` finds packs with an `import.meta.glob` over `plugins/*/src/index.ts`, so the UI half of a pack registers itself — nothing in `src/` needs your pack's name. The catalog and module work in §2–§4 is separate and still manual. Two consequences worth knowing:

- The export **must** be named `packUi`. Any other name and the pack is skipped in silence — `audit:codebase` fails with that exact message rather than letting you find out from an empty menu.
- Menu order comes from `CROP_PACKS`, not the folder name, because the glob returns paths alphabetically. Position your pack in the catalog array.

Route `path` is the segment (`weather-events`), not `/weather-events`. `href` / `primaryPath` keep the leading slash.

`App.tsx` already mounts `allPackRoutes()` inside `ModuleRoute`. Do not add a one-off route.

Surfaces — only set what you use:

| Key | When |
|-----|------|
| `productionSettings` | Farm knobs (required if the pack has knobs) |
| `science` | Honesty / model copy on the pack page |
| `researchSettings` | Sandbox only — must not write the production path |
| `engineSettings` | Optional advanced block on the pack page, not Settings → Advanced |

Gate the page with `isPackActive(farmCropPacks, '<id>')` from `useAuth()`.  
Do **not** add `useFooPack()` with a species / profile fallback. Those hooks exist only for walnut / chill farms that have not migrated yet.

Do **not** special-case the module in `ModuleRoute` or `useOfferedFarmModules`. Those files still hard-code blight / chill for the migration window. A new pack appears once Install writes `cropPacks` + `enabledModules`.

### 6. Firestore

New dedicated settings doc:

1. `isValidFooSettings` — allow-list of `settingsOwnedKeys`, types/ranges
2. `match /settings/<settingsDocId>` — member read; admin create/update/delete; call the validator

If `settingsDocId` is null, skip this step.

Client writes stay illegal until the rule exists. There is no generic “any pack settings” match — that would be bloat and a hole.

### 7. Tests

Minimum:

- Adapter: manifest id, modules, owned keys, path
- `cropPacks`: Install adds modules; Deactivate strips them; Delete drops the farm entry
- `packRegistry`: the pack's routes/nav show up in `PACK_UI_REGISTRY`. You are testing that discovery found the folder and that `packUi` is spelled right, not that someone registered it by hand

Manual on a test farm: Install → use → Deactivate (settings kept, nav gone) → Activate (knobs still there) → Delete (settings gone) → Install again (defaults).

### 8. Plan + PR

- Short `Plans/<TOPIC>_PLUGIN.md` for the science / engine only if the pack has one
- Open the PR with [`.github/PULL_REQUEST_TEMPLATE/crop-pack.md`](../.github/PULL_REQUEST_TEMPLATE/crop-pack.md)

```bash
npm run plugins:pack -- plugins/<id>    # → plugins/<id>.zip (gitignored)
```

---

## Template pack — chill portions

Merged from `archive/CHILL_PORTIONS_PLUGIN.md` (2026-08-16) on 2026-09-10. Copy this pack, not walnut blight. It was the first extract of a hardcoded core feature (`shared/weather/chillPortions.ts`, `/weather-events` under the dashboard module) into the **`chill_portions`** crop pack under Settings → Plugins → Crop tools.

| Piece | Where |
|-------|--------|
| Catalog + defaults | `plugins/chill_portions/plugin.json`, `engine.json` |
| TS adapter | `shared/farm/chillPortionsPackage.ts` |
| Farm hourly path (DPIRD) | `shared/weather/chillPortions.ts` — constants/cultivars from the pack |
| Daily / CSV calculator | `shared/weather/chillCalculator.ts` — port of calculator `app.js` |
| UI | `plugins/chill_portions/src/` — Weather events page, calculator and science panels, `packUi` registration |
| Module | `chill` (not `dashboard`) |

The standalone repo ([PUFworks-chill_calculator](https://github.com/paraquatsundae/PUFworks-chill_calculator)) holds calculator source (`web/`, `src/chillCalculator.ts`). AppImage / exe / APK are GitHub Release artifacts, not a PUF-AM zip. Do not put a DPIRD key in those builds. Engine in this pack was ported from that `app.js` / TypeScript.

**Farm behaviour:** Install / Activate / Deactivate / Delete like walnut blight. Existing orchard / walnut farms are **migrated** (`migrateLegacyChillPack`) when an admin opens Dashboard or Plugins; until that write, `useChillPack()` still uses the old eligibility helper so the home card does not vanish. Deactivate hides nav + dashboard card and keeps the settings doc; Delete wipes `settings/chill_portions`.

**Weather path:** farm live totals use observed DPIRD hourly, Mar–Sep Perth window, Firestore `chill_cache`, API `GET /api/weather/chill-portions` (`server/chillRoutes.ts`). The pack UI calls that path only through `apiUrl` / `apiFetch` — membership bearer, never a client `api-key` header.

| Farm | Where `/api/weather/chill-portions` goes |
|------|------------------------------------------|
| Hosted on `am.pufworks.farm` | Same-origin Cloud Run (`pufom`) — George's `DPIRD_API_KEY` |
| Packaged desktop / APK | Cloud Run (`https://am.pufworks.farm`) — a packaged hub has no DPIRD key |
| Workshop `npm run dev` | Local Express if `DPIRD_API_KEY` is in `.env` |
| BYO + pasted `weatherEndpoint` | Owner `byoWeatherApi` — their Secret Manager key |
| BYO + no endpoint | Fail closed (`byo-weather.invalid`). Never `am.pufworks.farm` |

The daily calculator is Tmax/Tmin → solar hourly curve → the same Dynamic Model constants, **no API key**. SILO / BOM fetch from the standalone app is **not** in (needs a cloud proxy + email). Kelvin offset in `engine.json` is **273.0** for both farm hourly and the calculator (the old farm-only 273.15 path is gone).

**Residual — BYO chill route:** [`functions-byo-weather/`](../functions-byo-weather/) does not yet serve `GET /api/weather/chill-portions` or write `chill_cache` ([`FIREBASE_BILLING.md`](FIREBASE_BILLING.md) §3.3 / §7). A BYO farm with an endpoint still must not fall through to PUFworks; seasonal totals 404 until that package grows. The on-device calculator still works.

**Not in this pack (open):** Utah model / chill hours · server-side pack gate on the chill API (also in the Lean follow-ups table above) · BYO `chill_cache` · hot-load of React from the zip (never — see Must not).

**Decision — 2026-09-15:** the weather *reference* was stale after Design A / membership-gated weather / desktop cloud-only routing. The pack fetch helper was already on `apiUrl`. Docs, science copy, and tests now describe the table above. Not the Freenet photos job.

---

## Must not

- Call this a Freenet plugin, or put binaries in `plugins/`
- Hot-load React / JS from the zip
- Write pack knobs into Settings → Advanced or `settings/farm`
- Share `settings/model_params` (economics live there)
- Auto-enable `dashboard`, `farm_setup`, or other always-on modules
- Bypass invite PIN ∩ farm catalog
- Delete diary, map, or issues in Delete
- Seed a farm-wide “this enterprise ⇒ auto-install” path for a **new** pack

---

## After Install, what the system already does

You do not implement lifecycle I/O. `src/lib/cropPackLifecycle.ts` already:

| Action | Farm doc | Settings |
|--------|----------|----------|
| **Install** | `cropPacks[<id>] = active` (default) + add pack modules | Unchanged |
| **Deactivate** | status `inactive` + strip pack modules | Kept |
| **Activate** | status `active` + add pack modules | Kept |
| **Delete** | drop `cropPacks[<id>]` + strip modules | Wipe owned keys or whole `settingsDocId` |

Nav and routes follow `enabledModules` ∩ member grant ∩ pack active. PIN presets still clamp to the farm catalog. Install does **not** rewrite existing farmer PIN grants — the owner adds the module under Farm management or mints a new PIN.

---

## Lean follow-ups (do not grow the framework)

These are holes. Fix them with small edits when a third pack lands — not with a plugin SDK.

| Hole | Why it hurts | Lean fix |
|------|----------------|----------|
| Docs listed `onInstall` hooks that do not exist | Authors invent APIs | This file; contract D6 is declarative wipe |
| Walnut / chill legacy eligibility | Copy-paste makes the next pack “work” before Install | Quarantined in `cropPackActivation.ts` 2026-09-02; the `ModuleRoute` special case is already gone. New packs: `isPackActive` only |
| ~~`WALNUT_PACK_MODULES` / `CHILL_PACK_MODULES` in `farmModules.ts`~~ | Done 2026-08-24 | `allPackModuleIds` / `defaultModulesWithoutCropPacks` / `packModulesToExclude` read `CROP_PACKS` |
| ~~`useOfferedFarmModules` hard-codes blight / chill~~ | Done 2026-09-02 | Extras derive from `activeCropPacks`. The rules themselves moved to `cropPackActivation.ts` — still to die with the last unmigrated farm, but now as one file rather than four call sites |
| About / Dashboard cards special-case packs | Fine for two packs; noisy at five | Optional later: one “active pack cards” list. Not now |
| Chill weather API has no pack gate | Server will compute without Install | Add when it matters; not an authoring blocker |
| `cropPacks` in rules is “any map” | Unknown ids persist | Optional: allow-list known pack ids. Later |

**Do not add:** zip hot-load, a scaffold generator, more plugin categories, per-pack lifecycle hooks, a generic untyped `settings/{packId}` rule.
