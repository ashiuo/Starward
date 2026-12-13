STARWARD — PHASE C

Complete Grounded Economy, Industrial Production, Exploration Commerce & Galactic Cartography

Repository: "ashiuo/Starward"
Branch: "main"
Implementation: Google AI Studio / Gemini
Architecture: Existing Vanilla TypeScript + Vite + DOM/SVG architecture.

This is a complete implementation assignment. Do not split it into a sequence of small tasks, stop after an audit, or implement only the easiest components. Investigate the existing project, establish how its systems connect, then implement the complete Phase C scope coherently.

Build on the current game. Do not rewrite it.

---

1. REQUIRED PRE-IMPLEMENTATION REVIEW

Before changing code, inspect:

- "Docs/phase-a-economy-audit.md"
- "Docs/phase-b-economic-data-model.md"
- "Docs/phase-b-existing-to-proposed-mapping.md"
- "Docs/phase-b-save-migration-plan.md"
- "Docs/latest_answer.md"
- "Docs/recovery-task-02-finalization-report.md"
- The current source code, tests, persistence and UI.

Verify the actual current implementation rather than assuming previous reports are perfectly accurate.

Reuse existing systems wherever possible, especially:

- Dynamic market pricing and "quoteTrade".
- Cargo weight, reservations and transfer logic.
- Existing local markets and market stock.
- Existing calendar and simulation timing.
- Existing exploration, probes, crew missions and Codex.
- Existing stations, planetary hubs, outposts and facilities.
- Existing power management.
- Existing deterministic procedural generation.
- Existing sparse save and sector-delta serialization.

Do not create parallel systems that duplicate existing functionality.

2. CORE ECONOMIC PRINCIPLES

The economy must be physical, persistent and internally consistent.

- Every physical commodity must have a legitimate source.
- Every manufactured good must have a real recipe.
- Production must consume actual inputs.
- Production must require an operational facility and sufficient power where applicable.
- Natural deposits must be finite.
- Inventories must have real ownership and capacity.
- A physical item must exist in exactly one inventory location at a time.
- Market stock is separate from player storage.
- NPC markets have finite stock and finite purchasing funds.
- No free Credits, infinite goods, arbitrary production or duplicated inventory.
- No remote cargo teleportation.
- No passive fleet income or artificial rewards.
- All economic progression must follow the Starward Calendar.
- Pausing must stop economic production and consumption.
- Simulation speed must affect economic progression consistently.
- Offline and offscreen simulation must be bounded and deterministic.

Discovery, scientific knowledge, physical resources, infrastructure, ownership and commercial access are separate concepts.

3. GALACTIC CARTOGRAPHY AND PROGRESSIVE DISCOVERY

This is a core exploration feature.

The player must not begin in a universe where every system is unknown, nor in one where every system is fully charted.

Implement progressive galactic charting based on distance from the starting region.

Starting region

- Systems in the starting region are already charted when a new game begins.
- Their known identities and positions are visible on the sector map.
- The player should understand the surrounding region without having to discover every nearby system individually.

Intermediate regions

As the player travels farther from the starting point, charting completeness decreases.

Systems may be partially charted:

- Their existence or approximate location may be known.
- Their full identity or details may be incomplete.
- Their celestial bodies may not yet be identified.
- Their resources, installations and other characteristics may remain unknown.

Remote regions

Farther away, the player should encounter completely undiscovered systems.

Discovering one must permanently add it to the player's known universe.

Generation and persistence

- Use deterministic generation and stable system identities.
- Charting should depend on distance and regional generation rules, not arbitrary random changes on every visit.
- Existing discoveries must never disappear or regenerate.
- Preserve known systems in existing saves.
- Keep system charting distinct from planetary surveying.

A charted system may contain completely unsurveyed planets. A partially charted system may contain bodies whose identities are not yet known.

The sector map must communicate these distinctions clearly without overwhelming the player.

4. PERMANENT EXPLORATION KNOWLEDGE

Maintain distinct records for:

1. Galactic charting.
2. System discovery.
3. Celestial body discovery.
4. Surface survey results.
5. Installation discoveries.
6. Probe and deeper research findings.
7. Commercial report identities and sale status.

A survey should permanently update the player's scientific knowledge.

Information may include:

- Planetary characteristics and tier.
- Geological composition.
- Natural deposits.
- Resource concentrations.
- Surface conditions.
- Installations.
- Deeper deposits revealed through probes.
- Unusual scientific phenomena.

The Codex or equivalent knowledge interface must retain these findings permanently.

Selling a research report must never erase or hide the player's knowledge.

The player must retain discovered systems, map information, surveyed planets, geological findings and previously revealed deposits after selling their reports.

5. EXPLORATION DATA AS A COMMERCE SYSTEM

Research information must become a genuine economic product.

Research stations and research offices at eligible stations must be able to purchase exploration data.

Research buyers

A buyer must have:

- A real research facility.
- An operational state.
- A legitimate location and owner/operator.
- A finite, persistent purchasing budget or clearly defined funding model.
- Appropriate access permissions.

The player must physically visit the facility and satisfy its access requirements.

Do not let the player sell reports remotely from the Codex.

Research report generation

Create stable, unique report identities based on the underlying discovery and report type or depth.

Examples:

- Galactic cartographic report for a newly discovered system.
- Planetary survey report.
- Advanced geological report.
- Deep probe research report.
- Exceptional scientific discovery report.

Only generate a report when genuinely new information has been acquired.

Repeated surveys, repeated probe missions and reloads must not manufacture duplicate saleable reports.

Distinct reports from the same body may be sold separately only when they represent genuinely different information.

Report valuation

Credits paid must reflect the actual information value.

Consider:

- Planetary tier.
- Discovery significance.
- Scientific rarity.
- Research depth.
- Whether the system or body was previously unknown.
- Whether the information is routine or genuinely exceptional.

Different planetary tiers should have meaningfully different rewards. Higher-tier discoveries should potentially be worth substantially more than routine surveys.

Completely undiscovered systems and exceptional celestial discoveries should offer particularly valuable cartographic or scientific reports.

Do not use arbitrary rewards that ignore the discovery.

Global one-time sale rule

A research report can only be sold once in the entire game.

Once sold:

- Its sale status is permanently recorded.
- Every other buyer must recognize that it has already been sold.
- Another station or faction cannot purchase the same report.
- Reloading, repeating an interaction, changing sectors or retrying a transaction cannot issue another payment.
- The transaction must be atomic and idempotent.

Selling the report transfers its commercial value, not the player's personal scientific knowledge.

Research budgets

Research facilities must not generate unlimited Credits.

Use finite purchasing funds or a coherent funding mechanism tied to the economic model.

If a facility cannot afford a report, it must decline or offer only what it can legitimately pay.

Research data sales must integrate with the existing Credits economy.

Do not accidentally duplicate exploration rewards, Research Data rewards and commercial payments.

Research Data remains a separate non-cargo resource. A commercial report sale pays Credits; it does not automatically manufacture Research Data.

6. NATURAL RESOURCE DEPOSITS

Implement persistent, deterministic natural deposits for eligible:

- Planets.
- Moons.
- Asteroid belts.
- Other appropriate celestial bodies.

Use body characteristics and stable procedural generation to determine plausible resources.

Examples:

- Basaltic worlds: structural ore and rare minerals.
- Oceanic worlds: water and volatiles.
- Verdant worlds: water, biomass and agricultural potential.
- Cryogenic worlds: subsurface ice and minerals.
- Gas giants: atmospheric resources.
- Moons: resources appropriate to their composition.
- Asteroid belts: finite mineral deposits.

Each deposit needs:

- Stable identity.
- Resource type.
- Total quantity.
- Remaining quantity.
- Quality or concentration.
- Extraction difficulty.
- Appropriate extraction capability.
- Survey/discovery status.

Exploration reveals deposits; it does not automatically extract them.

Deposits must be finite and persistent.

7. FACILITIES AND INDUSTRIAL INFRASTRUCTURE

Implement a persistent facility model using existing station, outpost, activity and power foundations.

A facility should track:

- Stable identity.
- Facility type and level.
- Owner and operator.
- Enabled/disabled state.
- Capabilities.
- Power requirements and availability.
- Input buffer and capacity.
- Output buffer and capacity.
- Target deposit, where applicable.
- Active recipe or job.
- Construction or upgrade progress.

Facility types should include, where appropriate:

- Mine.
- Water Extractor.
- Atmospheric Harvester.
- Farm.
- Refinery.
- Alloy Foundry.
- Chemical Plant.
- Electronics Factory.
- Pharmaceutical Facility.
- Component Manufacturer.
- Shipyard.
- Research Facility.
- Storage Facility.

Reuse existing systems rather than implementing duplicate facility architectures.

A station's specialty or hub archetype must not automatically produce goods. Production requires actual facilities and inputs.

Only installed, generated or constructed facilities can operate.

8. PRODUCTION JOBS AND RECIPES

Implement persistent, data-driven production jobs.

A production job must track:

- Recipe.
- Batch size.
- Duration.
- Progress.
- Start and last simulation timestamps.
- Required inputs.
- Deposit extraction, if relevant.
- Output.
- Operational status.

Production must stop or pause appropriately when:

- Required inputs are missing.
- Power is insufficient.
- Output storage is full.
- The deposit is depleted.
- The facility is disabled.
- The facility is otherwise unable to operate.

Starting, cancelling, saving, reloading and completing jobs must never duplicate or destroy resources.

Use the following initial production chains, adapting IDs to the existing goods catalogue.

Natural extraction

Extract resources such as:

- Stardust Ore.
- Sparklight.
- Rarium.
- Water.
- Volatile Gas.
- Plants or other naturally harvested materials where appropriate.

Refining

- 2 Stardust Ore → 1 Ferronium.

Intermediate manufacturing

- 2 Ferronium + 1 Rarium → 2 Precision Alloys.
- 2 Water + 1 Volatile Gas → 2 Industrial Chemicals.
- 1 Sparklight + 1 Ferronium + 1 Industrial Chemicals → 2 Photonic Circuits.

Finished products

- 2 Precision Alloys + 1 Photonic Circuit → 1 Ship Components.
- 2 Plants + 1 Industrial Chemicals + 1 Water → 2 Medicines.

Agriculture

- 2 Water + 1 Volatile Gas → 3 Plants.
- 2 Plants + 1 Water → 3 Rations.

Balance recipes, durations and quantities so the economy is meaningful and not trivially exploitable.

Research Data remains a separate non-cargo resource earned through appropriate exploration and research activities.

Voidium remains a physical commodity. Dark Matter must come from legitimate voidium refining/containment or established anomaly/jump-related sources. Do not award arbitrary Dark Matter through ordinary refining.

9. CONSTRUCTION, OWNERSHIP AND FACILITY ACCESS

Allow the player to establish appropriate infrastructure at eligible locations.

Use existing stations, outposts and construction foundations.

Construction must:

- Consume actual Credits and required materials.
- Take time using the Starward Calendar.
- Persist across saves and visits.
- Support upgrades that consume their costs when started.
- Prevent cancellation exploits that refund or duplicate resources.

Storage upgrades must expand real storage capacity.

Extraction facilities must require compatible, surveyed deposits.

A research facility must perform actual research-related work or purchase eligible information. It must not be a decorative building.

Ownership and access must be distinct:

- Owner.
- Operator.
- Player storage rights.
- Facility operating rights.
- Commercial market ownership.
- Docking permissions.
- Trading permissions.

Helios Anchor remains League-owned and operated.

The player may retain legitimate starter storage and commercial access without owning the station.

Leasing storage is not station ownership. Claiming a station must not silently transfer faction property.

Preserve existing legitimate player investments in legacy saves.

10. SEVEN DISTINCT INVENTORY CONTAINERS

Preserve these distinct storage scopes:

1. Flagship cargo.
2. Station private warehouse.
3. Planetary outpost storage.
4. Facility input buffer.
5. Facility output buffer.
6. Fleet vessel cargo.
7. Market stock.

Market stock is a commercial inventory, not a logistics warehouse.

Transfers must:

- Require physical access or a legitimate explicitly implemented logistics operation.
- Check capacity.
- Check ownership and access.
- Respect reservations.
- Be atomic.
- Avoid duplicated items.
- Never silently consume facility inputs or move facility outputs.

Discovered remote locations should be inspectable, but must not appear as physically connected transfer destinations.

Full automated logistics networks are outside this phase.

Retire passive fleet rewards that mint Credits, materials or Research Data. Fleet cargo and existing fleet functionality must remain compatible.

11. NPC ECONOMY AND MARKETS

NPC stations and facilities must follow the same economic rules as the player.

Unify existing "HUB_PROFILES" and "HUB_CHAINS" into coherent canonical economic definitions.

Support:

- League.
- Guild.
- Syndicate.
- Independent corporations.
- Neutral locations.
- Player-owned operations.

NPC production must consume inputs, require appropriate facilities and power, and respect storage capacity.

Population consumption must be bounded.

NPC imports and convoy activity may provide limited, consistent economic movement, but must not become an unlimited stock or money generator.

Reuse existing dynamic pricing, "quoteTrade", fees and stock-sensitive pricing.

Selling must respect:

- Buyer purchasing funds.
- Stock capacity.
- Demand.
- Access permissions.
- Market rules.

Buying must respect:

- Actual available stock.
- Player Credits.
- Cargo capacity.
- Access permissions.

A mining facility does not automatically imply a commercial market.

Research offices are a separate type of research buyer and must not be confused with ordinary commodity markets.

12. REMOVE OR RETIRE OBSOLETE ECONOMIC MECHANICS

Replace obsolete systems with the real economy.

Specifically inspect and retire or migrate:

- Synthetic market production in "tickSectorMarkets".
- Instant refinery cash-out in "refineMineralAtStation".
- Old "outpost_process_ore" behavior.
- Passive fleet rewards that mint Credits, Data or materials.
- Unbacked contracts that create arbitrary rewards.
- Passive outpost Research Data generation.

Migrate legitimate existing functionality into the new production and transaction model.

Preserve legitimate Voidium-related mechanics.

Do not simply delete buttons or references and leave broken UI.

If an operation cannot yet function legitimately, present it honestly as unavailable rather than pretending it works.

Do not silently destroy existing save data.

13. ECONOMIC TIME AND POWER

Use the existing Starward Calendar as the single authority for economic progression.

- Paused simulation means no production or consumption.
- Simulation speed affects production and consumption consistently.
- Offline catch-up is bounded.
- Sector catch-up uses persistent timestamps or watermarks.
- Catch-up must not run twice for the same interval.
- Inactive sectors must not generate unlimited production.

Industrial facilities must have real power requirements.

Power availability must depend on actual generation and demand.

When a facility has insufficient power, production must stop or be reduced according to a clearly implemented rule.

Zero-power facilities must not continue producing goods.

Do not introduce another independent economic clock.

14. UI AND PLAYER EXPERIENCE

Keep the game map-first, landscape-first and touch-friendly.

The player should feel like they command a ship in a living universe, not operate a spreadsheet.

Integrate the new systems into existing panels and interactions.

Planetary exploration

Show useful distinctions between:

- Discovered body.
- Surveyed body.
- Revealed deposits.
- Revealed installations.
- Research findings.
- Commercial infrastructure.
- Player facilities.
- Extraction activity.
- Storage.

Research and Codex

Show:

- Known systems.
- Charting completeness.
- Discovered celestial bodies.
- Survey and probe findings.
- Unsold research reports.
- Sold report history.
- Report values where buyers or valuation information is available.

Selling a report must not erase its associated knowledge.

Facility management

Show:

- Facility status.
- Recipe or operation.
- Input and output buffers.
- Power availability.
- Production progress.
- Construction or upgrade progress.
- Relevant limitations and missing requirements.

Market interface

Keep the local market interface understandable and grounded.

Show local stock, needs, pricing and production context without turning it into an overwhelming spreadsheet.

Cargo transfers

Clearly distinguish physically accessible storage from remote locations that can only be inspected.

Do not expose fake or impossible transfer actions.

Navigation and map

Preserve free coordinate plotting and fixed celestial positions.

Do not reintroduce planetary orbits or orbital mechanics.

15. SAVE COMPATIBILITY AND DATA PERSISTENCE

Preserve the current save format and Schema v3 wherever possible.

Do not bump the schema merely for convenience.

Persist all required new state, including:

- Natural deposits and remaining quantities.
- Facilities and ownership.
- Production jobs and progress.
- Input/output buffers.
- Market stock and purchasing funds.
- Economic simulation watermarks.
- Galactic charting state.
- System and celestial discoveries.
- Survey and probe findings.
- Research report identities.
- Research report sale status.
- Research facility purchasing funds.

Ensure sector-delta serialization and dirty-state detection include every new field.

Hydration must be deterministic.

Preserve existing:

- Explored systems.
- Surveyed planets.
- Probe findings.
- Cargo.
- Station warehouses.
- Outposts.
- Fleet data.
- Market stock.
- Player investments.
- Existing discoveries.

Do not reset the player's knowledge during migration.

Helios Anchor must remain League-owned, while existing legitimate player storage and commercial rights are preserved.

Old passive fleet orders must not resume generating free rewards.

If a schema migration is genuinely unavoidable, implement an explicit tested migration. Never discard existing data.

16. TESTING AND VERIFICATION

Add meaningful engine-level tests, not just U
