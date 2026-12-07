import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  Hash,
  KeyRound,
  LogIn,
  ShieldCheck,
  Terminal,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  loadRememberedNick,
  loginPlayerWithNickAndPassword,
  normalizeNickKey,
  PlayerCounterState,
  RegisteredPlayerSession,
  registerPlayerWithNickAndPassword,
  validateNickInput,
  validatePasswordInput,
} from '../utils/playerAuth';

interface PlayerAuthGateProps {
  counterState: PlayerCounterState;
  onAuthenticated: (session: RegisteredPlayerSession) => void;
  onOpenGuide: () => void;
  onOpenPrivacy?: () => void;
  onOpenAdminConsole?: () => void;
}

type AuthMode = 'REGISTER' | 'LOGIN';

export const PlayerAuthGate: React.FC<PlayerAuthGateProps> = ({
  counterState,
  onAuthenticated,
  onOpenGuide,
  onOpenPrivacy,
  onOpenAdminConsole,
}) => {
  const rememberedNick = useMemo(() => loadRememberedNick(), []);
  const [mode, setMode] = useState<AuthMode>(() =>
    rememberedNick.trim().length >= 2 ? 'LOGIN' : 'REGISTER'
  );
  const [nick, setNick] = useState<string>(rememberedNick);
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [stayLoggedIn, setStayLoggedIn] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    setPassword('');
    setConfirmPassword('');
  }, [mode]);

  const previewNickKey = useMemo(() => normalizeNickKey(nick), [nick]);
  const nextProgressiveNumber = Math.max(1, counterState.totalRegistered + 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const nickCheck = validateNickInput(nick);
    if (!nickCheck.valid) {
      setErrorMsg(nickCheck.error ?? 'Nick non valido.');
      return;
    }

    const passCheck = validatePasswordInput(password);
    if (!passCheck.valid) {
      setErrorMsg(passCheck.error ?? 'Password non valida.');
      return;
    }

    if (mode === 'REGISTER' && password !== confirmPassword) {
      setErrorMsg('Le due password non coincidono. Ricontrolla prima di confermare.');
      return;
    }

    setSubmitting(true);
    try {
      const session =
        mode === 'REGISTER'
          ? await registerPlayerWithNickAndPassword({
              nick: nickCheck.nick,
              password,
              stayLoggedIn,
            })
          : await loginPlayerWithNickAndPassword({
              nick: nickCheck.nick,
              password,
              stayLoggedIn,
            });
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossibile completare l’operazione. Controlla la connessione e riprova.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B121C] text-slate-100 flex flex-col items-center px-3 py-6 sm:px-6 overflow-y-auto">
      <div className="w-full max-w-lg my-auto space-y-4">
        {/* Top Wordmark & Global Registration Counter Banner */}
        <div className="bg-[#111B27] border border-slate-800 rounded-xl p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-white leading-none">
                GOAL LINE
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
                Accesso Player · Iscrizione obbligatoria prima di iniziare
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenPrivacy && (
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  Privacy
                </button>
              )}
              <button
                type="button"
                onClick={onOpenGuide}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                Guida
              </button>
            </div>
          </div>

          {/* Global Registered Player Counter & Cup Capacity Reference */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#0D1520] border border-slate-800 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                Player Iscritti
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-white">
                {counterState.totalRegistered}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400 truncate min-h-[16px]">
                {counterState.lastNick
                  ? `Ultimo: #${counterState.totalRegistered} ${counterState.lastNick}`
                  : 'Registro attivo online'}
              </div>
            </div>

            <div className="bg-[#0D1520] border border-amber-500/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                {mode === 'REGISTER' ? (
                  <>
                    <Hash className="w-3.5 h-3.5 shrink-0" />
                    Prossimo N°
                  </>
                ) : (
                  <>
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    Posti Coppa
                  </>
                )}
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-amber-300">
                {mode === 'REGISTER' ? `#${nextProgressiveNumber}` : '40 / lega'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                {mode === 'REGISTER'
                  ? 'Numero progressivo unico'
                  : 'Golden · Silver · Bronze'}
              </div>
            </div>
          </div>

          {/* Tabs: Nuova Iscrizione vs Accedi */}
          <div
            role="tablist"
            aria-label="Modalità accesso Player"
            className="grid grid-cols-2 gap-1.5 p-1 bg-[#0B121C] border border-slate-800 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'REGISTER'}
              onClick={() => setMode('REGISTER')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                mode === 'REGISTER'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              Nuova Iscrizione
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'LOGIN'}
              onClick={() => setMode('LOGIN')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                mode === 'LOGIN'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              Accedi (Già Iscritto)
            </button>
          </div>

          {/* Info Note */}
          <p className="text-xs text-slate-300 leading-relaxed">
            {mode === 'REGISTER' ? (
              <>
                Scegli un <span className="font-semibold text-white">Nick</span> univoco e una{' '}
                <span className="font-semibold text-white">password</span>. Riceverai il tuo{' '}
                <span className="font-semibold text-amber-300">
                  numero progressivo di iscrizione
                </span>{' '}
                e userai Nick e password per accedere alle sessioni successive.
              </>
            ) : (
              <>
                Inserisci il <span className="font-semibold text-white">Nick</span> e la{' '}
                <span className="font-semibold text-white">password</span> scelti al momento
                dell’iscrizione per riprendere Campionati e Coppe.
              </>
            )}
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="player-gate-nick"
                className="block text-xs font-semibold text-slate-200 mb-1"
              >
                Nick Player
              </label>
              <input
                id="player-gate-nick"
                type="text"
                autoComplete="username"
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                maxLength={24}
                placeholder="Es. Bomber99"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#0D1520] border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <div className="mt-1 text-[11px] font-mono text-slate-400 min-h-[16px]">
                {nick.trim().length > 0 ? (
                  <>
                    Identificativo univoco:{' '}
                    <span className="text-slate-200">
                      {previewNickKey || 'non valido'}
                    </span>
                  </>
                ) : (
                  <span className="text-slate-500">
                    Caratteri ammessi: lettere, numeri, spazi o _
                  </span>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="player-gate-password"
                className="block text-xs font-semibold text-slate-200 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="player-gate-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'REGISTER' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  maxLength={72}
                  placeholder="Almeno 6 caratteri"
                  required
                  className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#0D1520] border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                  aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'REGISTER' && (
              <div>
                <label
                  htmlFor="player-gate-confirm-password"
                  className="block text-xs font-semibold text-slate-200 mb-1"
                >
                  Conferma Password
                </label>
                <input
                  id="player-gate-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  maxLength={72}
                  placeholder="Ripeti la password"
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0D1520] border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}

            <label className="flex items-center gap-2.5 text-xs text-slate-300 select-none cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={stayLoggedIn}
                onChange={(e) => setStayLoggedIn(e.target.checked)}
                className="w-4 h-4 rounded border-slate-600 bg-[#0D1520] accent-amber-500 cursor-pointer"
              />
              <span>Resta connesso automaticamente su questo dispositivo</span>
            </label>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-lg border border-rose-500/60 bg-rose-500/15 text-rose-100 text-xs leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3 px-4 rounded-lg font-bold text-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                mode === 'REGISTER'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {submitting
                ? mode === 'REGISTER'
                  ? 'Registrazione e assegnazione numero in corso...'
                  : 'Verifica credenziali in corso...'
                : mode === 'REGISTER'
                ? `Iscriviti e Ricevi il N° #${nextProgressiveNumber}`
                : 'Accedi al Gioco'}
            </button>
          </form>

          <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              La password protegge il tuo Nick con verifica cifrata su server: non viene mai salvata in chiaro sul dispositivo.
            </span>
          </div>
        </div>

        {onOpenAdminConsole && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onOpenAdminConsole}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#111B27] hover:bg-slate-800 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5 text-amber-400" />
              Console Admin
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
