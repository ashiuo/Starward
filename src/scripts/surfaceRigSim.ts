import { realSecToStarwardMsAt1x } from './calendar';
import type { SystemPoi } from './types';

export const RIG_CAPACITY = 40;
export const RIG_RATES = [0, 0.1, 0.2, 0.4, 0.8] as const;

// The advertised rates are units per real minute at 1× simulation speed.
export function advanceSurfaceRig(poi: SystemPoi, dtSimMs: number): void {
  const rig = poi.surfaceRig;
  if (!rig?.enabled || dtSimMs <= 0) return;
  const deposit = poi.deposits?.find((item) => item.id === rig.depositId);
  if (!deposit || deposit.depleted || deposit.remainingQuantity <= 0) { rig.enabled = false; return; }
  const room = Math.max(0, RIG_CAPACITY - rig.stored);
  if (!room) return;
  const amount = rig.progress + RIG_RATES[rig.tier] * dtSimMs / realSecToStarwardMsAt1x(60);
  const units = Math.min(Math.floor(amount + 1e-9), room, deposit.remainingQuantity);
  if (units > 0) {
    deposit.remainingQuantity -= units;
    rig.stored += units;
    if (deposit.remainingQuantity <= 0) { deposit.depleted = true; deposit.surveyState = 'depleted'; rig.enabled = false; }
  }
  rig.progress = rig.stored >= RIG_CAPACITY || !rig.enabled ? 0 : Math.max(0, Math.min(0.999999, amount - units));
}
