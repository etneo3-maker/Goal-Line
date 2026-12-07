import React, { useMemo, useState } from 'react';
import { ArrowLeft, Trophy } from 'lucide-react';
import {
  formatSeriesMultiplier,
  LEVEL_CONFIG,
  TeamLevel,
} from '../data/teams';
import {
  computeStandings,
  getTeamDisplayName,
  MultiSeriesSeasonState,
} from '../utils/championship';
import { CountryFlag } from './CountryFlag';
import { GeneralStandingsView } from './GeneralStandingsView';

interface StandingsViewProps {
  season: MultiSeriesSeasonState;
  activeLevel: TeamLevel;
  mode: 'LEAGUE' | 'GENERAL';
  onChangeMode: (mode: 'LEAGUE' | 'GENERAL') => void;
  onSelectLevel: (level: TeamLevel) => void;
  onBackToChampionship: () => void;
  onOpenPodium: () => void;
}

const ALL_SERIES: TeamLevel[] = [1, 2, 3, 4, 5];

function formatDecimal(val: number): string {
  return val.toLocaleString('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const StandingsView: React.FC<StandingsViewProps> = ({
  season,
  activeLevel,
  mode,
  onChangeMode,
  onSelectLevel,
  onBackToChampionship,
  onOpenPodium,
}) => {
  const championship = season.leagues[activeLevel];
  const totalRounds = championship.doubleRound ? 38 : 19;

  const maxPlayedRound = useMemo(() => {
    let maxR = 0;
    for (const f of championship.fixtures) {
      if (f.played && f.round > maxR) maxR = f.round;
    }
    return maxR;
  }, [championship.fixtures]);

  const [upToRound, setUpToRound] = useState<number | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'COEFFICIENT' | 'POINTS'>('COEFFICIENT');

  const effectiveMaxRound = upToRound === 'ALL' ? undefined : upToRound;

  const rows = useMemo(
    () => computeStandings(championship, effectiveMaxRound, sortBy),
    [championship, effectiveMaxRound, sortBy]
  );

  if (mode === 'GENERAL') {
    return (
      <GeneralStandingsView
        season={season}
        onSwitchToLeagueStandings={() => onChangeMode('LEAGUE')}
        onBackToChampionship={onBackToChampionship}
        onOpenPodium={onOpenPodium}
      />
    );
  }

  const levelInfo = LEVEL_CONFIG[championship.level];
  const playedMatchesCount = championship.fixtures.filter(
    (f) => f.played && (effectiveMaxRound === undefined || f.round <= effectiveMaxRound)
  ).length;

  return (
    <div className="space-y-5">
      {/* Header & Top Switcher */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-wide text-white">
              Classifica Progressiva · {levelInfo.seriesName} (Stagione {season.seasonNumber})
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Coefficiente{' '}
              <span className="font-mono text-amber-300 font-semibold">
                {formatSeriesMultiplier(levelInfo.seriesMultiplier, 'full')}
              </span>{' '}
              · {playedMatchesCount} incontri conteggiati
              {championship.level === 1 && ' · 1°–3° Podio · 17°–20° Retrocessione in Serie B'}
              {championship.level > 1 &&
                championship.level < 5 &&
                ` · 1°–4° Promozione in ${LEVEL_CONFIG[(championship.level - 1) as TeamLevel].seriesName} · 17°–20° Retrocessione in ${LEVEL_CONFIG[(championship.level + 1) as TeamLevel].seriesName}`}
              {championship.level === 5 && ' · 1°–4° Promozione in Serie D'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
              <button
                type="button"
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 whitespace-nowrap shrink-0"
              >
                Classifiche Campionati
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('GENERAL')}
                className="px-3 py-1.5 text-xs font-medium rounded-md text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Classifica Generale (100)
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenPodium}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500/15 border border-amber-400/60 hover:bg-amber-500/25 text-xs font-semibold text-amber-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Trophy className="w-3.5 h-3.5" />
              Albo d’Oro
            </button>

            <button
              type="button"
              onClick={onBackToChampionship}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Campionato
            </button>
          </div>
        </div>

        {/* Series Switcher + Sort Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
            {ALL_SERIES.map((lvl) => {
              const cfg = LEVEL_CONFIG[lvl];
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setUpToRound('ALL');
                    onSelectLevel(lvl);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    championship.level === lvl
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  {cfg.seriesName}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setSortBy('COEFFICIENT')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sortBy === 'COEFFICIENT'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Ordina: Coefficiente
              </button>
              <button
                type="button"
                onClick={() => setSortBy('POINTS')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sortBy === 'POINTS'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Ordina: Punti
              </button>
            </div>

            <div className="text-xs text-slate-300">
              <span className="font-mono text-amber-300">
                {levelInfo.seriesMultiplier === 1
                  ? 'Punti + 0,5 × DR (senza bonus)'
                  : `(Punti + 0,5 × DR) ${formatSeriesMultiplier(levelInfo.seriesMultiplier)}`}
              </span>
            </div>
          </div>
        </div>

        {/* Progressive Round Scrubber */}
        <div className="border-t border-slate-800/80 pt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400 mr-1">
            Progressione alla giornata:
          </span>
          <button
            type="button"
            onClick={() => setUpToRound('ALL')}
            className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
              upToRound === 'ALL'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-[#0D1520] border border-slate-800 text-slate-300 hover:border-slate-600'
            }`}
          >
            Attuale
          </button>
          {Array.from({ length: totalRounds }, (_, i) => i + 1).map((r) => {
            const disabled = r > maxPlayedRound;
            return (
              <button
                key={r}
                type="button"
                disabled={disabled}
                onClick={() => setUpToRound(r)}
                className={`px-2 py-1 rounded text-xs font-mono tabular-nums transition-colors ${
                  upToRound === r
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : disabled
                    ? 'bg-[#0D1520]/40 text-slate-600 border border-slate-800/40 cursor-not-allowed'
                    : 'bg-[#0D1520] border border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                G{r}
              </button>
            );
          })}
        </div>
      </section>

      {/* Standings Table */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0D1520] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-3 pl-4 pr-2 w-24">#</th>
                <th className="py-3 px-3">Squadra</th>
                <th className="py-3 px-2.5 text-right" title="Partite Giocate">
                  PG
                </th>
                <th className="py-3 px-2.5 text-right" title="Vittorie">
                  V
                </th>
                <th className="py-3 px-2.5 text-right" title="Pareggi">
                  N
                </th>
                <th className="py-3 px-2.5 text-right" title="Sconfitte">
                  P
                </th>
                <th className="py-3 px-2.5 text-right" title="Reti Segnate">
                  GF
                </th>
                <th className="py-3 px-2.5 text-right" title="Reti Subite">
                  GS
                </th>
                <th className="py-3 px-2.5 text-right" title="Differenza Reti">
                  DR
                </th>
                <th className="py-3 px-3 text-right" title="Punti (3/1/0)">
                  Punti
                </th>
                <th
                  className="py-3 pl-3 pr-4 text-right text-amber-300"
                  title="Valore = (Punti + 0,5 × DR) × Coefficiente Serie"
                >
                  Totale ({formatSeriesMultiplier(levelInfo.seriesMultiplier)})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {rows.map((row, idx) => {
                const pos = idx + 1;
                const diffDelta =
                  row.previousCoefficient !== null
                    ? Number((row.coefficient - row.previousCoefficient).toFixed(2))
                    : null;

                const isSerieA = championship.level === 1;
                const isRelegationZone = championship.level < 5 && pos >= 17;
                const isPromotionZone = championship.level > 1 && pos <= 4;

                let zoneLabel = '';
                let zoneClass = 'text-slate-400';
                if (isSerieA) {
                  if (pos === 1) {
                    zoneLabel = 'ORO';
                    zoneClass = 'text-amber-300';
                  } else if (pos === 2) {
                    zoneLabel = 'ARG';
                    zoneClass = 'text-slate-200';
                  } else if (pos === 3) {
                    zoneLabel = 'BRO';
                    zoneClass = 'text-amber-500';
                  } else if (isRelegationZone) {
                    zoneLabel = 'RET';
                    zoneClass = 'text-rose-400';
                  }
                } else {
                  if (isPromotionZone) {
                    zoneLabel = 'PRO';
                    zoneClass = 'text-emerald-300';
                  } else if (isRelegationZone) {
                    zoneLabel = 'RET';
                    zoneClass = 'text-rose-400';
                  }
                }

                return (
                  <tr
                    key={row.team.code}
                    className={`hover:bg-slate-800/35 transition-colors ${
                      isSerieA && pos === 1 && row.played > 0
                        ? 'bg-amber-500/[0.05]'
                        : isRelegationZone
                        ? 'bg-rose-500/[0.03]'
                        : isPromotionZone
                        ? 'bg-emerald-500/[0.03]'
                        : ''
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums font-semibold">
                      <span className={zoneClass}>{pos}</span>
                      {zoneLabel && (
                        <span className={`ml-1.5 text-[10px] ${zoneClass}`}>
                          {zoneLabel}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {(() => {
                        const displayName = getTeamDisplayName(
                          row.team.code,
                          row.team.name,
                          season.customTeamNames
                        );
                        return (
                          <div className="flex items-center gap-3">
                            <CountryFlag
                              code={row.team.code}
                              name={displayName}
                              className="w-7 h-5"
                            />
                            <div className="flex items-baseline gap-2 min-w-0">
                              <span className="font-display text-base font-bold text-slate-100">
                                {row.team.code}
                              </span>
                              <span className="text-slate-300 truncate">
                                {displayName}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500">
                                #{row.team.rank}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-200">
                      {row.played}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {row.won}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {row.drawn}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {row.lost}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-200">
                      {row.goalsFor}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-200">
                      {row.goalsAgainst}
                    </td>
                    <td
                      className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                        row.goalDiff > 0
                          ? 'text-emerald-300'
                          : row.goalDiff < 0
                          ? 'text-rose-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-white">
                      {row.points}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums">
                      <span className="font-bold text-amber-300">
                        {formatDecimal(row.coefficient)}
                      </span>
                      {diffDelta !== null && diffDelta !== 0 && (
                        <span
                          className={`ml-1.5 text-[11px] ${
                            diffDelta > 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          ({diffDelta > 0 ? '+' : ''}
                          {formatDecimal(diffDelta)})
                        </span>
                      )}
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
