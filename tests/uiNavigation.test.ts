/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFreshState } from '../src/scripts/state';
import { simulateReactorDamageAction } from '../src/scripts/engine';
import { renderHudBar, renderMapEdgeControls } from '../src/ui/hud';
import { renderNavMenuHtml } from '../src/ui/navMenu';
import { evaluateOrientation, tryLockLandscapeOrientation } from '../src/ui/orientation';
import { renderContextDrawerHtml } from '../src/ui/panels';
import { renderPopupHtml } from '../src/ui/popups';
import { renderStarMap } from '../src/ui/starMap';
import { UIStateController } from '../src/ui/uiState';

const NOW = 1_700_000_000_000;

test('Scenario C & D: UIStateController enforces strict mutual exclusivity across overlays', () => {
  const state = createFreshState('slot-1', NOW);
  const ui = new UIStateController();

  assert.equal(ui.getActive().kind, 'none');
  assert.equal(ui.getActiveContextSelection(), null);
  assert.equal(ui.getActivePopup(), null);

  // Open consolidated Menu
  ui.openNavMenu();
  assert.equal(ui.getActive().kind, 'navMenu');
  assert.equal(ui.isNavMenuOpen(), true);

  // Open Ship from Menu -> replaces navMenu, remembers 1-step back to Menu
  ui.openPopup({ type: 'ship', tab: 'power' });
  assert.equal(ui.getActive().kind, 'popup');
  assert.equal(ui.getActivePopup()?.type, 'ship');
  assert.equal(ui.isNavMenuOpen(), false);
  assert.equal(ui.getBackLabel(), 'Menu');

  // Switch directly to Cargo -> closes Ship, only Cargo open
  ui.openPopup({ type: 'cargo' });
  assert.equal(ui.getActivePopup()?.type, 'cargo');
  assert.equal(ui.getActiveContextSelection(), null);

  // Switch directly to Fleet -> closes Cargo, only Fleet open
  ui.openPopup({ type: 'fleet' });
  assert.equal(ui.getActivePopup()?.type, 'fleet');

  // Close -> returns cleanly to unobstructed map
  ui.closeToMap(state);
  assert.equal(ui.getActive().kind, 'none');

  // Contextual selection -> only contextual open
  ui.selectContext({ kind: 'node', nodeId: 0 });
  assert.equal(ui.getActive().kind, 'contextual');
  assert.equal(ui.getActivePopup(), null);

  // Opening a management panel closes contextual (never layered underneath)
  ui.openPopup({ type: 'node', nodeId: 0 }, { pushBack: true });
  assert.equal(ui.getActive().kind, 'popup');
  assert.equal(ui.getActiveContextSelection(), null);
  assert.equal(ui.getBackLabel(), 'Selection');

  // Going back restores contextual cleanly
  ui.goBack(state);
  assert.equal(ui.getActive().kind, 'contextual');

  // Escape dismisses contextual back to map
  const escaped = ui.handleEscape(state);
  assert.equal(escaped, true);
  assert.equal(ui.getActive().kind, 'none');
});

test('Critical alert lock prevents accidental dismissal while permitting power inspection return loop', () => {
  const state = createFreshState('slot-1', NOW);
  simulateReactorDamageAction(state, 90, NOW);
  const ui = new UIStateController();

  ui.applyEnginePopupOutcome({ type: 'criticalAlerts' }, state);
  assert.equal(ui.isCriticalLocked(state), true);

  // Cannot bypass critical alerts via Escape or closeToMap
  assert.equal(ui.handleEscape(state), false);
  ui.closeToMap(state);
  assert.equal(ui.getActivePopup()?.type, 'criticalAlerts');

  // Inspect Power preserves Alerts on back stack
  ui.openPopup({ type: 'ship', tab: 'power' }, { pushBack: true });
  assert.equal(ui.getActivePopup()?.type, 'ship');
  assert.equal(ui.getBackLabel(), 'Alerts');

  ui.goBack(state);
  assert.equal(ui.getActivePopup()?.type, 'criticalAlerts');

  // Engine clearing popup restores map once unacknowledged critical events are cleared
  for (const e of state.events) {
    if (e.severity === 'critical') e.acknowledged = true;
  }
  ui.applyEnginePopupOutcome(null, state);
  assert.equal(ui.getActive().kind, 'none');
});

test('Scenario B: Orientation classifier handles landscape, portrait, and fallback inputs safely', async () => {
  const mobileLandscape = evaluateOrientation(844, 390);
  assert.equal(mobileLandscape.orientation, 'landscape');
  assert.equal(mobileLandscape.isPortrait, false);

  const mobilePortrait = evaluateOrientation(390, 844);
  assert.equal(mobilePortrait.orientation, 'portrait');
  assert.equal(mobilePortrait.isPortrait, true);

  const squareEdge = evaluateOrientation(500, 500);
  assert.equal(squareEdge.orientation, 'landscape');

  const fallbackPortrait = evaluateOrientation(0, 0, 'portrait-primary', true);
  assert.equal(fallbackPortrait.orientation, 'portrait');

  const lockResult = await tryLockLandscapeOrientation();
  assert.equal(lockResult.status, 'unsupported');
});

test('Scenario A, E, F: Minimal HUD, consolidated NavMenu, pure SVG Map, and overlaid panels preserve all gameplay systems', () => {
  const state = createFreshState('slot-1', NOW);

  const hudHtml = renderHudBar(state, null, { kind: 'none' });
  assert.ok(hudHtml.includes('data-action="toggle-nav-menu"'));
  assert.ok(hudHtml.includes('data-bind="cr"'));
  assert.ok(hudHtml.includes('data-bind="hull-warp"'));
  assert.ok(hudHtml.includes('data-bind="power-readout"'));
  assert.ok(hudHtml.includes('data-bind="sim-clock"'));
  // Fragmented legacy dock/HUD shortcuts must not sit permanently in top HUD
  assert.equal(hudHtml.includes('data-popup="crew"'), false);
  assert.equal(hudHtml.includes('data-popup="fleet"'), false);
  assert.equal(hudHtml.includes('data-popup="codex"'), false);

  const mapEdgeHtml = renderMapEdgeControls(state, null, false, 1, NOW);
  assert.ok(mapEdgeHtml.includes('data-action="radar-scan"'));
  assert.ok(mapEdgeHtml.includes('data-action="zoom-in"'));
  assert.ok(mapEdgeHtml.includes('data-action="zoom-out"'));

  const mapHtml = renderStarMap(state, null, NOW, 0, 1, false, null);
  assert.ok(mapHtml.includes('class="map-svg"'));
  assert.equal(mapHtml.includes('map-overlay-hud'), false);

  const navMenuHtml = renderNavMenuHtml(state, null);
  for (const requiredPopup of ['ship', 'cargo', 'crew', 'jump', 'cards', 'fleet', 'calendar', 'factions', 'events', 'codex', 'prototypeNote']) {
    assert.ok(navMenuHtml.includes(`data-popup="${requiredPopup}"`), `Menu missing route to ${requiredPopup}`);
  }

  const contextHtml = renderContextDrawerHtml(state, { kind: 'node', nodeId: 0 }, NOW);
  assert.ok(contextHtml.includes('data-action="close-overlay"'));
  assert.ok(contextHtml.includes('data-action="enter-system"'));

  const shipRendered = renderPopupHtml(state, { type: 'ship', tab: 'power' }, 'discoveries', [], 1, NOW, undefined, 'Menu');
  assert.ok(shipRendered && shipRendered.html.includes('data-action="overlay-back"'));
  assert.ok(shipRendered && shipRendered.html.includes('data-action="close-overlay"'));
  assert.ok(shipRendered && shipRendered.html.includes('data-action="set-power-profile"'));

  const cargoRendered = renderPopupHtml(state, { type: 'cargo' }, 'discoveries', [], 1, NOW, undefined, 'Menu');
  assert.ok(cargoRendered && cargoRendered.html.includes('Cargo Hold &amp; Zero-Time Transfers'));
});
