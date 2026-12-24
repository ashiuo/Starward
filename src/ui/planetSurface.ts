import { hashSeed, mulberry32 } from '../scripts/rng';
import type { SystemPoi } from '../scripts/types';

export interface SurfaceSite { id: string; x: number; y: number; kind: 'deposit' | 'outpost' }
const W = 240, H = 135;

export function surfaceSites(poi: SystemPoi, seed: number, nodeId = 0): SurfaceSite[] {
  const random = mulberry32(hashSeed(`${seed}:${nodeId}:${poi.id}:surface-sites`));
  const slots = [{ x: 70, y: 36 }, { x: 150, y: 29 }, { x: 190, y: 87 }, { x: 104, y: 105 }, { x: 42, y: 74 }];
  const sites: SurfaceSite[] = (poi.deposits ?? []).map((deposit, index) => {
    const slot = slots[index % slots.length];
    return { id: deposit.id, kind: 'deposit', x: slot.x + Math.floor(random() * 9) - 4, y: slot.y + Math.floor(random() * 7) - 3 };
  });
  if (poi.kind === 'planet' && !poi.subtitle.includes('Gas Giant')) sites.push({ id: 'outpost', kind: 'outpost', x: 173, y: 55 });
  return sites;
}

const PALETTES = {
  green: ['#253f38', '#325440', '#44664c', '#577653', '#71845c', '#94a36e'],
  ice: ['#283c52', '#395570', '#52748a', '#7498aa', '#9ebdca', '#c5dbe0'],
  ocean: ['#142f4e', '#19465d', '#22647a', '#368495', '#649e9e', '#94b2a4'],
  rock: ['#382b35', '#503b40', '#68504a', '#836458', '#a28065', '#b89a76'],
  gas: ['#42334e', '#594665', '#755775', '#936f86', '#b58e99', '#d0aba7'],
};

export class PlanetSurfaceScene {
  private ctx: CanvasRenderingContext2D;
  private terrain = document.createElement('canvas');
  private sites: SurfaceSite[] = [];
  private player = { x: 28, y: 111 };
  private target: { x: number; y: number } | null = null;
  private keys = new Set<string>();
  private frame = 0;
  private last = 0;
  private near = '';
  private dirty = true;
  constructor(private canvas: HTMLCanvasElement, poi: SystemPoi, seed: number, private onNear: (id: string) => void, nodeId = 0,
    saved?: { x: number; y: number }, private onPosition: (position: { x: number; y: number }) => void = () => {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas rendering unavailable');
    this.ctx = ctx;
    if (saved) this.player = { x: Math.max(3, Math.min(W - 3, saved.x)), y: Math.max(3, Math.min(H - 3, saved.y)) };
    canvas.width = W * 4; canvas.height = H * 4; canvas.tabIndex = 0;
    this.makeTerrain(poi, seed, nodeId);
    canvas.addEventListener('click', this.click);
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    window.addEventListener('blur', this.blur);
    this.frame = requestAnimationFrame(this.tick);
  }
  setSites(sites: SurfaceSite[]): void { this.sites = sites; this.dirty = true; }
  goTo(id: string): void { const site = this.sites.find((s) => s.id === id); if (site) this.target = { x: site.x, y: site.y }; }
  isNear(id: string): boolean { return this.near === id; }
  destroy(): void {
    cancelAnimationFrame(this.frame); this.canvas.removeEventListener('click', this.click);
    window.removeEventListener('keydown', this.keyDown); window.removeEventListener('keyup', this.keyUp); window.removeEventListener('blur', this.blur);
  }
  private readonly click = (event: MouseEvent): void => {
    const r = this.canvas.getBoundingClientRect();
    this.target = { x: Math.max(3, Math.min(W - 3, (event.clientX - r.left) / r.width * W)), y: Math.max(3, Math.min(H - 3, (event.clientY - r.top) / r.height * H)) };
    this.canvas.focus();
  };
  private readonly keyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [role="dialog"] *')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
    event.preventDefault(); this.keys.add(key); this.target = null;
  };
  private readonly keyUp = (event: KeyboardEvent): void => { this.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key); };
  private readonly blur = (): void => { this.keys.clear(); this.target = null; };
  private readonly tick = (time: number): void => {
    const dt = this.last ? Math.min(0.25, (time - this.last) / 1000) : 0; this.last = time;
    const held = (...keys: string[]) => keys.some((key) => this.keys.has(key)) ? 1 : 0;
    let dx = held('d', 'ArrowRight') - held('a', 'ArrowLeft'), dy = held('s', 'ArrowDown') - held('w', 'ArrowUp');
    if (!dx && !dy && this.target) {
      dx = this.target.x - this.player.x; dy = this.target.y - this.player.y;
      if (Math.hypot(dx, dy) < 1.2) { this.target = null; dx = 0; dy = 0; }
    }
    const n = Math.hypot(dx, dy) || 1, step = Math.min(28 * dt, this.target ? n : Infinity);
    if (dx || dy) this.dirty = true;
    this.player.x = Math.max(3, Math.min(W - 3, this.player.x + dx / n * step));
    this.player.y = Math.max(3, Math.min(H - 3, this.player.y + dy / n * step));
    if (dx || dy) this.onPosition({ ...this.player });
    const near = this.sites.find((site) => Math.hypot(site.x - this.player.x, site.y - this.player.y) < 9)?.id ?? '';
    if (near !== this.near) { this.near = near; this.dirty = true; this.onNear(near); }
    if (this.dirty) { this.draw(); this.dirty = false; }
    this.frame = requestAnimationFrame(this.tick);
  };
  private makeTerrain(poi: SystemPoi, seed: number, nodeId: number): void {
    const random = mulberry32(hashSeed(`${seed}:${nodeId}:${poi.id}:terrain`));
    const name = poi.subtitle.toLowerCase();
    const palette = name.includes('gas') ? PALETTES.gas : name.includes('cryo') || name.includes('ice') ? PALETTES.ice : name.includes('ocean') ? PALETTES.ocean : name.includes('verdant') || name.includes('temperate') ? PALETTES.green : PALETTES.rock;
    this.terrain.width = W; this.terrain.height = H;
    const ctx = this.terrain.getContext('2d')!;
    const noiseLayer = (scale: number) => {
      const grid = Array.from({ length: Math.ceil(H / scale) + 2 }, () => Array.from({ length: Math.ceil(W / scale) + 2 }, random));
      return (x: number, y: number) => {
      const gx = x / scale, gy = y / scale, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
      return (grid[iy][ix] * (1 - fx) + grid[iy][ix + 1] * fx) * (1 - fy) + (grid[iy + 1][ix] * (1 - fx) + grid[iy + 1][ix + 1] * fx) * fy;
      };
    };
    const broad = noiseLayer(34), detail = noiseLayer(11), fine = noiseLayer(4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const elevation = broad(x, y) * 0.65 + detail(x, y) * 0.27 + fine(x, y) * 0.08;
      const level = Math.max(0, Math.min(5, Math.floor(elevation * 7)));
      ctx.fillStyle = palette[level]; ctx.fillRect(x, y, 1, 1);
    }
    const ocean = palette === PALETTES.ocean, green = palette === PALETTES.green;
    for (let i = 0; i < 85; i++) {
      const x = Math.floor(random() * (W - 8)), y = Math.floor(random() * (H - 8));
      if (ocean && broad(x, y) < 0.55) {
        ctx.fillStyle = palette[3]; ctx.fillRect(x, y, 4, 1); ctx.fillRect(x + 5, y + 1, 2, 1);
      } else if (green) {
        ctx.fillStyle = palette[0]; ctx.fillRect(x + 1, y + 3, 5, 2);
        ctx.fillStyle = palette[2]; ctx.fillRect(x + 2, y, 2, 4); ctx.fillRect(x, y + 1, 6, 2);
        ctx.fillStyle = palette[5]; ctx.fillRect(x + 1, y + 1, 2, 1);
      } else {
        ctx.fillStyle = palette[0]; ctx.fillRect(x + 1, y + 2, 5, 2);
        ctx.fillStyle = palette[3]; ctx.fillRect(x, y + 1, 5, 2); ctx.fillRect(x + 1, y, 3, 2);
        ctx.fillStyle = palette[5]; ctx.fillRect(x + 1, y, 2, 1);
      }
    }
    ctx.fillStyle = '#182b35'; ctx.fillRect(17, 103, 21, 13);
    ctx.fillStyle = '#8199a0'; ctx.fillRect(19, 104, 17, 9);
    ctx.fillStyle = '#57d3c1'; ctx.fillRect(21, 105, 7, 3);
    ctx.fillStyle = '#b48c56'; ctx.fillRect(18, 114, 5, 2); ctx.fillRect(32, 114, 5, 2);
  }
  private draw(): void {
    const ctx = this.ctx; ctx.imageSmoothingEnabled = false; ctx.setTransform(4, 0, 0, 4, 0, 0);
    ctx.drawImage(this.terrain, 0, 0);
    for (const site of this.sites) {
      const { x, y } = site;
      if (site.kind === 'outpost') {
        ctx.fillStyle = '#192a33'; ctx.fillRect(x - 7, y - 5, 14, 10);
        ctx.fillStyle = '#718d99'; ctx.fillRect(x - 6, y - 4, 12, 7);
        ctx.fillStyle = '#62e1cf'; ctx.fillRect(x - 4, y - 3, 8, 2);
        ctx.fillStyle = '#334856'; ctx.fillRect(x - 2, y + 1, 4, 4);
      } else {
        ctx.fillStyle = '#243340'; ctx.fillRect(x - 6, y + 1, 12, 4);
        ctx.fillStyle = '#b98b54'; ctx.fillRect(x - 4, y - 3, 3, 6); ctx.fillRect(x, y - 6, 3, 9); ctx.fillRect(x + 3, y - 1, 3, 4);
        ctx.fillStyle = '#f1cf8c'; ctx.fillRect(x + 1, y - 5, 1, 5); ctx.fillRect(x - 3, y - 2, 1, 3);
      }
      if (this.near === site.id) { ctx.strokeStyle = '#fff0aa'; ctx.strokeRect(x - 7, y - 7, 14, 13); }
    }
    const { x, y } = this.player;
    ctx.fillStyle = '#15212b'; ctx.fillRect(x - 3, y - 4, 6, 8);
    ctx.fillStyle = '#d6aa62'; ctx.fillRect(x - 2, y - 3, 4, 5);
    ctx.fillStyle = '#62e1cf'; ctx.fillRect(x - 2, y - 5, 4, 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
