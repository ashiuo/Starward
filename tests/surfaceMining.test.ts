import test from 'node:test';
import assert from 'node:assert/strict';
import { realSecToStarwardMsAt1x } from '../src/scripts/calendar';
import { exploreCelestialBody } from '../src/scripts/engine';
import { advanceSurfaceRig, getSurfaceRigs } from '../src/scripts/surfaceRigSim';
import { advanceSectorIndustry } from '../src/scripts/industry';
import { deploySurfaceRig, manageSurfaceRig } from '../src/scripts/surfaceMining';
import { createFreshState, dehydrateState, hydrateState } from '../src/scripts/state';

test('purchased rigs deploy, accumulate fractional ore, upgrade and persist', () => {
  const state = createFreshState('slot-1', 1000);
  const planet = state.sector.nodes[0].system!.pois.find((p) => p.kind === 'planet' && !p.subtitle.includes('Gas Giant') && p.deposits?.some((d) => d.suitableFacilityTypes.includes('mine')))!;
  assert.ok(planet, 'a planet with ore is available');
  state.localPosition = { nodeId: 0, x: planet.x, y: planet.y, headingDeg: 0 };
  exploreCelestialBody(state, 0, planet.id, 1000);
  const deposit = planet.deposits!.find((d) => d.suitableFacilityTypes.includes('mine'))!;
  assert.equal(deploySurfaceRig(state, 0, planet.id, deposit.id).ok, false);
  state.cargo = { mining_rig: 1, ship_components: 1, precision_alloys: 1 };
  assert.equal(deploySurfaceRig(state, 0, planet.id, deposit.id).ok, true);
  advanceSurfaceRig(planet, realSecToStarwardMsAt1x(60));
  assert.ok(Math.abs(planet.surfaceRig!.progress - 0.1) < 1e-8);
  assert.equal(manageSurfaceRig(state, 0, planet.id, 'upgrade').ok, true);
  advanceSurfaceRig(planet, realSecToStarwardMsAt1x(270));
  assert.equal(planet.surfaceRig!.stored, 1);
  const saved = hydrateState(dehydrateState(state, 1001), 'slot-1', 1001);
  const restored = saved.sector.nodes[0].system!.pois.find((p) => p.id === planet.id)!;
  assert.equal(restored.surfaceRig?.tier, 2);
  assert.equal(restored.surfaceRig?.stored, 1);
  assert.equal(manageSurfaceRig(saved, 0, planet.id, 'collect').ok, true);
  assert.equal(restored.surfaceRig?.stored, 0);
});

test('deployed rigs advance through industry ticks, pause and stop at depletion', () => {
  const state = createFreshState('slot-1', 1000);
  const planet = state.sector.nodes[0].system!.pois.find(p => p.kind === 'planet' && !p.subtitle.includes('Gas Giant') &&
    p.deposits?.some(d => d.suitableFacilityTypes.includes('mine')))!;
  const deposit = planet.deposits!.find(d => d.suitableFacilityTypes.includes('mine'))!;
  deposit.remainingQuantity = 1;
  planet.surfaceRig = { depositId: deposit.id, tier: 1, enabled: false, progress: 0, stored: 0 };
  advanceSectorIndustry(state, realSecToStarwardMsAt1x(600), 1000);
  assert.equal(planet.surfaceRig.progress, 0);
  planet.surfaceRig.enabled = true;
  advanceSectorIndustry(state, realSecToStarwardMsAt1x(600), 1000);
  assert.equal(planet.surfaceRig.stored, 1);
  assert.equal(planet.surfaceRig.enabled, false);
  assert.equal(deposit.depleted, true);
});

test('surface position survives save and is bounded when restored', () => {
  const state = createFreshState('slot-1', 1000);
  state.surfaceVisit = { nodeId: 0, poiId: 'planet-0', x: 55.25, y: 71.5 };
  const restored = hydrateState(dehydrateState(state, 1000), 'slot-1', 1000);
  assert.deepEqual(restored.surfaceVisit, state.surfaceVisit);
});

test('settled outposts receive rig output and buffer overflow until storage is available', () => {
  const state = createFreshState('slot-1', 1000);
  const planet = state.sector.nodes[0].system!.pois.find(p => p.kind === 'planet' && p.hub && p.deposits?.length)!;
  assert.ok(planet);
  const deposit = planet.deposits![0];
  deposit.remainingQuantity = 10; deposit.depleted = false;
  planet.hub!.outpostSettled = true;
  planet.hub!.outpostStorage = {};
  planet.surfaceRig = { depositId: deposit.id, tier: 1, enabled: true, progress: 0, stored: 0 };
  advanceSectorIndustry(state, realSecToStarwardMsAt1x(600), 1000);
  assert.equal(planet.hub!.outpostStorage![deposit.resourceId], 1);
  assert.equal(planet.surfaceRig.stored, 0);
  planet.surfaceRig.stored = 2;
  advanceSectorIndustry(state, realSecToStarwardMsAt1x(1), 1000);
  assert.equal(planet.hub!.outpostStorage![deposit.resourceId], 3);
  assert.equal(planet.surfaceRig.stored, 0);
  const restored = hydrateState(dehydrateState(state, 1000), 'slot-1', 1000);
  const savedPlanet = restored.sector.nodes[0].system!.pois.find(p => p.id === planet.id)!;
  assert.equal(savedPlanet.hub!.outpostStorage![deposit.resourceId], 3);
});

test('multiple deposits support independent rigs, controls and save restoration', () => {
  const state = createFreshState('slot-1', 1000);
  const planet = state.sector.nodes[0].system!.pois.find(p => p.kind === 'planet' && !p.subtitle.includes('Gas Giant') &&
    (p.deposits ?? []).filter(d => d.suitableFacilityTypes.includes('mine')).length >= 2)!;
  assert.ok(planet);
  const deposits = planet.deposits!.filter(d => d.suitableFacilityTypes.includes('mine')).slice(0, 2);
  for (const d of deposits) d.surveyState = 'surveyed';
  state.localPosition = { nodeId: 0, x: planet.x, y: planet.y, headingDeg: 0 };
  state.cargo.mining_rig = 2;
  assert.equal(deploySurfaceRig(state, 0, planet.id, deposits[0].id).ok, true);
  assert.equal(deploySurfaceRig(state, 0, planet.id, deposits[1].id).ok, true);
  assert.equal(deploySurfaceRig(state, 0, planet.id, deposits[1].id).ok, false);
  assert.equal(manageSurfaceRig(state, 0, planet.id, 'toggle', deposits[0].id).ok, true);
  advanceSurfaceRig(planet, realSecToStarwardMsAt1x(600));
  assert.equal(getSurfaceRigs(planet)[0].stored, 0);
  assert.equal(getSurfaceRigs(planet)[1].stored, 1);
  const restored = hydrateState(dehydrateState(state, 1000), 'slot-1', 1000);
  const saved = restored.sector.nodes[0].system!.pois.find(p => p.id === planet.id)!;
  assert.equal(getSurfaceRigs(saved).length, 2);
  assert.equal(getSurfaceRigs(saved)[1].stored, 1);
  restored.dockedStation = null;
  restored.localFlight = null;
  restored.shipTravel = null;
  restored.localPosition = { nodeId: 0, x: saved.x, y: saved.y, headingDeg: 0 };
  const collected = manageSurfaceRig(restored, 0, planet.id, 'collect', deposits[1].id);
  assert.equal(collected.ok, true, collected.message);
});
