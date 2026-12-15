import { getGoodDef, GOODS_CATALOG, type GoodId } from './goods';
import { INITIAL_PRICES } from './initialPrices';
import { isDockedAt, isHeliosAnchorStation, isWithinApproachRange, maxCargoCapacity } from './state';
import type { FleetVessel, GameState, SectorNode, SystemPoi } from './types';

export type InventoryLocationRef =
  | { kind: 'ship' }
  | { kind: 'station'; depth: number; nodeId: number; poiId: string }
  | { kind: 'outpost'; depth: number; nodeId: number; poiId: string }
  | { kind: 'fleet'; fleetId: string };

export interface LocationInventoryView {
  key: string;
  label: string;
  sublabel: string;
  kind: InventoryLocationRef['kind'];
  ref: InventoryLocationRef;
  held: Partial<Record<GoodId, number>>;
  reserved: Partial<Record<GoodId, number>>;
  usedCapacity: number;
  maxCapacity: number;
  reachableForTransfer: boolean;
  unreachableReason?: string;
}

export function encodeLocationKey(ref: InventoryLocationRef): string {
  switch (ref.kind) {
    case 'ship':
      return 'ship';
    case 'station':
      return `station:${ref.depth}:${ref.nodeId}:${ref.poiId}`;
    case 'outpost':
      return `outpost:${ref.depth}:${ref.nodeId}:${ref.poiId}`;
    case 'fleet':
      return `fleet:${ref.fleetId}`;
  }
}

export function decodeLocationKey(key: string): InventoryLocationRef | null {
  if (key === 'ship') return { kind: 'ship' };
  const parts = key.split(':');
  if (parts[0] === 'station' && parts.length === 4) {
    return { kind: 'station', depth: Number(parts[1]), nodeId: Number(parts[2]), poiId: parts[3] };
  }
  if (parts[0] === 'outpost' && parts.length === 4) {
    return { kind: 'outpost', depth: Number(parts[1]), nodeId: Number(parts[2]), poiId: parts[3] };
  }
  if (parts[0] === 'fleet' && parts.length === 2) {
    return { kind: 'fleet', fleetId: parts[1] };
  }
  return null;
}

export function computeMapCapacityUnits(inv: Partial<Record<GoodId, number>> | undefined): number {
  if (!inv) return 0;
  let total = 0;
  for (const [id, raw] of Object.entries(inv)) {
    const qty = Number(raw) || 0;
    const def = GOODS_CATALOG[id as GoodId];
    if (qty > 0 && def) {
      total += qty * def.weight;
    }
  }
  return total;
}

export function getStationStorageCapacity(poi: SystemPoi): number {
  const st = poi.station;
  if (!st) return 0;
  return st.storageCapacity ?? INITIAL_PRICES.prototype.stationBaseStorageCap + (st.level - 1) * INITIAL_PRICES.prototype.stationStoragePerLevel;
}

export function getOutpostStorageCapacity(poi: SystemPoi): number {
  const hub = poi.hub;
  if (!hub || !hub.outpostSettled) return 0;
  const modules = hub.outpostCargoModules ?? 0;
  return INITIAL_PRICES.prototype.outpostBaseStorageCap + modules * INITIAL_PRICES.prototype.outpostStoragePerCargoModule;
}

export function getFleetCargoCapacity(vessel: FleetVessel): number {
  if (vessel.cargoCapacity && vessel.cargoCapacity > 0) return vessel.cargoCapacity;
  if (vessel.classLabel === 'Armed Freighter') return 32;
  if (vessel.classLabel === 'Survey Cutter') return 20;
  return INITIAL_PRICES.prototype.fleetDefaultStorageCap;
}

function findPoiInCurrentSector(state: GameState, depth: number, nodeId: number, poiId: string): { node?: SectorNode; poi?: SystemPoi } {
  if (state.sector.depth !== depth) return {};
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  return { node, poi };
}

export function getLocationInventoryView(state: GameState, ref: InventoryLocationRef): LocationInventoryView | null {
  if (ref.kind === 'ship') {
    const held = state.cargo;
    const reserved = state.shipReservedCargo || {};
    return {
      key: encodeLocationKey(ref),
      label: 'Flagship Cargo Hold',
      sublabel: `At ${state.sector.nodes.find((n) => n.id === state.currentNodeId)?.name || 'Unknown System'}`,
      kind: 'ship',
      ref,
      held,
      reserved,
      usedCapacity: computeMapCapacityUnits(held),
      maxCapacity: maxCargoCapacity(state),
      reachableForTransfer: true,
    };
  }

  if (ref.kind === 'station') {
    const { node, poi } = findPoiInCurrentSector(state, ref.depth, ref.nodeId, ref.poiId);
    if (!node || !poi?.station) return null;
    if (!poi.station.reservedCargo) poi.station.reservedCargo = {};
    const dockedHere = !state.shipTravel && !state.localFlight && isDockedAt(state, node.id, poi.id);
    const claimed = Boolean(poi.station.claimed);
    const isAnchor = isHeliosAnchorStation(ref.depth, ref.nodeId, ref.poiId);
    const canUseStorage = claimed || isAnchor;
    const reachableForTransfer = dockedHere && canUseStorage;
    let unreachableReason: string | undefined;
    if (!reachableForTransfer) {
      if (state.shipTravel) unreachableReason = 'Flagship is in sector warp transit — dock after arrival.';
      else if (state.currentNodeId !== node.id) {
        unreachableReason = `Station not in local range (${node.name}). Warp to ${node.name} and dock at ${poi.name} to access warehouse.`;
      } else if (state.localFlight) unreachableReason = 'Complete local flight and dock at station to access warehouse.';
      else if (!dockedHere) unreachableReason = `Approach and dock at ${poi.name} to access its warehouse.`;
      else unreachableReason = `Claim ${poi.name} first to unlock its station warehouse.`;
    }
    return {
      key: encodeLocationKey(ref),
      label: `${poi.name} Storage`,
      sublabel: `${node.name} · ${poi.station.specialty} Station${claimed ? '' : isAnchor ? ' (League · Starter Storage)' : ' (Unclaimed)'}`,
      kind: 'station',
      ref,
      held: poi.station.warehouse,
      reserved: poi.station.reservedCargo,
      usedCapacity: computeMapCapacityUnits(poi.station.warehouse),
      maxCapacity: getStationStorageCapacity(poi),
      reachableForTransfer,
      unreachableReason,
    };
  }

  if (ref.kind === 'outpost') {
    const { node, poi } = findPoiInCurrentSector(state, ref.depth, ref.nodeId, ref.poiId);
    if (!node || !poi?.hub?.outpostSettled) return null;
    if (!poi.hub.outpostStorage) poi.hub.outpostStorage = {};
    if (!poi.hub.outpostReserved) poi.hub.outpostReserved = {};
    const dockedHere = isDockedAt(state, node.id);
    const inApproach = !state.shipTravel && !state.localFlight && !dockedHere && isWithinApproachRange(state, node.id, poi.id);
    let unreachableReason: string | undefined;
    if (!inApproach) {
      if (state.shipTravel) unreachableReason = 'Flagship is in sector warp transit — wait until arrival.';
      else if (state.currentNodeId !== node.id) unreachableReason = `Outpost not in local range (${node.name}). Warp to ${node.name} & approach ${poi.name} to haul outpost stock.`;
      else if (dockedHere) unreachableReason = 'Undock from station first to haul outpost cargo.';
      else if (state.localFlight) unreachableReason = 'Complete local flight into approach range first.';
      else unreachableReason = `Fly within approach range of ${poi.name} to transfer outpost cargo.`;
    }
    return {
      key: encodeLocationKey(ref),
      label: `${poi.name} Outpost`,
      sublabel: `${node.name} · ${poi.hub.outpostCargoModules ?? 0} Cargo Modules`,
      kind: 'outpost',
      ref,
      held: poi.hub.outpostStorage,
      reserved: poi.hub.outpostReserved,
      usedCapacity: computeMapCapacityUnits(poi.hub.outpostStorage),
      maxCapacity: getOutpostStorageCapacity(poi),
      reachableForTransfer: inApproach,
      unreachableReason,
    };
  }

  if (ref.kind === 'fleet') {
    const vessel = state.fleet.find((f) => f.id === ref.fleetId);
    if (!vessel) return null;
    if (!vessel.cargo) vessel.cargo = {};
    if (!vessel.cargoReserved) vessel.cargoReserved = {};
    const nearby = !state.shipTravel && (!vessel.active || vessel.fromNodeId === state.currentNodeId || vessel.toNodeId === state.currentNodeId);
    return {
      key: encodeLocationKey(ref),
      label: `${vessel.name} Hold`,
      sublabel: `${vessel.classLabel} · ${vessel.active ? 'In Route' : 'Docked'}`,
      kind: 'fleet',
      ref,
      held: vessel.cargo,
      reserved: vessel.cargoReserved,
      usedCapacity: computeMapCapacityUnits(vessel.cargo),
      maxCapacity: getFleetCargoCapacity(vessel),
      reachableForTransfer: nearby,
      unreachableReason: nearby
        ? undefined
        : state.shipTravel
          ? 'Flagship is in sector warp transit.'
          : 'Ship out of transfer range (operating in another system)',
    };
  }

  return null;
}

export function listAllLocationInventories(state: GameState): LocationInventoryView[] {
  const list: LocationInventoryView[] = [];
  const shipView = getLocationInventoryView(state, { kind: 'ship' });
  if (shipView) list.push(shipView);

  for (const node of state.sector.nodes) {
    if (!node.system) continue;
    for (const poi of node.system.pois) {
      if (poi.station) {
        const v = getLocationInventoryView(state, { kind: 'station', depth: state.sector.depth, nodeId: node.id, poiId: poi.id });
        if (v) list.push(v);
      }
      if (poi.hub?.outpostSettled) {
        const v = getLocationInventoryView(state, { kind: 'outpost', depth: state.sector.depth, nodeId: node.id, poiId: poi.id });
        if (v) list.push(v);
      }
    }
  }

  for (const f of state.fleet) {
    const v = getLocationInventoryView(state, { kind: 'fleet', fleetId: f.id });
    if (v) list.push(v);
  }

  return list;
}

export function getAvailableQtyAtLocation(view: LocationInventoryView, goodId: GoodId): number {
  const held = Math.floor(view.held[goodId] || 0);
  const res = Math.floor(view.reserved[goodId] || 0);
  return Math.max(0, held - res);
}

export function getReservedQtyAtLocation(view: LocationInventoryView, goodId: GoodId): number {
  return Math.max(0, Math.floor(view.reserved[goodId] || 0));
}

export function addGoodToLocation(
  state: GameState,
  ref: InventoryLocationRef,
  goodId: GoodId,
  qty: number,
): { added: number; capacityLimited: boolean } {
  const view = getLocationInventoryView(state, ref);
  if (!view || qty <= 0) return { added: 0, capacityLimited: false };
  const def = getGoodDef(goodId);
  const freeCap = Math.max(0, view.maxCapacity - view.usedCapacity);
  const fit = Math.floor(freeCap / def.weight);
  const take = Math.min(Math.floor(qty), fit);
  if (take <= 0) return { added: 0, capacityLimited: true };
  view.held[goodId] = (view.held[goodId] || 0) + take;
  return { added: take, capacityLimited: take < qty };
}

export interface TransferResult {
  ok: boolean;
  movedQty: number;
  reason?: string;
}

/**
 * Physical, instantaneous zero-sim-time cargo transfer between Ship and a compatible target
 * (or two compatible locations where one is the Flagship).
 */
export function transferGoodsBetweenLocations(
  state: GameState,
  fromRef: InventoryLocationRef,
  toRef: InventoryLocationRef,
  goodId: GoodId,
  requestedQty: number,
): TransferResult {
  if (requestedQty <= 0 || !Number.isFinite(requestedQty)) {
    return { ok: false, movedQty: 0, reason: 'Specify a positive quantity to transfer.' };
  }
  if (encodeLocationKey(fromRef) === encodeLocationKey(toRef)) {
    return { ok: false, movedQty: 0, reason: 'Source and destination cannot be the same.' };
  }

  // Require direct ship involvement (Ship <-> Station/Outpost/Fleet) in this prototype
  if (fromRef.kind !== 'ship' && toRef.kind !== 'ship') {
    return { ok: false, movedQty: 0, reason: 'Transfers must route through your Flagship cargo hold.' };
  }

  const src = getLocationInventoryView(state, fromRef);
  const dst = getLocationInventoryView(state, toRef);
  if (!src || !dst) {
    return { ok: false, movedQty: 0, reason: 'Source or destination storage not found in current sector.' };
  }
  if (!src.reachableForTransfer) {
    return { ok: false, movedQty: 0, reason: src.unreachableReason || 'Source storage out of transfer range.' };
  }
  if (!dst.reachableForTransfer) {
    return { ok: false, movedQty: 0, reason: dst.unreachableReason || 'Destination storage out of transfer range.' };
  }

  const avail = getAvailableQtyAtLocation(src, goodId);
  const reserved = getReservedQtyAtLocation(src, goodId);
  if (avail <= 0) {
    return {
      ok: false,
      movedQty: 0,
      reason: reserved > 0
        ? `${getGoodDef(goodId).name} has ${reserved} reserved for a scheduled activity and cannot be transferred.`
        : `No ${getGoodDef(goodId).name} available in ${src.label}.`,
    };
  }

  const def = getGoodDef(goodId);
  const freeDstCap = Math.max(0, dst.maxCapacity - dst.usedCapacity);
  const fitDst = Math.floor(freeDstCap / def.weight);
  if (fitDst <= 0) {
    return {
      ok: false,
      movedQty: 0,
      reason: `${dst.label} is full (${dst.usedCapacity}/${dst.maxCapacity} storage units).`,
    };
  }

  const qtyToMove = Math.min(Math.floor(requestedQty), avail, fitDst);
  src.held[goodId] = Math.max(0, (src.held[goodId] || 0) - qtyToMove);
  dst.held[goodId] = (dst.held[goodId] || 0) + qtyToMove;

  return { ok: true, movedQty: qtyToMove };
}

export function transferAllEligibleBetweenLocations(
  state: GameState,
  fromRef: InventoryLocationRef,
  toRef: InventoryLocationRef,
): { totalUnitsMoved: number; itemCount: number; skippedReason?: string } {
  const src = getLocationInventoryView(state, fromRef);
  const dst = getLocationInventoryView(state, toRef);
  if (!src || !dst) return { totalUnitsMoved: 0, itemCount: 0, skippedReason: 'Location unavailable.' };
  if (!src.reachableForTransfer || !dst.reachableForTransfer) {
    return { totalUnitsMoved: 0, itemCount: 0, skippedReason: src.unreachableReason || dst.unreachableReason };
  }

  let totalUnitsMoved = 0;
  let itemCount = 0;
  let skippedReason: string | undefined;

  for (const id of Object.keys(src.held) as GoodId[]) {
    const avail = getAvailableQtyAtLocation(src, id);
    if (avail <= 0) continue;
    const res = transferGoodsBetweenLocations(state, fromRef, toRef, id, avail);
    if (res.ok && res.movedQty > 0) {
      totalUnitsMoved += res.movedQty;
      itemCount++;
    } else if (!res.ok && res.reason) {
      skippedReason = res.reason;
    }
  }

  return { totalUnitsMoved, itemCount, skippedReason };
}
