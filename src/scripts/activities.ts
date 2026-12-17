import { STARWARD_HOUR_MS, formatStarwardClock } from './calendar';
import { emitEvent } from './events';
import type { GoodId } from './goods';
import { getGoodDef } from './goods';
import { addGoodToLocation, getAvailableQtyAtLocation, getLocationInventoryView } from './logistics';
import { getReserveCapacityMwSec } from './power';
import { isDockedAt, isWithinApproachRange } from './state';
import type {
  ActivityKind,
  FacilityCapability,
  GameState,
  SystemPoi,
  TimedActivity,
} from './types';

export interface ActivityRecipe {
  id: string;
  kind: ActivityKind;
  locationKind: 'ship' | 'station' | 'outpost';
  title: string;
  description: string;
  requiredCapabilities: FacilityCapability[];
  materials: Partial<Record<GoodId, number>>;
  creditsCost: number;
  dataCost?: number;
  durationSimMs: number;
  prereqDesc?: string;
  checkPrereq?: (state: GameState, targetPoi?: SystemPoi) => { ok: boolean; reason?: string };
}

export const CAPABILITY_LABELS: Record<FacilityCapability, string> = {
  ordinary_engineering: 'Ordinary Engineering Bay',
  advanced_engineering: 'Advanced Engineering Drydock',
  research_lab: 'Science Research Lab',
  refinery: 'Ore Refinery',
  outpost_fab: 'Outpost Fabricator',
};

export function getStationCapabilities(poi: SystemPoi): FacilityCapability[] {
  const st = poi.station;
  if (!st) return [];
  const caps = new Set<FacilityCapability>(
    st.capabilities && st.capabilities.length > 0 ? st.capabilities : ['ordinary_engineering'],
  );
  if (st.specialty === 'Research' || st.level >= 2) {
    caps.add('advanced_engineering');
    caps.add('research_lab');
  }
  if (st.specialty === 'Mining' || st.specialty === 'Refinery') {
    caps.add('refinery');
  }
  return [...caps];
}

export function getOutpostCapabilities(poi: SystemPoi): FacilityCapability[] {
  const hub = poi.hub;
  if (!hub?.outpostSettled) return [];
  if (hub.outpostCapabilities && hub.outpostCapabilities.length > 0) return hub.outpostCapabilities;
  const caps: FacilityCapability[] = ['outpost_fab'];
  if (hub.outpostLevel >= 2 || hub.archetype === 'Industrial') caps.push('refinery');
  if (hub.archetype === 'Research') caps.push('research_lab');
  return caps;
}

export const ACTIVITY_RECIPES: ActivityRecipe[] = [
  {
    id: 'ship_reactor_repair',
    kind: 'repair',
    locationKind: 'ship',
    title: 'Reactor Core Repair',
    description: 'Restores damaged Reactor shielding & coils back to 0% damage and auto-restarts an offline core.',
    requiredCapabilities: ['ordinary_engineering'],
    materials: { ferronium: 1 },
    creditsCost: 45,
    durationSimMs: 2 * STARWARD_HOUR_MS,
    prereqDesc: 'Reactor must have >0% damage',
    checkPrereq: (state) =>
      state.powerNetwork.reactor.damagePct > 0
        ? { ok: true }
        : { ok: false, reason: 'Reactor is already at 100% integrity.' },
  },
  {
    id: 'ship_reactor_output',
    kind: 'upgrade',
    locationKind: 'ship',
    title: 'Upgrade Reactor Output Core',
    description: '+7 MW reactor generation capacity. Takes reactor offline during installation (Reserve powers ship).',
    requiredCapabilities: ['ordinary_engineering'],
    materials: { ferronium: 2 },
    creditsCost: 110,
    durationSimMs: 4 * STARWARD_HOUR_MS,
    prereqDesc: 'Reactor online & below Mk.5',
    checkPrereq: (state) =>
      state.powerNetwork.reactor.offlineReason === 'upgrading'
        ? { ok: false, reason: 'Reactor upgrade already in progress.' }
        : state.powerNetwork.reactor.outputLevel >= 5
          ? { ok: false, reason: 'Reactor Output Core is at prototype maximum Mk.5.' }
          : { ok: true },
  },
  {
    id: 'ship_reactor_efficiency',
    kind: 'upgrade',
    locationKind: 'ship',
    title: 'Upgrade Reactor Efficiency Coils',
    description: 'Reduces Reserve drain during deficits. Requires Advanced Engineering; Reactor goes offline during work.',
    requiredCapabilities: ['advanced_engineering'],
    materials: { ferronium: 2, sparklight: 1 },
    creditsCost: 165,
    dataCost: 10,
    durationSimMs: 5 * STARWARD_HOUR_MS,
    prereqDesc: 'Requires Reactor Output Mk.2+ & Advanced Engineering',
    checkPrereq: (state) =>
      state.powerNetwork.reactor.outputLevel < 2
        ? { ok: false, reason: 'Requires Reactor Output Core Mk.2 first.' }
        : state.powerNetwork.reactor.offlineReason === 'upgrading'
          ? { ok: false, reason: 'Reactor upgrade already in progress.' }
          : { ok: true },
  },
  {
    id: 'ship_distributor_up',
    kind: 'upgrade',
    locationKind: 'ship',
    title: 'Upgrade Power Distributor Bus',
    description: '+8 MW simultaneous power delivery capacity across ship modules.',
    requiredCapabilities: ['ordinary_engineering'],
    materials: { ferronium: 1 },
    creditsCost: 95,
    durationSimMs: 3 * STARWARD_HOUR_MS,
  },
  {
    id: 'ship_reserve_up',
    kind: 'upgrade',
    locationKind: 'ship',
    title: 'Expand Reserve Capacitor Bank',
    description: '+55 MWs battery reserve storage to sustain modules when Reactor is stressed or offline.',
    requiredCapabilities: ['ordinary_engineering'],
    materials: { stardust_ore: 2 },
    creditsCost: 80,
    durationSimMs: 2.5 * STARWARD_HOUR_MS,
  },
  {
    id: 'ship_warp_range_up',
    kind: 'upgrade',
    locationKind: 'ship',
    title: 'Calibrate Warp Drive Matrix',
    description: '+3.8 LY maximum jump range per warp pulse and improved jump charge efficiency.',
    requiredCapabilities: ['ordinary_engineering'],
    materials: { ferronium: 1, stardust_ore: 2 },
    creditsCost: 120,
    dataCost: 8,
    durationSimMs: 4 * STARWARD_HOUR_MS,
  },
  {
    id: 'ship_scanner_array_up',
    kind: 'upgrade',
    locationKind: 'ship',
    title: 'Deep-Basin Scanner Overhaul',
    description: '+3.5 LY Scanner Range and +35 Scanner Power (faster passive scan & multi-system sweeps).',
    requiredCapabilities: ['research_lab'],
    materials: { sparklight: 1 },
    creditsCost: 135,
    dataCost: 12,
    durationSimMs: 4.5 * STARWARD_HOUR_MS,
    prereqDesc: 'Requires Research Lab facility',
  },
  {
    id: 'ship_cargo_mod_up',
    kind: 'upgrade',
    locationKind: 'ship',
    title: 'Install Flagship Cargo Module',
    description: '+14 General-purpose cargo storage units.',
    requiredCapabilities: ['ordinary_engineering'],
    materials: { ferronium: 1 },
    creditsCost: 85,
    durationSimMs: 3 * STARWARD_HOUR_MS,
  },
  {
    id: 'outpost_cargo_module',
    kind: 'outpost_build',
    locationKind: 'outpost',
    title: 'Build Outpost Cargo Module',
    description: '+16 local Outpost storage capacity units (uses local Outpost inventory first, or Ship cargo).',
    requiredCapabilities: ['outpost_fab'],
    materials: { ferronium: 1 },
    creditsCost: 90,
    durationSimMs: 3.5 * STARWARD_HOUR_MS,
  },
  {
    id: 'outpost_process_ore',
    kind: 'processing',
    locationKind: 'outpost',
    title: 'Smelt Stardust Ore into Ferronium',
    description: 'Local processing activity: turns 2x Stardust Ore in Outpost storage into 1x Ferronium.',
    requiredCapabilities: ['outpost_fab'],
    materials: { stardust_ore: 2 },
    creditsCost: 25,
    durationSimMs: 2 * STARWARD_HOUR_MS,
  },
  {
    id: 'research_telemetry_pack',
    kind: 'research',
    locationKind: 'station',
    title: 'Compile Sector Telemetry Dossier',
    description: 'Research activity generating +24 Research Data from system telemetry samples.',
    requiredCapabilities: ['research_lab'],
    materials: { stardust_ore: 1 },
    creditsCost: 50,
    durationSimMs: 3 * STARWARD_HOUR_MS,
  },
];

export interface RecipeEligibility {
  recipe: ActivityRecipe;
  canStartNow: boolean;
  canScheduleFuture: boolean;
  missingReasons: string[];
  materialSourceLabel: string;
}

export function evaluateRecipeEligibility(
  state: GameState,
  recipe: ActivityRecipe,
  facilityPoi?: SystemPoi,
  facilityCaps: FacilityCapability[] = [],
  atCurrentSystem = true,
  targetNodeId = state.currentNodeId,
): RecipeEligibility {
  const missingReasons: string[] = [];

  if (!atCurrentSystem || state.shipTravel || state.currentNodeId !== targetNodeId) {
    missingReasons.push('Ship must be stationed in the target system.');
  } else if (recipe.locationKind === 'station') {
    if (state.localFlight) {
      missingReasons.push('Complete local flight and dock first.');
    } else if (!facilityPoi || !isDockedAt(state, targetNodeId, facilityPoi.id)) {
      missingReasons.push(`Must be docked at ${facilityPoi?.name || 'station'} to start station operations.`);
    }
  } else if (recipe.locationKind === 'outpost') {
    if (isDockedAt(state, targetNodeId)) {
      missingReasons.push('Undock from station and fly to outpost first.');
    } else if (state.localFlight) {
      missingReasons.push('Complete local flight into outpost approach range.');
    } else if (!facilityPoi || !isWithinApproachRange(state, targetNodeId, facilityPoi.id)) {
      missingReasons.push(`Fly within approach range of ${facilityPoi?.name || 'outpost'} first.`);
    }
  } else if (
    recipe.locationKind === 'ship' &&
    recipe.requiredCapabilities.some((cap) => cap === 'research_lab' || cap === 'advanced_engineering')
  ) {
    if (state.localFlight || !facilityPoi || !isDockedAt(state, targetNodeId, facilityPoi.id)) {
      missingReasons.push(`Dock at ${facilityPoi?.name || 'an equipped station'} to use its lab or advanced drydock.`);
    }
  }

  for (const cap of recipe.requiredCapabilities) {
    if (!facilityCaps.includes(cap)) {
      missingReasons.push(`Requires ${CAPABILITY_LABELS[cap]} (this facility lacks it).`);
    }
  }

  if (recipe.checkPrereq) {
    const pq = recipe.checkPrereq(state, facilityPoi);
    if (!pq.ok && pq.reason) missingReasons.push(pq.reason);
  }

  // Physical material rule:
  // - Ship upgrades MUST draw from Ship Cargo (never station warehouse directly!).
  // - Outpost activities draw from Outpost local storage.
  // - Station activities draw from Station storage.
  const locRef =
    recipe.locationKind === 'ship'
      ? ({ kind: 'ship' } as const)
      : recipe.locationKind === 'outpost' && facilityPoi
        ? ({ kind: 'outpost', depth: state.sector.depth, nodeId: targetNodeId, poiId: facilityPoi.id } as const)
        : facilityPoi
          ? ({ kind: 'station', depth: state.sector.depth, nodeId: targetNodeId, poiId: facilityPoi.id } as const)
          : ({ kind: 'ship' } as const);

  const view = getLocationInventoryView(state, locRef);
  const materialSourceLabel = view?.label || 'Ship Cargo';

  for (const [gid, qty] of Object.entries(recipe.materials) as Array<[GoodId, number]>) {
    const avail = view ? getAvailableQtyAtLocation(view, gid) : 0;
    if (avail < qty) {
      const def = getGoodDef(gid);
      let hint = `Need ${qty}x ${def.name} in ${materialSourceLabel} (have ${avail} free).`;
      if (recipe.locationKind === 'ship' && facilityPoi?.station?.warehouse?.[gid]) {
        hint += ` Transfer from Station Storage to Ship Cargo first.`;
      }
      missingReasons.push(hint);
    }
  }

  if (recipe.id === 'outpost_process_ore' && view) {
    const inputWeight = (recipe.materials.stardust_ore || 0) * getGoodDef('stardust_ore').weight;
    const outputWeight = getGoodDef('ferronium').weight;
    const netAfter = view.usedCapacity - inputWeight + outputWeight;
    if (netAfter > view.maxCapacity) {
      missingReasons.push('Outpost storage lacks capacity for smelted Ferronium output.');
    }
  }

  const canScheduleFuture = missingReasons.length === 0;

  if (state.credits < recipe.creditsCost) {
    missingReasons.push(`Need ${recipe.creditsCost} CR (charged when activity starts).`);
  }
  if ((recipe.dataCost || 0) > 0 && state.data < (recipe.dataCost || 0)) {
    missingReasons.push(`Need ${recipe.dataCost} Research Data.`);
  }

  return {
    recipe,
    canStartNow: missingReasons.length === 0,
    canScheduleFuture,
    missingReasons,
    materialSourceLabel,
  };
}

function getReservedPoolForLocation(state: GameState, act: TimedActivity): Partial<Record<GoodId, number>> | null {
  if (act.locationKind === 'ship') {
    if (!state.shipReservedCargo) state.shipReservedCargo = {};
    return state.shipReservedCargo;
  }
  const node = state.sector.nodes.find((n) => n.id === act.facilityNodeId);
  const poi = node?.system?.pois.find((p) => p.id === act.facilityPoiId);
  if (act.locationKind === 'outpost' && poi?.hub) {
    if (!poi.hub.outpostReserved) poi.hub.outpostReserved = {};
    return poi.hub.outpostReserved;
  }
  if (act.locationKind === 'station' && poi?.station) {
    if (!poi.station.reservedCargo) poi.station.reservedCargo = {};
    return poi.station.reservedCargo;
  }
  return null;
}

function getHeldPoolForLocation(state: GameState, act: TimedActivity): Partial<Record<GoodId, number>> | null {
  if (act.locationKind === 'ship') return state.cargo;
  const node = state.sector.nodes.find((n) => n.id === act.facilityNodeId);
  const poi = node?.system?.pois.find((p) => p.id === act.facilityPoiId);
  if (act.locationKind === 'outpost' && poi?.hub) {
    if (!poi.hub.outpostStorage) poi.hub.outpostStorage = {};
    return poi.hub.outpostStorage;
  }
  if (act.locationKind === 'station' && poi?.station) return poi.station.warehouse;
  return null;
}

function releaseReservation(state: GameState, act: TimedActivity): void {
  const resPool = getReservedPoolForLocation(state, act);
  if (!resPool) return;
  for (const [gid, qty] of Object.entries(act.reservedMaterials) as Array<[GoodId, number]>) {
    resPool[gid] = Math.max(0, (resPool[gid] || 0) - qty);
    if (resPool[gid] === 0) delete resPool[gid];
  }
}

function consumeReservedAtStart(state: GameState, act: TimedActivity): boolean {
  const held = getHeldPoolForLocation(state, act);
  const resPool = getReservedPoolForLocation(state, act);
  if (!held || !resPool) return false;

  for (const [gid, qty] of Object.entries(act.reservedMaterials) as Array<[GoodId, number]>) {
    if ((held[gid] || 0) < qty) return false;
  }
  for (const [gid, qty] of Object.entries(act.reservedMaterials) as Array<[GoodId, number]>) {
    held[gid] = Math.max(0, (held[gid] || 0) - qty);
    resPool[gid] = Math.max(0, (resPool[gid] || 0) - qty);
    if (resPool[gid] === 0) delete resPool[gid];
  }
  return true;
}

export function startOrScheduleActivity(
  state: GameState,
  params: {
    recipe: ActivityRecipe;
    nodeId: number;
    poiId?: string;
    facilityLabel: string;
    facilityCaps: FacilityCapability[];
    scheduleOffsetSimMs?: number; // 0 = immediate, >0 = scheduled future offset
    nowReal?: number;
  },
): { ok: boolean; activity?: TimedActivity; message: string } {
  const nowReal = params.nowReal ?? Date.now();
  const node = state.sector.nodes.find((n) => n.id === params.nodeId);
  const poi = params.poiId ? node?.system?.pois.find((p) => p.id === params.poiId) : undefined;
  const isImmediate = !params.scheduleOffsetSimMs || params.scheduleOffsetSimMs <= 0;

  const elig = evaluateRecipeEligibility(
    state,
    params.recipe,
    poi,
    params.facilityCaps,
    state.currentNodeId === params.nodeId,
    params.nodeId,
  );

  if (isImmediate && !elig.canStartNow) {
    return { ok: false, message: elig.missingReasons[0] || 'Requirements not met.' };
  }
  if (!isImmediate && !elig.canScheduleFuture) {
    return { ok: false, message: elig.missingReasons[0] || 'Required materials or facility capabilities missing.' };
  }

  const startSimMs = isImmediate
    ? state.calendar.simTimeMs
    : state.calendar.simTimeMs + (params.scheduleOffsetSimMs || 0);

  const act: TimedActivity = {
    id: `act-${nowReal}-${Math.random().toString(36).slice(2, 7)}`,
    recipeId: params.recipe.id,
    kind: params.recipe.kind,
    title: params.recipe.title,
    detail: params.recipe.description,
    status: isImmediate ? 'active' : 'scheduled',
    locationKind: params.recipe.locationKind,
    facilityDepth: state.sector.depth,
    facilityNodeId: params.nodeId,
    facilityPoiId: params.poiId,
    facilityLabel: params.facilityLabel,
    requiredCapabilities: [...params.recipe.requiredCapabilities],
    reservedMaterials: { ...params.recipe.materials },
    creditsCost: params.recipe.creditsCost,
    dataCost: params.recipe.dataCost || 0,
    scheduledStartSimMs: startSimMs,
    startedSimMs: isImmediate ? startSimMs : null,
    durationSimMs: params.recipe.durationSimMs,
    progressSimMs: 0,
  };

  // Reserve materials immediately either way, then consume immediately if immediate
  const resPool = getReservedPoolForLocation(state, act);
  if (resPool) {
    for (const [gid, qty] of Object.entries(act.reservedMaterials) as Array<[GoodId, number]>) {
      resPool[gid] = (resPool[gid] || 0) + qty;
    }
  }

  if (isImmediate) {
    consumeReservedAtStart(state, act);
    state.credits -= act.creditsCost;
    if (act.dataCost) state.data = Math.max(0, state.data - act.dataCost);
    applyOnActivityStartEffects(state, act);
    state.activities.unshift(act);
    emitEvent(state, {
      severity: 'routine',
      category: act.kind === 'research' ? 'research' : act.kind === 'repair' || act.kind === 'upgrade' ? 'ship' : 'construction',
      title: `Started: ${act.title}`,
      detail: `Running at ${act.facilityLabel}. Materials consumed & ${act.creditsCost} CR billed.`,
      realTimeMs: nowReal,
    });
    return { ok: true, activity: act, message: `Started ${act.title} at ${act.facilityLabel}.` };
  }

  state.activities.unshift(act);
  emitEvent(state, {
    severity: 'routine',
    category: 'construction',
    title: `Scheduled: ${act.title}`,
    detail: `Reserved materials for ${formatStarwardClock(startSimMs)} at ${act.facilityLabel}.`,
    realTimeMs: nowReal,
  });
  return {
    ok: true,
    activity: act,
    message: `Scheduled ${act.title} for ${formatStarwardClock(startSimMs)}. Required materials reserved.`,
  };
}

function applyOnActivityStartEffects(state: GameState, act: TimedActivity): void {
  if (act.recipeId === 'ship_reactor_output' || act.recipeId === 'ship_reactor_efficiency') {
    state.powerNetwork.reactor.offlineReason = 'upgrading';
    state.powerNetwork.reactor.offlineActivityId = act.id;
  }
}

export function cancelScheduledActivity(state: GameState, activityId: string, nowReal = Date.now()): { ok: boolean; message: string } {
  const act = state.activities.find((a) => a.id === activityId);
  if (!act) return { ok: false, message: 'Activity not found.' };
  if (act.status !== 'scheduled') {
    return { ok: false, message: 'Only scheduled activities can be cancelled with full reservation return.' };
  }
  releaseReservation(state, act);
  act.status = 'cancelled';
  emitEvent(state, {
    severity: 'routine',
    category: 'construction',
    title: `Cancelled Scheduled Activity: ${act.title}`,
    detail: 'Reserved materials returned to available storage.',
    realTimeMs: nowReal,
  });
  return { ok: true, message: `Cancelled ${act.title} and returned reserved materials.` };
}

function completeActivityEffect(state: GameState, act: TimedActivity, nowReal: number): void {
  const node = state.sector.nodes.find((n) => n.id === act.facilityNodeId);
  const poi = act.facilityPoiId ? node?.system?.pois.find((p) => p.id === act.facilityPoiId) : undefined;

  switch (act.recipeId) {
    case 'ship_reactor_repair': {
      state.powerNetwork.reactor.damagePct = 0;
      if (state.powerNetwork.reactor.offlineReason === 'critical_damage') {
        state.powerNetwork.reactor.offlineReason = 'none';
      }
      break;
    }
    case 'ship_reactor_output': {
      state.powerNetwork.reactor.outputLevel += 1;
      if (state.powerNetwork.reactor.offlineActivityId === act.id) {
        state.powerNetwork.reactor.offlineReason = 'none';
        state.powerNetwork.reactor.offlineActivityId = null;
      }
      break;
    }
    case 'ship_reactor_efficiency': {
      state.powerNetwork.reactor.efficiencyLevel += 1;
      if (state.powerNetwork.reactor.offlineActivityId === act.id) {
        state.powerNetwork.reactor.offlineReason = 'none';
        state.powerNetwork.reactor.offlineActivityId = null;
      }
      break;
    }
    case 'ship_distributor_up':
      state.powerNetwork.distributor.deliveryLevel += 1;
      break;
    case 'ship_reserve_up':
      state.powerNetwork.reserve.capacityLevel += 1;
      state.powerNetwork.reserve.current = getReserveCapacityMwSec(state.powerNetwork);
      break;
    case 'ship_warp_range_up':
      state.ship.warpRangeLevel = (state.ship.warpRangeLevel ?? 1) + 1;
      state.ship.capacitorLevel += 1;
      break;
    case 'ship_scanner_array_up':
      state.ship.scannerLevel += 1;
      state.ship.scannerPowerLevel = (state.ship.scannerPowerLevel ?? 1) + 1;
      break;
    case 'ship_cargo_mod_up':
      state.ship.cargoLevel += 1;
      break;
    case 'outpost_cargo_module':
      if (poi?.hub) {
        poi.hub.outpostCargoModules = (poi.hub.outpostCargoModules ?? 0) + 1;
        poi.hub.outpostLevel = Math.max(1, poi.hub.outpostLevel + 1);
      }
      break;
    case 'outpost_process_ore':
      if (poi?.hub) {
        addGoodToLocation(
          state,
          { kind: 'outpost', depth: state.sector.depth, nodeId: act.facilityNodeId, poiId: poi.id },
          'ferronium',
          1,
        );
      }
      break;
    case 'research_telemetry_pack':
      state.data += 24;
      break;
  }

  emitEvent(state, {
    severity: 'important',
    category: act.kind === 'research' ? 'research' : act.kind === 'upgrade' || act.kind === 'repair' ? 'ship' : 'construction',
    title: `Completed: ${act.title}`,
    detail: `Finished at ${act.facilityLabel}.`,
    realTimeMs: nowReal,
    urgency: 45,
  });
}

function isFacilityAvailableForActivity(state: GameState, act: TimedActivity): { ok: boolean; reason?: string } {
  if (state.sector.depth !== act.facilityDepth) {
    return { ok: false, reason: `Ship is in another sector (expected Sector ${act.facilityDepth}).` };
  }
  if (act.locationKind === 'ship' && state.currentNodeId !== act.facilityNodeId) {
    return { ok: false, reason: `Flagship is not docked in target system (${act.facilityLabel}).` };
  }
  const node = state.sector.nodes.find((n) => n.id === act.facilityNodeId);
  if (!node?.system) return { ok: false, reason: 'Target system unavailable.' };
  const poi = act.facilityPoiId ? node.system.pois.find((p) => p.id === act.facilityPoiId) : undefined;
  if (!poi) return { ok: false, reason: 'Target facility no longer present.' };

  const caps =
    act.locationKind === 'outpost' ? getOutpostCapabilities(poi) : getStationCapabilities(poi);
  for (const reqCap of act.requiredCapabilities) {
    if (!caps.includes(reqCap)) {
      return { ok: false, reason: `Facility lacks ${CAPABILITY_LABELS[reqCap]}.` };
    }
  }
  return { ok: true };
}

export function advanceActivities(
  state: GameState,
  prevSimTimeMs: number,
  newSimTimeMs: number,
  options: { isOfflineCatchup: boolean; realNow: number },
): {
  completed: TimedActivity[];
  cancelled: TimedActivity[];
} {
  const completed: TimedActivity[] = [];
  const cancelled: TimedActivity[] = [];
  const simDelta = Math.max(0, newSimTimeMs - prevSimTimeMs);

  for (const act of state.activities) {
    if (act.status === 'scheduled' && newSimTimeMs >= act.scheduledStartSimMs) {
      if (options.isOfflineCatchup && state.calendar.offlineScheduledBehavior === 'wait') {
        act.offlineTriggerNote = 'Scheduled start arrived while offline; waiting for captain confirmation.';
        continue;
      }

      const fac = isFacilityAvailableForActivity(state, act);
      if (!fac.ok) {
        releaseReservation(state, act);
        act.status = 'cancelled';
        act.offlineTriggerNote = fac.reason;
        cancelled.push(act);
        emitEvent(state, {
          severity: 'important',
          category: 'construction',
          title: `Scheduled Activity Auto-Cancelled: ${act.title}`,
          detail: `${fac.reason} Reserved materials were returned.`,
          realTimeMs: options.realNow,
          urgency: 60,
        });
        continue;
      }

      if (state.credits < act.creditsCost || (act.dataCost && state.data < act.dataCost)) {
        releaseReservation(state, act);
        act.status = 'cancelled';
        act.offlineTriggerNote = 'Insufficient Credits or Data at scheduled start.';
        cancelled.push(act);
        emitEvent(state, {
          severity: 'important',
          category: 'economy',
          title: `Scheduled Activity Cancelled (Funds): ${act.title}`,
          detail: 'Insufficient Credits/Data when scheduled start arrived. Reserved materials returned.',
          realTimeMs: options.realNow,
          urgency: 55,
        });
        continue;
      }

      if (!consumeReservedAtStart(state, act)) {
        releaseReservation(state, act);
        act.status = 'cancelled';
        cancelled.push(act);
        continue;
      }

      state.credits -= act.creditsCost;
      if (act.dataCost) state.data = Math.max(0, state.data - act.dataCost);
      act.status = 'active';
      act.startedSimMs = act.scheduledStartSimMs;
      applyOnActivityStartEffects(state, act);
      // Credit remaining time in this tick after scheduledStartSimMs
      const postStartSim = Math.max(0, newSimTimeMs - act.scheduledStartSimMs);
      act.progressSimMs = Math.min(act.durationSimMs, postStartSim);
      emitEvent(state, {
        severity: 'routine',
        category: 'construction',
        title: `Scheduled Start Executed: ${act.title}`,
        detail: `Consumed reserved materials & billed ${act.creditsCost} CR.`,
        realTimeMs: options.realNow,
      });
    } else if (act.status === 'active') {
      act.progressSimMs = Math.min(act.durationSimMs, act.progressSimMs + simDelta);
    }

    if (act.status === 'active' && act.progressSimMs >= act.durationSimMs) {
      act.status = 'completed';
      act.completedSimMs = newSimTimeMs;
      completeActivityEffect(state, act, options.realNow);
      completed.push(act);
    }
  }

  return { completed, cancelled };
}
