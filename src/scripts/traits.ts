import type { CrewMember } from './types';

export interface TraitDefinition {
  id: string;
  name: string;
  tone: 'positive' | 'mixed';
  summary: string;
  miningMult?: number;
  tradeMult?: number;
  dataMult?: number;
  bountyMult?: number;
  hazardReducePct?: number;
  extraCardControls?: number;
  wageDeltaPct?: number;
}

export const TRAITS_CATALOG: Record<string, TraitDefinition> = {
  broker: {
    id: 'broker',
    name: 'Guild Broker',
    tone: 'positive',
    summary: '+14% Trade payouts & Fleet commerce yield.',
    tradeMult: 0.14,
  },
  driller: {
    id: 'driller',
    name: 'Deep-Core Driller',
    tone: 'positive',
    summary: '+18% Asteroid mining yields & ore vein Credits.',
    miningMult: 0.18,
  },
  astromancer: {
    id: 'astromancer',
    name: 'Astrometric Mind',
    tone: 'positive',
    summary: '+16% Research Data from Radar, Surveys, Anomalies & Recon.',
    dataMult: 0.16,
  },
  hullsmith: {
    id: 'hullsmith',
    name: 'Damage Control',
    tone: 'positive',
    summary: '-12% Card hazard hit chance & reinforces Escort hull.',
    hazardReducePct: 12,
  },
  vigilant: {
    id: 'vigilant',
    name: 'Tactical Vigilance',
    tone: 'positive',
    summary: '+1 Card Control charge per draw & -8% hazard odds.',
    extraCardControls: 1,
    hazardReducePct: 8,
  },
  corsair: {
    id: 'corsair',
    name: 'Bounty Corsair',
    tone: 'positive',
    summary: '+20% Bounty Hunt rewards & -6% hostile ambush risk.',
    bountyMult: 0.2,
    hazardReducePct: 6,
  },
  thrifty: {
    id: 'thrifty',
    name: 'Quartermaster Habit',
    tone: 'positive',
    summary: '-25% recurring 45s Credit payroll wage for this crew member.',
    wageDeltaPct: -25,
  },
  bold: {
    id: 'bold',
    name: 'Void Daredevil',
    tone: 'mixed',
    summary: '+14% Trade & +12% Mining yield, demands +15% higher wage.',
    tradeMult: 0.14,
    miningMult: 0.12,
    wageDeltaPct: 15,
  },
};

export const TRAIT_IDS: string[] = Object.keys(TRAITS_CATALOG);

export function getTraitDef(traitId: string): TraitDefinition {
  return (
    TRAITS_CATALOG[traitId] || {
      id: traitId,
      name: traitId,
      tone: 'positive',
      summary: 'Frontier specialist training.',
    }
  );
}

export function crewMemberWage(c: CrewMember): number {
  if (c.rank === 'Captain') return 0;
  const base = c.rank === 'Officer' ? 18 : 10;
  const lvAdd = (c.level - 1) * (c.rank === 'Officer' ? 4 : 2);
  let wagePct = 100;
  for (const tid of c.traits || []) {
    const def = TRAITS_CATALOG[tid];
    if (def?.wageDeltaPct) wagePct += def.wageDeltaPct;
  }
  return Math.max(4, Math.round(((base + lvAdd) * Math.max(40, wagePct)) / 100));
}

export interface AggregatedTraitEffects {
  miningMult: number;
  tradeMult: number;
  dataMult: number;
  bountyMult: number;
  hazardReducePct: number;
  extraCardControls: number;
}

export function aggregateCrewTraitEffects(crew: CrewMember[]): AggregatedTraitEffects {
  let miningAdd = 0;
  let tradeAdd = 0;
  let dataAdd = 0;
  let bountyAdd = 0;
  let hazardReduce = 0;
  let extraControls = 0;

  for (const member of crew) {
    if (member.hp <= 10) continue;
    const moraleScale = member.morale >= 80 ? 1.15 : member.morale < 40 ? 0.5 : 1.0;
    for (const tid of member.traits || []) {
      const def = TRAITS_CATALOG[tid];
      if (!def) continue;
      if (def.miningMult) miningAdd += def.miningMult * moraleScale;
      if (def.tradeMult) tradeAdd += def.tradeMult * moraleScale;
      if (def.dataMult) dataAdd += def.dataMult * moraleScale;
      if (def.bountyMult) bountyAdd += def.bountyMult * moraleScale;
      if (def.hazardReducePct) hazardReduce += def.hazardReducePct * moraleScale;
      if (def.extraCardControls && member.morale >= 40) extraControls += def.extraCardControls;
    }
  }

  return {
    miningMult: Number((1 + miningAdd).toFixed(2)),
    tradeMult: Number((1 + tradeAdd).toFixed(2)),
    dataMult: Number((1 + dataAdd).toFixed(2)),
    bountyMult: Number((1 + bountyAdd).toFixed(2)),
    hazardReducePct: Math.min(62, Math.round(hazardReduce)),
    extraCardControls: extraControls,
  };
}

export function getShipAssignedCrew(crew: CrewMember[]): CrewMember[] {
  return crew.filter((c) => c.assignment.kind === 'ship');
}

export function aggregateShipTraitEffects(crew: CrewMember[]): AggregatedTraitEffects {
  return aggregateCrewTraitEffects(getShipAssignedCrew(crew));
}
