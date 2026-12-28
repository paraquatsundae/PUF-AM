# Plans index

**Product:** PUF-AM — Ag Manager · **Updated:** 2026-12-23 (PUF-Mesh plan; branch `mesh` from `master`) · 2026-12-21 (prescription maps, weed RX, financials pack docs) · 2026-12-07 (financials and input library plan) · 2026-11-13 (About, README, and pack notes caught up with field bins, sensors, crop assessment, and the pack kinds) · 2026-09-15 evening (16 Sep day-run: health + structure; Linux↔APK chat parked) · 2026-09-15 (farm messaging is farm pack `farm_feed`, not core) · 2026-09-15 (farm messaging: feed + directed For you; DMs deferred) · 2026-09-15 (park Freenet photos; next: in-farm messaging) · 2026-09-15 (day-run: health + security + chill, then Freenet photos planned) · 2026-09-14 (three-device Bones milestone; bake 0.0.2) · 2026-09-10 consolidation: 37 docs → 20 live + 4 reference + 2 logs + 13 archived

One row per document. Status: **Live spec** (describes current behaviour; code depends on it) · **Active plan** (open work) · **Reference** (finished; cited by `§` number from source — headings frozen) · **Log** (append-only) · **Archived** (closed; kept for history under [`archive/`](archive/INDEX.md)).

Agents: read the repo-root [`AGENTS.md`](../AGENTS.md) first, then whichever row matches the task. Naming disputes are settled by [`NAMING.md`](NAMING.md); the folder rules are [`NAMING.md`](NAMING.md) §9 "Folder convention".

## Day runs

| Doc | Status | Purpose |
|-----|--------|---------|
| [`DAY_RUN_2026_09_16.md`](DAY_RUN_2026_09_16.md) | Active plan | **Tomorrow (2026-09-16):** `npm run audit:codebase`, then codebase structure / function ([`CODEBASE_HEALTH.md`](CODEBASE_HEALTH.md) layering, pack vs core, `farm_feed` size, leftover `harvest_drying`). **Not** Freenet photos, **not** 4G WakeLock, **not** Linux↔APK chat stability unless health is green and George asks. |
| [`DAY_RUN_2026_09_15.md`](DAY_RUN_2026_09_15.md) | Closed-enough | **15 Sep:** leftover 0.0.2 drafts (left unpublished), health + security + chill done; Freenet photos **planned** not shipped; farm feed + chat **shipped**. Residual: Linux ↔ APK farm chat unstable. **Handoff:** [`DAY_RUN_2026_09_16.md`](DAY_RUN_2026_09_16.md). |

## Product & naming

| Doc | Status | Purpose |
|-----|--------|---------|
| [`NAMING.md`](NAMING.md) | Live spec | Product names, env vars, storage keys, export formats, Firestore paths, documentation procedures and the `Plans/` folder convention (§9). Wins on disagreement. |
| [`ROADMAP.md`](ROADMAP.md) | Active plan | Phases A–C summary + verbatim open leftovers; Phase D/E trackers; progress log. Steps 1–13 detail is in `archive/ROADMAP_HISTORY.md` |
| [`FARM_TYPES.md`](FARM_TYPES.md) | Live spec | Enterprise catalog, paddock identity, map infrastructure types |

## Codebase health

| Doc | Status | Purpose |
|-----|--------|---------|
| [`CODEBASE_HEALTH.md`](CODEBASE_HEALTH.md) | Live spec | File-size limits, layering, concern/cost rules, debug + audit loop, **review posture** (CodeRabbit dismiss / flag lists). Enforced by `npm run audit:codebase`; read by CodeRabbit via `.coderabbit.yaml` |
| [`logs/CODEBASE_HEALTH_CHECK.md`](logs/CODEBASE_HEALTH_CHECK.md) | Log | Captured audit runs, newest first. Path is allow-listed in `scripts/audit-codebase.mjs` |

## Plugins & crop packs

| Doc | Status | Purpose |
|-----|--------|---------|
| [`PLUGIN_AUTHORING.md`](PLUGIN_AUTHORING.md) | Live spec | Start here to add a crop pack: files, `plugin.json`, what Install does, **template pack (chill portions)**. **Farm feed** and **Financials** are farm packs (`farm_feed`, `financials`, `kind: farm`), not crops — [`FARM_MESSAGING.md`](FARM_MESSAGING.md), [`FINANCIALS_AND_INPUTS.md`](FINANCIALS_AND_INPUTS.md) |
| [`CROP_PACK_PLUGIN.md`](CROP_PACK_PLUGIN.md) | Live spec | Contract (D1–D15), lifecycle, packaging, acceptance checks |
| [`NETWORK_PACK_PLUGIN.md`](NETWORK_PACK_PLUGIN.md) | Live spec | Network pack contract (`kind: network`): host capability, per-farm enable with a per-device node, surfaces, *not available on this device*. Consumer: `plugins/freenet_host/` |
| [`PLUGIN_PACK_LAYOUT.md`](PLUGIN_PACK_LAYOUT.md) | Active plan | Self-contained `plugins/<id>/src/` migration — Phases 0–1 done, Phase 2 open |
| [`BLIGHT_ENGINE_PLUGIN.md`](BLIGHT_ENGINE_PLUGIN.md) | Live spec | Walnut blight pack settings home and parameter slices |
| [`WHEAT_YIELD_PLUGIN.md`](WHEAT_YIELD_PLUGIN.md) | Active plan | Crop assessment: wheat head-count yield, and drop-tray harvest loss (shipped). The plan file still holds the open notes |
| [`FIELD_BINS_PLUGIN.md`](FIELD_BINS_PLUGIN.md) | Active plan | Field bins: map, Chaser, Truck, Bins, and a Loads diary (edit or undo a whole load). Filling from stamps the paddock on the next load and leaves earlier loads alone |
| [`../plugins/prescription_map/README.md`](../plugins/prescription_map/README.md) | Live spec | Prescription maps: zones, rates, John Deere shapefile, trace underlay, saved reference overlay |
| [`../plugins/weed_rx/README.md`](../plugins/weed_rx/README.md) | Live spec | Weed RX: geotagged drone stills to a spot prescription. Folder `Weed_rx`. Nested under Prescription maps |
| [`../plugins/financials/README.md`](../plugins/financials/README.md) | Live spec | Farm pack `financials`: paddock books, crop plan, labour. Not a crop pack |
| [`BLIGHT_VALIDATION.md`](BLIGHT_VALIDATION.md) | Active plan | Ji model science track, parity checks, open BV items |

## Ops, auth & billing

| Doc | Status | Purpose |
|-----|--------|---------|
| [`API_KEY_SECURITY.md`](API_KEY_SECURITY.md) | Live spec | DPIRD key server-only, tile proxy, Firebase web key restrictions, BYO weather rules, Landgate terms |
| [`DEPLOY_CLOUD_RUN.md`](DEPLOY_CLOUD_RUN.md) | Live spec | Cloud Run `pufom` in `australia-southeast1`, `am.pufworks.farm` via Firebase Hosting rewrite, APK releases (CI secret), **Android dev builds** (emulator / LAN / packaged) |
| [`FIREBASE_BILLING.md`](FIREBASE_BILLING.md) | Live spec / Active plan | Who pays for a cloud farm: enrolment gate (§5.1), BYO Firebase, refuse-list, open §5 items |
| [`AUTH_INVITE_PIN.md`](AUTH_INVITE_PIN.md) | Live spec | Production auth: owner flow, worker PINs, roles vs modules, revoke |
| [`HOSTED_MULTIUSER_AUTH.md`](HOSTED_MULTIUSER_AUTH.md) | Active plan | Hosted Firebase multi-user requirements: code lifetime, what ends a session, use cases and constraints. Edge cases, security, acceptance criteria, and unhappy-path tests come after it is confirmed |
| [`LOGIN_JOIN_SINGLE_BOX.md`](LOGIN_JOIN_SINGLE_BOX.md) | Active plan | One "Join a farm" box at `/login` classifying invite PIN / FarmCode / `PUF-` invite. **Decision — 2026-09-12 (implemented):** crew type only an invite; FarmSeed stays on owner devices; short 8-symbol ticket refused as unwrap |

## Data, sync & export

| Doc | Status | Purpose |
|-----|--------|---------|
| [`SETTINGS_SYNC_AND_CREW.md`](SETTINGS_SYNC_AND_CREW.md) | Live spec / Active plan | Settings → Sync, join tickets, auto-sync ladder, farm gateway, crew presence over Freenet (§5). Most-cited plan in source by `§n` — do not renumber |
| [`FARM_MESSAGING.md`](FARM_MESSAGING.md) | Active plan | Whole-farm feed + directed-at **For you** ping + **farm chat** (broadcast). **Farm pack** id **`farm_feed`**. **Phase 0 + Phase 1 chat shipped 2026-09-15**; live **5** + daily archive + admin **Download chat logs**. Hosted: `farm_chat/log` + capped archives (get-on-click). Freenet: HotKey on `hot/current` + `hot/chat-archive/{date}` + 20 s watch. **Residual — 2026-09-15:** Linux ↔ APK chat **unstable** (hash+URI / 20 s patched; AppImage ↔ tablet still flaky) — dive later. Phase 2 DMs / pair keys **deferred**. Photos stay parked. |
| [`LOCAL_DATA_STORAGE.md`](LOCAL_DATA_STORAGE.md) | Live spec | Every on-device store across browser, APK, Electron, LAN hub; authoritative vs cache |
| [`FARM_EXPORT_JSON_XLSX.md`](FARM_EXPORT_JSON_XLSX.md) | Live spec | `farm-export.json` and xlsx sheet shapes (v1 shipped) |
| [`FINANCIALS_AND_INPUTS.md`](FINANCIALS_AND_INPUTS.md) | Active plan | Farm pack `financials` (not core, not a crop pack): season book, crop plan with an area cap and a crop card, product library on `inventory`, fuel and labour as overhead (wage pool, or hours on a block). Deactivate hides it. Delete does not wipe the ledger. Phases 0–2 and 4 are in the tree; 3 and 5 are not |
| [`DPIRD_CACHE_FRESHNESS.md`](DPIRD_CACHE_FRESHNESS.md) | Active plan | `ensure-cache` gate, dryer hourly proxy, chill season freeze — design only |

## Freenet / mist / mesh (experimental — not production)

| Doc | Status | Purpose |
|-----|--------|---------|
| [`PUF_MESH_P2P.md`](PUF_MESH_P2P.md) | Active plan | PUF-Mesh for other farms: Iroh sidecar, beacon tokens, Perth relay + Shared Shed. Work on branch `mesh`. Google hosted path stays on `master` / `pufworks-am`. **Experimental — not production.** Cut 2026-12-23. |
| [`FREENET_OPERATOR_FLOW.md`](FREENET_OPERATOR_FLOW.md) | Live spec / Active plan | Create / recover / send / join / People as the code stands; source for in-app "How this works". **§8** the seven known holes (E-07: 1, 2, 6, 7 done; 3 copy done; 4 open; 5 advanced 2026-09-14 three-device Bones, still open). **§9** what is published, sealed, and never on Freenet. **Milestone — 2026-09-14:** three-device Bones paddock sync (bake **0.0.2**). **Next (2026-09-16):** [`DAY_RUN_2026_09_16.md`](DAY_RUN_2026_09_16.md) (health + structure). **Residual — 2026-09-15:** Linux ↔ APK farm chat unstable (hash+URI / 20 s patched; AppImage ↔ tablet still flaky). **Decision — 2026-09-15:** issue photos planned (parts + index), not shipped. Messaging is [`FARM_MESSAGING.md`](FARM_MESSAGING.md) (Phase 0 + Phase 1 shipped) |
| [`FREENET_ISSUE_PHOTOS.md`](FREENET_ISSUE_PHOTOS.md) | Active plan | Issue / diary photos over Freenet: pack PUT is **64 KiB**, product JPEG cap is **600 KB**. **Recommended:** HotKey-sealed content-addressed parts + existing photo index. **Planned 2026-09-15, not shipped.** |
| [`FREENET_NETWORK_PACK.md`](FREENET_NETWORK_PACK.md) | Active plan | The app's own Freenet client as a per-farm network pack on desktop and Android; native PUT everywhere; hybrid mirror for cloud farms; two-terminal goal. Decisions dated 2026-09-10 (E-08 umbrella). **Decision — 2026-09-12:** FarmSeed owner-only; crew invite unwraps Hot/Bones, not FarmSeed |
| [`APK_FREENET_HOST.md`](APK_FREENET_HOST.md) | Active plan | Network pack inside the APK; native PUT spike GO, phases 2–5 not built (E-08) — now Phase 3 of `FREENET_NETWORK_PACK.md` |
| [`reference/MIST_NETWORK_STORAGE.md`](reference/MIST_NETWORK_STORAGE.md) | Reference | Crypto, FarmCode, Hot/Archive contracts, frozen workshop decisions |
| [`reference/DESKTOP_FREENET_PLUGIN.md`](reference/DESKTOP_FREENET_PLUGIN.md) | Reference | Desktop installer + bundled Freenet node — phases 0–4 done, field-validated |
| [`reference/APK_FREENET_PLUGIN.md`](reference/APK_FREENET_PLUGIN.md) | Reference | Tablet reader, LAN hub, gateway, APK build wiring (§3a, §6, §7a, §8a, §8d cited from code) |
| [`reference/MIST_TWO_FEDORA_FREENET.md`](reference/MIST_TWO_FEDORA_FREENET.md) | Reference | Two-laptop Opennet smoke — PASSED 2026-08-04; § Freenet slot contract and § Short join ticket are cited from code |

## Logs

| Doc | Status | Purpose |
|-----|--------|---------|
| [`logs/AUDIT_LOG.md`](logs/AUDIT_LOG.md) | Log | `npm audit` baselines and remediation runs |
| [`logs/CODEBASE_HEALTH_CHECK.md`](logs/CODEBASE_HEALTH_CHECK.md) | Log | See Codebase health above |

## Archive

Closed or superseded docs live in [`archive/`](archive/INDEX.md) with a one-line index. They stay in the repo so history is greppable; a few are still cited from code comments by their archive path.

### Where did X go (2026-09-10)

| Was | Now | Content lives on in |
|-----|-----|---------------------|
| `Plans/MIST_TWO_LAPTOP_SMOKE.md` | [`archive/MIST_TWO_LAPTOP_SMOKE.md`](archive/MIST_TWO_LAPTOP_SMOKE.md) | `reference/MIST_TWO_FEDORA_FREENET.md` |
| `Plans/CODERABBIT_SLOP_FINDINGS.md` | [`archive/CODERABBIT_SLOP_FINDINGS.md`](archive/CODERABBIT_SLOP_FINDINGS.md) | `CODEBASE_HEALTH.md` § Review posture · `logs/CODEBASE_HEALTH_CHECK.md` |
| `Plans/CODERABBIT_SLOP_HUNT.md` | [`archive/CODERABBIT_SLOP_HUNT.md`](archive/CODERABBIT_SLOP_HUNT.md) | `CODEBASE_HEALTH.md` § Review posture (what `.coderabbit.yaml` now reads) |
| `Plans/RENAME_TO_PUFAM.md` | [`archive/RENAME_TO_PUFAM.md`](archive/RENAME_TO_PUFAM.md) | `NAMING.md` §1 · `ROADMAP.md` D-06 + rename leftovers |
| `Plans/SMOKE_TEST_LOG.md` | [`archive/SMOKE_TEST_LOG.md`](archive/SMOKE_TEST_LOG.md) | `ROADMAP.md` STEP-03 |
| `Plans/MAP_VIEWPORT_CULLING.md` | [`archive/MAP_VIEWPORT_CULLING.md`](archive/MAP_VIEWPORT_CULLING.md) | Not built; warn-only guard shipped (`src/lib/mapFeatureLoad.ts`) |
| `Plans/FREENET_HOLES.md` | [`archive/FREENET_HOLES.md`](archive/FREENET_HOLES.md) | `FREENET_OPERATOR_FLOW.md` §8 |
| `Plans/FREENET_CONTRIBUTE_AND_STORAGE.md` | [`archive/FREENET_CONTRIBUTE_AND_STORAGE.md`](archive/FREENET_CONTRIBUTE_AND_STORAGE.md) | `FREENET_OPERATOR_FLOW.md` §9 · `LOCAL_DATA_STORAGE.md` |
| `Plans/CHILL_PORTIONS_PLUGIN.md` | [`archive/CHILL_PORTIONS_PLUGIN.md`](archive/CHILL_PORTIONS_PLUGIN.md) | `PLUGIN_AUTHORING.md` § Template pack — chill portions |
| `Plans/OFFLINE_MAP_APK.md` | [`archive/OFFLINE_MAP_APK.md`](archive/OFFLINE_MAP_APK.md) | `DEPLOY_CLOUD_RUN.md` § Android dev builds + § Android APK releases · `ROADMAP.md` § Out of scope |
| `Plans/CREW_PRESENCE.md` | [`archive/CREW_PRESENCE.md`](archive/CREW_PRESENCE.md) | `ROADMAP.md` D-07 (P3 open) · `SETTINGS_SYNC_AND_CREW.md` §5 (P2b) |
| `Plans/MAP_OVERLAYS.md` | [`archive/MAP_OVERLAYS.md`](archive/MAP_OVERLAYS.md) | `ROADMAP.md` D-08 · `CODEBASE_HEALTH.md` § CPU / memory (500 ms rule) |
| `Plans/ROADMAP.md` Steps 1–13 detail | [`archive/ROADMAP_HISTORY.md`](archive/ROADMAP_HISTORY.md) | `ROADMAP.md` § Phases A–C summary + § Open leftovers |
| `Plans/DESKTOP_FREENET_PLUGIN.md`, `APK_FREENET_PLUGIN.md`, `MIST_NETWORK_STORAGE.md`, `MIST_TWO_FEDORA_FREENET.md` | `reference/` (same names, content unchanged) | — |
| `Plans/AUDIT_LOG.md`, `CODEBASE_HEALTH_CHECK.md` | `logs/` (same names) | — |

## Folder convention

`Plans/` top level holds what an agent or operator needs to **act on** today: live specs, active plans, the roadmap. `Plans/reference/` holds finished designs that source comments cite by `§` number — content frozen, only link paths change. `Plans/logs/` holds append-only records that `scripts/audit-codebase.mjs` allow-lists. `Plans/archive/` holds closed work, each with a banner and a line in [`archive/INDEX.md`](archive/INDEX.md). Moving any doc means `rg` for its filename across code, scripts, config and CI first, and updating those citations in the same change (`git mv` keeps history). Full rules, header block, filename and cross-link procedure: [`NAMING.md`](NAMING.md) §9.
