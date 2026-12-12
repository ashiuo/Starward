# Phase B.2 Status — Final Terminology & Implementation Readiness Complete

All four documentation deliverables (`Docs/phase-b-economic-data-model.md`, `Docs/phase-b-save-migration-plan.md`, `Docs/phase-b-existing-to-proposed-mapping.md`, and `Docs/latest_answer.md`) have been updated and cross-checked for full consistency. **Zero runtime TypeScript/JavaScript files were modified**, **`SCHEMA_VERSION = 3` remains unchanged**, and no orbital mechanics, moving planets, or Phase C gameplay code were introduced. *(Note: this workspace has no `.git` repository, so the documentation updates are saved directly in `Docs/` without a Git commit hash.)*

## Phase B.2 Corrections Applied
1. **Removed Orbital Mechanics/Survey Terminology:** Renamed `orbital_detected` to `sensor_detected` in `DepositSurveyState`, replaced all `"orbital survey"` / `"orbital facilities"` / `"orbital stations"` wording with `"local planetary/sensor survey"`, `"station facilities"`, and `"space stations"`, and confirmed all planets, moons, and stations retain fixed coordinates.
2. **Unambiguous Market Discovery & Existence Rules:** Confirmed across all three documents that surveys only reveal pre-existing geological/installation facts (never creating settlements, markets, stock, or trading permissions), markets exist strictly where `hasCommercialInfrastructure` is true (never implied by mining facilities alone), and discovery, existence, spatial access, faction permission, and finite `creditReserve`/stock liquidity are enforced as separate independent checks while preserving legacy v3 discoveries and `marketStock`.
3. **Final Consistency Check Passed:** Verified all 11 existing `GoodId`s + 5 new chain goods + 3 non-cargo resources, the 7 physical containers (`6 InventoryLocationRef storage scopes + 1 commercial market.stock pool`), finite NPC liquidity/stock caps, and unified Starward Calendar timing across all documents.

## Remaining Open Balancing Questions (For Phase C/D)
- Exact provisional extraction yields, recipe durations, facility MW budgets, `maxCreditReserve` scaling, and `MAX_AWAY_CATCHUP_SIM_MS` cap.
- Exact Phase C vs. D/E retirement timing for legacy `refineMineralAtStation`, `data_buy`/`dm_buy`/`bounty_hunt` contracts, and `resolveFleetCycle`.
- Whether non-Anchor leased faction station warehouses charge periodic `storageRentPerCycleCr` or a one-time lease fee.
