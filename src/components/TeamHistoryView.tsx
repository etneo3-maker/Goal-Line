import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Check, Edit3, History, Lock, RotateCcw, Search, Trophy } from 'lucide-react';
import { LEVEL_CONFIG, TeamLevel } from '../data/teams';
import {
  canRenameTeamInSerieA,
  computeAllTeamHistories,
  computeCupQualificationCycles,
  CUP_TIER_META,
  CupLeagueTier,
  CupWinnerAward,
  getActiveCupBonusMap,
  getTeamAbilityCounts,
  getTeamDisplayName,
  MultiSeriesSeasonState,
  SPECIAL_ABILITY_LABELS,
  TeamHistorySummary,
  TeamSeasonOutcome,
} from '../utils/championship';
import { CountryFlag } from './CountryFlag';
import { CupParticipationCrest, toRomanNumeral } from './CupParticipationCrest';
import { CupTrophy } from './CupTrophy';

interface TeamHistoryViewProps {
  season: MultiSeriesSeasonState;
  selectedTeamCode: string;
  onSelectTeamCode: (code: string) => void;
  onOpenChampionship: (level: TeamLevel) => void;
  onOpenGeneralStandings: () => void;
  onOpenPodium: () => void;
  onSetCustomTeamName?: (
    teamCode: string,
    customName: string | null,
    options?: { allowCupQualified?: boolean; skipCupStorageSync?: boolean }
  ) => void;
}

type HistorySort = 'SERIE_A' | 'COEFFICIENT' | 'POINTS' | 'TITLES' | 'RANK';
const SERIES_FILTERS: (TeamLevel | 'ALL')[] = ['ALL', 1, 2, 3, 4, 5];
const ALL_LEVELS: TeamLevel[] = [1, 2, 3, 4, 5];

function formatDecimal(val: number): string {
  return val.toLocaleString('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getOutcomeLabel(outcome: TeamSeasonOutcome): { text: string; className: string } {
  switch (outcome) {
    case 'CAMPIONE':
      return { text: 'Campione (ORO)', className: 'text-amber-300 font-bold' };
    case 'ARGENTO':
      return { text: '2° Posto (ARGENTO)', className: 'text-slate-200 font-semibold' };
    case 'BRONZO':
      return { text: '3° Posto (BRONZO)', className: 'text-amber-500 font-semibold' };
    case 'PROMOSSA':
      return { text: 'Promossa ↑', className: 'text-emerald-300 font-semibold' };
    case 'RETROCESSA':
      return { text: 'Retrocessa ↓', className: 'text-rose-300 font-semibold' };
    case 'SALVA':
      return { text: 'Mantiene Serie', className: 'text-slate-300' };
    case 'IN_CORSO':
      return { text: 'Stagione in corso', className: 'text-sky-300' };
  }
}

export const TeamHistoryView: React.FC<TeamHistoryViewProps> = ({
  season,
  selectedTeamCode,
  onSelectTeamCode,
  onOpenChampionship,
  onOpenGeneralStandings,
  onOpenPodium,
  onSetCustomTeamName,
}) => {
  const [seriesFilter, setSeriesFilter] = useState<TeamLevel | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<HistorySort>('SERIE_A');
  const [query, setQuery] = useState('');
  const detailRef = useRef<HTMLElement | null>(null);

  const histories = useMemo(() => computeAllTeamHistories(season), [season]);
  const cupCycles = useMemo(() => computeCupQualificationCycles(season), [season]);
  const activeBonuses = useMemo(() => getActiveCupBonusMap(season), [season]);

  const teamCupLookup = useMemo(() => {
    const map: Record<
      string,
      {
        participations: {
          participationOrder: number;
          cycleNumber: number;
          startSeason: number;
          endSeason: number;
          cupTier: CupLeagueTier;
          position: number;
        }[];
        victories: CupWinnerAward[];
      }
    > = {};

    const unlocked = [...cupCycles]
      .filter((c) => c.isUnlocked)
      .sort((a, b) => a.cycleNumber - b.cycleNumber);

    for (const cycle of unlocked) {
      for (const q of cycle.qualifiers) {
        if (!map[q.team.code]) {
          map[q.team.code] = { participations: [], victories: [] };
        }
        const participationOrder = map[q.team.code].participations.length + 1;
        map[q.team.code].participations.push({
          participationOrder,
          cycleNumber: cycle.cycleNumber,
          startSeason: cycle.startSeason,
          endSeason: cycle.endSeason,
          cupTier: q.cupTier,
          position: q.position,
        });
      }
    }

    for (const award of season.cupAwards ?? []) {
      if (!map[award.teamCode]) {
        map[award.teamCode] = { participations: [], victories: [] };
      }
      map[award.teamCode].victories.push(award);
    }

    return map;
  }, [cupCycles, season.cupAwards]);

  const selectedSummary = useMemo<TeamHistorySummary>(() => {
    return (
      histories.find((h) => h.team.code === selectedTeamCode) ?? histories[0]
    );
  }, [histories, selectedTeamCode]);

  const selectedCupInfo = teamCupLookup[selectedSummary.team.code] ?? {
    participations: [],
    victories: [],
  };
  const selectedActiveBonus = activeBonuses[selectedSummary.team.code] ?? null;
  const selectedAbilities = useMemo(
    () => getTeamAbilityCounts(season.teamAbilities, selectedSummary.team.code),
    [season.teamAbilities, selectedSummary.team.code]
  );
  const selectedAbilityProgress = season.teamAbilities?.[selectedSummary.team.code] ?? null;
  const selectedNextLifoLoss =
    selectedAbilityProgress && selectedAbilityProgress.earnedOrder.length > 0
      ? selectedAbilityProgress.earnedOrder[selectedAbilityProgress.earnedOrder.length - 1]
      : null;

  const selectedDisplayName = getTeamDisplayName(
    selectedSummary.team.code,
    selectedSummary.team.name,
    season.customTeamNames
  );
  const selectedCustomOverride = season.customTeamNames?.[selectedSummary.team.code] ?? null;
  const isSelectedInSerieA = canRenameTeamInSerieA(season, selectedSummary.team.code);
  const [renameDraft, setRenameDraft] = useState(selectedCustomOverride ?? '');
  useEffect(() => {
    setRenameDraft(selectedCustomOverride ?? '');
  }, [selectedSummary.team.code, selectedCustomOverride]);

  const latestCupClubCandidate = useMemo(() => {
    const winClub = [...selectedCupInfo.victories]
      .reverse()
      .find(
        (v) =>
          v.clubName &&
          v.clubName.trim().toLowerCase() !== selectedSummary.team.name.trim().toLowerCase()
      )?.clubName;
    if (winClub) return winClub;

    try {
      const raw = window.localStorage.getItem('goal_line_cup_customizations_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Record<string, { customName?: string }>;
      const unlocked = [...cupCycles]
        .filter((c) => c.isUnlocked)
        .sort((a, b) => b.cycleNumber - a.cycleNumber);
      for (const c of unlocked) {
        const entry = c.qualifiers.find((q) => q.team.code === selectedSummary.team.code);
        if (!entry) continue;
        const slotVal = parsed[`c${c.cycleNumber}_p${entry.position}`]?.customName?.trim();
        if (
          slotVal &&
          slotVal.toLowerCase() !== selectedSummary.team.name.trim().toLowerCase()
        ) {
          return slotVal;
        }
      }
      const directTeamVal = parsed[`team_${selectedSummary.team.code}`]?.customName?.trim();
      if (
        directTeamVal &&
        directTeamVal.toLowerCase() !== selectedSummary.team.name.trim().toLowerCase()
      ) {
        return directTeamVal;
      }
    } catch {
      // Ignore storage read errors
    }
    return null;
  }, [selectedCupInfo.victories, cupCycles, selectedSummary.team.code, selectedSummary.team.name]);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = histories.filter((h) => {
      const matchesSeries =
        seriesFilter === 'ALL' || h.currentSeries === seriesFilter;
      const dName = getTeamDisplayName(
        h.team.code,
        h.team.name,
        season.customTeamNames
      );
      const matchesQuery =
        !q ||
        dName.toLowerCase().includes(q) ||
        h.team.name.toLowerCase().includes(q) ||
        h.team.code.toLowerCase().includes(q);
      return matchesSeries && matchesQuery;
    });

    list.sort((a, b) => {
      if (sortBy === 'SERIE_A') {
        if (b.seriesCounts[1] !== a.seriesCounts[1]) {
          return b.seriesCounts[1] - a.seriesCounts[1];
        }
        if (b.totalCoefficient !== a.totalCoefficient) {
          return b.totalCoefficient - a.totalCoefficient;
        }
      } else if (sortBy === 'COEFFICIENT') {
        if (b.totalCoefficient !== a.totalCoefficient) {
          return b.totalCoefficient - a.totalCoefficient;
        }
      } else if (sortBy === 'POINTS') {
        if (b.totalPoints !== a.totalPoints) {
          return b.totalPoints - a.totalPoints;
        }
      } else if (sortBy === 'TITLES') {
        if (b.titles !== a.titles) return b.titles - a.titles;
        if (b.seconds !== a.seconds) return b.seconds - a.seconds;
        if (b.thirds !== a.thirds) return b.thirds - a.thirds;
        if (b.seriesCounts[1] !== a.seriesCounts[1]) {
          return b.seriesCounts[1] - a.seriesCounts[1];
        }
      }
      return a.team.rank - b.team.rank;
    });

    return list;
  }, [histories, query, seriesFilter, sortBy]);

  const handleSelectRow = (code: string) => {
    onSelectTeamCode(code);
    detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-wide text-white flex items-center gap-2.5">
              <History className="w-7 h-7 text-amber-400 shrink-0" />
              Storico Squadre · Campionati per Serie
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Stagione {season.seasonNumber} · Bilancio di carriera di tutte le 100 nazionali con numero di campionati disputati in Serie A, B, C, D e Inferiori (inclusa la stagione in corso).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenGeneralStandings}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              Classifica Generale (100)
            </button>
            <button
              type="button"
              onClick={onOpenPodium}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500/15 border border-amber-400/60 hover:bg-amber-500/25 text-xs font-semibold text-amber-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Trophy className="w-3.5 h-3.5" />
              Albo d’Oro
            </button>
          </div>
        </div>
      </section>

      {/* Selected Team Career Spotlight */}
      <section
        ref={detailRef}
        aria-label="Dettaglio storico squadra selezionata"
        className="bg-[#111B27] border border-amber-400/40 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <CountryFlag
              code={selectedSummary.team.code}
              name={selectedDisplayName}
              className="w-16 h-11 ring-1 ring-white/25 shadow-md shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-none">
                  {selectedDisplayName}
                </h2>
                <span className="font-mono text-sm font-bold text-amber-300">
                  {selectedSummary.team.code}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {selectedCustomOverride
                    ? `Nome originale: ${selectedSummary.team.name} · `
                    : ''}
                  Ranking #{selectedSummary.team.rank} · {selectedSummary.team.confederation}
                </span>
              </div>
              <p className="text-xs font-mono text-slate-300 mt-1.5">
                Serie attuale:{' '}
                <button
                  type="button"
                  onClick={() => onOpenChampionship(selectedSummary.currentSeries)}
                  className="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-semibold"
                >
                  {LEVEL_CONFIG[selectedSummary.currentSeries].seriesName}
                </button>{' '}
                ({selectedSummary.currentPosition}° posto) · Livello attivo:{' '}
                {LEVEL_CONFIG[selectedSummary.activePitchLevel].title}
              </p>
              {onSetCustomTeamName && (
                <div className="mt-2.5 space-y-2">
                  {isSelectedInSerieA ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={30}
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          placeholder={`Rinomina ${selectedSummary.team.name} (Serie A)...`}
                          aria-label={`Rinomina ${selectedSummary.team.name}`}
                          className="w-48 sm:w-56 px-2.5 py-1 rounded-md bg-[#091019] border border-slate-700 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onSetCustomTeamName(
                              selectedSummary.team.code,
                              renameDraft.trim().length >= 2 ? renameDraft : null
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Salva Nome
                        </button>
                      </div>
                      {selectedCustomOverride && (
                        <button
                          type="button"
                          onClick={() =>
                            onSetCustomTeamName(selectedSummary.team.code, null)
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Ripristina ({selectedSummary.team.name})
                        </button>
                      )}
                      {!selectedCustomOverride && latestCupClubCandidate && (
                        <button
                          type="button"
                          onClick={() =>
                            onSetCustomTeamName(
                              selectedSummary.team.code,
                              latestCupClubCandidate
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-[11px] font-medium text-amber-200 transition-colors cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Usa nome Coppa “{latestCupClubCandidate}”
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-800 bg-[#0D1520] text-[11px] text-slate-400">
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                      <span>
                        Cambio nome bloccato in {LEVEL_CONFIG[selectedSummary.currentSeries].seriesName}: consentito soltanto con l’accesso alla Serie A.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums bg-[#0D1520] border border-slate-800 rounded-lg px-4 py-3 shrink-0">
            <div>
              <div className="text-slate-400">Campionati</div>
              <div className="text-lg font-bold text-white">
                {selectedSummary.totalChampionships}
              </div>
            </div>
            <div className="border-l border-slate-800 pl-4">
              <div className="text-slate-400">Punti Tot.</div>
              <div className="text-lg font-bold text-white">
                {selectedSummary.totalPoints}
              </div>
            </div>
            <div className="border-l border-slate-800 pl-4">
              <div className="text-slate-400">Valore Tot.</div>
              <div className="text-lg font-bold text-amber-300">
                {formatDecimal(selectedSummary.totalCoefficient)}
              </div>
            </div>
          </div>
        </div>

        {/* Championships per Series Breakdown */}
        <div>
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2.5">
            Campionati Disputati per Serie (Totale {selectedSummary.totalChampionships}:{' '}
            {selectedSummary.completedSeasons} conclusi + 1 in corso)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {ALL_LEVELS.map((lvl) => {
              const cfg = LEVEL_CONFIG[lvl];
              const count = selectedSummary.seriesCounts[lvl];
              const isCurrent = selectedSummary.currentSeries === lvl;
              return (
                <div
                  key={lvl}
                  className={`rounded-lg border px-3.5 py-2.5 ${
                    isCurrent
                      ? 'bg-amber-500/10 border-amber-400/60'
                      : 'bg-[#0D1520] border-slate-800/90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-200">{cfg.seriesName}</span>
                    {isCurrent && (
                      <span className="text-[10px] font-mono text-amber-300">Attuale</span>
                    )}
                  </div>
                  <div className="font-display text-3xl font-extrabold text-white tabular-nums mt-1 leading-none">
                    {count}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-1">
                    {count === 1 ? 'campionato' : 'campionati'}
                  </div>
                </div>
              );
            })}

            <div className="rounded-lg border border-slate-700/80 bg-[#0D1520] px-3.5 py-2.5">
              <div className="text-xs font-semibold text-slate-200">Palmarès Serie A</div>
              <div className="flex items-baseline gap-2.5 mt-1 font-mono text-xs tabular-nums">
                <span className="text-amber-300 font-bold">
                  1°: {selectedSummary.titles}
                </span>
                <span className="text-slate-200">2°: {selectedSummary.seconds}</span>
                <span className="text-amber-500">3°: {selectedSummary.thirds}</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1.5">
                ↑ {selectedSummary.promotions} prom. · ↓ {selectedSummary.relegations} retr.
              </div>
            </div>
          </div>
        </div>

        {/* Earned Special Abilities in Championship (valid in Championship & Cups) */}
        <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Abilità Speciali Conquistate ({selectedSummary.team.code}) · Valide in Campionato e Coppe
            </h3>
            {selectedNextLifoLoss ? (
              <span className="text-[11px] font-mono text-slate-400">
                Prossima esposta a record negativo (LIFO):{' '}
                <strong className="text-amber-300">
                  {SPECIAL_ABILITY_LABELS[selectedNextLifoLoss]}
                </strong>
              </span>
            ) : (
              <span className="text-[11px] font-mono text-slate-500">
                Nessuna abilità acquisita finora (partenza da 0)
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(
              [
                { key: 'volley', label: 'Tiro al Volo', colorClass: 'text-lime-300 border-lime-500/35' },
                { key: 'keeper', label: 'Portiere Imb.', colorClass: 'text-sky-300 border-sky-500/35' },
                { key: 'defender', label: 'Difensore F.', colorClass: 'text-purple-300 border-purple-500/35' },
                { key: 'longShot', label: 'Tiro Distanza', colorClass: 'text-red-300 border-red-500/35' },
                { key: 'action', label: 'Azione', colorClass: 'text-orange-300 border-orange-500/35' },
              ] as const
            ).map((item) => {
              const qty = selectedAbilities[item.key];
              return (
                <div
                  key={item.key}
                  className={`rounded-lg border bg-[#0D1520] px-3 py-2 flex items-center justify-between gap-2 ${
                    qty > 0 ? item.colorClass : 'border-slate-800/90 text-slate-500'
                  }`}
                >
                  <span className="text-xs font-medium truncate">{item.label}</span>
                  <span className="font-mono text-sm font-extrabold tabular-nums">
                    {qty}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cup Trophies & Bonus Campo in Team Palmarès */}
        <div className="border-t border-slate-800/80 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Trofei &amp; Palmarès Coppe ({selectedSummary.team.code})
            </h3>
            {selectedActiveBonus && (
              <span className="text-xs font-mono text-emerald-300 font-semibold">
                Bonus Campo +1 attivo · Stagioni {selectedActiveBonus.bonusStartSeason}–
                {selectedActiveBonus.bonusEndSeason} ({selectedActiveBonus.bonusEndSeason - season.seasonNumber + 1}{' '}
                {selectedActiveBonus.bonusEndSeason - season.seasonNumber + 1 === 1
                  ? 'campionato rimasto'
                  : 'campionati rimasti'}
                )
              </span>
            )}
          </div>

          {selectedCupInfo.victories.length === 0 &&
          selectedCupInfo.participations.length === 0 ? (
            <p className="text-xs text-slate-400 bg-[#0D1520] border border-slate-800/90 rounded-lg px-4 py-3">
              Nessuno Stemma o Coppa ancora nel palmarès di {selectedSummary.team.name}. Ogni qualificazione nella Top 6 di una stagione completa di Serie A assegna lo Stemma di Partecipazione permanente con il numero romano; vincere una Coppa assegna la Coppa Speciale Vincitore e +1 casella sul Campo di gioco per 3 campionati.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {selectedCupInfo.victories.map((win) => {
                const meta = CUP_TIER_META[win.cupTier];
                const isBonusActive =
                  season.seasonNumber >= win.bonusStartSeason &&
                  season.seasonNumber <= win.bonusEndSeason;
                return (
                  <div
                    key={win.id}
                    className={`rounded-lg border ${meta.borderClass} bg-[#0D1520] p-3.5 flex items-center gap-3.5`}
                  >
                    <CupTrophy tier={win.cupTier} className="w-16 h-16 shrink-0" />
                    <div className="min-w-0">
                      <div className={`text-xs font-bold uppercase tracking-wide ${meta.accentClass}`}>
                        Coppa Vincitore · {meta.shortName}
                      </div>
                      <div className="text-sm font-semibold text-white truncate mt-0.5">
                        {win.clubName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-1">
                        Titolo St.{win.earnedAtSeason} · Bonus Campo +1:{' '}
                        {isBonusActive
                          ? `attivo (St.${win.bonusStartSeason}–${win.bonusEndSeason})`
                          : `St.${win.bonusStartSeason}–${win.bonusEndSeason}`}
                      </div>
                    </div>
                  </div>
                );
              })}

              {selectedCupInfo.participations.map((part) => {
                const meta = CUP_TIER_META[part.cupTier];
                return (
                  <div
                    key={`part-${part.cycleNumber}-${part.position}`}
                    className="rounded-lg border border-slate-800 bg-[#0D1520] p-3.5 flex items-center gap-3.5"
                  >
                    <CupParticipationCrest
                      tier={part.cupTier}
                      participationNumber={part.participationOrder}
                      className="w-14 h-16 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-200">
                        Stemma Partecipazione {toRomanNumeral(part.participationOrder)} · {meta.shortName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-1">
                        Edizione {part.cycleNumber} (
                        {part.startSeason === part.endSeason
                          ? `St.${part.startSeason}`
                          : `St.${part.startSeason}–${part.endSeason}`}
                        ) · {part.position}° posto
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Career Totals & Season-by-Season Timeline */}
        <div className="border-t border-slate-800/80 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-300">
            <span className="uppercase tracking-wider text-slate-400">
              Cronologia Stagioni ({selectedSummary.team.code})
            </span>
            <span className="tabular-nums">
              Bilancio globale: PG {selectedSummary.played} · V {selectedSummary.won} / N{' '}
              {selectedSummary.drawn} / P {selectedSummary.lost} · Reti{' '}
              {selectedSummary.goalsFor}:{selectedSummary.goalsAgainst} (DR{' '}
              {selectedSummary.goalDiff > 0
                ? `+${selectedSummary.goalDiff}`
                : selectedSummary.goalDiff}
              )
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-800/90">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0D1520] border-b border-slate-800 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 pl-3.5 pr-2">Stagione</th>
                  <th className="py-2 px-2.5">Serie</th>
                  <th className="py-2 px-2.5 text-right">Pos.</th>
                  <th className="py-2 px-2.5 text-right">PG</th>
                  <th className="py-2 px-2.5 text-right">V-N-P</th>
                  <th className="py-2 px-2.5 text-right">GF:GS</th>
                  <th className="py-2 px-2.5 text-right">Punti</th>
                  <th className="py-2 px-2.5 text-right">Coeff.</th>
                  <th className="py-2 pl-2.5 pr-3.5 text-right">Esito</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {selectedSummary.seasonRecords.map((rec) => {
                  const outcome = getOutcomeLabel(rec.outcome);
                  return (
                    <tr key={`${rec.season}-${rec.series}`} className="bg-[#0E1724]/50">
                      <td className="py-2 pl-3.5 pr-2 font-semibold text-white">
                        Stagione {rec.season}
                      </td>
                      <td className="py-2 px-2.5 text-slate-200">
                        {LEVEL_CONFIG[rec.series].seriesName}
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-100">
                        {rec.position}°
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-300">{rec.played}</td>
                      <td className="py-2 px-2.5 text-right text-slate-300">
                        {rec.won}-{rec.drawn}-{rec.lost}
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-300">
                        {rec.goalsFor}:{rec.goalsAgainst}
                      </td>
                      <td className="py-2 px-2.5 text-right font-semibold text-white">
                        {rec.points}
                      </td>
                      <td className="py-2 px-2.5 text-right font-semibold text-amber-300">
                        {formatDecimal(rec.coefficient)}
                      </td>
                      <td className={`py-2 pl-2.5 pr-3.5 text-right ${outcome.className}`}>
                        {outcome.text}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {selectedSummary.completedSeasons >
            selectedSummary.seasonRecords.filter((r) => r.outcome !== 'IN_CORSO').length && (
            <p className="text-[11px] text-slate-400">
              Nota: i totali delle stagioni precedenti salvate prima di questo aggiornamento includono il conteggio delle serie disputate e i punteggi cumulati; le nuove stagioni registrano anche il dettaglio completo di ogni annata.
            </p>
          )}
        </div>
      </section>

      {/* Filter & Sort Controls */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
            {SERIES_FILTERS.map((f) => (
              <button
                key={String(f)}
                type="button"
                onClick={() => setSeriesFilter(f)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  seriesFilter === f
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {f === 'ALL' ? 'Tutte (100)' : LEVEL_CONFIG[f].seriesName}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'SERIE_A', label: 'Camp. Serie A' },
                  { id: 'COEFFICIENT', label: 'Valore Tot.' },
                  { id: 'POINTS', label: 'Punti Tot.' },
                  { id: 'TITLES', label: 'Titoli' },
                  { id: 'RANK', label: 'Ranking' },
                ] as { id: HistorySort; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    sortBy === opt.id
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cerca squadra o sigla..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#0D1520] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Full 100-Team History Table */}
      <section
        aria-label="Tabella storica di tutte le 100 squadre"
        className="bg-[#111B27] border border-slate-800/90 rounded-xl overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0D1520] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-3 pl-4 pr-2 w-12">#</th>
                <th className="py-3 px-3">Squadra</th>
                <th className="py-3 px-2.5">Serie Att.</th>
                <th className="py-3 px-2 text-center" title="Campionati Totali">
                  Tot.
                </th>
                <th className="py-3 px-2 text-center text-amber-300" title="Campionati in Serie A">
                  A
                </th>
                <th className="py-3 px-2 text-center" title="Campionati in Serie B">
                  B
                </th>
                <th className="py-3 px-2 text-center" title="Campionati in Serie C">
                  C
                </th>
                <th className="py-3 px-2 text-center" title="Campionati in Serie D">
                  D
                </th>
                <th className="py-3 px-2 text-center" title="Campionati nelle Serie Inferiori">
                  Inf.
                </th>
                <th className="py-3 px-2.5 text-center" title="Titoli 1°/2°/3° e Promozioni/Retrocessioni">
                  Palmarès
                </th>
                <th className="py-3 px-2.5 text-right">PG</th>
                <th className="py-3 px-2.5 text-right">GF:GS</th>
                <th className="py-3 px-2.5 text-right">Punti</th>
                <th className="py-3 pl-2.5 pr-4 text-right text-amber-300">Valore</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {filteredAndSorted.map((row, idx) => {
                const isSelected = row.team.code === selectedSummary.team.code;
                return (
                  <tr
                    key={row.team.code}
                    onClick={() => handleSelectRow(row.team.code)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-500/15'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono text-xs tabular-nums text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      {(() => {
                        const rowDisplayName = getTeamDisplayName(
                          row.team.code,
                          row.team.name,
                          season.customTeamNames
                        );
                        return (
                          <div className="flex items-center gap-3">
                            <CountryFlag
                              code={row.team.code}
                              name={rowDisplayName}
                              className="w-7 h-5"
                            />
                            <div className="flex items-baseline gap-2 min-w-0">
                              <span className="font-display text-base font-bold text-slate-100">
                                {row.team.code}
                              </span>
                              <span className="text-slate-300 truncate">
                                {rowDisplayName}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500">
                                #{row.team.rank}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-2.5 px-2.5 text-xs font-mono text-slate-200 whitespace-nowrap">
                      {LEVEL_CONFIG[row.currentSeries].seriesName}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums font-bold text-white">
                      {row.totalChampionships}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-center font-mono tabular-nums font-bold ${
                        row.seriesCounts[1] > 0 ? 'text-amber-300' : 'text-slate-600'
                      }`}
                    >
                      {row.seriesCounts[1]}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-center font-mono tabular-nums ${
                        row.seriesCounts[2] > 0 ? 'text-slate-100 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {row.seriesCounts[2]}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-center font-mono tabular-nums ${
                        row.seriesCounts[3] > 0 ? 'text-slate-200 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {row.seriesCounts[3]}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-center font-mono tabular-nums ${
                        row.seriesCounts[4] > 0 ? 'text-slate-300 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {row.seriesCounts[4]}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-center font-mono tabular-nums ${
                        row.seriesCounts[5] > 0 ? 'text-slate-300 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {row.seriesCounts[5]}
                    </td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-xs tabular-nums whitespace-nowrap">
                      {(() => {
                        const cInfo = teamCupLookup[row.team.code];
                        const cupWins = cInfo?.victories.length ?? 0;
                        const cupParts = cInfo?.participations.length ?? 0;
                        const hasSerieA =
                          row.titles > 0 || row.seconds > 0 || row.thirds > 0;
                        const hasMovements =
                          row.promotions > 0 || row.relegations > 0;
                        if (!hasSerieA && !hasMovements && cupWins === 0 && cupParts === 0) {
                          return <span className="text-slate-600">–</span>;
                        }
                        return (
                          <div className="inline-flex flex-col items-center leading-tight">
                            {hasSerieA ? (
                              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                                <Award className="w-3.5 h-3.5 shrink-0" />
                                {row.titles}-{row.seconds}-{row.thirds}
                              </span>
                            ) : hasMovements ? (
                              <span className="text-slate-300">
                                ↑{row.promotions} ↓{row.relegations}
                              </span>
                            ) : null}
                            {(cupWins > 0 || cupParts > 0) && (
                              <span className="text-[10px] text-emerald-300 mt-0.5">
                                {cupWins > 0 ? `Coppe ${cupWins}` : ''}
                                {cupWins > 0 && cupParts > 0 ? ' · ' : ''}
                                {cupParts > 0 ? `Stemmi ${cupParts}` : ''}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-200">
                      {row.played}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                      {row.goalsFor}:{row.goalsAgainst}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-white">
                      {row.totalPoints}
                    </td>
                    <td className="py-2.5 pl-2.5 pr-4 text-right font-mono tabular-nums font-bold text-amber-300">
                      {formatDecimal(row.totalCoefficient)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
