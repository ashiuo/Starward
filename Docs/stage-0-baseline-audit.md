# Starward — Stage 0: Complete Baseline Audit

**Date:** 2026-12-11  
**Authoritative Product Direction:** `Docs/Starward_Experience_Recovery_Plan.md` (referenced as `Docs/experience-recovery-plan.md` in the Stage 0 brief)  
**Baseline Commit Reference:** `1712cbdc6a30a04693293afbb85a3da4d26b39a0` (`2026-12-11`, as recorded in `Docs/Starward_Experience_Recovery_Plan.md:6`; **UNVERIFIED** directly via `git` CLI because `.git` is absent from `/app/applet`)  
**Audit Scope:** Full static inspection of all `src/` and `tests/` files, `index.html`, `package.json`, and `Docs/`, plus diagnostic runs of `npm test`, `npm run lint`, and `npm run build`. Zero application code, mechanics, UI, or save schemas were altered.

---

## 1. Executive Summary

Starward is a TypeScript + Vite single-page space exploration and management prototype using SVG map rendering, HTML5 Canvas background/FX (`#space-canvas`, `#fx-canvas`), procedural Web Audio synth/SFX, and IndexedDB persistence (`SCHEMA_VERSION = 3`). Beneath a compact dark-space map shell (`src/ui/shell.ts`, `src/ui/hud.ts`), the codebase already contains a surprisingly broad set of mechanics: two-tier procedural star sectors and star systems (`src/scripts/procedural.ts`), continuous sector flight interpolation (`ShipTravelState` in `src/scripts/engine.ts`), supply-chain markets with hoarding monopoly logic (`src/scripts/economy.ts`), a reactor/distributor/reserve power-shedding simulator (`src/scripts/power.ts`), a custom Starward calendar with timed/scheduled facility recipes (`src/scripts/calendar.ts`, `src/scripts/activities.ts`), physical location-scoped storage (`src/scripts/logistics.ts`), crew roles/traits/payroll (`src/scripts/traits.ts`), rolling exploration card decks (`src/scripts/cards.ts`), faction contracts/reputation, and autonomous fleet vessels.

However, source-level tracing confirms why the live player experience feels fragmented, arbitrary, and disconnected:

1. **No Real Local Spatial Simulation & Bypassed Proximity Rules:** Neither planets, moons, stations, nor asteroid belts actually orbit or move over time; all system positions are fixed SVG coordinates computed once at generation (`orbitCoords` in `src/scripts/procedural.ts:240-246`), with only CSS rotation applied to binary/ternary stars (`orbitSpin` in `src/ui/styles.css:907-910`). While planetary surface surveys (`exploreCelestialBody`, `src/scripts/engine.ts:2481-2493`) and physical cargo transfers (`src/scripts/logistics.ts:116-170`) check `currentNodeId`, **almost every station, market, mining card, patrol card, encounter, and anomaly action omits engine-level checks for proximity, ship transit (`!state.shipTravel`), docking, or orbit state**. Inside a system, there is no local flight, approach, docking sequence, undock, or landing.
2. **Three Incompatible Simulation Clocks:** Simulation speed (`0`–`8×` and critical-event auto-pause) controls `calendar.simTimeMs`, power reserve, timed facility activities, passive scanning, and sector ship flight (`Math.min(4, speed)` — capped at `4×`, completing most trips in 1–2 real seconds). Meanwhile, passive Data, Hull self-repair, Warp Charge regen, and dynamic market ticks advance continuously on real wall-clock `elapsedSec` **even while paused (`0×` or critical pause)**, and Fleet cycles, Crew/Probe missions, Payroll, Faction Contracts, Radar cooldown, Dock cooldown, and Asteroid cooldown run on wall-clock `Date.now()` timestamps **completely unaffected by speed multipliers, pause locks, or offline catch-up**.
3. **Economy Contradictions & Infinite Reward Exploits:** Although commit `1712cbd` removed passive CR/s printing and card CR baselines, several major exploits and ungrounded flows remain:
   - **Re-Surveying planets/moons (`exploreCelestialBody`) is infinitely repeatable at zero cost and zero cooldown**, printing `+2 Data` and `+1x Ferronium` (on uninhabited planets) or `+1x Water` / `+1x Stardust Ore` per click.
   - **Autonomous Fleet `'trade'`, `'bounty'`, and `'explore'` orders (`resolveFleetCycle`) still print Credits (and Research Data) out of thin air** without spending capital, buying/selling commodities, using `FleetVessel.cargo`, or affecting any station/hub market stock.
   - **Station Ore Refining (`refineMineralAtStation`) vaporizes minerals directly into Credits/Data/DM** instead of producing refined materials, while Ship Bays can still be upgraded **instantly with zero Ferronium/materials anywhere in space** (`upgradeShipBay`) alongside a parallel **timed physical-material activity system** (`activities.ts`) that upgrades overlapping ship stats.
   - **One implemented crafting loop (`outpost_process_ore`: Stardust Ore → Ferronium)** has **no UI trigger anywhere in the game**, and direct `state.cargo` decrements in refining, contracts, sector jumps, and crew supplies bypass `shipReservedCargo`.

Automated checks currently pass (`48/48` tests, `tsc --noEmit` exit `0`, `vite build` exit `0`), and `IndexedDB` persistence (`SCHEMA_VERSION = 3`) is defensively engineered. Visual rendering, live animations, frame pacing, and real Android touch ergonomics remain **UNVERIFIED** in this text-only container.

---

## 2. Complete UI and Navigation Inventory

Starward enforces a mutually exclusive overlay model in `StarwardShell` (`src/ui/shell.ts:127-196`, `src/ui/uiState.ts:1-248`) layered over a single full-viewport SVG map (`#map-stage`, `100dvw × 100dvh`):
- **Level 1 (`#map-stage`):** Sector Map (`renderSectorMap`) OR System Orbital Map (`renderSystemOrbitalMap`).
- **Level 2 (`hud-bar`, `important-banner-slot`, `map-edge-layer`):** Persistent HUD rail, conditional banner ribbon, bottom-left map actions/flight chips, bottom-right zoom cluster, and warp banner.
- **Level 3 (`uiMode: 'contextual' | 'navMenu' | 'popup'`):** Right-side `.context-sheet` drawer, Command Menu modal (`.nav-menu-panel`), or full/split `.popup-panel`. Opening one closes the previous (with optional history stack via `data-push-back="true"`).
- **Pre-Game Gate (`#orientation-gate`):** Full-screen blocker rendered when viewport is portrait (`height > width`, `src/ui/orientation.ts:183-254`).

### 2.1 Persistent Map, HUD, Banners & Orientation Gate

| Surface / Control | Location (`src/ui/`) | Intended Behavior (Player-Facing) | Actual Behavior Verified in Code | Notes / Issues |
|---|---|---|---|---|
| **Portrait Orientation Gate** & `Switch to Landscape` (`attempt-landscape-lock`) | `orientation.ts:103, 246` | Blocks portrait play; attempts fullscreen + `screen.orientation.lock('landscape')`. | Works per Web API availability (`catch` silently handles unsupported browsers). | Visual/device behavior on mobile **UNVERIFIED**. |
| **HUD Location Pill** (`open-popup` → `jump`) | `hud.ts:59-67` | Shows `STARWARD`, current Sector/Depth or System name (`In Transit` if flying); opens Sector Navigator. | Opens `jump` popup (`StarwardShell.openPopup`). | `hud-brand-word` hidden `<=960px`; `hud-loc-sub` truncates to `68px` at `<=720px` (`styles.css:1750, 1875`). |
| **HUD Credits Readout** (`[data-bind="credits"]`) | `hud.ts:70-73` | Displays current Credits balance (`CR`). | Read-only telemetry `<div>`; updated via `updateLiveTimers`. | Clean; no longer displays fake `+CR/s`. |
| **HUD Cargo Hold Button** (`open-popup` → `cargo`) | `hud.ts:74-78` | Displays `used/max` tonnage (`t`); opens Cargo Transfers. | Opens `cargo` popup directly. | Clear intent and functional route. |
| **HUD Hull & Warp Button** (`open-popup` → `ship` `tab="facilities"`) | `hud.ts:79-83` | Shows `Hull HP / Warp %`; opens Hull & Void Perks tab. | Opens `ship` popup on `facilities` tab (`Hull & Void Perks`). | `facilities` tab mixes Hull Repairs/Evolution with Void Perks, despite tab key naming `facilities`. |
| **HUD Power Button** (`open-popup` → `ship` `tab="power"`) | `hud.ts:84-88` | Shows delivered MW & reserve %; opens Power Network tab. | Opens `ship` popup on `power` tab (`Power Network & Schedule`). | Hidden on narrow screens (`<=720px`, `.hud-hide-xs`). |
| **HUD Calendar Clock Button** (`open-popup` → `calendar`) | `hud.ts:92-94` | Shows formatted Starward time or `PAUSED (CRIT)`; opens Calendar & Queue. | Opens `calendar` popup. | Hidden `<=860px` (`styles.css:1768`); clock falls back only to NavMenu on small phones. |
| **HUD Speed Group** (`0`/`||`, `1×`, `2×`, `4×`, `8×`) (`set-speed`) | `hud.ts:96-100` | Sets simulation speed multiplier. | Calls `setSimSpeedAction`. If `pausedByCriticalEvent` is true, **still updates `speed` silently behind lock without resuming sim** (`engine.ts:2618-2621`), giving muted feedback (button remains visually inactive). | `8×` speed affects calendar/power/activities/scanning, **but sector flight is capped at `4×`** (`engine.ts:566`) and Date.now timers are unaffected (`1×` real time). |
| **HUD Alerts Button** (`open-popup` → `criticalAlerts` / `events`) | `hud.ts:104-106` | Shows unacknowledged critical or important count badge; opens Critical Alerts or Event History. | Opens `criticalAlerts` if `critCount > 0`, else `events`. | Functional. |
| **HUD Menu Button** (`toggle-nav-menu`) | `hud.ts:109-111` | Toggles Command Menu overlay. | Opens/closes `navMenu`. | Active state styled clearly. |
| **Critical / Important Banner Ribbon** | `hud.ts:118-140` | Surfaces top unacknowledged critical alert (`Review & Resume`) or newest important alert (`History` / `Dismiss` via `ack-critical`). | Renders `.important-banner`; `Dismiss` acknowledges important alert; `Review & Resume` opens `criticalAlerts`. | Shifts left when contextual drawer is open (`styles.css:384-386`); visual overlap on narrow screens **UNVERIFIED**. |
| **Map Edge Left — System / Sector Toggle** (`enter-system` / `exit-system`) | `hud.ts:157-164` | Enters current system orbital view or exits back to Sector Map. | Switches `activeSystemNodeId` & renders orbital/sector map. Hidden while `shipTravel` is active. | Functional. |
| **Map Edge Left — `Patrol Cards`** (`start-sweep-cards`) | `hud.ts:159` | In System View, opens Exploration Deck for system sweep. | Immediately starts `'sweep'` card run (`startCardRun`) with **no cost, cooldown, or proximity/transit check**. | Redundant/ambiguous vs Encounter POIs & Asteroid Mining Runs; can be farmed endlessly in safe system. |
| **Map Edge Left — Active Flight / Fleet Chips** | `hud.ts:169-192` | Shows up to 2 active missions (click → `select-node`/`select-poi`) and 1 active fleet vessel (click → `open-popup` `fleet`). | Live progress bar/ETA updated every 133ms; clicking selects target or opens fleet modal. | If in System View and user clicks a Sector mission chip (`select-node`), `selectContext` opens Sector Node drawer **while still looking at System Map** unless view switches—works visually via SVG re-render? Wait: `select-node` does NOT exit System View (`shell.ts:998`)! |
| **Map Edge Left — `Radar Scan` (`radar-scan`) & `Market Heat` (`toggle-heat`)** | `hud.ts:198-206` | Triggers `runRadarScan` (shows cooldown timer); toggles Economy Heat rings on nodes/POIs. | `radar-scan` reveals systems + grants free Research Data; `toggle-heat` flips `heatOverlay` and draws colored rings + `NEED X` / `BUY X` labels. | `radar-scan` cooldown uses `Date.now()` (unscaled by sim speed). Heat overlay has no legend explaining orange=shortage vs cyan=surplus vs blue=balanced. |
| **Map Edge Right — Zoom (`zoom-out`, `zoom-reset`, `zoom-in`)** | `hud.ts:211-213` | Adjusts map zoom (`0.65×`–`3.6×`) or resets camera (`1.0×`). | Delegates to `MapViewportController`; zoom label updates live. | Functional. |
| **Warp FX Banner — `Skip FX`** (`skip-warp-fx`) | `shell.ts:336, 982` | Shown during warp streak VFX to dismiss banner immediately. | Hides `.warp-fx-banner` early. | Decorative; does not skip authoritative `shipTravel`. |

### 2.2 Interactive SVG Map Nodes & Gestures (`starMap.ts`, `mapViewport.ts`, `shell.ts`)

| Map Element / Gesture | Handler (`src/ui/`) | Intended Behavior | Actual Behavior | Issues |
|---|---|---|---|---|
| **Sector Star Node** (`select-node`) | `shell.ts:998` | Click/Enter/long-press selects node & opens Context Drawer. | Reveals node drawer if `node.revealed`; also switches `currentNodeId`? No, sets `selection = { kind: 'node', nodeId }`. | Unrevealed nodes are omitted from DOM entirely (hidden behind fog). |
| **Neighbor Sector Beacon** (`select-neighbor`) | `shell.ts:1007` | Selects edge beacon to another sector. | Opens Neighbor Beacon drawer when `marker.discovered === true`. | Jump is instantaneous (`warpToNeighborSector`) unlike in-sector flight. |
| **System Orbital POI** (`select-poi`) | `shell.ts:1017` | Selects Planet, Moon, Station, Asteroid Belt, Deposit, or Encounter. | Opens POI Context Drawer. | Works across all 6 POI kinds. |
| **Pointer Drag / Wheel / Pinch / Double-tap / 460ms Long-Press** | `mapViewport.ts:1-365`, `shell.ts:520-599` | Pan, zoom, and 460ms touch long-press to inspect targets or empty sector space (`selection.kind === 'empty'`). | Implemented cleanly with `8px` tolerance, multi-touch/wheel cancellation, and Android `contextmenu` prevention. | Real-device coordinate fidelity under CSS transform/DPR and mobile Chrome ergonomics **UNVERIFIED**. |

### 2.3 Contextual Inspector Drawer (`.context-sheet`, `panels.ts:85-394`)

1. **Empty Sector Coordinates (`selection.kind === 'empty'`):** Displays Grid X/Y, LY from Flagship, Radar/Warp reachability, `Inspect Nearest: <Name>` (`select-node`), and `Run Radar Scan` (`radar-scan`). Functional.
2. **Neighbor Sector Beacon (`selection.kind === 'neighbor'`):** Displays Target Sector, Distance LY, power/range warning, and `Jump to Sector N` (`warp-neighbor`). Functional, **but jumps instantaneously without travel time or resource cost**.
3. **Star System Node (`selection.kind === 'node'`):**
   - Stats: Distance (computed from live `getFlagshipSectorPosition`), Warp Range, System State (`Discovered` / `Approaching` / `Entered`), Satellites (`P · M` if entered else `Uncharted`).
   - Anomaly inline buttons (`resolve-anomaly`) shown whenever `node.charted && !node.anomaly.resolved` — **even when Flagship is light-years away or in transit!**
   - Actions: `Fly to <System>` (`warp-system`, disabled if here or inbound/unpowered/out-of-range), `Open <System> Orbital Map` (`enter-system`, enabled if `(entered || isHere) && !shipTravel`), `Transfer Station Storage` (if `stationPoi && isHere`), `Full Ops & Probes` (`inspect-node`).
   - **Discrepancy:** An entered system far away still lets player click `Open <System> Orbital Map` from afar and inspect its orbital map & trigger remote actions (`dock`, `trade`, `mine`, `cards`, `refine`).
4. **Planet or Moon POI (`selection.kind === 'poi'`, `kind === 'planet' | 'moon'`):**
   - Stats: Survey State (`Explored & Mapped` / `Unexplored`), Installations.
   - Actions:
     - `Explore & Collect Samples` / `Re-Survey Surface (+2 Data)` (`explore-celestial`, disabled in UI if `!isHere`, though missing `!shipTravel` in `isHere` check at `panels.ts:255`!). **Exploit:** Infinite free re-survey printing Data + samples (`Ferronium` on uninhabited planets!).
     - `Open Hub Market & Contracts` (`inspect-poi`, if `hub`): **NOT disabled when `!isHere`**, allowing remote trading!
     - `Settle Outpost` (`settle-outpost`, disabled if `!isHere` or lacking CR/Rations/Water).
     - If Outpost settled: `Outpost Storage (X/Yu)` (`open-popup` `cargo` targeted at outpost) and `Build Outpost Cargo Module (+16u)` (`start-activity` `outpost_cargo_module`). **Note:** `start-activity` button is NOT disabled if lacking Ferronium/CR or outpost capability, only failing via toast on click; **`outpost_process_ore` recipe is completely missing from UI!**
5. **Station POI (`selection.kind === 'poi'`, `kind === 'base'`):**
   - Capabilities badges (`cap-tag`), Storage (`used/max`), Ownership (`Owned`/`Neutral Dock`).
   - Actions:
     - `Dock & Recharge` (`dock-station`, disabled when `!isHere` or on cooldown — UI omits `!shipTravel` check).
     - `Transfer Ship ↔ Station Storage` (`open-popup` `cargo`, disabled when `!isHere`).
     - `Full Station Console (Refinery & Contracts)` (`inspect-poi`, **enabled remotely even when `!isHere`!**).
     - `Facility Operations`: renders **`stRecipes.slice(0, 4)` ONLY** (`panels.ts:323`), hiding 4 other ship recipes (`ship_reserve_up`, `ship_warp_range_up`, `ship_scanner_array_up`, `ship_cargo_mod_up`) and the 1 station research recipe (`research_telemetry_pack`)!
6. **Asteroid Belt / Deposit / Encounter POI (`panels.ts:370-390`):**
   - Actions: `Tractor Collect Deposit` (`quick-collect-poi`), `Launch Rolling Mining Run` (`start-mining-cards`), `Open Encounter Deck` (`start-encounter-cards`), and `Open Detailed Operations` (`inspect-poi`).
   - **Critical UI/Engine Gap:** Does **NOT** check `isHere` or `!shipTravel` at all! Player can click any asteroid belt, deposit, or encounter in any entered system across the sector remotely!

### 2.4 Consolidated Command Directory (`navMenu.ts:1-181`, `toggle-nav-menu`)

Status banner at top shows Credits, Hull/Max, Cargo weight, Date, and Sim Speed. Tiles grouped into 4 areas (`Ship`, `Exploration`, `Operations`, `Information`):

| Group | Tile Label | Target Popup / Action | Duplicate / Misleading / Notes |
|---|---|---|---|
| **Ship** | `Flagship & Systems` | `ship` (`tab="modules"`) | Note: HUD `Hull` opens `ship` (`facilities`), HUD `Power` opens `ship` (`power`), NavMenu opens `ship` (`modules`). Intentional deep-links into 3-tab modal. |
| **Ship** | `Cargo & Transfers` | `cargo` | Same as HUD `HOLD` button and Context Drawer storage buttons. |
| **Ship** | `Crew Roster` | `crew` | Primary access to Crew, Payroll, Supply & Recruitment. |
| **Exploration** | `Sector Navigator & Jump` | `jump` | Same as HUD Location Pill. |
| **Exploration** | `Current System` / `← Return to Sector Map` | `inspect-node` (on Sector Map) / `exit-system` (in System View) | Context-aware dual behavior. Notice on Sector Map it opens the `node` popup instead of entering System Map directly! |
| **Exploration** | `Exploration Cards` | `cards` | Opens cards popup; shows "No Active Card Draw" placeholder if no deck is currently drawn! |
| **Exploration** | `Discoveries Codex` | `codex` (`discoveries`) | Tab 1 of 3-tab Codex/Settings popup. |
| **Operations** | `Fleet Command` | `fleet` | Primary access to Escort Fleet (`node` popup for System 0 also links here). |
| **Operations** | `Activity Queue & Schedule` | `calendar` | Same as HUD Clock button (essential on `<=860px` where HUD clock is hidden). |
| **Operations** | `Faction Reputation` | `factions` | Primary access to Factions. |
| **Information** | `Events & Alerts` | `criticalAlerts` (if >0 crits) else `events` | Same as HUD Alerts button. |
| **Information** | `Flight Log` | `codex` (`feed`) | Tab 2 of Codex/Settings popup. |
| **Information** | `Settings, Reset & Saves` | `codex` (`settings`) | Tab 3 of Codex/Settings popup. |

### 2.5 Popups & Modals (`popups.ts:278-1788`, `panels.ts:527-1013`)

| Popup Type (`PopupKind`) | Tabs / Interactive Controls | Issues / Duplicates / Missing Checks |
|---|---|---|
| **`node`** (`NodePopup`) | System 0: `Enter System`, `Ship Hangar`, `Fleet Command`. Outer revealed nodes: `Fly to` (`warp-system`), `Open Orbital Map` (`enter-system`), `Anomaly Choices` (`resolve-anomaly` — **no proximity/transit gate!**), `Launch Probe` (`launch-probe`), `Dispatch Crew` (`dispatch-crew`). | Duplicates Context Drawer (`node`) + adds remote Probes/Crew dispatch. Still allows `resolve-anomaly` remotely from anywhere in the sector. |
| **`systemPoi` (Planet Hub)** | Tabs: `Planet & Outpost` (`Settle Outpost`, `Launch Probe`), `Dynamic Market` (Slider `1-15×` + `◀`/`▶`, `Buy N`, `Sell N`, `All`, `▶` Good Codex Drawer). | **Zero proximity/transit gate!** Allows buying, selling, settling outposts, and launching probes while Flagship is light-years away or warping. Good Codex Drawer shows `"Refine: ..."` even for non-mineral consumables (`Consumed by Crew / Hubs`). |
| **`systemPoi` (Space Station)** | Tabs: `Station Ops` (`Dock Now`, `Claim`, `Expand Modules Mk.1–4`), `Refinery & Vault` (`Refine 1` per mineral; if claimed: Slider + `Store N` / `Load N` + `▶` Drawer), `Contracts` (`Refresh Board` [free!], `Sign` per contract). | **Zero proximity/transit gate!** Player can dock, heal, charge warp, claim, upgrade, refine, deposit/withdraw warehouse, and accept contracts while in another system! `Contracts` board is global (`state.contracts`) even though shown inside a specific station's popup, and `Refresh Board` (`refresh-contracts`) is free with zero cooldown/cost. |
| **`systemPoi` (Asteroids / Encounter / Deposit)** | Asteroids: `Launch Rolling Mining Run`, `Launch Probe`. Encounter: `Open Rolling Encounter Deck`, `Launch Probe`. Deposit/Uninhabited: `Collect Now`, `Launch Probe`, `Dispatch Crew`. | **Zero proximity/transit gate!** Also lacks any button for `explore-celestial` on uninhabited planets (that only exists in the Context Drawer, forcing players who opened `Open Detailed Operations` to back out to survey!). |
| **`cards` (Exploration Deck)** | 5-card grid. Rigging phase: `Replace` (`reroll-card`), `Capt Override` (`captain-override`, on Hazard/Hostile), `Draw Card Outcome` (`draw-card`). Drawn phase: Safe tactic vs Bold push (`resolve-card-tactic`). Resolved phase: `Mine Again` (if mining!) / `Continue`. | `Mine Again` lets player chain rolling mining runs back-to-back indefinitely with zero fuel/time/energy cost and no location check. |
| **`cargo` (Cargo Transfers)** | Target selector (`select-cargo-target`), Slider `1-15×` (`step-slider` / `trade-slider`), two storage columns (`transfer-good`, `transfer-all`). | Instantaneous `0s` transfer (by prototype design). Enforces `atSameSystem` for Station/Outpost (missing `!shipTravel` check!) and nearby check for Fleet (`!active || from/to === currentNodeId`). No jettison button exists in UI despite `jettisonCargoItem` existing in `engine.ts:196`. |
| **`crew` (Command Roster)** | 5 Provision buttons (`Use Rations/Water/Plants/Vitamins/Medicines`), Crew cards (`▶` Dossier Drawer, `Post: <Facility>`, `Return to Ship`, `Dismiss`), Recruitment (`Refresh` 10 Data, `Hire Officer/Crew`). | Facility posting only displays `.slice(0, 2)` eligible facilities (`popups.ts:1042`)! If the player owns >2 stations/outposts, facilities #3+ cannot be staffed from this UI! |
| **`ship` (Ship Engineering & Power)** | 3 tabs: `Power Network & Schedule` (Repair Core if damaged, 5 Priority profiles, closed-by-default accordion for Module Allocation + `▲`/`▼` reorder, closed-by-default accordion for 8 Ship & Power Modular Upgrades `Start Now` / `+1h Sched`), `Systems & Bay Ranks` (Interactive SVG hull with 8 clickable bay hotspots `select-bay`, closed-by-default accordion of 8 bay instant upgrades `upgrade-ship-bay` + `▶` drawer), `Hull & Void Perks` (`Repair Hull`, `Evolve Tier 2/3`, 4 Void Perks). | **Two competing upgrade systems:** `Systems & Bay Ranks` upgrades Cargo/Scanner/Warp Capacitor/Drive/Mining/Hardpoint/Quarters/Officers **instantly with Credits/Data only**, whereas `Power Network & Schedule` upgrades overlapping Cargo/Scanner/Warp Range + Reactor/Distributor/Reserve using **physical Ferronium/Sparklight/Stardust Ore + Starward sim time**. Also, `ship_reactor_repair` button (`panels.ts:429`) passes `curStation` without checking eligibility (`!Ferronium` or `<45 CR` fails via toast on click). |
| **`fleet` (Fleet Command Hangar)** | `Deploy Ship`, Vessel cards (`Trade`/`Bounty`/`Explore` order tabs, `Repair Escort Hull`, `▶` Telemetry Drawer → `Switch to Autopilot` / `Command: <Crew>`). | Fleet cards display Hull & cycles, **no vessel cargo inspection** here (must go to Cargo popup). Orders execute anywhere in sector cleanly via fake CR/Data generation. |
| **`factions` (Faction Reputation)** | 3 Factions (`league`, `guild`, `syndicate`) with rep bar (`-100..+100`) and `▶` Diplomatic Briefing Drawer. | Read-only display. Copy claims Guild standing boosts Refinery Data (`economy.ts:38`, true at `+0.2%` per rep) and Exploration telemetry (`engine.ts:242-324` does **not** use Guild rep!). Syndicate claims monopoly/bounty perks, though rep itself only modifies buy/sell tariff percentages symmetrically for any faction (`getFactionDiscountMult`). |
| **`jump` (Sector Navigator)** | Unlocked Sectors (`Travel Here` via `visit-sector`), Blurred future sector cards, Jump to `Sector N+1` (`execute-jump`). | Instantaneous jump (`visit-sector` and `execute-jump`); ignores `shipTravel` and `warpDrive` power/range constraints enforced on Sector Neighbor beacons (`warp-neighbor`). |
| **`calendar` (Calendar & Queue)** | Sim clock & stats, Speed buttons (`Pause ||`–`8×`), Offline Start Behavior (`Execute Auto`/`Wait for Return`), 28-Cycle Grid, Active & Scheduled Queue (`Cancel & Refund`), `Schedule Facility Operations` (`Now`, `+1h`, `+1C`), Recent Completed/Cancelled. | `Schedule Facility Operations` evaluates all non-outpost recipes (`ship` + `station`) using `curStation` (so `research_telemetry_pack` is accessible here even though hidden on the Station drawer). Does **not** disable `+1h`/`+1C` or `Now` cleanly if `!curStation` (wait: every procedural system has `poi-base-0`, EXCEPT `panels.ts:762` passes `atCurrentSystem = true` even if `state.shipTravel` is active!). |
| **`events` & `criticalAlerts`** | Severity (`all`/`critical`/`important`/`routine`) + Category (`all`/`ship`/`power`/`exploration`/`construction`/`economy`/`research`) filter pills, `Ack` / `Acknowledge All & Resume Sim`, `Inspect Power`. | Note: `crew` category exists in `types.ts:111` (`EventCategory`), **but `'crew'` filter pill is omitted from `categories` in `panels.ts:849`!** And `cycle` filter exists in `EventFilterState` (`panels.ts:66`) with no UI control. |
| **`offlineSummary`**, **`codex`**, **`result`**, **`confirm`** | Offline debrief + 5 notification category toggles; Codex (`Discoveries`, `Flight Log`, `Settings & Saves` with music track/volume, SFX toggle, VFX toggle, 3 save slots `Save`/`Load`/`Start Here`/`Wipe`, `Reset Game`); generic Result & Confirm dialogs. | Functional; `Offline Notification Filters` exist inside `offlineSummary` modal only—if player hasn't triggered a >=15s offline return yet, those toggles are unreachable! |

### 2.6 Dead / Unreachable UI Code & Missing Handlers

- **Dead handler branches still in `StarwardShell.handleClick` (`src/ui/shell.ts`):**
  - `sim-reactor-hit` (`shell.ts:1110`) → no UI button emits it.
  - `trigger-sample-events` (`shell.ts:1122`) → no UI button emits it.
  - `warp-pulse` (`shell.ts:1498`) → `activateWarpPulse` in `engine.ts:890` has no UI button (HUD button was removed).
  - `open-popup` `data-popup="prototypeNote"` (`shell.ts:1210`, `panels.ts:979`) → NavMenu link was removed; modal cannot be opened by player.
- **Engine actions with ZERO UI entry:**
  - `outpost_process_ore` recipe (`activities.ts:188`) → `"Smelt Stardust Ore into Ferronium"` has no button anywhere in `panels.ts` or `popups.ts`.
  - `jettisonCargoItem` (`engine.ts:196`, `shell.ts:1455`) → `data-action="jettison-cargo"` has no button anywhere in `src/ui/`.

---

## 3. Action-to-Engine Mapping

All 16 domains traced end-to-end across `src/ui/` → `src/ui/shell.ts` → `src/scripts/*.ts`.

| Domain | Player Action & UI Trigger | UI Handler (`shell.ts`) | Engine Function & Module | Key State Mutation | Resulting UI Feedback | Audit Flag / Gap |
|---|---|---|---|---|---|---|
| **1. Sector Navigation & Warp Travel** | Click/long-press revealed node → Drawer/Popup `Fly to <System>` (`warp-system`) or Neighbor `Jump to Sector N` (`warp-neighbor`) or Navigator `Travel Here`/`Jump` (`visit-sector`, `execute-jump`). | `warp-system` (`1017`), `warp-neighbor` (`1029`), `visit-sector` (`1573`), `execute-jump` (`1566`) | `warpToSystem` (`engine.ts:2348`), `warpToNeighborSector` (`2426`), `visitUnlockedSector` (`2316`), `executeSectorJump` (`2236`), arrival in `advanceSimulation` → `completeFlagshipArrival` (`503`) | `warpToSystem`: deducts `warpCharge` & `reserve.current`, sets `state.shipTravel` (`elapsedMs: 0`, `durationMs: 1400..6200`), clears `currentPoiId`. On completion: `currentNodeId = target.id`, `shipTravel = null`, `ensureNodeSystem`. Sector jumps switch `sector` immediately & set `shipTravel = null`. | Toast, warp streak/particle FX, live rAF flight interpolation on Sector Map (`shell.ts:365-434`). | **Gap:** `warpToSystem` uses `&&` instead of `\|\|` on charge/reserve check (`engine.ts:2384`), allowing zero-warpCharge or zero-reserve jumps; `durationMs` at `4×` (`1000ms` tick interval) finishes most hops in 1–2s. Neighbor/Sector jumps teleport instantly (`shipTravel = null`) without warp charge or range checks in `visit-sector`/`execute-jump`. |
| **2. Local Movement & Planetary Interaction** | Map edge `Enter <System>` (`enter-system`), click Planet/Moon → Drawer `Explore & Collect Samples` / `Re-Survey Surface` (`explore-celestial`). | `enter-system` (`1280`), `exit-system` (`1297`), `explore-celestial` (`1039`) | Shell sets `activeSystemNodeId`; `exploreCelestialBody` (`engine.ts:2481`) | `exploreCelestialBody`: checks `!shipTravel && currentNodeId === nodeId`, sets `poi.explored = true`, `poi.installationsRevealed = true`, `state.currentPoiId = poi.id`, `state.data += ...`, adds sample good (`stardust_ore` / `water` / `ferronium`) to Ship or Outpost. | Toast, float pop `+N Data`, SVG ship icon snaps next to POI (`starMap.ts:294-296`). | **Gap:** **No local travel/orbit/landing state** — ship snaps instantly to POI on survey; **infinite zero-cost, zero-cooldown Re-Survey exploit** prints Data & Ferronium/Water/Ore forever. |
| **3. Station Approach & Docking** | Click Station → Drawer/Popup `Dock & Recharge` / `Dock Now` (`dock-station`). | `dock-station` (`1369`) | `dockAtStation` (`engine.ts:1342`) | Sets `poi.station.lastDockAt = now`, adds `24..62` `warpCharge`, heals `25 + lv*12` `hullHp`. | Toast, burst FX, float pop, cooldown timer on button. | **DEFECT (Verified):** Engine `dockAtStation` has **ZERO proximity (`currentNodeId === nodeId`) or `!shipTravel` check**. Does **not** set `state.currentPoiId` or approach/docked ship state. |
| **4. Planetary Surveys & Probes** | Node/POI Popup `Launch Probe` (`launch-probe`, `launch-sys-probe`) or `Dispatch <Crew>` (`dispatch-crew`, `launch-sys-crew`). | `launch-probe` (`1509`), `dispatch-crew` (`1502`), `launch-sys-probe` (`1515`), `launch-sys-crew` (`1522`) | `launchProbeMission` (`1943`), `dispatchCrewMission` (`1910`), `launchSystemPoiMission` (`1975`); resolved in `advanceSimulation` → `completeSectorMission`/`completeSystemMission` | Pushes `ActiveMission` with `Date.now()` `endTime`; on completion removes mission, marks node `charted`, grants Data/DM/cargo/XP, reveals adjacent nodes. | Moving probe/crew SVG sprite (`starMap.ts:272, 499`), HUD flight chip, completion toast. | **Gap:** `launchSystemPoiMission` has **no proximity or transit check**; timers use `Date.now()`, unaffected by `0×` pause or `2×`–`8×` sim speed; `encounter` probe forces popup open automatically (`engine.ts:362`). |
| **5. Scanning & Discoveries** | Edge button `Radar Scan` (`radar-scan`), Passive scan (automatic when `scanner` module powered). | `radar-scan` (`1491`) | `runRadarScan` (`engine.ts:783`), `stepPassiveScanning` (`463`), anomaly `resolveAnomalyChoice` (`2071`) | `runRadarScan`: sets `lastScanTime = now`, reveals 1+ nearest hidden nodes (and sector markers if none left), grants `+bonusData`. `stepPassiveScanning`: accumulates `passiveScanProgress` on sim speed to reveal nearest hidden node. | Expanding SVG radar ring (`radarWave`), discovery feed/codex entry, toast. | **Gap:** `runRadarScan` cooldown is `Date.now()` (ignores sim speed/pause) and grants free Data even on cooldown expiry with zero cost; `resolveAnomalyChoice` checks `node.charted` only (**no ship proximity or transit check**). |
| **6. Mining & Resource Collection** | Asteroid `Launch Rolling Mining Run` (`start-mining-cards`), HUD `Patrol Cards` (`start-sweep-cards`), Encounter `Open Encounter Deck` (`start-encounter-cards`), Deposit `Collect Now` (`quick-collect-poi`). Card actions: `reroll-card`, `captain-override`, `draw-card`, `resolve-card-tactic`. | `start-mining-cards` (`1408`), `start-encounter-cards` (`1417`), `start-sweep-cards` (`1426`), `reroll-card` (`1433`), `captain-override` (`1439`), `draw-card` (`1445`), `resolve-card-tactic` (`1449`), `quick-collect-poi` (`1530`) | `startCardRun` (`921`), `rerollCardSlot` (`937`), `captainDowngradeCard` (`960`), `drawRollingCard` (`1104`), `resolveCardTactic` (`990`), `quickCollectSmallPoi` (`2040`) | Sets/mutates `state.activeCardRun`; adds minerals/Data/DM to Ship Cargo & balances; damages Ship Hull/Crew on hazard/hostile failure; `quickCollectSmallPoi` consumes deposit & grants Data/Ore/DM. | Card modal phases (`rigging` → `drawn` → `resolved`), `Mine Again` button, toast/feed. | **DEFECT (Verified):** **Zero proximity or transit checks** on `startCardRun` and `quickCollectSmallPoi`. Asteroid card mining has **no cooldown or cost** (unlike probe mining) and is infinitely farmable via `Mine Again`. |
| **7. Cargo Transfers** | Cargo popup `transfer-good`, `transfer-all`, `select-cargo-target`. Station Vault `Store`/`Load` (`deposit-warehouse`, `withdraw-warehouse`). | `transfer-good` (`1046`), `transfer-all` (`1055`), `deposit-warehouse` (`1344`), `withdraw-warehouse` (`1353`) | `transferCargoBetweenLocationsAction` (`2542`) → `transferGoodsBetweenLocations` (`logistics.ts:241`), `depositWarehouseGood` (`1245`), `withdrawWarehouseGood` (`1269`) | Moves integer units from `src.held` to `dst.held` (0s instant) respecting `avail = held - reserved` and destination capacity. | Re-renders Cargo/Vault counts & capacity bars, toast. | **Gap:** Station/Outpost reachability checks `state.currentNodeId === node.id` (`logistics.ts:116, 137`) **without checking `!state.shipTravel`**; Fleet checks `fromNodeId/toNodeId/!active`. Direct vault buttons require `station.claimed` (whereas Cargo Transfers popup lets you store in unclaimed stations too? Wait: `logistics.ts:185` lists `if (poi.station)` regardless of `claimed`!). |
| **8. Trading & Refining** | Hub Market `Buy N`/`Sell N`/`All` (`buy-good`, `sell-good`), Station `Refine 1` (`refine-mineral`). | `buy-good` (`1326`), `sell-good` (`1335`), `refine-mineral` (`1390`) | `buyHubGood` (`1143`), `sellHubGood` (`1195`), `refineMineralAtStation` (`1452`) | `buy/sell`: updates `state.credits`, `state.cargo`, `market.stock`, `reputation`. `refineMineralAtStation`: consumes 1 mineral from `state.cargo`, directly adds CR + Data + DM. | Toast, float pop, updated prices/stock. | **CRITICAL GAPS:** (1) **Zero proximity/transit checks** on trade & refining. (2) `refineMineralAtStation` **reads/writes `state.cargo` directly**, ignoring `shipReservedCargo`, and converts physical ore into thin-air CR instead of refined goods (`ferronium` etc.). |
| **9. Research** | Calendar / Activity Queue `Compile Sector Telemetry Dossier` (`start-activity` `research_telemetry_pack`) + indirect passive/survey/probe Data. | `start-activity` (`1070`), `cancel-activity` (`1079`) | `startFacilityActivityAction` (`2575`) → `startOrScheduleActivity` (`activities.ts:344`), completed by `advanceActivities` (`565`) | Reserves `1x stardust_ore` in Station Storage immediately (`reservedCargo`), charges `50 CR` at start, runs `3h` sim time in `research_lab`, grants `+24 Data` on finish. | Activity progress bar in Calendar; completion toast & event. | **Gap:** Hidden from Station Context Drawer (`.slice(0, 4)` cuts it off); requires Station Storage (not Ship Cargo) for `stardust_ore`, confusing players; dwarfed by free infinite planet Re-Surveys (`+2 Data`/click). |
| **10. Ship Engineering & Power Distribution** | Ship Power tab (`set-power-profile`, `move-power-prio`, `start-activity` for Reactor/Distributor/Reserve/Modules), Critical Alert ack (`ack-critical`), Calendar `set-speed`/`set-offline-behavior`. | `set-power-profile` (`1097`), `move-power-prio` (`1103`), `ack-critical` (`1116`), `set-speed` (`1085`), `set-offline-behavior` (`1091`), `start-activity` (`1070`) | `setPowerProfileAction`, `reorderCustomPowerAction`, `acknowledgeCriticalEventAction`, `setSimSpeedAction`, `setOfflineBehaviorAction`, `startFacilityActivityAction` | Updates `powerNetwork` profile/priority; `tickPowerNetwork` computes shedding & reserve drain; `lifeSupport` unpowered emits `critical` event setting `pausedByCriticalEvent = true`. Reactor upgrades set `offlineReason = 'upgrading'`. | Status banner, module `POWERED`/`SHED` chips, Critical Alert modal pause interrupt. | **Well-implemented simulation core**, except: (1) `weapons`, `shields`, and `cargo` shed states have **minimal or zero gameplay impact** (`cargo` being unpowered doesn't block mining/transfers/trading; `shields` doesn't alter card mitigation!). Only `lifeSupport`, `scanner`, `warpDrive`, and `engines` (wait: does `engines` unpowered affect speed or anything? Let's note: `isModulePowered(state, 'engines')` is **never checked anywhere in `engine.ts`!**). |
| **11. Crew Management** | Crew popup `Use <Good>` (`supply-crew`), `Post: <Facility>` (`assign-crew-facility`), `Return to Ship` (`assign-crew-ship`), `Hire` (`recruit-crew`), `Refresh` (`refresh-crew`), `Dismiss` (`dismiss-crew`). | `supply-crew` (`1462`), `assign-crew-facility` (`1474`), `assign-crew-ship` (`1468`), `recruit-crew` (`1550`), `refresh-crew` (`1556`), `dismiss-crew` (`1560`) | `supplyCrewGood` (`1700`), `assignCrewToFacility` (`1738`), `recruitCrewMember` (`2163`), `refreshCrewPool` (`2202`), `dismissCrewMember` (`2217`) | Consumes cargo for morale/HP/XP; reassigns crew across sectors cleanly (`detachCrewFromActivePosts`); hires/dismisses crew; deducts CR payroll every 45s. | Updated crew cards, dossier drawer, toast. | **Gaps:** (1) `supplyCrewGood` ignores `shipReservedCargo`. (2) Facility assignment UI slices to `.slice(0, 2)` facilities (`popups.ts:1042`), making 3rd+ facility unreachable. (3) `assignCrewToFacility` toast says `(+55% yield)`, which is **false/misleading** (`getSystemStationBonus` adds `+0.25` when stationed (`state.ts:140`), and Outpost passive Data adds `1.4×` = `+40%` (`state.ts:190`), matching `popups.ts:518`, NOT `+55%`!). |
| **12. Ship Upgrades & Repairs** | Path A: Ship `Systems & Bay Ranks` (`upgrade-ship-bay`) & `Hull & Void Perks` (`repair-hull`, `upgrade-hull-tier`, `upgrade-void`). Path B: `Power Network` timed upgrades (`start-activity`). | `upgrade-ship-bay` (`1232`), `upgrade-hull-tier` (`1238`), `repair-hull` (`1242`), `upgrade-void` (`1544`), `start-activity` (`1070`) | `upgradeShipBay` (`1816`), `upgradeShipHullTier` (`1861`), `repairShipHull` (`1887`), `upgradeVoidPerk` (`2139`), `startFacilityActivityAction` (`2575`) | Path A mutates `ship.*Level`, `hullTier`, `hullHp`, `voidPerks` **instantly**. Path B reserves Flagship Cargo + queues `TimedActivity`. | Instant stat bump/SFX vs progress bar in Calendar. | **HIGH Design Contradiction:** Path A bypasses Path B's material chains, station capability requirements, and sim-time completely for Cargo, Scanner, and Warp Capacitor. Plus hull self-heals passively (`engHeal` at `engine.ts:552`) even while paused! |
| **13. Stations & Outposts** | Planet: `Settle Outpost` (`settle-outpost`), `Build Outpost Cargo Module` (`start-activity` `outpost_cargo_module`). Station: `Claim` (`claim-station`), `Expand Station Modules` (`upgrade-station`). | `settle-outpost` (`1362`), `claim-station` (`1376`), `upgrade-station` (`1383`), `start-activity` (`1070`) | `settlePlanetOutpost` (`1293`), `claimSystemStation` (`1373`), `upgradeSystemStation` (`1403`), `startFacilityActivityAction` (`2575`) | Sets `outpostSettled = true`, `station.claimed = true`, increments `station.level` (adds `advanced_engineering` + `research_lab` at Mk.2), increases `storageCapacity`, generates passive Data (`Research` stations + Outposts). | Emblem/SVG upgrades (`wings`/`rings`/`crown`), toast, unlocked vault/outpost storage. | **Gaps:** Remote claim/upgrade/settle allowed (except UI disables `settle-outpost` remotely in drawer, enabled in popup? Wait: `popups.ts:508` does NOT check `isHere`!). Outpost `outpost_process_ore` missing from UI. Station/Outpost generate passive Data on unpaused real clock. |
| **14. Fleet Operations** | Fleet popup `Deploy Ship` (`deploy-fleet`), `Trade`/`Bounty`/`Explore` (`set-fleet-order`), `Assign Commander` (`assign-fleet-commander`), `Repair Escort` (`repair-fleet`). | `deploy-fleet` (`1246`), `set-fleet-order` (`1250`), `assign-fleet-commander` (`1257`), `repair-fleet` (`1264`) | `deployFleetVessel` (`1525`), `setFleetOrder` (`1579`), `assignFleetCommander` (`1639`), `repairFleetVessel` (`1682`), `resolveFleetCycle` (`374`) | Spawns `FleetVessel`; every 26s wall-clock (`Date.now()`), hops between revealed nodes, printing synthetic CR (all 3 orders!) + Data (`explore`) + Flagship Cargo (`bounty`) + Rep. | Animated `.fleet-craft` sprites on Sector Map, vessel telemetry drawer, toast. | **CRITICAL DEFECT (Verified):** Fleet Trade, Bounty, and Explore print **ungrounded CR from thin air**, never use `vessel.cargo`, never touch markets, and Bounty teleports salvaged cargo across star systems straight into the Flagship hold. |
| **15. Missions, Contracts & Factions** | Station `Contracts` tab (`accept-contract`, `refresh-contracts`), Factions popup (view only). | `accept-contract` (`1398`), `refresh-contracts` (`1404`) | `acceptFactionContract` (`1491`), `refreshFactionContracts` (`1515`), completed in `advanceSimulation` (`660-696`) | Deducts `creditCost` + `goodQty` from `state.cargo`, sets `status = 'active'` for `durationSec` real seconds; on `now >= endTime` grants CR + Data + DM + Rep. | Progress bar in Contracts tab, completion toast + float pop. | **Gaps:** (1) `acceptFactionContract` ignores `shipReservedCargo`. (2) `refreshFactionContracts` is free & instant anywhere. (3) Available/active contracts are global (`state.contracts`), unrelated to whichever station you inspect. (4) Only available on a Station tab, no direct HUD/menu access. |
| **16. Save & Reset Functionality** | Codex Settings tab: `Save` (`save-now`), `Load`/`Start Here` (`switch-slot`), `Wipe` (`ask-reset-slot` → `confirm-reset-slot`), `Reset Game` (`ask-reset-game` → `confirm-reset-game`). Auto-save every 5s + `pagehide` (`main.ts:120-126`). | `save-now` (`1632`), `switch-slot` (`1636`), `ask/confirm-reset-slot` (`1644, 1661`), `ask/confirm-reset-game` (`1667, 1683`) | `saveSlot`, `loadSlot`, `deleteSlot`, `setActiveSlotId` (`storage.ts`), `createFreshState` (`state.ts:329`) | Serializes via `dehydrateState` (`SCHEMA_VERSION = 3`) to IndexedDB (`saves` & `meta` stores; memory fallback if IDB unsupported). Reset deletes slot & calls `createFreshState` preserving audio/VFX prefs. | Confirm modal, toast, slot status banner (`Persistent` / `Volatile` / `Incompatible` / `Corrupt`). | **Strong implementation**, well-tested in `tests/storage.test.ts` (`48/48` suite). Only minor edge case: UI `reset-game` preserves prefs, whereas `wipe` switches or recreates slot cleanly. Live IndexedDB quota/browser behavior **UNVERIFIED**. |

---

## 4. Gameplay System Maturity Assessment

| System | Maturity | What Exists & What Player Can Do | What Is Missing / Broken | Dependencies | Source Files & Key Functions |
|---|---|---|---|---|---|
| **Map Viewport & Gestures** | **PARTIAL** (Live UX **UNVERIFIED**) | Pan, wheel/pinch/button zoom, SVG sector & orbital rendering, 460ms touch long-press selection (`empty`, `node`, `neighbor`, `poi`). | Live device verification on Android Chrome (DPI/inset clipping); contextual click vs long-press discoverability; clicking sector mission chip while in System View doesn't switch view. | UI Shell, procedural coords | `src/ui/mapViewport.ts`, `src/ui/starMap.ts`, `src/ui/shell.ts` |
| **Sector Navigation & Continuous Transit** | **PARTIAL** | Range-limited LY warp (`warpToSystem`), mid-flight rerouting, `ShipTravelState` persisted in saves, rAF sprite interpolation, neighbor sector beacons. | Neighbor/unlocked sector jumps (`warpToNeighborSector`, `visitUnlockedSector`, `executeSectorJump`) still teleport instantly (`shipTravel = null`); warp speed capped at 4× and `durationMs` (1.4–6.2s) feels near-instant at 4×/8× (`~0.35s–1.5s`); `warpToSystem` uses `&&` allowing free warp if either charge or reserve is >= cost. | `powerNetwork` (`warpDrive`, `reserve`), `warpCharge`, `ship.driveLevel`, `ship.capacitorLevel` | `src/scripts/engine.ts` (`warpToSystem`, `completeFlagshipArrival`), `src/scripts/state.ts` (`getFlagshipSectorPosition`, `getWarpDriveSpecs`) |
| **Local System Movement & Docking** | **BROKEN** | Instant toggle into System Orbital Map (`enter-system`); ship sprite parks near star or last surveyed planet/moon; `dockAtStation` heals & charges warp on cooldown. | **No local ship movement, approach, orbit, docking, undocking, or landing state.** `dockAtStation` works from other star systems without proximity checks and does not move `currentPoiId` to the station. | Sector arrival (`entered`), Station POI | `src/scripts/engine.ts` (`dockAtStation`, `exploreCelestialBody`), `src/ui/starMap.ts:293-302` |
| **Exploration, Scanning & Anomalies** | **PARTIAL** | Fog of war, active `Radar Scan` (`runRadarScan`), powered `Passive Scanning`, Sector Crew/Probe dispatches, 16-option Anomaly templates, Celestial `exploreCelestialBody`. | Re-survey is infinitely repeatable for free Data + materials; anomalies resolve remotely without ship presence; Radar Scan prints free Data even when scanning empty space; discoveries log to Codex (`discoveries[]`) without unlocking new systems/recipes/opportunities. | `powerNetwork.scanner`, `ship.scannerLevel`, `crew` roles, `calendar` | `src/scripts/engine.ts` (`runRadarScan`, `stepPassiveScanning`, `exploreCelestialBody`, `resolveAnomalyChoice`), `src/scripts/procedural.ts` |
| **Rolling Exploration Cards** | **PARTIAL** | 5-card deck for `'mining'`, `'sweep'`, `'encounter'`; Replace controls, Captain Command Override, Safe/Bold tactics with min 12% floor risk, Hull/Crew damage & XP. | Can be launched remotely from anywhere in any entered system; asteroid/sweep runs have **zero cost and zero cooldown** (`Mine Again` endless loop); unpowered `weapons`/`shields` do not affect card mitigation. | `ship.hardpointLevel`, `ship.miningLevel`, `crew` skills/traits, `cargo` | `src/scripts/cards.ts`, `src/scripts/engine.ts` (`startCardRun`, `drawRollingCard`, `resolveCardTactic`) |
| **Mining, Refining & Resource Processing** | **BROKEN** | Asteroid card/probe mining, deposits, `refineMineralAtStation` (`1 mineral → CR + Data + DM`), `outpost_process_ore` recipe (`2 Stardust Ore → 1 Ferronium`). | **Refining destroys ore to synthesize CR** rather than producing metals/materials; `outpost_process_ore` has **no UI button**; mining/refining enforce **no ship location**; refining ignores `shipReservedCargo`. | `goods.ts`, `activities.ts`, Station specialty/rank | `src/scripts/engine.ts` (`refineMineralAtStation`, `quickCollectSmallPoi`), `src/scripts/activities.ts:188, 518` |
| **Dynamic Economy & Trading** | **PARTIAL** | 10 goods across 5 Hub archetypes & 4 Station specialties; 20s production/consumption ticks; per-unit scarcity price curve (`quoteTrade`) + anti-flip 90% ceiling + 5%/2% fees; market hoarding monopoly surge (`10+` & `>=45%` supply). | **Zero proximity/docking enforcement** on `buyHubGood` / `sellHubGood`; markets tick on real wall clock even when paused (`speed === 0`), not sim clock, and freeze offline. `getSectorAvailableSupply` skips unrevealed nodes while `getTotalHoardedQty` ignores Outpost/Fleet holds (`economy.ts:117-140`). | `reputation`, `cargo`, `station.warehouse`, `shipSkillPools` | `src/scripts/economy.ts`, `src/scripts/engine.ts` (`buyHubGood`, `sellHubGood`) |
| **Cargo & Location-Bound Logistics** | **FUNCTIONAL** (Minor gaps) | Independent inventories for Flagship, Stations, Outposts, Fleet Vessels; capacity weights; `reserved` locking for scheduled activities; 0s Ship↔Facility transfers (`logistics.ts`). | `reachableForTransfer` misses `!state.shipTravel` check (can transfer mid-warp from departure node!); `refineMineralAtStation`, `acceptFactionContract`, `supplyCrewGood`, and `executeSectorJump` mutate `state.cargo` without checking `shipReservedCargo`; `jettisonCargoItem` has no UI button. | `activities.ts` (reservations), `goods.ts`, `ship.cargoLevel` | `src/scripts/logistics.ts`, `src/scripts/engine.ts:172-209, 2542-2573` |
| **Ship Engineering, Power & Timed Activities** | **FUNCTIONAL Core / PARTIAL Integration** | Reactor (Output/Efficiency/Reliability/Damage), Distributor limit, Reserve MWs buffering, 4 preset + Custom reorderable shedding, Life Support critical-pause lock, Calendar + 11 timed/scheduled recipes with reservation & 24h offline catch-up. | Power shedding only enforces `lifeSupport`, `scanner`, and `warpDrive` (`engines`, `weapons`, `shields`, `cargo` powered flags are never read by engine actions!). Ship Bay instant upgrades (`upgradeShipBay`) undercut timed material upgrades (`activities.ts`). Station Context Drawer hides 5 of 9 recipes via `.slice(0, 4)` and Outpost drawer hides `outpost_process_ore`. | `calendar`, `logistics`, `events`, `cargo` | `src/scripts/power.ts`, `src/scripts/activities.ts`, `src/scripts/calendar.ts` |
| **Crew Roster, Traits & Payroll** | **PARTIAL** | 1 permanent Captain + Officers/Crew caps, 5 roles, 8 traits, morale trait multipliers (`0.5×`–`1.15×`), consumables, 45s payroll cycle, cross-sector detachment cleanup on assign/dismiss. | Payroll runs on `Date.now()` (misses offline catch-up, caps at 4 cycles, hits during `0×` pause); UI only shows first 2 facilities for posting (`popups.ts:1042`); toast claims `+55% yield` (`engine.ts:1785, 1807`) while `state.ts` grants `+0.25` station bonus / `+40%` outpost Data; `supplyCrewGood` ignores `shipReservedCargo`. | `credits`, `cargo`, `stations`, `outposts`, `fleet`, `cards` | `src/scripts/traits.ts`, `src/scripts/engine.ts:1600-1811, 2163-2234` |
| **Stations, Outposts & Progression** | **PARTIAL** | Claim stations, upgrade Mk.1–4 (expanding storage & unlocking `advanced_engineering` / `research_lab`), settle habitable planet outposts, build outpost cargo modules. | Remote claim/upgrade/outpost-settle unguarded in engine; Outpost level increments with Cargo Modules (`activities.ts:515`) with no effect on Data output or capabilities; Moon descriptions promise "establish a lunar outpost cache" (`procedural.ts:520`) which does not exist. | `credits`, `data`, `cargo` (`ferronium`, `rations`, `water`), `activities` | `src/scripts/engine.ts:1293-1450`, `src/scripts/activities.ts` |
| **Autonomous Fleet Operations** | **BROKEN** (Economy/Logistics) | Midgame unlock gate (`maxFleetSlots`), 3 escort classes, commander assignment, order selection (`trade`/`bounty`/`explore`), animated sector flight lines. | **Does not perform actual trade, cargo hauling, or market simulation.** Generates ungrounded CR/Data every 26s `Date.now()` cycle regardless of pause/speed; Bounty drops salvage across the sector straight into Flagship Cargo; `vessel.cargo` is unused by fleet orders. | `crew`, `credits`, `data`, `ferronium`, `sector.nodes` | `src/scripts/engine.ts` (`deployFleetVessel`, `resolveFleetCycle`, `setFleetOrder`, `repairFleetVessel`) |
| **Factions & Contracts** | **PARTIAL** | 3 Factions (`-100..+100` rep), hub tariff scaling (`getFactionDiscountMult`), Guild refinery Data bonus, 4 contract types (`data_buy`, `dm_buy`, `deliver_good`, `bounty_hunt`). | Contracts are global (`state.contracts`) rather than station/faction-bound; board refresh is free/unlimited; contract acceptance ignores `shipReservedCargo` and works remotely from anywhere; `durationSec` uses `Date.now()` real time. | `credits`, `cargo`, `reputation`, `data`, `darkMatter` | `src/scripts/economy.ts`, `src/scripts/procedural.ts:750-852`, `src/scripts/engine.ts:660-696, 1491-1520` |
| **Events, Calendar & Save/Load** | **FUNCTIONAL** | 3-tier severity (`critical`/`important`/`routine`), category filtering, 24h capped 1× offline return summary & notification prefs, IndexedDB 3-slot storage (`SCHEMA_VERSION = 3`) with write serialization & corrupt/incompatible protection. | Event filters omit `crew` category chip & `cycle` UI; offline summary notification prefs only accessible inside the offline debrief popup; `applyOfflineProgress` advances sim even if player left game paused (`speed === 0`). | All simulation modules | `src/scripts/events.ts`, `src/scripts/calendar.ts`, `src/scripts/storage.ts`, `src/scripts/state.ts` |

---

## 5. Simulation & World Investigation

Audit against every question in Section 4 of the brief and Section 6 of `Docs/Starward_Experience_Recovery_Plan.md`:

### 5.1 Do planets and moons actually move along simulated orbits?
- **NO (Verified).** In `src/scripts/procedural.ts:465-535`, every planet (`planet-0..3`) and moon (`planet-X-moon-Y`) computes a single static Cartesian coordinate `(x, y)` at system generation time using `orbitCoords(orbitRadius, angleDeg)` (`450 + cos*r*1.42`, `260 + sin*r*0.84`) for planets, and `mx = round(x + cos(moonAng) * moonDist)` for moons.
- Neither `advanceSimulation` nor `applyOfflineProgress` ever updates `poi.angleDeg`, `poi.x`, or `poi.y`. Concentric `.orbit-ellipse` SVG ellipses (`starMap.ts:178-183`) are purely static decorative lines.

### 5.2 Do asteroid fields move, rotate visually, or remain stationary?
- **Stationary (Verified).** `poi-ast-0` is created once at `astOrbit = 160`, `astAngle = (baseAngle + 150) % 360` (`procedural.ts:590-612`).
- `asteroidBeltArcSvg(poi)` (`starMap.ts:65-108`) seeds `mulberry32(poi.angleDeg * 97 + poi.orbitRadius * 13)` to draw 18 static `<polygon>` shards along a static `<path>` arc plus a central marker circle. **It does not rotate, translate, or animate in CSS or JS.**
- *Why players may have perceived changing positions:*
  1. Entering different star systems generates a different `baseAngle` (`randRange(40, 320)`), placing that system's belt at a different quadrant (`(baseAngle + 150) % 360`).
  2. Calling `runRadarScan` inside System View (`engine.ts:810-814`) spawns up to 4 random POIs (`deposit` or `encounter`) with random `orbitRadius` (`92..224`) and `angleDeg` (`12..348`), altering the visible mix of orbital targets around the belt.
  3. Only **binary/ternary central stars** (`renderCentralConfigSvg`, `starMap.ts:126, 140`) and busy/anomaly dashed rings (`.node-busy-ring`, `.node-anom-ring`, `styles.css:933-947`) use CSS keyframe rotation (`@keyframes orbitSpin`, `28s` / `8s` linear infinite) or pulse (`activePulse`).

### 5.3 Are positions calculated from orbital parameters?
- **At generation time only (static snapshot):** `orbitRadius` and `angleDeg` exist on `SystemPoi` (`types.ts:156-157`) and `StarBody` (`types.ts:64-65`), and are mapped once via `orbitCoords` into `(x, y)` during `generateStarSystem`. After generation, all rendering (`starMap.ts`) and distance checks read cached `(x, y)` directly.

### 5.4 Does time acceleration affect world movement?
- **Split across three disconnected clocks (Verified Defect):**

| Simulation Clock | Controls | Affected by `speed` (`1×..8×`)? | Affected by `0×` Pause / Critical Lock? | Affected by Offline Catch-up (`applyOfflineProgress`)? |
|---|---|---|---|---|
| **Clock A — `calendar.simTimeMs`** (`engine.ts:564-601`) | Calendar clock, `tickPowerNetwork` (reserve/shedding), `advanceActivities` (facility recipes), `stepPassiveScanning`, `shipTravel.elapsedMs` | Yes (`1×`–`8×` for sim/activities/power/scan; **capped at `Math.min(4, speed)` for `shipTravel`**) | **Yes** — stops cleanly when `speed === 0` or `pausedByCriticalEvent === true` | **Partial:** Respects `pausedByCriticalEvent`, **ignores `speed === 0`** (runs 24h capped `1×` catch-up even if player paused!) |
| **Clock B — Wall-clock `elapsedSec`** (`engine.ts:545-561`) | `passiveDataPerMin`, passive Hull auto-repair (`engHeal`), `warpCharge` regen, `tickSectorMarkets` (stock production/consumption) | **NO** — always `1×` real time | **NO — runs continuously while paused (`0×` or Critical Alert!)** | **Partial:** Grants `passiveDataPerMin` & sets `warpCharge = 100`; **skips `tickSectorMarkets` & `engHeal`** |
| **Clock C — Epoch `Date.now()`** (`engine.ts:614-696`) | Crew `Payroll` (capped `min(4, cycles)`), `FleetVessel` cycles, `ActiveMission` (crew/probe), `FactionContract` timers, `RadarScan` / `Dock` / `PersistentPOI` cooldowns | **NO** — pure real-world clock | **NO — resolves/expires while paused!** | **NO** (fires immediately on first `advanceSimulation` tick after reload because `now >= endTime`, regardless of offline cap) |

### 5.5 Are moving objects persistent across saves?
- **Sector-level Flagship transit (`state.shipTravel`):** **YES** (`state.ts:660, 740`). Start/end coordinates, `elapsedMs`, `durationMs`, and `headingDeg` survive `dehydrateState` / `hydrateState`.
- **In-flight Probes, Crew Missions, Fleet Vessels, Contracts:** **YES** (`missions[]`, `fleet[]`, `contracts[]` persist `startTime`/`endTime` or `cycleStart`/`cycleEnd` epoch timestamps).
- **Random System POIs (Deposits/Encounters):** **YES** via `nodeDelta.extraRandomPois` (`state.ts:520-526`).
- **Flagship `visualShipPos` interpolation & CSS star rotation angle:** **NO** (ephemeral client rendering only; `visualShipPos` snaps/re-initializes from `getFlagshipSectorPosition` on mount).

### 5.6 Do moving objects affect gameplay or only presentation?
- **Only `state.shipTravel` affects gameplay** (blocks `exploreCelestialBody` and `enter-system` button until arrival, triggers `completeFlagshipArrival` on completion).
- Binary/ternary star CSS rotation (`.binary-pivot`), busy/anomaly ring animations, `.live-craft` probe trails, and `.fleet-craft` sprites are **100% presentation**—fleet sprites fly along visual straight lines between `fromNodeId` and `toNodeId`, while gameplay outcomes occur purely when `now >= cycleEnd` in `resolveFleetCycle`.

### 5.7 How are ships positioned relative to planets and stations?
- **Sector View (`getFlagshipSectorPosition`, `state.ts:156-178`):** When idle (`!shipTravel`), positioned at `curNode.x + 17`, `curNode.y - 14`. During `shipTravel`, linearly interpolated along `(fromX, fromY) → (toX, toY)` by `elapsedMs / durationMs`.
- **System Orbital View (`starMap.ts:293-302`):** Only drawn if `state.currentNodeId === node.id && !state.shipTravel`. If `state.currentPoiId` matches an active POI, drawn at `poi.x + poi.size + 14, poi.y - 12`; otherwise defaults to `(cx + 52, cy - 28)` near the central star.
- **Defect:** `exploreCelestialBody` is the *only* function that sets `state.currentPoiId` (`engine.ts:2501`). `dockAtStation`, trading, mining, and transfers **never update `state.currentPoiId`**, leaving the ship sprite visually floating elsewhere in the system (or in another system entirely when performed remotely!).

---

## 6. Economy & Resource Audit

### 6.1 Credits (`state.credits` / `state.lifetimeCredits`)

| Flow | Source / Sink | Condition & Formula | Grounded / Exploit Assessment |
|---|---|---|---|
| **Starter Balance** | Initial = `0` | `INITIAL_PRICES.starterCredits = 0` (`initialPrices.ts:9`). | Grounded. |
| **Sell Goods/Minerals at Market** | **Source** | `sellHubGood` (`engine.ts:1195`) via `quoteTrade(..., 'sell')` (`economy.ts:377`). Fee `5%` (`2%` at owned station). 90% anti-flip ceiling (`sellToBuyCeiling: 0.9`). | Grounded economically, **except zero location/docking enforcement** allows remote market arbitrage without flying cargo anywhere. |
| **Station Ore Refining** | **Source** | `refineMineralAtStation` (`engine.ts:1452`): consumes 1 mineral → prints `round(baseCredits * 1.28 * refBoost * rankBoost)` CR directly. | **Ungrounded + Bug:** Prints money directly instead of producing refined physical metals; ignores `shipReservedCargo`; no proximity check. |
| **Fleet `trade` / `bounty` / `explore` Orders** | **Source** | `resolveFleetCycle` (`engine.ts:392-445`): every 26s real time prints `(48+rng*34)*...` CR (`trade`), `(62+rng*44)*...` CR (`bounty`), and `(24+rng*18)*...` CR (`explore`). | **CRITICAL Exploit / Ungrounded:** Pure passive/thin-air credit printing masquerading as trade/recon/bounty. Spends 0 CR, buys/sells 0 units, touches 0 markets, uses 0 vessel cargo. |
| **Faction Contracts** | **Sink + Source** | `acceptFactionContract` (`1491`) deducts `creditCost` + `goodQty` up front; completion (`663`) pays `creditReward`. | Grounded (except `goodQty` bypasses `shipReservedCargo`, board is global, and `refresh` is free). |
| **Card Outcomes (`card.credits`)** | **Source (Legacy)** | `resolveCardTactic` (`engine.ts:1014, 1059`) still adds `card.credits`; `generateSingleCard` (`cards.ts:52-209`) currently sets `credits` to `undefined` (`0`), neutralizing this at runtime unless legacy cards exist in active session. | Dormant in fresh runs; should be audited if cards evolve. |
| **Sinks** | **Sinks** | Buy goods (`buyHubGood`), 45s Payroll (`totalPayrollCost`), Hire Crew (`recruitCrewMember`), Ship Bays (`upgradeShipBay`), Hull Tier (`upgradeShipHullTier`), Field Hull Repair (`repairShipHull`), Claim/Upgrade Station (`140`/`120+` CR), Settle Outpost (`135 CR`), Timed Facility Activities (`25–165 CR`), Deploy/Repair Fleet (`deployFleetVessel`, `repairFleetVessel`). | Present, **except** `dockAtStation` heals Hull for **0 CR** (`25 + lv*12` HP free every 8–20s!) and passive `engHeal` heals Hull continuously for **0 CR**, making `repairShipHull` & Hull damage largely trivial. |

### 6.2 Research Data (`state.data`)

- **Sources:**
  - **Passive generation (`passiveDataPerMin`, `state.ts:180-195`):** `+3.5/min` per settled Outpost (`×1.4` if Crew assigned) + `+4 * level/min` per claimed `Research` specialty Station — **ticks on unpaused wall clock even when sim is `0×` paused!**
  - **Exploit — Infinite Celestial Re-Survey (`exploreCelestialBody`, `engine.ts:2503`):** First survey grants `max(4, dataBonus)` + 1 sample; **every subsequent Re-Survey click grants `+2 Data` + 1 sample immediately at 0 cost and 0 cooldown**.
  - **Free Radar Sweep (`runRadarScan`, `engine.ts:802-803`):** Grants `+5 + (scannerLevel-1)*3 + scannerPower/50` Data every 9s cooldown even in an empty/fully-revealed sector!
  - **Probes, Crew Missions, Anomalies, Deposits, Cards, Fleet Explore, `research_telemetry_pack` (24 Data), Contracts, Station Refining.**
- **Sinks:**
  - Ship Bays (`4–14+` Data), Hull Tier (`25+` Data), Claim Station (`12` Data), Upgrade Station (`14+` Data), Deploy Fleet (`18+` Data), Refresh Crew (`10` Data), `ship_warp_range_up` (`8` Data), `ship_scanner_array_up` (`12` Data), `ship_reactor_efficiency` (`10` Data).
  - **Note:** Because Re-Survey prints infinite Data (+ samples) at 0s/0 cost, Data scarcity can be bypassed in seconds.

### 6.3 Dark Matter (`state.darkMatter` / `state.lifetimeDarkMatter`)

- **Sources:** First-time sector node charting (`dmDeposit`), first-time persistent POI or deposit (`dmBonus`), Anomaly outcomes, `refineMineralAtStation('voidium')` (`+1 DM`), Faction Contracts (`dm_buy`), Sector Jump (`executeSectorJump`: `max(3, 2 + chartedCount)` on first unlock; half on repeat?).
  - **Bug in `executeSectorJump` (`engine.ts:2257`):** Line 2251 sets `state.unlockedSectorDepth = Math.max(state.unlockedSectorDepth, nextDepth)` **BEFORE** line 2257 computes `const isFirstUnlock = nextDepth >= state.unlockedSectorDepth` — wait: because `unlockedSectorDepth` was just set to `>= nextDepth`, if `nextDepth == unlockedSectorDepth` (`isFirstUnlock === true`) on first unlock, okay, AND if you visit Sector 1 again (`curDepth = 1`) and jump to already-unlocked Sector 2 (`nextDepth = 2`, while `unlockedSectorDepth` is say `3`), `nextDepth >= 3` is `false` so you get half DM—wait: you CAN repeatedly fly back to Sector 1 (`visitUnlockedSector(1)`), chart nothing new (already `chartedCount >= 2`!), and click `executeSectorJump`? No, wait: `renderJumpPopup` (`popups.ts:1453`) checks `atFrontier = state.sector.depth === state.unlockedSectorDepth`, so UI hides the button unless at frontier, **EXCEPT `executeSectorJump()` engine function does NOT check `curDepth === unlockedSectorDepth`!**
- **Sinks:** Only 4 `voidPerks` (`warpDrive`, `deepSensors`, `probeBay`, `crewQuarters`). Note `cards.ts:201` mining cards can roll `Voidium` (`dm` on card is undefined, must refine `voidium` at station for `+1 DM`).

### 6.4 Physical Materials, Minerals & Consumables (`src/scripts/goods.ts`)

10 goods (`rations`, `water`, `plants`, `vitamins`, `medicines`, `stardust_ore`, `ferronium`, `sparklight`, `rarium`, `aetherium`, `voidium` — actually **11 total goods**: 5 consumables/commodities + 6 minerals).
- **Sources:**
  - Market purchases (`buyHubGood`), Planet/Moon Re-Survey (`water` / `stardust_ore` / **`ferronium` infinite free exploit on uninhabited planets!**), Rolling Mining/Encounter/Sweep Cards, Asteroid/Deposit Probes, `quickCollectSmallPoi`, Anomalies, Fleet Bounty salvage (`ferronium`/`sparklight` teleported to Flagship Cargo), `outpost_process_ore` (`2 Stardust Ore → 1 Ferronium`, **unreachable in UI!**).
- **Sinks:**
  - `upgradeShipHullTier` (`3+` Ferronium), `claimSystemStation` (`2` Ferronium), `upgradeSystemStation` (`ferronium`), `deployFleetVessel` (`3+` Ferronium), `settlePlanetOutpost` (`2 Rations + 2 Water`), `supplyCrewGood` (1 consumable), `refineMineralAtStation` (1 mineral), `ACTIVITY_RECIPES` (`ferronium`, `stardust_ore`, `sparklight`), `repairShipHull` (optional 1 Ferronium), `executeSectorJump` (1 Rations if held).
- **Duplication / Reservation & Cost Anomalies Summary:**
  - **Infinite Re-Survey Print (`exploreCelestialBody`):** Free infinite `Ferronium` / `Water` / `Stardust Ore` + `+2 Data`.
  - **Reserved Cargo Bypass (`engine.ts:1463, 1499, 1702, 2263`):** `refineMineralAtStation`, `acceptFactionContract`, `supplyCrewGood`, and `executeSectorJump` decrement raw `state.cargo[id]` instead of `getFreeShipCargoQty`. If a player schedules a Reactor Repair (`1 Ferronium` reserved), they can refine/consume that reserved Ferronium anyway, driving `shipReservedCargo['ferronium'] > cargo['ferronium']` (then cancelling the scheduled activity refunds nothing? Actually `cancelScheduledActivity` decrements `reserved` without touching `held`, or when the activity tries to start, `consumeShipCargo` deletes `cargo`—Wait: `activities.ts:390-401` checks `avail = getAvailableQtyAtLocation`, then at execution `activities.ts:456-464` releases `reserved` and removes `held`, potentially leaving `cargo[id]` short if raw `state.cargo` bypassed reservation!).
  - **Empty/Missing Sinks:** `rarium`, `aetherium`, `voidium` have **zero manufacturing or activity recipe uses** (`ACTIVITY_RECIPES` only uses `ferronium`, `stardust_ore`, `sparklight`), functioning purely as trade/refine cash crops; Crew morale/HP provisions are optional since Payroll only drops morale `-10` down to a `20` floor (`engine.ts:630`) and Hull/XP don't kill crew (HP floors at `10`).

---

## 7. System Dependency Map

```mermaid
flowchart LR
    subgraph World_Nav["Navigation & World"]
        MAP["Sector Map & Fog"]
        SCAN["Radar / Passive Scan"]
        WARP["Sector Flight (shipTravel)"]
        SYS["System Orbital Map"]
        LOCAL["Local Movement & Docking<br/>(MISSING / STUBBED)"]
    end

    subgraph Exploration["Exploration & Risks"]
        PROBE["Probes & Crew Missions"]
        SURVEY["Planet / Moon Survey"]
        CARDS["Rolling Card Decks"]
        ANOM["Anomalies & Codex"]
    end

    subgraph Ship_Eng["Ship, Power & Crew"]
        POWER["Reactor / Dist / Reserve"]
        BAYS["Instant Bay Upgrades"]
        ACT["Timed Physical Activities"]
        CREW["Crew Roles, Traits & Payroll"]
    end

    subgraph Econ_Ind["Economy, Cargo & Expansion"]
        CARGO["Location Cargo & Warehouses"]
        MINE["Mining & Deposits"]
        REFINE["Station Refining & Outpost Smelt"]
        MKT["Hub/Station Dynamic Markets"]
        FAC["Stations & Outposts"]
        FLEET["Autonomous Fleet"]
        CONT["Faction Contracts & Rep"]
    end

    %% Existing Strong Links
    SCAN -->|reveals nodes| MAP
    WARP -->|arrives & enters system| SYS
    PROBE -->|charts & reveals edges/DM| MAP
    POWER -->|gates warpDrive & scanner| WARP
    POWER -->|gates scanner| SCAN
    CREW -->|skills & traits| CARDS
    CARDS -->|yields minerals/data/damage| CARGO
    MINE -->|minerals| CARGO
    CARGO -->|physical inputs| ACT
    CARGO -->|physical trade| MKT
    MKT -->|credits & rep| CONT
    ACT -->|upgrades Reactor/Dist/Res/Bays| POWER
    FAC -->|unlocks capabilities & storage| ACT

    %% Broken / Missing / Bypassed Links (Dashed)
    SYS -.->|NO proximity check on trade/dock/cards/mine| MKT
    LOCAL -.->|NO approach/orbit/docking state| FAC
    ANOM -.->|Codex entries don't unlock tech/quests| ACT
    BAYS -.->|bypasses Ferronium & sim-time| ACT
    REFINE -.->|prints CR instead of Ferronium; smelt hidden in UI| CARGO
    FLEET -.->|prints thin-air CR/Data; ignores Fleet.cargo & markets| MKT
    POWER -.->|engines/weapons/shields/cargo unpowered ignored| CARDS
    SURVEY -.->|infinite free Re-Survey| MINE
```

**Summary of Connected vs. Disconnected Loops:**
- **Connected Today:** Fog → Scan/Probes → Node Reveal → Range-gated Warp → System Generation; Power Reserve/Priority → Life Support pause & Warp/Scanner gating; Physical Cargo + Reservations → Timed Facility Activities; Crew Traits/Skills → Card Outcomes & Faction Market Tariffs.
- **Broken or Missing Connections:**
  1. Ship Location/Local Movement ↛ Station/Market/Belt/Anomaly interactions.
  2. Exploration Discoveries (Codex) ↛ Tech Unlocks, Recipes, or Research Goals.
  3. Mining / Refining ↛ Physical Manufacturing (`refineMineralAtStation` bypasses physical refined output; `outpost_process_ore` has no UI; `Rarium`/`Aetherium`/`Voidium` aren't used in recipes).
  4. Fleet Vessels ↛ Physical Cargo Hauling, Ship Storage, and Market Stock/Capital.
  5. Instant Ship Bay Upgrades (`upgradeShipBay`) bypass Physical Material Timed Activities (`activities.ts`).

---

## 8. Architecture & Save Compatibility Assessment

- **Project Architecture (`Vanilla TS + Vite`):** Clean separation between pure state/simulation (`src/scripts/*`) and string-template DOM/SVG shell (`src/ui/*`). `StarwardShell` (`src/ui/shell.ts`) acts as a central controller handling delegated clicks (`handleClick`), input events, 1s sim tick (`main.ts:106`), 133ms live-timer DOM patch (`main.ts:116`), 5s auto-save (`main.ts:120`), and a dedicated `requestAnimationFrame` SVG transform loop (`shell.ts:365-434`) for `.flagship-sprite`.
- **State Management & Save Compatibility (`SCHEMA_VERSION = 3`):**
  - `src/scripts/state.ts` & `src/scripts/storage.ts` implement delta-compressed saves (`dehydrateSector` stores only `NodeDelta` + `PoiDelta` + `extraRandomPois`, reconstructing geometry deterministically from sector `seed` on load via `hydrateSector`).
  - `storage.ts` serializes per-slot IndexedDB transactions (`read`/`write`/`delete`), waits for `tx.oncomplete`, distinguishes `valid`, `empty`, `incompatible`, `corrupt`, and `error` slots without overwriting non-v3 saves, and falls back to marked-volatile memory when `indexedDB` is absent.
  - **Architectural Risk — Mutable In-Place Simulation + Global Single-Time Tick:** `advanceSimulation` mutates `state` directly on a `1000ms` timer (`main.ts:106`), while UI timer updates run at `133ms` and flight rAF runs at 60fps. Because `shipTravel` (`1.4–6.2s` at `1×`) is stepped only once per `1000ms`, at `4×`/`8×` speed a `3000ms` jump finishes within **1 single `1000ms` tick**—causing rAF interpolation to miss intermediate frames or snap straight to arrival (`4000ms >= 3000ms`).
  - **Architectural Risk — Split Timekeeping & Partial Activity Hydration:** `date.now()` missions/contracts/fleet/payroll/cooldowns are decoupled from `calendar.simTimeMs`, creating irreconcilable pause/speed behavior and making future speed adjustments break real-time expectations. Additionally, `hydrateState` (`state.ts:757-761`) only runs migrations on `schemaVersion <= 3`; any future additive fields (like local orbit/dock state or fleet trade ledgers) must preserve optional fields cleanly to keep v3 saves valid, or introduce an explicit v3→v4 migrator.
- **UI Rendering & Dual-Surface Coupling:** Template literal full-DOM swaps (`innerHTML` on `popup-panel`, `context-sheet`, `map-stage`) re-bind `MapViewportController` cautiously (`bindStage`), while `details.disclosure-panel` open states reset on re-render unless preserved. Action routing relies on a single giant `switch (action)` (`shell.ts:932-1692`, ~100 cases) with no centralized location/precondition guard layer before engine calls.
- **Automated Tests:** Ran `npm test && npm run lint && npm run build` directly in `/app/applet`:
  - `npm test` (`tsx --test tests/*.test.ts`): **48 passed, 0 failed** (`coreCorrections.test.ts`: 5, `crewScoping.test.ts`: 10, `prototypeSystems.test.ts`: 8, `storage.test.ts`: 13, `tradeEconomy.test.ts`: 4, `uiNavigation.test.ts`: 8).
  - `npm run lint` (`tsc --noEmit`): **0 errors**.
  - `npm run build` (`vite build` v8.4.2): **0 errors**, built `dist/` (`354.66 kB` JS, `28.54 kB` CSS) in `~170–220ms`.
  - *Test Gap:* Tests mock DOM/IndexedDB in Node.js; no Playwright/browser visual layout tests, FPS tests, or Android Chrome touch tests exist.
- **Mobile, Landscape & Touch Handling:**
  - `styles.css` defines thoughtful breakpoints (`<=960px`, `<=860px`, `<=720px`, `max-height: 500px`, `pointer: coarse`, `prefers-reduced-motion`, `env(safe-area-inset-*)`).
  - **Confirmed Layout/Responsive Risks (Visual impact UNVERIFIED on device):** `popup-panel.has-drawer` collapses `.popup-split` into 1 column at `<=960px`, pushing detail drawers below long lists; `.hud-clock-btn` disappears completely `<=860px` (hiding calendar date/critical lock indicator in HUD); `.hud-stat-btn` Power disappears `<=720px`; long-press ring (`map-longpress-ring`) and context sheet (`min(315px, 44vw)` at `max-height: 500px`) overlap narrow screens if banners/alerts appear. Note that `Docs/Starward_Experience_Recovery_Plan.md` Section 2 also documents sampled frames from the user's 118s recording showing clipped right-hand panel content (`00:05`) and map-obscuring full modals (`00:25`, `00:45`, `01:25`).

---

## 9. Prioritized Findings

*(All defects below are **Verified** via direct source inspection unless explicitly marked **Suspected / UNVERIFIED**.)*

### CRITICAL

#### C1. Autonomous Fleet Orders Print Credits & Data Without Real Trade, Cargo, or Market Simulation [Verified]
1. **Problem:** Fleet vessels (`trade`, `bounty`, `explore`) generate arbitrary CR (and Data on `explore`) every 26s cycle without buying/selling goods, spending capital, changing hub/station stock, or using `FleetVessel.cargo`. Bounty salvage teleports across star systems into Flagship Cargo.
2. **Code Evidence:** `src/scripts/engine.ts:374-446` (`resolveFleetCycle`), `src/scripts/engine.ts:1555-1571` (`deployFleetVessel`), `src/scripts/logistics.ts:153-171`.
3. **Affected Player Experience:** Fleet feels like a money printer rather than a logistics/trade network; breaks economic grounding and undermines manual trading.
4. **Dependencies:** Dynamic Markets (`economy.ts`), Location Inventories (`logistics.ts`), Fleet UI (`popups.ts`, `starMap.ts`).
5. **Recommended Direction:** Rework Fleet orders in Stage 5 so Trade buys real stock at a source market using credits/vessel cargo and sells at a destination market (subject to stock, cargo capacity, and fees), Recon reveals/surveys without printing ungrounded CR, and Bounty yields verifiable salvage/bounty contracts.
6. **Classification:** **Requires both Design Decision** (exact fleet trade/bounty rules, capital pool, salvage collection) **and Technical Fix**.

#### C2. Engine Actions Lack Location, Transit (`shipTravel`), and Docking Enforcement [Verified]
1. **Problem:** While `exploreCelestialBody` checks `!state.shipTravel && state.currentNodeId === nodeId`, almost all other system/POI actions (`dockAtStation`, `claimSystemStation`, `upgradeSystemStation`, `refineMineralAtStation`, `buyHubGood`, `sellHubGood`, `settlePlanetOutpost`, `launchSystemPoiMission`, `quickCollectSmallPoi`, `startCardRun`, `resolveAnomalyChoice`, `depositWarehouseGood`, `withdrawWarehouseGood`, `acceptFactionContract`) execute anywhere across the sector—even while the Flagship is mid-warp! Furthermore, `logistics.ts:116, 137` checks `currentNodeId === node.id` without `!shipTravel`, and `panels.ts:255` omits `!shipTravel` in POI drawers.
2. **Code Evidence:** `src/scripts/engine.ts:921, 1143, 1195, 1245, 1269, 1293, 1342, 1373, 1403, 1452, 1491, 1975, 2040, 2071`; `src/scripts/logistics.ts:116, 137`; `src/ui/panels.ts:255, 293, 348, 380-390`.
3. **Affected Player Experience:** Players can dock, repair hull, trade across systems, refine ore, mine asteroids, and resolve anomalies teleported across light-years, destroying spatial immersion and the value of travel.
4. **Dependencies:** Sector flight (`shipTravel`), Local movement/docking model (Stage 2), Cargo transfers, System UI drawers/popups.
5. **Recommended Direction:** Enforce central location/proximity/undocked-or-docked preconditions in the engine (and mirror consistently in UI), allowing only explicitly remote capabilities (e.g., Probe/Crew status, remote Fleet inspection, Faction reputation reading).
6. **Classification:** **Technical Fix** (once Stage 2 proximity/docking rules are confirmed).

#### C3. Infinite Zero-Cost Celestial Re-Survey Loop Prints Data and Refined/Raw Goods [Verified]
1. **Problem:** Clicking `Re-Survey Surface` (`exploreCelestialBody`) repeatedly on an already-explored planet or moon immediately grants `+2 Data` AND `+1x` `ferronium` (uninhabited planets), `water` (hub planets), or `stardust_ore` (moons) with zero cost, zero time, and zero cooldown.
2. **Code Evidence:** `src/scripts/engine.ts:2481-2540` (especially `2503-2508`), `src/ui/panels.ts:288-290`.
3. **Affected Player Experience:** Players can spam one button in Helios or any system to generate infinite Research Data and Ferronium in seconds, trivializing mining, refining, and research progression.
4. **Dependencies:** Survey progression design (Stage 3), Material/Research economy.
5. **Recommended Direction:** Replace infinite clickable re-surveys with finite survey depth/stages, meaningful costs/timers/equipment prerequisites, or diminishing/one-time yields.
6. **Classification:** **Design Decision** (repeatability & multi-stage survey rules) **+ Technical Fix**.

#### C4. Split Clocks Allow Passive Progress While Paused & Ignore Sim Speed/Pause on Timers [Verified]
1. **Problem:** (a) Passive Data, Hull self-repair, Warp Charge, and Markets advance on real `elapsedSec` even when `speed === 0` or `pausedByCriticalEvent === true` (`engine.ts:545-561`). (b) Fleet cycles, Payroll, Contracts, Crew/Probe missions, and Radar/Dock/Asteroid cooldowns run on wall-clock `Date.now()` (`614-696`), completely ignoring `0×` pause, `2×–8×` acceleration, and offline catch-up caps. (c) `applyOfflineProgress` (`engine.ts:712-759`) executes `1×` progress even if the player paused the game (`speed === 0`) before closing.
2. **Code Evidence:** `src/scripts/engine.ts:537-699, 701-781`; `src/scripts/economy.ts:150-185`.
3. **Affected Player Experience:** Pausing the game during an emergency or break still drains payroll, ticks markets, heals hull, and expires fleet/contract timers; speeding up time to `8×` doesn't speed up fleet ships, contracts, missions, or cooldowns.
4. **Dependencies:** Calendar/Sim engine, Power network, Offline catch-up, Travel duration.
5. **Recommended Direction:** Unify all in-universe gameplay timers (markets, hulls, regen, payroll, missions, contracts, fleet, cooldowns, ship travel) under `calendar.simTimeMs` (paused when `speed === 0` or critical-locked, scaled cleanly by `speed` and offline rules).
6. **Classification:** **Technical Fix** (with Design Decision on desired offline behavior when paused vs running).

---

### HIGH

#### H1. No Local System Movement, Approach, Orbit, or Docking Sequence [Verified]
1. **Problem:** Inside a star system (`renderSystemOrbitalMap`), the Flagship does not move between stars, planets, stations, and belts; `exploreCelestialBody` teleports `currentPoiId` instantly to the planet/moon while `dockAtStation` leaves `currentPoiId` unchanged and grants healing/warp charge with no docked/landed state.
2. **Code Evidence:** `src/ui/starMap.ts:293-302`; `src/scripts/engine.ts:1342-1371, 2501`; `src/scripts/types.ts:499-510` (`ShipTravelState` only supports `scope: 'sector'`).
3. **Affected Player Experience:** Warping to a system feels like opening a menu of clickable icons rather than piloting a ship around an actual star system to approach stations, orbit planets, or mine belts.
4. **Dependencies:** Stage 2 local navigation, `ShipTravelState`, Save schema v3 compatibility.
5. **Recommended Direction:** Extend travel state to support system/local approach between central entry point and POIs, distinct orbit/approach/docked/landed states, and clear cancel/reroute behavior.
6. **Classification:** **Design Decision + Technical Fix**.

#### H2. Sector Flight Feels Instantaneous Because Short `durationMs` Collides With `1000ms` Sim Tick & `4×` Cap [Verified]
1. **Problem:** `warpToSystem` calculates `durationMs = clamp(1400..6200, (distLy * 280) / speedMult)` (`engine.ts:2397`), while `main.ts:106` advances `advanceSimulation` on a `1000ms` interval (`flightRate = min(4, speed)`). At `4×` or `8×` speed, a `1400–4000ms` trip finishes in a **single 1s tick**; even at `1×`, a short hop completes in ~1.4s. Meanwhile `warpToNeighborSector`, `visitUnlockedSector`, and `executeSectorJump` teleport with zero transit. Plus `engine.ts:2384` checks `warpCharge < chargeCost && reserve < reserveCost` (`&&` instead of `||`!), letting ships jump with 0% Warp Charge if Reserve has power.
2. **Code Evidence:** `src/scripts/engine.ts:565-575, 2272, 2330, 2384, 2396-2397, 2456`; `src/main.ts:106-118`.
3. **Affected Player Experience:** Reported directly in `Docs/Starward_Experience_Recovery_Plan.md:160`: ships appear to teleport or finish travel near-instantly; players lack time to perceive travel or react mid-flight.
4. **Dependencies:** Stage 2 movement tuning, `main.ts` sim tick cadence, `shipTravel` duration formula.
5. **Recommended Direction:** Decouple simulation tick cadence (or interpolate `elapsedMs` smoothly on sub-second ticks), tune realistic travel durations scaling cleanly across `1×..8×`, and clarify Warp Charge vs Reserve consumption rules.
6. **Classification:** **Technical Fix + Balance/Design Tuning**.

#### H3. Station Refining Destroys Minerals to Print Credits & Outpost Smelting Has No UI [Verified]
1. **Problem:** (a) `refineMineralAtStation` consumes 1 mineral and directly mints CR + Data + DM without producing any refined goods (`ferronium`, etc.). (b) Meanwhile, `activities.ts` implements `outpost_process_ore` (`2 Stardust Ore → 1 Ferronium`), **which is never exposed in any UI button**. (c) `Rarium`, `Aetherium`, and `Voidium` have zero crafting/activity sinks. (d) `refineMineralAtStation`, `acceptFactionContract`, `supplyCrewGood`, and `executeSectorJump` mutate `state.cargo` directly, bypassing `shipReservedCargo`.
2. **Code Evidence:** `src/scripts/engine.ts:1452-1505, 1700-1706, 2263`; `src/scripts/activities.ts:188-197, 518-527`; grep across `src/ui/` confirms zero references to `outpost_process_ore`.
3. **Affected Player Experience:** Mining/refining lacks an understandable industrial chain; players cannot access implemented smelting in the UI; reserved activity materials can accidentally be refined, donated, or eaten.
4. **Dependencies:** Stage 4/5 resource chains, Cargo reservation safety (`consumeShipCargo`).
5. **Recommended Direction:** Route `refineMineralAtStation`, `acceptFactionContract`, `supplyCrewGood`, and `executeSectorJump` through `getFreeShipCargoQty`/`consumeShipCargo`; unify refining/smelting around physical input → output resource chains (with sales at markets generating credits).
6. **Classification:** **Design Decision + Technical Fix**.

#### H4. Dual Parallel Ship Upgrade Systems Undercut Physical Industry Loop [Verified]
1. **Problem:** `Ship Engineering` presents two incompatible upgrade tracks: `Systems & Bay Ranks` upgrades 8 ship bays (`cargo`, `scanner`, `capacitor`, `drive`, etc.) **instantly, anywhere, using only Credits + Data** (`upgradeShipBay`), while `Power Network & Schedule` upgrades overlapping stats (`cargoLevel`, `scannerLevel`, `warpRangeLevel`/`capacitorLevel`) using **Ferronium/Sparklight/Stardust Ore, station capabilities, and multi-hour Starward timers** (`activities.ts`).
2. **Code Evidence:** `src/ui/popups.ts:1187-1208`, `src/scripts/engine.ts:1816-1859` vs `src/ui/panels.ts:495-523`, `src/scripts/activities.ts:64-175, 494-511`.
3. **Affected Player Experience:** Players can skip the physical-material drydock loop by clicking instant bay upgrades in deep space; telemetry confuses Bay Ranks (`Mk.N`) with separate `warpRangeLevel`/`scannerPowerLevel` fields.
4. **Dependencies:** Stage 4 equipment/industry loop, `ShipSystems` state.
5. **Recommended Direction:** Reconcile instant Bay upgrades vs timed physical Facility upgrades into a single coherent progression model.
6. **Classification:** **Design Decision**.

#### H5. Asteroid Belts, Planets & Moons Are Static SVG Geometry (No Real Orbits Despite Lore/Visuals) [Verified]
1. **Problem:** All planetary/moon/station/asteroid positions are fixed `(x, y)` coordinates calculated once at generation; only binary/ternary stars and rings have CSS spin (`orbitSpin`). Moon descriptions also falsely claim players can `"establish a lunar outpost cache"` (`procedural.ts:520`), which is unimplemented.
2. **Code Evidence:** `src/scripts/procedural.ts:240-246, 465-613`; `src/ui/starMap.ts:65-108, 126, 140`; `src/ui/styles.css:907-910`.
3. **Affected Player Experience:** World feels static once entered; moon copy misleads players into hunting for a lunar outpost option that doesn't exist.
4. **Dependencies:** Stage 2/3 world simulation & exploration copy.
5. **Recommended Direction:** Decide explicitly whether orbital motion will be simulated deterministically from `calendar.simTimeMs` (Stage 2/6) or remain fixed elliptical schematics, and fix misleading moon copy.
6. **Classification:** **Design Decision**.

#### H6. Free/Repeatable Card Mining, Patrol Cards, Radar Data, & Station Healing Collapse Risk/Cost Loops [Verified]
1. **Problem:** `start-mining-cards` (`Mine Again`), `start-sweep-cards` (`Patrol Cards`), and `runRadarScan` grant resources/data with no resource cost or meaningful gate (asteroids/sweep have 0 cooldown; radar grants free Data even when scanning revealed space). Meanwhile `dockAtStation` heals Hull free (`0 CR`) and `engHeal` auto-heals Hull continuously (`0 CR`), neutralizing combat/hazard hull damage risk.
2. **Code Evidence:** `src/scripts/engine.ts:551-554, 783-818, 921-935, 1342-1371`; `src/ui/popups.ts:933-935`; `src/ui/hud.ts:159`.
3. **Affected Player Experience:** Risk-vs-reward choices (e.g., Bold card push vs Safe, or spending Ferronium on hull repair) carry little permanent consequence; repeating card runs replaces strategic expedition planning.
4. **Dependencies:** Stage 3 exploration & Stage 5 economy balance.
5. **Recommended Direction:** Introduce energy/fuel/supply/time/cooldown constraints on mining/patrol runs, stop free Data on redundant radar sweeps, and ground hull repair in materials/credits/facilities.
6. **Classification:** **Design Decision**.

---

### MEDIUM

#### M1. Navigation Structure & Large Modals Obscure Map Workspace [Verified in Code; Visual Clipping Noted in Recovery Plan]
1. **Problem:** While the map fills `100dvw × 100dvh`, clicking `Current System` in NavMenu opens the `node` popup instead of the Orbital Map (`navMenu.ts:110`); `Cargo`, `Crew`, `Ship`, `Codex`, `Calendar`, and `Events` open centered 740–920px modals that cover almost the entire viewport; Station Context Drawer slices facility recipes to `.slice(0, 4)` (`panels.ts:323`), hiding 5 recipes including `research_telemetry_pack`.
2. **Code Evidence:** `src/ui/navMenu.ts:110`, `src/ui/panels.ts:323`, `src/ui/styles.css:728-752`, `Docs/Starward_Experience_Recovery_Plan.md:40-43, 94-118`.
3. **Affected Player Experience:** Players hunt through subsystem-named panels and lose map context during routine cargo, trade, and facility tasks.
4. **Dependencies:** Stage 1 core UX & navigation redesign.
5. **Recommended Direction:** Shift to intent-driven, map-anchored contextual sheets/compact overlays; keep full-screen modals only for complex multi-comparison workspaces.
6. **Classification:** **Design Decision + Technical Fix**.

#### M2. Power Shedding Ignores 4 of 7 Ship Modules [Verified]
1. **Problem:** `PowerNetwork` tracks shedding for 7 modules (`lifeSupport`, `shields`, `engines`, `scanner`, `warpDrive`, `weapons`, `cargo`), but `engine.ts` only checks `isModulePowered` for `'warpDrive'` and `'scanner'` (plus `'lifeSupport'` critical pause in `power.ts`). Shedding `'engines'`, `'weapons'`, `'shields'`, or `'cargo'` never alters warp transit speed, hardpoint mitigation, shield defense, or cargo/mining operations.
2. **Code Evidence:** Grep across `src/` confirms `isModulePowered` / `activeModules.includes` only called for `'warpDrive'` (`panels.ts:94`, `engine.ts:2354, 2431`), `'scanner'` (`engine.ts:465, 789`), and `'lifeSupport'` (`power.ts:352`).
3. **Affected Player Experience:** Reordering priority profiles (`Combat`, `Emergency`, `Custom`) between Engines, Weapons, Shields, and Cargo has zero gameplay effect except freeing MWs on paper.
4. **Dependencies:** Stage 2 flight (`engines`), Stage 4 combat/cards/cargo (`weapons`, `shields`, `cargo`).
5. **Recommended Direction:** Wire powered/shed status of `engines`, `weapons`, `shields`, and `cargo` to real mechanical constraints or simplify module list to match real mechanics.
6. **Classification:** **Design Decision + Technical Fix**.

#### M3. Crew Facility Posting Limits, Inaccurate Toast Copy & Unchecked Action Buttons [Verified]
1. **Problem:** (a) Crew popup only displays `.slice(0, 2)` owned facilities for posting (`popups.ts:1042`), hiding 3rd+ owned stations/outposts. (b) Assigning crew to a Station/Outpost toasts `(+55% yield)` (`engine.ts:1785, 1807`), whereas actual Station bonus is `+0.25` (`state.ts:140`) and Outpost Data bonus is `+40%` (`state.ts:190`). (c) `OutpostLevel` increments when building cargo modules (`activities.ts:515`) without affecting passive output. (d) Faction Guild claims to boost Exploration telemetry (`economy.ts:38`), which only applies to `refineMineralAtStation`, not probes/surveys. (e) `Build Outpost Cargo Module` (`panels.ts:308`) and `Repair Core` (`panels.ts:429`) render active even when unaffordable, failing via toast on click unlike other disabled-with-reason buttons.
2. **Code Evidence:** `src/ui/popups.ts:1042`; `src/scripts/engine.ts:1785, 1807`; `src/scripts/state.ts:140, 190`; `src/scripts/activities.ts:515`; `src/scripts/economy.ts:38`; `src/ui/panels.ts:308, 429`.
3. **Affected Player Experience:** Misleading percentages, inaccessible crew assignments past 2 facilities, inconsistent button affordability feedback.
4. **Dependencies:** Stage 4 Crew & Facilities integration.
5. **Recommended Direction:** Replace `.slice(0, 2)` with full facility picker; align UI/toast strings with actual multipliers; unify button eligibility disabling.
6. **Classification:** **Technical Fix**.

#### M4. Global Free Contract Refresh & Undifferentiated Station Markets [Verified]
1. **Problem:** `state.contracts` is a single global board rendered inside any Station's `Contracts` tab, and `Refresh Board` (`refreshFactionContracts`) is instant, free, and uncapped. Every system's `poi-base-0` market and `poi-hub` market can be viewed/traded remotely.
2. **Code Evidence:** `src/scripts/engine.ts:1515-1520`, `src/ui/popups.ts:644-695`.
3. **Affected Player Experience:** Players can spam `Refresh Board` for easy/instant Dark Matter or cheap credit contracts without traveling to specific faction hubs.
4. **Dependencies:** Stage 5 Economy & Factions.
5. **Recommended Direction:** Scope or cool down contract generation/refresh and tie contract acceptance/turn-in to station presence.
6. **Classification:** **Design Decision + Technical Fix**.

#### M5. Dead/Unreachable Handler Branches & Unwired Engine Features [Verified]
1. **Problem:** `shell.ts` retains unreachable cases (`sim-reactor-hit`, `trigger-sample-events`, `warp-pulse`, `prototypeNote`); `engine.ts` defines `jettisonCargoItem` with no UI button; `panels.ts:849` omits `'crew'` filter pill and `cycle` filter UI despite `EventCategory` / `EventFilterState` support; `offlineSummary` holds notification preference toggles unreachable until an offline return occurs.
2. **Code Evidence:** `src/ui/shell.ts:1110, 1122, 1210, 1455, 1498`; `src/ui/panels.ts:66, 849, 965-970`; `src/ui/styles.css:1530` (`.warp-fx-banner`).
3. **Affected Player Experience:** Dead/hidden utility (players cannot jettison cargo or pre-configure offline notifications in Settings).
4. **Dependencies:** Stage 1 & Stage 6 cleanup.
5. **Recommended Direction:** Wire useful missing controls (e.g., cargo jettison, offline notification settings inside Settings tab) and remove dead debug branches.
6. **Classification:** **Technical Fix**.

---

### LOW (Plus UNVERIFIED Live Visual / Device Items)

#### L1. Small Mobile Landscape HUD Hiding & Responsive Drawer Collapsing [Verified in CSS; Live Pixel Layout UNVERIFIED]
1. **Problem:** `@media (max-width: 860px)` hides `.hud-clock-btn` completely, `@media (max-width: 720px)` hides `.hud-hide-xs` (Power readout in HUD), and `@media (max-width: 960px)` collapses `.popup-split` drawers below main content. Also, clicking a Sector mission chip while in System View (`hud.ts:173`) selects the sector node without returning from System View (`shell.ts:998`).
2. **Code Evidence:** `src/ui/styles.css:1756, 1767-1770, 1868-1870`; `src/ui/hud.ts:173`; `src/ui/shell.ts:998`.
3. **Affected Player Experience:** Small phones lose HUD Power/Clock visibility (including `PAUSED (CRIT)` clock badge); sector mission chip click appears unresponsive if player is inside Orbital View.
4. **Dependencies:** Stage 1 HUD & Mobile verification.
5. **Recommended Direction:** Keep essential alert/pause state legible at compact landscape widths (`640×360`–`915×412`) and switch view when selecting an out-of-scope chip.
6. **Classification:** **Technical Fix + Visual Device Verification**.

#### L2. Minor UI Copy & Unverified Live Runtime Behavior [Verified Copy / UNVERIFIED Runtime]
1. **Problem:** `GoodDetailDrawer` prints `"Refine: Consumed by Crew / Hubs"` label under `"Refine:"` for non-minerals (`popups.ts:269`). Live 30fps canvas/WebAudio, real Chromium layout, IndexedDB browser persistence under storage pressure, and physical Android touchscreen pinch/long-press remain **UNVERIFIED** in this environment.
2. **Code Evidence:** `src/ui/popups.ts:269`; `Docs/latest-answer.md:130-144`.
3. **Affected Player Experience:** Minor label confusion in Codex drawer; unverified physical device usability.
4. **Dependencies:** Stage 1 & Stage 6 device testing.
5. **Recommended Direction:** Fix copy during UI pass; run headless Playwright screenshots + real Android landscape touch QA on every Stage 1+ milestone.
6. **Classification:** **Technical Fix / Verification Gate**.

---

## 10. Recommended Implementation Sequence

Aligned strictly with `Docs/Starward_Experience_Recovery_Plan.md` Stages 1–6 while preserving `SCHEMA_VERSION = 3` save compatibility:

1. **Stage 1 — Core Play Experience & Navigation:**
   - Lock PO decisions on HUD essentials, intent-based navigation vs directory menu, and compact map-first contextual sheets.
   - Make map context persistent across core flows; fix `Current System` NavMenu action, mission-chip scope switch, missing UI links (`outpost_process_ore` / offline notif prefs / jettison), and small-landscape HUD legibility (`<=860px`).
   - Run real-browser screenshots (`640×360`, `800×360`, `915×412`, `1180×820`) and physical Android touch QA.
2. **Stage 2 — Movement, Local Navigation & Docking:**
   - Define authoritative local position (`in-sector transit`, `in-system orbit`, `approaching POI`, `docked at station`, `landed/orbiting planet`).
   - Fix `shipTravel` duration/tick cadence (plus Neighbor/Sector travel vs instant jump and `&&` vs `||` warp charge bug), implement local POI transit/approach/docking, and enforce location + `!shipTravel` preconditions across all engine actions and `logistics.ts`.
3. **Stage 3 — Exploration as Open-Ended Activity:**
   - Eliminate infinite zero-cost `exploreCelestialBody` re-surveys and free `runRadarScan` Data farming; add staged/costed/meaningful survey mechanics and asteroid/sweep card run constraints.
   - Connect `Discoveries` and `Anomalies` to tangible gameplay opportunities; reconcile moon outpost copy vs actual capability.
4. **Stage 4 — Coherent Ship, Crew, Cargo & Industry Loops:**
   - Resolve dual upgrade systems (`upgradeShipBay` vs `activities.ts`); wire power shedding for `engines`, `weapons`, `shields`, and `cargo`; connect `Rarium`/`Aetherium`/`Voidium` into physical refining/manufacturing recipes; fix `consumeShipCargo` reservation bypasses (`refine`, `contracts`, `crew supply`, `jump`), Crew facility `.slice(0, 2)`, and misleading `+55%` copy.
5. **Stage 5 — Economy, Stations, Outposts & Fleet:**
   - Unify simulation clocks (`calendar.simTimeMs` vs `elapsedSec` vs `Date.now()`) and pause semantics (including `speed === 0` offline behavior).
   - Overhaul Fleet `trade`/`bounty`/`explore` to use actual markets, capital, `FleetVessel.cargo`, and local salvage; turn Station Refining into physical material refining; balance Hull repair costs vs free docking/auto-heal; scope Station contracts & refresh costs.
6. **Stage 6 — Polish, Content & Balance:**
   - Decide on deterministic orbital motion vs fixed schematic presentation; remove dead handler branches (`sim-reactor-hit`, `trigger-sample-events`, `warp-pulse`, `prototypeNote`); tune progression curve; complete full regression + device playthroughs.

---

## 11. Unanswered Questions Requiring Product-Owner Decisions

1. **Orbital Motion Direction:** Should planets, moons, and asteroid belts actually revolve over `calendar.simTimeMs` (affecting travel distance, interception, and mining windows), or remain stationary schematic positions (with copy/animations adjusted accordingly)?
2. **Inter-Sector Travel vs. In-Sector Flight:** Should jumping between Sectors (`warpToNeighborSector`, `executeSectorJump`, `visitUnlockedSector`) also require real travel time, docking at a jump beacon, and fuel/warp charge—or remain immediate cross-sector hyper-jumps?
3. **Docking & Local Operations Boundary:** Inside a system, what actions require being **Docked** at a station (e.g., repairs, station upgrades, refining, vault transfers, contracts), vs **In Orbit** of a planet/belt (surveys, mining, trading via shuttle), vs **Remotely** accessible across a system or sector (probe monitoring, fleet orders)?
4. **Survey Repeatability & Cost:** When surveying a planet or moon (`exploreCelestialBody`), should surveys be finite (e.g., Orbital Scan → Surface Landing → Deep Core Survey), cost Crew/Time/Probes/Power, or have diminishing Data-only returns with zero infinite material drops?
5. **Fleet Economic Model:** Should Fleet Trade vessels spend Player Credits (or a vessel float) to physically buy stock at a surplus market, load `FleetVessel.cargo`, fly to a demand market, and sell for profit—and should Fleet Bounty/Recon produce salvage crates/data requiring retrieval or courier return instead of printing raw CR?
6. **Dual Ship Upgrade Path:** Should instant Credit+Data bay upgrades (`Systems & Bay Ranks`) be removed/merged into timed physical-material Facility Activities (`activities.ts`), or serve distinct roles (e.g., field tuning vs drydock hull/reactor overhaul)?
7. **Mining Card Runs vs. Automated Probes:** Should `Rolling Mining Runs` at Asteroid Belts require fuel, power, tool wear, or a cooldown (`Mine Again` currently has zero limits), and should Hull damage require paid/Ferronium repair rather than automatic passive regeneration + free station healing?
8. **Pause & Offline Semantics:** When the player explicitly pauses the game (`0×` speed) or closes the app while paused, should markets, payroll, passive Data, hull repair, fleet ships, and offline catch-up freeze completely—or should certain background operations still advance?
9. **Research Data vs. Physical Science Samples:** What is the intended distinction between `Research Data` (telemetry currency) and physical mineral/biological samples—and should Data also gate tech/recipe unlocks rather than acting solely as an upgrade fee alongside Credits?
