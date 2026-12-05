import './ui/styles.css';
import { advanceSimulation } from './scripts/engine';
import { fx } from './scripts/fx';
import { initAndLoadActiveState, saveSlot } from './scripts/storage';
import { StarwardShell } from './ui/shell';

async function bootstrap(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;

  fx.init();

  const now = Date.now();
  const state = await initAndLoadActiveState(now);
  const startupOutcomes = advanceSimulation(state, now);
  await saveSlot(state, now);

  const shell = new StarwardShell(state);
  shell.mount(root);
  if (startupOutcomes.length > 0) {
    shell.applyOutcomes(startupOutcomes);
  }

  // Simulation tick (1s): passive Stardust, Warp Charge, and mission completions
  window.setInterval(() => {
    const t = Date.now();
    const outcomes = advanceSimulation(shell.getState(), t);
    if (outcomes.length > 0) {
      shell.applyOutcomes(outcomes);
    } else {
      shell.updateLiveTimers(t);
    }
  }, 1000);

  // Smooth craft trajectory & countdown updates aligned to ~30fps-friendly cadence (133ms)
  window.setInterval(() => {
    shell.updateLiveTimers(Date.now());
  }, 133);

  // Async background IndexedDB autosave every 5s
  window.setInterval(() => {
    void saveSlot(shell.getState());
  }, 5000);

  window.addEventListener('pagehide', () => {
    void saveSlot(shell.getState());
  });
}

void bootstrap();
