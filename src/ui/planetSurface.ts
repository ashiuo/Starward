import { hashSeed, mulberry32 } from '../scripts/rng';
import type { SystemPoi } from '../scripts/types';
import { SURFACE_VIEW, SURFACE_WORLD, clampSurface as clamp, surfaceCamera, surfaceStick } from '../scripts/surfaceWorld';
import { BIOME_THEMES, type BiomeTheme, classifyPlanetBiome, hexToRgb, rgba } from './artTheme';

export interface SurfaceSite { id: string; x: number; y: number; kind: 'deposit' | 'outpost'; rig?: boolean }
const W = SURFACE_VIEW.width, H = SURFACE_VIEW.height;
const WORLD_W = SURFACE_WORLD.width, WORLD_H = SURFACE_WORLD.height;

export function surfaceSites(poi: SystemPoi, seed: number, nodeId = 0): SurfaceSite[] {
  const random = mulberry32(hashSeed(`${seed}:${nodeId}:${poi.id}:surface-sites`));
  const slots = [{ x: 70, y: 36 }, { x: 330, y: 78 }, { x: 584, y: 260 }, { x: 280, y: 345 }, { x: 620, y: 110 }];
  const sites: SurfaceSite[] = (poi.deposits ?? []).map((deposit, index) => {
    const slot = slots[index % slots.length];
    return { id: deposit.id, kind: 'deposit', x: slot.x + Math.floor(random() * 9) - 4, y: slot.y + Math.floor(random() * 7) - 3 };
  });
  if (poi.kind === 'planet' && !poi.subtitle.includes('Gas Giant')) sites.push({ id: 'outpost', kind: 'outpost', x: 173, y: 55 });
  return sites;
}

export class PlanetSurfaceScene {
  private ctx: CanvasRenderingContext2D;
  private terrain = document.createElement('canvas');
  private biome: BiomeTheme;
  private sites: SurfaceSite[] = [];
  private player = { x: 28, y: 111 };
  private camera = { x: 0, y: 0 };
  private stick = { x: 0, y: 0 };
  private pointerId: number | null = null;
  private facing = { x: 0, y: 1 };
  private stride = 0;
  private target: { x: number; y: number } | null = null;
  private keys = new Set<string>();
  private frame = 0;
  private last = 0;
  private ambientTime = 0;
  private lastAmbientDraw = 0;
  private reducedMotion = false;
  private near = '';
  private dirty = true;

  constructor(private canvas: HTMLCanvasElement, poi: SystemPoi, seed: number, private onNear: (id: string) => void, nodeId = 0,
    saved?: { x: number; y: number }, private onPosition: (position: { x: number; y: number }) => void = () => {},
    private pad?: HTMLElement | null) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas rendering unavailable');
    this.ctx = ctx;
    this.biome = BIOME_THEMES[classifyPlanetBiome(poi.subtitle)];
    this.reducedMotion = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    if (saved) this.player = { x: clamp(saved.x, 3, WORLD_W - 3), y: clamp(saved.y, 3, WORLD_H - 3) };
    this.camera = surfaceCamera(this.player);
    canvas.width = W * 4; canvas.height = H * 4; canvas.tabIndex = 0;
    this.makeTerrain(poi, seed, nodeId);
    canvas.addEventListener('click', this.click);
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    window.addEventListener('blur', this.blur);
    pad?.addEventListener('pointerdown', this.padDown);
    pad?.addEventListener('pointermove', this.padMove);
    pad?.addEventListener('pointerup', this.padEnd);
    pad?.addEventListener('pointercancel', this.padEnd);
    pad?.addEventListener('lostpointercapture', this.padEnd);
    this.frame = requestAnimationFrame(this.tick);
  }

  setSites(sites: SurfaceSite[]): void { this.sites = sites; this.dirty = true; }
  goTo(id: string): void { const site = this.sites.find((s) => s.id === id); if (site) this.target = { x: site.x, y: site.y }; }
  isNear(id: string): boolean { return this.near === id; }

  destroy(): void {
    cancelAnimationFrame(this.frame); this.canvas.removeEventListener('click', this.click);
    window.removeEventListener('keydown', this.keyDown); window.removeEventListener('keyup', this.keyUp); window.removeEventListener('blur', this.blur);
    this.pad?.removeEventListener('pointerdown', this.padDown); this.pad?.removeEventListener('pointermove', this.padMove);
    this.pad?.removeEventListener('pointerup', this.padEnd); this.pad?.removeEventListener('pointercancel', this.padEnd);
    this.pad?.removeEventListener('lostpointercapture', this.padEnd); this.resetPad();
  }

  private updatePad(event: PointerEvent): void {
    if (!this.pad) return;
    const rect = this.pad.getBoundingClientRect(), radius = Math.min(rect.width, rect.height) / 2;
    if (!radius) return;
    this.stick = surfaceStick((event.clientX - rect.left - rect.width / 2) / radius, (event.clientY - rect.top - rect.height / 2) / radius);
    this.pad.style.setProperty('--stick-x', `${this.stick.x * 100}%`);
    this.pad.style.setProperty('--stick-y', `${this.stick.y * 100}%`);
    this.target = null;
  }
  private readonly padDown = (event: PointerEvent): void => {
    if (this.pointerId !== null) return;
    event.preventDefault(); this.pointerId = event.pointerId;
    this.pad?.setPointerCapture(event.pointerId); this.pad?.classList.add('active'); this.updatePad(event);
  };
  private readonly padMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    event.preventDefault(); this.updatePad(event);
  };
  private readonly padEnd = (event: PointerEvent): void => {
    if (event.pointerId === this.pointerId) this.resetPad();
  };
  private resetPad(): void {
    this.pointerId = null; this.stick = { x: 0, y: 0 };
    this.pad?.classList.remove('active');
    this.pad?.style.setProperty('--stick-x', '0%'); this.pad?.style.setProperty('--stick-y', '0%');
  }
  private readonly click = (event: MouseEvent): void => {
    const r = this.canvas.getBoundingClientRect();
    this.target = { x: clamp(this.camera.x + (event.clientX - r.left) / r.width * W, 3, WORLD_W - 3),
      y: clamp(this.camera.y + (event.clientY - r.top) / r.height * H, 3, WORLD_H - 3) };
    this.canvas.focus();
  };
  private readonly keyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [role="dialog"] *')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
    event.preventDefault(); this.keys.add(key); this.target = null;
  };
  private readonly keyUp = (event: KeyboardEvent): void => { this.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key); };
  private readonly blur = (): void => { this.keys.clear(); this.target = null; this.resetPad(); };

  private readonly tick = (time: number): void => {
    const dt = this.last ? Math.min(0.05, (time - this.last) / 1000) : 0; this.last = time;
    this.ambientTime = time / 1000;
    const held = (...keys: string[]) => keys.some((key) => this.keys.has(key)) ? 1 : 0;
    let dx = held('d', 'ArrowRight') - held('a', 'ArrowLeft'), dy = held('s', 'ArrowDown') - held('w', 'ArrowUp');
    const analog = this.pointerId !== null && !dx && !dy;
    if (analog) { dx = this.stick.x; dy = this.stick.y; }
    if (!dx && !dy && this.target) {
      dx = this.target.x - this.player.x; dy = this.target.y - this.player.y;
      if (Math.hypot(dx, dy) < 1.2) { this.target = null; dx = 0; dy = 0; }
    }
    const n = Math.hypot(dx, dy) || 1, step = Math.min(28 * dt * (analog && !this.target ? Math.min(1, n) : 1), this.target ? n : Infinity);
    if (dx || dy) this.dirty = true;
    const old = { ...this.player };
    this.player.x = clamp(this.player.x + dx / n * step, 3, WORLD_W - 3);
    this.player.y = clamp(this.player.y + dy / n * step, 3, WORLD_H - 3);
    if (old.x !== this.player.x || old.y !== this.player.y) {
      this.facing = { x: dx / n, y: dy / n }; this.stride += dt * 12; this.onPosition({ ...this.player });
    }
    const desired = surfaceCamera(this.player), ease = 1 - Math.exp(-10 * dt);
    if (Math.hypot(desired.x - this.camera.x, desired.y - this.camera.y) > 0.01) {
      this.camera.x += (desired.x - this.camera.x) * ease; this.camera.y += (desired.y - this.camera.y) * ease; this.dirty = true;
    }
    const near = this.sites.find((site) => Math.hypot(site.x - this.player.x, site.y - this.player.y) < 9)?.id ?? '';
    if (near !== this.near) { this.near = near; this.dirty = true; this.onNear(near); }
    const ambientDue = !this.reducedMotion && time - this.lastAmbientDraw >= 64;
    if (this.dirty || ambientDue) {
      this.draw();
      this.dirty = false;
      this.lastAmbientDraw = time;
    }
    this.frame = requestAnimationFrame(this.tick);
  };

  private makeTerrain(poi: SystemPoi, seed: number, nodeId: number): void {
    const random = mulberry32(hashSeed(`${seed}:${nodeId}:${poi.id}:terrain`));
    const biome = this.biome;
    const palette = biome.elevation;
    this.terrain.width = WORLD_W; this.terrain.height = WORLD_H;
    const ctx = this.terrain.getContext('2d')!;

    const noiseLayer = (scale: number) => {
      const grid = Array.from({ length: Math.ceil(WORLD_H / scale) + 3 }, () => Array.from({ length: Math.ceil(WORLD_W / scale) + 3 }, random));
      return (x: number, y: number) => {
        const gx = Math.max(0, x / scale), gy = Math.max(0, y / scale);
        const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
        const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        return (grid[iy][ix] * (1 - sx) + grid[iy][ix + 1] * sx) * (1 - sy) + (grid[iy + 1][ix] * (1 - sx) + grid[iy + 1][ix + 1] * sx) * sy;
      };
    };

    const broad = noiseLayer(42), mid = noiseLayer(16), detail = noiseLayer(6);
    const heightMap = new Float32Array(WORLD_W * WORLD_H);

    // Pre-generate craters for rocky / cryo worlds
    const craters: Array<{ x: number; y: number; r: number }> = [];
    if (biome.hasCraters) {
      for (let i = 0; i < 16; i++) {
        const cx = 36 + random() * (WORLD_W - 72);
        const cy = 28 + random() * (WORLD_H - 56);
        if (Math.hypot(cx - 28, cy - 111) < 28 || Math.hypot(cx - 173, cy - 55) < 26) continue;
        craters.push({ x: cx, y: cy, r: 9 + random() * 14 });
      }
    }

    for (let y = 0; y < WORLD_H; y++) {
      const bandBias = biome.isBanded ? Math.sin(y * 0.085 + broad(20, y) * 3.1) * 0.14 : 0;
      for (let x = 0; x < WORLD_W; x++) {
        let h = broad(x, y) * 0.58 + mid(x, y) * 0.28 + detail(x, y) * 0.14 + bandBias;
        if (craters.length) {
          for (let i = 0; i < craters.length; i++) {
            const c = craters[i];
            const dist = Math.hypot(x - c.x, y - c.y);
            if (dist < c.r * 1.18) {
              const t = dist / c.r;
              if (t < 0.78) h -= (1 - (t / 0.78) ** 2) * 0.24;
              else h += Math.sin(((t - 0.78) / 0.4) * Math.PI) * 0.12;
            }
          }
        }
        // Gentle flat clearing around shuttle landing pad & outpost
        const padDist = Math.hypot(x - 28, y - 111);
        if (padDist < 22) h = h * (padDist / 22) + 0.44 * (1 - padDist / 22);
        const outDist = Math.hypot(x - 173, y - 55);
        if (outDist < 18) h = h * (outDist / 18) + 0.54 * (1 - outDist / 18);
        heightMap[y * WORLD_W + x] = Math.max(0, Math.min(0.999, h));
      }
    }

    const rgbPalette = palette.map(hexToRgb);
    const levelMap = new Uint8Array(WORLD_W * WORLD_H);
    const pixels = ctx.createImageData(WORLD_W, WORLD_H);

    // First pass: quantized elevation levels
    for (let i = 0; i < heightMap.length; i++) {
      levelMap[i] = Math.max(0, Math.min(6, Math.floor(heightMap[i] * 7)));
    }

    // Second pass: directional hillshading (upper-left sun) + subtle contour bands
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        const idx = y * WORLD_W + x;
        const lv = levelMap[idx];
        const base = rgbPalette[lv];
        const hL = heightMap[y * WORLD_W + Math.max(0, x - 1)];
        const hR = heightMap[y * WORLD_W + Math.min(WORLD_W - 1, x + 1)];
        const hU = heightMap[Math.max(0, y - 1) * WORLD_W + x];
        const hD = heightMap[Math.min(WORLD_H - 1, y + 1) * WORLD_W + x];
        const slope = ((hL - hR) + (hU - hD)) * 22;
        const contour = (x > 0 && levelMap[idx - 1] < lv) || (y > 0 && levelMap[idx - WORLD_W] < lv) ? -10 : 0;
        const oceanSheen = biome.hasWater && lv <= 2 ? Math.sin((x + y * 0.4) * 0.25) * 4 : 0;
        const shade = Math.max(-28, Math.min(26, slope * 3.8 + contour + oceanSheen));
        const p = idx * 4;
        pixels.data[p] = Math.max(0, Math.min(255, base[0] + shade));
        pixels.data[p + 1] = Math.max(0, Math.min(255, base[1] + shade));
        pixels.data[p + 2] = Math.max(0, Math.min(255, base[2] + shade));
        pixels.data[p + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);

    // Avoid scattering tall props directly on landing pad or outpost/deposit slots
    const forbidden = [
      { x: 28, y: 111, r: 22 },
      { x: 173, y: 55, r: 16 },
      { x: 70, y: 36, r: 13 },
      { x: 330, y: 78, r: 13 },
      { x: 584, y: 260, r: 13 },
      { x: 280, y: 345, r: 13 },
      { x: 620, y: 110, r: 13 },
    ];
    const clear = (px: number, py: number) => forbidden.every((z) => Math.hypot(px - z.x, py - z.y) > z.r);

    // Reproducible biome-specific props & geological details
    const propCount = biome.isBanded ? 320 : 680;
    for (let i = 0; i < propCount; i++) {
      const x = Math.floor(random() * (WORLD_W - 10)) + 2;
      const y = Math.floor(random() * (WORLD_H - 10)) + 2;
      if (!clear(x, y)) continue;
      const lv = levelMap[y * WORLD_W + x];
      if (biome.id === 'ocean') {
        if (lv <= 2) {
          // Wave crests & shimmering shoals
          ctx.fillStyle = palette[4]; ctx.fillRect(x, y, 5, 1);
          ctx.fillStyle = biome.highlight; ctx.fillRect(x + 1, y, 2, 1);
        } else if (random() > 0.45) {
          // Coastal rock & kelp tuft
          ctx.fillStyle = biome.shadow; ctx.fillRect(x + 1, y + 3, 5, 2);
          ctx.fillStyle = '#3b6b64'; ctx.fillRect(x, y + 1, 5, 2);
          ctx.fillStyle = '#8cc9bc'; ctx.fillRect(x + 1, y, 2, 1);
        }
      } else if (biome.id === 'verdant') {
        if (random() > 0.34) {
          // Layered alien fern / canopy bush
          ctx.fillStyle = biome.shadow; ctx.fillRect(x + 1, y + 4, 6, 2);
          ctx.fillStyle = palette[1]; ctx.fillRect(x, y + 1, 7, 3);
          ctx.fillStyle = palette[3]; ctx.fillRect(x + 1, y, 5, 3);
          ctx.fillStyle = palette[6]; ctx.fillRect(x + 2, y, 2, 1);
          if (i % 13 === 0) {
            // Subtle bioluminescent petal tuft
            ctx.fillStyle = '#9be8c2'; ctx.fillRect(x + 4, y + 1, 1, 1);
          }
        } else {
          // Mossy boulder
          ctx.fillStyle = biome.shadow; ctx.fillRect(x + 1, y + 2, 4, 2);
          ctx.fillStyle = '#5c6c68'; ctx.fillRect(x, y + 1, 4, 2);
          ctx.fillStyle = '#9bb88c'; ctx.fillRect(x, y, 2, 1);
        }
      } else if (biome.id === 'ice') {
        if (i % 5 === 0) {
          // Faceted cryo spire
          ctx.fillStyle = biome.shadow; ctx.fillRect(x + 1, y + 4, 5, 2);
          ctx.fillStyle = palette[3]; ctx.fillRect(x + 1, y + 1, 3, 4);
          ctx.fillStyle = palette[5]; ctx.fillRect(x + 2, y - 1, 1, 4);
          ctx.fillStyle = biome.highlight; ctx.fillRect(x + 2, y - 1, 1, 2);
        } else {
          // Frost boulder
          ctx.fillStyle = biome.shadow; ctx.fillRect(x + 1, y + 2, 4, 2);
          ctx.fillStyle = palette[4]; ctx.fillRect(x, y + 1, 4, 2);
          ctx.fillStyle = biome.highlight; ctx.fillRect(x + 1, y, 2, 1);
        }
      } else if (biome.id === 'gas') {
        // Horizontal wind-sheared cloud wisps
        ctx.fillStyle = rgba(biome.highlight, 0.28);
        ctx.fillRect(x, y, 9 + (i % 6), 1);
        ctx.fillStyle = rgba(biome.shadow, 0.22);
        ctx.fillRect(x + 2, y + 1, 7, 1);
      } else {
        // Basalt rocks, mineral flecks, scree
        ctx.fillStyle = biome.shadow; ctx.fillRect(x + 1, y + 3, 5, 2);
        ctx.fillStyle = palette[2]; ctx.fillRect(x, y + 1, 5, 3);
        ctx.fillStyle = palette[5]; ctx.fillRect(x + 1, y, 3, 1);
        if (i % 19 === 0) {
          ctx.fillStyle = biome.accent; ctx.fillRect(x + 2, y + 2, 1, 1);
        }
      }
    }

    // Subtle landing pad scorch ring & detailed landed shuttle at spawn (28, 111)
    ctx.fillStyle = rgba('#0b1520', 0.34);
    ctx.beginPath(); ctx.ellipse(27.5, 110.5, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba('#d6aa62', 0.42);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(15, 102, 25, 16);
    // Landing skids
    ctx.fillStyle = '#18242e'; ctx.fillRect(17, 113, 6, 3); ctx.fillRect(31, 113, 6, 3);
    ctx.fillStyle = '#c49654'; ctx.fillRect(18, 114, 4, 2); ctx.fillRect(32, 114, 4, 2);
    // Shuttle hull
    ctx.fillStyle = '#14222c'; ctx.fillRect(16, 102, 22, 12);
    ctx.fillStyle = '#6d8792'; ctx.fillRect(17, 103, 20, 9);
    ctx.fillStyle = '#9db4bd'; ctx.fillRect(18, 103, 18, 3);
    // Cockpit canopy
    ctx.fillStyle = '#183642'; ctx.fillRect(19, 105, 8, 4);
    ctx.fillStyle = '#64f4df'; ctx.fillRect(20, 105, 6, 2);
    ctx.fillStyle = '#e5fffb'; ctx.fillRect(20, 105, 2, 1);
    // Boarding ramp & warm cabin stripe
    ctx.fillStyle = '#d6aa62'; ctx.fillRect(29, 107, 7, 2);
    ctx.fillStyle = '#334854'; ctx.fillRect(25, 111, 5, 4);
    ctx.fillStyle = '#ffd17d'; ctx.fillRect(36, 105, 1, 2);
  }

  private draw(): void {
    const ctx = this.ctx;
    const biome = this.biome;
    const t = this.ambientTime;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(4, 0, 0, 4, 0, 0);
    const cx = Math.round(this.camera.x), cy = Math.round(this.camera.y);
    ctx.drawImage(this.terrain, cx, cy, W, H, 0, 0, W, H);
    ctx.translate(-cx, -cy);

    for (let i = 0; i < this.sites.length; i++) {
      const site = this.sites[i];
      const { x, y } = site;
      if (site.kind === 'outpost') {
        const blink = Math.sin(t * 3.5) > 0.25;
        // Grounded shadow
        ctx.fillStyle = 'rgba(7, 15, 24, 0.45)';
        ctx.fillRect(x - 8, y + 3, 18, 4);
        // Solar wing
        ctx.fillStyle = '#182b3b'; ctx.fillRect(x - 13, y - 3, 6, 6);
        ctx.fillStyle = '#2d6894'; ctx.fillRect(x - 12, y - 2, 4, 4);
        ctx.fillStyle = '#7ec8f2'; ctx.fillRect(x - 12, y - 2, 4, 1);
        // Habitat module
        ctx.fillStyle = '#14222c'; ctx.fillRect(x - 7, y - 6, 15, 11);
        ctx.fillStyle = '#6f8b96'; ctx.fillRect(x - 6, y - 5, 13, 8);
        ctx.fillStyle = '#9db7c0'; ctx.fillRect(x - 5, y - 5, 11, 2);
        // Viewport strip
        ctx.fillStyle = '#183b47'; ctx.fillRect(x - 4, y - 2, 9, 2);
        ctx.fillStyle = '#64f4df'; ctx.fillRect(x - 3, y - 2, 7, 1);
        // Airlock door
        ctx.fillStyle = '#243540'; ctx.fillRect(x - 2, y + 1, 5, 4);
        ctx.fillStyle = '#f0c474'; ctx.fillRect(x - 1, y + 2, 3, 1);
        // Comms mast + beacon
        ctx.fillStyle = '#1f2e3a'; ctx.fillRect(x + 5, y - 11, 2, 6);
        ctx.fillStyle = blink ? '#64f4df' : '#d6aa62'; ctx.fillRect(x + 5, y - 12, 2, 2);
      } else {
        // Crystal deposit cluster tinted to biome
        const pulse = 0.6 + 0.4 * Math.sin(t * 2.8 + i * 1.7);
        ctx.fillStyle = 'rgba(7, 15, 24, 0.38)';
        ctx.fillRect(x - 6, y + 2, 13, 3);
        ctx.fillStyle = biome.shadow; ctx.fillRect(x - 5, y - 2, 4, 6); ctx.fillRect(x - 1, y - 6, 4, 10); ctx.fillRect(x + 3, y - 1, 4, 5);
        ctx.fillStyle = biome.crystalMain; ctx.fillRect(x - 4, y - 2, 2.5, 5); ctx.fillRect(x, y - 5, 2.5, 8); ctx.fillRect(x + 3.5, y - 1, 2, 4);
        ctx.fillStyle = biome.crystalEdge; ctx.fillRect(x + 1, y - 5, 1, 5); ctx.fillRect(x - 3, y - 2, 1, 3);
        ctx.fillStyle = rgba(biome.crystalCore, pulse);
        ctx.fillRect(x + 1, y - 5, 1, 1);
        if (site.rig) {
          // Articulated mining rig derrick + fuel canisters + status beacon
          ctx.fillStyle = 'rgba(7, 15, 24, 0.48)'; ctx.fillRect(x - 9, y + 3, 19, 4);
          ctx.fillStyle = '#18242e'; ctx.fillRect(x - 8, y - 4, 16, 9);
          ctx.fillStyle = '#6c8591'; ctx.fillRect(x - 7, y + 1, 14, 3);
          ctx.fillStyle = '#243542'; ctx.fillRect(x - 2, y - 13, 4, 14);
          ctx.fillStyle = '#8fa8b2'; ctx.fillRect(x - 1, y - 12, 2, 11);
          // Amber twin canisters
          ctx.fillStyle = '#d6aa62'; ctx.fillRect(x - 6, y - 4, 3.5, 5); ctx.fillRect(x + 2.5, y - 4, 3.5, 5);
          ctx.fillStyle = '#f5d799'; ctx.fillRect(x - 6, y - 4, 3.5, 1); ctx.fillRect(x + 2.5, y - 4, 3.5, 1);
          // Pulsing drill core & top beacon
          const beaconOn = Math.sin(t * 5 + i) > 0;
          ctx.fillStyle = beaconOn ? '#64f4df' : '#ffae57'; ctx.fillRect(x - 1, y - 14, 2, 2);
          ctx.fillStyle = rgba('#64f4df', 0.55 + 0.35 * Math.sin(t * 8 + i)); ctx.fillRect(x - 1, y - 1, 2, 3);
        }
      }

      // Crisp corner reticle bracket around nearby site
      if (this.near === site.id) {
        ctx.strokeStyle = '#ffe99d';
        ctx.lineWidth = 0.8;
        const l = x - 8, r = x + 8, top = y - 8, bot = y + 7, c = 3;
        ctx.beginPath();
        ctx.moveTo(l, top + c); ctx.lineTo(l, top); ctx.lineTo(l + c, top);
        ctx.moveTo(r - c, top); ctx.lineTo(r, top); ctx.lineTo(r, top + c);
        ctx.moveTo(l, bot - c); ctx.lineTo(l, bot); ctx.lineTo(l + c, bot);
        ctx.moveTo(r - c, bot); ctx.lineTo(r, bot); ctx.lineTo(r, bot - c);
        ctx.stroke();
      }
    }

    // Explorer sprite with contact shadow, oxygen pack, helmet visor, and subtle headlamp beam
    const { x, y } = this.player;
    ctx.fillStyle = rgba(biome.highlight, 0.14);
    ctx.beginPath();
    ctx.moveTo(x + this.facing.x * 2, y + this.facing.y * 2);
    ctx.lineTo(x + this.facing.x * 13 - this.facing.y * 4, y + this.facing.y * 13 + this.facing.x * 4);
    ctx.lineTo(x + this.facing.x * 13 + this.facing.y * 4, y + this.facing.y * 13 - this.facing.x * 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(7, 15, 24, 0.45)'; ctx.fillRect(x - 4, y + 3, 8, 2.5);
    const step = Math.sin(this.stride) > 0 ? 1 : 0;
    ctx.fillStyle = '#18242e'; ctx.fillRect(x - 3, y - 4, 6, 8);
    ctx.fillStyle = '#405663'; ctx.fillRect(x - 2, y + 2, 2, 2 + step); ctx.fillRect(x + 0.5, y + 2, 2, 3 - step);
    ctx.fillStyle = '#d6aa62'; ctx.fillRect(x - 2, y - 3, 4, 5);
    ctx.fillStyle = '#f5d799'; ctx.fillRect(x - 2, y - 3, 4, 1);
    ctx.fillStyle = '#64f4df'; ctx.fillRect(x - 2, y - 5, 4, 2);
    ctx.fillStyle = '#e5fffb'; ctx.fillRect(x + this.facing.x * 1.5 - 0.5, y - 5, 1.5, 1);

    // Subtle biome ambient particles in camera space
    ctx.setTransform(4, 0, 0, 4, 0, 0);
    if (!this.reducedMotion) {
      ctx.fillStyle = biome.particleColor;
      const count = biome.particleKind === 'snow' ? 20 : 12;
      for (let i = 0; i < count; i++) {
        const px = ((i * 53 + t * (biome.particleKind === 'snow' ? 6 : biome.particleKind === 'wisps' ? 14 : 4)) % W + W) % W;
        const py = ((i * 37 + t * (biome.particleKind === 'snow' ? 9 : biome.particleKind === 'embers' ? -8 : 2.5)) % H + H) % H;
        ctx.fillRect(px, py, biome.particleKind === 'wisps' ? 3 : 1, 1);
      }
    }

    // Soft atmospheric top/bottom horizon haze
    const topMist = ctx.createLinearGradient(0, 0, 0, 32);
    if (topMist) {
      topMist.addColorStop(0, biome.mistTop);
      topMist.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topMist;
      ctx.fillRect(0, 0, W, 32);
    }

    const botMist = ctx.createLinearGradient(0, H - 24, 0, H);
    if (botMist) {
      botMist.addColorStop(0, 'rgba(0,0,0,0)');
      botMist.addColorStop(1, biome.mistBottom);
      ctx.fillStyle = botMist;
      ctx.fillRect(0, H - 24, W, 24);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
