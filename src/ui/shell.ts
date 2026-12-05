import {
  acceptFactionContract,
  activateWarpPulse,
  assignCrewToFacility,
  assignFleetCommander,
  buyHubGood,
  captainDowngradeCard,
  claimSystemStation,
  deployFleetVessel,
  depositWarehouseGood,
  dismissCrewMember,
  dispatchCrewMission,
  dockAtStation,
  drawRollingCard,
  executeSectorJump,
  jettisonCargoItem,
  launchProbeMission,
  launchSystemPoiMission,
  quickCollectSmallPoi,
  recruitCrewMember,
  refineMineralAtStation,
  refreshCrewPool,
  refreshFactionContracts,
  repairFleetVessel,
  repairShipHull,
  rerollCardSlot,
  resolveAnomalyChoice,
  resolveCardTactic,
  runRadarScan,
  sellHubGood,
  setFleetOrder,
  settlePlanetOutpost,
  startCardRun,
  supplyCrewGood,
  upgradeShipBay,
  upgradeShipHullTier,
  upgradeSystemStation,
  upgradeVoidPerk,
  visitUnlockedSector,
  withdrawWarehouseGood,
  type EngineActionOutcome,
} from '../scripts/engine';
import { fx } from '../scripts/fx';
import type { GoodId } from '../scripts/goods';
import { MUSIC_TRACKS, musicSynth } from '../scripts/music';
import {
  createFreshState,
  formatDuration,
  formatNum,
  maxCargoCapacity,
  passiveCreditsPerSec,
  radarCooldownSec,
  usedCargoWeight,
} from '../scripts/state';
import { deleteSlot, listSaveSlots, loadSlot, SAVE_SLOTS, saveSlot, setActiveSlotId } from '../scripts/storage';
import type {
  FleetOrderKind,
  GameState,
  MusicTrackId,
  PopupKind,
  SaveSlotId,
  SaveSlotSummary,
  ShipBayKey,
} from '../scripts/types';
import { renderCommandDock, renderHudBar } from './hud';
import { MapViewportController } from './mapViewport';
import { renderPopupHtml } from './popups';
import { renderStarMap } from './starMap';

export class StarwardShell {
  private state: GameState;
  private activePopup: PopupKind = null;
  private activeSystemNodeId: number | null = null;
  private heatOverlay = false;
  private tradeSliderQty = 1;
  private codexTab: 'discoveries' | 'feed' | 'settings' = 'discoveries';
  private saveSlots: SaveSlotSummary[] = [];
  private radarAnimAt = 0;
  private toastTimer = 0;
  private lastStorageErrorToastAt = 0;
  private lastClick = { x: 0, y: 0 };
  private viewport = new MapViewportController();

  private hudEl!: HTMLElement;
  private mapEl!: HTMLElement;
  private dockEl!: HTMLElement;
  private popupBackdropEl!: HTMLElement;
  private toastEl!: HTMLElement;

  constructor(initialState: GameState) {
    this.state = initialState;
  }

  mount(root: HTMLElement): void {
    root.innerHTML = `
      <div class="app-shell">
        <header class="hud-bar" id="hud-bar"></header>
        <section class="map-stage" id="map-stage" aria-label="Star Sector Map"></section>
        <footer class="command-dock" id="command-dock"></footer>
      </div>
      <div class="popup-backdrop" id="popup-backdrop" hidden role="dialog" aria-modal="true"></div>
      <div id="toast" hidden role="status" aria-live="polite"></div>
    `;

    this.hudEl = root.querySelector('#hud-bar')!;
    this.mapEl = root.querySelector('#map-stage')!;
    this.dockEl = root.querySelector('#command-dock')!;
    this.popupBackdropEl = root.querySelector('#popup-backdrop')!;
    this.toastEl = root.querySelector('#toast')!;

    this.viewport.bindStage(this.mapEl);
    fx.setVfxEnabled(this.state.vfxEnabled);
    musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);

    const unlockMusic = () => {
      musicSynth.unlockAndStart();
    };
    window.addEventListener('pointerdown', unlockMusic, { once: true });
    window.addEventListener('keydown', unlockMusic, { once: true });

    root.addEventListener('click', (ev) => this.handleClick(ev));
    root.addEventListener('input', (ev) => this.handleInput(ev));
    root.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        const target = (ev.target as HTMLElement | null)?.closest('[data-action]') as HTMLElement | null;
        if (target && target.tagName !== 'BUTTON') {
          ev.preventDefault();
          target.click();
        }
      }
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.activePopup) {
        this.activePopup = null;
        this.renderPopup();
      }
    });

    void this.refreshSlotSummaries();
    this.renderAll();
  }

  getState(): GameState {
    return this.state;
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
    if (this.activePopup?.type === 'codex' && this.codexTab === 'settings') {
      this.renderPopup();
    }
  }

  reportStorageError(context: string, err: unknown, forceToast = true): void {
    const detail = err instanceof Error ? err.message : String(err ?? 'Unknown storage failure');
    const now = Date.now();
    if (forceToast || now - this.lastStorageErrorToastAt >= 12000) {
      this.lastStorageErrorToastAt = now;
      this.showToast(`${context}: ${detail}`);
    }
    if (this.activePopup?.type === 'codex' && this.codexTab === 'settings') {
      this.renderPopup(now);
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

  applyOutcomes(outcomes: EngineActionOutcome[]): void {
    let needsRender = false;
    for (const o of outcomes) {
      if (o.toast) this.showToast(o.toast);
      if (o.sound) fx.playTone(o.sound, this.state.sfxEnabled);
      if (o.warpStreak) fx.triggerWarpStreak();
      else if (o.burstColor) fx.triggerBurst(this.lastClick.x, this.lastClick.y, o.burstColor);
      if (o.floatText) fx.spawnFloatText(o.floatText, this.lastClick.x || undefined, this.lastClick.y || undefined);
      if (o.radarPulse) this.radarAnimAt = Date.now();
      if (o.popup !== undefined) {
        this.activePopup = o.popup;
      }
      needsRender = true;
    }
    if (needsRender) {
      if (this.activeSystemNodeId !== null && !this.state.sector.nodes.some((n) => n.id === this.activeSystemNodeId)) {
        this.activeSystemNodeId = null;
        this.viewport.reset();
      }
      void this.persistState();
      this.renderAll();
    }
  }

  updateLiveTimers(now = Date.now()): void {
    const crEl = this.hudEl.querySelector('[data-bind="cr"]');
    const ipsEl = this.hudEl.querySelector('[data-bind="ips"]');
    const dataEl = this.hudEl.querySelector('[data-bind="data"]');
    const dmEl = this.hudEl.querySelector('[data-bind="dm"]');
    const hullWarpEl = this.hudEl.querySelector('[data-bind="hull-warp"]');
    const cargoBadgeEl = this.hudEl.querySelector('[data-bind="cargo-badge"]');

    if (crEl) crEl.textContent = formatNum(this.state.credits);
    if (ipsEl) ipsEl.textContent = `+${formatNum(passiveCreditsPerSec(this.state))}/s`;
    if (dataEl) dataEl.textContent = formatNum(this.state.data);
    if (dmEl) dmEl.textContent = formatNum(this.state.darkMatter);
    if (hullWarpEl) {
      hullWarpEl.textContent = `${Math.round(this.state.ship.hullHp)}/${this.state.ship.hullMax} · ${Math.floor(this.state.warpCharge)}%`;
    }
    if (cargoBadgeEl) {
      cargoBadgeEl.textContent = `${usedCargoWeight(this.state)}/${maxCargoCapacity(this.state)}t`;
    }

    const scanBtn = this.dockEl.querySelector('[data-bind="scan-btn"]') as HTMLButtonElement | null;
    if (scanBtn) {
      const label = scanBtn.dataset.systemLabel || 'Radar Scan';
      const cdMs = radarCooldownSec(this.state) * 1000;
      const remSec = Math.max(0, Math.ceil((this.state.lastScanTime + cdMs - now) / 1000));
      scanBtn.disabled = remSec > 0;
      scanBtn.className = remSec <= 0 ? 'primary' : '';
      scanBtn.textContent = remSec <= 0 ? label : `${label} (${formatDuration(remSec)})`;
    }

    const warpBtn = this.dockEl.querySelector('[data-bind="warp-btn"]') as HTMLButtonElement | null;
    if (warpBtn) {
      const ready = this.state.warpCharge >= 50;
      warpBtn.disabled = !ready;
      warpBtn.className = ready ? 'void-btn' : '';
      warpBtn.textContent = `Warp Pulse (${Math.floor(this.state.warpCharge)}%)`;
    }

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
        line.setAttribute('x2', x.toFixed(1));
        line.setAttribute('y2', y.toFixed(1));
      }
      if (shipGroup) {
        shipGroup.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
      }
    });

    const timers = this.mapEl.querySelectorAll<HTMLElement>('[data-mission-timer]');
    timers.forEach((el) => {
      const end = Number(el.dataset.end || now);
      el.textContent = formatDuration((end - now) / 1000);
    });
  }

  renderAll(now = Date.now()): void {
    this.hudEl.innerHTML = renderHudBar(this.state, this.activeSystemNodeId);
    this.mapEl.innerHTML = renderStarMap(
      this.state,
      this.activeSystemNodeId,
      now,
      this.radarAnimAt,
      this.viewport.getZoom(),
      this.heatOverlay,
    );
    this.viewport.applyToStage();
    this.dockEl.innerHTML = renderCommandDock(this.state, this.activeSystemNodeId, now);
    this.renderPopup(now);
  }

  private renderPopup(now = Date.now()): void {
    const rendered = renderPopupHtml(
      this.state,
      this.activePopup,
      this.codexTab,
      this.saveSlots,
      this.tradeSliderQty,
      now,
    );
    if (!rendered) {
      this.popupBackdropEl.hidden = true;
      this.popupBackdropEl.innerHTML = '';
      return;
    }
    this.popupBackdropEl.hidden = false;
    this.popupBackdropEl.innerHTML = `<section class="popup-panel ${rendered.narrow ? 'narrow' : ''} ${rendered.hasDrawer ? 'has-drawer' : ''}">${rendered.html}</section>`;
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
      this.renderPopup();
    }
  }

  private async switchSaveSlot(slotId: SaveSlotId): Promise<void> {
    try {
      await saveSlot(this.state);
      const nextState = await loadSlot(slotId, Date.now());
      await setActiveSlotId(slotId);
      this.state = nextState;
      this.activeSystemNodeId = null;
      this.viewport.reset();
      this.activePopup = null;
      fx.setVfxEnabled(this.state.vfxEnabled);
      musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
      await this.refreshSlotSummaries();
      this.renderAll();
      this.showToast(`Loaded ${slotId.replace('slot-', 'Slot ')} (${this.state.sector.name}).`);
    } catch (err) {
      await this.refreshSlotSummaries();
      this.reportStorageError(`Could not switch to ${slotId.replace('slot-', 'Slot ')}`, err, true);
    }
  }

  private async wipeSaveSlot(slotId: SaveSlotId): Promise<void> {
    const now = Date.now();
    try {
      await deleteSlot(slotId);
      if (slotId === this.state.slotId) {
        const fresh = createFreshState(slotId, now);
        await saveSlot(fresh, now);
        this.state = fresh;
        this.activeSystemNodeId = null;
        this.viewport.reset();
        musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
        fx.triggerWarpStreak();
      }
      this.activePopup = null;
      await this.refreshSlotSummaries();
      this.renderAll(now);
      this.showToast(`Wiped ${slotId.replace('slot-', 'Slot ')} — Captain & fresh frontier commissioned.`);
    } catch (err) {
      await this.refreshSlotSummaries();
      this.reportStorageError(`Could not wipe ${slotId.replace('slot-', 'Slot ')}`, err, true);
    }
  }

  private handleClick(ev: MouseEvent): void {
    if (this.viewport.shouldSuppressClick()) return;
    this.lastClick = { x: ev.clientX, y: ev.clientY };

    if (ev.target === this.popupBackdropEl && this.activePopup) {
      fx.playTone('click', this.state.sfxEnabled);
      this.activePopup = null;
      this.renderPopup();
      return;
    }

    const trigger = (ev.target as HTMLElement | null)?.closest('[data-action]') as HTMLElement | null;
    if (!trigger) return;

    const action = trigger.dataset.action;
    const now = Date.now();

    switch (action) {
      case 'zoom-in':
        this.viewport.zoomBy(1.35);
        return;

      case 'zoom-out':
        this.viewport.zoomBy(1 / 1.35);
        return;

      case 'zoom-reset':
        this.viewport.reset();
        return;

      case 'toggle-heat':
        fx.playTone('click', this.state.sfxEnabled);
        this.heatOverlay = !this.heatOverlay;
        this.renderAll(now);
        this.showToast(this.heatOverlay ? 'Market Heat Overlay ON (Amber Shortage · Teal Surplus).' : 'Market Heat Overlay OFF.');
        return;

      case 'toggle-detail': {
        fx.playTone('click', this.state.sfxEnabled);
        const key = trigger.dataset.detail ?? '';
        if (this.activePopup && 'detailId' in this.activePopup) {
          this.activePopup.detailId = this.activePopup.detailId === key ? undefined : key;
          this.renderPopup(now);
        }
        return;
      }

      case 'step-slider': {
        fx.playTone('click', this.state.sfxEnabled);
        const delta = Number(trigger.dataset.delta ?? 0);
        this.tradeSliderQty = Math.max(1, Math.min(15, this.tradeSliderQty + delta));
        this.renderPopup(now);
        return;
      }

      case 'close-popup':
        fx.playTone('click', this.state.sfxEnabled);
        this.activePopup = null;
        this.renderPopup(now);
        return;

      case 'open-popup': {
        fx.playTone('click', this.state.sfxEnabled);
        const kind = trigger.dataset.popup;
        if (
          kind === 'crew' ||
          kind === 'ship' ||
          kind === 'fleet' ||
          kind === 'factions' ||
          kind === 'jump' ||
          kind === 'codex' ||
          kind === 'cargo' ||
          kind === 'cards'
        ) {
          this.activePopup = { type: kind };
          if (kind === 'codex') void this.refreshSlotSummaries();
          this.renderPopup(now);
        }
        return;
      }

      case 'select-bay': {
        const bay = trigger.dataset.bay as ShipBayKey;
        if (bay) {
          fx.playTone('click', this.state.sfxEnabled);
          this.activePopup = { type: 'ship', selectedBay: bay, detailId: `bay:${bay}` };
          this.renderPopup(now);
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
        this.applyOutcomes([deployFleetVessel(this.state, now)]);
        return;

      case 'set-fleet-order': {
        const fleetId = trigger.dataset.fleet ?? '';
        const order = (trigger.dataset.order as FleetOrderKind) || 'trade';
        this.applyOutcomes([setFleetOrder(this.state, fleetId, order, now)]);
        return;
      }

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
        this.activePopup = { type: 'node', nodeId };
        this.renderPopup(now);
        return;
      }

      case 'enter-system': {
        fx.playTone('scan', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const node = this.state.sector.nodes.find((n) => n.id === nodeId);
        if (node && node.revealed) {
          this.activeSystemNodeId = nodeId;
          this.activePopup = null;
          this.viewport.reset();
          fx.triggerBurst(this.lastClick.x, this.lastClick.y, node.color, 16);
          this.renderAll(now);
          this.showToast(`Entered ${node.name} orbital system (${node.system.classification}).`);
        }
        return;
      }

      case 'exit-system':
        fx.playTone('click', this.state.sfxEnabled);
        this.activeSystemNodeId = null;
        this.activePopup = null;
        this.viewport.reset();
        this.renderAll(now);
        return;

      case 'inspect-poi': {
        fx.playTone('click', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        this.activePopup = { type: 'systemPoi', nodeId, poiId, tradeTab: 'overview' };
        this.renderPopup(now);
        return;
      }

      case 'poi-tab': {
        fx.playTone('click', this.state.sfxEnabled);
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const tradeTab = (trigger.dataset.tab as 'overview' | 'trade' | 'contracts') || 'overview';
        this.activePopup = { type: 'systemPoi', nodeId, poiId, tradeTab };
        this.renderPopup(now);
        return;
      }

      case 'buy-good': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? 1);
        this.applyOutcomes([buyHubGood(this.state, nodeId, poiId, goodId, qty, now)]);
        return;
      }

      case 'sell-good': {
        const nodeId = Number(trigger.dataset.node ?? 0);
        const poiId = trigger.dataset.poi ?? '';
        const goodId = trigger.dataset.good as GoodId;
        const qty = Number(trigger.dataset.qty ?? 1);
        this.applyOutcomes([sellHubGood(this.state, nodeId, poiId, goodId, qty, now)]);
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

      case 'radar-scan': {
        const res = runRadarScan(this.state, now, this.activeSystemNodeId);
        if (this.activePopup?.type === 'node') res.popup = null;
        this.applyOutcomes([res]);
        return;
      }

      case 'warp-pulse':
        this.applyOutcomes([activateWarpPulse(this.state, now)]);
        return;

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

      case 'dismiss-crew': {
        const id = trigger.dataset.crew ?? '';
        this.applyOutcomes([dismissCrewMember(this.state, id, now)]);
        return;
      }

      case 'execute-jump':
        this.activeSystemNodeId = null;
        this.viewport.reset();
        this.applyOutcomes([executeSectorJump(this.state, now)]);
        return;

      case 'visit-sector': {
        const depth = Number(trigger.dataset.depth ?? 1);
        this.activeSystemNodeId = null;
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
          this.renderPopup(now);
        }
        return;
      }

      case 'toggle-music': {
        this.state.musicEnabled = !this.state.musicEnabled;
        musicSynth.unlockAndStart();
        musicSynth.configure(this.state.musicEnabled, this.state.musicTrack, this.state.musicVolume);
        void this.persistState(now);
        this.renderAll(now);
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
          this.renderAll(now);
          if (meta) this.showToast(`Now playing: ${meta.title} (${meta.mood})`);
        }
        return;
      }

      case 'toggle-sfx':
        this.state.sfxEnabled = !this.state.sfxEnabled;
        fx.playTone('click', this.state.sfxEnabled);
        void this.persistState(now);
        this.renderPopup(now);
        return;

      case 'toggle-vfx':
        this.state.vfxEnabled = !this.state.vfxEnabled;
        fx.setVfxEnabled(this.state.vfxEnabled);
        void this.persistState(now);
        this.renderPopup(now);
        return;

      case 'save-now':
        void this.persistState(now, true);
        return;

      case 'switch-slot': {
        const slot = trigger.dataset.slot as SaveSlotId;
        if (slot === 'slot-1' || slot === 'slot-2' || slot === 'slot-3') {
          void this.switchSaveSlot(slot);
        }
        return;
      }

      case 'ask-reset-slot': {
        const slot = (trigger.dataset.slot as SaveSlotId) || this.state.slotId;
        this.activePopup = {
          type: 'confirm',
          title: `Wipe ${slot.replace('slot-', 'Slot ')}?`,
          message: 'This erases the IndexedDB Seed+Delta save for this slot and restarts with your Captain.',
          confirmAction: 'confirm-reset-slot',
          confirmArg: slot,
        };
        this.renderPopup(now);
        return;
      }

      case 'confirm-reset-slot': {
        const slot = (trigger.dataset.slot as SaveSlotId) || this.state.slotId;
        void this.wipeSaveSlot(slot);
        return;
      }
    }
  }
}
