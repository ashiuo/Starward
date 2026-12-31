import { escapeHtml } from './html';
import { EXPLORATION_FOCUS } from './explorationFocus';
import { getOrbitalPoi } from '../scripts/orbits';
import { getStationCapabilities, ACTIVITY_RECIPES, CAPABILITY_LABELS, evaluateRecipeEligibility, getOutpostCapabilities, type ActivityRecipe } from '../scripts/activities';
import {
  CYCLES_PER_PERIOD,
  CYCLES_PER_WEEK,
  formatStarwardClock,
  formatStarwardDateShort,
  formatStarwardDuration,
  getStarwardDateParts,
  STARWARD_CYCLE_MS,
  STARWARD_HOUR_MS,
} from '../scripts/calendar';
import { FACTIONS_CATALOG, HUB_CHAINS, STATION_CHAINS, getTotalHoardedQty, isMarketCornered } from '../scripts/economy';
import { generateSettlementProfile } from '../scripts/settlements';
import {
  filterEvents,
  getUnacknowledgedCriticalEvents,
} from '../scripts/events';
import { getGoodDef, goodIconSvg, goodIllustrationSvg, GOODS_LIST, type GoodId } from '../scripts/goods';
import {
  FACILITY_TYPE_CATALOG,
  getBufferUsedUnits,
  getProductionRecipe,
  getRecipesForFacilityType,
  getResearchReportBuyerAtPoi,
  hasInputsInFacilityBuffer,
} from '../scripts/industry';
import { INITIAL_PRICES } from '../scripts/initialPrices';
import {
  getAvailableQtyAtLocation,
  getLocationInventoryView,
  getReservedQtyAtLocation,
  listAllLocationInventories,
} from '../scripts/logistics';
import {
  evaluatePowerNetwork,
  POWER_MODULES,
  POWER_PROFILES,
} from '../scripts/power';
import {
  calculateDistanceLy,
} from '../scripts/procedural';
import {
  evaluateMarketAccess,
  formatDuration,
  formatNum,
  getDistanceToPoi,
  getFlagshipLocalPosition,
  getFlagshipSectorPosition,
  getPoiApproachRangePx,
  getPoiDockingRangePx,
  getWarpDriveSpecs,
  isDockedAt,
  isHeliosAnchorStation,
  isWithinApproachRange,
  isWithinDockingRange,
  maxCargoCapacity,
  usedCargoWeight,
  validateSystemCoordinates,
} from '../scripts/state';
import type {
  ActivityKind,
  ContextSelection,
  EventCategory,
  EventSeverity,
  FacilityCapability,
  GameState,
  HubArchetype,
  PowerProfileId,
  SimSpeed,
  StationSpecialty,
  SystemPoi,
} from '../scripts/types';

export interface EventFilterState {
  severity: EventSeverity | 'all';
  category: EventCategory | 'all';
  cycle: number | 'all';
}

export function isShipStationedAt(state: GameState, nodeId: number): boolean {
  return !state.shipTravel && state.currentNodeId === nodeId;
}

export function getRemoteActionReason(state: GameState, nodeName: string): string {
  if (state.shipTravel) {
    const dest = state.sector.nodes.find((n) => n.id === state.shipTravel?.toNodeId);
    return `Flagship is currently in warp transit${dest ? ` toward ${dest.name}` : ''}. Wait for arrival.`;
  }
  return `Requires Flagship stationed in ${nodeName}.`;
}

export function getUnreservedGoodQty(state: GameState, goodId: GoodId): number {
  const held = Math.max(0, Math.floor(state.cargo[goodId] || 0));
  const reserved = Math.max(0, Math.floor(state.shipReservedCargo?.[goodId] || 0));
  return Math.max(0, held - reserved);
}

export function areAllSectorTargetsMapped(state: GameState): boolean {
  const nodesMapped = state.sector.nodes.every((n) => n.revealed);
  const beaconsMapped = (state.sector.neighborMarkers || []).every((m) => m.discovered);
  return nodesMapped && beaconsMapped;
}

export function areAllSystemPoisSwept(state: GameState, nodeId: number): boolean {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  if (!node?.system) return false;
  return node.system.pois.filter((p) => !p.persistent && !p.consumed).length >= 4;
}

export function arrowBtn(detailKey: string, currentDetail?: string, label = 'Inspect details'): string {
  const open = currentDetail === detailKey;
  return `<button type="button" class="arrow-expand-btn ${open ? 'active' : ''}" data-action="toggle-detail" data-detail="${escapeHtml(detailKey)}" aria-expanded="${open ? 'true' : 'false'}" aria-label="${escapeHtml(label)}" title="Expand telemetry detail">${open ? '▼' : '▶'}</button>`;
}

export function renderDetailCloseHeader(kicker: string, kickerStyle = ''): string {
  return `
    <div class="detail-drawer-head">
      <div class="popup-kicker"${kickerStyle ? ` style="${kickerStyle}"` : ''}>${kicker}</div>
      <button type="button" class="drawer-close" data-action="close-detail" aria-label="Close detail panel">✕</button>
    </div>
  `;
}

export function wrapWithDrawer(mainHtml: string, drawerHtml: string | null): { html: string; hasDrawer: boolean } {
  if (!drawerHtml) return { html: mainHtml, hasDrawer: false };
  return {
    hasDrawer: true,
    html: `
      <div class="popup-split">
        <div class="popup-main">${mainHtml}</div>
        <aside class="detail-drawer" aria-label="Expanded Detail Panel">${drawerHtml}</aside>
      </div>
    `,
  };
}

function getGoodExpectedOutputText(recipe: ActivityRecipe): string {
  switch (recipe.id) {
    case 'ship_reactor_repair':
      return 'Output: Core Restored (0% Damage)';
    case 'ship_reactor_output':
      return 'Output: +7 MW Reactor Capacity';
    case 'ship_reactor_efficiency':
      return 'Output: Lower Reserve Drain';
    case 'ship_distributor_up':
      return 'Output: +8 MW Bus Delivery';
    case 'ship_reserve_up':
      return 'Output: +55 MWs Battery Reserve';
    case 'ship_warp_range_up':
      return 'Output: +3.8 LY Warp Range';
    case 'ship_scanner_array_up':
      return 'Output: +3.5 LY Scan Range';
    case 'ship_cargo_mod_up':
      return 'Output: +14t Flagship Hold';
    case 'outpost_cargo_module':
      return 'Output: +16u Outpost Storage';
    case 'outpost_process_ore':
      return 'Output: +1 Ferronium → Outpost Storage';
    case 'research_telemetry_pack':
      return 'Output: +24 Research Data';
    default:
      return 'Output: Facility Completion';
  }
}

function getRecipeDestinationLabel(recipe: ActivityRecipe): string {
  if (recipe.locationKind === 'ship') return 'Flagship Systems / Hold';
  if (recipe.locationKind === 'outpost') return 'Outpost Local Storage';
  return 'Station Operations / Research';
}

export function renderProductionRecipeCard(
  state: GameState,
  recipe: ActivityRecipe,
  facilityPoi: SystemPoi | undefined,
  facilityCaps: FacilityCapability[],
  atCurrentSystem: boolean,
  targetNodeId: number,
  options: { showSchedule?: boolean; compactAction?: boolean } = {},
): string {
  const el = evaluateRecipeEligibility(state, recipe, facilityPoi, facilityCaps, atCurrentSystem, targetNodeId);
  const locRef =
    recipe.locationKind === 'ship'
      ? ({ kind: 'ship' } as const)
      : recipe.locationKind === 'outpost' && facilityPoi
        ? ({ kind: 'outpost', depth: state.sector.depth, nodeId: targetNodeId, poiId: facilityPoi.id } as const)
        : facilityPoi
          ? ({ kind: 'station', depth: state.sector.depth, nodeId: targetNodeId, poiId: facilityPoi.id } as const)
          : ({ kind: 'ship' } as const);
  const invView = getLocationInventoryView(state, locRef);

  const matChips: string[] = [];
  if (recipe.creditsCost > 0) {
    const ok = state.credits >= recipe.creditsCost;
    matChips.push(
      `<span class="prod-mat-chip ${ok ? 'ok' : 'missing'}"><b class="num">${formatNum(state.credits)}/${formatNum(recipe.creditsCost)}</b> CR</span>`,
    );
  }
  if ((recipe.dataCost || 0) > 0) {
    const reqData = recipe.dataCost || 0;
    const ok = state.data >= reqData;
    matChips.push(
      `<span class="prod-mat-chip ${ok ? 'ok' : 'missing'}"><b class="num">${state.data}/${reqData}</b> Data</span>`,
    );
  }
  for (const [gid, reqQty] of Object.entries(recipe.materials) as Array<[GoodId, number]>) {
    const def = getGoodDef(gid);
    const avail = invView ? getAvailableQtyAtLocation(invView, gid) : 0;
    const ok = avail >= reqQty;
    matChips.push(
      `<span class="prod-mat-chip ${ok ? 'ok' : 'missing'}">${goodIconSvg(gid, 13)}<b class="num">${avail}/${reqQty}</b> ${escapeHtml(def.name)}</span>`,
    );
  }

  const reqCapText = recipe.requiredCapabilities.map((c) => CAPABILITY_LABELS[c]).join(' · ');
  const statusChip = el.canStartNow
    ? '<span class="state-chip on">READY</span>'
    : el.canScheduleFuture
      ? '<span class="state-chip off">CREDITS/DATA</span>'
      : '<span class="state-chip crit">BLOCKED</span>';

  const actionsHtml = options.showSchedule
    ? `
      <button type="button" class="${el.canStartNow ? 'primary' : ''}" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ''} data-offset="0" ${el.canStartNow ? '' : 'disabled'}>Now</button>
      <button type="button" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ''} data-offset="${STARWARD_HOUR_MS}" ${el.canScheduleFuture ? '' : 'disabled'}>+1h</button>
      <button type="button" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ''} data-offset="${STARWARD_CYCLE_MS}" ${el.canScheduleFuture ? '' : 'disabled'}>+1C</button>
    `
    : `<button type="button" class="${el.canStartNow ? 'primary' : ''}" data-action="start-activity" data-recipe="${recipe.id}" data-node="${targetNodeId}" ${facilityPoi ? `data-poi="${escapeHtml(facilityPoi.id)}"` : ''} data-offset="0" ${el.canStartNow ? '' : 'disabled'}>Start</button>`;

  return `
    <div class="prod-card">
      <div class="prod-card-head">
        <div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <b>${escapeHtml(recipe.title)}</b>
            ${statusChip}
            <span class="dim num" style="font-size:0.74rem">${formatStarwardDuration(recipe.durationSimMs)}</span>
          </div>
          <div class="dim" style="font-size:0.76rem;margin-top:2px">${escapeHtml(getGoodExpectedOutputText(recipe))} · Dest: ${escapeHtml(getRecipeDestinationLabel(recipe))}</div>
        </div>
        <div class="prod-card-actions">${actionsHtml}</div>
      </div>
      <div class="prod-mats-row">${matChips.join('')}</div>
      ${
        !el.canStartNow && el.missingReasons[0]
          ? `<div class="dim" style="font-size:0.75rem;color:var(--warn)">${escapeHtml(el.missingReasons[0])}</div>`
          : `<div class="dim" style="font-size:0.74rem">Source: ${escapeHtml(el.materialSourceLabel)} · Req: ${escapeHtml(reqCapText)}</div>`
      }
      <details class="prod-card-details">
        <summary>Operation Specs &amp; Restrictions</summary>
        <div class="dim" style="font-size:0.76rem;padding-top:4px">${escapeHtml(recipe.description)}${recipe.prereqDesc ? ` · Prereq: ${escapeHtml(recipe.prereqDesc)}.` : ''}</div>
      </details>
    </div>
  `;
}

export function renderGoodDetailDrawer(state: GameState, goodId: GoodId, extraHtml = ''): string {
  const def = getGoodDef(goodId);
  const held = state.cargo[goodId] || 0;
  const free = getUnreservedGoodQty(state, goodId);
  const hoarded = getTotalHoardedQty(state, goodId);
  const cornered = isMarketCornered(state, goodId);

  const hubProducers = (Object.entries(HUB_CHAINS) as Array<[HubArchetype, { produces: GoodId[]; consumes: GoodId[] }]>)
    .filter(([, chain]) => chain.produces.includes(goodId))
    .map(([name]) => `${name} Hub`);
  const stationProducers = (Object.entries(STATION_CHAINS) as Array<[StationSpecialty, { produces: GoodId[]; consumes: GoodId[] }]>)
    .filter(([, chain]) => chain.produces.includes(goodId))
    .map(([name]) => `${name} Station`);
  const producersList = [...hubProducers, ...stationProducers];

  const hubConsumers = (Object.entries(HUB_CHAINS) as Array<[HubArchetype, { produces: GoodId[]; consumes: GoodId[] }]>)
    .filter(([, chain]) => chain.consumes.includes(goodId))
    .map(([name]) => `${name} Hub`);
  const stationConsumers = (Object.entries(STATION_CHAINS) as Array<[StationSpecialty, { produces: GoodId[]; consumes: GoodId[] }]>)
    .filter(([, chain]) => chain.consumes.includes(goodId))
    .map(([name]) => `${name} Station`);
  const consumersList = [...hubConsumers, ...stationConsumers];

  const relatedRecipes = ACTIVITY_RECIPES.filter(
    (r) => (r.materials[goodId] || 0) > 0 || (r.id === 'outpost_process_ore' && goodId === 'ferronium'),
  );

  const stockLocations = listAllLocationInventories(state)
    .filter((v) => (v.held[goodId] || 0) > 0)
    .map((v) => {
      const q = Math.floor(v.held[goodId] || 0);
      const avail = getAvailableQtyAtLocation(v, goodId);
      const accessTag = v.kind === 'ship' ? 'Active Hold' : v.reachableForTransfer ? 'Transfer Ready' : 'Remote / Locked';
      return `<div class="dim" style="font-size:0.78rem">• <b>${escapeHtml(v.label)}:</b> <span class="num">${q}</span> (${avail} free · ${accessTag})</div>`;
    });

  const catLabel = def.category === 'mineral' ? 'Mineral Resource' : 'Trade Commodity';

  return `
    ${renderDetailCloseHeader('Commodity Codex &amp; Logistics Intel')}
    <h3 style="display:flex;align-items:center;gap:6px">${goodIconSvg(def.id, 20)}<span>${escapeHtml(def.name)}</span></h3>
    <div class="dim" style="font-size:0.76rem;margin-bottom:6px">${escapeHtml(def.classification)} · ${catLabel} · ${def.weight}t/unit · Rarity ${def.rarity}</div>
    <div class="dim" style="margin:6px 0">${escapeHtml(def.description)}</div>
    <div class="stat-grid" style="grid-template-columns:1fr 1fr">
      <div class="stat-tile"><span>Base Value</span><b class="num">${def.baseCredits} CR</b></div>
      <div class="stat-tile"><span>Ship Hold / Hoard</span><b class="num">${free}${held > free ? `/${held}` : ''} · ${hoarded}</b></div>
    </div>
    <div class="dim" style="font-size:0.8rem;margin:6px 0"><b>Origin:</b> ${escapeHtml(def.origin)}</div>
    <div class="dim" style="font-size:0.8rem;margin-bottom:6px"><b>Production Method:</b> ${escapeHtml(def.productionMethod)}</div>
    <div class="dim" style="font-size:0.8rem;margin-bottom:6px"><b>Applications:</b> ${escapeHtml(def.usage)}</div>
    <div class="dim" style="font-size:0.8rem;margin-bottom:6px">
      <b>Industrial Processing:</b> ${
        goodId === 'stardust_ore'
          ? 'Smelted 2× Stardust Ore → 1× Ferronium at an Ore Refinery or Settled Outpost'
          : def.category === 'mineral'
            ? 'Processed in powered Facilities (Foundry / Electronics / Assay Lab) or traded at Commodity Markets'
            : 'Traded at Markets, supplied to crew, or consumed by Facility recipes'
      }
    </div>
    <div class="dim" style="font-size:0.78rem;margin-bottom:6px">
      <b>Produced By:</b> ${producersList.length ? escapeHtml(producersList.join(', ')) : 'Field extraction / refinery'}<br/>
      <b>Consumed By:</b> ${consumersList.length ? escapeHtml(consumersList.join(', ')) : 'Specialist contracts'}
    </div>
    ${
      relatedRecipes.length > 0
        ? `<div class="dim" style="font-size:0.78rem;margin-bottom:6px"><b>Facility Recipes:</b> ${relatedRecipes.map((r) => `${escapeHtml(r.title)} (${r.id === 'outpost_process_ore' && goodId === 'ferronium' ? 'produces 1×' : `uses ${r.materials[goodId]}×`})`).join(' · ')}</div>`
        : ''
    }
    ${
      stockLocations.length > 0
        ? `<div class="stat-tile" style="margin-top:6px"><span>Known Stored Stock</span>${stockLocations.join('')}</div>`
        : ''
    }
    <div class="stat-tile" style="margin-top:6px">
      <span>Cornering Status</span>
      <b style="color:${cornered ? '#ffb469' : '#9ec5ff'}">${cornered ? 'MONOPOLY SURGE ACTIVE' : `Need ${INITIAL_PRICES.economy.monopolyStockThreshold}+ Hoarded`}</b>
    </div>
    ${extraHtml}
  `;
}

export function renderOverlayControls(
  backLabel?: string | null,
  closeLabel = 'Close',
  allowClose = true,
  closeAction = 'close-overlay',
): string {
  const backBtn = backLabel
    ? `<button type="button" class="overlay-back-btn" data-action="overlay-back">← ${escapeHtml(backLabel)}</button>`
    : '';
  const closeBtn = allowClose
    ? `<button type="button" class="popup-close" data-action="${escapeHtml(closeAction)}">${escapeHtml(closeLabel)}</button>`
    : '';
  if (!backBtn && !closeBtn) return '';
  return `<div class="overlay-head-controls">${backBtn}${closeBtn}</div>`;
}

export function renderContextDrawerHtml(
  state: GameState,
  selection: ContextSelection,
  now = Date.now(),
  activeSystemNodeId: number | null = null,
): string {
  if (!selection) return '';
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const warpSpecs = getWarpDriveSpecs(state);
  const warpPowered = true;

  const shipPos = getFlagshipSectorPosition(state);

  if (selection.kind === 'flagship') {
    const destNode = state.shipTravel
      ? state.sector.nodes.find((n) => n.id === state.shipTravel?.toNodeId)
      : null;
    const travelPct = state.shipTravel
      ? Math.min(100, Math.round((state.shipTravel.elapsedMs / Math.max(1, state.shipTravel.durationMs)) * 100))
      : 0;
    const localPos = getFlagshipLocalPosition(state);
    const dockedPoi = isDockedAt(state, curNode.id)
      ? curNode.system?.pois.find((p) => p.id === state.dockedStation?.poiId)
      : undefined;
    const activeLocalFlight = !state.shipTravel && state.localFlight?.nodeId === curNode.id ? state.localFlight : null;
    const localTargetPoi =
      activeLocalFlight?.targetPoiId
        ? curNode.system?.pois.find((p) => p.id === activeLocalFlight.targetPoiId)
        : undefined;
    const localTargetCoord =
      activeLocalFlight && !localTargetPoi
        ? activeLocalFlight.destinationLabel || `(${Math.round(activeLocalFlight.toX)}, ${Math.round(activeLocalFlight.toY)})`
        : null;
    const localPct = activeLocalFlight
      ? Math.min(100, Math.round((activeLocalFlight.elapsedMs / Math.max(1, activeLocalFlight.durationMs)) * 100))
      : 0;
    const cargoUsed = usedCargoWeight(state);
    const cargoMax = maxCargoCapacity(state);

    const locationLabel = state.shipTravel
      ? `In Warp Transit (${travelPct}%)`
      : localTargetPoi
        ? `Approaching ${escapeHtml(localTargetPoi.name)} (<span class="num" data-bind="local-flight-pct">${localPct}%</span>)`
        : localTargetCoord
          ? `Course to ${escapeHtml(localTargetCoord)} (<span class="num" data-bind="local-flight-pct">${localPct}%</span>)`
          : dockedPoi
            ? `Docked · ${escapeHtml(dockedPoi.name)}`
            : `${escapeHtml(curNode.name)} System`;

    const summaryLine = state.shipTravel
      ? `Warping toward <b>${escapeHtml(destNode?.name || 'destination')}</b>. Docking, local surveys, and cargo transfers resume upon arrival.`
      : localTargetPoi
        ? `Sublight thrusters engaged toward <b>${escapeHtml(localTargetPoi.name)}</b> inside <b>${escapeHtml(curNode.name)}</b>.`
        : localTargetCoord
          ? `Sublight course plotted to local coordinates <b class="num">${escapeHtml(localTargetCoord)}</b> inside <b>${escapeHtml(curNode.name)}</b>.`
          : dockedPoi
            ? `Moored at <b>${escapeHtml(dockedPoi.name)}</b> in <b>${escapeHtml(curNode.name)}</b>. Station markets and warehouse storage are accessible. Undock to maneuver or warp.`
            : `Holding local position (<span class="num">${Math.round(localPos.x)}, ${Math.round(localPos.y)}</span>) in <b>${escapeHtml(curNode.name)}</b> (${escapeHtml(state.sector.name)}).`;

    return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">Flagship Telemetry · Tier ${state.ship.hullTier}</div>
          <h3>Starward Flagship</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Location Status</span><b>${locationLabel}</b></div>
        <div class="stat-tile"><span>Cargo Hold</span><b class="num">${cargoUsed}/${cargoMax}t</b></div>
      </div>
      <p class="dim" style="font-size:0.82rem">${summaryLine}</p>
      <div class="drawer-actions">
        ${
          dockedPoi
            ? `<button type="button" class="primary" data-action="undock-station">Undock from ${escapeHtml(dockedPoi.name)}</button>`
            : ''
        }
        ${
          activeLocalFlight
            ? `<button type="button" class="warn-btn" data-action="cancel-local-flight">Cancel Course (All Stop)</button>`
            : ''
        }
        <button type="button" data-action="open-popup" data-popup="cargo" data-push-back="true">Cargo Hold &amp; Transfers</button>
        <button type="button" data-action="open-popup" data-popup="crew" data-push-back="true">Crew Roster</button>
        ${
          !state.shipTravel && curNode.entered
            ? `<button type="button" data-action="enter-system" data-node="${curNode.id}">Open ${escapeHtml(curNode.name)} System Map</button>`
            : ''
        }
        <button type="button" data-action="open-popup" data-popup="jump" data-push-back="true">Sector Navigator &amp; Jump</button>
      </div>
    `;
  }

  if (selection.kind === 'empty') {
    const sysNodeId = selection.nodeId ?? activeSystemNodeId;
    const sysNode = sysNodeId !== null ? state.sector.nodes.find((n) => n.id === sysNodeId && n.system) : undefined;

    if (sysNode) {
      const coordCheck = validateSystemCoordinates(selection.worldX, selection.worldY);
      const isHere = !state.shipTravel && state.currentNodeId === sysNode.id;
      const dockedHere = isHere && isDockedAt(state, sysNode.id);
      const enginesPowered = true;
      const localPos = getFlagshipLocalPosition(state);
      const distPx = isHere ? Math.round(Math.hypot(selection.worldX - localPos.x, selection.worldY - localPos.y)) : null;
      const activeFlight = isHere && state.localFlight?.nodeId === sysNode.id ? state.localFlight : null;
      const canPlot = Boolean(coordCheck.valid && isHere && !dockedHere && enginesPowered);

      const blockReason = !coordCheck.valid
        ? coordCheck.reason || 'Coordinates are outside navigable system boundaries.'
        : state.shipTravel
          ? 'Flagship is currently in sector warp transit. Wait for arrival before plotting local coordinates.'
          : !isHere
            ? `Flagship is currently in ${curNode.name}. Warp to ${sysNode.name} first to fly to these coordinates.`
            : dockedHere
              ? 'Flagship is docked. Undock from your station before engaging sublight thrusters.'
              : !enginesPowered
                ? 'Helios Sublight Drive is unpowered — reallocate Ship Power Priority.'
                : '';

      const coordLabel = `${Math.round(selection.worldX)}, ${Math.round(selection.worldY)}`;

      return `
        <div class="drawer-head">
          <div>
            <div class="popup-kicker">${escapeHtml(sysNode.name)} · Free Navigation</div>
            <h3>Local System Coordinates</h3>
          </div>
          <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
        </div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Selected Point</span><b class="num">${coordLabel}</b></div>
          <div class="stat-tile"><span>From Flagship</span><b class="num">${distPx !== null ? `${distPx}u` : 'Remote System'}</b></div>
          <div class="stat-tile"><span>Navigable Bounds</span><b class="num" style="color:${coordCheck.valid ? 'var(--accent)' : 'var(--warn)'}">${coordCheck.valid ? 'Valid Sector Space' : 'Out of Bounds'}</b></div>
          <div class="stat-tile"><span>Sublight Drive</span><b style="color:${enginesPowered ? 'var(--accent)' : 'var(--warn)'}">${enginesPowered ? 'Online' : 'Offline'}</b></div>
        </div>
        <p class="dim" style="font-size:0.82rem">Open space inside <b>${escapeHtml(sysNode.name)}</b>. Plot a direct sublight course to hold position at these exact coordinates.</p>
        ${blockReason ? `<div class="warn-callout">${escapeHtml(blockReason)}</div>` : ''}
        <div class="drawer-actions">
          ${dockedHere ? `<button type="button" data-action="undock-station">Undock from Station</button>` : ''}
          <button type="button" class="${canPlot ? 'primary' : ''}" data-action="fly-coords" data-node="${sysNode.id}" data-x="${selection.worldX}" data-y="${selection.worldY}" ${canPlot ? '' : 'disabled'}>
            ${activeFlight ? `Reroute Here (${coordLabel})${distPx !== null ? ` · ${distPx}u` : ''}` : `Plot Course (${coordLabel})${distPx !== null ? ` · ${distPx}u` : ''}`}
          </button>
          ${activeFlight ? `<button type="button" class="warn-btn" data-action="cancel-local-flight">Cancel Active Course</button>` : ''}
          <button type="button" data-action="select-flagship">Inspect Flagship</button>
        </div>
      `;
    }

    const distLy = calculateDistanceLy(shipPos.x, shipPos.y, selection.worldX, selection.worldY);

    return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">Deep Space Telemetry</div>
          <h3>Sector Coordinates</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Sector Grid</span><b class="num">${Math.round(selection.worldX)}, ${Math.round(selection.worldY)}</b></div>
        <div class="stat-tile"><span>From Flagship</span><b class="num">${distLy} LY</b></div>
        <div class="stat-tile"><span>Warp Reach</span><b class="num" style="color:${distLy <= warpSpecs.maxRangeLy ? 'var(--accent)' : 'var(--warn)'}">${distLy <= warpSpecs.maxRangeLy ? 'In Warp Range' : `${warpSpecs.maxRangeLy} LY Max`}</b></div>
      </div>
      <p class="dim" style="font-size:0.82rem">Open interstellar space in <b>${escapeHtml(state.sector.name)}</b>. Warp Drive locks onto revealed star beacons; enter a star system map to plot free sublight coordinates.</p>
      <div class="drawer-actions">
        ${
          !state.shipTravel && curNode.entered
            ? `<button type="button" class="primary" data-action="enter-system" data-node="${curNode.id}">Enter ${escapeHtml(curNode.name)} System Map</button>`
            : ''
        }
        <button type="button" data-action="select-flagship">Inspect Flagship</button>
      </div>
    `;
  }

  if (selection.kind === 'neighbor') {
    const marker = state.sector.neighborMarkers?.find((m) => m.id === selection.markerId);
    if (!marker || !marker.discovered) return '';
    const inTransit = Boolean(state.shipTravel);
    const canReach = !inTransit && warpPowered && marker.distanceLy <= warpSpecs.maxRangeLy;
    const disabledReason = inTransit
      ? 'Flagship is currently in warp transit. Wait for arrival before jumping sectors.'
      : !warpPowered
        ? 'Warp Drive Lattice is unpowered — reallocate Ship Power Priority.'
        : marker.distanceLy > warpSpecs.maxRangeLy
          ? `Requires ${marker.distanceLy} LY warp range (Flagship max ${warpSpecs.maxRangeLy} LY). Upgrade Warp Drive.`
          : '';

    return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker" style="color:var(--purple)">Outer Sector Beacon</div>
          <h3>${escapeHtml(marker.name)}</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Destination</span><b>Sector ${marker.targetDepth}</b></div>
        <div class="stat-tile"><span>Jump Distance</span><b class="num">${marker.distanceLy} LY</b></div>
      </div>
      <p class="dim" style="font-size:0.82rem">Cross the outer basin rim into Sector ${marker.targetDepth}. Progress in ${escapeHtml(state.sector.name)} is saved intact.</p>
      ${disabledReason ? `<div class="warn-callout">${escapeHtml(disabledReason)}</div>` : ''}
      <div class="drawer-actions">
        <button type="button" class="${canReach ? 'primary' : ''}" data-action="warp-neighbor" data-marker="${escapeHtml(marker.id)}" ${canReach ? '' : 'disabled'}>
          Jump to Sector ${marker.targetDepth} (${marker.distanceLy} LY)
        </button>
      </div>
    `;
  }

  if (selection.kind === 'node') {
    const node = state.sector.nodes.find((n) => n.id === selection.nodeId);
    if (!node || !node.revealed) return '';
    const isHere = node.id === curNode.id && !state.shipTravel;
    const isInbound = state.shipTravel?.toNodeId === node.id;
    const dockedBeforeWarp = isDockedAt(state, curNode.id);
    const distLy = calculateDistanceLy(shipPos.x, shipPos.y, node.x, node.y);
    const inWarpRange = distLy <= warpSpecs.maxRangeLy;
    const canWarp = !isHere && !isInbound && !dockedBeforeWarp && warpPowered && inWarpRange;
    const sys = node.system;
    const configLabel =
      sys.centralConfig === 'black_hole'
        ? 'Black Hole Accretion'
        : sys.centralConfig === 'ternary'
          ? 'Ternary Star'
          : sys.isBinary
            ? 'Binary Star'
            : 'Single Star';

    const warpDisabledReason = isHere
      ? 'Flagship currently stationed in this system.'
      : isInbound
        ? 'Flagship currently flying toward this system.'
        : dockedBeforeWarp
          ? 'Undock from your current station before engaging Warp Drive.'
          : !warpPowered
            ? 'Warp Drive offline (check Ship Power Priority).'
            : !inWarpRange
              ? `Too far: ${distLy} LY > ${warpSpecs.maxRangeLy} LY max range. Hop via closer system or upgrade Warp Drive.`
              : '';

    const moonsCount = node.entered ? sys.pois.filter((p) => p.kind === 'moon').length : node.moons;
    const stationPoi = node.entered ? sys.pois.find((p) => p.kind === 'base' && p.station) : undefined;
    const anomHtml =
      node.charted && node.anomaly && !node.anomaly.resolved
        ? `<div class="warn-callout" style="border-color:rgba(100,244,223,0.45)">
             <b>Anomaly: ${escapeHtml(node.anomaly.title)}</b>
             <div class="dim" style="font-size:0.78rem;margin:4px 0">${escapeHtml(node.anomaly.description)}</div>
             ${!isHere ? `<div class="dim" style="font-size:0.75rem;color:var(--warn)">${escapeHtml(getRemoteActionReason(state, node.name))}</div>` : ''}
             ${node.anomaly.choices
               .map(
                 (c) => `<button type="button" style="width:100%;margin-top:5px;text-align:left;font-size:0.78rem" data-action="resolve-anomaly" data-node="${node.id}" data-choice="${escapeHtml(c.id)}" ${isHere ? '' : 'disabled'}>
                   <b>${escapeHtml(c.label)}</b> · ${escapeHtml(c.detail)}
                 </button>`,
               )
               .join('')}
           </div>`
        : '';

    return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.biome)} · ${node.entered ? configLabel : 'Unentered Signal'}</div>
          <h3>${escapeHtml(node.name)}</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <div class="stat-grid" style="grid-template-columns:1fr 1fr">
        <div class="stat-tile"><span>Distance</span><b class="num">${isHere ? '0.0 LY (Here)' : isInbound ? `${distLy} LY (Inbound)` : `${distLy} LY`}</b></div>
        <div class="stat-tile"><span>Warp Range</span><b class="num" style="color:${inWarpRange ? 'var(--accent)' : 'var(--warn)'}">${warpSpecs.maxRangeLy} LY max</b></div>
        <div class="stat-tile"><span>System State</span><b>${isInbound ? 'Approaching' : node.entered ? 'Entered' : 'Discovered'}</b></div>
        <div class="stat-tile"><span>Satellites</span><b>${node.entered ? `${sys.pois.filter((p) => p.kind === 'planet').length}P · ${moonsCount}M` : 'Uncharted'}</b></div>
      </div>
      ${warpDisabledReason && !isHere ? `<div class="warn-callout">${escapeHtml(warpDisabledReason)}</div>` : ''}
      ${anomHtml}
      <div class="drawer-actions">
        ${
          !isHere && !isInbound && dockedBeforeWarp
            ? `<button type="button" data-action="undock-station">Undock from Current Station</button>`
            : ''
        }
        ${
          !isHere && !isInbound
            ? `<button type="button" class="${canWarp ? 'primary' : ''}" data-action="warp-system" data-node="${node.id}" ${canWarp ? '' : 'disabled'}>
                 Fly to ${escapeHtml(node.name)} (${distLy} LY)
               </button>`
            : ''
        }
        <button type="button" class="${isHere ? 'primary' : ''}" data-action="enter-system" data-node="${node.id}" ${(node.entered || isHere) && !state.shipTravel ? '' : 'disabled'} title="${node.entered ? 'Open Local System Map' : 'Arrive here first to enter this system'}">
          ${isHere ? `Open ${escapeHtml(node.name)} System Map` : node.entered && !state.shipTravel ? `Open ${escapeHtml(node.name)} System Map` : 'Arrive First to Enter System'}
        </button>
        ${
          stationPoi && isHere && isDockedAt(state, node.id, stationPoi.id)
            ? `<button type="button" data-action="open-popup" data-popup="cargo" data-target="station:${state.sector.depth}:${node.id}:${escapeHtml(stationPoi.id)}" data-push-back="true">
                 Transfer Station Storage
               </button>`
            : ''
        }
        <button type="button" data-action="inspect-node" data-node="${node.id}" data-push-back="true">Full Ops &amp; Probes</button>
      </div>
    `;
  }

  // System POI selected
  if (selection.kind === 'poi') {
    const node = state.sector.nodes.find((n) => n.id === selection.nodeId);
    const poi = node && getOrbitalPoi(node, selection.poiId, state.calendar.simTimeMs);
    if (!node || !poi) return '';
    const isHere = isShipStationedAt(state, node.id);
    const remoteReason = getRemoteActionReason(state, node.name);
    const dockedHere = isDockedAt(state, node.id, poi.id);
    const dockedElsewhere = isDockedAt(state, node.id) && !dockedHere;
    const flyingHere = state.localFlight?.nodeId === node.id && state.localFlight.targetPoiId === poi.id;
    const flyingOther = Boolean(state.localFlight && !flyingHere);
    const inApproach = isWithinApproachRange(state, node.id, poi.id);
    const inDockRange = poi.kind === 'base' ? isWithinDockingRange(state, node.id, poi.id) : false;
    const distPx = getDistanceToPoi(state, node.id, poi.id);
    const rangeLimit = poi.kind === 'base' ? getPoiDockingRangePx(poi) : getPoiApproachRangePx(poi);
    const withinOpRange = poi.kind === 'base' ? inDockRange : inApproach;
    const enginesPowered = true;
    const flyPct =
      flyingHere && state.localFlight
        ? Math.min(100, Math.round((state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs)) * 100))
        : 0;
    const canOperateLocal = isHere && !dockedElsewhere && !state.localFlight && inApproach;

    const poiAccessBanner = !isHere
      ? `<div class="warn-callout">${escapeHtml(remoteReason)}</div>`
      : flyingHere
        ? `<div class="warn-callout" style="border-color:rgba(100,244,223,0.45)">Approaching ${escapeHtml(poi.name)} (<span class="num" data-bind="local-flight-pct">${flyPct}%</span>) — operations unlock on arrival.</div>`
        : dockedElsewhere
          ? `<div class="warn-callout">Currently docked at another station. Undock before flying to ${escapeHtml(poi.name)}.</div>`
          : poi.kind === 'base' && !dockedHere
            ? !inDockRange
              ? `<div class="warn-callout">Distance ${Math.round(distPx ?? 0)}u (docking range ${rangeLimit}u). Fly within range before docking.</div>`
              : `<div class="warn-callout" style="border-color:rgba(100,244,223,0.45)">Within docking range (${Math.round(distPx ?? 0)}u / ${rangeLimit}u). Dock to access station services &amp; storage.</div>`
            : poi.kind !== 'base' && !inApproach
              ? `<div class="warn-callout">Distance ${Math.round(distPx ?? 0)}u (approach range ${rangeLimit}u). Fly within approach range to interact.</div>`
              : '';

    const localFlightBtn = !isHere || dockedHere
      ? ''
      : dockedElsewhere
        ? `<button type="button" data-action="undock-station">Undock from Current Station</button>`
        : flyingHere
          ? `<button type="button" disabled>Approaching ${escapeHtml(poi.name)} (<span class="num" data-bind="local-flight-pct">${flyPct}%</span>)</button>`
          : !withinOpRange
            ? `<button type="button" class="${enginesPowered ? 'primary' : ''}" data-action="fly-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${enginesPowered ? '' : 'disabled'}>
                 ${enginesPowered ? `Fly to ${escapeHtml(poi.name)} (${Math.round(distPx ?? 0)}u)` : 'Engines Offline (Check Power)'}
               </button>`
            : '';

    if (poi.kind === 'moon' || poi.kind === 'planet') {
      const exploredLabel = poi.explored ? 'Surveyed' : 'Unsurveyed';
      const parentPlanet = poi.parentPlanetId ? node.system.pois.find((p) => p.id === poi.parentPlanetId) : undefined;
      const hub = poi.hub;
      const marketAccess = hub ? evaluateMarketAccess(state, node.id, poi.id) : null;
      const commercialKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
      const activeMission = state.missions.find((m) => m.scope === 'system' && m.nodeId === node.id && m.poiId === poi.id);
      const probeCount = poi.probeSurveyCount ?? (poi.probeSurveyed ? 1 : 0);
      const probeStatusText = activeMission
        ? `${activeMission.kind === 'crew' ? 'Crew' : 'Probe'} En Route (${formatDuration(Math.max(0, (activeMission.endTime - now) / 1000))})`
        : probeCount > 0
          ? `Recon Complete (${probeCount}×)`
          : 'Not Yet Probed';
      const installationsLabel = !poi.installationsRevealed && !hub?.outpostSettled
        ? 'Unknown (Survey Reveals)'
        : hub?.outpostSettled
          ? `Outpost Lv.${hub.outpostLevel}${commercialKnown ? ` · ${hub.archetype} Hub` : ''}`
          : commercialKnown && hub
            ? `${hub.archetype} Hub`
            : 'No Pre-Existing Market';
      const marketStatusText = commercialKnown && hub
        ? marketAccess?.allowed
          ? `Open (${formatNum(hub.market.creditReserve ?? 900)} CR Liquidity)`
          : marketAccess?.reason || 'Locked'
        : poi.explored
          ? 'None Discovered'
          : 'Unconfirmed';
      const bodyDescription =
        !poi.explored && poi.kind === 'planet'
          ? `Uncharted planet in ${node.name}. Survey up close to uncover deposits, settlements, or markets.`
          : commercialKnown && hub
            ? generateSettlementProfile(poi, state.sector.seed, node.id).marketReason
            : poi.description;
      const canSettle =
        hub &&
        !hub.outpostSettled &&
        canOperateLocal &&
        state.credits >= INITIAL_PRICES.outpost.settleCredits &&
        getUnreservedGoodQty(state, 'rations') >= INITIAL_PRICES.outpost.settleRations &&
        getUnreservedGoodQty(state, 'water') >= INITIAL_PRICES.outpost.settleWater;

      const outpostView = hub?.outpostSettled
        ? getLocationInventoryView(state, { kind: 'outpost', depth: state.sector.depth, nodeId: node.id, poiId: poi.id })
        : null;
      const outpostCaps = hub?.outpostSettled ? getOutpostCapabilities(poi) : [];
      const outpostRecipes = hub?.outpostSettled
        ? ACTIVITY_RECIPES.filter((r) => r.locationKind === 'outpost')
        : [];

      const deposits = poi.deposits || [];
      const depositSummaryHtml =
        deposits.length > 0
          ? `<div class="stat-tile" style="margin:6px 0">
               <span>Natural Deposits (${deposits.length})</span>
               ${deposits
                 .map((d) => {
                   if (!poi.explored && d.surveyState === 'unscanned') {
                     return `<div class="dim" style="font-size:0.76rem">• Unsurveyed Geological Vein — run Surface Survey</div>`;
                   }
                   const gName = getGoodDef(d.resourceId).name;
                   const badge = d.depleted
                     ? `<span class="state-chip crit">DEPLETED</span>`
                     : `<span class="num">${d.remainingQuantity}/${d.initialQuantity}u</span>`;
                   return `<div class="dim" style="font-size:0.76rem;display:flex;justify-content:space-between;gap:6px"><span>• ${escapeHtml(gName)} (Q${d.quality})</span>${badge}</div>`;
                 })
                 .join('')}
             </div>`
          : '';
      const facList = poi.facilities || [];
      const activeJobs = facList.filter((f) => f.activeJob && f.activeJob.status !== 'completed').length;
      const facSummaryHtml =
        !EXPLORATION_FOCUS && facList.length > 0
          ? `<div class="dim" style="font-size:0.76rem;margin-bottom:6px">
               <b>Infrastructure:</b> ${facList.length} Facility module(s)${poi.locationPower ? ` · Power ${poi.locationPower.allocatedMw}/${poi.locationPower.supplyMw} MW` : ''}${activeJobs > 0 ? ` · <b style="color:var(--accent)">${activeJobs} Job(s) Active</b>` : ''}
             </div>`
          : '';

      return `
        <div class="drawer-head">
          <div>
            <div class="popup-kicker">${poi.kind === 'moon' ? `Moon of ${escapeHtml(parentPlanet?.name || node.name)}` : 'Planetary Body'} · (${Math.round(poi.x)}, ${Math.round(poi.y)})</div>
            <h3>${escapeHtml(poi.name)}</h3>
          </div>
          <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
        </div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Surface Survey</span><b style="color:${poi.explored ? 'var(--accent)' : 'var(--warn)'}">${exploredLabel}</b></div>
          <div class="stat-tile"><span>Installations</span><b>${escapeHtml(installationsLabel)}</b></div>
          <div class="stat-tile"><span>Probe Recon</span><b style="color:${probeCount > 0 ? 'var(--accent)' : 'var(--dim)'}">${escapeHtml(probeStatusText)}</b></div>
          <div class="stat-tile"><span>Resource Potential</span><b class="num">x${poi.yieldMult} · +${poi.dataBonus} Data</b></div>
          ${commercialKnown && hub ? `<div class="stat-tile" style="grid-column:span 2"><span>Commercial Market</span><b style="font-size:0.82rem;color:${marketAccess?.allowed ? 'var(--accent)' : 'var(--dim)'}">${escapeHtml(marketStatusText)}</b></div>` : ''}
        </div>
        ${depositSummaryHtml}
        ${facSummaryHtml}
        <p class="dim" style="font-size:0.82rem">${escapeHtml(bodyDescription)}</p>
        ${poiAccessBanner}
        <div class="drawer-actions">
          ${localFlightBtn}
          ${
            poi.explored
              ? `<div class="stat-tile"><span>Surface Survey Status</span><b style="color:var(--accent)">Survey Complete · Initial samples logged</b></div>`
              : `<button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="explore-celestial" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? '' : 'disabled'}>
                   Survey Surface &amp; Collect Samples (+${poi.dataBonus} Data)
                 </button>`
          }
          <button type="button" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-push-back="true">
            ${commercialKnown ? 'Open Hub Market &amp; Reconnaissance' : 'Open Surface Intel &amp; Probe Dispatch'}
          </button>
          ${
            !EXPLORATION_FOCUS && hub && !hub.outpostSettled
              ? `<button type="button" class="${canSettle ? 'primary' : ''}" data-action="settle-outpost" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canSettle ? '' : 'disabled'}>
                   Settle Outpost (${INITIAL_PRICES.outpost.settleCredits} CR, 2 Rat, 2 Wat)
                 </button>`
              : ''
          }
          ${
            !EXPLORATION_FOCUS && outpostView
              ? `<button type="button" data-action="open-popup" data-popup="cargo" data-target="${escapeHtml(outpostView.key)}" data-push-back="true" ${canOperateLocal ? '' : 'disabled'}>
                   Outpost Storage (${outpostView.usedCapacity}/${outpostView.maxCapacity}u)
                 </button>`
              : ''
          }
        </div>
        ${
          !EXPLORATION_FOCUS && outpostRecipes.length > 0
            ? `<div class="popup-kicker" style="margin-top:8px">Outpost Operations</div>` +
              outpostRecipes
                .map((r) => {
                  const el = evaluateRecipeEligibility(state, r, poi, outpostCaps, isHere, node.id);
                  return `
                    <div class="mini-recipe">
                      <div>
                        <b>${escapeHtml(r.title)}</b>
                        <div class="dim" style="font-size:0.74rem">${el.canStartNow ? `${r.creditsCost} CR · Ready` : escapeHtml(el.missingReasons[0] || '')}</div>
                      </div>
                      <button type="button" class="${el.canStartNow ? 'primary' : ''}" style="min-height:32px;padding:4px 10px;font-size:0.76rem" data-action="start-activity" data-recipe="${r.id}" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-offset="0" ${el.canStartNow ? '' : 'disabled'}>Start</button>
                    </div>
                  `;
                })
                .join('')
            : ''
        }
      `;
    }

    if (poi.kind === 'base' && poi.station) {
      const st = poi.station;
      const isAnchor = isHeliosAnchorStation(state.sector.depth, node.id, poi.id);
      const caps = getStationCapabilities(poi);
      const stView = getLocationInventoryView(state, { kind: 'station', depth: state.sector.depth, nodeId: node.id, poiId: poi.id });
      const dockCdSec = Math.max(8, INITIAL_PRICES.station.dockCooldownSec - (st.level - 1) * 2);
      const dockRem = st.lastDockAt > 0 ? Math.max(0, Math.ceil((st.lastDockAt + dockCdSec * 1000 - now) / 1000)) : 0;
      const stRecipes = ACTIVITY_RECIPES.filter((r) => r.locationKind === 'station');
      const canDockBtn = isHere && !dockedElsewhere && !flyingHere && !flyingOther && inDockRange;

      const stFacilities = poi.facilities || [];
      const stPower = poi.locationPower;
      const stRunning = stFacilities.filter((f) => f.activeJob && f.activeJob.status === 'running').length;
      const storageRightLabel = isAnchor
        ? 'League Leased Starter'
        : st.claimed
          ? 'Player Owned'
          : stView?.storageRights === 'withdraw_only'
            ? 'Withdraw Only (Unclaimed)'
            : 'Locked (Unclaimed)';

      const settlement = generateSettlementProfile(poi, state.sector.seed, node.id);
      const leadContact = settlement.contacts[0];
      return `
        <div class="drawer-head">
          <div>
            <div class="popup-kicker">${escapeHtml(settlement.archetypeLabel)} · Mk.${st.level}${dockedHere ? ' · DOCKED' : ''}</div>
            <h3>${escapeHtml(poi.name)}</h3>
          </div>
          <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
        </div>
        <div class="settlement-drawer-note">
          <p class="settlement-motto">“${escapeHtml(settlement.motto)}”</p>
          <p class="dim" style="font-size:0.78rem;margin:4px 0 0">${escapeHtml(settlement.marketReason)}</p>
          ${leadContact ? `<div class="dim" style="font-size:0.73rem;margin-top:4px">Contact: <b>${escapeHtml(leadContact.name)}</b> · ${escapeHtml(leadContact.role)}</div>` : ''}
        </div>
        <div class="cap-strip">
          ${caps.map((c) => `<span class="cap-tag">${escapeHtml(CAPABILITY_LABELS[c])}</span>`).join('')}
        </div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Station Storage</span><b class="num">${stView ? `${stView.usedCapacity}/${stView.maxCapacity}u` : 'N/A'}</b><div class="dim" style="font-size:0.72rem">${escapeHtml(storageRightLabel)}</div></div>
          <div class="stat-tile"><span>Docking &amp; Power</span><b>${dockedHere ? 'Docked' : st.claimed ? 'Owned' : isAnchor ? 'League Starter' : 'Neutral Dock'}</b><div class="dim num" style="font-size:0.72rem">${stPower ? `${stPower.allocatedMw}/${stPower.supplyMw} MW · ${stFacilities.length} Fac (${stRunning} Run)` : `${stFacilities.length} Facilities`}</div></div>
        </div>
        ${poiAccessBanner}
        <div class="drawer-actions">
          ${localFlightBtn}
          ${
            dockedHere
              ? `<button type="button" class="primary" data-action="undock-station">Undock from ${escapeHtml(poi.name)}</button>
                 <button type="button" data-action="dock-station" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${dockRem > 0 ? 'disabled' : ''}>
                   ${dockRem > 0 ? `Recharge Bay Cooling (${dockRem}s)` : 'Repair Hull &amp; Recharge Warp'}
                 </button>`
              : `<button type="button" class="${canDockBtn ? 'primary' : ''}" data-action="dock-station" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canDockBtn ? '' : 'disabled'}>
                   ${!isHere ? 'Dock at Station (Remote)' : !inDockRange ? 'Dock at Station (Approach First)' : dockRem > 0 ? 'Dock at Station (No Recharge)' : 'Dock &amp; Recharge'}
                 </button>`
          }
          <button type="button" data-action="open-popup" data-popup="cargo" data-target="station:${state.sector.depth}:${node.id}:${escapeHtml(poi.id)}" data-push-back="true" ${dockedHere ? '' : 'disabled'}>
            Transfer Ship ↔ Station Storage
          </button>
          <button type="button" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-push-back="true">
            Full Station Console (${EXPLORATION_FOCUS ? 'Market &amp; Contracts' : 'Refinery &amp; Contracts'})
          </button>
        </div>
        ${EXPLORATION_FOCUS ? '' : `<details class="disclosure-panel" style="margin-top:8px">
          <summary>Facility Operations (${stRecipes.length} Recipes)</summary>
          <div class="disclosure-body">
            ${stRecipes
              .map((r) => {
                const el = evaluateRecipeEligibility(state, r, poi, caps, isHere, node.id);
                return `
                  <div class="mini-recipe">
                    <div>
                      <b>${escapeHtml(r.title)}</b>
                      <div class="dim" style="font-size:0.74rem">${el.canStartNow ? `${r.creditsCost} CR · Ready` : escapeHtml(el.missingReasons[0] || '')}</div>
                    </div>
                    <button type="button" class="${el.canStartNow ? 'primary' : ''}" style="min-height:30px;padding:3px 8px;font-size:0.75rem" data-action="start-activity" data-recipe="${r.id}" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-offset="0" ${el.canStartNow ? '' : 'disabled'}>Start</button>
                  </div>
                `;
              })
              .join('')}
          </div>
        </details>`}
      `;
    }

    // Asteroid belt / Deposit / Encounter
    const fieldDepositsHtml = renderPoiDepositsSectionHtml(poi);

    return `
      <div class="drawer-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.name)} · ${escapeHtml(poi.subtitle)}</div>
          <h3>${escapeHtml(poi.name)}</h3>
        </div>
        <button type="button" class="drawer-close" data-action="close-overlay" aria-label="Close inspector">✕</button>
      </div>
      <p class="dim" style="font-size:0.82rem">${escapeHtml(poi.description)}</p>
      ${fieldDepositsHtml}
      ${poiAccessBanner}
      <div class="drawer-actions">
        ${localFlightBtn}
        ${
          poi.kind === 'deposit'
            ? `<button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="quick-collect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? '' : 'disabled'}>Tractor Collect Deposit</button>`
            : poi.kind === 'asteroids'
              ? `<button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="start-mining-cards" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? '' : 'disabled'}>Launch Rolling Mining Run</button>`
              : `<button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="start-encounter-cards" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" ${canOperateLocal ? '' : 'disabled'}>Open Encounter Deck</button>`
        }
        <button type="button" data-action="inspect-poi" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-push-back="true">Open Detailed Operations</button>
      </div>
    `;
  }

  return '';
}

export function renderPowerSectionHtml(state: GameState): string {
  const snap = evaluatePowerNetwork(state);
  const net = state.powerNetwork;
  const profiles: Array<{ id: PowerProfileId; label: string }> = [
    { id: 'balanced', label: 'Balanced' },
    { id: 'combat', label: 'Combat' },
    { id: 'exploration', label: 'Exploration' },
    { id: 'emergency', label: 'Emergency' },
    { id: 'custom', label: 'Custom' },
  ];

  const bottleneckClass =
    snap.bottleneck === 'reactor_offline' || snap.bottleneck === 'reserve_empty'
      ? 'danger'
      : snap.bottleneck === 'none'
        ? 'ok'
        : 'warn';

  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const dockedSt = isDockedAt(state, curNode.id)
    ? curNode?.system?.pois.find((p) => p.id === state.dockedStation?.poiId)
    : undefined;
  const curStation = dockedSt || curNode?.system?.pois.find((p) => p.kind === 'base' && p.station);
  const stCaps: FacilityCapability[] = curStation
    ? getStationCapabilities(curStation)
    : ['ordinary_engineering'];

  const repairRecipe = ACTIVITY_RECIPES.find((r) => r.id === 'ship_reactor_repair');
  const repairEl = repairRecipe
    ? evaluateRecipeEligibility(state, repairRecipe, curStation, stCaps, !state.shipTravel, curNode.id)
    : null;

  return `
    <div class="status-banner ${bottleneckClass}">
      <div>
        <b>Network Status (${snap.bottleneck.replace('_', ' ').toUpperCase()})</b>
        <div style="font-size:0.82rem">${escapeHtml(snap.bottleneckSummary)}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${
          net.reactor.damagePct > 0
            ? `<button type="button" class="${repairEl?.canStartNow ? 'primary' : ''}" style="min-height:32px;padding:4px 9px;font-size:0.78rem" data-action="start-activity" data-recipe="ship_reactor_repair" data-node="${curNode.id}" ${curStation ? `data-poi="${escapeHtml(curStation.id)}"` : ''} data-offset="0" ${repairEl?.canStartNow ? '' : 'disabled'} title="${escapeHtml(repairEl?.missingReasons[0] || '')}">
                 Repair Core (2h)
               </button>`
            : ''
        }
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-tile">
        <span>Reactor Output</span>
        <b class="num">${snap.reactorEffectiveMw} / ${snap.reactorMaxMw} MW</b>
      </div>
      <div class="stat-tile">
        <span>Distributor Delivered</span>
        <b class="num">${snap.deliveredMw} / ${snap.distributorCapMw} MW</b>
      </div>
      <div class="stat-tile">
        <span>Reserve Storage</span>
        <b class="num">${Math.round(snap.reserveCurrent)} / ${snap.reserveMax} MWs</b>
      </div>
    </div>

    <div class="popup-kicker">Power Priority Profile (Load Shedding)</div>
    <div class="tab-strip" style="margin-bottom:10px">
      ${profiles
        .map(
          (p) => `<button type="button" class="${net.activeProfile === p.id ? 'active' : ''}" data-action="set-power-profile" data-profile="${p.id}">${p.label}</button>`,
        )
        .join('')}
    </div>
    <div class="dim" style="font-size:0.79rem;margin-bottom:10px">
      ${net.activeProfile === 'custom' ? 'Custom priority order active — expand module order below to adjust.' : escapeHtml(POWER_PROFILES[net.activeProfile].desc)}
    </div>

    <details class="disclosure-panel" ${net.activeProfile === 'custom' || snap.bottleneck !== 'none' ? 'open' : ''}>
      <summary>Module Power Allocation &amp; Priority Order (${snap.allocations.filter((a) => a.powered).length}/${snap.allocations.length} Active · Rel Mk.${net.reactor.reliabilityLevel})</summary>
      <div class="disclosure-body">
        <div class="dim" style="font-size:0.76rem;margin-bottom:6px">Total Demand: ${snap.totalDemandMw} MW · Reserve Net: ${snap.reserveNetRateMw >= 0 ? '+' : ''}${snap.reserveNetRateMw} MW/s · Eff Mk.${net.reactor.efficiencyLevel}</div>
        ${snap.allocations
          .map((a) => {
            const meta = POWER_MODULES[a.id];
            return `
              <div class="row-item" style="padding:8px 0">
                <div style="min-width:0">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span class="rank-badge num">#${a.priorityRank}</span>
                    <b>${escapeHtml(a.name)}</b>
                    <span class="state-chip ${a.powered ? 'on' : meta.criticalIfUnpowered ? 'crit' : 'off'}">
                      ${a.powered ? 'POWERED' : 'SHED'}
                    </span>
                    <span class="dim num">${a.demandMw} MW</span>
                  </div>
                  <div class="dim" style="font-size:0.77rem">${escapeHtml(a.shutdownReason || meta.summary)}</div>
                </div>
                <div style="display:flex;gap:4px">
                  <button type="button" style="min-height:30px;padding:2px 8px;font-size:0.76rem" data-action="move-power-prio" data-module="${a.id}" data-dir="-1" ${a.priorityRank === 1 ? 'disabled' : ''}>▲</button>
                  <button type="button" style="min-height:30px;padding:2px 8px;font-size:0.76rem" data-action="move-power-prio" data-module="${a.id}" data-dir="1" ${a.priorityRank === snap.allocations.length ? 'disabled' : ''}>▼</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </details>

    <details class="disclosure-panel" style="margin-top:10px">
      <summary>Ship &amp; Power Modular Upgrades (${ACTIVITY_RECIPES.filter((r) => r.locationKind === 'ship').length} Available)</summary>
      <div class="disclosure-body">
        <div class="prod-card-list">
          ${ACTIVITY_RECIPES.filter((r) => r.locationKind === 'ship')
            .map((r) => renderProductionRecipeCard(state, r, curStation, stCaps, !state.shipTravel, curNode.id, { showSchedule: true }))
            .join('')}
        </div>
      </div>
    </details>
  `;
}

export function renderCargoTransfersPopupHtml(
  state: GameState,
  _targetKeyParam: string | undefined,
  qty: number,
  backLabel?: string | null,
  detailId?: string,
): { html: string; narrow: boolean; hasDrawer: boolean } {
  const views = listAllLocationInventories(state);
  const ship = views.find((v) => v.kind === 'ship')!;
  const dock = isDockedAt(state)
    ? views.find((v) => v.ref.kind === 'station' && v.ref.nodeId === state.currentNodeId &&
        v.ref.poiId === state.dockedStation?.poiId && v.reachableForTransfer)
    : undefined;
  const pct = Math.min(100, Math.round(ship.usedCapacity / Math.max(1, ship.maxCapacity) * 100));
  let drawerHtml: string | null = null;
  if (detailId?.startsWith('good:')) {
    const id = detailId.slice(5) as GoodId;
    const good = getGoodDef(id);
    if (good) {
      const available = getAvailableQtyAtLocation(ship, id);
      const held = Math.floor(ship.held[id] || 0);
      const dockStock = dock ? getAvailableQtyAtLocation(dock, id) : 0;
      const storeMax = dock?.canDeposit ? Math.min(available, Math.floor((dock.maxCapacity - dock.usedCapacity) / good.weight)) : 0;
      const loadMax = dock?.canWithdraw ? Math.min(dockStock, Math.floor((ship.maxCapacity - ship.usedCapacity) / good.weight)) : 0;
      const max = Math.min(15, Math.max(available, storeMax, loadMax));
      const amount = Math.max(1, Math.min(qty, max));
      drawerHtml = `
        ${renderDetailCloseHeader('Resource details')}
        <div class="cargo-detail-art" style="--resource-color:${good.color}">${goodIllustrationSvg(id, 96)}</div>
        <h3>${escapeHtml(good.name)}</h3>
        <div class="cargo-detail-meta">${good.rarity} · ${good.weight} t per unit</div>
        <p>${escapeHtml(good.description)}</p>
        <div class="cargo-detail-section"><b>Uses</b><p>${escapeHtml(good.usage)}</p></div>
        <div class="cargo-detail-section"><b>Found or produced</b><p>${escapeHtml(good.origin)}</p></div>
        ${held > available ? `<p class="dim">Reserved: ${held - available}</p>` : ''}
        ${max > 0 ? `<div class="cargo-detail-actions">
          <div class="slider-row cargo-quantity">
            <label for="cargo-quantity">Quantity</label>
            <input id="cargo-quantity" type="range" min="1" max="${max}" value="${amount}" data-action="trade-slider"/>
            <b class="num">${amount}</b>
          </div>
          ${storeMax > 0 && dock ? `<button type="button" class="primary" data-cargo-label="Store" data-cargo-max="${storeMax}" data-action="transfer-good" data-from="ship" data-to="${escapeHtml(dock.key)}" data-good="${id}" data-qty="${Math.min(amount, storeMax)}">Store ${Math.min(amount, storeMax)}</button>` : ''}
          ${loadMax > 0 && dock ? `<button type="button" class="primary" data-cargo-label="Load" data-cargo-max="${loadMax}" data-action="transfer-good" data-from="${escapeHtml(dock.key)}" data-to="ship" data-good="${id}" data-qty="${Math.min(amount, loadMax)}">Load ${Math.min(amount, loadMax)}</button>` : ''}
          ${available > 0 ? `<button type="button" class="danger" data-cargo-label="Jettison" data-cargo-max="${available}" data-action="ask-jettison-cargo" data-good="${id}" data-qty="${Math.min(amount, available)}">Jettison ${Math.min(amount, available)}</button>` : ''}
        </div>` : ''}
      `;
    }
  }
  const mainHtml = `
    <div class="popup-head"><div><div class="popup-kicker">Ship inventory</div><h2>Cargo Hold</h2></div>
      ${renderOverlayControls(backLabel, 'Close')}</div>
    <div class="cargo-capacity-panel">
      <div class="cargo-capacity-heading">
        <div><span class="cargo-caption">Hold capacity</span><strong class="num">${ship.usedCapacity} / ${ship.maxCapacity} t</strong></div>
        <span class="cargo-free-capacity num">${Math.max(0, ship.maxCapacity - ship.usedCapacity)} t free</span>
      </div>
      <div class="cargo-capacity-track" role="progressbar" aria-label="Cargo capacity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    </div>
    <div class="cargo-resource-heading"><h3>Resources</h3><span>Select a card for details</span></div>
    <div class="cargo-resource-grid" aria-label="Cargo resources">
      ${GOODS_LIST.map((g) => {
        const held = Math.floor(ship.held[g.id] || 0);
        const open = detailId === `good:${g.id}`;
        return `<button type="button" class="cargo-resource-card ${held ? 'has-stock' : ''} ${open ? 'active' : ''}" style="--resource-color:${g.color}" data-action="toggle-detail" data-detail="good:${g.id}" aria-expanded="${open}">
          <span class="cargo-resource-art" aria-hidden="true">${goodIllustrationSvg(g.id)}</span>
          <span class="cargo-resource-name">${escapeHtml(g.name)}</span>
          <span class="cargo-resource-qty num">${held} in hold</span>
        </button>`;
      }).join('')}
    </div>
  `;
  const wrapped = wrapWithDrawer(mainHtml, drawerHtml);
  return { html: wrapped.html, hasDrawer: wrapped.hasDrawer, narrow: false };
}

export function renderCalendarPopupHtml(state: GameState, backLabel?: string | null): { html: string; narrow: boolean; hasDrawer: boolean } {
  const parts = getStarwardDateParts(state.calendar.simTimeMs);
  const speeds: Array<{ s: SimSpeed; lbl: string }> = [
    { s: 0, lbl: 'Pause ||' },
    { s: 1, lbl: '1×' },
    { s: 2, lbl: '2×' },
  ];
  const curNode = state.sector.nodes.find((n) => n.id === state.currentNodeId) || state.sector.nodes[0];
  const dockedSt = isDockedAt(state, curNode.id)
    ? curNode?.system?.pois.find((p) => p.id === state.dockedStation?.poiId)
    : undefined;
  const curStation = dockedSt || curNode?.system?.pois.find((p) => p.kind === 'base' && p.station);
  const stCaps: FacilityCapability[] = curStation
    ? getStationCapabilities(curStation)
    : ['ordinary_engineering'];

  const activeList = state.activities.filter((a) => a.status === 'active' || a.status === 'scheduled');
  const recentDone = state.activities.filter((a) => a.status === 'completed' || a.status === 'cancelled').slice(0, 6);

  const cycleCells = Array.from({ length: CYCLES_PER_PERIOD }, (_, i) => {
    const cNum = i + 1;
    const isToday = cNum === parts.cycle;
    const isPast = cNum < parts.cycle;
    const weekStart = i % CYCLES_PER_WEEK === 0;
    const hasScheduled = state.activities.some(
      (a) => a.status === 'scheduled' && getStarwardDateParts(a.scheduledStartSimMs).cycle === cNum && getStarwardDateParts(a.scheduledStartSimMs).period === parts.period,
    );
    return `<div class="cal-cell ${isToday ? 'today' : isPast ? 'past' : ''} ${weekStart ? 'week-edge' : ''}">
      <span class="num">${cNum}</span>
      ${hasScheduled ? '<i class="cal-dot" title="Scheduled Activity"></i>' : ''}
    </div>`;
  }).join('');

  return {
    narrow: false,
    hasDrawer: false,
    html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Starward Galactic Calendar · Offline Cap 24h (1× Sim)</div>
          <h2 class="num">${formatStarwardClock(state.calendar.simTimeMs)}</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>

      <div class="stat-grid">
        <div class="stat-tile"><span>Year · Period</span><b class="num">Y${String(parts.year).padStart(3, '0')} · P${parts.period}/12</b></div>
        <div class="stat-tile"><span>Cycle · Week</span><b class="num">C${parts.cycle}/${CYCLES_PER_PERIOD} (W${parts.weekOfPeriod})</b></div>
        <div class="stat-tile"><span>Clock Format</span><b class="num">20h · 100m · 100s</b></div>
        <div class="stat-tile"><span>Sim Speed</span><b>${state.calendar.pausedByCriticalEvent ? 'PAUSED (CRIT)' : state.calendar.speed === 0 ? 'PAUSED' : `${state.calendar.speed}× Real-to-Sim`}</b></div>
      </div>

      <div class="row-item">
        <div><b>Simulation Speed Controls</b><div class="dim">1 Cycle = 30m real @ 1×</div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${speeds
            .map(
              (sp) => `<button type="button" class="${state.calendar.speed === sp.s ? 'primary' : ''}" style="min-height:34px;padding:4px 10px" data-action="set-speed" data-speed="${sp.s}">${sp.lbl}</button>`,
            )
            .join('')}
        </div>
      </div>

      <div class="row-item">
        <div>
          <b>Scheduled Start Behavior While Offline</b>
          <div class="dim">Materials reserve immediately on schedule; credits charge on start.</div>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" class="${state.calendar.offlineScheduledBehavior === 'execute' ? 'primary' : ''}" style="min-height:34px;padding:4px 10px;font-size:0.8rem" data-action="set-offline-behavior" data-mode="execute">Execute Auto</button>
          <button type="button" class="${state.calendar.offlineScheduledBehavior === 'wait' ? 'primary' : ''}" style="min-height:34px;padding:4px 10px;font-size:0.8rem" data-action="set-offline-behavior" data-mode="wait">Wait for Return</button>
        </div>
      </div>

      <div class="popup-kicker" style="margin-top:8px">Period ${parts.period} Calendar Grid (7-Cycle Weeks highlighted)</div>
      <div class="cal-grid">${cycleCells}</div>

      <div class="popup-kicker" style="margin-top:12px">Active &amp; Scheduled Activity Queue (${activeList.length})</div>
      ${
        activeList.length === 0
          ? `<div class="dim" style="padding:8px 0">No active or scheduled activities. Pick an operation below to run immediately or schedule ahead.</div>`
          : activeList
              .map((act) => {
                const pct = act.status === 'active' ? Math.round((act.progressSimMs / Math.max(1, act.durationSimMs)) * 100) : 0;
                const mats = Object.entries(act.reservedMaterials)
                  .map(([gid, q]) => `${q}x ${getGoodDef(gid as GoodId).name}`)
                  .join(', ');
                return `
                  <div class="stat-tile" style="margin-bottom:8px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <span>${act.status === 'active' ? `RUNNING (${pct}%)` : `SCHEDULED · ${formatStarwardDateShort(act.scheduledStartSimMs)}`} · ${escapeHtml(act.facilityLabel)}</span>
                      ${
                        act.status === 'scheduled'
                          ? `<button type="button" class="danger" style="min-height:28px;padding:2px 8px;font-size:0.74rem" data-action="cancel-activity" data-id="${escapeHtml(act.id)}">Cancel &amp; Refund</button>`
                          : ''
                      }
                    </div>
                    <b>${escapeHtml(act.title)}</b>
                    <div class="dim" style="font-size:0.76rem">
                      ${act.status === 'active' ? `Remaining ~${formatStarwardDuration(Math.max(0, act.durationSimMs - act.progressSimMs))}` : `Reserved: ${mats || 'None'} · Cost on Start: ${act.creditsCost} CR`}
                      ${act.offlineTriggerNote ? ` · <b style="color:var(--warn)">${escapeHtml(act.offlineTriggerNote)}</b>` : ''}
                    </div>
                    ${act.status === 'active' ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}
                  </div>
                `;
              })
              .join('')
      }

      <div class="popup-kicker" style="margin-top:12px">Schedule Facility Operations at ${escapeHtml(curNode.name)}</div>
      <div class="prod-card-list">
        ${ACTIVITY_RECIPES.filter((r) => r.locationKind !== 'outpost')
          .map((r) => renderProductionRecipeCard(state, r, curStation, stCaps, !state.shipTravel, curNode.id, { showSchedule: true }))
          .join('')}
      </div>

      ${
        recentDone.length > 0
          ? `<div class="popup-kicker" style="margin-top:12px">Recent Completed / Cancelled</div>` +
            recentDone
              .map(
                (a) => `<div class="row-item" style="padding:5px 0"><span>${escapeHtml(a.title)}</span><span class="dim">${a.status.toUpperCase()}</span></div>`,
              )
              .join('')
          : ''
      }
    `,
  };
}

export function renderCriticalAlertsPopupHtml(state: GameState): { html: string; narrow: boolean; hasDrawer: boolean } {
  const crits = getUnacknowledgedCriticalEvents(state);
  return {
    narrow: true,
    hasDrawer: false,
    html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker" style="color:var(--danger)">Emergency Interrupt · Simulation Paused</div>
          <h2>Critical Alerts (${crits.length})</h2>
        </div>
        ${crits.length === 0 ? renderOverlayControls(null, 'Close') : ''}
      </div>
      ${
        crits.length === 0
          ? `<p class="dim">All critical alerts are cleared.</p>
             <div style="display:flex;justify-content:flex-end"><button type="button" class="primary" data-action="close-overlay">Resume</button></div>`
          : `
            <p class="dim">Simulation time is paused until you review and acknowledge these urgent alerts:</p>
            ${crits
              .map(
                (e) => `
                <div class="warn-callout" style="border-color:rgba(255,122,122,0.7);background:rgba(62,16,28,0.65);margin-bottom:8px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <b style="color:#ffd4d4">${escapeHtml(e.title)}</b>
                    <span class="dim num" style="font-size:0.74rem">${formatStarwardDateShort(e.simTimeMs)}</span>
                  </div>
                  <div class="dim" style="font-size:0.8rem;margin:4px 0">${escapeHtml(e.detail)}</div>
                  <div style="display:flex;justify-content:flex-end">
                    <button type="button" style="min-height:30px;padding:3px 9px;font-size:0.76rem" data-action="ack-critical" data-id="${escapeHtml(e.id)}">Acknowledge</button>
                  </div>
                </div>
              `,
              )
              .join('')}
            <div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px">
              <button type="button" class="primary" data-action="ack-critical" data-id="all">Acknowledge All &amp; Resume Sim</button>
            </div>
          `
      }
    `,
  };
}

export function renderEventsHistoryPopupHtml(
  state: GameState,
  _filters: EventFilterState,
  backLabel?: string | null,
): { html: string; narrow: boolean; hasDrawer: boolean } {
  return {
    narrow: true,
    hasDrawer: false,
    html: `<div class="popup-head"><h2>Alerts &amp; Activity</h2>${renderOverlayControls(backLabel, 'Close')}</div>
      <div class="drawer-actions"><button type="button" data-action="ack-all-events">Mark all read</button></div>
      ${state.events.length ? state.events.slice(0, 30).map((e) => `
        <div class="row-item"><div><b>${escapeHtml(e.title)}</b>
          <div class="dim">${escapeHtml(e.detail)}</div>
          <small class="dim">${formatStarwardDateShort(e.simTimeMs)}</small></div>
          ${!e.acknowledged ? `<button type="button" data-action="read-event" data-id="${escapeHtml(e.id)}">Read</button>` : ''}
        </div>`).join('') : '<p class="dim">No alerts yet.</p>'}`,
  };
}

export function renderOfflineSummaryPopupHtml(state: GameState): { html: string; narrow: boolean; hasDrawer: boolean } {
  const sum = state.pendingOfflineSummary;
  const prefs = state.calendar.notificationPrefs;
  const kinds: Array<{ k: ActivityKind; label: string }> = [
    { k: 'upgrade', label: 'Ship Upgrades' },
    { k: 'repair', label: 'Core Repairs' },
    { k: 'research', label: 'Research' },
    { k: 'outpost_build', label: 'Outpost Modules' },
    { k: 'processing', label: 'Ore Processing' },
  ];

  return {
    narrow: true,
    hasDrawer: false,
    html: `
      <div class="ship-log-dispatch">
        <div class="popup-head">
          <div>
            <div class="popup-kicker ship-log-kicker">Brass Telegraph · Ship’s Log</div>
            <h2>While You Were Away</h2>
          </div>
          <button type="button" class="popup-close" data-action="dismiss-offline">Close</button>
        </div>
        ${
          sum
            ? `
              <div class="stat-grid ship-log-stats">
                <div class="stat-tile"><span>Away</span><b class="num">${formatDuration(sum.elapsedRealSec)}</b>${sum.elapsedRealSec > sum.cappedRealSec ? '<div class="dim" style="font-size:0.72rem">24h log cap</div>' : ''}</div>
                <div class="stat-tile"><span>Voyage Time</span><b class="num">${formatStarwardDuration(sum.elapsedSimMs)}</b></div>
                <div class="stat-tile"><span>Logged Data</span><b class="num">+${sum.dataEarned}</b></div>
              </div>
              ${
                sum.completedActivities.length > 0
                  ? `<div class="popup-kicker ship-log-section">Finished Entries</div>` +
                    sum.completedActivities.map((a) => `<div class="row-item ship-log-entry"><b>${escapeHtml(a.title)}</b><span class="dim">${escapeHtml(a.detail)}</span></div>`).join('')
                  : ''
              }
              ${
                sum.cancelledScheduled.length > 0
                  ? `<div class="popup-kicker" style="color:var(--warn);margin-top:10px">Unfulfilled Orders</div>` +
                    sum.cancelledScheduled.map((c) => `<div class="row-item ship-log-entry"><b>${escapeHtml(c.title)}</b><span class="dim">${escapeHtml(c.reason)}</span></div>`).join('')
                  : ''
              }
              ${
                sum.runningActivities.length > 0
                  ? `<div class="popup-kicker ship-log-section">Still Underway</div>` +
                    sum.runningActivities.map((r) => `<div class="row-item ship-log-entry"><b>${escapeHtml(r.title)}</b><span class="num">${r.progressPct}%</span></div>`).join('')
                  : ''
              }
            `
            : `<p class="dim">The logbook is quiet—nothing new to report yet.</p>`
        }

        <details class="ship-log-settings">
          <summary>Log filter settings</summary>
          <div class="ship-log-filter-row">
            ${kinds
              .map(
                (x) => `<button type="button" class="${prefs[x.k] ? 'primary' : 'muted-btn'}" data-action="toggle-notif-pref" data-kind="${x.k}">${prefs[x.k] ? '✓ ' : ''}${x.label}</button>`,
              )
              .join('')}
          </div>
        </details>

        <div class="ship-log-actions">
          <button type="button" class="primary" data-action="dismiss-offline">Back to the Helm</button>
        </div>
      </div>
    `,
  };
}

export function renderPrototypeNotePopupHtml(backLabel?: string | null): { html: string; narrow: boolean; hasDrawer: boolean } {
  return {
    narrow: false,
    hasDrawer: false,
    html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Architecture &amp; Reconciliation Reference</div>
          <h2>Starward Full Prototype Notes</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>
      <div class="entity-card" style="margin-bottom:10px">
        <b>Active Prototype Loops (Implemented &amp; Testable)</b>
        <div class="dim" style="font-size:0.82rem;line-height:1.55">
          • <b>Fog &amp; Discovery:</b> Sector 1 begins with only Helios Anchor revealed; automatic system discovery is disabled.<br/>
          • <b>Lazy Solar Systems &amp; Moons:</b> Systems generate deterministically on first warp entry (Single, Binary, Ternary, or Black Hole) with independently selectable Moons.<br/>
          • <b>Power Network:</b> Single Reactor (Output/Efficiency/Reliability/Damage), Distributor Limit, Reserve, and 4 preset + Custom reorderable Load Shedding profiles. Critical Life Support failure auto-pauses sim.<br/>
          • <b>Physical Location Inventories:</b> Instant 0s transfers Ship ↔ Station / Outpost / Fleet. Ship upgrades draw exclusively from Flagship Cargo.<br/>
          • <b>Starward Calendar:</b> 100s/100m/20h Cycle, 7C Week, 28C Period, 12P Year, ||/1×/2× speeds, 24h capped 1× offline return summary, and Scheduled Activities with immediate reservation.
        </div>
      </div>
      <div class="entity-card" style="border-color:rgba(255,180,105,0.45)">
        <div class="popup-kicker" style="color:var(--warn)">Reconciliation Items (Existing Mechanics vs New Spec)</div>
        <div class="dim" style="font-size:0.82rem;line-height:1.55">
          • <b>Crew Roster &amp; Fleet Ships:</b> Kept active &amp; scoped cleanly (Task 002) while blueprint states Station/Outpost crew should eventually focus on logistics automation &amp; specialized output.<br/>
          • <b>Dark Matter &amp; Incremental Bays:</b> Void Perks and legacy Ship Bay upgrades remain intact alongside new physical-material timed facility activities.<br/>
          • <b>Logistics Automation:</b> Automated shuttle drones/vehicles are surfaced as a Concept Preview and not yet simulated.<br/>
          Prototype values are defined in the game configuration. Current design priorities are in <code>DESIGN/</code>.<br/>
        </div>
      </div>
    `,
  };
}

export function renderPoiDepositsSectionHtml(poi: SystemPoi): string {
  const deposits = poi.deposits || [];
  if (!deposits.length) return '';

  return `<section class="extraction-deposits">
    <div class="extraction-heading"><h3>Resource deposits</h3><span>${deposits.length} detected</span></div>
    <div class="extraction-grid">
      ${deposits.map((d) => {
        if (!poi.explored && d.surveyState === 'unscanned') {
          return `<article class="extraction-card unknown">
            <div class="extraction-art" aria-hidden="true">?</div>
            <div><h4>Unidentified deposit</h4><p>Survey the surface to reveal composition.</p></div>
          </article>`;
        }
        const good = getGoodDef(d.resourceId);
        const pct = d.initialQuantity > 0 ? Math.max(0, Math.min(100, Math.round(d.remainingQuantity / d.initialQuantity * 100))) : 0;
        const facilities = d.suitableFacilityTypes.map(ft => FACILITY_TYPE_CATALOG[ft].label).join(', ');
        return `<article class="extraction-card" style="--resource-color:${good.color}">
          <div class="extraction-art" aria-hidden="true">${goodIllustrationSvg(good.id, 48)}</div>
          <div class="extraction-card-body">
            <div class="extraction-title"><h4>${escapeHtml(good.name)}</h4><span>${d.depleted ? 'Depleted' : 'Available'}</span></div>
            <p class="num">${d.remainingQuantity} / ${d.initialQuantity} units</p>
            <div class="extraction-meter" aria-label="${pct}% remaining"><i style="width:${pct}%"></i></div>
            <details><summary>Deposit details</summary>
              <p>Quality ×${d.quality} · Difficulty ${d.difficulty}<br>Base rate ${d.baseRatePerCycle}/cycle<br>${escapeHtml(facilities)}</p>
            </details>
          </div>
        </article>`;
      }).join('')}
    </div>
  </section>`;
}

export function renderPoiFacilitiesSectionHtml(
  state: GameState,
  nodeId: number,
  poi: SystemPoi,
  inOpRange: boolean,
): string {
  const facilities = poi.facilities || [];
  const power = poi.locationPower;
  const controlAllowed = poi.accessPolicy?.facilityControlAllowed === true;
  const ownerLabel = poi.ownership?.owner?.label || 'Unclaimed';
  const powerHtml = power ? `<details class="facility-grid-info">
    <summary>Location power · ${power.allocatedMw} / ${power.supplyMw} MW</summary>
    <p>Demand ${power.demandMw} MW · ${Math.round(power.powerRatio * 100)}% supplied<br>
      Reserve ${Math.round(power.reserveMwSec)} / ${power.reserveMaxMwSec} MWs · ${power.operational ? 'Operational' : 'Offline'}</p>
  </details>` : '';
  if (!facilities.length) return powerHtml;

  const formatBuffer = (buf: Partial<Record<GoodId, number>>) => {
    const entries = GOODS_LIST.filter(g => (buf[g.id] || 0) > 0)
      .map(g => `${Math.floor(buf[g.id] || 0)} × ${g.name}`);
    return entries.join(', ') || 'Empty';
  };

  const cards = facilities.map(fac => {
    const def = FACILITY_TYPE_CATALOG[fac.facilityType];
    const recipes = getRecipesForFacilityType(fac.facilityType);
    const outputIds = [...new Set(recipes.flatMap(r => Object.keys(r.outputs) as GoodId[]))];
    const outputNames = outputIds.map(id => getGoodDef(id).name);
    const art = outputIds[0] ? goodIllustrationSvg(outputIds[0], 52) :
      `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 40V22l12-8v9l12-8v9h12v16zM32 24V7h7l2 17M11 31h5m5 0h5m5 0h5"/></svg>`;
    const canControl = controlAllowed || fac.owner.kind === 'player' || fac.operator.kind === 'player';
    const canToggle = controlAllowed || fac.owner.kind === 'player' || !poi.accessPolicy;
    const job = fac.activeJob && fac.activeJob.status !== 'completed' ? fac.activeJob : null;
    const status = !fac.enabled ? 'Disabled' : fac.operationalState.replace(/_/g, ' ');
    const pct = job ? Math.min(100, Math.max(0, Math.round(job.progressSimMs / Math.max(1, job.durationSimMs) * 100))) : 0;
    const activeRecipe = job ? getProductionRecipe(job.recipeId) : undefined;
    const inKey = `facin:${state.sector.depth}:${nodeId}:${poi.id}:${fac.id}`;
    const outKey = `facout:${state.sector.depth}:${nodeId}:${poi.id}:${fac.id}`;
    const hasInputs = recipes.some(r => Object.keys(r.inputs).length > 0);
    const hasOutputs = outputIds.length > 0;
    const recipeRows = recipes.map(r => {
      const inputs = hasInputsInFacilityBuffer(fac, r);
      const canStart = canControl && inOpRange && fac.enabled && !job && inputs.ok;
      const out = Object.entries(r.outputs).map(([id, qty]) => `${qty} × ${getGoodDef(id as GoodId).name}`).join(', ');
      const input = Object.entries(r.inputs).map(([id, qty]) => `${qty} × ${getGoodDef(id as GoodId).name}`).join(', ');
      const source = r.usesDepositResource ? `${r.depositUnitsPerCycle ?? 1} × ${getGoodDef(r.usesDepositResource).name} deposit` : '';
      return `<div class="facility-recipe">
        <div><b>${escapeHtml(r.title)}</b>
          <p>${escapeHtml([input, source].filter(Boolean).join(' + ') || 'No material inputs')} → ${escapeHtml(out || (r.dataOutput ? 'Research Data' : 'No cargo output'))}</p>
          <p>${formatStarwardDuration(r.durationSimMs)} · ${r.energyDemandMw} MW${!inputs.ok && inputs.missingGood ? ` · Needs ${escapeHtml(getGoodDef(inputs.missingGood).name)}` : ''}</p>
        </div>
        ${canControl ? `<button type="button" class="${canStart ? 'primary' : ''}" data-action="start-facility-job" data-node="${nodeId}" data-poi="${escapeHtml(poi.id)}" data-facility="${escapeHtml(fac.id)}" data-recipe="${escapeHtml(r.id)}" ${canStart ? '' : 'disabled'}>${job ? 'Busy' : 'Run job'}</button>` : ''}
      </div>`;
    }).join('');
    return `<article class="facility-card">
      <div class="facility-card-head">
        <div class="facility-art" aria-hidden="true">${art}</div>
        <div class="facility-card-copy">
          <h4>${escapeHtml(fac.label)}</h4>
          <p>${outputNames.length ? `Produces ${escapeHtml(outputNames.join(', '))}` : escapeHtml(def.label)}</p>
          <div class="facility-tags"><span class="state-chip ${fac.enabled && fac.operationalState === 'idle' ? 'on' : 'off'}">${escapeHtml(status)}</span><span>Lv.${fac.level}</span><span>${escapeHtml(fac.owner.label || fac.owner.id)}</span></div>
        </div>
      </div>
      ${job ? `<div class="facility-job"><b>${escapeHtml(activeRecipe?.title || job.recipeId)}</b>
        <p>${job.blockerReason ? escapeHtml(job.blockerReason) : `${pct}% · ${formatStarwardDuration(Math.max(0, job.durationSimMs - job.progressSimMs))} remaining`}</p>
        <div class="bar"><i style="width:${pct}%"></i></div></div>` : ''}
      <details class="facility-details">
        <summary>${canControl ? 'Details &amp; controls' : 'Facility details'}</summary>
        <p>${escapeHtml(def.description)}</p>
        <p>Power ${fac.energyAllocatedMw} / ${fac.energyDemandMw} MW</p>
        ${!canControl ? '<p class="facility-notice">Read-only · Operated by another owner.</p>' : !inOpRange ? '<p class="facility-notice">Approach or dock to operate this facility.</p>' : ''}
        ${canControl ? `<div class="facility-controls">
          ${canToggle ? `<button type="button" data-action="toggle-facility" data-node="${nodeId}" data-poi="${escapeHtml(poi.id)}" data-facility="${escapeHtml(fac.id)}" ${inOpRange ? '' : 'disabled'}>${fac.enabled ? 'Disable' : 'Enable'}</button>` : ''}
          ${hasInputs ? `<div><p>Inputs · ${getBufferUsedUnits(fac.inputBuffer)} / ${fac.inputCapacityUnits}u · ${escapeHtml(formatBuffer(fac.inputBuffer))}</p>
            <button type="button" data-action="open-popup" data-popup="cargo" data-target="${escapeHtml(inKey)}" data-push-back="true" ${inOpRange ? '' : 'disabled'}>Deliver inputs</button></div>` : ''}
          ${hasOutputs ? `<div><p>Outputs · ${getBufferUsedUnits(fac.outputBuffer)} / ${fac.outputCapacityUnits}u · ${escapeHtml(formatBuffer(fac.outputBuffer))}</p>
            ${getBufferUsedUnits(fac.outputBuffer) > 0 ? `<button type="button" data-action="open-popup" data-popup="cargo" data-target="${escapeHtml(outKey)}" data-push-back="true" ${inOpRange ? '' : 'disabled'}>Collect outputs</button>` : ''}</div>` : ''}
        </div>` : ''}
        ${recipeRows}
      </details>
    </article>`;
  }).join('');
  return `<section class="facility-section">
    <div class="popup-kicker">Industrial Facilities &amp; Buffers (${facilities.length})</div>
    <p class="facility-location">${escapeHtml(ownerLabel)} · ${controlAllowed ? 'Player control' : 'Location read-only'}</p>
    ${powerHtml}
    <div class="facility-list">${cards}</div>
  </section>`;
}

export function renderResearchArchiveBuyerHtml(
  state: GameState,
  nodeId: number,
  poiId: string,
  canTransact: boolean,
): string {
  const buyer = getResearchReportBuyerAtPoi(state, nodeId, poiId);
  const reports = state.researchReports || [];

  if (!buyer.eligible) {
    return `
      <div class="stat-tile" style="margin-top:12px">
        <span>Research Report Archive</span>
        <div class="dim" style="font-size:0.78rem;margin-top:4px">${escapeHtml(buyer.reason || 'No research archive buyer at this location.')}</div>
      </div>
    `;
  }

  const reportRows =
    reports.length === 0
      ? `<div class="dim" style="padding:8px 0">No unique discovery Research Reports logged yet. Chart systems, survey surfaces, or resolve anomalies to compile reports.</div>`
      : reports
          .map((rep) => {
            const alreadySold = rep.soldToEntityId !== null;
            const affordable = buyer.creditReserve >= rep.creditValue;
            const canSell = canTransact && !alreadySold && affordable;
            return `
              <div class="row-item">
                <div>
                  <b>${escapeHtml(rep.title)}</b>
                  <span class="state-chip ${alreadySold ? 'off' : 'on'}">${alreadySold ? 'SOLD' : 'UNSOLD'}</span>
                  <div class="dim num" style="font-size:0.76rem">
                    ${escapeHtml(rep.subjectName)} · Rarity x${rep.rarityScore} · Value ${formatNum(rep.creditValue)} CR
                    ${alreadySold ? ` · Purchased by ${escapeHtml(rep.soldToLabel || rep.soldToEntityId || 'Buyer')}` : ''}
                  </div>
                </div>
                <button type="button" class="${canSell ? 'primary' : ''}" data-action="sell-research-report" data-report="${escapeHtml(rep.id)}" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canSell ? '' : 'disabled'}>
                  ${alreadySold ? 'Sold Globally' : !affordable ? 'Low Buyer Reserve' : `Sell (+${formatNum(rep.creditValue)} CR)`}
                </button>
              </div>
            `;
          })
          .join('');

  return `
    <div style="margin-top:14px">
      <div class="popup-kicker">Research Archive Buyer · ${escapeHtml(buyer.buyerLabel)} (Reserve: ${formatNum(buyer.creditReserve)} CR)</div>
      <div class="dim" style="font-size:0.76rem;margin-bottom:6px">Unique discovery reports sell globally once for Credits without erasing Codex or map discoveries.</div>
      ${reportRows}
    </div>
  `;
}

