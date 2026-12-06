# Task 003 — Ship Systems and Customization (Scope Proposal)

> `Docs/latest-answer.md` and `Docs/latest-prompt` have been created. Below is the Task 003 Scope Proposal awaiting approval.

---

## 1. Current Implementation Audit

### A. Ship Data Models & Classes (`src/scripts/types.ts`, `src/scripts/state.ts`, `src/scripts/initialPrices.ts`)
- **Flagship (`GameState.ship: ShipSystems`):**
  - Tracks `hullTier` (`1..3`, named `Vanguard Corvette`, `Horizon Frigate`, `Aegis Cruiser`), `hullHp` / `hullMax` (starts at `110`, `+70` per hull tier), `probesTotal` (`2`, plus `+1` on odd `scannerLevel` upgrades), and 8 unbounded integer bay levels (`driveLevel`, `cargoLevel`, `miningLevel`, `scannerLevel`, `capacitorLevel`, `hardpointLevel`, `quartersLevel`, `officersLevel`).
  - **Void Perks (`GameState.voidPerks`):** 4 Dark-Matter permanent ranks (`warpDrive`, `deepSensors`, `probeBay`, `crewQuarters`).
  - The flagship has **no swappable equipment/modules**, **no loadout trade-offs**, and **no role specialization**—every flagship advances along identical linear numbers.
- **Fleet Vessels (`GameState.fleet: FleetVessel[]`):**
  - Unlocks midgame via `maxFleetSlots(state)` (`0` early, up to `3` when `hullTier >= 2`, `claimedCount >= 2` in active sector, `unlockedSectorDepth >= 2`, or `officersLevel >= 2`).
  - `FleetVessel.classLabel` has 3 union variants: `'Escort Corvette' | 'Armed Freighter' | 'Survey Cutter'`.
  - **Key finding:** `deployFleetVessel()` (`src/scripts/engine.ts:1244-1256`) forces class assignment sequentially (`classes[idx % 3]`) with identical `hullHp: 100` / `hullMax: 100`. `resolveFleetCycle()` (`engine.ts:326-398`) **never reads `vessel.classLabel`**—all three classes perform identically across `trade`, `bounty`, and `explore`.

### B. Ship Statistics, Upgrades & Equipment
- `getShipSkillPools(state)` (`src/scripts/cards.ts:170-198`) computes 6 flagship pools (`piloting`, `mining`, `trade`, `engineering`, `medical`, `gunnery`) from bay levels + shipboard crew (`assignment.kind === 'ship'`).
- **System disconnects & gaps:**
  - `upgradeShipBay()` (`engine.ts:1510-1553`) upgrades all 8 bays anywhere in space using only **Credits + Data**. Physical materials (`ferronium`, `sparklight`, `rarium`, `aetherium`, `voidium`) are never used for ship bays (only `ferronium` is used for `upgradeShipHullTier()` and `deployFleetVessel()`).
  - `hardpointLevel` only affects `gunnery` and `resolveCardTactic()` `hullMitigation`.
  - `completeSystemMission()` asteroid ore tier (`engine.ts:289`) caps at `miningLevel >= 3 -> rarium` (never `aetherium` or `voidium`), and `medical` pool starts from `scannerLevel` rather than life-support/quarters.
  - No distinct equipment items, weapons, defenses, engines, or mining/sensor rigs exist to equip or swap.

### C. Fleet & Flagship Behavior
- **Flagship:** Anchored conceptually on the sector map (`flagshipDocked` indicator at Anchor in `src/ui/starMap.ts:401`), takes hull damage in Rolling Card `hazard`/`hostile` encounters (`resolveCardTactic`), and recovers via passive `engineering` repair (`advanceSimulation`), `dockAtStation()`, or `repairShipHull()`.
- **Fleet:** Vessels fly live between revealed sector nodes on a 26s cycle (`INITIAL_PRICES.fleet.orderCycleSec`), executing `trade`, `bounty`, or `explore`. Task 002 ensured commander traits/roles (`Engineer` bounty wear reduction + commander's own traits) apply cleanly per vessel. Fleet ships cannot be selected by class when commissioned, cannot be refitted, and cannot be decommissioned/retired.

### D. Ship UI, Menus & Interaction Flows
- **HUD (`src/ui/hud.ts`):** Shows `${hullLabel} T${hullTier}`, `hullHp/hullMax · warpCharge%`, `Cargo used/max · Fleet count/cap`, and `Ship` / `Fleet` popup buttons.
- **Map Telemetry Chip (`src/ui/starMap.ts`):** Clickable chip opening `{ type: 'ship' }`.
- **Ship Hangar Popup (`src/ui/popups.ts:1159-1294`):** Interactive SVG schematic (`flagshipSchematicSvg`) with 8 clickable hotspots (`select-bay`), 4 summary tiles, `Repair Hull` / `Evolve Tier` buttons, 8 bay upgrade rows with `▶` detail drawer (`bay:<key>`), and 4 Void Perks.
- **Fleet Command Hangar (`src/ui/popups.ts:1296-1378`):** Single `Deploy Ship` button, vessel cards with `Trade | Bounty | Explore` tabs, `Repair Escort Hull`, and `▶` drawer (`fleet:<id>`) for commander assignment.
- **Stations (`src/ui/popups.ts:536-731`):** Currently limited to Dock/Claim/Expand, Refinery & Vault, and Contracts (no ship refit/shipyard workflow).

### E. Save/Restore & Tests
- **Persistence (`src/scripts/state.ts`, `src/scripts/storage.ts`):** `SCHEMA_VERSION = 3`, `DB_VERSION = 1`. `storage.ts` rejects any save where `schemaVersion !== 3` (`INCOMPATIBLE_SCHEMA`). `hydrateState()` already normalizes fields inside `ship` and `voidPerks` defensively and restores `fleet` as an array. Adding optional/defaulted fields without incrementing `SCHEMA_VERSION` preserves 100% compatibility with existing v3 saves.
- **Tests (`tests/`):** `tests/storage.test.ts` (13 tests) and `tests/crewScoping.test.ts` (7 tests) pass, but **zero tests** currently cover flagship bays, hull tiers, ship stats, or fleet commissioning/class mechanics.

---

## 2. Blueprint Alignment and Gaps

Comparing against `Docs/STARWARD_VISION_AND_SYSTEMS_BLUEPRINT.md` (§3, §4.3, §4.4, §4.7, §4.8, §7 Phase 2):

| Blueprint Expectation | Current Status | Gap |
|---|---|---|
| **Ships have distinct classes, roles & trade-offs** (§4.4) | 3 `FleetVessel` labels exist (`Escort Corvette`, `Armed Freighter`, `Survey Cutter`) | Purely cosmetic; player cannot choose class on deploy, and all 3 run identical math |
| **Equip & swap drives, mining, scanners, weapons, defenses** (§4.4) | 8 linear bay levels (`Mk.1 -> Mk.N`) | No swappable loadouts or specialization trade-offs; every flagship builds identically |
| **Physical materials matter for ship systems & equipment** (§4.7, §4.8) | `ferronium` used only for Hull Tier & Fleet Deploy | Ship customization/upgrades don't consume mined/traded minerals (`sparklight`, `rarium`, `ferronium`, etc.) |
| **Ship roles connect to operations** (§4.4, §7 Phase 2) | Bays scale passive stats and card pools | No way to configure flagship posture (e.g., cargo hauler vs. deep miner vs. armed explorer) |
| **Multi-ship ownership, buying/selling, dedicated mining barges, shipyard UI** (§4.3, §4.4) | Midgame autonomous fleet (`0..3` ships) | Missing decommissioning, fleet upgrades, mining orders, fleet cargo holds, and station shipyard screens (latter belong to later Economy/Mining/Station phases) |

---

## 3. Recommended Features for Task 003

### Feature 1: Flagship Modular Refit Loadout (3 Swappable Subsystem Slots)
- **Gameplay problem solved:** Eliminates monolithic flagship progression where every player has the same ship stats; connects physical minerals (`ferronium`, `sparklight`, `rarium`) to ship customization as required by Blueprint §4.4 & §4.8.
- **Player experience:**
  - Inside the existing **Ship Structure & Modules** popup (`renderShipPopup`), add a **Refit Loadout** section with **3 swappable slots**:
    1. **Propulsion Rig (`engine`):**
       - *Standard Helios Thrusters* (Stock — balanced baseline)
       - *Hauler Ion Array* (Unlock: Credits + Ferronium — `+12t` Cargo capacity & `+1` Trade pool, `-8%` cruise speed)
       - *Vector Overdrive Core* (Unlock: Credits + Data + Sparklight — `+20%` cruise speed & `+1` Piloting pool, `-4t` Cargo capacity)
    2. **Operations Rig (`utility`):**
       - *Multi-Purpose Arm* (Stock — balanced baseline)
       - *Deep-Core Cutter Array* (Unlock: Credits + Ferronium + Rarium — `+2` Mining pool & boosts asteroid mineral yield/rare ore roll, `+1.5s` Radar cooldown)
       - *Phased Telemetry Dish* (Unlock: Credits + Data + Sparklight — `-1.5s` Radar cooldown, `+1` Card Control, `+15%` Scan/Survey Data yield)
    3. **Defense / Hardpoint (`defense`):**
       - *Standard Plating & PD* (Stock — balanced baseline)
       - *Reactive Bulkhead Armor* (Unlock: Credits + Ferronium — `+30` Max Hull HP & `-10%` card hull damage taken, `-6%` cruise speed)
       - *Deterrent Rail Turrets* (Unlock: Credits + Data + Rarium — `+3` Gunnery pool, `+12%` hostile/hazard mitigation, `+20%` Card Credits on Hostiles)
  - Unlocking a module is a one-time craft/commission using Credits + Data + Minerals; once unlocked, the player can **freely swap** between unlocked modules in that slot (guarding `hullHp <= hullMax` and checking `usedCargoWeight <= newMaxCargo` before unequipping a cargo-expanding module).
- **Affected files/systems:** `src/scripts/shipModules.ts` (new), `src/scripts/types.ts`, `src/scripts/state.ts`, `src/scripts/cards.ts`, `src/scripts/engine.ts`, `src/ui/popups.ts`, `src/ui/shell.ts`.

### Feature 2: Fleet Vessel Class Selection, Mechanical Differentiation & Decommissioning
- **Gameplay problem solved:** Fixes the existing incomplete `FleetVessel` implementation where `Escort Corvette`, `Armed Freighter`, and `Survey Cutter` are cosmetic strings with no gameplay difference and no player choice when commissioning.
- **Player experience:**
  - In **Fleet Command Hangar** (`renderFleetPopup`), the player chooses which of the 3 classes to commission (instead of forced `idx % 3` rotation):
    - **Escort Corvette:** `125` Hull Max; `+25%` Bounty payout & `-2` Bounty hull wear per cycle.
    - **Armed Freighter:** `105` Hull Max; `+30%` Trade profit & `+1` bonus Trade Rep, `-15%` Bounty payout.
    - **Survey Cutter:** `85` Hull Max; `+35%` Recon Data yield & higher system reveal chance (`0.68` vs `0.48`), `-20%` Bounty payout.
  - Players can also **Decommission** an existing fleet vessel, safely detaching its commander back to `{ kind: 'ship' }` via Task 002's cleanup patterns and refunding partial salvage (`50%` Ferronium + partial Credits).
- **Affected files/systems:** `src/scripts/shipModules.ts`, `src/scripts/engine.ts`, `src/scripts/state.ts`, `src/ui/popups.ts`, `src/ui/shell.ts`.

### Dependencies & Save/Gameplay Risks
- **Dependencies:** Relies on existing `state.ship`, `state.fleet`, `state.cargo`, `getShipSkillPools()`, `resolveFleetCycle()`, and Task 002's `assignFleetCommander` / `detachCrewFromActivePosts` scoping.
- **Save compatibility risks (`SCHEMA_VERSION = 3`):** Zero schema version bump needed. Optional `unlockedModules?: string[]` and `equippedModules?: Record<ShipModuleSlot, string>` on `ShipSystems` / `CompactSavePayload` are defaulted in `hydrateState()` to stock modules if missing. Existing `FleetVessel` entries preserve saved `hullHp`/`hullMax` cleanly.
- **Gameplay risks:** Guard cargo overflow when swapping out cargo modules and clamp `hullHp` when swapping out armor modules; detach commanders cleanly on fleet decommissioning.

---

## 4. Exact Proposed Boundaries

### Included in Task 003
1. Data-driven catalog of **Flagship Loadout Modules** (3 slots, 3 modules each including stock) and **Fleet Class Definitions** for the 3 existing classes (`Escort Corvette`, `Armed Freighter`, `Survey Cutter`).
2. Engine actions: `unlockShipModule()`, `equipShipModule()`, `decommissionFleetVessel()`, and optional `classLabel` parameter on `deployFleetVessel()`.
3. Integration of equipped flagship modules into `maxCargoCapacity`, `shipCruiseSpeedMult`, `radarCooldownSec`, `hullMax` helper, `getShipSkillPools`, `createCardSession`, `resolveCardTactic`, `runRadarScan`, `completeSystemMission`, and `upgradeShipHullTier`.
4. Integration of `FleetVessel.classLabel` into `resolveFleetCycle()` and `deployFleetVessel()`, preserving Task 002 commander scoping rules.
5. Backward-compatible `hydrateState()` / `dehydrateState()` support under `SCHEMA_VERSION = 3`.
6. Minimal UI additions inside `renderShipPopup` and `renderFleetPopup` + `shell.ts` wiring.
7. Focused automated tests in `tests/shipCustomization.test.ts`.

### Excluded from Task 003
- No `SCHEMA_VERSION` bump or IndexedDB schema changes (Task 001 untouched).
- No changes to crew scoping, trait formulas, or facility assignment logic (Task 002 untouched).
- No new fleet classes (e.g., `Mining Barge`), fleet `mine` order, fleet equipment slots, or fleet cargo holds.
- No dedicated Station Shipyard screen or docking requirement for swapping modules.
- No full HUD/CSS redesign, manual flight controls, research tree, planetary exploration, or rebalancing of existing `shipBays` / `voidPerks` / market formulas.

---

## 5. Expected Files & Systems Affected
- `src/scripts/shipModules.ts` *(new)*
- `src/scripts/types.ts`
- `src/scripts/state.ts`
- `src/scripts/cards.ts`
- `src/scripts/engine.ts`
- `src/ui/popups.ts`
- `src/ui/shell.ts`
- `tests/shipCustomization.test.ts` *(new)*

---

## 6. Acceptance Criteria
1. Fresh and hydrated v3 saves start with all 3 stock modules unlocked and equipped.
2. Unlocking a specialized module deducts exact Credits/Data/Minerals and rejects insufficient resources cleanly.
3. Equipped modules alter Cargo, Speed, Radar Cooldown, Hull Max, Card Controls, Gunnery/Mining/Hazard mitigation, and Asteroid yield; cargo overflow swaps are rejected cleanly and hull clamps safely.
4. Players can choose any of the 3 fleet classes on commission with distinct `hullMax` and distinct `trade`/`bounty`/`explore` outputs, while preserving Task 002 uncrewed/commander trait isolation.
5. `decommissionFleetVessel()` refunds partial salvage, removes the vessel, and cleanly resets any assigned commander to `{ kind: 'ship' }`.
6. Existing `SCHEMA_VERSION = 3` saves hydrate cleanly; `tests/storage.test.ts`, `tests/crewScoping.test.ts`, `tests/shipCustomization.test.ts`, `npm run lint`, and `npm run build` all pass.

---

## 7. Test Plan
Create `tests/shipCustomization.test.ts` covering:
1. Fresh state & legacy v3 save hydration without module fields.
2. Module unlock cost deductions, failure preservation, and swapping.
3. Cargo overflow swap guard, hull clamp on unequip, and stat/card/scan integration.
4. Fleet class selection, class-specific `hullMax` and order performance, plus Task 002 commander isolation invariant.
5. Fleet decommissioning commander detachment and salvage refund.
6. Run `npx tsx --test tests/*.test.ts`, `npm run lint`, `npm run build`, and browser verification.

---

## 8. Suggested Implementation Stages
1. **Stage 1:** Data catalog (`shipModules.ts`), types (`types.ts`), and state/hydration helpers (`state.ts`).
2. **Stage 2:** Engine actions & stat/fleet cycle integration (`cards.ts`, `engine.ts`).
3. **Stage 3:** Ship Hangar & Fleet Hangar UI + event wiring (`popups.ts`, `shell.ts`).
4. **Stage 4:** Automated tests (`tests/shipCustomization.test.ts`), typecheck, build, and browser verification.
