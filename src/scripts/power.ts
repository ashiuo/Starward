import { emitEvent } from './events';
import { INITIAL_PRICES } from './initialPrices';
import type {
  GameState,
  PowerModuleId,
  PowerNetworkState,
  PowerProfileId,
} from './types';

export interface PowerModuleMeta {
  id: PowerModuleId;
  name: string;
  baseDemandMw: number;
  criticalIfUnpowered: boolean;
  summary: string;
}

export const POWER_MODULES: Record<PowerModuleId, PowerModuleMeta> = {
  lifeSupport: {
    id: 'lifeSupport',
    name: 'Life Support & O₂',
    baseDemandMw: 3,
    criticalIfUnpowered: true,
    summary: 'Crew survivability & bridge environmental regulation',
  },
  shields: {
    id: 'shields',
    name: 'Deflector Shields',
    baseDemandMw: 4,
    criticalIfUnpowered: false,
    summary: 'Hull mitigation against hazards and raider fire',
  },
  engines: {
    id: 'engines',
    name: 'Helios Sublight Drive',
    baseDemandMw: 4,
    criticalIfUnpowered: false,
    summary: 'Sublight propulsion & passive orbital credit throughput',
  },
  scanner: {
    id: 'scanner',
    name: 'Sensor & Scanner Array',
    baseDemandMw: 3,
    criticalIfUnpowered: false,
    summary: 'Passive & active system detection across the sector',
  },
  warpDrive: {
    id: 'warpDrive',
    name: 'Warp Drive Lattice',
    baseDemandMw: 3,
    criticalIfUnpowered: false,
    summary: 'Inter-system & inter-sector jump capability',
  },
  weapons: {
    id: 'weapons',
    name: 'Defense Hardpoints',
    baseDemandMw: 3,
    criticalIfUnpowered: false,
    summary: 'Point-defense & tactical patrol deterrence',
  },
  cargo: {
    id: 'cargo',
    name: 'Cargo Hold & Crane Systems',
    baseDemandMw: 2,
    criticalIfUnpowered: false,
    summary: 'Pressurized bay handling & mineral belt tractor draw',
  },
};

export const POWER_MODULE_IDS: PowerModuleId[] = [
  'lifeSupport',
  'shields',
  'engines',
  'scanner',
  'warpDrive',
  'weapons',
  'cargo',
];

export const POWER_PROFILES: Record<Exclude<PowerProfileId, 'custom'>, { label: string; desc: string; order: PowerModuleId[] }> = {
  balanced: {
    label: 'Balanced',
    desc: 'Keeps Life Support, Shields, Engines & Scanners ahead of Weapons and Cargo cranes.',
    order: ['lifeSupport', 'shields', 'engines', 'scanner', 'warpDrive', 'weapons', 'cargo'],
  },
  combat: {
    label: 'Combat',
    desc: 'Locks Shields and Weapons near top priority ahead of Engines and Scanners.',
    order: ['lifeSupport', 'shields', 'weapons', 'engines', 'warpDrive', 'scanner', 'cargo'],
  },
  exploration: {
    label: 'Exploration',
    desc: 'Prioritizes Scanners, Warp Drive & Engines for deep-basin charting.',
    order: ['lifeSupport', 'scanner', 'warpDrive', 'engines', 'shields', 'cargo', 'weapons'],
  },
  emergency: {
    label: 'Emergency',
    desc: 'Strict Life Support & Escape Drive survival order; sheds auxiliary loads early.',
    order: ['lifeSupport', 'engines', 'warpDrive', 'shields', 'scanner', 'weapons', 'cargo'],
  },
};

export function createDefaultPowerNetwork(): PowerNetworkState {
  return {
    reactor: {
      outputLevel: 1,
      efficiencyLevel: 1,
      reliabilityLevel: 1,
      damagePct: 0,
      offlineReason: 'none',
      offlineActivityId: null,
    },
    distributor: {
      deliveryLevel: 1,
    },
    reserve: {
      current: INITIAL_PRICES.prototype.reserveBaseCapacityMwSec,
      capacityLevel: 1,
    },
    activeProfile: 'balanced',
    customPriority: [...POWER_PROFILES.balanced.order],
  };
}

export function getProfilePriorityOrder(net: PowerNetworkState): PowerModuleId[] {
  if (net.activeProfile === 'custom' && Array.isArray(net.customPriority) && net.customPriority.length === POWER_MODULE_IDS.length) {
    return net.customPriority;
  }
  const preset = net.activeProfile === 'custom' ? POWER_PROFILES.balanced : POWER_PROFILES[net.activeProfile];
  return preset.order;
}

export function getReactorMaxOutputMw(net: PowerNetworkState): number {
  return (
    INITIAL_PRICES.prototype.reactorBaseOutputMw +
    (Math.max(1, net.reactor.outputLevel) - 1) * INITIAL_PRICES.prototype.reactorOutputPerLevelMw
  );
}

export function getReactorEffectiveOutputMw(net: PowerNetworkState): number {
  if (net.reactor.offlineReason !== 'none') return 0;
  const maxOut = getReactorMaxOutputMw(net);
  if (net.reactor.damagePct >= INITIAL_PRICES.prototype.reactorCriticalDamagePct) return 0;
  const damageFactor = Math.max(0.15, 1 - net.reactor.damagePct / 100);
  return Number((maxOut * damageFactor).toFixed(1));
}

export function getDistributorCapacityMw(net: PowerNetworkState): number {
  return (
    INITIAL_PRICES.prototype.distributorBaseCapMw +
    (Math.max(1, net.distributor.deliveryLevel) - 1) * INITIAL_PRICES.prototype.distributorCapPerLevelMw
  );
}

export function getReserveCapacityMwSec(net: PowerNetworkState): number {
  return (
    INITIAL_PRICES.prototype.reserveBaseCapacityMwSec +
    (Math.max(1, net.reserve.capacityLevel) - 1) * INITIAL_PRICES.prototype.reservePerLevelMwSec
  );
}

export function getModuleDemandMw(state: GameState, id: PowerModuleId): number {
  const base = POWER_MODULES[id].baseDemandMw;
  switch (id) {
    case 'engines':
      return base + Math.max(0, state.ship.driveLevel - 1);
    case 'scanner':
      return base + Math.max(0, state.ship.scannerLevel - 1) + Math.max(0, (state.ship.scannerPowerLevel ?? 1) - 1);
    case 'warpDrive':
      return base + Math.max(0, (state.ship.warpRangeLevel ?? 1) - 1);
    case 'weapons':
      return base + Math.max(0, state.ship.hardpointLevel - 1);
    case 'cargo':
      return base + Math.floor(Math.max(0, state.ship.cargoLevel - 1) / 2);
    default:
      return base;
  }
}

export interface ModulePowerAllocation {
  id: PowerModuleId;
  name: string;
  priorityRank: number;
  demandMw: number;
  powered: boolean;
  shutdownReason: string | null;
}

export type PowerBottleneckKind = 'none' | 'reactor_offline' | 'reactor_damaged' | 'generation' | 'distributor' | 'reserve_empty';

export interface PowerNetworkSnapshot {
  reactorMaxMw: number;
  reactorEffectiveMw: number;
  distributorCapMw: number;
  reserveCurrent: number;
  reserveMax: number;
  reserveNetRateMw: number;
  totalDemandMw: number;
  deliveredMw: number;
  bottleneck: PowerBottleneckKind;
  bottleneckSummary: string;
  allocations: ModulePowerAllocation[];
  activeModules: PowerModuleId[];
  shedModules: ModulePowerAllocation[];
}

export function evaluatePowerNetwork(state: GameState): PowerNetworkSnapshot {
  const net = state.powerNetwork;
  const order = getProfilePriorityOrder(net);
  const reactorMaxMw = getReactorMaxOutputMw(net);
  const reactorEffectiveMw = getReactorEffectiveOutputMw(net);
  const distributorCapMw = getDistributorCapacityMw(net);
  const reserveMax = getReserveCapacityMwSec(net);
  const reserveCurrent = Math.max(0, Math.min(reserveMax, net.reserve.current));

  const efficiencyMult = 1 / (1 + Math.max(0, net.reactor.efficiencyLevel - 1) * 0.12);

  let totalDemandMw = 0;
  const orderedWithDemand = order.map((id, idx) => {
    const demandMw = getModuleDemandMw(state, id);
    totalDemandMw += demandMw;
    return { id, priorityRank: idx + 1, demandMw };
  });

  // Maximum deliverable power at this instant:
  // If reserve has charge, reserve can temporarily bridge generation deficit up to distributor capacity!
  // Once reserve hits 0, available supply is strictly limited by reactorEffectiveMw AND distributorCapMw.
  const canUseReserve = reserveCurrent > 0.25;
  const instantPowerCeiling = canUseReserve ? distributorCapMw : Math.min(reactorEffectiveMw, distributorCapMw);

  let usedMw = 0;
  let busExhausted = false;
  const allocations: ModulePowerAllocation[] = [];
  const activeModules: PowerModuleId[] = [];
  const shedModules: ModulePowerAllocation[] = [];

  for (const item of orderedWithDemand) {
    const meta = POWER_MODULES[item.id];
    if (!busExhausted && usedMw + item.demandMw <= instantPowerCeiling + 1e-6) {
      usedMw += item.demandMw;
      const alloc: ModulePowerAllocation = {
        id: item.id,
        name: meta.name,
        priorityRank: item.priorityRank,
        demandMw: item.demandMw,
        powered: true,
        shutdownReason: null,
      };
      allocations.push(alloc);
      activeModules.push(item.id);
    } else {
      busExhausted = true;
      let reason: string;
      if (net.reactor.offlineReason === 'upgrading' && !canUseReserve) {
        reason = 'Shed — Reactor offline for upgrade and Reserve depleted';
      } else if (net.reactor.offlineReason === 'critical_damage' && !canUseReserve) {
        reason = 'Shed — Reactor critical damage shutdown and Reserve depleted';
      } else if (distributorCapMw < totalDemandMw && (canUseReserve || reactorEffectiveMw >= distributorCapMw)) {
        reason = `Shed — Exceeds ${distributorCapMw} MW Distributor bus limit (${net.activeProfile} priority #${item.priorityRank})`;
      } else if (reactorEffectiveMw < usedMw + item.demandMw && !canUseReserve) {
        reason =
          net.reactor.damagePct > 0
            ? `Shed — Reactor damaged (${Math.round(net.reactor.damagePct)}%) & Reserve empty`
            : `Shed — Exceeds ${reactorEffectiveMw} MW Reactor output & Reserve empty`;
      } else {
        reason = `Shed — Insufficient distribution capacity (${instantPowerCeiling.toFixed(1)} MW ceiling)`;
      }
      const alloc: ModulePowerAllocation = {
        id: item.id,
        name: meta.name,
        priorityRank: item.priorityRank,
        demandMw: item.demandMw,
        powered: false,
        shutdownReason: reason,
      };
      allocations.push(alloc);
      shedModules.push(alloc);
    }
  }

  // Reserve net flow:
  // If reactorEffectiveMw > usedMw -> charges reserve (even faster with efficiency).
  // If reactorEffectiveMw < usedMw -> drains reserve proportional to deficit * efficiencyMult.
  const rawBalance = reactorEffectiveMw - usedMw;
  const reserveNetRateMw = rawBalance < 0 ? rawBalance * efficiencyMult : rawBalance;

  let bottleneck: PowerBottleneckKind = 'none';
  let bottleneckSummary = `Nominal — ${usedMw}/${distributorCapMw} MW distributed (${reactorEffectiveMw} MW reactor)`;

  if (net.reactor.offlineReason === 'upgrading') {
    bottleneck = 'reactor_offline';
    bottleneckSummary = `Reactor offline during modular upgrade — running on Reserve (${Math.round(reserveCurrent)}/${reserveMax} MWs)`;
  } else if (net.reactor.offlineReason === 'critical_damage') {
    bottleneck = 'reactor_offline';
    bottleneckSummary = `CRITICAL: Reactor offline (${Math.round(net.reactor.damagePct)}% damage) — Reserve supporting priority systems until repaired`;
  } else if (shedModules.length > 0 && distributorCapMw < totalDemandMw && reactorEffectiveMw >= distributorCapMw) {
    bottleneck = 'distributor';
    bottleneckSummary = `Distributor Bottleneck: Bus capped at ${distributorCapMw} MW (Reactor has ${reactorEffectiveMw} MW available)`;
  } else if (!canUseReserve && reactorEffectiveMw < totalDemandMw) {
    bottleneck = net.reactor.damagePct > 0 ? 'reactor_damaged' : 'reserve_empty';
    bottleneckSummary =
      net.reactor.damagePct > 0
        ? `Reactor Degraded (${Math.round(net.reactor.damagePct)}% dmg) & Reserve empty — ${shedModules.length} module(s) shed`
        : `Generation Deficit & Reserve empty — ${shedModules.length} module(s) shed by ${net.activeProfile} profile`;
  } else if (net.reactor.damagePct > 0) {
    bottleneck = 'reactor_damaged';
    bottleneckSummary = `Reactor Damaged (${Math.round(net.reactor.damagePct)}%): producing ${reactorEffectiveMw}/${reactorMaxMw} MW`;
  } else if (reactorEffectiveMw < usedMw) {
    bottleneck = 'generation';
    bottleneckSummary = `Generation Deficit (${reactorEffectiveMw} MW vs ${usedMw} MW draw) — draining Reserve (${reserveNetRateMw.toFixed(1)} MW/s)`;
  } else if (distributorCapMw < totalDemandMw) {
    bottleneck = 'distributor';
    bottleneckSummary = `Distributor Bottleneck: ${distributorCapMw} MW bus limit below ${totalDemandMw} MW total module demand`;
  }

  return {
    reactorMaxMw,
    reactorEffectiveMw,
    distributorCapMw,
    reserveCurrent,
    reserveMax,
    reserveNetRateMw: Number(reserveNetRateMw.toFixed(2)),
    totalDemandMw,
    deliveredMw: usedMw,
    bottleneck,
    bottleneckSummary,
    allocations,
    activeModules,
    shedModules,
  };
}

export function isModulePowered(state: GameState, id: PowerModuleId): boolean {
  const snap = evaluatePowerNetwork(state);
  return snap.activeModules.includes(id);
}

export function tickPowerNetwork(state: GameState, simDeltaSec: number, realNow: number): void {
  if (simDeltaSec <= 0) return;
  const net = state.powerNetwork;
  const snap = evaluatePowerNetwork(state);
  const reserveMax = snap.reserveMax;

  // Scale reserve integration smoothly so 1 Starward minute (~0.9s real) doesn't drain huge reserve instantaneously:
  // Treat 1 unit of MWs as 1 real-equivalent second of sustained draw (approx simDeltaSec / 12) so players can observe reserve draining over cycles!
  const effectiveDrainSec = Math.min(3600, simDeltaSec * 0.08);
  const nextReserve = Math.max(0, Math.min(reserveMax, net.reserve.current + snap.reserveNetRateMw * effectiveDrainSec));
  net.reserve.current = Number(nextReserve.toFixed(2));

  // Re-evaluate after updating reserve to check shed transitions & contextual severity alerts
  const post = evaluatePowerNetwork(state);
  const lifeSupportAlloc = post.allocations.find((a) => a.id === 'lifeSupport');
  const lifeThreatened = Boolean(lifeSupportAlloc && !lifeSupportAlloc.powered);
  const shedIds = post.shedModules.map((m) => m.id).join(',');
  const alertKey = `${net.reactor.offlineReason}|${lifeThreatened ? 'LIFE' : 'OK'}|${shedIds}`;

  if (alertKey !== net.lastAlertKey) {
    const prevWasHealthy = !net.lastAlertKey || net.lastAlertKey.endsWith('|');
    net.lastAlertKey = alertKey;

    if (lifeThreatened) {
      emitEvent(state, {
        severity: 'critical',
        category: 'power',
        title: 'Critical Power Failure: Life Support Offline',
        detail: lifeSupportAlloc?.shutdownReason || 'Life Support lost power due to empty Reserve / Reactor loss.',
        realTimeMs: realNow,
        urgency: 100,
      });
    } else if (post.shedModules.length > 0 && prevWasHealthy) {
      emitEvent(state, {
        severity: 'important',
        category: 'power',
        title: `Load Shedding Active (${post.shedModules.map((m) => m.name).join(', ')})`,
        detail: post.bottleneckSummary,
        realTimeMs: realNow,
        urgency: 55,
      });
    } else if (post.shedModules.length === 0 && !prevWasHealthy) {
      emitEvent(state, {
        severity: 'routine',
        category: 'power',
        title: 'Ship Power Restored',
        detail: 'All priority ship modules reactivated under the active power profile.',
        realTimeMs: realNow,
      });
    }
  }
}

export function applyReactorDamage(state: GameState, rawDamagePct: number, realNow = Date.now()): {
  appliedPct: number;
  criticalShutdown: boolean;
} {
  const net = state.powerNetwork;
  // Reliability mitigates accidental damage per level
  const relResist = 1 / (1 + Math.max(0, net.reactor.reliabilityLevel - 1) * 0.16);
  const applied = Math.max(0, Math.round(rawDamagePct * relResist));
  net.reactor.damagePct = Math.min(100, net.reactor.damagePct + applied);

  if (net.reactor.damagePct >= INITIAL_PRICES.prototype.reactorCriticalDamagePct) {
    net.reactor.offlineReason = 'critical_damage';
    emitEvent(state, {
      severity: 'critical',
      category: 'power',
      title: `Reactor Critical Shutdown (${Math.round(net.reactor.damagePct)}% Damage)`,
      detail: 'Core integrity breached. Reactor automatically scrammed; ship is running on Reserve until repaired.',
      realTimeMs: realNow,
      urgency: 98,
    });
    return { appliedPct: applied, criticalShutdown: true };
  }

  if (applied > 0) {
    emitEvent(state, {
      severity: net.reactor.damagePct >= 50 ? 'important' : 'routine',
      category: 'power',
      title: `Reactor Damaged (${Math.round(net.reactor.damagePct)}% Total)`,
      detail: `Production reduced to ${getReactorEffectiveOutputMw(net)}/${getReactorMaxOutputMw(net)} MW.`,
      realTimeMs: realNow,
      urgency: 60,
    });
  }
  return { appliedPct: applied, criticalShutdown: false };
}

export function setPowerProfile(state: GameState, profile: PowerProfileId): void {
  state.powerNetwork.activeProfile = profile;
}

export function moveCustomPriorityModule(state: GameState, moduleId: PowerModuleId, dir: -1 | 1): void {
  const arr = [...getProfilePriorityOrder(state.powerNetwork)];
  const idx = arr.indexOf(moduleId);
  if (idx < 0) return;
  const swapIdx = idx + dir;
  if (swapIdx < 0 || swapIdx >= arr.length) return;
  [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
  state.powerNetwork.customPriority = arr;
  state.powerNetwork.activeProfile = 'custom';
}
