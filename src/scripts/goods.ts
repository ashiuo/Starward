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
    rarity: 'Common',
    classification: 'Physical Consumable Cargo',
    origin: 'Agrarian & Frontier Colony Hubs, Orbital Supply Stations',
    productionMethod: 'Synthesized & vacuum-sealed nutrient packs fabricated from hydroponic harvests',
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
    classification: 'Physical Consumable Cargo',
    origin: 'Agrarian, Medical & Frontier Hubs, Orbital Stations',
    productionMethod: 'Cryo-melt glacial harvesting & closed-loop de-ionized filtration',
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
    classification: 'Physical Bio-Cargo',
    origin: 'Agrarian & Medical Colony Bio-Domes',
    productionMethod: 'Zero-G aeroponic & misted-bed orbital cultivation',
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
    classification: 'Physical Medical Cargo',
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
    rarity: 'Rare',
    classification: 'Physical Medical Cargo',
    origin: 'Medical Colony Trauma Labs',
    productionMethod: 'Automated sterile synthesis of cryo-stabilizers & trauma kits',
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
    classification: 'Physical Raw Mineral',
    origin: 'Orbital Asteroid Belts, Industrial/Frontier Hubs, Mining Stations',
    productionMethod: 'Belt cutter-beam extraction, probe sweeps & mineral deposits',
    baseCredits: 24,
    weight: 1,
    color: '#ffd166',
    description: 'Luminous silicate gravel mined from inner asteroid debris belts.',
    usage: 'Refines cleanly into Credits at Refinery Stations, smelts into Ferronium at Outposts, or trades in bulk.',
    refineData: 1,
    refineDm: 0,
  },
  sparklight: {
    id: 'sparklight',
    name: 'Sparklight',
    category: 'mineral',
    rarity: 'Uncommon',
    classification: 'Physical Crystalline Mineral',
    origin: 'Asteroid Belts, Research Hubs, Mining/Refinery/Research Stations',
    productionMethod: 'Resonance harvesting from photonic crystal asteroid veins',
    baseCredits: 46,
    weight: 1,
    color: '#64f4df',
    description: 'Photonic crystal filaments that pulse inside warp-lens optics.',
    usage: 'Refines for Credits + Research Data, upgrades Advanced Reactor Coils & Scanners, or trades high.',
    refineData: 4,
    refineDm: 0,
  },
  ferronium: {
    id: 'ferronium',
    name: 'Ferronium',
    category: 'mineral',
    rarity: 'Uncommon',
    classification: 'Physical Structural Alloy Ore',
    origin: 'Asteroid Belts, Industrial Hubs, Mining Stations, Outpost Smelters',
    productionMethod: 'Deep-core asteroid mining or Outpost smelting (2x Stardust Ore → 1x Ferronium)',
    baseCredits: 52,
    weight: 2,
    color: '#94b8e8',
    description: 'High-tensile starship alloy ore forged inside shattered planet cores.',
    usage: 'Used to claim Stations, patch Hull damage in flight, and build Ship Hull & Module upgrades.',
    refineData: 2,
    refineDm: 0,
  },
  rarium: {
    id: 'rarium',
    name: 'Rarium',
    category: 'mineral',
    rarity: 'Rare',
    classification: 'Physical Rare-Earth Mineral',
    origin: 'Industrial Hubs, Refinery Stations, Deep Asteroid Veins',
    productionMethod: 'High-heat isotopic separation inside Station Refineries & deep belts',
    baseCredits: 98,
    weight: 2,
    color: '#ffb469',
    description: 'Dense rare-earth metal sought by Core Citadels and Dockyards alike.',
    usage: 'High-credit trade cargo and premium material sought by Research & Citadel markets.',
    refineData: 6,
    refineDm: 0,
  },
  aetherium: {
    id: 'aetherium',
    name: 'Aetherium',
    category: 'mineral',
    rarity: 'Epic',
    classification: 'Physical Sub-Space Mineral',
    origin: 'Research Hubs, Refinery & Research Stations, Outer Belts',
    productionMethod: 'Phase-stabilized resonance extraction in deep sectors & Research facilities',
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
    classification: 'Physical Singularity Isotope',
    origin: 'Deep-Sector Belts, Void Rifts & High-Hazard Anomalies',
    productionMethod: 'Containment harvesting inside deep-sector anomalies and outer belts',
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
  }
  return `<svg class="good-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" data-good-icon="${id}">${shape}</svg>`;
}
