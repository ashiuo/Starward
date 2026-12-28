import { createDefaultCalendarState } from './calendar';
import { createAnchorProgress } from './anchor';
import { clampSurface, SURFACE_WORLD } from './surfaceWorld';
import { getShipSkillPools } from './cards';
import { getGoodDef, GOODS_CATALOG, sanitizePhysicalGoodsMap, type GoodId } from './goods';
import { getOrbitalPoi } from './orbits';
import {
  applyPoiEconomicDeltas,
  buildPoiDepositDeltas,
  buildPoiFacilityDeltas,
  ensurePoiEconomicStructures,
  syncPoiOwnershipAndPolicies,
} from './industry';
import { INITIAL_PRICES } from './initialPrices';
import { createDefaultPowerNetwork } from './power';
import {
  buildHubMeta,
  ensureNodeSystem,
  generateCrewCandidates,
  generateFactionContracts,
  generateSector,
  generateStartingCaptain,
} from './procedural';
import { hashSeed } from './rng';
import { crewMemberWage } from './traits';
import type {
  CompactSavePayload,
  CrewMember,
  CrewRank,
  DockedStationState,
  GameState,
  LocalFlightState,
  LocalShipPosition,
  MusicTrackId,
  NodeDelta,
  PlanetHubMeta,
  PoiDelta,
  SaveSlotId,
  SectorDelta,
  SectorNode,
  ShipBayKey,
  ShipSystems,
  ShipTravelState,
  StarSector,
  SystemPoi,
} from './types';

export const SCHEMA_VERSION = 3;

export const SYSTEM_CENTER_X = 450;
export const SYSTEM_CENTER_Y = 260;
export const SYSTEM_ENTRY_X = 502;
export const SYSTEM_ENTRY_Y = 232;

export function isHeliosAnchorStation(depth: number, nodeId: number, poiId?: string): boolean {
  return depth === 1 && nodeId === 0 && (!poiId || poiId === 'poi-base-0' || poiId === 'poi-0-station');
}

export function countOfficers(state: GameState): number {
  return state.crew.filter((c) => c.rank === 'Officer').length;
}

export function countEnlistedCrew(state: GameState): number {
  return state.crew.filter((c) => c.rank === 'Crew').length;
}

export function maxOfficerSlots(state: GameState): number {
  return (
    INITIAL_PRICES.starterMaxOfficersBase +
    (state.ship.officersLevel - 1) +
    (state.ship.hullTier - 1)
  );
}

export function maxCrewSlots(state: GameState): number {
  return (
    INITIAL_PRICES.starterMaxCrewBase +
    (state.ship.quartersLevel - 1) * 2 +
    (state.ship.hullTier - 1) +
    (state.voidPerks.crewQuarters || 0)
  );
}

export function crewHireCost(existingOfRank: number, rank: CrewRank = 'Crew'): number {
  if (rank === 'Officer') {
    return INITIAL_PRICES.officerHireBaseCredits + existingOfRank * INITIAL_PRICES.officerHireStepCredits;
  }
  return INITIAL_PRICES.crewHireBaseCredits + existingOfRank * INITIAL_PRICES.crewHireStepCredits;
}

export function totalPayrollCost(state: GameState): number {
  return state.crew.reduce((sum, c) => sum + crewMemberWage(c), 0);
}

export function maxFleetSlots(state: GameState): number {
  let claimedCount = 0;
  for (const node of state.sector.nodes) {
    for (const poi of node.system.pois) {
      if (poi.station?.claimed) claimedCount++;
    }
  }
  const midgameUnlocked =
    state.ship.hullTier >= 2 ||
    claimedCount >= 2 ||
    state.unlockedSectorDepth >= 2 ||
    state.ship.officersLevel >= 2;
  if (!midgameUnlocked) return 0;
  return Math.min(3, 1 + Math.max(0, state.ship.hullTier - 1) + Math.floor((state.ship.officersLevel - 1) / 2));
}

export function fleetDeployCost(currentFleetCount: number): {
  credits: number;
  ferronium: number;
  data: number;
} {
  return {
    credits: Math.round(INITIAL_PRICES.fleet.firstShipCredits * Math.pow(INITIAL_PRICES.fleet.extraShipScaleCr, currentFleetCount)),
    ferronium: INITIAL_PRICES.fleet.firstShipFerronium + currentFleetCount * 2,
    data: INITIAL_PRICES.fleet.firstShipData + currentFleetCount * 8,
  };
}

export function maxActiveProbes(state: GameState): number {
  return state.ship.probesTotal + (state.voidPerks.probeBay || 0);
}

export function maxCargoCapacity(state: GameState): number {
  return (
    INITIAL_PRICES.starterCargoCapacity +
    (state.ship.cargoLevel - 1) * 14 +
    (state.ship.hullTier - 1) * 10
  );
}

export function usedCargoWeight(state: GameState): number {
  let total = 0;
  for (const [id, qty] of Object.entries(state.cargo)) {
    const q = Number(qty) || 0;
    if (q > 0 && GOODS_CATALOG[id as GoodId]) {
      total += q * GOODS_CATALOG[id as GoodId].weight;
    }
  }
  return total;
}

export function shipCruiseSpeedMult(state: GameState): number {
  const skills = getShipSkillPools(state);
  const pilotBonus = Math.max(0, skills.piloting - state.ship.driveLevel * 2) * 0.04;
  return Number(
    (1 + (state.ship.driveLevel - 1) * 0.14 + (state.voidPerks.warpDrive || 0) * 0.12 + pilotBonus).toFixed(2),
  );
}

export function getStationInNode(node: SectorNode) {
  return node.system?.pois.find((p) => p.kind === 'base' && p.station);
}

export function getStationRankInNode(node: SectorNode): number {
  return getStationInNode(node)?.station?.level ?? 1;
}

export function getSystemStationBonus(node: SectorNode): number {
  const st = getStationInNode(node)?.station;
  if (!st) return 1;
  return 1 + (st.level - 1) * INITIAL_PRICES.station.systemYieldPerLevel + (st.claimed ? 0.15 : 0);
}

export function stationUpgradeCost(level: number): { credits: number; data: number; ferronium: number } {
  return {
    credits: Math.round(INITIAL_PRICES.station.upgradeBaseCr * Math.pow(INITIAL_PRICES.station.upgradeScaleCr, level - 1)),
    data: Math.round(INITIAL_PRICES.station.upgradeBaseData * Math.pow(INITIAL_PRICES.station.upgradeScaleData, level - 1)),
    ferronium: level >= 2 ? level : 0,
  };
}

export function passiveCreditsPerSec(_state: GameState): number {
  return 0;
}

export function getFlagshipSectorPosition(state: GameState): {
  x: number;
  y: number;
  headingDeg: number;
  inTransit: boolean;
} {
  if (state.shipTravel) {
    const t = Math.max(0, Math.min(1, state.shipTravel.elapsedMs / Math.max(1, state.shipTravel.durationMs)));
    return {
      x: state.shipTravel.fromX + (state.shipTravel.toX - state.shipTravel.fromX) * t,
      y: state.shipTravel.fromY + (state.shipTravel.toY - state.shipTravel.fromY) * t,
      headingDeg: state.shipTravel.headingDeg,
      inTransit: true,
    };
  }
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  return {
    x: (curNode?.x ?? 450) + 17,
    y: (curNode?.y ?? 260) - 14,
    headingDeg: -24,
    inTransit: false,
  };
}

export const SYSTEM_MIN_X = 24;
export const SYSTEM_MAX_X = 876;
export const SYSTEM_MIN_Y = 28;
export const SYSTEM_MAX_Y = 492;

export function clampSystemCoord(x: number, y: number): { x: number; y: number } {
  return {
    x: Number(Math.max(SYSTEM_MIN_X, Math.min(SYSTEM_MAX_X, x)).toFixed(1)),
    y: Number(Math.max(SYSTEM_MIN_Y, Math.min(SYSTEM_MAX_Y, y)).toFixed(1)),
  };
}

export function validateSystemCoordinates(
  x: number,
  y: number,
): { valid: boolean; x: number; y: number; reason?: string } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { valid: false, x: 0, y: 0, reason: 'Invalid coordinates — expected finite numeric X and Y.' };
  }
  if (x < SYSTEM_MIN_X || x > SYSTEM_MAX_X || y < SYSTEM_MIN_Y || y > SYSTEM_MAX_Y) {
    return {
      valid: false,
      x,
      y,
      reason: `Coordinates (${Math.round(x)}, ${Math.round(y)}) are outside system bounds (${SYSTEM_MIN_X}..${SYSTEM_MAX_X}, ${SYSTEM_MIN_Y}..${SYSTEM_MAX_Y}).`,
    };
  }
  return { valid: true, x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

export function getPoiApproachRangePx(poi: SystemPoi): number {
  return poi.kind === 'asteroids' ? Math.max(44, poi.size + 28) : Math.max(32, poi.size + 22);
}

export function getPoiDockingRangePx(poi: SystemPoi): number {
  return Math.max(34, poi.size + 24);
}

export function getPoiApproachPoint(poi: SystemPoi, fromX: number, fromY: number): { x: number; y: number } {
  let dx = fromX - poi.x;
  let dy = fromY - poi.y;
  let len = Math.hypot(dx, dy);
  if (len < 1) {
    dx = SYSTEM_CENTER_X - poi.x;
    dy = SYSTEM_CENTER_Y - poi.y;
    len = Math.hypot(dx, dy);
    if (len < 1) {
      dx = 1;
      dy = -0.45;
      len = Math.hypot(dx, dy);
    }
  }
  const standoff = poi.size + 14;
  return clampSystemCoord(poi.x + (dx / len) * standoff, poi.y + (dy / len) * standoff);
}

export function getStationMoorPosition(poi: SystemPoi): { x: number; y: number; headingDeg: number } {
  const stepX = poi.x + poi.size + 12 <= 872 ? poi.size + 9 : -(poi.size + 9);
  const stepY = poi.y - 6 >= 30 ? -6 : 6;
  const pt = clampSystemCoord(poi.x + stepX, poi.y + stepY);
  return { x: pt.x, y: pt.y, headingDeg: stepX >= 0 ? -22 : 158 };
}

export function getStationUndockPosition(poi: SystemPoi): { x: number; y: number; headingDeg: number } {
  const stepX = poi.x + poi.size + 22 <= 872 ? poi.size + 21 : -(poi.size + 21);
  const stepY = poi.y - 11 >= 32 ? -11 : 11;
  const pt = clampSystemCoord(poi.x + stepX, poi.y + stepY);
  return { x: pt.x, y: pt.y, headingDeg: stepX >= 0 ? -18 : 162 };
}

export function getFlagshipLocalPosition(state: GameState): {
  nodeId: number;
  x: number;
  y: number;
  headingDeg: number;
  inFlight: boolean;
} {
  if (state.localFlight && state.localFlight.nodeId === state.currentNodeId) {
    const t = Math.max(0, Math.min(1, state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs)));
    return {
      nodeId: state.currentNodeId,
      x: state.localFlight.fromX + (state.localFlight.toX - state.localFlight.fromX) * t,
      y: state.localFlight.fromY + (state.localFlight.toY - state.localFlight.fromY) * t,
      headingDeg: state.localFlight.headingDeg,
      inFlight: true,
    };
  }
  if (!state.shipTravel && state.dockedStation?.nodeId === state.currentNodeId &&
      state.dockedStation.depth === state.sector.depth) {
    const node = state.sector.nodes.find(n => n.id === state.currentNodeId);
    const poi = node && getOrbitalPoi(node, state.dockedStation.poiId, state.calendar.simTimeMs);
    if (poi) return { nodeId: node!.id, ...getStationMoorPosition(poi), inFlight: false };
  }
  if (
    state.localPosition &&
    state.localPosition.nodeId === state.currentNodeId &&
    Number.isFinite(state.localPosition.x) &&
    Number.isFinite(state.localPosition.y)
  ) {
    return {
      nodeId: state.currentNodeId,
      x: state.localPosition.x,
      y: state.localPosition.y,
      headingDeg: Number.isFinite(state.localPosition.headingDeg) ? state.localPosition.headingDeg : -22,
      inFlight: false,
    };
  }
  return {
    nodeId: state.currentNodeId,
    x: SYSTEM_ENTRY_X,
    y: SYSTEM_ENTRY_Y,
    headingDeg: -22,
    inFlight: false,
  };
}

export function getDistanceToPoi(state: GameState, nodeId: number, poiId: string): number | null {
  if (state.shipTravel || state.currentNodeId !== nodeId) return null;
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
  if (!poi) return null;
  const pos = getFlagshipLocalPosition(state);
  const live = getOrbitalPoi(node!, poi.id, state.calendar.simTimeMs) || poi;
  return Math.hypot(live.x - pos.x, live.y - pos.y);
}

export function isDockedAt(state: GameState, nodeId?: number, poiId?: string): boolean {
  if (state.shipTravel || state.localFlight || !state.dockedStation) return false;
  if (state.dockedStation.depth !== state.sector.depth) return false;
  if (state.dockedStation.nodeId !== state.currentNodeId) return false;
  if (nodeId !== undefined && state.dockedStation.nodeId !== nodeId) return false;
  if (poiId !== undefined && state.dockedStation.poiId !== poiId) return false;
  const node = state.sector.nodes.find((n) => n.id === state.dockedStation!.nodeId);
  const poi = node?.system?.pois.find((p) => p.id === state.dockedStation!.poiId && !p.consumed);
  return Boolean(poi && poi.kind === 'base' && poi.station);
}

export function isWithinApproachRange(state: GameState, nodeId: number, poiId: string): boolean {
  if (state.shipTravel || state.currentNodeId !== nodeId || state.localFlight) return false;
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
  if (!poi) return false;
  if (isDockedAt(state, nodeId, poiId)) return true;
  const dist = getDistanceToPoi(state, nodeId, poiId);
  return dist !== null && dist <= getPoiApproachRangePx(poi) + 0.5;
}

export function isWithinDockingRange(state: GameState, nodeId: number, poiId: string): boolean {
  if (state.shipTravel || state.currentNodeId !== nodeId || state.localFlight) return false;
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
  if (!poi || poi.kind !== 'base' || !poi.station) return false;
  if (isDockedAt(state, nodeId, poiId)) return true;
  const dist = getDistanceToPoi(state, nodeId, poiId);
  return dist !== null && dist <= getPoiDockingRangePx(poi) + 0.5;
}

export interface MarketAccessEvaluation {
  bodyDiscovered: boolean;
  bodySurveyed: boolean;
  installationsRevealed: boolean;
  commercialFacilityDiscovered: boolean;
  marketExists: boolean;
  physicallyAccessible: boolean;
  tradePermitted: boolean;
  allowed: boolean;
  stage:
    | 'ready'
    | 'body_undiscovered'
    | 'survey_required'
    | 'installations_unrevealed'
    | 'commercial_undiscovered'
    | 'no_market'
    | 'wrong_system'
    | 'in_transit'
    | 'docking_required'
    | 'approach_required'
    | 'embargoed';
  reason: string;
}

export function evaluateMarketAccess(state: GameState, nodeId: number, poiId: string): MarketAccessEvaluation {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
  const bodyDiscovered = Boolean(node && node.revealed && (node.entered || node.id === state.currentNodeId) && poi);
  const isStation = Boolean(poi?.kind === 'base' && poi.station);
  const isNonCommercialKind = !poi || poi.kind === 'deposit' || poi.kind === 'asteroids' || poi.kind === 'encounter';
  const rawMarket = !isNonCommercialKind ? poi?.hub?.market || poi?.station?.market : undefined;
  const marketExists = Boolean(
    rawMarket && (isStation || (poi?.hasCommercialInfrastructure ?? Boolean(poi?.hub?.market))),
  );
  const bodySurveyed = isStation ? poi?.explored ?? true : Boolean(poi?.explored);
  const installationsRevealed = isStation ? poi?.installationsRevealed ?? true : Boolean(poi?.installationsRevealed);
  const commercialFacilityDiscovered = isStation
    ? poi?.commercialFacilityDiscovered ?? Boolean(poi?.station?.market)
    : Boolean(poi?.commercialFacilityDiscovered);

  const faction = poi?.hub?.faction || poi?.station?.faction || 'league';
  const rep = state.reputation[faction] ?? 0;
  const tradePermitted = rep > -40;

  let physicallyAccessible = false;
  if (bodyDiscovered && !state.shipTravel && state.currentNodeId === nodeId && !state.localFlight) {
    physicallyAccessible = isStation ? isDockedAt(state, nodeId, poiId) : isWithinApproachRange(state, nodeId, poiId);
  }

  const baseResult = {
    bodyDiscovered,
    bodySurveyed,
    installationsRevealed,
    commercialFacilityDiscovered,
    marketExists,
    physicallyAccessible,
    tradePermitted,
  };

  if (!bodyDiscovered || !node || !poi) {
    return {
      ...baseResult,
      allowed: false,
      stage: 'body_undiscovered',
      reason: 'Target celestial body has not been discovered yet.',
    };
  }

  if (state.shipTravel) {
    return {
      ...baseResult,
      allowed: false,
      stage: 'in_transit',
      reason: `Flagship is in warp transit — wait until arrival to access ${poi.name}.`,
    };
  }
  if (state.currentNodeId !== nodeId) {
    return {
      ...baseResult,
      allowed: false,
      stage: 'wrong_system',
      reason: `Warp to ${node.name} first to access ${poi.name}.`,
    };
  }
  if (state.localFlight) {
    return {
      ...baseResult,
      allowed: false,
      stage: 'in_transit',
      reason: `Wait for local flight to arrive before accessing ${poi.name}.`,
    };
  }

  if (!isStation) {
    if (!physicallyAccessible) {
      return {
        ...baseResult,
        allowed: false,
        stage: 'approach_required',
        reason: `Fly within approach range of ${poi.name} to access surface sites and facilities.`,
      };
    }
    if (!bodySurveyed) {
      return {
        ...baseResult,
        allowed: false,
        stage: 'survey_required',
        reason: `Survey ${poi.name} first to reveal surface facts and any commercial facilities.`,
      };
    }
    if (!installationsRevealed) {
      return {
        ...baseResult,
        allowed: false,
        stage: 'installations_unrevealed',
        reason: `Installations on ${poi.name} have not been revealed yet.`,
      };
    }
    if (!marketExists) {
      return {
        ...baseResult,
        allowed: false,
        stage: 'no_market',
        reason: `${poi.name} has no commercial trading hub.`,
      };
    }
    if (!commercialFacilityDiscovered) {
      return {
        ...baseResult,
        allowed: false,
        stage: 'commercial_undiscovered',
        reason: `Commercial trading facility on ${poi.name} has not been discovered yet.`,
      };
    }
  } else {
    if (!marketExists) {
      return {
        ...baseResult,
        allowed: false,
        stage: 'no_market',
        reason: `${poi.name} has no active exchange.`,
      };
    }
    if (!physicallyAccessible) {
      return {
        ...baseResult,
        allowed: false,
        stage: 'docking_required',
        reason: `Dock at ${poi.name} first to trade with station market.`,
      };
    }
  }

  if (!tradePermitted) {
    return {
      ...baseResult,
      allowed: false,
      stage: 'embargoed',
      reason: `Trade embargo active with ${faction} (standing ${rep}; requires > -40).`,
    };
  }

  return {
    ...baseResult,
    allowed: true,
    stage: 'ready',
    reason: '',
  };
}

export function passiveDataPerMin(_state: GameState): number {
  return 0;
}

export function getWarpDriveSpecs(state: GameState): {
  maxRangeLy: number;
  chargeEfficiency: number;
  energyEfficiency: number;
} {
  const rangeLv = Math.max(1, state.ship.warpRangeLevel ?? 1);
  const capLv = Math.max(1, state.ship.capacitorLevel);
  const energyLv = Math.max(1, state.ship.warpEnergyLevel ?? state.ship.capacitorLevel);
  return {
    maxRangeLy: Number(
      (
        INITIAL_PRICES.prototype.warpBaseRangeLy +
        (rangeLv - 1) * INITIAL_PRICES.prototype.warpRangePerLevelLy +
        (state.voidPerks.warpDrive || 0) * 2.2
      ).toFixed(1),
    ),
    chargeEfficiency: Number((INITIAL_PRICES.prototype.warpBaseChargeEff + (capLv - 1) * 0.18).toFixed(2)),
    energyEfficiency: Number((INITIAL_PRICES.prototype.warpBaseEnergyEff + (energyLv - 1) * 0.15).toFixed(2)),
  };
}

export function shipBayCost(
  key: ShipBayKey,
  ship: ShipSystems,
): { credits: number; data: number } {
  const cfg = INITIAL_PRICES.shipBays[key];
  const lvMap: Record<ShipBayKey, number> = {
    drive: ship.driveLevel,
    cargo: ship.cargoLevel,
    mining: ship.miningLevel,
    scanner: ship.scannerLevel,
    capacitor: ship.capacitorLevel,
    hardpoint: ship.hardpointLevel,
    quarters: ship.quartersLevel,
    officers: ship.officersLevel,
  };
  const lv = lvMap[key];
  return {
    credits: Math.round(cfg.baseCr * Math.pow(cfg.scaleCr, lv - 1)),
    data: cfg.baseData > 0 ? Math.round(cfg.baseData * Math.pow(cfg.scaleData, lv - 1)) : 0,
  };
}

export function hullTierUpgradeCost(hullTier: number): { credits: number; data: number; ferronium: number } {
  const cfg = INITIAL_PRICES.hullTierUpgrade;
  return {
    credits: Math.round(cfg.baseCr * Math.pow(cfg.scaleCr, hullTier - 1)),
    data: Math.round(cfg.baseData * Math.pow(cfg.scaleData, hullTier - 1)),
    ferronium: cfg.ferroniumReqBase + (hullTier - 1) * 3,
  };
}

export function voidPerkCost(
  key: 'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters',
  currentLevel: number,
): number {
  const cfg = INITIAL_PRICES.voidPerks[key];
  return Math.ceil(cfg.baseDm * Math.pow(cfg.scaleDm, currentLevel));
}

export function getHubUnitPrice(
  goodId: GoodId,
  hub: PlanetHubMeta,
  side: 'buy' | 'sell',
  depth: number,
  tradePool: number,
): number {
  const def = getGoodDef(goodId);
  const depthScale = def.category === 'mineral' ? 1 + (depth - 1) * 0.14 : 1 + (depth - 1) * 0.08;
  const isSurplus = hub.surplus.includes(goodId);
  const isDemand = hub.demand.includes(goodId);

  const tradeDiscount = Math.min(0.16, tradePool * 0.015);
  const tradeBoost = Math.min(0.24, tradePool * 0.022);

  if (side === 'buy') {
    const mult = isSurplus ? 0.68 : isDemand ? 1.35 : 1.08;
    return Math.max(5, Math.round(def.baseCredits * depthScale * mult * (1 - tradeDiscount)));
  }

  const mult = isDemand ? 1.56 : isSurplus ? 0.72 : 0.92;
  return Math.max(5, Math.round(def.baseCredits * depthScale * mult * (1 + tradeBoost)));
}

export function sectorJumpDarkMatterPreview(state: GameState): {
  fromNodes: number;
  fromAnomalies: number;
  depthBonus: number;
  total: number;
  chartedCount: number;
} {
  const charted = state.sector.nodes.filter((n) => n.id !== 0 && n.charted);
  const fromNodes = charted.reduce((acc, n) => acc + (n.dmDeposit > 0 ? n.dmDeposit : 1), 0);
  const fromAnomalies = charted.filter((n) => n.anomaly?.resolved).length;
  const depthBonus = charted.length >= 3 ? state.sector.depth : 0;
  return {
    fromNodes,
    fromAnomalies,
    depthBonus,
    total: fromNodes + fromAnomalies + depthBonus,
    chartedCount: charted.length,
  };
}

export function createFreshState(slotId: SaveSlotId = 'slot-1', now = Date.now()): GameState {
  const seed = hashSeed(`starward-v3-${slotId}-${now % 1000000}`);
  const captain = generateStartingCaptain(seed);
  const crew: CrewMember[] = [captain];
  const sector = generateSector(1, seed);
  const calendar = createDefaultCalendarState();
  sector.lastSimulatedSimMs = calendar.simTimeMs;
  const contracts = generateFactionContracts(1, seed);
  const powerNetwork = createDefaultPowerNetwork();

  const anchorStation = sector.nodes[0] ? getStationInNode(sector.nodes[0]) : undefined;
  const startLocalPos: LocalShipPosition = anchorStation
    ? { nodeId: 0, ...getStationUndockPosition(anchorStation) }
    : { nodeId: 0, x: SYSTEM_ENTRY_X, y: SYSTEM_ENTRY_Y, headingDeg: -22 };

  return {
    schemaVersion: SCHEMA_VERSION,
    slotId,
    credits: INITIAL_PRICES.starterCredits,
    anchorProgress: createAnchorProgress(),
    lifetimeCredits: INITIAL_PRICES.starterCredits,
    data: INITIAL_PRICES.starterData,
    darkMatter: INITIAL_PRICES.starterDarkMatter,
    lifetimeDarkMatter: INITIAL_PRICES.starterDarkMatter,
    warpCharge: 100,
    lastPayrollAt: now,
    cargo: Object.fromEntries(Object.keys(GOODS_CATALOG).filter((id) => id !== 'mining_rig').map((id) => [id, 1])),
    shipReservedCargo: {},
    reputation: {
      league: 10,
      guild: 5,
      syndicate: 0,
    },
    unlockedSectorDepth: 1,
    currentNodeId: 0,
    currentPoiId: anchorStation ? anchorStation.id : null,
    shipTravel: null,
    localPosition: startLocalPos,
    localFlight: null,
    dockedStation: null,
    sector,
    sectorsByDepth: {},
    sectorHistory: [],
    contracts,
    activeCardRun: null,
    ship: {
      hullTier: 1,
      hullHp: INITIAL_PRICES.starterHullHp,
      hullMax: INITIAL_PRICES.starterHullHp,
      driveLevel: 1,
      cargoLevel: 1,
      miningLevel: 1,
      scannerLevel: 1,
      scannerPowerLevel: 1,
      capacitorLevel: 1,
      warpRangeLevel: 1,
      warpEnergyLevel: 1,
      hardpointLevel: 1,
      quartersLevel: 1,
      officersLevel: 1,
      probesTotal: INITIAL_PRICES.starterProbes,
    },
    powerNetwork,
    calendar,
    activities: [],
    events: [
      {
        id: `evt-init-${now}`,
        severity: 'routine',
        category: 'exploration',
        title: 'Commissioned at Helios Anchor',
        detail: 'Stationed at Helios Anchor orbital hub. Scan local space to locate surrounding systems beyond sensor range.',
        simTimeMs: calendar.simTimeMs,
        realTimeMs: now,
        acknowledged: true,
        urgency: 10,
      },
    ],
    pendingOfflineSummary: null,
    voidPerks: {
      warpDrive: 0,
      deepSensors: 0,
      probeBay: 0,
      crewQuarters: 0,
    },
    crew,
    recruitOffer: generateCrewCandidates(seed ^ 0x9e3779b9, [captain.name], undefined, 4),
    fleet: [],
    missions: [],
    researchReports: [],
    npcSurveys: [],
    discoveries: [
      {
        id: 'disc-anchor-1',
        title: 'Helios Anchor Commissioned',
        detail: `Captain ${captain.name} at Helios Anchor. Connected routes are revealed when you enter a system.`,
        sectorName: 'Sector 1',
        depth: 1,
        timestamp: now,
      },
    ],
    feed: [
      {
        time: now,
        text: `Captain ${captain.name} commissioned at Helios Anchor Orbital Station (0 CR).`,
      },
    ],
    sfxEnabled: true,
    vfxEnabled: true,
    musicEnabled: true,
    musicTrack: 'hopeful',
    musicVolume: 0.45,
    lastTick: now,
  };
}

function stockChanged(cur: Partial<Record<GoodId, number>>, base?: Partial<Record<GoodId, number>>): boolean {
  const keys = new Set([...Object.keys(cur), ...Object.keys(base || {})]);
  for (const k of keys) {
    const a = Math.round((cur[k as GoodId] ?? 0) * 10);
    const b = Math.round((base?.[k as GoodId] ?? 0) * 10);
    if (Math.abs(a - b) >= 2) return true;
  }
  return false;
}

export function dehydrateSector(sector: StarSector): SectorDelta {
  const baseSector = generateSector(sector.depth, sector.seed);
  const nodeDeltas: Record<number, NodeDelta> = {};

  for (const node of sector.nodes) {
    const baseNode = baseSector.nodes[node.id];
    const hasEnteredSystem = Boolean(node.entered || (node.system && node.system.stars.length > 0));
    if (hasEnteredSystem && baseNode && (!baseNode.entered || baseNode.system.stars.length === 0)) {
      ensureNodeSystem(baseNode, sector.depth, sector.seed);
    }

    const nodePois = node.system?.pois || [];
    const basePois = baseNode?.system?.pois || [];
    const basePoiIds = new Set(basePois.map((p) => p.id));
    const poiDeltas: Record<string, PoiDelta> = {};
    const extraRandomPois = nodePois.filter((p) => !basePoiIds.has(p.id) && !p.consumed);

    for (const poi of nodePois) {
      if (!basePoiIds.has(poi.id)) continue;
      const basePoi = basePois.find((bp) => bp.id === poi.id);
      const hasWarehouse = poi.station?.warehouse && stockChanged(poi.station.warehouse, basePoi?.station?.warehouse);
      const hasStRes = poi.station?.reservedCargo && Object.values(poi.station.reservedCargo).some((v) => (v || 0) > 0);
      const stMarketDirty =
        poi.station?.market && stockChanged(poi.station.market.stock, basePoi?.station?.market.stock);
      const hubMarketDirty =
        poi.hub?.market && stockChanged(poi.hub.market.stock, basePoi?.hub?.market.stock);
      const stReserveDirty =
        poi.station?.market?.creditReserve !== undefined &&
        poi.station.market.creditReserve !== basePoi?.station?.market?.creditReserve;
      const hubReserveDirty =
        poi.hub?.market?.creditReserve !== undefined &&
        poi.hub.market.creditReserve !== basePoi?.hub?.market?.creditReserve;

      const stationDirty =
        poi.station &&
        (poi.station.level > 1 ||
          poi.station.lastDockAt > 0 ||
          poi.station.claimed !== Boolean(basePoi?.station?.claimed) ||
          poi.station.assignedCrewId !== null ||
          Boolean(hasWarehouse) ||
          Boolean(hasStRes) ||
          Boolean(stMarketDirty) ||
          Boolean(stReserveDirty));

      const hasOutpostStorage = poi.hub?.outpostStorage && Object.values(poi.hub.outpostStorage).some((v) => (v || 0) > 0);
      const hasOutpostRes = poi.hub?.outpostReserved && Object.values(poi.hub.outpostReserved).some((v) => (v || 0) > 0);
      const hubDirty =
        poi.hub &&
        (poi.hub.outpostSettled ||
          poi.hub.outpostLevel > 0 ||
          poi.hub.outpostCrewId !== null ||
          (poi.hub.outpostCargoModules ?? 0) > 0 ||
          Boolean(hasOutpostStorage) ||
          Boolean(hasOutpostRes) ||
          Boolean(hubMarketDirty) ||
          Boolean(hubReserveDirty));

      const depositDeltas = buildPoiDepositDeltas(poi);
      const facilityDeltas = buildPoiFacilityDeltas(poi);
      const hasFacActivity = Boolean(
        poi.facilities?.some(
          (f) =>
            !f.enabled ||
            f.level > 1 ||
            Boolean(f.activeJob) ||
            Object.keys(f.inputBuffer || {}).length > 0 ||
            Object.keys(f.outputBuffer || {}).length > 0 ||
            f.owner.kind === 'player',
        ),
      );
      const powerDirty = Boolean(
        poi.locationPower &&
          (!poi.locationPower.operational ||
            poi.locationPower.demandMw > 0 ||
            poi.locationPower.reserveMwSec < poi.locationPower.reserveMaxMwSec),
      );
      const ownershipDirty = Boolean(
        poi.ownership &&
          basePoi?.ownership &&
          (poi.ownership.owner.id !== basePoi.ownership.owner.id ||
            poi.ownership.owner.kind !== basePoi.ownership.owner.kind ||
            poi.accessPolicy?.storageRights !== basePoi.accessPolicy?.storageRights),
      );

      const dirty =
        poi.consumed ||
        Boolean(poi.surfaceRig) || Boolean(poi.surfaceRigs?.length) ||
        poi.lastHarvestedAt > 0 ||
        Boolean(poi.encounter?.resolved) ||
        poi.explored !== basePoi?.explored ||
        poi.installationsRevealed !== basePoi?.installationsRevealed ||
        Boolean(poi.probeSurveyed) !== Boolean(basePoi?.probeSurveyed) ||
        (poi.probeSurveyCount ?? 0) !== (basePoi?.probeSurveyCount ?? 0) ||
        poi.commercialFacilityDiscovered !== basePoi?.commercialFacilityDiscovered ||
        stationDirty ||
        hubDirty ||
        Boolean(depositDeltas) ||
        hasFacActivity ||
        powerDirty ||
        ownershipDirty;

      if (dirty) {
        const marketObj = poi.hub?.market || poi.station?.market;
        const marketStock = marketObj?.stock;
        poiDeltas[poi.id] = {
          ...(poi.lastHarvestedAt > 0 ? { lastHarvestedAt: poi.lastHarvestedAt } : {}),
          ...(poi.consumed ? { consumed: true } : {}),
          ...(poi.encounter?.resolved ? { encounterResolved: true } : {}),
          ...(poi.explored ? { explored: true } : {}),
          ...(poi.installationsRevealed ? { installationsRevealed: true } : {}),
          ...(poi.probeSurveyed ? { probeSurveyed: true } : {}),
          ...((poi.probeSurveyCount ?? 0) > 0 ? { probeSurveyCount: poi.probeSurveyCount } : {}),
          ...(poi.commercialFacilityDiscovered ? { commercialFacilityDiscovered: true } : {}),
          ...(poi.station && poi.station.level > 1 ? { stationLevel: poi.station.level } : {}),
          ...(poi.station && poi.station.claimed !== Boolean(basePoi?.station?.claimed)
            ? { stationClaimed: poi.station.claimed }
            : {}),
          ...(poi.station && poi.station.assignedCrewId !== null ? { stationCrewId: poi.station.assignedCrewId } : {}),
          ...(poi.station && hasWarehouse ? { stationWarehouse: { ...poi.station.warehouse } } : {}),
          ...(poi.station && hasStRes ? { stationReserved: { ...poi.station.reservedCargo } } : {}),
          ...(poi.station && poi.station.storageCapacity ? { stationStorageCapacity: poi.station.storageCapacity } : {}),
          ...(poi.station && poi.station.lastDockAt > 0 ? { lastDockAt: poi.station.lastDockAt } : {}),
          ...((stMarketDirty || hubMarketDirty) && marketStock ? { marketStock: { ...marketStock } } : {}),
          ...((stReserveDirty || hubReserveDirty) && marketObj?.creditReserve !== undefined
            ? { marketCreditReserve: marketObj.creditReserve }
            : {}),
          ...(poi.hub?.outpostSettled ? { outpostSettled: true } : {}),
          ...(poi.frontierOutpost ? { frontierOutpost: true } : {}),
          ...(poi.surfaceRig ? { surfaceRig: { ...poi.surfaceRig } } : {}),
          ...(poi.surfaceRigs?.length ? { surfaceRigs: poi.surfaceRigs.map(rig => ({ ...rig })) } : {}),
          ...(poi.hub && poi.hub.outpostLevel > 0 ? { outpostLevel: poi.hub.outpostLevel } : {}),
          ...(poi.hub && poi.hub.outpostCrewId !== null ? { outpostCrewId: poi.hub.outpostCrewId } : {}),
          ...(poi.hub && hasOutpostStorage ? { outpostStorage: { ...poi.hub.outpostStorage } } : {}),
          ...(poi.hub && hasOutpostRes ? { outpostReserved: { ...poi.hub.outpostReserved } } : {}),
          ...(poi.hub && (poi.hub.outpostCargoModules ?? 0) > 0
            ? { outpostCargoModules: poi.hub.outpostCargoModules }
            : {}),
          ...(depositDeltas ? { depositDeltas } : {}),
          ...(hasFacActivity && facilityDeltas ? { facilityDeltas } : {}),
          ...((ownershipDirty || poi.station?.claimed || poi.hub?.outpostSettled) && poi.ownership
            ? { ownership: poi.ownership }
            : {}),
          ...((ownershipDirty || poi.station?.claimed || poi.hub?.outpostSettled) && poi.accessPolicy
            ? { accessPolicy: poi.accessPolicy }
            : {}),
          ...(powerDirty && poi.locationPower ? { locationPower: { ...poi.locationPower } } : {}),
        };
      }
    }

    const baseSpawnCount = baseNode?.system?.randomSpawnCount ?? 0;
    const isDirty =
      !baseNode ||
      node.revealed !== baseNode.revealed ||
      node.charted !== baseNode.charted ||
      Boolean(node.entered) !== Boolean(baseNode.entered) ||
      node.scansCount !== baseNode.scansCount ||
      node.dmDeposit !== baseNode.dmDeposit ||
      Boolean(node.anomaly?.resolved) ||
      Object.keys(poiDeltas).length > 0 ||
      extraRandomPois.length > 0 ||
      (node.system?.randomSpawnCount ?? 0) !== baseSpawnCount;

    if (isDirty) {
      nodeDeltas[node.id] = {
        revealed: node.revealed,
        charted: node.charted,
        entered: Boolean(node.entered),
        scansCount: node.scansCount,
        dmDeposit: node.dmDeposit,
        anomalyResolved: Boolean(node.anomaly?.resolved),
        poiDeltas,
        extraRandomPois,
        randomSpawnCount: node.system?.randomSpawnCount ?? 0,
      };
    }
  }

  const discoveredNeighborIds = (sector.neighborMarkers || [])
    .filter((m) => m.discovered)
    .map((m) => m.id);

  return {
    depth: sector.depth,
    seed: sector.seed,
    marketDiscoveryModel: 2,
    ...(sector.lastSimulatedSimMs !== undefined ? { lastSimulatedSimMs: sector.lastSimulatedSimMs } : {}),
    nodeDeltas,
    ...(discoveredNeighborIds.length > 0 ? { discoveredNeighborIds } : {}),
  };
}

export function hydrateSector(delta: SectorDelta): StarSector {
  const sector = generateSector(delta.depth, delta.seed);
  if (delta.lastSimulatedSimMs !== undefined) {
    sector.lastSimulatedSimMs = delta.lastSimulatedSimMs;
  }
  const isLegacyMarketSave = (delta.marketDiscoveryModel ?? 0) < 2;

  if (Array.isArray(delta.discoveredNeighborIds) && sector.neighborMarkers) {
    const discSet = new Set(delta.discoveredNeighborIds);
    for (const m of sector.neighborMarkers) {
      if (discSet.has(m.id)) m.discovered = true;
    }
  }

  for (const [idStr, nd] of Object.entries(delta.nodeDeltas || {})) {
    const node = sector.nodes[Number(idStr)];
    if (!node) continue;
    node.revealed = nd.revealed;
    node.charted = nd.charted;
    node.scansCount = nd.scansCount;
    node.dmDeposit = nd.dmDeposit;
    if (nd.anomalyResolved && node.anomaly) {
      node.anomaly.resolved = true;
    }

    const needsSystem =
      Boolean(nd.entered) ||
      nd.charted ||
      Object.keys(nd.poiDeltas || {}).length > 0 ||
      (Array.isArray(nd.extraRandomPois) && nd.extraRandomPois.length > 0);
    if (needsSystem) {
      ensureNodeSystem(node, delta.depth, delta.seed);
    }
    if (nd.entered !== undefined) {
      node.entered = Boolean(nd.entered);
    }

    node.system.randomSpawnCount = Math.max(node.system.randomSpawnCount, nd.randomSpawnCount || 0);

    for (const poi of node.system.pois) {
      const pd = nd.poiDeltas?.[poi.id];
      if (pd) {
        if (pd.surfaceRig && poi.deposits?.some((d) => d.id === pd.surfaceRig?.depositId)) {
          const rig = pd.surfaceRig;
          poi.surfaceRig = { depositId: rig.depositId, tier: Math.max(1, Math.min(4, Math.floor(Number(rig.tier) || 1))),
            enabled: Boolean(rig.enabled), progress: Math.max(0, Math.min(0.999999, Number(rig.progress) || 0)),
            stored: Math.max(0, Math.min(40, Math.floor(Number(rig.stored) || 0))) };
        }
        if (Array.isArray(pd.surfaceRigs)) {
          const seen = new Set(poi.surfaceRig ? [poi.surfaceRig.depositId] : []);
          poi.surfaceRigs = pd.surfaceRigs.filter(rig => {
            if (!rig || seen.has(rig.depositId) || !poi.deposits?.some(d => d.id === rig.depositId)) return false;
            seen.add(rig.depositId); return true;
          }).map(rig => ({ depositId: rig.depositId, tier: Math.max(1, Math.min(4, Math.floor(Number(rig.tier) || 1))),
            enabled: Boolean(rig.enabled), progress: Math.max(0, Math.min(0.999999, Number(rig.progress) || 0)),
            stored: Math.max(0, Math.min(40, Math.floor(Number(rig.stored) || 0))) }));
        }
        if (pd.frontierOutpost && poi.kind === 'planet' && !poi.hub) {
          poi.frontierOutpost = true;
          poi.hasCommercialInfrastructure = false;
          poi.hub = buildHubMeta('Frontier', delta.depth);
        }
        if (pd.lastHarvestedAt) poi.lastHarvestedAt = pd.lastHarvestedAt;
        if (pd.consumed) poi.consumed = true;
        if (pd.encounterResolved && poi.encounter) poi.encounter.resolved = true;
        if (pd.explored !== undefined) poi.explored = pd.explored;
        if (pd.installationsRevealed !== undefined) poi.installationsRevealed = pd.installationsRevealed;
        if (pd.probeSurveyed !== undefined) poi.probeSurveyed = pd.probeSurveyed;
        if (pd.probeSurveyCount !== undefined) poi.probeSurveyCount = pd.probeSurveyCount;
        if (pd.commercialFacilityDiscovered !== undefined) {
          poi.commercialFacilityDiscovered = pd.commercialFacilityDiscovered;
        }
        if (poi.station) {
          if (pd.stationLevel) poi.station.level = pd.stationLevel;
          if (pd.stationClaimed !== undefined) poi.station.claimed = pd.stationClaimed;
          if (pd.stationCrewId !== undefined) poi.station.assignedCrewId = pd.stationCrewId;
          if (pd.stationWarehouse) poi.station.warehouse = sanitizePhysicalGoodsMap(pd.stationWarehouse);
          if (pd.stationReserved) poi.station.reservedCargo = sanitizePhysicalGoodsMap(pd.stationReserved);
          if (pd.stationStorageCapacity) poi.station.storageCapacity = pd.stationStorageCapacity;
          if (pd.lastDockAt) poi.station.lastDockAt = pd.lastDockAt;
          if (pd.marketStock) poi.station.market.stock = sanitizePhysicalGoodsMap(pd.marketStock, true);
          if (pd.marketCreditReserve !== undefined) poi.station.market.creditReserve = pd.marketCreditReserve;
        }
        if (poi.hub) {
          if (pd.outpostSettled) poi.hub.outpostSettled = true;
          if (pd.outpostLevel) poi.hub.outpostLevel = pd.outpostLevel;
          if (pd.outpostCrewId !== undefined) poi.hub.outpostCrewId = pd.outpostCrewId;
          if (pd.outpostStorage) poi.hub.outpostStorage = sanitizePhysicalGoodsMap(pd.outpostStorage);
          if (pd.outpostReserved) poi.hub.outpostReserved = sanitizePhysicalGoodsMap(pd.outpostReserved);
          if (pd.outpostCargoModules !== undefined) poi.hub.outpostCargoModules = pd.outpostCargoModules;
          if (pd.marketStock) poi.hub.market.stock = sanitizePhysicalGoodsMap(pd.marketStock, true);
          if (pd.marketCreditReserve !== undefined) poi.hub.market.creditReserve = pd.marketCreditReserve;
        }
      }

      if (isHeliosAnchorStation(delta.depth, node.id, poi.id) && poi.station) {
        poi.station.claimed = false;
        poi.station.faction = 'league';
        if (poi.station.assignedCrewId) {
          poi.station.assignedCrewId = null;
        }
      }

      // Preserve pre-Task-02 v3 saves where entered hubs were already exposed/traded
      if (isLegacyMarketSave && poi.hub) {
        const hadLegacyExposure =
          Boolean(nd.entered || nd.charted) ||
          Boolean(pd?.explored) ||
          Boolean(pd?.installationsRevealed) ||
          Boolean(pd?.outpostSettled) ||
          Boolean(pd?.marketStock);
        if (hadLegacyExposure) {
          poi.explored = pd?.explored ?? true;
          poi.installationsRevealed = pd?.installationsRevealed ?? true;
          poi.commercialFacilityDiscovered = pd?.commercialFacilityDiscovered ?? true;
          poi.hasCommercialInfrastructure = true;
        }
      }

      // Re-ensure Phase C structures after station/hub migration flags are resolved, then overlay saved Phase C deltas
      ensurePoiEconomicStructures(delta.seed, delta.depth, node, poi);
      if (pd) {
        applyPoiEconomicDeltas(poi, pd);
      }
      const market = poi.station?.market || (poi.hasCommercialInfrastructure ? poi.hub?.market : undefined);
      if (market && market.stock.mining_rig === undefined) market.stock.mining_rig = pd?.marketStock && 'mining_rig' in pd.marketStock ? 0 : 2;
      if (!pd?.ownership || isHeliosAnchorStation(delta.depth, node.id, poi.id)) {
        syncPoiOwnershipAndPolicies(delta.depth, node.id, poi);
      }
    }

    if (Array.isArray(nd.extraRandomPois)) {
      for (const extra of nd.extraRandomPois) {
        if (!node.system.pois.some((p) => p.id === extra.id)) {
          ensurePoiEconomicStructures(delta.seed, delta.depth, node, extra);
          node.system.pois.push(extra);
        }
      }
    }
  }
  return sector;
}

export function dehydrateState(state: GameState, now = Date.now()): CompactSavePayload {
  const curDelta = dehydrateSector(state.sector);
  const allSectors = { ...structuredClone(state.sectorsByDepth), [state.sector.depth]: curDelta };
  return {
    schemaVersion: SCHEMA_VERSION,
    slotId: state.slotId,
    savedAt: now,
    anchorProgress: structuredClone(state.anchorProgress),
    ...(state.surfaceVisit ? { surfaceVisit: { ...state.surfaceVisit } } : {}),
    credits: state.credits,
    lifetimeCredits: state.lifetimeCredits,
    data: state.data,
    darkMatter: state.darkMatter,
    lifetimeDarkMatter: state.lifetimeDarkMatter,
    warpCharge: state.warpCharge,
    lastPayrollAt: state.lastPayrollAt,
    cargo: { ...state.cargo },
    shipReservedCargo: { ...(state.shipReservedCargo || {}) },
    reputation: { ...state.reputation },
    unlockedSectorDepth: state.unlockedSectorDepth,
    currentNodeId: state.currentNodeId,
    currentPoiId: state.currentPoiId,
    ...(state.shipTravel ? { shipTravel: { ...state.shipTravel } } : {}),
    localPosition: { ...state.localPosition },
    ...(state.localFlight ? { localFlight: { ...state.localFlight } } : {}),
    ...(state.dockedStation ? { dockedStation: { ...state.dockedStation } } : {}),
    currentSector: curDelta,
    sectorsByDepth: allSectors,
    sectorHistory: structuredClone(state.sectorHistory.slice(0, 24)),
    contracts: structuredClone(state.contracts.slice(0, 12)),
    ship: { ...state.ship },
    powerNetwork: structuredClone(state.powerNetwork),
    calendar: { ...state.calendar, notificationPrefs: { ...state.calendar.notificationPrefs } },
    activities: structuredClone(state.activities.slice(0, 40)),
    events: structuredClone(state.events.slice(0, 100)),
    voidPerks: { ...state.voidPerks },
    crew: structuredClone(state.crew),
    recruitOffer: state.recruitOffer ? structuredClone(state.recruitOffer) : null,
    fleet: structuredClone(state.fleet),
    missions: structuredClone(state.missions),
    ...(state.npcSurveys.length ? { npcSurveys: structuredClone(state.npcSurveys) } : {}),
    ...(state.researchReports && state.researchReports.length > 0
      ? { researchReports: structuredClone(state.researchReports) }
      : {}),
    discoveries: structuredClone(state.discoveries.slice(0, 50)),
    feed: structuredClone(state.feed.slice(0, 35)),
    sfxEnabled: state.sfxEnabled,
    vfxEnabled: state.vfxEnabled,
    musicEnabled: state.musicEnabled,
    musicTrack: state.musicTrack,
    musicVolume: state.musicVolume,
    lastTick: state.lastTick,
  };
}

export function hydrateState(raw: unknown, slotIdFallback: SaveSlotId = 'slot-1', now = Date.now()): GameState {
  if (!raw || typeof raw !== 'object') {
    return createFreshState(slotIdFallback, now);
  }
  const obj = raw as Partial<CompactSavePayload>;
  if (obj.schemaVersion !== SCHEMA_VERSION || !obj.currentSector) {
    return createFreshState(slotIdFallback, now);
  }

  const slotId: SaveSlotId =
    obj.slotId === 'slot-1' || obj.slotId === 'slot-2' || obj.slotId === 'slot-3' ? obj.slotId : slotIdFallback;
  const fresh = createFreshState(slotId, now);
  const sector = hydrateSector(obj.currentSector);
  const shipObj = (obj.ship || {}) as Partial<ShipSystems>;
  const perkObj = (obj.voidPerks || {}) as Partial<GameState['voidPerks']>;
  const validTrack: MusicTrackId =
    obj.musicTrack === 'dark' || obj.musicTrack === 'hopeful' || obj.musicTrack === 'exploration'
      ? obj.musicTrack
      : 'hopeful';

  const hullTier = Math.max(1, Math.floor(Number(shipObj.hullTier) || 1));
  const hullMax = Math.max(
    100,
    Number(shipObj.hullMax) || INITIAL_PRICES.starterHullHp + (hullTier - 1) * INITIAL_PRICES.hullTierUpgrade.hpGainPerTier,
  );

  const hydratedCrew: CrewMember[] =
    Array.isArray(obj.crew) && obj.crew.length > 0 ? structuredClone(obj.crew) : fresh.crew;
  for (const member of hydratedCrew) {
    const assign = member.assignment;
    if (assign?.kind === 'station' && assign.depth === sector.depth) {
      const assignedNode = sector.nodes.find((n) => n.id === assign.nodeId);
      const assignedPoi = assignedNode?.system?.pois.find((p) => p.id === assign.poiId);
      if (!assignedPoi?.station?.claimed) {
        member.assignment = { kind: 'ship' };
      }
    }
  }

  const defaultPower = createDefaultPowerNetwork();
  const powerNetwork = obj.powerNetwork && typeof obj.powerNetwork === 'object'
    ? {
        reactor: { ...defaultPower.reactor, ...(obj.powerNetwork.reactor || {}) },
        distributor: { ...defaultPower.distributor, ...(obj.powerNetwork.distributor || {}) },
        reserve: { ...defaultPower.reserve, ...(obj.powerNetwork.reserve || {}) },
        activeProfile: obj.powerNetwork.activeProfile || defaultPower.activeProfile,
        customPriority: Array.isArray(obj.powerNetwork.customPriority) && obj.powerNetwork.customPriority.length === 7
          ? [...obj.powerNetwork.customPriority]
          : [...defaultPower.customPriority],
        lastAlertKey: obj.powerNetwork.lastAlertKey,
      }
    : defaultPower;

  const defaultCal = createDefaultCalendarState();
  const calendar = obj.calendar && typeof obj.calendar === 'object'
    ? {
        simTimeMs: Number.isFinite(Number(obj.calendar.simTimeMs)) ? Number(obj.calendar.simTimeMs) : defaultCal.simTimeMs,
        speed: ([0, 1, 2].includes(Number(obj.calendar.speed)) ? Number(obj.calendar.speed) : [4, 8].includes(Number(obj.calendar.speed)) ? 2 : 1) as GameState['calendar']['speed'],
        pausedByCriticalEvent: Boolean(obj.calendar.pausedByCriticalEvent),
        offlineScheduledBehavior: (obj.calendar.offlineScheduledBehavior === 'wait' ? 'wait' : 'execute') as GameState['calendar']['offlineScheduledBehavior'],
        notificationPrefs: { ...defaultCal.notificationPrefs, ...(obj.calendar.notificationPrefs || {}) },
      }
    : defaultCal;

  const rawNodeId = Number(obj.currentNodeId);
  const currentNodeId = Number.isInteger(rawNodeId) && sector.nodes.some((n) => n.id === rawNodeId && n.revealed)
    ? rawNodeId
    : 0;
  ensureNodeSystem(sector.nodes[currentNodeId], sector.depth, sector.seed);

  let shipTravel: ShipTravelState | null = null;
  if (obj.shipTravel && typeof obj.shipTravel === 'object') {
    const st = obj.shipTravel;
    const destOk = sector.nodes.some((n) => n.id === st.toNodeId && n.revealed);
    if (
      st.scope === 'sector' &&
      destOk &&
      Number.isFinite(st.fromX) &&
      Number.isFinite(st.fromY) &&
      Number.isFinite(st.toX) &&
      Number.isFinite(st.toY) &&
      Number.isFinite(st.durationMs) &&
      st.durationMs > 0
    ) {
      shipTravel = {
        scope: 'sector',
        fromNodeId: Number.isInteger(st.fromNodeId) ? st.fromNodeId : currentNodeId,
        toNodeId: st.toNodeId,
        fromX: st.fromX,
        fromY: st.fromY,
        toX: st.toX,
        toY: st.toY,
        elapsedMs: Math.max(0, Math.min(st.durationMs, Number(st.elapsedMs) || 0)),
        durationMs: st.durationMs,
        headingDeg: Number.isFinite(st.headingDeg) ? st.headingDeg : -24,
      };
    }
  }

  const rawPoiId = typeof obj.currentPoiId === 'string' || obj.currentPoiId === null ? obj.currentPoiId : null;
  const curSystemPois = sector.nodes[currentNodeId]?.system?.pois || [];

  let localFlight: LocalFlightState | null = null;
  if (!shipTravel && obj.localFlight && typeof obj.localFlight === 'object') {
    const lf = obj.localFlight;
    const rawTargetPoiId = typeof lf.targetPoiId === 'string' && lf.targetPoiId.length > 0 ? lf.targetPoiId : null;
    const targetPoi = rawTargetPoiId
      ? curSystemPois.find((p) => p.id === rawTargetPoiId && !p.consumed)
      : null;
    const coordTargetOk = rawTargetPoiId === null && validateSystemCoordinates(lf.toX, lf.toY).valid;
    if (
      lf.scope === 'system' &&
      lf.nodeId === currentNodeId &&
      (Boolean(targetPoi) || coordTargetOk) &&
      Number.isFinite(lf.fromX) &&
      Number.isFinite(lf.fromY) &&
      Number.isFinite(lf.toX) &&
      Number.isFinite(lf.toY) &&
      Number.isFinite(lf.durationMs) &&
      lf.durationMs > 0
    ) {
      localFlight = {
        scope: 'system',
        nodeId: currentNodeId,
        targetPoiId: rawTargetPoiId,
        ...(typeof lf.destinationLabel === 'string'
          ? { destinationLabel: lf.destinationLabel }
          : rawTargetPoiId === null
            ? { destinationLabel: `(${Math.round(lf.toX)}, ${Math.round(lf.toY)})` }
            : {}),
        fromX: lf.fromX,
        fromY: lf.fromY,
        toX: lf.toX,
        toY: lf.toY,
        elapsedMs: Math.max(0, Math.min(lf.durationMs, Number(lf.elapsedMs) || 0)),
        durationMs: lf.durationMs,
        headingDeg: Number.isFinite(lf.headingDeg) ? lf.headingDeg : -22,
      };
    }
  }

  let dockedStation: DockedStationState | null = null;
  if (!shipTravel && !localFlight && obj.dockedStation && typeof obj.dockedStation === 'object') {
    const ds = obj.dockedStation;
    const stPoi = curSystemPois.find((p) => p.id === ds.poiId && p.kind === 'base' && p.station && !p.consumed);
    if (ds.depth === sector.depth && ds.nodeId === currentNodeId && stPoi) {
      dockedStation = { depth: sector.depth, nodeId: currentNodeId, poiId: stPoi.id };
    }
  } else if (
    !shipTravel &&
    !localFlight &&
    obj.dockedStation === undefined &&
    rawPoiId
  ) {
    // Migrate legacy v3 saves that stored docked location only in currentPoiId
    const legacyStation = curSystemPois.find((p) => p.id === rawPoiId && p.kind === 'base' && p.station && !p.consumed);
    if (legacyStation) {
      dockedStation = { depth: sector.depth, nodeId: currentNodeId, poiId: legacyStation.id };
    }
  }

  let localPosition: LocalShipPosition;
  if (localFlight) {
    const t = Math.max(0, Math.min(1, localFlight.elapsedMs / Math.max(1, localFlight.durationMs)));
    localPosition = {
      nodeId: currentNodeId,
      x: localFlight.fromX + (localFlight.toX - localFlight.fromX) * t,
      y: localFlight.fromY + (localFlight.toY - localFlight.fromY) * t,
      headingDeg: localFlight.headingDeg,
    };
  } else if (
    obj.localPosition &&
    typeof obj.localPosition === 'object' &&
    obj.localPosition.nodeId === currentNodeId &&
    Number.isFinite(obj.localPosition.x) &&
    Number.isFinite(obj.localPosition.y)
  ) {
    const pt = clampSystemCoord(obj.localPosition.x, obj.localPosition.y);
    localPosition = {
      nodeId: currentNodeId,
      x: pt.x,
      y: pt.y,
      headingDeg: Number.isFinite(obj.localPosition.headingDeg) ? obj.localPosition.headingDeg : -22,
    };
  } else if (dockedStation) {
    const stPoi = curSystemPois.find((p) => p.id === dockedStation!.poiId)!;
    localPosition = { nodeId: currentNodeId, ...getStationMoorPosition(stPoi) };
  } else if (rawPoiId) {
    const legacyPoi = curSystemPois.find((p) => p.id === rawPoiId && !p.consumed);
    localPosition = legacyPoi
      ? { nodeId: currentNodeId, ...getPoiApproachPoint(legacyPoi, SYSTEM_ENTRY_X, SYSTEM_ENTRY_Y), headingDeg: -22 }
      : { nodeId: currentNodeId, x: SYSTEM_ENTRY_X, y: SYSTEM_ENTRY_Y, headingDeg: -22 };
  } else {
    const anchorSt = curSystemPois.find((p) => p.kind === 'base' && p.station);
    localPosition = anchorSt
      ? { nodeId: currentNodeId, ...getStationUndockPosition(anchorSt) }
      : { nodeId: currentNodeId, x: SYSTEM_ENTRY_X, y: SYSTEM_ENTRY_Y, headingDeg: -22 };
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    slotId,
    credits: Math.max(0, Number(obj.credits) || 0),
    anchorProgress: createAnchorProgress(obj.anchorProgress),
    ...(obj.surfaceVisit && Number.isInteger(obj.surfaceVisit.nodeId) && typeof obj.surfaceVisit.poiId === 'string' &&
      Number.isFinite(obj.surfaceVisit.x) && Number.isFinite(obj.surfaceVisit.y)
      ? { surfaceVisit: { nodeId: obj.surfaceVisit.nodeId, poiId: obj.surfaceVisit.poiId,
        x: clampSurface(obj.surfaceVisit.x, 3, SURFACE_WORLD.width - 3), y: clampSurface(obj.surfaceVisit.y, 3, SURFACE_WORLD.height - 3) } } : {}),
    lifetimeCredits: Math.max(0, Number(obj.lifetimeCredits) || 0),
    data: Math.max(0, Number(obj.data) || 0),
    darkMatter: Math.max(0, Math.floor(Number(obj.darkMatter) || 0)),
    lifetimeDarkMatter: Math.max(0, Math.floor(Number(obj.lifetimeDarkMatter) || 0)),
    warpCharge: Math.max(0, Math.min(100, Number(obj.warpCharge ?? 100))),
    lastPayrollAt: Math.max(0, Number(obj.lastPayrollAt) || now),
    cargo: sanitizePhysicalGoodsMap(obj.cargo),
    shipReservedCargo: sanitizePhysicalGoodsMap(obj.shipReservedCargo),
    reputation: {
      league: Number(obj.reputation?.league ?? 10),
      guild: Number(obj.reputation?.guild ?? 5),
      syndicate: Number(obj.reputation?.syndicate ?? 0),
    },
    unlockedSectorDepth: Math.max(1, Math.floor(Number(obj.unlockedSectorDepth) || sector.depth)),
    currentNodeId,
    currentPoiId: rawPoiId,
    shipTravel,
    localPosition,
    localFlight,
    dockedStation,
    sector,
    sectorsByDepth:
      obj.sectorsByDepth && typeof obj.sectorsByDepth === 'object'
        ? structuredClone(obj.sectorsByDepth)
        : { [sector.depth]: structuredClone(obj.currentSector) },
    sectorHistory: Array.isArray(obj.sectorHistory) ? structuredClone(obj.sectorHistory.slice(0, 24)) : [],
    contracts: Array.isArray(obj.contracts) ? structuredClone(obj.contracts) : generateFactionContracts(sector.depth, sector.seed),
    activeCardRun: null,
    ship: {
      hullTier,
      hullHp: Math.max(10, Math.min(hullMax, Number(shipObj.hullHp) || hullMax)),
      hullMax,
      driveLevel: Math.max(1, Math.floor(Number(shipObj.driveLevel) || 1)),
      cargoLevel: Math.max(1, Math.floor(Number(shipObj.cargoLevel) || 1)),
      miningLevel: Math.max(1, Math.floor(Number(shipObj.miningLevel) || 1)),
      scannerLevel: Math.max(1, Math.floor(Number(shipObj.scannerLevel) || 1)),
      scannerPowerLevel: Math.max(1, Math.floor(Number(shipObj.scannerPowerLevel) || Number(shipObj.scannerLevel) || 1)),
      capacitorLevel: Math.max(1, Math.floor(Number(shipObj.capacitorLevel) || 1)),
      warpRangeLevel: Math.max(1, Math.floor(Number(shipObj.warpRangeLevel) || 1)),
      warpEnergyLevel: Math.max(1, Math.floor(Number(shipObj.warpEnergyLevel) || Number(shipObj.capacitorLevel) || 1)),
      hardpointLevel: Math.max(1, Math.floor(Number(shipObj.hardpointLevel) || 1)),
      quartersLevel: Math.max(1, Math.floor(Number(shipObj.quartersLevel) || 1)),
      officersLevel: Math.max(1, Math.floor(Number(shipObj.officersLevel) || 1)),
      probesTotal: Math.max(1, Math.floor(Number(shipObj.probesTotal) || INITIAL_PRICES.starterProbes)),
    },
    powerNetwork,
    calendar,
    activities: Array.isArray(obj.activities) ? structuredClone(obj.activities) : [],
    events: Array.isArray(obj.events) ? structuredClone(obj.events) : fresh.events,
    pendingOfflineSummary: null,
    voidPerks: {
      warpDrive: Math.max(0, Math.floor(Number(perkObj.warpDrive) || 0)),
      deepSensors: Math.max(0, Math.floor(Number(perkObj.deepSensors) || 0)),
      probeBay: Math.max(0, Math.floor(Number(perkObj.probeBay) || 0)),
      crewQuarters: Math.max(0, Math.floor(Number(perkObj.crewQuarters) || 0)),
    },
    crew: hydratedCrew,
    recruitOffer: Array.isArray(obj.recruitOffer) ? structuredClone(obj.recruitOffer) : fresh.recruitOffer,
    fleet: Array.isArray(obj.fleet)
      ? structuredClone(obj.fleet).map((v) => ({
          ...v,
          ...(v.cargo ? { cargo: sanitizePhysicalGoodsMap(v.cargo) } : {}),
          ...(v.cargoReserved ? { cargoReserved: sanitizePhysicalGoodsMap(v.cargoReserved) } : {}),
        }))
      : [],
    missions: Array.isArray(obj.missions) ? structuredClone(obj.missions) : [],
    researchReports: Array.isArray(obj.researchReports) ? structuredClone(obj.researchReports) : [],
    npcSurveys: Array.isArray(obj.npcSurveys) ? obj.npcSurveys.filter(s =>
      s && Number.isFinite(s.sectorSeed) && Number.isFinite(s.depth) && Number.isFinite(s.nodeId) &&
      typeof s.poiId === 'string' && (s.faction === 'league' || s.faction === 'guild') &&
      Number.isFinite(s.discoveredSimMs)).map(s => ({ ...s })) : [],
    discoveries: Array.isArray(obj.discoveries) ? structuredClone(obj.discoveries.slice(0, 50)) : fresh.discoveries,
    feed: Array.isArray(obj.feed) ? structuredClone(obj.feed.slice(0, 35)) : fresh.feed,
    sfxEnabled: obj.sfxEnabled !== false,
    vfxEnabled: obj.vfxEnabled !== false,
    musicEnabled: obj.musicEnabled !== false,
    musicTrack: validTrack,
    musicVolume: Number.isFinite(Number(obj.musicVolume)) ? Math.max(0, Math.min(1, Number(obj.musicVolume))) : 0.45,
    lastTick: Math.max(0, Number(obj.lastTick) || now),
  };
}

export function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  if (abs < 1000) return n >= 100 || Number.isInteger(n) ? String(Math.round(n)) : n.toFixed(1);
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  const tier = Math.min(units.length - 1, Math.floor(Math.log10(abs) / 3) - 1);
  const val = n / Math.pow(1000, tier + 1);
  return `${val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)}${units[tier]}`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}
