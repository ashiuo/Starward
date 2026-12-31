import { getStarwardDateParts } from './calendar';
import type { GameState } from './types';

export const ANCHOR_NPCS = {
  elenar: {
    name: 'Elenar',
    role: 'Chief Mechanic · Home Bay',
    lines: [
      'Coffee’s still bitter, floor’s still slick, and your mug’s waiting by the bench. Check the workshop assembly manifold before you jump.',
      'You tuned it by ear again, didn’t you? *She rolls her eyes, smiling.* Take the Survey Kit for the road—or the extra credits if your hull needs padding.',
      'Don’t look so shocked the light’s still on. Somebody has to keep a clean socket ready for when you track stardust back across my bay.',
    ],
  },
  kael: {
    name: 'Kael',
    role: 'Salvage Broker · Lantern Quarter',
    lines: [
      'Used to dodge security drones just to trade me bent coils. Now look at you—picking freight lanes. Check which docks are running short before you buy.',
      'Old parts tell honest stories, kid. Never pay Guild prices when a frontier outpost is hungry for raw ore or clean water.',
    ],
  },
  iona: {
    name: 'Iona',
    role: 'Hydroponics Keeper · Canopy',
    lines: [
      'The upper canopy shifts color when the smelters bank down for dusk. Quietest hour on Anchor, if you know where to stand.',
      'Out on the rim worlds, clean rations are worth more than shiny chrome. Remember where you smelled real dirt first.',
    ],
  },
} as const;

export type AnchorNpcId = keyof typeof ANCHOR_NPCS;

export const ANCHOR_DISCOVERIES: Record<string, string> = {
  canopy: 'A weathered seed vault preserves Anchor’s first real soil samples—and someone scribbled "keep the mint alive" inside the lid.',
  north: 'An old glass panel carries the port founders’ survey marks, worn smooth by decades of wet sleeves.',
  northfreight: 'A stained freight ledger lists an abandoned supply route—and an uncollected crate of tools marked with Elenar’s old shop stamp.',
  lantern: 'Inside a dented brass lantern waits a handwritten alley map, the safest shortcuts from the slums marked in faded chalk.',
  center: 'A darkened brass plate marks the first colony touchdown. Someone polished the corner where workers lean while waiting on rain.',
  foundry: 'A cooled casting bears the stamp of a workshop that closed before you were born—two initials filed cleanly underneath.',
  oldhab: 'A sealed tin capsule holds scrawled notes from Anchor’s earliest tenants: complaints about leaks, recipes for broth, and stubborn hope.',
  south: 'A pitted beacon marker records the port’s earliest departures, each name scratched by a wrench before liftoff.',
  cargo: 'A crumpled shipping manifest hints at a vanished hauler that left the rim lights dark.',
};

export interface ElenarLetter {
  subject: string;
  body: string;
  stamp: string;
}

/**
 * Short, warm post-launch notes waiting on the home terminal as the player explores further out.
 */
export function getElenarLetter(state: GameState): ElenarLetter {
  const discoveries = state.discoveries.length;
  const depth = state.sector.depth;
  const launched = Boolean(state.anchorProgress.story.completed || state.anchorProgress.story.flags.launched);
  const hesitated = Boolean(state.anchorProgress.story.flags.hesitated);
  const questDone = state.anchorProgress.life?.quest === 'complete';

  if (!launched) {
    return {
      subject: 'Don’t forget the jacket',
      stamp: 'Workshop · Bay 4',
      body: 'If you’re reading this upstairs instead of checking the seal lines, I swear I’m shutting off your kettle. Coffee’s hot downstairs whenever you’re ready to talk.',
    };
  }

  if (depth >= 2 || discoveries >= 4) {
    return {
      subject: 'Heard you crossed the rim',
      stamp: `Relay ping · Sector ${depth}`,
      body: `Kael swears somebody matching your ship’s awful paint touch-ups passed a League beacon with ${discoveries} logged finds. I told him you learned to fly right—he just laughed.\n\nKeep the left manifold tight, eat real food, and stop by when you need a floor that doesn’t hum under your heels.`,
    };
  }

  if (questDone || discoveries >= 1) {
    return {
      subject: 'Your mug’s still on the shelf',
      stamp: 'Workshop · After shift',
      body: `Bay 4 feels twice as wide without that hull sitting in the middle of it. I kept your cracked coffee mug right next to the calipers so I stop reaching for two.\n\nSaw your ship clear the outer lane. Proud of you, kid. Even if you still refuse to double-tape your splices.`,
    };
  }

  return {
    subject: hesitated ? 'Glad you took a breath' : 'First light off-world',
    stamp: 'Launch Pad · Morning',
    body: hesitated
      ? 'Took me a minute to stop staring at the empty floodlights after you lifted off. Taking an extra breath before jumping isn’t weakness—it’s how you make sure you come back.\n\nRoom’s staying yours. Lock stays oiled.'
      : 'Rain let up ten minutes after you broke haze. Typical Anchor timing. If your first jump makes the deck shiver, that’s just the manifold bragging about your tuning.\n\nWrite when you find something prettier than rust.',
  };
}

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
