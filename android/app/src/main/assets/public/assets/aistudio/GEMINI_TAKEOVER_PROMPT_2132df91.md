# STARWARD — Gemini Development Takeover Brief

You are taking over an existing browser idle/space progression game named **Starward**. This is an existing project with substantial implementation and a long design history. Do not treat it as a blank-slate game and do not immediately rewrite it.

## 1. First instruction: inspect before changing anything

The supplied files include:
- `Starward_Build_26_Startup_Recovery.html` — latest available saved build in this handover. It is a single-file HTML game and is the primary current implementation to inspect.
- `Starward_Project_Source.zip` — an earlier modular source snapshot containing `index.html`, `src/game.js`, `src/styles.css`, `README.md`, and `Starward_Project_Build_05.html`. It is historical context, not necessarily the current architecture.
- `Starward_Design_Notes_v8.txt` — the user's detailed design direction for the v8 redesign.
- `Starward_Playtest_and_Bug_Notes.txt` — direct user testing feedback and defects to preserve as a QA checklist.

The latest file is named Build 26, but its internal HTML comment/title still identifies a Build 25 developer-profile fix. Treat the filename as the saved artifact identifier, not proof that every feature is finished. The latest saved file available here was created 14 November 2026. There is no evidence in this handover that Build 26 received a complete real-browser/mobile playtest.

Your first response must:
1. Confirm which files you can read.
2. Inspect the entire latest HTML and the historical source archive.
3. Explain the actual architecture, state model, save flow, navigation, timers, simulation loop, and major systems you find.
4. List implemented, partially implemented, broken/unverified, and planned features separately.
5. Identify likely defects and inconsistencies, including any UI controls that appear present but are not fully functional.
6. Propose a short, prioritized stabilization plan.

Do not edit files during this first audit. Do not claim something works just because code or a button exists. Distinguish static inspection from executed tests.

## 2. Product concept and design direction

Starward is a mobile/browser-playable idle space exploration and progression game. Its feel should combine a polished science-fiction command interface with accessible idle-game systems and meaningful long-term choices. The user has referenced **Idling to Rule the Gods (ITRTG)** as a mechanical inspiration, especially for scalable workforce assignment, crew/pet-like progression, and strategic resets. Use it as inspiration, not as a reason to copy its content or exact presentation.

The interface uses a dark space palette, cyan/teal accents, blue panels, readable white text, Chakra Petch for headings/numerals and Inter for body text. It has animated map/space elements, cards, crew portraits, progress indicators, and responsive layout. Landscape is preferred where it improves play, but the user previously asked for a layout preference rather than forcibly rotating or locking the device. Preserve accessibility and reduced-motion support.

The game should feel alive, but animation must not cause flicker, excessive rerendering, or unreadable UI. The user explicitly complained about sparse map animation and screen flicker. Smoothness and clarity are more important than decorative effects.

## 3. Critical architecture and data safety constraints

- The current game is intended to remain **one self-contained HTML file** for easy browser/mobile use. Do not migrate it into a framework or split it into modules unless the user explicitly approves that architectural change.
- Preserve the localStorage save key exactly: **`starward-v2`**. Do not rename it, replace it, or silently reset it.
- Existing player progress must survive updates. Inspect the current normalization/migration logic before changing state fields. Add backward-compatible defaults and migrations. Never discard unknown/legacy fields without a reason.
- The Settings screen must retain export/import and complete reset. Reset must be explicit and clearly warned. Never use reset as a debugging shortcut.
- Keep interface startup separate from simulation initialization. Render the interface first, then start guarded game logic. Catch startup/runtime/unhandled promise errors and show a recoverable error state with retry. A calculation failure must not blank the interface or erase a save.
- Keep timers and simulation calculations robust when the tab is backgrounded or the browser sleeps. Reconcile elapsed time from timestamps rather than assuming every interval fired. Offline progression needs explicit caps/rules and clear reporting.
- Use seconds-based player-facing timing and smooth live countdown displays. Avoid rerendering the whole interface on every tiny timer tick. Keep the visual clock separate from the simulation/save tick where possible.
- Save safely and regularly; test import/export and migration against a copy of a real old save.
- Never state tests passed unless actually run. Report exact checks, results, and what remains untested.
- Make small, reversible changes. Before a substantial edit, explain target files/areas and expected effects. Keep the previous build untouched and create a new numbered build for each accepted milestone.

## 4. What the current implementation appears to contain

Confirm every item by inspecting code and testing; this is a handover inventory, not a guarantee of bug-free behavior.

### Core loop / Bridge
- Stardust is the primary early progression currency and is generated by reactor levels and crew output.
- Reactor upgrades, reactor modules, crew recruitment offers, earnings multipliers, and a bridge/HUD are present.
- Reactor module concepts include cooling coils and crew efficiency; module levels reset on Jump.
- Economy balance was intended to start slowly (the design note suggested approximately 0.1 Stardust/second initially), with escalating reactor costs and an early cap that encourages Jump without preventing players from doing other activities.
- Verify the current actual generation formula and cost curves. Do not assume the original target is already achieved.

### System Map / missions / expeditions
- The current build includes an interactive SVG system map called the Helios Corridor, with selectable signatures, animated nodes/orbits/ship route, navigation confidence, destination profiles, and expedition status.
- Scan should discover/refresh signatures and has a requested six-hour cooldown. Verify current scan behavior and persistence.
- Missions should be short tasks sent to crew from the map, with duration choices originally envisioned as 1, 5, 10, 20, 30 minutes and 1 hour. Types include investigating signals, responding to distress, repairs, engine cleaning, EVA/spacewalks, and module work. Rewards should be balanced Stardust/resources and sometimes special events.
- Longer Expeditions unlock after the **fifth Jump**. They should support up to 10 crew and longer selected runs. Results are calculated/claimed through a clear result action when complete.
- The user wanted missions and expeditions managed from System Map rather than burying them in the Crew tab. Check current tab organization and avoid duplicate/conflicting management surfaces.
- Planet/assets discovery should be tied to expeditions and meaningful destination types, not an unexplained random appearance.

### Crew
- Crew are named characters, not anonymous boxes. The intended presentation is actual character cards with portraits, diverse appearance, name, class/role, stats, perks, backstory, and upgrades.
- Current code contains crew classes, traits, levels, XP, perk paths/choices, mastery/legacy fields, rank/evolution and ascension-related logic. Crew portraits/cards have visual styling and generated SVG portrait elements in some builds; inspect whether these meet the user's expectation.
- Crew management should support recruitment, inspect/detail view, rank/ability upgrades, ascend/evolve eligible members, and firing/removal with confirmation.
- Crew are separate from clone workers and drones. Crew go on missions/expeditions and contribute to fleet/production; clones are research/construction workers; drones perform operations and construction. Do not conflate these roles.
- Crew capacity originally starts at 10 and can be increased by +2 per Dark Matter purchase, with an overall maximum of 100 after unlocks. Verify current cap and upgrade implementation.
- Jump should reset most run-specific crew progression while preserving only explicitly designed legacy/permanent benefits. Audit exact reset behavior before changes.

### Assets / planets / facilities
- The former Planets tab was intended to become **Assets**. It should contain discovered planets, stations, mining hubs, and claimed asteroids.
- Asteroids can contain finite Dark Matter reserves. Discovery determines a finite total reserve and extraction rate; mining depletes the reserve over a defined lifetime. Example concept: a small passive amount such as 0.01 DM/minute, but balance it from actual game pacing rather than hardcoding the example.
- Asset filters may be needed later as collections grow.
- Planet count was intended to be theoretically unlimited; do not impose an arbitrary small hard cap without design approval.
- Infrastructure construction should be handled by drones/projects, not simply bought as instant Dark Matter upgrades. Permanent output improvements should be understandable and described clearly.

### Dark Matter / God Power / Jump
- Dark Matter is the game's **God Power**-like currency. It can come from Ancient battles, finite asteroid mining, and rare mission events/perks (usually a small amount, exceptionally up to 10 DM).
- Dark Matter stations and mining hubs should improve production in a clear, capped, incremental way. The early design discussed low percentage bonuses and a maximum around 10% for one station upgrade track; validate current implementation and avoid misleading descriptions.
- Void Shop should explain lifetime DM and any permanent earnings bonus clearly. Spending current DM should not make lifetime DM confusing or decrease lifetime totals.
- Jump is a strategic reset/prestige mechanic. It should not be a purchase with a Stardust cost. It awards rewards according to the agreed time-sensitive calculation: runs under one hour receive reduced rewards; at/after one hour full calculated rewards apply. The exact formula was established in earlier conversations but is not present in the supplied notes; recover it from the current implementation/history rather than inventing a replacement.
- Jump preview should show what resets, what persists, and estimated rewards before confirmation. The UI must be readable, with sufficient white text contrast.
- Ancients are late-game/story content. Do not make early progression require Ancient battles or create an indefinite lock. The user wants to decide detailed prerequisites later. Ancients can remain a later unlock with strong perks.

### Drones, clones, research, construction
- Drones are a scalable operational workforce. The user specifically asked for an ITRTG-style quantity selector with 1/10/100/MAX or equivalent, rather than listing every drone individually. Multiple drones should be deployable together and improve mission/operation results according to a balanced formula.
- Active drone deployments should be cancellable. A remaining specialist drone must not block all other mission types or leave the player with no useful action.
- Drone missions should be understandable; specialized drone descriptions must say what they do. Avoid unclear dead-end controls.
- Research and construction should use a separate clone workforce. Current build code describes starting with 1,000 clones and uses bulk purchase/assignment controls; clones are not named crew and do not join missions. Each clone should work on one active project at a time. Pausing a project releases workers; resuming preserves progress and requires staffing again. More assigned clones should increase work speed.
- Research uses Alloys and Research Data, with technologies such as Signal Analysis, Drone Firmware, Logistics Mesh, Engineering Protocols, Drone Efficiency, and Dimensional Theory visible in current code. Verify all unlocks, costs, caps, and effects.
- The user likes that some research costs Dark Matter and is out of reach at game start; retain meaningful long-term goals without blocking early play.
- Infrastructure construction should consume drone/clone effort as appropriate and should not be represented as an instant purchase if the design calls for a construction job.

### Cards
- Card database belongs in its own dedicated tab, not inside Jump.
- Cards should look and behave like actual collectible cards, with rarity colors, interactive selection/detail, filtering by rarity, and clear effect descriptions.
- Active card effects should correctly apply to all eligible reward calculations, including expedition results when the user claims/reviews them. Test multipliers such as 3x reward against mission/expedition result flows.
- Card collection should persist/reset according to the intended Jump rules; audit actual implementation.

### Story, Ancients, logs, settings
- Story/Chronicles tab exists in the current build with chapter unlock placeholders and image slots. Story content is currently placeholder and needs authored canon later.
- Ancients are late-game, story-unlocked content and should not gate early game.
- Logs tab should remain an event archive; the user explicitly requested that it remain unchanged during the earlier redesign. Preserve useful filtering and history.
- Settings should contain orientation preference, save export/import, and full reset. Preserve save key and backup safety.
- User reported unwanted notifications appearing at the bottom of Jump; ensure notifications/toasts are contextual, dismissible, and do not leak into unrelated tabs or obscure controls.

## 5. Direct user playtest feedback that must be treated as QA requirements

Read `Starward_Playtest_and_Bug_Notes.txt` in full. Key issues the user explicitly reported:
- Owned drones could not all be deployed together; add a scalable quantity/MAX selector.
- Drone deployment needed cancellation.
- Specialized drone states could leave the player with one unusable drone while other mission buttons were disabled.
- The map had too little animation and the whole screen flickered during refresh. Improve animation without full-screen flicker or constant rerendering.
- Player-facing time should use seconds rather than opaque ticks.
- “Ready review” required two clicks (first to show results, second to dismiss); make it one clear action.
- Crew did not look like real character cards with images; the user explicitly wanted portraits and actual cards.
- Jump should not cost currency; reward calculation depends on run duration, with reduced rewards below one hour and full rewards after one hour.
- Mining hub and Dark Matter station should be permanent-output infrastructure whose construction is handled by drones, not instant purchases in Jump tab.
- Cards must be in their own tab and visually interactive.
- Clone purchasing/assignment was too obscure; use a clear scalable ITRTG-like workforce interface.
- Planet discovery logic was unclear; make discovery rules visible and tied to gameplay.
- The user liked the research requiring DM and being initially out of reach.

## 6. Known build-history context

There are many historical HTML builds in the user's project archive (at least Builds 07 through 26). Important milestones visible in the saved files/history:
- Build 07/08: staged startup/recovery, progression core, crew perks, offline dungeons, DM/jumps, complete reset.
- Build 09: economy foundation.
- Build 10/11: drone operations and integrated economy/assets/research/offline progression.
- Build 12: immersive integration; user playtested and supplied detailed QA feedback.
- Build 13: card/crew presentation, map/visual refresh and responsive layout work.
- Builds 14–16: workforce refresh, scalable drone deployment, MAX synchronization.
- Build 17/18: compact fleet display and progression stability; scalable clone assignment, pause/release workers, clearer Jump preview, accessibility improvements.
- Build 19/20: living systems and live timer repair; separate timer display from simulation/save ticks.
- Builds 21/22: Bridge buy/refresh and max-level fixes.
- Builds 23–25: developer tools/profile switching and launch/navigation fixes.
- Build 26 file: `Starward_Build_26_Startup_Recovery.html`; filename says Build 26, while embedded title/comment says Build 25 developer profile fix. Inspect actual code and do not assume the label reflects a new feature set.

The older modular ZIP is an earlier snapshot (Build 05 era), and should not replace the newer single-file implementation.

## 7. Recommended workflow after audit

Phase A — Stabilize and verify existing systems:
1. Run the current HTML locally in a real browser, preferably desktop Chromium and Android Chrome if available.
2. Test clean first launch, existing save load, save migration, offline return, export/import, reset confirmation, and recovery from a deliberately simulated error using a disposable test profile.
3. Verify every navigation tab and every visible button. Record broken controls and console errors.
4. Test core economy math, crew recruitment, missions, expeditions, drones, clone staffing, construction, cards, assets, Jump reset/persistence, and Ancients unlock.
5. Check screen flicker, map animation, countdown accuracy, responsive/landscape layout, reduced-motion mode, contrast, and toast placement.
6. Fix the highest-impact defects before adding new content.

Phase B — Balance and UX:
- Document the actual formulas for Stardust, reactor costs, crew output, mission rewards, drone scaling, clone work, Dark Matter generation, card effects, offline progress, and Jump rewards.
- Create a small balance sheet/table with starting values, growth curves, caps, and reset behavior.
- Ensure descriptions match actual effects. Do not leave misleading placeholder labels.

Phase C — Content and expansion:
- Expand crew roster, portraits, recruitment methods, perk trees, rank/ascension paths.
- Add meaningful map signatures and destination-specific mission/expedition content.
- Build the Assets collection with finite asteroid extraction and discoverable planets/stations.
- Develop story chapters and later Ancient encounters after core progression is stable.

## 8. How to work with the user

The user prefers direct, practical communication and careful implementation. Think through the design before coding. Do not rush into broad rewrites. When a design decision is not specified, present a small number of concrete alternatives and ask one focused question. The user prefers typing free-form answers rather than being forced into a rigid multiple-choice flow.

For each development task:
- State the problem and intended change briefly.
- Inspect the exact code path first.
- Make a focused change.
- Run syntax/static checks and relevant behavior tests.
- Return the complete updated single-file HTML (not just snippets), plus a short change log and test report.
- Keep the previous build untouched.
- Never invent prior decisions or claim that an untested mechanic is finished.

## 9. Your immediate task

Start with a no-edit audit of the supplied files. Then give the user a prioritized report with:
- Current architecture and save compatibility risks.
- What is demonstrably implemented in Build 26.
- What appears incomplete or unverified.
- Which user-reported bugs remain unresolved.
- A proposed first stabilization milestone.

Do not implement new features until the user reviews and approves the audit and first milestone.
