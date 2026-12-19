# Interactions

## Interiors

Selecting a home reveals an entry action. Inside, allow touch movement and keyboard movement, clear furniture collisions, object inspection and an obvious exit. Use small readable prompts. The standalone preview supports these actions for authored and generated homes.

## Terminals

The prototype home terminal opens by touch or by pressing E nearby. It has compact sections for inventory, research, production, notes and status.

- Inventory transfers one item at a time between personal cargo and a locker.
- Research spends data to unlock a fabrication recipe.
- Production consumes scrap and completes a timed batch.
- Notes contain Elenar's message and a local directory.
- Status summarizes research and fabrication availability.

These are demonstration rules with in-memory state. Their costs and recipes are provisional. The main game already has its own inventory, research and industry systems. Integration should use authoritative game state and existing validation where applicable.

## Exploration

Favor short contextual interactions, environmental clues and optional conversations. A discovery should tell the player something about a place. Avoid requiring repetitive production tasks to progress the story.

## Accessibility and mobile

Provide large touch targets, keyboard alternatives, clear focus and readable text. Keep important actions visible. Avoid dense modal stacks. Pause movement while a modal is open.
