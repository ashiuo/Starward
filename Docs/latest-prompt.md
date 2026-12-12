# Starward — Commerce & Economy Design

**Status:** Initial architecture specification  
**Project:** Starward  
**Implementation:** Vanilla TypeScript + Vite  
**Core principle:** Every resource has an origin, every product has a production process, every market has a physical location, and every important economic location persists.

---

## 1. Vision

Starward's universe should contain an interconnected economy.

Planets provide natural resources and biological opportunities. Extraction facilities exploit those resources. Industrial stations transform raw materials into intermediate and finished goods. Settlements and facilities consume goods. Markets connect producers and consumers. Factions own and operate economic infrastructure. The player participates through exploration, mining, transportation, manufacturing, construction, and trade.

The economy must create meaningful gameplay rather than merely provide menus for buying and selling.

The player should be able to discover an economically valuable planet, establish extraction operations, transport materials, supply factories, exploit shortages, build infrastructure, and eventually operate an economic network.

## 2. Fundamental principles

1. Goods must have a source.
2. Production requires appropriate inputs, facilities, energy, and capacity.
3. Natural resources do not automatically become commercial inventory.
4. A planet's resources and environment determine what can potentially be produced there.
5. Stations specialize in activities supported by their facilities and supply chains.
6. Every market belongs to a specific location.
7. Trading requires actual goods, available cargo capacity, credits, and valid market access.
8. Factions own and operate persistent locations.
9. Production, consumption, imports, exports, and player transactions change local inventories.
10. Economic state must persist when the player leaves a system.
11. The player must be able to influence local economies.
12. No unlimited or unexplained credit, cargo, material, or Research Data generation.

## 3. Economic resource categories

### 3.1 Natural resources

Resources occurring naturally at planets, moons, asteroids, and other suitable locations.

Examples include:
- Iron ore
- Copper ore
- Rare minerals
- Crystalline deposits
- Water ice
- Organic compounds
- Atmospheric gases
- Biological resources

The actual resource catalogue must be reconciled with Starward's existing goods and deposit definitions before implementation.

Natural deposits have properties such as:
- Resource type
- Estimated quantity
- Concentration or quality
- Extraction difficulty
- Extraction rate
- Discovery status
- Depletion state

A deposit is not an inventory. It represents a source from which infrastructure or an appropriate activity can extract materials.

### 3.2 Intermediate materials

Materials produced by processing raw resources.

Examples:
- Refined metals
- Alloys
- Industrial chemicals
- Processed biological compounds
- Electronic substrates
- Construction materials

### 3.3 Finished goods

Products ready for consumption, sale, construction, or further use.

Examples:
- Food
- Medical supplies
- Electronics
- Machinery
- Ship components
- Industrial equipment
- Pharmaceuticals

### 3.4 Energy and operational inputs

Energy and other operational requirements used by extraction and production facilities.

Energy must be accounted for in production. A facility without sufficient power cannot operate at full capacity.

### 3.5 Research Data

Research Data remains a distinct scientific resource.

It is not ordinary physical cargo and must not be treated as a normal commodity. Exploration, scientific activities, and research systems provide its legitimate sources and uses.

Any future commercial scientific services must be designed separately from ordinary physical trading.

### 3.6 Credits

Credits are the economy's medium of exchange.

Credits move between the player and economic entities through actual transactions. They must not be generated simply because a player activates a trade or fleet order.

---

## 4. Planetary resources and production

Every generated celestial body may have characteristics that influence its economic potential.

Examples:
- Geological composition
- Mineral deposits
- Surface conditions
- Water availability
- Atmospheric composition
- Biological potential
- Environmental suitability

These characteristics determine what activities are possible.

### 4.1 Resource availability versus exploitation

A planet containing iron does not automatically produce iron ore.

Production requires suitable infrastructure or an explicitly supported extraction activity.

For example:

Iron deposit → Mining facility → Iron ore inventory.

Likewise:

Suitable agricultural environment → Agricultural infrastructure → Food inventory.

A resource can exist without being discovered, exploited, or commercially available.

### 4.2 Discovery progression

Keep separate states for:
- Celestial body discovered.
- Body surveyed.
- Resource deposits identified.
- Commercial infrastructure identified.
- Market access established.

Discovering a planet must not reveal all its economic information.

Surveying reveals scientific information. Commercial infrastructure and market access are separate matters.

### 4.3 Planetary infrastructure

Possible infrastructure categories:
- Mining operations
- Water extraction
- Atmospheric harvesting
- Agriculture
- Biological cultivation
- Research facilities
- Industrial settlements
- Storage facilities
- Commercial ports

Infrastructure must have construction costs, operational requirements, output capacity, and persistence.

Not every planet needs infrastructure. Many locations should remain undeveloped.

---

## 5. Industrial stations and production

Stations are economic entities with defined facilities.

Possible facilities:
- Ore refineries
- Alloy foundries
- Chemical plants
- Electronics factories
- Pharmaceutical plants
- Food processors
- Component manufacturers
- Shipyards
- Research laboratories
- Storage and distribution facilities

A station's specialization should emerge from its facilities, resources, faction identity, and economic role.

### 5.1 Production recipes

Every production process is defined by a recipe.

A recipe contains:
- Required inputs and quantities
- Produced outputs and quantities
- Production duration
- Energy requirements
- Facility requirements
- Production capacity
- Optional by-products

Illustrative example:

**Iron refinery**
- Input: Iron ore
- Input: Energy
- Output: Refined iron

**Alloy foundry**
- Input: Refined iron
- Input: Rare minerals
- Input: Energy
- Output: Advanced alloys

**Electronics factory**
- Input: Refined metals
- Input: Rare minerals
- Input: Energy
- Output: Electronics

**Pharmaceutical plant**
- Input: Organic compounds
- Input: Industrial chemicals
- Input: Energy
- Output: Pharmaceuticals

Exact quantities, production durations, and balancing values are deferred until the existing goods catalogue has been audited.

### 5.2 Production rules

A production facility:
1. Checks whether it has the required facility.
2. Checks input inventory.
3. Checks available energy.
4. Checks remaining production capacity.
5. Consumes inputs when production begins or according to a defined production cycle.
6. Produces outputs when the cycle completes.
7. Adds outputs to local inventory, subject to storage capacity.

Production must never create outputs without consuming the appropriate inputs.

If an input is unavailable, production stops or slows according to its operating rules.

If storage is full, production must stop, pause, or handle output according to an explicit overflow policy. It must not silently discard valuable goods.

---

## 6. Consumption and demand

Locations consume resources for different reasons.

Examples:
- Settlements consume food, water, and medical supplies.
- Industrial stations consume energy, metals, and chemicals.
- Shipyards consume components and construction materials.
- Research facilities consume specialized equipment and materials.

Consumption influences inventories and prices.

Demand should be associated with the location's population, facilities, production recipes, and economic role.

A shortage should have consequences:
- Reduced inventory
- Higher purchase prices
- Increased demand
- Reduced production where inputs are missing
- Potentially reduced services or operational capacity

Consumption must be bounded and explainable. Background simulation must not destroy inventories arbitrarily.

---

## 7. Markets and trade

### 7.1 Local markets

Every market belongs to a location.

There is no universal market accessible from anywhere.

Potential trading locations:
- Commercial stations
- Trading hubs
- Industrial stations with commercial facilities
- Planetary settlements with ports or markets
- Player-owned facilities with appropriate commercial infrastructure

An empty planet or an undiscovered location does not provide a market.

### 7.2 Access requirements

Market access depends on:
- Location discovery
- Required commercial information being available
- Actual commercial infrastructure
- Physical presence where required
- Docking or landing requirements
- Faction permissions
- Any applicable hostility or embargo restrictions

The engine must enforce access rules. Hiding a market interface is not sufficient.

### 7.3 Buying

A purchase requires:
- Accessible market
- Available stock
- Sufficient credits
- Sufficient cargo capacity
- Valid quantity

A successful transaction:
- Deducts credits.
- Removes goods from local inventory.
- Adds goods to player cargo.
- Records the transaction.

All changes must be atomic.

### 7.4 Selling

A sale requires:
- Accessible market
- Goods in player cargo
- Buyer willing and able to purchase
- Available storage capacity where applicable
- Valid price and quantity

A successful transaction:
- Removes goods from player cargo.
- Adds goods to local inventory.
- Transfers credits to the player.
- Records the transaction.

### 7.5 Prices

Prices should be influenced by:
- Current local inventory
- Demand
- Production
- Consumption
- Import and export activity
- Scarcity
- Faction policies and tariffs where applicable

Prices should not be random on every visit.

A market should retain its economic state and price behavior between visits.

### 7.6 Market stock

Market stock comes from:
- Local production
- Imports
- Player sales
- Other explicitly simulated economic activity

It decreases through:
- Player purchases
- Local consumption
- Exports
- Industrial input consumption

No unlimited inventory.

---

## 8. Factions and economic ownership

Every significant generated station or settlement should have an owner.

Ownership may belong to:
- A faction
- An independent organization
- A corporation
- A player-controlled entity

A location should retain:
- Persistent identity
- Owner
- Specialization
- Facilities
- Production and consumption rules
- Market inventory
- Access policy
- Economic state
- Security characteristics

### 8.1 Faction economic identity

Factions should have economic specializations.

Illustrative directions:
- Frontier League: civilian settlements, agriculture, medicine, infrastructure.
- Industrial organizations: mining, refining, machinery, shipbuilding.
- Research organizations: scientific equipment, advanced materials, research services.
- Independent traders: distribution, logistics, commercial hubs.

These are design examples, not finalized faction assignments.

### 8.2 Ownership and access

Faction ownership can influence:
- Trading permissions
- Tariffs
- Prices
- Services
- Contracts
- Security
- Hostility restrictions

Diplomacy should begin with a manageable set of explicit relationship and access rules, not a complicated political simulation.

### 8.3 Economic networks

A faction may own multiple locations connected through supply chains.

For example:
- A mining colony extracts ore.
- An industrial station refines it.
- A manufacturing station creates components.
- A shipyard consumes components to construct ships.

Locations should be interdependent rather than universally self-sufficient.

---

## 9. Persistent procedural generation

Procedural generation must create persistent economic identities.

When a system is generated for the first time, its important economic locations should receive stable identifiers and generated characteristics.

Generation should establish:
- Location identity and coordinates
- Owner faction or organization
- Natural resource potential
- Facilities
- Specialization
- Production recipes
- Consumption requirements
- Storage capacity
- Market availability
- Access policy
- Initial economic conditions

Use deterministic generation based on stable system and location identifiers.

Re-entering a system must not regenerate its stations, ownership, resource deposits, or economic identity.

Economic state must persist:
- Inventories
- Production progress
- Consumption
- Prices or the inputs needed to derive them
- Ownership
- Player transactions
- Infrastructure condition

The implementation must remain compatible with existing save files. Any necessary schema changes require an explicit migration plan.

---

## 10. Simulation and performance

The economy should advance through controlled simulation updates.

Not every factory needs a continuously running real-time process.

A practical model can calculate production and consumption using elapsed simulation cycles, while retaining enough state to produce consistent results.

Requirements:
- Respect the game's pause and simulation-speed rules.
- Avoid duplicate production updates.
- Prevent offline or elapsed-time calculations from generating unlimited wealth.
- Use deterministic calculations where possible.
- Bound resource consumption and production.
- Keep background simulation efficient across discovered locations.
- Preserve economic consistency when the player returns to a system.

The economic simulation should not introduce another competing clock.

---

## 11. Logistics and the player

The player's ship is part of the economy.

Cargo is physical inventory with capacity constraints.

The player should eventually be able to:
- Buy and sell goods.
- Transport goods between locations.
- Mine and extract resources.
- Store goods at owned or authorized facilities.
- Transfer cargo between ships and facilities.
- Supply production facilities.
- Establish mining and agricultural operations.
- Build and operate factories.
- Develop commercial infrastructure.
- Create trade routes and logistics networks.

Remote trading, remote mining, remote docking, and remote storage access must not be allowed unless a specific implemented service supports them.

NPC logistics can be abstracted initially, but their economic effects must be consistent with the quantities and rules of the simulation.

---

## 12. Economic integrity and anti-exploit rules

The following are non-negotiable:

- No credits generated by fictitious fleet orders.
- No goods sold that were never held in cargo.
- No purchases exceeding local market stock.
- No production without inputs.
- No unlimited surveys producing repeat Research Data.
- No markets exposed solely because a planet was discovered.
- No remote access to facilities without a valid rule.
- No duplicate transactions.
- No inventory regeneration on system re-entry.
- No silent destruction of goods due to capacity or simulation updates.

Transactions and production updates must be validated by the authoritative game engine, not just the UI.

---

## 13. Implementation roadmap

### Phase A — Existing economy audit

Inventory existing:
- Goods and resource definitions
- Planet deposits
- Production systems
- Station types and facilities
- Market and price calculations
- Cargo and storage
- Faction definitions
- Save structures
- Fleet economic activity

Identify reusable systems and gaps. Do not rewrite anything during this audit.

### Phase B — Economic data foundation

Define consistent representations for:
- Goods
- Resource deposits
- Facilities
- Production recipes
- Economic locations
- Inventories
- Market access
- Ownership
- Production state

Preserve compatibility with existing save data.

### Phase C — Production simulation

Implement:
- Resource extraction
- Industrial recipes
- Input consumption
- Output creation
- Capacity and energy checks
- Local inventory persistence

### Phase D — Real commerce

Implement:
- Market access validation
- Buying
- Selling
- Cargo transfers
- Local stock changes
- Credit transfers
- Price calculation
- Transaction records

### Phase E — Faction economies

Implement:
- Persistent ownership
- Specialization
- Faction permissions
- Tariffs and access policies
- Connected production networks

### Phase F — Player industry

Expand into:
- Player-owned mines
- Planetary operations
- Factories
- Storage
- Commercial infrastructure
- Shipyards
- Logistics networks

Do not implement all phases in a single task.

---

## 14. Acceptance criteria

The economic foundation is not complete until these scenarios work:

1. A planet contains a resource deposit but produces nothing without extraction infrastructure.
2. A suitable extraction facility consumes its operational inputs and creates physical resources.
3. A refinery consumes those resources and produces refined materials.
4. A factory consumes refined materials and produces finished goods.
5. Missing inputs prevent production.
6. Energy shortages affect production.
7. Production outputs enter persistent local inventory.
8. A market cannot sell more than its available stock.
9. A player purchase changes both market inventory and ship cargo.
10. A player sale changes both ship cargo and market inventory.
11. Credits change correctly in both transactions.
12. A location retains its owner and economic state after leaving and returning.
13. Faction ownership and permissions affect market access.
14. A newly discovered planet does not automatically expose commercial information.
15. Existing saves load without losing established locations or player inventory.
16. Economic updates do not create money or materials without a defined source.

---

## 15. Design decisions still requiring detailed balancing

The architecture is established, but the following values and content must be determined through the existing game audit:

- Complete goods catalogue and classifications.
- Actual planetary resource distributions.
- Production recipe quantities and durations.
- Facility construction and operating costs.
- Energy consumption and production.
- Storage capacities.
- Population and industrial demand.
- Market pricing formulas.
- Faction specializations and ownership distribution.
- NPC logistics abstraction.
- Economic simulation frequency.

These should not be invented independently by implementation agents. They must be documented and tested against the existing gameplay systems.

---

## Final design principle

Starward is not a collection of independent markets.

It is a persistent economic universe where natural resources, extraction, industry, consumption, logistics, factions, and player activity form interconnected systems.

Every resource has an origin. Every product has a production process. Every market has a location. Every transaction changes the world.
