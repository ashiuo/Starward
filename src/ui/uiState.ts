import type { ContextSelection, GameState, PopupKind } from '../scripts/types';
import { getUnacknowledgedCriticalEvents } from '../scripts/events';

export type PrimaryInterfaceState =
  | { kind: 'none' }
  | { kind: 'navMenu' }
  | { kind: 'contextual'; selection: Exclude<ContextSelection, null> }
  | { kind: 'popup'; popup: Exclude<PopupKind, null> };

export interface InterfaceSnapshot {
  active: PrimaryInterfaceState;
  backStack: PrimaryInterfaceState[];
}

function cloneInterface(s: PrimaryInterfaceState): PrimaryInterfaceState {
  if (s.kind === 'none' || s.kind === 'navMenu') return { kind: s.kind };
  if (s.kind === 'contextual') return { kind: 'contextual', selection: { ...s.selection } };
  return { kind: 'popup', popup: { ...s.popup } };
}

export function isSamePrimaryInterface(a: PrimaryInterfaceState, b: PrimaryInterfaceState): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'none' || a.kind === 'navMenu') return true;
  if (a.kind === 'contextual' && b.kind === 'contextual') {
    if (a.selection.kind !== b.selection.kind) return false;
    if (a.selection.kind === 'node' && b.selection.kind === 'node') {
      return a.selection.nodeId === b.selection.nodeId;
    }
    if (a.selection.kind === 'neighbor' && b.selection.kind === 'neighbor') {
      return a.selection.markerId === b.selection.markerId;
    }
    if (a.selection.kind === 'poi' && b.selection.kind === 'poi') {
      return a.selection.nodeId === b.selection.nodeId && a.selection.poiId === b.selection.poiId;
    }
    if (a.selection.kind === 'flagship' && b.selection.kind === 'flagship') {
      return true;
    }
    if (a.selection.kind === 'empty' && b.selection.kind === 'empty') {
      return (
        Math.round(a.selection.worldX) === Math.round(b.selection.worldX) &&
        Math.round(a.selection.worldY) === Math.round(b.selection.worldY)
      );
    }
    return false;
  }
  if (a.kind === 'popup' && b.kind === 'popup') {
    if (a.popup.type !== b.popup.type) return false;
    if (a.popup.type === 'ship' && b.popup.type === 'ship') {
      return a.popup.tab === b.popup.tab && a.popup.selectedBay === b.popup.selectedBay && a.popup.detailId === b.popup.detailId;
    }
    if (a.popup.type === 'systemPoi' && b.popup.type === 'systemPoi') {
      return (
        a.popup.nodeId === b.popup.nodeId &&
        a.popup.poiId === b.popup.poiId &&
        a.popup.tradeTab === b.popup.tradeTab &&
        a.popup.detailId === b.popup.detailId
      );
    }
    if (a.popup.type === 'node' && b.popup.type === 'node') {
      return a.popup.nodeId === b.popup.nodeId;
    }
    if (a.popup.type === 'cargo' && b.popup.type === 'cargo') {
      return a.popup.targetLoc === b.popup.targetLoc && a.popup.detailId === b.popup.detailId;
    }
    if (
      (a.popup.type === 'crew' && b.popup.type === 'crew') ||
      (a.popup.type === 'fleet' && b.popup.type === 'fleet') ||
      (a.popup.type === 'factions' && b.popup.type === 'factions')
    ) {
      return a.popup.detailId === b.popup.detailId;
    }
    return true;
  }
  return false;
}

/**
 * Single authoritative UI state machine enforcing strict mutual exclusivity:
 * at most one primary overlay (navMenu, contextual inspector, or management popup)
 * can be active at any time, keeping the space map as the sole base environment.
 */
export class UIStateController {
  private active: PrimaryInterfaceState = { kind: 'none' };
  private backStack: PrimaryInterfaceState[] = [];

  getActive(): PrimaryInterfaceState {
    return this.active;
  }

  getBackStack(): readonly PrimaryInterfaceState[] {
    return this.backStack;
  }

  hasBackTarget(): boolean {
    return this.backStack.length > 0;
  }

  getBackLabel(): string | null {
    const prev = this.backStack[this.backStack.length - 1];
    if (!prev) return null;
    if (prev.kind === 'navMenu') return 'Menu';
    if (prev.kind === 'contextual') return 'Selection';
    if (prev.kind === 'popup') {
      switch (prev.popup.type) {
        case 'criticalAlerts':
          return 'Alerts';
        case 'ship':
          return 'Ship';
        case 'codex':
          return 'Archive';
        case 'node':
          return 'System';
        case 'systemPoi':
          return 'System POI';
        default:
          return 'Back';
      }
    }
    return null;
  }

  getActiveContextSelection(): ContextSelection {
    return this.active.kind === 'contextual' ? this.active.selection : null;
  }

  getActivePopup(): PopupKind {
    return this.active.kind === 'popup' ? this.active.popup : null;
  }

  isNavMenuOpen(): boolean {
    return this.active.kind === 'navMenu';
  }

  isBlockingModalOpen(): boolean {
    return this.active.kind === 'navMenu' || this.active.kind === 'popup';
  }

  /**
   * Determines whether closing the current interface is blocked by unresolved critical alerts.
   */
  isCriticalLocked(gameState?: GameState): boolean {
    if (this.active.kind === 'popup' && this.active.popup.type === 'criticalAlerts') {
      if (!gameState) return true;
      return getUnacknowledgedCriticalEvents(gameState).length > 0;
    }
    return false;
  }

  openNavMenu(gameState?: GameState): PrimaryInterfaceState {
    if (this.isCriticalLocked(gameState)) {
      return this.active;
    }
    if (this.active.kind === 'navMenu') {
      return this.closeToMap(gameState);
    }
    this.backStack = [];
    this.active = { kind: 'navMenu' };
    return this.active;
  }

  selectContext(selection: Exclude<ContextSelection, null>, gameState?: GameState): PrimaryInterfaceState {
    if (this.isCriticalLocked(gameState)) {
      return this.active;
    }
    // Selecting a map entity closes any open management popup or navMenu cleanly
    this.backStack = [];
    this.active = { kind: 'contextual', selection: { ...selection } };
    return this.active;
  }

  openPopup(popup: Exclude<PopupKind, null>, options: { pushBack?: boolean } = {}): PrimaryInterfaceState {
    const next: PrimaryInterfaceState = { kind: 'popup', popup: { ...popup } };
    if (isSamePrimaryInterface(this.active, next)) {
      this.active = next;
      return this.active;
    }

    const push = options.pushBack ?? false;
    if (push && this.active.kind !== 'none' && !(this.active.kind === 'popup' && this.active.popup.type === next.popup.type)) {
      const nextStack = [...this.backStack, cloneInterface(this.active)];
      // Bound stack depth to prevent trapped nested menus
      this.backStack = nextStack.slice(-2);
    } else if (!push && this.active.kind !== 'navMenu') {
      // Switching directly between sibling panels does not accumulate deep stacks
      if (this.active.kind === 'popup' && this.active.popup.type === next.popup.type) {
        // Keep existing back target when switching tabs inside the same panel
      } else {
        this.backStack = [];
      }
    } else if (!push && this.active.kind === 'navMenu') {
      // Navigating from consolidated Menu into a panel preserves 1-step back to Menu
      this.backStack = [{ kind: 'navMenu' }];
    }

    this.active = next;
    return this.active;
  }

  /**
   * Updates parameters (tabs, detail drawers, target locations) on an already-open popup
   * without altering the back stack.
   */
  updateActivePopup(popup: Exclude<PopupKind, null>): PrimaryInterfaceState {
    this.active = { kind: 'popup', popup: { ...popup } };
    return this.active;
  }

  goBack(gameState?: GameState): PrimaryInterfaceState {
    if (this.isCriticalLocked(gameState)) {
      return this.active;
    }
    const prev = this.backStack.pop();
    if (prev) {
      this.active = prev;
      return this.active;
    }
    return this.closeToMap(gameState);
  }

  closeToMap(gameState?: GameState): PrimaryInterfaceState {
    if (this.isCriticalLocked(gameState)) {
      return this.active;
    }
    this.backStack = [];
    this.active = { kind: 'none' };
    return this.active;
  }

  handleEscape(gameState?: GameState): boolean {
    if (this.active.kind === 'none') return false;
    if (this.isCriticalLocked(gameState)) return false;
    if (this.backStack.length > 0) {
      this.goBack(gameState);
      return true;
    }
    this.closeToMap(gameState);
    return true;
  }

  applyEnginePopupOutcome(outcomePopup: PopupKind, gameState?: GameState): PrimaryInterfaceState {
    if (outcomePopup === null) {
      this.backStack = [];
      this.active = { kind: 'none' };
      return this.active;
    }
    if (outcomePopup.type === 'criticalAlerts') {
      this.backStack = [];
      this.active = { kind: 'popup', popup: outcomePopup };
      return this.active;
    }
    if (this.isCriticalLocked(gameState)) {
      return this.active;
    }
    this.openPopup(outcomePopup, { pushBack: outcomePopup.type === 'result' });
    return this.active;
  }
}
