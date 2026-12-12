# Recovery Task 01 — Implementation Report
## Rebuild the Flight, Approach, Docking and Undocking Foundation

### 1. Initial Implementation Findings
Investigation of the codebase prior to Recovery Task 01 showed that sector-scale transit (`shipTravel`) was already modeled in simulation state, whereas orbital/local ship navigation inside a star system was incomplete or absent:

- **Sector warp (`warpToSystem`, `shipTravel`, `advanceSimulation`, `completeFlagshipArrival`):** Already functioned as an authoritative simulation process. `warpToSystem` created `state.shipTravel`, `advanceSimulation` progressed `elapsedMs`, paused when speed was `0` or critical alert lock was active, scaled continuously, supported mid-flight rerouting without teleportation, and invoked `completeFlagshipArrival` on completion.
- **UI animation loop (`computeLiveShipTarget`, `ensureShipAnimationLoop`, `starMap.ts`):** `computeLiveShipTarget` and `ensureShipAnimationLoop` interpolated `.flagship-sprite[data-flagship="sector"]` smoothly on `requestAnimationFrame` for sector flight, while inside star system view the flagship had no local coordinates, no local flight trajectory, and no system-map flagship sprite.
- **Station & POI interactions (`dockAtStation`, markets, refining, outposts, surveys, warehouse):** `dockAtStation` only checked `state.currentNodeId === nodeId`, updated `poi.station.lastDockAt`, and granted immediate Hull HP and Warp Charge bonuses without tracking whether the flagship was physically near the station or docked. Station trading, refining, warehouse transfers, faction contracts, outpost settling, planetary surveys, mining belts, and facility activities checked only system identity (`currentNodeId === nodeId`) and lacked approach-range or docked-state enforcement.
- **Persistence (`SCHEMA_VERSION = 3`):** Saves stored `currentNodeId`, `currentPoiId`, and `shipTravel`, with no fields for orbital coordinates, active orbital flight, or docked state.

### 2. Flight Model Chosen and Why
We implemented a **two-scale authoritative simulation model** built directly inside `GameState`:

- **Why authoritative state rather than UI-only interpolation:** Putting `localPosition`, `localFlight`, and `dockedStation` directly into `GameState` makes orbital movement, arrival, approach range, docking, pause behavior, speed scaling, save/load persistence, offline catch-up, and UI rendering read from a single source of truth.
- **Scale separation:** Sector jumps model multi-light-year interstellar warp routes (`shipTravel` with `scope: 'sector'`), whereas local system flight models sublight orbital transit (`localFlight` with `scope: 'system'`) inside the active 900x520 system coordinate space.
- **UI projection:** SVG map rendering (`renderStarMap`), HUD indicators (`renderHudBar`), context drawers (`renderContextDrawerHtml`), facility popups (`renderPopupHtml`), and `StarwardShell`'s `requestAnimationFrame` loop (`ensureShipAnimationLoop`) strictly project `getFlagshipSectorPosition(state)`, `getFlagshipLocalPosition(state)`, and `isDockedAt(state, ...)`.

### 3. Files Changed and Their Responsibilities
- **`src/scripts/types.ts`:** Added `LocalShipPosition`, `LocalFlightState`, and `DockedStationState`, plus corresponding `GameState` fields and optional backwards-compatible `CompactSavePayload` fields.
- **`src/scripts/state.ts`:** Added orbital entry/center constants (`SYSTEM_ENTRY_X`, `SYSTEM_ENTRY_Y`), geometry/range helpers (`clampSystemCoord`, `getPoiApproachRangePx`, `getPoiDockingRangePx`, `getPoiApproachPoint`, `getStationMoorPosition`, `getStationUndockPosition`, `getFlagshipLocalPosition`, `getDistanceToPoi`), boolean predicates (`isDockedAt`, `isWithinApproachRange`, `isWithinDockingRange`), updated `createFreshState` (spawns undocked adjacent to Anchor Station within docking range), `dehydrateState`, and backwards-compatible `hydrateState`.
- **`src/scripts/logistics.ts`:** Updated `getLocationInventoryView` so station transfers require `isDockedAt` (no warp or local transit), outpost transfers require `!isDockedAt` and `isWithinApproachRange`, and fleet transfers require `!shipTravel`.
- **`src/scripts/activities.ts`:** Updated `evaluateRecipeEligibility` (with `targetNodeId` parameter) and `startOrScheduleActivity` so station activities and `research_lab`/`advanced_engineering` ship upgrades require `isDockedAt`, while outpost recipes require `!isDockedAt` and `isWithinApproachRange`.
- **`src/scripts/engine.ts`:** Added `flyToSystemPoi` and `undockFromStation`; hardened `dockAtStation` (requires system, `!shipTravel`, `!localFlight`, and `isWithinDockingRange`, establishes `dockedStation` + moored coordinates, and separates physical docking from recharge cooldown); added `rejectUnlessLocalPoiApproach` and `rejectUnlessDockedAtStation` enforcement across station market trading, warehouse deposits/withdrawals, station claiming/upgrading/refining, faction contracts, outpost settling, celestial surveys, deposit harvesting, and POI card runs; guarded `warpToSystem` and `warpToNeighborSector` when docked; updated `advanceSimulation` and `applyOfflineProgress` to progress `localFlight`.
- **`src/ui/styles.css`:** Added styling for orbital course vectors (`.local-flight-vector`, `.local-flight-trail`, `.nav-vector-local`) and approach/docking collars (`.poi-approach-ring`, `.poi-docked-ring`).
- **`src/ui/starMap.ts`:** Rendered the orbital flagship sprite (`data-flagship="system"`), active local flight trajectory and thruster trail, dashed approach vector + `<N>u` distance indicator for selected POIs, and `APPROACHING` / `DOCKED` rings/badges from simulation state.
- **`src/ui/hud.ts`:** Updated `locationShort` and `.in-transit` indicator to show `Docked · <Station>`, `Approach → <POI>`, or `Transit → <Node>`.
- **`src/ui/panels.ts`:** Updated context drawers for flagship, nodes, and system POIs with live distance/range readouts and touch-accessible `Fly to <Name>`, `Dock`, and `Undock` buttons, and ensured power/calendar/activity drawers evaluate eligibility against `curNode.id`.
- **`src/ui/popups.ts`:** Added inline approach/docking status banners and quick actions in `renderSystemPoiPopup`, prevented warp UI when docked in `renderNodePopup` with an `Undock` button, and gated station/POI service buttons from simulation state.
- **`src/ui/shell.ts`:** Wired `fly-poi` and `undock-station` actions, prevented sector-jump overlays from closing when warp rejects, scoped `visualShipPos` cleanly across `'sector'` vs `'system'` views, interpolated orbital flagship sprite position/heading in `computeLiveShipTarget` / `ensureShipAnimationLoop`, and updated live orbital telemetry timers.
- **Tests:** Created `tests/flightAndDocking.test.ts` and updated legacy test fixtures (`tests/coreCorrections.test.ts`, `tests/crewScoping.test.ts`, `tests/prototypeSystems.test.ts`, `tests/tradeEconomy.test.ts`) to perform valid orbital flight, docking, and undocking instead of bypassing physical distance.

### 4. How Sector Travel Differs from Local Movement
| Dimension | Sector Warp (`shipTravel`) | Local Orbital Flight (`localFlight`) |
| --- | --- | --- |
| **Scale & Domain** | Interstellar travel between star nodes (`sector` map, light-years). | Sublight maneuvering between POIs inside the active system (`system` map, orbital units). |
| **Prerequisites** | Revealed target node, within LY range, powered `warpDrive`, sufficient warp charge/reserve, must be undocked. | Same system, `!shipTravel`, not docked at a station, powered `engines`, valid non-consumed POI outside current approach range. |
| **Resource Cost** | Consumes Warp Charge and Reserve power. | No warp charge cost; scales with ship `driveLevel` / cruise speed multiplier. |
| **Duration & Speed Scaling** | `1400–6200 ms` base; simulation speed scales up to `4x`. | `1100–5200 ms` base; simulation speed scales `1x–3x` so accelerated sim speeds remain continuous without teleporting. |
| **Completion State** | Enters target system, clears docking/flight, spawns flagship at system entry (`SYSTEM_ENTRY_X`, `SYSTEM_ENTRY_Y`). | Enters POI approach perimeter (`getPoiApproachPoint`), sets `currentPoiId`, unlocks local POI interactions and station docking. |

### 5. Approach, Docking and Undocking Behavior
- **Approach:** `flyToSystemPoi` computes an exact standoff point (`getPoiApproachPoint`) along the vector from current flagship position toward the target POI so the ship halts cleanly outside the body's sprite (`poi.size + 14`) and inside `getPoiApproachRangePx(poi)`. Mid-flight reroutes (`flyToSystemPoi` to another POI) start from the exact current interpolated `getFlagshipLocalPosition(state)` with zero teleportation.
- **Docking (`dockAtStation`):** Rejected during `shipTravel`, in the wrong system, while `localFlight` is active, when targeting non-station POIs, or when outside `getPoiDockingRangePx(poi)`. On success, sets `state.dockedStation = { depth, nodeId, poiId }`, sets `state.currentPoiId = poi.id`, clears `localFlight`, and moors `localPosition` to `getStationMoorPosition(poi)`. Physical docking still succeeds if the station's HP/warp recharge bay is on cooldown (notifying remaining cooldown seconds without blocking station services).
- **Undocking (`undockFromStation`):** Clears `state.dockedStation` and `state.localFlight`, places `state.localPosition` at `getStationUndockPosition(stPoi)` outside the station perimeter (but still near enough to re-dock without extra transit if desired), immediately revokes docked-only station services, and unlocks sublight thrusters (`fly-poi`) and warp drives (`warpToSystem` / `warpToNeighborSector`).

### 6. Engine-Level Location Validation
All spatial rules are enforced inside `engine.ts`, `logistics.ts`, and `activities.ts` (never UI-only):
- **Docked-only services (`rejectUnlessDockedAtStation` / `isDockedAt`):** `claimSystemStation`, `upgradeSystemStation`, `refineMineralAtStation`, station market `buyHubGood` / `sellHubGood`, `depositWarehouseGood`, `withdrawWarehouseGood`, `acceptFactionContract`, `refreshFactionContracts`, station storage transfers (`transferCargoBetweenLocationsAction`), `station` facility recipes, and `ship` recipes requiring `research_lab` or `advanced_engineering`.
- **Approach-range-only services (`rejectUnlessLocalPoiApproach` / `isWithinApproachRange` + `!isDockedAt`):** `exploreCelestialBody`, `quickCollectSmallPoi`, planetary hub `buyHubGood` / `sellHubGood`, `settlePlanetOutpost`, `startCardRun` with a POI (`mining` belts, `encounter` signals), outpost cargo transfers, and `outpost` recipes.
- **Warp & Flight locks:** `warpToSystem` and `warpToNeighborSector` reject while `dockedStation` is set; `flyToSystemPoi` rejects while docked or in sector warp transit; `launchSystemPoiMission` remains usable from anywhere in the active system (when not in warp transit) because probes and shuttle dispatches are remote orbital launches.

### 7. Save Compatibility and Migration Details
- Kept `SCHEMA_VERSION = 3` intact so existing saves remain loadable without breaking slots or wiping progress.
- Added optional `localPosition`, `localFlight`, and `dockedStation` fields to `CompactSavePayload`, serialized in `dehydrateState`.
- In `hydrateState`:
  - Modern v3 payloads validate and restore `localFlight`, `dockedStation`, and clamped `localPosition` coherence (recomputing in-flight coordinates from `localFlight` progress).
  - Legacy v3 payloads lacking the new fields safely migrate:
    - If `shipTravel` is null and legacy `currentPoiId` matches a station in `currentNodeId`, `dockedStation` is restored and `localPosition` is placed at `getStationMoorPosition`.
    - If `currentPoiId` matches another active POI, `localPosition` is placed at its approach point (`getPoiApproachPoint`) with `dockedStation = null`.
    - Otherwise, `localPosition` defaults safely outside the Anchor Station perimeter (`getStationUndockPosition`) or at system entry (`SYSTEM_ENTRY_X`, `SYSTEM_ENTRY_Y`), with `dockedStation = null`.

### 8. Tests Actually Executed and Their Results
Executed after final edits via `npm test && npm run lint && npm run build`:
- **`npm test` (`node --test --import tsx tests/*.test.ts`):** **56 / 56 tests passed, 0 failed** across all suites (`tests/coreCorrections.test.ts`, `tests/crewScoping.test.ts`, `tests/flightAndDocking.test.ts`, `tests/prototypeSystems.test.ts`, `tests/storage.test.ts`, `tests/tradeEconomy.test.ts`, `tests/uiNavigation.test.ts`).
  - `tests/flightAndDocking.test.ts` verified orbital flight launch, wrong-system/consumed/unpowered/warp-transit rejections, continuous progression, speed/pause behavior, mid-flight rerouting without teleportation, arrival within approach range, engine-level validation across all station and POI services, remote probe dispatch continuity, docking range/state/cooldown behavior, undocking cleanup, v3 save/load + legacy v3 migration, and HUD/SVG/drawer/popup projection.
- **`npm run lint` (`tsc --noEmit`):** Passed with **0 errors**.
- **`npm run build` (`vite build`):** Passed cleanly (`31 modules transformed`, built `dist/index.html`, `dist/assets/*.css`, `dist/assets/*.js` in `160ms`).

### 9. Known Limitations
- **System POI layouts remain non-orbiting (`x, y`):** Orbital bodies stay at deterministic fixed coordinates around their star rather than continuously revolving in real time; `localFlight` navigates to fixed POI coordinates rather than leading moving orbits.
- **No direct click-anywhere free-flight in empty orbital void:** Players select discovered POIs on the system map or in drawers as flight destinations rather than clicking arbitrary empty coordinates.
- **Deterministic sector dehydration:** Base POI coordinates come from deterministic procedural generation (`generateSector`) rather than per-POI saved coordinate overrides, so saves rely on deterministic POI geometry remaining stable across versions.
- **Browser DOM/rAF interpolation was verified via logic & HTML/SVG render assertions in Node tests**, not inside a live interactive Chromium/WebView session during this run.

### 10. What Still Requires Physical Android Testing
The following aspects could not be executed in the headless Node/CLI test harness and require manual verification on a physical Android device (landscape mobile Chrome / WebView):
1. Live visual smoothness and heading rotation of `.flagship-sprite[data-flagship="system"]` under the `requestAnimationFrame` loop across zoom/pan gestures and `1x`–`8x` speed switches.
2. Touch ergonomics and tap-target accuracy on Android screens for selecting small POIs next to the flagship marker, toggling `Fly to <Name>`, `Dock`, and `Undock` inside the context drawer and POI popup without accidental map drag or zoom conflicts.
3. Portrait-to-landscape orientation lock overlay transitions while an orbital flight or docking maneuver is active.
4. Real device IndexedDB persistence across Android app backgrounding/process eviction mid-flight and while docked.
