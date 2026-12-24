import test from 'node:test';
import assert from 'node:assert/strict';
import { surfaceCamera, surfaceStick, SURFACE_WORLD } from '../src/scripts/surfaceWorld';
import { createFreshState, dehydrateState, hydrateState } from '../src/scripts/state';

test('camera follows the explorer and stays inside the world', () => {
  assert.deepEqual(surfaceCamera({ x: 28, y: 111 }), { x: 0, y: 43.5 });
  assert.deepEqual(surfaceCamera({ x: 360, y: 202.5 }), { x: 240, y: 135 });
  assert.deepEqual(surfaceCamera({ x: 717, y: 402 }), { x: 480, y: 270 });
  assert.deepEqual(surfaceStick(0.05, 0.05), { x: 0, y: 0 });
  const diagonal = surfaceStick(1, 1);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-9);
  assert.deepEqual(surfaceStick(0.4, 0), { x: 0.4, y: 0 });
});

test('surface saves retain positions beyond the original landing view', () => {
  const state = createFreshState('slot-1', 1000);
  state.surfaceVisit = { nodeId: 0, poiId: 'planet-0', x: 584.5, y: 260.25 };
  assert.deepEqual(hydrateState(dehydrateState(state, 1000), 'slot-1', 1000).surfaceVisit, state.surfaceVisit);
  state.surfaceVisit.x = SURFACE_WORLD.width + 100;
  assert.equal(hydrateState(dehydrateState(state, 1000), 'slot-1', 1000).surfaceVisit?.x, SURFACE_WORLD.width - 3);
});
