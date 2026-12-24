import chapter from '../story/chapter01.json';
import { createStoryEngine } from '../../tools/anchor-story-engine.mjs';
import { GOODS_CATALOG, getGoodDef, type GoodId } from './goods';
import type { AnchorProgress, GameState } from './types';
import { maxCargoCapacity, usedCargoWeight } from './state';

const districtsForDiscoveries = ['canopy', 'north', 'northfreight', 'lantern', 'center', 'foundry', 'oldhab', 'south', 'cargo'];

export function createAnchorProgress(raw?: unknown): AnchorProgress {
  const input = raw && typeof raw === 'object' ? raw as Partial<AnchorProgress> : {};
  const locker: Partial<Record<GoodId, number>> = {};
  for (const id of Object.keys(GOODS_CATALOG) as GoodId[]) {
    const qty = Number(input.locker?.[id]);
    if (Number.isSafeInteger(qty) && qty > 0) locker[id] = qty;
  }
  const story = createStoryEngine(chapter, input.story).snapshot();
  const visit = input.visit;
  const life = input.life;
  const lifeState: NonNullable<AnchorProgress['life']> = {
    relationships: Object.fromEntries(['elenar', 'kael', 'iona'].map((id) => [id, Math.max(0, Math.min(100, Math.floor(Number(life?.relationships?.[id]) || 0)))])),
    quest: life && ['available', 'accepted', 'checked', 'complete'].includes(life.quest) ? life.quest : 'available',
    xp: Math.max(0, Math.floor(Number(life?.xp) || 0)), equipment: life?.equipment === 'survey_kit' ? 'survey_kit' : 'standard',
    decor: life?.decor === 'amber' || life?.decor === 'teal' ? life.decor : 'standard',
    discoveries: Array.isArray(life?.discoveries) ? [...new Set(life.discoveries.filter((id) => districtsForDiscoveries.includes(id)))] : [],
    furniture: life?.furniture === 'plant' || life?.furniture === 'lamp' || life?.furniture === 'rug' ? life.furniture : 'none',
    kitUnlocked: typeof life?.kitUnlocked === 'boolean' ? life.kitUnlocked : life?.quest === 'complete',
  };
  const districts = ['canopy', 'north', 'northfreight', 'lantern', 'center', 'foundry', 'oldhab', 'south', 'cargo'];
  return { locker, story, life: lifeState, ...(visit && districts.includes(visit.district) && ['home', 'workshop', 'building', null].includes(visit.room) && Number.isFinite(visit.x) && Number.isFinite(visit.y)
    ? { visit: { ...visit } } : {}) };
}

export function moveAnchorCargo(state: GameState, id: GoodId, direction: 'store' | 'retrieve'): string {
  if (!(id in GOODS_CATALOG)) return 'Unknown cargo.';
  const locker = state.anchorProgress.locker;
  const name = getGoodDef(id).name;
  if (direction === 'store') {
    if ((state.cargo[id] || 0) - (state.shipReservedCargo[id] || 0) < 1) return 'No unreserved cargo available.';
    state.cargo[id] = (state.cargo[id] || 0) - 1;
    locker[id] = (locker[id] || 0) + 1;
  } else {
    if (!(locker[id] || 0)) return 'The locker is empty.';
    if (usedCargoWeight(state) + getGoodDef(id).weight > maxCargoCapacity(state)) return 'Flagship cargo hold is full.';
    locker[id] = (locker[id] || 0) - 1;
    state.cargo[id] = (state.cargo[id] || 0) + 1;
  }
  return `${name} ${direction === 'store' ? 'stored in home locker' : 'returned to flagship'}.`;
}

export function anchorStory(state: GameState) { return createStoryEngine(chapter, state.anchorProgress.story); }
