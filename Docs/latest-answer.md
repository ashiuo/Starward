# Starward — Core Experience Correction Report

## 1. What Was Changed

- **Full-Viewport Map & Minimal HUD (`src/ui/hud.ts`, `src/ui/styles.css`):**
  - Preserved the full `100dvw × 100dvh` map canvas (`#map-stage`) occupying the entire landscape viewport with HUD, edge controls, nav menu, drawers, and popups rendered strictly as overlaid layers.
  - Simplified the top HUD to essential telemetry: flagship location context pill, hull condition + warp readiness, power MW/reserve, cargo hold weight (`HOLD`, `[data-bind="cargo-hold"]`), Starward calendar clock (`>= 860px`), available Credits balance (`CR`), alerts, and menu trigger.
  - Added `.disclosure-panel` styling for secondary/technical information across panels and `.map-longpress-ring` + `@keyframes longPressPulse` for touch long-press feedback (automatically disabled under `@media (prefers-reduced-motion: reduce)`).
- **Navigation Consolidation & Progressive Disclosure (`src/ui/navMenu.ts`, `src/ui/panels.ts`, `src/ui/popups.ts`):**
  - Consolidated 3 duplicate `Ship` tiles (`Ship Status`, `Power Network`, `Facilities & Upgrades`) in `NavMenu` into a single **Flagship & Systems** (`data-popup="ship"`) tile.
  - Updated Settings tile to **Settings, Reset & Saves** (`codex` -> `settings`).
  - Added contextual drawer support for inspecting empty map space coordinates (`selection.kind === 'empty'`), and wrapped ship power allocation/upgrade details, ship bay lists, and power diagnostics inside native `<details class="disclosure-panel">` progressive disclosures.
  - Removed ungrounded passive-income / free-credit copy across outpost, station, deposit, tactical card, drive, and void perk descriptions.
- **Continuous Authoritative + Interpolated Ship Movement (`src/scripts/types.ts`, `src/scripts/state.ts`, `src/scripts/engine.ts`, `src/ui/starMap.ts`, `src/ui/shell.ts`):**
  - Added `ShipTravelState` (`state.shipTravel?: ShipTravelState | null`) and `getFlagshipSectorPosition(state)` to model real-time transit smoothly between systems without breaking `SCHEMA_VERSION = 3` save compatibility.
  - Updated `warpToSystem`, `advanceSimulation`, and `applyOfflineProgress` to advance flagship travel smoothly (respecting pause/critical lock and supporting mid-flight reroutes), with `StarwardShell` rendering smooth `requestAnimationFrame` visual interpolation on `.flagship-sprite` (`prefers-reduced-motion` aware).
- **Map Long-Press Touch Interaction (`src/ui/mapViewport.ts`, `src/ui/uiState.ts`, `src/ui/shell.ts`):**
  - Implemented 460ms single-pointer long-press recognition (`<8px` move tolerance) that cancels on drag (`>=8px`), multi-touch pinch, wheel zoom, pointer up/cancel, and `unbindStage()`, suppresses synthetic clicks and Android `contextmenu`, displays a `.map-longpress-ring` pulse, and selects the underlying node/POI/neighbor beacon or empty-space coordinates.
- **Zero-Resource Starting Economy & Safe Reset (`src/scripts/initialPrices.ts`, `src/scripts/procedural.ts`, `src/scripts/cards.ts`, `src/scripts/state.ts`, `src/scripts/engine.ts`, `src/ui/popups.ts`, `src/ui/shell.ts`):**
  - Set all starting balances (`credits`, `data`, `darkMatter`), `cargo`, and starter station `warehouse` to `0`/empty, and eliminated passive/thin-air credit grants across simulation ticks, offline catch-up, radar scans, warp pulse, docking, deposits, celestial surveys, anomalies, and standard cards.
  - Added **Reset Game to Fresh Start** (`ask-reset-game` -> `confirm-reset-game`) inside Settings (`codex` -> `settings`) behind explicit confirmation while preserving audio and VFX preferences.

---

## 2. Which Options Were Removed

- **Fake Passive Credit Rate (`data-bind="ips"` / `+X/s`) from HUD:** Removed from `renderHudBar()` (`src/ui/hud.ts`) and live timer updates (`src/ui/shell.ts`) since passive credit generation is disabled.
- **Permanent Map-Edge `Warp Pulse` Quick-Button (`data-action="warp-pulse"`):** Removed from `renderMapEdgeControls()` (`src/ui/hud.ts`) to unclutter the map and remove ungrounded quick-action clutter.
- **Duplicate `Ship` Menu Routes (`src/ui/navMenu.ts`):** Removed the redundant `Power Network` and `Facilities & Upgrades` tiles pointing to the same `ship` modal, keeping one unified `Flagship & Systems` tile.
- **Developer/Placeholder Test Controls (`src/ui/panels.ts`, `src/ui/popups.ts`):**
  - Removed `Simulate Reactor Hit` (`data-action="sim-reactor-hit"`) from the Power section.
  - Removed `Generate Sample Events` (`data-action="trigger-sample-events"`) from the Events modal.
- **Prototype Meta Route from Navigation (`src/ui/navMenu.ts`):** Removed `Prototype Notes` (`data-popup="prototypeNote"`) from the primary command menu.
- **Unfinished Preview Banner (`src/ui/popups.ts`):** Removed the nonfunctional `Concept Preview · Logistics Automation` placeholder banner from Cargo Storage.
- **Fake Offline Passive Credit Summary Row (`src/ui/panels.ts`):** Removed `Credits Earned: +0 CR` / passive credit summary line from the Offline Return modal.

---

## 3. Which Options Were Hidden Because They Are Incomplete

- **Secondary Ship Power Telemetry, Module Priority Shedding & Station/Outpost Upgrade Technical Details (`src/ui/panels.ts`):** Collapsed into closed-by-default `<details class="disclosure-panel">` accordions (`Module Priority & Shedding`, `Station Services & Upgrades`, etc.) so players see critical power/hull/docking status first without a dashboard wall of numbers.
- **Ship System Bay Upgrade Catalogue (`src/ui/popups.ts`):** Moved secondary bay upgrade rows into `<details class="disclosure-panel">` inside the Ship Status popup while keeping hull condition, repair, and core bay readouts accessible.
- **Unentered System Details (`src/ui/panels.ts`, `src/ui/popups.ts`):** Distant unentered systems show `Unentered Signal` / `Uncharted` and gate orbital entry (`Arrive First to Enter Orbit`) until the flagship actually completes travel to them rather than pretending orbital actions are already available.
- **Legacy Action Branches Preserved Underneath (`src/scripts/engine.ts`, `src/ui/shell.ts`):** Underlying simulation modules remain intact in engine/state so removing/hiding incomplete UI controls does not break existing engine invariants or saved state.

---

## 4. Which Broken Interactions Were Fixed

- **Instant Ship Teleportation Across the Sector Map:** Fixed `warpToSystem` and `starMap` rendering so launching a flight no longer snaps `state.currentNodeId` immediately on departure or skips visible flight progression (`Fly to ...` now switches back to the Sector Map and animates continuous travel).
- **Touch Long-Press Failure on Mobile & Android Chrome:** Fixed missing long-press recognition on `<svg>` map objects and empty coordinates, eliminating Android `contextmenu` interference and post-hold accidental click triggers (`shouldSuppressClick()`).
- **Pinch/Drag Interference:** Fixed gesture separation so dragging (`>=8px`), two-finger pinch-to-zoom, or mouse-wheel zooming immediately cancels pending long-press timers without opening accidental drawers.
- **Contextual Inspection of Empty Space & Discovered Targets:** Fixed missing inspector feedback when long-pressing empty sector coordinates by rendering a dedicated `Sector Coordinates (X, Y)` contextual inspection drawer (`empty` selection kind).
- **Orbit Entry Premature Unlock:** Fixed node popup/drawer orbital button state (`Open Orbital Map`) so players cannot enter orbit of a system while `shipTravel` is still active or before arriving (`Arrive First to Enter Orbit`).
- **HUD Starting/Live State Mismatch:** Fixed stale `+X/s` CR display and conflicting copy about passive station/outpost/deposit credits when zero-resource starting economy is active.

---

## 5. How Ship Movement Now Works

1. **Authoritative Simulation (`state.shipTravel`):**
   - Calling `warpToSystem(state, nodeId, now)` initiates a `ShipTravelState` record (`scope: 'sector'`, `fromNodeId`, `toNodeId`, `fromX`, `fromY`, `toX`, `toY`, `headingDeg`, `elapsedMs: 0`, `durationMs`).
   - `getFlagshipSectorPosition(state)` interpolates `t = clamp(elapsedMs / durationMs, 0, 1)` smoothly along `(fromX, fromY) -> (toX, toY)` when `shipTravel` is active, or returns the docked coordinate (`node.x + 17`, `node.y - 14`) when idle.
   - `advanceSimulation(state, now)` advances `shipTravel.elapsedMs` proportionally to `elapsedSec * 1000 * min(4, state.calendar.speed)` ONLY when `state.calendar.speed > 0 && !state.calendar.pausedByCriticalEvent`. `applyOfflineProgress` advances remaining flight time at `1x` if unpaused.
   - When `elapsedMs >= durationMs`, `completeFlagshipArrival(state, now)` clears `state.shipTravel = null`, generates/marks the target system entered (`ensureNodeSystem`), sets `state.currentNodeId = target.id`, discovers nearby sector beacons, and emits arrival events.
   - **Mid-flight Rerouting:** Calling `warpToSystem` while already in transit starts the new trajectory seamlessly from `getFlagshipSectorPosition(state)` (`fromX`, `fromY`) toward the new destination without snapping back to a system center.
2. **Decoupled Visual Presentation (`StarwardShell`):**
   - Visual ship state (`visualShipPos`) is interpolated toward `computeLiveShipTarget(Date.now())` inside a single `requestAnimationFrame` loop (`ensureShipAnimationLoop()`), updating `.flagship-sprite` SVG `transform` and `.ship-flight-trail` directly in the DOM so full UI re-renders never reset animation progress.
   - Angular rotation uses shortest-arc `lerpAngleDeg`, and `@media (prefers-reduced-motion: reduce)` / `matchMedia('(prefers-reduced-motion: reduce)')` snaps visual coordinates directly to simulation truth.
3. **Save/Load Continuity:**
   - `dehydrateState` / `hydrateState` persist `shipTravel` safely under `SCHEMA_VERSION = 3` (older saves default `shipTravel: null`).

---

## 6. How Map Long-Press Works

1. **Gesture Pipeline (`MapViewportController` in `src/ui/mapViewport.ts`):**
   - On single primary pointer press (`pointerdown` with active pointers === 1), `MapViewportController` records the pointer ID and start screen coordinates and arms a `460ms` hold timer (`LONG_PRESS_MS = 460`).
   - `pointermove >= 8px` (`POINTER_MOVE_TOLERANCE_PX = 8`), a second pointer touching down (pinch-to-zoom), `wheel`, `pointerup`, `pointercancel`, or `unbindStage()` immediately clears the timer.
   - On stage `contextmenu`, default browser context popups are suppressed so long-press gestures remain responsive on Android touchscreens.
   - Once `460ms` elapses without cancellation, `shouldSuppressClick()` blocks the trailing synthetic `click`, `showLongPressRing(clientX, clientY)` renders a brief `.map-longpress-ring` pulse at the touch coordinate, and the callback receives `{ clientX, clientY, worldX, worldY, target }` mapped through `clientToWorld()`.
2. **Location Recognition (`StarwardShell.handleMapLongPress`):**
   - Resolves `[data-action]` DOM ancestors first (`select-node`, `select-poi`, `select-neighbor`), or falls back to spatial proximity search against world coordinates (`sector.nodes`, `sector.neighborMarkers`, or orbital `sys.pois` in system view).
   - If empty space is long-pressed, opens `selectContext({ kind: 'empty', worldX, worldY })`, displaying sector coordinates and jump/navigation guidance rather than an empty error or dead click.

---

## 7. How Zero-Resource Initialization Is Enforced

- **Initial Constants (`src/scripts/initialPrices.ts`):**
  - `starterCredits: 0`, `starterData: 0`, `baseCreditsPerSec: 0`, `station.passiveCreditsPerSecPerRank: 0`, `outpost.passiveCreditsPerSec: 0`.
- **Fresh State & World (`src/scripts/state.ts`, `src/scripts/procedural.ts`):**
  - `createFreshState(slotId, now)` initializes `credits: 0`, `lifetimeCredits: 0`, `data: 0`, `darkMatter: 0`, `cargo: {}`, `shipReservedCargo: {}`, and starter station `warehouse: {}`.
  - `passiveCreditsPerSec(state)` unconditionally returns `0`.
- **Legitimate-Only Credit Rules (`src/scripts/engine.ts`, `src/scripts/cards.ts`):**
  - Generated encounter/mining/sweep cards (`generateSingleCard`) no longer attach free baseline `credits`.
  - Simulation ticks, `applyOfflineProgress` (`creditsEarned: 0`), `runRadarScan`, `activateWarpPulse`, `dockAtStation`, `exploreCelestialBody`, and `quickCollectSmallPoi` award **0 CR** (yielding minerals/samples/data instead of thin-air money).
  - Credits change only through legitimate transactions: refining harvested minerals (`refineMineralAtStation`), selling goods/minerals at dynamic supply-chain markets (`sellHubGood`), fleet trade/bounty cycles (`resolveFleetCycle`), and resolving faction contracts (`acceptFactionContract` / completion).

---

## 8. How Game Reset Works

1. **Access & Confirmation (`src/ui/popups.ts`, `src/ui/shell.ts`):**
   - Located in **Command Menu → Settings, Reset & Saves** (`codex` -> `settings`) as **Reset Game to Fresh Start** (`data-action="ask-reset-game"`).
   - Selecting it opens an explicit confirmation modal (`type: 'confirm'`) warning that all Credits, Data, Dark Matter, Cargo, Crew, Fleet ships, Stations, Outposts, and Discoveries for the active save slot will be permanently erased while keeping Audio/VFX preferences.
   - Dismissing or pressing Cancel leaves the game completely untouched.
2. **Clean Reinitialization (`StarwardShell.resetCurrentGame`):**
   - Requires explicit confirmation (`data-action="confirm-reset-game"`).
   - Captures audio/VFX preferences (`sfxEnabled`, `vfxEnabled`, `musicEnabled`, `musicTrack`, `musicVolume`).
   - Deletes the active IndexedDB slot via `deleteSlot(slotId)` and creates a brand-new state via the standard `createFreshState(slotId, now)` initializer (`0 CR`, `0 Data`, `0 DM`, empty `cargo: {}`, clean sector depth `1`, clean discoveries/events/power/ship state).
   - Reapplies the preserved audio/VFX preferences, cancels any active flight rAF loop, persists the reset slot with `saveSlot(fresh, now)`, closes overlays to the sector map, and announces confirmation via toast + SFX.

---

## 9. Tests, TypeScript, and Build Results

- **Automated Test Suite (`npm test` -> `tsx --test tests/*.test.ts`):** **48 passed, 0 failed** across all 6 test files:
  - `tests/crewScoping.test.ts`
  - `tests/prototypeSystems.test.ts` (updated lazy system entry expectation for continuous arrival)
  - `tests/storage.test.ts`
  - `tests/tradeEconomy.test.ts`
  - `tests/uiNavigation.test.ts` (updated menu/portrait checks for consolidated nav & zero-CR simulation advancement)
  - `tests/coreCorrections.test.ts` (5 comprehensive integration tests covering Core Interface Audit, Continuous Ship Movement, Map Long-Press Touch Interaction, Zero-Resource Starting Economy, and Safe Game Reset)
- **TypeScript Type Check (`npx tsc --noEmit` / `npm run lint` / `lint_applet`):** **Passed (0 errors).**
- **Production Build (`npm run build` / `vite build` & `compile_applet`):** **Passed** in `171ms` (`dist/index.html` `1.47 kB`, `dist/assets/index-Cd_WaQD8.css` `28.54 kB`, `dist/assets/index-DFNtdb4F.js` `354.66 kB`).

---

## 10. Screenshots and Actual Device-Testing Results

- **Screenshots:** **Not captured** — blocked by execution environment limitations. No headless browser binaries (`chromium`, `chromium-browser`, `google-chrome`, `firefox`, or `playwright`) are installed in this container (`which` returned empty).
- **Physical Android Device Testing:** **Not executed** in this container environment.
- **What IS Verified vs. Unverified:**
  - *Verified via automated Node/DOM-harness tests, TypeScript check, CSS rule assertions, and Vite bundle:* All UI layer exclusivity, full-viewport CSS sizing, continuous flight coordinates & rAF integration points, 460ms touch long-press pointer state machine & cancellation/cleanup, zero-resource initialization & legitimate-only credits, and safe confirmed reset round-tripping.
  - *Unverified visually / on physical hardware:* Live browser raster layout at `640×360`, `800×360`, `915×412`, `1180×820`, and `360×800`, 60fps flagship visual glide, and real-finger Android Chrome touch/long-press/pinch ergonomics.

---

## 11. Remaining Known Problems

1. **No Live Browser or Physical Android Verification:** Visual pixel layout, SVG contrast/clipping, pointer-to-world coordinate offset under browser CSS zoom/DPR scaling, and real touchscreen ergonomics need hands-on verification on Chrome/Android or an automated Playwright run on a machine with Chromium installed.
2. **Inactive Legacy Handler Branches in Code:** Unreachable UI switch branches for `sim-reactor-hit`, `trigger-sample-events`, `warp-pulse`, and `prototypeNote` remain in `shell.ts`/`popups.ts` with no visible triggers so underlying helper signatures stay untouched; they can be pruned cleanly if desired in a later cleanup pass.
3. **Long-Press Ring Feedback Requires Hardware Verification:** `.map-longpress-ring` visual placement under high CSS transform scale (`viewport.scale > 2`) and Android virtual viewport inset offsets should be visually checked during device testing.
