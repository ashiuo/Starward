# Google AI Studio Prompt — Starward Full-Experience Prototype

You are working on **Starward**, an existing browser-based space exploration and ship-management game. Your task is to create a substantial, integrated prototype of the game described below and in the accompanying `STARWARD_VISION_AND_SYSTEMS_BLUEPRINT.md`.

## The goal

Do not treat this as a simple UI redesign. The owner wants to see and feel what Starward could become when the full design direction is brought together. Implement as much of the intended experience as is practical in the existing project, including incomplete systems. The result should be a coherent, playable prototype with connected interactions—not a collection of static mockup screens.

It is acceptable to use simplified mechanics, placeholder content, provisional values, simulated events, and incomplete systems. It is not acceptable to hide that fact, invent unapproved design as if it were final, or build disconnected controls that do nothing.

The owner wants to evaluate the atmosphere, navigation, interface, system relationships, and general feel. Optimize for a convincing end-to-end experience while preserving the existing project.

## 1. Read and inspect before changing anything

1. Inspect the complete repository structure, package scripts, current app entry points, game state, simulation logic, UI components, tests, and save/load implementation.
2. Read `Docs/STARWARD_VISION_AND_SYSTEMS_BLUEPRINT.md` and other relevant project documentation.
3. Run the existing project and inspect the current experience if your environment allows it.
4. Identify which described systems already exist, which partially exist, and which are new.
5. Identify the current save schema and any compatibility constraints.
6. Give a concise implementation plan, then proceed with the prototype. Do not stop after providing the plan.

Do not assume the repository is empty. Do not replace the app with a new unrelated demo. Do not discard working systems, existing game data, or the current visual identity without a clear reason.

## 2. Preserve the project

- Keep the existing TypeScript/Vite architecture unless inspection shows a compelling technical reason to change it.
- Reuse and extend existing components and simulation systems where appropriate.
- Keep game rules separate from rendering and UI state.
- Avoid a monolithic component or a giant rewrite.
- Preserve existing save compatibility. If the data model must change, use a safe migration/defaulting strategy and test old saves.
- Never silently reset user data. Add a clearly labeled development reset only if needed for testing.
- Keep the game bootable even if optional visual effects or unfinished systems fail.
- Do not add backend services, multiplayer, paid APIs, or external dependencies unless required by the current project and justified.
- Do not weaken existing tests or remove working functionality to make the prototype easier.

## 3. Experience and visual direction

Build a polished, atmospheric, map-first space game for mobile landscape orientation and touch interaction.

The main screen should feel like an active space environment, not a generic admin dashboard. The map is the main stage. Use contextual side panels, drawers, and overlays for selected objects and operations. Keep the spatial environment visible where practical.

Visual qualities:
- Deep-space atmosphere with stars, subtle nebulae, and layered depth.
- Clear luminous markers for discovered systems and a distinct visual treatment for unknown/fogged regions.
- A readable player-ship marker and clear selection/target feedback.
- Smooth pan/zoom and short purposeful transitions.
- Strong typography and information hierarchy.
- Refined, restrained effects; do not sacrifice responsiveness.
- Pixel-art or polished 2D styling may be used. Pixel art has been considered, but is not a mandatory final decision. Choose a coherent visual language and apply it consistently.

Design for touch first. Do not rely on hover. Make controls comfortable to tap. Disabled actions must explain why they are disabled. The interface should remain readable on a phone in landscape orientation.

## 4. Required integrated gameplay slice

Aim to implement the following connected flow. If a feature is too large, implement a simplified functional version and clearly identify what remains simulated or stubbed.

### A. Sector map and discovery

- Start the player in a sector named **Vepster Basin**.
- Vepster Basin is a sector, not a solar system.
- Generate a compact sector with variable-feeling spatial distribution: clusters, isolated systems, dense and sparse areas. No visible sector boundary wall.
- On entry, show the current/starting solar system. Other systems begin hidden.
- Show undiscovered space with fog/obscuration; discovered systems appear as luminous points with names.
- Implement passive scanning that gradually discovers nearby systems while the player remains in the sector.
- Implement a manual active scan that accelerates discovery and can reach farther based on scanner range/power.
- Scanner range and power must be separate attributes and visible in ship/module information.
- Discovery state and revealed names must persist when leaving and returning.
- Use deterministic seeded generation or saved generated data so the map does not reroll unexpectedly.

### B. Solar-system generation and inspection

- Separate undiscovered, discovered, and entered states.
- Discovering a system reveals its location and name, not necessarily its full contents.
- Generate detailed system contents on first entry and save them permanently.
- Support single, binary, ternary, and black-hole central configurations in the data model; the prototype may use a limited set.
- Generate planets, optional moons, optional asteroid belts, stations, and ship traffic where appropriate.
- Make moons independently selectable destinations.
- Full orbital simulation is not required; objects can be arranged as a clear navigation visualization.
- On revisit, load the same generated system.

### C. Warp navigation

- Allow selection of discovered systems as destinations.
- Calculate and display distance in light-years.
- Enforce maximum warp range. Out-of-range destinations are visibly disabled and explain that a warp upgrade is required.
- Do not allow arbitrary warp selection into fog or undiscovered space.
- Include inter-sector discovery as a prototype: scanning near a sector's outer region can reveal a neighboring sector marker, but not its internal systems.
- Warp drive is required to travel between sectors.
- Include a short warp departure/transition/arrival animation. It should be brief and skippable or otherwise not obstructive.
- Do not invent a simulated travel duration unless the existing game already has one.
- Expose warp maximum range, charge efficiency, and energy efficiency as separate attributes.

### D. Ship systems and power management

Build one shared ship power network:
- One reactor per ship.
- Reactor generation capacity.
- Distributor delivery capacity.
- Reserve storage capacity.
- Modules draw from the shared network: engines, scanner, shields, weapons, life support, warp drive, cargo, and other installed modules.

Implement automatic load shedding:
- If available generation/distribution cannot satisfy demand, automatically disable lower-priority systems.
- Life support and shields should be treated as high importance; cargo systems are lower priority.
- Use preset profiles: Balanced, Combat, Exploration, Emergency.
- Allow the player to switch profiles at any time and save at least one custom profile if practical.
- Profiles determine priority; the distributor applies it.
- Show total generation, demand, distributor capacity, reserve level, active modules, disabled modules, and the reason for each shutdown.
- When power returns, automatically reactivate modules according to the active profile.

Reactor damage should reduce production progressively. Critical damage can shut down the reactor; reserve temporarily supports essential systems and the distributor sheds lower-priority loads as reserve declines. Repairs restore operation and the reactor restarts automatically.

Reactor upgrades should be modular (output, efficiency, reliability). During a reactor upgrade, the reactor is offline and the ship relies on reserve. Keep this behavior understandable in the UI.

### E. Facilities and module upgrades

- Include at least one ordinary engineering facility and one advanced/specialized facility, even if the difference is represented by capability tags.
- Facilities have broad upgrade capabilities, not one unique facility per attribute.
- Show available upgrades and unavailable upgrades with requirements.
- Requirements may include materials, components, credits, time, prerequisite levels/technology, and facility capabilities.
- Include at least one functional ship-module upgrade from start to completion.
- Reuse the activity/timer system for repairs, research, manufacturing, processing, construction, and upgrades where feasible.
- Make it clear that some upgrades can be done at ordinary facilities while advanced ones need suitable facilities.

### F. Simulation clock and calendar

Implement player-controlled simulation speed:
- Pause, 1×, 2×, 4×, 8×.
- Activities progress according to simulation speed.
- Time continues while the player changes screens.

Calendar structure:
- Cycle = one in-game day.
- Period = 28 Cycles.
- Year = 12 Periods = 336 Cycles.
- Seven-Cycle week is a secondary reference; weekday names are not finalized.
- One Cycle = 30 real-world minutes at 1×.
- One Cycle contains 20 hours; each hour has 100 minutes; each minute has 100 seconds.
- Show a compact clock on the main interface and an expanded calendar/activity panel.
- Example compact format: `Y001 · P03 · C018 · 12:45:30` plus current speed/pause state.

Offline progress:
- Time progresses while the game is closed based on real elapsed time, independent of the selected in-game speed.
- Apply a cap; 24 real-world hours is a provisional starting value, not a permanent design law.
- On return, show a summary of completed and still-running activities.
- Device notifications may be represented by in-app preferences/placeholders if the browser environment cannot support real notifications.

### G. Activity scheduling and resource reservations

- Allow the player to schedule an activity for a future date/time or condition.
- Reserve required materials immediately when scheduling. Reserved materials remain physically present but cannot be used elsewhere.
- When the activity starts, remove its materials from inventory and charge credits.
- If cancelled before start, return reserved materials.
- If the required facility is unavailable at scheduled start, cancel and return the reserved materials.
- The behavior when a scheduled start occurs while the player is offline is unresolved. Choose a reversible prototype assumption, expose it clearly, and document it.
- Distinguish available, reserved, and consumed quantities throughout the UI.

### H. Event and alert system

Three severity levels:
- Critical: automatically pause simulation.
- Important: prominent alert; simulation continues.
- Routine: event log only.

Severity is contextual. For example, a power issue becomes critical if life support is threatened.

- Group simultaneous critical events into one panel, ordered by urgency.
- Let the player inspect/acknowledge events and resume after handling critical issues.
- Keep a chronological event history with filters for severity, date, and category.
- Include major activity completions and relevant player actions.
- Add a development/test action to trigger sample events so the owner can inspect the behavior.

### I. Physical cargo and storage

Do not implement a global shared inventory. Storage belongs to a location.

Storage types:
- Ship cargo.
- Station storage.
- Planetary outpost storage.
- Other ships' cargo.

Ship cargo:
- Every ship has a capacity.
- Cargo modules increase capacity.
- Different ships can have different capacities.
- Cargo capacity limits collection.

Station storage:
- Each station has independent storage.
- When docked, the player can inspect station inventory and transfer goods between ship and station.
- Station resources can support local services/activities, but cannot directly supply a ship upgrade. Transfer them into ship cargo first.

Outposts:
- Outposts can install cargo modules to increase storage.
- Outpost resources support local construction, processing, and manufacturing.
- Resources remain at the outpost until physically transported.
- Planet resources can be collected directly into ship cargo if there is capacity, or deposited into outpost storage if available.

Cargo rules:
- All cargo modules are general-purpose.
- Capacity is storage volume/slots only; no weight system.
- All materials consume capacity.
- Reserved materials cannot be transferred.

Cargo transfer UI:
- Show source and destination inventories side by side.
- Support ship ↔ station while docked.
- Support ship ↔ ship when nearby/in transfer range, or when both are docked at the same compatible station.
- Select item/quantity or transfer all eligible items.
- Show available and reserved quantities.
- Prevent transfers that exceed destination capacity.
- Update both inventories immediately.
- Transfers are instantaneous and consume no simulation time.

Automation:
- Cargo drones/vehicles may eventually move resources between outposts and ships.
- For this prototype, a small placeholder or concept panel is enough. Do not create a large autonomous logistics system without a separate design.

### J. Planetary exploration and outposts

- Allow the player to select planets and moons.
- Include a simple exploration/landing or inspection interaction.
- Include at least one outpost prototype with expandable cargo-module capacity.
- Demonstrate local storage and the fact that materials must be physically transported to another location.
- Scanning/investigation can reveal points of interest and facilities.
- Do not pretend the full planetary exploration or outpost progression design is finalized.

### K. Crew and older progression systems

Earlier project discussions also referenced crew/fleet assignment, flexible assignment teams, selectable perk evolution, assets such as stations/hubs/planets/finite asteroids, Stardust generation, infrastructure upgrades, milestone jumps, and rare Dark Matter/meta-progression. These may be part of the existing game or an earlier iteration.

Inspect the code and current game before changing these systems. Preserve working features and save data. Do not silently remove or merge them with the newer exploration/ship-management direction. If they exist, keep them functioning and add a concise in-game prototype note or design note explaining any conflict that needs owner review. Crew and automation are distinct concepts; do not assume they are interchangeable.

## 5. Handling incomplete design

The blueprint contains confirmed decisions and unresolved questions. Follow these rules:

1. Confirmed decisions should be implemented as described.
2. Unresolved mechanics may use simple provisional rules to make the prototype playable.
3. Keep provisional values centralized in configuration/data, not scattered through UI code.
4. Label provisional assumptions in comments and in a short `Docs/PROTOTYPE_ASSUMPTIONS.md` file.
5. Do not invent a detailed economy or progression balance during this pass. Reuse existing systems or use clearly temporary sample values.
6. Do not build elaborate lore. Lore/worldbuilding is a separate effort.
7. Do not let an incomplete subsystem block the rest of the prototype. Use a functional placeholder with a clear boundary.
8. Never make an unimplemented control look functional. Either make it work, disable it with an explanation, or label it as a preview.

## 6. Suggested implementation order

Work in this order, adapting to the existing architecture:

**Phase 1 — Foundation and main experience**
- Keep the existing app and save system working.
- Create the map-first landscape interface and navigation context.
- Add compact clock, ship status, contextual object panels, and a coherent visual style.

**Phase 2 — Exploration loop**
- Sector generation and fog.
- Passive/active scanning and persistent discovery.
- System entry and deterministic saved system generation.
- Destination selection, range checks, and warp transition.

**Phase 3 — Ship systems**
- Reactor, distributor, reserve, module demands.
- Priority profiles and automatic load shedding/restoration.
- Damage and repair behavior.

**Phase 4 — Physical logistics**
- Separate ship, station, and outpost inventories.
- Capacity rules and cargo modules.
- Cargo transfer UI and validation.

**Phase 5 — Activities and time**
- Shared timer/activity model.
- Facility capability and module upgrades.
- Calendar, speed controls, scheduling, resource reservation.
- Offline progress and return summary.

**Phase 6 — Events and planetary content**
- Severity-aware event system and history.
- Planet/moon inspection, simple outpost, facility discovery.
- Crew/automation integration points and optional logistics preview.

Do not stop at phase 1. The owner wants to see the overall direction. If time or context is limited, implement a coherent representative slice of every major system, with functional links between them, then report what is incomplete.

## 7. Quality requirements

- The game must launch and remain playable.
- No dead buttons or fake controls.
- No accidental data loss.
- No broken existing save files.
- No obvious mobile landscape overflow or inaccessible panels.
- No blocking animation delays.
- No console errors during the normal main flow.
- Simulation rules should be testable independently from UI.
- Add/update tests for discovery persistence, system generation persistence, warp-range validation, load shedding, inventory capacity, reservation/transfer rules, activity completion, and save migration where applicable.
- Keep performance reasonable with a compact generated universe.

## 8. Required deliverables

When finished, provide:

1. A working integrated prototype in the existing repository.
2. A concise summary of the experience and how to test the main loop.
3. `Docs/PROTOTYPE_ASSUMPTIONS.md` listing every provisional value/behavior and unresolved design choice used.
4. A system status table: implemented, simplified/simulated, placeholder, not implemented.
5. Tests run and results.
6. Any save-schema changes and compatibility strategy.
7. Screenshots or a short walkthrough if your environment supports them.

Do not claim a feature is complete merely because a screen exists. State whether the underlying behavior works.

## 9. Final instruction

Build the most convincing integrated Starward prototype you can within the existing project's constraints. The objective is to let the owner explore the intended game, move through its systems, operate the ship, discover locations, transfer cargo, start activities, and feel the simulation—even where some mechanics are simplified or incomplete.

Make reasonable reversible assumptions. Preserve what already works. Document what you had to approximate. Do not stop at a redesign proposal: implement the prototype.
