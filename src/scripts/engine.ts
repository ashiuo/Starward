import {
  ACTIVITY_RECIPES,
  advanceActivities,
  cancelScheduledActivity,
  getOutpostCapabilities,
  getStationCapabilities,
  startOrScheduleActivity,
} from './activities';
import {
  clampOfflineRealMs,
  formatStarwardClock,
  realMsToStarwardMs,
  realSecToStarwardMsAt1x,
  starwardMsToRealSecAt1x,
} from './calendar';
import { createCardSession, generateSingleCard, getShipSkillPools } from './cards';
import {
  FACTIONS_CATALOG,
  getDynamicMarketPrice,
  getPoiFaction,
  quoteTrade,
  tickSectorMarkets,
} from './economy';
import {
  acknowledgeAllCriticalAndResume,
  acknowledgeEvent,
  emitEvent,
  getUnacknowledgedCriticalEvents,
  triggerSampleEventsForInspection,
} from './events';
import { getGoodDef, isValidPhysicalGoodId, type GoodId } from './goods';
import {
  advanceSectorIndustry,
  consumeDepositUnits,
  ensureResearchReport,
  findPoiDepositForResource,
  generatePoiFacilities,
  getProductionRecipe,
  getResearchReportBuyerAtPoi,
  revealPoiDepositsOnSurvey,
  sellResearchReport,
  startProductionJob,
  syncPoiOwnershipAndPolicies,
  toggleFacilityEnabled,
} from './industry';
import { INITIAL_PRICES } from './initialPrices';
import {
  addGoodToLocation,
  decodeLocationKey,
  transferAllEligibleBetweenLocations,
  transferGoodsBetweenLocations,
} from './logistics';
import {
  applyReactorDamage,
  isModulePowered,
  moveCustomPriorityModule,
  setPowerProfile,
  tickPowerNetwork,
} from './power';
import {
  calculateDistanceLy,
  createRandomSystemPoi,
  ensureNodeSystem,
  generateCrewCandidates,
  generateFactionContracts,
  generateSector,
  ROLE_META,
} from './procedural';
import { hashSeed, mulberry32 } from './rng';
import {
  countEnlistedCrew,
  countOfficers,
  crewHireCost,
  dehydrateSector,
  evaluateMarketAccess,
  fleetDeployCost,
  formatNum,
  getDistanceToPoi,
  getFlagshipLocalPosition,
  getFlagshipSectorPosition,
  getPoiApproachPoint,
  getPoiApproachRangePx,
  getPoiDockingRangePx,
  getScannerPower,
  getScannerRangeLy,
  getStationInNode,
  getStationMoorPosition,
  getStationUndockPosition,
  getSystemStationBonus,
  getWarpDriveSpecs,
  hullTierUpgradeCost,
  hydrateSector,
  isDockedAt,
  isHeliosAnchorStation,
  isWithinApproachRange,
  isWithinDockingRange,
  maxActiveProbes,
  maxCargoCapacity,
  maxCrewSlots,
  maxFleetSlots,
  maxOfficerSlots,
  radarCooldownSec,
  sectorJumpDarkMatterPreview,
  shipBayCost,
  shipCruiseSpeedMult,
  stationUpgradeCost,
  SYSTEM_ENTRY_X,
  SYSTEM_ENTRY_Y,
  totalPayrollCost,
  usedCargoWeight,
  validateSystemCoordinates,
  voidPerkCost,
} from './state';
import { aggregateCrewTraitEffects, aggregateShipTraitEffects } from './traits';
import type {
  ActiveMission,
  CrewAssignment,
  CrewMember,
  FacilityCapability,
  FactionId,
  FleetOrderKind,
  FleetVessel,
  GameState,
  OfflineReturnSummary,
  PopupKind,
  PowerModuleId,
  PowerProfileId,
  SectorNode,
  ShipBayKey,
  SimSpeed,
  SystemPoi,
} from './types';

export interface EngineActionOutcome {
  toast?: string;
  popup?: PopupKind;
  burstColor?: string;
  sound?: 'click' | 'scan' | 'launch' | 'success' | 'warn' | 'jump';
  floatText?: string;
  warpStreak?: boolean;
  radarPulse?: boolean;
}

export function getAdjacentNodeIds(state: GameState, nodeId: number): number[] {
  const out: number[] = [];
  for (const e of state.sector.edges) {
    if (e.from === nodeId) out.push(e.to);
    else if (e.to === nodeId) out.push(e.from);
  }
  return out;
}

export function isNodeBusy(state: GameState, nodeId: number): ActiveMission | undefined {
  return state.missions.find((m) => m.scope === 'sector' && m.nodeId === nodeId);
}

export function isPoiBusy(state: GameState, nodeId: number, poiId: string): ActiveMission | undefined {
  return state.missions.find((m) => m.scope === 'system' && m.nodeId === nodeId && m.poiId === poiId);
}

export function isCrewBusy(state: GameState, crewId: string): ActiveMission | undefined {
  return state.missions.find((m) => m.crewId === crewId);
}

export function activeProbeCount(state: GameState): number {
  return state.missions.filter((m) => m.kind === 'probe').length;
}

export function revealAdjacentNodes(state: GameState, nodeId: number): SectorNode[] {
  const newlyRevealed: SectorNode[] = [];
  for (const adjId of getAdjacentNodeIds(state, nodeId)) {
    const target = state.sector.nodes.find((n) => n.id === adjId);
    if (target && !target.revealed) {
      target.revealed = true;
      newlyRevealed.push(target);
    }
  }
  return newlyRevealed;
}

function addFeed(state: GameState, text: string, time: number): void {
  state.feed.unshift({ time, text });
  if (state.feed.length > 35) state.feed.length = 35;
}

function addDiscovery(state: GameState, title: string, detail: string, time: number): void {
  state.discoveries.unshift({
    id: `disc-${hashSeed(`${title}-${time}-${state.discoveries.length}`)}`,
    title,
    detail,
    sectorName: state.sector.name,
    depth: state.sector.depth,
    timestamp: time,
  });
  if (state.discoveries.length > 50) state.discoveries.length = 50;
}

export function shiftReputation(state: GameState, faction: FactionId, delta: number): void {
  const next = Math.max(-100, Math.min(100, (state.reputation[faction] || 0) + Math.round(delta)));
  state.reputation[faction] = next;
}

export function getFreeShipCargoQty(state: GameState, goodId: GoodId): number {
  const held = Math.floor(state.cargo[goodId] || 0);
  const res = Math.floor(state.shipReservedCargo?.[goodId] || 0);
  return Math.max(0, held - res);
}

function consumeShipCargo(state: GameState, goodId: GoodId, qty: number): boolean {
  if (getFreeShipCargoQty(state, goodId) < qty) return false;
  state.cargo[goodId] = Math.max(0, (state.cargo[goodId] || 0) - qty);
  if (state.cargo[goodId] === 0 && !(state.shipReservedCargo?.[goodId] || 0)) {
    delete state.cargo[goodId];
  }
  return true;
}

export function addCargoToHold(state: GameState, goodId: GoodId, qty: number): number {
  const def = getGoodDef(goodId);
  const freeWeight = Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state));
  const fit = Math.min(qty, Math.floor(freeWeight / def.weight));
  if (fit <= 0) return 0;
  state.cargo[goodId] = (state.cargo[goodId] || 0) + fit;
  return fit;
}

export function jettisonCargoItem(state: GameState, goodId: GoodId, qty = 1, now = Date.now()): EngineActionOutcome {
  const free = getFreeShipCargoQty(state, goodId);
  if (free <= 0) {
    const res = state.shipReservedCargo?.[goodId] || 0;
    return res > 0
      ? { toast: `Reserved ${getGoodDef(goodId).name} cannot be jettisoned while committed to a scheduled activity.`, sound: 'warn' }
      : {};
  }
  const drop = Math.min(free, qty);
  consumeShipCargo(state, goodId, drop);
  const def = getGoodDef(goodId);
  addFeed(state, `Jettisoned ${drop}x ${def.name} from Cargo Hold.`, now);
  return { toast: `Jettisoned ${drop}x ${def.name}.`, sound: 'click' };
}

function grantCrewXp(crew: CrewMember, amount: number): boolean {
  const moraleMult = crew.morale >= 80 ? 1.2 : 1;
  crew.xp += Math.round(amount * moraleMult);
  let leveled = false;
  while (crew.xp >= crew.xpNext) {
    crew.xp -= crew.xpNext;
    crew.level += 1;
    crew.xpNext = Math.round(crew.xpNext * 1.45);
    crew.hp = Math.min(100, crew.hp + 15);
    leveled = true;
  }
  return leveled;
}

function completeSectorMission(state: GameState, mission: ActiveMission, now: number): EngineActionOutcome {
  const node = state.sector.nodes.find((n) => n.id === mission.nodeId);
  if (!node) return {};

  const crew = mission.crewId ? state.crew.find((c) => c.id === mission.crewId) : undefined;
  const skills = getShipSkillPools(state);
  const traits = aggregateShipTraitEffects(state.crew);
  const isFirstChart = !node.charted;

  let roleDataMult = (1 + skills.medical * 0.03) * traits.dataMult;
  if (crew) {
    const lvMult = 1 + (crew.level - 1) * 0.14;
    if (crew.role === 'Medic') roleDataMult += 0.32 * lvMult;
  } else {
    roleDataMult += (state.ship.scannerLevel - 1) * 0.22;
  }

  const dataGain = isFirstChart
    ? Math.max(4, Math.round((5 + node.riskTier * 4 + state.sector.depth * 2) * roleDataMult * 1.35))
    : 0;

  let dmGain = 0;
  if (isFirstChart && node.dmDeposit > 0) {
    dmGain = node.dmDeposit;
    node.dmDeposit = 0;
    state.darkMatter += dmGain;
    state.lifetimeDarkMatter += dmGain;
  }

  if (dataGain > 0) state.data += dataGain;
  node.revealed = true;
  node.charted = true;
  node.scansCount += 1;

  if (isFirstChart) {
    shiftReputation(state, 'guild', 2);
    ensureResearchReport(state, {
      kind: 'system_chart',
      node,
      title: `System Chart: ${node.name}`,
      subjectName: node.name,
    });
  }

  const newlyRevealed = revealAdjacentNodes(state, node.id);
  if (crew?.role === 'Pilot') {
    const hidden = state.sector.nodes.find((n) => !n.revealed);
    if (hidden) {
      hidden.revealed = true;
      newlyRevealed.push(hidden);
    }
  }

  let levelUpText = '';
  if (crew) {
    const xpAmount = Math.round(14 + node.riskTier * 8 + state.sector.depth * 3);
    if (grantCrewXp(crew, xpAmount)) {
      levelUpText = ` · ${crew.name} reached Lv.${crew.level}!`;
    }
  }

  const dmText = dmGain > 0 ? `, +${dmGain} Dark Matter` : '';
  const anomalyText = node.anomaly && !node.anomaly.resolved ? ' · Anomaly detected!' : '';
  const revealText = newlyRevealed.length > 0 ? ` · Revealed ${newlyRevealed.map((n) => n.name).join(', ')}` : '';

  const dataLabel = dataGain > 0 ? `+${dataGain} Data` : 'already charted · +0 Data';
  const summary = `${mission.kind === 'crew' && crew ? crew.name : 'Recon Probe'} ${isFirstChart ? 'charted' : 're-visited'} ${node.name} (${dataLabel}${dmText})${levelUpText}${anomalyText}`;
  addFeed(state, summary, now);
  if (isFirstChart) {
    addDiscovery(state, `Charted ${node.name}`, `${node.biome} · Multiplier x${node.rewardMult}${revealText}`, now);
  }

  return {
    toast: summary,
    burstColor: node.color,
    sound: 'success',
    floatText: `${dataGain > 0 ? `+${dataGain} Data` : 'No New Data'}${dmGain > 0 ? ` · +${dmGain} DM` : ''}`,
  };
}

function completeSystemMission(state: GameState, mission: ActiveMission, now: number): EngineActionOutcome {
  const node = state.sector.nodes.find((n) => n.id === mission.nodeId);
  const poi = node?.system?.pois.find((p) => p.id === mission.poiId);
  if (!node || !poi) return {};

  const crew = mission.crewId ? state.crew.find((c) => c.id === mission.crewId) : undefined;
  const stationMult = getSystemStationBonus(node);
  const skills = getShipSkillPools(state);
  const traits = aggregateShipTraitEffects(state.crew);

  let roleDataMult = (1 + skills.medical * 0.03) * traits.dataMult;
  if (crew) {
    const lvMult = 1 + (crew.level - 1) * 0.14;
    if (crew.role === 'Medic') roleDataMult += 0.32 * lvMult;
  } else {
    roleDataMult += (state.ship.scannerLevel - 1) * 0.2;
  }

  const isFirstSurvey = mission.kind === 'probe' ? !poi.probeSurveyed : poi.lastHarvestedAt === 0;
  const dataGain = isFirstSurvey ? Math.max(2, Math.round(poi.dataBonus * stationMult * roleDataMult)) : 0;
  let dmGain = 0;
  if (poi.dmBonus > 0 && (!poi.persistent || poi.lastHarvestedAt === 0)) {
    dmGain = poi.dmBonus;
    state.darkMatter += dmGain;
    state.lifetimeDarkMatter += dmGain;
  }

  if (dataGain > 0) state.data += dataGain;
  poi.lastHarvestedAt = now;
  revealPoiDepositsOnSurvey(poi, mission.kind === 'probe' ? 'probe' : 'surface');
  if (mission.kind === 'probe') {
    poi.probeSurveyed = true;
    poi.probeSurveyCount = (poi.probeSurveyCount ?? 0) + 1;
    ensureResearchReport(state, {
      kind: 'probe_recon',
      node,
      poi,
      title: `Probe Recon: ${poi.name}`,
      subjectName: poi.name,
    });
  } else {
    ensureResearchReport(state, {
      kind: 'surface_survey',
      node,
      poi,
      title: `Survey Report: ${poi.name}`,
      subjectName: poi.name,
    });
  }

  let cargoMsg = '';
  if (poi.kind === 'asteroids' || poi.kind === 'deposit') {
    const preferredOre: GoodId = state.ship.miningLevel >= 3 ? 'rarium' : state.ship.miningLevel >= 2 ? 'sparklight' : 'stardust_ore';
    const dep =
      findPoiDepositForResource(poi, preferredOre) ||
      poi.deposits?.find((d) => !d.depleted && d.remainingQuantity > 0);
    if (dep && !dep.depleted && dep.remainingQuantity > 0) {
      const def = getGoodDef(dep.resourceId);
      const maxFit = Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / def.weight);
      const want = Math.min(poi.kind === 'asteroids' ? 2 : 1, maxFit);
      if (want > 0) {
        const res = consumeDepositUnits(dep, want);
        const added = addCargoToHold(state, dep.resourceId, res.drawn);
        if (added > 0) cargoMsg = `, +${added}x ${def.name}`;
      }
    }
  }

  if (!poi.persistent && poi.kind !== 'encounter') {
    const hasRemaining = Boolean(poi.deposits?.some((d) => !d.depleted && d.remainingQuantity > 0));
    if (!hasRemaining || poi.kind === 'deposit') {
      poi.consumed = true;
    }
  }

  if (crew) {
    grantCrewXp(crew, 10 + state.sector.depth * 2);
  }

  const dataLabel = dataGain > 0 ? `+${dataGain} Data` : 'already surveyed · +0 Data';
  const summary = `${mission.kind === 'crew' && crew ? crew.name : 'Probe'} surveyed ${poi.name} (${dataLabel}${cargoMsg}${dmGain > 0 ? `, +${dmGain} DM` : ''})`;
  addFeed(state, summary, now);

  if (!poi.persistent && poi.kind === 'encounter') {
    state.activeCardRun = createCardSession(state, 'encounter', node.id, poi.id, `Contact: ${poi.name}`, now);
    return {
      toast: `Probe reached ${poi.name}! Rolling Encounter Cards ready.`,
      burstColor: poi.color,
      sound: 'scan',
      popup: { type: 'cards' },
    };
  }

  return {
    toast: summary,
    burstColor: poi.color,
    sound: 'success',
    floatText: `${dataGain > 0 ? `+${dataGain} Data` : 'No New Data'}${cargoMsg}`,
  };
}

function resolveFleetCycle(state: GameState, vessel: FleetVessel, now: number): EngineActionOutcome | null {
  const rng = mulberry32(hashSeed(`fleet-${vessel.id}-${vessel.toNodeId}-${now}`));
  const cmd = vessel.commanderId ? state.crew.find((c) => c.id === vessel.commanderId) : undefined;
  const cmdScope = cmd ? [cmd] : [];
  const traits = aggregateCrewTraitEffects(cmdScope);

  if (!vessel.cargo) vessel.cargo = {};
  if (!vessel.cargoReserved) vessel.cargoReserved = {};

  const revealedNodes = state.sector.nodes.filter((n) => n.revealed);
  const targetCandidates = revealedNodes.filter((n) => n.id !== vessel.toNodeId);
  const nextNode = targetCandidates.length > 0
    ? targetCandidates[Math.floor(rng() * targetCandidates.length)]
    : state.sector.nodes[0];

  vessel.fromNodeId = vessel.toNodeId;
  vessel.toNodeId = nextNode.id;
  vessel.cycleStart = now;
  vessel.cycleEnd = now + INITIAL_PRICES.fleet.orderCycleSec * 1000;

  if (vessel.order === 'trade') {
    // Physical cargo only: sell unreserved goods aboard vessel.cargo to an accessible, liquid sector market.
    const cargoEntries = Object.entries(vessel.cargo)
      .filter(([id, qty]) => isValidPhysicalGoodId(id) && Math.floor((qty || 0) - (vessel.cargoReserved?.[id as GoodId] || 0)) >= 1)
      .map(([id, qty]) => ({
        goodId: id as GoodId,
        available: Math.floor((qty || 0) - (vessel.cargoReserved?.[id as GoodId] || 0)),
      }));

    if (cargoEntries.length === 0) {
      vessel.lastReport = `Trade run to ${nextNode.name}: hold empty — load cargo via Logistics (0 CR).`;
      addFeed(state, `${vessel.name} [Trade]: ${vessel.lastReport}`, now);
      return { toast: `${vessel.name}: no cargo aboard to sell (0 CR)`, sound: 'click' };
    }

    const orderedNodes = [
      nextNode,
      ...revealedNodes.filter((n) => n.id !== nextNode.id),
    ];
    const fleetTradePool = cmd ? cmd.level * 2 : 0;

    let sawBrokeBuyer = false;
    let sawFullBuyer = false;
    let sawEmbargo = false;

    for (const nodeCandidate of orderedNodes) {
      const pois = nodeCandidate.system?.pois || [];
      for (const poi of pois) {
        const market = poi.station?.market || poi.hub?.market;
        if (!market) continue;
        if (poi.hub && !poi.commercialFacilityDiscovered) continue;
        const faction = getPoiFaction(poi);
        if ((state.reputation[faction] || 0) <= -40) {
          sawEmbargo = true;
          continue;
        }
        const reserve = Math.floor(market.creditReserve ?? 0);
        if (reserve <= 0) {
          sawBrokeBuyer = true;
          continue;
        }
        const cap = market.maxStockUnits ?? (18 + state.sector.depth * 2);

        // Prefer goods the market consumes for realistic demand routing
        const rankedGoods = [...cargoEntries].sort((a, b) => {
          const aNeed = market.consumes.includes(a.goodId) ? 1 : 0;
          const bNeed = market.consumes.includes(b.goodId) ? 1 : 0;
          return bNeed - aNeed;
        });

        for (const entry of rankedGoods) {
          const curStock = market.stock[entry.goodId] ?? 0;
          const freeRoom = Math.floor(cap - curStock);
          if (freeRoom < 1) {
            sawFullBuyer = true;
            continue;
          }
          let tryQty = Math.min(entry.available, freeRoom);
          while (tryQty >= 1) {
            const order = quoteTrade(entry.goodId, poi, 'sell', state, fleetTradePool, tryQty, cmdScope);
            if (order.total > 0 && order.total <= reserve) {
              const remainingHold = Math.max(0, Math.floor((vessel.cargo[entry.goodId] || 0) - tryQty));
              if (remainingHold > 0) vessel.cargo[entry.goodId] = remainingHold;
              else delete vessel.cargo[entry.goodId];
              market.stock[entry.goodId] = Number((curStock + tryQty).toFixed(2));
              market.creditReserve = Math.max(0, Math.round(reserve - order.total));
              state.credits += order.total;
              state.lifetimeCredits += order.total;
              vessel.totalCredits += order.total;
              shiftReputation(state, faction, 1);
              const def = getGoodDef(entry.goodId);
              vessel.lastReport = `Sold ${tryQty}x ${def.name} from hold to ${poi.name} market: +${order.total} CR paid from station reserve.`;
              if (cmd) grantCrewXp(cmd, 8);
              addFeed(state, `${vessel.name} [Trade]: ${vessel.lastReport}`, now);
              return { toast: `${vessel.name}: sold ${tryQty}x ${def.name} (+${formatNum(order.total)} CR)`, sound: 'click' };
            }
            if (order.total > reserve) sawBrokeBuyer = true;
            tryQty -= 1;
          }
        }
      }
    }

    const reason = sawBrokeBuyer
      ? 'buyers lack credit reserve liquidity'
      : sawFullBuyer
        ? 'destination markets are at stock capacity'
        : sawEmbargo
          ? 'faction embargo blocks market access'
          : 'no eligible buyer market found';
    vessel.lastReport = `Trade run to ${nextNode.name}: no sale executed (${reason}, 0 CR).`;
    addFeed(state, `${vessel.name} [Trade]: ${vessel.lastReport}`, now);
    return { toast: `${vessel.name}: no sale (${reason})`, sound: 'click' };
  }

  if (vessel.order === 'bounty') {
    // Only settle explicitly active funded bounty contracts backed by a real station reserve.
    const contractIdx = state.contracts.findIndex(
      (c) => c.kind === 'bounty_hunt' && c.status === 'active' && c.creditReward > 0,
    );
    if (contractIdx < 0) {
      vessel.lastReport = `Patrol near ${nextNode.name}: no funded bounty contract active (0 CR).`;
      addFeed(state, `${vessel.name} [Bounty]: ${vessel.lastReport}`, now);
      return { toast: `${vessel.name}: no funded bounty contract active (0 CR)`, sound: 'click' };
    }

    const contract = state.contracts[contractIdx];
    const buyerMarket = state.sector.nodes
      .flatMap((n) => n.system?.pois || [])
      .map((p) => ({ poi: p, market: p.station?.market }))
      .find((entry) => Boolean(entry.market && Math.floor(entry.market.creditReserve ?? 0) > 0));

    if (!buyerMarket?.market) {
      vessel.lastReport = `Bounty ${contract.title}: issuing station lacks reserve liquidity (0 CR).`;
      addFeed(state, `${vessel.name} [Bounty]: ${vessel.lastReport}`, now);
      return { toast: `${vessel.name}: issuing station lacks liquidity (0 CR)`, sound: 'warn' };
    }

    const reserve = Math.floor(buyerMarket.market.creditReserve ?? 0);
    const cr = Math.min(contract.creditReward, reserve);
    buyerMarket.market.creditReserve = Math.max(0, reserve - cr);
    state.contracts.splice(contractIdx, 1);

    state.credits += cr;
    state.lifetimeCredits += cr;
    vessel.totalCredits += cr;
    shiftReputation(state, 'syndicate', 2);
    shiftReputation(state, 'league', 1);
    const wear = Math.max(2, Math.round((6 - (cmd?.role === 'Engineer' ? 2 : 0)) * (1 - traits.hazardReducePct / 200)));
    vessel.hullHp = Math.max(15, vessel.hullHp - wear);
    if (vessel.hullHp <= 20) {
      vessel.active = false;
      vessel.lastReport = `Completed ${contract.title} (+${cr} CR from ${buyerMarket.poi.name}) — docked at low hull (${vessel.hullHp} HP)!`;
    } else {
      vessel.lastReport = `Completed ${contract.title} near ${nextNode.name}: +${cr} CR paid by ${buyerMarket.poi.name}.`;
    }
    if (cmd) grantCrewXp(cmd, 12);
    addFeed(state, `${vessel.name} [Bounty]: ${vessel.lastReport}`, now);
    return { toast: `${vessel.name} settled bounty (+${formatNum(cr)} CR)`, sound: 'success' };
  }

  // 'explore' order: non-repeatable discovery recon only. NEVER prints passive Research Data or Credits.
  const hidden = state.sector.nodes.find((n) => !n.revealed);
  if (hidden) {
    hidden.revealed = true;
    shiftReputation(state, 'guild', 1);
    if (cmd) grantCrewXp(cmd, 10);
    vessel.lastReport = `Recon @ ${nextNode.name}: detected uncharted system ${hidden.name} (0 Data, 0 CR).`;
    addDiscovery(state, `Detected ${hidden.name}`, `${vessel.name} scouted an uncharted system signature (no passive Data/CR).`, now);
    addFeed(state, `${vessel.name} [Recon]: ${vessel.lastReport}`, now);
    return { toast: `${vessel.name} detected ${hidden.name}!`, sound: 'scan' };
  }

  vessel.lastReport = `Recon @ ${nextNode.name}: all sector systems already detected (0 Data, 0 CR).`;
  addFeed(state, `${vessel.name} [Recon]: ${vessel.lastReport}`, now);
  return { toast: `${vessel.name}: no new systems to detect (0 Data)`, sound: 'click' };
}

function discoverNeighborMarkersInRange(state: GameState, originNode: SectorNode, rangeMult = 1.35): number {
  if (!state.sector.neighborMarkers || state.sector.neighborMarkers.length === 0) return 0;
  const maxReachLy = getScannerRangeLy(state) * rangeMult;
  let found = 0;
  for (const m of state.sector.neighborMarkers) {
    if (m.discovered) continue;
    const dLy = calculateDistanceLy(originNode.x, originNode.y, m.x, m.y);
    if (dLy <= maxReachLy || originNode.id !== 0) {
      m.discovered = true;
      found++;
    }
  }
  return found;
}

function stepPassiveScanning(state: GameState, simDeltaSec: number, realNow: number): number {
  if (simDeltaSec <= 0) return 0;
  if (!isModulePowered(state, 'scanner')) return 0;

  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  if (!curNode) return 0;

  const rangeLy = getScannerRangeLy(state);
  const power = getScannerPower(state);
  const inRangeHidden = state.sector.nodes
    .filter((n) => !n.revealed && calculateDistanceLy(curNode.x, curNode.y, n.x, n.y) <= rangeLy)
    .sort((a, b) => calculateDistanceLy(curNode.x, curNode.y, a.x, a.y) - calculateDistanceLy(curNode.x, curNode.y, b.x, b.y));

  if (inRangeHidden.length === 0) {
    return 0;
  }

  // Calibrate so 100 power takes ~22 real seconds at 1x speed (~2,444 Starward sec)
  const simCycleSec = INITIAL_PRICES.prototype.passiveScanCycleSec1x * INITIAL_PRICES.prototype.starwardSecPerRealSecAt1x;
  const gain = (simDeltaSec / simCycleSec) * (power / 100);
  state.passiveScanProgress = Math.min(1.5, (state.passiveScanProgress || 0) + gain);

  let found = 0;
  while (state.passiveScanProgress >= 1 && inRangeHidden.length > 0) {
    state.passiveScanProgress -= 1;
    const revealed = inRangeHidden.shift()!;
    revealed.revealed = true;
    found++;
    emitEvent(state, {
      severity: 'routine',
      category: 'exploration',
      title: `Passive Scanner Located ${revealed.name}`,
      detail: `Range ${rangeLy} LY · ${calculateDistanceLy(curNode.x, curNode.y, revealed.x, revealed.y)} LY from ${curNode.name}.`,
      realTimeMs: realNow,
    });
    addFeed(state, `Passive scan detected ${revealed.name} (${revealed.biome}).`, realNow);
  }
  return found;
}

function rejectUnlessLocalPoiApproach(
  state: GameState,
  nodeId: number,
  poiId: string,
  actionLabel: string,
): EngineActionOutcome | null {
  if (state.shipTravel) {
    return { toast: `Flagship is in warp transit — wait until arrival to ${actionLabel}.`, sound: 'warn' };
  }
  if (state.currentNodeId !== nodeId) {
    const dest = state.sector.nodes.find((n) => n.id === nodeId);
    return { toast: `Warp your Flagship to ${dest?.name || 'this system'} first to ${actionLabel}.`, sound: 'warn' };
  }
  if (isDockedAt(state, nodeId)) {
    return { toast: `Undock from station before maneuvering to ${actionLabel}.`, sound: 'warn' };
  }
  if (state.localFlight) {
    return { toast: `Wait for current local approach to complete before trying to ${actionLabel}.`, sound: 'warn' };
  }
  if (!isWithinApproachRange(state, nodeId, poiId)) {
    const node = state.sector.nodes.find((n) => n.id === nodeId);
    const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
    return {
      toast: poi
        ? `Fly within approach range of ${poi.name} first to ${actionLabel}.`
        : 'Target object is out of approach range.',
      sound: 'warn',
    };
  }
  return null;
}

function rejectUnlessDockedAtStation(
  state: GameState,
  nodeId: number,
  poiId: string,
  serviceLabel: string,
): EngineActionOutcome | null {
  if (state.shipTravel) {
    return { toast: `Flagship is in warp transit — wait until arrival and dock to ${serviceLabel}.`, sound: 'warn' };
  }
  if (state.currentNodeId !== nodeId) {
    const dest = state.sector.nodes.find((n) => n.id === nodeId);
    return { toast: `Warp to ${dest?.name || 'this system'} and dock to ${serviceLabel}.`, sound: 'warn' };
  }
  if (state.localFlight) {
    return { toast: `Wait for local flight to arrive and dock first to ${serviceLabel}.`, sound: 'warn' };
  }
  if (!isDockedAt(state, nodeId, poiId)) {
    const node = state.sector.nodes.find((n) => n.id === nodeId);
    const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
    return {
      toast: poi
        ? `Dock at ${poi.name} first to ${serviceLabel}.`
        : `Dock at station first to ${serviceLabel}.`,
      sound: 'warn',
    };
  }
  return null;
}

function completeLocalArrival(state: GameState, now: number): EngineActionOutcome | null {
  const flight = state.localFlight;
  if (!flight) return null;
  state.localFlight = null;
  state.localPosition = {
    nodeId: flight.nodeId,
    x: flight.toX,
    y: flight.toY,
    headingDeg: flight.headingDeg,
  };
  if (!flight.targetPoiId) {
    state.currentPoiId = null;
    const label = flight.destinationLabel || `(${Math.round(flight.toX)}, ${Math.round(flight.toY)})`;
    const msg = `Arrived at local coordinates ${label}.`;
    addFeed(state, msg, now);
    return {
      toast: msg,
      sound: 'success',
      burstColor: '#64f4df',
      floatText: `ARRIVED · ${label}`,
    };
  }
  const node = state.sector.nodes.find((n) => n.id === flight.nodeId);
  const targetPoi = node?.system?.pois.find((p) => p.id === flight.targetPoiId && !p.consumed);
  if (!targetPoi) {
    state.currentPoiId = null;
    return null;
  }
  state.currentPoiId = targetPoi.id;
  const msg = `Entered approach range of ${targetPoi.name}.`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'success',
    burstColor: targetPoi.color,
    floatText: `APPROACH · ${targetPoi.name.toUpperCase()}`,
  };
}

function completeFlagshipArrival(state: GameState, now: number): EngineActionOutcome | null {
  const travel = state.shipTravel;
  if (!travel) return null;
  const target = state.sector.nodes.find((n) => n.id === travel.toNodeId);
  const distLy = calculateDistanceLy(travel.fromX, travel.fromY, travel.toX, travel.toY);
  state.shipTravel = null;
  if (!target) return null;

  const wasEntered = Boolean(target.entered && target.system.stars.length > 0);
  ensureNodeSystem(target, state.sector.depth, state.sector.seed);
  state.currentNodeId = target.id;
  state.currentPoiId = null;
  state.dockedStation = null;
  state.localFlight = null;
  state.localPosition = {
    nodeId: target.id,
    x: SYSTEM_ENTRY_X,
    y: SYSTEM_ENTRY_Y,
    headingDeg: -22,
  };

  discoverNeighborMarkersInRange(state, target, 1.35);

  const msg = wasEntered
    ? `Arrived at ${target.name} (${distLy} LY · ${target.system.classification}).`
    : `First arrival at ${target.name} (${distLy} LY): ${target.system.classification} mapped!`;
  addFeed(state, msg, now);
  emitEvent(state, {
    severity: 'routine',
    category: 'exploration',
    title: `Arrived at ${target.name}`,
    detail: `Completed ${distLy} LY flight (${target.system.classification}).`,
    realTimeMs: now,
  });
  return {
    toast: msg,
    sound: 'success',
    burstColor: target.color,
    floatText: `ARRIVED · ${target.name.toUpperCase()}`,
  };
}

export function advanceSimulation(state: GameState, now = Date.now()): EngineActionOutcome[] {
  const outcomes: EngineActionOutcome[] = [];
  const elapsedSec = Math.max(0, Math.min(8 * 3600, (now - state.lastTick) / 1000));
  state.lastTick = now;

  const prevCritCount = getUnacknowledgedCriticalEvents(state).length;

  if (elapsedSec > 0) {
    const skills = getShipSkillPools(state);
    if (state.ship.hullHp < state.ship.hullMax) {
      const engHeal = (0.12 + Math.max(0, skills.engineering - 2) * 0.08) * elapsedSec;
      state.ship.hullHp = Math.min(state.ship.hullMax, state.ship.hullHp + engHeal);
    }

    const capRate =
      INITIAL_PRICES.warpChargePerSecBase + (state.ship.capacitorLevel - 1) * INITIAL_PRICES.warpChargePerCapLevel;
    state.warpCharge = Math.min(100, state.warpCharge + capRate * elapsedSec);

    // Advance Starward Calendar, Markets, Power Network, Timed Facility Activities & Continuous Ship Flight when not paused
    if (state.calendar && state.calendar.speed > 0 && !state.calendar.pausedByCriticalEvent) {
      if (state.shipTravel) {
        const flightRate = Math.min(4, state.calendar.speed);
        state.shipTravel.elapsedMs = Math.min(
          state.shipTravel.durationMs,
          state.shipTravel.elapsedMs + elapsedSec * 1000 * flightRate,
        );
        if (state.shipTravel.elapsedMs >= state.shipTravel.durationMs) {
          const arrivalOutcome = completeFlagshipArrival(state, now);
          if (arrivalOutcome) outcomes.push(arrivalOutcome);
        }
      }

      if (state.localFlight && !state.shipTravel) {
        const localRate = Math.min(3, Math.max(1, state.calendar.speed));
        state.localFlight.elapsedMs = Math.min(
          state.localFlight.durationMs,
          state.localFlight.elapsedMs + elapsedSec * 1000 * localRate,
        );
        const t = Math.max(0, Math.min(1, state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs)));
        state.localPosition = {
          nodeId: state.localFlight.nodeId,
          x: state.localFlight.fromX + (state.localFlight.toX - state.localFlight.fromX) * t,
          y: state.localFlight.fromY + (state.localFlight.toY - state.localFlight.fromY) * t,
          headingDeg: state.localFlight.headingDeg,
        };
        if (state.localFlight.elapsedMs >= state.localFlight.durationMs) {
          const localArrival = completeLocalArrival(state, now);
          if (localArrival) outcomes.push(localArrival);
        }
      }

      const simDeltaMs = realMsToStarwardMs(elapsedSec * 1000, state.calendar.speed);
      if (simDeltaMs > 0) {
        const prevSim = state.calendar.simTimeMs;
        state.calendar.simTimeMs += simDeltaMs;
        // Tick dynamic supply-chain markets and grounded industrial production jobs using authoritative Starward Calendar delta
        tickSectorMarkets(state, starwardMsToRealSecAt1x(simDeltaMs), now);
        const indRes = advanceSectorIndustry(state, simDeltaMs, state.calendar.simTimeMs);
        state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
        if (indRes.completedJobs > 0) {
          const doneMsg = `Facility production finished (${indRes.completedJobs} cycle${indRes.completedJobs > 1 ? 's' : ''}).`;
          addFeed(state, doneMsg, now);
          outcomes.push({ toast: doneMsg, sound: 'success', burstColor: '#64f4df' });
        }
        tickPowerNetwork(state, simDeltaMs / 1000, now);
        const actRes = advanceActivities(state, prevSim, state.calendar.simTimeMs, {
          isOfflineCatchup: false,
          realNow: now,
        });
        for (const done of actRes.completed) {
          outcomes.push({
            toast: `Completed: ${done.title}`,
            sound: 'success',
            burstColor: '#64f4df',
          });
        }
        for (const canc of actRes.cancelled) {
          outcomes.push({
            toast: `Cancelled ${canc.title}: ${canc.offlineTriggerNote || 'facility unavailable'}.`,
            sound: 'warn',
          });
        }
        stepPassiveScanning(state, simDeltaMs / 1000, now);
      }
    }
  }

  const nextCritCount = getUnacknowledgedCriticalEvents(state).length;
  if (nextCritCount > prevCritCount) {
    outcomes.push({
      toast: 'CRITICAL ALERT: Simulation auto-paused for emergency review.',
      sound: 'warn',
      popup: { type: 'criticalAlerts' },
    });
  }

  // Periodic Credit Payroll for hired Officers & Crew (Captain wage = 0)
  const payrollMs = INITIAL_PRICES.payrollIntervalSec * 1000;
  if (now - state.lastPayrollAt >= payrollMs) {
    const cycles = Math.min(4, Math.floor((now - state.lastPayrollAt) / payrollMs));
    state.lastPayrollAt = now - ((now - state.lastPayrollAt) % payrollMs);
    const wagePerCycle = totalPayrollCost(state);
    if (wagePerCycle > 0) {
      const totalDue = wagePerCycle * cycles;
      if (state.credits >= totalDue) {
        state.credits -= totalDue;
        for (const c of state.crew) {
          c.morale = Math.min(95, c.morale + 2);
        }
        addFeed(state, `Payroll settled: -${formatNum(totalDue)} CR for ${state.crew.length - 1} hired personnel.`, now);
      } else {
        state.credits = 0;
        for (const c of state.crew) {
          if (c.rank !== 'Captain') c.morale = Math.max(20, c.morale - 10);
        }
        const warn = `Payroll shortfall (${formatNum(totalDue)} CR due)! Crew Morale dropped — earn Credits trading or mining.`;
        addFeed(state, warn, now);
        outcomes.push({ toast: warn, sound: 'warn' });
      }
    }
  }

  // Advance Deployed Fleet Vessels
  for (const vessel of state.fleet) {
    if (vessel.active && now >= vessel.cycleEnd) {
      const out = resolveFleetCycle(state, vessel, now);
      if (out) outcomes.push(out);
    }
  }

  const remainingMissions: ActiveMission[] = [];
  for (const m of state.missions) {
    if (now >= m.endTime) {
      outcomes.push(m.scope === 'system' ? completeSystemMission(state, m, now) : completeSectorMission(state, m, now));
    } else {
      remainingMissions.push(m);
    }
  }
  state.missions = remainingMissions;

  // Resolve completed Faction Contracts (grounded against station reserve treasury)
  const remainingContracts = [];
  let finishedContract = false;
  for (const c of state.contracts) {
    if (c.status === 'active' && c.endTime && now >= c.endTime) {
      finishedContract = true;
      let paidCr = 0;
      if (c.kind === 'deliver_good' && c.creditReward > 0) {
        const buyerStation =
          (state.dockedStation
            ? state.sector.nodes
                .find((n) => n.id === state.dockedStation!.nodeId)
                ?.system?.pois.find((p) => p.id === state.dockedStation!.poiId)?.station
            : undefined) ||
          state.sector.nodes
            .flatMap((n) => n.system?.pois || [])
            .map((p) => p.station)
            .find((st) => Boolean(st && (st.market.creditReserve ?? 0) > 0));
        if (buyerStation?.market) {
          const reserve = Math.floor(buyerStation.market.creditReserve ?? 0);
          paidCr = Math.min(c.creditReward, reserve);
          buyerStation.market.creditReserve = reserve - paidCr;
        }
        if (paidCr > 0) {
          state.credits += paidCr;
          state.lifetimeCredits += paidCr;
        }
      }
      if (c.factionId && c.repReward) {
        shiftReputation(state, c.factionId, c.repReward);
      }
      const rewardParts = [
        paidCr > 0 ? `+${formatNum(paidCr)} CR` : '',
        c.repReward ? `+${c.repReward} ${FACTIONS_CATALOG[c.factionId]?.shortName || ''} Rep` : '',
      ].filter(Boolean);
      const msg = `Contract Completed (${c.title}): ${rewardParts.join(', ')}`;
      addFeed(state, msg, now);
      outcomes.push({
        toast: msg,
        sound: 'success',
        burstColor: '#64f4df',
        floatText: rewardParts.slice(0, 2).join(' · '),
      });
    } else {
      remainingContracts.push(c);
    }
  }
  state.contracts = remainingContracts;
  if (finishedContract && state.contracts.filter((c) => c.status === 'available').length === 0) {
    state.contracts.push(...generateFactionContracts(state.sector.depth, hashSeed(`${state.sector.seed}-${now}`)));
  }

  return outcomes;
}

export function applyOfflineProgress(
  state: GameState,
  lastActiveRealMs: number,
  now = Date.now(),
): OfflineReturnSummary | null {
  const rawElapsedMs = Math.max(0, now - lastActiveRealMs);
  const { cappedRealMs } = clampOfflineRealMs(rawElapsedMs);
  const elapsedRealSec = Math.floor(rawElapsedMs / 1000);
  const cappedRealSec = Math.floor(cappedRealMs / 1000);
  state.lastTick = now;

  if (cappedRealSec < 15 || !state.calendar || state.calendar.speed === 0 || state.calendar.pausedByCriticalEvent) {
    return null;
  }

  // Offline always progresses at 1x speed (never 2x/4x/8x)
  const totalSimMs = realSecToStarwardMsAt1x(cappedRealSec);
  const dataBefore = state.data;
  state.warpCharge = 100;

  if (state.shipTravel) {
    state.shipTravel.elapsedMs = Math.min(state.shipTravel.durationMs, state.shipTravel.elapsedMs + cappedRealSec * 1000);
    if (state.shipTravel.elapsedMs >= state.shipTravel.durationMs) {
      completeFlagshipArrival(state, now);
    }
  }

  if (state.localFlight && !state.shipTravel) {
    state.localFlight.elapsedMs = Math.min(state.localFlight.durationMs, state.localFlight.elapsedMs + cappedRealSec * 1000);
    if (state.localFlight.elapsedMs >= state.localFlight.durationMs) {
      completeLocalArrival(state, now);
    }
  }

  // Step through up to 24 chunks for deterministic reserve/activity progression
  const steps = Math.max(1, Math.min(24, Math.ceil(cappedRealSec / 3600)));
  const chunkSimMs = totalSimMs / steps;
  const completedActivities: Array<{ title: string; detail: string }> = [];
  const cancelledScheduled: Array<{ title: string; reason: string }> = [];
  let passiveSystemsFound = 0;

  for (let i = 0; i < steps; i++) {
    if (state.calendar.pausedByCriticalEvent) break;
    const prevSim = state.calendar.simTimeMs;
    state.calendar.simTimeMs += chunkSimMs;
    tickSectorMarkets(state, starwardMsToRealSecAt1x(chunkSimMs), now);
    advanceSectorIndustry(state, chunkSimMs, state.calendar.simTimeMs);
    state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
    tickPowerNetwork(state, chunkSimMs / 1000, now);
    const actRes = advanceActivities(state, prevSim, state.calendar.simTimeMs, {
      isOfflineCatchup: true,
      realNow: now,
    });
    for (const c of actRes.completed) {
      if (state.calendar.notificationPrefs?.[c.kind] !== false) {
        completedActivities.push({ title: c.title, detail: c.detail });
      }
    }
    for (const canc of actRes.cancelled) {
      cancelledScheduled.push({
        title: canc.title,
        reason: canc.offlineTriggerNote || 'Requirements unmet at scheduled start',
      });
    }
    passiveSystemsFound += stepPassiveScanning(state, chunkSimMs / 1000, now);
  }

  const runningActivities = state.activities
    .filter((a) => a.status === 'active')
    .map((a) => ({
      title: a.title,
      progressPct: Math.min(99, Math.round((a.progressSimMs / Math.max(1, a.durationSimMs)) * 100)),
    }));

  const summary: OfflineReturnSummary = {
    elapsedRealSec,
    cappedRealSec,
    elapsedSimMs: totalSimMs,
    completedActivities,
    runningActivities,
    cancelledScheduled,
    creditsEarned: 0,
    dataEarned: Number((state.data - dataBefore).toFixed(1)),
    passiveSystemsFound,
  };
  state.pendingOfflineSummary = summary;
  return summary;
}

export function runRadarScan(
  state: GameState,
  now = Date.now(),
  activeSystemNodeId: number | null = null,
): EngineActionOutcome {
  if (!isModulePowered(state, 'scanner')) {
    return {
      toast: 'Sensor & Scanner Array is unpowered (shed by Power Network or Reactor offline).',
      sound: 'warn',
    };
  }
  const cdMs = radarCooldownSec(state) * 1000;
  const rem = state.lastScanTime + cdMs - now;
  if (rem > 0) {
    return { toast: `Scanner recharging (${Math.ceil(rem / 1000)}s).`, sound: 'warn' };
  }

  state.lastScanTime = now;
  const traits = aggregateShipTraitEffects(state.crew);
  const bonusData = Math.round((INITIAL_PRICES.radarScanBonusDataBase + state.ship.scannerLevel * 2 + state.sector.depth) * traits.dataMult);
  state.data += bonusData;

  if (activeSystemNodeId !== null) {
    const sysNode = state.sector.nodes.find((n) => n.id === activeSystemNodeId);
    if (sysNode) {
      ensureNodeSystem(sysNode, state.sector.depth, state.sector.seed);
      const activeRandoms = sysNode.system.pois.filter((p) => !p.persistent && !p.consumed);
      if (activeRandoms.length < 4) {
        sysNode.system.randomSpawnCount += 1;
        const rng = mulberry32(hashSeed(`scan-sys-${sysNode.id}-${now}-${sysNode.system.randomSpawnCount}`));
        const freshPoi = createRandomSystemPoi(rng, state.sector.depth, sysNode.name, sysNode.system.randomSpawnCount);
        sysNode.system.pois.push(freshPoi);
        const msg = `System Sweep detected ${freshPoi.name} (${freshPoi.subtitle}) in ${sysNode.name}! +${bonusData} Data`;
        addFeed(state, msg, now);
        return {
          toast: msg,
          burstColor: freshPoi.color,
          sound: 'scan',
          radarPulse: true,
          floatText: `Detected: ${freshPoi.name}`,
        };
      }
      state.activeCardRun = createCardSession(state, 'sweep', sysNode.id, undefined, `${sysNode.name} Deep Sweep`, now);
      return {
        toast: `System Sweep intercepted a local contact deck in ${sysNode.name}!`,
        burstColor: '#64f4df',
        sound: 'scan',
        radarPulse: true,
        popup: { type: 'cards' },
      };
    }
  }

  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const rangeLy = getScannerRangeLy(state);
  const power = getScannerPower(state);
  const maxRevealCount = power >= 170 ? 3 : power >= 135 ? 2 : 1;

  const hiddenInRange = state.sector.nodes
    .filter((n) => !n.revealed && calculateDistanceLy(curNode.x, curNode.y, n.x, n.y) <= rangeLy)
    .sort((a, b) => calculateDistanceLy(curNode.x, curNode.y, a.x, a.y) - calculateDistanceLy(curNode.x, curNode.y, b.x, b.y));

  const newlyRevealed: SectorNode[] = [];
  for (const cand of hiddenInRange.slice(0, maxRevealCount)) {
    cand.revealed = true;
    newlyRevealed.push(cand);
  }
  const markersDiscovered = discoverNeighborMarkersInRange(state, curNode, 1.35);

  if (newlyRevealed.length > 0 || markersDiscovered > 0) {
    const names = [
      ...newlyRevealed.map((n) => n.name),
      ...(markersDiscovered > 0 ? [`${markersDiscovered} Outer Sector Beacon${markersDiscovered > 1 ? 's' : ''}`] : []),
    ];
    const msg = `Scanner Sweep (Range ${rangeLy} LY) located ${names.join(', ')}! +${bonusData} Data`;
    addFeed(state, msg, now);
    emitEvent(state, {
      severity: 'routine',
      category: 'exploration',
      title: `Discovered ${names.join(', ')}`,
      detail: `Detected from ${curNode.name} within ${rangeLy} LY scanner envelope.`,
      realTimeMs: now,
    });
    return {
      toast: msg,
      burstColor: newlyRevealed[0]?.color || '#b78cff',
      sound: 'scan',
      radarPulse: true,
      floatText: `Signal Locked: ${names[0]}`,
    };
  }

  const remainingHidden = state.sector.nodes.filter((n) => !n.revealed).length;
  const msg =
    remainingHidden > 0
      ? `Sweep complete (+${bonusData} Data). ${remainingHidden} uncharted signal(s) lie beyond ${rangeLy} LY range — warp outward or upgrade Scanner.`
      : `Deep sweep extracted +${bonusData} Research Data.`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    burstColor: '#64f4df',
    sound: 'scan',
    radarPulse: true,
    floatText: `+${bonusData} Data`,
  };
}

export function activateWarpPulse(state: GameState, now = Date.now()): EngineActionOutcome {
  if (state.warpCharge < INITIAL_PRICES.warpPulseMinCharge) {
    return { toast: `Warp Capacitor needs at least ${INITIAL_PRICES.warpPulseMinCharge}% charge.`, sound: 'warn' };
  }

  state.warpCharge = 0;

  let boostedCount = 0;
  for (const m of state.missions) {
    const rem = Math.max(0, m.endTime - now);
    m.endTime = Math.max(now + 400, m.endTime - rem * 0.45);
    boostedCount++;
  }

  const msg =
    boostedCount > 0
      ? `Warp Pulse fired! Accelerated ${boostedCount} active expedition(s).`
      : 'Warp Pulse fired! Capacitor discharged cleanly.';
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'jump',
    warpStreak: true,
    burstColor: '#b78cff',
    floatText: 'WARP PULSE',
  };
}

// ============================================================================
// ROLLING CARD DECK ACTIONS (With Traits, Captain Override & Minimum Floor Risk)
// ============================================================================
export function startCardRun(
  state: GameState,
  mode: 'mining' | 'sweep' | 'encounter',
  nodeId: number,
  poiId: string | undefined,
  sourceLabel: string,
  now = Date.now(),
): EngineActionOutcome {
  if (poiId) {
    const blocked = rejectUnlessLocalPoiApproach(
      state,
      nodeId,
      poiId,
      mode === 'mining' ? 'mine this asteroid belt' : 'engage encounter signal',
    );
    if (blocked) return blocked;
  } else {
    if (state.shipTravel) {
      return { toast: 'Wait for sector warp arrival before running a system sweep.', sound: 'warn' };
    }
    if (state.currentNodeId !== nodeId) {
      return { toast: 'Warp your Flagship to this system first to run a sweep.', sound: 'warn' };
    }
    if (isDockedAt(state, nodeId)) {
      return { toast: 'Undock from station before launching a local sweep.', sound: 'warn' };
    }
  }
  state.activeCardRun = createCardSession(state, mode, nodeId, poiId, sourceLabel, now);
  return {
    toast: `Rolling Card Deck drawn for ${sourceLabel}.`,
    sound: 'scan',
    popup: { type: 'cards' },
  };
}

export function rerollCardSlot(state: GameState, index: number, now = Date.now()): EngineActionOutcome {
  const run = state.activeCardRun;
  if (!run || run.phase !== 'rigging') return {};
  if (run.controlsLeft <= 0) {
    return { toast: 'No Tactical Control charges left for this draw.', sound: 'warn' };
  }
  if (index < 0 || index >= run.cards.length) return {};

  const skills = getShipSkillPools(state);
  const rng = mulberry32(hashSeed(`reroll-${run.id}-${index}-${now}`));
  run.controlsLeft -= 1;
  run.cards[index] = generateSingleCard(
    rng,
    run.mode,
    state.sector.depth,
    state.ship.miningLevel,
    skills.mining,
    index + 10 + (now % 100),
    true,
  );
  return { toast: `Replaced Card #${index + 1} (${run.controlsLeft} Control left).`, sound: 'scan' };
}

export function captainDowngradeCard(state: GameState, index: number, now = Date.now()): EngineActionOutcome {
  const run = state.activeCardRun;
  if (!run || run.phase !== 'rigging') return {};
  if (run.captainUsed) {
    return { toast: 'Captain already issued Command Override on this draw.', sound: 'warn' };
  }
  const captain = state.crew.find((c) => c.rank === 'Captain' && c.assignment.kind === 'ship' && c.hp > 10);
  if (!captain) {
    return { toast: 'Captain must be stationed aboard Ship with >10 HP for Command Override.', sound: 'warn' };
  }
  const card = run.cards[index];
  if (!card || (card.family !== 'hostile' && card.family !== 'hazard')) {
    return { toast: 'Select a Red (Hostile) or Yellow (Hazard) card to downgrade.', sound: 'warn' };
  }

  const skills = getShipSkillPools(state);
  const rng = mulberry32(hashSeed(`capt-cmd-${run.id}-${index}-${now}`));
  run.captainUsed = true;
  run.cards[index] = generateSingleCard(
    rng,
    run.mode,
    state.sector.depth,
    state.ship.miningLevel,
    skills.mining + 4,
    index + 44 + (now % 100),
    true,
  );
  return { toast: `Captain ${captain.name} overrode threat on Card #${index + 1}!`, sound: 'success', burstColor: '#64f4df' };
}

export function resolveCardTactic(
  state: GameState,
  tactic: 'safe' | 'bold',
  now = Date.now(),
): EngineActionOutcome {
  const run = state.activeCardRun;
  if (!run || run.phase !== 'drawn' || run.drawnIndex === null) return {};
  const card = run.cards[run.drawnIndex];
  if (!card) return {};

  const skills = getShipSkillPools(state);
  const traits = aggregateShipTraitEffects(state.crew);

  const rawMitigation =
    (state.ship.hardpointLevel - 1) * 0.12 +
    skills.piloting * 0.03 +
    skills.gunnery * 0.025 +
    traits.hazardReducePct / 100;
  const hullMitigation = Math.max(0.05, Math.min(0.68, rawMitigation));

  const floorRisk = Math.max(INITIAL_PRICES.minFloorRiskPct, card.floorRiskPct || INITIAL_PRICES.minFloorRiskPct);
  const rng = mulberry32(hashSeed(`tactic-${run.id}-${tactic}-${now}`));

  let hullDamage = 0;
  const isGroundedBeltMining = run.mode === 'mining' && Boolean(run.poiId);
  let crGain = isGroundedBeltMining ? 0 : Math.round((card.credits || 0) * (card.family === 'vein' ? traits.miningMult : 1));
  let dataGain = Math.round((card.data || 0) * traits.dataMult);
  let dmGain = card.dm || 0;
  let cargoAddedText = 'None';

  const mineHostPoi = run.poiId
    ? state.sector.nodes.find((n) => n.id === run.nodeId)?.system?.pois.find((p) => p.id === run.poiId)
    : undefined;

  const grantCardCargo = (goodId: GoodId, qty: number): string => {
    if (!mineHostPoi || !mineHostPoi.deposits || mineHostPoi.deposits.length === 0) {
      const added = addCargoToHold(state, goodId, qty);
      return added > 0 ? `+${added}x ${getGoodDef(goodId).name}` : 'Cargo Hold Full';
    }
    // Ground physical extraction against POI finite deposits
    const rawFallback: GoodId = goodId === 'ferronium' ? 'stardust_ore' : goodId;
    const dep =
      findPoiDepositForResource(mineHostPoi, rawFallback) ||
      mineHostPoi.deposits.find((d) => !d.depleted && d.remainingQuantity > 0);
    if (!dep || dep.depleted || dep.remainingQuantity <= 0) {
      return 'Deposit Depleted';
    }
    const def = getGoodDef(dep.resourceId);
    const maxFit = Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / def.weight);
    const drawQty = Math.min(qty, maxFit);
    if (drawQty <= 0) return 'Cargo Hold Full';
    const drawn = consumeDepositUnits(dep, drawQty);
    const added = addCargoToHold(state, dep.resourceId, drawn.drawn);
    return added > 0 ? `+${added}x ${def.name}` : 'Cargo Hold Full';
  };

  if (card.family === 'hazard' || card.family === 'hostile') {
    const baseHit = card.hullRisk || 12;
    const hitChance = tactic === 'safe'
      ? Math.max(floorRisk, 48 - skills.piloting * 3 - traits.hazardReducePct)
      : Math.max(floorRisk + 18, 82 - Math.round(traits.hazardReducePct * 0.6));
    const failedEvade = rng() * 100 < hitChance;

    if (tactic === 'safe') {
      hullDamage = failedEvade ? Math.max(3, Math.round(baseHit * (1 - hullMitigation) * 0.58)) : 0;
      crGain = Math.round(crGain * 0.5);
      dataGain = Math.round(dataGain * 0.7);
      dmGain = 0;
    } else {
      hullDamage = failedEvade ? Math.max(3, Math.round(baseHit * (1 - hullMitigation))) : Math.max(1, Math.round(baseHit * 0.2));
      crGain = Math.round(crGain * 1.45);
      dataGain = Math.round(dataGain * 1.35);
      if (card.goodId && card.goodQty) {
        const bonusQty = Math.max(1, Math.round(card.goodQty * (traits.miningMult >= 1.2 ? 1.5 : 1)));
        cargoAddedText = grantCardCargo(card.goodId, bonusQty);
      }
      if (card.crewHpRisk && state.crew.length > 0 && failedEvade) {
        const medShield = Math.min(0.65, skills.medical * 0.08);
        const hpHit = Math.max(2, Math.round(card.crewHpRisk * (1 - medShield)));
        for (const c of state.crew) {
          if (c.assignment.kind === 'ship') {
            c.hp = Math.max(10, c.hp - hpHit);
          }
        }
      }
    }
  } else {
    if (card.goodId && card.goodQty) {
      const bonusQty = card.family === 'vein' && traits.miningMult >= 1.2 ? card.goodQty + 1 : card.goodQty;
      cargoAddedText = grantCardCargo(card.goodId, bonusQty);
    }
  }

  state.ship.hullHp = Math.max(10, Math.round(state.ship.hullHp - hullDamage));
  state.credits += crGain;
  state.lifetimeCredits += crGain;
  state.data += dataGain;
  if (dmGain > 0) {
    state.darkMatter += dmGain;
    state.lifetimeDarkMatter += dmGain;
  }

  for (const c of state.crew) {
    if (c.assignment.kind === 'ship') grantCrewXp(c, 10 + state.sector.depth * 2);
  }

  if (run.poiId) {
    const node = state.sector.nodes.find((n) => n.id === run.nodeId);
    const poi = node?.system?.pois.find((p) => p.id === run.poiId);
    if (poi && !poi.persistent) {
      poi.consumed = true;
    }
    if (poi && poi.persistent) {
      poi.lastHarvestedAt = now;
    }
  }

  const outcomeSummary =
    hullDamage > 0
      ? `Resolved ${card.title} (min ${floorRisk}% hazard hit!): Hull took ${hullDamage} damage.`
      : `Cleanly resolved ${card.title} (Floor risk ${floorRisk}% avoided)! Crew earned XP.`;

  run.phase = 'resolved';
  run.outcomeSummary = outcomeSummary;
  run.outcomeStats = [
    { label: 'Credits', value: `+${formatNum(crGain)} CR` },
    { label: 'Cargo', value: cargoAddedText },
    { label: 'Data / DM', value: `+${dataGain} Data${dmGain > 0 ? ` · +${dmGain} DM` : ''}` },
    { label: 'Hull Integrity', value: `${Math.round(state.ship.hullHp)}/${state.ship.hullMax} HP` },
  ];

  addFeed(state, `${card.title} (${run.sourceLabel}): +${crGain} CR, ${cargoAddedText}`, now);
  return {
    toast: outcomeSummary,
    sound: hullDamage > 0 ? 'warn' : 'success',
    burstColor: hullDamage > 0 ? '#ffb469' : '#64f4df',
  };
}

export function drawRollingCard(state: GameState, now = Date.now()): EngineActionOutcome {
  const run = state.activeCardRun;
  if (!run || run.phase !== 'rigging') return {};

  const rng = mulberry32(hashSeed(`draw-${run.id}-${now}-${run.controlsLeft}`));
  const skills = getShipSkillPools(state);
  const weights = run.cards.map((c) => {
    if (c.family === 'hostile') return Math.max(0.45, 1 - skills.piloting * 0.035);
    if (c.family === 'vein' || c.family === 'contact') return 1.15;
    return 1;
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  let r = rng() * totalW;
  let chosen = 0;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      chosen = i;
      break;
    }
  }

  run.drawnIndex = chosen;
  run.phase = 'drawn';
  const card = run.cards[chosen];

  if (card.family === 'vein' || card.family === 'contact') {
    return resolveCardTactic(state, 'safe', now);
  }

  return {
    toast: `Drawn: ${card.title}! Min ${card.floorRiskPct}% risk applies to both tactics.`,
    sound: card.family === 'hostile' ? 'warn' : 'scan',
  };
}

// ============================================================================
// DYNAMIC MARKET TRADING, STATION WAREHOUSING, HOARDING MONOPOLIES & REPUTATION
// ============================================================================
export function buyHubGood(
  state: GameState,
  nodeId: number,
  poiId: string,
  goodId: GoodId,
  qty: number,
  now = Date.now(),
): EngineActionOutcome {
  const access = evaluateMarketAccess(state, nodeId, poiId);
  if (!access.allowed) {
    return { toast: access.reason, sound: 'warn' };
  }

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && (p.hub || p.station));
  const market = poi?.hub?.market || poi?.station?.market;
  if (!node || !poi || !market) {
    return { toast: 'No commercial market exists at this destination.', sound: 'warn' };
  }

  const faction = getPoiFaction(poi);
  const skills = getShipSkillPools(state);
  const quote = getDynamicMarketPrice(goodId, market, faction, 'buy', state, skills.trade);
  if (quote.stock <= 0) {
    return { toast: `${getGoodDef(goodId).name} stock depleted here! Wait for supply chains or buy elsewhere.`, sound: 'warn' };
  }

  const def = getGoodDef(goodId);
  const freeWeight = Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state));
  const maxFit = Math.floor(freeWeight / def.weight);
  const buyQty = Math.min(qty, maxFit, quote.stock);
  if (buyQty <= 0) {
    return { toast: 'Cargo Hold full! Upgrade Cargo Bay, deposit to Station Warehouse, or sell goods.', sound: 'warn' };
  }

  // Each unit is priced at its own stock level (big orders push the price up), plus a trading fee.
  const order = quoteTrade(goodId, poi, 'buy', state, skills.trade, buyQty);
  const totalCost = order.total;
  if (state.credits < totalCost) {
    return { toast: `Need ${formatNum(totalCost)} CR to buy ${buyQty}x ${def.name}.`, sound: 'warn' };
  }

  state.credits -= totalCost;
  market.stock[goodId] = Math.max(0, Number(((market.stock[goodId] ?? 0) - buyQty).toFixed(2)));
  const defaultMaxRes = poi.station ? (1200 + state.sector.depth * 600) * 3 : (900 + state.sector.depth * 450) * 3;
  const maxRes = market.maxCreditReserve ?? defaultMaxRes;
  const curRes = market.creditReserve ?? Math.round(maxRes / 3);
  market.creditReserve = Math.min(maxRes, Math.round(curRes + totalCost));
  addCargoToHold(state, goodId, buyQty);

  // Buying out the last units shifts Syndicate respect vs League distaste for hoarding
  if ((market.stock[goodId] ?? 0) <= 1) {
    shiftReputation(state, 'syndicate', 2);
    shiftReputation(state, 'league', -1);
  } else {
    shiftReputation(state, faction, 1);
  }

  const feeTag = order.fee > 0 ? ` incl. ${formatNum(order.fee)} fee` : '';
  addFeed(state, `Bought ${buyQty}x ${def.name} at ${poi.name} for ${formatNum(totalCost)} CR${feeTag}.`, now);
  return { toast: `Bought ${buyQty}x ${def.name} (-${formatNum(totalCost)} CR${feeTag}).`, sound: 'click' };
}

export function sellHubGood(
  state: GameState,
  nodeId: number,
  poiId: string,
  goodId: GoodId,
  qty: number,
  now = Date.now(),
): EngineActionOutcome {
  const access = evaluateMarketAccess(state, nodeId, poiId);
  if (!access.allowed) {
    return { toast: access.reason, sound: 'warn' };
  }

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && (p.hub || p.station));
  const market = poi?.hub?.market || poi?.station?.market;
  if (!node || !poi || !market) {
    return { toast: 'No commercial market exists at this destination.', sound: 'warn' };
  }

  const have = getFreeShipCargoQty(state, goodId);
  const sellQty = Math.min(qty, have);
  if (sellQty <= 0) {
    if ((state.shipReservedCargo?.[goodId] || 0) > 0) {
      return { toast: `Held ${getGoodDef(goodId).name} is reserved for a scheduled activity.`, sound: 'warn' };
    }
    const storedHere = (poi.station?.warehouse?.[goodId] || 0) + (poi.hub?.outpostStorage?.[goodId] || 0);
    if (storedHere > 0) {
      return {
        toast: `${getGoodDef(goodId).name} is stored locally; move it to Ship Cargo Hold before selling.`,
        sound: 'warn',
      };
    }
    return {};
  }

  const faction = getPoiFaction(poi);
  const skills = getShipSkillPools(state);
  const quote = getDynamicMarketPrice(goodId, market, faction, 'sell', state, skills.trade);
  // Per-unit ladder (selling lowers the price), capped below the local buy price, minus the trading fee.
  const order = quoteTrade(goodId, poi, 'sell', state, skills.trade, sellQty);
  const payout = order.total;
  const defaultMaxRes = poi.station ? (1200 + state.sector.depth * 600) * 3 : (900 + state.sector.depth * 450) * 3;
  const curReserve = market.creditReserve ?? Math.round(defaultMaxRes / 3);
  if (curReserve < payout) {
    return {
      toast: `${poi.name} market credit reserve (${formatNum(curReserve)} CR) cannot cover +${formatNum(payout)} CR payout. Sell fewer units or wait for market recovery.`,
      sound: 'warn',
    };
  }
  market.creditReserve = Math.max(0, Math.round(curReserve - payout));
  consumeShipCargo(state, goodId, sellQty);
  market.stock[goodId] = Number(((market.stock[goodId] ?? 0) + sellQty).toFixed(2));
  state.credits += payout;
  state.lifetimeCredits += payout;

  if (quote.monopolyCornered) {
    shiftReputation(state, 'league', -3);
    shiftReputation(state, 'syndicate', 4);
  } else {
    shiftReputation(state, faction, 2);
  }

  const def = getGoodDef(goodId);
  const monoTag = quote.monopolyCornered ? ' [MONOPOLY SURGE!]' : '';
  const feeTag = order.fee > 0 ? ` after ${formatNum(order.fee)} fee` : '';
  addFeed(state, `Sold ${sellQty}x ${def.name} at ${poi.name} for +${formatNum(payout)} CR${feeTag}${monoTag}.`, now);
  return {
    toast: `Sold ${sellQty}x ${def.name} (+${formatNum(payout)} CR${feeTag})${monoTag}!`,
    sound: 'success',
    floatText: `+${formatNum(payout)} CR`,
  };
}

export function depositWarehouseGood(
  state: GameState,
  nodeId: number,
  poiId: string,
  goodId: GoodId,
  qty: number,
  now = Date.now(),
): EngineActionOutcome {
  const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, 'access station warehouse');
  if (dockErr) return dockErr;

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const canUseStorage = (p: SystemPoi) =>
    Boolean(p.station && (p.station.claimed || isHeliosAnchorStation(state.sector.depth, nodeId, p.id)));
  const poi = node?.system?.pois.find((p) => p.id === poiId && canUseStorage(p));
  if (!node || !poi || !poi.station) return { toast: 'Claim this Station first to unlock hoarding warehouse.', sound: 'warn' };

  const res = transferGoodsBetweenLocations(
    state,
    { kind: 'ship' },
    { kind: 'station', depth: state.sector.depth, nodeId, poiId },
    goodId,
    qty,
  );
  if (!res.ok) return { toast: res.reason || 'Transfer failed.', sound: 'warn' };
  addFeed(state, `Stored ${res.movedQty}x ${getGoodDef(goodId).name} in ${poi.name} Storage.`, now);
  return { toast: `Stored ${res.movedQty}x ${getGoodDef(goodId).name} in Storage.`, sound: 'click' };
}

export function withdrawWarehouseGood(
  state: GameState,
  nodeId: number,
  poiId: string,
  goodId: GoodId,
  qty: number,
  now = Date.now(),
): EngineActionOutcome {
  const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, 'access station warehouse');
  if (dockErr) return dockErr;

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const canUseStorage = (p: SystemPoi) =>
    Boolean(p.station && (p.station.claimed || isHeliosAnchorStation(state.sector.depth, nodeId, p.id)));
  const poi = node?.system?.pois.find((p) => p.id === poiId && canUseStorage(p));
  if (!node || !poi || !poi.station) return {};

  const res = transferGoodsBetweenLocations(
    state,
    { kind: 'station', depth: state.sector.depth, nodeId, poiId },
    { kind: 'ship' },
    goodId,
    qty,
  );
  if (!res.ok) return { toast: res.reason || 'Cargo Hold full.', sound: 'warn' };
  addFeed(state, `Loaded ${res.movedQty}x ${getGoodDef(goodId).name} from ${poi.name} Storage.`, now);
  return { toast: `Loaded ${res.movedQty}x ${getGoodDef(goodId).name} to Cargo.`, sound: 'click' };
}

export function settlePlanetOutpost(
  state: GameState,
  nodeId: number,
  poiId: string,
  now = Date.now(),
): EngineActionOutcome {
  const accessErr = rejectUnlessLocalPoiApproach(state, nodeId, poiId, 'settle a planetary outpost');
  if (accessErr) return accessErr;

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && p.hub);
  if (!node || !poi || !poi.hub) return {};
  if (poi.hub.outpostSettled) return { toast: 'Outpost already established on this planet.', sound: 'warn' };

  const crCost = INITIAL_PRICES.outpost.settleCredits;
  const ratNeed = INITIAL_PRICES.outpost.settleRations;
  const watNeed = INITIAL_PRICES.outpost.settleWater;
  const haveRat = getFreeShipCargoQty(state, 'rations');
  const haveWat = getFreeShipCargoQty(state, 'water');

  if (state.credits < crCost || haveRat < ratNeed || haveWat < watNeed) {
    return {
      toast: `Need ${crCost} CR, ${ratNeed}x unreserved Rations & ${watNeed}x Purified Water to settle an Outpost.`,
      sound: 'warn',
    };
  }

  state.credits -= crCost;
  consumeShipCargo(state, 'rations', ratNeed);
  consumeShipCargo(state, 'water', watNeed);

  poi.explored = true;
  poi.installationsRevealed = true;
  poi.hub.outpostSettled = true;
  poi.hub.outpostLevel = 1;
  poi.hub.outpostCargoModules = Math.max(1, poi.hub.outpostCargoModules ?? 1);
  if (!poi.hub.outpostStorage) poi.hub.outpostStorage = {};
  if (!poi.hub.outpostReserved) poi.hub.outpostReserved = {};
  syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);
  if (!poi.facilities || poi.facilities.length === 0) {
    poi.facilities = generatePoiFacilities(state.sector.depth, nodeId, poi, poi.ownership!);
  }
  shiftReputation(state, poi.hub.faction, 8);
  const msg = `Settled Frontier Outpost on ${poi.name}! Local Outpost Storage & Facilities active.`;
  addFeed(state, msg, now);
  addDiscovery(state, `Outpost Founded: ${poi.name}`, `${poi.hub.archetype} outpost infrastructure commissioned.`, now);
  emitEvent(state, {
    severity: 'important',
    category: 'construction',
    title: `Outpost Established on ${poi.name}`,
    detail: `Local storage (${INITIAL_PRICES.prototype.outpostBaseStorageCap + INITIAL_PRICES.prototype.outpostStoragePerCargoModule}u) & industrial facilities online.`,
    realTimeMs: now,
  });
  return { toast: msg, sound: 'success', burstColor: '#64f4df', floatText: 'OUTPOST SETTLED' };
}

export function flyToSystemPoi(
  state: GameState,
  nodeId: number,
  poiId: string,
  now = Date.now(),
): EngineActionOutcome {
  if (state.shipTravel) {
    return { toast: 'Flagship is in sector warp transit — wait until arrival.', sound: 'warn' };
  }
  if (state.currentNodeId !== nodeId) {
    const dest = state.sector.nodes.find((n) => n.id === nodeId);
    return {
      toast: `Warp your Flagship to ${dest?.name || 'this system'} before plotting local flight.`,
      sound: 'warn',
    };
  }
  if (!isModulePowered(state, 'engines')) {
    return {
      toast: 'Helios Sublight Drive is unpowered — reallocate Ship Power Priority.',
      sound: 'warn',
    };
  }
  if (isDockedAt(state, state.currentNodeId)) {
    return { toast: 'Undock from station before engaging sublight thrusters.', sound: 'warn' };
  }

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed);
  if (!node || !poi) {
    return { toast: 'Destination object not found or already depleted.', sound: 'warn' };
  }

  if (state.localFlight && state.localFlight.targetPoiId === poi.id) {
    return { toast: `Already approaching ${poi.name}.`, sound: 'click' };
  }

  const curPos = getFlagshipLocalPosition(state);
  const curDist = Math.hypot(poi.x - curPos.x, poi.y - curPos.y);
  if (!state.localFlight && curDist <= getPoiApproachRangePx(poi)) {
    state.currentPoiId = poi.id;
    return { toast: `Already within approach range of ${poi.name}.`, sound: 'click' };
  }

  const approachPt = getPoiApproachPoint(poi, curPos.x, curPos.y);
  const distPx = Math.hypot(approachPt.x - curPos.x, approachPt.y - curPos.y);
  const headingDeg = Number(((Math.atan2(approachPt.y - curPos.y, approachPt.x - curPos.x) * 180) / Math.PI).toFixed(1));
  const speedMult = Math.max(0.8, Math.min(2.4, shipCruiseSpeedMult(state)));
  const durationMs = Math.round(Math.max(1100, Math.min(5200, (distPx * 18) / speedMult)));

  const rerouted = Boolean(state.localFlight);
  state.dockedStation = null;
  state.currentPoiId = null;
  state.localPosition = { nodeId, x: curPos.x, y: curPos.y, headingDeg };
  state.localFlight = {
    scope: 'system',
    nodeId,
    targetPoiId: poi.id,
    fromX: curPos.x,
    fromY: curPos.y,
    toX: approachPt.x,
    toY: approachPt.y,
    elapsedMs: 0,
    durationMs,
    headingDeg,
  };

  const msg = rerouted
    ? `Rerouted local approach toward ${poi.name}.`
    : `Engaged thrusters toward ${poi.name}.`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'launch',
    burstColor: poi.color,
    floatText: `APPROACH → ${poi.name.toUpperCase()}`,
  };
}

export function flyToSystemCoordinates(
  state: GameState,
  nodeId: number,
  x: number,
  y: number,
  now = Date.now(),
): EngineActionOutcome {
  if (state.shipTravel) {
    return { toast: 'Flagship is in sector warp transit — wait until arrival.', sound: 'warn' };
  }
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  if (!node || !node.revealed) {
    return { toast: 'Target star system is uncharted or unavailable.', sound: 'warn' };
  }
  if (state.currentNodeId !== nodeId) {
    return {
      toast: `Warp your Flagship to ${node.name} before plotting local system coordinates.`,
      sound: 'warn',
    };
  }
  const coordCheck = validateSystemCoordinates(x, y);
  if (!coordCheck.valid) {
    return { toast: coordCheck.reason || 'Invalid system coordinates.', sound: 'warn' };
  }
  if (!isModulePowered(state, 'engines')) {
    return {
      toast: 'Helios Sublight Drive is unpowered — reallocate Ship Power Priority.',
      sound: 'warn',
    };
  }
  if (isDockedAt(state, state.currentNodeId)) {
    return { toast: 'Undock from station before engaging sublight thrusters.', sound: 'warn' };
  }

  const curPos = getFlagshipLocalPosition(state);
  const distPx = Math.hypot(coordCheck.x - curPos.x, coordCheck.y - curPos.y);
  if (!state.localFlight && distPx <= 2) {
    return {
      toast: `Flagship is already holding at (${Math.round(coordCheck.x)}, ${Math.round(coordCheck.y)}).`,
      sound: 'click',
    };
  }
  if (
    state.localFlight &&
    state.localFlight.targetPoiId === null &&
    Math.hypot(state.localFlight.toX - coordCheck.x, state.localFlight.toY - coordCheck.y) <= 2
  ) {
    return {
      toast: `Already flying toward coordinates (${Math.round(coordCheck.x)}, ${Math.round(coordCheck.y)}).`,
      sound: 'click',
    };
  }

  const label = `(${Math.round(coordCheck.x)}, ${Math.round(coordCheck.y)})`;
  const headingDeg =
    distPx > 0.5
      ? Number(((Math.atan2(coordCheck.y - curPos.y, coordCheck.x - curPos.x) * 180) / Math.PI).toFixed(1))
      : curPos.headingDeg;
  const speedMult = Math.max(0.8, Math.min(2.4, shipCruiseSpeedMult(state)));
  const durationMs = Math.round(Math.max(850, Math.min(5400, (distPx * 18) / speedMult)));

  const rerouted = Boolean(state.localFlight);
  state.dockedStation = null;
  state.currentPoiId = null;
  state.localPosition = { nodeId, x: curPos.x, y: curPos.y, headingDeg };
  state.localFlight = {
    scope: 'system',
    nodeId,
    targetPoiId: null,
    destinationLabel: label,
    fromX: curPos.x,
    fromY: curPos.y,
    toX: coordCheck.x,
    toY: coordCheck.y,
    elapsedMs: 0,
    durationMs,
    headingDeg,
  };

  const msg = rerouted
    ? `Rerouted sublight course toward ${label}.`
    : `Plotted sublight course toward ${label}.`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'launch',
    burstColor: '#64f4df',
    floatText: `COURSE → ${label}`,
  };
}

export function cancelLocalFlight(state: GameState, now = Date.now()): EngineActionOutcome {
  if (state.shipTravel) {
    return { toast: 'Cannot cancel local maneuver while in sector warp transit.', sound: 'warn' };
  }
  if (!state.localFlight) {
    return { toast: 'No active local sublight course to cancel.', sound: 'click' };
  }

  const curPos = getFlagshipLocalPosition(state);
  state.localFlight = null;
  state.localPosition = {
    nodeId: curPos.nodeId,
    x: Number(curPos.x.toFixed(1)),
    y: Number(curPos.y.toFixed(1)),
    headingDeg: curPos.headingDeg,
  };

  const curNode = state.sector.nodes.find((n) => n.id === curPos.nodeId);
  const nearbyPoi = curNode?.system?.pois.find(
    (p) => !p.consumed && Math.hypot(p.x - curPos.x, p.y - curPos.y) <= getPoiApproachRangePx(p) + 0.5,
  );
  state.currentPoiId = nearbyPoi ? nearbyPoi.id : null;

  const msg = `Stopped sublight course — holding position at (${Math.round(curPos.x)}, ${Math.round(curPos.y)}).`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'click',
    floatText: 'ALL STOP',
  };
}

export function dockAtStation(state: GameState, nodeId: number, poiId: string, now = Date.now()): EngineActionOutcome {
  if (state.shipTravel) {
    return { toast: 'Cannot dock while in sector warp transit.', sound: 'warn' };
  }
  if (state.currentNodeId !== nodeId) {
    const dest = state.sector.nodes.find((n) => n.id === nodeId);
    return { toast: `Flagship must be in ${dest?.name || 'this system'} to dock.`, sound: 'warn' };
  }
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && !p.consumed && p.kind === 'base' && p.station);
  if (!node || !poi || !poi.station) return { toast: 'Dockable space station not found.', sound: 'warn' };

  if (state.localFlight) {
    return { toast: `Wait until local approach to ${poi.name} completes before docking.`, sound: 'warn' };
  }
  if (isDockedAt(state, state.currentNodeId) && !isDockedAt(state, nodeId, poiId)) {
    return { toast: 'Undock from your current station before docking elsewhere.', sound: 'warn' };
  }

  const alreadyDockedHere = isDockedAt(state, nodeId, poiId);
  if (!alreadyDockedHere) {
    if (!isWithinDockingRange(state, nodeId, poiId)) {
      const dist = Math.round(getDistanceToPoi(state, nodeId, poiId) ?? 999);
      return {
        toast: `Outside docking range of ${poi.name} (${dist}px > ${getPoiDockingRangePx(poi)}px). Fly within approach range first.`,
        sound: 'warn',
      };
    }
    state.dockedStation = { depth: state.sector.depth, nodeId, poiId: poi.id };
    state.currentPoiId = poi.id;
    state.localFlight = null;
    state.localPosition = { nodeId, ...getStationMoorPosition(poi) };
  }

  const cdSec = Math.max(8, INITIAL_PRICES.station.dockCooldownSec - (poi.station.level - 1) * 2);
  const rem = Math.ceil((poi.station.lastDockAt + cdSec * 1000 - now) / 1000);
  if (poi.station.lastDockAt > 0 && rem > 0) {
    if (!alreadyDockedHere) {
      const msg = `Docked at ${poi.name} (recharge bay cooling ${rem}s).`;
      addFeed(state, msg, now);
      return {
        toast: msg,
        sound: 'success',
        burstColor: '#64f4df',
        floatText: 'DOCKED',
      };
    }
    return { toast: `Station docking bay recharging (${rem}s).`, sound: 'warn' };
  }

  poi.station.lastDockAt = now;
  const lv = poi.station.level;
  const spec = poi.station.specialty;

  const warpGain = (spec === 'Orbital' ? INITIAL_PRICES.station.dockWarpChargeGain + 14 : INITIAL_PRICES.station.dockWarpChargeGain) + (lv - 1) * 8;
  state.warpCharge = Math.min(100, state.warpCharge + warpGain);

  const hullHealed = Math.min(state.ship.hullMax - state.ship.hullHp, 25 + lv * 12);
  state.ship.hullHp += hullHealed;

  const msg = `Docked at ${poi.name} Mk.${lv} (+${warpGain}% Warp${hullHealed > 0 ? `, +${Math.round(hullHealed)} Hull HP` : ''})`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'success',
    burstColor: '#64f4df',
    floatText: hullHealed > 0 ? `+${Math.round(hullHealed)} HP · +${warpGain}% Warp` : `+${warpGain}% Warp`,
  };
}

export function undockFromStation(state: GameState, now = Date.now()): EngineActionOutcome {
  if (state.shipTravel) {
    return { toast: 'Cannot undock during sector warp transit.', sound: 'warn' };
  }
  if (!isDockedAt(state, state.currentNodeId) || !state.dockedStation) {
    return { toast: 'Flagship is not currently docked at any station.', sound: 'warn' };
  }
  const node = state.sector.nodes.find((n) => n.id === state.dockedStation!.nodeId);
  const stPoi = node?.system?.pois.find((p) => p.id === state.dockedStation!.poiId);

  state.dockedStation = null;
  state.localFlight = null;
  if (stPoi) {
    state.localPosition = { nodeId: state.currentNodeId, ...getStationUndockPosition(stPoi) };
    state.currentPoiId = stPoi.id;
  } else {
    state.currentPoiId = null;
  }

  const msg = stPoi ? `Undocked from ${stPoi.name}. Sublight thrusters online.` : 'Undocked into local space.';
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'launch',
    burstColor: '#64f4df',
    floatText: 'UNDOCKED',
  };
}

export function claimSystemStation(state: GameState, nodeId: number, poiId: string, now = Date.now()): EngineActionOutcome {
  const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, 'claim this station');
  if (dockErr) return dockErr;

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && p.kind === 'base' && p.station);
  if (!node || !poi || !poi.station) return {};
  if (isHeliosAnchorStation(state.sector.depth, nodeId, poiId)) {
    return {
      toast: `${poi.name} is League-owned and League-operated; starter storage is already open, but League sovereignty cannot be claimed.`,
      sound: 'warn',
    };
  }
  if (poi.station.claimed) return { toast: 'Station is already under your banner.', sound: 'warn' };

  const crCost = INITIAL_PRICES.station.claimCredits;
  const dataCost = INITIAL_PRICES.station.claimData;
  const ferCost = INITIAL_PRICES.station.claimFerronium;
  const haveFer = getFreeShipCargoQty(state, 'ferronium');

  if (state.credits < crCost || state.data < dataCost || haveFer < ferCost) {
    return {
      toast: `Claim requires ${crCost} CR, ${dataCost} Data & ${ferCost}x Ferronium in Ship Cargo.`,
      sound: 'warn',
    };
  }

  state.credits -= crCost;
  state.data -= dataCost;
  consumeShipCargo(state, 'ferronium', ferCost);
  poi.station.claimed = true;
  syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);
  shiftReputation(state, poi.station.faction, 8);

  const msg = `Claimed ${poi.name} (${poi.station.specialty})! Warehouse & Facility Control unlocked.`;
  addFeed(state, msg, now);
  addDiscovery(state, `Claimed ${poi.name}`, `${poi.station.specialty} station & Warehouse brought under Starward ownership.`, now);
  return { toast: msg, sound: 'success', burstColor: '#9ec5ff', floatText: 'STATION CLAIMED' };
}

export function upgradeSystemStation(
  state: GameState,
  nodeId: number,
  poiId: string,
  now = Date.now(),
): EngineActionOutcome {
  const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, 'upgrade this station');
  if (dockErr) return dockErr;

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && p.kind === 'base' && p.station);
  if (!node || !poi || !poi.station) return { toast: 'Space Station not found.', sound: 'warn' };
  if (poi.station.level >= INITIAL_PRICES.station.maxLevel) {
    return { toast: `${poi.name} is already at maximum Mk.${INITIAL_PRICES.station.maxLevel}!`, sound: 'warn' };
  }

  const cost = stationUpgradeCost(poi.station.level);
  const haveFer = getFreeShipCargoQty(state, 'ferronium');
  if (state.credits < cost.credits || state.data < cost.data || haveFer < cost.ferronium) {
    return {
      toast: `Need ${formatNum(cost.credits)} CR, ${cost.data} Data${cost.ferronium > 0 ? ` & ${cost.ferronium}x Ferronium in Ship Cargo` : ''}.`,
      sound: 'warn',
    };
  }

  state.credits -= cost.credits;
  state.data -= cost.data;
  if (cost.ferronium > 0) {
    consumeShipCargo(state, 'ferronium', cost.ferronium);
  }
  poi.station.level += 1;
  poi.station.storageCapacity =
    INITIAL_PRICES.prototype.stationBaseStorageCap +
    (poi.station.level - 1) * INITIAL_PRICES.prototype.stationStoragePerLevel;
  if (poi.station.level >= 2) {
    const caps = new Set(getStationCapabilities(poi));
    caps.add('advanced_engineering');
    caps.add('research_lab');
    poi.station.capabilities = [...caps];
  }
  syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);

  const msg = `Upgraded ${poi.name} to Mk.${poi.station.level}! (+20% ${node.name} System yield)`;
  addFeed(state, msg, now);
  addDiscovery(state, `${poi.name} Expanded to Mk.${poi.station.level}`, `${poi.station.specialty} modules upgraded in ${node.name}.`, now);
  return {
    toast: msg,
    sound: 'success',
    burstColor: '#9ec5ff',
    floatText: `STATION Mk.${poi.station.level}`,
  };
}

export function refineMineralAtStation(
  state: GameState,
  nodeId: number,
  poiId: string,
  _goodId: GoodId,
  _now = Date.now(),
): EngineActionOutcome {
  const dockErr = rejectUnlessDockedAtStation(state, nodeId, poiId, 'use station refinery');
  if (dockErr) return dockErr;
  return {
    toast: 'Instant mineral cash-out is retired. Process raw ores through Refinery Facility Jobs and trade physical goods or sell unique Research Reports.',
    sound: 'warn',
  };
}

export function acceptFactionContract(state: GameState, contractId: string, now = Date.now()): EngineActionOutcome {
  if (state.shipTravel || state.localFlight || !isDockedAt(state, state.currentNodeId) || !state.dockedStation) {
    return { toast: 'Dock at a station first to sign faction contracts.', sound: 'warn' };
  }
  const c = state.contracts.find((x) => x.id === contractId && x.status === 'available');
  if (!c) return { toast: 'Contract unavailable.', sound: 'warn' };
  if (c.kind !== 'deliver_good') {
    return { toast: 'Unbacked speculative contracts are retired. Sign physical freight contracts instead.', sound: 'warn' };
  }

  const stNode = state.sector.nodes.find((n) => n.id === state.dockedStation!.nodeId);
  const stPoi = stNode?.system?.pois.find((p) => p.id === state.dockedStation!.poiId);
  const stMarket = stPoi?.station?.market;
  if (c.creditReward > 0 && stMarket && Math.floor(stMarket.creditReserve ?? 0) < c.creditReward) {
    return {
      toast: `${stPoi?.name || 'Station'} lacks reserve liquidity (${Math.floor(stMarket.creditReserve ?? 0)}/${c.creditReward} CR) for this contract.`,
      sound: 'warn',
    };
  }

  if (c.creditCost > 0 && state.credits < c.creditCost) {
    return { toast: `Need ${formatNum(c.creditCost)} CR to fund this contract.`, sound: 'warn' };
  }
  if (c.goodId && c.goodQty) {
    const have = getFreeShipCargoQty(state, c.goodId);
    if (have < c.goodQty) {
      return { toast: `Need ${c.goodQty}x unreserved ${getGoodDef(c.goodId).name} in Cargo Hold.`, sound: 'warn' };
    }
    consumeShipCargo(state, c.goodId, c.goodQty);
    if (stMarket) {
      const cap = stMarket.maxStockUnits ?? 24;
      stMarket.stock[c.goodId] = Math.min(cap * 2, Number(((stMarket.stock[c.goodId] ?? 0) + c.goodQty).toFixed(2)));
    }
  }

  state.credits -= c.creditCost;
  c.status = 'active';
  c.startTime = now;
  c.endTime = now + c.durationSec * 1000;
  addFeed(state, `Accepted Faction Contract: ${c.title} (${c.durationSec}s).`, now);
  return { toast: `Started contract: ${c.title} (${c.durationSec}s).`, sound: 'launch', burstColor: '#64f4df' };
}

export function refreshFactionContracts(state: GameState, now = Date.now()): EngineActionOutcome {
  if (state.shipTravel || state.localFlight || !isDockedAt(state, state.currentNodeId)) {
    return { toast: 'Dock at a station first to update the contract board.', sound: 'warn' };
  }
  const active = state.contracts.filter((c) => c.status === 'active');
  const fresh = generateFactionContracts(state.sector.depth, hashSeed(`${state.sector.seed}-${now}`));
  state.contracts = [...active, ...fresh];
  return { toast: 'Updated Faction Contract board.', sound: 'scan' };
}

// ============================================================================
// MIDGAME AUTONOMOUS FLEET DEPLOYMENT
// ============================================================================
export function deployFleetVessel(state: GameState, now = Date.now()): EngineActionOutcome {
  const cap = maxFleetSlots(state);
  if (cap === 0) {
    return {
      toast: 'Fleet Hangar unlocks midgame: Evolve Hull Tier 2, claim 2 Stations, reach Sector 2, or upgrade Officer Cabins.',
      sound: 'warn',
    };
  }
  if (state.fleet.length >= cap) {
    return { toast: `Fleet cap reached (${state.fleet.length}/${cap}). Upgrade Hull Tier or Officer Cabins.`, sound: 'warn' };
  }

  const cost = fleetDeployCost(state.fleet.length);
  const ferHave = getFreeShipCargoQty(state, 'ferronium');
  if (state.credits < cost.credits || state.data < cost.data || ferHave < cost.ferronium) {
    return {
      toast: `Escort requires ${formatNum(cost.credits)} CR, ${cost.ferronium}x Ferronium & ${cost.data} Data.`,
      sound: 'warn',
    };
  }

  state.credits -= cost.credits;
  state.data -= cost.data;
  consumeShipCargo(state, 'ferronium', cost.ferronium);

  const classes: FleetVessel['classLabel'][] = ['Escort Corvette', 'Armed Freighter', 'Survey Cutter'];
  const names = ['Kestrel Courier', 'Valkyrie Cutter', 'Helios Brigantine'];
  const idx = state.fleet.length;
  const targetNode = state.sector.nodes.find((n) => n.id !== 0 && n.revealed) || state.sector.nodes[0];

  const vessel: FleetVessel = {
    id: `fleet-${hashSeed(`${now}-${idx}`)}`,
    name: names[idx % names.length],
    classLabel: classes[idx % classes.length],
    order: 'trade',
    commanderId: null,
    hullHp: 100,
    hullMax: 100,
    active: true,
    fromNodeId: 0,
    toNodeId: targetNode.id,
    cycleStart: now,
    cycleEnd: now + INITIAL_PRICES.fleet.orderCycleSec * 1000,
    lastReport: `Deployed on Trade patrol toward ${targetNode.name}`,
    totalCredits: 0,
    totalData: 0,
  };

  state.fleet.push(vessel);
  addFeed(state, `Deployed Fleet Ship: ${vessel.name} (${vessel.classLabel}).`, now);
  addDiscovery(state, `Fleet Commissioned: ${vessel.name}`, `Autonomous ${vessel.classLabel} deployed to run sector Trade, Bounty & Recon.`, now);
  return { toast: `Deployed ${vessel.name} onto the Sector Map!`, sound: 'jump', warpStreak: true, burstColor: '#64f4df' };
}

export function setFleetOrder(
  state: GameState,
  fleetId: string,
  order: FleetOrderKind,
  now = Date.now(),
): EngineActionOutcome {
  const vessel = state.fleet.find((f) => f.id === fleetId);
  if (!vessel) return {};
  vessel.order = order;
  vessel.active = vessel.hullHp > 20;
  vessel.cycleStart = now;
  vessel.cycleEnd = now + INITIAL_PRICES.fleet.orderCycleSec * 1000;
  const labels: Record<FleetOrderKind, string> = {
    trade: 'Trade Routes',
    bounty: 'Bounty Patrols',
    explore: 'Uncharted Recon',
  };
  addFeed(state, `${vessel.name} ordered onto ${labels[order]}.`, now);
  return { toast: `${vessel.name} assigned to ${labels[order]}.`, sound: 'click' };
}

function detachCrewFromActivePosts(state: GameState, crewId: string): void {
  for (const node of state.sector.nodes) {
    for (const poi of node.system?.pois || []) {
      if (poi.station && poi.station.assignedCrewId === crewId) {
        poi.station.assignedCrewId = null;
      }
      if (poi.hub && poi.hub.outpostCrewId === crewId) {
        poi.hub.outpostCrewId = null;
      }
    }
  }
  for (const sectorDelta of Object.values(state.sectorsByDepth || {})) {
    if (!sectorDelta) continue;
    for (const nodeDelta of Object.values(sectorDelta.nodeDeltas || {})) {
      for (const poiDelta of Object.values(nodeDelta.poiDeltas || {})) {
        if (poiDelta.stationCrewId === crewId) {
          delete poiDelta.stationCrewId;
        }
        if (poiDelta.outpostCrewId === crewId) {
          delete poiDelta.outpostCrewId;
        }
      }
      for (const extraPoi of nodeDelta.extraRandomPois || []) {
        if (extraPoi.station && extraPoi.station.assignedCrewId === crewId) {
          extraPoi.station.assignedCrewId = null;
        }
        if (extraPoi.hub && extraPoi.hub.outpostCrewId === crewId) {
          extraPoi.hub.outpostCrewId = null;
        }
      }
    }
  }
  for (const ship of state.fleet) {
    if (ship.commanderId === crewId) {
      ship.commanderId = null;
    }
  }
}

export function assignFleetCommander(
  state: GameState,
  fleetId: string,
  crewId: string | null,
  now = Date.now(),
): EngineActionOutcome {
  const vessel = state.fleet.find((f) => f.id === fleetId);
  if (!vessel) return {};

  let crew: CrewMember | undefined;
  if (crewId !== null) {
    crew = state.crew.find((c) => c.id === crewId);
    if (!crew || crew.rank === 'Captain') {
      return { toast: 'Assign an Officer or Specialist Crew (Captain commands the flagship).', sound: 'warn' };
    }
    if (isCrewBusy(state, crew.id)) {
      return { toast: `${crew.name} is busy on a mission.`, sound: 'warn' };
    }
  }

  // Detach previous commander only after incoming assignment has been validated
  if (vessel.commanderId && vessel.commanderId !== crewId) {
    const oldCmd = state.crew.find((c) => c.id === vessel.commanderId);
    if (oldCmd && oldCmd.assignment.kind === 'fleet' && oldCmd.assignment.fleetId === vessel.id) {
      oldCmd.assignment = { kind: 'ship' };
    }
    vessel.commanderId = null;
  }

  if (!crew) {
    addFeed(state, `${vessel.name} switched to Autonomous AI autopilot.`, now);
    return { toast: `${vessel.name} running on autopilot.`, sound: 'click' };
  }

  // Clear any station/outpost (active or stored sectors) or other fleet references to this crew member
  detachCrewFromActivePosts(state, crew.id);

  crew.assignment = { kind: 'fleet', fleetId: vessel.id, label: vessel.name };
  vessel.commanderId = crew.id;
  addFeed(state, `${crew.name} took command of ${vessel.name}.`, now);
  return { toast: `${crew.name} now commands ${vessel.name}!`, sound: 'success' };
}

export function repairFleetVessel(state: GameState, fleetId: string, now = Date.now()): EngineActionOutcome {
  const vessel = state.fleet.find((f) => f.id === fleetId);
  if (!vessel) return {};
  if (vessel.hullHp >= vessel.hullMax) return { toast: `${vessel.name} is at full hull.`, sound: 'click' };
  const cost = Math.max(18, Math.round((vessel.hullMax - vessel.hullHp) * 0.9));
  if (state.credits < cost) return { toast: `Need ${cost} CR to repair ${vessel.name}.`, sound: 'warn' };
  state.credits -= cost;
  vessel.hullHp = vessel.hullMax;
  vessel.active = true;
  vessel.cycleStart = now;
  vessel.cycleEnd = now + INITIAL_PRICES.fleet.orderCycleSec * 1000;
  addFeed(state, `Repaired ${vessel.name} to 100% hull (-${cost} CR).`, now);
  return { toast: `${vessel.name} repaired & back on patrol!`, sound: 'success' };
}

// ============================================================================
// CREW SUPPLY, ASSIGNMENT & RECRUITMENT (1 Captain + Officers + Crew Caps)
// ============================================================================
export function supplyCrewGood(state: GameState, goodId: GoodId, now = Date.now()): EngineActionOutcome {
  if (state.crew.length === 0) return {};
  const have = state.cargo[goodId] || 0;
  if (have <= 0) return { toast: `No ${getGoodDef(goodId).name} in Cargo Hold.`, sound: 'warn' };

  state.cargo[goodId] = have - 1;
  if (state.cargo[goodId] === 0) delete state.cargo[goodId];

  const skills = getShipSkillPools(state);
  const medicBonus = skills.medical * 2;
  let effect = '';
  if (goodId === 'rations' || goodId === 'water') {
    for (const c of state.crew) c.morale = Math.min(100, c.morale + 18);
    effect = '+18 Morale to all personnel';
  } else if (goodId === 'plants') {
    for (const c of state.crew) {
      c.morale = Math.min(100, c.morale + 22);
      grantCrewXp(c, 10);
    }
    effect = '+22 Morale & +10 XP';
  } else if (goodId === 'vitamins') {
    for (const c of state.crew) {
      c.morale = Math.min(100, c.morale + 16);
      c.hp = Math.min(100, c.hp + 20 + medicBonus);
    }
    effect = `+${20 + medicBonus} HP & +16 Morale`;
  } else if (goodId === 'medicines') {
    for (const c of state.crew) {
      c.hp = Math.min(100, c.hp + 50 + medicBonus);
      c.morale = Math.min(100, c.morale + 10);
    }
    effect = `Treated injuries (+${50 + medicBonus} HP)`;
  }

  addFeed(state, `Distributed 1x ${getGoodDef(goodId).name}: ${effect}.`, now);
  return { toast: `${getGoodDef(goodId).name} used: ${effect}.`, sound: 'success', burstColor: '#5eead4' };
}

export function assignCrewToFacility(
  state: GameState,
  crewId: string,
  assignment: CrewAssignment,
  now = Date.now(),
): EngineActionOutcome {
  const crew = state.crew.find((c) => c.id === crewId);
  if (!crew) return {};
  if (crew.rank === 'Captain' && assignment.kind !== 'ship') {
    return { toast: 'The Captain remains aboard the Flagship bridge.', sound: 'warn' };
  }
  if (isCrewBusy(state, crewId)) {
    return { toast: `${crew.name} is currently flying an expedition.`, sound: 'warn' };
  }
  if (assignment.kind === 'fleet') return {};

  if (assignment.kind === 'ship') {
    detachCrewFromActivePosts(state, crew.id);
    crew.assignment = { kind: 'ship' };
    addFeed(state, `${crew.name} returned to Flagship Bridge duty.`, now);
    return { toast: `${crew.name} assigned aboard Flagship.`, sound: 'click' };
  }

  if (assignment.depth !== state.sector.depth) return {};
  const node = state.sector.nodes.find((n) => n.id === assignment.nodeId);
  const poi = node?.system?.pois.find((p) => p.id === assignment.poiId);
  if (!node || !poi) return {};

  if (assignment.kind === 'station') {
    if (!poi.station?.claimed) return {};
    const prevOccupantId = poi.station.assignedCrewId;
    if (prevOccupantId && prevOccupantId !== crew.id) {
      const prevOccupant = state.crew.find((c) => c.id === prevOccupantId);
      if (
        prevOccupant &&
        prevOccupant.id === prevOccupantId &&
        prevOccupant.assignment.kind === 'station' &&
        prevOccupant.assignment.depth === state.sector.depth &&
        prevOccupant.assignment.nodeId === node.id &&
        prevOccupant.assignment.poiId === poi.id
      ) {
        prevOccupant.assignment = { kind: 'ship' };
      }
    }
    detachCrewFromActivePosts(state, crew.id);
    poi.station.assignedCrewId = crew.id;
    crew.assignment = { ...assignment };
    return { toast: `${crew.name} now oversees ${poi.name} (+55% yield)!`, sound: 'success' };
  }

  if (assignment.kind === 'outpost') {
    if (!poi.hub?.outpostSettled) return {};
    const prevOccupantId = poi.hub.outpostCrewId;
    if (prevOccupantId && prevOccupantId !== crew.id) {
      const prevOccupant = state.crew.find((c) => c.id === prevOccupantId);
      if (
        prevOccupant &&
        prevOccupant.id === prevOccupantId &&
        prevOccupant.assignment.kind === 'outpost' &&
        prevOccupant.assignment.depth === state.sector.depth &&
        prevOccupant.assignment.nodeId === node.id &&
        prevOccupant.assignment.poiId === poi.id
      ) {
        prevOccupant.assignment = { kind: 'ship' };
      }
    }
    detachCrewFromActivePosts(state, crew.id);
    poi.hub.outpostCrewId = crew.id;
    crew.assignment = { ...assignment };
    return { toast: `${crew.name} now manages ${poi.name} Outpost (+55% yield)!`, sound: 'success' };
  }

  return {};
}

// ============================================================================
// SHIP MODULAR BAYS & HULL UPGRADES
// ============================================================================
export function upgradeShipBay(state: GameState, key: ShipBayKey, now = Date.now()): EngineActionOutcome {
  const cost = shipBayCost(key, state.ship);
  if (state.credits < cost.credits || state.data < cost.data) {
    return { toast: `Need ${formatNum(cost.credits)} CR${cost.data > 0 ? ` + ${cost.data} Data` : ''} for bay upgrade.`, sound: 'warn' };
  }
  state.credits -= cost.credits;
  state.data -= cost.data;

  if (key === 'drive') state.ship.driveLevel += 1;
  if (key === 'cargo') state.ship.cargoLevel += 1;
  if (key === 'mining') state.ship.miningLevel += 1;
  if (key === 'scanner') {
    state.ship.scannerLevel += 1;
    if (state.ship.scannerLevel % 2 === 1) state.ship.probesTotal += 1;
  }
  if (key === 'capacitor') state.ship.capacitorLevel += 1;
  if (key === 'hardpoint') state.ship.hardpointLevel += 1;
  if (key === 'quarters') state.ship.quartersLevel += 1;
  if (key === 'officers') state.ship.officersLevel += 1;

  const lvMap: Record<ShipBayKey, number> = {
    drive: state.ship.driveLevel,
    cargo: state.ship.cargoLevel,
    mining: state.ship.miningLevel,
    scanner: state.ship.scannerLevel,
    capacitor: state.ship.capacitorLevel,
    hardpoint: state.ship.hardpointLevel,
    quarters: state.ship.quartersLevel,
    officers: state.ship.officersLevel,
  };
  const labelMap: Record<ShipBayKey, string> = {
    drive: 'Helios Drive',
    cargo: 'Cargo Hold',
    mining: 'Mining Rig',
    scanner: 'Sensor & Probe Array',
    capacitor: 'Warp Core',
    hardpoint: 'Defense Hardpoint',
    quarters: 'Crew Quarters (+2 Crew Cap)',
    officers: 'Officer Cabins (+1 Officer Cap)',
  };
  const msg = `${labelMap[key]} upgraded to Mk.${lvMap[key]}`;
  addFeed(state, msg, now);
  return { toast: msg, sound: 'success', burstColor: '#64f4df' };
}

export function upgradeShipHullTier(state: GameState, now = Date.now()): EngineActionOutcome {
  if (state.ship.hullTier >= 3) {
    return { toast: 'Ship Hull is already at Aegis Cruiser Tier 3!', sound: 'warn' };
  }
  const cost = hullTierUpgradeCost(state.ship.hullTier);
  const haveFer = getFreeShipCargoQty(state, 'ferronium');
  if (state.credits < cost.credits || state.data < cost.data || haveFer < cost.ferronium) {
    return {
      toast: `Hull Frame requires ${formatNum(cost.credits)} CR, ${cost.data} Data & ${cost.ferronium}x Ferronium in Ship Cargo.`,
      sound: 'warn',
    };
  }
  state.credits -= cost.credits;
  state.data -= cost.data;
  consumeShipCargo(state, 'ferronium', cost.ferronium);

  state.ship.hullTier += 1;
  state.ship.hullMax += INITIAL_PRICES.hullTierUpgrade.hpGainPerTier;
  state.ship.hullHp = state.ship.hullMax;
  const tierName = state.ship.hullTier === 2 ? 'Horizon Frigate' : 'Aegis Cruiser';
  const msg = `Hull Rebuilt to Tier ${state.ship.hullTier} (${tierName})! +1 Officer & +1 Crew Berth, Fleet Hangar expanded!`;
  addFeed(state, msg, now);
  addDiscovery(state, `Ship Evolved: ${tierName}`, `Hull structural expansion complete (${state.ship.hullMax} HP).`, now);
  return { toast: msg, sound: 'jump', warpStreak: true, burstColor: '#64f4df', floatText: `HULL TIER ${state.ship.hullTier}` };
}

export function repairShipHull(state: GameState, now = Date.now()): EngineActionOutcome {
  const missing = state.ship.hullMax - state.ship.hullHp;
  if (missing <= 1) return { toast: 'Hull integrity is already at 100%.', sound: 'click' };
  const ferHave = getFreeShipCargoQty(state, 'ferronium');
  if (ferHave > 0) {
    consumeShipCargo(state, 'ferronium', 1);
    state.ship.hullHp = Math.min(state.ship.hullMax, state.ship.hullHp + 45);
    addFeed(state, 'Used 1x Ferronium plating to repair +45 Hull HP.', now);
    return { toast: 'Repaired +45 Hull HP using 1x Ferronium.', sound: 'success' };
  }
  const crCost = Math.max(20, Math.round(missing * 1.4));
  if (state.credits < crCost) {
    return { toast: `Need ${crCost} CR (or 1x Ferronium) for field hull repair.`, sound: 'warn' };
  }
  state.credits -= crCost;
  state.ship.hullHp = state.ship.hullMax;
  addFeed(state, `Field nanite patch restored Hull to 100% (-${crCost} CR).`, now);
  return { toast: `Hull repaired to 100% (-${crCost} CR).`, sound: 'success' };
}

// ============================================================================
// SECTOR / SYSTEM DISPATCH & ANOMALIES
// ============================================================================
export function dispatchCrewMission(state: GameState, nodeId: number, crewId: string, now = Date.now()): EngineActionOutcome {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  if (!node || !node.revealed || node.id === 0) {
    return { toast: 'Select a revealed outer star node first.', sound: 'warn' };
  }
  if (isNodeBusy(state, nodeId)) return { toast: `${node.name} already has an active vessel en route.`, sound: 'warn' };
  const crew = state.crew.find((c) => c.id === crewId);
  if (!crew) return { toast: 'Explorer not found.', sound: 'warn' };
  if (crew.assignment.kind !== 'ship') return { toast: `${crew.name} is stationed off-ship. Reassign to Ship first.`, sound: 'warn' };
  if (isCrewBusy(state, crewId)) return { toast: `${crew.name} is currently on another flight.`, sound: 'warn' };

  const origin = getFlagshipSectorPosition(state);
  const distLy = calculateDistanceLy(origin.x, origin.y, node.x, node.y);
  const distFactor = Math.max(0.65, Math.min(1.65, distLy / 4.2));
  const driveSpeed = shipCruiseSpeedMult(state);
  const navSpeed = crew.role === 'Pilot' ? 0.85 : 1;
  const baseSec = 13 + node.riskTier * 5 + state.sector.depth * 2;
  const durationSec = Math.max(6, Math.round((baseSec * distFactor * navSpeed) / driveSpeed));

  state.missions.push({
    id: `m-crew-${hashSeed(`${nodeId}-${crewId}-${now}`)}`,
    scope: 'sector',
    kind: 'crew',
    nodeId,
    crewId,
    label: `${crew.name} → ${node.name}`,
    originNodeId: state.currentNodeId,
    originX: Number(origin.x.toFixed(1)),
    originY: Number(origin.y.toFixed(1)),
    startTime: now,
    endTime: now + durationSec * 1000,
    durationSec,
    ready: false,
  });

  addFeed(state, `Dispatched ${crew.name} (${crew.role}) to ${node.name} (${durationSec}s).`, now);
  return { toast: `${crew.name} launched toward ${node.name} (${durationSec}s).`, popup: null, sound: 'launch', burstColor: crew.color };
}

export function launchProbeMission(state: GameState, nodeId: number, now = Date.now()): EngineActionOutcome {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  if (!node || !node.revealed || node.id === 0) return { toast: 'Target node must be revealed first.', sound: 'warn' };
  if (isNodeBusy(state, nodeId)) return { toast: `${node.name} already has an active probe or explorer.`, sound: 'warn' };
  if (activeProbeCount(state) >= maxActiveProbes(state)) {
    return { toast: 'All Recon Probes are deployed. Upgrade Sensor Array or wait for return.', sound: 'warn' };
  }

  const origin = getFlagshipSectorPosition(state);
  const distLy = calculateDistanceLy(origin.x, origin.y, node.x, node.y);
  const distFactor = Math.max(0.65, Math.min(1.65, distLy / 4.2));
  const probeSpeed =
    1 +
    (state.ship.scannerLevel - 1) * 0.16 +
    (state.crew.some((c) => c.role === 'Engineer' && c.assignment.kind === 'ship') ? 0.15 : 0);
  const baseSec = 10 + node.riskTier * 5 + state.sector.depth * 1.5;
  const durationSec = Math.max(5, Math.round((baseSec * distFactor) / probeSpeed));

  state.missions.push({
    id: `m-probe-${hashSeed(`${nodeId}-${now}`)}`,
    scope: 'sector',
    kind: 'probe',
    nodeId,
    crewId: null,
    label: `Probe → ${node.name}`,
    originNodeId: state.currentNodeId,
    originX: Number(origin.x.toFixed(1)),
    originY: Number(origin.y.toFixed(1)),
    startTime: now,
    endTime: now + durationSec * 1000,
    durationSec,
    ready: false,
  });

  addFeed(state, `Launched automated Recon Probe to ${node.name} (${durationSec}s).`, now);
  return { toast: `Probe inbound to ${node.name} (${durationSec}s).`, popup: null, sound: 'launch', burstColor: '#7cc4ff' };
}

export function launchSystemPoiMission(
  state: GameState,
  nodeId: number,
  poiId: string,
  mode: 'probe' | 'crew',
  crewId: string | null,
  now = Date.now(),
): EngineActionOutcome {
  if (state.shipTravel) {
    return { toast: 'Flagship is in sector warp transit — wait until arrival to launch local dispatches.', sound: 'warn' };
  }
  if (state.currentNodeId !== nodeId) {
    const dest = state.sector.nodes.find((n) => n.id === nodeId);
    return { toast: `Warp to ${dest?.name || 'this system'} first to launch local dispatches.`, sound: 'warn' };
  }
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi || poi.consumed) return { toast: 'Target is no longer active in this system.', sound: 'warn' };
  if (isPoiBusy(state, nodeId, poiId)) return { toast: `${poi.name} is already being surveyed.`, sound: 'warn' };

  if (poi.persistent && poi.lastHarvestedAt > 0) {
    const cdMs = INITIAL_PRICES.systemPoi.persistentCooldownSec * 1000;
    const rem = Math.ceil((poi.lastHarvestedAt + cdMs - now) / 1000);
    if (rem > 0) return { toast: `${poi.name} recharging (${rem}s).`, sound: 'warn' };
  }

  let crew: CrewMember | undefined;
  if (mode === 'crew') {
    if (!crewId) return { toast: 'Select an explorer.', sound: 'warn' };
    crew = state.crew.find((c) => c.id === crewId);
    if (!crew) return { toast: 'Personnel not found.', sound: 'warn' };
    if (crew.assignment.kind !== 'ship') return { toast: `${crew.name} is stationed off-ship.`, sound: 'warn' };
    if (isCrewBusy(state, crew.id)) return { toast: `${crew.name} is busy on another flight.`, sound: 'warn' };
  } else if (activeProbeCount(state) >= maxActiveProbes(state)) {
    return { toast: 'All Recon Probes are currently deployed.', sound: 'warn' };
  }

  const origin = getFlagshipLocalPosition(state);
  const distPx = Math.hypot(poi.x - origin.x, poi.y - origin.y);
  const distFactor = Math.max(0.5, Math.min(2.2, distPx / 140));
  const baseSec =
    poi.kind === 'deposit'
      ? INITIAL_PRICES.systemPoi.depositCollectSec
      : poi.kind === 'base'
        ? INITIAL_PRICES.systemPoi.baseVisitSec
        : poi.kind === 'asteroids'
          ? INITIAL_PRICES.systemPoi.asteroidMineSec
          : poi.kind === 'encounter'
            ? INITIAL_PRICES.systemPoi.encounterSec
            : INITIAL_PRICES.systemPoi.planetScanSec;

  const speedMult =
    mode === 'crew'
      ? shipCruiseSpeedMult(state) * (crew?.role === 'Pilot' ? 1.15 : 1)
      : 1 + (state.ship.scannerLevel - 1) * 0.16;
  const durationSec = Math.max(2, Math.round((baseSec * distFactor) / speedMult));

  state.missions.push({
    id: `m-sys-${hashSeed(`${nodeId}-${poiId}-${now}`)}`,
    scope: 'system',
    kind: mode,
    nodeId,
    poiId,
    crewId: crew?.id ?? null,
    label: `${crew ? crew.name : 'Probe'} → ${poi.name}`,
    originNodeId: nodeId,
    originX: Number(origin.x.toFixed(1)),
    originY: Number(origin.y.toFixed(1)),
    startTime: now,
    endTime: now + durationSec * 1000,
    durationSec,
    ready: false,
  });

  addFeed(state, `Launched ${crew ? crew.name : 'Probe'} to ${poi.name} (${durationSec}s).`, now);
  return { toast: `${crew ? crew.name : 'Probe'} inbound to ${poi.name} (${durationSec}s).`, popup: null, sound: 'launch', burstColor: poi.color };
}

export function quickCollectSmallPoi(
  state: GameState,
  nodeId: number,
  poiId: string,
  now = Date.now(),
): EngineActionOutcome {
  const accessErr = rejectUnlessLocalPoiApproach(state, nodeId, poiId, 'tractor-collect drifting deposit');
  if (accessErr) return accessErr;

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi || poi.consumed || poi.kind !== 'deposit') {
    return { toast: 'Only drifting Deposits can be tractor-collected directly.', sound: 'warn' };
  }

  const stationMult = getSystemStationBonus(node);
  const traits = aggregateShipTraitEffects(state.crew);
  const dataGain = Math.max(2, Math.round(poi.dataBonus * stationMult * traits.dataMult));
  const dmGain = poi.dmBonus || 0;

  state.data += dataGain;
  if (dmGain > 0) {
    state.darkMatter += dmGain;
    state.lifetimeDarkMatter += dmGain;
  }

  let cargoText = '';
  const activeDep = poi.deposits?.find((d) => !d.depleted && d.remainingQuantity > 0);
  if (activeDep) {
    const def = getGoodDef(activeDep.resourceId);
    const maxFit = Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / def.weight);
    const take = Math.min(2, maxFit);
    if (take > 0) {
      const drawn = consumeDepositUnits(activeDep, take);
      const added = addCargoToHold(state, activeDep.resourceId, drawn.drawn);
      if (added > 0) cargoText = `, +${added}x ${def.name}`;
    }
  } else {
    const fallbackGood: GoodId = state.sector.depth >= 2 ? 'sparklight' : 'stardust_ore';
    const oreQty = addCargoToHold(state, fallbackGood, 1);
    if (oreQty > 0) cargoText = `, +${oreQty}x ${getGoodDef(fallbackGood).name}`;
  }
  poi.consumed = true;

  const msg = `Collected ${poi.name}: +${dataGain} Data${cargoText}${dmGain > 0 ? `, +${dmGain} DM` : ''}`;
  addFeed(state, msg, now);
  return { toast: msg, popup: null, burstColor: poi.color, sound: 'success', floatText: `+${dataGain} Data${cargoText}` };
}

export function resolveAnomalyChoice(
  state: GameState,
  nodeId: number,
  choiceId: string,
  now = Date.now(),
): EngineActionOutcome {
  if (state.shipTravel) {
    return { toast: 'Wait until warp arrival before investigating an anomaly.', sound: 'warn' };
  }
  if (state.currentNodeId !== nodeId) {
    const dest = state.sector.nodes.find((n) => n.id === nodeId);
    return { toast: `Warp your Flagship to ${dest?.name || 'this system'} first to resolve its anomaly.`, sound: 'warn' };
  }
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  if (!node || !node.charted || !node.anomaly || node.anomaly.resolved) {
    return { toast: 'This anomaly is not ready or has already been resolved.', sound: 'warn' };
  }
  const choice = node.anomaly.choices.find((c) => c.id === choiceId);
  if (!choice) return { toast: 'Invalid anomaly choice.', sound: 'warn' };

  const traits = aggregateShipTraitEffects(state.crew);
  const medBonus = state.crew.filter((c) => c.role === 'Medic' && c.assignment.kind === 'ship').reduce((a, c) => a + 5 + c.level * 2, 0);
  const effectiveRisk = Math.max(INITIAL_PRICES.minFloorRiskPct, choice.riskPct - medBonus - (state.ship.scannerLevel - 1) * 3 - Math.round(traits.hazardReducePct * 0.25));
  const roll = hashSeed(`${node.id}-${choiceId}-${now % 100000}`) % 100;
  const success = roll >= effectiveRisk;

  node.anomaly.resolved = true;

  const mult = success ? 1 : 0.45;
  const dataGain = Math.max(2, Math.round(choice.dataReward * mult * traits.dataMult));
  const dmGain = success ? choice.dmReward : 0;

  state.data += dataGain;
  if (dmGain > 0) {
    state.darkMatter += dmGain;
    state.lifetimeDarkMatter += dmGain;
  }

  let cargoText = 'None';
  if (success && choice.goodReward) {
    const added = addCargoToHold(state, choice.goodReward.id, choice.goodReward.qty);
    cargoText = added > 0 ? `+${added}x ${getGoodDef(choice.goodReward.id).name}` : 'Hold Full';
  }

  if (success && choice.id === 'decode') {
    const hidden = state.sector.nodes.find((n) => !n.revealed);
    if (hidden) hidden.revealed = true;
  }

  const title = success ? `${node.anomaly.title} — Success` : `${node.anomaly.title} — Turbulent Surge`;
  const summary = success
    ? choice.logText
    : `Containment rippled during the maneuver on ${node.name}, forcing an early extraction with partial telemetry.`;

  ensureResearchReport(state, {
    kind: 'deep_anomaly',
    node,
    title: `Anomaly Study: ${node.anomaly.title}`,
    subjectName: node.name,
  });

  addFeed(state, `${title}: +${dataGain} Data${dmGain > 0 ? `, +${dmGain} DM` : ''}`, now);
  addDiscovery(state, title, summary, now);

  return {
    toast: title,
    burstColor: success ? '#64f4df' : '#ffb469',
    sound: success ? 'success' : 'warn',
    popup: {
      type: 'result',
      title,
      summary,
      stats: [
        { label: 'Cargo', value: cargoText },
        { label: 'Research Data', value: `+${dataGain}` },
        { label: 'Dark Matter', value: dmGain > 0 ? `+${dmGain}` : '0' },
        { label: 'Result', value: success ? 'Clean Recovery' : 'Turbulent Surge' },
      ],
    },
  };
}

export function upgradeVoidPerk(
  state: GameState,
  key: 'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters',
  now = Date.now(),
): EngineActionOutcome {
  const cur = state.voidPerks[key] || 0;
  const cost = voidPerkCost(key, cur);
  if (state.darkMatter < cost) {
    return { toast: `Need ${cost} Dark Matter for this Void Perk.`, sound: 'warn' };
  }
  state.darkMatter -= cost;
  state.voidPerks[key] = cur + 1;

  const names: Record<typeof key, string> = {
    warpDrive: 'Void Drive Harmonics',
    deepSensors: 'Quantum Deep Sensors',
    probeBay: 'Auxiliary Probe Rack',
    crewQuarters: 'Expanded Crew Berths',
  };
  const msg = `${names[key]} upgraded to Rank ${cur + 1}!`;
  addFeed(state, msg, now);
  return { toast: msg, sound: 'success', burstColor: '#b78cff' };
}

export function recruitCrewMember(state: GameState, candidateId: string, now = Date.now()): EngineActionOutcome {
  const pool = state.recruitOffer || [];
  const candidate = pool.find((c) => c.id === candidateId);
  if (!candidate) return { toast: 'Candidate no longer available.', sound: 'warn' };

  if (candidate.rank === 'Officer') {
    const officersNow = countOfficers(state);
    if (officersNow >= maxOfficerSlots(state)) {
      return { toast: `Officer Cabins full (${officersNow}/${maxOfficerSlots(state)}). Upgrade Officer Cabins or Hull Tier.`, sound: 'warn' };
    }
    const cost = crewHireCost(officersNow, 'Officer');
    if (state.credits < cost) {
      return { toast: `Need ${formatNum(cost)} Credits to commission Officer ${candidate.name}.`, sound: 'warn' };
    }
    state.credits -= cost;
  } else {
    const crewNow = countEnlistedCrew(state);
    if (crewNow >= maxCrewSlots(state)) {
      return { toast: `Crew Quarters full (${crewNow}/${maxCrewSlots(state)}). Upgrade Crew Quarters or Hull Tier.`, sound: 'warn' };
    }
    const cost = crewHireCost(crewNow, 'Crew');
    if (state.credits < cost) {
      return { toast: `Need ${formatNum(cost)} Credits to hire ${candidate.name}.`, sound: 'warn' };
    }
    state.credits -= cost;
  }

  state.crew.push(candidate);
  state.recruitOffer = generateCrewCandidates(
    hashSeed(`refresh-${now}-${state.crew.length}`),
    state.crew.map((c) => c.name),
    undefined,
    4,
  );
  const msg = `Hired ${candidate.rank} ${candidate.name} (${candidate.role}).`;
  addFeed(state, msg, now);
  return { toast: msg, sound: 'success', burstColor: ROLE_META[candidate.role].color };
}

export function refreshCrewPool(state: GameState, now = Date.now()): EngineActionOutcome {
  const cost = INITIAL_PRICES.crewRefreshDataCost;
  if (state.data < cost) {
    return { toast: `Need ${cost} Research Data to broadcast a new recruitment beacon.`, sound: 'warn' };
  }
  state.data -= cost;
  state.recruitOffer = generateCrewCandidates(
    hashSeed(`beacon-${now}-${state.data}`),
    state.crew.map((c) => c.name),
    undefined,
    4,
  );
  return { toast: 'New Officer & Crew candidates arrived on comms.', sound: 'scan', burstColor: '#7cc4ff' };
}

export function dismissCrewMember(state: GameState, crewId: string, now = Date.now()): EngineActionOutcome {
  const target = state.crew.find((c) => c.id === crewId);
  if (!target) return {};
  if (target.rank === 'Captain') {
    return { toast: 'Your Captain is permanent and cannot be dismissed.', sound: 'warn' };
  }
  if (isCrewBusy(state, crewId)) {
    return { toast: 'Wait until this explorer returns from mission before dismissing.', sound: 'warn' };
  }

  // Detach strictly matching references across active sector, stored sectors, and fleet
  detachCrewFromActivePosts(state, target.id);

  const idx = state.crew.findIndex((c) => c.id === crewId);
  const [removed] = state.crew.splice(idx, 1);
  addFeed(state, `${removed.rank} ${removed.name} discharged from payroll.`, now);
  return { toast: `${removed.name} dismissed.`, sound: 'click' };
}

export function executeSectorJump(state: GameState, now = Date.now()): EngineActionOutcome {
  const preview = sectorJumpDarkMatterPreview(state);
  if (preview.chartedCount < 2) {
    return { toast: 'Chart at least 2 outer star systems before unlocking the next sector.', sound: 'warn' };
  }

  const curDepth = state.sector.depth;
  state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
  state.sectorsByDepth[curDepth] = dehydrateSector(state.sector);

  const existingHist = state.sectorHistory.findIndex((h) => h.depth === curDepth);
  const entry = { depth: curDepth, seed: state.sector.seed, name: state.sector.name, chartedCount: preview.chartedCount };
  if (existingHist >= 0) state.sectorHistory[existingHist] = entry;
  else state.sectorHistory.unshift(entry);

  const nextDepth = curDepth + 1;
  state.unlockedSectorDepth = Math.max(state.unlockedSectorDepth, nextDepth);

  const nextSector = state.sectorsByDepth[nextDepth]
    ? hydrateSector(state.sectorsByDepth[nextDepth])
    : generateSector(nextDepth, hashSeed(`sector-${nextDepth}-${state.lifetimeDarkMatter}-${now % 100000}`));

  const isFirstUnlock = nextDepth >= state.unlockedSectorDepth;
  const dmGain = isFirstUnlock ? preview.total : Math.max(1, Math.floor(preview.total / 2));
  state.darkMatter += dmGain;
  state.lifetimeDarkMatter += dmGain;

  if ((state.cargo.rations || 0) > 0 && state.crew.length > 0) {
    state.cargo.rations = (state.cargo.rations || 1) - 1;
    if (state.cargo.rations === 0) delete state.cargo.rations;
    for (const c of state.crew) c.morale = Math.min(100, c.morale + 10);
  }

  state.missions = [];
  const prevSectorWatermark = nextSector.lastSimulatedSimMs ?? state.calendar.simTimeMs;
  const awaySimMs = Math.max(0, Math.min(24 * 60 * 60 * 1000, state.calendar.simTimeMs - prevSectorWatermark));
  state.sector = nextSector;
  if (awaySimMs > 0) {
    tickSectorMarkets(state, starwardMsToRealSecAt1x(awaySimMs), now);
    advanceSectorIndustry(state, awaySimMs, state.calendar.simTimeMs);
  }
  state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
  state.currentNodeId = 0;
  const anchorSt = nextSector.nodes[0] ? getStationInNode(nextSector.nodes[0]) : undefined;
  state.currentPoiId = anchorSt ? anchorSt.id : null;
  state.shipTravel = null;
  state.localFlight = null;
  state.dockedStation = null;
  state.localPosition = anchorSt
    ? { nodeId: 0, ...getStationUndockPosition(anchorSt) }
    : { nodeId: 0, x: SYSTEM_ENTRY_X, y: SYSTEM_ENTRY_Y, headingDeg: -22 };
  state.passiveScanProgress = 0;
  state.sectorsByDepth[nextDepth] = dehydrateSector(nextSector);
  state.contracts = [
    ...state.contracts.filter((c) => c.status === 'active'),
    ...generateFactionContracts(nextDepth, nextSector.seed),
  ];
  state.warpCharge = 100;
  state.lastScanTime = 0;

  addFeed(state, `Unlocked Sector ${nextDepth}: ${nextSector.name} (+${dmGain} Dark Matter banked)!`, now);
  emitEvent(state, {
    severity: 'important',
    category: 'exploration',
    title: `Arrived in Sector ${nextDepth}: ${nextSector.name}`,
    detail: `Only ${nextSector.nodes[0]?.name || 'Anchor'} is revealed; use Radar & Passive Scanners to map this basin.`,
    realTimeMs: now,
  });
  addDiscovery(
    state,
    `Cleared Blur: ${nextSector.name} (S${nextDepth})`,
    `Sector ${nextDepth} horizon unlocked (+${dmGain} Dark Matter). All previous sectors stay visitable.`,
    now,
  );

  return {
    toast: `Entered ${nextSector.name} (Sector ${nextDepth})!`,
    sound: 'jump',
    warpStreak: true,
    burstColor: '#b78cff',
    popup: {
      type: 'result',
      title: `Sector ${nextDepth}: ${nextSector.name}`,
      summary: `Sector horizon entered! Credits, Cargo Hold, Crew, Fleet Ships, and Stations remain intact.`,
      stats: [
        { label: 'Unlocked Horizon', value: `Sector ${state.unlockedSectorDepth}` },
        { label: 'Dark Matter Earned', value: `+${dmGain}` },
        { label: 'Total Dark Matter', value: `${state.darkMatter}` },
        { label: 'Star Systems', value: `${nextSector.nodes.length}` },
      ],
    },
  };
}

export function visitUnlockedSector(state: GameState, targetDepth: number, now = Date.now()): EngineActionOutcome {
  if (targetDepth > state.unlockedSectorDepth || targetDepth < 1) {
    return { toast: 'This sector is still shrouded behind unexplored hyper-lanes.', sound: 'warn' };
  }
  if (targetDepth === state.sector.depth) return { popup: null };

  state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
  state.sectorsByDepth[state.sector.depth] = dehydrateSector(state.sector);
  const delta = state.sectorsByDepth[targetDepth];
  if (!delta) return { toast: 'Sector chart unavailable.', sound: 'warn' };

  state.missions = [];
  const nextSector = hydrateSector(delta);
  const prevSectorWatermark = nextSector.lastSimulatedSimMs ?? state.calendar.simTimeMs;
  const awaySimMs = Math.max(0, Math.min(24 * 60 * 60 * 1000, state.calendar.simTimeMs - prevSectorWatermark));
  state.sector = nextSector;
  if (awaySimMs > 0) {
    tickSectorMarkets(state, starwardMsToRealSecAt1x(awaySimMs), now);
    advanceSectorIndustry(state, awaySimMs, state.calendar.simTimeMs);
  }
  state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
  state.currentNodeId = 0;
  const anchorSt = state.sector.nodes[0] ? getStationInNode(state.sector.nodes[0]) : undefined;
  state.currentPoiId = null;
  state.shipTravel = null;
  state.localFlight = null;
  state.dockedStation = null;
  state.localPosition = anchorSt
    ? { nodeId: 0, ...getStationUndockPosition(anchorSt) }
    : { nodeId: 0, x: SYSTEM_ENTRY_X, y: SYSTEM_ENTRY_Y, headingDeg: -22 };
  state.contracts = [
    ...state.contracts.filter((c) => c.status === 'active'),
    ...generateFactionContracts(targetDepth, state.sector.seed),
  ];
  addFeed(state, `Navigated back to Sector ${targetDepth}: ${state.sector.name}.`, now);
  return {
    toast: `Returned to ${state.sector.name} (Sector ${targetDepth}).`,
    sound: 'jump',
    warpStreak: true,
    popup: null,
  };
}

// ============================================================================
// PROTOTYPE ACTIONS: WARP NAVIGATION, PLANETARY/MOON SURVEY, TRANSFERS,
// FACILITIES/ACTIVITIES, POWER NETWORK, CALENDAR & EVENT REVIEW
// ============================================================================
export function warpToSystem(state: GameState, targetNodeId: number, now = Date.now()): EngineActionOutcome {
  if (isDockedAt(state, state.currentNodeId)) {
    return { toast: 'Undock from station before engaging Warp Drive.', sound: 'warn' };
  }
  const target = state.sector.nodes.find((n) => n.id === targetNodeId);
  if (!target) return { toast: 'Destination star system not found.', sound: 'warn' };
  if (!target.revealed) {
    return { toast: 'Cannot warp into uncharted fog — discover the system with Scanner first.', sound: 'warn' };
  }
  if (!isModulePowered(state, 'warpDrive')) {
    return {
      toast: 'Warp Drive Lattice is unpowered (shed by Power Network or Reactor offline).',
      sound: 'warn',
    };
  }

  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  if (state.shipTravel && state.shipTravel.toNodeId === target.id) {
    return { toast: `Flagship already en route to ${target.name}.`, sound: 'click' };
  }
  if (!state.shipTravel && target.id === curNode.id) {
    ensureNodeSystem(target, state.sector.depth, state.sector.seed);
    return { toast: `Flagship already stationed at ${target.name}.`, sound: 'click' };
  }

  const pos = getFlagshipSectorPosition(state);
  const toX = target.x + 17;
  const toY = target.y - 14;
  const distLy = calculateDistanceLy(pos.x, pos.y, target.x, target.y);
  const specs = getWarpDriveSpecs(state);
  if (distLy > specs.maxRangeLy) {
    return {
      toast: `${target.name} is ${distLy} LY away (max warp range ${specs.maxRangeLy} LY). Upgrade Warp Drive or hop via closer systems.`,
      sound: 'warn',
    };
  }

  const chargeCost = Math.max(8, Math.round((18 + distLy * 1.6) / specs.chargeEfficiency));
  const reserveCost = Math.max(3, Math.round(INITIAL_PRICES.prototype.warpJumpReserveCost / specs.energyEfficiency));
  if (state.warpCharge < chargeCost && state.powerNetwork.reserve.current < reserveCost) {
    return {
      toast: `Warp Capacitor (${Math.floor(state.warpCharge)}%) & Reserve insufficient for ${distLy} LY jump.`,
      sound: 'warn',
    };
  }

  state.warpCharge = Math.max(0, state.warpCharge - chargeCost);
  state.powerNetwork.reserve.current = Math.max(0, Number((state.powerNetwork.reserve.current - reserveCost).toFixed(2)));
  state.currentPoiId = null;
  state.localFlight = null;
  state.dockedStation = null;

  const headingDeg = Number(((Math.atan2(toY - pos.y, toX - pos.x) * 180) / Math.PI).toFixed(1));
  const speedMult = Math.max(1, Math.min(2, shipCruiseSpeedMult(state)));
  const durationMs = Math.round(Math.max(1400, Math.min(6200, (distLy * 280) / speedMult)));

  const rerouted = Boolean(state.shipTravel);
  state.shipTravel = {
    scope: 'sector',
    fromNodeId: state.currentNodeId,
    toNodeId: target.id,
    fromX: pos.x,
    fromY: pos.y,
    toX,
    toY,
    elapsedMs: 0,
    durationMs,
    headingDeg,
  };

  const msg = rerouted
    ? `Rerouted flagship toward ${target.name} (${distLy} LY).`
    : `Launched flagship toward ${target.name} (${distLy} LY transit).`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'launch',
    warpStreak: true,
    burstColor: target.color,
    floatText: `COURSE SET → ${target.name.toUpperCase()}`,
  };
}

export function warpToNeighborSector(state: GameState, markerId: string, now = Date.now()): EngineActionOutcome {
  if (isDockedAt(state, state.currentNodeId)) {
    return { toast: 'Undock from station before engaging Warp Drive.', sound: 'warn' };
  }
  const marker = state.sector.neighborMarkers?.find((m) => m.id === markerId);
  if (!marker || !marker.discovered) {
    return { toast: 'Outer sector beacon not yet discovered.', sound: 'warn' };
  }
  if (!isModulePowered(state, 'warpDrive')) {
    return { toast: 'Warp Drive Lattice is unpowered.', sound: 'warn' };
  }
  const specs = getWarpDriveSpecs(state);
  if (marker.distanceLy > specs.maxRangeLy) {
    return {
      toast: `Sector Jump to ${marker.name} requires ${marker.distanceLy} LY range (current max ${specs.maxRangeLy} LY). Upgrade Warp Drive.`,
      sound: 'warn',
    };
  }

  const curDepth = state.sector.depth;
  state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
  state.sectorsByDepth[curDepth] = dehydrateSector(state.sector);
  const nextDepth = marker.targetDepth;
  state.unlockedSectorDepth = Math.max(state.unlockedSectorDepth, nextDepth);

  const existingNext = state.sectorsByDepth[nextDepth];
  const nextSector = existingNext
    ? hydrateSector(existingNext)
    : generateSector(nextDepth, hashSeed(`sector-${nextDepth}-${state.sector.seed}-${marker.id}`));

  state.missions = [];
  const prevSectorWatermark = nextSector.lastSimulatedSimMs ?? state.calendar.simTimeMs;
  const awaySimMs = Math.max(0, Math.min(24 * 60 * 60 * 1000, state.calendar.simTimeMs - prevSectorWatermark));
  state.sector = nextSector;
  if (awaySimMs > 0) {
    tickSectorMarkets(state, starwardMsToRealSecAt1x(awaySimMs), now);
    advanceSectorIndustry(state, awaySimMs, state.calendar.simTimeMs);
  }
  state.sector.lastSimulatedSimMs = state.calendar.simTimeMs;
  state.currentNodeId = 0;
  const anchorSt = nextSector.nodes[0] ? getStationInNode(nextSector.nodes[0]) : undefined;
  state.currentPoiId = anchorSt ? anchorSt.id : null;
  state.shipTravel = null;
  state.localFlight = null;
  state.dockedStation = null;
  state.localPosition = anchorSt
    ? { nodeId: 0, ...getStationUndockPosition(anchorSt) }
    : { nodeId: 0, x: SYSTEM_ENTRY_X, y: SYSTEM_ENTRY_Y, headingDeg: -22 };
  state.passiveScanProgress = 0;
  state.sectorsByDepth[nextDepth] = dehydrateSector(nextSector);
  state.contracts = [
    ...state.contracts.filter((c) => c.status === 'active'),
    ...generateFactionContracts(nextDepth, nextSector.seed),
  ];

  emitEvent(state, {
    severity: 'important',
    category: 'exploration',
    title: `Jumped to Sector ${nextDepth}: ${nextSector.name}`,
    detail: `Navigated ${marker.distanceLy} LY border crossing from ${marker.name} beacon.`,
    realTimeMs: now,
  });
  addFeed(state, `Warped across sector border into ${nextSector.name} (S${nextDepth}).`, now);
  return {
    toast: `Crossed sector border into ${nextSector.name} (Sector ${nextDepth})!`,
    sound: 'jump',
    warpStreak: true,
    burstColor: '#b78cff',
    popup: null,
  };
}

export function exploreCelestialBody(
  state: GameState,
  nodeId: number,
  poiId: string,
  now = Date.now(),
): EngineActionOutcome {
  const accessErr = rejectUnlessLocalPoiApproach(state, nodeId, poiId, 'survey surface targets');
  if (accessErr) return accessErr;

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId && (p.kind === 'planet' || p.kind === 'moon'));
  if (!node || !poi) return { toast: 'Celestial target not found.', sound: 'warn' };

  const alreadyCompleted =
    Boolean(poi.explored) &&
    Boolean(poi.installationsRevealed) &&
    (!poi.hasCommercialInfrastructure || Boolean(poi.commercialFacilityDiscovered));
  if (alreadyCompleted) {
    state.currentPoiId = poi.id;
    return {
      toast: `${poi.name} surface survey already complete. Dispatch probes for deeper reconnaissance.`,
      sound: 'click',
    };
  }

  const firstTime = !poi.explored;
  poi.explored = true;
  poi.installationsRevealed = true;
  revealPoiDepositsOnSurvey(poi, 'surface');
  const discoveredHub = Boolean(poi.kind === 'planet' && (poi.hasCommercialInfrastructure || poi.hub) && !poi.commercialFacilityDiscovered);
  if (poi.kind === 'planet' && (poi.hasCommercialInfrastructure || poi.hub)) {
    poi.commercialFacilityDiscovered = true;
    poi.hasCommercialInfrastructure = true;
  }
  syncPoiOwnershipAndPolicies(state.sector.depth, nodeId, poi);
  state.currentPoiId = poi.id;

  const dataGain = firstTime ? Math.max(4, poi.dataBonus) : 0;
  if (dataGain > 0) {
    state.data += dataGain;
  }

  if (firstTime) {
    ensureResearchReport(state, {
      kind: 'surface_survey',
      node,
      poi,
      title: `Surface Survey: ${poi.name}`,
      subjectName: poi.name,
    });
  }

  let storeMsg = '';
  if (firstTime) {
    const preferredSample: GoodId = poi.kind === 'moon' ? 'stardust_ore' : poi.hub ? 'water' : 'stardust_ore';
    const dep =
      findPoiDepositForResource(poi, preferredSample) ||
      poi.deposits?.find((d) => !d.depleted && d.remainingQuantity > 0);
    if (dep && !dep.depleted && dep.remainingQuantity > 0 && isValidPhysicalGoodId(dep.resourceId)) {
      const sampleGood = dep.resourceId;
      const sampleDef = getGoodDef(sampleGood);
      const shipFit = Math.floor(Math.max(0, maxCargoCapacity(state) - usedCargoWeight(state)) / sampleDef.weight);
      if (shipFit >= 1) {
        const res = consumeDepositUnits(dep, 1);
        const cargoFit = addCargoToHold(state, sampleGood, res.drawn);
        storeMsg = cargoFit > 0 ? `, +1x ${sampleDef.name} → Ship Cargo` : ', Ship Cargo Full';
      } else if (poi.hub?.outpostSettled) {
        const res = consumeDepositUnits(dep, 1);
        const outRes = addGoodToLocation(
          state,
          { kind: 'outpost', depth: state.sector.depth, nodeId, poiId },
          sampleGood,
          res.drawn,
        );
        if (outRes.added > 0) {
          storeMsg = `, +1x ${sampleDef.name} → Outpost Storage`;
        } else {
          // Return sample unit to deposit if storage had no capacity
          dep.remainingQuantity += res.drawn;
          dep.depleted = false;
          dep.surveyState = 'surveyed';
          storeMsg = ', Hold & Outpost Full';
        }
      } else {
        storeMsg = ', Ship Cargo Full';
      }
    }
  }

  const title = firstTime ? `Surveyed ${poi.name}` : `Cataloged ${poi.name} Installations`;
  const hubNote = discoveredHub && poi.hub ? ` · Revealed ${poi.hub.archetype} Market` : '';
  const rewardSummary = dataGain > 0 ? `+${dataGain} Data${storeMsg}` : 'Installations Verified';
  addFeed(state, `${title}: ${rewardSummary}${hubNote}.`, now);
  emitEvent(state, {
    severity: 'routine',
    category: 'exploration',
    title,
    detail: `${poi.kind === 'moon' ? 'Lunar' : 'Planetary'} survey complete (${rewardSummary}${hubNote}).`,
    realTimeMs: now,
  });
  return {
    toast: `${title} (${rewardSummary}${hubNote}).`,
    sound: 'success',
    burstColor: poi.color,
    floatText: dataGain > 0 ? `+${dataGain} Data` : 'SURVEYED',
  };
}

export function transferCargoBetweenLocationsAction(
  state: GameState,
  fromKey: string,
  toKey: string,
  goodId: GoodId | null,
  qty: number,
  transferAll: boolean,
  now = Date.now(),
): EngineActionOutcome {
  const fromRef = decodeLocationKey(fromKey);
  const toRef = decodeLocationKey(toKey);
  if (!fromRef || !toRef) return { toast: 'Invalid storage selection.', sound: 'warn' };

  if (transferAll) {
    const res = transferAllEligibleBetweenLocations(state, fromRef, toRef);
    if (res.totalUnitsMoved <= 0) {
      return { toast: res.skippedReason || 'Nothing eligible to transfer.', sound: 'warn' };
    }
    const msg = `Transferred ${res.totalUnitsMoved} units across ${res.itemCount} item type(s).`;
    addFeed(state, msg, now);
    return { toast: msg, sound: 'click' };
  }

  if (!goodId) return { toast: 'Select a commodity to transfer.', sound: 'warn' };
  const res = transferGoodsBetweenLocations(state, fromRef, toRef, goodId, qty);
  if (!res.ok) {
    return { toast: res.reason || 'Transfer blocked.', sound: 'warn' };
  }
  const msg = `Moved ${res.movedQty}x ${getGoodDef(goodId).name} instantly (0s transit).`;
  addFeed(state, msg, now);
  return { toast: msg, sound: 'click' };
}

export function startFacilityActivityAction(
  state: GameState,
  recipeId: string,
  nodeId: number,
  poiId: string | undefined,
  scheduleOffsetSimMs = 0,
  now = Date.now(),
): EngineActionOutcome {
  const recipe = ACTIVITY_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { toast: 'Unknown facility activity.', sound: 'warn' };

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = poiId ? node?.system?.pois.find((p) => p.id === poiId) : undefined;
  const caps: FacilityCapability[] =
    recipe.locationKind === 'outpost'
      ? poi ? getOutpostCapabilities(poi) : []
      : poi ? getStationCapabilities(poi) : ['ordinary_engineering'];
  const facilityLabel = poi?.name || `${node?.name || 'System'} Station`;

  const res = startOrScheduleActivity(state, {
    recipe,
    nodeId,
    poiId,
    facilityLabel,
    facilityCaps: caps,
    scheduleOffsetSimMs,
    nowReal: now,
  });

  if (!res.ok) {
    return { toast: res.message, sound: 'warn' };
  }
  addFeed(state, res.message, now);
  return { toast: res.message, sound: 'launch', burstColor: '#64f4df' };
}

export function cancelActivityAction(state: GameState, activityId: string, now = Date.now()): EngineActionOutcome {
  const res = cancelScheduledActivity(state, activityId, now);
  if (!res.ok) return { toast: res.message, sound: 'warn' };
  addFeed(state, res.message, now);
  return { toast: res.message, sound: 'click' };
}

export function setSimSpeedAction(state: GameState, speed: SimSpeed): EngineActionOutcome {
  state.calendar.speed = speed;
  return { toast: speed === 0 ? 'Simulation paused.' : `Simulation speed set to ${speed}×.`, sound: 'click' };
}

export function setPowerProfileAction(state: GameState, profile: PowerProfileId): EngineActionOutcome {
  setPowerProfile(state, profile);
  return { toast: `Power Profile switched to ${profile.toUpperCase()}.`, sound: 'click' };
}

export function reorderCustomPowerAction(state: GameState, moduleId: PowerModuleId, dir: -1 | 1): EngineActionOutcome {
  moveCustomPriorityModule(state, moduleId, dir);
  return { toast: 'Updated Custom Power Priority order.', sound: 'click' };
}

export function simulateReactorDamageAction(state: GameState, rawDmg: number, now = Date.now()): EngineActionOutcome {
  const res = applyReactorDamage(state, rawDmg, now);
  const msg = res.criticalShutdown
    ? `Reactor Core breached (${Math.round(state.powerNetwork.reactor.damagePct)}% damage) — SCRAMMED! Reserve holding emergency loads.`
    : `Reactor took ${res.appliedPct}% damage (${Math.round(state.powerNetwork.reactor.damagePct)}% total).`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'warn',
    ...(res.criticalShutdown ? { popup: { type: 'criticalAlerts' } } : {}),
  };
}

export function acknowledgeCriticalEventAction(state: GameState, eventId: string | 'all'): EngineActionOutcome {
  if (eventId === 'all') {
    acknowledgeAllCriticalAndResume(state);
    return { toast: 'All critical alerts acknowledged — simulation resumed.', sound: 'success', popup: null };
  }
  acknowledgeEvent(state, eventId);
  const rem = getUnacknowledgedCriticalEvents(state).length;
  return {
    toast: rem === 0 ? 'Alert acknowledged — simulation resumed.' : `Alert acknowledged (${rem} critical remaining).`,
    sound: 'click',
    ...(rem === 0 ? { popup: null } : {}),
  };
}

export function triggerSampleEventsAction(state: GameState, now = Date.now()): EngineActionOutcome {
  triggerSampleEventsForInspection(state, now);
  return {
    toast: 'Triggered Routine, Important, and Critical sample events.',
    sound: 'warn',
    popup: { type: 'criticalAlerts' },
  };
}

export function setOfflineBehaviorAction(state: GameState, behavior: 'execute' | 'wait'): EngineActionOutcome {
  state.calendar.offlineScheduledBehavior = behavior;
  return {
    toast: `Offline Scheduled Starts: ${behavior === 'execute' ? 'Execute Automatically' : 'Wait for Confirmation'}.`,
    sound: 'click',
  };
}

export function toggleActivityNotificationPrefAction(
  state: GameState,
  kind: keyof GameState['calendar']['notificationPrefs'],
): EngineActionOutcome {
  state.calendar.notificationPrefs[kind] = !state.calendar.notificationPrefs[kind];
  return { toast: `Updated ${kind} offline notification preference.`, sound: 'click' };
}

export function dismissOfflineSummaryAction(state: GameState): EngineActionOutcome {
  state.pendingOfflineSummary = null;
  return { popup: null, sound: 'click' };
}

export function startFacilityProductionJobAction(
  state: GameState,
  nodeId: number,
  poiId: string,
  facilityId: string,
  recipeId: string,
  now = Date.now(),
): EngineActionOutcome {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi) return { toast: 'Target location not found.', sound: 'warn' };

  const accessErr =
    poi.kind === 'base'
      ? rejectUnlessDockedAtStation(state, nodeId, poiId, 'manage station facilities')
      : rejectUnlessLocalPoiApproach(state, nodeId, poiId, 'operate planetary facilities');
  if (accessErr) return accessErr;

  const res = startProductionJob(poi, facilityId, recipeId, state.calendar.simTimeMs, { requirePlayerControl: true });
  if (!res.ok) {
    return { toast: res.reason || 'Could not start facility production.', sound: 'warn' };
  }
  const recipe = getProductionRecipe(recipeId);
  const msg = `Started ${recipe?.title || recipeId} at ${poi.name}.`;
  addFeed(state, msg, now);
  return { toast: msg, sound: 'launch', burstColor: '#64f4df' };
}

export function toggleFacilityAction(
  state: GameState,
  nodeId: number,
  poiId: string,
  facilityId: string,
  enabled?: boolean,
  now = Date.now(),
): EngineActionOutcome {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi) return { toast: 'Target location not found.', sound: 'warn' };

  const accessErr =
    poi.kind === 'base'
      ? rejectUnlessDockedAtStation(state, nodeId, poiId, 'control station facilities')
      : rejectUnlessLocalPoiApproach(state, nodeId, poiId, 'control surface facilities');
  if (accessErr) return accessErr;

  const res = toggleFacilityEnabled(poi, facilityId, enabled);
  if (!res.ok) return { toast: res.reason || 'Facility toggle rejected.', sound: 'warn' };
  const msg = `${res.enabled ? 'Enabled' : 'Disabled'} facility at ${poi.name}.`;
  addFeed(state, msg, now);
  return { toast: msg, sound: 'click' };
}

export function sellResearchReportAction(
  state: GameState,
  reportId: string,
  nodeId: number,
  poiId: string,
  now = Date.now(),
): EngineActionOutcome {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi) return { toast: 'Buyer location not found.', sound: 'warn' };

  const accessErr =
    poi.kind === 'base'
      ? rejectUnlessDockedAtStation(state, nodeId, poiId, 'sell research reports')
      : rejectUnlessLocalPoiApproach(state, nodeId, poiId, 'access archive buyer');
  if (accessErr) return accessErr;

  const buyer = getResearchReportBuyerAtPoi(state, nodeId, poiId);
  if (!buyer.eligible) {
    return { toast: buyer.reason || 'No research archive buyer at this location.', sound: 'warn' };
  }

  const res = sellResearchReport(state, reportId, nodeId, poiId);
  if (!res.ok) {
    return { toast: res.reason || 'Report sale failed.', sound: 'warn' };
  }
  const msg = `Sold "${res.report?.title}" to ${buyer.buyerLabel} (+${formatNum(res.valueCr)} CR).`;
  addFeed(state, msg, now);
  return {
    toast: msg,
    sound: 'success',
    burstColor: '#9ec5ff',
    floatText: `+${formatNum(res.valueCr)} CR`,
  };
}

export { formatStarwardClock };
