# STARWARD — RECOVERY TASK 01
## Rebuild the Flight, Approach, Docking and Undocking Foundation

You are working on the existing Starward game repository.

This is a recovery task, not an opportunity to add unrelated features or rewrite the project.

### PRODUCT INTENT

Starward is a landscape-first, touch-focused space exploration and management game.

The player commands a ship in a persistent universe. The player should be able to select destinations, issue travel orders, observe the ship moving, approach objects, dock at stations, and undock when ready.

The ship must feel like a physical vessel operating in space.

A button that instantly changes a state is not an acceptable substitute for a meaningful flight interaction.

### PART 1 — INVESTIGATE BEFORE IMPLEMENTING

Inspect the current main branch and trace the existing implementation of:

- Sector travel and `warpToSystem`.
- `shipTravel` and `advanceSimulation`.
- `completeFlagshipArrival`.
- `computeLiveShipTarget`.
- `ensureShipAnimationLoop`.
- Sector and system map rendering.
- Station selection and `dockAtStation`.
- All existing station, cargo, trade, refining and facility location checks.
- Existing save-state and persistence behavior.

Identify exactly which parts are currently functional, incomplete, simulated visually, or missing.

Do not assume a feature works because a handler or button exists.

### PART 2 — DEFINE A REAL FLIGHT MODEL

Design and implement a coherent flight model that fits the existing architecture.

The intended experience:

1. The player selects an eligible destination.
2. The player issues a travel command.
3. The ship visibly moves toward that destination.
4. The player can observe the journey and current flight state.
5. The ship arrives at the destination.
6. Within a star system, the player can select planets, moons, stations, asteroid fields and other discovered objects as destinations.
7. The ship can approach a station and dock.
8. The player can undock and resume movement.

Do not confuse sector warp travel with local movement inside a star system. They are different navigation scales and should have appropriate behavior.

Do not teleport the ship to the selected object.

Do not make local movement merely another short animation that immediately changes the ship's location.

### PART 3 — APPROACH AND DOCKING

Implement actual docking state and validation.

At minimum:

- The ship must be in the correct star system.
- The ship must not be in sector warp transit.
- The ship must reach a valid approach/docking range.
- The destination must be a dockable station.
- Docking must be rejected when prerequisites are not satisfied.
- Docking must establish a persistent, authoritative docked state.
- Undocking must restore the ship to a valid position outside the station.
- The player must receive clear feedback for each transition.

Docking benefits, repairs, warehouse access, trading and station facilities must be tied to actual docking/location requirements.

The engine must enforce these rules. UI-only checks are insufficient.

Do not silently grant station services when the ship is nowhere near the station.

### PART 4 — VISUAL AND INTERACTION REQUIREMENTS

- Ship movement must be visible and understandable.
- Movement should be continuous and appropriately paced.
- The ship must not jump to its destination merely because simulation speed is accelerated.
- The player must be able to select destinations directly from the map.
- Provide clear visual feedback for selected destination, current course, movement, arrival, approach and docking.
- Keep touch interactions reliable on landscape mobile screens.
- Do not make long-press the only way to perform an important action.
- Preserve map interaction and zoom/pan behavior.

Do not add excessive HUD elements. Present detailed flight information contextually.

### PART 5 — TECHNICAL CONSTRAINTS

Preserve the existing:

- Vanilla TypeScript + Vite + DOM/SVG architecture.
- Existing simulation and state organization.
- Save-slot system.
- Existing game content and procedural generation.
- Current save compatibility wherever reasonably possible.

Do not migrate to React.
Do not introduce a new game engine.
Do not rewrite unrelated modules.
Do not add new resources, ships, facilities or progression systems.
Do not change the save schema unless absolutely necessary. If a change is unavoidable, explain why and provide a safe migration for existing saves.

Avoid duplicated sources of truth between visual position and simulation position.

Simulation speed, pause behavior, elapsed time and visual movement must remain coherent.

### PART 6 — TESTS

Add meaningful automated tests for:

- Starting a flight.
- Rejecting invalid destinations.
- Travel progress and arrival.
- Preventing accidental teleportation.
- Local movement.
- Approach range.
- Docking at a valid station.
- Rejecting docking from another system.
- Rejecting docking during transit.
- Rejecting docking outside docking range.
- Undocking.
- Station service restrictions when not docked.
- Existing save loading and compatibility.

Run:

- `npm test`
- `npm run lint`
- `npm run build`

Do not claim tests passed unless you actually ran them.

### PART 7 — IMPLEMENTATION REPORT

Create:

`Docs/recovery-task-01-flight-and-docking-report.md`

Include:

1. Initial implementation findings.
2. Flight model chosen and why.
3. Files changed and their responsibilities.
4. How sector travel differs from local movement.
5. Approach, docking and undocking behavior.
6. Engine-level location validation.
7. Save compatibility and migration details.
8. Tests actually executed and their results.
9. Known limitations.
10. What still requires physical Android testing.

### IMPORTANT

Do not start redesigning the menu, adding new gameplay systems, or modifying the economy in this task.

Do not declare the task complete just because the build succeeds.

The objective is to establish a reliable, understandable and enjoyable foundation for physically operating the ship in the universe.
