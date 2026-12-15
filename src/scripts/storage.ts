import { createFreshState, dehydrateState, hydrateSector, hydrateState, SCHEMA_VERSION } from './state';
import type { CompactSavePayload, GameState, SaveSlotId, SaveSlotSummary } from './types';

const DB_NAME = 'starward-frontier-db';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_META = 'meta';
const META_ACTIVE_SLOT = 'activeSlot';

export const SAVE_SLOTS: SaveSlotId[] = ['slot-1', 'slot-2', 'slot-3'];

export type StorageBackend = 'indexeddb' | 'memory';

export type StorageErrorCode =
  | 'OPEN_FAILED'
  | 'OPEN_BLOCKED'
  | 'READ_FAILED'
  | 'WRITE_FAILED'
  | 'DELETE_FAILED'
  | 'TRANSACTION_ABORTED'
  | 'INCOMPATIBLE_SCHEMA'
  | 'CORRUPT_SAVE';

export class StorageError extends Error {
  readonly code: StorageErrorCode;
  readonly slotId?: SaveSlotId;
  readonly schemaVersion?: number;
  override readonly cause?: unknown;

  constructor(
    code: StorageErrorCode,
    message: string,
    options?: { slotId?: SaveSlotId; schemaVersion?: number; cause?: unknown },
  ) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.slotId = options?.slotId;
    this.schemaVersion = options?.schemaVersion;
    this.cause = options?.cause;
  }
}

export interface SaveWriteResult {
  slotId: SaveSlotId;
  backend: StorageBackend;
  persistent: boolean;
  savedAt: number;
}

export type StorageAvailability = 'persistent' | 'volatile-memory' | 'uninitialized' | 'open-failed';

export interface StorageStatus {
  backend: StorageBackend;
  persistent: boolean;
  supported: boolean;
  available: boolean;
  availability: StorageAvailability;
  lastError: string | null;
}

interface PendingSaveBatch {
  payload: CompactSavePayload;
  waiters: Array<{
    resolve: (result: SaveWriteResult) => void;
    reject: (err: unknown) => void;
  }>;
}

interface SlotQueue {
  tail: Promise<void>;
  pendingSave: PendingSaveBatch | null;
}

// Volatile fallback state strictly for environments where IndexedDB is unsupported/unavailable.
const memorySaves = new Map<SaveSlotId, CompactSavePayload>();
let memoryActiveSlot: SaveSlotId = 'slot-1';
let dbPromise: Promise<IDBDatabase | null> | null = null;
let activeDb: IDBDatabase | null = null;
let dbOpenState: 'unopened' | 'open' | 'failed' = 'unopened';
let lastStorageError: string | null = null;
const slotQueues = new Map<SaveSlotId, SlotQueue>();

function getIndexedDbFactory(): IDBFactory | undefined {
  if (typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined') {
    return window.indexedDB;
  }
  if (typeof globalThis !== 'undefined' && typeof (globalThis as { indexedDB?: IDBFactory }).indexedDB !== 'undefined') {
    return (globalThis as { indexedDB?: IDBFactory }).indexedDB;
  }
  return undefined;
}

export function isIndexedDbSupported(): boolean {
  return getIndexedDbFactory() !== undefined;
}

export function getStorageStatus(): StorageStatus {
  const supported = isIndexedDbSupported();
  if (!supported) {
    return {
      backend: 'memory',
      persistent: false,
      supported: false,
      available: true,
      availability: 'volatile-memory',
      lastError: lastStorageError,
    };
  }

  if (dbOpenState === 'failed') {
    return {
      backend: 'indexeddb',
      persistent: false,
      supported: true,
      available: false,
      availability: 'open-failed',
      lastError: lastStorageError,
    };
  }

  if (dbOpenState === 'open' && activeDb !== null) {
    return {
      backend: 'indexeddb',
      persistent: true,
      supported: true,
      available: true,
      availability: 'persistent',
      lastError: lastStorageError,
    };
  }

  return {
    backend: 'indexeddb',
    persistent: false,
    supported: true,
    available: false,
    availability: 'uninitialized',
    lastError: lastStorageError,
  };
}

function formatErrDetail(err: unknown): string {
  if (err instanceof Error) return err.message || err.name;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message?: unknown }).message);
  }
  return String(err ?? 'Unknown storage error');
}

function invalidateDbConnection(targetDb?: IDBDatabase | null, nextOpenState?: 'unopened' | 'failed'): void {
  if (!targetDb || activeDb === targetDb) {
    activeDb = null;
    dbPromise = null;
    if (nextOpenState) {
      dbOpenState = nextOpenState;
    } else if (dbOpenState === 'open') {
      dbOpenState = 'unopened';
    }
  }
}

function isInvalidStateError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
  return name === 'InvalidStateError';
}

function getSlotQueue(slotId: SaveSlotId): SlotQueue {
  let q = slotQueues.get(slotId);
  if (!q) {
    q = {
      tail: Promise.resolve(),
      pendingSave: null,
    };
    slotQueues.set(slotId, q);
  }
  return q;
}

function enqueueSlotOperation<T>(slotId: SaveSlotId, op: () => Promise<T>): Promise<T> {
  const queue = getSlotQueue(slotId);
  // Seal any pending coalesced save ahead of this operation so subsequent saves do not reorder before it.
  queue.pendingSave = null;
  const run = queue.tail.then(op);
  // Keep queue.tail resolved even on failure so subsequent slot operations are never blocked.
  queue.tail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function isValidSlotId(val: unknown): val is SaveSlotId {
  return val === 'slot-1' || val === 'slot-2' || val === 'slot-3';
}

function isValidPayloadShape(raw: unknown): raw is CompactSavePayload {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<CompactSavePayload>;
  if (typeof obj.schemaVersion !== 'number' || !Number.isFinite(obj.schemaVersion)) return false;
  if (!obj.currentSector || typeof obj.currentSector !== 'object') return false;
  if (typeof obj.currentSector.depth !== 'number' || !Number.isFinite(obj.currentSector.depth)) return false;
  if (typeof obj.currentSector.seed !== 'number' || !Number.isFinite(obj.currentSector.seed)) return false;
  return true;
}

function obliterateLegacyStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('starward-v2');
    window.localStorage.removeItem('starward-devtest-v1');
  } catch {
    // Ignore localStorage cleanup errors in restricted contexts
  }
}

export function openDatabase(): Promise<IDBDatabase | null> {
  const factory = getIndexedDbFactory();
  if (!factory) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  let shouldCache = true;
  const pending = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const req = factory.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES, { keyPath: 'slotId' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
        if (req.transaction) {
          req.transaction.onabort = () => {
            shouldCache = false;
            invalidateDbConnection(undefined, 'failed');
            const err = new StorageError('TRANSACTION_ABORTED', 'IndexedDB schema upgrade transaction aborted.', {
              cause: req.transaction?.error ?? req.error,
            });
            lastStorageError = err.message;
            reject(err);
          };
        }
      };

      req.onblocked = () => {
        shouldCache = false;
        invalidateDbConnection(undefined, 'failed');
        const err = new StorageError(
          'OPEN_BLOCKED',
          'IndexedDB upgrade is blocked by another open tab or connection.',
        );
        lastStorageError = err.message;
        reject(err);
      };

      req.onerror = () => {
        shouldCache = false;
        invalidateDbConnection(undefined, 'failed');
        const cause = req.error;
        const err = new StorageError(
          'OPEN_FAILED',
          `Failed to open IndexedDB (${formatErrDetail(cause)}).`,
          { cause },
        );
        lastStorageError = err.message;
        reject(err);
      };

      req.onsuccess = () => {
        const db = req.result;
        activeDb = db;
        dbOpenState = 'open';
        db.onclose = () => {
          shouldCache = false;
          invalidateDbConnection(db, 'unopened');
        };
        db.onversionchange = () => {
          shouldCache = false;
          try {
            db.close();
          } catch {
            // Ignore close errors during versionchange
          }
          invalidateDbConnection(db, 'unopened');
        };
        lastStorageError = null;
        resolve(db);
      };
    } catch (cause) {
      shouldCache = false;
      invalidateDbConnection(undefined, 'failed');
      const err = new StorageError(
        'OPEN_FAILED',
        `Failed to initialize IndexedDB (${formatErrDetail(cause)}).`,
        { cause },
      );
      lastStorageError = err.message;
      reject(err);
    }
  });

  dbPromise = shouldCache ? pending : null;
  return pending;
}

export function idbGet<T>(db: IDBDatabase, store: string, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let hasResult = false;
    let capturedResult: T | undefined;

    const finishResolve = (val: T | undefined) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const finishReject = (code: StorageErrorCode, message: string, cause: unknown) => {
      if (settled) return;
      settled = true;
      const err = new StorageError(code, message, { cause });
      lastStorageError = err.message;
      reject(err);
    };

    try {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);

      req.onerror = () => {
        const cause = req.error ?? tx.error;
        finishReject('READ_FAILED', `IndexedDB read failed for "${key}" (${formatErrDetail(cause)}).`, cause);
      };
      tx.onerror = () => {
        const cause = tx.error ?? req.error;
        finishReject('READ_FAILED', `IndexedDB read transaction failed for "${key}" (${formatErrDetail(cause)}).`, cause);
      };
      tx.onabort = () => {
        const cause = tx.error ?? req.error;
        finishReject(
          'TRANSACTION_ABORTED',
          `IndexedDB read transaction aborted for "${key}" (${formatErrDetail(cause)}).`,
          cause,
        );
      };
      req.onsuccess = () => {
        capturedResult = req.result as T | undefined;
        hasResult = true;
      };
      tx.oncomplete = () => {
        if (hasResult) {
          finishResolve(capturedResult);
        } else {
          finishReject(
            'READ_FAILED',
            `IndexedDB read transaction completed without request result for "${key}".`,
            tx.error,
          );
        }
      };
    } catch (cause) {
      if (isInvalidStateError(cause)) {
        invalidateDbConnection(db, 'unopened');
      }
      finishReject('READ_FAILED', `IndexedDB read threw for "${key}" (${formatErrDetail(cause)}).`, cause);
    }
  });
}

export function idbPut(db: IDBDatabase, store: string, value: unknown, key?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finishResolve = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const finishReject = (code: StorageErrorCode, message: string, cause: unknown) => {
      if (settled) return;
      settled = true;
      const err = new StorageError(code, message, { cause });
      lastStorageError = err.message;
      reject(err);
    };

    try {
      const tx = db.transaction(store, 'readwrite');
      const os = tx.objectStore(store);
      const req = key !== undefined ? os.put(value, key) : os.put(value);

      req.onerror = () => {
        const cause = req.error ?? tx.error;
        finishReject('WRITE_FAILED', `IndexedDB write request failed (${formatErrDetail(cause)}).`, cause);
      };
      tx.onerror = () => {
        const cause = tx.error ?? req.error;
        finishReject('WRITE_FAILED', `IndexedDB write transaction failed (${formatErrDetail(cause)}).`, cause);
      };
      tx.onabort = () => {
        const cause = tx.error ?? req.error;
        finishReject('TRANSACTION_ABORTED', `IndexedDB write transaction aborted (${formatErrDetail(cause)}).`, cause);
      };
      tx.oncomplete = () => {
        finishResolve();
      };
    } catch (cause) {
      if (isInvalidStateError(cause)) {
        invalidateDbConnection(db);
      }
      finishReject('WRITE_FAILED', `IndexedDB write threw (${formatErrDetail(cause)}).`, cause);
    }
  });
}

export function idbDelete(db: IDBDatabase, store: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finishResolve = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const finishReject = (code: StorageErrorCode, message: string, cause: unknown) => {
      if (settled) return;
      settled = true;
      const err = new StorageError(code, message, { cause });
      lastStorageError = err.message;
      reject(err);
    };

    try {
      const tx = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).delete(key);

      req.onerror = () => {
        const cause = req.error ?? tx.error;
        finishReject('DELETE_FAILED', `IndexedDB delete failed for "${key}" (${formatErrDetail(cause)}).`, cause);
      };
      tx.onerror = () => {
        const cause = tx.error ?? req.error;
        finishReject(
          'DELETE_FAILED',
          `IndexedDB delete transaction failed for "${key}" (${formatErrDetail(cause)}).`,
          cause,
        );
      };
      tx.onabort = () => {
        const cause = tx.error ?? req.error;
        finishReject(
          'TRANSACTION_ABORTED',
          `IndexedDB delete transaction aborted for "${key}" (${formatErrDetail(cause)}).`,
          cause,
        );
      };
      tx.oncomplete = () => {
        finishResolve();
      };
    } catch (cause) {
      if (isInvalidStateError(cause)) {
        invalidateDbConnection(db);
      }
      finishReject('DELETE_FAILED', `IndexedDB delete threw for "${key}" (${formatErrDetail(cause)}).`, cause);
    }
  });
}

async function performSaveWrite(payload: CompactSavePayload): Promise<SaveWriteResult> {
  const cloned = structuredClone(payload);
  const db = await openDatabase();
  if (!db) {
    memorySaves.set(cloned.slotId, cloned);
    return {
      slotId: cloned.slotId,
      backend: 'memory',
      persistent: false,
      savedAt: cloned.savedAt,
    };
  }

  try {
    await idbPut(db, STORE_SAVES, cloned);
  } catch (err) {
    if (err instanceof StorageError) {
      const wrapped = new StorageError(err.code, `Failed to save ${cloned.slotId}: ${err.message}`, {
        slotId: cloned.slotId,
        cause: err,
      });
      lastStorageError = wrapped.message;
      throw wrapped;
    }
    throw err;
  }

  lastStorageError = null;
  memorySaves.set(cloned.slotId, structuredClone(cloned));
  return {
    slotId: cloned.slotId,
    backend: 'indexeddb',
    persistent: true,
    savedAt: cloned.savedAt,
  };
}

async function performSlotDelete(slotId: SaveSlotId): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    memorySaves.delete(slotId);
    return;
  }

  try {
    await idbDelete(db, STORE_SAVES, slotId);
  } catch (err) {
    if (err instanceof StorageError) {
      const wrapped = new StorageError(err.code, `Failed to delete ${slotId}: ${err.message}`, {
        slotId,
        cause: err,
      });
      lastStorageError = wrapped.message;
      throw wrapped;
    }
    throw err;
  }

  lastStorageError = null;
  memorySaves.delete(slotId);
}

export async function getActiveSlotId(): Promise<SaveSlotId> {
  const db = await openDatabase();
  if (!db) return memoryActiveSlot;

  const val = await idbGet<unknown>(db, STORE_META, META_ACTIVE_SLOT);
  lastStorageError = null;
  if (isValidSlotId(val)) {
    memoryActiveSlot = val;
    return val;
  }
  return memoryActiveSlot;
}

export async function setActiveSlotId(slotId: SaveSlotId): Promise<SaveWriteResult> {
  const now = Date.now();
  const db = await openDatabase();
  if (!db) {
    memoryActiveSlot = slotId;
    return {
      slotId,
      backend: 'memory',
      persistent: false,
      savedAt: now,
    };
  }

  await idbPut(db, STORE_META, slotId, META_ACTIVE_SLOT);
  lastStorageError = null;
  memoryActiveSlot = slotId;
  return {
    slotId,
    backend: 'indexeddb',
    persistent: true,
    savedAt: now,
  };
}

export async function initAndLoadActiveState(now = Date.now()): Promise<GameState> {
  obliterateLegacyStorage();
  const activeSlot = await getActiveSlotId();
  return loadSlot(activeSlot, now);
}

export function loadSlot(slotId: SaveSlotId, now = Date.now()): Promise<GameState> {
  return enqueueSlotOperation(slotId, async () => {
    const db = await openDatabase();
    const rawFromStore = db ? await idbGet<unknown>(db, STORE_SAVES, slotId) : memorySaves.get(slotId);
    const rawPayload = rawFromStore === undefined ? undefined : structuredClone(rawFromStore);

    // Only create a fresh game when the slot is genuinely empty (`undefined`).
    // Write directly via performSaveWrite inside the same queued critical section to prevent deadlocking queue.tail.
    if (rawPayload === undefined) {
      const fresh = createFreshState(slotId, now);
      await performSaveWrite(dehydrateState(fresh, now));
      return fresh;
    }

    if (!isValidPayloadShape(rawPayload)) {
      const err = new StorageError(
        'CORRUPT_SAVE',
        `Save slot ${slotId} contains unreadable or malformed data. Existing data has been preserved.`,
        { slotId },
      );
      lastStorageError = err.message;
      throw err;
    }

    if (rawPayload.schemaVersion !== SCHEMA_VERSION) {
      const err = new StorageError(
        'INCOMPATIBLE_SCHEMA',
        `Save slot ${slotId} uses schema v${rawPayload.schemaVersion}, expected v${SCHEMA_VERSION}. Existing save has been preserved.`,
        { slotId, schemaVersion: rawPayload.schemaVersion },
      );
      lastStorageError = err.message;
      throw err;
    }

    let hydrated: GameState;
    try {
      hydrated = hydrateState(rawPayload, slotId, now);
    } catch (cause) {
      const err = new StorageError(
        'CORRUPT_SAVE',
        `Failed to hydrate save slot ${slotId} (${formatErrDetail(cause)}). Existing data has been preserved.`,
        { slotId, cause },
      );
      lastStorageError = err.message;
      throw err;
    }

    lastStorageError = null;
    memorySaves.set(slotId, structuredClone(rawPayload));
    return hydrated;
  });
}

export function saveSlot(
  state: GameState,
  now = Date.now(),
  targetSlotId: SaveSlotId = state.slotId,
): Promise<SaveWriteResult> {
  // Snapshot state synchronously before yielding so queued/coalesced writes never read stale or torn references.
  const payload = dehydrateState(state, now);
  payload.slotId = targetSlotId;
  const queue = getSlotQueue(targetSlotId);

  return new Promise<SaveWriteResult>((resolve, reject) => {
    if (queue.pendingSave) {
      queue.pendingSave.payload = payload;
      queue.pendingSave.waiters.push({ resolve, reject });
      return;
    }

    const batch: PendingSaveBatch = {
      payload,
      waiters: [{ resolve, reject }],
    };
    queue.pendingSave = batch;

    queue.tail = queue.tail.then(async () => {
      if (queue.pendingSave === batch) {
        queue.pendingSave = null;
      }
      try {
        const result = await performSaveWrite(batch.payload);
        for (const w of batch.waiters) w.resolve(result);
      } catch (err) {
        for (const w of batch.waiters) w.reject(err);
      }
    });
  });
}

export function deleteSlot(slotId: SaveSlotId): Promise<void> {
  return enqueueSlotOperation(slotId, () => performSlotDelete(slotId));
}

export async function listSaveSlots(): Promise<SaveSlotSummary[]> {
  return Promise.all(
    SAVE_SLOTS.map((slotId) =>
      enqueueSlotOperation(slotId, async (): Promise<SaveSlotSummary> => {
        const db = await openDatabase();
        const backend: StorageBackend = db ? 'indexeddb' : 'memory';
        const rawPayload = db ? await idbGet<unknown>(db, STORE_SAVES, slotId) : memorySaves.get(slotId);

        if (rawPayload === undefined) {
          return {
            slotId,
            exists: false,
            savedAt: 0,
            sectorDepth: 0,
            sectorName: 'Empty Slot',
            darkMatter: 0,
            crewCount: 0,
            status: 'empty',
            storageBackend: backend,
          };
        }

        if (!isValidPayloadShape(rawPayload)) {
          return {
            slotId,
            exists: true,
            savedAt: 0,
            sectorDepth: 0,
            sectorName: 'Corrupted Save Data',
            darkMatter: 0,
            crewCount: 0,
            status: 'corrupt',
            errorMessage: 'Unreadable save payload.',
            storageBackend: backend,
          };
        }

        if (rawPayload.schemaVersion !== SCHEMA_VERSION) {
          return {
            slotId,
            exists: true,
            savedAt: rawPayload.savedAt || 0,
            sectorDepth: rawPayload.currentSector.depth,
            sectorName: `Incompatible Schema (v${rawPayload.schemaVersion})`,
            darkMatter: rawPayload.darkMatter || 0,
            crewCount: Array.isArray(rawPayload.crew) ? rawPayload.crew.length : 0,
            status: 'incompatible',
            schemaVersion: rawPayload.schemaVersion,
            errorMessage: `Requires schema v${SCHEMA_VERSION} (found v${rawPayload.schemaVersion}).`,
            storageBackend: backend,
          };
        }

        try {
          const sec = hydrateSector(rawPayload.currentSector);
          const revealedNodes = sec.nodes.filter((n) => n.revealed);
          const knownSystemsCount = revealedNodes.length;
          const chartedSystemsCount = sec.nodes.filter((n) => n.charted).length;
          const totalSystemsCount = sec.nodes.length;
          const curNode =
            typeof rawPayload.currentNodeId === 'number'
              ? sec.nodes.find((n) => n.id === rawPayload.currentNodeId)
              : sec.nodes[0];
          const currentSystemName = curNode && curNode.revealed ? curNode.name : 'Helios Anchor';
          const hideBasinName = sec.depth === 1 && knownSystemsCount <= 1;
          return {
            slotId,
            exists: true,
            savedAt: rawPayload.savedAt || 0,
            sectorDepth: rawPayload.currentSector.depth,
            sectorName: hideBasinName ? currentSystemName : sec.name,
            currentSystemName,
            knownSystemsCount,
            chartedSystemsCount,
            totalSystemsCount,
            darkMatter: rawPayload.darkMatter || 0,
            crewCount: Array.isArray(rawPayload.crew) ? rawPayload.crew.length : 0,
            status: 'valid',
            schemaVersion: rawPayload.schemaVersion,
            storageBackend: backend,
          };
        } catch (cause) {
          return {
            slotId,
            exists: true,
            savedAt: rawPayload.savedAt || 0,
            sectorDepth: rawPayload.currentSector.depth || 0,
            sectorName: 'Corrupted Save Data',
            darkMatter: rawPayload.darkMatter || 0,
            crewCount: Array.isArray(rawPayload.crew) ? rawPayload.crew.length : 0,
            status: 'corrupt',
            errorMessage: formatErrDetail(cause),
            storageBackend: backend,
          };
        }
      }),
    ),
  );
}

export function __resetStorageForTests(): void {
  if (activeDb) {
    try {
      activeDb.close();
    } catch {
      // Ignore close errors in test teardown
    }
  }
  activeDb = null;
  dbPromise = null;
  dbOpenState = 'unopened';
  memorySaves.clear();
  memoryActiveSlot = 'slot-1';
  lastStorageError = null;
  slotQueues.clear();
}
