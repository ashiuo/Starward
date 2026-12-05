import { generateSector } from './procedural';
import { createFreshState, dehydrateState, hydrateState, SCHEMA_VERSION } from './state';
import type { CompactSavePayload, GameState, SaveSlotId, SaveSlotSummary } from './types';

const DB_NAME = 'starward-frontier-db';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_META = 'meta';
const META_ACTIVE_SLOT = 'activeSlot';

export const SAVE_SLOTS: SaveSlotId[] = ['slot-1', 'slot-2', 'slot-3'];

// Safe in-memory mirror when running in non-browser/private contexts
const memorySaves = new Map<SaveSlotId, CompactSavePayload>();
let memoryActiveSlot: SaveSlotId = 'slot-1';
let dbPromise: Promise<IDBDatabase | null> | null = null;

function obliterateLegacyStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('starward-v2');
    window.localStorage.removeItem('starward-devtest-v1');
  } catch {
    // Ignore storage errors
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES, { keyPath: 'slotId' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function idbGet<T>(db: IDBDatabase, store: string, key: string): Promise<T | undefined> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

function idbPut(db: IDBDatabase, store: string, value: unknown, key?: string): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readwrite');
      const os = tx.objectStore(store);
      if (key !== undefined) os.put(value, key);
      else os.put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function idbDelete(db: IDBDatabase, store: string, key: string): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getActiveSlotId(): Promise<SaveSlotId> {
  const db = await openDatabase();
  if (!db) return memoryActiveSlot;
  const val = await idbGet<string>(db, STORE_META, META_ACTIVE_SLOT);
  if (val === 'slot-1' || val === 'slot-2' || val === 'slot-3') {
    memoryActiveSlot = val;
    return val;
  }
  return memoryActiveSlot;
}

export async function setActiveSlotId(slotId: SaveSlotId): Promise<void> {
  memoryActiveSlot = slotId;
  const db = await openDatabase();
  if (db) await idbPut(db, STORE_META, slotId, META_ACTIVE_SLOT);
}

export async function initAndLoadActiveState(now = Date.now()): Promise<GameState> {
  obliterateLegacyStorage();
  const activeSlot = await getActiveSlotId();
  return loadSlot(activeSlot, now);
}

export async function loadSlot(slotId: SaveSlotId, now = Date.now()): Promise<GameState> {
  const db = await openDatabase();
  let payload: CompactSavePayload | undefined;
  if (db) {
    payload = await idbGet<CompactSavePayload>(db, STORE_SAVES, slotId);
  } else {
    payload = memorySaves.get(slotId);
  }
  if (!payload) {
    const fresh = createFreshState(slotId, now);
    await saveSlot(fresh, now);
    return fresh;
  }
  memorySaves.set(slotId, payload);
  return hydrateState(payload, slotId, now);
}

export async function saveSlot(state: GameState, now = Date.now()): Promise<void> {
  const payload = dehydrateState(state, now);
  memorySaves.set(state.slotId, payload);
  const db = await openDatabase();
  if (db) {
    await idbPut(db, STORE_SAVES, payload);
    await idbPut(db, STORE_META, state.slotId, META_ACTIVE_SLOT);
  }
}

export async function deleteSlot(slotId: SaveSlotId): Promise<void> {
  memorySaves.delete(slotId);
  const db = await openDatabase();
  if (db) {
    await idbDelete(db, STORE_SAVES, slotId);
  }
}

export async function listSaveSlots(): Promise<SaveSlotSummary[]> {
  const db = await openDatabase();
  const out: SaveSlotSummary[] = [];
  for (const slotId of SAVE_SLOTS) {
    const payload = db ? await idbGet<CompactSavePayload>(db, STORE_SAVES, slotId) : memorySaves.get(slotId);
    if (!payload || payload.schemaVersion !== SCHEMA_VERSION || !payload.currentSector) {
      out.push({
        slotId,
        exists: false,
        savedAt: 0,
        sectorDepth: 0,
        sectorName: 'Empty Slot',
        darkMatter: 0,
        crewCount: 0,
      });
      continue;
    }
    const sec = generateSector(payload.currentSector.depth, payload.currentSector.seed);
    out.push({
      slotId,
      exists: true,
      savedAt: payload.savedAt || 0,
      sectorDepth: payload.currentSector.depth,
      sectorName: sec.name,
      darkMatter: payload.darkMatter || 0,
      crewCount: Array.isArray(payload.crew) ? payload.crew.length : 0,
    });
  }
  return out;
}
