import { acknowledgeEvent } from '../scripts/events';
import { flightTrailStart } from './flightVisuals';
import { getFactionTrafficRoutes, getTrafficPosition } from '../scripts/factionTraffic';
import { getSystemPositions, getVisualOrbitalTime } from '../scripts/orbits';
import { formatHudClock } from '../scripts/calendar';
import {
  advanceSimulation,
  acceptFactionContract,
  acknowledgeCriticalEventAction,
  assignCrewToFacility,
  assignFleetCommander,
  buyHubGood,
  cancelActivityAction,
  cancelLocalFlight,
  captainDowngradeCard,
  claimSystemStation,
  depositWarehouseGood,
  dismissCrewMember,
  dismissOfflineSummaryAction,
  dispatchCrewMission,
  dockAtStation,
  drawRollingCard,
  executeSectorJump,
  exploreCelestialBody,
  flyToSystemCoordinates,
  flyToSystemPoi,
  jettisonCargoItem,
  launchProbeMission,
  launchSystemPoiMission,
  quickCollectSmallPoi,
  recruitCrewMember,
  refineMineralAtStation,
  refreshCrewPool,
  refreshFactionContracts,
  reorderCustomPowerAction,
  repairFleetVessel,
  repairShipHull,
  rerollCardSlot,
  resolveAnomalyChoice,
  resolveCardTactic,
  sellHubGood,
  sellResearchReportAction,
  setOfflineBehaviorAction,
  setPowerProfileAction,
  setSimSpeedAction,
  settlePlanetOutpost,
  startCardRun,
  startFacilityActivityAction,
  startFacilityProductionJobAction,
  supplyCrewGood,
  toggleActivityNotificationPrefAction,
  toggleFacilityAction,
  transferCargoBetweenLocationsAction,
  undockFromStation,
  upgradeShipBay,
  upgradeShipHullTier,
  upgradeSystemStation,
  upgradeVoidPerk,
  visitUnlockedSector,
  warpToNeighborSector,
  warpToSystem,
  withdrawWarehouseGood,
  type EngineActionOutcome,
} from '../scripts/engine';
import { fx } from '../scripts/fx';
import { getGoodDef, type GoodId } from '../scripts/goods';
import { MUSIC_TRACKS, musicSynth } from '../scripts/music';
import {
  clampSystemCoord,
  createFreshState,
  formatDuration,
  formatNum,
  getFlagshipLocalPosition,
  getStationMoorPosition,
  getFlagshipSectorPosition,
  isDockedAt,
  maxCargoCapacity,
  usedCargoWeight,
} from '../scripts/state';
import { deleteSlot, listSaveSlots, loadSlot, SAVE_SLOTS, saveSlot, setActiveSlotId } from '../scripts/storage';
import type {
  ActivityKind,
  ContextSelection,
  EventCategory,
  EventSeverity,
  GameState,
  MusicTrackId,
  PopupKind,
  PowerModuleId,
  PowerProfileId,
  SaveSlotId,
  SaveSlotSummary,
  ShipBayKey,
  SimSpeed,
} from '../scripts/types';
import { isValidTextSize, initTextSizePreference, setTextSizePreference } from './displaySettings';
import { renderHudBar, renderImportantBanner, renderMapEdgeControls } from './hud';
import { MapViewportController } from './mapViewport';
import { renderNavMenuHtml } from './navMenu';
import { areAllSectorTargetsMapped, areAllSystemPoisSwept, renderContextDrawerHtml, type EventFilterState } from './panels';
import { renderPopupHtml, type MarketUiFeedback } from './popups';
import { renderStarMap } from './starMap';
import { UIStateController, type PrimaryInterfaceState } from './uiState';

export class StarwardShell {
  private state: GameState;
  private ui = new UIStateController();
  private activeSystemNodeId: number | null = null;
  private lastMapSelection: ContextSelection = null;
  private shipTab: 'power' | 'modules' | 'facilities' = 'power';
  private eventFilters: EventFilterState = { severity: 'all', category: 'all', cycle: 'all' };
  private tradeSliderQty = 1;
  private marketSide: 'buy' | 'sell' = 'buy';
  private selectedMarketGoodId: GoodId | null = null;
  private marketTradeQty = 1;
  private marketFeedback: MarketUiFeedback | null = null;
  private codexTab: 'discoveries' | 'feed' | 'settings' = 'discoveries';
  private saveSlots: SaveSlotSummary[] = [];
  private toastTimer = 0;
  private warpBannerTimer = 0;
  private lastStorageErrorToastAt = 0;
  private lastClick = { x: 0, y: 0 };
  private viewport = new MapViewportController();
  private historyPushed = false;
  private visualShipPos: { scope: 'sector' | 'system'; x: number; y: number; headingDeg: number } | null = null;
  private shipRafId = 0;
  private craftRafId = 0;
  private lastShipRafMs = 0;

  private appShellEl!: HTMLElement;
  private hudEl!: HTMLElement;
  private bannerEl!: HTMLElement;
  private mapEl!: HTMLElement;
  private mapEdgeEl!: HTMLElement;
  private overlayLayerEl!: HTMLElement;
  private warpBannerEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private mountedRoot: HTMLElement | null = null;

  private readonly onRootClick = (ev: MouseEvent) => this.handleClick(ev);
  private readonly onRootInput = (ev: Event) => this.handleInput(ev);
  private readonly onRootKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      const target = (ev.target as HTMLElement | null)?.closest('[data-action]') as HTMLElement | null;
      if (target && target.tagName !== 'BUTTON') {
        ev.preventDefault();
        target.click();
      }
    }
  };
  private readonly onUnlockMusic = () => {
    musicSynth.unlockAndStart();
  };

  private readonly onWindowKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      const changed = this.ui.handleEscape(this.state);
      if (changed) {
        if (this.ui.getActive().kind === 'none') {
          this.lastMapSelection = null;
        }
        fx.playTone('click', this.state.sfxEnabled);
        this.syncOverlayHistoryState();
        this.renderAll();
      } else if (this.ui.isCriticalLocked(this.state)) {
        this.showToast('Acknowledge critical alerts to resume command.');
      }
    }
  };

  private readonly onPopState = () => {
    this.historyPushed = false;
    if (this.ui.getActive().kind !== 'none') {
      if (this.ui.isCriticalLocked(this.state)) {
        this.syncOverlayHistoryState();
        this.showToast('Acknowledge critical alerts to resume command.');
        return;
      }
      if (this.ui.hasBackTarget()) {
        this.ui.goBack(this.state);
        this.syncOverlayHistoryState();
      } else {
        this.lastMapSelection = null;
        this.ui.closeToMap(this.state);
      }
      this.renderAll();
    }
  };

  constructor(initialState: GameState) {
    this.state = initialState;
    initTextSizePreference();
  }

  mount(root: HTMLElement): void {
    this.destroy();
    this.mountedRoot = root;

    root.innerHTML = `
      <div class="app-shell" data-ui-mode="none">
        <main class="map-stage" id="map-stage" aria-label="Star Sector Map"></main>
        <header class="hud-bar" id="hud-bar"></header>
        <div class="important-banner-slot" id="important-banner" hidden></div>
        <div class="map-edge-layer" id="map-edge-layer"></div>
        <div class="overlay-layer" id="overlay-layer" hidden data-mode="none"></div>
      </div>
      <div class="warp-fx-banner" id="warp-fx-banner" hidden role="status"></div>
      <div id="toast" hidden role="status" aria-live="polite"></div>
    `;

    this.appShellEl = root.querySelector('.app-shell')!;
    this.hudEl = root.querySelector('#hud-bar')!;
    this.bannerEl = root.querySelector('#important-banner')!;
    this.mapEl = root.querySelector('#map-stage')!;
    this.mapEdgeEl = root.querySelector('#map-edge-layer')!;
    this.overlayLayerEl = root.querySelector('#overlay-layer')!;
    this.warpBannerEl = root.querySelector('#warp-fx-banner')!;
    this.toastEl = root.querySelector('#toast')!;

    this.viewport.bindStage(this.mapEl);
    this.viewport.setLongPressHandler((ev) => this.handleMapLongPress(ev));
    this.viewport.setZoomReadoutElement(this.mapEdgeEl);
    this.syncVisualShipFromState(true);
    fx.setVfxEnabled(this.state.vfxEnabled);
    musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);

    window.addEventListener('pointerdown', this.onUnlockMusic, { once: true });
    window.addEventListener('keydown', this.onUnlockMusic, { once: true });

    root.addEventListener('click', this.onRootClick);
    root.addEventListener('input', this.onRootInput);
    root.addEventListener('keydown', this.onRootKeyDown);

    window.addEventListener('keydown', this.onWindowKeyDown);
    window.addEventListener('popstate', this.onPopState);

    void this.refreshSlotSummaries();
    this.renderAll();
    this.ensureShipAnimationLoop();
  }

  destroy(): void {
    this.stopShipAnimationLoop();
    if (this.craftRafId) window.cancelAnimationFrame(this.craftRafId);
    this.craftRafId = 0;
    window.clearTimeout(this.toastTimer);
    window.clearTimeout(this.warpBannerTimer);
    this.viewport.setLongPressHandler(null);
    this.viewport.unbindStage();
    if (this.mountedRoot) {
      this.mountedRoot.removeEventListener('click', this.onRootClick);
      this.mountedRoot.removeEventListener('input', this.onRootInput);
      this.mountedRoot.removeEventListener('keydown', this.onRootKeyDown);
      this.mountedRoot = null;
    }
    window.removeEventListener('pointerdown', this.onUnlockMusic);
    window.removeEventListener('keydown', this.onUnlockMusic);
    window.removeEventListener('keydown', this.onWindowKeyDown);
    window.removeEventListener('popstate', this.onPopState);
  }

  getState(): GameState {
    return this.state;
  }

  getUIState(): PrimaryInterfaceState {
    return this.ui.getActive();
  }

  recalculateViewport(): void {
    this.viewport.recalculateOnResize();
  }

  setInitialPopup(popup: PopupKind): void {
    if (popup === null) {
      this.ui.closeToMap(this.state);
    } else {
      this.ui.openPopup(popup);
    }
    this.syncOverlayHistoryState();
    this.renderHudAndOverlays();
  }

  private syncOverlayHistoryState(): void {
    if (typeof window === 'undefined' || !window.history?.pushState) return;
    const isOverlayOpen = this.ui.getActive().kind !== 'none';
    if (isOverlayOpen && !this.historyPushed) {
      try {
        window.history.pushState({ starwardOverlay: true }, '');
        this.historyPushed = true;
      } catch {
        // Ignore history restriction in sandboxed frames
      }
    }
  }

  async refreshSlotSummaries(): Promise<void> {
    try {
      this.saveSlots = await listSaveSlots();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err ?? 'Unknown storage error');
      this.saveSlots = SAVE_SLOTS.map((slotId) => ({
        slotId,
        exists: true,
        savedAt: 0,
        sectorDepth: 0,
        sectorName: 'Storage Read Error',
        darkMatter: 0,
        crewCount: 0,
        status: 'error',
        errorMessage: msg,
      }));
      this.reportStorageError('Unable to list save slots', err, false);
    }
    const activePopup = this.ui.getActivePopup();
    if (activePopup?.type === 'codex' && this.codexTab === 'settings') {
      this.renderOverlayLayer();
    }
  }

  reportStorageError(context: string, err: unknown, forceToast = true): void {
    const detail = err instanceof Error ? err.message : String(err ?? 'Unknown storage failure');
    const now = Date.now();
    if (forceToast || now - this.lastStorageErrorToastAt >= 12000) {
      this.lastStorageErrorToastAt = now;
      this.showToast(`${context}: ${detail}`);
    }
    const activePopup = this.ui.getActivePopup();
    if (activePopup?.type === 'codex' && this.codexTab === 'settings') {
      this.renderOverlayLayer(now);
    }
  }

  async persistState(now = Date.now(), notifySuccess = false): Promise<void> {
    try {
      const res = await saveSlot(this.state, now);
      if (notifySuccess) {
        await this.refreshSlotSummaries();
        const label = res.slotId.replace('slot-', 'Slot ');
        this.showToast(
          res.persistent
            ? `Saved ${label} to IndexedDB.`
            : `Saved ${label} in volatile session memory (IndexedDB unavailable).`,
        );
      }
    } catch (err) {
      this.reportStorageError('Save failed', err, notifySuccess);
    }
  }

  private showWarpBanner(label: string): void {
    this.warpBannerEl.hidden = false;
    this.warpBannerEl.innerHTML = `
      <span>✦ ${label}</span>
      <button type="button" class="banner-btn" data-action="skip-warp-fx">Skip FX</button>
    `;
    window.clearTimeout(this.warpBannerTimer);
    this.warpBannerTimer = window.setTimeout(() => {
      this.warpBannerEl.hidden = true;
    }, 1800);
  }

  applyOutcomes(outcomes: EngineActionOutcome[]): void {
    let needsRender = false;
    for (const o of outcomes) {
      if (o.toast) this.showToast(o.toast);
      if (o.sound) fx.playTone(o.sound, this.state.sfxEnabled);
      if (o.warpStreak) {
        fx.triggerWarpStreak();
        if (o.toast) this.showWarpBanner(o.toast);
      } else if (o.burstColor) {
        fx.triggerBurst(this.lastClick.x, this.lastClick.y, o.burstColor);
      }
      if (o.floatText) fx.spawnFloatText(o.floatText, this.lastClick.x || undefined, this.lastClick.y || undefined);
      if (o.popup !== undefined) {
        this.ui.applyEnginePopupOutcome(o.popup, this.state);
        this.syncOverlayHistoryState();
      }
      needsRender = true;
    }
    if (needsRender) {
      if (this.activeSystemNodeId !== null && !this.state.sector.nodes.some((n) => n.id === this.activeSystemNodeId)) {
        this.activeSystemNodeId = null;
        this.lastMapSelection = null;
        this.viewport.reset();
      }
      if (this.ui.getActive().kind === 'none') {
        this.lastMapSelection = null;
      }
      void this.persistState();
      this.renderAll();
    }
  }

  private isReducedMotion(): boolean {
    return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }

  private normalizeAngleDeg(deg: number): number {
    let a = ((deg + 180) % 360 + 360) % 360 - 180;
    return a;
  }

  private lerpAngleDeg(fromDeg: number, toDeg: number, alpha: number): number {
    const diff = this.normalizeAngleDeg(toDeg - fromDeg);
    return this.normalizeAngleDeg(fromDeg + diff * alpha);
  }

  private computeLiveShipTarget(now = Date.now()): {
    scope: 'sector' | 'system';
    x: number;
    y: number;
    headingDeg: number;
    inTransit: boolean;
  } | null {
    if (this.activeSystemNodeId !== null) {
      if (this.state.shipTravel || this.state.currentNodeId !== this.activeSystemNodeId) {
        return null;
      }
      const base = getFlagshipLocalPosition(this.state);
      const lf = this.state.localFlight;
      if (!lf || lf.nodeId !== this.activeSystemNodeId || this.state.calendar.speed === 0 || this.state.calendar.pausedByCriticalEvent) {
        return {
          scope: 'system',
          x: base.x,
          y: base.y,
          headingDeg: base.headingDeg,
          inTransit: base.inFlight,
        };
      }
      const localRate = Math.max(1, Math.min(3, this.state.calendar.speed));
      const subTickRealMs = Math.max(0, Math.min(1000, now - (this.state.lastTick || now)));
      const projectedElapsed = Math.min(lf.durationMs, lf.elapsedMs + subTickRealMs * localRate);
      const t = Math.max(0, Math.min(1, projectedElapsed / Math.max(1, lf.durationMs)));
      return {
        scope: 'system',
        x: lf.fromX + (lf.toX - lf.fromX) * t,
        y: lf.fromY + (lf.toY - lf.fromY) * t,
        headingDeg: lf.headingDeg,
        inTransit: true,
      };
    }

    const base = getFlagshipSectorPosition(this.state);
    const travel = this.state.shipTravel;
    if (!travel || this.state.calendar.speed === 0 || this.state.calendar.pausedByCriticalEvent) {
      return { scope: 'sector', ...base };
    }
    const simScale = Math.max(0.5, Math.min(4, this.state.calendar.speed));
    const subTickRealMs = Math.max(0, Math.min(1000, now - (this.state.lastTick || now)));
    const projectedElapsed = Math.min(travel.durationMs, travel.elapsedMs + subTickRealMs * simScale);
    const t = Math.max(0, Math.min(1, projectedElapsed / Math.max(1, travel.durationMs)));
    return {
      scope: 'sector',
      x: travel.fromX + (travel.toX - travel.fromX) * t,
      y: travel.fromY + (travel.toY - travel.fromY) * t,
      headingDeg: travel.headingDeg,
      inTransit: true,
    };
  }

  private syncVisualShipFromState(snap = false): void {
    const target = this.computeLiveShipTarget();
    if (!target) {
      this.visualShipPos = null;
      return;
    }
    if (snap || !this.visualShipPos || this.visualShipPos.scope !== target.scope || this.isReducedMotion()) {
      this.visualShipPos = { scope: target.scope, x: target.x, y: target.y, headingDeg: target.headingDeg };
    }
    this.applyVisualShipToDom();
  }

  private updateShipTrail(trail: SVGLineElement | null, x: number, y: number): void {
    if (!trail) return;
    const origin = { x: Number(trail.dataset.originX), y: Number(trail.dataset.originY) };
    if (!Number.isFinite(origin.x) || !Number.isFinite(origin.y)) return;
    const start = flightTrailStart(origin, { x, y });
    trail.setAttribute('x1', start.x.toFixed(1));
    trail.setAttribute('y1', start.y.toFixed(1));
    trail.setAttribute('x2', x.toFixed(1));
    trail.setAttribute('y2', y.toFixed(1));
  }

  private applyVisualShipToDom(): void {
    if (!this.mapEl || !this.visualShipPos) return;
    if (this.visualShipPos.scope === 'sector') {
      if (this.activeSystemNodeId !== null) return;
      const shipEl = this.mapEl.querySelector?.('.flagship-sprite[data-flagship="sector"]') as SVGGElement | null;
      if (!shipEl) return;
      const { x, y, headingDeg } = this.visualShipPos;
      shipEl.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${headingDeg.toFixed(1)})`);
      const trail = this.mapEl.querySelector?.('.ship-flight-trail') as SVGLineElement | null;
      this.updateShipTrail(trail, x, y);
      return;
    }

    if (this.activeSystemNodeId === null || this.activeSystemNodeId !== this.state.currentNodeId) return;
    const shipEl = this.mapEl.querySelector?.('.flagship-sprite[data-flagship="system"]') as SVGGElement | null;
    if (!shipEl) return;
    const { x, y, headingDeg } = this.visualShipPos;
    shipEl.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${headingDeg.toFixed(1)})`);
    const trail = this.mapEl.querySelector?.('.local-flight-trail') as SVGLineElement | null;
    this.updateShipTrail(trail, x, y);
  }

  private ensureShipAnimationLoop(): void {
    if (this.shipRafId || !this.mountedRoot) return;
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') return;
    if (this.isReducedMotion()) {
      this.syncVisualShipFromState(true);
      return;
    }
    const target = this.computeLiveShipTarget();
    if (!target) return;
    const activeFlight =
      target.scope === 'sector'
        ? Boolean(this.state.shipTravel)
        : Boolean(this.state.localFlight && this.state.localFlight.nodeId === this.activeSystemNodeId && !this.state.shipTravel);
    const sameScopePos = this.visualShipPos && this.visualShipPos.scope === target.scope ? this.visualShipPos : null;
    const needsAnim =
      activeFlight ||
      Boolean(
        sameScopePos &&
          (Math.hypot(target.x - sameScopePos.x, target.y - sameScopePos.y) > 0.35 ||
            Math.abs(this.normalizeAngleDeg(target.headingDeg - sameScopePos.headingDeg)) > 0.6),
      );
    if (!needsAnim) return;

    this.lastShipRafMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const tick = (rafNow: number) => {
      this.shipRafId = 0;
      if (!this.mountedRoot) return;
      const dt = Math.min(0.1, Math.max(0.004, (rafNow - this.lastShipRafMs) / 1000));
      this.lastShipRafMs = rafNow;

      const liveTarget = this.computeLiveShipTarget(Date.now());
      if (!liveTarget) {
        this.visualShipPos = null;
        return;
      }
      if (this.isReducedMotion() || !this.visualShipPos || this.visualShipPos.scope !== liveTarget.scope) {
        this.visualShipPos = {
          scope: liveTarget.scope,
          x: liveTarget.x,
          y: liveTarget.y,
          headingDeg: liveTarget.headingDeg,
        };
      } else {
        const posAlpha = 1 - Math.exp(-14 * dt);
        const rotAlpha = 1 - Math.exp(-10 * dt);
        this.visualShipPos = {
          scope: liveTarget.scope,
          x: this.visualShipPos.x + (liveTarget.x - this.visualShipPos.x) * posAlpha,
          y: this.visualShipPos.y + (liveTarget.y - this.visualShipPos.y) * posAlpha,
          headingDeg: this.lerpAngleDeg(this.visualShipPos.headingDeg, liveTarget.headingDeg, rotAlpha),
        };
      }
      this.applyVisualShipToDom();

      const stillMoving =
        liveTarget.scope === 'sector'
          ? Boolean(this.state.shipTravel)
          : Boolean(this.state.localFlight && this.state.localFlight.nodeId === this.activeSystemNodeId && !this.state.shipTravel);
      const settled =
        !stillMoving &&
        Math.hypot(liveTarget.x - this.visualShipPos.x, liveTarget.y - this.visualShipPos.y) <= 0.35 &&
        Math.abs(this.normalizeAngleDeg(liveTarget.headingDeg - this.visualShipPos.headingDeg)) <= 0.6;
      if (settled) {
        this.visualShipPos = {
          scope: liveTarget.scope,
          x: liveTarget.x,
          y: liveTarget.y,
          headingDeg: liveTarget.headingDeg,
        };
        this.applyVisualShipToDom();
        return;
      }
      this.shipRafId = window.requestAnimationFrame(tick);
    };
    this.shipRafId = window.requestAnimationFrame(tick);
  }

  private stopShipAnimationLoop(): void {
    if (this.shipRafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(this.shipRafId);
    }
    this.shipRafId = 0;
  }

  private syncSimulationBeforeFlightAction(now: number): void {
    const outcomes = advanceSimulation(this.state, now);
    if (outcomes.length) this.applyOutcomes(outcomes);
  }

  private updateLiveCrafts(now: number): void {
    const orbitalNodes = new Map<number, ReturnType<typeof getSystemPositions>>();
    const orbitalTime = getVisualOrbitalTime(this.state, now);
    this.mapEl.querySelectorAll<SVGGElement>('.orbiting-poi').forEach(el => {
      const nodeId = Number(el.dataset.node);
      let pois = orbitalNodes.get(nodeId);
      if (!pois) {
        const node = this.state.sector.nodes.find(n => n.id === nodeId);
        if (!node) return;
        pois = getSystemPositions(node, orbitalTime);
        orbitalNodes.set(nodeId, pois);
      }
      const poi = pois.find(p => p.id === el.dataset.poi);
      if (!poi) return;
      el.setAttribute('transform', `translate(${(poi.x - Number(el.dataset.orbitX)).toFixed(2)},${(poi.y - Number(el.dataset.orbitY)).toFixed(2)})`);
    });
    const dock = this.state.dockedStation;
    if (dock && dock.nodeId === this.activeSystemNodeId) {
      const poi = orbitalNodes.get(dock.nodeId)?.find(p => p.id === dock.poiId);
      const ship = this.mapEl.querySelector<SVGGElement>('.flagship-sprite[data-flagship="system"]');
      if (poi && ship) {
        const moor = getStationMoorPosition(poi);
        ship.setAttribute('transform', `translate(${moor.x},${moor.y}) rotate(${moor.headingDeg})`);
      }
    }
    this.mapEl.querySelectorAll<SVGGElement>('.faction-traffic').forEach(craft => {
      const node = this.state.sector.nodes.find(n => n.id === Number(craft.dataset.node));
      const route = node && getFactionTrafficRoutes(node, orbitalTime).find(r => r.id === craft.dataset.trafficId);
      if (!route) return;
      const pos = getTrafficPosition(route, this.state, now);
      craft.querySelector('g')?.setAttribute('transform', `translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)}) rotate(${pos.angle.toFixed(1)})`);
    });
    const crafts = this.mapEl.querySelectorAll<SVGGElement>('.live-craft');
    crafts.forEach((craft) => {
      const ax = Number(craft.dataset.ax || 0);
      const ay = Number(craft.dataset.ay || 0);
      const tx = Number(craft.dataset.tx || 0);
      const ty = Number(craft.dataset.ty || 0);
      const start = Number(craft.dataset.start || now);
      const end = Number(craft.dataset.end || now);
      const progress = Math.max(0.04, Math.min(0.99, (now - start) / Math.max(1000, end - start)));
      const x = ax + (tx - ax) * progress;
      const y = ay + (ty - ay) * progress;
      const angle = (Math.atan2(ty - ay, tx - ax) * 180) / Math.PI;
      const line = craft.querySelector('line');
      const shipGroup = craft.querySelector('g');
      if (line) {
        const trailStart = flightTrailStart({ x: ax, y: ay }, { x, y }, 20);
        line.setAttribute('x1', trailStart.x.toFixed(1));
        line.setAttribute('y1', trailStart.y.toFixed(1));
        line.setAttribute('x2', x.toFixed(1));
        line.setAttribute('y2', y.toFixed(1));
      }
      if (shipGroup) {
        shipGroup.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
      }
    });

  }

  private ensureCraftAnimationLoop(): void {
    if (this.craftRafId || this.isReducedMotion() || typeof window === 'undefined' ||
        document.hidden || typeof window.requestAnimationFrame !== 'function' ||
        !this.mapEl.querySelector('.live-craft, .faction-traffic, .orbiting-poi')) return;
    let lastFrame = 0;
    const tick = (frame: number) => {
      this.craftRafId = 0;
      if (!this.mountedRoot || document.hidden || !this.mapEl.querySelector('.live-craft, .faction-traffic, .orbiting-poi')) return;
      if (frame - lastFrame >= 33) {
        this.updateLiveCrafts(Date.now());
        lastFrame = frame;
      }
      if (!this.state.calendar.speed && !this.mapEl.querySelector('.live-craft')) return;
      this.craftRafId = window.requestAnimationFrame(tick);
    };
    this.craftRafId = window.requestAnimationFrame(tick);
  }

  updateLiveTimers(now = Date.now()): void {
    const crEl = this.hudEl.querySelector('[data-bind="cr"]');
    const cargoHoldEl = this.hudEl.querySelector('[data-bind="cargo-hold"]');
    const clockEl = this.hudEl.querySelector('[data-bind="sim-clock"]');

    if (crEl) crEl.textContent = formatNum(this.state.credits);
    if (cargoHoldEl) {
      cargoHoldEl.textContent = `${usedCargoWeight(this.state)} / ${maxCargoCapacity(this.state)} t`;
    }
    if (clockEl) {
      const formattedClock = formatHudClock(this.state.calendar.simTimeMs);
      clockEl.textContent = this.state.calendar.pausedByCriticalEvent
        ? 'PAUSED (CRIT)'
        : this.state.calendar.speed === 0
          ? `|| ${formattedClock}`
          : formattedClock;
    }
    const locSubEl = this.hudEl.querySelector('[data-bind="loc-sub"]');
    const locBtnEl = this.hudEl.querySelector('.hud-loc-btn');
    if (locSubEl) {
      const travelDest = this.state.shipTravel
        ? this.state.sector.nodes.find((n) => n.id === this.state.shipTravel?.toNodeId)
        : null;
      const curNode = this.state.sector.nodes.find((n) => n.id === this.state.currentNodeId) || this.state.sector.nodes[0];
      const dockedPoi = isDockedAt(this.state, curNode.id)
        ? curNode?.system?.pois.find((p) => p.id === this.state.dockedStation?.poiId)
        : null;
      const lf = this.state.localFlight;
      const localFlightPoi =
        lf && lf.targetPoiId
          ? this.state.sector.nodes
              .find((n) => n.id === lf.nodeId)
              ?.system?.pois.find((p) => p.id === lf.targetPoiId)
          : null;
      const localFlightCoordLabel =
        lf && !lf.targetPoiId
          ? lf.destinationLabel || `(${Math.round(lf.toX)}, ${Math.round(lf.toY)})`
          : null;
      const viewNode =
        this.activeSystemNodeId !== null
          ? this.state.sector.nodes.find((n) => n.id === this.activeSystemNodeId)
          : curNode;
      const isRemoteView = this.activeSystemNodeId !== null && this.activeSystemNodeId !== this.state.currentNodeId;
      locSubEl.textContent = travelDest
        ? `Transit → ${travelDest.name}`
        : localFlightPoi
          ? `Approach → ${localFlightPoi.name}`
          : localFlightCoordLabel
            ? `Course → ${localFlightCoordLabel}`
            : this.activeSystemNodeId !== null
              ? dockedPoi && this.activeSystemNodeId === curNode.id
                ? `Docked · ${dockedPoi.name}`
                : `S${this.state.sector.depth} / ${viewNode?.name || 'System'}${isRemoteView ? ' (Remote)' : ''}`
              : dockedPoi
                ? `Docked · ${dockedPoi.name}`
                : `S${this.state.sector.depth} · ${curNode?.name || 'Deep Space'}`;
      if (locBtnEl) {
        locBtnEl.classList.toggle('in-transit', Boolean(this.state.shipTravel || this.state.localFlight));
      }
    }
    if (this.state.localFlight && this.overlayLayerEl) {
      const pctEl = this.overlayLayerEl.querySelector('[data-bind="local-flight-pct"]');
      if (pctEl) {
        const pct = Math.min(100, Math.round((this.state.localFlight.elapsedMs / Math.max(1, this.state.localFlight.durationMs)) * 100));
        pctEl.textContent = `${pct}%`;
      }
    }
    this.ensureShipAnimationLoop();
    this.ensureCraftAnimationLoop();
    if (!this.shipRafId) {
      this.syncVisualShipFromState(this.isReducedMotion());
    }

    if (!this.craftRafId) this.updateLiveCrafts(now);

    const timers = this.mapEdgeEl.querySelectorAll<HTMLElement>('[data-mission-timer]');
    timers.forEach((el) => {
      const end = Number(el.dataset.end || now);
      el.textContent = formatDuration((end - now) / 1000);
    });
  }

  private renderHudAndOverlays(now = Date.now()): void {
    const active = this.ui.getActive();
    this.hudEl.innerHTML = renderHudBar(this.state, this.activeSystemNodeId, active);
    const bannerHtml = renderImportantBanner(this.state);
    if (bannerHtml) {
      this.bannerEl.hidden = false;
      this.bannerEl.innerHTML = bannerHtml;
    } else {
      this.bannerEl.hidden = true;
      this.bannerEl.innerHTML = '';
    }
    this.renderOverlayLayer(now);
    this.appShellEl.dataset.uiMode = this.ui.getActive().kind;
  }

  private renderOverlayLayer(now = Date.now()): void {
    const active = this.ui.getActive();
    this.overlayLayerEl.dataset.mode = active.kind;
    this.appShellEl.dataset.uiMode = active.kind;

    if (active.kind === 'none') {
      this.overlayLayerEl.hidden = true;
      this.overlayLayerEl.innerHTML = '';
      this.overlayLayerEl.removeAttribute('role');
      this.overlayLayerEl.removeAttribute('aria-modal');
      return;
    }

    if (active.kind === 'contextual') {
      const html = renderContextDrawerHtml(this.state, active.selection, now, this.activeSystemNodeId);
      if (!html) {
        this.ui.closeToMap(this.state);
        this.overlayLayerEl.hidden = true;
        this.overlayLayerEl.innerHTML = '';
        this.overlayLayerEl.dataset.mode = 'none';
        return;
      }
      this.overlayLayerEl.hidden = false;
      this.overlayLayerEl.setAttribute('role', 'region');
      this.overlayLayerEl.removeAttribute('aria-modal');
      this.overlayLayerEl.innerHTML = `
        <aside class="context-sheet" aria-label="Selection Inspector">
          ${html}
        </aside>
      `;
      return;
    }

    if (active.kind === 'navMenu') {
      const expandedSections = new Set(
        Array.from(this.overlayLayerEl.querySelectorAll<HTMLDetailsElement>('[data-nav-section][open]'))
          .map((section) => section.dataset.navSection),
      );
      const menuScrollTop = this.overlayLayerEl.querySelector<HTMLElement>('.nav-menu-panel')?.scrollTop ?? 0;
      this.overlayLayerEl.hidden = false;
      this.overlayLayerEl.setAttribute('role', 'dialog');
      this.overlayLayerEl.setAttribute('aria-modal', 'true');
      this.overlayLayerEl.innerHTML = `
        <div class="overlay-backdrop" data-backdrop="close">
          <section class="popup-panel nav-menu-panel" aria-label="Command Navigation Menu">
            ${renderNavMenuHtml(this.state, this.activeSystemNodeId)}
          </section>
        </div>
      `;
      this.overlayLayerEl.querySelectorAll<HTMLDetailsElement>('[data-nav-section]').forEach((section) => {
        section.open = expandedSections.has(section.dataset.navSection);
      });
      const menuPanel = this.overlayLayerEl.querySelector<HTMLElement>('.nav-menu-panel');
      if (menuPanel) menuPanel.scrollTop = menuScrollTop;
      return;
    }

    const backLabel = this.ui.getBackLabel();
    const rendered = renderPopupHtml(
      this.state,
      active.popup,
      this.codexTab,
      this.saveSlots,
      this.tradeSliderQty,
      now,
      this.eventFilters,
      backLabel,
      {
        side: this.marketSide,
        selectedGoodId: this.selectedMarketGoodId,
        qty: this.marketTradeQty,
        feedback: this.marketFeedback,
      },
    );
    if (!rendered) {
      this.ui.closeToMap(this.state);
      this.overlayLayerEl.hidden = true;
      this.overlayLayerEl.innerHTML = '';
      this.overlayLayerEl.dataset.mode = 'none';
      return;
    }

    this.overlayLayerEl.hidden = false;
    this.overlayLayerEl.setAttribute('role', 'dialog');
    this.overlayLayerEl.setAttribute('aria-modal', 'true');
    this.overlayLayerEl.innerHTML = `
      <div class="overlay-backdrop" data-backdrop="close">
        <section class="popup-panel ${rendered.narrow ? 'narrow' : ''} ${rendered.hasDrawer ? 'has-drawer' : ''}">
          ${rendered.html}
        </section>
      </div>
    `;
  }

  renderAll(now = Date.now()): void {
    const active = this.ui.getActive();
    const selection = this.ui.getActiveContextSelection() || (active.kind !== 'none' ? this.lastMapSelection : null);

    this.hudEl.innerHTML = renderHudBar(this.state, this.activeSystemNodeId, active);
    const bannerHtml = renderImportantBanner(this.state);
    if (bannerHtml) {
      this.bannerEl.hidden = false;
      this.bannerEl.innerHTML = bannerHtml;
    } else {
      this.bannerEl.hidden = true;
      this.bannerEl.innerHTML = '';
    }

    this.mapEl.innerHTML = renderStarMap(this.state, this.activeSystemNodeId, now, this.viewport.getZoom(), selection);
    this.mapEdgeEl.innerHTML = renderMapEdgeControls(this.state, this.activeSystemNodeId, this.viewport.getZoom());
    this.viewport.applyToStage();
    this.syncVisualShipFromState(false);
    this.ensureShipAnimationLoop();
    this.ensureCraftAnimationLoop();
    this.renderOverlayLayer(now);
  }

  private showToast(msg: string): void {
    this.toastEl.hidden = false;
    this.toastEl.textContent = msg;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.hidden = true;
    }, 3400);
  }

  private handleInput(ev: Event): void {
    const target = ev.target as HTMLInputElement | null;
    if (!target) return;

    if (target.dataset.action === 'music-volume') {
      const vol = Math.max(0, Math.min(1, Number(target.value) / 100));
      this.state.musicVolume = vol;
      musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
      void this.persistState();
      const label = target.nextElementSibling;
      if (label) label.textContent = `${Math.round(vol * 100)}%`;
      return;
    }

    if (target.dataset.action === 'trade-slider') {
      this.tradeSliderQty = Math.max(1, Math.min(15, Number(target.value) || 1));
      if (target.id === 'cargo-quantity') {
        const actions = target.closest('.cargo-detail-actions');
        const amount = target.parentElement?.querySelector('b');
        if (amount) amount.textContent = String(this.tradeSliderQty);
        actions?.querySelectorAll<HTMLButtonElement>('[data-cargo-max]').forEach((button) => {
          const quantity = Math.min(this.tradeSliderQty, Number(button.dataset.cargoMax));
          button.dataset.qty = String(quantity);
          button.textContent = `${button.dataset.cargoLabel} ${quantity}`;
        });
        return;
      }
      this.renderOverlayLayer();
    }
  }

  private supportsDetailDrawer(
    popup: PopupKind,
  ): popup is Extract<
    Exclude<PopupKind, null>,
    { type: 'crew' | 'fleet' | 'factions' | 'ship' | 'systemPoi' | 'cargo' }
  > {
    if (!popup) return false;
    return (
      popup.type === 'crew' ||
      popup.type === 'fleet' ||
      popup.type === 'factions' ||
      popup.type === 'ship' ||
      popup.type === 'systemPoi' ||
      popup.type === 'cargo'
    );
  }

  private async saveToSlot(slotId: SaveSlotId, now = Date.now()): Promise<void> {
    try {
      const res = await saveSlot(this.state, now, slotId);
      await this.refreshSlotSummaries();
      const label = res.slotId.replace('slot-', 'Slot ');
      this.showToast(
        res.persistent
          ? `Saved snapshot to ${label} (active slot unchanged: ${this.state.slotId.replace('slot-', 'Slot ')}).`
          : `Saved snapshot to ${label} in session memory.`,
      );
    } catch (err) {
      this.reportStorageError(`Could not save to ${slotId.replace('slot-', 'Slot ')}`, err, true);
    }
  }

  private async switchSaveSlot(slotId: SaveSlotId): Promise<void> {
    const switchNow = Date.now();
    try {
      await saveSlot(this.state, switchNow);
      const nextState = await loadSlot(slotId, switchNow);
      // Reset lastTick to switch time so offline passive-scan time-jump does not fire immediately on slot switch
      nextState.lastTick = switchNow;
      await setActiveSlotId(slotId);
      this.state = nextState;
      this.activeSystemNodeId = null;
      this.lastMapSelection = null;
      this.shipTab = 'power';
      this.codexTab = 'discoveries';
      this.tradeSliderQty = 1;
      this.marketSide = 'buy';
      this.selectedMarketGoodId = null;
      this.marketTradeQty = 1;
      this.marketFeedback = null;
      this.eventFilters = { severity: 'all', category: 'all', cycle: 'all' };
      this.stopShipAnimationLoop();
      this.visualShipPos = null;
      this.ui.closeToMap(this.state);
      this.viewport.reset();
      fx.setVfxEnabled(this.state.vfxEnabled);
      musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
      await this.refreshSlotSummaries();
      this.renderAll(switchNow);
      const knownCount = this.state.sector.nodes.filter((n) => n.revealed).length;
      const curNode = this.state.sector.nodes.find((n) => n.id === this.state.currentNodeId) || this.state.sector.nodes[0];
      const locLabel = knownCount <= 1 && this.state.sector.depth === 1 ? curNode?.name || 'Helios Anchor' : this.state.sector.name;
      this.showToast(`Loaded ${slotId.replace('slot-', 'Slot ')} (${locLabel}).`);
    } catch (err) {
      await this.refreshSlotSummaries();
      this.reportStorageError(`Could not switch to ${slotId.replace('slot-', 'Slot ')}`, err, true);
    }
  }

  private async wipeSaveSlot(slotId: SaveSlotId): Promise<void> {
    const now = Date.now();
    try {
      const fresh = createFreshState(slotId, now);
      if (slotId === this.state.slotId) {
        const preserved = {
          sfxEnabled: this.state.sfxEnabled,
          vfxEnabled: this.state.vfxEnabled,
          musicEnabled: this.state.musicEnabled,
          musicTrack: this.state.musicTrack,
          musicVolume: this.state.musicVolume,
        };
        await deleteSlot(slotId);
        Object.assign(fresh, preserved);
        await saveSlot(fresh, now);
        this.state = fresh;
        this.activeSystemNodeId = null;
        this.shipTab = 'power';
        this.codexTab = 'discoveries';
        this.tradeSliderQty = 1;
        this.marketSide = 'buy';
        this.selectedMarketGoodId = null;
        this.marketTradeQty = 1;
        this.marketFeedback = null;
        this.eventFilters = { severity: 'all', category: 'all', cycle: 'all' };
        this.stopShipAnimationLoop();
        this.visualShipPos = null;
        this.viewport.reset();
        fx.setVfxEnabled(this.state.vfxEnabled);
        musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
        fx.triggerWarpStreak();
      } else {
        await deleteSlot(slotId);
      }
      this.ui.closeToMap(this.state);
      await this.refreshSlotSummaries();
      this.renderAll(now);
      this.showToast(`Wiped ${slotId.replace('slot-', 'Slot ')} — fresh frontier initialized at 0 CR.`);
    } catch (err) {
      await this.refreshSlotSummaries();
      this.reportStorageError(`Could not wipe ${slotId.replace('slot-', 'Slot ')}`, err, true);
    }
  }

  private async resetCurrentGame(): Promise<void> {
    const now = Date.now();
    const slotId = this.state.slotId;
    const prefs = {
      sfxEnabled: this.state.sfxEnabled,
      vfxEnabled: this.state.vfxEnabled,
      musicEnabled: this.state.musicEnabled,
      musicTrack: this.state.musicTrack,
      musicVolume: this.state.musicVolume,
    };
    try {
      await deleteSlot(slotId);
      const fresh = createFreshState(slotId, now);
      Object.assign(fresh, prefs);
      await saveSlot(fresh, now);
      this.state = fresh;
      this.activeSystemNodeId = null;
      this.shipTab = 'power';
      this.codexTab = 'discoveries';
      this.tradeSliderQty = 1;
      this.marketSide = 'buy';
      this.selectedMarketGoodId = null;
      this.marketTradeQty = 1;
      this.marketFeedback = null;
      this.eventFilters = { severity: 'all', category: 'all', cycle: 'all' };
      this.stopShipAnimationLoop();
      this.visualShipPos = null;
      this.lastMapSelection = null;
      this.ui.closeToMap(this.state);
      this.viewport.reset();
      fx.setVfxEnabled(this.state.vfxEnabled);
      musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
      await this.refreshSlotSummaries();
      this.renderAll(now);
      this.showToast('Game reset — fresh frontier started with 0 credits and empty holds.');
    } catch (err) {
      await this.refreshSlotSummaries();
      this.reportStorageError('Could not reset game', err, true);
    }
  }

  private handleMapLongPress(ev: { clientX: number; clientY: number; worldX: number; worldY: number; target: Element | null }): void {
    if (this.ui.isCriticalLocked(this.state)) {
      this.showToast('Acknowledge critical alerts to resume command.');
      return;
    }

    const now = Date.now();
    const hitActionEl = ev.target?.closest?.('[data-action]') as HTMLElement | null;

    if (hitActionEl?.dataset.action === 'select-flagship') {
      fx.playTone('scan', this.state.sfxEnabled);
      const sel: ContextSelection = { kind: 'flagship' };
      this.lastMapSelection = sel;
      this.ui.selectContext(sel, this.state);
      this.syncOverlayHistoryState();
      this.renderAll(now);
      return;
    }

    if (hitActionEl?.dataset.action === 'select-node') {
      const nodeId = Number(hitActionEl.dataset.node ?? 0);
      fx.playTone('scan', this.state.sfxEnabled);
      const sel: ContextSelection = { kind: 'node', nodeId };
      this.lastMapSelection = sel;
      this.ui.selectContext(sel, this.state);
      this.syncOverlayHistoryState();
      this.renderAll(now);
      return;
    }

    if (hitActionEl?.dataset.action === 'select-neighbor') {
      const markerId = hitActionEl.dataset.marker ?? '';
      fx.playTone('scan', this.state.sfxEnabled);
      const sel: ContextSelection = { kind: 'neighbor', markerId };
      this.lastMapSelection = sel;
      this.ui.selectContext(sel, this.state);
      this.syncOverlayHistoryState();
      this.renderAll(now);
      return;
    }

    if (hitActionEl?.dataset.action === 'select-poi') {
      const nodeId = Number(hitActionEl.dataset.node ?? 0);
      const poiId = hitActionEl.dataset.poi ?? '';
      fx.playTone('scan', this.state.sfxEnabled);
      const sel: ContextSelection = { kind: 'poi', nodeId, poiId };
      this.lastMapSelection = sel;
      this.ui.selectContext(sel, this.state);
      this.syncOverlayHistoryState();
      this.renderAll(now);
      return;
    }

    if (this.activeSystemNodeId === null) {
      const nearestNode = this.state.sector.nodes
        .filter((n) => n.revealed)
        .find((n) => Math.hypot(n.x - ev.worldX, n.y - ev.worldY) <= n.size + 18);
      if (nearestNode) {
        fx.playTone('scan', this.state.sfxEnabled);
        const sel: ContextSelection = { kind: 'node', nodeId: nearestNode.id };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      const nearestMarker = (this.state.sector.neighborMarkers || [])
        .filter((m) => m.discovered)
        .find((m) => Math.hypot(m.x - ev.worldX, m.y - ev.worldY) <= 20);
      if (nearestMarker) {
        fx.playTone('scan', this.state.sfxEnabled);
        const sel: ContextSelection = { kind: 'neighbor', markerId: nearestMarker.id };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }
    } else {
      const sysNode = this.state.sector.nodes.find((n) => n.id === this.activeSystemNodeId);
      const nearestPoi = sysNode?.system?.pois
        .filter((p) => !p.consumed)
        .find((p) => Math.hypot(p.x - ev.worldX, p.y - ev.worldY) <= (p.kind === 'moon' ? 11 : Math.max(13, p.size + 5)));
      if (sysNode && nearestPoi) {
        fx.playTone('scan', this.state.sfxEnabled);
        const sel: ContextSelection = { kind: 'poi', nodeId: sysNode.id, poiId: nearestPoi.id };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }
    }

    fx.playTone('scan', this.state.sfxEnabled);
    const sel: ContextSelection =
      this.activeSystemNodeId !== null
        ? {
            kind: 'empty',
            nodeId: this.activeSystemNodeId,
            worldX: Math.round(ev.worldX),
            worldY: Math.round(ev.worldY),
          }
        : { kind: 'empty', worldX: Math.round(ev.worldX), worldY: Math.round(ev.worldY) };
    this.lastMapSelection = sel;
    this.ui.selectContext(sel, this.state);
    this.syncOverlayHistoryState();
    this.renderAll(now);
  }

  private handleClick(ev: MouseEvent): void {
    if (this.viewport.shouldSuppressClick()) return;
    this.lastClick = { x: ev.clientX, y: ev.clientY };

    const targetEl = ev.target as HTMLElement | null;
    if (targetEl?.classList.contains('overlay-backdrop') || targetEl === this.overlayLayerEl) {
      if (this.ui.isBlockingModalOpen()) {
        if (this.ui.isCriticalLocked(this.state)) {
          this.showToast('Acknowledge critical alerts to resume command.');
          return;
        }
        fx.playTone('click', this.state.sfxEnabled);
        this.lastMapSelection = null;
        this.ui.closeToMap(this.state);
        this.renderAll();
        return;
      }
    }

    const trigger = targetEl?.closest('[data-action]') as HTMLElement | null;
    if (!trigger) {
      if (targetEl && this.mapEl.contains(targetEl)) {
        const uiActive = this.ui.getActive();
        if (this.activeSystemNodeId !== null) {
          const pt = this.viewport.clientToWorld(ev.clientX, ev.clientY);
          const sel: ContextSelection = {
            kind: 'empty',
            nodeId: this.activeSystemNodeId,
            worldX: Math.round(pt.worldX),
            worldY: Math.round(pt.worldY),
          };
          fx.playTone('scan', this.state.sfxEnabled);
          this.lastMapSelection = sel;
          this.ui.selectContext(sel, this.state);
          this.syncOverlayHistoryState();
          this.renderAll();
          return;
        }
        if (uiActive.kind === 'contextual' && uiActive.selection?.kind !== 'empty') {
          fx.playTone('click', this.state.sfxEnabled);
          this.lastMapSelection = null;
          this.ui.closeToMap(this.state);
          this.renderAll();
          return;
        }
        if (uiActive.kind === 'none' || (uiActive.kind === 'contextual' && uiActive.selection?.kind === 'empty')) {
          const pt = this.viewport.clientToWorld(ev.clientX, ev.clientY);
          const sel: ContextSelection = {
            kind: 'empty',
            worldX: Math.round(pt.worldX),
            worldY: Math.round(pt.worldY),
          };
          fx.playTone('scan', this.state.sfxEnabled);
          this.lastMapSelection = sel;
          this.ui.selectContext(sel, this.state);
          this.syncOverlayHistoryState();
          this.renderAll();
        }
      }
      return;
    }

    const action = trigger.dataset.action;
    const now = Date.now();

    switch (action) {
      case 'toggle-nav-menu': {
        if (this.ui.isCriticalLocked(this.state)) {
          this.showToast('Acknowledge critical alerts to resume command.');
          return;
        }
        fx.playTone('click', this.state.sfxEnabled);
        this.lastMapSelection = null;
        this.ui.openNavMenu(this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'overlay-back': {
        fx.playTone('click', this.state.sfxEnabled);
        this.ui.goBack(this.state);
        if (this.ui.getActive().kind === 'none') {
          this.lastMapSelection = null;
        }
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'close-overlay':
      case 'close-popup':
      case 'close-drawer': {
        if (this.ui.isCriticalLocked(this.state)) {
          this.showToast('Acknowledge critical alerts to resume command.');
          return;
        }
        fx.playTone('click', this.state.sfxEnabled);
        this.lastMapSelection = null;
        this.ui.closeToMap(this.state);
        this.renderAll(now);
        return;
      }

      case 'zoom-in':
        this.viewport.zoomBy(1.35);
        return;

      case 'zoom-out':
        this.viewport.zoomBy(1 / 1.35);
        return;

      case 'zoom-reset':
        this.viewport.reset();
        return;

      case 'skip-warp-fx':
        this.warpBannerEl.hidden = true;
        return;

      case 'select-flagship': {
        fx.playTone('click', this.state.sfxEnabled);
        const sel: ContextSelection = { kind: 'flagship' };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'inspect-space': {
        fx.playTone('scan', this.state.sfxEnabled);
        if (this.activeSystemNodeId !== null) {
          const localPos = getFlagshipLocalPosition(this.state);
          const pt = clampSystemCoord(localPos.x + 48, localPos.y + 32);
          const sel: ContextSelection = {
            kind: 'empty',
            nodeId: this.activeSystemNodeId,
            worldX: Math.round(pt.x),
            worldY: Math.round(pt.y),
          };
          this.lastMapSelection = sel;
          this.ui.selectContext(sel, this.state);
          this.syncOverlayHistoryState();
          this.renderAll(now);
          return;
        }
        const shipPos = getFlagshipSectorPosition(this.state);
        const sel: ContextSelection = {
          kind: 'empty',
          worldX: Math.round(shipPos.x + 24),
          worldY: Math.round(shipPos.y + 18),
        };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'select-node': {
        fx.playTone('click', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        if (trigger.dataset.scope === 'sector' && this.activeSystemNodeId !== null) {
          this.activeSystemNodeId = null;
          this.visualShipPos = null;
          this.viewport.reset();
        }
        const sel: ContextSelection = { kind: 'node', nodeId };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'select-neighbor': {
        fx.playTone('click', this.state.sfxEnabled);
        const markerId = trigger.dataset.marker ?? '';
        const sel: ContextSelection = { kind: 'neighbor', markerId };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'select-poi': {
        fx.playTone('click', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const sel: ContextSelection = { kind: 'poi', nodeId, poiId };
        this.lastMapSelection = sel;
        this.ui.selectContext(sel, this.state);
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'warp-system': {
        this.syncSimulationBeforeFlightAction(now);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const out = warpToSystem(this.state, nodeId, now);
        if (this.state.shipTravel?.toNodeId === nodeId) {
          this.activeSystemNodeId = null;
          this.visualShipPos = null;
          this.lastMapSelection = null;
          this.ui.closeToMap(this.state);
        }
        this.applyOutcomes([out]);
        this.ensureShipAnimationLoop();
        return;
      }

      case 'warp-neighbor': {
        this.syncSimulationBeforeFlightAction(now);
        const markerId = trigger.dataset.marker ?? '';
        const out = warpToNeighborSector(this.state, markerId, now);
        if (out.sound !== 'warn') {
          this.activeSystemNodeId = null;
          this.visualShipPos = null;
          this.lastMapSelection = null;
          this.ui.closeToMap(this.state);
          this.viewport.reset();
        }
        this.applyOutcomes([out]);
        return;
      }

      case 'fly-poi': {
        this.syncSimulationBeforeFlightAction(now);
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        const out = flyToSystemPoi(this.state, nodeId, poiId, now);
        this.applyOutcomes([out]);
        this.ensureShipAnimationLoop();
        return;
      }

      case 'fly-coords': {
        this.syncSimulationBeforeFlightAction(now);
        const nodeId = Number(trigger.dataset.node ?? -1);
        const targetX = Number(trigger.dataset.x);
        const targetY = Number(trigger.dataset.y);
        const out = flyToSystemCoordinates(this.state, nodeId, targetX, targetY, now);
        this.applyOutcomes([out]);
        this.ensureShipAnimationLoop();
        return;
      }

      case 'cancel-local-flight': {
        this.syncSimulationBeforeFlightAction(now);
        const out = cancelLocalFlight(this.state, now);
        this.applyOutcomes([out]);
        return;
      }

      case 'explore-celestial': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([exploreCelestialBody(this.state, nodeId, poiId, now)]);
        return;
      }

      case 'transfer-good': {
        if (this.state.shipTravel) {
          this.showToast('Cargo transfers pause during warp transit.');
          return;
        }
        const fromKey = trigger.dataset.from ?? '';
        const toKey = trigger.dataset.to ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? 1);
        this.applyOutcomes([transferCargoBetweenLocationsAction(this.state, fromKey, toKey, goodId, qty, false, now)]);
        return;
      }

      case 'transfer-all': {
        if (this.state.shipTravel) {
          this.showToast('Cargo transfers pause during warp transit.');
          return;
        }
        const fromKey = trigger.dataset.from ?? '';
        const toKey = trigger.dataset.to ?? '';
        this.applyOutcomes([transferCargoBetweenLocationsAction(this.state, fromKey, toKey, null, 0, true, now)]);
        return;
      }

      case 'select-cargo-target': {
        fx.playTone('click', this.state.sfxEnabled);
        const targetLoc = trigger.dataset.target ?? '';
        this.ui.updateActivePopup({ type: 'cargo', targetLoc });
        this.renderOverlayLayer(now);
        return;
      }

      case 'start-activity': {
        const recipeId = trigger.dataset.recipe ?? '';
        const nodeId = Number(trigger.dataset.node ?? this.state.currentNodeId);
        const poiId = trigger.dataset.poi ? trigger.dataset.poi : undefined;
        const offset = Number(trigger.dataset.offset ?? 0);
        this.applyOutcomes([startFacilityActivityAction(this.state, recipeId, nodeId, poiId, offset, now)]);
        return;
      }

      case 'cancel-activity': {
        const id = trigger.dataset.id ?? '';
        this.applyOutcomes([cancelActivityAction(this.state, id, now)]);
        return;
      }

      case 'set-speed': {
        this.syncSimulationBeforeFlightAction(now);
        const speed = Number(trigger.dataset.speed ?? 1) as SimSpeed;
        this.applyOutcomes([setSimSpeedAction(this.state, speed)]);
        return;
      }

      case 'set-offline-behavior': {
        const mode = trigger.dataset.mode === 'wait' ? 'wait' : 'execute';
        this.applyOutcomes([setOfflineBehaviorAction(this.state, mode)]);
        return;
      }

      case 'set-power-profile': {
        const profile = (trigger.dataset.profile as PowerProfileId) || 'balanced';
        this.applyOutcomes([setPowerProfileAction(this.state, profile)]);
        return;
      }

      case 'move-power-prio': {
        const mod = trigger.dataset.module as PowerModuleId;
        const dir = Number(trigger.dataset.dir) === -1 ? -1 : 1;
        this.applyOutcomes([reorderCustomPowerAction(this.state, mod, dir)]);
        return;
      }

      case 'read-event': {
        if (trigger.dataset.id) acknowledgeEvent(this.state, trigger.dataset.id);
        this.renderAll();
        void this.persistState();
        return;
      }

      case 'ack-all-events': {
        for (const event of this.state.events) acknowledgeEvent(this.state, event.id);
        this.applyOutcomes([{ toast: 'Alerts marked read.' }]);
        return;
      }

      case 'ack-critical': {
        const id = trigger.dataset.id ?? 'all';
        this.applyOutcomes([acknowledgeCriticalEventAction(this.state, id)]);
        return;
      }

      case 'filter-events-sev': {
        fx.playTone('click', this.state.sfxEnabled);
        this.eventFilters.severity = (trigger.dataset.val as EventSeverity | 'all') || 'all';
        this.renderOverlayLayer(now);
        return;
      }

      case 'filter-events-cat': {
        fx.playTone('click', this.state.sfxEnabled);
        this.eventFilters.category = (trigger.dataset.val as EventCategory | 'all') || 'all';
        this.renderOverlayLayer(now);
        return;
      }

      case 'toggle-notif-pref': {
        const kind = trigger.dataset.kind as ActivityKind;
        if (kind) {
          this.applyOutcomes([toggleActivityNotificationPrefAction(this.state, kind)]);
        }
        return;
      }

      case 'dismiss-offline':
        this.applyOutcomes([dismissOfflineSummaryAction(this.state)]);
        return;

      case 'set-ship-tab': {
        fx.playTone('click', this.state.sfxEnabled);
        const tab = trigger.dataset.tab as 'power' | 'modules' | 'facilities';
        if (tab === 'power' || tab === 'modules' || tab === 'facilities') {
          this.shipTab = tab;
          this.ui.updateActivePopup({ type: 'ship', tab });
          this.renderOverlayLayer(now);
        }
        return;
      }

      case 'toggle-detail': {
        fx.playTone('click', this.state.sfxEnabled);
        const key = trigger.dataset.detail ?? '';
        const activePopup = this.ui.getActivePopup();
        if (key && this.supportsDetailDrawer(activePopup)) {
          const nextDetail = activePopup.detailId === key ? undefined : key;
          if (activePopup.type === 'cargo') this.tradeSliderQty = 1;
          this.ui.updateActivePopup({ ...activePopup, detailId: nextDetail });
          this.renderOverlayLayer(now);
          if (nextDetail) {
            const drawerEl = this.overlayLayerEl?.querySelector?.('.detail-drawer') as HTMLElement | null;
            drawerEl?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
          }
        }
        return;
      }

      case 'close-detail': {
        fx.playTone('click', this.state.sfxEnabled);
        const activePopup = this.ui.getActivePopup();
        if (this.supportsDetailDrawer(activePopup) && activePopup.detailId) {
          this.ui.updateActivePopup({ ...activePopup, detailId: undefined });
          this.renderOverlayLayer(now);
        }
        return;
      }

      case 'step-slider': {
        fx.playTone('click', this.state.sfxEnabled);
        const delta = Number(trigger.dataset.delta ?? 0);
        this.tradeSliderQty = Math.max(1, Math.min(15, this.tradeSliderQty + delta));
        this.renderOverlayLayer(now);
        return;
      }

      case 'open-popup': {
        fx.playTone('click', this.state.sfxEnabled);
        const kind = trigger.dataset.popup;
        const pushBack = trigger.dataset.pushBack === 'true';
        if (kind === 'ship') {
          const reqTab = trigger.dataset.tab as 'power' | 'modules' | 'facilities' | undefined;
          if (reqTab) this.shipTab = reqTab;
          this.ui.openPopup({ type: 'ship', tab: this.shipTab }, { pushBack });
        } else if (kind === 'cargo') {
          this.ui.openPopup({ type: 'cargo', targetLoc: trigger.dataset.target || undefined }, { pushBack });
        } else if (kind === 'factions' && (trigger.dataset.faction === 'league' || trigger.dataset.faction === 'guild')) {
          this.ui.openPopup({ type: 'factions', detailId: `faction:${trigger.dataset.faction}` }, { pushBack });
        } else if (kind === 'codex') {
          const reqCodexTab = trigger.dataset.codexTab as 'discoveries' | 'feed' | 'settings' | undefined;
          if (reqCodexTab === 'discoveries' || reqCodexTab === 'feed' || reqCodexTab === 'settings') {
            this.codexTab = reqCodexTab;
          }
          this.ui.openPopup({ type: 'codex' }, { pushBack });
          void this.refreshSlotSummaries();
        } else if (
          kind === 'crew' ||
          kind === 'fleet' ||
          kind === 'factions' ||
          kind === 'jump' ||
          kind === 'cards' ||
          kind === 'calendar' ||
          kind === 'events' ||
          kind === 'criticalAlerts' ||
          kind === 'offlineSummary' ||
          kind === 'prototypeNote'
        ) {
          this.ui.openPopup({ type: kind }, { pushBack });
        } else {
          return;
        }
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'select-bay': {
        const bay = trigger.dataset.bay as ShipBayKey;
        if (bay) {
          fx.playTone('click', this.state.sfxEnabled);
          this.shipTab = 'modules';
          this.ui.updateActivePopup({ type: 'ship', tab: 'modules', selectedBay: bay, detailId: `bay:${bay}` });
          this.renderOverlayLayer(now);
        }
        return;
      }

      case 'upgrade-ship-bay': {
        const key = trigger.dataset.key as ShipBayKey;
        this.applyOutcomes([upgradeShipBay(this.state, key, now)]);
        return;
      }

      case 'upgrade-hull-tier':
        this.applyOutcomes([upgradeShipHullTier(this.state, now)]);
        return;

      case 'repair-hull':
        this.applyOutcomes([repairShipHull(this.state, now)]);
        return;

      case 'deploy-fleet':
      case 'set-fleet-order':
        this.showToast('Fleet commissioning and orders unlock in Stage 5 once vessel revenue and upkeep are grounded.');
        return;

      case 'assign-fleet-commander': {
        const fleetId = trigger.dataset.fleet ?? '';
        const crewId = trigger.dataset.crew ? trigger.dataset.crew : null;
        this.applyOutcomes([assignFleetCommander(this.state, fleetId, crewId, now)]);
        return;
      }

      case 'repair-fleet': {
        const fleetId = trigger.dataset.fleet ?? '';
        this.applyOutcomes([repairFleetVessel(this.state, fleetId, now)]);
        return;
      }

      case 'inspect-node': {
        fx.playTone('click', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const pushBack = trigger.dataset.pushBack === 'true';
        this.ui.openPopup({ type: 'node', nodeId }, { pushBack });
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'enter-system': {
        fx.playTone('scan', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const node = this.state.sector.nodes.find((n) => n.id === nodeId);
        if (node && node.revealed && (node.entered || this.state.currentNodeId === nodeId)) {
          this.activeSystemNodeId = nodeId;
          this.visualShipPos = null;
          this.lastMapSelection = null;
          this.ui.closeToMap(this.state);
          this.viewport.reset();
          fx.triggerBurst(this.lastClick.x, this.lastClick.y, node.color, 16);
          this.renderAll(now);
          this.showToast(`Entered ${node.name} local system (${node.system.classification}).`);
        } else {
          this.showToast('Warp to this system first before entering its system map.');
        }
        return;
      }

      case 'exit-system':
        fx.playTone('click', this.state.sfxEnabled);
        this.activeSystemNodeId = null;
        this.visualShipPos = null;
        this.lastMapSelection = null;
        this.ui.closeToMap(this.state);
        this.viewport.reset();
        this.renderAll(now);
        return;

      case 'inspect-poi': {
        fx.playTone('click', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const pushBack = trigger.dataset.pushBack === 'true';
        const reqTab = (trigger.dataset.tab as 'overview' | 'trade' | 'contracts' | 'market') || 'overview';
        this.marketTradeQty = 1;
        this.marketFeedback = null;
        this.ui.openPopup({ type: 'systemPoi', nodeId, poiId, tradeTab: reqTab }, { pushBack });
        this.syncOverlayHistoryState();
        this.renderAll(now);
        return;
      }

      case 'poi-tab': {
        fx.playTone('click', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const tradeTab = (trigger.dataset.tab as 'overview' | 'trade' | 'contracts' | 'market') || 'overview';
        this.ui.updateActivePopup({ type: 'systemPoi', nodeId, poiId, tradeTab });
        this.renderOverlayLayer(now);
        return;
      }

      case 'set-market-side': {
        fx.playTone('click', this.state.sfxEnabled);
        this.marketSide = trigger.dataset.side === 'sell' ? 'sell' : 'buy';
        this.marketTradeQty = 1;
        this.renderOverlayLayer(now);
        return;
      }

      case 'select-market-good': {
        fx.playTone('click', this.state.sfxEnabled);
        const goodId = trigger.dataset.good as GoodId | undefined;
        if (goodId) this.selectedMarketGoodId = goodId;
        if (trigger.dataset.side === 'sell' || trigger.dataset.side === 'buy') {
          this.marketSide = trigger.dataset.side;
        }
        this.marketTradeQty = 1;
        this.renderOverlayLayer(now);
        return;
      }

      case 'set-market-qty': {
        fx.playTone('click', this.state.sfxEnabled);
        const qty = Number(trigger.dataset.qty ?? 1);
        this.marketTradeQty = Math.max(1, Math.min(999, Number.isFinite(qty) ? Math.floor(qty) : 1));
        this.renderOverlayLayer(now);
        return;
      }

      case 'buy-good': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? this.marketTradeQty ?? 1);
        this.selectedMarketGoodId = goodId;
        const outcome = buyHubGood(this.state, nodeId, poiId, goodId, qty, now);
        if (outcome.toast) {
          this.marketFeedback = {
            nodeId,
            poiId,
            ok: outcome.sound !== 'warn',
            message: outcome.toast,
            at: now,
          };
        }
        this.applyOutcomes([outcome]);
        return;
      }

      case 'sell-good': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? this.marketTradeQty ?? 1);
        this.selectedMarketGoodId = goodId;
        const outcome = sellHubGood(this.state, nodeId, poiId, goodId, qty, now);
        if (outcome.toast) {
          this.marketFeedback = {
            nodeId,
            poiId,
            ok: outcome.sound !== 'warn',
            message: outcome.toast,
            at: now,
          };
        }
        this.applyOutcomes([outcome]);
        return;
      }

      case 'transfer-to-hold': {
        if (this.state.shipTravel) {
          this.showToast('Cargo transfers pause during warp transit.');
          return;
        }
        const fromKey = trigger.dataset.from ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Math.max(1, Number(trigger.dataset.qty ?? 1));
        if (goodId) this.selectedMarketGoodId = goodId;
        const outcome = transferCargoBetweenLocationsAction(this.state, fromKey, 'ship', goodId, qty, false, now);
        const activePopup = this.ui.getActivePopup();
        if (activePopup?.type === 'systemPoi' && outcome.toast) {
          this.marketFeedback = {
            nodeId: activePopup.nodeId,
            poiId: activePopup.poiId,
            ok: outcome.sound !== 'warn',
            message: outcome.toast,
            at: now,
          };
        }
        this.applyOutcomes([outcome]);
        return;
      }

      case 'deposit-warehouse': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? 1);
        this.applyOutcomes([depositWarehouseGood(this.state, nodeId, poiId, goodId, qty, now)]);
        return;
      }

      case 'withdraw-warehouse': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? 1);
        this.applyOutcomes([withdrawWarehouseGood(this.state, nodeId, poiId, goodId, qty, now)]);
        return;
      }

      case 'settle-outpost': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([settlePlanetOutpost(this.state, nodeId, poiId, now)]);
        return;
      }

      case 'dock-station': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([dockAtStation(this.state, nodeId, poiId, now)]);
        return;
      }

      case 'undock-station': {
        this.applyOutcomes([undockFromStation(this.state, now)]);
        return;
      }

      case 'claim-station': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([claimSystemStation(this.state, nodeId, poiId, now)]);
        return;
      }

      case 'upgrade-station': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([upgradeSystemStation(this.state, nodeId, poiId, now)]);
        return;
      }

      case 'refine-mineral': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        const goodId = trigger.dataset.good as GoodId;
        this.applyOutcomes([refineMineralAtStation(this.state, nodeId, poiId, goodId, now)]);
        return;
      }

      case 'start-facility-job': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        const facilityId = trigger.dataset.facility ?? '';
        const recipeId = trigger.dataset.recipe ?? '';
        this.applyOutcomes([startFacilityProductionJobAction(this.state, nodeId, poiId, facilityId, recipeId, now)]);
        return;
      }

      case 'toggle-facility': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        const facilityId = trigger.dataset.facility ?? '';
        this.applyOutcomes([toggleFacilityAction(this.state, nodeId, poiId, facilityId, undefined, now)]);
        return;
      }

      case 'sell-research-report': {
        const reportId = trigger.dataset.report ?? '';
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([sellResearchReportAction(this.state, reportId, nodeId, poiId, now)]);
        return;
      }

      case 'accept-contract': {
        const id = trigger.dataset.contract ?? '';
        this.applyOutcomes([acceptFactionContract(this.state, id, now)]);
        return;
      }

      case 'refresh-contracts':
        this.applyOutcomes([refreshFactionContracts(this.state, now)]);
        return;

      case 'start-mining-cards': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const node = this.state.sector.nodes.find((n) => n.id === nodeId);
        const poi = node?.system.pois.find((p) => p.id === poiId);
        this.applyOutcomes([startCardRun(this.state, 'mining', nodeId, poiId, poi?.name || 'Asteroid Belt', now)]);
        return;
      }

      case 'start-encounter-cards': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const node = this.state.sector.nodes.find((n) => n.id === nodeId);
        const poi = node?.system.pois.find((p) => p.id === poiId);
        this.applyOutcomes([startCardRun(this.state, 'encounter', nodeId, poiId, poi?.name || 'Deep Contact', now)]);
        return;
      }

      case 'start-sweep-cards': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const node = this.state.sector.nodes.find((n) => n.id === nodeId);
        this.applyOutcomes([startCardRun(this.state, 'sweep', nodeId, undefined, `${node?.name || 'System'} Patrol`, now)]);
        return;
      }

      case 'reroll-card': {
        const index = Number(trigger.dataset.index ?? -1);
        this.applyOutcomes([rerollCardSlot(this.state, index, now)]);
        return;
      }

      case 'captain-override': {
        const index = Number(trigger.dataset.index ?? -1);
        this.applyOutcomes([captainDowngradeCard(this.state, index, now)]);
        return;
      }

      case 'draw-card':
        this.applyOutcomes([drawRollingCard(this.state, now)]);
        return;

      case 'resolve-card-tactic': {
        const tactic = trigger.dataset.tactic === 'bold' ? 'bold' : 'safe';
        this.applyOutcomes([resolveCardTactic(this.state, tactic, now)]);
        return;
      }

      case 'ask-jettison-cargo': {
        const goodId = trigger.dataset.good as GoodId;
        const qty = Math.max(1, Number(trigger.dataset.qty ?? 1));
        const def = getGoodDef(goodId);
        const goodName = def?.name || goodId;
        this.ui.openPopup(
          {
            type: 'confirm',
            title: `Jettison ${qty} × ${goodName}?`,
            message: `Expels ${qty}t of unreserved ${goodName} from your ship cargo hold into deep space. This cannot be undone.`,
            confirmAction: 'confirm-jettison-cargo',
            confirmArg: `${goodId}:${qty}`,
            confirmDataAttr: 'good',
          },
          { pushBack: true },
        );
        this.syncOverlayHistoryState();
        this.renderOverlayLayer(now);
        return;
      }

      case 'confirm-jettison-cargo': {
        const raw = trigger.dataset.good ?? '';
        const [goodId, qtyStr] = raw.split(':');
        const qty = Math.max(1, Number(qtyStr ?? 1));
        if (goodId) {
          this.ui.goBack(this.state);
          this.applyOutcomes([jettisonCargoItem(this.state, goodId as GoodId, qty, now)]);
        }
        return;
      }

      case 'jettison-cargo': {
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? 1);
        this.applyOutcomes([jettisonCargoItem(this.state, goodId, qty, now)]);
        return;
      }

      case 'supply-crew': {
        const goodId = trigger.dataset.good as GoodId;
        this.applyOutcomes([supplyCrewGood(this.state, goodId, now)]);
        return;
      }

      case 'assign-crew-ship': {
        const crewId = trigger.dataset.crew ?? '';
        this.applyOutcomes([assignCrewToFacility(this.state, crewId, { kind: 'ship' }, now)]);
        return;
      }

      case 'assign-crew-facility': {
        const crewId = trigger.dataset.crew ?? '';
        const kind = trigger.dataset.kind === 'outpost' ? 'outpost' : 'station';
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const label = trigger.dataset.label ?? 'Facility';
        this.applyOutcomes([
          assignCrewToFacility(
            this.state,
            crewId,
            { kind, depth: this.state.sector.depth, nodeId, poiId, label },
            now,
          ),
        ]);
        return;
      }

      case 'dispatch-crew': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const crewId = trigger.dataset.crew ?? '';
        this.applyOutcomes([dispatchCrewMission(this.state, nodeId, crewId, now)]);
        return;
      }

      case 'launch-probe': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        this.applyOutcomes([launchProbeMission(this.state, nodeId, now)]);
        return;
      }

      case 'launch-sys-probe': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([launchSystemPoiMission(this.state, nodeId, poiId, 'probe', null, now)]);
        return;
      }

      case 'launch-sys-crew': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        const crewId = trigger.dataset.crew ?? '';
        this.applyOutcomes([launchSystemPoiMission(this.state, nodeId, poiId, 'crew', crewId, now)]);
        return;
      }

      case 'quick-collect-poi': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const poiId = trigger.dataset.poi ?? '';
        this.applyOutcomes([quickCollectSmallPoi(this.state, nodeId, poiId, now)]);
        return;
      }

      case 'resolve-anomaly': {
        const nodeId = Number(trigger.dataset.node ?? -1);
        const choiceId = trigger.dataset.choice ?? '';
        this.applyOutcomes([resolveAnomalyChoice(this.state, nodeId, choiceId, now)]);
        return;
      }

      case 'upgrade-void': {
        const key = trigger.dataset.key as 'warpDrive' | 'deepSensors' | 'probeBay' | 'crewQuarters';
        this.applyOutcomes([upgradeVoidPerk(this.state, key, now)]);
        return;
      }

      case 'recruit-crew': {
        const id = trigger.dataset.crew ?? '';
        this.applyOutcomes([recruitCrewMember(this.state, id, now)]);
        return;
      }

      case 'refresh-crew':
        this.applyOutcomes([refreshCrewPool(this.state, now)]);
        return;

      case 'ask-dismiss-crew': {
        const id = trigger.dataset.crew ?? '';
        const crew = this.state.crew.find((c) => c.id === id);
        if (!crew) return;
        this.ui.openPopup(
          {
            type: 'confirm',
            title: `Dismiss ${crew.name}?`,
            message: `Permanently removes ${crew.name} (${crew.role} · Rank ${crew.rank}) from your crew roster.`,
            confirmAction: 'dismiss-crew',
            confirmArg: id,
            confirmDataAttr: 'crew',
          },
          { pushBack: true },
        );
        this.syncOverlayHistoryState();
        this.renderOverlayLayer(now);
        return;
      }

      case 'dismiss-crew': {
        const id = trigger.dataset.crew ?? '';
        if (this.ui.getActivePopup()?.type === 'confirm') {
          this.ui.goBack(this.state);
        }
        this.applyOutcomes([dismissCrewMember(this.state, id, now)]);
        return;
      }

      case 'execute-jump':
        this.activeSystemNodeId = null;
        this.lastMapSelection = null;
        this.ui.closeToMap(this.state);
        this.viewport.reset();
        this.applyOutcomes([executeSectorJump(this.state, now)]);
        return;

      case 'visit-sector': {
        const depth = Number(trigger.dataset.depth ?? 1);
        this.activeSystemNodeId = null;
        this.lastMapSelection = null;
        this.ui.closeToMap(this.state);
        this.viewport.reset();
        this.applyOutcomes([visitUnlockedSector(this.state, depth, now)]);
        return;
      }

      case 'codex-tab': {
        fx.playTone('click', this.state.sfxEnabled);
        const tab = trigger.dataset.tab;
        if (tab === 'discoveries' || tab === 'feed' || tab === 'settings') {
          this.codexTab = tab;
          if (tab === 'settings') void this.refreshSlotSummaries();
          this.renderOverlayLayer(now);
        }
        return;
      }

      case 'toggle-music': {
        this.state.musicEnabled = !this.state.musicEnabled;
        musicSynth.unlockAndStart();
        musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
        void this.persistState(now);
        this.renderOverlayLayer(now);
        this.showToast(this.state.musicEnabled ? 'Space music playing.' : 'Space music muted.');
        return;
      }

      case 'select-track': {
        const track = trigger.dataset.track as MusicTrackId;
        if (track === 'dark' || track === 'hopeful' || track === 'exploration') {
          this.state.musicTrack = track;
          this.state.musicEnabled = true;
          musicSynth.unlockAndStart();
          musicSynth.configure(true, track, this.state.musicVolume);
          void this.persistState(now);
          const meta = MUSIC_TRACKS.find((t) => t.id === track);
          this.renderOverlayLayer(now);
          if (meta) this.showToast(`Now playing: ${meta.title} (${meta.mood})`);
        }
        return;
      }

      case 'toggle-sfx':
        this.state.sfxEnabled = !this.state.sfxEnabled;
        fx.playTone('click', this.state.sfxEnabled);
        void this.persistState(now);
        this.renderOverlayLayer(now);
        return;

      case 'toggle-vfx':
        this.state.vfxEnabled = !this.state.vfxEnabled;
        fx.setVfxEnabled(this.state.vfxEnabled);
        void this.persistState(now);
        this.renderOverlayLayer(now);
        return;

      case 'set-text-size': {
        const size = trigger.dataset.size ?? '';
        if (isValidTextSize(size)) {
          fx.playTone('click', this.state.sfxEnabled);
          setTextSizePreference(size);
          this.renderAll(now);
          this.showToast(`Text size set to ${size === 'xlarge' ? 'Extra Large' : size.charAt(0).toUpperCase() + size.slice(1)}.`);
        }
        return;
      }

      case 'save-now':
        void this.persistState(now, true);
        return;

      case 'save-to-slot': {
        const slot = trigger.dataset.slot as SaveSlotId;
        if (slot === 'slot-1' || slot === 'slot-2' || slot === 'slot-3') {
          void this.saveToSlot(slot, now);
        }
        return;
      }

      case 'switch-slot': {
        const slot = trigger.dataset.slot as SaveSlotId;
        if (slot === 'slot-1' || slot === 'slot-2' || slot === 'slot-3') {
          void this.switchSaveSlot(slot);
        }
        return;
      }

      case 'ask-reset-slot': {
        const slot = (trigger.dataset.slot as SaveSlotId) || this.state.slotId;
        this.ui.openPopup(
          {
            type: 'confirm',
            title: `Wipe ${slot.replace('slot-', 'Slot ')}?`,
            message: 'This erases the IndexedDB Seed+Delta save for this slot and restarts with your Captain.',
            confirmAction: 'confirm-reset-slot',
            confirmArg: slot,
          },
          { pushBack: true },
        );
        this.syncOverlayHistoryState();
        this.renderOverlayLayer(now);
        return;
      }

      case 'confirm-reset-slot': {
        const slot = (trigger.dataset.slot as SaveSlotId) || this.state.slotId;
        void this.wipeSaveSlot(slot);
        return;
      }

      case 'ask-reset-game': {
        this.ui.openPopup(
          {
            type: 'confirm',
            title: 'Reset Game to Fresh Start?',
            message:
              'This permanently erases your current mission progression, credits, resources, cargo inventories, fleet, and discoveries back to zero. Audio and display preferences remain intact.',
            confirmAction: 'confirm-reset-game',
          },
          { pushBack: true },
        );
        this.syncOverlayHistoryState();
        this.renderOverlayLayer(now);
        return;
      }

      case 'confirm-reset-game': {
        void this.resetCurrentGame();
        return;
      }
    }
  }
}
