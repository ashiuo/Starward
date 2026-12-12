# Phase A — Existing Economy Audit

**Reference Design:** `Docs/latest-prompt.md` (*Starward — Commerce & Economy Design*, Phase A)  
**Audit Rule:** Inventory-only baseline across the current codebase; no code was modified during this audit.

---

## 1. Executive Summary

Starward already contains several solid economic building blocks—specifically a 11-good weighted catalog (`GOODS_CATALOG`), localized per-POI market inventories with an anti-flip pricing ladder (`quoteTrade` / `getUnitPriceAtStock`), multi-location inventory isolation with cargo reservations (`logistics.ts`), a Starward Calendar-integrated timed activity pipeline (`activities.ts`), and delta-based `SCHEMA_VERSION = 3` save serialization (`state.ts`).

However, the live simulation still exhibits fundamental breaks from the Commerce & Economy Design:
1. **No physical resource extraction or manufacturing chain:** Only 1 recipe (`outpost_process_ore`) turns a good into another good. Intermediate industrial inputs/outputs do not exist, and `refineMineralAtStation` destroys ores to mint Credits + Research Data directly.
2. **Markets run on real time outside the Starward Calendar and manufacture out of thin air:** `tickSectorMarkets` ticks every real-second delta *before* checking pause or sim speed, never runs in `applyOfflineProgress`, seeds all 11 goods into every market at creation, and keeps generating `produces` stock (`healthRatio >= 0.25`) even when all required inputs are `0`.
3. **Engine-level gaps & infinite-yield leaks remain:** `exploreCelestialBody` still rewards `+2 Data` + `+1` cargo item on repeat calls when invoked directly; `generateStarSystem` sets `installationsRevealed: Boolean(hub)` at generation time (exposing planetary market data before survey); `transferCargoBetweenLocationsAction` allows warehouse transfers at unclaimed NPC stations; and fleet autonomous cycles (`resolveFleetCycle`) run on wall-clock time while minting Credits and cargo from nothing.

---

## 2. Detailed 9-Area Codebase Inventory

### 2.1 Goods and Resource Definitions (`src/scripts/goods.ts`, `src/scripts/initialPrices.ts`)
- **Existing implementation:**
  - `GOODS_CATALOG` defines **11 goods** across only two categories (`GoodCategory = 'good' | 'mineral'`):
    - `good` (5): `rations` (18 CR, wt 1), `water` (16 CR, wt 1), `plants` (32 CR, wt 1, `refineData: 2`), `vitamins` (38 CR, wt 1, `refineData: 2`), `medicines` (64 CR, wt 1, `refineData: 4`).
    - `mineral` (6): `stardust_ore` (24 CR, wt 1, `refineData: 1`), `sparklight` (46 CR, wt 1, `refineData: 4`), `ferronium` (52 CR, wt 2, `refineData: 2`), `rarium` (98 CR, wt 2, `refineData: 6`), `aetherium` (168 CR, wt 2, `refineData: 12`), `voidium` (295 CR, wt 3, `refineData: 16`, `refineDm: 1`).
  - Research Data (`state.data`) and Dark Matter (`state.darkMatter`) are account-level non-cargo scalars (`starterCredits: 0`, `starterData: 0`, `starterDarkMatter: 0`).
- **Reusable:** Weight accounting (`def.weight`), rarity tiers, `baseCredits`, separation of Research Data & Dark Matter from physical cargo.
- **Gaps against spec:**
  - No distinction between **raw natural resources**, **intermediate materials** (refined metals, alloys, industrial chemicals, electronics substrates), and **finished goods** (machinery, electronics, ship components, medical supplies). `ferronium`, `rarium`, `aetherium`, and `sparklight` are simultaneously mined raw ores, refined station products, and construction materials.
  - Note: `plants` and `vitamins` carry `refineData > 0` in `GOODS_CATALOG`, though `refineMineralAtStation` guards `def.category === 'mineral'`.

### 2.2 Planet Deposits & Celestial Extraction (`src/scripts/procedural.ts`, `src/scripts/engine.ts`, `src/scripts/cards.ts`)
- **Existing implementation:**
  - **Planets (`kind: 'planet'`) & Moons (`kind: 'moon'`):** Generated in `generateStarSystem` (`src/scripts/procedural.ts:459-536`). Planets only have a cosmetic `PLANET_SUBTYPES` label (`Verdant Exoplanet`, `Oceanic Sphere`, `Basalt Frontier World`, `Cryo-World Colony`, `Gas Giant`), `yieldMult`, `dataBonus`, and optional `hub`. Neither planets nor moons store natural deposit definitions (type, remaining quantity, quality/concentration, difficulty, extraction rate, discovery status).
  - **Drifting deposits (`kind: 'deposit'`):** Transient `consumed: true` single-use pockets (`createRandomSystemPoi`, `procedural.ts:264-295`) collected via `quickCollectSmallPoi` (`engine.ts:2383-2415`) or probes (`completeSystemMission`, `engine.ts:353-356`) yielding `1x stardust_ore` (or `sparklight` at depth >= 2) + Data.
  - **Asteroid belts (`kind: 'asteroids'`):** Persistent POIs (`procedural.ts:593-613`) mined via `startCardRun` / `resolveCardTactic` (`cards.ts`, `engine.ts:1056-1256`) or remote probes (`completeSystemMission:349-352`, yielding `2x` ore every 22s cooldown). Cards generate ore + Data directly (credit field `card.credits` is no longer populated by `generateSingleCard`, though `resolveCardTactic` still adds `card.credits` if present).
- **Critical Gaps / Bugs:**
  - **Discovery leaks commercial info (`procedural.ts:497`):** `installationsRevealed: Boolean(hub)` is `true` at generation time for every hub world, exposing markets without surveying.
  - **Repeat survey leak (`engine.ts:2860-2898`):** While UI hides the Survey button after `explored = true`, `exploreCelestialBody` in `engine.ts` still awards `+2 Data` and `+1x water/stardust_ore/ferronium` on unlimited subsequent engine calls, creating free physical cargo and Data.
  - **Zero resource-to-infrastructure gating:** Uninhabited planets/moons have no harvestable deposit nodes or extraction infrastructure; `exploreCelestialBody` generates `water`, `ferronium`, or `stardust_ore` uniformly based solely on `poi.kind`/`poi.hub`.

### 2.3 Production Systems (`src/scripts/activities.ts`, `src/scripts/economy.ts`, `src/scripts/engine.ts`)
- **Existing implementation (3 disconnected paths):**
  1. **Timed Facility Activities (`ACTIVITY_RECIPES`, `activities.ts:65-210`):**
     - Uses `calendar.simTimeMs`, reserves physical inputs cleanly in `shipReservedCargo` / `outpostReserved` / `station.reservedCargo`, enforces `FacilityCapability` and (since Recovery Task 01) local docking/approach, supports future scheduling and 24h `1x` offline catch-up.
     - Only **1 of 11 recipes** creates a physical commodity (`outpost_process_ore`: `2x stardust_ore + 25 CR -> 1x ferronium`). The other 10 are ship/outpost upgrades (`8` ship, `1` outpost cargo module) and `research_telemetry_pack` (`1x stardust_ore + 50 CR -> +24 Data`).
  2. **Background Market Simulation (`tickSectorMarkets`, `economy.ts:150-185`):**
     - Decrements `market.consumes` by `0.18 * cycleProgress` and increments `market.produces` by `0.36 * healthRatio * boost * cycleProgress` up to `cap = 18 + depth * 2`.
  3. **Instant Refinery Cash-Out (`refineMineralAtStation`, `engine.ts:1777-1820`):**
     - Destroys `1x` mineral from `state.cargo` and immediately credits `state.credits`, `state.data`, and `state.darkMatter`.
- **Critical Gaps / Bugs:**
  - **Clock & Pause desync (`engine.ts:670`):** `tickSectorMarkets(state, elapsedSec, now)` runs *outside* `if (state.calendar.speed > 0 && !state.calendar.pausedByCriticalEvent)`, so markets still mutate while the simulation is paused and ignore speed multipliers (`2x`, `4x`, `8x`).
  - **Missing offline market & inactive-sector simulation (`engine.ts:829-900`):** `applyOfflineProgress` never calls `tickSectorMarkets`, and `sectorsByDepth` sectors remain frozen with no catch-up timestamp (`market.lastTickAt` is not dehydrated).
  - **Output without inputs:** `tickSectorMarkets` clamps `healthRatio = Math.max(0.25, 1 - starvedInputs / consumes.length)`, creating goods even when every required input stock is `0`.
  - **No energy or storage overflow safeguards in activities:** `activities.ts` checks ship capabilities only—there is no station/outpost energy budget. On completion, `outpost_process_ore` calls `addGoodToLocation` without checking `added < 1` or halting when full, silently losing produced `ferronium` if outpost storage is full.

### 2.4 Station Types and Facilities (`src/scripts/types.ts`, `src/scripts/procedural.ts`, `src/scripts/activities.ts`, `src/scripts/engine.ts`)
- **Existing implementation:**
  - Each generated system creates exactly **one** station (`poi-base-0`, `kind: 'base'`) with `StationSpecialty = 'Mining' | 'Refinery' | 'Orbital' | 'Research'` (`procedural.ts:538-587`), levels `1..4`, single `assignedCrewId`, and `FacilityCapability[]` derived via `getStationCapabilities` (`activities.ts:39-53`: Research starts with `advanced_engineering` & `research_lab`; Mining/Refinery start with `refinery`; any station reaching Mk.2 gains `advanced_engineering` & `research_lab`).
  - Planetary outposts live inside `PlanetHubMeta` (`outpostSettled`, `outpostLevel`, `outpostCrewId`, `outpostStorage`, `outpostReserved`, `outpostCargoModules`, `outpostCapabilities`). Establishing an outpost grants passive `+3.5 Data/min` (`initialPrices.ts:120`) regardless of power or planet type.
- **Gaps:**
  - No modular/discrete facility instances (ore extractors, water extractors, atmosphere harvesters, farms, alloy foundries, chemical plants, electronics/pharmaceutical factories, component manufacturers, shipyards) with separate construction state, energy consumption, wear/integrity, and production queues.
  - **Ownership contradiction (`procedural.ts:577-578`, `engine.ts:1692-1723`):** Anchor Station starts simultaneously `faction: 'league'` AND `claimed: true`, and `claimSystemStation` transfers ownership of *any* faction station anywhere in the sector for `140 CR + 12 Data + 2 Ferronium` while awarding `+8` faction reputation—instead of distinguishing faction-owned stations from player-built infrastructure.
  - No station population, operational energy system, or access/tariff policy model.

### 2.5 Market and Price Calculations (`src/scripts/economy.ts`, `src/scripts/engine.ts`)
- **Existing implementation:**
  - **Reusable strengths:** Every trade runs through `quoteTrade` + `getUnitPriceAtStock` (`economy.ts:319-411`), which prices each unit incrementally across stock levels, applies a 5% trading fee (`2%` at claimed stations via `getTradeFeeRate`), enforces `sellToBuyCeiling = 0.9` so same-market buy-then-sell flips always lose Credits, and factors `getFactionDiscountMult` + `isMarketCornered` (`+32%` scarcity sell bonus). `getNodeEconomyHeat` (`economy.ts:262-312`) summarizes shortages (`stock <= 3`) and surpluses (`stock >= 9`) for the map overlay.
  - Chain templates `HUB_CHAINS` / `STATION_CHAINS` (`economy.ts:50-90`) align market `produces` and `consumes` with archetype/specialty (`HUB_PROFILES` in `procedural.ts:58-92` differs slightly in `demand` array vs `HUB_CHAINS.consumes`, e.g., Agrarian/Industrial/Frontier).
- **Critical Gaps:**
  - **Every market stocks every commodity (`createMarketForPoi`, `economy.ts:92-109`):** Even specialized stations/hubs initialize non-chain goods with stock `5 + floor(depth/2)`.
  - **Unbounded player sales (`sellHubGood`, `engine.ts:1387`):** `market.stock[goodId] += sellQty` accepts unlimited quantities without buyer capacity limits, buyer credit limits, or specialization filtering.
  - **Disconnected station warehouse & market:** Claimed stations have both `poi.station.warehouse` (player storage) and `poi.station.market.stock` (commercial inventory) with no inventory link.
  - **No transaction records:** Feeds log text summaries (`addFeed`), but there is no structured economic ledger (`TransactionRecord`).
  - **No access checks in `buyHubGood`/`sellHubGood` beyond docking/approach range:** Missing faction hostility/embargo checks and `installationsRevealed` validation.

### 2.6 Cargo and Storage (`src/scripts/logistics.ts`, `src/scripts/state.ts`)
- **Existing implementation:**
  - **Reusable strengths:** `logistics.ts` provides a clean unified inventory abstraction (`ship`, `station`, `outpost`, `fleet`) with weight-based capacity enforcement (`computeMapCapacityUnits`), active-activity material reservation locks (`reserved`), and zero-sim-time transfers routed through the Flagship (`transferGoodsBetweenLocations`), gated by docking/approach rules (`Recovery Task 01`).
  - Capacities: Ship `26` base (`+14`/level), Station `44` base (`+18`/level), Outpost `24` base (`+16`/cargo module), Fleet `22` default (`32` Freighter, `20` Survey Cutter).
- **Gaps / Bugs:**
  - **Unclaimed station storage bug (`logistics.ts:112-136`):** While `depositWarehouseGood`/`withdrawWarehouseGood` (`engine.ts:1421,1448`) require `poi.station.claimed`, `getLocationInventoryView` does **not** check `claimed`—meaning `transferCargoBetweenLocationsAction` (used by the Cargo modal) allows storing goods in any docked NPC faction station for free.
  - **Silent overflow drops (`engine.ts:1191,2408`, `state.ts`):** `addCargoToHold` / `addGoodToLocation` drop excess units when full if callers proceed without pre-checking free capacity (only `addGoodToLocation` returns `capacityLimited`).

### 2.7 Faction Definitions (`src/scripts/economy.ts`, `src/scripts/procedural.ts`, `src/scripts/engine.ts`)
- **Existing implementation:**
  - 3 factions: `league` (Frontier Trade League), `guild` (Aethel Science Guild), `syndicate` (Iron Belt Syndicate).
  - Unbounded numeric reputation `state.reputation[faction]` only slightly adjusts market prices (`±0.14%–0.16%` per point, `getFactionDiscountMult`) and Guild refinery Data (`+0.2%`/point).
  - Contracts (`generateFactionContracts`, `procedural.ts:854-923`) require station docking (`acceptFactionContract`), offering `deliver_good` (valid cargo turn-in), `data_buy` (buys Research Data with CR), `dm_buy` (buys Dark Matter with CR), and `bounty_hunt` (turns `60+` CR into `195+` CR + Data + Rep after 28s without combat or targets).
- **Gaps:**
  - No hostility, embargo, tariff, or docking permission thresholds (`Section 8.2`).
  - No multi-location faction production/logistics networks (`Section 8.3`).
  - `data_buy`, `dm_buy`, and `bounty_hunt` contracts allow buying Research Data/Dark Matter or printing Credits over time without physical activity or underlying sources.
  - **Chain mismatch:** `HUB_PROFILES.demand` (`procedural.ts:58-92`, shown in UI/metadata) diverges from `HUB_CHAINS.consumes` (`economy.ts:50-71`, used by `createMarketForPoi` & `tickSectorMarkets`) on Agrarian (`ferronium, medicines` vs `vitamins, stardust_ore`), Industrial (`vitamins` vs `medicines`), Frontier (`rarium, voidium` vs `ferronium, sparklight`), and Medical.

### 2.8 Save Structures & Compatibility (`src/scripts/types.ts`, `src/scripts/state.ts`, `src/scripts/storage.ts`)
- **Existing implementation:**
  - `SCHEMA_VERSION = 3` stored via IndexedDB (`starward-saves` DB, serialized per-slot writes, safe corrupt/version classification in `storage.ts`).
  - `dehydrateSector` (`state.ts:600-715`) stores only sparse deltas (`NodeDelta`, `PoiDelta`) against `generateSector(depth, seed)`. On load, `hydrateSector` re-runs procedural generation and overlays saved `PoiDelta` fields (`marketStock`, `stationLevel`, `stationClaimed`, `stationWarehouse`, `stationReserved`, `stationStorageCapacity`, `outpostSettled`, `outpostCargoModules`, `outpostStorage`, `outpostReserved`, etc.).
- **Critical Compatibility Findings:**
  - `dehydrateSector` re-generates base POI definitions (`kind`, `hub`, `station.capabilities`, `market.produces/consumes`) deterministically on every load. Mutable economic data not represented in `PoiDelta` will **vanish on save/reload or sector jump**.
  - `market.lastTickAt` is not saved in `PoiDelta`, and `sectorsByDepth` stores inactive sectors as dehydrated `SectorDelta` snapshots with no offline/away progression catch-up when returning (`Section 10`).
  - `stationClaimed` in `PoiDelta` only saves differences vs `basePoi?.station?.claimed`, and `PoiDelta` uses fractional `marketStock` serialization cleanly (`Math.round(stock * 100)` dirty check), which works well if extended carefully.

### 2.9 Fleet Economic Activity (`src/scripts/engine.ts`, `src/scripts/types.ts`)
- **Existing implementation:**
  - Although `deploy-fleet` UI is locked (`Stage 5 Locked`), `deployFleetVessel`, `setFleetOrder`, `assignFleetCommander`, and `resolveFleetCycle` (`engine.ts:387-459`) remain active in engine simulation.
  - `fleet.cargo`, `fleet.cargoReserved`, and `fleet.cargoCapacity` exist in `types.ts` and `logistics.ts`, **but `resolveFleetCycle` ignores `vessel.cargo` completely.**
- **Critical Violations against Design:**
  - `resolveFleetCycle` runs in `advanceSimulation` outside calendar pause/speed checks and directly mints Credits (`+48..82 * mult` on `'trade'`, `+62..106 * mult` on `'bounty'`, `+24..42 * scale` on `'explore'`), Research Data, and free `ferronium`/`sparklight` cargo without touching any market, buyer, deposit, or cargo hold.

---

## 3. Section 14 Acceptance Criteria Gap Matrix

| # | Spec Criterion (`Docs/latest-prompt.md` §14) | Current Status | Blocking Gap / Evidence |
| --- | --- | --- | --- |
| 1 | Planet has resource deposit but produces nothing without infrastructure | **Missing** | Planets lack `NaturalDeposit` data; `exploreCelestialBody` yields cargo/Data directly without infrastructure. |
| 2 | Extraction facility consumes operational inputs and creates resources | **Missing** | No extraction facilities or recurring input-consuming extraction cycles exist. |
| 3 | Refinery consumes raw resources and produces refined materials | **Broken** | `refineMineralAtStation` prints CR/Data instead of refined goods; no refined goods exist. |
| 4 | Factory consumes refined materials and produces finished goods | **Missing** | Only `outpost_process_ore` exists; no station factories or finished manufacturing goods exist. |
| 5 | Missing inputs prevent production | **Violated** | `tickSectorMarkets` clamps `healthRatio >= 0.25` and keeps producing with `0` inputs. |
| 6 | Energy shortages affect production | **Missing** | Power network (`power.ts`) only models the Flagship; stations/outposts have no power budgets. |
| 7 | Production outputs enter persistent local inventory | **Partial** | `outpost_process_ore` writes to persistent `outpostStorage`, but silently drops excess if full; `tickSectorMarkets` writes to unbounded `market.stock`. |
| 8 | Market cannot sell more than available stock | **Implemented** | `buyHubGood` & `quoteTrade` cap purchases at `Math.floor(stock)`. |
| 9 | Player purchase changes both market inventory & ship cargo | **Implemented** | `buyHubGood` decrements `market.stock` and adds to `state.cargo`. |
| 10 | Player sale changes both ship cargo & market inventory | **Partial** | `sellHubGood` decrements cargo & increments `market.stock`, but has no buyer storage/budget cap. |
| 11 | Credits change correctly in both transactions | **Implemented** | Credits transfer accurately with fee-inclusive `quoteTrade`. |
| 12 | Location retains owner and economic state after leaving & returning | **Partial** | Claimed flags, warehouses, and `marketStock` persist in `PoiDelta`; inactive sector simulation & timestamps do not catch up. |
| 13 | Faction ownership & permissions affect market access | **Missing** | No docking/market access barriers or hostility/embargo checks exist. |
| 14 | Newly discovered planet does not expose commercial info automatically | **Violated** | `generateStarSystem` sets `installationsRevealed: Boolean(hub)` at generation; engine allows trading without survey check. |
| 15 | Existing saves load without losing locations or inventory | **Implemented** | `SCHEMA_VERSION = 3` delta hydration preserves compatible saves cleanly. |
| 16 | Economic updates do not create money/materials without defined source | **Violated** | `tickSectorMarkets` (zero-input production), `refineMineralAtStation`, `resolveFleetCycle`, `bounty_hunt`/`data_buy` contracts, and repeat `exploreCelestialBody` calls create wealth/resources without valid physical sources. |

---

## 4. Section 15 Decisions Requiring Detailed Balancing (Audit Reconciliation)

| Decision Area | Currently Exists in Codebase | Missing / Needs Explicit Spec in Phase B |
| --- | --- | --- |
| **Goods catalogue & classifications** | 11 goods (`good` vs `mineral`) in `goods.ts`. | Finalize separation of raw resources vs refined/intermediate materials vs finished products (reconciling existing IDs for save compatibility). |
| **Planetary resource distributions** | `PLANET_SUBTYPES` + `yieldMult` only. | Deposit types, base quantities, concentration/quality bands, depletion behavior by planet subtype & biome. |
| **Recipe quantities & durations** | 11 `ACTIVITY_RECIPES` (`2–5` Starward hours) + `0.18` consume / `0.36` produce per 20s in `economy.ts`. | Input/output ratios, cycle durations, and by-products for extraction, refining, and manufacturing. |
| **Facility construction & operating costs** | `claim: 140 CR/12 Data/2 Fer`; `settle: 135 CR/2 Rat/2 Wat`; `outpost_cargo_module: 95 CR/1–2 Fer`. | Build costs, upgrade costs, upkeep/operating inputs per new facility category. |
| **Energy consumption & production** | Flagship only (`18+7/lv MW`, `power.ts`). | Station/colony/outpost energy capacity, per-facility MW draw, and brownout slowdown vs halt rules. |
| **Storage capacities** | Ship `26`, Station `44+18/lv`, Outpost `24+16/mod`, Fleet `20–32`. | Commercial port/market storage caps vs private warehouse caps; overflow pause policy. |
| **Population & industrial demand** | Fixed `0.18` per consumed good every 20s. | Settlement/station demand rates tied to facilities, size/tier, and population vs shortage penalties. |
| **Market pricing formulas** | `quoteTrade` + `getDynamicMarketPrice` (`5%` / `2%` fee, `0.9` anti-flip ceiling, scarcity curve). | Keep existing `quoteTrade` core; decide whether `createMarketForPoi` only stocks produced/consumed/available goods and how tariffs scale by faction relation. |
| **Faction specializations & ownership** | `league`, `guild`, `syndicate`; inconsistent `HUB_PROFILES.demand` vs `HUB_CHAINS.consumes`. | Unify `HUB_PROFILES` & `HUB_CHAINS`; set standing thresholds (hostile/restricted/neutral/allied) and claiming/ownership policy. |
| **NPC logistics abstraction** | None (currently `resolveFleetCycle` prints money). | Replace fictitious fleet cash printing with cargo-carrying fleet logistics or bounded NPC import/export supply flows. |
| **Simulation frequency** | `marketTickSec = 20` real sec (unlinked from calendar). | Migrate market/production/consumption cycles onto `calendar.simTimeMs` (Starward hours/cycles) with bounded offline catch-up and pause compliance. |

---

## 5. Recommended Phase B Entry Boundary

Before writing production simulation (Phase C) or commerce updates (Phase D), **Phase B — Economic Data Foundation** should:
1. Reconcile the `goods.ts` classification model (`raw` / `intermediate` / `finished`) while keeping existing `GoodId`s valid for existing v3 saves.
2. Unify `HUB_PROFILES` and `HUB_CHAINS` into one canonical table.
3. Define schemas (in `types.ts` + deterministic generators in `procedural.ts` + `PoiDelta` persistence in `state.ts`) for `NaturalDeposit`, station/planet `FacilityInstance`, facility energy state, `MarketState` capacity/access policy, and `TransactionRecord` / migration defaults—without yet altering gameplay balance or implementing Phase C–F loops in the same pass.
