import { STARWARD_HOUR_MS } from './calendar';
import { advanceSurfaceRig } from './surfaceRigSim';
import {
  getGoodDef,
  isValidPhysicalGoodId,
  sanitizePhysicalGoodsMap,
  type GoodId,
} from './goods';
import { hashSeed, mulberry32 } from './rng';
import type {
  DepositDelta,
  EconomicEntityRef,
  FacilityCapability,
  FacilityDelta,
  FacilityInstance,
  FacilityType,
  GameState,
  HubArchetype,
  LocationAccessPolicy,
  LocationOwnership,
  LocationPowerState,
  NaturalDeposit,
  PoiDelta,
  ProductionJob,
  ProductionRecipe,
  ResearchReportDiscoveryKind,
  ResearchReportRecord,
  SectorNode,
  StationSpecialty,
  SystemPoi,
} from './types';

export interface FacilityTypeDef {
  type: FacilityType;
  label: string;
  requiredCapabilities: FacilityCapability[];
  providedCapabilities: FacilityCapability[];
  baseEnergyDemandMw: number;
  baseInputCap: number;
  baseOutputCap: number;
  description: string;
}

export const FACILITY_TYPE_CATALOG: Record<FacilityType, FacilityTypeDef> = {
  mine: {
    type: 'mine',
    label: 'Extraction Mine',
    requiredCapabilities: ['ordinary_engineering'],
    providedCapabilities: [],
    baseEnergyDemandMw: 6,
    baseInputCap: 24,
    baseOutputCap: 48,
    description: 'Deep-drill extraction rig drawing raw minerals from planetary or asteroid deposits.',
  },
  water_extractor: {
    type: 'water_extractor',
    label: 'Cryo-Water Extractor',
    requiredCapabilities: ['ordinary_engineering'],
    providedCapabilities: [],
    baseEnergyDemandMw: 4,
    baseInputCap: 16,
    baseOutputCap: 48,
    description: 'Subsurface glacial melter and vapor condenser drawing Purified Water.',
  },
  atmospheric_harvester: {
    type: 'atmospheric_harvester',
    label: 'Atmospheric Gas Harvester',
    requiredCapabilities: ['ordinary_engineering'],
    providedCapabilities: [],
    baseEnergyDemandMw: 5,
    baseInputCap: 16,
    baseOutputCap: 48,
    description: 'Cryo-skimmer extracting Volatile Gas from dense atmospheres and gas envelopes.',
  },
  refinery: {
    type: 'refinery',
    label: 'Ore Refinery & Smelter',
    requiredCapabilities: ['refinery'],
    providedCapabilities: ['refinery'],
    baseEnergyDemandMw: 8,
    baseInputCap: 48,
    baseOutputCap: 48,
    description: 'High-heat furnace smelting raw Stardust Ore into structural Ferronium alloy.',
  },
  alloy_foundry: {
    type: 'alloy_foundry',
    label: 'Precision Alloy Foundry',
    requiredCapabilities: ['advanced_engineering'],
    providedCapabilities: ['advanced_engineering'],
    baseEnergyDemandMw: 10,
    baseInputCap: 48,
    baseOutputCap: 48,
    description: 'Zero-G vacuum forge bonding Ferronium and Rarium into Precision Alloys.',
  },
  chemical_plant: {
    type: 'chemical_plant',
    label: 'Catalytic Chemical Plant',
    requiredCapabilities: ['refinery'],
    providedCapabilities: [],
    baseEnergyDemandMw: 7,
    baseInputCap: 40,
    baseOutputCap: 48,
    description: 'Closed-loop synthesizer reacting Water and Volatile Gas into Industrial Chemicals.',
  },
  electronics_factory: {
    type: 'electronics_factory',
    label: 'Photonic Electronics Factory',
    requiredCapabilities: ['advanced_engineering'],
    providedCapabilities: [],
    baseEnergyDemandMw: 9,
    baseInputCap: 44,
    baseOutputCap: 44,
    description: 'Optical cleanroom fabricating Photonic Circuits from Sparklight, Ferronium, and Chemicals.',
  },
  component_manufacturer: {
    type: 'component_manufacturer',
    label: 'Component Assembly Bay',
    requiredCapabilities: ['advanced_engineering'],
    providedCapabilities: [],
    baseEnergyDemandMw: 12,
    baseInputCap: 54,
    baseOutputCap: 48,
    description: 'Heavy dockyard assembly plant combining Precision Alloys and Photonic Circuits into Ship Components.',
  },
  farm: {
    type: 'farm',
    label: 'Hydroponic Bio-Dome Farm',
    requiredCapabilities: ['ordinary_engineering'],
    providedCapabilities: ['outpost_fab'],
    baseEnergyDemandMw: 5,
    baseInputCap: 40,
    baseOutputCap: 48,
    description: 'Aeroponic bio-dome cultivating Hydro-Plants and sealing Frontier Rations.',
  },
  pharmaceutical_facility: {
    type: 'pharmaceutical_facility',
    label: 'Pharmaceutical Lab',
    requiredCapabilities: ['research_lab'],
    providedCapabilities: [],
    baseEnergyDemandMw: 7,
    baseInputCap: 40,
    baseOutputCap: 40,
    description: 'Sterile biotech lab formulating Med-Kits & Pharms from Hydro-Plants, Chemicals, and Water.',
  },
  research_facility: {
    type: 'research_facility',
    label: 'Science & Assay Facility',
    requiredCapabilities: ['research_lab'],
    providedCapabilities: ['research_lab'],
    baseEnergyDemandMw: 6,
    baseInputCap: 32,
    baseOutputCap: 32,
    description: 'Laboratory processing exotic mineral samples into verified Research Data and evaluating Research Reports.',
  },
  storage_facility: {
    type: 'storage_facility',
    label: 'Logistics Depot',
    requiredCapabilities: [],
    providedCapabilities: [],
    baseEnergyDemandMw: 1,
    baseInputCap: 32,
    baseOutputCap: 32,
    description: 'Pressurized bulk storage annex.',
  },
};

export const PRODUCTION_RECIPES: ProductionRecipe[] = [
  // 8 core Prompt §4.5 Manufacturing & Processing Chains (exact ratios preserved)
  {
    id: 'ferronium_smelting',
    title: 'Ferronium Smelting',
    facilityType: 'refinery',
    requiredCapabilities: ['refinery'],
    inputs: { stardust_ore: 2 },
    outputs: { ferronium: 1 },
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 8,
    description: 'Smelts 2× Stardust Ore into 1× Ferronium.',
  },
  {
    id: 'precision_alloy_mfg',
    title: 'Precision Alloy Manufacturing',
    facilityType: 'alloy_foundry',
    requiredCapabilities: ['advanced_engineering'],
    inputs: { ferronium: 2, rarium: 1 },
    outputs: { precision_alloys: 2 },
    durationSimMs: 3 * STARWARD_HOUR_MS,
    energyDemandMw: 10,
    description: 'Alloys 2× Ferronium + 1× Rarium into 2× Precision Alloys.',
  },
  {
    id: 'industrial_chem_synth',
    title: 'Industrial Chemical Synthesis',
    facilityType: 'chemical_plant',
    requiredCapabilities: ['refinery'],
    inputs: { water: 2, volatile_gas: 1 },
    outputs: { industrial_chemicals: 2 },
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 7,
    description: 'Synthesizes 2× Water + 1× Volatile Gas into 2× Industrial Chemicals.',
  },
  {
    id: 'photonic_circuit_mfg',
    title: 'Photonic Circuit Manufacturing',
    facilityType: 'electronics_factory',
    requiredCapabilities: ['advanced_engineering'],
    inputs: { sparklight: 1, ferronium: 1, industrial_chemicals: 1 },
    outputs: { photonic_circuits: 2 },
    durationSimMs: 3 * STARWARD_HOUR_MS,
    energyDemandMw: 9,
    description: 'Fabricates 1× Sparklight + 1× Ferronium + 1× Industrial Chemicals into 2× Photonic Circuits.',
  },
  {
    id: 'ship_component_mfg',
    title: 'Ship Component Manufacturing',
    facilityType: 'component_manufacturer',
    requiredCapabilities: ['advanced_engineering'],
    inputs: { precision_alloys: 2, photonic_circuits: 1 },
    outputs: { ship_components: 1 },
    durationSimMs: 4 * STARWARD_HOUR_MS,
    energyDemandMw: 12,
    description: 'Assembles 2× Precision Alloys + 1× Photonic Circuits into 1× Ship Components.',
  },
  {
    id: 'medicine_prod',
    title: 'Medicine Production',
    facilityType: 'pharmaceutical_facility',
    requiredCapabilities: ['research_lab'],
    inputs: { plants: 2, industrial_chemicals: 1, water: 1 },
    outputs: { medicines: 2 },
    durationSimMs: 3 * STARWARD_HOUR_MS,
    energyDemandMw: 7,
    description: 'Compounds 2× Hydro-Plants + 1× Industrial Chemicals + 1× Water into 2× Med-Kits & Pharms.',
  },
  {
    id: 'plant_prod',
    title: 'Hydro-Plant Cultivation',
    facilityType: 'farm',
    requiredCapabilities: ['ordinary_engineering'],
    inputs: { water: 2, volatile_gas: 1 },
    outputs: { plants: 3 },
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 5,
    description: 'Cultivates 2× Water + 1× Volatile Gas into 3× Hydro-Plants.',
  },
  {
    id: 'ration_prod',
    title: 'Frontier Ration Processing',
    facilityType: 'farm',
    requiredCapabilities: ['ordinary_engineering'],
    inputs: { plants: 2, water: 1 },
    outputs: { rations: 3 },
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 5,
    description: 'Processes 2× Hydro-Plants + 1× Water into 3× Frontier Rations.',
  },

  // Natural Deposit Extraction Recipes (draw from finite NaturalDeposit quantity)
  {
    id: 'extract_stardust_ore',
    title: 'Stardust Ore Extraction',
    facilityType: 'mine',
    requiredCapabilities: ['ordinary_engineering'],
    inputs: {},
    outputs: { stardust_ore: 3 },
    usesDepositResource: 'stardust_ore',
    depositUnitsPerCycle: 3,
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 6,
    description: 'Extracts 3× Stardust Ore from a surveyed local mineral deposit.',
  },
  {
    id: 'extract_sparklight',
    title: 'Sparklight Crystal Mining',
    facilityType: 'mine',
    requiredCapabilities: ['ordinary_engineering'],
    inputs: {},
    outputs: { sparklight: 2 },
    usesDepositResource: 'sparklight',
    depositUnitsPerCycle: 2,
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 6,
    description: 'Harvests 2× Sparklight crystals from a surveyed vein.',
  },
  {
    id: 'extract_rarium',
    title: 'Rarium Deep Extraction',
    facilityType: 'mine',
    requiredCapabilities: ['advanced_engineering'],
    inputs: {},
    outputs: { rarium: 2 },
    usesDepositResource: 'rarium',
    depositUnitsPerCycle: 2,
    durationSimMs: 3 * STARWARD_HOUR_MS,
    energyDemandMw: 8,
    description: 'Extracts 2× Rarium from a rare-earth deposit.',
  },
  {
    id: 'extract_water',
    title: 'Cryo-Water Extraction',
    facilityType: 'water_extractor',
    requiredCapabilities: ['ordinary_engineering'],
    inputs: {},
    outputs: { water: 4 },
    usesDepositResource: 'water',
    depositUnitsPerCycle: 4,
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 4,
    description: 'Pumps 4× Purified Water from a glacial or subsurface aquifer.',
  },
  {
    id: 'extract_volatile_gas',
    title: 'Volatile Gas Harvesting',
    facilityType: 'atmospheric_harvester',
    requiredCapabilities: ['ordinary_engineering'],
    inputs: {},
    outputs: { volatile_gas: 3 },
    usesDepositResource: 'volatile_gas',
    depositUnitsPerCycle: 3,
    durationSimMs: 2 * STARWARD_HOUR_MS,
    energyDemandMw: 5,
    description: 'Condenses 3× Volatile Gas from an atmospheric or belt deposit.',
  },
  {
    id: 'research_mineral_assay',
    title: 'Powered Mineral Assay',
    facilityType: 'research_facility',
    requiredCapabilities: ['research_lab'],
    inputs: { sparklight: 1, industrial_chemicals: 1 },
    outputs: {},
    dataOutput: 12,
    isResearchAnalysis: true,
    durationSimMs: 3 * STARWARD_HOUR_MS,
    energyDemandMw: 6,
    description: 'Consumes 1× Sparklight + 1× Industrial Chemicals inside a powered lab to generate +12 Research Data.',
  },
];

export function getProductionRecipe(recipeId: string): ProductionRecipe | undefined {
  return PRODUCTION_RECIPES.find((r) => r.id === recipeId);
}

export function getRecipesForFacilityType(facilityType: FacilityType): ProductionRecipe[] {
  return PRODUCTION_RECIPES.filter((r) => r.facilityType === facilityType);
}

export function getBufferUsedUnits(buffer: Partial<Record<GoodId, number>> | undefined): number {
  if (!buffer) return 0;
  let total = 0;
  for (const [k, raw] of Object.entries(buffer)) {
    if (!isValidPhysicalGoodId(k)) continue;
    const qty = Math.max(0, Math.floor(Number(raw) || 0));
    if (qty > 0) total += qty * getGoodDef(k).weight;
  }
  return total;
}

export function getRecipeOutputWeight(recipe: ProductionRecipe): number {
  let w = 0;
  for (const [k, raw] of Object.entries(recipe.outputs)) {
    if (!isValidPhysicalGoodId(k)) continue;
    w += Math.max(0, Math.floor(Number(raw) || 0)) * getGoodDef(k).weight;
  }
  return w;
}

export function generatePoiDeposits(
  sectorSeed: number,
  depth: number,
  node: SectorNode,
  poi: SystemPoi,
): NaturalDeposit[] {
  if (poi.kind !== 'planet' && poi.kind !== 'moon' && poi.kind !== 'asteroids' && poi.kind !== 'deposit') {
    return [];
  }

  const rng = mulberry32(hashSeed(`${sectorSeed}:${depth}:${node.id}:${poi.id}:deposits`));
  const deposits: NaturalDeposit[] = [];
  const depthScale = 1 + (depth - 1) * 0.28;

  const makeDeposit = (
    idx: number,
    resourceId: GoodId,
    baseQty: number,
    difficulty: number,
    baseRate: number,
    suitableFacilityTypes: FacilityType[],
    requiredCapabilities: FacilityCapability[],
    surveyState: NaturalDeposit['surveyState'] = 'unscanned',
  ): NaturalDeposit => {
    const qty = Math.max(12, Math.round((baseQty * (0.85 + rng() * 0.45) * depthScale * Math.max(0.8, poi.yieldMult))));
    const quality = Number((0.8 + rng() * 0.55 + (depth - 1) * 0.08).toFixed(2));
    return {
      id: `dep:${poi.id}:${idx}:${resourceId}`,
      poiId: poi.id,
      resourceId,
      initialQuantity: qty,
      remainingQuantity: qty,
      quality,
      difficulty,
      baseRatePerCycle: baseRate,
      surveyState: poi.explored ? 'surveyed' : surveyState,
      depleted: false,
      suitableFacilityTypes,
      requiredCapabilities,
    };
  };

  if (poi.kind === 'asteroids') {
    deposits.push(
      makeDeposit(0, 'stardust_ore', 85, 1, 3, ['mine'], ['ordinary_engineering'], 'sensor_detected'),
      makeDeposit(1, 'sparklight', 36, 2, 2, ['mine'], ['ordinary_engineering'], 'sensor_detected'),
    );
    if (rng() > 0.35 || depth >= 2) {
      deposits.push(makeDeposit(2, 'rarium', 24, 3, 2, ['mine'], ['advanced_engineering'], 'unscanned'));
    }
    if (depth >= 2 && (node.biome === 'Void Rift' || rng() > 0.6)) {
      deposits.push(makeDeposit(3, 'voidium', 12, 4, 1, ['mine'], ['advanced_engineering'], 'unscanned'));
    }
    return deposits;
  }

  if (poi.kind === 'deposit') {
    const res: GoodId =
      node.biome === 'Dark Matter Vein' || node.biome === 'Void Rift'
        ? rng() > 0.55 ? 'aetherium' : 'rarium'
        : rng() > 0.5 ? 'sparklight' : 'stardust_ore';
    deposits.push(
      makeDeposit(
        0,
        res,
        res === 'stardust_ore' ? 28 : 18,
        res === 'stardust_ore' ? 1 : 2,
        2,
        ['mine'],
        ['ordinary_engineering'],
        'sensor_detected',
      ),
    );
    return deposits;
  }

  if (poi.kind === 'planet') {
    if (poi.hub) {
      const arch: HubArchetype = poi.hub.archetype;
      if (arch === 'Agrarian' || arch === 'Medical') {
        deposits.push(
          makeDeposit(0, 'water', 95, 1, 4, ['water_extractor'], ['ordinary_engineering']),
          makeDeposit(1, 'volatile_gas', 65, 1, 3, ['atmospheric_harvester'], ['ordinary_engineering']),
        );
      } else if (arch === 'Industrial') {
        deposits.push(
          makeDeposit(0, 'stardust_ore', 90, 1, 3, ['mine'], ['ordinary_engineering']),
          makeDeposit(1, 'rarium', 32, 3, 2, ['mine'], ['advanced_engineering']),
          makeDeposit(2, 'water', 48, 1, 3, ['water_extractor'], ['ordinary_engineering']),
        );
      } else if (arch === 'Research') {
        deposits.push(
          makeDeposit(0, 'sparklight', 48, 2, 2, ['mine'], ['ordinary_engineering']),
          makeDeposit(1, 'volatile_gas', 55, 1, 3, ['atmospheric_harvester'], ['ordinary_engineering']),
          makeDeposit(2, 'aetherium', 18, 4, 1, ['mine'], ['advanced_engineering']),
        );
      } else {
        deposits.push(
          makeDeposit(0, 'water', 70, 1, 4, ['water_extractor'], ['ordinary_engineering']),
          makeDeposit(1, 'stardust_ore', 75, 1, 3, ['mine'], ['ordinary_engineering']),
        );
      }
    } else {
      // Uninhabited planet: Cryo / Gas / Barren rocky profiles deterministically from rng
      const roll = rng();
      if (roll < 0.36) {
        deposits.push(
          makeDeposit(0, 'volatile_gas', 90, 1, 3, ['atmospheric_harvester'], ['ordinary_engineering']),
          makeDeposit(1, 'water', 65, 1, 4, ['water_extractor'], ['ordinary_engineering']),
        );
      } else if (roll < 0.72) {
        deposits.push(
          makeDeposit(0, 'stardust_ore', 80, 1, 3, ['mine'], ['ordinary_engineering']),
          makeDeposit(1, 'water', 52, 1, 3, ['water_extractor'], ['ordinary_engineering']),
        );
      } else {
        deposits.push(
          makeDeposit(0, 'stardust_ore', 72, 1, 3, ['mine'], ['ordinary_engineering']),
          makeDeposit(1, 'rarium', 28, 3, 2, ['mine'], ['advanced_engineering']),
        );
      }
    }
    return deposits;
  }

  // Moons
  const moonRoll = rng();
  if (moonRoll < 0.45) {
    deposits.push(
      makeDeposit(0, 'water', 68, 1, 4, ['water_extractor'], ['ordinary_engineering']),
      makeDeposit(1, 'stardust_ore', 54, 1, 3, ['mine'], ['ordinary_engineering']),
    );
  } else {
    deposits.push(
      makeDeposit(0, 'stardust_ore', 64, 1, 3, ['mine'], ['ordinary_engineering']),
      makeDeposit(1, 'sparklight', 26, 2, 2, ['mine'], ['ordinary_engineering']),
    );
  }
  return deposits;
}

export function createFacilityInstance(
  poi: SystemPoi,
  facilityType: FacilityType,
  id: string,
  owner: EconomicEntityRef,
  operator: EconomicEntityRef,
  options: {
    level?: number;
    enabled?: boolean;
    activeRecipeId?: string | null;
    targetDepositId?: string | null;
    inputBuffer?: Partial<Record<GoodId, number>>;
    outputBuffer?: Partial<Record<GoodId, number>>;
    assignedCrewId?: string | null;
    label?: string;
  } = {},
): FacilityInstance {
  const def = FACILITY_TYPE_CATALOG[facilityType];
  const level = Math.max(1, options.level ?? 1);
  const scale = 1 + (level - 1) * 0.35;
  const defaultRecipe = PRODUCTION_RECIPES.find((r) => r.facilityType === facilityType)?.id ?? null;

  return {
    id,
    facilityType,
    label: options.label ?? def.label,
    locationPoiId: poi.id,
    level,
    enabled: options.enabled ?? true,
    operationalState: 'idle',
    owner,
    operator,
    providedCapabilities: [...def.providedCapabilities],
    requiredCapabilities: [...def.requiredCapabilities],
    energyDemandMw: def.baseEnergyDemandMw,
    energyAllocatedMw: 0,
    powerRatio: 0,
    assignedCrewId: options.assignedCrewId ?? null,
    targetDepositId: options.targetDepositId ?? null,
    activeRecipeId: options.activeRecipeId !== undefined ? options.activeRecipeId : defaultRecipe,
    inputBuffer: sanitizePhysicalGoodsMap(options.inputBuffer),
    outputBuffer: sanitizePhysicalGoodsMap(options.outputBuffer),
    inputCapacityUnits: Math.round(def.baseInputCap * scale),
    outputCapacityUnits: Math.round(def.baseOutputCap * scale),
    activeJob: null,
  };
}

export function isHeliosAnchorIds(depth: number, nodeId: number, poiId: string): boolean {
  return depth === 1 && nodeId === 0 && (poiId === 'poi-base-0' || poiId === 'poi-0-station');
}

export function buildDefaultOwnershipAndAccess(
  depth: number,
  nodeId: number,
  poi: SystemPoi,
): { ownership: LocationOwnership; accessPolicy: LocationAccessPolicy } {
  const isAnchor = isHeliosAnchorIds(depth, nodeId, poi.id);
  if (poi.kind === 'base' && poi.station) {
    const st = poi.station;
    if (isAnchor) {
      // Helios Anchor ALWAYS remains Frontier Trade League property (claimable: false, leased starter storage)
      const owner: EconomicEntityRef = { kind: 'faction', id: 'league', label: 'Frontier Trade League' };
      return {
        ownership: { owner, operator: owner, claimable: false },
        accessPolicy: {
          dockingAllowed: true,
          tradeAllowed: true,
          storageRights: 'leased_storage',
          facilityControlAllowed: false,
          serviceFeeMult: 1,
          reason: 'Helios Anchor is operated by the Frontier Trade League with leased starter storage.',
        },
      };
    }

    if (st.claimed) {
      const playerRef: EconomicEntityRef = { kind: 'player', id: 'player', label: 'Starward Captain' };
      return {
        ownership: { owner: playerRef, operator: playerRef, claimable: false },
        accessPolicy: {
          dockingAllowed: true,
          tradeAllowed: true,
          storageRights: 'owned',
          facilityControlAllowed: true,
          serviceFeeMult: 0.4,
        },
      };
    }

    // Legacy save migration grace: if an unclaimed outer station already holds player items in warehouse, allow safe withdrawal without silent loss
    const legacyWarehouseQty = Object.values(st.warehouse || {}).reduce((acc, q) => acc + Math.max(0, Number(q) || 0), 0);
    const facOwner: EconomicEntityRef = { kind: 'faction', id: st.faction, label: st.faction.toUpperCase() };
    return {
      ownership: { owner: facOwner, operator: facOwner, claimable: true },
      accessPolicy: {
        dockingAllowed: true,
        tradeAllowed: true,
        storageRights: legacyWarehouseQty > 0 ? 'withdraw_only' : 'none',
        facilityControlAllowed: false,
        serviceFeeMult: 1,
        reason: legacyWarehouseQty > 0
          ? 'Unclaimed station holds legacy cargo: withdraw only until station ownership is claimed.'
          : `Claim ${poi.name} ownership to unlock warehouse storage and facility control.`,
      },
    };
  }

  if (poi.kind === 'planet' && poi.hub) {
    const hub = poi.hub;
    if (hub.outpostSettled) {
      const playerRef: EconomicEntityRef = { kind: 'player', id: 'player', label: 'Starward Captain' };
      return {
        ownership: { owner: playerRef, operator: playerRef, claimable: false },
        accessPolicy: {
          dockingAllowed: false,
          tradeAllowed: Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered),
          storageRights: 'owned',
          facilityControlAllowed: true,
          serviceFeeMult: 1,
        },
      };
    }
    const facOwner: EconomicEntityRef = { kind: 'faction', id: hub.faction, label: hub.faction.toUpperCase() };
    return {
      ownership: { owner: facOwner, operator: facOwner, claimable: true },
      accessPolicy: {
        dockingAllowed: false,
        tradeAllowed: Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered),
        storageRights: 'none',
        facilityControlAllowed: false,
        serviceFeeMult: 1,
      },
    };
  }

  const unclaimed: EconomicEntityRef = { kind: 'unclaimed', id: 'unclaimed', label: 'Unclaimed Frontier' };
  return {
    ownership: { owner: unclaimed, claimable: false },
    accessPolicy: {
      dockingAllowed: false,
      tradeAllowed: false,
      storageRights: 'none',
      facilityControlAllowed: false,
      serviceFeeMult: 1,
    },
  };
}

export function buildDefaultLocationPower(poi: SystemPoi): LocationPowerState {
  if (poi.kind === 'base' && poi.station) {
    const level = Math.max(1, poi.station.level);
    const supplyMw = 22 + (level - 1) * 10;
    const reserveMaxMwSec = 160 + (level - 1) * 60;
    return {
      supplyMw,
      demandMw: 0,
      allocatedMw: 0,
      powerRatio: 1,
      reserveMwSec: reserveMaxMwSec,
      reserveMaxMwSec,
      deficitMw: 0,
      operational: true,
    };
  }
  if (poi.kind === 'planet' && poi.hub?.outpostSettled) {
    const level = Math.max(1, poi.hub.outpostLevel);
    const supplyMw = 16 + (level - 1) * 8;
    const reserveMaxMwSec = 120 + (level - 1) * 40;
    return {
      supplyMw,
      demandMw: 0,
      allocatedMw: 0,
      powerRatio: 1,
      reserveMwSec: reserveMaxMwSec,
      reserveMaxMwSec,
      deficitMw: 0,
      operational: true,
    };
  }
  if (poi.kind === 'planet' && poi.hub) {
    return {
      supplyMw: 20,
      demandMw: 0,
      allocatedMw: 0,
      powerRatio: 1,
      reserveMwSec: 120,
      reserveMaxMwSec: 120,
      deficitMw: 0,
      operational: true,
    };
  }
  return {
    supplyMw: 0,
    demandMw: 0,
    allocatedMw: 0,
    powerRatio: 0,
    reserveMwSec: 0,
    reserveMaxMwSec: 0,
    deficitMw: 0,
    operational: false,
  };
}

function getStationFacilityBlueprints(specialty: StationSpecialty): Array<{ type: FacilityType; recipeId: string }> {
  switch (specialty) {
    case 'Mining':
      return [
        { type: 'mine', recipeId: 'extract_stardust_ore' },
        { type: 'refinery', recipeId: 'ferronium_smelting' },
      ];
    case 'Refinery':
      return [
        { type: 'refinery', recipeId: 'ferronium_smelting' },
        { type: 'chemical_plant', recipeId: 'industrial_chem_synth' },
        { type: 'alloy_foundry', recipeId: 'precision_alloy_mfg' },
      ];
    case 'Orbital':
      return [
        { type: 'farm', recipeId: 'ration_prod' },
        { type: 'refinery', recipeId: 'ferronium_smelting' },
        { type: 'component_manufacturer', recipeId: 'ship_component_mfg' },
      ];
    case 'Research':
      return [
        { type: 'research_facility', recipeId: 'research_mineral_assay' },
        { type: 'electronics_factory', recipeId: 'photonic_circuit_mfg' },
      ];
  }
}

function getHubFacilityBlueprints(archetype: HubArchetype): Array<{ type: FacilityType; recipeId: string }> {
  switch (archetype) {
    case 'Agrarian':
      return [
        { type: 'water_extractor', recipeId: 'extract_water' },
        { type: 'farm', recipeId: 'plant_prod' },
        { type: 'farm', recipeId: 'ration_prod' },
      ];
    case 'Industrial':
      return [
        { type: 'mine', recipeId: 'extract_stardust_ore' },
        { type: 'refinery', recipeId: 'ferronium_smelting' },
        { type: 'alloy_foundry', recipeId: 'precision_alloy_mfg' },
      ];
    case 'Medical':
      return [
        { type: 'water_extractor', recipeId: 'extract_water' },
        { type: 'pharmaceutical_facility', recipeId: 'medicine_prod' },
      ];
    case 'Frontier':
      return [
        { type: 'water_extractor', recipeId: 'extract_water' },
        { type: 'atmospheric_harvester', recipeId: 'extract_volatile_gas' },
        { type: 'farm', recipeId: 'ration_prod' },
      ];
    case 'Research':
      return [
        { type: 'research_facility', recipeId: 'research_mineral_assay' },
        { type: 'electronics_factory', recipeId: 'photonic_circuit_mfg' },
      ];
  }
}

export function generatePoiFacilities(
  depth: number,
  nodeId: number,
  poi: SystemPoi,
  ownership: LocationOwnership,
): FacilityInstance[] {
  const facilities: FacilityInstance[] = [];
  const isAnchor = isHeliosAnchorIds(depth, nodeId, poi.id);

  if (poi.kind === 'base' && poi.station) {
    const owner = ownership.owner;
    const operator = ownership.operator ?? owner;
    const specs = getStationFacilityBlueprints(poi.station.specialty);
    specs.forEach((bp, idx) => {
      const fid = `fac:${poi.id}:${idx}:${bp.type}`;
      facilities.push(
        createFacilityInstance(poi, bp.type, fid, owner, operator, {
          level: poi.station!.level,
          enabled: true,
          activeRecipeId: bp.recipeId,
          assignedCrewId: idx === 0 ? poi.station!.assignedCrewId : null,
          label: `${poi.name} ${FACILITY_TYPE_CATALOG[bp.type].label}`,
        }),
      );
    });
    // Helios Anchor includes a public Trade & Storage Annex (still League-owned)
    if (isAnchor) {
      facilities.push(
        createFacilityInstance(poi, 'storage_facility', `fac:${poi.id}:league-depot`, owner, operator, {
          level: 1,
          enabled: true,
          activeRecipeId: null,
          label: 'League Starter Storage Depot',
        }),
      );
    }
    return facilities;
  }

  if (poi.kind === 'planet' && poi.hub) {
    const owner = ownership.owner;
    const operator = ownership.operator ?? owner;
    if (poi.hub.outpostSettled) {
      // Settled player outpost has a starter Smelter/Refinery + Hydro Farm + Assay Lab
      const deposits = poi.deposits || [];
      const firstExtractDep = deposits[0];
      if (firstExtractDep) {
        const facType = firstExtractDep.suitableFacilityTypes[0] || 'mine';
        const extractRecipe =
          PRODUCTION_RECIPES.find((r) => r.usesDepositResource === firstExtractDep.resourceId)?.id || 'extract_stardust_ore';
        facilities.push(
          createFacilityInstance(poi, facType, `fac:${poi.id}:outpost-ext`, owner, operator, {
            level: poi.hub.outpostLevel,
            enabled: true,
            activeRecipeId: extractRecipe,
            targetDepositId: firstExtractDep.id,
            assignedCrewId: poi.hub.outpostCrewId,
            label: `${poi.name} Outpost ${FACILITY_TYPE_CATALOG[facType].label}`,
          }),
        );
      }
      facilities.push(
        createFacilityInstance(poi, 'refinery', `fac:${poi.id}:outpost-ref`, owner, operator, {
          level: poi.hub.outpostLevel,
          enabled: true,
          activeRecipeId: 'ferronium_smelting',
          label: `${poi.name} Outpost Refinery`,
        }),
        createFacilityInstance(poi, 'research_facility', `fac:${poi.id}:outpost-lab`, owner, operator, {
          level: poi.hub.outpostLevel,
          enabled: true,
          activeRecipeId: 'research_mineral_assay',
          label: `${poi.name} Outpost Research Lab`,
        }),
      );
      return facilities;
    }

    if (poi.hasCommercialInfrastructure) {
      const specs = getHubFacilityBlueprints(poi.hub.archetype);
      specs.forEach((bp, idx) => {
        const matchDep = (poi.deposits || []).find((d) => d.suitableFacilityTypes.includes(bp.type));
        facilities.push(
          createFacilityInstance(poi, bp.type, `fac:${poi.id}:hub-${idx}-${bp.type}`, owner, operator, {
            level: 1,
            enabled: true,
            activeRecipeId: bp.recipeId,
            targetDepositId: matchDep?.id ?? null,
            label: `${poi.name} ${FACILITY_TYPE_CATALOG[bp.type].label}`,
          }),
        );
      });
    }
  }

  return facilities;
}

export function ensurePoiEconomicStructures(
  sectorSeed: number,
  depth: number,
  node: SectorNode,
  poi: SystemPoi,
): void {
  if (!poi.deposits) {
    poi.deposits = generatePoiDeposits(sectorSeed, depth, node, poi);
  }
  if (!poi.ownership || !poi.accessPolicy) {
    const built = buildDefaultOwnershipAndAccess(depth, node.id, poi);
    if (!poi.ownership) poi.ownership = built.ownership;
    if (!poi.accessPolicy) poi.accessPolicy = built.accessPolicy;
  }
  if (poi.station) {
    poi.station.ownership = poi.ownership;
    poi.station.accessPolicy = poi.accessPolicy;
  }
  if (poi.hub) {
    poi.hub.ownership = poi.ownership;
    poi.hub.accessPolicy = poi.accessPolicy;
  }
  if (!poi.locationPower) {
    poi.locationPower = buildDefaultLocationPower(poi);
  }
  if (!poi.facilities) {
    poi.facilities = generatePoiFacilities(depth, node.id, poi, poi.ownership);
  }
  evaluateLocationPower(poi, 0);
}

export function syncPoiOwnershipAndPolicies(depth: number, nodeId: number, poi: SystemPoi): void {
  const rebuilt = buildDefaultOwnershipAndAccess(depth, nodeId, poi);
  poi.ownership = rebuilt.ownership;
  poi.accessPolicy = rebuilt.accessPolicy;
  if (poi.station) {
    poi.station.ownership = rebuilt.ownership;
    poi.station.accessPolicy = rebuilt.accessPolicy;
  }
  if (poi.hub) {
    poi.hub.ownership = rebuilt.ownership;
    poi.hub.accessPolicy = rebuilt.accessPolicy;
  }
  if (poi.facilities) {
    const owner = rebuilt.ownership.owner;
    const operator = rebuilt.ownership.operator ?? owner;
    for (const fac of poi.facilities) {
      if (!isHeliosAnchorIds(depth, nodeId, poi.id) && (poi.station?.claimed || poi.hub?.outpostSettled)) {
        fac.owner = owner;
        fac.operator = operator;
      }
    }
  }
  if (!poi.locationPower) {
    poi.locationPower = buildDefaultLocationPower(poi);
  } else if (poi.station) {
    const targetSupply = 22 + (Math.max(1, poi.station.level) - 1) * 10;
    if (poi.locationPower.supplyMw < targetSupply) {
      poi.locationPower.supplyMw = targetSupply;
    }
    poi.locationPower.reserveMaxMwSec = Math.max(poi.locationPower.reserveMaxMwSec, 160 + (poi.station.level - 1) * 60);
  } else if (poi.hub?.outpostSettled) {
    const targetSupply = 16 + (Math.max(1, poi.hub.outpostLevel) - 1) * 8;
    if (poi.locationPower.supplyMw < targetSupply) {
      poi.locationPower.supplyMw = targetSupply;
    }
    poi.locationPower.reserveMaxMwSec = Math.max(poi.locationPower.reserveMaxMwSec, 120 + (poi.hub.outpostLevel - 1) * 40);
  }
}

export function applyPoiEconomicDeltas(poi: SystemPoi, delta: PoiDelta): void {
  if (delta.ownership) poi.ownership = delta.ownership;
  if (delta.accessPolicy) poi.accessPolicy = delta.accessPolicy;
  if (delta.locationPower) poi.locationPower = { ...delta.locationPower };

  if (delta.depositDeltas && poi.deposits) {
    for (const dep of poi.deposits) {
      const dd = delta.depositDeltas[dep.id];
      if (!dd) continue;
      dep.remainingQuantity = Math.max(0, Math.floor(dd.remainingQuantity));
      dep.depleted = Boolean(dd.depleted || dep.remainingQuantity <= 0);
      dep.surveyState = dep.depleted ? 'depleted' : dd.surveyState;
    }
  }

  if (delta.facilityDeltas) {
    poi.facilities = poi.facilities || [];
    for (const [facId, fd] of Object.entries(delta.facilityDeltas)) {
      if (!fd) continue;
      let fac = poi.facilities.find((f) => f.id === facId);
      if (!fac && fd.facilityType) {
        fac = createFacilityInstance(
          poi,
          fd.facilityType,
          facId,
          fd.owner || poi.ownership?.owner || { kind: 'faction', id: 'neutral', label: 'Independent' },
          fd.operator || fd.owner || poi.ownership?.operator || { kind: 'faction', id: 'neutral', label: 'Independent' },
        );
        poi.facilities.push(fac);
      }
      if (!fac) continue;
      if (typeof fd.level === 'number') fac.level = Math.max(1, Math.floor(fd.level));
      if (typeof fd.enabled === 'boolean') fac.enabled = fd.enabled;
      if (fd.operationalState) fac.operationalState = fd.operationalState;
      if (fd.owner) fac.owner = fd.owner;
      if (fd.operator) fac.operator = fd.operator;
      if (fd.assignedCrewId !== undefined) fac.assignedCrewId = fd.assignedCrewId;
      if (fd.targetDepositId !== undefined) fac.targetDepositId = fd.targetDepositId;
      if (fd.activeRecipeId !== undefined) fac.activeRecipeId = fd.activeRecipeId;
      if (fd.inputBuffer) fac.inputBuffer = sanitizePhysicalGoodsMap(fd.inputBuffer);
      if (fd.outputBuffer) fac.outputBuffer = sanitizePhysicalGoodsMap(fd.outputBuffer);
      if (fd.activeJob !== undefined) {
        fac.activeJob = fd.activeJob ? { ...fd.activeJob } : null;
      }
    }
  }
}

export function buildPoiDepositDeltas(poi: SystemPoi): Record<string, DepositDelta> | undefined {
  if (!poi.deposits || poi.deposits.length === 0) return undefined;
  const out: Record<string, DepositDelta> = {};
  for (const dep of poi.deposits) {
    if (dep.remainingQuantity < dep.initialQuantity || dep.surveyState !== 'unscanned' || dep.depleted) {
      out[dep.id] = {
        remainingQuantity: dep.remainingQuantity,
        surveyState: dep.surveyState,
        depleted: dep.depleted,
      };
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function buildPoiFacilityDeltas(poi: SystemPoi): Record<string, FacilityDelta> | undefined {
  if (!poi.facilities || poi.facilities.length === 0) return undefined;
  const out: Record<string, FacilityDelta> = {};
  for (const fac of poi.facilities) {
    out[fac.id] = {
      facilityType: fac.facilityType,
      level: fac.level,
      enabled: fac.enabled,
      operationalState: fac.operationalState,
      owner: fac.owner,
      operator: fac.operator,
      assignedCrewId: fac.assignedCrewId,
      targetDepositId: fac.targetDepositId,
      activeRecipeId: fac.activeRecipeId,
      inputBuffer: { ...fac.inputBuffer },
      outputBuffer: { ...fac.outputBuffer },
      activeJob: fac.activeJob ? { ...fac.activeJob } : null,
    };
  }
  return out;
}

export function revealPoiDepositsOnSurvey(poi: SystemPoi, surveyType: 'surface' | 'probe' = 'surface'): number {
  if (!poi.deposits || poi.deposits.length === 0) return 0;
  let newlySurveyed = 0;
  for (const dep of poi.deposits) {
    if (dep.depleted || dep.remainingQuantity <= 0) {
      dep.depleted = true;
      dep.surveyState = 'depleted';
      continue;
    }
    if (surveyType === 'surface') {
      if (dep.surveyState !== 'surveyed') {
        dep.surveyState = 'surveyed';
        newlySurveyed++;
      }
    } else if (dep.surveyState === 'unscanned') {
      dep.surveyState = 'sensor_detected';
      newlySurveyed++;
    }
  }
  return newlySurveyed;
}

export function findPoiDepositForResource(
  poi: SystemPoi,
  resourceId: GoodId,
  preferredDepositId?: string | null,
): NaturalDeposit | undefined {
  if (!poi.deposits || poi.deposits.length === 0) return undefined;
  if (preferredDepositId) {
    const exact = poi.deposits.find((d) => d.id === preferredDepositId && d.resourceId === resourceId);
    if (exact) return exact;
  }
  return poi.deposits.find((d) => d.resourceId === resourceId && !d.depleted && d.remainingQuantity > 0)
    || poi.deposits.find((d) => d.resourceId === resourceId);
}

export function consumeDepositUnits(deposit: NaturalDeposit, units: number): { drawn: number; remaining: number; depleted: boolean } {
  if (units <= 0 || deposit.depleted || deposit.remainingQuantity <= 0) {
    deposit.depleted = true;
    deposit.surveyState = 'depleted';
    return { drawn: 0, remaining: 0, depleted: true };
  }
  const drawn = Math.min(deposit.remainingQuantity, Math.floor(units));
  deposit.remainingQuantity = Math.max(0, deposit.remainingQuantity - drawn);
  if (deposit.remainingQuantity <= 0) {
    deposit.depleted = true;
    deposit.surveyState = 'depleted';
  }
  return {
    drawn,
    remaining: deposit.remainingQuantity,
    depleted: deposit.depleted,
  };
}

export function evaluateLocationPower(poi: SystemPoi, dtSimSec = 0): LocationPowerState {
  const power = poi.locationPower || buildDefaultLocationPower(poi);
  poi.locationPower = power;

  const facilities = poi.facilities || [];
  let demandMw = 0;
  for (const fac of facilities) {
    if (!fac.enabled) continue;
    const isDemanding = Boolean(fac.activeJob && fac.activeJob.status !== 'completed' && fac.activeJob.status !== 'paused');
    if (!isDemanding) continue;
    const recipe = fac.activeJob ? getProductionRecipe(fac.activeJob.recipeId) : undefined;
    demandMw += recipe?.energyDemandMw ?? fac.energyDemandMw;
  }

  power.demandMw = demandMw;

  if (power.supplyMw <= 0 && power.reserveMwSec <= 0) {
    power.allocatedMw = 0;
    power.powerRatio = 0;
    power.deficitMw = demandMw;
    power.operational = false;
  } else if (demandMw <= 0) {
    power.allocatedMw = 0;
    power.powerRatio = power.supplyMw > 0 ? 1 : 0;
    power.deficitMw = 0;
    power.operational = power.supplyMw > 0;
    if (dtSimSec > 0 && power.supplyMw > 0 && power.reserveMwSec < power.reserveMaxMwSec) {
      power.reserveMwSec = Math.min(power.reserveMaxMwSec, power.reserveMwSec + power.supplyMw * 0.25 * dtSimSec);
    }
  } else if (power.supplyMw >= demandMw) {
    power.allocatedMw = demandMw;
    power.powerRatio = 1;
    power.deficitMw = 0;
    power.operational = true;
    if (dtSimSec > 0 && power.reserveMwSec < power.reserveMaxMwSec) {
      power.reserveMwSec = Math.min(power.reserveMaxMwSec, power.reserveMwSec + (power.supplyMw - demandMw) * 0.35 * dtSimSec);
    }
  } else {
    const gapMw = demandMw - power.supplyMw;
    const reserveDrawCapacity = dtSimSec > 0 ? power.reserveMwSec / Math.max(0.001, dtSimSec) : 0;
    const fromReserve = Math.min(gapMw, reserveDrawCapacity);
    if (dtSimSec > 0 && fromReserve > 0) {
      power.reserveMwSec = Math.max(0, power.reserveMwSec - fromReserve * dtSimSec);
    }
    const effectiveSupply = Math.max(0, power.supplyMw + fromReserve);
    power.allocatedMw = Number(Math.min(demandMw, effectiveSupply).toFixed(2));
    power.powerRatio = Number(Math.max(0, Math.min(1, effectiveSupply / demandMw)).toFixed(3));
    power.deficitMw = Number(Math.max(0, demandMw - effectiveSupply).toFixed(2));
    power.operational = power.powerRatio > 0;
  }

  for (const fac of facilities) {
    const recipe = fac.activeJob ? getProductionRecipe(fac.activeJob.recipeId) : undefined;
    const reqMw = recipe?.energyDemandMw ?? fac.energyDemandMw;
    if (!fac.enabled || !fac.activeJob || fac.activeJob.status === 'completed' || fac.activeJob.status === 'paused') {
      fac.energyAllocatedMw = 0;
      fac.powerRatio = fac.enabled ? power.powerRatio : 0;
    } else {
      fac.powerRatio = power.powerRatio;
      fac.energyAllocatedMw = Number((reqMw * power.powerRatio).toFixed(2));
    }
  }

  return power;
}

export function canFacilityRunRecipe(fac: FacilityInstance, recipe: ProductionRecipe): { ok: boolean; reason?: string } {
  if (fac.facilityType !== recipe.facilityType) {
    return {
      ok: false,
      reason: `${FACILITY_TYPE_CATALOG[fac.facilityType].label} cannot execute ${recipe.title} (requires ${FACILITY_TYPE_CATALOG[recipe.facilityType].label}).`,
    };
  }
  const hasCaps = recipe.requiredCapabilities.every((cap) => fac.providedCapabilities.includes(cap) || fac.requiredCapabilities.includes(cap));
  if (!hasCaps) {
    return {
      ok: false,
      reason: `${fac.label} lacks required capabilities for ${recipe.title}.`,
    };
  }
  return { ok: true };
}

export function hasInputsInFacilityBuffer(fac: FacilityInstance, recipe: ProductionRecipe): { ok: boolean; missingGood?: GoodId } {
  for (const [k, rawQty] of Object.entries(recipe.inputs)) {
    if (!isValidPhysicalGoodId(k)) continue;
    const req = Math.max(0, Math.floor(Number(rawQty) || 0));
    const have = Math.floor(fac.inputBuffer[k] || 0);
    if (have < req) {
      return { ok: false, missingGood: k };
    }
  }
  return { ok: true };
}

export function startProductionJob(
  poi: SystemPoi,
  facilityId: string,
  recipeId: string,
  simTimeMs: number,
  options: { requirePlayerControl?: boolean } = {},
): { ok: boolean; job?: ProductionJob; reason?: string } {
  const fac = poi.facilities?.find((f) => f.id === facilityId);
  if (!fac) return { ok: false, reason: 'Facility not found at this location.' };

  if (options.requirePlayerControl !== false) {
    const canControl =
      poi.accessPolicy?.facilityControlAllowed === true ||
      fac.owner.kind === 'player' ||
      fac.operator.kind === 'player';
    if (!canControl) {
      return {
        ok: false,
        reason: `${fac.label} is operated by ${fac.operator.label || fac.owner.id} — read-only until ownership or operating authorization is granted.`,
      };
    }
  }

  if (!fac.enabled) {
    return { ok: false, reason: `${fac.label} is powered down / disabled. Enable it before starting production.` };
  }

  if (fac.activeJob && fac.activeJob.status !== 'completed') {
    return { ok: false, reason: `${fac.label} already has an active production job.` };
  }

  const recipe = getProductionRecipe(recipeId);
  if (!recipe) return { ok: false, reason: `Unknown production recipe "${recipeId}".` };

  const compat = canFacilityRunRecipe(fac, recipe);
  if (!compat.ok) return { ok: false, reason: compat.reason };

  // Validate deposit if extraction recipe
  if (recipe.usesDepositResource) {
    const dep = findPoiDepositForResource(poi, recipe.usesDepositResource, fac.targetDepositId);
    const reqUnits = recipe.depositUnitsPerCycle ?? 1;
    if (!dep || dep.depleted || dep.remainingQuantity < reqUnits) {
      return {
        ok: false,
        reason: `Local ${getGoodDef(recipe.usesDepositResource).name} deposit is depleted or insufficient.`,
      };
    }
    fac.targetDepositId = dep.id;
  }

  // Validate input buffer & output buffer capacity
  const inputCheck = hasInputsInFacilityBuffer(fac, recipe);
  if (!inputCheck.ok && inputCheck.missingGood) {
    return {
      ok: false,
      reason: `Missing ${getGoodDef(inputCheck.missingGood).name} in ${fac.label} input buffer.`,
    };
  }

  const outUsed = getBufferUsedUnits(fac.outputBuffer);
  const outNeed = getRecipeOutputWeight(recipe);
  if (outUsed + outNeed > fac.outputCapacityUnits) {
    return {
      ok: false,
      reason: `${fac.label} output buffer is full (${outUsed}/${fac.outputCapacityUnits}u). Withdraw output goods first.`,
    };
  }

  const job: ProductionJob = {
    id: `job:${fac.id}:${simTimeMs}`,
    recipeId: recipe.id,
    facilityId: fac.id,
    status: 'running',
    progressSimMs: 0,
    durationSimMs: Math.max(1000, Math.round(recipe.durationSimMs / (1 + (fac.level - 1) * 0.2))),
    lastUpdatedSimMs: simTimeMs,
    inputsConsumedAtStart: false,
    depositDrawnAtStart: false,
    outputCommitted: false,
    cyclesCompleted: 0,
  };

  fac.activeRecipeId = recipe.id;
  fac.activeJob = job;

  // Evaluate power allocation immediately and attempt input consumption on start
  evaluateLocationPower(poi, 0);
  stepSingleFacilityJob(poi, fac, 0, simTimeMs);
  return { ok: true, job };
}

export function toggleFacilityEnabled(poi: SystemPoi, facilityId: string, enabled?: boolean): { ok: boolean; enabled: boolean; reason?: string } {
  const fac = poi.facilities?.find((f) => f.id === facilityId);
  if (!fac) return { ok: false, enabled: false, reason: 'Facility not found.' };
  if (poi.accessPolicy && !poi.accessPolicy.facilityControlAllowed && fac.owner.kind !== 'player') {
    return { ok: false, enabled: fac.enabled, reason: `${fac.label} is not under player operational control.` };
  }
  fac.enabled = enabled !== undefined ? enabled : !fac.enabled;
  if (!fac.enabled) {
    fac.operationalState = 'paused';
    if (fac.activeJob && fac.activeJob.status !== 'completed') {
      fac.activeJob.status = 'paused';
      fac.activeJob.blockerReason = 'Facility disabled by operator.';
    }
  } else if (fac.activeJob && fac.activeJob.status === 'paused') {
    fac.activeJob.status = 'running';
    fac.activeJob.blockerReason = undefined;
  } else if (!fac.activeJob) {
    fac.operationalState = 'idle';
  }
  evaluateLocationPower(poi, 0);
  return { ok: true, enabled: fac.enabled };
}

function stepSingleFacilityJob(
  poi: SystemPoi,
  fac: FacilityInstance,
  dtSimMs: number,
  simTimeMs: number,
  stateForData?: GameState,
): { completedNow: boolean; dataGained: number } {
  const job = fac.activeJob;
  if (!job) {
    fac.operationalState = fac.enabled ? 'idle' : 'paused';
    return { completedNow: false, dataGained: 0 };
  }

  if (job.outputCommitted || job.status === 'completed') {
    job.status = 'completed';
    fac.operationalState = fac.enabled ? 'idle' : 'paused';
    return { completedNow: false, dataGained: 0 };
  }

  if (!fac.enabled || job.status === 'paused') {
    job.status = 'paused';
    fac.operationalState = 'paused';
    job.lastUpdatedSimMs = simTimeMs;
    return { completedNow: false, dataGained: 0 };
  }

  const recipe = getProductionRecipe(job.recipeId);
  if (!recipe) {
    job.status = 'paused';
    job.blockerReason = 'Invalid recipe.';
    fac.operationalState = 'damaged';
    return { completedNow: false, dataGained: 0 };
  }

  // Step 1: Consume inputs + deposit once at job start (never double-consumed if paused/resumed)
  if (!job.inputsConsumedAtStart) {
    const inputCheck = hasInputsInFacilityBuffer(fac, recipe);
    if (!inputCheck.ok && inputCheck.missingGood) {
      job.status = 'stalled_input';
      job.blockerReason = `Waiting for ${getGoodDef(inputCheck.missingGood).name}`;
      fac.operationalState = 'stalled_input';
      job.lastUpdatedSimMs = simTimeMs;
      return { completedNow: false, dataGained: 0 };
    }

    if (recipe.usesDepositResource && !job.depositDrawnAtStart) {
      const dep = findPoiDepositForResource(poi, recipe.usesDepositResource, fac.targetDepositId);
      const reqUnits = recipe.depositUnitsPerCycle ?? 1;
      if (!dep || dep.depleted || dep.remainingQuantity < reqUnits) {
        job.status = 'stalled_deposit';
        job.blockerReason = `Deposit exhausted (${getGoodDef(recipe.usesDepositResource).name})`;
        fac.operationalState = 'stalled_deposit';
        job.lastUpdatedSimMs = simTimeMs;
        return { completedNow: false, dataGained: 0 };
      }
      consumeDepositUnits(dep, reqUnits);
      fac.targetDepositId = dep.id;
      job.depositDrawnAtStart = true;
    }

    for (const [k, rawQty] of Object.entries(recipe.inputs)) {
      if (!isValidPhysicalGoodId(k)) continue;
      const req = Math.max(0, Math.floor(Number(rawQty) || 0));
      if (req <= 0) continue;
      const rem = Math.max(0, Math.floor(fac.inputBuffer[k] || 0) - req);
      if (rem > 0) fac.inputBuffer[k] = rem;
      else delete fac.inputBuffer[k];
    }
    job.inputsConsumedAtStart = true;
  }

  // Step 2: Check output buffer room before running/committing
  const outUsed = getBufferUsedUnits(fac.outputBuffer);
  const outNeed = getRecipeOutputWeight(recipe);
  if (outUsed + outNeed > fac.outputCapacityUnits) {
    job.status = 'stalled_output_full';
    job.blockerReason = 'Output buffer full';
    fac.operationalState = 'stalled_output_full';
    job.lastUpdatedSimMs = simTimeMs;
    return { completedNow: false, dataGained: 0 };
  }

  // Step 3: Require power ratio > 0 (unpowered facilities stall cleanly)
  const powerRatio = Math.max(0, Math.min(1, fac.powerRatio));
  if (powerRatio <= 0) {
    job.status = 'stalled_power';
    job.blockerReason = 'Unpowered';
    fac.operationalState = 'underpowered';
    job.lastUpdatedSimMs = simTimeMs;
    return { completedNow: false, dataGained: 0 };
  }

  // Step 4: Advance progress
  job.status = 'running';
  job.blockerReason = undefined;
  fac.operationalState = powerRatio < 0.99 ? 'underpowered' : 'active';
  if (dtSimMs > 0) {
    job.progressSimMs = Math.min(job.durationSimMs, job.progressSimMs + dtSimMs * powerRatio);
  }
  job.lastUpdatedSimMs = simTimeMs;

  if (job.progressSimMs < job.durationSimMs) {
    return { completedNow: false, dataGained: 0 };
  }

  // Step 5: Idempotent output commit guard
  if (!job.outputCommitted) {
    for (const [k, rawQty] of Object.entries(recipe.outputs)) {
      if (!isValidPhysicalGoodId(k)) continue;
      const qty = Math.max(0, Math.floor(Number(rawQty) || 0));
      if (qty > 0) {
        fac.outputBuffer[k] = (fac.outputBuffer[k] || 0) + qty;
      }
    }
    let dataGained = 0;
    if (recipe.dataOutput && recipe.dataOutput > 0 && stateForData && (fac.operator.kind === 'player' || fac.owner.kind === 'player')) {
      stateForData.data += recipe.dataOutput;
      dataGained = recipe.dataOutput;
    }
    job.outputCommitted = true;
    job.cyclesCompleted += 1;
    job.status = 'completed';
    fac.operationalState = 'idle';
    return { completedNow: true, dataGained };
  }

  return { completedNow: false, dataGained: 0 };
}

export function advancePoiIndustry(
  poi: SystemPoi,
  dtSimMs: number,
  simTimeMs: number,
  state?: GameState,
): { completedJobs: number; dataGained: number } {
  if (!poi.facilities || poi.facilities.length === 0) {
    evaluateLocationPower(poi, Math.max(0, dtSimMs) / 1000);
    return { completedJobs: 0, dataGained: 0 };
  }

  const dtSec = Math.max(0, dtSimMs) / 1000;
  evaluateLocationPower(poi, dtSec);

  let completedJobs = 0;
  let dataGained = 0;
  for (const fac of poi.facilities) {
    const res = stepSingleFacilityJob(poi, fac, dtSimMs, simTimeMs, state);
    if (res.completedNow) completedJobs++;
    dataGained += res.dataGained;
  }

  return { completedJobs, dataGained };
}

export function advanceSectorIndustry(
  state: GameState,
  dtSimMs: number,
  simTimeMs = state.calendar.simTimeMs,
): { completedJobs: number; dataGained: number } {
  let completedJobs = 0;
  let dataGained = 0;
  for (const node of state.sector.nodes) {
    if (!node.system) continue;
    for (const poi of node.system.pois) {
      if (poi.surfaceRig || poi.surfaceRigs?.length) advanceSurfaceRig(poi, dtSimMs, state, node.id);
      if (poi.facilities && poi.facilities.length > 0) {
        const res = advancePoiIndustry(poi, dtSimMs, simTimeMs, state);
        completedJobs += res.completedJobs;
        dataGained += res.dataGained;
      }
    }
  }
  return { completedJobs, dataGained };
}

// ============================================================================
// UNIQUE DISCOVERY RESEARCH REPORT COMMERCE (SINGLE GLOBAL SALE)
// ============================================================================

export function buildResearchReportId(
  kind: ResearchReportDiscoveryKind,
  depth: number,
  nodeId: number,
  poiId?: string,
): string {
  return poiId
    ? `report:${kind}:s${depth}:n${nodeId}:${poiId}`
    : `report:${kind}:s${depth}:n${nodeId}`;
}

export function computeResearchReportValue(
  kind: ResearchReportDiscoveryKind,
  depth: number,
  node: SectorNode,
  poi?: SystemPoi,
): { rarityScore: number; creditValue: number } {
  const kindBase: Record<ResearchReportDiscoveryKind, number> = {
    system_chart: 95,
    surface_survey: 130,
    probe_recon: 110,
    deep_anomaly: 185,
    facility_analysis: 145,
  };
  const tierFactor = 1 + (node.riskTier || 0) * 0.25 + (depth - 1) * 0.35;
  const depositRichness = poi?.deposits?.reduce((sum, d) => sum + (d.quality || 1), 0) ?? 1;
  const rarityScore = Number((tierFactor * Math.max(1, Math.min(2.4, depositRichness * 0.55))).toFixed(2));
  const creditValue = Math.max(60, Math.round(kindBase[kind] * rarityScore));
  return { rarityScore, creditValue };
}

export function ensureResearchReport(
  state: GameState,
  params: {
    kind: ResearchReportDiscoveryKind;
    node: SectorNode;
    poi?: SystemPoi;
    title: string;
    subjectName: string;
  },
): ResearchReportRecord | null {
  if (!Array.isArray(state.researchReports)) state.researchReports = [];
  const depth = state.sector.depth;
  const id = buildResearchReportId(params.kind, depth, params.node.id, params.poi?.id);
  const existing = state.researchReports.find((r) => r.id === id);
  if (existing) return null;

  const { rarityScore, creditValue } = computeResearchReportValue(params.kind, depth, params.node, params.poi);
  const rec: ResearchReportRecord = {
    id,
    title: params.title,
    discoveryKind: params.kind,
    sectorDepth: depth,
    nodeId: params.node.id,
    poiId: params.poi?.id,
    subjectName: params.subjectName,
    rarityScore,
    creditValue,
    createdAtSimMs: state.calendar.simTimeMs,
    soldToEntityId: null,
  };
  state.researchReports.unshift(rec);
  return rec;
}

export function getResearchReportBuyerAtPoi(
  state: GameState,
  nodeId: number,
  poiId: string,
): {
  eligible: boolean;
  buyerEntityId: string;
  buyerLabel: string;
  creditReserve: number;
  reason?: string;
} {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi) {
    return { eligible: false, buyerEntityId: '', buyerLabel: '', creditReserve: 0, reason: 'Location not found.' };
  }

  if (poi.kind === 'base' && poi.station) {
    const st = poi.station;
    const isResearchStation = st.specialty === 'Research' || st.specialty === 'Orbital';
    const hasLabFacility = Boolean(poi.facilities?.some((f) => f.facilityType === 'research_facility' && f.enabled));
    if (!isResearchStation && !hasLabFacility) {
      return {
        eligible: false,
        buyerEntityId: poi.id,
        buyerLabel: poi.name,
        creditReserve: st.market.creditReserve ?? 0,
        reason: `${poi.name} (${st.specialty}) does not purchase Research Reports. Dock at a Research or Orbital Station/Hub.`,
      };
    }
    const powerOk = poi.locationPower ? poi.locationPower.operational : true;
    if (!powerOk) {
      return {
        eligible: false,
        buyerEntityId: poi.id,
        buyerLabel: poi.name,
        creditReserve: st.market.creditReserve ?? 0,
        reason: `${poi.name} research receivers are currently unpowered.`,
      };
    }
    const buyerId = `station:${state.sector.depth}:${nodeId}:${poi.id}`;
    return {
      eligible: true,
      buyerEntityId: buyerId,
      buyerLabel: `${poi.name} (${st.faction.toUpperCase()} Archive)`,
      creditReserve: Math.floor(st.market.creditReserve ?? 0),
    };
  }

  if (poi.kind === 'planet' && poi.hub) {
    const commercialKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
    const isResearchHub = poi.hub.archetype === 'Research';
    if (!commercialKnown || !isResearchHub) {
      return {
        eligible: false,
        buyerEntityId: poi.id,
        buyerLabel: poi.name,
        creditReserve: poi.hub.market.creditReserve ?? 0,
        reason: !commercialKnown
          ? 'Surface survey must confirm an operational Research Hub before selling reports here.'
          : `${poi.name} (${poi.hub.archetype} Hub) does not host an Archive Buyer.`,
      };
    }
    const buyerId = `hub:${state.sector.depth}:${nodeId}:${poi.id}`;
    return {
      eligible: true,
      buyerEntityId: buyerId,
      buyerLabel: `${poi.name} Research Archive`,
      creditReserve: Math.floor(poi.hub.market.creditReserve ?? 0),
    };
  }

  return {
    eligible: false,
    buyerEntityId: '',
    buyerLabel: '',
    creditReserve: 0,
    reason: 'Research Reports can only be sold at operational physical Research buyers.',
  };
}

export function sellResearchReport(
  state: GameState,
  reportId: string,
  nodeId: number,
  poiId: string,
): { ok: boolean; valueCr: number; reason?: string; report?: ResearchReportRecord } {
  const report = (state.researchReports || []).find((r) => r.id === reportId);
  if (!report) {
    return { ok: false, valueCr: 0, reason: 'Research report record not found.' };
  }
  if (report.soldToEntityId !== null) {
    return {
      ok: false,
      valueCr: 0,
      reason: `Report "${report.title}" was already sold to ${report.soldToLabel || report.soldToEntityId}. Each discovery report can only be sold once globally.`,
    };
  }

  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi) {
    return { ok: false, valueCr: 0, reason: 'Physical buyer location unavailable.' };
  }

  const buyer = getResearchReportBuyerAtPoi(state, nodeId, poiId);
  if (!buyer.eligible) {
    return { ok: false, valueCr: 0, reason: buyer.reason || 'Location cannot buy research reports.' };
  }

  const market = poi.station?.market || poi.hub?.market;
  if (!market) {
    return { ok: false, valueCr: 0, reason: 'Buyer treasury unavailable.' };
  }

  const reserve = Math.floor(market.creditReserve ?? 0);
  if (reserve < report.creditValue) {
    return {
      ok: false,
      valueCr: 0,
      reason: `${buyer.buyerLabel} lacks credit liquidity (${reserve}/${report.creditValue} CR).`,
    };
  }

  // Deduct from buyer's finite reserve, grant Credits only (never grants Data, never deletes Codex/discoveries)
  market.creditReserve = reserve - report.creditValue;
  state.credits += report.creditValue;
  state.lifetimeCredits += report.creditValue;
  report.soldToEntityId = buyer.buyerEntityId;
  report.soldToLabel = buyer.buyerLabel;
  report.soldAtSimMs = state.calendar.simTimeMs;
  report.soldValueCr = report.creditValue;

  return { ok: true, valueCr: report.creditValue, report };
}
