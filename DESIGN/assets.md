# Assets

## What was used

- Kenney Roguelike Modern City is used by the district preview. Its atlas and license are in `public/anchor/`.
- Original concept SVGs for interiors and ships are generated into `public/anchor/art/` by `tools/anchor-art.mjs`.
- The district uses a 16-pixel tile grid and exports a Tiled JSON map.

The downloaded Kenney city pack supplied the tile atlas. The district generator, lighting, traffic and interactive preview were written as JavaScript tools in this repository. Interior, ship, tree and lamp concept art is generated as original SVG artwork. Tiled itself was not used to author the maps. The JSON export can be opened in Tiled for manual editing.

Keep the Kenney license alongside the atlas. The original concept art is prototype artwork and may be refined before shipping.

## Additional candidates

- [Kenney Space Shooter Redux](https://gdevelop.io/en-gb/asset-store/free/space-shooter-redux-space-shooter) offers 2D ship elements under CC0.
- [Kenney Space Station Kit](https://kenney-assets.itch.io/space-station-kit) offers CC0 3D station pieces in OBJ, FBX and glTF formats. Rendering or exporting 2D views would require extra work.

These additional packs have not been imported. Verify the license in each downloaded archive before adding it.

## Import workflow

1. Keep the source license and record the creator, URL and version.
2. Inspect tile dimensions, transparency and perspective.
3. Match scale and palette to the existing district.
4. Store source art separately from generated output where practical.
5. Test readability on a phone and confirm asset paths work in the packaged build.

For new native plants, prioritize distinct silhouettes and a small set of coherent growth patterns.
