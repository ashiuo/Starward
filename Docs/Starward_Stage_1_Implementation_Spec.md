# Starward — Stage 1 Implementation Specification
## Core Play Experience, Map-First Interface & Navigation

**Repository:** `ashiuo/Starward`  
**Target branch:** `main`  
**Stage:** 1 of the Experience Recovery Roadmap  
**Status:** Ready for implementation after baseline review  
**Governing documents:**
- `Docs/Starward_Experience_Recovery_Plan.md`
- `Docs/stage-0-baseline-audit.md`

---

## 1. Purpose

Stage 1 must make Starward understandable and comfortable to play before adding more gameplay systems.

The current build contains many systems, but the player experience is fragmented across a large directory of subsystem screens, dense telemetry, large panels, and actions that are difficult to discover in context. The map is technically full-screen, yet it often becomes a background behind management interfaces.

The objective is to make the player feel that they are operating a ship in a universe—not navigating an administration application.

**Stage 1 is an experience and interface integration stage. It is not a gameplay-system rewrite.**

The map becomes the primary workspace. The player should be able to understand their location, inspect nearby objects, see relevant actions, monitor the ship, and reach deeper management functions without repeatedly leaving the world view.

## 2. Product principles

Every Stage 1 decision must support these principles:

1. **The universe stays present.** The map remains visible and recognizable during ordinary inspection and management.
2. **Player intent comes first.** Navigation is organized around what the player wants to do, not the internal names of code modules.
3. **Context before menus.** Selecting an object should reveal information and actions relevant to that object.
4. **Progressive disclosure.** Essential information is immediately visible; advanced technical detail is available on demand.
5. **One interaction language.** Selection, inspection, action, dismissal, back navigation, and confirmation behave consistently.
6. **No fake functionality.** A visible control must work as described. Broken, placeholder, misleading, or not-yet-supported actions must not be presented as usable.
7. **Touch-first landscape ergonomics.** Controls must be usable on the intended Android landscape device, with safe areas and readable text.
8. **Preserve simulation depth.** Simplify presentation, not the underlying systems or useful information.
9. **No unnecessary rewrite.** Extend the existing TypeScript/Vite and DOM/SVG architecture unless a narrowly justified change is required.

## 3. Stage 1 scope

### In scope

- Map-first application shell and visual hierarchy.
- HUD simplification and prioritization.
- Intent-based primary navigation.
- Consistent object selection and inspection.
- Contextual action presentation.
- Panel, drawer, popover, and overlay behavior.
- Panel sizing, scrolling, clipping, safe areas, and landscape responsiveness.
- Consistent close/back behavior and focus/selection continuity.
- Removal or concealment of duplicate, broken, placeholder, or misleading controls from the player-facing interface.
- Clear action feedback: unavailable, ready, in progress, completed, failed, and confirmation where appropriate.
- Automated UI/navigation regression tests.
- Real-device visual and touch verification, with evidence.

### Explicitly out of scope

Do not implement these in Stage 1:

- Local ship movement, orbital movement, approach, docking, undocking, or landing.
- Changes to sector travel mechanics or simulation clock architecture.
- Survey progression, survey costs, repeat limits, or exploration reward balancing.
- Mining, refining, manufacturing, market, fleet, contract, or resource-economy redesign.
- New ships, modules, goods, recipes, stations, outposts, missions, or progression systems.
- A save schema change.
- A framework migration, wholesale DOM rewrite, or conversion to React.
- A broad visual rebrand that does not improve the play experience.

Stage 1 must not pretend that Stage 2 local navigation already exists. The interface should be designed so that future local movement and docking can be added without rebuilding the interaction model.

## 4. Player experience to deliver

A player opening the game should immediately understand:

- Where the ship is.
- Whether it is in sector view, in a system, or travelling.
- What currently needs attention.
- What object or location is selected.
- What can be inspected or acted upon from that selection.
- How to access ship, cargo, crew, development, trade, fleet, records, and settings.

The player should not need to open several unrelated screens just to answer basic questions about the selected location or ship.

### Core interaction flow

1. The map is the default and persistent workspace.
2. The player taps an object to select it.
3. A compact contextual panel appears, anchored consistently to an edge or region that does not hide the selected object unnecessarily.
4. The panel presents a concise identity, current state, useful details, and only relevant available actions.
5. A deliberate inspect/expand action reveals deeper information without replacing the entire world view unless genuinely necessary.
6. Selecting another object updates the context panel predictably.
7. Dismissing the panel returns to the unobstructed map without unexpectedly changing the selected object or view.
8. A primary navigation control opens a small, coherent set of player-intent destinations.
9. Deep management views retain a clear way back to the map and preserve the relevant selection/context.

Do not invent new gameplay actions to fill empty space. Use existing supported actions only.

## 5. Navigation model

Replace the current subsystem-directory feel with a compact player-intent structure.

The following are proposed top-level destinations, not a requirement to create a separate full-screen page for each:

- **Navigate** — sector map, destinations, travel status, route/jump information.
- **Explore** — current system, selected celestial body or POI, scans, probes, discoveries.
- **Ship** — flagship condition, systems, power, upgrades, engineering.
- **Logistics** — cargo, transfers, warehouses, trade and resource handling.
- **Development** — stations, outposts, facilities and timed activities.
- **People & Fleet** — crew, assignments, fleet vessels and orders.
- **Operations** — missions, contracts, faction relationships and active work.
- **Records** — discoveries, event history, flight log and codex.
- **Settings** — settings, save slots and reset controls.

Rules:
- Keep the primary navigation compact; do not display every destination as a permanent tile.
- Prefer contextual access. For example, selecting a station should expose its supported services rather than forcing the player to find a generic station screen.
- Group related destinations where that reduces navigation effort.
- Do not create duplicate entry points that lead to the same content without a clear reason.
- Preserve access to advanced systems; place them one level deeper rather than deleting useful depth.
- Use consistent labels understandable to a player, not internal implementation terminology.
- The player must always know how to return to the map.

Before changing navigation, inventory every existing destination and map it to its new location. No existing working capability should silently disappear.

## 6. HUD specification

The HUD should prioritize information by urgency and relevance.

### Persistent essentials

Keep the always-visible HUD to the smallest useful set. It should communicate:

- Ship identity/status and immediate condition.
- Current location or destination.
- Travel state when travelling.
- Critical alerts and actionable warnings.
- Simulation time/speed and pause/critical-lock state, without hiding these indicators at narrow landscape sizes.

### Contextual status

Show when relevant:
- Hull and immediate damage.
- Warp charge and travel readiness.
- Power state and critical module status.
- Cargo capacity or a warning that cargo is full.
- Active activity/probe/mission status.
- Credits or other resources when the current action involves them.

### Detailed telemetry

Move detailed breakdowns behind a deliberate inspect/expand interaction:
- Reactor output, distributor limits, reserve and per-module allocation.
- Full cargo manifests and reserved quantities.
- Crew traits, payroll and assignment details.
- Market stock and pricing breakdown.
- Detailed event filters and historical records.

Do not remove these details. Reduce their visual dominance in the ordinary play view.

Avoid tiny text, dense rows of equal-priority numbers, excessive badges, and permanent decorative indicators that compete with alerts.

## 7. Context panel and overlay behavior

Establish a small set of consistent surface types and use them deliberately:

### A. Context panel
For selected map objects, ship status, and short action lists. It should be compact, scroll internally when necessary, and preserve map context.

### B. Detail drawer
For deeper information about the selected object or system. It should have a clear title, close/back control, predictable scroll behavior, and a clear relationship to the selected object.

### C. Focus workspace
For tasks that genuinely need more space, such as detailed engineering, cargo management, crew management, or records. It may cover more of the map, but must retain location/context and an obvious return path.

### D. Confirmation dialog
For destructive, costly, irreversible, or consequential actions. State the consequence and cost plainly. Do not ask for confirmation for trivial reversible selection.

Rules:
- Do not stack several independent panels over one another.
- Opening a new surface should close, replace, or intentionally nest the previous one according to one consistent rule.
- Every surface must fit the available landscape height and scroll its own content.
- No essential action may be clipped below the viewport.
- Respect Android safe-area insets.
- Tapping outside should dismiss only where that behavior is safe and predictable.
- Back/Escape should close the topmost surface first, then return to the map.
- Do not lose the selected object when opening and closing a detail surface.
- Do not let panels intercept map gestures outside their actual bounds.

## 8. Object inspection consistency

Audit and normalize how the player selects and inspects:

- Stars and systems.
- Planets and moons.
- Stations and hubs.
- Asteroid belts.
- Deposits and encounters.
- Anomalies and other POIs.
- Sector nodes and navigation targets.
- The flagship and other visible vessels.

For every object type, define:
- Tap behavior.
- Long-press behavior, if supported.
- Selected visual state.
- Information shown initially.
- Expanded information.
- Available actions.
- Unavailable actions and their reason.
- Dismissal and selection persistence.

Do not make tap and long-press perform surprising, conflicting actions. The interaction must be discoverable on touch devices. If long-press remains part of the interaction model, provide a visible alternative so the player is not forced to discover a hidden gesture.

The Stage 0 audit reports a 460ms long-press implementation but no real Android verification. Test it on the actual device. Do not assume synthetic pointer tests prove touch reliability.

## 9. Action presentation and integrity

Stage 1 is not authorized to repair all underlying gameplay defects, but it must stop the interface from presenting known-broken actions as reliable gameplay.

For each visible action:
- Identify the engine handler it invokes.
- Confirm the action is currently supported.
- Show prerequisites and costs only when they are known and accurate.
- Show a clear result or error.
- Prevent accidental duplicate submissions while an action is resolving.
- Keep action availability consistent between the map panel and deeper workspace.

Known Stage 0 concerns requiring special handling:
- Remote docking and remote facility interactions.
- Actions that can run while the ship is in transit.
- Infinite repeat survey rewards.
- Free radar data from empty/revealed space.
- Fleet orders that print resources without real transactions.
- Hidden or inaccessible recipes and controls.
- Actions that bypass reserved cargo.

Do not silently fix these mechanics in Stage 1. Do not expose a known exploit as an ordinary available action. Where an action cannot be made safe without changing gameplay rules, remove it from the ordinary player-facing action list or clearly mark it unavailable until its dedicated stage. Record the reason and the planned stage in the implementation report.

Do not add fake disabled buttons merely to advertise future features.

## 10. Visual and touch requirements

Target: full-screen landscape Android browser experience.

Requirements:
- Use the full available landscape viewport; account for dynamic viewport height and safe areas.
- Map remains the visual anchor and should occupy most of the ordinary play surface.
- Avoid fixed panel widths that consume an excessive portion of a narrow landscape display.
- Panels must constrain their height to the viewport and scroll internally.
- Keep text readable at actual device dimensions.
- Use touch targets large enough for reliable tapping.
- Do not rely on hover.
- Avoid gestures that conflict with browser navigation or map pan/zoom.
- Ensure pinch zoom, drag/pan, tap selection, and long-press do not interfere with each other.
- Provide visible selected, pressed, disabled, loading, success, and error states.
- Respect reduced-motion settings.
- Preserve performance; do not introduce expensive full-map rerenders for simple HUD updates.

Do not claim the design is mobile-verified based only on CSS breakpoints or Node tests.

## 11. Technical constraints

- Preserve the existing Vanilla TypeScript + Vite + DOM/SVG architecture.
- Do not migrate to React or introduce a new UI framework.
- Avoid broad rewrites of `shell.ts`, `starMap.ts`, `panels.ts`, or `styles.css`; make focused changes and explain any necessary structural refactor.
- Keep simulation state and UI presentation separated.
- Do not put gameplay rules solely in UI handlers.
- Avoid changing engine mechanics in this stage.
- Do not change `SCHEMA_VERSION` or persisted state shape.
- Preserve existing save slots and load behavior.
- Preserve working functionality and existing tests.
- Add or update UI tests for navigation, surface lifecycle, selection continuity, and control availability.
- If a source change requires a test adjustment, explain why; do not weaken tests simply to get a pass.
- Avoid dependencies unless clearly necessary.

## 12. Required implementation workflow

### Step 1 — Reconfirm the baseline
- Pull the latest `main`.
- Read the recovery plan and Stage 0 audit.
- Identify the exact starting commit.
- Inspect the current UI source; do not rely on stale line numbers from the audit.
- Confirm the working tree is clean.

### Step 2 — Produce a screen and control mapping
Before coding, create a concise mapping in the implementation report:
- Existing screen/panel/menu.
- Current entry point.
- New destination/context.
- Whether it remains, moves, merges, is hidden, or is removed.
- Reason and affected working functionality.

### Step 3 — Implement in coherent increments
Recommended sequence:
1. Establish the persistent map shell and surface lifecycle.
2. Simplify the HUD and ensure essential status remains visible.
3. Implement intent-based primary navigation.
4. Normalize object selection and contextual inspection.
5. Consolidate duplicate surfaces and remove misleading controls.
6. Fix landscape sizing, safe areas, scrolling, and touch behavior.
7. Add regression tests and run verification.

Do not deliver a superficial CSS-only redesign while leaving the navigation and interaction model fragmented.

### Step 4 — Verify
Run and report:
- `npm test`
- `npm run lint`
- `npm run build`

Also provide:
- Screenshots at the actual target landscape viewport.
- At least one screenshot of the unobstructed map.
- One screenshot with a selected planet or POI and its contextual panel.
- One screenshot of the primary navigation.
- One screenshot of a detailed management workspace.
- A short real-device recording demonstrating pan, pinch zoom, tap selection, long-press alternative, opening/closing panels, and returning to the map.

If Gemini cannot access a real Android device, state that clearly and provide the screenshots/test build for the user to verify. Do not claim device verification.

## 13. Acceptance criteria

Stage 1 is complete only when all of the following are true:

### Map and navigation
- [ ] The map is the default and persistent primary workspace.
- [ ] Ordinary inspection does not replace the map with a large unrelated screen.
- [ ] Primary navigation is compact and organized around player intent.
- [ ] Every existing working capability has a documented destination.
- [ ] No duplicate or dead-end navigation routes remain.
- [ ] The player can always return to the map predictably.

### HUD and information
- [ ] Essential location, ship, travel, alert, and simulation status is readable.
- [ ] Critical lock/pause and simulation controls remain accessible at target landscape sizes.
- [ ] Advanced telemetry is available on demand without dominating the play view.
- [ ] No essential text or action is clipped.

### Object interaction
- [ ] Object selection behaves consistently across object types.
- [ ] Selected objects are visually identifiable.
- [ ] Context panels show only relevant, supported actions.
- [ ] Selection survives opening and closing detail surfaces.
- [ ] Long-press has been tested on a real touch device or explicitly remains unverified, with a visible alternative interaction.

### Surface behavior
- [ ] Panels fit the viewport and scroll internally.
- [ ] No accidental panel stacking or inaccessible close controls.
- [ ] Back/Escape behavior is consistent.
- [ ] Safe areas and touch target sizes are handled.

### Integrity and regression
- [ ] Known broken/exploit-prone actions are not presented as ordinary working actions.
- [ ] No new fake functionality or unexplained resource grants.
- [ ] No gameplay-system redesign slipped into Stage 1.
- [ ] No save schema change.
- [ ] Tests, lint, and build pass.
- [ ] Visual and device verification limitations are honestly reported.

## 14. Required deliverables

Create:
- `Docs/stage-1-implementation-report.md`

The report must include:
1. Starting commit and final commit.
2. Screen/control mapping and what changed.
3. Player-facing behavior changes.
4. Files changed and why.
5. Actions removed, hidden, merged, or marked unavailable, with reasons.
6. Tests, lint, and build results actually observed.
7. Screenshots and device-test evidence.
8. Known limitations and unresolved defects.
9. Confirmation that save schema and existing save compatibility were preserved.
10. Confirmation that Stage 2 local navigation was not falsely implemented or implied.

Do not modify the recovery plan or Stage 0 audit unless explicitly requested.

---

# Google AI Studio implementation prompt

You are implementing **Starward Stage 1: Core Play Experience, Map-First Interface & Navigation**.

Read these two repository documents first and treat them as the product authority:
- `Docs/Starward_Experience_Recovery_Plan.md`
- `Docs/stage-0-baseline-audit.md`

Then follow `Docs/stage-1-implementation-spec.md` exactly.

## Your role

Act as a careful senior game UI engineer. The goal is to integrate the existing game into a coherent map-first player experience, not to add features or rewrite the project.

## Mandatory rules

- Work from the latest `main` and report the exact starting commit.
- Inspect current source before editing; audit line numbers may be stale.
- Preserve the existing TypeScript/Vite/DOM/SVG architecture.
- Do not migrate to React.
- Do not rewrite the whole application.
- Do not change gameplay mechanics, economy, simulation clocks, local navigation, orbital mechanics, surveys, mining, fleet behavior, or progression in this stage.
- Do not change the save schema or `SCHEMA_VERSION`.
- Do not add placeholder controls or pretend future systems exist.
- Do not expose known broken or exploit-prone actions as ordinary working actions.
- Preserve all existing working capabilities and document where each remains accessible.
- Do not weaken tests to make the suite pass.
- Make focused, reviewable changes.

## Required process

1. Reconfirm the baseline and inspect the current UI architecture.
2. Create the screen/control mapping required by the specification before implementation.
3. Implement the map-first shell, HUD hierarchy, intent-based navigation, consistent object inspection, contextual panels, and landscape/touch layout.
4. Keep the map present during ordinary play and inspection.
5. Put detailed management tasks in focused workspaces only where needed.
6. Test navigation, panel lifecycle, object selection, selection continuity, and action availability.
7. Run `npm test`, `npm run lint`, and `npm run build`.
8. Create `Docs/stage-1-implementation-report.md` with all required evidence.

## Scope guard

If a requested UI improvement requires a gameplay rule that belongs to a later stage, do not invent that rule. Keep the control unavailable or out of the ordinary UI, record the dependency, and continue with the rest of Stage 1.

If the specification contains a decision that cannot be implemented safely without product-owner input, stop only that specific item, document the exact decision needed, and proceed with independent work. Do not invent a broad redesign or silently expand scope.

## Completion standard

Do not report Stage 1 as complete merely because the code compiles. It must satisfy the acceptance criteria in the specification and include honest visual/device verification evidence. If real Android verification is unavailable, state that plainly.

Begin by confirming the baseline and presenting the screen/control mapping. Then implement the approved Stage 1 scope. Do not modify unrelated documentation or application systems.
