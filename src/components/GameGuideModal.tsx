import React, { useEffect, useRef } from 'react';
import { BookOpen, X } from 'lucide-react';
import {
  formatSeriesMultiplier,
  LEVEL_CONFIG,
  TeamLevel,
} from '../data/teams';

interface GameGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const LEVELS: TeamLevel[] = [1, 2, 3, 4, 5];

const CHAPTERS = [
  { id: 'guida-campo', label: '01. Campo e Regole Base' },
  { id: 'guida-numeratore', label: '02. Numeratore (90)' },
  { id: 'guida-campionati', label: '03. Serie e Classifiche' },
  { id: 'guida-qualifiche', label: '04. Qualificazioni Coppe' },
  { id: 'guida-nomi', label: '05. Cambio Nome e Campionati' },
  { id: 'guida-tornei', label: '06. Coppe Online (Max 40 Squadre)' },
  { id: 'guida-palmares', label: '07. Palmarès e Campo 14→15' },
  { id: 'guida-speciali', label: '08. Le 5 Abilità Speciali' },
] as const;

export const GameGuideModal: React.FC<GameGuideModalProps> = ({ open, onClose }) => {
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const scrollToSection = (id: string) => {
    const container = scrollBodyRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`#${id}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-2 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#111B27] border border-slate-700/90 rounded-xl shadow-2xl overflow-hidden">
        {/* Sticky Document Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0E1724] border-b border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Allegato Ufficiale · Manuale Completo di Gioco</span>
            </div>
            <h2
              id="game-guide-title"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white mt-1"
            >
              Come si Gioca a Goal Line
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Tutto quello che serve sapere: campo di gioco, numeratore a 90 estrazioni, 5 abilità speciali, campionati, qualificazioni alle Coppe, cambio nome club, palmarès e vantaggio campo per 3 stagioni.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi guida"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Chapter Index Bar */}
        <nav
          aria-label="Indice manuale di gioco"
          className="px-4 sm:px-6 py-2.5 bg-[#0D1520] border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0"
        >
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => scrollToSection(ch.id)}
              className="px-2.5 py-1.5 rounded-md bg-[#111B27] border border-slate-800 hover:border-amber-400/60 text-[11px] font-medium text-slate-200 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {ch.label}
            </button>
          ))}
        </nav>

        {/* Scrollable Manual Body */}
        <div
          ref={scrollBodyRef}
          className="overflow-y-auto px-4 sm:px-7 py-6 space-y-8 text-sm text-slate-300 leading-relaxed"
        >
          {/* 01. Campo di gioco */}
          <section id="guida-campo" className="space-y-3 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-300">
              01. Il Campo di Gioco e Come si Segna un Goal
            </h3>
            <p>
              Goal Line è un gioco di calcio da tavolo strategico in cui due squadre si affrontano su un campo numerato con al centro la casella di partenza <strong className="text-white">0</strong>. La squadra di <strong className="text-white">Casa</strong> attacca verso <strong className="text-amber-300">Destra (→)</strong>, mentre la squadra <strong className="text-white">Ospite</strong> attacca verso <strong className="text-sky-300">Sinistra (←)</strong>.
            </p>
            <div className="bg-[#0D1520] border border-slate-800/90 rounded-lg p-4 space-y-2.5">
              <p className="font-semibold text-white">
                Lunghezza del campo e regola dello scarto di livello:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-white">Campo base (14–15):</strong> la propria metà campo difensiva va dallo <strong className="text-white">0</strong> alla casella <strong className="text-white">14</strong>; la linea del goal si trova tra la <strong className="text-white">14 e la 15</strong>. Se il pallone raggiunge o supera la casella <strong className="text-white">15</strong> nella porta avversaria, è <strong className="text-amber-300">GOAL</strong>.
                </li>
                <li>
                  <strong className="text-white">Squadre di pari livello:</strong> indipendentemente dalla serie (Serie A contro Serie A, Serie C contro Serie C, ecc.), entrambe le squadre difendono sul campo base <strong className="text-white">14–15</strong>.
                </li>
                <li>
                  <strong className="text-white">Squadre di livello diverso:</strong> il campo della squadra più debole <strong className="text-white">non si accorcia mai</strong> (resta sempre <strong className="text-white">14–15</strong>), mentre la squadra di livello superiore <strong className="text-white">allunga il proprio campo difensivo</strong> di una casella per ogni livello di differenza:
                </li>
              </ul>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-1 font-mono text-xs tabular-nums">
                <div className="bg-[#111B27] border border-slate-800 rounded p-2.5">
                  <div className="text-slate-400">Scarto 0</div>
                  <div className="text-white font-bold mt-0.5">14–15 vs 14–15</div>
                </div>
                <div className="bg-[#111B27] border border-slate-800 rounded p-2.5">
                  <div className="text-slate-400">Scarto 1</div>
                  <div className="text-white font-bold mt-0.5">15–16 vs 14–15</div>
                </div>
                <div className="bg-[#111B27] border border-slate-800 rounded p-2.5">
                  <div className="text-slate-400">Scarto 2</div>
                  <div className="text-white font-bold mt-0.5">16–17 vs 14–15</div>
                </div>
                <div className="bg-[#111B27] border border-slate-800 rounded p-2.5">
                  <div className="text-slate-400">Scarto 3</div>
                  <div className="text-white font-bold mt-0.5">17–18 vs 14–15</div>
                </div>
                <div className="bg-[#111B27] border border-amber-400/40 rounded p-2.5">
                  <div className="text-amber-300">Scarto 4</div>
                  <div className="text-white font-bold mt-0.5">18–19 vs 14–15</div>
                </div>
              </div>
              <p className="text-xs text-slate-400 pt-1">
                Esempio pratico: una squadra di Livello 1 contro una di Livello 5 (scarto 4) difende la porta su <strong className="text-slate-200">18–19</strong> (servono almeno 19 passi dalla metà campo o dal punto attuale per farle goal), mentre alla squadra di Livello 5 bastano i normali <strong className="text-slate-200">14–15</strong> per subire goal. Dopo ogni rete segnata, il punteggio si aggiorna e il pallone riparte dallo <strong className="text-slate-200">0 centrale</strong>.
              </p>
            </div>
          </section>

          {/* 02. Numeratore */}
          <section id="guida-numeratore" className="border-t border-slate-800 pt-6 space-y-3 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-300">
              02. Il Numeratore da 90 Estrazioni e i Comandi
            </h3>
            <p>
              Sotto il campo trovi il <strong className="text-white">Numeratore</strong>, composto esattamente da <strong className="text-white">90 tessere</strong> mescolate in modo casuale ad ogni partita:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#0D1520] border border-slate-800/90 rounded-lg p-4 space-y-1.5">
                <div className="font-semibold text-white">Composizione delle 90 tessere</div>
                <p className="text-xs text-slate-300">
                  <strong className="text-amber-300">18 volte</strong> il numero <strong className="text-white">0</strong> (20% del mazzo) + <strong className="text-amber-300">8 volte</strong> ciascun numero da <strong className="text-white">1 a 9</strong> (72 tessere). Totale: <span className="font-mono text-white">18 + 72 = 90</span> estrazioni per partita.
                </p>
              </div>
              <div className="bg-[#0D1520] border border-slate-800/90 rounded-lg p-4 space-y-1.5">
                  <div className="font-semibold text-white">Alternanza, bonus punti e durata</div>
                  <p className="text-xs text-slate-300">
                    Ogni estrazione sposta il pallone nella direzione del turno corrente (<strong className="text-amber-300">Destra →</strong> per Casa, <strong className="text-sky-300">Sinistra ←</strong> per Ospite). Nelle amichevoli, nelle Coppe e alla 1ª giornata (o a pari punti) i turni si alternano sempre (<span className="font-mono text-white">45</span> a testa); nei Campionati dalla 2ª giornata chi ha più punti gioca turni bonus <span className="font-mono text-amber-300">★</span> entro i <span className="font-mono text-white">90</span> numeri e l’avversaria gioca l’equivalente in meno. Se esce <strong className="text-white">0</strong> il pallone resta fermo. Al termine di tutte le <span className="font-mono text-white">90</span> estrazioni fischia la fine.
                  </p>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              <strong className="text-slate-200">Comandi rapidi sul campo:</strong> premi il tasto giallo <strong className="text-amber-300">Estrai Numero</strong> (sulla destra della barra), oppure usa la <strong className="text-slate-200">Barra Spaziatrice</strong> della tastiera. Nelle partite ufficiali di <strong className="text-amber-300">Serie A</strong> e delle <strong className="text-amber-300">Coppe</strong> ogni incontro si gioca <strong className="text-white">una volta sola</strong> (non ci sono Rigioca, Cambia Squadre o Azzera): al termine premi il tasto verde <strong className="text-emerald-300">Partita Seguente</strong> accanto a Estrai Numero per caricare subito la sfida successiva della Giornata sul Campo di Gioco; finita la Giornata, passerai manualmente alla Giornata successiva. La funzione <strong className="text-slate-200">Auto</strong> resta disponibile solo per amichevoli e campionati dalla Serie B in giù.
            </p>
          </section>

          {/* 03. Le 5 Serie e Classifica Generale */}
          <section id="guida-campionati" className="border-t border-slate-800 pt-6 space-y-3 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-300">
              03. Le 100 Squadre, le 5 Serie, Gioco Manuale/Automatico e Classifica Generale
            </h3>
            <p>
              Il gioco riunisce le <strong className="text-white">100 migliori Nazionali del Ranking Mondiale</strong>, divise all’inizio in <strong className="text-white">5 Serie da 20 squadre</strong>. Ogni campionato prevede di default <strong className="text-white">Andata e Ritorno (38 giornate)</strong>, con opzione <strong className="text-white">Solo Andata (19 giornate)</strong>.
            </p>
            <div className="bg-[#0D1520] border border-amber-400/40 rounded-lg p-3.5 text-xs sm:text-sm space-y-1.5">
              <p className="font-semibold text-amber-300">
                Regola di Gioco Manuale vs Automatico nei Campionati:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-200">
                <li>
                  <strong className="text-white">Serie A (Massima Serie) e tutte le Coppe:</strong> devono essere giocate <strong className="text-amber-300">obbligatoriamente in manuale</strong>, una volta sola per partita, premendo <strong className="text-white">Estrai Numero</strong> (o Barra Spaziatrice) per tutte le partite previste e usando <strong className="text-emerald-300">Partita Seguente</strong> fino a fine Giornata.
                </li>
                <li>
                  <strong className="text-white">Serie B, C, D e Serie Inferiori:</strong> possono essere giocate sul campo oppure completate in <strong className="text-emerald-300">automatico</strong> (singola partita, giornata, intera serie o blocco B–Inferiori) giusto per mescolare e far ruotare le squadre tra le serie.
                </li>
              </ul>
            </div>

            <div className="bg-[#0D1520] border border-emerald-500/40 rounded-lg p-3.5 text-xs sm:text-sm space-y-1.5">
              <p className="font-semibold text-emerald-300">
                Bonus Giocate per Differenza Punti (solo Campionati, non Coppe):
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-200">
                <li>
                  <strong className="text-white">Fino a 3 punti di distacco (0 bonus):</strong> ad inizio campionato e quando il distacco in classifica è <strong className="text-white">fino a 3 punti</strong> (<span className="font-mono text-white">0–3</span> pt), entrambe le squadre giocano alla pari (<span className="font-mono text-white">45</span> palloni ciascuna sui <span className="font-mono text-white">90</span> totali, ferma restando l’estensione del campo per livello).
                </li>
                <li>
                  <strong className="text-white">Scaglioni dalla 2ª Giornata entro i 90 numeri (max +3):</strong> da <strong className="text-emerald-300">oltre 3 a 6 punti</strong> di distacco (<span className="font-mono text-white">4–6</span> pt) scatta <strong className="text-emerald-300">+1 bonus verde</strong> (<span className="font-mono text-white">46 vs 44</span>); da <strong className="text-emerald-300">oltre 6 a 10 punti</strong> (<span className="font-mono text-white">7–10</span> pt) scattano <strong className="text-emerald-300">+2 bonus verdi</strong> (<span className="font-mono text-white">47 vs 43</span>); oltre <strong className="text-amber-300">10 punti</strong> si raggiunge il tetto massimo di <strong className="text-emerald-300">+3 bonus verdi</strong> (<span className="font-mono text-white">48 vs 42</span>), con i turni <span className="font-mono text-white">★ Bonus</span> distribuiti a caso lungo tutta la partita.
                </li>
                <li>
                  <strong className="text-white">Esclusione Coppe:</strong> questa regola vale <strong className="text-white">esclusivamente per i Campionati</strong> e <strong className="text-amber-300">non si applica alle Coppe</strong> (Gold, Silver e Bronze League).
                </li>
              </ul>
            </div>

            <div className="bg-[#0D1520] border border-yellow-400/50 rounded-lg p-3.5 text-xs sm:text-sm space-y-1.5">
              <p className="font-semibold text-yellow-300">
                Bonus Primato Albo dei Record (+1 Estrazione Gialla · solo Campionati, non Coppe):
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-200">
                <li>
                  <strong className="text-white">1 estrazione extra fin quando dura il Record:</strong> ogni squadra registrata al <strong className="text-yellow-300">1° posto nell’Albo dei Record</strong> usufruisce di <strong className="text-yellow-300">1 estrazione bonus aggiuntiva</strong> in tutte le proprie partite di Campionato finché resta prima in almeno un primato (se viene superata, il vantaggio cessa subito e passa al nuovo primatista).
                </li>
                <li>
                  <strong className="text-white">Evidenziata in giallo:</strong> il turno e la casella dedicati nel Numeratore, il pulsante di estrazione e la voce nella cronologia vengono evidenziati con <strong className="text-yellow-300">colore giallo</strong> (<span className="font-mono text-yellow-300">★ Bonus Primato</span>).
                </li>
                <li>
                  <strong className="text-white">Solo Campionati:</strong> questo bonus è valido <strong className="text-white">solo nei Campionati</strong> e <strong className="text-amber-300">non è attivo nelle Coppe</strong> né nelle amichevoli.
                </li>
              </ul>
            </div>

            <div className="bg-[#0D1520] border border-red-500/50 rounded-lg p-3.5 text-xs sm:text-sm space-y-1.5">
              <p className="font-semibold text-red-400">
                Calcio Scommesse · ±3 Bonus Rossi (solo Campionati, non Coppe):
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-200">
                <li>
                  <strong className="text-white">Scommessa su Vittoria, Pareggio o Sconfitta:</strong> nella sezione <strong className="text-red-300">Calcio Scommesse</strong> ogni player sceglie squadra e pronostico e conferma con <strong className="text-red-300">Accetta Scommessa</strong>.
                </li>
                <li>
                  <strong className="text-white">In caso di vittoria:</strong> la squadra scelta gioca le <strong className="text-white">3 partite seguenti</strong> di Campionato con <strong className="text-red-400">+3 Bonus Rossi</strong> a suo favore, che si sommano agli eventuali bonus <strong className="text-yellow-300">Primato (Giallo)</strong> e <strong className="text-emerald-300">Differenza Punti (Verde)</strong>.
                </li>
                <li>
                  <strong className="text-white">In caso di pronostico sbagliato:</strong> si applicano <strong className="text-rose-300">-3 Bonus Rossi a danno della squadra scelta</strong> (a favore degli avversari) per le <strong className="text-white">successive 5 partite</strong> contro qualsiasi avversario in Campionato. Non valido nelle Coppe.
                </li>
                <li>
                  <strong className="text-white">Vincolo di attesa sulla stessa squadra:</strong> non è possibile scommettere nuovamente sulla stessa squadra finché non ha scontato per intero l’eventuale Bonus Scommesse positivo (3 gare) o negativo (5 gare).
                </li>
              </ul>
            </div>

            <div className="overflow-x-auto bg-[#0D1520] border border-slate-800/90 rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono">
                    <th className="py-2.5 px-3">Serie / Livello</th>
                    <th className="py-2.5 px-3">Ranking Iniziale</th>
                    <th className="py-2.5 px-3">Moltiplicatore</th>
                    <th className="py-2.5 px-3">Promozioni / Retrocessioni a fine stagione</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {LEVELS.map((lvl) => {
                    const cfg = LEVEL_CONFIG[lvl];
                    const movement =
                      lvl === 1
                        ? '1ª Campione (Oro), 2ª Argento, 3ª Bronzo · Ultime 4 (17ª–20ª) scendono in B'
                        : lvl === 5
                        ? 'Prime 4 (1ª–4ª) salgono in Serie D · Nessuna retrocessione'
                        : `Prime 4 (1ª–4ª) salgono in ${LEVEL_CONFIG[(lvl - 1) as TeamLevel].seriesName} · Ultime 4 scendono in ${LEVEL_CONFIG[(lvl + 1) as TeamLevel].seriesName}`;
                    return (
                      <tr key={lvl}>
                        <td className="py-2.5 px-3 font-semibold text-white">
                          {cfg.seriesName} ({cfg.title})
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-slate-300">
                          {cfg.rankRange}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-amber-300">
                          {formatSeriesMultiplier(cfg.seriesMultiplier, 'full')}
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">{movement}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="bg-[#0D1520] border border-slate-800/90 rounded-lg p-4 space-y-1.5 text-xs">
              <p>
                <strong className="text-white">Formula Punti e Coefficiente:</strong> <span className="font-mono text-amber-300">Valore = (Punti + 0,5 × Differenza Reti) × Moltiplicatore della Serie</span> (Vittoria <span className="font-mono text-white">3</span> pt, Pareggio <span className="font-mono text-white">1</span> pt, Sconfitta <span className="font-mono text-white">0</span> pt; nelle Serie Inferiori il valore resta <span className="font-mono text-white">Punti + 0,5 × DR</span> senza moltiplicatore).
              </p>
              <p>
                <strong className="text-white">Classifica Generale (100 squadre) &amp; Aggiornamento Livelli dalla Stagione 2:</strong> passando alla stagione successiva dall’<strong className="text-slate-200">Albo d’Oro</strong>, tutte le squadre conservano in Classifica Generale i punti e coefficienti conquistati. Dalla <strong className="text-white">Stagione 2</strong> in poi, la posizione nella Classifica Generale (blocchi ogni 20: <span className="font-mono">1–20</span>, <span className="font-mono">21–40</span>, <span className="font-mono">41–60</span>, <span className="font-mono">61–80</span>, <span className="font-mono">81–100</span>) aggiorna in tempo reale il <strong className="text-white">Livello</strong> di ciascuna nazionale e quindi la lunghezza del suo campo!
              </p>
            </div>
          </section>

          {/* 04. Qualificazioni alle Coppe */}
          <section id="guida-qualifiche" className="border-t border-slate-800 pt-6 space-y-3 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-300">
              04. Calendario Bisettimanale &amp; Qualificazioni alle Coppe (Ogni Campionato)
            </h3>
            <p>
              Campionato e Coppa occupano <strong className="text-white">due settimane consecutive (ora italiana)</strong>, una per ogni competizione. Dalla mattina del <strong className="text-white">Lunedì alle 08:00:00</strong> fino alle <strong className="text-white">23:59:59 della Domenica</strong> successiva tutti i partecipanti completano in manuale un Campionato di <strong className="text-amber-300">Serie A</strong> (Serie B, C, D e Inferiori restano facoltative ma consigliate e si simulano in pochi secondi). Appena completata la Serie A in manuale compaiono le migliori <strong className="text-white">6 squadre</strong> qualificate alle Coppe Online (dal 7° posto in giù e dalle serie inferiori non ci si qualifica):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-[#0D1520] border border-amber-400/50 rounded-lg p-3.5">
                <div className="font-display text-base font-bold text-amber-300">
                  1ª – 2ª Qualificata
                </div>
                <div className="font-semibold text-white mt-0.5">Golden League</div>
                <p className="text-slate-400 mt-1">
                  Le prime 2 di Serie A accedono al trofeo principale d’Oro.
                </p>
              </div>
              <div className="bg-[#0D1520] border border-slate-400/40 rounded-lg p-3.5">
                <div className="font-display text-base font-bold text-slate-200">
                  3ª – 4ª Qualificata
                </div>
                <div className="font-semibold text-white mt-0.5">Silver League</div>
                <p className="text-slate-400 mt-1">
                  Il 3° e 4° posto di Serie A disputano la Coppa d’Argento.
                </p>
              </div>
              <div className="bg-[#0D1520] border border-amber-600/50 rounded-lg p-3.5">
                <div className="font-display text-base font-bold text-amber-500">
                  5ª – 6ª Qualificata
                </div>
                <div className="font-semibold text-white mt-0.5">Bronze League</div>
                <p className="text-slate-400 mt-1">
                  Il 5° e 6° posto di Serie A competono nella Coppa di Bronzo.
                </p>
              </div>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong className="text-white">Iscrizione Obbligatoria Player (Nick, Password &amp; Numero Progressivo):</strong> dopo il download e prima di entrare nel gioco ogni Player deve iscriversi scegliendo un <strong className="text-white">Nick</strong> univoco e una <strong className="text-white">password</strong> (con i quali accederà in tutte le sessioni successive). Alla conferma riceve un <strong className="text-amber-300">numero progressivo di iscrizione (#1, #2, #3...)</strong> utilizzato anche per conoscere il numero totale di iscritti e regolare le ammissioni alle Coppe.
              </li>
              <li>
                <strong className="text-white">Livello congelato in Coppa:</strong> ogni squadra entra nel torneo di Coppa mantenendo il livello reale con cui ha chiuso la stagione.
              </li>
              <li>
                <strong className="text-white">Accesso senza Account Google &amp; Salvataggio sul Dispositivo:</strong> non è necessario avere un account Google per giocare o partecipare alle Coppe: la verifica del Nick e della password avviene in modo cifrato, mentre campionati, risultati, statistiche e personalizzazioni vengono salvati direttamente sul proprio dispositivo (l’eventuale collegamento Google in Coppa resta facoltativo).
              </li>
            </ul>
          </section>

          {/* 05. Cambio Nominativo e Ritorno nei Campionati */}
          <section id="guida-nomi" className="border-t border-slate-800 pt-6 space-y-3 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-300">
              05. Cambio Nome Esclusivo con Accesso alla Serie A &amp; Presentazione alle Coppe
            </h3>
            <p>
              <strong className="text-amber-300">Soltanto con l’accesso alla Serie A è consentito il cambio Nome</strong> di una squadra. Le squadre che militano in Serie B, C, D e Inferiori senza accesso alla Serie A mantengono il proprio nome originario (oppure conservano il nome scelto in precedenza se avevano già disputato la Serie A).
            </p>
            <div className="bg-[#0D1520] border border-slate-800/90 rounded-lg p-4 space-y-2 text-xs sm:text-sm">
              <p className="font-semibold text-white">
                Come funziona il cambio nome dal primo utilizzo ai campionati successivi:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-sky-300">Al primo utilizzo (Stagione 1):</strong> puoi modificare subito i nomi delle <strong className="text-white">20 squadre di Serie A</strong> dal pannello iniziale o dal pulsante <strong className="text-white">Nomi Serie A</strong>, così le tue squadre arriveranno già alle Coppe con la modifica effettuata.
                </li>
                <li>
                  <strong className="text-amber-300">Accesso alle Coppe (finestra di 24 ore):</strong> se qualche squadra qualificata alle Coppe non è stata ancora rinominata prima, puoi comunque modificarne il nome al momento di accesso alle <strong className="text-white">Coppe</strong> dalle <strong className="text-white">24:00 di Domenica alle 23:59:59 di Lunedì</strong> (insieme a logo e colore). Senza un nome personalizzato la squadra non può essere iscritta online.
                </li>
                <li>
                  <strong className="text-emerald-300">Campionati successivi (Stagione 2+ · Promosse in Serie A):</strong> all’avvio di ogni nuova stagione, le <strong className="text-white">4 squadre promosse dalla Serie B alla Serie A</strong> sbloccano il cambio nome; le squadre già rinominate in passato mantengono invece il nome scelto anche quando scendono in Serie B, C, D o Inferiori, permettendo a ogni Player di costruire gradualmente squadre personalizzate in tutte le serie.
                </li>
                <li>
                  <strong className="text-slate-200">Ripristino del nome originale:</strong> finché una squadra è in Serie A (o in Coppa) puoi comunque ripristinare il nome originario senza perdere punti, trofei o stemmi.
                </li>
              </ul>
            </div>
          </section>

          {/* 06. Tornei Online Max 40 Squadre e 5 Turni Eliminatori */}
          <section id="guida-tornei" className="border-t border-slate-800 pt-6 space-y-3 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-300">
              06. Coppe Online (Max 40 Squadre, 5 Turni Eliminatori &amp; Finale Secca in Casa)
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-white">Iscrizione Progressiva fino a Saturazione (Max 40 Squadre):</strong> ogni Coppa (<strong className="text-amber-300">Golden</strong>, <strong className="text-slate-200">Silver</strong> e <strong className="text-orange-300">Bronze League</strong>) accoglie al massimo <strong className="text-white">40 squadre</strong> assegnate in ordine cronologico di completamento manuale della Serie A e iscrizione online. Una volta saturati tutti i 40 posti (o chiusa l’edizione corrente), chi arriva tardi <strong className="text-rose-300">non avrà accesso alle Coppe</strong> fino al ciclo successivo.
              </li>
              <li>
                <strong className="text-white">5 Turni a Eliminazione Diretta (40 → 32 → 16 → 8 → 4 → 2) &amp; Finale Secca:</strong> a quota 40 club le posizioni #25–#40 disputano il turno preliminare A/R per portare il tabellone a <strong className="text-white">32 squadre</strong>, poi si prosegue con Sedicesimi (32 → 16), Ottavi (16 → 8), Quarti (8 → 4) e Semifinali (4 → 2) tutti in formato Andata/Ritorno IN CASA. Le <strong className="text-amber-300">2 finaliste disputano una Finale Secca</strong> giocata <strong className="text-emerald-300">in casa della squadra che ha ottenuto il maggior numero di punti nel torneo</strong> (3 pt vittoria, 1 pareggio, 0 sconfitta).
              </li>
              <li>
                <strong className="text-white">Apertura Partite IN CASA (Lunedì 24:00 / Martedì 00:00 → Domenica 23:59:59):</strong> trascorse le 24 ore dedicate ai nomi, dalle <strong className="text-white">24:00 di Lunedì</strong> ogni player può giocare le proprie partite di Coppa <strong className="text-emerald-300">IN CASA in qualsiasi momento, anche se l’avversario non è presente</strong>. Alle <strong className="text-white">23:59:59 di Domenica</strong> ogni partita non giocata assegna automaticamente la <strong className="text-rose-300">vittoria per 0–3 all’avversario</strong> e viene proclamata la Squadra vincente di ciascuna Coppa.
              </li>
              <li>
                <strong className="text-white">Nuovo Campionato Lunedì alle 08:00:00:</strong> l’indomani mattina, <strong className="text-white">Lunedì alle 08:00:00 ora italiana</strong>, inizia il Campionato successivo e il ciclo bisettimanale si ripete.
              </li>
              <li>
                <strong className="text-white">Regole sul Numeratore (90 estrazioni) &amp; Sfide 1v1 Live:</strong> tutte le partite di Coppa si giocano esclusivamente in manuale sul Numeratore da 90 senza Bonus Verdi, Gialli o Rossi; restano invece attive per ciascuna squadra le <strong className="text-lime-300">Abilità Speciali</strong> conquistate e conservate nei Campionati. Nella scheda <strong className="text-white">Sfide Coppa Online</strong> puoi anche lanciare o accettare sfide singole tra club della stessa Coppa.
              </li>
            </ul>
          </section>

          {/* 07. Palmares, Albi d'Oro e Vantaggio Campo +1 */}
          <section id="guida-palmares" className="border-t border-slate-800 pt-6 space-y-3 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-300">
              07. Palmarès, Albo d’Oro Coppe, Albo dei Record e Campo +1 (19 → 20) per 3 Campionati
            </h3>
            <div className="bg-[#0D1520] border border-amber-400/40 rounded-lg p-4 space-y-2.5">
              <p>
                <strong className="text-white">Trofei sempre visibili nel Palmarès, nell’Albo d’Oro delle Coppe e nell’Albo dei Record:</strong> sia nella sezione <strong className="text-white">Coppe</strong> sia in <strong className="text-white">Albo d’Oro</strong> e <strong className="text-white">Storico</strong> restano registrati per sempre:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-white">Stemmi di Partecipazione:</strong> ottenuti ogni volta che la squadra entra nella Top 6 al termine di un Campionato di Serie A, contrassegnati dal <strong className="text-amber-300">numero romano</strong> progressivo (<span className="font-mono">I, II, III, IV...</span>) delle partecipazioni alle Coppe.
                </li>
                <li>
                  <strong className="text-white">Coppe dei Vincitori:</strong> il trofeo dedicato di <strong className="text-amber-300">Golden League</strong>, <strong className="text-slate-200">Silver League</strong> o <strong className="text-amber-500">Bronze League</strong> conquistato vincendo la Coppa online.
                </li>
                <li>
                  <strong className="text-white">Albo d’Oro Coppe &amp; Albo dei Record:</strong> nella pagina <strong className="text-amber-300">Albo d’Oro</strong> trovi la bacheca storica di tutti i vincitori delle Coppe e l’<strong className="text-amber-300">Albo dei Record</strong> con migliore attacco, migliore difesa, differenza reti, anni totali e consecutivi in Serie A, partite e qualifiche in Coppa.
                </li>
              </ul>
            </div>

            <div className="bg-[#0D1520] border border-emerald-500/40 rounded-lg p-4 space-y-2">
              <div className="font-semibold text-emerald-300">
                Vantaggio Speciale dei Campioni: +1 Pezzo di Campo (18–19 → 19–20) per 3 Campionati
              </div>
              <p className="text-xs sm:text-sm text-slate-200">
                La squadra che vince una qualsiasi delle <strong className="text-white">tre Coppe</strong> (Golden, Silver o Bronze League) ottiene il privilegio di aggiungere <strong className="text-emerald-300">1 ulteriore pezzo di campo difensivo (+1 casella)</strong> per i <strong className="text-white">successivi 3 campionati</strong>.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-300">
                <li>
                  La linea di porta massima passa così da <strong className="text-white">18–19 a 19–20</strong> (e contro una squadra di pari livello da <span className="font-mono text-white">14–15</span> a <span className="font-mono text-white">15–16</span>, aggiungendo sempre +1 casella difensiva a vantaggio della squadra campione).
                </li>
                <li>
                  <strong className="text-white">Durata e decadenza automatica:</strong> finiti i <strong className="text-white">3 campionati</strong> di validità del bonus, se la squadra <strong className="text-rose-300">non dovesse vincere nuovamente uno dei TRE trofei</strong>, perde automaticamente il pezzo di campo aggiuntivo e torna alle dimensioni normali come tutte le altre squadre (massimo <span className="font-mono text-white">18–19</span>).
                </li>
                <li>
                  <strong className="text-white">I trofei non si perdono mai:</strong> anche quando il vantaggio sul campo si esaurisce, tutte le Coppe vinte e gli Stemmi con numero romano restano sempre esposti nel <strong className="text-amber-300">Palmarès</strong> storico della squadra.
                </li>
              </ul>
            </div>
          </section>

          {/* 08. Le 5 Abilità Speciali */}
          <section id="guida-speciali" className="border-t border-slate-800 pt-6 space-y-3.5 scroll-mt-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-lime-300">
              08. Le 5 Abilità Speciali sul Campo · Conquista, Accumulo e Perdita LIFO
            </h3>
            <p>
              Durante le 90 estrazioni del Numeratore compaiono casualmente sul campo <strong className="text-white">cinque abilità speciali</strong>: nella pagina <strong className="text-lime-300">Campo di Gioco (Amichevoli)</strong> tutte le squadre dispongono sempre di tutte e <strong className="text-amber-300">5 le abilità (5 apparizioni/squadra)</strong> così ogni Player può capirne subito il funzionamento, mentre in <strong className="text-white">Campionato</strong> e <strong className="text-white">Coppa</strong> restano <strong className="text-rose-300">disattive (0)</strong> finché la squadra non le ha guadagnate per meriti in Campionato, accumulandole <strong className="text-lime-300">senza limite di 5</strong> finché non vengono sottratte dai record negativi. <strong className="text-white">Tiro al Volo</strong>, <strong className="text-white">Tiro dalla Distanza</strong> e <strong className="text-orange-300">Azione</strong> restano attivi <strong className="text-white">1 estrazione</strong> per comparsa; <strong className="text-sky-200">Portiere Imbattibile</strong> e <strong className="text-purple-200">Difensore Feroce</strong> durano <strong className="text-white">3 estrazioni consecutive</strong> (<span className="font-mono text-white">1/3 → 2/3 → 3/3</span>).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="bg-[#0D1520] border border-lime-500/45 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-lime-300">
                    1. Tiro al Volo
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-lime-500/15 border border-lime-500/35 text-lime-200">
                    1 estrazione · Senza limite in Camp.
                  </span>
                </div>
                <ul className="space-y-1 text-slate-300">
                  <li>
                    <strong className="text-white">Simbolo &amp; Colore:</strong> scarpetta da calcio <strong className="text-lime-300">Verde Lime</strong> (<span className="font-mono text-lime-200">×2</span>).
                  </li>
                  <li>
                    <strong className="text-white">Dove appare:</strong> alternativamente sulle caselle <strong className="text-white">10, 11, 12, 13 o 14</strong> davanti alla porta attaccata.
                  </li>
                  <li>
                    <strong className="text-white">Funzione:</strong> se la palla atterra su quella casella con un numero maggiore di 0, il punteggio estratto viene <strong className="text-white">automaticamente ripetuto e raddoppiato</strong> (<strong className="text-lime-300">senza scalare il Numeratore</strong>).
                  </li>
                  <li>
                    <strong className="text-lime-200">Come si conquista in Campionato (+1):</strong> vincendo una partita con almeno <strong className="text-white">3 goal di scarto</strong> (<span className="font-mono">DR ≥ +3</span>).
                  </li>
                </ul>
              </div>

              <div className="bg-[#0D1520] border border-sky-500/45 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sky-300">
                    2. Portiere Imbattibile
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/35 text-sky-200">
                    3 estrazioni consecutive · Senza limite
                  </span>
                </div>
                <ul className="space-y-1 text-slate-300">
                  <li>
                    <strong className="text-white">Simbolo, Colore &amp; Suono:</strong> guanto da portiere <strong className="text-sky-300">Azzurro Cielo</strong> con effetto sonoro di parata e boato.
                  </li>
                  <li>
                    <strong className="text-white">Dove appare:</strong> sulla <strong className="text-white">linea di porta</strong> della squadra che difende.
                  </li>
                  <li>
                    <strong className="text-white">Funzione:</strong> per <strong className="text-sky-200">3 estrazioni consecutive</strong> ogni tiro che raggiunge o supera la linea di porta viene <strong className="text-sky-300">respinto all’indietro</strong> della differenza esatta di step rimasti oltre la porta. Blocca anche un eventuale goal su Tiro dalla Distanza e interrompe un’Azione avversaria.
                  </li>
                  <li>
                    <strong className="text-sky-200">Come si conquista in Campionato (+1):</strong> chiudendo <strong className="text-white">2 partite consecutive senza subire goal</strong> oppure ogni <strong className="text-white">4 partite totali a porta inviolata</strong>.
                  </li>
                </ul>
              </div>

              <div className="bg-[#0D1520] border border-purple-500/45 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-purple-300">
                    3. Difensore Feroce
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/35 text-purple-200">
                    3 estrazioni consecutive · Senza limite
                  </span>
                </div>
                <ul className="space-y-1 text-slate-300">
                  <li>
                    <strong className="text-white">Simbolo, Colore &amp; Suono:</strong> testa di cane <strong className="text-purple-300">Viola</strong> accompagnata da un <strong className="text-purple-200">ringhio feroce</strong>.
                  </li>
                  <li>
                    <strong className="text-white">Dove appare:</strong> sulle caselle <strong className="text-white">10, 11, 12, 13 o 14</strong> della metà campo difensiva, entro le 90 estrazioni.
                  </li>
                  <li>
                    <strong className="text-white">Funzione:</strong> resta attivo sulla stessa casella per <strong className="text-purple-200">3 estrazioni consecutive</strong>; se la palla vi si ferma, viene subito <strong className="text-purple-300">spazzata fino alla stessa casella numerata nella metà campo avversaria</strong> (interrompendo anche un’eventuale Azione).
                  </li>
                  <li>
                    <strong className="text-purple-200">Come si conquista in Campionato (+1):</strong> restando imbattuta per <strong className="text-white">4 partite consecutive subendo al massimo 1 goal a gara</strong>.
                  </li>
                </ul>
              </div>

              <div className="bg-[#0D1520] border border-red-500/45 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-red-300">
                    4. Tiro dalla Distanza
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-red-200">
                    1 estrazione · Senza limite in Camp.
                  </span>
                </div>
                <ul className="space-y-1 text-slate-300">
                  <li>
                    <strong className="text-white">Simbolo, Colore &amp; Suono:</strong> missile <strong className="text-red-300">Rosso Fuoco</strong> con effetto sonoro di lancio missile.
                  </li>
                  <li>
                    <strong className="text-white">Dove appare:</strong> sulle caselle <strong className="text-white">6 e 7</strong> di entrambe le metà campo durante le 90 estrazioni.
                  </li>
                  <li>
                    <strong className="text-white">Funzione:</strong> se la palla si ferma sulla casella attiva, viene estratto <strong className="text-white">automaticamente un altro numero</strong> a favore della stessa squadra <strong className="text-red-300">saltando l’ordine di estrazione</strong>; se esce <strong className="text-white">8 o 9</strong> può essere Goal dalla distanza, salvo intervento del <strong className="text-sky-300">Portiere Imbattibile</strong> attivo nello stesso momento.
                  </li>
                  <li>
                    <strong className="text-red-200">Come si conquista in Campionato (+1):</strong> segnando almeno <strong className="text-white">4 goal in una singola partita</strong> oppure andando a segno per <strong className="text-white">5 partite consecutive</strong>.
                  </li>
                </ul>
              </div>

              <div className="bg-[#0D1520] border border-orange-500/45 rounded-lg p-4 space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-orange-300">
                    5. Azione
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-orange-500/15 border border-orange-500/35 text-orange-200">
                    3 estrazioni consecutive · Senza limite in Camp.
                  </span>
                </div>
                <ul className="space-y-1 text-slate-300">
                  <li>
                    <strong className="text-white">Simbolo, Colore &amp; Suono:</strong> triple frecce rapide <strong className="text-orange-300">Arancioni</strong> nella metà campo della squadra beneficiaria, orientate verso la porta avversaria (<strong className="text-white">→ verso destra</strong> quando si attiva nel campo della squadra di sinistra; <strong className="text-white">← verso sinistra</strong> quando si attiva nel campo della squadra di destra) con effetto sonoro di scatto offensivo.
                  </li>
                  <li>
                    <strong className="text-white">Dove appare:</strong> sulle caselle <strong className="text-white">13 e 14</strong> della propria metà campo (attiva <strong className="text-white">1 estrazione</strong> per comparsa).
                  </li>
                  <li>
                    <strong className="text-white">Funzione:</strong> se la palla lanciata dall’avversaria si ferma sulla casella <strong className="text-orange-300">Azione</strong> attiva, il possesso passa subito alla squadra di quella metà campo che gioca <strong className="text-orange-200">3 estrazioni consecutive</strong> verso la porta avversaria. Se però durante l’azione la palla si ferma su una delle abilità difensive avversarie (<strong className="text-purple-300">Difensore Feroce</strong>, <strong className="text-red-300">Tiro dalla Distanza</strong> o <strong className="text-sky-300">Portiere Imbattibile</strong>) oppure segna un Goal, l’azione viene <strong className="text-white">immediatamente interrotta</strong> e la palla viene respinta o gestita secondo la rispettiva abilità.
                  </li>
                  <li>
                    <strong className="text-orange-200">Come si conquista in Campionato (+1):</strong> vincendo <strong className="text-white">3 partite consecutive</strong> in Campionato.
                  </li>
                </ul>
              </div>
            </div>

            {/* Championship Merit Progression & LIFO Loss Rules */}
            <div className="bg-[#0D1520] border border-amber-400/45 rounded-lg p-4 space-y-2.5 text-xs sm:text-sm">
              <div className="font-semibold text-amber-300">
                Regola Premi, Accumulo Illimitato, Validità nelle Coppe e Perdita LIFO per Record Negativi
              </div>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                <li>
                  <strong className="text-white">Partenza da zero in Campionato e Coppa · Tutte attive in Amichevole:</strong> nella pagina <strong className="text-lime-300">Campo di Gioco (Amichevoli)</strong> tutte le squadre hanno sempre tutte le <strong className="text-white">5 abilità attive (5/squadra)</strong> per provarle liberamente. In <strong className="text-white">Campionato</strong> e <strong className="text-white">Coppa</strong> ogni squadra parte invece con <strong className="text-white">0 abilità speciali</strong> e le sblocca solo tramite i meriti in Campionato, senza limite massimo di 5.
                </li>
                <li>
                  <strong className="text-white">Permanenza tra Campionati &amp; Validità nelle Coppe:</strong> tutte le abilità conquistate rimangono salvate da una stagione all’altra e si utilizzano regolarmente anche nei <strong className="text-amber-300">Tornei di Coppa e nelle Sfide 1v1</strong> («se le possiede vuol dire che le ha guadagnate»).
                </li>
                <li>
                  <strong className="text-rose-300">Record Negativi e Rimozione LIFO (ultima ottenuta):</strong> ogni volta che in Campionato una squadra incappa in un <strong className="text-rose-300">Record Negativo</strong>, perde <strong className="text-white">1 abilità</strong> — precisamente <strong className="text-amber-300">l’ultima abilità ottenuta in ordine di tempo</strong>; se raggiunge un altro record negativo, viene sottratta quella ottenuta immediatamente prima, e così via fino a 0. I 5 record negativi sono:
                  <span className="block mt-1 text-slate-200 font-mono text-[11px] sm:text-xs">
                    1) Subire almeno 5 goal in una partita · 2) Sconfitta con almeno 4 goal di scarto · 3) 3 sconfitte consecutive · 4) 3 gare consecutive senza segnare · 5) 5 gare consecutive senza vittorie
                  </span>
                </li>
              </ul>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#0E1724] border-t border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-400">
            Goal Line · Manuale completo sempre consultabile dall’intestazione in alto
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Ho capito, torna al gioco
          </button>
        </div>
      </div>
    </div>
  );
};
