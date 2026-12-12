# STARWARD — PHASE B: ECONOMIC DATA MODEL & SAVE COMPATIBILITY

You are working on Starward, an existing Vanilla TypeScript + Vite space exploration and management game.

Read these documents first:

- `Docs/latest-prompt.md` — Commerce & Economy Design.
- `Docs/phase-a-economy-audit.md` — Existing Economy Audit.

Your task is to transform the audit and design into a concrete, implementation-ready technical architecture.

## IMPORTANT: DESIGN ONLY

Do not implement production, mining, trading, market simulation, new UI, or gameplay behavior.

Do not modify existing TypeScript source files.

Do not change the save schema version.

Your task is to design the data structures, relationships, persistence strategy, and migration plan before implementation begins.

## 1. Preserve the existing architecture

- Keep Vanilla TypeScript + Vite + existing DOM/SVG architecture.
- Do not migrate to React or another framework.
- Do not replace existing systems wholesale.
- Reuse existing goods, inventory, market, procedural generation, and save systems where appropriate.
- Do not create a second parallel economy.
- Preserve existing identifiers wherever possible.
- Maintain save compatibility.
- No orbital mechanics. Planets and moons remain at fixed positions.

## 2. Design the goods catalogue

Audit all 11 existing goods and map each existing ID into a coherent taxonomy:

- Raw natural resources.
- Intermediate materials.
- Finished goods.
- Consumables.
- Components and equipment.
- Special non-cargo resources.

Explain how existing goods such as `ferronium`, `rarium`, `aetherium`, `sparklight`, `plants`, `vitamins`, and `medicines` fit into the new taxonomy.

Identify only the additional goods genuinely needed for the first production chains.

For every proposed good, document:

- Stable ID.
- Classification.
- Physical cargo status.
- Cargo weight.
- Purpose.
- Production source or recipe.

Research Data, Dark Matter, and Credits must remain separate from physical cargo.

Do not rename or delete existing IDs casually.

## 3. Design natural resource deposits

Planets, moons, and asteroids need persistent natural resource deposits.

Define a model supporting:

- Stable deposit identity.
- Resource type.
- Remaining quantity.
- Quality or concentration.
- Extraction difficulty.
- Extraction rate.
- Discovery and survey state.
- Depletion.
- Suitable extraction capabilities.

Distinguish clearly between:

1. A planet having geological potential.
2. A deposit being discovered.
3. An extraction facility operating.
4. Physical material being produced.
5. Material entering an inventory.

A deposit is not cargo and is not market stock.

Use deterministic procedural generation based on stable system and celestial-body identifiers. Re-entering a system must not regenerate its deposits.

Not every planet should have every resource.

## 4. Design facilities and infrastructure

Create a reusable facility model that can eventually support:

- Mines.
- Water extractors.
- Atmospheric harvesters.
- Farms.
- Refineries.
- Alloy foundries.
- Chemical plants.
- Electronics factories.
- Pharmaceutical facilities.
- Component manufacturers.
- Shipyards.
- Research facilities.
- Storage facilities.

A facility should support appropriate properties such as:

- Stable identity.
- Facility type.
- Level or capacity.
- Operational state.
- Required capabilities.
- Energy demand.
- Construction or upgrade state.
- Ownership or operator.
- Production configuration.

Do not force every facility to use every field.

Most importantly, distinguish a station's specialization label from the facilities it actually owns. A station being called an industrial station must not automatically manufacture goods.

## 5. Design recipes and production jobs

Define data-driven production recipes.

A recipe should describe:

- Required inputs and quantities.
- Outputs and quantities.
- Required facility.
- Energy requirements.
- Cycle duration.
- Production capacity.
- Optional by-products.

Design persistent production jobs or queues.

Document how production handles:

- Missing inputs.
- Insufficient energy.
- Full output storage.
- Disabled facilities.
- Depleted deposits.
- Interrupted production.
- Saving and reloading during a production cycle.

Inputs must not be consumed twice, and outputs must not be generated twice after loading a save.

Production must never create goods without the required inputs.

## 6. Design economic locations and ownership

Define the relationships between:

- Celestial body or POI.
- Station or settlement.
- Owner.
- Operator.
- Facilities.
- Inventories.
- Market.
- Access policy.

A location can exist without a market.

A station can have facilities without being a commercial trading hub.

Clarify the current contradiction in which the anchor station has faction identity while also being marked claimed.

Distinguish:

- Faction ownership.
- Independent ownership.
- Corporation ownership.
- Player ownership.
- Player storage rights.
- Claim or lease rights.
- Market access.

Do not use one `claimed` boolean to represent all these concepts.

Keep faction diplomacy manageable. We need ownership and meaningful access rules first, not a massive political simulation.

## 7. Design the inventory relationships

Map the proposed model onto the existing logistics abstraction.

Account for:

- Ship cargo.
- Station storage.
- Outpost storage.
- Market stock.
- Facility input storage.
- Facility output storage.
- Fleet inventory, if genuinely needed.

Explain whether facility buffers are separate inventories or reserved quantities in a shared location inventory.

Prevent the same physical goods from being counted simultaneously in a market, warehouse, and facility buffer.

Respect cargo capacity, reservations, and access permissions.

Address the existing bug that allows warehouse transfers at unclaimed NPC stations.

## 8. Save compatibility and migration

This is one of the most important parts of the assignment.

Inspect the actual schema v3 structures:

- `PoiDelta`.
- `NodeDelta`.
- `SectorDelta`.
- `CompactSavePayload`.
- `dehydrateSector`.
- `hydrateSector`.
- `dehydrateState`.
- `hydrateState`.

For every new mutable field, document:

- Its authoritative owner.
- Where it is saved.
- How it is restored.
- Whether it is deterministic or mutable.
- How inactive sectors preserve it.
- What happens when an existing v3 save is loaded.

Preserve existing:

- Credits.
- Research Data.
- Dark Matter.
- Ship cargo.
- Cargo reservations.
- Station warehouses.
- Outpost storage.
- Market inventories.
- Discovered systems and POIs.
- Ownership/claim state where possible.
- Existing activities and upgrades.

Do not silently reset old saves.

Do not change the schema version in this task. Recommend a version bump only if necessary and explain the migration requirements.

## 9. Simulation time

The Phase A audit identified that market simulation currently uses wall-clock time outside calendar pause and speed rules.

Design one consistent economic time contract:

- Starward Calendar simulation time is authoritative.
- Pause and simulation speed must be respected.
- Offline progression must be bounded.
- Inactive sectors must not duplicate production or consumption.
- Production jobs must not complete twice.
- The economy must not introduce a competing clock.

Do not implement the simulation loop.

## 10. First production chains

Design a small, coherent first group of production chains:

1. Natural resource extraction.
2. Raw material refining.
3. Intermediate material manufacturing.
4. Finished goods production.
5. One suitable planetary agricultural or biological chain.

For each chain show:

- Required deposit or environmental condition.
- Required facility.
- Inputs.
- Outputs.
- Energy requirements.
- Storage destination.
- Possible owner/operator.

Mark all balancing quantities as provisional. Do not invent a huge catalogue.

## 11. Required documentation

Create these files:

### `Docs/phase-b-economic-data-model.md`

The complete proposed data model, TypeScript interface sketches, relationships, diagrams, and rationale.

### `Docs/phase-b-save-migration-plan.md`

Field-by-field persistence and schema v3 compatibility plan.

### `Docs/phase-b-existing-to-proposed-mapping.md`

Map current source types, fields, goods IDs, inventories, and save structures to proposed concepts.

For every item classify it:

- Reuse.
- Extend.
- Migrate.
- Deprecate later.
- Keep separate.

### `Docs/latest_answer.md`

Summarize the design decisions, risks, unresolved questions, and next recommended implementation task.

## 12. Acceptance checklist

Before completing:

- All existing goods IDs have a documented mapping.
- Every proposed physical output has a defined source.
- Deposits are distinct from extracted inventory.
- Station specialization does not imply free production.
- Ownership, claims, access, and storage rights are distinct.
- Inventories cannot duplicate the same goods.
- Every mutable field has a persistence owner.
- Existing v3 saves have a non-destructive migration strategy.
- Economic updates use the Starward Calendar.
- Deterministic generation preserves existing locations.
- No orbital mechanics are introduced.
- No gameplay source code or save schema has been changed.

## Final instruction

This is an architecture and documentation task only.

Do not begin implementation.

Do not rewrite the economy.

Do not create new runtime systems.

Stop when the proposed data model, mapping, and save migration documents are complete.

We will review the design before authorizing Phase C.
