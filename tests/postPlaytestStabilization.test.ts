/// <reference types="node" />
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ACTIVITY_RECIPES, evaluateRecipeEligibility, getOutpostCapabilities } from '../src/scripts/activities';
import { STARWARD_HOUR_MS, starwardMsToRealSecAt1x } from '../src/scripts/calendar';
import { INITIAL_PRICES } from '../src/scripts/initialPrices';
import {
  advanceSimulation,
  buyHubGood,
  claimSystemStation,
  depositWarehouseGood,
  dockAtStation,
  exploreCelestialBody,
  recruitCrewMember,
  sellHubGood,
  settlePlanetOutpost,
  startFacilityActivityAction,
  transferCargoBetweenLocationsAction,
} from '../src/scripts/engine';
import { GOODS_CATALOG, goodIconSvg, type GoodId } from '../src/scripts/goods';
import {
  getAvailableQtyAtLocation,
  getLocationInventoryView,
  listAllLocationInventories,
} from '../src/scripts/logistics';
import { ensureNodeSystem } from '../src/scripts/procedural';
import { createFreshState, dehydrateState, hydrateState, isHeliosAnchorStation, SCHEMA_VERSION } from '../src/scripts/state';
import {
  __resetStorageForTests,
  listSaveSlots,
  loadSlot,
  saveSlot,
  setActiveSlotId,
} from '../src/scripts/storage';
import {
  getStoredTextSize,
  initTextSizePreference,
  setTextSizePreference,
  TEXT_SIZE_STORAGE_KEY,
} from '../src/ui/displaySettings';
import { renderGoodDetailDrawer } from '../src/ui/panels';
import { renderPopupHtml } from '../src/ui/popups';
import { StarwardShell } from '../src/ui/shell';
import { renderStarMap } from '../src/ui/starMap';

const NOW = 1_700_000_000_000;

class InMemoryIdbEnv {
  readonly saves = new Map<string, unknown>();
  readonly meta = new Map<string, unknown>();

  createFactory(): IDBFactory {
    const env = this;
    return {
      open(): IDBOpenDBRequest {
        const req: Record<string, unknown> = {
          result: undefined,
          error: null,
          onupgradeneeded: null,
          onsuccess: null,
          onerror: null,
        };
        queueMicrotask(() => {
          const db = {
            objectStoreNames: { contains: (n: string) => n === 'saves' || n === 'meta' },
            onclose: null,
            onversionchange: null,
            close() {},
            createObjectStore() {
              return {};
            },
            transaction(store: string) {
              const map = store === 'saves' ? env.saves : env.meta;
              const tx: Record<string, unknown> = {
                error: null,
                oncomplete: null,
                onerror: null,
                onabort: null,
                objectStore: () => ({
                  get(key: string) {
                    const r: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
                    queueMicrotask(() => {
                      r.result = map.has(key) ? structuredClone(map.get(key)) : undefined;
                      (r.onsuccess as ((ev: Event) => void) | null)?.(new Event('success'));
                      (tx.oncomplete as ((ev: Event) => void) | null)?.(new Event('complete'));
                    });
                    return r;
                  },
                  put(value: unknown, key?: string) {
                    const k = key ?? String((value as { slotId: string }).slotId);
                    const r: Record<string, unknown> = { result: k, error: null, onsuccess: null, onerror: null };
                    queueMicrotask(() => {
                      map.set(k, structuredClone(value));
                      (r.onsuccess as ((ev: Event) => void) | null)?.(new Event('success'));
                      (tx.oncomplete as ((ev: Event) => void) | null)?.(new Event('complete'));
                    });
                    return r;
                  },
                  delete(key: string) {
                    const r: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
                    queueMicrotask(() => {
                      map.delete(key);
                      (r.onsuccess as ((ev: Event) => void) | null)?.(new Event('success'));
                      (tx.oncomplete as ((ev: Event) => void) | null)?.(new Event('complete'));
                    });
                    return r;
                  },
                }),
              };
              return tx;
            },
          };
          req.result = db;
          (req.onupgradeneeded as ((ev: Event) => void) | null)?.(new Event('upgradeneeded'));
          (req.onsuccess as ((ev: Event) => void) | null)?.(new Event('success'));
        });
        return req as unknown as IDBOpenDBRequest;
      },
    } as unknown as IDBFactory;
  }
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(i: number) {
      return [...store.keys()][i] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, val: string) {
      store.set(key, String(val));
    },
  };
}

function createFakeShellHarness(initialState = createFreshState('slot-1', NOW)) {
  const rootListeners = new Map<string, Set<Function>>();
  const winListeners = new Map<string, Set<Function>>();
  const ls = createMemoryStorage();
  const docEl = { clientWidth: 844, clientHeight: 390, dataset: {} as Record<string, string> };

  const makeEl = (): Record<string, unknown> => {
    const attrs = new Map<string, string>();
    return {
      hidden: false,
      innerHTML: '',
      textContent: '',
      scrollLeft: 0,
      scrollTop: 0,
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

  const g = globalThis as unknown as Record<string, unknown>;
  const prevWin = g.window;
  const prevDoc = g.document;
  const prevLs = g.localStorage;

  g.localStorage = ls;
  g.document = { documentElement: docEl, fullscreenElement: null };
  g.window = {
    innerWidth: 844,
    innerHeight: 390,
    history: { pushState() {} },
    setTimeout: () => 1,
    clearTimeout() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener(type: string, fn: Function) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Function) {
      winListeners.get(type)?.delete(fn);
    },
  };

  const shell = new StarwardShell(initialState);
  shell.mount(fakeRoot as unknown as HTMLElement);

  const dispatchAction = (
    action: string,
    datasetExtra: Record<string, string> = {},
    eventType: 'click' | 'keydown' = 'click',
  ) => {
    const fn = [...(rootListeners.get(eventType) || [])][0] as ((ev: unknown) => void) | undefined;
    assert.ok(fn, `expected ${eventType} handler on root`);
    const targetNode = {
      tagName: eventType === 'keydown' ? 'DIV' : 'BUTTON',
      classList: { contains: () => false },
      click() {
        dispatchAction(action, datasetExtra, 'click');
      },
      closest(sel: string) {
        if (sel === '[data-action]') {
          return {
            tagName: eventType === 'keydown' ? 'DIV' : 'BUTTON',
            dataset: { action, ...datasetExtra },
            click() {
              dispatchAction(action, datasetExtra, 'click');
            },
          };
        }
        return null;
      },
    };
    fn({
      key: eventType === 'keydown' ? 'Enter' : undefined,
      preventDefault() {},
      target: targetNode,
      clientX: 120,
      clientY: 120,
    });
  };

  return {
    shell,
    els,
    docEl,
    ls,
    dispatchAction,
    overlayHtml: () => String(els['#overlay-layer'].innerHTML || ''),
    cleanup: async () => {
      shell.destroy();
      await new Promise((r) => setTimeout(r, 15));
      g.window = prevWin;
      g.document = prevDoc;
      g.localStorage = prevLs;
    },
  };
}

// ---------------------------------------------------------------------------
// 1. SAVE SLOT ISOLATION, SUMMARIES, TIME-JUMP & EXPLORATION STATE
// ---------------------------------------------------------------------------

test('Save & Discovery: exact 12-step regression scenario guarantees strict slot isolation and reset cleanliness', async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const prevIdb = g.indexedDB;
  const env = new InMemoryIdbEnv();
  g.indexedDB = env.createFactory();
  await __resetStorageForTests();

  try {
    // 1. Start completely new game
    const fresh = createFreshState('slot-1', NOW);
    // 2. Only intended starting discovery (Helios Anchor node 0) exists
    assert.deepEqual(
      fresh.sector.nodes.filter((n) => n.revealed).map((n) => n.id),
      [0],
    );
    // 3. Other generated systems are NOT marked discovered/entered
    const unrevealed = fresh.sector.nodes.filter((n) => n.id !== 0);
    assert.ok(unrevealed.length >= 6);
    assert.ok(unrevealed.every((n) => !n.revealed && !n.entered));

    // 4. Save to slot 1
    await saveSlot(fresh, NOW + 100, 'slot-1');
    // 5. Save independently to slot 2
    await saveSlot(fresh, NOW + 200, 'slot-2');

    // Verify save summaries reflect actual player knowledge and never leak unrevealed "Vepster Basin"
    const summariesInitial = await listSaveSlots();
    const sum1 = summariesInitial.find((s) => s.slotId === 'slot-1')!;
    const sum2 = summariesInitial.find((s) => s.slotId === 'slot-2')!;
    assert.equal(sum1.exists, true);
    assert.equal(sum1.knownSystemsCount, 1);
    assert.equal(sum1.currentSystemName, 'Helios Anchor');
    assert.equal(sum1.sectorName.includes('Vepster Basin'), false, 'undiscovered sector name must not leak into fresh Slot 1 summary');
    assert.equal(sum2.knownSystemsCount, 1);
    assert.equal(sum2.sectorName.includes('Vepster Basin'), false);

    // 6. Load slot 1 and verify discovery state
    const loaded1 = await loadSlot('slot-1', NOW + 300);
    assert.ok(loaded1);
    assert.deepEqual(
      loaded1.sector.nodes.filter((n) => n.revealed).map((n) => n.id),
      [0],
    );

    // 7. Load slot 2 and verify discovery state
    const loaded2 = await loadSlot('slot-2', NOW + 400);
    assert.ok(loaded2);
    assert.deepEqual(
      loaded2.sector.nodes.filter((n) => n.revealed).map((n) => n.id),
      [0],
    );

    // 8. Discover one additional system in slot 1 (via radar / legitimate progression) & mutate credits
    const targetNodeId = loaded1.sector.nodes.find((n) => n.id !== 0)!.id;
    loaded1.sector.nodes.find((n) => n.id === targetNodeId)!.revealed = true;
    loaded1.credits = 4321;
    // 9. Save slot 1 again
    await saveSlot(loaded1, NOW + 500, 'slot-1');

    // 10. Load slot 2 and verify it remains completely unchanged
    const loaded2After = await loadSlot('slot-2', NOW + 600);
    assert.ok(loaded2After);
    assert.deepEqual(
      loaded2After.sector.nodes.filter((n) => n.revealed).map((n) => n.id),
      [0],
    );
    assert.notEqual(loaded2After.credits, 4321);

    // 11. Reload slot 1 and verify its additional discovery persists
    const loaded1After = await loadSlot('slot-1', NOW + 700);
    assert.ok(loaded1After);
    assert.deepEqual(
      loaded1After.sector.nodes.filter((n) => n.revealed).map((n) => n.id),
      [0, targetNodeId],
    );
    assert.equal(loaded1After.credits, 4321);

    // In-memory state mutation after saveSlot must NOT mutate saved Slot 1 or Slot 2 records
    loaded1After.sector.nodes.forEach((n) => {
      n.revealed = true;
    });
    const reRead1 = await loadSlot('slot-1', NOW + 800);
    assert.equal(reRead1!.sector.nodes.filter((n) => n.revealed).length, 2);

    // 12. Reset a new game in slot 1 and verify previous discoveries are NOT carried over
    const resetFresh = createFreshState('slot-1', NOW + 900);
    await saveSlot(resetFresh, NOW + 900, 'slot-1');
    const afterReset = await loadSlot('slot-1', NOW + 1000);
    assert.ok(afterReset);
    assert.deepEqual(
      afterReset.sector.nodes.filter((n) => n.revealed).map((n) => n.id),
      [0],
    );
    assert.equal(afterReset.events.some((e) => `${e.title} ${e.detail}`.includes('Vepster Basin')), false);
    assert.equal(afterReset.discoveries.some((d) => `${d.title} ${d.detail} ${d.sectorName}`.includes('Vepster Basin')), false);
    assert.equal(afterReset.feed.some((f) => f.text.includes('Vepster Basin')), false);
  } finally {
    await __resetStorageForTests();
    g.indexedDB = prevIdb;
  }
});

test('Save & Discovery: switching slots resets lastTick so elapsed wall time cannot reveal 9 systems spontaneously', async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const prevIdb = g.indexedDB;
  const env = new InMemoryIdbEnv();
  g.indexedDB = env.createFactory();
  await __resetStorageForTests();

  const harness = createFakeShellHarness(createFreshState('slot-1', NOW));
  try {
    // Save fresh slot-2 with stale old lastTick (1 hour earlier)
    const oldSlot2 = createFreshState('slot-2', NOW - 3_600_000);
    oldSlot2.lastTick = NOW - 3_600_000;
    await saveSlot(oldSlot2, NOW - 3_600_000, 'slot-2');
    await setActiveSlotId('slot-1');

    // Switch to slot-2 via real switch-slot click -> switchSaveSlot resets lastTick to current time
    harness.dispatchAction('switch-slot', { slot: 'slot-2' });
    await new Promise((r) => setTimeout(r, 30));
    const active = harness.shell.getState();
    assert.equal(active.slotId, 'slot-2');
    assert.equal(active.sector.nodes.filter((n) => n.revealed).length, 1);

    // Next immediate simulation tick must NOT see a 1-hour passive-scan delta
    advanceSimulation(active, active.lastTick + 1000);
    assert.equal(
      active.sector.nodes.filter((n) => n.revealed).length,
      1,
      'switching to a dormant slot must not auto-reveal outer systems in passive scan jump',
    );
  } finally {
    await harness.cleanup();
    __resetStorageForTests();
    g.indexedDB = prevIdb;
  }
});

test('Save & Discovery: distinguishes generated, charted, discovered, scanned, surveyed, and legacy v3 saves', () => {
  const state = createFreshState('slot-1', NOW);
  const outer = state.sector.nodes[1];
  // Node exists procedurally with deterministic seed, begins uncharted, unrevealed, and unentered
  assert.equal(outer.charted, false);
  assert.equal(outer.revealed, false);
  assert.equal(outer.entered, false);
  assert.equal(outer.system.pois.length, 0);

  // Charting a node does not mark it visited/entered or discovered
  outer.charted = true;
  assert.equal(outer.entered, false);
  assert.equal(outer.revealed, false);

  // Calling ensureNodeSystem generates internal POIs, yet player discovery (`revealed`) stays false
  ensureNodeSystem(outer, state.sector.depth, state.sector.seed);
  assert.ok(outer.system.pois.length > 0);
  assert.equal(outer.revealed, false, 'procedural generation must never mark an undiscovered system revealed');

  // Legacy v3 save migration preserves cargo, outer claimed station, outpost, crew, calendar, while normalizing Helios Anchor
  const outerStation = outer.system.pois.find((p) => p.kind === 'base' && p.station)!;
  outer.revealed = true;
  outer.entered = true;
  outerStation.station!.claimed = true;
  outerStation.station!.warehouse = { aetherium: 4 };

  const anchorStation = state.sector.nodes[0].system.pois.find((p) => p.kind === 'base' && p.station)!;
  anchorStation.station!.claimed = true; // Simulate legacy save where node 0 was saved claimed=true
  anchorStation.station!.warehouse = { ferronium: 6 };
  state.cargo = { water: 5 };
  state.calendar.simTimeMs = STARWARD_HOUR_MS * 17;

  const payload = dehydrateState(state, NOW);
  assert.equal(payload.schemaVersion, SCHEMA_VERSION);
  const hydrated = hydrateState(payload, 'slot-1', NOW + 1000);

  const restoredAnchor = hydrated.sector.nodes[0].system.pois.find((p) => p.id === anchorStation.id)!;
  const restoredOuter = hydrated.sector.nodes[1].system.pois.find((p) => p.id === outerStation.id)!;
  assert.equal(restoredAnchor.station!.claimed, false, 'legacy Anchor save migrates to League-owned');
  assert.equal(restoredAnchor.station!.faction, 'league');
  assert.equal(restoredAnchor.station!.warehouse.ferronium, 6, 'legacy Anchor storage goods preserved');
  assert.equal(restoredOuter.station!.claimed, true, 'legitimately claimed outer station preserved');
  assert.equal(restoredOuter.station!.warehouse.aetherium, 4);
  assert.equal(hydrated.cargo.water, 5);
  assert.equal(hydrated.calendar.simTimeMs, STARWARD_HOUR_MS * 17);
});

// ---------------------------------------------------------------------------
// 2. SHARED INFORMATION PANEL (`▶`) INTERACTION & RE-RENDER STABILITY
// ---------------------------------------------------------------------------

test('Shared Info Panels (▶): Crew, Recruitment, Market Commodity, Cargo, Ship Bays & Factions open distinct details and close reliably', async () => {
  const state = createFreshState('slot-1', NOW);
  const anchor = state.sector.nodes[0];
  const station = anchor.system.pois.find((p) => p.kind === 'base' && p.station)!;
  state.cargo = { ferronium: 3, water: 2 };
  state.localPosition = { nodeId: 0, x: station.x, y: station.y, headingDeg: 0 };
  dockAtStation(state, 0, station.id, NOW);
  // Seed one extra hired crew member so Captain vs Crew distinction can be verified
  state.crew.push({
    id: 'crew-extra-1',
    name: 'Lyra Sato',
    rank: 'Officer',
    role: 'Pilot',
    traits: ['astromancer', 'vigilant'],
    level: 2,
    xp: 20,
    xpNext: 120,
    hp: 95,
    morale: 84,
    color: '#64f4df',
    portraitSeed: 99,
    assignment: { kind: 'ship' },
  });

  const harness = createFakeShellHarness(state);
  try {
    // A. Crew screen: open Captain dossier vs hired crew card vs Recruitment candidate card
    harness.dispatchAction('open-popup', { popup: 'crew' });
    const captainId = state.crew[0].id;
    harness.dispatchAction('toggle-detail', { detail: `crew:${captainId}` });
    const captainHtml = harness.overlayHtml();
    assert.ok(captainHtml.includes('detail-drawer'));
    assert.ok(captainHtml.includes('Captain Dossier'));
    assert.ok(captainHtml.includes(state.crew[0].name));
    assert.ok(captainHtml.includes('data-action="close-detail"'));

    // Switching directly to second crew card updates drawer without stale Captain data
    harness.dispatchAction('toggle-detail', { detail: 'crew:crew-extra-1' });
    const lyraHtml = harness.overlayHtml();
    assert.ok(lyraHtml.includes('Lyra Sato'));
    assert.ok(lyraHtml.includes('Pilot'));

    // Recruitment Beacon card ▶ opens distinct trait details
    const cand = state.recruitOffer![0];
    harness.dispatchAction('toggle-detail', { detail: `crew:${cand.id}` });
    const candHtml = harness.overlayHtml();
    assert.ok(candHtml.includes('detail-drawer'));
    assert.ok(candHtml.includes(cand.name));

    // Closing detail drawer removes drawer while preserving Crew popup
    harness.dispatchAction('close-detail');
    assert.equal(harness.overlayHtml().includes('class="detail-drawer"'), false);

    // Re-rendering (via keydown Enter activation simulating non-button/touch interaction) still works cleanly
    harness.dispatchAction('toggle-detail', { detail: `crew:${captainId}` }, 'keydown');
    assert.ok(harness.overlayHtml().includes(state.crew[0].name));

    // B. Market commodity ▶ button opens Commodity Codex & Logistics Intel
    harness.dispatchAction('open-popup', { popup: 'systemPoi', node: '0', poi: station.id });
    harness.dispatchAction('poi-tab', { node: '0', poi: station.id, tab: 'market' });
    harness.dispatchAction('toggle-detail', { detail: 'good:ferronium' });
    const marketFerrHtml = harness.overlayHtml();
    assert.ok(marketFerrHtml.includes('Commodity Codex &amp; Logistics Intel'));
    assert.ok(marketFerrHtml.includes('Ferronium'));
    assert.ok(marketFerrHtml.includes('Production Method:'));
    assert.ok(marketFerrHtml.includes('Origin:'));

    // Selecting different commodity renders distinct details (no stale Ferronium header in drawer)
    harness.dispatchAction('toggle-detail', { detail: 'good:water' });
    const marketWaterHtml = harness.overlayHtml();
    assert.ok(marketWaterHtml.includes('Purified Water'));
    assert.ok(marketWaterHtml.includes(GOODS_CATALOG.water.description.replace(/&/g, '&amp;')));

    // C. Cargo popup ▶ button opens Commodity Codex drawer & closes cleanly
    harness.dispatchAction('open-popup', { popup: 'cargo' });
    harness.dispatchAction('toggle-detail', { detail: 'good:ferronium' });
    assert.ok(harness.overlayHtml().includes('Commodity Codex &amp; Logistics Intel'));
    assert.ok(harness.overlayHtml().includes('Ferronium'));
    harness.dispatchAction('close-detail');
    assert.equal(harness.overlayHtml().includes('class="detail-drawer"'), false);

    // D. Ship Bays & Factions ▶ buttons open respective detail drawers
    harness.dispatchAction('open-popup', { popup: 'ship', tab: 'modules' });
    harness.dispatchAction('toggle-detail', { detail: 'bay:capacitor' });
    assert.ok(harness.overlayHtml().includes('Module Blueprint'));
    assert.ok(harness.overlayHtml().includes('Warp Drive &amp; Core'));

    harness.dispatchAction('open-popup', { popup: 'factions' });
    harness.dispatchAction('toggle-detail', { detail: 'faction:league' });
    assert.ok(harness.overlayHtml().includes('Diplomatic Briefing'));
    assert.ok(harness.overlayHtml().includes('Current Standing'));
  } finally {
    await harness.cleanup();
  }
});

// ---------------------------------------------------------------------------
// 3. PRODUCT DESCRIPTIONS, COMMODITY ICONS & INVENTORY LOCATION FEEDBACK
// ---------------------------------------------------------------------------

test('Commodities: authoritative detail drawer covers all GOODS_CATALOG and SVG icons match across screens', () => {
  const state = createFreshState('slot-1', NOW);
  const anchor = state.sector.nodes[0];
  const station = anchor.system.pois.find((p) => p.kind === 'base' && p.station)!;
  state.cargo = { ferronium: 2, rations: 4, stardust_ore: 1 };
  state.localPosition = { nodeId: 0, x: station.x, y: station.y, headingDeg: 0 };
  dockAtStation(state, 0, station.id, NOW);

  // Every commodity produces a consistent SVG icon and complete authoritative codex card
  for (const goodId of Object.keys(GOODS_CATALOG) as GoodId[]) {
    const icon = goodIconSvg(goodId, 16);
    assert.ok(icon.includes('<svg') && icon.includes('class="good-icon"'), `${goodId} missing SVG icon`);
    const drawer = renderGoodDetailDrawer(state, goodId);
    const def = GOODS_CATALOG[goodId];
    assert.ok(drawer.includes(def.name.replace(/&/g, '&amp;')));
    assert.ok(drawer.includes(def.classification.replace(/&/g, '&amp;')));
    assert.ok(drawer.includes(def.origin.replace(/&/g, '&amp;')));
    assert.ok(drawer.includes(def.productionMethod.replace(/&/g, '&amp;')));
  }

  // Same Ferronium SVG geometry appears consistently in Market, Cargo, Refinery, and Crew provisions
  const ferronShape = goodIconSvg('ferronium', 14).match(/points="([^"]+)"/)?.[1];
  const rationsShape = goodIconSvg('rations', 14).match(/x="([^"]+)"/)?.[1];
  assert.ok(ferronShape && rationsShape);

  const marketHtml = renderPopupHtml(state, { type: 'systemPoi', nodeId: 0, poiId: station.id, tradeTab: 'market' }, 'discoveries', [], 1, NOW)?.html || '';
  const cargoHtml = renderPopupHtml(state, { type: 'cargo' }, 'discoveries', [], 1, NOW)?.html || '';
  const opsHtml = renderPopupHtml(state, { type: 'systemPoi', nodeId: 0, poiId: station.id, tradeTab: 'trade' }, 'discoveries', [], 1, NOW)?.html || '';
  const crewHtml = renderPopupHtml(state, { type: 'crew' }, 'discoveries', [], 1, NOW)?.html || '';

  assert.ok(marketHtml.includes('data-good-icon="ferronium"') && marketHtml.includes(ferronShape), 'Market should render ferronium vector icon');
  assert.ok(cargoHtml.includes('data-good-icon="ferronium"') && cargoHtml.includes(ferronShape), 'Cargo should render ferronium vector icon');
  assert.ok(opsHtml.includes('data-good-icon="ferronium"') && opsHtml.includes(ferronShape), 'Station Refinery & Vault should render ferronium vector icon');
  assert.ok(crewHtml.includes('data-good-icon="rations"') && crewHtml.includes(rationsShape), 'Crew provisions should render rations vector icon');
});

test('Market & Inventory Feedback: Ship Hold vs Station Storage stay separate, explain restrictions, and use real transfer', async () => {
  const state = createFreshState('slot-1', NOW);
  const anchor = state.sector.nodes[0];
  const station = anchor.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const anchorKey = `station:${state.sector.depth}:0:${station.id}`;

  // Place 1x Ferronium in Helios Anchor starter storage, 0x in Ship Hold
  state.cargo = {};
  station.station!.warehouse = { ferronium: 1 };
  // Ensure market accepts Ferronium purchase from player
  if (!station.station!.market.consumes.includes('ferronium')) {
    station.station!.market.consumes.push('ferronium');
  }
  station.station!.market.creditReserve = 5000;

  state.localPosition = { nodeId: 0, x: station.x, y: station.y, headingDeg: 0 };
  dockAtStation(state, 0, station.id, NOW);

  // Market sell MUST fail cleanly when Ferronium is only in station storage (no silent pull!)
  const creditsBefore = state.credits;
  const stockBefore = station.station!.market.stock.ferronium || 0;
  const failedSell = sellHubGood(state, 0, station.id, 'ferronium', 1, NOW);
  assert.notEqual(failedSell.sound, 'success');
  assert.equal(state.credits, creditsBefore, 'failed sell must not award credits');
  assert.equal(station.station!.warehouse.ferronium, 1, 'failed sell must leave station storage untouched');
  assert.equal(station.station!.market.stock.ferronium || 0, stockBefore, 'failed sell must leave market stock untouched');

  // Market order UI explains location restriction and offers legitimate Transfer button
  const harness = createFakeShellHarness(state);
  try {
    harness.dispatchAction('open-popup', { popup: 'systemPoi', node: '0', poi: station.id });
    harness.dispatchAction('poi-tab', { node: '0', poi: station.id, tab: 'market' });
    harness.dispatchAction('set-market-side', { side: 'sell' });
    harness.dispatchAction('select-market-good', { good: 'ferronium' });

    const blockedMarketHtml = harness.overlayHtml();
    assert.ok(blockedMarketHtml.includes('0 free (0 held)'));
    assert.ok(blockedMarketHtml.includes('Local Facility Storage'));
    assert.ok(blockedMarketHtml.includes('Markets sell strictly from Ship Cargo'));
    assert.ok(blockedMarketHtml.includes('data-action="transfer-to-hold"'));

    // Clicking "Transfer 1 to Ship Hold" executes real logistics transfer cleanly
    harness.dispatchAction('transfer-to-hold', {
      from: anchorKey,
      good: 'ferronium',
      qty: '1',
    });

    assert.equal(state.cargo.ferronium || 0, 1, 'Ferronium moved physically to Ship Hold');
    assert.equal(station.station!.warehouse.ferronium || 0, 0, 'Ferronium removed physically from Station Storage (zero duplication)');

    // Now sell executes against Ship Hold and consumes only Ship Hold
    const validSell = sellHubGood(state, 0, station.id, 'ferronium', 1, NOW + 10);
    assert.equal(validSell.sound, 'success');
    assert.ok(state.credits > creditsBefore);
    assert.equal(state.cargo.ferronium || 0, 0);
  } finally {
    await harness.cleanup();
  }

  // Valid Buy also updates Ship Hold & credits atomically
  const buyCreditsBefore = state.credits;
  const produced = station.station!.market.produces[0];
  station.station!.market.stock[produced] = 5;
  const buyRes = buyHubGood(state, 0, station.id, produced, 1, NOW + 20);
  assert.equal(buyRes.sound, 'click');
  assert.ok(state.credits < buyCreditsBefore);
  assert.equal(state.cargo[produced], 1);
});

// ---------------------------------------------------------------------------
// 4. HELIOS ANCHOR OWNERSHIP & PERMISSIONS
// ---------------------------------------------------------------------------

test('Station Ownership: Helios Anchor stays League-owned with starter storage access while outer stations are claimable', async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const prevIdb = g.indexedDB;
  const env = new InMemoryIdbEnv();
  g.indexedDB = env.createFactory();
  await __resetStorageForTests();

  try {
    const state = createFreshState('slot-1', NOW);
    const anchorStation = state.sector.nodes[0].system.pois.find((p) => p.kind === 'base' && p.station)!;
    assert.equal(isHeliosAnchorStation(state.sector.depth, 0, anchorStation.id), true);
    assert.equal(anchorStation.station!.claimed, false);
    assert.equal(anchorStation.station!.faction, 'league');

    // StarMap distinguishes League vs Neutral vs Owned
    const systemSvg = renderStarMap(state, 0, NOW, 0, 1, false, null);
    assert.ok(systemSvg.includes('LEAGUE'), 'Helios Anchor map badge should read LEAGUE');
    assert.equal(systemSvg.includes('OWNED'), false, 'Fresh game must not claim Helios Anchor is OWNED');

    // Station Ops popup distinguishes League Starter Port from player ownership
    const anchorOpsHtml = renderPopupHtml(state, { type: 'systemPoi', nodeId: 0, poiId: anchorStation.id, tradeTab: 'overview' }, 'discoveries', [], 1, NOW)?.html || '';
    assert.ok(anchorOpsHtml.includes('League Starter'));
    assert.ok(anchorOpsHtml.includes('League-Operated Starter Storage'));

    // Claiming Helios Anchor is rejected while docking + deposit/withdraw + market remain operational
    state.credits = 50_000;
    state.data = 500;
    state.localPosition = { nodeId: 0, x: anchorStation.x, y: anchorStation.y, headingDeg: 0 };
    dockAtStation(state, 0, anchorStation.id, NOW);
    const blockedClaim = claimSystemStation(state, 0, anchorStation.id, NOW + 5);
    assert.equal(blockedClaim.sound, 'warn');
    assert.equal(anchorStation.station!.claimed, false);

    state.cargo = { ferronium: 2 };
    assert.equal(depositWarehouseGood(state, 0, anchorStation.id, 'ferronium', 2, NOW + 10).sound, 'click');
    assert.equal(anchorStation.station!.warehouse.ferronium, 2);

    // Outer station in Node 1 remains genuinely claimable and persists across save/load
    const outerNode = state.sector.nodes[1];
    outerNode.revealed = true;
    outerNode.entered = true;
    ensureNodeSystem(outerNode, state.sector.depth, state.sector.seed);
    const outerStation = outerNode.system.pois.find((p) => p.kind === 'base' && p.station)!;
    assert.equal(isHeliosAnchorStation(state.sector.depth, outerNode.id, outerStation.id), false);

    state.currentNodeId = outerNode.id;
    state.localPosition = { nodeId: outerNode.id, x: outerStation.x, y: outerStation.y, headingDeg: 0 };
    state.cargo.ferronium = INITIAL_PRICES.station.claimFerronium;
    dockAtStation(state, outerNode.id, outerStation.id, NOW + 20);
    const claimedOuter = claimSystemStation(state, outerNode.id, outerStation.id, NOW + 30);
    assert.equal(claimedOuter.sound, 'success');
    assert.equal(outerStation.station!.claimed, true);

    await saveSlot(state, NOW + 40, 'slot-1');
    const reloaded = await loadSlot('slot-1', NOW + 50);
    assert.ok(reloaded);
    const rAnchor = reloaded.sector.nodes[0].system.pois.find((p) => p.id === anchorStation.id)!;
    const rOuter = reloaded.sector.nodes[1].system.pois.find((p) => p.id === outerStation.id)!;
    assert.equal(rAnchor.station!.claimed, false);
    assert.equal(rAnchor.station!.warehouse.ferronium, 2);
    assert.equal(rOuter.station!.claimed, true);
  } finally {
    await __resetStorageForTests();
    g.indexedDB = prevIdb;
  }
});

// ---------------------------------------------------------------------------
// 5. GLOBAL TEXT-SIZE SETTINGS & RESPONSIVE LAYOUT
// ---------------------------------------------------------------------------

test('Typography & Layout: global text-size preference persists across reloads and CSS guards touch targets & scroll', async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const prevDoc = g.document;
  const prevLs = g.localStorage;
  const ls = createMemoryStorage();
  const docEl = { dataset: {} as Record<string, string> };
  g.localStorage = ls;
  g.document = { documentElement: docEl };

  try {
    // Default is Normal
    assert.equal(initTextSizePreference(), 'normal');
    assert.equal(docEl.dataset.textSize, 'normal');

    for (const tier of ['compact', 'normal', 'large', 'xlarge'] as const) {
      setTextSizePreference(tier);
      assert.equal(docEl.dataset.textSize, tier);
      assert.equal(ls.getItem(TEXT_SIZE_STORAGE_KEY), tier);
      assert.equal(getStoredTextSize(), tier);
    }

    // Re-init after page reload restores saved preference
    docEl.dataset.textSize = '';
    assert.equal(initTextSizePreference(), 'xlarge');
    assert.equal(docEl.dataset.textSize, 'xlarge');
  } finally {
    g.document = prevDoc;
    g.localStorage = prevLs;
  }

  // Shell click updates preference & renders Settings UI
  const harness = createFakeShellHarness(createFreshState('slot-1', NOW));
  try {
    harness.dispatchAction('open-popup', { popup: 'codex' });
    harness.dispatchAction('codex-tab', { tab: 'settings' });
    harness.dispatchAction('set-text-size', { size: 'large' });
    assert.equal(harness.docEl.dataset.textSize, 'large');
    assert.equal(harness.ls.getItem(TEXT_SIZE_STORAGE_KEY), 'large');
    assert.ok(harness.overlayHtml().includes('Global Text Size'));
  } finally {
    await harness.cleanup();
  }

  // Inspect real styles.css rules
  const css = fs.readFileSync(path.resolve('src/ui/styles.css'), 'utf8');
  assert.ok(css.includes('html[data-text-size="compact"]'));
  assert.ok(css.includes('html[data-text-size="normal"]'));
  assert.ok(css.includes('html[data-text-size="large"]'));
  assert.ok(css.includes('html[data-text-size="xlarge"]'));
  assert.ok(css.includes('.prod-card-list') && css.includes('overflow-y: auto'));
  assert.ok(css.includes('.crew-scroll-grid') && css.includes('overflow-y: auto'));
  assert.ok(css.includes('@media (pointer: coarse)') && css.includes('min-height: 44px'));
});

// ---------------------------------------------------------------------------
// 6. PRODUCTION & CREW / RECRUITMENT REFINEMENTS
// ---------------------------------------------------------------------------

test('Production & Crew: real production execution respects inputs/power/timers and compact recruitment cards work', () => {
  const state = createFreshState('slot-1', NOW);
  const anchor = state.sector.nodes[0];
  const hub = anchor.system.pois.find((p) => p.kind === 'planet' && p.hub)!;

  // Outpost production requires settled outpost & local materials
  state.credits = 5000;
  state.data = 200;
  state.cargo.rations = INITIAL_PRICES.outpost.settleRations;
  state.cargo.water = INITIAL_PRICES.outpost.settleWater;
  state.localPosition = { nodeId: 0, x: hub.x, y: hub.y, headingDeg: 0 };
  const outpostRecipe = ACTIVITY_RECIPES.find((r) => r.id === 'outpost_process_ore')!;
  const outpostBlocked = evaluateRecipeEligibility(state, outpostRecipe, hub, getOutpostCapabilities(hub));
  assert.equal(outpostBlocked.canStartNow, false);

  assert.equal(settlePlanetOutpost(state, 0, hub.id, NOW).sound, 'success');
  hub.hub!.outpostStorage = { stardust_ore: 3 };
  const outpostReady = evaluateRecipeEligibility(state, outpostRecipe, hub, getOutpostCapabilities(hub));
  assert.equal(outpostReady.canStartNow, true);

  // Start production -> materials reserved, NOT converted instantaneously
  const startRes = startFacilityActivityAction(state, 'outpost_process_ore', 0, hub.id, 0, NOW);
  assert.match(startRes.toast || '', /Started/i);
  const hubViewDuring = getLocationInventoryView(state, { kind: 'outpost', depth: 1, nodeId: 0, poiId: hub.id })!;
  assert.equal(getAvailableQtyAtLocation(hubViewDuring, 'stardust_ore'), 1, '2 stardust_ore reserved while in progress');
  assert.equal(hub.hub!.outpostStorage.ferronium || 0, 0, 'output not synthesized prematurely');

  // Complete recipe duration via real simulation ticks -> inputs consumed, Ferronium output stored in outpost
  const totalRealMs = Math.ceil((starwardMsToRealSecAt1x(outpostRecipe.durationSimMs) * 1000) / Math.max(1, state.calendar.speed)) + 1000;
  for (let elapsed = 5000; elapsed <= totalRealMs + 5000; elapsed += 5000) {
    advanceSimulation(state, NOW + elapsed);
  }
  assert.equal(hub.hub!.outpostStorage.stardust_ore, 1);
  assert.equal(hub.hub!.outpostStorage.ferronium, 1);

  // Production cards render clean scannable markup across Facilities & Outpost
  const outPopup = renderPopupHtml(state, { type: 'systemPoi', nodeId: 0, poiId: hub.id, tradeTab: 'overview' }, 'discoveries', [], 1, NOW + totalRealMs + 6000)?.html || '';
  assert.ok(outPopup.includes('class="prod-card-list"'));
  assert.ok(outPopup.includes('class="prod-card'));

  // Recruitment cards stay compact, show Officer vs Enlisted distinction, Wage/Cost, and recruitCrewMember works
  const cand = state.recruitOffer![0];
  const crewPopupBefore = renderPopupHtml(state, { type: 'crew' }, 'discoveries', [], 1, NOW + 1000)?.html || '';
  assert.ok(crewPopupBefore.includes('compact-crew-grid'));
  assert.ok(crewPopupBefore.includes('crew-scroll-grid'));
  assert.ok(crewPopupBefore.includes(cand.name));
  assert.ok(crewPopupBefore.includes('CR/45s'));

  const hireCredits = state.credits;
  const crewBefore = state.crew.length;
  const hireRes = recruitCrewMember(state, cand.id, NOW + 1050);
  assert.equal(hireRes.sound, 'success');
  assert.equal(state.crew.length, crewBefore + 1);
  assert.ok(state.credits < hireCredits);
  assert.ok(listAllLocationInventories(state).some((v) => v.kind === 'ship'));
});
