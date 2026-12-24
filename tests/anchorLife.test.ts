import test from 'node:test';
import assert from 'node:assert/strict';
import { anchorEnvironment, anchorLifeAction, anchorNpcPositions } from '../src/scripts/anchorLife';
import { STARWARD_HOUR_MS, STARWARD_CYCLE_MS } from '../src/scripts/calendar';
import { createFreshState, dehydrateState, hydrateState } from '../src/scripts/state';

test('workshop quest grants its reward once and unlocks equipment', () => {
  const state = createFreshState('slot-1', 1000);
  const credits = state.credits;
  anchorLifeAction(state, 'report', 'elenar');
  assert.equal(state.anchorProgress.life!.quest, 'available');
  anchorLifeAction(state, 'accept', 'elenar');
  anchorLifeAction(state, 'inspect');
  anchorLifeAction(state, 'report', 'kael');
  assert.equal(state.anchorProgress.life!.quest, 'checked');
  anchorLifeAction(state, 'report', 'elenar');
  anchorLifeAction(state, 'report', 'elenar');
  assert.equal(state.credits, credits + 75);
  anchorLifeAction(state, 'equip');
  assert.equal(state.anchorProgress.life!.equipment, 'survey_kit');
  anchorLifeAction(state, 'teal');
  anchorLifeAction(state, 'discover:center');
  anchorLifeAction(state, 'discover:center');
  assert.equal(state.anchorProgress.life!.xp, 60);
  state.anchorProgress.visit = { district: 'center', room: 'home', x: 120, y: 90 };
  const restored = hydrateState(dehydrateState(state, 1000), 'slot-1', 1000);
  assert.deepEqual(restored.anchorProgress, state.anchorProgress);
});

test('weather and NPC schedules vary with the local calendar', () => {
  assert.ok(anchorEnvironment(10 * STARWARD_HOUR_MS).daylight > anchorEnvironment(0).daylight);
  assert.equal(anchorEnvironment(2 * STARWARD_CYCLE_MS + 8 * STARWARD_HOUR_MS).rain, true);
  assert.equal(anchorNpcPositions(6 * STARWARD_HOUR_MS).find(n => n.id === 'elenar')?.district, 'center');
  assert.equal(anchorNpcPositions(16 * STARWARD_HOUR_MS).find(n => n.id === 'elenar')?.district, 'foundry');
});

test('cash reward leaves the kit available for purchase', () => {
  const state = createFreshState('slot-1', 1000), credits = state.credits;
  anchorLifeAction(state, 'accept', 'elenar');
  anchorLifeAction(state, 'inspect');
  anchorLifeAction(state, 'report_cash', 'elenar');
  assert.equal(state.credits, credits + 125);
  assert.equal(state.anchorProgress.life!.kitUnlocked, false);
  anchorLifeAction(state, 'equip');
  assert.equal(state.anchorProgress.life!.equipment, 'standard');
  anchorLifeAction(state, 'buy_kit');
  anchorLifeAction(state, 'equip');
  assert.equal(state.credits, credits + 25);
  assert.equal(state.anchorProgress.life!.equipment, 'survey_kit');
});
