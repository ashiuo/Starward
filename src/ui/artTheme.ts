import type { SystemPoi } from '../scripts/types';

/**
 * Shared Industrial Dawn + Deep Space art direction tokens and reusable
 * rendering helpers for Anchor districts, planetary surfaces, and star maps.
 */
export const INDUSTRIAL_DAWN = {
  deepNavy: '#070f1d',
  voidNavy: '#040814',
  slate: '#34434c',
  dustySteel: '#697b83',
  sandstone: '#a58c70',
  warmAmber: '#d6aa62',
  amberGlow: '#f5cf86',
  mutedTeal: '#59b5ae',
  brightTeal: '#64f4df',
  petrolGreen: '#254a43',
  sageJade: '#659481',
  dustyPlum: '#65576d',
  paleMint: '#79b9a6',
  mineralBrown: '#705d50',
  ink: '#131d28',
  hudText: '#edf4ff',
  hudDim: '#96b1d4',
} as const;

export type DistrictId =
  | 'canopy'
  | 'north'
  | 'northfreight'
  | 'lantern'
  | 'center'
  | 'foundry'
  | 'oldhab'
  | 'south'
  | 'cargo';

export type DistrictAmbientKind = 'pollen' | 'mist' | 'steam' | 'sparks' | 'lanterns' | 'dust';

export interface DistrictTheme {
  id: DistrictId;
  wall: string;
  wallShade: string;
  roof: string;
  roofHighlight: string;
  trim: string;
  accent: string;
  windowCool: string;
  windowWarm: string;
  atmosphereTint: string;
  horizonGlow: string;
  groundTint: string;
  ambientKind: DistrictAmbientKind;
  archetype: 'garden' | 'conservatory' | 'freight' | 'market' | 'port' | 'foundry' | 'habitat' | 'cargo';
  banner: string;
}

export const DISTRICT_THEMES: Record<DistrictId, DistrictTheme> = {
  canopy: {
    id: 'canopy',
    wall: '#486853',
    wallShade: '#2d4537',
    roof: '#30493c',
    roofHighlight: '#6f9c73',
    trim: '#7da87f',
    accent: '#8bc98d',
    windowCool: '#6ba59e',
    windowWarm: '#e6be72',
    atmosphereTint: 'rgba(92, 168, 128, 0.08)',
    horizonGlow: 'rgba(130, 198, 146, 0.14)',
    groundTint: '#11271e',
    ambientKind: 'pollen',
    archetype: 'garden',
    banner: 'Cultivated Terraces',
  },
  north: {
    id: 'north',
    wall: '#446878',
    wallShade: '#2b4552',
    roof: '#2c4a59',
    roofHighlight: '#8bc3c8',
    trim: '#89c4c6',
    accent: '#7ee0d5',
    windowCool: '#8bd6df',
    windowWarm: '#edd08c',
    atmosphereTint: 'rgba(104, 198, 206, 0.09)',
    horizonGlow: 'rgba(130, 224, 220, 0.15)',
    groundTint: '#0e242a',
    ambientKind: 'mist',
    archetype: 'conservatory',
    banner: 'Bio-Dome Quarter',
  },
  northfreight: {
    id: 'northfreight',
    wall: '#525c68',
    wallShade: '#343c46',
    roof: '#343f49',
    roofHighlight: '#7c8b99',
    trim: '#c9985a',
    accent: '#e0a95f',
    windowCool: '#5b8399',
    windowWarm: '#e8b367',
    atmosphereTint: 'rgba(166, 140, 108, 0.07)',
    horizonGlow: 'rgba(218, 168, 104, 0.12)',
    groundTint: '#171f27',
    ambientKind: 'dust',
    archetype: 'freight',
    banner: 'North Transfer Yards',
  },
  lantern: {
    id: 'lantern',
    wall: '#715648',
    wallShade: '#4a372e',
    roof: '#473932',
    roofHighlight: '#9a7a62',
    trim: '#e4a758',
    accent: '#f0b868',
    windowCool: '#5f8490',
    windowWarm: '#ffd285',
    atmosphereTint: 'rgba(232, 162, 78, 0.09)',
    horizonGlow: 'rgba(244, 182, 92, 0.17)',
    groundTint: '#221814',
    ambientKind: 'lanterns',
    archetype: 'market',
    banner: 'Amber Lantern Walk',
  },
  center: {
    id: 'center',
    wall: '#4c6770',
    wallShade: '#31444c',
    roof: '#2d414b',
    roofHighlight: '#7a9ea5',
    trim: '#62b3b0',
    accent: '#64f4df',
    windowCool: '#65a2b0',
    windowWarm: '#ecc073',
    atmosphereTint: 'rgba(84, 184, 182, 0.07)',
    horizonGlow: 'rgba(104, 212, 204, 0.13)',
    groundTint: '#102325',
    ambientKind: 'mist',
    archetype: 'port',
    banner: 'Anchor Lower Port',
  },
  foundry: {
    id: 'foundry',
    wall: '#5a4e4e',
    wallShade: '#3a3233',
    roof: '#3b3335',
    roofHighlight: '#857470',
    trim: '#d67e48',
    accent: '#f29552',
    windowCool: '#65808f',
    windowWarm: '#ffae63',
    atmosphereTint: 'rgba(218, 122, 68, 0.09)',
    horizonGlow: 'rgba(238, 136, 72, 0.16)',
    groundTint: '#1e1918',
    ambientKind: 'sparks',
    archetype: 'foundry',
    banner: 'Smelter & Forges',
  },
  oldhab: {
    id: 'oldhab',
    wall: '#685b60',
    wallShade: '#453b41',
    roof: '#423942',
    roofHighlight: '#968684',
    trim: '#b89882',
    accent: '#d9b594',
    windowCool: '#6c8799',
    windowWarm: '#eab974',
    atmosphereTint: 'rgba(176, 146, 142, 0.08)',
    horizonGlow: 'rgba(214, 174, 144, 0.13)',
    groundTint: '#1b171b',
    ambientKind: 'dust',
    archetype: 'habitat',
    banner: 'First-Wave Blocks',
  },
  south: {
    id: 'south',
    wall: '#4a6470',
    wallShade: '#2e414b',
    roof: '#2c404b',
    roofHighlight: '#7c9ea9',
    trim: '#72b0be',
    accent: '#7cd0e0',
    windowCool: '#6db0c2',
    windowWarm: '#ebc277',
    atmosphereTint: 'rgba(92, 168, 198, 0.08)',
    horizonGlow: 'rgba(116, 200, 224, 0.14)',
    groundTint: '#0f2027',
    ambientKind: 'steam',
    archetype: 'port',
    banner: 'South Docks & Slips',
  },
  cargo: {
    id: 'cargo',
    wall: '#505a65',
    wallShade: '#323a44',
    roof: '#303b45',
    roofHighlight: '#7a8a97',
    trim: '#d6ab5f',
    accent: '#f0c670',
    windowCool: '#5b8498',
    windowWarm: '#f0be6a',
    atmosphereTint: 'rgba(196, 164, 96, 0.07)',
    horizonGlow: 'rgba(228, 186, 108, 0.13)',
    groundTint: '#151c22',
    ambientKind: 'steam',
    archetype: 'cargo',
    banner: 'Orbital Cargo Terminal',
  },
};

export type PlanetBiomeId = 'verdant' | 'ocean' | 'ice' | 'rock' | 'gas';

export interface BiomeTheme {
  id: PlanetBiomeId;
  label: string;
  elevation: readonly [string, string, string, string, string, string, string];
  shadow: string;
  highlight: string;
  accent: string;
  crystalMain: string;
  crystalEdge: string;
  crystalCore: string;
  mistTop: string;
  mistBottom: string;
  backdropInner: string;
  backdropOuter: string;
  particleColor: string;
  particleKind: 'spores' | 'snow' | 'embers' | 'spray' | 'wisps';
  hasWater: boolean;
  hasFlora: boolean;
  hasCraters: boolean;
  isBanded: boolean;
}

export const BIOME_THEMES: Record<PlanetBiomeId, BiomeTheme> = {
  verdant: {
    id: 'verdant',
    label: 'Verdant Frontier',
    elevation: ['#1d352f', '#274738', '#335a43', '#446d4c', '#5a8056', '#769664', '#98ad77'],
    shadow: '#12241f',
    highlight: '#b8cc8c',
    accent: '#6ee0a8',
    crystalMain: '#b8864c',
    crystalEdge: '#66d9b8',
    crystalCore: '#d9fff1',
    mistTop: 'rgba(130, 212, 168, 0.16)',
    mistBottom: 'rgba(22, 48, 40, 0.24)',
    backdropInner: '#183732',
    backdropOuter: '#07121b',
    particleColor: 'rgba(182, 240, 172, 0.68)',
    particleKind: 'spores',
    hasWater: false,
    hasFlora: true,
    hasCraters: false,
    isBanded: false,
  },
  ocean: {
    id: 'ocean',
    label: 'Pelagic Shelf',
    elevation: ['#0e253e', '#133754', '#1b506c', '#256c84', '#398a9a', '#64a6a2', '#9ab8a8'],
    shadow: '#091a2c',
    highlight: '#cde2dc',
    accent: '#64f4df',
    crystalMain: '#5aa6b0',
    crystalEdge: '#64f4df',
    crystalCore: '#e2fffb',
    mistTop: 'rgba(132, 224, 240, 0.18)',
    mistBottom: 'rgba(10, 32, 52, 0.28)',
    backdropInner: '#13364e',
    backdropOuter: '#050d1a',
    particleColor: 'rgba(204, 248, 255, 0.56)',
    particleKind: 'spray',
    hasWater: true,
    hasFlora: true,
    hasCraters: false,
    isBanded: false,
  },
  ice: {
    id: 'ice',
    label: 'Cryo Basin',
    elevation: ['#203247', '#2e4662', '#3f5f7a', '#577c96', '#769cb2', '#9ec0cf', '#c9e0e8'],
    shadow: '#162436',
    highlight: '#ebf7fa',
    accent: '#88e3ff',
    crystalMain: '#639ab8',
    crystalEdge: '#9aeaff',
    crystalCore: '#f2fcff',
    mistTop: 'rgba(186, 232, 255, 0.2)',
    mistBottom: 'rgba(18, 34, 54, 0.26)',
    backdropInner: '#1e3952',
    backdropOuter: '#07111e',
    particleColor: 'rgba(222, 246, 255, 0.72)',
    particleKind: 'snow',
    hasWater: false,
    hasFlora: false,
    hasCraters: true,
    isBanded: false,
  },
  rock: {
    id: 'rock',
    label: 'Basalt Ridge',
    elevation: ['#2c2129', '#412f34', '#584140', '#70534a', '#8c6958', '#a88469', '#c4a27f'],
    shadow: '#1c151b',
    highlight: '#e2c59d',
    accent: '#f0b169',
    crystalMain: '#bd7c46',
    crystalEdge: '#f2bd76',
    crystalCore: '#fff0c8',
    mistTop: 'rgba(232, 168, 112, 0.14)',
    mistBottom: 'rgba(34, 22, 24, 0.3)',
    backdropInner: '#36272e',
    backdropOuter: '#0d0c16',
    particleColor: 'rgba(255, 198, 128, 0.6)',
    particleKind: 'embers',
    hasWater: false,
    hasFlora: false,
    hasCraters: true,
    isBanded: false,
  },
  gas: {
    id: 'gas',
    label: 'Stratosphere Deck',
    elevation: ['#32263f', '#463554', '#5d4467', '#765678', '#936e88', '#b28c99', '#d2aeaa'],
    shadow: '#21182c',
    highlight: '#efd0ca',
    accent: '#d5a8ff',
    crystalMain: '#a67db3',
    crystalEdge: '#e3baff',
    crystalCore: '#fceeff',
    mistTop: 'rgba(218, 174, 232, 0.18)',
    mistBottom: 'rgba(42, 26, 56, 0.28)',
    backdropInner: '#37284a',
    backdropOuter: '#0d0a1a',
    particleColor: 'rgba(236, 204, 245, 0.5)',
    particleKind: 'wisps',
    hasWater: false,
    hasFlora: false,
    hasCraters: false,
    isBanded: true,
  },
};

export function classifyPlanetBiome(subtitle: string): PlanetBiomeId {
  const lower = (subtitle || '').toLowerCase();
  if (lower.includes('gas')) return 'gas';
  if (lower.includes('cryo') || lower.includes('ice') || lower.includes('frost') || lower.includes('frozen')) return 'ice';
  if (lower.includes('ocean') || lower.includes('water') || lower.includes('pelagic') || lower.includes('archipelago')) return 'ocean';
  if (lower.includes('verdant') || lower.includes('temperate') || lower.includes('garden') || lower.includes('forest') || lower.includes('jungle')) return 'verdant';
  return 'rock';
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [128, 148, 168];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clampByte(r).toString(16).padStart(2, '0')}${clampByte(g).toString(16).padStart(2, '0')}${clampByte(b).toString(16).padStart(2, '0')}`;
}

export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const f = Math.max(0, Math.min(1, t));
  return rgbToHex(ar + (br - ar) * f, ag + (bg - ag) * f, ab + (bb - ab) * f);
}

export function shadeColor(hex: string, amount: number): string {
  return amount >= 0 ? mixHex(hex, '#ffffff', amount) : mixHex(hex, '#060c18', -amount);
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

/**
 * Reusable ship silhouette SVG snippets centered at (0,0) pointing +X.
 */
export function renderShipSilhouetteSvg(
  kind: 'crew' | 'probe' | 'fleet' | 'league' | 'guild',
  accentColor = '#d8aa5c',
  thrusterActive = true,
): string {
  if (kind === 'probe') {
    const plume = thrusterActive
      ? `<path d="M-4.5,0 L-12.5,-2.4 L-10,0 L-12.5,2.4 Z" fill="#e59a4a" opacity="0.72"/>
         <ellipse cx="-6.2" cy="0" rx="3.2" ry="1.3" fill="#ffeec2" opacity="0.9"/>`
      : '';
    return `
      ${plume}
      <line x1="-1.5" y1="-7.5" x2="-1.5" y2="7.5" stroke="#b98a4a" stroke-width="1"/>
      <rect x="-3" y="-7.8" width="3" height="3.2" rx="0.6" fill="#5e432c" stroke="#e4bc73" stroke-width="0.5"/>
      <rect x="-3" y="4.6" width="3" height="3.2" rx="0.6" fill="#5e432c" stroke="#e4bc73" stroke-width="0.5"/>
      <polygon points="8.5,0 3,-3.8 -4.5,-2.8 -3.2,0 -4.5,2.8 3,3.8" fill="#8b5a34" stroke="#f0d39a" stroke-width="0.8"/>
      <circle cx="4.2" cy="0" r="1.4" fill="#ffcf78"/>
      <line x1="8.5" y1="0" x2="11.5" y2="0" stroke="#f0d39a" stroke-width="0.75"/>
    `;
  }

  if (kind === 'fleet') {
    const plume = thrusterActive
      ? `<path d="M-5.5,0 L-15,-2.8 L-11.8,0 L-15,2.8 Z" fill="#e69e4f" opacity="0.64"/>
         <ellipse cx="-7.5" cy="0" rx="3.6" ry="1.3" fill="#fff3cc" opacity="0.88"/>`
      : '';
    return `
      ${plume}
      <polygon points="10.8,0 4.8,-3.2 -1.6,-6 -6.8,-5.2 -4.2,-1.6 -5.6,0 -4.2,1.6 -6.8,5.2 -1.6,6 4.8,3.2" fill="#3a454f" stroke="#d8ab60" stroke-width="0.9"/>
      <polygon points="9.2,0 2.8,-2.1 -2.8,-1.8 -3.6,0 -2.8,1.8 2.8,2.1" fill="${accentColor}" stroke="#f7e7c4" stroke-width="0.5"/>
      <rect x="2.2" y="-1" width="3.2" height="2" rx="0.6" fill="#181f26"/>
    `;
  }

  if (kind === 'league') {
    return `
      <path d="M-8,0 L-14.2,-2.6 L-11.8,0 L-14.2,2.6 Z" fill="#e89e4e" opacity="0.62"/>
      <rect x="-7.4" y="-4.4" width="11" height="8.8" rx="1.4" fill="#5e2f2e" stroke="#d8ab60" stroke-width="0.8"/>
      <line x1="-3.6" y1="-4.4" x2="-3.6" y2="4.4" stroke="#2c1718" stroke-width="1"/>
      <line x1="0.2" y1="-4.4" x2="0.2" y2="4.4" stroke="#2c1718" stroke-width="1"/>
      <polygon points="3.6,-3.8 10,-1.4 10,1.4 3.6,3.8" fill="#8b6239" stroke="#f2d8a6" stroke-width="0.65"/>
      <rect x="5.2" y="-1.1" width="2.4" height="2.2" rx="0.5" fill="#161b20"/>
      <circle cx="-5.4" cy="-2.2" r="0.9" fill="#ffd27d"/>
      <circle cx="-5.4" cy="2.2" r="0.9" fill="#ffd27d"/>
    `;
  }

  if (kind === 'guild') {
    return `
      <path d="M-8,0 L-13.5,-2.2 L-11.2,0 L-13.5,2.2 Z" fill="#7cb8b8" opacity="0.58"/>
      <ellipse cx="0" cy="0" rx="4.6" ry="6" fill="none" stroke="#c89e56" stroke-width="1.05"/>
      <polygon points="9.8,0 2.5,-2.7 -7.4,-2.2 -5.8,0 -7.4,2.2 2.5,2.7" fill="#2f4f54" stroke="#e9d2a2" stroke-width="0.75"/>
      <circle cx="1.8" cy="0" r="1.7" fill="#9cded6"/>
      <circle cx="-1.5" cy="0" r="0.9" fill="#102124"/>
    `;
  }

  // Flagship ('crew') — riveted iron & brass steam corvette
  const plume = thrusterActive
    ? `<path d="M-6.4,-2.4 L-18.2,-3.6 L-13.8,-2.1 L-18.2,-0.7 Z" fill="#e89a48" opacity="0.68"/>
       <path d="M-6.4,2.4 L-18.2,0.7 L-13.8,2.1 L-18.2,3.6 Z" fill="#e89a48" opacity="0.68"/>
       <ellipse cx="-8.6" cy="-2.2" rx="3.4" ry="1.1" fill="#fff0c6" opacity="0.92"/>
       <ellipse cx="-8.6" cy="2.2" rx="3.4" ry="1.1" fill="#fff0c6" opacity="0.92"/>`
    : `<ellipse cx="-7.5" cy="-2.2" rx="2.4" ry="0.9" fill="#e8a458" opacity="0.58"/>
       <ellipse cx="-7.5" cy="2.2" rx="2.4" ry="0.9" fill="#e8a458" opacity="0.58"/>`;
  return `
    ${plume}
    <rect x="-7.2" y="-5.8" width="6.2" height="2.6" rx="0.9" fill="#8b5c36" stroke="#e2be79" stroke-width="0.6"/>
    <rect x="-7.2" y="3.2" width="6.2" height="2.6" rx="0.9" fill="#8b5c36" stroke="#e2be79" stroke-width="0.6"/>
    <polygon points="13,0 5.6,-3.4 0.4,-7.4 -5.8,-6.6 -4.4,-3 -6.6,-2.4 -6.6,2.4 -4.4,3 -5.8,6.6 0.4,7.4 5.6,3.4" fill="#2e3c47" stroke="#e4bc72" stroke-width="0.95"/>
    <polygon points="11.4,0 4.6,-2.5 -2.6,-3.1 -5.2,-1.8 -5.2,1.8 -2.6,3.1 4.6,2.5" fill="#4c6b66" stroke="#f0dbb0" stroke-width="0.55"/>
    <line x1="-1.2" y1="-6.6" x2="2.8" y2="-2.9" stroke="#d8ab60" stroke-width="0.75" opacity="0.85"/>
    <line x1="-1.2" y1="6.6" x2="2.8" y2="2.9" stroke="#d8ab60" stroke-width="0.75" opacity="0.85"/>
    <polygon points="5.8,0 2.6,-1.6 0.4,-1.2 0.4,1.2 2.6,1.6" fill="#ffcf78" stroke="#181c20" stroke-width="0.45"/>
    <circle cx="-1.8" cy="-4.6" r="0.85" fill="#ffd98a"/>
    <circle cx="-1.8" cy="4.6" r="0.85" fill="#ffd98a"/>
  `;
}

/**
 * Reusable orbital foundry/harbor station SVG with brass docking rings,
 * riveted iron hull, copper dish arrays, and warm amber portholes.
 */
export function renderStationSvg(poi: SystemPoi): string {
  const lv = poi.station?.level ?? 1;
  const claimed = Boolean(poi.station?.claimed);
  const strokeCol = claimed ? '#7fd6c8' : '#d8aa5c';
  const hullFill = claimed ? '#244542' : '#323a42';
  const lightCol = claimed ? '#98f0df' : '#ffd27d';

  const outerRing =
    lv >= 3 || claimed
      ? `<circle cx="${poi.x}" cy="${poi.y}" r="16.5" fill="none" stroke="${strokeCol}" stroke-opacity="0.78" stroke-width="1.6" stroke-dasharray="${claimed ? 'none' : '5 2.5'}"/>
         <circle cx="${poi.x + 16.5}" cy="${poi.y}" r="1.5" fill="${lightCol}"/>
         <circle cx="${poi.x - 16.5}" cy="${poi.y}" r="1.5" fill="${lightCol}"/>
         <circle cx="${poi.x}" cy="${poi.y - 16.5}" r="1.3" fill="#e6ba70"/>
         <circle cx="${poi.x}" cy="${poi.y + 16.5}" r="1.3" fill="#e6ba70"/>`
      : '';

  const copperArrays =
    lv >= 2
      ? `<g pointer-events="none">
           <line x1="${poi.x - 9}" y1="${poi.y}" x2="${poi.x - 19}" y2="${poi.y}" stroke="#b48349" stroke-width="1.4"/>
           <rect x="${poi.x - 21.5}" y="${poi.y - 4.8}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
           <rect x="${poi.x - 21.5}" y="${poi.y + 1.2}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
           <line x1="${poi.x + 9}" y1="${poi.y}" x2="${poi.x + 19}" y2="${poi.y}" stroke="#b48349" stroke-width="1.4"/>
           <rect x="${poi.x + 13.5}" y="${poi.y - 4.8}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
           <rect x="${poi.x + 13.5}" y="${poi.y + 1.2}" width="8" height="3.6" rx="0.6" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.6"/>
         </g>`
      : `<g pointer-events="none">
           <rect x="${poi.x - 14.5}" y="${poi.y - 2.2}" width="5.8" height="4.4" rx="0.7" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.55"/>
           <rect x="${poi.x + 8.7}" y="${poi.y - 2.2}" width="5.8" height="4.4" rx="0.7" fill="#5e3e28" stroke="#dfb46b" stroke-width="0.55"/>
         </g>`;

  const crown =
    lv >= 4
      ? `<line x1="${poi.x}" y1="${poi.y - 9.5}" x2="${poi.x}" y2="${poi.y - 17}" stroke="#d8aa5c" stroke-width="1.2"/>
         <circle cx="${poi.x}" cy="${poi.y - 17}" r="2.2" fill="#ffe0a0" stroke="#181c20" stroke-width="0.5"/>
         <line x1="${poi.x}" y1="${poi.y + 9.5}" x2="${poi.x}" y2="${poi.y + 17}" stroke="#d8aa5c" stroke-width="1.2"/>
         <circle cx="${poi.x}" cy="${poi.y + 17}" r="2.2" fill="#ffe0a0" stroke="#181c20" stroke-width="0.5"/>`
      : `<line x1="${poi.x}" y1="${poi.y - 8.5}" x2="${poi.x}" y2="${poi.y - 13.5}" stroke="#c69852" stroke-width="1"/>
         <circle cx="${poi.x}" cy="${poi.y - 14}" r="1.6" fill="${lightCol}"/>`;

  return `
    ${outerRing}
    ${copperArrays}
    ${crown}
    <polygon class="node-core" points="${poi.x},${poi.y - 10} ${poi.x + 9},${poi.y - 4.8} ${poi.x + 9},${poi.y + 4.8} ${poi.x},${poi.y + 10} ${poi.x - 9},${poi.y + 4.8} ${poi.x - 9},${poi.y - 4.8}" fill="${hullFill}" stroke="${strokeCol}" stroke-width="1.8" style="color:${strokeCol}"/>
    <polygon points="${poi.x},${poi.y - 5.8} ${poi.x + 5.2},${poi.y - 2.8} ${poi.x + 5.2},${poi.y + 2.8} ${poi.x},${poi.y + 5.8} ${poi.x - 5.2},${poi.y + 2.8} ${poi.x - 5.2},${poi.y - 2.8}" fill="#4a3a2b" stroke="${strokeCol}" stroke-opacity="0.7" stroke-width="0.85"/>
    <circle cx="${poi.x}" cy="${poi.y}" r="2.5" fill="${lightCol}"/>
    <circle cx="${poi.x - 5.8}" cy="${poi.y}" r="0.95" fill="#ffd991"/>
    <circle cx="${poi.x + 5.8}" cy="${poi.y}" r="0.95" fill="#ffd991"/>
  `;
}

/**
 * Reusable shaded planet/moon SVG with atmosphere limb glow, cloud bands / craters,
 * directional terminator, and front/back ring occlusion.
 */
export function renderPlanetSvg(poi: SystemPoi, nodeId: number): string {
  const safeId = `p-${nodeId}-${poi.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const r = poi.size;
  const x = poi.x;
  const y = poi.y;
  const biome = classifyPlanetBiome(poi.subtitle);
  const bright = shadeColor(poi.color, 0.34);
  const dark = shadeColor(poi.color, -0.58);
  const rim = biome === 'gas' ? '#e7c6ff' : biome === 'ice' ? '#c2f0ff' : biome === 'ocean' ? '#7ceee6' : biome === 'verdant' ? '#9de6b4' : '#f0b880';

  const ringRx = r + 9;
  const ringRy = Math.max(4, Math.round(r * 0.38));
  const ringBack = poi.hasRings
    ? `<g transform="rotate(-18 ${x} ${y})" pointer-events="none">
         <path d="M ${x - ringRx} ${y} A ${ringRx} ${ringRy} 0 0 1 ${x + ringRx} ${y}" fill="none" stroke="${poi.color}" stroke-opacity="0.46" stroke-width="3.2"/>
         <path d="M ${x - ringRx + 2.8} ${y} A ${ringRx - 2.8} ${Math.max(2, ringRy - 1.5)} 0 0 1 ${x + ringRx - 2.8} ${y}" fill="none" stroke="${rim}" stroke-opacity="0.34" stroke-width="1"/>
       </g>`
    : '';
  const ringFront = poi.hasRings
    ? `<g transform="rotate(-18 ${x} ${y})" pointer-events="none">
         <path d="M ${x + ringRx} ${y} A ${ringRx} ${ringRy} 0 0 1 ${x - ringRx} ${y}" fill="none" stroke="${bright}" stroke-opacity="0.68" stroke-width="3"/>
         <path d="M ${x + ringRx - 2.8} ${y} A ${ringRx - 2.8} ${Math.max(2, ringRy - 1.5)} 0 0 1 ${x - ringRx + 2.8} ${y}" fill="none" stroke="${rim}" stroke-opacity="0.52" stroke-width="0.9"/>
       </g>`
    : '';

  const surfaceBands =
    biome === 'gas'
      ? `<rect x="${x - r}" y="${y - r * 0.55}" width="${r * 2}" height="${r * 0.24}" fill="${bright}" opacity="0.28"/>
         <rect x="${x - r}" y="${y - r * 0.14}" width="${r * 2}" height="${r * 0.22}" fill="${dark}" opacity="0.26"/>
         <rect x="${x - r}" y="${y + r * 0.26}" width="${r * 2}" height="${r * 0.2}" fill="${bright}" opacity="0.2"/>`
      : biome === 'ocean' || biome === 'verdant'
        ? `<ellipse cx="${x - r * 0.2}" cy="${y - r * 0.18}" rx="${r * 0.52}" ry="${r * 0.2}" fill="${biome === 'ocean' ? '#eefcff' : '#85bf87'}" opacity="${biome === 'ocean' ? 0.34 : 0.38}" transform="rotate(-12 ${x} ${y})"/>
           <ellipse cx="${x + r * 0.15}" cy="${y + r * 0.28}" rx="${r * 0.44}" ry="${r * 0.16}" fill="${biome === 'ocean' ? '#70d8c8' : '#325e49'}" opacity="0.34" transform="rotate(-8 ${x} ${y})"/>`
        : `<circle cx="${x - r * 0.28}" cy="${y - r * 0.18}" r="${Math.max(1.5, r * 0.18)}" fill="${dark}" opacity="0.36"/>
           <circle cx="${x + r * 0.22}" cy="${y + r * 0.22}" r="${Math.max(1.2, r * 0.14)}" fill="${dark}" opacity="0.3"/>`;

  const atmoGlow =
    poi.kind === 'planet'
      ? `<circle cx="${x}" cy="${y}" r="${r + 4.5}" fill="url(#${safeId}-atmo)" pointer-events="none"/>`
      : '';

  return `
    <defs>
      <radialGradient id="${safeId}-sphere" cx="32%" cy="28%" r="74%">
        <stop offset="0%" stop-color="${bright}"/>
        <stop offset="52%" stop-color="${poi.color}"/>
        <stop offset="100%" stop-color="${dark}"/>
      </radialGradient>
      <radialGradient id="${safeId}-atmo" cx="50%" cy="50%" r="50%">
        <stop offset="62%" stop-color="${rim}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${rim}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="${safeId}-clip">
        <circle cx="${x}" cy="${y}" r="${r}"/>
      </clipPath>
    </defs>
    ${ringBack}
    ${atmoGlow}
    <circle class="node-core" cx="${x}" cy="${y}" r="${r}" fill="url(#${safeId}-sphere)" stroke="${poi.explored ? '#64f4df' : rim}" stroke-opacity="${poi.explored ? 0.95 : 0.65}" stroke-width="${poi.explored ? 1.5 : 0.95}" style="color:${poi.color}"/>
    <g clip-path="url(#${safeId}-clip)" pointer-events="none">
      ${surfaceBands}
      <circle cx="${x + r * 0.42}" cy="${y + r * 0.35}" r="${r * 0.95}" fill="#030712" opacity="0.34"/>
    </g>
    ${ringFront}
  `;
}

/**
 * Reusable atmospheric star SVG with subtle corona rays and photosphere depth.
 */
export function renderStarSvg(id: string, x: number, y: number, color: string, radius: number): string {
  const hot = mixHex(color, '#ffffff', 0.72);
  const deep = shadeColor(color, -0.2);
  const rayLen = radius * 2.5;
  return `
    <defs>
      <radialGradient id="${id}-glow">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.92"/>
        <stop offset="22%" stop-color="${color}" stop-opacity="0.46"/>
        <stop offset="52%" stop-color="${color}" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${id}-core" cx="35%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="34%" stop-color="${hot}"/>
        <stop offset="76%" stop-color="${color}"/>
        <stop offset="100%" stop-color="${deep}"/>
      </radialGradient>
    </defs>
    <g pointer-events="none">
      <circle cx="${x}" cy="${y}" r="${radius * 4.2}" fill="url(#${id}-glow)"/>
      <line x1="${x - rayLen}" y1="${y}" x2="${x + rayLen}" y2="${y}" stroke="${hot}" stroke-opacity="0.22" stroke-width="1.2"/>
      <line x1="${x}" y1="${y - rayLen}" x2="${x}" y2="${y + rayLen}" stroke="${hot}" stroke-opacity="0.22" stroke-width="1.2"/>
      <circle cx="${x}" cy="${y}" r="${radius * 1.24}" fill="none" stroke="${hot}" stroke-opacity="0.24" stroke-width="1" stroke-dasharray="6 5"/>
      <circle cx="${x}" cy="${y}" r="${radius}" fill="url(#${id}-core)" stroke="#ffffff" stroke-opacity="0.82" stroke-width="1.1"/>
      <circle cx="${x - radius * 0.25}" cy="${y - radius * 0.22}" r="${radius * 0.34}" fill="#ffffff" opacity="0.25"/>
    </g>
  `;
}

/**
 * Reusable black hole SVG with relativistic accretion disk and lensing halo.
 */
export function renderBlackHoleSvg(cx: number, cy: number, classification: string): string {
  return `
    <g pointer-events="none">
      <defs>
        <radialGradient id="bh-halo-${cx}-${cy}">
          <stop offset="0%" stop-color="#b78cff" stop-opacity="0.34"/>
          <stop offset="48%" stop-color="#ff9957" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#05060f" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="54" fill="url(#bh-halo-${cx}-${cy})"/>
      <g transform="rotate(-15 ${cx} ${cy})">
        <path d="M ${cx - 52} ${cy} A 52 16 0 0 1 ${cx + 52} ${cy}" fill="none" stroke="#ff9d57" stroke-opacity="0.58" stroke-width="4.2"/>
        <path d="M ${cx - 38} ${cy} A 38 11.5 0 0 1 ${cx + 38} ${cy}" fill="none" stroke="#c39bff" stroke-opacity="0.72" stroke-width="2.4"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="#ffd8a8" stroke-opacity="0.55" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="18.5" fill="#020309" stroke="#f0deff" stroke-width="1.4"/>
      <g transform="rotate(-15 ${cx} ${cy})">
        <path d="M ${cx + 52} ${cy} A 52 16 0 0 1 ${cx - 52} ${cy}" fill="none" stroke="#ffbc75" stroke-opacity="0.82" stroke-width="3.6"/>
        <path d="M ${cx + 38} ${cy} A 38 11.5 0 0 1 ${cx - 38} ${cy}" fill="none" stroke="#e4d0ff" stroke-opacity="0.86" stroke-width="1.8"/>
      </g>
      <text class="node-sublabel" x="${cx}" y="${cy + 39}" text-anchor="middle">${classification.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>
    </g>
  `;
}
