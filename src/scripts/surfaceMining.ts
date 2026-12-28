import { getGoodDef, type GoodId } from './goods';
import { isDockedAt, isWithinApproachRange, maxCargoCapacity, usedCargoWeight } from './state';
import { getSurfaceRigs } from './surfaceRigSim';
import type { GameState, SystemPoi } from './types';

type Result = { ok: boolean; message: string };
const fail = (message: string): Result => ({ ok: false, message });
function localPlanet(state: GameState, nodeId: number, poiId: string): SystemPoi | undefined {
  if (state.shipTravel || state.localFlight || state.currentNodeId !== nodeId || isDockedAt(state, nodeId) || !isWithinApproachRange(state, nodeId, poiId)) return;
  return state.sector.nodes.find((node) => node.id === nodeId)?.system?.pois.find((poi) => poi.id === poiId && (poi.kind === 'planet' || poi.kind === 'moon') && !poi.subtitle.includes('Gas Giant') && !poi.consumed);
}
function free(state: GameState, id: GoodId): number { return (state.cargo[id] || 0) - (state.shipReservedCargo[id] || 0); }
function consume(state: GameState, id: GoodId, qty: number): void { state.cargo[id] = (state.cargo[id] || 0) - qty; }

export function deploySurfaceRig(state: GameState, nodeId: number, poiId: string, depositId: string): Result {
  const poi = localPlanet(state, nodeId, poiId);
  if (!poi) return fail('Approach a landable planet first.');
  if (getSurfaceRigs(poi).some(rig => rig.depositId === depositId)) return fail('This deposit already has a deployed rig.');
  const deposit = poi.deposits?.find((d) => d.id === depositId && d.surveyState === 'surveyed' && !d.depleted && d.suitableFacilityTypes.includes('mine'));
  if (!deposit) return fail('Select a surveyed ore deposit.');
  if (free(state, 'mining_rig') < 1) return fail('Purchase a Surface Mining Rig and carry it in your ship.');
  consume(state, 'mining_rig', 1);
  const rig = { depositId, tier: 1, enabled: true, progress: 0, stored: 0 };
  if (!poi.surfaceRig) poi.surfaceRig = rig;
  else (poi.surfaceRigs ??= []).push(rig);
  return { ok: true, message: 'Mining rig deployed.' };
}

export function manageSurfaceRig(state: GameState, nodeId: number, poiId: string, action: 'upgrade' | 'toggle' | 'collect' | 'recover', depositId?: string): Result {
  const poi = localPlanet(state, nodeId, poiId);
  const rig = poi && getSurfaceRigs(poi).find(item => !depositId || item.depositId === depositId);
  if (!poi || !rig) return fail('No accessible mining rig.');
  const deposit = poi.deposits?.find((d) => d.id === rig.depositId);
  if (!deposit) return fail('Deposit unavailable.');
  if (action === 'toggle') {
    if (!rig.enabled && deposit.depleted) return fail('Deposit depleted.');
    rig.enabled = !rig.enabled;
    return { ok: true, message: rig.enabled ? 'Mining resumed.' : 'Mining paused.' };
  }
  if (action === 'upgrade') {
    if (rig.tier >= 4) return fail('Rig is at maximum tier.');
    if (free(state, 'ship_components') < 1 || free(state, 'precision_alloys') < rig.tier) return fail(`Upgrade needs 1 Ship Components and ${rig.tier} Precision Alloys.`);
    consume(state, 'ship_components', 1); consume(state, 'precision_alloys', rig.tier); rig.tier++;
    return { ok: true, message: `Rig upgraded to tier ${rig.tier}.` };
  }
  if (action === 'collect') {
    const qty = Math.min(rig.stored, Math.floor((maxCargoCapacity(state) - usedCargoWeight(state)) / getGoodDef(deposit.resourceId).weight));
    if (qty <= 0) return fail(rig.stored ? 'Flagship cargo hold is full.' : 'Rig storage is empty.');
    state.cargo[deposit.resourceId] = (state.cargo[deposit.resourceId] || 0) + qty; rig.stored -= qty;
    return { ok: true, message: `Collected ${qty} ${getGoodDef(deposit.resourceId).name}.` };
  }
  if (rig.stored > 0) return fail('Collect stored ore before recovering the rig.');
  if (usedCargoWeight(state) + getGoodDef('mining_rig').weight > maxCargoCapacity(state)) return fail('Flagship cargo hold is full.');
  state.cargo.mining_rig = (state.cargo.mining_rig || 0) + 1;
  if (poi.surfaceRig === rig) delete poi.surfaceRig;
  else poi.surfaceRigs = poi.surfaceRigs?.filter(item => item !== rig);
  return { ok: true, message: 'Rig recovered. Installed upgrades and partial progress were lost.' };
}
