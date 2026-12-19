# District generation

## Goal

Build a curated top-down settlement generator for Anchor. The starter chapter uses hand-placed story landmarks inside a reproducible neighborhood. Individual houses have enterable interiors. Start with a small authored district and expand only after the visual language works.

## Starter district scale

The working scale is **2 metres per tile**. The current 72 × 50 tile district covers **144 × 100 metres** or 1.44 hectares. This is one playable neighborhood around the port, with room to expand into adjacent districts later. A four-tile main street is 8 metres wide. Review these proportions in play before expanding the map.

The preview now contains a connected **3 × 3 grid** of nine districts, spanning 432 × 300 metres. Streets meet at matching points on neighboring edges. Start in Lower Port and use the directional arrows or district map to move between blocks. Keyboard arrow keys also navigate while the district view is active.

Canopy Gardens and Glass Garden Quarter emphasize greenery. Lantern Quarter focuses on food and shops. Foundry District, North Freight and Cargo Terminal emphasize industry. Old Habitats and South Port mix housing and local services. Each block has authored landmarks and a reproducible seed.

## Land use

- Residential homes belong in Lower Port and the quieter parts of Market Quarter. Connect entrances to pedestrian paths.
- Shops and restaurants cluster around Market Quarter and face nearby streets. Reserve visible commercial lots and keep access clear.
- Small workshops can sit in mixed neighborhoods. Larger industrial buildings belong in Port Works near transport routes.
- Authored story sites retain their positions, including Elenar's workshop and the launch pad.
- Street lamps follow road edges and avoid building footprints, plants and access paths.

The preview uses a local 24-hour solar clock compressed into four real minutes. Dawn runs from 05:00 to 08:00 and dusk from 17:00 to 20:00. Lamps and window lights become visible as the scene darkens. The preview clock has pause and time controls for inspection.

## Street blocks and facades

The Market Street block combines Portside Supply, Lantern Kitchen, the market and nearby homes. The Foundry Road and Dock Avenue area contains repair and storage sites. Road markings, curbs and crossings make the street network visible.

Buildings carry a storey count and optional sign. The preview places windows on every storey and lights individual windows at night. Some windows remain dark for variation. Facade details and road markings are preview overlays. The Tiled export retains building metadata for a future renderer.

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

Lower Port includes smaller residential infill lots. Mature trees occupy two- or three-tile footprints, with smaller plants between them. Plant footprints avoid buildings, roads and access paths.

## Try a seed

Run `node tools/generate-anchor.mjs 12345` to replace the local preview and map with a district using that unsigned 32-bit seed. Run `npm run generate:anchor` to restore the default seed. Commit generated outputs only when intentionally changing the shared preview.
