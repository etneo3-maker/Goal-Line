import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
  verifyAdminAccessOnServer,
} from '../firebase';
import {
  buildInitialKnockoutStage,
  computeCupStageDeadlineMs,
  CUP_MAX_TEAMS,
  CupTournamentDoc,
  CupTournamentEntryDoc,
} from './cupTournament';

export const APP_CONTROL_COLLECTION = 'appControl';
export const CUP_CONFIG_DOC_ID = 'cupConfig';
export const CUP_CONFIG_DOC_PATH = 'appControl/cupConfig';

export interface CupConfigState {
  maxTeamsPerCup: number;
  updatedByUid: string;
  updatedAtMs: number | null;
}

interface RawCupConfigDoc {
  maxTeamsPerCup?: unknown;
  updatedByUid?: unknown;
  updatedAt?: Timestamp | null;
}

export function normalizeCupMaxTeams(value: number): number {
  if (!Number.isFinite(value)) return CUP_MAX_TEAMS;
  return Math.max(2, Math.min(CUP_MAX_TEAMS, Math.floor(value)));
}

function parseCupConfigDoc(data: RawCupConfigDoc | undefined): CupConfigState {
  if (!data) {
    return { maxTeamsPerCup: CUP_MAX_TEAMS, updatedByUid: '', updatedAtMs: null };
  }
  const rawMax =
    typeof data.maxTeamsPerCup === 'number' && Number.isFinite(data.maxTeamsPerCup)
      ? normalizeCupMaxTeams(data.maxTeamsPerCup)
      : CUP_MAX_TEAMS;
  return {
    maxTeamsPerCup: rawMax,
    updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : '',
    updatedAtMs:
      data.updatedAt && typeof data.updatedAt.toMillis === 'function'
        ? data.updatedAt.toMillis()
        : null,
  };
}

export function subscribeToCupConfig(
  onChange: (state: CupConfigState) => void,
  onError?: (friendlyMessage: string) => void
): () => void {
  const ref = doc(db, APP_CONTROL_COLLECTION, CUP_CONFIG_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onChange({ maxTeamsPerCup: CUP_MAX_TEAMS, updatedByUid: '', updatedAtMs: null });
        return;
      }
      onChange(parseCupConfigDoc(snap.data() as RawCupConfigDoc));
    },
    (err) => {
      const msg = reportFirestoreError(err, OperationType.GET, CUP_CONFIG_DOC_PATH);
      onError?.(msg);
    }
  );
}

export async function saveAdminCupConfig(
  user: User | null,
  maxTeamsRaw: number
): Promise<number> {
  if (!user || !(await verifyAdminAccessOnServer(user))) {
    throw new Error(
      'Accesso negato: solo l’amministratore verificato può modificare la capienza dei tornei Coppa.'
    );
  }
  const maxTeamsPerCup = normalizeCupMaxTeams(maxTeamsRaw);
  const ref = doc(db, APP_CONTROL_COLLECTION, CUP_CONFIG_DOC_ID);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        maxTeamsPerCup,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        maxTeamsPerCup,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, CUP_CONFIG_DOC_PATH);
  }

  return maxTeamsPerCup;
}

export async function fetchAdminOpenCupTournaments(
  user: User | null
): Promise<CupTournamentDoc[]> {
  if (!user || !(await verifyAdminAccessOnServer(user))) {
    throw new Error('Accesso negato: lettura gestione tornei riservata all’amministratore.');
  }

  const path = 'cupTournaments';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'REGISTRATION'),
      limit(30)
    );
    const snap = await getDocs(q);
    const list: CupTournamentDoc[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CupTournamentDoc, 'id'>),
    }));
    list.sort((a, b) => b.editionNumber - a.editionNumber);
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminUpdateOpenTournamentMaxTeams(
  user: User | null,
  tournamentId: string,
  newMaxTeamsRaw: number
): Promise<'UPDATED' | 'LAUNCHED'> {
  if (!user || !(await verifyAdminAccessOnServer(user))) {
    throw new Error(
      'Accesso negato: solo l’amministratore può cambiare il numero di squadre di un torneo.'
    );
  }
  const requestedMax = normalizeCupMaxTeams(newMaxTeamsRaw);
  const tournamentRef = doc(db, 'cupTournaments', tournamentId);
  const path = `cupTournaments/${tournamentId}`;

  const snap = await getDoc(tournamentRef);
  if (!snap.exists()) {
    throw new Error('Torneo non trovato.');
  }
  const current = snap.data() as CupTournamentDoc;
  if (current.status !== 'REGISTRATION') {
    throw new Error('Questo torneo ha già chiuso le iscrizioni.');
  }
  if (requestedMax < current.enrolledCount) {
    throw new Error(
      `Ci sono già ${current.enrolledCount} squadre iscritte: il limite non può essere inferiore a ${current.enrolledCount}.`
    );
  }

  // If the new cap equals already-enrolled squads (>= 2), launch immediately into the knockout bracket
  if (requestedMax === current.enrolledCount && current.enrolledCount >= 2) {
    await adminForceStartTournament(user, { ...current, id: tournamentId });
    return 'LAUNCHED';
  }

  try {
    await runTransaction(db, async (tx) => {
      const freshSnap = await tx.get(tournamentRef);
      if (!freshSnap.exists()) return;
      const tData = freshSnap.data() as CupTournamentDoc;
      if (tData.status !== 'REGISTRATION' || requestedMax < tData.enrolledCount) {
        throw new Error('Impossibile aggiornare la capienza: stato torneo cambiato.');
      }
      tx.update(tournamentRef, {
        maxTeams: requestedMax,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('Impossibile aggiornare')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return 'UPDATED';
}

export async function adminForceStartTournament(
  user: User | null,
  tournament: CupTournamentDoc
): Promise<boolean> {
  if (!user || !(await verifyAdminAccessOnServer(user))) {
    throw new Error(
      'Accesso negato: solo l’amministratore verificato può chiudere anticipatamente le iscrizioni.'
    );
  }
  if (tournament.status !== 'REGISTRATION' || tournament.enrolledCount < 2) {
    return false;
  }

  const tournamentRef = doc(db, 'cupTournaments', tournament.id);
  const path = `cupTournaments/${tournament.id}`;
  const sundayDeadlineMs = computeCupStageDeadlineMs(Date.now());

  try {
    const entriesSnap = await getDocs(
      collection(db, 'cupTournaments', tournament.id, 'entries')
    );
    const freshEntries: CupTournamentEntryDoc[] = entriesSnap.docs.map((d) => ({
      ...(d.data() as CupTournamentEntryDoc),
      id: d.id,
      squadId: d.id,
    }));
    const initialStage = buildInitialKnockoutStage(freshEntries);
    if (!initialStage) return false;

    let started = false;
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(tournamentRef);
      if (!snap.exists()) return;
      const tData = snap.data() as CupTournamentDoc;
      if (
        tData.status !== 'REGISTRATION' ||
        tData.enrolledCount < 2 ||
        tData.enrolledCount !== freshEntries.length
      ) {
        return;
      }
      tx.update(tournamentRef, {
        status: initialStage.status,
        maxTeams: tData.enrolledCount,
        roundDeadlineMs: sundayDeadlineMs,
        [initialStage.teamsField]: initialStage.teamIds,
        updatedAt: serverTimestamp(),
      });
      started = true;
    });
    return started;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
