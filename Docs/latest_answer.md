Starward **Phase C — Economic Core and Persistence** has been completed, verified against `npm test`, `npm run lint`, and `npm run build`, and documented in `Docs/Phase_C.md`.

### 1. Key Phase C Deliverables Implemented & Verified
- **16 Physical Goods + 3 Non-Cargo Resources (`src/scripts/goods.ts`, `src/scripts/types.ts`):** Authoritative `GOODS_CATALOG` across 5 physical `EconomicClass` values (`raw_resource`, `intermediate_material`, `finished_good`, `consumable`, `component_equipment`) plus `NON_CARGO_RESOURCES_CATALOG` (`credits`, `data`, `darkMatter`), guarded by `assertValidPhysicalGood` and `sanitizePhysicalGoodsMap`.
- **Deterministic Finite Deposits (`src/scripts/industry.ts`, `src/scripts/procedural.ts`, `src/scripts/engine.ts`):** Seeded per-POI planetary, lunar, and belt `NaturalDeposit` definitions with survey masking, zero repeat-survey farming, and permanent clamped depletion via `consumeDepositUnits` across mining runs and saves.
- **Facilities, Location Power & 14 Production Recipes (`src/scripts/industry.ts`):** 12 `FacilityType` definitions, discrete per-POI `facilities[]` with `inputBuffer` and `outputBuffer`, `LocationPowerState` demand/brownout throttling (`< 0.25` stalls), all 8 exact §4.5 baseline manufacturing recipes + 5 extractors + powered mineral assay, synchronized to `calendar.simTimeMs` with save/reload idempotency.
- **Seven Disjoint Inventory Containers (`src/scripts/logistics.ts`, `src/scripts/economy.ts`):** Enforced separation of `ship`, `station` (`owned | leased_storage | withdraw_only | none`), `outpost`, `facility_in`, `facility_out` (`output-only`), `fleet`, and commercial `market.stock` (excluded from private storage); `sellHubGood` warns clearly when goods remain in local storage rather than Ship Cargo Hold.
- **Unique Research Report Commerce & NPC Solvency (`src/scripts/industry.ts`, `src/scripts/economy.ts`, `src/scripts/engine.ts`):** Global single-sale `ResearchReportRecord`s bought by powered Research/Orbital buyers within finite `creditReserve`; removed zero-input `0.25` market output floor, unbacked `data_buy`/`dm_buy`/`bounty_hunt` contracts, passive Data/Credit generators (`0`), `refineMineralAtStation` instant cash-out, and zero-reserve `resolveFleetCycle` credit printing.
- **Schema v3 Save Compatibility & Catch-Up (`src/scripts/state.ts`, `src/scripts/engine.ts`):** Preserved `SCHEMA_VERSION = 3` and `starward-frontier-db` (`DB_VERSION = 1`), persisted custom `facilityType` deltas, `depositDeltas`, `researchReports`, and `lastSimulatedSimMs` sector watermarks (`OFFLINE_CAP_REAL_MS` bounded catch-up, zero double-ticking), normalized Helios Anchor to `league` + `leased_storage`, and guarded legacy unclaimed station cargo as `withdraw_only`.
- **Player-Facing UI (`src/ui/panels.ts`, `src/ui/popups.ts`, `src/ui/shell.ts`):** Added deposit inspectors, interactive facility/power/job cards (`start-facility-job`, `toggle-facility`), Archive Buyer (`sell-research-report`), container permission badges, and Codex report tracking without redesigning navigation or mobile landscape layout.

### 2. Documentation State
- Created **`Docs/Phase_C.md`** with all 20 required §10.2 sections and the §2.2 source verification matrix.
- Preserved **`Docs/latest_prompt.md`** and all 19 historical documents in **`Docs/OLD/`** untouched.

### 3. Verification Results (Final Run)
- **`npm test` (`tsx --test tests/*.test.ts`)**: **89 / 89 tests passed, 0 failed** (including 9 new integration tests in `tests/phaseC.test.ts` plus all 80 pre-existing regression tests across `coreCorrections`, `crewScoping`, `flightAndDocking`, `navigationAndExploration`, `postPlaytestStabilization`, `prototypeSystems`, `storage`, `tradeEconomy`, `uiNavigation`, and `androidPackaging`).
- **`npm run lint` (`tsc --noEmit`)**: **Passed (0 errors)**.
- **`npm run build` (`vite build`)**: **Passed (`34 modules transformed`, `dist/` built cleanly)**.
- **Android Packaging Identity:** Preserved `com.ashiuo.starward`, `sensorLandscape`, and `.github/workflows/android-apk.yml` unchanged.

### 4. Remaining Blocker (Container VCS & Scope Boundary)
- **GitHub Commit & Push (`ashiuo/Starward` `main`):** `git status` reports `fatal: not a git repository (or any of the parent directories): .git` and no GitHub credentials exist in this container sandbox; committing (`feat(economy): implement phase C economic core and persistence`), pushing to `main`, and running the GitHub Actions Android APK workflow must be executed from a synced Git checkout.
- **Deferred Phases:** Phases D (expanded extraction), E (full market/trade AI), and F (player industrial empire) remain strictly out of scope and unimplemented by design.
