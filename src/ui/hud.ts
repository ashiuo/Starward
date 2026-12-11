import { formatStarwardClock } from '../scripts/calendar';
import { getUnacknowledgedCriticalEvents, getUnacknowledgedImportantEvents } from '../scripts/events';
import { evaluatePowerNetwork, isModulePowered } from '../scripts/power';
import {
  formatDuration,
  formatNum,
  getScannerRangeLy,
  maxCargoCapacity,
  radarCooldownSec,
  usedCargoWeight,
} from '../scripts/state';
import type { GameState, SimSpeed } from '../scripts/types';
import type { PrimaryInterfaceState } from './uiState';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch));
}

export function renderHudBar(
  state: GameState,
  activeSystemNodeId: number | null,
  activeInterface: PrimaryInterfaceState = { kind: 'none' },
): string {
  const cargoUsed = usedCargoWeight(state);
  const cargoMax = maxCargoCapacity(state);
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const activeSystemNode = activeSystemNodeId !== null ? state.sector.nodes.find((n) => n.id === activeSystemNodeId) : null;

  const powerSnap = evaluatePowerNetwork(state);
  const critCount = getUnacknowledgedCriticalEvents(state).length;
  const impCount = getUnacknowledgedImportantEvents(state).length;
  const activeQueueCount =
    state.activities.filter((a) => a.status === 'active' || a.status === 'scheduled').length +
    state.missions.length;

  const speeds: Array<{ s: SimSpeed; lbl: string }> = [
    { s: 0, lbl: '||' },
    { s: 1, lbl: '1×' },
    { s: 2, lbl: '2×' },
    { s: 4, lbl: '4×' },
    { s: 8, lbl: '8×' },
  ];

  const powerColor =
    powerSnap.bottleneck === 'reactor_offline' || powerSnap.bottleneck === 'reserve_empty'
      ? 'var(--danger)'
      : powerSnap.bottleneck !== 'none'
        ? 'var(--warn)'
        : 'var(--accent)';

  const locationShort = activeSystemNode
    ? `S${state.sector.depth} / ${activeSystemNode.name}`
    : `S${state.sector.depth} · ${curNode?.name || 'Anchor'}`;

  const menuOpen = activeInterface.kind === 'navMenu';

  return `
    <div class="hud-left">
      <button type="button" class="hud-loc-btn" data-action="open-popup" data-popup="jump" title="Sector Navigator &amp; Active Location">
        <span class="hud-emblem" aria-hidden="true">✦</span>
        <span class="hud-loc-text">
          <span class="hud-brand-word">STARWARD</span>
          <span class="hud-loc-sub">${escapeHtml(locationShort)}</span>
        </span>
      </button>
    </div>

    <div class="hud-telemetry" aria-label="Essential Ship Telemetry">
      <div class="hud-stat">
        <span class="hud-stat-label">CR</span>
        <span class="hud-stat-val sd num" data-bind="cr">${formatNum(state.credits)}</span>
      </div>

      <button type="button" class="hud-stat-btn" data-action="open-popup" data-popup="cargo" title="Ship Cargo Hold">
        <span class="hud-stat-label">HOLD</span>
        <span class="hud-stat-val num" data-bind="cargo-hold">${cargoUsed}<span class="hud-hide-xs">/${cargoMax}t</span></span>
      </button>

      <button type="button" class="hud-stat-btn" data-action="open-popup" data-popup="ship" data-tab="facilities" title="Ship Hull &amp; Warp Readiness">
        <span class="hud-stat-label">HULL<span class="hud-hide-xs">·WRP</span></span>
        <span class="hud-stat-val num" data-bind="hull-warp">${Math.round(state.ship.hullHp)}/${state.ship.hullMax}<span class="hud-hide-xs"> · ${Math.floor(state.warpCharge)}%</span></span>
      </button>

      <button type="button" class="hud-stat-btn" data-action="open-popup" data-popup="ship" data-tab="power" title="Ship Power Network">
        <span class="hud-stat-label">PWR</span>
        <span class="hud-stat-val num" style="color:${powerColor}" data-bind="power-readout"><span data-bind="power-mw">${powerSnap.deliveredMw}/${powerSnap.reactorEffectiveMw} MW</span><span class="hud-hide-xs" data-bind="power-res"> · ${Math.round(powerSnap.reserveCurrent)}s</span></span>
      </button>
    </div>

    <div class="hud-right">
      <div class="hud-time-cluster" aria-label="Starward Time &amp; Speed">
        <button type="button" class="hud-clock-btn ${state.calendar.pausedByCriticalEvent ? 'danger' : ''}" data-action="open-popup" data-popup="calendar" title="Starward Calendar &amp; Queue">
          <span class="num" data-bind="sim-clock">${escapeHtml(formatStarwardClock(state.calendar.simTimeMs))}</span>
        </button>
        <div class="speed-group" role="group" aria-label="Simulation Speed">
          ${speeds
            .map(
              (sp) => `<button type="button" class="speed-btn ${!state.calendar.pausedByCriticalEvent && state.calendar.speed === sp.s ? 'active' : ''}" data-action="set-speed" data-speed="${sp.s}">${sp.lbl}</button>`,
            )
            .join('')}
        </div>
      </div>

      <button type="button" class="hud-alert-btn ${critCount > 0 ? 'danger crit-pulse' : impCount > 0 ? 'warn-btn' : ''}" data-action="open-popup" data-popup="${critCount > 0 ? 'criticalAlerts' : 'events'}" title="Alerts &amp; Telemetry Log">
        <span>Alerts</span>
        ${critCount > 0 ? `<span class="hud-count crit">${critCount}!</span>` : impCount > 0 ? `<span class="hud-count">${impCount}</span>` : ''}
      </button>

      <button type="button" class="hud-menu-btn ${menuOpen ? 'active' : 'primary'}" data-action="toggle-nav-menu" aria-expanded="${menuOpen ? 'true' : 'false'}" title="Open Ship, Exploration &amp; Operations Menu">
        <span>${menuOpen ? 'Close' : 'Menu'}</span>
        ${!menuOpen && activeQueueCount > 0 ? `<span class="hud-count on-primary">${activeQueueCount}</span>` : ''}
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
  const imp = getUnacknowledgedImportantEvents(state)[0];
  if (!imp) return '';
  return `
    <div class="important-banner">
      <span><b>${escapeHtml(imp.title)}:</b> ${escapeHtml(imp.detail)}</span>
      <div class="banner-actions">
        <button type="button" class="banner-btn" data-action="open-popup" data-popup="events">History</button>
        <button type="button" class="banner-btn" data-action="ack-critical" data-id="${escapeHtml(imp.id)}">Dismiss</button>
      </div>
    </div>
  `;
}

export function renderMapEdgeControls(
  state: GameState,
  activeSystemNodeId: number | null,
  heatOverlay: boolean,
  zoom: number,
  now = Date.now(),
): string {
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const cdMs = radarCooldownSec(state) * 1000;
  const remSec = Math.max(0, Math.ceil((state.lastScanTime + cdMs - now) / 1000));
  const scannerPowered = isModulePowered(state, 'scanner');
  const scanReady = scannerPowered && remSec <= 0;
  const scanLabel = activeSystemNodeId !== null ? 'System Sweep' : 'Radar Scan';
  const passivePct = Math.round((state.passiveScanProgress || 0) * 100);
  const scanRangeLy = getScannerRangeLy(state);

  const navEdgeBtn =
    activeSystemNodeId !== null
      ? `<button type="button" class="map-edge-btn accent-outline" data-action="exit-system">← Sector Map</button>
         <button type="button" class="map-edge-btn" data-action="start-sweep-cards" data-node="${activeSystemNodeId}">Patrol Cards</button>`
      : curNode.entered && !state.shipTravel
        ? `<button type="button" class="map-edge-btn accent-outline" data-action="enter-system" data-node="${curNode.id}">Enter ${escapeHtml(curNode.name)}</button>`
        : '';

  const sectorMissions =
    activeSystemNodeId === null
      ? state.missions.filter((m) => m.scope === 'sector')
      : state.missions.filter((m) => m.scope === 'system' && m.nodeId === activeSystemNodeId);

  const flightChips = [
    ...sectorMissions.slice(0, 3).map((m) => {
      const rem = Math.max(0, (m.endTime - now) / 1000);
      return activeSystemNodeId === null
        ? `<button type="button" class="map-flight-chip" data-action="select-node" data-node="${m.nodeId}">
             <span>${escapeHtml(m.label)}</span>
             <b class="num" data-mission-timer="${escapeHtml(m.id)}" data-end="${m.endTime}">${formatDuration(rem)}</b>
           </button>`
        : `<button type="button" class="map-flight-chip" data-action="select-poi" data-node="${m.nodeId}" data-poi="${escapeHtml(m.poiId || '')}">
             <span>${escapeHtml(m.label)}</span>
             <b class="num" data-mission-timer="${escapeHtml(m.id)}" data-end="${m.endTime}">${formatDuration(rem)}</b>
           </button>`;
    }),
    ...(activeSystemNodeId === null
      ? state.fleet.slice(0, 2).map((f) => {
          const rem = f.active ? Math.max(0, (f.cycleEnd - now) / 1000) : 0;
          return `<button type="button" class="map-flight-chip fleet" data-action="open-popup" data-popup="fleet">
            <span>${escapeHtml(f.name)} [${f.order}]</span>
            <b class="num" ${f.active ? `data-mission-timer="${escapeHtml(f.id)}" data-end="${f.cycleEnd}"` : ''}>${f.active ? formatDuration(rem) : 'DOCKED'}</b>
          </button>`;
        })
      : []),
  ].join('');

  return `
    <div class="map-bottom-left">
      ${flightChips ? `<div class="map-flights-row">${flightChips}</div>` : ''}
      <div class="map-action-strip" aria-label="Tactical Map Controls">
        ${navEdgeBtn}
        <button type="button" class="map-edge-btn ${scanReady ? 'primary' : ''}" data-action="radar-scan" data-bind="scan-btn" data-system-label="${scanLabel}" ${scanReady ? '' : 'disabled'}>
          ${!scannerPowered ? `${scanLabel} (No Pwr)` : remSec <= 0 ? scanLabel : `${scanLabel} (${formatDuration(remSec)})`}
        </button>
        <button type="button" class="map-edge-btn ${heatOverlay ? 'warn-active' : ''}" data-action="toggle-heat" title="Toggle Market Heat Overlay">
          ${heatOverlay ? 'Heat On' : 'Heat'}
        </button>
        <span class="map-passive-readout num" style="color:${scannerPowered ? 'var(--dim)' : 'var(--warn)'}" data-bind="passive-scan">
          ${scannerPowered ? `Auto ${passivePct}% · ${scanRangeLy} LY` : 'Scanner Off'}
        </span>
      </div>
    </div>

    <div class="map-zoom-controls" aria-label="Map zoom controls">
      <button type="button" data-action="zoom-out" title="Zoom Out">−</button>
      <button type="button" data-action="zoom-reset" title="Reset Camera" data-bind="zoom-level">${zoom.toFixed(1)}×</button>
      <button type="button" data-action="zoom-in" title="Zoom In">+</button>
    </div>
  `;
}
