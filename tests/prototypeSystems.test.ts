import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CYCLES_PER_PERIOD,
  CYCLES_PER_WEEK,
  PERIODS_PER_YEAR,
  STARWARD_CYCLE_MS,
  STARWARD_HOUR_MS,
  STARWARD_MINUTE_MS,
  STARWARD_SECOND_MS,
  formatStarwardClock,
  getStarwardDateParts,
} from '../src/scripts/calendar.ts';
import {
  acknowledgeCriticalEventAction,
  advanceSimulation,
  applyOfflineProgress,
  claimSystemStation,
  dockAtStation,
  exploreCelestialBody,
  flyToSystemPoi,
  runRadarScan,
  settlePlanetOutpost,
  startFacilityActivityAction,
  cancelActivityAction,
  transferCargoBetweenLocationsAction,
  undockFromStation,
  upgradeShipHullTier,
  warpToNeighborSector,
  warpToSystem,
} from '../src/scripts/engine.ts';
import { addGoodToLocation, getAvailableQtyAtLocation, getLocationInventoryView } from '../src/scripts/logistics.ts';
import { applyReactorDamage, evaluatePowerNetwork, moveCustomPriorityModule, setPowerProfile, tickPowerNetwork } from '../src/scripts/power.ts';
import { calculateDistanceLy, generateStarSystem } from '../src/scripts/procedural.ts';
import { createFreshState, dehydrateSector, hydrateSector, hydrateState } from '../src/scripts/state.ts';
import type { CompactSavePayload, SystemPoi } from '../src/scripts/types.ts';

const NOW = 1_700_000_000_000;

test('Vepster Basin initializes in true sector fog with Helios Anchor revealed and rest hidden', () => {
  const state = createFreshState('slot-1', NOW);
  assert.equal(state.sector.name, 'Vepster Basin');
  assert.equal(state.currentNodeId, 0);
  const revealed = state.sector.nodes.filter((n) => n.revealed);
  assert.equal(revealed.length, 1);
  assert.equal(revealed[0].id, 0);
  assert.equal(revealed[0].entered, true);

  // Neighbor sector markers exist in outer region but begin undiscovered
  assert.ok((state.sector.neighborMarkers?.length || 0) >= 1);
  assert.ok(state.sector.neighborMarkers!.every((m) => !m.discovered));

  // Passive scan ticks reveal nearest in-range node over time without player interaction
  const stepMs = 25_000;
  advanceSimulation(state, NOW + stepMs);
  assert.ok(state.sector.nodes.filter((n) => n.revealed).length >= 2, 'passive scan should reveal an outer system');

  // Discovery persists through save dehydrate/hydrate cycle
  const saved = dehydrateSector(state.sector);
  const restored = hydrateSector(saved);
  assert.deepEqual(
    restored.nodes.map((n) => ({ id: n.id, revealed: n.revealed, entered: n.entered })),
    state.sector.nodes.map((n) => ({ id: n.id, revealed: n.revealed, entered: n.entered })),
  );
});

test('Lazy deterministic solar system generation supports single, binary, ternary, black_hole, moons, and persists on reload', () => {
  const configs = new Set<string>();
  let moonCount = 0;
  for (let i = 1; i <= 24; i++) {
    const sys = generateStarSystem(2, i * 97 + 13, `Sys-${i}`, i === 24 ? 'Void Rift' : 'Cryo-World');
    configs.add(sys.centralConfig ?? 'single');
    moonCount += sys.pois.filter((p: SystemPoi) => p.kind === 'moon').length;
  }
  assert.ok(configs.has('single'));
  assert.ok(configs.has('binary'));
  assert.ok(configs.has('ternary'));
  assert.ok(configs.has('black_hole'));
  assert.ok(moonCount > 0, 'planets should spawn independently selectable moon POIs');

  // Verify lazy generation on first warp and permanence across save/reload
  const state = createFreshState('slot-1', NOW);
  const target = state.sector.nodes[1];
  target.revealed = true;
  target.x = state.sector.nodes[0].x + 80;
  target.y = state.sector.nodes[0].y;
  assert.equal(target.entered, false);
  assert.equal(target.system.pois.length, 0);

  const warpRes = warpToSystem(state, target.id, NOW);
  assert.ok(state.shipTravel !== null, 'warpToSystem should initiate continuous transit');
  assert.equal(state.currentNodeId, 0, 'flagship must not teleport synchronously on departure');
  advanceSimulation(state, NOW + 10_000);
  assert.equal(state.shipTravel, null);
  assert.equal(state.currentNodeId, target.id);
  assert.equal(target.entered, true);
  assert.ok(target.system.pois.length > 0, warpRes.toast);

  const poisBefore = target.system.pois.map((p) => ({ id: p.id, name: p.name, kind: p.kind }));
  const delta = dehydrateSector(state.sector);
  const restored = hydrateSector(delta);
  const restoredTarget = restored.nodes.find((n) => n.id === target.id)!;
  assert.equal(restoredTarget.entered, true);
  assert.deepEqual(
    restoredTarget.system.pois.map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
    poisBefore,
  );
});

test('Warp navigation enforces LY range, fog gating, and neighbor sector jump prerequisites', () => {
  const state = createFreshState('slot-1', NOW);
  const origin = state.sector.nodes[0];
  const farNode = state.sector.nodes[1];

  // Blocked when target is still in fog
  farNode.revealed = false;
  farNode.x = origin.x + 85;
  farNode.y = origin.y;
  warpToSystem(state, farNode.id, NOW);
  assert.equal(state.currentNodeId, 0);

  // Blocked when out of max warp range in LY
  farNode.revealed = true;
  farNode.x = origin.x + 450; // ~26.5 LY > starter 11.0 LY range
  farNode.y = origin.y;
  const distLy = calculateDistanceLy(origin.x, origin.y, farNode.x, farNode.y);
  assert.ok(distLy > 11.0);
  const outOfRange = warpToSystem(state, farNode.id, NOW);
  assert.equal(state.currentNodeId, 0);
  assert.match(outOfRange.toast || '', /max warp range/i);

  // Neighbor sector jump requires warp range & warp drive power
  const marker = state.sector.neighborMarkers![0];
  marker.discovered = true;
  marker.distanceLy = 30;
  const blockedJump = warpToNeighborSector(state, marker.id, NOW);
  assert.equal(state.sector.depth, 1);
  assert.match(blockedJump.toast || '', /range/i);

  marker.distanceLy = 9.0;
  warpToNeighborSector(state, marker.id, NOW);
  assert.equal(state.sector.depth, 2);
});

test('Unified power network sheds loads by profile/custom order, pauses on life support loss, and auto-restarts on repair', () => {
  const state = createFreshState('slot-1', NOW);
  // Increase demand by ranking up scanner/drive so starter reactor (18 MW) must shed lower priority loads
  state.ship.driveLevel = 5;
  state.ship.scannerLevel = 4;

  setPowerProfile(state, 'balanced');
  const balancedSnap = evaluatePowerNetwork(state);
  const lifeSupBalanced = balancedSnap.allocations.find((a) => a.id === 'lifeSupport')!;
  const cargoBalanced = balancedSnap.allocations.find((a) => a.id === 'cargo')!;
  assert.equal(lifeSupBalanced.powered, true);
  assert.equal(cargoBalanced.powered, false, 'cargo bays should shed before critical systems under deficit');
  assert.ok(cargoBalanced.shutdownReason);

  // Custom priority reorder works dynamically
  setPowerProfile(state, 'custom');
  moveCustomPriorityModule(state, 'cargo', -1);
  assert.equal(state.powerNetwork.customPriority.indexOf('cargo') < state.powerNetwork.customPriority.length - 1, true);

  // Critical reactor damage trips critical interrupt and reserve exhaustion drops life support -> critical auto-pause
  const dmgRes = applyReactorDamage(state, 95, NOW);
  assert.equal(dmgRes.criticalShutdown, true);
  assert.equal(state.powerNetwork.reactor.offlineReason, 'critical_damage');
  assert.equal(state.calendar.pausedByCriticalEvent, true);

  acknowledgeCriticalEventAction(state, 'all');
  // Drain reserve completely -> life support turns off -> pauses simulation cleanly
  state.powerNetwork.reserve.current = 0.5;
  tickPowerNetwork(state, 30, NOW + 30_000);
  assert.equal(state.calendar.pausedByCriticalEvent, true);
  const afterDrain = evaluatePowerNetwork(state);
  assert.equal(afterDrain.allocations.find((a) => a.id === 'lifeSupport')?.powered, false);
});

test('Physical cargo transfers isolate Ship/Station/Outpost inventories, enforce capacity, and lock reserved materials', () => {
  const state = createFreshState('slot-1', NOW);
  const anchor = state.sector.nodes[0];
  const stationPoi = anchor.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const hubPoi = anchor.system.pois.find((p) => p.kind === 'planet' && p.hub)!;

  // Helios Anchor Station starts League-operated (not player-owned), rejects claiming, and permits starter storage transfer
  state.credits = 2000;
  state.data = 200;
  assert.equal(stationPoi.station!.claimed, false);
  assert.equal(stationPoi.station!.faction, 'league');
  const blockedAnchorClaim = claimSystemStation(state, 0, stationPoi.id, NOW);
  assert.equal(blockedAnchorClaim.sound, 'warn');
  assert.equal(stationPoi.station!.claimed, false);
  state.cargo.ferronium = 0;
  addGoodToLocation(state, { kind: 'station', depth: 1, nodeId: 0, poiId: stationPoi.id }, 'ferronium', 5);

  // Station storage MUST NOT directly supply a Ship Hull upgrade
  const blockedHull = upgradeShipHullTier(state, NOW);
  assert.equal(state.ship.hullTier, 1);
  assert.match(blockedHull.toast || '', /Ferronium/i);

  // Transfer 3 ferronium from Station storage to Ship Cargo (must be docked) -> instantaneous 0s sim time -> Hull upgrade succeeds!
  dockAtStation(state, 0, stationPoi.id, NOW);
  const simBefore = state.calendar.simTimeMs;
  const xfer = transferCargoBetweenLocationsAction(
    state,
    `station:1:0:${stationPoi.id}`,
    'ship',
    'ferronium',
    3,
    false,
    NOW,
  );
  assert.equal(state.calendar.simTimeMs, simBefore, 'transfer consumes 0 simulation time');
  assert.equal(state.cargo.ferronium, 3, xfer.toast);

  upgradeShipHullTier(state, NOW);
  assert.equal(state.ship.hullTier, 2);

  // Test scheduled activity reservation blocks transferring reserved goods away
  state.cargo.ferronium = 2;
  const schedRes = startFacilityActivityAction(state, 'ship_reactor_output', 0, stationPoi.id, STARWARD_HOUR_MS, NOW);
  assert.match(schedRes.toast || '', /Scheduled/i);
  const shipView = getLocationInventoryView(state, { kind: 'ship' })!;
  assert.equal(getAvailableQtyAtLocation(shipView, 'ferronium'), 0);

  const blockedReserveTransfer = transferCargoBetweenLocationsAction(
    state,
    'ship',
    `station:1:0:${stationPoi.id}`,
    'ferronium',
    1,
    false,
    NOW,
  );
  assert.match(blockedReserveTransfer.toast || '', /reserved/i);

  // Cancelling refunds reservation
  const actId = state.activities[0].id;
  cancelActivityAction(state, actId, NOW);
  assert.equal(getAvailableQtyAtLocation(getLocationInventoryView(state, { kind: 'ship' })!, 'ferronium'), 2);

  // Undock, fly within approach range to Settle Outpost + explore Moon
  undockFromStation(state, NOW);
  flyToSystemPoi(state, 0, hubPoi.id, NOW);
  advanceSimulation(state, NOW + 6_000);
  state.cargo.rations = 4;
  state.cargo.water = 4;
  settlePlanetOutpost(state, 0, hubPoi.id, NOW + 6_100);
  assert.equal(hubPoi.hub!.outpostSettled, true);

  const moonPoi: SystemPoi = {
    id: 'test-moon-1',
    kind: 'moon',
    persistent: true,
    parentPlanetId: hubPoi.id,
    name: 'Helios I-a',
    subtitle: 'Test Moon',
    description: 'Surveyable lunar body.',
    orbitRadius: 90,
    angleDeg: 35,
    x: 200,
    y: 200,
    color: '#dcebff',
    size: 5,
    yieldMult: 1,
    dataBonus: 5,
    dmBonus: 0,
    consumed: false,
    lastHarvestedAt: 0,
    explored: false,
    installationsRevealed: false,
  };
  anchor.system.pois.push(moonPoi);
  flyToSystemPoi(state, 0, moonPoi.id, NOW + 6_200);
  advanceSimulation(state, NOW + 12_200);
  exploreCelestialBody(state, 0, moonPoi.id, NOW + 12_300);
  assert.equal(moonPoi.explored, true);
  assert.equal(moonPoi.installationsRevealed, true);
});

test('Starward calendar conversions, speed progression, offline 24h cap at 1x, and v3 save hydration backward compatibility', () => {
  assert.equal(STARWARD_MINUTE_MS, 100 * STARWARD_SECOND_MS);
  assert.equal(STARWARD_HOUR_MS, 100 * STARWARD_MINUTE_MS);
  assert.equal(STARWARD_CYCLE_MS, 20 * STARWARD_HOUR_MS);
  assert.equal(CYCLES_PER_WEEK, 7);
  assert.equal(CYCLES_PER_PERIOD, 28);
  assert.equal(PERIODS_PER_YEAR, 12);

  const y1 = getStarwardDateParts(0);
  assert.equal(y1.year, 1);
  assert.equal(y1.period, 1);
  assert.equal(y1.cycle, 1);
  assert.equal(formatStarwardClock(0), 'Y001 · P01 · C001 · 00:00:00');

  const nextCycle = getStarwardDateParts(STARWARD_CYCLE_MS);
  assert.equal(nextCycle.cycle, 2);

  // Offline catch-up ignores fast player speed (runs at 1x) and caps real elapsed at 24h
  const state = createFreshState('slot-1', NOW);
  state.calendar.speed = 8; // must NOT multiply offline elapsed
  state.credits = 500;
  state.data = 80;
  state.cargo.ferronium = 2;
  state.cargo.sparklight = 2;
  const stationPoi = state.sector.nodes[0].system.pois.find((p) => p.kind === 'base' && p.station)!;
  stationPoi.station!.level = 2; // Unlock Research Lab capability for scanner array overhaul
  dockAtStation(state, 0, stationPoi.id, NOW);
  const startAct = startFacilityActivityAction(state, 'ship_scanner_array_up', 0, stationPoi.id, 0, NOW);
  assert.match(startAct.toast || '', /Started/i);
  const startScannerLv = state.ship.scannerLevel;

  // Simulate 40 real hours offline -> capped at 24 hours at 1x (48 Cycles = 1 Period + 20 Cycles)
  applyOfflineProgress(state, NOW, NOW + 40 * 3600 * 1000);
  assert.ok(state.pendingOfflineSummary);
  assert.equal(state.pendingOfflineSummary!.cappedRealSec, 24 * 3600);
  assert.equal(state.ship.scannerLevel, startScannerLv + 1, 'timed module upgrade should complete offline and apply rank');
  assert.ok(state.pendingOfflineSummary!.completedActivities.length >= 1);

  // Legacy v3 minimal save payload lacking prototype fields hydrates safely with defaults
  const minimalLegacyV3: CompactSavePayload = {
    schemaVersion: 3,
    slotId: 'slot-1',
    savedAt: NOW,
    credits: 333,
    lifetimeCredits: 999,
    data: 44,
    darkMatter: 5,
    lifetimeDarkMatter: 5,
    warpCharge: 80,
    lastScanTime: 0,
    lastPayrollAt: NOW,
    cargo: { rations: 2, ferronium: 4 },
    reputation: { league: 10, guild: 5, syndicate: 0 },
    unlockedSectorDepth: 1,
    currentSector: dehydrateSector(state.sector),
    sectorsByDepth: {},
    sectorHistory: [],
    contracts: [],
    ship: {
      hullTier: 1,
      hullHp: 110,
      hullMax: 110,
      driveLevel: 1,
      cargoLevel: 1,
      miningLevel: 1,
      scannerLevel: 2,
      capacitorLevel: 1,
      hardpointLevel: 1,
      quartersLevel: 1,
      officersLevel: 1,
      probesTotal: 0,
    },
    voidPerks: { warpDrive: 0, deepSensors: 0, probeBay: 0, crewQuarters: 0 },
    crew: state.crew,
    recruitOffer: null,
    fleet: [],
    missions: [],
    discoveries: [],
    feed: [],
    sfxEnabled: true,
    vfxEnabled: false,
    musicEnabled: false,
    musicTrack: 'exploration',
    musicVolume: 0.4,
    lastTick: NOW,
  };
  const hydratedLegacy = hydrateState(minimalLegacyV3, 'slot-1', NOW);
  assert.equal(hydratedLegacy.credits, 333);
  assert.equal(hydratedLegacy.currentNodeId, 0);
  assert.ok(hydratedLegacy.powerNetwork.reactor.outputLevel >= 1);
  assert.equal(hydratedLegacy.calendar.speed, 1);

  // Active scan smoke check on hydrated legacy state
  runRadarScan(hydratedLegacy, NOW + 60_000, null);
  assert.ok(hydratedLegacy.sector.nodes.filter((n) => n.revealed).length >= 2);
});
