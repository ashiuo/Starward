import test from 'node:test';
import assert from 'node:assert/strict';
import { anchorStory, moveAnchorCargo } from '../src/scripts/anchor';
import { createFreshState, dehydrateState, hydrateState, maxCargoCapacity, usedCargoWeight } from '../src/scripts/state';

test('Anchor locker respects reservations and survives a save round trip', () => {
  const state = createFreshState('slot-1', 1000);
  state.cargo.rations = 2;
  state.shipReservedCargo.rations = 1;
  moveAnchorCargo(state, 'rations', 'store');
  assert.equal(state.cargo.rations, 1);
  assert.equal(state.anchorProgress.locker.rations, 1);
  moveAnchorCargo(state, 'rations', 'store');
  assert.equal(state.cargo.rations, 1);
  const loaded = hydrateState(dehydrateState(state, 1000), 'slot-1', 1000);
  assert.equal(loaded.anchorProgress.locker.rations, 1);
  moveAnchorCargo(loaded, 'rations', 'retrieve');
  assert.equal(loaded.cargo.rations, 2);
  assert.equal(loaded.anchorProgress.locker.rations, 0);
});

test('Anchor chapter progress persists and old saves initialize cleanly', () => {
  const state = createFreshState('slot-1', 1000);
  const story = anchorStory(state);
  story.advance();
  story.choose(0);
  state.anchorProgress.story = story.snapshot();
  const save = dehydrateState(state, 1000);
  const loaded = hydrateState(save, 'slot-1', 1000);
  assert.equal(anchorStory(loaded).node()?.id, 'term_exit');
  const legacy = { ...save };
  delete legacy.anchorProgress;
  assert.equal(hydrateState(legacy, 'slot-1', 1000).anchorProgress.story.sceneId, 'home_morning');
});

test('Anchor retrieval cannot overfill the flagship', () => {
  const state = createFreshState('slot-1', 1000);
  state.anchorProgress.locker.rations = 1;
  state.cargo.rations = (state.cargo.rations || 0) + Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state));
  moveAnchorCargo(state, 'rations', 'retrieve');
  assert.equal(state.anchorProgress.locker.rations, 1);
});
