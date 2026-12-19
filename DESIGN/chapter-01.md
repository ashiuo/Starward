# Chapter 01 — Before the Launch

## Status

This is a proposed playable chapter. The premise and Elenar's role come from the [story bible](story.md). Scene names, dialogue, timing and objectives below are drafts for review. The chapter and cinematics are not implemented in the main game.

## Intent

Let the player experience a morning in Anchor before leaving it. The pilot has already built their ship. Their relationship with Elenar and their familiarity with the port give the launch its emotional weight.

The critical route stays short. Other districts, homes and terminals remain available for optional exploration. The player chooses when to launch.

## Scene 1 — Morning in Home Alley

**Cinematic proposal** — 8–12 seconds, skippable.

1. Begin above Lower Port as warm morning light reaches the buildings and native canopy.
2. Follow a passing hover vehicle toward the pilot's home.
3. Cut inside to a workbench, a few salvaged parts and the open doorway.
4. Hand control to the player beside the doorway.

The player can inspect a personal belonging or read a short terminal message from Elenar. Both are optional.

**Draft terminal message**

> Your ship is ready. Come by the workshop when you're up. I saved you a cup.

## Scene 2 — Elenar's Workshop

Walk to the workshop in Lower Port. Elenar is working at a bench. A short conversation introduces their relationship and offers one final inspection of the ship.

**Draft dialogue**

> **Elenar:** There you are. I was beginning to think you'd sleep through your own launch.
>
> **Pilot:** I wanted to check the seals one more time.
>
> **Elenar:** Good. That's how I know you listened.

**Player replies**

- “You taught me well.” Elenar acknowledges their shared history.
- “I'm a little nervous.” Elenar offers practical reassurance.
- “Let's check the ship.” Continue to the inspection interaction.

**Interaction proposal** — Inspect a seal and confirm its condition. Show a brief visual response and mark the inspection complete. Allow the player to skip the inspection after the conversation. Avoid a resource grind.

## Scene 3 — A walk through the neighborhood

The player may take a short optional errand toward Lantern Quarter. A shopkeeper recognizes them from their port days. This establishes that the pilot has a life beyond the workshop.

**Draft dialogue**

> **Shopkeeper:** Off to the port again?
>
> **Pilot:** This time I might keep going.
>
> **Shopkeeper:** Then take something warm for the road.

The gift is a story gesture. Any actual item reward needs balancing and approval. The player can continue directly to the launch pad.

## Scene 4 — The launch pad

The pilot reaches their ship. Show a short, skippable cinematic as the camera reveals the craft and the spaceport beyond it. Elenar arrives or is already waiting. She does not need a long farewell speech.

**Draft dialogue**

> **Elenar:** You built this with your own hands. Remember that when the sky feels too big.
>
> **Pilot:** I'll come back.
>
> **Elenar:** I know where to find you.

Offer **Launch** and **Stay on Anchor**. Launch requires explicit confirmation. Staying returns control to the district.

## Scene 5 — First flight

**Cinematic proposal** — 10–15 seconds, skippable.

1. Show the ship lifting above the pad and the canopy receding below.
2. Cut to the existing space map as the ship clears the atmosphere.
3. Introduce a nearby destination and a single navigation prompt.

The chapter ends when the player gains normal flight control. A later discovery can introduce surveys without interrupting the launch.

## Dialogue behavior

- Present one speaker and a short line at a time. Offer choices only when they change tone or the next action.
- Support touch, keyboard advance and a clear close or skip action.
- Keep the speaker name visible. Use a portrait only when approved art is available.
- Record important choices and completed scenes so revisiting a location cannot repeat rewards.
- Keep dialogue and optional terminal notes readable at Android landscape sizes.

## Cinematic behavior

- Use short camera moves and cuts within the existing map presentation.
- Keep a visible **Skip** action. Skipping reaches the same story state as watching.
- Offer reduced motion with still frames or simple fades. Avoid flashing and abrupt zooms.
- Separate music, ambience and dialogue settings. Provide text for spoken lines.
- Save at scene boundaries and restore control safely after interruption.

## Popup presentation

Use a dimmed background with a subtle 2-pixel blur for overlays. Keep the active panel sharp. Respect reduced-transparency preferences by using a stronger dim without blur. Avoid stacking blurred overlays.

## Proposed state progression

1. Begin at Home Alley.
2. Complete the workshop conversation.
3. Optionally visit the shopkeeper or inspect the seal.
4. Confirm launch at the pad.
5. Enter normal flight and mark the chapter complete.

Persist scene completion and launch confirmation in a versioned save. Treat a reload during a cinematic as a return to the last completed scene boundary.

## Decisions still needed

- Final planet name and pilot identity.
- Whether the optional errand has a tangible reward.
- Final dialogue, camera framing, audio and cinematic art.
- How Elenar appears in the launch scene and when her next message arrives.
