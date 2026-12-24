import { getStarwardDateParts } from './calendar';
import type { GameState } from './types';

export const ANCHOR_NPCS = {
  elenar: { name: 'Elenar', lines: ['The ship is ready. Check the workshop assembly bench before you launch.', 'You checked the manifold? I can offer a survey kit or an extra credit payment.'] },
  kael: { name: 'Kael', lines: ['The market wakes with the port. Keep an eye on the cargo lanes when the shifts change.'] },
  iona: { name: 'Iona', lines: ['The canopy changes color after dusk. Our sensors pick up the same cycle in the soil.'] },
} as const;
export type AnchorNpcId = keyof typeof ANCHOR_NPCS;
export const ANCHOR_DISCOVERIES: Record<string, string> = {
  canopy: 'A seed vault records the first generation of Anchor’s gardens.',
  north: 'An old glass panel carries the port founders’ survey marks.',
  northfreight: 'A freight ledger reveals an abandoned supply route.',
  lantern: 'A lantern hides a handwritten map of the old quarter.',
  center: 'A brass plate marks the landing of Anchor’s first settlers.',
  foundry: 'A cooled casting bears the stamp of a forgotten workshop.',
  oldhab: 'A sealed time capsule holds messages from the first residents.',
  south: 'A navigation marker records the port’s earliest departures.',
  cargo: 'A shipping manifest points to a vanished cargo vessel.',
};
export function anchorEnvironment(simMs: number) {
  const { hour, minute, totalCycles } = getStarwardDateParts(simMs);
  const daylight = Math.max(0, Math.min(1, Math.sin((hour + minute / 100 - 5) / 14 * Math.PI)));
  return { daylight, rain: (totalCycles % 5 === 2 && (hour < 9 || hour > 15)) || totalCycles % 5 === 4 && hour < 5 };
}
export function anchorNpcPositions(simMs: number): Array<{ id: AnchorNpcId; district: string; x: number; y: number }> {
  const { hour, minute } = getStarwardDateParts(simMs);
  const schedules: Record<AnchorNpcId, Array<[number, string, number, number]>> = {
    elenar: [[0, 'center', 405, 284], [8, 'center', 382, 526], [15, 'foundry', 405, 565], [19, 'center', 405, 284]],
    kael: [[0, 'lantern', 405, 284], [6, 'lantern', 735, 284], [14, 'south', 405, 565], [19, 'lantern', 405, 284]],
    iona: [[0, 'canopy', 405, 284], [7, 'north', 735, 284], [14, 'canopy', 405, 565], [19, 'canopy', 405, 284]],
  };
  return (Object.keys(schedules) as AnchorNpcId[]).map((id) => {
    const schedule = schedules[id];
    let index = 0;
    for (let i = 0; i < schedule.length; i++) if (hour >= schedule[i][0]) index = i;
    const [start, district, x, y] = schedule[index], end = schedule[index + 1]?.[0] ?? 20;
    return { id, district, x: x + Math.round(Math.sin((hour - start + minute / 100) / Math.max(1, end - start) * Math.PI) * 12), y };
  });
}
export function anchorLifeAction(state: GameState, action: string, npc?: AnchorNpcId): string {
  const life = state.anchorProgress.life!;
  if (action === 'none' || action === 'plant' || action === 'lamp' || action === 'rug') {
    life.furniture = action; return 'Home furniture updated.';
  }
  if (action.startsWith('discover:')) {
    const district = action.slice(9);
    if (!ANCHOR_DISCOVERIES[district]) return 'Unknown discovery.';
    life.discoveries ??= [];
    if (life.discoveries.includes(district)) return ANCHOR_DISCOVERIES[district];
    life.discoveries.push(district); life.xp += 10;
    return `${ANCHOR_DISCOVERIES[district]} +10 XP.`;
  }
  if (action === 'accept' && life.quest === 'available') { life.quest = 'accepted'; return 'Workshop check accepted.'; }
  if (action === 'inspect' && life.quest === 'accepted') { life.quest = 'checked'; return 'Manifold checked. Report back to Elenar.'; }
  if ((action === 'report' || action === 'report_cash') && npc === 'elenar' && life.quest === 'checked') {
    life.quest = 'complete'; life.xp += 50; life.relationships.elenar = Math.min(100, (life.relationships.elenar || 0) + 10);
    life.kitUnlocked = action === 'report'; state.credits += action === 'report' ? 75 : 125;
    return action === 'report' ? 'Workshop check complete. +75 CR, +50 XP and Survey Kit unlocked.' : 'Workshop check complete. +125 CR and +50 XP.';
  }
  if (action === 'talk' && npc) { life.relationships[npc] = Math.min(100, (life.relationships[npc] || 0) + 1); return 'Conversation recorded.'; }
  if (action === 'buy_kit' && life.quest === 'complete' && !life.kitUnlocked) {
    if (state.credits < 100) return 'Survey Kit costs 100 CR.';
    state.credits -= 100; life.kitUnlocked = true; return 'Survey Kit purchased.';
  }
  if (action === 'equip' && life.kitUnlocked) { life.equipment = life.equipment === 'standard' ? 'survey_kit' : 'standard'; return `Equipped ${life.equipment === 'survey_kit' ? 'Survey Kit' : 'standard gear'}.`; }
  if (action === 'standard' || action === 'amber' || action === 'teal') { life.decor = action; return 'Home furnishing updated.'; }
  return 'No change.';
}
