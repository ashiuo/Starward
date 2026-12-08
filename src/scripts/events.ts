import type { EventCategory, EventSeverity, GameEventEntry, GameState } from './types';

export function emitEvent(
  state: GameState,
  params: {
    severity: EventSeverity;
    category: EventCategory;
    title: string;
    detail: string;
    realTimeMs?: number;
    urgency?: number;
    dedupeKey?: string;
  },
): GameEventEntry {
  const realNow = params.realTimeMs ?? Date.now();
  const simTimeMs = state.calendar?.simTimeMs ?? 0;
  const urgency =
    params.urgency ?? (params.severity === 'critical' ? 95 : params.severity === 'important' ? 50 : 15);

  if (params.dedupeKey) {
    const recent = state.events.find(
      (e) => !e.acknowledged && e.title === params.title && realNow - e.realTimeMs < 15_000,
    );
    if (recent) return recent;
  }

  const entry: GameEventEntry = {
    id: `evt-${realNow}-${state.events.length}-${Math.random().toString(36).slice(2, 6)}`,
    severity: params.severity,
    category: params.category,
    title: params.title,
    detail: params.detail,
    simTimeMs,
    realTimeMs: realNow,
    acknowledged: params.severity === 'routine',
    urgency,
  };

  state.events.unshift(entry);
  if (state.events.length > 120) {
    state.events = state.events.slice(0, 120);
  }

  if (params.severity === 'critical' && state.calendar) {
    state.calendar.pausedByCriticalEvent = true;
  }

  return entry;
}

export function getUnacknowledgedCriticalEvents(state: GameState): GameEventEntry[] {
  return state.events
    .filter((e) => e.severity === 'critical' && !e.acknowledged)
    .sort((a, b) => b.urgency - a.urgency || b.realTimeMs - a.realTimeMs);
}

export function getUnacknowledgedImportantEvents(state: GameState): GameEventEntry[] {
  return state.events
    .filter((e) => e.severity === 'important' && !e.acknowledged)
    .sort((a, b) => b.realTimeMs - a.realTimeMs);
}

export function acknowledgeEvent(state: GameState, eventId: string): void {
  const evt = state.events.find((e) => e.id === eventId);
  if (evt) evt.acknowledged = true;
  if (getUnacknowledgedCriticalEvents(state).length === 0 && state.calendar) {
    state.calendar.pausedByCriticalEvent = false;
  }
}

export function acknowledgeAllCriticalAndResume(state: GameState): void {
  for (const evt of state.events) {
    if (evt.severity === 'critical') evt.acknowledged = true;
  }
  if (state.calendar) {
    state.calendar.pausedByCriticalEvent = false;
  }
}

export function filterEvents(
  events: GameEventEntry[],
  filters: {
    severity?: EventSeverity | 'all';
    category?: EventCategory | 'all';
    cycle?: number | 'all';
  },
  getCycleFn?: (simTimeMs: number) => number,
): GameEventEntry[] {
  return events.filter((e) => {
    if (filters.severity && filters.severity !== 'all' && e.severity !== filters.severity) return false;
    if (filters.category && filters.category !== 'all' && e.category !== filters.category) return false;
    if (filters.cycle && filters.cycle !== 'all' && getCycleFn) {
      if (getCycleFn(e.simTimeMs) !== filters.cycle) return false;
    }
    return true;
  });
}

export function triggerSampleEventsForInspection(state: GameState, now = Date.now()): GameEventEntry[] {
  const routine = emitEvent(state, {
    severity: 'routine',
    category: 'exploration',
    title: 'Telemetry Sweep Logged',
    detail: 'Passive background hydrophone & spectral relay recorded baseline cosmic noise.',
    realTimeMs: now,
    urgency: 10,
  });
  const important = emitEvent(state, {
    severity: 'important',
    category: 'power',
    title: 'Distributor Load Warning',
    detail: 'Peak actuator draw exceeded distributor bus budget briefly; nonessential Cargo lifts throttled.',
    realTimeMs: now + 1,
    urgency: 55,
  });
  const critLife = emitEvent(state, {
    severity: 'critical',
    category: 'ship',
    title: 'Life Support Brownout Alert (Sample)',
    detail: 'Simulated reserve depletion threatens Life Support continuity. Simulation auto-paused for captain review.',
    realTimeMs: now + 2,
    urgency: 99,
  });
  return [critLife, important, routine];
}
