import { hashSeed, mulberry32 } from './rng';
import type { SectorNode, SystemPoi } from './types';

interface EnvironmentTemplate {
  classification: string;
  atmospheres: string[];
  gravity: [number, number];
  temperature: [number, number];
  features: Array<[string, string]>;
}

const ENVIRONMENTS: Record<string, EnvironmentTemplate> = {
  Verdant: {
    classification: 'Temperate terrestrial',
    atmospheres: ['Nitrogen, oxygen and trace water vapor', 'Nitrogen and oxygen with elevated humidity'],
    gravity: [0.72, 1.32], temperature: [272, 309],
    features: [
      ['Seasonal biosignatures', 'Spectral changes track seasonal growth across the surface.'],
      ['Ancient river deltas', 'Sediment layers preserve evidence of long-lived surface rivers.'],
    ],
  },
  Oceanic: {
    classification: 'Ocean world',
    atmospheres: ['Nitrogen and water vapor', 'Water vapor with trace carbon dioxide'],
    gravity: [0.8, 1.45], temperature: [278, 324],
    features: [
      ['Deep-water mineral plumes', 'Thermal readings indicate mineral-rich upwellings beneath the ocean.'],
      ['Persistent ocean gyres', 'Surface scans resolve large, stable circulation patterns.'],
    ],
  },
  Basalt: {
    classification: 'Rocky volcanic world',
    atmospheres: ['Thin carbon dioxide', 'Trace sulfur dioxide and carbon dioxide'],
    gravity: [0.55, 1.28], temperature: [210, 355],
    features: [
      ['Basalt flow terraces', 'Layered volcanic plains record several episodes of cooling.'],
      ['Subsurface heat vents', 'Localized thermal anomalies suggest residual geological activity.'],
    ],
  },
  Cryo: {
    classification: 'Ice-dominated world',
    atmospheres: ['Trace nitrogen', 'Thin nitrogen and methane'],
    gravity: [0.38, 1.05], temperature: [65, 155],
    features: [
      ['Layered ice escarpments', 'Exposed ice layers preserve a record of past climate changes.'],
      ['Buried brine signatures', 'Radar returns suggest pockets of saline liquid beneath the ice.'],
    ],
  },
  Gas: {
    classification: 'Gas giant',
    atmospheres: ['Hydrogen and helium', 'Hydrogen, helium and trace methane'],
    gravity: [1.8, 3.1], temperature: [95, 190],
    features: [
      ['Long-lived storm bands', 'Repeated observations show coherent storms within opposing jet streams.'],
      ['Upper-atmosphere aurora', 'Charged particles produce bright emission near the magnetic poles.'],
    ],
  },
  Moon: {
    classification: 'Natural satellite',
    atmospheres: ['Near-vacuum exosphere', 'Trace gases over a near-vacuum surface'],
    gravity: [0.04, 0.36], temperature: [55, 265],
    features: [
      ['Impact basin stratigraphy', 'Crater walls expose older layers of fractured regolith.'],
      ['Polar ice traps', 'Spectral readings indicate ice in permanently shadowed terrain.'],
      ['Fracture networks', 'Surface fissures preserve evidence of earlier tidal stresses.'],
    ],
  },
};

export interface PlanetaryProfile {
  classification: string;
  atmosphere: string;
  surfaceGravityG: number;
  temperatureK: number;
  feature: { name: string; description: string; measurement: string };
}

const FEATURE_MEASUREMENTS: Record<string, [string, number, number, string]> = {
  'Seasonal biosignatures': ['Seasonal variation', 4, 28, '%'],
  'Ancient river deltas': ['Sediment depth', 0.4, 3.2, 'km'],
  'Deep-water mineral plumes': ['Thermal contrast', 8, 54, 'K'],
  'Persistent ocean gyres': ['Gyre diameter', 400, 4200, 'km'],
  'Basalt flow terraces': ['Layer thickness', 0.2, 4.5, 'km'],
  'Subsurface heat vents': ['Thermal contrast', 12, 90, 'K'],
  'Layered ice escarpments': ['Exposed depth', 0.3, 5.8, 'km'],
  'Buried brine signatures': ['Estimated depth', 2, 38, 'km'],
  'Long-lived storm bands': ['Storm width', 900, 12000, 'km'],
  'Upper-atmosphere aurora': ['Emission altitude', 300, 1800, 'km'],
  'Impact basin stratigraphy': ['Basin diameter', 18, 290, 'km'],
  'Polar ice traps': ['Ice deposit depth', 0.1, 2.8, 'm'],
  'Fracture networks': ['Fracture length', 12, 180, 'km'],
};

/** Stable estimates for a body. The caller controls which survey stage may reveal them. */
export function getPlanetaryProfile(sectorSeed: number, node: SectorNode, poi: SystemPoi): PlanetaryProfile | null {
  if (poi.kind !== 'planet' && poi.kind !== 'moon') return null;
  const key = poi.kind === 'moon' ? 'Moon' :
    ['Verdant', 'Oceanic', 'Basalt', 'Cryo', 'Gas'].find(k => poi.subtitle.includes(k)) || 'Basalt';
  const template = ENVIRONMENTS[key];
  const random = mulberry32(hashSeed(`science:${sectorSeed}:${node.id}:${poi.id}`));
  const range = ([min, max]: [number, number]) => min + random() * (max - min);
  const atmosphere = template.atmospheres[Math.floor(random() * template.atmospheres.length)];
  const gravity = Number(range(template.gravity).toFixed(2));
  const temperature = Math.round(range(template.temperature));
  const feature = template.features[Math.floor(random() * template.features.length)];
  const [label, min, max, unit] = FEATURE_MEASUREMENTS[feature[0]];
  const measurement = `${label}: ${range([min, max]).toFixed(1)} ${unit}`;
  return {
    classification: template.classification, atmosphere, surfaceGravityG: gravity, temperatureK: temperature,
    feature: { name: feature[0], description: feature[1], measurement },
  };
}
