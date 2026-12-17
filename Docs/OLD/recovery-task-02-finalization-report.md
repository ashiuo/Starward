# Starward — Recovery Task 02 Finalization Report

**Task:** Recovery Task 02 Finalization (System Map Interaction, Calendar-Synced Economy, Market Console, Cargo Clarity, Exploration Integrity)  
**Save Schema:** Preserved at `SCHEMA_VERSION = 3` (`src/scripts/state.ts`)  
**Scope Boundary:** Finalizes Recovery Task 02 without beginning Phase C economic/factory implementation.

---

## 1. Original Problems and Their Root Causes

1. **Orbit Graphics & Pointer Obstructions:** `src/ui/starMap.ts` still rendered decorative `.orbit-ellipse` rings around planets and `.binary-orbit-ring` circles around binary stars, while CSS (`src/ui/styles.css`) defined `.orbit-ellipse` / `.binary-orbit-ring` rules and left wide SVG elements (`asteroidBeltArcSvg` with `stroke-width="18"`, binary/central star overlays, moon tethers, live-craft vectors, and selection outlines) without explicit `pointer-events="none"`, risking hit interception around nearby open space and smaller objects (especially moons rendered before or overlapped by planets).
2. **Market Tick Bypassing Starward Calendar & Offline Progress:** `advanceSimulation()` called `tickSectorMarkets(state, realDeltaSec, now)` unconditionally *outside* the Starward calendar clock gate (`if (state.calendar.speed > 0 && !state.calendar.pausedByCriticalEvent)`), so markets ticked using unscaled real-time seconds even when the game was paused (`speed === 0` or `pausedByCriticalEvent === true`), failed to scale with `2x` / `4x` / `8x` calendar speeds, and could skip or miss bounded catch-up during `applyOfflineProgress()`.
3. **Market UI Readability & Incomplete Station Support:** `src/ui/popups.ts` rendered planetary hub markets as an inline table of all `GOODS_LIST` rows with tiny per-row buttons and no dedicated Order Ticket, supply-chain overview, credit-reserve liquidity bar, or post-trade feedback banner; Space Stations lacked a dedicated UI tab exposing `station.market` despite `economy.ts` and `engine.ts` already supporting station trading.
4. **Cargo Transfer Access & Destination Clarity:** `src/scripts/logistics.ts` checked `poi.station.claimed` without requiring docking (`isDockedAt`), contradicting `engine.ts` (`rejectUnlessDockedAtStation`) and confusing players; `renderCargoTransfersPopupHtml` displayed inaccessible remote/unclaimed targets mixed alongside physically connected local facilities without clearly separating Storage from Commercial Markets.
5. **Planetary Exploration Farming & UI Ambiguity:** Calling `exploreCelestialBody()` on an already surveyed body without commercial infrastructure could still fall through or fail to lock out repeat rewards, unmanned probe survey completion (`probeSurveyed`, `probeSurveyCount`) was not persisted in Schema v3 POI deltas, and celestial body drawers/popups did not clearly distinguish Known vs. Unknown state, Surface Survey vs. Unmanned Probes, or pre-existing infrastructure vs. resource potential.
6. **Residual `"Orbital"` Terminology:** Multiple UI labels, toasts, and internal helper identifiers still referred to `"orbital map"`, `"orbital approach"`, and `"orbital flight"` despite Starward enforcing fixed planetary/lunar positions with zero orbital mechanics.

---

## 2. What Was Already Implemented Before This Task

Before Task 02 Finalization began, the codebase already contained:
- Authoritative launch-origin fields (`originNodeId`, `originX`, `originY`) captured on `ActiveMission` in `engine.ts`, hydrated/dehydrated in `state.ts`, and rendered as live craft vector origins in `starMap.ts`.
- Free local coordinate flight (`flyToSystemCoordinates`, `cancelLocalFlight`, `targetPoiId: null`, clamping/validation via `clampSystemCoord` / `validateSystemCoordinates`) with mid-flight rerouting, docking/undocking rules (`dockAtStation`, `undockFromStation`), and clean empty-space selection (`kind: 'empty'`, no `"Inspect Nearest"` substitution).
- 7-stage `evaluateMarketAccess()` gating in `state.ts` and `buyHubGood` / `sellHubGood` / `quoteTrade` enforcement in `engine.ts` and `economy.ts`, plus Schema v3 `marketDiscoveryModel: 2` compatibility handling.
- Fixed deterministic coordinates (`x`, `y`) for all celestial POIs (`planet`, `moon`, `base`, `asteroids`, `deposit`, `encounter`) in `procedural.ts`.

---

## 3. What Was Changed

- **Eliminated Orbit Visuals & Pointer Obstructions:** Removed all `.orbit-ellipse` and `.binary-orbit-ring` SVG markup and CSS classes; ensured decorative map overlays, trails, rings, wide asteroid belt arcs, moon tethers, and selection rings use `pointer-events="none"`; ordered `moon` POIs to render after planets and tightened hit target radii (`11` for moons, `Math.max(13, poi.size + 5)` for planets/stations, `Math.max(15, poi.size + 8)` for belts) and long-press fallback radii; renamed user-facing `"orbital"` terminology to local/system terminology while preserving `StationSpecialty = 'Orbital'` and `orbitRadius` generation fields for Schema v3 save compatibility.
- **Calendar-Synchronized Economy Ticks:** Moved `tickSectorMarkets()` inside the calendar clock gate in `advanceSimulation()` using `starwardMsToRealSecAt1x(simDeltaMs)` so markets freeze cleanly when paused (`speed === 0` or `pausedByCriticalEvent`), scale proportionally with calendar speed, and execute deterministically inside `applyOfflineProgress()` at `1x` capped at `24h` without double-ticking `state.lastTick`.
- **Redesigned Commercial Market Console:** Replaced the old inline spreadsheet table in `src/ui/popups.ts` with `renderMarketConsoleHtml()`, shared across both Planetary Commercial Hubs (`tradeTab: 'trade'`) and Space Stations (`tradeTab: 'market'`), featuring Market Overview KPIs, Supply-Chain Intelligence chips, segmented Buy/Sell toggle, selectable commodity cards, interactive Order Ticket with live `quoteTrade` breakdown, before/after cargo/stock/reserve preview, exact pre-trade disabled reasons matching `engine.ts`, and post-trade feedback banners.
- **Aligned Cargo Transfer Rules & Separated UI Destinations:** Updated `logistics.ts` to require `dockedHere && Boolean(poi.station.claimed)` for station warehouse transfers (matching `engine.ts`), and redesigned `renderCargoTransfersPopupHtml` in `src/ui/panels.ts` to split **Physically Connected Locations (Transfer Ready)** from **Discovered Remote / Locked Locations (Inspect Only · Transfer Unavailable)** while explicitly clarifying Commercial Market separation.
- **Hardened Planetary Exploration & Persisted Probe Recon:** Guarded `exploreCelestialBody()` against any repeat Data or sample cargo payout once complete, persisted `probeSurveyed` and `probeSurveyCount` cleanly in Schema v3 `PoiDelta` dehydration/hydration, and added a 6-milestone exploration status grid (`Coordinates`, `Surface Survey`, `Installations`, `Probe Recon`, `Commercial Hub`, `Yield Potential`) to planetary/lunar drawers and popups without pre-survey market spoilers.

---

## 4. Files Changed and Why

| File | Purpose of Changes |
| :--- | :--- |
| `src/scripts/types.ts` | Added optional `probeSurveyed?: boolean` and `probeSurveyCount?: number` on `SystemPoi` and `PoiDelta`; added `'market'` to `PopupKind` `systemPoi.tradeTab`. |
| `src/scripts/state.ts` | Persisted and restored optional `probeSurveyed` and `probeSurveyCount` in `dehydrateSector` and `hydrateSector` within `SCHEMA_VERSION = 3`. |
| `src/scripts/engine.ts` | Synchronized `tickSectorMarkets()` with `simDeltaMs` inside `advanceSimulation()` and 24h-capped `1x` `applyOfflineProgress()`; prevented repeat-survey Data/cargo rewards in `exploreCelestialBody()`; incremented `probeSurveyed` / `probeSurveyCount` on completed POI probe missions; renamed `"orbital"` toast/feed copy to `"local"`. |
| `src/scripts/logistics.ts` | Aligned station transfer reachability with `engine.ts` (`dockedHere && poi.station.claimed`), refined `unreachableReason` strings, and replaced `"orbital flight"` wording with `"local flight"`. |
| `src/scripts/activities.ts` | Updated telemetry/flight wording from `"orbital"` to `"system"` / `"local flight"`. |
| `src/ui/starMap.ts` | Removed `.orbit-ellipse` and `.binary-orbit-ring` SVG elements; renamed `renderSystemOrbitalMap` to `renderSystemMap` and ARIA label to `"Star System Map"`; added `pointer-events="none"` to non-interactive arcs/overlays; rendered moons after planets with tightened `.poi-hit-target` radii. |
| `src/ui/navMenu.ts` | Renamed `'Exit orbital view cleanly'` to `'Exit system map cleanly'`. |
| `src/ui/uiState.ts` | Renamed `'Orbit POI'` to `'System POI'`. |
| `src/ui/panels.ts` | Updated celestial body context drawer with explicit Survey, Installations, Probe Recon, and Resource Potential milestones (zero spoilers); split `renderCargoTransfersPopupHtml` into Physically Connected vs. Discovered Remote/Locked destination groups with exact status reasons; updated `"Orbital"` labels to `"System"`. |
| `src/ui/popups.ts` | Exported `MarketUiState` & `MarketUiFeedback`; added `renderMarketConsoleHtml` (used for Planetary Hubs and Station `market` tab) and `getExploreMilestonesHtml`; extended `renderPopupHtml` with optional 9th `marketUi` parameter; renamed `"Orbital"` copy to `"System"` / `"Surface"`. |
| `src/ui/shell.ts` | Tracked Market Console UI state (`marketSide`, `selectedMarketGoodId`, `marketTradeQty`, `marketFeedback`), handled `set-market-side` / `select-market-good` / `set-market-qty`, tightened `handleMapLongPress` POI fallback radius to match `starMap.ts`, and updated `"orbital"` toasts to `"local system"` / `"system map"`. |
| `src/ui/styles.css` | Removed `.orbit-ellipse` and `.binary-orbit-ring` rules; enforced `pointer-events: none` on trails, craft vectors, reticle, and decorative rings; styled `.market-*`, `.cargo-*`, and `.explore-milestone-grid` classes. |
| `tests/flightAndDocking.test.ts` | Updated two toast regex assertions from `"orbital approach"` to `"local approach"`. |
| `tests/navigationAndExploration.test.ts` | Added object-over-space selection priority check and five test suites verifying orbit removal, calendar/offline market sync, Market Console UI/station markets, Cargo Transfer destination isolation, and exploration anti-farming + Schema v3 persistence. |

---

## 5. Final Navigation and Map Interaction Behavior

- System maps display stars, fixed planetary/lunar bodies, stations, asteroid belts, deposits, and encounters with zero orbit rings or ellipses.
- All grid lines, hyper-lanes, trails, craft vectors, coordinate target reticles, approach rings, docked rings, binary pivots, and wide belt arcs carry `pointer-events: none`.
- Interactive `<g class="map-node">` elements sit cleanly on top (with moons ordered after planets and tightened hit targets), giving celestial objects strict click/tap priority over open-space coordinate fallback while leaving open space accurately selectable everywhere outside object cores.
- Arbitrary coordinate selection (`flyToSystemCoordinates`), continuous flight, mid-flight rerouting, cancellation (`cancelLocalFlight`), docking/undocking (`dockAtStation`, `undockFromStation`), and map-view preservation operate without teleporting or `"Inspect Nearest"` hijacks.

---

## 6. Probe and Crew Launch-Origin Behavior

- Launching sector or system probe/crew missions captures `originNodeId`, `originX`, and `originY` from the flagship's live authoritative coordinates (`getFlagshipSectorPosition` / `getFlagshipLocalPosition`), computes distance and duration from that actual launch origin, and renders SVG `<g class="live-craft">` vectors directly from `(originX, originY)` to destination coordinates.
- Different flagship positions produce distinct recorded origins and travel durations, while legacy Schema v3 missions missing `originX`/`originY` fall back safely to system center / node coordinates on hydration and rendering.

---

## 7. Calendar and Market Tick Behavior

- `tickSectorMarkets()` runs exclusively inside the active Starward calendar tick in `advanceSimulation()` using `starwardMsToRealSecAt1x(simDeltaMs)`.
- Setting `calendar.speed = 0` or triggering `calendar.pausedByCriticalEvent = true` halts all market stock consumption/production and credit reserve regeneration.
- Normal `1x` and accelerated `2x`/`4x`/`8x` speeds scale economic ticks proportionally via the Starward calendar clock.
- `applyOfflineProgress()` advances market production/consumption and reserve regeneration in bounded `1x` chunks capped at 24 real hours (`86,400,000 ms`), skips ticking while paused, updates `state.lastTick`, and performs zero duplicate ticks on immediate subsequent `advanceSimulation()` calls. Stocks and `creditReserve` remain finite and bounded within `[0, cap]` and `[0, maxCreditReserve]`.

---

## 8. Market Interface Improvements

- Added a structured sci-fi commercial console (`renderMarketConsoleHtml`) shared between **Planetary Commercial Hubs** (`tradeTab: 'trade'`) and **Space Stations** (`tradeTab: 'market'`), leaving Station **Refinery & Vault** (`tradeTab: 'trade'`) intact.
- Displays Market Overview KPIs (Facility & Faction Tariff, Buyer Credit Reserve + liquidity bar, Ship Credits, Ship Cargo Hold weight/free), Supply-Chain Intelligence chips (`Local Production` and `Local Needs & Shortages`), segmented Buy/Sell mode toggle, selectable commodity rows, and an Order Ticket showing live `quoteTrade` unit/gross/fee/total figures, before/after cargo, stock, and reserve impact, exact pre-trade disabled reasons matching `evaluateMarketAccess` and `buyHubGood` / `sellHubGood`, and post-trade confirmation banners.

---

## 9. Cargo Transfer Access Rules and Interface Improvements

- Unified `src/scripts/logistics.ts` with `src/scripts/engine.ts` so claimed Station Warehouses require `dockedHere && Boolean(poi.station.claimed)` for physical transfer readiness (`"Approach and dock ... to transfer cargo."` or `"Claim ... on Station Ops to unlock Warehouse Vault transfers."`).
- Rebuilt `renderCargoTransfersPopupHtml` (`src/ui/panels.ts`) to group destinations explicitly into **Physically Connected Locations (Transfer Ready)** vs. **Discovered Remote / Locked Locations (Inspect Only · Transfer Unavailable)**, show explicit target capacity and access status banners, keep Commercial Markets explicitly isolated from physical storage transfers, and disable unavailable transfers with exact engine reasons (`Locked`, `Dest Full`).

---

## 10. Planetary Exploration Behavior and Milestones

- Kept all exploration milestones clearly separated across engine, context drawer, and POI popups:
  1. Coordinates (fixed non-orbital coordinates)
  2. Surface Survey (`explored`)
  3. Installations (`installationsRevealed`)
  4. Probe Recon (`probeSurveyed`, `probeSurveyCount`)
  5. Commercial Hub (`hasCommercialInfrastructure` internal truth vs. `commercialFacilityDiscovered` player-visible discovery)
  6. Resource Potential (`yieldMult`, `dataBonus`)
- Prevented repeat-survey exploitation in `exploreCelestialBody()`: re-calling after `explored && installationsRevealed && (!hasCommercialInfrastructure || commercialFacilityDiscovered)` returns an informational notice with `0` Research Data and `0` physical cargo.
- Unsurveyed planets no longer spoil unrevealed markets; non-commercial moons/barren worlds clearly indicate no commercial market exists even after survey.

---

## 11. Save Compatibility

- Preserved `SCHEMA_VERSION = 3` (`SCHEMA_VERSION` was NOT bumped).
- Added strictly optional `probeSurveyed?: boolean` and `probeSurveyCount?: number` fields to `SystemPoi` and `PoiDelta` in `dehydrateSector` / `hydrateSector`.
- Preserved `StationSpecialty = 'Orbital'` and `orbitRadius` generation fields so deterministic procedural generation and existing saves remain 100% compatible.
- Legacy Schema v3 saves (both pre-Task-02 saves without `marketDiscoveryModel` and saves without `probeSurveyed` / `originX` / `originY`) load safely with no destructive migration or data loss.

---

## 12. Tests Actually Executed and Their Results

Executed after all code and test edits completed:
- `npm test` (`tsx --test`): **67/67 subtests passed, 0 failed** (covers flight/docking, navigation, exploration, probe/crew origins, orbit graphic removal, object-over-space selection priority, calendar & offline market sync, Market Console UI & station markets, cargo destination isolation, economy invariants, IndexedDB/memory save storage, UI navigation, and Stage 1 rules).
- `npm run lint` (`tsc --noEmit`): **Passed (0 TypeScript errors)**.
- `npm run build` (`vite build`): **Passed (`31 modules transformed`, built `dist/` bundle cleanly in 169ms)**.

*(Note on git status: This workspace environment has no `.git` repository — `git status` reports no repository present, so no git commit was fabricated or recorded.)*

---

## 13. Remaining Known Limitations

1. Automated UI and shell interaction tests run under Node (`tsx --test`) using mock DOM and HTML string assertions rather than a live Chromium/WebView runtime.
2. Live client rendering of the redesigned Market Console and Cargo Transfer panels across narrow mobile viewports relies on CSS rules verified structurally rather than rendered pixel snapshots.
3. No `.git` metadata exists in the container workspace, preventing repository commit creation directly inside this session.

---

## 14. What Still Requires Real-Device Testing

- Touch tap vs. long-press vs. pinch-zoom accuracy on mobile devices / Android WebView when tapping closely adjacent moons, planets, stations, and open-space coordinates on the System Map.
- Visual layout, scroll behavior, and minimum touch-target ergonomics of the two-column Market Console and Cargo Transfer groups on real landscape mobile/tablet screens (`<= 780px` and `max-height: 500px`).
- Live IndexedDB save persistence and `applyOfflineProgress()` catch-up across actual browser tab suspend/resume cycles.
