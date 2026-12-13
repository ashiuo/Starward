STARWARD — RECOVERY TASK 02 FINALIZATION

Navigation, Exploration, Market UX, Logistics UX & Simulation Integrity

You are continuing development of Starward, an existing TypeScript/Vite space exploration and management game.

Your task is to finish Recovery Task 02 properly. This is an implementation task, not an audit-only task.

The existing implementation already introduced important foundations:

- Free local coordinate navigation.
- Continuous local ship movement and rerouting.
- Probe and crew mission launch positions.
- Docking and undocking restrictions.
- Exploration-gated market access.
- Finite market credit reserves.
- Physical location and service restrictions.

Preserve these working systems. Do not rewrite them unnecessarily.

The goal is to make the current systems reliable, understandable and enjoyable to use.

---

1. FIRST: INSPECT THE CURRENT IMPLEMENTATION

Before editing, inspect the latest "main" branch and the existing implementation.

Read:

- "Docs/recovery-task-02-navigation-and-exploration-report.md"
- "Docs/phase-a-economy-audit.md"
- "Docs/phase-b-economic-data-model.md"
- "Docs/phase-b-existing-to-proposed-mapping.md"
- "Docs/phase-b-save-migration-plan.md"
- "Docs/latest_answer.md"

Inspect the actual implementation in:

- "src/scripts/engine.ts"
- "src/scripts/economy.ts"
- "src/ui/starMap.ts"
- "src/ui/panels.ts"
- "src/ui/popups.ts"
- Related mission, probe, exploration, cargo and market modules.
- Existing tests and save serialization/migration code.

Do not assume previous reports accurately describe the current code.

Identify what is already working, what remains incomplete, and where the actual source of each problem is.

Do not remove working functionality simply to simplify the code.

2. REMOVE ORBIT GRAPHICS AND INTERACTION OBSTRUCTIONS

This is an explicit design decision:

Starward does NOT use planetary orbital mechanics.

Planets and moons remain at fixed positions in their system maps.

There must be:

- No planetary orbital simulation.
- No moving planets or moons.
- No orbital periods.
- No orbital navigation requirements.
- No decorative orbit ellipses around stars.

The current map still draws orbit-like ellipses. These are not merely unnecessary decoration: some interfere with planet visibility and selection.

Remove them completely.

Inspect the SVG rendering and interaction system for:

- Visible orbit ellipse paths.
- Invisible orbit paths.
- Transparent overlay elements.
- Oversized SVG hit areas.
- Pointer-event regions.
- Event listeners attached to decorative geometry.
- Any other elements intercepting planet or open-space interactions.

Do not simply make the ellipses thinner or transparent.

Required interaction behavior

- Clicking/tapping a planet selects that planet.
- Clicking/tapping a moon selects that moon.
- Stations and other objects remain selectable.
- Clicking open space selects the actual coordinates.
- Object selection must take priority over open-space coordinate selection.
- Long-press interactions must continue working where supported.
- No invisible element should intercept these interactions.

Preserve existing celestial coordinates and deterministic placement.

Rename misleading UI terminology and functions where appropriate:

- "renderSystemOrbitalMap" → "renderSystemMap".
- "Orbital approach" → "Local approach" or "Sublight approach".
- "Orbital flight" → "Local flight".
- "Orbital space" → "Local space".

Do not delete "orbitRadius" data blindly if it is still used for procedural placement or another legitimate purpose. The requirement is to remove orbital mechanics and obstructive orbital graphics, not damage generation or save compatibility.

3. FINISH FREE LOCAL NAVIGATION

The player must be able to command the flagship to travel to any valid coordinate within the current system.

This is a core Starward feature.

Preserve and verify:

- Selecting arbitrary open-space coordinates.
- Plotting a course to those coordinates.
- Visible continuous ship movement.
- Accurate arrival.
- Rerouting while in flight.
- Cancelling a course.
- Selecting and approaching known POIs.
- Correct docking and undocking restrictions.
- No teleporting.
- No silent redirection to the nearest POI or system.

The interface must clearly distinguish:

- Local sublight travel within a system.
- Warp travel between systems.
- Approach to an object.
- Docking at a station.

Never replace a selected coordinate destination with a nearest-object destination.

Arrival behavior

Inspect "completeLocalArrival()" and related arrival logic.

Ensure coordinate arrivals correctly preserve the ship's position and handle nearby POI selection consistently.

The implementation and documentation must agree.

Add or repair tests for:

- Arbitrary coordinate navigation.
- Movement progression.
- Arrival.
- Rerouting.
- Cancellation.
- POI approach.
- Docking restrictions.
- Object selection versus open-space selection.

4. FIX PROBE AND CREW LAUNCH ORIGINS

Probe and crew missions must originate from the flagship's actual position at launch.

Not from the star, system center or another default coordinate.

Requirements:

- Record the flagship's actual position when launching.
- Persist the mission's launch coordinates.
- Render the travelling probe or crew mission from those coordinates.
- Calculate distance and travel duration from the real origin.
- Future launches use the flagship's new position.
- Existing missions remain compatible with older saves.

Test multiple launches from different ship positions.

Do not fix only the visual animation while leaving mission calculations incorrect.

5. SYNCHRONIZE THE ECONOMY WITH THE STARWARD CALENDAR

This is an important simulation-integrity correction.

The current implementation appears to call "tickSectorMarkets()" before checking whether the simulation is paused.

Investigate the complete call chain and correct it.

Market activity must obey the same authoritative Starward Calendar used by the rest of the simulation.

Required behavior

Paused

- No production.
- No consumption.
- No market inventory changes caused by elapsed simulation time.
- No credit reserve regeneration.
- No economic progression.

Normal speed

- Economy progresses according to the Starward Calendar.

Accelerated speed

- Economy progresses faster according to simulation speed.

Offline progression

- Use the existing bounded catch-up policy.
- Do not double-count elapsed time.
- Do not bypass pause or calendar rules.
- Do not generate unlimited stock or credits.

Inspect all market tick callers. Do not merely move one function call without checking how elapsed time is calculated.

Production, consumption, market stock and credit reserves must remain consistent with the same simulation clock.

Add tests proving:

1. Pausing stops economic progression.
2. Normal speed advances the economy.
3. Accelerated speed advances it proportionally.
4. Offline catch-up is bounded.
5. No duplicate ticking occurs.

6. REDESIGN THE MARKET INTERFACE

The current market interface feels like a spreadsheet.

It exposes economic data without making the player understand what opportunities exist or why they should trade.

We need a more engaging, readable trading experience.

Do not replace the economic simulation. Improve how the existing simulation is presented.

First inspect the existing market UI, available goods, local stock, prices, demand, supply, production and transaction handlers.

Do not invent new market mechanics in this task.

6.1 Market overview

When opening an accessible market, the player should immediately understand:

- Where they are trading.
- What kind of facility or market they are visiting.
- What goods are available.
- What the location needs.
- What opportunities exist.
- Whether the market can currently buy goods from the player.

Use a clear market overview rather than presenting every underlying data field at once.

The location's actual economic identity should be visible.

Examples:

- Mining facility.
- Refinery.
- Industrial station.
- Colony.
- Commercial hub.

Only display specializations and facilities that actually exist in the underlying data.

6.2 Buy and sell experience

Create clear, understandable Buy and Sell views.

For each good, show relevant information:

- Good name and category.
- Available market stock.
- Current unit price.
- Player cargo quantity.
- Available player credits.
- Market buying capacity or credit reserve when relevant.

The player should be able to understand the consequences before confirming a transaction.

When selecting a good, provide:

- Quantity selection.
- Total transaction value.
- Cargo capacity impact.
- Market stock impact.
- A clear confirmation/action.

After a transaction, show useful feedback:

- What was bought or sold.
- Quantity.
- Credits gained or spent.
- Remaining stock or cargo where appropriate.

Respect existing transaction validation.

Never allow the interface to imply that a transaction is possible if the engine will reject it.

Do not introduce free credits, infinite market stock, duplicated inventory or transactions that bypass cargo capacity.

6.3 Market intelligence

Make existing economic information useful and understandable.

Where the data exists, communicate:

- Shortages.
- High demand.
- Local production.
- Surplus stock.
- Goods required by local facilities.
- Goods that the market can actually purchase.

Do not fabricate demand or economic relationships.

Do not show empty charts, unexplained numbers or decorative statistics that have no gameplay consequence.

The player should be able to recognize potential trading opportunities.

6.4 Visual design

The market should feel like a futuristic commercial interface inside a space game.

Use the existing visual language of Starward.

Prioritize:

- Clear hierarchy.
- Readable typography.
- Distinct sections.
- Good spacing.
- Meaningful icons.
- Clear transaction feedback.
- Mobile landscape usability.
- Touch-friendly controls.

Avoid:

- Dense spreadsheet-like tables.
- Excessive simultaneous information.
- Tiny buttons.
- Unexplained abbreviations.
- Nested menus that hide essential actions.
- Decorative complexity that makes interaction harder.

Keep detailed economic information accessible where useful, but do not force it into the primary trading experience.

Do not change the underlying economic rules simply to make the UI look attractive.

7. FIX CARGO TRANSFER AND REMOTE LOCATION CONFUSION

The current transfer interface lists discovered locations as remote destinations.

This is confusing because the player cannot necessarily transfer cargo to those locations.

We need to distinguish knowing about a location from physically accessing its storage.

Required location states

Use the existing authoritative state wherever possible.

The interface should distinguish:

Discovered

- The location is known.
- It can appear in exploration records or location lists.
- This does not grant physical access.

Remote

- The location is known but the flagship is not physically connected to it.
- Cargo transfer is unavailable.

In range / accessible

- The flagship is close enough for the appropriate local interaction.
- Show only the services genuinely available at that location.

Docked / connected

- The flagship is physically docked or connected to the relevant facility.
- Transfers can be performed if that facility supports the service.

Do not treat all discovered locations as usable transfer destinations.

Transfer interface

When opening cargo transfer:

- Clearly identify the source inventory.
- Clearly identify the destination inventory.
- Show which locations are physically accessible.
- Show cargo capacity and available quantities.
- Show the direction of transfer.
- Clearly disable unavailable remote destinations.
- Explain why a destination is unavailable.
- Never suggest that remote transfer is possible unless a real logistics system supports it.

The player should not need to guess whether a transfer is local or remote.

Examples of useful feedback:

- "Station not in local range."
- "Dock at this station to access its warehouse."
- "This location has no accessible warehouse."
- "Transfer available."

Important economic integrity

Preserve the existing distinction between:

- Flagship cargo.
- Station warehouses.
- Outpost storage.
- Other supported physical inventories.
- Market stock.

Do not merge inventories or duplicate goods.

Do not add remote logistics, automatic shipping or fleet delivery in this task. Those are future features requiring actual economic rules.

The interface must reflect the real engine restrictions, not create its own independent access logic.

8. PRESERVE AND CLARIFY PLANETARY EXPLORATION

Planetary exploration is a major Starward gameplay pillar.

Do not let the market and logistics work overshadow it.

The existing exploration foundations must remain intact and become easier to understand.

The intended experience is:

1. Discover a celestial body.
2. Approach and inspect it.
3. Survey it.
4. Discover geological information and installations where appropriate.
5. Deploy probes to investigate further.
6. Reveal surface deposits and deeper geological resources.
7. Evaluate whether those discoveries justify future extraction, infrastructure or settlement.

The player should understand what is known and what remains unknown.

8.1 Distinguish exploration milestones

Keep these concepts distinct:

- Body discovered.
- Body surveyed.
- Installations revealed.
- Natural resources identified.
- Probe investigation completed or progressing.
- Existing commercial facility discovered.
- Market discovered.
- Market accessible.

Surveying a planet must not magically create:

- A settlement.
- A mine.
- A station.
- A market.
- Commercial inventory.
- Trade permissions.

Natural resource deposits are not the same thing as active extraction.

A commercial facility is not the same thing as a discovered planet.

8.2 Exploration interface

The player should be able to understand:

- What the planet is.
- What has been discovered.
- What remains unknown.
- What surveying reveals.
- What probes can investigate.
- Which resources have been identified.
- Whether further exploration is possible.
- Whether the location has existing installations.

Present this information progressively.

Do not expose every geological detail immediately.

Use clear exploration feedback and progress indicators where appropriate.

Keep the planetary interface integrated with the system map rather than turning exploration into another disconnected spreadsheet.

8.3 Preserve exploration integrity

Verify:

- Probe launch origin remains the flagship's actual position.
- Probe missions progress correctly.
- Survey rewards cannot be farmed indefinitely.
- Repeated exploration cannot generate unlimited Research Data or physical materials.
- Resource discoveries persist.
- Existing discoveries in legacy saves remain valid.
- Exploration does not automatically unlock unrelated commercial access.

Do not introduce orbital mechanics.

Planets and moons remain fixed at their existing positions.

9. PRESERVE EXISTING GAMEPLAY AND SAVE COMPATIBILITY

This task is not permission to redesign the entire game.

Preserve:

- Vanilla TypeScript.
- Vite.
- Existing DOM/SVG architecture.
- Current engine/state architecture.
- Existing save slots.
- Existing schema compatibility.
- Current flight and docking implementation.
- Existing exploration progress.
- Existing economic data and transaction rules.

Avoid:

- React migration.
- Framework changes.
- Full engine rewrites.
- Unnecessary schema version bumps.
- Unrelated new gameplay systems.
- Replacing existing features with mockups.
- Hardcoded fake economic data.

If a save migration is genuinely required, explain why, implement it safely and test old saves.

10. TESTING AND ACCEPTANCE CRITERIA

Run the full existing test suite and add tests for the changes in this task.

At minimum, verify the following.

Map and navigation

- No orbit graphics remain.
- No invisible orbit interaction regions remain.
- Planets and moons are selectable.
- Open-space coordinate selection works.
- Object selection takes priority over coordinate selection.
- Arbitrary coordinate flight works.
- Rerouting and cancellation work.
- Docking and undocking remain correct.

Missions

- Probe launches originate from actual flagship coordinates.
- Crew missions use the correct launch origin.
- Different launch positions produce different origins.
- Mission progress and arrival remain correct.

Economy

- Paused calendar stops economic progression.
- Normal and accelerated speeds work correctly.
- Offline catch-up is bounded.
- Market inventories remain finite.
- Credit reserves remain finite.
- No duplicate economic ticking occurs.

Markets

- Market information is grounded in actual data.
- Buy and Sell actions reflect engine permissions.
- Transaction totals are correct.
- Stock, cargo and credits update correctly.
- Insufficient stock, credits, cargo capacity or buyer liquidity are handled clearly.
- Market access restrictions cannot be bypassed.

Cargo transfer

- Remote discovered locations are not presented as accessible transfer destinations.
- Local access and docking rules are respected.
- Inventory quantities remain consistent.
- No duplicate goods are created or destroyed.

Planetary exploration

- Discovery and survey states remain distinct.
- Probe discoveries persist.
- Repeated surveys cannot generate unlimited rewards.
- Surveying does not create commercial infrastructure.
- Market discovery and access rules remain intact.
- Legacy discoveries are preserved.

Run:

"npm test"

"npm run lint"

"npm run build"

Fix failures introduced by your changes.

Do not claim physical-device verification unless it was actually performed.

11. FINAL REPORT AND COMMIT

Update or create:

"Docs/recovery-task-02-finalization-report.md"

The report must explain:

1. Original problems and their root causes.
2. What was already implemented before this task.
3. What was changed.
4. Files changed and why.
5. Final navigation and map interaction behavior.
6. Probe and crew launch-origin behavior.
7. Calendar and market tick behavior.
8. Market interface improvements.
9. Cargo transfer access rules and interface improvements.
10. Planetary exploration behavior and milestones.
11. Save compatibility.
12. Tests actually executed and their results.
13. Remaining known limitations.
14. What still requires real-device testing.

Update "Docs/latest_answer.md" with the next implementation-ready task, but do not begin that task.

Commit the completed work to "main".

Include the exact commit hash in your final response.

---

FINAL INSTRUCTION

Do not treat this as a checklist of superficial UI changes.

The purpose is to make the existing Starward systems work together as one coherent game.

The player should feel like a captain who can:

- Freely navigate a system.
- Approach and investigate celestial bodies.
- Survey planets and deploy probes.
- Discover valuable resources and installations.
- Visit commercial facilities.
- Understand local economic opportunities.
- Trade physical goods.
- Manage cargo and storage without confusion.

The simulation can be deep. The interface must make that depth understandable and enjoyable.

Do not start Phase C or add new economic systems yet. Finish this recovery task first.

Do not declare completion because the application compiles. Verify behavior, preserve existing functionality and report honestly.
