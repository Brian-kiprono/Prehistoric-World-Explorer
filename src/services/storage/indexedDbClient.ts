const DB_NAME = 'prehistoric_world_explorer_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_collections';
const FALLBACK_PREFIX = 'pwe_idb_fallback_';

const memoryFallbackStore = new Map<string, unknown>();

export interface MigrationRecord<T> {
  schemaVersion: number;
  data: T;
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.indexedDB);
}

function readFallback<T>(key: string): T | null {
  if (memoryFallbackStore.has(key)) {
    return memoryFallbackStore.get(key) as T;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(`${FALLBACK_PREFIX}${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        memoryFallbackStore.set(key, parsed);
        return parsed;
      }
    } catch {
      // Ignore fallback storage errors
    }
  }
  return null;
}

function writeFallback<T>(key: string, value: T): boolean {
  memoryFallbackStore.set(key, value);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(`${FALLBACK_PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // Ignore quota errors
    }
  }
  return true;
}

function deleteFallback(key: string): boolean {
  memoryFallbackStore.delete(key);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(`${FALLBACK_PREFIX}${key}`);
    } catch {
      // Ignore
    }
  }
  return true;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function idbGet<T>(key: string): Promise<T | null> {
  if (!isIndexedDbAvailable()) {
    return readFallback<T>(key);
  }
  try {
    const db = await openDatabase();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return readFallback<T>(key);
  }
}

export async function idbSet<T>(key: string, value: T): Promise<boolean> {
  if (!isIndexedDbAvailable()) {
    return writeFallback(key, value);
  }
  try {
    const db = await openDatabase();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return writeFallback(key, value);
  }
}

export async function idbDelete(key: string): Promise<boolean> {
  if (!isIndexedDbAvailable()) {
    return deleteFallback(key);
  }
  try {
    const db = await openDatabase();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return deleteFallback(key);
  }
}
