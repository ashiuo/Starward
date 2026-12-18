import { escapeHtml } from './html';
import { activeProbeCount } from '../scripts/engine';
import {
  countEnlistedCrew,
  countOfficers,
  formatNum,
  getWarpDriveSpecs,
  maxActiveProbes,
  maxCargoCapacity,
  maxCrewSlots,
  maxFleetSlots,
  maxOfficerSlots,
  sectorJumpDarkMatterPreview,
  usedCargoWeight,
} from '../scripts/state';
import type { GameState } from '../scripts/types';

export function renderNavMenuHtml(state: GameState, activeSystemNodeId: number | null): string {
  const cargoUsed = usedCargoWeight(state);
  const cargoMax = maxCargoCapacity(state);
  const officers = countOfficers(state);
  const enlisted = countEnlistedCrew(state);
  const offCap = maxOfficerSlots(state);
  const crewCap = maxCrewSlots(state);
  const fleetCap = maxFleetSlots(state);
  const jumpInfo = sectorJumpDarkMatterPreview(state);
  const warpSpecs = getWarpDriveSpecs(state);
  const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const revealedCount = state.sector.nodes.filter((n) => n.revealed).length;

  const menuItem = (
    title: string,
    meta: string,
    actionAttrs: string,
    tone: 'default' | 'accent' | 'warn' | 'danger' | 'void' = 'default',
  ) => `
    <button type="button" class="nav-tile ${tone !== 'default' ? `tone-${tone}` : ''}" ${actionAttrs}>
      <span class="nav-tile-title">${title}</span>
      <span class="nav-tile-meta num">${meta}</span>
    </button>
  `;

  return `
    <div class="popup-head">
      <div>
        <div class="popup-kicker">Command</div>
        <h2>Operations</h2>
      </div>
      <button type="button" class="popup-close" data-action="close-overlay">Map</button>
    </div>

    <div class="nav-status-line num">
      <span>Data <b>${formatNum(state.data)}</b></span>
      <span>DM <b style="color:var(--purple)">${formatNum(state.darkMatter)}</b></span>
      <span>Probes <b>${freeProbes}/${maxActiveProbes(state)}</b></span>
      <span>Range <b>${warpSpecs.maxRangeLy} LY Warp</b></span>
    </div>

    <div class="nav-groups">
      <section class="nav-group">
        <div class="nav-group-title">Navigate &amp; Explore</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Sector Map &amp; Jump Horizon',
            `S${state.sector.depth}/${state.unlockedSectorDepth} · ${jumpInfo.chartedCount}/2 Charted`,
            'data-action="open-popup" data-popup="jump"',
            jumpInfo.chartedCount >= 2 ? 'accent' : 'default',
          )}
          ${menuItem(
            `Current System: ${escapeHtml(curNode.name)}`,
            `${revealedCount}/${state.sector.nodes.length} Revealed · Probes &amp; Ops`,
            `data-action="inspect-node" data-node="${curNode.id}"`,
          )}
${state.activeCardRun ? `          ${menuItem(
            'Active Field Deck (Cards)',
            state.activeCardRun ? `Active: ${escapeHtml(state.activeCardRun.sourceLabel)}` : 'Belts, Encounters &amp; Patrols',
            'data-action="open-popup" data-popup="cards"',
            state.activeCardRun ? 'warn' : 'default',
          )}` : ''}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Cargo &amp; Logistics</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Cargo Hold &amp; Transfers',
            `${cargoUsed}/${cargoMax}t Hold · ${state.shipTravel ? 'Paused in Transit' : '0s Dock Transfer'}`,
            'data-action="open-popup" data-popup="cargo"',
          )}
        </div>
      </section>

      <section class="nav-group">
        <details class="nav-disclosure" data-nav-section="crew">
        <summary class="nav-group-title">Crew, Operations &amp; Standing</summary>
        <div class="nav-tile-grid">
          ${menuItem(
            'Crew &amp; Assignments',
            `1+${officers}/${offCap} Off · ${enlisted}/${crewCap} Enlisted`,
            'data-action="open-popup" data-popup="crew"',
          )}
          ${menuItem(
            'Factions &amp; Reputation',
            `League ${state.reputation.league} · Guild ${state.reputation.guild} · Syn ${state.reputation.syndicate}`,
            'data-action="open-popup" data-popup="factions"',
          )}
${state.fleet.length > 0 ? `          ${menuItem(
            'Fleet Hangar',
            state.fleet.length > 0 ? `${state.fleet.length}/${fleetCap} Inspectable` : 'Gated until Stage 5 economy',
            'data-action="open-popup" data-popup="fleet"',
          )}` : ''}
        </div>
        </details>
      </section>

      <section class="nav-group">
        <details class="nav-disclosure" data-nav-section="records">
        <summary class="nav-group-title">Records &amp; Settings</summary>
        <div class="nav-tile-grid">
          ${menuItem(
            'Discoveries Codex',
            `${state.discoveries.length} Logged Findings`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="discoveries"',
          )}
          ${menuItem(
            'Flight Log',
            `${state.feed.length} Recent Entries`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="feed"',
          )}
          ${menuItem(
            'Settings, Saves &amp; Reset',
            `Slot ${state.slotId.replace('slot-', '')} Active · Audio &amp; Reset`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="settings"',
          )}
        </div>
        </details>
      </section>
    </div>
  `;
}
