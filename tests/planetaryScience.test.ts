import test from 'node:test';
import assert from 'node:assert/strict';
import { getPlanetaryProfile } from '../src/scripts/planetaryScience';
import { createFreshState, dehydrateState, hydrateState } from '../src/scripts/state';
import { exploreCelestialBody } from '../src/scripts/engine';
import { renderPlanetaryScience } from '../src/ui/planetaryScience';

test('Planetary profiles are stable across saves and findings respect survey stages', () => {
  const state = createFreshState('slot-1', 1000000);
  const node = state.sector.nodes[0];
  const planet = node.system.pois.find(p => p.kind === 'planet')!;
  const profile = getPlanetaryProfile(state.sector.seed, node, planet)!;
  assert.ok(profile.surfaceGravityG > 0 && profile.temperatureK > 0);
  assert.equal(renderPlanetaryScience(node, planet, state.sector.seed), '');
  planet.explored = true;
  const surface = renderPlanetaryScience(node, planet, state.sector.seed);
  assert.match(surface, /Survey measurements/);
  assert.equal(surface.includes(profile.feature.name), false);
  planet.probeSurveyed = true;
  assert.ok(renderPlanetaryScience(node, planet, state.sector.seed).includes(profile.feature.measurement));
  const loaded = hydrateState(dehydrateState(state, 1000000));
  const loadedNode = loaded.sector.nodes[0];
  const loadedPlanet = loadedNode.system.pois.find(p => p.id === planet.id)!;
  assert.deepEqual(getPlanetaryProfile(loaded.sector.seed, loadedNode, loadedPlanet), profile);
});

test('First surface survey creates a classified report only once', () => {
  const state = createFreshState('slot-1', 1000000);
  const node = state.sector.nodes[0];
  const planet = node.system.pois.find(p => p.kind === 'planet')!;
  state.localPosition = { nodeId: node.id, x: planet.x, y: planet.y, headingDeg: 0 };
  const profile = getPlanetaryProfile(state.sector.seed, node, planet)!;
  exploreCelestialBody(state, node.id, planet.id, 1000000);
  const report = state.researchReports.find(r => r.poiId === planet.id && r.discoveryKind === 'surface_survey');
  assert.ok(report?.title.includes(profile.classification));
  const count = state.researchReports.length;
  exploreCelestialBody(state, node.id, planet.id, 1000001);
  assert.equal(state.researchReports.length, count);
});
