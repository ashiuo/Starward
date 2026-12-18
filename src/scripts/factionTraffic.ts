import { realMsToStarwardMs } from './calendar';
import { getSystemPositions } from './orbits';
import type { GoodId } from './goods';
import type { FactionId, GameState, MarketState, SectorNode, SystemPoi } from './types';

export interface FactionTrafficRoute {
  id: string;
  faction: Extract<FactionId, 'league' | 'guild'>;
  role: 'Trade courier' | 'Supply courier' | 'Survey courier' | 'Local courier';
  from: { x: number; y: number };
  to: { x: number; y: number };
  originLabel: string;
  destinationLabel: string;
  phase: number;
  cargo?: { good: GoodId; sourceId: string; destinationId: string };
}

function factionMarket(poi: SystemPoi): { faction: FactionId; market: MarketState } | null {
  if (poi.consumed) return null;
  if (poi.station && !poi.station.claimed && poi.kind === 'base') {
    return { faction: poi.station.faction, market: poi.station.market };
  }
  if (poi.hub && !poi.hub.outpostSettled && poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered) {
    return { faction: poi.hub.faction, market: poi.hub.market };
  }
  return null;
}

/** Local public traffic uses only locations already visible on the system map. */
export function getFactionTrafficRoutes(node: SectorNode, simTimeMs?: number): FactionTrafficRoute[] {
  const pois = simTimeMs === undefined ? node.system.pois : getSystemPositions(node, simTimeMs);
  const publicStations = pois.filter(p => !p.consumed && p.kind === 'base' && p.station && !p.station.claimed);
  if (!publicStations.length) return [];
  const destinations = pois.filter(p => !p.consumed && p.kind === 'asteroids');
  return (['league', 'guild'] as const).map((faction, index) => {
    const markets = pois.flatMap(p => {
      const entry = factionMarket(p);
      return entry?.faction === faction ? [{ poi: p, market: entry.market }] : [];
    });
    const sources = markets.flatMap(source => markets.flatMap(dest =>
      source.poi.id === dest.poi.id ? [] : source.market.produces
        .filter(good => dest.market.consumes.includes(good))
        .map(good => ({ source: source.poi, dest: dest.poi, good }))));
    const supply = sources[0];
    const origin = publicStations.find(p => p.station?.faction === faction) || publicStations[index % publicStations.length];
    const destination = destinations[index % Math.max(1, destinations.length)] ||
      publicStations.find(p => p.id !== origin.id);
    const from = supply?.source || origin;
    const to = supply?.dest || destination;
    return {
      id: `traffic-${node.id}-${faction}`,
      faction,
      role: supply ? (faction === 'league' ? 'Trade courier' : 'Supply courier') :
        faction === 'league' ? 'Local courier' : 'Survey courier',
      from: { x: from.x, y: from.y },
      to: to ? { x: to.x, y: to.y } : { x: 450, y: 260 },
      originLabel: from.name,
      destinationLabel: to?.name || 'System survey waypoint',
      phase: index * 0.31 + (node.id % 5) * 0.07,
      cargo: supply ? { good: supply.good, sourceId: supply.source.id, destinationId: supply.dest.id } : undefined,
    };
  });
}

/** Move real stock on completed outward trips between markets of the same faction. */
export function advanceFactionTraffic(state: GameState, previousSimMs: number, nextSimMs: number): void {
  const period = realMsToStarwardMs(120000, 1);
  if (nextSimMs <= previousSimMs || period <= 0) return;
  for (const node of state.sector.nodes) {
    if (!node.revealed || !node.entered) continue;
    const basePhase = (node.id % 5) * 0.07;
    const crossesArrival = (phase: number) => Math.floor(nextSimMs / period + phase - 0.46) >
      Math.floor(previousSimMs / period + phase - 0.46);
    if (!crossesArrival(basePhase) && !crossesArrival(basePhase + 0.31)) continue;
    for (const route of getFactionTrafficRoutes(node)) {
      if (!route.cargo) continue;
      const trips = Math.floor(nextSimMs / period + route.phase - 0.46) -
        Math.floor(previousSimMs / period + route.phase - 0.46);
      if (trips <= 0) continue;
      const sourcePoi = node.system.pois.find(p => p.id === route.cargo!.sourceId);
      const destPoi = node.system.pois.find(p => p.id === route.cargo!.destinationId);
      const source = sourcePoi && factionMarket(sourcePoi);
      const dest = destPoi && factionMarket(destPoi);
      if (!source || !dest || source.faction !== route.faction || dest.faction !== route.faction) continue;
      const good = route.cargo.good;
      const available = Math.max(0, Math.floor(source.market.stock[good] || 0) - 2);
      const capacity = Math.max(0, (dest.market.maxStockUnits ?? 20) - Math.ceil(dest.market.stock[good] || 0));
      const quantity = Math.min(trips * 3, available, capacity);
      if (quantity <= 0) continue;
      source.market.stock[good] = (source.market.stock[good] || 0) - quantity;
      dest.market.stock[good] = (dest.market.stock[good] || 0) + quantity;
    }
  }
}

export function getTrafficPosition(route: FactionTrafficRoute, state: GameState, now: number) {
  const speed = state.calendar.pausedByCriticalEvent ? 0 : state.calendar.speed;
  const elapsed = Math.max(0, Math.min(1000, now - state.lastTick));
  const simTime = state.calendar.simTimeMs + realMsToStarwardMs(elapsed, speed);
  const period = realMsToStarwardMs(120000, 1);
  const cycle = ((simTime / period + route.phase) % 1 + 1) % 1;
  // Briefly wait at each endpoint before making the return trip.
  const outward = cycle < 0.5;
  const leg = outward ? cycle * 2 : (cycle - 0.5) * 2;
  const t = Math.max(0, Math.min(1, (leg - 0.08) / 0.84));
  const a = outward ? route.from : route.to;
  const b = outward ? route.to : route.from;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI,
  };
}
