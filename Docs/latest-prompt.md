# STARWARD — PHASE B.1: FINALIZE ECONOMIC ARCHITECTURE

## Objective

Complete the architecture review of Phase B before any economic implementation begins.

The three Phase B documents have now been committed:

- `Docs/phase-b-economic-data-model.md`
- `Docs/phase-b-save-migration-plan.md`
- `Docs/phase-b-existing-to-proposed-mapping.md`

Review them against the actual current source code and resolve the remaining ambiguities identified below.

## 1. Market discovery and access

Define separate, explicit conditions for:

- A celestial body being discovered.
- A celestial body being surveyed.
- Its installations being revealed.
- A commercial facility being discovered.
- A market existing at that location.
- The market being accessible to the player.
- The player being permitted to buy or sell.

A discovered planet must not automatically reveal its market.

A survey must not automatically create a market.

A market must only exist where actual commercial infrastructure supports it.

Trading must respect physical location, docking or landing requirements, faction permissions, and market access rules.

Define the exact engine-level validation requirements.

## 2. Legacy installation discovery

The save migration document currently leaves open whether old unsurveyed hubs should have `installationsRevealed` reset.

Resolve this explicitly.

Preserve legitimate player discoveries and progress from existing saves. Do not silently erase information the player has already earned.

Explain how old saves with generated hubs, existing stations, explored bodies, and existing market stock will behave after migration.

## 3. Inventory architecture correction

The economic model describes six inventory scopes but lists seven when market stock is included.

Correct the terminology and document all inventory locations consistently.

Clarify which inventories represent player-owned goods, NPC-owned goods, facility-owned inputs/outputs, and commercial market stock.

Define atomic transfer rules and prevent duplication, loss, unauthorized access, or capacity bypass.

## 4. NPC economy and market liquidity

Resolve the currently open questions about:

- NPC market credit reserves.
- NPC market stock replenishment.
- Off-screen production and consumption.
- Market liquidity and what happens when an NPC market runs out of credits.
- Consistent behavior when the player leaves a sector and returns later.

No infinite credits, unlimited market stock, or unexplained goods generation.

Use deterministic and bounded simulation rules.

## 5. Consistency and implementation readiness

Review all three documents for contradictions, missing definitions, ambiguous ownership, and incompatible requirements.

In particular:

- Verify every existing GoodId against the actual source.
- Confirm all proposed new goods and facility types have coherent roles.
- Resolve the inventory scope count.
- Ensure production, market simulation, and save migration share one authoritative Starward Calendar.
- Confirm no orbital mechanics are introduced. Planets, moons, and other celestial bodies remain at fixed coordinates.
- Preserve the existing Vanilla TypeScript, Vite, DOM/SVG architecture.
- Preserve existing save compatibility and player progress.

## Deliverables

Update:

1. `Docs/phase-b-economic-data-model.md`
2. `Docs/phase-b-save-migration-plan.md`
3. `Docs/phase-b-existing-to-proposed-mapping.md`
4. `Docs/latest_answer.md`

Add a concise section to the economic model documenting the finalized market-discovery and NPC liquidity rules.

## Strict constraints

- DESIGN AND DOCUMENTATION ONLY.
- Do not modify runtime TypeScript or JavaScript.
- Do not change `SCHEMA_VERSION` or database versions.
- Do not implement production, markets, facilities, or inventory changes.
- Do not introduce orbital mechanics.
- Do not begin Phase C.
- Inspect actual source code rather than assuming the previous documents are correct.

## Verification

Before committing:

- Check that all four documents are present and mutually consistent.
- Confirm the changes contain documentation only.
- Report the exact files changed and commit hash.
- List any remaining unresolved decisions honestly.
- Update `Docs/latest_answer.md` with the final Phase B.1 status.

Commit the completed work to `main`.
