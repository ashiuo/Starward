import { realSecToStarwardMsAt1x } from './calendar';
import type { SurfaceMiningRig, SystemPoi } from './types';
import type { GameState } from './types';
import { addGoodToLocation, getLocationInventoryView } from './logistics';
import { getGoodDef } from './goods';

export const RIG_CAPACITY = 40;
export const RIG_RATES = [0, 0.1, 0.2, 0.4, 0.8] as const;

// Keep the original slot readable for existing saves.
export function getSurfaceRigs(poi: SystemPoi): SurfaceMiningRig[] {
  return [...(poi.surfaceRig ? [poi.surfaceRig] : []), ...(poi.surfaceRigs ?? [])];
}

// The advertised rates are units per real minute at 1× simulation speed.
export function advanceSurfaceRig(poi: SystemPoi, dtSimMs: number, state?: GameState, nodeId?: number): void {
  for (const rig of getSurfaceRigs(poi)) advanceRig(poi, rig, dtSimMs, state, nodeId);
}

function advanceRig(poi: SystemPoi, rig: SurfaceMiningRig, dtSimMs: number, state?: GameState, nodeId?: number): void {
  if (!rig || dtSimMs <= 0) return;
  const deposit = poi.deposits?.find((item) => item.id === rig.depositId);
  if (!deposit) { rig.enabled = false; return; }
  // A settled outpost receives local production first. The rig buffers overflow.
  const ref = state && nodeId !== undefined && poi.hub?.outpostSettled
    ? { kind: 'outpost' as const, depth: state.sector.depth, nodeId, poiId: poi.id } : null;
  const view = state && ref ? getLocationInventoryView(state, ref) : null;
  if (state && ref && view && rig.stored > 0) {
    const moved = addGoodToLocation(state, ref, deposit.resourceId, rig.stored).added;
    rig.stored -= moved;
  }
  if (!rig.enabled) return;
  if (deposit.depleted || deposit.remainingQuantity <= 0) { rig.enabled = false; return; }
  const updatedView = state && ref ? getLocationInventoryView(state, ref) : null;
  const outpostRoom = updatedView ? Math.floor(Math.max(0, updatedView.maxCapacity - updatedView.usedCapacity) / getGoodDef(deposit.resourceId).weight) : 0;
  const room = Math.max(0, RIG_CAPACITY - rig.stored) + outpostRoom;
  if (!room) return;
  const amount = rig.progress + RIG_RATES[rig.tier] * dtSimMs / realSecToStarwardMsAt1x(60);
  const units = Math.min(Math.floor(amount + 1e-9), room, deposit.remainingQuantity);
  if (units > 0) {
    deposit.remainingQuantity -= units;
    const delivered = state && ref ? addGoodToLocation(state, ref, deposit.resourceId, units).added : 0;
    rig.stored += units - delivered;
    if (deposit.remainingQuantity <= 0) { deposit.depleted = true; deposit.surveyState = 'depleted'; rig.enabled = false; }
  }
  rig.progress = units >= room || !rig.enabled ? 0 : Math.max(0, Math.min(0.999999, amount - units));
}
