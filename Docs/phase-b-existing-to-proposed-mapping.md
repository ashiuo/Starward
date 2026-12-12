# Starward — Phase B: Existing-to-Proposed Architecture Mapping

**Status:** Design Only (no runtime modifications)  
**Classification Legend (`Docs/latest-prompt.md` §11):**
- **Reuse:** Keep intact in Phase C–F as a stable building block.
- **Extend:** Keep existing identifier/structure and add additive fields or tighter rules.
- **Migrate:** Transform behavior or split overloaded responsibilities into cleaner structures while keeping save compatibility.
- **Deprecate later:** Keep temporarily for v3 save/UI continuity, then retire once Phase C–E replacements are active.
- **Keep separate:** Explicitly isolate from physical cargo, private storage, or competing clocks.

---

## 1. Existing Goods & Non-Cargo Resources Mapping (`src/scripts/goods.ts`, `GameState`)

| Existing Symbol / ID | Current Role (`goods.ts` / `types.ts`) | Proposed Classification & Target Role | Action | Notes |
| --- | --- | --- | --- | --- |
| `rations` | `category: 'good'`, wt `1`, 18 CR | `consumable` *(tag: `life_support`)* | **Extend** | Preserve ID & weight `1`; produced by `farm` (`plants + water -> rations`). |
| `water` | `category: 'good'`, wt `1`, 16 CR | `raw_resource` *(tag: `life_support`)* | **Extend** | Preserve ID & weight `1`; extracted by `water_extractor` from cryo/oceanic deposits. |
| `plants` | `category: 'good'`, wt `1`, 32 CR, `refineData: 2` | `raw_resource` *(tag: `bio`, `life_support`)* | **Migrate** | Produced by `farm` (`water + volatile_gas -> plants`); deprecate unused `refineData` field later. |
| `vitamins` | `category: 'good'`, wt `1`, 38 CR, `refineData: 2` | `consumable` *(tag: `medical`)* | **Extend** | Preserve ID; manufactured by `pharmaceutical_facility` / `farm` bio-line (`plants + water -> vitamins`). |
| `medicines` | `category: 'good'`, wt `1`, 64 CR, `refineData: 4` | `finished_good` *(tag: `medical`)* | **Extend** | Preserve ID; manufactured by `pharmaceutical_facility` (`plants + industrial_chemicals + water -> medicines`). |
| `stardust_ore` | `category: 'mineral'`, wt `1`, 24 CR | `raw_resource` | **Reuse** | Core raw ore extracted by `mine` and `asteroids` belts; feeds `refinery`. |
| `sparklight` | `category: 'mineral'`, wt `1`, 46 CR | `raw_resource` *(tag: `exotic`)* | **Extend** | Photonic crystal deposit; feeds `electronics_factory` (`photonic_circuits`) & research. |
| `ferronium` | `category: 'mineral'`, wt `2`, 52 CR | `intermediate_material` *(tag: `structural`)* | **Migrate** | Stop treating as generic raw planetary sample; primary source becomes `refinery` smelting `2x stardust_ore -> 1x ferronium`. |
| `rarium` | `category: 'mineral'`, wt `2`, 98 CR | `raw_resource` | **Extend** | Deep crustal/belt rare-earth ore; feeds `alloy_foundry` (`precision_alloys`) & Mk.3–4 stations. |
| `aetherium` | `category: 'mineral'`, wt `2`, 168 CR | `raw_resource` *(tag: `exotic`)* | **Extend** | Exotic phase mineral; mined from deep deposits/belts, consumed by advanced research & late tech. |
| `voidium` | `category: 'mineral'`, wt `3`, 295 CR, `refineDm: 1` | `raw_resource` *(tag: `exotic`)* | **Extend** | Singularity isotope mined in Rift/deep seams; refines at Research/Refinery into Dark Matter + Data. |
| `GoodCategory` (`'good' \| 'mineral'`) | `goods.ts:1` coarse 2-way split | `EconomicClass` (6-class taxonomy) | **Extend** | Keep `category` for legacy price scaling/UI filters; drive manufacturing rules from `economicClass`. |
| `state.credits` | `GameState.credits` | `special_non_cargo` (`credits`) | **Keep separate** | Account currency only; never cargo, never manufactured out of thin air. |
| `state.data` | `GameState.data` | `special_non_cargo` (`data`) | **Keep separate** | Telemetry/research balance only; earned via surveys & `research_facility` recipes. |
| `state.darkMatter` | `GameState.darkMatter` | `special_non_cargo` (`darkMatter`) | **Keep separate** | Void/jump currency; earned via anomalies, jumps, and `voidium` containment refining. |

*(5 minimal additions in Phase C: `volatile_gas`, `industrial_chemicals`, `precision_alloys`, `photonic_circuits`, `ship_components`.)*

---

## 2. TypeScript Domain Types & Fields Mapping (`src/scripts/types.ts`)

| Existing Structure / Field | File & Lines | Proposed Concept | Action | Rationale |
| --- | --- | --- | --- | --- |
| `SystemPoi` (`id`, `kind`, `x`, `y`, `orbitRadius`, `angleDeg`, `explored`, `installationsRevealed`) | `types.ts:149-176`, `procedural.ts:497` | Spatial POI anchor + `deposits?: NaturalDeposit[]` + `economy?: LocationEconomyMeta` (`commercialFacilityDiscovered`, `hasCommercialInfrastructure`) | **Extend** | Keeps fixed `(x, y)` coordinates (no orbital mechanics); stops setting `installationsRevealed: true` on unsurveyed new systems while preserving legacy entered saves. |
| `StationSpecialty` (`'Mining' \| 'Refinery' \| 'Orbital' \| 'Research'`) | `types.ts:15` | Descriptive commercial/UI classification | **Keep separate** | Purely flavor/identity; never grants production without actual `FacilityInstance` objects. |
| `HubArchetype` (`'Agrarian' \| 'Industrial' \| ...`) | `types.ts:17` | Descriptive settlement archetype | **Keep separate** | Unify `HUB_PROFILES` & `HUB_CHAINS`; actual production comes from settlement `facilities[]`. |
| `StationMeta.claimed` | `types.ts:124` | `LocationOwnership` + `LocationAccessPolicy` (`storageRights`, `owner`, `operator`) | **Migrate** | Separates faction/player ownership from storage leasing and market discounts; fixes Helios Anchor contradiction. |
| `StationMeta.capabilities`, `PlanetHubMeta.outpostCapabilities` | `types.ts:130, 145` | `FacilityCapability[]` derived from installed `FacilityInstance[]` | **Migrate** | Capabilities are aggregated from operational facilities rather than inferred solely from station level. |
| `MarketState` (`produces`, `consumes`, `stock`, `lastTickAt`) | `types.ts:113-118` | `MarketStateExtended` (`allowedGoods`, `maxStockUnits`, `creditReserve`, `maxCreditReserve`, `lastTickSimMs`) | **Extend** | Replace `lastTickAt` wall-clock ms with `lastTickSimMs` (`CalendarAndSimState`); cap buyer liquidity & stock and only create markets where commercial infrastructure exists. |
| `FacilityCapability` (`ordinary_engineering`, `advanced_engineering`, `research_lab`, `refinery`, `outpost_fab`) | `types.ts:78-83` | Expanded capability tags + `FacilityType` (`mine` .. `storage_facility`) | **Extend** | Preserve existing 5 capability IDs for `ACTIVITY_RECIPES` while adding industrial facility types. |
| `ActivityRecipe` / `TimedActivity` | `activities.ts:16-29`, `types.ts:377-399` | Ship/outpost build & research jobs alongside `ProductionRecipe` / `ProductionJob` | **Reuse** | Keep `TimedActivity` for one-off ship/station/outpost construction & upgrades; use `ProductionJob` for continuous/facility production lines. |
| `PowerNetworkState` (Flagship) | `types.ts:368-375`, `power.ts` | Ship power network (unchanged) + parallel `LocationPowerState` on stations/outposts | **Keep separate** | Flagship reactor/reserve/profiles remain ship-scoped; stations/outposts track their own `LocationPowerState`. |
| `CalendarAndSimState` (`simTimeMs`, `speed`, `pausedByCriticalEvent`) | `types.ts:425-431`, `calendar.ts` | Single authoritative clock for *all* economy ticks | **Reuse** | Already tracks `simTimeMs`, pause, speed (`0, 1, 2, 4, 8`), and 24h `1x` offline catch-up. |
| `FleetVessel` (`cargo`, `cargoReserved`, `cargoCapacity`) | `types.ts:455-474` | Physical courier / trade vessel carrying real cargo | **Extend** | Keep dormant/locked in UI until Phase E/F, but bind future fleet cycles to real `cargo` & market/facility endpoints. |
| `FactionContract` (`kind: 'deliver_good' \| 'data_buy' \| 'dm_buy' \| 'bounty_hunt'`) | `types.ts:277-295` | Source-backed trade/transport/research contracts | **Migrate** | **Reuse** `deliver_good`; **Deprecate later** `data_buy`, `dm_buy`, and non-combat `bounty_hunt` money-printing contracts. |

---

## 3. Inventory & Logistics Mapping (6 Storage Scopes + 1 Commercial Pool = 7 Containers)

| Container # | Inventory Scope | Current Backing Store | Proposed Backing Store & Ownership | Action | Anti-Duplication & Access Rules |
| --- | --- | --- | --- | --- | --- |
| 1 | Flagship Hold | `state.cargo` / `state.shipReservedCargo` (`kind: 'ship'`) | Same (`kind: 'ship'`, **Player-owned**) | **Reuse** | Capacity via `maxCargoCapacity(state)`. |
| 2 | Station Private Storage | `poi.station.warehouse` / `reservedCargo` (`kind: 'station'`) | Same (`kind: 'station'`, **Player-owned** cargo in leased/owned bay) | **Extend** | Fix `getLocationInventoryView` (`logistics.ts:112-136`): require `storageRights === 'owned' \| 'leased_storage'` (or legacy withdraw-only grace). |
| 3 | Planet Outpost Storage | `poi.hub.outpostStorage` / `outpostReserved` (`kind: 'outpost'`) | Same (`kind: 'outpost'`, **Player-owned**) | **Reuse** | Expandable via `storage_facility` / `outpostCargoModules`. |
| 4 | Facility Input Buffer | *Did not exist* | `facility.inputBuffer` (`kind: 'facility_in'`, **Facility-owned/staged**) | **Extend** | Dedicated input staging per `FacilityInstance`; zero overlap with warehouse or market. |
| 5 | Facility Output Buffer | *Did not exist* (wrote directly to `outpostStorage`) | `facility.outputBuffer` (`kind: 'facility_out'`, **Facility-owned**) | **Extend** | Holds produced items until hauled; stalls facility cleanly when full. |
| 6 | Fleet Cargo Hold | `vessel.cargo` / `vessel.cargoReserved` (`kind: 'fleet'`) | Same (`kind: 'fleet'`, **Player-owned**) | **Reuse** | Must hold real physical goods for autonomous hauling. |
| 7 | Commercial Market Stock | `market.stock` (unbounded) | `market.stock` (**Commercial-entity-owned**, not an `InventoryLocationRef`) | **Keep separate** | Bounded by `maxStockUnits` & `creditReserve`; never included in `getTotalHoardedQty` or player storage capacity. |

---

## 4. Existing Systems & Functions Mapping (`economy.ts`, `engine.ts`, `procedural.ts`, `state.ts`)

| Existing Function / Constant | File & Lines | Action | Proposed Evolution |
| --- | --- | --- | --- |
| `quoteTrade`, `getUnitPriceAtStock`, `getDynamicMarketPrice`, `getTradeFeeRate` | `economy.ts:195-411` | **Reuse** | Keep per-unit anti-flip ladder and scarcity curve; replace `poi.station?.claimed` fee check with `accessPolicy.tariffRate` & `storageRights`. |
| `HUB_PROFILES` vs `HUB_CHAINS` | `procedural.ts:58-92` vs `economy.ts:50-71` | **Migrate** | Merge into one canonical definition so UI surplus/demand matches actual facility chains. |
| `createMarketForPoi` | `economy.ts:92-109` | **Migrate** | Stop seeding all 11 goods everywhere; seed only goods produced, consumed, or locally imported by that location's facilities/population. |
| `tickSectorMarkets` | `economy.ts:150-185`, `engine.ts:670` | **Migrate** | Move inside `calendar.speed > 0 && !pausedByCriticalEvent`; delete `Math.max(0.25, ...)` zero-input loophole; tie to facility jobs + population consumption + `simTimeMs`. |
| `applyOfflineProgress` | `engine.ts:829-915` | **Extend** | Include bounded economy/production/market stepping inside the existing `1x` 24h calendar loop. |
| `refineMineralAtStation` | `engine.ts:1777-1820` | **Deprecate later** | Replace instant mineral-to-Credits destruction with real `refinery` recipes (`stardust_ore -> ferronium`) and market sales (retaining `voidium -> DM + Data` only in `research_facility`/`refinery` recipes). |
| `exploreCelestialBody` | `engine.ts:2860-2915` | **Migrate** | Local/planetary survey reveals pre-existing `NaturalDeposit` entries, `installationsRevealed`, and `commercialFacilityDiscovered` on first survey without creating markets, settlements, or endless repeat `+2 Data`/`+1 cargo` drops. |
| `claimSystemStation` | `engine.ts:1692-1723` | **Migrate** | Split into leasing storage rights at faction stations vs acquiring/building player stations (no longer flipping arbitrary faction stations for 140 CR + positive rep). |
| `resolveFleetCycle` | `engine.ts:387-459` | **Deprecate later** | Disable/replace thin-air Credit/Data/cargo printing with physical cargo transport or bounded logistic routes in Phase E/F. |
| `buyHubGood`, `sellHubGood`, UI market console | `engine.ts:1297-1407`, `panels.ts:459,472-476` | **Extend** | Enforce independent checks for market existence (`hasCommercialInfrastructure`, never implied by mining alone), market discovery (`commercialFacilityDiscovered`), physical proximity, `accessPolicy` standing/embargo, `maxStockUnits`, and finite `creditReserve`; hide unsurveyed planetary market UI until discovered. |
| `rejectUnlessDockedAtStation`, `rejectUnlessLocalPoiApproach` | `engine.ts:516-575` | **Reuse** | Preserve physical docking/approach range enforcement for all station & planetary commercial actions. |
| `outpost_process_ore` | `activities.ts:189-198, 542-551` | **Migrate** | Preserve recipe continuity (`2x stardust_ore -> 1x ferronium`), but route through `ProductionJob` / check free storage capacity before completing so output is never silently lost. |
| `PoiDelta`, `NodeDelta`, `SectorDelta`, `CompactSavePayload` | `types.ts:236-275, 566-611` | **Extend** | Add optional additive delta fields (`depositDeltas`, `facilityDeltas`, `addedFacilities`, `ownershipOverride`, `commercialFacilityDiscovered`, `marketCreditReserve`, `marketLastTickSimMs`, `lastSimulatedSimMs`) without bumping `SCHEMA_VERSION = 3`. |
| `dehydrateSector`, `hydrateSector`, `dehydrateState`, `hydrateState` | `state.ts:589-1090` | **Extend** | Emit/restore all new mutable economic deltas, run non-destructive v3 legacy migration defaults (preserving `entered` hubs & `explored` bodies), and enforce dirty checks on every new mutable field. |
