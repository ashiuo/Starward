STARWARD — POST-PLAYTEST STABILIZATION & EXPERIENCE UPDATE

Unified implementation assignment — Save Integrity, Exploration, Economy, Information Panels & Interface Refinement

You are working on Starward, an existing space exploration and management game.

This is a real implementation assignment. You must inspect the current repository, understand the existing architecture, implement the required improvements, test them, update documentation, and commit the completed work.

This is NOT a request to redesign the game, replace its architecture, or create a new implementation from scratch.

---

0. MOST IMPORTANT OBJECTIVE: PROTECT THE GAMEPLAY

Starward has reached an important milestone.

The game is finally becoming enjoyable during extended gameplay sessions. The player can explore systems, survey planets, collect resources and research data, discover planetary hubs, interact with local markets, trade goods, manage a crew, operate a ship, and interact with stations.

The latest playtest lasted nearly two hours.

The player particularly enjoyed the improved planetary market interface, which displays locally produced goods and products in demand. Selecting a product creates a prepared trade order where the player chooses a quantity and sees transaction details before confirming.

This functionality must be preserved. Do not replace it with an inferior interface or simplify away its gameplay.

The objective is to fix inconsistencies, improve readability, complete existing interactions, and make the experience more coherent.

Absolute rules

1. Preserve all existing working gameplay.
2. Preserve the existing TypeScript, Vite, DOM and SVG architecture.
3. Do not migrate the project to React.
4. Do not introduce an unnecessary new framework or architecture.
5. Do not perform wholesale rewrites.
6. Preserve save compatibility wherever possible.
7. Avoid schema version changes unless genuinely necessary.
8. Do not remove established mechanics to make implementation easier.
9. Do not replace functional systems with mockups, placeholder data, or decorative UI.
10. Do not claim that a feature works unless it actually works.
11. Do not modify unrelated systems merely because they could be redesigned.
12. All gameplay actions must continue to use authoritative game-state logic rather than UI-only changes.

Work carefully, but complete the entire assignment in this update.

1. CRITICAL: SAVE SLOT ISOLATION AND EXPLORATION STATE CORRUPTION

This is the highest-priority issue.

Observed problem

During a fresh game:

- The player reset the game.
- Only Helios Anchor was discovered.
- No additional systems had been scanned.
- The player saved the game in slot 1.
- The save interface automatically displayed the name Vepster Basin, despite the player not having discovered that system.
- The player subsequently saved in slot 2.
- After loading slot 2, the game suddenly displayed nine discovered systems.
- These systems had not been discovered by the player.

This suggests a potential problem involving save-slot isolation, discovery-state initialization, procedural generation, save serialization, or save restoration.

Do not assume the cause. Investigate the actual implementation.

Required investigation

Inspect:

- IndexedDB save-slot implementation.
- Save-slot creation and initialization.
- Serialization and deserialization.
- Delta persistence and dirty-state tracking.
- Discovery and charting data structures.
- System-generation and initialization routines.
- Default game-state creation.
- Save summary generation.
- Slot loading and migration.
- Any shared mutable state between active saves.
- Any cached universe or discovery data surviving a slot switch.
- Any code that derives discoveries from generated systems.

Determine whether:

1. Save slots share mutable references.
2. Loading one slot accidentally retains data from another.
3. Procedurally generated systems are being marked as discovered.
4. Default charting is being confused with player discovery.
5. A save summary displays generated systems rather than genuinely known systems.
6. Discovery flags are initialized incorrectly.
7. Delta serialization fails to remove or replace stale discovery data.
8. Loading a save merges unrelated discovery state into the active game.

Fix the actual root cause.

Required behavioral guarantees

Each save slot must represent an independent game progression.

- Saving slot 1 must never modify slot 2.
- Loading slot 2 must never import discoveries from slot 1.
- Resetting a new game must initialize the correct exploration state.
- Loading a save must restore exactly the discoveries belonging to that save.
- Generated systems must not automatically become discovered.
- Save summaries must not reveal systems the player has not discovered.
- Switching slots must not preserve stale mutable state from the previously loaded game.
- Discovery, charting, scanning and surveying must remain separate concepts.

Essential regression scenario

Create automated tests covering this exact sequence:

1. Start a completely new game.
2. Verify that only the intended starting discovery exists.
3. Verify that other generated systems are not marked discovered.
4. Save to slot 1.
5. Save independently to slot 2.
6. Load slot 1 and verify discovery state.
7. Load slot 2 and verify discovery state.
8. Discover one additional system in slot 1.
9. Save slot 1 again.
10. Load slot 2 and verify it remains unchanged.
11. Reload slot 1 and verify its additional discovery persists.
12. Reset a new game and verify that previous discoveries are not carried over.

Also test save summaries. An undiscovered system must not appear as a known location merely because it has a generated name.

Do not weaken the tests to accommodate incorrect behavior.

2. PRESERVE THE DISTINCTION BETWEEN GALACTIC CHARTING AND PLAYER DISCOVERY

The exploration model must distinguish:

- Generated system: exists in the procedural universe.
- Charted system: its cartographic information is available.
- Discovered system: the player has legitimately discovered it.
- Scanned system: the player has performed the appropriate scan.
- Surveyed body: the player has completed the corresponding planetary survey.
- Deeper reconnaissance: additional information has been obtained through probes or other legitimate exploration actions.

These states must not be treated as interchangeable.

The established design is:

- The starting region is fully charted.
- Nearby systems can be known or charted according to the established progression rules.
- More distant regions become progressively less charted.
- Some systems may be partially charted.
- Some systems may be completely undiscovered.
- A known system can still contain unsurveyed planets.
- Discoveries and research progress persist.

Do not remove this progression or make the entire galaxy known at game start.

A system being generated internally must not automatically reveal it to the player.

Preserve the existing Codex and exploration knowledge system.

3. FIX THE SHARED INFORMATION PANEL INTERACTION

A major issue was found across several interfaces.

Small information-arrow buttons appear to be clickable, but nothing happens.

This occurs in:

- Recruitment Beacon officer cards.
- Crew cards.
- Captain information.
- Crew traits and specialties.
- Product and commodity information.
- Cargo item information.
- Other interfaces using the same information affordance.

The Recruitment Beacon even explicitly says:

"Click ▶ for trait details"

But clicking the arrow does not display the promised information.

Required investigation

Find the shared interaction mechanism behind these controls.

Investigate:

- Event listener registration.
- Dynamic DOM rendering and event delegation.
- Button propagation and nested click handlers.
- Overlay and modal state.
- Element replacement during re-rendering.
- Incorrect or stale element references.
- Pointer and touch event handling.
- Z-index and overlay interception.
- Any mismatch between displayed controls and their action handlers.

Do not create separate superficial fixes for every screen if the underlying mechanism is shared.

Fix the shared mechanism, then verify each affected interface independently.

Expected behavior

Information buttons must consistently open an appropriate information view.

The detail view must:

- Display the correct information for the selected object.
- Have a reliable close/back interaction.
- Work with touch input.
- Avoid interfering with the map or unrelated controls.
- Remain usable on smaller mobile screens.
- Avoid displaying stale information after selecting another object.

Where appropriate, use a consistent detail-panel design throughout the game.

Do not make every detail permanently visible. Preserve compact cards and allow the player to expand information when needed.

4. PRODUCT DESCRIPTIONS AND COMMODITY ICONS

Commodities currently need better identification and contextual information.

A product should not merely be a name and a price.

Implement or complete a consistent commodity information view.

Where the existing data supports it, display:

- Product name.
- Description.
- Commodity category.
- Physical or non-physical classification.
- Production method.
- Legitimate resource origins.
- Industrial applications.
- Production recipes that consume or produce it.
- Local supply and demand.
- Relevant storage or availability information.

Do not invent lore, recipes, production sources, or uses that contradict the actual game data.

Use existing authoritative commodity and recipe definitions wherever possible.

Consistent icons

Introduce or complete a consistent icon system for commodities.

The same commodity should use the same icon throughout:

- Market.
- Cargo.
- Station storage.
- Outpost storage.
- Production facilities.
- Codex.
- Trade orders.
- Inventory transfer interfaces.

Do not use random emoji as a replacement for a proper icon system if the project already has an established visual language.

Keep icons legible at mobile sizes.

Icons must complement text, not replace essential information.

5. FIX INVENTORY LOCATION FEEDBACK IN THE MARKET

A concrete gameplay problem was observed.

The player owned one Ferronium stored in station storage. The market indicated that one existed, but refused to sell it because it was not in flagship cargo.

The underlying physical inventory restriction is correct.

The communication and interaction need improvement.

Preserve physical inventory separation

The game has distinct physical inventory locations.

Goods must not teleport between them.

A market sale must respect the inventory location from which the goods can legitimately be supplied.

Being in the same system does not automatically authorize remote inventory transfers.

Required improvements

When preparing a trade order:

- Show the quantity in flagship cargo.
- Show quantities stored at accessible station storage when relevant.
- Distinguish physically accessible stock from remote stock.
- Explain why an item cannot be sold from its current location.
- Provide a legitimate transfer action when the player has the necessary access and physical connection.
- Use the existing Ship ↔ Station Storage transfer mechanism.
- Do not create a second competing cargo-transfer system.

The player should understand immediately whether an item is unavailable, stored elsewhere, inaccessible, or simply not present.

The sale must remain atomic and authoritative.

Never silently transfer goods to make an order succeed.

Preserve the improved market interface

The recent market interface is a successful improvement.

It displays locally produced goods and products in demand.

Selecting an item prepares an order, with quantity selection and transaction details.

Preserve:

- Local production information.
- Local demand information.
- Product selection.
- Quantity selection.
- Transaction preview.
- Cargo validation.
- Market stock validation.
- Buyer reserve validation.
- Confirmation and transaction feedback.

Do not redesign this into a generic shop.

The local economy must continue to distinguish goods produced by a hub from goods it needs to purchase.

6. INVESTIGATE UNEXPECTED HELIOS ANCHOR OWNERSHIP

During the playtest, the player discovered that the game appeared to indicate ownership of Helios Anchor.

The player does not remember purchasing the station.

This is unexpected because the intended design is:

- Helios Anchor remains League-owned and League-operated.
- The player receives legitimate starter storage and commercial access.
- Access rights are not equivalent to station ownership.

Investigate the actual ownership and permission data.

Check:

- Station ownership.
- Station operator.
- Purchase transactions.
- Ownership initialization.
- Starter-game setup.
- UI ownership labels.
- Docking permissions.
- Storage rights.
- Market permissions.
- Facility operating rights.
- Any automatic ownership assignment.

Do not simply change the UI label.

Correct the authoritative underlying state if necessary.

Ownership, operation, storage access, market access and facility permissions must remain distinct.

Do not remove legitimate player investments or ownership of other assets.

If the player really purchased an asset, its ownership must persist correctly.

If Helios Anchor is only accessible to the player, the interface must communicate that distinction.

7. GLOBAL TEXT-SIZE AND READABILITY SETTINGS

The interface is becoming information-dense.

The game has useful systems, but too much text is competing for screen space. Some panels are oversized, and some content is clipped.

The player suggested reducing text size and adding settings to adjust it.

Implement a global, user-adjustable typography setting.

Required options

- Compact.
- Normal.
- Large.
- Extra Large.

Normal should be the default unless an existing user preference must be preserved.

Compact should provide a denser information layout without making text unusable.

Large and Extra Large should improve accessibility.

Global coverage

The setting should apply consistently to:

- HUD.
- Navigation controls.
- Market screens.
- Trade orders.
- Crew and recruitment.
- Cargo.
- Station consoles.
- Production interfaces.
- Codex.
- Exploration panels.
- Alerts.
- Tooltips.
- Dialogues and information panels.

Use shared typography variables, CSS custom properties, or the project's existing design-token architecture.

Do not individually shrink arbitrary elements.

Important constraints

- Preserve comfortable touch-target dimensions.
- Do not make buttons too small to operate.
- Keep important prices, quantities, totals and statuses visually prominent.
- Ensure labels do not overlap.
- Avoid clipped text.
- Support landscape mobile layouts.
- Ensure panels remain scrollable when content exceeds available space.
- Persist the selected setting across reloads and save-slot changes, unless the existing architecture intentionally stores it per game.

The text-size setting is a display preference, not a gameplay-state variable.

8. PRODUCTION SCREEN REFINEMENT

Production screens currently feel bloated.

The objective is to make production understandable at a glance.

Do not remove production mechanics or simplify the economic model.

Refine the presentation.

Information hierarchy

A production card or job should prioritize:

1. Product being produced.
2. Production status.
3. Required inputs.
4. Available versus missing inputs.
5. Expected output.
6. Time remaining or progress.
7. Power or operational restrictions.
8. Storage capacity or output destination.

Additional explanations should be expandable rather than permanently occupying the screen.

Use compact product icons and clear quantities.

Avoid repeating the same explanatory text in every production card.

Use internal scrolling for long facility lists.

Preserve actual recipe requirements, production jobs, inventory consumption, output storage, power restrictions and simulation timing.

Do not turn production into an instant conversion interface.

Do not create resources or outputs through UI actions.

9. CREW AND RECRUITMENT SCREEN REFINEMENT

The recruitment interface already contains useful information:

- Role.
- Wage.
- Traits.
- Specialties.
- Recruitment cost.
- Officer or ordinary crew classification.

Preserve these mechanics.

Improve presentation:

- Reduce unnecessarily large cards.
- Make multiple cards fit more comfortably on screen.
- Avoid partially hidden cards.
- Ensure the recruitment panel scrolls correctly.
- Use compact summaries.
- Allow trait details to expand through the repaired information interaction.
- Keep recruitment costs and wages readable.
- Preserve the distinction between officers and ordinary crew.

Do not remove crew traits or recruitment functionality.

Do not alter crew wages or recruitment costs unless a genuine logic bug is found and documented.

10. MOBILE-FIRST EXPERIENCE AND LAYOUT PROTECTION

Starward is a landscape-first, touch-focused mobile game.

The map remains the primary experience.

All interface improvements must respect that.

- Do not cover the map unnecessarily.
- Avoid oversized panels.
- Use internal scrolling.
- Preserve existing navigation and flight controls.
- Keep touch targets usable.
- Prevent dialogs from extending beyond the viewport.
- Avoid controls overlapping the HUD.
- Make information panels easy to open and dismiss.
- Keep important game-state information visible.
- Do not introduce desktop-only interaction assumptions.

Do not sacrifice the immersive map experience to display more text.

11. PRESERVE EXISTING GAMEPLAY AND ECONOMIC RULES

This update is primarily a stabilization and interface-refinement task.

Do not accidentally reintroduce previously corrected problems.

Preserve:

- Continuous physical ship movement.
- Free coordinate-based course plotting.
- Actual ship position as the origin for probe and crew dispatch.
- No planetary orbits.
- Real docking and undocking restrictions.
- Station services requiring legitimate docking.
- Physical inventory separation.
- Local markets.
- Finite market stock and buyer funds.
- Legitimate production inputs and outputs.
- Exploration reward protections.
- Persistent discoveries and Codex knowledge.
- Calendar-based simulation.
- Existing power and production rules.
- Save compatibility.
- Existing player investments and progression.

Do not introduce:

- Free Credits.
- Free Research Data.
- Synthetic resource generation.
- Automatic inventory transfers.
- Passive fleet income.
- Unlimited repeatable exploration rewards.
- Fake station ownership.
- Unbacked market stock.
- UI-only production.
- Teleportation disguised as logistics.

The game must continue to follow its established physical and economic rules.

12. IMPLEMENTATION PROCESS

Before modifying code:

1. Inspect the current main branch.
2. Read the project documentation and relevant recovery/implementation reports.
3. Inspect the current save implementation.
4. Inspect discovery and charting state.
5. Inspect the information-panel interactions.
6. Inspect inventory transfer and market transaction logic.
7. Inspect station ownership and permissions.
8. Inspect the shared UI and typography architecture.
9. Inspect production and recruitment components.
10. Identify the smallest safe set of changes that addresses the problems.

Do not assume that older documentation perfectly describes the current source.

The source code is authoritative.

If an expected feature already exists, verify its actual behavior before modifying it.

If a feature is partially implemented, finish it without duplicating its architecture.

If the source contradicts an older design document, document the discrepancy and preserve the intended game rules unless a deliberate design decision is required.

Incremental implementation

Implement in this priority order:

Priority 1 — Save integrity

- Slot isolation.
- Discovery-state restoration.
- Save summaries.
- Regression tests.

Priority 2 — Shared information interactions

- Root-cause repair.
- Crew details.
- Product details.
- Cargo details.

Priority 3 — Economic correctness and communication

- Helios ownership investigation.
- Storage-location feedback.
- Legitimate transfer integration.
- Preserve market behavior.

Priority 4 — Readability

- Global text-size preferences.
- Production refinement.
- Recruitment refinement.
- Responsive panel behavior.

Priority 5 — Final integration

- Full regression testing.
- Documentation.
- Build and lint.
- Commit.

These are implementation priorities within one assignment, not separate requests for partial completion.

13. REQUIRED TESTING

Add meaningful tests for the actual systems.

At minimum:

Save and discovery

- New game initialization.
- Independent save slots.
- Independent loading.
- Discovery persistence.
- Discovery isolation.
- Slot switching.
- New-game reset.
- Save summary correctness.
- Generated versus discovered systems.
- Existing save migration and compatibility.

Information interactions

- Information buttons open the correct details.
- Different cards open different details.
- Closing details works.
- Re-rendering does not break listeners.
- Touch interaction works through the supported event system.

Inventory and market

- Ship cargo can be sold when valid.
- Station storage is not incorrectly treated as ship cargo.
- Accessible storage quantities are displayed correctly.
- Transfer requires legitimate access.
- Transfer does not duplicate goods.
- A completed sale consumes the correct physical inventory.
- Failed sales leave inventory unchanged.

Station ownership

- Helios Anchor retains its intended ownership.
- Operator and owner remain distinct.
- Player storage and commercial access remain functional.
- Other legitimately player-owned assets remain owned.

Typography and layout

- Text-size settings change the global typography.
- Preferences persist.
- Layout remains usable at each size.
- Touch targets remain usable.
- Long content does not become inaccessible.

Production and crew

- Existing production recipes remain unchanged.
- Production consumes correct inputs.
- Output is correctly stored.
- Power and calendar restrictions remain functional.
- Crew and recruitment information remains accessible.
- Existing recruitment behavior remains intact.

Do not write tests that merely construct objects with expected properties and call that proof of functionality.

Tests must exercise the real functions, state transitions and persistence paths.

14. SAVE COMPATIBILITY AND MIGRATION

Protect existing player progression.

Before changing persistence:

- Understand the current schema.
- Identify which data is stored as full snapshots and which uses deltas.
- Verify dirty-state detection.
- Preserve existing discoveries.
- Preserve cargo and inventories.
- Preserve investments and assets.
- Preserve crew.
- Preserve station and outpost data.
- Preserve calendar progression.
- Preserve existing save slots.

Do not reset existing players' progress.

Do not silently overwrite saves.

Do not increase schema versions simply to avoid understanding the existing persistence model.

If a migration is genuinely necessary, implement it explicitly, test old saves, and document it.

15. DOCUMENTATION AND DELIVERY

After implementation:

1. Update relevant documentation.
2. Create or update a dedicated post-playtest implementation report.
3. Update "Docs/latest_answer.md" with a concise but complete summary.
4. Include root causes discovered.
5. Include files changed.
6. Include save compatibility details.
7. Include tests added.
8. Include actual test results.
9. Include any remaining limitations.

Run the actual project commands:

- "npm test"
- "npm run lint"
- "npm run build"

If a command fails, investigate and report the failure honestly.

Do not claim that commands passed if they were not executed.

Commit actual source-code and test changes to the current "main" branch.

Provide:

- Exact commit hash.
- Commit message.
- Files changed.
- Test totals.
- Lint result.
- Build result.
- Remaining known issues.

A documentation-only commit is not completion.

A test-only commit is not completion.

A successful build alone is not completion.

The source code must contain the actual implementation.

16. FINAL ACCEPTANCE CRITERIA

This update is complete only when:

- Save slots are demonstrably independent.
- Loading a slot cannot reveal discoveries from another slot.
- Generated systems are not automatically treated as discovered.
- Save summaries reflect actual player knowledge.
- Information arrows work consistently.
- Crew traits and product descriptions can be opened.
- Commodities have consistent icons and meaningful descriptions.
- Market sales clearly distinguish ship cargo from station storage.
- Legitimate transfer actions use the existing logistics system.
- Helios Anchor ownership and permissions are correct.
- Global text-size settings work and persist.
- Production screens are easier to read.
- Recruitment screens are more compact and functional.
- The landscape map-first experience remains intact.
- Existing navigation, docking, exploration, trading, production and save behavior remain functional.
- Existing player progression is preserved.
- Tests, lint and build have been executed and their results reported.
- The actual source changes have been committed.

---

FINAL INSTRUCTION

Do not sacrifice working gameplay for architectural cleanliness or visual simplification.

Starward is beginning to feel like a living universe. The player should be able to explore, discover, survey, trade, manage resources, recruit specialists and gradually build an operation in space.

The recent market improvements are a good example of the direction we want: meaningful information, real choices, physical constraints and satisfying transactions.

Protect that experience.

Fix the underlying problems, improve the interface, preserve the systems that already work, and deliver a coherent update rather than a collection of disconnected patches.

Inspect first. Implement carefully. Test honestly. Commit the real work.

The objective is to make Starward more enjoyable and more reliable without losing what makes it fun.
