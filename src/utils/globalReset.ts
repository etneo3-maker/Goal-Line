import { User } from 'firebase/auth';
import {
  collection,
  CollectionReference,
  deleteDoc,
  doc,
  DocumentData,
  getCountFromServer,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
  verifyAdminAccessOnServer,
} from '../firebase';
import {
  clearDeviceCupCustomizationsFromIDB,
  clearDevicePlayerIdentity,
  clearDeviceSnapshotFromIDB,
} from './deviceStorage';

export const GLOBAL_RESET_COLLECTION = 'appControl';
export const GLOBAL_RESET_DOC_ID = 'globalReset';
export const GLOBAL_RESET_DOC_PATH = 'appControl/globalReset';

export const SEASON_STORAGE_KEY = 'goal_line_season_v3';
export const MATCH_STORAGE_KEY = 'goal_line_match_v1';
export const UPDATED_AT_STORAGE_KEY = 'goal_line_updated_at_v3';
export const CUP_CUSTOM_STORAGE_KEY = 'goal_line_cup_customizations_v1';
export const SERIE_A_RENAME_PROMPTED_STORAGE_KEY =
  'goal_line_serie_a_rename_prompted_season_v1';

export interface GlobalResetControlState {
  resetEpoch: number;
  resetNote: string;
  updatedByUid: string;
  updatedAtMs: number | null;
}

export interface OnlineCupInventoryCounts {
  squads: number;
  matches: number;
  tournaments: number;
}

export interface GlobalResetExecutionResult {
  deletedTournaments: number;
  deletedEntries: number;
  deletedFixtures: number;
  deletedMatches: number;
  deletedSquads: number;
  newEpoch: number;
}

interface RawGlobalResetDoc {
  resetEpoch?: unknown;
  resetNote?: unknown;
  updatedByUid?: unknown;
  updatedAt?: Timestamp | null;
}

function parseGlobalResetControlDoc(
  data: RawGlobalResetDoc | undefined
): GlobalResetControlState | null {
  if (!data) return null;
  const epoch =
    typeof data.resetEpoch === 'number' && Number.isFinite(data.resetEpoch)
      ? Math.floor(data.resetEpoch)
      : 0;
  if (epoch <= 0) return null;
  return {
    resetEpoch: epoch,
    resetNote: typeof data.resetNote === 'string' ? data.resetNote : '',
    updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : '',
    updatedAtMs:
      data.updatedAt && typeof data.updatedAt.toMillis === 'function'
        ? data.updatedAt.toMillis()
        : null,
  };
}

export function subscribeToGlobalResetControl(
  onChange: (state: GlobalResetControlState | null) => void,
  onError?: (friendlyMessage: string) => void
): () => void {
  const ref = doc(db, GLOBAL_RESET_COLLECTION, GLOBAL_RESET_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(parseGlobalResetControlDoc(snap.data() as RawGlobalResetDoc));
    },
    (err) => {
      const msg = reportFirestoreError(err, OperationType.GET, GLOBAL_RESET_DOC_PATH);
      onError?.(msg);
    }
  );
}

export async function fetchGlobalResetControlFromServer(): Promise<GlobalResetControlState | null> {
  try {
    const ref = doc(db, GLOBAL_RESET_COLLECTION, GLOBAL_RESET_DOC_ID);
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) return null;
    return parseGlobalResetControlDoc(snap.data() as RawGlobalResetDoc);
  } catch {
    return null;
  }
}

export function wipeAllLocalChampionshipAndCupStorage(): void {
  try {
    window.localStorage.removeItem(SEASON_STORAGE_KEY);
    window.localStorage.removeItem(MATCH_STORAGE_KEY);
    window.localStorage.removeItem(UPDATED_AT_STORAGE_KEY);
    window.localStorage.removeItem(CUP_CUSTOM_STORAGE_KEY);
    window.localStorage.removeItem(SERIE_A_RENAME_PROMPTED_STORAGE_KEY);
    window.localStorage.removeItem('goal_line_betting_player_v1');
    window.sessionStorage.removeItem('goal_line_pwa_banner_dismissed');
  } catch {
    // Ignore storage errors
  }
  void clearDeviceSnapshotFromIDB();
  void clearDeviceCupCustomizationsFromIDB();
  void clearDevicePlayerIdentity();
}

export async function clearCurrentUserPlayerProfileIfPresent(uid: string): Promise<void> {
  if (!uid) return;
  try {
    await deleteDoc(doc(db, 'playerProfiles', uid));
  } catch {
    // Ignore if profile doesn't exist or device is offline
  }
}

export async function fetchOnlineCupInventoryCounts(
  user: User | null
): Promise<OnlineCupInventoryCounts> {
  if (!(await verifyAdminAccessOnServer(user))) {
    throw new Error('Operazione consentita solo all’account amministratore verificato.');
  }

  let squads = 0;
  let matches = 0;
  let tournaments = 0;

  try {
    const snap = await getCountFromServer(collection(db, 'cupSquads'));
    squads = snap.data().count;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cupSquads');
  }

  try {
    const snap = await getCountFromServer(collection(db, 'cupMatches'));
    matches = snap.data().count;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cupMatches');
  }

  try {
    const snap = await getCountFromServer(collection(db, 'cupTournaments'));
    tournaments = snap.data().count;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cupTournaments');
  }

  return { squads, matches, tournaments };
}

async function deleteCollectionInBatches(
  colRef: CollectionReference<DocumentData>,
  pathLabel: string
): Promise<number> {
  let deleted = 0;
  while (true) {
    let snap;
    try {
      snap = await getDocs(query(colRef, limit(400)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, pathLabel);
    }

    if (snap.empty) {
      break;
    }

    try {
      const batch = writeBatch(db);
      for (const d of snap.docs) {
        batch.delete(d.ref);
      }
      await batch.commit();
      deleted += snap.size;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, pathLabel);
    }

    if (snap.size < 400) {
      break;
    }
  }
  return deleted;
}

export async function executeGlobalChampionshipAndCupReset(
  user: User | null,
  resetNoteRaw: string,
  onProgress?: (statusText: string) => void
): Promise<GlobalResetExecutionResult> {
  if (!user || !(await verifyAdminAccessOnServer(user))) {
    throw new Error(
      'Accesso negato: solo l’amministratore autorizzato con email verificata può eseguire l’azzeramento globale.'
    );
  }

  let deletedTournaments = 0;
  let deletedEntries = 0;
  let deletedFixtures = 0;

  onProgress?.('Eliminazione tornei Coppe Online, iscrizioni e calendario...');
  while (true) {
    let tournamentsSnap;
    try {
      tournamentsSnap = await getDocs(query(collection(db, 'cupTournaments'), limit(100)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'cupTournaments');
    }

    if (tournamentsSnap.empty) {
      break;
    }

    for (const tDoc of tournamentsSnap.docs) {
      deletedEntries += await deleteCollectionInBatches(
        collection(db, 'cupTournaments', tDoc.id, 'entries'),
        `cupTournaments/${tDoc.id}/entries`
      );
      deletedFixtures += await deleteCollectionInBatches(
        collection(db, 'cupTournaments', tDoc.id, 'fixtures'),
        `cupTournaments/${tDoc.id}/fixtures`
      );
    }

    try {
      const batch = writeBatch(db);
      for (const tDoc of tournamentsSnap.docs) {
        batch.delete(tDoc.ref);
      }
      await batch.commit();
      deletedTournaments += tournamentsSnap.size;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'cupTournaments');
    }

    if (tournamentsSnap.size < 100) {
      break;
    }
  }

  onProgress?.('Eliminazione sfide Coppe 1v1 online...');
  const deletedMatches = await deleteCollectionInBatches(
    collection(db, 'cupMatches'),
    'cupMatches'
  );

  onProgress?.('Eliminazione squadre Coppe iscritte online...');
  const deletedSquads = await deleteCollectionInBatches(
    collection(db, 'cupSquads'),
    'cupSquads'
  );

  onProgress?.('Invio segnale di azzeramento globale a tutti i dispositivi...');
  const cleanedNote =
    resetNoteRaw.trim().replace(/\s+/g, ' ').slice(0, 140) ||
    'Azzeramento globale campionati e coppe da Console';
  const safeNote = cleanedNote.length >= 2 ? cleanedNote : 'Reset globale';

  const controlRef = doc(db, GLOBAL_RESET_COLLECTION, GLOBAL_RESET_DOC_ID);
  let newEpoch = 1;

  try {
    newEpoch = await runTransaction(db, async (tx) => {
      const snap = await tx.get(controlRef);
      if (!snap.exists()) {
        tx.set(controlRef, {
          resetEpoch: 1,
          resetNote: safeNote,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
        return 1;
      }
      const prevEpochRaw = (snap.data() as RawGlobalResetDoc).resetEpoch;
      const prevEpoch =
        typeof prevEpochRaw === 'number' && Number.isFinite(prevEpochRaw)
          ? Math.floor(prevEpochRaw)
          : 0;
      const nextEpoch = Math.max(1, prevEpoch + 1);
      tx.update(controlRef, {
        resetEpoch: nextEpoch,
        resetNote: safeNote,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      return nextEpoch;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, GLOBAL_RESET_DOC_PATH);
  }

  return {
    deletedTournaments,
    deletedEntries,
    deletedFixtures,
    deletedMatches,
    deletedSquads,
    newEpoch,
  };
}
