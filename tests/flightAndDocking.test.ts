/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIVITY_RECIPES, evaluateRecipeEligibility } from '../src/scripts/activities';
import {
  acceptFactionContract,
  advanceSimulation,
  applyOfflineProgress,
  buyHubGood,
  claimSystemStation,
  depositWarehouseGood,
  dockAtStation,
  exploreCelestialBody,
  flyToSystemPoi,
  launchSystemPoiMission,
  quickCollectSmallPoi,
  refineMineralAtStation,
  refreshFactionContracts,
  sellHubGood,
  settlePlanetOutpost,
  startCardRun,
  startFacilityActivityAction,
  transferCargoBetweenLocationsAction,
  undockFromStation,
  upgradeSystemStation,
  warpToNeighborSector,
  warpToSystem,
  withdrawWarehouseGood,
} from '../src/scripts/engine';
import { getLocationInventoryView } from '../src/scripts/logistics';
import {
  createFreshState,
  dehydrateSector,
  dehydrateState,
  getDistanceToPoi,
  getFlagshipLocalPosition,
  getPoiApproachRangePx,
  getPoiDockingRangePx,
  getStationMoorPosition,
  getStationUndockPosition,
  hydrateState,
  isDockedAt,
  isWithinApproachRange,
  isWithinDockingRange,
} from '../src/scripts/state';
import { loadSlot, saveSlot } from '../src/scripts/storage';
import type { CompactSavePayload, SystemPoi } from '../src/scripts/types';
import { renderHudBar } from '../src/ui/hud';
import { renderContextDrawerHtml } from '../src/ui/panels';
import { renderPopupHtml } from '../src/ui/popups';
import { renderStarMap } from '../src/ui/starMap';

const NOW = 1_700_000_000_000;

function ensureFarPoi(
  pois: SystemPoi[],
  predicate: (p: SystemPoi) => boolean,
  fallbackPos = { x: 740, y: 390 },
): SystemPoi {
  const poi = pois.find(predicate);
  assert.ok(poi, 'Expected matching POI in starting system');
  return poi;
}

test('Authoritative local flight: start, invalid destination rejections, continuous progression, pause/speed, reroute without teleport, and arrival', () => {
  const state = createFreshState('slot-1', NOW);
  const home = state.sector.nodes[0];
  const station = ensureFarPoi(home.system.pois, (p) => p.kind === 'base' && Boolean(p.station));
  const planet = ensureFarPoi(home.system.pois, (p) => p.kind === 'planet' && !p.hub) ||
    ensureFarPoi(home.system.pois, (p) => p.kind === 'planet');
  const hub = ensureFarPoi(home.system.pois, (p) => p.kind === 'planet' && Boolean(p.hub));

  // Move target planet far enough from starting anchor orbital position so flight is meaningful
  planet.x = 760;
  planet.y = 400;
  hub.x = 180;
  hub.y = 140;

  // Starts undocked in orbital space next to Anchor Station
  assert.equal(state.dockedStation, null);
  assert.equal(isDockedAt(state, 0, station.id), false);
  assert.equal(isWithinDockingRange(state, 0, station.id), true);

  // Reject wrong system, consumed/missing POI, unpowered engines, docked state, and sector warp transit
  const remoteNode = state.sector.nodes[1];
  assert.equal(flyToSystemPoi(state, remoteNode.id, 'missing', NOW).sound, 'warn');
  assert.equal(flyToSystemPoi(state, 0, 'non-existent-poi', NOW).sound, 'warn');

  const consumedDeposit: SystemPoi = {
    id: 'consumed-dep',
    kind: 'deposit',
    persistent: false,
    name: 'Spent Cache',
    subtitle: 'Ore',
    description: 'Empty',
    orbitRadius: 120,
    angleDeg: 10,
    x: 200,
    y: 200,
    color: '#fff',
    size: 5,
    yieldMult: 1,
    dataBonus: 5,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: true,
  };
  home.system.pois.push(consumedDeposit);
  assert.equal(flyToSystemPoi(state, 0, consumedDeposit.id, NOW).sound, 'warn');

  // Unpowered engines reject flight
  state.powerNetwork.reactor.damagePct = 100;
  state.powerNetwork.reactor.offlineReason = 'critical_damage';
  state.powerNetwork.reserve.current = 0;
  assert.match(flyToSystemPoi(state, 0, planet.id, NOW).toast || '', /unpowered/i);
  state.powerNetwork.reactor.damagePct = 0;
  state.powerNetwork.reactor.offlineReason = 'none';
  state.powerNetwork.reserve.current = 120;

  // Launch orbital flight to distant planet
  const startPos = getFlagshipLocalPosition(state);
  assert.equal(isWithinApproachRange(state, 0, planet.id), false);
  const launchRes = flyToSystemPoi(state, 0, planet.id, NOW);
  assert.equal(launchRes.sound, 'launch');
  assert.ok(state.localFlight, 'localFlight must exist in authoritative simulation state');
  assert.equal(state.localFlight!.targetPoiId, planet.id);
  assert.equal(state.localFlight!.fromX, startPos.x);
  assert.equal(state.localFlight!.fromY, startPos.y);
  assert.equal(isWithinApproachRange(state, 0, planet.id), false, 'Starting flight must NOT teleport ship into approach range');

  // Already approaching same target returns benign notice without resetting progress
  const halfMs = Math.floor(state.localFlight!.durationMs * 0.5);
  advanceSimulation(state, NOW + halfMs);
  assert.ok(state.localFlight, 'Still flying at 50%');
  const midPos = getFlagshipLocalPosition(state);
  assert.ok(midPos.inFlight);
  assert.notEqual(midPos.x, startPos.x);
  assert.notEqual(midPos.x, state.localFlight!.toX);

  const duplicateFlight = flyToSystemPoi(state, 0, planet.id, NOW + halfMs + 10);
  assert.match(duplicateFlight.toast || '', /Already approaching/i);
  assert.equal(state.localFlight!.elapsedMs, halfMs);

  // Paused sim stops local orbital flight progress completely
  state.calendar.speed = 0;
  advanceSimulation(state, NOW + halfMs + 5_000);
  const pausedPos = getFlagshipLocalPosition(state);
  assert.equal(pausedPos.x, midPos.x);
  assert.equal(pausedPos.y, midPos.y);
  state.calendar.speed = 1;

  // High simulation speed (8x) scales local flight continuously (capped at 3x) rather than skipping straight to end on a tiny tick
  state.calendar.speed = 8;
  advanceSimulation(state, NOW + halfMs + 5_100);
  assert.ok(state.localFlight, '100ms at 8x (300ms local) should advance smoothly, not teleport instantaneously');
  const fastPos = getFlagshipLocalPosition(state);
  assert.ok(fastPos.x !== pausedPos.x || fastPos.y !== pausedPos.y);
  state.calendar.speed = 1;

  // Mid-flight reroute to Hub planet begins cleanly from exact current position (zero teleport)
  const rerouteRes = flyToSystemPoi(state, 0, hub.id, NOW + halfMs + 5_200);
  assert.match(rerouteRes.toast || '', /Rerouted local approach/i);
  assert.equal(state.localFlight!.targetPoiId, hub.id);
  assert.equal(state.localFlight!.fromX, fastPos.x);
  assert.equal(state.localFlight!.fromY, fastPos.y);

  // Complete arrival at Hub
  const doneAt = NOW + halfMs + 5_200 + state.localFlight!.durationMs + 100;
  const outcomes = advanceSimulation(state, doneAt);
  assert.equal(state.localFlight, null);
  assert.equal(state.currentPoiId, hub.id);
  assert.equal(isWithinApproachRange(state, 0, hub.id), true);
  assert.ok(outcomes.some((o) => (o.toast || '').includes(`Entered approach range of ${hub.name}`)));

  // Reject local flight while warp transit is active
  state.shipTravel = {
    scope: 'sector',
    fromNodeId: 0,
    toNodeId: 1,
    fromX: home.x,
    fromY: home.y,
    toX: remoteNode.x,
    toY: remoteNode.y,
    elapsedMs: 100,
    durationMs: 3000,
    headingDeg: 0,
  };
  assert.match(flyToSystemPoi(state, 0, station.id, doneAt + 50).toast || '', /warp transit/i);
});

test('Approach-range & docked-state validation across every POI and Station service at the engine level', () => {
  const state = createFreshState('slot-1', NOW);
  const home = state.sector.nodes[0];
  const remote = state.sector.nodes[1];
  remote.revealed = true;

  const station = ensureFarPoi(home.system.pois, (p) => p.kind === 'base' && Boolean(p.station));
  const hub = ensureFarPoi(home.system.pois, (p) => p.kind === 'planet' && Boolean(p.hub));
  const planet = ensureFarPoi(home.system.pois, (p) => p.kind === 'planet' && !p.hub);
  const belt = ensureFarPoi(home.system.pois, (p) => p.kind === 'asteroids');

  // Ensure planet/hub/belt/deposit are outside initial approach range
  hub.x = 740;
  hub.y = 390;
  planet.x = 140;
  planet.y = 410;
  belt.x = 760;
  belt.y = 110;
  const cache: SystemPoi = {
    id: 'far-cache',
    kind: 'deposit',
    persistent: false,
    name: 'Far Ore Cache',
    subtitle: 'Mineral Deposit',
    description: 'Remote ore pocket.',
    orbitRadius: 210,
    angleDeg: 45,
    x: 130,
    y: 120,
    color: '#9ec5ff',
    size: 5,
    yieldMult: 1,
    dataBonus: 8,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: false,
  };
  home.system.pois.push(cache);

  // Move ship into empty space far from station & POIs
  state.localPosition = { nodeId: 0, x: 450, y: 260, headingDeg: 0 };
  state.credits = 5000;
  state.data = 200;
  state.cargo = { ferronium: 4, rations: 5, water: 5, stardust_ore: 3, sparklight: 2 };

  // 1) Station services MUST fail while undocked even if station is in same system
  assert.match(claimSystemStation(state, 0, station.id, NOW).toast || '', /Dock at/i);
  assert.match(upgradeSystemStation(state, 0, station.id, NOW).toast || '', /Dock at/i);
  assert.match(refineMineralAtStation(state, 0, station.id, 'ferronium', NOW).toast || '', /Dock at/i);
  assert.match(buyHubGood(state, 0, station.id, 'rations', 1, NOW).toast || '', /Dock at/i);
  assert.match(sellHubGood(state, 0, station.id, 'rations', 1, NOW).toast || '', /Dock at/i);
  assert.match(depositWarehouseGood(state, 0, station.id, 'ferronium', 1, NOW).toast || '', /Dock at/i);
  assert.match(withdrawWarehouseGood(state, 0, station.id, 'ferronium', 1, NOW).toast || '', /Dock at/i);
  assert.match(
    transferCargoBetweenLocationsAction(state, 'ship', `station:1:0:${station.id}`, 'ferronium', 1, false, NOW).toast || '',
    /Approach and dock/i,
  );
  assert.match(refreshFactionContracts(state, NOW).toast || '', /Dock at/i);
  if (state.contracts.length > 0) {
    assert.match(acceptFactionContract(state, state.contracts[0].id, NOW).toast || '', /Dock at/i);
  }
  station.station!.level = 2;
  assert.match(startFacilityActivityAction(state, 'ship_scanner_array_up', 0, station.id, 0, NOW).toast || '', /Dock at/i);
  const labRecipe = ACTIVITY_RECIPES.find((r) => r.id === 'ship_scanner_array_up')!;
  assert.equal(evaluateRecipeEligibility(state, labRecipe, station, ['research_lab', 'ordinary_engineering'], true, 0).canStartNow, false);

  // 2) POI services MUST fail outside approach range
  assert.match(exploreCelestialBody(state, 0, planet.id, NOW).toast || '', /approach range/i);
  assert.match(quickCollectSmallPoi(state, 0, cache.id, NOW).toast || '', /approach range/i);
  assert.match(buyHubGood(state, 0, hub.id, 'water', 1, NOW).toast || '', /approach range/i);
  assert.match(sellHubGood(state, 0, hub.id, 'rations', 1, NOW).toast || '', /approach range/i);
  assert.match(settlePlanetOutpost(state, 0, hub.id, NOW).toast || '', /approach range/i);
  assert.match(startCardRun(state, 'mining', 0, belt.id, belt.name, NOW).toast || '', /approach range/i);

  // Remote probe dispatch from current system IS allowed without flying right next to POI
  const probeDispatch = launchSystemPoiMission(state, 0, planet.id, 'probe', null, NOW);
  assert.equal(probeDispatch.sound, 'launch');

  // 3) Docking rejections: out of range, wrong system, during localFlight, during shipTravel, non-station
  assert.match(dockAtStation(state, 0, station.id, NOW).toast || '', /Outside docking range/i);
  assert.match(dockAtStation(state, 0, hub.id, NOW).toast || '', /not found/i);
  assert.match(dockAtStation(state, remote.id, station.id, NOW).toast || '', /must be in/i);

  // Fly toward station: during active localFlight docking must still reject
  flyToSystemPoi(state, 0, station.id, NOW);
  assert.ok(state.localFlight);
  assert.match(dockAtStation(state, 0, station.id, NOW + 100).toast || '', /local approach/i);

  // Complete flight to station -> now in docking range
  const arrivedAt = NOW + state.localFlight!.durationMs + 50;
  advanceSimulation(state, arrivedAt);
  assert.equal(isWithinDockingRange(state, 0, station.id), true);

  // Warp transit check while within range
  state.shipTravel = {
    scope: 'sector',
    fromNodeId: 0,
    toNodeId: 1,
    fromX: home.x,
    fromY: home.y,
    toX: remote.x,
    toY: remote.y,
    elapsedMs: 100,
    durationMs: 3000,
    headingDeg: 0,
  };
  assert.match(dockAtStation(state, 0, station.id, arrivedAt + 10).toast || '', /warp transit/i);
  state.shipTravel = null;

  // 4) Valid dock succeeds, establishes authoritative dockedStation & moored position
  const dockRes = dockAtStation(state, 0, station.id, arrivedAt + 20);
  assert.equal(dockRes.sound, 'success');
  assert.deepEqual(state.dockedStation, { depth: state.sector.depth, nodeId: 0, poiId: station.id });
  assert.equal(isDockedAt(state, 0, station.id), true);
  const moor = getStationMoorPosition(station);
  assert.equal(state.localPosition.x, moor.x);
  assert.equal(state.localPosition.y, moor.y);

  // Docked flagship blocks warp jumps & local thrusters until undocked
  assert.match(warpToSystem(state, remote.id, arrivedAt + 30).toast || '', /Undock/i);
  assert.match(flyToSystemPoi(state, 0, hub.id, arrivedAt + 30).toast || '', /Undock/i);
  state.sector.neighborMarkers = [{
    id: 'n-test',
    name: 'Outer',
    targetDepth: 2,
    x: home.x + 20,
    y: home.y,
    distanceLy: 2,
    discovered: true,
    angleDeg: 0,
  }];
  assert.match(warpToNeighborSector(state, 'n-test', arrivedAt + 30).toast || '', /Undock/i);

  // Physical docking stays valid even when station recharge bay is on cooldown
  undockFromStation(state, arrivedAt + 40);
  const dockDuringCooldown = dockAtStation(state, 0, station.id, arrivedAt + 50);
  assert.equal(dockDuringCooldown.sound, 'success');
  assert.match(dockDuringCooldown.toast || '', /cooling/i);
  assert.equal(isDockedAt(state, 0, station.id), true);

  // Docked unlocks station warehouse, facilities, market, and contracts (while instant cash-out refinery is safely retired)
  const dockedRefine = refineMineralAtStation(state, 0, station.id, 'ferronium', arrivedAt + 60);
  assert.equal(dockedRefine.sound, 'warn');
  assert.match(dockedRefine.toast || '', /retired/i);
  assert.equal(depositWarehouseGood(state, 0, station.id, 'rations', 1, arrivedAt + 70).sound, 'click');
  assert.equal(withdrawWarehouseGood(state, 0, station.id, 'rations', 1, arrivedAt + 80).sound, 'click');
  assert.equal(refreshFactionContracts(state, arrivedAt + 90).sound, 'scan');
  assert.equal(evaluateRecipeEligibility(state, labRecipe, station, ['research_lab', 'ordinary_engineering'], true, 0).canStartNow, true);

  // Station POI services on hub MUST still fail while docked at station
  assert.match(settlePlanetOutpost(state, 0, hub.id, arrivedAt + 100).toast || '', /Undock/i);

  // 5) Undocking restores flagship outside station, clears dockedStation, revokes station services, unlocks warp
  const undockRes = undockFromStation(state, arrivedAt + 110);
  assert.equal(undockRes.sound, 'launch');
  assert.equal(state.dockedStation, null);
  assert.equal(isDockedAt(state, 0, station.id), false);
  const expectedUndock = getStationUndockPosition(station);
  assert.equal(state.localPosition.x, expectedUndock.x);
  assert.equal(state.localPosition.y, expectedUndock.y);
  assert.ok(Math.hypot(expectedUndock.x - station.x, expectedUndock.y - station.y) > station.size);
  assert.match(refineMineralAtStation(state, 0, station.id, 'stardust_ore', arrivedAt + 120).toast || '', /Dock at/i);

  // Fly to hub -> settle outpost -> test outpost logistics/recipe enforcement
  flyToSystemPoi(state, 0, hub.id, arrivedAt + 130);
  const atHubTime = arrivedAt + 130 + state.localFlight!.durationMs + 50;
  advanceSimulation(state, atHubTime);
  assert.equal(settlePlanetOutpost(state, 0, hub.id, atHubTime + 10).sound, 'success');
  const nearOutpostView = getLocationInventoryView(state, { kind: 'outpost', depth: 1, nodeId: 0, poiId: hub.id });
  assert.equal(nearOutpostView?.reachableForTransfer, true, 'Outpost inventory transferable in approach range');
  assert.equal(
    transferCargoBetweenLocationsAction(state, 'ship', `outpost:1:0:${hub.id}`, 'ferronium', 1, false, atHubTime + 20).sound,
    'click',
  );
  assert.match(startFacilityActivityAction(state, 'outpost_cargo_module', 0, hub.id, 0, atHubTime + 30).toast || '', /Started/i);

  // Fly away from hub -> outpost logistics & recipe eligibility immediately reject
  flyToSystemPoi(state, 0, planet.id, atHubTime + 40);
  const atPlanetTime = atHubTime + 40 + state.localFlight!.durationMs + 50;
  advanceSimulation(state, atPlanetTime);
  const farOutpostView = getLocationInventoryView(state, { kind: 'outpost', depth: 1, nodeId: 0, poiId: hub.id });
  assert.equal(farOutpostView?.reachableForTransfer, false);
  assert.match(farOutpostView?.unreachableReason || '', /approach range/i);
  assert.match(
    startFacilityActivityAction(state, 'outpost_process_ore', 0, hub.id, 0, atPlanetTime + 10).toast || '',
    /approach range/i,
  );

  // Now warp jump from planet orbital space works cleanly (since not docked)
  const warpRes = warpToSystem(state, remote.id, atPlanetTime + 20);
  assert.equal(warpRes.sound, 'launch');
});

test('Save compatibility: localFlight, dockedStation, docked cooldowns, and legacy v3 save migration', async () => {
  const state = createFreshState('slot-1', NOW);
  const home = state.sector.nodes[0];
  const station = ensureFarPoi(home.system.pois, (p) => p.kind === 'base' && Boolean(p.station));
  const hub = ensureFarPoi(home.system.pois, (p) => p.kind === 'planet' && Boolean(p.hub));
  // A) Save/load mid-flight orbital trajectory preserves exact coordinates & destination
  // Position flagship far across the orbital map while keeping hub at its deterministic procedural coordinates
  state.localPosition = { nodeId: 0, x: hub.x > 450 ? 60 : 840, y: hub.y > 260 ? 60 : 460, headingDeg: 0 };
  flyToSystemPoi(state, 0, hub.id, NOW);
  const halfMs = Math.floor(state.localFlight!.durationMs * 0.5);
  advanceSimulation(state, NOW + halfMs);
  const midPos = getFlagshipLocalPosition(state);
  await saveSlot(state, NOW + halfMs);

  const reloadedFlight = await loadSlot('slot-1', NOW + halfMs + 500);
  assert.ok(reloadedFlight.localFlight, 'Mid-flight orbital state must persist across saves');
  assert.equal(reloadedFlight.localFlight!.targetPoiId, hub.id);
  const reloadedPos = getFlagshipLocalPosition(reloadedFlight);
  assert.equal(reloadedPos.x, midPos.x);
  assert.equal(reloadedPos.y, midPos.y);

  // Offline catch-up completes pending orbital flight
  applyOfflineProgress(reloadedFlight, NOW + halfMs + 500, NOW + halfMs + 60_500);
  assert.equal(reloadedFlight.localFlight, null);
  assert.equal(isWithinApproachRange(reloadedFlight, 0, hub.id), true);

  // B) Save/load while docked preserves authoritative dockedStation & moor position
  const backAtStation = createFreshState('slot-2', NOW);
  const backStation = ensureFarPoi(backAtStation.sector.nodes[0].system.pois, (p) => p.kind === 'base' && Boolean(p.station));
  dockAtStation(backAtStation, 0, backStation.id, NOW);
  const payload = dehydrateState(backAtStation, NOW);
  const hydratedDocked = hydrateState(payload, 'slot-2', NOW + 1000);
  assert.deepEqual(hydratedDocked.dockedStation, { depth: 1, nodeId: 0, poiId: backStation.id });
  assert.equal(isDockedAt(hydratedDocked, 0, backStation.id), true);
  assert.equal(hydratedDocked.localPosition.x, getStationMoorPosition(backStation).x);

  // C) Legacy v3 payload without localPosition/localFlight/dockedStation migrates safely:
  //    c1) Legacy currentPoiId pointing to a station -> restores dockedStation + moored position
  const legacyDockedPayload: CompactSavePayload = {
    schemaVersion: 3,
    slotId: 'slot-1',
    savedAt: NOW,
    credits: 200,
    lifetimeCredits: 200,
    data: 10,
    darkMatter: 0,
    lifetimeDarkMatter: 0,
    warpCharge: 100,
    lastScanTime: 0,
    lastPayrollAt: NOW,
    cargo: {},
    reputation: { league: 10, guild: 5, syndicate: 0 },
    unlockedSectorDepth: 1,
    currentNodeId: 0,
    currentPoiId: backStation.id,
    shipTravel: null,
    currentSector: dehydrateSector(backAtStation.sector),
    sectorsByDepth: {},
    sectorHistory: [],
    contracts: [],
    ship: backAtStation.ship,
    voidPerks: backAtStation.voidPerks,
    crew: backAtStation.crew,
    recruitOffer: [],
    fleet: [],
    missions: [],
    discoveries: [],
    feed: [],
    sfxEnabled: true,
    vfxEnabled: true,
    musicEnabled: true,
    musicTrack: 'hopeful',
    musicVolume: 0.45,
    lastTick: NOW,
  };
  const migratedStation = hydrateState(legacyDockedPayload, 'slot-1', NOW);
  assert.deepEqual(migratedStation.dockedStation, { depth: 1, nodeId: 0, poiId: backStation.id });
  assert.equal(migratedStation.localPosition.x, getStationMoorPosition(backStation).x);

  //    c2) Legacy currentPoiId === null -> initializes undocked outside station perimeter
  const legacySpacePayload: CompactSavePayload = {
    ...legacyDockedPayload,
    currentPoiId: null,
  };
  const migratedSpace = hydrateState(legacySpacePayload, 'slot-1', NOW);
  assert.equal(migratedSpace.dockedStation, null);
  assert.equal(migratedSpace.localPosition.x, getStationUndockPosition(backStation).x);
  assert.equal(migratedSpace.localPosition.y, getStationUndockPosition(backStation).y);
});

test('UI reflects authoritative flight, approach, docking, and undocking simulation state', () => {
  const state = createFreshState('slot-1', NOW);
  const home = state.sector.nodes[0];
  const station = ensureFarPoi(home.system.pois, (p) => p.kind === 'base' && Boolean(p.station));
  const hub = ensureFarPoi(home.system.pois, (p) => p.kind === 'planet' && Boolean(p.hub));
  hub.x = 760;
  hub.y = 390;

  // Undocked selecting distant Hub -> shows distance badge, Fly action, disabled trade/settle
  const farDrawer = renderContextDrawerHtml(state, { kind: 'poi', nodeId: 0, poiId: hub.id }, NOW);
  assert.ok(farDrawer.includes(`data-action="fly-poi" data-node="0" data-poi="${hub.id}"`));
  assert.ok(!farDrawer.includes(`data-action="fly-poi" data-node="0" data-poi="${hub.id}" disabled`));
  const farPopup = renderPopupHtml(state, { type: 'systemPoi', nodeId: 0, poiId: hub.id }, 'discoveries', [], 1, NOW);
  assert.ok(farPopup?.html.includes('Fly within approach range'));

  // Mid-flight orbital map & HUD reflect localFlight vector and Approach indicator
  flyToSystemPoi(state, 0, hub.id, NOW);
  advanceSimulation(state, NOW + 800);
  const flightHud = renderHudBar(state, null, { kind: 'none' });
  assert.ok(flightHud.includes(`Approach → ${hub.name}`));
  const orbitalSvg = renderStarMap(state, 0, NOW + 800, 0, 1, false, { kind: 'poi', nodeId: 0, poiId: hub.id });
  assert.ok(orbitalSvg.includes('data-flagship="system"'));
  assert.ok(orbitalSvg.includes('class="local-flight-vector"'));
  assert.ok(orbitalSvg.includes('APPROACHING'));
  const expectedDist = Math.round(getDistanceToPoi(state, 0, hub.id) || 0);
  assert.ok(expectedDist > getPoiApproachRangePx(hub));

  // Arrived & docked at station -> map shows DOCKED collar, HUD shows Docked, drawer offers Undock
  state.localFlight = null;
  state.localPosition = { nodeId: 0, ...getStationUndockPosition(station) };
  dockAtStation(state, 0, station.id, NOW + 2000);
  const dockedHud = renderHudBar(state, null, { kind: 'none' });
  assert.ok(dockedHud.includes(`Docked · ${station.name}`));
  const dockedSvg = renderStarMap(state, 0, NOW + 2000, 0, 1, false, { kind: 'poi', nodeId: 0, poiId: station.id });
  assert.ok(dockedSvg.includes('class="poi-docked-ring"'));
  assert.ok(dockedSvg.includes('DOCKED'));
  const dockedDrawer = renderContextDrawerHtml(state, { kind: 'poi', nodeId: 0, poiId: station.id }, NOW + 2000);
  assert.ok(dockedDrawer.includes('data-action="undock-station"'));
  state.sector.nodes[1].revealed = true;
  const warpBlockedPopup = renderPopupHtml(state, { type: 'node', nodeId: 1 }, 'discoveries', [], 1, NOW + 2000);
  assert.ok(warpBlockedPopup?.html.includes('Undock from your current station before engaging Warp Drive'));
  assert.ok(getPoiDockingRangePx(station) >= 34);
});
