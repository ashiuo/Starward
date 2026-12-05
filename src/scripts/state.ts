import { getShipSkillPools } from './cards';
import { getGoodDef, GOODS_CATALOG, type GoodId } from './goods';
import { INITIAL_PRICES } from './initialPrices';
import {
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
  GameState,
  MusicTrackId,
  NodeDelta,
  PlanetHubMeta,
  PoiDelta,
  SaveSlotId,
  SectorDelta,
  SectorNode,
  ShipBayKey,
  ShipSystems,
  StarSector,
} from './types';

export const SCHEMA_VERSION = 3;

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

export function passiveCreditsPerSec(state: GameState): number {
  const driveBase =
    INITIAL_PRICES.baseCreditsPerSec * Math.pow(INITIAL_PRICES.driveLevelOutputMult, state.ship.driveLevel - 1);

  const engineerBonus = state.crew
    .filter((c) => c.role === 'Engineer' && c.assignment.kind === 'ship')
    .reduce((acc, c) => acc + 0.18 * (1 + (c.level - 1) * 0.12), 0);

  const chartedCount = Math.max(0, state.sector.nodes.filter((n) => n.charted).length - 1);

  let facilityCredits = 0;
  for (const node of state.sector.nodes) {
    for (const poi of node.system.pois) {
      if (poi.station?.claimed) {
        const crewBoost = poi.station.assignedCrewId ? 1.55 : 1;
        const specBoost = poi.station.specialty === 'Mining' || poi.station.specialty === 'Refinery' ? 1.3 : 1;
        facilityCredits += INITIAL_PRICES.station.passiveCreditsPerSecPerRank * poi.station.level * crewBoost * specBoost;
      }
      if (poi.hub?.outpostSettled) {
        const crewBoost = poi.hub.outpostCrewId ? 1.55 : 1;
        facilityCredits += INITIAL_PRICES.outpost.passiveCreditsPerSec * (1 + state.sector.depth * 0.2) * crewBoost;
      }
    }
  }

  const sectorBonus = 1 + chartedCount * 0.11 + (state.sector.depth - 1) * 0.16;
  const voidBonus = 1 + (state.voidPerks.warpDrive || 0) * 0.22;
  return Number((driveBase * (1 + engineerBonus) * sectorBonus * voidBonus + facilityCredits).toFixed(2));
}

export function passiveDataPerMin(state: GameState): number {
  let perMin = 0;
  for (const node of state.sector.nodes) {
    for (const poi of node.system.pois) {
      if (poi.station?.claimed && poi.station.specialty === 'Research') {
        const crewBoost = poi.station.assignedCrewId ? 1.5 : 1;
        perMin += 4 * poi.station.level * crewBoost;
      }
      if (poi.hub?.outpostSettled) {
        const crewBoost = poi.hub.outpostCrewId ? 1.4 : 1;
        perMin += INITIAL_PRICES.outpost.passiveDataPerMin * crewBoost;
      }
    }
  }
  return Number(perMin.toFixed(1));
}

export function radarCooldownSec(state: GameState): number {
  return Math.max(
    4,
    INITIAL_PRICES.radarCooldownBaseSec -
      (state.ship.scannerLevel - 1) * INITIAL_PRICES.radarCooldownScannerReductionSec -
      (state.voidPerks.deepSensors || 0) * INITIAL_PRICES.radarCooldownVoidReductionSec,
  );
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
  const contracts = generateFactionContracts(1, seed);

  return {
    schemaVersion: SCHEMA_VERSION,
    slotId,
    credits: INITIAL_PRICES.starterCredits,
    lifetimeCredits: INITIAL_PRICES.starterCredits,
    data: INITIAL_PRICES.starterData,
    darkMatter: INITIAL_PRICES.starterDarkMatter,
    lifetimeDarkMatter: INITIAL_PRICES.starterDarkMatter,
    warpCharge: 100,
    lastScanTime: 0,
    lastPayrollAt: now,
    cargo: {
      rations: 3,
      water: 3,
      stardust_ore: 2,
    },
    reputation: {
      league: 10,
      guild: 5,
      syndicate: 0,
    },
    unlockedSectorDepth: 1,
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
      capacitorLevel: 1,
      hardpointLevel: 1,
      quartersLevel: 1,
      officersLevel: 1,
      probesTotal: INITIAL_PRICES.starterProbes,
    },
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
    discoveries: [
      {
        id: 'disc-anchor-1',
        title: `${sector.name} Entered`,
        detail: `Captain ${captain.name} at the helm. Max 2 Officers + 4 Crew ready to recruit; trade dynamically, hoard supply, and unlock midgame Fleet ships.`,
        sectorName: sector.name,
        depth: 1,
        timestamp: now,
      },
    ],
    feed: [
      {
        time: now,
        text: `Captain ${captain.name} commissioned in ${sector.name} (${INITIAL_PRICES.starterCredits} CR · Caps: ${INITIAL_PRICES.starterMaxOfficersBase} Off / ${INITIAL_PRICES.starterMaxCrewBase} Crew).`,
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
    const basePoiIds = new Set(baseNode?.system.pois.map((p) => p.id) ?? []);
    const poiDeltas: Record<string, PoiDelta> = {};
    const extraRandomPois = node.system.pois.filter((p) => !basePoiIds.has(p.id) && !p.consumed);

    for (const poi of node.system.pois) {
      if (!basePoiIds.has(poi.id)) continue;
      const basePoi = baseNode?.system.pois.find((bp) => bp.id === poi.id);
      const hasWarehouse = poi.station?.warehouse && Object.values(poi.station.warehouse).some((v) => (v || 0) > 0);
      const stMarketDirty =
        poi.station?.market && stockChanged(poi.station.market.stock, basePoi?.station?.market.stock);
      const hubMarketDirty =
        poi.hub?.market && stockChanged(poi.hub.market.stock, basePoi?.hub?.market.stock);

      const stationDirty =
        poi.station &&
        (poi.station.level > 1 ||
          poi.station.lastDockAt > 0 ||
          poi.station.claimed !== Boolean(basePoi?.station?.claimed) ||
          poi.station.assignedCrewId !== null ||
          Boolean(hasWarehouse) ||
          Boolean(stMarketDirty));
      const hubDirty =
        poi.hub &&
        (poi.hub.outpostSettled ||
          poi.hub.outpostLevel > 0 ||
          poi.hub.outpostCrewId !== null ||
          Boolean(hubMarketDirty));

      const dirty =
        poi.consumed ||
        poi.lastHarvestedAt > 0 ||
        poi.encounter?.resolved ||
        stationDirty ||
        hubDirty;

      if (dirty) {
        const marketStock = poi.hub?.market?.stock || poi.station?.market?.stock;
        poiDeltas[poi.id] = {
          ...(poi.lastHarvestedAt > 0 ? { lastHarvestedAt: poi.lastHarvestedAt } : {}),
          ...(poi.consumed ? { consumed: true } : {}),
          ...(poi.encounter?.resolved ? { encounterResolved: true } : {}),
          ...(poi.station && poi.station.level > 1 ? { stationLevel: poi.station.level } : {}),
          ...(poi.station && poi.station.claimed !== Boolean(basePoi?.station?.claimed)
            ? { stationClaimed: poi.station.claimed }
            : {}),
          ...(poi.station && poi.station.assignedCrewId !== null ? { stationCrewId: poi.station.assignedCrewId } : {}),
          ...(poi.station && hasWarehouse ? { stationWarehouse: { ...poi.station.warehouse } } : {}),
          ...(poi.station && poi.station.lastDockAt > 0 ? { lastDockAt: poi.station.lastDockAt } : {}),
          ...((stMarketDirty || hubMarketDirty) && marketStock ? { marketStock: { ...marketStock } } : {}),
          ...(poi.hub?.outpostSettled ? { outpostSettled: true } : {}),
          ...(poi.hub && poi.hub.outpostLevel > 0 ? { outpostLevel: poi.hub.outpostLevel } : {}),
          ...(poi.hub && poi.hub.outpostCrewId !== null ? { outpostCrewId: poi.hub.outpostCrewId } : {}),
        };
      }
    }

    const baseSpawnCount = baseNode?.system.randomSpawnCount ?? 0;
    const isDirty =
      !baseNode ||
      node.revealed !== baseNode.revealed ||
      node.charted !== baseNode.charted ||
      node.scansCount !== baseNode.scansCount ||
      node.dmDeposit !== baseNode.dmDeposit ||
      Boolean(node.anomaly?.resolved) ||
      Object.keys(poiDeltas).length > 0 ||
      extraRandomPois.length > 0 ||
      node.system.randomSpawnCount !== baseSpawnCount;

    if (isDirty) {
      nodeDeltas[node.id] = {
        revealed: node.revealed,
        charted: node.charted,
        scansCount: node.scansCount,
        dmDeposit: node.dmDeposit,
        anomalyResolved: Boolean(node.anomaly?.resolved),
        poiDeltas,
        extraRandomPois,
        randomSpawnCount: node.system.randomSpawnCount,
      };
    }
  }

  return {
    depth: sector.depth,
    seed: sector.seed,
    nodeDeltas,
  };
}

export function hydrateSector(delta: SectorDelta): StarSector {
  const sector = generateSector(delta.depth, delta.seed);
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
    node.system.randomSpawnCount = Math.max(node.system.randomSpawnCount, nd.randomSpawnCount || 0);

    for (const poi of node.system.pois) {
      const pd = nd.poiDeltas?.[poi.id];
      if (!pd) continue;
      if (pd.lastHarvestedAt) poi.lastHarvestedAt = pd.lastHarvestedAt;
      if (pd.consumed) poi.consumed = true;
      if (pd.encounterResolved && poi.encounter) poi.encounter.resolved = true;
      if (poi.station) {
        if (pd.stationLevel) poi.station.level = pd.stationLevel;
        if (pd.stationClaimed !== undefined) poi.station.claimed = pd.stationClaimed;
        if (pd.stationCrewId !== undefined) poi.station.assignedCrewId = pd.stationCrewId;
        if (pd.stationWarehouse) poi.station.warehouse = { ...pd.stationWarehouse };
        if (pd.lastDockAt) poi.station.lastDockAt = pd.lastDockAt;
        if (pd.marketStock) poi.station.market.stock = { ...pd.marketStock };
      }
      if (poi.hub) {
        if (pd.outpostSettled) poi.hub.outpostSettled = true;
        if (pd.outpostLevel) poi.hub.outpostLevel = pd.outpostLevel;
        if (pd.outpostCrewId !== undefined) poi.hub.outpostCrewId = pd.outpostCrewId;
        if (pd.marketStock) poi.hub.market.stock = { ...pd.marketStock };
      }
    }

    if (Array.isArray(nd.extraRandomPois)) {
      for (const extra of nd.extraRandomPois) {
        if (!node.system.pois.some((p) => p.id === extra.id)) {
          node.system.pois.push(extra);
        }
      }
    }
  }
  return sector;
}

export function dehydrateState(state: GameState, now = Date.now()): CompactSavePayload {
  const curDelta = dehydrateSector(state.sector);
  const allSectors = { ...state.sectorsByDepth, [state.sector.depth]: curDelta };
  return {
    schemaVersion: SCHEMA_VERSION,
    slotId: state.slotId,
    savedAt: now,
    credits: state.credits,
    lifetimeCredits: state.lifetimeCredits,
    data: state.data,
    darkMatter: state.darkMatter,
    lifetimeDarkMatter: state.lifetimeDarkMatter,
    warpCharge: state.warpCharge,
    lastScanTime: state.lastScanTime,
    lastPayrollAt: state.lastPayrollAt,
    cargo: { ...state.cargo },
    reputation: { ...state.reputation },
    unlockedSectorDepth: state.unlockedSectorDepth,
    currentSector: curDelta,
    sectorsByDepth: allSectors,
    sectorHistory: state.sectorHistory.slice(0, 24),
    contracts: state.contracts.slice(0, 12),
    ship: { ...state.ship },
    voidPerks: { ...state.voidPerks },
    crew: state.crew,
    recruitOffer: state.recruitOffer,
    fleet: state.fleet,
    missions: state.missions,
    discoveries: state.discoveries.slice(0, 50),
    feed: state.feed.slice(0, 35),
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

  const hydratedCrew = Array.isArray(obj.crew) && obj.crew.length > 0 ? obj.crew : fresh.crew;

  return {
    schemaVersion: SCHEMA_VERSION,
    slotId,
    credits: Math.max(0, Number(obj.credits) || 0),
    lifetimeCredits: Math.max(0, Number(obj.lifetimeCredits) || 0),
    data: Math.max(0, Number(obj.data) || 0),
    darkMatter: Math.max(0, Math.floor(Number(obj.darkMatter) || 0)),
    lifetimeDarkMatter: Math.max(0, Math.floor(Number(obj.lifetimeDarkMatter) || 0)),
    warpCharge: Math.max(0, Math.min(100, Number(obj.warpCharge ?? 100))),
    lastScanTime: Math.max(0, Number(obj.lastScanTime) || 0),
    lastPayrollAt: Math.max(0, Number(obj.lastPayrollAt) || now),
    cargo: obj.cargo && typeof obj.cargo === 'object' ? { ...obj.cargo } : {},
    reputation: {
      league: Number(obj.reputation?.league ?? 10),
      guild: Number(obj.reputation?.guild ?? 5),
      syndicate: Number(obj.reputation?.syndicate ?? 0),
    },
    unlockedSectorDepth: Math.max(1, Math.floor(Number(obj.unlockedSectorDepth) || sector.depth)),
    sector,
    sectorsByDepth: obj.sectorsByDepth && typeof obj.sectorsByDepth === 'object' ? obj.sectorsByDepth : { [sector.depth]: obj.currentSector },
    sectorHistory: Array.isArray(obj.sectorHistory) ? obj.sectorHistory.slice(0, 24) : [],
    contracts: Array.isArray(obj.contracts) ? obj.contracts : generateFactionContracts(sector.depth, sector.seed),
    activeCardRun: null,
    ship: {
      hullTier,
      hullHp: Math.max(10, Math.min(hullMax, Number(shipObj.hullHp) || hullMax)),
      hullMax,
      driveLevel: Math.max(1, Math.floor(Number(shipObj.driveLevel) || 1)),
      cargoLevel: Math.max(1, Math.floor(Number(shipObj.cargoLevel) || 1)),
      miningLevel: Math.max(1, Math.floor(Number(shipObj.miningLevel) || 1)),
      scannerLevel: Math.max(1, Math.floor(Number(shipObj.scannerLevel) || 1)),
      capacitorLevel: Math.max(1, Math.floor(Number(shipObj.capacitorLevel) || 1)),
      hardpointLevel: Math.max(1, Math.floor(Number(shipObj.hardpointLevel) || 1)),
      quartersLevel: Math.max(1, Math.floor(Number(shipObj.quartersLevel) || 1)),
      officersLevel: Math.max(1, Math.floor(Number(shipObj.officersLevel) || 1)),
      probesTotal: Math.max(1, Math.floor(Number(shipObj.probesTotal) || INITIAL_PRICES.starterProbes)),
    },
    voidPerks: {
      warpDrive: Math.max(0, Math.floor(Number(perkObj.warpDrive) || 0)),
      deepSensors: Math.max(0, Math.floor(Number(perkObj.deepSensors) || 0)),
      probeBay: Math.max(0, Math.floor(Number(perkObj.probeBay) || 0)),
      crewQuarters: Math.max(0, Math.floor(Number(perkObj.crewQuarters) || 0)),
    },
    crew: hydratedCrew,
    recruitOffer: Array.isArray(obj.recruitOffer) ? obj.recruitOffer : fresh.recruitOffer,
    fleet: Array.isArray(obj.fleet) ? obj.fleet : [],
    missions: Array.isArray(obj.missions) ? obj.missions : [],
    discoveries: Array.isArray(obj.discoveries) ? obj.discoveries.slice(0, 50) : fresh.discoveries,
    feed: Array.isArray(obj.feed) ? obj.feed.slice(0, 35) : fresh.feed,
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
