# Starward — Experience Recovery Plan

**Status:** Discovery and baseline audit  
**Repository:** `ashiuo/Starward`  
**Branch audited:** `main`  
**Baseline commit:** `1712cbdc6a30a04693293afbb85a3da4d26b39a0`  
**Date:** 2026-12-12

This is a product and gameplay recovery plan, not a proposal to rewrite Starward. The existing implementation is a valuable foundation. The goal is to turn it into a coherent, enjoyable space-simulation game while preserving working systems and save compatibility.

---

## 1. Executive assessment

Starward already contains a broad collection of simulation and management systems, but the player experience is not yet integrated around a clear gameplay loop. The central problem is not simply a lack of features or visual polish. The player is asked to navigate many separate management surfaces, understand dense telemetry, and perform actions whose purpose, consequences, and relationship to the wider universe are not always clear.

The next development stage must prioritize **cohesion, agency, feedback, and meaningful play** over feature count.

### Product direction

Starward should feel like operating a ship and building a life and enterprise in a persistent, explorable universe. The player should be able to:

- Choose destinations and issue travel orders rather than being forced through a narrow sequence of prescribed activities.
- Explore star systems and interact with planets, moons, asteroid fields, stations, anomalies, and other discoveries.
- Decide how to use the ship, crew, equipment, cargo, research, and resources.
- Build economic and industrial capability through understandable, grounded actions.
- Expand from an individual ship operation into stations, outposts, fleets, trade networks, and larger operations.
- Encounter opportunities in the world and decide whether, when, and how to pursue them.

The game should offer possibilities, not prescribe a repetitive checklist.

## 2. Evidence reviewed

### Gameplay recording

Reviewed the uploaded 118-second recording by sampling the actual screen at multiple points. The source video is **720 × 1600 portrait**; the game itself is displayed in a landscape viewport inside the recording/app preview. The game's landscape interface and the surrounding preview chrome must be evaluated separately.

Visible observations:

- **Around 00:05:** A system/object information panel occupies a large part of the right side of the map. Some content appears clipped or extends below the visible panel area.
- **Around 00:25:** The Codex / Settings / Saves surface presents three large tabs and multiple information cards. The underlying map is almost entirely obscured while this surface is open.
- **Around 00:45:** Cargo Hold & Zero-Time Transfers presents transfer rules, storage destination, batch controls, and inventory management as a dedicated large management screen.
- **Around 01:25:** Event & Alert History presents two rows of filters (severity and category) before the event list. This is powerful filtering, but adds another information-management surface.
- The main map, HUD, simulation-speed controls, alerts, and navigation menu are visible in the gameplay screen.

These are observations from sampled frames, not a claim that every interaction or animation in the recording has been exhaustively tested.

### Repository

The current `main` branch points to commit `1712cbd` (2026-12-11), titled `refactor(economy): remove passive credit generation and rewards`.

Files inspected include:

- `README.md`, `Docs/latest-answer.md`
- `src/scripts/engine.ts`, `state.ts`, `types.ts`, `activities.ts`, `economy.ts`
- `src/ui/shell.ts`, `navMenu.ts`, `hud.ts`, `starMap.ts`, `styles.css`
- `tests/coreCorrections.test.ts`

The repository report claims 48 automated tests passed, TypeScript passed, and the production build passed. It also explicitly says screenshots and physical Android testing were not performed. Treat those checks as reported by the implementation report, not independently reproduced in this audit.

## 3. What the current build already contains

The foundation is broader than a simple map prototype.

### World and exploration
- Sector map with revealed/uncharted systems and sector progression.
- Procedurally generated star systems, stars, planets, moons, stations, asteroid fields, deposits, and encounters.
- System/orbital map rendering.
- Scanning, radar, probes, exploration missions, discoveries, and exploration cards.
- Planet hubs and outpost state.

### Ship and crew
- Flagship hull, warp drive, cargo, scanner, mining, capacitor, hardpoint, quarters, and officer bays.
- Reactor and power distributor, module power allocation, profiles, reserve, and load shedding.
- Crew roles, traits, recruitment, assignment, payroll, and missions.
- Ship repair, upgrades, and timed activities.

### Economy and logistics
- Physical goods and minerals.
- Ship cargo, station warehouses, outpost storage, reserved cargo, and location-based transfers.
- Market stock, production/consumption chains, dynamic pricing, trade, refining, and faction reputation.
- Station and outpost capabilities, upgrades, and activities.

### Expansion and operations
- Fleet vessels and orders.
- Faction contracts and reputation.
- Events, alerts, anomalies, discoveries, and save slots.
- Timed activities and offline progression.

**The existence of a data structure, action handler, or menu entry does not prove that a feature is complete, balanced, intuitive, or enjoyable.** Each system must be assessed from the player's perspective.

## 4. Core experience problems

### A. The map is not yet the player's primary workspace

The map is structurally full-viewport, but many management surfaces replace most of the visible map with large panels. The map can feel like a background behind a series of administrative screens.

**Direction:** Keep the universe present. Prefer compact contextual drawers, focused overlays, and map-anchored interactions. Use a full management workspace only when the task genuinely requires it. Preserve enough map context that players understand where they are and what they are managing.

### B. Navigation is organized around internal systems, not player intent

The current command directory groups tiles under Ship, Exploration, Operations, and Information. Entries include Flagship & Systems, Cargo & Transfers, Crew Roster, Sector Navigator & Jump, Current System, Exploration Cards, Discoveries Codex, Fleet Command, Activity Queue & Schedule, Faction Reputation, Events & Alerts, Flight Log, and settings.

This is cleaner than duplicate routes, but it still asks the player to think in terms of subsystem names and separate destinations.

**Direction:** Organize access around what the player wants to do: navigate, explore/inspect, manage ship, handle cargo/logistics, build/develop, trade, manage crew/fleet, and review records/settings. These are candidate player-facing groupings, not a final menu design. Contextual actions should appear when selecting an object; advanced technical controls should remain available without dominating the primary experience.

### C. Too much telemetry is exposed too early

The HUD and panels expose credits, cargo, hull, warp, power, reserve, simulation time, speed, alerts, and other status values. Dedicated screens add extensive technical detail and filters.

**Direction:** Establish a hierarchy:
1. What needs the player's attention now.
2. What is relevant to the selected ship, location, or activity.
3. Detailed technical data on demand.

Do not remove useful simulation depth merely because its current presentation is dense.

### D. Actions need stronger context and consequences

Every important action should answer:
- What am I doing?
- Where does it happen?
- What does it cost or consume?
- What must be true first?
- How long does it take?
- What changes in the world or my assets?
- How can I tell it succeeded or failed?

An action should not silently grant rewards, trigger cooldowns, or change a remote object's state without a believable relationship to the ship's location and the world.

### E. Gameplay loops risk becoming repetitive

The current build has scanning, surveys, probes, cards, missions, timed activities, cargo transfers, and management tasks. The player needs reasons to make decisions, not simply repeat the available button.

**Direction:** Build loops around opportunities, constraints, trade-offs, discoveries, and consequences. Repeated actions should have meaningful limits, diminishing returns, changing outcomes, or a legitimate new purpose.

### F. The interface must be validated on the real target device

The repository's own report says real Android touch testing and live visual verification were not performed. The uploaded recording shows the game in a landscape viewport inside a portrait capture, so final layout judgments must be made against the intended full-screen landscape device experience.

**Direction:** Every major UI stage needs screenshots or recordings at actual target dimensions and real touch testing. Automated DOM tests alone are insufficient for layout, clipping, touch ergonomics, and perceived motion.

## 5. Product pillars

All future features and redesign decisions should support at least one of these pillars.

1. **Freedom of navigation** — the player chooses a destination and gives the ship an order; travel, approach, arrival, and docking are distinct states.
2. **Meaningful exploration** — planets and other objects are places with discoverable properties and multiple possible interactions, not one-off reward buttons.
3. **A capable, physical ship** — modules, power, crew, cargo, damage, range, and equipment create understandable capabilities and constraints.
4. **A living economy** — resources have sources, uses, locations, logistics, scarcity, and markets. Credits come from explicit economic activity, not unexplained passive grants.
5. **Building and expansion** — stations, outposts, industry, ships, and fleets grow from resource and infrastructure decisions.
6. **Readable simulation** — the universe communicates what is happening through clear visual and contextual feedback without requiring constant dashboard inspection.
7. **Player agency** — the player decides which opportunities to pursue. The game should not force every player into the same sequence of chores.

## 6. Confirmed and unresolved technical findings

### Confirmed from previous source inspection

- Sector travel has an authoritative `shipTravel` state and a visual requestAnimationFrame interpolation layer. The implementation report describes the architecture, but the player has still reported that travel looks instantaneous. This needs a real-browser/device investigation of duration, simulation-speed coupling, and visual scale.
- The station docking action previously inspected did not enforce physical proximity or a valid approach state. It could apply docking effects remotely and start a cooldown while the ship remained elsewhere. This is a gameplay-state correctness issue, not just a visual bug.
- The previous docking implementation did not represent a complete local navigation sequence (cruise / approach / dock / landed).
- The previous survey interaction was reported by the player to be repeatable for a fixed Research Data reward. The intended repeatability and reward rules need to be defined and tested.
- The codebase has both a broad menu directory and numerous popup/panel surfaces. Simplifying duplicate routes helped, but did not by itself solve the overall interaction model.

### Orbital movement: do not assume yet

The player noticed asteroid fields in Helios changing position. The current rendering code includes CSS orbital animation for binary-star presentation and rotating decorative rings, while asteroid belt geometry is generated from stored POI position/angle data. The available evidence does **not** yet establish that asteroid bodies are physically orbiting or that orbital positions are simulated and persisted.

Investigate separately:
- Is the asteroid belt itself moving, or only rotating decorative geometry?
- Do planets and moons change their world coordinates over simulation time?
- Are positions calculated from orbital elements or merely animated with CSS?
- Do moving objects affect navigation, mining, collision, or only presentation?

Do not advertise orbital mechanics as implemented until this is verified.

### Economy interpretation

The latest implementation report says credits change through refining, selling goods, fleet trade/bounty cycles, and faction contracts. The player has explicitly rejected free or unexplained credit generation. Fleet income must therefore be audited to ensure each credit change corresponds to a real, understandable transaction or contract result with costs, risk, cargo/stock consequences, and a clear record.

## 7. Recovery roadmap

This roadmap is deliberately ordered. Do not attempt all stages in one implementation pass.

### Stage 0 — Baseline and system inventory
- Confirm current main commit and preserve a baseline.
- Inventory every player-visible screen, menu entry, button, action, and contextual interaction.
- Map each visible action to its engine handler and state mutation.
- Classify each as working, incomplete, broken, redundant, misleading, or unverified.
- Record save/schema implications and existing tests.
- Produce a system dependency map.

**Exit condition:** We know what exists, what is real, what is broken, and what the player can actually do.

### Stage 1 — Core play experience and navigation
- Make the map the primary workspace.
- Redesign the HUD around a small set of essential signals.
- Replace the current directory-first experience with contextual, intent-based navigation.
- Make object selection and inspection consistent.
- Ensure panels are appropriately sized, scroll correctly, and do not obscure essential map context.
- Test landscape layout and touch input on the actual target device.

**Exit condition:** A player can understand where they are, what is nearby, what they can do, and how to reach the relevant controls without menu hunting.

### Stage 2 — Movement, local navigation, and docking
- Separate sector travel, system entry, local movement, approach, docking, and planetary landing.
- Enforce authoritative location/proximity requirements in engine actions.
- Show continuous, perceptible movement at all simulation speeds.
- Support cancel/reroute and clear travel status.
- Ensure cooldowns and docking effects occur only after valid arrival/docking.
- Define how ship location is represented and persisted.

**Exit condition:** The ship cannot dock, land, mine, transfer, or use a facility remotely unless a rule explicitly permits it.

### Stage 3 — Exploration as an open-ended activity
- Make planets, moons, asteroid fields, stations, and anomalies consistently inspectable.
- Show available actions based on location, equipment, discoveries, and conditions.
- Define survey stages, costs, data sources, completion, repeat rules, and one-time/diminishing rewards.
- Distinguish Research Data from physical materials and explain how each is obtained and spent.
- Make discoveries unlock meaningful opportunities rather than only log entries.

**Exit condition:** Exploring an object leads to understandable choices and lasting consequences.

### Stage 4 — Coherent ship, crew, cargo, and industry loops
- Connect ship equipment and crew skills to actual capabilities.
- Make cargo and storage location-aware and easy to transfer.
- Connect mining, refining, manufacturing, research, repair, upgrades, station services, and outpost construction through explicit resource chains.
- Make costs, timers, prerequisites, and results clear before starting an activity.

**Exit condition:** The player can plan and execute a meaningful expedition or development project from preparation through outcome.

### Stage 5 — Economy, stations, outposts, and fleet
- Audit every source and sink of credits and goods.
- Make trading, refining, fleet operations, and contracts auditable and grounded in supply, cargo, risk, and time.
- Connect station/outpost capabilities to their physical location and storage.
- Make fleet orders understandable, visible, interruptible where appropriate, and economically credible.
- Remove any passive or unexplained resource generation.

**Exit condition:** The player can build a sustainable operation through decisions rather than automatic rewards.

### Stage 6 — Polish, content, and balance
- Improve visual identity, sound, animations, transitions, object feedback, and discovery presentation.
- Tune progression, costs, time, risks, and rewards.
- Add content only where it strengthens an existing loop.
- Run full gameplay sessions and regression tests.

**Exit condition:** The game feels rewarding to play for extended sessions, not merely complete in a feature checklist.

## 8. Rules for implementation

- Do not rewrite the whole game.
- Do not add a new feature before identifying its place in a gameplay loop.
- Do not make broad UI changes without a screen inventory and target-device verification.
- Do not expose placeholder or nonfunctional actions.
- Do not claim a feature is complete because a button or data structure exists.
- Do not grant credits or resources without a defined, explainable source.
- Do not allow remote actions that violate physical location rules.
- Preserve save compatibility; if a schema change is genuinely necessary, provide a migration and tests.
- Keep changes small enough to review and test, but organize them around coherent player-facing outcomes.
- Every implementation stage must include changed files, behavior changes, tests, build results, screenshots, device checks, known limitations, and save compatibility notes.
- The implementation report must distinguish automated verification from real device testing.

## 9. Immediate next work

The next deliverable is a **Stage 0 baseline audit**, not another redesign prompt. It must contain:

1. A complete player-facing screen and navigation inventory.
2. An action-to-handler map for every visible control.
3. A system inventory with maturity status: functional, partial, placeholder, broken, or unverified.
4. A dependency map for navigation, local movement, exploration, cargo, facilities, economy, and progression.
5. A prioritized list of confirmed defects and experience problems.
6. A list of decisions that genuinely require product-owner input.

Until Stage 0 is complete, do not ask the player to choose among speculative redesigns or start a broad implementation. The player's job is to play and describe the experience. The architect's job is to translate that experience into a clear, evidence-based plan.
