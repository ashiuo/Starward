/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceSimulation,
  buyHubGood,
  cancelLocalFlight,
  dispatchCrewMission,
  dockAtStation,
  exploreCelestialBody,
  flyToSystemCoordinates,
  launchProbeMission,
  launchSystemPoiMission,
  sellHubGood,
  settlePlanetOutpost,
  undockFromStation,
  warpToSystem,
} from '../src/scripts/engine';
import {
  SYSTEM_MAX_X,
  SYSTEM_MAX_Y,
  SYSTEM_MIN_X,
  SYSTEM_MIN_Y,
  createFreshState,
  dehydrateState,
  evaluateMarketAccess,
  getFlagshipLocalPosition,
  hydrateState,
  validateSystemCoordinates,
} from '../src/scripts/state';
import { ensureNodeSystem } from '../src/scripts/procedural';
import { renderContextDrawerHtml } from '../src/ui/panels';
import { renderPopupHtml } from '../src/ui/popups';
import { StarwardShell } from '../src/ui/shell';
import { renderStarMap } from '../src/ui/starMap';
import type { LocalFlightState } from '../src/scripts/types';

const NOW = 1_700_000_000_000;

test('Probe and crew missions capture authoritative flagship origin, scale distance, render origin SVG, and preserve across saves', () => {
  const stateA = createFreshState('slot-1', NOW);
  const stateB = createFreshState('slot-1', NOW);
  const anchor = stateA.sector.nodes[0];
  const targetPlanet = anchor.system.pois.find((p) => p.kind === 'planet')!;

  // Position A: right near the target vs Position B: opposite corner of system
  const nearX = Math.max(SYSTEM_MIN_X, Math.min(SYSTEM_MAX_X, targetPlanet.x + 30));
  const nearY = Math.max(SYSTEM_MIN_Y, Math.min(SYSTEM_MAX_Y, targetPlanet.y));
  const farX = targetPlanet.x > 450 ? 60 : 840;
  const farY = targetPlanet.y > 260 ? 50 : 470;

  stateA.localPosition = { nodeId: 0, x: nearX, y: nearY, headingDeg: 0 };
  stateB.localPosition = { nodeId: 0, x: farX, y: farY, headingDeg: 0 };

  const nearProbe = launchSystemPoiMission(stateA, 0, targetPlanet.id, 'probe', null, NOW);
  const farProbe = launchSystemPoiMission(stateB, 0, targetPlanet.id, 'probe', null, NOW);
  assert.equal(nearProbe.sound, 'launch');
  assert.equal(farProbe.sound, 'launch');

  const missionA = stateA.missions[0];
  const missionB = stateB.missions[0];
  assert.equal(missionA.originX, nearX);
  assert.equal(missionA.originY, nearY);
  assert.equal(missionA.originNodeId, 0);
  assert.equal(missionB.originX, farX);
  assert.equal(missionB.originY, farY);
  assert.equal(missionB.originNodeId, 0);
  assert.ok(
    missionB.endTime - missionB.startTime > missionA.endTime - missionA.startTime,
    'Farther launch position must produce longer probe travel duration',
  );

  // SVG renders craft trajectory from authoritative originX/originY (not hardcoded 450,260 center)
  const svgB = renderStarMap(stateB, 0, NOW + 50, 0, 1, false);
  assert.ok(svgB.includes(`data-ax="${farX}"`));
  assert.ok(svgB.includes(`data-ay="${farY}"`));

  // Save/load preserves origin fields and resolves at target cleanly
  const savedB = dehydrateState(stateB);
  const loadedB = hydrateState(savedB);
  assert.equal(loadedB.missions.length, 1);
  assert.equal(loadedB.missions[0].originX, farX);
  assert.equal(loadedB.missions[0].originY, farY);
  assert.equal(loadedB.missions[0].poiId, targetPlanet.id);

  // Legacy mission without originX/originY remains compatible on load & rendering
  const legacySaved = dehydrateState(stateB);
  delete (legacySaved.missions[0] as unknown as Record<string, unknown>).originX;
  delete (legacySaved.missions[0] as unknown as Record<string, unknown>).originY;
  delete (legacySaved.missions[0] as unknown as Record<string, unknown>).originNodeId;
  const legacyLoaded = hydrateState(legacySaved);
  assert.equal(legacyLoaded.missions[0].originX, undefined);
  const legacySvg = renderStarMap(legacyLoaded, 0, NOW + 50, 0, 1, false);
  assert.ok(legacySvg.includes('class="live-craft"'));

  // Mission arrival grants reward at target
  const arriveTime = loadedB.missions[0].endTime + 50;
  const dataBefore = loadedB.data;
  advanceSimulation(loadedB, arriveTime);
  assert.equal(loadedB.missions.length, 0);
  assert.ok(loadedB.data > dataBefore);

  // Crew dispatch (both local POI & sector remote node) captures origin coordinates
  const stateC = createFreshState('slot-1', NOW);
  const crewId = stateC.crew[0].id;
  stateC.localPosition = { nodeId: 0, x: 180, y: 140, headingDeg: 0 };
  const localCrewOut = launchSystemPoiMission(stateC, 0, targetPlanet.id, 'crew', crewId, NOW);
  assert.equal(localCrewOut.sound, 'launch');
  assert.equal(stateC.missions[0].originX, 180);
  assert.equal(stateC.missions[0].originY, 140);

  // Sector-level probe & crew dispatch from mid-warp sector position
  const remoteNode = stateC.sector.nodes[1];
  remoteNode.revealed = true;
  stateC.shipTravel = {
    scope: 'sector',
    fromNodeId: 0,
    toNodeId: 1,
    fromX: anchor.x,
    fromY: anchor.y,
    toX: remoteNode.x,
    toY: remoteNode.y,
    elapsedMs: 1000,
    durationMs: 4000,
    headingDeg: 0,
  };
  const sectorProbe = launchProbeMission(stateC, remoteNode.id, NOW);
  assert.equal(sectorProbe.sound, 'launch');
  const secMission = stateC.missions[stateC.missions.length - 1];
  assert.ok(secMission.originX !== undefined && secMission.originY !== undefined);
  const sectorSvg = renderStarMap(stateC, null, NOW + 50, 0, 1, false);
  assert.ok(sectorSvg.includes(`data-ax="${secMission.originX!}"`));

  // Idle crew member dispatch on another revealed sector node
  const remoteNode2 = stateC.sector.nodes[2];
  remoteNode2.revealed = true;
  stateC.crew.push({
    ...stateC.crew[0],
    id: 'crew-sec',
    name: 'Kael',
    assignment: { kind: 'ship' },
  });
  const secCrew = dispatchCrewMission(stateC, remoteNode2.id, 'crew-sec', NOW);
  assert.equal(secCrew.sound, 'launch');
  assert.ok(stateC.missions[stateC.missions.length - 1].originX !== undefined);
});

test('Free navigation: arbitrary coordinates, movement, arrival, rerouting, cancel/stop, invalid rejections, and no nearest-POI hijack', () => {
  const state = createFreshState('slot-1', NOW);
  const home = state.sector.nodes[0];
  const station = home.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const planet = home.system.pois.find((p) => p.kind === 'planet')!;

  // 1) Open-space selection never includes "Inspect Nearest" and surfaces target coords cleanly
  const emptySystemDrawer = renderContextDrawerHtml(
    state,
    { kind: 'empty', nodeId: 0, worldX: 210, worldY: 165 },
    NOW,
    0,
  );
  assert.equal(emptySystemDrawer.includes('Inspect Nearest'), false);
  assert.ok(emptySystemDrawer.includes('210, 165'));
  assert.ok(emptySystemDrawer.includes('data-action="fly-coords"'));

  const emptySectorDrawer = renderContextDrawerHtml(state, { kind: 'empty', worldX: 210, worldY: 165 }, NOW, null);
  assert.equal(emptySectorDrawer.includes('Inspect Nearest'), false);

  const systemSvgPreview = renderStarMap(
    state,
    0,
    NOW,
    0,
    1,
    false,
    { kind: 'empty', nodeId: 0, worldX: 210, worldY: 165 },
  );
  assert.ok(systemSvgPreview.includes('data-coord-reticle="true"'));
  assert.ok(systemSvgPreview.includes('210, 165'));

  // 2) Invalid coordinates are rejected cleanly with clear messages
  assert.equal(validateSystemCoordinates(NaN, 200).valid, false);
  assert.equal(validateSystemCoordinates(SYSTEM_MIN_X - 10, 200).valid, false);
  assert.equal(validateSystemCoordinates(200, SYSTEM_MAX_Y + 10).valid, false);

  const badOut = flyToSystemCoordinates(state, 0, SYSTEM_MIN_X - 10, 200, NOW);
  assert.equal(badOut.sound, 'warn');
  assert.match(badOut.toast || '', /outside system bounds/i);
  assert.equal(state.localFlight, null);

  const unchartedOut = flyToSystemCoordinates(state, 1, 200, 200, NOW);
  assert.equal(unchartedOut.sound, 'warn');
  assert.match(unchartedOut.toast || '', /uncharted/i);
  state.sector.nodes[1].revealed = true;
  state.sector.nodes[1].entered = true;
  const remoteOut = flyToSystemCoordinates(state, 1, 200, 200, NOW);
  assert.equal(remoteOut.sound, 'warn');
  assert.match(remoteOut.toast || '', /Warp your Flagship/i);

  // Unpowered engines reject coordinate flight
  const prevReason = state.powerNetwork!.reactor.offlineReason;
  const prevReserve = state.powerNetwork!.reserve.current;
  state.powerNetwork!.reactor.offlineReason = 'critical_damage';
  state.powerNetwork!.reserve.current = 0;
  const noPwrOut = flyToSystemCoordinates(state, 0, 210, 165, NOW);
  assert.equal(noPwrOut.sound, 'warn');
  assert.match(noPwrOut.toast || '', /Engine|Power/i);
  state.powerNetwork!.reactor.offlineReason = prevReason;
  state.powerNetwork!.reserve.current = prevReserve;

  // 3) Plot valid coordinate course, verify continuous movement & exact arrival
  state.localPosition = { nodeId: 0, x: 450, y: 260, headingDeg: 0 };
  const plotOut = flyToSystemCoordinates(state, 0, 210, 165, NOW);
  assert.equal(plotOut.sound, 'launch');
  const flight1 = state.localFlight as LocalFlightState | null;
  assert.ok(flight1);
  assert.equal(flight1.targetPoiId, null);
  assert.equal(flight1.toX, 210);
  assert.equal(flight1.toY, 165);

  const halfAt = NOW + Math.round(flight1.durationMs * 0.5);
  advanceSimulation(state, halfAt);
  assert.ok(state.localFlight, 'Flight should still be active halfway');
  const midPos = getFlagshipLocalPosition(state);
  assert.ok(midPos.x < 450 && midPos.x > 210);
  assert.ok(midPos.y < 260 && midPos.y > 165);

  // 4) Mid-flight reroute to another coordinate starts from current position
  const rerouteOut = flyToSystemCoordinates(state, 0, 740, 390, halfAt);
  assert.equal(rerouteOut.sound, 'launch');
  const flight2 = state.localFlight as LocalFlightState | null;
  assert.ok(flight2);
  assert.ok(Math.abs(flight2.fromX - midPos.x) < 1);
  assert.ok(Math.abs(flight2.fromY - midPos.y) < 1);
  assert.equal(flight2.toX, 740);
  assert.equal(flight2.toY, 390);

  // 5) Cancel/stop holds ship at current mid-flight coordinates
  const cancelAt = halfAt + Math.round(flight2.durationMs * 0.4);
  advanceSimulation(state, cancelAt);
  const posAtCancel = getFlagshipLocalPosition(state);
  const cancelOut = cancelLocalFlight(state, cancelAt);
  assert.equal(cancelOut.sound, 'click');
  assert.equal(state.localFlight, null);
  assert.ok(Math.abs(state.localPosition!.x - posAtCancel.x) < 0.2);
  assert.ok(Math.abs(state.localPosition!.y - posAtCancel.y) < 0.2);

  // 6) Complete flight to exact coordinate
  const finishPlot = flyToSystemCoordinates(state, 0, 680, 140, cancelAt + 20);
  assert.equal(finishPlot.sound, 'launch');
  const flight3 = state.localFlight as LocalFlightState | null;
  assert.ok(flight3);
  const arriveTime = cancelAt + 20 + flight3.durationMs + 50;
  advanceSimulation(state, arriveTime);
  assert.equal(state.localFlight, null);
  assert.equal(state.localPosition!.x, 680);
  assert.equal(state.localPosition!.y, 140);

  // 7) Save/load preserves in-progress coordinate flight (targetPoiId: null)
  flyToSystemCoordinates(state, 0, 260, 410, arriveTime + 10);
  const saved = dehydrateState(state);
  const loaded = hydrateState(saved);
  assert.ok(loaded.localFlight);
  assert.equal(loaded.localFlight.targetPoiId, null);
  assert.equal(loaded.localFlight.toX, 260);
  assert.equal(loaded.localFlight.toY, 410);

  // 8) Flying via coordinates near station/planet does NOT bypass docking or approach/survey gates
  let cursor = arriveTime + 20;
  const nearStationX = Math.max(SYSTEM_MIN_X, Math.min(SYSTEM_MAX_X, station.x + 12));
  const nearStationY = Math.max(SYSTEM_MIN_Y, Math.min(SYSTEM_MAX_Y, station.y));
  flyToSystemCoordinates(state, 0, nearStationX, nearStationY, cursor);
  const flight4 = state.localFlight as LocalFlightState | null;
  assert.ok(flight4);
  cursor += flight4.durationMs + 100;
  advanceSimulation(state, cursor);
  assert.equal(state.dockedStation, null, 'Flying near station coords must not auto-dock');
  assert.match(buyHubGood(state, 0, station.id, 'rations', 1, cursor + 10).toast || '', /Dock at/i);
  assert.equal(dockAtStation(state, 0, station.id, cursor + 20).sound, 'success');
  assert.match(
    flyToSystemCoordinates(state, 0, 400, 300, cursor + 30).toast || '',
    /Undock/i,
    'Must undock before coordinate flight',
  );
  undockFromStation(state, cursor + 40);

  // Far coordinates do not satisfy planetary approach even after flight ends
  const farFromPlanetX = planet.x > 450 ? 80 : 820;
  const farFromPlanetY = planet.y > 260 ? 60 : 460;
  cursor += 50;
  flyToSystemCoordinates(state, 0, farFromPlanetX, farFromPlanetY, cursor);
  const flight5 = state.localFlight as LocalFlightState | null;
  assert.ok(flight5);
  cursor += flight5.durationMs + 100;
  advanceSimulation(state, cursor);
  assert.equal(state.localFlight, null);
  assert.match(exploreCelestialBody(state, 0, planet.id, cursor + 10).toast || '', /approach range/i);
});

test('StarwardShell keeps open-space selection and preserves invalid-coordinate selection without nearest-POI fallback', () => {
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
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
    contains: () => true,
  });
  const mapEl = {
    ...makeEl(),
    contains: () => true,
    querySelector: (sel: string) =>
      sel === '.map-svg'
        ? {
            dataset: { baseW: '900', baseH: '520' },
            style: { setProperty() {} },
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 520 }),
            setAttribute() {},
          }
        : makeEl(),
    querySelectorAll: () => [],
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
    querySelector: (sel: string) => (sel === '#map-stage' ? mapEl : makeEl()),
    querySelectorAll: () => [],
  };
  const store = new Map<string, string>();
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
  };
  g.document = {
    querySelector: () => null,
    getElementById: () => null,
    addEventListener() {},
    removeEventListener() {},
  };
  g.window = {
    history: { state: null, replaceState() {}, pushState() {}, back() {} },
    location: { search: '' },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    setInterval: () => 1,
    clearInterval() {},
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
  };

  try {
    const state = createFreshState('slot-1', NOW);
    const shell = new StarwardShell(state);
    shell.mount(fakeRoot as unknown as HTMLElement);
    const rootClick = [...(rootListeners.get('click') || [])][0];
    const trigger = (action: string, extra: Record<string, string> = {}) => ({
      target: {
        classList: { contains: () => false },
        closest: (sel: string) => (sel === '[data-action]' ? { dataset: { action, ...extra } } : null),
      },
      clientX: 100,
      clientY: 100,
    });

    // Enter Anchor system
    rootClick(trigger('enter-system', { node: '0' }));
    assert.equal(shell.getUIState().kind, 'none');

    // Click open space directly on SVG at (310, 190) -> must select exact open-space coords in system 0
    rootClick({
      target: {
        classList: { contains: () => false },
        closest: () => null,
      },
      clientX: 310,
      clientY: 190,
    });
    const afterMapClick = shell.getUIState();
    assert.equal(afterMapClick.kind, 'contextual');
    if (afterMapClick.kind === 'contextual') {
      assert.equal(afterMapClick.selection?.kind, 'empty');
      if (afterMapClick.selection?.kind === 'empty') {
        assert.equal(afterMapClick.selection.nodeId, 0);
        assert.equal(afterMapClick.selection.worldX, 310);
        assert.equal(afterMapClick.selection.worldY, 190);
      }
    }

    // Invalid fly-coords click does NOT clear selection or redirect
    rootClick(trigger('fly-coords', { node: '0', x: '2', y: '190' }));
    assert.equal(shell.getState().localFlight, null);
    const afterBadFly = shell.getUIState();
    assert.equal(afterBadFly.kind, 'contextual');
    if (afterBadFly.kind === 'contextual') {
      assert.equal(afterBadFly.selection?.kind, 'empty');
    }

    // Valid fly-coords plots local course
    rootClick(trigger('fly-coords', { node: '0', x: '310', y: '190' }));
    assert.equal(shell.getState().localFlight?.toX, 310);
    assert.equal(shell.getState().localFlight?.toY, 190);
    assert.equal(shell.getState().localFlight?.targetPoiId, null);

    // Cancel course stops ship
    rootClick(trigger('cancel-local-flight'));
    assert.equal(shell.getState().localFlight, null);

    // inspect-space inside system keeps system view and selects local coords
    rootClick(trigger('inspect-space'));
    const afterInspect = shell.getUIState();
    assert.equal(afterInspect.kind, 'contextual');
    if (afterInspect.kind === 'contextual') {
      assert.equal(afterInspect.selection?.kind, 'empty');
      if (afterInspect.selection?.kind === 'empty') {
        assert.equal(afterInspect.selection.nodeId, 0);
      }
    }

    shell.destroy();
  } finally {
    g.window = origWin;
    g.document = origDoc;
    g.localStorage = origLocalStorage;
  }
});

test('Exploration-gated planetary markets enforce all 7 states consistently in engine and UI', () => {
  const state = createFreshState('slot-1', NOW);
  const home = state.sector.nodes[0];
  const hubPlanet = home.system.pois.find((p) => p.kind === 'planet' && Boolean(p.hub))!;
  const barrenPlanet = home.system.pois.find((p) => p.kind === 'planet' && !p.hub)!;
  const asteroids = home.system.pois.find((p) => p.kind === 'asteroids')!;
  const station = home.system.pois.find((p) => p.kind === 'base' && Boolean(p.station))!;

  state.credits = 10_000;
  state.cargo = { rations: 5, water: 5, ferronium: 5 };

  // 1) Initial unsurveyed hub planet does NOT spoil or expose market
  assert.equal(hubPlanet.explored, false);
  assert.equal(hubPlanet.installationsRevealed, false);
  assert.equal(hubPlanet.commercialFacilityDiscovered, false);
  assert.equal(hubPlanet.hasCommercialInfrastructure, true);

  // Move right onto hubPlanet coordinates to verify proximity alone cannot bypass survey
  state.localPosition = { nodeId: 0, x: hubPlanet.x, y: hubPlanet.y, headingDeg: 0 };
  state.currentPoiId = hubPlanet.id;

  const unsurveyedAccess = evaluateMarketAccess(state, 0, hubPlanet.id);
  assert.equal(unsurveyedAccess.allowed, false);
  assert.equal(unsurveyedAccess.bodySurveyed, false);
  assert.equal(unsurveyedAccess.commercialFacilityDiscovered, false);

  const unsurveyedBuy = buyHubGood(state, 0, hubPlanet.id, 'water', 1, NOW);
  const unsurveyedSell = sellHubGood(state, 0, hubPlanet.id, 'rations', 1, NOW);
  assert.equal(unsurveyedBuy.sound, 'warn');
  assert.equal(unsurveyedSell.sound, 'warn');
  assert.match(unsurveyedBuy.toast || '', /Survey/i);

  const unsurveyedDrawer = renderContextDrawerHtml(state, { kind: 'poi', nodeId: 0, poiId: hubPlanet.id }, NOW, 0);
  assert.equal(unsurveyedDrawer.includes('Commercial Market'), false);
  assert.equal(unsurveyedDrawer.includes('Open Market'), false);
  const unsurveyedPopup = renderPopupHtml(
    state,
    { type: 'systemPoi', nodeId: 0, poiId: hubPlanet.id, tradeTab: 'trade' },
    'discoveries',
    [],
    1,
    NOW,
  );
  assert.equal(unsurveyedPopup?.html.includes('data-action="buy-good"'), false);
  assert.equal(unsurveyedPopup?.html.includes('data-action="sell-good"'), false);
  const unsurveyedSvg = renderStarMap(state, 0, NOW, 0, 1, true);
  assert.equal(unsurveyedSvg.includes(`${hubPlanet.hub!.archetype} Hub`), false);

  // 2) Surveying a non-commercial planet never creates a market
  if (barrenPlanet) {
    state.localPosition = { nodeId: 0, x: barrenPlanet.x, y: barrenPlanet.y, headingDeg: 0 };
    const barrenSurvey = exploreCelestialBody(state, 0, barrenPlanet.id, NOW + 10);
    assert.equal(barrenSurvey.sound, 'success');
    assert.equal(barrenPlanet.explored, true);
    assert.equal(barrenPlanet.commercialFacilityDiscovered, false);
    assert.equal(barrenPlanet.hub, undefined);
    const barrenAccess = evaluateMarketAccess(state, 0, barrenPlanet.id);
    assert.equal(barrenAccess.marketExists, false);
    assert.equal(buyHubGood(state, 0, barrenPlanet.id, 'water', 1, NOW + 20).sound, 'warn');
    assert.equal(sellHubGood(state, 0, barrenPlanet.id, 'rations', 1, NOW + 20).sound, 'warn');
  }

  // 3) Asteroid belt / mining site has no market
  state.localPosition = { nodeId: 0, x: asteroids.x, y: asteroids.y, headingDeg: 0 };
  assert.equal(evaluateMarketAccess(state, 0, asteroids.id).marketExists, false);
  assert.equal(buyHubGood(state, 0, asteroids.id, 'ferronium', 1, NOW + 30).sound, 'warn');

  // 4) Survey hubPlanet -> reveals pre-existing commercial facility without creating stock out of thin air
  state.localPosition = { nodeId: 0, x: hubPlanet.x, y: hubPlanet.y, headingDeg: 0 };
  const stockBeforeSurvey = { ...hubPlanet.hub!.market.stock };
  const surveyHub = exploreCelestialBody(state, 0, hubPlanet.id, NOW + 40);
  assert.equal(surveyHub.sound, 'success');
  assert.equal(hubPlanet.explored, true);
  assert.equal(hubPlanet.installationsRevealed, true);
  assert.equal(hubPlanet.commercialFacilityDiscovered, true);
  assert.deepEqual(hubPlanet.hub!.market.stock, stockBeforeSurvey);
  assert.equal(evaluateMarketAccess(state, 0, hubPlanet.id).allowed, true);

  // Outpost settlement also requires discovery & approach, and settling an outpost never conjures a new hub on barren planets
  assert.equal(settlePlanetOutpost(state, 0, hubPlanet.id, NOW + 50).sound, 'success');

  // 5) Out-of-range discovered hub rejects both buy & sell and disables UI buttons
  state.localPosition = {
    nodeId: 0,
    x: hubPlanet.x > 450 ? 60 : 840,
    y: hubPlanet.y > 260 ? 60 : 460,
    headingDeg: 0,
  };
  const farAccess = evaluateMarketAccess(state, 0, hubPlanet.id);
  assert.equal(farAccess.commercialFacilityDiscovered, true);
  assert.equal(farAccess.physicallyAccessible, false);
  assert.equal(farAccess.allowed, false);
  assert.match(buyHubGood(state, 0, hubPlanet.id, 'water', 1, NOW + 60).toast || '', /approach range/i);
  assert.match(sellHubGood(state, 0, hubPlanet.id, 'rations', 1, NOW + 60).toast || '', /approach range/i);
  const farPopup = renderPopupHtml(
    state,
    { type: 'systemPoi', nodeId: 0, poiId: hubPlanet.id, tradeTab: 'trade' },
    'discoveries',
    [],
    1,
    NOW,
  );
  assert.match(farPopup?.html || '', /data-action="buy-good"[^>]*disabled/);

  // 6) Faction embargo & buyer creditReserve liquidity enforced identically in engine & UI
  state.localPosition = { nodeId: 0, x: hubPlanet.x, y: hubPlanet.y, headingDeg: 0 };
  hubPlanet.hub!.market.creditReserve = 5;
  const lowLiquiditySell = sellHubGood(state, 0, hubPlanet.id, 'rations', 1, NOW + 70);
  assert.equal(lowLiquiditySell.sound, 'warn');
  assert.match(lowLiquiditySell.toast || '', /credit reserve/i);

  hubPlanet.hub!.market.creditReserve = 2000;
  state.reputation[hubPlanet.hub!.faction] = -50;
  assert.equal(evaluateMarketAccess(state, 0, hubPlanet.id).tradePermitted, false);
  assert.match(buyHubGood(state, 0, hubPlanet.id, 'water', 1, NOW + 80).toast || '', /embargo/i);
  assert.match(sellHubGood(state, 0, hubPlanet.id, 'rations', 1, NOW + 80).toast || '', /embargo/i);
  state.reputation[hubPlanet.hub!.faction] = 0;

  // Successful trade deducts/adds market reserve properly
  const resBefore = hubPlanet.hub!.market.creditReserve!;
  const sellOk = sellHubGood(state, 0, hubPlanet.id, 'rations', 1, NOW + 90);
  assert.equal(sellOk.sound, 'success');
  assert.ok(hubPlanet.hub!.market.creditReserve! < resBefore);

  // 7) Station market requires actual docking
  state.localPosition = { nodeId: 0, x: station.x, y: station.y, headingDeg: 0 };
  assert.equal(evaluateMarketAccess(state, 0, station.id).allowed, false);
  assert.match(buyHubGood(state, 0, station.id, 'rations', 1, NOW + 100).toast || '', /Dock at/i);
  assert.equal(dockAtStation(state, 0, station.id, NOW + 110).sound, 'success');
  assert.equal(evaluateMarketAccess(state, 0, station.id).allowed, true);
});

test('Save compatibility: Task 02 discovery flags round-trip & pre-Task-02 legacy v3 saves preserve entered hub markets and stock', () => {
  // A) Fresh Task 02 save preserves undiscovered hub state and discovered hub state + creditReserve
  const state = createFreshState('slot-1', NOW);
  const remoteNode = state.sector.nodes[1];
  ensureNodeSystem(remoteNode, state.sector.depth, state.sector.seed);
  remoteNode.revealed = true;
  remoteNode.entered = true;

  const anchorHub = state.sector.nodes[0].system.pois.find((p) => p.kind === 'planet' && p.hub)!;
  const remoteHub = remoteNode.system.pois.find((p) => p.kind === 'planet' && p.hub)!;

  // Survey Anchor hub only; leave remoteHub unsurveyed
  state.localPosition = { nodeId: 0, x: anchorHub.x, y: anchorHub.y, headingDeg: 0 };
  exploreCelestialBody(state, 0, anchorHub.id, NOW + 10);
  anchorHub.hub!.market.creditReserve = 777;
  anchorHub.hub!.market.stock.water = 9.5;

  const saved = dehydrateState(state);
  assert.equal(saved.currentSector.marketDiscoveryModel, 2);
  const loaded = hydrateState(saved);

  const loadedAnchorHub = loaded.sector.nodes[0].system.pois.find((p) => p.id === anchorHub.id)!;
  const loadedRemoteHub = loaded.sector.nodes[1].system.pois.find((p) => p.id === remoteHub.id)!;
  assert.equal(loadedAnchorHub.commercialFacilityDiscovered, true);
  assert.equal(loadedAnchorHub.hub!.market.creditReserve, 777);
  assert.equal(loadedAnchorHub.hub!.market.stock.water, 9.5);
  assert.equal(loadedRemoteHub.explored, false);
  assert.equal(loadedRemoteHub.commercialFacilityDiscovered, false);

  // B) Pre-Task-02 legacy v3 save (no marketDiscoveryModel) preserves previously entered hubs & market stock
  const legacySaved = dehydrateState(state);
  delete legacySaved.currentSector.marketDiscoveryModel;
  delete legacySaved.currentSector.nodeDeltas[1].poiDeltas[remoteHub.id];
  // Simulate pre-Task-02 save that stored marketStock without new discovery flags
  legacySaved.currentSector.nodeDeltas[1].poiDeltas[remoteHub.id] = {
    marketStock: { rations: 14, water: 11 },
  };
  const legacyLoaded = hydrateState(legacySaved);
  const legacyAnchorHub = legacyLoaded.sector.nodes[0].system.pois.find((p) => p.id === anchorHub.id)!;
  const legacyRemoteHub = legacyLoaded.sector.nodes[1].system.pois.find((p) => p.id === remoteHub.id)!;
  assert.equal(legacyAnchorHub.commercialFacilityDiscovered, true);
  assert.equal(legacyRemoteHub.commercialFacilityDiscovered, true);
  assert.equal(legacyRemoteHub.hub!.market.stock.rations, 14);
  assert.equal(legacyRemoteHub.hub!.market.stock.water, 11);
});

test('Absolute No-Orbit Rule: planets, moons, stations, and asteroid belts remain at fixed coordinates over time', () => {
  const state = createFreshState('slot-1', NOW);
  const anchor = state.sector.nodes[0];
  const beforeCoords = anchor.system.pois.map((p) => ({ id: p.id, x: p.x, y: p.y }));

  // Advance simulation by 24 hours across multiple steps
  let cursor = NOW;
  for (let i = 0; i < 24; i++) {
    cursor += 3_600_000;
    advanceSimulation(state, cursor);
  }
  const afterCoords = anchor.system.pois.map((p) => ({ id: p.id, x: p.x, y: p.y }));
  assert.deepEqual(afterCoords, beforeCoords);

  // Verify warp & save/load keep exact coordinates
  const remote = state.sector.nodes[1];
  remote.revealed = true;
  ensureNodeSystem(remote, state.sector.depth, state.sector.seed);
  const remoteBefore = remote.system.pois.map((p) => ({ id: p.id, x: p.x, y: p.y }));
  warpToSystem(state, remote.id, cursor + 10);
  advanceSimulation(state, cursor + 30_000);
  const remoteAfter = state.sector.nodes[1].system.pois.map((p) => ({ id: p.id, x: p.x, y: p.y }));
  assert.deepEqual(remoteAfter, remoteBefore);
});
