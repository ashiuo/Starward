# Starward — Phase B: Economic Data Model & Architecture Specification

**Status:** Design Only (no runtime code or schema version changes in Phase B)  
**Source Documents:** `Docs/latest-prompt.md` (Phase B Spec), `Docs/phase-a-economy-audit.md` (Phase A Audit)  
**Target Stack:** Vanilla TypeScript + Vite + DOM/SVG (`src/scripts/*`)

---

## 1. Architectural Guardrails & Continuity

This architecture preserves Starward's existing Vanilla TypeScript, Vite, DOM/SVG, and deterministic delta-save foundations while replacing non-physical loops with persistent, source-backed economics:

1. **Same engine, no second economy:** All new data structures extend `src/scripts/types.ts`, `src/scripts/goods.ts`, `src/scripts/logistics.ts`, `src/scripts/economy.ts`, `src/scripts/procedural.ts`, `src/scripts/activities.ts`, and `src/scripts/state.ts`. Existing `quoteTrade` pricing ladders, cargo reservation semantics, and `CalendarAndSimState` remain core pillars.
2. **No orbital mechanics:** Planets, moons, stations, and asteroid belts stay at fixed `(x, y)` system coordinates (`SystemPoi.orbitRadius`, `angleDeg`, `x`, `y`).
3. **Identifier preservation:** Every existing `GoodId`, `FactionId`, `StationSpecialty`, `HubArchetype`, and `FacilityCapability` identifier remains valid so existing schema v3 saves load cleanly.
4. **Strict boundary:** No type, function, or schema edits are executed in Phase B; interfaces below are implementation-ready architectural blueprints for Phases C–F.

```
[Deterministic Geology] ──(Survey)──► [Discovered NaturalDeposit]
                                               │
                                    (Extraction Facility + Energy + Upkeep)
                                               ▼
[Facility Input Buffer] ──(ProductionRecipe + Job on Starward SimTime)──► [Facility Output Buffer]
                                                                                 │
                 ┌───────────────────────────────────────────────────────────────┘
                 ▼ (Hauling / Logistics Transfer — never auto-teleported to global pool)
     [Outpost / Station Warehouse] ◄──(Flagship Cargo / Fleet)──► [Local Commercial Market]
```

---

## 2. Goods Catalogue & Taxonomy

### 2.1 Classification Taxonomy

Replace the coarse `GoodCategory = 'good' | 'mineral'` split with a 6-class taxonomy (`EconomicClass`) while retaining `legacyCategory: 'good' | 'mineral'` for UI/save backwards compatibility:

1. `raw_resource`: Primary planetary, lunar, atmospheric, aqueous, agricultural, or asteroid extractions (`raw_resource` items can only enter the world from deposits, belts, or farms).
2. `intermediate_material`: Refined metals, industrial chemicals, precision alloys, and opto-electronic substrates manufactured from raw inputs.
3. `finished_good`: Complex manufactured end-products ready for colony demand or specialized distribution.
4. `consumable`: Goods consumed directly by crews, stations, or colonies for survival, morale, health, or life support.
5. `component_equipment`: Modular industrial/ship hardware installed in shipyards, stations, outposts, and facility maintenance.
6. `special_non_cargo`: Account-level balances (`credits`, `data`, `darkMatter`) — **never** physical cargo, weight `0`, excluded from `MarketState.stock` and `LocationInventoryView`.

Goods may also carry optional `roleTags` (e.g., `'life_support'`, `'medical'`, `'structural'`, `'exotic'`, `'reagent'`) when a raw resource also serves a life-support role (e.g., `water`).

### 2.2 Complete Proposed Goods Catalogue (16 Physical + 3 Non-Cargo)

#### A. Existing 11 Physical Goods (Preserved IDs)

| Stable ID | Classification | Physical Cargo | Weight | Purpose | Primary Production Source / Recipe |
| --- | --- | --- | --- | --- | --- |
| `stardust_ore` | `raw_resource` | Yes | `1` | Bulk silicate-iron ore & aggregate feedstock | Planet/moon crustal **Mine** or **Asteroid Belt** extraction |
| `water` | `raw_resource` *(tag: `life_support`)* | Yes | `1` | Crew hydration, hydroponics, chemical solvent, outpost founding | **Water Extractor** on cryo/oceanic/subsurface-ice bodies |
| `sparklight` | `raw_resource` *(tag: `exotic`)* | Yes | `1` | Photonic mineral crystals for optics, sensors, research | Deep-vein **Mine** or **Asteroid Belt** photonic seams |
| `rarium` | `raw_resource` | Yes | `2` | Dense rare-earth metal for high-density alloys & Mk.3–4 stations | High-difficulty crustal **Mine** or deep belt extraction |
| `aetherium` | `raw_resource` *(tag: `exotic`)* | Yes | `2` | Phase-resonant lattice for high-tier tech & research | Deep-sector exotic **Mine** or anomaly-adjacent belt seams |
| `voidium` | `raw_resource` *(tag: `exotic`)* | Yes | `3` | Singularity isotope; refines into Dark Matter & high-value research | High-risk Rift **Mine** / deep belt extraction (late-game) |
| `ferronium` | `intermediate_material` *(tag: `structural`)* | Yes | `2` | Primary refined structural hull/station alloy (`outpost_process_ore` continuity) | **Refinery** (or Outpost Fab): `2x stardust_ore -> 1x ferronium` |
| `plants` | `raw_resource` *(tag: `bio`, `life_support`)* | Yes | `1` | Engineered oxygenating flora & biomass crop | **Farm** (Hydroponic Bio-Dome): `water + volatile_gas -> plants` |
| `rations` | `consumable` *(tag: `life_support`)* | Yes | `1` | Shelf-stable crew & colony nutrition; outpost founding | **Farm / Bio-Processor**: `plants + water -> rations` |
| `vitamins` | `consumable` *(tag: `medical`)* | Yes | `1` | Radiation & zero-G metabolic stabilizers for crew/miners | **Pharmaceutical Facility** (or Farm bio-line): `plants + water -> vitamins` |
| `medicines` | `finished_good` *(tag: `medical`, `consumable`)* | Yes | `1` | Trauma packs & cryo-stabilizing pharmaceuticals | **Pharmaceutical Facility**: `plants + industrial_chemicals + water -> medicines` |

**Why existing ambiguous goods fit here:**
- **`ferronium`**: Currently classified as `'mineral'` in `goods.ts` even though `activities.ts:190` (`outpost_process_ore`) already smelts `2x stardust_ore -> 1x ferronium`. Reclassifying it as `intermediate_material` eliminates the contradiction where a processed alloy was treated identically to raw ore. Rare shattered-core native alloy pockets may still exist only in special salvage/anomalies, while primary ongoing supply comes from refining `stardust_ore`.
- **`rarium`, `aetherium`, `voidium`, `sparklight`**: Kept as `raw_resource` minerals with ascending `difficulty` (Tiers 2–4) and depth/biome rarity so mines and belts remain meaningful beyond Sector 1 without inventing redundant `*_ore` duplicates that would fragment existing v3 cargo and market inventories.
- **`plants`, `vitamins`, `medicines`**: Form a clean biological progression: `water + volatile_gas -> plants` (primary bio-resource) -> `rations` / `vitamins` (consumables) -> `medicines` (finished pharmaceutical good requiring `industrial_chemicals`). Note: `refineData` on `plants`/`vitamins` in `goods.ts` is unused by `refineMineralAtStation` and can be superseded by Research Facility recipes.

#### B. Minimal New Physical Goods Required for First Production Chains (5 Additions)

| Stable ID | Classification | Physical Cargo | Weight | Purpose | Primary Production Source / Recipe |
| --- | --- | --- | --- | --- | --- |
| `volatile_gas` | `raw_resource` | Yes | `1` | Nitrogen, methane, and reactive atmospheric gases | **Atmospheric Harvester** on gas giants, cryo, or habitable worlds |
| `industrial_chemicals` | `intermediate_material` | Yes | `1` | Solvents, polymers, acids, and pharmaceutical precursors | **Chemical Plant**: `water + volatile_gas -> industrial_chemicals` |
| `precision_alloys` | `intermediate_material` *(tag: `structural`)* | Yes | `2` | High-stress composite bulkheads & turbine metals | **Alloy Foundry**: `ferronium + rarium -> precision_alloys` |
| `photonic_circuits` | `intermediate_material` | Yes | `1` | Opto-electronic boards for sensors, drives, and automation | **Electronics Factory**: `sparklight + ferronium + industrial_chemicals -> photonic_circuits` |
| `ship_components` | `component_equipment` | Yes | `2` | Modular drive actuators, hull assemblies, facility spare parts | **Component Manufacturer**: `precision_alloys + photonic_circuits -> ship_components` |

#### C. Special Non-Cargo Resources (Kept Separate)

| Stable ID | Classification | Physical Cargo | Weight | Authoritative Storage | Source Rules |
| --- | --- | --- | --- | --- | --- |
| `credits` | `special_non_cargo` | **No** | `0` | `GameState.credits` | Commercial sales, physical delivery contracts, regulated industrial value exchange |
| `data` | `special_non_cargo` | **No** | `0` | `GameState.data` | Surveys, exploration telemetry, **Research Facility** analysis jobs (consuming physical samples/energy) |
| `darkMatter` | `special_non_cargo` | **No** | `0` | `GameState.darkMatter` | Anomalies, Sector Jumps, **Research/Refinery** `voidium` containment processing |

---

## 3. Natural Resource Deposits

### 3.1 Five-Stage Resource Lifecycle (Strict Separation)

1. **Geological Potential:** A planet, moon, or asteroid belt has deterministic mineral/volatile biases derived from `PlanetSubtype` / `NodeBiome` + `sector.depth`. Potential alone cannot be traded or refined.
2. **Deposit Discovery (`surveyState`):** Deposits start `'unscanned'` (for uninhabited worlds/moons) or `'sensor_detected'` (basic mass signatures). An active planetary/sensor survey (`exploreCelestialBody` or deep-scanner probe pass) transitions deposits to `'surveyed'`, revealing exact `resourceId`, `quality`, `remainingQuantity`, and `difficulty`. Surveying reveals existing geological/installation facts only—it never creates settlements, markets, or endless cargo drops.
3. **Extraction Facility Operating:** Only an active extraction `FacilityInstance` (`mine`, `water_extractor`, `atmospheric_harvester`) bound to `depositId` extracts material, consuming **Energy (MW)** and operational upkeep (when configured).
4. **Physical Material Produced:** Completing an extraction `ProductionJob` decrements `deposit.remainingQuantity` by the extracted raw mass and emits output units.
5. **Material Entering Inventory:** Produced units enter the facility's `outputBuffer` (bounded by storage capacity) and must then be hauled via logistics/ship/station pipelines to become sellable market stock or factory inputs.

**A `NaturalDeposit` is never cargo (`state.cargo`) and never market stock (`market.stock`).**

### 3.2 Interface Sketch

```ts
export type DepositSurveyState = 'unscanned' | 'sensor_detected' | 'surveyed' | 'depleted';

export interface NaturalDeposit {
  id: string; // Deterministic: `${nodeId}:${poiId}:dep:${slotIndex}`
  poiId: string;
  resourceId: GoodId; // Raw resource ID (e.g. 'stardust_ore', 'water', 'volatile_gas', 'sparklight', 'rarium', 'aetherium', 'voidium')
  initialQuantity: number;
  remainingQuantity: number;
  quality: number; // 0.50 .. 1.60 multiplier on yield/energy efficiency
  difficulty: number; // 1 .. 4 (gates minimum extractor tier / capability)
  baseRatePerCycle: number; // Nominal units extracted per standard cycle at quality 1.0
  surveyState: DepositSurveyState;
  depleted: boolean;
  suitableFacilityTypes: FacilityType[]; // e.g., ['mine'], ['water_extractor'], ['atmospheric_harvester']
  requiredCapabilities: FacilityCapability[];
}
```

### 3.3 Deterministic Procedural Distribution

- Seed formula per celestial POI: `hashSeed("${sectorSeed}:${depth}:${nodeId}:${poiId}:deposits")`.
- Re-entering a sector or revisiting a system re-runs the deterministic generator and overlays saved `DepositDelta` mutations (`remainingQuantity`, `surveyState`, `depleted`). Deposits never regenerate on revisit.
- **Scarcity by body subtype (not every planet has everything):**
  - `Basalt Frontier World`: `stardust_ore` (high), `rarium` (moderate), `sparklight` (low-moderate); **no** surface `water` or dense biomass atmosphere.
  - `Oceanic Sphere`: `water` (abundant), `volatile_gas` (moderate), trace `stardust_ore`; **no** `rarium`/`voidium`.
  - `Verdant Exoplanet`: `water` (moderate), `volatile_gas` (breathable atmosphere), `stardust_ore` (low-moderate), eligible for `farm`.
  - `Cryo-World Colony`: `water` (subsurface ice, abundant), `sparklight` / `aetherium` (biome-weighted), `volatile_gas`.
  - `Gas Giant`: `volatile_gas` (abundant), rare `aetherium` / `voidium` upper-cloud pockets (high difficulty); **no** crustal ore mines (`mine`).
  - `Moon`: 0–2 compact pockets (`stardust_ore`, `water` ice, or `sparklight` based on parent/biome).
  - `Asteroids` (`poi-ast-*`): Persistent belt `NaturalDeposit` nodes (`stardust_ore`, `sparklight`, deeper `rarium`/`aetherium`/`voidium`) shared across manual Card Mining Runs and automated belt rigs so belts eventually thin or require deeper systems.

---

## 4. Facilities & Infrastructure

### 4.1 Station Specialization vs. Real Facilities

Currently, `StationSpecialty` (`'Mining' | 'Refinery' | 'Orbital' | 'Research'`) and `HubArchetype` (`'Agrarian' | 'Industrial' | 'Medical' | 'Frontier' | 'Research'`) immediately imply supply chains in `tickSectorMarkets` regardless of installed equipment.

Under Phase B's model:
- **`StationSpecialty` / `HubArchetype` are descriptive classifications only.** Calling a station `'Industrial'` or `'Refinery'` no longer manufactures goods by itself.
- **All production requires explicit `FacilityInstance` records** mounted at that station, planet, outpost, or asteroid installation.

### 4.2 Facility Model & Supported Archetypes

```ts
export type FacilityType =
  | 'mine'
  | 'water_extractor'
  | 'atmospheric_harvester'
  | 'farm'
  | 'refinery'
  | 'alloy_foundry'
  | 'chemical_plant'
  | 'electronics_factory'
  | 'pharmaceutical_facility'
  | 'component_manufacturer'
  | 'shipyard'
  | 'research_facility'
  | 'storage_facility';

export type FacilityOperationalState =
  | 'idle'
  | 'running'
  | 'paused_no_input'
  | 'paused_no_power'
  | 'paused_output_full'
  | 'paused_deposit_depleted'
  | 'disabled_by_owner'
  | 'constructing'
  | 'upgrading';

export interface FacilityConstructionState {
  kind: 'build' | 'upgrade';
  targetLevel: number;
  startedSimMs: number;
  durationSimMs: number;
  progressSimMs: number;
  materialsConsumed: boolean;
}

export interface FacilityInstance {
  id: string; // Deterministic for procedural NPC facilities; UUID/seq for player-built
  facilityType: FacilityType;
  label: string;
  locationPoiId: string;
  level: number; // 1..4; scales batch throughput or capacity
  operationalState: FacilityOperationalState;
  enabled: boolean;

  // Capability & power
  providedCapabilities: FacilityCapability[];
  requiredCapabilities?: FacilityCapability[];
  energyDemandMw: number; // Power draw when active (0 for storage_facility)
  energyAllocatedMw?: number; // Populated by location power pass

  // Optional domain bindings (do not force every facility to populate every field)
  owner: EconomicEntityRef;
  operator: EconomicEntityRef;
  targetDepositId?: string; // Only for mine / water_extractor / atmospheric_harvester
  activeRecipeId?: string | null; // Optional continuous/queued production recipe
  assignedCrewId?: string | null;

  // Dedicated facility buffers (distinct from warehouse & market; see Section 7)
  inputBuffer?: Partial<Record<GoodId, number>>;
  outputBuffer?: Partial<Record<GoodId, number>>;
  inputCapacityUnits?: number;
  outputCapacityUnits?: number;
  storageBonusUnits?: number; // Used by storage_facility

  construction?: FacilityConstructionState | null;
  activeJob?: ProductionJob | null;
}
```

**Field sparsity rule:** A `storage_facility` uses only `id`, `facilityType`, `level`, `operationalState`, `owner`, `operator`, `storageBonusUnits`, and `construction`; it never allocates `targetDepositId`, `activeRecipeId`, or `activeJob`.

---

## 5. Production Recipes & Persistent Jobs

### 5.1 Data-Driven Recipe Schema

```ts
export interface RecipeGoodStack {
  goodId: GoodId;
  qty: number;
}

export interface RecipeByProduct {
  goodId: GoodId;
  qty: number;
  chance: number; // 0..1 deterministic/seeded probability or fixed fractional yield
}

export interface ProductionRecipe {
  id: string;
  name: string;
  requiredFacilityType: FacilityType;
  requiredCapabilities: FacilityCapability[];
  inputs: RecipeGoodStack[]; // Empty ONLY when requiresDeposit === true
  outputs: RecipeGoodStack[];
  byProducts?: RecipeByProduct[];
  requiresDeposit?: boolean;
  depositResourceId?: GoodId;
  depositDrawUnits?: number; // Quantity subtracted from NaturalDeposit.remainingQuantity
  energyMw: number;
  durationSimMs: number; // Authoritative Starward Calendar ms
  maxBatchMultiplier: number; // Scaled by facility.level
  creditUpkeepCost?: number;
  dataOutput?: number; // Only for research_facility recipes
}
```

### 5.2 Persistent Production Job Schema

```ts
export type ProductionJobStatus =
  | 'queued'
  | 'running'
  | 'stalled_input'
  | 'stalled_power'
  | 'stalled_output_full'
  | 'stalled_deposit'
  | 'paused'
  | 'completed';

export interface ProductionJob {
  id: string;
  facilityId: string;
  recipeId: string;
  status: ProductionJobStatus;
  batchMultiplier: number;

  // Idempotency guarantees across save/reload
  inputsConsumedAtStart: boolean;
  depositDrawnAtStart: number;
  outputCommitted: boolean;

  startedSimMs: number | null;
  lastUpdatedSimMs: number;
  progressSimMs: number;
  durationSimMs: number;
  repeatContinuously: boolean; // True for automated industrial lines; false for one-off queued orders
}
```

### 5.3 Edge-Case & Idempotency Rules

| Condition | Exact Simulation Behavior | Data Invariant Protected |
| --- | --- | --- |
| **Missing inputs** | Job stays/enters `stalled_input` *before* deducting any stock. Never consumes partial inputs and never produces without full inputs (`healthRatio` floor `0.25` removed). | No goods created without inputs; no partial input loss. |
| **Insufficient energy** | Location power solver computes `powerRatio = suppliedMw / demandedMw`. Below `minPowerThreshold` (e.g. `0.25`), job enters `stalled_power` (`progressSimMs` frozen). Between `0.25..1.0`, `progressSimMs += deltaSimMs * powerRatio`. | Energy shortage visibly slows or halts output; zero free work at `0 MW`. |
| **Full output storage** | Before committing outputs (`progressSimMs >= durationSimMs`), verify target `outputBuffer` free capacity `>= sum(output.qty * weight)`. If insufficient, freeze at `progressSimMs = durationSimMs` and set `stalled_output_full`. | Zero silent truncation/discarding of manufactured goods (fixes current `outpost_process_ore` drop). |
| **Disabled facilities** | `facility.enabled === false` forces `operationalState = 'disabled_by_owner'`, draws `0 MW`, and freezes `progressSimMs` cleanly. | Stopped facilities keep progress intact without upkeep drain. |
| **Depleted deposits** | If `deposit.remainingQuantity <= 0` (or `< depositDrawUnits`), `deposit.depleted = true`, `deposit.surveyState = 'depleted'`, and extractor enters `stalled_deposit`. | Finite planetary reserves cannot be extracted indefinitely. |
| **Interrupted production** | Cancelling a queued job returns nothing if `inputsConsumedAtStart === false`. Cancelling mid-run forfeits already-consumed inputs (or optionally salvages a configured percentage) and sets `activeJob = null`. | No input duplication via start-cancel loops. |
| **Save & reload mid-cycle** | Save persists `inputsConsumedAtStart`, `depositDrawnAtStart`, `progressSimMs`, `lastUpdatedSimMs`, and `outputCommitted`. On reload, only `simTimeMs - lastUpdatedSimMs` is simulated forward. Once `outputCommitted = true`, completion is skipped/cleared. | **Inputs are never consumed twice; outputs are never emitted twice.** |

---

## 6. Economic Locations, Ownership & Access Policy

### 6.1 Ownership, Operator, Claim/Lease & Access Separation

Replace the overloaded `poi.station.claimed: boolean` flag (which previously toggled Helios Anchor ownership, 60% trade-fee discounts, warehouse access, and production boosts all at once) with distinct orthogonal concepts:

```ts
export type EconomicEntityRef =
  | { kind: 'faction'; factionId: FactionId }
  | { kind: 'corporation'; corpId: string; name: string; alignedFaction?: FactionId }
  | { kind: 'independent'; label: string }
  | { kind: 'player' };

export type PlayerRelationRight =
  | 'none'
  | 'leased_storage'    // Can rent/use warehouse bay; does NOT own station/market
  | 'facility_lease'    // Can operate specific leased/built planetary or station facilities
  | 'owned';            // Full player ownership (e.g., player-settled outposts / acquired frontier stations)

export interface LocationAccessPolicy {
  dockingAllowed: boolean;
  marketBuyAllowed: boolean;
  marketSellAllowed: boolean;
  minReputationForDocking: number; // e.g., -40 for faction stations
  minReputationForTrade: number;   // e.g., -20
  tariffRate: number;              // Base commercial tariff before rep/ownership adjustments
  storageRights: PlayerRelationRight;
  storageRentPerCycleCr?: number;  // 0 for starter league berth or player-owned
  embargoedGoods?: GoodId[];
}

export interface MarketStateExtended {
  marketId: string;
  marketOwner: EconomicEntityRef; // Faction, corporation, independent merchant, or player exchange
  produces: GoodId[];
  consumes: GoodId[];
  allowedGoods: GoodId[]; // Only goods backed by local infrastructure, consumption, or port trade role
  stock: Partial<Record<GoodId, number>>;
  maxStockUnits: number; // Physical warehouse cap of the commercial port
  creditReserve: number; // Finite liquid Credits available to buy goods from the player
  maxCreditReserve: number; // Deterministic ceiling for bounded tax/trade liquidity
  lastTickSimMs: number; // Authoritative Starward Calendar timestamp (replaces wall-clock lastTickAt)
}

export interface LocationEconomyMeta {
  locationId: string; // `${nodeId}:${poiId}`
  owner: EconomicEntityRef;
  operator: EconomicEntityRef;
  accessPolicy: LocationAccessPolicy;
  commercialFacilityDiscovered: boolean; // Must be true before UI/engine exposes market quotes or trading
  hasCommercialInfrastructure: boolean;  // True only if station port, settlement exchange, or trade facility exists
  facilities: FacilityInstance[];
  powerBudget: LocationPowerState; // Generation Mw vs total facility demand Mw
  market?: MarketStateExtended | null; // Explicitly null when hasCommercialInfrastructure === false
}
```

### 6.2 Resolving the Helios Anchor Contradiction

- **Current bug (`procedural.ts:577-578`):** Helios Anchor (`poi-base-0` at node `0`) has `faction: 'league'` AND `claimed: true`.
- **Proposed model:**
  - **Owner:** `{ kind: 'faction', factionId: 'league' }` (Frontier Trade League owns and runs Helios Anchor).
  - **Operator:** `{ kind: 'faction', factionId: 'league' }`.
  - **Player Rights:** `storageRights: 'leased_storage'`, `storageRentPerCycleCr: 0` (commissioned Captain's League Berth), `marketBuyAllowed: true`, `marketSellAllowed: true`.
  - **Contrast with Player Outposts & Claimed Frontier Stations:** A newly settled planetary outpost has `owner: { kind: 'player' }`, `operator: { kind: 'player' }`, `market: null` (unless a trading post facility is later built). A derelict or purchasable frontier station transitions to `owner: { kind: 'player' }`, `storageRights: 'owned'` only when legitimately acquired—never falsely making the League's capital station player-owned while still belonging to the League.
  - **Stations without markets:** Military/mining relay bases or player industrial outposts can hold `facilities` and `warehouse` with `market: null`.

### 6.3 Manageable Faction Standing & Access Rules

| Faction Standing Tier | Reputation Range | Docking | Market Trade | Tariff Modifier |
| --- | --- | --- | --- | --- |
| **Hostile / Embargoed** | `< -40` | Blocked (`dockingAllowed: false`) | Blocked | N/A |
| **Restricted** | `-40 .. -11` | Allowed (if neutral port) | Restricted / Surcharge | `+50%` tariff surcharge |
| **Neutral** | `-10 .. +24` | Allowed | Open | Standard tariff (`5%`) |
| **Trusted / Allied** | `>= +25` | Allowed | Open | `-20%` to `-40%` tariff discount |

*(Player-owned locations bypass faction embargoes and pay `0%`–`2%` internal handling fees.)*

---

## 7. Inventory Relationships & Anti-Duplication Rules

### 7.1 Complete Inventory Map (6 Storage Scopes + 1 Commercial Market Pool = 7 Physical Containers)

To eliminate ambiguity, physical goods in Starward exist in **6 `InventoryLocationRef` logistics storage scopes** plus **1 separate commercial market pool (`MarketState.stock`)** — **7 strictly disjoint containers total**:

| # | Container / Scope | Backing Store | Ownership Semantics | Included in `logistics.ts` `InventoryLocationRef`? | Capacity & Access Rule |
| --- | --- | --- | --- | --- | --- |
| 1 | **`ship`** | `state.cargo` / `state.shipReservedCargo` | **Player-owned** transport hold | Yes (`kind: 'ship'`) | `maxCargoCapacity(state)`; always reachable for shipboard actions |
| 2 | **`station`** | `poi.station.warehouse` / `reservedCargo` | **Player-owned** cargo in private leased/owned bay | Yes (`kind: 'station'`) | `getStationStorageCapacity(poi)`; requires `docked` AND (`storageRights === 'owned' \| 'leased_storage'`) |
| 3 | **`outpost`** | `poi.hub.outpostStorage` / `outpostReserved` | **Player-owned** planetary outpost depot | Yes (`kind: 'outpost'`) | `getOutpostStorageCapacity(poi)`; requires `outpostSettled` & approach range |
| 4 | **`facility_in`** | `facility.inputBuffer` | **Facility-owned/staged** (`facility.owner`) inputs | Yes (`kind: 'facility_in'`) | `facility.inputCapacityUnits`; accepts only inputs for facility's configured recipes; player cannot pull NPC-owned buffer stock |
| 5 | **`facility_out`** | `facility.outputBuffer` | **Facility-owned** (`facility.owner`) finished outputs | Yes (`kind: 'facility_out'`) | `facility.outputCapacityUnits`; player can withdraw only when `facility.owner` grants operator/player retrieval rights |
| 6 | **`fleet`** | `vessel.cargo` / `vessel.cargoReserved` | **Player-owned** courier/escort ship hold | Yes (`kind: 'fleet'`) | `getFleetCargoCapacity(vessel)`; must hold physical goods for any hauling route |
| 7 | **`market.stock`** | `market.stock` | **Commercial-entity-owned** (`marketOwner`: faction/corp/independent/player exchange) | **No** (market trade pool only) | Bounded by `market.maxStockUnits` & `market.creditReserve`; **never** counted as player storage or `getTotalHoardedQty` |

### 7.2 Facility Buffer Architecture & Atomic Transfer Invariants

**Decision: Dedicated per-facility buffers (`inputBuffer` and `outputBuffer`) rather than mixing facility queues inside private station/outpost warehouses.**

- **Why:**
  1. Keeps **player-owned warehouse goods**, **NPC/faction facility inputs/outputs**, and **commercial market stock** legally and physically separated.
  2. Prevents a station's commercial stock or NPC factory from ever consuming goods stored in a player's private warehouse (and prevents `getTotalHoardedQty` from double-counting market stock or NPC buffers).
- **Atomic Transfer & Anti-Duplication Invariants (Engine-Enforced):**
  Every transfer (`transferGoodsBetweenLocations`, `transferStorageToFacility`, `transferFacilityOutputToStorage`, `buyHubGood`, `sellHubGood`) MUST execute as an **all-or-nothing single-step validation before any state mutation**:
  1. **Spatial & Access Check:** Verify system match, non-transit state, docking/approach state, and `storageRights` / `facility.operator` / `accessPolicy` permissions **before** checking quantities.
  2. **Unreserved Source Check:** Compute `available = Math.floor(src.held[goodId] - src.reserved[goodId])`. Reject or clamp cleanly to `available` (never allow negative balances or reserved-item bypasses).
  3. **Destination Capacity Check:** Compute `fitQty = Math.floor((dst.maxCapacity - dst.usedCapacity) / good.weight)`. Never overflow capacity and never silently discard excess units (`src` only deducts `movedQty = Math.min(requestedQty, available, fitQty)`).
  4. **Market Liquidity & Stock Check (Trades only):** For `buy`, clamp `qty` to `Math.floor(market.stock[goodId])` and require `state.credits >= quote.total`; for `sell`, require `market` free capacity `>= sellQty * good.weight` AND `market.creditReserve >= quote.total`.
  5. **Single Mutation Commit:** Decrement source and increment destination in the same synchronous block using the exact same `movedQty`. No physical unit may exist in two maps simultaneously.
- **Unclaimed NPC Station Storage Fix (`logistics.ts:112-136`):** `getLocationInventoryView` for `kind: 'station'` **must** enforce `accessPolicy.storageRights === 'owned' || accessPolicy.storageRights === 'leased_storage'` (or legacy `withdrawOnly` grace for pre-fix v3 saves with existing cargo). Unclaimed NPC stations return `reachableForTransfer: false` for deposits, closing the free-storage exploit.

---

## 8. Unified Economic Simulation Time Contract

1. **Single Authoritative Clock:** `state.calendar.simTimeMs` is the **only** clock governing market ticks, facility production jobs, construction/upgrades, power drain, and periodic station/outpost upkeep.
2. **Pause & Speed Compliance:** Whenever `state.calendar.speed === 0` or `state.calendar.pausedByCriticalEvent === true`, `simDeltaMs === 0` and zero economic ticks advance. `advanceSimulation` must move `tickSectorMarkets` / production advancement **inside** the `speed > 0 && !pausedByCriticalEvent` guard.
3. **Bounded Offline Catch-Up:** On resume, `applyOfflineProgress` caps elapsed real time at `OFFLINE_CAP_REAL_MS` (`24h` at `1x` speed) and advances `state.calendar.simTimeMs` chunk-by-chunk, updating active facilities and current-sector markets under the exact same capacity/input/power checks as live play.
4. **Inactive Sector Catch-Up Without Double-Ticking:** Every `SectorDelta` / `LocationEconomyMeta` records `lastSimulatedSimMs`.
   - Inactive sectors in `sectorsByDepth` do **not** tick every frame.
   - When the player enters/returns to a sector (`visitUnlockedSector` / `warpToNeighborSector`), the engine computes `deltaSimMs = Math.min(MAX_AWAY_CATCHUP_SIM_MS, state.calendar.simTimeMs - location.lastSimulatedSimMs)` and runs bounded catch-up *once*, immediately stamping `location.lastSimulatedSimMs = state.calendar.simTimeMs`.
5. **Double-Completion Guard:** Production jobs and `TimedActivity` entries track exact `progressSimMs`, `inputsConsumedAtStart`, `outputCommitted`, and `status`, guaranteeing at-most-once completion across both live ticks and reload hydration.

---

## 9. First Five Coherent Production Chains (Provisional Balancing)

*All numerical quantities, MW draws, and durations below are explicitly **provisional** pending Phase C–E playtest tuning.*

### Chain 1 — Natural Resource Extraction (Planetary Crust / Cryo / Atmosphere)
- **Deposit / Condition:** Surveyed `NaturalDeposit` (`stardust_ore`, `water`, `volatile_gas`, `sparklight`, `rarium`) with `remainingQuantity > 0`.
- **Facility:** `mine` (crustal ores/crystals), `water_extractor` (ice/oceans), or `atmospheric_harvester` (atmospheres/gas giants).
- **Inputs:** Operational power + *(provisional optional upkeep on T2+ deep mines: `1x rations` or `1x ship_components` every N cycles)*; consumes `depositDrawUnits` (`2`–`4` units) from `NaturalDeposit`.
- **Outputs:** `2x`–`4x` raw resource (`stardust_ore`, `water`, `volatile_gas`, `sparklight`, or `rarium`), scaled by `deposit.quality` and `facility.level`.
- **Energy (Provisional):** `6 MW` (`water_extractor`/`atmospheric_harvester`) to `10 MW` (`mine`).
- **Storage Destination:** `facility.outputBuffer` -> hauled to `outpostStorage`, `station.warehouse`, or local `market.stock`.
- **Owner / Operator:** Faction/Syndicate mining consortiums on settled worlds; Player or leased operation at outposts/frontier sites.

### Chain 2 — Raw Material Refining (Ore Smelting)
- **Condition:** Docked/stationed industrial `refinery` (or basic `outpost_fab` at lower yield).
- **Facility:** `refinery`.
- **Inputs (Provisional):** `2x stardust_ore` (+ `1x water` coolant/slurry for high-purity batching at Mk.2).
- **Outputs (Provisional):** `1x ferronium` (+ provisional `0.25` chance or `1x` per 4 batches by-product `rarium` on rich silicate inputs).
- **Energy (Provisional):** `12 MW`; Cycle: `2.0 Starward hours`.
- **Storage Destination:** `facility.outputBuffer` -> `station.warehouse` / `outpostStorage` / `market.stock`.
- **Owner / Operator:** Refinery stations (`syndicate` / `independent`), or player-claimed/built refineries.

### Chain 3 — Intermediate Material Manufacturing (Alloys, Chemicals & Photonic Circuits)
- **Branch 3A (Alloy Foundry):**
  - **Inputs (Provisional):** `2x ferronium` + `1x rarium`.
  - **Outputs (Provisional):** `2x precision_alloys`.
  - **Energy / Cycle:** `14 MW` / `3.0 Starward hours`.
- **Branch 3B (Chemical Plant):**
  - **Inputs (Provisional):** `2x water` + `1x volatile_gas`.
  - **Outputs (Provisional):** `2x industrial_chemicals`.
  - **Energy / Cycle:** `10 MW` / `2.5 Starward hours`.
- **Branch 3C (Electronics Factory):**
  - **Inputs (Provisional):** `1x sparklight` + `1x ferronium` + `1x industrial_chemicals`.
  - **Outputs (Provisional):** `2x photonic_circuits`.
  - **Energy / Cycle:** `14 MW` / `3.5 Starward hours`.
- **Storage Destination:** `facility.outputBuffer` -> regional industrial `station.warehouse` or `market.stock`.
- **Owner / Operator:** `guild` / `syndicate` / `league` corporate stations or player industrial complexes.

### Chain 4 — Finished Goods Production (Components & Pharmaceuticals)
- **Branch 4A (Component Manufacturer):**
  - **Facility:** `component_manufacturer`.
  - **Inputs (Provisional):** `2x precision_alloys` + `1x photonic_circuits`.
  - **Outputs (Provisional):** `1x ship_components`.
  - **Energy / Cycle:** `16 MW` / `4.0 Starward hours`.
- **Branch 4B (Pharmaceutical Facility):**
  - **Facility:** `pharmaceutical_facility`.
  - **Inputs (Provisional):** `2x plants` + `1x industrial_chemicals` + `1x water`.
  - **Outputs (Provisional):** `2x medicines` (and secondary `1x vitamins` run: `2x plants + 1x water -> 2x vitamins`).
  - **Energy / Cycle:** `10 MW` / `3.0 Starward hours`.
- **Storage Destination:** `facility.outputBuffer` -> Medical / Orbital `market.stock` or `station.warehouse`.
- **Owner / Operator:** `league` Medical/Orbital hubs, `guild` biotech enclaves, or player stations.

### Chain 5 — Planetary Agricultural / Biological Chain (Hydro-Domes)
- **Environmental Condition:** `Verdant Exoplanet` (natural atmospheric bonus) or sealed Bio-Dome `farm` supplied with `water` + `volatile_gas`.
- **Facility:** `farm`.
- **Inputs (Provisional):** Stage A: `2x water` + `1x volatile_gas` -> `3x plants`. Stage B: `2x plants` + `1x water` -> `3x rations`.
- **Energy (Provisional):** `7 MW` (reduced to `4 MW` on `Verdant Exoplanet` biomes); Cycle: `2.5 Starward hours`.
- **Storage Destination:** `facility.outputBuffer` -> planetary settlement `market.stock` or `outpostStorage`.
- **Owner / Operator:** Frontier League agrarian settlements or player planetary outposts.

---

## 10. Finalized Market Discovery, Access & NPC Liquidity Rules

### 10.1 Seven-Stage Market Discovery & Permission Gate

Each discovery and permission step is an independent state check so discovery never leaks commercial pricing prematurely and surveys never fabricate trading hubs out of thin air:

| Stage | Authoritative Condition | Trigger | What It Does **Not** Do |
| --- | --- | --- | --- |
| **1. Celestial Body Discovered** | `node.entered === true` (POI exists in `node.system.pois`) | Flagship warps into system / system structure generated | Does **not** reveal deposits, installations, or commercial markets |
| **2. Celestial Body Surveyed** | `poi.explored === true` | Player completes local planetary/sensor survey (`exploreCelestialBody`) or survey probe | Reveals existing geological data only; does **not** create a settlement, market, stock, or trading permission |
| **3. Installations Revealed** | `poi.installationsRevealed === true` | Local/sensor survey completes on body (or transponder handshake at station) | Reveals existing installations/outposts/facilities; does **not** create a market or grant trading rights |
| **4. Commercial Facility Discovered** | `economy.commercialFacilityDiscovered === true` | Reveals whether an existing commercial exchange / dockyard market operates here (`hasCommercialInfrastructure`) | Does **not** imply the player can dock or trade if embargoed or out of range |
| **5. Market Exists** | `economy.hasCommercialInfrastructure && Boolean(market)` | Present deterministically **only** where actual commercial infrastructure exists (NPC station ports, inhabited trade settlements, or player trade posts) | Uninhabited bodies, mining facilities alone (`mine`, `water_extractor`, `atmospheric_harvester`), and non-commercial outposts have `market: null` |
| **6. Market Accessible** | Spatial check (`isDockedAt` for space stations; `isWithinApproachRange` for planetary hubs) **AND** `accessPolicy.dockingAllowed` (`rep >= minReputationForDocking`) | Evaluated live per action | Never allows remote sector-wide trading |
| **7. Buy / Sell Permitted** | `accessPolicy.marketBuyAllowed` / `marketSellAllowed`, `!embargoedGoods.includes(goodId)`, plus stock/capacity/liquidity checks | Checked atomically inside `buyHubGood` / `sellHubGood` | Rejects if hostile standing, out of stock, port storage full, or NPC `creditReserve` depleted |

**Required Engine-Level Validation (`buyHubGood` / `sellHubGood` & UI):**
1. Reject if `!economy.hasCommercialInfrastructure || !market` (`"No commercial market operates at this location."`) — a mining facility or surveyed planet alone never implies a market.
2. Reject if `!poi.installationsRevealed || !economy.commercialFacilityDiscovered` (`"Run a local planetary/sensor survey or hail this location first to confirm commercial facilities."`).
3. Reject if spatial check fails (`rejectUnlessDockedAtStation` for space stations; `rejectUnlessLocalPoiApproach` for planetary markets).
4. Reject if `state.reputation[faction] < accessPolicy.minReputationForTrade` or side/good is embargoed (`"Trade embargo active due to faction standing."`).
5. For **`buy`**: require `Math.floor(market.stock[goodId]) >= 1`, `maxFit >= 1`, and `state.credits >= order.total`.
6. For **`sell`**: require `getFreeShipCargoQty(state, goodId) >= 1`, `marketFreeCapacity >= good.weight`, and `market.creditReserve >= payout` (clamping `sellQty` or rejecting cleanly when NPC buyer liquidity or warehouse space hits `0`).
7. UI (`panels.ts`) hides commercial market buttons/quotes on planets until `poi.installationsRevealed && commercialFacilityDiscovered` and `hasCommercialInfrastructure === true`.

### 10.2 NPC Economy, Market Credit Reserves & Off-Screen Liquidity

To keep NPC commerce responsive without infinite cash sinks or thin-air production:

1. **Finite `creditReserve` per NPC Market:**
   - Every NPC market starts with a deterministic `creditReserve` and `maxCreditReserve` scaled by `sector.depth` and port tier (provisional baseline: `900 + depth * 450` CR for hubs, `1200 + depth * 600` CR for stations).
   - Player **purchases** inject `order.gross` (or `order.total - factionTax`) into `market.creditReserve`, clamped at `maxCreditReserve`.
   - Player **sales** deduct `payout` from `market.creditReserve`.
   - **Zero-Liquidity Behavior:** When `market.creditReserve < unitSellPrice`, the market cannot pay Credits for additional goods (`sellHubGood` returns an explicit insufficient-liquidity notice). Liquidity recovers naturally as: (a) the player buys goods from that market, or (b) local NPC population/settlement commerce taxes and bounded inter-port exports generate revenue per Starward Cycle (never exceeding `maxCreditReserve`).
2. **Stock Replenishment & Off-Screen Production/Consumption:**
   - NPC facilities attached to a station/hub (`mine`, `farm`, `refinery`, `chemical_plant`, etc.) consume inputs from local stocks and place outputs into `market.stock` (bounded by `market.maxStockUnits`) using the **exact same `ProductionRecipe` + energy rules**—zero production occurs when required inputs are `0`.
   - Settled NPC habitats consume essential `consumable` / maintenance goods (`rations`, `water`, `vitamins`/`medicines`) on `calendar.simTimeMs`, converting fulfilled consumption into bounded local tax revenue for `market.creditReserve`.
   - **Bounded External Convoy Trickle (Anti-Deadlock Safety):** Major commercial ports (`Orbital`, `Frontier`, `Agrarian`, `Medical`) may receive small, Starward-Calendar-paced NPC import/export adjustments only up to a low safety floor (e.g., `<= 4` units of critical deficits per Starward Cycle, capped by `maxStockUnits` and `creditReserve`), preventing permanent soft-locks on remote systems without creating runaway surplus wealth.
3. **Leave-and-Return Consistency (`sectorsByDepth`):**
   - Leaving a sector freezes its `lastSimulatedSimMs` inside `SectorDelta`.
   - Returning via `visitUnlockedSector` or `warpToNeighborSector` executes one bounded catch-up pass over `min(MAX_AWAY_CATCHUP_SIM_MS, state.calendar.simTimeMs - sector.lastSimulatedSimMs)` (stepping facilities, bounded consumption, and market liquidity in deterministic Starward-hour chunks) and updates `lastSimulatedSimMs = state.calendar.simTimeMs`. Leaving and immediately re-entering produces `deltaSimMs = 0`—preventing double-simulation exploits.

