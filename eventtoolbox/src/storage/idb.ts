/**
 * Tiny promise wrapper around IndexedDB with an in-memory fallback when
 * IndexedDB is unavailable (some private browsing modes, SSR, tests).
 * Database versions are migrated in `onupgradeneeded`; record-level schema
 * changes are handled in migrations.ts.
 */
export const DB_NAME = 'eventtoolbox';
export const DB_VERSION = 1;
export const STORES = ['projects', 'documents', 'templates', 'downloads'] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memory = new Map<StoreName, Map<string, unknown>>();
let usingFallback = false;

export function storageMode(): 'indexeddb' | 'memory' {
  return usingFallback ? 'memory' : 'indexeddb';
}

function open(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        usingFallback = true;
        return resolve(null);
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        // v1: initial stores. Add future versions as `if (event.oldVersion < 2) {...}`.
        for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        usingFallback = true;
        resolve(null);
      };
      req.onblocked = () => {
        usingFallback = true;
        resolve(null);
      };
    } catch {
      usingFallback = true;
      resolve(null);
    }
  });
  return dbPromise;
}

function mem(store: StoreName) {
  let m = memory.get(store);
  if (!m) memory.set(store, (m = new Map()));
  return m;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error ?? new Error('IndexedDB request failed'));
  });
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await open();
  if (!db) return [...mem(store).values()] as T[];
  return wrap(db.transaction(store, 'readonly').objectStore(store).getAll()) as Promise<T[]>;
}

export async function get<T>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await open();
  if (!db) return mem(store).get(id) as T | undefined;
  return wrap(db.transaction(store, 'readonly').objectStore(store).get(id)) as Promise<T | undefined>;
}

export async function put<T extends { id: string }>(store: StoreName, value: T): Promise<void> {
  const db = await open();
  if (!db) {
    mem(store).set(value.id, structuredClone(value));
    return;
  }
  await wrap(db.transaction(store, 'readwrite').objectStore(store).put(value));
}

export async function del(store: StoreName, id: string): Promise<void> {
  const db = await open();
  if (!db) {
    mem(store).delete(id);
    return;
  }
  await wrap(db.transaction(store, 'readwrite').objectStore(store).delete(id));
}

export async function clearStore(store: StoreName): Promise<void> {
  const db = await open();
  if (!db) {
    mem(store).clear();
    return;
  }
  await wrap(db.transaction(store, 'readwrite').objectStore(store).clear());
}

/** For tests: reset module state. */
export function __resetForTests() {
  dbPromise = null;
  memory.clear();
  usingFallback = false;
}
