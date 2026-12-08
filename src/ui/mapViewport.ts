const DEFAULT_BASE_W = 900;
const DEFAULT_BASE_H = 520;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4.5;

/**
 * Vector SVG camera controller supporting Android 2-finger pinch-to-zoom,
 * 1-finger panning, desktop wheel zoom, and crisp LOD scaling without zooming the page.
 */
export class MapViewportController {
  private zoom = 1;
  private cx = DEFAULT_BASE_W / 2;
  private cy = DEFAULT_BASE_H / 2;

  private pointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private dragMoved = false;
  private suppressClickUntil = 0;
  private stageEl: HTMLElement | null = null;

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
    this.stageEl = stageEl;
    stageEl.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    stageEl.addEventListener('pointermove', (e) => this.onPointerMove(e));
    stageEl.addEventListener('pointerup', (e) => this.onPointerUp(e));
    stageEl.addEventListener('pointercancel', (e) => this.onPointerUp(e));
    stageEl.addEventListener(
      'wheel',
      (e) => {
        if (!stageEl.contains(e.target as Node)) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        this.zoomAroundClientPoint(factor, e.clientX, e.clientY);
      },
      { passive: false },
    );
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

  zoomBy(factor: number): void {
    const svg = this.stageEl?.querySelector<SVGSVGElement>('.map-svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    this.zoomAroundClientPoint(factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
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

    const zoomReadout = this.stageEl.querySelector('[data-bind="zoom-level"]');
    if (zoomReadout) {
      zoomReadout.textContent = `${this.zoom.toFixed(1)}×`;
    }
  }

  private clampCamera(baseW: number, baseH: number): void {
    this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom));
    const halfW = baseW / this.zoom / 2;
    const halfH = baseH / this.zoom / 2;
    this.cx = Math.max(halfW, Math.min(baseW - halfW, this.cx));
    this.cy = Math.max(halfH, Math.min(baseH - halfH, this.cy));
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

  private onPointerDown(e: PointerEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button')) return;

    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.dragMoved = false;
    if (this.pointers.size === 2) {
      this.lastPinchDist = this.computePinchDistance();
    }
  }

  private onPointerMove(e: PointerEvent): void {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;

    const dxPx = e.clientX - prev.x;
    const dyPx = e.clientY - prev.y;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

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
      return;
    }

    if (this.pointers.size === 1 && (this.zoom > 1.02 || Math.hypot(dxPx, dyPx) > 4)) {
      const svg = this.stageEl?.querySelector<SVGSVGElement>('.map-svg');
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const { baseW, baseH } = this.getBaseDims();
      const worldPerPxX = baseW / this.zoom / rect.width;
      const worldPerPxY = baseH / this.zoom / rect.height;
      this.cx -= dxPx * worldPerPxX;
      this.cy -= dyPx * worldPerPxY;
      if (Math.hypot(dxPx, dyPx) > 2.5) {
        this.dragMoved = true;
      }
      this.applyToStage();
    }
  }

  private onPointerUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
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
