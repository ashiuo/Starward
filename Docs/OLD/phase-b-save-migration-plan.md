# Starward — Phase B: Save Compatibility & Migration Plan (Schema v3)

**Status:** Design Only (`SCHEMA_VERSION = 3` in `src/scripts/state.ts:37` remains unchanged)  
**Source Inspections:** `src/scripts/types.ts`, `src/scripts/state.ts`, `src/scripts/storage.ts`

---

## 1. Existing Schema v3 Architecture Audit

### 1.1 Storage & Validation Pipeline (`src/scripts/storage.ts`)
- **IndexedDB Store:** `starward-frontier-db` (`DB_VERSION = 1`), object stores `saves` (keyPath `'slotId'`) and `meta` (`'activeSlot'`). Falls back to volatile in-memory maps when IndexedDB is unavailable.
- **Strict Version Gate (`storage.ts:600-608`, `state.ts:844-846`):**
  - `loadSlot` validates `isValidPayloadShape(rawPayload)` (checks numeric `schemaVersion`, `currentSector.depth`, `currentSector.seed`) and rejects any save where `rawPayload.schemaVersion !== SCHEMA_VERSION` (`INCOMPATIBLE_SCHEMA` error, preserving the raw IndexedDB entry without overwriting).
  - `hydrateState` returns `createFreshState` if `obj.schemaVersion !== SCHEMA_VERSION || !obj.currentSector`.
  - **Key implication:** As long as `SCHEMA_VERSION` stays `3` and all new fields on `CompactSavePayload`, `SectorDelta`, `NodeDelta`, and `PoiDelta` are **optional and backward-compatible**, existing v3 saves load seamlessly without triggering `INCOMPATIBLE_SCHEMA` or losing progress.

### 1.2 Delta Serialization Structures (`src/scripts/types.ts`, `src/scripts/state.ts`)
1. **`PoiDelta` (`types.ts:236-256`):** Sparse per-POI diff relative to deterministic `generateSector(depth, seed)`:
   - Existing fields: `lastHarvestedAt`, `consumed`, `encounterResolved`, `explored`, `installationsRevealed`, `stationLevel`, `stationClaimed`, `stationCrewId`, `stationWarehouse`, `stationReserved`, `stationStorageCapacity`, `lastDockAt`, `marketStock`, `outpostSettled`, `outpostLevel`, `outpostCrewId`, `outpostStorage`, `outpostReserved`, `outpostCargoModules`.
2. **`NodeDelta` (`types.ts:258-268`):** Stores `revealed`, `charted`, `entered`, `scansCount`, `dmDeposit`, `anomalyResolved`, `poiDeltas: Record<string, PoiDelta>`, `extraRandomPois: SystemPoi[]`, `randomSpawnCount`.
3. **`SectorDelta` (`types.ts:270-275`):** Stores `depth`, `seed`, `nodeDeltas`, `discoveredNeighborIds`.
4. **`CompactSavePayload` (`types.ts:566-611`):** Top-level save snapshot containing player balances (`credits`, `data`, `darkMatter`), `cargo`, `shipReservedCargo`, `reputation`, navigation (`currentNodeId`, `localPosition`, `localFlight`, `dockedStation`, `shipTravel`), `currentSector`, `sectorsByDepth`, `contracts`, `ship`, `powerNetwork`, `calendar`, `activities`, `events`, `crew`, `fleet`, `missions`, `discoveries`, `feed`, and settings.
5. **`dehydrateSector` / `hydrateSector` (`state.ts:589-786`):**
   - `dehydrateSector` re-runs `generateSector(sector.depth, sector.seed)` + `ensureNodeSystem` for entered nodes, compares each `poi` against its deterministic `basePoi`, and emits a `PoiDelta` only if dirty. **Crucial constraint:** Any mutable POI field *not* explicitly checked and emitted inside `dehydrateSector` is silently lost on save/reload or sector jump!
   - `hydrateSector` re-runs `generateSector`, calls `ensureNodeSystem` for entered/charted/dirty nodes, and overlays `NodeDelta` + `PoiDelta` onto the freshly generated base POIs.
6. **`dehydrateState` / `hydrateState` (`state.ts:788-1090`):**
   - `dehydrateState` dehydrates `state.sector` into `currentSector` and merges it into `sectorsByDepth[state.sector.depth]`.
   - `hydrateState` restores missing optional properties with non-destructive fallback defaults (already proven in Recovery Task 01 for `localPosition`, `localFlight`, and `dockedStation`).

---

## 2. Persistence & Hydration Matrix for Every New Mutable Field

Every proposed economic field is classified below by authoritative owner, storage location, deterministic vs. mutable nature, inactive-sector persistence, and v3 load behavior.

| Proposed Field / Subtree | Authoritative Owner | Where Saved (Schema v3 Additive) | Deterministic vs. Mutable | How Restored (`hydrate*`) | Inactive Sector (`sectorsByDepth`) Handling | Behavior on Existing v3 Save Load |
| --- | --- | --- | --- | --- | --- | --- |
| **Base `NaturalDeposit` definitions** (`id`, `resourceId`, `initialQuantity`, `quality`, `difficulty`, `baseRatePerCycle`, `suitableFacilityTypes`) | `StarSystem` POI (`poi.deposits[]`) | **Not saved** (recomputed deterministically) | **Deterministic** from `hashSeed("${sectorSeed}:${depth}:${nodeId}:${poiId}:deposits")` | Generated inside `generateStarSystem` / `ensureNodeSystem` | Re-generated deterministically whenever sector is loaded/entered | Generates matching deposits for existing planets, moons, and asteroid belts immediately |
| **`DepositDelta`** (`remainingQuantity`, `surveyState`, `depleted`) | `PoiDelta` / `poi.deposits[i]` | `PoiDelta.depositDeltas?: Record<string, DepositDelta>` | **Mutable** | Overlay onto matching `deposit.id` inside `hydrateSector` | Preserved in `sectorsByDepth[d].nodeDeltas[n].poiDeltas[p].depositDeltas` | Missing `depositDeltas` initializes `remainingQuantity = initialQuantity`, `surveyState = poi.explored ? 'surveyed' : 'unscanned'`, `depleted = false` |
| **Base/NPC `FacilityInstance` scaffolds** (id, type, base level, owner, recipe options) | `LocationEconomyMeta` (`poi.facilities[]`) | **Not saved** if untouched (generated deterministically for existing hubs/stations) | **Deterministic** baseline + **Mutable** overrides | Generated by `generateStarSystem` for stations/settled hubs, then patched | Re-generated from seed on hydrate + patched from `facilityDeltas` | Maps existing `StationMeta.capabilities` / `PlanetHubMeta.outpostCapabilities` cleanly into initial `FacilityInstance` entries |
| **Player-built & modified `FacilityInstance` records** (`level`, `enabled`, `operationalState`, `owner`, `operator`, `targetDepositId`, `activeRecipeId`, `assignedCrewId`, `inputBuffer`, `outputBuffer`, `construction`) | `PoiDelta` (`poi.facilities[]`) | `PoiDelta.facilityDeltas?: Record<string, FacilityDelta>` + `PoiDelta.addedFacilities?: FacilityInstanceDelta[]` | **Mutable** | Patches deterministic facilities or appends player-built facilities in `hydrateSector` | Stored inside `sectorsByDepth[d]` `PoiDelta`; caught up cleanly on re-entry | Absent in legacy saves -> baseline facilities initialized from legacy `stationLevel` / `stationSpecialty` / `outpostSettled` / `outpostLevel` / `outpostCargoModules` |
| **Persistent `ProductionJob`** (`id`, `facilityId`, `recipeId`, `status`, `inputsConsumedAtStart`, `depositDrawnAtStart`, `outputCommitted`, `progressSimMs`, `durationSimMs`, `lastUpdatedSimMs`) | `FacilityInstance.activeJob` (per POI) | Embedded in `FacilityDelta.activeJob` inside `PoiDelta` | **Mutable** | Restored verbatim on facility; catch-up only processes `simTimeMs - lastUpdatedSimMs` | Frozen in `sectorsByDepth`; caught up once on `visitUnlockedSector` using `lastUpdatedSimMs` | Absent -> `activeJob = null`; existing `TimedActivity` entries continue undisturbed in `payload.activities` |
| **`LocationOwnership` & `AccessPolicy`** (`owner`, `operator`, `storageRights`, `tariffRate`, `embargoedGoods`) | `StationMeta` / `PlanetHubMeta` (`poi.station` / `poi.hub`) | `PoiDelta.ownershipOverride` (only when changed from deterministic baseline) | **Deterministic baseline** + **Mutable** on claim/lease | Baseline computed in `generateStarSystem`; overlaid from `PoiDelta` | Persisted per POI inside `sectorsByDepth` | Legacy `stationClaimed: true` migrated non-destructively (see Section 3.2) |
| **`commercialFacilityDiscovered`** | `SystemPoi` / `LocationEconomyMeta` | `PoiDelta.commercialFacilityDiscovered?: boolean` | **Mutable** (starts `false` for newly generated unsurveyed planets; `true` on stations with ports) | Restored in `hydrateSector`; legacy entered nodes preserve existing visibility (see §3.2 #5) | Persisted in `sectorsByDepth` per POI | Preserved for previously entered/discovered systems; newly entered systems require survey first |
| **`MarketState` extensions** (`maxStockUnits`, `creditReserve`, `lastTickSimMs`, specialized `allowedGoods`) | `MarketState` (`poi.station.market` / `poi.hub.market`) | `PoiDelta.marketStock` *(existing)* + `PoiDelta.marketLastTickSimMs` + `PoiDelta.marketCreditReserve` | **Mutable** (`stock`, `lastTickSimMs`, `creditReserve`) | Existing `marketStock` preserved; `creditReserve` defaults to deterministic port reserve if absent; `lastTickSimMs` defaults to `state.calendar.simTimeMs` | `lastTickSimMs` & `marketCreditReserve` saved in `sectorsByDepth` so return catch-up runs once without double-ticking | Existing `marketStock` preserved intact! Legacy `market.lastTickAt` wall-clock timestamp superseded by `simTimeMs` |
| **Location Power Grid** (`powerCapacityMw`, `generatorFuelState` if any) | `LocationEconomyMeta.powerBudget` | Derived from facilities/station level unless mutable fuel/damage added (`PoiDelta.locationPowerDelta`) | **Deterministic** from facility levels (Phase C) | Recomputed on hydrate from `station.level`, `outpostLevel`, and `facilities` | Recomputed cleanly when sector hydrates | Derived from `station.level` / `outpostLevel` with zero save breakage |
| **Sector catch-up watermark** (`lastSimulatedSimMs`) | `StarSector` / `SectorDelta` | `SectorDelta.lastSimulatedSimMs?: number` | **Mutable** | Stored on `SectorDelta`; defaults to `state.calendar.simTimeMs` if missing | Prevents inactive sectors from ticking multiple times or skipping elapsed time | Absent -> initialized to `state.calendar.simTimeMs` on load so no sudden unsimulated jump occurs |
| **Economic Transaction Ledger** *(optional bounded history)* | `GameState.ledger` | `CompactSavePayload.economyLedger?: TransactionRecord[]` (capped e.g. 100 entries) | **Mutable** | Restored directly in `hydrateState` (`?? []`) | Global player history (`GameState`) | Absent -> `[]` (no data loss) |

---

## 3. Non-Destructive Schema v3 Migration Strategy

### 3.1 Recommendation: Stay on `SCHEMA_VERSION = 3` (Do Not Bump Yet)
- **Why no bump is needed in Phases B–D:** `hydrateState` and `hydrateSector` already tolerate optional fields on `CompactSavePayload` and `PoiDelta` (e.g., `shipReservedCargo`, `localPosition`, `dockedStation`, `powerNetwork`, `calendar`, `activities`). Keeping `SCHEMA_VERSION = 3` means players' existing IndexedDB saves load directly without encountering `INCOMPATIBLE_SCHEMA` errors or requiring a risky destructive migration step.
- **When a future bump to `SCHEMA_VERSION = 4` *would* be justified:** Only if/when a future Phase removes legacy `GoodId`s, drops legacy `station.claimed` / `TimedActivity` formats completely, or restructures `SectorDelta` in a way that cannot be represented additively. Even then, `storage.ts:loadSlot` should invoke an explicit `migrateV3ToV4(raw)` translator instead of rejecting v3 saves.

### 3.2 Concrete Legacy v3 Data Preservation & Reconciliation Rules

When `hydrateState` / `hydrateSector` loads a pre-Phase-C v3 save (where new fields are `undefined`):

1. **Balances (`credits`, `data`, `darkMatter`, `lifetimeCredits`, `lifetimeDarkMatter`):** Loaded 1:1 from `CompactSavePayload`. Never reset or converted.
2. **Physical Inventories (`cargo`, `shipReservedCargo`, `stationWarehouse`, `stationReserved`, `outpostStorage`, `outpostReserved`, `fleet[].cargo`):** Loaded 1:1 across the **6 storage scopes** (`ship`, `station`, `outpost`, `facility_in`, `facility_out`, `fleet`). Every existing `GoodId` remains in `GOODS_CATALOG`, so `computeMapCapacityUnits` and `usedCargoWeight` compute identical capacities with zero orphaned items.
3. **Commercial Market Stock & Liquidity (`PoiDelta.marketStock`, `marketCreditReserve`):**
   - Existing `marketStock` values are loaded 1:1 (separated from player private storage as the 7th container). Non-chain goods already stocked in a pre-Phase-C save remain buyable/sellable until traded out or cleared, while new facility/consumption ticks only operate on the port's active `allowedGoods`.
   - Missing `marketCreditReserve` initializes deterministically to the port's default starting `creditReserve` (`900 + depth * 450` CR for hubs, `1200 + depth * 600` CR for stations) and `maxStockUnits` ceiling so existing markets immediately work under bounded liquidity without breaking player trade routes.
4. **Stations & the Helios Anchor Ownership Contradiction:**
   - **Rule for `node.id === 0` (`Anchor Beacon`, `poi-base-0`) on a legacy save where `stationClaimed` was `true` (or omitted because `basePoi.station.claimed === true`):**
     - Migrate deterministically to `owner: { kind: 'faction', factionId: 'league' }`, `operator: { kind: 'faction', factionId: 'league' }`, `accessPolicy.storageRights: 'leased_storage'` (free starter League berth), preserving `poi.station.warehouse`, `stationLevel`, `stationCrewId`, and `marketStock`.
   - **Rule for non-Anchor stations (`node.id !== 0`) where `pd.stationClaimed === true`:**
     - Preserve player investment! Migrate to `owner: { kind: 'player' }`, `operator: { kind: 'player' }`, `accessPolicy.storageRights: 'owned'`, preserving `stationLevel`, `stationWarehouse`, and `stationCrewId`.
   - **Rule for non-Anchor stations where `pd.stationClaimed !== true`:**
     - Migrate to `owner: { kind: 'faction', factionId: poi.station.faction }`, `accessPolicy.storageRights: 'none'`. Any cargo that was previously placed in an unclaimed NPC station warehouse via the `logistics.ts` bug is **not deleted**: if `warehouse` is non-empty on hydrate, set a one-time legacy grace flag `legacyWithdrawOnly: true` (withdraw-only until empty, deposits blocked) so players never lose stored goods when the exploit is patched!
5. **Definitive Legacy Installation & Market Discovery Resolution (Zero Silent Erasure):**
   - **Explored bodies (`poi.explored === true`):** Keep `poi.explored = true`, `poi.installationsRevealed = true`, `commercialFacilityDiscovered = Boolean(poi.hub || poi.station)`, and set deterministic `deposit.surveyState = 'surveyed'`. All prior player survey work is preserved. (Note: surveying reveals pre-existing geological/installation facts only—it never creates a settlement, market, stock, or trading permission.)
   - **Previously entered systems with pre-existing hubs (`nd.entered === true` & `poi.hub` present in a legacy save where `pd.commercialFacilityDiscovered === undefined`):**
     - **Do NOT reset `poi.installationsRevealed` to `false`!** Because legacy v3 `generateStarSystem` set `installationsRevealed: Boolean(hub)`, a player returning to a system they already entered may already know that hub's presence and market prices. On legacy hydration (`pd.commercialFacilityDiscovered === undefined && nd.entered === true`), preserve `poi.installationsRevealed = pd.installationsRevealed ?? true` and set `commercialFacilityDiscovered = true` (explicitly hydrating any legacy `pd.marketStock` intact).
   - **Unentered systems (`!nd.entered`) & newly generated systems after Phase C:**
     - New/unentered planets generate with `installationsRevealed: false` and `commercialFacilityDiscovered: false` (except Anchor's initial surveyed home planet `node 0, planet-0`), requiring a local planetary/sensor survey (`exploreCelestialBody` / survey probe) before revealing pre-existing surface installations, deposits, or commercial facilities. A mining facility alone does not imply a market.
   - **Existing Stations (`poi-base-*`):** Space station beacons remain visible at fixed coordinates once a system is entered (`hasCommercialInfrastructure: Boolean(poi.station.market)`, `commercialFacilityDiscovered: true`), while market access still obeys `isDockedAt` and faction `accessPolicy`.
6. **Active `TimedActivity` & `FleetVessel` State:**
   - Existing `activities` (`status: 'scheduled' | 'active'`) remain in `state.activities` and complete using `advanceActivities` on `calendar.simTimeMs`.
   - Existing `fleet` vessels retain their `cargo`, `cargoReserved`, `commanderId`, and `totalCredits/totalData` stats without deletion.
7. **Dirty-Check Safety in `dehydrateSector` (`state.ts:589-715`):**
   - `dehydrateSector` MUST include dirty checks for `depositDeltas`, `facilityDeltas`, `addedFacilities`, `ownershipOverride`, `commercialFacilityDiscovered`, `marketCreditReserve`, `marketLastTickSimMs`, and `lastSimulatedSimMs`, otherwise sector jumping (`visitUnlockedSector` / `executeSectorJump`) or saving immediately after partial production/trades will discard those states.
