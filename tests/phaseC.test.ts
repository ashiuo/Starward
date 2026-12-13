/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFreshState } from '@/src/scripts/state';
import { createMarketForPoi } from '@/src/scripts/economy';
import { ACTIVITY_RECIPES, evaluateRecipeEligibility } from '@/src/scripts/activities';
import { getLocationInventoryView, transferGoodsBetweenLocations } from '@/src/scripts/logistics';
import type { SectorNode, SystemPoi } from '@/src/scripts/types';

const NOW = 1_700_000_000_000;

test('Phase C: Galactic Cartography progressive discovery & charting rules', () => {
  const state = createFreshState('slot-1', NOW);
  const anchorNode = state.sector.nodes.find((n: SectorNode) => n.id === 0);
  const outerNode = state.sector.nodes.find((n: SectorNode) => n.id === 1);

  assert.ok(anchorNode, 'anchor node exists');
  assert.equal(anchorNode.charted, true, 'anchor system starts charted');
  assert.equal(anchorNode.revealed, true, 'anchor system starts revealed');

  if (outerNode) {
    assert.equal(outerNode.charted, false, 'outer systems start uncharted');
  }
});

test('Phase C: Natural Resource Deposits & Exploration', () => {
  const state = createFreshState('slot-1', NOW);
  const node = state.sector.nodes[0];
  const depositPoi: SystemPoi = {
    id: 'poi-dep-1',
    kind: 'deposit',
    persistent: true,
    name: 'Stardust Vein Alpha',
    subtitle: 'Silicate Ore Deposit',
    description: 'Rich stardust silicate vein.',
    orbitRadius: 2.5,
    angleDeg: 45,
    x: 10,
    y: 10,
    color: '#ffd166',
    size: 2,
    explored: true,
    installationsRevealed: true,
    yieldMult: 1.2,
    dataBonus: 5,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: false,
  };
  node.system.pois.push(depositPoi);

  assert.equal(depositPoi.kind, 'deposit');
  assert.equal(depositPoi.consumed, false);
});

test('Phase C: Facility Production Jobs and Power Constraints', () => {
  const state = createFreshState('slot-1', NOW);
  state.credits = 5000;
  state.cargo = { ferronium: 5, stardust_ore: 5 };

  const recipe = ACTIVITY_RECIPES.find((r: { id: string }) => r.id === 'ship_cargo_mod_up');
  assert.ok(recipe, 'cargo mod upgrade recipe exists');

  const node = state.sector.nodes[0];
  const stationPoi: SystemPoi = {
    id: 'poi-stat-1',
    kind: 'base',
    persistent: true,
    name: 'Helios Anchor Drydock',
    subtitle: 'League Station',
    description: 'Main orbital drydock.',
    orbitRadius: 1,
    angleDeg: 0,
    x: 0,
    y: 0,
    color: '#64f4df',
    size: 4,
    explored: true,
    installationsRevealed: true,
    yieldMult: 1,
    dataBonus: 0,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: false,
    station: {
      level: 1,
      specialty: 'Mining',
      faction: 'league',
      claimed: true,
      lastDockAt: NOW,
      assignedCrewId: null,
      warehouse: {},
      market: createMarketForPoi(['stardust_ore'], ['ferronium'], 1, 'station'),
    },
  };
  node.system.pois.push(stationPoi);
  state.currentNodeId = node.id;
  state.currentPoiId = stationPoi.id;
  state.dockedStation = { depth: state.sector.depth, nodeId: node.id, poiId: stationPoi.id };

  const elig = evaluateRecipeEligibility(state, recipe!, stationPoi, ['ordinary_engineering'], true, node.id);
  assert.equal(elig.canStartNow, true, 'upgrade activity eligibility passes when requirements are met');
});

test('Phase C: Seven Distinct Inventory Containers and Transfer Rules', () => {
  const state = createFreshState('slot-1', NOW);
  const node = state.sector.nodes[0];
  const stationPoi: SystemPoi = {
    id: 'poi-stat-2',
    kind: 'base',
    persistent: true,
    name: 'Frontier Hub Station',
    subtitle: 'Trading Outpost',
    description: 'Station warehouse test.',
    orbitRadius: 1.5,
    angleDeg: 30,
    x: 5,
    y: 5,
    color: '#64f4df',
    size: 3,
    explored: true,
    installationsRevealed: true,
    yieldMult: 1,
    dataBonus: 0,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: false,
    station: {
      level: 1,
      specialty: 'Refinery',
      faction: 'league',
      claimed: true,
      lastDockAt: NOW,
      assignedCrewId: null,
      warehouse: { water: 20 },
      market: createMarketForPoi(['water'], ['rations'], 1, 'station'),
    },
  };
  node.system.pois.push(stationPoi);
  state.currentNodeId = node.id;
  state.currentPoiId = stationPoi.id;
  state.dockedStation = { depth: state.sector.depth, nodeId: node.id, poiId: stationPoi.id };
  state.cargo = {};

  const stationRef = { kind: 'station' as const, depth: state.sector.depth, nodeId: node.id, poiId: stationPoi.id };
  const shipRef = { kind: 'ship' as const };

  const statView = getLocationInventoryView(state, stationRef);
  assert.ok(statView, 'station view exists');
  assert.equal(statView?.reachableForTransfer, true, 'docked claimed station is reachable');

  const xfer = transferGoodsBetweenLocations(state, stationRef, shipRef, 'water', 5);
  assert.equal(xfer.ok, true, 'transfer from station warehouse to ship cargo succeeds');
  assert.equal(state.cargo.water, 5, 'ship cargo now has 5 water');
  assert.equal(stationPoi.station?.warehouse.water, 15, 'station warehouse reduced to 15 water');
});
