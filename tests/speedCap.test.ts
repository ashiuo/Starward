import test from 'node:test';
import assert from 'node:assert/strict';
import { createFreshState, hydrateState, dehydrateState } from '../src/scripts/state';
import { setSimSpeedAction } from '../src/scripts/engine';
import type { SimSpeed } from '../src/scripts/types';

test('Simulation speed is capped and legacy fast saves migrate to 2x', () => {
  const now = Date.now();
  const state = createFreshState('slot-1', now);
  setSimSpeedAction(state, 2);
  assert.equal(state.calendar.speed, 2);
  setSimSpeedAction(state, 8 as SimSpeed);
  assert.equal(state.calendar.speed, 2);
  for (const legacySpeed of [4, 8]) {
    const payload = dehydrateState(state, now);
    payload.calendar!.speed = legacySpeed as SimSpeed;
    assert.equal(hydrateState(payload).calendar.speed, 2);
  }
});
