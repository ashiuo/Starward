STARWARD

COMPLETE IMMERSION, UX & VISUAL EXPERIENCE OVERHAUL

0. MISSION

We are undertaking a substantial improvement of Starward's overall player experience.

The objective is to make Starward feel like a cohesive, atmospheric, living science-fiction universe rather than a collection of game screens, menus, panels and disconnected mechanics.

The game already has established systems, environments, exploration mechanics, procedural generation, planetary charting, mining, settlements, ships, crew, progression and persistence.

We are NOT starting over.

We are NOT replacing the existing game architecture.

We are NOT adding unnecessary gameplay systems.

We are improving how the existing universe looks, feels, communicates with the player and responds to interaction.

This assignment covers:

1. Complete UX and menu simplification.
2. A consistent contextual interaction system.
3. Better graphical popups and interaction progression.
4. A living planetary chart with fixed system geography.
5. Improved planetary and asteroid exploration presentation.
6. More convincing environments, settlements and districts.
7. A more immersive ship experience.
8. Improved animation, effects and environmental feedback.
9. Better sound design and music integration.
10. Consistency across the entire game.

The result must be implemented in the existing project, not delivered as a collection of mockups or proposals.

---

1. NON-NEGOTIABLE PROJECT CONSTRAINTS

Before doing anything, inspect the complete existing project.

Understand the current implementation, architecture, game loop, rendering systems, UI components, interactions, persistence and build configuration.

Use the current repository state as the source of truth.

Do not assume that previously documented features are still implemented exactly as described. Verify them.

Technical constraints

- Preserve the existing TypeScript and Vite architecture.
- Preserve the existing imperative DOM and custom CSS approach.
- Do not migrate to React merely because dependencies exist.
- Do not introduce an unnecessary game engine.
- Do not introduce heavy rendering dependencies without a demonstrated technical need.
- Preserve the Capacitor Android integration.
- Preserve the existing Gradle build configuration.
- Preserve desktop compatibility where practical.
- Do not break existing save slots or save compatibility.
- Do not reset player progression.
- Do not remove existing game content to simplify implementation.
- Do not replace working systems with temporary mock implementations.
- Do not weaken tests to make the build pass.

Primary platform

Starward is primarily a MOBILE LANDSCAPE game.

Design decisions must prioritize:

- Landscape screen dimensions.
- Touch interaction.
- Comfortable thumb reach.
- Readable text.
- Appropriate spacing.
- Limited persistent interface elements.
- Responsive layouts.
- Efficient rendering on mobile hardware.

Desktop should remain functional, but mobile landscape is the primary design target.

---

2. FIRST TASK: COMPLETE UX AUDIT

Before redesigning individual components, examine the entire existing user interface.

Identify:

- All menus.
- All navigation systems.
- All persistent HUD elements.
- All drawers and panels.
- All popups.
- All interaction prompts.
- All screens containing duplicated information.
- All actions requiring multiple navigation steps.
- All nested menus.
- All interfaces that compete for screen space.
- All interactions that could happen directly in the current environment.

Produce an internal understanding of the existing interface before making changes.

Do not stop after producing an audit report.

Use the audit to implement the redesign.

2.1 The central UX problem

The current interface contains too many menus, too many clicks and too much simultaneously displayed information.

This must be corrected.

The player should not feel like they are navigating an application.

The player should feel like they are inhabiting a universe.

New design philosophy

- Fewer menus.
- Fewer screens.
- Fewer clicks.
- Fewer permanently visible controls.
- Less text on screen.
- More contextual interactions.
- More direct actions.
- More environmental communication.
- More space dedicated to gameplay and scenery.

Do not simply make existing menus smaller.

Consolidate, remove duplication and rethink the navigation structure.

2.2 Consolidate related functionality

Inspect the existing functionality and group related actions logically.

Possible conceptual groups include:

- Ship: equipment, upgrades, cargo and ship status.
- Navigation: planetary chart, destinations and travel.
- Exploration: scanning, planetary information and discoveries.
- Operations: mining, missions and crew activities.
- Personal: character, journal and settings.

These are conceptual groups, not a requirement to create five permanent navigation buttons.

Use the smallest navigation structure that can expose all existing functionality clearly.

Avoid creating additional navigation layers.

Do not remove important features. Make them easier to reach.

2.3 Progressive disclosure

Only display information relevant to the current situation.

Examples:

- Space exploration: ship status, navigation and important alerts.
- Planetary chart: celestial objects and relevant discovery information.
- Planetary surface: nearby points of interest and available interactions.
- Mining: active resource chunk, extraction status and remaining quantity.
- Station: current location and available services.
- Ship interior: relevant equipment, crew and ship interactions.

Detailed information should be available on demand.

Do not permanently display information simply because it exists.

---

3. UNIFIED CONTEXTUAL INTERACTION SYSTEM

This is one of the most important parts of the assignment.

Replace unnecessary traditional menu navigation with a consistent graphical contextual interaction language.

The player should interact directly with the world.

3.1 Basic interaction model

Establish a consistent interaction pattern:

SELECT → INSPECT → ACT → CONFIRM

Not every interaction needs all four stages.

Simple interactions should remain simple.

Selection

When selecting an object:

- Display a compact contextual popup.
- Identify the selected object.
- Show its relevant status.
- Display only the most useful available actions.
- Provide access to additional information when necessary.

Do not display a large information panel automatically.

Inspection

When requesting more information:

- Display a compact graphical information panel.
- Use icons, visual indicators and short descriptions.
- Organize information by relevance.
- Avoid unnecessary paragraphs.
- Allow easy dismissal.

Action

Available actions should depend on:

- Selected object.
- Current location.
- Player progression.
- Equipment and upgrade requirements.
- Resource availability.
- Current game state.

Never display actions that cannot currently be performed without clearly explaining why they are unavailable.

Confirmation

Use visual confirmation for meaningful actions.

Examples:

- Scan completed.
- Resource extracted.
- Destination selected.
- Equipment installed.
- Interaction completed.

Do not interrupt the player with confirmation dialogs for every trivial action.

3.2 Graphical popups

Develop a consistent visual language for contextual popups.

Desired characteristics:

- Compact.
- Attractive.
- Clearly readable.
- Atmospheric science-fiction styling.
- Appropriate iconography.
- Minimal text.
- Smooth entrance and exit animations.
- Clear action hierarchy.
- Appropriate transparency and contrast.
- Consistent typography.

Popups must not obscure important gameplay objects.

Position them intelligently based on available screen space and selected object position.

Do not create overlapping popups or multiple competing panels.

Only one primary contextual interaction should dominate the screen at a time.

3.3 Tap and hold interactions

Use different interaction types appropriately.

Tap

For:

- Selection.
- Inspection.
- Simple actions.
- Opening a compact contextual popup.

Hold

For actions that meaningfully require sustained interaction.

Examples:

- Mining.
- Scanning where existing mechanics require it.
- Confirming consequential operations.
- Other existing hold-based actions.

Use graphical progress indicators.

Possible presentations:

- Radial progress.
- Circular progress around an action icon.
- Compact linear progress.
- Animated progress ring.

Requirements:

- Smooth progression.
- Clear start state.
- Clear completion state.
- Clear cancellation state.
- Early release must cancel actions where the existing mechanic requires continuous holding.
- Prevent accidental repeated activation.
- Provide appropriate touch feedback.
- Preserve existing input and control behaviour.

Do not convert every tap into a hold.

Do not change existing action durations or gameplay requirements merely to support the new interface.

3.4 Contextual action examples

Asteroid

- Inspect asteroid.
- Select individual detected resource chunk.
- Scan chunk.
- Inspect identified composition.
- Mine available chunk.

Planet

- Inspect planet.
- View available information.
- Scan where appropriate.
- Land when landing requirements are satisfied.

Station

- Inspect.
- Dock.
- Access relevant services.
- Trade or manage operations through the appropriate contextual interface.

Crew

- Inspect.
- Assign.
- Manage existing available activities.

Building

- Enter.
- Interact with relevant services.
- Access available building functions.

These examples describe how existing functionality should be accessed.

Do not create new mechanics simply to fill out the examples.

---

4. PLANETARY CHART: A LIVING UNIVERSE WITH FIXED GEOGRAPHY

The current planetary charting direction is good.

It serves exploration and gives the player a stable representation of the system.

Preserve this direction.

Do not replace it with a conventional constantly moving orbital simulation.

4.1 Absolute rule: fixed chart positions

The chart's astronomical geography must remain stable.

Do not:

- Move planets around the chart.
- Drift asteroids.
- Move stars.
- Rearrange celestial objects during animation.
- Randomize positions every time the chart opens.
- Allow visual effects to change object coordinates.
- Introduce continuous orbital movement for chart objects.

The system chart is an exploration and navigation instrument.

Its geographical representation must remain predictable.

Animation must be a separate visual layer.

4.2 Planets

Introduce appropriate, restrained visual animation.

Rocky planets:

- Subtle surface rotation.
- Surface details that rotate consistently with the body.
- Atmospheric effects where appropriate.
- Lighting and shadow effects.

Gas giants:

- Animated atmospheric bands.
- Moving cloud systems.
- Subtle storms.
- Distinctive atmospheric patterns.
- Appropriate colour variation.

Ice worlds:

- Subtle surface effects.
- Cold atmospheric lighting.
- Appropriate visual identity.

Volcanic worlds:

- Appropriate emissive surface details.
- Restrained volcanic activity where supported by the existing art direction.

Do not apply identical animation to every planet.

Each celestial body should have an appropriate visual identity.

Planet positions and chart interaction coordinates must remain fixed.

4.3 Moons

Moons are the exception to the fixed-position rule.

Moons may orbit their parent planets.

Requirements:

- Smooth orbital movement.
- Restrained orbital speeds.
- Clear parent-child relationships.
- Appropriate orbital distances.
- Consistent animation.
- No movement outside the established parent-planet orbital area.

The moon's visual position and hit-testing position must remain synchronized.

Moon animation must not change the chart's planetary layout or the positions of other objects.

4.4 Stars

Improve stellar presentation with:

- Gentle twinkling.
- Subtle corona animation.
- Occasional restrained flares.
- Appropriate light emission.

Stars must remain at their established chart positions.

Avoid excessive flashing or brightness.

4.5 Asteroids

Asteroids must remain completely stationary.

No drifting, rotation or animated chart-position movement.

However, individual resource chunks can have appropriate visual signatures.

Important: asteroid resource architecture

An asteroid can contain multiple distinct, individually mineable resource chunks.

An asteroid is not one unified resource deposit.

Each chunk has its own:

- Identity.
- Composition.
- Finite available quantity.
- Detection/scanning state according to existing mechanics.
- Mining state.
- Depletion state.

Preserve the existing resource-generation and chunk-management systems.

Scanner requirements

Scanner upgrades determine which resource chunks can be revealed by the scanner.

An insufficient scanner must not reveal a chunk that it cannot detect.

Do not bypass existing scanner progression through visual effects, icons or hidden information panels.

Individual chunk scanning

Scanning concerns an individual resource chunk, not the entire asteroid.

- Scanning one chunk must not automatically scan other chunks.
- Each chunk retains its independent state.
- Once the initial scan identifies a chunk, its composition can be inspected.
- The player can mine the identified chunk according to existing mining rules.
- Mining yields are finite.
- A depleted chunk cannot provide additional resources.
- Depleting one chunk must not deplete other chunks.

Preserve existing scan requirements, rewards, durations, scanner upgrade rules and mining yields.

Do not invent a second asteroid resource system.

Resource visual signatures

Visual effects belong to individual chunks.

Metal-bearing chunks:

- Subtle warm metallic glow.
- Appropriate mineral appearance.

Ice-bearing chunks:

- Subtle cyan or cold-blue glow.
- Appropriate icy appearance.

Mixed composition:

- Appropriate combination of visual signatures.

Ordinary chunks:

- No resource-specific glow.

The visual representation must respect what the player's equipment and current exploration state have actually revealed.

Do not expose hidden resource information prematurely.

Mining effects

Mining animation should be local to the selected chunk.

Examples:

- Small extraction particles.
- Appropriate light effects.
- Localized mining activity.
- Visual indication of depletion.

Do not animate the entire asteroid unnecessarily.

4.6 Nebulae and background

Nebulae may have subtle atmospheric movement.

Use:

- Multiple visual layers.
- Slow cloud movement.
- Restrained colour variation.
- Subtle lighting.
- Depth effects.

Background stars may twinkle.

Subtle parallax is acceptable for background layers where it does not compromise chart readability.

Do not allow background effects to move or obscure actual chart objects.

---

5. EXPLORATION PRESENTATION

Exploration should communicate discovery through visual feedback.

Do not introduce new gameplay progression as part of this assignment.

Improve presentation of existing exploration mechanics.

5.1 Discovery states

Preserve existing discovery and survey states.

Make them visually distinguishable.

Examples:

- Unknown.
- Detected.
- Identified.
- Scanned.
- Surveyed.
- Fully explored, where supported by existing mechanics.

Do not invent state transitions that do not exist in the actual game.

5.2 Scanning

Improve existing scanning presentation through:

- Visible scan effects.
- Appropriate targeting indicators.
- Progress feedback.
- Clear completion feedback.
- Relevant information appearing when available.

For asteroid chunks, scanning must remain independent per chunk.

For other celestial objects, preserve their existing scanning behaviour.

5.3 Discovery feedback

When something is discovered:

- Use a restrained visual reveal.
- Present the discovery clearly.
- Avoid unnecessarily large popups.
- Allow the player to continue exploring.
- Make significant discoveries feel rewarding.

Not every discovery needs a cinematic interruption.

The importance of the discovery should determine the presentation.

5.4 Environmental storytelling

Where existing content supports it, make the environment communicate information.

Examples:

- Abandoned structures.
- Unusual geological formations.
- Industrial installations.
- Damaged equipment.
- Environmental anomalies.
- Recognizable landmarks.

Do not turn every environmental detail into a quest marker.

Allow the player to observe and investigate.

---

6. PLANETARY SURFACES AND ENVIRONMENTAL PRESENTATION

Improve the sense that planetary locations are actual places.

Inspect existing planetary biome rendering and environmental systems.

Build upon the existing art direction.

6.1 Environmental diversity

Different biomes should have distinct visual identities.

Use appropriate combinations of:

- Terrain details.
- Colour palettes.
- Atmospheric lighting.
- Vegetation.
- Geological formations.
- Environmental particles.
- Shadows.
- Background scenery.
- Local environmental effects.

Avoid making every planet look like a recoloured version of the same environment.

6.2 Environmental animation

Introduce appropriate restrained effects:

- Wind-related vegetation movement.
- Atmospheric particles.
- Dust.
- Subtle environmental motion.
- Local machinery activity.
- Appropriate lighting effects.

Animation must not interfere with character movement, collisions or gameplay.

6.3 Environmental readability

Important interactive objects must remain recognizable.

Do not sacrifice gameplay readability for visual complexity.

Objects should have clear silhouettes, suitable contrast and understandable interaction states.

---

7. ANCHOR, SETTLEMENTS AND DISTRICTS

Anchor should feel like an inhabited place, not merely a collection of selectable buildings.

Preserve the existing district architecture and settlement systems.

7.1 District identity

Each district should have a recognizable identity.

Use appropriate differences in:

- Architecture.
- Lighting.
- Environmental details.
- Building appearance.
- Vegetation.
- Machinery.
- Ambient effects.
- Local atmosphere.

An industrial district should not look like a commercial district with different labels.

7.2 Signs of life

Where supported by existing systems, improve:

- NPC presence.
- Ambient activity.
- Machinery operation.
- Building activity.
- Lighting.
- Environmental movement.

Avoid adding large numbers of unnecessary NPCs or expensive simulations.

7.3 Buildings

Make buildings visually communicate their function.

Examples:

- Workshops should look like workshops.
- Commercial buildings should look like commercial buildings.
- Residential buildings should communicate habitation.
- Industrial facilities should communicate production.

Use the existing Kenney assets and other project assets appropriately.

Preserve their licenses and attribution requirements.

7.4 Building interactions

Use the unified contextual interaction system.

Approaching or selecting a building should expose relevant actions without requiring the player to navigate multiple menus.

Do not create duplicate service interfaces.

---

8. SHIP EXPERIENCE

The ship should feel like an important part of the player's identity and experience.

Improve its presentation without turning Starward into a complicated spaceship simulator.

8.1 Ship identity

Make the ship feel like a persistent, functional object.

Improve the visual relationship between:

- Ship appearance.
- Installed equipment.
- Upgrades.
- Cargo.
- Crew.
- Operations.

Where existing systems support it, installed upgrades should be visually represented.

8.2 Ship environment

Improve the presentation of existing ship environments.

Appropriate details may include:

- Cockpit lighting.
- Instrumentation.
- Interior lighting.
- Equipment activity.
- Subtle machinery effects.
- Crew presence.
- Environmental ambience.

8.3 Crew

Where existing crew systems support it:

- Give crew members visible presence.
- Improve their interaction presentation.
- Make their assigned activities understandable.
- Use compact contextual interfaces for crew interactions.

Do not invent new crew mechanics.

8.4 Ship navigation

Keep navigation understandable and direct.

Do not bury essential navigation actions inside multiple menus.

Use the improved contextual interaction system and existing navigation architecture.

---

9. ANIMATION AND VISUAL FEEDBACK

Create a consistent animation language throughout Starward.

Different environments and objects may have different behaviours, but animation should feel like it belongs to the same universe.

9.1 Animation principles

- Smooth.
- Restrained.
- Purposeful.
- Consistent.
- Responsive.
- Performance-conscious.

Avoid constant unnecessary movement.

Not everything needs to animate.

Animation should communicate life, state, action or feedback.

9.2 Interaction feedback

Improve feedback for:

- Selection.
- Hover where applicable.
- Focus.
- Hold progression.
- Action completion.
- Cancellation.
- Resource extraction.
- Discovery.
- Navigation.
- Equipment changes.

The player should understand what happened without needing to read a long message.

9.3 Rendering performance

- Use delta-time-based animation.
- Avoid unnecessary per-frame allocations.
- Cache static rendering layers.
- Avoid duplicate animation loops.
- Stop or reduce rendering work when screens and environments are hidden.
- Pause or reduce effects when the application is inactive.
- Respect mobile device pixel ratio.
- Keep GPU and CPU requirements reasonable.
- Avoid excessive particle counts.
- Avoid unnecessary full-screen effects.

Do not sacrifice mobile performance for decorative animation.

---

10. SOUND DESIGN AND MUSIC

Sound is an important part of immersion.

Inspect the existing audio system before making changes.

Improve the way existing sound and music are presented and integrated.

10.1 Environmental audio identity

Where appropriate, distinguish environments through ambient sound.

Examples:

Deep space:

- Subtle electronic ambience.
- Ship systems.
- Appropriate engine sounds.

Planetary surfaces:

- Wind.
- Environmental ambience.
- Appropriate geological or biological sounds.

Industrial settlements:

- Machinery.
- Equipment.
- Distant activity.

Commercial areas:

- Ambient conversations.
- Commerce-related sounds.
- Settlement activity.

Mining:

- Extraction equipment.
- Machinery.
- Appropriate resource extraction feedback.

Ship interiors:

- Ventilation.
- Electronics.
- Engines.
- Interior ambience.

Do not make environments unnecessarily noisy.

10.2 Interaction sounds

Provide suitable audio feedback for:

- Selection.
- UI interaction.
- Scanning.
- Mining.
- Discovery.
- Equipment installation.
- Navigation.
- Important confirmations.

Avoid using the same sound for every interaction.

10.3 Music

Preserve the existing music system and its controls.

Improve contextual transitions where the existing architecture supports it.

Music should support:

- Exploration.
- Discovery.
- Quiet moments.
- Danger.
- Important encounters.
- Locations.

Avoid abrupt transitions and repetitive music behaviour.

Do not use copyrighted music without appropriate permission.

10.4 Audio lifecycle

Ensure:

- Music and effects respect user settings.
- Audio pauses or behaves appropriately when the application becomes inactive.
- Volume controls remain functional.
- Audio does not unexpectedly continue after leaving the game or switching applications.

---

11. VISUAL CONSISTENCY

Establish one coherent artistic identity across the entire game.

The universe can contain different environments, architecture and lighting conditions without making the interface and rendering feel disconnected.

Maintain consistency in:

- Typography.
- Iconography.
- Interaction indicators.
- Popup styling.
- Animation principles.
- Lighting.
- Colour treatment.
- UI transitions.
- Sound feedback.

Preserve the existing Industrial Dawn and Deep Space direction where appropriate.

Do not flatten the game's visual identity into a generic blue holographic interface.

Use colour and atmosphere to communicate different environments.

The interface should complement the environment, not compete with it.

---

12. MOBILE LANDSCAPE UX REQUIREMENTS

This section is mandatory.

Every major interaction must be evaluated on a mobile landscape screen.

Layout

- Avoid oversized headers.
- Avoid excessive permanent navigation.
- Avoid full-screen panels for simple interactions.
- Avoid unnecessary vertical stacking.
- Avoid small, difficult-to-tap controls.
- Avoid important actions near uncomfortable screen edges.
- Preserve sufficient visibility of the game world.

Popups

- Keep contextual popups compact.
- Position them intelligently.
- Prevent screen-edge clipping.
- Avoid obstructing important targets.
- Allow quick dismissal.
- Keep action buttons appropriately sized.

HUD

- Show only essential persistent information.
- Allow secondary information to be opened when needed.
- Avoid duplicated status displays.
- Avoid multiple panels competing for attention.

Input

- Preserve existing touch controls.
- Preserve existing movement behaviour.
- Ensure tap and hold interactions work reliably.
- Prevent UI interactions from accidentally triggering world interactions.
- Handle pointer release and cancellation correctly.
- Support appropriate interaction feedback.

---

13. IMPLEMENTATION STRATEGY

This is a substantial assignment, but it must be approached as one coherent improvement to the existing game.

Do not turn it into a collection of unrelated redesigns.

13.1 Inspect

Inspect the current implementation and identify:

- Existing UI architecture.
- Existing menu and navigation components.
- Existing contextual interaction code.
- Existing planetary chart rendering.
- Existing celestial object models.
- Existing asteroid chunk data and scanner logic.
- Existing planetary surface rendering.
- Existing settlement and district systems.
- Existing ship and crew systems.
- Existing animation infrastructure.
- Existing audio infrastructure.
- Existing save and persistence architecture.
- Existing tests and Android packaging.

Use the actual current source code as the implementation reference.

13.2 Consolidate

Before adding new components:

- Identify reusable existing components.
- Remove redundant UI where safe.
- Consolidate duplicated interactions.
- Establish common interaction and popup patterns.
- Reuse existing rendering utilities.
- Reuse existing animation infrastructure.

Do not create parallel systems that perform the same job.

13.3 Implement

Implement the redesign directly.

Prioritize changes that improve the entire experience rather than isolated cosmetic improvements.

Do not stop after writing a plan.

Do not deliver only static mockups.

Do not leave core functionality as TODO comments.

Do not replace working gameplay with demonstrations.

13.4 Preserve

Maintain existing functionality throughout implementation.

Pay particular attention to:

- Save/load.
- Procedural generation.
- Exploration progression.
- Planetary chart positioning.
- Asteroid chunk identities and quantities.
- Scanner upgrades.
- Mining and depletion.
- Ship systems.
- Crew systems.
- Settlement systems.
- Navigation.
- Mobile controls.
- Android packaging.

Do not change gameplay balance unless a change is strictly necessary and explicitly justified.

---

14. TESTING AND VERIFICATION

The redesign must be verified against the actual project.

Run the existing test suite.

Run TypeScript checks.

Run the production build.

Run the Android packaging and asset verification process.

Do not report a check as successful unless it was actually executed successfully.

Specific tests to add or update

UX and interactions

- Contextual popups expose only valid actions.
- Popups can be dismissed correctly.
- Hold interactions progress correctly.
- Early release behaves correctly.
- Touch interactions do not trigger unintended gameplay actions.
- Contextual actions preserve existing prerequisites.

Planetary chart

- Planetary chart coordinates remain deterministic.
- Visual animation does not modify chart coordinates.
- Stars remain at fixed positions.
- Asteroids remain stationary.
- Moons remain within their established parent-planet orbital areas.
- Moon hit-testing follows rendered positions.
- Background animation does not interfere with object selection.

Asteroid chunks

- Each chunk retains its independent identity.
- Scanner upgrade restrictions remain intact.
- Individual scanning does not reveal unrelated chunks.
- Composition presentation reflects actual known information.
- Mining yields remain finite.
- Depleted chunks cannot provide additional resources.
- Resource glows do not reveal hidden information.
- Mining effects remain localized.

Rendering and lifecycle

- Animation loops are cleaned up correctly.
- Hidden screens do not perform unnecessary rendering.
- Inactive application state is handled appropriately.
- Repeated opening and closing of interfaces does not create duplicate loops or event listeners.

Persistence

- Existing saves remain compatible.
- No animation state corrupts gameplay persistence.
- Existing discovery and mining progression survives save/load.

---

15. DELIVERY REQUIREMENTS

At completion, provide a clear implementation report.

Include:

1. Major UX changes.
2. Menus and panels consolidated or removed.
3. New contextual interaction behaviour.
4. Graphical popup and hold-progress improvements.
5. Planetary chart animation improvements.
6. Asteroid visual and interaction changes.
7. Environmental and settlement improvements.
8. Ship experience improvements.
9. Audio changes.
10. Performance considerations.
11. Tests executed and their actual results.
12. Production build result.
13. Android build result.
14. Known limitations or unfinished work.

Identify important source files changed.

If any requested improvement could not be completed, explain exactly why rather than pretending it is implemented.

---

16. FINAL DESIGN PRINCIPLES

These principles take precedence over decorative ideas.

THE WORLD IS THE MAIN INTERFACE.

Players should spend their time exploring the universe, not navigating menus.

CONTEXT BEFORE NAVIGATION.

If an action can happen directly in the current environment, do not send the player through several screens to perform it.

LESS INFORMATION, BETTER INFORMATION.

Show what matters now. Reveal details when requested.

FIXED GEOGRAPHY, LIVING CELESTIAL OBJECTS.

The planetary chart remains stable. Appropriate celestial objects and environmental elements animate without rearranging the system.

INDIVIDUAL ASTEROID CHUNKS, NOT WHOLE-ASTEROID SCANNING.

Preserve the existing finite, independently scanned and mined resource chunk model.

MOBILE LANDSCAPE FIRST.

The interface must breathe and leave room for the game world.

ATMOSPHERE WITHOUT CLUTTER.

Visual richness must not undermine readability or performance.

IMPROVE, DO NOT REPLACE.

Preserve working architecture, gameplay, content and progression.

---

FINAL INSTRUCTION

Take ownership of this improvement.

Inspect the current project, understand its existing systems, make the necessary implementation decisions and execute the work.

Do not ask me to make decisions about details that can be determined by inspecting the existing implementation.

Do not spend the entire task producing plans and recommendations.

Do not introduce unnecessary features, menus or abstractions.

Do not perform a superficial cosmetic pass and declare the assignment complete.

Deliver a genuinely improved Starward experience.

The intended result is a visually distinctive, atmospheric, responsive science-fiction exploration game where the player interacts naturally with the universe, discovers things through observation and exploration, and spends very little time fighting the interface.

Starward should feel like a universe the player inhabits, not an application the player operates.