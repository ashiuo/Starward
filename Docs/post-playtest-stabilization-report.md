# Starward Post-Playtest Stabilization & Experience Update Report

## 1. Overview
This report documents the post-playtest stabilization and experience update implemented across Starward's simulation state, storage, logistics, economy, and landscape-first DOM/SVG interface while preserving Schema v3 (`SCHEMA_VERSION = 3`) save compatibility and existing gameplay rules.

## 2. Root Causes Discovered & Fixes Implemented

### A. Save Slot Isolation, `lastTick` Time-Jump & "Vepster Basin" Leak
- **Root Causes:**
  1. `listSaveSlots()` previously displayed `sec.name` (`"Vepster Basin"` for Sector 1) even when only Helios Anchor (`knownSystemsCount === 1`) had been discovered.
  2. Fresh state events, discoveries, and initial log copy referenced `"Vepster Basin"` before the player discovered surrounding sector systems.
  3. Switching save slots via `switchSaveSlot()` loaded the target slot with its old `lastTick` timestamp, allowing the next `advanceSimulation` tick to compute a large elapsed delta and trigger `stepPassiveScanning()` across dormant wall time (spontaneously revealing outer systems).
  4. `memorySaves` read/write paths and nested arrays (`crew`, `fleet`, `missions`, `discoveries`, `feed`, `contracts`, `powerNetwork`) risked shared mutable object references across slot snapshots, and `hydrateSector()` omitted explicit `node.entered = Boolean(nd.entered)` restoration after lazy `ensureNodeSystem()` regeneration.
- **Fixes:**
  - Deep-cloned nested collections via `structuredClone` in `dehydrateState()` and `hydrateState()` (`src/scripts/state.ts`), and on `memorySaves` reads/writes (`src/scripts/storage.ts`).
  - Added explicit `targetSlotId` parameter to `saveSlot(state, now, targetSlotId)` so saving into another slot never mutates `state.slotId`.
  - Updated `listSaveSlots()` (`src/scripts/storage.ts`) to hydrate sectors and compute `currentSystemName`, `knownSystemsCount`, `chartedSystemsCount`, and `totalSystemsCount`, masking `sectorName` to `currentSystemName` (`"Helios Anchor"`) while in Sector 1 with `knownSystemsCount <= 1`.
  - Cleaned fresh `events`, `discoveries`, and `feed` copy (`src/scripts/state.ts`), node modal labels (`src/ui/popups.ts`), prototype note (`src/ui/panels.ts`), and navigation toasts (`src/ui/shell.ts`) so unrevealed `"Vepster Basin"` never leaks prematurely.
  - Reset `nextState.lastTick = switchNow` and cleared transient UI/market selection fields in `switchSaveSlot()` (`src/ui/shell.ts`).
  - Restored `node.entered = Boolean(nd.entered)` when defined inside `hydrateSector()` (`src/scripts/state.ts`) so charting (`charted`) and visiting (`entered`) remain strictly distinct across save/load.

### B. Shared Information Panel (`▶`) Mechanism & Detail Drawers
- **Root Cause:**
  - `StarwardShell.handleClick` checked `'detailId' in activePopup` before updating `detailId`. Because `openPopup()` initialized popups without a `detailId` property (`{ type: 'crew' }`, `{ type: 'cargo' }`, `{ type: 'systemPoi', ... }`, etc.), `'detailId' in activePopup` evaluated to `false` and silently dropped all `▶` toggle clicks.
  - `isSamePrimaryInterface` in `src/ui/uiState.ts` did not compare `detailId` on `crew`, `fleet`, and `factions` popups, `.detail-drawer` lacked a consistent `close-detail` control, and Cargo Transfers had no Commodity Codex detail drawer wiring.
- **Fixes:**
  - Replaced `'detailId' in activePopup` with explicit `supportsDetailDrawer(activePopup)` helper and wired `close-detail` (`✕`) in `src/ui/shell.ts`.
  - Exported shared `arrowBtn`, `renderDetailCloseHeader`, `wrapWithDrawer`, and `renderGoodDetailDrawer` in `src/ui/panels.ts` and removed duplicate helpers from `src/ui/popups.ts`.
  - Updated `isSamePrimaryInterface` in `src/ui/uiState.ts` to preserve drawer transitions accurately on `crew`, `fleet`, and `factions`.
  - Added `detailId` drawer wiring to `renderCargoTransfersPopupHtml` (`src/ui/panels.ts`) and `renderCargoPopup` (`src/ui/popups.ts`), and added `renderDetailCloseHeader` to Crew, Ship Bays, Fleet, and Factions drawers.

### C. Authoritative Commodity Descriptions & Vector SVG Icons
- **Root Cause:** Commodity lists relied on small square `.good-dot` spans and lacked structured origin, classification, production method, recipe, and inventory location breakdowns.
- **Fixes:**
  - Added authoritative `classification`, `origin`, and `productionMethod` fields to all 11 entries in `GOODS_CATALOG` and exported `goodIconSvg(id, size)` (`src/scripts/goods.ts`).
  - Replaced `.good-dot` across Market chips/rows/tickets, Cargo Transfers, Station Refinery & Vault, Crew Provisions, and Production cards (`src/ui/panels.ts`, `src/ui/popups.ts`).
  - Populated `renderGoodDetailDrawer()` directly from `GOODS_CATALOG`, `HUB_CHAINS`, `STATION_CHAINS`, `ACTIVITY_RECIPES`, and `listAllLocationInventories(state)` without inventing contradictory lore or recipes.

### D. Market Inventory Location Feedback & Legitimate Transfer Integration
- **Root Cause:** Selling goods stored in local Station Storage or remote warehouses failed cleanly at the engine layer (preserving physical separation), but the Market order ticket only showed Ship Hold vs generic counts without showing why storage stock could not be sold directly or offering a docked transfer shortcut.
- **Fixes:**
  - Updated `renderMarketConsoleHtml` (`src/ui/popups.ts`) to inspect `listAllLocationInventories(state)`, separating Ship Cargo Hold, Local Facility Storage (or Accessible Storage), and Remote Storage (`Stg N` / `Rem N` tags on market rows + dedicated ticket tiles).
  - Rendered clear physical-separation explanations when Sell orders are blocked by storage location and provided a one-click `"Transfer N to Ship Hold"` button (`data-action="transfer-to-hold"`) wired through `transferCargoBetweenLocationsAction` in `src/ui/shell.ts` (zero auto-teleportation, zero bypass of docking/reservation/capacity rules).

### E. Helios Anchor Ownership & Permissions
- **Root Cause:** `procedural.ts` initialized Sector 1 `nodeId === 0` (Helios Anchor) with `station.claimed: true`, blurring League starter port access with private player station ownership.
- **Fixes:**
  - Added `isHeliosAnchorStation(depth, nodeId, poiId?)` (`src/scripts/state.ts`) and initialized Helios Anchor in `src/scripts/procedural.ts` with `faction: 'league'` and `claimed: false`.
  - Rejected `claimSystemStation()` cleanly (`sound: 'warn'`) for Helios Anchor while explicitly preserving starter storage (`depositWarehouseGood`, `withdrawWarehouseGood`, `reachableForTransfer`, `getTotalHoardedQty`), docking, commercial market, and refinery access in `src/scripts/engine.ts`, `src/scripts/logistics.ts`, `src/scripts/economy.ts`, `src/ui/starMap.ts`, `src/ui/panels.ts`, and `src/ui/popups.ts`.
  - Updated `hydrateState()` to reassign orphaned `'station'` crew members back to `{ kind: 'ship' }` if their assigned station is not privately owned.

### F. Global Text-Size Settings, Production & Crew Layout Refinements
- Added `src/ui/displaySettings.ts` managing `compact | normal | large | xlarge` in `localStorage` (`'starward_text_size_v1'`), initialized at boot in `src/main.ts` and `src/ui/shell.ts`, with selector buttons in Codex → Settings (`src/ui/popups.ts`).
- Added CSS root scaling (`html[data-text-size="compact|normal|large|xlarge"]` with `1rem` body typography) in `src/ui/styles.css`, preserved `@media (pointer: coarse)` 44px touch targets, and shifted single-column `.popup-split` stacking to `max-width: 720px`.
- Standardized compact, scannable `.prod-card-list` + `renderProductionRecipeCard` across Ship Power upgrades, Calendar schedule, Planetary Outpost, and Ore Refinery with scrollable containers (`.prod-card-list`, `.scroll-list-box`), and compacted Crew & Recruitment cards (`.compact-crew-grid`, `.compact-crew-card`, `.crew-scroll-grid`, `48x56px` portraits).

## 3. Save Compatibility & Migration (`SCHEMA_VERSION = 3`)
- Preserved `SCHEMA_VERSION = 3`; zero save resets or destructive migrations were introduced.
- Legacy Schema v3 saves retain all discoveries, ship cargo, outer claimed stations, settled planetary outposts, crew roster, contracts, and calendar progression.
- Inside `hydrateSector()`, legacy Helios Anchor saves (`depth === 1 && nodeId === 0`) automatically normalize to `claimed: false`, `faction: 'league'`, and `assignedCrewId: null` (with affected crew returned safely to `{ kind: 'ship' }`) while preserving all stored Helios Anchor `warehouse` quantities, `level`, and `lastDockAt`.

## 4. Files Modified & Added
- **Source (`src/`):**
  - `src/scripts/types.ts`
  - `src/scripts/procedural.ts`
  - `src/scripts/state.ts`
  - `src/scripts/storage.ts`
  - `src/scripts/goods.ts`
  - `src/scripts/logistics.ts`
  - `src/scripts/economy.ts`
  - `src/scripts/engine.ts`
  - `src/ui/displaySettings.ts` *(new)*
  - `src/ui/uiState.ts`
  - `src/ui/starMap.ts`
  - `src/ui/panels.ts`
  - `src/ui/popups.ts`
  - `src/ui/shell.ts`
  - `src/ui/styles.css`
  - `src/main.ts`
- **Tests (`tests/`):**
  - `tests/crewScoping.test.ts` *(updated baseline to use an outer claimable station)*
  - `tests/prototypeSystems.test.ts` *(updated Helios Anchor assertions to validate League-owned starter access & claim rejection)*
  - `tests/navigationAndExploration.test.ts` *(updated Cargo Transfer UI test for outer claimable station + Helios Anchor starter storage)*
  - `tests/postPlaytestStabilization.test.ts` *(new — 9 integration & regression tests covering save isolation, 12-step discovery sequence, `lastTick` reset, charting vs discovery, `▶` drawer interaction, SVG icons, market storage feedback & transfer, Helios Anchor ownership, global text sizing & CSS touch guards, and real production/crew execution)*
- **Documentation (`Docs/`):**
  - `Docs/post-playtest-stabilization-report.md` *(new)*
  - `Docs/latest_answer.md` *(updated)*

## 5. Verification Results
Executed cleanly after final edits:
- **`npm test`**: `80` tests run, `80` passed, `0` failed (`duration_ms: 4481.74`).
- **`npm run lint` (`tsc --noEmit`)**: Exited `0` with zero TypeScript errors.
- **`npm run build` (`vite build`)**: Exited `0`; built 32 modules into `dist/` (`dist/index.html` `1.47 kB`, `dist/assets/index-BShtzXyp.css` `35.52 kB`, `dist/assets/index-Cp_SZw4Q.js` `444.00 kB`).

## 6. Remaining Limitations & Environment Note
- **Git Repository State:** The restored `/app/applet` workspace container does not contain `.git` metadata or GitHub credentials, so changes in this workspace could not be committed directly to `ashiuo/Starward` `main` from inside the container without re-attaching/syncing via the external GitHub integration.
- **Physical Hardware Verification:** Touch gestures, IndexedDB persistence across full browser reloads, and visual density across mobile landscape phones (`compact`–`xlarge`) were verified through headless DOM/fake-IndexedDB harness tests and stylesheet inspection rather than a physical touch device.
