import React, { useEffect, useState } from 'react';
import { AlertTriangle, KeyRound, Loader2, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import {
  deleteCurrentPlayerAccount,
  RegisteredPlayerSession,
} from '../utils/playerAuth';

interface PlayerAccountModalProps {
  open: boolean;
  onClose: () => void;
  session: RegisteredPlayerSession;
  onAccountDeleted: () => void;
  onOpenPrivacy?: () => void;
}

const CONFIRM_DELETE_WORD = 'ELIMINA';

export const PlayerAccountModal: React.FC<PlayerAccountModalProps> = ({
  open,
  onClose,
  session,
  onAccountDeleted,
  onOpenPrivacy,
}) => {
  const [password, setPassword] = useState('');
  const [confirmWord, setConfirmWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setPassword('');
      setConfirmWord('');
      setErrorMsg(null);
    }
  }, [open]);

  if (!open) return null;

  const canConfirm =
    password.length >= 6 &&
    confirmWord.trim().toUpperCase() === CONFIRM_DELETE_WORD &&
    !busy;

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await deleteCurrentPlayerAccount({
        nickKey: session.nickKey,
        password,
      });
      onAccountDeleted();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossibile eliminare l’account in questo momento. Riprova.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-md bg-[#0F1824] border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-300">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="player-account-modal-title"
                className="font-display text-xl font-extrabold text-white"
              >
                Account Player #{session.registrationNumber}
              </h2>
              <p className="text-xs font-mono text-slate-400">
                Nick: <span className="text-white font-semibold">{session.nick}</span> ({session.nickKey})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Chiudi finestra account"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#0B121C] border border-slate-800 rounded-xl p-3 flex items-start gap-2.5 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div>
              Il tuo Nick e il tuo numero progressivo <strong className="text-amber-300">#{session.registrationNumber}</strong> ti identificano su qualsiasi dispositivo inserendo Nick e password.
            </div>
            {onOpenPrivacy && (
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 font-medium cursor-pointer"
              >
                Leggi Informativa Privacy & Dati
              </button>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => void handleDelete(e)}
          className="rounded-xl border border-rose-500/50 bg-rose-950/20 p-4 space-y-3"
        >
          <div className="flex items-start gap-2 text-xs text-rose-100">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-white">Eliminazione Permanente Account</div>
              <p className="text-rose-200/90 leading-relaxed">
                Cancella definitivamente il tuo Nick, la password di accesso, il profilo online, le squadre pubblicate e i dati salvati su questo dispositivo. L’operazione è irreversibile.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="delete-account-password"
              className="block text-[11px] font-mono text-slate-300 mb-1"
            >
              Conferma la tua Password attuale
            </label>
            <div className="relative">
              <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="delete-account-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                placeholder="Password del tuo account"
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0B121C] border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-400"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="delete-account-confirm-word"
              className="block text-[11px] font-mono text-amber-200 mb-1"
            >
              Scrivi <strong className="text-white">{CONFIRM_DELETE_WORD}</strong> per confermare
            </label>
            <input
              id="delete-account-confirm-word"
              type="text"
              value={confirmWord}
              onChange={(e) => setConfirmWord(e.target.value)}
              disabled={busy}
              placeholder={CONFIRM_DELETE_WORD}
              className="w-full px-3 py-2 rounded-lg bg-[#0B121C] border border-rose-500/60 text-xs font-mono uppercase text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
            />
          </div>

          {errorMsg && (
            <div className="px-3 py-2 rounded-lg bg-rose-600/25 border border-rose-400 text-xs text-rose-100">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={!canConfirm}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Trash2 className="w-4 h-4 shrink-0" />
            )}
            <span>
              {busy ? 'Eliminazione account in corso...' : 'Elimina Definitivamente il Mio Account'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
