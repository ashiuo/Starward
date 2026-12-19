# Implementation handoff

## Branch and status

Branch `design/anchor-story-and-world` starts from `exploration/living-systems` at `5549c8f`. It carries the local Anchor preview work and this design handoff.

The TypeScript game is in `src/scripts/` and the interface in `src/ui/`. Existing systems include flight, cargo, industry, research, planetary science, faction traffic and local saves. Inspect the source for current behavior before making integration assumptions.

## Standalone prototype

- `npm run generate:anchor` generates `public/anchor/anchor-district.json`, `preview.html` and the SVG art.
- `tools/generate-anchor.mjs` exports the district, story markers and preview.
- `tools/anchor-world.mjs` plans seeded neighborhood lots, access paths and native growth around authored landmarks.
- `tools/anchor-districts.mjs` defines the nine-block grid, named landmarks and district profiles.
- `tools/anchor-daylight.mjs` supplies the preview solar cycle and lighting overlay. Street lamps and land-use rules are part of the district plan.
- `tools/anchor-streets.mjs` draws preview road markings, street labels, signs and facade windows. Storey counts and signs are exported as building properties.
- `tools/anchor-traffic.mjs` provides lightweight preview hover traffic. The preview respects reduced-motion preferences and stops traffic animation when hidden.
- `tools/anchor-art.mjs` creates original interior and ship concept art.
- `tools/anchor-interiors.mjs` provides walking, collision and object inspection in the preview.
- `tools/anchor-terminals.mjs` provides the preview terminal and its in-memory demonstration state.
- The self-contained preview is available at `/anchor/preview.html` during local development.

The preview is separate from the main game. Home interiors, terminal state, the district grid and its solar clock are not yet integrated into the main gameplay or save system. The generator exports each block to `public/anchor/districts/` and the central block to `public/anchor/anchor-district.json`. The preview embeds the grid for offline navigation. Terrain-aware ecology and broader world generation remain planned.

## Suggested implementation order

1. Review the nine-district preview and confirm the planet name, story beats and palette.
2. Define stable district, building and interior IDs and a versioned save representation.
3. Integrate one authored home and its entry and exit into the game.
4. Connect one terminal to existing inventory, research and production state. Validate all actions in the engine.
5. Integrate the workshop and a short optional starter interaction from the story bible.
6. Move the preview's building families and seeded district placement into the game with route validation.
7. Extend native vegetation transitions and review the space palette.
8. Profile on Android and expand the starter chapter after playtesting.

## Verification

Run `npm test`, `npm run lint` and `npm run build`. For preview changes, run `npm run generate:anchor` and inspect the resulting HTML. For game integration, test save/load, old saves, touch navigation, pause and 2x simulation, and Android back behavior. Keep generated assets and licenses in version control.

## Open decisions

Planet name and its relationship to Anchor and Helios, pilot identity, chapter length, dialogue, exact rewards, final palette and the scope of interior persistence remain undecided. Record owner decisions here when confirmed.
