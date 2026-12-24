/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFreshState, SCHEMA_VERSION } from '../src/scripts/state';
import {
  __resetStorageForTests,
  deleteSlot,
  getActiveSlotId,
  getStorageStatus,
  idbDelete,
  idbGet,
  idbPut,
  listSaveSlots,
  loadSlot,
  openDatabase,
  saveSlot,
  setActiveSlotId,
  StorageError,
} from '../src/scripts/storage';

interface MockStoreOptions {
  failOpen?: Error | null;
  throwSyncOpen?: Error | null;
  blockOpen?: boolean;
  failReadKeys?: Map<string, 'req-error' | 'tx-abort' | 'post-success-abort'>;
  readDelayBySlot?: Map<string, number>;
  failWriteOnCompleteAbort?: boolean;
  failWriteRequest?: boolean;
  failDeleteAbort?: boolean;
  writeDelayMs?: number;
  writeDelayBySlot?: Map<string, number>;
  holdWrite?: (slotId: string, complete: () => void) => void;
  throwInvalidStateOnTx?: boolean;
}

class FakeIndexedDbEnvironment {
  readonly stores = {
    saves: new Map<string, unknown>(),
    meta: new Map<string, unknown>(),
  };
  openCount = 0;
  lastDb: FakeIDBDatabase | null = null;
  activeWrites = 0;
  maxConcurrentWrites = 0;
  readonly activeWritesBySlot = new Map<string, number>();
  readonly maxConcurrentWritesBySlot = new Map<string, number>();
  readonly activeTxBySlot = new Map<string, number>();
  readonly maxConcurrentTxBySlot = new Map<string, number>();
  writeLog: Array<{ slotId: string; credits: number }> = [];
  opLog: string[] = [];
  opts: MockStoreOptions = {};

  beginSlotTx(slotKey: string): void {
    const cur = (this.activeTxBySlot.get(slotKey) ?? 0) + 1;
    this.activeTxBySlot.set(slotKey, cur);
    this.maxConcurrentTxBySlot.set(slotKey, Math.max(this.maxConcurrentTxBySlot.get(slotKey) ?? 0, cur));
  }

  endSlotTx(slotKey: string): void {
    this.activeTxBySlot.set(slotKey, Math.max(0, (this.activeTxBySlot.get(slotKey) ?? 1) - 1));
  }

  createFactory(): IDBFactory {
    const env = this;
    return {
      open(_name: string, _version?: number): IDBOpenDBRequest {
        env.openCount++;
        if (env.opts.throwSyncOpen) {
          throw env.opts.throwSyncOpen;
        }
        const req = {
          result: undefined as unknown as IDBDatabase,
          error: null as DOMException | null,
          transaction: null as IDBTransaction | null,
          onupgradeneeded: null as ((ev: Event) => void) | null,
          onsuccess: null as ((ev: Event) => void) | null,
          onerror: null as ((ev: Event) => void) | null,
          onblocked: null as ((ev: Event) => void) | null,
        };

        queueMicrotask(() => {
          if (env.opts.blockOpen) {
            req.onblocked?.(new Event('blocked'));
            return;
          }
          if (env.opts.failOpen) {
            req.error = env.opts.failOpen as unknown as DOMException;
            req.onerror?.(new Event('error'));
            return;
          }
          const db = new FakeIDBDatabase(env);
          env.lastDb = db;
          req.result = db as unknown as IDBDatabase;
          req.onupgradeneeded?.(new Event('upgradeneeded'));
          req.onsuccess?.(new Event('success'));
        });

        return req as unknown as IDBOpenDBRequest;
      },
    } as unknown as IDBFactory;
  }
}

class FakeIDBDatabase {
  readonly objectStoreNames = {
    contains: (name: string) => name === 'saves' || name === 'meta',
  };
  onclose: ((ev: Event) => void) | null = null;
  onversionchange: ((ev: IDBVersionChangeEvent) => void) | null = null;
  closed = false;

  constructor(private readonly env: FakeIndexedDbEnvironment) {}

  close(): void {
    this.closed = true;
  }

  createObjectStore(): IDBObjectStore {
    return {} as IDBObjectStore;
  }

  transaction(storeName: string, _mode: IDBTransactionMode): IDBTransaction {
    if (this.closed || this.env.opts.throwInvalidStateOnTx) {
      const err = new Error('The database connection is closing.');
      err.name = 'InvalidStateError';
      throw err;
    }

    const storeMap = storeName === 'meta' ? this.env.stores.meta : this.env.stores.saves;
    const tx = {
      error: null as DOMException | null,
      oncomplete: null as ((ev: Event) => void) | null,
      onerror: null as ((ev: Event) => void) | null,
      onabort: null as ((ev: Event) => void) | null,
      objectStore: () => ({
        get: (key: string) => {
          const req = {
            result: undefined as unknown,
            error: null as DOMException | null,
            onsuccess: null as ((ev: Event) => void) | null,
            onerror: null as ((ev: Event) => void) | null,
          };
          if (storeName === 'saves') {
            this.env.beginSlotTx(key);
            this.env.opLog.push(`read-start:${key}`);
          }
          const delay = storeName === 'saves' ? (this.env.opts.readDelayBySlot?.get(key) ?? 0) : 0;
          const finishGet = () => {
            try {
              const failMode = this.env.opts.failReadKeys?.get(key);
              if (failMode === 'req-error') {
                const e = new Error('Simulated read request error');
                req.error = e as unknown as DOMException;
                tx.error = e as unknown as DOMException;
                req.onerror?.(new Event('error'));
                return;
              }
              if (failMode === 'tx-abort') {
                const e = new Error('Simulated read abort');
                tx.error = e as unknown as DOMException;
                tx.onabort?.(new Event('abort'));
                return;
              }
              const val = storeMap.get(key);
              req.result = val === undefined ? undefined : structuredClone(val);
              req.onsuccess?.(new Event('success'));
              if (failMode === 'post-success-abort') {
                const e = new Error('Read transaction aborted after request success');
                e.name = 'AbortError';
                tx.error = e as unknown as DOMException;
                tx.onabort?.(new Event('abort'));
                return;
              }
              if (storeName === 'saves') {
                this.env.opLog.push(`read-end:${key}`);
              }
              tx.oncomplete?.(new Event('complete'));
            } finally {
              if (storeName === 'saves') {
                this.env.endSlotTx(key);
              }
            }
          };

          if (delay > 0) setTimeout(finishGet, delay);
          else queueMicrotask(finishGet);
          return req as unknown as IDBRequest;
        },
        put: (value: unknown, explicitKey?: string) => {
          const req = {
            result: undefined as unknown,
            error: null as DOMException | null,
            onsuccess: null as ((ev: Event) => void) | null,
            onerror: null as ((ev: Event) => void) | null,
          };
          const recordKey = explicitKey ?? String((value as { slotId?: string }).slotId ?? '');
          const snapshot = structuredClone(value);
          this.env.activeWrites++;
          this.env.maxConcurrentWrites = Math.max(this.env.maxConcurrentWrites, this.env.activeWrites);
          const slotActive = (this.env.activeWritesBySlot.get(recordKey) ?? 0) + 1;
          this.env.activeWritesBySlot.set(recordKey, slotActive);
          this.env.maxConcurrentWritesBySlot.set(
            recordKey,
            Math.max(this.env.maxConcurrentWritesBySlot.get(recordKey) ?? 0, slotActive),
          );
          if (storeName === 'saves') {
            this.env.beginSlotTx(recordKey);
            this.env.opLog.push(`write-start:${recordKey}`);
          }

          const delay = this.env.opts.writeDelayBySlot?.get(recordKey) ?? this.env.opts.writeDelayMs ?? 0;
          const completeWrite = () => {
            try {
              if (this.env.opts.failWriteRequest) {
                const e = new Error('Simulated quota exceeded');
                e.name = 'QuotaExceededError';
                req.error = e as unknown as DOMException;
                tx.error = e as unknown as DOMException;
                req.onerror?.(new Event('error'));
                return;
              }

              // Fire req.onsuccess BEFORE transaction completion to test that idbPut waits for tx.oncomplete.
              req.onsuccess?.(new Event('success'));

              if (this.env.opts.failWriteOnCompleteAbort) {
                const e = new Error('Transaction aborted before commit');
                e.name = 'AbortError';
                tx.error = e as unknown as DOMException;
                tx.onabort?.(new Event('abort'));
                return;
              }

              storeMap.set(recordKey, snapshot);
              if (storeName === 'saves' && snapshot && typeof snapshot === 'object' && 'credits' in snapshot) {
                this.env.writeLog.push({
                  slotId: recordKey,
                  credits: Number((snapshot as { credits?: number }).credits ?? 0),
                });
                this.env.opLog.push(`write-end:${recordKey}`);
              }
              tx.oncomplete?.(new Event('complete'));
            } finally {
              this.env.activeWrites--;
              this.env.activeWritesBySlot.set(recordKey, (this.env.activeWritesBySlot.get(recordKey) ?? 1) - 1);
              if (storeName === 'saves') {
                this.env.endSlotTx(recordKey);
              }
            }
          };
          if (this.env.opts.holdWrite) this.env.opts.holdWrite(recordKey, completeWrite);
          else setTimeout(completeWrite, delay);

          return req as unknown as IDBRequest;
        },
        delete: (key: string) => {
          const req = {
            result: undefined as unknown,
            error: null as DOMException | null,
            onsuccess: null as ((ev: Event) => void) | null,
            onerror: null as ((ev: Event) => void) | null,
          };
          if (storeName === 'saves') {
            this.env.beginSlotTx(key);
            this.env.opLog.push(`delete-start:${key}`);
          }
          queueMicrotask(() => {
            try {
              if (this.env.opts.failDeleteAbort) {
                const e = new Error('Delete transaction aborted');
                e.name = 'AbortError';
                tx.error = e as unknown as DOMException;
                tx.onabort?.(new Event('abort'));
                return;
              }
              storeMap.delete(key);
              if (storeName === 'saves') {
                this.env.opLog.push(`delete-end:${key}`);
              }
              req.onsuccess?.(new Event('success'));
              tx.oncomplete?.(new Event('complete'));
            } finally {
              if (storeName === 'saves') {
                this.env.endSlotTx(key);
              }
            }
          });
          return req as unknown as IDBRequest;
        },
      }),
    };

    return tx as unknown as IDBTransaction;
  }
}

function installFakeIdb(env: FakeIndexedDbEnvironment | null): void {
  __resetStorageForTests();
  if (env) {
    (globalThis as { indexedDB?: IDBFactory }).indexedDB = env.createFactory();
  } else {
    delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
  }
}

test('memory fallback is clearly marked volatile when IndexedDB is unavailable', async () => {
  installFakeIdb(null);
  const status = getStorageStatus();
  assert.equal(status.backend, 'memory');
  assert.equal(status.persistent, false);

  const loaded = await loadSlot('slot-1', 1000);
  assert.equal(loaded.slotId, 'slot-1');
  loaded.credits = 777;
  const res = await saveSlot(loaded, 2000);
  assert.equal(res.backend, 'memory');
  assert.equal(res.persistent, false);

  const slots = await listSaveSlots();
  assert.equal(slots[0].exists, true);
  assert.equal(slots[0].storageBackend, 'memory');
  assert.equal(slots[1].status, 'empty');
});

test('empty-slot initialization creates and persists fresh state without affecting empty peer slots', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  const state = await loadSlot('slot-1', 10_000);
  assert.equal(state.slotId, 'slot-1');
  assert.equal(state.schemaVersion, SCHEMA_VERSION);
  assert.ok(env.stores.saves.has('slot-1'));
  assert.equal(env.stores.saves.has('slot-2'), false);

  const slots = await listSaveSlots();
  assert.equal(slots[0].status, 'valid');
  assert.equal(slots[0].exists, true);
  assert.equal(slots[0].storageBackend, 'indexeddb');
  assert.equal(slots[1].status, 'empty');
  assert.equal(slots[1].exists, false);
  assert.equal(slots[2].status, 'empty');
});

test('successful save and load preserves game data across database reconnection', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  const s1 = createFreshState('slot-2', 20_000);
  s1.credits = 4321;
  s1.data = 88;
  s1.cargo.ferronium = 9;

  const saveRes = await saveSlot(s1, 21_000);
  assert.equal(saveRes.persistent, true);
  assert.equal(saveRes.backend, 'indexeddb');

  // Drop in-memory connection cache without touching backing IndexedDB store
  env.lastDb?.onclose?.(new Event('close'));
  const reloaded = await loadSlot('slot-2', 22_000);
  assert.equal(reloaded.credits, 4321);
  assert.equal(reloaded.data, 88);
  assert.equal(reloaded.cargo.ferronium, 9);
});

test('failed reads and open errors propagate StorageError and never create a fresh game', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  // Seed a real synthetic save in slot-1
  const existing = createFreshState('slot-1', 30_000);
  existing.credits = 9999;
  await saveSlot(existing, 30_000);

  // Case A: openDatabase failure rejects rather than resolving null
  env.lastDb?.onclose?.(new Event('close'));
  env.opts.failOpen = new Error('IndexedDB permission denied');
  await assert.rejects(() => openDatabase(), (err: unknown) => err instanceof StorageError && err.code === 'OPEN_FAILED');
  await assert.rejects(() => loadSlot('slot-1', 31_000), (err: unknown) => err instanceof StorageError);
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 9999);

  // Case B: blocked upgrade rejects cleanly and clears cached promise so later open succeeds
  env.opts.failOpen = null;
  env.opts.blockOpen = true;
  await assert.rejects(() => openDatabase(), (err: unknown) => err instanceof StorageError && err.code === 'OPEN_BLOCKED');

  // Case C: read error on slot-1 does NOT create a fresh game or overwrite existing data
  env.opts.blockOpen = false;
  env.opts.failReadKeys = new Map([['slot-1', 'req-error']]);
  await assert.rejects(() => loadSlot('slot-1', 32_000), (err: unknown) => err instanceof StorageError && err.code === 'READ_FAILED');
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 9999);

  // Case D: listSaveSlots propagates read failure instead of classifying slot as empty
  await assert.rejects(() => listSaveSlots(), (err: unknown) => err instanceof StorageError);

  // Case E: idbGet transaction abort rejects cleanly
  const db = await openDatabase();
  assert.ok(db);
  env.opts.failReadKeys = new Map([['slot-1', 'tx-abort']]);
  await assert.rejects(() => idbGet(db, 'saves', 'slot-1'), (err: unknown) => err instanceof StorageError && err.code === 'TRANSACTION_ABORTED');
});

test('failed writes reject only on error/abort, wait for tx.oncomplete, and preserve prior save data', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  const original = createFreshState('slot-1', 40_000);
  original.credits = 1500;
  await saveSlot(original, 40_000);

  // Case A: transaction aborts AFTER req.onsuccess -> idbPut and saveSlot MUST reject
  env.opts.failWriteOnCompleteAbort = true;
  const updated = { ...original, credits: 8888 };
  await assert.rejects(
    () => saveSlot(updated, 41_000),
    (err: unknown) => err instanceof StorageError && err.code === 'TRANSACTION_ABORTED',
  );
  // Prior saved data must remain untouched
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 1500);

  // Case B: request write error
  env.opts.failWriteOnCompleteAbort = false;
  env.opts.failWriteRequest = true;
  await assert.rejects(
    () => saveSlot(updated, 42_000),
    (err: unknown) => err instanceof StorageError && err.code === 'WRITE_FAILED',
  );
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 1500);

  // Case C: direct idbPut waits for tx.oncomplete and idbDelete rejects on abort
  env.opts.failWriteRequest = false;
  const db = await openDatabase();
  assert.ok(db);
  await idbPut(db, 'meta', 'slot-2', 'activeSlot');
  assert.equal(env.stores.meta.get('activeSlot'), 'slot-2');

  env.opts.failDeleteAbort = true;
  await assert.rejects(
    () => idbDelete(db, 'saves', 'slot-1'),
    (err: unknown) => err instanceof StorageError && err.code === 'TRANSACTION_ABORTED',
  );
  await assert.rejects(() => deleteSlot('slot-1'), (err: unknown) => err instanceof StorageError);
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 1500);
});

test('connection recovers automatically after close, versionchange, or InvalidStateError', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  const db1 = await openDatabase();
  assert.ok(db1);
  const opensAfterFirst = env.openCount;

  // Simulate versionchange from another tab
  env.lastDb?.onversionchange?.(new Event('versionchange') as IDBVersionChangeEvent);
  const db2 = await openDatabase();
  assert.ok(db2);
  assert.equal(env.openCount, opensAfterFirst + 1);

  // Simulate sudden InvalidStateError on transaction call
  env.opts.throwInvalidStateOnTx = true;
  await assert.rejects(() => idbGet(db2, 'saves', 'slot-1'), (err: unknown) => err instanceof StorageError);

  env.opts.throwInvalidStateOnTx = false;
  const db3 = await openDatabase();
  assert.ok(db3);
  assert.equal(env.openCount, opensAfterFirst + 2);
});

test('overlapping saveSlot calls serialize per slot, preserve newest state, and do not block other slots', async () => {
  const env = new FakeIndexedDbEnvironment();
  let releaseFirstWrite: (() => void) | undefined;
  let notifyStarted!: () => void;
  const firstWriteStarted = new Promise<void>(resolve => { notifyStarted = resolve; });
  env.opts.holdWrite = (slot, complete) => {
    if (slot === 'slot-1' && !releaseFirstWrite) {
      releaseFirstWrite = complete;
      notifyStarted();
    } else queueMicrotask(complete);
  };
  installFakeIdb(env);

  const s1a = createFreshState('slot-1', 50_000);
  s1a.credits = 101;
  const s1b = createFreshState('slot-1', 50_010);
  s1b.credits = 202;
  const s1c = createFreshState('slot-1', 50_020);
  s1c.credits = 303;

  const s2 = createFreshState('slot-2', 50_005);
  s2.credits = 909;

  const completionOrder: string[] = [];
  const p1 = saveSlot(s1a, 50_000).then(() => completionOrder.push('s1a'));
  await firstWriteStarted;
  const p2 = saveSlot(s1b, 50_010).then(() => completionOrder.push('s1b'));
  const p3 = saveSlot(s1c, 50_020).then(() => completionOrder.push('s1c'));
  const pOtherSlot = saveSlot(s2, 50_005).then(() => completionOrder.push('s2'));

  let timeout: ReturnType<typeof setTimeout> | undefined;
  const otherFinished = await Promise.race([
    pOtherSlot.then(() => true),
    new Promise<boolean>(resolve => { timeout = setTimeout(() => resolve(false), 2000); }),
  ]);
  clearTimeout(timeout);
  releaseFirstWrite!();
  await Promise.all([p1, p2, p3, pOtherSlot]);
  assert.equal(otherFinished, true, 'slot-2 must finish while slot-1 is held');

  assert.equal(env.maxConcurrentWritesBySlot.get('slot-1'), 1, 'slot-1 must never run concurrent IDB writes');
  assert.equal(completionOrder[0], 's2', 'slot-2 fast write must finish without waiting for slow slot-1 writes');

  // Verify slot-1 wrote initial in-flight 101 then coalesced 202->303 cleanly ending at newest 303
  const slot1Writes = env.writeLog.filter((w) => w.slotId === 'slot-1').map((w) => w.credits);
  assert.deepEqual(slot1Writes, [101, 303]);
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 303);
  assert.equal((env.stores.saves.get('slot-2') as { credits: number }).credits, 909);
});

test('saveSlot does not alter which slot is selected as active', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  await setActiveSlotId('slot-2');
  assert.equal(await getActiveSlotId(), 'slot-2');

  const s1 = createFreshState('slot-1', 60_000);
  s1.credits = 555;
  await saveSlot(s1, 60_000);

  // Active slot must remain slot-2
  assert.equal(await getActiveSlotId(), 'slot-2');
  assert.equal(env.stores.meta.get('activeSlot'), 'slot-2');
});

test('incompatible save versions and corrupt records are preserved and never classified as empty', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  const legacyV2 = {
    schemaVersion: SCHEMA_VERSION - 1,
    slotId: 'slot-2',
    savedAt: 70_000,
    darkMatter: 42,
    crew: [{ id: 'c1', name: 'Ayla' }],
    currentSector: { depth: 4, seed: 123456, nodeDeltas: {} },
  };
  env.stores.saves.set('slot-2', legacyV2);
  env.stores.saves.set('slot-3', { schemaVersion: SCHEMA_VERSION, slotId: 'slot-3', corrupted: true });

  await assert.rejects(
    () => loadSlot('slot-2', 71_000),
    (err: unknown) => err instanceof StorageError && err.code === 'INCOMPATIBLE_SCHEMA',
  );
  // Original v2 save remains completely untouched in IndexedDB
  assert.deepEqual(env.stores.saves.get('slot-2'), legacyV2);

  await assert.rejects(
    () => loadSlot('slot-3', 71_000),
    (err: unknown) => err instanceof StorageError && err.code === 'CORRUPT_SAVE',
  );
  assert.deepEqual(env.stores.saves.get('slot-3'), { schemaVersion: SCHEMA_VERSION, slotId: 'slot-3', corrupted: true });

  const summaries = await listSaveSlots();
  assert.equal(summaries[1].slotId, 'slot-2');
  assert.equal(summaries[1].exists, true);
  assert.equal(summaries[1].status, 'incompatible');
  assert.equal(summaries[1].schemaVersion, SCHEMA_VERSION - 1);

  assert.equal(summaries[2].slotId, 'slot-3');
  assert.equal(summaries[2].exists, true);
  assert.equal(summaries[2].status, 'corrupt');
});

test('idbGet rejects with StorageError if transaction aborts after request succeeds', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  const seed = createFreshState('slot-1', 80_000);
  seed.credits = 2468;
  await saveSlot(seed, 80_000);

  const db = await openDatabase();
  assert.ok(db);

  env.opts.failReadKeys = new Map([['slot-1', 'post-success-abort']]);
  await assert.rejects(
    () => idbGet(db, 'saves', 'slot-1'),
    (err: unknown) => err instanceof StorageError && err.code === 'TRANSACTION_ABORTED',
  );
  await assert.rejects(
    () => loadSlot('slot-1', 81_000),
    (err: unknown) => err instanceof StorageError && err.code === 'TRANSACTION_ABORTED',
  );
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 2468);
});

test('slot reads, writes, and deletes serialize per slot, stay independent across slots, and empty-slot init does not deadlock', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  // 1. Read requested while a save is pending -> read must wait and observe the saved credits
  const base = createFreshState('slot-1', 90_000);
  base.credits = 100;
  await saveSlot(base, 90_000);

  env.opts.writeDelayBySlot = new Map([['slot-1', 40]]);
  const updated = createFreshState('slot-1', 90_100);
  updated.credits = 450;

  const pSaveThenRead = saveSlot(updated, 90_100);
  const pQueuedRead = loadSlot('slot-1', 90_200);
  const [, readAfterSave] = await Promise.all([pSaveThenRead, pQueuedRead]);
  assert.equal(readAfterSave.credits, 450);
  assert.equal(env.maxConcurrentTxBySlot.get('slot-1'), 1);

  // 2. Save requested while a read is pending + independent slot-2 save during slow slot-1 read
  env.opLog.length = 0;
  env.maxConcurrentTxBySlot.clear();
  env.opts.readDelayBySlot = new Map([['slot-1', 45]]);
  env.opts.writeDelayBySlot = new Map([['slot-2', 5]]);

  const pSlowRead = loadSlot('slot-1', 91_000);
  await new Promise((r) => setTimeout(r, 8)); // Let read enter IDB transaction
  const s1AfterRead = createFreshState('slot-1', 91_050);
  s1AfterRead.credits = 777;
  const s2Fast = createFreshState('slot-2', 91_060);
  s2Fast.credits = 888;

  const completion: string[] = [];
  const pSaveAfterRead = saveSlot(s1AfterRead, 91_050).then(() => completion.push('save-slot-1'));
  const pFastSlot2 = saveSlot(s2Fast, 91_060).then(() => completion.push('save-slot-2'));
  const pSlowReadMarked = pSlowRead.then((st) => {
    completion.push('read-slot-1');
    return st;
  });

  const [loadedBeforeSave] = await Promise.all([pSlowReadMarked, pSaveAfterRead, pFastSlot2]);
  assert.equal(loadedBeforeSave.credits, 450, 'read-in-flight should see value prior to queued save');
  assert.equal((env.stores.saves.get('slot-1') as { credits: number }).credits, 777);
  assert.equal(env.maxConcurrentTxBySlot.get('slot-1'), 1, 'slot-1 read and write must never overlap');
  assert.equal(completion[0], 'save-slot-2', 'slot-2 must remain independent of slow slot-1 read');

  // 3. Delete requested while a read is pending -> read completes before delete removes it
  env.maxConcurrentTxBySlot.clear();
  const pReadBeforeDelete = loadSlot('slot-1', 92_000);
  await new Promise((r) => setTimeout(r, 8));
  const pQueuedDelete = deleteSlot('slot-1');

  const [readResult] = await Promise.all([pReadBeforeDelete, pQueuedDelete]);
  assert.equal(readResult.credits, 777);
  assert.equal(env.stores.saves.has('slot-1'), false);
  assert.equal(env.maxConcurrentTxBySlot.get('slot-1'), 1, 'slot-1 read and delete must never overlap');

  // 4. Empty-slot initialization completes without deadlock and keeps subsequent queued saves ordered
  env.opts.readDelayBySlot = new Map([['slot-3', 30]]);
  env.opts.writeDelayBySlot = new Map([['slot-3', 10]]);
  const pInitEmpty = loadSlot('slot-3', 93_000);
  const s3Queued = createFreshState('slot-3', 93_050);
  s3Queued.credits = 1234;
  const pSaveAfterInit = saveSlot(s3Queued, 93_050);
  const [initializedEmpty] = await Promise.all([pInitEmpty, pSaveAfterInit]);
  assert.equal(initializedEmpty.slotId, 'slot-3');
  assert.equal((env.stores.saves.get('slot-3') as { credits: number }).credits, 1234);

  // 5. Queue failures do not permanently block subsequent operations on the same slot
  env.opts.readDelayBySlot = undefined;
  env.opts.writeDelayBySlot = undefined;
  env.opts.failReadKeys = new Map([['slot-3', 'tx-abort']]);
  await assert.rejects(() => loadSlot('slot-3', 94_000), (err: unknown) => err instanceof StorageError);
  env.opts.failReadKeys.clear();
  const recovered = await loadSlot('slot-3', 94_100);
  assert.equal(recovered.credits, 1234);
});

test('getStorageStatus distinguishes unsupported IndexedDB, open failure, and active persistence without silently switching to memory', async () => {
  // 1. Unsupported environment
  installFakeIdb(null);
  const unsupported = getStorageStatus();
  assert.equal(unsupported.backend, 'memory');
  assert.equal(unsupported.persistent, false);
  assert.equal(unsupported.supported, false);
  assert.equal(unsupported.availability, 'volatile-memory');

  // 2. Supported environment before opening
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);
  const beforeOpen = getStorageStatus();
  assert.equal(beforeOpen.backend, 'indexeddb');
  assert.equal(beforeOpen.persistent, false);
  assert.equal(beforeOpen.supported, true);
  assert.equal(beforeOpen.availability, 'uninitialized');

  // 3. IndexedDB open failure -> stays 'indexeddb', reports persistent=false and availability='open-failed'
  env.opts.failOpen = new Error('Storage disabled by policy');
  await assert.rejects(() => openDatabase(), (err: unknown) => err instanceof StorageError && err.code === 'OPEN_FAILED');
  const failedStatus = getStorageStatus();
  assert.equal(failedStatus.backend, 'indexeddb');
  assert.equal(failedStatus.persistent, false);
  assert.equal(failedStatus.supported, true);
  assert.equal(failedStatus.available, false);
  assert.equal(failedStatus.availability, 'open-failed');
  assert.ok(failedStatus.lastError && failedStatus.lastError.includes('Storage disabled by policy'));

  // 4. Subsequent successful open -> transitions to persistent=true
  env.opts.failOpen = null;
  await openDatabase();
  const readyStatus = getStorageStatus();
  assert.equal(readyStatus.backend, 'indexeddb');
  assert.equal(readyStatus.persistent, true);
  assert.equal(readyStatus.available, true);
  assert.equal(readyStatus.availability, 'persistent');
  assert.equal(readyStatus.lastError, null);
});

test('openDatabase clears dbPromise when factory.open() throws synchronously and recovers on retry', async () => {
  const env = new FakeIndexedDbEnvironment();
  installFakeIdb(env);

  const syncErr = new Error('Simulated synchronous SecurityError');
  syncErr.name = 'SecurityError';
  env.opts.throwSyncOpen = syncErr;

  await assert.rejects(
    () => openDatabase(),
    (err: unknown) => err instanceof StorageError && err.code === 'OPEN_FAILED' && err.cause === syncErr,
  );
  assert.equal(env.openCount, 1);

  const failedStatus = getStorageStatus();
  assert.equal(failedStatus.persistent, false);
  assert.equal(failedStatus.availability, 'open-failed');

  // Next call must invoke factory.open() again rather than returning a cached rejected promise
  env.opts.throwSyncOpen = null;
  const db = await openDatabase();
  assert.ok(db);
  assert.equal(env.openCount, 2);
  const readyStatus = getStorageStatus();
  assert.equal(readyStatus.persistent, true);
  assert.equal(readyStatus.availability, 'persistent');
});

