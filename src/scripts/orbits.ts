import { realMsToStarwardMs, STARWARD_CYCLE_MS, STARWARD_HOUR_MS } from './calendar';
import type { GameState, SectorNode, SystemPoi } from './types';

const EPOCH_MS = 6 * STARWARD_HOUR_MS;
const TAU = Math.PI * 2;

/** Circular Kepler-style motion projected into the existing system map.
 * Stored POI coordinates are epoch positions and remain save-compatible. */
export function getSystemPositions(node: SectorNode, simTimeMs: number): SystemPoi[] {
  const elapsed = Math.max(0, simTimeMs - EPOCH_MS);
  const positions = new Map<string, SystemPoi>();
  for (const poi of node.system.pois) {
    if (poi.kind === 'moon') continue;
    const radius = Math.max(1, poi.orbitRadius);
    const period = 20 * STARWARD_CYCLE_MS * Math.pow(radius / 94, 1.5);
    const angle = poi.angleDeg + (elapsed % period) / period * 360;
    const delta = (angle - poi.angleDeg) * Math.PI / 180;
    const dx = (poi.x - 450) / 1.42;
    const dy = (poi.y - 260) / 0.84;
    positions.set(poi.id, {
      ...poi, angleDeg: angle % 360,
      x: 450 + (dx * Math.cos(delta) - dy * Math.sin(delta)) * 1.42,
      y: 260 + (dx * Math.sin(delta) + dy * Math.cos(delta)) * 0.84,
    });
  }
  for (const moon of node.system.pois.filter(p => p.kind === 'moon')) {
    const parent = positions.get(moon.parentPlanetId || '');
    const original = node.system.pois.find(p => p.id === moon.parentPlanetId);
    if (!parent || !original) {
      positions.set(moon.id, { ...moon });
      continue;
    }
    const dx = moon.x - original.x;
    const dy = moon.y - original.y;
    const period = STARWARD_CYCLE_MS * 0.8 * Math.pow(Math.max(1, Math.hypot(dx, dy)) / 23, 1.5);
    const angle = (elapsed % period) / period * TAU;
    positions.set(moon.id, { ...moon,
      x: parent.x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: parent.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    });
  }
  return node.system.pois.map(p => positions.get(p.id) || p);
}

export function getOrbitalPoi(node: SectorNode, poiId: string, simTimeMs: number): SystemPoi | undefined {
  return getSystemPositions(node, simTimeMs).find(p => p.id === poiId);
}

export function getVisualOrbitalTime(state: GameState, now: number): number {
  const speed = state.calendar.pausedByCriticalEvent ? 0 : state.calendar.speed;
  return state.calendar.simTimeMs + realMsToStarwardMs(Math.max(0, Math.min(1000, now - state.lastTick)), speed);
}
