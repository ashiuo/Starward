import { createMarketForPoi, HUB_CHAINS, STATION_CHAINS } from './economy';
import type { GoodId } from './goods';
import { INITIAL_PRICES } from './initialPrices';
import { hashSeed, mulberry32, pick, randRange } from './rng';
import { TRAIT_IDS } from './traits';
import type {
  CrewMember,
  CrewRank,
  CrewRole,
  FactionContract,
  FactionId,
  HubArchetype,
  NodeBiome,
  PlanetHubMeta,
  SectorAnomaly,
  SectorEdge,
  SectorNode,
  StarBody,
  StarSector,
  StarSystem,
  StationSpecialty,
  SystemPoi,
} from './types';

const SECTOR_PREFIXES = [
  'Helios', 'Vega', 'Kestrel', 'Nyx', 'Aethel', 'Cygnus', 'Lyra', 'Ophiuch',
  'Sable', 'Orin', 'Thule', 'Cetus', 'Eridan', 'Vesper', 'Solace', 'Draco',
];

const SECTOR_SUFFIXES = [
  'Corridor', 'Expanse', 'Drift', 'Caldera', 'Reach', 'Shroud', 'Basin', 'Verge',
];

const NODE_NAMES = [
  'Vanth', 'Pelagos', 'Cinder', 'Aurelia', 'Kallisto', 'Tarsis', 'Mire', 'Nereid',
  'Vespera', 'Onyx', 'Boreal', 'Halcyon', 'Zephyr', 'Thalos', 'Khor', 'Icarus',
  'Siren', 'Pyre', 'Calypso', 'Veridian', 'Asteria', 'Hyperion', 'Nadir', 'Umbra',
];

const NEBULA_TINTS = ['#3b82f6', '#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

const BIOME_PALETTE: Record<NodeBiome, { color: string; risk: number; mult: number }> = {
  'Anchor Beacon': { color: '#64f4df', risk: 0, mult: 1.0 },
  'Cryo-World': { color: '#7cc4ff', risk: 1, mult: 1.2 },
  'Shattered Ring': { color: '#ffb469', risk: 2, mult: 1.45 },
  'Dark Matter Vein': { color: '#b78cff', risk: 2, mult: 1.65 },
  'Derelict Station': { color: '#9ec5ff', risk: 2, mult: 1.55 },
  'Ancient Monolith': { color: '#64f4df', risk: 3, mult: 1.9 },
  'Nebula Drift': { color: '#f472b6', risk: 1, mult: 1.35 },
  'Void Rift': { color: '#ff7a7a', risk: 3, mult: 2.2 },
};

const HUB_PROFILES: Record<
  HubArchetype,
  { surplus: GoodId[]; demand: GoodId[]; label: string; faction: FactionId }
> = {
  Agrarian: {
    surplus: ['rations', 'water', 'plants'],
    demand: ['ferronium', 'sparklight', 'medicines'],
    label: 'Agrarian Dome Hub',
    faction: 'league',
  },
  Industrial: {
    surplus: ['ferronium', 'stardust_ore', 'rarium'],
    demand: ['rations', 'water', 'vitamins'],
    label: 'Foundry & Mining Hub',
    faction: 'syndicate',
  },
  Medical: {
    surplus: ['vitamins', 'medicines', 'plants'],
    demand: ['sparklight', 'aetherium', 'water'],
    label: 'Bio-Medical Habitat',
    faction: 'league',
  },
  Frontier: {
    surplus: ['water', 'stardust_ore', 'rations'],
    demand: ['medicines', 'rarium', 'voidium'],
    label: 'Frontier Trade Port',
    faction: 'league',
  },
  Research: {
    surplus: ['sparklight', 'vitamins', 'aetherium'],
    demand: ['voidium', 'rarium', 'plants'],
    label: 'Orbital Science Enclave',
    faction: 'guild',
  },
};

const ANOMALY_TEMPLATES: Array<{
  title: string;
  desc: string;
  biomes: NodeBiome[];
  choices: (depth: number, nodeName: string) => SectorAnomaly['choices'];
}> = [
  {
    title: 'Collapsed Dyson Relay',
    desc: 'Half-shattered solar mirrors still channel faint dimensional energy.',
    biomes: ['Shattered Ring', 'Derelict Station', 'Anchor Beacon'],
    choices: (d, n) => [
      {
        id: 'harvest',
        label: 'Siphon Capacitor Core',
        detail: 'Low risk · Extracts clean Credits, Ferronium & Telemetry Data',
        riskPct: 12,
        creditsMult: 95,
        dataReward: 6 + d * 2,
        dmReward: 0,
        goodReward: { id: 'ferronium', qty: 2 },
        logText: `Siphoned residual power and Ferronium plating from ${n}'s collapsed relay.`,
      },
      {
        id: 'breach',
        label: 'Overload & Breach Containment',
        detail: 'Moderate risk · High chance of Dark Matter & Sparklight',
        riskPct: 34,
        creditsMult: 155,
        dataReward: 10 + d * 3,
        dmReward: 1 + Math.floor(d / 2),
        goodReward: { id: 'sparklight', qty: 2 },
        logText: `Breached the containment lattice at ${n}, recovering Dark Matter!`,
      },
    ],
  },
  {
    title: 'Crystalline Void Echo',
    desc: 'A resonant lattice hums inside the crust, bending local starlight.',
    biomes: ['Dark Matter Vein', 'Cryo-World', 'Void Rift'],
    choices: (d, n) => [
      {
        id: 'scan',
        label: 'Harmonic Resonance Scan',
        detail: 'Low risk · Research Data & Aetherium sample',
        riskPct: 12,
        creditsMult: 75,
        dataReward: 12 + d * 3,
        dmReward: 0,
        goodReward: { id: 'aetherium', qty: 1 },
        logText: `Recorded harmonic telemetry from ${n}'s crystalline echo.`,
      },
      {
        id: 'extract',
        label: 'Laser-Core Extraction',
        detail: 'High risk · Volatile Dark Matter & Voidium extraction',
        riskPct: 38,
        creditsMult: 185,
        dataReward: 8 + d * 2,
        dmReward: 2 + Math.floor(d / 2),
        goodReward: { id: d >= 2 ? 'voidium' : 'rarium', qty: 1 },
        logText: `Extracted a pristine Dark Matter cluster from ${n}!`,
      },
    ],
  },
  {
    title: 'Sleeping Star-Monolith',
    desc: 'Obsidian geometry orbits silently, broadcasting pre-collapse coordinates.',
    biomes: ['Ancient Monolith', 'Nebula Drift', 'Void Rift'],
    choices: (d, n) => [
      {
        id: 'decode',
        label: 'Translate Star Glyphs',
        detail: 'Low risk · Large Research Data haul & reveals nearby systems',
        riskPct: 12,
        creditsMult: 85,
        dataReward: 16 + d * 4,
        dmReward: 1,
        logText: `Decoded ancient star charts embedded in ${n}'s monolith.`,
      },
      {
        id: 'awaken',
        label: 'Pulse Beacon Frequency',
        detail: 'Moderate risk · Massive Credit surge & Dark Matter',
        riskPct: 28,
        creditsMult: 220,
        dataReward: 12 + d * 3,
        dmReward: 2 + Math.floor(d / 2),
        goodReward: { id: 'aetherium', qty: 1 },
        logText: `Synchronized with the ${n} monolith—an energy wave swept the hull!`,
      },
    ],
  },
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

const STAR_PAIRS: Array<{ a: { cls: string; color: string; r: number }; b?: { cls: string; color: string; r: number } }> = [
  { a: { cls: 'G-Type Yellow', color: '#ffd984', r: 22 } },
  { a: { cls: 'O-Type Blue Giant', color: '#7cc4ff', r: 25 } },
  { a: { cls: 'K-Type Amber', color: '#ffb469', r: 20 } },
  { a: { cls: 'M-Type Crimson', color: '#ff7a7a', r: 19 } },
  {
    a: { cls: 'A-Type Azure Twin', color: '#8de4ff', r: 17 },
    b: { cls: 'K-Type Companion', color: '#ffb469', r: 12 },
  },
  {
    a: { cls: 'B-Type Blue Primary', color: '#64f4df', r: 18 },
    b: { cls: 'M-Type Red Dwarf', color: '#ff7a7a', r: 11 },
  },
  {
    a: { cls: 'Binary Pulsar Pair', color: '#c4a6ff', r: 15 },
    b: { cls: 'White Dwarf Echo', color: '#eaf6ff', r: 10 },
  },
];

const PLANET_SUBTYPES: Array<{ name: string; color: string; mult: number; habitableBias: HubArchetype | null }> = [
  { name: 'Verdant Exoplanet', color: '#5eead4', mult: 1.32, habitableBias: 'Agrarian' },
  { name: 'Oceanic Sphere', color: '#64f4df', mult: 1.28, habitableBias: 'Medical' },
  { name: 'Basalt Frontier World', color: '#ffb469', mult: 1.25, habitableBias: 'Industrial' },
  { name: 'Cryo-World Colony', color: '#7cc4ff', mult: 1.2, habitableBias: 'Research' },
  { name: 'Gas Giant', color: '#b78cff', mult: 1.45, habitableBias: null },
];

const BASE_NAMES: Record<StationSpecialty, string[]> = {
  Mining: ['Extractor Rig', 'Belt Foundry', 'Core Quarry'],
  Refinery: ['Smelter Array', 'Catalyst Refinery', 'Ore Crucible'],
  Orbital: ['Starport Hub', 'Orbital Exchange', 'Transit Bastion'],
  Research: ['Observatory Lab', 'Telemetry Spire', 'Deep Array'],
};

const STATION_SPECIALTIES: StationSpecialty[] = ['Mining', 'Refinery', 'Orbital', 'Research'];
const ASTEROID_NAMES = ['Silicate Belt', 'Ferric Asteroid Belt', 'Kestrel Debris Belt', 'Sparklight Ring'];

function orbitCoords(orbitRadius: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.round(450 + Math.cos(rad) * orbitRadius * 1.42),
    y: Math.round(260 + Math.sin(rad) * orbitRadius * 0.84),
  };
}

export function createRandomSystemPoi(
  rng: () => number,
  depth: number,
  nodeName: string,
  seq: number,
): SystemPoi {
  const roll = rng();
  const orbitRadius = Math.round(randRange(rng, 92, 224));
  const angleDeg = Math.round(randRange(rng, 12, 348));
  const { x, y } = orbitCoords(orbitRadius, angleDeg);

  if (roll < 0.55) {
    return {
      id: `poi-dep-${hashSeed(`${nodeName}-${seq}-${rng()}`)}`,
      kind: 'deposit',
      persistent: false,
      name: pick(rng, ['Rich Ore Seam', 'Frozen Ice Comet', 'Drift Crystal Vein', 'Salvage Freight Pod']),
      subtitle: 'Drifting Deposit',
      description: 'Transient resource pocket drifting between orbits. Yields Credits, Cargo Minerals, and Research Data.',
      orbitRadius,
      angleDeg,
      x,
      y,
      color: '#ffd166',
      size: 7.5,
      yieldMult: Number((1 + depth * 0.14).toFixed(2)),
      dataBonus: 4 + depth,
      dmBonus: rng() < 0.16 ? 1 : 0,
      lastHarvestedAt: 0,
      consumed: false,
    };
  }

  const encTpl = pick(rng, ANOMALY_TEMPLATES);
  return {
    id: `poi-enc-${hashSeed(`${nodeName}-${seq}-${rng()}`)}`,
    kind: 'encounter',
    persistent: false,
    name: pick(rng, ['Unidentified Vessel', 'Card Contact Beacon', 'Rogue Prospectors', 'Vault Capsule']),
    subtitle: 'Rolling Encounter',
    description: 'Active deep-space contact. Draw from the Rolling Exploration Deck to resolve or claim salvage.',
    orbitRadius,
    angleDeg,
    x,
    y,
    color: '#ff7a7a',
    size: 8.5,
    yieldMult: Number((1.35 + depth * 0.18).toFixed(2)),
    dataBonus: 8 + depth * 2,
    dmBonus: 1,
    lastHarvestedAt: 0,
    consumed: false,
    encounter: {
      id: `sys-enc-${hashSeed(`${nodeName}-${seq}-${rng()}`)}`,
      title: encTpl.title,
      description: encTpl.desc,
      resolved: false,
      choices: encTpl.choices(depth, nodeName),
    },
  };
}

function buildHubMeta(archetype: HubArchetype, depth: number): PlanetHubMeta {
  const prof = HUB_PROFILES[archetype];
  const chain = HUB_CHAINS[archetype];
  return {
    archetype,
    faction: prof.faction,
    surplus: [...prof.surplus],
    demand: [...prof.demand],
    outpostSettled: false,
    outpostLevel: 0,
    outpostCrewId: null,
    market: createMarketForPoi(chain.produces, chain.consumes, depth),
  };
}

function stationFaction(spec: StationSpecialty): FactionId {
  if (spec === 'Mining' || spec === 'Refinery') return 'syndicate';
  if (spec === 'Research') return 'guild';
  return 'league';
}

export function generateStarSystem(
  depth: number,
  seed: number,
  nodeName: string,
  biome: NodeBiome,
): StarSystem {
  const rng = mulberry32(seed ^ hashSeed(`sys-${depth}-${nodeName}`));
  const isAnchor = biome === 'Anchor Beacon';

  const pairChoice = isAnchor
    ? STAR_PAIRS[0]
    : rng() < 0.38
      ? STAR_PAIRS[4 + Math.floor(rng() * 3)]
      : STAR_PAIRS[Math.floor(rng() * 4)];

  const isBinary = Boolean(pairChoice.b);
  const stars: StarBody[] = pairChoice.b
    ? [
        {
          name: `${nodeName} A`,
          spectralClass: pairChoice.a.cls,
          color: pairChoice.a.color,
          radius: pairChoice.a.r,
          orbitRadius: 22,
          angleDeg: 25,
        },
        {
          name: `${nodeName} B`,
          spectralClass: pairChoice.b.cls,
          color: pairChoice.b.color,
          radius: pairChoice.b.r,
          orbitRadius: 22,
          angleDeg: 205,
        },
      ]
    : [
        {
          name: `${nodeName} Prime`,
          spectralClass: pairChoice.a.cls,
          color: pairChoice.a.color,
          radius: pairChoice.a.r,
          orbitRadius: 0,
          angleDeg: 0,
        },
      ];

  const classification = isBinary
    ? `Binary Star (${pairChoice.a.cls.split(' ')[0]} + ${pairChoice.b!.cls.split(' ')[0]})`
    : `${pairChoice.a.cls} Star`;

  const pois: SystemPoi[] = [];

  const planetCount = isAnchor ? 3 : 2 + Math.floor(rng() * 3);
  const planetOrbits = [94, 138, 182, 224];
  let hubPlaced = false;

  for (let i = 0; i < planetCount; i++) {
    const sub = i === 0 && isAnchor ? PLANET_SUBTYPES[0] : pick(rng, PLANET_SUBTYPES);
    const orbitR = planetOrbits[i];
    const angle = Math.round(randRange(rng, 22, 338));
    const { x, y } = orbitCoords(orbitR, angle);
    const hasRings = sub.name === 'Gas Giant' || rng() < 0.24;

    let hub: PlanetHubMeta | undefined;
    if (sub.habitableBias && (!hubPlaced || rng() < 0.55)) {
      const arch = isAnchor && i === 1 ? 'Frontier' : sub.habitableBias;
      hub = buildHubMeta(arch, depth);
      hubPlaced = true;
    }

    pois.push({
      id: `planet-${i}`,
      kind: 'planet',
      persistent: true,
      name: `${nodeName} ${ROMAN[i]}`,
      subtitle: hub ? HUB_PROFILES[hub.archetype].label : `Fixed ${sub.name}`,
      description: hub
        ? `Habitable world with a live ${hub.archetype} market supply chain. Buy surpluses low, trade scarcities or hoards high, and settle Outposts.`
        : `Uninhabited ${sub.name} orbiting ${nodeName}. Survey with Probes or Crew for telemetry & Credits.`,
      orbitRadius: orbitR,
      angleDeg: angle,
      x,
      y,
      color: sub.color,
      size: sub.name === 'Gas Giant' ? 12 : Math.round(randRange(rng, 8, 11)),
      hasRings,
      moons: Math.floor(rng() * 3),
      yieldMult: Number((sub.mult * (1 + (depth - 1) * 0.16)).toFixed(2)),
      dataBonus: 5 + depth,
      dmBonus: 0,
      lastHarvestedAt: 0,
      consumed: false,
      hub,
    });
  }

  const baseOrbit = 118;
  const baseAngle = Math.round(randRange(rng, 40, 320));
  const basePos = orbitCoords(baseOrbit, baseAngle);
  const specialty: StationSpecialty = isAnchor
    ? 'Orbital'
    : biome === 'Shattered Ring'
      ? 'Mining'
      : biome === 'Ancient Monolith'
        ? 'Research'
        : pick(rng, STATION_SPECIALTIES);
  const stChain = STATION_CHAINS[specialty];

  pois.push({
    id: 'poi-base-0',
    kind: 'base',
    persistent: true,
    name: `${nodeName} ${pick(rng, BASE_NAMES[specialty])}`,
    subtitle: `${specialty} Station`,
    description: `Orbital ${specialty} station. Dock to repair & recharge, refine ores, claim ownership & warehouse goods to hoard supply chains.`,
    orbitRadius: baseOrbit,
    angleDeg: baseAngle,
    x: basePos.x,
    y: basePos.y,
    color: '#9ec5ff',
    size: 10.5,
    yieldMult: Number((1.25 + depth * 0.14).toFixed(2)),
    dataBonus: 7 + depth * 2,
    dmBonus: 0,
    lastHarvestedAt: 0,
    consumed: false,
    station: {
      level: 1,
      specialty,
      faction: stationFaction(specialty),
      claimed: isAnchor,
      lastDockAt: 0,
      assignedCrewId: null,
      warehouse: {},
      market: createMarketForPoi(stChain.produces, stChain.consumes, depth),
    },
  });

  if (isAnchor || biome === 'Shattered Ring' || rng() < 0.9) {
    const astOrbit = 160;
    const astAngle = (baseAngle + 150) % 360;
    const astPos = orbitCoords(astOrbit, astAngle);
    pois.push({
      id: 'poi-ast-0',
      kind: 'asteroids',
      persistent: true,
      name: `${nodeName} ${pick(rng, ASTEROID_NAMES)}`,
      subtitle: 'Sweeping Asteroid Belt',
      description: 'Dense orbital belt rich in Stardust Ore, Sparklight, Ferronium, and deep -ium veins. Launch a Rolling Mining Run or dispatch a Probe.',
      orbitRadius: astOrbit,
      angleDeg: astAngle,
      beltSpanDeg: Math.round(randRange(rng, 72, 118)),
      x: astPos.x,
      y: astPos.y,
      color: '#ffb469',
      size: 10.5,
      yieldMult: Number((1.45 + depth * 0.16).toFixed(2)),
      dataBonus: 4 + depth,
      dmBonus: rng() < 0.32 ? 1 : 0,
      lastHarvestedAt: 0,
      consumed: false,
    });
  }

  const randCount = 2;
  for (let i = 0; i < randCount; i++) {
    pois.push(createRandomSystemPoi(rng, depth, nodeName, i + 1));
  }

  return {
    isBinary,
    classification,
    stars,
    pois,
    randomSpawnCount: randCount,
  };
}

function createAnomaly(rng: () => number, depth: number, nodeName: string, biome: NodeBiome): SectorAnomaly | null {
  if (biome === 'Anchor Beacon') return null;
  const guaranteed = biome === 'Ancient Monolith' || biome === 'Void Rift' || biome === 'Dark Matter Vein';
  if (!guaranteed && rng() > 0.58) return null;
  const matching = ANOMALY_TEMPLATES.filter((t) => t.biomes.includes(biome));
  const tpl = matching.length ? pick(rng, matching) : pick(rng, ANOMALY_TEMPLATES);
  return {
    id: `anom-${hashSeed(`${depth}-${nodeName}-${rng()}`)}`,
    title: tpl.title,
    description: tpl.desc,
    resolved: false,
    choices: tpl.choices(depth, nodeName),
  };
}

export function generateSector(depth: number, seed: number): StarSector {
  const rng = mulberry32(seed ^ hashSeed(depth * 7919));
  const name = `${pick(rng, SECTOR_PREFIXES)} ${pick(rng, SECTOR_SUFFIXES)}`;
  const nebulaTint = pick(rng, NEBULA_TINTS);
  const count = Math.min(11, 7 + Math.floor((depth - 1) / 2));

  const coords: Array<{ x: number; y: number }> = [{ x: 450, y: 260 }];
  for (let i = 1; i < count; i++) {
    const angle = (i / (count - 1)) * Math.PI * 2 + randRange(rng, -0.28, 0.28);
    const radius = i <= 3 ? randRange(rng, 118, 175) : randRange(rng, 185, 320);
    const x = Math.max(85, Math.min(815, 450 + Math.cos(angle) * radius * 1.16));
    const y = Math.max(72, Math.min(448, 260 + Math.sin(angle) * radius * 0.72));
    coords.push({ x, y });
  }

  for (let iter = 0; iter < 18; iter++) {
    for (let i = 1; i < count; i++) {
      for (let j = 0; j < count; j++) {
        if (i === j) continue;
        const dx = coords[i].x - coords[j].x;
        const dy = coords[i].y - coords[j].y;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist = j === 0 ? 115 : 102;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.45;
          coords[i].x = Math.max(82, Math.min(818, coords[i].x + (dx / dist) * push));
          coords[i].y = Math.max(70, Math.min(450, coords[i].y + (dy / dist) * push));
        }
      }
    }
  }

  const usedNames = new Set<string>(['Helios Anchor']);
  const biomes: NodeBiome[] = [
    'Cryo-World',
    'Shattered Ring',
    'Dark Matter Vein',
    'Derelict Station',
    'Ancient Monolith',
    'Nebula Drift',
    'Void Rift',
  ];

  const nodes: SectorNode[] = coords.map((pos, idx) => {
    if (idx === 0) {
      const anchorName = depth === 1 ? 'Helios Anchor' : `Anchor ${depth}`;
      return {
        id: 0,
        name: anchorName,
        biome: 'Anchor Beacon',
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        color: BIOME_PALETTE['Anchor Beacon'].color,
        size: 13,
        hasRings: true,
        moons: 0,
        riskTier: 0,
        rewardMult: 1,
        revealed: true,
        charted: true,
        scansCount: 1,
        dmDeposit: 0,
        anomaly: null,
        system: generateStarSystem(depth, seed ^ 101, anchorName, 'Anchor Beacon'),
      };
    }

    const rawName = pick(rng, NODE_NAMES);
    const nodeName = usedNames.has(rawName) ? `${rawName}-${idx + 1}` : rawName;
    usedNames.add(nodeName);

    const biome = idx === count - 1 ? (rng() > 0.45 ? 'Void Rift' : 'Ancient Monolith') : pick(rng, biomes);
    const meta = BIOME_PALETTE[biome];
    const dmDeposit = biome === 'Dark Matter Vein' ? 2 + Math.floor(depth / 2) : biome === 'Void Rift' ? 1 : 0;

    return {
      id: idx,
      name: nodeName,
      biome,
      x: Math.round(pos.x),
      y: Math.round(pos.y),
      color: meta.color,
      size: Math.round(randRange(rng, 7, 11)),
      hasRings: biome === 'Shattered Ring' || rng() < 0.24,
      moons: Math.floor(rng() * 3),
      riskTier: meta.risk,
      rewardMult: Number((meta.mult * (1 + (depth - 1) * 0.22)).toFixed(2)),
      revealed: false,
      charted: false,
      scansCount: 0,
      dmDeposit,
      anomaly: createAnomaly(rng, depth, nodeName, biome),
      system: generateStarSystem(depth, seed ^ (idx * 977), nodeName, biome),
    };
  });

  const edges: SectorEdge[] = [];
  const connected = new Set<number>([0]);
  const remaining = new Set<number>(nodes.slice(1).map((n) => n.id));
  while (remaining.size > 0) {
    let bestFrom = 0;
    let bestTo = -1;
    let bestDist = Infinity;
    for (const u of connected) {
      for (const v of remaining) {
        const d = Math.hypot(nodes[u].x - nodes[v].x, nodes[u].y - nodes[v].y);
        if (d < bestDist) {
          bestDist = d;
          bestFrom = u;
          bestTo = v;
        }
      }
    }
    edges.push({ from: bestFrom, to: bestTo });
    connected.add(bestTo);
    remaining.delete(bestTo);
  }

  let loopsAdded = 0;
  for (let i = 1; i < nodes.length && loopsAdded < 2; i++) {
    for (let j = i + 2; j < nodes.length && loopsAdded < 2; j++) {
      const exists = edges.some((e) => (e.from === i && e.to === j) || (e.from === j && e.to === i));
      if (!exists && Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < 190) {
        edges.push({ from: i, to: j });
        loopsAdded++;
      }
    }
  }

  for (const e of edges) {
    if (e.from === 0) nodes[e.to].revealed = true;
    if (e.to === 0) nodes[e.from].revealed = true;
  }

  return { depth, seed, name, nebulaTint, nodes, edges };
}

export function generateFactionContracts(depth: number, seed: number): FactionContract[] {
  const rng = mulberry32(seed ^ hashSeed(`contracts-${depth}`));
  const deliverGood: GoodId = pick(rng, ['rations', 'water', 'medicines', 'sparklight', 'rarium']);
  const deliverQty = deliverGood === 'rarium' ? 2 : 3;

  return [
    {
      id: `ctr-data-${depth}-${hashSeed(`${seed}-1`)}`,
      factionId: 'guild',
      faction: 'Aethel Science Guild',
      title: 'Telemetry Grant Contract',
      description: 'Fund orbital sensor arrays with Credits to synthesize verified Research Data.',
      kind: 'data_buy',
      creditCost: 110 + depth * 45,
      dataReward: 24 + depth * 8,
      dmReward: 0,
      creditReward: 0,
      repReward: 10,
      durationSec: 35,
      status: 'available',
    },
    {
      id: `ctr-dm-${depth}-${hashSeed(`${seed}-2`)}`,
      factionId: 'syndicate',
      faction: 'Iron Belt Syndicate',
      title: 'Dark Matter Containment Order',
      description: 'Commission a timed particle synthesis window for stabilized Dark Matter.',
      kind: 'dm_buy',
      creditCost: 260 + depth * 110,
      dataReward: 8 + depth * 3,
      dmReward: 2 + Math.floor(depth / 2),
      creditReward: 0,
      repReward: 12,
      durationSec: 55,
      status: 'available',
    },
    {
      id: `ctr-freight-${depth}-${hashSeed(`${seed}-3`)}`,
      factionId: 'league',
      faction: 'Frontier League',
      title: `Urgent Freight: ${deliverQty}x ${deliverGood.replace('_', ' ')}`,
      description: 'Deliver colony supplies or refined ores from your Cargo Hold for a steep payout.',
      kind: 'deliver_good',
      creditCost: 0,
      goodId: deliverGood,
      goodQty: deliverQty,
      dataReward: 10 + depth * 3,
      dmReward: deliverGood === 'rarium' ? 1 : 0,
      creditReward: 240 + depth * 90,
      repReward: 14,
      durationSec: 20,
      status: 'available',
    },
    {
      id: `ctr-bounty-${depth}-${hashSeed(`${seed}-4`)}`,
      factionId: 'syndicate',
      faction: 'Iron Belt Syndicate',
      title: 'Sector Raider Bounty Sweep',
      description: 'Back a Syndicate-League patrol contract against outer belt claim jumpers.',
      kind: 'bounty_hunt',
      creditCost: 60 + depth * 20,
      dataReward: 12 + depth * 4,
      dmReward: depth >= 2 ? 1 : 0,
      creditReward: 195 + depth * 75,
      repReward: 15,
      durationSec: 28,
      status: 'available',
    },
  ];
}

const CREW_NAMES = [
  'Vega', 'Orin', 'Tala', 'Kess', 'Joren', 'Mira', 'Dax', 'Ilya',
  'Nova', 'Rho', 'Sable', 'Teo', 'Yara', 'Zed', 'Aya', 'Bram',
  'Cael', 'Lyra', 'Soren', 'Nadia', 'Kael', 'Vesper',
];

export const ROLE_META: Record<CrewRole, { color: string; bonus: string }> = {
  Pilot: { color: '#64f4df', bonus: '+Piloting · Faster transit, extra Card Control & hazard evasion' },
  Prospector: { color: '#ffb469', bonus: '+Mining · Higher asteroid yield & rare -ium mineral chance' },
  Quartermaster: { color: '#ffd166', bonus: '+Trade · Better Hub buy/sell margins & contract dividends' },
  Engineer: { color: '#7cc4ff', bonus: '+Engineering · Passive hull repair, station bonus & probe speed' },
  Medic: { color: '#f472b6', bonus: '+Medical · Converts Vitamins/Meds into healing & boosts Research Data' },
};

function pickUniqueTraits(rng: () => number, count: number): string[] {
  const pool = [...TRAIT_IDS];
  const chosen: string[] = [];
  while (chosen.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }
  return chosen;
}

export function generateStartingCaptain(seed: number): CrewMember {
  const rng = mulberry32(seed ^ 0x4b1d29);
  const name = pick(rng, ['Kael Vance', 'Nova Thorne', 'Cael Reyes', 'Tala Mercer']);
  return {
    id: `captain-${hashSeed(`${seed}-${name}`)}`,
    name,
    rank: 'Captain',
    role: 'Pilot',
    traits: pickUniqueTraits(rng, 2),
    level: 1,
    xp: 0,
    xpNext: INITIAL_PRICES.crewBaseXpNext,
    hp: 100,
    morale: 95,
    color: '#64f4df',
    portraitSeed: Math.floor(rng() * 100000),
    assignment: { kind: 'ship' },
  };
}

export function generateCrewCandidates(
  seed: number,
  existingNames: string[],
  rankFilter?: 'Officer' | 'Crew',
  count = 4,
): CrewMember[] {
  const rng = mulberry32(seed);
  const roles: CrewRole[] = ['Pilot', 'Prospector', 'Quartermaster', 'Engineer', 'Medic'];
  const pool = CREW_NAMES.filter((n) => !existingNames.includes(n));
  const out: CrewMember[] = [];
  for (let i = 0; i < count; i++) {
    const rank: CrewRank = rankFilter ?? (i === 0 || i === 2 ? 'Officer' : 'Crew');
    const role = roles[(i + Math.floor(rng() * roles.length)) % roles.length];
    const baseName = pool.length
      ? pool.splice(Math.floor(rng() * pool.length), 1)[0]
      : `Explorer-${Math.floor(rng() * 90 + 10)}`;
    const traitCount = rank === 'Officer' ? 2 : rng() < 0.35 ? 2 : 1;
    out.push({
      id: `crew-${hashSeed(`${seed}-${i}-${baseName}-${rank}`)}`,
      name: baseName,
      rank,
      role,
      traits: pickUniqueTraits(rng, traitCount),
      level: 1,
      xp: 0,
      xpNext: INITIAL_PRICES.crewBaseXpNext,
      hp: 100,
      morale: 85,
      color: ROLE_META[role].color,
      portraitSeed: Math.floor(rng() * 100000),
      assignment: { kind: 'ship' },
    });
  }
  return out;
}
