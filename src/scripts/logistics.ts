import { getGoodDef, GOODS_CATALOG, isNonCargoResourceId, isValidPhysicalGoodId, type GoodId } from './goods';
import { getBufferUsedUnits, getProductionRecipe, getRecipesForFacilityType } from './industry';
import { INITIAL_PRICES } from './initialPrices';
import { isDockedAt, isHeliosAnchorStation, isWithinApproachRange, maxCargoCapacity } from './state';
import type { FacilityInstance, FleetVessel, GameState, SectorNode, StorageRights, SystemPoi } from './types';

export type InventoryLocationRef =
  | { kind: 'ship' }
  | { kind: 'station'; depth: number; nodeId: number; poiId: string }
  | { kind: 'outpost'; depth: number; nodeId: number; poiId: string }
  | { kind: 'facility_in'; depth: number; nodeId: number; poiId: string; facilityId: string }
  | { kind: 'facility_out'; depth: number; nodeId: number; poiId: string; facilityId: string }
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
  storageRights?: StorageRights;
  canDeposit: boolean;
  canWithdraw: boolean;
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
    case 'facility_in':
      return `facin:${ref.depth}:${ref.nodeId}:${ref.poiId}:${ref.facilityId}`;
    case 'facility_out':
      return `facout:${ref.depth}:${ref.nodeId}:${ref.poiId}:${ref.facilityId}`;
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
  if (parts[0] === 'facin' && parts.length >= 5) {
    return {
      kind: 'facility_in',
      depth: Number(parts[1]),
      nodeId: Number(parts[2]),
      poiId: parts[3],
      facilityId: parts.slice(4).join(':'),
    };
  }
  if (parts[0] === 'facout' && parts.length >= 5) {
    return {
      kind: 'facility_out',
      depth: Number(parts[1]),
      nodeId: Number(parts[2]),
      poiId: parts[3],
      facilityId: parts.slice(4).join(':'),
    };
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

function getPoiPhysicalRangeCheck(
  state: GameState,
  node: SectorNode,
  poi: SystemPoi,
): { inRange: boolean; reason?: string } {
  if (state.shipTravel) {
    return { inRange: false, reason: 'Flagship is in sector warp transit — wait until arrival.' };
  }
  if (state.currentNodeId !== node.id) {
    return {
      inRange: false,
      reason: `Location not in local range (${node.name}). Warp to ${node.name} first.`,
    };
  }
  if (poi.kind === 'base') {
    if (state.localFlight) {
      return { inRange: false, reason: 'Complete local flight and dock at station first.' };
    }
    if (!isDockedAt(state, node.id, poi.id)) {
      return { inRange: false, reason: `Approach and dock at ${poi.name} first.` };
    }
    return { inRange: true };
  }
  const dockedElsewhere = isDockedAt(state, node.id);
  if (dockedElsewhere) {
    return { inRange: false, reason: 'Undock from station first to haul planetary cargo.' };
  }
  if (state.localFlight) {
    return { inRange: false, reason: 'Complete local flight into approach range first.' };
  }
  if (!isWithinApproachRange(state, node.id, poi.id)) {
    return { inRange: false, reason: `Fly within approach range of ${poi.name} to transfer cargo.` };
  }
  return { inRange: true };
}

function isPlayerAuthorizedForFacility(poi: SystemPoi, fac: FacilityInstance): boolean {
  return Boolean(
    poi.accessPolicy?.facilityControlAllowed ||
      fac.owner.kind === 'player' ||
      fac.operator.kind === 'player',
  );
}

function isGoodAcceptedByFacilityInput(fac: FacilityInstance, goodId: GoodId): boolean {
  if (fac.activeRecipeId) {
    const active = getProductionRecipe(fac.activeRecipeId);
    if (active && (active.inputs[goodId] || 0) > 0) return true;
  }
  const recipes = getRecipesForFacilityType(fac.facilityType);
  return recipes.some((r) => (r.inputs[goodId] || 0) > 0);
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
      storageRights: 'owned',
      canDeposit: true,
      canWithdraw: true,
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
    const legacyHeldCount = computeMapCapacityUnits(poi.station.warehouse);

    const policyRights: StorageRights =
      poi.accessPolicy?.storageRights ??
      (claimed
        ? 'owned'
        : isAnchor
          ? 'leased_storage'
          : legacyHeldCount > 0
            ? 'withdraw_only'
            : 'none');

    const canDeposit = policyRights === 'owned' || policyRights === 'leased_storage';
    const canWithdraw = policyRights === 'owned' || policyRights === 'leased_storage' || policyRights === 'withdraw_only';
    const reachableForTransfer = dockedHere && canWithdraw;

    let unreachableReason: string | undefined;
    if (!reachableForTransfer) {
      if (state.shipTravel) unreachableReason = 'Flagship is in sector warp transit — dock after arrival.';
      else if (state.currentNodeId !== node.id) {
        unreachableReason = `Station not in local range (${node.name}). Warp to ${node.name} and dock at ${poi.name} to access warehouse.`;
      } else if (state.localFlight) unreachableReason = 'Complete local flight and dock at station to access warehouse.';
      else if (!dockedHere) unreachableReason = `Approach and dock at ${poi.name} to access its warehouse.`;
      else unreachableReason = `Claim ${poi.name} first to unlock its station warehouse.`;
    } else if (!canDeposit && policyRights === 'withdraw_only') {
      unreachableReason = 'Unclaimed station warehouse allows withdrawing legacy cargo only until claimed.';
    }

    const rightsLabel = claimed
      ? ''
      : isAnchor
        ? ' (League · Leased Starter Storage)'
        : policyRights === 'withdraw_only'
          ? ' (Withdraw Only · Unclaimed)'
          : ' (Unclaimed)';

    return {
      key: encodeLocationKey(ref),
      label: `${poi.name} Storage`,
      sublabel: `${node.name} · ${poi.station.specialty} Station${rightsLabel}`,
      kind: 'station',
      ref,
      held: poi.station.warehouse,
      reserved: poi.station.reservedCargo,
      usedCapacity: computeMapCapacityUnits(poi.station.warehouse),
      maxCapacity: getStationStorageCapacity(poi),
      storageRights: policyRights,
      canDeposit,
      canWithdraw,
      reachableForTransfer,
      unreachableReason,
    };
  }

  if (ref.kind === 'outpost') {
    const { node, poi } = findPoiInCurrentSector(state, ref.depth, ref.nodeId, ref.poiId);
    if (!node || !poi?.hub?.outpostSettled) return null;
    if (!poi.hub.outpostStorage) poi.hub.outpostStorage = {};
    if (!poi.hub.outpostReserved) poi.hub.outpostReserved = {};
    const range = getPoiPhysicalRangeCheck(state, node, poi);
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
      storageRights: 'owned',
      canDeposit: true,
      canWithdraw: true,
      reachableForTransfer: range.inRange,
      unreachableReason: range.reason,
    };
  }

  if (ref.kind === 'facility_in' || ref.kind === 'facility_out') {
    const { node, poi } = findPoiInCurrentSector(state, ref.depth, ref.nodeId, ref.poiId);
    const fac = poi?.facilities?.find((f) => f.id === ref.facilityId);
    if (!node || !poi || !fac) return null;

    const authorized = isPlayerAuthorizedForFacility(poi, fac);
    const range = getPoiPhysicalRangeCheck(state, node, poi);
    const isInput = ref.kind === 'facility_in';
    const held = isInput ? fac.inputBuffer : fac.outputBuffer;
    const cap = isInput ? fac.inputCapacityUnits : fac.outputCapacityUnits;

    let unreachableReason = range.reason;
    if (!authorized) {
      unreachableReason = `${fac.label} belongs to ${fac.owner.label || fac.owner.id}; player control/transfer requires ownership or authorization.`;
    }

    return {
      key: encodeLocationKey(ref),
      label: `${fac.label} (${isInput ? 'Input' : 'Output'})`,
      sublabel: `${node.name} · ${poi.name} · ${authorized ? 'Authorized' : 'Read-Only'}`,
      kind: ref.kind,
      ref,
      held,
      reserved: {},
      usedCapacity: getBufferUsedUnits(held),
      maxCapacity: cap,
      storageRights: authorized ? 'owned' : 'none',
      canDeposit: authorized && isInput,
      canWithdraw: authorized,
      reachableForTransfer: authorized && range.inRange,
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
      storageRights: 'owned',
      canDeposit: true,
      canWithdraw: true,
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
      if (poi.facilities) {
        for (const fac of poi.facilities) {
          if (isPlayerAuthorizedForFacility(poi, fac)) {
            const vin = getLocationInventoryView(state, {
              kind: 'facility_in',
              depth: state.sector.depth,
              nodeId: node.id,
              poiId: poi.id,
              facilityId: fac.id,
            });
            const vout = getLocationInventoryView(state, {
              kind: 'facility_out',
              depth: state.sector.depth,
              nodeId: node.id,
              poiId: poi.id,
              facilityId: fac.id,
            });
            if (vin) list.push(vin);
            if (vout) list.push(vout);
          }
        }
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
  if (isNonCargoResourceId(goodId as string) || !isValidPhysicalGoodId(goodId as string)) {
    return { added: 0, capacityLimited: false };
  }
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

function areCoLocatedPoiRefs(a: InventoryLocationRef, b: InventoryLocationRef): boolean {
  if (a.kind === 'ship' || b.kind === 'ship') return true;
  if (!('poiId' in a) || !('poiId' in b)) return false;
  if (a.depth !== b.depth || a.nodeId !== b.nodeId || a.poiId !== b.poiId) return false;
  // Allow co-located transfers between station/outpost storage and facility_in/facility_out at the same POI
  const aIsFac = a.kind === 'facility_in' || a.kind === 'facility_out';
  const bIsFac = b.kind === 'facility_in' || b.kind === 'facility_out';
  return aIsFac || bIsFac;
}

/**
 * Physical, zero-sim-time cargo transfer between:
 *  - Ship <-> reachable Station / Outpost / Fleet / Facility Input & Output buffers
 *  - Co-located Station/Outpost Storage <-> authorized Facility Input / Output buffers at the same POI
 */
export function transferGoodsBetweenLocations(
  state: GameState,
  fromRef: InventoryLocationRef,
  toRef: InventoryLocationRef,
  goodId: GoodId,
  requestedQty: number,
): TransferResult {
  if (isNonCargoResourceId(goodId as string) || !isValidPhysicalGoodId(goodId as string)) {
    return {
      ok: false,
      movedQty: 0,
      reason: `Resource "${goodId}" is non-cargo or invalid and cannot be moved between cargo inventories.`,
    };
  }
  if (requestedQty <= 0 || !Number.isFinite(requestedQty)) {
    return { ok: false, movedQty: 0, reason: 'Specify a positive quantity to transfer.' };
  }
  if (encodeLocationKey(fromRef) === encodeLocationKey(toRef)) {
    return { ok: false, movedQty: 0, reason: 'Source and destination cannot be the same.' };
  }

  if (!areCoLocatedPoiRefs(fromRef, toRef)) {
    return { ok: false, movedQty: 0, reason: 'Transfers must route through your Flagship cargo hold or co-located local facility storage.' };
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
  if (!src.canWithdraw) {
    return { ok: false, movedQty: 0, reason: `${src.label} does not allow cargo withdrawals.` };
  }
  if (!dst.canDeposit) {
    return {
      ok: false,
      movedQty: 0,
      reason: dst.kind === 'facility_out'
        ? `${dst.label} is an output-only buffer and cannot accept manual deposits.`
        : dst.storageRights === 'withdraw_only'
          ? `${dst.label} is withdraw-only until ownership is claimed.`
          : `${dst.label} does not accept deposits.`,
    };
  }

  if (toRef.kind === 'facility_in') {
    const { poi } = findPoiInCurrentSector(state, toRef.depth, toRef.nodeId, toRef.poiId);
    const fac = poi?.facilities?.find((f) => f.id === toRef.facilityId);
    if (!fac || !isGoodAcceptedByFacilityInput(fac, goodId)) {
      return {
        ok: false,
        movedQty: 0,
        reason: `${getGoodDef(goodId).name} is not a valid input for ${dst.label}.`,
      };
    }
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
    if (!isValidPhysicalGoodId(id)) continue;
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

