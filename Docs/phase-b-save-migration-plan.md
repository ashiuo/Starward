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
| **`MarketState` extensions** (`maxStockUnits`, `creditReserve`, `lastTickSimMs`, specialized `allowedGoods`) | `MarketState` (`poi.station.market` / `poi.hub.market`) | `PoiDelta.marketStock` *(existing)* + `PoiDelta.marketLastTickSimMs` + `PoiDelta.marketCreditReserve` | **Mutable** (`stock`, `lastTickSimMs`, `creditReserve`) | Existing `marketStock` preserved; `lastTickSimMs` defaults to `state.calendar.simTimeMs` on first v3 load | `lastTickSimMs` saved in `sectorsByDepth` so return catch-up runs once without double-ticking | Existing `marketStock` preserved intact! `market.lastTickAt` legacy wall-clock timestamp ignored/replaced by `simTimeMs` |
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
2. **Physical Inventories (`cargo`, `shipReservedCargo`, `stationWarehouse`, `stationReserved`, `outpostStorage`, `outpostReserved`, `fleet[].cargo`):** Loaded 1:1. Every existing `GoodId` remains in `GOODS_CATALOG`, so `computeMapCapacityUnits` and `usedCargoWeight` compute identical capacities with zero orphaned items.
3. **Commercial Market Stock (`PoiDelta.marketStock`):** Loaded 1:1. Stock values for non-chain goods that already exist in an old save remain sellable/buyable until naturally traded or depleted, while new production/consumption only operates on the location's active facility/chain goods.
4. **Stations & the Helios Anchor Ownership Contradiction:**
   - **Rule for `node.id === 0` (`Anchor Beacon`, `poi-base-0`) on a legacy save where `stationClaimed` was `true` (or omitted because `basePoi.station.claimed === true`):**
     - Migrate deterministically to `owner: { kind: 'faction', factionId: 'league' }`, `operator: { kind: 'faction', factionId: 'league' }`, `accessPolicy.storageRights: 'leased_storage'` (free starter League berth), preserving `poi.station.warehouse`, `stationLevel`, `stationCrewId`, and `marketStock`.
   - **Rule for non-Anchor stations (`node.id !== 0`) where `pd.stationClaimed === true`:**
     - Preserve player investment! Migrate to `owner: { kind: 'player' }`, `operator: { kind: 'player' }`, `accessPolicy.storageRights: 'owned'`, preserving `stationLevel`, `stationWarehouse`, and `stationCrewId`.
   - **Rule for non-Anchor stations where `pd.stationClaimed !== true`:**
     - Migrate to `owner: { kind: 'faction', factionId: poi.station.faction }`, `accessPolicy.storageRights: 'none'`. Any cargo that was previously placed in an unclaimed NPC station warehouse via the `logistics.ts` bug is **not deleted**: if `warehouse` is non-empty on hydrate, set a one-time legacy grace flag `legacyWithdrawOnly: true` (withdraw-only until empty, deposits blocked) so players never lose stored goods when the exploit is patched!
5. **Discovered Systems, Explored Bodies & Outposts:**
   - `node.revealed`, `node.charted`, `node.entered`, `poi.explored`, `poi.consumed`, `outpostSettled`, `outpostLevel`, `outpostCargoModules` are preserved intact.
   - Legacy `poi.explored === true` automatically sets `deposit.surveyState = 'surveyed'` for that body's deterministic deposits.
   - Legacy `poi.hub && !poi.explored && !outpostSettled` sets `poi.installationsRevealed = false` ONLY if we want hidden hubs going forward, *or* preserves `pd.installationsRevealed` cleanly if already surveyed. (Specifically: keep `pd.installationsRevealed === true` honored; only stop auto-setting `installationsRevealed: true` at generation time for unsurveyed worlds, while keeping Helios Anchor's initial surveyed planet `explored: true`.)
6. **Active `TimedActivity` & `FleetVessel` State:**
   - Existing `activities` (`status: 'scheduled' | 'active'`) remain in `state.activities` and complete using `advanceActivities` on `calendar.simTimeMs`.
   - Existing `fleet` vessels retain their `cargo`, `cargoReserved`, `commanderId`, and `totalCredits/totalData` stats without deletion.
7. **Dirty-Check Safety in `dehydrateSector` (`state.ts:589-715`):**
   - `dehydrateSector` MUST include dirty checks for `depositDeltas`, `facilityDeltas`, `addedFacilities`, `ownershipOverride`, `marketLastTickSimMs`, and `lastSimulatedSimMs`, otherwise sector jumping (`visitUnlockedSector` / `executeSectorJump`) or saving immediately after partial production will discard those states.
