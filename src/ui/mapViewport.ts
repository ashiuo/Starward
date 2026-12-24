const DEFAULT_BASE_W = 900;
const DEFAULT_BASE_H = 520;
const MIN_ZOOM = 0.85;
const MAX_ZOOM = 4.5;
const LONG_PRESS_MS = 460;
const POINTER_MOVE_TOLERANCE_PX = 8;

export interface MapLongPressEvent {
  clientX: number;
  clientY: number;
  worldX: number;
  worldY: number;
  target: Element | null;
}

/**
 * Vector SVG camera controller supporting Android 2-finger pinch-to-zoom,
 * smooth 1-finger panning with bounded slack, wheel zoom, reliable touch long-press,
 * and orientation-safe resize syncing.
 */
export class MapViewportController {
  private zoom = 1;
  private cx = DEFAULT_BASE_W / 2;
  private cy = DEFAULT_BASE_H / 2;

  private pointers = new Map<number, { x: number; y: number }>();
  private pointerStart = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private dragMoved = false;
  private suppressClickUntil = 0;
  private stageEl: HTMLElement | null = null;
  private zoomReadoutEl: HTMLElement | null = null;

  private longPressHandler: ((ev: MapLongPressEvent) => void) | null = null;
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;
  private longPressRingTimer: ReturnType<typeof setTimeout> | null = null;
  private longPressPointerId: number | null = null;
  private longPressOrigin: { clientX: number; clientY: number } | null = null;
  private longPressTarget: Element | null = null;
  private longPressRingEl: HTMLElement | null = null;

  private readonly onStagePointerDown = (e: PointerEvent) => this.onPointerDown(e);
  private readonly onStagePointerMove = (e: PointerEvent) => this.onPointerMove(e);
  private readonly onStagePointerUp = (e: PointerEvent) => this.onPointerUp(e);
  private readonly onStageContextMenu = (e: Event) => {
    if (this.stageEl && this.stageEl.contains(e.target as Node | null)) {
      e.preventDefault();
    }
  };
  private readonly onStageWheel = (e: WheelEvent) => {
    if (!this.stageEl || !this.stageEl.contains(e.target as Node)) return;
    if ((e.target as Element | null)?.closest?.('.anchor-world-view, .planet-surface-view')) return;
    e.preventDefault();
    this.cancelLongPress();
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    this.zoomAroundClientPoint(factor, e.clientX, e.clientY);
  };

  private getBaseDims(): { baseW: number; baseH: number } {
    const svg = this.stageEl?.querySelector<SVGSVGElement>('.map-svg');
    const bw = Number(svg?.dataset.baseW || DEFAULT_BASE_W);
    const bh = Number(svg?.dataset.baseH || DEFAULT_BASE_H);
    return {
      baseW: Number.isFinite(bw) && bw > 0 ? bw : DEFAULT_BASE_W,
      baseH: Number.isFinite(bh) && bh > 0 ? bh : DEFAULT_BASE_H,
    };
  }

  bindStage(stageEl: HTMLElement): void {
    this.unbindStage();
    this.stageEl = stageEl;
    stageEl.addEventListener('pointerdown', this.onStagePointerDown);
    stageEl.addEventListener('pointermove', this.onStagePointerMove);
    stageEl.addEventListener('pointerup', this.onStagePointerUp);
    stageEl.addEventListener('pointercancel', this.onStagePointerUp);
    stageEl.addEventListener('wheel', this.onStageWheel, { passive: false });
    stageEl.addEventListener('contextmenu', this.onStageContextMenu);
  }

  unbindStage(): void {
    this.cancelLongPress();
    this.clearLongPressRing();
    if (!this.stageEl) return;
    this.stageEl.removeEventListener('pointerdown', this.onStagePointerDown);
    this.stageEl.removeEventListener('pointermove', this.onStagePointerMove);
    this.stageEl.removeEventListener('pointerup', this.onStagePointerUp);
    this.stageEl.removeEventListener('pointercancel', this.onStagePointerUp);
    this.stageEl.removeEventListener('wheel', this.onStageWheel);
    this.stageEl.removeEventListener('contextmenu', this.onStageContextMenu);
    this.pointers.clear();
    this.pointerStart.clear();
    this.lastPinchDist = 0;
    this.dragMoved = false;
    this.stageEl = null;
  }

  setLongPressHandler(handler: ((ev: MapLongPressEvent) => void) | null): void {
    this.longPressHandler = handler;
  }

  setZoomReadoutElement(el: HTMLElement | null): void {
    this.zoomReadoutEl = el;
  }

  shouldSuppressClick(now = Date.now()): boolean {
    return now < this.suppressClickUntil;
  }

  getZoom(): number {
    return this.zoom;
  }

  reset(): void {
    const { baseW, baseH } = this.getBaseDims();
    this.zoom = 1;
    this.cx = baseW / 2;
    this.cy = baseH / 2;
    this.applyToStage();
  }

  recalculateOnResize(): void {
    this.applyToStage();
  }

  zoomBy(factor: number): void {
    const svg = this.stageEl?.querySelector<SVGSVGElement>('.map-svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    this.zoomAroundClientPoint(factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  clientToWorld(clientX: number, clientY: number): { worldX: number; worldY: number } {
    const { baseW, baseH } = this.getBaseDims();
    const svg = this.stageEl?.querySelector<SVGSVGElement>('.map-svg');
    const rect = svg?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { worldX: Math.round(this.cx), worldY: Math.round(this.cy) };
    }
    const viewW = baseW / this.zoom;
    const viewH = baseH / this.zoom;
    const minX = this.cx - viewW / 2;
    const minY = this.cy - viewH / 2;
    const worldX = minX + ((clientX - rect.left) / rect.width) * viewW;
    const worldY = minY + ((clientY - rect.top) / rect.height) * viewH;
    return {
      worldX: Number(Math.max(0, Math.min(baseW, worldX)).toFixed(1)),
      worldY: Number(Math.max(0, Math.min(baseH, worldY)).toFixed(1)),
    };
  }

  applyToStage(): void {
    if (!this.stageEl) return;
    const svg = this.stageEl.querySelector<SVGSVGElement>('.map-svg');
    if (!svg) return;
    const { baseW, baseH } = this.getBaseDims();
    this.clampCamera(baseW, baseH);
    const w = baseW / this.zoom;
    const h = baseH / this.zoom;
    const x = this.cx - w / 2;
    const y = this.cy - h / 2;
    svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);

    this.stageEl.style.setProperty('--map-zoom', this.zoom.toFixed(2));
    this.stageEl.classList.toggle('map-zoomed-deep', this.zoom >= 1.65);

    const readout =
      this.zoomReadoutEl?.querySelector('[data-bind="zoom-level"]') ||
      this.stageEl.querySelector('[data-bind="zoom-level"]');
    if (readout) {
      readout.textContent = `${this.zoom.toFixed(1)}×`;
    }
  }

  private clampCamera(baseW: number, baseH: number): void {
    this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom));
    const viewW = baseW / this.zoom;
    const viewH = baseH / this.zoom;
    const slackX = 110;
    const slackY = 75;
    const minCx = Math.min(baseW / 2, viewW / 2 - slackX);
    const maxCx = Math.max(baseW / 2, baseW - viewW / 2 + slackX);
    const minCy = Math.min(baseH / 2, viewH / 2 - slackY);
    const maxCy = Math.max(baseH / 2, baseH - viewH / 2 + slackY);
    this.cx = Math.max(minCx, Math.min(maxCx, this.cx));
    this.cy = Math.max(minCy, Math.min(maxCy, this.cy));
  }

  private zoomAroundClientPoint(factor: number, clientX: number, clientY: number): void {
    const svg = this.stageEl?.querySelector<SVGSVGElement>('.map-svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const { baseW, baseH } = this.getBaseDims();
    const oldZoom = this.zoom;
    const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, oldZoom * factor));
    if (Math.abs(newZoom - oldZoom) < 0.001) return;

    const nx = (clientX - rect.left) / rect.width - 0.5;
    const ny = (clientY - rect.top) / rect.height - 0.5;
    const worldX = this.cx + nx * (baseW / oldZoom);
    const worldY = this.cy + ny * (baseH / oldZoom);

    this.zoom = newZoom;
    this.cx = worldX - nx * (baseW / newZoom);
    this.cy = worldY - ny * (baseH / newZoom);
    this.applyToStage();
  }

  private cancelLongPress(): void {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
    this.longPressPointerId = null;
    this.longPressOrigin = null;
    this.longPressTarget = null;
  }

  private clearLongPressRing(): void {
    if (this.longPressRingTimer !== null) {
      clearTimeout(this.longPressRingTimer);
      this.longPressRingTimer = null;
    }
    if (this.longPressRingEl) {
      this.longPressRingEl.remove?.();
      this.longPressRingEl = null;
    }
  }

  private showLongPressFeedback(clientX: number, clientY: number): void {
    this.clearLongPressRing();
    if (!this.stageEl || typeof document === 'undefined' || !document.createElement) return;
    const rect = this.stageEl.getBoundingClientRect?.();
    if (!rect) return;
    const ring = document.createElement('div');
    ring.className = 'map-longpress-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = `${(clientX - rect.left).toFixed(1)}px`;
    ring.style.top = `${(clientY - rect.top).toFixed(1)}px`;
    this.stageEl.appendChild(ring);
    this.longPressRingEl = ring;
    this.longPressRingTimer = setTimeout(() => {
      this.clearLongPressRing();
    }, 640);
  }

  private onPointerDown(e: PointerEvent): void {
    const target = e.target as Element | null;
    if (target?.closest?.('.anchor-world-view, .planet-surface-view')) return;
    if (target?.closest?.('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.pointerStart.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.dragMoved = false;

    if (this.pointers.size >= 2) {
      this.cancelLongPress();
      if (this.pointers.size === 2) {
        this.lastPinchDist = this.computePinchDistance();
      }
      return;
    }

    if (this.pointers.size === 1 && this.longPressHandler) {
      this.cancelLongPress();
      const pointerId = e.pointerId;
      this.longPressPointerId = pointerId;
      this.longPressOrigin = { clientX: e.clientX, clientY: e.clientY };
      this.longPressTarget = target;
      this.longPressTimer = setTimeout(() => {
        if (
          this.longPressPointerId !== pointerId ||
          this.pointers.size !== 1 ||
          this.dragMoved ||
          !this.longPressOrigin ||
          !this.stageEl
        ) {
          return;
        }
        const { clientX, clientY } = this.longPressOrigin;
        const pressTarget = this.longPressTarget;
        this.cancelLongPress();
        this.suppressClickUntil = Date.now() + 480;
        this.showLongPressFeedback(clientX, clientY);
        const { worldX, worldY } = this.clientToWorld(clientX, clientY);
        this.longPressHandler?.({
          clientX,
          clientY,
          worldX,
          worldY,
          target: pressTarget,
        });
      }, LONG_PRESS_MS);
    }
  }

  private onPointerMove(e: PointerEvent): void {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;

    const dxPx = e.clientX - prev.x;
    const dyPx = e.clientY - prev.y;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.pointers.size >= 2) {
      this.cancelLongPress();
      if (this.pointers.size === 2) {
        const dist = this.computePinchDistance();
        if (this.lastPinchDist > 0 && dist > 0) {
          const pts = [...this.pointers.values()];
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          this.zoomAroundClientPoint(dist / this.lastPinchDist, midX, midY);
          this.dragMoved = true;
        }
        this.lastPinchDist = dist;
      }
      return;
    }

    if (this.pointers.size === 1) {
      const start = this.pointerStart.get(e.pointerId) || prev;
      const totalDist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (totalDist >= POINTER_MOVE_TOLERANCE_PX) {
        this.cancelLongPress();
      }
      if (totalDist < POINTER_MOVE_TOLERANCE_PX && !this.dragMoved) return;

      const svg = this.stageEl?.querySelector<SVGSVGElement>('.map-svg');
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const { baseW, baseH } = this.getBaseDims();
      const worldPerPxX = baseW / this.zoom / rect.width;
      const worldPerPxY = baseH / this.zoom / rect.height;
      this.cx -= dxPx * worldPerPxX;
      this.cy -= dyPx * worldPerPxY;
      this.dragMoved = true;
      this.applyToStage();
    }
  }

  private onPointerUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    this.pointerStart.delete(e.pointerId);
    if (e.pointerId === this.longPressPointerId || this.pointers.size !== 1) {
      this.cancelLongPress();
    }
    if (this.pointers.size < 2) {
      this.lastPinchDist = 0;
    }
    if (this.dragMoved) {
      this.suppressClickUntil = Date.now() + 140;
      this.dragMoved = false;
    }
  }

  private computePinchDistance(): number {
    const pts = [...this.pointers.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
}
