import type { AnchorProgress } from '../scripts/types';
import { anchorEnvironment, anchorNpcPositions, ANCHOR_NPCS } from '../scripts/anchorLife';
import { DISTRICT_THEMES, type DistrictId, rgba, shadeColor } from './artTheme';

interface TileLayer { name: string; type: string; data?: number[]; objects?: AnchorObject[] }
interface AnchorObject { name: string; type: string; x: number; y: number; width: number; height: number; properties?: Array<{ name: string; value: unknown }> }
interface AnchorMap { width: number; height: number; tilewidth: number; tileheight: number; layers: TileLayer[] }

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
  private ambientFrame = 0;
  private ambientLast = 0;
  private cachedDiscovery: { x: number; y: number } | null | undefined;
  private readonly roomObstacles = [[15, 22, 16, 28], [40, 24, 42, 14], [16, 63, 25, 12], [151, 22, 42, 33], [204, 110, 26, 12], [195, 65, 12, 12]];

  constructor(private canvas: HTMLCanvasElement, private onDistrict: (id: DistrictId) => void, private onInteract: (message: string) => void = () => {},
    private onPosition: (visit: NonNullable<AnchorProgress['visit']>) => void = () => {}, saved?: AnchorProgress['visit'],
    private environment: () => { time: number; decor: string; furniture?: string } = () => ({ time: 0, decor: 'standard' })) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas rendering is unavailable.');
    this.context = context;
    this.canvas.width = 1152;
    this.canvas.height = 800;
    this.canvas.tabIndex = 0;
    this.canvas.addEventListener('click', this.onCanvasClick);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearKeys);
    this.atlas.src = '/anchor/kenney-city.png';
    this.atlas.onload = () => { this.backgroundDirty = true; this.draw(); };
    for (const name of ['home', 'homePort', 'homeMarket', 'workshop', 'market', 'shop', 'restaurant', 'industrial', 'hangar', 'canopy', 'frond', 'pod', 'matureCanopy', 'streetLamp', 'pilot', 'courier']) {
      const image = new Image();
      image.src = `/anchor/art/${name}.svg`;
      image.onload = () => { this.backgroundDirty = true; this.draw(); };
      this.sprites.set(name, image);
    }
    void this.restore(saved);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.ambientFrame = requestAnimationFrame(this.ambientTick);
  }

  private readonly ambientTick = (time: number): void => {
    if (this.destroyed) return;
    if (!this.room && this.map && time - this.ambientLast >= 66) {
      this.ambientLast = time;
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
      if (x >= 0 && x < 1152 && y >= 0 && y < 800 && !this.blocked(x, y)) this.outsidePlayer = { x, y };
    }
    const valid = this.room ? this.canWalkRoom(saved.x, saved.y) : saved.x >= 0 && saved.x < 1152 && saved.y >= 0 && saved.y < 800 && !this.blocked(saved.x, saved.y);
    if (valid) { this.player = { x: saved.x, y: saved.y }; this.draw(); }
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
    this.canvas.style.removeProperty('--scene-ratio');
    this.map = null;
    this.mapLoadFailed = false;
    let map: AnchorMap | null;
    try { map = await loadMap(id); } catch { map = null; mapCache.delete(id); if (version === this.loadVersion) this.mapLoadFailed = true; }
    if (this.destroyed || version !== this.loadVersion) return;
    this.map = map;
    this.cachedDiscovery = undefined;
    this.backgroundDirty = true;
    if (map) {
      const locations = map.layers.find((layer) => layer.name === 'Story locations')?.objects ?? [];
      const landmark = (id === 'center' ? locations.find((place) => place.name === 'PlayerHome') : locations[0]);
      const target = landmark ? { x: landmark.x + landmark.width / 2, y: landmark.y + landmark.height + 12 } : { x: 120, y: 200 };
      let best = Infinity;
      for (let y = 8; y < 800; y += 16) for (let x = 8; x < 1152; x += 16) {
        const distance = Math.hypot(x - target.x, y - target.y);
        if (distance < best && !this.blocked(x, y)) { best = distance; this.player = { x, y }; }
      }
    }
    this.onDistrict(id);
    this.draw();
    this.canvas.focus();
  }

  enterHome(workshop = false): void { this.stopWalking(); this.clearKeys(); if (!this.room) this.outsidePlayer = { ...this.player }; this.room = true; this.workshop = workshop; this.building = null; this.canvas.width = 1200; this.canvas.height = 800; this.canvas.style.setProperty('--scene-ratio', '1.5'); this.player = { x: 120, y: 138 }; this.canvas.focus(); this.draw(); }
  enterBuilding(id: string): boolean {
    const place = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects?.find((item) => item.name === id);
    const property = (name: string) => String(place?.properties?.find((p) => p.name === name)?.value ?? '');
    const art = property('interior');
    if (!place || !this.sprites.has(art) || !['home', 'homePort', 'homeMarket', 'workshop', 'market', 'shop', 'restaurant', 'industrial', 'hangar'].includes(art)) return false;
    this.enterHome(art === 'workshop');
    this.building = { id, label: property('label') || id, art, description: property('story') };
    this.draw(); return true;
  }
  leaveHome(): void { this.stopWalking(); this.clearKeys(); this.room = false; this.workshop = false; this.building = null; this.player = { ...this.outsidePlayer }; this.canvas.width = 1152; this.canvas.height = 800; this.canvas.style.removeProperty('--scene-ratio'); this.canvas.focus(); this.draw(); }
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
        if (x >= 16 && x < 1136 && y >= 16 && y < 784 && !this.blocked(x, y)) return this.cachedDiscovery = { x, y };
      }
    }
    return this.cachedDiscovery = null;
  }
  destroy(): void { this.destroyed = true; cancelAnimationFrame(this.ambientFrame); this.stopWalking(); this.clearKeys(); window.removeEventListener('keydown', this.onKeyDown); window.removeEventListener('keyup', this.onKeyUp); window.removeEventListener('blur', this.clearKeys); this.canvas.removeEventListener('click', this.onCanvasClick); }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable="true"], [role="dialog"] *')) return;
    if (this.room && !this.workshop && !this.building && event.key.toLowerCase() === 'e' && Math.hypot(this.player.x - 201, this.player.y - 71) < 18) {
      event.preventDefault(); this.clearKeys(); this.onInteract('terminal'); return;
    }
    if (this.workshop && event.key.toLowerCase() === 'e' && Math.hypot(this.player.x - 100, this.player.y - 112) < 18) {
      event.preventDefault(); this.clearKeys(); this.onInteract('workshop-check'); return;
    }
    if (!this.room && event.key.toLowerCase() === 'e') {
      const discovery = this.discoveryPoint();
      if (discovery && Math.hypot(discovery.x - this.player.x, discovery.y - this.player.y) < 20) {
        event.preventDefault(); this.clearKeys(); this.onInteract(`discovery:${this.district}`); return;
      }
      const npc = anchorNpcPositions(this.environment().time).find((person) => person.district === this.district && Math.hypot(person.x - this.player.x, person.y - this.player.y) < 20);
      if (npc) { event.preventDefault(); this.clearKeys(); this.onInteract(`npc:${npc.id}`); return; }
      const place = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects?.find((item) =>
        item.properties?.some((p) => p.name === 'interior' && p.value) && Math.hypot(this.player.x - item.x - item.width / 2, this.player.y - item.y - item.height - 8) < 30);
      if (place) { event.preventDefault(); this.clearKeys(); this.onInteract(place.name === 'PlayerHome' ? 'enter-home' : place.name === 'ElenarWorkshop' ? 'enter-workshop' : `enter-place:${place.name}`); return; }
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
    const speed = (this.room ? 55 : 65) * dt / (Math.hypot(dx, dy) || 1);
    this.movePlayer(dx * speed, dy * speed);
    this.keyFrame = requestAnimationFrame(this.keyTick);
  };

  private movePlayer(dx: number, dy: number): void {
    if (!this.room) {
      const x = this.player.x + dx, y = this.player.y + dy;
      if (x < 0 || x >= 1152 || y < 0 || y >= 800) { void this.crossDistrict(x, y); return; }
    }
    const valid = (x: number, y: number) => this.room ? this.canWalkRoom(x, y) : x >= 0 && x < 1152 && y >= 0 && y < 800 && !this.blocked(x, y);
    if (valid(this.player.x + dx, this.player.y)) this.player.x += dx;
    if (valid(this.player.x, this.player.y + dy)) this.player.y += dy;
    this.draw();
  }

  private async crossDistrict(x: number, y: number): Promise<void> {
    if (this.crossing) return;
    const current = DISTRICT_GRID.find(([id]) => id === this.district)!;
    const gx = current[1] + (x < 0 ? -1 : x >= 1152 ? 1 : 0);
    const gy = current[2] + (y < 0 ? -1 : y >= 800 ? 1 : 0);
    const next = DISTRICT_GRID.find(([, cx, cy]) => cx === gx && cy === gy);
    if (!next) return;
    this.crossing = true;
    const version = ++this.loadVersion;
    try {
      const map = await loadMap(next[0]);
      if (this.destroyed || version !== this.loadVersion) return;
      const tx = x < 0 ? 1144 : x >= 1152 ? 8 : x, ty = y < 0 ? 792 : y >= 800 ? 8 : y;
      const buildings = map.layers.find((layer) => layer.name === 'Buildings')?.data;
      let best = Infinity, point = { x: tx, y: ty };
      for (let cy = 8; cy < 800; cy += 16) for (let cx = 8; cx < 1152; cx += 16) {
        if (buildings?.[Math.floor(cy / 16) * 72 + Math.floor(cx / 16)]) continue;
        const distance = Math.hypot(cx - tx, cy - ty);
        if (distance < best) { best = distance; point = { x: cx, y: cy }; }
      }
      if (best === Infinity) return;
      this.district = next[0]; this.map = map; this.cachedDiscovery = undefined; this.player = point; this.backgroundDirty = true;
      this.onDistrict(this.district); this.draw();
    } catch { mapCache.delete(next[0]); this.onInteract('Could not load the neighboring district. Try crossing again.'); }
    finally { this.crossing = false; }
  }

  private readonly onCanvasClick = (event: MouseEvent): void => {
    if (this.mapLoadFailed) { void this.setDistrict(this.district); return; }
    const rect = this.canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * this.canvas.width / rect.width;
    const y = (event.clientY - rect.top) * this.canvas.height / rect.height;
    if (this.room) {
      const rx = x * 240 / this.canvas.width, ry = y * 160 / this.canvas.height;
      const objects: Array<[number, number, number, number, string]> = [
        [195, 65, 12, 12, 'terminal'], [15, 22, 16, 28, 'A narrow bed, patched with fabric from the port.'],
        [40, 24, 42, 14, 'A workbench covered in salvaged parts.'], [16, 63, 25, 12, 'A few crates hold everything you own.'],
        [151, 22, 42, 33, 'A small table where Elenar used to share meals with you.'],
      ];
      if (this.workshop) { objects.length = 0; objects.push([61, 67, 78, 39, 'The engine assembly bench. Check the thruster seals and left manifold before launch.'], [15, 22, 34, 14, 'A workbench lined with tools.'], [151, 23, 28, 12, 'Workshop diagnostics are standing by.']); }
      if (this.building) { objects.length = 0; objects.push([15, 20, 210, 32, this.building.description || this.building.label], [60, 64, 82, 42, this.building.description || this.building.label]); }
      const object = objects.find(([left, top, width, height]) => rx >= left && rx <= left + width && ry >= top && ry <= top + height);
      if (object) { this.stopWalking(); this.clearKeys(); this.onInteract(this.workshop && object[0] === 61 ? 'workshop-check' : object[4]); return; }
      this.walkTargets = [{ x: Math.max(12, Math.min(228, x * 240 / this.canvas.width)), y: Math.max(17, Math.min(146, y * 160 / this.canvas.height)) }];
      this.walkLast = 0;
      if (!this.walkFrame) this.walkFrame = requestAnimationFrame(this.walkTick);
    } else {
      this.stopWalking();
      const discovery = this.discoveryPoint();
      if (discovery && Math.hypot(discovery.x - x, discovery.y - y) < 14) {
        this.pendingEntry = { action: `discovery:${this.district}`, ...discovery };
        this.walkToDistrictPoint(discovery.x, discovery.y); if (!this.walkTargets.length) this.finishEntry(); return;
      }
      const npc = anchorNpcPositions(this.environment().time).find((person) => person.district === this.district && Math.hypot(person.x - x, person.y - y) < 13);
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
    let budget = (this.room ? 55 : 65) * dt;
    while (this.walkTargets.length && budget > 0) {
      const target = this.walkTargets[0];
      const dx = target.x - this.player.x, dy = target.y - this.player.y, distance = Math.hypot(dx, dy);
      if (distance <= budget) { this.player = { ...target }; this.walkTargets.shift(); budget -= distance; }
      else {
        const nextX = this.player.x + dx / distance * budget, nextY = this.player.y + dy / distance * budget;
        if (this.room && !this.canWalkRoom(nextX, nextY)) { this.walkTargets = []; break; }
        if (!this.room && this.blocked(nextX, nextY)) { this.walkTargets = []; break; }
        this.player.x = nextX; this.player.y = nextY; budget = 0;
      }
    }
    this.draw();
    if (this.walkTargets.length) this.walkFrame = requestAnimationFrame(this.walkTick);
    else { this.walkLast = 0; this.finishEntry(); }
  };

  private finishEntry(): void {
    const entry = this.pendingEntry;
    this.pendingEntry = null;
    if (entry && Math.hypot(this.player.x - entry.x, this.player.y - entry.y) < 32) this.onInteract(entry.action);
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

  private draw(): void {
    if (this.room) this.drawRoom();
    else this.drawDistrict();
    if (this.map && !this.destroyed) this.onPosition({ district: this.district, room: this.building ? 'building' : this.workshop ? 'workshop' : this.room ? 'home' : null,
      ...(this.building ? { buildingId: this.building.id } : {}), ...(this.room ? { outsideX: this.outsidePlayer.x, outsideY: this.outsidePlayer.y } : {}), x: this.player.x, y: this.player.y });
  }

  private drawDistrict(): void {
    const ctx = this.context;
    const theme = DISTRICT_THEMES[this.district];
    if (this.backgroundDirty) {
      this.districtBackground.width = 1152;
      this.districtBackground.height = 800;
      const background = this.districtBackground.getContext('2d');
      if (!background) return;
      const foreground = this.context;
      this.context = background;
      this.drawDistrictBackground();
      this.context = foreground;
      this.backgroundDirty = false;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 1152, 800);
    ctx.drawImage(this.districtBackground, 0, 0);
    if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) {
      ctx.fillStyle = '#070f1d';
      ctx.fillRect(0, 0, 1152, 800);
      ctx.fillStyle = '#c5dce8'; ctx.font = '600 18px monospace'; ctx.textAlign = 'center';
      ctx.fillText(this.mapLoadFailed ? 'District unavailable · tap to retry' : 'Loading district…', 576, 400);
      return;
    }
    const env = this.environment(), weather = anchorEnvironment(env.time);
    const t = this.ambientLast / 1000;
    const nightFactor = Math.max(0, Math.min(1, (0.9 - weather.daylight) / 0.9));

    // Animated street-lane hover traffic under dusk overlay
    this.drawHoverTraffic(ctx, t, nightFactor);

    // Subtle animated landing skiff with grounded shadow & engine pulse
    const ship = this.sprites.get(this.district === 'center' ? 'pilot' : 'courier');
    if (ship?.complete && ship.naturalWidth) {
      const phase = (this.ambientLast % 28000) / 28000;
      const lift = Math.sin(phase * Math.PI) * 52;
      const x = 840 + Math.sin(phase * Math.PI * 2) * 85, y = 565;
      const shadowScale = Math.max(0.55, 1 - lift / 120);
      ctx.fillStyle = rgba('#0b1520', 0.44 * shadowScale);
      ctx.beginPath();
      ctx.ellipse(x + 3, y + 6, 20 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      if (lift > 6) {
        const glowAlpha = 0.24 + 0.1 * Math.sin(t * 9);
        const engineGlow = ctx.createRadialGradient(x, y - 2 - lift, 1, x, y - 2 - lift, 18);
        if (engineGlow) {
          engineGlow.addColorStop(0, rgba(theme.accent, glowAlpha));
          engineGlow.addColorStop(1, rgba(theme.accent, 0));
          ctx.fillStyle = engineGlow;
          ctx.beginPath();
          ctx.arc(x, y - 2 - lift, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.drawImage(ship, x - 24, y - 26 - lift, 48, 27);
    }

    // Street lamp warm illumination cones (stronger at dusk/night)
    const lampAlpha = 0.1 + nightFactor * 0.26;
    const lamps = this.map.layers.find((layer) => layer.name === 'Street lighting')?.objects ?? [];
    for (let i = 0; i < lamps.length; i++) {
      const item = lamps[i];
      const lx = item.x + item.width * 0.5;
      const ly = item.y + 2;
      const flicker = 0.94 + 0.06 * Math.sin(t * 2.1 + i * 1.9);
      const radius = 24 + nightFactor * 16;
      const cone = ctx.createRadialGradient(lx, ly, 1, lx, ly + 8, radius);
      if (cone) {
        cone.addColorStop(0, rgba('#ffd78c', lampAlpha * flicker));
        cone.addColorStop(0.5, rgba('#d6aa62', lampAlpha * 0.45 * flicker));
        cone.addColorStop(1, 'rgba(214, 170, 98, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.arc(lx, ly + 5, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Discovery beacon pylon with animated holographic ring
    const discovery = this.discoveryPoint();
    if (discovery) this.drawDiscoveryBeacon(ctx, discovery.x, discovery.y, t, theme.accent);

    // NPCs with distinct silhouettes, grounded shadows, and crisp nameplates
    const npcs = anchorNpcPositions(env.time).filter((person) => person.district === this.district);
    for (const npc of npcs) this.drawNpc(ctx, npc.id, npc.x, npc.y, t);

    this.drawPlayer(this.player.x, this.player.y, 1.7);

    // District ambient atmosphere particles (pollen, mist, steam, sparks, lanterns, dust)
    this.drawAmbientEffects(ctx, theme.ambientKind, t, theme.accent);

    // Time-of-day wash (deep indigo dusk grading)
    if (weather.daylight < 0.85) {
      ctx.fillStyle = `rgba(12, 22, 54, ${(1 - weather.daylight) * 0.46})`;
      ctx.fillRect(0, 0, 1152, 800);
    }

    // Rain streaks + subtle splash ripples on pavement
    if (weather.rain) {
      ctx.save();
      ctx.strokeStyle = 'rgba(155, 210, 228, 0.44)';
      ctx.lineWidth = 1;
      const phase = (this.ambientLast / 16 + env.time / 80) % 1000;
      for (let i = 0; i < 110; i++) {
        const x = (i * 137 + phase * 3.8) % 1152;
        const y = (i * 83 + phase * 8.4) % 800;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 3.5, y + 8.5);
        ctx.stroke();
        if (i % 6 === 0) {
          const rip = ((phase * 0.25 + i) % 1) * 5;
          ctx.strokeStyle = `rgba(175, 225, 238, ${Math.max(0, 0.28 - rip * 0.055)})`;
          ctx.beginPath();
          ctx.ellipse(x - 3.5, y + 9, rip + 1, (rip + 1) * 0.35, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(155, 210, 228, 0.44)';
        }
      }
      ctx.restore();
    }

    // Subtle edge vignette to anchor the viewport
    const vignette = ctx.createRadialGradient(576, 390, 310, 576, 400, 740);
    if (vignette) {
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(4, 10, 20, 0.34)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, 1152, 800);
    }

    const nearbyNpc = npcs.find((person) => Math.hypot(person.x - this.player.x, person.y - this.player.y) < 22);
    const nearbyPlace = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects?.find((place) =>
      place.properties?.some((p) => p.name === 'interior' && p.value) && Math.hypot(this.player.x - place.x - place.width / 2, this.player.y - place.y - place.height - 8) < 30);
    const prompt = nearbyNpc ? `E · Talk to ${ANCHOR_NPCS[nearbyNpc.id].name}` : discovery && Math.hypot(discovery.x - this.player.x, discovery.y - this.player.y) < 20 ? 'E · Inspect marker' : nearbyPlace ? 'E · Enter building' : '';
    if (prompt) this.drawPrompt(prompt, this.player.x, this.player.y - 18, 1);
  }

  private drawHoverTraffic(ctx: CanvasRenderingContext2D, t: number, nightFactor: number): void {
    const lanes = [
      { y: 186, speed: 34, dir: 1, color: '#697b83', accent: '#64f4df', offset: 90 },
      { y: 396, speed: 28, dir: -1, color: '#7d6e60', accent: '#f0b868', offset: 410 },
      { y: 616, speed: 40, dir: 1, color: '#4c6573', accent: '#7cd0e0', offset: 760 },
    ];
    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i];
      const raw = (t * lane.speed + lane.offset) % 1260;
      const x = lane.dir > 0 ? raw - 54 : 1206 - raw;
      const bob = Math.sin(t * 2.5 + i * 2) * 1.1;
      const y = lane.y + bob;
      // Soft shadow
      ctx.fillStyle = 'rgba(6, 14, 24, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y + 6.5, 11, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Headlight beam
      const beamAlpha = 0.08 + nightFactor * 0.16;
      const beam = ctx.createLinearGradient(x + lane.dir * 9, y, x + lane.dir * 34, y);
      if (beam) {
        beam.addColorStop(0, rgba('#ffe4a8', beamAlpha));
        beam.addColorStop(1, 'rgba(255, 228, 168, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x + lane.dir * 9, y - 1.5);
        ctx.lineTo(x + lane.dir * 34, y - 5);
        ctx.lineTo(x + lane.dir * 34, y + 5);
        ctx.lineTo(x + lane.dir * 9, y + 1.5);
        ctx.closePath();
        ctx.fill();
      }
      // Hull
      ctx.fillStyle = '#18242e';
      ctx.fillRect(x - 10, y - 3.5, 20, 7);
      ctx.fillStyle = lane.color;
      ctx.fillRect(x - 9, y - 2.5, 18, 5);
      // Canopy
      ctx.fillStyle = '#1d3644';
      ctx.fillRect(x + (lane.dir > 0 ? -1 : -5), y - 2, 6, 4);
      // Tail glow
      ctx.fillStyle = lane.accent;
      ctx.fillRect(lane.dir > 0 ? x - 11 : x + 9, y - 1.5, 2, 3);
      // Headlight tip
      ctx.fillStyle = '#fff3c8';
      ctx.fillRect(lane.dir > 0 ? x + 8.5 : x - 10, y - 1.5, 1.5, 3);
    }
  }

  private drawAmbientEffects(ctx: CanvasRenderingContext2D, kind: typeof DISTRICT_THEMES[DistrictId]['ambientKind'], t: number, accent: string): void {
    ctx.save();
    if (kind === 'pollen' || kind === 'dust') {
      const count = 24;
      const color = kind === 'pollen' ? '#b7e6b2' : '#d8c2a0';
      for (let i = 0; i < count; i++) {
        const x = (i * 97 + t * (kind === 'pollen' ? 9 : 14) + Math.sin(t * 0.8 + i) * 14) % 1152;
        const y = (i * 61 + Math.cos(t * 0.65 + i * 1.3) * 18 + 800) % 800;
        const a = 0.22 + 0.16 * Math.sin(t * 1.7 + i);
        ctx.fillStyle = rgba(color, a);
        ctx.fillRect(x, y, 2, 2);
      }
    } else if (kind === 'sparks') {
      for (let i = 0; i < 18; i++) {
        const x = (i * 113 + t * 22 + Math.sin(t * 2 + i) * 9) % 1152;
        const y = (800 - ((i * 73 + t * 34) % 800));
        const a = 0.35 + 0.35 * Math.sin(t * 6 + i * 2.1);
        ctx.fillStyle = rgba(i % 2 === 0 ? '#ffb563' : '#ffe3a8', a);
        ctx.fillRect(x, y, 2, 2);
      }
    } else if (kind === 'lanterns') {
      for (let i = 0; i < 14; i++) {
        const x = (i * 149 + Math.sin(t * 0.5 + i) * 16 + 1152) % 1152;
        const y = (i * 89 + Math.cos(t * 0.4 + i) * 12 + 800) % 800;
        const a = 0.16 + 0.1 * Math.sin(t * 1.4 + i);
        ctx.fillStyle = rgba('#ffd280', a);
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'steam' || kind === 'mist') {
      const color = kind === 'steam' ? '#d4e2ea' : accent;
      for (let i = 0; i < 9; i++) {
        const x = (i * 167 + t * 11) % 1260 - 54;
        const y = 90 + (i * 77) % 640;
        const grad = ctx.createRadialGradient(x, y, 4, x, y, 52);
        if (grad) {
          grad.addColorStop(0, rgba(color, kind === 'steam' ? 0.065 : 0.05));
          grad.addColorStop(1, rgba(color, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, 52, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawDiscoveryBeacon(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, accent: string): void {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
    // Soft ground shadow
    ctx.fillStyle = 'rgba(6, 14, 22, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 4.5, 8.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pulsing holographic survey ring
    ctx.strokeStyle = rgba(accent, 0.35 + pulse * 0.4);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 7 + pulse * 5, 2.8 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Beacon base & pylon
    ctx.fillStyle = '#14202b';
    ctx.fillRect(x - 6, y - 4, 12, 8);
    ctx.fillStyle = '#496370';
    ctx.fillRect(x - 5, y - 3, 10, 6);
    ctx.fillStyle = '#1d2d39';
    ctx.fillRect(x - 2.5, y - 10, 5, 9);
    ctx.fillStyle = '#d6aa62';
    ctx.fillRect(x - 1.5, y - 9, 3, 7);
    // Glowing cap
    const glow = ctx.createRadialGradient(x, y - 11, 0.5, x, y - 11, 8 + pulse * 3);
    if (glow) {
      glow.addColorStop(0, rgba('#fff0b5', 0.85));
      glow.addColorStop(0.45, rgba(accent, 0.4));
      glow.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 11, 8 + pulse * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(x - 1.5, y - 12, 3, 3);
  }

  private drawNpc(ctx: CanvasRenderingContext2D, id: keyof typeof ANCHOR_NPCS, x: number, y: number, t: number): void {
    const jacket = id === 'elenar' ? '#d98f5a' : id === 'kael' ? '#6db4d4' : '#85be78';
    const trim = id === 'elenar' ? '#f5cf9e' : id === 'kael' ? '#cceeff' : '#d2ecc2';
    const hair = id === 'elenar' ? '#3d2a24' : id === 'kael' ? '#253240' : '#4a3d2e';
    const bob = Math.sin(t * 2.2 + x * 0.1) * 0.6;
    // Contact shadow
    ctx.fillStyle = 'rgba(6, 14, 22, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 6.5, 6.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs / boots
    ctx.fillStyle = '#18242e';
    ctx.fillRect(x - 4, y + 1, 8, 5);
    ctx.fillStyle = '#405461';
    ctx.fillRect(x - 3, y + 2, 2.2, 3.5);
    ctx.fillRect(x + 0.8, y + 2, 2.2, 3.5);
    // Torso / jacket
    ctx.fillStyle = '#131d28';
    ctx.fillRect(x - 5.2, y - 5.5 + bob, 10.4, 8);
    ctx.fillStyle = jacket;
    ctx.fillRect(x - 4.2, y - 4.5 + bob, 8.4, 6);
    ctx.fillStyle = trim;
    ctx.fillRect(x - 3.2, y - 4.5 + bob, 6.4, 1.4);
    ctx.fillStyle = shadeColor(jacket, -0.35);
    ctx.fillRect(x - 1, y - 2 + bob, 2, 3.5);
    // Head & rim light
    ctx.fillStyle = '#131d28';
    ctx.fillRect(x - 3.6, y - 10 + bob, 7.2, 5.4);
    ctx.fillStyle = '#d9b89c';
    ctx.fillRect(x - 2.6, y - 8.6 + bob, 5.2, 3.4);
    ctx.fillStyle = hair;
    ctx.fillRect(x - 3, y - 10.4 + bob, 6, 2.4);
    // Crisp nameplate pill
    const name = ANCHOR_NPCS[id].name;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(name).width + 8;
    const ny = y - 19 + bob;
    ctx.fillStyle = 'rgba(8, 17, 29, 0.82)';
    ctx.fillRect(x - w / 2, ny, w, 10);
    ctx.strokeStyle = rgba(jacket, 0.65);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x - w / 2 + 0.4, ny + 0.4, w - 0.8, 9.2);
    ctx.fillStyle = '#eef5ff';
    ctx.fillText(name, x, ny + 7.5);
  }

  private drawDistrictBackground(): void {
    const ctx = this.context;
    const theme = DISTRICT_THEMES[this.district];
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 1152, 800);
    ctx.fillStyle = theme.groundTint;
    ctx.fillRect(0, 0, 1152, 800);
    if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) return;
    for (const layer of this.map.layers.filter((item) => item.type === 'tilelayer')) {
      for (let i = 0; i < (layer.data?.length ?? 0); i++) {
        const gid = (layer.data?.[i] ?? 0) - 1;
        if (gid < 0) continue;
        ctx.drawImage(this.atlas, (gid % 37) * 16, Math.floor(gid / 37) * 16, 16, 16, (i % 72) * 16, Math.floor(i / 72) * 16, 16, 16);
      }
    }
    // Subtle district landing apron markings in Lower Port
    if (this.district === 'center') {
      ctx.save();
      ctx.strokeStyle = 'rgba(100, 244, 223, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(776, 518, 128, 86);
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = 'rgba(214, 170, 98, 0.42)';
      ctx.strokeRect(784, 526, 112, 70);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(100, 244, 223, 0.16)';
      ctx.beginPath();
      ctx.arc(840, 561, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.drawFacades();
    const plants = this.map.layers.find((layer) => layer.name === 'Native growth')?.objects ?? [];
    for (const plant of plants) {
      const species = plant.properties?.find((property) => property.name === 'species')?.value;
      const sprite = this.sprites.get(plant.width > 16 ? 'matureCanopy' : String(species));
      if (sprite?.complete && sprite.naturalWidth) {
        ctx.fillStyle = 'rgba(7, 15, 24, 0.28)';
        ctx.beginPath();
        ctx.ellipse(plant.x + plant.width * 0.55, plant.y + plant.height - 2, plant.width * 0.44, Math.max(3, plant.height * 0.16), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(sprite, plant.x, plant.y, plant.width, plant.height);
      }
    }
    const lamps = this.map.layers.find((layer) => layer.name === 'Street lighting')?.objects ?? [];
    const lamp = this.sprites.get('streetLamp');
    if (lamp?.complete && lamp.naturalWidth) for (const item of lamps) ctx.drawImage(lamp, item.x, item.y - 8, item.width, item.height + 8);
    // Subtle district atmospheric wash + upper-left morning horizon glow
    ctx.fillStyle = theme.atmosphereTint;
    ctx.fillRect(0, 0, 1152, 800);
    const horizon = ctx.createRadialGradient(140, 60, 20, 180, 120, 720);
    if (horizon) {
      horizon.addColorStop(0, theme.horizonGlow);
      horizon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = horizon;
      ctx.fillRect(0, 0, 1152, 800);
    }
  }

  private drawRoom(): void {
    const ctx = this.context;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const image = this.sprites.get(this.building?.art ?? (this.workshop ? 'workshop' : 'home'));
    if (image?.complete && image.naturalWidth) ctx.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
    else {
      const sx = this.canvas.width / 240, sy = this.canvas.height / 160;
      ctx.fillStyle = '#1f2d38'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.fillStyle = '#3d5159'; ctx.fillRect(8 * sx, 16 * sy, 224 * sx, 136 * sy);
      ctx.strokeStyle = '#2d3f47'; ctx.lineWidth = sx * .5;
      for (let x = 8; x < 232; x += 12) { ctx.beginPath(); ctx.moveTo(x * sx, 16 * sy); ctx.lineTo(x * sx, 152 * sy); ctx.stroke(); }
      for (let y = 16; y < 152; y += 12) { ctx.beginPath(); ctx.moveTo(8 * sx, y * sy); ctx.lineTo(232 * sx, y * sy); ctx.stroke(); }
      for (const [x, y, w, h] of (this.workshop ? [[15, 22, 108, 14], [61, 67, 78, 39]] : this.roomObstacles)) {
        ctx.fillStyle = '#141f29'; ctx.fillRect(x * sx, y * sy, w * sx, h * sy);
        ctx.fillStyle = '#627c85'; ctx.fillRect((x + 1) * sx, (y + 1) * sy, (w - 2) * sx, (h - 3) * sy);
      }
    }
    const scale = this.canvas.width / 240;
    // Soft ambient interior light wash & warm vignette
    const roomWash = ctx.createRadialGradient(this.canvas.width * 0.45, this.canvas.height * 0.25, 40, this.canvas.width * 0.5, this.canvas.height * 0.5, this.canvas.width * 0.72);
    if (roomWash) {
      roomWash.addColorStop(0, 'rgba(255, 224, 168, 0.08)');
      roomWash.addColorStop(0.65, 'rgba(12, 24, 38, 0)');
      roomWash.addColorStop(1, 'rgba(6, 12, 22, 0.28)');
      ctx.fillStyle = roomWash;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    if (this.inHome) {
      const decor = this.environment().decor;
      if (decor !== 'standard') {
        ctx.fillStyle = decor === 'amber' ? 'rgba(218, 162, 82, 0.14)' : 'rgba(66, 207, 182, 0.14)';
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
        const pool = ctx.createRadialGradient(163, 110, 2, 163, 110, 28);
        if (pool) {
          pool.addColorStop(0, 'rgba(255, 224, 138, 0.42)');
          pool.addColorStop(0.55, 'rgba(224, 175, 92, 0.18)');
          pool.addColorStop(1, 'rgba(224, 175, 92, 0)');
          ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(163, 110, 28, 0, Math.PI * 2); ctx.fill();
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
    if (this.workshop && Math.hypot(this.player.x - 100, this.player.y - 112) < 18) this.drawPrompt('E · Inspect assembly bench', this.player.x * scale, this.player.y * scale - 15 * scale, scale);
    if (this.inHome && Math.hypot(this.player.x - 201, this.player.y - 71) < 18) this.drawPrompt('E · Home terminal', this.player.x * scale, this.player.y * scale - 15 * scale, scale);
  }

  private drawPrompt(text: string, x: number, y: number, scale: number): void {
    const ctx = this.context;
    ctx.font = `bold ${9 * scale}px monospace`;
    ctx.textAlign = 'center';
    const width = ctx.measureText(text).width + 12 * scale;
    const height = 15 * scale;
    const left = Math.max(4, Math.min(this.canvas.width - width - 4, x - width / 2));
    const top = Math.max(4, y - 11 * scale);
    ctx.fillStyle = 'rgba(8, 18, 31, 0.9)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(left, top, width, height, 4 * scale);
    else ctx.rect(left, top, width, height);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 170, 98, 0.72)';
    ctx.lineWidth = Math.max(1, scale * 0.75);
    ctx.stroke();
    ctx.fillStyle = '#f5de9c';
    ctx.fillText(text, left + width / 2, top + 10.5 * scale);
  }

  private drawFacades(): void {
    const ctx = this.context;
    const theme = DISTRICT_THEMES[this.district];
    const locations = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects ?? [];
    for (const place of locations) {
      const floors = Number(place.properties?.find((property) => property.name === 'floors')?.value ?? 0);
      if (floors <= 0 || place.width < 28 || place.height < 28) continue;
      const px = place.x, py = place.y, pw = place.width, ph = place.height;
      const hash = (px * 13 + py * 7) | 0;
      const hasDoor = Boolean(place.properties?.some((p) => p.name === 'interior' && p.value));

      // Grounded upper-left morning sun drop shadow
      ctx.fillStyle = 'rgba(5, 11, 20, 0.44)';
      ctx.fillRect(px + 5, py + 6, pw - 2, ph - 1);

      // Base structural frame
      ctx.fillStyle = '#131d28';
      ctx.fillRect(px + 1, py + 2, pw - 2, ph - 3);

      // Main wall body + shaded right side plane for 2.5D volume
      ctx.fillStyle = theme.wall;
      ctx.fillRect(px + 2, py + 17, pw - 4, ph - 20);
      ctx.fillStyle = theme.wallShade;
      ctx.fillRect(px + pw - 9, py + 17, 7, ph - 20);

      // Roof slab + parapet bevel highlight
      ctx.fillStyle = theme.roof;
      ctx.fillRect(px + 2, py + 2, pw - 4, 15);
      ctx.fillStyle = theme.roofHighlight;
      ctx.fillRect(px + 3, py + 3, pw - 6, 2);
      ctx.fillStyle = '#1c2a35';
      ctx.fillRect(px + 2, py + 15, pw - 4, 2);

      // Rooftop service units / skylights
      for (let rx = px + 6; rx < px + pw - 14; rx += 16) {
        const unitKind = (rx + hash) % 3;
        if (unitKind === 0) {
          // Skylight hatch
          ctx.fillStyle = '#1a2c38'; ctx.fillRect(rx, py + 7, 11, 6);
          ctx.fillStyle = theme.windowCool; ctx.fillRect(rx + 1, py + 8, 9, 4);
          ctx.fillStyle = 'rgba(235, 252, 255, 0.45)'; ctx.fillRect(rx + 2, py + 8.5, 3, 1.5);
        } else {
          // HVAC / vent unit
          ctx.fillStyle = '#202e3a'; ctx.fillRect(rx, py + 7, 10, 6);
          ctx.fillStyle = '#536875'; ctx.fillRect(rx + 1, py + 8, 8, 4);
          ctx.fillStyle = '#1f2d38'; ctx.fillRect(rx + 2.5, py + 9, 5, 2);
        }
      }

      // District-specific rooftop & facade architecture signatures
      if (this.district === 'canopy') {
        ctx.fillStyle = '#4c7c4e'; ctx.fillRect(px + 4, py + 2, pw - 8, 3.5);
        ctx.fillStyle = '#88c982';
        for (let vx = px + 6; vx < px + pw - 8; vx += 11) ctx.fillRect(vx, py + 2.5, 5, 2);
        // Hanging moss vines along parapet
        ctx.fillStyle = '#3f6e49';
        for (let vx = px + 8; vx < px + pw - 10; vx += 14) ctx.fillRect(vx, py + 17, 2, 4 + ((vx + hash) % 5));
      } else if (this.district === 'north') {
        // Glass conservatory arch ribs
        ctx.strokeStyle = rgba(theme.roofHighlight, 0.7);
        ctx.lineWidth = 1;
        for (let ax = px + 10; ax < px + pw - 10; ax += 14) {
          ctx.beginPath(); ctx.moveTo(ax, py + 5); ctx.lineTo(ax, py + 15); ctx.stroke();
        }
      } else if (this.district === 'foundry' || this.district === 'cargo' || this.district === 'northfreight') {
        // Exhaust stack + safety hazard stripe
        ctx.fillStyle = '#1a2530'; ctx.fillRect(px + pw - 14, py + 2, 9, 11);
        ctx.fillStyle = theme.accent; ctx.fillRect(px + pw - 13, py + 4, 7, 2);
        ctx.fillStyle = '#e5a74e';
        for (let hx = px + 4; hx < px + pw - 16; hx += 6) ctx.fillRect(hx, py + 16, 3, 1.5);
      } else if (this.district === 'lantern') {
        // Hanging warm amber lantern garland across upper facade
        for (let lx = px + 6; lx < px + pw - 8; lx += 9) {
          ctx.fillStyle = '#2b201b'; ctx.fillRect(lx, py + 17, 1, 2);
          ctx.fillStyle = '#ffcb70'; ctx.fillRect(lx - 1, py + 19, 3, 3);
        }
      } else if (this.district === 'oldhab') {
        // Exposed vertical bulkhead ribs
        ctx.fillStyle = theme.wallShade;
        for (let rx = px + 12; rx < px + pw - 12; rx += 18) ctx.fillRect(rx, py + 17, 2, ph - 21);
      } else {
        // Port mooring beacon on roof corner
        ctx.fillStyle = '#1b2b36'; ctx.fillRect(px + pw - 9, py + 3, 5, 5);
        ctx.fillStyle = theme.accent; ctx.fillRect(px + pw - 7.5, py + 4.5, 2, 2);
      }

      // Floor ledge cornices & subtle highlights
      const step = Math.max(8, Math.floor((ph - 22) / floors));
      for (let floor = 0; floor <= floors; floor++) {
        const y = py + 17 + floor * step;
        if (y < py + ph - 2) {
          ctx.fillStyle = '#23333e'; ctx.fillRect(px + 2, y, pw - 4, 2);
          ctx.fillStyle = rgba(theme.roofHighlight, 0.55); ctx.fillRect(px + 3, y, pw - 6, 1);
        }
      }

      const sign = String(place.properties?.find((property) => property.name === 'sign')?.value ?? '');
      const top = py + 18;
      // Recessed glazing rows with warm/cool deterministic lighting
      for (let floor = 0; floor < floors; floor++) {
        const y = top + floor * step + (floor === floors - 1 && sign ? 9 : 3);
        if (y + 5 >= py + ph - 2) continue;
        for (let x = px + 6; x + 6 < px + pw - 8; x += 10) {
          const isLit = ((x * 3 + floor * 7 + hash) & 3) === 0;
          ctx.fillStyle = '#18242e'; ctx.fillRect(x - 1, y - 1, 7, 6);
          ctx.fillStyle = isLit ? theme.windowWarm : theme.windowCool;
          ctx.fillRect(x, y, 5, 4);
          ctx.fillStyle = isLit ? 'rgba(255, 244, 200, 0.55)' : 'rgba(210, 240, 248, 0.32)';
          ctx.fillRect(x, y, 4, 1);
          // Window sill
          ctx.fillStyle = '#20303a'; ctx.fillRect(x - 1, y + 4.5, 7, 1);
        }
      }

      // Recessed entrance door with canopy & warm interior threshold glow
      if (hasDoor && pw >= 34 && ph >= 34) {
        const dx = Math.round(px + pw / 2 - 5);
        const dy = py + ph - 11;
        ctx.fillStyle = rgba(theme.accent, 0.16);
        ctx.fillRect(dx - 3, dy + 8, 16, 4);
        ctx.fillStyle = '#111c26'; ctx.fillRect(dx - 1, dy - 1, 12, 10);
        ctx.fillStyle = '#2b3e4a'; ctx.fillRect(dx, dy, 10, 9);
        ctx.fillStyle = theme.windowWarm; ctx.fillRect(dx + 2, dy + 1, 6, 4);
        ctx.fillStyle = theme.trim; ctx.fillRect(dx - 2, dy - 2.5, 14, 2);
      }

      // Framed district signage plate
      if (sign) {
        const y = top + (floors - 1) * step + 1;
        ctx.fillStyle = '#121d27'; ctx.fillRect(px + 3, y - 1, pw - 6, 8.5);
        ctx.strokeStyle = rgba(theme.trim, 0.65); ctx.lineWidth = 0.7;
        ctx.strokeRect(px + 3.35, y - 0.65, pw - 6.7, 7.8);
        ctx.fillStyle = '#f2cc80'; ctx.font = 'bold 5.5px monospace'; ctx.textAlign = 'center';
        ctx.fillText(sign.toUpperCase(), px + pw / 2, y + 4.8, pw - 10);
      }

      // Left-edge vertical accent pilaster
      ctx.fillStyle = theme.accent;
      ctx.fillRect(px + 2, py + 19, 2, Math.max(2, ph - 23));
    }
  }

  private drawPlayer(x: number, y: number, scale: number): void {
    const ctx = this.context;
    const moving = Math.hypot(x - this.lastPlayer.x, y - this.lastPlayer.y) > scale * 0.5;
    if (moving) this.stepPhase = (this.stepPhase + 1) % 4;
    this.lastPlayer = { x, y };
    const stride = this.stepPhase === 1 ? 0.9 * scale : this.stepPhase === 3 ? -0.9 * scale : 0;
    const bob = this.stepPhase === 1 || this.stepPhase === 3 ? -0.5 * scale : 0;

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(6, 14, 22, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 0.6 * scale, y + 4.8 * scale, 4.6 * scale, 1.9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots / legs with stride
    ctx.fillStyle = '#141e28';
    ctx.fillRect(x - 3 * scale, y + 1.5 * scale, 2.3 * scale, 3.2 * scale + stride);
    ctx.fillRect(x + 0.7 * scale, y + 1.5 * scale, 2.3 * scale, 3.2 * scale - stride);
    ctx.fillStyle = '#4e6775';
    ctx.fillRect(x - 2.6 * scale, y + 1.8 * scale, 1.6 * scale, 2.3 * scale + stride);
    ctx.fillRect(x + 1 * scale, y + 1.8 * scale, 1.6 * scale, 2.3 * scale - stride);

    // Backpack / gear trim
    ctx.fillStyle = '#2d414d';
    ctx.fillRect(x - 4.2 * scale, y - 3.6 * scale + bob, 8.4 * scale, 4.8 * scale);

    // Jacket silhouette + Industrial Dawn amber/teal accents
    ctx.fillStyle = '#131d28';
    ctx.fillRect(x - 3.6 * scale, y - 4.6 * scale + bob, 7.2 * scale, 6.8 * scale);
    ctx.fillStyle = '#d6aa62';
    ctx.fillRect(x - 2.9 * scale, y - 3.9 * scale + bob, 5.8 * scale, 5.4 * scale);
    ctx.fillStyle = '#f5d799';
    ctx.fillRect(x - 2.9 * scale, y - 3.9 * scale + bob, 5.8 * scale, 1.3 * scale);
    ctx.fillStyle = '#384c57';
    ctx.fillRect(x - 2.9 * scale, y + 0.2 * scale + bob, 5.8 * scale, 1.1 * scale);

    // Helmet & bright teal visor
    ctx.fillStyle = '#131d28';
    ctx.fillRect(x - 2.6 * scale, y - 7.3 * scale + bob, 5.2 * scale, 3.8 * scale);
    ctx.fillStyle = '#4f6d78';
    ctx.fillRect(x - 2 * scale, y - 6.8 * scale + bob, 4 * scale, 2.8 * scale);
    ctx.fillStyle = '#64f4df';
    ctx.fillRect(x - 1.6 * scale, y - 5.9 * scale + bob, 3.2 * scale, 1.5 * scale);
    ctx.fillStyle = '#e5fffb';
    ctx.fillRect(x - 1.3 * scale, y - 5.9 * scale + bob, 1.2 * scale, 0.7 * scale);
  }
}
