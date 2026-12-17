# STARWARD — PHASE C CORRECTION & COMPLETION PASS

## Mission

You are continuing development of **Starward**, an existing space exploration and economic simulation game.

The current implementation of Phase C has been committed to `main`:

`e4a87023372b2395ec28b2d4b0783a4878f3bad6`

Commit message: `feat(economy): refine economic core and persistence logic`

The implementation introduced substantial economic infrastructure, including:

- A catalogue of 16 physical goods.
- Non-cargo resources and resource validation.
- Persistent, finite planetary and celestial deposits.
- Facility definitions and operational power states.
- Persistent production jobs.
- Seven separate inventory scopes.
- Research report identities and single-sale tracking.
- Save persistence using the existing Schema v3 architecture.
- Economic UI and Phase C tests.

**Do not discard this work. Do not restart Phase C. Build on the existing implementation.**

Your assignment is to audit, correct, test, and complete the remaining Phase C requirements.

---

# 1. FIRST: ESTABLISH THE ACTUAL BASELINE

Before modifying anything:

1. Inspect the current GitHub repository and active branch.
2. Confirm the latest commit. Do not assume the commit listed above is still the latest.
3. Read:
   - `Docs/Phase_C.md`
   - `Docs/latest_answer.md`
   - Relevant documents in `Docs/OLD/`
   - Existing economy, industry, logistics, activities, engine, state, persistence, and UI implementations.
   - Existing Phase C tests and earlier economic tests.
4. Inspect the latest GitHub Actions results.
5. Establish whether the Android build and APK artifact succeeded.

Do not trust previous implementation reports without checking the actual source.

Create a short internal list of confirmed outstanding requirements before changing code.

# 2. CRITICAL: REMOVE SYNTHETIC MARKET PRODUCTION

File to investigate first:

`src/scripts/economy.ts`

Inspect `tickSectorMarkets()` and all related market simulation functions.

The current implementation still appears to increase market stock through generic production formulas rather than consistently using actual production facilities and recipes.

This must be corrected.

## Required behavior

- NPC production must have a real production source.
- Production must use valid recipes.
- Production must consume the required physical inputs.
- Production must require an appropriate operational facility.
- Production must respect available power, capacity, and production time.
- Production outputs must enter the correct inventory.
- Market stock must only increase when actual goods are delivered into market inventory through a legitimate process.
- NPC consumption must remove actual goods from available stock.
- NPC purchasing reserves must not be replenished through artificial money generation.
- Supply and demand must reflect real economic activity.

A market cannot simply decide that it has produced more goods because a simulation tick occurred.

Where existing NPC production infrastructure is insufficient, extend the existing architecture rather than creating a second independent production system.

Do not introduce infinite NPC production or infinite market reserves.

# 3. CRITICAL: REMOVE PASSIVE FLEET RESEARCH DATA GENERATION

Investigate:

`src/scripts/engine.ts`

Pay particular attention to `resolveFleetCycle()` and its exploration-order handling.

The current implementation appears to award Research Data repeatedly for fleet exploration cycles.

This is not acceptable.

## Required behavior

- Fleet exploration must not generate Research Data simply because time passes.
- Research Data must have legitimate, explicitly defined sources.
- Exploration may produce discoveries, survey results, or research reports when actual requirements are satisfied.
- Research rewards must be tied to meaningful actions and valid discoveries.
- Previously completed discoveries must not be farmable repeatedly.
- Existing Codex knowledge and exploration progress must remain intact.
- Do not replace one passive reward with another disguised passive reward.

Research Data is a non-cargo resource. Do not treat it as a physical commodity.

# 4. CRITICAL: AUDIT FLEET ECONOMIC TRANSACTIONS

Investigate fleet trade, bounty, exploration, and other recurring income.

Credits must never appear from nowhere.

For every fleet-related economic reward, establish:

1. Who pays?
2. Why are they paying?
3. What is being exchanged?
4. Where do the goods come from?
5. Where do the goods go?
6. Which inventory changes?
7. Which financial reserve changes?
8. How is the transaction persisted?

## Required behavior

- Fleet trading must represent an actual transaction.
- Goods must physically move between appropriate inventories.
- The buying party must have sufficient Credits.
- The selling party must possess the goods.
- Financial transfers must be recorded consistently.
- Bounties must have a legitimate funded source or an explicitly defined reward mechanism.
- Unbacked contracts and recurring artificial income must be removed or replaced.
- Fleet activities must not bypass physical logistics.

Do not simply delete all fleet activities or rewards. Preserve useful gameplay and implement economically coherent replacements.

# 5. VERIFY THE SEVEN INVENTORY CONTAINERS

The existing seven inventory scopes must remain distinct:

1. Flagship cargo.
2. Station private warehouse.
3. Planetary outpost storage.
4. Facility input buffer.
5. Facility output buffer.
6. Fleet vessel cargo.
7. Market stock.

Verify all transfers and transactions.

Rules:

- An item exists in one physical location at a time.
- Remote inspection does not authorize remote transfer.
- Warehouse goods cannot be sold as flagship cargo.
- Market stock is not a warehouse.
- Production inputs and outputs must be accounted for.
- Fleet cargo must remain physical.
- Storage capacity and access permissions must be respected.
- No silent transfers or duplicated inventory.

Fix any inconsistencies discovered.

# 6. VERIFY PRODUCTION JOB INTEGRITY

Review the existing recipes, facilities, and production jobs.

All existing recipes must remain accurate:

| Inputs | Output |
|---|---|
| 2 Stardust Ore | 1 Ferronium |
| 2 Ferronium + 1 Rarium | 2 Precision Alloys |
| 2 Water + 1 Volatile Gas | 2 Industrial Chemicals |
| 1 Sparklight + 1 Ferronium + 1 Industrial Chemicals | 2 Photonic Circuits |
| 2 Precision Alloys + 1 Photonic Circuit | 1 Ship Components |
| 2 Plants + 1 Industrial Chemicals + 1 Water | 2 Medicines |
| 2 Water + 1 Volatile Gas | 3 Plants |
| 2 Plants + 1 Water | 3 Rations |

Verify:

- Inputs are consumed exactly once.
- Jobs cannot duplicate outputs.
- Interrupted jobs preserve their state.
- Output-capacity limitations do not destroy consumed inputs.
- Power interruptions behave consistently.
- Production progresses according to the Starward Calendar.
- Completed output is stored in the correct facility output buffer.
- Jobs survive save/load and offline progression without duplicate completion.

Do not add arbitrary production recipes just to make the economy appear active.

# 7. VERIFY RESOURCE DEPOSITS

Persistent deposits must remain finite.

Verify:

- Deterministic generation.
- Persistent remaining quantities.
- Surveying reveals existing deposits rather than creating them.
- Extraction reduces actual remaining quantities.
- Depleted deposits remain depleted after reload.
- Repeated scans and surveys cannot create additional resources.
- Existing discovery and survey progress remains valid.

# 8. VERIFY RESEARCH REPORT COMMERCE

Research report sales must remain separate from physical goods trading.

Verify:

- Reports have unique identities.
- Each eligible report can be sold only once globally.
- Sale values follow the established research tier and rarity rules.
- Selling a report does not erase Codex knowledge.
- Selling does not reset map discovery, deposits, or survey progress.
- Research Data is not automatically generated by selling a report.
- The purchasing research facility must physically exist, be operational, and be accessible.
- Payment must have a legitimate source.

# 9. UNIFIED SIMULATION AND SAVE COMPATIBILITY

Preserve the existing Starward Calendar.

Verify:

- Pausing stops economic progression.
- Speed controls simulation progression.
- Offline catch-up is bounded.
- Simulation watermarks prevent duplicate ticks.
- Production, inventories, deposits, and market stock persist.
- Save/load cannot duplicate transactions, jobs, rewards, or resources.
- Existing player saves remain compatible.

**Do not casually increase the database or save schema version.**

Only introduce a migration if it is genuinely necessary, and make it backward-compatible and safe for existing saves.

Never reset player progress to simplify testing.

# 10. UI AND PLAYER FEEDBACK

The economic simulation must be understandable to the player.

Review existing interfaces for:

- Facilities.
- Production jobs.
- Deposits.
- Research reports.
- Market stock.
- Station warehouses.
- Fleet cargo.
- Economic transactions.

The UI must communicate:

- Where an item is stored.
- Whether it can be transferred.
- Whether a facility is operational.
- Why production is paused.
- Why a transaction cannot occur.
- Whether a market has actual stock.
- Whether a buyer has sufficient funds.

Do not create misleading buttons or pretend that an unavailable action succeeded.

Preserve the established map-first, landscape-oriented, touch-focused design.

Do not redesign the entire interface.

# 11. TESTING REQUIREMENTS

Add meaningful regression tests for every corrected issue.

At minimum, test:

- Market stock cannot increase through synthetic production.
- NPC production consumes actual inputs.
- NPC production requires a valid operational facility.
- Fleet exploration cannot generate unlimited Research Data.
- Fleet transactions have legitimate financial and inventory effects.
- No unbacked recurring Credits are generated.
- Inventory transfers cannot duplicate goods.
- Production jobs cannot duplicate inputs or outputs.
- Deposits remain finite after save/load.
- Research reports cannot be sold repeatedly.
- Offline progression cannot duplicate economic events.
- Existing saves remain compatible.

Run:

1. Complete test suite.
2. TypeScript type checking.
3. Production web build.
4. Android Capacitor synchronization.
5. Android Gradle build.
6. APK verification and artifact generation.

Do not report a check as successful unless it actually completed.

# 12. DOCUMENTATION

Update `Docs/Phase_C.md` to reflect the actual implementation.

Include:

- What was already implemented.
- What was corrected in this pass.
- Remaining limitations, if any.
- Actual test results.
- Save compatibility and migration details.
- Explicit Phase C completion status.

Update `Docs/latest_answer.md` with a concise implementation report.

Keep historical documentation in `Docs/OLD/`. Do not erase useful architectural history.

# 13. STRICT SCOPE BOUNDARIES

This assignment completes and stabilizes **Phase C only**.

Do not implement:

- Phase D's expanded resource extraction and industrial operations.
- Phase E's full market and commerce expansion.
- Phase F's player-owned industrial expansion.

Do not introduce unrelated gameplay features.

Do not migrate the project to React.
Do not replace the existing TypeScript/Vite architecture.
Do not rewrite working navigation, docking, exploration, or map systems.
Do not reset existing saves.
Do not invent economic rewards to make tests pass.

Reuse and improve existing systems.

# 14. FINAL REVIEW AND DELIVERY

Before committing:

- Review the actual diff.
- Look for duplicated economic logic.
- Look for obsolete code still being called.
- Look for bypasses around inventory and financial validation.
- Check save compatibility.
- Ensure the tests verify behavior rather than merely implementation details.
- Ensure the build produces a valid Android APK.

Commit the completed work to `main` with this message:

`fix(economy): complete phase C economic integrity`

Push the commit and verify the resulting GitHub Actions workflow.

In your final report, provide:

1. Commit SHA.
2. Files changed.
3. Confirmed corrections.
4. Tests and exact results.
5. Android build status.
6. APK artifact availability.
7. Save compatibility status.
8. Any remaining Phase C blockers.

**Final acceptance criterion:**

Phase C is complete only when physical resources, inventories, production, research, markets, fleet transactions, Credits, and persistence operate as one coherent economic foundation.

A passing build alone does not constitute completion.

Do not mark Phase C complete merely because the implementation report says it is complete.
