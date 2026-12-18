import { realMsToStarwardMs, STARWARD_HOUR_MS } from './calendar';
import { hashSeed } from './rng';
import type { GameState, NpcSurveyRecord, SystemPoi } from './types';

const EPOCH_MS = 6 * STARWARD_HOUR_MS;
const CHECK_MS = realMsToStarwardMs(30000, 1);

/** Faction surveys have their own records and never grant player discoveries or rewards. */
export function advanceNpcSurveys(state: GameState, previousMs: number, nextMs: number): void {
  if (nextMs <= previousMs || Math.floor((nextMs - EPOCH_MS) / CHECK_MS) === Math.floor((previousMs - EPOCH_MS) / CHECK_MS)) return;
  const known = new Set(state.npcSurveys.map(r => `${r.sectorSeed}:${r.depth}:${r.nodeId}:${r.poiId}`));
  for (const node of state.sector.nodes) {
    for (const poi of node.system.pois) {
      if (poi.consumed || !['planet', 'moon', 'asteroids'].includes(poi.kind)) continue;
      const key = `${state.sector.seed}:${state.sector.depth}:${node.id}:${poi.id}`;
      if (known.has(key)) continue;
      const hash = hashSeed(key);
      const delayMs = realMsToStarwardMs(45 + (hash % 316), 1);
      const discoveredSimMs = EPOCH_MS + delayMs;
      if (nextMs < discoveredSimMs) continue;
      state.npcSurveys.push({
        sectorSeed: state.sector.seed, depth: state.sector.depth, nodeId: node.id, poiId: poi.id,
        faction: (hash >>> 16) % 2 === 0 ? 'league' : 'guild', discoveredSimMs,
      });
      known.add(key);
    }
  }
}

/** Keep faction findings hidden until the player has surveyed the body. */
export function getKnownNpcSurvey(state: GameState, nodeId: number, poi: SystemPoi): NpcSurveyRecord | undefined {
  if (!poi.explored) return undefined;
  return state.npcSurveys.find(r => r.sectorSeed === state.sector.seed && r.depth === state.sector.depth &&
    r.nodeId === nodeId && r.poiId === poi.id);
}
