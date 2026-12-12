# Starward — Stage 1: Implementation Report
## Core Play Experience, Map-First Interface & Navigation

**Date:** 2026-12-11  
**Authoritative Product Direction:** `Docs/Starward_Experience_Recovery_Plan.md` and `Docs/stage-0-baseline-audit.md`  
**Stage Specification:** `Docs/Starward_Stage_1_Implementation_Spec.md`  
**Starting Commit Reference:** `1712cbdc6a30a04693293afbb85a3da4d26b39a0` (per `Docs/Starward_Experience_Recovery_Plan.md:6`; `.git` metadata is not present in `/app/applet`, so `git` CLI commit lookup / final commit hash could not be queried directly).  
**Final Commit Reference:** Pending (workspace has no `.git` history in this container).  

---

## 1. Baseline Confirmation

Inspected all authoritative docs (`Docs/Starward_Experience_Recovery_Plan.md`, `Docs/stage-0-baseline-audit.md`, `Docs/Starward_Stage_1_Implementation_Spec.md`), core scripts (`src/scripts/types.ts`, `state.ts`, `engine.ts`, `logistics.ts`, `activities.ts`), UI layer (`src/ui/uiState.ts`, `hud.ts`, `navMenu.ts`, `starMap.ts`, `panels.ts`, `popups.ts`, `shell.ts`, `styles.css`), and existing tests (`tests/uiNavigation.test.ts`, `tests/coreCorrections.test.ts`).

Preserved architecture boundaries:
- Vanilla TypeScript + Vite + DOM/SVG (no React, no new npm dependencies, no wholesale rewrites).
- Simulation mechanics, clocks, economy, save schema (`SCHEMA_VERSION = 3`), and `CompactSavePayload` remain unchanged.

---

## 2. Screen & Control Mapping (Produced Pre-Implementation)

Every existing screen, menu entry, HUD element, map interaction, and panel control is accounted for below:

| Existing Screen / Panel / Control | Current Entry Point | Stage 1 Destination / Context | Disposition | Reason & Working Capability Affected |
|---|---|---|---|---|
| **Map Workspace (Sector & Orbital SVG)** | Root viewport (`starMap.ts`) | Root persistent map (`renderStarMap`) | **Remains (Enhanced)** | Adds interactive Flagship selection target (`select-flagship`) & neighbor selection halo alongside star/POI nodes; map stays primary behind drawers & focus workspaces. |
| **Top HUD Rail — Location Pill** | HUD left (`hud.ts`) | `jump` popup (`Sector Navigator`) + live Transit readout (`In Transit → <Target>`) | **Remains (Enhanced)** | Surfaces active travel destination in place so player immediately sees whether flagship is stationed or travelling. |
| **Top HUD Rail — Telemetry (`CR`, `HOLD`, `HULL·WRP`, `PWR`)** | HUD center (`hud.ts`) | Same compact strip linking to `cargo`, `ship` (`facilities`/`power`) | **Remains (Refined)** | De-emphasizes secondary denominators on narrow screens while keeping alert states (low hull, full cargo, power shed) visible. |
| **Top HUD Rail — Sim Clock & Speed (`||`–`8×`)** | HUD right (`hud.ts`) | Same clock + speed controls | **Remains (Bug Fixed)** | Fixed `styles.css` `@media (max-width: 860px)` rule that hid `.hud-clock-btn` on phone landscape; clock & `PAUSED (CRIT)` stay visible at all widths. |
| **Top HUD Rail — Alerts & Menu** | HUD right (`hud.ts`) | `criticalAlerts`/`events` & `navMenu` | **Remains** | Urgent warnings + primary player-intent menu trigger. |
| **Map Edge Left — `Radar Scan` / `System Sweep`** | Bottom-left map strip (`hud.ts`) | Same edge strip | **Gated When Mapped** | Prevents printing free Data once all sector nodes & neighbor beacons are revealed (`Sector Mapped`), or orbital area reaches sweep cap (`Area Swept`). |
| **Map Edge Left — `Patrol Cards`** | System map edge strip (`hud.ts`) | System map edge (`Sweep Contacts (Cards)`) | **Gated on Stationed** | Renamed & disabled while in warp transit or viewing a system the flagship is not stationed in. |
| **Map Edge Left — `Heat` Toggle** | Bottom-left strip (`hud.ts`) | Same edge strip + inline legend | **Remains (Clarified)** | Adds visible legend (`Amber: Shortage · Teal: Surplus`) when active so color rings are self-explanatory. |
| **Map Edge Left — Active Flight Chips** | Bottom-left strip (`hud.ts`) | Same edge strip | **Remains (Safe Sync)** | Sector mission chips switch back to sector scope cleanly if clicked while viewing an orbital system map. |
| **Long-Press Empty Space (`{ kind: 'empty' }`)** | 460ms touch hold (`mapViewport.ts`) | Map edge button `Space Coords` + Flagship tap + long-press | **Visible Touch Alternative Added** | Preserves 460ms long-press while giving touch users a 1-tap `Coords` button and Flagship tap without discovering a hidden hold gesture. |
| **Flagship Inspector (`{ kind: 'flagship' }`)** | Not previously selectable on map | Context Drawer (`panels.ts`) via map Flagship tap or NavMenu | **Added (Contextual UI)** | Clicking the flagship on Sector or Orbital maps opens compact flagship status + deep links (`Ship & Power`, `Cargo`, `Crew`, `Jump Chart`) with `← Selection` return. |
| **NavMenu Directory (`navMenu.ts`)** | HUD `Menu` button | 4 Player-Intent Sections: `Navigate & Explore`, `Ship & Logistics`, `Operations & Crew`, `Records & Settings` | **Reorganized by Intent** | Replaces subsystem-module headings with player goals while retaining all 10 popup routes, exact single `data-popup="ship"`, and `codex` Settings access. |
| **Node Context Drawer & Node Popup (`node`)** | Tap revealed star → `Full Ops & Probes` | Context Drawer + Detail Popup (`panels.ts`, `popups.ts`) | **Gated Anomaly / Preserved Probes** | Sector Recon Probes & Crew dispatch remain available to revealed systems; `resolve-anomaly` is gated to `isShipStationedAt(state, nodeId)` so anomalies cannot resolve remotely across light-years. |
| **Planet / Moon Context Drawer & Hub Popup (`poi` / `systemPoi`)** | Tap planet/moon → `Open Hub Market` | Context Drawer + Tabbed Hub Popup | **Re-Survey Fixed & Gated** | Once `poi.explored === true`, clickable `Re-Survey (+2 Data)` exploit is replaced with static surveyed status; Market (`Buy`/`Sell`), `Settle Outpost`, and local probes require flagship stationed in-system (`!shipTravel && currentNodeId === nodeId`). |
| **Outpost Operations (`outpost_cargo_module`, `outpost_process_ore`)** | Context Drawer only (`cargo module`) | Planet Outpost Context Drawer & Planet Hub Overview tab | **Merged & Hidden Recipe Surfaced** | Exposes previously unreachable `outpost_process_ore` (`Smelt Stardust Ore → Ferronium`) alongside `outpost_cargo_module` using `evaluateRecipeEligibility` & stationed check. |
| **Station Context Drawer & Station Popup (`base` / `systemPoi`)** | Tap station → `Full Station Console` | Context Drawer (`<details>` facility list) + Station Console | **Truncation Removed & Gated** | Removes `.slice(0, 4)` facility truncation so all ship upgrades & `research_telemetry_pack` appear; gates `Dock`, `Claim`, `Upgrade`, `Refine`, `Vault`, and `Contracts` on `isShipStationedAt`; Refinery & Contracts respect `shipReservedCargo`. |
| **Belt / Deposit / Encounter Context & Popup** | Tap asteroid/deposit/encounter | Context Drawer + Operations Popup | **Gated on Stationed** | `Tractor Collect`, `Mining Run`, `Encounter Deck`, and local probes/crew now consistently require flagship stationed in-system (`!shipTravel && currentNodeId === nodeId`). |
| **Exploration Cards Debrief (`cards` popup)** | Mining card resolution footer | Cards Popup (`popups.ts`) | **`Mine Again` Removed** | Removes instant zero-cost `Mine Again` loop button; keeps `Continue`. |
| **Crew Roster (`crew` popup)** | NavMenu (`Crew & Assignments`) | Crew Popup (`popups.ts`) | **Cap Removed, Reserved Checked, Dismiss Confirmed** | Removes `.slice(0, 2)` cap on outpost/station postings; checks free unreserved cargo for provisions; routes `Dismiss` through confirmation dialog (`confirm`). |
| **Cargo & Transfers (`cargo` popup)** | HUD `HOLD` / NavMenu / Drawers | Focus Workspace (`panels.ts`) | **Transit Gated & Jettison Exposed** | Disables transfers cleanly while `state.shipTravel` is active; adds confirmation-gated `Jettison` using existing `jettisonCargoItem` handler. |
| **Ship Engineering & Power (`ship` popup)** | HUD `HULL`/`PWR` / NavMenu | Focus Workspace (`popups.ts`, `panels.ts`) | **Transit Check Added** | `ship_reactor_repair` & immediate Ship upgrades (`Start Now`) require `!state.shipTravel`. Dual bay vs timed-recipe coexistence preserved without altering mechanics (noted for Stage 4/5). |
| **Fleet Hangar (`fleet` popup)** | NavMenu (`Fleet Hangar`) | Focus Workspace (`popups.ts`) | **Commissioning & Orders Marked Unavailable Until Stage 5** | Free-credit/data fleet commissioning & order toggles disabled with clear Stage 5 notice (preventing ungrounded currency printing); existing vessels & hull repair remain inspectable. |
| **Calendar & Queue (`calendar`), Factions (`factions`), Jump (`jump`), Codex (`codex`), Events (`events` / `criticalAlerts`)** | HUD & NavMenu | Existing Modals (`popups.ts`, `panels.ts`) | **Refined / Filter Fixed** | Adds `'crew'` category filter to Events History; gates Calendar `Now` execution cleanly on `!state.shipTravel`. Dead handlers (`sim-reactor-hit`, `trigger-sample-events`, `warp-pulse`) cleaned from `shell.ts`. |

---

## 3. Player-Facing Behavior Changes

1. **Interactive Flagship & Visible Touch Alternatives:**
   - Tapping the Flagship sprite on Sector or Orbital System maps (or pressing the new bottom-left `Flagship` button / `Inspect Flagship on Map` NavMenu tile) opens a `Flagship Telemetry` context drawer with live hull, warp charge, cargo hold, power status, transit indicator, and deep links to Ship Systems & Power, Cargo Hold, Crew Roster, Orbital Map, and Sector Navigator.
   - Touch users now have a 1-tap `Coords` button on the bottom-left strip alongside the 460ms long-press gesture on empty space.
2. **Continuous Selection Highlight & Predictable Back-Stepping:**
   - Selection halos on nodes, neighbor beacons, POIs, and the flagship stay visible on the background map while viewing deep-linked popups pushed from a context drawer, and clear cleanly when dismissing to idle space.
   - `Escape` now always unwinds the topmost overlay one step at a time (`backStack` first across stacked modals/confirms → contextual drawer → idle map).
3. **Intent-Based Navigation Menu & Clearer Map Edge:**
   - The navigation menu is grouped into four goal-oriented sections: **Navigate & Explore**, **Ship & Logistics**, **Crew, Operations & Standing**, and **Records & Settings**.
   - Active Market Heat overlay renders an inline legend chip (`Amber Shortage · Teal Surplus · Blue Balanced`).
   - Top HUD clock remains readable below `860px` width instead of hiding via `display: none`, and shows `Transit → <Destination>` during warp flight as well as `PAUSED (CRIT)` when critical alerts pause simulation.
   - Clicking a sector mission flight chip while inside an orbital system view returns smoothly to the sector map and opens that node's drawer.
4. **Remote, Transit, and Exploit Gating:**
   - Once a sector's nodes and neighbor beacons are all revealed, `Radar Scan` switches to disabled `Sector Mapped`; once orbital POIs are swept, `System Sweep` switches to `Area Swept`.
   - Local orbital/surface actions (docking, claiming, upgrading, refining, vault storage, contracts, trading, settling outposts, asteroid mining, encounters, anomaly resolution, and orbital contacts sweep) require `isShipStationedAt(state, nodeId)` (`!shipTravel && currentNodeId === nodeId`). Sector-wide Recon Probes and remote Crew Dispatch remain accessible on revealed remote systems.
   - Cargo transfers pause cleanly during `shipTravel`, and all Station Refinery, Contract delivery, Settlement, Vault deposit, and Crew Provision checks read unreserved inventory (`getUnreservedGoodQty`).
   - Removed infinite/free-printing UI actions: clickable `Re-Survey Surface (+2 Data)` once `poi.explored === true`, instant `"Mine Again"` loop on resolved card runs, and ungrounded Stage 5 `Fleet` commissioning / order buttons (`Stage 5 Locked`).
5. **Surfaced Hidden Features & Confirmation Prompts:**
   - Exposed `outpost_process_ore` alongside `outpost_cargo_module` on settled outposts (context drawer + Hub Overview).
   - Removed `.slice(0, 4)` facility recipe truncation on station context drawers (moved full recipe list into `<details class="disclosure-panel">`) and `.slice(0, 2)` outpost/station posting cutoff in Crew Roster.
   - Added confirmation dialogs for `Dismiss` crew (`ask-dismiss-crew`) and `Jettison` cargo (`ask-jettison-cargo`), and added the missing `'crew'` category filter chip in Event History.

---

## 4. Files Changed

| File | Summary of Changes |
|---|---|
| `src/scripts/types.ts` | Added `{ kind: 'flagship' }` to UI-only `ContextSelection`; added optional `confirmDataAttr?: 'slot' \| 'crew' \| 'good'` to `confirm` popup variant (`CompactSavePayload` and `GameState` untouched). |
| `src/ui/uiState.ts` | Added `flagship` equality branch in `isSamePrimaryInterface` and updated `handleEscape` to pop stacked `backStack` layers one surface at a time. |
| `src/ui/navMenu.ts` | Grouped directory tiles into 4 player-intent categories and added `Inspect Flagship on Map` (`select-flagship`), preserving all 10 routes and single `data-popup="ship"`. |
| `src/ui/starMap.ts` | Made Sector & System Flagship sprites interactive `data-action="select-flagship"` buttons with selection ring and transparent `r="18"` touch hit zone; added selected halo on neighbor markers. |
| `src/ui/panels.ts` | Exported `isShipStationedAt`, `getRemoteActionReason`, `getUnreservedGoodQty`, `areAllSectorTargetsMapped`, `areAllSystemPoisSwept`; added `flagship` drawer, `Inspect Flagship` in empty-space drawer, un-truncated `<details>` facility recipes, surfaced `outpost_process_ore`, transit/remote locks, Jettison trigger, reserved cargo checks, and `'crew'` event filter. |
| `src/ui/hud.ts` | Updated location sub for live `Transit →` / `(Remote)`, kept clock/paused text crisp, added `Flagship` & `Coords` touch buttons, Market Heat legend chip, scan completion disabling (`Sector Mapped` / `Area Swept`), stationed gate on `Sweep Contacts`, and `data-scope="sector"` on sector mission chips. |
| `src/ui/popups.ts` | Unified stationed, transit, and unreserved cargo checks across node, POI, crew, jump, and ship popups; removed explored re-survey & resolved `Mine Again` buttons; locked Stage 5 fleet commissioning/orders; removed crew facility `.slice(0, 2)` cap; routed dismiss through `ask-dismiss-crew`; added dynamic `confirmDataAttr` attribute rendering. |
| `src/ui/shell.ts` | Wired `select-flagship`, `inspect-space`, `ask-dismiss-crew`, `ask-jettison-cargo` / `confirm-jettison-cargo`, sector-scope mission chip switch, live `loc-sub` / mapped scan timer sync, selection highlight continuity across drawer → popup → back, and removed dead handlers (`sim-reactor-hit`, `trigger-sample-events`, `warp-pulse`). |
| `src/ui/styles.css` | Restored `.hud-clock-btn` visibility at `<=860px` width, enabled `pointer-events: auto` on `.flagship-sprite`, and added `.hud-loc-btn.in-transit`, `.hud-stat-btn.warn/danger`, and `.heat-legend-chip` styling while preserving existing responsive/landscape rules. |
| `tests/uiNavigation.test.ts` | Added 4 Stage 1 regression tests (tests 49–52) verifying flagship selection, topmost Escape stepping, intent NavMenu, scan completion cap, exploit removals, hidden recipe exposure, crew facility assignments, dismiss/jettison confirms, remote/transit gates, reserved cargo, crew filter, and <=860px HUD clock visibility. |
| `Docs/stage-1-implementation-report.md` | Documented pre-code screen/control mapping and Stage 1 implementation & verification record. |

Untouched as required: `src/scripts/engine.ts`, `src/scripts/state.ts`, `src/scripts/storage.ts`, `Docs/Starward_Experience_Recovery_Plan.md`, `Docs/stage-0-baseline-audit.md`.

---

## 5. Actions Removed, Hidden, Merged, or Marked Unavailable

- **Removed:**
  - Clickable `Re-Survey Surface (+2 Data)` action after `poi.explored === true` (replaced with static surveyed readout).
  - Instant `"Mine Again"` repeat button (`start-mining-cards`) on resolved card run debrief screens.
  - Dead UI handlers `sim-reactor-hit`, `trigger-sample-events`, and `warp-pulse` from `src/ui/shell.ts`.
- **Marked Unavailable Until Stage 5:**
  - `deploy-fleet` (`Stage 5 Locked`) and `set-fleet-order` buttons in the Fleet Hangar popup (disabled in `popups.ts` with explanatory toast in `shell.ts` to prevent ungrounded free-credit/data fleet vessels; existing fleet telemetry and hull repairs remain inspectable).
- **Gated (Disabled When Remote, In Transit, or Mapped):**
  - `Radar Scan` / `System Sweep` disabled once all sector targets or system POIs are revealed (`Sector Mapped` / `Area Swept`).
  - `Sweep Contacts`, `resolve-anomaly`, Market Buy/Sell, Dock, Claim, Station Upgrade, Refine, Vault Store/Load, Contracts, Settle Outpost, Outpost Ops, Belt Mining, Encounter Deck, Tractor Collect Deposit, and Ship Reactor Repair disabled while in warp transit or viewing a remote star system.
  - `Cargo` transfers disabled while `state.shipTravel` is active; Ship `Execute Jump` / `Visit Sector` disabled during transit.
- **Merged / Surfaced:**
  - `outpost_process_ore` merged alongside `outpost_cargo_module` on settled outposts; full station/ship facility operations exposed in collapsible `<details>` without `.slice(0, 4)` truncation; `Flagship` and `Coords` touch controls added alongside long-press.

---

## 6. Verification Results (`npm test`, `npm run lint`, `npm run build`)

All automated checks ran cleanly after the final edit:

- **`npm test` (`tsx --test tests/*.test.ts`):** **52 passed, 0 failed** (`tests/coreCorrections.test.ts`, `tests/crewScoping.test.ts`, `tests/uiNavigation.test.ts`).
- **`npm run lint` (`tsc --noEmit`):** **Passed (exit code 0, 0 errors)**.
- **`npm run build` (`vite build`):** **Passed (exit code 0, 31 modules transformed; `dist/assets/index-Be6zOQyk.css` 29.05 kB, `dist/assets/index-C-2jnhJ-.js` 363.70 kB)**.
- **AI Studio Applet Tools (`compile_applet` + `lint_applet`):** **Both passed**.

---

## 7. Screenshots & Device-Test Evidence

- **Not Available in Container:** This headless Linux sandbox has no Chromium/Playwright browser binary or visual screenshot harness, and no physical Android touch device is attached. Therefore, live interactive desktop/mobile viewport screenshot captures and physical touch testing **were not executed** and cannot be claimed.
- **Automated Responsive / DOM / Interaction Coverage:** CSS breakpoint cascade integrity (`@media (max-width: 860px)` keeping `.hud-clock-btn` visible, `@media (max-height: 500px)` before `@media (pointer: coarse)`), `StarwardShell` mount/click/popstate listener lifecycle, `UIStateController` Escape stack & mutual exclusivity, and HTML structural outputs for all view contexts are verified by `tests/uiNavigation.test.ts` and `tests/coreCorrections.test.ts`.

---

## 8. Known Limitations & Unresolved Defects

- Gameplay progression pacing, economy pricing balance, Fleet passive loops (`deploy-fleet` / `set-fleet-order`), and dual Ship Bay vs. Timed Facility upgrade consolidation remain **intentionally deferred to Stages 2–6** per `Docs/Starward_Experience_Recovery_Plan.md`.
- Visual inspection of rendered mobile landscape pixel spacing (`640×360`, `844×390`, `915×412`) requires running in a browser outside this headless container.

---

## 9. Save Schema & Compatibility Confirmation

- **Confirmed:** `SCHEMA_VERSION` remains `3`, `CompactSavePayload` in `src/scripts/types.ts` and serialization in `src/scripts/storage.ts` / `src/scripts/state.ts` were not modified.
- All existing IndexedDB / Seed+Delta serialization, corruption-preservation, and v3 save-round-trip tests in `tests/coreCorrections.test.ts` and `tests/uiNavigation.test.ts` passed (`52/52`).

---

## 10. Stage 2 Local Navigation Scope Confirmation

- **Confirmed:** No Stage 2 local orbital sub-system flagship movement, orbit splines, docking approach animations, or landing physics were implemented or faked. Entering an orbital system remains an immediate inspection/stationed context view gated cleanly on arrival.

