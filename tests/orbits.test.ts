import test from 'node:test';
import assert from 'node:assert/strict';
import { createFreshState } from '../src/scripts/state';
import { STARWARD_CYCLE_MS } from '../src/scripts/calendar';
import { getOrbitalPoi, getSystemPositions, getVisualOrbitalTime } from '../src/scripts/orbits';

test('Orbital positions advance from the saved epoch without mutating it', () => {
  const state = createFreshState('slot-1', 1000000);
  const node = state.sector.nodes[0];
  const epoch = state.calendar.simTimeMs;
  const planet = node.system.pois.find(p => p.kind === 'planet')!;
  const moon = node.system.pois.find(p => p.parentPlanetId === planet.id)!;
  const initial = getOrbitalPoi(node, planet.id, epoch)!;
  assert.equal(initial.x, planet.x);
  const later = getOrbitalPoi(node, planet.id, epoch + STARWARD_CYCLE_MS)!;
  assert.ok(Math.hypot(later.x - initial.x, later.y - initial.y) > 1);
  assert.equal(node.system.pois.find(p => p.id === planet.id)!.x, planet.x);
  const positions = getSystemPositions(node, epoch + STARWARD_CYCLE_MS);
  const laterMoon = positions.find(p => p.id === moon.id)!;
  assert.ok(Math.abs(Math.hypot(laterMoon.x - later.x, laterMoon.y - later.y) -
    Math.hypot(moon.x - planet.x, moon.y - planet.y)) < 1e-6);
  state.calendar.speed = 0;
  assert.equal(getVisualOrbitalTime(state, state.lastTick + 500), epoch);
});
