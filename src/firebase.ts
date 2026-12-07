import { initializeApp } from 'firebase/app';
import {
  AppCheck,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
} from 'firebase/app-check';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithPopup,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

let appCheckInstance: AppCheck | null = null;

function initFirebaseAppCheck(): void {
  if (typeof window === 'undefined' || appCheckInstance) return;
  const envSiteKey =
    typeof import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY === 'string'
      ? import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY.trim()
      : '';
  const configSiteKey =
    typeof firebaseConfig.recaptchaSiteKey === 'string'
      ? firebaseConfig.recaptchaSiteKey.trim()
      : '';
  const siteKey = envSiteKey || configSiteKey;
  if (!siteKey) return;

  const providerMode =
    typeof import.meta.env.VITE_FIREBASE_APPCHECK_PROVIDER === 'string'
      ? import.meta.env.VITE_FIREBASE_APPCHECK_PROVIDER.trim().toLowerCase()
      : 'enterprise';

  try {
    appCheckInstance = initializeAppCheck(app, {
      provider:
        providerMode === 'v3'
          ? new ReCaptchaV3Provider(siteKey)
          : new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn(
      'App Check initialization deferred:',
      err instanceof Error ? err.message : 'unknown error'
    );
  }
}

initFirebaseAppCheck();

export function isAppCheckActive(): boolean {
  return appCheckInstance !== null;
}

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function formatFirestoreErrorMessage(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('quota exceeded')) {
    return 'Quota giornaliera del database online raggiunta. Riprova domani.';
  }
  if (lower.includes('app-check') || lower.includes('appcheck') || lower.includes('app check')) {
    return 'Verifica di sicurezza dell’app (App Check) non riuscita. Ricarica l’app ufficiale dal browser o Play Store e riprova.';
  }
  if (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied') ||
    lower.includes('permission_denied')
  ) {
    return 'Operazione rifiutata dai permessi di sicurezza online. Verifica di aver registrato il tuo Nome Player e che i dati della squadra siano validi.';
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Connessione al database online non disponibile al momento. Controlla la rete e riprova.';
  }
  return `Errore durante l’operazione online: ${rawMessage}`;
}

export function reportFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): string {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return formatFirestoreErrorMessage(errInfo.error);
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function formatAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  const combined = `${code} ${msg}`.toLowerCase();

  if (
    combined.includes('operation-not-allowed') ||
    combined.includes('admin-restricted-operation')
  ) {
    return 'Accesso ospite senza account non ancora abilitato in Firebase Console (Authentication → Sign-in method → Anonymous → Abilita). In alternativa puoi comunque collegare Google.';
  }
  if (combined.includes('credential-already-in-use')) {
    return 'Questo account Google è già collegato a un altro profilo. Verrai connesso a quell’account.';
  }
  if (combined.includes('popup-closed-by-user')) {
    return 'Accesso Google annullato prima del completamento.';
  }
  if (combined.includes('popup-blocked')) {
    return 'Il browser ha bloccato la finestra Google. Consenti i popup per questo sito oppure usa "Accesso alternativo".';
  }
  if (combined.includes('unauthorized-domain')) {
    return 'Dominio non autorizzato in Firebase Authentication: apri l’app dal link ufficiale o autorizza il dominio in Firebase Console.';
  }
  if (combined.includes('network-request-failed')) {
    return 'Errore di rete durante il collegamento online. Verifica la connessione e riprova.';
  }
  if (
    combined.includes('firebase-app-check-token-is-invalid') ||
    combined.includes('app-check') ||
    combined.includes('recaptcha')
  ) {
    return 'Verifica anti-bot non completata. Assicurati di usare l’app ufficiale senza blocchi sugli script di verifica e riprova.';
  }
  if (combined.includes('cancelled-popup-request')) {
    return 'Richiesta di accesso interrotta. Riprova tra un istante.';
  }
  return code
    ? `Impossibile completare l’accesso online (${code}). Riprova.`
    : 'Impossibile completare l’accesso online. Riprova.';
}

let manualSignOutFlag = false;
const verifiedAdminCache = new Map<string, boolean>();
const verifiedAdminInflight = new Map<string, Promise<boolean>>();

export function getManualSignOut(): boolean {
  return manualSignOutFlag;
}

export function setManualSignOut(value: boolean): void {
  manualSignOutFlag = value;
}

function getAdminCacheKey(user: User): string {
  return `${user.uid}:${user.emailVerified ? '1' : '0'}`;
}

export function clearVerifiedAdminCache(): void {
  verifiedAdminCache.clear();
  verifiedAdminInflight.clear();
}

export function getCachedVerifiedAdminStatus(user: User | null | undefined): boolean {
  if (!user || user.isAnonymous || !user.emailVerified) return false;
  return verifiedAdminCache.get(getAdminCacheKey(user)) === true;
}

export async function verifyAdminAccessOnServer(
  user: User | null | undefined,
  forceRefresh = false
): Promise<boolean> {
  if (!user || user.isAnonymous || !user.emailVerified) {
    return false;
  }

  const key = getAdminCacheKey(user);
  if (!forceRefresh && verifiedAdminCache.has(key)) {
    return verifiedAdminCache.get(key) === true;
  }

  if (!forceRefresh) {
    const existingPromise = verifiedAdminInflight.get(key);
    if (existingPromise) {
      return existingPromise;
    }
  }

  const checkPromise = (async (): Promise<boolean> => {
    try {
      await getDocFromServer(doc(db, 'adminAccess', user.uid));
      verifiedAdminCache.set(key, true);
      return true;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '').toLowerCase()
          : '';
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      if (
        code.includes('permission-denied') ||
        msg.includes('permission-denied') ||
        msg.includes('missing or insufficient permissions')
      ) {
        verifiedAdminCache.set(key, false);
      }
      return false;
    } finally {
      verifiedAdminInflight.delete(key);
    }
  })();

  verifiedAdminInflight.set(key, checkPromise);
  return checkPromise;
}

export async function signInAsGuest(): Promise<User> {
  manualSignOutFlag = false;
  clearVerifiedAdminCache();
  const result = await signInAnonymously(auth);
  return result.user;
}

export async function signInWithGoogle(): Promise<User | null> {
  manualSignOutFlag = false;
  clearVerifiedAdminCache();
  try {
    const current = auth.currentUser;
    if (current && current.isAnonymous) {
      try {
        const linked = await linkWithPopup(current, googleProvider);
        return linked.user;
      } catch (linkErr) {
        const linkCode =
          typeof linkErr === 'object' && linkErr !== null && 'code' in linkErr
            ? String((linkErr as { code?: unknown }).code ?? '')
            : '';
        if (linkCode === 'auth/credential-already-in-use') {
          const result = await signInWithPopup(auth, googleProvider);
          return result.user;
        }
        throw linkErr;
      }
    }
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signInWithGoogleRedirect(): Promise<void> {
  manualSignOutFlag = false;
  clearVerifiedAdminCache();
  await signInWithRedirect(auth, googleProvider);
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  if (result?.user) {
    manualSignOutFlag = false;
    clearVerifiedAdminCache();
  }
  return result?.user ?? null;
}

export async function signOutUser(): Promise<void> {
  manualSignOutFlag = true;
  clearVerifiedAdminCache();
  await signOut(auth);
}

export function getPublicOwnerHandle(user: User): string {
  const raw = (user.displayName ?? '').trim().replace(/\s+/g, ' ');
  if (raw.length >= 2) {
    return raw.slice(0, 40);
  }
  return `Player-${user.uid.slice(0, 6)}`;
}
