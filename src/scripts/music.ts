import type { MusicTrackId } from './types';

export interface MusicTrackMeta {
  id: MusicTrackId;
  title: string;
  mood: string;
  description: string;
  bpm: number;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  {
    id: 'dark',
    title: 'Abyssal Drift',
    mood: 'Dark & Mysterious',
    description: 'Deep sub-bass drones, Phrygian shimmer echoes, and sparse void bells.',
    bpm: 64,
  },
  {
    id: 'hopeful',
    title: 'Solar Horizon',
    mood: 'Hopeful & Warm',
    description: 'Lydian synth pads, warm pulse bass, and ascending starlight chimes.',
    bpm: 84,
  },
  {
    id: 'exploration',
    title: 'Frontier Peak',
    mood: 'Exciting Exploration',
    description: 'Driving analog space-synth arpeggios, bright lead melody, and pulsing bass.',
    bpm: 112,
  },
];

const TRACK_PATTERNS: Record<
  MusicTrackId,
  {
    chords: number[][];
    lead: number[];
    bass: number[];
    stepSec: number;
    padWave: OscillatorType;
    leadWave: OscillatorType;
    cutoff: number;
  }
> = {
  dark: {
    chords: [
      [73.42, 110.0, 155.56],
      [69.3, 103.83, 146.83],
      [65.41, 98.0, 146.83],
      [73.42, 116.54, 155.56],
    ],
    lead: [293.66, 0, 311.13, 0, 261.63, 293.66, 0, 220.0, 233.08, 0, 196.0, 0, 220.0, 0, 174.61, 0],
    bass: [73.42, 0, 73.42, 0, 69.3, 0, 69.3, 0, 65.41, 0, 65.41, 0, 73.42, 0, 58.27, 0],
    stepSec: 0.468,
    padWave: 'sawtooth',
    leadWave: 'sine',
    cutoff: 540,
  },
  hopeful: {
    chords: [
      [130.81, 196.0, 246.94, 293.66],
      [146.83, 220.0, 261.63, 329.63],
      [110.0, 164.81, 246.94, 293.66],
      [98.0, 146.83, 196.0, 246.94],
    ],
    lead: [523.25, 0, 587.33, 659.25, 0, 739.99, 659.25, 0, 587.33, 523.25, 0, 493.88, 523.25, 0, 392.0, 0],
    bass: [130.81, 130.81, 0, 130.81, 146.83, 146.83, 0, 146.83, 110.0, 110.0, 0, 110.0, 98.0, 98.0, 0, 98.0],
    stepSec: 0.357,
    padWave: 'triangle',
    leadWave: 'triangle',
    cutoff: 1250,
  },
  exploration: {
    chords: [
      [110.0, 164.81, 220.0, 261.63],
      [87.31, 130.81, 174.61, 220.0],
      [98.0, 146.83, 196.0, 246.94],
      [130.81, 196.0, 246.94, 293.66],
    ],
    lead: [
      440.0, 523.25, 659.25, 523.25,
      587.33, 659.25, 783.99, 659.25,
      523.25, 587.33, 659.25, 880.0,
      783.99, 659.25, 587.33, 523.25,
    ],
    bass: [
      110.0, 110.0, 220.0, 110.0,
      87.31, 87.31, 174.61, 87.31,
      98.0, 98.0, 196.0, 98.0,
      130.81, 130.81, 261.63, 130.81,
    ],
    stepSec: 0.268,
    padWave: 'sawtooth',
    leadWave: 'sawtooth',
    cutoff: 1750,
  },
};

const LOOKAHEAD_MS = 50;
const SCHEDULE_AHEAD_SEC = 0.18;

/**
 * Web Audio API Lookahead Scheduler + Shared Filter Bus + Limiter.
 * Queues notes onto the hardware audio clock ahead of time so mobile UI/animation
 * work never causes rhythmic jitter or audio crackling.
 */
class SpaceMusicSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sharedFilter: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private timerId = 0;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private enabled = true;
  private track: MusicTrackId = 'hopeful';
  private volume = 0.45;
  private started = false;

  configure(enabled: boolean, track: MusicTrackId, volume: number): void {
    const trackChanged = this.track !== track;
    this.enabled = enabled;
    this.track = track;
    this.volume = Math.max(0, Math.min(1, volume));

    if (this.masterGain && this.ctx) {
      const target = this.enabled ? this.volume * 0.3 : 0;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }

    if (this.sharedFilter && this.ctx) {
      this.sharedFilter.frequency.setTargetAtTime(TRACK_PATTERNS[this.track].cutoff, this.ctx.currentTime, 0.12);
    }

    if (!this.enabled) {
      this.stopLoop();
      return;
    }

    if (this.started && (trackChanged || !this.timerId)) {
      if (trackChanged) this.stepIndex = 0;
      this.startLoop();
    }
  }

  unlockAndStart(): void {
    if (typeof window === 'undefined') return;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      if (!this.ctx) {
        this.ctx = new Ctor({ latencyHint: 'playback' });
        this.sharedFilter = this.ctx.createBiquadFilter();
        this.sharedFilter.type = 'lowpass';
        this.sharedFilter.frequency.value = TRACK_PATTERNS[this.track].cutoff;
        this.sharedFilter.Q.value = 1.2;

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 12;
        this.compressor.ratio.value = 4;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? this.volume * 0.3 : 0;

        this.sharedFilter.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.started = true;
      if (this.enabled && !this.timerId) {
        this.startLoop();
      }
    } catch {
      // Ignore blocked audio contexts
    }
  }

  private startLoop(): void {
    this.stopLoop();
    if (!this.enabled || !this.ctx || !this.sharedFilter) return;
    this.nextNoteTime = this.ctx.currentTime + 0.04;
    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), LOOKAHEAD_MS);
  }

  private stopLoop(): void {
    if (this.timerId && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = 0;
    }
  }

  private scheduler(): void {
    if (!this.enabled || !this.ctx || !this.sharedFilter) return;
    if (this.ctx.state !== 'running') return;

    const pattern = TRACK_PATTERNS[this.track];
    // Prevent catch-up burst if tab was backgrounded
    if (this.nextNoteTime < this.ctx.currentTime - 0.5) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      this.scheduleStep(this.stepIndex, this.nextNoteTime);
      this.nextNoteTime += pattern.stepSec;
      this.stepIndex = (this.stepIndex + 1) % 64;
    }
  }

  private scheduleStep(stepIndex: number, when: number): void {
    const pattern = TRACK_PATTERNS[this.track];
    const step = stepIndex % 16;
    const chordIdx = Math.floor(step / 4) % pattern.chords.length;
    const stepSec = pattern.stepSec;

    if (step % 4 === 0) {
      const chord = pattern.chords[chordIdx];
      const dur = stepSec * 3.85;
      for (const freq of chord) {
        this.scheduleVoice(freq, when, dur, pattern.padWave, 0.075, 0.14);
      }
    }

    const bassFreq = pattern.bass[step];
    if (bassFreq > 0) {
      this.scheduleVoice(
        bassFreq,
        when,
        stepSec * (this.track === 'dark' ? 1.65 : 0.88),
        this.track === 'dark' ? 'sine' : 'triangle',
        this.track === 'exploration' ? 0.18 : 0.14,
        0.02,
      );
    }

    const leadFreq = pattern.lead[step];
    if (leadFreq > 0) {
      this.scheduleVoice(
        leadFreq,
        when,
        stepSec * (this.track === 'exploration' ? 0.92 : 1.5),
        pattern.leadWave,
        this.track === 'exploration' ? 0.11 : 0.085,
        0.025,
      );
    }
  }

  /** Silence audio while the app is in the background. */
  suspend(): void {
    this.stopLoop();
    void this.ctx?.suspend().catch(() => undefined);
  }

  resume(): void {
    if (!this.started || !this.ctx) return;
    void this.ctx
      .resume()
      .then(() => {
        if (this.enabled && !this.timerId) this.startLoop();
      })
      .catch(() => undefined);
  }

  private scheduleVoice(
    freq: number,
    startTime: number,
    durationSec: number,
    wave: OscillatorType,
    peakGain: number,
    attackSec: number,
  ): void {
    if (!this.ctx || !this.sharedFilter) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(attackSec, durationSec * 0.4));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(env);
    env.connect(this.sharedFilter);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.03);
  }
}

export const musicSynth = new SpaceMusicSynth();
