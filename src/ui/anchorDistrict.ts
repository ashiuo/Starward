import type { AnchorProgress } from '../scripts/types';
import { anchorEnvironment, anchorNpcPositions, ANCHOR_NPCS } from '../scripts/anchorLife';
import { surfaceStick } from '../scripts/surfaceWorld';
import { DISTRICT_THEMES, type DistrictId, rgba, shadeColor } from './artTheme';

interface TileLayer { name: string; type: string; data?: number[]; objects?: AnchorObject[] }
interface AnchorObject { name: string; type: string; x: number; y: number; width: number; height: number; properties?: Array<{ name: string; value: unknown }> }
interface AnchorMap { width: number; height: number; tilewidth: number; tileheight: number; layers: TileLayer[] }

const WORLD_W = 1152;
const WORLD_H = 800;
const CANVAS_W = 1280;
const CANVAS_H = 720;
const STREET_VIEW_W = 480;
const STREET_VIEW_H = 270;

const DISTRICTS = [
  ['canopy', 'Canopy Gardens'], ['north', 'Glass Garden'], ['northfreight', 'North Freight'],
  ['lantern', 'Lantern Quarter'], ['center', 'Lower Port'], ['foundry', 'Foundry District'],
  ['oldhab', 'Old Habitats'], ['south', 'South Port'], ['cargo', 'Cargo Terminal'],
] as const satisfies ReadonlyArray<readonly [DistrictId, string]>;
const DISTRICT_GRID: ReadonlyArray<readonly [DistrictId, number, number]> = [
  ['canopy', 0, 0], ['north', 1, 0], ['northfreight', 2, 0], ['lantern', 0, 1], ['center', 1, 1],
  ['foundry', 2, 1], ['oldhab', 0, 2], ['south', 1, 2], ['cargo', 2, 2],
];

const mapCache = new Map<DistrictId, Promise<AnchorMap>>();
function loadMap(id: DistrictId): Promise<AnchorMap> {
  let pending = mapCache.get(id);
  if (!pending) {
    pending = fetch(`/anchor/districts/${id}.json`).then((response) => {
      if (!response.ok) throw new Error(`Could not load Anchor district ${id}`);
      return response.json() as Promise<AnchorMap>;
    });
    mapCache.set(id, pending);
  }
  return pending;
}

export function anchorDistrictChoices(): ReadonlyArray<readonly [DistrictId, string]> { return DISTRICTS; }

interface PuddleSpec { x: number; y: number; rx: number; ry: number; warm: boolean; seed: number }
interface GrateSpec { x: number; y: number }
interface RoadCorridor { axis: 'h' | 'v'; start: number; end: number; center: number }
interface CrackSpec { pts: Array<[number, number]>; branch?: Array<[number, number]>; width: number; onRoad: boolean }
interface StainSpec { x: number; y: number; rx: number; ry: number; kind: 'dirt' | 'oil' | 'soot' | 'rust' | 'patch'; rot: number }
interface PropSpec { x: number; y: number; kind: 'hydrant' | 'crates' | 'barrels' | 'bollard' | 'junction' | 'planter' }
interface ChimneySpec { x: number; y: number; size: number }
interface CarSpec {
  axis: 'h' | 'v';
  lanePos: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
  kind: 'coupe' | 'omnibus' | 'truck' | 'van' | 'roadster';
  color: string;
  trim: string;
  cabColor: string;
  length: number;
  width: number;
}
interface BuildingPalette {
  wall: string;
  shade: string;
  roof: string;
  roofLight: string;
  trim: string;
  awning: string;
  awningStripe: string;
  pipe: string;
  windowWarm: string;
  windowCool: string;
  material: 'brick' | 'stone' | 'steel' | 'plaster';
}
type BuildingStyle = 'mansard' | 'deco' | 'gable' | 'vault' | 'turret' | 'awning';

const STEAMPUNK_PALETTES: readonly BuildingPalette[] = [
  // Aged Oxblood Brick & Verdigris Patina Copper
  { wall: '#6c3a32', shade: '#43211d', roof: '#2f5f56', roofLight: '#5ea596', trim: '#cfa056', awning: '#6b2928', awningStripe: '#dfcfa9', pipe: '#b87a4a', windowWarm: '#f6c770', windowCool: '#4f7a85', material: 'brick' },
  // Ochre Sandstone & Gunmetal Slate
  { wall: '#81674a', shade: '#523f2c', roof: '#303b45', roofLight: '#667a8c', trim: '#dcb56d', awning: '#2a4f50', awningStripe: '#e5d4b0', pipe: '#9c7847', windowWarm: '#ffd280', windowCool: '#4b6b7d', material: 'stone' },
  // Soot-Stained Steel & Riveted Bronze
  { wall: '#3e4e5c', shade: '#242e38', roof: '#252c34', roofLight: '#627382', trim: '#c79552', awning: '#39414a', awningStripe: '#c9a66b', pipe: '#a96e40', windowWarm: '#f5b864', windowCool: '#5b8b9e', material: 'steel' },
  // Peacock Teal Plaster & Terracotta Tile
  { wall: '#2e575c', shade: '#1b3539', roof: '#7c4230', roofLight: '#b3664b', trim: '#dcb064', awning: '#7a3a2b', awningStripe: '#ead9b7', pipe: '#b58450', windowWarm: '#ffcf7a', windowCool: '#6ba8ad', material: 'plaster' },
  // Weathered Limestone & Zinc Mansard
  { wall: '#7f7666', shade: '#50493e', roof: '#2a313a', roofLight: '#6e7c8a', trim: '#e2be79', awning: '#4e333a', awningStripe: '#e8dcc4', pipe: '#9e7e4f', windowWarm: '#f7ca76', windowCool: '#526f82', material: 'stone' },
  // Deep Burgundy Ironwork & Antique Brass
  { wall: '#57303b', shade: '#351b23', roof: '#4e4133', roofLight: '#99805b', trim: '#d9a95c', awning: '#2d3f4d', awningStripe: '#dfd1b6', pipe: '#be834f', windowWarm: '#ffc96e', windowCool: '#597489', material: 'brick' },
  // Oxidized Copper & Charcoal Iron
  { wall: '#3c544e', shade: '#23332f', roof: '#282d33', roofLight: '#598d82', trim: '#d1a158', awning: '#644429', awningStripe: '#e2cfab', pipe: '#b26e42', windowWarm: '#f5c26b', windowCool: '#64a39e', material: 'steel' },
];

const CAR_PAINTS = [
  { color: '#6e2a2d', trim: '#d8ab60', cabColor: '#1b2630' },
  { color: '#2b5246', trim: '#cfa056', cabColor: '#172326' },
  { color: '#33485e', trim: '#d4b270', cabColor: '#16202b' },
  { color: '#7d5a34', trim: '#e6c484', cabColor: '#1f2326' },
  { color: '#453e4d', trim: '#c99b57', cabColor: '#19202a' },
  { color: '#2d4b52', trim: '#d6ae66', cabColor: '#142228' },
  { color: '#8a6b3e', trim: '#f0ce8c', cabColor: '#24211e' },
] as const;

export class AnchorDistrictScene {
  private context: CanvasRenderingContext2D;
  private atlas = new Image();
  private sprites = new Map<string, HTMLImageElement>();
  private map: AnchorMap | null = null;
  private mapLoadFailed = false;
  private districtBackground = document.createElement('canvas');
  private backgroundDirty = true;
  private district: DistrictId = 'center';
  private room = false;
  private workshop = false;
  private building: { id: string; label: string; art: string; description: string } | null = null;
  private player = { x: 7 * 16 + 8, y: 12 * 16 + 8 };
  private outsidePlayer = { x: 120, y: 200 };
  private camera = { x: 0, y: 0 };
  private zoomMode: 'street' | 'overview' = 'street';
  private stick = { x: 0, y: 0 };
  private stickPointerId: number | null = null;
  private stickFrame = 0;
  private stickLast = 0;
  private walkTargets: Array<{ x: number; y: number }> = [];
  private walkFrame = 0;
  private walkLast = 0;
  private pendingEntry: { action: string; x: number; y: number } | null = null;
  private keys = new Set<string>();
  private keyFrame = 0;
  private keyLast = 0;
  private destroyed = false;
  private loadVersion = 0;
  private crossing = false;
  private lastPlayer = { x: 0, y: 0 };
  private stepPhase = 0;
  private facing = 1;
  private ambientFrame = 0;
  private ambientLast = 0;
  private cachedDiscovery: { x: number; y: number } | null | undefined;
  private puddles: PuddleSpec[] = [];
  private grates: GrateSpec[] = [];
  private roads: RoadCorridor[] = [];
  private cars: CarSpec[] = [];
  private cracks: CrackSpec[] = [];
  private stains: StainSpec[] = [];
  private props: PropSpec[] = [];
  private chimneys: ChimneySpec[] = [];
  private lastPrompt = '';
  private readonly roomObstacles = [[15, 22, 16, 28], [40, 24, 42, 14], [16, 63, 25, 12], [151, 22, 42, 33], [204, 110, 26, 12], [195, 65, 12, 12]];

  constructor(
    private canvas: HTMLCanvasElement,
    private onDistrict: (id: DistrictId) => void,
    private onInteract: (message: string) => void = () => {},
    private onPosition: (visit: NonNullable<AnchorProgress['visit']>) => void = () => {},
    saved?: AnchorProgress['visit'],
    private environment: () => { time: number; decor: string; furniture?: string } = () => ({ time: 0, decor: 'standard' }),
    private pad?: HTMLElement | null,
    private onNearby: (prompt: string) => void = () => {},
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas rendering is unavailable.');
    this.context = context;
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    this.canvas.tabIndex = 0;
    this.canvas.addEventListener('click', this.onCanvasClick);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearKeys);
    this.pad?.addEventListener('pointerdown', this.padDown);
    this.pad?.addEventListener('pointermove', this.padMove);
    this.pad?.addEventListener('pointerup', this.padEnd);
    this.pad?.addEventListener('pointercancel', this.padEnd);
    this.pad?.addEventListener('lostpointercapture', this.padEnd);
    this.atlas.src = '/anchor/kenney-city.png';
    this.atlas.onload = () => { this.backgroundDirty = true; this.draw(); };
    for (const name of ['home', 'homePort', 'homeMarket', 'workshop', 'market', 'shop', 'restaurant', 'industrial', 'hangar', 'canopy', 'frond', 'pod', 'matureCanopy', 'streetLamp', 'pilot', 'courier']) {
      const image = new Image();
      image.src = `/anchor/art/${name}.svg`;
      image.onload = () => { this.backgroundDirty = true; this.draw(); };
      this.sprites.set(name, image);
    }
    this.snapCamera();
    void this.restore(saved);
    this.ambientFrame = requestAnimationFrame(this.ambientTick);
  }

  private getViewRect(): { w: number; h: number } {
    if (this.zoomMode === 'overview') return { w: WORLD_W, h: WORLD_H };
    return { w: STREET_VIEW_W, h: STREET_VIEW_H };
  }

  private targetCamera(): { x: number; y: number } {
    const { w, h } = this.getViewRect();
    if (this.zoomMode === 'overview') return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(WORLD_W - w, this.player.x - w / 2)),
      y: Math.max(0, Math.min(WORLD_H - h, this.player.y - h / 2)),
    };
  }

  private snapCamera(): void {
    this.camera = this.targetCamera();
  }

  private lerpCamera(alpha = 0.22): void {
    const target = this.targetCamera();
    this.camera.x += (target.x - this.camera.x) * alpha;
    this.camera.y += (target.y - this.camera.y) * alpha;
    if (Math.abs(target.x - this.camera.x) < 0.25) this.camera.x = target.x;
    if (Math.abs(target.y - this.camera.y) < 0.25) this.camera.y = target.y;
  }

  toggleZoom(): 'street' | 'overview' {
    this.zoomMode = this.zoomMode === 'street' ? 'overview' : 'street';
    this.snapCamera();
    this.draw();
    return this.zoomMode;
  }

  getZoomMode(): 'street' | 'overview' { return this.zoomMode; }

  interactNearby(): boolean {
    if (this.room && !this.workshop && !this.building && Math.hypot(this.player.x - 201, this.player.y - 71) < 22) {
      this.clearKeys(); this.onInteract('terminal'); return true;
    }
    if (this.workshop && Math.hypot(this.player.x - 100, this.player.y - 112) < 24) {
      this.clearKeys(); this.onInteract('workshop-check'); return true;
    }
    if (!this.room) {
      const discovery = this.discoveryPoint();
      if (discovery && Math.hypot(discovery.x - this.player.x, discovery.y - this.player.y) < 26) {
        this.clearKeys(); this.onInteract(`discovery:${this.district}`); return true;
      }
      const npc = anchorNpcPositions(this.environment().time).find((person) => person.district === this.district && Math.hypot(person.x - this.player.x, person.y - this.player.y) < 28);
      if (npc) { this.clearKeys(); this.onInteract(`npc:${npc.id}`); return true; }
      const place = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects?.find((item) =>
        item.properties?.some((p) => p.name === 'interior' && p.value) && Math.hypot(this.player.x - item.x - item.width / 2, this.player.y - item.y - item.height - 8) < 34);
      if (place) {
        this.clearKeys();
        this.onInteract(place.name === 'PlayerHome' ? 'enter-home' : place.name === 'ElenarWorkshop' ? 'enter-workshop' : `enter-place:${place.name}`);
        return true;
      }
    }
    return false;
  }

  private readonly ambientTick = (time: number): void => {
    if (this.destroyed) return;
    if (!this.room && this.map && (!this.ambientLast || time - this.ambientLast >= 50)) {
      this.ambientLast = time;
      this.lerpCamera(0.2);
      this.drawDistrict();
    }
    this.ambientFrame = requestAnimationFrame(this.ambientTick);
  };

  private async restore(saved?: AnchorProgress['visit']): Promise<void> {
    const district = DISTRICTS.some(([id]) => id === saved?.district) ? saved!.district as DistrictId : 'center';
    await this.setDistrict(district);
    if (!saved || this.destroyed || this.district !== district || !this.map) return;
    if (saved.room === 'building' && saved.buildingId) this.enterBuilding(saved.buildingId);
    else if (saved.room) this.enterHome(saved.room === 'workshop');
    if (this.room && Number.isFinite(saved.outsideX) && Number.isFinite(saved.outsideY)) {
      const x = saved.outsideX!, y = saved.outsideY!;
      if (x >= 0 && x < WORLD_W && y >= 0 && y < WORLD_H && !this.blocked(x, y)) this.outsidePlayer = { x, y };
    }
    const valid = this.room ? this.canWalkRoom(saved.x, saved.y) : saved.x >= 0 && saved.x < WORLD_W && saved.y >= 0 && saved.y < WORLD_H && !this.blocked(saved.x, saved.y);
    if (valid) { this.player = { x: saved.x, y: saved.y }; this.snapCamera(); this.draw(); }
    this.onDistrict(this.district);
  }

  async setDistrict(id: DistrictId): Promise<void> {
    const version = ++this.loadVersion;
    this.stopWalking();
    this.clearKeys();
    this.district = id;
    this.room = false;
    this.workshop = false;
    this.building = null;
    this.player = { x: 7 * 16 + 8, y: 12 * 16 + 8 };
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    this.canvas.style.removeProperty('--scene-ratio');
    this.map = null;
    this.mapLoadFailed = false;
    let map: AnchorMap | null;
    try { map = await loadMap(id); } catch { map = null; mapCache.delete(id); if (version === this.loadVersion) this.mapLoadFailed = true; }
    if (this.destroyed || version !== this.loadVersion) return;
    this.map = map;
    this.cachedDiscovery = undefined;
    this.generateStreetDetails(id);
    this.backgroundDirty = true;
    if (map) {
      const locations = map.layers.find((layer) => layer.name === 'Story locations')?.objects ?? [];
      const landmark = (id === 'center' ? locations.find((place) => place.name === 'PlayerHome') : locations[0]);
      const target = landmark ? { x: landmark.x + landmark.width / 2, y: landmark.y + landmark.height + 12 } : { x: 120, y: 200 };
      let best = Infinity;
      for (let y = 8; y < WORLD_H; y += 16) for (let x = 8; x < WORLD_W; x += 16) {
        const distance = Math.hypot(x - target.x, y - target.y);
        if (distance < best && !this.blocked(x, y)) { best = distance; this.player = { x, y }; }
      }
    }
    this.snapCamera();
    this.onDistrict(id);
    this.draw();
    this.canvas.focus();
  }

  private isOnRoad(x: number, y: number, pad = 0): boolean {
    for (const r of this.roads) {
      if (r.axis === 'h' && y >= r.start - pad && y <= r.end + pad) return true;
      if (r.axis === 'v' && x >= r.start - pad && x <= r.end + pad) return true;
    }
    return false;
  }

  private detectRoads(): RoadCorridor[] {
    const streets = this.map?.layers.find((l) => l.name === 'Streets')?.data;
    const buildings = this.map?.layers.find((l) => l.name === 'Buildings')?.data;
    if (!streets || !buildings) return [];
    const corridors: RoadCorridor[] = [];
    const mergeRuns = (indices: number[], axis: 'h' | 'v') => {
      if (!indices.length) return;
      let start = indices[0], prev = indices[0];
      for (let i = 1; i <= indices.length; i++) {
        const cur = indices[i];
        if (cur === prev + 1) { prev = cur; continue; }
        if (prev - start + 1 >= 2) {
          const s = start * 16, e = (prev + 1) * 16;
          corridors.push({ axis, start: s, end: e, center: (s + e) / 2 });
        }
        start = prev = cur;
      }
    };
    const hRows: number[] = [];
    for (let y = 0; y < 50; y++) {
      let c = 0;
      for (let x = 0; x < 72; x++) if (streets[y * 72 + x] && !buildings[y * 72 + x]) c++;
      if (c >= 48) hRows.push(y);
    }
    const vCols: number[] = [];
    for (let x = 0; x < 72; x++) {
      let c = 0;
      for (let y = 0; y < 50; y++) if (streets[y * 72 + x] && !buildings[y * 72 + x]) c++;
      if (c >= 32) vCols.push(x);
    }
    mergeRuns(hRows, 'h');
    mergeRuns(vCols, 'v');
    return corridors;
  }

  private generateStreetDetails(id: DistrictId): void {
    let seed = id.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 17);
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) | 0;
      return ((seed >>> 0) % 10000) / 10000;
    };

    this.roads = this.detectRoads();
    this.chimneys = [];

    // Populate two-way modern steampunk car traffic along EVERY detected avenue!
    this.cars = [];
    const kinds: CarSpec['kind'][] = ['coupe', 'omnibus', 'truck', 'van', 'roadster'];
    for (let rIdx = 0; rIdx < this.roads.length; rIdx++) {
      const road = this.roads[rIdx];
      const halfSpan = Math.max(10, (road.end - road.start) * 0.25);
      const countPerDir = road.axis === 'h' ? 3 : 2;
      for (const dir of [1, -1] as const) {
        // Right-hand lane traffic
        const lanePos = road.axis === 'h'
          ? (dir > 0 ? road.center + halfSpan : road.center - halfSpan)
          : (dir > 0 ? road.center - halfSpan : road.center + halfSpan);
        const span = road.axis === 'h' ? WORLD_W + 220 : WORLD_H + 220;
        const baseSpeed = 28 + rand() * 14;
        for (let c = 0; c < countPerDir; c++) {
          const kind = kinds[Math.floor(rand() * kinds.length)];
          const paint = CAR_PAINTS[Math.floor(rand() * CAR_PAINTS.length)];
          const length = kind === 'omnibus' ? 40 : kind === 'truck' ? 34 : kind === 'van' ? 28 : kind === 'coupe' ? 24 : 23;
          const width = kind === 'omnibus' || kind === 'truck' ? 14 : kind === 'van' ? 13 : 11.5;
          const speed = kind === 'omnibus' || kind === 'truck' ? baseSpeed * 0.85 : kind === 'roadster' ? baseSpeed * 1.18 : baseSpeed;
          this.cars.push({
            axis: road.axis,
            lanePos,
            dir,
            speed,
            offset: (c / countPerDir) * span + rand() * 60 + rIdx * 47,
            kind,
            color: kind === 'omnibus' ? (rand() > 0.5 ? '#7a2f2e' : '#2a5652') : paint.color,
            trim: paint.trim,
            cabColor: paint.cabColor,
            length,
            width,
          });
        }
      }
    }

    // Organic puddles clustered on worn roads and sidewalks
    this.puddles = [];
    for (let i = 0; i < 64; i++) {
      const x = 32 + rand() * (WORLD_W - 64);
      const y = 32 + rand() * (WORLD_H - 64);
      if (this.blocked(x, y)) continue;
      this.puddles.push({ x, y, rx: 9 + rand() * 15, ry: 4 + rand() * 6.5, warm: rand() > 0.32, seed: Math.floor(rand() * 999) });
    }

    // Steam grates sitting near curbs and intersections
    this.grates = [];
    for (let i = 0; i < 22; i++) {
      const x = 48 + rand() * (WORLD_W - 96);
      const y = 48 + rand() * (WORLD_H - 96);
      if (this.blocked(x, y)) continue;
      this.grates.push({ x, y });
    }

    // Branching jagged cracks across BOTH roads and sidewalks
    this.cracks = [];
    for (let i = 0; i < 165; i++) {
      const x = 24 + rand() * (WORLD_W - 48);
      const y = 24 + rand() * (WORLD_H - 48);
      if (this.blocked(x, y)) continue;
      const pts: Array<[number, number]> = [[x, y]];
      const segs = 3 + Math.floor(rand() * 4);
      let cx = x, cy = y;
      let ang = rand() * Math.PI * 2;
      for (let s = 0; s < segs; s++) {
        ang += (rand() - 0.5) * 1.15;
        const len = 5 + rand() * 9;
        cx += Math.cos(ang) * len;
        cy += Math.sin(ang) * len;
        pts.push([cx, cy]);
      }
      let branch: Array<[number, number]> | undefined;
      if (rand() > 0.42 && pts.length >= 3) {
        const bStart = pts[1];
        const bAng = ang + (rand() > 0.5 ? 0.9 : -0.9);
        const bLen = 5 + rand() * 8;
        branch = [
          [bStart[0], bStart[1]],
          [bStart[0] + Math.cos(bAng) * bLen, bStart[1] + Math.sin(bAng) * bLen],
        ];
      }
      this.cracks.push({ pts, branch, width: 0.65 + rand() * 0.75, onRoad: this.isOnRoad(x, y) });
    }

    // Dirt drifts, soot, oil slicks, rust bleed, and tarmac repair patches
    this.stains = [];
    for (let i = 0; i < 150; i++) {
      const x = 20 + rand() * (WORLD_W - 40);
      const y = 20 + rand() * (WORLD_H - 40);
      if (this.blocked(x, y)) continue;
      const onRoad = this.isOnRoad(x, y);
      const r = rand();
      const kind: StainSpec['kind'] = onRoad
        ? (r < 0.28 ? 'patch' : r < 0.56 ? 'oil' : r < 0.8 ? 'dirt' : 'soot')
        : (r < 0.45 ? 'dirt' : r < 0.72 ? 'soot' : 'rust');
      this.stains.push({
        x, y,
        rx: kind === 'patch' ? 10 + rand() * 14 : 6 + rand() * 14,
        ry: kind === 'patch' ? 6 + rand() * 8 : 4 + rand() * 8,
        kind,
        rot: rand() * Math.PI,
      });
    }

    // Curbside steampunk street props (kept clear of roads, doors, and buildings)
    this.props = [];
    const locations = this.map?.layers.find((l) => l.name === 'Story locations')?.objects ?? [];
    const nearDoor = (x: number, y: number) => locations.some((p) => {
      if (!p.properties?.some((pr) => pr.name === 'interior' && pr.value)) return false;
      return Math.hypot(x - (p.x + p.width / 2), y - (p.y + p.height + 10)) < 24;
    });
    const propKinds: PropSpec['kind'][] = ['hydrant', 'crates', 'barrels', 'bollard', 'junction', 'planter'];
    for (let i = 0; i < 62; i++) {
      const x = 36 + rand() * (WORLD_W - 72);
      const y = 36 + rand() * (WORLD_H - 72);
      if (this.blocked(x, y) || this.isOnRoad(x, y, 5) || nearDoor(x, y)) continue;
      // Place closer to building bases or road curbs for authentic urban clutter
      const nearCurb = this.isOnRoad(x, y, 22);
      const nearWall = this.blocked(x, y - 18) || this.blocked(x - 16, y) || this.blocked(x + 16, y);
      if (!nearCurb && !nearWall) continue;
      if (this.props.some((p) => Math.hypot(p.x - x, p.y - y) < 22)) continue;
      const kind = nearCurb && rand() < 0.42
        ? (rand() < 0.5 ? 'bollard' : 'hydrant')
        : propKinds[Math.floor(rand() * propKinds.length)];
      this.props.push({ x, y, kind });
    }
  }

  enterHome(workshop = false): void {
    this.stopWalking();
    this.clearKeys();
    if (!this.room) this.outsidePlayer = { ...this.player };
    this.room = true;
    this.workshop = workshop;
    this.building = null;
    this.canvas.width = 1200;
    this.canvas.height = 800;
    this.canvas.style.setProperty('--scene-ratio', '1.5');
    this.player = { x: 120, y: 138 };
    this.canvas.focus();
    this.draw();
  }

  enterBuilding(id: string): boolean {
    const place = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects?.find((item) => item.name === id);
    const property = (name: string) => String(place?.properties?.find((p) => p.name === name)?.value ?? '');
    const art = property('interior');
    if (!place || !this.sprites.has(art) || !['home', 'homePort', 'homeMarket', 'workshop', 'market', 'shop', 'restaurant', 'industrial', 'hangar'].includes(art)) return false;
    this.enterHome(art === 'workshop');
    this.building = { id, label: property('label') || id, art, description: property('story') };
    this.draw();
    return true;
  }

  leaveHome(): void {
    this.stopWalking();
    this.clearKeys();
    this.room = false;
    this.workshop = false;
    this.building = null;
    this.player = { ...this.outsidePlayer };
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    this.canvas.style.removeProperty('--scene-ratio');
    this.snapCamera();
    this.canvas.focus();
    this.draw();
  }

  get inHome(): boolean { return this.room && !this.workshop && !this.building; }
  get inWorkshop(): boolean { return this.room && this.workshop; }
  get buildingLabel(): string | null { return this.building?.label ?? null; }
  get activeDistrict(): DistrictId { return this.district; }
  refreshEnvironment(): void { if (!this.destroyed) this.draw(); }

  private discoveryPoint(): { x: number; y: number } | null {
    if (!this.map) return null;
    if (this.cachedDiscovery !== undefined) return this.cachedDiscovery;
    for (let radius = 0; radius < 25; radius++) {
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const x = 440 + dx * 16, y = 408 + dy * 16;
        if (x >= 16 && x < WORLD_W - 16 && y >= 16 && y < WORLD_H - 16 && !this.blocked(x, y)) return this.cachedDiscovery = { x, y };
      }
    }
    return this.cachedDiscovery = null;
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.ambientFrame);
    this.stopWalking();
    this.clearKeys();
    this.resetPad();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearKeys);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.pad?.removeEventListener('pointerdown', this.padDown);
    this.pad?.removeEventListener('pointermove', this.padMove);
    this.pad?.removeEventListener('pointerup', this.padEnd);
    this.pad?.removeEventListener('pointercancel', this.padEnd);
    this.pad?.removeEventListener('lostpointercapture', this.padEnd);
  }

  // Virtual touch thumbstick (Android / coarse-pointer)
  private updatePad(event: PointerEvent): void {
    if (!this.pad) return;
    const rect = this.pad.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) / 2;
    if (!radius) return;
    this.stick = surfaceStick((event.clientX - rect.left - rect.width / 2) / radius, (event.clientY - rect.top - rect.height / 2) / radius);
    this.pad.style.setProperty('--stick-x', `${this.stick.x * 100}%`);
    this.pad.style.setProperty('--stick-y', `${this.stick.y * 100}%`);
    this.stopWalking();
    if (!this.stickFrame && (this.stick.x || this.stick.y)) {
      this.stickLast = 0;
      this.stickFrame = requestAnimationFrame(this.stickTick);
    }
  }
  private readonly padDown = (event: PointerEvent): void => {
    if (this.stickPointerId !== null) return;
    event.preventDefault();
    this.stickPointerId = event.pointerId;
    this.pad?.setPointerCapture?.(event.pointerId);
    this.pad?.classList.add('active');
    this.updatePad(event);
  };
  private readonly padMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.stickPointerId) return;
    event.preventDefault();
    this.updatePad(event);
  };
  private readonly padEnd = (event: PointerEvent): void => {
    if (event.pointerId === this.stickPointerId) this.resetPad();
  };
  private resetPad(): void {
    this.stickPointerId = null;
    this.stick = { x: 0, y: 0 };
    if (this.stickFrame) cancelAnimationFrame(this.stickFrame);
    this.stickFrame = 0;
    this.stickLast = 0;
    this.pad?.classList.remove('active');
    this.pad?.style.setProperty('--stick-x', '0%');
    this.pad?.style.setProperty('--stick-y', '0%');
  }
  private readonly stickTick = (time: number): void => {
    this.stickFrame = 0;
    if (this.destroyed || (!this.stick.x && !this.stick.y)) return;
    const dt = this.stickLast ? Math.min(0.05, (time - this.stickLast) / 1000) : 0.016;
    this.stickLast = time;
    const speed = this.room ? 60 : 72;
    this.movePlayer(this.stick.x * speed * dt, this.stick.y * speed * dt);
    this.stickFrame = requestAnimationFrame(this.stickTick);
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable="true"], [role="dialog"] *')) return;
    if (event.key.toLowerCase() === 'e') {
      if (this.interactNearby()) { event.preventDefault(); return; }
    }
    const directions: Record<string, [number, number]> = {
      ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
      ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
    };
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const direction = directions[key];
    if (!direction) return;
    event.preventDefault();
    this.stopWalking();
    if (!this.keys.has(key)) { this.keys.add(key); this.movePlayer(direction[0] * (this.room ? 2 : 5), direction[1] * (this.room ? 2 : 5)); }
    if (!this.keyFrame) this.keyFrame = requestAnimationFrame(this.keyTick);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => { this.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key); };
  private readonly clearKeys = (): void => { this.keys.clear(); if (this.keyFrame) cancelAnimationFrame(this.keyFrame); this.keyFrame = 0; this.keyLast = 0; };
  private readonly keyTick = (time: number): void => {
    this.keyFrame = 0;
    if (!this.keys.size || this.destroyed) { this.keyLast = 0; return; }
    const dt = this.keyLast ? Math.min(0.05, (time - this.keyLast) / 1000) : 0;
    this.keyLast = time;
    const has = (...keys: string[]) => keys.some((key) => this.keys.has(key)) ? 1 : 0;
    const dx = has('d', 'ArrowRight') - has('a', 'ArrowLeft'), dy = has('s', 'ArrowDown') - has('w', 'ArrowUp');
    const speed = (this.room ? 58 : 74) * dt / (Math.hypot(dx, dy) || 1);
    this.movePlayer(dx * speed, dy * speed);
    this.keyFrame = requestAnimationFrame(this.keyTick);
  };

  private movePlayer(dx: number, dy: number): void {
    if (Math.abs(dx) > 0.05) this.facing = dx > 0 ? 1 : -1;
    if (!this.room) {
      const x = this.player.x + dx, y = this.player.y + dy;
      if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) { void this.crossDistrict(x, y); return; }
    }
    const valid = (x: number, y: number) => this.room ? this.canWalkRoom(x, y) : x >= 0 && x < WORLD_W && y >= 0 && y < WORLD_H && !this.blocked(x, y);
    if (valid(this.player.x + dx, this.player.y)) this.player.x += dx;
    if (valid(this.player.x, this.player.y + dy)) this.player.y += dy;
    this.lerpCamera(0.28);
    this.draw();
  }

  private async crossDistrict(x: number, y: number): Promise<void> {
    if (this.crossing) return;
    const current = DISTRICT_GRID.find(([id]) => id === this.district)!;
    const gx = current[1] + (x < 0 ? -1 : x >= WORLD_W ? 1 : 0);
    const gy = current[2] + (y < 0 ? -1 : y >= WORLD_H ? 1 : 0);
    const next = DISTRICT_GRID.find(([, cx, cy]) => cx === gx && cy === gy);
    if (!next) return;
    this.crossing = true;
    const version = ++this.loadVersion;
    try {
      const map = await loadMap(next[0]);
      if (this.destroyed || version !== this.loadVersion) return;
      const tx = x < 0 ? WORLD_W - 8 : x >= WORLD_W ? 8 : x, ty = y < 0 ? WORLD_H - 8 : y >= WORLD_H ? 8 : y;
      const buildings = map.layers.find((layer) => layer.name === 'Buildings')?.data;
      let best = Infinity, point = { x: tx, y: ty };
      for (let cy = 8; cy < WORLD_H; cy += 16) for (let cx = 8; cx < WORLD_W; cx += 16) {
        if (buildings?.[Math.floor(cy / 16) * 72 + Math.floor(cx / 16)]) continue;
        const distance = Math.hypot(cx - tx, cy - ty);
        if (distance < best) { best = distance; point = { x: cx, y: cy }; }
      }
      if (best === Infinity) return;
      this.district = next[0];
      this.map = map;
      this.cachedDiscovery = undefined;
      this.generateStreetDetails(this.district);
      this.player = point;
      this.snapCamera();
      this.backgroundDirty = true;
      this.onDistrict(this.district);
      this.draw();
    } catch { mapCache.delete(next[0]); this.onInteract('Could not load the neighboring district. Try crossing again.'); }
    finally { this.crossing = false; }
  }

  private readonly onCanvasClick = (event: MouseEvent): void => {
    if (this.mapLoadFailed) { void this.setDistrict(this.district); return; }
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const fit = typeof getComputedStyle === 'function' ? getComputedStyle(this.canvas).objectFit : 'fill';
    const bitmapRatio = this.canvas.width / Math.max(1, this.canvas.height);
    const boxRatio = rect.width / rect.height;
    let drawW = rect.width;
    let drawH = rect.height;
    let offsetX = 0;
    let offsetY = 0;
    if (fit === 'cover') {
      if (boxRatio > bitmapRatio) {
        drawH = rect.width / bitmapRatio;
        offsetY = (rect.height - drawH) / 2;
      } else {
        drawW = rect.height * bitmapRatio;
        offsetX = (rect.width - drawW) / 2;
      }
    } else if (fit === 'contain') {
      if (boxRatio > bitmapRatio) {
        drawW = rect.height * bitmapRatio;
        offsetX = (rect.width - drawW) / 2;
      } else {
        drawH = rect.width / bitmapRatio;
        offsetY = (rect.height - drawH) / 2;
      }
    }
    const nx = (event.clientX - rect.left - offsetX) / drawW;
    const ny = (event.clientY - rect.top - offsetY) / drawH;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
    if (this.room) {
      const rx = nx * 240, ry = ny * 160;
      const objects: Array<[number, number, number, number, string]> = [
        [195, 65, 12, 12, 'terminal'], [15, 22, 16, 28, 'A narrow bed, patched with fabric from the port.'],
        [40, 24, 42, 14, 'A workbench covered in salvaged parts.'], [16, 63, 25, 12, 'A few crates hold everything you own.'],
        [151, 22, 42, 33, 'A small table where Elenar used to share meals with you.'],
      ];
      if (this.workshop) { objects.length = 0; objects.push([61, 67, 78, 39, 'The engine assembly bench. Check the thruster seals and left manifold before launch.'], [15, 22, 34, 14, 'A workbench lined with tools.'], [151, 23, 28, 12, 'Workshop diagnostics are standing by.']); }
      if (this.building) { objects.length = 0; objects.push([15, 20, 210, 32, this.building.description || this.building.label], [60, 64, 82, 42, this.building.description || this.building.label]); }
      const object = objects.find(([left, top, width, height]) => rx >= left && rx <= left + width && ry >= top && ry <= top + height);
      if (object) { this.stopWalking(); this.clearKeys(); this.onInteract(this.workshop && object[0] === 61 ? 'workshop-check' : object[4]); return; }
      this.walkTargets = [{ x: Math.max(12, Math.min(228, rx)), y: Math.max(17, Math.min(146, ry)) }];
      this.walkLast = 0;
      if (!this.walkFrame) this.walkFrame = requestAnimationFrame(this.walkTick);
    } else {
      // Project click through active camera zoom/pan (accounts for object-fit:cover aspect matching!)
      const { w, h } = this.getViewRect();
      const x = this.camera.x + nx * w;
      const y = this.camera.y + ny * h;
      this.stopWalking();
      const discovery = this.discoveryPoint();
      if (discovery && Math.hypot(discovery.x - x, discovery.y - y) < 20) {
        this.pendingEntry = { action: `discovery:${this.district}`, ...discovery };
        this.walkToDistrictPoint(discovery.x, discovery.y); if (!this.walkTargets.length) this.finishEntry(); return;
      }
      const npc = anchorNpcPositions(this.environment().time).find((person) => person.district === this.district && Math.hypot(person.x - x, person.y - y) < 18);
      if (npc) {
        this.pendingEntry = { action: `npc:${npc.id}`, x: npc.x, y: npc.y };
        this.walkToDistrictPoint(npc.x, npc.y); if (!this.walkTargets.length) this.finishEntry(); return;
      }
      const place = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects?.find((item) =>
        item.properties?.some((p) => p.name === 'interior' && p.value) && x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height);
      if (place) {
        const door = { x: place.x + place.width / 2, y: place.y + place.height + 8 };
        this.pendingEntry = { action: place.name === 'PlayerHome' ? 'enter-home' : place.name === 'ElenarWorkshop' ? 'enter-workshop' : `enter-place:${place.name}`, ...door };
        this.walkToDistrictPoint(door.x, door.y);
        if (!this.walkTargets.length) this.finishEntry();
      } else this.walkToDistrictPoint(x, y);
    }
  };

  private readonly walkTick = (time: number): void => {
    this.walkFrame = 0;
    if (this.destroyed) return;
    const dt = this.walkLast ? Math.min((time - this.walkLast) / 1000, 0.05) : 0;
    this.walkLast = time;
    let budget = (this.room ? 58 : 74) * dt;
    while (this.walkTargets.length && budget > 0) {
      const target = this.walkTargets[0];
      const dx = target.x - this.player.x, dy = target.y - this.player.y, distance = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.1) this.facing = dx > 0 ? 1 : -1;
      if (distance <= budget) { this.player = { ...target }; this.walkTargets.shift(); budget -= distance; }
      else {
        const nextX = this.player.x + dx / distance * budget, nextY = this.player.y + dy / distance * budget;
        if (this.room && !this.canWalkRoom(nextX, nextY)) { this.walkTargets = []; break; }
        if (!this.room && this.blocked(nextX, nextY)) { this.walkTargets = []; break; }
        this.player.x = nextX; this.player.y = nextY; budget = 0;
      }
    }
    this.lerpCamera(0.24);
    this.draw();
    if (this.walkTargets.length) this.walkFrame = requestAnimationFrame(this.walkTick);
    else { this.walkLast = 0; this.finishEntry(); }
  };

  private finishEntry(): void {
    const entry = this.pendingEntry;
    this.pendingEntry = null;
    if (entry && Math.hypot(this.player.x - entry.x, this.player.y - entry.y) < 34) this.onInteract(entry.action);
  }

  private stopWalking(): void {
    this.pendingEntry = null;
    this.walkTargets = [];
    this.walkLast = 0;
    if (this.walkFrame) cancelAnimationFrame(this.walkFrame);
    this.walkFrame = 0;
  }

  private canWalkRoom(x: number, y: number): boolean {
    if (x < 12 || x > 228 || y < 17 || y > 146) return false;
    const obstacles = this.building ? [[15, 22, 210, 26], [60, 64, 82, 42]] : this.workshop ? [[15, 22, 108, 14], [151, 23, 28, 12], [208, 23, 12, 25], [61, 67, 78, 39], [16, 118, 38, 11], [175, 116, 50, 14]] : this.roomObstacles;
    return !obstacles.some(([left, top, width, height]) => x + 3 > left && x - 3 < left + width && y + 3 > top && y - 3 < top + height);
  }

  private walkToDistrictPoint(x: number, y: number): void {
    if (!this.map) return;
    const width = this.map.width, height = this.map.height;
    const cell = (px: number, py: number): [number, number] => [
      Math.max(0, Math.min(width - 1, Math.floor(px / 16))), Math.max(0, Math.min(height - 1, Math.floor(py / 16))),
    ];
    const [sx, sy] = cell(this.player.x, this.player.y), [gx, gy] = cell(x, y);
    const blocked = (cx: number, cy: number) => this.blocked(cx * 16 + 8, cy * 16 + 8);
    let ex = gx, ey = gy;
    if (blocked(ex, ey)) {
      const candidates: Array<[number, number]> = [];
      for (let radius = 1; radius <= 5 && !candidates.length; radius++) {
        for (let cy = Math.max(0, gy - radius); cy <= Math.min(height - 1, gy + radius); cy++) {
          for (let cx = Math.max(0, gx - radius); cx <= Math.min(width - 1, gx + radius); cx++) {
            if (!blocked(cx, cy) && Math.max(Math.abs(cx - gx), Math.abs(cy - gy)) === radius) candidates.push([cx, cy]);
          }
        }
      }
      if (!candidates.length) return;
      [ex, ey] = candidates[0];
    }
    const previous = new Int32Array(width * height).fill(-1);
    const start = sy * width + sx, goal = ey * width + ex, queue = [start]; previous[start] = start;
    for (let head = 0; head < queue.length && previous[goal] === -1; head++) {
      const index = queue[head], cx = index % width, cy = Math.floor(index / width);
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || blocked(nx, ny)) continue;
        const next = ny * width + nx;
        if (previous[next] !== -1) continue;
        previous[next] = index; queue.push(next);
      }
    }
    if (previous[goal] === -1) return;
    const path: Array<{ x: number; y: number }> = [];
    for (let index = goal; index !== start; index = previous[index]) path.push({ x: (index % width) * 16 + 8, y: Math.floor(index / width) * 16 + 8 });
    path.reverse();
    this.walkTargets = path;
    this.walkLast = 0;
    if (!this.walkFrame) this.walkFrame = requestAnimationFrame(this.walkTick);
  }

  private blocked(x: number, y: number): boolean {
    const layer = this.map?.layers.find((candidate) => candidate.name === 'Buildings');
    if (!layer?.data) return false;
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    return (layer.data[ty * 72 + tx] ?? 0) !== 0;
  }

  private emitPrompt(prompt: string): void {
    if (prompt !== this.lastPrompt) {
      this.lastPrompt = prompt;
      this.onNearby(prompt);
    }
  }

  private draw(): void {
    if (this.room) this.drawRoom();
    else this.drawDistrict();
    if (this.map && !this.destroyed) {
      this.onPosition({
        district: this.district,
        room: this.building ? 'building' : this.workshop ? 'workshop' : this.room ? 'home' : null,
        ...(this.building ? { buildingId: this.building.id } : {}),
        ...(this.room ? { outsideX: this.outsidePlayer.x, outsideY: this.outsidePlayer.y } : {}),
        x: this.player.x,
        y: this.player.y,
      });
    }
  }

  private drawDistrict(): void {
    const ctx = this.context;
    const theme = DISTRICT_THEMES[this.district];
    if (this.backgroundDirty) {
      this.districtBackground.width = WORLD_W;
      this.districtBackground.height = WORLD_H;
      const background = this.districtBackground.getContext('2d');
      if (!background) return;
      const foreground = this.context;
      this.context = background;
      this.drawDistrictBackground();
      this.context = foreground;
      this.backgroundDirty = false;
    }

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#060c14';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) {
      ctx.fillStyle = '#08101a';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.fillStyle = '#d9c298';
      ctx.font = '600 24px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.mapLoadFailed ? 'District unavailable · tap to retry' : 'Loading Anchor district…', this.canvas.width / 2, this.canvas.height / 2);
      return;
    }

    const env = this.environment(), weather = anchorEnvironment(env.time);
    const t = this.ambientLast / 1000;
    // Gritty Star Traders moody baseline — rain-slick twilight even at midday so warm brass/amber pops!
    const moodyDepth = 0.36 + (1 - weather.daylight) * 0.36;
    const { w: viewW, h: viewH } = this.getViewRect();
    const scaleX = this.canvas.width / viewW;
    const scaleY = this.canvas.height / viewH;

    ctx.save();
    ctx.scale(scaleX, scaleY);
    ctx.translate(-this.camera.x, -this.camera.y);

    // Cached gritty district terrain + weathered 2.5D architecture
    ctx.drawImage(this.districtBackground, 0, 0);

    // Organic multi-lobe wet rain puddles reflecting amber gaslamps & cold slate sky
    for (let i = 0; i < this.puddles.length; i++) {
      const p = this.puddles[i];
      if (p.x + p.rx + 6 < this.camera.x || p.x - p.rx - 6 > this.camera.x + viewW || p.y + p.ry + 6 < this.camera.y || p.y - p.ry - 6 > this.camera.y + viewH) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(4, 8, 14, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 0.8, p.rx + 1.2, p.ry + 0.8, (p.seed % 5 - 2) * 0.09, 0, Math.PI * 2);
      ctx.ellipse(p.rx * 0.55, p.ry * 0.18, p.rx * 0.52, p.ry * 0.62, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.warm ? 'rgba(218, 168, 92, 0.14)' : 'rgba(98, 166, 192, 0.13)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, (p.seed % 5 - 2) * 0.09, 0, Math.PI * 2);
      ctx.ellipse(p.rx * 0.55, p.ry * 0.18, p.rx * 0.45, p.ry * 0.52, 0.2, 0, Math.PI * 2);
      ctx.fill();
      const shimmer = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7);
      ctx.fillStyle = p.warm ? `rgba(255, 214, 138, ${0.09 + shimmer * 0.11})` : `rgba(176, 226, 240, ${0.08 + shimmer * 0.09})`;
      ctx.fillRect(-p.rx * 0.5, -0.8, p.rx * 0.95, 1);
      ctx.fillStyle = `rgba(255, 246, 218, ${0.05 + shimmer * 0.08})`;
      ctx.fillRect(-p.rx * 0.2, 0.9, p.rx * 0.45, 0.8);
      ctx.restore();
    }

    // Rising steam wisps from wet brass-rimmed street grates
    for (let i = 0; i < this.grates.length; i++) {
      const g = this.grates[i];
      if (g.x + 28 < this.camera.x || g.x - 28 > this.camera.x + viewW || g.y + 28 < this.camera.y || g.y - 28 > this.camera.y + viewH) continue;
      ctx.fillStyle = '#121920';
      ctx.fillRect(g.x - 6, g.y - 3, 12, 6);
      ctx.fillStyle = '#5c4932';
      ctx.fillRect(g.x - 5.5, g.y - 2.5, 11, 5);
      ctx.fillStyle = '#1a232b';
      for (let gx = -4; gx <= 4; gx += 2) ctx.fillRect(g.x + gx, g.y - 1.6, 1.1, 3.2);
      const lift = ((t * 14 + i * 7) % 22);
      const alpha = Math.max(0, 0.18 * (1 - lift / 22));
      const steam = ctx.createRadialGradient(g.x + Math.sin(t + i) * 3.2, g.y - lift, 1, g.x, g.y - lift, 11 + lift * 0.45);
      if (steam) {
        steam.addColorStop(0, rgba('#d7e0e6', alpha));
        steam.addColorStop(1, 'rgba(215, 224, 230, 0)');
        ctx.fillStyle = steam;
        ctx.beginPath();
        ctx.arc(g.x + Math.sin(t + i) * 3.2, g.y - lift, 11 + lift * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Two-way modern steampunk motorcars & omnibuses along REAL street avenues
    this.drawHoverTraffic(ctx, t, moodyDepth);

    // Animated brass-trimmed air-skiff drifting smoothly overhead
    const ship = this.sprites.get(this.district === 'center' ? 'pilot' : 'courier');
    if (ship?.complete && ship.naturalWidth) {
      const phase = (this.ambientLast % 32000) / 32000;
      const lift = 34 + Math.sin(phase * Math.PI) * 30;
      const x = 900 + Math.sin(phase * Math.PI * 2) * 140, y = 212;
      const shadowScale = Math.max(0.45, 1 - lift / 120);
      ctx.fillStyle = rgba('#04080e', 0.42 * shadowScale);
      ctx.beginPath();
      ctx.ellipse(x + 6, y + 18, 22 * shadowScale, 6.2 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      const glowAlpha = 0.22 + 0.08 * Math.sin(t * 9);
      const engineGlow = ctx.createRadialGradient(x, y - lift, 1, x, y - lift, 22);
      if (engineGlow) {
        engineGlow.addColorStop(0, rgba('#ffcb75', glowAlpha));
        engineGlow.addColorStop(0.5, rgba(theme.accent, glowAlpha * 0.45));
        engineGlow.addColorStop(1, rgba(theme.accent, 0));
        ctx.fillStyle = engineGlow;
        ctx.beginPath();
        ctx.arc(x, y - lift, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(ship, x - 25, y - 26 - lift, 50, 28);
    }

    // Discovery beacon pylon
    const discovery = this.discoveryPoint();
    if (discovery) this.drawDiscoveryBeacon(ctx, discovery.x, discovery.y, t, theme.accent);

    // NPCs with richer weathered silhouettes & floating brass nameplates
    const npcs = anchorNpcPositions(env.time).filter((person) => person.district === this.district);
    for (const npc of npcs) this.drawNpc(ctx, npc.id, npc.x, npc.y, t);

    // Player character
    this.drawPlayer(this.player.x, this.player.y, this.zoomMode === 'street' ? 1.25 : 1.75);

    // Destination ripple when tap-to-walk is active
    if (this.walkTargets.length) {
      const dest = this.walkTargets[this.walkTargets.length - 1];
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      ctx.strokeStyle = rgba('#f0c878', 0.45 + pulse * 0.35);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(dest.x, dest.y, 4.5 + pulse * 3, 2.2 + pulse * 1.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rich dark twilight grading wash
    ctx.fillStyle = `rgba(7, 13, 22, ${moodyDepth * 0.72})`;
    ctx.fillRect(this.camera.x, this.camera.y, viewW, viewH);

    // Additive warm tungsten pools from street lamps & enterable doorways (cuts right through the dark!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lamps = this.map.layers.find((layer) => layer.name === 'Street lighting')?.objects ?? [];
    for (let i = 0; i < lamps.length; i++) {
      const item = lamps[i];
      const lx = item.x + item.width * 0.5;
      const ly = item.y + 1;
      if (lx + 52 < this.camera.x || lx - 52 > this.camera.x + viewW || ly + 52 < this.camera.y || ly - 52 > this.camera.y + viewH) continue;
      const flicker = 0.94 + 0.06 * Math.sin(t * 2.1 + i * 1.9);
      const radius = 38 + moodyDepth * 14;
      const cone = ctx.createRadialGradient(lx, ly, 1, lx, ly + 8, radius);
      if (cone) {
        cone.addColorStop(0, rgba('#ffd98f', 0.34 * flicker));
        cone.addColorStop(0.42, rgba('#c89242', 0.16 * flicker));
        cone.addColorStop(1, 'rgba(200, 146, 66, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.arc(lx, ly + 5, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Warm spill outside every enterable doorway
    const locations = this.map.layers.find((layer) => layer.name === 'Story locations')?.objects ?? [];
    for (const place of locations) {
      if (!place.properties?.some((p) => p.name === 'interior' && p.value)) continue;
      const dx = place.x + place.width / 2;
      const dy = place.y + place.height + 1;
      if (dx + 38 < this.camera.x || dx - 38 > this.camera.x + viewW || dy + 38 < this.camera.y || dy - 38 > this.camera.y + viewH) continue;
      const spill = ctx.createRadialGradient(dx, dy - 3, 1, dx, dy + 8, 28);
      if (spill) {
        spill.addColorStop(0, rgba('#ffca74', 0.28));
        spill.addColorStop(0.55, rgba(theme.accent, 0.1));
        spill.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spill;
        ctx.beginPath();
        ctx.arc(dx, dy + 4, 28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Soft drifting steam plumes rising from factory & mansard chimneys
    for (let i = 0; i < this.chimneys.length; i++) {
      const ch = this.chimneys[i];
      if (ch.x + 36 < this.camera.x || ch.x - 36 > this.camera.x + viewW || ch.y + 36 < this.camera.y || ch.y - 48 > this.camera.y + viewH) continue;
      for (let p = 0; p < 3; p++) {
        const age = ((t * 0.55 + p / 3 + i * 0.19) % 1);
        const px = ch.x + age * 14 + Math.sin(t * 1.4 + i + p) * 2.5;
        const py = ch.y - age * 26;
        const rad = ch.size * (0.8 + age * 2.4);
        const alpha = (1 - age) * 0.17;
        const puff = ctx.createRadialGradient(px, py, 0.5, px, py, rad);
        if (puff) {
          puff.addColorStop(0, rgba('#d7dce2', alpha));
          puff.addColorStop(1, 'rgba(215, 220, 226, 0)');
          ctx.fillStyle = puff;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Soft drifting steam plumes rising from factory & mansard chimneys
    for (let i = 0; i < this.chimneys.length; i++) {
      const ch = this.chimneys[i];
      if (ch.x + 36 < this.camera.x || ch.x - 36 > this.camera.x + viewW || ch.y + 36 < this.camera.y || ch.y - 48 > this.camera.y + viewH) continue;
      for (let p = 0; p < 3; p++) {
        const age = ((t * 0.55 + p / 3 + i * 0.19) % 1);
        const px = ch.x + age * 14 + Math.sin(t * 1.4 + i + p) * 2.5;
        const py = ch.y - age * 26;
        const rad = ch.size * (0.8 + age * 2.4);
        const alpha = (1 - age) * 0.17;
        const puff = ctx.createRadialGradient(px, py, 0.5, px, py, rad);
        if (puff) {
          puff.addColorStop(0, rgba('#d7dce2', alpha));
          puff.addColorStop(1, 'rgba(215, 220, 226, 0)');
          ctx.fillStyle = puff;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Ambient district particles (embers, lanterns, pollen, steam, dust)
    this.drawAmbientEffects(ctx, theme.ambientKind, t, theme.accent);

    // Rain streaks with asphalt splash ripples (always gentle drizzle on Anchor unless dry clear, stronger in storms)
    const rainCount = weather.rain ? 115 : this.district === 'foundry' ? 0 : 42;
    if (rainCount > 0) {
      ctx.strokeStyle = weather.rain ? 'rgba(170, 206, 224, 0.36)' : 'rgba(165, 198, 218, 0.16)';
      ctx.lineWidth = 0.7;
      const phase = (this.ambientLast / 16 + env.time / 80) % 1000;
      for (let i = 0; i < rainCount; i++) {
        const rx = this.camera.x + ((i * 137 + phase * 3.2) % viewW);
        const ry = this.camera.y + ((i * 83 + phase * 7.6) % viewH);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2.6, ry + 7.5);
        ctx.stroke();
        if (weather.rain && i % 5 === 0) {
          const rip = ((phase * 0.25 + i) % 1) * 4;
          ctx.strokeStyle = `rgba(210, 232, 244, ${Math.max(0, 0.24 - rip * 0.055)})`;
          ctx.beginPath();
          ctx.ellipse(rx - 2.6, ry + 8, rip + 0.8, (rip + 0.8) * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(170, 206, 224, 0.36)';
        }
      }
    }

    // Nearby prompt label rendered cleanly over world + emitted to floating Android action button
    const nearbyNpc = npcs.find((person) => Math.hypot(person.x - this.player.x, person.y - this.player.y) < 28);
    const nearbyPlace = locations.find((place) =>
      place.properties?.some((p) => p.name === 'interior' && p.value) && Math.hypot(this.player.x - place.x - place.width / 2, this.player.y - place.y - place.height - 8) < 34);
    const placeLabel = nearbyPlace ? String(nearbyPlace.properties?.find((p) => p.name === 'label')?.value || nearbyPlace.name) : '';
    const prompt = nearbyNpc
      ? `Talk to ${ANCHOR_NPCS[nearbyNpc.id].name}`
      : discovery && Math.hypot(discovery.x - this.player.x, discovery.y - this.player.y) < 26
        ? 'Inspect marker'
        : nearbyPlace
          ? `Enter ${placeLabel.replace(/([a-z])([A-Z])/g, '$1 $2')}`
          : '';
    this.emitPrompt(prompt);
    if (prompt && this.zoomMode === 'street') {
      this.drawPrompt(prompt, this.player.x, this.player.y - 16, 0.72);
    }

    ctx.restore();

    // Cinematic dark vignette framing the full-bleed viewport
    const vignette = ctx.createRadialGradient(this.canvas.width / 2, this.canvas.height / 2, this.canvas.height * 0.3, this.canvas.width / 2, this.canvas.height / 2, this.canvas.width * 0.62);
    if (vignette) {
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(4, 7, 13, 0.56)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  private drawHoverTraffic(ctx: CanvasRenderingContext2D, t: number, moodyDepth: number): void {
    const cars = this.cars;
    if (!cars.length) return;
    const { w: viewW, h: viewH } = this.getViewRect();
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const span = car.axis === 'h' ? WORLD_W + 220 : WORLD_H + 220;
      const raw = (t * car.speed + car.offset) % span;
      const along = car.dir > 0 ? raw - 110 : span - 110 - raw;
      const x = car.axis === 'h' ? along : car.lanePos;
      const y = car.axis === 'h' ? car.lanePos : along;
      if (x + 68 < this.camera.x || x - 68 > this.camera.x + viewW || y + 68 < this.camera.y || y - 68 > this.camera.y + viewH) continue;

      const vib = Math.sin(t * 26 + i * 3.1) * 0.25;
      const angle = car.axis === 'h' ? (car.dir > 0 ? 0 : Math.PI) : (car.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      const L = car.length, W = car.width, hL = L / 2, hW = W / 2;

      ctx.save();
      ctx.translate(x, y + vib);
      ctx.rotate(angle);

      // Sweeping warm headlamp beams across dark wet cracked asphalt
      const beamAlpha = 0.2 + moodyDepth * 0.28;
      const beam = ctx.createLinearGradient(hL, 0, hL + 46, 0);
      if (beam) {
        beam.addColorStop(0, rgba('#ffe29c', beamAlpha));
        beam.addColorStop(0.55, rgba('#e6b663', beamAlpha * 0.35));
        beam.addColorStop(1, 'rgba(230, 182, 99, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(hL - 1, -hW * 0.72);
        ctx.lineTo(hL + 46, -hW * 1.9);
        ctx.lineTo(hL + 46, hW * 1.9);
        ctx.lineTo(hL - 1, hW * 0.72);
        ctx.closePath();
        ctx.fill();
      }

      // Soft ruby tail-light glow
      const tail = ctx.createRadialGradient(-hL - 3, 0, 0.5, -hL - 5, 0, 11);
      if (tail) {
        tail.addColorStop(0, 'rgba(255, 78, 56, 0.42)');
        tail.addColorStop(1, 'rgba(255, 78, 56, 0)');
        ctx.fillStyle = tail;
        ctx.beginPath();
        ctx.arc(-hL - 5, 0, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grounded contact shadow beneath tires/chassis
      ctx.fillStyle = 'rgba(3, 6, 12, 0.62)';
      ctx.fillRect(-hL - 1, -hW + 1.4, L + 2.5, W + 0.6);

      // Visible rubber tires / spoked brass fenders
      ctx.fillStyle = '#0e1318';
      ctx.fillRect(-hL + 2.5, -hW - 1.2, 5.5, 2.2);
      ctx.fillRect(-hL + 2.5, hW - 1.0, 5.5, 2.2);
      ctx.fillRect(hL - 8, -hW - 1.2, 5.5, 2.2);
      ctx.fillRect(hL - 8, hW - 1.0, 5.5, 2.2);
      // Brass sweeping fenders
      ctx.fillStyle = car.trim;
      ctx.fillRect(hL - 8.5, -hW - 0.6, 6.5, 1.1);
      ctx.fillRect(hL - 8.5, hW - 0.5, 6.5, 1.1);

      // Dark outer ink silhouette
      ctx.fillStyle = '#0c1118';
      ctx.fillRect(-hL - 0.6, -hW - 0.4, L + 1.2, W + 0.8);

      // Main chassis body
      ctx.fillStyle = car.color;
      ctx.fillRect(-hL, -hW + 0.2, L, W - 0.4);
      // Specular metallic highlight strip along center/hood
      ctx.fillStyle = 'rgba(255, 240, 210, 0.16)';
      ctx.fillRect(-hL + 1, -hW + 0.8, L - 2, 1.6);

      // Brass grille & bumper bars
      ctx.fillStyle = car.trim;
      ctx.fillRect(hL - 1.8, -hW + 0.8, 1.8, W - 1.6);
      ctx.fillRect(-hL, -hW + 1.2, 1.1, W - 2.4);

      if (car.kind === 'omnibus') {
        // Long vintage street-coach with warm lit row of side windows + brass roof rail
        ctx.fillStyle = '#e6d4b2';
        ctx.fillRect(-hL + 1.5, -hW + 1.3, L - 3, W - 2.6);
        ctx.fillStyle = '#402622';
        ctx.fillRect(-hL + 2.5, -hW + 2.2, L - 5, W - 4.4);
        ctx.fillStyle = '#ffd98e';
        for (let wx = -hL + 3.5; wx < hL - 5; wx += 4.5) {
          ctx.fillRect(wx, -hW + 0.4, 3, 1.1);
          ctx.fillRect(wx, hW - 1.5, 3, 1.1);
        }
        ctx.fillStyle = car.trim;
        ctx.fillRect(-hL + 3, -0.6, L - 8, 1.2);
      } else if (car.kind === 'truck') {
        // Heavy flatbed with strapped tarpaulin cargo + warm cab
        ctx.fillStyle = '#2d353b';
        ctx.fillRect(-hL + 1, -hW + 1.2, L * 0.62, W - 2.4);
        ctx.fillStyle = '#5c4d3b';
        ctx.fillRect(-hL + 2, -hW + 1.8, L * 0.56, W - 3.6);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(-hL + 6, -hW + 1.8, 1.5, W - 3.6);
        ctx.fillRect(-hL + 13, -hW + 1.8, 1.5, W - 3.6);
        // Cab & glowing windshield
        ctx.fillStyle = car.cabColor;
        ctx.fillRect(hL - 10, -hW + 1.4, 6, W - 2.8);
        ctx.fillStyle = '#8ad4e2';
        ctx.fillRect(hL - 5.2, -hW + 1.9, 1.6, W - 3.8);
      } else if (car.kind === 'van') {
        // Tall brass-trimmed delivery box van
        ctx.fillStyle = shadeColor(car.color, 0.14);
        ctx.fillRect(-hL + 1, -hW + 1.1, L - 8, W - 2.2);
        ctx.fillStyle = car.trim;
        ctx.fillRect(-hL + 1, -0.5, L - 8, 1);
        ctx.fillStyle = car.cabColor;
        ctx.fillRect(hL - 7.5, -hW + 1.5, 4.5, W - 3);
        ctx.fillStyle = '#92d8e4';
        ctx.fillRect(hL - 4, -hW + 1.9, 1.4, W - 3.8);
      } else if (car.kind === 'roadster') {
        // Low-slung modern steam-electric roadster with glowing copper boiler coils on hood!
        ctx.fillStyle = '#b97846';
        ctx.fillRect(hL - 9.5, -hW + 2.1, 6, W - 4.2);
        ctx.fillStyle = '#ffbf64';
        ctx.fillRect(hL - 8.5, -hW + 2.8, 4, 1.1);
        ctx.fillRect(hL - 8.5, hW - 3.9, 4, 1.1);
        ctx.fillStyle = car.cabColor;
        ctx.fillRect(-hL + 4, -hW + 1.8, 7.5, W - 3.6);
        ctx.fillStyle = '#8bd9e8';
        ctx.fillRect(-hL + 9.5, -hW + 2.2, 1.7, W - 4.4);
      } else {
        // Classic brass-trimmed coupe with domed cabin & rear spare wheel
        ctx.fillStyle = car.cabColor;
        ctx.fillRect(-hL + 5, -hW + 1.7, 9.5, W - 3.4);
        ctx.fillStyle = '#8ad4e4';
        ctx.fillRect(-hL + 12.6, -hW + 2.1, 1.8, W - 4.2);
        ctx.fillStyle = car.trim;
        ctx.fillRect(-hL + 14.5, -0.5, 6, 1);
      }

      // Twin warm glowing headlamps + tiny rear ruby tail lamps
      ctx.fillStyle = '#fff5cf';
      ctx.fillRect(hL - 0.8, -hW + 1.2, 1.6, 2.2);
      ctx.fillRect(hL - 0.8, hW - 3.4, 1.6, 2.2);
      ctx.fillStyle = '#ff523d';
      ctx.fillRect(-hL - 0.7, -hW + 1.2, 1.2, 2.0);
      ctx.fillRect(-hL - 0.7, hW - 3.2, 1.2, 2.0);

      // Animated white exhaust steam puffs trailing out rear brass pipe
      for (let p = 0; p < 3; p++) {
        const age = ((t * 2.2 + p / 3 + i * 0.27) % 1);
        ctx.fillStyle = `rgba(220, 228, 236, ${(1 - age) * 0.26})`;
        ctx.beginPath();
        ctx.arc(-hL - 2 - age * 14, -hW * 0.5 + Math.sin(t * 5 + p) * 1.6, 1.6 + age * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawAmbientEffects(ctx: CanvasRenderingContext2D, kind: typeof DISTRICT_THEMES[DistrictId]['ambientKind'], t: number, accent: string): void {
    ctx.save();
    if (kind === 'pollen' || kind === 'dust') {
      const color = kind === 'pollen' ? '#b7e6b2' : '#d8c2a0';
      for (let i = 0; i < 28; i++) {
        const x = (i * 97 + t * (kind === 'pollen' ? 9 : 14) + Math.sin(t * 0.8 + i) * 14) % WORLD_W;
        const y = (i * 61 + Math.cos(t * 0.65 + i * 1.3) * 18 + WORLD_H) % WORLD_H;
        const a = 0.24 + 0.16 * Math.sin(t * 1.7 + i);
        ctx.fillStyle = rgba(color, a);
        ctx.fillRect(x, y, 1.8, 1.8);
      }
    } else if (kind === 'sparks') {
      for (let i = 0; i < 26; i++) {
        const x = (i * 113 + t * 24 + Math.sin(t * 2 + i) * 9) % WORLD_W;
        const y = (WORLD_H - ((i * 73 + t * 38) % WORLD_H));
        const a = 0.4 + 0.35 * Math.sin(t * 6 + i * 2.1);
        ctx.fillStyle = rgba(i % 2 === 0 ? '#ffab54' : '#ffe3a8', a);
        ctx.fillRect(x, y, 2, 2);
      }
    } else if (kind === 'lanterns') {
      for (let i = 0; i < 20; i++) {
        const x = (i * 149 + Math.sin(t * 0.5 + i) * 16 + WORLD_W) % WORLD_W;
        const y = (i * 89 + Math.cos(t * 0.4 + i) * 12 + WORLD_H) % WORLD_H;
        const a = 0.22 + 0.12 * Math.sin(t * 1.4 + i);
        ctx.fillStyle = rgba('#ffd280', a);
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'steam' || kind === 'mist') {
      const color = kind === 'steam' ? '#c8dae6' : accent;
      for (let i = 0; i < 12; i++) {
        const x = (i * 167 + t * 11) % 1260 - 54;
        const y = 90 + (i * 77) % 640;
        const grad = ctx.createRadialGradient(x, y, 4, x, y, 56);
        if (grad) {
          grad.addColorStop(0, rgba(color, kind === 'steam' ? 0.075 : 0.055));
          grad.addColorStop(1, rgba(color, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, 56, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawDiscoveryBeacon(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, accent: string): void {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
    ctx.fillStyle = 'rgba(4, 8, 14, 0.54)';
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 4.5, 8.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(accent, 0.42 + pulse * 0.4);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 7 + pulse * 5, 2.8 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#14202b';
    ctx.fillRect(x - 6, y - 4, 12, 8);
    ctx.fillStyle = '#496370';
    ctx.fillRect(x - 5, y - 3, 10, 6);
    ctx.fillStyle = '#1d2d39';
    ctx.fillRect(x - 2.5, y - 10, 5, 9);
    ctx.fillStyle = '#c8a05e';
    ctx.fillRect(x - 1.5, y - 9, 3, 7);
    const glow = ctx.createRadialGradient(x, y - 11, 0.5, x, y - 11, 9 + pulse * 4);
    if (glow) {
      glow.addColorStop(0, rgba('#fff0b5', 0.92));
      glow.addColorStop(0.45, rgba(accent, 0.42));
      glow.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 11, 9 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff5cf';
    ctx.fillRect(x - 1.5, y - 12, 3, 3);
  }

  private drawNpc(ctx: CanvasRenderingContext2D, id: keyof typeof ANCHOR_NPCS, x: number, y: number, t: number): void {
    const jacket = id === 'elenar' ? '#4a5763' : id === 'kael' ? '#4b5a42' : '#4a6856';
    const accent = id === 'elenar' ? '#e2a35c' : id === 'kael' ? '#d4b26a' : '#85c490';
    const hair = id === 'elenar' ? '#8c8a88' : id === 'kael' ? '#3d3328' : '#4a3d2e';
    const bob = Math.sin(t * 2.1 + x * 0.1) * 0.5;
    const sc = this.zoomMode === 'street' ? 1.15 : 1.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(4, 8, 14, 0.58)';
    ctx.beginPath();
    ctx.ellipse(0.5, 5.5, 6.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots / trousers
    ctx.fillStyle = '#141c24';
    ctx.fillRect(-3.6, 0.8, 7.2, 4.6);
    ctx.fillStyle = '#2d3a46';
    ctx.fillRect(-2.7, 1.4, 2, 3.4);
    ctx.fillRect(0.7, 1.4, 2, 3.4);

    // Weathered coat / jacket + scarf/collar accent
    ctx.fillStyle = '#0f161f';
    ctx.fillRect(-4.8, -5.2 + bob, 9.6, 7.4);
    ctx.fillStyle = jacket;
    ctx.fillRect(-3.8, -4.3 + bob, 7.6, 5.6);
    ctx.fillStyle = accent;
    ctx.fillRect(-3.4, -4.3 + bob, 6.8, 1.6);
    ctx.fillStyle = shadeColor(jacket, -0.35);
    ctx.fillRect(-0.8, -2.2 + bob, 1.6, 3.4);

    // Head + hair/goggles
    ctx.fillStyle = '#0f161f';
    ctx.fillRect(-3.3, -9.5 + bob, 6.6, 5.1);
    ctx.fillStyle = '#d3ad8c';
    ctx.fillRect(-2.4, -8.3 + bob, 4.8, 3.2);
    ctx.fillStyle = hair;
    ctx.fillRect(-2.7, -9.9 + bob, 5.4, 2.2);
    if (id === 'kael') {
      // Brass loupe goggles
      ctx.fillStyle = '#d4b26a';
      ctx.fillRect(-2.2, -7.8 + bob, 2, 1.4);
      ctx.fillRect(0.3, -7.8 + bob, 2, 1.4);
      ctx.fillStyle = '#9be2e8';
      ctx.fillRect(-1.7, -7.4 + bob, 1, 0.7);
      ctx.fillRect(0.8, -7.4 + bob, 1, 0.7);
    }

    ctx.restore();

    // Sleek dark-brass nameplate
    const name = ANCHOR_NPCS[id].name;
    const fsize = this.zoomMode === 'street' ? 6.5 : 8.5;
    ctx.font = `600 ${fsize}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(name).width + 7;
    const h = fsize + 3;
    const ny = y - (this.zoomMode === 'street' ? 20 : 24) + bob;
    ctx.fillStyle = 'rgba(7, 12, 20, 0.86)';
    ctx.fillRect(x - w / 2, ny, w, h);
    ctx.strokeStyle = rgba(accent, 0.72);
    ctx.lineWidth = 0.7;
    ctx.strokeRect(x - w / 2 + 0.35, ny + 0.35, w - 0.7, h - 0.7);
    ctx.fillStyle = '#f2e4c8';
    ctx.fillText(name, x, ny + fsize + 0.8);
  }

  private drawDistrictBackground(): void {
    const ctx = this.context;
    const theme = DISTRICT_THEMES[this.district];
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    ctx.fillStyle = '#0d141b';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) return;

    for (const layer of this.map.layers.filter((item) => item.type === 'tilelayer')) {
      for (let i = 0; i < (layer.data?.length ?? 0); i++) {
        const gid = (layer.data?.[i] ?? 0) - 1;
        if (gid < 0) continue;
        ctx.drawImage(this.atlas, (gid % 37) * 16, Math.floor(gid / 37) * 16, 16, 16, (i % 72) * 16, Math.floor(i / 72) * 16, 16, 16);
      }
    }

    // Gritty dark rain-slick ground grading (kills the bright flat toy look!)
    ctx.fillStyle = 'rgba(10, 16, 24, 0.44)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.fillStyle = theme.atmosphereTint;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Sidewalk stone flag seams & subtle grit across non-road walkable ground
    ctx.strokeStyle = 'rgba(8, 12, 18, 0.24)';
    ctx.lineWidth = 0.7;
    for (let y = 0; y < WORLD_H; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(WORLD_W, y + 0.5);
      ctx.stroke();
    }
    for (let x = 0; x < WORLD_W; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, WORLD_H);
      ctx.stroke();
    }

    // Realistic weathered modern-steampunk road network (asphalt, curbs, streetcar rails, crosswalks!)
    this.drawRoadNetwork(ctx);

    // Dirt drifts, oil slicks, soot stains, rust bleed & tarmac repair patches
    this.drawStreetWear(ctx);

    // Subtle weathered asphalt & grit speckles across walkable alleys
    for (let i = 0; i < 680; i++) {
      const gx = (i * 197 + 13) % WORLD_W;
      const gy = (i * 113 + 7) % WORLD_H;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(10, 12, 15, 0.28)' : i % 5 === 0 ? 'rgba(148, 122, 92, 0.14)' : 'rgba(205, 214, 222, 0.06)';
      ctx.fillRect(gx, gy, (i % 3) + 1, 1);
    }

    // Landing apron marking placed clear of main traffic lanes
    if (this.district === 'center') {
      ctx.save();
      ctx.fillStyle = 'rgba(16, 22, 28, 0.6)';
      ctx.fillRect(862, 180, 134, 64);
      ctx.strokeStyle = 'rgba(208, 166, 94, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(865, 183, 128, 58);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = 'rgba(100, 220, 206, 0.34)';
      ctx.strokeRect(872, 189, 114, 46);
      ctx.setLineDash([]);
      ctx.fillStyle = '#d6b478';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAD 04 · SKIFF BAY', 929, 232);
      ctx.restore();
    }

    // Diverse modern-steampunk 2.5D architectural facades (varied colors, roofs, windows, pipes)
    this.drawFacades();

    // Curbside modern-steampunk props (hydrants, crates, barrels, bollards, junction boxes)
    this.drawStreetProps(ctx);

    // Overhead power/steam-cable lines bridging nearby structures
    this.drawPowerLines(ctx);

    const plants = this.map.layers.find((layer) => layer.name === 'Native growth')?.objects ?? [];
    for (const plant of plants) {
      const species = plant.properties?.find((property) => property.name === 'species')?.value;
      const sprite = this.sprites.get(plant.width > 16 ? 'matureCanopy' : String(species));
      if (sprite?.complete && sprite.naturalWidth) {
        ctx.fillStyle = 'rgba(4, 9, 16, 0.44)';
        ctx.beginPath();
        ctx.ellipse(plant.x + plant.width * 0.55, plant.y + plant.height - 2, plant.width * 0.44, Math.max(3, plant.height * 0.16), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(sprite, plant.x, plant.y, plant.width, plant.height);
      }
    }
    const lamps = this.map.layers.find((layer) => layer.name === 'Street lighting')?.objects ?? [];
    const lamp = this.sprites.get('streetLamp');
    if (lamp?.complete && lamp.naturalWidth) for (const item of lamps) ctx.drawImage(lamp, item.x, item.y - 8, item.width, item.height + 8);

    // Subtle upper-left cold horizon wash
    const horizon = ctx.createRadialGradient(140, 60, 20, 180, 120, 720);
    if (horizon) {
      horizon.addColorStop(0, theme.horizonGlow);
      horizon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = horizon;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  private drawRoadNetwork(ctx: CanvasRenderingContext2D): void {
    const hRoads = this.roads.filter((r) => r.axis === 'h');
    const vRoads = this.roads.filter((r) => r.axis === 'v');

    // Roadbed tarmac + raised stone curbs + curb grime shadows
    for (const r of this.roads) {
      if (r.axis === 'h') {
        const h = r.end - r.start;
        // Raised worn granite curb edges
        ctx.fillStyle = '#4a4640';
        ctx.fillRect(0, r.start - 3.5, WORLD_W, 3.5);
        ctx.fillRect(0, r.end, WORLD_W, 3.5);
        ctx.fillStyle = '#201e1c';
        ctx.fillRect(0, r.start - 0.8, WORLD_W, 1);
        ctx.fillRect(0, r.end - 0.4, WORLD_W, 1.2);
        // Dark weathered asphalt surface
        ctx.fillStyle = '#1c2128';
        ctx.fillRect(0, r.start, WORLD_W, h);
        // Subtle darker worn wheel-rut tracks in each driving lane
        ctx.fillStyle = 'rgba(8, 10, 14, 0.34)';
        ctx.fillRect(0, r.start + 9, WORLD_W, 5);
        ctx.fillRect(0, r.start + 19, WORLD_W, 5);
        ctx.fillRect(0, r.end - 24, WORLD_W, 5);
        ctx.fillRect(0, r.end - 14, WORLD_W, 5);
        // Curb gutter dirt shading
        ctx.fillStyle = 'rgba(34, 24, 14, 0.42)';
        ctx.fillRect(0, r.start, WORLD_W, 5);
        ctx.fillRect(0, r.end - 5, WORLD_W, 5);
        // Brass/steel streetcar rails with riveted cross-ties running down center
        ctx.fillStyle = 'rgba(42, 34, 24, 0.45)';
        for (let tx = 4; tx < WORLD_W; tx += 12) ctx.fillRect(tx, r.center - 6, 2.5, 12);
        ctx.fillStyle = '#6c5a3f';
        ctx.fillRect(0, r.center - 4, WORLD_W, 1.2);
        ctx.fillRect(0, r.center + 2.8, WORLD_W, 1.2);
        ctx.fillStyle = 'rgba(218, 194, 148, 0.28)';
        ctx.fillRect(0, r.center - 4, WORLD_W, 0.5);
        ctx.fillRect(0, r.center + 2.8, WORLD_W, 0.5);
        // Faded ochre center lane dashes flanking rails
        ctx.fillStyle = 'rgba(196, 158, 92, 0.34)';
        for (let lx = 6; lx < WORLD_W; lx += 24) {
          ctx.fillRect(lx, r.center - 8, 10, 1.2);
          ctx.fillRect(lx, r.center + 6.8, 10, 1.2);
        }
      } else {
        const w = r.end - r.start;
        ctx.fillStyle = '#4a4640';
        ctx.fillRect(r.start - 3.5, 0, 3.5, WORLD_H);
        ctx.fillRect(r.end, 0, 3.5, WORLD_H);
        ctx.fillStyle = '#1c2128';
        ctx.fillRect(r.start, 0, w, WORLD_H);
        // Wheel ruts
        ctx.fillStyle = 'rgba(8, 10, 14, 0.34)';
        ctx.fillRect(r.start + 9, 0, 5, WORLD_H);
        ctx.fillRect(r.start + 19, 0, 5, WORLD_H);
        ctx.fillRect(r.end - 24, 0, 5, WORLD_H);
        ctx.fillRect(r.end - 14, 0, 5, WORLD_H);
        // Curb gutter dirt shading
        ctx.fillStyle = 'rgba(34, 24, 14, 0.42)';
        ctx.fillRect(r.start, 0, 5, WORLD_H);
        ctx.fillRect(r.end - 5, 0, 5, WORLD_H);
        // Brass streetcar rails
        ctx.fillStyle = 'rgba(42, 34, 24, 0.45)';
        for (let ty = 4; ty < WORLD_H; ty += 12) ctx.fillRect(r.center - 6, ty, 12, 2.5);
        ctx.fillStyle = '#6c5a3f';
        ctx.fillRect(r.center - 4, 0, 1.2, WORLD_H);
        ctx.fillRect(r.center + 2.8, 0, 1.2, WORLD_H);
        ctx.fillStyle = 'rgba(196, 158, 92, 0.32)';
        for (let ly = 6; ly < WORLD_H; ly += 24) {
          ctx.fillRect(r.center - 8, ly, 1.2, 10);
          ctx.fillRect(r.center + 6.8, ly, 1.2, 10);
        }
      }
    }

    // Intersections: clean square junctions + worn cream crosswalk bars + brass manhole covers
    for (const h of hRoads) {
      for (const v of vRoads) {
        ctx.fillStyle = '#1f252d';
        ctx.fillRect(v.start, h.start, v.end - v.start, h.end - h.start);
        // Crosswalk stripes on all four approaches
        ctx.fillStyle = 'rgba(196, 186, 162, 0.24)';
        for (let s = h.start + 6; s < h.end - 6; s += 8) {
          ctx.fillRect(v.start - 11, s, 8, 3.8);
          ctx.fillRect(v.end + 3, s, 8, 3.8);
        }
        for (let s = v.start + 6; s < v.end - 6; s += 8) {
          ctx.fillRect(s, h.start - 11, 3.8, 8);
          ctx.fillRect(s, h.end + 3, 3.8, 8);
        }
        // Riveted copper manhole cover right at each intersection center
        ctx.fillStyle = '#2d2822';
        ctx.beginPath(); ctx.arc(v.center, h.center, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#755c3c'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(v.center, h.center, 4.4, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  private drawStreetWear(ctx: CanvasRenderingContext2D): void {
    // 1. Dirt drifts, soot smears, oil slicks, rust bleed, and tarmac repair patches
    for (const st of this.stains) {
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rot);
      if (st.kind === 'patch') {
        ctx.fillStyle = 'rgba(14, 17, 22, 0.56)';
        ctx.fillRect(-st.rx / 2, -st.ry / 2, st.rx, st.ry);
        ctx.strokeStyle = 'rgba(8, 10, 14, 0.65)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-st.rx / 2, -st.ry / 2, st.rx, st.ry);
      } else if (st.kind === 'oil') {
        ctx.fillStyle = 'rgba(8, 10, 14, 0.48)';
        ctx.beginPath(); ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(54, 118, 124, 0.14)';
        ctx.beginPath(); ctx.ellipse(1, -0.5, st.rx * 0.6, st.ry * 0.5, 0.2, 0, Math.PI * 2); ctx.fill();
      } else if (st.kind === 'dirt') {
        ctx.fillStyle = 'rgba(72, 52, 34, 0.34)';
        ctx.beginPath(); ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2); ctx.fill();
      } else if (st.kind === 'rust') {
        ctx.fillStyle = 'rgba(98, 48, 28, 0.26)';
        ctx.beginPath(); ctx.ellipse(0, 0, st.rx * 0.8, st.ry * 0.75, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(12, 14, 18, 0.32)';
        ctx.beginPath(); ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 2. Branching jagged cracks & tar fissures across roads and sidewalks
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const cr of this.cracks) {
      // Faint bright worn bevel edge next to each crack for realistic relief
      ctx.strokeStyle = cr.onRoad ? 'rgba(130, 140, 150, 0.13)' : 'rgba(170, 162, 148, 0.11)';
      ctx.lineWidth = cr.width + 0.6;
      ctx.beginPath();
      ctx.moveTo(cr.pts[0][0] + 0.5, cr.pts[0][1] + 0.6);
      for (let i = 1; i < cr.pts.length; i++) ctx.lineTo(cr.pts[i][0] + 0.5, cr.pts[i][1] + 0.6);
      ctx.stroke();

      // Deep dark jagged fissure core
      ctx.strokeStyle = cr.onRoad ? 'rgba(5, 7, 10, 0.72)' : 'rgba(8, 9, 12, 0.58)';
      ctx.lineWidth = cr.width;
      ctx.beginPath();
      ctx.moveTo(cr.pts[0][0], cr.pts[0][1]);
      for (let i = 1; i < cr.pts.length; i++) ctx.lineTo(cr.pts[i][0], cr.pts[i][1]);
      if (cr.branch) {
        ctx.moveTo(cr.branch[0][0], cr.branch[0][1]);
        ctx.lineTo(cr.branch[1][0], cr.branch[1][1]);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawStreetProps(ctx: CanvasRenderingContext2D): void {
    for (const p of this.props) {
      // Grounded shadow beneath each prop
      ctx.fillStyle = 'rgba(4, 7, 12, 0.52)';
      ctx.beginPath();
      ctx.ellipse(p.x + 1, p.y + 3, 5.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (p.kind === 'hydrant') {
        ctx.fillStyle = '#5c2620'; ctx.fillRect(p.x - 2.2, p.y - 4.5, 4.4, 7);
        ctx.fillStyle = '#8b3a2e'; ctx.fillRect(p.x - 1.6, p.y - 4, 3.2, 6);
        ctx.fillStyle = '#c89b52'; ctx.fillRect(p.x - 2.6, p.y - 2.8, 5.2, 1.4);
        ctx.fillRect(p.x - 1.8, p.y - 5.2, 3.6, 1.2);
      } else if (p.kind === 'crates') {
        ctx.fillStyle = '#181410'; ctx.fillRect(p.x - 5.5, p.y - 4.5, 11, 8);
        ctx.fillStyle = '#6c4d30'; ctx.fillRect(p.x - 4.8, p.y - 3.8, 9.6, 6.6);
        ctx.fillStyle = '#47311d'; ctx.fillRect(p.x - 4.8, p.y - 0.8, 9.6, 0.8);
        ctx.fillRect(p.x - 0.5, p.y - 3.8, 0.9, 6.6);
        ctx.fillStyle = '#997447'; ctx.fillRect(p.x - 4.8, p.y - 3.8, 9.6, 1.2);
      } else if (p.kind === 'barrels') {
        ctx.fillStyle = '#161b20'; ctx.fillRect(p.x - 4.8, p.y - 4, 4.5, 6.8);
        ctx.fillStyle = '#384b54'; ctx.fillRect(p.x - 4.2, p.y - 3.5, 3.3, 5.8);
        ctx.fillStyle = '#b48249'; ctx.fillRect(p.x - 4.3, p.y - 1.5, 3.5, 0.9);
        ctx.fillStyle = '#161b20'; ctx.fillRect(p.x + 0.5, p.y - 2.5, 4.5, 6.5);
        ctx.fillStyle = '#6e3a2e'; ctx.fillRect(p.x + 1.1, p.y - 2, 3.3, 5.5);
        ctx.fillStyle = '#c89b52'; ctx.fillRect(p.x + 1, p.y + 0.2, 3.5, 0.9);
      } else if (p.kind === 'bollard') {
        ctx.fillStyle = '#121820'; ctx.fillRect(p.x - 1.8, p.y - 4.8, 3.6, 7.6);
        ctx.fillStyle = '#3d4c58'; ctx.fillRect(p.x - 1.2, p.y - 4.2, 2.4, 6.4);
        ctx.fillStyle = '#d4a65a'; ctx.fillRect(p.x - 1.3, p.y - 4.2, 2.6, 1.4);
      } else if (p.kind === 'junction') {
        ctx.fillStyle = '#141c24'; ctx.fillRect(p.x - 4, p.y - 6.5, 8, 9.5);
        ctx.fillStyle = '#404e59'; ctx.fillRect(p.x - 3.3, p.y - 5.8, 6.6, 8.1);
        ctx.fillStyle = '#c6934c'; ctx.fillRect(p.x - 2.2, p.y - 4.2, 4.4, 1.1);
        ctx.fillStyle = '#64f4df'; ctx.fillRect(p.x - 1.2, p.y - 1.5, 1.4, 1.4);
      } else {
        // Copper planter box with dark evergreen shrubs
        ctx.fillStyle = '#5c4128'; ctx.fillRect(p.x - 5.5, p.y - 2.5, 11, 5.5);
        ctx.fillStyle = '#b4824b'; ctx.fillRect(p.x - 5.8, p.y - 3.1, 11.6, 1.2);
        ctx.fillStyle = '#2d573c'; ctx.fillRect(p.x - 4.5, p.y - 5.6, 9, 3.2);
        ctx.fillStyle = '#4b8255'; ctx.fillRect(p.x - 3.2, p.y - 6.6, 6.4, 2.2);
      }
    }
  }

  private drawPowerLines(ctx: CanvasRenderingContext2D): void {
    const buildings = (this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects ?? [])
      .filter((p) => p.width >= 32 && p.height >= 32);
    if (buildings.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(12, 18, 24, 0.52)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < buildings.length - 1 && i < 18; i++) {
      const a = buildings[i];
      const b = buildings[i + 1];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < 48 || dist > 180) continue;
      const x1 = a.x + a.width * 0.8, y1 = a.y + 8;
      const x2 = b.x + b.width * 0.2, y2 = b.y + 8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 12, x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRoom(): void {
    const ctx = this.context;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const image = this.sprites.get(this.building?.art ?? (this.workshop ? 'workshop' : 'home'));
    if (image?.complete && image.naturalWidth) ctx.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
    else {
      const sx = this.canvas.width / 240, sy = this.canvas.height / 160;
      ctx.fillStyle = '#18212b'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.fillStyle = '#2d3a42'; ctx.fillRect(8 * sx, 16 * sy, 224 * sx, 136 * sy);
    }
    const scale = this.canvas.width / 240;
    const roomWash = ctx.createRadialGradient(this.canvas.width * 0.45, this.canvas.height * 0.28, 30, this.canvas.width * 0.5, this.canvas.height * 0.5, this.canvas.width * 0.72);
    if (roomWash) {
      roomWash.addColorStop(0, 'rgba(255, 212, 138, 0.14)');
      roomWash.addColorStop(0.65, 'rgba(12, 20, 32, 0.08)');
      roomWash.addColorStop(1, 'rgba(4, 8, 14, 0.46)');
      ctx.fillStyle = roomWash;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    if (this.inHome) {
      const decor = this.environment().decor;
      if (decor !== 'standard') {
        ctx.fillStyle = decor === 'amber' ? 'rgba(218, 162, 82, 0.16)' : 'rgba(66, 207, 182, 0.14)';
        ctx.fillRect(8 * scale, 17 * scale, 224 * scale, 130 * scale);
      }
      const furniture = this.environment().furniture;
      ctx.save(); ctx.scale(scale, scale);
      if (furniture === 'plant') {
        ctx.fillStyle = 'rgba(10, 18, 26, 0.35)';
        ctx.beginPath(); ctx.ellipse(166.5, 122.5, 8.5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#19242d'; ctx.fillRect(159, 111, 13, 12);
        ctx.fillStyle = '#b47e54'; ctx.fillRect(160, 112, 11, 10);
        ctx.fillStyle = '#d39e72'; ctx.fillRect(159, 111, 13, 2.5);
        ctx.fillStyle = '#255c43'; ctx.fillRect(162, 100, 7, 12); ctx.fillRect(156, 104, 8, 7); ctx.fillRect(167, 102, 8, 7);
        ctx.fillStyle = '#539c6f'; ctx.fillRect(158, 102, 6, 5); ctx.fillRect(166, 100, 6, 5);
        ctx.fillStyle = '#97db8c'; ctx.fillRect(160, 102, 3, 2); ctx.fillRect(167, 99, 3, 3);
      } else if (furniture === 'lamp') {
        const pool = ctx.createRadialGradient(163, 110, 2, 163, 110, 32);
        if (pool) {
          pool.addColorStop(0, 'rgba(255, 224, 138, 0.48)');
          pool.addColorStop(0.55, 'rgba(224, 175, 92, 0.2)');
          pool.addColorStop(1, 'rgba(224, 175, 92, 0)');
          ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(163, 110, 32, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(10, 18, 26, 0.35)';
        ctx.beginPath(); ctx.ellipse(163.5, 122, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#19242d'; ctx.fillRect(161.5, 102, 3.5, 18); ctx.fillRect(157, 119, 13, 3);
        ctx.fillStyle = '#d6aa62'; ctx.fillRect(156, 98, 14, 7);
        ctx.fillStyle = '#fff2b8'; ctx.fillRect(158, 103.5, 10, 2.5);
      } else if (furniture === 'rug') {
        ctx.fillStyle = 'rgba(8, 14, 22, 0.35)'; ctx.fillRect(145, 107, 40, 23);
        ctx.fillStyle = '#254a4d'; ctx.fillRect(146, 106, 38, 22);
        ctx.fillStyle = '#417e80'; ctx.fillRect(148, 108, 34, 18);
        ctx.fillStyle = '#d6aa62'; ctx.fillRect(150, 110, 30, 1.5); ctx.fillRect(150, 122.5, 30, 1.5);
        ctx.fillStyle = '#7cd0c4'; ctx.fillRect(156, 114, 18, 6);
        ctx.fillStyle = '#254a4d'; ctx.fillRect(160, 116, 10, 2);
      }
      ctx.restore();
    }

    this.drawPlayer(this.player.x * scale, this.player.y * scale, scale);
    const roomPrompt = this.workshop && Math.hypot(this.player.x - 100, this.player.y - 112) < 24
      ? 'Inspect assembly bench'
      : this.inHome && Math.hypot(this.player.x - 201, this.player.y - 71) < 22
        ? 'Open home terminal'
        : '';
    this.emitPrompt(roomPrompt);
    if (roomPrompt) this.drawPrompt(roomPrompt, this.player.x * scale, this.player.y * scale - 15 * scale, scale * 0.85);
  }

  private drawPrompt(text: string, x: number, y: number, scale: number): void {
    const ctx = this.context;
    const fsize = Math.max(5.5, 8.5 * scale);
    ctx.font = `600 ${fsize}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    const width = ctx.measureText(text).width + 10 * scale;
    const height = fsize + 6 * scale;
    const left = x - width / 2;
    const top = y - height;
    ctx.fillStyle = 'rgba(7, 12, 20, 0.9)';
    ctx.fillRect(left, top, width, height);
    ctx.strokeStyle = 'rgba(200, 160, 94, 0.8)';
    ctx.lineWidth = Math.max(0.6, scale * 0.65);
    ctx.strokeRect(left, top, width, height);
    ctx.fillStyle = '#f5dfb0';
    ctx.fillText(text, left + width / 2, top + height - 3.6 * scale);
  }

  private pickBuildingStyle(interior: string, hash: number): BuildingStyle {
    const styles: BuildingStyle[] = ['mansard', 'deco', 'gable', 'vault', 'turret', 'awning'];
    if (interior === 'hangar') return 'vault';
    if (interior === 'workshop' || interior === 'industrial') return hash % 2 === 0 ? 'gable' : 'turret';
    if (interior === 'market' || interior === 'shop' || interior === 'restaurant') return hash % 3 === 0 ? 'mansard' : 'awning';
    if (interior === 'home' || interior === 'homePort' || interior === 'homeMarket') return (['mansard', 'deco', 'awning', 'turret'] as const)[Math.abs(hash) % 4];
    return styles[Math.abs(hash) % styles.length];
  }

  private drawFacades(): void {
    const ctx = this.context;
    this.chimneys = [];
    const locations = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects ?? [];
    for (let idx = 0; idx < locations.length; idx++) {
      const place = locations[idx];
      const floors = Number(place.properties?.find((property) => property.name === 'floors')?.value ?? 0);
      if (floors <= 0 || place.width < 28 || place.height < 28) continue;
      const px = place.x, py = place.y, pw = place.width, ph = place.height;
      const hash = Math.abs((px * 19 + py * 11 + idx * 37) | 0);
      const interior = String(place.properties?.find((p) => p.name === 'interior')?.value ?? '');
      const hasDoor = Boolean(interior);
      const sign = String(place.properties?.find((property) => property.name === 'sign')?.value ?? '');

      // Varied modern-steampunk palette & architectural silhouette per building!
      const pal = STEAMPUNK_PALETTES[
        interior === 'industrial' || interior === 'workshop'
          ? [0, 2, 6][hash % 3]
          : interior === 'hangar'
            ? [2, 4][hash % 2]
            : hash % STEAMPUNK_PALETTES.length
      ];
      const style = this.pickBuildingStyle(interior, hash);
      const roofH = style === 'gable' || style === 'mansard' ? 20 : style === 'vault' ? 22 : 16;

      // Grounded ambient occlusion shadow + directional drop shadow
      ctx.fillStyle = 'rgba(3, 6, 12, 0.72)';
      ctx.fillRect(px + 6, py + 7, pw + 1, ph);
      ctx.fillStyle = 'rgba(6, 8, 12, 0.42)';
      ctx.fillRect(px - 2, py + ph - 1, pw + 6, 6);

      // Outer ink frame
      ctx.fillStyle = '#0c1118';
      ctx.fillRect(px + 1, py + 2, pw - 2, ph - 3);

      // Main weathered wall body + deep side shadow plane
      const wallTop = py + roofH;
      const wallH = ph - roofH - 3;
      ctx.fillStyle = pal.wall;
      ctx.fillRect(px + 2, wallTop, pw - 4, wallH);
      ctx.fillStyle = pal.shade;
      ctx.fillRect(px + pw - 10, wallTop, 8, wallH);

      // Distinct material textures (brick courses, stone blocks, corrugated steel, weathered plaster)
      if (pal.material === 'brick') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        for (let by = wallTop + 3; by < wallTop + wallH - 2; by += 5) {
          ctx.fillRect(px + 2, by, pw - 4, 0.8);
          const stagger = ((by - wallTop) / 5) % 2 === 0 ? 0 : 4;
          for (let bx = px + 4 + stagger; bx < px + pw - 6; bx += 8) ctx.fillRect(bx, by - 4, 0.7, 4);
        }
      } else if (pal.material === 'stone') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        for (let by = wallTop + 6; by < wallTop + wallH - 2; by += 7) ctx.fillRect(px + 2, by, pw - 4, 0.9);
        ctx.fillStyle = 'rgba(255, 240, 210, 0.08)';
        for (let bx = px + 14; bx < px + pw - 10; bx += 18) ctx.fillRect(bx, wallTop, 0.8, wallH);
      } else if (pal.material === 'steel') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        for (let sx = px + 6; sx < px + pw - 8; sx += 8) ctx.fillRect(sx, wallTop, 1.5, wallH);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let rx = px + 6; rx < px + pw - 8; rx += 16) {
          ctx.fillRect(rx + 2, wallTop + 2, 1.2, 1.2);
          ctx.fillRect(rx + 2, wallTop + wallH - 4, 1.2, 1.2);
        }
      } else {
        // Subtle weathered plaster patches & vertical cracks
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.fillRect(px + 8 + (hash % 18), wallTop + 6, 12, 8);
        ctx.fillRect(px + pw - 26, wallTop + wallH - 18, 10, 10);
      }

      // Rain-grime & rust streaks running down facades
      ctx.fillStyle = 'rgba(5, 8, 12, 0.24)';
      for (let gx = px + 7; gx < px + pw - 10; gx += 13) {
        ctx.fillRect(gx, wallTop, 2, Math.min(wallH - 4, 10 + ((gx + hash) & 15)));
      }
      ctx.fillStyle = 'rgba(128, 64, 30, 0.14)';
      ctx.fillRect(px + 4, wallTop + 1, 2.5, Math.min(wallH - 6, 16 + (hash % 12)));

      // Ground-floor dark stone plinth base
      ctx.fillStyle = '#1b1f25';
      ctx.fillRect(px + 2, py + ph - 6, pw - 4, 5);
      ctx.fillStyle = rgba(pal.trim, 0.35);
      ctx.fillRect(px + 2, py + ph - 6, pw - 4, 1);

      // Floor cornices / brass bands
      const step = Math.max(8, Math.floor((wallH - 4) / floors));
      for (let floor = 0; floor <= floors; floor++) {
        const y = wallTop + floor * step;
        if (y < py + ph - 6) {
          ctx.fillStyle = '#161b22'; ctx.fillRect(px + 2, y, pw - 4, 2);
          ctx.fillStyle = rgba(pal.trim, 0.42); ctx.fillRect(px + 2, y, pw - 4, 0.8);
        }
      }

      // ===== 6 DISTINCT MODERN-STEAMPUNK ROOF SILHOUETTES =====
      if (style === 'mansard') {
        // Sloped trapezoid mansard roof + wrought-iron cresting + glowing arched dormers
        ctx.fillStyle = pal.roof;
        ctx.beginPath();
        ctx.moveTo(px + 1, py + roofH);
        ctx.lineTo(px + 10, py + 2);
        ctx.lineTo(px + pw - 10, py + 2);
        ctx.lineTo(px + pw - 1, py + roofH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.roofLight; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px + 10, py + 2.5); ctx.lineTo(px + pw - 10, py + 2.5); ctx.stroke();
        // Brass ridge cresting spikes
        ctx.fillStyle = pal.trim;
        for (let cx = px + 14; cx < px + pw - 12; cx += 9) ctx.fillRect(cx, py - 1.5, 1.5, 4);
        // Lit arched dormer windows protruding from sloped roof
        for (let dx = px + 14; dx < px + pw - 16; dx += 24) {
          ctx.fillStyle = '#131920'; ctx.fillRect(dx, py + 6, 10, 11);
          ctx.fillStyle = pal.trim; ctx.fillRect(dx - 1, py + 5, 12, 2);
          ctx.fillStyle = pal.windowWarm; ctx.fillRect(dx + 2, py + 8, 6, 7);
          ctx.fillStyle = '#131920'; ctx.fillRect(dx + 4.7, py + 8, 0.7, 7);
        }
      } else if (style === 'deco') {
        // Stepped Art-Deco / Clockwork Parapet with lit brass clockface!
        ctx.fillStyle = pal.roof;
        ctx.fillRect(px + 2, py + 5, pw - 4, roofH - 5);
        ctx.fillStyle = shadeColor(pal.roof, 0.14);
        ctx.fillRect(px + pw * 0.25, py + 1, pw * 0.5, 8);
        ctx.fillStyle = pal.trim;
        ctx.fillRect(px + pw * 0.25, py + 1, pw * 0.5, 1.4);
        ctx.fillRect(px + 2, py + 5, pw - 4, 1.4);
        // Central glowing clockface medallion
        const ccx = px + pw / 2, ccy = py + 8;
        ctx.fillStyle = '#141920';
        ctx.beginPath(); ctx.arc(ccx, ccy, 6.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(ccx, ccy, 5.8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff0be';
        ctx.beginPath(); ctx.arc(ccx, ccy, 4.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#181c20'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx, ccy - 3); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + 2.4, ccy + 1); ctx.stroke();
      } else if (style === 'gable') {
        // Sawtooth copper factory roof with glowing skylights + twin riveted smokestacks
        ctx.fillStyle = pal.roof;
        ctx.fillRect(px + 2, py + 5, pw - 4, roofH - 5);
        for (let sx = px + 4; sx < px + pw - 20; sx += 24) {
          ctx.fillStyle = shadeColor(pal.roof, 0.2);
          ctx.beginPath();
          ctx.moveTo(sx, py + roofH - 2);
          ctx.lineTo(sx + 8, py + 4);
          ctx.lineTo(sx + 22, py + roofH - 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = rgba(pal.windowCool, 0.78);
          ctx.fillRect(sx + 4, py + 8, 5, 7);
        }
        // Twin tall copper smokestacks emitting live steam!
        const stackX1 = px + pw - 14, stackX2 = px + pw - 26;
        for (const sx of [stackX1, stackX2]) {
          ctx.fillStyle = '#181c22'; ctx.fillRect(sx - 1, py - 9, 8, 17);
          ctx.fillStyle = '#5c4636'; ctx.fillRect(sx, py - 8, 6, 15);
          ctx.fillStyle = pal.trim; ctx.fillRect(sx - 1, py - 8, 8, 2);
          ctx.fillRect(sx - 0.5, py - 3, 7, 1.4);
          this.chimneys.push({ x: sx + 3, y: py - 9, size: 4.5 });
        }
      } else if (style === 'vault') {
        // Curved ribbed barrel-vault copper & glass hangar roof
        ctx.fillStyle = pal.roof;
        ctx.beginPath();
        ctx.moveTo(px + 2, py + roofH);
        ctx.quadraticCurveTo(px + pw / 2, py - 8, px + pw - 2, py + roofH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px + 2, py + roofH);
        ctx.quadraticCurveTo(px + pw / 2, py - 8, px + pw - 2, py + roofH);
        ctx.stroke();
        // Glowing arched skylight ribs
        for (let rx = px + 14; rx < px + pw - 12; rx += 16) {
          ctx.strokeStyle = 'rgba(130, 212, 224, 0.45)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(rx, py + 5); ctx.lineTo(rx, py + roofH - 2); ctx.stroke();
        }
      } else if (style === 'turret') {
        // Flat riveted roof + elevated copper water tower on stilts + corner domed turret!
        ctx.fillStyle = pal.roof;
        ctx.fillRect(px + 2, py + 3, pw - 4, roofH - 3);
        ctx.fillStyle = pal.roofLight;
        ctx.fillRect(px + 2, py + 3, pw - 4, 1.6);
        // Elevated copper water tower on right side
        const tx = px + pw - 26, ty = py - 5;
        ctx.fillStyle = '#1b2026';
        ctx.fillRect(tx + 2, ty + 11, 2, 7);
        ctx.fillRect(tx + 12, ty + 11, 2, 7);
        ctx.fillStyle = '#8b5e3c'; ctx.fillRect(tx, ty + 2, 16, 10);
        ctx.fillStyle = pal.trim; ctx.fillRect(tx, ty + 4, 16, 1.2); ctx.fillRect(tx, ty + 8.5, 16, 1.2);
        ctx.fillStyle = pal.roof;
        ctx.beginPath(); ctx.moveTo(tx - 1, ty + 2); ctx.lineTo(tx + 8, ty - 5); ctx.lineTo(tx + 17, ty + 2); ctx.closePath(); ctx.fill();
        // Subtle chimney pipe
        ctx.fillStyle = '#333b42'; ctx.fillRect(px + 10, py - 5, 5, 12);
        this.chimneys.push({ x: px + 12.5, y: py - 5, size: 3.5 });
      } else {
        // 'awning': Classic terraced roofline with brass rail + overhanging striped canvas awnings
        ctx.fillStyle = pal.roof;
        ctx.fillRect(px + 2, py + 2, pw - 4, roofH - 2);
        ctx.fillStyle = pal.trim;
        ctx.fillRect(px + 3, py + 2.5, pw - 6, 1.6);
        for (let rx = px + 8; rx < px + pw - 10; rx += 10) {
          ctx.fillStyle = '#1a2128'; ctx.fillRect(rx, py + 7, 7, 5);
          ctx.fillStyle = pal.roofLight; ctx.fillRect(rx + 1, py + 8, 5, 3);
        }
      }

      // ===== EXTERNAL BRASS/COPPER STEAM PIPING ON WALL CORNERS =====
      ctx.fillStyle = pal.pipe;
      const pipeX = hash % 2 === 0 ? px + 4 : px + pw - 6.5;
      ctx.fillRect(pipeX, wallTop + 1, 2.6, wallH - 3);
      ctx.fillStyle = pal.trim;
      for (let pyf = wallTop + 8; pyf < wallTop + wallH - 6; pyf += 14) {
        ctx.fillRect(pipeX - 1, pyf, 4.6, 1.6);
      }

      // ===== VARIED WINDOWS (arched Victorian, portholes, wide bays, industrial grids) =====
      const winStyle = hash % 4;
      for (let floor = 0; floor < floors; floor++) {
        const y = wallTop + floor * step + (floor === floors - 1 && sign ? 10 : 3);
        if (y + 6 >= py + ph - 6) continue;
        for (let x = px + 10; x + 7 < px + pw - 11; x += 12) {
          const isLit = ((x * 5 + floor * 7 + hash) % 5) !== 1 || (hasDoor && floor === floors - 1);
          const glow = ((x + floor + hash) % 3 === 0) ? pal.windowWarm : '#e9ad5c';
          if (winStyle === 1) {
            // Round brass porthole windows
            ctx.fillStyle = pal.trim;
            ctx.beginPath(); ctx.arc(x + 3, y + 3, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = isLit ? glow : pal.windowCool;
            ctx.beginPath(); ctx.arc(x + 3, y + 3, 2.4, 0, Math.PI * 2); ctx.fill();
          } else if (winStyle === 2) {
            // Arched Victorian tall windows
            ctx.fillStyle = '#0f141a'; ctx.fillRect(x - 0.8, y, 7.6, 6.2);
            ctx.fillStyle = isLit ? glow : pal.windowCool;
            ctx.fillRect(x, y + 1.2, 6, 4.5);
            ctx.beginPath(); ctx.arc(x + 3, y + 1.4, 3, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#121820'; ctx.fillRect(x + 2.6, y - 0.4, 0.7, 6);
          } else {
            // Crisp mullioned bay / industrial windows
            ctx.fillStyle = '#0f141a'; ctx.fillRect(x - 0.8, y - 0.8, 7.6, 6.6);
            ctx.fillStyle = isLit ? glow : pal.windowCool;
            ctx.fillRect(x, y, 6, 5);
            if (isLit) {
              ctx.fillStyle = 'rgba(255, 246, 214, 0.65)';
              ctx.fillRect(x, y, 5, 1.2);
            }
            ctx.fillStyle = '#121820';
            ctx.fillRect(x + 2.6, y, 0.7, 5);
            ctx.fillRect(x, y + 2.4, 6, 0.6);
          }
        }
      }

      // Striped vintage canvas awning on shops, markets, restaurants, and awning-style homes
      if (style === 'awning' || interior === 'market' || interior === 'shop' || interior === 'restaurant') {
        const ay = py + ph - 16;
        const aw = pw - 16;
        for (let sx = 0; sx < aw; sx += 6) {
          ctx.fillStyle = (sx / 6) % 2 === 0 ? pal.awning : pal.awningStripe;
          ctx.fillRect(px + 8 + sx, ay, Math.min(6, aw - sx), 5);
        }
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.fillRect(px + 8, ay + 5, aw, 2.5);
        // Hanging warm amber gas-globes along awning lip
        ctx.fillStyle = '#ffcf74';
        for (let lx = px + 14; lx < px + pw - 14; lx += 18) ctx.fillRect(lx, ay + 4.5, 2.2, 2.2);
      }

      // Wrought-iron fire escape balcony on tall multi-storey buildings
      if (floors >= 3 && pw >= 68 && hash % 2 === 1) {
        const by = wallTop + step + 2;
        if (by < py + ph - 20) {
          ctx.fillStyle = '#13181e';
          ctx.fillRect(px + 12, by + 4, 24, 2);
          ctx.strokeStyle = '#2c353e'; ctx.lineWidth = 0.8;
          ctx.strokeRect(px + 12, by, 24, 5);
        }
      }

      // Warm arched recessed doorway with brass kickplate & flanking wall gaslamps
      if (hasDoor && pw >= 34 && ph >= 34) {
        const dx = Math.round(px + pw / 2 - 7);
        const dy = py + ph - 13;
        ctx.fillStyle = '#0c1118'; ctx.fillRect(dx - 1, dy - 1, 16, 12);
        ctx.fillStyle = '#263039'; ctx.fillRect(dx, dy, 14, 11);
        ctx.fillStyle = '#f5c774'; ctx.fillRect(dx + 2, dy + 1.5, 10, 5.5);
        ctx.fillStyle = pal.trim; ctx.fillRect(dx - 2, dy - 2.4, 18, 2);
        // Flanking tiny amber wall gaslamps
        ctx.fillStyle = '#ffd98a';
        ctx.fillRect(dx - 4.5, dy + 1, 2.2, 2.6);
        ctx.fillRect(dx + 16.3, dy + 1, 2.2, 2.6);
      }

      // Crisp brass-framed backlit signage
      if (sign) {
        const y = wallTop + (floors - 1) * step + 1;
        ctx.fillStyle = '#0d1218'; ctx.fillRect(px + 5, y - 1, pw - 10, 8.8);
        ctx.strokeStyle = pal.trim; ctx.lineWidth = 0.8;
        ctx.strokeRect(px + 5.4, y - 0.6, pw - 10.8, 8);
        ctx.fillStyle = '#f6dca2'; ctx.font = 'bold 5.6px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(sign.toUpperCase(), px + pw / 2, y + 5, pw - 14);
      }
    }
  }

  private drawPlayer(x: number, y: number, scale: number): void {
    const ctx = this.context;
    const moving = Math.hypot(x - this.lastPlayer.x, y - this.lastPlayer.y) > scale * 0.3;
    if (moving) this.stepPhase = (this.stepPhase + 1) % 4;
    this.lastPlayer = { x, y };
    const stride = this.stepPhase === 1 ? 0.9 * scale : this.stepPhase === 3 ? -0.9 * scale : 0;
    const bob = this.stepPhase === 1 || this.stepPhase === 3 ? -0.45 * scale : 0;

    ctx.save();
    ctx.translate(x, y);

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(4, 8, 14, 0.62)';
    ctx.beginPath();
    ctx.ellipse(0.4 * scale, 4.8 * scale, 4.8 * scale, 2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots with stride
    ctx.fillStyle = '#121922';
    ctx.fillRect(-3 * scale, 1.5 * scale, 2.3 * scale, 3.2 * scale + stride);
    ctx.fillRect(0.7 * scale, 1.5 * scale, 2.3 * scale, 3.2 * scale - stride);
    ctx.fillStyle = '#3c4c59';
    ctx.fillRect(-2.6 * scale, 1.8 * scale, 1.6 * scale, 2.3 * scale + stride);
    ctx.fillRect(1 * scale, 1.8 * scale, 1.6 * scale, 2.3 * scale - stride);

    // Weathered spacer jacket + pack
    ctx.fillStyle = '#25313b';
    ctx.fillRect(-4.1 * scale * this.facing, -3.5 * scale + bob, 2.2 * scale * this.facing, 4.6 * scale);
    ctx.fillStyle = '#0f161f';
    ctx.fillRect(-3.6 * scale, -4.6 * scale + bob, 7.2 * scale, 6.8 * scale);
    ctx.fillStyle = '#35414c';
    ctx.fillRect(-2.9 * scale, -3.9 * scale + bob, 5.8 * scale, 5.4 * scale);
    // Warm amber shoulder/patch trim (matches painted pilot portrait!)
    ctx.fillStyle = '#c8964e';
    ctx.fillRect(-2.9 * scale, -3.9 * scale + bob, 5.8 * scale, 1.5 * scale);
    ctx.fillStyle = '#526270';
    ctx.fillRect(-2.9 * scale, 0.2 * scale + bob, 5.8 * scale, 1.1 * scale);

    // Head & warm-lit pilot hair/face or teal visor
    ctx.fillStyle = '#0f161f';
    ctx.fillRect(-2.7 * scale, -7.4 * scale + bob, 5.4 * scale, 3.8 * scale);
    ctx.fillStyle = '#d3ad8c';
    ctx.fillRect(-2.0 * scale, -6.5 * scale + bob, 4.0 * scale, 2.6 * scale);
    ctx.fillStyle = '#2e2620';
    ctx.fillRect(-2.3 * scale, -7.6 * scale + bob, 4.6 * scale, 1.6 * scale);
    // Subtle collar glow toward facing direction
    ctx.fillStyle = '#64f4df';
    ctx.fillRect((this.facing > 0 ? 0.6 : -1.4) * scale, -5.8 * scale + bob, 0.8 * scale, 0.8 * scale);

    ctx.restore();
  }
}
