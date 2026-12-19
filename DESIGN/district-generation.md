# District generation

## Goal

Build a curated top-down settlement generator for Anchor. The starter chapter uses hand-placed story landmarks inside a reproducible neighborhood. Individual houses have enterable interiors. Start with a small authored district and expand only after the visual language works.

## Proposed generation pipeline

1. Define terrain, coast or elevation where relevant, soil suitability and native vegetation density.
2. Lay out the port, main streets, alleys and pedestrian connections. Reserve access to each landmark.
3. Place authored story sites first, including the player home, Elenar's workshop and launch pad.
4. Fill remaining lots from compatible building families. Select by neighborhood, footprint, frontage and access.
5. Assign an interior template and a stable seed to each enterable building.
6. Place contextual clutter in clusters, including crates near workshops and belongings in homes.
7. Grow native vegetation where the terrain allows it. Blend gardens, settlement edges and forest.
8. Validate routes, entrances, bounds and overlaps. Save the seed and stable location IDs.

## Building families

| Family | Exterior | Interior | Clutter |
| --- | --- | --- | --- |
| Lower Port home | Patched walls, small footprint | Bed, table, personal storage | Salvaged parts, dishes |
| Port apartment | Compact repeated structure | Sleeping area, work surface | Worker gear, terminal |
| Market flat | Shop frontage or nearby stalls | Family room, storage | Food containers, belongings |
| Workshop | Wide access, task lights | Benches, tools, repair area | Components, tool carts |
| Spaceport | Open pad and clear lanes | Terminal or hangar | Cargo and service equipment |

## Variation rules

Use weighted choices within each family. Vary materials, furniture arrangements, plant species and clutter density within the palette. Favor coherent layouts over independent random tile placement. Reserve doors, walkable paths and interaction space. Keep important story locations fixed and recognizable.

## Proposed validation

- Same seed and configuration produce the same district.
- Every entrance connects to a walkable street.
- Every enterable building has a valid interior and exit.
- Furniture does not block the spawn point or required interactions.
- Story landmarks survive generation and remain reachable.
- Test multiple seeds at phone scale and inspect density and contrast.

The current prototype preserves authored landmarks and generates seeded lots from three neighborhood families. It connects southern entrances to streets with paths and places clustered native plant markers in open space. Generated homes can be entered in the preview. The plant sprites render in the preview, while the Tiled export records their positions and species as objects.

This remains a small district prototype. Terrain-aware ecology, varied lot geometry, general world generation and main-game integration remain future work.

## Try a seed

Run `node tools/generate-anchor.mjs 12345` to replace the local preview and map with a district using that unsigned 32-bit seed. Run `npm run generate:anchor` to restore the default seed. Commit generated outputs only when intentionally changing the shared preview.
