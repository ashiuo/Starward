export type GoodCategory = 'good' | 'mineral';

export type GoodRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type GoodId =
  | 'rations'
  | 'water'
  | 'plants'
  | 'vitamins'
  | 'medicines'
  | 'stardust_ore'
  | 'sparklight'
  | 'ferronium'
  | 'rarium'
  | 'aetherium'
  | 'voidium';

export interface GoodDef {
  id: GoodId;
  name: string;
  category: GoodCategory;
  rarity: GoodRarity;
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
    rarity: 'Common',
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
    rarity: 'Common',
    baseCredits: 16,
    weight: 1,
    color: '#6ec7f8',
    description: 'De-ionized cryo-melt essential for life support and hydroponic domes.',
    usage: 'Resupplies crew hydration (+Morale), establishes outposts, and sells high at dry colonies.',
    refineData: 0,
    refineDm: 0,
  },
  plants: {
    id: 'plants',
    name: 'Hydro-Plants',
    category: 'good',
    rarity: 'Uncommon',
    baseCredits: 32,
    weight: 1,
    color: '#5eead4',
    description: 'Bio-engineered oxygenating flora that keep deep-space crews sharp.',
    usage: 'Boosts Crew XP & Morale in transit; prized by barren industrial colonies.',
    refineData: 2,
    refineDm: 0,
  },
  vitamins: {
    id: 'vitamins',
    name: 'Bio-Vitamins',
    category: 'good',
    rarity: 'Uncommon',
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
    rarity: 'Rare',
    baseCredits: 64,
    weight: 1,
    color: '#f472b6',
    description: 'Field trauma packs, cryo-stabilizers, and anti-spore pharmaceuticals.',
    usage: 'Fully heals injured crew (+45 HP), settles Medical Outposts, and yields top trade margins.',
    refineData: 4,
    refineDm: 0,
  },
  stardust_ore: {
    id: 'stardust_ore',
    name: 'Stardust Ore',
    category: 'mineral',
    rarity: 'Common',
    baseCredits: 24,
    weight: 1,
    color: '#ffd166',
    description: 'Luminous silicate gravel mined from inner asteroid debris belts.',
    usage: 'Refines cleanly into Credits at Refinery Stations or trades in bulk at Hubs.',
    refineData: 1,
    refineDm: 0,
  },
  sparklight: {
    id: 'sparklight',
    name: 'Sparklight',
    category: 'mineral',
    rarity: 'Uncommon',
    baseCredits: 46,
    weight: 1,
    color: '#64f4df',
    description: 'Photonic crystal filaments that pulse inside warp-lens optics.',
    usage: 'Refines for Credits + Research Data or powers high-value sensor contracts.',
    refineData: 4,
    refineDm: 0,
  },
  ferronium: {
    id: 'ferronium',
    name: 'Ferronium',
    category: 'mineral',
    rarity: 'Uncommon',
    baseCredits: 52,
    weight: 2,
    color: '#94b8e8',
    description: 'High-tensile starship alloy ore forged inside shattered planet cores.',
    usage: 'Used to claim Stations, patch Hull damage in flight, and build Ship Hull Tiers.',
    refineData: 2,
    refineDm: 0,
  },
  rarium: {
    id: 'rarium',
    name: 'Rarium',
    category: 'mineral',
    rarity: 'Rare',
    baseCredits: 98,
    weight: 2,
    color: '#ffb469',
    description: 'Dense rare-earth metal sought by Core Citadels and Dockyards alike.',
    usage: 'High-credit trade cargo and premium material for Mk.3–Mk.4 Station expansions.',
    refineData: 6,
    refineDm: 0,
  },
  aetherium: {
    id: 'aetherium',
    name: 'Aetherium',
    category: 'mineral',
    rarity: 'Epic',
    baseCredits: 168,
    weight: 2,
    color: '#b78cff',
    description: 'Phase-resonant mineral lattice humming with sub-space harmonics.',
    usage: 'Refines into heavy Credits + Research Data or trades for steep Citadel payouts.',
    refineData: 12,
    refineDm: 0,
  },
  voidium: {
    id: 'voidium',
    name: 'Voidium',
    category: 'mineral',
    rarity: 'Legendary',
    baseCredits: 295,
    weight: 3,
    color: '#ff7a7a',
    description: 'Ultra-rare singularity isotope harvested from deep-sector belts and rifts.',
    usage: 'Commands the highest Credit price in the frontier and refines directly into Dark Matter.',
    refineData: 16,
    refineDm: 1,
  },
};

export const GOODS_LIST: GoodDef[] = Object.values(GOODS_CATALOG);
export const COLONY_GOODS: GoodDef[] = GOODS_LIST.filter((g) => g.category === 'good');
export const MINERALS_LIST: GoodDef[] = GOODS_LIST.filter((g) => g.category === 'mineral');

export function getGoodDef(id: GoodId): GoodDef {
  return GOODS_CATALOG[id];
}
