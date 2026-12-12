STARWARD — STAGE 0: COMPLETE BASELINE AUDIT

You are working on Starward, an existing TypeScript/Vite space exploration and management game.

Before doing anything, read:

"Docs/experience-recovery-plan.md"

This document establishes the product vision, design principles, known problems, recovery roadmap and implementation rules. Treat it as the authoritative product direction.

YOUR ASSIGNMENT

Perform Stage 0: a comprehensive audit of the existing game.

You are NOT being asked to implement features, redesign the interface, refactor code or fix bugs yet.

Your responsibility is to understand what currently exists, how it works, how the systems connect, and where the actual problems are.

The goal is to give us a reliable picture of the game before making further development decisions.

1. Complete screen and navigation inventory

Inspect the entire UI implementation.

Identify:

- Every screen, panel, popup, modal and menu.
- Every navigation entry and submenu.
- Every visible button, tab, toggle, filter and interactive element.
- What each element is supposed to do.
- Whether it actually performs that action.
- Whether multiple screens or controls duplicate the same functionality.
- Whether any controls are misleading, inaccessible, incomplete or unnecessary.

Do not merely list filenames. Describe the actual player-facing experience.

2. Action-to-engine mapping

For every important player action, trace its implementation.

Follow the chain:

Player interaction → UI handler → engine function → state mutation → resulting UI feedback.

Investigate:

- Sector navigation and warp travel.
- Local movement and planetary interactions.
- Station approach and docking.
- Planetary surveys and probes.
- Scanning and discoveries.
- Mining and resource collection.
- Cargo transfers.
- Trading and refining.
- Research.
- Ship engineering and power distribution.
- Crew management.
- Ship upgrades and repairs.
- Stations and outposts.
- Fleet operations.
- Missions, contracts and factions.
- Save and reset functionality.

Identify actions that appear functional in the UI but have no meaningful underlying implementation.

3. System maturity assessment

Create an inventory of the major gameplay systems.

Classify each as:

- FUNCTIONAL: works as an actual gameplay system.
- PARTIAL: implemented but missing important behavior.
- BROKEN: implementation exists but produces incorrect behavior.
- PLACEHOLDER: mostly presentation or nonfunctional controls.
- UNVERIFIED: insufficient evidence to establish its actual behavior.

For each system, explain:

- What currently exists.
- What the player can actually do.
- What is missing.
- What other systems it depends on.
- Relevant source files and functions.

Do not classify something as functional merely because a data structure or UI button exists.

4. Simulation and world investigation

Investigate the underlying world simulation.

In particular:

- Do planets and moons actually move along simulated orbits?
- Do asteroid fields move, rotate visually, or remain stationary?
- Are positions calculated from orbital parameters?
- Does time acceleration affect world movement?
- Are moving objects persistent across saves?
- Do moving objects affect gameplay or only presentation?
- How are ships positioned relative to planets and stations?

Distinguish actual simulation from CSS animations and decorative effects.

5. Economy and resource audit

Trace every source and sink of:

- Credits.
- Research Data.
- Physical materials.
- Minerals.
- Other consumable resources.

Investigate whether every credit reward corresponds to a legitimate transaction, contract or other explainable economic activity.

Identify:

- Free or passive generation.
- Repeated reward exploits.
- Resource duplication.
- Missing costs.
- Activities that consume resources without meaningful results.
- Activities that grant rewards without performing the corresponding action.

Pay particular attention to fleet operations, surveying, mining, refining and trading.

6. Dependency map

Explain how the major gameplay systems depend on one another.

For example:

Exploration → discoveries → research → equipment and construction opportunities.

Mining → physical materials → refining → manufacturing → upgrades and infrastructure.

Trading → cargo → transportation → market supply and demand → credits.

Crew → skills → ship capabilities → expedition outcomes.

Show where these relationships already exist and where they are missing.

A Mermaid dependency diagram is welcome.

7. Technical and architectural assessment

Inspect:

- Current project architecture.
- State management.
- Save/load behavior.
- Schema and migration strategy.
- Event and activity processing.
- UI rendering approach.
- Simulation timing.
- Automated tests.
- Mobile and landscape behavior.
- Touch interaction handling.

Identify technical risks that could make future improvements difficult.

Do not recommend replacing the architecture simply because another approach exists.

Preserving working systems and existing save compatibility is important.

8. Prioritized findings

Produce a prioritized list of findings.

Use these categories:

- CRITICAL: incorrect game state, exploits, broken essential mechanics.
- HIGH: problems that significantly damage the core experience.
- MEDIUM: incomplete or poorly integrated gameplay systems.
- LOW: polish, convenience and secondary improvements.

For every finding include:

1. The observed or verified problem.
2. Evidence from the code.
3. The affected player experience.
4. Dependencies.
5. Recommended direction.
6. Whether it requires a design decision or can be addressed technically.

Clearly distinguish verified defects from suspected problems.

9. Deliverable

Create:

"Docs/stage-0-baseline-audit.md"

It must contain the complete audit, not a brief summary.

Include:

- Executive summary.
- Complete UI and navigation inventory.
- Action-to-engine mapping.
- Gameplay system maturity assessment.
- Simulation findings.
- Economy and resource findings.
- System dependency map.
- Architecture and save compatibility assessment.
- Prioritized findings.
- Recommended implementation sequence.
- Unanswered questions requiring product-owner decisions.

Reference actual source files, functions and relevant line numbers wherever possible.

STRICT RULES

1. Do not modify application source code.
2. Do not modify game mechanics.
3. Do not redesign the UI.
4. Do not add or remove features.
5. Do not change the save schema.
6. Do not create implementation prompts for speculative changes.
7. Do not claim something works without tracing or testing its implementation.
8. Do not invent missing functionality.
9. Preserve the existing architecture.
10. If something cannot be verified, explicitly mark it UNVERIFIED.

You may run existing tests and builds for diagnostic purposes, but do not alter application code to make them pass.

FINAL REPORT

When finished:

- Create "Docs/stage-0-baseline-audit.md".
- Update no other project files.
- Report the files inspected.
- Report tests and builds actually executed, including their results.
- Identify anything you could not inspect.
- Confirm that application source code and save schemas remain unchanged.

Remember: We are not trying to make the code look better. We are trying to understand the game well enough to make Starward a genuinely enjoyable game to play.
