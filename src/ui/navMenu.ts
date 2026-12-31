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
    <div class="nav-head-row">
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Ship &amp; Chart</div>
          <h2>Menu</h2>
        </div>
        <button type="button" class="popup-close" data-action="close-overlay">Map</button>
      </div>
    </div>

    <div class="nav-status-line num">
      <span>Data <b>${formatNum(state.data)}</b></span>
      <span>Dark Matter <b style="color:var(--purple)">${formatNum(state.darkMatter)}</b></span>
      <span>Probes <b>${freeProbes}/${maxActiveProbes(state)}</b></span>
      <span>Jump <b>${warpSpecs.maxRangeLy} LY</b></span>
    </div>

    <div class="nav-groups">
      <section class="nav-group">
        <div class="nav-group-title">Navigate &amp; Explore</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Sector Map &amp; Jump',
            `Sector ${state.sector.depth}/${state.unlockedSectorDepth} · ${jumpInfo.chartedCount}/2 Charted`,
            'data-action="open-popup" data-popup="jump"',
            jumpInfo.chartedCount >= 2 ? 'accent' : 'default',
          )}
          ${menuItem(
            `Current System: ${escapeHtml(curNode.name)}`,
            `${revealedCount}/${state.sector.nodes.length} Revealed · Scans &amp; Sites`,
            `data-action="inspect-node" data-node="${curNode.id}"`,
          )}
${state.activeCardRun ? `          ${menuItem(
            'Active Expedition',
            `In progress: ${escapeHtml(state.activeCardRun.sourceLabel)}`,
            'data-action="open-popup" data-popup="cards"',
            'warn',
          )}` : ''}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Cargo &amp; Logistics</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Cargo Hold &amp; Storage',
            `${cargoUsed}/${cargoMax}t · ${state.shipTravel ? 'Locked in Transit' : 'Ready to transfer'}`,
            'data-action="open-popup" data-popup="cargo"',
          )}
        </div>
      </section>

      <section class="nav-group">
        <details class="nav-disclosure" data-nav-section="crew">
        <summary class="nav-group-title">Crew, Operations &amp; Standing</summary>
        <div class="nav-tile-grid">
          ${menuItem(
            'Crew Roster',
            `${officers}/${offCap} Officers · ${enlisted}/${crewCap} Crew`,
            'data-action="open-popup" data-popup="crew"',
          )}
          ${menuItem(
            'Factions &amp; Standing',
            `League ${state.reputation.league} · Guild ${state.reputation.guild} · Syn ${state.reputation.syndicate}`,
            'data-action="open-popup" data-popup="factions"',
          )}
${state.fleet.length > 0 ? `          ${menuItem(
            'Fleet Hangar',
            `${state.fleet.length}/${fleetCap} Ships`,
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
            'Discoveries',
            `${state.discoveries.length} Logged`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="discoveries"',
          )}
          ${menuItem(
            'Captain’s Log',
            `${state.feed.length} Recent Entries`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="feed"',
          )}
          ${menuItem(
            'Save, Audio &amp; Settings',
            `Slot ${state.slotId.replace('slot-', '')} Active`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="settings"',
          )}
        </div>
        </details>
      </section>
    </div>
  `;
}
