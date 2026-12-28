# PUF-Mesh — internet-wide cooperative P2P sync for other farms

**Status:** Active plan — branch cut 2026-12-23. Design draft; no sidecar, relay, or pack in the tree yet.
**Date:** 2026-12-23
**Product:** PUF-AM (Ag Manager)
**Experimental — not production.** Firebase Auth + invite PIN on `pufworks-am` remains the shipping path for George's farms. This plan does not replace that host.
**Scope:** Fast, local-first, internet-wide peer-to-peer sync for **other farms** (shed Wi-Fi + Starlink + 4G/5G) using an embedded Iroh sidecar (`puf-mesh`), cooperative cross-farm change tokens, zero-knowledge PUFworks bootstrap caching, and a **separate hosted system** from the Google farm George is running now.

Related: [`FREENET_NETWORK_PACK.md`](FREENET_NETWORK_PACK.md) · [`FREENET_OPERATOR_FLOW.md`](FREENET_OPERATOR_FLOW.md) · [`APK_FREENET_HOST.md`](APK_FREENET_HOST.md) · [`FIREBASE_BILLING.md`](FIREBASE_BILLING.md) · [`SETTINGS_SYNC_AND_CREW.md`](SETTINGS_SYNC_AND_CREW.md) · [`NETWORK_PACK_PLUGIN.md`](NETWORK_PACK_PLUGIN.md) · [`NAMING.md`](NAMING.md) · [`DEPLOY_CLOUD_RUN.md`](DEPLOY_CLOUD_RUN.md)

Work lives on git branch **`mesh`**, cut from `master` at `804086d` (2026-12-23). `master` stays the Google hosted line.

---

## §0 Why this exists

PUF-AM needs a free, fast public sync path that runs on local machines and normal Aussie internet (shed Starlink, rural Telstra/Optus 4G/5G) without putting anyone else's farm on George's Google Cloud bill.

- **Firebase cloud** (`FIREBASE_BILLING.md`) has no hard spend cap and high Sydney egress. It stays invite-only for George's farms (Option D) or BYO (Option A). Other farms must not land on `pufworks-am`.
- **Freenet 0.2** (`FREENET_NETWORK_PACK.md`) proved $0 peer sync works, but carries structural friction for farm crews: 20 s watch polling (no `Subscribe` in 0.2.135), a 64 KiB contract cap vs. 600 KB photos, slow Opennet peer bootstrap, upstream exit-42 version churn, and AGPL sidecar packaging on Android.
- **PUF-Mesh** replaces Opennet with a purpose-built, permissive-licensed (MIT/Apache) **Iroh (QUIC)** mesh tailored to small farm crews (2–15 devices per farm) while keeping the same local-first storage, FarmCode crypto boundary, and localhost WebSocket host seam already built for `:7509`.

The Google hosted system (`https://am.pufworks.farm`, Cloud Run `pufom`, Firestore on `pufworks-am`) stays up and stays George's. Mesh is a different hosted system for other farms.

---

## §1 Two hosted systems

| | Google system (keep) | Mesh system (new) |
|---|---|---|
| Git branch | `master` | `mesh` |
| Who | George's farms | Other farms |
| Authority | Firestore | Local farm store + FarmCode keys |
| Host | Cloud Run `pufom` + Firebase, Sydney | Perth VPS: `iroh-relay` + `puf-mesh --mode=shared-anchor` |
| Public URL | `https://am.pufworks.farm` | Proposed `mesh.pufworks.farm` (downloads + relay hostname) until George names it |
| Bill | Google, project `pufworks-am` | Fixed VPS (~$10–$15 AUD/mo). Relay sees only encrypted QUIC |
| Shells | Web, APK, desktop | Desktop and APK first. A browser cannot run the mesh node, same as Freenet |
| Deploy | `npm run deploy:cloudrun`, `npm run deploy:rules` | A later mesh deploy script that **refuses** `pufworks-am`, Cloud Run `pufom`, and `am.pufworks.farm` |

Weather and map tiles still need a public proxy. That proxy must not store farm records. A mesh farm must not fall back onto George's Firebase weather cache. `DPIRD_API_KEY` stays server-only (`NAMING.md` §3).

**Decision — 2026-12-23:** Same PUF-AM app. Mesh is the free storage path for other farms. George's farms stay on the Google system. Freenet stays in the tree until mesh passes the §10 Phase 2 field test. The mesh host is a new subdomain; the Google domain does not move.

---

## §2 Branch rules

`master` at the cut was git-clean and matched `origin/master` (`804086d`). Lint, Vitest, and `npm run audit:codebase` were brought green on that baseline before the branch (see §12).

1. Leave `master` as the Google shipping branch. Cloud deploys stay `master` only.
2. Do all PUF-Mesh work on `mesh`: sidecar, network pack, Perth deploy, mesh login for other farms.
3. Merge `master` into `mesh` regularly so diary, blight, and crop packs do not drift.
4. Do not merge `mesh` back to `master` until the 3-device field test passes and Firebase/Freenet tests still pass with mesh switched off.
5. Never point `mesh` at `pufworks-am`, Cloud Run `pufom`, or `am.pufworks.farm`.
6. A forever-fork would strand other farms on an old app. The branch isolates the spike and the new host. The product stays one codebase.

Workshop installs must sit beside George's current ones. A mesh debug APK needs a distinct application id so it does not overwrite `com.sentinut.farm` (today's debug APK has no `applicationIdSuffix`). Mesh desktop needs its own config dir so it does not touch `~/.config/PUF-AM`. Shipping ids stay frozen (`NAMING.md` §2).

---

## §3 Two-layer cooperative architecture

Every PUFworks install — Desktop, Android APK, farm shed-box, or the PUFworks Shared Shed PC — runs the **exact same `puf-mesh` binary**. There is no separate "client" vs "server" codebase, only config modes.

Every unit joins two Iroh layers automatically:

1. **Global PUFworks beacon mesh (`pufworks-beacons-v1`):** All PUFworks units gossip and store tiny (~250–300 B) signed, opaque **"what has changed" tokens** for *any* farm on the network.
2. **Farm-private data plane:** Direct or relayed QUIC sync (`iroh-blobs` + delta log) of encrypted farm chunks between a farm's own devices, its shed-box, and optional encrypted catch-up caches.

```mermaid
flowchart LR
  A1["Farm A Unit 1 (online earlier)"] -->|"1. Signed token (seq 48)"| B["External Farm B / Global Mesh"]
  A1 -->|"1b. Encrypted chunks"| SS["Shared Shed / Farm Anchor"]
  A1 -.->|"goes offline"| X["(offline)"]
  B -->|"2. Gossip / reconnect digest"| A2["Farm A Unit 2 (wakes on 4G/Starlink)"]
  A2 -->|"3. seq 48 > local 45"| UI["Immediate 'Outdated data' banner"]
  A2 -->|"4. Fetch encrypted chunks by hash"| SS
```

---

## §4 Identity, key separation & farm scoping

Every farm derives two strictly separated keysets from its **FarmSeed / FarmCode** (paper master secret):

| Key / ID | Purpose | Leaves the farm? |
|---|---|---|
| `farm_pub_id` (32 B) | Opaque routing tag (Ed25519 public key or keyed BLAKE3 ID). Reveals no farm name, location, or crew. | **Yes** — carried on tokens and chunk quota tags |
| `farm_sign_key` | Ed25519 signing key (or per-device cert signed by farm key) used to sign change tokens | **No** (private key stays on farm devices; public key verifies) |
| `farm_data_key` | AEAD encryption key (XChaCha20-Poly1305) for all deltas, photos, and token hints | **Never** — zero external peers or relays ever see it |

FarmSeed stays owner-only, same rule as Freenet (`FREENET_NETWORK_PACK.md` Decision — 2026-09-12). Crew join unwraps a weaker read capability, not FarmSeed.

---

## §5 The "what has changed" token (~250–300 B)

Every farm only ever has **one current token** circulating in the global beacon mesh (CRDT max-wins: a strictly higher `seq` replaces the older token for the same `farm_pub_id`).

### Wire shape

- **Plaintext routing header (readable by any PUFworks unit, zero farm secrets):**
  - `farm_pub_id` (32 B) — opaque farm identifier
  - `seq` (8 B) — monotonic logical revision counter (or Hybrid Logical Clock)
  - `head_hash` (32 B) — BLAKE3 hash of the farm's latest encrypted state/log head
  - `ttl` (8 B) — Unix expiry timestamp (default 30 days) so dead farms age out
  - `sig` (64 B) — Ed25519 signature over `(farm_pub_id || seq || head_hash || ttl || sealed_hint)`
- **Encrypted hint (`sealed_hint`, ≤ 128 B, AEAD with `farm_data_key`):**
  - Decryptable *only* by that farm's devices. Holds a compact summary (e.g. device label, timestamp, counts like "3 issues, 1 diary") plus the BLAKE3 root hash(es) of the missing delta chunks.

### Storage & gossip rules

- **Footprint:** 10,000 farms × 300 B ≈ **3 MB total**. Every phone, tablet, and desktop holds the beacon table in a tiny local SQLite/IDB store with negligible data use.
- **Anti-entropy on reconnect:** Whenever any two PUFworks units connect (LAN mDNS or internet), they run a 1-round digest exchange and swap only tokens where `remote.seq > local.seq`.
- **Anti-spam guardrails:** Hard 300 B max size, valid Ed25519 signature required before storing or re-gossiping, one slot per `farm_pub_id`, per-peer rate limit, and automatic TTL eviction.

---

## §6 Partitioned E2E chunking & returning-device flow

### Packet partitioning

Do not invent custom scrambling. Standard AEAD + content-addressed chunking gives faster, safer obfuscation and resumability on rural 4G:

- **Wire encryption:** TLS 1.3 / Noise (built into Iroh QUIC), mutually authenticated by device NodeIDs.
- **Payload encryption & slicing:** Deltas and compressed photos (≤ 600 KB) are sliced into fixed **64–256 KiB** chunks, each encrypted with `farm_data_key` + a unique nonce, and addressed solely by the **BLAKE3 hash of the ciphertext**.
- **Benefits:** Chunks stream in parallel/out-of-order via `iroh-blobs`, resume from the exact missing chunk after a 4G black spot, and reveal nothing to any external peer holding them.

### Returning-device UX (offline → alert → sync)

1. **Reconnect:** Device wakes on shed Wi-Fi or paddock 4G and connects to any peer (mDNS, direct QUIC, or Perth relay).
2. **Immediate awareness:** Receives the latest verified token for its `farm_pub_id`. If `token.seq > local_seq`, the UI immediately shows a non-blocking banner: *"Outdated data — newer changes exist while you were offline"* (plus decrypted `sealed_hint` details if available). The operator knows *immediately* not to trust stale numbers.
3. **Delta fetch:** Requests the missing BLAKE3 chunk hashes from the highest-priority reachable peer. Once verified, decrypted, and applied, `local_seq` advances and the banner clears. If no peer holding the chunks is online yet, the banner stays visible (*"Changes pending — waiting for another farm device or catch-up cache"*).

---

## §7 Local-first fetch priority & internet NAT/CGNAT

Iroh runs **mDNS (LAN) + direct UDP (IPv6 / IPv4 hole-punching) + `iroh-relay` (CGNAT fallback)** inside one endpoint, with QUIC connection migration when driving off shed Wi-Fi onto 4G.

### Fetch priority order (strictly local/peer-first)

1. **Own LAN (mDNS)** — sub-50 ms in the shed, zero internet usage.
2. **Own farm shed-box (`farm-anchor`) & own online crew devices** — direct QUIC where hole-punching/IPv6 succeeds (~60–90% on Starlink↔4G/Starlink), else via Perth relay.
3. **External PUFworks desktop ring buffers** (opt-in 50–100 MB encrypted FIFO caches on unmetered desktops).
4. **PUFworks Shared Shed PC (`shared-anchor`)** — last resort.

### Self-hosted Perth `iroh-relay` (zero Google/Amazon)

- Stateless Rust binary (`iroh-relay`) running on a cheap fixed-price Aussie VPS (e.g. **BinaryLane Perth**, ~$5–$15 AUD/mo, static IPv4+IPv6, 1–2 TB transfer).
- Sees **only encrypted QUIC packets**, stores nothing, and cannot decrypt or forge farm data.
- Default `relayUrl` points to PUFworks' Perth relay; any farm or ag consultant can override `relayUrl` in Settings to point at their own VPS.
- Config names: `PUF_MESH_RELAY_URL`, `PUF_MESH_BOOTSTRAP_PEERS` (`NAMING.md` §3). Never hardcode private VPS IPs, SSH keys, or production FarmSeeds.

---

## §8 Shared Shed PC (`shared-anchor`) vs. Farm Shed-Box (`farm-anchor`)

During early scale, George runs one controlled **PUFworks Shared Shed PC** so small/early farms don't suffer the "two devices must be online at the same time" gap. It uses the **exact same `puf-mesh` binary**, just launched with `--mode=shared-anchor`.

| Property | Farm Shed-Box (`farm-anchor`) | PUFworks Shared Shed (`shared-anchor`) |
|---|---|---|
| **Holds `farm_data_key`?** | Optional (holds own farm's full copy) | **Never** — strictly zero-knowledge ciphertext only |
| **Retention** | Full history forever for its own farm | Rolling TTL (30–90 days) + LRU eviction |
| **Quotas** | Uncapped for own farm; optional 50–100 MB ring buffer for external farms | **Hard per-`farm_pub_id` cap** (e.g. 50–100 MB), global disk cap (e.g. 50 GB), per-farm upload rate limit |
| **Hosting** | Farmer's office PC / ~$100 mini-PC on Starlink | Co-located with `iroh-relay` on one ~$10–$15/mo Perth VPS (fixed bill, 99.9% uptime, zero CGNAT) |

### Opt-in / opt-out & automatic sunset

- **Default on, one-click off:** Clients ship with the Shared Shed `NodeID` in `default_bootstrap_peers` (`useBootstrapAnchor = true`), clearly disclosed in Settings → Sync with an off switch (and custom anchor field).
- **Replication-aware push:** Once a device sees `≥ 3` other healthy peers have acknowledged a token + chunks, it skips uploading chunks to the Shared Shed.
- **Sunset path:** As more farms and farm shed-boxes join, tighten the Shared Shed config (`90 d → 30 d → 7 d → tokens-only → retire`) with zero breaking changes to any client.

---

## §9 Honest limitations (be upfront with farm crews)

- **Double-CGNAT 4G↔4G:** Direct UDP hole-punching succeeds ~20–50% of the time on IPv4-only mobile↔mobile pairs; the rest route through the Perth `iroh-relay` (~80–160 ms RTT — still ~100× faster than Freenet's 20 s polling).
- **Phones carry tokens only:** Mobile APKs do not cache other farms' heavy blobs to protect 4G data and battery.
- **No iOS background node:** Same OS constraint as Freenet; target shells remain Desktop (Linux/Windows/macOS Electron) and Android APK.
- **Hosted web cannot run the node:** Same as Freenet decision 5. Other farms use Desktop or APK. A mesh download page is not a browser farm.
- **Revoke ≠ kick:** Removing a crew member stops future invites, not decryption of data already sealed with keys they held. Re-keying is required for a true kick.
- **Not an SLA cloud database:** The Shared Shed is a bounded bootstrap catch-up cache, not permanent cloud backup. Paper FarmCode + periodic `.pufom` export (or a farm shed-box) remain the durability guarantee.

---

## §10 Phased build plan (on branch `mesh`)

### Phase 0 — Isolation, then Perth infrastructure

- Branch `mesh` from a green `master` (done 2026-12-23).
- Add a mesh deploy script that refuses Google projects, Cloud Run `pufom`, and `am.pufworks.farm`.
- Provision one ~$10–$15 AUD/mo Perth VPS (e.g. BinaryLane) with TLS via Let's Encrypt.
- Run `iroh-relay` + `puf-mesh --mode=shared-anchor` (50 GB global cap, 50 MB per-farm cap, 30-day TTL).
- Security review before any public `iroh-relay` / `shared-anchor` endpoint.

### Phase 1 — `puf-mesh` Rust sidecar spike

Keep PUF-AM's existing localhost WS host pattern (`:7509` shape) so Electron and Android consume it cleanly without rewriting app storage:

- `units/puf-mesh/src/endpoint.rs` — Iroh endpoint (mDNS + configurable `relayUrl` + bootstrap peers).
- `units/puf-mesh/src/beacons.rs` — SQLite `beacons` table, Ed25519 signature verification, 300 B cap, `iroh-gossip` broadcast, 1-round reconnect digest sync.
- `units/puf-mesh/src/blobs.rs` — `iroh-blobs` 64–256 KiB AEAD chunk store + `farm_chunks` SQLite quota/LRU table for `shared-anchor` / desktop ring-buffer modes.
- `units/puf-mesh/src/ws_bridge.rs` — Localhost WS commands (`publishDelta`, `getStatus`, `onOutdatedToken`, `fetchMissingChunks`).

### Phase 2 — 3-device WA field test (exit gate)

1. **Device A1** (Farm A, Starlink) writes 20 diary/issue records + a 600 KB encrypted photo → gossips token to **Device B** (External Farm B, NBN/4G) and pushes chunks to Shared Shed → A1 goes offline.
2. **Device A2** (Farm A, Telstra/Optus 4G) comes online → receives Farm A's token from Device B → immediately displays *"Outdated data"* banner.
3. Device A2 fetches encrypted chunks (testing both Shared Shed and Farm A1 reconnect), decrypts, applies, and clears the banner. Measure LAN latency, 4G latency, direct vs. relayed upgrade rate, and airplane-mode recovery.

Do not offer mesh to other farms before this gate.

### Phase 3 — Shell & UI integration

- Wire `puf-mesh` behind a clean transport adapter beside `FreenetHostPlugin` (Desktop Electron first, then Android `:mesh` isolated process). Proposed pack id `mesh_host` — confirm in `NAMING.md` before code lands.
- Add the non-blocking *"Outdated data"* banner + Settings → Sync controls (`useBootstrapAnchor`, custom `relayUrl` / anchor NodeID, desktop ring-buffer toggle).
- Other-farm create/join uses FarmCode, not George's enrolment codes.
- Mesh APK and desktop from the `mesh` branch. Download page on the mesh host. George's Google farms keep using the current APK and `am.pufworks.farm`.

---

## §11 Coding agent instructions

Follow these rules when implementing or modifying `puf-mesh` or its PUF-AM integration:

1. **Small, reviewable diffs.** Land one slice at a time (e.g. `beacons.rs` + hermetic tests first, then `blobs.rs`, then `ws_bridge.rs`). Avoid mega-PRs that mix Rust sidecar code, React UI, and Android Gradle changes.
2. **Never break shipping paths.** Firebase cloud auth/sync on `master` / `pufworks-am` and the existing Freenet network pack (`plugins/freenet_host/`) must keep compiling and passing tests. Introduce `puf-mesh` behind a parallel host/transport adapter, not by ripping out existing seams.
3. **Never deploy mesh to the Google system.** No `deploy:cloudrun`, no `deploy:rules`, no Firebase project change, as part of mesh work.
4. **Hard crypto & privacy invariants (non-negotiable):**
   - `farm_data_key` and `FarmSeed` must **never** leave the farm's own devices or appear in any log, beacon header, or `shared-anchor` store.
   - Reject and drop any incoming beacon token > 300 bytes or with an invalid Ed25519 signature *before* writing to SQLite or re-gossiping.
   - Never roll custom cipher or "scrambling" logic — use standard XChaCha20-Poly1305 (or AES-256-GCM) with unique nonces per chunk and BLAKE3 ciphertext addressing.
5. **Enforce quotas in `shared-anchor` mode from day one.** Never run an uncapped external chunk store. Both `max_per_farm_bytes` and `max_global_bytes` must be unit-tested with LRU eviction before deploying to any public VPS.
6. **Test hermetically first, then on real links.** Every Rust module needs fast offline unit tests (`cargo test`) covering signature rejection, `seq` max-wins replacement, quota eviction, and chunk round-trips. Gate live relay/4G tests behind `PUF_MESH_LIVE=1`, matching `FREENET_LIVE_WS=1`.
7. **Respect farm network reality (WA / rural AU).** Design for intermittent 4G, Starlink CGNAT, and sleeping phones:
   - Never block UI interaction on network calls (local IDB write is always 0 ms).
   - Keep mobile APK traffic minimal (tokens only by default; lazy-fetch 600 KB photos).
   - Always prefer mDNS LAN peers before internet peers and the Shared Shed last.
8. **No guessing at private infra or secrets.** Never hardcode private VPS IPs, SSH keys, or production FarmSeeds into the repo. Use env vars / config files (`PUF_MESH_RELAY_URL`, `PUF_MESH_BOOTSTRAP_PEERS`) with documented defaults.
9. **Coordinate cleanly across owners:**
   - **Security review required** before exposing any public `iroh-relay` / `shared-anchor` endpoint, changing token signature verification, or touching localhost WS auth on desktop/Android.
   - Do not silently pivot `master` Google-hosted work onto mesh, or the reverse.

---

## §12 Cut baseline — 2026-12-23

Checked on `master` at `804086d` before creating `mesh`:

| Check | Result |
|---|---|
| Working tree | Clean; `master` matched `origin/master` |
| `npm run audit:codebase` | Passed (known Freenet card size warnings only) |
| `npm test` | 1974 passed, 7 skipped, after the baseline fixes below |
| `npm run lint` | Passed after the baseline fixes below |

`master` as committed at `804086d` was git-clean but not lint/test green. The cut carries these uncommitted baseline fixes so `mesh` starts workable:

- `src/mist/mistBonesBridge.ts` — import `getMistHotPublishStatus` for the existing re-export.
- `tests/farmDiaryComposerSave.test.tsx` — mock `addEvent` as `Promise<void>`.
- `tests/freenetTransportSelect.test.ts` — pinned transport is wrapped by `tapFreenetContractTraffic`, so the test asserts `kind`, not object identity.
- `units/puf-freenet-host/contract-traffic.test.ts` — drop invalid `null as const`.
- `eslint.config.js` — ignore gitignored `tmp/**` (local Freenet source tree). `npm run lint` was failing on that tree on this machine.

Those fixes are not mesh features. They belong on the shared baseline. Nothing in this cut was committed or pushed.

Google deploy scripts still default to `pufworks-am` and `am.pufworks.farm`. They were not changed.
