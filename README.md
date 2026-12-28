# PUF-AM — Ag Manager

Paddock-first farm tools for mixed enterprises — map areas and issues, a shared diary, seasonal records, and optional packs (crop tools, prescription maps, weed RX, field bins, sensors, farm feed, financials). Freenet is a separate experimental network pack.

**Repo:** [https://github.com/paraquatsundae/PUF-AM](https://github.com/paraquatsundae/PUF-AM) (local clone folder `PUF-AM`; the npm `name` is still `walnut-farm-manager` — see [`Plans/NAMING.md`](Plans/NAMING.md) §2).

**Brand:** **PUF-AM** = **PUF** (Prototype Until Failure workshop) + **AM** (Ag Manager). Formerly PUFOM / Orchard Manager — see [`Plans/NAMING.md`](Plans/NAMING.md) and rebrand checklist [`Plans/archive/RENAME_TO_PUFAM.md`](Plans/archive/RENAME_TO_PUFAM.md). In-app mark is the PUF emu; Android launcher uses a green farm variant so it stays distinct from other PUF apps.

**Display vs technical IDs:** Operators see **PUF-AM**. Wire/sync and storage legacy ids (`com.sentinut.farm`, `.pufom`, `pufom_*`, `sentinut_*`, …) — see [`Plans/NAMING.md`](Plans/NAMING.md).

**Live app:** [https://am.pufworks.farm](https://am.pufworks.farm) — Firebase project `pufworks-am`, Cloud Run service `pufom` in `australia-southeast1` (fallback [*.run.app](https://pufom-bg7cou2rcq-ts.a.run.app)). Redeploy: `npm run deploy:cloudrun`. Domain + APK releases: [`Plans/DEPLOY_CLOUD_RUN.md`](Plans/DEPLOY_CLOUD_RUN.md).

**Android APK:** [GitHub Releases latest](https://github.com/paraquatsundae/PUF-AM/releases/latest) (Actions workflow `release-apk.yml`).

**Local:** [http://localhost:3000](http://localhost:3000) via `npm run dev`.


## Paddock workflow

1. **Farm setup** — enterprises, people, mapped blocks (rarely changes).
2. **Farm map** — draw paddocks/blocks, drop issue pins, optional offline basemap pack.
3. **Farm diary** — plans, sprays, irrigation, nutrition applications, and work (system of record).
4. **Packs** — a farm admin turns tools on under **Settings → Plugins**. Crop checks (blight, chill, crop assessment) sit under Scout. Records and budgets (water, nutrition, drying) sit under Plan. Field bins and sensors sit with the field tools. Farm feed is on unless an admin hides it.
5. **Blight risk** *(walnut blight pack)* — Ji infection risk from the farm's bud-burst date, when that pack is installed.
6. **Water & nutrition** — log applications to the diary; water budget lives on the Water page.
7. **Harvest / drying** — yield under Records; dryer sessions under Crop. Crop assessment (wheat head counts and drop-tray harvest loss) is its own pack.

Home shows open issues and plans (plus a blight snapshot when the walnut pack is on). Financials and team tools remain under Records / System.

## Key features

* **Farm map** — Areas (blocks / paddocks), pins, tracks; issue → diary plan loop; offline map packs (Capacitor).
* **Farm diary** — Spray, water, nutrition, and work plans with filters and CSV export.
* **Packs** — Optional tools a farm admin installs under **Settings → Plugins**. Crop and field tools: walnut blight, chill portions, crop assessment, drying, water, nutrition, harvest, prescription maps, weed RX, field bins, sensors. Farm feed and financials are farm packs. Farm feed is on unless hidden. Financials stays on the admin grant. Freenet is a network pack, not a crop pack, and is not loaded on the hosted site. See [adding a pack](#adding-a-crop-pack).
* **Field bins** *(field bins pack)* — Place bins, tip with a chaser, load a truck, and keep a load diary. Filling from records which paddock a bin is being filled from without rewriting earlier loads.
* **Sensors** *(sensors pack)* — Name weather, soil, and irrigation pins and show which paddocks their coverage reaches. The pins stay on the map if the pack is removed.
* **Crop assessment** *(wheat yield pack)* — Wheat head-count yield, and harvest loss from drop trays.
* **Prescription maps** *(prescription map pack)* — Draw variable-rate zones, save them under `Rx_maps`, and export a John Deere shapefile. A placed trace image can be saved as a reference layer.
* **Weed RX** *(weed RX pack)* — Turn geotagged drone photos into a spot prescription. Weed RX sits under Prescription maps in the Crop menu.
* **Financials** *(financials farm pack)* — Paddock costs, revenue, crop plan, and labour. An admin sees it; a field PIN needs `financials` on the grant.
* **Water** *(water pack)* — Irrigation logging + seasonal ML budget on the Water page.
* **Nutrition** *(nutrition pack)* — Application diary (product, rate, N/P/K); soil lab XLSX import deferred.
* **Harvest** *(harvest pack)* — Per-block yield folders under Records.
* **Drying** *(drying pack)* — Dryer list and moisture sessions under Crop.
* **Farm setup** — Farm type, people, mapped blocks, map highlights.
* **Team** — Invite PIN auth, roles (admin / farmer / viewer); PIN presets clamp to farm modules and crop packs.

## Tech stack

* **Frontend**: React 19, TypeScript, Vite
* **Styling**: Tailwind CSS, Lucide React
* **State**: Zustand
* **Backend**: Firebase (Firestore, Auth), optional Cloud Functions for weather cache
* **Maps**: React Leaflet, Turf.js
* **Charts**: Recharts

## Getting started

### Prerequisites
* Node.js (v18 or higher recommended)
* npm or yarn
* A Firebase project

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/paraquatsundae/PUF-AM.git
   cd PUF-AM
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure secrets (local only — never commit)**
   ```bash
   cp firebase-applet-config.example.json firebase-applet-config.json
   cp .env.example .env
   ```
   Edit `firebase-applet-config.json` with your Firebase project credentials.
   Edit `.env` with your API keys:
   - `DPIRD_API_KEY` — WA DPIRD weather API (**server only** — never `VITE_`)
   - `TILE_UPSTREAM_URL` — optional; overrides the satellite imagery upstream (defaults to Landgate SLIP). Server only. See `Plans/API_KEY_SECURITY.md`
   - `VITE_CARTO_BASEMAP_KEY` — CARTO key for the street map and satellite place names. Request one at [carto.com/basemaps/apikey](https://carto.com/basemaps/apikey/). It is baked into the bundle that loads `.env`; do not commit the value
   - `ALLOWED_ORIGINS` — optional; comma-separated CORS allowlist. Unlisted origins get no CORS header
   - `APP_URL` — `http://localhost:3000` for local dev; Cloud Run URL after publish
   - `VITE_APP_URL` — optional; set to Cloud Run **App URL** after publish

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Opens at `http://localhost:3000`. Use invite PIN sign-in (or workshop mode if configured).

## Project structure

* `plugins/<id>/` — One crop pack each: `plugin.json` manifest plus the pack's whole implementation in `src/` (page, components, hooks, model). Not Freenet plugins.
* `src/components/` — Core UI components (map, diary panels, admin cards). Pack UI does not live here.
* `src/pages/` — Core views (Dashboard, Map, Diary, Farm setup, Settings, …). Pack pages ship inside their own `plugins/<id>/src/`.
* `src/packs/` — The seam between core and packs: `types.ts` (what a pack may register) and `registry.ts` (discovers `plugins/*/src/index.ts` at build time). Adding a pack does not edit either file.
* `src/lib/` — Core stores and domain logic (`farmDiary`, `farmAssets`, `mapStore`, …).
* `src/contexts/` — Auth and shared context.
* `src/services/` — Firestore/API helpers.
* `shared/farm/cropPacks.ts` — Pack catalog + Install/Activate/Deactivate/Delete helpers.
* `shared/weather/` — DPIRD client shared by server and functions.
* `Plans/` — Live specs and active plans; `Plans/reference/` finished designs cited from code, `Plans/logs/` append-only logs, `Plans/archive/` closed work. Index in [`Plans/README.md`](Plans/README.md).
* `DEVELOPER_NOTES.md` — Architecture notes and checklist.
* `AGENTS.md` — Entry point for AI agents: layout, hard rules, commands.

## Adding a crop pack

Crop packs are **in-app** capabilities (modules, routes, pack settings UI). They are **not** Freenet host plugins ([`Plans/reference/DESKTOP_FREENET_PLUGIN.md`](Plans/reference/DESKTOP_FREENET_PLUGIN.md)). Unpacking a zip does not register a pack.

**How-to (file list):** [`Plans/PLUGIN_AUTHORING.md`](Plans/PLUGIN_AUTHORING.md) — copy **chill portions**, not walnut blight.

| Doc | Use |
|-----|-----|
| [`Plans/PLUGIN_AUTHORING.md`](Plans/PLUGIN_AUTHORING.md) | **Start here** — files to add, `plugin.json`, what Install already does |
| [`Plans/CROP_PACK_PLUGIN.md`](Plans/CROP_PACK_PLUGIN.md) | Contract (D1–D15), farm-admin lifecycle, acceptance checks |
| [`Plans/PLUGIN_AUTHORING.md`](Plans/PLUGIN_AUTHORING.md) § Template pack | Chill portions — the pack to copy (merged 2026-09-10) |
| [`Plans/BLIGHT_ENGINE_PLUGIN.md`](Plans/BLIGHT_ENGINE_PLUGIN.md) | Walnut blight (legacy shared `model_params`) |
| [`.github/PULL_REQUEST_TEMPLATE/crop-pack.md`](.github/PULL_REQUEST_TEMPLATE/crop-pack.md) | PR checklist |

On-disk packages: [`plugins/README.md`](plugins/README.md).

## Development roadmap

Full index (every plan, its status, and where archived docs went): [`Plans/README.md`](Plans/README.md). The live docs most work touches:

| Document | Contents |
|----------|----------|
| [`Plans/NAMING.md`](Plans/NAMING.md) | Product, storage keys, export formats, Firestore paths, doc procedures — wins on any naming disagreement |
| [`Plans/ROADMAP.md`](Plans/ROADMAP.md) | Phase summary, open leftovers, Phase D/E trackers, progress log (Steps 1–13 detail in `Plans/archive/ROADMAP_HISTORY.md`) |
| [`DEVELOPER_NOTES.md`](DEVELOPER_NOTES.md) §5 | Quick-reference checklist |
| [`Plans/CODEBASE_HEALTH.md`](Plans/CODEBASE_HEALTH.md) | File-size limits, layering, review posture; gate is `npm run audit:codebase` |
| [`Plans/PLUGIN_AUTHORING.md`](Plans/PLUGIN_AUTHORING.md) | How to add a crop pack (start here); contract in [`Plans/CROP_PACK_PLUGIN.md`](Plans/CROP_PACK_PLUGIN.md) |
| [`Plans/BLIGHT_ENGINE_PLUGIN.md`](Plans/BLIGHT_ENGINE_PLUGIN.md) | Walnut blight pack settings home (reference crop pack) |
| [`Plans/API_KEY_SECURITY.md`](Plans/API_KEY_SECURITY.md) | DPIRD key server-only, tile proxy, Firebase key restrictions, BYO weather |
| [`Plans/DEPLOY_CLOUD_RUN.md`](Plans/DEPLOY_CLOUD_RUN.md) | Cloud Run deploy, `am.pufworks.farm` via Firebase Hosting rewrite, APK releases |
| [`Plans/FIREBASE_BILLING.md`](Plans/FIREBASE_BILLING.md) | Who pays for a cloud farm: enrolment gate, BYO Firebase, refuse-list |
| [`Plans/AUTH_INVITE_PIN.md`](Plans/AUTH_INVITE_PIN.md) | Invite PIN auth (production) |
| [`Plans/SETTINGS_SYNC_AND_CREW.md`](Plans/SETTINGS_SYNC_AND_CREW.md) | Settings → Sync, join tickets, auto-sync ladder, farm gateway — most-cited plan in source (`§n` references) |
| [`Plans/PUF_MESH_P2P.md`](Plans/PUF_MESH_P2P.md) | PUF-Mesh on branch `mesh`: other-farm P2P sync. Google hosted path stays on `master` |
| [`Plans/LOCAL_DATA_STORAGE.md`](Plans/LOCAL_DATA_STORAGE.md) | Every local store — IndexedDB, localStorage, Firestore paths, Android sandbox, Electron `userData`, LAN shelves — and which are authoritative rather than cache. |
| [`Plans/DEPLOY_CLOUD_RUN.md`](Plans/DEPLOY_CLOUD_RUN.md) § Android dev builds | Emulator / LAN / packaged APK workflows (offline-basemap history archived) |
| [`Plans/DPIRD_CACHE_FRESHNESS.md`](Plans/DPIRD_CACHE_FRESHNESS.md) | DPIRD overcall leftovers: `ensure-cache` 2-hour skip, dryer hourly proxy, chill completed-season freeze. |
| [`Plans/README.md`](Plans/README.md) | Index of every plan. September 2026 day-runs are closed; do not treat them as the current task list |
| [`Plans/FREENET_OPERATOR_FLOW.md`](Plans/FREENET_OPERATOR_FLOW.md) | Freenet start / send / join / People as the code stands today (experimental). Known holes §8; what is on Freenet §9 |
| [`Plans/FREENET_NETWORK_PACK.md`](Plans/FREENET_NETWORK_PACK.md) | The app's own Freenet client as a per-farm **network pack** on desktop and Android; native PUT everywhere; hybrid mirror for cloud farms. |
| [`Plans/APK_FREENET_HOST.md`](Plans/APK_FREENET_HOST.md) | Android host detail for the above (isolated process, Join + Send). Native PUT spike GO. |
| [`Plans/reference/MIST_NETWORK_STORAGE.md`](Plans/reference/MIST_NETWORK_STORAGE.md) · [`Plans/reference/DESKTOP_FREENET_PLUGIN.md`](Plans/reference/DESKTOP_FREENET_PLUGIN.md) · [`Plans/reference/APK_FREENET_PLUGIN.md`](Plans/reference/APK_FREENET_PLUGIN.md) · [`Plans/reference/MIST_TWO_FEDORA_FREENET.md`](Plans/reference/MIST_TWO_FEDORA_FREENET.md) | Experimental mist / Freenet design and build history — done, but cited by section number from source, so kept in place |

### Tests

```bash
npm test        # Vitest: blight model, dryer model, API health, DPIRD helpers
npm run lint    # TypeScript check
npm run build   # Production build
```

### Cloud Functions & production deploy

```bash
cd functions && npm install && npm run build
firebase deploy --only functions,firestore:rules,firestore:indexes
firebase functions:secrets:set DPIRD_API_KEY
```

Grant admin access:

```bash
npx tsx scripts/setAdminClaim.ts <firebase-auth-uid>
```

## Credit

Alex ([aleki51](https://github.com/aleki51)) made on-device diary saves durable and stored each local farm entity as its own IndexedDB record. A save commits on this device before cloud sync. See [`Plans/LOCAL_DATA_STORAGE.md`](Plans/LOCAL_DATA_STORAGE.md).

## Map attribution

The street map, and the place names drawn over the satellite view, are CARTO basemaps:

© [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, © [CARTO](https://carto.com/attribution/)

Satellite photos are © Western Australian Land Information Authority (Landgate) — SLIP, served by this app's `/api/tiles` proxy. The same credits appear on the map itself.

## License

MIT — see [`LICENSE`](LICENSE). Same terms as [PUF-mobile](https://github.com/paraquatsundae/PUF-mobile).

Secrets (`.env`, `firebase-applet-config.json`, `secrets/`) are gitignored. How to keep them off GitHub: [`SECURITY.md`](SECURITY.md).

Standalone chill engine (source): [PUFworks-chill_calculator](https://github.com/paraquatsundae/PUFworks-chill_calculator).

---

**Note:** Originally prototyped with Google AI Studio tooling. Generative AI / Predictive Insights features have been removed in favour of deterministic farm tools and diary-first workflows.
