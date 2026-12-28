import type { GoodId } from './goods';

export type CrewRole = 'Pilot' | 'Prospector' | 'Quartermaster' | 'Engineer' | 'Medic';

export type CrewRank = 'Captain' | 'Officer' | 'Crew';

export type FactionId = 'league' | 'guild' | 'syndicate';

export type FleetOrderKind = 'trade' | 'bounty' | 'explore';

export type MusicTrackId = 'dark' | 'hopeful' | 'exploration';

export type SaveSlotId = 'slot-1' | 'slot-2' | 'slot-3';

export type StationSpecialty = 'Mining' | 'Refinery' | 'Orbital' | 'Research';

export type HubArchetype = 'Agrarian' | 'Industrial' | 'Medical' | 'Frontier' | 'Research';

export type ShipBayKey =
  | 'drive'
  | 'cargo'
  | 'mining'
  | 'scanner'
  | 'capacitor'
  | 'hardpoint'
  | 'quarters'
  | 'officers';

export type NodeBiome =
  | 'Anchor Beacon'
  | 'Cryo-World'
  | 'Shattered Ring'
  | 'Dark Matter Vein'
  | 'Derelict Station'
  | 'Ancient Monolith'
  | 'Nebula Drift'
  | 'Void Rift';

export interface AnomalyChoice {
  id: string;
  label: string;
  detail: string;
  riskPct: number;
  creditsMult: number;
  dataReward: number;
  dmReward: number;
  goodReward?: { id: GoodId; qty: number };
  logText: string;
}

export interface SectorAnomaly {
  id: string;
  title: string;
  description: string;
  resolved: boolean;
  choices: AnomalyChoice[];
}

export interface StarBody {
  name: string;
  spectralClass: string;
  color: string;
  radius: number;
  orbitRadius: number;
  angleDeg: number;
}

export type SystemPoiKind =
  | 'planet'
  | 'moon'
  | 'base'
  | 'asteroids'
  | 'deposit'
  | 'encounter';

export type CentralConfigKind = 'single' | 'binary' | 'ternary' | 'black_hole';

export type FacilityCapability =
  | 'ordinary_engineering'
  | 'advanced_engineering'
  | 'research_lab'
  | 'refinery'
  | 'outpost_fab';

export type PowerModuleId =
  | 'lifeSupport'
  | 'shields'
  | 'engines'
  | 'scanner'
  | 'warpDrive'
  | 'weapons'
  | 'cargo';

export type PowerProfileId = 'balanced' | 'combat' | 'exploration' | 'emergency' | 'custom';

export type SimSpeed = 0 | 1 | 2;

export type OfflineScheduledBehavior = 'execute' | 'wait';

export type ActivityKind =
  | 'upgrade'
  | 'repair'
  | 'research'
  | 'manufacture'
  | 'ship_build'
  | 'processing'
  | 'outpost_build';

export type EventSeverity = 'critical' | 'important' | 'routine';

export type EventCategory = 'ship' | 'power' | 'exploration' | 'economy' | 'research' | 'construction' | 'crew';

export type EconomicEntityKind = 'player' | 'faction' | 'neutral_npc' | 'unclaimed';

export interface EconomicEntityRef {
  kind: EconomicEntityKind;
  id: string;
  label?: string;
}

export type FacilityType =
  | 'mine'
  | 'water_extractor'
  | 'atmospheric_harvester'
  | 'refinery'
  | 'alloy_foundry'
  | 'chemical_plant'
  | 'electronics_factory'
  | 'component_manufacturer'
  | 'farm'
  | 'pharmaceutical_facility'
  | 'research_facility'
  | 'storage_facility';

export type DepositSurveyState = 'unscanned' | 'sensor_detected' | 'surveyed' | 'depleted';

export interface NaturalDeposit {
  id: string;
  poiId: string;
  resourceId: GoodId;
  initialQuantity: number;
  remainingQuantity: number;
  quality: number;
  difficulty: number;
  baseRatePerCycle: number;
  surveyState: DepositSurveyState;
  depleted: boolean;
  suitableFacilityTypes: FacilityType[];
  requiredCapabilities: FacilityCapability[];
}

export interface DepositDelta {
  remainingQuantity: number;
  surveyState: DepositSurveyState;
  depleted: boolean;
}

export type FacilityOperationalState =
  | 'active'
  | 'idle'
  | 'underpowered'
  | 'paused'
  | 'stalled_input'
  | 'stalled_output_full'
  | 'stalled_deposit'
  | 'damaged';

export type ProductionJobStatus =
  | 'running'
  | 'stalled_input'
  | 'stalled_power'
  | 'stalled_output_full'
  | 'stalled_deposit'
  | 'paused'
  | 'completed';

export interface ProductionRecipe {
  id: string;
  title: string;
  facilityType: FacilityType;
  requiredCapabilities: FacilityCapability[];
  inputs: Partial<Record<GoodId, number>>;
  outputs: Partial<Record<GoodId, number>>;
  usesDepositResource?: GoodId;
  depositUnitsPerCycle?: number;
  dataOutput?: number;
  creditsFee?: number;
  durationSimMs: number;
  energyDemandMw: number;
  isResearchAnalysis?: boolean;
  description: string;
}

export interface ProductionJob {
  id: string;
  recipeId: string;
  facilityId: string;
  status: ProductionJobStatus;
  progressSimMs: number;
  durationSimMs: number;
  lastUpdatedSimMs: number;
  inputsConsumedAtStart: boolean;
  depositDrawnAtStart: boolean;
  outputCommitted: boolean;
  cyclesCompleted: number;
  blockerReason?: string;
}

export interface FacilityInstance {
  id: string;
  facilityType: FacilityType;
  label: string;
  locationPoiId: string;
  level: number;
  enabled: boolean;
  operationalState: FacilityOperationalState;
  owner: EconomicEntityRef;
  operator: EconomicEntityRef;
  providedCapabilities: FacilityCapability[];
  requiredCapabilities: FacilityCapability[];
  energyDemandMw: number;
  energyAllocatedMw: number;
  powerRatio: number;
  assignedCrewId: string | null;
  targetDepositId?: string | null;
  activeRecipeId: string | null;
  inputBuffer: Partial<Record<GoodId, number>>;
  outputBuffer: Partial<Record<GoodId, number>>;
  inputCapacityUnits: number;
  outputCapacityUnits: number;
  activeJob: ProductionJob | null;
}

export interface FacilityDelta {
  facilityType?: FacilityType;
  level?: number;
  enabled?: boolean;
  operationalState?: FacilityOperationalState;
  owner?: EconomicEntityRef;
  operator?: EconomicEntityRef;
  assignedCrewId?: string | null;
  targetDepositId?: string | null;
  activeRecipeId?: string | null;
  inputBuffer?: Partial<Record<GoodId, number>>;
  outputBuffer?: Partial<Record<GoodId, number>>;
  activeJob?: ProductionJob | null;
}

export interface LocationOwnership {
  owner: EconomicEntityRef;
  operator?: EconomicEntityRef;
  claimable: boolean;
}

export type StorageRights = 'none' | 'leased_storage' | 'owned' | 'withdraw_only';

export interface LocationAccessPolicy {
  dockingAllowed: boolean;
  tradeAllowed: boolean;
  storageRights: StorageRights;
  facilityControlAllowed: boolean;
  serviceFeeMult: number;
  reason?: string;
}

export interface LocationPowerState {
  supplyMw: number;
  demandMw: number;
  allocatedMw: number;
  powerRatio: number;
  reserveMwSec: number;
  reserveMaxMwSec: number;
  deficitMw: number;
  operational: boolean;
}

export type ResearchReportDiscoveryKind =
  | 'system_chart'
  | 'surface_survey'
  | 'probe_recon'
  | 'deep_anomaly'
  | 'facility_analysis';

export interface ResearchReportRecord {
  id: string;
  title: string;
  discoveryKind: ResearchReportDiscoveryKind;
  sectorDepth: number;
  nodeId: number;
  poiId?: string;
  subjectName: string;
  rarityScore: number;
  creditValue: number;
  createdAtSimMs: number;
  soldToEntityId: string | null;
  soldToLabel?: string;
  soldAtSimMs?: number;
  soldValueCr?: number;
}

export interface MarketState {
  produces: GoodId[];
  consumes: GoodId[];
  stock: Partial<Record<GoodId, number>>;
  maxStockUnits?: number;
  creditReserve?: number;
  maxCreditReserve?: number;
  lastTickAt: number;
}

export interface StationMeta {
  level: number;
  specialty: StationSpecialty;
  faction: FactionId;
  claimed: boolean;
  lastDockAt: number;
  assignedCrewId: string | null;
  warehouse: Partial<Record<GoodId, number>>;
  reservedCargo?: Partial<Record<GoodId, number>>;
  storageCapacity?: number;
  capabilities?: FacilityCapability[];
  ownership?: LocationOwnership;
  accessPolicy?: LocationAccessPolicy;
  market: MarketState;
}

export interface PlanetHubMeta {
  archetype: HubArchetype;
  faction: FactionId;
  surplus: GoodId[];
  demand: GoodId[];
  outpostSettled: boolean;
  outpostLevel: number;
  outpostCrewId: string | null;
  outpostStorage?: Partial<Record<GoodId, number>>;
  outpostReserved?: Partial<Record<GoodId, number>>;
  outpostCargoModules?: number;
  outpostCapabilities?: FacilityCapability[];
  ownership?: LocationOwnership;
  accessPolicy?: LocationAccessPolicy;
  market: MarketState;
}

export interface SurfaceMiningRig {
  depositId: string;
  tier: number;
  enabled: boolean;
  progress: number;
  stored: number;
}

export interface SystemPoi {
  id: string;
  kind: SystemPoiKind;
  persistent: boolean;
  name: string;
  subtitle: string;
  description: string;
  orbitRadius: number;
  angleDeg: number;
  x: number;
  y: number;
  color: string;
  size: number;
  hasRings?: boolean;
  moons?: number;
  parentPlanetId?: string;
  explored?: boolean;
  installationsRevealed?: boolean;
  probeSurveyed?: boolean;
  probeSurveyCount?: number;
  commercialFacilityDiscovered?: boolean;
  hasCommercialInfrastructure?: boolean;
  yieldMult: number;
  dataBonus: number;
  dmBonus: number;
  lastHarvestedAt: number;
  consumed: boolean;
  encounter?: SectorAnomaly | null;
  station?: StationMeta;
  hub?: PlanetHubMeta;
  frontierOutpost?: boolean;
  surfaceRig?: SurfaceMiningRig;
  surfaceRigs?: SurfaceMiningRig[];
  deposits?: NaturalDeposit[];
  facilities?: FacilityInstance[];
  ownership?: LocationOwnership;
  accessPolicy?: LocationAccessPolicy;
  locationPower?: LocationPowerState;
  beltSpanDeg?: number;
}

export interface StarSystem {
  isBinary: boolean;
  centralConfig?: CentralConfigKind;
  classification: string;
  stars: StarBody[];
  pois: SystemPoi[];
  randomSpawnCount: number;
}

export interface SectorNode {
  id: number;
  name: string;
  biome: NodeBiome;
  x: number;
  y: number;
  color: string;
  size: number;
  hasRings: boolean;
  moons: number;
  riskTier: number;
  rewardMult: number;
  revealed: boolean;
  charted: boolean;
  entered?: boolean;
  scansCount: number;
  dmDeposit: number;
  anomaly: SectorAnomaly | null;
  system: StarSystem;
}

export interface NeighborSectorMarker {
  id: string;
  targetDepth: number;
  name: string;
  x: number;
  y: number;
  distanceLy: number;
  discovered: boolean;
  angleDeg: number;
}

export interface SectorEdge {
  from: number;
  to: number;
}

export interface StarSector {
  depth: number;
  seed: number;
  name: string;
  nebulaTint: string;
  width?: number;
  height?: number;
  lastSimulatedSimMs?: number;
  nodes: SectorNode[];
  edges: SectorEdge[];
  neighborMarkers?: NeighborSectorMarker[];
}

export interface PoiDelta {
  surfaceRig?: SurfaceMiningRig;
  surfaceRigs?: SurfaceMiningRig[];
  lastHarvestedAt?: number;
  consumed?: boolean;
  encounterResolved?: boolean;
  explored?: boolean;
  installationsRevealed?: boolean;
  probeSurveyed?: boolean;
  probeSurveyCount?: number;
  commercialFacilityDiscovered?: boolean;
  stationLevel?: number;
  stationClaimed?: boolean;
  stationCrewId?: string | null;
  stationWarehouse?: Partial<Record<GoodId, number>>;
  stationReserved?: Partial<Record<GoodId, number>>;
  stationStorageCapacity?: number;
  lastDockAt?: number;
  marketStock?: Partial<Record<GoodId, number>>;
  marketCreditReserve?: number;
  outpostSettled?: boolean;
  frontierOutpost?: boolean;
  outpostLevel?: number;
  outpostCrewId?: string | null;
  outpostStorage?: Partial<Record<GoodId, number>>;
  outpostReserved?: Partial<Record<GoodId, number>>;
  outpostCargoModules?: number;
  depositDeltas?: Record<string, DepositDelta>;
  facilityDeltas?: Record<string, FacilityDelta>;
  ownership?: LocationOwnership;
  accessPolicy?: LocationAccessPolicy;
  locationPower?: LocationPowerState;
}

export interface NodeDelta {
  revealed: boolean;
  charted: boolean;
  entered?: boolean;
  scansCount: number;
  dmDeposit: number;
  anomalyResolved?: boolean;
  poiDeltas: Record<string, PoiDelta>;
  extraRandomPois: SystemPoi[];
  randomSpawnCount: number;
}

export interface SectorDelta {
  depth: number;
  seed: number;
  marketDiscoveryModel?: number;
  lastSimulatedSimMs?: number;
  nodeDeltas: Record<number, NodeDelta>;
  discoveredNeighborIds?: string[];
}

export interface FactionContract {
  id: string;
  factionId: FactionId;
  faction: string;
  title: string;
  description: string;
  kind: 'data_buy' | 'dm_buy' | 'deliver_good' | 'bounty_hunt';
  creditCost: number;
  goodId?: GoodId;
  goodQty?: number;
  dataReward: number;
  dmReward: number;
  creditReward: number;
  repReward?: number;
  durationSec: number;
  startTime?: number;
  endTime?: number;
  status: 'available' | 'active';
}

export type CardFamily = 'vein' | 'contact' | 'hazard' | 'hostile';

export interface EncounterCard {
  id: string;
  family: CardFamily;
  title: string;
  subtitle: string;
  detail: string;
  floorRiskPct: number;
  goodId?: GoodId;
  goodQty?: number;
  credits?: number;
  data?: number;
  dm?: number;
  hullRisk?: number;
  crewHpRisk?: number;
  tacticSafeLabel?: string;
  tacticBoldLabel?: string;
}

export interface ActiveCardSession {
  id: string;
  mode: 'mining' | 'sweep' | 'encounter';
  sourceLabel: string;
  nodeId: number;
  poiId?: string;
  cards: EncounterCard[];
  controlsLeft: number;
  captainUsed: boolean;
  phase: 'rigging' | 'drawn' | 'resolved';
  drawnIndex: number | null;
  outcomeSummary?: string;
  outcomeStats?: Array<{ label: string; value: string }>;
}

export interface ShipSystems {
  hullTier: number;
  hullHp: number;
  hullMax: number;
  driveLevel: number;
  cargoLevel: number;
  miningLevel: number;
  scannerLevel: number;
  scannerPowerLevel?: number;
  capacitorLevel: number;
  warpRangeLevel?: number;
  warpEnergyLevel?: number;
  hardpointLevel: number;
  quartersLevel: number;
  officersLevel: number;
  probesTotal: number;
}

export interface ReactorState {
  outputLevel: number;
  efficiencyLevel: number;
  reliabilityLevel: number;
  damagePct: number;
  offlineReason: 'none' | 'critical_damage' | 'upgrading';
  offlineActivityId?: string | null;
}

export interface DistributorState {
  deliveryLevel: number;
}

export interface ReserveState {
  current: number;
  capacityLevel: number;
}

export interface PowerNetworkState {
  reactor: ReactorState;
  distributor: DistributorState;
  reserve: ReserveState;
  activeProfile: PowerProfileId;
  customPriority: PowerModuleId[];
  lastAlertKey?: string;
}

export interface TimedActivity {
  id: string;
  recipeId: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  locationKind: 'ship' | 'station' | 'outpost';
  facilityDepth: number;
  facilityNodeId: number;
  facilityPoiId?: string;
  facilityLabel: string;
  requiredCapabilities: FacilityCapability[];
  reservedMaterials: Partial<Record<GoodId, number>>;
  creditsCost: number;
  dataCost?: number;
  scheduledStartSimMs: number;
  startedSimMs: number | null;
  durationSimMs: number;
  progressSimMs: number;
  completedSimMs?: number;
  offlineTriggerNote?: string;
}

export interface GameEventEntry {
  id: string;
  severity: EventSeverity;
  category: EventCategory;
  title: string;
  detail: string;
  simTimeMs: number;
  realTimeMs: number;
  acknowledged: boolean;
  urgency: number;
}

export interface OfflineReturnSummary {
  elapsedRealSec: number;
  cappedRealSec: number;
  elapsedSimMs: number;
  completedActivities: Array<{ title: string; detail: string }>;
  runningActivities: Array<{ title: string; progressPct: number }>;
  cancelledScheduled: Array<{ title: string; reason: string }>;
  creditsEarned: number;
  dataEarned: number;
}

export interface CalendarAndSimState {
  simTimeMs: number;
  speed: SimSpeed;
  pausedByCriticalEvent: boolean;
  offlineScheduledBehavior: OfflineScheduledBehavior;
  notificationPrefs: Record<ActivityKind, boolean>;
}

export type CrewAssignment =
  | { kind: 'ship' }
  | { kind: 'station'; depth: number; nodeId: number; poiId: string; label: string }
  | { kind: 'outpost'; depth: number; nodeId: number; poiId: string; label: string }
  | { kind: 'fleet'; fleetId: string; label: string };

export interface CrewMember {
  id: string;
  name: string;
  rank: CrewRank;
  role: CrewRole;
  traits: string[];
  level: number;
  xp: number;
  xpNext: number;
  hp: number;
  morale: number;
  color: string;
  portraitSeed: number;
  assignment: CrewAssignment;
}

export interface FleetVessel {
  id: string;
  name: string;
  classLabel: 'Escort Corvette' | 'Armed Freighter' | 'Survey Cutter';
  order: FleetOrderKind;
  commanderId: string | null;
  hullHp: number;
  hullMax: number;
  active: boolean;
  fromNodeId: number;
  toNodeId: number;
  cycleStart: number;
  cycleEnd: number;
  lastReport: string;
  totalCredits: number;
  totalData: number;
  cargo?: Partial<Record<GoodId, number>>;
  cargoReserved?: Partial<Record<GoodId, number>>;
  cargoCapacity?: number;
}

export interface ActiveMission {
  id: string;
  scope: 'sector' | 'system';
  kind: 'crew' | 'probe';
  nodeId: number;
  poiId?: string;
  crewId: string | null;
  label: string;
  originNodeId?: number;
  originX?: number;
  originY?: number;
  startTime: number;
  endTime: number;
  durationSec: number;
  ready: boolean;
}

export interface DiscoveryEntry {
  id: string;
  title: string;
  detail: string;
  sectorName: string;
  depth: number;
  timestamp: number;
}

export interface ShipTravelState {
  scope: 'sector';
  fromNodeId: number;
  toNodeId: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  elapsedMs: number;
  durationMs: number;
  headingDeg: number;
}

export interface LocalShipPosition {
  nodeId: number;
  x: number;
  y: number;
  headingDeg: number;
}

export interface LocalFlightState {
  scope: 'system';
  nodeId: number;
  targetPoiId: string | null;
  destinationLabel?: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  elapsedMs: number;
  durationMs: number;
  headingDeg: number;
}

export interface DockedStationState {
  depth: number;
  nodeId: number;
  poiId: string;
}

export type ContextSelection =
  | null
  | { kind: 'node'; nodeId: number }
  | { kind: 'neighbor'; markerId: string }
  | { kind: 'poi'; nodeId: number; poiId: string; subTab?: 'overview' | 'trade' | 'contracts' | 'facility' | 'outpost' }
  | { kind: 'flagship' }
  | { kind: 'empty'; worldX: number; worldY: number; nodeId?: number };

export type PopupKind =
  | null
  | { type: 'node'; nodeId: number }
  | { type: 'systemPoi'; nodeId: number; poiId: string; tradeTab?: 'overview' | 'trade' | 'contracts' | 'market'; detailId?: string }
  | { type: 'cards' }
  | { type: 'cargo'; detailId?: string; targetLoc?: string }
  | { type: 'crew'; detailId?: string }
  | { type: 'ship'; selectedBay?: ShipBayKey; detailId?: string; tab?: 'power' | 'modules' | 'facilities' }
  | { type: 'fleet'; detailId?: string }
  | { type: 'factions'; detailId?: string }
  | { type: 'jump' }
  | { type: 'calendar' }
  | { type: 'events' }
  | { type: 'criticalAlerts' }
  | { type: 'offlineSummary' }
  | { type: 'prototypeNote' }
  | { type: 'codex' }
  | { type: 'result'; title: string; summary: string; stats: Array<{ label: string; value: string }> }
  | { type: 'confirm'; title: string; message: string; confirmAction: string; confirmArg?: string; confirmDataAttr?: 'slot' | 'crew' | 'good' };

export interface AnchorProgress {
  locker: Partial<Record<GoodId, number>>;
  story: { sceneId: string; nodeId: string | null; flags: Record<string, boolean>; completed: boolean };
  visit?: { district: string; room: 'home' | 'workshop' | 'building' | null; buildingId?: string; x: number; y: number; outsideX?: number; outsideY?: number };
  life?: { relationships: Record<string, number>; quest: 'available' | 'accepted' | 'checked' | 'complete'; xp: number;
    equipment: 'standard' | 'survey_kit'; decor: 'standard' | 'amber' | 'teal'; discoveries?: string[];
    furniture?: 'none' | 'plant' | 'lamp' | 'rug'; kitUnlocked?: boolean };
}

export interface CompactSavePayload {
  anchorProgress?: AnchorProgress;
  surfaceVisit?: { nodeId: number; poiId: string; x: number; y: number };
  schemaVersion: number;
  slotId: SaveSlotId;
  savedAt: number;
  credits: number;
  lifetimeCredits: number;
  data: number;
  darkMatter: number;
  lifetimeDarkMatter: number;
  warpCharge: number;
  lastPayrollAt: number;
  cargo: Partial<Record<GoodId, number>>;
  shipReservedCargo?: Partial<Record<GoodId, number>>;
  reputation: Record<FactionId, number>;
  unlockedSectorDepth: number;
  currentNodeId?: number;
  currentPoiId?: string | null;
  shipTravel?: ShipTravelState | null;
  localPosition?: LocalShipPosition;
  localFlight?: LocalFlightState | null;
  dockedStation?: DockedStationState | null;
  currentSector: SectorDelta;
  sectorsByDepth: Record<number, SectorDelta>;
  sectorHistory: Array<{ depth: number; seed: number; name: string; chartedCount: number }>;
  contracts: FactionContract[];
  ship: ShipSystems;
  powerNetwork?: PowerNetworkState;
  calendar?: CalendarAndSimState;
  activities?: TimedActivity[];
  events?: GameEventEntry[];
  voidPerks: Record<'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters', number>;
  crew: CrewMember[];
  recruitOffer: CrewMember[] | null;
  fleet: FleetVessel[];
  missions: ActiveMission[];
  discoveries: DiscoveryEntry[];
  researchReports?: ResearchReportRecord[];
  npcSurveys?: NpcSurveyRecord[];
  feed: Array<{ time: number; text: string }>;
  sfxEnabled: boolean;
  vfxEnabled: boolean;
  musicEnabled: boolean;
  musicTrack: MusicTrackId;
  musicVolume: number;
  lastTick: number;
}

export type SaveSlotStatus = 'empty' | 'valid' | 'incompatible' | 'corrupt' | 'error';

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  exists: boolean;
  savedAt: number;
  sectorDepth: number;
  sectorName: string;
  currentSystemName?: string;
  knownSystemsCount?: number;
  chartedSystemsCount?: number;
  totalSystemsCount?: number;
  darkMatter: number;
  crewCount: number;
  status?: SaveSlotStatus;
  schemaVersion?: number;
  errorMessage?: string;
  storageBackend?: 'indexeddb' | 'memory';
}

export interface NpcSurveyRecord {
  sectorSeed: number;
  depth: number;
  nodeId: number;
  poiId: string;
  faction: 'league' | 'guild';
  discoveredSimMs: number;
}

export interface GameState {
  anchorProgress: AnchorProgress;
  surfaceVisit?: { nodeId: number; poiId: string; x: number; y: number };
  schemaVersion: number;
  slotId: SaveSlotId;
  credits: number;
  lifetimeCredits: number;
  data: number;
  darkMatter: number;
  lifetimeDarkMatter: number;
  warpCharge: number;
  lastPayrollAt: number;
  cargo: Partial<Record<GoodId, number>>;
  shipReservedCargo: Partial<Record<GoodId, number>>;
  reputation: Record<FactionId, number>;
  unlockedSectorDepth: number;
  currentNodeId: number;
  currentPoiId: string | null;
  shipTravel: ShipTravelState | null;
  localPosition: LocalShipPosition;
  localFlight: LocalFlightState | null;
  dockedStation: DockedStationState | null;
  sector: StarSector;
  sectorsByDepth: Record<number, SectorDelta>;
  sectorHistory: Array<{ depth: number; seed: number; name: string; chartedCount: number }>;
  contracts: FactionContract[];
  activeCardRun: ActiveCardSession | null;
  ship: ShipSystems;
  powerNetwork: PowerNetworkState;
  calendar: CalendarAndSimState;
  activities: TimedActivity[];
  events: GameEventEntry[];
  pendingOfflineSummary: OfflineReturnSummary | null;
  voidPerks: Record<'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters', number>;
  crew: CrewMember[];
  recruitOffer: CrewMember[] | null;
  fleet: FleetVessel[];
  missions: ActiveMission[];
  discoveries: DiscoveryEntry[];
  researchReports: ResearchReportRecord[];
  npcSurveys: NpcSurveyRecord[];
  feed: Array<{ time: number; text: string }>;
  sfxEnabled: boolean;
  vfxEnabled: boolean;
  musicEnabled: boolean;
  musicTrack: MusicTrackId;
  musicVolume: number;
  lastTick: number;
}
