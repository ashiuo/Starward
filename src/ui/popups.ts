import { escapeHtml } from './html';
import { EXPLORATION_FOCUS } from './explorationFocus';
import { formatStarwardDateShort } from '../scripts/calendar';
import { getKnownNpcSurvey } from '../scripts/npcSurveys';
import { renderPlanetaryScience } from './planetaryScience';
import { ACTIVITY_RECIPES, getOutpostCapabilities } from '../scripts/activities';
import { getShipSkillPools } from '../scripts/cards';
import {
  FACTIONS_CATALOG,
  getDynamicMarketPrice,
  getTradeFeeRate,
  quoteTrade,
  getPoiFaction,
  isMarketCornered,
} from '../scripts/economy';
import { generateSettlementProfile } from '../scripts/settlements';
import { renderPortraitFrame, renderSceneBanner } from './storyVisuals';
import { activeProbeCount, canLandOnSurface, isCrewBusy, isNodeBusy, isPoiBusy } from '../scripts/engine';
import { getGoodDef, goodIconSvg, GOODS_LIST, type GoodId } from '../scripts/goods';
import { INITIAL_PRICES } from '../scripts/initialPrices';
import {
  computeMapCapacityUnits,
  getAvailableQtyAtLocation,
  getFleetCargoCapacity,
  getLocationInventoryView,
  listAllLocationInventories,
} from '../scripts/logistics';
import { MUSIC_TRACKS } from '../scripts/music';
import { isModulePowered } from '../scripts/power';
import { ROLE_META } from '../scripts/procedural';
import { hashSeed, mulberry32 } from '../scripts/rng';
import {
  countEnlistedCrew,
  countOfficers,
  crewHireCost,
  evaluateMarketAccess,
  fleetDeployCost,
  formatDuration,
  formatNum,
  getDistanceToPoi,
  getPoiApproachRangePx,
  getPoiDockingRangePx,
  getSystemStationBonus,
  getWarpDriveSpecs,
  hullTierUpgradeCost,
  isDockedAt,
  isHeliosAnchorStation,
  isWithinApproachRange,
  isWithinDockingRange,
  maxActiveProbes,
  maxCargoCapacity,
  maxCrewSlots,
  maxFleetSlots,
  maxOfficerSlots,
  sectorJumpDarkMatterPreview,
  shipBayCost,
  shipCruiseSpeedMult,
  stationUpgradeCost,
  totalPayrollCost,
  usedCargoWeight,
  voidPerkCost,
} from '../scripts/state';
import { getStorageStatus } from '../scripts/storage';
import { aggregateShipTraitEffects, crewMemberWage, getTraitDef } from '../scripts/traits';
import type {
  CrewMember,
  FactionId,
  FleetVessel,
  GameState,
  MarketState,
  PopupKind,
  SaveSlotSummary,
  SectorNode,
  ShipBayKey,
  SystemPoi,
} from '../scripts/types';
import { type MarketAccessEvaluation } from '../scripts/state';
import { getStoredTextSize, TEXT_SIZE_OPTIONS } from './displaySettings';
import {
  arrowBtn,
  getRemoteActionReason,
  getUnreservedGoodQty,
  isShipStationedAt,
  renderCalendarPopupHtml,
  renderCargoTransfersPopupHtml,
  renderCriticalAlertsPopupHtml,
  renderDetailCloseHeader,
  renderEventsHistoryPopupHtml,
  renderGoodDetailDrawer,
  renderOfflineSummaryPopupHtml,
  renderOverlayControls,
  renderPoiDepositsSectionHtml,
  renderPoiFacilitiesSectionHtml,
  renderPowerSectionHtml,
  renderProductionRecipeCard,
  renderPrototypeNotePopupHtml,
  renderResearchArchiveBuyerHtml,
  wrapWithDrawer,
  type EventFilterState,
} from './panels';

export interface MarketUiFeedback {
  nodeId: number;
  poiId: string;
  ok: boolean;
  message: string;
  at: number;
}

export interface MarketUiState {
  side?: 'buy' | 'sell';
  selectedGoodId?: GoodId | null;
  qty?: number;
  feedback?: MarketUiFeedback | null;
}

function getExploreMilestonesHtml(
  poi: SystemPoi,
  busy: ReturnType<typeof isPoiBusy>,
  hasCommercial: boolean,
  commercialKnown: boolean,
): string {
  const probeCount = poi.probeSurveyCount ?? (poi.probeSurveyed ? 1 : 0);
  const probeStatus = busy
    ? 'Survey En Route'
    : probeCount > 0 || poi.probeSurveyed
      ? `Complete (${Math.max(1, probeCount)}×)`
      : 'Not Probed';
  const infraStatus = hasCommercial
    ? commercialKnown
      ? 'Market Discovered'
      : 'Unconfirmed (Survey Req)'
    : poi.explored
      ? 'None Confirmed'
      : 'Unconfirmed';
  return `
    <div class="explore-milestone-grid">
      <div class="stat-tile"><span>1. Coordinates</span><b class="num">(${Math.round(poi.x)}, ${Math.round(poi.y)})</b></div>
      <div class="stat-tile"><span>2. Surface Survey</span><b style="color:${poi.explored ? 'var(--accent)' : 'var(--warn)'}">${poi.explored ? 'Complete' : `Pending (+${poi.dataBonus} Data)`}</b></div>
      <div class="stat-tile"><span>3. Installations</span><b>${poi.installationsRevealed ? 'Revealed' : 'Unconfirmed'}</b></div>
      <div class="stat-tile"><span>4. Probe Recon</span><b style="color:${probeCount > 0 || poi.probeSurveyed ? 'var(--accent)' : 'var(--text)'}">${escapeHtml(probeStatus)}</b></div>
      <div class="stat-tile"><span>5. Commercial Hub</span><b style="color:${commercialKnown ? 'var(--accent)' : 'var(--dim)'}">${escapeHtml(infraStatus)}</b></div>
      <div class="stat-tile"><span>6. Yield Potential</span><b class="num">x${poi.yieldMult}</b></div>
    </div>
    <div class="cargo-isolation-note dim">
      <b>Surface Survey vs Unmanned Probes:</b> Surface Survey runs once per body to reveal pre-existing installations and any commercial hub without fabricating markets. Unmanned Probes conduct repeatable deep scans launched from your flagship's current position.
    </div>
  `;
}

function renderMarketConsoleHtml(
  state: GameState,
  node: SectorNode,
  poi: SystemPoi,
  market: MarketState,
  faction: FactionId,
  facilityLabel: string,
  marketAccess: MarketAccessEvaluation,
  skillsTrade: number,
  detailId: string | undefined,
  tradeSliderQty: number,
  marketUi: MarketUiState | undefined,
  now: number,
): string {
  const factionMeta = FACTIONS_CATALOG[faction];
  const rep = state.reputation[faction] || 0;
  const feeRate = getTradeFeeRate(poi);
  const usedCargo = usedCargoWeight(state);
  const maxCargo = maxCargoCapacity(state);
  const cargoLeft = Math.max(0, maxCargo - usedCargo);
  const defaultMaxRes = poi.station ? (1200 + state.sector.depth * 600) * 3 : (900 + state.sector.depth * 450) * 3;
  const maxReserveCr = Math.round(market.maxCreditReserve ?? defaultMaxRes);
  const reserveCr = Math.round(market.creditReserve ?? Math.round(maxReserveCr / 3));
  const reservePct = Math.max(0, Math.min(100, Math.round((reserveCr / Math.max(1, maxReserveCr)) * 100)));
  const side: 'buy' | 'sell' = marketUi?.side === 'sell' ? 'sell' : 'buy';

  const reqInputsStarved = market.consumes.filter((req) => (market.stock[req] ?? 0) < 1).length;
  const demandTargets = GOODS_LIST.filter(
    (g) => market.consumes.includes(g.id) || (market.stock[g.id] ?? 0) <= 3 || isMarketCornered(state, g.id),
  );

  let selectedGoodId = marketUi?.selectedGoodId || null;
  if (!selectedGoodId || !getGoodDef(selectedGoodId)) {
    if (side === 'sell') {
      const heldFirst =
        demandTargets.find((g) => getUnreservedGoodQty(state, g.id) > 0) ||
        GOODS_LIST.find((g) => getUnreservedGoodQty(state, g.id) > 0) ||
        demandTargets[0] ||
        GOODS_LIST[0];
      selectedGoodId = heldFirst.id;
    } else {
      const stockFirst =
        GOODS_LIST.find((g) => market.produces.includes(g.id) && Math.floor(market.stock[g.id] ?? 0) > 0) ||
        GOODS_LIST.find((g) => Math.floor(market.stock[g.id] ?? 0) > 0) ||
        GOODS_LIST[0];
      selectedGoodId = stockFirst.id;
    }
  }

  const selectedDef = getGoodDef(selectedGoodId);
  const selectedBuyQ = getDynamicMarketPrice(selectedDef.id, market, faction, 'buy', state, skillsTrade);
  const selectedSellQ = getDynamicMarketPrice(selectedDef.id, market, faction, 'sell', state, skillsTrade);
  const selectedStock = selectedBuyQ.stock;
  const selectedHeld = state.cargo[selectedDef.id] || 0;
  const selectedReserved = state.shipReservedCargo?.[selectedDef.id] || 0;
  const selectedFree = getUnreservedGoodQty(state, selectedDef.id);

  // Physical location inventory context (Ship Hold vs Local Station/Outpost Storage vs Remote Facilities)
  const allLocViews = listAllLocationInventories(state);
  const hereStationView =
    poi.kind === 'base' && poi.station
      ? getLocationInventoryView(state, { kind: 'station', depth: state.sector.depth, nodeId: node.id, poiId: poi.id })
      : poi.kind === 'planet' && poi.hub?.outpostSettled
        ? getLocationInventoryView(state, { kind: 'outpost', depth: state.sector.depth, nodeId: node.id, poiId: poi.id })
        : null;
  const accessibleStorageSources = allLocViews
    .filter((v) => v.kind !== 'ship' && v.reachableForTransfer && getAvailableQtyAtLocation(v, selectedDef.id) > 0)
    .map((v) => ({ view: v, avail: getAvailableQtyAtLocation(v, selectedDef.id) }));
  const remoteStorageSources = allLocViews
    .filter((v) => v.kind !== 'ship' && !v.reachableForTransfer && (v.held[selectedDef.id] || 0) > 0)
    .map((v) => ({ view: v, held: Math.floor(v.held[selectedDef.id] || 0) }));
  const accessibleTotalAvail = accessibleStorageSources.reduce((sum, s) => sum + s.avail, 0);
  const remoteTotalHeld = remoteStorageSources.reduce((sum, s) => sum + s.held, 0);
  const hereLocalAvail = hereStationView ? getAvailableQtyAtLocation(hereStationView, selectedDef.id) : 0;
  const hereLocalHeld = hereStationView ? Math.floor(hereStationView.held[selectedDef.id] || 0) : 0;

  const maxBuyByCargo = Math.floor(cargoLeft / Math.max(1, selectedDef.weight));
  const maxBuyByPhysical = Math.min(selectedStock, maxBuyByCargo);
  let maxBuyAffordable = 0;
  for (let q = 1; q <= maxBuyByPhysical; q++) {
    if (quoteTrade(selectedDef.id, poi, 'buy', state, skillsTrade, q).total <= state.credits) {
      maxBuyAffordable = q;
    } else {
      break;
    }
  }

  let maxSellByReserve = 0;
  for (let q = 1; q <= selectedFree; q++) {
    if (quoteTrade(selectedDef.id, poi, 'sell', state, skillsTrade, q).total <= reserveCr) {
      maxSellByReserve = q;
    } else {
      break;
    }
  }

  const maxUsefulQty = side === 'buy' ? Math.max(1, maxBuyAffordable) : Math.max(1, maxSellByReserve);
  const activeQty = Math.max(1, Math.min(999, Math.floor(marketUi?.qty ?? tradeSliderQty ?? 1)));
  const order = quoteTrade(selectedDef.id, poi, side, state, skillsTrade, activeQty);

  let disabledReason = '';
  if (!marketAccess.allowed) {
    disabledReason = marketAccess.reason;
  } else if (side === 'buy') {
    if (selectedStock <= 0) {
      disabledReason = `${selectedDef.name} stock is depleted at ${poi.name}.`;
    } else if (maxBuyByCargo <= 0) {
      disabledReason = `Ship Cargo Hold is full (${usedCargo}/${maxCargo}t). Free hold space or deposit to Station Storage.`;
    } else if (activeQty > selectedStock) {
      disabledReason = `Only ${selectedStock} units of ${selectedDef.name} remain in market stock.`;
    } else if (activeQty > maxBuyByCargo) {
      disabledReason = `Order weight (${activeQty * selectedDef.weight}t) exceeds ${cargoLeft}t free Ship Cargo.`;
    } else if (state.credits < order.total) {
      disabledReason = `Insufficient Credits: need ${formatNum(order.total)} CR (${formatNum(state.credits)} CR available).`;
    }
  } else {
    if (selectedFree <= 0) {
      if (selectedReserved > 0) {
        disabledReason = `Held ${selectedDef.name} (${selectedReserved}t) in Ship Cargo is reserved for a scheduled activity.`;
      } else if (accessibleTotalAvail > 0) {
        const srcLabels = accessibleStorageSources.map((s) => `${s.avail}× at ${s.view.label}`).join(', ');
        disabledReason = `${selectedDef.name} is in accessible storage (${srcLabels}), not in your Flagship Cargo Hold. Markets sell strictly from Ship Cargo — transfer it to Ship Hold first.`;
      } else if (hereStationView && hereLocalHeld > 0 && !hereStationView.reachableForTransfer) {
        disabledReason = `${hereLocalHeld}× ${selectedDef.name} is stored in ${hereStationView.label}, which cannot be transferred right now (${hereStationView.unreachableReason || 'Dock first'}).`;
      } else if (remoteTotalHeld > 0) {
        const remLabels = remoteStorageSources.map((s) => `${s.held}× at ${s.view.label}`).join(', ');
        disabledReason = `${selectedDef.name} is stored remotely (${remLabels}). Markets cannot pull remote warehouse stock; travel there and load it into your Flagship Hold.`;
      } else {
        disabledReason = `No unreserved ${selectedDef.name} in Ship Cargo Hold to sell.`;
      }
    } else if (activeQty > selectedFree) {
      disabledReason = `Only ${selectedFree} unreserved units of ${selectedDef.name} in Ship Cargo Hold.`;
    } else if (reserveCr < order.total) {
      disabledReason = `${poi.name} market credit reserve (${formatNum(reserveCr)} CR) cannot cover +${formatNum(order.total)} CR payout.`;
    }
  }

  const canConfirmOrder = disabledReason === '';
  const unitSellMin = quoteTrade(selectedDef.id, poi, 'sell', state, skillsTrade, 1).total;
  const canSellAllSafe = marketAccess.allowed && selectedFree > 0 && maxSellByReserve > 0 && reserveCr >= unitSellMin;

  const afterCargoUsed =
    side === 'buy'
      ? usedCargo + activeQty * selectedDef.weight
      : Math.max(0, usedCargo - activeQty * selectedDef.weight);
  const afterMarketStock =
    side === 'buy' ? Math.max(0, selectedStock - activeQty) : selectedStock + activeQty;
  const afterReserveCr =
    side === 'buy'
      ? Math.min(maxReserveCr, reserveCr + order.total)
      : Math.max(0, reserveCr - order.total);

  const feedbackHtml =
    marketUi?.feedback &&
    marketUi.feedback.nodeId === node.id &&
    marketUi.feedback.poiId === poi.id &&
    now - marketUi.feedback.at <= 25000
      ? `<div class="${marketUi.feedback.ok ? 'market-feedback-ok' : 'warn-callout'}">${escapeHtml(marketUi.feedback.message)}</div>`
      : '';

  const prodChipsHtml = market.produces.length
    ? market.produces
        .map((gid) => {
          const g = getGoodDef(gid);
          const q = quoteTrade(gid, poi, 'buy', state, skillsTrade, 1);
          const st = Math.floor(market.stock[gid] ?? 0);
          return `<button type="button" class="market-intel-btn surplus" data-action="select-market-good" data-good="${gid}" data-side="buy">${goodIconSvg(gid, 14)}${escapeHtml(g.name)} · ${q.firstUnit} CR (${st} stk)</button>`;
        })
        .join('')
    : '<span class="dim" style="font-size:0.78rem">No primary exports</span>';

  const demandChipsHtml = demandTargets.length
    ? demandTargets
        .slice(0, 6)
        .map((g) => {
          const q = quoteTrade(g.id, poi, 'sell', state, skillsTrade, 1);
          const st = Math.floor(market.stock[g.id] ?? 0);
          const free = getUnreservedGoodQty(state, g.id);
          const cornered = isMarketCornered(state, g.id);
          const tag = cornered ? 'MONOPOLY' : st <= 3 ? `LOW (${st})` : `Stock ${st}`;
          return `<button type="button" class="market-intel-btn shortage" data-action="select-market-good" data-good="${g.id}" data-side="sell">${goodIconSvg(g.id, 14)}${escapeHtml(g.name)} · +${q.firstUnit} CR · ${tag}${free > 0 ? ` · Hold ${free}` : ''}</button>`;
        })
        .join('')
    : '<span class="dim" style="font-size:0.78rem">Balanced local inventory</span>';

  const rowsHtml = GOODS_LIST.map((g) => {
    const buyQ = getDynamicMarketPrice(g.id, market, faction, 'buy', state, skillsTrade);
    const sellQ = getDynamicMarketPrice(g.id, market, faction, 'sell', state, skillsTrade);
    const buyListed = quoteTrade(g.id, poi, 'buy', state, skillsTrade, 1).firstUnit;
    const sellListed = quoteTrade(g.id, poi, 'sell', state, skillsTrade, 1).firstUnit;
    const have = state.cargo[g.id] || 0;
    const free = getUnreservedGoodQty(state, g.id);
    const localStgQty = hereStationView ? Math.floor(hereStationView.held[g.id] || 0) : 0;
    const remoteStgQty = allLocViews
      .filter((v) => v.kind !== 'ship' && v.key !== hereStationView?.key)
      .reduce((acc, v) => acc + Math.floor(v.held[g.id] || 0), 0);
    const roleLabel = market.produces.includes(g.id)
      ? `Produces${reqInputsStarved > 0 ? ' (Slowed)' : ''}`
      : market.consumes.includes(g.id)
        ? 'High Demand'
        : 'Transit';
    const isSel = g.id === selectedDef.id;
    const activePrice = side === 'buy' ? buyListed : sellListed;
    const scarcityTag = buyQ.stock <= 2 ? ' · Low Stock' : buyQ.stock >= 12 ? ' · Surplus' : '';
    const storageNote =
      localStgQty > 0
        ? ` · Stg ${localStgQty}`
        : remoteStgQty > 0
          ? ` · Rem ${remoteStgQty}`
          : '';

    return `
      <div style="display:flex;gap:6px;align-items:stretch">
        <button type="button" class="market-good-row ${isSel ? 'selected' : ''}" data-action="select-market-good" data-good="${g.id}">
          <div class="market-good-meta">
            <b style="display:inline-flex;align-items:center">${goodIconSvg(g.id, 16)}${escapeHtml(g.name)} <span class="dim" style="font-weight:400;font-size:0.74rem;margin-left:4px">(${g.weight}t)</span></b>
            <div class="dim" style="font-size:0.76rem">${roleLabel}${scarcityTag}${sellQ.monopolyCornered ? ' · <b style="color:var(--warn)">MONOPOLY</b>' : ''}</div>
          </div>
          <div class="market-good-prices">
            <b class="num" style="color:${side === 'buy' ? '#d6fff8' : 'var(--warn)'}">${activePrice} CR</b>
            <span class="dim num" style="font-size:0.74rem">Stk ${buyQ.stock} · Hold ${free}${have > free ? `/${have}` : ''}${storageNote}</span>
          </div>
        </button>
        ${arrowBtn(`good:${g.id}`, detailId, `Inspect ${g.name} details`)}
      </div>
    `;
  }).join('');

  const roleSummary = market.produces.includes(selectedDef.id)
    ? 'Local Producer (Discounted Supply)'
    : market.consumes.includes(selectedDef.id)
      ? 'Industrial Consumer (Premium Demand)'
      : 'Transit Commodity';

  const primaryTransferSource = accessibleStorageSources[0];
  const holdFitQty = Math.floor(cargoLeft / Math.max(1, selectedDef.weight));
  const transferMoveQty = primaryTransferSource
    ? Math.max(0, Math.min(activeQty, primaryTransferSource.avail, holdFitQty))
    : 0;
  const transferActionHtml =
    primaryTransferSource && (side === 'sell' || selectedFree === 0)
      ? `<div class="market-transfer-bar">
           <span class="dim" style="font-size:0.76rem">
             ${escapeHtml(primaryTransferSource.view.label)}: <b class="num">${primaryTransferSource.avail}</b> free
             ${holdFitQty <= 0 ? ' · Ship Hold Full' : ''}
           </span>
           <button type="button" class="${selectedFree <= 0 && transferMoveQty > 0 ? 'primary' : ''}" style="min-height:34px;padding:4px 10px;font-size:0.78rem" data-action="transfer-to-hold" data-from="${escapeHtml(primaryTransferSource.view.key)}" data-good="${selectedDef.id}" data-qty="${Math.max(1, transferMoveQty || Math.min(activeQty, primaryTransferSource.avail))}" ${transferMoveQty > 0 ? '' : 'disabled'}>
             ${transferMoveQty > 0 ? `Transfer ${transferMoveQty} to Ship Hold` : 'Ship Hold Full'}
           </button>
         </div>`
      : '';

  const settlementInfo = generateSettlementProfile(poi, state.sector.seed, node.id);
  // Real best nearby buyer across revealed stations/hubs in this sector (zero fabricated prices)
  let bestBuyer: { label: string; sellPrice: number; profit: number } | null = null;
  if (side === 'buy') {
    const buyUnit = order.firstUnit;
    for (const candNode of state.sector.nodes) {
      if (!candNode.revealed || !candNode.system) continue;
      for (const candPoi of candNode.system.pois) {
        if (candNode.id === node.id && candPoi.id === poi.id) continue;
        const candMarket = candPoi.station?.market || (candPoi.commercialFacilityDiscovered ? candPoi.hub?.market : undefined);
        if (!candMarket) continue;
        const sellPrice = quoteTrade(selectedDef.id, candPoi, 'sell', state, skillsTrade, 1).firstUnit;
        const profit = sellPrice - buyUnit;
        if (profit > 0 && (!bestBuyer || profit > bestBuyer.profit)) {
          bestBuyer = {
            label: candNode.id === node.id ? candPoi.name : `${candPoi.name} (${candNode.name})`,
            sellPrice,
            profit,
          };
        }
      }
    }
  }
  const profitHintHtml =
    side === 'buy'
      ? bestBuyer
        ? `<div class="profit-hint">Best known buyer: <b>${escapeHtml(bestBuyer.label)}</b> pays ~<span class="num">${bestBuyer.sellPrice} CR</span> (<b class="num">+${bestBuyer.profit} CR/u</b>)</div>`
        : `<div class="profit-hint muted">Explore more docks to compare nearby sell prices for ${escapeHtml(selectedDef.name)}.</div>`
      : '';

  return `
    ${!marketAccess.allowed && marketAccess.stage === 'embargoed' ? `<div class="warn-callout" style="margin-bottom:10px">${escapeHtml(marketAccess.reason)}</div>` : ''}
    <div class="market-reason-banner">${escapeHtml(settlementInfo.marketReason)}</div>
    <div class="market-overview-grid">
      <div class="stat-tile">
        <span>Facility &amp; Tariff</span>
        <b>${escapeHtml(facilityLabel)} · ${(feeRate * 100).toFixed(0)}% Fee</b>
        <div class="dim" style="font-size:0.74rem;color:${factionMeta.color}">${escapeHtml(factionMeta.shortName)} (${rep >= 0 ? `+${rep}` : rep})</div>
      </div>
      <div class="stat-tile">
        <span>Buyer Credit Reserve</span>
        <b class="num">${formatNum(reserveCr)} / ${formatNum(maxReserveCr)} CR</b>
        <div class="bar"><i style="width:${reservePct}%"></i></div>
      </div>
      <div class="stat-tile">
        <span>Ship Credits</span>
        <b class="num">${formatNum(state.credits)} CR</b>
        <div class="dim" style="font-size:0.74rem">Available to spend</div>
      </div>
      <div class="stat-tile">
        <span>Flagship Cargo Hold</span>
        <b class="num">${usedCargo}/${maxCargo}t (${cargoLeft}t free)</b>
        <div class="dim" style="font-size:0.74rem">Isolated from Market &amp; Storage</div>
      </div>
    </div>

    <div class="market-intel-strip">
      <div class="market-intel-box">
        <div class="popup-kicker" style="margin:0;color:var(--accent)">Local Production (Surplus to Buy)</div>
        <div class="dim" style="font-size:0.76rem">${reqInputsStarved > 0 ? `${reqInputsStarved} input shortage(s) slowing local output` : 'All local production inputs supplied'}</div>
        <div class="market-intel-chips">${prodChipsHtml}</div>
      </div>
      <div class="market-intel-box">
        <div class="popup-kicker" style="margin:0;color:var(--warn)">Local Needs &amp; Shortages (Best to Sell)</div>
        <div class="dim" style="font-size:0.76rem">Tap any highlighted commodity to prepare a trade order</div>
        <div class="market-intel-chips">${demandChipsHtml}</div>
      </div>
    </div>

    <div class="market-mode-bar">
      <div class="market-side-toggle" role="group" aria-label="Trade Mode">
        <button type="button" class="${side === 'buy' ? 'active' : ''}" data-action="set-market-side" data-side="buy">Buy from Market</button>
        <button type="button" class="${side === 'sell' ? 'active' : ''}" data-action="set-market-side" data-side="sell">Sell from Hold</button>
      </div>
      <span class="dim" style="font-size:0.78rem">Select a commodity row or press <b>▶</b> for Codex details</span>
    </div>

    <div class="market-console-grid">
      <div class="market-goods-list">${rowsHtml}</div>
      <div class="market-ticket-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <div class="popup-kicker" style="margin-bottom:2px">${side === 'buy' ? 'Purchase Order Ticket' : 'Sale Order Ticket'}</div>
            <h3 style="margin:0;display:flex;align-items:center">${goodIconSvg(selectedDef.id, 18)}${escapeHtml(selectedDef.name)}</h3>
            <div class="dim" style="font-size:0.78rem">${roleSummary} · ${selectedDef.weight}t/unit</div>
          </div>
          ${arrowBtn(`good:${selectedDef.id}`, detailId, `Inspect ${selectedDef.name} details`)}
        </div>

        <div class="stat-grid" style="margin:0;grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Market Stock</span><b class="num">${selectedStock} units</b></div>
          <div class="stat-tile"><span>Ship Cargo Hold</span><b class="num">${selectedFree} free (${selectedHeld} held)</b></div>
          ${
            hereStationView
              ? `<div class="stat-tile"><span>Local Facility Storage</span><b class="num">${hereLocalAvail}${hereLocalHeld > hereLocalAvail ? `/${hereLocalHeld}` : ''} (${hereStationView.reachableForTransfer ? 'Connected' : 'Locked'})</b></div>`
              : accessibleTotalAvail > 0
                ? `<div class="stat-tile"><span>Accessible Storage</span><b class="num">${accessibleTotalAvail} ready</b></div>`
                : ''
          }
          ${
            remoteTotalHeld > 0
              ? `<div class="stat-tile"><span>Remote Storage</span><b class="num">${remoteTotalHeld} (Not Local)</b></div>`
              : ''
          }
        </div>

        <div class="market-qty-controls">
          <span class="dim" style="font-size:0.8rem;margin-right:auto">Qty (<b class="num">${activeQty}×</b> · ${activeQty * selectedDef.weight}t)</span>
          <button type="button" data-action="set-market-qty" data-qty="${Math.max(1, activeQty - 1)}">−</button>
          <button type="button" class="${activeQty === 1 ? 'primary' : ''}" data-action="set-market-qty" data-qty="1">1</button>
          <button type="button" class="${activeQty === 5 ? 'primary' : ''}" data-action="set-market-qty" data-qty="5">5</button>
          <button type="button" data-action="set-market-qty" data-qty="${Math.min(999, activeQty + 1)}">+</button>
          <button type="button" data-action="set-market-qty" data-qty="${maxUsefulQty}">Max (${maxUsefulQty})</button>
        </div>

        <div class="market-breakdown">
          <div class="market-line"><span class="dim">First Unit Quote</span><b class="num">${order.firstUnit} CR (x${(side === 'buy' ? selectedBuyQ : selectedSellQ).scarcityMult.toFixed(2)})</b></div>
          <div class="market-line"><span class="dim">Gross Subtotal (${activeQty}×)</span><b class="num">${formatNum(order.gross)} CR</b></div>
          <div class="market-line"><span class="dim">Tariff / Fee (${(order.feeRate * 100).toFixed(0)}%)</span><b class="num">${side === 'buy' ? '+' : '−'}${formatNum(order.fee)} CR</b></div>
          <div class="market-line" style="font-size:0.94rem;padding-top:3px"><b>${side === 'buy' ? 'Total Purchase Cost' : 'Net Sale Payout'}</b><b class="num" style="color:${side === 'buy' ? '#d6fff8' : 'var(--accent)'}">${side === 'buy' ? `−${formatNum(order.total)}` : `+${formatNum(order.total)}`} CR</b></div>
        </div>

        <div class="dim" style="font-size:0.78rem;display:flex;flex-direction:column;gap:3px">
          <div>Ship Cargo: <b class="num">${usedCargo}t → ${afterCargoUsed}t / ${maxCargo}t</b></div>
          <div>Market Stock: <b class="num">${selectedStock} → ${afterMarketStock}</b> · Reserve: <b class="num">${formatNum(reserveCr)} → ${formatNum(afterReserveCr)} CR</b></div>
        </div>

        ${profitHintHtml}
        ${disabledReason ? `<div class="warn-callout">${escapeHtml(disabledReason)}</div>` : ''}
        ${transferActionHtml}
        ${feedbackHtml}

        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${
            side === 'buy'
              ? `<button type="button" class="${canConfirmOrder ? 'primary' : ''}" style="flex:1" data-action="buy-good" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-good="${selectedDef.id}" data-qty="${activeQty}" ${canConfirmOrder ? '' : 'disabled'}>Confirm Buy (${activeQty}×)</button>`
              : `<button type="button" class="${canConfirmOrder ? 'primary' : ''}" style="flex:1" data-action="sell-good" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-good="${selectedDef.id}" data-qty="${activeQty}" ${canConfirmOrder ? '' : 'disabled'}>Confirm Sell (${activeQty}×)</button>
                 <button type="button" data-action="sell-good" data-node="${node.id}" data-poi="${escapeHtml(poi.id)}" data-good="${selectedDef.id}" data-qty="${Math.max(1, maxSellByReserve)}" ${canSellAllSafe ? '' : 'disabled'}>Sell All Covered (${Math.max(0, maxSellByReserve)}×)</button>`
          }
        </div>
      </div>
    </div>
  `;
}

function renderTradeSlider(qty: number, label = 'Trade Qty'): string {
  return `
    <div class="slider-row">
      <span class="dim" style="font-size:0.8rem">${label}</span>
      <button type="button" class="slider-arrow-btn" data-action="step-slider" data-delta="-1">◀</button>
      <input type="range" min="1" max="15" value="${qty}" data-action="trade-slider"/>
      <button type="button" class="slider-arrow-btn" data-action="step-slider" data-delta="1">▶</button>
      <b class="num" style="min-width:26px;text-align:right" data-bind="slider-qty">${qty}×</b>
    </div>
  `;
}

function planetEmblemSvg(node: SectorNode): string {
  const ring = node.hasRings
    ? `<ellipse cx="54" cy="54" rx="44" ry="14" fill="none" stroke="${node.color}" stroke-width="2.6" stroke-opacity="0.7" transform="rotate(-22 54 54)"/>`
    : '';
  return `
    <svg viewBox="0 0 108 108" width="108" height="108" aria-hidden="true">
      <defs>
        <radialGradient id="pl-${node.id}" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
          <stop offset="35%" stop-color="${node.color}"/>
          <stop offset="100%" stop-color="#081326"/>
        </radialGradient>
      </defs>
      <circle cx="54" cy="54" r="46" fill="${node.color}" fill-opacity="0.1"/>
      <circle cx="54" cy="54" r="28" fill="url(#pl-${node.id})" stroke="${node.color}" stroke-opacity="0.7" stroke-width="1.5"/>
      ${ring}
    </svg>
  `;
}

function poiEmblemSvg(poi: SystemPoi): string {
  if (poi.kind === 'base' && poi.station) {
    const lv = poi.station.level;
    return `
      <svg viewBox="0 0 108 108" width="108" height="108" aria-hidden="true">
        <circle cx="54" cy="54" r="42" fill="none" stroke="#64f4df" stroke-opacity="${lv >= 3 || poi.station.claimed ? 0.58 : 0.22}" stroke-width="1.6" stroke-dasharray="4 4"/>
        ${lv >= 2 ? '<rect x="14" y="47" width="18" height="14" rx="3" fill="#2c5f9e" stroke="#8de4ff"/><rect x="76" y="47" width="18" height="14" rx="3" fill="#2c5f9e" stroke="#8de4ff"/>' : ''}
        <polygon points="54,24 78,39 78,69 54,84 30,69 30,39" fill="#173866" stroke="#9ec5ff" stroke-width="2.4"/>
        <circle cx="54" cy="54" r="10" fill="#64f4df"/>
        ${lv >= 4 ? '<circle cx="54" cy="20" r="4" fill="#b78cff"/><circle cx="54" cy="88" r="4" fill="#b78cff"/>' : ''}
      </svg>
    `;
  }
  return `
    <svg viewBox="0 0 108 108" width="108" height="108" aria-hidden="true">
      <circle cx="54" cy="54" r="44" fill="${poi.color}" fill-opacity="0.12" stroke="${poi.color}" stroke-opacity="0.3" stroke-dasharray="4 4"/>
      <circle cx="54" cy="54" r="26" fill="${poi.color}" fill-opacity="0.88" stroke="#ffffff" stroke-width="1.4"/>
      ${poi.hasRings ? `<ellipse cx="54" cy="54" rx="42" ry="13" fill="none" stroke="${poi.color}" stroke-width="2.2" transform="rotate(-18 54 54)"/>` : ''}
    </svg>
  `;
}

function flagshipSchematicSvg(state: GameState, selectedBay: ShipBayKey): string {
  const { ship } = state;
  const thrusterGlow = Math.min(1, 0.45 + (ship.driveLevel - 1) * 0.14);
  const scannerRings = Math.min(3, ship.scannerLevel);
  const hullSpan = ship.hullTier >= 3 ? 88 : ship.hullTier >= 2 ? 78 : 66;
  const bayStroke = (k: ShipBayKey, base: string) => (selectedBay === k ? '#ffffff' : base);
  const bayWidth = (k: ShipBayKey) => (selectedBay === k ? '2.4' : '1.3');

  return `
    <svg class="ship-schematic-svg" viewBox="0 0 240 132" aria-label="Interactive Ship Schematic">
      <defs>
        <linearGradient id="hull-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#36669c"/>
          <stop offset="55%" stop-color="#1d3c6a"/>
          <stop offset="100%" stop-color="#0e203e"/>
        </linearGradient>
      </defs>

      <polygon points="44,${66 - hullSpan * 0.56} 142,44 142,88 44,${66 + hullSpan * 0.56} 64,66" fill="#132a4f" stroke="#5cb8ff" stroke-width="1.4"/>
      ${ship.hullTier >= 2 ? '<polygon points="78,24 134,42 118,48 64,34" fill="#1f4276" stroke="#64f4df" stroke-width="1"/><polygon points="78,108 134,90 118,84 64,98" fill="#1f4276" stroke="#64f4df" stroke-width="1"/>' : ''}
      ${ship.hullTier >= 3 ? '<polygon points="136,46 196,66 136,86 156,66" fill="#264f8a" stroke="#b78cff" stroke-width="1.2"/>' : ''}

      <polygon points="48,42 176,53 206,66 176,79 48,90 36,66" fill="url(#hull-grad)" stroke="#64f4df" stroke-width="1.6"/>

      <g class="bay-hotspot" data-action="select-bay" data-bay="drive">
        <ellipse cx="26" cy="49" rx="${13 + ship.driveLevel * 2.5}" ry="5" fill="#64f4df" opacity="${thrusterGlow.toFixed(2)}" stroke="${bayStroke('drive', '#64f4df')}" stroke-width="${bayWidth('drive')}"/>
        <ellipse cx="26" cy="83" rx="${13 + ship.driveLevel * 2.5}" ry="5" fill="#64f4df" opacity="${thrusterGlow.toFixed(2)}" stroke="${bayStroke('drive', '#64f4df')}" stroke-width="${bayWidth('drive')}"/>
      </g>

      <g class="bay-hotspot" data-action="select-bay" data-bay="cargo">
        <rect x="64" y="54" width="28" height="24" rx="4" fill="#1b3a63" stroke="${bayStroke('cargo', '#ffd166')}" stroke-width="${bayWidth('cargo')}"/>
      </g>

      <g class="bay-hotspot" data-action="select-bay" data-bay="quarters">
        <rect x="96" y="47" width="18" height="14" rx="3" fill="#1d445d" stroke="${bayStroke('quarters', '#5eead4')}" stroke-width="${bayWidth('quarters')}"/>
      </g>

      <g class="bay-hotspot" data-action="select-bay" data-bay="officers">
        <rect x="96" y="71" width="18" height="14" rx="3" fill="#2f2159" stroke="${bayStroke('officers', '#b78cff')}" stroke-width="${bayWidth('officers')}"/>
      </g>

      <g class="bay-hotspot" data-action="select-bay" data-bay="capacitor">
        <circle cx="126" cy="66" r="${9 + Math.min(4, ship.capacitorLevel)}" fill="#1b1442" stroke="${bayStroke('capacitor', '#b78cff')}" stroke-width="${bayWidth('capacitor')}"/>
        <circle cx="126" cy="66" r="4" fill="#b78cff"/>
      </g>

      <g class="bay-hotspot" data-action="select-bay" data-bay="mining">
        <rect x="64" y="29" width="24" height="9" rx="2" fill="#52351a" stroke="${bayStroke('mining', '#ffb469')}" stroke-width="${bayWidth('mining')}"/>
        <rect x="64" y="94" width="24" height="9" rx="2" fill="#52351a" stroke="${bayStroke('mining', '#ffb469')}" stroke-width="${bayWidth('mining')}"/>
      </g>

      <g class="bay-hotspot" data-action="select-bay" data-bay="hardpoint">
        <polygon points="140,48 160,55 140,59" fill="#4b1e2e" stroke="${bayStroke('hardpoint', '#ff7a7a')}" stroke-width="${bayWidth('hardpoint')}"/>
        <polygon points="140,84 160,77 140,73" fill="#4b1e2e" stroke="${bayStroke('hardpoint', '#ff7a7a')}" stroke-width="${bayWidth('hardpoint')}"/>
      </g>

      <g class="bay-hotspot" data-action="select-bay" data-bay="scanner">
        <polygon points="160,59 188,66 160,73" fill="#64f4df" fill-opacity="0.86" stroke="${bayStroke('scanner', '#ffffff')}" stroke-width="${bayWidth('scanner')}"/>
        ${Array.from({ length: scannerRings }, (_, i) => `<path d="M${198 + i * 7} ${56 - i * 4} Q${206 + i * 8} 66 ${198 + i * 7} ${76 + i * 4}" fill="none" stroke="#64f4df" stroke-width="1.3" opacity="${0.85 - i * 0.2}"/>`).join('')}
      </g>
    </svg>
  `;
}

function crewPortraitSvg(crew: CrewMember): string {
  const rng = mulberry32(hashSeed(crew.portraitSeed));
  const skinTones = ['#f3c6a5', '#d99e7a', '#8e5d45', '#b9d8f2', '#c8b8ef'];
  const skin = skinTones[Math.floor(rng() * skinTones.length)];
  const visorGlow = crew.color;
  return `
    <svg viewBox="0 0 74 86" width="74" height="86" aria-hidden="true">
      <path d="M12 86 C14 62, 60 62, 62 86 Z" fill="#182a4c" stroke="${visorGlow}" stroke-width="1.5"/>
      <circle cx="37" cy="36" r="19" fill="#0d1b36" stroke="${visorGlow}" stroke-width="1.8"/>
      <circle cx="37" cy="36" r="13.5" fill="${skin}"/>
      <rect x="26" y="30" width="22" height="7.5" rx="3.5" fill="#09152b" stroke="${visorGlow}" stroke-width="1.2"/>
      <circle cx="32.5" cy="33.8" r="1.6" fill="${visorGlow}"/>
      <circle cx="41.5" cy="33.8" r="1.6" fill="${visorGlow}"/>
    </svg>
  `;
}

function renderCrewDispatchList(state: GameState, targetAction: string, nodeId: number, poiId?: string, allowDispatch = true): string {
  const shipCrew = state.crew.filter((c) => c.assignment.kind === 'ship');
  return `
    <div class="dispatch-grid">
      ${shipCrew
        .map((c) => {
          const busy = isCrewBusy(state, c.id);
          const disabled = !allowDispatch || Boolean(busy);
          return `
            <div class="entity-card">
              <div class="crew-card-row">
                <div class="portrait-box">${crewPortraitSvg(c)}</div>
                <div>
                  <span class="rank-tag ${c.rank.toLowerCase()}">${c.rank}</span> <b>${escapeHtml(c.name)}</b>
                  <div style="color:${c.color};font-size:0.8rem;font-weight:600">${c.role} · Lv.${c.level}</div>
                  <div class="trait-line">${c.traits.map((t) => escapeHtml(getTraitDef(t).name)).join(' · ')}</div>
                </div>
              </div>
              <button type="button" class="${disabled ? '' : 'primary'}" data-action="${targetAction}" data-node="${nodeId}" ${poiId ? `data-poi="${escapeHtml(poiId)}"` : ''} data-crew="${escapeHtml(c.id)}" ${disabled ? 'disabled' : ''}>
                ${busy ? `Busy (${escapeHtml(busy.label)})` : !allowDispatch ? 'Ship Must Station Here' : `Dispatch ${escapeHtml(c.name)}`}
              </button>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderNodePopup(state: GameState, nodeId: number, now: number, backLabel?: string | null): { html: string; hasDrawer: boolean } {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  if (!node) return { html: '', hasDrawer: false };

  if (!node.revealed) {
    return {
      hasDrawer: false,
      html: `
        <div class="popup-head">
          <div>
            <div class="popup-kicker">Shrouded Signal</div>
            <h2>Uncharted Coordinates</h2>
          </div>
          ${renderOverlayControls(backLabel, 'Close')}
        </div>
        <p class="dim">This system is undiscovered. Automatic discovery is disabled.</p>
      `,
    };
  }

  const activeMission = isNodeBusy(state, node.id);
  const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
  const riskLabel = ['Safe', 'Low', 'Moderate', 'High'][node.riskTier] ?? 'High';
  const sys = node.system;
  const activePois = sys?.pois.filter((p) => !p.consumed).length ?? 0;

  const isHere = isShipStationedAt(state, node.id);
  const isInbound = state.shipTravel?.toNodeId === node.id;
  const dockedBeforeWarp = isDockedAt(state, state.currentNodeId);
  const knownCount = state.sector.nodes.filter((n) => n.revealed).length;

  let body = '';
  if (node.id === 0) {
    body = `
      <p class="dim">Home system inside <b>${knownCount > 1 ? escapeHtml(state.sector.name) : `Sector ${state.sector.depth}`}</b>. Enter to mine the Asteroid Belt, trade supply chains, or access starter storage at Helios Station.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
        ${
          !isHere && !isInbound && dockedBeforeWarp
            ? `<button type="button" data-action="undock-station">Undock First</button>`
            : ''
        }
        ${
          !isHere && !isInbound
            ? `<button type="button" class="primary" data-action="warp-system" data-node="${node.id}" ${dockedBeforeWarp ? 'disabled' : ''}>Fly to ${escapeHtml(node.name)}</button>`
            : ''
        }
        <button type="button" class="primary" data-action="enter-system" data-node="${node.id}" ${state.shipTravel ? 'disabled' : ''}>Enter ${escapeHtml(node.name)} System</button>
        <button type="button" data-action="open-popup" data-popup="cargo" data-push-back="true">Cargo Hold</button>
      </div>
    `;
  } else if (activeMission) {
    const rem = Math.max(0, (activeMission.endTime - now) / 1000);
    const pct = Math.max(4, Math.min(100, ((now - activeMission.startTime) / Math.max(1000, activeMission.endTime - activeMission.startTime)) * 100));
    body = `
      <div style="margin-bottom:12px">
        <button type="button" class="primary" style="width:100%" data-action="enter-system" data-node="${node.id}" ${(node.entered || isHere) && !state.shipTravel ? '' : 'disabled'}>
          Enter ${escapeHtml(node.name)} System Map (${sys.isBinary ? 'Binary Star' : 'Single Star'} · ${activePois} Targets)
        </button>
      </div>
      <div class="stat-tile">
        <span>Active Sector Expedition</span>
        <b>${escapeHtml(activeMission.label)} · ${formatDuration(rem)} remaining</b>
        <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
      </div>
    `;
  } else {
    const anomalySection =
      node.charted && node.anomaly && !node.anomaly.resolved
        ? `
          <div style="margin:14px 0;padding:14px;border-radius:14px;border:1px solid rgba(100,244,223,0.48);background:rgba(12,32,58,0.68)">
            <div class="popup-kicker">Sector Anomaly Detected</div>
            <h3>${escapeHtml(node.anomaly.title)}</h3>
            <p class="dim" style="margin:6px 0 8px">${escapeHtml(node.anomaly.description)}</p>
            ${!isHere ? `<div class="warn-callout" style="margin-bottom:6px">${escapeHtml(getRemoteActionReason(state, node.name))}</div>` : ''}
            ${node.anomaly.choices
              .map(
                (c) => `
              <button type="button" class="choice-card" data-action="resolve-anomaly" data-node="${node.id}" data-choice="${escapeHtml(c.id)}" ${isHere ? '' : 'disabled'}>
                <b>${escapeHtml(c.label)}</b>
                <span class="dim">${escapeHtml(c.detail)} · Min Floor Hazard ${Math.max(INITIAL_PRICES.minFloorRiskPct, c.riskPct)}%</span>
              </button>
            `,
              )
              .join('')}
          </div>
        `
        : '';
    body = `
      ${!isHere && !isInbound && dockedBeforeWarp ? `<div class="warn-callout" style="margin-bottom:10px">Undock from your current station before engaging Warp Drive.</div>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        ${
          !isHere && !isInbound && dockedBeforeWarp
            ? `<button type="button" data-action="undock-station">Undock Station</button>`
            : ''
        }
        ${
          !isHere && !isInbound
            ? `<button type="button" class="primary" style="flex:1" data-action="warp-system" data-node="${node.id}" ${dockedBeforeWarp ? 'disabled' : ''}>
                 Fly to ${escapeHtml(node.name)}
               </button>`
            : isInbound
              ? `<button type="button" style="flex:1" disabled>In Transit to ${escapeHtml(node.name)}</button>`
              : ''
        }
        <button type="button" class="${isHere ? 'primary' : ''}" style="flex:1" data-action="enter-system" data-node="${node.id}" ${(node.entered || isHere) && !state.shipTravel ? '' : 'disabled'}>
          ${node.entered || isHere ? `Open ${escapeHtml(node.name)} System Map` : 'Arrive First to Enter System'}
        </button>
      </div>
      ${anomalySection}
      <div class="row-item">
        <div>
          <b>Sector Recon Probe</b>
          <div class="dim">Charts this system &amp; reveals hyper-lanes · ${freeProbes}/${maxActiveProbes(state)} probes ready</div>
        </div>
        <button type="button" class="${freeProbes > 0 ? 'primary' : ''}" data-action="launch-probe" data-node="${node.id}" ${freeProbes > 0 ? '' : 'disabled'}>
          Launch Probe
        </button>
      </div>
      <div style="margin-top:10px">
        <div class="popup-kicker">Or Dispatch Bridge Personnel</div>
        ${renderCrewDispatchList(state, 'dispatch-crew', node.id)}
      </div>
    `;
  }

  return {
    hasDrawer: false,
    html: `
        <div class="popup-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.biome)} · ${escapeHtml(sys.classification)}</div>
          <h2>${escapeHtml(node.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>
      <div class="node-hero">
        <div class="node-emblem">${planetEmblemSvg(node)}</div>
        <div class="stat-grid" style="margin:0">
          <div class="stat-tile"><span>Yield Multiplier</span><b>x${node.rewardMult}</b></div>
          <div class="stat-tile"><span>Hazard Tier</span><b>${riskLabel}</b></div>
          <div class="stat-tile"><span>Sector Status</span><b>${node.charted ? 'Charted' : 'Uncharted'}</b></div>
          <div class="stat-tile"><span>Dark Matter Vein</span><b>${node.dmDeposit > 0 ? `${node.dmDeposit} DM` : 'None'}</b></div>
        </div>
      </div>
      ${body}
    `,
  };
}

function renderSystemPoiPopup(
  state: GameState,
  nodeId: number,
  poiId: string,
  tradeTab: 'overview' | 'trade' | 'contracts' | 'market',
  detailId: string | undefined,
  tradeSliderQty: number,
  now: number,
  backLabel?: string | null,
  marketUi?: MarketUiState,
): { html: string; hasDrawer: boolean } {
  const node = state.sector.nodes.find((n) => n.id === nodeId);
  const poi = node?.system?.pois.find((p) => p.id === poiId);
  if (!node || !poi) return { html: '', hasDrawer: false };
  const npcSurvey = getKnownNpcSurvey(state, nodeId, poi);
  const surveyCredit = npcSurvey ? `<div class="stat-tile" style="margin:8px 0">
    <span>Faction survey record</span><b style="color:${FACTIONS_CATALOG[npcSurvey.faction].color}">${escapeHtml(FACTIONS_CATALOG[npcSurvey.faction].name)}</b>
    <div class="dim">${formatStarwardDateShort(npcSurvey.discoveredSimMs)} · Independent survey</div>
  </div>` : '';
  const scienceHtml = renderPlanetaryScience(node, poi, state.sector.seed);

  const busy = isPoiBusy(state, nodeId, poiId);
  const freeProbes = Math.max(0, maxActiveProbes(state) - activeProbeCount(state));
  const cdMs = INITIAL_PRICES.systemPoi.persistentCooldownSec * 1000;
  const onCooldown = poi.persistent && poi.lastHarvestedAt > 0 && now < poi.lastHarvestedAt + cdMs;
  const cdSec = onCooldown ? Math.ceil((poi.lastHarvestedAt + cdMs - now) / 1000) : 0;
  const skills = getShipSkillPools(state);
  const isHere = isShipStationedAt(state, nodeId);
  const dockedHere = isDockedAt(state, nodeId, poiId);
  const dockedElsewhere = isDockedAt(state, nodeId) && !dockedHere;
  const flyingHere = state.localFlight?.nodeId === nodeId && state.localFlight.targetPoiId === poiId;
  const flyingOther = Boolean(state.localFlight && !flyingHere);
  const inApproach = isWithinApproachRange(state, nodeId, poiId);
  const inDockRange = poi.kind === 'base' ? isWithinDockingRange(state, nodeId, poiId) : false;
  const distPx = getDistanceToPoi(state, nodeId, poiId);
  const rangeLimit = poi.kind === 'base' ? getPoiDockingRangePx(poi) : getPoiApproachRangePx(poi);
  const enginesPowered = true;
  const canOperateLocal = isHere && !dockedElsewhere && !state.localFlight && inApproach;
  const canVisitAnchorHome = state.sector.depth === 1 && nodeId === 0 && poi.id === 'planet-0' && poi.kind === 'planet' && canOperateLocal;
  const flyPct =
    flyingHere && state.localFlight
      ? Math.min(100, Math.round((state.localFlight.elapsedMs / Math.max(1, state.localFlight.durationMs)) * 100))
      : 0;

  const flyActionInline =
    isHere && !dockedHere
      ? dockedElsewhere
        ? ` <button type="button" style="min-height:30px;padding:3px 9px;font-size:0.78rem;margin-left:8px" data-action="undock-station">Undock</button>`
        : flyingHere
          ? ''
          : (poi.kind === 'base' ? !inDockRange : !inApproach)
            ? ` <button type="button" class="${enginesPowered ? 'primary' : ''}" style="min-height:30px;padding:3px 9px;font-size:0.78rem;margin-left:8px" data-action="fly-poi" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${enginesPowered ? '' : 'disabled'}>${enginesPowered ? `Fly Here (${Math.round(distPx ?? 0)}u)` : 'Engines Off'}</button>`
            : ''
      : '';

  const remoteBanner = !isHere
    ? `<div class="warn-callout" style="margin-bottom:10px">${escapeHtml(getRemoteActionReason(state, node.name))}</div>`
    : flyingHere
      ? `<div class="warn-callout" style="margin-bottom:10px;border-color:rgba(100,244,223,0.45)">Approaching ${escapeHtml(poi.name)} (<span class="num" data-bind="local-flight-pct">${flyPct}%</span>) — local services unlock upon arrival.</div>`
      : dockedElsewhere
        ? `<div class="warn-callout" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Undock from your current station before interacting here.</span>${flyActionInline}</div>`
        : poi.kind === 'base' && !dockedHere
          ? !inDockRange
            ? `<div class="warn-callout" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Distance ${Math.round(distPx ?? 0)}u (docking range ${rangeLimit}u). Fly closer before docking.</span>${flyActionInline}</div>`
            : `<div class="warn-callout" style="margin-bottom:10px;border-color:rgba(100,244,223,0.45);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Within docking corridor (${Math.round(distPx ?? 0)}u). Dock to access station markets, refinery, storage, and contracts.</span><button type="button" class="primary" style="min-height:30px;padding:3px 9px;font-size:0.78rem" data-action="dock-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}">Dock Now</button></div>`
          : poi.kind !== 'base' && !inApproach
            ? `<div class="warn-callout" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span>Distance ${Math.round(distPx ?? 0)}u (approach range ${rangeLimit}u). Fly within approach range to interact.</span>${flyActionInline}</div>`
            : '';

  let drawerHtml: string | null = null;
  if (detailId?.startsWith('good:')) {
    const gid = detailId.slice(5) as GoodId;
    if (getGoodDef(gid)) {
      const mkt =
        poi.station?.market || (poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered ? poi.hub?.market : undefined);
      const faction = getPoiFaction(poi);
      let extra = '';
      if (mkt) {
        const b = getDynamicMarketPrice(gid, mkt, faction, 'buy', state, skills.trade);
        const s = getDynamicMarketPrice(gid, mkt, faction, 'sell', state, skills.trade);
        const chainRole = mkt.produces.includes(gid) ? 'Local Producer (Surplus)' : mkt.consumes.includes(gid) ? 'Industrial Consumer (High Demand)' : 'Transit Commodity';
        extra = `
          <div class="stat-tile" style="margin-top:8px">
            <span>Local Supply Chain</span>
            <b style="font-size:0.86rem">${chainRole}</b>
            <div class="dim">Stock: ${b.stock} · Scarcity x${s.scarcityMult.toFixed(2)}</div>
          </div>
        `;
      }
      drawerHtml = renderGoodDetailDrawer(state, gid, extra);
    }
  }

  // HABITABLE PLANET HUB TABS
  if (poi.kind === 'planet' && poi.hub) {
    const hub = poi.hub;
    const factionMeta = FACTIONS_CATALOG[hub.faction];
    const marketAccess = evaluateMarketAccess(state, nodeId, poiId);
    const commercialKnown = Boolean(poi.explored && poi.installationsRevealed && poi.commercialFacilityDiscovered);
    const activeTab = tradeTab === 'trade' ? 'trade' : 'overview';
    const tabBar = `
      <div class="tab-strip">
        <button type="button" class="${activeTab === 'overview' ? 'active' : ''}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="overview">Planet &amp; Outpost</button>
        ${poi.frontierOutpost ? '' : `<button type="button" class="${activeTab === 'trade' ? 'active' : ''}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="trade" ${commercialKnown ? '' : 'disabled'}>${commercialKnown ? 'Commercial Market' : 'Market (Survey Required)'}</button>`}
      </div>
    `;

    let inner = '';
    if (activeTab === 'trade') {
      if (!commercialKnown) {
        inner = `
          ${remoteBanner}
          <div class="warn-callout" style="margin-top:8px">
            <b>Commercial Infrastructure Unrevealed</b>
            <div class="dim" style="margin-top:4px">${escapeHtml(marketAccess.reason)}</div>
          </div>
          ${
            !poi.explored
              ? `<div style="margin-top:10px"><button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="explore-celestial" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? '' : 'disabled'}>Survey Surface Sites (+${poi.dataBonus} Data)</button></div>`
              : ''
          }
        `;
      } else {
        inner = `
          ${remoteBanner}
          ${renderMarketConsoleHtml(
            state,
            node,
            poi,
            hub.market,
            hub.faction,
            `${hub.archetype} Hub`,
            marketAccess,
            skills.trade,
            detailId,
            tradeSliderQty,
            marketUi,
            now,
          )}
        `;
      }
    } else {
      const canSettle =
        canOperateLocal &&
        !hub.outpostSettled &&
        state.credits >= INITIAL_PRICES.outpost.settleCredits &&
        getUnreservedGoodQty(state, 'rations') >= INITIAL_PRICES.outpost.settleRations &&
        getUnreservedGoodQty(state, 'water') >= INITIAL_PRICES.outpost.settleWater;

      const outpostCaps = hub.outpostSettled ? getOutpostCapabilities(poi) : [];
      const outpostOpsHtml = hub.outpostSettled
        ? `<div class="prod-card-list">
             ${ACTIVITY_RECIPES.filter((r) => r.locationKind === 'outpost')
               .map((r) => renderProductionRecipeCard(state, r, poi, outpostCaps, isHere, nodeId))
               .join('')}
           </div>`
        : '';

      const outpostCard = EXPLORATION_FOCUS ? '' : hub.outpostSettled
        ? `<div class="stat-tile" style="margin:10px 0">
             <span>Frontier Outpost Active · Level ${hub.outpostLevel}</span>
             <b>Physical Storage &amp; Industrial Facilities Online</b>
             <div class="dim" style="margin-top:4px">${hub.outpostCrewId ? 'Governor stationed on outpost assignment' : 'Unassigned — assign Crew in Crew Roster to staff local facilities'}</div>
           </div>
           ${outpostOpsHtml}`
        : `<div class="row-item">
             <div>
               <b>Settle Permanent Outpost</b>
               <div class="dim">Physical Storage &amp; Local Extraction Facilities · ${INITIAL_PRICES.outpost.settleCredits} CR, ${INITIAL_PRICES.outpost.settleRations} Rations, ${INITIAL_PRICES.outpost.settleWater} Water</div>
             </div>
             <button type="button" class="${canSettle ? 'primary' : ''}" data-action="settle-outpost" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canSettle ? '' : 'disabled'}>Settle Outpost</button>
           </div>`;

      const surveySurfaceRow = !poi.explored
        ? `<div class="row-item">
             <div>
               <b>Geological &amp; Surface Survey</b>
               <div class="dim">Reveal pre-existing planetary installations &amp; any commercial facility (+${poi.dataBonus} Data, one-time discovery)</div>
             </div>
             <button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="explore-celestial" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? '' : 'disabled'}>Survey Surface</button>
           </div>`
        : `<div class="stat-tile" style="margin-bottom:8px">
             <span>Surface Survey</span>
             <b style="color:var(--accent)">Complete · Installations &amp; ${commercialKnown ? 'Commercial Hub' : 'Deposits'} Cataloged</b>
           </div>`;

      const surveyRow = busy
        ? `<div class="stat-tile"><span>Probe Recon Active</span><b>${escapeHtml(busy.label)} · ${formatDuration(Math.max(0, (busy.endTime - now) / 1000))}</b></div>`
        : onCooldown
          ? `<div class="stat-tile"><span>Surface Probe Cooling</span><b>Ready in ${formatDuration(cdSec)}</b></div>`
          : `<div class="row-item">
               <div><b>Send Unmanned Recon Probe</b><div class="dim">Launches from current flagship position · ${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
               <button type="button" class="${isHere && freeProbes > 0 ? 'primary' : ''}" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? '' : 'disabled'}>Launch Probe</button>
             </div>`;

      const milestonesHtml = getExploreMilestonesHtml(poi, busy, true, commercialKnown);
      const depositsHtml = renderPoiDepositsSectionHtml(poi);
      const facilitiesHtml = EXPLORATION_FOCUS ? '' : renderPoiFacilitiesSectionHtml(state, nodeId, poi, canOperateLocal);
      const researchBuyerHtml =
        commercialKnown && hub.archetype === 'Research'
          ? renderResearchArchiveBuyerHtml(state, nodeId, poiId, canOperateLocal)
          : '';
      inner = `${remoteBanner}${milestonesHtml}${surveySurfaceRow}${depositsHtml}${outpostCard}${facilitiesHtml}${researchBuyerHtml}${surveyRow}`;
    }

    const kickerLabel = poi.frontierOutpost ? `${node.name} · Frontier Outpost` : commercialKnown
      ? `${node.name} · ${factionMeta.shortName} ${hub.archetype} Hub`
      : `${node.name} · ${poi.explored ? 'Surveyed Planet' : 'Unconfirmed Planet'}`;
    const heroSummary = poi.frontierOutpost ? '<p class="dim">Your frontier outpost provides storage and local facilities.</p>' : commercialKnown
      ? `<p class="dim" style="margin:0 0 8px">${escapeHtml(hub.archetype)} commercial market active. Trade goods within approach range.</p>
         <div class="dim" style="font-size:0.8rem">
           <b>Produces:</b> ${hub.market.produces.map((id) => getGoodDef(id).name).join(', ')}<br/>
           <b>Consumes:</b> ${hub.market.consumes.map((id) => getGoodDef(id).name).join(', ')}
         </div>`
      : `<p class="dim" style="margin:0 0 8px">Unconfirmed planetary surface in ${escapeHtml(node.name)}.</p>
         <div class="dim" style="font-size:0.8rem">Survey surface sites within approach range to reveal any pre-existing installations or commercial markets.</div>`;

    const planetSettlement = commercialKnown ? generateSettlementProfile(poi, state.sector.seed, nodeId) : null;
    const planetBanner = planetSettlement
      ? `${renderSceneBanner(planetSettlement.sceneKey, kickerLabel, poi.name, planetSettlement.motto)}
         ${planetSettlement.contacts[0] ? `<div class="settlement-card">${renderPortraitFrame(planetSettlement.contacts[0].speakerKey === 'kael' ? 'Kael' : poi.name, 'sm')}<div><div class="settlement-contact-head"><b>${escapeHtml(planetSettlement.contacts[0].name)}</b><span>${escapeHtml(planetSettlement.contacts[0].role)}</span></div><p>${escapeHtml(planetSettlement.contacts[0].rumor)}</p></div></div>` : ''}`
      : '';

    const mainHtml = `
      <div class="popup-head">
        <div>
          <div class="popup-kicker" style="color:${commercialKnown ? factionMeta.color : 'var(--dim)'}">${escapeHtml(kickerLabel)}</div>
          <h2>${escapeHtml(poi.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>
      ${planetBanner || `<div class="node-hero"><div class="node-emblem">${poiEmblemSvg(poi)}</div><div>${heroSummary}</div></div>`}
      ${surveyCredit}
      ${scienceHtml}
      ${tabBar}
      ${state.sector.depth === 1 && nodeId === 0 && poi.id === 'planet-0' && poi.kind === 'planet'
        ? `<div class="row-item" style="margin-top:8px"><div><b>Home Alley · Lower Port</b><div class="dim">Visit the pilot’s home on Anchor. Your ship must be in local approach range.</div></div><button type="button" class="${canVisitAnchorHome ? 'primary' : ''}" data-action="enter-anchor-home" ${canVisitAnchorHome ? '' : 'disabled'}>Visit Home</button></div>`
        : ''}
      ${inner}
    `;
    return wrapWithDrawer(mainHtml, drawerHtml);
  }

  // SPACE STATION POPUP (Ops | Refinery & Hoard Vault | Faction Contracts)
  if (poi.kind === 'base' && poi.station) {
    const st = poi.station;
    const isAnchor = isHeliosAnchorStation(state.sector.depth, nodeId, poiId);
    const canUseVault = st.claimed || isAnchor;
    const factionMeta = FACTIONS_CATALOG[st.faction];
    const dockCdSec = Math.max(8, INITIAL_PRICES.station.dockCooldownSec - (st.level - 1) * 2);
    const dockRem = st.lastDockAt > 0 ? Math.max(0, Math.ceil((st.lastDockAt + dockCdSec * 1000 - now) / 1000)) : 0;
    const upCost = stationUpgradeCost(st.level);
    const freeFer = getUnreservedGoodQty(state, 'ferronium');
    const canDockHere = isHere && !dockedElsewhere && !flyingHere && !flyingOther && inDockRange;
    const canClaim =
      !isAnchor &&
      dockedHere &&
      !st.claimed &&
      state.credits >= INITIAL_PRICES.station.claimCredits &&
      state.data >= INITIAL_PRICES.station.claimData &&
      freeFer >= INITIAL_PRICES.station.claimFerronium;
    const canUp =
      dockedHere &&
      st.level < INITIAL_PRICES.station.maxLevel &&
      state.credits >= upCost.credits &&
      state.data >= upCost.data &&
      freeFer >= upCost.ferronium;

    const stationMarketAccess = evaluateMarketAccess(state, nodeId, poiId);
    const tabBar = `
      <div class="tab-strip">
        <button type="button" class="${tradeTab === 'overview' ? 'active' : ''}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="overview">Station Ops</button>
        <button type="button" class="${tradeTab === 'market' ? 'active' : ''}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="market">Station Market</button>
 <button type="button" class="${tradeTab === 'trade' ? 'active' : ''}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="trade">${EXPLORATION_FOCUS ? 'Storage' : 'Facilities &amp; Vault'}</button>
        <button type="button" class="${tradeTab === 'contracts' ? 'active' : ''}" data-action="poi-tab" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-tab="contracts">Contracts</button>
      </div>
    `;

    let inner = '';
    if (tradeTab === 'market') {
      inner = `
        ${remoteBanner}
        ${renderMarketConsoleHtml(
          state,
          node,
          poi,
          st.market,
          st.faction,
          `${st.specialty} Station Mk.${st.level}`,
          stationMarketAccess,
          skills.trade,
          detailId,
          tradeSliderQty,
          marketUi,
          now,
        )}
      `;
    } else if (tradeTab === 'trade') {
      const stationStorageView = getLocationInventoryView(state, {
        kind: 'station',
        depth: state.sector.depth,
        nodeId,
        poiId,
      });
      const canDepositVault = Boolean(stationStorageView?.canDeposit);
      const canWithdrawVault = Boolean(stationStorageView?.canWithdraw);
      const legacyWithdrawOnly = stationStorageView?.storageRights === 'withdraw_only';

      const vaultHtml =
        canUseVault || legacyWithdrawOnly
          ? `
          <div style="margin-top:14px">
            <div class="popup-kicker" style="color:var(--warn)">${isAnchor ? 'League Starter Storage Vault (Leased)' : legacyWithdrawOnly ? 'Legacy Station Warehouse (Withdraw Only Until Claimed)' : 'Hoarding Warehouse'} (${tradeSliderQty}x Batch)</div>
            ${renderTradeSlider(tradeSliderQty, 'Vault Qty')}
            <div class="scroll-list-box">
              ${GOODS_LIST.map((g) => {
                const held = state.cargo[g.id] || 0;
                const free = getUnreservedGoodQty(state, g.id);
                const vaulted = st.warehouse?.[g.id] || 0;
                const cornered = isMarketCornered(state, g.id);
                return `
                  <div class="row-item">
                    <div>
                      <b style="display:inline-flex;align-items:center">${goodIconSvg(g.id, 16)}${escapeHtml(g.name)}</b>
                      ${cornered ? '<span class="badge-count" style="color:var(--warn)">MONOPOLY</span>' : ''}
                      <div class="dim num" style="font-size:0.78rem">Ship Free: ${free}${held > free ? ` (${held} Hold)` : ''} · Station Vault: ${vaulted}</div>
                    </div>
                    <div style="display:flex;gap:5px;align-items:center">
                      <button type="button" style="min-height:32px;padding:3px 9px;font-size:0.78rem" data-action="deposit-warehouse" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-good="${g.id}" data-qty="${tradeSliderQty}" ${dockedHere && canDepositVault && free > 0 ? '' : 'disabled'}>Store ${tradeSliderQty}</button>
                      <button type="button" style="min-height:32px;padding:3px 9px;font-size:0.78rem" data-action="withdraw-warehouse" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" data-good="${g.id}" data-qty="${tradeSliderQty}" ${dockedHere && canWithdrawVault && vaulted > 0 ? '' : 'disabled'}>Load ${tradeSliderQty}</button>
                      ${arrowBtn(`good:${g.id}`, detailId, `Inspect ${g.name} details`)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `
          : `<p class="dim" style="margin-top:14px">Claim Station Ownership on the <b>Station Ops</b> tab to unlock the Hoarding Warehouse Vault.</p>`;

      const facilitiesSection = EXPLORATION_FOCUS ? '' : renderPoiFacilitiesSectionHtml(state, nodeId, poi, dockedHere);
      const researchBuyerSection = renderResearchArchiveBuyerHtml(state, nodeId, poiId, dockedHere);

      inner = `
        ${remoteBanner}
        ${facilitiesSection}
        ${researchBuyerSection}
        ${vaultHtml}
      `;
    } else if (tradeTab === 'contracts') {
      const activeList = state.contracts.filter((c) => c.status === 'active');
      const availList = state.contracts.filter((c) => c.status === 'available');
      inner = `
        ${remoteBanner}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span class="dim">Earn Credits, Data, Dark Matter &amp; Faction Rep</span>
          <button type="button" style="min-height:34px;padding:4px 10px;font-size:0.82rem" data-action="refresh-contracts" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${dockedHere ? '' : 'disabled'}>Refresh Board</button>
        </div>
        ${activeList
          .map((c) => {
            const rem = Math.max(0, ((c.endTime || now) - now) / 1000);
            const pct = Math.max(4, Math.min(100, ((now - (c.startTime || now)) / Math.max(1000, c.durationSec * 1000)) * 100));
            return `
              <div class="stat-tile" style="margin-bottom:8px">
                <span>Active · ${escapeHtml(c.faction)}</span>
                <b>${escapeHtml(c.title)} · ${formatDuration(rem)}</b>
                <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
              </div>
            `;
          })
          .join('')}
        ${availList
          .map((c) => {
            const costText = [
              c.creditCost > 0 ? `${formatNum(c.creditCost)} CR` : '',
              c.goodId && c.goodQty ? `${c.goodQty}x ${getGoodDef(c.goodId).name}` : '',
            ]
              .filter(Boolean)
              .join(' + ');
            const rewardText = [
              c.creditReward > 0 ? `+${formatNum(c.creditReward)} CR` : '',
              c.dataReward > 0 ? `+${c.dataReward} Data` : '',
              c.dmReward > 0 ? `+${c.dmReward} DM` : '',
              c.repReward ? `+${c.repReward} Rep` : '',
            ]
              .filter(Boolean)
              .join(' · ');
            const reqQty = c.goodQty || 1;
            const freeQty = c.goodId ? getUnreservedGoodQty(state, c.goodId) : 0;
            const heldQty = c.goodId ? (state.cargo[c.goodId] || 0) : 0;
            const canAccept =
              dockedHere && state.credits >= c.creditCost && (!c.goodId || freeQty >= reqQty);
            const reserveNote = c.goodId && heldQty >= reqQty && freeQty < reqQty ? ` (${heldQty - freeQty} reserved)` : '';
            return `
              <div class="row-item">
                <div>
                  <b>${escapeHtml(c.title)}</b> <span class="dim">(${escapeHtml(c.faction)} · ${c.durationSec}s)</span>
                  <div class="dim">${escapeHtml(c.description)}</div>
                  <div class="dim num" style="color:var(--accent);font-size:0.78rem">Cost: ${costText || 'Free'}${reserveNote} → Reward: ${rewardText}</div>
                </div>
                <button type="button" class="${canAccept ? 'primary' : ''}" data-action="accept-contract" data-contract="${escapeHtml(c.id)}" ${canAccept ? '' : 'disabled'}>Sign</button>
              </div>
            `;
          })
          .join('')}
      `;
    } else {
      inner = `
        ${remoteBanner}
        <div class="row-item" style="border-top:0;padding-top:4px">
          <div>
            <b>${dockedHere ? 'Docking Mooring &amp; Recharge Bay' : 'Dock, Repair Hull &amp; Recharge'}</b>
            <div class="dim">${dockedHere ? `Docked at ${escapeHtml(poi.name)} · Undock to maneuver or engage Warp Drive` : `Restores Hull HP &amp; +Warp Charge at ${st.specialty} Station`}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${
              dockedHere
                ? `<button type="button" class="primary" data-action="undock-station">Undock</button>
                   <button type="button" data-action="dock-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${dockRem > 0 ? 'disabled' : ''}>${dockRem > 0 ? `Cooling (${dockRem}s)` : 'Recharge'}</button>`
                : `<button type="button" class="${canDockHere ? 'primary' : ''}" data-action="dock-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canDockHere ? '' : 'disabled'}>
                     ${!isHere ? 'Remote' : !inDockRange ? 'Approach First' : dockRem > 0 ? 'Dock Now' : 'Dock &amp; Recharge'}
                   </button>`
            }
          </div>
        </div>
        ${
          isAnchor
            ? `<div class="stat-tile" style="margin:8px 0">
                 <span>Owner: Frontier Trade League · Starter Port</span>
                 <b>League-Operated Starter Storage &amp; Market Access</b>
                 <div class="dim">Helios Anchor remains League property. You hold permanent docking, commercial market, refinery, and starter storage access here, without private station ownership.</div>
               </div>`
            : st.claimed
              ? `<div class="stat-tile" style="margin:8px 0">
                   <span>Station Owned (${st.specialty}) · Warehouse &amp; Facilities Active</span>
                   <b>Player-Controlled Warehouse &amp; Industrial Facilities</b>
                   <div class="dim">${st.assignedCrewId ? 'Commander stationed' : 'Unassigned — assign Crew in Crew Roster'}</div>
                 </div>`
              : `<div class="row-item">
                   <div>
                     <b>Claim Station Ownership</b>
                     <div class="dim">Unlock Warehouse Vault &amp; Facility Control · ${INITIAL_PRICES.station.claimCredits} CR + ${INITIAL_PRICES.station.claimData} Data + ${INITIAL_PRICES.station.claimFerronium}x Ferronium</div>
                   </div>
                   <button type="button" class="${canClaim ? 'primary' : ''}" data-action="claim-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canClaim ? '' : 'disabled'}>Claim</button>
                 </div>`
        }
        <div class="row-item">
          <div>
            <b>Expand Station Modules (Mk.${st.level}/${INITIAL_PRICES.station.maxLevel})</b>
            <div class="dim">+20% ${escapeHtml(node.name)} System yield, storage capacity &amp; facility throughput</div>
          </div>
          ${
            st.level >= INITIAL_PRICES.station.maxLevel
              ? '<span class="badge-count">MAX Mk.4</span>'
              : `<button type="button" class="${canUp ? 'primary' : ''}" data-action="upgrade-station" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canUp ? '' : 'disabled'}>
                   ${formatNum(upCost.credits)} CR + ${upCost.data} Data${upCost.ferronium > 0 ? ` + ${upCost.ferronium} Fer` : ''}
                 </button>`
          }
        </div>
      `;
    }

    const stationSettlement = generateSettlementProfile(poi, state.sector.seed, nodeId);
    const stationContact = stationSettlement.contacts[1] || stationSettlement.contacts[0];
    const mainHtml = `
      <div class="popup-head">
        <div>
          <div class="popup-kicker" style="color:${factionMeta.color}">${escapeHtml(node.name)} · ${escapeHtml(factionMeta.shortName)} · ${st.claimed ? 'Owned' : isAnchor ? 'League Starter' : 'Neutral'} ${escapeHtml(stationSettlement.archetypeLabel)} Mk.${st.level}${dockedHere ? ' · DOCKED' : ''}</div>
          <h2>${escapeHtml(poi.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>
      ${renderSceneBanner(stationSettlement.sceneKey, `${stationSettlement.archetypeLabel} · Bonus ×${getSystemStationBonus(node).toFixed(2)}`, poi.name, stationSettlement.motto)}
      ${stationContact ? `<div class="settlement-card">${renderPortraitFrame(stationContact.speakerKey === 'kael' ? 'Kael' : poi.name, 'sm')}<div><div class="settlement-contact-head"><b>${escapeHtml(stationContact.name)}</b><span>${escapeHtml(stationContact.role)}</span></div><p>${escapeHtml(stationContact.rumor)}</p></div></div>` : ''}
      ${tabBar}
      ${inner}
    `;
    return wrapWithDrawer(mainHtml, drawerHtml);
  }

  // ASTEROID BELTS, UNINHABITED PLANETS, DEPOSITS & ENCOUNTERS
  let body = '';
  const depositsSection = renderPoiDepositsSectionHtml(poi);

  if (poi.kind === 'asteroids') {
    body = `
      ${remoteBanner}
      ${depositsSection}
      <div class="extraction-actions">
        <div class="extraction-action">
          <div><b>Mining run</b><p>Draw a mining encounter from this belt's finite deposits.</p></div>
          <button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="start-mining-cards" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? '' : 'disabled'}>Start run</button>
        </div>
      </div>
      ${
        busy
          ? `<div class="stat-tile"><span>Active Belt Probe/Crew</span><b>${escapeHtml(busy.label)} · ${formatDuration(Math.max(0, (busy.endTime - now) / 1000))}</b></div>`
          : `<div class="extraction-action">
               <div><b>Send Automated Mining Probe</b><div class="dim">Extracts from finite belt deposits · ${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
               <button type="button" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? '' : 'disabled'}>Launch Probe</button>
             </div>`
      }
    `;
  } else if (poi.kind === 'encounter') {
    body = `
      ${remoteBanner}
      <div style="margin:10px 0 12px">
        <button type="button" class="${canOperateLocal ? 'primary' : ''}" style="width:100%" data-action="start-encounter-cards" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? '' : 'disabled'}>
          Open Rolling Encounter Deck
        </button>
      </div>
      <div class="row-item">
        <div><b>Send Recon Probe First</b><div class="dim">${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
        <button type="button" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? '' : 'disabled'}>Launch Probe</button>
      </div>
    `;
  } else if (busy) {
    const rem = Math.max(0, (busy.endTime - now) / 1000);
    body = `${remoteBanner}${(poi.kind === 'planet' || poi.kind === 'moon') ? getExploreMilestonesHtml(poi, busy, false, false) : ''}${depositsSection}<div class="stat-tile"><span>Survey Active</span><b>${escapeHtml(busy.label)} · ${formatDuration(rem)} remaining</b></div>`;
  } else if (onCooldown) {
    body = `${remoteBanner}${(poi.kind === 'planet' || poi.kind === 'moon') ? getExploreMilestonesHtml(poi, busy, false, false) : ''}${depositsSection}<div class="stat-tile"><span>Surface Survey Cooling</span><b>Ready in ${formatDuration(cdSec)}</b></div>`;
  } else {
    const isCelestialBody = poi.kind === 'planet' || poi.kind === 'moon';
    body = `
      ${remoteBanner}
      ${isCelestialBody ? getExploreMilestonesHtml(poi, busy, false, false) : ''}
      ${depositsSection}
      ${
        isCelestialBody && !poi.explored
          ? `<div class="row-item">
               <div><b>Surface Geological Survey</b><div class="dim">One-time discovery &amp; installation scan (+${poi.dataBonus} Data, finite deposit sample)</div></div>
               <button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="explore-celestial" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? '' : 'disabled'}>Survey Surface</button>
             </div>`
          : isCelestialBody
            ? `<div class="stat-tile" style="margin-bottom:8px"><span>Geological Survey</span><b style="color:var(--accent)">Surface Surveyed · Initial discovery complete (No Commercial Market)</b></div>`
            : ''
      }
      ${
        poi.kind === 'deposit'
          ? `<div class="row-item">
               <div><b>Tractor-Beam Harvest</b><div class="dim">Draws finite ore from remaining deposit reserves</div></div>
               <button type="button" class="${canOperateLocal ? 'primary' : ''}" data-action="quick-collect-poi" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${canOperateLocal ? '' : 'disabled'}>Collect Now</button>
             </div>`
          : ''
      }
      <div class="row-item">
        <div><b>Send Unmanned Recon Probe</b><div class="dim">Launches from flagship coordinates · ${freeProbes}/${maxActiveProbes(state)} probes ready</div></div>
        <button type="button" class="${isHere && freeProbes > 0 ? 'primary' : ''}" data-action="launch-sys-probe" data-node="${nodeId}" data-poi="${escapeHtml(poiId)}" ${isHere && freeProbes > 0 ? '' : 'disabled'}>Launch Probe</button>
      </div>
      <div style="margin-top:10px">
        <div class="popup-kicker">Or Dispatch Personnel</div>
        ${renderCrewDispatchList(state, 'launch-sys-crew', nodeId, poiId, isHere)}
      </div>
    `;
  }

  return {
    hasDrawer: false,
    html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">${escapeHtml(node.name)} System · ${escapeHtml(poi.subtitle)}</div>
          <h2>${escapeHtml(poi.name)}</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>
      <div class="node-hero">
        <div class="node-emblem">${poiEmblemSvg(poi)}</div>
        <div>
          <p class="dim" style="margin:0 0 10px">${escapeHtml(poi.description)}</p>
          <div class="stat-grid" style="margin:0">
            <div class="stat-tile"><span>System Bonus</span><b>x${getSystemStationBonus(node).toFixed(2)}</b></div>
            <div class="stat-tile"><span>Yield Mult</span><b>x${poi.yieldMult}</b></div>
            <div class="stat-tile"><span>Data Bonus</span><b>+${poi.dataBonus}</b></div>
          </div>
        </div>
      </div>
      ${surveyCredit}
      ${scienceHtml}
      ${body}
    `,
  };
}

function encounterArt(family: string): string {
  const symbols: Record<string, string> = {
    vein: '<path d="M35 49 29 31 40 15 51 30 46 49Z M29 31 40 36 51 30 M40 15 40 36 46 49"/>',
    contact: '<circle cx="40" cy="33" r="9"/><ellipse cx="40" cy="33" rx="23" ry="8" transform="rotate(-22 40 33)"/>',
    hazard: '<path d="M40 13 62 48 18 48Z M40 24V36 M40 41V43"/>',
    hostile: '<path d="M40 13 57 20 54 38 40 50 26 38 23 20Z M31 30 49 30 M40 22V39"/>',
  };
  return `<svg viewBox="0 0 80 64" class="enc-art" aria-hidden="true">
    <path d="M8 54 40 42 72 54 40 62Z" fill="currentColor" opacity=".12"/>
    <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${symbols[family] || ''}</g>
    <circle cx="13" cy="17" r="1.3" fill="currentColor" opacity=".5"/>
    <circle cx="65" cy="12" r="1" fill="currentColor" opacity=".7"/>
  </svg>`;
}

function renderCardsPopup(state: GameState, backLabel?: string | null): { html: string; hasDrawer: boolean } {
  const run = state.activeCardRun;
  if (!run) {
    return {
      hasDrawer: false,
      html: `
        <div class="popup-head">
          <div><div class="popup-kicker">Exploration Deck</div><h2>No Active Card Draw</h2></div>
          ${renderOverlayControls(backLabel, 'Close')}
        </div>
        <p class="dim">Enter a Star System and click <b>Sweep Contacts</b>, an <b>Asteroid Belt</b>, or a <b>Rolling Encounter</b> to draw from the deck.</p>
      `,
    };
  }

  const traits = aggregateShipTraitEffects(state.crew);
  const captain = state.crew.find((c) => c.rank === 'Captain' && c.assignment.kind === 'ship' && c.hp > 10);
  const captainCanAct = Boolean(captain && !run.captainUsed && run.phase === 'rigging');

  const cardsHtml = run.cards
    .map((c, idx) => {
      const isDrawn = run.drawnIndex === idx;
      if (run.phase === 'resolved' || (run.phase === 'drawn' && !isDrawn)) return '';
      const isRisky = c.family === 'hazard' || c.family === 'hostile';
      return `
        <article class="enc-card ${c.family} ${isDrawn ? 'drawn-focus' : ''}">
          <div class="enc-card-visual">
            <span class="enc-card-number">CARD ${String(idx + 1).padStart(2, '0')}</span>
            ${encounterArt(c.family)}
          </div>
          <div class="enc-card-copy">
            <div class="enc-card-category">${escapeHtml(c.subtitle)}</div>
            <h3>${escapeHtml(c.title)}</h3>
            <p>${escapeHtml(c.detail)}</p>
          </div>
          ${
            run.phase === 'rigging'
              ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
                   ${run.controlsLeft > 0 ? `<button type="button" data-action="reroll-card" data-index="${idx}">Replace card</button>` : ''}
                   ${
                     isRisky && captainCanAct
                       ? `<button type="button" class="void-btn" style="min-height:32px;padding:4px 8px;font-size:0.74rem" data-action="captain-override" data-index="${idx}" title="Captain Command Override (Once per draw)">Capt Override</button>`
                       : ''
                   }
                 </div>`
              : ''
          }
        </article>
      `;
    })
    .join('');

  let footer = '';
  if (run.phase === 'rigging') {
    footer = `
      <div class="enc-deck-footer">
        <span class="dim">Replace a card or draw from the deck.</span>
        <span class="enc-controls">Replacements left: <b>${run.controlsLeft}</b></span>
        <button type="button" class="primary" data-action="draw-card">Draw outcome</button>
      </div>
    `;
  } else if (run.phase === 'drawn' && run.drawnIndex !== null) {
    const drawn = run.cards[run.drawnIndex];
    footer = `
      <div style="margin-top:10px;padding:12px;border-radius:14px;border:1px solid rgba(255,180,105,0.48);background:rgba(44,22,22,0.45)">
        <div class="popup-kicker" style="color:var(--warn)">Card Pulled: ${escapeHtml(drawn.title)}</div>
        <div class="dim" style="margin-bottom:8px">
          Traits Active · Hazard Reduction -${traits.hazardReducePct}% · Floor Risk ≥ ${Math.max(INITIAL_PRICES.minFloorRiskPct, drawn.floorRiskPct)}% (Never 0%)
        </div>
        <button type="button" class="choice-card" data-action="resolve-card-tactic" data-tactic="safe">
          <b>${escapeHtml(drawn.tacticSafeLabel || 'Safe Evasion')}</b>
          <span class="dim">Mitigated Hull risk (min ${Math.max(INITIAL_PRICES.minFloorRiskPct, drawn.floorRiskPct)}% floor) · Partial Mineral/Data salvage</span>
        </button>
        <button type="button" class="choice-card" data-action="resolve-card-tactic" data-tactic="bold">
          <b>${escapeHtml(drawn.tacticBoldLabel || 'Bold Push')}</b>
          <span class="dim">Full Mineral &amp; Data haul · High chance of Hull &amp; Crew stress</span>
        </button>
      </div>
    `;
  } else if (run.phase === 'resolved') {
    footer = `
      <p class="dim" style="margin-top:8px">${escapeHtml(run.outcomeSummary || '')}</p>
      <div class="stat-grid">
        ${(run.outcomeStats || [])
          .map((s) => `<div class="stat-tile"><span>${escapeHtml(s.label)}</span><b>${escapeHtml(s.value)}</b></div>`)
          .join('')}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:10px">
        <button type="button" class="primary" data-action="close-overlay">Continue</button>
      </div>
    `;
  }

  return {
    hasDrawer: false,
    html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Encounter deck</div>
          <h2>${escapeHtml(run.sourceLabel)}</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>
      <div class="rolling-card-grid">${cardsHtml}</div>
      ${footer}
    `,
  };
}

function renderCargoPopup(state: GameState, targetLoc?: string, tradeSliderQty = 1, backLabel?: string | null, detailId?: string): { html: string; hasDrawer: boolean } {
  const res = renderCargoTransfersPopupHtml(state, targetLoc, tradeSliderQty, backLabel, detailId);
  return { html: res.html, hasDrawer: res.hasDrawer };
}

function renderCrewPopup(state: GameState, detailId?: string, backLabel?: string | null): { html: string; hasDrawer: boolean } {
  const offCount = countOfficers(state);
  const offCap = maxOfficerSlots(state);
  const crewCount = countEnlistedCrew(state);
  const crewCap = maxCrewSlots(state);
  const wageDue = totalPayrollCost(state);
  const traitsAgg = aggregateShipTraitEffects(state.crew);

  const facilities: Array<{ kind: 'station' | 'outpost'; nodeId: number; poiId: string; label: string }> = [];
  for (const node of state.sector.nodes) {
    for (const poi of node.system.pois) {
      if (poi.station?.claimed) {
        facilities.push({ kind: 'station', nodeId: node.id, poiId: poi.id, label: `${poi.name} (${poi.station.specialty})` });
      }
      if (poi.hub?.outpostSettled) {
        facilities.push({ kind: 'outpost', nodeId: node.id, poiId: poi.id, label: `${poi.name} Outpost` });
      }
    }
  }

  let drawerHtml: string | null = null;
  if (detailId?.startsWith('crew:')) {
    const cid = detailId.slice(5);
    const member = state.crew.find((c) => c.id === cid) || (state.recruitOffer || []).find((c) => c.id === cid);
    if (member) {
      const wage = crewMemberWage(member);
      const moraleLabel = member.morale >= 80 ? 'Inspired (1.15× Traits)' : member.morale < 40 ? 'Low Morale (0.5× Traits!)' : 'Steady (1.0×)';
      drawerHtml = `
        ${renderDetailCloseHeader(`${member.rank} Dossier`)}
        <h3>${escapeHtml(member.name)} · ${member.role}</h3>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Salary / 45s</span><b>${wage === 0 ? 'Profit Share' : `${wage} CR`}</b></div>
          <div class="stat-tile"><span>Morale Effect</span><b style="font-size:0.84rem">${moraleLabel}</b></div>
        </div>
        <div class="popup-kicker" style="margin-top:8px">Active Traits</div>
        ${member.traits
          .map((tid) => {
            const def = getTraitDef(tid);
            return `
              <div class="stat-tile" style="margin-top:6px">
                <span style="color:${def.tone === 'mixed' ? 'var(--warn)' : 'var(--accent)'}">${escapeHtml(def.name)}</span>
                <div class="dim" style="font-size:0.8rem">${escapeHtml(def.summary)}</div>
              </div>
            `;
          })
          .join('')}
        <div class="dim" style="font-size:0.8rem;margin-top:10px">${escapeHtml(ROLE_META[member.role]?.bonus || '')}</div>
      `;
    }
  }

  const supplyIds: GoodId[] = ['rations', 'water', 'plants', 'vitamins', 'medicines'];
  const supplyStrip = `
    <div class="supply-strip">
      ${supplyIds
        .map((id) => {
          const def = getGoodDef(id);
          const have = state.cargo[id] || 0;
          const free = getUnreservedGoodQty(state, id);
          return `<button type="button" data-action="supply-crew" data-good="${id}" ${free > 0 && state.crew.length > 0 ? '' : 'disabled'}>
            ${goodIconSvg(id, 14)}Use ${escapeHtml(def.name)} (${free}${have > free ? `/${have}` : ''})
          </button>`;
        })
        .join('')}
    </div>
  `;

  const rosterHtml = `
    <div class="scroll-list-box crew-scroll-grid">
      <div class="dispatch-grid compact-crew-grid">
        ${state.crew
          .map((c) => {
            const busy = isCrewBusy(state, c.id);
            const xpPct = Math.min(100, Math.round((c.xp / Math.max(1, c.xpNext)) * 100));
            const wage = crewMemberWage(c);
            const assignLabel = c.assignment.kind === 'ship' ? 'Flagship' : c.assignment.label;
            const facButtons =
              c.rank === 'Captain'
                ? ''
                : facilities
                    .filter((f) => !((c.assignment.kind === 'station' || c.assignment.kind === 'outpost') && c.assignment.poiId === f.poiId))
                    .map(
                      (f) => `<button type="button" style="min-height:30px;padding:3px 7px;font-size:0.74rem" data-action="assign-crew-facility" data-crew="${escapeHtml(c.id)}" data-kind="${f.kind}" data-node="${f.nodeId}" data-poi="${escapeHtml(f.poiId)}" data-label="${escapeHtml(f.label)}" ${busy ? 'disabled' : ''}>Post: ${escapeHtml(f.label.split(' ')[0])}</button>`,
                    )
                    .join('');

            return `
              <div class="entity-card compact-crew-card">
                <div class="crew-card-row">
                  <div class="portrait-box">${crewPortraitSvg(c)}</div>
                  <div style="min-width:0">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                      <span style="min-width:0"><span class="rank-tag ${c.rank.toLowerCase()}">${c.rank}</span> <b>${escapeHtml(c.name)}</b></span>
                      ${arrowBtn(`crew:${c.id}`, detailId, `Inspect ${c.name} traits`)}
                    </div>
                    <div class="dim num" style="font-size:0.76rem">${c.role} Lv.${c.level} · ${wage === 0 ? '0 CR' : `${wage} CR/45s`}</div>
                    <div class="dim num" style="font-size:0.74rem">HP ${Math.round(c.hp)}% · Mor ${Math.round(c.morale)}% · ${escapeHtml(assignLabel)}</div>
                    <div class="trait-line">${c.traits.map((t) => escapeHtml(getTraitDef(t).name)).join(' · ')}</div>
                    <div class="bar"><i style="width:${xpPct}%"></i></div>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                  ${
                    c.assignment.kind !== 'ship'
                      ? `<button type="button" style="min-height:30px;padding:3px 8px;font-size:0.74rem" data-action="assign-crew-ship" data-crew="${escapeHtml(c.id)}">Return to Ship</button>`
                      : facButtons || `<span class="dim" style="font-size:0.74rem">${c.rank === 'Captain' ? 'Command' : 'Active Duty'}</span>`
                  }
                  ${
                    c.rank !== 'Captain'
                      ? `<button type="button" class="danger" style="min-height:30px;padding:3px 8px;font-size:0.74rem" data-action="ask-dismiss-crew" data-crew="${escapeHtml(c.id)}" ${busy ? 'disabled' : ''}>Dismiss</button>`
                      : ''
                  }
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;

  const offers = state.recruitOffer || [];
  const candidatesHtml = offers
    .map((c) => {
      const isOff = c.rank === 'Officer';
      const cost = crewHireCost(isOff ? offCount : crewCount, c.rank);
      const hasRoom = isOff ? offCount < offCap : crewCount < crewCap;
      return `
        <div class="entity-card compact-crew-card">
          <div class="crew-card-row">
            <div class="portrait-box">${crewPortraitSvg(c)}</div>
            <div style="min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                <span style="min-width:0"><span class="rank-tag ${c.rank.toLowerCase()}">${c.rank}</span> <b>${escapeHtml(c.name)}</b></span>
                ${arrowBtn(`crew:${c.id}`, detailId, `Inspect ${c.name} traits`)}
              </div>
              <div style="color:${c.color};font-size:0.78rem;font-weight:600">${c.role} · Wage <span class="num">${crewMemberWage(c)} CR/45s</span></div>
              <div class="trait-line">${c.traits.map((t) => escapeHtml(getTraitDef(t).name)).join(' · ')}</div>
            </div>
          </div>
          <button type="button" class="primary" style="min-height:36px;padding:6px 10px" data-action="recruit-crew" data-crew="${escapeHtml(c.id)}" ${state.credits >= cost && hasRoom ? '' : 'disabled'}>
            ${hasRoom ? `Hire ${c.rank} (${formatNum(cost)} CR)` : `${c.rank} Bays Full`}
          </button>
        </div>
      `;
    })
    .join('');

  const mainHtml = `
    <div class="popup-head">
      <div>
        <div class="popup-kicker">1 Captain + Max ${offCap} Officers + Max ${crewCap} Crew</div>
        <h2>Command Roster &amp; Payroll</h2>
      </div>
      ${renderOverlayControls(backLabel, 'Close')}
    </div>
    <div class="stat-grid" style="margin-top:0">
      <div class="stat-tile"><span>Officers / Crew</span><b>${offCount}/${offCap} · ${crewCount}/${crewCap}</b></div>
      <div class="stat-tile"><span>Payroll (45s)</span><b style="color:var(--warn)">-${wageDue} CR</b></div>
      <div class="stat-tile"><span>Trait Bonuses</span><b>Mine x${traitsAgg.miningMult.toFixed(2)} · -${traitsAgg.hazardReducePct}% Haz</b></div>
    </div>
    <div class="popup-kicker">Crew Provisions</div>
    ${supplyStrip}
    ${rosterHtml}
    <div class="row-item" style="margin-top:12px">
      <div>
        <div class="popup-kicker">Recruitment Beacon</div>
        <b>Available Officers &amp; Specialists (Click ▶ for trait details)</b>
      </div>
      <button type="button" data-action="refresh-crew" ${state.data >= INITIAL_PRICES.crewRefreshDataCost ? '' : 'disabled'}>
        Refresh (${INITIAL_PRICES.crewRefreshDataCost} Data)
      </button>
    </div>
    <div class="scroll-list-box crew-scroll-grid">
      <div class="dispatch-grid compact-crew-grid">${candidatesHtml}</div>
    </div>
  `;
  return wrapWithDrawer(mainHtml, drawerHtml);
}

function renderShipPopup(
  state: GameState,
  selectedBay: ShipBayKey = 'drive',
  detailId?: string,
  tab: 'power' | 'modules' | 'facilities' = 'power',
  backLabel?: string | null,
): { html: string; hasDrawer: boolean } {
  const hullNames = ['Vanguard Corvette', 'Horizon Frigate', 'Aegis Cruiser'];
  const hullName = hullNames[Math.min(hullNames.length - 1, state.ship.hullTier - 1)];
  const hullCost = hullTierUpgradeCost(state.ship.hullTier);
  const ferHave = state.cargo.ferronium || 0;
  const canUpgradeHull =
    state.ship.hullTier < 3 &&
    state.credits >= hullCost.credits &&
    state.data >= hullCost.data &&
    ferHave >= hullCost.ferronium;

  const warpSpecs = getWarpDriveSpecs(state);

  const bays: Array<{ key: ShipBayKey; name: string; desc: string; lv: number; deepDetail: string }> = [
    { key: 'drive', name: 'Helios Drive', desc: '+14% flight speed &amp; cruise response', lv: state.ship.driveLevel, deepDetail: 'Primary fusion thrusters. Accelerates every sector expedition and cuts transit times.' },
    { key: 'cargo', name: 'Cargo Hold Bay', desc: '+14t Cargo capacity & +1 Trade pool per rank', lv: state.ship.cargoLevel, deepDetail: 'Pressurized cargo pods letting you haul heavy -ium minerals or hoard commodities.' },
    { key: 'quarters', name: 'Crew Quarters', desc: '+2 Max Crew Berths per rank (starts at 4)', lv: state.ship.quartersLevel, deepDetail: 'Habitat bunks expanding enlisted Crew slots beyond the starter 4-crew hull limit.' },
    { key: 'officers', name: 'Officer Cabins', desc: '+1 Max Officer Slot & helps unlock Fleet', lv: state.ship.officersLevel, deepDetail: 'Command suites allowing more Officers with double Traits and Fleet Commander duties.' },
    { key: 'mining', name: 'Mining Rig & Arm', desc: 'Rarer -ium mineral veins & belt yield', lv: state.ship.miningLevel, deepDetail: 'Articulated cutter beams raising drop odds for Sparklight, Rarium, Aetherium & Voidium.' },
    { key: 'scanner', name: 'Survey Array', desc: 'Survey data efficiency', lv: state.ship.scannerLevel, deepDetail: 'Improves data yield from ship-led surveys.' },
    { key: 'capacitor', name: 'Warp Drive & Core', desc: `Max ${warpSpecs.maxRangeLy} LY · Charge x${warpSpecs.chargeEfficiency} · Energy x${warpSpecs.energyEfficiency}`, lv: state.ship.capacitorLevel, deepDetail: 'Controls jump range in LY, warp charge generation efficiency, and reserve energy draw.' },
    { key: 'hardpoint', name: 'Defense Hardpoint', desc: 'Hazard card mitigation & Raider deterrence', lv: state.ship.hardpointLevel, deepDetail: 'Point-defense turrets reducing Hull damage during Hostile cards (min 12% floor risk still applies).' },
  ];

  let drawerHtml: string | null = null;
  if (tab === 'modules' && detailId?.startsWith('bay:')) {
    const bKey = detailId.slice(4) as ShipBayKey;
    const found = bays.find((x) => x.key === bKey);
    if (found) {
      const nextCost = shipBayCost(found.key, state.ship);
      drawerHtml = `
        ${renderDetailCloseHeader('Module Blueprint')}
        <h3>${escapeHtml(found.name)} (Mk.${found.lv})</h3>
        <p class="dim">${found.deepDetail}</p>
        <div class="stat-tile"><span>Next Upgrade Cost</span><b>${formatNum(nextCost.credits)} CR${nextCost.data > 0 ? ` + ${nextCost.data} Data` : ''}</b></div>
        <div class="stat-tile" style="margin-top:8px"><span>Fleet Hangar Cap</span><b>${maxFleetSlots(state)} Vessels Unlocked</b></div>
      `;
    }
  }

  const bayHtml = bays
    .map((b) => {
      const cost = shipBayCost(b.key, state.ship);
      const canBuy = state.credits >= cost.credits && state.data >= cost.data;
      const highlight = selectedBay === b.key ? 'border:1px solid var(--accent);padding:11px;border-radius:12px;background:rgba(18,42,74,0.55);' : '';
      const costLabel = `${formatNum(cost.credits)} CR${cost.data > 0 ? ` + ${cost.data} Data` : ''}`;
      return `
        <div class="row-item" style="${highlight}">
          <div>
            <b>${escapeHtml(b.name)}</b> <span class="badge-count">Mk.${b.lv}</span>
            <div class="dim">${b.desc}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" class="${canBuy ? 'primary' : ''}" data-action="upgrade-ship-bay" data-key="${b.key}" ${canBuy ? '' : 'disabled'}>
              ${costLabel}
            </button>
            ${arrowBtn(`bay:${b.key}`, detailId)}
          </div>
        </div>
      `;
    })
    .join('');

  const perks: Array<{ key: 'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters'; name: string; desc: string }> = [
    { key: 'warpDrive', name: 'Void Drive Harmonics', desc: '+2.2 LY Warp Range &amp; +12% flight speed' },
    { key: 'deepSensors', name: 'Quantum Deep Sensors', desc: '+1.5 LY Scan Range, +20 Power & -0.8s sweep cooldown' },
    { key: 'probeBay', name: 'Auxiliary Probe Rack', desc: '+1 permanent Recon Probe slot' },
    { key: 'crewQuarters', name: 'Void Crew Berths', desc: '+1 permanent Crew capacity slot' },
  ];

  const perksHtml = perks
    .map((p) => {
      const lv = state.voidPerks[p.key] || 0;
      const dmCost = voidPerkCost(p.key, lv);
      const canBuy = state.darkMatter >= dmCost;
      return `
        <div class="row-item">
          <div>
            <b>${escapeHtml(p.name)}</b> <span class="badge-count">Rank ${lv}</span>
            <div class="dim">${p.desc}</div>
          </div>
          <button type="button" class="${canBuy ? 'void-btn' : ''}" data-action="upgrade-void" data-key="${p.key}" ${canBuy ? '' : 'disabled'}>${dmCost} DM</button>
        </div>
      `;
    })
    .join('');

  const tabBar = `
    <div class="tab-strip">
      <button type="button" class="${tab === 'power' ? 'active' : ''}" data-action="set-ship-tab" data-tab="power">Power Network &amp; Schedule</button>
      <button type="button" class="${tab === 'modules' ? 'active' : ''}" data-action="set-ship-tab" data-tab="modules">Systems &amp; Bay Ranks</button>
      <button type="button" class="${tab === 'facilities' ? 'active' : ''}" data-action="set-ship-tab" data-tab="facilities">Hull &amp; Void Perks</button>
    </div>
  `;

  let bodyHtml = '';
  if (tab === 'power') {
    bodyHtml = renderPowerSectionHtml(state);
  } else if (tab === 'modules') {
    bodyHtml = `
      <div class="ship-hangar-hero">
        <div>
          ${flagshipSchematicSvg(state, selectedBay)}
          <div class="dim" style="font-size:0.74rem;text-align:center;margin-top:4px">Tap ship bays or ▶ arrows</div>
        </div>
        <div class="stat-grid" style="margin:0">
          <div class="stat-tile"><span>Hull Integrity</span><b class="num">${Math.round(state.ship.hullHp)}/${state.ship.hullMax}</b></div>
          <div class="stat-tile"><span>Warp Range</span><b class="num">${warpSpecs.maxRangeLy} LY Max</b></div>
          <div class="stat-tile"><span>Cruise · Probes</span><b class="num">x${shipCruiseSpeedMult(state)} · ${maxActiveProbes(state)}</b></div>
        </div>
      </div>
      <details class="disclosure-panel" open>
        <summary>Systems &amp; Bay Ranks (${bays.length} Ship Bays)</summary>
        <div class="disclosure-body">
          ${bayHtml}
        </div>
      </details>
    `;
  } else {
    bodyHtml = `
      <div class="stat-grid" style="margin-top:0">
        <div class="stat-tile"><span>Hull Integrity</span><b>${Math.round(state.ship.hullHp)}/${state.ship.hullMax} HP</b></div>
        <div class="stat-tile"><span>Crew Caps</span><b>${maxOfficerSlots(state)} Off / ${maxCrewSlots(state)} Crew</b></div>
      </div>
      <div class="row-item">
        <div>
          <b>Hull Repairs &amp; Frame Evolution</b>
          <div class="dim">
            ${state.ship.hullTier >= 3 ? 'Max Aegis Cruiser Hull active.' : `Next Frame: +70 HP, +1 Officer, +1 Crew &amp; Fleet Wing (${formatNum(hullCost.credits)} CR + ${hullCost.data} Data + ${hullCost.ferronium}x Ferronium from Flagship Cargo)`}
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" data-action="repair-hull" ${state.ship.hullHp < state.ship.hullMax ? '' : 'disabled'}>Repair Hull</button>
          ${
            state.ship.hullTier < 3
              ? `<button type="button" class="${canUpgradeHull ? 'primary' : ''}" data-action="upgrade-hull-tier" ${canUpgradeHull ? '' : 'disabled'}>Evolve Tier ${state.ship.hullTier + 1}</button>`
              : '<span class="badge-count">TIER 3 MAX</span>'
          }
        </div>
      </div>
      <div style="margin-top:14px">
        <div class="popup-kicker" style="color:var(--purple)">Void Perks (Dark Matter)</div>
        ${perksHtml}
      </div>
    `;
  }

  const mainHtml = `
    <div class="popup-head">
      <div>
        <div class="popup-kicker">Flagship Command · Tier ${state.ship.hullTier} ${hullName}</div>
        <h2>Ship Engineering &amp; Power Network</h2>
      </div>
      ${renderOverlayControls(backLabel, 'Close')}
    </div>
    ${tabBar}
    ${bodyHtml}
  `;
  return wrapWithDrawer(mainHtml, drawerHtml);
}

function renderFleetPopup(state: GameState, detailId?: string, now = Date.now(), backLabel?: string | null): { html: string; hasDrawer: boolean } {
  const cap = maxFleetSlots(state);
  const cost = fleetDeployCost(state.fleet.length);

  let drawerHtml: string | null = null;
  if (detailId?.startsWith('fleet:')) {
    const fid = detailId.slice(6);
    const v = state.fleet.find((x) => x.id === fid);
    if (v) {
      const eligible = state.crew.filter((c) => c.rank !== 'Captain' && c.assignment.kind === 'ship' && !isCrewBusy(state, c.id));
      const cargoCap = getFleetCargoCapacity(v);
      const cargoUsed = computeMapCapacityUnits(v.cargo);
      const cargoItems = Object.entries(v.cargo || {})
        .filter(([, q]) => (q || 0) > 0)
        .map(([gid, q]) => `${Math.floor(q || 0)}× ${getGoodDef(gid as GoodId).name}`);
      drawerHtml = `
        ${renderDetailCloseHeader('Escort Telemetry')}
        <h3>${escapeHtml(v.name)}</h3>
        <div class="dim">${escapeHtml(v.classLabel)} · Hull ${v.hullHp}/${v.hullMax} HP</div>
        <div class="stat-grid" style="grid-template-columns:1fr 1fr">
          <div class="stat-tile"><span>Earned Credits</span><b>${formatNum(v.totalCredits)}</b></div>
          <div class="stat-tile"><span>Earned Data</span><b>${formatNum(v.totalData)}</b></div>
        </div>
        <div class="stat-tile" style="margin-bottom:8px">
          <span>Physical Cargo (${cargoUsed}/${cargoCap} u)</span>
          <div class="dim" style="font-size:0.78rem">${cargoItems.length > 0 ? escapeHtml(cargoItems.join(', ')) : 'Empty hold (load via Logistics for physical trades)'}</div>
        </div>
        <div class="dim" style="font-size:0.8rem;margin-bottom:8px"><b>Last Report:</b> ${escapeHtml(v.lastReport)}</div>
        <div class="popup-kicker">Assign Ship Commander</div>
        ${v.commanderId ? `<button type="button" style="width:100%;margin-bottom:6px" data-action="assign-fleet-commander" data-fleet="${escapeHtml(v.id)}" data-crew="">Switch to Autopilot</button>` : ''}
        ${
          eligible.length > 0
            ? eligible
                .map(
                  (c) => `<button type="button" style="width:100%;margin-top:4px" data-action="assign-fleet-commander" data-fleet="${escapeHtml(v.id)}" data-crew="${escapeHtml(c.id)}">Command: ${escapeHtml(c.name)} (${c.rank})</button>`,
                )
                .join('')
            : '<div class="dim" style="font-size:0.78rem">No idle shipboard Officers/Crew free to command.</div>'
        }
      `;
    }
  }

  const fleetHtml = state.fleet.length
    ? state.fleet
        .map((v: FleetVessel) => {
          const cmd = v.commanderId ? state.crew.find((c) => c.id === v.commanderId) : null;
          const rem = v.active ? Math.max(0, Math.ceil((v.cycleEnd - now) / 1000)) : 0;
          const cargoUsed = computeMapCapacityUnits(v.cargo);
          const cargoCap = getFleetCargoCapacity(v);
          return `
            <div class="entity-card" style="margin-top:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div>
                  <b>${escapeHtml(v.name)}</b> <span class="dim">(${escapeHtml(v.classLabel)})</span>
                  <div class="dim num" style="font-size:0.78rem">Hull ${v.hullHp}/${v.hullMax} · Hold ${cargoUsed}/${cargoCap}u · Cmd: ${cmd ? escapeHtml(cmd.name) : 'AI Autopilot'} · ${v.active ? `${rem}s cycle` : 'Docked (Repair Needed)'}</div>
                </div>
                ${arrowBtn(`fleet:${v.id}`, detailId)}
              </div>
              <div class="tab-strip" style="margin:4px 0">
                <button type="button" class="${v.order === 'trade' ? 'active' : ''}" data-action="set-fleet-order" data-fleet="${escapeHtml(v.id)}" data-order="trade" disabled>Trade</button>
                <button type="button" class="${v.order === 'bounty' ? 'active' : ''}" data-action="set-fleet-order" data-fleet="${escapeHtml(v.id)}" data-order="bounty" disabled>Bounty</button>
                <button type="button" class="${v.order === 'explore' ? 'active' : ''}" data-action="set-fleet-order" data-fleet="${escapeHtml(v.id)}" data-order="explore" disabled>Explore</button>
              </div>
            </div>
          `;
        })
        .join('')
    : `<div class="stat-tile" style="margin-top:10px"><span>Active Escorts: 0/${cap}</span><div class="dim">No deployed escort vessels in this save.</div></div>`;

  const mainHtml = `
    <div class="popup-head">
      <div>
        <div class="popup-kicker">Autonomous Fleet Hangar (${state.fleet.length}/${cap} Vessels)</div>
        <h2>Fleet Command Hangar</h2>
      </div>
      ${renderOverlayControls(backLabel, 'Close')}
    </div>
    <div class="warn-callout" style="margin-bottom:10px">
      <b>Unavailable Until Stage 5 Economy Grounding:</b> Autonomous fleet commissioning and synthetic-yield orders are locked in the UI until Stage 5 replaces currency-printing fleet cycles with physical trade and logistics runs. Existing vessels remain inspectable below.
    </div>
    <div class="row-item" style="border-top:0;padding-top:2px">
      <div>
        <b>Commission Fleet Vessel (${state.fleet.length}/${cap})</b>
        <div class="dim">Cost: ${formatNum(cost.credits)} CR, ${cost.ferronium}x Ferronium, ${cost.data} Data · Gated until Stage 5</div>
      </div>
      <button type="button" data-action="deploy-fleet" disabled>Stage 5 Locked</button>
    </div>
    ${fleetHtml}
  `;
  return wrapWithDrawer(mainHtml, drawerHtml);
}

function renderFactionsPopup(state: GameState, detailId?: string, backLabel?: string | null): { html: string; hasDrawer: boolean } {
  const factionIds: FactionId[] = ['league', 'guild', 'syndicate'];

  let drawerHtml: string | null = null;
  if (detailId?.startsWith('faction:')) {
    const fid = detailId.slice(8) as FactionId;
    const meta = FACTIONS_CATALOG[fid];
    if (meta) {
      const rep = state.reputation[fid] || 0;
      drawerHtml = `
        ${renderDetailCloseHeader('Diplomatic Briefing', `color:${meta.color}`)}
        <h3>${escapeHtml(meta.name)}</h3>
        <div class="dim" style="margin:6px 0">${escapeHtml(meta.motto)}</div>
        <div class="stat-tile"><span>Current Standing</span><b>${rep >= 0 ? `+${rep}` : rep} / 100</b></div>
        <div class="dim" style="font-size:0.82rem;margin-top:8px">${escapeHtml(meta.perkSummary)}</div>
        ${fid === 'league' ? '<p class="dim">Local traffic · Trade couriers move available goods between League markets when a matching supply route exists.</p>' :
          fid === 'guild' ? '<p class="dim">Local traffic · Survey couriers visit public locations. Guild supply couriers can move goods between matching Guild markets.</p>' : ''}
        <div class="dim" style="font-size:0.78rem;margin-top:8px">Positive Rep grants up to -14% Hub purchase discount and +16% sale payouts.</div>
      `;
    }
  }

  const rows = factionIds
    .map((fid) => {
      const meta = FACTIONS_CATALOG[fid];
      const rep = state.reputation[fid] || 0;
      const pct = Math.max(4, Math.min(100, Math.round(((rep + 100) / 200) * 100)));
      const label = rep >= 40 ? 'Allied' : rep >= 10 ? 'Cordial' : rep <= -20 ? 'Hostile' : 'Neutral';
      return `
        <div class="entity-card" style="margin-top:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <b style="color:${meta.color}">${escapeHtml(meta.name)}</b> <span class="badge-count">${label} (${rep >= 0 ? `+${rep}` : rep})</span>
              <div class="dim" style="font-size:0.8rem">${escapeHtml(meta.perkSummary)}</div>
            </div>
            ${arrowBtn(`faction:${fid}`, detailId)}
          </div>
          <div class="rep-bar-track">
            <div class="rep-bar-fill" style="width:${pct}%;background:${meta.color}"></div>
          </div>
        </div>
      `;
    })
    .join('');

  const mainHtml = `
    <div class="popup-head">
      <div>
        <div class="popup-kicker">Sector Politics &amp; Standing</div>
        <h2>Faction Reputation</h2>
      </div>
      ${renderOverlayControls(backLabel, 'Close')}
    </div>
    <p class="dim" style="margin-top:0">Trade routes, Contracts, Bounty patrols, and Market Hoarding shift faction loyalty across the frontier. Click <b>▶</b> for tariff effects.</p>
    ${rows}
  `;
  return wrapWithDrawer(mainHtml, drawerHtml);
}

function renderJumpPopup(state: GameState, backLabel?: string | null): { html: string; hasDrawer: boolean } {
  const preview = sectorJumpDarkMatterPreview(state);
  const atFrontier = state.sector.depth === state.unlockedSectorDepth;
  const readyToUnlock = preview.chartedCount >= 2;
  const inTransit = Boolean(state.shipTravel);

  const unlockedCards = Array.from({ length: state.unlockedSectorDepth }, (_, i) => i + 1)
    .map((d) => {
      const isCurrent = d === state.sector.depth;
      const hist = state.sectorHistory.find((h) => h.depth === d);
      const secName = isCurrent ? state.sector.name : hist?.name || `Sector ${d}`;
      return `
        <div class="row-item">
          <div>
            <b>Sector ${d}: ${escapeHtml(secName)}</b>
            <div class="dim">${isCurrent ? 'Current Active Sector' : 'Unlocked — Safe hyper-lane return anytime'}</div>
          </div>
          ${
            isCurrent
              ? '<span class="badge-count">HERE</span>'
              : `<button type="button" class="primary" data-action="visit-sector" data-depth="${d}" ${inTransit ? 'disabled' : ''}>Travel Here</button>`
          }
        </div>
      `;
    })
    .join('');

  const blurredNextCards = [state.unlockedSectorDepth + 1, state.unlockedSectorDepth + 2]
    .map(
      (d) => `
      <div class="sector-blurred-tile" style="margin-top:8px">
        <div class="sector-blurred-preview">
          <b>Sector ${d}: [REDACTED HYPER-EXPANSE]</b>
          <div class="dim">High-purity Voidium belts, Deep Research Enclaves &amp; Unknown Anomalies</div>
        </div>
        <div class="dim" style="margin-top:6px;font-size:0.78rem">
          ${d === state.unlockedSectorDepth + 1 ? 'Chart 2+ systems in your frontier sector to clear the blur.' : `Unlocks after clearing Sector ${d - 1}.`}
        </div>
      </div>
    `,
    )
    .join('');

  return {
    hasDrawer: false,
    html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Galaxy Horizon · Sector ${state.unlockedSectorDepth} Unlocked</div>
          <h2>Sector Navigator &amp; Warp Jump</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>

      ${inTransit ? '<div class="warn-callout" style="margin-bottom:10px">Flagship is currently in warp transit — wait for arrival before jumping sectors.</div>' : ''}

      <div class="popup-kicker">Unlocked Sectors</div>
      ${unlockedCards}

      <div style="margin-top:14px">
        <div class="popup-kicker" style="color:var(--purple)">Shrouded Outer Frontier</div>
        ${blurredNextCards}
      </div>

      ${
        atFrontier
          ? `<div class="stat-grid" style="margin-top:12px">
               <div class="stat-tile"><span>Charted Outer Systems</span><b>${preview.chartedCount} / 2+ Req</b></div>
               <div class="stat-tile"><span>Jump Dark Matter</span><b style="color:var(--purple)">+${preview.total} DM</b></div>
             </div>
             <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px">
               <button type="button" data-action="close-overlay">Stay Here</button>
               <button type="button" class="void-btn" data-action="execute-jump" ${!inTransit && readyToUnlock ? '' : 'disabled'}>
                 Unlock &amp; Jump to Sector ${state.sector.depth + 1} (+${preview.total} DM)
               </button>
             </div>`
          : `<p class="dim" style="margin-top:12px">Travel back to Sector ${state.unlockedSectorDepth} to push the frontier deeper.</p>`
      }
    `,
  };
}

function renderCodexPopup(
  state: GameState,
  codexTab: 'discoveries' | 'feed' | 'settings',
  saveSlots: SaveSlotSummary[],
  backLabel?: string | null,
): { html: string; hasDrawer: boolean } {
  let inner = '';
  if (codexTab === 'discoveries') {
    const reports = state.researchReports || [];
    const unsoldCount = reports.filter((r) => r.soldToEntityId === null).length;
    const reportsHtml =
      reports.length > 0
        ? `<div class="popup-kicker" style="margin-top:10px">Unique Research Reports (${unsoldCount}/${reports.length} Unsold)</div>` +
          reports
            .slice(0, 12)
            .map(
              (r) => `
                <div class="row-item">
                  <div>
                    <b>${escapeHtml(r.title)}</b> <span class="state-chip ${r.soldToEntityId ? 'off' : 'on'}">${r.soldToEntityId ? 'SOLD' : 'UNSOLD'}</span>
                    <div class="dim">${escapeHtml(r.subjectName)} · Rarity x${r.rarityScore} · ${formatNum(r.creditValue)} CR${r.soldToEntityId ? ` · Buyer: ${escapeHtml(r.soldToLabel || r.soldToEntityId)}` : ' · Bring to Research Archive to sell'}</div>
                  </div>
                  <span class="dim num">S${r.sectorDepth}</span>
                </div>
              `,
            )
            .join('')
        : '';

    inner =
      `<div class="stat-grid" style="margin-top:0">
         <div class="stat-tile"><span>Unlocked Frontier</span><b>Sector ${state.unlockedSectorDepth}</b></div>
         <div class="stat-tile"><span>Research Reports</span><b>${unsoldCount} Unsold / ${reports.length}</b></div>
         <div class="stat-tile"><span>Lifetime Credits</span><b>${formatNum(state.lifetimeCredits)}</b></div>
       </div>` +
      reportsHtml +
      `<div class="popup-kicker" style="margin-top:10px">Discovery Log (${state.discoveries.length})</div>` +
      (state.discoveries.length
        ? state.discoveries
            .slice(0, 18)
            .map(
              (d) => `
          <div class="row-item">
            <div>
              <b>${escapeHtml(d.title)}</b>
              <div class="dim">${escapeHtml(d.detail)}</div>
            </div>
            <span class="dim num">S${d.depth}</span>
          </div>
        `,
            )
            .join('')
        : '<p class="dim">No discoveries logged yet.</p>');
  } else if (codexTab === 'feed') {
    inner = state.feed.length
      ? state.feed
          .slice(0, 20)
          .map((f) => `<div class="row-item"><span>${escapeHtml(f.text)}</span></div>`)
          .join('')
      : '<p class="dim">Flight log empty.</p>';
  } else {
    const trackCards = MUSIC_TRACKS.map(
      (t) => `
      <button type="button" class="track-card ${state.musicTrack === t.id ? 'active' : ''}" data-action="select-track" data-track="${t.id}">
        <span class="popup-kicker">${escapeHtml(t.mood)} · ${t.bpm} BPM</span>
        <b>${escapeHtml(t.title)}</b>
        <span class="dim" style="font-size:0.78rem">${escapeHtml(t.description)}</span>
      </button>
    `,
    ).join('');

    const currentTextSize = getStoredTextSize();
    const textSizeButtons = TEXT_SIZE_OPTIONS.map(
      (opt) => `
      <button type="button" class="text-size-btn ${currentTextSize === opt.id ? 'active' : ''}" data-action="set-text-size" data-size="${opt.id}" title="${escapeHtml(opt.desc)}">
        <b>${escapeHtml(opt.label)}</b>
        <span class="dim" style="font-size:0.72rem">${escapeHtml(opt.desc)}</span>
      </button>
    `,
    ).join('');

    const storageStatus = getStorageStatus();
    const slotRows = saveSlots
      .map((slot) => {
        const isCurrent = slot.slotId === state.slotId;
        const label = slot.slotId.replace('slot-', 'Slot ');
        const status = slot.status ?? (slot.exists ? 'valid' : 'empty');
        let metaText = 'Empty Frontier Slot';
        if (status === 'valid') {
          const locName = slot.currentSystemName || slot.sectorName || `Sector ${slot.sectorDepth}`;
          const knownTxt = slot.knownSystemsCount ? ` · ${slot.knownSystemsCount} known` : '';
          metaText = `Sector ${slot.sectorDepth} (${escapeHtml(locName)}${knownTxt}) · ${slot.darkMatter} DM · ${slot.crewCount} Crew`;
        } else if (status === 'incompatible') {
          metaText = `Incompatible Schema (v${slot.schemaVersion ?? '?'}) — Protected`;
        } else if (status === 'corrupt' || status === 'error') {
          metaText = `Unreadable (${escapeHtml(slot.errorMessage || 'Storage error')}) — Preserved`;
        }
        const canLoad = status === 'valid' || status === 'empty';
        return `
          <div class="row-item">
            <div>
              <b>${label}</b> ${isCurrent ? '<span class="badge-count">ACTIVE</span>' : ''}
              <div class="dim">${metaText}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${
                isCurrent
                  ? `<button type="button" data-action="save-now">Save</button>`
                  : `<button type="button" class="primary" data-action="switch-slot" data-slot="${slot.slotId}" ${canLoad ? '' : 'disabled'}>${status === 'valid' ? 'Load' : status === 'empty' ? 'Start Here' : 'Locked'}</button>
                     <button type="button" data-action="save-to-slot" data-slot="${slot.slotId}" ${status === 'incompatible' ? 'disabled' : ''}>Save Here</button>`
              }
              <button type="button" class="danger" data-action="ask-reset-slot" data-slot="${slot.slotId}" ${!slot.exists && !isCurrent ? 'disabled' : ''}>Wipe</button>
            </div>
          </div>
        `;
      })
      .join('');

    let backendBanner = 'Session Memory Save Slots (Volatile — IndexedDB unsupported)';
    if (storageStatus.backend === 'indexeddb') {
      if (storageStatus.persistent) {
        backendBanner = 'IndexedDB Save Slots (Schema v3 · Persistent)';
      } else if (storageStatus.availability === 'open-failed') {
        backendBanner = 'IndexedDB Save Slots (Unavailable — Database failed to open)';
      } else {
        backendBanner = 'IndexedDB Save Slots (Connecting)';
      }
    }
    const errorNotice = storageStatus.lastError
      ? `<div class="dim" style="color:var(--danger,#ff7a7a);margin:6px 0">${escapeHtml(storageStatus.lastError)}</div>`
      : '';

    inner = `
      <div class="entity-card" style="margin-bottom:14px">
        <div class="popup-kicker">Display &amp; Readability</div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <b>Global Text Size</b>
          <span class="dim" style="font-size:0.78rem">Applies across HUD, menus, markets, crew &amp; panels</span>
        </div>
        <div class="text-size-strip" role="group" aria-label="Global Text Size">${textSizeButtons}</div>
      </div>

      <div style="margin-bottom:14px">
        <div class="row-item" style="border-top:0;padding-top:0">
          <div>
            <b>Space Exploration Synth Music</b>
            <div class="dim">Lookahead scheduled (30fps mobile smooth)</div>
          </div>
          <button type="button" class="${state.musicEnabled ? 'primary' : 'muted-btn'}" data-action="toggle-music">
            ${state.musicEnabled ? 'Music: On' : 'Music: Muted'}
          </button>
        </div>
        <div class="track-grid">${trackCards}</div>
        <div class="slider-row">
          <label for="music-vol" class="dim">Volume</label>
          <input id="music-vol" type="range" min="0" max="100" value="${Math.round(state.musicVolume * 100)}" data-action="music-volume"/>
          <span class="num dim">${Math.round(state.musicVolume * 100)}%</span>
        </div>
      </div>

      <div class="row-item">
        <div><b>Synthesized Sound Effects</b><div class="dim">Chimes for trades, card draws, and docks</div></div>
        <button type="button" class="${state.sfxEnabled ? 'primary' : 'muted-btn'}" data-action="toggle-sfx">${state.sfxEnabled ? 'On' : 'Muted'}</button>
      </div>
      <div class="row-item">
        <div><b>Starfield &amp; Particle VFX (30 FPS)</b><div class="dim">Deep-space starfield &amp; warp bursts</div></div>
        <button type="button" class="${state.vfxEnabled ? 'primary' : 'muted-btn'}" data-action="toggle-vfx">${state.vfxEnabled ? 'On' : 'Off'}</button>
      </div>

      <div style="margin-top:14px">
        <div class="popup-kicker">${backendBanner}</div>
        ${errorNotice}
        ${slotRows}
      </div>

      <div class="entity-card" style="margin-top:14px;border-color:rgba(255,122,122,0.45)">
        <div class="popup-kicker" style="color:var(--danger)">Reset Game Data</div>
        <div class="row-item" style="border-top:0;padding:4px 0 0">
          <div>
            <b>Reset Game to Fresh Start</b>
            <div class="dim">Erases current mission progress, credits, resources, cargo, and discoveries back to zero while keeping audio &amp; display settings.</div>
          </div>
          <button type="button" class="danger" data-action="ask-reset-game">Reset Game</button>
        </div>
      </div>
    `;
  }

  return {
    hasDrawer: false,
    html: `
      <div class="popup-head">
        <div>
          <div class="popup-kicker">Ship Archive &amp; Settings</div>
          <h2>Codex, Settings &amp; Saves</h2>
        </div>
        ${renderOverlayControls(backLabel, 'Close')}
      </div>
      <div class="tab-strip">
        <button type="button" class="${codexTab === 'discoveries' ? 'active' : ''}" data-action="codex-tab" data-tab="discoveries">Discoveries</button>
        <button type="button" class="${codexTab === 'feed' ? 'active' : ''}" data-action="codex-tab" data-tab="feed">Flight Log</button>
        <button type="button" class="${codexTab === 'settings' ? 'active' : ''}" data-action="codex-tab" data-tab="settings">Settings &amp; Saves</button>
      </div>
      ${inner}
    `,
  };
}

export function renderPopupHtml(
  state: GameState,
  popup: PopupKind,
  codexTab: 'discoveries' | 'feed' | 'settings',
  saveSlots: SaveSlotSummary[],
  tradeSliderQty = 1,
  now = Date.now(),
  eventFilters: EventFilterState = { severity: 'all', category: 'all', cycle: 'all' },
  backLabel?: string | null,
  marketUi?: MarketUiState,
): { html: string; narrow: boolean; hasDrawer: boolean } | null {
  if (!popup) return null;

  switch (popup.type) {
    case 'node':
      return { ...renderNodePopup(state, popup.nodeId, now, backLabel), narrow: false };
    case 'systemPoi': {
      const rendered = renderSystemPoiPopup(
          state,
          popup.nodeId,
          popup.poiId,
          popup.tradeTab || 'overview',
          popup.detailId,
          tradeSliderQty,
          now,
          backLabel,
          marketUi,
        );
      const poi = state.sector.nodes.find((node) => node.id === popup.nodeId)?.system?.pois.find((item) => item.id === popup.poiId);
      const surface = poi && (poi.kind === 'planet' || poi.kind === 'moon') && !poi.subtitle.includes('Gas Giant')
        ? `<div class="row-item"><div><b>Planetary surface</b><div class="dim">Land to survey terrain, collect samples and inspect outpost sites. Approach the body first.</div></div><button type="button" class="primary" data-action="land-surface" data-node="${popup.nodeId}" data-poi="${escapeHtml(popup.poiId)}" ${canLandOnSurface(state, popup.nodeId, popup.poiId) ? '' : 'disabled'}>Land &amp; Explore</button></div>` : '';
      return {
        ...rendered,
        html: rendered.html + surface,
        narrow: false,
      };
    }
    case 'cards':
      return { ...renderCardsPopup(state, backLabel), narrow: false };
    case 'cargo':
      return { ...renderCargoPopup(state, popup.targetLoc, tradeSliderQty, backLabel, popup.detailId), narrow: false };
    case 'crew':
      return { ...renderCrewPopup(state, popup.detailId, backLabel), narrow: false };
    case 'ship':
      return null;
    case 'fleet':
      return { ...renderFleetPopup(state, popup.detailId, now, backLabel), narrow: false };
    case 'factions':
      return { ...renderFactionsPopup(state, popup.detailId, backLabel), narrow: false };
    case 'jump':
      return { ...renderJumpPopup(state, backLabel), narrow: false };
    case 'calendar':
      return null;
    case 'events':
      return renderEventsHistoryPopupHtml(state, eventFilters, backLabel);
    case 'criticalAlerts':
      return renderCriticalAlertsPopupHtml(state);
    case 'offlineSummary':
      return renderOfflineSummaryPopupHtml(state);
    case 'prototypeNote':
      return renderPrototypeNotePopupHtml(backLabel);
    case 'codex':
      return { ...renderCodexPopup(state, codexTab, saveSlots, backLabel), narrow: false };
    case 'result':
      return {
        narrow: true,
        hasDrawer: false,
        html: `
          <div class="popup-head">
            <div>
              <div class="popup-kicker">Telemetry Debrief</div>
              <h2>${escapeHtml(popup.title)}</h2>
            </div>
            ${renderOverlayControls(backLabel, 'Close')}
          </div>
          <p class="dim">${escapeHtml(popup.summary)}</p>
          <div class="stat-grid">
            ${popup.stats
              .map(
                (st) => `
              <div class="stat-tile"><span>${escapeHtml(st.label)}</span><b>${escapeHtml(st.value)}</b></div>
            `,
              )
              .join('')}
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:14px">
            <button type="button" class="primary" data-action="close-overlay">Continue</button>
          </div>
        `,
      };
    case 'confirm': {
      const attr = popup.confirmDataAttr || 'slot';
      return {
        narrow: true,
        hasDrawer: false,
        html: `
          <div class="popup-head">
            <div>
              <div class="popup-kicker">Confirmation Required</div>
              <h2>${escapeHtml(popup.title)}</h2>
            </div>
            ${renderOverlayControls(backLabel, 'Cancel')}
          </div>
          <p class="dim">${escapeHtml(popup.message)}</p>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
            <button type="button" data-action="overlay-back">Cancel</button>
            <button type="button" class="danger" data-action="${escapeHtml(popup.confirmAction)}" ${popup.confirmArg ? `data-${attr}="${escapeHtml(popup.confirmArg)}"` : ''}>Confirm</button>
          </div>
        `,
      };
    }
  }
}
