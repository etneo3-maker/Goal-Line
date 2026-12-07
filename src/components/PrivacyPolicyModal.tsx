import React from 'react';
import { Database, Lock, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';

interface PrivacyPolicyModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#0F1824] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-[#0B121C]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="privacy-policy-title"
                className="font-display text-lg sm:text-xl font-extrabold text-white"
              >
                Informativa Privacy, Dati & Fair Play
              </h2>
              <p className="text-[11px] text-slate-400">
                Goal Line · Calcio da Tavolo · Trasparenza e protezione account
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi informativa privacy"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <section className="bg-[#0B121C] border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-400 shrink-0" />
              1. Dati raccolti e salvataggi
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              <li>
                <strong className="text-white">Account Player:</strong> al momento dell’iscrizione scegli un <strong className="text-white">Nick</strong> pubblico e una <strong className="text-white">password</strong>. La password non viene mai salvata in chiaro né su dispositivo né sul server, ma protetta tramite verifica crittografica (PBKDF2 / SHA-256).
              </li>
              <li>
                <strong className="text-white">Numero progressivo:</strong> viene assegnato un numero univoco crescente per la gestione dei posti nelle Coppe online.
              </li>
              <li>
                <strong className="text-white">Email facoltativa (solo Coppe):</strong> se inserisci facoltativamente un indirizzo email nel Profilo Coppa, questo resta salvato nel tuo profilo privato ed è accessibile esclusivamente a te, mai visibile agli altri giocatori.
              </li>
              <li>
                <strong className="text-white">Dati di gioco:</strong> campionati offline, classifiche e personalizzazioni restano memorizzati localmente sul dispositivo; i nomi delle squadre qualificate, gli stemmi e i risultati delle Coppe online sono visibili agli altri partecipanti.
              </li>
            </ul>
          </section>

          <section className="bg-[#0B121C] border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              2. Finalità, sicurezza e nessuna cessione dati
            </h3>
            <p>
              I dati vengono trattati tramite infrastruttura Google Firebase (Authentication e Cloud Firestore) esclusivamente per consentire l’accesso al tuo profilo su più dispositivi, prevenire duplicazioni dei Nick e gestire i tornei online. Non vendiamo né cediamo i tuoi dati personali a terze parti per profilazione pubblicitaria.
            </p>
          </section>

          <section className="bg-[#0B121C] border border-emerald-500/35 rounded-xl p-4 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
              3. Eliminazione Account e Dati (Diritto alla cancellazione)
            </h3>
            <p>
              Puoi eliminare definitivamente il tuo account Player, la password, le squadre pubblicate, le sfide aperte e i dati locali in qualsiasi momento direttamente dall’app:
            </p>
            <p className="text-emerald-200 font-medium">
              Dopo l’accesso, tocca il tuo badge <span className="font-mono text-amber-300">#N° Nick</span> nella barra superiore → inserisci la password attuale → scrivi <span className="font-mono text-white">ELIMINA</span> → conferma.
            </p>
          </section>

          <section className="bg-[#0B121C] border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-sky-400 shrink-0" />
              4. Regole Fair Play e contenuti generati dagli utenti
            </h3>
            <p>
              I Nick e i nomi personalizzati delle squadre visibili nei tornei online devono rispettare il rispetto reciproco: sono bloccati linguaggio offensivo, link esterni e caratteri non sicuri. È vietato alterare artificialmente i risultati o i punteggi delle competizioni online.
            </p>
          </section>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-[#0B121C] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Ho capito
          </button>
        </div>
      </div>
    </div>
  );
};
