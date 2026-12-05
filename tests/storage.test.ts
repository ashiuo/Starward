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
  blockOpen?: boolean;
  failReadKeys?: Map<string, 'req-error' | 'tx-abort'>;
  failWriteOnCompleteAbort?: boolean;
  failWriteRequest?: boolean;
  failDeleteAbort?: boolean;
  writeDelayMs?: number;
  writeDelayBySlot?: Map<string, number>;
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
  writeLog: Array<{ slotId: string; credits: number }> = [];
  opts: MockStoreOptions = {};

  createFactory(): IDBFactory {
    const env = this;
    return {
      open(_name: string, _version?: number): IDBOpenDBRequest {
        env.openCount++;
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
          queueMicrotask(() => {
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
            tx.oncomplete?.(new Event('complete'));
          });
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

          const delay = this.env.opts.writeDelayBySlot?.get(recordKey) ?? this.env.opts.writeDelayMs ?? 0;
          setTimeout(() => {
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
              }
              tx.oncomplete?.(new Event('complete'));
            } finally {
              this.env.activeWrites--;
              this.env.activeWritesBySlot.set(recordKey, (this.env.activeWritesBySlot.get(recordKey) ?? 1) - 1);
            }
          }, delay);

          return req as unknown as IDBRequest;
        },
        delete: (key: string) => {
          const req = {
            result: undefined as unknown,
            error: null as DOMException | null,
            onsuccess: null as ((ev: Event) => void) | null,
            onerror: null as ((ev: Event) => void) | null,
          };
          queueMicrotask(() => {
            if (this.env.opts.failDeleteAbort) {
              const e = new Error('Delete transaction aborted');
              e.name = 'AbortError';
              tx.error = e as unknown as DOMException;
              tx.onabort?.(new Event('abort'));
              return;
            }
            storeMap.delete(key);
            req.onsuccess?.(new Event('success'));
            tx.oncomplete?.(new Event('complete'));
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
  env.opts.writeDelayBySlot = new Map([
    ['slot-1', 50],
    ['slot-2', 5],
  ]);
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
  // Yield slightly so p1 enters its async IDB write while overlapping p2/p3 + slot-2 arrive.
  await new Promise((r) => setTimeout(r, 10));
  const p2 = saveSlot(s1b, 50_010).then(() => completionOrder.push('s1b'));
  const p3 = saveSlot(s1c, 50_020).then(() => completionOrder.push('s1c'));
  const pOtherSlot = saveSlot(s2, 50_005).then(() => completionOrder.push('s2'));

  await Promise.all([p1, p2, p3, pOtherSlot]);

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
