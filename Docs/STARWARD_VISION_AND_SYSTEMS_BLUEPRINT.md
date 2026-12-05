Starward — Vision and Systems Blueprint

Status: Living design reference
Repository: "ashiuo/Starward"
Baseline: Existing GitHub build on "main". Task 001 — Save System Reliability and Data Protection — is complete and browser-tested.

Purpose: Define Starward's intended identity, connected gameplay systems, architectural direction, and development principles. This is a vision and planning document, not authorization for a large implementation or rewrite.

---

1. The vision

Starward is a space exploration and operations game. The player is simultaneously:

- A captain: travels, explores, makes decisions, and directs important operations.
- An entrepreneur: trades, acquires ships, develops industrial capacity, and operates stations.
- A commander: recruits and develops crew, assigns specialists, manages ships and fleets, and directs expeditions.

All three roles matter. No single activity should dominate the game.

The player gradually builds an interstellar presence by discovering places, taking risks, moving goods, developing technology, operating ships, and establishing infrastructure.

The universe should feel like a connected place with opportunities and consequences—not a collection of unrelated menus and reward timers.

Core gameplay promise

A meaningful activity should provide:

1. A place, target, or situation to engage with.
2. A choice about how to approach it.
3. A cost, risk, limitation, or opportunity.
4. A result that changes the player's options.
5. A connection to at least one other game system.

Design rule: New gameplay should expand the universe, not merely add another menu or currency bar.

---

2. Design principles

1. Preserve Starward's identity. Exploration, discovery, the sector map, and the system map remain central.
2. Build on the preferred current build. Improve existing systems; do not replace the game with a different concept.
3. Balance the three player roles: captain, entrepreneur, and commander.
4. Connect systems. Major features should interact with at least two other pillars wherever practical.
5. Make places useful. Systems, planets, stations, asteroid belts, and POIs should offer distinct activities.
6. Make resources meaningful. Credits, physical materials, and scientific data have different purposes.
7. Keep simulation understandable. The economy should feel alive without requiring a complicated economic simulator.
8. Prefer decisions over waiting. Expeditions should generate discoveries, choices, events, and opportunities while underway.
9. Use procedural generation with authored structure. Generated content should be varied but coherent and rewarding.
10. Expand incrementally. Each implementation task must be narrow, testable, and compatible with existing saves unless a migration is explicitly planned.

---

3. Existing foundations to preserve and evaluate

The current codebase already contains useful concepts. These are observations from the repository, not claims that every system is complete or balanced.

Existing foundation| Current concepts| Direction
Sector map| Sectors, nodes, edges, revealed/charted state, risk and reward| Preserve as strategic navigation and discovery layer
System map| Stars, orbital POIs, planets, bases, asteroid belts, deposits and encounters| Preserve and make POIs more interactive
Stations and hubs| Station specialties, levels, claims, warehouses, markets, planet hubs and outposts| Evolve into functional places
Economy| Goods catalog, local market stock, production/consumption profiles, factions and economy heat| Develop into a manageable inter-system economy
Crew| Roles, ranks, traits, XP, morale and assignments| Give specialists meaningful responsibilities
Ships| Hull and system upgrades, cargo, mining, scanner, drive, hardpoints and quarters| Evolve toward owned ships with roles and operations
Fleet| Several vessel classes and trade, bounty, and exploration orders| Evolve toward purposeful ship operations
Missions| Timed crew/probe missions with sector/system scope| Extend into richer expeditions and generated events
Research-like progression| Scientific data rewards, research stations and data costs| Clarify and deepen as a dedicated research system
Persistence| Versioned save state and IndexedDB storage| Preserve save safety as systems expand

The current game uses Credits, Data, Dark Matter, and physical goods such as Ferronium, Rarium, Aetherium, and Voidium.

Their uses should be reviewed individually. Do not remove or rename resources wholesale as part of an early task.

---

4. The connected gameplay pillars

4.1 Exploration and navigation

The sector map and system map remain the backbone of the game.

Sector map

- Show connected systems, routes, signals, hazards, discoveries, and strategic opportunities.
- Help players decide where to travel and what capabilities they need.
- Eventually communicate useful economic information such as known station services, resource opportunities, and trade conditions.

System map

- Retain stars, orbital bodies, stations, asteroid belts, deposits, anomalies, and mission targets.
- Give POIs meaningful interactions and persistent outcomes.
- Show active ships and expeditions where useful.

Travel

- Ships should travel between meaningful destinations and locations.
- Route choice, ship capability, travel duration, cargo, and risk can matter.
- The eventual experience may combine strategic route planning with optional direct/local piloting.

The amount of manual flight is an open design decision. Do not assume a full flight simulator.

4.2 Planetary exploration

Planet exploration is a major future gameplay module. It should reuse the existing map and mission concepts where appropriate.

A planetary expedition should support:

- A planetary map or minimap with regions, terrain, POIs, and destinations.
- Selecting a destination and an objective: survey, search, collect, investigate, rescue, or establish an outpost.
- Assigning crew, vehicles, equipment, supplies, or specialist capabilities.
- Dispatching an expedition that progresses over simulated time.
- Generating POIs and events as the crew travels, rather than revealing the entire route in advance.
- Redirecting, investigating, avoiding danger, or continuing toward the original objective.
- Results affected by crew skills, traits, equipment, environmental conditions, preparation, and risk.

Possible discoveries include geological deposits, ruins, abandoned facilities, life signs, distress signals, unusual phenomena, and hidden routes.

Rewards may include physical materials, scientific data, artifacts, technology breakthroughs, reputation, new locations, and outpost opportunities.

Expeditions should offer meaningful choices and good rewards without becoming guaranteed reward timers.

4.3 Station exploration and activities

Stations should become places the player can visit and interact with, not just icons or passive bonuses.

Important stations can have a dedicated interface with locations or departments:

Location| Activities
Trading concourse| Buy, sell, negotiate, accept delivery contracts
Shipyard| Purchase, sell, repair, refit, customize ships
Engineering| Manufacture, process materials, upgrade equipment
Research center| Analyze discoveries and conduct research
Crew facilities| Recruit, train, recover, manage crew
Industrial sector| Refine resources and manage production
Administration| Manage services, ownership, staff, upgrades

Station archetypes should differ. A commercial hub, mining station, research enclave, military installation, frontier port, and derelict station should not offer identical services.

Not every station needs a large interior simulation. Start with a strong location-based interface and expand selected locations into deeper activities when worthwhile.

4.4 Ships, ownership, and operations

Ships should become assets with identities, capabilities, costs, and useful roles.

Target capabilities:

- Own multiple ships and distinguish the flagship from other vessels.
- Buy and sell ships through suitable shipyards or markets.
- Support different hull classes and roles: exploration, trade, mining, transport, combat, and support.
- Equip and upgrade drives, cargo, scanners, mining systems, weapons, defenses, quarters, and specialist equipment.
- Assign crew, officers, and commanders according to ship needs.
- Dispatch ships to travel, trade, mine, explore, escort, or perform other operations.
- Track cargo, condition, damage, operating costs, and mission results.

Ships should have trade-offs. A dedicated mining barge should outperform a general-purpose ship at mining but have different limitations. A freighter should carry more cargo but not be the best exploration or combat vessel.

Direct flying remains an open design decision. Strategic movement and meaningful travel should be designed first; optional manual control can be evaluated against the current game feel and technical cost.

4.5 Crew and command

Crew should be more than passive percentage bonuses.

Crew members should matter through:

- Roles, skills, traits, rank, experience, health, and morale.
- Assignment to ships, stations, outposts, fleets, and expeditions.
- Operational requirements and specialist synergies.
- Training, recovery, wages, and consequences of dangerous assignments.
- Meaningful decisions about who is needed where.

Examples:

- Pilots improve navigation and flight operations.
- Prospectors improve mining and geological surveys.
- Quartermasters improve cargo, trade, logistics, and supply management.
- Engineers improve repairs, ship systems, production, and station operations.
- Medics improve crew survival and expedition recovery.

These are intended directions, not final skill formulas. Avoid making every role useful only as a numeric multiplier.

4.6 Economy, trading, and logistics

The economy should feel real enough to reward planning, but remain readable and manageable.

Core model:

- Stations and settlements have local inventories.
- Places produce some goods and consume others.
- Prices respond to local stock, demand, supply, scarcity, and relevant events.
- Goods physically move when the player or their ships transport them.
- Different systems have different economic identities.
- Contracts create targeted supply and delivery opportunities.
- Factions can influence access, reputation, services, and trade conditions.

The player should be able to buy goods in one location, transport them, and sell them elsewhere for a meaningful difference. The game should communicate why a price is high or low.

Keep the first economic model small: a curated goods catalog, local stock, production/consumption, bounded price changes, and understandable trade routes.

Avoid simulating every NPC transaction or building a complex macroeconomic model prematurely.

4.7 Mining, materials, and industry

Asteroid belts and planetary deposits should support real extraction and production.

Mining approaches:

- Use suitable flagship weapons or mining equipment for small-scale extraction.
- Dispatch dedicated mining ships or barges for sustained operations.
- Assign prospectors and engineers where their skills matter.
- Extract resources from belts, deposits, wrecks, and planetary sites.
- Transport raw materials to stations.
- Refine or manufacture them into useful components.

Mining should create choices about equipment, ship class, crew, location, cargo capacity, risk, and market conditions.

Asteroid belts should become economically meaningful locations, not just scenery or one-time reward encounters.

4.8 Research and technology

Research is a dedicated progression system, not a renamed general-purpose upgrade currency.

Separate the roles of:

- Credits: economic exchange and services.
- Physical materials: construction, repairs, manufacturing, and equipment.
- Scientific data: evidence and knowledge collected through scans, surveys, experiments, and discoveries.
- Artifacts or unique samples: special prerequisites for selected breakthroughs.
- Dark Matter and other exotic resources: retain distinct uses where the game fiction and mechanics justify them.

Potential research fields:

- Astrophysics and navigation.
- Propulsion and power systems.
- Engineering and ship construction.
- Materials science and refining.
- Xenobiology and planetary science.
- Sensors, anomalies, and advanced exploration.
- Industrial systems and station infrastructure.

Research projects may require data, materials, artifacts, qualified specialists, a suitable facility, or a specific discovery.

Research should unlock capabilities and new choices, not only increase generic output percentages.

Do not convert every existing Data cost immediately. Audit each current use and decide whether it represents scientific knowledge, telemetry, a physical component, or something else.

4.9 Stations, ownership, and construction

Station development should progress in stages:

1. Visit and use existing stations.
2. Claim, acquire, or operate selected stations where the game permits.
3. Assign staff, manage supplies, services, maintenance, and operating costs.
4. Upgrade station capabilities.
5. Add modules and facilities.
6. Eventually construct new stations from scratch using resources, plans, ships, and infrastructure.

Potential modules include trade terminals, cargo storage, shipyards, refineries, research labs, crew quarters, repair bays, manufacturing facilities, defenses, and habitation.

Ownership should create responsibilities as well as income and convenience.

Construction is a later-stage system because it depends on stable resources, ships, logistics, economy, and station operations.

---

5. Module and modding direction

Community modding is a long-term goal. The architecture should become easier to extend as core systems evolve, but a full public mod SDK is not an immediate task.

Core and modules

The core should own shared, authoritative systems:

- Game time and simulation scheduling.
- Save/load and state migration.
- Player identity and progression.
- Inventory, goods, materials, and credits.
- Ships, crew, and assignments.
- Navigation, sectors, systems, and POIs.
- Missions and expedition lifecycle.
- Research and unlocks.
- Shared UI integration and notifications.

Modules should add content and mechanics through defined interfaces rather than creating competing versions of these systems.

Potential module categories:

- Planet exploration.
- Station interiors and activities.
- New ship classes and equipment.
- Trading and industry expansions.
- Research branches.
- New POI, anomaly, mission, and expedition types.
- New sectors, factions, locations, and story content.

Intended extension capabilities

In the future, a module may be able to:

- Register content definitions such as goods, ships, equipment, POIs, locations, and technologies.
- Register mission, expedition, event, and discovery types.
- Add screens or panels through documented UI extension points.
- Subscribe to supported game events and request actions through approved services.
- Store module-owned state in a namespaced, versioned save area.
- Declare dependencies and supported core API versions.

Mod compatibility and safety principles

Before public mod support, define:

- A module manifest with ID, version, dependencies, and compatibility.
- Stable, documented extension interfaces.
- Namespaced state and save migration rules.
- Behavior when a module is missing, disabled, or incompatible.
- Validation for module data and content definitions.
- A deliberate permission model for executable code. Do not execute arbitrary downloaded scripts without a security design.
- A policy for deterministic simulation and multiplayer/networking, if either becomes relevant.

Prefer data-driven modules where practical. First-party gameplay modules should exercise the same extension interfaces intended for community modules.

Do not build a large plugin framework before real gameplay needs prove which interfaces are stable.

---

6. Shared gameplay loop

The long-term loop should connect all pillars:

1. Prepare: choose a ship, crew, equipment, supplies, route, and objective.
2. Travel: move through sectors and systems; make navigation and operational decisions.
3. Discover: find stations, markets, planets, belts, anomalies, and opportunities.
4. Operate: trade, mine, explore, investigate, repair, research, or complete contracts.
5. Recover: return cargo, materials, data, artifacts, reports, and crew.
6. Develop: upgrade ships, train crew, research technology, manufacture equipment, and improve infrastructure.
7. Expand: acquire new ships, establish operations, develop stations, and reach more dangerous or unusual places.

The loop should remain flexible. A player may focus on trading for a while, lead an expedition, develop a station, or alternate between all three roles.

---

7. Development strategy

This is a proposed order of dependencies, not a frozen task list. Each phase must be broken into small implementation tasks after code inspection.

Phase 0 — Baseline and architecture audit

- Map existing state, simulation, UI, economy, mission, and save responsibilities.
- Identify working systems that should be preserved.
- Identify overlapping or tightly coupled logic that will obstruct future features.
- Record save compatibility risks.
- Do not refactor for appearance alone.

Phase 1 — Shared resource and operations foundations

- Clarify the roles of credits, goods, materials, scientific data, and exotic resources.
- Audit current economy and upgrade costs.
- Establish the minimum shared operations concepts needed by ships, crew, stations, and expeditions.
- Select one small end-to-end gameplay slice to validate the connections.

Phase 2 — Meaningful ship and travel operations

- Clarify ship ownership, ship roles, cargo, condition, travel, and assignments.
- Improve travel and fleet operations without prematurely committing to full manual flight.
- Connect ship capabilities to exploration, mining, and trade.

Phase 3 — Connected economy and mining

- Improve local station markets and price variation.
- Make cargo transport and trade routes meaningful.
- Add practical mining operations using existing belts and deposits.
- Introduce dedicated mining ships when the foundations support them.

Phase 4 — Crew-led exploration

- Improve crew responsibilities and expedition preparation.
- Expand timed missions into eventful expeditions.
- Prototype planetary map exploration with generated POIs and player redirection.
- Preserve the existing sector/system map model.

Phase 5 — Research and station operations

- Establish research projects, prerequisites, and unlocks.
- Give stations useful location-based interfaces and activities.
- Connect facilities, crew, materials, and research.

Phase 6 — Ownership and construction

- Add station operation and ownership.
- Add modular station upgrades and facilities.
- Add construction logistics and new station creation.

Phase 7 — Mod support

- Extract and stabilize extension interfaces proven by first-party modules.
- Add manifests, dependencies, validation, compatibility, namespaced persistence, and documentation.
- Release mod support only when save safety and security expectations are defined.

Phases may overlap where dependencies are already satisfied. Do not treat this list as a reason to delay a small, valuable feature that fits the current architecture.

---

8. Implementation and review rules

The project workflow remains:

1. Inspect the current code and relevant tests.
2. Define one narrow task with explicit scope and exclusions.
3. Give Gemini precise implementation instructions.
4. Review the actual diff and changed files—not only the completion report.
5. Check tests, type checking, and production build as appropriate.
6. Test the gameplay in the browser when the change affects player experience.
7. Approve the task before starting the next one.

Every task should state:

- Player-facing outcome.
- Existing behavior that must remain unchanged.
- Exact scope and likely files or systems.
- Save/schema impact.
- Tests and acceptance criteria.
- Explicit non-goals.

Do not combine broad architecture work, UI redesign, balance changes, and new gameplay into one task.

Do not reset or discard player saves as a shortcut. Preserve the current map system and the preferred GitHub build.

Task 001 — Save System Reliability and Data Protection — is complete. It is not reopened by this blueprint.

---

9. Open design decisions

These are intentionally unresolved. They require prototypes, code inspection, or focused design discussion before implementation:

- How much direct/manual ship piloting should exist alongside strategic travel?
- How large and persistent should planetary maps be?
- Which planetary expedition events are procedural, authored, or a mixture?
- Which stations deserve deeper interior/location experiences?
- How detailed should market supply, demand, and price simulation become?
- How should fuel, maintenance, wages, and other operating costs affect pacing?
- Which resources should be physical materials, research data, or exotic resources?
- How should ships be priced, sold, transferred, and recovered if lost?
- What are the limits and rules for station ownership and construction?
- Should modules be data-only, script-capable, or support both under defined permissions?
- What is the long-term save compatibility policy for installed and removed mods?

Do not silently turn these questions into implementation assumptions.

---

10. First practical next step

Do not start with station construction, a public mod loader, or a large rewrite.

The next task should follow a focused audit of the current economy, resource costs, ship systems, crew assignments, mission lifecycle, simulation tick, and save model.

Then choose a small vertical slice that demonstrates the intended Starward loop. For example:

Discover a resource opportunity → assign a suitable ship and crew → travel or dispatch → recover physical materials and scientific data → use them at a station for trade, research, or an upgrade.

This slice should validate the connections between exploration, captaincy, command, and the economy while preserving the existing maps and save system.

The goal is not to build every system immediately. The goal is to make every new system belong to the same coherent Starward universe.
