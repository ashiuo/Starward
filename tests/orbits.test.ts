import test from 'node:test';
import assert from 'node:assert/strict';
import { createFreshState } from '../src/scripts/state';
import { STARWARD_CYCLE_MS } from '../src/scripts/calendar';
import { getOrbitalPoi, getSystemPositions, getVisualOrbitalTime } from '../src/scripts/orbits';

test('Charted system positions remain fixed and non-overlapping without orbits', () => {
  const state = createFreshState('slot-1', 1000000);
  const node = state.sector.nodes[0];
  const epoch = state.calendar.simTimeMs;
  const planet = node.system.pois.find(p => p.kind === 'planet')!;
  const moon = node.system.pois.find(p => p.parentPlanetId === planet.id)!;
  const initial = getOrbitalPoi(node, planet.id, epoch)!;
  assert.equal(initial.x, planet.x);
  assert.equal(initial.y, planet.y);
  const later = getOrbitalPoi(node, planet.id, epoch + STARWARD_CYCLE_MS)!;
  assert.equal(later.x, initial.x);
  assert.equal(later.y, initial.y);

  const positions = getSystemPositions(node, epoch + STARWARD_CYCLE_MS);
  const laterMoon = positions.find(p => p.id === moon.id)!;
  assert.equal(laterMoon.x, moon.x);
  assert.equal(laterMoon.y, moon.y);
  const moonDist = Math.hypot(laterMoon.x - later.x, laterMoon.y - later.y);
  assert.ok(moonDist >= 30 && moonDist <= 50, `Expected moon offset near parent, got ${moonDist}`);

  for (const sectorNode of state.sector.nodes) {
    const pois = getSystemPositions(sectorNode, epoch);
    for (let i = 0; i < pois.length; i += 1) {
      const a = pois[i];
      for (let j = i + 1; j < pois.length; j += 1) {
        const b = pois[j];
        if (a.parentPlanetId === b.id || b.parentPlanetId === a.id) continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(dist >= 34, `Overlapping POIs in ${sectorNode.name}: ${a.name} & ${b.name} (${dist.toFixed(1)}px)`);
      }
    }
  }

  state.calendar.speed = 0;
  assert.equal(getVisualOrbitalTime(state, state.lastTick + 500), epoch);
});
