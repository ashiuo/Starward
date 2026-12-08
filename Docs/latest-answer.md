## Starward Full-Experience Prototype — Delivery Summary

Starward is now an integrated, playable full-experience prototype centered around the **Vepster Basin** frontier map, true radial sector fog, lazy deterministic solar-system generation, LY-scaled warp navigation, a unified flagship power network, physical location-bound logistics, Starward calendar & offline catch-up, timed facility activities with material reservations, and a three-tier event/interrupt system. Existing **Task 001** (IndexedDB save reliability), **Task 002** (strict crew assignment & trait isolation), and **dynamic market trade safeguards** are preserved intact.

### How to Test the Main Loop
1. **Sector Fog & Scanning (`Helios Anchor` -> Outer Systems):** Boot into **Vepster Basin** with only *Helios Anchor* revealed and surrounding space shrouded in fog. Watch the **Passive Scan %** meter fill automatically or trigger **Radar Scan** from the bottom command dock to reveal systems inside your **Scanner Range (LY)** circle and discover outer-rim neighbor sector markers.
2. **Warp Navigation & Lazy Systems:** Click any revealed outer system to inspect its distance (`LY`) vs. current **Warp Range** and **Warp Reserve draw**, then select **Warp & Enter System**. On first entry, its central star configuration (`single`, `binary`, `ternary`, or `black_hole`), orbital planets, stations, belts, and selectable **moons** are generated deterministically and persisted. Click discovered outer **neighbor sector markers** when in range to jump to deeper sectors.
3. **Power Network & Load Shedding:** Open **Ship → Power Network** to switch between `Balanced`, `Combat`, `Exploration`, `Emergency`, or **Custom** priority ordering. Adjust priorities or click **Test Reactor Damage** / **Critical SCRAM** to observe degraded output, reserve drain, priority-ordered module load shedding, and automatic critical-event pause if Life Support shuts down.
4. **Physical Inventories, Timed Facilities & Calendar:** Open **Cargo** to transfer commodities instantaneously (`0s` sim time) between **Flagship Hold**, docked **Station Storage**, settled **Outpost Storage**, or nearby **Fleet**. Open **Calendar / Queue** or any facility drawer to run or schedule timed upgrades/processing (e.g., Reactor Repair, Reactor Output Core, Outpost Cargo Module); scheduled jobs lock required goods in `reserved` storage until started or cancelled. Use `|| / 1× / 2× / 4× / 8×` speed controls or test **40h offline catch-up** (via `applyOfflineProgress`) capped at `24h` at `1×`.

---

## Provisional Assumptions (`Docs/PROTOTYPE_ASSUMPTIONS.md`)

All tuning parameters, reversible design behaviors, open questions, and Crew / Dark Matter / Automation reconciliation notes are documented in `/Docs/PROTOTYPE_ASSUMPTIONS.md` and centralized under `INITIAL_PRICES.prototype` in `src/scripts/initialPrices.ts`:
- **Map & Travel Scale:** `17 px = 1.0 LY`; starter Scanner Range `11.5 LY`, Scanner Power `100` (`18s @ 1×` passive sweep), Warp Range `11.0 LY`, and `14 MWs` base warp reserve cost.
- **Power Network:** `18 MW` starter Reactor (`+7 MW/lvl`), `20 MW` Distributor cap (`+8 MW/lvl`), `120 MWs` Reserve capacitor (`+55 MWs/lvl`), `80%` Reactor critical SCRAM threshold, strict priority-order load shedding.
- **Starward Calendar & Offline Rules:** `100s / 100m / 20h` per Cycle (`30 real min @ 1×`), `7C` Week, `28C` Period, `12P` Year; offline catch-up always evaluates at `1×` capped at `24 real-world hours` (`48 Cycles` max).
- **In-Game Prototype Reconciliation Note (`?` button):** Documents why Crew & Fleet scoping, Dark Matter Void Perks, and manual zero-time logistics transfers sit alongside upcoming automation/manufacturing direction.

---

## System Implementation Status

| System | Status | Scope & Notes |
| --- | --- | --- |
| **Vepster Basin Fog & Exploration Scanning** | `implemented` | Radial fog clearing, true hidden-node omission, passive & active Scanner Range (LY) + Scanner Power (`18s @ 100`), neighbor sector markers, persisted in sector deltas. |
| **Lazy Deterministic Solar Systems & Moons** | `implemented` | `single`, `binary`, `ternary`, and `black_hole` central configs, planetary orbits, independently selectable **Moons**, persisted once entered. |
| **LY Warp Navigation & Neighbor Jumps** | `implemented` | Enforces fog reveal, LY range check, Warp Drive powered check, Reserve cost, skippable transition banner, neighbor sector transitions. |
| **Unified Ship Power Network** | `implemented` | Reactor (Output/Efficiency/Reliability/Damage/SCRAM), Distributor cap, Reserve drain/charge, 4 presets + custom priority order, strict load shedding, Life Support loss pause. |
| **Timed Facility Activities & Reservations** | `implemented` | Immediate & future-scheduled upgrades/processing/repair/research checking facility capabilities, drawing local stock, and locking `reserved` materials. |
| **Physical Inventories & Transfers** | `implemented` | Isolated Ship, Station, Outpost, and Fleet inventories with capacity-weight checks and `0s` sim-time manual transfers while docked/in-system. |
| **Starward Calendar & Offline Catch-Up** | `implemented` | Exact `100s/100m/20h/7C/28C/12P` clock, `|| / 1× / 2× / 4× / 8×` speeds, 24h `1×` capped offline progression, configurable scheduled-job offline policy, and return debrief. |
| **Three-Severity Event & Interrupt System** | `implemented` | `critical` (auto-pause + modal), `important` (non-blocking top banner), `routine` (log + optional inspection toggle) with debug sample trigger. |
| **Landscape Map-First UI & Viewport** | `implemented` | Split desktop/mobile-landscape workspace (`map-stage` + contextual right drawer + compact top bar + command dock) adapting seamlessly to `<= 820px` & compact heights. |
| **Fleet Autonomous Operations** | `simplified/simulated` | Scoped commander traits & cycles (`bounty`, `explore`, `trade` stipends) preserved; full multi-hop fleet commodity routing deferred. |
| **Logistics Automation & Drone Shuttles** | `placeholder` | Surfaced clearly in the Cargo modal as an interactive **Concept Preview** only; automated inter-facility shuttle routes are not yet simulated. |
| **OS-Level Push Notifications** | `placeholder` | Notification preferences (`notificationPrefs`) persist in save state for scheduled/completed alerts; native browser/OS permission APIs are not wired. |
| **Planetary Surface Grid / 2D Graph Navigation** | `not implemented` | Planet exploration & outposts are orbital/node-level POIs; sector progression remains depth-indexed rather than 2D N/S/E/W adjacency. |

---

## Verification Results

- **Automated Tests (`npm test`):** **33 / 33 passed** (`0` failures across `tests/crewScoping.test.ts`, `tests/prototypeSystems.test.ts`, `tests/storage.test.ts`, and `tests/tradeEconomy.test.ts`).
- **TypeScript Check (`npm run lint` / `tsc --noEmit`):** **Passed** (`exit 0`, 0 errors).
- **Production Build (`npm run build` / Vite):** **Succeeded** (`vite build` compiled cleanly).
- **Live Server Check (`http://localhost:3000`):** Dev server restarted cleanly and verified serving `HTTP/1.1 200 OK` HTML entry point, with static verification confirming all 91 UI `data-action` triggers have matching handlers in `src/ui/shell.ts` (headless browser/Chromium binary is unavailable in this container environment).

---

## Save-Schema Compatibility Strategy (`SCHEMA_VERSION = 3`)

- **Additive v3 Evolution:** `SCHEMA_VERSION` stays `3` so existing Task 001 IndexedDB tests and legacy v3 save files continue loading without triggering `INCOMPATIBLE_SCHEMA`.
- **Safe Hydration Defaults:** New prototype state (`powerNetwork`, `calendar`, `activities`, `events`, `shipReservedCargo`, `currentNodeId`, `passiveScanProgress`, `moons`, `explored`, `capabilities`, `outpostStorage`, `neighborMarkers`, and `fleet[].cargo`) is stored optionally in serialized payloads and populated via safe defaults inside `hydrateState()` and `hydrateSector()` (`src/scripts/state.ts`), verified by a minimal legacy v3 payload test in `tests/prototypeSystems.test.ts`.
