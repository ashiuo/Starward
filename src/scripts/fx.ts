import { INITIAL_PRICES } from './initialPrices';

export type SoundKind = 'click' | 'scan' | 'launch' | 'success' | 'warn' | 'jump';

interface StarParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  hue: number;
  sat: number;
  phase: number;
  sparkle: boolean;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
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
  private nebulaCanvas: HTMLCanvasElement | null = null;
  private stars: StarParticle[] = [];
  private dust: DustMote[] = [];
  private bursts: BurstParticle[] = [];
  private rings: ShockRing[] = [];
  private warpBoost = 0;
  private vfxEnabled = true;
  private rafId = 0;
  private lastFrameAt = 0;
  private animTime = 0;
  private audioCtx: AudioContext | null = null;
  private floatLayer: HTMLElement | null = null;
  private width = 1280;
  private height = 720;
  private readonly onResize = () => this.resize();

  init(): void {
    if (typeof window === 'undefined') return;
    this.spaceCanvas = document.getElementById('space-canvas') as HTMLCanvasElement | null;
    this.fxCanvas = document.getElementById('fx-canvas') as HTMLCanvasElement | null;
    this.floatLayer = document.getElementById('float-layer');
    this.spaceCtx = this.spaceCanvas?.getContext('2d') ?? null;
    this.fxCtx = this.fxCanvas?.getContext('2d') ?? null;
    this.nebulaCanvas = document.createElement('canvas');
    this.resize();
    window.addEventListener('resize', this.onResize);

    // 3 spectral parallax depth layers: distant cool, mid mixed, near bright
    const spectralHues = [
      { hue: 212, sat: 46 }, // blue-white
      { hue: 196, sat: 58 }, // cyan-white
      { hue: 174, sat: 64 }, // pale teal
      { hue: 36, sat: 72 },  // warm amber
      { hue: 26, sat: 52 },  // soft gold
    ];
    this.stars = Array.from({ length: 132 }, (_, i) => {
      const layer = i < 72 ? 0 : i < 112 ? 1 : 2;
      const spec = spectralHues[Math.floor(Math.random() * spectralHues.length)];
      const z = layer === 0 ? 0.16 + Math.random() * 0.24 : layer === 1 ? 0.44 + Math.random() * 0.34 : 0.85 + Math.random() * 0.45;
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        z,
        size: layer === 0 ? 0.7 + Math.random() * 0.6 : layer === 1 ? 1.0 + Math.random() * 0.8 : 1.5 + Math.random() * 1.1,
        hue: layer === 0 ? 216 : spec.hue,
        sat: layer === 0 ? 32 : spec.sat,
        phase: Math.random() * Math.PI * 2,
        sparkle: layer === 2 && i % 5 === 0,
      };
    });

    this.dust = Array.from({ length: 18 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: -0.14 - Math.random() * 0.2,
      vy: (Math.random() - 0.5) * 0.08,
      r: 1.2 + Math.random() * 2.2,
      alpha: 0.06 + Math.random() * 0.1,
    }));

    this.renderStaticSpace();
    this.startLoop();
  }

  private buildNebulaCache(): void {
    if (!this.nebulaCanvas) return;
    const nw = Math.max(320, Math.floor(this.width * 0.5));
    const nh = Math.max(200, Math.floor(this.height * 0.5));
    this.nebulaCanvas.width = nw;
    this.nebulaCanvas.height = nh;
    const ctx = this.nebulaCanvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, nw, nh);
    const clouds: Array<[number, number, number, string, string]> = [
      [nw * 0.18, nh * 0.26, nw * 0.42, 'rgba(32, 92, 132, 0.2)', 'rgba(32, 92, 132, 0)'],
      [nw * 0.78, nh * 0.34, nw * 0.38, 'rgba(84, 54, 128, 0.16)', 'rgba(84, 54, 128, 0)'],
      [nw * 0.52, nh * 0.78, nw * 0.46, 'rgba(30, 108, 106, 0.14)', 'rgba(30, 108, 106, 0)'],
      [nw * 0.86, nh * 0.8, nw * 0.28, 'rgba(154, 106, 62, 0.1)', 'rgba(154, 106, 62, 0)'],
    ];
    for (const [cx, cy, r, c0, c1] of clouds) {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, c0);
      grad.addColorStop(0.55, c0.replace(/0\.\d+\)$/, '0.06)'));
      grad.addColorStop(1, c1);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, nw, nh);
    }

    // Subtle diagonal galactic dust band
    ctx.save();
    ctx.translate(nw * 0.5, nh * 0.48);
    ctx.rotate(-0.34);
    const band = ctx.createLinearGradient(0, -nh * 0.24, 0, nh * 0.24);
    band.addColorStop(0, 'rgba(0,0,0,0)');
    band.addColorStop(0.45, 'rgba(84, 136, 178, 0.08)');
    band.addColorStop(0.55, 'rgba(130, 172, 198, 0.06)');
    band.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-nw, -nh * 0.24, nw * 2, nh * 0.48);
    ctx.restore();
  }

  private renderStaticSpace(): void {
    if (!this.spaceCtx) return;
    const ctx = this.spaceCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (this.nebulaCanvas) ctx.drawImage(this.nebulaCanvas, 0, 0, this.width, this.height);
    for (const s of this.stars) {
      ctx.fillStyle = `hsla(${s.hue}, ${s.sat}%, 86%, ${0.22 + s.z * 0.48})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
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
    this.buildNebulaCache();
  }

  triggerBurst(x: number, y: number, color = '#64f4df', count = 16): void {
    if (!this.vfxEnabled || this.prefersReducedMotion()) return;
    const cx = x > 0 ? x : this.width * 0.5;
    const cy = y > 0 ? y : this.height * 0.45;
    this.rings.push({ x: cx, y: cy, r: 8, maxR: 78, life: 1, color });
    this.rings.push({ x: cx, y: cy, r: 4, maxR: 46, life: 0.85, color: '#ffffff' });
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
        size: 1.5 + Math.random() * 2.1,
      });
    }
  }

  triggerWarpStreak(): void {
    if (!this.vfxEnabled || this.prefersReducedMotion()) return;
    this.warpBoost = 1;
    this.triggerBurst(this.width * 0.5, this.height * 0.45, '#b78cff', 28);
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
    this.animTime += 0.04 * dtScale;

    if (this.spaceCtx) {
      const ctx = this.spaceCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.nebulaCanvas) ctx.drawImage(this.nebulaCanvas, 0, 0, this.width, this.height);

      this.warpBoost = Math.max(0, this.warpBoost - 0.036 * dtScale);
      const speedMult = (1 + this.warpBoost * 16) * dtScale;

      for (const s of this.stars) {
        s.x -= s.z * 0.42 * speedMult;
        if (s.x < -12) {
          s.x = this.width + 8;
          s.y = Math.random() * this.height;
        }
        const twinkle = 0.8 + 0.2 * Math.sin(this.animTime * (0.9 + s.z * 1.4) + s.phase);
        const alpha = (0.24 + s.z * 0.56) * twinkle;
        ctx.fillStyle = `hsla(${s.hue}, ${s.sat}%, 85%, ${alpha.toFixed(3)})`;
        if (this.warpBoost > 0.06) {
          const streak = s.size + this.warpBoost * 34 * s.z;
          ctx.fillRect(s.x, s.y - s.size * 0.35, streak, Math.max(0.8, s.size * 0.72));
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.68, 0, Math.PI * 2);
          ctx.fill();
          if (s.sparkle && twinkle > 0.88) {
            const arm = s.size * 2.5;
            ctx.strokeStyle = `hsla(${s.hue}, ${s.sat}%, 92%, ${(alpha * 0.42).toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(s.x - arm, s.y);
            ctx.lineTo(s.x + arm, s.y);
            ctx.moveTo(s.x, s.y - arm);
            ctx.lineTo(s.x, s.y + arm);
            ctx.stroke();
          }
        }
      }

      for (const d of this.dust) {
        d.x += d.vx * speedMult;
        d.y += d.vy * dtScale;
        if (d.x < -6) d.x = this.width + 6;
        if (d.y < -6) d.y = this.height + 6;
        if (d.y > this.height + 6) d.y = -6;
        ctx.fillStyle = `rgba(170, 214, 224, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (this.fxCtx) {
      const ctx = this.fxCtx;
      ctx.clearRect(0, 0, this.width, this.height);

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.r += (ring.maxR - ring.r) * 0.22 * dtScale;
        ring.life -= 0.068 * dtScale;
        if (ring.life <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = ring.life * 0.72;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2;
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
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  destroy(): void {
    if (this.rafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onResize);
    }
  }
}

export const fx = new EffectsEngine();
