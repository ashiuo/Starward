# Recovery Task 02 Report: Free Course Plotting, Probe Launch Origin & Exploration-Gated Markets

## 1. Original Root Causes

1. **Probe & Crew Launch Origin Hardcoding (`src/scripts/engine.ts`, `src/scripts/types.ts`, `src/ui/starMap.ts`)**:
   - `ActiveMission` stored only `nodeId` / `poiId` targets and lacked authoritative origin fields (`originNodeId`, `originX`, `originY`).
   - `renderStarMap` rendered active mission crafts starting at `(cx, cy)` (`450, 260` in system view) or the flagship's *current* live coordinates rather than the coordinates where the probe or crew expedition launched. Moving the flagship mid-mission shifted the rendered launch origin retroactively.
   - `launchSystemPoiMission` computed flat durations independent of the flagship's local distance to the target POI.

2. **Nearest-POI Fallback & Missing Arbitrary-Coordinate Course Plotting (`src/scripts/types.ts`, `src/scripts/engine.ts`, `src/ui/panels.ts`, `src/ui/shell.ts`)**:
   - `LocalFlightState.targetPoiId` was strictly typed as `string` (POI-only), with no coordinate-only target path (`targetPoiId: null`) or cancellation action.
   - Selecting open space rendered an empty-space drawer that fell back to `"Inspect Nearest"` (substituting the nearest star/POI instead of supporting open-space plotting), and clicking `inspect-space` inside a system forcefully exited back to the sector map.
   - Tapping empty space on the system SVG did not select coordinates directly for free plotting.

3. **Spoiled Unsurveyed Planetary Markets & Missing Engine/Reserve Enforcement (`src/scripts/procedural.ts`, `src/scripts/economy.ts`, `src/scripts/state.ts`, `src/scripts/engine.ts`, `src/ui/panels.ts`, `src/ui/popups.ts`, `src/ui/starMap.ts`)**:
   - Procedural planets with `hub` metadata were immediately identifiable and trade-accessible in UI drawers, market tabs, supply-chain cards, and SVG beacons/heat overlays before surveying.
   - `Anchor I` (`planet-0`) defaulted to `explored: true, installationsRevealed: true` while still carrying a hub, creating an inconsistent discovery state.
   - Market trading lacked a shared 7-stage access gate separating body discovery, surface survey, installation reveal, commercial facility discovery, market existence, physical proximity/docking, faction embargo, and bounded NPC buyer `creditReserve` liquidity across both engine and UI.

---

## 2. Exact Files Modified & Created

### Source Code
- `src/scripts/types.ts`
- `src/scripts/economy.ts`
- `src/scripts/procedural.ts`
- `src/scripts/state.ts`
- `src/scripts/engine.ts`
- `src/ui/starMap.ts`
- `src/ui/hud.ts`
- `src/ui/panels.ts`
- `src/ui/popups.ts`
- `src/ui/shell.ts`

### Tests
- `tests/coreCorrections.test.ts` (updated Anchor hub test to survey `hubPoi` prior to `sellHubGood`)
- `tests/tradeEconomy.test.ts` (updated synthetic `makeTradeWorld` test POI with explicit discovery flags)
- `tests/navigationAndExploration.test.ts` (created comprehensive automated suite for Recovery Task 02)

### Reports & Documentation
- `Docs/recovery-task-02-navigation-and-exploration-report.md`
- `Docs/latest_answer.md`

---

## 3. New Authoritative Flight State

- **`LocalFlightState` (`src/scripts/types.ts`)**:
  - `targetPoiId: string | null` (`null` represents an arbitrary-coordinate free course; non-null represents a POI approach).
  - `destinationLabel?: string` (e.g., `"(210, 165)"` for coordinate flights).
  - `fromX`, `fromY`, `toX`, `toY`, `elapsedMs`, `durationMs`, `headingDeg`, `nodeId`, `scope: 'system'`.
- **`validateSystemCoordinates(x, y)` (`src/scripts/state.ts`)**:
  - Enforces finite numeric coordinates within system map bounds (`SYSTEM_MIN_X = 24`, `SYSTEM_MAX_X = 876`, `SYSTEM_MIN_Y = 24`, `SYSTEM_MAX_Y = 496`).
- **Simulation Resolution (`src/scripts/engine.ts`)**:
  - `flyToSystemCoordinates(state, nodeId, targetX, targetY, now)` validates system presence, warp state, docked state (`Must undock`), engine power (`isModulePowered(state, 'engines')`), and bounds; computes start position from authoritative current `localPosition` (or current interpolated position during active `localFlight` for seamless mid-flight rerouting).
  - `cancelLocalFlight(state, now)` halts active local flight at its current authoritative `(x, y, headingDeg)` coordinates and clears `state.localFlight` without snapping to any POI.
  - `completeLocalArrival` handles `targetPoiId === null` by landing at exact `(toX, toY)`, preserving `currentPoiId` only if actually within an adjacent POI's approach radius, and clearing `currentPoiId` otherwise.
  - All celestial bodies (planets, moons, stations, asteroid belts) remain strictly at fixed `(x, y)` coordinates (**Absolute No-Orbit Rule** preserved).

---

## 4. Probe and Crew Launch-Origin Implementation

- **`ActiveMission` (`src/scripts/types.ts`)**:
  - Added `originNodeId?: number`, `originX?: number`, `originY?: number`.
- **Origin Capture & Distance-Aware Duration (`src/scripts/engine.ts`)**:
  - `dispatchCrewMission` and `launchProbeMission` (sector scope) record the flagship's exact authoritative sector position via `getFlagshipSectorPosition(state)` (including mid-warp interpolated coordinates).
  - `launchSystemPoiMission` (system scope) records `originNodeId`, `originX`, and `originY` from `getFlagshipLocalPosition(state)` (including mid-flight coordinates) and scales travel duration by Euclidean distance from `(originX, originY)` to `(poi.x, poi.y)`.
- **SVG Rendering (`src/ui/starMap.ts`)**:
  - Both system and sector `craftsSvg` render `.live-craft` trajectories from `m.originX` / `m.originY` when present, falling back cleanly for legacy missions that lack origin fields.

---

## 5. Arbitrary-Coordinate Navigation Behavior

- **Selection & Preview (`src/ui/starMap.ts`, `src/ui/panels.ts`, `src/ui/hud.ts`, `src/ui/shell.ts`)**:
  - `ContextSelection` `empty` variant carries optional `nodeId?: number`.
  - Clicking open space on the system SVG (`StarwardShell.handleClick`), long-pressing open space (`handleMapLongPress`), or tapping `Coords` (`inspect-space`) while in system view selects exact system coordinates without leaving system view and without substituting the nearest star or POI.
  - `"Inspect Nearest"` has been completely removed from open-space inspection drawers (`renderContextDrawerHtml`).
  - `renderStarMap` draws a coordinate target reticle (`data-coord-reticle="true"`) and dashed vector preview with distance in units (`u`), plus destination crosshair/ring for active coordinate flights.
  - `renderContextDrawerHtml` shows `Plot Course` / `Reroute Here`, `Cancel Active Course`, current coordinates, distance, and explicit gating reasons (docked, warp transit, engines off, remote system, or invalid bounds).
  - Invalid coordinates passed to `fly-coords` return a warning toast via `flyToSystemCoordinates` while leaving the player's current selection intact (no nearest-target fallback).
  - Existing Recovery Task 01 POI approach and station docking requirements cannot be bypassed by plotting coordinates near a station or planet.

---

## 6. Market Discovery and Access Rules

- **Distinct 7-Stage Gate (`evaluateMarketAccess(state, nodeId, poiId)` in `src/scripts/state.ts`)**:
  1. **Celestial body discovered**: `node.revealed` and (`node.entered` or flagship present) and valid non-consumed POI.
  2. **Market physically accessible** *(pre-checked for warp/wrong-system/local-flight/station-docking/non-station approach range without leaking whether an unsurveyed body contains a hub)*.
  3. **Celestial body surveyed**: `poi.explored === true`.
  4. **Existing installations revealed**: `poi.installationsRevealed === true`.
  5. **Market actually exists**: `poi.hasCommercialInfrastructure` and real market present (never on deposits, asteroid belts, encounters, or uninhabited planets).
  6. **Commercial facility discovered**: `poi.commercialFacilityDiscovered === true`.
  7. **Player permitted to trade**: `reputation[faction] > -40` (no active trade embargo).
- **Non-Spoiling Initial Generation & Survey Behavior (`src/scripts/procedural.ts`, `src/scripts/engine.ts`)**:
  - All procedurally generated planets (including `Helios Anchor I`) start `explored: false`, `installationsRevealed: false`, `commercialFacilityDiscovered: false`, with `hasCommercialInfrastructure: Boolean(hub)` and non-spoiling `Unconfirmed ...` copy.
  - `exploreCelestialBody` reveals `installationsRevealed = true` and sets `commercialFacilityDiscovered = true` **only** when pre-existing commercial infrastructure is already present; surveying never conjures hubs, markets, stock, or trade permissions.
- **Engine & UI Parity + Bounded Liquidity (`src/scripts/economy.ts`, `src/scripts/engine.ts`, `src/ui/panels.ts`, `src/ui/popups.ts`, `src/ui/starMap.ts`)**:
  - `buyHubGood` and `sellHubGood` enforce `evaluateMarketAccess` directly in the engine.
  - Markets carry bounded `creditReserve` / `maxCreditReserve` (regenerated by `tickSectorMarkets`); `sellHubGood` rejects sales exceeding NPC buyer liquidity and deducts paid credits from `creditReserve` (while `buyHubGood` adds purchase proceeds up to `maxCreditReserve`).
  - `starMap.ts` hides planet hub beacons, archetype labels, and economy heat rings until `commercialFacilityDiscovered`; `panels.ts` hides the Commercial Market tile/details until surveyed; `popups.ts` disables/blocks the Market tab and `good:*` supply-chain entries for unrevealed hubs.

---

## 7. Save Compatibility and Migration Behavior

- **Schema Version**: Maintained `SCHEMA_VERSION = 3` cleanly and non-destructively.
- **Sector Delta (`SectorDelta` & `PoiDelta` in `src/scripts/types.ts`, `src/scripts/state.ts`)**:
  - Task 02 saves emit `marketDiscoveryModel: 2`, per-POI `commercialFacilityDiscovered`, and `marketCreditReserve`, preserving undiscovered and discovered planetary hubs accurately across save/load round-trips.
  - Legacy pre-Task-02 v3 saves (lacking `marketDiscoveryModel`) trigger `isLegacyMarketSave` during `hydrateSector`: any planetary hub already exposed in an entered/charted system or holding persisted `explored`, `installationsRevealed`, `outpostSettled`, or `marketStock` preserves `explored = true`, `installationsRevealed = true`, `commercialFacilityDiscovered = true`, and its exact persisted `marketStock`.
- **Flight & Missions (`hydrateState`)**:
  - Preserves `ActiveMission` `originNodeId`, `originX`, `originY` when present while seamlessly supporting legacy missions without origin fields.
  - Hydrates `LocalFlightState` with both POI targets and `targetPoiId: null` free-coordinate courses (validating bounds via `validateSystemCoordinates`).

---

## 8. Tests Executed and Actual Results

- **`npm test`** (`node --import tsx --test tests/*.test.ts`):
  - **62 / 62 tests passed (0 failed, 0 skipped)** across all 8 test suites (`coreCorrections.test.ts`, `crewScoping.test.ts`, `flightAndDocking.test.ts`, `navigationAndExploration.test.ts`, `prototypeSystems.test.ts`, `storage.test.ts`, `tradeEconomy.test.ts`, `uiNavigation.test.ts`).
  - `tests/navigationAndExploration.test.ts` verified:
    - Authoritative probe & crew launch origins (`originX`, `originY`, `originNodeId`), distance-scaled duration, SVG rendering from launch coords, arrival, save/load preservation, and legacy mission compatibility.
    - Arbitrary coordinate selection, `flyToSystemCoordinates` plotting, continuous simulation progression & exact arrival, mid-flight rerouting, `cancelLocalFlight`, invalid-coordinate/remote/undocked/unpowered rejections, `StarwardShell` open-space SVG clicking & selection preservation, absence of `"Inspect Nearest"`, and preservation of Task 01 approach/docking rules.
    - All 7 exploration-gated market stages enforced identically across engine and UI (`panels.ts`, `popups.ts`, `starMap.ts`), non-spoiling barren/mining sites, buyer `creditReserve` liquidity limits, faction embargoes, Task 02 save round-trip, and legacy v3 save preservation.
    - Absolute No-Orbit Rule verification across 24-hour simulation advancement and warps.
- **`npm run lint`** (`tsc --noEmit`): Passed with 0 TypeScript errors.
- **`npm run build`** (`vite build`): Succeeded (31 modules transformed; `dist/index.html`, `dist/assets/index-DazAiBlV.css`, `dist/assets/index-Cx4TdTv_.js` built cleanly in 169ms).

---

## 9. Remaining Limitations & Repository Notes

- **No Git Repository in Workspace**: The workspace (`/app/applet`) does not contain a `.git` repository (`git status` returns exit code 128), so no git commit hash was created or claimed.
- **No Phase C Economy Implemented**: As scoped by Recovery Task 02, Phase C production chains, planetary deposits/facilities, and factory conversion remain unimplemented.
- **Synthetic DOM in Node Tests**: UI interaction tests (`StarwardShell`) execute against a lightweight mock DOM/SVG stage in Node rather than a real Chromium/WebView DOM engine.

---

## 10. Device-Level Verification Still Required

1. **Real-Device Touch & Pinch/Pan vs Tap Disambiguation**: Verify on mobile touchscreen browsers/Android WebView that single-tap open-space coordinate selection on `.map-svg`, two-finger pinch/pan (`MapViewportController.shouldSuppressClick()`), and long-press coordinate selection feel responsive without accidental course plotting during map pans.
2. **Real-Browser `requestAnimationFrame` & Responsive Layout**: Verify in a live desktop/mobile browser that mid-flight course vectors, target reticles, craft launch trails (`originX`, `originY`), and the coordinate-plotting contextual drawer remain crisp and free of clipping across portrait/landscape viewports.
