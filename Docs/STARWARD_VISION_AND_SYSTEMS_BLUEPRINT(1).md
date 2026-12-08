# STARWARD — Vision and Systems Blueprint

**Document purpose:** Current product vision, design decisions, system relationships, and open questions for Starward. This is the primary design reference for prototyping and future implementation.

**Status:** Living specification. Confirmed decisions are distinguished from provisional prototype behavior and unresolved design questions. The document is not permission to discard working code or rewrite the project without inspection.

---

## 1. Product vision

Starward is a browser-based, mobile-first space exploration and ship-management game. The player explores a procedurally generated universe, discovers sectors and solar systems, travels between destinations, develops and upgrades ships, manages power and physical cargo, discovers facilities, and schedules long-running activities.

The intended experience combines:

- The wonder of exploring an unknown universe.
- A map-first, spatial interface that makes navigation feel like looking into space rather than using a stack of menus.
- Meaningful ship configuration and system interdependence.
- Physical logistics: resources exist somewhere and must be transported where they are needed.
- A persistent simulation with controllable time, scheduled work, and events that can require attention.
- A gradual discovery loop in which the player learns about places before committing to travel or investment.

The player should not need to micromanage every ship subsystem. The game should automate routine power allocation and clearly explain important consequences. Complexity should come from planning, exploration, logistics, and trade-offs—not repetitive toggling.

## 2. Product and technical constraints

- Existing project: `ashiuo/Starward`, TypeScript/Vite browser game.
- Preserve the existing project structure, game logic, save compatibility, and working features wherever possible.
- Existing repository documentation identifies local IndexedDB saves and code under `src/scripts`, `src/ui`, `tests`, and `Docs`. Verify the current repository before relying on these paths.
- Mobile-first; landscape orientation; touch-first interaction. Desktop is not a current design target, but responsive behavior should not be needlessly broken.
- A single immersive game environment is preferred over a conventional multi-page administration dashboard.
- Use a modular implementation that can be developed incrementally. Keep simulation rules separate from rendering and UI state.
- The interface must remain usable if optional systems fail. Essential startup and save loading must not depend on nonessential visual effects or optional features.
- Validate loaded saves and provide safe fallbacks. Do not silently destroy or reset existing player data.
- Test after changes. Add focused tests for simulation rules and save behavior.
- Do not introduce multiplayer, server infrastructure, or external services unless the existing project already requires them or the owner explicitly approves them.

## 3. Core experience and navigation model

The main environment is a navigable space map. The player moves between layers of scale:

1. Sector map — discover and navigate regions of space.
2. Solar-system map — inspect a generated system and select stars, planets, moons, stations, and other destinations.
3. Local destination view — interact with a station, planet, moon, outpost, or ship as appropriate.
4. Ship and operations panels — manage modules, power, cargo, upgrades, activities, and events without losing spatial context.

Use contextual lateral panels, drawers, overlays, or compact popovers rather than permanently occupying the screen with many unrelated controls. Keep the map visible where practical. Transitions should be smooth and purposeful, not decorative delays that obstruct play.

The main screen should prioritize:

- The current spatial environment.
- The player's ship and current location.
- A compact simulation clock and speed control.
- Important ship condition/power status.
- Clear contextual actions for the selected object.
- Alerts only when they matter.

The exact visual style is not fully locked. A pixel-art direction has been discussed because it can leave room for the interface, but the final art treatment remains open. The desired result should feel refined, atmospheric, readable, and responsive. Do not assume that pixel art means crude or low-quality UI.

## 4. Universe structure: sectors

### 4.1 Sector model

- Vepster Basin is a **sector**, not a solar system.
- Sectors are procedurally generated.
- Sector dimensions are variable, not fixed.
- System distribution is mixed: clusters, isolated systems, dense regions, and sparse regions.
- Sector boundaries are invisible. A sector has internal generation/navigation limits, but there is no visible wall or drawn boundary edge.
- Exact sector dimensions and maximum system counts are not finalized.

### 4.2 Sector map presentation

The sector map should feel like looking into deep space while remaining a useful navigation instrument. It may include:

- Deep-space background, stars, and subtle nebulae.
- Luminous markers for discovered systems.
- Fog or obscured regions for undiscovered space.
- Subtle coordinates or spatial references.
- Distance information when a destination is selected.
- Scanning pulses and discovery effects.
- Smooth pan and zoom.

When a sector is first entered, the player sees the current/starting solar system. Other systems are initially hidden.

### 4.3 Scanning and discovery

Both passive and active scanning exist and contribute to the same persistent discovery state.

**Passive scanning**
- Operates automatically while the player is in a sector.
- Gradually discovers nearby systems.

**Active scanning**
- Initiated manually by the player.
- Accelerates discovery and may reveal farther systems depending on scanner capabilities.

Scanner capabilities include at least:
- **Range:** how far into the sector systems can be detected.
- **Power:** discovery speed and effectiveness, including detection of distant systems.

Scanner upgrades can improve range and power. Depending on scanner capabilities, a scan may reveal more than one system; two or three systems were discussed as illustrative outcomes, not fixed output guarantees.

When a system is discovered, its location and generated/revealed name become visible. Undiscovered space remains obscured. Discovery progress and known systems persist when the player leaves and later returns.

Unresolved: scan duration, cooldowns, energy/time costs, passive scanning while away, scan visualization/coverage shape, and environmental interference. Prototype these with clearly marked provisional values.

## 5. Discovery, generation, and system states

Keep these concepts separate:

1. **Undiscovered:** hidden by sector fog; no known name or destination information.
2. **Discovered:** location and generated name are known; detailed astronomical contents have not necessarily been generated; it may still be out of warp range.
3. **Entered:** the player visits for the first time; detailed system structure is generated and saved.

Sector layout and solar-system locations are generated as part of sector generation. The system name is generated or revealed on discovery. Detailed solar-system generation happens on first entry, avoiding unnecessary generation of systems the player never visits.

Detailed generation includes star configuration, planets, moons, asteroid belts, and other astronomical characteristics. Once generated, the fundamental structure persists. Revisiting must load the same system rather than reroll it.

## 6. Solar systems and destinations

Possible central configurations:
- Single star.
- Binary stars.
- Ternary stars.
- Black-hole system.

These are system configurations, not sector types. A system may contain a variable number and type of planets, zero or more moons, optional asteroid belts, stations on suitable planets or moons, and ship traffic.

Moons are independently selectable destinations, not decorative objects. Planetary and moon positions are a visual/navigation representation; full orbital simulation is not required.

Unresolved: star classes, probabilities, planet/moon counts, special black-hole behavior, and exact station suitability rules. Use a modest, data-driven set of provisional generation rules for the prototype.

## 7. Warp navigation and travel

### 7.1 Inter-system travel

- Warp drive supports travel between solar systems and between sectors.
- Selecting a discovered system calculates distance from the current system.
- Display distance in light-years (LY).
- Warp drive has a maximum jump range.
- A discovered destination outside current range is visibly disabled/greyed out, with an explanation that a warp-drive upgrade is required.
- The player cannot select arbitrary points inside sector fog and warp to them.
- The player may need to travel closer to discovered systems to reach farther destinations.

### 7.2 Inter-sector discovery

- Scanning near/exploring the outer region of a sector can detect neighboring sectors.
- Neighboring sectors may be detected before the player owns a warp drive.
- Warp drive is required to travel between sectors.
- Detection reveals the existence and possibly approximate location of a neighboring sector; it does not reveal that sector's internal systems automatically.
- When initiating a sector warp pulse, show the current location and a separate luminous selectable destination point.
- Warp range determines which sector destinations are reachable.

### 7.3 Warp animation and upgrades

The player selects a valid destination, initiates the warp pulse, sees a short departure/warp transition, then the destination map loads and the ship arrives. The animation should feel exciting but must not create an unnecessary wait. A visual transition does not establish a simulated travel duration.

Warp drive attributes:
- Maximum range — maximum distance per jump.
- Charge efficiency — how quickly a warp pulse becomes ready.
- Energy efficiency — energy consumed per jump.

Unresolved: route geometry, hazards, actual travel-time simulation, charge timing, exact-range behavior, and sector-to-sector distance rules. Do not invent complex route mechanics for the first prototype.

## 8. Ship architecture and power management

### 8.1 Shared energy system

Each ship has one reactor and one shared energy system. The reactor generates energy; excess energy is stored in the ship's reserve. A distributor delivers available power to ship modules.

Systems supplied by the shared network include:
- Engines.
- Scanners.
- Shields.
- Weapons.
- Life support.
- Warp drive.
- Cargo systems and other installed modules where applicable.

The player buys/installs a reactor capable of powering the ship and a distributor that supplies modules. The player should not manually switch every module on and off.

### 8.2 Three independent power specifications

Keep these distinct:
1. **Reactor generation capacity:** how much power the reactor can produce.
2. **Distributor delivery capacity:** how much power can be delivered to modules at once.
3. **Reserve storage capacity:** how much excess energy can be stored for later use.

A ship can have sufficient reactor generation but an undersized distributor, or a capable distributor but insufficient generation/reserve. Communicate the actual bottleneck.

### 8.3 Automatic load shedding and priority profiles

If demand exceeds available generation or distributor capacity, the distributor automatically disables lower-priority systems until demand fits. Life support and shields are more important than cargo systems; this is an example of relative importance, not a finalized full ordering.

The game assigns sensible default priorities. The player customizes priority through preset profiles, not by manually ranking every module:
- Balanced.
- Combat.
- Exploration.
- Emergency.
- Player-created and saved custom profiles.

Profiles determine priority; the distributor executes them. Players can switch profiles at any time. UI must identify insufficient capacity, show which modules are disabled, and explain why.

### 8.4 Reserve and restoration behavior

- Excess reactor energy is stored in the ship's reserve.
- If reserve is empty or reactor output is insufficient, the distributor automatically disables the lowest-priority systems until demand fits available power.
- When power returns, disabled modules automatically reactivate according to the active priority profile.
- There is one reactor per ship. It can be upgraded or replaced; ships do not stack multiple reactors.

### 8.5 Reactor damage and upgrades

Reactor damage progressively reduces power production. Severe damage can cause shortages and load shedding. Critical reactor damage causes complete shutdown. The reserve temporarily powers essential systems; as reserve declines, the distributor sheds lower-priority systems. Reactor repair is required before normal generation resumes. After repair, the reactor restarts automatically.

Reactor upgrades are modular: power output, efficiency, and reliability can be improved independently. During a reactor upgrade, the reactor is offline. The ship relies on stored energy; the distributor maintains essential systems and sheds lower-priority systems if needed. On completion, the reactor restarts automatically and modules restore according to the active profile.

The same upgrade framework applies to other ship modules, not only reactors.

## 9. Facilities, upgrades, and activities

### 9.1 Facility model

Not every upgrade requires travel to a specialized facility. Some common upgrades are available at ordinary facilities. Advanced or rare upgrades may require specialized facilities. Facilities have broad capabilities rather than one unique facility per individual attribute.

Possible facility locations include engineering stations and certain planetary installations discovered through scanning/investigation. Facility capabilities determine which upgrades it can perform.

Facilities should display upgrades even when the player has not unlocked them or cannot currently afford them, including their requirements. This makes future goals visible.

### 9.2 Upgrade requirements and process

Requirements may include:
- Specific materials and components.
- Credits.
- Construction/upgrade time.
- Prerequisite technologies or upgrade levels.
- Suitable facility capabilities.

General flow: inspect requirements → verify resources and facility → start activity → reserve/consume resources according to the activity rules → timer progresses → activity completes and applies the result.

### 9.3 Shared activity framework

A shared timer/activity system should support:
- Ship-module upgrades.
- Repairs.
- Research.
- Manufacturing.
- Ship construction.
- Resource processing.
- Station and outpost construction.

Timers continue while the player changes screens. Activity progress is affected by simulation speed. Offline progression is defined in the time section.

## 10. Simulation time, offline progress, and events

### 10.1 Player-controlled simulation speed

Controls:
- Pause.
- 1×.
- 2×.
- 4×.
- 8×.

These control simulation activities such as construction, upgrades, research, manufacturing, repairs, processing, and other timed work.

### 10.2 Offline progression

Time continues while the game is closed. Offline progress uses real-world elapsed time and is independent of the in-game speed setting. Offline progression is capped. A 24-real-hour cap was proposed as an initial baseline; retain it as a provisional setting until confirmed through playtesting.

On return, calculate elapsed real-world time within the cap. Activities that completed remain completed; unfinished activities resume from their progressed state. Provide a return summary and optional device notifications when offline activities finish. Notification preferences can be configured by activity category. When the game is open, completion alerts should be nonintrusive.

### 10.3 Event severity and pause behavior

Three severity levels:
- **Critical:** automatically pauses simulation and alerts the player.
- **Important:** prominent notification; simulation continues.
- **Routine:** event-log entry.

Severity is context-sensitive. For example, low energy is critical if life support is threatened, but may be only important when nonessential cargo equipment is affected.

Multiple critical events pause once and are grouped in one panel, ordered by urgency/severity. The player inspects and resolves them, then resumes when ready.

### 10.4 Event history

Maintain a chronological history of critical, important, and routine events, including acknowledgments, relevant player actions, and major completion records. Filters should include severity, date, and category (ship, economy, research, construction, exploration, and others as implemented).

## 11. Starward calendar

The game uses a fictional calendar with a familiar structure and fictional names, but no lore explanation is required in this implementation phase.

Confirmed structure:
- One **Cycle** = one complete in-game day.
- One **Period** = 28 Cycles.
- One **Year** = 12 Periods = 336 Cycles.
- A seven-Cycle week exists as a secondary reference; weekday names/terminology are unresolved.
- One Cycle lasts 30 real-world minutes at 1×.
- One Cycle contains 20 hours.
- Each hour contains 100 minutes; each minute contains 100 seconds.

Derived at 1×:
- One Starward hour = 90 real-world seconds.
- One Starward minute = 0.9 real-world seconds.
- One Starward second = 0.009 real-world seconds.
- One Period = 14 real-world hours.
- One Year = 168 real-world hours = 7 real-world days.

Compact clock on the main interface, expandable to a full calendar panel. Example format: `Y001 · P03 · C018 · 12:45:30`. Show current speed or paused state. Expanded view can show the date/time, year/period overview, seven-cycle week, upcoming scheduled activities, estimated completion times, historical dates, and completed events.

Players can schedule activities to begin automatically at a future date or when conditions are met.

### 11.1 Scheduled activity resource rules

- Required resources are reserved immediately when an activity is scheduled.
- Reserved resources remain physically present but cannot be used elsewhere.
- When the activity starts, resources are removed from inventory; credits are charged at start.
- If the activity is cancelled before starting, reserved resources are returned.
- If the required facility is unavailable when the scheduled start time arrives, cancel the activity and return reserved resources.
- It is not yet decided whether an activity whose start time arrives while the player is offline should execute automatically or wait for the player's return. Prototype this as a clearly visible configurable/assumed behavior; do not silently lock it as final.

Inventory states must distinguish available, reserved, and consumed/started quantities.

## 12. Physical inventory and cargo logistics

### 12.1 No global shared inventory

Storage belongs to its physical location. There is no automatic shared inventory and no teleporting resources. Each location maintains its own inventory and capacity.

Storage locations:
1. Ship cargo.
2. Station storage.
3. Planetary outpost storage.
4. Other ships' cargo.

### 12.2 Ship cargo

- Every ship has cargo capacity.
- Cargo modules increase capacity.
- Different ships may have different capacities.
- Materials physically belong to the ship's inventory.
- Cargo capacity limits collection during exploration/mining.

### 12.3 Station storage

Stations have independent cargo storage. When docked, the player can inspect station inventory, transfer goods between ship and station, store materials, and retrieve them.

Station-stored resources can support station-local activities/services. However, station inventory cannot directly supply a ship upgrade: materials must first be physically transferred into the ship's cargo.

### 12.4 Outpost storage

- Planetary outposts can install cargo modules.
- Each module adds storage capacity; outposts can expand storage as they grow.
- Different outposts may store different resources.
- Outpost storage supports local construction, processing, and manufacturing.
- Resources remain at the outpost until physically transferred/transported.
- Planet resource collection may go directly into ship cargo if capacity is available, or into outpost storage if available.

### 12.5 Cargo module rules

- All cargo modules provide general-purpose storage; no category-specific cargo modules are required.
- Cargo uses storage capacity only. There are no weight limits.
- All materials consume cargo capacity according to their storage-size value. Exact item sizes remain to be designed.

### 12.6 Cargo transfers

A cargo-management interface should show source and destination inventories side by side. It supports:
- Ship ↔ station transfers while docked.
- Ship ↔ ship transfers when ships are physically nearby/within transfer range.
- Ship ↔ ship transfers when both ships are docked at the same station or compatible docking facility.
- Individual item selection, quantity entry, and transfer-all for eligible cargo.
- Display of available and reserved quantities.
- Destination-capacity validation.
- Immediate inventory updates on both sides.

Transfers are instantaneous and consume no simulation time. Reserved materials cannot be transferred. No automatic inventory sharing occurs.

### 12.7 Future logistics automation

Cargo drones or vehicles may eventually transport resources between outposts and ships. The user agreed automation can be part of the game, but detailed rules are not yet designed. For the prototype, show the concept as an optional future-facing system or a minimal placeholder; do not build a complex autonomous logistics simulation without a separate design pass.

## 13. Exploration and locations beyond the sector map

The player may explore planets and moons, establish outposts, discover points of interest, and identify facilities. Scanning/investigation can reveal installations and locations. Outposts provide local storage and can support construction, processing, and manufacturing.

Exact planet exploration mechanics, landing flow, outpost construction tree, resource extraction, station ownership, and point-of-interest interaction are not fully specified. Implement only enough to demonstrate the intended loop and mark assumptions clearly.

## 14. Crew and automation

Crew and automation have been identified as separate concepts in earlier design work. Flexible assignment teams and selectable perk evolution have also been discussed. The exact crew role model, assignment rules, progression, and relationship to the current ship/facility design need reconciliation with the existing implementation before a full mechanic is locked.

Do not invent a detailed crew economy or replace working crew behavior. If crew is already present, preserve it and expose a coherent prototype integration point. If not, use a lightweight placeholder and list the missing design decisions.

## 15. Interface and interaction principles

- Mobile-first landscape orientation; touch-first controls.
- Map-first, immersive space environment.
- Contextual panels and overlays; avoid a crowded permanent HUD.
- Smooth, purposeful transitions and clear interaction feedback.
- Strong hierarchy between navigation, selected-object details, ship status, and operations.
- Important state should be understandable at a glance: destination reachability, scanner progress, power shortage, disabled modules, cargo capacity, reserved resources, activity progress, and alert severity.
- Use concise labels and clear explanations. Disabled actions must explain why they are unavailable.
- Keep touch targets comfortable and avoid hover-only interactions.
- Avoid excessive animation that harms responsiveness or obscures information.
- Pixel-art visuals are a considered direction, not a final mandatory constraint. A refined 2D presentation is acceptable if it better supports clarity and atmosphere.

## 16. Prototype philosophy

The next prototype should demonstrate the whole intended experience, not merely a static UI redesign. It may use simplified rules, placeholder values, seeded content, simulated outcomes, and incomplete subsystems, provided the boundaries are explicit.

Prioritize an end-to-end playable slice:
1. Enter a sector and see the current system.
2. Scan and discover additional systems.
3. Select a discovered destination and see distance/range eligibility.
4. Warp to a reachable system with a short transition.
5. Enter a system and inspect generated astronomical objects.
6. Dock at a station and manage physical cargo.
7. Transfer cargo between ship and station, respecting capacity/reservations.
8. Inspect ship modules and power status; switch power profiles and observe automatic load shedding.
9. Discover/use a facility and start a module upgrade with requirements and a timer.
10. Control simulation speed and inspect the calendar/activity queue.
11. Trigger or simulate events and inspect severity handling/history.
12. Visit a planet/moon and demonstrate outpost storage as a prototype if feasible.

Use a compact, coherent sample universe rather than attempting unlimited content. A working vertical slice is more valuable than many disconnected screens.

## 17. Open decisions and provisional assumptions

These are not finalized and must remain easy to change:

- Exact sector dimensions and system counts.
- Scan rates, costs, cooldowns, passive scanning while away, and interference.
- Star classes and generation probabilities; planet/moon counts; black-hole behavior.
- Warp route geometry, travel-time simulation, hazards, charge rules, and exact range behavior.
- Full module power demand values and complete default priority ordering.
- Reactor/distributor/reserve numeric balancing.
- Upgrade recipes, facility tiers, costs, and durations.
- Offline progression cap (24 hours is a provisional baseline).
- Scheduled activities when their start time arrives while the player is offline.
- Weekday names and calendar terminology beyond Cycle, Period, and Year.
- Material storage sizes and exact cargo capacity units.
- Detailed outpost, resource extraction, and logistics automation rules.
- Crew roles, assignments, perks, and progression integration.
- Economy and progression balancing. Do not invent a detailed economy during this design/prototype pass; use only existing implemented data or obvious temporary placeholders.

For each provisional choice, keep values centralized/configurable and label the assumption in code or a design note.

## 18. Earlier concepts requiring reconciliation

Earlier Starward discussions also included an incremental progression loop involving Stardust generation, infrastructure upgrades, scanning, crew/fleet assignment, assets such as stations/hubs/planets/finite asteroids, milestone jumps, and rare Dark Matter as a persistent meta-progression resource. Ideas included retaining unspent Dark Matter/cards/unlocks and permanent crew growth across a reset while resetting temporary levels/dimension upgrades, plus flexible assignment teams and selectable perk evolution.

These earlier concepts may describe existing gameplay or a prior direction. Before changing or removing any of them, inspect the current game and existing save data. Preserve working mechanics unless the owner explicitly approves replacing them. Do not silently merge conflicting progression models. If these concepts are still present, expose the relationship between them and the newer exploration/ship-management direction as an explicit design question in the prototype notes.

## 19. Authority and workflow

- This blueprint records design direction; it is not blanket authorization for a destructive rewrite.
- Inspect the repository and running game before implementation.
- Preserve existing features and save compatibility.
- Build the prototype in coherent, testable increments, but deliver a complete integrated attempt rather than stopping after a mockup.
- Where design is incomplete, prototype a reversible, configurable assumption and document it.
- Do not turn unanswered questions into permanent architecture.
- Report what is implemented, simulated, stubbed, or still missing.
- The owner will judge the resulting look, feel, and gameplay before the next refinement pass.
