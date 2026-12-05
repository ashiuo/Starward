import { activeProbeCount } from '../scripts/engine';
import {
  countEnlistedCrew,
  countOfficers,
  formatDuration,
  formatNum,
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
import type { GameState } from '../scripts/types';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch));
}

export function renderHudBar(state: GameState, activeSystemNodeId: number | null): string {
  const ips = passiveCreditsPerSec(state);
  const dataMin = passiveDataPerMin(state);
  const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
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

  return `
    <div class="brand-cluster">
      <div class="brand-emblem" aria-hidden="true">✦</div>
      <div>
        <div class="brand-title">Starward</div>
        <div class="brand-sub">
          Sector ${state.sector.depth} · ${escapeHtml(state.sector.name)}${activeSystemNode ? ` / ${escapeHtml(activeSystemNode.name)}` : ''}
        </div>
      </div>
    </div>

    <div class="resource-strip" aria-label="Resources">
      <div class="res-metric">
        <span class="res-label">Credits</span>
        <span class="res-val sd num" data-bind="cr">${formatNum(state.credits)}</span>
        <span class="res-sub num" data-bind="ips">+${formatNum(ips)}/s${wage > 0 ? ` · Pay -${wage}` : ''}</span>
      </div>
      <div class="res-metric">
        <span class="res-label">Research Data</span>
        <span class="res-val num" data-bind="data">${formatNum(state.data)}</span>
        <span class="res-sub num">${dataMin > 0 ? `+${dataMin}/m · ` : ''}1 Capt + ${officers}/${offCap} Off · ${enlisted}/${crewCap} Crew</span>
      </div>
      <div class="res-metric">
        <span class="res-label">Dark Matter</span>
        <span class="res-val dm num" data-bind="dm">${formatNum(state.darkMatter)}</span>
        <span class="res-sub num">${freeProbes}/${maxActiveProbes(state)} Probes Free</span>
      </div>
      <div class="res-metric">
        <span class="res-label">${hullLabel} T${state.ship.hullTier}</span>
        <span class="res-val num" data-bind="hull-warp">${Math.round(state.ship.hullHp)}/${state.ship.hullMax} · ${Math.floor(state.warpCharge)}%</span>
        <span class="res-sub num">Cargo ${cargoUsed}/${cargoMax}t · Fleet ${state.fleet.length}/${fleetCap}</span>
      </div>
    </div>

    <div class="hud-actions">
      <button type="button" class="${state.musicEnabled ? '' : 'muted-btn'}" data-action="toggle-music" title="Mute or unmute ambient space music">
        ${state.musicEnabled ? '♪ Music' : '♪ Muted'}
      </button>
      <button type="button" data-action="open-popup" data-popup="cargo">
        Cargo <span class="badge-count" data-bind="cargo-badge">${cargoUsed}/${cargoMax}t</span>
      </button>
      <button type="button" data-action="open-popup" data-popup="crew">
        Crew <span class="badge-count">1+${officers}/${offCap}+${enlisted}/${crewCap}</span>
      </button>
      <button type="button" data-action="open-popup" data-popup="ship">Ship</button>
      <button type="button" data-action="open-popup" data-popup="fleet">
        Fleet <span class="badge-count">${state.fleet.length}/${fleetCap}</span>
      </button>
      <button type="button" data-action="open-popup" data-popup="factions">Rep</button>
      <button type="button" data-action="open-popup" data-popup="codex">Codex</button>
    </div>
  `;
}

export function renderCommandDock(state: GameState, activeSystemNodeId: number | null, now = Date.now()): string {
  const cdMs = radarCooldownSec(state) * 1000;
  const remSec = Math.max(0, Math.ceil((state.lastScanTime + cdMs - now) / 1000));
  const scanReady = remSec <= 0;
  const warpReady = state.warpCharge >= 50;
  const jumpInfo = sectorJumpDarkMatterPreview(state);
  const canJump = jumpInfo.chartedCount >= 2;
  const latestFeed = state.feed[0]?.text ?? 'Select any star system to explore.';
  const scanLabel = activeSystemNodeId !== null ? 'System Sweep' : 'Radar Scan';

  const cardBtn =
    activeSystemNodeId !== null
      ? `<button type="button" data-action="start-sweep-cards" data-node="${activeSystemNodeId}">Patrol Cards</button>`
      : '';

  return `
    <div class="dock-status" data-bind="feed">${escapeHtml(latestFeed)}</div>
    <div class="dock-actions">
      <button type="button" class="${scanReady ? 'primary' : ''}" data-action="radar-scan" data-bind="scan-btn" data-system-label="${scanLabel}" ${scanReady ? '' : 'disabled'}>
        ${scanReady ? scanLabel : `${scanLabel} (${formatDuration(remSec)})`}
      </button>
      ${cardBtn}
      <button type="button" class="${warpReady ? 'void-btn' : ''}" data-action="warp-pulse" data-bind="warp-btn" ${warpReady ? '' : 'disabled'}>
        Warp Pulse (${Math.floor(state.warpCharge)}%)
      </button>
      <button type="button" class="${canJump ? 'primary' : ''}" data-action="open-popup" data-popup="jump">
        Sectors (S${state.sector.depth}/${state.unlockedSectorDepth})
      </button>
    </div>
  `;
}
