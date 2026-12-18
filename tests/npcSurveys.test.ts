import test from 'node:test';
import assert from 'node:assert/strict';
import { realMsToStarwardMs } from '../src/scripts/calendar';
import { advanceNpcSurveys, getKnownNpcSurvey } from '../src/scripts/npcSurveys';
import { createFreshState, dehydrateState, hydrateState } from '../src/scripts/state';
import { renderPopupHtml } from '../src/ui/popups';

test('Independent faction surveys persist without revealing bodies or awarding player resources', () => {
  const state = createFreshState('slot-1', 1000000);
  const node = state.sector.nodes[0];
  const planet = node.system.pois.find(p => p.kind === 'planet')!;
  const epoch = state.calendar.simTimeMs;
  const end = epoch + realMsToStarwardMs(400000, 1);
  const before = { data: state.data, credits: state.credits, explored: planet.explored };
  advanceNpcSurveys(state, epoch, end);
  assert.ok(state.npcSurveys.length > 0);
  assert.deepEqual({ data: state.data, credits: state.credits, explored: planet.explored }, before);
  assert.equal(getKnownNpcSurvey(state, node.id, planet), undefined);
  const count = state.npcSurveys.length;
  advanceNpcSurveys(state, end, end + realMsToStarwardMs(60000, 1));
  assert.equal(state.npcSurveys.length, count);
  const loaded = hydrateState(dehydrateState(state, 1000000));
  assert.deepEqual(loaded.npcSurveys, state.npcSurveys);
  const loadedPlanet = loaded.sector.nodes[0].system.pois.find(p => p.id === planet.id)!;
  loadedPlanet.explored = true;
  assert.ok(getKnownNpcSurvey(loaded, node.id, loadedPlanet));
  const popup = renderPopupHtml(loaded, { type: 'systemPoi', nodeId: node.id, poiId: planet.id }, 'discoveries', [], 1, 1000000);
  assert.match(popup!.html, /Faction survey record/);
});
