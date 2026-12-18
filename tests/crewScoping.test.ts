/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCardSession, getShipSkillPools } from '../src/scripts/cards';
import { getDynamicMarketPrice, quoteTrade } from '../src/scripts/economy';
import type { GoodId } from '../src/scripts/goods';
import {
  advanceSimulation,
  assignCrewToFacility,
  assignFleetCommander,
  dismissCrewMember,
  executeSectorJump,
  launchProbeMission,
  quickCollectSmallPoi,
  resolveAnomalyChoice,
  resolveCardTactic,
  runRadarScan,
  visitUnlockedSector,
} from '../src/scripts/engine';
import { ensureNodeSystem } from '../src/scripts/procedural';
import { createFreshState } from '../src/scripts/state';
import { aggregateShipTraitEffects } from '../src/scripts/traits';
import type { CrewMember, FleetVessel, GameState, SystemPoi } from '../src/scripts/types';

const NOW = 1_700_000_000_000;

function makeCrew(overrides: Partial<CrewMember> & { id: string }): CrewMember {
  return {
    id: overrides.id,
    name: overrides.name ?? overrides.id,
    rank: overrides.rank ?? 'Officer',
    role: overrides.role ?? 'Quartermaster',
    traits: overrides.traits ?? [],
    level: overrides.level ?? 2,
    xp: overrides.xp ?? 0,
    xpNext: overrides.xpNext ?? 100,
    hp: overrides.hp ?? 100,
    morale: overrides.morale ?? 75,
    color: overrides.color ?? '#64f4df',
    portraitSeed: overrides.portraitSeed ?? 42,
    assignment: overrides.assignment ?? { kind: 'ship' },
  };
}

function makeFleetVessel(overrides: Partial<FleetVessel> & { id: string }): FleetVessel {
  return {
    id: overrides.id,
    name: overrides.name ?? 'Kestrel Courier',
    classLabel: overrides.classLabel ?? 'Escort Corvette',
    order: overrides.order ?? 'trade',
    commanderId: overrides.commanderId ?? null,
    hullHp: overrides.hullHp ?? 100,
    hullMax: overrides.hullMax ?? 100,
    cargo: overrides.cargo ? { ...overrides.cargo } : {},
    active: overrides.active ?? true,
    fromNodeId: overrides.fromNodeId ?? 0,
    toNodeId: overrides.toNodeId ?? 1,
    cycleStart: overrides.cycleStart ?? NOW,
    cycleEnd: overrides.cycleEnd ?? NOW + 10_000,
    lastReport: overrides.lastReport ?? 'Ready',
    totalCredits: overrides.totalCredits ?? 0,
    totalData: overrides.totalData ?? 0,
  };
}

function createBaselineState(): {
  state: GameState;
  stationNodeId: number;
  stationPoi: SystemPoi;
  hubNodeId: number;
  hubPoi: SystemPoi;
} {
  const state = createFreshState('slot-1', NOW);
  // Make the Captain traitless and neutral-level so flagship effects from extra crew are clear
  const captain = state.crew[0];
  captain.traits = [];
  captain.morale = 70;
  captain.hp = 100;

  let stationNodeId = -1;
  let stationPoi: SystemPoi | undefined;
  let hubNodeId = -1;
  let hubPoi: SystemPoi | undefined;

  for (const node of state.sector.nodes) {
    if (!stationPoi && node.id !== 0) {
      ensureNodeSystem(node, state.sector.depth, state.sector.seed);
      const st = node.system.pois.find((p) => p.kind === 'base' && p.station);
      if (st?.station) {
        st.station.claimed = true;
        stationNodeId = node.id;
        stationPoi = st;
      }
    }
    if (!hubPoi) {
      const hb = node.system.pois.find((p) => p.kind === 'planet' && p.hub);
      if (hb?.hub) {
        hb.hub.outpostSettled = true;
        hubNodeId = node.id;
        hubPoi = hb;
      }
    }
  }

  assert.ok(stationPoi && stationPoi.station, 'expected a station POI in fresh sector');
  assert.ok(hubPoi && hubPoi.hub, 'expected a planet hub POI in fresh sector');

  return { state, stationNodeId, stationPoi, hubNodeId, hubPoi };
}

test('off-ship crew assigned to station, outpost, or fleet do not affect flagship traits or skills', () => {
  const { state, stationNodeId, stationPoi, hubNodeId, hubPoi } = createBaselineState();
  const baseTraits = aggregateShipTraitEffects(state.crew);
  const baseSkills = getShipSkillPools(state);

  const brokerOffShip = makeCrew({
    id: 'crew-station',
    role: 'Quartermaster',
    traits: ['broker', 'vigilant', 'astromancer'],
    assignment: { kind: 'station', depth: state.sector.depth, nodeId: stationNodeId, poiId: stationPoi.id, label: stationPoi.name },
  });
  const drillerOffShip = makeCrew({
    id: 'crew-outpost',
    role: 'Prospector',
    traits: ['driller', 'hullsmith'],
    assignment: { kind: 'outpost', depth: state.sector.depth, nodeId: hubNodeId, poiId: hubPoi.id, label: hubPoi.name },
  });
  const pilotOffShip = makeCrew({
    id: 'crew-fleet',
    role: 'Pilot',
    traits: ['vigilant', 'corsair'],
    assignment: { kind: 'fleet', fleetId: 'fleet-1', label: 'Kestrel Courier' },
  });

  state.crew.push(brokerOffShip, drillerOffShip, pilotOffShip);

  assert.deepEqual(aggregateShipTraitEffects(state.crew), baseTraits);
  assert.deepEqual(getShipSkillPools(state), baseSkills);

  // Move one specialist onto the flagship and confirm traits + skills take effect immediately
  brokerOffShip.assignment = { kind: 'ship' };
  const shipTraits = aggregateShipTraitEffects(state.crew);
  const shipSkills = getShipSkillPools(state);
  assert.ok(shipTraits.tradeMult > baseTraits.tradeMult);
  assert.ok(shipTraits.dataMult > baseTraits.dataMult);
  assert.equal(shipTraits.extraCardControls, 1);
  assert.ok(shipSkills.trade > baseSkills.trade);
});

test('flagship card control, trading, radar scan, probe launch, deposit collection, and anomalies ignore off-ship crew', () => {
  const { state, stationNodeId, stationPoi, hubNodeId, hubPoi } = createBaselineState();
  const market = stationPoi.station!.market;

  const specialist = makeCrew({
    id: 'spec-1',
    role: 'Engineer',
    traits: ['broker', 'astromancer', 'vigilant', 'hullsmith', 'driller'],
    morale: 85,
    assignment: { kind: 'ship' },
  });

  // Baseline without specialist on board
  const baseCardRun = createCardSession(state, 'mining', 1, undefined, 'Belt', NOW);
  const baseBuyQuote = getDynamicMarketPrice('ferronium', market, 'guild', 'buy', state, getShipSkillPools(state).trade);
  const baseSellQuote = getDynamicMarketPrice('ferronium', market, 'guild', 'sell', state, getShipSkillPools(state).trade);

  // Station, outpost, and fleet assignments must match the no-specialist flagship baseline
  const offShipAssignments: CrewMember['assignment'][] = [
    { kind: 'station', depth: state.sector.depth, nodeId: stationNodeId, poiId: stationPoi.id, label: stationPoi.name },
    { kind: 'outpost', depth: state.sector.depth, nodeId: hubNodeId, poiId: hubPoi.id, label: hubPoi.name },
    { kind: 'fleet', fleetId: 'fleet-1', label: 'Kestrel Courier' },
  ];

  state.crew.push(specialist);

  for (const offAssign of offShipAssignments) {
    specialist.assignment = offAssign;
    const offRun = createCardSession(state, 'mining', 1, undefined, 'Belt', NOW);
    assert.equal(offRun.controlsLeft, baseCardRun.controlsLeft, `off-ship ${offAssign.kind} should not add card controls`);
    const offBuy = getDynamicMarketPrice('ferronium', market, 'guild', 'buy', state, getShipSkillPools(state).trade);
    const offSell = getDynamicMarketPrice('ferronium', market, 'guild', 'sell', state, getShipSkillPools(state).trade);
    assert.equal(offBuy.price, baseBuyQuote.price, `off-ship ${offAssign.kind} should not discount buy price`);
    assert.equal(offSell.price, baseSellQuote.price, `off-ship ${offAssign.kind} should not boost sell price`);
  }

  // Flagship assignment must boost controls and market trade quotes
  specialist.assignment = { kind: 'ship' };
  const onShipRun = createCardSession(state, 'mining', 1, undefined, 'Belt', NOW);
  assert.equal(onShipRun.controlsLeft, baseCardRun.controlsLeft + 1);
  const onShipSell = getDynamicMarketPrice('ferronium', market, 'guild', 'sell', state, getShipSkillPools(state).trade);
  assert.ok(onShipSell.price > baseSellQuote.price);

  // Probe speed Engineer bonus applies only when Engineer is ship-assigned
  state.sector.nodes[1].revealed = true;
  const targetNode = state.sector.nodes.find((n) => n.id !== 0 && n.revealed)!;
  assert.ok(targetNode);

  specialist.assignment = offShipAssignments[0];
  state.missions = [];
  launchProbeMission(state, targetNode.id, NOW);
  const offShipProbeSec = state.missions[0].durationSec;

  specialist.assignment = { kind: 'ship' };
  state.missions = [];
  launchProbeMission(state, targetNode.id, NOW + 1);
  const onShipProbeSec = state.missions[0].durationSec;
  assert.ok(onShipProbeSec < offShipProbeSec, `ship Engineer should speed probe launch (${onShipProbeSec} < ${offShipProbeSec})`);

  // Radar scan data bonus ignores off-ship Astromancer and applies on-ship Astromancer
  specialist.assignment = offShipAssignments[2];
  state.lastScanTime = 0;
  const dataBeforeOffScan = state.data;
  runRadarScan(state, NOW + 50_000, null);
  const offScanData = state.data - dataBeforeOffScan;

  specialist.assignment = { kind: 'ship' };
  state.lastScanTime = 0;
  const dataBeforeOnScan = state.data;
  runRadarScan(state, NOW + 100_000, null);
  const onScanData = state.data - dataBeforeOnScan;
  assert.ok(onScanData > offScanData, `ship Astromancer should boost radar data (${onScanData} > ${offScanData})`);

  // Quick deposit collection ignores off-ship traits and uses ship traits
  const depA: SystemPoi = {
    id: 'dep-a',
    kind: 'deposit',
    persistent: false,
    name: 'Drift Cache A',
    subtitle: 'Ore',
    description: 'Cache',
    orbitRadius: 100,
    angleDeg: 10,
    x: 10,
    y: 10,
    color: '#fff',
    size: 5,
    yieldMult: 1,
    dataBonus: 10,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: false,
  };
  const depB: SystemPoi = { ...depA, id: 'dep-b', name: 'Drift Cache B' };
  state.sector.nodes[0].system.pois.push(depA, depB);
  state.localPosition = { nodeId: 0, x: 10, y: 10, headingDeg: 0 };

  specialist.assignment = offShipAssignments[1];
  const depBeforeOff = state.data;
  quickCollectSmallPoi(state, state.sector.nodes[0].id, 'dep-a', NOW + 120_000);
  const depOffGain = state.data - depBeforeOff;

  specialist.assignment = { kind: 'ship' };
  const depBeforeOn = state.data;
  quickCollectSmallPoi(state, state.sector.nodes[0].id, 'dep-b', NOW + 120_001);
  const depOnGain = state.data - depBeforeOn;
  assert.ok(depOnGain > depOffGain, `ship Astromancer should boost deposit data (${depOnGain} > ${depOffGain})`);

  // Card tactic and anomaly resolution ignore off-ship traits
  const hostNode = state.sector.nodes[1];
  hostNode.revealed = true;
  hostNode.charted = true;
  hostNode.anomaly = {
    id: 'anom-test',
    title: 'Rift Echo',
    description: 'Test anomaly',
    resolved: false,
    choices: [
      {
        id: 'scan',
        label: 'Scan',
        detail: 'Low risk',
        riskPct: 0,
        creditsMult: 10,
        dataReward: 20,
        dmReward: 0,
        logText: 'Scanned',
      },
    ],
  };
  state.currentNodeId = hostNode.id;
  specialist.assignment = offShipAssignments[0];
  const anomOffBefore = state.data;
  resolveAnomalyChoice(state, hostNode.id, 'scan', NOW + 130_000);
  const anomOffGain = state.data - anomOffBefore;

  hostNode.anomaly.resolved = false;
  specialist.assignment = { kind: 'ship' };
  const anomOnBefore = state.data;
  resolveAnomalyChoice(state, hostNode.id, 'scan', NOW + 130_000);
  const anomOnGain = state.data - anomOnBefore;
  state.currentNodeId = 0;
  assert.ok(anomOnGain > anomOffGain, `ship Astromancer should boost anomaly data (${anomOnGain} > ${anomOffGain})`);

  // Card tactic mining & data traits
  const cardRun = createCardSession(state, 'mining', 1, undefined, 'Belt', NOW);
  cardRun.phase = 'drawn';
  cardRun.drawnIndex = 0;
  cardRun.cards[0] = {
    id: 'card-vein',
    family: 'vein',
    title: 'Rich Ore Pocket',
    subtitle: 'Vein',
    detail: 'Ore',
    floorRiskPct: 5,
    credits: 100,
    data: 10,
  };

  specialist.assignment = offShipAssignments[2];
  state.activeCardRun = structuredClone(cardRun);
  const crBeforeOff = state.credits;
  const dtBeforeOff = state.data;
  resolveCardTactic(state, 'safe', NOW + 140_000);
  assert.equal(state.credits - crBeforeOff, 100);
  assert.equal(state.data - dtBeforeOff, 10);

  specialist.assignment = { kind: 'ship' };
  state.activeCardRun = structuredClone(cardRun);
  const crBeforeOn = state.credits;
  const dtBeforeOn = state.data;
  resolveCardTactic(state, 'safe', NOW + 140_000);
  assert.ok(state.credits - crBeforeOn > 100);
  assert.ok(state.data - dtBeforeOn > 10);
});

test('fleet vessels use only their assigned commander traits, preserve uncrewed baseline and Engineer wear reduction, and do not add unapproved role bonuses', () => {
  function runOrder(
    order: FleetVessel['order'],
    commander: CrewMember | null,
    extraShipCrew: CrewMember[],
    opts?: { cargo?: Partial<Record<GoodId, number>>; withBountyContract?: boolean },
  ): { credits: number; data: number; hullHp: number; cargoLeft: Partial<Record<GoodId, number>> } {
    const { state } = createBaselineState();
    state.crew[0].traits = [];
    for (const c of extraShipCrew) state.crew.push(structuredClone(c));
    let cmdId: string | null = null;
    if (commander) {
      const cmdClone = structuredClone(commander);
      cmdClone.assignment = { kind: 'fleet', fleetId: 'fleet-test', label: 'Valkyrie' };
      state.crew.push(cmdClone);
      cmdId = cmdClone.id;
    }
    if (opts?.withBountyContract) {
      state.contracts.push({
        id: 'funded-bounty-test',
        factionId: 'syndicate',
        faction: 'Iron Belt Syndicate',
        title: 'Escort Bounty',
        description: 'Funded test bounty contract',
        kind: 'bounty_hunt',
        creditCost: 0,
        dataReward: 0,
        dmReward: 0,
        creditReward: 120,
        repReward: 2,
        durationSec: 10,
        status: 'active',
      });
    }
    // Ensure station markets have deterministic reserve liquidity for real trades/funded bounties
    for (const n of state.sector.nodes) {
      for (const p of n.system?.pois || []) {
        if (p.station?.market) p.station.market.creditReserve = 1000;
        if (p.hub?.market) p.hub.market.creditReserve = 1000;
      }
    }
    const vessel = makeFleetVessel({
      id: 'fleet-test',
      order,
      commanderId: cmdId,
      toNodeId: 1,
      hullHp: 100,
      cargo: opts?.cargo ? { ...opts.cargo } : {},
      cycleStart: NOW,
      cycleEnd: NOW + 1000,
    });
    state.fleet = [vessel];
    state.lastTick = NOW + 1000;
    state.lastPayrollAt = NOW + 1000;
    const creditsBefore = state.credits;
    const dataBefore = state.data;
    advanceSimulation(state, NOW + 1000);
    return {
      credits: state.credits - creditsBefore,
      data: state.data - dataBefore,
      hullHp: vessel.hullHp,
      cargoLeft: { ...(vessel.cargo || {}) },
    };
  }

  const traitHeavyBystander = makeCrew({
    id: 'bystander-ship',
    role: 'Quartermaster',
    traits: ['broker', 'corsair', 'astromancer', 'hullsmith'],
    morale: 90,
    assignment: { kind: 'ship' },
  });

  // Uncrewed baseline must ignore ship-assigned bystander traits on all 3 orders
  assert.deepEqual(
    runOrder('trade', null, [traitHeavyBystander], { cargo: { ferronium: 2 } }),
    runOrder('trade', null, [], { cargo: { ferronium: 2 } }),
    'uncrewed trade fleet vessel must ignore ship crew traits',
  );
  assert.deepEqual(
    runOrder('bounty', null, [traitHeavyBystander], { withBountyContract: true }),
    runOrder('bounty', null, [], { withBountyContract: true }),
    'uncrewed bounty fleet vessel must ignore ship crew traits',
  );
  assert.deepEqual(
    runOrder('explore', null, [traitHeavyBystander]),
    runOrder('explore', null, []),
    'uncrewed explore fleet vessel must ignore ship crew traits',
  );

  // Commanded vessel must ignore unrelated bystander traits
  const neutralQuartermaster = makeCrew({ id: 'cmd-qm', role: 'Quartermaster', level: 2, rank: 'Officer', traits: [], morale: 75 });
  const neutralPilot = makeCrew({ id: 'cmd-pilot', role: 'Pilot', level: 2, rank: 'Officer', traits: [], morale: 75 });
  const neutralMedic = makeCrew({ id: 'cmd-med', role: 'Medic', level: 2, rank: 'Officer', traits: [], morale: 75 });
  const neutralEngineer = makeCrew({ id: 'cmd-eng', role: 'Engineer', level: 2, rank: 'Officer', traits: [], morale: 75 });

  // Verify no unapproved new role balance bonuses were introduced (Quartermaster trade, Medic explore data)
  assert.deepEqual(
    runOrder('trade', neutralQuartermaster, [traitHeavyBystander], { cargo: { ferronium: 2 } }),
    runOrder('trade', neutralQuartermaster, [], { cargo: { ferronium: 2 } }),
  );
  assert.deepEqual(
    runOrder('trade', neutralQuartermaster, [], { cargo: { ferronium: 2 } }),
    runOrder('trade', neutralPilot, [], { cargo: { ferronium: 2 } }),
  );
  assert.deepEqual(runOrder('explore', neutralMedic, []), runOrder('explore', neutralPilot, []));

  // Verify commander's broker trait boosts real physical cargo trade revenue without printing goods
  const brokerCmd = makeCrew({ id: 'cmd-broker', role: 'Quartermaster', level: 2, rank: 'Officer', traits: ['broker'], morale: 85 });
  const corsairHullCmd = makeCrew({
    id: 'cmd-corsair',
    role: 'Pilot',
    level: 2,
    rank: 'Officer',
    traits: ['corsair', 'hullsmith'],
    morale: 85,
  });
  const astroCmd = makeCrew({ id: 'cmd-astro', role: 'Medic', level: 2, rank: 'Officer', traits: ['astromancer'], morale: 85 });

  const brokerTrade = runOrder('trade', brokerCmd, [], { cargo: { ferronium: 2 } });
  const neutralTrade = runOrder('trade', neutralQuartermaster, [], { cargo: { ferronium: 2 } });
  assert.ok(brokerTrade.credits > 0 && neutralTrade.credits > 0, 'Physical cargo sales pay real Credits from station reserves');
  assert.notDeepEqual(brokerTrade.credits, neutralTrade.credits, 'Broker commander quote is scoped to assigned commander');
  assert.deepEqual(brokerTrade.cargoLeft, {}, 'Sold cargo is physically removed from vessel hold');
  // Verify broker discount applies to buy quotes without allowing same-market flipping profit
  const { state: quoteState, stationPoi: quotePoi } = createBaselineState();
  assert.ok(
    quoteTrade('ferronium', quotePoi, 'buy', quoteState, 4, 2, [brokerCmd]).total <
      quoteTrade('ferronium', quotePoi, 'buy', quoteState, 4, 2, [neutralQuartermaster]).total,
    'Broker commander lowers buy quotes strictly within its own crew scope',
  );
  assert.ok(
    brokerTrade.credits < quoteTrade('ferronium', quotePoi, 'buy', quoteState, 4, 2, [brokerCmd]).total,
    'Anti-flip ceiling holds: sell payout stays strictly below discounted buy price',
  );

  // Verify funded bounty never prints credits beyond contract value and preserves hullsmith/Engineer wear reduction
  const bountyWithTraits = runOrder('bounty', corsairHullCmd, [], { withBountyContract: true });
  const bountyNeutral = runOrder('bounty', neutralPilot, [], { withBountyContract: true });
  assert.equal(bountyWithTraits.credits, 120, 'Bounty payout cannot exceed funded contract amount');
  assert.equal(bountyNeutral.credits, 120, 'Neutral bounty payout equals funded contract amount');
  assert.ok(bountyWithTraits.hullHp >= bountyNeutral.hullHp);

  // Verify explore awards 0 passive Research Data and 0 Credits even with Astromancer commander
  assert.equal(runOrder('explore', astroCmd, []).data, 0, 'Explore order cannot print passive Research Data');
  assert.equal(runOrder('explore', astroCmd, []).credits, 0, 'Explore order cannot print passive Credits');

  // Verify existing Engineer bounty hull-wear reduction is preserved
  const bountyEngineer = runOrder('bounty', neutralEngineer, [], { withBountyContract: true });
  assert.ok(bountyEngineer.hullHp > bountyNeutral.hullHp, 'Engineer commander should still reduce bounty hull wear');
});

test('assignCrewToFacility validates inputs before detaching and only resets consistent displaced occupants', () => {
  const { state, stationNodeId, stationPoi, hubNodeId, hubPoi } = createBaselineState();

  const alice = makeCrew({ id: 'alice', name: 'Alice', assignment: { kind: 'ship' } });
  const bob = makeCrew({ id: 'bob', name: 'Bob', assignment: { kind: 'ship' } });
  const vessel = makeFleetVessel({ id: 'fleet-1', name: 'Kestrel Courier', commanderId: null });
  state.crew.push(alice, bob);
  state.fleet.push(vessel);

  // Put Alice on claimed station
  assignCrewToFacility(state, alice.id, {
    kind: 'station',
    depth: state.sector.depth,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });
  assert.equal(stationPoi.station!.assignedCrewId, alice.id);
  assert.equal(alice.assignment.kind, 'station');

  // Invalid destinations must NOT detach Alice from her current station
  assignCrewToFacility(state, alice.id, {
    kind: 'station',
    depth: state.sector.depth,
    nodeId: stationNodeId,
    poiId: 'missing-poi',
    label: 'Missing',
  });
  assert.equal(stationPoi.station!.assignedCrewId, alice.id);
  assert.equal(alice.assignment.kind, 'station');

  assignCrewToFacility(state, alice.id, {
    kind: 'station',
    depth: state.sector.depth + 1,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });
  assert.equal(stationPoi.station!.assignedCrewId, alice.id);
  assert.equal(alice.assignment.kind, 'station');

  assignCrewToFacility(state, alice.id, {
    kind: 'fleet',
    fleetId: vessel.id,
    label: vessel.name,
  });
  assert.equal(stationPoi.station!.assignedCrewId, alice.id);
  assert.equal(alice.assignment.kind, 'station');

  // Unclaimed station must also reject without detaching
  stationPoi.station!.claimed = false;
  assignCrewToFacility(state, alice.id, {
    kind: 'station',
    depth: state.sector.depth,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });
  assert.equal(stationPoi.station!.assignedCrewId, alice.id);
  assert.equal(alice.assignment.kind, 'station');
  stationPoi.station!.claimed = true;

  // Normal replacement: assign Bob (currently on fleet) to Alice's station -> Bob detached from fleet, Alice reset to ship
  assignFleetCommander(state, vessel.id, bob.id, NOW);
  assert.equal(vessel.commanderId, bob.id);
  assignCrewToFacility(state, bob.id, {
    kind: 'station',
    depth: state.sector.depth,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });
  assert.equal(vessel.commanderId, null);
  assert.equal(stationPoi.station!.assignedCrewId, bob.id);
  assert.deepEqual(alice.assignment, { kind: 'ship' });
  assert.equal(bob.assignment.kind, 'station');

  // Inconsistent stored reference guard (Refinement 2):
  // Simulate corrupted state where hub outpostCrewId points to Bob, even though Bob's assignment is station
  const outpostAssign = {
    kind: 'outpost' as const,
    depth: state.sector.depth,
    nodeId: hubNodeId,
    poiId: hubPoi.id,
    label: hubPoi.name,
  };
  hubPoi.hub!.outpostCrewId = bob.id;
  assignCrewToFacility(state, alice.id, outpostAssign);
  assert.equal(hubPoi.hub!.outpostCrewId, alice.id);
  assert.deepEqual(alice.assignment, outpostAssign);
  assert.equal(bob.assignment.kind, 'station', 'mismatched occupant assignment must NOT be overwritten');

  // Same inconsistent guard on station: station points to Alice (whose assignment is hub outpost)
  stationPoi.station!.assignedCrewId = alice.id;
  const charlie = makeCrew({ id: 'charlie', name: 'Charlie', assignment: { kind: 'ship' } });
  state.crew.push(charlie);
  assignCrewToFacility(state, charlie.id, {
    kind: 'station',
    depth: state.sector.depth,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });
  assert.equal(stationPoi.station!.assignedCrewId, charlie.id);
  assert.deepEqual(alice.assignment, outpostAssign, 'station replacement must not clobber mismatched outpost assignment');
});

test('assignFleetCommander validates before detaching and cleans active-sector references', () => {
  const { state, stationNodeId, stationPoi } = createBaselineState();
  const alice = makeCrew({ id: 'alice', name: 'Alice', assignment: { kind: 'ship' } });
  const bob = makeCrew({ id: 'bob', name: 'Bob', assignment: { kind: 'ship' } });
  const vessel = makeFleetVessel({ id: 'fleet-1', name: 'Kestrel Courier', commanderId: null });
  state.crew.push(alice, bob);
  state.fleet.push(vessel);

  assignFleetCommander(state, vessel.id, alice.id, NOW);
  assert.equal(vessel.commanderId, alice.id);
  assert.equal(alice.assignment.kind, 'fleet');

  // Invalid commander candidates (Captain / nonexistent / busy crew) must preserve Alice on fleet-1
  const captain = state.crew.find((c) => c.rank === 'Captain')!;
  assignFleetCommander(state, vessel.id, captain.id, NOW);
  assignFleetCommander(state, vessel.id, 'nonexistent-id', NOW);
  state.missions.push({
    id: 'm-bob',
    scope: 'sector',
    kind: 'crew',
    nodeId: 1,
    crewId: bob.id,
    label: 'Bob mission',
    startTime: NOW,
    endTime: NOW + 5000,
    durationSec: 5,
    ready: false,
  });
  assignFleetCommander(state, vessel.id, bob.id, NOW);

  assert.equal(vessel.commanderId, alice.id);
  assert.deepEqual(alice.assignment, { kind: 'fleet', fleetId: vessel.id, label: vessel.name });

  // Valid transfer from station -> fleet clears station reference and detaches Alice to ship
  state.missions = [];
  assignCrewToFacility(state, bob.id, {
    kind: 'station',
    depth: state.sector.depth,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });
  assert.equal(stationPoi.station!.assignedCrewId, bob.id);

  assignFleetCommander(state, vessel.id, bob.id, NOW);
  assert.equal(stationPoi.station!.assignedCrewId, null);
  assert.equal(vessel.commanderId, bob.id);
  assert.equal(bob.assignment.kind, 'fleet');
  assert.deepEqual(alice.assignment, { kind: 'ship' });
});

test('dismissCrewMember clears matching references and never clobbers another crew member on stale or cross-sector assignments', () => {
  const { state, stationNodeId, stationPoi, hubNodeId, hubPoi } = createBaselineState();
  const alice = makeCrew({ id: 'alice', name: 'Alice', assignment: { kind: 'ship' } });
  const staleCrew = makeCrew({
    id: 'stale-crew',
    name: 'Stale',
    // Points to same nodeId/poiId as Alice's station, e.g. from another sector depth
    assignment: { kind: 'station', depth: state.sector.depth + 1, nodeId: stationNodeId, poiId: stationPoi.id, label: stationPoi.name },
  });
  const staleFleetCrew = makeCrew({
    id: 'stale-fleet',
    name: 'StaleFleet',
    assignment: { kind: 'fleet', fleetId: 'fleet-1', label: 'Kestrel Courier' },
  });
  const vessel = makeFleetVessel({ id: 'fleet-1', name: 'Kestrel Courier', commanderId: null });

  state.crew.push(alice, staleCrew, staleFleetCrew);
  state.fleet.push(vessel);

  assignCrewToFacility(state, alice.id, {
    kind: 'station',
    depth: state.sector.depth,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });

  // Dismissing staleCrew must NOT evict Alice from the active-sector station
  dismissCrewMember(state, staleCrew.id, NOW);
  assert.equal(stationPoi.station!.assignedCrewId, alice.id);

  // Move Alice onto fleet-1 and dismiss staleFleetCrew -> fleet-1 must stay commanded by Alice
  assignFleetCommander(state, vessel.id, alice.id, NOW);
  assert.equal(vessel.commanderId, alice.id);
  dismissCrewMember(state, staleFleetCrew.id, NOW);
  assert.equal(vessel.commanderId, alice.id);

  // Now assign Bob to outpost with outpostCrewId matching, then dismiss Bob -> outpostCrewId cleared cleanly
  const bob = makeCrew({ id: 'bob', name: 'Bob', assignment: { kind: 'ship' } });
  state.crew.push(bob);
  assignCrewToFacility(state, bob.id, {
    kind: 'outpost',
    depth: state.sector.depth,
    nodeId: hubNodeId,
    poiId: hubPoi.id,
    label: hubPoi.name,
  });
  assert.equal(hubPoi.hub!.outpostCrewId, bob.id);
  dismissCrewMember(state, bob.id, NOW);
  assert.equal(hubPoi.hub!.outpostCrewId, null);

  // Dismissing Alice clears fleet commanderId
  dismissCrewMember(state, alice.id, NOW);
  assert.equal(vessel.commanderId, null);
});

test('cross-sector reassignment and dismissal clear stored sectorsByDepth references without disturbing unrelated crew', () => {
  const { state, stationNodeId, stationPoi, hubNodeId, hubPoi } = createBaselineState();
  const alice = makeCrew({ id: 'alice', name: 'Alice', assignment: { kind: 'ship' } });
  const bob = makeCrew({ id: 'bob', name: 'Bob', assignment: { kind: 'ship' } });
  const bystander = makeCrew({ id: 'bystander', name: 'Bystander', assignment: { kind: 'ship' } });
  const staleCrossSector = makeCrew({
    id: 'stale-cross',
    name: 'StaleCross',
    // Stale record pointing at Bystander's Sector 1 outpost
    assignment: { kind: 'outpost', depth: 1, nodeId: hubNodeId, poiId: hubPoi.id, label: hubPoi.name },
  });
  state.crew.push(alice, bob, bystander, staleCrossSector);

  // Assign Alice to Sector 1 station, Bob to ship (later dismissed from Sector 1 outpost), and Bystander to Sector 1 outpost
  assignCrewToFacility(state, alice.id, {
    kind: 'station',
    depth: 1,
    nodeId: stationNodeId,
    poiId: stationPoi.id,
    label: stationPoi.name,
  });
  assignCrewToFacility(state, bystander.id, {
    kind: 'outpost',
    depth: 1,
    nodeId: hubNodeId,
    poiId: hubPoi.id,
    label: hubPoi.name,
  });
  assert.equal(stationPoi.station!.assignedCrewId, alice.id);
  assert.equal(hubPoi.hub!.outpostCrewId, bystander.id);

  // Chart two outer Sector 1 systems so executeSectorJump unlocks and enters Sector 2
  const outerNodes = state.sector.nodes.filter((n) => n.id !== 0);
  outerNodes[0].revealed = true;
  outerNodes[0].charted = true;
  outerNodes[1].revealed = true;
  outerNodes[1].charted = true;

  executeSectorJump(state, NOW + 10_000);
  assert.equal(state.sector.depth, 2);

  // Find a Sector 2 station and claim it so we can reassign Alice there
  let s2StationNodeId = -1;
  let s2StationPoi: SystemPoi | undefined;
  for (const node of state.sector.nodes) {
    const st = node.system.pois.find((p) => p.kind === 'base' && p.station);
    if (st?.station) {
      st.station.claimed = true;
      s2StationNodeId = node.id;
      s2StationPoi = st;
      break;
    }
  }
  assert.ok(s2StationPoi && s2StationPoi.station, 'expected a station POI in Sector 2');

  // Reassign Alice from Sector 1 station to Sector 2 station while in Sector 2
  assignCrewToFacility(
    state,
    alice.id,
    {
      kind: 'station',
      depth: 2,
      nodeId: s2StationNodeId,
      poiId: s2StationPoi.id,
      label: s2StationPoi.name,
    },
    NOW + 20_000,
  );
  assert.equal(alice.assignment.kind, 'station');
  assert.equal(s2StationPoi.station.assignedCrewId, alice.id);

  // Also test stale/mismatched cross-sector cleanup: reassigning/dismissing staleCrossSector in Sector 2
  // must NOT disturb Bystander's outpost reference stored in Sector 1
  assignCrewToFacility(state, staleCrossSector.id, { kind: 'ship' }, NOW + 21_000);
  dismissCrewMember(state, staleCrossSector.id, NOW + 22_000);

  // Return to Sector 1 and verify Alice's old station no longer references Alice, while Bystander remains intact
  visitUnlockedSector(state, 1, NOW + 30_000);
  assert.equal(state.sector.depth, 1);

  const reloadedStationPoi = state.sector.nodes
    .find((n) => n.id === stationNodeId)
    ?.system.pois.find((p) => p.id === stationPoi.id);
  const reloadedHubPoi = state.sector.nodes
    .find((n) => n.id === hubNodeId)
    ?.system.pois.find((p) => p.id === hubPoi.id);

  assert.ok(reloadedStationPoi?.station);
  assert.ok(reloadedHubPoi?.hub);
  assert.equal(reloadedStationPoi.station.assignedCrewId, null, 'reassigned Sector 1 station should clear Alice');
  assert.equal(reloadedHubPoi.hub.outpostCrewId, bystander.id, 'unrelated Sector 1 outpost assignment must stay intact');

  // Repeat cross-sector scenario for dismissal:
  // Put Bob on the Sector 1 station, return to Sector 2, dismiss Bob, then return to Sector 1
  assignCrewToFacility(
    state,
    bob.id,
    {
      kind: 'station',
      depth: 1,
      nodeId: stationNodeId,
      poiId: stationPoi.id,
      label: stationPoi.name,
    },
    NOW + 40_000,
  );
  assert.equal(reloadedStationPoi.station.assignedCrewId, bob.id);

  visitUnlockedSector(state, 2, NOW + 50_000);
  assert.equal(state.sector.depth, 2);

  dismissCrewMember(state, bob.id, NOW + 60_000);
  assert.equal(state.crew.some((c) => c.id === bob.id), false);

  visitUnlockedSector(state, 1, NOW + 70_000);
  assert.equal(state.sector.depth, 1);

  const reloadedStationAfterDismiss = state.sector.nodes
    .find((n) => n.id === stationNodeId)
    ?.system.pois.find((p) => p.id === stationPoi.id);
  const reloadedHubAfterDismiss = state.sector.nodes
    .find((n) => n.id === hubNodeId)
    ?.system.pois.find((p) => p.id === hubPoi.id);

  assert.ok(reloadedStationAfterDismiss?.station);
  assert.ok(reloadedHubAfterDismiss?.hub);
  assert.equal(reloadedStationAfterDismiss.station.assignedCrewId, null, 'dismissed Bob must be cleared from Sector 1 station');
  assert.equal(reloadedHubAfterDismiss.hub.outpostCrewId, bystander.id, 'unrelated Bystander assignment must remain intact after dismissal');
});

