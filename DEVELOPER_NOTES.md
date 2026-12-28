# Developer Notes: Architecture

**Last updated:** 23 December 2026  
**Current shape:** One React SPA in three shells — workshop (`npm run dev`), Electron desktop (AppImage / portable exe), Capacitor APK. Firebase Auth + invite PIN is the shipping cloud path; mist/Freenet stays experimental. PUF-Mesh for other farms is planned on branch `mesh` and does not replace the Google host. Packs are folders under `plugins/<id>/`, discovered at build time.  
**Companions:** [`Plans/README.md`](Plans/README.md) · [`Plans/ROADMAP.md`](Plans/ROADMAP.md) · [`Plans/NAMING.md`](Plans/NAMING.md) · [`Plans/PLUGIN_AUTHORING.md`](Plans/PLUGIN_AUTHORING.md) · [`Plans/CROP_PACK_PLUGIN.md`](Plans/CROP_PACK_PLUGIN.md) · [`Plans/FINANCIALS_AND_INPUTS.md`](Plans/FINANCIALS_AND_INPUTS.md) · [`Plans/PUF_MESH_P2P.md`](Plans/PUF_MESH_P2P.md)

Packaging sizes as of 12 Aug 2026: AppImage **~157 MB**, Windows portable **~103 MB**, debug APK **~7.5 MB**. Mist opt-in is Settings (desktop prefs); `MIST_FREENET=1` is a workshop override.

## 0. Naming (display vs wire)

**Authoritative reference:** [`Plans/NAMING.md`](Plans/NAMING.md) — product names, env vars, IndexedDB/localStorage keys, mist paths, export formats, Firestore layout, doc procedures, legacy vs preferred.

Quick map: operators see **PUF-AM** (`src/brand.ts`); wire/sync stays **PUFOM** (`.pufom`, `pufom_*`, `_pufom-sync._tcp`); Android **`com.sentinut.farm`** and **`sentinut_*`** storage are frozen for continuity. Rebrand checklist: [`Plans/archive/RENAME_TO_PUFAM.md`](Plans/archive/RENAME_TO_PUFAM.md).

**Crop packs / Plugins** (Settings → Plugins; Install / Activate / Deactivate / Delete): crop and field tools (blight, chill, crop assessment, drying, water, nutrition, harvest, prescription maps, weed RX, field bins, sensors), the farm packs `farm_feed` and `financials`, and the Freenet network pack. **how-to** [`Plans/PLUGIN_AUTHORING.md`](Plans/PLUGIN_AUTHORING.md) · contract [`Plans/CROP_PACK_PLUGIN.md`](Plans/CROP_PACK_PLUGIN.md) · catalog `shared/farm/cropPacks.ts` and `shared/farm/farmPacks.ts` · pack code `plugins/<id>/src/`, discovered by `src/packs/registry.ts` at build time — a pack's UI wires itself, though its adapter / module id / catalog row in `shared/` are still hand-added · zip drop `plugins/` (`npm run plugins:verify|unpack|pack|list`) · Settings UI `src/components/PluginsPanel.tsx` · in-app explanation `src/pages/About.tsx` · PR [`.github/PULL_REQUEST_TEMPLATE/crop-pack.md`](.github/PULL_REQUEST_TEMPLATE/crop-pack.md). Freenet is listed under Network & storage (not a crop-pack Install). A crop pack is not a Freenet plugin.

### Mist network & storage (experimental)

**Firebase Auth + invite PINs remain the shipping path.** PUF-Mesh is a separate experimental plan for other farms, on branch `mesh`: [`Plans/PUF_MESH_P2P.md`](Plans/PUF_MESH_P2P.md). It does not change `pufworks-am` or `am.pufworks.farm`. A longer-term “mist” design (local-first + Reticulum on-farm mesh + Freenet-style encrypted peer redundancy, no email / no subscription cloud) is documented as an **experimental fork** — do not merge it over production auth until proven.

- **2026-09-11 — FarmCode-first login join.** `/login` lands on one box (`Plans/LOGIN_JOIN_SINGLE_BOX.md`). A ticket typed first is held (session draft, ticket only); the FarmCode is never in the ticket. Hosted web refuses Freenet codes (decision 5).

- Full plan: [`Plans/reference/MIST_NETWORK_STORAGE.md`](Plans/reference/MIST_NETWORK_STORAGE.md)
- **Phase 1 contract (frozen API, historical):** [`units/mist-freenet/`](units/mist-freenet/) — types + `MistStore` + `FarmStoreAdapter`. In-app wiring started at Phase 4.
- **Phase 2 local disk (done):** `DiskMistStore` + `sealHotPeriod()` in the same unit — Node-only persistence; import `./src/node.ts` from main process.
- **Phase 3 Freenet adapter (done):** `FreenetMistStore` + `FcpFreenetTransport` / `Freenet02WsTransport` / `MockFreenetTransport` — disk cache + put/get; import `./src/node.ts` or `./src/freenet.ts`.
- **Phase 4 app wiring (done):** FarmCode (`mist-fc-2` — 17 typed symbols / 80 bits; legacy 27-symbol `mist-fc-1` still recovers), `src/mist/` FarmStore factory + mist first-run at `/login/mist-new-farm`, Settings bones workshop. Default backend remains Firebase.
- **Phase 5 reload survival (done):** `IndexedDbMistStore`, encrypted device session + PIN unlock gate, bones persist across reload. Per-device only until Freenet sync.
- **Phase 6 FarmCode recovery (done):** `/login/mist-recover` — laptop B enters existing FarmCode → same `farmId` + local IndexedDB; blobs from laptop A stay local-only until Freenet sync ships.
- **Phase 7 local → Hot bridge (done):** `mistHotBridge.ts` — diary/issues from `pufom_farm_local` → `hot/current` (AEAD via `freenet-hot` HKDF); auto-publish when mist device session active; Settings workshop UI. Firestore/outbox unchanged.
- **Phase 8 two-laptop smoke (done, ~2026-08-03):** Pre-Freenet two-laptop pass — Laptop A create + local Hot; Laptop B **FarmCode recovery** → same `farmId` on localhost; bones/Hot per-device (expected). See [`Plans/archive/MIST_TWO_LAPTOP_SMOKE.md`](Plans/archive/MIST_TWO_LAPTOP_SMOKE.md).
- **Phase 9+ (pre-Freenet workshop frozen ~2026-08-03):** Reticulum unit, invite join QR, in-process Freenet client plug-in, cross-device bone sync, `sealHotPeriod` app trigger. **Phase 9 in-process Freenet plug-in — ws02 transport added ~2026-08-03** (Freenet 0.2 WebSocket on :7509 + legacy FCP; workshop publish/pull Hot).
- **Phase 9 disaster-recovery smoke (done):** `mistDisasterRecovery.ts` + Settings → *Freenet loss / recovery smoke* — publish Hot → Freenet, wipe local `pufom_farm_local` + hot/current, pull + rehydrate. FarmCode/device session preserved. Unit tests: `src/mist/mistDisasterRecovery.test.ts`.
- **Phase 10 two-Fedora Freenet (workshop, Option A):** Cross-laptop Hot + bones via **join ticket** (`{ hotUri, bonesUri }`). See [`Plans/reference/MIST_TWO_FEDORA_FREENET.md`](Plans/reference/MIST_TWO_FEDORA_FREENET.md). Option B (deterministic mutable contract) deferred.
- **Phase 10b production + local sidecar (~2026-08-03):** `am.pufworks.farm` ships mist UI (`VITE_MIST_EXPERIMENTAL=true`); Freenet API calls default to `http://127.0.0.1:3000` sidecar (`getMistFreenetApiBaseUrl`). Cloud Run sets `MIST_FREENET_DISABLED=1`. Each laptop runs `freenet network` + `MIST_FREENET=1 npm run dev` while browsing production HTTPS.
- **Phase 11 desktop installer + Freenet as an in-app plugin (planned + scaffolded ~2026-08-03):** [`Plans/reference/DESKTOP_FREENET_PLUGIN.md`](Plans/reference/DESKTOP_FREENET_PLUGIN.md) is authoritative. **Electron frozen** as the desktop shell (the Freenet peer, Express API, and mDNS hub are already Node/TypeScript; Tauri would need a Node sidecar to reuse any of it). v1 "plugin" = **[`units/puf-freenet-host/`](units/puf-freenet-host/README.md)** owning the lifecycle of a bundled `freenet` binary — no separate app, installer, service, or `npm run dev`. Targets: Fedora `rpm`/AppImage + Windows NSIS/portable. Plugin unit + tests, [`desktop/`](desktop/README.md) main/preload/local-API, wire adapter `server/freenetHostWire.ts`. APK out of scope; Firebase remains the default cloud path.
- **Phase 11a Electron shell (done ~2026-08-03):** `npm run desktop:dev` opens PUF-AM serving the built UI and `/api/*` from `127.0.0.1:<ephemeral>` — no `npm run dev`, no browser, no sidecar. Freenet resolves from `PATH` (bundling is Phase 2) and reports `managed` on a free port or `attached` to an existing workshop node, which it never kills. `src/lib/apiBase.ts` routes by path: same-origin for Freenet/sync/presence, `am.pufworks.farm` only for `/api/auth/*` and `/api/weather/*`, which need server-only secrets. Operator data lives under `~/.config/PUF-AM/` (`productName` in `package.json` — do not rename). `desktop/` stays out of the root lint; use `npm run lint:desktop`.
- **Phase 11b bundled Freenet binaries (done ~2026-08-04):** Freenet is pinned to **`v0.2.119`** in [`scripts/freenet-binaries.json`](scripts/freenet-binaries.json) (asset names, archive + extracted SHA-256, license digest, pack-contract digest and code hash). `npm run desktop:vendor` fetches `freenet` + `fdev` + upstream `LICENSE.md` into `vendor/freenet/<os>-<arch>/`, checksummed twice and marked executable; `vendor/` stays gitignored, the pins are committed. `npm run desktop:smoke:host` starts a real node from the resolved binary on a **spare port** and asserts `mode: managed`, `source: vendor` — it never attaches to or kills a workshop `freenet network` on `:7509`. `npm run desktop:verify:pack` re-checks the bundled `pack-contract.wasm` against `PACK_CONTRACT_CODE_HASH_B58`; a hermetic test does the same with no binaries installed. **Windows is no longer blocked** — `freenet.exe` + `fdev.exe` ship in the same release and are pinned and staged, but have not been *launched* (Phase 3, on the Windows box). Upstream `LICENSE.md` (AGPL-3.0) explicitly permits bundling the unmodified binary next to an app that talks to it over a network protocol, so PUF-AM's own licensing is unaffected.
- **Phase 11c installers (Fedora done ~2026-08-04; Windows installer pending a Windows host):** [`electron-builder.yml`](electron-builder.yml) packages Fedora `AppImage` + `rpm` and Windows `nsis` + `portable`, with `extraResources` putting the pinned binaries in `resources/freenet/` and the pack WASM in `resources/contracts/` — outside the asar, because `fdev --code` and the spawned node need real filesystem paths. `npm run desktop:dist:linux:appimage` produces a **~157 MB** `release/PUF-AM-0.1.0.AppImage` (was 164 MB at first package) that launches with **`mode=managed source=bundled`**, serves the UI + `/api/health` on `127.0.0.1:<ephemeral>`, and stops only its own node at quit (a workshop `freenet network` on `:7509` survived). Mist is opt-in from Settings (Phase 11f); `MIST_FREENET=1` remains a workshop override. Every `desktop:dist:*` script gates on the target platform's `vendor/`, `desktop:verify:pack --require-fdev`, a fresh bundle, and [`scripts/verify-desktop-deps.mjs`](scripts/verify-desktop-deps.mjs), which derives the packaged `node_modules` allowlist from the built bundle — that allowlist is what keeps the asar at 8.9 MB instead of shipping the renderer's ~400 MB of production dependencies. Two consequences elsewhere: `better-sqlite3` was dropped (unused, would force a native Electron rebuild) and `server/firebaseAdmin.ts` now loads the Admin SDK on first use, because it is a `devDependency` and a static import killed the packaged main process at boot. Windows: `desktop:dist:win` builds a complete `release/win-unpacked/` on Fedora but needs wine for NSIS, so the installer is built on the `C:\Projects` box; `freenet.exe` still has never been launched. The `rpm` leg needs `sudo dnf install rpm-build libxcrypt-compat` on Fedora 44.
- **Phase 11d packaged mist UI (fixed ~2026-08-04):** `MIST_FREENET=1 ./release/PUF-AM-0.1.0.AppImage` started a Freenet node but showed **no mist/Freenet options in Settings**. `VITE_MIST_EXPERIMENTAL` is inlined by Vite at *build* time, so the packaged bundle had the gate dead-code eliminated and no runtime env var could reach it. Desktop packaging now builds the renderer through `npm run desktop:build:web` ([`scripts/build-desktop-web.mjs`](scripts/build-desktop-web.mjs)), which defaults the flag to `true`; `VITE_MIST_EXPERIMENTAL=false` still packages a Firebase-only build. `isMistExperimentalEnabled()` additionally honours the preload bridge's `mistEnabled`, so the launch flag un-gates the UI at runtime too. Settings → *Mist workshop* now also carries **Start / Stop Freenet node** over the existing `puf-freenet:*` IPC, so the node can be started without relaunching.
- **Phase 11e two-laptop AppImage join (done ~2026-08-04):** The packaged AppImage completed a full A→B farm join over Freenet 0.2 Opennet with no terminal, no `npm run dev`, and no sidecar on either laptop — see the milestone below. This is the pass criterion Phase 3 was still carrying ("install on a machine with no Node, no npm, no Freenet, and complete a Freenet publish there"). Phase 4 is now about making that flow *pleasant*: mist opt-in from Settings instead of `MIST_FREENET=1`, a single join card on B, and a loopback guard.
- **Phase 11f quick-join UX (done ~2026-08-04):** Mist is now opt-in **from Settings** — the preference persists to `<userData>/desktop-prefs.json` ([`desktop/desktopPrefs.ts`](desktop/desktopPrefs.ts)) and `main.ts` reads it at boot, so an installed AppImage no longer needs `MIST_FREENET=1` on the command line; the env var survives as a workshop override that the UI reports rather than hides. Turning the checkbox on starts the node in the same session over new `puf-desktop:*-mist-preference` IPC. The operator-facing flow moved into [`plugins/freenet_host/src/MistFarmSyncCard.tsx`](plugins/freenet_host/src/MistFarmSyncCard.tsx) — one card that opens on **Join** when the device has never published and **Send** when it has, with a single readiness sentence, one **Connect** button that does node-then-peer, a copy box for the join ticket next to the FarmCode/PIN/ticket handoff list, and results in plain words instead of hashes. `MistWorkshopCard` stays as the diagnostics surface. Desktop also stops trusting its own config for Freenet routing: `getMistFreenetApiBaseUrl()` refuses any non-loopback base in the shell and `usesLocalFreenetSidecar()` is hard-false there, so the `am.pufworks.farm` sidecar is now strictly a browser/workshop pattern. Remaining Phase 4 item: the loopback bearer-token / IPC-only guard.
- **Phase 11g loopback guard + Windows artifacts (done ~2026-08-04):** The desktop's `127.0.0.1` API is no longer open to every process on the machine. `main.ts` mints 256 random bits per launch; [`desktop/loopbackAuth.ts`](desktop/loopbackAuth.ts) guards `/api/*` (all of it, not just Freenet) and 401s anything without the token, with `/api/health` and the static bundle left open. The renderer never holds the secret — `session.webRequest.onBeforeSendHeaders` adds `x-puf-desktop-token` to requests matching this launch's API origin, which authorises all ~40 existing `fetch` call sites without touching one of them, and keeps the header off `am.pufworks.farm`. IPC-only Freenet was considered and dropped: it would fork the call sites into two transports and leave `/api/sync/*` on HTTP anyway. Verified on the rebuilt AppImage — the renderer gets the API's own `404`, another process gets `401`, `window.pufamDesktop` exposes no token. On packaging: only the **NSIS uninstaller** step actually needs wine (NSIS builds it by *running* a Windows stub), so `npm run desktop:dist:win:portable` now produces `release/PUF-AM 0.1.0.exe` (portable, ~107 MB) and `release/PUF-AM-0.1.0-win.zip` **from Fedora**, both carrying `freenet.exe`/`fdev.exe`. electron-builder's own portable wine bundle (`toolsets.wine: '1.0.1'`) downloads but ships no `kernel32.dll`, so it does not rescue the installer leg — that still wants the Windows box. Deferred out of Phase 4: mDNS LAN-hub advertising, which needs a LAN-bound listener and its own auth story now that the loopback one is token-guarded.
- **Phase 11h short join tickets over LAN (done ~2026-08-04):** The join handoff was a JSON blob of two `FN02@…` URIs — fine with a clipboard, useless read off a whiteboard onto a phone, which is the handoff that actually happens. Laptop A now mints **eight Crockford Base32 symbols** (`PUF-K7M2-9Q4X`, 40 bits) alongside the publish and registers a **join manifest v2** — `{ v: 2, farmId, hotUri, bonesUri, role, permissions?, expires?, ticket }` — on its own LAN hub ([`shared/sync/joinTicket.ts`](shared/sync/joinTicket.ts), [`server/joinManifestStore.ts`](server/joinManifestStore.ts), [`server/joinTicketRoutes.ts`](server/joinTicketRoutes.ts)). Laptop B recovers with the FarmCode and lands on a **blocking** *Enter join ticket* screen ([`plugins/freenet_host/src/MistJoinTicketGate.tsx`](plugins/freenet_host/src/MistJoinTicketGate.tsx)) instead of an empty farm plus a scavenger hunt through Settings. **Freenet still carries every byte of farm data**; the LAN only carries the addresses, and a ticket is a capability rather than a key — the blobs it points at are AEAD-sealed under a FarmSeed-derived key, so it never substitutes for the FarmCode. Resolution happens **server-side in Node** (own shelf → owner-address hint → mDNS peers) because a page on `https://am.pufworks.farm` cannot fetch `http://192.168.x.x` without being blocked as mixed content; that also keeps CORS out of it. Roles use the mist vocabulary **`owner | admin | farmer | viewer`** (not `worker`), default `farmer`, with `permissions` reserved on the manifest for the grants the four names will not cover. `role` is an authority label, not a crypto boundary: it decides that only an `owner` is marched through `/farm-setup` ([`mistSetupDestination`](src/mist/finishMistFarmSetup.ts)) while a joiner's geometry arrives with the farm. Ticket → manifest sits behind [`JoinTicketResolver`](src/mist/joinTicketResolver.ts); `LanJoinTicketResolver` runs first and `FreenetSlotJoinTicketResolver` (below) is the fallback. **Known gap at the time:** the Electron shell bound loopback only and did not advertise on mDNS, so two AppImages could not discover each other — the joiner typed the owner's LAN address, or fell back to the raw FN02 ticket, which survives under *Advanced* on both cards. Tests: [`tests/joinTicket.test.ts`](tests/joinTicket.test.ts), [`src/mist/joinTicketResolver.test.ts`](src/mist/joinTicketResolver.test.ts), [`tests/api/joinTicketRoutes.test.ts`](tests/api/joinTicketRoutes.test.ts), [`src/mist/mistJoinRouting.test.ts`](src/mist/mistJoinRouting.test.ts).
- **Phase 11i storage choice on the start screen (done ~2026-08-05):** The two storage worlds were not equally visible: Freenet lived as two small “experimental” links at the bottom of the *Create a farm* tab, so an operator who wanted an offline farm had to first pretend to make a cloud one. `/login` now opens on a two-card chooser — **Cloud sync** (Firebase invite PINs, marked *Recommended*) and **Offline Freenet network** (*Experimental*, FarmCode + join ticket) — and the Freenet card leads to a second step with *Start a new farm* → `/login/mist-new-farm` and *Join a farm I already have* → `/login/mist-recover`. The chooser is deliberately gated by [`freenetOptionState()`](src/lib/loginStorageChoice.ts): mist on → both cards; a **desktop** shell with mist off → Freenet shown greyed pointing at Settings → *Farm sync between laptops*, because the node lives in that app; plain web / Capacitor → Firebase only, byte-identical to the production flow. Picking a card **does not** write `pufam.farmStoreBackend` — only [`finishMistFarmSetup()`](src/mist/finishMistFarmSetup.ts) does, so backing out of the Freenet path cannot strand a device on the mist FarmStore. A remembered Firebase device still lands straight on its PIN prompt ([`initialLoginStep()`](src/lib/loginStorageChoice.ts)), and the nearby-farms GPS lookup now waits for the cloud path to be chosen instead of firing behind the chooser. Tests: [`tests/loginStorageChoice.test.ts`](tests/loginStorageChoice.test.ts).
- **Phase 11j mist UI in the APK, honestly gated (done ~2026-08-05):** The tablet build had the same bug the AppImage had in Phase 11d and no way out of it. `VITE_MIST_EXPERIMENTAL` is inlined by Vite at build time, so `build:android` shipped an APK with the storage chooser dead-code eliminated — and Android has **no preload bridge**, so unlike desktop there is no runtime path that could bring it back. [`scripts/build-android-web.mjs`](scripts/build-android-web.mjs) is now the Android sibling of `build-desktop-web.mjs`: `VITE_CAPACITOR=1` plus the mist flag defaulted to `true`, with `--no-mist` for a Firebase-only APK. `npm run apk:debug` takes it the rest of the way — `cap sync` with `CAP_PACKAGED=1` (a live-reload APK points at `http://10.0.2.2:3000`, which is an emulator address and a blank screen on a real tablet) and `assembleDebug`. Verified: `app-debug.apk`, 7.3 MB, chooser and FarmCode flow present in `assets/public`. **Freenet is not in the APK and is not faked.** A tablet cannot host a node — no Node runtime, the whole Freenet client path is Express-side, Android will not `exec` a binary outside `nativeLibraryDir`, and PUT still needs `fdev` — so [`src/lib/freenetRuntime.ts`](src/lib/freenetRuntime.ts) answers *where is the node* once and everything reads it: `desktop-host`, `browser-sidecar`, `android-hub` (an APK built with `VITE_MIST_FREENET_API`, for the workshop), or `android-no-host`, which **removes the Connect button** and says Freenet lives on a PUF-AM laptop. Blocking beats letting it fail: `apiBase.ts` would send that fetch to `10.0.2.2:3000` and report a generic disconnect, which an operator in a paddock reads as bad signal. Phase 1 for tablets is the existing LAN path, not Freenet — see [`Plans/reference/APK_FREENET_PLUGIN.md`](Plans/reference/APK_FREENET_PLUGIN.md). Companion docs: [`Plans/archive/FREENET_CONTRIBUTE_AND_STORAGE.md`](Plans/archive/FREENET_CONTRIBUTE_AND_STORAGE.md) (contribute vs communicate, what is published, what is sealed), [`Plans/LOCAL_DATA_STORAGE.md`](Plans/LOCAL_DATA_STORAGE.md) (every local store across all four shells, authoritative vs cache). Tests: [`tests/freenetRuntime.test.ts`](tests/freenetRuntime.test.ts).
- **Phase 11k join slot — short tickets without the owner's Wi‑Fi (done ~2026-08-09):** Phase 11h's ticket only meant something to a hub on the owner's network. Lifting that needed a **Rust/WASM Freenet 0.2 contract**, the first compiled artifact this repo owns: [`units/mist-freenet/contracts/slot-contract`](units/mist-freenet/contracts/slot-contract). The obstacle was never Freenet's mutability — `ContractInterface` has `update_state` — it was the bundled **pack** contract's convention of `parameters = blake3(state)`, which makes an address a function of its content and is therefore circular for a lookup: a joiner holding only `PUF-K7M2-9Q4X` cannot compute an address that depends on the bytes it is trying to fetch. The slot contract puts a **derived slot id** in `parameters` instead, so `slot_id = HKDF(FarmSeed, "freenet-join-slot:" + ticket)` and `parameters = slot_id ‖ farm ed25519 pubkey` make the address `BLAKE3(code_hash ‖ parameters)` — computable by owner and joiner independently, by nobody else. **The FarmSeed is in the derivation on purpose:** a ticket overheard on its own points nowhere, and the network never sees a value derived from the ticket in the clear. State is a sequence-numbered, signed envelope around an AEAD-sealed `JoinManifestV2` the contract never reads; the verifying key lives in `parameters` rather than the state (otherwise anyone could put their own key at the same address), and `slot_id` is inside the signed message (otherwise a state signed for one ticket would verify in another ticket's slot, since both share a farm key). Signing and sealing happen **in the page**, so [`server/mistFreenetRoutes.ts`](server/mistFreenetRoutes.ts)'s two new routes are dumb byte movers that can neither read nor forge what they publish — and they inherit the existing paired-device token, since `/api/mist/freenet/` is already in `LAN_SCOPE_PREFIXES`. `FreenetSlotJoinTicketResolver` is **second** in `defaultJoinTicketResolvers()`: LAN still answers in milliseconds and still works with no internet, Freenet is what makes a ticket work three paddocks away. **Two pinned hashes, one artifact** — `SLOT_CONTRACT_CODE_HASH_B58` ([`units/mist-freenet/src/freenet02-slot.ts`](units/mist-freenet/src/freenet02-slot.ts)) and `slotContract.codeHashB58` ([`scripts/freenet-binaries.json`](scripts/freenet-binaries.json)) must both match the shipped WASM, because every slot address is derived from it; drift would let publishes succeed and land where nothing looks, so `npm run mist:build:slot` refuses to re-pin without `--accept-new-hash`. **What it does not lift:** the joiner still needs a Freenet node of its own and an unlocked device session, nothing prunes an expired slot the way a hub prunes its shelf (the joiner enforces `expires` after decrypting), and Opennet propagation still takes minutes after a send. Tests: 17 Rust unit tests including a byte-for-byte conformance check against the TypeScript encoder (`cargo test … --features contract`), [`units/mist-freenet/freenet02-slot.test.ts`](units/mist-freenet/freenet02-slot.test.ts), [`src/mist/joinSlotFreenet.test.ts`](src/mist/joinSlotFreenet.test.ts), [`tests/freenetVendorManifest.test.ts`](tests/freenetVendorManifest.test.ts), plus a live put/get against a real node (`FREENET_LIVE_WS=1 npm test -- units/mist-freenet/freenet02-slot-live.test.ts`).
- **Phase 11l join actually reachable — three bugs between the slot and a joiner (done ~2026-08-09):** Phase 11k built the slot; nothing could reach it. A tablet reported failing a join at `POST http://192.168.1.1205:3000/api/mist/freenet/peer/start`, and each layer of that one line was a separate defect. **(1) The Freenet resolver could never answer.** A slot address is derived from the FarmSeed a device PIN unlocks, and [`joinFarmWithShortTicket`](src/mist/mistJoinWithTicket.ts) forwarded `devicePin` to the rehydrate step but **not** to `resolveJoinTicket` — so `FreenetSlotJoinTicketResolver` failed with "unlock this device" on every PIN-locked device, which is the normal state after FarmCode recovery. Neither join surface collected a PIN at all. Both now do, and the PIN reaches the lookup ([`src/mist/joinTicketDevicePin.test.ts`](src/mist/joinTicketDevicePin.test.ts)). **(2) `peer/start` ran before every resolver and was allowed to fail the join.** [`MistJoinTicketGate`](plugins/freenet_host/src/MistJoinTicketGate.tsx) awaited a peer warm-up first, so an unreachable hub failed the join on the warm-up and no resolver ever ran — including the LAN one, which needs no Freenet. Worse, `mistFreenetFetch` defaults to a **300 s** ceiling, so a routable-but-silent hub bought a five-minute hang before any diagnosis. The start is now best-effort inside `try`/`catch`, skipped when `detectFreenetRuntime()` says there is no node, and the gate shows the honest no-host sentence instead of a `Connect Freenet` button. **(3) A remembered hub was never re-validated.** `pufom_last_sync_hub` survives `adb install -r`, so a value saved before the address field probed anything outlived its build; `getApiBaseUrl()` handed it to `fetch()` forever. The real hub was `192.168.1.205:3000` — the stored value had one extra digit, and an address that is not a URL rejects with the same bare `TypeError` as an unplugged laptop. Reads and writes now go through `normalizeHubBase()` ([`tests/apiBaseHubBase.test.ts`](tests/apiBaseHubBase.test.ts)). **Packaging was also incomplete:** `slot-contract.wasm` was not in `extraResources` and `FREENET_SLOT_WASM` was never exported, so a packaged desktop would have minted tickets whose slots it could not publish; and the slot's ed25519 signing added `@noble/curves`, which the asar allowlist did not carry — `desktop:verify:deps` refused to build, which is exactly its job. **Verified on hardware:** rebuilt APK on an SM-T545 now resolves the correct hub by NSD and polls `/api/mist/freenet/peer/status` against it; the mistyped address is gone. **What none of this changes:** a tablet still cannot host a Freenet node, and both the slot lookup and the Hot/bones pull are Express-side, so a tablet's route to a farm is always a hub — see [`Plans/reference/APK_FREENET_PLUGIN.md`](Plans/reference/APK_FREENET_PLUGIN.md) §7a for what "join from anywhere" does and does not mean on Android.
- **Network pack Phase 2 — native PUT everywhere, one binary (hermetic part done 2026-09-11):** Everything above that says "PUT goes through `fdev`" is history from this line on. [`Plans/FREENET_NETWORK_PACK.md`](Plans/FREENET_NETWORK_PACK.md) Phase 2 made the spike clients from `APK_FREENET_HOST.md` Phase 1 the *only* publish path: `Freenet02WsTransport.putBlob` now calls `BrowserFreenetPutClient` (so the host wire, the Express relay and the `FreenetMistStore` outbox all publish natively), and slot publish is `putJoinSlotNative` → `BrowserFreenetSlotClient` (PUT, then `UpdateData::State` with the real code hash when the slot already exists), shared by host and relay through `server/freenetSlotOps.ts`. The clients take an injected `webSocket` constructor rather than polyfilling a global — Node 22 and Electron both have `globalThis.WebSocket`. Deleted: `freenet02-fdev-put.ts`, `freenet02-fdev-slot.ts`, `fcp-freenet-transport.ts`, `fcp-protocol.ts`, the fdev slot live test, `FDEV_BINARY`/`PUF_FDEV_BIN` in the host unit, and the env vars `FREENET_TRANSPORT`, `FDEV_BIN`, `FREENET_FCP_*` ([`Plans/NAMING.md`](Plans/NAMING.md) §3). The node is pinned to **0.2.135** (`freenet --version` → `0.2.135 (ea1ff5f169bc)`); `fdev` is no longer fetched, pinned or bundled, so the vendor dir is one ~57 MB binary plus the licence. `verify-pack-contract.mjs` computes the code hash itself (BLAKE3 of the unwrapped module — what `fdev inspect` printed) and `build-slot-contract.mjs` is cargo-only, writing the 40-byte package header itself; a rebuild reproduces the pinned `slot-contract.wasm` byte-for-byte, so the slot hash was **not** re-pinned. New: `npm run mist:smoke:native` ([`scripts/smoke-freenet-native.ts`](scripts/smoke-freenet-native.ts)) starts the vendored node on a temp data dir, runs the four `FREENET_LIVE_WS=1` suites against it, and prints one verdict with the node version; `linux-x64` sits at `pending-live-check` in the manifest until that passes. **Not yet run:** that smoke, the Windows first launch, and the A→B desktop join through the native path. Hermetic proof: [`units/mist-freenet/freenet02-native-wire.test.ts`](units/mist-freenet/freenet02-native-wire.test.ts).

#### Milestone — three-device Bones paddock sync (2026-09-14)

**Tablet write → phone + Linux watch on Freenet 0.2 Opennet.** Clare Downs (do not delete; FarmSeed paper-only). Tablet SM-T545 created a paddock; phone SM-S911B saw it almost instantly; Linux AppImage **0.0.1** (21:35, leftover Freenet-native seed adopted) then caught up **all** paddocks, including ones made many hours earlier. The bake that records this is **0.0.2**. Experimental mist; public v 0.1 remains a future `0.1.0`. Hole 5 advanced, not closed. **Next (2026-09-15):** [`Plans/DAY_RUN_2026_09_15.md`](Plans/DAY_RUN_2026_09_15.md). Home: [`Plans/FREENET_OPERATOR_FLOW.md`](Plans/FREENET_OPERATOR_FLOW.md) §8.

#### Milestone — two-laptop AppImage join over Freenet Opennet (~2026-08-04)

**The first end-to-end PUF-AM desktop join.** Two Fedora laptops, both running the packaged `release/PUF-AM-0.1.0.AppImage` and nothing else — no `npm run dev`, no browser, no `freenet network` in a terminal, no sidecar. Laptop A published the farm (Hot + bones) and produced a join ticket; laptop B started **blank**, recovered the farm identity from the paper **FarmCode**, pasted the join ticket, and **fetched diary entries and map boundaries back over Freenet 0.2 Opennet**.

That closes the loop the whole mist design was aiming at: an operator's farm survives the loss of the machine it was created on, recovered from a code on paper plus an encrypted blob on a public peer-to-peer network, with no account, no email, no subscription cloud, and no server anyone has to run. Everything on the wire was sealed with FarmSeed-derived AEAD before it left laptop A — Freenet only ever saw ciphertext.

| Leg | What ran | Result |
|-----|----------|--------|
| A | AppImage, bundled Freenet (`mode=managed source=bundled`) | Publish farm → Hot + bones URIs → join ticket |
| B | AppImage on a machine with no farm data | FarmCode recover → same `farmId` → paste ticket → Fetch farm |
| Wire | Freenet 0.2 Opennet, pack-contract PUT/GET | Diary + blocks/pins/tracks/viewport landed on B |

**Status:** workshop bench pass on two laptops, not a paddock trial. Mist stays experimental behind `VITE_MIST_EXPERIMENTAL` + the mist backend toggle; **Firebase Auth + invite PIN remains the shipping path**. Known rough edges going into Phase 4: mist opt-in is Settings (Phase 11f); `MIST_FREENET=1` remains a workshop override. The join ticket is still a manual handoff (Phase 11h shortened it to eight symbols and Phase 11k's slot contract removed the requirement to be on the owner's Wi‑Fi, but somebody still reads it out), and the Opennet bootstrap wait is real. See [`Plans/reference/MIST_TWO_FEDORA_FREENET.md`](Plans/reference/MIST_TWO_FEDORA_FREENET.md) § AppImage A→B and [`Plans/reference/DESKTOP_FREENET_PLUGIN.md`](Plans/reference/DESKTOP_FREENET_PLUGIN.md) §14 Phase 3/4.

#### Milestone — Hot loss / Freenet recovery (ws02, ~2026-08-03)

**Workshop smoke succeeded:** Settings → *Freenet loss / recovery smoke* — publish Hot to Freenet 0.2 (`FREENET_TRANSPORT=ws02`, WebSocket `localhost:7509`), wipe local `pufom_farm_local` + mist `hot/current`, pull ciphertext and rehydrate diary/issues. FarmCode and mist device session preserved. Operator-reported successful rehydrate of **3 diary** entries; Freenet Hot contract hash prefix **`a31a5a98…`**. See [`Plans/archive/MIST_TWO_LAPTOP_SMOKE.md`](Plans/archive/MIST_TWO_LAPTOP_SMOKE.md) § Single-laptop disaster-recovery smoke.

#### Milestone — two-laptop FarmCode recovery (pre-Freenet, ~2026-08-03)

**Two-laptop FarmCode recovery succeeded (pre-Freenet):** Laptop B recovered the mist farm with paper FarmCode; the same identity path (`farmId`, FarmSeed HKDF keys) works offline on localhost. Bones and Hot remain **per-device** (not synced across laptops). Live Freenet go-live is **not** the next step without further workshop.

Firebase Auth + invite PINs remain the **shipping path**; mist stays an **experimental fork** behind `VITE_MIST_EXPERIMENTAL` / mist backend toggle.

#### Pre-Freenet workshop (frozen ~2026-08-03)

Team workshop captured the following before wiring live Freenet. Full detail: [`Plans/reference/MIST_NETWORK_STORAGE.md`](Plans/reference/MIST_NETWORK_STORAGE.md) § Pre-Freenet workshop decisions; unit notes: [`units/mist-freenet/README.md`](units/mist-freenet/README.md) Phase 8+.

**Unchanged constraints:**

- Mist remains an **experimental fork**; **Firebase Auth + invite PINs** stay the shipping path.
- **Two-laptop FarmCode recovery** succeeded pre-Freenet (~2026-08-03) — same `farmId`, per-device bones/Hot until sync ships.
- **Per-device Hot/bones** until Freenet (or interim LAN) cross-device sync is implemented.

**Frozen decisions (do not implement client yet):**

1. **Encrypt before upload** — farm ciphertext is sealed with Hot AEAD / FarmSeed HKDF **before** Freenet insert. Freenet CHK content-addressing is transport only; it is **not** a substitute for farm encryption.
2. **No splitfiles for KiB-class payloads** — Hot, bones, and manifest blobs stay on the **single-block CHK** path at KiB scale. Freenet splitfiles/fragmentation deferred until larger assets (e.g. tile packs, multi-MiB archives) need it.
3. **In-process Freenet client** — lightweight Freenet host runs **inside PUF-AM** as a **plug-in unit** (same compartmentalized pattern as `mist-freenet` today), **not** a separate always-on daemon the farmer must install or manage.
4. **Future fork: PUF-FN** — the in-app client will likely split into its own **PUF-FN** unit/repo later; plug-in boundary must stay clean for that fork. Product name: [`Plans/NAMING.md`](Plans/NAMING.md) §1.

**Still blocked (implementation):**

- Cross-device Hot/bones sync via in-process Freenet client — **Hot + Bones watch live 2026-09-14** (three-device paddock sync on Opennet; see milestone below). Archive / Manifest still deferred
- Reticulum unit, invite join QR, `sealHotPeriod` app trigger
- **Next (2026-09-15):** [`Plans/DAY_RUN_2026_09_15.md`](Plans/DAY_RUN_2026_09_15.md) — health + security, then Freenet photos (packet size; **planned**, not shipped — [`Plans/FREENET_ISSUE_PHOTOS.md`](Plans/FREENET_ISSUE_PHOTOS.md)); **parallel after 1–2:** chill portions / DPIRD ([`Plans/PLUGIN_AUTHORING.md`](Plans/PLUGIN_AUTHORING.md) § Template pack).

### Freenet operator flow (today)

Durable write-up of start / send / join / People as the code stands: [`Plans/FREENET_OPERATOR_FLOW.md`](Plans/FREENET_OPERATOR_FLOW.md). Known holes and the order we will address them: [`Plans/FREENET_OPERATOR_FLOW.md`](Plans/FREENET_OPERATOR_FLOW.md) §8 (merged from `FREENET_HOLES.md`, 2026-09-10). In-app **How this works** (same body as login) lives in [`plugins/freenet_host/src/FreenetHowItWorks.tsx`](plugins/freenet_host/src/FreenetHowItWorks.tsx) — button on Settings → Sync, Farm setup → People, and the join-ticket gate.

| | |
|--|--|
| Two secrets | Paper **FarmCode** (identity, shown once) + short **join ticket** `PUF-XXXX-XXXX` (handoff after Send). A cloud invite PIN opens neither. |
| Start | Welcome → How this works → farm name → write FarmCode → optional device PIN → `/farm-setup`. Nothing on Freenet until Settings → Sync → **Send**. |
| Add a person | Laptop only. Send mints a new ticket (default 7 days). Joiner already has the FarmCode, then types the ticket. Ticket lookup is LAN first, Freenet slot fallback; farm bytes always travel on Freenet. |
| People | That hub’s shelf. Revoke stops new resolves; a device that already joined keeps its FarmSeed copy. Hole 5 **advanced 2026-09-14** (tablet + phone + Linux Bones on Opennet) — still open until two Android devices exchange with no Freenet Android Node. Roles are UI bookkeeping — FarmCode is the crypto boundary. |

Phase 11a–11l above is how the machinery was built. The operator-flow plan is what an agent should read before changing Send, join, or People.

**Network pack in the APK (E-08):** operator name for Freenet under Settings → Plugins → Network & storage. Code `kind` stays `system` (`freenet_host`) — not a crop-pack zip. Implementation: isolated `:freenet` process + native PUT (no `fdev`). Umbrella plan (desktop + APK, per-farm enable, hybrid for cloud farms): [`Plans/FREENET_NETWORK_PACK.md`](Plans/FREENET_NETWORK_PACK.md); Android host detail: [`Plans/APK_FREENET_HOST.md`](Plans/APK_FREENET_HOST.md).

### Workshop hub keep-alive

Bare `npm run dev` started from a Cursor agent shell often dies when the agent turn ends (`ERR_CONNECTION_REFUSED` on `:3000`). For a durable workshop hub:

```bash
nohup bash scripts/dev-keepalive.sh >/tmp/pufam-dev-keepalive.out 2>&1 & disown
# health: http://localhost:3000/api/health  ·  log: /tmp/pufam-dev.log
```

## 1. The Good News: What We've Optimized
We have made some smart decisions that buy us time and performance:
*   **Decoupled UI (The Temporal Slider):** By ensuring the time-scrubbing slider only filters pre-loaded data, we prevented a catastrophic scenario where sliding the timeline would trigger hundreds of database queries per second.
*   **Aggressive Memoization:** We recently wrapped our heavy calculations (like `blockAnalytics` and `blockSprayEventsCache`) in React `useMemo`. This stops the app from recalculating the entire farm's risk profile every time a user clicks a button or opens a menu.
*   **Basic Caching & Normalization:** We implemented a cache for DPIRD weather data in Firestore and standardized station code logic (e.g., mapping Manjimup to the stable 'MA002' code). This prevents external API churn and ensures reliability for regional anchors. Remaining overcall (workshop `ensure-cache`, dryer hourly proxy, chill completed-season): [`Plans/DPIRD_CACHE_FRESHNESS.md`](Plans/DPIRD_CACHE_FRESHNESS.md).
*   **Traceability & Operator Context:** Added operator notation fields to Drying Bin readings and temperature logs, allowing non-numerical data (vent adjustments, visual observations) to be persisted alongside statistical curves.

## 2. The Danger Zones: Where We Will Break at Scale
Despite the optimizations above, the current architecture is still a "Prototype/Thick Client" model. Here is where it will fail under heavy load:

### A. Map Rendering Limits (DOM Overload)
*   **The Issue:** We are currently rendering every block (polygon), track (polyline), and event (marker) directly onto the Leaflet map at all times. 
*   **The Breakpoint:** Leaflet uses SVG/DOM elements for these layers. If a commercial farm has 2,000 blocks and 500 daily event markers, the browser has to manage 2,500+ complex DOM nodes. On a mobile device, this will cause severe frame-rate drops, battery drain, and eventually crash the browser tab due to memory exhaustion.
*   **The Enterprise Fix:** We need to implement **Marker Clustering** for pins/events, and transition to **Vector Tiles** or implement **Bounding Box Queries** (only loading and rendering the polygons that are currently visible within the user's screen coordinates).

### B. The "Thundering Herd" API Problem
*   **The Issue:** Our weather caching logic is triggered by the *client*. If the cache is expired, the client fetches the DPIRD API and saves it to Firestore.
*   **The Breakpoint:** Imagine 5,000 farm managers all opening the app at 7:00 AM. They all see an expired cache, and all 5,000 clients simultaneously request data from the DPIRD API before the first one can save the new cache to Firestore. We will instantly hit rate limits and be blocked by the weather provider.
*   **The Enterprise Fix:** We must move this to a **Backend Cron Job** (e.g., Firebase Cloud Scheduler). The server fetches the weather every hour in the background and updates Firestore. The clients *never* talk to the weather API directly; they only read the database.

### C. Payload Sizes & Database Read Costs
*   **The Issue:** When the app loads, we fetch *all* blocks, *all* tracks, and *all* events within a date range. 
*   **The Breakpoint:** As farms accumulate years of historical data, the JSON payload sent to the client will grow exponentially. Downloading 10MB of JSON over a weak 3G connection in an orchard will result in a massive loading screen delay. Furthermore, fetching 10,000 documents per user login will cause your Firebase read costs to skyrocket.
*   **The Enterprise Fix:** We need **Pagination** and **Data Aggregation**. We should only load the last 7 days of events by default. For historical analytics, the backend should calculate the summaries and store them in a single "Summary Document" so the client only pays for 1 database read instead of 10,000.

### D. Client-Side CPU Bottleneck
*   **The Issue:** Even with memoization, the actual math for the Blight Engine and Profitability calculations is happening on the user's device.
*   **The Breakpoint:** Older smartphones have weak CPUs. Forcing them to iterate through arrays of thousands of spray events to calculate protection windows will freeze the UI thread.
*   **The Enterprise Fix:** **Backend Offloading**. Complex business logic must be moved to Firebase Cloud Functions. The server does the heavy lifting and sends the client a simple, pre-calculated number.

## 3. AI Cost Management — removed

Gemini / LLM features (Predictive Insights, `aiService.ts`, Google Search grounding) have been **removed**. Remaining forecasting (blight) is deterministic model math, not generative AI.

---

## Summary Verdict
*   **Functionality:** Strong orchard tools remain (map, diary, blight, harvest, financials).
*   **Scalability:** Improved by Phase A–C work; still workshop-first for paddock UX.

To transition from a prototype to an enterprise platform, focus on **Backend Offloading** (Cloud Functions), **Data Pagination**, **Map Viewport Optimization**, and **paddock-first navigation**.

---

## 4. System Architecture & Data Flow

### High-Level Design
```mermaid
graph TD
    User((User))
    
    subgraph Frontend [Frontend React Vite]
        UI[Pages Dashboard Map Diary Blight Water Harvest]
        Stores[Zustand farmDiary mapStore fieldStore]
    end
    
    subgraph Logic [Domain logic]
        BlightEngine[blightModel]
        DryerEngine[dryingModel]
        FarmAssets[farmAssets dryers]
        WeatherSvc[weatherService DPIRD cache]
    end
    
    subgraph External [External]
        WeatherAPI[DPIRD Weather API]
        OpenMeteo[Open-Meteo archive]
    end
    
    subgraph Data [Firebase]
        Firestore[(Firestore)]
        Auth[Auth invite PIN]
        Functions[Cloud Functions weather cron]
    end
    
    User --> UI
    UI --> Stores
    UI --> BlightEngine
    UI --> DryerEngine
    BlightEngine --> WeatherSvc
    WeatherSvc --> Firestore
    Functions --> WeatherAPI
    Functions --> Firestore
    WeatherSvc --> OpenMeteo
    Stores --> Firestore
    UI --> Auth
    FarmAssets --> Firestore
```

### UML Class Diagram
```mermaid
classDiagram
    class DiaryApi {
        +getEventsPaginated()
        +saveEvent()
        +getSettings()
        +saveSettings()
    }
    
    class FarmAssets {
        +getFarmAssets(farmId)
        +saveFarmAssets(farmId, assets)
    }
    
    class BlightModel {
        +runBlightModel(startDate, endDate, ...)
    }

    class DryerModel {
        +calculateDryingPrediction(readings, targetMoisture)
    }
    
    class WeatherService {
        +fetchEnvironmentalData()
        +ensureCache()
    }
    
    class AuthContext {
        +user
        +userData
        +signInWithInvitePin()
    }
    
    BlightRisk --> BlightModel
    BlightModel --> WeatherService
    Harvest --> DryerModel
    FarmSetup --> FarmAssets
    FarmSetup --> DiaryApi
    DiaryApi --> Firebase
    AuthContext --> Firebase
```

### Key module explanations
*   **Paddock loop:** Map (blocks + issue pins) → Diary (plans / sprays / water / nutrition) → Blight (protection vs threat). Home surfaces open issues and plans.
*   **Farm setup:** Farm type, people, mapped blocks, map highlights. Water allocation and dryers live on the Water and Drying pack pages.
*   **Blight risk engine:** Migrating to **Ji et al. 2025** process model (see §4.2). Legacy PUFOM multiplicative index remains for Research / what-if until cut over is complete.
*   **Dryer engine:** Exponential decay fit on moisture readings for configured dryers.
*   **Nutrition / water pages:** Application diaries writing `DiaryEvent` records (soil lab XLSX deferred; `nutritionService` retained for later).
*   **Farm data export (v1 wired):** Human-readable `farm-export.json` (+ optional xlsx / photo zip) from local IndexedDB — parallel to Firestore; see [`Plans/FARM_EXPORT_JSON_XLSX.md`](Plans/FARM_EXPORT_JSON_XLSX.md). Complements `.pufom` device sync — does not replace it.
*   **Auth:** Invite PIN sessions (not Google-only). Workshop mode can run UI without Firestore. See §4.1 Auth UX.
*   **Weather:** Prefer Firestore cache + Cloud Functions refresh; client may ensure/backfill in dev.

### 4.0 Map tiles (18 Oct 2026)

Satellite photos come from Landgate through `/api/tiles`. The street map (`light_all`) and the place names drawn over satellite (`voyager_only_labels`) are CARTO raster tiles, requested by the browser. `VITE_CARTO_BASEMAP_KEY` in `.env` is what replaces the "API KEY REQUIRED" tiles; CARTO's terms forbid a server proxy, so this is the one client map key, and it is baked at build time rather than stored as a server secret. Credit on the map and in the README: © OpenStreetMap contributors, © CARTO. See [`Plans/API_KEY_SECURITY.md`](Plans/API_KEY_SECURITY.md).

### 4.1 Auth UX (invite PIN → device session → unlock PIN)

**Decision (July 2026):** Keep farm access via **invite PIN** (admin-minted). Do not add password / email recovery for `@sentinut.local` accounts.

| Phase | Behaviour | Status |
|-------|-----------|--------|
| **Now** | After first successful invite PIN + name sign-in, **remember this device**: Firebase Auth IndexedDB persistence. Reopening skips login until logout / wipe. Welcome-back + last farm (`deviceSession.ts`). | Implemented |
| **Now** | Optional **personal unlock PIN** (4–8 digits, per device / UID): setup prompt + Settings; soft lock gate + 15 min background relock (`unlockPin.ts`, `AppUnlockGate`). Invite PIN still required once per **new device**. | Implemented |
| **Later** | Biometric unlock (Capacitor) wrapping the same local unlock secret. | Planned |

Rationale: orchard tablets should stay open without re-typing the farm invite code every shift; unlock PIN adds a light privacy gate without inventing passwords for synthetic Auth emails.

Details: [`Plans/AUTH_INVITE_PIN.md`](Plans/AUTH_INVITE_PIN.md). What expires, and which actions log other devices out: [`Plans/HOSTED_MULTIUSER_AUTH.md`](Plans/HOSTED_MULTIUSER_AUTH.md).

### 4.2 Blight engine — Ji et al. 2025 core (July 2026)

**Decision:** Production Forecast / Historical blight risk will use the **Ji et al. 2025** mechanistic weather-based model (*Plant Disease* 109:1130–1141), not the homemade PUFOM T×W multiplicative index.

| Piece | Approach |
|-------|----------|
| Primary inoculum | \(Y_i = k(1-a^{\sum R})\), \(a=0.916\); orchard \(k\) from history / buds (later) |
| Infection | \(INFR = f(T)\times f(WD)\) — Beta (\(T_{\min}=10\), \(T_{\max}=24\)) × Gompertz wetness (published params frozen) |
| Incubation | 15–21 day delay (secondary inoculum) — next slice |
| Wetness (interim) | Rain + high-RH proxy (from local Mathematica notebook); target = hourly / on-farm LWD |
| Protection / chem-bio | Research sandbox only — not on Forecast/Historical |
| AU second track | Lang moisture-intensity overlay later (Ji notes XanthoCast weak in wet AU seasons) |

**Authoritative plan:** [`Plans/BLIGHT_VALIDATION.md`](Plans/BLIGHT_VALIDATION.md)  
**Code (in progress):** `shared/weather/jiBlightModel.ts` · golden fixture from notebook 32-day series  
**Local research pack:** `Documents\Agronomy'\2026\Walnut\Blight forecasting\` (Ji PDF + Mathematica notebooks)

Do **not** expose published Ji coefficients as farm “calibration” knobs — only orchard \(k\) (and optional density extension) are farm-tunable.

---

## 5. Production Roadmap — 13-Step Checklist

**Authoritative plan:** [`Plans/ROADMAP.md`](Plans/ROADMAP.md) — phase summary, open leftovers, Phase D/E trackers and progress log. Steps 1–13 task breakdown, acceptance criteria and dependency graph: [`Plans/archive/ROADMAP_HISTORY.md`](Plans/archive/ROADMAP_HISTORY.md) (moved 2026-09-10).

**Last updated:** 13 July 2026 (Phase B complete)

Update the **Status** column here whenever a step changes. Mirror details in `Plans/ROADMAP.md` → Progress log.

### Phase A — Workshop readiness

| Step | ID | Task | Status |
|------|-----|------|--------|
| 1 | `STEP-01` | Initialize git; gitignore secrets; add `firebase-applet-config.example.json` | `done` |
| 2 | `STEP-02` | Create local `.env` from `.env.example` (DPIRD, Google Maps) | `done` |
| 3 | `STEP-03` | Smoke-test `npm run dev` against Firebase — log in `Plans/archive/SMOKE_TEST_LOG.md` | `done` |
| 4 | `STEP-04` | Rename `package.json` from `react-example` → `walnut-farm-manager` | `done` |

### Phase B — Beta readiness

| Step | ID | Task | Status |
|------|-----|------|--------|
| 5 | `STEP-05` | Add Vitest smoke tests: blight model, dryer model, API health | `done` |
| 6 | `STEP-06` | Code-split heavy routes; reduce main bundle from ~4.1 MB | `done` |
| 7 | `STEP-07` | Wire or remove Billing page (decision: defer / remove / implement) | `done` |
| 8 | `STEP-08` | `npm audit` — remediate critical vulnerabilities; log in `Plans/logs/AUDIT_LOG.md` | `done` |

### Phase C — Production / scale

| Step | ID | Task | Status |
|------|-----|------|--------|
| 9 | `STEP-09` | Cloud Scheduler for DPIRD weather — clients read cache only | `done` |
| 10 | `STEP-10` | Pagination for events, harvests, financial transactions | `done` |
| 11 | `STEP-11` | Map marker clustering + bounding-box queries | `done` |
| 12 | `STEP-12` | Cloud Functions for blight + financial aggregates | `done` |
| 13 | `STEP-13` | Replace hardcoded admin email with Firebase custom claims | `done` |

### Cross-reference to scalability audit (§2)

| Roadmap step | Addresses audit item |
|--------------|---------------------|
| Step 9 | §2B — Thundering herd API problem |
| Step 10 | §2C — Payload sizes & database read costs |
| Step 11 | §2A — Map rendering limits (DOM overload) |
| Step 12 | §2D — Client-side CPU bottleneck |

### Progress summary

| Phase | Done | Total |
|-------|------|-------|
| A — Workshop | 4 | 4 |
| B — Beta | 4 | 4 |
| C — Production | 5 | 5 |
| **All** | **13** | **13** |
