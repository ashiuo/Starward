import test from 'node:test';
import assert from 'node:assert/strict';
import { createFreshState } from '../src/scripts/state';
import { advanceFactionTraffic, getFactionTrafficRoutes, getTrafficPosition } from '../src/scripts/factionTraffic';
import { realMsToStarwardMs } from '../src/scripts/calendar';
import { renderStarMap } from '../src/ui/starMap';

test('Faction traffic uses visible routes and respects simulation pause', () => {
  const state = createFreshState('slot-1', Date.now());
  const node = state.sector.nodes[0];
  const routes = getFactionTrafficRoutes(node);
  assert.deepEqual(routes.map(r => r.faction), ['league', 'guild']);
  const first = getTrafficPosition(routes[0], state, state.lastTick);
  state.calendar.speed = 0;
  assert.deepEqual(getTrafficPosition(routes[0], state, state.lastTick + 500), getTrafficPosition(routes[0], state, state.lastTick));
  assert.ok(Number.isFinite(first.x));
  assert.match(renderStarMap(state, node.id), /faction-traffic/);
});

test('Faction deliveries move existing stock between unclaimed same-faction markets', () => {
  const state = createFreshState('slot-1', Date.now());
  const node = state.sector.nodes[0];
  node.entered = true;
  const original = node.system.pois.find(p => p.station && !p.station.claimed)!;
  const second = structuredClone(original);
  second.id = 'test-market';
  second.station!.faction = 'league';
  original.station!.faction = 'league';
  original.station!.market.produces = ['water'];
  original.station!.market.stock.water = 10;
  second.station!.market.consumes = ['water'];
  second.station!.market.stock.water = 0;
  node.system.pois.push(second);
  const route = getFactionTrafficRoutes(node).find(r => r.faction === 'league')!;
  assert.ok(route.cargo);
  const period = realMsToStarwardMs(120000, 1);
  const arrival = (1.46 - route.phase) * period;
  advanceFactionTraffic(state, arrival - 1, arrival + 1);
  assert.equal(original.station!.market.stock.water, 7);
  assert.equal(second.station!.market.stock.water, 3);
  second.station!.claimed = true;
  advanceFactionTraffic(state, arrival + 1, arrival + period + 1);
  assert.equal(second.station!.market.stock.water, 3);
});
