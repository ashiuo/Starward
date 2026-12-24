import type { AnchorProgress } from '../scripts/types';
import { anchorEnvironment, anchorNpcPositions, ANCHOR_NPCS } from '../scripts/anchorLife';

interface TileLayer { name: string; type: string; data?: number[]; objects?: AnchorObject[] }
interface AnchorObject { name: string; type: string; x: number; y: number; width: number; height: number; properties?: Array<{ name: string; value: unknown }> }
interface AnchorMap { width: number; height: number; tilewidth: number; tileheight: number; layers: TileLayer[] }

const DISTRICTS = [
  ['canopy', 'Canopy Gardens'], ['north', 'Glass Garden'], ['northfreight', 'North Freight'],
  ['lantern', 'Lantern Quarter'], ['center', 'Lower Port'], ['foundry', 'Foundry District'],
  ['oldhab', 'Old Habitats'], ['south', 'South Port'], ['cargo', 'Cargo Terminal'],
] as const;
type DistrictId = typeof DISTRICTS[number][0];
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
    this.context.clearRect(0, 0, 1152, 800);
    this.context.drawImage(this.districtBackground, 0, 0);
    if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) {
      this.context.fillStyle = '#c5dce8'; this.context.font = '20px monospace'; this.context.textAlign = 'center';
      this.context.fillText(this.mapLoadFailed ? 'District unavailable · tap to retry' : 'Loading district…', 576, 400);
      return;
    }
    const env = this.environment(), weather = anchorEnvironment(env.time);
    const ship = this.sprites.get(this.district === 'center' ? 'pilot' : 'courier');
    if (ship?.complete && ship.naturalWidth) {
      const phase = (this.ambientLast % 28000) / 28000;
      const lift = Math.sin(phase * Math.PI) * 55;
      const x = 840 + Math.sin(phase * Math.PI * 2) * 85, y = 565;
      this.context.fillStyle = '#14202c70'; this.context.beginPath();
      this.context.ellipse(x, y + 6, 18, 5, 0, 0, Math.PI * 2); this.context.fill();
      this.context.drawImage(ship, x - 22, y - 24 - lift, 44, 25);
    }
    if (weather.daylight < 0.85) {
      this.context.fillStyle = `rgba(18,30,74,${(1 - weather.daylight) * 0.48})`;
      this.context.fillRect(0, 0, 1152, 800);
    }
    if (weather.rain) {
      this.context.strokeStyle = '#8fc5d47a'; this.context.lineWidth = 1;
      const phase = Math.floor(env.time / 500) % 16;
      for (let i = 0; i < 95; i++) { const x = (i * 137 + phase * 3) % 1152, y = (i * 83 + phase * 7) % 800;
        this.context.beginPath(); this.context.moveTo(x, y); this.context.lineTo(x - 3, y + 7); this.context.stroke(); }
    }
    const discovery = this.discoveryPoint();
    if (discovery) {
      this.context.fillStyle = '#26353c'; this.context.fillRect(discovery.x - 6, discovery.y - 5, 12, 10);
      this.context.fillStyle = '#e2b76b'; this.context.fillRect(discovery.x - 3, discovery.y - 7, 6, 8);
      this.context.fillStyle = '#f6d993'; this.context.fillRect(discovery.x - 1, discovery.y - 10, 2, 3);
    }
    for (const npc of anchorNpcPositions(env.time).filter((person) => person.district === this.district)) {
      this.context.fillStyle = '#18252c'; this.context.fillRect(npc.x - 5, npc.y - 7, 10, 12);
      this.context.fillStyle = npc.id === 'elenar' ? '#e6a36c' : npc.id === 'kael' ? '#8ac6df' : '#a3cf85';
      this.context.fillRect(npc.x - 3, npc.y - 5, 6, 8);
      this.context.fillStyle = '#e3e9dc'; this.context.font = 'bold 8px monospace'; this.context.textAlign = 'center';
      this.context.fillText(ANCHOR_NPCS[npc.id].name, npc.x, npc.y - 10);
    }
    this.drawPlayer(this.player.x, this.player.y, 1.7);
    const nearbyNpc = anchorNpcPositions(env.time).find((person) => person.district === this.district && Math.hypot(person.x - this.player.x, person.y - this.player.y) < 22);
    const nearbyPlace = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects?.find((place) =>
      place.properties?.some((p) => p.name === 'interior' && p.value) && Math.hypot(this.player.x - place.x - place.width / 2, this.player.y - place.y - place.height - 8) < 30);
    const prompt = nearbyNpc ? `E · Talk to ${ANCHOR_NPCS[nearbyNpc.id].name}` : discovery && Math.hypot(discovery.x - this.player.x, discovery.y - this.player.y) < 20 ? 'E · Inspect marker' : nearbyPlace ? 'E · Enter building' : '';
    if (prompt) this.drawPrompt(prompt, this.player.x, this.player.y - 16, 1);
  }

  private drawDistrictBackground(): void {
    const ctx = this.context;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 1152, 800);
    ctx.fillStyle = '#10251f'; ctx.fillRect(0, 0, 1152, 800);
    if (!this.map || !this.atlas.complete || !this.atlas.naturalWidth) return;
    for (const layer of this.map.layers.filter((item) => item.type === 'tilelayer')) {
      for (let i = 0; i < (layer.data?.length ?? 0); i++) {
        const gid = (layer.data?.[i] ?? 0) - 1;
        if (gid < 0) continue;
        ctx.drawImage(this.atlas, (gid % 37) * 16, Math.floor(gid / 37) * 16, 16, 16, (i % 72) * 16, Math.floor(i / 72) * 16, 16, 16);
      }
    }
    this.drawFacades();
    const plants = this.map.layers.find((layer) => layer.name === 'Native growth')?.objects ?? [];
    for (const plant of plants) {
      const species = plant.properties?.find((property) => property.name === 'species')?.value;
      const sprite = this.sprites.get(plant.width > 16 ? 'matureCanopy' : String(species));
      if (sprite?.complete && sprite.naturalWidth) ctx.drawImage(sprite, plant.x, plant.y, plant.width, plant.height);
    }
    const lamps = this.map.layers.find((layer) => layer.name === 'Street lighting')?.objects ?? [];
    const lamp = this.sprites.get('streetLamp');
    if (lamp?.complete && lamp.naturalWidth) for (const item of lamps) ctx.drawImage(lamp, item.x, item.y - 8, item.width, item.height + 8);
  }

  private drawRoom(): void {
    const ctx = this.context;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const image = this.sprites.get(this.building?.art ?? (this.workshop ? 'workshop' : 'home'));
    if (image?.complete && image.naturalWidth) ctx.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
    else {
      const sx = this.canvas.width / 240, sy = this.canvas.height / 160;
      ctx.fillStyle = '#26343e'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.fillStyle = '#43585e'; ctx.fillRect(8 * sx, 16 * sy, 224 * sx, 136 * sy);
      ctx.strokeStyle = '#34474d'; ctx.lineWidth = sx * .5;
      for (let x = 8; x < 232; x += 12) { ctx.beginPath(); ctx.moveTo(x * sx, 16 * sy); ctx.lineTo(x * sx, 152 * sy); ctx.stroke(); }
      for (let y = 16; y < 152; y += 12) { ctx.beginPath(); ctx.moveTo(8 * sx, y * sy); ctx.lineTo(232 * sx, y * sy); ctx.stroke(); }
      for (const [x, y, w, h] of (this.workshop ? [[15, 22, 108, 14], [61, 67, 78, 39]] : this.roomObstacles)) {
        ctx.fillStyle = '#19242d'; ctx.fillRect(x * sx, y * sy, w * sx, h * sy);
        ctx.fillStyle = '#668089'; ctx.fillRect((x + 1) * sx, (y + 1) * sy, (w - 2) * sx, (h - 3) * sy);
      }
    }
    const scale = this.canvas.width / 240;
    if (this.inHome) {
      const decor = this.environment().decor;
      if (decor !== 'standard') {
        ctx.fillStyle = decor === 'amber' ? '#d5a15224' : '#42cfb624'; ctx.fillRect(8 * scale, 17 * scale, 224 * scale, 130 * scale);
      }
      const furniture = this.environment().furniture;
      ctx.save(); ctx.scale(scale, scale);
      if (furniture === 'plant') {
        ctx.fillStyle = '#19242d'; ctx.fillRect(158, 110, 15, 13);
        ctx.fillStyle = '#a67550'; ctx.fillRect(160, 113, 11, 8);
        ctx.fillStyle = '#36794e'; ctx.fillRect(163, 101, 5, 14); ctx.fillRect(157, 104, 7, 7); ctx.fillRect(168, 102, 7, 7);
        ctx.fillStyle = '#8ac879'; ctx.fillRect(160, 103, 4, 3); ctx.fillRect(166, 99, 4, 5);
      } else if (furniture === 'lamp') {
        ctx.fillStyle = '#e0af5c44'; ctx.fillRect(150, 99, 31, 26);
        ctx.fillStyle = '#19242d'; ctx.fillRect(161, 101, 4, 19); ctx.fillRect(157, 119, 13, 3);
        ctx.fillStyle = '#edbd69'; ctx.fillRect(156, 99, 14, 6); ctx.fillStyle = '#fff0a8'; ctx.fillRect(158, 104, 10, 2);
      } else if (furniture === 'rug') {
        ctx.fillStyle = '#19242d'; ctx.fillRect(145, 106, 39, 24);
        ctx.fillStyle = '#417e80'; ctx.fillRect(147, 108, 35, 20);
        ctx.fillStyle = '#b6a26b'; ctx.fillRect(150, 111, 29, 2); ctx.fillRect(150, 123, 29, 2);
      }
      ctx.restore();
    }
    this.drawPlayer(this.player.x * scale, this.player.y * scale, scale);
    if (this.workshop && Math.hypot(this.player.x - 100, this.player.y - 112) < 18) this.drawPrompt('E · Inspect assembly bench', this.player.x * scale, this.player.y * scale - 14 * scale, scale);
    if (this.inHome && Math.hypot(this.player.x - 201, this.player.y - 71) < 18) this.drawPrompt('E · Home terminal', this.player.x * scale, this.player.y * scale - 14 * scale, scale);
  }

  private drawPrompt(text: string, x: number, y: number, scale: number): void {
    const ctx = this.context;
    ctx.font = `bold ${9 * scale}px monospace`; ctx.textAlign = 'center';
    const width = ctx.measureText(text).width + 8 * scale;
    const left = Math.max(0, Math.min(this.canvas.width - width, x - width / 2));
    ctx.fillStyle = '#10202bec'; ctx.fillRect(left, y - 10 * scale, width, 14 * scale);
    ctx.fillStyle = '#e8d69a'; ctx.fillText(text, left + width / 2, y);
  }

  private drawFacades(): void {
    const ctx = this.context;
    const palettes: Record<DistrictId, [string, string, string]> = {
      canopy: ['#486951', '#344d42', '#86aa75'], north: ['#486a79', '#314e5e', '#90c3c3'],
      northfreight: ['#59616c', '#39444d', '#d2a061'], lantern: ['#745849', '#493e38', '#e2a657'],
      center: ['#526b71', '#354952', '#65a6a5'], foundry: ['#615756', '#423b3c', '#d78850'],
      oldhab: ['#685d64', '#48404a', '#b49986'], south: ['#52676d', '#344750', '#79aeb9'],
      cargo: ['#565e67', '#343e49', '#d8ad62'],
    };
    const [wall, roof, accent] = palettes[this.district];
    const locations = this.map?.layers.find((layer) => layer.name === 'Story locations')?.objects ?? [];
    for (const place of locations) {
      const floors = Number(place.properties?.find((property) => property.name === 'floors')?.value ?? 0);
      if (floors <= 0 || place.width < 28 || place.height < 28) continue;
      ctx.fillStyle = '#26353f'; ctx.fillRect(place.x + 1, place.y + 2, place.width - 2, place.height - 3);
      ctx.fillStyle = wall; ctx.fillRect(place.x + 2, place.y + 17, place.width - 4, place.height - 20);
      ctx.fillStyle = roof; ctx.fillRect(place.x + 2, place.y + 2, place.width - 4, 14);
      ctx.fillStyle = '#718185'; ctx.fillRect(place.x + 3, place.y + 3, place.width - 6, 2);
      for (let x = place.x + 6; x < place.x + place.width - 10; x += 15) {
        ctx.fillStyle = '#263b47'; ctx.fillRect(x, place.y + 7, 11, 7);
        ctx.fillStyle = '#4e707a'; ctx.fillRect(x + 1, place.y + 8, 9, 5);
        ctx.fillStyle = '#78939a'; ctx.fillRect(x + 2, place.y + 9, 3, 1);
      }
      if (this.district === 'canopy') {
        ctx.fillStyle = '#648b55'; ctx.fillRect(place.x + 4, place.y + 2, place.width - 8, 3);
      } else if (this.district === 'foundry' || this.district === 'cargo' || this.district === 'northfreight') {
        ctx.fillStyle = '#26353f'; ctx.fillRect(place.x + place.width - 13, place.y + 2, 9, 10);
        ctx.fillStyle = accent; ctx.fillRect(place.x + place.width - 12, place.y + 4, 7, 2);
      }
      const step = Math.max(8, Math.floor((place.height - 22) / floors));
      for (let floor = 0; floor <= floors; floor++) {
        const y = place.y + 17 + floor * step;
        if (y < place.y + place.height - 2) { ctx.fillStyle = '#33464f'; ctx.fillRect(place.x + 2, y, place.width - 4, 2); ctx.fillStyle = '#718084'; ctx.fillRect(place.x + 3, y, place.width - 6, 1); }
      }
      const sign = String(place.properties?.find((property) => property.name === 'sign')?.value ?? '');
      const top = place.y + 18;
      for (let floor = 0; floor < floors; floor++) {
        const y = top + floor * step + (floor === floors - 1 && sign ? 9 : 3);
        if (y + 4 >= place.y + place.height - 2) continue;
        for (let x = place.x + 5; x + 5 < place.x + place.width - 3; x += 10) {
          ctx.fillStyle = '#27383f'; ctx.fillRect(x - 1, y - 1, 7, 6);
          ctx.fillStyle = (x + floor) % 3 ? '#4e7986' : '#b38b53'; ctx.fillRect(x, y, 5, 4);
          ctx.fillStyle = '#8cabb0'; ctx.fillRect(x, y, 4, 1);
        }
      }
      if (sign) { const y = top + (floors - 1) * step + 1; ctx.fillStyle = '#24343a'; ctx.fillRect(place.x + 2, y - 1, place.width - 4, 8); ctx.fillStyle = '#d6aa62'; ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center'; ctx.fillText(sign.toUpperCase(), place.x + place.width / 2, y + 4, place.width - 8); }
      ctx.fillStyle = accent; ctx.fillRect(place.x + 2, place.y + 19, 2, Math.max(2, place.height - 23));
    }
  }

  private drawPlayer(x: number, y: number, scale: number): void {
    const ctx = this.context;
    if (Math.hypot(x - this.lastPlayer.x, y - this.lastPlayer.y) > scale * 0.5) this.stepPhase = (this.stepPhase + 1) % 4;
    this.lastPlayer = { x, y };
    ctx.fillStyle = '#18252c'; ctx.fillRect(x - 4 * scale, y - 5 * scale, 8 * scale, 9 * scale);
    ctx.fillStyle = '#d6aa62'; ctx.fillRect(x - 3 * scale, y - 4 * scale, 6 * scale, 6 * scale);
    ctx.fillStyle = '#59c7bc'; ctx.fillRect(x - 2 * scale, y - 6 * scale, 4 * scale, 3 * scale);
    const stride = this.stepPhase === 1 ? scale : 0;
    ctx.fillStyle = '#526773'; ctx.fillRect(x - 3 * scale, y + 2 * scale, 2 * scale, 3 * scale + stride); ctx.fillRect(x + scale, y + 2 * scale, 2 * scale, 3 * scale - stride);
  }
}
