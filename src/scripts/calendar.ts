import { INITIAL_PRICES } from './initialPrices';
import type { ActivityKind, CalendarAndSimState, SimSpeed } from './types';

// Starward Calendar Constants (Blueprint §11):
// 1 minute = 100 seconds
// 1 hour = 100 minutes = 10,000 seconds
// 1 Cycle = 20 hours = 200,000 Starward seconds = 200,000,000 Starward ms
// 1 Week = 7 Cycles (secondary reference)
// 1 Period = 28 Cycles
// 1 Year = 12 Periods = 336 Cycles
export const STARWARD_SECOND_MS = 1000;
export const STARWARD_MINUTE_MS = 100 * STARWARD_SECOND_MS;
export const STARWARD_HOUR_MS = 100 * STARWARD_MINUTE_MS;
export const STARWARD_CYCLE_MS = 20 * STARWARD_HOUR_MS; // 200,000,000 ms
export const CYCLES_PER_WEEK = 7;
export const CYCLES_PER_PERIOD = 28;
export const PERIODS_PER_YEAR = 12;
export const CYCLES_PER_YEAR = PERIODS_PER_YEAR * CYCLES_PER_PERIOD; // 336

// 1 Cycle (200,000 Starward sec) = 30 real-world minutes (1,800 real sec) at 1x speed.
export const STARWARD_SEC_PER_REAL_SEC_1X = INITIAL_PRICES.prototype.starwardSecPerRealSecAt1x;
export const OFFLINE_CAP_REAL_MS = INITIAL_PRICES.prototype.offlineCapHours * 3600 * 1000;

export interface StarwardDateParts {
  year: number;
  period: number;
  cycle: number;
  weekOfPeriod: number;
  dayOfWeek: number;
  hour: number;
  minute: number;
  second: number;
  totalCycles: number;
}

export function createDefaultCalendarState(initialSimMs = 0): CalendarAndSimState {
  // Default start at Y001 · P01 · C001 · 06:00:00 if 0 so clock reads crisply on launch
  const startOffsetMs = initialSimMs > 0 ? initialSimMs : 6 * STARWARD_HOUR_MS;
  return {
    simTimeMs: startOffsetMs,
    speed: 1,
    pausedByCriticalEvent: false,
    offlineScheduledBehavior: 'execute',
    notificationPrefs: {
      upgrade: true,
      repair: true,
      research: true,
      manufacture: true,
      ship_build: true,
      processing: false,
      outpost_build: true,
    } satisfies Record<ActivityKind, boolean>,
  };
}

export function getStarwardDateParts(simTimeMs: number): StarwardDateParts {
  const safeMs = Math.max(0, Math.floor(simTimeMs));
  const totalCycles = Math.floor(safeMs / STARWARD_CYCLE_MS);
  const remInCycle = safeMs % STARWARD_CYCLE_MS;

  const hour = Math.floor(remInCycle / STARWARD_HOUR_MS);
  const remInHour = remInCycle % STARWARD_HOUR_MS;
  const minute = Math.floor(remInHour / STARWARD_MINUTE_MS);
  const second = Math.floor((remInHour % STARWARD_MINUTE_MS) / STARWARD_SECOND_MS);

  const year = Math.floor(totalCycles / CYCLES_PER_YEAR) + 1;
  const dayOfYear = totalCycles % CYCLES_PER_YEAR;
  const period = Math.floor(dayOfYear / CYCLES_PER_PERIOD) + 1;
  const cycle = (dayOfYear % CYCLES_PER_PERIOD) + 1;

  const weekOfPeriod = Math.floor((cycle - 1) / CYCLES_PER_WEEK) + 1;
  const dayOfWeek = ((cycle - 1) % CYCLES_PER_WEEK) + 1;

  return {
    year,
    period,
    cycle,
    weekOfPeriod,
    dayOfWeek,
    hour,
    minute,
    second,
    totalCycles,
  };
}

export function formatStarwardClock(simTimeMs: number): string {
  const p = getStarwardDateParts(simTimeMs);
  const y = `Y${String(p.year).padStart(3, '0')}`;
  const per = `P${String(p.period).padStart(2, '0')}`;
  const cyc = `C${String(p.cycle).padStart(3, '0')}`;
  const hh = String(p.hour).padStart(2, '0');
  const mm = String(p.minute).padStart(2, '0');
  const ss = String(p.second).padStart(2, '0');
  return `${y} · ${per} · ${cyc} · ${hh}:${mm}:${ss}`;
}

export function formatStarwardDateShort(simTimeMs: number): string {
  const p = getStarwardDateParts(simTimeMs);
  return `Y${String(p.year).padStart(3, '0')} P${String(p.period).padStart(2, '0')} C${String(p.cycle).padStart(3, '0')} ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

/** Compact player-facing clock. A day is one Starward cycle. */
export function formatHudClock(simTimeMs: number): string {
  const p = getStarwardDateParts(simTimeMs);
  const day = (p.totalCycles % CYCLES_PER_YEAR) + 1;
  return `Era ${String(p.year).padStart(3, '0')} · Day ${String(day).padStart(3, '0')} · ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

export function formatStarwardDuration(simDurationMs: number): string {
  const safe = Math.max(0, simDurationMs);
  const cycles = Math.floor(safe / STARWARD_CYCLE_MS);
  const remCycle = safe % STARWARD_CYCLE_MS;
  const hours = Math.floor(remCycle / STARWARD_HOUR_MS);
  const mins = Math.floor((remCycle % STARWARD_HOUR_MS) / STARWARD_MINUTE_MS);
  if (cycles > 0) {
    return hours > 0 ? `${cycles}C ${hours}h` : `${cycles}C`;
  }
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${Math.max(1, mins)}m`;
}

export function realMsToStarwardMs(realMs: number, speed: SimSpeed): number {
  if (realMs <= 0 || speed <= 0) return 0;
  return realMs * STARWARD_SEC_PER_REAL_SEC_1X * speed;
}

export function realSecToStarwardMsAt1x(realSec: number): number {
  return Math.max(0, realSec * 1000 * STARWARD_SEC_PER_REAL_SEC_1X);
}

export function starwardMsToRealSecAt1x(simMs: number): number {
  return Math.max(0, simMs / (1000 * STARWARD_SEC_PER_REAL_SEC_1X));
}

export function clampOfflineRealMs(rawRealMs: number): { cappedRealMs: number; wasCapped: boolean } {
  const safe = Math.max(0, rawRealMs);
  if (safe > OFFLINE_CAP_REAL_MS) {
    return { cappedRealMs: OFFLINE_CAP_REAL_MS, wasCapped: true };
  }
  return { cappedRealMs: safe, wasCapped: false };
}
