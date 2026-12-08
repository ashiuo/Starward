import './ui/styles.css';
import { advanceSimulation, applyOfflineProgress } from './scripts/engine';
import { getUnacknowledgedCriticalEvents } from './scripts/events';
import { fx } from './scripts/fx';
import { initAndLoadActiveState } from './scripts/storage';
import { StarwardShell } from './ui/shell';

function renderBootStorageError(root: HTMLElement, err: unknown, onRetry: () => void): void {
  const message = err instanceof Error ? err.message : String(err ?? 'Unknown storage failure');
  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'popup-backdrop';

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

async function bootstrap(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;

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
  const startupOutcomes = advanceSimulation(state, now);
  const shell = new StarwardShell(state);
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

  window.setInterval(() => {
    const t = Date.now();
    const outcomes = advanceSimulation(shell.getState(), t);
    if (outcomes.length > 0) {
      shell.applyOutcomes(outcomes);
    } else {
      shell.updateLiveTimers(t);
    }
  }, 1000);

  window.setInterval(() => {
    shell.updateLiveTimers(Date.now());
  }, 133);

  window.setInterval(() => {
    void shell.persistState();
  }, 5000);

  window.addEventListener('pagehide', () => {
    void shell.persistState();
  });
}

void bootstrap();
