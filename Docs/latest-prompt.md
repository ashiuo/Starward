# STARWARD — RECOVERY TASK 02
## Free Course Plotting, Probe Launch Origin & Exploration-Gated Markets

You are implementing the next recovery milestone for Starward.

The project owner has explicitly approved this task.

The repository is `ashiuo/Starward`, branch `main`.

Before modifying anything, inspect the current source code and the latest Phase B economic architecture documents.

### PRIMARY OBJECTIVE

Implement three connected gameplay corrections without rewriting the game or breaking the improvements from Recovery Task 01.

Preserve the existing Vanilla TypeScript + Vite + DOM/SVG architecture.

Do not migrate frameworks.

Do not introduce unrelated features.

Do not modify planetary positions or add orbital mechanics.

---

## 1. PROBE AND CREW DISPATCH ORIGIN

### Current problem

When deploying a probe near a planet, its visual trajectory appears to begin at the star rather than at the flagship's actual location.

This is incorrect.

### Required behavior

- Capture the flagship's actual local system coordinates when a probe or crew mission is launched.
- Store those coordinates in the authoritative mission state.
- Render the probe or dispatched crew vessel starting from those coordinates.
- Calculate distance, travel duration, and trajectory using the actual launch position and destination.
- If the flagship moves before another deployment, the next deployment must use its new position.
- Preserve target and arrival behavior.
- Persist the launch origin correctly through save/load.
- Ensure existing saved missions remain compatible.

Do not solve this with a visual-only offset. The launch origin must be real simulation state.

---

## 2. FREE COURSE PLOTTING

### Current problem

Selecting open space on the sector map currently offers an action such as "Inspect Nearest".

The player wanted to select a destination and command the ship to fly there.

Do not substitute the nearest star, planet, or POI for the coordinates the player actually selected.

### Required behavior

Allow the player to select any valid local system coordinate and plot a course to it.

The player must be able to:

- Select an arbitrary point in open space.
- See its coordinates and distance from the flagship.
- Choose "Plot Course" or "Fly Here".
- See the selected destination and route.
- Watch the flagship move continuously toward that destination.
- Reroute during flight.
- Cancel or stop an active course.
- Arrive at the exact selected coordinate.

### Simulation requirements

- Store the destination coordinates in authoritative flight state.
- Use the existing local flight simulation from Recovery Task 01.
- Recalculate movement from the ship's current position when rerouting.
- Do not teleport the ship.
- Do not use UI animation as a substitute for simulation movement.
- Preserve existing POI approach and docking restrictions.
- Do not allow arbitrary coordinates to bypass station docking or planetary interaction requirements.

### Sector map behavior

Clearly distinguish:

- Selecting a star/system: system inspection and sector warp.
- Selecting open space: local coordinate course plotting when applicable.
- Selecting a known POI: normal destination and approach behavior.

Never silently replace an open-space destination with the nearest system.

If a destination is invalid or unreachable, explain why and preserve the player's selected destination.

Do not confuse sector warp with local sublight travel.

---

## 3. EXPLORATION-GATED PLANETARY MARKETS

### Current problem

A planet can reveal its market interface before the player has properly surveyed it or discovered commercial infrastructure.

This undermines exploration.

### Required rules

Keep these states distinct:

1. Celestial body discovered.
2. Celestial body surveyed.
3. Existing installations revealed.
4. Existing commercial facility discovered.
5. Market actually exists.
6. Market physically accessible.
7. Player permitted to trade.

A survey reveals existing facts. It must never create a settlement, commercial facility, market, market stock, or trading permission.

A mining facility alone does not create a market.

A market exists only where actual commercial infrastructure is present.

Trading requires:
- A real market.
- Discovery of that market's commercial infrastructure.
- Correct physical proximity or actual docking.
- Faction permission and valid trade conditions.
- Available stock and buyer liquidity.

### Engine-level enforcement

Do not simply hide the market tab.

Apply the same rules inside the actual buy and sell engine actions.

A player must not be able to bypass discovery or location restrictions through another UI path.

Preserve legitimate market discoveries and inventories in existing v3 saves.

Avoid silently erasing existing player progress.

Align implementation with:
- `Docs/phase-b-economic-data-model.md`
- `Docs/phase-b-save-migration-plan.md`
- `Docs/phase-b-existing-to-proposed-mapping.md`

---

## 4. ABSOLUTE NO-ORBIT RULE

This is an explicit product decision.

- Planets stay at fixed coordinates.
- Moons stay at fixed coordinates.
- Stations and asteroid belts stay at fixed coordinates.
- No orbital periods.
- No orbit simulation.
- No moving celestial bodies.
- No orbital navigation.

Gameplay should be based on distance, flight, approach, scanning, and interaction.

---

## 5. PRESERVE RECOVERY TASK 01

Do not regress:

- Continuous local ship movement.
- Mid-flight rerouting.
- Actual docking state.
- Undocking before departure.
- Station service restrictions.
- Planetary approach restrictions.
- Save compatibility.

The flight simulation must remain authoritative.

---

## 6. TESTING REQUIREMENTS

Add or update tests covering:

### Probe and crew missions
- Probe launch from current flagship coordinates.
- Different launch positions produce different trajectory origins.
- Correct destination and arrival.
- Crew dispatch origin.
- Save/load preservation.

### Free navigation
- Arbitrary coordinate selection.
- Course plotting.
- Actual movement and arrival.
- Rerouting.
- Cancel/stop.
- Invalid coordinates.
- Open-space selection never redirects to nearest POI.
- Existing POI approach and docking restrictions remain intact.

### Market discovery
- Discovered but unsurveyed planet cannot expose its market.
- Surveyed planet without commercial infrastructure has no market.
- Mining infrastructure alone does not create a market.
- Existing commercial facility can be discovered.
- Market remains inaccessible when the ship is too far away.
- Station market requires actual docking.
- Buy and sell engine actions enforce the same rules.
- Existing v3 saves preserve legitimate discoveries and stock.

### Compatibility
- Existing saves load.
- No orbital mechanics introduced.
- Recovery Task 01 tests continue passing.

Run:

`npm test`

`npm run lint`

`npm run build`

Fix regressions before completion.

---

## 7. REQUIRED REPORT

Create:

`Docs/recovery-task-02-navigation-and-exploration-report.md`

Include:

- Original root causes.
- Exact files modified.
- New authoritative flight state.
- Probe and crew launch-origin implementation.
- Arbitrary-coordinate navigation behavior.
- Market discovery and access rules.
- Save compatibility and migration behavior.
- Tests executed and actual results.
- Remaining limitations.
- Any device-level verification still required.

Commit all changes to `main`.

Report the exact commit hash.

### FINAL RULE

Do not declare this task complete just because the application compiles.

The actual engine behavior, UI actions, save persistence, and tests must agree.

Do not begin Phase C economic implementation in this task.

Finish Recovery Task 02 first.
