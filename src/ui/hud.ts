import { formatStarwardClock } from '../scripts/calendar';
import { activeProbeCount } from '../scripts/engine';
import { getUnacknowledgedCriticalEvents, getUnacknowledgedImportantEvents } from '../scripts/events';
import { evaluatePowerNetwork, isModulePowered } from '../scripts/power';
import {
  countEnlistedCrew,
  countOfficers,
  formatDuration,
  formatNum,
  getScannerRangeLy,
  maxActiveProbes,
  maxCargoCapacity,
  maxCrewSlots,
  maxFleetSlots,
  maxOfficerSlots,
  passiveCreditsPerSec,
  passiveDataPerMin,
  radarCooldownSec,
  sectorJumpDarkMatterPreview,
  totalPayrollCost,
  usedCargoWeight,
} from '../scripts/state';
import type { GameState, SimSpeed } from '../scripts/types';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch));
}

export function renderHudBar(state: GameState, activeSystemNodeId: number | null): string {
  const ips = passiveCreditsPerSec(state);
  const dataMin = passiveDataPerMin(state);
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const activeSystemNode = activeSystemNodeId !== null ? state.sector.nodes.find((n) => n.id === activeSystemNodeId) : null;
  const cargoUsed = usedCargoWeight(state);
  const cargoMax = maxCargoCapacity(state);
  const officers = countOfficers(state);
  const enlisted = countEnlistedCrew(state);
  const offCap = maxOfficerSlots(state);
  const crewCap = maxCrewSlots(state);
  const wage = totalPayrollCost(state);
  const fleetCap = maxFleetSlots(state);
  const hullNames = ['Corvette', 'Frigate', 'Cruiser'];
  const hullLabel = hullNames[Math.min(hullNames.length - 1, state.ship.hullTier - 1)];

  const powerSnap = evaluatePowerNetwork(state);
  const critCount = getUnacknowledgedCriticalEvents(state).length;
  const impCount = getUnacknowledgedImportantEvents(state).length;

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

  const locationLabel = activeSystemNode
    ? `${state.sector.name} / ${activeSystemNode.name}`
    : `${state.sector.name} · @ ${curNode?.name || 'Anchor'}`;

  return `
    <div class="brand-cluster">
      <div class="brand-emblem" aria-hidden="true">✦</div>
      <div>
        <div class="brand-title">Starward</div>
        <div class="brand-sub">S${state.sector.depth} · ${escapeHtml(locationLabel)}</div>
      </div>
    </div>

    <div class="clock-speed-cluster" aria-label="Starward Calendar & Simulation Speed">
      <button type="button" class="clock-btn ${state.calendar.pausedByCriticalEvent ? 'danger' : ''}" data-action="open-popup" data-popup="calendar" title="Open Starward Calendar & Scheduled Activity Queue">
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

    <div class="resource-strip" aria-label="Ship Telemetry">
      <div class="res-metric">
        <span class="res-label">Credits</span>
        <span class="res-val sd num" data-bind="cr">${formatNum(state.credits)}</span>
        <span class="res-sub num" data-bind="ips">+${formatNum(ips)}/s${wage > 0 ? ` · -${wage}` : ''}</span>
      </div>
      <div class="res-metric">
        <span class="res-label">Data · DM</span>
        <span class="res-val num"><span data-bind="data">${formatNum(state.data)}</span> · <span class="dm" data-bind="dm">${formatNum(state.darkMatter)}</span></span>
        <span class="res-sub num">${dataMin > 0 ? `+${dataMin}/m · ` : ''}${maxActiveProbes(state) - activeProbeCount(state)}/${maxActiveProbes(state)} Prb</span>
      </div>
      <button type="button" class="power-metric-btn" data-action="open-popup" data-popup="ship" data-tab="power" title="Inspect Unified Ship Power Network & Load Shedding">
        <span class="res-label">Power Grid</span>
        <span class="res-val num" style="color:${powerColor}" data-bind="power-readout">${powerSnap.deliveredMw}/${powerSnap.reactorEffectiveMw} MW · ${Math.round(powerSnap.reserveCurrent)}s</span>
        <span class="res-sub num">${powerSnap.bottleneck === 'none' ? 'Nominal' : powerSnap.bottleneck.replace('_', ' ')}</span>
      </button>
      <div class="res-metric">
        <span class="res-label">${hullLabel} T${state.ship.hullTier}</span>
        <span class="res-val num" data-bind="hull-warp">${Math.round(state.ship.hullHp)}/${state.ship.hullMax} · ${Math.floor(state.warpCharge)}%</span>
        <span class="res-sub num" data-bind="cargo-badge">${cargoUsed}/${cargoMax}t · F ${state.fleet.length}/${fleetCap}</span>
      </div>
    </div>

    <div class="hud-actions">
      <button type="button" class="${critCount > 0 ? 'danger crit-pulse' : ''}" data-action="open-popup" data-popup="${critCount > 0 ? 'criticalAlerts' : 'events'}" title="Alerts & Event History">
        Alerts${critCount > 0 ? ` <span class="badge-count" style="background:rgba(255,122,122,0.28);color:#ffd2d2">${critCount}!</span>` : impCount > 0 ? ` <span class="badge-count">${impCount}</span>` : ''}
      </button>
      <button type="button" data-action="open-popup" data-popup="crew">
        Crew <span class="badge-count">1+${officers}/${offCap}+${enlisted}/${crewCap}</span>
      </button>
      <button type="button" data-action="open-popup" data-popup="fleet">
        Fleet <span class="badge-count">${state.fleet.length}/${fleetCap}</span>
      </button>
      <button type="button" data-action="open-popup" data-popup="factions">Rep</button>
      <button type="button" class="muted-btn" data-action="open-popup" data-popup="prototypeNote" title="Prototype Reconciliation & Assumptions Notes">?</button>
    </div>
  `;
}

export function renderImportantBanner(state: GameState): string {
  const critCount = getUnacknowledgedCriticalEvents(state).length;
  if (critCount > 0) {
    return `
      <div class="important-banner crit">
        <span><b>CRITICAL INTERRUPT (${critCount}):</b> Simulation auto-paused pending review.</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="danger" style="min-height:28px;padding:2px 10px;font-size:0.78rem" data-action="open-popup" data-popup="criticalAlerts">Review &amp; Resume</button>
        </div>
      </div>
    `;
  }
  const imp = getUnacknowledgedImportantEvents(state)[0];
  if (!imp) return '';
  return `
    <div class="important-banner">
      <span><b>${escapeHtml(imp.title)}:</b> ${escapeHtml(imp.detail)}</span>
      <div style="display:flex;gap:6px">
        <button type="button" style="min-height:26px;padding:2px 9px;font-size:0.76rem" data-action="open-popup" data-popup="events">History</button>
        <button type="button" style="min-height:26px;padding:2px 9px;font-size:0.76rem" data-action="ack-critical" data-id="${escapeHtml(imp.id)}">Dismiss</button>
      </div>
    </div>
  `;
}

export function renderCommandDock(state: GameState, activeSystemNodeId: number | null, now = Date.now()): string {
  const cdMs = radarCooldownSec(state) * 1000;
  const remSec = Math.max(0, Math.ceil((state.lastScanTime + cdMs - now) / 1000));
  const scannerPowered = isModulePowered(state, 'scanner');
  const scanReady = scannerPowered && remSec <= 0;
  const warpReady = state.warpCharge >= 50;
  const jumpInfo = sectorJumpDarkMatterPreview(state);
  const canJump = jumpInfo.chartedCount >= 2;
  const latestFeed = state.feed[0]?.text ?? 'Select any star system to explore.';
  const scanLabel = activeSystemNodeId !== null ? 'System Sweep' : 'Radar Scan';
  const passivePct = Math.round((state.passiveScanProgress || 0) * 100);
  const scanRangeLy = getScannerRangeLy(state);
  const activeActCount = state.activities.filter((a) => a.status === 'active' || a.status === 'scheduled').length;

  const cardBtn =
    activeSystemNodeId !== null
      ? `<button type="button" data-action="start-sweep-cards" data-node="${activeSystemNodeId}">Patrol Cards</button>`
      : '';

  return `
    <div class="dock-status">
      <span class="num" style="color:${scannerPowered ? 'var(--accent)' : 'var(--warn)'};margin-right:8px" data-bind="passive-scan">
        ${scannerPowered ? `Passive Scan ${passivePct}% (${scanRangeLy} LY)` : 'Scanner Unpowered'}
      </span>
      <span class="dim" data-bind="feed">${escapeHtml(latestFeed)}</span>
    </div>
    <div class="dock-actions">
      <button type="button" class="${scanReady ? 'primary' : ''}" data-action="radar-scan" data-bind="scan-btn" data-system-label="${scanLabel}" ${scanReady ? '' : 'disabled'}>
        ${!scannerPowered ? `${scanLabel} (No Pwr)` : remSec <= 0 ? scanLabel : `${scanLabel} (${formatDuration(remSec)})`}
      </button>
      ${cardBtn}
      <button type="button" class="${warpReady ? 'void-btn' : ''}" data-action="warp-pulse" data-bind="warp-btn" ${warpReady ? '' : 'disabled'}>
        Warp (${Math.floor(state.warpCharge)}%)
      </button>
      <button type="button" data-action="open-popup" data-popup="cargo">Cargo &amp; Transfers</button>
      <button type="button" data-action="open-popup" data-popup="ship" data-tab="power">Ship &amp; Power</button>
      <button type="button" data-action="open-popup" data-popup="calendar">
        Queue${activeActCount > 0 ? ` <span class="badge-count">${activeActCount}</span>` : ''}
      </button>
      <button type="button" class="${canJump ? 'primary' : ''}" data-action="open-popup" data-popup="jump">
        Sectors (S${state.sector.depth}/${state.unlockedSectorDepth})
      </button>
      <button type="button" data-action="open-popup" data-popup="codex">Codex</button>
    </div>
  `;
}
