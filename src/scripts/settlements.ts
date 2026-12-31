import { getGoodDef } from './goods';
import { hashSeed, mulberry32 } from './rng';
import type { HubArchetype, StationSpecialty, SystemPoi } from './types';

export interface SettlementContact {
  name: string;
  role: string;
  speakerKey: 'kael' | 'elenar' | 'pilot' | 'local';
  rumor: string;
}

export interface SettlementProfile {
  archetypeLabel: string;
  motto: string;
  marketReason: string;
  sceneKey: 'workshop' | 'launchpad';
  contacts: SettlementContact[];
}

const FIRST_NAMES = ['Maren', 'Tomas', 'Darek', 'Nia', 'Hector', 'Sora', 'Bram', 'Lin', 'Oren', 'Kira', 'Vance', 'Tessa'];
const LAST_NAMES = ['Voss', 'Kerr', 'Mendez', 'Okafor', 'Sato', 'Halvors', 'Bain', 'Cade', 'Reyes', 'Noel', 'Tarn', 'Pike'];

const ARCHETYPE_DETAILS: Record<
  HubArchetype | StationSpecialty | 'Outpost',
  { label: string; mottos: string[]; sceneKey: 'workshop' | 'launchpad'; roles: string[] }
> = {
  Mining: {
    label: 'Mining Boomtown',
    mottos: ['Dust pays the bills; water keeps you alive.', 'Deep veins, short shifts, louder rigs.'],
    sceneKey: 'workshop',
    roles: ['Rig Foreman', 'Ore Broker', 'Shift Mechanic'],
  },
  Industrial: {
    label: 'Foundry Port',
    mottos: ['If it burns clean, it wasn’t forged here.', 'Hot steel, cold rain, steady contracts.'],
    sceneKey: 'workshop',
    roles: ['Bay Chief', 'Salvage Broker', 'Hull Welder'],
  },
  Agrarian: {
    label: 'Agrarian Dome',
    mottos: ['Under cracked glass, green still holds.', 'Soil over steel every season.'],
    sceneKey: 'launchpad',
    roles: ['Dome Warden', 'Seed Trader', 'Water Engineer'],
  },
  Research: {
    label: 'Research Enclave',
    mottos: ['Measure twice. Launch when the static clears.', 'Quiet instruments hear the deep rim.'],
    sceneKey: 'launchpad',
    roles: ['Field Archivist', 'Sensor Tech', 'Supply Clerk'],
  },
  Orbital: {
    label: 'Orbital Trade Port',
    mottos: ['Every hold passes through; few stay empty.', 'Fair rates for punctual captains.'],
    sceneKey: 'launchpad',
    roles: ['Portmaster', 'Dock Broker', 'Fuel Steward'],
  },
  Medical: {
    label: 'Medical Station',
    mottos: ['Clean air, steady hands, honest ledgers.', 'No ship turns away with an empty medbay.'],
    sceneKey: 'launchpad',
    roles: ['Med Officer', 'Supply Broker', 'Dock Warden'],
  },
  Frontier: {
    label: 'Frontier Port',
    mottos: ['Last warm lantern before the deep dark.', 'Patches hold longer when you weld them yourself.'],
    sceneKey: 'launchpad',
    roles: ['Portmaster', 'Salvage Broker', 'Fuel Hand'],
  },
  Refinery: {
    label: 'Refinery Station',
    mottos: ['Crack the rock, bottle the spark.', 'No sparks near the lower tanks.'],
    sceneKey: 'workshop',
    roles: ['Reactor Lead', 'Tank Broker', 'Dock Mechanic'],
  },
  Outpost: {
    label: 'Frontier Outpost',
    mottos: ['Small lights hold back a wide dark.', 'Built by hand. Held by grit.'],
    sceneKey: 'launchpad',
    roles: ['Site Steward', 'Comms Hand', 'Supply Runner'],
  },
};

function buildMarketReason(poi: SystemPoi, fallbackLabel: string): string {
  const market = poi.station?.market || poi.hub?.market;
  if (!market) {
    return `${fallbackLabel} living off local reserves — survey deposits or settle a foothold to unlock regular freight.`;
  }
  const produces = market.produces.slice(0, 2).map((id) => getGoodDef(id).name);
  const consumes = market.consumes.slice(0, 2).map((id) => getGoodDef(id).name);

  if (produces.length && consumes.length) {
    return `Local crews turn out cheap ${produces.join(' & ')}, but are paying high for ${consumes.join(' & ')}.`;
  }
  if (produces.length) {
    return `Surplus ${produces.join(' & ')} stacked along the docks — good spot to load cheap before jumping.`;
  }
  if (consumes.length) {
    return `Dock warehouses are running thin on ${consumes.join(' & ')} — haulers get top rates here.`;
  }
  return `Balanced stocks at this ${fallbackLabel.toLowerCase()} — check neighboring docks for sharper spreads.`;
}

function buildRumor(archetype: HubArchetype | StationSpecialty | 'Outpost', marketReason: string, rng: () => number): string {
  const pool = [
    marketReason,
    `Keep your hull lights low past the outer buoys — freighters have been spotting salvage drifting silent.`,
    `A tired hauler captain left half a ledger behind saying remote rim stations pay double when a shift burns dry.`,
    archetype === 'Mining' || archetype === 'Industrial'
      ? `One rig boss told me his crews work double shifts whenever fresh rations hit the bay.`
      : `Dock hands always remember captains who haul what’s actually needed instead of dumping scrap.`,
  ];
  return pool[Math.floor(rng() * pool.length)];
}

/**
 * Generates a reproducible, atmospheric settlement profile for any civilized planet hub or station.
 */
export function generateSettlementProfile(poi: SystemPoi, sectorSeed: number, nodeId: number): SettlementProfile {
  const seed = hashSeed(`${sectorSeed}:${nodeId}:${poi.id}:settlement`);
  const rng = mulberry32(seed);
  const key: HubArchetype | StationSpecialty | 'Outpost' =
    poi.station?.specialty || poi.hub?.archetype || 'Outpost';
  const meta = ARCHETYPE_DETAILS[key] || ARCHETYPE_DETAILS.Outpost;
  const motto = meta.mottos[Math.floor(rng() * meta.mottos.length)];
  const marketReason = buildMarketReason(poi, meta.label);

  const usedNames = new Set<string>();
  const pickName = () => {
    for (let i = 0; i < 8; i++) {
      const name = `${FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
      if (!usedNames.has(name)) {
        usedNames.add(name);
        return name;
      }
    }
    return 'J. Mercer';
  };

  const contacts: SettlementContact[] = meta.roles.slice(0, 2).map((role, idx) => ({
    name: pickName(),
    role,
    speakerKey: idx === 1 ? 'kael' : 'local',
    rumor: idx === 0 ? marketReason : buildRumor(key, marketReason, rng),
  }));

  return {
    archetypeLabel: meta.label,
    motto,
    marketReason,
    sceneKey: meta.sceneKey,
    contacts,
  };
}
