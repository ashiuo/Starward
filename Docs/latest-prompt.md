# STARWARD — PHASE B.2: FINAL TERMINOLOGY AND IMPLEMENTATION READINESS CHECK

The Phase B.1 architecture is substantially complete. Make only the following final corrections before Phase C.

## 1. Remove orbital terminology

Starward explicitly has no planetary orbits or orbital mechanics.

- Rename `orbital_detected` to `sensor_detected` in the proposed deposit model.
- Replace references to "orbital survey" with "local survey", "planetary survey", or "sensor survey", as appropriate.
- Stations and celestial bodies retain fixed coordinates.
- Do not introduce orbital periods, moving planets, orbital calculations, or orbital navigation.

## 2. Make market discovery rules unambiguous

Confirm throughout the documents:

- A survey reveals existing geological and installation information.
- A survey does not create a settlement, commercial facility, market, stock, or trading permission.
- A market exists only when actual commercial infrastructure exists.
- A mining facility alone does not imply a market.
- Market discovery, market existence, physical access, faction permission, and trade liquidity remain separate checks.
- Existing v3 discoveries and market stock remain preserved under the migration rules.

## 3. Final consistency check

Review all three Phase B documents and `Docs/latest_answer.md`.

Check that:
- No orbital mechanics are proposed.
- Existing identifiers and save compatibility are preserved.
- The seven physical containers are consistently described.
- NPC credit reserves and market stock remain finite.
- All production and market simulation uses the Starward Calendar.
- No runtime source code or schema version is changed.

## Deliverables

Update the three Phase B documents and `Docs/latest_answer.md`.

Commit the documentation changes to `main` and provide the exact commit hash.

This is documentation-only. Do not begin Phase C or modify runtime code.
