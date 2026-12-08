export type OrientationKind = 'landscape' | 'portrait';

export interface OrientationEvaluation {
  orientation: OrientationKind;
  isPortrait: boolean;
  width: number;
  height: number;
}

export type OrientationLockAttemptResult =
  | { status: 'locked'; message: string }
  | { status: 'unsupported'; message: string }
  | { status: 'rejected'; message: string };

/**
 * Pure orientation classifier using viewport dimensions with Screen Orientation API hint.
 */
export function evaluateOrientation(
  width: number,
  height: number,
  screenOrientationType?: string | null,
  mediaMatchesPortrait?: boolean,
): OrientationEvaluation {
  if (width > 0 && height > 0) {
    // Viewport aspect ratio is the authoritative visual signal across mobile browsers, split-screen, and emulation
    const isPortrait = height > width + 1;
    return {
      orientation: isPortrait ? 'portrait' : 'landscape',
      isPortrait,
      width,
      height,
    };
  }
  if (typeof mediaMatchesPortrait === 'boolean') {
    return {
      orientation: mediaMatchesPortrait ? 'portrait' : 'landscape',
      isPortrait: mediaMatchesPortrait,
      width,
      height,
    };
  }
  const typePortrait = Boolean(screenOrientationType && screenOrientationType.startsWith('portrait'));
  return {
    orientation: typePortrait ? 'portrait' : 'landscape',
    isPortrait: typePortrait,
    width,
    height,
  };
}

export async function tryLockLandscapeOrientation(): Promise<OrientationLockAttemptResult> {
  if (typeof window === 'undefined' || typeof screen === 'undefined') {
    return { status: 'unsupported', message: 'Orientation lock unavailable outside a browser viewport.' };
  }
  const orientationApi = screen.orientation as (ScreenOrientation & { lock?: (orientation: string) => Promise<void> }) | undefined;
  if (!orientationApi || typeof orientationApi.lock !== 'function') {
    return {
      status: 'unsupported',
      message: 'This browser does not allow script-forced rotation. Rotate your device physically to landscape.',
    };
  }
  try {
    await orientationApi.lock('landscape');
    return { status: 'locked', message: 'Landscape lock active.' };
  } catch {
    return {
      status: 'rejected',
      message: 'Automatic rotation was blocked by the browser or requires fullscreen mode. Rotate your device physically to landscape.',
    };
  }
}

export interface OrientationControllerOptions {
  appRoot: HTMLElement;
  gateEl: HTMLElement;
  onRestoredLandscape?: () => void;
}

/**
 * Watches live orientation/resize changes, hides/disables #app during portrait orientation,
 * renders the Starward rotate-device gate, attempts optional Screen Orientation lock safely,
 * and restores the map interface on return to landscape.
 */
export class OrientationController {
  private readonly appRoot: HTMLElement;
  private readonly gateEl: HTMLElement;
  private readonly onRestoredLandscape?: () => void;
  private current: OrientationKind = 'landscape';
  private lockMessage = '';
  private mediaQuery: MediaQueryList | null = null;
  private mounted = false;
  private destroyed = false;

  private readonly handleViewportChange = () => {
    this.sync();
  };

  private readonly handleMediaChange = () => {
    this.sync();
  };

  private readonly handleGateClick = (ev: MouseEvent) => {
    const btn = (ev.target as HTMLElement | null)?.closest('[data-action="attempt-landscape-lock"]');
    if (!btn) return;
    void this.requestLandscapeLockFromGesture();
  };

  constructor(options: OrientationControllerOptions) {
    this.appRoot = options.appRoot;
    this.gateEl = options.gateEl;
    this.onRestoredLandscape = options.onRestoredLandscape;
  }

  mount(): void {
    if (this.mounted) {
      this.sync();
      return;
    }
    this.mounted = true;
    this.destroyed = false;
    this.renderGateHtml();

    this.gateEl.addEventListener('click', this.handleGateClick);
    window.addEventListener('resize', this.handleViewportChange, { passive: true });
    window.addEventListener('orientationchange', this.handleViewportChange, { passive: true });
    if (typeof window.matchMedia === 'function') {
      this.mediaQuery = window.matchMedia('(orientation: portrait)');
      this.mediaQuery.addEventListener?.('change', this.handleMediaChange);
    }

    const initial = this.measure();
    this.applyState(initial.orientation, false);
    if (initial.isPortrait) {
      // Safe silent attempt; browsers generally require user gesture or fullscreen and may reject cleanly
      void tryLockLandscapeOrientation().then((res) => {
        if (this.destroyed || res.status === 'locked') return;
        this.lockMessage = res.message;
        this.updateGateNote();
      });
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.mounted = false;
    this.gateEl.removeEventListener('click', this.handleGateClick);
    window.removeEventListener('resize', this.handleViewportChange);
    window.removeEventListener('orientationchange', this.handleViewportChange);
    this.mediaQuery?.removeEventListener?.('change', this.handleMediaChange);
    this.mediaQuery = null;
  }

  getCurrentOrientation(): OrientationKind {
    return this.current;
  }

  sync(): void {
    if (this.destroyed) return;
    const measured = this.measure();
    if (measured.orientation !== this.current) {
      this.applyState(measured.orientation, true);
    }
  }

  private measure(): OrientationEvaluation {
    const w = window.innerWidth || document.documentElement.clientWidth || 0;
    const h = window.innerHeight || document.documentElement.clientHeight || 0;
    const apiType = typeof screen !== 'undefined' ? screen.orientation?.type : undefined;
    const mqMatches = this.mediaQuery ? this.mediaQuery.matches : undefined;
    return evaluateOrientation(w, h, apiType, mqMatches);
  }

  private applyState(next: OrientationKind, fromTransition: boolean): void {
    this.current = next;
    const isPortrait = next === 'portrait';

    document.documentElement.dataset.orientation = next;

    if (isPortrait) {
      this.appRoot.hidden = true;
      this.appRoot.setAttribute('aria-hidden', 'true');
      (this.appRoot as HTMLElement & { inert?: boolean }).inert = true;
      this.gateEl.hidden = false;
      this.gateEl.setAttribute('aria-hidden', 'false');
    } else {
      this.appRoot.hidden = false;
      this.appRoot.removeAttribute('aria-hidden');
      (this.appRoot as HTMLElement & { inert?: boolean }).inert = false;
      this.gateEl.hidden = true;
      this.gateEl.setAttribute('aria-hidden', 'true');
      if (fromTransition) {
        this.lockMessage = '';
        this.updateGateNote();
        window.requestAnimationFrame(() => {
          if (!this.destroyed) {
            this.onRestoredLandscape?.();
          }
        });
      }
    }
  }

  private async requestLandscapeLockFromGesture(): Promise<void> {
    const elem = document.documentElement as HTMLElement & { requestFullscreen?: () => Promise<void> };
    if (!document.fullscreenElement && typeof elem.requestFullscreen === 'function') {
      try {
        await elem.requestFullscreen();
      } catch {
        // Fullscreen optional; still attempt orientation lock below
      }
    }
    const res = await tryLockLandscapeOrientation();
    if (this.destroyed) return;
    this.lockMessage = res.message;
    this.updateGateNote();
    this.sync();
  }

  private updateGateNote(): void {
    const noteEl = this.gateEl.querySelector('[data-bind="orientation-lock-msg"]');
    if (noteEl) {
      noteEl.textContent =
        this.lockMessage || 'Starward is engineered for wide-viewport spacecraft instrumentation and unobstructed tactical star maps.';
    }
  }

  private renderGateHtml(): void {
    this.gateEl.innerHTML = `
      <div class="orientation-card">
        <div class="orientation-kicker">ATTITUDE HOLD · LANDSCAPE REQUIRED</div>
        <div class="orientation-icon" aria-hidden="true">
          <svg viewBox="0 0 120 84" width="120" height="84">
            <rect x="38" y="8" width="44" height="68" rx="7" fill="none" stroke="rgba(146,173,214,0.34)" stroke-width="1.6" stroke-dasharray="3 3"/>
            <rect x="22" y="20" width="76" height="44" rx="7" fill="rgba(10, 22, 46, 0.9)" stroke="#64f4df" stroke-width="2"/>
            <circle cx="60" cy="42" r="10" fill="none" stroke="#64f4df" stroke-width="1.4"/>
            <line x1="44" y1="42" x2="76" y2="42" stroke="#64f4df" stroke-width="1.2"/>
            <path d="M96 14 A22 22 0 0 1 108 34" fill="none" stroke="#ffb469" stroke-width="2" stroke-linecap="round"/>
            <polygon points="108,38 103,31 112,31" fill="#ffb469"/>
          </svg>
        </div>
        <h1>Rotate Device to Landscape</h1>
        <p class="dim" data-bind="orientation-lock-msg">
          Starward is engineered for wide-viewport spacecraft instrumentation and unobstructed tactical star maps.
        </p>
        <div class="orientation-actions">
          <button type="button" class="primary" data-action="attempt-landscape-lock">Switch to Landscape</button>
        </div>
        <div class="orientation-footnote">
          Simulation timers and active ship operations keep running in the background while portrait view hides bridge controls.
        </div>
      </div>
    `;
  }
}
