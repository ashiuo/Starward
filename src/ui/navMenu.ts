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
        <div class="popup-kicker">Bridge Command Directory</div>
        <h2>Ship &amp; Sector Operations</h2>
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
        <div class="nav-group-title">Ship</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Power Network',
            `${powerSnap.deliveredMw}/${powerSnap.reactorEffectiveMw} MW · ${powerSnap.bottleneck === 'none' ? 'Nominal' : powerSnap.bottleneck.replace('_', ' ')}`,
            'data-action="open-popup" data-popup="ship" data-tab="power"',
            powerSnap.bottleneck === 'reactor_offline' || powerSnap.bottleneck === 'reserve_empty'
              ? 'danger'
              : powerSnap.bottleneck !== 'none'
                ? 'warn'
                : 'accent',
          )}
          ${menuItem(
            'Systems &amp; Bay Ranks',
            `Hull ${Math.round(state.ship.hullHp)}/${state.ship.hullMax} · Tier ${state.ship.hullTier}`,
            'data-action="open-popup" data-popup="ship" data-tab="modules"',
          )}
          ${menuItem(
            'Cargo &amp; Transfers',
            `${cargoUsed}/${cargoMax}t Hold · 0s Dock Transfer`,
            'data-action="open-popup" data-popup="cargo"',
          )}
          ${menuItem(
            'Hull &amp; Void Perks',
            `${formatNum(state.darkMatter)} DM · Evolve &amp; Repair`,
            'data-action="open-popup" data-popup="ship" data-tab="facilities"',
            'void',
          )}
          ${menuItem(
            'Crew Roster',
            `1+${officers}/${offCap} Off · ${enlisted}/${crewCap} Enlisted`,
            'data-action="open-popup" data-popup="crew"',
          )}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Exploration</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Sector Navigator &amp; Jump',
            `S${state.sector.depth}/${state.unlockedSectorDepth} · ${jumpInfo.chartedCount}/2 Charted`,
            'data-action="open-popup" data-popup="jump"',
            jumpInfo.chartedCount >= 2 ? 'accent' : 'default',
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
            'Exploration Cards',
            state.activeCardRun ? `Active: ${escapeHtml(state.activeCardRun.sourceLabel)}` : 'Belts, Encounters &amp; Patrols',
            'data-action="open-popup" data-popup="cards"',
            state.activeCardRun ? 'warn' : 'default',
          )}
          ${menuItem(
            'Discoveries Codex',
            `${state.discoveries.length} Logged Findings`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="discoveries"',
          )}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Operations</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Fleet Command',
            `${state.fleet.length}/${fleetCap} Escorts Deployed`,
            'data-action="open-popup" data-popup="fleet"',
          )}
          ${menuItem(
            'Activity Queue &amp; Schedule',
            `${activeActCount} Active / Scheduled`,
            'data-action="open-popup" data-popup="calendar"',
            activeActCount > 0 ? 'accent' : 'default',
          )}
          ${menuItem(
            'Faction Reputation',
            `League ${state.reputation.league} · Guild ${state.reputation.guild} · Syn ${state.reputation.syndicate}`,
            'data-action="open-popup" data-popup="factions"',
          )}
        </div>
      </section>

      <section class="nav-group">
        <div class="nav-group-title">Information</div>
        <div class="nav-tile-grid">
          ${menuItem(
            'Events &amp; Alerts',
            critCount > 0 ? `${critCount} Critical!` : impCount > 0 ? `${impCount} Important` : `${state.events.length} Telemetry Logs`,
            `data-action="open-popup" data-popup="${critCount > 0 ? 'criticalAlerts' : 'events'}"`,
            critCount > 0 ? 'danger' : impCount > 0 ? 'warn' : 'default',
          )}
          ${menuItem(
            'Flight Log',
            `${state.feed.length} Recent Entries`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="feed"',
          )}
          ${menuItem(
            'Audio, VFX &amp; 3-Slot Saves',
            `Slot ${state.slotId.replace('slot-', '')} Active · IndexedDB`,
            'data-action="open-popup" data-popup="codex" data-codex-tab="settings"',
          )}
          ${menuItem(
            'Prototype Notes',
            'Systems &amp; Scope Reference',
            'data-action="open-popup" data-popup="prototypeNote"',
          )}
        </div>
      </section>
    </div>
  `;
}
