import { activeProbeCount } from '../scripts/engine';
import { getUnacknowledgedCriticalEvents, getUnacknowledgedImportantEvents } from '../scripts/events';
import { evaluatePowerNetwork } from '../scripts/power';
import {
  countEnlistedCrew,
  countOfficers,
  formatNum,
  getScannerRangeLy,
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

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch));
}

export function renderNavMenuHtml(state: GameState, activeSystemNodeId: number | null): string {
  const powerSnap = evaluatePowerNetwork(state);
  const cargoUsed = usedCargoWeight(state);
  const cargoMax = maxCargoCapacity(state);
  const officers = countOfficers(state);
  const enlisted = countEnlistedCrew(state);
  const offCap = maxOfficerSlots(state);
  const crewCap = maxCrewSlots(state);
  const fleetCap = maxFleetSlots(state);
  const jumpInfo = sectorJumpDarkMatterPreview(state);
  const warpSpecs = getWarpDriveSpecs(state);
  const scanRangeLy = getScannerRangeLy(state);
  const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
  const activeActCount = state.activities.filter((a) => a.status === 'active' || a.status === 'scheduled').length;
  const critCount = getUnacknowledgedCriticalEvents(state).length;
  const impCount = getUnacknowledgedImportantEvents(state).length;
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
        <div class="popup-kicker">Command &amp; Intent Navigation</div>
        <h2>Ship &amp; Universe Operations</h2>
      </div>
      <button type="button" class="popup-close" data-action="close-overlay">Map</button>
    </div>

    <div class="nav-status-line num">
      <span>Data <b>${formatNum(state.data)}</b></span>
      <span>DM <b style="color:var(--purple)">${formatNum(state.darkMatter)}</b></span>
      <span>Probes <b>${freeProbes}/${maxActiveProbes(state)}</b></span>
      <span>Range <b>${scanRangeLy} LY Scan · ${warpSpecs.maxRangeLy} LY Warp</b></span>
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
            'Inspect Flagship on Map',
            state.shipTravel ? 'In Warp Transit · Telemetry Card' : `Stationed at ${escapeHtml(curNode.name)}`,
            'data-action="select-flagship"',
          )}
          ${menuItem(
            `Current System: ${escapeHtml(curNode.name)}`,
            `${revealedCount}/${state.sector.nodes.length} Revealed · Probes &amp; Ops`,
            `data-action="inspect-node" data-node="${curNode.id}"`,
          )}
          ${
            activeSystemNodeId !== null
              ? menuItem(
                  'Return to Sector Map',
                  'Exit orbital view cleanly',
                  'data-action="exit-system"',
                )
              : ''
          }
          ${menuItem(
            'Active Field Deck (Cards)',
            state.activeCardRun ? `Active: ${escapeHtml(state.activeCardRun.sourceLabel)}` : 'Belts, Encounters &amp; Patrols',
            'data-action="open-popup" data-popup="cards"',
            state.activeCardRun ? 'warn' : 'default',
          )}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Ship &amp; Logistics</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Flagship &amp; Power Network',
            `Tier ${state.ship.hullTier} · Hull ${Math.round(state.ship.hullHp)}/${state.ship.hullMax} · ${powerSnap.deliveredMw}/${powerSnap.reactorEffectiveMw} MW`,
            'data-action="open-popup" data-popup="ship" data-tab="modules"',
            powerSnap.bottleneck === 'reactor_offline' || powerSnap.bottleneck === 'reserve_empty'
              ? 'danger'
              : powerSnap.bottleneck !== 'none'
                ? 'warn'
                : 'accent',
          )}
          ${menuItem(
            'Cargo Hold &amp; Transfers',
            `${cargoUsed}/${cargoMax}t Hold · ${state.shipTravel ? 'Paused in Transit' : '0s Dock Transfer'}`,
            'data-action="open-popup" data-popup="cargo"',
          )}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Crew, Operations &amp; Standing</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Crew &amp; Assignments',
            `1+${officers}/${offCap} Off · ${enlisted}/${crewCap} Enlisted`,
            'data-action="open-popup" data-popup="crew"',
          )}
          ${menuItem(
            'Schedule &amp; Activities',
            `${activeActCount} Active / Scheduled`,
            'data-action="open-popup" data-popup="calendar"',
            activeActCount > 0 ? 'accent' : 'default',
          )}
          ${menuItem(
            'Factions &amp; Reputation',
            `League ${state.reputation.league} · Guild ${state.reputation.guild} · Syn ${state.reputation.syndicate}`,
            'data-action="open-popup" data-popup="factions"',
          )}
          ${menuItem(
            'Fleet Hangar (Stage 5 Lock)',
            state.fleet.length > 0 ? `${state.fleet.length}/${fleetCap} Inspectable` : 'Gated until Stage 5 economy',
            'data-action="open-popup" data-popup="fleet"',
          )}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Records &amp; Settings</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Alerts &amp; Telemetry Log',
            critCount > 0 ? `${critCount} Critical!` : impCount > 0 ? `${impCount} Important` : `${state.events.length} Logged Events`,
            `data-action="open-popup" data-popup="${critCount > 0 ? 'criticalAlerts' : 'events'}"`,
            critCount > 0 ? 'danger' : impCount > 0 ? 'warn' : 'default',
          )}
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
      </section>
    </div>
  `;
}
