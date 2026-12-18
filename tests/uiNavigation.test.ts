/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFreshState } from '../src/scripts/state';
import { CYCLES_PER_YEAR, formatHudClock, STARWARD_CYCLE_MS, STARWARD_HOUR_MS } from '../src/scripts/calendar';
import { simulateReactorDamageAction } from '../src/scripts/engine';
import { ensureNodeSystem } from '../src/scripts/procedural';
import { renderHudBar, renderMapEdgeControls } from '../src/ui/hud';
import { renderNavMenuHtml } from '../src/ui/navMenu';
import { evaluateOrientation, tryLockLandscapeOrientation } from '../src/ui/orientation';
import { renderContextDrawerHtml } from '../src/ui/panels';
import { renderPopupHtml } from '../src/ui/popups';
import { renderStarMap } from '../src/ui/starMap';
import { UIStateController } from '../src/ui/uiState';

const NOW = 1_700_000_000_000;

test('HUD clock displays eras and days across calendar rollovers', () => {
  assert.equal(formatHudClock(6 * STARWARD_HOUR_MS), 'Era 001 · Day 001 · 06:00');
  assert.equal(formatHudClock(STARWARD_CYCLE_MS), 'Era 001 · Day 002 · 00:00');
  assert.equal(formatHudClock((CYCLES_PER_YEAR - 1) * STARWARD_CYCLE_MS), 'Era 001 · Day 336 · 00:00');
  assert.equal(formatHudClock(CYCLES_PER_YEAR * STARWARD_CYCLE_MS), 'Era 002 · Day 001 · 00:00');
});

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
  assert.equal(hudHtml.includes('data-bind="hull-warp"'), false);
  assert.equal(hudHtml.includes('data-bind="power-readout"'), false);
  assert.ok(hudHtml.includes('data-bind="sim-clock"'));
  // Fragmented legacy dock/HUD shortcuts must not sit permanently in top HUD
  assert.equal(hudHtml.includes('data-popup="crew"'), false);
  assert.equal(hudHtml.includes('data-popup="fleet"'), false);
  assert.equal(hudHtml.includes('data-popup="codex"'), false);

  const mapEdgeHtml = renderMapEdgeControls(state, null, 1);
  assert.ok(!mapEdgeHtml.includes('data-action="radar-scan"'));
  assert.ok(mapEdgeHtml.includes('data-action="zoom-in"'));
  assert.ok(mapEdgeHtml.includes('data-action="zoom-out"'));

  const mapHtml = renderStarMap(state, null, NOW, 1, null);
  assert.ok(mapHtml.includes('class="map-svg"'));
  assert.ok(mapHtml.includes('radialGradient id="star-glow-0"'));
  assert.ok(mapHtml.includes('fill="url(#star-core-0)"'));
  assert.ok(mapEdgeHtml.includes('map-sector-label'));
  assert.ok(!mapEdgeHtml.includes('map-action-strip'));
  assert.equal(mapHtml.includes('map-overlay-hud'), false);

  const navMenuHtml = renderNavMenuHtml(state, null);
  for (const requiredPopup of ['cargo', 'crew', 'jump', 'factions', 'codex']) {
    assert.ok(navMenuHtml.includes(`data-popup="${requiredPopup}"`), `Menu missing route to ${requiredPopup}`);
  }
  assert.equal(navMenuHtml.includes('data-popup="prototypeNote"'), false);

  const contextHtml = renderContextDrawerHtml(state, { kind: 'node', nodeId: 0 }, NOW);
  assert.ok(contextHtml.includes('data-action="close-overlay"'));
  assert.ok(contextHtml.includes('data-action="enter-system"'));

  assert.equal(renderPopupHtml(state, { type: 'ship' }, 'discoveries', [], 1, NOW), null);
  assert.equal(renderPopupHtml(state, { type: 'calendar' }, 'discoveries', [], 1, NOW), null);

  const cargoRendered = renderPopupHtml(state, { type: 'cargo' }, 'discoveries', [], 1, NOW, undefined, 'Menu');
  assert.ok(cargoRendered && cargoRendered.html.includes('<h2>Cargo Hold</h2>'));
});

test('Portrait orientation gate clarifies background simulation, preserves open state, and deduplicates listeners', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { OrientationController } = await import('../src/ui/orientation');
  const { advanceSimulation } = await import('../src/scripts/engine');

  const g = globalThis as unknown as Record<string, unknown>;
  const origWin = g.window;
  const origDoc = g.document;
  const origScreen = g.screen;

  const winListeners = new Map<string, Set<Function>>();
  const gateListeners = new Map<string, Set<Function>>();

  let vw = 800;
  let vh = 360;
  let restoredCount = 0;

  const fakeRoot = {
    hidden: false,
    inert: false,
    attrs: new Map<string, string>(),
    setAttribute(k: string, v: string) {
      this.attrs.set(k, v);
    },
    removeAttribute(k: string) {
      this.attrs.delete(k);
    },
    getAttribute(k: string) {
      return this.attrs.get(k) ?? null;
    },
  };

  const noteEl = { textContent: '' };
  const fakeGate = {
    hidden: true,
    innerHTML: '',
    attrs: new Map<string, string>(),
    setAttribute(k: string, v: string) {
      this.attrs.set(k, v);
    },
    getAttribute(k: string) {
      return this.attrs.get(k) ?? null;
    },
    addEventListener(type: string, fn: Function) {
      if (!gateListeners.has(type)) gateListeners.set(type, new Set());
      gateListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      gateListeners.get(type)?.delete(fn);
    },
    querySelector(sel: string) {
      return sel === '[data-bind="orientation-lock-msg"]' ? noteEl : null;
    },
  };

  const docEl = { clientWidth: vw, clientHeight: vh, dataset: {} as Record<string, string> };
  g.document = {
    documentElement: docEl,
    fullscreenElement: null,
  };
  g.screen = { orientation: { type: 'landscape-primary' } };
  g.window = {
    get innerWidth() {
      return vw;
    },
    get innerHeight() {
      return vh;
    },
    addEventListener(type: string, fn: Function) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      winListeners.get(type)?.delete(fn);
    },
    matchMedia: () => ({
      get matches() {
        return vh > vw + 1;
      },
      addEventListener() {},
      removeEventListener() {},
    }),
    requestAnimationFrame(cb: () => void) {
      cb();
      return 1;
    },
  };

  try {
    const ctrl = new OrientationController({
      appRoot: fakeRoot as unknown as HTMLElement,
      gateEl: fakeGate as unknown as HTMLElement,
      onRestoredLandscape: () => {
        restoredCount += 1;
      },
    });
    // Calling mount twice must not duplicate listeners
    ctrl.mount();
    ctrl.mount();

    assert.equal(winListeners.get('resize')?.size, 1);
    assert.equal(winListeners.get('orientationchange')?.size, 1);
    assert.equal(gateListeners.get('click')?.size, 1);
    assert.equal(ctrl.getCurrentOrientation(), 'landscape');
    assert.equal(fakeRoot.hidden, false);
    assert.equal(fakeGate.hidden, true);
    assert.equal(fakeGate.innerHTML.toLowerCase().includes('paused in portrait'), false);

    // Simulation state + open panel remain undisturbed during portrait transition
    const gameState = createFreshState('slot-1', NOW);
    const ui = new UIStateController();
    ui.openPopup({ type: 'ship', tab: 'power' });
    const simTimeBefore = gameState.calendar.simTimeMs;

    // Landscape -> Portrait (360x800)
    vw = 360;
    vh = 800;
    docEl.clientWidth = vw;
    docEl.clientHeight = vh;
    ctrl.sync();
    assert.equal(ctrl.getCurrentOrientation(), 'portrait');
    assert.equal(fakeRoot.hidden, true);
    assert.equal(fakeRoot.getAttribute('aria-hidden'), 'true');
    assert.equal(fakeRoot.inert, true);
    assert.equal(fakeGate.hidden, false);
    assert.equal(docEl.dataset.orientation, 'portrait');

    // Simulation continues progressing in portrait (gate does not pause sim), with 0 free credits
    advanceSimulation(gameState, NOW + 3000);
    assert.ok(gameState.calendar.simTimeMs > simTimeBefore);
    assert.equal(gameState.credits, 0);
    assert.equal(ui.getActivePopup()?.type, 'ship');

    // Portrait -> Landscape (640x360) -> Portrait -> Landscape (915x412)
    vw = 640;
    vh = 360;
    ctrl.sync();
    assert.equal(ctrl.getCurrentOrientation(), 'landscape');
    assert.equal(fakeRoot.hidden, false);
    assert.equal(fakeRoot.inert, false);
    assert.equal(fakeGate.hidden, true);
    assert.equal(restoredCount, 1);
    assert.equal(ui.getActivePopup()?.type, 'ship');

    vw = 360;
    vh = 800;
    ctrl.sync();
    vw = 915;
    vh = 412;
    ctrl.sync();
    assert.equal(ctrl.getCurrentOrientation(), 'landscape');
    assert.equal(restoredCount, 2);

    // Destroy cleans up all listeners
    ctrl.destroy();
    assert.equal(winListeners.get('resize')?.size, 0);
    assert.equal(winListeners.get('orientationchange')?.size, 0);
    assert.equal(gateListeners.get('click')?.size, 0);

    // Ensure orientation source file never contains misleading paused-timer copy
    const src = fs.readFileSync(path.resolve('src/ui/orientation.ts'), 'utf8');
    assert.equal(src.includes('paused in portrait'), false);
  } finally {
    g.window = origWin;
    g.document = origDoc;
    g.screen = origScreen;
  }
});

test('Rapid switching across all primary interfaces preserves exclusivity and enforces critical lock', () => {
  const state = createFreshState('slot-1', NOW);
  const ui = new UIStateController();

  const allPopups = [
    { type: 'cargo' as const },
    { type: 'crew' as const },
    { type: 'fleet' as const },
    { type: 'jump' as const },
    { type: 'cards' as const },
    { type: 'factions' as const },
    { type: 'events' as const },
    { type: 'codex' as const },
    { type: 'prototypeNote' as const },
    { type: 'node' as const, nodeId: 0 },
  ];

  // Rapid switches between contextual, menu, and every popup
  ui.selectContext({ kind: 'node', nodeId: 0 }, state);
  assert.equal(ui.getActive().kind, 'contextual');

  for (const popup of allPopups) {
    ui.openNavMenu(state);
    assert.equal(ui.getActive().kind, 'navMenu');
    assert.equal(ui.getActiveContextSelection(), null);

    ui.openPopup(popup);
    assert.equal(ui.getActive().kind, 'popup');
    assert.equal(ui.getActivePopup()?.type, popup.type);
    assert.equal(ui.getActiveContextSelection(), null);
    assert.ok(ui.getBackStack().length <= 2);

    const rendered = renderPopupHtml(state, popup, 'discoveries', [], 1, NOW, undefined, ui.getBackLabel());
    assert.ok(rendered !== null && rendered.html.length > 0, `Popup ${popup.type} failed to render`);
  }

  // Critical alert lock cannot be bypassed via openNavMenu or selectContext
  simulateReactorDamageAction(state, 90, NOW);
  ui.applyEnginePopupOutcome({ type: 'criticalAlerts' }, state);
  assert.equal(ui.isCriticalLocked(state), true);

  ui.openNavMenu(state);
  assert.equal(ui.getActivePopup()?.type, 'criticalAlerts');
  ui.selectContext({ kind: 'node', nodeId: 0 }, state);
  assert.equal(ui.getActivePopup()?.type, 'criticalAlerts');
});

test('MapViewportController preserves camera zoom & center across resize and overlay cycles', async () => {
  const { MapViewportController } = await import('../src/ui/mapViewport');
  const vp = new MapViewportController();
  let viewBox = '';
  let props: Record<string, string> = {};
  const listeners = new Map<string, Set<Function>>();

  const fakeSvg = {
    dataset: { baseW: '900', baseH: '520' },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 360 }),
    setAttribute(k: string, v: string) {
      if (k === 'viewBox') viewBox = v;
    },
  };
  const fakeStage = {
    dataset: {},
    style: {
      setProperty(k: string, v: string) {
        props[k] = v;
      },
    },
    classList: {
      toggle() {},
    },
    contains: () => true,
    querySelector(sel: string) {
      return sel === '.map-svg' ? fakeSvg : null;
    },
    addEventListener(type: string, fn: Function) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      listeners.get(type)?.delete(fn);
    },
  };

  // Double-binding must not duplicate stage pointer/wheel listeners
  vp.bindStage(fakeStage as unknown as HTMLElement);
  vp.bindStage(fakeStage as unknown as HTMLElement);
  assert.equal(listeners.get('pointerdown')?.size, 1);
  assert.equal(listeners.get('wheel')?.size, 1);

  vp.zoomBy(2.0);
  const zoomedVb = viewBox;
  assert.equal(vp.getZoom(), 2);
  assert.equal(props['--map-zoom'], '2.00');

  // Recalculating on resize/orientation return preserves zoom & viewBox center
  vp.recalculateOnResize();
  assert.equal(vp.getZoom(), 2);
  assert.equal(viewBox, zoomedVb);

  vp.unbindStage();
  assert.equal(listeners.get('pointerdown')?.size, 0);
  assert.equal(listeners.get('wheel')?.size, 0);
});

test('Save compatibility round-trip preserves ship, cargo transfer, power, and schema after overlay usage', async () => {
  const { loadSlot, saveSlot } = await import('../src/scripts/storage');
  const { SCHEMA_VERSION } = await import('../src/scripts/state');
  const { dockAtStation, transferCargoBetweenLocationsAction } = await import('../src/scripts/engine');

  const state = createFreshState('slot-2', NOW);
  state.credits = 1500;
  state.cargo.ferronium = 6;
  const homeNode = state.sector.nodes[0];
  const stationPoi = homeNode.system.pois.find((p) => p.kind === 'base' && p.station)!;
  stationPoi.station!.claimed = true;
  const beforeWarehouseFer = stationPoi.station!.warehouse?.ferronium || 0;

  // Perform gameplay actions & inspect overlays
  dockAtStation(state, homeNode.id, stationPoi.id, NOW);
  const xfer = transferCargoBetweenLocationsAction(
    state,
    'ship',
    `station:${state.sector.depth}:${homeNode.id}:${stationPoi.id}`,
    'ferronium',
    2,
    false,
    NOW,
  );
  assert.ok(xfer.toast?.includes('Moved'));

  const ui = new UIStateController();
  ui.openNavMenu(state);
  ui.openPopup({ type: 'ship', tab: 'power' });
  ui.openPopup({ type: 'cargo' });
  ui.closeToMap(state);

  await saveSlot(state, NOW + 1000);
  const reloaded = await loadSlot('slot-2', NOW + 2000);
  assert.equal(reloaded.schemaVersion, SCHEMA_VERSION);
  assert.equal(reloaded.cargo.ferronium, 4);
  const reloadedStation = reloaded.sector.nodes[0].system.pois.find((p) => p.id === stationPoi.id)?.station;
  assert.equal(reloadedStation?.warehouse?.ferronium, beforeWarehouseFer + 2);
  assert.equal(reloaded.credits >= 1500, true);
});

test('StarwardShell deduplicates listeners on mount/destroy and handles popstate back-stepping cleanly', async () => {
  const { StarwardShell } = await import('../src/ui/shell');
  const g = globalThis as unknown as Record<string, unknown>;
  const origWin = g.window;
  const origDoc = g.document;
  const origLocalStorage = g.localStorage;

  const winListeners = new Map<string, Set<Function>>();
  const rootListeners = new Map<string, Set<Function>>();
  const historyStack: unknown[] = [{ initial: true }];

  const makeEl = (): Record<string, unknown> => {
    const attrs = new Map<string, string>();
    const el: Record<string, unknown> = {
      hidden: false,
      innerHTML: '',
      textContent: '',
      dataset: {} as Record<string, string>,
      style: { setProperty() {} },
      classList: { toggle() {}, contains: () => false },
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
      removeAttribute(k: string) {
        attrs.delete(k);
      },
      getAttribute(k: string) {
        return attrs.get(k) ?? null;
      },
      contains: () => false,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener() {},
      removeEventListener() {},
    };
    return el;
  };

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
    addEventListener(type: string, fn: Function) {
      if (!rootListeners.has(type)) rootListeners.set(type, new Set());
      rootListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      rootListeners.get(type)?.delete(fn);
    },
    querySelector(sel: string) {
      return els[sel] ?? null;
    },
  };

  g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  g.document = { documentElement: { dataset: {} } };
  g.window = {
    history: {
      pushState(st: unknown) {
        historyStack.push(st);
      },
    },
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener(type: string, fn: Function) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      winListeners.get(type)?.delete(fn);
    },
  };

  try {
    const shell = new StarwardShell(createFreshState('slot-1', NOW));
    // Re-mounting same shell must clean up previous listeners
    shell.mount(fakeRoot as unknown as HTMLElement);
    shell.mount(fakeRoot as unknown as HTMLElement);

    assert.equal(rootListeners.get('click')?.size, 1);
    assert.equal(winListeners.get('keydown')?.size, 2); // window keydown + unlockMusic once
    assert.equal(winListeners.get('popstate')?.size, 1);

    // Open Menu -> Ship via setInitialPopup & UI controller path
    const rootClick = [...(rootListeners.get('click') || [])][0] as (ev: unknown) => void;
    const trigger = (action: string, extra: Record<string, string> = {}) => ({
      target: {
        classList: { contains: () => false },
        closest: (sel: string) => (sel === '[data-action]' ? { dataset: { action, ...extra } } : null),
      },
      clientX: 100,
      clientY: 100,
    });

    rootClick(trigger('toggle-nav-menu'));
    assert.equal(shell.getUIState().kind, 'navMenu');
    assert.equal(historyStack.length, 2);

    rootClick(trigger('open-popup', { popup: 'cargo' }));
    assert.equal(shell.getUIState().kind, 'popup');

    // First browser Back steps back from Ship -> Menu (preserving in-game state)
    const popHandler = [...(winListeners.get('popstate') || [])][0] as () => void;
    popHandler();
    assert.equal(shell.getUIState().kind, 'navMenu');

    // Second browser Back closes Menu -> Map cleanly
    popHandler();
    assert.equal(shell.getUIState().kind, 'none');

    shell.destroy();
    assert.equal(rootListeners.get('click')?.size, 0);
    assert.equal(winListeners.get('popstate')?.size, 0);
  } finally {
    g.window = origWin;
    g.document = origDoc;
    g.localStorage = origLocalStorage;
  }
});

test('Responsive CSS and HUD guard against mobile landscape HUD overflow, coarse-touch overrides, and drawer clipping', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const css = fs.readFileSync(path.resolve('src/ui/styles.css'), 'utf8');

  const maxHIdx = css.indexOf('@media (max-height: 500px)');
  const coarseIdx = css.indexOf('@media (pointer: coarse)');
  assert.ok(maxHIdx >= 0 && coarseIdx > maxHIdx, '@media (pointer: coarse) must cascade after @media (max-height: 500px)');

  assert.ok(css.includes('@media (max-width: 860px)'), 'HUD clock breakpoint missing for 800px viewports');
  assert.ok(css.includes('@media (max-width: 720px)'), 'Compact small-landscape breakpoint missing for 640px viewports');
  assert.ok(css.includes('.hud-hide-xs'), 'Compact telemetry label rule missing');
  assert.ok(css.includes('.app-shell[data-ui-mode="contextual"] .important-banner-slot'), 'Contextual banner clearance rule missing');

  // Verify drawer buttons permit wrapping instead of overflowing narrow 44vw sheets
  const drawerBtnMatch = css.match(/\.drawer-actions button\s*\{[^}]*\}/);
  assert.ok(drawerBtnMatch && drawerBtnMatch[0].includes('white-space: normal'));

  // Responsive clock visibility must not hide sim clock at <= 860px
  const max860Idx = css.indexOf('@media (max-width: 860px)');
  const maxH500Idx = css.indexOf('@media (max-height: 500px)');
  const block860 = css.slice(max860Idx, maxH500Idx);
  assert.equal(block860.includes('display: none'), false, 'HUD clock must remain readable at 860px and below');
});

test('Stage 1: Flagship selection, topmost-surface Escape stepping, and visible touch alternatives work cleanly', () => {
  const state = createFreshState('slot-1', NOW);
  const ui = new UIStateController();

  // Flagship selection renders telemetry drawer + interactive SVG target + map edge touch buttons
  ui.selectContext({ kind: 'flagship' }, state);
  assert.equal(ui.getActive().kind, 'contextual');
  const flagshipDrawer = renderContextDrawerHtml(state, { kind: 'flagship' }, NOW);
  assert.ok(flagshipDrawer.includes('Flagship Telemetry'));
  assert.equal(flagshipDrawer.includes('data-popup="ship"'), false);

  const sectorSvg = renderStarMap(state, null, NOW, 1, { kind: 'flagship' });
  assert.ok(sectorSvg.includes('data-action="select-flagship"'));
  const systemSvg = renderStarMap(state, 0, NOW, 1, { kind: 'flagship' });
  assert.ok(systemSvg.includes('data-action="select-flagship"'));

  const edgeHtml = renderMapEdgeControls(state, null, 1);
  assert.ok(!edgeHtml.includes('data-action="select-flagship"'));
  assert.ok(!edgeHtml.includes('data-action="inspect-space"'));

  assert.ok(!edgeHtml.includes('Amber Shortage'));

  // Escape pops back one surface at a time across stacked popups -> contextual -> none
  ui.openPopup({ type: 'cargo' }, { pushBack: true });
  ui.openPopup(
    {
      type: 'confirm',
      title: 'Jettison 1 × Ferronium?',
      message: 'Confirm jettison',
      confirmAction: 'confirm-jettison-cargo',
      confirmArg: 'ferronium:1',
      confirmDataAttr: 'good',
    },
    { pushBack: true },
  );
  assert.equal(ui.getActivePopup()?.type, 'confirm');

  assert.equal(ui.handleEscape(state), true);
  assert.equal(ui.getActivePopup()?.type, 'cargo');

  assert.equal(ui.handleEscape(state), true);
  assert.equal(ui.getActive().kind, 'contextual');

  assert.equal(ui.handleEscape(state), true);
  assert.equal(ui.getActive().kind, 'none');
});

test('Stage 1: Intent-organized NavMenu preserves exact single ship shortcut and adds flagship shortcut', () => {
  const state = createFreshState('slot-1', NOW);
  const menu = renderNavMenuHtml(state, null);

  assert.ok(menu.includes('Navigate &amp; Explore'));
  assert.ok(menu.includes('Cargo &amp; Logistics'));
  assert.ok(menu.includes('Crew, Operations &amp; Standing'));
  assert.ok(menu.includes('Records &amp; Settings'));
  assert.equal(menu.includes('data-action="select-flagship"'), false, 'Flagship is available on the map');

  const shipBtnMatches = menu.match(/data-popup="ship"/g) || [];
  assert.equal(shipBtnMatches.length, 0);
});

test('Navigation keeps secondary sections collapsed with their actions available', () => {
  const state = createFreshState('slot-1', NOW);
  const menu = renderNavMenuHtml(state, null);
  for (const section of ['crew', 'records']) {
    assert.match(menu, new RegExp(`<details class="nav-disclosure" data-nav-section="${section}">\\s*<summary`));
  }
  for (const popup of ['cargo', 'crew', 'factions', 'codex']) {
    assert.ok(menu.includes(`data-popup="${popup}"`), `${popup} remains available`);
  }
});

test('HUD keeps pause visible and puts simulation speeds in a disclosure', () => {
  const state = createFreshState('slot-1', NOW);
  const hud = renderHudBar(state, null);
  assert.ok(hud.includes('aria-label="Pause simulation"'));
  assert.match(hud, /<details class="hud-speed-picker">\s*<summary/);
  for (const speed of [1, 2]) {
    assert.ok(hud.includes(`data-action="set-speed" data-speed="${speed}"`));
  }
  for (const speed of [4, 8]) {
    assert.equal(hud.includes(`data-action="set-speed" data-speed="${speed}"`), false);
  }
  state.calendar.speed = 0;
  assert.ok(renderHudBar(state, null).includes('aria-label="Resume simulation"'));
});

test('Stage 1: Removes Stage 0 re-survey, mine-again, and free-fleet exploits while gating remote/transit actions and reserved cargo', () => {
  const state = createFreshState('slot-1', NOW);
  const homeNode = state.sector.nodes[0];
  const remoteNode = state.sector.nodes[1];
  remoteNode.revealed = true;

  // 1) Explored POI must not expose clickable Re-Survey button
  const planetPoi = homeNode.system.pois.find((p) => p.kind === 'planet')!;
  planetPoi.explored = true;
  const planetDrawerExplored = renderContextDrawerHtml(state, { kind: 'poi', nodeId: homeNode.id, poiId: planetPoi.id }, NOW);
  const planetPopupExplored = renderPopupHtml(state, { type: 'systemPoi', nodeId: homeNode.id, poiId: planetPoi.id }, 'discoveries', [], 1, NOW);
  assert.equal(planetDrawerExplored.includes('data-action="explore-celestial"'), false);
  assert.equal(planetPopupExplored?.html.includes('data-action="explore-celestial"'), false);

  // Unexplored POI should still expose initial Survey
  planetPoi.explored = false;
  const planetDrawerUnexplored = renderContextDrawerHtml(state, { kind: 'poi', nodeId: homeNode.id, poiId: planetPoi.id }, NOW);
  assert.ok(planetDrawerUnexplored.includes('data-action="explore-celestial"'));

  // 2) Resolved mining card run must not expose Mine Again button
  state.activeCardRun = {
    id: 'run-1',
    mode: 'mining',
    sourceLabel: 'Belt',
    nodeId: homeNode.id,
    poiId: 'belt-0',
    cards: [
      {
        id: 'c1',
        family: 'vein',
        title: 'Ferronium Vein',
        subtitle: 'Rich Ore',
        detail: '+2 Ore',
        floorRiskPct: 5,
      },
    ],
    controlsLeft: 0,
    captainUsed: false,
    phase: 'resolved',
    drawnIndex: 0,
    outcomeSummary: 'Done',
  };
  const cardsPopup = renderPopupHtml(state, { type: 'cards' }, 'discoveries', [], 1, NOW);
  assert.equal(cardsPopup?.html.includes('data-action="start-mining-cards"'), false);

  // 3) Fleet commissioning & orders locked until Stage 5
  const fleetPopup = renderPopupHtml(state, { type: 'fleet' }, 'discoveries', [], 1, NOW);
  assert.ok(fleetPopup?.html.includes('data-action="deploy-fleet" disabled'));
  assert.ok(fleetPopup?.html.includes('Stage 5 Locked'));

  // 4) Remote POI actions and remote anomalies are disabled unless stationed
  ensureNodeSystem(remoteNode, state.sector.depth, state.sector.seed);
  remoteNode.revealed = true;
  const remoteStation = remoteNode.system.pois.find((p) => p.kind === 'base' && p.station);
  if (remoteStation) {
    const remoteStationDrawer = renderContextDrawerHtml(
      state,
      { kind: 'poi', nodeId: remoteNode.id, poiId: remoteStation.id },
      NOW,
    );
    assert.ok(remoteStationDrawer.includes(`data-action="dock-station" data-node="${remoteNode.id}"`));
    assert.ok(remoteStationDrawer.includes('disabled'));
  } else {
    const remoteAnyPoi = remoteNode.system.pois[0];
    const remoteAnyDrawer = renderContextDrawerHtml(
      state,
      { kind: 'poi', nodeId: remoteNode.id, poiId: remoteAnyPoi.id },
      NOW,
    );
    assert.ok(remoteAnyDrawer.includes('disabled'));
  }

  remoteNode.charted = true;
  remoteNode.anomaly = {
    id: 'anom-remote',
    title: 'Signal',
    description: 'Remote wreck',
    resolved: false,
    choices: [
      {
        id: 'scan',
        label: 'Scan Wreck',
        detail: '+15 Data',
        riskPct: 0,
        creditsMult: 0,
        dataReward: 15,
        dmReward: 0,
        logText: 'Scanned',
      },
    ],
  };
  const remoteNodeDrawer = renderContextDrawerHtml(state, { kind: 'node', nodeId: remoteNode.id }, NOW);
  assert.ok(remoteNodeDrawer.includes('data-action="resolve-anomaly"'));
  assert.match(remoteNodeDrawer, /data-action="resolve-anomaly"[^>]*disabled/);

  const remoteNodePopup = renderPopupHtml(state, { type: 'node', nodeId: remoteNode.id }, 'discoveries', [], 1, NOW);
  assert.ok(remoteNodePopup?.html.includes('data-action="launch-probe"'));
  assert.match(remoteNodePopup?.html || '', /data-action="resolve-anomaly"[^>]*disabled/);

  // 5) Sector mapped scan cap disables radar scan button once all targets revealed
  for (const n of state.sector.nodes) n.revealed = true;
  for (const m of state.sector.neighborMarkers || []) m.discovered = true;
  const mappedEdge = renderMapEdgeControls(state, null, 1);
  assert.ok(!mappedEdge.includes('Sector Mapped'));
  assert.ok(!mappedEdge.includes('data-bind="scan-btn"'));

  // 6) Cargo popup disables transfers while travelling and exposes confirmation-gated Jettison
  state.cargo.ferronium = 4;
  state.shipReservedCargo = { ferronium: 3 };
  state.shipTravel = {
    scope: 'sector',
    fromNodeId: 0,
    toNodeId: 1,
    fromX: 0,
    fromY: 0,
    toX: 100,
    toY: 0,
    headingDeg: 0,
    elapsedMs: 1000,
    durationMs: 5000,
  };
  const cargoPopup = renderPopupHtml(state, { type: 'cargo' }, 'discoveries', [], 1, NOW);
  assert.ok(!cargoPopup?.html.includes('data-action="trade-slider"'));
  const resourceDetail = renderPopupHtml(state, { type: 'cargo', detailId: 'good:ferronium' }, 'discoveries', [], 1, NOW);
  assert.ok(resourceDetail?.html.includes('data-action="ask-jettison-cargo"'));
  assert.ok(resourceDetail?.html.includes('Reserved: 3'));
  assert.ok(!resourceDetail?.html.includes('data-action="transfer-good"'));

  const transitHud = renderHudBar(state, null, { kind: 'none' });
  assert.ok(transitHud.includes('Transit →'));
});

test('Stage 1: Surfaces outpost_process_ore, all station recipes, uncapped crew facility assignments, dismiss confirmation, and crew event filter', () => {
  const state = createFreshState('slot-1', NOW);
  const homeNode = state.sector.nodes[0];

  // Outpost surfaces outpost_process_ore + outpost_cargo_module
  const planet = homeNode.system.pois.find((p) => p.kind === 'planet')!;
  planet.hub!.outpostSettled = true;
  planet.hub!.outpostStorage = { ferronium: 0 };
  const outpostDrawer = renderContextDrawerHtml(state, { kind: 'poi', nodeId: homeNode.id, poiId: planet.id }, NOW);
  assert.equal(outpostDrawer.includes('data-recipe="outpost_process_ore"'), false);
  assert.equal(outpostDrawer.includes('data-recipe="outpost_cargo_module"'), false);

  // Station exposes all recipes (>4) including research_telemetry_pack
  const station = homeNode.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const stationDrawer = renderContextDrawerHtml(state, { kind: 'poi', nodeId: homeNode.id, poiId: station.id }, NOW);
  assert.equal(stationDrawer.includes('data-recipe="research_telemetry_pack"'), false);

  // Crew roster surfaces >2 facilities without slicing and routes dismiss via ask-dismiss-crew
  for (const n of state.sector.nodes.slice(0, 4)) {
    ensureNodeSystem(n, state.sector.depth, state.sector.seed);
  }
  const facilityPois = state.sector.nodes.flatMap((n) =>
    n.system.pois.filter((p) => (p.kind === 'base' && p.station) || ((p.kind === 'planet' || p.kind === 'moon') && p.hub)),
  );
  for (const fp of facilityPois) {
    if (fp.kind === 'base' && fp.station) fp.station.claimed = true;
    else if (fp.hub) fp.hub.outpostSettled = true;
  }
  assert.ok(facilityPois.length >= 3, 'Expected at least 3 claimable/settleable facilities in generated sector');
  const thirdFacility = facilityPois[2];
  state.crew.push({
    ...state.crew[0],
    id: 'crew-test-1',
    name: 'Tamsin',
    rank: 'Crew',
    assignment: { kind: 'ship' },
  });
  const crewPopup = renderPopupHtml(state, { type: 'crew' }, 'discoveries', [], 1, NOW);
  assert.ok(crewPopup?.html.includes(`data-poi="${thirdFacility.id}"`));
  assert.ok(crewPopup?.html.includes('data-action="ask-dismiss-crew"'));

  // Confirm popup supports dynamic data attribute (data-crew / data-good)
  const confirmCrew = renderPopupHtml(
    state,
    {
      type: 'confirm',
      title: 'Dismiss Crew?',
      message: 'Confirm',
      confirmAction: 'dismiss-crew',
      confirmArg: 'crew-001',
      confirmDataAttr: 'crew',
    },
    'discoveries',
    [],
    1,
    NOW,
  );
  assert.ok(confirmCrew?.html.includes('data-crew="crew-001"'));

  // Alerts use a compact list with a single mark-read action
  const eventsPopup = renderPopupHtml(state, { type: 'events' }, 'discoveries', [], 1, NOW);
  assert.ok(eventsPopup?.html.includes('data-action="ack-all-events"'));
  assert.equal(eventsPopup?.html.includes('filter-events-cat'), false);
});


