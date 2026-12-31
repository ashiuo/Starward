import { realMsToStarwardMs } from './calendar';
import type { GameState, SectorNode, SystemPoi } from './types';

/** Fixed charted star-system coordinates (no orbital drift or overlapping rings).
 * Preserves save compatibility with stored orbitRadius/angleDeg metadata. */
export function getSystemPositions(node: SectorNode, _simTimeMs: number): SystemPoi[] {
  return node.system.pois.map((poi) => ({ ...poi }));
}

export function getOrbitalPoi(node: SectorNode, poiId: string, simTimeMs: number): SystemPoi | undefined {
  return getSystemPositions(node, simTimeMs).find((p) => p.id === poiId);
}

export function getVisualOrbitalTime(state: GameState, now: number): number {
  const speed = state.calendar.pausedByCriticalEvent ? 0 : state.calendar.speed;
  return state.calendar.simTimeMs + realMsToStarwardMs(Math.max(0, Math.min(1000, now - state.lastTick)), speed);
}
