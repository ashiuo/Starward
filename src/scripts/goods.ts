export type GoodCategory = 'good' | 'mineral';

export type EconomicClass =
  | 'raw_resource'
  | 'intermediate_material'
  | 'finished_good'
  | 'consumable'
  | 'component_equipment'
  | 'special_non_cargo';

export type GoodRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type GoodId =
  | 'rations'
  | 'water'
  | 'plants'
  | 'vitamins'
  | 'medicines'
  | 'stardust_ore'
  | 'volatile_gas'
  | 'sparklight'
  | 'ferronium'
  | 'rarium'
  | 'aetherium'
  | 'voidium'
  | 'industrial_chemicals'
  | 'precision_alloys'
  | 'photonic_circuits'
  | 'ship_components'
  | 'mining_rig';

export type NonCargoResourceId = 'credits' | 'data' | 'darkMatter';

export interface NonCargoResourceDef {
  id: NonCargoResourceId;
  name: string;
  economicClass: 'special_non_cargo';
  unitLabel: string;
  description: string;
}

export const NON_CARGO_RESOURCES_CATALOG: Record<NonCargoResourceId, NonCargoResourceDef> = {
  credits: {
    id: 'credits',
    name: 'Credits',
    economicClass: 'special_non_cargo',
    unitLabel: 'CR',
    description: 'Frontier legal tender currency. Non-physical account ledger balance; cannot occupy cargo holds or warehouses.',
  },
  data: {
    id: 'data',
    name: 'Research Data',
    economicClass: 'special_non_cargo',
    unitLabel: 'Data',
    description: 'Telemetry, astrometric, and laboratory dataset. Non-cargo resource spent on upgrades, claims, and scientific fabrication.',
  },
  darkMatter: {
    id: 'darkMatter',
    name: 'Dark Matter',
    economicClass: 'special_non_cargo',
    unitLabel: 'DM',
    description: 'Exotic containment reserve harvested from rifts, Voidium refining, and sector jumps. Non-cargo strategic reserve.',
  },
};

export interface GoodDef {
  id: GoodId;
  name: string;
  category: GoodCategory;
  economicClass: Exclude<EconomicClass, 'special_non_cargo'>;
  rarity: GoodRarity;
  classification: string;
  origin: string;
  productionMethod: string;
  baseCredits: number;
  weight: number;
  color: string;
  description: string;
  usage: string;
  refineData: number;
  refineDm: number;
}

export const GOODS_CATALOG: Record<GoodId, GoodDef> = {
  rations: {
    id: 'rations',
    name: 'Frontier Rations',
    category: 'good',
    economicClass: 'consumable',
    rarity: 'Common',
    classification: 'Physical Consumable Cargo',
    origin: 'Agrarian & Frontier Colony Hubs, Farms & Orbital Stations',
    productionMethod: 'Farm processing from Hydro-Plants and Purified Water (2× Plants + 1× Water → 3× Rations)',
    baseCredits: 18,
    weight: 1,
    color: '#e6b87d',
    description: 'Vacuum-sealed nutrient blocks built to survive multi-sector transit.',
    usage: 'Feeds shipboard crew (+Morale) and provisions newly settled planet outposts.',
    refineData: 0,
    refineDm: 0,
  },
  water: {
    id: 'water',
    name: 'Purified Water',
    category: 'good',
    economicClass: 'raw_resource',
    rarity: 'Common',
    classification: 'Physical Raw Resource Cargo',
    origin: 'Planetary Cryo-Deposits, Water Extractors & Orbital Stations',
    productionMethod: 'Glacial/subsurface water extraction & closed-loop de-ionized filtration',
    baseCredits: 16,
    weight: 1,
    color: '#6ec7f8',
    description: 'De-ionized cryo-melt essential for life support, chemical synthesis, and hydroponic domes.',
    usage: 'Supplies Farms, Chemical Plants, crew hydration (+Morale), and colony outposts.',
    refineData: 0,
    refineDm: 0,
  },
  plants: {
    id: 'plants',
    name: 'Hydro-Plants',
    category: 'good',
    economicClass: 'intermediate_material',
    rarity: 'Uncommon',
    classification: 'Physical Bio-Feedstock Cargo',
    origin: 'Agrarian & Medical Colony Bio-Domes & Farms',
    productionMethod: 'Aeroponic & misted cultivation (2× Water + 1× Volatile Gas → 3× Hydro-Plants)',
    baseCredits: 32,
    weight: 1,
    color: '#5eead4',
    description: 'Bio-engineered oxygenating flora that feed Ration & Pharmaceutical manufacturing.',
    usage: 'Input for Frontier Rations and Med-Kits, plus boosts Crew XP & Morale in transit.',
    refineData: 2,
    refineDm: 0,
  },
  vitamins: {
    id: 'vitamins',
    name: 'Bio-Vitamins',
    category: 'good',
    economicClass: 'consumable',
    rarity: 'Uncommon',
    classification: 'Physical Medical Consumable Cargo',
    origin: 'Medical & Research Hubs, Orbital & Research Stations',
    productionMethod: 'Biochemical extraction & zero-G micro-encapsulation labs',
    baseCredits: 38,
    weight: 1,
    color: '#a3e635',
    description: 'Micro-dose radiation countermeasures and zero-G metabolic stabilizers.',
    usage: 'Restores +18 Crew HP & +20 Morale; high demand in Asteroid Mining hubs.',
    refineData: 2,
    refineDm: 0,
  },
  medicines: {
    id: 'medicines',
    name: 'Med-Kits & Pharms',
    category: 'good',
    economicClass: 'consumable',
    rarity: 'Rare',
    classification: 'Physical Medical Consumable Cargo',
    origin: 'Medical Colony Trauma Labs & Pharmaceutical Facilities',
    productionMethod: 'Sterile pharmaceutical synthesis (2× Plants + 1× Industrial Chemicals + 1× Water → 2× Medicines)',
    baseCredits: 64,
    weight: 1,
    color: '#f472b6',
    description: 'Field trauma packs, cryo-stabilizers, and anti-spore pharmaceuticals.',
    usage: 'Fully heals injured crew (+45 HP), provisions hazardous colonies, and yields top trade margins.',
    refineData: 4,
    refineDm: 0,
  },
  stardust_ore: {
    id: 'stardust_ore',
    name: 'Stardust Ore',
    category: 'mineral',
    economicClass: 'raw_resource',
    rarity: 'Common',
    classification: 'Physical Raw Mineral Resource',
    origin: 'Natural Asteroid Belts, Planetary Deposits & Mining Facilities',
    productionMethod: 'Cutter-beam extraction & surface Mining rigs from finite mineral deposits',
    baseCredits: 24,
    weight: 1,
    color: '#ffd166',
    description: 'Luminous silicate ore mined from asteroid belts and rocky crusts.',
    usage: 'Smelts into Ferronium inside Refineries (2× Stardust Ore → 1× Ferronium) or sells to industrial buyers.',
    refineData: 1,
    refineDm: 0,
  },
  volatile_gas: {
    id: 'volatile_gas',
    name: 'Volatile Gas',
    category: 'good',
    economicClass: 'raw_resource',
    rarity: 'Common',
    classification: 'Physical Raw Atmospheric Resource',
    origin: 'Gas Giants, Cryo-Moons, Atmospheric Harvesters & Nebula Drifts',
    productionMethod: 'Upper-atmosphere condensation skimming and pressurized cryo-bottling',
    baseCredits: 22,
    weight: 1,
    color: '#7dd3fc',
    description: 'Pressurized nitrogen, ammonia, and noble-gas feedstock harvested from gas envelopes.',
    usage: 'Essential industrial feedstock for Chemical Plants (Industrial Chemicals) and Hydro-Plant bio-domes.',
    refineData: 1,
    refineDm: 0,
  },
  sparklight: {
    id: 'sparklight',
    name: 'Sparklight',
    category: 'mineral',
    economicClass: 'raw_resource',
    rarity: 'Uncommon',
    classification: 'Physical Crystalline Raw Resource',
    origin: 'Asteroid Belts, Crystalline Veins & Mining Stations',
    productionMethod: 'Resonance harvesting from photonic crystal asteroid and lunar veins',
    baseCredits: 46,
    weight: 1,
    color: '#64f4df',
    description: 'Photonic crystal filaments that pulse inside warp-lens optics and photonic wafers.',
    usage: 'Feeds Photonic Circuit fabs, upgrades Scanners & Reactor Coils, or sells to Electronics buyers.',
    refineData: 4,
    refineDm: 0,
  },
  ferronium: {
    id: 'ferronium',
    name: 'Ferronium',
    category: 'mineral',
    economicClass: 'intermediate_material',
    rarity: 'Uncommon',
    classification: 'Physical Refined Structural Alloy',
    origin: 'Station Refineries, Outpost Smelters & Industrial Hubs',
    productionMethod: 'High-heat smelting (2× Stardust Ore → 1× Ferronium) inside Refineries',
    baseCredits: 52,
    weight: 2,
    color: '#94b8e8',
    description: 'High-tensile structural alloy smelted from raw Stardust Ore.',
    usage: 'Feeds Precision Alloys & Photonic Circuits, claims Stations, patches Hulls, and expands Outposts.',
    refineData: 2,
    refineDm: 0,
  },
  rarium: {
    id: 'rarium',
    name: 'Rarium',
    category: 'mineral',
    economicClass: 'raw_resource',
    rarity: 'Rare',
    classification: 'Physical Rare-Earth Raw Resource',
    origin: 'Deep Asteroid Veins, High-Density Moons & Heavy Mining Stations',
    productionMethod: 'Deep-crust isotope extraction from high-tier geological deposits',
    baseCredits: 98,
    weight: 2,
    color: '#ffb469',
    description: 'Dense rare-earth ore prized by Alloy Foundries and Research Citadels.',
    usage: 'Alloyed with Ferronium in Alloy Foundries (2× Ferronium + 1× Rarium → 2× Precision Alloys).',
    refineData: 6,
    refineDm: 0,
  },
  aetherium: {
    id: 'aetherium',
    name: 'Aetherium',
    category: 'mineral',
    economicClass: 'raw_resource',
    rarity: 'Epic',
    classification: 'Physical Sub-Space Raw Resource',
    origin: 'Outer-Sector Veins, Anomaly Belts & Deep Research Outposts',
    productionMethod: 'Phase-stabilized extraction inside deep-sector anomalies and outer mineral belts',
    baseCredits: 168,
    weight: 2,
    color: '#b78cff',
    description: 'Phase-resonant mineral lattice humming with sub-space harmonics.',
    usage: 'Key deep-space material for high-margin trade, high-tier research analysis, and warp research.',
    refineData: 12,
    refineDm: 0,
  },
  voidium: {
    id: 'voidium',
    name: 'Voidium',
    category: 'mineral',
    economicClass: 'raw_resource',
    rarity: 'Legendary',
    classification: 'Physical Singularity Raw Resource',
    origin: 'Deep-Sector Belts, Void Rifts & High-Hazard Deposits',
    productionMethod: 'Containment harvesting inside deep-sector anomalies and outer Void Rifts',
    baseCredits: 295,
    weight: 3,
    color: '#ff7a7a',
    description: 'Ultra-rare singularity isotope harvested from deep-sector belts and rifts.',
    usage: 'Commands premier Citadel trade prices and supports Dark Matter / high-energy research.',
    refineData: 16,
    refineDm: 1,
  },
  industrial_chemicals: {
    id: 'industrial_chemicals',
    name: 'Industrial Chemicals',
    category: 'good',
    economicClass: 'intermediate_material',
    rarity: 'Uncommon',
    classification: 'Physical Intermediate Material',
    origin: 'Chemical Plants, Refinery Complexes & Industrial Hubs',
    productionMethod: 'Catalytic synthesis (2× Water + 1× Volatile Gas → 2× Industrial Chemicals)',
    baseCredits: 48,
    weight: 1,
    color: '#38bdf8',
    description: 'Stabilized etching solvents, electrolytes, and medical synthesis reagents.',
    usage: 'Core intermediate input for Photonic Circuits and Med-Kits & Pharmaceuticals.',
    refineData: 2,
    refineDm: 0,
  },
  precision_alloys: {
    id: 'precision_alloys',
    name: 'Precision Alloys',
    category: 'good',
    economicClass: 'intermediate_material',
    rarity: 'Rare',
    classification: 'Physical Intermediate Material',
    origin: 'Alloy Foundries & Advanced Orbital Yards',
    productionMethod: 'Vacuum-forging (2× Ferronium + 1× Rarium → 2× Precision Alloys)',
    baseCredits: 118,
    weight: 2,
    color: '#cbd5e1',
    description: 'Micro-laminated zero-G structural plates engineered to survive extreme torsion.',
    usage: 'Required by Component Manufacturers (2× Precision Alloys + 1× Photonic Circuits → 1× Ship Components).',
    refineData: 3,
    refineDm: 0,
  },
  photonic_circuits: {
    id: 'photonic_circuits',
    name: 'Photonic Circuits',
    category: 'good',
    economicClass: 'finished_good',
    rarity: 'Rare',
    classification: 'Physical Finished Electronics',
    origin: 'Electronics Factories & Orbital Research Complexes',
    productionMethod: 'Cleanroom fabrication (1× Sparklight + 1× Ferronium + 1× Industrial Chemicals → 2× Photonic Circuits)',
    baseCredits: 96,
    weight: 1,
    color: '#22d3ee',
    description: 'Optical logic boards routing warp telemetry and industrial automation buses.',
    usage: 'Finished electronic goods traded at hubs and assembled into Ship Components.',
    refineData: 4,
    refineDm: 0,
  },
  ship_components: {
    id: 'ship_components',
    name: 'Ship Components',
    category: 'good',
    economicClass: 'component_equipment',
    rarity: 'Epic',
    classification: 'Physical Component & Equipment',
    origin: 'Component Manufacturers & Dockyard Industrial Stations',
    productionMethod: 'Precision assembly (2× Precision Alloys + 1× Photonic Circuits → 1× Ship Components)',
    baseCredits: 365,
    weight: 3,
    color: '#fb923c',
    description: 'Pre-calibrated thruster gimbals, bus regulators, and bulkhead assemblies.',
    usage: 'High-value industrial equipment for dockyard contracts, facility outfitting, and flagship bays.',
    refineData: 6,
    refineDm: 0,
  },
  mining_rig: {
    id: 'mining_rig', name: 'Surface Mining Rig', category: 'good', economicClass: 'component_equipment',
    rarity: 'Rare', classification: 'Deployable Equipment', origin: 'Industrial markets',
    productionMethod: 'Purchased at commercial markets', baseCredits: 280, weight: 3, color: '#e6b66a',
    description: 'A compact deployable rig for extracting surveyed mineral deposits.',
    usage: 'Deploy at a surveyed ore site. Upgrade with ship components and precision alloys.', refineData: 0, refineDm: 0,
  },
};

export const GOODS_LIST: GoodDef[] = Object.values(GOODS_CATALOG);
export const COLONY_GOODS: GoodDef[] = GOODS_LIST.filter((g) => g.category === 'good');
export const MINERALS_LIST: GoodDef[] = GOODS_LIST.filter((g) => g.category === 'mineral');

export function isValidPhysicalGoodId(id: string): id is GoodId {
  return Object.prototype.hasOwnProperty.call(GOODS_CATALOG, id);
}

export function isNonCargoResourceId(id: string): id is NonCargoResourceId {
  return Object.prototype.hasOwnProperty.call(NON_CARGO_RESOURCES_CATALOG, id);
}

export function assertValidPhysicalGood(id: string): GoodId {
  if (isNonCargoResourceId(id)) {
    throw new Error(`Non-cargo resource "${id}" cannot be stored in physical cargo or market stock.`);
  }
  if (!isValidPhysicalGoodId(id)) {
    throw new Error(`Unknown physical good "${id}".`);
  }
  return id;
}

export function sanitizePhysicalGoodsMap(raw: unknown, allowFractional = false): Partial<Record<GoodId, number>> {
  const out: Partial<Record<GoodId, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!isValidPhysicalGoodId(key)) continue;
    const qty = Number(val);
    if (Number.isFinite(qty) && qty > 0) {
      out[key] = allowFractional ? Number(qty.toFixed(4)) : Math.floor(qty);
    }
  }
  return out;
}

export function getGoodDef(id: GoodId): GoodDef {
  return GOODS_CATALOG[id];
}

export function goodIconSvg(id: GoodId, size = 16): string {
  const def = GOODS_CATALOG[id];
  const c = def?.color || '#9ec5ff';
  let shape = '';
  switch (id) {
    case 'rations':
      shape = `
        <rect x="4" y="5" width="16" height="14" rx="3" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
        <line x1="8" y1="10" x2="16" y2="10" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="8" y1="14" x2="13" y2="14" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
      `;
      break;
    case 'water':
      shape = `
        <path d="M12 3.5C12 3.5 6 10.6 6 14.5C6 18.1 8.7 20.5 12 20.5C15.3 20.5 18 18.1 18 14.5C18 10.6 12 3.5 12 3.5Z" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M9.6 14.2C9.6 15.8 10.6 17 12 17.3" stroke="#e6f7ff" stroke-width="1.4" stroke-linecap="round"/>
      `;
      break;
    case 'volatile_gas':
      shape = `
        <rect x="7" y="5" width="10" height="15" rx="4" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
        <path d="M10 3.5H14M9 11C10.5 9.8 13.5 12.2 15 11" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>
      `;
      break;
    case 'plants':
      shape = `
        <path d="M12 20V11" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M12 13C7.2 13 5 10 5 6C9.2 6 12 8.2 12 13Z" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M12 11C12 6.8 15 4.8 19 4.8C19 9 16.5 11 12 11Z" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
      `;
      break;
    case 'vitamins':
      shape = `
        <g transform="rotate(-35 12 12)">
          <rect x="6" y="8" width="12" height="8" rx="4" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
          <line x1="12" y1="8" x2="12" y2="16" stroke="${c}" stroke-width="1.6"/>
          <path d="M8 10.5H10.5" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>
        </g>
      `;
      break;
    case 'medicines':
      shape = `
        <rect x="4" y="4" width="16" height="16" rx="4" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.8"/>
        <path d="M12 7.5V16.5M7.5 12H16.5" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>
      `;
      break;
    case 'stardust_ore':
      shape = `
        <polygon points="12,3.5 19,8 17.5,17 10,20.5 5,15.5 6.5,7.5" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <polyline points="6.5,7.5 12,11.5 19,8" fill="none" stroke="${c}" stroke-width="1.2"/>
        <circle cx="15" cy="14" r="1.2" fill="#fff7d6"/>
      `;
      break;
    case 'sparklight':
      shape = `
        <polygon points="12,2.5 14.8,9.2 21.5,12 14.8,14.8 12,21.5 9.2,14.8 2.5,12 9.2,9.2" fill="${c}" fill-opacity="0.26" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>
        <circle cx="12" cy="12" r="2.1" fill="#e6fffb"/>
      `;
      break;
    case 'ferronium':
      shape = `
        <polygon points="5,15.5 8,7.5 16,7.5 19,15.5" fill="${c}" fill-opacity="0.26" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="7.5" y1="11.5" x2="16.5" y2="11.5" stroke="${c}" stroke-width="1.3"/>
        <circle cx="9.2" cy="14" r="1" fill="#e6f2ff"/>
        <circle cx="14.8" cy="14" r="1" fill="#e6f2ff"/>
      `;
      break;
    case 'rarium':
      shape = `
        <polygon points="12,3.5 18.5,10 15.5,20 8.5,20 5.5,10" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="12,6.5 15,11 12,17 9,11" fill="${c}" fill-opacity="0.35"/>
      `;
      break;
    case 'aetherium':
      shape = `
        <polygon points="12,3 17,12 12,21 7,12" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
        <ellipse cx="12" cy="12" rx="9" ry="3.4" fill="none" stroke="${c}" stroke-width="1.3" transform="rotate(-24 12 12)"/>
      `;
      break;
    case 'voidium':
      shape = `
        <circle cx="12" cy="12" r="5" fill="#180a16" stroke="${c}" stroke-width="2"/>
        <circle cx="12" cy="12" r="8.8" fill="none" stroke="${c}" stroke-width="1.3" stroke-dasharray="3 2.5"/>
        <circle cx="12" cy="12" r="2.1" fill="${c}"/>
      `;
      break;
    case 'industrial_chemicals':
      shape = `
        <path d="M9.5 4H14.5M10.5 4V8.5L6.5 17.5C6.1 18.5 6.8 19.5 7.9 19.5H16.1C17.2 19.5 17.9 18.5 17.5 17.5L13.5 8.5V4" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>
        <line x1="8.2" y1="15" x2="15.8" y2="15" stroke="${c}" stroke-width="1.5"/>
      `;
      break;
    case 'precision_alloys':
      shape = `
        <polygon points="6,6 18,6 16,11 4,11" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
        <polygon points="8,13 20,13 18,18 6,18" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>
      `;
      break;
    case 'photonic_circuits':
      shape = `
        <rect x="6" y="6" width="12" height="12" rx="2" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="1.7"/>
        <rect x="9.5" y="9.5" width="5" height="5" fill="${c}" fill-opacity="0.45"/>
        <path d="M9 3.5V6M15 3.5V6M9 18V20.5M15 18V20.5M3.5 9H6M3.5 15H6M18 9H20.5M18 15H20.5" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>
      `;
      break;
    case 'ship_components':
      shape = `
        <circle cx="12" cy="12" r="4.5" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.8"/>
        <path d="M12 3.5V6.5M12 17.5V20.5M3.5 12H6.5M17.5 12H20.5M6 6L8.2 8.2M15.8 15.8L18 18M18 6L15.8 8.2M8.2 15.8L6 18" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
      `;
      break;
    case 'mining_rig':
      shape = `<path d="M5 18H19V21H5ZM8 17 10 5H14L16 17ZM9 11H15M10 7H14" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`;
      break;
  }
  return `<svg class="good-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" data-good-icon="${id}">${shape}</svg>`;
}

export function goodIllustrationSvg(id: GoodId, size = 64): string {
  const color = GOODS_CATALOG[id].color;
  const gradient = `resource-art-${id}-${size}`;
  const icon = goodIconSvg(id, 38).replace('<svg ', '<svg x="13" y="9" ');
  return `<svg class="resource-illustration" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <radialGradient id="${gradient}">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="28" r="30" fill="url(#${gradient})"/>
    <path d="M11 47 32 39 53 47 32 55Z" fill="${color}" fill-opacity="0.12" stroke="${color}" stroke-opacity="0.42"/>
    <path d="M17 48 32 43 47 48" fill="none" stroke="${color}" stroke-opacity="0.35"/>
    ${icon}
  </svg>`;
}

