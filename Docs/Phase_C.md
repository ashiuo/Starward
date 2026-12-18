# Starward — Phase C: Economic Core and Persistence

**Repository:** `ashiuo/Starward`  
**Target Branch:** `main`  
**Phase:** Phase C — Economic Core and Persistence  
**Schema Version:** `SCHEMA_VERSION = 3` (`src/scripts/state.ts`)  
**IndexedDB Database:** `starward-frontier-db` (`DB_VERSION = 1`, `src/scripts/storage.ts`)  
**Android Package Identity:** `com.ashiuo.starward` (`capacitor.config.ts`, `android/app/build.gradle`)  

---

## 1. Phase C Objectives

Phase C replaces Starward's disconnected prototype resource sinks and synthetic generators with one persistent, location-bound physical economic foundation built cleanly on top of the existing Vanilla TypeScript + Vite + imperative DOM/SVG + IndexedDB delta-save engine:

1. **One Physical Economy:** Every physical good originates from a real world deposit or explicit recipe, occupies a single physical inventory container with weight and capacity enforcement, and moves only via valid spatial transfers or commercial trades.
2. **Strict Separation of Resource Concepts:**
   - **16 Physical Goods** (`raw_resource`, `intermediate_material`, `finished_good`, `consumable`, `component_equipment`).
   - **3 Non-Cargo Account Resources** (`credits`, `data`, `darkMatter` under `special_non_cargo`), blocked at runtime from entering any physical inventory or market stock.
3. **Deterministic Finite Deposits:** Planetary, lunar, and asteroid belt `NaturalDeposit` definitions generated from sector seed and POI identity, revealed by surveys without inventing material, and permanently depleted on extraction.
4. **Discrete Facility Instances & Operational Power:** Authoritative `FacilityType` definitions, `FacilityInstance` state (`inputBuffer`, `outputBuffer`, `activeJob`, `owner`, `operator`, capabilities), and per-location `LocationPowerState` budgets separated from descriptive `StationSpecialty` / `HubArchetype` labels.
5. **Seven Disjoint Inventory Containers:** Flagship cargo (`ship`), station storage (`station`), outpost storage (`outpost`), facility input buffer (`facility_in`), facility output buffer (`facility_out`), fleet cargo (`fleet`), and commercial market stock (`market`).
6. **Data-Driven Recipes & Persistent Jobs:** Exact baseline manufacturing ratios plus extraction and assay recipes managed through `ProductionJob` state synchronized to `calendar.simTimeMs` with save/reload idempotency.
7. **Unique Research Report Commerce:** Non-repeatable discovery reports with deterministic IDs, single global sale tracking, finite physical buyer budgets, and full preservation of Codex knowledge and survey state.
8. **Non-Destructive Schema v3 Persistence & Inactive Sector Catch-Up:** Preserves all existing v3 saves (`credits`, `data`, `darkMatter`, cargo, warehouses, claimed outer stations, discoveries, Helios Anchor League sovereignty) while enforcing bounded catch-up without double-ticking.
9. **Retire Prototype Resource Leaks & Preserve Scope Boundaries:** Disable thin-air Credits/Data/material loops while keeping Phases D (expanded extraction), E (full market/trade AI), and F (player industrial construction/empire) strictly out of scope.

---

## 2. Original Architecture Recovered from Phase B

Reconciliation of `Docs/OLD/phase-a-economy-audit.md`, `Docs/OLD/phase-b-economic-data-model.md`, `Docs/OLD/phase-b-existing-to-proposed-mapping.md`, `Docs/OLD/phase-b-save-migration-plan.md`, `Docs/OLD/recovery-task-02-finalization-report.md`, `Docs/OLD/recovery-task-02-navigation-and-exploration-report.md`, `Docs/OLD/post-playtest-stabilization-report.md`, and `Docs/OLD/Starward_Experience_Recovery_Plan.md` established the design baseline recovered into Phase C:

1. **Preserve Existing Stack:** Extend `src/scripts/*` (`types.ts`, `goods.ts`, `logistics.ts`, `economy.ts`, `procedural.ts`, `activities.ts`, `state.ts`, `engine.ts`) and `src/ui/*` (`panels.ts`, `popups.ts`, `shell.ts`); zero React rewrite, zero orbital mechanics, fixed `(x, y)` system coordinates kept intact.
2. **Preserve Identifier Compatibility:** Keep all 11 original `GoodId`s (`stardust_ore`, `water`, `plants`, `rations`, `vitamins`, `medicines`, `sparklight`, `ferronium`, `rarium`, `aetherium`, `voidium`) while introducing the 5 new industrial goods (`volatile_gas`, `industrial_chemicals`, `precision_alloys`, `photonic_circuits`, `ship_components`) and the 6-class `EconomicClass` taxonomy.
3. **Preserve Recovery Task 01/02 & Stabilization Safeguards:**
   - 7-stage market discovery and access gate (`evaluateMarketAccess`).
   - Authoritative craft `originX` / `originY` tracking and arbitrary-coordinate `LocalFlightState` without orbit rings.
   - Helios Anchor League ownership + free starter `leased_storage` berth + `isHeliosAnchorStation` enforcement.
   - Save-slot isolation (`structuredClone`, `targetSlotId` in `saveSlot`, `lastTick` reset in `switchSaveSlot`, masked Sector 1 system name).
   - Shared `▶` detail drawer (`renderGoodDetailDrawer`) and `html[data-text-size]` global scaling.
4. **Recover Incomplete Phase B Requirements Left Unimplemented Previously:**
   - True persistent `NaturalDeposit` records with survey masking and permanent depletion.
   - Concrete `FacilityInstance` buffers (`facility_in`, `facility_out`), capability checks, and `ProductionJob` state machine.
   - `LocationPowerState` demand/supply ratio throttling and stall handling.
   - Retirement of `refineMineralAtStation` instant cash-out, `passiveDataPerMin`, synthetic zero-input market production floor (`healthRatio = 0.25`), unbacked `data_buy` / `dm_buy` / `bounty_hunt` contracts, and zero-reserve fleet credit printing.
   - Unique global `ResearchReportRecord` commerce at powered physical buyers.
   - Sector simulation watermark (`lastSimulatedSimMs`) and legacy unclaimed-station `withdraw_only` cargo preservation.

---

## 3. Historical Claims Verified Against Source

Historical claims in `Docs/OLD/phase-c-implementation-report.md` and `Docs/OLD/phase-a-economy-audit.md` were audited directly against the current repository TypeScript modules (`src/scripts/*`, `src/ui/*`, `tests/*`):

| System | Historical claim | Current source evidence | Actual status | Action |
|---|---|---|---|---|
| **Goods catalogue (16 physical + 3 non-cargo)** | `phase-b-economic-data-model.md` proposed 16 physical + 3 non-cargo; `phase-c-implementation-report.md` implied grounded goods taxonomy. | `src/scripts/goods.ts` defines `GOODS_CATALOG` (16 physical `GoodDef` entries), `NON_CARGO_RESOURCES_CATALOG` (`credits`, `data`, `darkMatter`), `assertValidPhysicalGood`, and `sanitizePhysicalGoodsMap`. Verified by `tests/phaseC.test.ts` (§7.1). | **Implemented and verified.** | Extended `sanitizePhysicalGoodsMap(raw, allowFractional)` so market floats stay intact while physical storage enforces integers and strips non-cargo IDs. |
| **Persistent natural resource deposits** | `phase-c-implementation-report.md` claimed planets, moons, and belts maintain finite, persistent deposits with remaining quantities and survey state. | `src/scripts/industry.ts` implements `generatePoiDeposits`, `revealPoiDepositsOnSurvey`, `consumeDepositUnits`; `src/scripts/engine.ts` binds belt mining & quick collection to `consumeDepositUnits`; `src/scripts/state.ts` persists `DepositDelta`. Verified by `tests/phaseC.test.ts` (§7.2, §7.2b). | **Implemented and verified.** | Audited deterministic seed generation, belt depletion gating, survey non-inflation, and Schema v3 `depositDeltas` round-trip. |
| **Facilities & industrial infrastructure** | `phase-c-implementation-report.md` claimed stations/outposts model extractors, refineries, labs, fabricators, power, and buffers. | `src/scripts/industry.ts` implements `FACILITY_TYPE_CATALOG` (12 types), `createFacilityInstance`, `generatePoiFacilities`, `LocationPowerState`; `src/scripts/state.ts` persists `FacilityDelta`. Fixed `applyPoiEconomicDeltas` so non-baseline custom facilities rehydrate via saved `facilityType`. | **Implemented and verified.** | Added `facilityType?: FacilityType` to `FacilityDelta` and fallback reconstruction in `applyPoiEconomicDeltas` for custom/test/future facilities. |
| **Production recipes & persistent jobs** | `phase-c-implementation-report.md` claimed data-driven recipes obey sim time, inputs, power, and buffer capacity. | `src/scripts/industry.ts` implements 14 `PRODUCTION_RECIPES` (all 8 §4.5 ratios exact + 5 deposit extractors + 1 mineral assay), `startProductionJob`, `advancePoiIndustry`; `src/scripts/engine.ts` wires `startFacilityProductionJobAction` & `toggleFacilityAction`. | **Implemented and verified.** | Verified atomic input consumption, pause/speed/power compliance, full-buffer stall, and at-most-once output commit across save/reload. |
| **Seven distinct physical inventory containers** | `phase-c-implementation-report.md` claimed 7 separate physical containers with zero remote teleportation. | `src/scripts/logistics.ts` implements `ship`, `station`, `outpost`, `facility_in`, `facility_out`, `fleet`, plus excluded `market.stock` (`economy.ts`). `src/scripts/engine.ts` warns explicitly when selling warehouse/outpost cargo without moving to Ship Hold. | **Implemented and verified.** | Added explicit storage-location sell warning in `sellHubGood`; verified `listAllLocationInventories` never includes `market.stock`. |
| **Research report commerce** | `phase-c-implementation-report.md` claimed unique report identities, single global sale, and finite buyer budgets. | `src/scripts/industry.ts` implements `buildResearchReportId`, `ensureResearchReport`, `getResearchReportBuyerAtPoi`, `sellResearchReport`; `src/scripts/state.ts` persists `researchReports` on `CompactSavePayload`; `src/ui/popups.ts` & `src/ui/shell.ts` expose Archive Buyer & Codex report list. | **Implemented and verified.** | Verified global single-sale lock, finite `creditReserve` check, zero Data minting, and preservation of Codex/survey state. |
| **Retired instant refinery & passive outpost printing** | `phase-a-economy-audit.md` flagged `refineMineralAtStation` cash-out, `+3.5 Data/min` passive outpost Data, zero-input `0.25` market floor, `data_buy`/`dm_buy`/`bounty_hunt` contracts, and fleet thin-air credits. | `refineMineralAtStation` returns `'warn'` (retired); `passiveDataPerMin` & `passiveCreditsPerSec` return `0`; `generateFactionContracts` emits `deliver_good` only; `tickSectorMarkets` removes `0.25` floor; `resolveFleetCycle` defaults `cr = 0` when no market has liquidity. | **Implemented and verified.** | Fixed `resolveFleetCycle` in `src/scripts/engine.ts` so `trade`, `bounty`, and `explore` pay `0 CR` (not `rawCr`) when sector `creditReserve` is `0`. |
| **Non-destructive Schema v3 & inactive-sector watermark** | `phase-c-implementation-report.md` claimed Schema v3 persistence; `phase-b-save-migration-plan.md` required `lastSimulatedSimMs` & `withdraw_only` legacy grace. | `SCHEMA_VERSION = 3` in `src/scripts/state.ts`; `SectorDelta.lastSimulatedSimMs` added to `types.ts` (`StarSector`); `visitUnlockedSector` / `executeSectorJump` bound catch-up to `24h` (`OFFLINE_CAP_REAL_MS`) without double-ticking; unclaimed legacy warehouse cargo migrates to `withdraw_only`. | **Implemented and verified.** | Added `lastSimulatedSimMs?: number` to `StarSector` and verified all 15 §5.4 migration invariants in `tests/phaseC.test.ts`. |
| **Advanced extraction rigs & mining tiers** | Mentioned in Phase D–F roadmap (`Docs/latest_prompt.md` §9). | Basic deposit extraction recipes exist on stations/outposts; player planetary rig construction/deployment UI belongs to Phase D/F. | **Deferred to a later phase.** | Explicitly kept out of Phase C scope per §9. |
| **Full multi-sector NPC trade AI & dynamic tariffs** | Proposed long-term in Phase B §6.3 / §10.2 and scoped to Phase E (`Docs/latest_prompt.md` §9). | Markets enforce `maxStockUnits`, `creditReserve`, finite input consumption, and access policy; inter-system NPC freighter AI and full dynamic network balancing belong to Phase E. | **Deferred to a later phase.** | Documented boundary in §20; kept `creditReserve` & facility-backed production foundations intact. |
| **Full player industrial construction & station empire** | Outlined for Phase F (`Docs/latest_prompt.md` §9). | `FacilityInstance` and `FacilityDelta` already support `player` ownership and arbitrary `facilityType` persistence, while full build-tree UI & empire management remain Phase F. | **Deferred to a later phase.** | Preserved extensibility without implementing Phase F gameplay prematurely. |

---

## 4. Before-and-After Implementation Matrix

| Domain | Before Phase C Overhaul | After Phase C Overhaul |
|---|---|---|
| **Goods Catalogue (`goods.ts`)** | 11 goods across 2 categories (`good \| mineral`); no `EconomicClass` or non-cargo catalog guard. | 16 physical goods across 5 physical `EconomicClass` tiers + 3 `special_non_cargo` definitions (`NON_CARGO_RESOURCES_CATALOG`); `assertValidPhysicalGood` and `sanitizePhysicalGoodsMap` prevent non-cargo leakage. |
| **Natural Resources (`industry.ts`, `procedural.ts`)** | No planetary/lunar `NaturalDeposit` definitions; belt mining / probes / repeat surveys could yield infinite ore and Data. | Deterministic `generatePoiDeposits` per POI (`planet`, `moon`, `asteroids`); survey-masked until explored/probed; mining and deposit collection bounded by `consumeDepositUnits`; depleted deposits never regenerate. |
| **Facilities & Power (`industry.ts`, `types.ts`)** | `StationSpecialty` & `HubArchetype` implied capability without discrete facility instances or location power checks. | 12 `FacilityType` definitions in `FACILITY_TYPE_CATALOG`, per-POI `facilities[]`, dedicated `inputBuffer` & `outputBuffer`, `LocationPowerState` demand/reserve tracking, and operational state transitions. |
| **Production (`industry.ts`, `engine.ts`, `activities.ts`)** | Instant `refineMineralAtStation` destroyed ore for Credits/Data/DM; only 1 physical activity (`outpost_process_ore`); `tickSectorMarkets` generated goods with `0` inputs. | 14 `PRODUCTION_RECIPES` (all 8 §4.5 baseline ratios exact + 5 extractors + mineral assay); `ProductionJob` runs on `calendar.simTimeMs`, stalls on missing inputs / low power / full output / depleted deposits, commits once. |
| **Inventories (`logistics.ts`)** | 4 partial scopes (`ship`, `station`, `outpost`, `fleet`); unclaimed NPC warehouses could sometimes be bypassed; market stock lacked strict isolation guardrails. | 7 strictly separate containers (`ship`, `station`, `outpost`, `facility_in`, `facility_out`, `fleet`, plus separate `market.stock`); permission enforcement (`owned`, `leased_storage`, `withdraw_only`, `none`); reservation locks; zero silent overflow drops. |
| **Exploration & Reports (`industry.ts`, `engine.ts`, `popups.ts`)** | Repeat surveys/probes could farm resources/Data; no unique report commerce model. | Survey reveals pre-existing deposits/installations once; generates unique `ResearchReportRecord` (`report:<kind>:s<depth>:n<node>[:<poi>]`) sellable once globally to powered physical Research/Orbital buyers with finite `creditReserve`. |
| **NPC Economy & Fleet (`economy.ts`, `engine.ts`)** | `tickSectorMarkets` had `0.25` zero-input output floor; `resolveFleetCycle` defaulted to `rawCr` when markets had `0` reserves; contracts included `data_buy`, `dm_buy`, `bounty_hunt`. | `tickSectorMarkets` produces `0` without inputs (when unbacked by extraction facility) and respects `locationPower`; `resolveFleetCycle` pays `0 CR` if no market reserve can pay; contracts restricted to `deliver_good`. |
| **Save & Sector Catch-Up (`state.ts`, `engine.ts`)** | Missing `DepositDelta`, `FacilityDelta`, `researchReports`, and `lastSimulatedSimMs` sector watermarks; `sanitizePhysicalGoodsMap` stripped fractional stocks unless flagged. | `SCHEMA_VERSION = 3` preserved via additive optional fields; legacy Helios Anchor claims revert cleanly to `league` + `leased_storage`; unclaimed legacy warehouse cargo preserved as `withdraw_only`; `lastSimulatedSimMs` prevents double-ticking on sector jump/return. |

---

## 5. Data Model and System Architecture

All Phase C structures extend `src/scripts/types.ts` and `src/scripts/industry.ts` without introducing a duplicate engine or database:

- **Ownership & Policy:** `EconomicEntityRef` (`faction | faction_sub | player | independent`), `LocationOwnership` (`owner`, `operator`, `claimable`), `StorageRights` (`none | leased_storage | owned | withdraw_only`), `LocationAccessPolicy` (`dockingAllowed`, `tradeAllowed`, `storageRights`, `facilityControlAllowed`, `serviceFeeMult`).
- **Natural Geology:** `NaturalDeposit` (`id`, `poiId`, `resourceId`, `initialQuantity`, `remainingQuantity`, `quality`, `difficulty`, `baseRatePerCycle`, `surveyState`, `depleted`, `suitableFacilityTypes`, `requiredCapabilities`) paired with sparse `DepositDelta`.
- **Industrial Structures:** `FacilityInstance` (`id`, `facilityType`, `label`, `locationPoiId`, `level`, `enabled`, `operationalState`, `owner`, `operator`, `assignedCrewId`, `targetDepositId`, `activeRecipeId`, `providedCapabilities`, `requiredCapabilities`, `energyDemandMw`, `energyAllocatedMw`, `inputBuffer`, `outputBuffer`, `inputCapacityUnits`, `outputCapacityUnits`, `activeJob`) paired with sparse `FacilityDelta` (`facilityType`, mutable state, buffers, `activeJob`).
- **Location Power:** `LocationPowerState` (`supplyMw`, `demandMw`, `allocatedMw`, `reserveMwSec`, `reserveMaxMwSec`, `powerRatio`, `deficitMw`, `operational`).
- **Production Jobs & Recipes:** `ProductionRecipe`, `ProductionJob` (`id`, `facilityId`, `recipeId`, `status`, `inputs`, `outputs`, `inputsConsumedAtStart`, `depositDrawnUnits`, `outputCommitted`, `startedSimMs`, `lastUpdatedSimMs`, `progressSimMs`, `durationSimMs`, `blockedReason`, `repeatContinuously`).
- **Research Commerce:** `ResearchReportRecord` (`id`, `title`, `discoveryKind`, `sectorDepth`, `nodeId`, `poiId`, `subjectName`, `rarityScore`, `creditValue`, `createdAtSimMs`, `soldToEntityId`, `soldToLabel`, `soldAtSimMs`, `soldValueCr`).
- **Sector Watermark:** `StarSector.lastSimulatedSimMs` persisted on `SectorDelta.lastSimulatedSimMs`.

---

## 6. Goods Catalogue and Classifications

Authoritative definitions live in `src/scripts/goods.ts` (`GOODS_CATALOG` & `NON_CARGO_RESOURCES_CATALOG`):

### 6.1 Physical Goods (16 Items)

| `GoodId` | Name | `EconomicClass` | Legacy `category` | Weight | Base CR | Origin & Production Source |
|---|---|---|---|---|---|---|
| `stardust_ore` | Stardust Ore | `raw_resource` | `mineral` | `1` | `24` | Asteroid belts, planetary crust deposits & mining facilities |
| `water` | Purified Water | `raw_resource` | `good` | `1` | `16` | Cryo/oceanic/subsurface ice deposits (`water_extractor`) |
| `volatile_gas` | Volatile Gas | `raw_resource` | `mineral` | `1` | `22` | Gas envelopes, cryo vents & atmospheres (`atmospheric_harvester`) |
| `sparklight` | Sparklight | `raw_resource` | `mineral` | `1` | `46` | Deep photonic crystal seams & asteroid veins (`mine`) |
| `rarium` | Rarium | `raw_resource` | `mineral` | `2` | `98` | High-difficulty deep-crustal & outer-belt seams (`mine`) |
| `aetherium` | Aetherium | `raw_resource` | `mineral` | `2` | `168` | Exotic deep-sector crystal formations (`mine`) |
| `voidium` | Voidium | `raw_resource` | `mineral` | `3` | `295` | Singularity & Rift belt strata (`mine`) |
| `plants` | Hydro-Plants | `raw_resource` | `good` | `1` | `32` | Hydroponic bio-domes (`farm`: `2 water + 1 volatile_gas -> 3 plants`) |
| `ferronium` | Ferronium | `intermediate_material` | `mineral` | `2` | `52` | Smelted alloy (`refinery`: `2 stardust_ore -> 1 ferronium`) |
| `industrial_chemicals` | Industrial Chemicals | `intermediate_material` | `good` | `1` | `58` | Catalytic synthesis (`chemical_plant`: `2 water + 1 volatile_gas -> 2 industrial_chemicals`) |
| `precision_alloys` | Precision Alloys | `intermediate_material` | `mineral` | `2` | `138` | Vacuum forging (`alloy_foundry`: `2 ferronium + 1 rarium -> 2 precision_alloys`) |
| `photonic_circuits` | Photonic Circuits | `intermediate_material` | `good` | `1` | `146` | Optical cleanroom (`electronics_factory`: `1 sparklight + 1 ferronium + 1 industrial_chemicals -> 2 photonic_circuits`) |
| `rations` | Frontier Rations | `consumable` | `good` | `1` | `18` | Bio-dome processing (`farm`: `2 plants + 1 water -> 3 rations`) |
| `vitamins` | Bio-Vitamins | `consumable` | `good` | `1` | `38` | Colony & pharmaceutical stabilizer packs |
| `medicines` | Med-Kits & Pharms | `finished_good` | `good` | `1` | `64` | Pharmaceutical formulation (`pharmaceutical_facility`: `2 plants + 1 industrial_chemicals + 1 water -> 2 medicines`) |
| `ship_components` | Ship Components | `component_equipment` | `good` | `2` | `280` | Component assembly (`component_manufacturer`: `2 precision_alloys + 1 photonic_circuits -> 1 ship_components`) |

### 6.2 Non-Cargo Resources (3 Items — `special_non_cargo`)

- `credits`: `GameState.credits` — settlement/commercial currency; never enters `state.cargo`, warehouses, facility buffers, or `market.stock`.
- `data`: `GameState.data` — account-level research telemetry earned from initial surveys, powered `research_mineral_assay` / `research_telemetry_pack`, and anomalies.
- `darkMatter`: `GameState.darkMatter` — jump/anomaly currency from sector jumps and anomalies.

Runtime enforcement: `assertValidPhysicalGood(id)` throws on `credits`, `data`, `darkMatter`, or unknown IDs; `sanitizePhysicalGoodsMap(raw, allowFractional)` strips any non-cargo/unknown keys and negative/zero values during both state hydration and transfers (`transferCargoBetweenLocationsAction`).

---

## 7. Deposit Generation and Persistence Rules

Implemented in `src/scripts/industry.ts` (`generatePoiDeposits`, `revealPoiDepositsOnSurvey`, `consumeDepositUnits`) and integrated into `src/scripts/procedural.ts` and `src/scripts/engine.ts`:

1. **Deterministic Seed:** Deposits are generated from `${sectorSeed}:${depth}:${node.id}:${poi.id}:deposits` via `hashSeed` and `mulberry32`, matched to celestial subtype (`Basalt Frontier World`, `Oceanic Sphere`, `Verdant Exoplanet`, `Cryo-World Colony`, `Gas Giant`, `moon`, `asteroids`, `deposit`).
2. **No Universal Abundance:** Basalt worlds bias toward `stardust_ore`, `rarium`, `sparklight` without liquid water; Oceanic spheres yield `water` and `volatile_gas`; Gas Giants yield `volatile_gas` and rare exotic traces without crustal `mine` deposits; asteroid belts yield mineral veins (`stardust_ore`, `sparklight`, deeper `rarium`/`aetherium`/`voidium`).
3. **Survey State Lifecycle:**
   - Begins `'unscanned'` (or `'sensor_detected'` via probe reconnaissance; starting Anchor home body deposits follow survey rules).
   - `exploreCelestialBody` transitions eligible deposits via `revealPoiDepositsOnSurvey(poi, 'surface')` to `'surveyed'` without modifying `initialQuantity` or granting infinite goods on repeat calls.
4. **Depletion & Persistence:**
   - Extraction recipes (`extract_*`), belt card mining (`resolveCardTactic`), and drifting deposit collection (`quickCollectSmallPoi`) call `consumeDepositUnits(deposit, units)` which clamps drawn mass to `remainingQuantity`, sets `depleted = true` and `surveyState = 'depleted'` at `0`, and persists via `PoiDelta.depositDeltas`.
   - Depleted deposits stay permanently `0` across save/load cycles, system exits, sector jumps, and app restarts.

---

## 8. Facility Definitions and Operational Rules

Implemented in `src/scripts/industry.ts` (`FACILITY_TYPE_CATALOG`, `createFacilityInstance`, `generatePoiFacilities`):

- **12 Supported Types:** `mine`, `water_extractor`, `atmospheric_harvester`, `refinery`, `alloy_foundry`, `chemical_plant`, `electronics_factory`, `component_manufacturer`, `farm`, `pharmaceutical_facility`, `research_facility`, `storage_facility`.
- **Specialty Separation:** `StationSpecialty` (`Mining`, `Refinery`, `Orbital`, `Research`) and `HubArchetype` (`Agrarian`, `Industrial`, `Medical`, `Frontier`, `Research`) are descriptive tags only; stations and settled hubs receive deterministic `facilities[]` matching their tier/capabilities rather than fabricating output from a string label.
- **Control & Ownership Separation:**
  - `Helios Anchor` (`sector.depth === 1 && node.id === 0 && poi.id === 'poi-base-0'`) is permanently `owner: league`, `operator: league`, `claimable: false`, `accessPolicy.storageRights: 'leased_storage'`, `facilityControlAllowed: false`. Players can inspect its facilities and lease starter storage but cannot claim sovereignty or override League industrial lines.
  - Non-Anchor stations start faction-owned (`storageRights: 'none'`, `facilityControlAllowed: false`) and unlock `owned` warehouse + `facilityControlAllowed: true` upon legitimate `claimSystemStation`.
  - Settled planetary outposts (`hub.outpostSettled = true`) grant `owner: player`, `storageRights: 'owned'`, `facilityControlAllowed: true`.
- **Operational Checks:** Each tick checks `facility.enabled`, recipe capability compatibility (`canFacilityRunRecipe`), location power (`locationPower.operational`, `powerRatio >= 0.25`), sufficient `inputBuffer`, non-depleted `targetDepositId` (for extractors), and `outputBuffer` free capacity.

---

## 9. Seven Inventory Containers and Transfer Rules

Implemented in `src/scripts/logistics.ts`, `src/scripts/economy.ts`, and `src/scripts/engine.ts`:

| # | Container | Backing Field | `InventoryLocationRef` | Access & Mutation Invariants |
|---|---|---|---|---|
| 1 | **Flagship Cargo** | `state.cargo` / `state.shipReservedCargo` | `{ kind: 'ship' }` | Bounded by `maxCargoCapacity(state)`; always accessible on flagship; reservations locked. |
| 2 | **Station Private Warehouse** | `poi.station.warehouse` / `reservedCargo` | `{ kind: 'station', depth, nodeId, poiId }` | Requires docked flagship AND `storageRights` (`owned` / `leased_storage` for deposits & withdrawals; `withdraw_only` allows withdrawals only; `none` blocks transfers). |
| 3 | **Planetary Outpost Storage** | `poi.hub.outpostStorage` / `outpostReserved` | `{ kind: 'outpost', depth, nodeId, poiId }` | Requires `outpostSettled` AND local approach range (`isWithinApproachRange`). |
| 4 | **Facility Input Buffer** | `fac.inputBuffer` | `{ kind: 'facility_in', depth, nodeId, poiId, facilityId }` | Requires co-located flagship + `facilityControlAllowed`; accepts **only** goods used as inputs by recipes valid for `fac.facilityType`; bounded by `inputCapacityUnits`. |
| 5 | **Facility Output Buffer** | `fac.outputBuffer` | `{ kind: 'facility_out', depth, nodeId, poiId, facilityId }` | **Withdraw-only** (`canDeposit: false`); rejects manual deposits (`output-only`); cannot be sold remotely without first hauling to Ship Cargo Hold. |
| 6 | **Fleet Vessel Cargo** | `vessel.cargo` / `vessel.cargoReserved` | `{ kind: 'fleet', fleetId }` | Separate hold per vessel (`getFleetCargoCapacity`); requires co-located flagship or docked vessel (`!active \|\| fromNodeId === currentNodeId \|\| toNodeId === currentNodeId`). |
| 7 | **Commercial Market Stock** | `poi.station.market.stock` / `poi.hub.market.stock` | **Excluded from `InventoryLocationRef`** | Commercial stock owned by station/hub operator; never listed in `listAllLocationInventories`, never counted in private storage, bounded by `maxStockUnits` and `creditReserve`. |

All transfers validate spatial access, non-transit state, storage rights, reserved quantities, and destination weight capacity (`fitQty = Math.floor((maxCapacity - usedCapacity) / def.weight)`) before atomically mutating `movedQty = Math.min(qty, available, fitQty)` across source and destination.

---

## 10. Recipe and Production-Job Definitions

`PRODUCTION_RECIPES` in `src/scripts/industry.ts` defines **14** active recipes:

1. **Core §4.5 Baseline Manufacturing & Processing Chains (8 recipes — exact prompt ratios):**
   - `ferronium_smelting` (`refinery`, 8 MW, 2h): `2x stardust_ore -> 1x ferronium`
   - `precision_alloy_mfg` (`alloy_foundry`, 10 MW, 3h): `2x ferronium + 1x rarium -> 2x precision_alloys`
   - `industrial_chem_synth` (`chemical_plant`, 7 MW, 2h): `2x water + 1x volatile_gas -> 2x industrial_chemicals`
   - `photonic_circuit_mfg` (`electronics_factory`, 9 MW, 3h): `1x sparklight + 1x ferronium + 1x industrial_chemicals -> 2x photonic_circuits`
   - `ship_component_mfg` (`component_manufacturer`, 12 MW, 4h): `2x precision_alloys + 1x photonic_circuits -> 1x ship_components`
   - `medicine_prod` (`pharmaceutical_facility`, 7 MW, 3h): `2x plants + 1x industrial_chemicals + 1x water -> 2x medicines`
   - `plant_prod` (`farm`, 5 MW, 2h): `2x water + 1x volatile_gas -> 3x plants`
   - `ration_prod` (`farm`, 5 MW, 2h): `2x plants + 1x water -> 3x rations`
2. **Deposit Extraction Recipes (5 recipes):**
   - `extract_stardust_ore` (`mine`, 6 MW, 2h): draws 3 deposit units -> `3x stardust_ore`
   - `extract_sparklight` (`mine`, 6 MW, 2h): draws 2 deposit units -> `2x sparklight`
   - `extract_rarium` (`mine`, 8 MW, 3h): draws 2 deposit units -> `2x rarium`
   - `extract_water` (`water_extractor`, 4 MW, 2h): draws 4 deposit units -> `4x water`
   - `extract_volatile_gas` (`atmospheric_harvester`, 5 MW, 2h): draws 3 deposit units -> `3x volatile_gas`
3. **Powered Research Analysis (1 recipe):**
   - `research_mineral_assay` (`research_facility`, 6 MW, 3h): `1x sparklight + 1x industrial_chemicals -> +12 Research Data`

**Job Rules (`startProductionJob` & `advancePoiIndustry`):**
- Inputs (and `usesDepositResource` draws) are verified and deducted atomically once at start (`inputsConsumedAtStart: true`, `outputCommitted: false`).
- Before completing, `advancePoiIndustry` verifies free capacity in `fac.outputBuffer`; if insufficient, progress clamps at `durationSimMs` and status switches cleanly to `stalled_output_full` with zero output loss.
- Completion sets `outputCommitted = true` and `status = 'completed'`, preventing duplicate output emission across subsequent ticks or save/load cycles.
- `activities.ts` (`outpost_process_ore`) enforces net storage capacity verification before starting/completing.

---

## 11. Simulation and Power Integration

- **Unified Clock (`calendar.ts`, `engine.ts`):** All production (`advanceSectorIndustry`) and commercial ticks (`tickSectorMarkets`) run exclusively inside `advanceSimulation` when `state.calendar.speed > 0 && !state.calendar.pausedByCriticalEvent` and inside `applyOfflineProgress` (`1x` speed, capped at `OFFLINE_CAP_REAL_MS = 24h` real time).
- **Speed Scaling:** Simulation progress scales linearly with `speed` (`0 | 1 | 2 | 4 | 8`) via `realMsToStarwardMs`.
- **Sector Watermarks (`lastSimulatedSimMs`):** `executeSectorJump` and `visitUnlockedSector` stamp `lastSimulatedSimMs = state.calendar.simTimeMs` on sector exit and apply bounded catch-up `Math.min(MAX_AWAY_CATCHUP, simTimeMs - prevWatermark)` once upon return, preventing double-ticking on immediate switches.
- **Location Power (`evaluateLocationPower`):** Computes active facility `demandMw` against station/outpost `supplyMw` and `reserveMwSec`.
  - At `powerRatio >= 1`: full speed (`1.0`).
  - Between `0.25` and `< 1.0`: proportional brownout slowdown (`dtSimMs * powerRatio`).
  - Below `0.25`: stalls facilities cleanly into `stalled_power` with `progressSimMs` frozen (`0` unpowered progress).

---

## 12. Research Report System

Implemented in `src/scripts/industry.ts` (`buildResearchReportId`, `computeResearchReportValue`, `ensureResearchReport`, `getResearchReportBuyerAtPoi`, `sellResearchReport`) and `src/scripts/engine.ts` (`sellResearchReportAction`):

- **Deterministic Identities:** Generated automatically when completing system charts (`report:system_chart:s<depth>:n<nodeId>`), surface surveys (`report:surface_survey:s<depth>:n<nodeId>:<poiId>`), probe recon (`report:probe_recon:...`), or deep anomalies (`report:deep_anomaly:...`).
- **Value Calculation:** `computeResearchReportValue` scales by report `kind`, node `riskTier`, sector `depth`, and local `depositRichness` (`60` CR minimum).
- **Single Global Sale:** Checking `report.soldToEntityId !== null` rejects repeat sales everywhere in the universe.
- **Physical Powered Buyers:** Requires docking at a powered `Research` or `Orbital` station (or station housing an enabled `research_facility`), or local approach at a surveyed `Research` planetary hub.
- **Reserve & Knowledge Invariants:** Deducts buyer `creditReserve` (rejecting if insufficient), awards Credits only (`+0 Data`), and never deletes Codex entries, `explored`, `charted`, or `NaturalDeposit` knowledge.

---

## 13. NPC Economic Foundations

Implemented in `src/scripts/economy.ts`, `src/scripts/procedural.ts`, and `src/scripts/engine.ts`:

- **Bounded Market Inventory & Liquidity:** `createMarketForPoi` sets finite `maxStockUnits`, `creditReserve`, and `maxCreditReserve`. `sellHubGood` validates buyer `creditReserve >= payout` before completing trades.
- **Zero Synthetic Market Floor:** Removed the legacy `Math.max(0.25, ...)` unbacked output floor in `tickSectorMarkets`. Idle commercial stations/hubs with `0` consumed inputs produce `0` output units and regenerate `0` creditReserve when turnover is `0`. *(Locations with an active extraction facility apply a bounded `0.20` extraction factor when powered.)*
- **Grounded Fleet Operations:** `resolveFleetCycle` initializes `cr = 0` for `trade`, `bounty`, and `explore` orders, drawing payouts strictly from candidate sector markets with positive `creditReserve` and returning `0 CR` if all market reserves are exhausted.
- **Physical Contracts Only:** `generateFactionContracts` emits `deliver_good` cargo-backed contracts (`data_buy`, `dm_buy`, and free `bounty_hunt` contracts removed).

---

## 14. Save Compatibility and Migration Behavior

Preserves **`SCHEMA_VERSION = 3`** (`src/scripts/state.ts`) and **`starward-frontier-db` `DB_VERSION = 1`** (`src/scripts/storage.ts`):

1. **Additive Optional Fields:** All new fields (`DepositDelta`, `FacilityDelta`, `locationPower`, `ownership`, `accessPolicy`, `ResearchReportRecord[]`, `SectorDelta.lastSimulatedSimMs`) are optional on Schema v3 types. Pre-Phase-C v3 saves pass `isValidPayloadShape` without error.
2. **Exact Balance & Cargo Preservation:** `credits`, `data`, `darkMatter`, `ship.cargo`, `shipReservedCargo`, `station.warehouse`, `hub.outpostStorage`, `fleet[].cargo`, `discoveries`, `calendar`, and `activities` hydrate 1:1.
3. **Helios Anchor Normalization:** Any legacy save marking Depth-1 Node-0 `poi-base-0` as `stationClaimed: true` is normalized to `claimed: false`, `faction: 'league'`, `ownership: league`, `storageRights: 'leased_storage'`, keeping player warehouse contents intact while moving any erroneously assigned station crew safely back to `ship`.
4. **Unclaimed Station Legacy Cargo Safety:** If an old v3 save left goods inside an unclaimed outer station warehouse (via the pre-Phase-C `logistics.ts` bug), `syncPoiOwnershipAndPolicies` sets `storageRights: 'withdraw_only'` so the player can withdraw existing cargo without silent loss while blocking new deposits.
5. **Save-Slot Isolation:** `saveSlot(state, now, targetSlotId)` deep-clones snapshots and isolates writes per slot (`slot-1`, `slot-2`, `slot-3`), preventing cross-slot leakage of `researchReports`, deposits, facilities, or balances.

---

## 15. Obsolete Mechanics Retired or Restricted

- **`refineMineralAtStation` (`src/scripts/engine.ts`):** Retired from minting Credits/Data/Dark Matter out of thin air; returns a `'warn'` toast directing players to physical Refinery `ferronium_smelting` and commercial markets. `renderPopupHtml` no longer renders `data-action="refine-mineral"` cards.
- **Passive Outpost Data & Credit Generators (`passiveDataPerMin`, `passiveCreditsPerSec` in `src/scripts/state.ts`):** Permanently return `0`; Codex and POI drawers no longer advertise `+Data/min`.
- **Unbacked Contracts (`data_buy`, `dm_buy`, `bounty_hunt`):** Removed from `generateFactionContracts` in `src/scripts/procedural.ts`; only physical `deliver_good` contracts remain.
- **Repeat Survey & Belt Farming (`exploreCelestialBody`, `resolveCardTactic`, `quickCollectSmallPoi`):** Second survey returns `'click'` with `0` cargo and `0` Data; belt card runs grant `0` unbacked `credits` and clamp `goodQty` against finite `consumeDepositUnits`.
- **Zero-Reserve Fleet Credit Printing (`resolveFleetCycle`):** Returns `0 CR` when all sector markets lack `creditReserve`.

---

## 16. Player-Facing Changes

Minimal contextual extensions integrated into existing HUD/drawer/popup surfaces (`src/ui/panels.ts`, `src/ui/popups.ts`, `src/ui/shell.ts`):

- **Context Drawer (`panels.ts`):** Displays scanned deposit counts/remaining tonnage on planets, moons, belts, and deposits; shows ownership/storage rights (`League Leased Starter` vs `Player Owned` vs `Withdraw Only`) and active facility/power summaries on stations and hubs.
- **Commodity Detail Drawer (`panels.ts`):** Updated `ferronium` / mineral descriptions to reflect physical refinery processing rather than deprecated instant refining.
- **Cargo Transfers (`panels.ts`, `logistics.ts`):** Surfaces `facility_in` (`Inputs`) and `facility_out` (`Withdraw Only`) containers cleanly alongside Ship, Station, Outpost, and Fleet holds with permission badges and withdrawal-vs-deposit enforcement.
- **Station & Outpost Overlays (`popups.ts`, `shell.ts`):** Replaced retired refinery cash-out list in Station `Facilities & Vault` with interactive Facility & Production Job cards (`start-facility-job`, `toggle-facility` with live inputs/outputs, progress %, MW power status, and blocking reason) plus the physical **Research Archive Buyer** (`sell-research-report`).
- **Codex (`popups.ts`):** Displays **Unique Research Reports (`unsold / total`)**, rarity/value metadata, and sold buyer stamps instead of obsolete passive outpost data rates.
- **Market Sell Feedback (`engine.ts`):** Clearly notifies players when goods exist in station/outpost storage (`"move it to Ship Cargo Hold before selling"`) instead of failing silently.

---

## 17. Files Changed

| File | Role |
|---|---|
| `src/scripts/types.ts` | Added `EconomicClass`, `NonCargoResourceId`, `FacilityType`, `FacilityDelta` (`facilityType`), `NaturalDeposit`, `ProductionRecipe`, `ProductionJob`, `LocationPowerState`, `LocationOwnership`, `LocationAccessPolicy`, `ResearchReportRecord`, `StarSector.lastSimulatedSimMs`, and `CompactSavePayload` additive fields. |
| `src/scripts/goods.ts` | Expanded `GOODS_CATALOG` to 16 physical goods + 3 `NON_CARGO_RESOURCES_CATALOG`; added `assertValidPhysicalGood`, `isNonCargoResourceId`, and `sanitizePhysicalGoodsMap(raw, allowFractional)`. |
| `src/scripts/industry.ts` | Core Phase C module: `FACILITY_TYPE_CATALOG` (12 types), `PRODUCTION_RECIPES` (14 recipes), deterministic `generatePoiDeposits`, `consumeDepositUnits`, `evaluateLocationPower`, `startProductionJob`, `advanceSectorIndustry`, custom `facilityType` delta reconstruction, and `ResearchReport` generation & sale logic. |
| `src/scripts/logistics.ts` | Unified 7-container model (`ship`, `station`, `outpost`, `facility_in`, `facility_out`, `fleet`, plus separate `market.stock`), atomic capacity/reservation/input validation, and `withdraw_only` / `leased_storage` rights. |
| `src/scripts/economy.ts` | Removed zero-input `0.25` production floor; tied market replenishment/liquidity recovery to powered real turnover and finite `creditReserve`; aligned goods supply metadata. |
| `src/scripts/procedural.ts` | Integrated deterministic deposit/facility generation and restricted contracts to `deliver_good`. |
| `src/scripts/activities.ts` | Preserved `TimedActivity` compatibility with net capacity checks on `outpost_process_ore`. |
| `src/scripts/state.ts` | Schema v3 additive dehydration/hydration (`depositDeltas`, `facilityDeltas`, `researchReports`, `lastSimulatedSimMs`), Helios Anchor normalization, unclaimed warehouse grace, fractional `marketStock` retention, and retired passive income helpers. |
| `src/scripts/engine.ts` | Wired `startFacilityProductionJobAction`, `toggleFacilityAction`, `sellResearchReportAction`; grounded `resolveFleetCycle`, belt mining, and sector re-entry `lastSimulatedSimMs` catch-up; retired `refineMineralAtStation`; added storage sell warning in `sellHubGood`. |
| `src/ui/panels.ts` | Added deposit, facility/power, and Archive Buyer UI sections; updated cargo transfer badges (`facility_in`, `facility_out`, `leased_storage`, `withdraw_only`) and drawer copy. |
| `src/ui/popups.ts` | Integrated Facility cards and Research Archive Buyer into Station/Hub popups; updated Codex discoveries view; removed retired mineral-refining cash-out cards. |
| `src/ui/shell.ts` | Wired `start-facility-job`, `toggle-facility`, and `sell-research-report` actions cleanly into `StarwardShell`. |
| `tests/phaseC.test.ts` | Comprehensive Phase C verification suite (9 integration tests covering §7.1–§7.7, §5.4 1–15, §6). |
| `tests/coreCorrections.test.ts`, `tests/flightAndDocking.test.ts` | Updated legacy assertions where retired `refineMineralAtStation` now returns `'warn'` (`0 CR`, `0` ore consumed). |
| `Docs/Phase_C.md`, `Docs/latest_answer.md` | Authoritative Phase C report & active AI handover summary. |

---

## 18. Tests Added and Their Actual Results

Executed via `npm test` (`tsx --test tests/*.test.ts`): **`tests/phaseC.test.ts` — 9 / 9 subtests passed (0 failed)** covering:

1. **`Phase C §7.1`**: Exactly 16 physical goods (`GOODS_LIST.length === 16`), weights/base values/classifications, strict rejection of `credits`/`data`/`darkMatter`/unknown IDs in `assertValidPhysicalGood`, `sanitizePhysicalGoodsMap`, and `transferCargoBetweenLocationsAction`.
2. **`Phase C §7.2`**: Deterministic identical deposit generation for identical seeds, survey reveal without `initialQuantity` inflation, repeat survey zero-reward lock, permanent clamped `0` depletion across `dehydrateState` / `hydrateState`.
3. **`Phase C §7.2b`**: Depleted asteroid belts grant `0` Credits and `0` ore from `startCardRun` / `resolveCardTactic`.
4. **`Phase C §7.3`**: Exact input/output quantities across all 8 §4.5 recipes, wrong-recipe/missing-input/full-output-buffer start blocks, atomic once-only input deduction, paused sim (`speed = 0`), facility disable toggle, `0 MW` `stalled_power`, `4x` speed scaling, mid-job & post-completion reload idempotency (custom facility reconstructed via `facilityType` delta), single-commit output into `outputBuffer`, and net weight safety on `outpost_process_ore`.
5. **`Phase C §7.4`**: Container key round-trips (`ship`, `facility_in`, `facility_out`), strict exclusion of `market.stock` from `listAllLocationInventories`, reservation lock blocking transfers and market sales, explicit warning blocking warehouse sales as ship cargo, `storageRights: 'none'` at unclaimed stations, remote outpost rejection, withdraw-only `facility_out`, input-validated `facility_in`, co-located buffer transfer, and separate co-located `fleet` cargo transfers.
6. **`Phase C §7.5`**: Unique deterministic `surface_survey` report creation, non-Research buyer rejection, insufficient-liquidity rejection, Reserve deduction + Credit grant (`+0 Data`), Codex/survey preservation, and global anti-double-sale lock across stations.
7. **`Phase C §7.6`**: Retired `passiveDataPerMin` (`0`), `passiveCreditsPerSec` (`0`), `refineMineralAtStation` (`'warn'`), `deliver_good`-only contracts, `0` unbacked output in starved `tickSectorMarkets`, and `0` Credit/cargo printing in `resolveFleetCycle` when sector `creditReserve` is `0`.
8. **`Phase C §5.4 (1-15)`**: Full Schema v3 legacy payload migration preserving `credits`, `data`, `darkMatter`, `cargo`, `stationWarehouse`, `outpostStorage`, `fleet[].cargo`, `discoveries`; Helios Anchor claim corruption reverted to `league` + `leased_storage`; unclaimed station cargo preserved as `withdraw_only`; deposit depletion persistence; mid-job/done facility idempotency; `24h` (`OFFLINE_CAP_REAL_MS`) bounded offline catch-up; non-double-ticking sector jumps/re-entries via `lastSimulatedSimMs`; and IndexedDB save-slot isolation across `slot-1` / `slot-2`.
9. **`Phase C §6`**: UI verification of context drawers (`League Leased Starter`, `Fac`), Station popup (`Industrial Facilities & Buffers`, `Research Archive Buyer`, absence of `refine-mineral`), and Codex (`Unique Research Reports`, absence of `Passive Data`).

---

## 19. Existing Regression Test Results

All pre-existing regression suites executed cleanly alongside `tests/phaseC.test.ts` on the final codebase state:

- **`npm test` (`tsx --test tests/*.test.ts`)**: **89 / 89 subtests passed, 0 failed, 0 skipped** across all 11 test files:
  - `tests/androidPackaging.test.ts`
  - `tests/coreCorrections.test.ts`
  - `tests/crewScoping.test.ts`
  - `tests/flightAndDocking.test.ts`
  - `tests/navigationAndExploration.test.ts`
  - `tests/phaseC.test.ts`
  - `tests/postPlaytestStabilization.test.ts`
  - `tests/prototypeSystems.test.ts`
  - `tests/storage.test.ts`
  - `tests/tradeEconomy.test.ts`
  - `tests/uiNavigation.test.ts`
- **`npm run lint` (`tsc --noEmit`)**: **Passed (0 errors)**.
- **`npm run build` (`vite build`)**: **Passed (clean production bundle)**.
- **Android Packaging Identity Check:** `capacitor.config.ts`, `android/app/build.gradle` (`com.ashiuo.starward`), `AndroidManifest.xml` (`sensorLandscape`), and `.github/workflows/android-apk.yml` remain completely intact and unmodified. *(Live Capacitor sync, Gradle/Android SDK compilation, and GitHub Actions APK artifact verification were not executed inside this container environment because no Java/Android SDK, `.git` repository, or GitHub credentials exist here.)*

---

## 20. Known Limitations and Deferred Phase D/E/F Dependencies

1. **Deferred to Phase D (Production & Extraction Expansion):**
   - Deep planetary extraction gameplay, surface mining rig construction loops, multi-tier extractor maintenance upkeep (`ship_components` / wear), and automated haulers from `facility_out` buffers remain Phase D.
2. **Deferred to Phase E (Markets & Commerce):**
   - Multi-system NPC trade convoys, faction economic AI, reputation tariff tiers (`-40`..`+25` sliding fees), dynamic inter-station market supply chains, and structured transaction ledgers remain Phase E.
3. **Deferred to Phase F (Player Industry):**
   - Player construction/deconstruction of new facilities at colonies and frontier stations, custom shipyard assembly, station acquisition progression, and autonomous fleet trading corridors remain Phase F.
4. **Runtime & VCS Environment Boundaries:**
   - UI interactions are verified via Node (`tsx --test`) mock DOM + HTML assertions rather than live mobile WebView screenshots.
   - The execution workspace has no `.git` metadata, GitHub credentials, Java, or Android SDK, so committing/pushing `fix(economy): complete phase C economic integrity` to `ashiuo/Starward` `main` and running GitHub Actions CI APK packaging require execution from an environment with Git/GitHub access.
   - Note on `Guild Broker` (`broker`) trade pricing: `getUnitPriceAtStock` enforces an airtight anti-flip ceiling (`sell <= buyBack * 0.9`) against the actor's own discounted buy price so same-market flipping is never profitable even with stacked brokers; consequently, `broker` improves buy quotes strictly within crew scope while fleet/player sell payouts remain capped below their discounted buy price.

---

## 21. Phase C Correction & Completion Pass

A follow-up audit and hardening pass closed the remaining synthetic economy leaks identified after the initial Phase C implementation:

### 21.1 Confirmed Corrections Applied
1. **Removed Synthetic Market Production & Reserve Printing (`src/scripts/economy.ts`):**
   - Eliminated the generic `0.36 * healthRatio * boost * cycleProgress` stock replenishment formula and the `hasExtractionFacility ? 0.2 : 0` fallback from `tickSectorMarkets()`.
   - Eliminated artificial `creditReserve` regeneration (`regen = ... * 0.08`) from `tickSectorMarkets()`.
   - Retained powered NPC consumption (`market.consumes`), draining real available `market.stock[req]` cleanly down to `0` (never negative) only when `locationPower.operational` is true.
   - Added optional `crewScope?: CrewMember[]` parameter to `getDynamicMarketPrice`, `getUnitPriceAtStock`, and `quoteTrade` so autonomous fleet sales never leak shipboard bystander traits.
2. **Removed Passive Fleet Research Data & Grounded All Fleet Orders (`src/scripts/engine.ts`):**
   - **`'explore'`:** Always awards `0` passive Research Data and `0` passive Credits. Performs one-time non-repeatable system detection (`hidden.revealed = true`) with `+1` Guild Rep and XP only when discovering a new system; repeat cycles on fully revealed sectors award `0` Data, `0` CR, `0` Rep, and `0` XP.
   - **`'trade'`:** Requires real unreserved physical cargo in `vessel.cargo`. Routes to an accessible (non-embargoed `rep > -40`), liquid (`creditReserve > 0`) market with stock room (`maxStockUnits`), quotes with `quoteTrade(..., cmdScope)`, moves exact units from `vessel.cargo` into `market.stock`, deducts exact `order.total` from `market.creditReserve`, credits `state.credits`, and leaves cargo untouched with `0 CR` when the hold is empty, buyers are broke, markets are full, or embargoed.
   - **`'bounty'`:** Stops draining arbitrary station reserves every cycle. Pays `0 CR` (zero reserve drain, zero rep/goods/hull decay) unless an explicitly active funded `bounty_hunt` contract exists, in which case it settles at most once from a positive station reserve capped at `min(contract.creditReward, reserve)`.
3. **Closed Repeat Chart/Survey Research Data Farming (`src/scripts/engine.ts`, `src/scripts/initialPrices.ts`):**
   - `completeSectorMission()` grants Research Data only when `isFirstChart` (`!node.charted`) is true; repeat charting returns `+0 Data`.
   - `completeSystemMission()` grants Research Data only on first valid survey (`!poi.probeSurveyed` for probes, `poi.lastHarvestedAt === 0` for crew surface surveys); repeat surveys return `+0 Data`.
   - Zeroed retired dead constant `INITIAL_PRICES.outpost.passiveDataPerMin` (`3.5` -> `0`).
4. **Physical Fleet Cargo Telemetry UI (`src/ui/popups.ts`):**
   - Surfaced vessel `Hold used/max u` on Fleet Hangar cards and full physical cargo breakdown in the Escort Telemetry drawer while keeping `Stage 5 Locked` commissioning/order controls honestly disabled.

### 21.2 Final Verification Results (Correction Pass)
- **`npm test` (`tsx --test tests/*.test.ts`):** **90 / 90 passed, 0 failed** (including 10 tests in `tests/phaseC.test.ts` and updated grounded assertions in `tests/crewScoping.test.ts` and `tests/navigationAndExploration.test.ts`).
- **`npm run lint` (`tsc --noEmit`) & `lint_applet`:** **Passed (0 errors).**
- **`npm run build` (`vite build`) & `compile_applet`:** **Passed (clean production build).**
- **Save Schema:** `SCHEMA_VERSION = 3` and `DB_VERSION = 1` unchanged; existing saves remain fully compatible.
- **Docs Preservation:** `/Docs/latest_prompt.md` and all 19 files in `/Docs/OLD/` left untouched.
- **Explicit Phase C Status:** **Codebase Phase C implementation & verification complete (`90/90` tests, `tsc`, `vite build`).** External Git commit/push (`fix(economy): complete phase C economic integrity`) and live GitHub Actions Android APK workflow execution are blocked inside this container solely by missing `.git` metadata, GitHub credentials, Java, and Android SDK.

