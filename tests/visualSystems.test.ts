import test from 'node:test';
import assert from 'node:assert/strict';
import { createFreshState } from '../src/scripts/state';
import {
  BIOME_THEMES,
  DISTRICT_THEMES,
  classifyPlanetBiome,
  hexToRgb,
  mixHex,
  renderBlackHoleSvg,
  renderPlanetSvg,
  renderShipSilhouetteSvg,
  renderStarSvg,
  renderStationSvg,
  rgbToHex,
  rgba,
  shadeColor,
} from '../src/ui/artTheme';
import { renderStarMap } from '../src/ui/starMap';

const HEX_RE = /^#[0-9a-f]{6}$/i;

test('all 9 Anchor district themes and 5 planet biome themes are complete and valid', () => {
  const expectedDistricts = [
    'canopy',
    'north',
    'northfreight',
    'lantern',
    'center',
    'foundry',
    'oldhab',
    'south',
    'cargo',
  ];
  assert.deepEqual(Object.keys(DISTRICT_THEMES).sort(), [...expectedDistricts].sort());
  for (const id of expectedDistricts) {
    const theme = DISTRICT_THEMES[id as keyof typeof DISTRICT_THEMES];
    assert.match(theme.wall, HEX_RE);
    assert.match(theme.wallShade, HEX_RE);
    assert.match(theme.roof, HEX_RE);
    assert.match(theme.accent, HEX_RE);
    assert.ok(theme.banner.length > 0);
  }

  const expectedBiomes = ['verdant', 'ocean', 'ice', 'rock', 'gas'];
  assert.deepEqual(Object.keys(BIOME_THEMES).sort(), [...expectedBiomes].sort());
  for (const id of expectedBiomes) {
    const biome = BIOME_THEMES[id as keyof typeof BIOME_THEMES];
    assert.equal(biome.elevation.length, 7);
    for (const color of biome.elevation) assert.match(color, HEX_RE);
    assert.match(biome.crystalMain, HEX_RE);
    assert.match(biome.crystalEdge, HEX_RE);
  }
});

test('classifyPlanetBiome maps subtitles to coherent biomes', () => {
  assert.equal(classifyPlanetBiome('Gas Giant'), 'gas');
  assert.equal(classifyPlanetBiome('Cryo World'), 'ice');
  assert.equal(classifyPlanetBiome('Frozen Moon'), 'ice');
  assert.equal(classifyPlanetBiome('Ocean Planet'), 'ocean');
  assert.equal(classifyPlanetBiome('Pelagic Archipelago'), 'ocean');
  assert.equal(classifyPlanetBiome('Verdant Frontier'), 'verdant');
  assert.equal(classifyPlanetBiome('Temperate World'), 'verdant');
  assert.equal(classifyPlanetBiome('Barren Rock'), 'rock');
});

test('color helpers handle mixing, shading, and rgba conversion cleanly', () => {
  assert.deepEqual(hexToRgb('#64f4df'), [100, 244, 223]);
  assert.equal(rgbToHex(100, 244, 223), '#64f4df');
  assert.equal(rgbToHex(-12, 300, 12.4), '#00ff0c');
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(shadeColor('#404040', 0.5), '#a0a0a0');
  assert.equal(rgba('#64f4df', 0.25), 'rgba(100, 244, 223, 0.250)');
});

test('reusable SVG builders emit well-formed markup without NaN or undefined', () => {
  for (const kind of ['crew', 'probe', 'fleet', 'league', 'guild'] as const) {
    const svg = renderShipSilhouetteSvg(kind, '#64f4df', true);
    assert.match(svg, /<polygon|<rect/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }

  const state = createFreshState('slot-1', 1000);
  const node = state.sector.nodes[0];
  const stationPoi = node.system!.pois.find((p) => p.station)!;
  for (const level of [1, 2, 3, 4]) {
    const variant = structuredClone(stationPoi);
    variant.station!.level = level;
    variant.station!.claimed = level === 4;
    const svg = renderStationSvg(variant);
    assert.match(svg, /class="node-core"/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }

  const planetPoi = node.system!.pois.find((p) => p.kind === 'planet')!;
  const ringed = { ...structuredClone(planetPoi), hasRings: true, subtitle: 'Gas Giant' };
  const planetSvg = renderPlanetSvg(ringed, 0);
  assert.match(planetSvg, /clipPath/);
  assert.match(planetSvg, /rotate\(-18/);
  assert.doesNotMatch(planetSvg, /NaN|undefined/);

  const starSvg = renderStarSvg('star-test', 500, 300, '#ffd480', 22);
  assert.match(starSvg, /radialGradient/);
  assert.doesNotMatch(starSvg, /NaN|undefined/);

  const bhSvg = renderBlackHoleSvg(500, 300, 'Singularity');
  assert.match(bhSvg, /Singularity/);
  assert.doesNotMatch(bhSvg, /NaN|undefined/);
});

test('renderStarMap includes compass rose, no concentric orbit rings, upgraded ship/station markers, and clean output', () => {
  const state = createFreshState('slot-1', 2000);
  const node = state.sector.nodes[0];
  const sysSvg = renderStarMap(state, node.id);
  assert.match(sysSvg, /flagship-sprite/);
  assert.match(sysSvg, /faction-traffic/);
  assert.match(sysSvg, /chart-compass-rose/);
  assert.doesNotMatch(sysSvg, /<ellipse[^>]*cx="450"[^>]*cy="260"[^>]*stroke-dasharray/);
  assert.doesNotMatch(sysSvg, /NaN|undefined/);

  const sectorSvg = renderStarMap(state, null);
  assert.match(sectorSvg, /data-node="/);
  assert.doesNotMatch(sectorSvg, /NaN|undefined/);
});
