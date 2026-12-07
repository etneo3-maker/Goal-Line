import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  auth,
  formatAuthErrorMessage,
  getCachedVerifiedAdminStatus,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
  verifyAdminAccessOnServer,
} from '../firebase';
import { CUP_TIER_META } from '../utils/championship';
import {
  adminForceStartTournament,
  adminUpdateOpenTournamentMaxTeams,
  CupConfigState,
  fetchAdminOpenCupTournaments,
  normalizeCupMaxTeams,
  saveAdminCupConfig,
  subscribeToCupConfig,
} from '../utils/cupConfig';
import { CUP_MAX_TEAMS, CupTournamentDoc } from '../utils/cupTournament';
import {
  executeGlobalChampionshipAndCupReset,
  fetchOnlineCupInventoryCounts,
  GlobalResetControlState,
  GlobalResetExecutionResult,
  OnlineCupInventoryCounts,
} from '../utils/globalReset';
import {
  fetchPlayerDirectoryList,
  PlayerCounterState,
  PlayerDirectoryEntry,
} from '../utils/playerAuth';

interface AdminConsoleModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  controlState: GlobalResetControlState | null;
  playerCounterState?: PlayerCounterState;
  onGlobalResetExecuted: (result: GlobalResetExecutionResult) => void;
  onAdminStatusVerified?: (verified: boolean) => void;
}

const CONFIRM_PHRASE = 'AZZERA TUTTO';

export const AdminConsoleModal: React.FC<AdminConsoleModalProps> = ({
  open,
  onClose,
  user,
  controlState,
  playerCounterState,
  onGlobalResetExecuted,
  onAdminStatusVerified,
}) => {
  const [isAdmin, setIsAdmin] = useState<boolean>(() =>
    getCachedVerifiedAdminStatus(user)
  );
  const [adminCheckPending, setAdminCheckPending] = useState<boolean>(false);

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [inventory, setInventory] = useState<OnlineCupInventoryCounts | null>(null);
  const [directoryEntries, setDirectoryEntries] = useState<PlayerDirectoryEntry[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState<string | null>(null);

  const [resetNote, setResetNote] = useState(
    'Azzeramento globale campionati e coppe da Console'
  );
  const [confirmText, setConfirmText] = useState('');
  const [executing, setExecuting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [execResult, setExecResult] = useState<GlobalResetExecutionResult | null>(null);

  const [cupConfig, setCupConfig] = useState<CupConfigState>({
    maxTeamsPerCup: CUP_MAX_TEAMS,
    updatedByUid: '',
    updatedAtMs: null,
  });
  const [draftMaxTeams, setDraftMaxTeams] = useState<number>(CUP_MAX_TEAMS);
  const [savingCupConfig, setSavingCupConfig] = useState(false);
  const [cupConfigMsg, setCupConfigMsg] = useState<string | null>(null);
  const [cupConfigErr, setCupConfigErr] = useState<string | null>(null);

  const [openTournaments, setOpenTournaments] = useState<CupTournamentDoc[]>([]);
  const [tournamentDraftMax, setTournamentDraftMax] = useState<Record<string, number>>({});
  const [tournamentBusyId, setTournamentBusyId] = useState<string | null>(null);
  const [tournamentMsg, setTournamentMsg] = useState<string | null>(null);
  const [tournamentErr, setTournamentErr] = useState<string | null>(null);

  const refreshInventory = useCallback(async () => {
    if (!isAdmin || !user) return;
    setInventoryLoading(true);
    setInventoryError(null);
    try {
      const [counts, directory, openTours] = await Promise.all([
        fetchOnlineCupInventoryCounts(user),
        fetchPlayerDirectoryList(500),
        fetchAdminOpenCupTournaments(user),
      ]);
      setInventory(counts);
      setDirectoryEntries(directory);
      setOpenTournaments(openTours);
      setTournamentDraftMax((prev) => {
        const next: Record<string, number> = {};
        for (const t of openTours) {
          next[t.id] = prev[t.id] ?? t.maxTeams;
        }
        return next;
      });
    } catch (err) {
      setInventoryError(
        err instanceof Error ? err.message : 'Impossibile leggere lo stato delle Coppe online.'
      );
    } finally {
      setInventoryLoading(false);
    }
  }, [isAdmin, user]);

  useEffect(() => {
    if (!open || !user) return;
    const unsub = subscribeToCupConfig((cfg) => {
      setCupConfig(cfg);
      setDraftMaxTeams(cfg.maxTeamsPerCup);
    });
    return () => unsub();
  }, [open, user]);

  const activeUid = user?.uid ?? null;
  const activeIsAnon = user?.isAnonymous ?? true;
  const activeEmailVerified = user?.emailVerified ?? false;

  useEffect(() => {
    let cancelled = false;
    if (!user || activeIsAnon || !activeEmailVerified) {
      setIsAdmin(false);
      setAdminCheckPending(false);
      onAdminStatusVerified?.(false);
      return;
    }

    setAdminCheckPending(true);
    void verifyAdminAccessOnServer(user).then((verified) => {
      if (cancelled) return;
      setIsAdmin(verified);
      setAdminCheckPending(false);
      onAdminStatusVerified?.(verified);
    });

    return () => {
      cancelled = true;
    };
  }, [open, user, activeUid, activeIsAnon, activeEmailVerified, onAdminStatusVerified]);

  useEffect(() => {
    if (!open) {
      setConfirmText('');
      setProgressText(null);
      setExecError(null);
      setCupConfigMsg(null);
      setCupConfigErr(null);
      setTournamentMsg(null);
      setTournamentErr(null);
      return;
    }
    if (isAdmin) {
      void refreshInventory();
    }
  }, [open, isAdmin, refreshInventory]);

  if (!open) return null;

  const handleAdminGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const loggedUser = await signInWithGoogle();
      const targetUser = loggedUser ?? auth.currentUser;
      const verified = await verifyAdminAccessOnServer(targetUser, true);
      setIsAdmin(verified);
      onAdminStatusVerified?.(verified);
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminGoogleRedirect = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
      setAuthBusy(false);
    }
  };

  const handleAdminSignOut = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOutUser();
      setIsAdmin(false);
      onAdminStatusVerified?.(false);
      setInventory(null);
      setExecResult(null);
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const isConfirmed = confirmText.trim().toUpperCase() === CONFIRM_PHRASE;

  const handleRunGlobalReset = async () => {
    if (!isAdmin || !user || !isConfirmed || executing) return;
    setExecuting(true);
    setExecError(null);
    setExecResult(null);
    setProgressText('Avvio procedura di azzeramento globale...');
    try {
      const result = await executeGlobalChampionshipAndCupReset(
        user,
        resetNote,
        (msg) => setProgressText(msg)
      );
      setExecResult(result);
      setConfirmText('');
      setProgressText(null);
      onGlobalResetExecuted(result);
      void refreshInventory();
    } catch (err) {
      setExecError(
        err instanceof Error
          ? err.message
          : 'Errore durante l’azzeramento globale su database/dispositivi.'
      );
      setProgressText(null);
    } finally {
      setExecuting(false);
    }
  };

  const handleSaveCupCapacity = async () => {
    if (!isAdmin || !user || savingCupConfig) return;
    setSavingCupConfig(true);
    setCupConfigMsg(null);
    setCupConfigErr(null);
    try {
      const saved = await saveAdminCupConfig(user, draftMaxTeams);
      setDraftMaxTeams(saved);
      setCupConfigMsg(
        saved === CUP_MAX_TEAMS
          ? `Capienza standard ripristinata a ${CUP_MAX_TEAMS} squadre per le nuove Coppe.`
          : `Capienza ridotta salvata: le nuove Coppe partiranno a ${saved} squadre (solo Admin).`
      );
    } catch (err) {
      setCupConfigErr(
        err instanceof Error ? err.message : 'Impossibile salvare la capienza Coppe.'
      );
    } finally {
      setSavingCupConfig(false);
    }
  };

  const handleApplyTournamentCap = async (t: CupTournamentDoc) => {
    if (!isAdmin || !user || tournamentBusyId) return;
    const desired = normalizeCupMaxTeams(tournamentDraftMax[t.id] ?? t.maxTeams);
    setTournamentBusyId(t.id);
    setTournamentMsg(null);
    setTournamentErr(null);
    try {
      const outcome = await adminUpdateOpenTournamentMaxTeams(user, t.id, desired);
      setTournamentMsg(
        outcome === 'LAUNCHED'
          ? `${CUP_TIER_META[t.cupTier].name} Ed. #${t.editionNumber}: limite raggiunto (${t.enrolledCount}/${desired}), tabellone avviato!`
          : `${CUP_TIER_META[t.cupTier].name} Ed. #${t.editionNumber}: limite aggiornato a ${desired} squadre.`
      );
      await refreshInventory();
    } catch (err) {
      setTournamentErr(
        err instanceof Error ? err.message : 'Impossibile aggiornare il limite del torneo.'
      );
    } finally {
      setTournamentBusyId(null);
    }
  };

  const handleAdminForceStartSingle = async (t: CupTournamentDoc) => {
    if (!isAdmin || !user || tournamentBusyId) return;
    setTournamentBusyId(t.id);
    setTournamentMsg(null);
    setTournamentErr(null);
    try {
      const ok = await adminForceStartTournament(user, t);
      setTournamentMsg(
        ok
          ? `${CUP_TIER_META[t.cupTier].name} Ed. #${t.editionNumber} chiusa dall’Admin e avviata con ${t.enrolledCount} squadre.`
          : `Impossibile avviare ${CUP_TIER_META[t.cupTier].name} Ed. #${t.editionNumber} (servono almeno 2 squadre iscritte).`
      );
      await refreshInventory();
    } catch (err) {
      setTournamentErr(
        err instanceof Error ? err.message : 'Errore durante l’avvio anticipato del torneo.'
      );
    } finally {
      setTournamentBusyId(null);
    }
  };

  const handleAdminForceStartAll = async () => {
    if (!isAdmin || !user || tournamentBusyId) return;
    const ready = openTournaments.filter((t) => t.enrolledCount >= 2);
    if (ready.length === 0) return;
    setTournamentBusyId('ALL');
    setTournamentMsg(null);
    setTournamentErr(null);
    try {
      let launched = 0;
      for (const t of ready) {
        const ok = await adminForceStartTournament(user, t);
        if (ok) launched += 1;
      }
      setTournamentMsg(
        launched > 0
          ? `Avviate dall’Admin ${launched} Coppe con le squadre attualmente iscritte.`
          : 'Nessun torneo avviato.'
      );
      await refreshInventory();
    } catch (err) {
      setTournamentErr(
        err instanceof Error ? err.message : 'Errore durante l’avvio dei tornei.'
      );
    } finally {
      setTournamentBusyId(null);
    }
  };

  const formattedLastReset =
    controlState?.updatedAtMs != null
      ? new Date(controlState.updatedAtMs).toLocaleString('it-IT', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Nessun azzeramento globale registrato';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-console-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#0F1824] border-2 border-amber-400/70 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-md">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="admin-console-title"
                className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-wide"
              >
                Console Amministratore
              </h2>
              <p className="text-xs text-slate-400">
                Controllo esclusivo Admin: capienza Coppe (&le; 40), registro iscritti e reset globale
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={executing}
            aria-label="Chiudi console"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Gate */}
        <div className="bg-[#0B121C] border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              {isAdmin ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
              )}
              <div className="text-xs">
                <div className="font-semibold text-white">
                  {adminCheckPending
                    ? 'Verifica autorizzazione Admin su server in corso...'
                    : isAdmin
                    ? 'Amministratore verificato'
                    : user && !user.isAnonymous
                    ? 'Account Google non autorizzato ai comandi Admin'
                    : 'Sessione giocatore ospite / non autenticata come Admin'}
                </div>
                <div className="text-slate-400 text-[11px]">
                  {isAdmin
                    ? 'Console abilitata a capienza Coppe e comando di reset globale.'
                    : 'Accesso controllato lato server: i giocatori normali non possono modificare o azzerare i tornei.'}
                </div>
              </div>
            </div>

            {user && !user.isAnonymous ? (
              <button
                type="button"
                onClick={handleAdminSignOut}
                disabled={authBusy || executing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Esci / Cambia Account
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAdminGoogleLogin}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {authBusy ? 'Accesso...' : 'Accedi con Google Admin'}
                </button>
                <button
                  type="button"
                  onClick={handleAdminGoogleRedirect}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-200 text-xs cursor-pointer"
                >
                  Accesso alternativo
                </button>
              </div>
            )}
          </div>

          {authError && (
            <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
              {authError}
            </div>
          )}
        </div>

        {/* Live Global State */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="bg-[#0B121C] border border-emerald-500/40 rounded-xl p-3">
            <div className="text-[11px] font-mono text-emerald-300 flex items-center gap-1">
              <Users className="w-3 h-3 shrink-0" />
              Player Iscritti
            </div>
            <div className="font-display text-2xl font-extrabold text-emerald-300 tabular-nums mt-0.5">
              {playerCounterState?.totalRegistered ?? (isAdmin ? directoryEntries.length : '—')}
            </div>
          </div>
          <div className="bg-[#0B121C] border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] font-mono text-slate-400">Epoch Globale</div>
            <div className="font-display text-2xl font-extrabold text-amber-300 tabular-nums mt-0.5">
              #{controlState?.resetEpoch ?? 0}
            </div>
          </div>
          <div className="bg-[#0B121C] border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] font-mono text-slate-400">Tornei Coppe</div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums mt-0.5">
              {isAdmin ? (inventoryLoading ? '…' : inventory?.tournaments ?? '–') : '—'}
            </div>
          </div>
          <div className="bg-[#0B121C] border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] font-mono text-slate-400">Sfide 1v1</div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums mt-0.5">
              {isAdmin ? (inventoryLoading ? '…' : inventory?.matches ?? '–') : '—'}
            </div>
          </div>
          <div className="bg-[#0B121C] border border-slate-800 rounded-xl p-3">
            <div className="text-[11px] font-mono text-slate-400">Squadre Coppe</div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums mt-0.5">
              {isAdmin ? (inventoryLoading ? '…' : inventory?.squads ?? '–') : '—'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
          <span>
            Ultimo reset globale: <strong className="text-slate-200">{formattedLastReset}</strong>
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={() => void refreshInventory()}
              disabled={inventoryLoading || executing}
              className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-medium cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${inventoryLoading ? 'animate-spin' : ''}`} />
              Aggiorna conteggi
            </button>
          )}
        </div>

        {isAdmin && (
          <div className="bg-[#0B121C] border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-400" />
                Registro Progressivo Iscrizioni ({playerCounterState?.totalRegistered ?? directoryEntries.length})
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Capienza Coppe: {cupConfig.maxTeamsPerCup} posti / lega
              </span>
            </div>
            {directoryEntries.length === 0 ? (
              <div className="text-xs text-slate-400 py-1">
                {inventoryLoading
                  ? 'Caricamento registro iscritti...'
                  : 'Nessun Player iscritto finora.'}
              </div>
            ) : (
              <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                {directoryEntries.map((entry) => (
                  <div
                    key={entry.nickKey}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#111B27] border border-slate-800 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-amber-300 shrink-0">
                        #{entry.registrationNumber}
                      </span>
                      <span className="font-semibold text-white truncate">
                        {entry.nick}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                      {entry.createdAtMs
                        ? new Date(entry.createdAtMs).toLocaleDateString('it-IT', {
                            day: '2-digit',
                            month: '2-digit',
                          })
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Admin-Only Cup Capacity (< 40) & Early Tournament Closure */}
        {isAdmin && (
          <div className="bg-[#0B121C] border border-sky-500/50 rounded-xl p-3.5 sm:p-4 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-white">
                    Gestione Capienza Coppe &amp; Avvio Tornei (Solo Admin)
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Solo tu puoi stabilire un numero di squadre inferiore a {CUP_MAX_TEAMS} (da 2 a {CUP_MAX_TEAMS}) o chiudere anticipatamente le iscrizioni di una Coppa aperta. Nessun altro Player può modificare questa impostazione.
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 text-[11px] font-mono font-bold text-sky-200 shrink-0">
                Attuale: {cupConfig.maxTeamsPerCup}/{CUP_MAX_TEAMS}
              </span>
            </div>

            <div className="space-y-2 border-t border-slate-800/80 pt-3">
              <div className="text-[11px] font-mono text-slate-300">
                Limite squadre per le prossime edizioni Coppe (Golden · Silver · Bronze):
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[40, 32, 16, 8, 4, 2].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={savingCupConfig}
                    onClick={() => setDraftMaxTeams(preset)}
                    className={`px-2.5 py-1 rounded-md border text-xs font-mono font-bold cursor-pointer ${
                      draftMaxTeams === preset
                        ? 'bg-sky-500 border-sky-300 text-slate-950'
                        : 'bg-[#111B27] border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <input
                  type="number"
                  min={2}
                  max={CUP_MAX_TEAMS}
                  aria-label="Numero massimo squadre per Coppa"
                  value={draftMaxTeams}
                  onChange={(e) => setDraftMaxTeams(normalizeCupMaxTeams(Number(e.target.value)))}
                  disabled={savingCupConfig}
                  className="w-20 px-2.5 py-1 rounded-md bg-[#111B27] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveCupCapacity()}
                  disabled={savingCupConfig || draftMaxTeams === cupConfig.maxTeamsPerCup}
                  className="ml-auto px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  {savingCupConfig ? 'Salvataggio...' : 'Salva Limite Coppe'}
                </button>
              </div>
              {cupConfigMsg && (
                <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200">
                  {cupConfigMsg}
                </div>
              )}
              {cupConfigErr && (
                <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                  {cupConfigErr}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-slate-800/80 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-mono text-slate-300">
                  Tornei attualmente in fase di iscrizione ({openTournaments.length}):
                </div>
                {openTournaments.filter((t) => t.enrolledCount >= 2).length > 1 && (
                  <button
                    type="button"
                    disabled={tournamentBusyId !== null}
                    onClick={() => void handleAdminForceStartAll()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-[11px] cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Avvia Tutti i Pronti
                  </button>
                )}
              </div>

              {openTournaments.length === 0 ? (
                <div className="text-xs text-slate-400 py-1">
                  Nessuna Coppa aperta in iscrizione al momento.
                </div>
              ) : (
                <div className="space-y-2">
                  {openTournaments.map((t) => {
                    const draftCap = tournamentDraftMax[t.id] ?? t.maxTeams;
                    const isBusyThis = tournamentBusyId === t.id || tournamentBusyId === 'ALL';
                    return (
                      <div
                        key={t.id}
                        className="rounded-lg bg-[#111B27] border border-slate-800 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span className={CUP_TIER_META[t.cupTier].accentClass}>
                              {CUP_TIER_META[t.cupTier].name}
                            </span>
                            <span className="font-mono text-slate-400">Ed. #{t.editionNumber}</span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            Iscritte: <strong className="text-white">{t.enrolledCount}</strong> / {t.maxTeams} squadre
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={Math.max(2, t.enrolledCount)}
                            max={CUP_MAX_TEAMS}
                            aria-label={`Limite squadre ${t.id}`}
                            value={draftCap}
                            onChange={(e) =>
                              setTournamentDraftMax((prev) => ({
                                ...prev,
                                [t.id]: normalizeCupMaxTeams(Number(e.target.value)),
                              }))
                            }
                            disabled={isBusyThis}
                            className="w-16 px-2 py-1 rounded bg-[#0B121C] border border-slate-700 text-xs font-mono text-white"
                          />
                          <button
                            type="button"
                            disabled={isBusyThis || draftCap === t.maxTeams}
                            onClick={() => void handleApplyTournamentCap(t)}
                            className="px-2.5 py-1 rounded border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 text-sky-200 font-semibold text-[11px] cursor-pointer"
                          >
                            Imposta
                          </button>
                          <button
                            type="button"
                            disabled={isBusyThis || t.enrolledCount < 2}
                            onClick={() => void handleAdminForceStartSingle(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-[11px] cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            Avvia Ora
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {tournamentMsg && (
                <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200">
                  {tournamentMsg}
                </div>
              )}
              {tournamentErr && (
                <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                  {tournamentErr}
                </div>
              )}
            </div>
          </div>
        )}

        {inventoryError && (
          <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
            {inventoryError}
          </div>
        )}

        {/* Admin Reset Trigger Panel */}
        {isAdmin && (
          <div className="rounded-xl border-2 border-rose-500/80 bg-rose-950/30 p-4 space-y-3.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-100 space-y-1 leading-relaxed">
                <div className="font-bold text-sm text-white">
                  Azione irreversibile su tutti i dispositivi installati
                </div>
                <p>
                  Premendo il tasto evidenziato qui sotto verranno immediatamente azzerati:
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-rose-200">
                  <li>
                    <strong>Tutte le Coppe Online</strong> (Tornei fino a 40 squadre, tabelloni a 5 turni eliminatori, sfide 1v1 e squadre iscritte).
                  </li>
                  <li>
                    <strong>Tutti i Campionati di tutte le serie</strong>, classifiche, albi d’oro, albi record, storici e personalizzazioni Coppe su{' '}
                    <strong>ogni dispositivo installato</strong> (subito per quelli online, al prossimo avvio/connessione per quelli offline).
                  </li>
                </ul>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-mono text-slate-300">
                Nota interna reset (opzionale)
                <input
                  type="text"
                  maxLength={140}
                  value={resetNote}
                  onChange={(e) => setResetNote(e.target.value)}
                  disabled={executing}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-[#0B121C] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </label>

              <label className="block text-[11px] font-mono text-amber-200">
                Digita <strong className="text-white">{CONFIRM_PHRASE}</strong> per abilitare il tasto:
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={CONFIRM_PHRASE}
                  disabled={executing}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-[#0B121C] border border-rose-500/60 text-xs font-mono uppercase tracking-wider text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </label>
            </div>

            {progressText && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-400/50 text-xs text-amber-200">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{progressText}</span>
              </div>
            )}

            {execError && (
              <div className="px-3 py-2 rounded-lg bg-rose-600/25 border border-rose-400 text-xs text-rose-100">
                {execError}
              </div>
            )}

            {execResult && (
              <div className="flex items-start gap-2 px-3.5 py-3 rounded-lg bg-emerald-500/15 border border-emerald-400/60 text-xs text-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-emerald-300">
                    Azzeramento Globale completato · Epoch #{execResult.newEpoch}
                  </div>
                  <div className="mt-0.5 text-emerald-100/90">
                    Eliminati {execResult.deletedTournaments} tornei, {execResult.deletedEntries} iscrizioni,{' '}
                    {execResult.deletedFixtures} partite torneo, {execResult.deletedMatches} sfide 1v1 e{' '}
                    {execResult.deletedSquads} squadre online. Tutti i dispositivi installati riceveranno il reset automaticamente.
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleRunGlobalReset()}
              disabled={!isConfirmed || executing}
              className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-extrabold text-sm tracking-wide transition-all ${
                isConfirmed && !executing
                  ? 'bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white shadow-xl shadow-rose-700/40 ring-2 ring-amber-300 cursor-pointer'
                  : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
              }`}
            >
              {executing ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Trash2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {executing
                  ? 'Azzeramento globale in corso...'
                  : 'AZZERA TUTTI I CAMPIONATI E LE COPPE (TUTTI I DISPOSITIVI)'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
