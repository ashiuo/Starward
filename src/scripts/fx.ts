import { INITIAL_PRICES } from './initialPrices';

export type SoundKind = 'click' | 'scan' | 'launch' | 'success' | 'warn' | 'jump';

interface StarParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  hue: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  color: string;
}

const FRAME_MS = 1000 / INITIAL_PRICES.targetFps; // Locked strictly to 30fps

class EffectsEngine {
  private spaceCanvas: HTMLCanvasElement | null = null;
  private fxCanvas: HTMLCanvasElement | null = null;
  private spaceCtx: CanvasRenderingContext2D | null = null;
  private fxCtx: CanvasRenderingContext2D | null = null;
  private stars: StarParticle[] = [];
  private bursts: BurstParticle[] = [];
  private rings: ShockRing[] = [];
  private warpBoost = 0;
  private vfxEnabled = true;
  private rafId = 0;
  private lastFrameAt = 0;
  private audioCtx: AudioContext | null = null;
  private floatLayer: HTMLElement | null = null;
  private width = 1280;
  private height = 720;

  init(): void {
    if (typeof window === 'undefined') return;
    this.spaceCanvas = document.getElementById('space-canvas') as HTMLCanvasElement | null;
    this.fxCanvas = document.getElementById('fx-canvas') as HTMLCanvasElement | null;
    this.floatLayer = document.getElementById('float-layer');
    this.spaceCtx = this.spaceCanvas?.getContext('2d') ?? null;
    this.fxCtx = this.fxCanvas?.getContext('2d') ?? null;
    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.stars = Array.from({ length: 84 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      z: 0.25 + Math.random() * 0.95,
      size: 0.8 + Math.random() * 1.5,
      hue: Math.random() > 0.72 ? 174 : 214,
    }));

    this.startLoop();
  }

  pause(): void {
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  startLoop(): void {
    if (this.rafId || !this.spaceCanvas || !this.vfxEnabled || document.hidden) return;
    this.lastFrameAt = 0;
    const loop = (now: number) => {
      this.rafId = window.requestAnimationFrame(loop);
      if (now - this.lastFrameAt < FRAME_MS) return;
      const dtScale = Math.min(2.5, (now - (this.lastFrameAt || now)) / FRAME_MS);
      this.lastFrameAt = now;
      this.tick(dtScale || 1);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  setVfxEnabled(enabled: boolean): void {
    this.vfxEnabled = enabled;
    if (this.spaceCanvas) this.spaceCanvas.style.display = enabled ? 'block' : 'none';
    if (this.fxCanvas) this.fxCanvas.style.display = enabled ? 'block' : 'none';
    if (enabled) this.startLoop();
    else this.pause();
  }

  private resize(): void {
    if (typeof window === 'undefined') return;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    // Cap DPR at 1.5 to keep Android canvas fill-rate crisp and fast
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    for (const c of [this.spaceCanvas, this.fxCanvas]) {
      if (!c) continue;
      c.width = Math.floor(this.width * dpr);
      c.height = Math.floor(this.height * dpr);
      const ctx = c.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  triggerBurst(x: number, y: number, color = '#64f4df', count = 16): void {
    if (!this.vfxEnabled || this.prefersReducedMotion()) return;
    const cx = x > 0 ? x : this.width * 0.5;
    const cy = y > 0 ? y : this.height * 0.45;
    this.rings.push({ x: cx, y: cy, r: 8, maxR: 74, life: 1, color });
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 2.6 + Math.random() * 5.2;
      this.bursts.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        maxLife: 0.5 + Math.random() * 0.35,
        color,
        size: 1.6 + Math.random() * 2.2,
      });
    }
  }

  triggerWarpStreak(): void {
    if (!this.vfxEnabled || this.prefersReducedMotion()) return;
    this.warpBoost = 1;
    this.triggerBurst(this.width * 0.5, this.height * 0.45, '#b78cff', 24);
  }

  spawnFloatText(text: string, x?: number, y?: number, warn = false): void {
    if (!this.floatLayer || typeof document === 'undefined') return;
    const el = document.createElement('div');
    el.className = warn ? 'float-pop warn' : 'float-pop';
    el.textContent = text;
    el.style.left = `${x ?? this.width * 0.5}px`;
    el.style.top = `${y ?? this.height * 0.26}px`;
    this.floatLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 960);
  }

  playTone(kind: SoundKind, sfxEnabled: boolean): void {
    if (!sfxEnabled || typeof window === 'undefined') return;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      if (!this.audioCtx) this.audioCtx = new Ctor();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      const presets: Record<SoundKind, { f1: number; f2: number; dur: number; type: OscillatorType; vol: number }> = {
        click: { f1: 520, f2: 680, dur: 0.055, type: 'triangle', vol: 0.04 },
        scan: { f1: 310, f2: 940, dur: 0.22, type: 'sine', vol: 0.055 },
        launch: { f1: 240, f2: 520, dur: 0.15, type: 'triangle', vol: 0.05 },
        success: { f1: 440, f2: 880, dur: 0.2, type: 'sine', vol: 0.065 },
        warn: { f1: 260, f2: 170, dur: 0.18, type: 'sawtooth', vol: 0.04 },
        jump: { f1: 180, f2: 1120, dur: 0.38, type: 'sine', vol: 0.075 },
      };
      const p = presets[kind];
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.f1, now);
      osc.frequency.exponentialRampToValueAtTime(p.f2, now + p.dur);
      gain.gain.setValueAtTime(p.vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
      osc.start(now);
      osc.stop(now + p.dur + 0.02);
    } catch {
      // Ignore audio unlock errors
    }
  }

  private prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  private tick(dtScale: number): void {
    if (!this.vfxEnabled || this.prefersReducedMotion()) return;

    if (this.spaceCtx) {
      const ctx = this.spaceCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      this.warpBoost = Math.max(0, this.warpBoost - 0.04 * dtScale);
      const speedMult = (1 + this.warpBoost * 15) * dtScale;

      for (const s of this.stars) {
        s.x -= s.z * 0.48 * speedMult;
        if (s.x < -8) {
          s.x = this.width + 6;
          s.y = Math.random() * this.height;
        }
        const alpha = 0.28 + s.z * 0.54;
        ctx.fillStyle = `hsla(${s.hue}, 82%, 82%, ${alpha})`;
        if (this.warpBoost > 0.08) {
          ctx.fillRect(s.x, s.y, s.size + this.warpBoost * 24 * s.z, s.size * 0.85);
        } else {
          ctx.fillRect(s.x, s.y, s.size * 1.4, s.size * 1.4);
        }
      }
    }

    if (this.fxCtx) {
      const ctx = this.fxCtx;
      ctx.clearRect(0, 0, this.width, this.height);

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.r += (ring.maxR - ring.r) * 0.22 * dtScale;
        ring.life -= 0.07 * dtScale;
        if (ring.life <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = ring.life * 0.72;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const p = this.bursts[i];
        p.x += p.vx * dtScale;
        p.y += p.vy * dtScale;
        p.vx *= 0.93;
        p.vy *= 0.93;
        p.life -= (0.06 / p.maxLife) * dtScale;
        if (p.life <= 0) {
          this.bursts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size * 1.5, p.size * 1.5);
        ctx.restore();
      }
    }
  }

  destroy(): void {
    if (this.rafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
    }
  }
}

export const fx = new EffectsEngine();
