import { createMarketForPoi, HUB_CHAINS, STATION_CHAINS } from './economy';
import { getGoodDef, type GoodId } from './goods';
import { ensurePoiEconomicStructures } from './industry';
import { INITIAL_PRICES } from './initialPrices';
import { hashSeed, mulberry32, pick, randRange } from './rng';
import { TRAIT_IDS } from './traits';
import type {
  CentralConfigKind,
  CrewMember,
  CrewRank,
  CrewRole,
  FacilityCapability,
  FactionContract,
  FactionId,
  HubArchetype,
  NeighborSectorMarker,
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

const MOON_SUFFIXES = ['a', 'b', 'c'];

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
        detail: 'Low risk · Extracts Ferronium & Telemetry Data',
        riskPct: 12,
        creditsMult: 0,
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
        creditsMult: 0,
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
        creditsMult: 0,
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
        creditsMult: 0,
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
        detail: 'Low risk · Large Research Data haul',
        riskPct: 12,
        creditsMult: 0,
        dataReward: 16 + d * 4,
        dmReward: 1,
        logText: `Decoded ancient star charts embedded in ${n}'s monolith.`,
      },
      {
        id: 'awaken',
        label: 'Pulse Beacon Frequency',
        detail: 'Moderate risk · Dark Matter surge & Aetherium sample',
        riskPct: 28,
        creditsMult: 0,
        dataReward: 12 + d * 3,
        dmReward: 2 + Math.floor(d / 2),
        goodReward: { id: 'aetherium', qty: 1 },
        logText: `Synchronized with the ${n} monolith—an energy wave swept the hull!`,
      },
    ],
  },
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

const STAR_PAIRS: Array<{
  cfg: CentralConfigKind;
  a: { cls: string; color: string; r: number };
  b?: { cls: string; color: string; r: number };
  c?: { cls: string; color: string; r: number };
}> = [
  { cfg: 'single', a: { cls: 'G-Type Yellow', color: '#ffd984', r: 22 } },
  { cfg: 'single', a: { cls: 'O-Type Blue Giant', color: '#7cc4ff', r: 25 } },
  { cfg: 'single', a: { cls: 'K-Type Amber', color: '#ffb469', r: 20 } },
  { cfg: 'single', a: { cls: 'M-Type Crimson', color: '#ff7a7a', r: 19 } },
  {
    cfg: 'binary',
    a: { cls: 'A-Type Azure Twin', color: '#8de4ff', r: 17 },
    b: { cls: 'K-Type Companion', color: '#ffb469', r: 12 },
  },
  {
    cfg: 'binary',
    a: { cls: 'B-Type Blue Primary', color: '#64f4df', r: 18 },
    b: { cls: 'M-Type Red Dwarf', color: '#ff7a7a', r: 11 },
  },
  {
    cfg: 'ternary',
    a: { cls: 'F-Type Primary', color: '#fff0c4', r: 16 },
    b: { cls: 'K-Type Secondary', color: '#ffb469', r: 11 },
    c: { cls: 'M-Type Outer Companion', color: '#ff7a7a', r: 8 },
  },
  {
    cfg: 'black_hole',
    a: { cls: 'Singularity Core', color: '#b78cff', r: 18 },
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

export function calculateDistanceLy(ax: number, ay: number, bx: number, by: number): number {
  const distPx = Math.hypot(bx - ax, by - ay);
  return Number((distPx / INITIAL_PRICES.prototype.pxPerLy).toFixed(1));
}

export function createUnenteredSystemPlaceholder(): StarSystem {
  return {
    isBinary: false,
    centralConfig: 'single',
    classification: 'Uncharted — Enter system to survey structure',
    stars: [],
    pois: [],
    randomSpawnCount: 0,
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
      description: 'Transient resource pocket drifting between orbits. Yields Cargo Minerals and Research Data.',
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

export function buildHubMeta(archetype: HubArchetype, depth: number): PlanetHubMeta {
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
    outpostStorage: {},
    outpostReserved: {},
    outpostCargoModules: 0,
    outpostCapabilities: archetype === 'Industrial' ? ['outpost_fab', 'refinery'] : ['outpost_fab'],
    market: createMarketForPoi(chain.produces, chain.consumes, depth, 'hub'),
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

  let pairChoice = STAR_PAIRS[0];
  if (!isAnchor) {
    const roll = rng();
    if (biome === 'Void Rift' || (biome === 'Dark Matter Vein' && roll < 0.45)) {
      pairChoice = STAR_PAIRS[7]; // black_hole
    } else if (roll < 0.16) {
      pairChoice = STAR_PAIRS[6]; // ternary
    } else if (roll < 0.44) {
      pairChoice = STAR_PAIRS[4 + Math.floor(rng() * 2)]; // binary
    } else {
      pairChoice = STAR_PAIRS[Math.floor(rng() * 4)]; // single
    }
  }

  const centralConfig = pairChoice.cfg;
  const isBinary = centralConfig === 'binary' || centralConfig === 'ternary';

  let stars: StarBody[];
  if (centralConfig === 'black_hole') {
    stars = [
      {
        name: `${nodeName} Singularity`,
        spectralClass: pairChoice.a.cls,
        color: pairChoice.a.color,
        radius: pairChoice.a.r,
        orbitRadius: 0,
        angleDeg: 0,
      },
    ];
  } else if (centralConfig === 'ternary' && pairChoice.b && pairChoice.c) {
    stars = [
      {
        name: `${nodeName} A`,
        spectralClass: pairChoice.a.cls,
        color: pairChoice.a.color,
        radius: pairChoice.a.r,
        orbitRadius: 18,
        angleDeg: 0,
      },
      {
        name: `${nodeName} B`,
        spectralClass: pairChoice.b.cls,
        color: pairChoice.b.color,
        radius: pairChoice.b.r,
        orbitRadius: 24,
        angleDeg: 135,
      },
      {
        name: `${nodeName} C`,
        spectralClass: pairChoice.c.cls,
        color: pairChoice.c.color,
        radius: pairChoice.c.r,
        orbitRadius: 28,
        angleDeg: 255,
      },
    ];
  } else if (pairChoice.b) {
    stars = [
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
    ];
  } else {
    stars = [
      {
        name: `${nodeName} Prime`,
        spectralClass: pairChoice.a.cls,
        color: pairChoice.a.color,
        radius: pairChoice.a.r,
        orbitRadius: 0,
        angleDeg: 0,
      },
    ];
  }

  const classification =
    centralConfig === 'black_hole'
      ? 'Black-Hole Accretion System'
      : centralConfig === 'ternary'
        ? `Ternary Star (${pairChoice.a.cls.split(' ')[0]} + Dual Companions)`
        : centralConfig === 'binary'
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
    const moonCount = isAnchor && i === 0 ? 1 : Math.floor(rng() * 3);

    let hub: PlanetHubMeta | undefined;
    if (sub.habitableBias && (!hubPlaced || rng() < 0.55)) {
      const arch = isAnchor && i === 1 ? 'Frontier' : sub.habitableBias;
      hub = buildHubMeta(arch, depth);
      hubPlaced = true;
    }

    const planetId = `planet-${i}`;
    pois.push({
      id: planetId,
      kind: 'planet',
      persistent: true,
      name: `${nodeName} ${ROMAN[i]}`,
      subtitle: `Unconfirmed ${sub.name}`,
      description: `Unconfirmed ${sub.name} orbiting within ${nodeName}. Survey the surface to reveal local conditions and installations.`,
      orbitRadius: orbitR,
      angleDeg: angle,
      x,
      y,
      color: sub.color,
      size: sub.name === 'Gas Giant' ? 12 : Math.round(randRange(rng, 8, 11)),
      hasRings,
      moons: moonCount,
      explored: false,
      installationsRevealed: false,
      commercialFacilityDiscovered: false,
      hasCommercialInfrastructure: Boolean(hub),
      yieldMult: Number((sub.mult * (1 + (depth - 1) * 0.16)).toFixed(2)),
      dataBonus: 5 + depth,
      dmBonus: 0,
      lastHarvestedAt: 0,
      consumed: false,
      hub,
    });

    // Generate independently selectable Moon POIs around this planet
    for (let m = 0; m < moonCount; m++) {
      const moonAng = (m * 2.15 + 0.55);
      const moonDist = 23 + m * 6;
      const mx = Math.round(x + Math.cos(moonAng) * moonDist);
      const my = Math.round(y + Math.sin(moonAng) * moonDist);
      const hasSurveyStation = m === 0 && (isAnchor || rng() < 0.4);
      pois.push({
        id: `${planetId}-moon-${m}`,
        kind: 'moon',
        persistent: true,
        parentPlanetId: planetId,
        name: `${nodeName} ${ROMAN[i]}-${MOON_SUFFIXES[m] || m + 1}`,
        subtitle: hasSurveyStation ? 'Surveyable Moon (Regolith Relay)' : 'Natural Satellite',
        description: `Independently navigable moon orbiting ${nodeName} ${ROMAN[i]}. Inspect & survey to collect ore samples or establish a lunar outpost cache.`,
        orbitRadius: orbitR,
        angleDeg: angle,
        x: mx,
        y: my,
        color: '#dcebff',
        size: 5,
        explored: false,
        installationsRevealed: false,
        yieldMult: Number((1.15 + depth * 0.12).toFixed(2)),
        dataBonus: 4 + depth,
        dmBonus: 0,
        lastHarvestedAt: 0,
        consumed: false,
      });
    }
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
  const stCapabilities: FacilityCapability[] =
    specialty === 'Research'
      ? ['ordinary_engineering', 'advanced_engineering', 'research_lab']
      : specialty === 'Mining' || specialty === 'Refinery'
        ? ['ordinary_engineering', 'refinery']
        : ['ordinary_engineering'];

  pois.push({
    id: 'poi-base-0',
    kind: 'base',
    persistent: true,
    name: `${nodeName} ${pick(rng, BASE_NAMES[specialty])}`,
    subtitle: `${specialty} Station`,
    description: `Orbital ${specialty} station. Dock to repair, manage independent Station Storage, perform facility upgrades, and trade supply chains.`,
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
    explored: true,
    installationsRevealed: true,
    commercialFacilityDiscovered: true,
    hasCommercialInfrastructure: true,
    station: {
      level: 1,
      specialty,
      faction: isAnchor ? 'league' : stationFaction(specialty),
      claimed: false,
      lastDockAt: 0,
      assignedCrewId: null,
      warehouse: {},
      reservedCargo: {},
      storageCapacity: INITIAL_PRICES.prototype.stationBaseStorageCap,
      capabilities: stCapabilities,
      market: createMarketForPoi(stChain.produces, stChain.consumes, depth, 'station'),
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

  resolveSystemChartLayout(pois, rng, isAnchor);

  return {
    isBinary,
    centralConfig,
    classification,
    stars,
    pois,
    randomSpawnCount: randCount,
  };
}

const CHART_ANCHOR_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [210, 148], [692, 148], [228, 378], [674, 378],
  [450, 96], [450, 424], [142, 266], [758, 266],
  [318, 122], [582, 122], [312, 404], [588, 404],
  [124, 150], [776, 150], [124, 386], [776, 386],
];

function isClearChartPoint(
  x: number,
  y: number,
  placed: ReadonlyArray<{ x: number; y: number }>,
  minGap: number,
): boolean {
  if (x < 92 || x > 808 || y < 74 || y > 436) return false;
  if (Math.hypot(x - 450, y - 260) < 92) return false;
  return placed.every((p) => Math.hypot(x - p.x, y - p.y) >= minGap);
}

function resolveSystemChartLayout(pois: SystemPoi[], rng: () => number, isAnchor: boolean): void {
  const primaries = pois.filter((p) => p.kind !== 'moon');
  const moonsByParent = new Map<string, SystemPoi[]>();
  for (const p of pois) {
    if (p.kind === 'moon' && p.parentPlanetId) {
      const list = moonsByParent.get(p.parentPlanetId) ?? [];
      list.push(p);
      moonsByParent.set(p.parentPlanetId, list);
    }
  }

  // Spread curated chart slots deterministically so systems look balanced and intentional
  const slotOrder = [...CHART_ANCHOR_SLOTS];
  if (!isAnchor) {
    for (let i = slotOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [slotOrder[i], slotOrder[j]] = [slotOrder[j], slotOrder[i]];
    }
  }

  const placed: Array<{ x: number; y: number }> = [];
  const usedSlots = new Set<number>();

  // Assign generous non-overlapping positions to planets, station, asteroid clusters, and random POIs
  for (const poi of primaries) {
    const minGap = poi.kind === 'asteroids' ? 112 : poi.kind === 'planet' || poi.kind === 'base' ? 104 : 88;
    let chosen: { x: number; y: number } | null = null;

    for (let s = 0; s < slotOrder.length; s++) {
      if (usedSlots.has(s)) continue;
      const [sx, sy] = slotOrder[s];
      const jx = isAnchor ? 0 : Math.round((rng() - 0.5) * 26);
      const jy = isAnchor ? 0 : Math.round((rng() - 0.5) * 18);
      const cx = sx + jx;
      const cy = sy + jy;
      if (isClearChartPoint(cx, cy, placed, minGap)) {
        chosen = { x: cx, y: cy };
        usedSlots.add(s);
        break;
      }
    }

    if (!chosen) {
      // Spiral/grid fallback with relaxed spacing if a system has unusually many POIs
      for (const gap of [minGap, 84, 72, 60]) {
        for (let gy = 84; gy <= 426 && !chosen; gy += 34) {
          for (let gx = 104; gx <= 796 && !chosen; gx += 42) {
            if (isClearChartPoint(gx, gy, placed, gap)) chosen = { x: gx, y: gy };
          }
        }
        if (chosen) break;
      }
    }

    if (chosen) {
      poi.x = chosen.x;
      poi.y = chosen.y;
      const dx = (poi.x - 450) / 1.42;
      const dy = (poi.y - 260) / 0.84;
      poi.orbitRadius = Math.max(40, Math.round(Math.hypot(dx, dy)));
      poi.angleDeg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
    }
    placed.push({ x: poi.x, y: poi.y });
  }

  // Place each moon cleanly orbiting right beside its parent, oriented away from other POIs
  for (const [parentId, moons] of moonsByParent) {
    const parent = pois.find((p) => p.id === parentId);
    if (!parent) continue;
    const baseAngle = Math.atan2(parent.y - 260, parent.x - 450);
    for (let m = 0; m < moons.length; m++) {
      const moon = moons[m];
      const dist = 34 + m * 8;
      let mx = Math.round(parent.x + Math.cos(baseAngle + m * 1.15) * dist);
      let my = Math.round(parent.y + Math.sin(baseAngle + m * 1.15) * dist);
      for (let step = 0; step < 12; step++) {
        const ang = baseAngle + step * ((Math.PI * 2) / 12) + m * 0.6;
        const cx = Math.round(parent.x + Math.cos(ang) * dist);
        const cy = Math.round(parent.y + Math.sin(ang) * dist);
        const valid =
          cx >= 52 && cx <= 848 && cy >= 48 && cy <= 468 &&
          Math.hypot(cx - 450, cy - 260) >= 68 &&
          placed.every((p) => (p.x === parent.x && p.y === parent.y) || Math.hypot(cx - p.x, cy - p.y) >= 42);
        if (valid) { mx = cx; my = cy; break; }
      }
      moon.x = mx;
      moon.y = my;
      moon.orbitRadius = parent.orbitRadius;
      moon.angleDeg = parent.angleDeg;
      placed.push({ x: mx, y: my });
    }
  }
}

export function ensureNodeSystem(node: SectorNode, depth: number, seed: number): StarSystem {
  if (node.entered && node.system && node.system.stars.length > 0) {
    for (const poi of node.system.pois) {
      ensurePoiEconomicStructures(seed, depth, node, poi);
    }
    return node.system;
  }
  const sys = generateStarSystem(depth, seed ^ (node.id === 0 ? 101 : node.id * 977), node.name, node.biome);
  node.system = sys;
  node.entered = true;
  for (const poi of sys.pois) {
    ensurePoiEconomicStructures(seed, depth, node, poi);
  }
  return sys;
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
  const name =
    depth === 1
      ? INITIAL_PRICES.prototype.startingSectorName
      : `${pick(rng, SECTOR_PREFIXES)} ${pick(rng, SECTOR_SUFFIXES)}`;
  const nebulaTint = pick(rng, NEBULA_TINTS);

  // Variable sector dimensions per sector (no hard rendered walls)
  const width = 900 + Math.round(rng() * 140);
  const height = 520 + Math.round(rng() * 80);
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2);

  // Clustered + sparse distribution (9 to 13 systems)
  const count = Math.min(13, 9 + Math.floor((depth - 1) / 2));
  const coords: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];

  // Create 2 cluster anchors + sparse outliers so distribution feels organic & uneven
  const clusterA = {
    x: cx - randRange(rng, 180, 270),
    y: cy - randRange(rng, 70, 145),
  };
  const clusterB = {
    x: cx + randRange(rng, 190, 285),
    y: cy + randRange(rng, 45, 140),
  };

  for (let i = 1; i < count; i++) {
    let px: number;
    let py: number;
    if (i <= 2) {
      // Near inner halo (reachable with starter 11 LY warp drive!)
      const ang = (i === 1 ? -0.6 : 2.3) + randRange(rng, -0.35, 0.35);
      const rad = randRange(rng, 118, 162);
      px = cx + Math.cos(ang) * rad * 1.1;
      py = cy + Math.sin(ang) * rad * 0.85;
    } else if (i <= 5) {
      // Cluster A
      px = clusterA.x + randRange(rng, -92, 92);
      py = clusterA.y + randRange(rng, -76, 76);
    } else if (i <= 8) {
      // Cluster B
      px = clusterB.x + randRange(rng, -96, 96);
      py = clusterB.y + randRange(rng, -78, 78);
    } else {
      // Sparse deep/isolated outer frontier nodes
      const ang = randRange(rng, 0, Math.PI * 2);
      const rad = randRange(rng, 225, 345);
      px = cx + Math.cos(ang) * rad * 1.15;
      py = cy + Math.sin(ang) * rad * 0.68;
    }
    coords.push({
      x: Math.max(76, Math.min(width - 76, px)),
      y: Math.max(68, Math.min(height - 68, py)),
    });
  }

  for (let iter = 0; iter < 18; iter++) {
    for (let i = 1; i < count; i++) {
      for (let j = 0; j < count; j++) {
        if (i === j) continue;
        const dx = coords[i].x - coords[j].x;
        const dy = coords[i].y - coords[j].y;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist = j === 0 ? 112 : 88;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.45;
          coords[i].x = Math.max(76, Math.min(width - 76, coords[i].x + (dx / dist) * push));
          coords[i].y = Math.max(68, Math.min(height - 68, coords[i].y + (dy / dist) * push));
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
      const anchorNode: SectorNode = {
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
        entered: true,
        scansCount: 1,
        dmDeposit: 0,
        anomaly: null,
        system: generateStarSystem(depth, seed ^ 101, anchorName, 'Anchor Beacon'),
      };
      for (const poi of anchorNode.system.pois) {
        ensurePoiEconomicStructures(seed, depth, anchorNode, poi);
      }
      return anchorNode;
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
      // On sector entry only the starting system (id=0) is visible; all other systems begin hidden in fog.
      revealed: false,
      charted: false,
      entered: false,
      scansCount: 0,
      dmDeposit,
      anomaly: createAnomaly(rng, depth, nodeName, biome),
      system: createUnenteredSystemPlaceholder(),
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

  // Outer-rim neighboring sector markers (detected when scanning near outer sector)
  const neighborAngles = [randRange(rng, 18, 62), randRange(rng, 195, 245)];
  const neighborMarkers: NeighborSectorMarker[] = neighborAngles.map((deg, idx) => {
    const rad = (deg * Math.PI) / 180;
    const rx = cx + Math.cos(rad) * (width * 0.44);
    const ry = cy + Math.sin(rad) * (height * 0.42);
    const targetDepth = depth + 1;
    const nextRng = mulberry32(seed ^ hashSeed(targetDepth * 7919 + idx * 31));
    const nName = `${pick(nextRng, SECTOR_PREFIXES)} ${pick(nextRng, SECTOR_SUFFIXES)}`;
    return {
      id: `nbr-${depth}-${idx}`,
      targetDepth,
      name: idx === 0 ? nName : `${nName} Fringe`,
      x: Math.round(rx),
      y: Math.round(ry),
      distanceLy: 12.5 + idx * 4.5,
      discovered: false,
      angleDeg: Math.round(deg),
    };
  });

  return { depth, seed, name, nebulaTint, width, height, nodes, edges, neighborMarkers };
}

export function generateFactionContracts(depth: number, seed: number): FactionContract[] {
  const rng = mulberry32(seed ^ hashSeed(`contracts-${depth}`));
  const leagueGood: GoodId = pick(rng, ['rations', 'water', 'medicines']);
  const guildGood: GoodId = pick(rng, ['photonic_circuits', 'sparklight', 'industrial_chemicals']);
  const syndicateGood: GoodId = pick(rng, ['ferronium', 'precision_alloys', 'rarium']);
  const shipPartsGood: GoodId = 'ship_components';

  const buildFreight = (
    idx: number,
    factionId: FactionId,
    faction: string,
    goodId: GoodId,
    qty: number,
    titlePrefix: string,
    description: string,
    durationSec: number,
    repReward: number,
  ): FactionContract => {
    const def = getGoodDef(goodId);
    const freightPayout = Math.round(def.baseCredits * qty * (1.28 + depth * 0.08));
    return {
      id: `ctr-freight-${depth}-${idx}-${hashSeed(`${seed}-${idx}`)}`,
      factionId,
      faction,
      title: `${titlePrefix}: ${qty}x ${def.name}`,
      description,
      kind: 'deliver_good',
      creditCost: 0,
      goodId,
      goodQty: qty,
      dataReward: 0,
      dmReward: 0,
      creditReward: freightPayout,
      repReward,
      durationSec,
      status: 'available',
    };
  };

  return [
    buildFreight(
      1,
      'league',
      'Frontier League',
      leagueGood,
      3,
      'Colony Supply Delivery',
      'Deliver life-support provisions to docked League quartermasters (paid from station treasury).',
      20,
      12,
    ),
    buildFreight(
      2,
      'guild',
      'Aethel Science Guild',
      guildGood,
      guildGood === 'photonic_circuits' ? 1 : 2,
      'Research Requisition',
      'Deliver physical instrumentation or reagents to docked Guild procurement.',
      28,
      14,
    ),
    buildFreight(
      3,
      'syndicate',
      'Iron Belt Syndicate',
      syndicateGood,
      syndicateGood === 'rarium' ? 2 : 3,
      'Refined Hull & Alloy Order',
      'Supply physical structural metals and alloys to docked Syndicate dockmasters.',
      24,
      13,
    ),
    buildFreight(
      4,
      'league',
      'Frontier League',
      shipPartsGood,
      1,
      'Drydock Assemblies Contract',
      'Deliver precision Ship Components manufactured at an industrial facility.',
      32,
      16,
    ),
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
