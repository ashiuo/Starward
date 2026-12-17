# STARWARD — PHASE C: ECONOMIC CORE AND PERSISTENCE
## Comprehensive Implementation Assignment

**Repository:** `ashiuo/Starward`  
**Branch:** `main`  
**Required new document:** `Docs/Phase_C.md`  
**Authoritative source:** Current GitHub `main`  
**Implementation phase:** Phase C — Economic Core and Persistence

---

# 0. EXECUTION DIRECTIVE

This is a major implementation assignment, not a planning-only exercise.

You must inspect the current repository, recover the original agreed economic architecture from the archived documentation, implement Phase C in the existing game, test it, document it, commit it, and push it to GitHub.

Do not stop after creating a specification or writing a report.

Do not merely claim that systems exist because an old document says they were implemented. Verify the actual TypeScript source, state structures, serialization, engine behavior, UI actions, and tests.

The intended result is a functioning, persistent economic foundation that can support the later production, market, and player-industry phases.

**Create `Docs/Phase_C.md` as the active Phase C implementation document.** It must contain the agreed scope, implementation decisions, actual work performed, verification results, and remaining limitations. Do not replace it with a short summary.

Keep `Docs/latest_prompt.md` and `Docs/latest_answer.md` as the active AI handover files. Preserve `Docs/OLD/` and its historical documents. Do not delete, overwrite, or reorganize archived documentation.

This is one coherent implementation. You may organize your internal work into logical steps, but do not reduce the assignment to a collection of unrelated placeholders or documentation-only tasks.

---

# 1. THE AGREED ROADMAP — DO NOT CHANGE IT

The development sequence has already been agreed upon. Do not rename, reorder, merge, or expand the milestones.

| Phase | Name | Responsibility |
|---|---|---|
| B.1 | Architecture finalization | Finalize economic architecture before implementation. |
| **C** | **Economic core and persistence** | Implement the economic data foundation, physical inventories, persistent deposits, facilities, production definitions/jobs, and simulation/persistence foundations. |
| D | Production and resource extraction | Expand and deepen actual resource extraction and production operations using Phase C foundations. |
| E | Markets and commerce | Complete economic relationships between producers, consumers, markets, NPCs, and the player. |
| F | Player industry | Player-operated industrial infrastructure and economic development. |

Phase B.1 is complete. Phase C is the current assignment.

**Do not implement Phases D, E, or F as part of this assignment.**

Phase C must provide functional foundational systems, not empty interfaces or speculative abstractions. However, it must not attempt to deliver the complete advanced industrial progression, full commercial simulation, or player-owned industrial empire reserved for later phases.

The intended long-term gameplay loop remains:

**Explore and discover → survey and research → establish infrastructure → extract and manufacture → transport and trade → expand.**

---

# 2. FIRST: RECOVER THE ORIGINAL WORK AND AUDIT THE CURRENT REPOSITORY

Before changing code, synchronize with GitHub `main`.

Confirm:

- Repository and branch.
- Latest commit SHA.
- Clean working tree.
- Current test count and baseline results.
- Current schema version and IndexedDB database version.
- Existing architecture and active source files.
- Current Android build configuration.

Inspect the entire relevant implementation, not just filenames or documentation.

## 2.1 Required archived documents

Read and reconcile these documents inside `Docs/OLD/`:

1. `phase-a-economy-audit.md`
2. `phase-b-economic-data-model.md`
3. `phase-b-existing-to-proposed-mapping.md`
4. `phase-b-save-migration-plan.md`
5. `phase-c-implementation-report.md`
6. `recovery-task-02-finalization-report.md`
7. `recovery-task-02-navigation-and-exploration-report.md`
8. `post-playtest-stabilization-report.md`
9. `Starward_Experience_Recovery_Plan.md`

Also inspect the current README, active handover documents, and relevant source code.

These archived documents are historical references. They are not automatically authoritative when they contradict the current implementation or more recent decisions.

## 2.2 Important historical warning: previous Phase C completion claims

`Docs/OLD/phase-c-implementation-report.md` claims that the following were already delivered:

- Persistent finite deposits.
- Facilities and industrial infrastructure.
- Production recipes and jobs.
- Exploration report commerce.
- Seven distinct inventory containers.
- Non-destructive Schema v3 persistence.

Do not accept these claims without verification.

Previous implementation attempts produced reports and tests that did not establish that the corresponding runtime systems existed.

The earlier Phase A audit identified substantial missing functionality, including:

- No real persistent natural resource deposits on planets and moons.
- No complete industrial production chain.
- Synthetic market production.
- Market liquidity regenerating without a legitimate economic source.
- Direct mineral-to-Credits conversion through the old refinery.
- Fleet activity awarding Credits and materials without real transactions.
- Repeatable exploration rewards in engine-level paths.
- Incomplete inventory persistence.
- Incomplete inactive-sector economic simulation.
- Inconsistent commercial discovery and physical inventory rules.

These findings must be checked against current `main`. Some have since been corrected; others may remain.

Create a verification matrix in `Docs/Phase_C.md`:

| System | Historical claim | Current source evidence | Actual status | Action |
|---|---|---|---|---|

Classify each important subsystem as:

- Implemented and verified.
- Partially implemented.
- Broken.
- Missing.
- Deferred to a later phase.

Do not treat a UI button, TypeScript interface, test fixture, or documentation statement as proof of a working system.

## 2.3 Existing architecture must be preserved

Starward currently uses:

- Vanilla TypeScript.
- Vite.
- Imperative DOM and SVG rendering.
- IndexedDB persistence.
- Deterministic procedural generation.
- Delta-based save serialization.
- A shared Starward Calendar.
- Existing logistics, activities, economy, power, crew, and navigation systems.

Do not migrate to React.

Do not introduce a second game engine or parallel economic simulation.

Extend the existing systems and reuse working functionality.

---

# 3. NON-NEGOTIABLE ARCHITECTURAL RULES

## 3.1 One physical economy

Every physical good must have a real source, a physical location, and a legitimate destination.

Goods must not appear because a menu was opened, a survey button was pressed repeatedly, a market refreshed, or an offline timer advanced.

Physical resources must move through actual inventories.

There must never be a hidden global cargo pool.

## 3.2 Three separate resource concepts

Keep these distinct:

**Physical goods**
- Exist in physical inventories.
- Have weight.
- Consume storage capacity.
- Must be transported.
- Can be consumed by production or traded where permitted.

**Research Data**
- Account-level research resource.
- Not physical cargo.
- Not warehouse stock.
- Not market stock.
- Earned through legitimate research and exploration systems.

**Credits**
- Account-level currency.
- Not physical cargo.
- Not warehouse stock.
- Not market stock.
- Must originate from legitimate economic activity or explicitly defined rewards.

Dark Matter remains a separate non-cargo resource with legitimate sources.

## 3.3 No orbital mechanics

Planets, moons, stations, and asteroid belts remain at fixed system coordinates.

Do not add orbital movement, orbital periods, orbital paths, or orbital UI.

Preserve existing fixed-position navigation and the current movement/docking model.

## 3.4 Physical location rules

- Remote inspection does not grant remote access.
- Remote access does not grant remote transfer.
- Remote transfer does not mean cargo teleportation.
- Market inventory is commercial stock, not private storage.
- A warehouse is not a market.
- A facility buffer is not ship cargo.
- A facility cannot produce without its required facility, inputs, capacity, and operating conditions.
- A player cannot sell goods that are physically inaccessible to the ship or authorized trading location.

## 3.5 Preserve the existing game experience

Do not redesign the game.

Do not change the map-first, landscape-first, touch-focused experience.

Do not introduce new navigation models, orbit visuals, unrelated progression systems, or large interface redesigns.

Add only the interfaces and feedback required to make Phase C systems understandable and usable.

---

# 4. PHASE C IMPLEMENTATION SCOPE

## 4.1 Goods catalogue — 16 physical goods and 3 non-cargo resources

Create one authoritative, data-driven goods catalogue.

Preserve all existing `GoodId` identifiers.

The existing 11 physical goods must remain compatible with old saves:

- `stardust_ore`
- `water`
- `plants`
- `rations`
- `vitamins`
- `medicines`
- `sparklight`
- `ferronium`
- `rarium`
- `aetherium`
- `voidium`

Add the five agreed physical goods:

- `volatile_gas`
- `industrial_chemicals`
- `precision_alloys`
- `photonic_circuits`
- `ship_components`

Do not create unnecessary duplicate ore IDs or replace existing IDs with new ones.

Introduce the six-class economic classification from the Phase B architecture:

1. `raw_resource`
2. `intermediate_material`
3. `finished_good`
4. `consumable`
5. `component_equipment`
6. `special_non_cargo`

Keep legacy category information where required for existing UI and save compatibility.

Each physical good must have authoritative metadata, including:

- Stable ID.
- Display name.
- Description.
- Economic classification.
- Legacy category where necessary.
- Weight.
- Base economic value.
- Rarity or tier.
- Origin.
- Legitimate production source.
- Production role.
- Relevant recipe relationships.
- Appropriate icon or existing visual representation.

Credits, Research Data, and Dark Matter remain non-cargo resources.

Do not place them in physical inventory containers or market commodity stock.

Do not allow non-cargo resources to consume cargo weight.

## 4.2 Persistent natural resource deposits

Introduce deterministic natural resource deposits for appropriate planets, moons, and asteroid belts.

A deposit must be an actual persistent world object, not a temporary reward.

Each deposit should contain the appropriate data:

- Stable deterministic ID.
- Parent POI ID.
- Resource ID.
- Initial quantity.
- Remaining quantity.
- Quality or concentration.
- Extraction difficulty.
- Base extraction rate.
- Survey/discovery state.
- Depleted state.
- Suitable facility types.
- Required capability or technology where applicable.

Use deterministic generation based on the existing sector seed and POI identity.

Identical generation inputs must produce identical deposit definitions.

### Deposit lifecycle

The lifecycle must be:

1. Geological potential exists.
2. Surveying reveals information about an existing deposit.
3. A suitable extraction facility is associated with the deposit.
4. A valid extraction operation consumes the deposit's remaining quantity.
5. Produced materials enter a physical facility output buffer.
6. Materials must be physically transported to another inventory before they can be used elsewhere.

A deposit is not cargo.

A deposit is not market stock.

Surveying must never create deposits or increase their quantities.

Surveying must not create settlements, facilities, markets, or commercial access.

A depleted deposit remains depleted permanently.

A partially depleted deposit retains its remaining quantity after:

- Saving.
- Loading.
- Leaving the system.
- Returning to the system.
- Switching sectors.
- Restarting the application.

Preserve existing exploration and probe mechanics. Integrate deposit discovery into them without granting repeatable free material rewards.

## 4.3 Facilities and production structures

Create authoritative facility definitions and persistent facility instances.

The data model must distinguish:

- A location's descriptive specialty.
- A location's actual facility instances.
- A facility's capabilities.
- A facility's operational state.
- Its input and output inventories.
- Its production job.

A station being classified as a Refinery does not automatically mean that it has every refinery capability or can manufacture every product.

A settlement being Agrarian does not automatically produce unlimited plants or food.

Actual production must be backed by actual facilities.

The architecture must support the following facility types:

- Mine.
- Water extractor.
- Atmospheric harvester.
- Refinery.
- Alloy foundry.
- Chemical plant.
- Electronics factory.
- Component manufacturer.
- Farm or bio-processor.
- Pharmaceutical facility.
- Research facility.

Each facility definition should specify applicable:

- Inputs.
- Outputs.
- Production capabilities.
- Power requirements.
- Storage capacity.
- Operating requirements.
- Suitable environment or resource type.
- Production duration.
- Required level or capability.

Facility instances should support:

- Stable ID.
- Facility type.
- Owner and operator.
- Parent POI.
- Level.
- Enabled state.
- Operational state.
- Assigned crew where applicable.
- Target deposit where applicable.
- Active recipe.
- Input buffer.
- Output buffer.
- Storage limits.
- Active job.
- Construction or upgrade metadata where needed for future compatibility.

Do not implement the complete player industrial construction and ownership progression reserved for Phase F.

However, the data model must support player-owned facilities and future construction without another architectural rewrite.

Existing stations, hubs, and outposts must be reconciled with the new facility model through deterministic baseline facilities and safe legacy mappings.

Do not silently grant the player ownership of faction infrastructure.

Helios Anchor remains League-owned and operated. Preserve the player's legitimate starter storage and service access.

## 4.4 Seven distinct physical inventory containers

Implement and persist the seven agreed inventory containers.

| Container | Purpose |
|---|---|
| 1. Flagship cargo | Physical cargo currently aboard the player's ship. |
| 2. Station private warehouse | Player-authorized station storage. |
| 3. Planetary outpost storage | Physical inventory stored at a planetary outpost. |
| 4. Facility input buffer | Materials physically reserved or delivered to a facility for production. |
| 5. Facility output buffer | Materials produced by a facility and awaiting collection. |
| 6. Fleet vessel cargo | Physical cargo aboard an individual fleet vessel. |
| 7. Market stock | Commercial inventory available for transactions, never private logistics storage. |

An item must exist in one physical location at a time.

A transfer must remove the quantity from its source and add it to its destination atomically.

Enforce:

- Inventory capacity.
- Item weight.
- Reservation locks.
- Ownership.
- Access permissions.
- Physical docking or approach requirements.
- Valid source and destination.
- No negative quantities.
- No silent overflow loss.

If an inventory is full, the operation must fail safely or transfer only the explicitly permitted quantity.

Never silently destroy the unaccepted remainder.

Market stock is not a warehouse.

A market cannot be used as a hidden storage location.

A facility input buffer is not available for sale.

A facility output buffer cannot be sold from the flagship unless it is physically transferred to an accessible trading location.

Remote inspection must clearly identify inventory location and transfer availability.

Reuse `src/scripts/logistics.ts` and its existing inventory abstraction where possible. Extend it rather than creating a second logistics engine.

## 4.5 Production recipes and persistent jobs

Create a data-driven production recipe catalogue.

The following starter recipes are the agreed baseline. Preserve their exact input/output quantities.

| Recipe | Inputs | Outputs |
|---|---|---|
| Ferronium smelting | 2 Stardust Ore | 1 Ferronium |
| Precision alloy manufacturing | 2 Ferronium + 1 Rarium | 2 Precision Alloys |
| Industrial chemical synthesis | 2 Water + 1 Volatile Gas | 2 Industrial Chemicals |
| Photonic circuit manufacturing | 1 Sparklight + 1 Ferronium + 1 Industrial Chemicals | 2 Photonic Circuits |
| Ship component manufacturing | 2 Precision Alloys + 1 Photonic Circuit | 1 Ship Components |
| Medicine production | 2 Plants + 1 Industrial Chemicals + 1 Water | 2 Medicines |
| Plant production | 2 Water + 1 Volatile Gas | 3 Plants |
| Ration production | 2 Plants + 1 Water | 3 Rations |

All recipe inputs and outputs must use stable `GoodId` identifiers.

Do not silently alter the quantities.

Voidium remains a physical good.

Dark Matter must have legitimate, defined sources. Do not award Dark Matter simply because a generic refining button was pressed.

Research Data remains non-cargo and must have legitimate research sources and sinks.

### Production job requirements

Implement persistent production jobs with:

- Stable job ID.
- Facility ID.
- Recipe ID.
- Status.
- Input quantities.
- Input reservation/consumption state.
- Output quantities.
- Progress.
- Required duration.
- Start simulation time.
- Last updated simulation time.
- Completion time where applicable.
- Failure or blocked reason where appropriate.

Jobs must:

1. Verify the facility exists and supports the recipe.
2. Verify required operating conditions.
3. Verify sufficient input inventory.
4. Verify available output capacity.
5. Reserve or consume inputs according to one consistent, documented rule.
6. Advance using Starward Calendar simulation time.
7. Stop or pause correctly when required operating conditions are not met.
8. Commit outputs exactly once.
9. Persist their state.
10. Resume correctly after save/load.

Prevent duplicate completion, duplicate output, negative inputs, and repeated input consumption.

A job must never finish by placing its output in an arbitrary inventory.

Output belongs in the facility's output buffer unless a clearly defined recipe or facility rule specifies otherwise.

If the output buffer is full, the job must not silently discard production.

The UI must show enough information for the player to understand the job's status, inputs, outputs, time remaining, and any blocking condition.

## 4.6 Unified simulation and power foundations

All economic progression must use the existing Starward Calendar.

Do not create a separate economic clock.

Production and economic state must obey:

- Pause.
- Critical-event pause.
- Simulation speed.
- Offline progression limits.
- Save/load.
- Sector transitions.

A paused simulation must not advance economic jobs.

A speed multiplier must affect economic progression consistently.

Offline catch-up must be bounded and deterministic.

The same elapsed simulation interval must never be applied twice.

Use existing power architecture where possible.

Phase C must establish meaningful facility power requirements and operational-state checks.

Do not create a second power system.

If a facility has insufficient power, its operation must behave according to its defined rules. It must not continue producing as if fully powered.

Do not introduce arbitrary free energy.

## 4.7 Progressive exploration and charting

Preserve the distinction between:

- A system being generated.
- A system being revealed.
- A system being charted.
- A system being entered.
- A planet or moon being surveyed.
- A deposit being discovered.
- Commercial infrastructure being discovered.

The starting region should remain charted according to the existing agreed progression.

Farther systems should progressively become less charted.

Some systems may be partially known.

Some may remain completely undiscovered.

A charted system may still contain unsurveyed planets and undiscovered deposits.

Surveying must reveal actual information.

It must not automatically grant ownership, commercial permissions, market stock, facilities, or settlements.

Preserve deterministic procedural generation and save compatibility.

Do not reintroduce the previously reported system-discovery leak after saving and reopening the Android application.

Passive scanning must remain governed by the existing scanner power, range, calendar, and discovery rules.

Any offline discoveries must be visible to the player through clear feedback. Do not silently change the map.

## 4.8 Research report commerce

Implement the foundational exploration-report system described in Phase B.

Research reports should represent unique discoveries, not repeatable generic rewards.

The system must support reports for:

- System discoveries.
- Planetary surveys.
- Deeper research findings.

Each report requires a stable identity derived from the relevant discovery and research context.

A report must be sellable only once globally.

Selling a report must never erase:

- The player's Codex knowledge.
- System discovery.
- Map information.
- Planetary survey progress.
- Deposit knowledge.
- Existing discoveries.

Report value should be determined by meaningful factors such as:

- Planetary tier.
- Rarity.
- Research depth.
- Discovery type.

Research Data must not automatically be created by selling a report.

Research buyers must physically exist, be operational, and be accessible according to the established docking and facility rules.

Do not invent a remote research buyer simply to make the feature convenient.

This is foundational research commerce. The full market and commercial relationship system remains Phase E.

## 4.9 NPC economy foundations

NPC economic entities must obey the same fundamental physical rules.

Establish the data and simulation foundations for:

- Finite inventories.
- Finite purchasing reserves.
- Actual production and consumption.
- Facility-based production.
- Input requirements.
- Storage limits.
- Time-based progression.

NPCs must not have unlimited buying power.

NPCs must not create goods from nothing.

NPCs must not replenish inventory through arbitrary automatic market regeneration.

NPC production must be backed by facilities, inputs, and actual operations.

NPC consumption must reduce actual inventory.

Do not build the complete market relationship, trade network, or commercial AI planned for Phase E. This phase establishes the persistent economic entities and their basic simulation rules.

## 4.10 Retire and replace obsolete prototype mechanics

Audit all existing sources and sinks of Credits, Research Data, Dark Matter, and physical goods.

The following prototype behaviors must be retired or replaced when their new equivalents are ready:

- Synthetic market production.
- Automatic market cash generation.
- Instant refinery cash-out.
- Old outpost ore processing.
- Passive fleet rewards.
- Unbacked contracts.
- Passive outpost Research Data generation.
- Repeatable survey or probe rewards that create unlimited goods or Data.

Do not simply delete working player functionality before a legitimate replacement exists.

Where a later phase owns the replacement:

- Preserve compatibility.
- Keep the old mechanic safely disabled or restricted.
- Make its temporary status explicit.
- Do not let it continue generating unlimited resources.
- Record the dependency in `Docs/Phase_C.md`.

In particular:

**No free Credits. No free physical goods. No synthetic inventory replenishment. No unexplained resource generation.**

Every balance change must have a traceable source.

Every physical quantity must have a traceable source and location.

---

# 5. SAVE COMPATIBILITY — EXTREMELY IMPORTANT

The current game uses deterministic generation and delta-based persistence.

The existing agreed architecture recommends preserving `SCHEMA_VERSION = 3` through additive optional fields where possible.

Do not bump the schema version merely for convenience.

Do not reset player saves.

Do not delete save slots.

Do not invalidate existing player progress.

Do not overwrite existing inventory quantities with new defaults.

Do not regenerate already depleted deposits as full deposits.

## 5.1 Persistence requirements

Every mutable economic field must be serialized and restored.

This includes:

- Deposit remaining quantities.
- Deposit survey state.
- Depleted status.
- Facility modifications.
- Facility ownership and operating state.
- Facility input buffers.
- Facility output buffers.
- Active production jobs.
- Production job progress.
- Production job input/output commitment state.
- Market inventory and liquidity where applicable.
- NPC economic inventory and budgets.
- Unique research report sale state.
- Sector economic simulation watermarks.
- Any new persistent economic records.

Deterministic base definitions should be regenerated from their stable seeds where appropriate.

Mutable state must be saved as deltas or persistent records.

Never rely on a field surviving merely because it exists in memory.

## 5.2 Existing v3 saves

Implement safe compatibility for existing Schema v3 saves.

On an old save with no new economic fields:

- Preserve Credits exactly.
- Preserve Research Data exactly.
- Preserve Dark Matter exactly.
- Preserve ship cargo exactly.
- Preserve existing station warehouses.
- Preserve existing outpost storage.
- Preserve fleet cargo.
- Preserve claimed-station state where legitimate.
- Preserve existing discoveries and charting.
- Preserve calendar progression.
- Preserve existing activities and reservations.

New deterministic deposits may be initialized from the existing sector seed.

New facility baselines may be derived from existing station and outpost capabilities.

Missing optional mutable fields must receive safe, deterministic defaults.

Do not initialize an old save in a way that creates duplicate cargo, free Credits, free Data, or duplicated facility inventories.

Do not silently migrate faction-owned stations into player-owned stations.

Preserve Helios Anchor's League ownership and legitimate player starter storage access.

## 5.3 Inactive sectors and offline simulation

The archived save plan identifies a significant architectural requirement:

Economic state must remain correct when the player leaves a sector and later returns.

Use simulation timestamps or equivalent watermarks to prevent:

- Double simulation.
- Missed simulation.
- Repeated production completion.
- Repeated resource extraction.
- Repeated market or NPC inventory generation.

Offline catch-up must be bounded.

Do not allow a long period away to cause uncontrolled production or enormous economic changes.

A sector must not be simulated twice because both offline progression and sector re-entry apply the same elapsed time.

Document the exact catch-up policy.

## 5.4 Migration tests

Add tests using representative legacy Schema v3 payloads.

At minimum verify:

1. An old save loads without a schema error.
2. Existing Credits and resources remain unchanged.
3. Existing cargo remains unchanged.
4. Existing station storage remains unchanged.
5. Existing outpost storage remains unchanged.
6. Existing fleet cargo remains unchanged.
7. Existing charting and discoveries remain intact.
8. Helios Anchor remains League-owned.
9. Deterministic deposits are initialized consistently.
10. Deposit depletion survives save/load.
11. Facility inventories survive save/load.
12. Production jobs resume without duplicate input consumption.
13. Completed jobs do not produce outputs twice.
14. Inactive-sector catch-up does not double-tick.
15. Switching save slots does not leak economic state between slots.

If a schema bump becomes genuinely unavoidable, stop and document why, then implement a tested explicit migration path. Never reject old saves without a migration strategy.

---

# 6. PLAYER-FACING INTEGRATION

Phase C is not a backend-only exercise.

The player must be able to understand the physical economy through the existing interface.

However, do not redesign the whole UI.

Reuse existing panels, contextual drawers, inventory views, commodity detail surfaces, and interaction patterns.

The minimum usable experience should make it possible to:

- Inspect a surveyed deposit.
- Understand what resource it contains.
- See its remaining quantity.
- Inspect a facility and its capabilities.
- Understand why a facility can or cannot operate.
- Inspect facility input and output inventories.
- Understand where each physical item is stored.
- See an active production job.
- Understand its inputs, outputs, progress, and blocking conditions.
- Distinguish private storage from commercial stock.
- Understand why an item cannot be sold from its current location.
- See research reports and whether they have already been sold.

All displayed information must come from authoritative runtime data.

Do not invent descriptions, recipes, quantities, or facility capabilities in the UI.

Use the existing shared information/detail mechanism where appropriate.

Do not create a new disconnected description system.

Keep the landscape layout, map visibility, touch targets, and global text-size setting intact.

Do not introduce misleading buttons for functionality that does not exist.

---

# 7. TESTING AND ECONOMIC INVARIANTS

Build a substantial test suite for Phase C.

Do not simply add tests that check whether interfaces or arrays exist.

Test real state transitions and actual economic outcomes.

## 7.1 Goods and classification

- All 16 physical goods have unique stable IDs.
- All physical goods have valid weights and classifications.
- The three non-cargo resources never enter physical inventory.
- Existing goods remain compatible with old saves.
- Unknown or invalid goods cannot silently enter inventories.

## 7.2 Deposits

- Generation is deterministic.
- Different POIs can have distinct deposit definitions.
- Surveying reveals existing deposits.
- Surveying does not create resources.
- Extraction cannot exceed remaining quantity.
- Depleted deposits remain depleted.
- Save/load preserves remaining quantity and survey state.
- Repeated surveys cannot farm resources.

## 7.3 Facilities and production

- Facility capability checks are enforced.
- Unsupported recipes cannot start.
- Missing inputs prevent job start.
- Inputs are reserved or consumed exactly once.
- Output capacity is enforced.
- Power requirements are enforced.
- Jobs advance only through simulation time.
- Pausing stops progress.
- Speed changes affect progress consistently.
- Jobs survive save/load.
- Jobs cannot complete twice.
- Output cannot appear in an arbitrary inventory.
- Full buffers cannot silently destroy output.

## 7.4 Logistics

- Seven containers remain separate.
- Transfer removes items from the source.
- Transfer adds the same quantity to the destination.
- Capacity limits are enforced.
- Reservations cannot be transferred or sold.
- Remote transfers are rejected.
- Unclaimed NPC storage cannot be used as private player storage.
- Market stock is never treated as a warehouse.
- Station storage cannot be sold as ship cargo.
- Fleet cargo remains separate from flagship cargo.

## 7.5 Research reports

- Unique reports have stable identities.
- A report cannot be sold twice.
- Selling a report does not erase knowledge.
- Research Data is not generated by report sale.
- Inaccessible research facilities cannot buy reports.
- Buyer budgets are finite.

## 7.6 NPC economy

- NPC production requires inputs and facilities.
- NPC consumption reduces inventory.
- NPC budgets are finite.
- Missing inputs prevent production.
- NPC inventories persist.
- NPC inventory does not regenerate arbitrarily.

## 7.7 Simulation and saves

- Economic progression stops when paused.
- Economic progression respects speed.
- Offline progression is bounded.
- Sector re-entry does not double-tick.
- Save-slot isolation remains intact.
- Old v3 saves load safely.
- New economic fields survive repeated save/load cycles.

## 7.8 Regression coverage

Do not break:

- Navigation.
- Local movement.
- Continuous ship movement.
- Docking and undocking.
- Exploration and probes.
- Scanner behavior.
- Crew.
- Ship power.
- Cargo.
- Station services.
- Existing market trading.
- Android lifecycle behavior.
- Save-slot isolation.
- Global text sizing.
- Landscape layout.

Run all existing tests, not just the new Phase C tests.

---

# 8. IMPLEMENTATION ORDER

Use this internal sequence to manage dependencies while delivering the complete assignment:

1. Establish the baseline and complete the actual-source verification matrix.
2. Finalize the goods catalogue and classifications.
3. Implement deterministic natural deposit definitions and mutable deposit state.
4. Implement facility definitions, instances, and legacy mappings.
5. Extend the existing logistics system to support all seven containers.
6. Implement the recipe catalogue and persistent production-job foundations.
7. Integrate facility power and Starward Calendar progression.
8. Implement unique research report identities and sale persistence.
9. Establish finite NPC economic inventories and budgets.
10. Integrate all new mutable state into save serialization and hydration.
11. Implement safe old-v3 compatibility and inactive-sector catch-up.
12. Integrate the minimum necessary player-facing interfaces.
13. Retire or safely disable obsolete prototype resource-generation paths.
14. Add comprehensive tests and regression coverage.
15. Run full verification.
16. Review the complete diff.
17. Commit and push.

These are implementation dependencies, not new development phases.

Do not skip persistence until the end. Design and test serialization alongside each new state structure.

---

# 9. STRICTLY OUT OF SCOPE

Do not implement the following in Phase C:

### Phase D — Production and resource extraction expansion
- Advanced extraction progression.
- Extensive industrial operation expansion.
- Advanced mining operations and extraction gameplay.
- Broad production-chain expansion beyond the agreed foundational recipes.

### Phase E — Markets and commerce
- Complete producer/consumer market networks.
- Full market AI and commercial relationships.
- Advanced trade-route simulation.
- Comprehensive dynamic market behavior.
- Major market interface redesign.
- Full economic balancing across the universe.

### Phase F — Player industry
- Full player-owned industrial empire.
- Large-scale facility construction progression.
- Extensive player-owned industrial infrastructure.
- Full station ownership and development progression.

Do not use Phase C as an excuse to introduce unrelated features.

Do not expand the scope into faction warfare, orbital mechanics, shipbuilding progression, new navigation systems, or unrelated UI work.

---

# 10. VERIFICATION AND DELIVERY REQUIREMENTS

Execute actual commands in the synchronized repository.

At minimum:

```bash
npm ci
npm test
npm run lint
npm run build
```

Run any additional migration, integration, or Android checks required by the changes.

If Android generated assets need regeneration, use the existing Capacitor workflow and respect its Git ignore rules.

Do not modify the Android package identity, landscape orientation, or application signing configuration.

Do not claim a test passed unless it was actually executed.

Do not claim physical-device testing unless it was performed on a real device.

## 10.1 Review the complete diff

Before committing:

- Review every changed file.
- Confirm no unrelated UI or gameplay redesign occurred.
- Confirm no save slots or user data were deleted.
- Confirm all old identifiers remain compatible.
- Confirm no unexplained resource generation remains in the Phase C paths.
- Confirm no duplicate economic engine was introduced.
- Confirm Phases D, E, and F were not implemented prematurely.
- Confirm `Docs/OLD/` was preserved.

## 10.2 Required documentation

Create and maintain:

`Docs/Phase_C.md`

It must include:

1. Phase C objectives.
2. Original architecture recovered from Phase B.
3. Historical claims verified against source.
4. Before-and-after implementation matrix.
5. Data model and system architecture.
6. Goods catalogue and classifications.
7. Deposit generation and persistence rules.
8. Facility definitions and operational rules.
9. Seven inventory containers and transfer rules.
10. Recipe and production-job definitions.
11. Simulation and power integration.
12. Research report system.
13. NPC economic foundations.
14. Save compatibility and migration behavior.
15. Obsolete mechanics retired or restricted.
16. Player-facing changes.
17. Files changed.
18. Tests added and their actual results.
19. Existing regression test results.
20. Known limitations and deferred Phase D/E/F dependencies.

Update `Docs/latest_answer.md` with a concise handover summary and actual verification results.

Keep `Docs/latest_prompt.md` as the active prompt/handover file. Do not replace the detailed Phase C document with a short prompt summary.

---

# 11. GIT COMMIT AND PUSH

This assignment is not complete until it is committed and pushed to GitHub.

Use a descriptive commit message:

`feat(economy): implement phase C economic core and persistence`

Push to:

`ashiuo/Starward`, branch `main`.

If GitHub synchronization or credentials are unavailable, report the exact blocker. Do not pretend the work has been pushed.

Do not leave the implementation stranded in an unsynchronized AI Studio workspace.

---

# 12. FINAL REPORT

After implementation, provide a factual report covering:

### A. Phase C completion
- Which systems were implemented.
- Which existing systems were extended.
- Which prototype mechanics were retired or restricted.
- Which requirements remain incomplete.

### B. Historical reconciliation
- Which claims in the old Phase C report were actually true.
- Which claims were unsupported or incorrect.
- Which unfinished requirements from the archived Phase B documents were recovered and implemented.

### C. Technical implementation
- Main files changed.
- New data structures.
- Persistence changes.
- Migration strategy.
- Simulation integration.
- Physical inventory rules.

### D. Verification
- Exact test count.
- Passed and failed tests.
- TypeScript/lint result.
- Production build result.
- Save migration test results.
- Android workflow result if executed.

### E. GitHub delivery
- Commit SHA.
- Branch.
- Push confirmation.
- Link to the commit.

### F. Remaining work
List only genuine unfinished work.

Clearly identify the dependencies reserved for Phase D, Phase E, and Phase F.

Do not declare Phase C complete merely because its document exists or because a test suite passes.

**Phase C is complete only when the runtime implementation, persistence, tests, and documentation agree with each other.**

---

# FINAL DIRECTIVE

Starward already has a substantial foundation. This assignment is intended to connect that foundation into a real, persistent economic system.

Preserve what works. Replace prototype behavior where necessary. Do not throw away the existing architecture. Do not invent a new roadmap.

The player should eventually be able to look at a planet, understand what resources actually exist there, establish the appropriate infrastructure, extract those resources, process them, store the results, transport them, and use them in a meaningful economy.

Phase C lays the persistent foundation for that experience.

**Implement Phase C completely, verify it honestly, document it in `Docs/Phase_C.md`, and push the finished work to GitHub `main`.**
