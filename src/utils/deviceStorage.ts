const DB_NAME = 'goal_line_device_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_data';

const SNAPSHOT_KEY = 'device_season_match_snapshot_v1';
const CUP_CUSTOMS_KEY = 'device_cup_customizations_v1';
const PLAYER_IDENTITY_KEY = 'device_player_identity_v1';
const APPLIED_GLOBAL_RESET_IDB_KEY = 'device_applied_global_reset_epoch_v1';
const DEVICE_CREATED_AT_IDB_KEY = 'device_created_at_v1';
const LOCAL_PLAYER_IDENTITY_STORAGE_KEY = 'goal_line_player_identity_v1';
const LOCAL_APPLIED_GLOBAL_RESET_KEY = 'goal_line_applied_reset_epoch_v1';
const LOCAL_DEVICE_CREATED_AT_KEY = 'goal_line_device_created_at_v1';

export interface DevicePlayerIdentity {
  playerName: string;
  contactEmail?: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDeviceDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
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

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDeviceDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDeviceDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDeviceDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function requestDevicePersistentStorage(): Promise<void> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persisted === 'function' &&
      typeof navigator.storage.persist === 'function'
    ) {
      const alreadyPersisted = await navigator.storage.persisted();
      if (!alreadyPersisted) {
        await navigator.storage.persist();
      }
    }
  } catch {
    // Ignore unsupported storage persistence APIs
  }
}

export async function saveDeviceSnapshotToIDB<T>(snapshot: T): Promise<void> {
  await idbSet(SNAPSHOT_KEY, snapshot);
}

export async function loadDeviceSnapshotFromIDB<T>(): Promise<T | null> {
  return idbGet<T>(SNAPSHOT_KEY);
}

export async function clearDeviceSnapshotFromIDB(): Promise<void> {
  await idbDelete(SNAPSHOT_KEY);
}

export async function saveDeviceCupCustomizations<T>(customs: T): Promise<void> {
  await idbSet(CUP_CUSTOMS_KEY, customs);
}

export async function loadDeviceCupCustomizationsFromIDB<T>(): Promise<T | null> {
  return idbGet<T>(CUP_CUSTOMS_KEY);
}

export async function clearDeviceCupCustomizationsFromIDB(): Promise<void> {
  await idbDelete(CUP_CUSTOMS_KEY);
}

export function loadAppliedGlobalResetEpoch(): number {
  try {
    const raw = window.localStorage.getItem(LOCAL_APPLIED_GLOBAL_RESET_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export async function loadAppliedGlobalResetEpochFromIDB(): Promise<number> {
  const val = await idbGet<number>(APPLIED_GLOBAL_RESET_IDB_KEY);
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
}

export function saveAppliedGlobalResetEpoch(epoch: number): void {
  const normalized = Math.max(0, Math.floor(epoch));
  try {
    window.localStorage.setItem(LOCAL_APPLIED_GLOBAL_RESET_KEY, String(normalized));
  } catch {
    // Ignore storage errors
  }
  void idbSet(APPLIED_GLOBAL_RESET_IDB_KEY, normalized);
}

export function ensureDeviceCreatedAt(hasExistingLocalData: boolean): number {
  try {
    const raw = window.localStorage.getItem(LOCAL_DEVICE_CREATED_AT_KEY);
    const parsed = raw ? Number(raw) : 0;
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    const createdAt = hasExistingLocalData ? 1 : Date.now();
    window.localStorage.setItem(LOCAL_DEVICE_CREATED_AT_KEY, String(createdAt));
    void idbSet(DEVICE_CREATED_AT_IDB_KEY, createdAt);
    return createdAt;
  } catch {
    return hasExistingLocalData ? 1 : Date.now();
  }
}

export async function loadDeviceCreatedAtFromIDB(): Promise<number> {
  const val = await idbGet<number>(DEVICE_CREATED_AT_IDB_KEY);
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : 0;
}

export function saveDeviceCreatedAt(ts: number): void {
  try {
    window.localStorage.setItem(LOCAL_DEVICE_CREATED_AT_KEY, String(ts));
  } catch {
    // Ignore storage errors
  }
  void idbSet(DEVICE_CREATED_AT_IDB_KEY, ts);
}

export function loadDevicePlayerIdentity(): DevicePlayerIdentity | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_PLAYER_IDENTITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DevicePlayerIdentity>;
    if (typeof parsed.playerName === 'string' && parsed.playerName.trim().length >= 2) {
      return {
        playerName: parsed.playerName.trim(),
        contactEmail:
          typeof parsed.contactEmail === 'string' && parsed.contactEmail.trim()
            ? parsed.contactEmail.trim()
            : undefined,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export async function loadDevicePlayerIdentityFromIDB(): Promise<DevicePlayerIdentity | null> {
  return idbGet<DevicePlayerIdentity>(PLAYER_IDENTITY_KEY);
}

export function saveDevicePlayerIdentity(identity: DevicePlayerIdentity): void {
  try {
    window.localStorage.setItem(LOCAL_PLAYER_IDENTITY_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage errors
  }
  void idbSet(PLAYER_IDENTITY_KEY, identity);
}

export async function clearDevicePlayerIdentity(): Promise<void> {
  try {
    window.localStorage.removeItem(LOCAL_PLAYER_IDENTITY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  await idbDelete(PLAYER_IDENTITY_KEY);
}
