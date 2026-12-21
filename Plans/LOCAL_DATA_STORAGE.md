# PUF-AM local data storage — full inventory

**Status:** Reference. Describes what is on disk as of ~2026-08-05 across all four shells (browser, Capacitor APK, Electron desktop, LAN hub).
**Date:** 2026-08-05
**Product:** PUF-AM (Ag Manager)

Every place PUF-AM keeps data on a device, what is in it, and — the question that actually matters during a recovery — **whether it is authoritative or a cache**.

**Naming policy lives in [`NAMING.md`](NAMING.md)** §4–5 and wins on identifiers. This file is the operational view: contents, lifetime, blast radius, and how each store is cleared. Freenet-specific state is described in more depth in [`archive/FREENET_CONTRIBUTE_AND_STORAGE.md`](archive/FREENET_CONTRIBUTE_AND_STORAGE.md) §6.

---

## 0. The short version

| Layer | Authoritative for | Notes |
|-------|-------------------|-------|
| **IndexedDB `pufom_farm_local`** | Diary, issues, archived issues on a **local-first or mist** farm | Also the outbox for a Firebase farm |
| **IndexedDB `sentinut_farm_geometry`** | Map geometry on a local-first or mist farm | Cloud mirror in Firestore for Firebase farms |
| **Firestore** | Everything on a **Firebase** farm | The shipping path |
| **Freenet** | Nothing, ever | Durability + transfer only ([`FREENET_OPERATOR_FLOW.md`](FREENET_OPERATOR_FLOW.md) §9.5) |
| **Paper FarmCode** | Mist recovery root | Never on any device by design |
| Everything else below | — | Cache, session, queue, or preference |

Two rules follow from that table and are worth stating before the detail:

1. **Clearing browser data on a mist device is destructive.** IndexedDB *is* the farm. On a Firebase farm the same act costs only unsynced outbox rows.
2. **A Firebase farm and a mist farm never share a store's meaning.** Same IndexedDB names, different authority.

---

## 1. IndexedDB

**Decision — 2026-09-15 (reliable diary saves).** Local entity upserts/deletes and
their outbox operation commit in one IndexedDB transaction. Diary screens await
that commit before reporting "Saved on this device"; cloud delivery is separate.
Diary mutations use the outbox as their only Firestore writer, with full-document
replacement semantics. Flushes serialize (across tabs when Web Locks are available),
and transaction-assigned sequence numbers order new operations even within one
millisecond. Rejected operations remain queued, and later edits to that entity do
not overtake them. Related issue transitions follow a successful diary save but
are not a cross-entity transaction. This does not implement multi-device conflict
resolution or fix cloud-cache reconciliation of pending deletions.

**Decision — 2026-09-15 (independent entity records).** Schema v2 keeps the database
name `pufom_farm_local`. Each diary/issue/archive/highlight is an `entities_v2` row
keyed by `[farmId, kind, entityId]`; indexes support farm/kind lists and farm-scoped
clearing. Single-record upserts/deletes never read or rewrite a collection array.
The outbox ordering counter lives in `metadata` and advances in the same transaction,
without scanning the pending queue. Counts use IndexedDB indexes rather than loading
every entity. Existing repository callers keep their API and entity payload shapes.

**Decision — 2026-09-18:** the v1-to-v2 migration is removed. Reinstallation must
explicitly clear the old `pufom_farm_local` database; reinstalling alone is not
assumed to clear browser/Electron data. Clearing loses local records and pending
outbox writes, so export anything needed first. The app initializes the schema
only for a fresh database and rejects an old schema with a reset-required message;
it does not automatically copy or delete old data. Existing v2 databases reopen
unchanged. V1-only builds cannot open a v2 database.

**Decision — 2026-09-29:** do not put that migration back. Hosted farms in use are
test farms; none have on-device diary data worth copying. Omega, created
2026-09-28, is the one farm with users and a drawn map. Those accounts and that
map live in Firestore (`users`, `farms/{id}/blocks`), not in `pufom_farm_local`,
so this schema reject does not require deleting Omega. A device that already
opened the old database clears site data or app storage once. No in-app copy and
no automatic delete of the old database.
Concurrent writes to distinct entities no longer replace each other's data. Full
upserts of the same entity still use last-committed-write semantics; explicit snapshot
replacement is still a replacement, not conflict resolution for stale imports.

Browser, Capacitor WebView, and Electron renderer all use the same set — Electron's live under its own `userData` (§5), the APK's under the app sandbox (§4).

| DB | Object stores | Contents | Authority | Written by |
|----|---------------|----------|-----------|------------|
| `pufom_farm_local` | `entities_v2`, `outbox`, `metadata` | One diary/issue/archive/highlight row per `[farmId, kind, entityId]`; pending writes and an atomic ordering counter (highlights keep their own cloud/LAN path) | **Authoritative** on mist / local-first; cache + queue on Firebase | [`localFarmRepo.ts`](../src/lib/localFarmRepo.ts), [`localFarmDb.ts`](../src/lib/localFarmDb.ts), [`flushFarmOutbox.ts`](../src/lib/flushFarmOutbox.ts), [`mapHighlights.ts`](../src/lib/mapHighlights.ts) |
| `sentinut_farm_geometry` | `geometry`, `pending` | Blocks, pins, tracks, saved viewport — one row per farm; `pending` is the geometry outbox | **Authoritative** on mist / local-first; mirrored to Firestore on Firebase | [`farmGeometryIdb.ts`](../src/lib/farmGeometryIdb.ts), [`farmGeometrySync.ts`](../src/lib/farmGeometrySync.ts) |
| `sentinut_basemap` | `basemap_packs`, `basemap_tiles` | Offline Esri tile packs: one pack row per farm, tiles keyed by `z/x/y` | **Cache** — re-downloadable, but expensive on shed Wi-Fi | [`basemapPack.ts`](../src/lib/basemapPack.ts) |
| `pufom_weather_cache` | `stations` | DPIRD station observations mirrored for offline blight/chill | **Cache** — derived, re-fetchable | [`weatherCacheIdb.ts`](../src/lib/weatherCacheIdb.ts) |
| `pufom_photo_outbox` | `photos` | Issue **and diary/event** photo blobs queued for Firebase Storage | **Queue** — the only copy until upload succeeds | [`photoOutbox.ts`](../src/lib/photoOutbox.ts) |
| `pufam_issue_photos` | `photos` | Compressed issue **and event** JPEGs (Freenet display + pre-upload). Decision — 2026-09-14 | **Authoritative** for Freenet photo bytes on this device until the peer GET | [`issuePhotoCache.ts`](../src/lib/issuePhotoCache.ts) |
| `pufam-mist-v1` | `entries`, `state` | `IndexedDbMistStore`: sealed mist entries keyed `mist/v1/farm/{farmId}/…`, plus persisted `contribute` flag | **Cache** of sealed payloads | [`units/mist-freenet/src/indexeddb-mist-store.ts`](../units/mist-freenet/src/indexeddb-mist-store.ts) |
| Firebase-managed | SDK internal | Auth token persistence, Firestore offline cache | SDK-owned — do not touch | `firebase` SDK |

**Do not rename any of these without a migration** — operators lose offline data. New mist-only stores use the `pufam-` prefix ([`NAMING.md`](NAMING.md) §4).

---

## 2. localStorage

### `pufom.*` / `pufom_*` — session, sync, preferences

| Key | Contents | Authority | File |
|-----|----------|-----------|------|
| `pufom.auth.lastDisplayName` | Last operator name, for *welcome back* | Preference | [`deviceSession.ts`](../src/lib/deviceSession.ts) |
| `pufom.auth.deviceRemembered` | Whether this device shows the fast path | Preference | `deviceSession.ts` |
| `pufom.auth.lastFarmId` / `.lastFarmName` | Last farm signed into | Preference | `deviceSession.ts` |
| `pufom.unlock.sessionUnlocked` | Device unlock satisfied this session | Session | [`unlockPin.ts`](../src/lib/unlockPin.ts) |
| `pufom.unlock.hash.{farmId}` / `pufom.unlock.salt.{farmId}` | Local device-PIN verifier — **not** farm key material, not the FarmCode | **Authoritative** for the local lock | `unlockPin.ts` |
| `pufom.unlock.setupDismissed.{farmId}` | Operator declined to set a PIN | Preference | `unlockPin.ts` |
| `pufom.farmSettings.{farmId}` | Per-farm local UI settings | Cache of Firestore settings where applicable | [`farmSettingsLocal.ts`](../src/lib/farmSettingsLocal.ts) |
| `pufom_last_sync_hub` | Last LAN hub base URL — read on cold start before any scan | Preference | [`mdnsPeers.ts`](../src/lib/mdnsPeers.ts), [`apiBase.ts`](../src/lib/apiBase.ts) |
| `pufom_bread_trail_prefs` | Bread-trail display prefs | Preference | [`breadTrails.ts`](../src/lib/breadTrails.ts) |
| `pufom_share_crew_location` | Crew GPS sharing opt-in | Preference | [`crewPresence.ts`](../src/lib/crewPresence.ts) |
| `pufom_presence_device_id` | Stable per-device presence id | **Authoritative** — regenerating creates a phantom crew member | `crewPresence.ts` |

### `sentinut_*` — pre-PUFOM local stores

| Key | Contents | Authority |
|-----|----------|-----------|
| `sentinut_basemap_skip_{farmId}` | Operator dismissed the basemap download prompt | Preference |
| `sentinut_field_issues_{farmId}` | Legacy issue list — **superseded** by `pufom_farm_local` | Legacy; read for migration |
| `sentinut_field_issues_archive_{farmId}` | Legacy archived issues | Legacy |
| `sentinut_diary_events_{farmId}` | Legacy diary | Legacy |
| `sentinut_local_map_{farmId}` | Legacy map store | Legacy |

Legacy keys are still read so an operator upgrading from an old APK does not lose records. Folding them into `pufom_farm_local` is Phase B ([`archive/RENAME_TO_PUFAM.md`](archive/RENAME_TO_PUFAM.md)).

### `pufam.*` — mist and new UI

| Key | Contents | Authority |
|-----|----------|-----------|
| `pufam.farmStoreBackend` | `firebase` \| `mist` — which backend this device uses | **Authoritative** for routing; flipping it changes which farm the app shows |
| `pufam.mist.session.v1` | Mist device session (unlocked state, farm binding). Since 2026-09-11 also holds `cloudFarmId` when the seed belongs to a cloud farm's Freenet mirror (hybrid, `FREENET_NETWORK_PACK.md` §3.5) — `pufam.farmStoreBackend` stays `firebase` on such a member device | **Authoritative** for the session |
| `pufam.mist.sessionMeta.v1` | Session metadata, including join-deferred state; non-secret `cloudFarmId` mirrors the sealed one so `farmPipes.ts` can answer `hybrid` without unlocking (2026-09-11) | Session |
| `pufam.mist.deviceKey` | Device key material for the mist session | **Authoritative** — losing it means re-entering the FarmCode |
| `pufam.mist.hotPublish.v1.{farmId}` | Last Hot publish: content hash, record counts, **FN02 Hot URI**, bones URI + hash, minted join ticket, role, expiry | **Authoritative** for "where this farm is on Freenet" — see below |
| `pufam.mist.hotWatch.v1.{farmId}` | Last applied Hot-watch generation + hash + URI (2026-09-12). Cheap ping cursor — not FarmSeed | Cache of “what this device last fetched” |
| `pufam.mist.bonesPublish.v1.{farmId}` | Same for the geometry bones publish | As above |
| `pufam.mist.photoIndex.v1.{farmId}` | Last Freenet photo-index URI + hash (2026-09-14) | Cache of “which photos this device last published / applied” |
| `pufam.farmFeed.lastSeen.v1.{farmId}` | Farm feed For you badge watermark (ISO). Added 2026-09-15 | Local UI only — not a farm record |
| `pufam.farmChat.log.v1.{farmId}` | Capped whole-farm chat cache (last 5). Added 2026-09-15 | Cache of hosted `farm_chat/log` / Freenet Hot chat |
| `pufam.farmChat.day.v1.{farmId}` | Today's full chat buffer. Added 2026-09-15 | Local day buffer until midnight flush |
| `pufam.farmChat.archiveIndex.v1.{farmId}` | Cached archive dates. Added 2026-09-15 | Index only — blobs stay in Firestore / Hot |

**`pufam.mist.hotPublish.v1.*` is more load-bearing than it looks.** It holds the FN02 URIs this device published. Freenet has them, but nothing on the network will tell you the address — losing this row means a joiner needs a join ticket from the owner's hub, and the owner needs to publish again. It is not a cache.

### sessionStorage

| Key | Contents | File |
|-----|----------|------|
| `pufom_sync_peer_base` | LAN peer chosen for this tab only | [`mdnsPeers.ts`](../src/lib/mdnsPeers.ts) |

---

## 3. Firestore — production cloud paths

Authoritative for a **Firebase farm**. Reproduced from [`NAMING.md`](NAMING.md) §8; that file wins on naming.

| Path | Contents |
|------|----------|
| `farms/{farmId}` | Farm doc — `enabledModules`, `farmProfile` |
| `farms/{farmId}/events/{id}` | Diary events (local kind `diary`) |
| `farms/{farmId}/mapHighlights/{id}` | Timed map highlights (local kind `map_highlights`; also in Hot) |
| `farms/{farmId}/farm_chat/log` | Whole-farm chat — one rolling doc, last 5 live + sealed today (2026-09-15) |
| `farms/{farmId}/farm_chat/archive_index` | Capped archived-day list — getDoc on click (2026-09-15) |
| `farms/{farmId}/farm_chat_archives/{yyyy-mm-dd}` | One sealed chat day — getDoc on click (2026-09-15) |
| `farms/{farmId}/issues/{id}` | Active field issues |
| `farms/{farmId}/archived_issues/{id}` | Archived issues |
| `farms/{farmId}/blocks\|pins\|tracks\|viewport/…` | Map geometry cloud mirror |
| `farms/{farmId}/settings/{doc}` | e.g. `safety`, `model_params`, `financial` |
| `farms/{farmId}/financial_transactions/{id}`, `inventory/{id}`, `budgets/{id}` | Financials ledger, product library, category budgets |
| `farms/{farmId}/crop_plans/{id}`, `labour_operators/{id}`, `labour_entries/{id}` | Season crop plan and labour hours |
| `farms/{farmId}/prescription_maps/{mapId}` | Prescription, reference, and weed RX maps. Optional `traceOverlay` is the saved trace placement; image bytes stay in Storage |
| `farms/{farmId}/harvests/{id}`, `tasks/{id}` | Harvest records, tasks |
| `farms/{farmId}/presence/{uid}` | Crew GPS |
| `farms/{farmId}/environmental_cache/{key}` | Per-farm environment cache |
| `farms/{farmId}/nutrition_data/{id}` | Nutrition uploads |
| `farms_public/{farmId}` | Legacy nearby-discovery index — **withdrawn 2026-09-13**, deny-all, Express no longer writes it |
| `users/{uid}` / `users_public/{uid}` | Membership, role, modules, `authEpoch` / display-safe profile |
| `access_pins/{hash}` | Invite PIN hashes — **admin SDK only** |
| `chill_cache/{station-season}`, `weather_cache/…` | Shared aggregates, DPIRD cache |

Firebase Storage holds issue photos at `farms/{farmId}/issues/{issueId}/{photoId}.jpg` (`photo.jpg` is first/legacy) and diary photos at `farms/{farmId}/events/{eventId}/{photoId}.jpg`, uploaded from `pufom_photo_outbox`. Max 5 per issue and per event. Who / where / when live on the record, not in the file name. A saved prescription trace image lives at `farms/{farmId}/prescription_maps/{mapId}/overlay.jpg`.

**Decision — 2026-09-14 (photos: keep path, ≤5 per issue, diary/events, record metadata + stable file id, flat export + Freenet-miss warning).** Do not rename `photo.jpg`. Diary wire is `events`. Freenet event slots are HotKey-only under `hot/photo/event/{eventId}/…`. Export zip is flat (`photos/{id}_{photoId}.jpg`); warn when the index / `hasPhoto` says a photo exists but this device has no JPEG in `pufam_issue_photos`. See [`NAMING.md`](NAMING.md) §8 and [`FREENET_NETWORK_PACK.md`](FREENET_NETWORK_PACK.md).

**Local kind → Firestore collection mapping** lives in [`flushFarmOutbox.ts`](../src/lib/flushFarmOutbox.ts) (`diary` → `events`).

---

## 4. Capacitor / Android

The APK stores nothing outside the standard WebView sandbox — there is no Capacitor Filesystem or Preferences plugin in the dependency list, and no Freenet state of any kind ([`reference/APK_FREENET_PLUGIN.md`](reference/APK_FREENET_PLUGIN.md)).

| Path (under `/data/data/com.sentinut.farm/`) | Contents | Authority |
|----------------------------------------------|----------|-----------|
| `app_webview/Default/IndexedDB/` | Every DB in §1, namespaced by the WebView origin | Follows §1 |
| `app_webview/Default/Local Storage/` | Every key in §2 | Follows §2 |
| `cache/`, `app_webview/Default/Cache/` | HTTP + tile cache | Disposable |
| *(read-only, in the APK)* `assets/public/` | The Vite bundle copied by `cap sync` | Build output |
| *(read-only, in the APK)* `assets/capacitor.config.json` | Generated at `cap sync` — includes `server.url` when built live | Build output |

Two operational consequences:

- **The WebView origin decides which sandbox the data lands in.** A packaged APK is `https://localhost`; a live-reload APK is `http://<lan-ip>:3000`. Switching between the two makes the farm appear to vanish — the data is intact under the other origin. This is the single most common "the tablet lost my farm" report, and it is why `apk:debug` builds packaged by default.
- **Android "Clear storage" wipes an entire mist farm** with no undo and no cloud copy. On a Firebase farm it costs the outbox.

Assets and outputs on the build box:

| Path | Contents |
|------|----------|
| `android/app/src/main/assets/public/` | Web bundle, overwritten by `cap sync` |
| `android/app/build/outputs/apk/debug/app-debug.apk` | The sideload artifact |
| `android/local.properties` | `sdk.dir` — machine-local, not committed |

---

## 5. Electron desktop (`userData`)

`~/.config/PUF-AM/` on Fedora, `%APPDATA%\PUF-AM\` on Windows. The directory name comes from `productName` — renaming it strands operator data ([`NAMING.md`](NAMING.md) §2).

| Path | Contents | Authority |
|------|----------|-----------|
| `desktop-prefs.json` | `{ mistEnabled }` — the launch opt-in, read by `main.ts` before any window exists, which is why it cannot live in `localStorage` | **Authoritative** for launch behaviour |
| `Local Storage/`, `IndexedDB/` (Chromium) | §1 and §2, for the renderer | Follows §1–2 |
| `freenet/config/` | App-owned node configuration | Node-owned |
| `freenet/data/` | Contract store and **peer identity** — deliberately not `~/.local/share/freenet`, which is why run 1 is a fresh Opennet peer | **Authoritative** for peer identity; deleting costs another 5–15 min bootstrap |
| `freenet/logs/` | Node logs | Disposable |
| `mist-freenet/` | `MIST_FREENET_ROOT` — see §6 | Mixed |

Shipped read-only beside the app:

| Path | Contents |
|------|----------|
| `resources/freenet/{freenet,LICENSE.md}` | Pinned node binary (0.2.135 since 2026-09-11; `fdev` no longer ships — PUT is the app's own WS client) |
| `resources/contracts/{pack,slot}-contract.wasm` | Pinned contracts — outside the asar because the native PUT clients read them off disk (`FREENET_PACK_WASM` / `FREENET_SLOT_WASM`) |
| `resources/app.asar` | Renderer bundle + main + inlined `server/`, `units/` |

`nsis.deleteAppDataOnUninstall: false` — an uninstall must not take the Freenet identity and mist cache with it.

---

## 6. Node-side mist root (`MIST_FREENET_ROOT`)

Set to `<userData>/mist-freenet` by the desktop at boot; the dev server falls back to `<cwd>/tmp/mist-freenet`.

| Path | Contents | Authority |
|------|----------|-----------|
| `_mist/freenet-index.json` | mist key → FN02 URI + content hash, **per device** | **Authoritative** for local addressing. Empty on a device that recovered from FarmCode — which is exactly why the pull path is `pullByUri` |
| `_mist/freenet-outbox.json` | Inserts queued while the node was down | **Queue** — the publish has not happened yet |
| `blobs/` | `DiskMistStore` sealed payload cache | Cache |
| `index.json` | Disk store entry index | Rebuildable |
| `state.json` | Persisted `contribute` flag and `maxBytes` budget | Preference |

---

## 7. LAN hub and temporary shelves

Relative to the hub process's `process.cwd()` — the repo root under `npm run dev`. Gitignored.

| Path | Contents | Authority | Lifetime |
|------|----------|-----------|----------|
| `tmp/lan-sync/join-manifests.json` | Short join ticket → join manifest v2 `{ v, farmId, hotUri, bonesUri, role, permissions?, expires?, ticket }` | **Authoritative** — the only place a `PUF-XXXX-XXXX` ticket resolves. Immutable Freenet URIs mean there is nowhere else to put it | Until expiry or the hub's tree is cleaned |
| `tmp/lan-sync/*` | Other LAN sync shelf files | Transfer buffer | Session |
| `tmp/mist-freenet/` | §6, when `MIST_FREENET_ROOT` is unset | Mixed | Until cleaned |

**These are on the owner's machine, not on Freenet.** Losing `join-manifests.json` invalidates outstanding short tickets; the farm is unaffected, but the owner must publish and mint again.

---

## 8. Build-time and machine-local files (not operator data)

| Path | Contents | Committed? |
|------|----------|------------|
| `dist/` | Vite output | No |
| `release/` | electron-builder artifacts | No |
| `vendor/freenet/<os>-<arch>/` | Fetched Freenet binaries, ~93 MB | No — `vendor/README.md` only |
| `secrets/`, `firebase-applet-config.json` | Firebase Admin credentials — **server only**, never in a desktop or Android build | No |
| `.env` | Local build/runtime flags | No — [`.env.example`](../.env.example) is |
| `android/local.properties` | `sdk.dir` | No |

---

## 9. Clearing data — what each action actually costs

| Action | Firebase farm | Mist farm |
|--------|---------------|-----------|
| Browser "clear site data" | Unsynced outbox rows, tile packs, weather cache | **The farm.** Recoverable only from the paper FarmCode + a Freenet publish, or another device |
| Android → Clear storage | As above | As above, plus the mist device session |
| Sign out | Session keys; local stores remain | Mist session locks; `pufam-mist-v1` remains |
| Uninstall desktop app | `userData` is left in place (`deleteAppDataOnUninstall: false`) | Same — the Freenet identity and mist cache survive |
| Delete `<userData>/freenet/data` | Nothing | Peer identity; another 5–15 min Opennet bootstrap. Published data is unaffected |
| Delete `_mist/freenet-index.json` | Nothing | Local URI addressing — need a join ticket or a republish |
| Delete `tmp/lan-sync/join-manifests.json` | LAN sync shelf | Outstanding short join tickets stop resolving |

---

## 10. Related

- [`NAMING.md`](NAMING.md) §4–5, §8 — authoritative names for every store and key
- [`FREENET_OPERATOR_FLOW.md`](FREENET_OPERATOR_FLOW.md) §9 — what is published, what is sealed, what is not on Freenet (merged from `archive/FREENET_CONTRIBUTE_AND_STORAGE.md`)
- [`reference/APK_FREENET_PLUGIN.md`](reference/APK_FREENET_PLUGIN.md) — why the Android column has no Freenet rows
- [`reference/MIST_NETWORK_STORAGE.md`](reference/MIST_NETWORK_STORAGE.md) — mist key design, FarmCode, Hot/Archive
- [`archive/OFFLINE_MAP_APK.md`](archive/OFFLINE_MAP_APK.md) — basemap packs and device transfer (archived; dev-build how-tos in [`DEPLOY_CLOUD_RUN.md`](DEPLOY_CLOUD_RUN.md))
- [`FARM_EXPORT_JSON_XLSX.md`](FARM_EXPORT_JSON_XLSX.md) — the human-readable export that reads all of the above
