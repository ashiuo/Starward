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
  | 'base'
  | 'asteroids'
  | 'deposit'
  | 'encounter';

export interface MarketState {
  produces: GoodId[];
  consumes: GoodId[];
  stock: Partial<Record<GoodId, number>>;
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
  market: MarketState;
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
  yieldMult: number;
  dataBonus: number;
  dmBonus: number;
  lastHarvestedAt: number;
  consumed: boolean;
  encounter?: SectorAnomaly | null;
  station?: StationMeta;
  hub?: PlanetHubMeta;
  beltSpanDeg?: number;
}

export interface StarSystem {
  isBinary: boolean;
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
  scansCount: number;
  dmDeposit: number;
  anomaly: SectorAnomaly | null;
  system: StarSystem;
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
  nodes: SectorNode[];
  edges: SectorEdge[];
}

export interface PoiDelta {
  lastHarvestedAt?: number;
  consumed?: boolean;
  encounterResolved?: boolean;
  stationLevel?: number;
  stationClaimed?: boolean;
  stationCrewId?: string | null;
  stationWarehouse?: Partial<Record<GoodId, number>>;
  lastDockAt?: number;
  marketStock?: Partial<Record<GoodId, number>>;
  outpostSettled?: boolean;
  outpostLevel?: number;
  outpostCrewId?: string | null;
}

export interface NodeDelta {
  revealed: boolean;
  charted: boolean;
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
  nodeDeltas: Record<number, NodeDelta>;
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
  capacitorLevel: number;
  hardpointLevel: number;
  quartersLevel: number;
  officersLevel: number;
  probesTotal: number;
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
}

export interface ActiveMission {
  id: string;
  scope: 'sector' | 'system';
  kind: 'crew' | 'probe';
  nodeId: number;
  poiId?: string;
  crewId: string | null;
  label: string;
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

export type PopupKind =
  | null
  | { type: 'node'; nodeId: number }
  | { type: 'systemPoi'; nodeId: number; poiId: string; tradeTab?: 'overview' | 'trade' | 'contracts'; detailId?: string }
  | { type: 'cards' }
  | { type: 'cargo'; detailId?: string }
  | { type: 'crew'; detailId?: string }
  | { type: 'ship'; selectedBay?: ShipBayKey; detailId?: string }
  | { type: 'fleet'; detailId?: string }
  | { type: 'factions'; detailId?: string }
  | { type: 'jump' }
  | { type: 'codex' }
  | { type: 'result'; title: string; summary: string; stats: Array<{ label: string; value: string }> }
  | { type: 'confirm'; title: string; message: string; confirmAction: string; confirmArg?: string };

export interface CompactSavePayload {
  schemaVersion: number;
  slotId: SaveSlotId;
  savedAt: number;
  credits: number;
  lifetimeCredits: number;
  data: number;
  darkMatter: number;
  lifetimeDarkMatter: number;
  warpCharge: number;
  lastScanTime: number;
  lastPayrollAt: number;
  cargo: Partial<Record<GoodId, number>>;
  reputation: Record<FactionId, number>;
  unlockedSectorDepth: number;
  currentSector: SectorDelta;
  sectorsByDepth: Record<number, SectorDelta>;
  sectorHistory: Array<{ depth: number; seed: number; name: string; chartedCount: number }>;
  contracts: FactionContract[];
  ship: ShipSystems;
  voidPerks: Record<'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters', number>;
  crew: CrewMember[];
  recruitOffer: CrewMember[] | null;
  fleet: FleetVessel[];
  missions: ActiveMission[];
  discoveries: DiscoveryEntry[];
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
  darkMatter: number;
  crewCount: number;
  status?: SaveSlotStatus;
  schemaVersion?: number;
  errorMessage?: string;
  storageBackend?: 'indexeddb' | 'memory';
}

export interface GameState {
  schemaVersion: number;
  slotId: SaveSlotId;
  credits: number;
  lifetimeCredits: number;
  data: number;
  darkMatter: number;
  lifetimeDarkMatter: number;
  warpCharge: number;
  lastScanTime: number;
  lastPayrollAt: number;
  cargo: Partial<Record<GoodId, number>>;
  reputation: Record<FactionId, number>;
  unlockedSectorDepth: number;
  sector: StarSector;
  sectorsByDepth: Record<number, SectorDelta>;
  sectorHistory: Array<{ depth: number; seed: number; name: string; chartedCount: number }>;
  contracts: FactionContract[];
  activeCardRun: ActiveCardSession | null;
  ship: ShipSystems;
  voidPerks: Record<'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters', number>;
  crew: CrewMember[];
  recruitOffer: CrewMember[] | null;
  fleet: FleetVessel[];
  missions: ActiveMission[];
  discoveries: DiscoveryEntry[];
  feed: Array<{ time: number; text: string }>;
  sfxEnabled: boolean;
  vfxEnabled: boolean;
  musicEnabled: boolean;
  musicTrack: MusicTrackId;
  musicVolume: number;
  lastTick: number;
}
