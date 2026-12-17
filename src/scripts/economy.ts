import { getGoodDef, GOODS_LIST, type GoodId } from './goods';
import { INITIAL_PRICES } from './initialPrices';
import { isHeliosAnchorStation } from './state';
import { aggregateShipTraitEffects } from './traits';
import type {
  FactionId,
  GameState,
  HubArchetype,
  MarketState,
  SectorNode,
  StationSpecialty,
  SystemPoi,
} from './types';

export interface FactionMeta {
  id: FactionId;
  name: string;
  shortName: string;
  color: string;
  motto: string;
  perkSummary: string;
}

export const FACTIONS_CATALOG: Record<FactionId, FactionMeta> = {
  league: {
    id: 'league',
    name: 'Frontier Trade League',
    shortName: 'Frontier League',
    color: '#64f4df',
    motto: 'Open lanes, stocked colonies, fair tariffs.',
    perkSummary: 'Standing improves Colony Hub prices and rewards steady supply deliveries.',
  },
  guild: {
    id: 'guild',
    name: 'Aethel Science Guild',
    shortName: 'Aethel Guild',
    color: '#9ec5ff',
    motto: 'Every horizon charted; every ore analyzed.',
    perkSummary: 'High Guild standing boosts Refinery Research Data output and Exploration telemetry.',
  },
  syndicate: {
    id: 'syndicate',
    name: 'Iron Belt Syndicate',
    shortName: 'Iron Syndicate',
    color: '#ffb469',
    motto: 'Control the vein, dictate the price.',
    perkSummary: 'Respects Bounty patrols, Ore monopolies, and aggressive scarcity speculation.',
  },
};

export const HUB_CHAINS: Record<HubArchetype, { produces: GoodId[]; consumes: GoodId[] }> = {
  Agrarian: {
    produces: ['rations', 'water', 'plants'],
    consumes: ['vitamins', 'stardust_ore', 'volatile_gas'],
  },
  Industrial: {
    produces: ['ferronium', 'precision_alloys', 'rarium'],
    consumes: ['rations', 'water', 'stardust_ore'],
  },
  Medical: {
    produces: ['vitamins', 'medicines', 'plants'],
    consumes: ['water', 'industrial_chemicals', 'aetherium'],
  },
  Frontier: {
    produces: ['water', 'rations', 'volatile_gas'],
    consumes: ['medicines', 'ferronium', 'sparklight'],
  },
  Research: {
    produces: ['photonic_circuits', 'vitamins', 'aetherium'],
    consumes: ['sparklight', 'industrial_chemicals', 'voidium'],
  },
};

export const STATION_CHAINS: Record<StationSpecialty, { produces: GoodId[]; consumes: GoodId[] }> = {
  Mining: {
    produces: ['stardust_ore', 'ferronium', 'sparklight'],
    consumes: ['rations', 'water', 'medicines'],
  },
  Refinery: {
    produces: ['industrial_chemicals', 'precision_alloys', 'rarium'],
    consumes: ['stardust_ore', 'volatile_gas', 'water'],
  },
  Orbital: {
    produces: ['rations', 'water', 'ship_components'],
    consumes: ['precision_alloys', 'photonic_circuits', 'medicines'],
  },
  Research: {
    produces: ['photonic_circuits', 'aetherium', 'vitamins'],
    consumes: ['plants', 'rarium', 'industrial_chemicals'],
  },
};

export function createMarketForPoi(
  produces: GoodId[],
  consumes: GoodId[],
  depth: number,
  kind: 'hub' | 'station' = 'hub',
): MarketState {
  const stock: Partial<Record<GoodId, number>> = {};
  const maxStockUnits = 18 + depth * 2;
  for (const g of GOODS_LIST) {
    if (produces.includes(g.id)) {
      stock[g.id] = Math.min(maxStockUnits, 10 + depth * 2);
    } else if (consumes.includes(g.id)) {
      stock[g.id] = 3 + Math.min(3, depth);
    } else {
      stock[g.id] = Math.min(maxStockUnits, 4 + Math.floor(depth / 2));
    }
  }
  const baseReserve = kind === 'station' ? 1200 + depth * 600 : 900 + depth * 450;
  return {
    produces: [...produces],
    consumes: [...consumes],
    stock,
    maxStockUnits,
    creditReserve: baseReserve,
    maxCreditReserve: baseReserve * 3,
    lastTickAt: 0,
  };
}

export function getPoiFaction(poi: SystemPoi): FactionId {
  if (poi.hub) return poi.hub.faction;
  if (poi.station) return poi.station.faction;
  return 'league';
}

export function getTotalHoardedQty(state: GameState, goodId: GoodId): number {
  let total = state.cargo[goodId] || 0;
  for (const node of state.sector.nodes) {
    for (const poi of node.system.pois) {
      if (poi.station && (poi.station.claimed || isHeliosAnchorStation(state.sector.depth, node.id, poi.id))) {
        total += poi.station.warehouse?.[goodId] || 0;
      }
    }
  }
  return total;
}

export function getSectorAvailableSupply(state: GameState, goodId: GoodId): number {
  let total = 0;
  for (const node of state.sector.nodes) {
    if (!node.revealed) continue;
    for (const poi of node.system.pois) {
      const market = poi.hub?.market || poi.station?.market;
      if (market) {
        total += market.stock[goodId] || 0;
      }
    }
  }
  return total;
}

export function isMarketCornered(state: GameState, goodId: GoodId): boolean {
  const hoarded = getTotalHoardedQty(state, goodId);
  if (hoarded < INITIAL_PRICES.economy.monopolyStockThreshold) return false;
  const openSupply = Math.max(getSectorAvailableSupply(state, goodId), 28);
  return hoarded >= openSupply * 0.45;
}

export function tickSectorMarkets(state: GameState, elapsedSec: number, now = Date.now()): void {
  if (elapsedSec <= 0) return;
  const cycleProgress = elapsedSec / INITIAL_PRICES.economy.marketTickSec;
  if (cycleProgress <= 0) return;

  for (const node of state.sector.nodes) {
    for (const poi of node.system.pois) {
      const market = poi.hub?.market || poi.station?.market;
      if (!market) continue;

      const cap = market.maxStockUnits ?? (18 + state.sector.depth * 2);
      const locationPowered = poi.locationPower ? poi.locationPower.operational : true;

      let starvedInputs = 0;
      let consumedUnits = 0;
      for (const req of market.consumes) {
        const cur = market.stock[req] ?? 0;
        if (cur < 1) {
          starvedInputs++;
        } else if (locationPowered) {
          const delta = Math.min(cur, 0.18 * cycleProgress);
          market.stock[req] = Math.max(0, Number((cur - delta).toFixed(2)));
          consumedUnits += delta;
        }
      }

      // Grounded production: 0 synthetic output if all required inputs are starved or location is unpowered
      const hasExtractionFacility = Boolean(
        poi.facilities?.some(
          (f) =>
            f.enabled &&
            (f.facilityType === 'mine' || f.facilityType === 'water_extractor' || f.facilityType === 'atmospheric_harvester'),
        ),
      );
      const inputHealth =
        market.consumes.length > 0
          ? Math.max(0, 1 - starvedInputs / market.consumes.length)
          : 1;
      const healthRatio = !locationPowered
        ? 0
        : inputHealth > 0
          ? inputHealth
          : hasExtractionFacility
            ? 0.2
            : 0;

      let producedUnits = 0;
      if (healthRatio > 0) {
        for (const prod of market.produces) {
          const cur = market.stock[prod] ?? 0;
          if (cur < cap) {
            const boost = poi.station?.claimed ? 1.25 : 1;
            const next = Math.min(cap, Number((cur + 0.36 * healthRatio * boost * cycleProgress).toFixed(2)));
            producedUnits += Math.max(0, next - cur);
            market.stock[prod] = next;
          }
        }
      }

      // Liquidity recovers only via genuine commercial turnover (consumption + production), capped strictly at maxCreditReserve
      const defaultMax = poi.station ? (1200 + state.sector.depth * 600) * 3 : (900 + state.sector.depth * 450) * 3;
      const maxRes = market.maxCreditReserve ?? defaultMax;
      const curRes = market.creditReserve ?? Math.round(maxRes / 3);
      if (curRes < maxRes && locationPowered && (consumedUnits > 0 || producedUnits > 0)) {
        const turnoverFactor = Math.min(1, (consumedUnits + producedUnits) * 0.5);
        const regen = Math.max(0, (maxRes - curRes) * 0.08 * Math.max(healthRatio, turnoverFactor) * cycleProgress);
        market.creditReserve = Math.min(maxRes, Math.round(curRes + regen));
      }

      market.lastTickAt = now;
    }
  }
}

export function getFactionDiscountMult(rep: number, side: 'buy' | 'sell'): number {
  const clamped = Math.max(-100, Math.min(100, rep));
  if (side === 'buy') {
    return 1 - clamped * 0.0014;
  }
  return 1 + clamped * 0.0016;
}

export function getDynamicMarketPrice(
  goodId: GoodId,
  market: MarketState,
  faction: FactionId,
  side: 'buy' | 'sell',
  state: GameState,
  tradePool: number,
): {
  price: number;
  stock: number;
  monopolyCornered: boolean;
  scarcityMult: number;
} {
  const def = getGoodDef(goodId);
  const stock = Math.floor(market.stock[goodId] ?? 5);
  const isProd = market.produces.includes(goodId);
  const isCons = market.consumes.includes(goodId);
  const traits = aggregateShipTraitEffects(state.crew);

  const depthScale =
    def.category === 'mineral' ? 1 + (state.sector.depth - 1) * 0.14 : 1 + (state.sector.depth - 1) * 0.08;
  const rep = state.reputation[faction] || 0;
  const repMult = getFactionDiscountMult(rep, side);
  const cornered = isMarketCornered(state, goodId);

  const rawScarcity = stock <= 0 ? 1.68 : stock <= 2 ? 1.44 : stock <= 4 ? 1.22 : stock >= 14 ? 0.78 : 1.0;
  const monopolyBoost = cornered && side === 'sell' ? 1.32 : 1.0;
  const scarcityMult = Math.min(
    INITIAL_PRICES.economy.maxScarcityMult,
    Number((rawScarcity * monopolyBoost).toFixed(2)),
  );

  if (side === 'buy') {
    const baseRoleMult = isProd ? 0.68 : isCons ? 1.34 : 1.06;
    const buyScarcity = stock <= 1 ? 1.45 : stock <= 3 ? 1.2 : stock >= 12 ? 0.85 : 1.0;
    const tradeDiscount = Math.min(0.18, tradePool * 0.015) + Math.max(0, traits.tradeMult - 1) * 0.35;
    const price = Math.max(
      5,
      Math.round(
        def.baseCredits * depthScale * baseRoleMult * buyScarcity * repMult * Math.max(0.7, 1 - tradeDiscount),
      ),
    );
    return { price, stock, monopolyCornered: cornered, scarcityMult: buyScarcity };
  }

  const baseSellMult = isCons ? 1.54 : isProd ? 0.72 : 0.94;
  const tradeBoost = Math.min(0.24, tradePool * 0.022) + (traits.tradeMult - 1);
  const oversupplyTrim = stock >= 16 ? 0.76 : 1;
  const rawSell =
    def.baseCredits *
    depthScale *
    baseSellMult *
    scarcityMult *
    oversupplyTrim *
    repMult *
    Math.max(0.8, 1 + tradeBoost);

  return {
    price: Math.max(5, Math.round(rawSell)),
    stock,
    monopolyCornered: cornered,
    scarcityMult,
  };
}

export type NodeHeatStatus = 'surplus' | 'shortage' | 'neutral';

export function getNodeEconomyHeat(node: SectorNode): {
  status: NodeHeatStatus;
  shortageCount: number;
  surplusCount: number;
  hotSummary: string;
} {
  let shortageCount = 0;
  let surplusCount = 0;
  const shortageItems: string[] = [];
  const surplusItems: string[] = [];

  for (const poi of node.system.pois) {
    if (poi.hub && !poi.commercialFacilityDiscovered) continue;
    const market = poi.hub?.market || poi.station?.market;
    if (!market) continue;
    for (const c of market.consumes) {
      if ((market.stock[c] ?? 0) <= 3) {
        shortageCount++;
        if (shortageItems.length < 1) shortageItems.push(getGoodDef(c).name);
      }
    }
    for (const p of market.produces) {
      if ((market.stock[p] ?? 0) >= 9) {
        surplusCount++;
        if (surplusItems.length < 1) surplusItems.push(getGoodDef(p).name);
      }
    }
  }

  if (shortageCount > surplusCount && shortageItems.length > 0) {
    return {
      status: 'shortage',
      shortageCount,
      surplusCount,
      hotSummary: `NEED ${shortageItems[0].toUpperCase()}`,
    };
  }
  if (surplusItems.length > 0) {
    return {
      status: 'surplus',
      shortageCount,
      surplusCount,
      hotSummary: `BUY ${surplusItems[0].toUpperCase()}`,
    };
  }
  return {
    status: 'neutral',
    shortageCount,
    surplusCount,
    hotSummary: 'BALANCED',
  };
}

// ============================================================================
// TRADE QUOTES: per-unit price ladder, anti-flip ceiling and trading fees
// ============================================================================

/** Fee rate for trading at a POI. Stations the player has claimed get a discount. */
export function getTradeFeeRate(poi: SystemPoi): number {
  const base = INITIAL_PRICES.economy.tradeFeeRate;
  return poi.station?.claimed ? base * INITIAL_PRICES.economy.ownedStationFeeMult : base;
}

function marketAtStock(market: MarketState, goodId: GoodId, level: number): MarketState {
  return { ...market, stock: { ...market.stock, [goodId]: level } };
}

/**
 * Price of ONE unit at a given integer stock level, before fees.
 * buy: price of the unit that takes stock from `level` to `level - 1`.
 * sell: price of the unit that takes stock from `level` to `level + 1`, never
 * above the ceiling fraction of the buy price for that same unit.
 */
export function getUnitPriceAtStock(
  goodId: GoodId,
  market: MarketState,
  faction: FactionId,
  side: 'buy' | 'sell',
  state: GameState,
  tradePool: number,
  level: number,
): number {
  if (side === 'buy') {
    return getDynamicMarketPrice(goodId, marketAtStock(market, goodId, level), faction, 'buy', state, tradePool).price;
  }
  const sellQ = getDynamicMarketPrice(goodId, marketAtStock(market, goodId, level), faction, 'sell', state, tradePool);
  const buyBack = getDynamicMarketPrice(
    goodId,
    marketAtStock(market, goodId, level + 1),
    faction,
    'buy',
    state,
    tradePool,
  ).price;
  // The monopoly surge is a deliberate reward for cornering a market, so it raises the ceiling too.
  const surge = sellQ.monopolyCornered ? 1.32 : 1;
  const ceiling = Math.floor(buyBack * INITIAL_PRICES.economy.sellToBuyCeiling * surge);
  return Math.max(1, Math.min(sellQ.price, ceiling));
}

export interface TradeQuote {
  /** Units that can actually be traded (buys are limited by stock). */
  qty: number;
  /** Sum of unit prices before the fee. */
  gross: number;
  /** Fee in credits. */
  fee: number;
  /** Credits paid by the player (buy) or received by the player (sell), fee included. */
  total: number;
  /** Fee rate applied. */
  feeRate: number;
  /** Price of the first unit, fee included. */
  firstUnit: number;
}

/** Quote a whole order. Each unit is priced at the stock level it would be traded at. */
export function quoteTrade(
  goodId: GoodId,
  poi: SystemPoi,
  side: 'buy' | 'sell',
  state: GameState,
  tradePool: number,
  qty: number,
): TradeQuote {
  const market = poi.hub?.market || poi.station?.market;
  const feeRate = getTradeFeeRate(poi);
  if (!market || qty <= 0) return { qty: 0, gross: 0, fee: 0, total: 0, feeRate, firstUnit: 0 };

  const faction = getPoiFaction(poi);
  const stockFloor = Math.floor(market.stock[goodId] ?? 0);
  const units = side === 'buy' ? Math.min(Math.floor(qty), stockFloor) : Math.floor(qty);

  let gross = 0;
  let firstGross = 0;
  for (let i = 0; i < units; i++) {
    const level = side === 'buy' ? stockFloor - i : stockFloor + i;
    const unit = getUnitPriceAtStock(goodId, market, faction, side, state, tradePool, level);
    if (i === 0) firstGross = unit;
    gross += unit;
  }
  if (units <= 0) {
    // Still show a first-unit price so the UI has something to display.
    const level = stockFloor;
    firstGross = getUnitPriceAtStock(goodId, market, faction, side, state, tradePool, level);
  }

  const total = side === 'buy' ? Math.ceil(gross * (1 + feeRate)) : Math.floor(gross * (1 - feeRate));
  const firstUnit =
    side === 'buy' ? Math.ceil(firstGross * (1 + feeRate)) : Math.floor(firstGross * (1 - feeRate));
  return { qty: units, gross, fee: Math.abs(total - gross), total, feeRate, firstUnit };
}
