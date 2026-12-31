import './ui/styles.css';
import { advanceSimulation, applyOfflineProgress } from './scripts/engine';
import { getUnacknowledgedCriticalEvents } from './scripts/events';
import { fx } from './scripts/fx';
import { musicSynth } from './scripts/music';
import { initAndLoadActiveState } from './scripts/storage';
import { initTextSizePreference } from './ui/displaySettings';
import { OrientationController } from './ui/orientation';
import { StarwardShell } from './ui/shell';
import type { OfflineReturnSummary } from './scripts/types';

function needsOfflineDebrief(summary: OfflineReturnSummary): boolean {
  return summary.completedActivities.length > 0 || summary.cancelledScheduled.length > 0 || summary.elapsedRealSec >= 1800;
}

function renderBootStorageError(root: HTMLElement, err: unknown, onRetry: () => void): void {
  const message = err instanceof Error ? err.message : String(err ?? 'Unknown storage failure');
  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'overlay-backdrop';

  const panel = document.createElement('section');
  panel.className = 'popup-panel narrow';

  const head = document.createElement('div');
  head.className = 'popup-head';
  const titleWrap = document.createElement('div');
  const kicker = document.createElement('div');
  kicker.className = 'popup-kicker';
  kicker.textContent = 'Save Protection';
  const heading = document.createElement('h2');
  heading.textContent = 'Unable to Load Save Data';
  titleWrap.append(kicker, heading);
  head.append(titleWrap);

  const msg = document.createElement('p');
  msg.textContent = message;

  const note = document.createElement('p');
  note.className = 'dim';
  note.textContent =
    'Your existing browser save has been preserved and was not overwritten with a new game. Check browser storage permissions or retry loading.';

  const actions = document.createElement('div');
  actions.style.display = 'flex';
  actions.style.gap = '8px';
  actions.style.marginTop = '12px';

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'primary';
  retryBtn.textContent = 'Retry Load';
  retryBtn.addEventListener('click', onRetry);

  actions.append(retryBtn);
  panel.append(head, msg, note, actions);
  wrap.append(panel);
  root.append(wrap);
}

let activeOrientationCtrl: OrientationController | null = null;
let intervalsStarted = false;

async function bootstrap(): Promise<void> {
  initTextSizePreference();
  const root = document.getElementById('app');
  const gateEl = document.getElementById('orientation-gate');
  if (!root) return;

  let shellRef: StarwardShell | null = null;

  if (gateEl && !activeOrientationCtrl) {
    activeOrientationCtrl = new OrientationController({
      appRoot: root,
      gateEl,
      onRestoredLandscape: () => {
        shellRef?.recalculateViewport();
      },
    });
    activeOrientationCtrl.mount();
  }

  fx.init();

  const now = Date.now();
  let state;
  try {
    state = await initAndLoadActiveState(now);
  } catch (err) {
    renderBootStorageError(root, err, () => {
      void bootstrap();
    });
    return;
  }

  applyOfflineProgress(state, state.lastTick || now, now);
  if (state.pendingOfflineSummary && !needsOfflineDebrief(state.pendingOfflineSummary)) state.pendingOfflineSummary = null;
  const startupOutcomes = advanceSimulation(state, now);
  const shell = new StarwardShell(state);
  shellRef = shell;
  shell.mount(root);
  if (startupOutcomes.length > 0) {
    shell.applyOutcomes(startupOutcomes);
  }
  if (getUnacknowledgedCriticalEvents(state).length > 0) {
    shell.setInitialPopup({ type: 'criticalAlerts' });
  } else if (state.pendingOfflineSummary) {
    shell.setInitialPopup({ type: 'offlineSummary' });
  }
  await shell.persistState(now);

  if (!intervalsStarted) {
    intervalsStarted = true;
    let timer = 0;
    let lastSave = Date.now();
    let suspendedAt = 0;
    const schedule = () => {
      if (timer || document.hidden) return;
      timer = window.setTimeout(() => {
        timer = 0;
        const t = Date.now();
        const outcomes = advanceSimulation(shell.getState(), t);
        if (outcomes.length) shell.applyOutcomes(outcomes);
        else shell.updateLiveTimers(t);
        if (t - lastSave >= 30000) {
          lastSave = t;
          void shell.persistState(t);
        }
        schedule();
      }, 1000);
    };
    schedule();

    window.addEventListener('pagehide', () => {
      void shell.persistState();
    });

    // Android may kill a backgrounded app without firing pagehide: save as soon
    // as it is hidden, and stop audio and animation to spare the battery.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        window.clearTimeout(timer);
        timer = 0;
        suspendedAt = Date.now();
        const outcomes = advanceSimulation(shell.getState(), suspendedAt);
        if (outcomes.length) shell.applyOutcomes(outcomes);
        void shell.persistState();
        musicSynth.suspend();
        fx.pause();
      } else {
        const t = Date.now();
        if (suspendedAt) {
          if (t - suspendedAt >= 15000) {
            const summary = applyOfflineProgress(shell.getState(), suspendedAt, t);
            if (getUnacknowledgedCriticalEvents(shell.getState()).length) shell.setInitialPopup({ type: 'criticalAlerts' });
            else if (summary && needsOfflineDebrief(summary)) shell.setInitialPopup({ type: 'offlineSummary' });
            else if (summary) shell.getState().pendingOfflineSummary = null;
          }
          else {
            const outcomes = advanceSimulation(shell.getState(), t);
            if (outcomes.length) shell.applyOutcomes(outcomes);
          }
          suspendedAt = 0;
          shell.renderAll(t);
        }
        lastSave = t;
        musicSynth.resume();
        fx.startLoop();
        schedule();
      }
    });
  }
}

void bootstrap();
