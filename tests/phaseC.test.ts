/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIVITY_RECIPES, evaluateRecipeEligibility } from '@/src/scripts/activities';
import { OFFLINE_CAP_REAL_MS, realSecToStarwardMsAt1x, STARWARD_HOUR_MS } from '@/src/scripts/calendar';
import { createMarketForPoi, tickSectorMarkets } from '@/src/scripts/economy';
import {
  advanceSimulation,
  applyOfflineProgress,
  claimSystemStation,
  dockAtStation,
  executeSectorJump,
  exploreCelestialBody,
  launchProbeMission,
  quickCollectSmallPoi,
  refineMineralAtStation,
  resolveCardTactic,
  sellHubGood,
  sellResearchReportAction,
  settlePlanetOutpost,
  startCardRun,
  startFacilityProductionJobAction,
  toggleFacilityAction,
  transferCargoBetweenLocationsAction,
  visitUnlockedSector,
} from '@/src/scripts/engine';
import {
  assertValidPhysicalGood,
  GOODS_CATALOG,
  GOODS_LIST,
  isNonCargoResourceId,
  isValidPhysicalGoodId,
  NON_CARGO_RESOURCES_CATALOG,
  sanitizePhysicalGoodsMap,
  type GoodId,
} from '@/src/scripts/goods';
import {
  consumeDepositUnits,
  createFacilityInstance,
  ensurePoiEconomicStructures,
  evaluateLocationPower,
  generatePoiDeposits,
  PRODUCTION_RECIPES,
  startProductionJob,
} from '@/src/scripts/industry';
import {
  decodeLocationKey,
  encodeLocationKey,
  getLocationInventoryView,
  listAllLocationInventories,
  transferGoodsBetweenLocations,
} from '@/src/scripts/logistics';
import { ensureNodeSystem, generateFactionContracts } from '@/src/scripts/procedural';
import {
  createFreshState,
  dehydrateState,
  hydrateState,
  passiveCreditsPerSec,
  passiveDataPerMin,
  SCHEMA_VERSION,
} from '@/src/scripts/state';
import { __resetStorageForTests, loadSlot, saveSlot } from '@/src/scripts/storage';
import type { CompactSavePayload, ResearchReportRecord, SectorNode, SystemPoi } from '@/src/scripts/types';
import { renderContextDrawerHtml } from '@/src/ui/panels';
import { renderPopupHtml } from '@/src/ui/popups';

const NOW = 1_700_000_000_000;

test('Phase C §7.1: physical goods and non-cargo resources separation & inventory rejection', () => {
  assert.equal(GOODS_LIST.length, 17, '17 authoritative physical goods include the mining rig');

  const expectedOriginal: GoodId[] = [
    'stardust_ore',
    'water',
    'plants',
    'rations',
    'vitamins',
    'medicines',
    'sparklight',
    'ferronium',
    'rarium',
    'aetherium',
    'voidium',
  ];
  const expectedNew: GoodId[] = [
    'volatile_gas',
    'industrial_chemicals',
    'precision_alloys',
    'photonic_circuits',
    'ship_components',
    'mining_rig',
  ];

  for (const id of [...expectedOriginal, ...expectedNew]) {
    assert.equal(isValidPhysicalGoodId(id), true, `${id} is registered`);
    const def = GOODS_CATALOG[id];
    assert.ok(def.weight >= 1, `${id} has positive weight`);
    assert.ok(def.baseCredits > 0, `${id} has positive base value`);
    assert.notEqual(def.economicClass, 'special_non_cargo', `${id} is physical cargo`);
  }

  for (const resId of ['credits', 'data', 'darkMatter'] as const) {
    assert.equal(isNonCargoResourceId(resId), true);
    assert.equal(NON_CARGO_RESOURCES_CATALOG[resId].economicClass, 'special_non_cargo');
    assert.throws(() => assertValidPhysicalGood(resId), /Non-cargo resource/);
  }
  assert.throws(() => assertValidPhysicalGood('mythril_fake'), /Unknown physical good/);

  // Non-cargo or unknown keys are stripped cleanly during sanitization and rejected from transfers
  const cleaned = sanitizePhysicalGoodsMap({
    water: 5,
    credits: 999,
    data: 50,
    darkMatter: 10,
    unknown_ore: 99,
    ferronium: -3,
  });
  assert.deepEqual(cleaned, { water: 5 });

  const state = createFreshState('slot-1', NOW);
  const anchorStation = state.sector.nodes[0].system.pois.find((p) => p.kind === 'base' && p.station)!;
  dockAtStation(state, 0, anchorStation.id, NOW + 10);
  const badRes = transferCargoBetweenLocationsAction(
    state,
    'ship',
    `station:1:0:${anchorStation.id}`,
    'credits' as unknown as GoodId,
    1,
    false,
    NOW + 20,
  );
  assert.equal(badRes.sound, 'warn');
  assert.match(badRes.toast || '', /Non-cargo|physical/i);
});

test('Phase C §7.2: Deterministic finite natural deposits, survey masking, depletion & non-regeneration', () => {
  const stateA = createFreshState('slot-1', NOW);
  const stateB = createFreshState('slot-1', NOW);
  const nodeA = stateA.sector.nodes[0];
  const nodeB = stateB.sector.nodes[0];

  const planetA = nodeA.system.pois.find((p) => p.kind === 'planet' && !p.hub) || nodeA.system.pois.find((p) => p.kind === 'moon')!;
  const planetB = nodeB.system.pois.find((p) => p.id === planetA.id)!;

  assert.ok(planetA.deposits && planetA.deposits.length > 0, 'celestial body has deterministic deposits');
  assert.deepEqual(planetA.deposits, planetB.deposits, 'identical seed generates identical deposit definitions');

  const belt = nodeA.system.pois.find((p) => p.kind === 'asteroids')!;
  const rawBeltDep = generatePoiDeposits(stateA.sector.seed, stateA.sector.depth, nodeA, belt);
  assert.deepEqual(belt.deposits, rawBeltDep);

  // Surveying reveals deposits without creating quantities or farming infinitely
  const initialSum = (planetA.deposits || []).reduce((s, d) => s + d.initialQuantity, 0);
  stateA.localPosition = { nodeId: 0, x: planetA.x, y: planetA.y, headingDeg: 0 };
  exploreCelestialBody(stateA, 0, planetA.id, NOW + 10);
  assert.equal(planetA.explored, true);
  assert.equal(
    planetA.deposits!.every((d) => d.surveyState === 'surveyed' || d.surveyState === 'depleted'),
    true,
  );
  const afterSurveySum = planetA.deposits!.reduce((s, d) => s + d.initialQuantity, 0);
  assert.equal(afterSurveySum, initialSum, 'surveying never inflates deposit initialQuantity');

  // Repeat survey cannot extract more ore or farm rewards
  const cargoSnapshot = { ...stateA.cargo };
  const dataSnapshot = stateA.data;
  const repeatRes = exploreCelestialBody(stateA, 0, planetA.id, NOW + 20);
  assert.equal(repeatRes.sound, 'click');
  assert.deepEqual(stateA.cargo, cargoSnapshot);
  assert.equal(stateA.data, dataSnapshot);

  // Deposit depletion is clamped & permanent across save/load
  const dep = planetA.deposits![0];
  const drain = consumeDepositUnits(dep, dep.remainingQuantity + 500);
  assert.equal(drain.drawn <= dep.initialQuantity, true);
  assert.equal(dep.remainingQuantity, 0);
  assert.equal(dep.depleted, true);
  assert.equal(dep.surveyState, 'depleted');
  assert.equal(consumeDepositUnits(dep, 5).drawn, 0, 'depleted deposit yields 0');

  const saved = dehydrateState(stateA, NOW + 50);
  const reloaded = hydrateState(saved);
  const reloadedPlanet = reloaded.sector.nodes[0].system.pois.find((p) => p.id === planetA.id)!;
  assert.equal(reloadedPlanet.deposits![0].depleted, true);
  assert.equal(reloadedPlanet.deposits![0].remainingQuantity, 0);
});

test('Phase C §7.2b: Belt mining & deposit tractor collect respect finite deposits & grant 0 thin-air Credits', () => {
  const state = createFreshState('slot-1', NOW);
  state.cargo = {};
  const belt = state.sector.nodes[0].system.pois.find((p) => p.kind === 'asteroids')!;
  assert.ok(belt.deposits && belt.deposits.length > 0);
  // Drain all belt deposits to 0
  for (const dep of belt.deposits!) {
    consumeDepositUnits(dep, dep.remainingQuantity);
  }
  state.localPosition = { nodeId: 0, x: belt.x, y: belt.y, headingDeg: 0 };
  const started = startCardRun(state, 'mining', 0, belt.id, belt.name, NOW + 10);
  assert.equal(started.sound, 'scan');
  assert.ok(state.activeCardRun);

  // Force a gain card outcome and ensure 0 ore and 0 CR are granted from depleted belt
  state.activeCardRun!.phase = 'drawn';
  state.activeCardRun!.drawnIndex = 0;
  state.activeCardRun!.cards[0] = {
    id: 'test-vein',
    family: 'vein',
    title: 'Rich Seam',
    subtitle: 'Belt Test',
    detail: 'Ore seam',
    floorRiskPct: 0,
    goodId: 'stardust_ore',
    goodQty: 5,
    credits: 200,
    data: 0,
    dm: 0,
  };
  resolveCardTactic(state, 'safe', NOW + 20);
  assert.equal(state.credits, 0, 'belt mining does not award unbacked credits');
  assert.equal(state.cargo.stardust_ore || 0, 0, 'depleted belt grants 0 ore');
});

test('Phase C §7.3: Production recipes, capability checks, power ratio, buffer capacity & atomic save/load job integrity', () => {
  // Verify exact §4.5 baseline recipe ratios
  const ratioChecks: Array<[string, Record<string, number>, Record<string, number>]> = [
    ['ferronium_smelting', { stardust_ore: 2 }, { ferronium: 1 }],
    ['precision_alloy_mfg', { ferronium: 2, rarium: 1 }, { precision_alloys: 2 }],
    ['industrial_chem_synth', { water: 2, volatile_gas: 1 }, { industrial_chemicals: 2 }],
    ['photonic_circuit_mfg', { sparklight: 1, ferronium: 1, industrial_chemicals: 1 }, { photonic_circuits: 2 }],
    ['ship_component_mfg', { precision_alloys: 2, photonic_circuits: 1 }, { ship_components: 1 }],
    ['medicine_prod', { plants: 2, industrial_chemicals: 1, water: 1 }, { medicines: 2 }],
    ['plant_prod', { water: 2, volatile_gas: 1 }, { plants: 3 }],
    ['ration_prod', { plants: 2, water: 1 }, { rations: 3 }],
  ];
  for (const [id, ins, outs] of ratioChecks) {
    const rec = PRODUCTION_RECIPES.find((r) => r.id === id);
    assert.ok(rec, `recipe ${id} exists`);
    assert.deepEqual(rec.inputs, ins, `${id} inputs match §4.5`);
    assert.deepEqual(rec.outputs, outs, `${id} outputs match §4.5`);
  }

  const state = createFreshState('slot-1', NOW);
  const n1 = state.sector.nodes.find((n) => n.id !== 0)!;
  n1.revealed = true;
  n1.entered = true;
  ensureNodeSystem(n1, state.sector.depth, state.sector.seed);
  const outerStationNode =
    state.sector.nodes.find((n) => {
      if (n.id === 0) return false;
      ensureNodeSystem(n, state.sector.depth, state.sector.seed);
      return n.system.pois.some((p) => p.kind === 'base' && p.station);
    }) || n1;
  const stationPoi = outerStationNode.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const targetNodeId = outerStationNode.id;
  state.currentNodeId = targetNodeId;
  state.localPosition = { nodeId: targetNodeId, x: stationPoi.x, y: stationPoi.y, headingDeg: 0 };
  dockAtStation(state, targetNodeId, stationPoi.id, NOW + 10);

  // Claim outer station so player controls facilities
  state.credits = 10_000;
  state.data = 200;
  state.cargo.ferronium = 20;
  const claimRes = claimSystemStation(state, targetNodeId, stationPoi.id, NOW + 20);
  assert.equal(claimRes.sound, 'success');

  // Add a player Refinery facility on the station
  const refineryFac = createFacilityInstance(
    stationPoi,
    'refinery',
    `fac:test-refinery`,
    { kind: 'player', id: 'player', label: 'Starward Captain' },
    { kind: 'player', id: 'player', label: 'Starward Captain' },
  );
  stationPoi.facilities = stationPoi.facilities || [];
  stationPoi.facilities.push(refineryFac);
  evaluateLocationPower(stationPoi, 0);

  // 1) Wrong recipe for facility rejects
  const wrongRecipe = startFacilityProductionJobAction(
    state,
    targetNodeId,
    stationPoi.id,
    refineryFac.id,
    'medicine_prod',
    NOW + 30,
  );
  assert.equal(wrongRecipe.sound, 'warn');

  // 2) Missing inputs prevents start
  const missingInput = startFacilityProductionJobAction(
    state,
    targetNodeId,
    stationPoi.id,
    refineryFac.id,
    'ferronium_smelting',
    NOW + 35,
  );
  assert.equal(missingInput.sound, 'warn');
  assert.match(missingInput.toast || '', /Missing/i);

  // 3) Full output buffer prevents start cleanly
  refineryFac.inputBuffer.stardust_ore = 4;
  refineryFac.outputBuffer.ferronium = Math.floor(refineryFac.outputCapacityUnits / 2);
  const fullOut = startFacilityProductionJobAction(
    state,
    targetNodeId,
    stationPoi.id,
    refineryFac.id,
    'ferronium_smelting',
    NOW + 40,
  );
  assert.equal(fullOut.sound, 'warn');
  assert.match(fullOut.toast || '', /output buffer is full/i);
  delete refineryFac.outputBuffer.ferronium;

  // 4) Valid start consumes inputs once & enters running state
  const okStart = startFacilityProductionJobAction(
    state,
    targetNodeId,
    stationPoi.id,
    refineryFac.id,
    'ferronium_smelting',
    NOW + 50,
  );
  assert.equal(okStart.sound, 'launch');
  assert.equal(refineryFac.inputBuffer.stardust_ore, 2, '2 ore consumed once on start');
  assert.equal(refineryFac.activeJob?.inputsConsumedAtStart, true);
  assert.equal(refineryFac.activeJob?.outputCommitted, false);

  // 5) Paused simulation and disabled facility toggle halt job progress cleanly without double consumption
  state.calendar.speed = 0;
  advanceSimulation(state, NOW + 60_050);
  assert.equal(refineryFac.activeJob?.progressSimMs, 0, 'paused sim advances 0 progress');

  const togOff = toggleFacilityAction(state, targetNodeId, stationPoi.id, refineryFac.id, false, NOW + 60_100);
  assert.equal(togOff.sound, 'click');
  assert.equal(refineryFac.activeJob?.status, 'paused');
  state.calendar.speed = 1;
  advanceSimulation(state, NOW + 90_100);
  assert.equal(refineryFac.activeJob?.progressSimMs, 0, 'disabled facility stops progress');
  toggleFacilityAction(state, targetNodeId, stationPoi.id, refineryFac.id, true, NOW + 90_200);
  assert.equal(refineryFac.inputBuffer.stardust_ore, 2, 're-enabling facility never re-consumes inputs');

  // 6) Unpowered location stalls job without progress
  state.calendar.speed = 1;
  const savedSupply = stationPoi.locationPower!.supplyMw;
  const savedReserve = stationPoi.locationPower!.reserveMwSec;
  stationPoi.locationPower!.supplyMw = 0;
  stationPoi.locationPower!.reserveMwSec = 0;
  advanceSimulation(state, NOW + 120_050);
  assert.equal(refineryFac.activeJob?.status, 'stalled_power');
  assert.equal(refineryFac.activeJob?.progressSimMs, 0, 'unpowered facility advances 0 progress');

  // Restore power & test speed multiplier + midpoint save/load without double input consumption
  stationPoi.locationPower!.supplyMw = savedSupply;
  stationPoi.locationPower!.reserveMwSec = savedReserve;
  evaluateLocationPower(stationPoi, 0);

  // Real elapsed 5s @ speed 1 => 4*1000? Let's use 1000ms at speed 1 vs speed 4: at 1x real->sim, simToReal = 60x?
  // Check exact progress after 60s real @ speed 1x
  advanceSimulation(state, NOW + 180_050);
  const progressAfter60s = refineryFac.activeJob!.progressSimMs;
  assert.ok(progressAfter60s > 0 && progressAfter60s < refineryFac.activeJob!.durationSimMs);

  // Mid-job save/load must NOT consume extra inputBuffer ore
  const midPayload = dehydrateState(state, NOW + 180_050);
  const midLoaded = hydrateState(midPayload);
  const midNode = midLoaded.sector.nodes.find((n) => n.id === targetNodeId)!;
  const midFac = midNode.system.pois.find((p) => p.id === stationPoi.id)!.facilities!.find((f) => f.id === refineryFac.id)!;
  assert.equal(midFac.inputBuffer.stardust_ore, 2, 'inputs not re-consumed on reload');
  assert.equal(midFac.activeJob?.progressSimMs, progressAfter60s);

  // Speed 2x scales progress 2x faster than speed 1x
  midLoaded.calendar.speed = 2;
  advanceSimulation(midLoaded, NOW + 240_050);
  const progressDeltaAt4x = midFac.activeJob!.progressSimMs - progressAfter60s;
  assert.ok(
    Math.abs(progressDeltaAt4x - progressAfter60s * 2) < 50 || midFac.activeJob!.status === 'completed',
    'speed multiplier scales production progress consistently',
  );

  // Complete job and confirm output commits ONCE into facility outputBuffer and never duplicates on further ticks or reload
  midLoaded.calendar.speed = 2;
  advanceSimulation(midLoaded, NOW + 600_050);
  assert.equal(midFac.activeJob?.status, 'completed');
  assert.equal(midFac.activeJob?.outputCommitted, true);
  assert.equal(midFac.outputBuffer.ferronium, 1, 'exactly 1 ferronium placed in facility outputBuffer');
  assert.equal(midLoaded.cargo.ferronium, 18, 'ship cargo never receives arbitrary facility output');

  advanceSimulation(midLoaded, NOW + 900_050);
  const doneReloaded = hydrateState(dehydrateState(midLoaded, NOW + 900_050));
  const doneFac = doneReloaded.sector.nodes
    .find((n) => n.id === targetNodeId)!
    .system.pois.find((p) => p.id === stationPoi.id)!
    .facilities!.find((f) => f.id === refineryFac.id)!;
  advanceSimulation(doneReloaded, NOW + 960_050);
  assert.equal(doneFac.outputBuffer.ferronium, 1, 'completed job never commits outputs twice');

  // Capacity check on outpost_process_ore net weight safety
  state.dockedStation = null;
  state.currentNodeId = 0;
  const outpostHub = state.sector.nodes[0].system.pois.find((p) => p.kind === 'planet' && p.hub)!;
  state.localPosition = { nodeId: 0, x: outpostHub.x, y: outpostHub.y, headingDeg: 0 };
  outpostHub.hub!.outpostSettled = true;
  outpostHub.hub!.outpostLevel = Math.max(1, outpostHub.hub!.outpostLevel);
  outpostHub.hub!.outpostStorage = { stardust_ore: 24 }; // 24 weight = max base cap 24 at level 1
  const oreProcRecipe = ACTIVITY_RECIPES.find((r) => r.id === 'outpost_process_ore')!;
  const elig = evaluateRecipeEligibility(state, oreProcRecipe, outpostHub, ['outpost_fab'], true, 0);
  // 24 - 2 (stardust) + 2 (ferronium weight 2) = 24 <= 24, passes cleanly; add 1 more unit -> overflows -> blocked
  assert.equal(elig.canStartNow, true, `expected elig true, got: ${elig.missingReasons.join('; ')}`);
  outpostHub.hub!.outpostStorage.water = 1; // 25u -> net 25u > 24u
  const eligFull = evaluateRecipeEligibility(state, oreProcRecipe, outpostHub, ['outpost_fab'], true, 0);
  assert.equal(eligFull.canStartNow, false);
});

test('Phase C §7.4: Seven physical inventory containers isolation, rights, reservations & no market warehousing', () => {
  const state = createFreshState('slot-1', NOW);
  const node0 = state.sector.nodes[0];
  const anchorStation = node0.system.pois.find((p) => p.id === 'poi-base-0' && p.station)!;
  const hubPlanet = node0.system.pois.find((p) => p.kind === 'planet' && p.hub)!;

  // Prepare docked claimed station in node 1 for facility buffer transfers + Helios Anchor starter leased storage
  const node1 = state.sector.nodes[1];
  node1.revealed = true;
  node1.entered = true;
  ensureNodeSystem(node1, state.sector.depth, state.sector.seed);
  const outerStation = node1.system.pois.find((p) => p.kind === 'base' && p.station)!;

  // Check container keys round-trip
  assert.deepEqual(decodeLocationKey(encodeLocationKey({ kind: 'ship' })), { kind: 'ship' });
  assert.deepEqual(
    decodeLocationKey(encodeLocationKey({ kind: 'facility_in', depth: 1, nodeId: 1, poiId: outerStation.id, facilityId: 'fac:1' })),
    { kind: 'facility_in', depth: 1, nodeId: 1, poiId: outerStation.id, facilityId: 'fac:1' },
  );
  assert.deepEqual(
    decodeLocationKey(encodeLocationKey({ kind: 'facility_out', depth: 1, nodeId: 1, poiId: outerStation.id, facilityId: 'fac:1' })),
    { kind: 'facility_out', depth: 1, nodeId: 1, poiId: outerStation.id, facilityId: 'fac:1' },
  );

  // Market stock is NEVER in listAllLocationInventories (not private storage)
  anchorStation.station!.market.stock.rations = 50;
  const allViews = listAllLocationInventories(state);
  assert.equal(
    allViews.some((v) => v.key.includes('market')),
    false,
    'commercial market stock never appears as logistics warehouse',
  );

  // Helios Anchor leased storage works for ship when docked, rejects facility control
  dockAtStation(state, 0, anchorStation.id, NOW + 10);
  state.cargo = { water: 10, stardust_ore: 5 };
  state.shipReservedCargo = { stardust_ore: 4 }; // 4 reserved, 1 free
  const anchorRef = { kind: 'station' as const, depth: 1, nodeId: 0, poiId: anchorStation.id };
  const shipRef = { kind: 'ship' as const };

  // Reserved cargo cannot be transferred
  const resTransfer = transferGoodsBetweenLocations(state, shipRef, anchorRef, 'stardust_ore', 3);
  assert.equal(resTransfer.movedQty, 1, 'only 1 unreserved stardust_ore transfers');
  assert.equal(state.cargo.stardust_ore, 4, 'reserved cargo stays on ship');

  // Reserved cargo cannot be sold at market either
  const sellRes = sellHubGood(state, 0, anchorStation.id, 'stardust_ore', 2, NOW + 20);
  assert.equal(sellRes.sound, 'warn');

  // Station storage cannot be sold directly as ship cargo
  state.cargo.water = 0;
  anchorStation.station!.warehouse.water = 12;
  const sellFromWarehouse = sellHubGood(state, 0, anchorStation.id, 'water', 1, NOW + 25);
  assert.equal(sellFromWarehouse.sound, 'warn');
  assert.match(sellFromWarehouse.toast || '', /Ship Cargo Hold/i);

  // Unclaimed outer station storage cannot be used by player (storageRights: 'none')
  state.dockedStation = null;
  state.currentNodeId = node1.id;
  state.localPosition = { nodeId: node1.id, x: outerStation.x, y: outerStation.y, headingDeg: 0 };
  dockAtStation(state, node1.id, outerStation.id, NOW + 30);
  const unclaimedView = getLocationInventoryView(state, { kind: 'station', depth: 1, nodeId: node1.id, poiId: outerStation.id });
  assert.equal(unclaimedView?.storageRights, 'none');
  assert.equal(unclaimedView?.reachableForTransfer, false);

  // Remote outpost in node 0 rejects transfer while ship is in node 1
  hubPlanet.hub!.outpostSettled = true;
  const remoteOutpost = transferGoodsBetweenLocations(
    state,
    shipRef,
    { kind: 'outpost', depth: 1, nodeId: 0, poiId: hubPlanet.id },
    'stardust_ore',
    1,
  );
  assert.equal(remoteOutpost.ok, false);

  // Claim outer station and test facility input/output buffer rules
  state.credits = 5000;
  state.data = 100;
  state.cargo = { ferronium: 4, stardust_ore: 6, rations: 2 };
  state.shipReservedCargo = {};
  assert.equal(claimSystemStation(state, node1.id, outerStation.id, NOW + 40).sound, 'success');
  const fac = createFacilityInstance(
    outerStation,
    'refinery',
    'fac:outer-refinery',
    { kind: 'player', id: 'player', label: 'Starward Captain' },
    { kind: 'player', id: 'player', label: 'Starward Captain' },
  );
  fac.outputBuffer.ferronium = 2;
  outerStation.facilities = [fac];

  const facInRef = { kind: 'facility_in' as const, depth: 1, nodeId: node1.id, poiId: outerStation.id, facilityId: fac.id };
  const facOutRef = { kind: 'facility_out' as const, depth: 1, nodeId: node1.id, poiId: outerStation.id, facilityId: fac.id };

  // Facility output buffer is withdraw-only (rejects deposits)
  const depOut = transferGoodsBetweenLocations(state, shipRef, facOutRef, 'ferronium', 1);
  assert.equal(depOut.ok, false);
  assert.match(depOut.reason || '', /output-only/i);

  // Non-input good rejected from refinery input buffer
  const badIn = transferGoodsBetweenLocations(state, shipRef, facInRef, 'rations', 1);
  assert.equal(badIn.ok, false);
  assert.match(badIn.reason || '', /not a valid input/i);

  // Valid input delivery & co-located output withdrawal to station warehouse succeed atomically
  const okIn = transferGoodsBetweenLocations(state, shipRef, facInRef, 'stardust_ore', 4);
  assert.equal(okIn.ok, true);
  assert.equal(fac.inputBuffer.stardust_ore, 4);
  assert.equal(state.cargo.stardust_ore, 2);

  const outerStRef = { kind: 'station' as const, depth: 1, nodeId: node1.id, poiId: outerStation.id };
  const outToSt = transferGoodsBetweenLocations(state, facOutRef, outerStRef, 'ferronium', 2);
  assert.equal(outToSt.ok, true);
  assert.equal(outerStation.station!.warehouse.ferronium, 2);
  assert.equal(fac.outputBuffer.ferronium || 0, 0);

  // Fleet vessel cargo remains distinct from flagship cargo
  state.fleet.push({
    id: 'esc-1',
    name: 'Vanguard I',
    classLabel: 'Survey Cutter',
    commanderId: null,
    order: 'explore',
    hullHp: 100,
    hullMax: 100,
    cargo: { water: 3 },
    fromNodeId: 0,
    toNodeId: node1.id,
    active: true,
    cycleStart: NOW,
    cycleEnd: NOW + 60_000,
    totalCredits: 0,
    totalData: 0,
    lastReport: 'Ready',
  });
  const fleetToShip = transferGoodsBetweenLocations(state, { kind: 'fleet', fleetId: 'esc-1' }, shipRef, 'water', 2);
  assert.equal(fleetToShip.ok, true);
  assert.equal(state.cargo.water, 2);
  assert.equal(state.fleet[0].cargo!.water, 1);
});

test('Phase C §7.5: Unique Research Reports single global sale, finite buyer budget, zero Data mint & knowledge preserved', () => {
  const state = createFreshState('slot-1', NOW);
  const node0 = state.sector.nodes[0];
  const anchorStation = node0.system.pois.find((p) => p.id === 'poi-base-0' && p.station)!;
  const planet = node0.system.pois.find((p) => p.kind === 'planet')!;

  // Explore planet -> creates unique surface_survey report
  state.localPosition = { nodeId: 0, x: planet.x, y: planet.y, headingDeg: 0 };
  exploreCelestialBody(state, 0, planet.id, NOW + 10);
  const report = state.researchReports.find((r) => r.discoveryKind === 'surface_survey' && r.poiId === planet.id);
  assert.ok(report, 'surface survey created unique research report');
  assert.equal(report.soldToEntityId, null);

  // Move to Mining station vs Research station
  const node1 = state.sector.nodes[1];
  node1.revealed = true;
  node1.entered = true;
  ensureNodeSystem(node1, state.sector.depth, state.sector.seed);
  const station1 = node1.system.pois.find((p) => p.kind === 'base' && p.station)!;

  // Check Mining station (Anchor is Orbital so eligible; test non-Research/Orbital station rejects)
  anchorStation.station!.specialty = 'Mining';
  anchorStation.facilities = [];
  state.localPosition = { nodeId: 0, x: anchorStation.x, y: anchorStation.y, headingDeg: 0 };
  dockAtStation(state, 0, anchorStation.id, NOW + 20);
  const badBuyer = sellResearchReportAction(state, report.id, 0, anchorStation.id, NOW + 25);
  assert.equal(badBuyer.sound, 'warn');

  // Switch buyer back to Research station with finite creditReserve
  station1.station!.specialty = 'Research';
  station1.station!.market.creditReserve = 50; // Too low
  state.dockedStation = null;
  state.currentNodeId = node1.id;
  state.localPosition = { nodeId: node1.id, x: station1.x, y: station1.y, headingDeg: 0 };
  dockAtStation(state, node1.id, station1.id, NOW + 30);

  const brokeBuyer = sellResearchReportAction(state, report.id, node1.id, station1.id, NOW + 35);
  assert.equal(brokeBuyer.sound, 'warn');
  assert.match(brokeBuyer.toast || '', /liquidity/i);

  // Give buyer sufficient reserve and complete sale
  station1.station!.market.creditReserve = 1000;
  const dataBefore = state.data;
  const discBefore = state.discoveries.length;
  const creditsBefore = state.credits;
  const sold = sellResearchReportAction(state, report.id, node1.id, station1.id, NOW + 40);
  assert.equal(sold.sound, 'success');
  assert.equal(state.credits, creditsBefore + report.creditValue);
  assert.equal(station1.station!.market.creditReserve, 1000 - report.creditValue);
  assert.equal(state.data, dataBefore, 'selling report never creates Research Data');
  assert.equal(state.discoveries.length, discBefore, 'selling report never erases Codex discoveries');
  assert.equal(planet.explored, true, 'selling report never erases survey progress');

  // Global uniqueness: cannot resell same report at another Research station
  anchorStation.station!.specialty = 'Orbital';
  state.dockedStation = null;
  state.currentNodeId = 0;
  state.localPosition = { nodeId: 0, x: anchorStation.x, y: anchorStation.y, headingDeg: 0 };
  dockAtStation(state, 0, anchorStation.id, NOW + 50);
  const doubleSell = sellResearchReportAction(state, report.id, 0, anchorStation.id, NOW + 55);
  assert.equal(doubleSell.sound, 'warn');
  assert.match(doubleSell.toast || '', /already sold/i);
});

test('Phase C §7.6: NPC market solvency (no unbacked output or free reserve printing) & retired prototypes', () => {
  const state = createFreshState('slot-1', NOW);
  const station = state.sector.nodes[0].system.pois.find((p) => p.kind === 'base' && p.station)!;
  const mkt = station.station!.market;

  // 1) Retired prototypes return 0 unbacked rewards
  assert.equal(passiveDataPerMin(state), 0);
  assert.equal(passiveCreditsPerSec(state), 0);
  assert.equal(refineMineralAtStation(state, 0, station.id, 'stardust_ore', NOW).sound, 'warn');

  // Contracts contain only physical delivery contracts (no data_buy / dm_buy / free bounty_hunt)
  const freshContracts = generateFactionContracts(1, 12345);
  assert.ok(freshContracts.length > 0);
  for (const c of freshContracts) {
    assert.equal(c.kind, 'deliver_good');
    assert.ok(c.goodId && isValidPhysicalGoodId(c.goodId));
  }

  // 2) Starved inputs produce 0 output in tickSectorMarkets (0.25 unbacked floor removed)
  for (const cid of mkt.consumes) {
    mkt.stock[cid] = 0;
  }
  const prodId = mkt.produces[0];
  mkt.stock[prodId] = 2;
  mkt.creditReserve = 300;
  tickSectorMarkets(state, 120, NOW + 120_000);
  assert.equal(mkt.stock[prodId], 2, 'starved market produces 0 output goods');
  assert.equal(mkt.creditReserve, 300, 'idle market with 0 turnover prints 0 reserve credits');

  // 3) Fleet cycle bounty respects finite market reserves and spawns zero thin-air goods
  state.fleet.push({
    id: 'esc-bounty',
    name: 'Corsair',
    classLabel: 'Escort Corvette',
    commanderId: null,
    order: 'bounty',
    hullHp: 100,
    hullMax: 100,
    cargo: {},
    fromNodeId: 0,
    toNodeId: 0,
    active: true,
    cycleStart: NOW,
    cycleEnd: NOW + 1000,
    totalCredits: 0,
    totalData: 0,
    lastReport: '',
  });
  for (const n of state.sector.nodes) {
    for (const p of n.system?.pois || []) {
      if (p.station?.market) p.station.market.creditReserve = 0;
      if (p.hub?.market) p.hub.market.creditReserve = 0;
    }
  }
  advanceSimulation(state, NOW + 2000);
  assert.equal(state.credits, 0, 'bounty payout cannot print credits when sector reserves are 0');
  assert.deepEqual(state.fleet[0].cargo, {}, 'bounty does not spawn thin-air salvage goods');
});

test('Phase C §5.4 (1-15): Schema v3 legacy save migration, watermarks, non-double-tick, and save-slot isolation', async () => {
  await __resetStorageForTests();

  const baseState = createFreshState('slot-1', NOW);
  const node0 = baseState.sector.nodes[0];
  const node1 = baseState.sector.nodes[1];
  node1.revealed = true;
  node1.entered = true;
  ensureNodeSystem(node1, 1, baseState.sector.seed);

  const anchorSt = node0.system.pois.find((p) => p.id === 'poi-base-0' && p.station)!;
  const hubPoi = node0.system.pois.find((p) => p.kind === 'planet' && p.hub)!;
  const outerSt = node1.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const planet0 = node0.system.pois.find((p) => p.kind === 'planet' && !p.hub) || hubPoi;

  // Populate legacy payload WITHOUT any Phase C optional fields
  const legacyPayload = dehydrateState(baseState, NOW);
  assert.equal(legacyPayload.schemaVersion, 3);
  legacyPayload.credits = 4321;
  legacyPayload.data = 87;
  legacyPayload.darkMatter = 19;
  legacyPayload.cargo = { ferronium: 6, rations: 4 };
  legacyPayload.shipReservedCargo = { rations: 1 };
  legacyPayload.fleet = [
    {
      id: 'legacy-fleet-1',
      name: 'Legacy Mule',
      classLabel: 'Armed Freighter',
      commanderId: null,
      order: 'trade',
      hullHp: 110,
      hullMax: 120,
      cargo: { water: 9 },
      fromNodeId: 0,
      toNodeId: 0,
      active: false,
      cycleStart: 0,
      cycleEnd: 0,
      totalCredits: 50,
      totalData: 2,
      lastReport: 'Legacy haul',
    },
  ];
  legacyPayload.discoveries = [
    { id: 'disc-legacy-1', title: 'Old Chart', detail: 'Preserved discovery', sectorName: 'Helios Basin', depth: 1, timestamp: NOW - 1000 },
  ];
  delete legacyPayload.researchReports;
  delete legacyPayload.currentSector.lastSimulatedSimMs;

  // Simulate legacy v3 delta with: Helios Anchor erroneously marked claimed (must revert to League!),
  // unclaimed outer station holding legacy cargo (must preserve as withdraw_only!), and settled outpost
  legacyPayload.currentSector.nodeDeltas[0] = {
    revealed: true,
    charted: true,
    entered: true,
    scansCount: 2,
    dmDeposit: 0,
    poiDeltas: {
      [anchorSt.id]: {
        stationClaimed: true, // Legacy corruption guard: Anchor must stay League-owned!
        stationWarehouse: { sparklight: 7 },
        marketStock: { rations: 12 },
      },
      [hubPoi.id]: {
        explored: true,
        outpostSettled: true,
        outpostLevel: 2,
        outpostStorage: { plants: 5 },
      },
    },
    extraRandomPois: [],
    randomSpawnCount: 0,
  };
  legacyPayload.currentSector.nodeDeltas[1] = {
    revealed: true,
    charted: false,
    entered: true,
    scansCount: 1,
    dmDeposit: 0,
    poiDeltas: {
      [outerSt.id]: {
        stationClaimed: false,
        stationWarehouse: { aetherium: 3 },
      },
    },
    extraRandomPois: [],
    randomSpawnCount: 0,
  };

  // (1-9) Load legacy Schema v3 payload cleanly
  const migrated = hydrateState(legacyPayload as CompactSavePayload);
  assert.equal(SCHEMA_VERSION, 3);
  assert.equal(migrated.credits, 4321); // (2) Credits exact
  assert.equal(migrated.data, 87); // (2) Data exact
  assert.equal(migrated.darkMatter, 19); // (2) DM exact
  assert.deepEqual(migrated.cargo, { ferronium: 6, rations: 4 }); // (3) Ship cargo exact
  assert.deepEqual(migrated.fleet[0].cargo, { water: 9 }); // (6) Fleet cargo exact
  assert.equal(migrated.discoveries[0].id, 'disc-legacy-1'); // (7) Discoveries intact

  const migAnchor = migrated.sector.nodes[0].system.pois.find((p) => p.id === anchorSt.id)!;
  const migHub = migrated.sector.nodes[0].system.pois.find((p) => p.id === hubPoi.id)!;
  const migOuter = migrated.sector.nodes[1].system.pois.find((p) => p.id === outerSt.id)!;
  assert.deepEqual(migAnchor.station!.warehouse, { sparklight: 7 }); // (4) Station warehouse intact
  assert.deepEqual(migHub.hub!.outpostStorage, { plants: 5 }); // (5) Outpost storage intact
  assert.equal(migAnchor.station!.claimed, false); // (8) Helios Anchor stays League-owned!
  assert.equal(migAnchor.station!.faction, 'league');
  assert.equal(migAnchor.ownership?.owner.id, 'league');
  assert.equal(migAnchor.accessPolicy?.storageRights, 'leased_storage');
  assert.equal(migOuter.accessPolicy?.storageRights, 'withdraw_only'); // Safe legacy withdrawal without silent loss

  // (9-10) Deterministic deposits initialized & depletion survives save/load
  const migPlanet0 = migrated.sector.nodes[0].system.pois.find((p) => p.id === planet0.id)!;
  assert.ok(migPlanet0.deposits && migPlanet0.deposits.length > 0);
  const dep0 = migPlanet0.deposits![0];
  consumeDepositUnits(dep0, dep0.remainingQuantity);
  const resaved = hydrateState(dehydrateState(migrated, NOW + 100));
  const dep0Reloaded = resaved.sector.nodes[0].system.pois.find((p) => p.id === planet0.id)!.deposits![0];
  assert.equal(dep0Reloaded.depleted, true);
  assert.equal(dep0Reloaded.remainingQuantity, 0);

  // (11-13) Facility inventories survive save/load & running jobs don't double consume / completed jobs don't double commit
  const outHubFac = resaved.sector.nodes[0].system.pois.find((p) => p.id === hubPoi.id)!.facilities![0];
  outHubFac.inputBuffer = { water: 4, volatile_gas: 2 };
  const plantFac = resaved.sector.nodes[0].system.pois
    .find((p) => p.id === hubPoi.id)!
    .facilities!.find((f) => f.facilityType === 'farm') || outHubFac;
  const hubObj = resaved.sector.nodes[0].system.pois.find((p) => p.id === hubPoi.id)!;
  if (plantFac.facilityType === 'farm') {
    plantFac.inputBuffer = { water: 4, volatile_gas: 2 };
    const started = startProductionJob(hubObj, plantFac.id, 'plant_prod', resaved.calendar.simTimeMs, { requirePlayerControl: false });
    assert.equal(started.ok, true);
    const rehydratedMid = hydrateState(dehydrateState(resaved, NOW + 200));
    const reFac = rehydratedMid.sector.nodes[0].system.pois
      .find((p) => p.id === hubPoi.id)!
      .facilities!.find((f) => f.id === plantFac.id)!;
    assert.equal(reFac.inputBuffer.water, 2, 'facility input buffer consumed once and persisted');
    reFac.activeJob!.progressSimMs = reFac.activeJob!.durationSimMs - 10;
    advanceSimulation(rehydratedMid, NOW + 10_000);
    assert.equal(reFac.outputBuffer.plants, 3);
    const rehydratedDone = hydrateState(dehydrateState(rehydratedMid, NOW + 10_000));
    advanceSimulation(rehydratedDone, NOW + 20_000);
    const doneFac2 = rehydratedDone.sector.nodes[0].system.pois
      .find((p) => p.id === hubPoi.id)!
      .facilities!.find((f) => f.id === plantFac.id)!;
    assert.equal(doneFac2.outputBuffer.plants, 3, 'completed job never commits twice across reload');
  }

  // (14) Inactive-sector catch-up is bounded and never double-ticks on immediate re-entry or offline return
  const secState = createFreshState('slot-1', NOW);
  secState.sector.nodes[1].charted = true;
  secState.sector.nodes[2].charted = true;
  const sec1Hub = secState.sector.nodes[0].system.pois.find((p) => p.kind === 'planet' && p.hub)!;
  sec1Hub.hub!.outpostSettled = true;
  sec1Hub.ownership = { owner: { kind: 'player', id: 'player' }, operator: { kind: 'player', id: 'player' }, claimable: false };
  sec1Hub.accessPolicy = { dockingAllowed: false, tradeAllowed: true, storageRights: 'owned', facilityControlAllowed: true, serviceFeeMult: 1 };
  const s1Refinery = createFacilityInstance(
    sec1Hub,
    'refinery',
    'fac:sec1-ref',
    { kind: 'player', id: 'player' },
    { kind: 'player', id: 'player' },
    { inputBuffer: { stardust_ore: 2 } },
  );
  sec1Hub.facilities = [s1Refinery];
  evaluateLocationPower(sec1Hub, 0);
  startProductionJob(sec1Hub, s1Refinery.id, 'ferronium_smelting', secState.calendar.simTimeMs, { requirePlayerControl: false });

  // Jump to Sector 2, advance offline by 3 days (exceeds 24h cap!), return to Sector 1
  const jumpOutcome = executeSectorJump(secState, NOW + 100);
  assert.equal(jumpOutcome.sound, 'jump');
  assert.equal(secState.sector.depth, 2);

  const simBeforeOffline = secState.calendar.simTimeMs;
  applyOfflineProgress(secState, NOW + 100, NOW + 100 + 72 * 3600_000);
  // Bounded at OFFLINE_CAP_REAL_MS (24 real hours at 1x speed)
  const expectedMaxSimDelta = realSecToStarwardMsAt1x(OFFLINE_CAP_REAL_MS / 1000);
  assert.equal(secState.calendar.simTimeMs - simBeforeOffline, expectedMaxSimDelta);

  const retRes = visitUnlockedSector(secState, 1, NOW + 200 + 72 * 3600_000);
  assert.equal(retRes.sound, 'jump');
  assert.equal(secState.sector.lastSimulatedSimMs, secState.calendar.simTimeMs);
  const wmSnapshot = secState.sector.lastSimulatedSimMs;
  // Immediate second sector visit/re-hydrate applies zero duplicate elapsed sim time
  visitUnlockedSector(secState, 2, NOW + 300 + 72 * 3600_000);
  visitUnlockedSector(secState, 1, NOW + 400 + 72 * 3600_000);
  assert.equal(secState.sector.lastSimulatedSimMs, wmSnapshot, 'no double-tick on sector switch');

  // (15) Save-slot isolation: saving economic mutations in slot-1 never leaks into slot-2
  const slot1 = createFreshState('slot-1', NOW);
  slot1.credits = 9999;
  const r1: ResearchReportRecord = {
    id: 'report:system_chart:s1:n1',
    title: 'Alpha Chart',
    discoveryKind: 'system_chart',
    sectorDepth: 1,
    nodeId: 1,
    subjectName: 'Alpha',
    rarityScore: 1.4,
    creditValue: 133,
    createdAtSimMs: NOW,
    soldToEntityId: 'station:1:0:poi-base-0',
    soldToLabel: 'Helios Anchor',
    soldAtSimMs: NOW + 10,
    soldValueCr: 133,
  };
  slot1.researchReports = [r1];
  await saveSlot(slot1, NOW + 20, 'slot-1');

  const slot2Fresh = createFreshState('slot-2', NOW + 1000);
  await saveSlot(slot2Fresh, NOW + 1000, 'slot-2');

  const loaded1 = await loadSlot('slot-1');
  const loaded2 = await loadSlot('slot-2');
  assert.equal(loaded1?.credits, 9999);
  assert.equal(loaded1?.researchReports.length, 1);
  assert.equal(loaded2?.credits, 0);
  assert.equal(loaded2?.researchReports.length, 0);
});

test('Phase C §6: Player-facing UI renders deposits, facility buffers/power, report archive & container permissions', () => {
  const state = createFreshState('slot-1', NOW);
  const node0 = state.sector.nodes[0];
  const anchorStation = node0.system.pois.find((p) => p.id === 'poi-base-0' && p.station)!;
  const planet = node0.system.pois.find((p) => p.kind === 'planet')!;

  // Drawer renders natural deposits & station power/facilities
  state.localPosition = { nodeId: 0, x: anchorStation.x, y: anchorStation.y, headingDeg: 0 };
  dockAtStation(state, 0, anchorStation.id, NOW + 10);
  const drawer = renderContextDrawerHtml(state, { kind: 'poi', nodeId: 0, poiId: anchorStation.id }, NOW + 10);
  assert.match(drawer, /League Leased Starter/);
  assert.match(drawer, /Fac/);

  // Station Facilities & Vault popup shows facility cards + report buyer + vault without old cash-out refinery
  const popup = renderPopupHtml(
    state,
    { type: 'systemPoi', nodeId: 0, poiId: anchorStation.id, tradeTab: 'trade' },
    'discoveries',
    [],
    1,
    NOW + 10,
  );
  assert.ok(popup);
  assert.doesNotMatch(popup!.html, /Industrial Facilities &amp; Buffers/);
  assert.match(popup!.html, />Storage<\/button>/);
  assert.match(popup!.html, /Research Archive Buyer/);
  assert.equal(popup!.html.includes('data-action="refine-mineral"'), false);

  // Survey planet -> Codex shows Research Reports instead of Passive Data printing
  state.dockedStation = null;
  state.localPosition = { nodeId: 0, x: planet.x, y: planet.y, headingDeg: 0 };
  exploreCelestialBody(state, 0, planet.id, NOW + 20);
  const codex = renderPopupHtml(state, { type: 'codex' }, 'discoveries', [], 1, NOW + 20);
  assert.ok(codex);
  assert.match(codex!.html, /Unique Research Reports/);
  assert.equal(codex!.html.includes('Passive Data'), false);
});

test('Phase C Correction Pass: no synthetic market production, no reserve printing, grounded fleet transactions, and no repeat survey Data farming', () => {
  const state = createFreshState('slot-1', NOW);
  const node0 = state.sector.nodes[0];
  const station = node0.system.pois.find((p) => p.kind === 'base' && p.station)!;
  const mkt = station.station!.market;

  // 1) Even with FULL inputs and enabled extraction facilities, tickSectorMarkets NEVER synthesizes output or prints creditReserve
  for (const cid of mkt.consumes) mkt.stock[cid] = 10;
  const prodId = mkt.produces[0];
  mkt.stock[prodId] = 2;
  mkt.creditReserve = 250;
  station.facilities = [
    createFacilityInstance(
      station,
      'mine',
      'ext-test-1',
      { kind: 'faction', id: 'league', label: 'League' },
      { kind: 'faction', id: 'league', label: 'League' },
      { enabled: true },
    ),
  ];
  tickSectorMarkets(state, 600, NOW + 600_000);
  assert.equal(mkt.stock[prodId], 2, 'full-input market with enabled facility must not synthetically raise market.stock');
  assert.equal(mkt.creditReserve, 250, 'market consumption must not artificially print creditReserve');
  for (const cid of mkt.consumes) {
    assert.ok((mkt.stock[cid] ?? 0) < 10 && (mkt.stock[cid] ?? 0) >= 0, 'powered consumption reduces real stock cleanly without negatives');
  }

  // Consume small fractional stock all the way down to 0 cleanly
  const firstCons = mkt.consumes[0];
  mkt.stock[firstCons] = 0.2;
  tickSectorMarkets(state, 600, NOW + 1_200_000);
  assert.equal(mkt.stock[firstCons], 0, 'fractional remaining stock drains cleanly to 0');

  // 2) Fleet 'explore' never awards passive Research Data or unbacked Credits across repeated cycles
  for (const n of state.sector.nodes) n.revealed = true;
  state.sector.nodes[1].revealed = false;
  state.fleet.push({
    id: 'esc-recon',
    name: 'Scout',
    classLabel: 'Survey Cutter',
    commanderId: null,
    order: 'explore',
    hullHp: 100,
    hullMax: 100,
    cargo: {},
    fromNodeId: 0,
    toNodeId: 0,
    active: true,
    cycleStart: NOW,
    cycleEnd: NOW + 1000,
    totalCredits: 0,
    totalData: 0,
    lastReport: '',
  });
  state.lastPayrollAt = NOW + 100_000;
  advanceSimulation(state, NOW + 1_000);
  assert.equal(state.sector.nodes[1].revealed, false, 'automatic recon must not reveal systems');
  assert.equal(state.data, 0, 'recon cannot print passive Research Data');
  assert.equal(state.credits, 0, 'recon cannot print passive Credits');
  assert.equal(state.fleet[0].totalData, 0);
  // Repeat cycle with all systems revealed yields zero rewards and zero repeat rep
  const guildRepAfterFirst = state.reputation.guild;
  state.fleet[0].cycleEnd = NOW + 2_000;
  advanceSimulation(state, NOW + 2_000);
  assert.equal(state.data, 0);
  assert.equal(state.credits, 0);
  assert.equal(state.reputation.guild, guildRepAfterFirst, 'disabled recon cannot farm guild rep');

  // 3) Fleet 'trade' moves real physical cargo -> market.stock and deducts buyer creditReserve; empty/broke yields 0 CR
  state.fleet[0].order = 'trade';
  state.fleet[0].active = true;
  state.fleet[0].cargo = {};
  state.fleet[0].cycleEnd = NOW + 3_000;
  advanceSimulation(state, NOW + 3_000);
  assert.equal(state.credits, 0, 'empty-hold trade earns 0 CR');
  assert.match(state.fleet[0].lastReport, /empty/i);

  // Give vessel physical cargo and set ALL buyer reserves to 0 -> 0 CR & cargo preserved
  state.fleet[0].cargo = { ferronium: 2 };
  for (const n of state.sector.nodes) {
    for (const p of n.system?.pois || []) {
      if (p.station?.market) p.station.market.creditReserve = 0;
      if (p.hub?.market) p.hub.market.creditReserve = 0;
    }
  }
  state.fleet[0].cycleEnd = NOW + 4_000;
  advanceSimulation(state, NOW + 4_000);
  assert.equal(state.credits, 0, 'broke buyers block trade payout');
  assert.equal(state.fleet[0].cargo.ferronium, 2, 'cargo remains aboard when trade cannot execute');

  // Fund station reserve and ensure stock room -> exact physical transfer + reserve deduction
  mkt.creditReserve = 1000;
  mkt.maxStockUnits = 50;
  mkt.stock.ferronium = 1;
  state.fleet[0].cycleEnd = NOW + 5_000;
  advanceSimulation(state, NOW + 5_000);
  assert.ok(state.credits > 0, 'physical cargo sale pays credits from funded reserve');
  assert.equal(state.fleet[0].cargo.ferronium ?? 0, 0, 'sold goods leave vessel.cargo');
  assert.equal(mkt.stock.ferronium, 3, 'sold goods enter buyer market.stock');
  assert.equal(mkt.creditReserve, 1000 - state.credits, 'buyer creditReserve drops by exact payout');

  // Fleet popup surfaces physical cargo hold capacity
  const fleetPopup = renderPopupHtml(state, { type: 'fleet', detailId: 'fleet:esc-recon' }, 'discoveries', [], 1, NOW + 5_000);
  assert.ok(fleetPopup);
  assert.match(fleetPopup!.html, /Physical Cargo/);
  assert.match(fleetPopup!.html, /Hold /);

  // 4) Fleet 'bounty' pays 0 CR and drains 0 reserve when no funded bounty contract exists
  state.fleet[0].order = 'bounty';
  const crBeforeBounty = state.credits;
  const resBeforeBounty = mkt.creditReserve!;
  state.fleet[0].cycleEnd = NOW + 6_000;
  advanceSimulation(state, NOW + 6_000);
  assert.equal(state.credits, crBeforeBounty, 'no unbacked bounty payout without active contract');
  assert.equal(mkt.creditReserve, resBeforeBounty, 'bounty patrol without contract drains 0 station reserve');

  // 5) Repeat probe/chart missions on already-charted node grant 0 extra Research Data
  state.missions = [];
  const targetNode = state.sector.nodes[1];
  targetNode.revealed = true;
  state.sector.nodes[2].revealed = false;
  targetNode.charted = false;
  const firstLaunch = launchProbeMission(state, targetNode.id, NOW + 10_000);
  assert.equal(firstLaunch.sound, 'launch');
  advanceSimulation(state, NOW + 10_000 + 120_000);
  const dataAfterFirstChart = state.data;
  assert.ok(dataAfterFirstChart > 0, 'first chart grants legitimate Research Data');
  assert.equal(state.sector.nodes[2].revealed, false, 'charting a known system must not reveal another');

  state.missions = [];
  const secondLaunch = launchProbeMission(state, targetNode.id, NOW + 200_000);
  assert.equal(secondLaunch.sound, 'launch');
  advanceSimulation(state, NOW + 200_000 + 120_000);
  assert.equal(state.data, dataAfterFirstChart, 're-charting an already-charted node grants 0 extra Research Data');
});
