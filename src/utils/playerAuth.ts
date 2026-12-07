import { deleteUser, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  formatAuthErrorMessage,
  OperationType,
  reportFirestoreError,
  signInAsGuest,
  signOutUser,
} from '../firebase';
import { saveDevicePlayerIdentity } from './deviceStorage';
import { wipeAllLocalChampionshipAndCupStorage } from './globalReset';
import { validateCleanPublicText } from './textModeration';

export const APP_COUNTERS_COLLECTION = 'appCounters';
export const PLAYERS_COUNTER_DOC_ID = 'players';
export const PLAYER_DIRECTORY_COLLECTION = 'playerDirectory';
export const PLAYER_ACCOUNTS_COLLECTION = 'playerAccounts';
export const PLAYER_PROFILES_COLLECTION = 'playerProfiles';

const SESSION_STORAGE_KEY = 'goal_line_player_session_v1';
const REMEMBERED_SESSION_KEY = 'goal_line_player_remembered_session_v1';
const LAST_NICK_STORAGE_KEY = 'goal_line_player_last_nick_v1';

const PBKDF2_ITERATIONS = 100000;

export interface RegisteredPlayerSession {
  uid: string;
  nick: string;
  nickKey: string;
  registrationNumber: number;
  loggedInAtMs: number;
  justRegistered?: boolean;
}

export interface PlayerCounterState {
  totalRegistered: number;
  lastNick: string;
  lastNickKey: string;
  updatedAtMs: number | null;
}

export interface PlayerDirectoryEntry {
  nickKey: string;
  nick: string;
  registrationNumber: number;
  createdAtMs: number | null;
}

interface RawCounterDoc {
  totalRegistered?: unknown;
  lastNick?: unknown;
  lastNickKey?: unknown;
  updatedAt?: Timestamp | null;
}

interface RawDirectoryDoc {
  nickKey?: unknown;
  nick?: unknown;
  registrationNumber?: unknown;
  isPublic?: unknown;
  createdAt?: Timestamp | null;
}

interface RawProfileDoc {
  uid?: unknown;
  playerName?: unknown;
  nickKey?: unknown;
  registrationNumber?: unknown;
  contactEmail?: unknown;
}

class PlayerAuthFriendlyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlayerAuthFriendlyError';
  }
}

export function normalizeNickDisplay(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 24);
}

export function normalizeNickKey(raw: string): string {
  const ascii = raw
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
  const underscored = ascii
    .replace(/[\s.\-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return underscored.slice(0, 32);
}

export function validateNickInput(raw: string): {
  valid: boolean;
  nick: string;
  nickKey: string;
  error?: string;
} {
  const moderation = validateCleanPublicText(raw, 'Il Nick', 2, 24);
  if (!moderation.valid) {
    return {
      valid: false,
      nick: moderation.cleaned,
      nickKey: '',
      error: moderation.error,
    };
  }
  const nick = normalizeNickDisplay(moderation.cleaned);
  if (nick.length < 2 || nick.length > 24) {
    return {
      valid: false,
      nick,
      nickKey: '',
      error: 'Il Nick deve avere tra 2 e 24 caratteri.',
    };
  }
  const nickKey = normalizeNickKey(nick);
  if (!/^[a-z0-9_]{2,32}$/.test(nickKey)) {
    return {
      valid: false,
      nick,
      nickKey,
      error: 'Usa almeno 2 lettere o numeri (es. Mario99, Marco_IT).',
    };
  }
  return { valid: true, nick, nickKey };
}

export function validatePasswordInput(password: string): {
  valid: boolean;
  error?: string;
} {
  if (password.length < 6) {
    return {
      valid: false,
      error: 'La password deve contenere almeno 6 caratteri.',
    };
  }
  if (password.length > 72) {
    return {
      valid: false,
      error: 'La password non può superare i 72 caratteri.',
    };
  }
  if (password.trim().length === 0) {
    return {
      valid: false,
      error: 'La password non può contenere solo spazi.',
    };
  }
  return { valid: true };
}

// --- Pure-TS Deterministic Crypto Fallback (FIPS 180-4 SHA-256 + HMAC-SHA256 + PBKDF2) ---

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8ToBytes(input: string): Uint8Array<ArrayBuffer> {
  if (typeof TextEncoder !== 'undefined') {
    const raw = new TextEncoder().encode(input);
    const out = new Uint8Array(new ArrayBuffer(raw.length));
    out.set(raw);
    return out;
  }
  const encoded = unescape(encodeURIComponent(input));
  const out = new Uint8Array(new ArrayBuffer(encoded.length));
  for (let i = 0; i < encoded.length; i += 1) {
    out[i] = encoded.charCodeAt(i);
  }
  return out;
}

function sha256BytesFallback(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8;
  const withOneLen = data.length + 1;
  const rem = withOneLen % 64;
  const padZeroLen = rem <= 56 ? 56 - rem : 64 + 56 - rem;
  const padded = new Uint8Array(withOneLen + padZeroLen + 8);
  padded.set(data, 0);
  padded[data.length] = 0x80;

  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, highBits, false);
  view.setUint32(padded.length - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const digest = new Uint8Array(32);
  const outView = new DataView(digest.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return digest;
}

function hmacSha256Fallback(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  const k = key.length > blockSize ? sha256BytesFallback(key) : key;
  const oKeyPad = new Uint8Array(blockSize + 32);
  const iKeyPad = new Uint8Array(blockSize + message.length);
  for (let i = 0; i < blockSize; i += 1) {
    const kb = i < k.length ? k[i] : 0;
    oKeyPad[i] = kb ^ 0x5c;
    iKeyPad[i] = kb ^ 0x36;
  }
  iKeyPad.set(message, blockSize);
  const inner = sha256BytesFallback(iKeyPad);
  oKeyPad.set(inner, blockSize);
  return sha256BytesFallback(oKeyPad);
}

function pbkdf2Sha256Fallback(
  passwordBytes: Uint8Array,
  saltBytes: Uint8Array,
  iterations: number
): Uint8Array {
  const blockInput = new Uint8Array(saltBytes.length + 4);
  blockInput.set(saltBytes, 0);
  blockInput[saltBytes.length] = 0;
  blockInput[saltBytes.length + 1] = 0;
  blockInput[saltBytes.length + 2] = 0;
  blockInput[saltBytes.length + 3] = 1;

  let u = hmacSha256Fallback(passwordBytes, blockInput);
  const result = new Uint8Array(u);
  for (let i = 1; i < iterations; i += 1) {
    u = hmacSha256Fallback(passwordBytes, u);
    for (let j = 0; j < result.length; j += 1) {
      result[j] ^= u[j];
    }
  }
  return result;
}

function bytesToLowerHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    output += BASE64_CHARS[(triplet >>> 18) & 0x3f];
    output += BASE64_CHARS[(triplet >>> 12) & 0x3f];
    output += i + 1 < bytes.length ? BASE64_CHARS[(triplet >>> 6) & 0x3f] : '=';
    output += i + 2 < bytes.length ? BASE64_CHARS[triplet & 0x3f] : '=';
  }
  return output;
}

/**
 * Derives a deterministic 64-char hex password proof using PBKDF2-HMAC-SHA256
 * (100,000 iterations, salted by the player's normalized nickKey).
 * Never exposes or stores the plaintext password.
 */
export async function deriveClientPasswordProofHex(
  nickKey: string,
  password: string
): Promise<string> {
  const passwordBytes = utf8ToBytes(password);
  const saltBytes = utf8ToBytes(`goalline-player-v1:${nickKey}`);

  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    try {
      const keyMaterial = await globalThis.crypto.subtle.importKey(
        'raw',
        passwordBytes,
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
      );
      const bits = await globalThis.crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBytes,
          iterations: PBKDF2_ITERATIONS,
          hash: 'SHA-256',
        },
        keyMaterial,
        256
      );
      return bytesToLowerHex(new Uint8Array(bits));
    } catch {
      // Fall through to pure-TS PBKDF2
    }
  }

  return bytesToLowerHex(
    pbkdf2Sha256Fallback(passwordBytes, saltBytes, PBKDF2_ITERATIONS)
  );
}

/**
 * Computes Base64(SHA-256(UTF8(input))) matching Firestore Rules
 * `hashing.sha256(incoming().lastLoginProof.toUtf8()).toBase64()`.
 */
export async function sha256Base64(input: string): Promise<string> {
  const inputBytes = utf8ToBytes(input);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    try {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', inputBytes);
      return bytesToBase64(new Uint8Array(digest));
    } catch {
      // Fall through to pure-TS SHA-256
    }
  }
  return bytesToBase64(sha256BytesFallback(inputBytes));
}

// --- Session Persistence (No Passwords Ever Stored) ---

function parseStoredSession(raw: string | null): RegisteredPlayerSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RegisteredPlayerSession>;
    if (
      typeof parsed.uid === 'string' &&
      parsed.uid.trim().length > 0 &&
      typeof parsed.nick === 'string' &&
      parsed.nick.trim().length >= 2 &&
      typeof parsed.nickKey === 'string' &&
      /^[a-z0-9_]{2,32}$/.test(parsed.nickKey) &&
      typeof parsed.registrationNumber === 'number' &&
      Number.isFinite(parsed.registrationNumber) &&
      parsed.registrationNumber >= 1
    ) {
      return {
        uid: parsed.uid,
        nick: parsed.nick,
        nickKey: parsed.nickKey,
        registrationNumber: Math.floor(parsed.registrationNumber),
        loggedInAtMs:
          typeof parsed.loggedInAtMs === 'number' && Number.isFinite(parsed.loggedInAtMs)
            ? parsed.loggedInAtMs
            : Date.now(),
      };
    }
  } catch {
    // Ignore invalid JSON
  }
  return null;
}

export function saveActivePlayerSession(
  session: RegisteredPlayerSession,
  stayLoggedIn: boolean
): void {
  const persistPayload: RegisteredPlayerSession = {
    uid: session.uid,
    nick: session.nick,
    nickKey: session.nickKey,
    registrationNumber: session.registrationNumber,
    loggedInAtMs: session.loggedInAtMs,
  };
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(persistPayload));
  } catch {
    // Ignore storage errors
  }
  try {
    window.localStorage.setItem(LAST_NICK_STORAGE_KEY, session.nick);
    if (stayLoggedIn) {
      window.localStorage.setItem(REMEMBERED_SESSION_KEY, JSON.stringify(persistPayload));
    } else {
      window.localStorage.removeItem(REMEMBERED_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  saveDevicePlayerIdentity({ playerName: session.nick });
}

export function loadActivePlayerSession(): RegisteredPlayerSession | null {
  try {
    const tabSession = parseStoredSession(window.sessionStorage.getItem(SESSION_STORAGE_KEY));
    if (tabSession) return tabSession;
    const remembered = parseStoredSession(window.localStorage.getItem(REMEMBERED_SESSION_KEY));
    if (remembered) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(remembered));
      return remembered;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function clearActivePlayerSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    window.localStorage.removeItem(REMEMBERED_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadRememberedNick(): string {
  try {
    return window.localStorage.getItem(LAST_NICK_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

// --- Firestore Counter & Directory Observers ---

function parseCounterDoc(data: RawCounterDoc | undefined): PlayerCounterState {
  if (!data) {
    return { totalRegistered: 0, lastNick: '', lastNickKey: '', updatedAtMs: null };
  }
  const total =
    typeof data.totalRegistered === 'number' && Number.isFinite(data.totalRegistered)
      ? Math.max(0, Math.floor(data.totalRegistered))
      : 0;
  return {
    totalRegistered: total,
    lastNick: typeof data.lastNick === 'string' ? data.lastNick : '',
    lastNickKey: typeof data.lastNickKey === 'string' ? data.lastNickKey : '',
    updatedAtMs:
      data.updatedAt && typeof data.updatedAt.toMillis === 'function'
        ? data.updatedAt.toMillis()
        : null,
  };
}

export function subscribeToPlayerCounter(
  onChange: (state: PlayerCounterState) => void,
  onError?: (friendlyMessage: string) => void
): () => void {
  const ref = doc(db, APP_COUNTERS_COLLECTION, PLAYERS_COUNTER_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onChange({ totalRegistered: 0, lastNick: '', lastNickKey: '', updatedAtMs: null });
        return;
      }
      onChange(parseCounterDoc(snap.data() as RawCounterDoc));
    },
    (err) => {
      const msg = reportFirestoreError(
        err,
        OperationType.GET,
        `${APP_COUNTERS_COLLECTION}/${PLAYERS_COUNTER_DOC_ID}`
      );
      onError?.(msg);
    }
  );
}

export async function fetchPlayerDirectoryList(
  maxEntries = 500
): Promise<PlayerDirectoryEntry[]> {
  try {
    const q = query(
      collection(db, PLAYER_DIRECTORY_COLLECTION),
      where('isPublic', '==', true),
      limit(Math.max(1, Math.min(500, maxEntries)))
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const raw = d.data() as RawDirectoryDoc;
      return {
        nickKey: typeof raw.nickKey === 'string' ? raw.nickKey : d.id,
        nick: typeof raw.nick === 'string' ? raw.nick : d.id,
        registrationNumber:
          typeof raw.registrationNumber === 'number' && Number.isFinite(raw.registrationNumber)
            ? Math.floor(raw.registrationNumber)
            : 0,
        createdAtMs:
          raw.createdAt && typeof raw.createdAt.toMillis === 'function'
            ? raw.createdAt.toMillis()
            : null,
      };
    });
    list.sort((a, b) => a.registrationNumber - b.registrationNumber);
    return list;
  } catch (err) {
    reportFirestoreError(err, OperationType.LIST, PLAYER_DIRECTORY_COLLECTION);
    return [];
  }
}

export async function fetchLinkedPlayerProfileForUid(
  uid: string
): Promise<RegisteredPlayerSession | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, PLAYER_PROFILES_COLLECTION, uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as RawProfileDoc;
    if (
      typeof raw.nickKey === 'string' &&
      /^[a-z0-9_]{2,32}$/.test(raw.nickKey) &&
      typeof raw.playerName === 'string' &&
      raw.playerName.trim().length >= 2 &&
      typeof raw.registrationNumber === 'number' &&
      Number.isFinite(raw.registrationNumber) &&
      raw.registrationNumber >= 1
    ) {
      return {
        uid,
        nick: raw.playerName.trim(),
        nickKey: raw.nickKey,
        registrationNumber: Math.floor(raw.registrationNumber),
        loggedInAtMs: Date.now(),
      };
    }
  } catch (err) {
    reportFirestoreError(err, OperationType.GET, `${PLAYER_PROFILES_COLLECTION}/${uid}`);
  }
  return null;
}

// --- Firebase User Preparation ---

async function ensureFirebaseUserForNick(targetNickKey: string): Promise<User> {
  let current = auth.currentUser;
  if (!current) {
    try {
      current = await signInAsGuest();
    } catch (err) {
      throw new PlayerAuthFriendlyError(formatAuthErrorMessage(err));
    }
  }

  // Isolate anonymous Firebase UID per distinct Nick on shared devices so each Nick owns its own Cup squads
  if (current.isAnonymous) {
    try {
      const profileSnap = await getDoc(doc(db, PLAYER_PROFILES_COLLECTION, current.uid));
      if (profileSnap.exists()) {
        const existingNickKey = (profileSnap.data() as RawProfileDoc).nickKey;
        if (typeof existingNickKey === 'string' && existingNickKey !== targetNickKey) {
          await signOutUser();
          current = await signInAsGuest();
        }
      }
    } catch {
      // Ignore profile pre-check error; proceed with current session
    }
  }

  return current;
}

function isPermissionDeniedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  return (
    code.includes('permission-denied') ||
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions')
  );
}

// --- Registration & Login Transactions ---

export async function registerPlayerWithNickAndPassword(params: {
  nick: string;
  password: string;
  stayLoggedIn: boolean;
}): Promise<RegisteredPlayerSession> {
  const nickCheck = validateNickInput(params.nick);
  if (!nickCheck.valid) {
    throw new PlayerAuthFriendlyError(nickCheck.error ?? 'Nick non valido.');
  }
  const passCheck = validatePasswordInput(params.password);
  if (!passCheck.valid) {
    throw new PlayerAuthFriendlyError(passCheck.error ?? 'Password non valida.');
  }

  const { nick, nickKey } = nickCheck;
  const firebaseUser = await ensureFirebaseUserForNick(nickKey);

  const clientProofHex = await deriveClientPasswordProofHex(nickKey, params.password);
  const verifierHash = await sha256Base64(clientProofHex);

  const counterRef = doc(db, APP_COUNTERS_COLLECTION, PLAYERS_COUNTER_DOC_ID);
  const directoryRef = doc(db, PLAYER_DIRECTORY_COLLECTION, nickKey);
  const accountRef = doc(db, PLAYER_ACCOUNTS_COLLECTION, nickKey);
  const profileRef = doc(db, PLAYER_PROFILES_COLLECTION, firebaseUser.uid);

  let registrationNumber = 1;
  try {
    registrationNumber = await runTransaction(db, async (tx) => {
      const dirSnap = await tx.get(directoryRef);
      if (dirSnap.exists()) {
        throw new PlayerAuthFriendlyError(
          `Il Nick "${nick}" è già iscritto! Usa "Accedi" con la tua password oppure scegli un altro Nick.`
        );
      }

      const counterSnap = await tx.get(counterRef);
      const profileSnap = await tx.get(profileRef);

      const prevTotal = counterSnap.exists()
        ? Math.max(0, Math.floor(Number((counterSnap.data() as RawCounterDoc).totalRegistered ?? 0)))
        : 0;
      const assignedNumber = prevTotal + 1;

      if (counterSnap.exists()) {
        tx.update(counterRef, {
          totalRegistered: assignedNumber,
          lastNick: nick,
          lastNickKey: nickKey,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(counterRef, {
          totalRegistered: 1,
          lastNick: nick,
          lastNickKey: nickKey,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(directoryRef, {
        nickKey,
        nick,
        registrationNumber: assignedNumber,
        isPublic: true,
        createdAt: serverTimestamp(),
      });

      tx.set(accountRef, {
        nickKey,
        nick,
        registrationNumber: assignedNumber,
        activeUid: firebaseUser.uid,
        verifierHash,
        lastLoginProof: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (profileSnap.exists()) {
        tx.update(profileRef, {
          playerName: nick,
          nickKey,
          registrationNumber: assignedNumber,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(profileRef, {
          uid: firebaseUser.uid,
          playerName: nick,
          nickKey,
          registrationNumber: assignedNumber,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      return assignedNumber;
    });
  } catch (err) {
    if (err instanceof PlayerAuthFriendlyError) {
      throw err;
    }
    const friendly = reportFirestoreError(
      err,
      OperationType.WRITE,
      `${PLAYER_ACCOUNTS_COLLECTION}/${nickKey}`
    );
    throw new PlayerAuthFriendlyError(friendly);
  }

  const session: RegisteredPlayerSession = {
    uid: firebaseUser.uid,
    nick,
    nickKey,
    registrationNumber,
    loggedInAtMs: Date.now(),
    justRegistered: true,
  };
  saveActivePlayerSession(session, params.stayLoggedIn);
  return session;
}

export async function loginPlayerWithNickAndPassword(params: {
  nick: string;
  password: string;
  stayLoggedIn: boolean;
}): Promise<RegisteredPlayerSession> {
  const nickCheck = validateNickInput(params.nick);
  if (!nickCheck.valid) {
    throw new PlayerAuthFriendlyError(nickCheck.error ?? 'Nick non valido.');
  }
  const passCheck = validatePasswordInput(params.password);
  if (!passCheck.valid) {
    throw new PlayerAuthFriendlyError(passCheck.error ?? 'Password non valida.');
  }

  const { nickKey } = nickCheck;
  const firebaseUser = await ensureFirebaseUserForNick(nickKey);

  const directoryRef = doc(db, PLAYER_DIRECTORY_COLLECTION, nickKey);
  let officialNick = nickCheck.nick;
  let registrationNumber = 0;

  try {
    const dirSnap = await getDoc(directoryRef);
    if (!dirSnap.exists()) {
      throw new PlayerAuthFriendlyError(
        `Nick "${nickCheck.nick}" non trovato. Controlla il Nick o effettua la "Nuova Iscrizione".`
      );
    }
    const rawDir = dirSnap.data() as RawDirectoryDoc;
    if (typeof rawDir.nick === 'string' && rawDir.nick.trim().length >= 2) {
      officialNick = rawDir.nick.trim();
    }
    registrationNumber =
      typeof rawDir.registrationNumber === 'number' && Number.isFinite(rawDir.registrationNumber)
        ? Math.floor(rawDir.registrationNumber)
        : 0;
  } catch (err) {
    if (err instanceof PlayerAuthFriendlyError) {
      throw err;
    }
    const friendly = reportFirestoreError(
      err,
      OperationType.GET,
      `${PLAYER_DIRECTORY_COLLECTION}/${nickKey}`
    );
    throw new PlayerAuthFriendlyError(friendly);
  }

  if (registrationNumber < 1) {
    throw new PlayerAuthFriendlyError('Dati iscrizione non validi per questo Nick.');
  }

  const loginProofHex = await deriveClientPasswordProofHex(nickKey, params.password);
  const accountRef = doc(db, PLAYER_ACCOUNTS_COLLECTION, nickKey);
  const profileRef = doc(db, PLAYER_PROFILES_COLLECTION, firebaseUser.uid);

  try {
    await runTransaction(db, async (tx) => {
      const profileSnap = await tx.get(profileRef);

      tx.update(accountRef, {
        activeUid: firebaseUser.uid,
        lastLoginProof: loginProofHex,
        updatedAt: serverTimestamp(),
      });

      if (profileSnap.exists()) {
        tx.update(profileRef, {
          playerName: officialNick,
          nickKey,
          registrationNumber,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(profileRef, {
          uid: firebaseUser.uid,
          playerName: officialNick,
          nickKey,
          registrationNumber,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      reportFirestoreError(
        err,
        OperationType.UPDATE,
        `${PLAYER_ACCOUNTS_COLLECTION}/${nickKey}`
      );
      throw new PlayerAuthFriendlyError(
        `Password errata per il Nick "${officialNick}". Controlla e riprova.`
      );
    }
    const friendly = reportFirestoreError(
      err,
      OperationType.UPDATE,
      `${PLAYER_ACCOUNTS_COLLECTION}/${nickKey}`
    );
    throw new PlayerAuthFriendlyError(friendly);
  }

  const session: RegisteredPlayerSession = {
    uid: firebaseUser.uid,
    nick: officialNick,
    nickKey,
    registrationNumber,
    loggedInAtMs: Date.now(),
    justRegistered: false,
  };
  saveActivePlayerSession(session, params.stayLoggedIn);
  return session;
}

/**
 * Self-service permanent account deletion required for Play Store compliance & security:
 * 1. Verifies the player's password cryptographically against playerAccounts/{nickKey}.
 * 2. Deletes owned Cup squads and OPEN 1v1 challenges while account ownership is active.
 * 3. Atomically deletes playerAccounts/{nickKey}, playerDirectory/{nickKey}, and playerProfiles/{uid}.
 * 4. Deletes the Firebase Auth user (or signs out) and wipes device-local data/session.
 */
export async function deleteCurrentPlayerAccount(params: {
  nickKey: string;
  password: string;
}): Promise<void> {
  const cleanNickKey = normalizeNickKey(params.nickKey);
  if (!/^[a-z0-9_]{2,32}$/.test(cleanNickKey)) {
    throw new PlayerAuthFriendlyError('Identificativo Nick non valido.');
  }
  const passCheck = validatePasswordInput(params.password);
  if (!passCheck.valid) {
    throw new PlayerAuthFriendlyError(passCheck.error ?? 'Inserisci la tua password attuale.');
  }

  const firebaseUser = await ensureFirebaseUserForNick(cleanNickKey);
  const proofHex = await deriveClientPasswordProofHex(cleanNickKey, params.password);

  const accountRef = doc(db, PLAYER_ACCOUNTS_COLLECTION, cleanNickKey);
  const directoryRef = doc(db, PLAYER_DIRECTORY_COLLECTION, cleanNickKey);
  const profileRef = doc(db, PLAYER_PROFILES_COLLECTION, firebaseUser.uid);

  // Step 1: Verify password in Firestore Rules and bind activeUid to this session
  try {
    await runTransaction(db, async (tx) => {
      tx.update(accountRef, {
        activeUid: firebaseUser.uid,
        lastLoginProof: proofHex,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      throw new PlayerAuthFriendlyError(
        'Password errata: inserisci la password corretta del tuo account per confermare l’eliminazione.'
      );
    }
    throw new PlayerAuthFriendlyError(
      reportFirestoreError(err, OperationType.UPDATE, `${PLAYER_ACCOUNTS_COLLECTION}/${cleanNickKey}`)
    );
  }

  // Step 2: Best-effort cleanup of owned Cup squads and OPEN 1v1 challenges before removing playerAccounts
  try {
    const [squadsByUidSnap, publicSquadsSnap, openMatchesSnap] = await Promise.all([
      getDocs(query(collection(db, 'cupSquads'), where('ownerUid', '==', firebaseUser.uid), limit(100))),
      getDocs(query(collection(db, 'cupSquads'), where('isPublic', '==', true), limit(500))),
      getDocs(query(collection(db, 'cupMatches'), where('isPublic', '==', true), limit(100))),
    ]);

    const squadIdsSeen = new Set<string>();
    for (const d of squadsByUidSnap.docs) {
      if (squadIdsSeen.has(d.id)) continue;
      squadIdsSeen.add(d.id);
      await deleteDoc(d.ref).catch(() => undefined);
    }
    for (const d of publicSquadsSnap.docs) {
      if (squadIdsSeen.has(d.id)) continue;
      const sData = d.data() as { ownerUid?: unknown; ownerNickKey?: unknown };
      if (sData.ownerUid === firebaseUser.uid || sData.ownerNickKey === cleanNickKey) {
        squadIdsSeen.add(d.id);
        await deleteDoc(d.ref).catch(() => undefined);
      }
    }

    for (const m of openMatchesSnap.docs) {
      const mData = m.data() as { status?: unknown; homeUid?: unknown; homeNickKey?: unknown };
      if (
        mData.status === 'OPEN' &&
        (mData.homeUid === firebaseUser.uid || mData.homeNickKey === cleanNickKey)
      ) {
        await deleteDoc(m.ref).catch(() => undefined);
      }
    }
  } catch {
    // Non-blocking cleanup; proceed to mandatory account deletion
  }

  // Step 3: Atomic batch deletion of playerAccounts + playerDirectory + playerProfiles
  try {
    const profileSnap = await getDoc(profileRef);
    const batch = writeBatch(db);
    batch.delete(accountRef);
    batch.delete(directoryRef);
    if (profileSnap.exists()) {
      batch.delete(profileRef);
    }
    await batch.commit();
  } catch (err) {
    throw new PlayerAuthFriendlyError(
      reportFirestoreError(err, OperationType.DELETE, `${PLAYER_ACCOUNTS_COLLECTION}/${cleanNickKey}`)
    );
  }

  // Step 4: Delete Firebase Auth user record if permitted, otherwise sign out, then wipe local storage
  try {
    await deleteUser(firebaseUser);
  } catch {
    await signOutUser().catch(() => undefined);
  }

  clearActivePlayerSession();
  wipeAllLocalChampionshipAndCupStorage();
}

