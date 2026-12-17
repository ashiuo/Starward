# Starward Prototype Assumptions & Design Reconciliation

This document tracks provisional constants, reversible implementation assumptions, open product questions, and reconciliation notes between earlier Starward mechanics and the integrated full-game prototype.

---

## 1. Centralized Provisional Parameters (`src/scripts/initialPrices.ts`)

| Parameter | Provisional Value | Location | Notes |
| --- | --- | --- | --- |
| Starting Sector Name | `"Vepster Basin"` | `INITIAL_PRICES.prototype.startingSectorName` | Depth 1 sector begins with Anchor revealed and all other star systems in fog. |
| Map Distance Scale | `17 px = 1.0 LY` | `INITIAL_PRICES.prototype.pxPerLy` | Starter sector spans roughly 6–28 LY; allows tiered hops & range upgrades. |
| Scanner Range (Base / Per Rank) | `11.5 LY` + `3.5 LY / lvl` | `INITIAL_PRICES.prototype.scannerBaseRangeLy` | Separate attribute from Scanner Power and sweep cooldown. |
| Scanner Power (Base / Per Rank) | `100` + `35 / lvl` | `INITIAL_PRICES.prototype.scannerBasePower` | Scales passive scan speed (`18s @ 100 pwr / 1x`) and active multi-reveal count. |
| Warp Range (Base / Per Rank) | `11.0 LY` + `3.8 LY / lvl` | `INITIAL_PRICES.prototype.warpBaseRangeLy` | Separate attribute from Warp Charge Efficiency & Energy Efficiency. |
| Warp Energy Draw per Jump | `14 MWs` base reserve draw | `INITIAL_PRICES.prototype.warpJumpReserveCost` | Scaled inversely by `warpEnergyLevel`. |
| Reactor Base Output / Scaling | `18 MW` + `7 MW / lvl` | `INITIAL_PRICES.prototype.reactorBaseOutputMw` | Shared across 7 ship modules; damaged cores drop effective MW proportionally. |
| Critical Reactor Damage Threshold | `80%` damage | `INITIAL_PRICES.prototype.reactorCriticalDamagePct` | Trips auto-SCRAM & critical interrupt; ship runs on Reserve until repaired. |
| Distributor Cap | `20 MW` + `8 MW / lvl` | `INITIAL_PRICES.prototype.distributorBaseCapMw` | Caps maximum deliverable MW per tick even with high reactor output. |
| Reserve Bank Capacity | `120 MWs` + `55 MWs / lvl` | `INITIAL_PRICES.prototype.reserveBaseCapacityMwSec` | Charges on surplus output, drains on deficit/offline core; load-sheds as reserve drops. |
| Starward Calendar Scale | `100s / 100m / 20h Cycle`, `7C Week`, `28C Period`, `12P Year` | `src/scripts/calendar.ts` | `1 Cycle = 30 real min @ 1x` (`1,800s real = 200,000s Starward`). |
| Offline Catch-Up Cap | `24 real-world hours @ 1x` | `INITIAL_PRICES.prototype.offlineCapHours` | Ignores active `2x/4x/8x` speed; chunked into hourly/activity segments on boot. |
| Storage Slot Capacities | Station `44u (+18/lvl)`, Outpost `24u (+16/mod)`, Fleet `22u` | `INITIAL_PRICES.prototype` | Enforces per-location capacity checks using item weight (`def.weight`) during transfers and crafting. |

---

## 2. Reversible Prototype Behaviors & Open Design Questions

1. **Scheduled Activities Starting While Offline (`calendar.offlineScheduledBehavior`)**:
   - **Provisional choice:** Defaults to `'execute'` (starts automatically when `simTimeMs >= scheduledStartSimMs`, charging credits and starting countdown if the facility is valid). Can be toggled to `'wait'` in the Calendar modal so scheduled jobs wait for player confirmation on return.
   - **Material reservation invariant:** Required goods are locked in `reserved` inventory immediately when scheduling, cannot be transferred or spent elsewhere, and are refunded if cancelled or if credits/facility checks fail at start time.
   - **Open question:** Should `'wait'` mode remain an option per-activity or be a global setting?
2. **Inter-Sector Neighbor Discovery**:
   - **Provisional choice:** Generating each sector places 1–2 outer-rim `neighborMarkers` at radial angles outside the main node cluster. Discovering an outer system near the marker or sweeping with upgraded Scanner reveals the marker without peeking inside the neighbor sector's map. Jumping across uses the Warp Drive LY range check and transitions cleanly into Depth + 1.
   - **Open question:** Should adjacent sectors form a persistent 2D sector graph (north/south/east/west) rather than depth-indexed sectors (`S1 -> S2 -> S3`)?
3. **Facility Capability Progression vs. Legacy Upgrades**:
   - **Provisional choice:** Timed upgrades (`ship_scanner_array_up`, `ship_warp_range_up`, `ship_reactor_output`, `ship_reactor_efficiency`, `ship_reactor_repair`, `ship_distributor_up`, `ship_reserve_up`, `ship_cargo_mod_up`, `outpost_cargo_module`, `outpost_process_ore`, `research_telemetry_pack`) run cleanly on Starward calendar time, check capability tags (`ordinary_engineering`, `advanced_engineering`, `research_lab`, `refinery`, `outpost_fab`), and draw physical goods from their local inventory. Meanwhile, fast legacy bay/perk buttons remain active inside *Ship -> Systems & Bay Ranks* and *Hull & Void Perks*.
   - **Open question:** Should instant legacy bay upgrades be replaced entirely by timed dockyard work once economy tuning starts?

---

## 3. Existing Mechanics vs. New Direction Reconciliation

- **Crew Roster & Fleet Vessels (Preserved & Scoped per Task 002)**:
  - Active crew assignments (`ship`, `station`, `outpost`, `fleet`) remain intact and strictly isolated so off-ship crew do not inflate flagship operations.
  - **Note for Owner Review:** The vision blueprint distinguishes Crew from Automation and plans for stations/outposts to rely more on logistics automation and specialized production rather than mirroring flagship skill slots. We preserved Crew & Fleet cleanly and added an explicit note in the in-game Prototype Notes (`?` button).
- **Dark Matter & Void Perks (Preserved)**:
  - Preserved as optional meta-progression in *Ship -> Hull & Void Perks*, wired so Deep Sensors and Void Drive Harmonics also contribute cleanly to Scanner LY / Power and Warp Range LY specs.
- **Logistics Automation (Concept Preview Only)**:
  - Automated shuttle drones / inter-station cargo haulers are **not simulated** in this prototype. Instead, **Cargo & Transfers** provides instant 0-sim-time manual transfers when docked/in-system alongside a clearly labeled **Concept Preview** card.
- **Save Schema Compatibility (`SCHEMA_VERSION = 3`)**:
  - Kept `SCHEMA_VERSION = 3` and used additive optional fields on `CompactSavePayload`, `SectorDelta`, `NodeDelta`, `PoiDelta`, and `FleetVessel` (`powerNetwork`, `calendar`, `activities`, `events`, `shipReservedCargo`, `currentNodeId`, `moons`, `outpostStorage`, etc.) with safe defaults in `hydrateState()` and `hydrateSector()`. Existing v3 saves load without data loss or incompatible-schema rejections.
