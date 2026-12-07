import React from 'react';
import {
  formatSeriesMultiplier,
  LEVEL_CONFIG,
  TeamLevel,
} from '../data/teams';

const LEVELS: TeamLevel[] = [1, 2, 3, 4, 5];

export const RulesView: React.FC = () => {
  return (
    <div className="bg-[#111B27] border border-slate-800/90 rounded-xl p-5 sm:p-7 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-100">
          Regolamento di Goal Line
        </h1>
        <p className="text-sm text-slate-300 mt-1 max-w-2xl">
          Gioco di calcio da tavolo basato su estrazione casuale dei numeri dal numeratore e avanzamento alternato sul campo in base al ranking mondiale della squadra.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-slate-800 pt-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-bold text-amber-300">
            1. Il Campo di Gioco
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            La casella centrale vale <strong className="text-white">0</strong>. Il campo base si estende fino alla casella <strong className="text-white">14</strong> con porta a <strong className="text-white">15</strong> (<strong className="text-white">14–15</strong>) e può allungarsi fino a <strong className="text-white">18–19</strong> (o <strong className="text-white">19–20</strong> con Bonus Coppa) per le squadre di livello superiore. Ogni partita e ogni ripartenza dopo un goal iniziano sullo 0 centrale.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-bold text-amber-300">
            2. Il Numeratore (90 Numeri)
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Sotto il campo si trova il numeratore composto da <strong className="text-white">8 volte</strong> i numeri da 1 a 9 (72 numeri) e <strong className="text-white">18 volte</strong> lo 0, per un totale fisso di <strong className="text-white">90 estrazioni</strong>. Nelle Coppe, nelle amichevoli e alla 1ª giornata (o a pari punti) i turni si alternano 45 vs 45 (→ Casa / ← Ospite); nei Campionati dalla 2ª giornata entra in gioco il <strong className="text-emerald-300">Bonus per Differenza Punti</strong> sempre entro i 90 numeri.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-bold text-amber-300">
            3. Segnare un Goal
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Quando il cursore supera la linea del goal dell’avversario viene assegnato un <strong className="text-white">GOAL</strong> e il cursore torna allo 0 centrale. Se le due squadre hanno <strong className="text-white">pari livello</strong> (in qualsiasi Serie) il campo è <strong className="text-white">14–15</strong> per entrambe; se c’è differenza di livello, la squadra inferiore resta sul campo base <strong className="text-white">14–15</strong> mentre quella superiore allunga il proprio campo in base allo scarto (es. Liv. 2 vs Liv. 5, scarto 3 → <strong className="text-white">17–18</strong> contro <strong className="text-white">14–15</strong>).
          </p>
        </div>
      </div>

      {/* Dedicated Rule Highlight: Bonus Giocate per Differenza Punti */}
      <div className="bg-[#0D1520] border border-emerald-500/40 rounded-xl p-4 sm:p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-emerald-300">
            4. Bonus Giocate per Differenza Punti (Solo Campionati · Non Coppe)
          </h2>
          <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
            Max +3 bonus · Entro le 90 estrazioni
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-300 leading-relaxed">
          <div className="space-y-1">
            <div className="font-semibold text-white">Fino a 3 Punti di Distacco (0 Bonus)</div>
            <p className="text-xs sm:text-sm text-slate-300">
              Alla 1ª giornata e in tutte le sfide con un distacco in classifica <strong className="text-white">fino a 3 punti</strong> (<span className="font-mono text-white">0–3</span> pt) non viene assegnato nessun bonus aggiuntivo: si gioca alla pari con <strong className="text-white">45 palloni ciascuna</strong> sui <strong className="text-white">90</strong> totali.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-white">Scaglioni di Distacco (Entro i 90)</div>
            <p className="text-xs sm:text-sm text-slate-300">
              Dalla 2ª giornata il Bonus Verde scatta a scaglioni <strong className="text-white">sempre entro i 90 numeri</strong>: da <strong className="text-emerald-300">oltre 3 a 6 punti</strong> (<span className="font-mono text-white">4–6</span> pt) → <strong className="text-emerald-300">+1 bonus verde</strong> (<span className="font-mono text-white">46 vs 44</span>); da <strong className="text-emerald-300">oltre 6 a 10 punti</strong> (<span className="font-mono text-white">7–10</span> pt) → <strong className="text-emerald-300">+2 bonus verdi</strong> (<span className="font-mono text-white">47 vs 43</span>); oltre <strong className="text-amber-300">10 punti</strong> → massimo <strong className="text-emerald-300">+3 bonus verdi</strong> (<span className="font-mono text-white">48 vs 42</span>).
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-white">Distribuzione Casuale · No Coppe</div>
            <p className="text-xs sm:text-sm text-slate-300">
              Le giocate bonus (segnalate con <strong className="text-amber-300">★ Bonus</strong>) sono distribuite a caso lungo tutta la partita (tetto massimo 48 vs 42). La regola vale <strong className="text-white">solo per i Campionati</strong> e <strong className="text-amber-300">non si applica alle Coppe</strong> né alle amichevoli.
            </p>
          </div>
        </div>
      </div>

      {/* Dedicated Rule Highlight: Bonus Primato Albo dei Record */}
      <div className="bg-[#0D1520] border border-yellow-400/50 rounded-xl p-4 sm:p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-yellow-300">
            5. Bonus Primato nell’Albo dei Record (Solo Campionati · Non Coppe)
          </h2>
          <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-yellow-300 text-slate-950 font-extrabold">
            ★ +1 Estrazione Gialla
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Ogni squadra che detiene un <strong className="text-white">Primato al 1° posto nell’Albo dei Record</strong> usufruisce di <strong className="text-yellow-300">1 estrazione bonus</strong> in tutte le partite di Campionato <strong className="text-white">fin quando mantiene il Record</strong> (se perde il 1° posto, il bonus passa al nuovo detentore). L’estrazione che rappresenta questo bonus viene <strong className="text-yellow-300">evidenziata in giallo</strong> sul tabellone, sul pulsante Estrai, nel Numeratore e nelle Ultime azioni. Questo bonus è attivo <strong className="text-white">esclusivamente nei Campionati</strong> e <strong className="text-amber-300">non si applica alle Coppe</strong> né alle amichevoli.
        </p>
      </div>

      {/* Dedicated Rule Highlight: Calcio Scommesse */}
      <div className="bg-[#0D1520] border border-red-500/50 rounded-xl p-4 sm:p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-red-400">
            6. Calcio Scommesse · Bonus e Penalità (Solo Campionati · Non Coppe)
          </h2>
          <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-red-500 text-white font-extrabold">
            ±3 Bonus Rossi · Colore Rosso
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-300 leading-relaxed">
          <div className="space-y-1">
            <div className="font-semibold text-white">Pronostico e Vincolo Squadra</div>
            <p className="text-xs sm:text-sm text-slate-300">
              Nella pagina <strong className="text-white">Calcio Scommesse</strong> ogni player sceglie squadra e risultato (Vittoria, Pareggio o Sconfitta) e preme <strong className="text-red-300">Accetta Scommessa</strong>. Non si può scommettere nuovamente sulla stessa squadra finché non avrà scontato l’eventuale Bonus Scommesse positivo o negativo.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-red-300">In caso di vittoria (+3 Bonus Rossi × 3 gare)</div>
            <p className="text-xs sm:text-sm text-slate-300">
              La squadra scelta disputa le <strong className="text-white">3 partite seguenti</strong> di Campionato con <strong className="text-red-400">+3 Bonus Rossi</strong> a suo vantaggio, che si sommano agli eventuali <strong className="text-yellow-300">Primato (Giallo)</strong> e <strong className="text-emerald-300">Differenza Punti (Verde)</strong>.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-rose-300">Pronostico sbagliato (-3 Bonus Rossi × 5 gare)</div>
            <p className="text-xs sm:text-sm text-slate-300">
              Si applicano <strong className="text-rose-300">-3 Bonus Rossi a danno</strong> della squadra scelta (a favore di qualsiasi avversaria) per le <strong className="text-white">successive 5 partite</strong> in Campionato. Questi bonus <strong className="text-amber-300">non valgono per le Coppe</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Dedicated Rule Highlight: Calendario Ufficiale Bisettimanale */}
      <div className="bg-[#0D1520] border border-sky-500/45 rounded-xl p-4 sm:p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-sky-300">
            7. Calendario Ufficiale Bisettimanale (Ora Italiana)
          </h2>
          <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-sky-500/15 border border-sky-500/35 text-sky-200 font-semibold">
            1 Settimana Campionato + 1 Settimana Coppe
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-300 leading-relaxed">
          <div className="space-y-1">
            <div className="font-semibold text-white">Settimana 1 · Campionato (Lun 08:00 → Dom 23:59:59)</div>
            <p className="text-xs sm:text-sm text-slate-300">
              Dalle <strong className="text-white">08:00:00 di Lunedì</strong> alle <strong className="text-white">23:59:59 della Domenica</strong> successiva tutti i partecipanti completano in manuale un Campionato di <strong className="text-amber-300">Serie A</strong> (Serie B, C, D e Inferiori sono facoltative ma consigliate e si possono simulare in pochi secondi).
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-white">Dom 24:00 · Cambio Nome (Solo Serie A) &amp; Coppe</div>
            <p className="text-xs sm:text-sm text-slate-300">
              <strong className="text-amber-300">Soltanto con l’accesso alla Serie A è consentito il cambio Nome:</strong> al primo utilizzo puoi già rinominare le squadre di Serie A così arrivano pronte alle Coppe (oppure completare il cambio nome al momento di accesso alle Coppe nelle <strong className="text-white">24 ore</strong> da Domenica 24:00 a Lunedì 23:59:59). Nei campionati successivi sbloccano il cambio nome anche le squadre <strong className="text-emerald-300">promosse in Serie A</strong>, mantenendo poi il nome scelto anche nelle altre serie.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-white">Settimana 2 · Coppe IN CASA &amp; Ripartenza</div>
            <p className="text-xs sm:text-sm text-slate-300">
              Dalle <strong className="text-white">24:00 di Lunedì (Mar 00:00)</strong> fino alle <strong className="text-white">23:59:59 della Domenica</strong> successiva ciascuno gioca le proprie gare <strong className="text-emerald-300">IN CASA</strong> in qualsiasi momento, anche con l’avversario assente. Ogni partita non giocata assegna <strong className="text-rose-300">0–3 all’avversario</strong> e Domenica 23:59:59 viene proclamata la vincente di ogni Coppa. Lunedì alle <strong className="text-white">08:00:00</strong> inizia il Campionato successivo.
            </p>
          </div>
        </div>
      </div>

      {/* Dedicated Rule Highlight: Le 5 Abilità Speciali */}
      <div className="bg-[#0D1520] border border-lime-500/45 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-lime-300">
            8. Le 5 Abilità Speciali sul Campo · Meriti Campionato, LIFO &amp; Coppe
          </h2>
          <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-lime-500/15 border border-lime-500/35 text-lime-200 font-semibold">
            5/sq. in Campo di Gioco (Amichevoli) · 0 in Campionato e Coppa finché non guadagnate
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm text-slate-300 leading-relaxed">
          <div className="space-y-1">
            <div className="font-semibold text-lime-300">
              1. Tiro al Volo (Scarpetta · Caselle 10–14)
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Appare casualmente una <strong className="text-lime-300">scarpetta da calcio</strong> sulle caselle <strong className="text-white">10–14</strong> (attiva 1 estrazione). Se la palla vi atterra (numero &gt; 0), il punteggio estratto viene <strong className="text-white">ripetuto automaticamente (×2)</strong> <strong className="text-lime-300">senza scalare il Numeratore</strong>. <strong className="text-lime-200">Merito Campionato (+1):</strong> vittoria con almeno 3 goal di scarto (<span className="font-mono">DR ≥ +3</span>).
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-sky-300">
              2. Portiere Imbattibile (Guanto da Portiere)
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Appare un <strong className="text-sky-300">guanto da portiere</strong> sulla porta difesa e resta attivo per <strong className="text-sky-200">3 estrazioni consecutive</strong>: qualsiasi tiro oltre la linea di porta viene <strong className="text-sky-300">respinto all’indietro</strong> della differenza di step rimasti. <strong className="text-sky-200">Merito Campionato (+1):</strong> 2 gare consecutive senza subire goal oppure ogni 4 gare totali a porta inviolata.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-purple-300">
              3. Difensore Feroce (Viola · Testa di Cane)
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Sulle caselle <strong className="text-white">10–14</strong> difensive appare il simbolo viola della <strong className="text-purple-300">testa di cane</strong> con ringhio feroce (attiva <strong className="text-purple-200">3 estrazioni consecutive</strong>). Se la palla vi si ferma, viene <strong className="text-purple-300">spazzata fino alla stessa casella della metà campo avversaria</strong>. <strong className="text-purple-200">Merito Campionato (+1):</strong> 4 gare consecutive da imbattuta subendo ≤ 1 goal.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-red-300">
              4. Tiro dalla Distanza (Rosso · Missile 6–7)
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Sulle caselle <strong className="text-white">6 e 7</strong> di entrambe le metà campo appare un <strong className="text-red-300">missile rosso</strong> (1 estrazione). Se la palla vi si ferma, viene estratto <strong className="text-white">automaticamente un altro numero</strong> per la stessa squadra <strong className="text-red-300">saltando l’ordine</strong>: con <strong className="text-white">8 o 9</strong> può essere Goal, salvo <strong className="text-sky-300">Portiere Imbattibile</strong> attivo. <strong className="text-red-200">Merito Campionato (+1):</strong> ≥ 4 goal in una gara o a segno in 5 gare consecutive.
            </p>
          </div>
          <div className="space-y-1 md:col-span-2 lg:col-span-2">
            <div className="font-semibold text-orange-300">
              5. Azione (Arancione · Caselle 13–14 · 3 Estrazioni Consecutive)
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Sulle caselle <strong className="text-white">13 e 14</strong> della propria metà campo appare il simbolo <strong className="text-orange-300">Azione</strong> (frecce rivolte verso <strong className="text-white">destra →</strong> nella metà campo della squadra di sinistra e verso <strong className="text-white">sinistra ←</strong> nella metà campo della squadra di destra, attiva 1 estrazione): se la palla lanciata dall’avversaria si ferma lì, il possesso passa subito alla squadra di quella metà campo che gioca <strong className="text-orange-200">3 estrazioni consecutive</strong> verso la porta avversaria, interrotte subito da <strong className="text-purple-300">Difensore Feroce</strong>, <strong className="text-red-300">Tiro dalla Distanza</strong>, <strong className="text-sky-300">Portiere Imbattibile</strong> o Goal. <strong className="text-orange-200">Merito Campionato (+1):</strong> 3 vittorie consecutive in Campionato.
            </p>
          </div>
        </div>
        <div className="border-t border-slate-800/80 pt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <strong className="text-amber-300">Amichevoli vs Campionato e Coppa · Regola LIFO:</strong> nella pagina <strong className="text-lime-300">Campo di Gioco (Amichevoli)</strong> tutte le squadre dispongono sempre di tutte e <strong className="text-white">5 le abilità (5 apparizioni/squadra)</strong> per consentire a qualsiasi Player di comprenderne il funzionamento. In <strong className="text-white">Campionato</strong> e <strong className="text-white">Coppa</strong> le abilità non sono invece attive (<strong className="text-white">0</strong>) finché la squadra non le guadagna sul campo in Campionato, accumulandole <strong className="text-emerald-300">senza limite di 5</strong> finché un <strong className="text-rose-300">record negativo</strong> (≥ 5 goal subiti, sconfitta con ≥ 4 goal di scarto, 3 sconfitte consecutive, 3 gare consecutive senza segnare o 5 gare consecutive senza vittorie) non toglie <strong className="text-white">l’ultima abilità ottenuta</strong> (ordine LIFO).
        </div>
      </div>

      <div className="border-t border-slate-800 pt-5">
        <h2 className="font-display text-xl font-bold text-slate-100 mb-3">
          Livelli, Serie e Coefficienti (5 Gruppi da 20 · Ranking Mondiale)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-2 pr-4 font-medium">Livello / Serie</th>
                <th className="py-2 pr-4 font-medium">Ranking Mondiale</th>
                <th className="py-2 pr-4 font-medium">Campo Difensivo</th>
                <th className="py-2 pr-4 font-medium">Linea del Goal</th>
                <th className="py-2 pr-4 font-medium">Moltiplicatore</th>
                <th className="py-2 font-medium">Descrizione</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {LEVELS.map((lvl) => {
                const cfg = LEVEL_CONFIG[lvl];
                return (
                  <tr key={lvl}>
                    <td className="py-2.5 pr-4 font-display text-base font-bold text-amber-300">
                      {cfg.seriesName} ({cfg.title})
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-200">
                      {cfg.rankRange}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-300">
                      0 → {cfg.defensiveLimit}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums font-semibold text-white">
                      tra {cfg.goalLineLabel}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums font-semibold text-amber-300">
                      {formatSeriesMultiplier(cfg.seriesMultiplier, 'full')}
                    </td>
                    <td className="py-2.5 text-slate-300">{cfg.description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400 mt-3 leading-relaxed">
          <strong className="text-amber-300">Iscrizione Player obbligatoria:</strong> dopo il download e prima di utilizzare il gioco ogni Player si iscrive con un <strong className="text-slate-200">Nick</strong> e una <strong className="text-slate-200">password</strong> (usati per tutti gli accessi successivi), ricevendo un <strong className="text-slate-200">numero progressivo di iscrizione (#1, #2, #3...)</strong> che consente di monitorare il totale degli iscritti per regolare le ammissioni alle Coppe. L’estensione del campo si attiva <strong className="text-slate-200">in base alla differenza di livello tra le due avversarie</strong>: la squadra di livello inferiore gioca sempre con linea base <strong className="text-slate-200">14–15</strong> (senza mai accorciarsi) e quella superiore allunga il proprio campo difensivo di tante caselle quanto è lo scarto di livello (scarto 0 → 14–15; scarto 1 → 15–16; scarto 2 → 16–17; scarto 3 → 17–18; scarto 4 → 18–19). Ogni serie disputa un campionato di <strong className="text-slate-200">Andata e Ritorno (38 giornate, 380 partite)</strong>, con possibilità di passare alla formula Solo Andata (19 giornate). <strong className="text-amber-300">I Campionati di Serie A e tutte le Coppe (Golden, Silver e Bronze League) si giocano esclusivamente in manuale</strong> una sola volta per partita (senza Rigioca, Cambia Squadre o Azzera); al termine puoi passare subito alla sfida successiva della giornata con <strong className="text-emerald-300">Partita Seguente</strong>. Le altre serie (<strong className="text-slate-200">Serie B, C, D e Inferiori</strong>) possono invece essere simulate anche in automatico per mescolare e far ruotare le squadre. Si ottengono 3 punti per la vittoria, 1 per il pareggio e 0 per la sconfitta; <strong className="text-slate-200">0,5 moltiplicato per la differenza reti (GF − GS)</strong> viene aggiunto ai punti conquistati e il totale viene moltiplicato per il coefficiente della serie. Al termine della stagione le prime 4 salgono nella serie superiore e le ultime 4 scendono nella serie inferiore, mantenendo i punti accumulati nella <strong className="text-slate-200">Classifica Generale (100 squadre)</strong>. Al termine di ogni Campionato di Serie A le migliori 6 squadre accedono online in ordine di iscrizione fino a saturazione (max 40 posti per torneo) a <strong className="text-slate-200">Golden (1ª–2ª), Silver (3ª–4ª) e Bronze League (5ª–6ª)</strong> in 5 turni a eliminazione diretta (40 → 32 → 16 → 8 → 4 → 2) con Finale secca in casa della finalista con più punti nel torneo; le qualificate ottengono gli <strong className="text-slate-200">Stemmi di partecipazione con numero romano</strong> nel palmarès, mentre le vincitrici entrano nell’<strong className="text-slate-200">Albo d’Oro delle Coppe</strong>, conquistano le <strong className="text-slate-200">Coppe dedicate</strong> e il <strong className="text-slate-200">Bonus Campo (+1 casella difensiva, es. 14–15 → 15–16 o 18–19 → 19–20)</strong> per i successivi 3 campionati. Tutti i primati storici sono raccolti nell’<strong className="text-slate-200">Albo dei Record</strong>.
        </p>
      </div>
    </div>
  );
};
