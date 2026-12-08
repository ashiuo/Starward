# Starward — Mobile UX Verification & Refinement Report

## 1. Problems Discovered

1. **Misleading Portrait Simulation Pause Text (`src/ui/orientation.ts`):**
   - The portrait orientation gate footnote previously stated: *"Bridge telemetry and active timers remain preserved while paused in portrait view."*
   - This contradicted the rule that portrait mode is purely a presentation gate and does not pause simulation timers.
2. **Small & Standard Mobile Landscape HUD Overflow Risk (`src/ui/styles.css`, `src/ui/hud.ts`):**
   - On `800×360`, `.hud-clock-btn` remained visible (`max-width: 680px` cutoff), pushing the single-row `.hud-bar` beyond `800px` width.
   - On `640×360`, full telemetry labels (`HULL·WRP`, reserve seconds inside `PWR`) and wide gaps/padding exceeded `640px` horizontally.
3. **Coarse-Pointer Touch Target Override Cascade (`src/ui/styles.css`):**
   - `@media (pointer: coarse)` was placed *before* `@media (max-height: 500px)`, causing mobile landscape height rules (`30px–32px`) to override `44px` touch ergonomics on edge controls and overlays.
4. **Contextual Drawer Button Wrapping & Alert Banner Overlap (`src/ui/styles.css`, `src/ui/shell.ts`):**
   - Global `button { white-space: nowrap; }` caused long labels inside `.drawer-actions button` (e.g., *Open Orbital Map*, *Settle Outpost*) to risk overflowing narrow `44vw` contextual sheets on small screens.
   - `.row-item` lacked `flex-wrap: wrap`, risking horizontal clipping inside narrow mobile panels.
   - `.important-banner-slot` spanned full centered width even while `.context-sheet` was open on the right (`z-index: 32 > 19`), allowing the banner's action buttons to sit behind the contextual inspector.
   - `.map-bottom-left` `max-width` (`100dvw - 140px`) left minimal margin against `.map-zoom-controls`.
5. **Browser Back (`popstate`) Stepping & Listener Lifecycle Gaps (`src/ui/shell.ts`, `src/ui/orientation.ts`, `src/ui/mapViewport.ts`, `src/ui/uiState.ts`):**
   - Pressing browser Back (`popstate`) in `StarwardShell` ignored `UIStateController.hasBackTarget()` (dumping straight to map instead of stepping back one overlay level like *Menu → Ship → Menu → Map*).
   - `StarwardShell.destroy()` did not remove delegated root listeners (`click`, `input`, `keydown`), `unlockMusic` window listeners, pending timers, or `MapViewportController` stage listeners; `OrientationController.mount()` and `MapViewportController.bindStage()` lacked double-mount/double-bind guards.
   - `UIStateController.openNavMenu()` and `selectContext()` lacked an explicit `isCriticalLocked(gameState)` defense-in-depth check.

---

## 2. Corrections Made

- **`src/ui/orientation.ts`:**
  - Updated portrait gate footnote copy to accurately clarify: *"Simulation timers and active ship operations keep running in the background while portrait view hides bridge controls."*
  - Added `mounted` guard to `mount()`, stored `handleGateClick` handler, and cleanly detached all listeners in `destroy()`.
- **`src/ui/uiState.ts`:**
  - Added optional `gameState` critical-lock guard to `openNavMenu(gameState?)` and `selectContext(selection, gameState?)`.
- **`src/ui/mapViewport.ts`:**
  - Added stored pointer/wheel listener references and `unbindStage()`, automatically invoked before `bindStage()` so stage listeners can never duplicate.
- **`src/ui/hud.ts` & `src/ui/shell.ts`:**
  - Split secondary `·WRP` and reserve seconds (`· 120s`) into `.hud-hide-xs` / `[data-bind="power-mw"]` + `[data-bind="power-res"]` spans while preserving `[data-bind="power-readout"]`, updating `StarwardShell.updateLiveTimers()` to populate them cleanly.
  - Updated `StarwardShell.onPopState` to step back through `ui.goBack(this.state)` when `ui.hasBackTarget()` is true (re-syncing `historyPushed`) before closing cleanly to the map, preserving in-game session state.
  - Added full root, window, timer, and `viewport.unbindStage()` teardown in `StarwardShell.destroy()` with deduplicated `mount()` cleanup.
  - Synced `data-ui-mode` on `.app-shell` in `renderHudAndOverlays()` and `renderOverlayLayer()`.
- **`src/ui/styles.css`:**
  - Moved `@media (pointer: coarse)` *after* `@media (max-height: 500px)` so touch-device controls (`42px` on edge/drawer/popup/nav/zoom buttons, `36px` on compact top HUD alerts/menu) keep reliable touch targets without inflating the top bar.
  - Hid `.hud-clock-btn` below `860px` (`800×360` fix) and `.hud-hide-xs` + tightened gaps/min-widths below `720px` (`640×360` fix).
  - Enabled `white-space: normal` on `.drawer-actions button` and `flex-wrap: wrap` + `min-width: 0` on `.row-item`.
  - Constrained `.app-shell[data-ui-mode="contextual"] .important-banner-slot` right inset so alert ribbons never sit underneath `.context-sheet`.
  - Expanded `.map-bottom-left` clearance from `.map-zoom-controls` (`calc(100dvw - 156px - ...)`).
- **`tests/uiNavigation.test.ts`:**
  - Added 6 targeted regression tests covering orientation transitions/simulation continuity/listener cleanup, rapid switching across all primary interfaces + critical lock, `MapViewportController` camera preservation & listener non-duplication, Save/Load round-trip after cargo transfer & panel navigation, `StarwardShell` `mount`/`destroy` + `popstate` back-stepping, and responsive CSS cascade/wrapping assertions.

---

## 3. Files Modified

- `/src/ui/orientation.ts`
- `/src/ui/uiState.ts`
- `/src/ui/mapViewport.ts`
- `/src/ui/hud.ts`
- `/src/ui/shell.ts`
- `/src/ui/styles.css`
- `/tests/uiNavigation.test.ts`
- `/Docs/latest-answer.md`

---

## 4. Viewport Sizes Status

- **`640×360` (Small landscape phone):**
  - *Verified via CSS rule inspection, width-budget calculation, HUD/drawer HTML verification, and CSS/HUD regression tests:* `.hud-bar` fits single-row without clock/secondary labels; `.context-sheet` bounded to `min(286px, 44vw)`; `.drawer-actions button` wraps cleanly.
  - *Blocked by browser tooling limitations:* Live visual rendering/raster pixels could not be inspected in headless Chromium.
- **`800×360` (Standard landscape phone):**
  - *Verified via CSS rule inspection & OrientationController transition tests:* `.hud-clock-btn` hidden under `<= 860px`; `.map-bottom-left` cleared from `.map-zoom-controls`.
  - *Blocked by browser tooling limitations:* Live visual rendering/raster pixels could not be inspected in headless Chromium.
- **`915×412` (Large landscape phone):**
  - *Verified via CSS rule inspection & OrientationController transition tests:* Full HUD clock & telemetry row fits within `915px`.
  - *Blocked by browser tooling limitations:* Live visual rendering/raster pixels could not be inspected in headless Chromium.
- **`1180×820` (Tablet landscape):**
  - *Verified via CSS rule inspection:* Desktop/tablet grid layouts (2-column nav groups, split detail drawers, full HUD) remain active (`> 960px` width, `> 500px` height).
  - *Blocked by browser tooling limitations:* Live visual rendering/raster pixels could not be inspected in headless Chromium.
- **`360×800` (Portrait phone):**
  - *Verified via `OrientationController` unit/DOM harness tests:* Activates `#orientation-gate`, hides/disables `#app` (`hidden = true`, `aria-hidden="true"`, `inert = true`), clarifies background simulation continues.
  - *Blocked by browser tooling limitations:* Live visual rendering/raster pixels could not be inspected in headless Chromium.

---

## 5. Orientation Scenarios Tested

- **Verified working (via `OrientationController` mocked DOM/window + engine simulation tests in `tests/uiNavigation.test.ts`):**
  1. Launch directly in landscape (`800×360`) and classification accuracy (`evaluateOrientation`).
  2. Portrait classification (`360×800`), `#app` hiding/`inert`, and `#orientation-gate` visibility.
  3. Landscape → Portrait → Landscape → Portrait → Landscape transitions while `ship` panel is open: open overlay state remains intact, simulation credits/timers continue advancing during portrait view without pausing, `onRestoredLandscape` / `recalculateViewport()` fires cleanly on restoration.
  4. Safe orientation lock fallback (`tryLockLandscapeOrientation()` returns `'unsupported'` cleanly outside browser lock support without throwing).
  5. Double-`mount()` and `destroy()` listener counts confirmed non-duplicated (`1` resize/orientation/gate listener while mounted, `0` after `destroy()`).
- **Blocked by browser tooling limitations:**
  - Real browser Screen Orientation / Fullscreen API gesture unlock and physical device gyroscope rotation.

---

## 6. Navigation Scenarios Tested

- **Verified working (via `UIStateController` & `StarwardShell` harness tests in `tests/uiNavigation.test.ts`):**
  - Rapid switching across `navMenu`, `ship` (`power`, `modules`, `facilities`), `cargo`, `crew`, `fleet`, `jump`, `cards`, `calendar`, `factions`, `events`, `codex`, `prototypeNote`, `node`, `contextual` (`node`, `poi`, `neighbor`), and `criticalAlerts`.
  - Strict mutual exclusivity (`0` or `1` active overlay; contextual drawer never layered beneath popups/menu).
  - `goBack()`, `Escape`, and `popstate` back-stepping (`Menu → Ship → popstate → Menu → popstate → Map`).
  - Critical alert lock prevents dismissal via `Escape`, `closeToMap`, `openNavMenu`, or `selectContext` while preserving `criticalAlerts → Inspect Power → Back to Alerts`.

---

## 7. Gameplay Systems Verified

- **Verified working (via UI renderer checks + existing & added engine/storage/economy/UI unit tests — 43/43 passing):**
  - Ship status & power distribution profiles/custom shedding (`prototypeSystems.test.ts`, `uiNavigation.test.ts` render checks).
  - Cargo inspection, station/outpost storage isolation, reserved material locks, and instant transfers (`prototypeSystems.test.ts`, `uiNavigation.test.ts`).
  - Crew roster recruitment, cross-sector assignment/dismissal, and fleet escorts (`crewScoping.test.ts`, `uiNavigation.test.ts`).
  - Scanning/fog reveal, procedural systems/moons, dynamic markets/trade fees, warp LY navigation, sector jumps, Starward calendar & activities, and event history (`prototypeSystems.test.ts`, `tradeEconomy.test.ts`, `uiNavigation.test.ts`).
- **Live pointer gesture DOM behavior (implemented & unit-verified controller state; physical touch pinch untested due to headless container):**
  - `MapViewportController` zoom/clamp math, camera preservation across `recalculateOnResize()`, and non-duplicating `bindStage`/`unbindStage` verified in Node tests; physical two-finger browser `PointerEvent` pinch/pan not verified visually in a real browser.

---

## 8. Save Compatibility Results

- **Verified working (`storage.test.ts` + new round-trip test in `uiNavigation.test.ts`):**
  - Schema remains strictly unchanged (`SCHEMA_VERSION = 3`).
  - Creating/loading `slot-2`, docking, transferring cargo (`transferCargoBetweenLocationsAction`), opening/closing UI overlays (`navMenu`, `ship`, `cargo`), saving (`saveSlot`), and reloading (`loadSlot`) preserves schema version, ship cargo, station warehouse delta, credits, and crew without destructive migration.

---

## 9. Automated Test Results

- `npm test` (`tsx --test tests/*.test.ts`): **43 passed, 0 failed** (covering `crewScoping.test.ts`, `prototypeSystems.test.ts`, `storage.test.ts`, `tradeEconomy.test.ts`, and expanded `uiNavigation.test.ts`).
- `npm run lint` / `lint_applet` (`tsc --noEmit`): **Passed (0 errors)**.
- `npm run build` / `compile_applet` (`vite build`): **Passed** (`dist/index.html`, `dist/assets/index-fZUV55qC.css`, `dist/assets/index-CcNutijl.js`, built in 171ms).
- Live dev server verification: `curl -s http://localhost:3000/` returned HTTP 200 OK with the Starward entry document.

---

## 10. Remaining Defects & Limitations

- **Verified working:** Core logic, state machine mutual exclusivity, critical-alert locking, `OrientationController` & `StarwardShell` listener cleanup/non-duplication, `popstate` back-stepping, background simulation continuity wording & behavior, save compatibility, CSS cascade/breakpoint rules, TypeScript compilation, production Vite bundle, and all 43 Node tests.
- **Implemented but not live-browser-tested:** Real CSS computed bounding boxes, real touch pointer drag/pinch-zoom across SVG nodes, and visual inspection of overlapping text under extreme credit/badge counts across viewports.
- **Not implemented:** None within requested scope (deliberately excluded feature additions, engine rewrites, and schema changes).
- **Blocked by tooling or browser limitations:** Headless browser binaries (`chromium`, `chromium-browser`, `google-chrome`, `firefox`, `playwright`) are not installed in this container (`which` returned only `/usr/local/bin/npx` and `/root/.cache/ms-playwright` contains no browser runtimes).

---

## 11. Screenshots

- **Not captured — blocked by tooling limitations:** Because neither Chromium/Firefox nor Playwright browser binaries are installed in this execution environment, automated screenshots of the live rendered application could not be captured for:
  1. Full landscape map with HUD (`800×360` / `915×412` / `1180×820`)
  2. Main navigation open
  3. Ship management open
  4. Cargo interface open
  5. Contextual solar-system information
  6. Portrait orientation screen (`360×800`)
  7. Small landscape viewport (`640×360`)
  8. Critical event interface
