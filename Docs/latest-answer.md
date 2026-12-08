# Starward — Interface Redesign & UX Correction Report

## 1. Summary of the Redesign
Starward has been rebuilt around a **map-first, landscape-first mobile and desktop experience** where the star sector / orbital space map permanently occupies the entire viewport (`100dvw × 100dvh`) as the primary environment. The legacy split flex workspace, multi-row header shortcuts, 8-button bottom command dock, and duplicated inside-map stat cards have been replaced with a compact floating Level-2 HUD rail, discreet map-edge tactical and camera controls, a single consolidated navigation menu, an overlaid contextual inspector sheet that never shrinks the map, a mutually exclusive primary overlay state machine, and a dedicated landscape-first portrait rotation gate.

## 2. Files Modified & Added
**Added:**
- `src/ui/uiState.ts` — Single authoritative mutually exclusive UI state machine (`UIStateController`).
- `src/ui/orientation.ts` — Live portrait/landscape detection, `#orientation-gate` overlay, `#app` inert/hidden toggling, and graceful `screen.orientation.lock('landscape')` integration (`OrientationController`).
- `src/ui/navMenu.ts` — Consolidated command navigation overlay grouped into **Ship**, **Exploration**, **Operations**, and **Information**.
- `tests/uiNavigation.test.ts` — Automated tests covering mutual exclusivity, critical alert locking, orientation classification, and UI rendering completeness.

**Modified:**
- `index.html` — Added `#orientation-gate` container outside `#app`.
- `src/main.ts` — Mounted `OrientationController` alongside `StarwardShell` with landscape restoration viewport sync and updated boot-error backdrop class.
- `src/ui/hud.ts` — Replaced dense top HUD + bottom dock with minimal floating top telemetry (`renderHudBar`) and discreet map-edge tactical/zoom controls (`renderMapEdgeControls`).
- `src/ui/panels.ts` — Standardized `renderOverlayControls` back/close headers and overlaid contextual inspector actions.
- `src/ui/popups.ts` — Wired unified `renderOverlayControls(backLabel, 'Close')` across all management and operational sheets.
- `src/ui/starMap.ts` — Removed duplicated internal `.map-overlay-hud`, `.map-zoom-controls`, and `.map-flights-bar` clutter so `StarMap` renders pure Level-1 space SVG.
- `src/ui/mapViewport.ts` — Updated camera zoom (`0.85×–4.5×`), smooth 1-finger panning at all zoom levels with bounded slack, resize recalculation, and external zoom readout binding.
- `src/ui/shell.ts` — Refactored DOM shell onto full-screen `.map-stage` + floating HUD + `#overlay-layer`, unified `UIStateController`, `Escape` / `popstate` handling, and empty-map click-to-dismiss contextual inspector.
- `src/ui/styles.css` — Implemented unified design tokens, full-viewport map canvas, floating obsidian HUD/sheets, mobile landscape responsiveness, safe-area insets, zero-pill static tags, and reduced-motion rules.

*Zero changes were made to simulation logic, game balance, or `SCHEMA_VERSION` (`3`) in `src/scripts/*`.*

## 3. Major Architectural Changes
- **Full-Viewport Map Architecture:** `.map-stage` is anchored edge-to-edge (`position: absolute; inset: 0`), while all HUD, alert banners, map-edge buttons, contextual drawers (`.context-sheet`), and management sheets float above the map without altering `.map-stage` dimensions.
- **Level 1 / 2 / 3 Visual Hierarchy:**
  - *Level 1:* Deep-space nebula, fog of war, systems, orbits, routes, fleets, and live vessels.
  - *Level 2:* Single top HUD bar (Location/Sector button, Credits, Hull/Warp, clickable Power status, Starward Clock + `||/1×/2×/4×/8×`, Alerts, and ONE consolidated `Menu` button) plus bottom-edge Scan/Warp/Heat/Zoom controls.
  - *Level 3:* Overlaid contextual inspector and unified modal/sheet overlays opened on demand.
- **Unified Interface State (`UIStateController`):** Replaces the separate `contextSelection` and `activePopup` fields with one state union (`none`, `navMenu`, `contextual`, `popup`) and a bounded back stack.

## 4. Navigation and Panel Behavior
- **Strict Mutual Exclusivity:** Only 0 or 1 primary interface (`navMenu`, `contextual`, or `popup`) can be active at once. Opening Cargo closes Ship; opening Fleet closes Cargo; selecting a map system or POI replaces any incompatible open management sheet cleanly; closing returns immediately to the unobstructed map.
- **Consolidated Command Directory (`Menu`):** Groups all existing features into **Ship** (Power Network, Systems & Bay Ranks, Cargo & Transfers, Hull & Void Perks, Crew Roster), **Exploration** (Sector Navigator & Jump, Current System, Exploration Cards, Discoveries Codex), **Operations** (Fleet Command, Activity Queue & Schedule, Faction Reputation), and **Information** (Events & Alerts, Flight Log, Audio/VFX/3-Slot Saves, Prototype Notes).
- **Consistent Dismiss & Back Flow:** Panels navigated from `Menu`, `Selection`, or `Critical Alerts` expose a one-step `← Back` control (`data-action="overlay-back"`) alongside `Close` (`data-action="close-overlay"`), `Escape` key dismissal, backdrop tap-to-close, empty-map tap to dismiss contextual inspection, and `popstate` closing. Critical alerts prevent accidental dismissal while still allowing a round-trip into Ship Power to repair and return (`← Alerts`).

## 5. Orientation Handling and Browser Limitations
- `OrientationController` monitors `window` `resize`, `orientationchange`, and `matchMedia('(orientation: portrait)')` both at startup and dynamically during active play.
- In **portrait**, `#app` is marked `hidden`, `inert`, and `aria-hidden="true"`, while `#orientation-gate` renders a Starward-styled rotation screen with a **Switch to Landscape** button.
- Attempting `screen.orientation.lock('landscape')` is wrapped safely inside `try/catch` (and optionally pairs with fullscreen on user gesture), cleanly reporting when a browser or OS rejects or does not support script-forced rotation without ever assuming forced rotation works.
- Returning to **landscape** restores `#app` intact and triggers `viewport.recalculateOnResize()`.

## 6. Existing Features Verified (Code & Automated Tests)
- All existing simulation, persistence, crew scoping, trade economy, fog of war, lazy solar system & moon generation, LY warp navigation, power profiles/custom shedding/reactor damage, physical Ship/Station/Outpost/Fleet storage & 0s transfers, Starward Calendar/24h offline debrief, cards, contracts, factions, 3-slot IndexedDB saves, and WebAudio/Canvas FX remain wired and preserved across all 90 verified UI actions.

## 7. Tests and Build Results
- **`npm test` (`tsx --test tests/*.test.ts`):** **37 / 37 passed** (`0` failed), covering:
  - `tests/crewScoping.test.ts`
  - `tests/prototypeSystems.test.ts`
  - `tests/storage.test.ts`
  - `tests/tradeEconomy.test.ts`
  - `tests/uiNavigation.test.ts`
- **`npm run lint` (`tsc --noEmit`):** Passed with zero TypeScript errors.
- **`npm run build` (`vite build` / `compile_applet`):** Succeeded.
- **Dev Server & Action Audit:** Restarted Vite dev server on port 3000 (`curl -sSf http://localhost:3000` returned updated HTML with `#orientation-gate`), and verified every click/input `data-action` across `src/ui/*` maps cleanly to handlers in `src/ui/shell.ts` / `src/ui/orientation.ts`.

## 8. Known Issues, Limitations & Incomplete Work
- **Interactive Browser & Mobile Hardware Verification Not Executed:** This execution environment does not have Chromium, Playwright, Puppeteer, or a real mobile device/touch browser installed (`playwright` / browser binaries absent). Therefore, real touch gestures (1-finger pan / 2-finger pinch-to-zoom), live visual layout pixel measurements, mobile Safe-Area cutout inspection, and physical rotation/Screen Orientation API behavior in iOS Safari / Android Chrome have **not** been visually or interactively verified in a browser and remain to be tested on real/emulated devices.

## 9. Screenshots (Landscape & Portrait)
- Not available: headless browser screenshot capture could not be performed inside this environment because no browser engine binary is present.
