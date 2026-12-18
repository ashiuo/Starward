/// <reference types="node" />
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  activateWarpPulse,
  advanceSimulation,
  applyOfflineProgress,
  dockAtStation,
  exploreCelestialBody,
  flyToSystemPoi,
  quickCollectSmallPoi,
  refineMineralAtStation,
  sellHubGood,
  undockFromStation,
  warpToSystem,
} from '../src/scripts/engine';
import {
  createFreshState,
  getFlagshipSectorPosition,
  passiveCreditsPerSec,
  usedCargoWeight,
} from '../src/scripts/state';
import { loadSlot, saveSlot } from '../src/scripts/storage';
import { renderHudBar, renderMapEdgeControls } from '../src/ui/hud';
import { MapViewportController, type MapLongPressEvent } from '../src/ui/mapViewport';
import { renderNavMenuHtml } from '../src/ui/navMenu';
import { renderContextDrawerHtml, renderPowerSectionHtml } from '../src/ui/panels';
import { renderPopupHtml } from '../src/ui/popups';
import { StarwardShell } from '../src/ui/shell';
import { renderStarMap } from '../src/ui/starMap';
import { UIStateController } from '../src/ui/uiState';

const NOW = 1_700_000_000_000;

test('Core Interface Audit: full-viewport map CSS, compact HUD, consolidated menu, and zero dead/dev UI controls', () => {
  const css = fs.readFileSync(path.resolve('src/ui/styles.css'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(css.includes('width: 100dvw;') && css.includes('height: 100dvh;'));
  assert.ok(css.includes('.map-stage {\n  position: absolute;\n  inset: 0;'));

  const state = createFreshState('slot-1', NOW);
  const hud = renderHudBar(state, null, { kind: 'none' });
  assert.equal(hud.includes('data-bind="ips"'), false, 'HUD must not show passive credit rate');
  assert.ok(hud.includes('data-bind="cargo-hold"'), 'HUD includes essential cargo readout');

  const edge = renderMapEdgeControls(state, null, 1);
  assert.equal(edge.includes('data-action="warp-pulse"'), false, 'Fake Warp Pulse button removed');

  const navMenu = renderNavMenuHtml(state, null);
  const shipPopupMatches = navMenu.match(/data-popup="ship"/g) || [];
  assert.equal(shipPopupMatches.length, 0, 'Retired ship engineering has no menu shortcut');
  assert.equal(navMenu.includes('prototypeNote'), false, 'Prototype notes removed from menu');
  assert.ok(navMenu.includes('data-action="open-popup" data-popup="codex" data-codex-tab="settings"'));

  const powerHtml = renderPowerSectionHtml(state);
  assert.equal(powerHtml.includes('sim-reactor-hit'), false, 'Dev reactor test button removed');
  assert.ok(powerHtml.includes('<details class="disclosure-panel"'), 'Power telemetry uses progressive disclosure');

  const cargoPopup = renderPopupHtml(state, { type: 'cargo' }, 'discoveries', [], 1, NOW);
  assert.ok(cargoPopup);
  assert.equal(cargoPopup.html.includes('Concept Preview'), false, 'Unfinished automation concept box removed');

  const eventsPopup = renderPopupHtml(state, { type: 'events' }, 'discoveries', [], 1, NOW);
  assert.ok(eventsPopup);
  assert.equal(eventsPopup.html.includes('trigger-sample-events'), false, 'Dev sample events button removed');

  const settingsPopup = renderPopupHtml(state, { type: 'codex' }, 'settings', [], 1, NOW);
  assert.ok(settingsPopup && settingsPopup.html.includes('data-action="ask-reset-game"'), 'Settings exposes Reset Game');

  const ui = new UIStateController();
  ui.selectContext({ kind: 'empty', worldX: 300, worldY: 220 }, state);
  assert.equal(ui.getActive().kind, 'contextual');
  const emptyDrawer = renderContextDrawerHtml(state, ui.getActiveContextSelection(), NOW);
  assert.ok(emptyDrawer.includes('Sector Coordinates'));
  assert.ok(emptyDrawer.includes('300, 220'));
});

test('Continuous Ship Movement: gradual transit, orientation, pause respect, mid-flight reroute, and save/load continuity', async () => {
  const state = createFreshState('slot-1', NOW);
  const home = state.sector.nodes[0];
  const nodeA = state.sector.nodes[1];
  const nodeB = state.sector.nodes[2];

  nodeA.revealed = true;
  nodeA.x = home.x + 120;
  nodeA.y = home.y + 40;

  nodeB.revealed = true;
  nodeB.x = home.x + 150;
  nodeB.y = home.y - 60;

  const departRes = warpToSystem(state, nodeA.id, NOW);
  assert.ok(departRes.toast?.includes('Launched flagship'));
  assert.ok(state.shipTravel, 'shipTravel created');
  assert.equal(state.currentNodeId, home.id, 'Flagship has not arrived yet');

  const startPos = getFlagshipSectorPosition(state);
  assert.equal(startPos.inTransit, true);
  assert.equal(Math.round(startPos.x), Math.round(home.x + 17));
  const expectedHeading = Number(
    ((Math.atan2(nodeA.y - 14 - (home.y - 14), nodeA.x + 17 - (home.x + 17)) * 180) / Math.PI).toFixed(1),
  );
  assert.equal(startPos.headingDeg, expectedHeading);

  // Advance halfway through flight -> position moves continuously along path
  const halfMs = Math.floor(state.shipTravel!.durationMs * 0.5);
  advanceSimulation(state, NOW + halfMs);
  assert.ok(state.shipTravel, 'Still in flight at 50%');
  const midPos = getFlagshipSectorPosition(state);
  assert.ok(midPos.x > startPos.x && midPos.x < nodeA.x + 17);
  assert.ok(midPos.y > startPos.y && midPos.y < nodeA.y - 14);

  const svg = renderStarMap(state, null, NOW + halfMs, 1, null);
  assert.ok(svg.includes(`data-flagship="sector"`));
  assert.ok(svg.includes(`translate(${midPos.x.toFixed(1)},${midPos.y.toFixed(1)}) rotate(${midPos.headingDeg.toFixed(1)})`));
  assert.ok(svg.includes('class="ship-flight-vector"'));

  // Paused sim stops travel progression
  state.calendar.speed = 0;
  advanceSimulation(state, NOW + halfMs + 2000);
  const pausedPos = getFlagshipSectorPosition(state);
  assert.equal(pausedPos.x, midPos.x);
  assert.equal(pausedPos.y, midPos.y);
  state.calendar.speed = 1;

  // Save and reload preserves exact mid-flight travel coordinates
  await saveSlot(state, NOW + halfMs + 2000);
  const reloaded = await loadSlot('slot-1', NOW + halfMs + 2500);
  assert.ok(reloaded.shipTravel);
  assert.equal(reloaded.shipTravel!.toNodeId, nodeA.id);
  const reloadedPos = getFlagshipSectorPosition(reloaded);
  assert.equal(reloadedPos.x, pausedPos.x);
  assert.equal(reloadedPos.y, pausedPos.y);

  // Rerouting mid-flight starts smoothly from current visual/sim position without teleportation
  const rerouteRes = warpToSystem(reloaded, nodeB.id, NOW + halfMs + 2600);
  assert.ok(rerouteRes.toast?.includes('Rerouted flagship'));
  assert.equal(reloaded.shipTravel!.toNodeId, nodeB.id);
  assert.equal(reloaded.shipTravel!.fromX, reloadedPos.x);
  assert.equal(reloaded.shipTravel!.fromY, reloadedPos.y);
  assert.notEqual(reloaded.shipTravel!.headingDeg, startPos.headingDeg);

  // Complete flight -> arrives cleanly at nodeB
  advanceSimulation(reloaded, NOW + halfMs + 2600 + reloaded.shipTravel!.durationMs + 200);
  assert.equal(reloaded.shipTravel, null);
  assert.equal(reloaded.currentNodeId, nodeB.id);
  const reloadedNodeB = reloaded.sector.nodes.find((n) => n.id === nodeB.id)!;
  assert.equal(reloadedNodeB.entered, true);
  const arrivedPos = getFlagshipSectorPosition(reloaded);
  assert.equal(arrivedPos.inTransit, false);
  assert.equal(arrivedPos.x, reloadedNodeB.x + 17);
  assert.equal(arrivedPos.y, reloadedNodeB.y - 14);
});

test('Map Long-Press Touch Interaction: triggers on hold, cancels on drag/pinch/wheel, cleans up timers/listeners', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });

  const vp = new MapViewportController();
  const listeners = new Map<string, Set<(ev: unknown) => void>>();
  let longPressEvents: MapLongPressEvent[] = [];

  const fakeSvg = {
    dataset: { baseW: '900', baseH: '520' },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 520 }),
    setAttribute() {},
  };
  const fakeStage = {
    style: { setProperty() {} },
    classList: { toggle() {} },
    contains: () => true,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 520 }),
    appendChild() {},
    querySelector: (sel: string) => (sel === '.map-svg' ? fakeSvg : null),
    addEventListener(type: string, fn: (ev: unknown) => void) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: (ev: unknown) => void) {
      listeners.get(type)?.delete(fn);
    },
  };

  vp.bindStage(fakeStage as unknown as HTMLElement);
  vp.setLongPressHandler((ev) => longPressEvents.push(ev));

  const emit = (type: string, ev: Record<string, unknown>) => {
    for (const fn of listeners.get(type) || []) {
      fn(ev);
    }
  };

  const nodeEl = {
    closest: (sel: string) => (sel === 'button' ? null : sel === '[data-action]' ? { dataset: { action: 'select-node', node: '0' } } : null),
  };

  // 1. Hold >= 460ms triggers long-press & suppresses subsequent synthetic click
  emit('pointerdown', { pointerId: 1, pointerType: 'touch', button: 0, clientX: 450, clientY: 260, target: nodeEl });
  t.mock.timers.tick(470);
  assert.equal(longPressEvents.length, 1);
  assert.equal(longPressEvents[0].worldX, 450);
  assert.equal(longPressEvents[0].worldY, 260);
  assert.equal(longPressEvents[0].target, nodeEl);
  assert.equal(vp.shouldSuppressClick(), true);
  emit('pointerup', { pointerId: 1 });

  // 2. Drag >= 8px cancels long-press before 460ms
  longPressEvents = [];
  emit('pointerdown', { pointerId: 2, pointerType: 'touch', button: 0, clientX: 200, clientY: 150, target: null });
  emit('pointermove', { pointerId: 2, clientX: 220, clientY: 150 });
  t.mock.timers.tick(500);
  assert.equal(longPressEvents.length, 0, 'Dragging must cancel long-press');
  emit('pointerup', { pointerId: 2 });

  // 3. Second finger pinch cancels long-press immediately
  longPressEvents = [];
  emit('pointerdown', { pointerId: 3, pointerType: 'touch', button: 0, clientX: 300, clientY: 200, target: null });
  t.mock.timers.tick(200);
  emit('pointerdown', { pointerId: 4, pointerType: 'touch', button: 0, clientX: 380, clientY: 200, target: null });
  t.mock.timers.tick(400);
  assert.equal(longPressEvents.length, 0, 'Pinch-to-zoom must cancel long-press');
  emit('pointerup', { pointerId: 3 });
  emit('pointerup', { pointerId: 4 });

  // 4. Wheel cancels pending long-press
  longPressEvents = [];
  emit('pointerdown', { pointerId: 5, pointerType: 'mouse', button: 0, clientX: 400, clientY: 200, target: null });
  emit('wheel', { target: fakeSvg, deltaY: -100, clientX: 400, clientY: 200, preventDefault() {} });
  t.mock.timers.tick(500);
  assert.equal(longPressEvents.length, 0, 'Wheel zoom must cancel long-press');
  emit('pointerup', { pointerId: 5 });

  // 5. Unbind removes listeners & clears pending hold timer
  emit('pointerdown', { pointerId: 6, pointerType: 'touch', button: 0, clientX: 100, clientY: 100, target: null });
  vp.unbindStage();
  t.mock.timers.tick(500);
  assert.equal(longPressEvents.length, 0, 'unbindStage must cancel pending timers');
  assert.equal(listeners.get('pointerdown')?.size, 0);
  assert.equal(listeners.get('pointermove')?.size, 0);
  assert.equal(listeners.get('pointerup')?.size, 0);
  assert.equal(listeners.get('wheel')?.size, 0);
  assert.equal(listeners.get('contextmenu')?.size, 0);
});

test('Empty cargo economy grants legitimate-only earnings', () => {
  const state = createFreshState('slot-1', NOW);
  assert.equal(Object.keys(state.cargo).length, 16);
  assert.ok(Object.values(state.cargo).every((quantity) => quantity === 1));
  state.cargo = {};
  assert.equal(state.credits, 0);
  assert.equal(state.lifetimeCredits, 0);
  assert.equal(state.data, 0);
  assert.equal(state.darkMatter, 0);
  assert.equal(usedCargoWeight(state), 0);
  assert.equal(Object.keys(state.cargo).length, 0);
  assert.equal(passiveCreditsPerSec(state), 0);

  const stationPoi = state.sector.nodes[0].system.pois.find((p) => p.kind === 'base' && p.station)!;
  assert.equal(Object.keys(stationPoi.station!.warehouse || {}).length, 0);

  // Passive ticks, offline progression, scan, warp pulse, docking, celestial exploration, and deposits grant 0 CR
  advanceSimulation(state, NOW + 30_000);
  assert.equal(state.credits, 0);

  // Charting and time do not reveal additional systems.
  assert.equal(state.credits, 0);

  activateWarpPulse(state, NOW + 61_000);
  assert.equal(state.credits, 0);

  dockAtStation(state, 0, stationPoi.id, NOW + 62_000);
  assert.equal(state.credits, 0);
  undockFromStation(state, NOW + 62_100);

  let cursor = NOW + 62_200;
  const depositPoi = state.sector.nodes[0].system.pois.find((p) => p.kind === 'deposit');
  if (depositPoi) {
    flyToSystemPoi(state, 0, depositPoi.id, cursor);
    cursor += 6_000;
    advanceSimulation(state, cursor);
    quickCollectSmallPoi(state, 0, depositPoi.id, cursor + 100);
    cursor += 200;
    assert.equal(state.credits, 0, 'Deposits grant minerals & data, never thin-air credits');
  }

  const planetPoi = state.sector.nodes[0].system.pois.find((p) => p.kind === 'planet' && !p.hub);
  if (planetPoi) {
    flyToSystemPoi(state, 0, planetPoi.id, cursor);
    cursor += 6_000;
    advanceSimulation(state, cursor);
    exploreCelestialBody(state, 0, planetPoi.id, cursor + 100);
    cursor += 200;
    assert.equal(state.credits, 0, 'Celestial surveys grant data & samples, never thin-air credits');
  }

  applyOfflineProgress(state, cursor, cursor + 3_600_000);
  cursor += 3_600_000;
  assert.equal(state.credits, 0);
  assert.equal(state.pendingOfflineSummary?.creditsEarned, 0);

  // Prototype instant refinery cash-out is retired in Phase C (grants 0 thin-air CR); legitimate market sales earn credits from 0 CR
  flyToSystemPoi(state, 0, stationPoi.id, cursor + 100);
  cursor += 6_100;
  advanceSimulation(state, cursor);
  dockAtStation(state, 0, stationPoi.id, cursor + 100);
  state.cargo.ferronium = 2;
  const refineRes = refineMineralAtStation(state, 0, stationPoi.id, 'ferronium', cursor + 200);
  assert.equal(refineRes.sound, 'warn');
  assert.equal(state.credits, 0, 'Retired instant refinery cash-out never mints credits');
  assert.equal(state.cargo.ferronium, 2, 'Retired refinery does not consume cargo');

  undockFromStation(state, cursor + 300);
  const hubPoi = state.sector.nodes[0].system.pois.find((p) => p.kind === 'planet' && p.hub)!;
  flyToSystemPoi(state, 0, hubPoi.id, cursor + 400);
  cursor += 6_400;
  advanceSimulation(state, cursor);
  exploreCelestialBody(state, 0, hubPoi.id, cursor + 50);
  state.cargo.rations = 2;
  sellHubGood(state, 0, hubPoi.id, 'rations', 1, cursor + 100);
  assert.ok(state.credits > 0, 'Hub market sale earns legitimate credits');
});

test('Safe Game Reset: requires confirmation, clears progression/balances to 0, preserves audio/VFX prefs, saves & loads cleanly', async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const origWin = g.window;
  const origDoc = g.document;
  const origLocalStorage = g.localStorage;

  const rootListeners = new Map<string, Set<(ev: unknown) => void>>();
  const makeEl = (): Record<string, unknown> => ({
    hidden: false,
    innerHTML: '',
    textContent: '',
    dataset: {} as Record<string, string>,
    style: { setProperty() {} },
    classList: { toggle() {}, contains: () => false },
    setAttribute() {},
    removeAttribute() {},
    getAttribute: () => null,
    contains: () => false,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  });

  const els: Record<string, Record<string, unknown>> = {
    '.app-shell': makeEl(),
    '#hud-bar': makeEl(),
    '#important-banner': makeEl(),
    '#map-stage': makeEl(),
    '#map-edge-layer': makeEl(),
    '#overlay-layer': makeEl(),
    '#warp-fx-banner': makeEl(),
    '#toast': makeEl(),
  };

  const fakeRoot = {
    innerHTML: '',
    addEventListener(type: string, fn: (ev: unknown) => void) {
      if (!rootListeners.has(type)) rootListeners.set(type, new Set());
      rootListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: (ev: unknown) => void) {
      rootListeners.get(type)?.delete(fn);
    },
    querySelector: (sel: string) => els[sel] ?? null,
  };

  g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  g.document = { documentElement: { dataset: {} } };
  g.window = {
    history: { pushState() {} },
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
  };

  try {
    const state = createFreshState('slot-3', NOW);
    state.credits = 4200;
    state.lifetimeCredits = 9900;
    state.data = 150;
    state.darkMatter = 12;
    state.cargo.ferronium = 8;
    state.unlockedSectorDepth = 3;
    state.discoveries.push({
      id: 'd-test',
      title: 'Old Finding',
      detail: 'Should clear',
      sectorName: state.sector.name,
      depth: 2,
      timestamp: NOW,
    });
    state.sfxEnabled = false;
    state.vfxEnabled = false;
    state.musicEnabled = false;
    state.musicTrack = 'dark';
    state.musicVolume = 0.25;

    await saveSlot(state, NOW);

    const shell = new StarwardShell(state);
    shell.mount(fakeRoot as unknown as HTMLElement);
    const click = [...(rootListeners.get('click') || [])][0];
    const mkClick = (action: string) => ({
      target: {
        classList: { contains: () => false },
        closest: (sel: string) => (sel === '[data-action]' ? { dataset: { action } } : null),
      },
      clientX: 100,
      clientY: 100,
    });

    // Step 1: Requesting Reset Game opens explicit confirm dialog without wiping yet
    click(mkClick('ask-reset-game'));
    assert.equal(shell.getUIState().kind, 'popup');
    const confirmPopup = shell.getUIState();
    assert.equal(confirmPopup.kind === 'popup' && confirmPopup.popup.type, 'confirm');
    assert.equal(shell.getState().credits, 4200, 'Credits untouched before explicit confirmation');

    // Step 2: Confirming Reset Game executes wipe + fresh re-init + saves cleanly
    click(mkClick('confirm-reset-game'));
    await new Promise((r) => setTimeout(r, 20));

    const resetState = shell.getState();
    assert.equal(resetState.credits, 0);
    assert.equal(resetState.lifetimeCredits, 0);
    assert.equal(resetState.data, 0);
    assert.equal(resetState.darkMatter, 0);
    assert.equal(usedCargoWeight(resetState), 24);
    assert.ok(Object.values(resetState.cargo).every((quantity) => quantity === 1));
    assert.equal(resetState.unlockedSectorDepth, 1);
    assert.equal(resetState.discoveries.some((d) => d.id === 'd-test'), false);
    assert.equal(resetState.discoveries.length, 1);
    assert.equal(shell.getUIState().kind, 'none');

    // Preferences remain preserved
    assert.equal(resetState.sfxEnabled, false);
    assert.equal(resetState.vfxEnabled, false);
    assert.equal(resetState.musicEnabled, false);
    assert.equal(resetState.musicTrack, 'dark');
    assert.equal(resetState.musicVolume, 0.25);

    // Reloading preserves the starter test cargo
    const reloaded = await loadSlot('slot-3', NOW + 5000);
    assert.equal(reloaded.credits, 0);
    assert.equal(reloaded.data, 0);
    assert.equal(usedCargoWeight(reloaded), 24);
    assert.equal(reloaded.sfxEnabled, false);
    assert.equal(reloaded.musicTrack, 'dark');

    shell.destroy();
  } finally {
    g.window = origWin;
    g.document = origDoc;
    g.localStorage = origLocalStorage;
  }
});
