import { escapeHtml } from './html';
import { formatHudClock } from '../scripts/calendar';
import { getUnacknowledgedCriticalEvents, getUnacknowledgedImportantEvents } from '../scripts/events';
import {
  formatNum,
  isDockedAt,
  maxCargoCapacity,
  usedCargoWeight,
} from '../scripts/state';
import type { GameState, SimSpeed } from '../scripts/types';
import type { PrimaryInterfaceState } from './uiState';

export function renderHudBar(
  state: GameState,
  activeSystemNodeId: number | null,
  activeInterface: PrimaryInterfaceState = { kind: 'none' },
): string {
  const cargoUsed = usedCargoWeight(state);
  const cargoMax = maxCargoCapacity(state);
  const cargoPct = (cargoUsed / Math.max(1, cargoMax)) * 100;
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const destNode = state.shipTravel
    ? state.sector.nodes.find((n) => n.id === state.shipTravel?.toNodeId)
    : null;
  const activeSystemNode = activeSystemNodeId !== null ? state.sector.nodes.find((n) => n.id === activeSystemNodeId) : null;

  const critCount = getUnacknowledgedCriticalEvents(state).length;
  const impCount = getUnacknowledgedImportantEvents(state).length;

  const speeds: Array<{ s: SimSpeed; lbl: string }> = [
    { s: 0, lbl: '||' },
    { s: 1, lbl: '1×' },
    { s: 2, lbl: '2×' },
  ];

  const dockedPoi = isDockedAt(state, curNode.id)
    ? curNode?.system?.pois.find((p) => p.id === state.dockedStation?.poiId)
    : null;
  const localFlightPoi = state.localFlight?.targetPoiId
    ? state.sector.nodes
        .find((n) => n.id === state.localFlight?.nodeId)
        ?.system?.pois.find((p) => p.id === state.localFlight?.targetPoiId)
    : null;
  const localFlightCoordLabel =
    state.localFlight && !localFlightPoi
      ? state.localFlight.destinationLabel || `(${Math.round(state.localFlight.toX)}, ${Math.round(state.localFlight.toY)})`
      : null;

  const locationShort = state.shipTravel
    ? `Transit → ${destNode?.name || 'System'}`
    : localFlightPoi
      ? `Approach → ${localFlightPoi.name}`
      : localFlightCoordLabel
        ? `Course → ${localFlightCoordLabel}`
        : activeSystemNode
          ? dockedPoi && activeSystemNode.id === curNode.id
            ? `Docked · ${dockedPoi.name}`
            : `S${state.sector.depth} / ${activeSystemNode.name}${activeSystemNode.id !== state.currentNodeId ? ' (Remote)' : ''}`
          : dockedPoi
            ? `Docked · ${dockedPoi.name}`
            : `S${state.sector.depth} · ${curNode?.name || 'Anchor'}`;

  const menuOpen = activeInterface.kind === 'navMenu';
  const simPausedCrit = state.calendar.pausedByCriticalEvent;
  const simPausedUser = !simPausedCrit && state.calendar.speed === 0;
  const clockDisplay = simPausedCrit
    ? 'PAUSED (CRIT)'
    : simPausedUser
      ? `|| ${formatHudClock(state.calendar.simTimeMs)}`
      : formatHudClock(state.calendar.simTimeMs);

  return `
    <div class="hud-left">
      <button type="button" class="hud-loc-btn ${state.shipTravel || state.localFlight ? 'in-transit' : ''}" data-action="open-popup" data-popup="jump" title="Sector Navigator &amp; Active Location">
        <span class="hud-emblem" aria-hidden="true">✦</span>
        <span class="hud-loc-text">
          <span class="hud-brand-word">STARWARD</span>
          <span class="hud-loc-sub" data-bind="loc-sub">${escapeHtml(locationShort)}</span>
        </span>
      </button>
    </div>

    <div class="hud-telemetry" aria-label="Essential Ship Telemetry">
      <div class="hud-stat">
        <span class="hud-stat-label">Credits</span>
        <span class="hud-stat-val sd num" data-bind="cr">${formatNum(state.credits)}</span>
      </div>

      <button type="button" class="hud-stat-btn ${cargoPct >= 95 ? 'warn-btn' : ''}" data-action="open-popup" data-popup="cargo" title="Ship Cargo Hold">
        <span class="hud-stat-label">Cargo</span>
        <span class="hud-stat-val num" data-bind="cargo-hold">${cargoUsed} / ${cargoMax} t</span>
      </button>

    </div>

    <div class="hud-right">
      <div class="hud-time-cluster" aria-label="Starward Time &amp; Speed">
        <span class="hud-clock-btn ${simPausedCrit ? 'danger' : simPausedUser ? 'warn-btn' : ''}" title="Starward time">
          <span class="num" data-bind="sim-clock">${escapeHtml(clockDisplay)}</span>
        </span>
        <button type="button" class="hud-pause-btn ${simPausedUser ? 'active' : ''}" data-action="set-speed" data-speed="${simPausedUser ? 1 : 0}" aria-label="${simPausedUser ? 'Resume simulation' : 'Pause simulation'}" title="${simPausedUser ? 'Resume simulation' : 'Pause simulation'}">${simPausedUser ? '&#9654;' : '&#10074;&#10074;'}</button>
        <details class="hud-speed-picker">
        <summary aria-label="Simulation speed">${state.calendar.speed === 0 ? '0' : state.calendar.speed}&times;</summary>
        <div class="speed-group" role="group" aria-label="Simulation Speed">
          ${speeds
            .filter((sp) => sp.s !== 0)
            .map(
              (sp) => `<button type="button" class="speed-btn ${!simPausedCrit && state.calendar.speed === sp.s ? 'active' : ''}" data-action="set-speed" data-speed="${sp.s}">${sp.lbl}</button>`,
            )
            .join('')}
        </div>
        </details>
      </div>

      <button type="button" class="hud-alert-btn ${critCount > 0 ? 'danger crit-pulse' : impCount > 0 ? 'warn-btn' : ''}" data-action="open-popup" data-popup="${critCount > 0 ? 'criticalAlerts' : 'events'}" title="Alerts &amp; Telemetry Log">
        <span>Alerts</span>
        ${critCount > 0 ? `<span class="hud-count crit">${critCount}!</span>` : impCount > 0 ? `<span class="hud-count">${impCount}</span>` : ''}
      </button>

      <button type="button" class="hud-menu-btn ${menuOpen ? 'active' : 'primary'}" data-action="toggle-nav-menu" aria-expanded="${menuOpen ? 'true' : 'false'}" title="Open Ship, Exploration &amp; Operations Menu">
        <span>${menuOpen ? 'Close' : 'Menu'}</span>
      </button>
    </div>
  `;
}

export function renderImportantBanner(state: GameState): string {
  const critCount = getUnacknowledgedCriticalEvents(state).length;
  if (critCount > 0) {
    return `
      <div class="important-banner crit">
        <span><b>CRITICAL (${critCount}):</b> Sim auto-paused pending review.</span>
        <button type="button" class="danger banner-btn" data-action="open-popup" data-popup="criticalAlerts">Review &amp; Resume</button>
      </div>
    `;
  }

  return '';
}

export function renderMapEdgeControls(
  state: GameState,
  activeSystemNodeId: number | null,
  zoom: number,
): string {
  return `
    ${activeSystemNodeId !== null ? '<div class="map-view-navigation"><button type="button" data-action="exit-system">&larr; Sector Map</button></div>' : ''}
    ${activeSystemNodeId === state.currentNodeId ? '<div class="map-view-navigation flight-key-hint">WASD / arrows · steer</div>' : ''}
    ${activeSystemNodeId === state.currentNodeId && state.localFlight ? '<div class="map-view-navigation"><button type="button" data-action="cancel-local-flight">All Stop</button></div>' : ''}
    <div class="map-sector-label"><span>Sector ${String(state.sector.depth).padStart(2, '0')}</span><strong>${escapeHtml(state.sector.name)}</strong></div>
    <div class="map-zoom-controls" aria-label="Map zoom controls">
      <button type="button" data-action="zoom-out" title="Zoom out">&minus;</button>
      <button type="button" data-action="zoom-reset" title="Reset camera" data-bind="zoom-level">${zoom.toFixed(1)}&times;</button>
      <button type="button" data-action="zoom-in" title="Zoom in">+</button>
    </div>
  `;
}
