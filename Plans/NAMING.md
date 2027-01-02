# PUF-AM naming & documentation conventions

**Authoritative naming reference for this repo.**  
**Product:** PUF-AM (Ag Manager) · **Repo:** [paraquatsundae/PUF-AM](https://github.com/paraquatsundae/PUF-AM)

When display names, wire formats, storage keys, or doc titles disagree, **this file wins** for PUF-AM. The repo-root [`AGENTS.md`](../AGENTS.md) (added 2026-09-10) is the agent entry point — orientation, hard rules and commands — and defers to this file for identifiers. Cross-repo cab/sprayer rules live in the separate PUFworks *workspace* `AGENTS.md`, which sits outside this repository and so is not linkable from a clone; they do not override identifiers listed here.

Related plans (not duplicated here):

| Doc | Scope |
|-----|--------|
| [`archive/RENAME_TO_PUFAM.md`](archive/RENAME_TO_PUFAM.md) | Phase A/B rebrand checklist (archived 2026-09-10; UI done, infra deferred — open items tracked in `ROADMAP.md` D-06) |
| [`reference/MIST_NETWORK_STORAGE.md`](reference/MIST_NETWORK_STORAGE.md) | Mist crypto, FarmCode, Hot/Archive, pre-Freenet workshop decisions (experimental) |
| [`archive/MIST_TWO_LAPTOP_SMOKE.md`](archive/MIST_TWO_LAPTOP_SMOKE.md) | Pre-Freenet two-laptop smoke — recovery pass done ~2026-08-03 (archived; superseded by `reference/MIST_TWO_FEDORA_FREENET.md`) |
| [`reference/DESKTOP_FREENET_PLUGIN.md`](reference/DESKTOP_FREENET_PLUGIN.md) | Fedora + Windows desktop installers; Freenet as an in-app plugin (Electron frozen) |
| [`reference/APK_FREENET_PLUGIN.md`](reference/APK_FREENET_PLUGIN.md) | Android/Capacitor: two-app reader, hub, gateway (history). Host-in-APK is [`APK_FREENET_HOST.md`](APK_FREENET_HOST.md) |
| [`APK_FREENET_HOST.md`](APK_FREENET_HOST.md) | Freenet **network pack** inside the APK — isolated process, Join + Send; native PUT spike |
| [`PLUGIN_AUTHORING.md`](PLUGIN_AUTHORING.md) | How to add a crop pack (file list). Start here; contract is `CROP_PACK_PLUGIN.md` |
| [`FARM_MESSAGING.md`](FARM_MESSAGING.md) | Farm pack `farm_feed` (not a crop). Phase 0 + Phase 1 farm chat shipped 2026-09-15 |
| [`FINANCIALS_AND_INPUTS.md`](FINANCIALS_AND_INPUTS.md) | Farm pack `financials` (not core, not a crop). Ledger paths stay `financial_transactions` and `inventory` |
| [`PUF_MESH_P2P.md`](PUF_MESH_P2P.md) | PUF-Mesh: Iroh P2P sync for other farms, branch `mesh`, Perth host. Experimental. Google hosted path stays on `master` |
| [`CROP_PACK_PLUGIN.md`](CROP_PACK_PLUGIN.md) | Crop-pack UI/settings seam (not Freenet) — gates, modules, pack surfaces |
| [`BLIGHT_ENGINE_PLUGIN.md`](BLIGHT_ENGINE_PLUGIN.md) | Walnut blight pack settings home (reference crop pack) |
| [`FREENET_OPERATOR_FLOW.md`](FREENET_OPERATOR_FLOW.md) §9 | Contribute vs communicate, what is published, what is sealed, what is not on Freenet (merged 2026-09-10; original archived) |
| [`FREENET_OPERATOR_FLOW.md`](FREENET_OPERATOR_FLOW.md) | Start / send / join / People as the code stands (experimental) |
| [`FREENET_OPERATOR_FLOW.md`](FREENET_OPERATOR_FLOW.md) §8 | The seven known Freenet operator holes (merged 2026-09-10; original archived) |
| [`LOCAL_DATA_STORAGE.md`](LOCAL_DATA_STORAGE.md) | Operational inventory of every local store — contents, authority, how it is cleared |
| [`DPIRD_CACHE_FRESHNESS.md`](DPIRD_CACHE_FRESHNESS.md) | DPIRD freshness gates: ensure-cache, chill, dryer hourly (design; blight daily already cached) |
| [`functions-byo-weather/README.md`](../functions-byo-weather/README.md) | Owner-deployed DPIRD weather (Design A — key never on PUFworks) |
| [`FARM_EXPORT_JSON_XLSX.md`](FARM_EXPORT_JSON_XLSX.md) | Human-readable `farm-export.json` sketch |
| [`CODEBASE_HEALTH.md`](CODEBASE_HEALTH.md) § Review posture | CodeRabbit dismiss / flag lists (hunt itself complete 2026-08-31, archived) |
| [`DEVELOPER_NOTES.md`](../DEVELOPER_NOTES.md) | Architecture audit, roadmap checklist, mist phase log |

---

## 1. Product & repo names

| Name | Use when | Do **not** use for |
|------|----------|-------------------|
| **PUF-AM** | Short mark, headers, GitHub repo name, chat/docs shorthand | npm package name, Android `applicationId`, wire magic bytes |
| **PUF-Ag Manager** / **Ag Manager** | Full product title in UI (`src/brand.ts`), Capacitor `appName`, legal/About | Replacing `PUFOM` in sync filenames |
| **PUFAM** | Marketing copy, site module cards, `package.json` description | Hyphenated repo slug (prefer **PUF-AM** in GitHub) |
| **PUFOM** | Legacy wire/sync brand: `.pufom`, `PUFOM1`, `_pufom-sync._tcp`, `pufom_*` keys | New user-facing hero copy (use PUF-AM) |
| **Sentinut** | Historical company/Android namespace only (`com.sentinut.farm`, `@sentinut.local` Auth emails) | Product name in new docs or UI |
| **Walnut_farm_manager** | Historical local clone folder — renamed to `PUF-AM` on 2026-09-02; reference/history only | Implies walnut-only product (mixed-enterprise app). Not the npm `name`, which is the separate still-current `walnut-farm-manager` |
| **Walnut-Farm-Manager** | Archived GitHub repo — reference/history only | Active remote or deploy target |
| **PUF-AM Desktop** | The Electron shell + installers (Fedora `rpm`/AppImage, Windows NSIS/portable). Docs shorthand for the packaged app | A separate product — it *is* PUF-AM; do not brand installers differently |
| **PUF Freenet Host** | The in-app Freenet lifecycle plugin — unit `units/puf-freenet-host/`, package `@pufworks/puf-freenet-host`, `hostId` `puf-freenet-host` | The mist storage unit (`mist-freenet`); a user-visible app or service name |
| **PUF-FN** | Future product name for the **Freenet client unit** when `units/puf-freenet-host/` forks into its own repo (in-app plugin today → standalone repo later) | Current mist storage unit (`mist-freenet`) or the host unit's present package name; not a shipping product yet |
| **PUF-Mesh** | Internet-wide cooperative P2P sync for other farms: Iroh sidecar `puf-mesh`, beacon tokens, encrypted chunks. Work lives on git branch `mesh`. [`PUF_MESH_P2P.md`](PUF_MESH_P2P.md) | The Google hosted farm on `pufworks-am`; Freenet / mist; a crop pack |
| **`puf-mesh`** | The embedded Iroh sidecar binary and the unit `units/puf-mesh/` | Freenet node; LAN hub; Cloud Run `pufom` |
| **Farm shed-box** / **`farm-anchor`** | A farm’s own always-on `puf-mesh` that may hold that farm’s full copy | The PUFworks Shared Shed; a Google Cloud farm |
| **Shared Shed** / **`shared-anchor`** | PUFworks catch-up cache: same `puf-mesh` binary, ciphertext only, hard quotas | A farm shed-box; Firestore; Freenet Opennet |
| **Mesh host** | Perth VPS running `iroh-relay` + `shared-anchor`. Proposed public name `mesh.pufworks.farm` until George names it | `am.pufworks.farm`; Cloud Run `pufom`; Firebase Hosting |
| **Crop pack** / **pack plugin** | Optional farm capability: catalog id, modules, routes, pack settings UI ([`CROP_PACK_PLUGIN.md`](CROP_PACK_PLUGIN.md); code in `plugins/<id>/src/`, discovered by `src/packs/registry.ts`) | Freenet host plugin, Capacitor plugin, npm marketplace install; farm feed (not a crop) |
| **Farm pack** (`.pufom`) | Files & backup **export/import** — one compressed `.pufom` shelf. Existing UI: “Export farm pack” / “Import farm pack” | A Settings → Plugins row; farm feed |
| **Farm pack** (plugin kind) | Docs/schema name for a **whole-farm** (not crop) capability. Ids **`farm_feed`** (farm feed + For you, [`FARM_MESSAGING.md`](FARM_MESSAGING.md)) and **`financials`** (paddock books, [`FINANCIALS_AND_INPUTS.md`](FINANCIALS_AND_INPUTS.md)). Same discovery as crop packs. Settings `category` is `generic`. Manifest `kind: farm`. **UI labels are “Farm feed” and “Financials”** — never “Install farm pack” (that phrase is the `.pufom`). | Crop pack; Freenet **network pack**; `.pufom` export; do not put this UI in `freenet_host` |
| **Network pack** | Operator name for a storage or transport plane under Settings → Plugins → Network & storage. Today that is Freenet (`freenet_host`). PUF-Mesh, when built, is a second network pack beside it, not a crop pack. Code `kind` stays `system`. Ships in the app — not a zip Install | Crop pack; farm pack (`farm_feed`); `plugins/` zip drop |
| **Freenet node** | Bundled `freenet` / APK `:freenet` / an attached Freenet 0.2 listener on `:7509` | LAN hub. Do **not** say “Freenet hub” |
| **LAN hub** | Desktop Express on the shed Wi‑Fi for paired tablets (`.pufom` shelf, join tickets) | A Freenet node; Freenet Android Node |
| **Walnut blight** | UI / pack label for pack id `walnut_blight` | Generic “plugin”; Freenet units |
| **Prescription maps** | UI / pack label for pack id `prescription_map`. Module id `prescription`. Saved maps use folder `Rx_maps` | Weed RX; a Freenet plugin |
| **Weed RX** | UI / pack label for pack id `weed_rx`. Saved drone maps use folder `Weed_rx` and stay out of the hand-drawn `Rx_maps` library | Prescription maps |

**Brand source of truth (UI strings):** `src/brand.ts` — `APP_SHORT_NAME` = `PUF-AM`, `APP_NAME` = `PUF-Ag Manager`.

**Two “plugin” words:** UI **Settings → Plugins** is the operator home for crop packs, the farm packs (`farm_feed` and `financials`, under General), and the Freenet **network pack**. Docs still distinguish seams. Never implement a crop pack as a Freenet unit (or the reverse). Messaging is not a crop.

| UI | Meaning |
|----|---------|
| **Settings → Plugins** | Install/select crop packs; farm packs **Farm feed** and **Financials** under General; Freenet network pack under Network & storage |
| **Crop pack** / **pack plugin** | Optional farm capability (catalog + modules); zip Install |
| **Farm pack** (plugin kind) | Docs/schema only. Settings tiles say **Farm feed** (`farm_feed`) and **Financials** (`financials`). Do not reuse “farm pack” in that UI — `.pufom` already owns the phrase |
| **Network pack** / **Freenet** | Chosen at farm create; day-to-day under Sync. Code `kind` is `system`, not `crop_pack` |

**Former names (context only):** PUFOM = Orchard Manager; Sentinut = early Android publisher id.

**Decision — 2026-09-15:** Farm feed + For you is plugin kind **farm**, id **`farm_feed`**, not a crop pack and not inside `freenet_host`. Settings copy is **Farm feed**. Do not say “farm pack” in that UI — Files & backup already uses it for `.pufom`. [`FARM_MESSAGING.md`](FARM_MESSAGING.md). **Phase 0 + Phase 1 farm chat shipped.**

**Decision — 2026-12-23:** PUF-Mesh is the free P2P path for other farms, on git branch `mesh`. It is not Freenet, not mist, and not the Google hosted farm. Identifiers: sidecar `puf-mesh`, modes `farm-anchor` and `shared-anchor`, host proposed as `mesh.pufworks.farm`. [`PUF_MESH_P2P.md`](PUF_MESH_P2P.md). Experimental — not production.

**Decision — 2026-09-30:** Inside the Crop shell menu, a pack is either **Scout** or **Plan**. Scout is a field check (walnut blight, chill portions, wheat yield). Plan is a record or a budget (water, nutrition, drying). Harvest stays under **Records**. This is `navItems.section` (`scout` | `plan`) on a `groupId: 'crop'` item. It is not a Settings → Plugins `category`, not a new pack `kind`, and not a fifth phone-nav button. Field, records, and system items do not set a section.

**Decision — 2026-12-21:** Prescription maps (`prescription_map`, module `prescription`) and Weed RX (`weed_rx`) are crop packs. Weed RX sits under Prescription maps in the Crop menu (`parentHref`). Saved hand-drawn maps use folder `Rx_maps`; drone maps use `Weed_rx`. A placed trace image can be saved as a reference layer: placement on the map document as `traceOverlay`, JPEG bytes in Storage.

---

## 2. Package, build & deploy identifiers

| Identifier | Current value | Rename policy |
|------------|---------------|---------------|
| npm `name` | `walnut-farm-manager` | Optional Phase B — breaks scripts if rushed |
| GitHub repo | `PUF-AM` | Display name done; local clone folder renamed to `PUF-AM` on 2026-09-02 |
| Capacitor / Android `appId` | `com.sentinut.farm` | **Frozen** — Play / sideload continuity |
| Capacitor `appName` | `PUF-Ag Manager` | User-facing; update with brand |
| Desktop (Electron) `appId` | `farm.pufworks.am` | Desktop only — **do not** reuse the Android `com.sentinut.farm` |
| Desktop `productName` | `PUF-AM` | Set in `package.json`. Drives `~/.config/PUF-AM` and `%APPDATA%\PUF-AM`; renaming strands operator data (Freenet identity + mist cache) |
| Desktop Linux `executableName` | `puf-am` | Binary + `.desktop` entry name |
| Desktop `desktopName` | `puf-am.desktop` | In `package.json`. Electron's Wayland/X11 `app_id`; must match the generated `.desktop` filename (`linux.syncDesktopName`) or the running window gets its own iconless shell entry |
| Desktop rpm package name | `puf-am` | `rpm.packageName` — otherwise the package inherits npm's `walnut-farm-manager` |
| electron-builder config | `electron-builder.yml` | Repo root. `productName`, `main`, `desktopName` stay in `package.json` because Electron reads them |
| electron-builder output dir | `release/` | **Not** `dist/` — that is Vite's output |
| electron-builder build resources | `desktop/resources/` (`icon.png`) | **Not** the default `build/` — gitignored here |
| Bundled Freenet binaries (build input) | `vendor/freenet/<os>-<arch>/` | `<os>` is electron-builder `${os}` (`linux`/`win`/`mac`); gitignored |
| Cloud Run service | `pufom-…a.run.app` | Phase B — DNS cutover planned |
| Public URL | `https://am.pufworks.farm` | Canonical Google hosted app; `APP_URL` / `VITE_APP_URL`. Mesh host is a different system ([`PUF_MESH_P2P.md`](PUF_MESH_P2P.md)) |
| Git branch `mesh` | PUF-Mesh work for other farms | `master` Google deploys; do not point `mesh` at `pufworks-am` |
| mDNS LAN sync | `_pufom-sync._tcp` (`PUFOM_MDNS_TYPE`) | Dual-advertise if renamed |
| Android Java package | `com.sentinut.farm` | Keep with `appId` |
| Site asset paths | `/assets/pufom/`, `/downloads/pufom/` | Alias `/pufam/` when APK renamed |
| Release `version` | `package.json` `version` (`0.0.3` now) | **Source of truth.** Patch +1 per AppImage+APK pair (`npm run release:bump`). Do not bump for docs-only. Public **v 0.1** is a future `0.1.0` cut — see Decision — 2026-09-14 |
| Android `versionName` | same as `package.json` `version` | Read by `android/app/build.gradle` — do not hardcode in Gradle |
| Android `versionCode` | `package.json` `androidVersionCode` | Monotonic integer; +1 on the same bump as the patch |
| AppImage filename | `PUF-AM-<version>.AppImage` | electron-builder reads `package.json` `version` |
| In-app version | `APP_VERSION` in `src/brand.ts` | Vite bakes `VITE_APP_VERSION` from `package.json` (About, Settings, login) |

**Decision — 2026-09-14:** Track workshop bakes as `0.0.#` until George cuts public **v 0.1** (`0.1.0`). `package.json` was set to `0.1.0` on 2026-07-13 as STEP-04 package-identity rename (`react-example` → `walnut-farm-manager`), not as a shipped milestone — staying on `0.1.0` for every AppImage would pretend each bake was the first public release. NAMING never froze a public `0.1.0`. This afternoon’s issue-apply + satellite-preserve bake is **`0.0.1`** (`androidVersionCode` `1`). Bump the **patch** and `androidVersionCode` together when we ship a new AppImage+APK pair (`npm run release:bump`). Do **not** bump for docs-only. When George says cut v 0.1, set `version` to `0.1.0` and increment `androidVersionCode` once more.

**Bake — 2026-09-14 evening:** three-device Freenet Bones paddock-sync milestone is **`0.0.2`** (`androidVersionCode` `2`). Public v 0.1 remains a future `0.1.0`. **Next (2026-09-15):** [`DAY_RUN_2026_09_15.md`](DAY_RUN_2026_09_15.md).

**Bake — 2026-10-26:** field bins (map, bins, chaser, truck blend) plus the sensor coverage readout is **`0.0.3`** (`androidVersionCode` `3`). Public v 0.1 remains a future `0.1.0`.

---

## 3. Environment variables

| Variable | Scope | Notes |
|----------|--------|-------|
| `APP_URL` | Server | Self-referential links, OAuth, deploy canonical URL |
| `VITE_APP_URL` | Client (build-time) | Published app URL after Cloud Run / custom domain |
| `VITE_APP_VERSION` | Client (build-time) | Set by `vite.config.ts` from `package.json` `version`. Do not put in `.env` |
| `VITE_API_BASE_URL` | Client (build-time) | Physical device → LAN IP of dev hub |
| `VITE_CAPACITOR` | Build script | Set by `build:android` — not usually in `.env` |
| `VITE_WORKSHOP_MODE` | Client | Local UI without Firestore — **opt-in**. Vite inlines it. A local `.env` with `true` fails `audit:bundle`; Cloud Run must leave it unset (the deploy script does). Packaged Android (`scripts/build-android-web.mjs` / `apk:debug`) and desktop (`scripts/build-desktop-web.mjs`) **force `false`** so a workshop `.env` cannot leak into an APK or AppImage. Satellite imagery is `/api/tiles`. Street tiles use `VITE_CARTO_BASEMAP_KEY`. |
| `VITE_REQUIRE_AUTH` | Client | Forces login even if workshop enabled |
| `VITE_MIST_EXPERIMENTAL` | Client (build-time) | Opens the mist gate. **Inlined by Vite** — no runtime flag can un-gate a bundle built without it. Packaged AppImage (`scripts/build-desktop-web.mjs`) and APK (`scripts/build-android-web.mjs`) **force `true`** unless `--no-mist` — a stray `false` in the shell must not drop Freenet Sync from desktop dist. Since 2026-09-10 the login Freenet option also needs a *host capability* (`src/lib/freenetHostCapability.ts`), so `deploy-cloudrun.mjs` no longer bakes it — the hosted web hides Freenet either way (`FREENET_NETWORK_PACK.md` decision 5) |
| `VITE_MIST_FREENET_API` | Client (build-time) | Origin for `/api/mist/freenet/*` when it is not same-origin. On Capacitor this is what makes the runtime `android-hub` instead of `android-no-host` — see [`reference/APK_FREENET_PLUGIN.md`](reference/APK_FREENET_PLUGIN.md) §7 |
| `VITE_CARTO_BASEMAP_KEY` | Client (build-time) | CARTO key for the street map and the place names on satellite. On the tile URL the browser requests — CARTO forbids proxying these tiles through `/api/tiles`. Value stays in `.env`. Cloud Run bakes it (`scripts/deploy-cloudrun.mjs`). A GitHub Actions APK has no `.env`, so it keeps the "API KEY REQUIRED" tiles until that workflow is given the key. [`API_KEY_SECURITY.md`](API_KEY_SECURITY.md) |
| `CAP_PACKAGED` | Build script | `1` drops `server.url` from the Capacitor config so the WebView loads its own assets. Set by `apk:debug`; without it the APK points at the emulator address `http://10.0.2.2:3000` |
| `CAP_SERVER_URL` | Build script | Live-reload origin for a workshop APK (`npx cap sync`) |
| `MIST_FREENET` | Server / desktop main | `1` enables the in-process Freenet peer (and, on desktop, starts the bundled node) |
| `MIST_FREENET_DISABLED` | Server | `1` makes `/api/mist/freenet/*` answer 503 (`server/mistFreenetRoutes.ts`). **Optional since 2026-09-10**: the `cloud` API surface never registers those routes, so the deploy script stopped setting it; the guard stays for a LAN hub that wants Freenet off |
| `PUF_FREENET_BIN` | Desktop / server | Workshop override for the `freenet` binary — outranks bundled and `PATH` |
| `FREENET_WS_URL` / `FREENET_WS_AUTH` | Server / desktop main | The node's WS API endpoint and optional token; the same socket carries GET and PUT. Desktop main sets `FREENET_WS_URL` from the host it started (`freenetHostEnv`) |
| `FREENET_WS_PORT` | Desktop main | Port the bundled node binds; default 7509, moved to spawn beside a workshop node |
| Capacitor plugin `FreenetHost` | Android | Lifecycle only (`start` / `stop` / `status` / `attach`). Process `:freenet`, hostId `puf-freenet-host-android`. PUT/GET stay in the WebView on `ws://127.0.0.1:7509`. Added 2026-09-11 |
| `FREENET_PACK_WASM` / `FREENET_SLOT_WASM` | Server / desktop main | Paths to the pinned contract WASMs the native PUT clients read; set by desktop main because a bundled CJS main cannot derive them from `import.meta.url` |
| ~~`FREENET_TRANSPORT`~~, ~~`FDEV_BIN`~~, ~~`PUF_FDEV_BIN`~~, ~~`FREENET_FCP_HOST`~~, ~~`FREENET_FCP_PORT`~~ | — | **Removed 2026-09-11** (`FREENET_NETWORK_PACK.md` Phase 2). There is one wire, so no transport selector; PUT is the app's own WS client, so no `fdev`; the Hyphanet FCP backend is deleted. Setting any of them does nothing |
| `PUF_CLOUD_API_BASE` | Desktop main | Override for cloud-only routes (`/api/auth/*`, `/api/weather/*`); default `https://am.pufworks.farm` |
| `DPIRD_API_KEY` | **Server only** | Never `VITE_*` — would bake into APK |
| `PUF_MESH_RELAY_URL` | `puf-mesh` / Settings | Perth `iroh-relay` URL. Documented default only — never a private VPS IP in the repo. Planned on branch `mesh` ([`PUF_MESH_P2P.md`](PUF_MESH_P2P.md)) |
| `PUF_MESH_BOOTSTRAP_PEERS` | `puf-mesh` | Shared Shed and other bootstrap NodeIDs. Planned on branch `mesh` |
| `PUF_MESH_LIVE` | Tests | `1` opts into live relay / 4G tests. Hermetic `cargo test` stays the default. Matches `FREENET_LIVE_WS=1` |

Template: [`.env.example`](../.env.example). **Rule:** secrets and provider keys that must not ship in the client bundle **never** use the `VITE_` prefix. Exception, 18 Oct 2026: `VITE_CARTO_BASEMAP_KEY`, which CARTO requires on the browser tile URL.

---

## 4. Browser storage — IndexedDB databases

**Decision — 2026-09-15:** `pufom_farm_local` keeps its database name. Schema v2
uses `entities_v2` keyed by `[farmId, kind, entityId]`, with `byFarmAndKind` and
`byFarm` indexes. `outbox` keeps its existing keys and index; `metadata` stores
the `outboxSequence` counter. **Decision — 2026-09-18:** no v1 migration is supported;
clear the old local database as part of reinstallation. See `LOCAL_DATA_STORAGE.md` §1.

Names and rename policy live here; **contents, authority, and how each store is cleared** are in [`LOCAL_DATA_STORAGE.md`](LOCAL_DATA_STORAGE.md).

| DB name | Module | Legacy? | Notes |
|---------|--------|---------|-------|
| `pufom_farm_local` | `localFarmRepo.ts` | PUFOM wire era | Diary, issues, `map_highlights`, outbox — **keep** |
| `sentinut_farm_geometry` | `farmGeometryIdb.ts` | Sentinut | Blocks, pins, tracks, viewport — **keep** |
| `sentinut_basemap` | `basemapPack.ts` | Sentinut | Esri tile packs — **keep** |
| `pufom_weather_cache` | `weatherCacheIdb.ts` | PUFOM | Device weather mirror — **keep** |
| `pufom_photo_outbox` | `photoOutbox.ts` | PUFOM | Issue + diary/event photo upload queue (Firebase Storage) — **keep** |
| `pufam_issue_photos` | `issuePhotoCache.ts` | **Preferred** | Compressed issue **and diary/event** JPEGs for display / Freenet — added 2026-09-14; events added same day (Decision — 2026-09-14 photos) |
| `pufam-mist-v1` | `units/mist-freenet` | **Preferred** mist | MistStore persistence — new mist-only |
| Firebase Auth / Firestore | SDK-managed | — | Not renamed |

**Policy:** Do **not** mass-rename existing DB names without a migration — operators lose offline data. New mist-only stores use **`pufam-*`**. Operational entity store stays **`pufom_farm_local`** until a deliberate codec migration (Phase B).

---

## 5. Browser storage — localStorage / sessionStorage keys

### `pufom_*` (sync / session — keep)

| Key | File |
|-----|------|
| `pufom.auth.lastDisplayName` | `deviceSession.ts` |
| `pufom.auth.deviceRemembered` | `deviceSession.ts` |
| `pufom.auth.lastFarmId` | `deviceSession.ts` |
| `pufom.auth.lastFarmName` | `deviceSession.ts` |
| `pufom.unlock.sessionUnlocked` | `unlockPin.ts` |
| `pufom.farmSettings.{farmId}` | `farmSettingsLocal.ts` |
| `pufom_sync_peer_base` | `mdnsPeers.ts` (sessionStorage) |
| `pufom_last_sync_hub` | `mdnsPeers.ts`, `apiBase.ts` |
| `pufom_bread_trail_prefs` | `breadTrails.ts` |
| `pufom_share_crew_location` | `crewPresence.ts` |
| `pufom_presence_device_id` | `crewPresence.ts` |

### `sentinut_*` (pre-PUFOM local — keep)

| Key pattern | File |
|-------------|------|
| `sentinut_basemap_skip_{farmId}` | `basemapPack.ts` |
| `sentinut_field_issues_{farmId}` | `localFieldIssues.ts` (legacy; superseded by IDB) |
| `sentinut_field_issues_archive_{farmId}` | `localFieldIssues.ts` |
| `sentinut_diary_events_{farmId}` | `localDiaryEvents.ts` (legacy) |
| `sentinut_local_map_{farmId}` | `localMapStore.ts` (legacy) |

### `pufam.*` (mist / new UI — preferred for new mist keys)

| Key | File |
|-----|------|
| `pufam.farmStoreBackend` | `farmStoreBackend.ts` |
| `pufam.financialSeasonStart.{farmId}` | `plugins/financials/src/financialSettings.ts` — workshop copy of `settings/financial` (season start, fuel, wage pool). Hosted farms use the Firestore doc. Added 2026-12-07 (`FINANCIALS_AND_INPUTS.md`) |
| `pufam.cropPlans.{farmId}` | `plugins/financials/src/cropPlanStore.ts` — workshop copy of `crop_plans`. Added 2026-12-07 |
| `pufam.commodityBudgets.{farmId}` | `plugins/financials/src/commodityBudgetStore.ts` — workshop copy of `commodity_budgets`. Added 2027-01-02 |
| `pufam.planInputs.{farmId}` | `plugins/financials/src/planInputStore.ts` — workshop copy of `plan_inputs`. Added 2027-01-02 |
| `pufam.productLibrary.{farmId}` | `plugins/financials/src/productLibraryStore.ts` — workshop copy of `inventory`. Added 2027-01-02 |
| `pufam.labourOperators.{farmId}` | `plugins/financials/src/labourStore.ts` — workshop copy of `labour_operators`. Added 2026-12-07 (`FINANCIALS_AND_INPUTS.md`) |
| `pufam.labourEntries.{farmId}` | `plugins/financials/src/labourStore.ts` — workshop copy of `labour_entries`. Added 2026-12-07 (`FINANCIALS_AND_INPUTS.md`) |
| `pufam.mist.session.v1` | `mistDeviceSession.ts` |
| `pufam.mist.sessionMeta.v1` | `mistDeviceSession.ts`. Non-secret. Carries `cloudFarmId` when the sealed FarmSeed beside it belongs to a **hybrid** farm — the Firestore farm id this mist identity mirrors (`FREENET_NETWORK_PACK.md` §3). Added 2026-09-11 |
| `pufam.mist.deviceKey` | `mistDeviceSession.ts` |
| `pufam.mist.hotPublish.v1.{farmId}` | `mistHotPublishMeta.ts` — last Hot publish hash/ts, FN02 URIs, minted join ticket |
| `pufam.mist.hotWatch.v1.{farmId}` | `hotWatchSync.ts` — last applied Hot-watch generation + hash + URI. Added 2026-09-12 |
| `pufam.mist.bonesPublish.v1.{farmId}` | `mistHotPublishMeta.ts` — same for the geometry bones publish |
| `pufam.mist.bonesPending.v1.{farmId}` | `mistHotPublishMeta.ts` — local paddock/pin/track save still waiting for a Freenet Bones PUT + watch bump. Added 2026-09-14 |
| `pufam.mist.hotPending.v1.{farmId}` | `mistHotPublishMeta.ts` — local Hot / farm-chat save still waiting for a Freenet Hot PUT + watch bump. Added 2026-09-15 |
| `pufam.mist.photoIndex.v1.{farmId}` | `mistPhotoBridge.ts` — last Freenet photo-index URI + hash. Added 2026-09-14 |
| `pufam.networkPacks.v1.{farmId}` | `plugins/freenet_host/src/freenetHostEnable.ts` — per-farm network-pack enable flags (`{ freenet_host: { enabled, changedAt } }`) for Freenet-native farms, whose farm meta is local. A cloud farm's flag lives on its farm doc instead — `farms/{farmId}.networkPacks.freenet_host`, §8 below (`FREENET_NETWORK_PACK.md` §3). Added 2026-09-10 |
| `pufam.mist.joinTicketDraft.v1` | `sessionStorage`, ticket only (`PUF-XXXX-XXXX`). Written by the login Freenet join step when a ticket was typed before the FarmCode; the join-ticket gate reads then clears it. **Never the FarmCode.** Added 2026-09-11 (`LOGIN_JOIN_SINGLE_BOX.md`) |
| `pufam.freenetHost.farmCodePromptDismissed.v1` | `localStorage` JSON map of cloud `farmId` → ISO time. Hides the post-sign-in “enter the FarmCode” prompt on that device for that farm. Added 2026-09-11 (`LOGIN_JOIN_SINGLE_BOX.md`) |
| `pufam.freenet.hostHoldOff.v1` | `sessionStorage` `1` while Settings **Stop Freenet on this device** has paused the node. Reconciler must not respawn until **Start Freenet** or the next farm open. Added 2026-09-14 |
| `pufam.farmFeed.lastSeen.v1.{farmId}` | Farm feed For you badge watermark (ISO time). Local only — not a settings doc, not Firestore. Added 2026-09-15 (`FARM_MESSAGING.md`) |
| `pufam.farmChat.log.v1.{farmId}` | Capped whole-farm chat cache (last **5** text lines). Hosted authority is `farms/{farmId}/farm_chat/log`; Freenet authority is Hot. Added 2026-09-15 (`FARM_MESSAGING.md`) |
| `pufam.farmChat.day.v1.{farmId}` | Today's full chat buffer (`{ date, messages }`) before midnight flush. Added 2026-09-15 (`FARM_MESSAGING.md`) |
| `pufam.farmChat.archiveIndex.v1.{farmId}` | Local cache of sealed chat-archive dates (not a live listen). Added 2026-09-15 (`FARM_MESSAGING.md`) |
| `pufam.harvestLoss.trays.v1.{farmId}` | Drop trays made on the farm (name, rectangle or round, centimetre sides). Device copy so the next paddock can use them. A harvest-loss save also copies the list onto `wheat_yield_loss`. Added 2026-10-30 (`WHEAT_YIELD_PLUGIN.md`) |

**Decision — 2026-09-16:** the `timeseries_demo` learning pack uses
`pufam.timeseries_demo.range` for a device-only `{ from, to }` date preference.
It is not a farm setting or sensor record; there is no settings document to wipe.

### CSS / DOM (non-storage)

New map overlay classes use **`pufam-*`** (`pufam-track-line`, `pufam-fill-water`, …) — safe to use in new UI; no migration.

---

## 6. Export & sync formats

Three distinct formats — **do not conflate**:

| Format | Discriminator | Extension / filename | Purpose |
|--------|---------------|----------------------|---------|
| **PUFOM bundle** | `format: "pufom"`, magic `PUFOM1\n`, gzip JSON | `.pufom` | Device-to-device / LAN sync; geometry + diary + issues (`pufomSync.ts`, `shared/sync/pufomBundle.ts`) |
| **Farm export** | `format: "farm-export"`, `v: 1` | `*_farm-export.json` | Human-readable archive → Excel — see [`FARM_EXPORT_JSON_XLSX.md`](FARM_EXPORT_JSON_XLSX.md) |
| **Mist join envelope** | (mist-v1) | `.pufam-join` (sketch) | Air-gapped crew join — see [`reference/MIST_NETWORK_STORAGE.md`](reference/MIST_NETWORK_STORAGE.md) |

**Rules:**

- Teach operators **`.pufom`** for sync and **`farm-export.json`** for spreadsheets — never rename one to the other.
- Future codec may accept both `PUFOM1` and `PUFAM1` magic — not implemented; document in Phase B before changing bytes.
- `farm-export` `source` field: `"firebase"` | `"local"` | `"mist"` — aligns with assembly path, not product name.

---

## 7. Mist storage keys (experimental)

Two layers — do not confuse:

| Layer | Example | Meaning |
|-------|---------|---------|
| **MistStore path** | `mist/v1/farm/{farmId}/hot/current` | Opaque storage key in `MistStore` (`units/mist-freenet/src/keys.ts`) |
| **HKDF domain** | `salt = "pufam-mist-v1"`, `info = "farm-seed"` | Derives `FarmSeed`, Freenet contract keys — frozen in mist-v1 |

**Kinds under `mist/v1/farm/{farmId}/`:** `bones/{assetId}`, `hot/{segment}`, `archive/{period}`, `manifest`.

**Hot-watch HKDF infos (2026-09-12, IKM = HotKey, not FarmSeed):** `freenet-hot-watch-slot`, `freenet-hot-watch-slot-key`, `freenet-hot-watch-envelope`. Do not reuse `freenet-hot` or the crew-join infos.

**FarmCode (recovery root — not day-to-day login):**

- Printable form: **`mist-fc-2  XXXXX-XXXXX-XXXXX-XX`** — 17 Crockford Base32 symbols (16 payload = 80 bits, + 1 check). Legacy **`mist-fc-1`** (27 symbols, 128-bit) is still accepted on entry but never minted. See MIST doc § FarmCode encoding.
- On entry the operator types **symbols only** — the `mist-fc-N` prefix and the dashes are filled in by the app, same as the join ticket.
- **FarmCode ≠ invite PIN** — production PINs use Firebase `access_pins`; mist uses InviteToken + JoinEnvelope.
- **FarmCode ≠ device unlock PIN** — 4–8 digit local lock only (`unlockPin.ts` / mist device PIN).
- **FarmSeed owner-only (Decision — 2026-09-12, implemented 2026-09-12).** Crew type only an invite (`PUF-` / grant), never a FarmCode. The invite unwraps HotKey / BonesKey, not FarmSeed. FarmCode remains the owner recovery root. Homes: [`LOGIN_JOIN_SINGLE_BOX.md`](LOGIN_JOIN_SINGLE_BOX.md), [`FREENET_NETWORK_PACK.md`](FREENET_NETWORK_PACK.md).
- **Crew InviteToken:** `PUF-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XX` — 26 Crockford symbols after `PUF-` (`units/mist-freenet/src/invite-token.ts`). Locates a public crew-join envelope. A short 8-symbol `PUF-XXXX-XXXX` is a leftover pointer and cannot unwrap FarmSeed or the crew envelope.

**Join ticket (short — points at a farm, does not open it):**

- Printable form: **`PUF-XXXX-XXXX`** — prefix `PUF`, then 8 Crockford Base32 symbols (`shared/sync/joinTicket.ts`).
- Resolves to a **join manifest v2** `{ v: 2, farmId, hotUri, bonesUri, role, permissions?, expires?, ticket, hotContentHash?, bonesContentHash?, cloudFarmId? }`. `cloudFarmId` (added 2026-09-11) is set only when the farm is a **hybrid** — a Firestore farm whose sealed mirror sits on Freenet — and names that Firestore farm so a joiner lands in a read-only mirror rather than believing it owns the farm. The sealed Hot blob carries the same id as `HotState.meta.cloud_farm_id`.
- Roles use the mist vocabulary **`owner | admin | farmer | viewer`** — never `worker`. Default for a shared ticket: `farmer`.
- **Join ticket ≠ FarmCode.** The ticket says *where* the farm is on Freenet; the FarmCode is what decrypts it. A ticket alone grants nothing. **Decision — 2026-09-12:** a crew invite must not carry FarmSeed; today's 40-bit `PUF-` pointer is too short to wrap the owner secret.
- **Classifier (login join box, 2026-09-11).** A bare 8-symbol string overlaps invite PIN, a prefix-dropped ticket body, and today's unprefixed hub pairing code (~60% of PINs sit in the alphabet intersection). The box **defaults to PIN** unless the string contains a non-PIN symbol (`0 1 I O`) or carries a `PUF-` / `HUB-` prefix. Unprefixed pairing codes are never classified as hub pairing; if pairing is ever offered at login, mint `HUB-XXXX-XXXX` as a new format (`LOGIN_JOIN_SINGLE_BOX.md`).
- **Short join ticket ≠ raw Freenet ticket** — the v1 `{ hotUri, bonesUri }` JSON is the *Advanced* fallback, not the thing operators are taught.
- LAN shelf: `tmp/lan-sync/join-manifests.json`; routes under `/api/sync/join-ticket`.

**IndexedDB for mist:** `pufam-mist-v1` (not `sentinut_*` or `pufom_*`).

---

## 8. Firestore path conventions

Top-level collections (production):

| Path | Purpose |
|------|---------|
| `farms/{farmId}` | Farm doc (`enabledModules`, `farmProfile`, `cropPacks`, `networkPacks`, …) |
| `farms/{farmId}.networkPacks.freenet_host` | Network-pack state for a **hybrid** farm: `{ enabled: boolean, mistFarmId: string, changedAt: ISO string, changedBy: uid }`. `mistFarmId` is the Freenet address family (derived from the FarmCode, not a secret) and survives `enabled: false` so re-enabling keeps the same mirror. **No FarmSeed, ever.** Owner/admin write, members read — same authority as `cropPacks`. Resolver `shared/farm/networkPacks.ts`; read through the existing farm-doc listener in `AuthContext`. Added 2026-09-11 (`FREENET_NETWORK_PACK.md` §3) |
| `farms/{farmId}/events/{id}` | Diary events (maps from local `diary` kind). Optional `photos[]` metadata — JPEG bytes live in Storage / Freenet, not in the doc |
| `farms/{farmId}/issues/{id}` | Active field issues. Optional `photos[]` (≤5); first/legacy `photoUrl` still points at `photo.jpg` |
| `farms/{farmId}/archived_issues/{id}` | Archived issues |
| `farms/{farmId}/blocks|pins|tracks|viewport/…` | Map geometry (cloud mirror) |
| `farms/{farmId}/settings/{doc}` | e.g. `safety`, `model_params`. `settings/financial` holds `currency`, `financialYearStart` (`MM-DD`), `defaultFuelPrice` (dollars per litre), `fuelLitresPerHa`, `defaultLabourRate` (wage pool in dollars; the key name stays), and `labourMode` (`pool` or `hours`). (`FINANCIALS_AND_INPUTS.md`) |
| `farms/{farmId}/financial_transactions/{id}` | Income and expense lines. Optional `blockId`. Optional `referenceId` points at an inventory product when the line came from a product use |
| `farms/{farmId}/budgets/{id}` | Category total for a calendar year. Not a crop price |
| `farms/{farmId}/inventory/{id}` | Product library (seed, fertiliser, chemical). The collection exists; the library page is Phase 3 of `FINANCIALS_AND_INPUTS.md` |
| `farms/{farmId}/crop_plans/{id}` | One crop on one block for one season: `season`, `blockId`, `crop`, `plantedHa`, optional `harvestedHa`, `tonnes`, and `soldTonnes`. Optional budget yields `yieldLow`, `yieldMid`, `yieldHigh` (t/ha) for that paddock. The hectares on a block cannot exceed `areaHa`. Blank tonnes are not zero. Added 2026-12-07; paddock yields 2027-01-02 (`FINANCIALS_AND_INPUTS.md`) |
| `farms/{farmId}/commodity_budgets/{id}` | Season budget prices for one commodity: `season`, `commodity`, optional `priceLow`, `priceMid`, `priceHigh` ($/t). Added 2027-01-02 (`FINANCIALS_AND_INPUTS.md`) |
| `farms/{farmId}/plan_inputs/{id}` | Planned input on one crop plan: `season`, `cropPlanId`, `blockId`, `productName`, `rate`, `rateUnit`, `unitPrice`, `priceUnit`, `cost`. Optional `productId`. Not a cash-book line. Added 2027-01-02 (`FINANCIALS_AND_INPUTS.md`) |
| `farms/{farmId}/labour_operators/{id}` | A person and their dollars per hour: `name`, `ratePerHour`. Added 2026-12-07 (`FINANCIALS_AND_INPUTS.md`) |
| `farms/{farmId}/labour_entries/{id}` | Hours on one block for one operation in one season: `season`, `blockId`, `operation`, `operatorId`, `operatorName`, `ratePerHour`, `hours`. The rate is the one logged, not a live lookup. Overhead, not a transaction. Added 2026-12-07 (`FINANCIALS_AND_INPUTS.md`) |
| `farms/{farmId}/harvests/{id}` | Harvest records |
| `farms/{farmId}/wheat_yield/{blockId}` | Wheat yield scout for one paddock (head counts, hectolitre, deduction, hectares). One document per paddock. Added 2026-09-29 (`WHEAT_YIELD_PLUGIN.md`) |
| `farms/{farmId}/wheat_yield_loss/{blockId}` | Crop assessment harvest-loss checks for one paddock. Each calculation has header width, spread width, crop, and drop trays. Optional `trays` lists trays made on the farm. One document per paddock. Does not replace the yield scout. Added 2026-10-29, drop trays 2026-10-30 (`WHEAT_YIELD_PLUGIN.md`) |
| `farms/{farmId}/tasks/{id}` | Tasks |
| `farms/{farmId}/presence/{uid}` | Crew GPS |
| `farms/{farmId}/mapHighlights/{id}` | Map overlay highlights |
| `farms/{farmId}/prescription_maps/{mapId}` | Prescription and reference maps. Optional `traceOverlay` holds a saved trace image URL, Storage path, opacity, and placement (`lat`, `lon`, `widthM`, `heightM`, `rotationDeg`). Image bytes are not in the document. Added 2026-12-21 |
| `farms/{farmId}/farm_chat/log` | Whole-farm chat — **one** rolling document, last **5** live lines + sealed `dayBlob`. Not a `messages` collection. Added 2026-09-15 (`FARM_MESSAGING.md`) |
| `farms/{farmId}/farm_chat/archive_index` | Capped list of archived chat dates (≤400). Admin read; getDoc on click. Added 2026-09-15 (`FARM_MESSAGING.md`) |
| `farms/{farmId}/farm_chat_archives/{yyyy-mm-dd}` | One sealed (gzip + AEAD) chat day. Admin read; getDoc on click. Documented as `farm_chat/archives/{date}` — Firestore needs even path segments so the collection is `farm_chat_archives`. Added 2026-09-15 (`FARM_MESSAGING.md`) |
| `farms/{farmId}/environmental_cache/{key}` | Per-farm env cache |
| `farms/{farmId}/nutrition_data/{id}` | Nutrition uploads |
| `farms_public/{farmId}` | Legacy nearby-discovery index (name + coarse location). **Withdrawn 2026-09-13** — Express no longer writes or lists it; rules stay deny-all |
| `users/{uid}` | Membership, role, modules, `authEpoch`, optional `canSendNotifications` (farm admin grant; admins may send without it). Client writes cannot change that flag |
| `users_public/{uid}` | Display-safe profile |
| `users/{uid}/notify_devices/{id}` | This person's web push tokens. Admin SDK only. Added 2026-09-30 (`FARM_MESSAGING.md`) |
| `users/{uid}/notify_quota/hour` | Hourly send counter for directed alerts. Admin SDK only. Added 2026-09-30 |
| `access_pins/{hash}` | Invite PIN hashes (admin SDK only) |
| `chill_cache/{station-season}` | Shared chill aggregates |
| `weather_cache/…` | DPIRD station cache (functions) |

**Naming rule:** Subcollection ids are **domain nouns** (`events`, not `diary`), while local IndexedDB uses kind `diary` — mapping lives in `flushFarmOutbox.ts`. Timed map overlays: local kind `map_highlights` → `farms/{farmId}/mapHighlights/{id}`.

**Firebase Storage (photos — Decision — 2026-09-14):**

| Path | Use |
|------|-----|
| `farms/{farmId}/issues/{issueId}/photo.jpg` | First / legacy issue photo — **do not rename** |
| `farms/{farmId}/issues/{issueId}/{photoId}.jpg` | Extra issue photos (same folder; `photoId` is opaque, never a paddock or person name) |
| `farms/{farmId}/events/{eventId}/{photoId}.jpg` | Diary photos (wire `events`; UI still says diary) |
| `farms/{farmId}/prescription_maps/{mapId}/overlay.jpg` | Saved trace image for a prescription reference layer. Added 2026-12-21 |

Export zip is flat: `photos/{issueId}_{photoId}.jpg` and `photos/{eventId}_{photoId}.jpg`. Who / where / when live on the record (`createdAt`, `createdBy`, optional `blockId`, `directedAt*` only when the diary/highlight already has an assignee). Max **5** photos per issue and per event. Freenet: `mist/v1/farm/{id}/hot/photo/{issueId}/{photoId}` (legacy first photo stays `hot/photo/{issueId}`) and `mist/v1/farm/{id}/hot/photo/event/{eventId}/{photoId}` — HotKey only, never FarmSeed. **Planned 2026-09-15, not shipped:** multi-part additive keys `…/hot/photo/{issueId}/{photoId}/p/{i}` and `…/hot/photo/event/{eventId}/{photoId}/p/{i}` — [`FREENET_ISSUE_PHOTOS.md`](FREENET_ISSUE_PHOTOS.md). Do not rename the single-blob keys.

---

## 9. Documentation procedures

### Where plans live

| Location | Use for |
|----------|---------|
| **`Plans/*.md`** | Durable design, roadmaps, acceptance criteria, naming-adjacent specs — the **live** set (see folder convention below) |
| **`Plans/reference/`** | Finished designs the code still cites by `§` number and that an agent needs to read, not act on (Freenet desktop / APK plugin, mist storage, two-Fedora join) |
| **`Plans/logs/`** | Append-only records: audit output, health-check runs |
| **`Plans/archive/`** | Closed work kept for history; every entry has a line in `archive/INDEX.md` naming the live doc that absorbed it |
| **`DEVELOPER_NOTES.md`** | Architecture audit, quick checklist, pointers to Plans — **not** a second naming glossary |
| **`README.md`** | Operator/dev onboarding, links into Plans |
| **`.github/PULL_REQUEST_TEMPLATE/`** | PR checklists (e.g. `crop-pack.md` for new/changed crop packs) |
| **`units/*/README.md`** | Package-local API notes (e.g. mist-freenet, puf-freenet-host) |
| **`desktop/README.md`** | Electron shell layout + build commands (plan stays in `Plans/`) |
| **`SITE_SYNOPSIS.txt`** | PUFworks-site module blurb — keep aligned with `brand.ts` |

### Adding or updating a plan

1. **Filename:** `SCREAMING_SNAKE.md` for topic plans (`FARM_EXPORT_JSON_XLSX.md`); short verb phrases OK (`RENAME_TO_PUFAM.md`, now archived).
2. **Header block:** Status, date, product name **PUF-AM**, one-line scope.
3. **Cross-link:** Add row to README “Development roadmap” table and a pointer in `DEVELOPER_NOTES.md` if the plan affects architecture or checklist.
4. **Experimental vs production:** Plans for mist, pre-release spikes, or workshop-only paths must state **“experimental — not production”** in the first screen (see [`reference/MIST_NETWORK_STORAGE.md`](reference/MIST_NETWORK_STORAGE.md)). Production auth remains [`AUTH_INVITE_PIN.md`](AUTH_INVITE_PIN.md).
5. **Naming changes:** Update **this file** first, then dependent plans — not the reverse.
6. **Commits:** Commit docs in the **same PR** as the feature they describe (user policy: no drive-by doc-only commits unless requested).
7. **Index:** Add the row to [`README.md`](README.md) (Plans index) in the same change. A plan that is not in the index does not exist to the next agent.

### Folder convention (2026-09-10)

| Folder | Holds | Rule |
|--------|-------|------|
| `Plans/` (top level) | Live specs, active plans, the roadmap, this file | Anything an agent may need to **act on**. Keep it small; when a plan closes, move it |
| `Plans/reference/` | Finished designs still cited from source comments (`Plans/reference/X.md §n`) | Content frozen: headings, `§` numbers and titles do not change. Only link paths may be edited |
| `Plans/logs/` | Append-only logs (`AUDIT_LOG.md`, `CODEBASE_HEALTH_CHECK.md`) | Prepend the newest entry; never rewrite older entries. `scripts/audit-codebase.mjs` allowlists these paths |
| `Plans/archive/` | Closed plans, superseded designs, decision records, moved-out history | Add a `> **Archived <date>.**` banner naming the successor, and a row in `archive/INDEX.md`. Do not delete |

**Moving a doc that code cites.** Source comments cite plans by path and section (`Plans/reference/APK_FREENET_PLUGIN.md §3a`, `SETTINGS_SYNC_AND_CREW.md §9`). Before moving or renaming any plan, `rg` the whole repo — `src/`, `server/`, `shared/`, `desktop/`, `functions*/`, `plugins/`, `units/`, `scripts/`, `tests/`, `.github/`, `.coderabbit.yaml`, `*.json`, `*.yml` — for the filename, and update every code comment, script string, config path and CI message **in the same commit** as the move. If a citation lives somewhere that cannot be edited safely (a compiled artefact), do not move the file. Never renumber a `§` in a doc that code cites; append new sections after the existing numbered ones instead.

**Merging a doc.** Keep every decision, dated line and open item; drop only duplication and superseded narrative. Leave a tombstone at the old path only if a code comment cites it and cannot be updated; otherwise `git mv` into `archive/` and record the absorbing doc in `archive/INDEX.md`.

### When to touch `DEVELOPER_NOTES.md`

- New major subsystem or danger zone in §2 / §4.
- Roadmap step status changes (§5) — mirror [`ROADMAP.md`](ROADMAP.md).
- New Plan that operators/agents need from the architecture index — **one link**, not full duplication.

---

## 10. Legacy vs preferred — decision matrix

| Context | Preferred (new work) | Keep legacy (do not rename without migration) |
|---------|----------------------|-----------------------------------------------|
| UI / docs / marketing | **PUF-AM**, Ag Manager | — |
| npm / Cloud Run / mDNS | — until Phase B | `walnut-farm-manager`, `pufom-*` service |
| Sync bundle | — | `.pufom`, `PUFOM1`, `format: "pufom"` |
| Local entity IDB | — | `pufom_farm_local` |
| Geometry / basemap IDB | — | `sentinut_*` DB names |
| localStorage session/sync | — | `pufom_*`, `sentinut_*` |
| Mist IDB + HKDF | **`pufam-mist-v1`**, `pufam.*` keys | — |
| MistStore paths | **`mist/v1/...`** | — |
| Android | — | `com.sentinut.farm` |
| Auth synthetic email | — | `@sentinut.local` |
| CSS map classes | **`pufam-*`** | — |

**New IndexedDB or localStorage keys:** use **`pufam.`** or **`pufam-`** prefix unless extending an existing `pufom_*` / `sentinut_*` store.

**Map highlight input (session only, 2026-09-12):** `highlightDrawMode` is `'points'` (tap vertices) or `'paint'` (finger/mouse stroke). UI labels: **Click points** / **Paint**. Remembered in `sessionStorage` as `pufam.highlightDrawMode`. Not on the wire or in IndexedDB. CSS while painting: `pufam-highlight-paint`. Paint samples the whole finger path in screen pixels, buffers it to a corridor polygon, and unions further strokes into one zone until Send. Compose sheet: `pufam-highlight-compose`.

---

## 11. Code rename backlog (docs only — not this pass)

Track in [`archive/RENAME_TO_PUFAM.md`](archive/RENAME_TO_PUFAM.md) Phase B. High-impact items:

- Cloud Run service + URL alias
- mDNS `_pufam-sync._tcp` dual-advertise
- Optional `PUFAM1` magic alongside `PUFOM1`
- npm package rename
- Migrate legacy `localStorage` issue/diary keys fully into `pufom_farm_local` (code cleanup)
- ~~Local clone folder rename `Walnut_farm_manager` → `PUF-AM`~~ — done 2026-09-02. Docs only: no code ever read the folder name. The npm `name` is a separate item, still `walnut-farm-manager`

Do **not** rename `com.sentinut.farm` or wipe `sentinut_*` / `pufom_*` storage without explicit migration design.
