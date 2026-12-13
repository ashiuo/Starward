/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { buyHubGood, sellHubGood } from '../src/scripts/engine';
import { createMarketForPoi, getTradeFeeRate, quoteTrade } from '../src/scripts/economy';
import { GOODS_LIST, type GoodId } from '../src/scripts/goods';
import { INITIAL_PRICES } from '../src/scripts/initialPrices';
import { createFreshState } from '../src/scripts/state';
import type { GameState, SystemPoi } from '../src/scripts/types';

const NOW = 1_700_000_000_000;

function makeTradeWorld(opts: { ownedStation?: boolean } = {}): { state: GameState; poi: SystemPoi; nodeId: number } {
  const state = createFreshState('slot-1', NOW) as GameState;
  const node = state.sector.nodes[0];
  const market = createMarketForPoi(['rations', 'water'], ['medicines', 'ferronium'], state.sector.depth);
  const poi = {
    id: 'test-poi',
    kind: opts.ownedStation ? 'base' : 'planet',
    persistent: true,
    name: 'Test Market',
    subtitle: '',
    description: '',
    orbitRadius: 1,
    angleDeg: 0,
    x: 0,
    y: 0,
    color: '#fff',
    size: 1,
    explored: true,
    installationsRevealed: true,
    commercialFacilityDiscovered: true,
    hasCommercialInfrastructure: true,
    yieldMult: 1,
    dataBonus: 0,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: false,
  } as unknown as SystemPoi;
  if (opts.ownedStation) {
    poi.station = {
      level: 1,
      specialty: 'Mining',
      faction: 'league',
      claimed: true,
      lastDockAt: 0,
      assignedCrewId: null,
      warehouse: {},
      market,
    } as SystemPoi['station'];
  } else {
    poi.hub = {
      archetype: 'Frontier',
      faction: 'league',
      surplus: [],
      demand: [],
      outpostSettled: false,
      outpostLevel: 0,
      outpostCrewId: null,
      market,
    } as SystemPoi['hub'];
  }
  node.system.pois.push(poi);
  state.localPosition = { nodeId: node.id, x: 0, y: 0, headingDeg: 0 };
  state.currentPoiId = poi.id;
  state.dockedStation = opts.ownedStation ? { depth: state.sector.depth, nodeId: node.id, poiId: poi.id } : null;
  state.credits = 1_000_000;
  state.cargo = {};
  return { state, poi, nodeId: node.id };
}

test('fees: every buy and sell pays a fee, owned stations pay less', () => {
  const hub = makeTradeWorld();
  const owned = makeTradeWorld({ ownedStation: true });
  const hubFee = getTradeFeeRate(hub.poi);
  const ownedFee = getTradeFeeRate(owned.poi);
  assert.equal(hubFee, INITIAL_PRICES.economy.tradeFeeRate);
  assert.ok(ownedFee > 0, 'owned stations still charge a (smaller) fee');
  assert.ok(ownedFee < hubFee, 'owned stations get a discount');

  const before = hub.state.credits;
  const out = buyHubGood(hub.state, hub.nodeId, hub.poi.id, 'water', 3, NOW);
  assert.ok(out.toast?.includes('fee'), 'toast mentions the fee');
  assert.ok(hub.state.credits < before);
  const order = quoteTrade('water', hub.poi, 'buy', hub.state, 0, 3);
  assert.ok(order.fee > 0);
});

test('large orders push the price up (per-unit ladder)', () => {
  const { state, poi } = makeTradeWorld();
  const one = quoteTrade('water', poi, 'buy', state, 0, 1);
  const many = quoteTrade('water', poi, 'buy', state, 0, 10);
  assert.ok(many.qty >= 5);
  assert.ok(many.total / many.qty >= one.total, 'average unit price of a big order is not cheaper than the first unit');
});

test('selling a big batch earns less per unit than selling one', () => {
  const { state, poi } = makeTradeWorld();
  const one = quoteTrade('medicines', poi, 'sell', state, 0, 1);
  const many = quoteTrade('medicines', poi, 'sell', state, 0, 10);
  assert.ok(many.total / 10 <= one.total);
});

test('no same-market profit: buying then selling back always loses credits', () => {
  for (const owned of [false, true]) {
    for (const g of GOODS_LIST) {
      for (const startStock of [0, 1, 3, 6, 9, 12, 15, 20]) {
        for (const qty of [1, 3, 8]) {
          const w = makeTradeWorld({ ownedStation: owned });
          const market = (w.poi.hub?.market || w.poi.station?.market)!;
          market.stock[g.id as GoodId] = startStock;
          const startCredits = w.state.credits;
          const bought = Math.min(qty, Math.floor(startStock));
          if (bought <= 0) continue;
          buyHubGood(w.state, w.nodeId, w.poi.id, g.id as GoodId, qty, NOW);
          const held = w.state.cargo[g.id as GoodId] || 0;
          sellHubGood(w.state, w.nodeId, w.poi.id, g.id as GoodId, held, NOW);
          assert.ok(
            w.state.credits <= startCredits,
            `profit from flipping ${g.id} (owned=${owned}, stock=${startStock}, qty=${qty}): ${w.state.credits - startCredits}`,
          );
        }
      }
    }
  }
});

test('repeated flipping never grows credits', () => {
  const w = makeTradeWorld();
  const start = w.state.credits;
  for (let i = 0; i < 60; i++) {
    for (const id of ['medicines', 'water', 'rations', 'ferronium'] as GoodId[]) {
      buyHubGood(w.state, w.nodeId, w.poi.id, id, 5, NOW + i);
      sellHubGood(w.state, w.nodeId, w.poi.id, id, w.state.cargo[id] || 0, NOW + i);
    }
  }
  assert.ok(w.state.credits <= start, `credits grew by ${w.state.credits - start}`);
});

test('routes still pay: buy at a producer, sell at a consumer for a profit', () => {
  const a = makeTradeWorld();
  const b = makeTradeWorld();
  const mA = a.poi.hub!.market;
  const mB = b.poi.hub!.market;
  mA.produces = ['medicines'];
  mA.consumes = ['rations'];
  mA.stock.medicines = 14; // plentiful at A (producer)
  mB.stock.medicines = 2; // scarce at B (consumer)
  const buyOrder = quoteTrade('medicines', a.poi, 'buy', a.state, 0, 5);
  const sellOrder = quoteTrade('medicines', b.poi, 'sell', b.state, 0, 5);
  assert.ok(sellOrder.total > buyOrder.total, `route should be profitable: buy ${buyOrder.total}, sell ${sellOrder.total}`);
});

test('buying fails cleanly when the player cannot afford the fee-inclusive total', () => {
  const w = makeTradeWorld();
  w.state.credits = 5;
  const out = buyHubGood(w.state, w.nodeId, w.poi.id, 'medicines', 2, NOW);
  assert.equal(out.sound, 'warn');
  assert.equal(w.state.credits, 5);
  assert.equal(w.state.cargo.medicines || 0, 0);
});
