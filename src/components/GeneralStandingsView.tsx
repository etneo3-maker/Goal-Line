import React, { useMemo, useState } from 'react';
import { ArrowLeft, Search, Trophy } from 'lucide-react';
import {
  formatSeriesMultiplier,
  LEVEL_CONFIG,
  TeamLevel,
} from '../data/teams';
import {
  computeGeneralStandings,
  GeneralStandingRow,
  getEffectiveLevelsMap,
  getTeamDisplayName,
  MultiSeriesSeasonState,
} from '../utils/championship';
import { CountryFlag } from './CountryFlag';

interface GeneralStandingsViewProps {
  season: MultiSeriesSeasonState;
  onSwitchToLeagueStandings: () => void;
  onBackToChampionship: () => void;
  onOpenPodium: () => void;
}

const SERIES_FILTERS: (TeamLevel | 'ALL')[] = ['ALL', 1, 2, 3, 4, 5];
const TIER_BANDS: { level: TeamLevel; start: number; end: number }[] = [
  { level: 1, start: 1, end: 20 },
  { level: 2, start: 21, end: 40 },
  { level: 3, start: 41, end: 60 },
  { level: 4, start: 61, end: 80 },
  { level: 5, start: 81, end: 100 },
];

function formatDecimal(val: number): string {
  return val.toLocaleString('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const GeneralStandingsView: React.FC<GeneralStandingsViewProps> = ({
  season,
  onSwitchToLeagueStandings,
  onBackToChampionship,
  onOpenPodium,
}) => {
  const [sortBy, setSortBy] = useState<'COEFFICIENT' | 'POINTS'>('COEFFICIENT');
  const [seriesFilter, setSeriesFilter] = useState<TeamLevel | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const allRows = useMemo(
    () => computeGeneralStandings(season, sortBy),
    [season, sortBy]
  );

  const effectiveLevels = useMemo(() => getEffectiveLevelsMap(season), [season]);

  // Preserve global rank 1..100 regardless of search/filter
  const rankedRows = useMemo(
    () =>
      allRows.map((row, idx) => ({
        ...row,
        globalPos: idx + 1,
        bandLevel: (Math.floor(idx / 20) + 1) as TeamLevel,
        activePitchLevel: effectiveLevels[row.team.code] ?? row.team.level,
      })),
    [allRows, effectiveLevels]
  );

  const matchesFilters = (
    row: GeneralStandingRow & {
      globalPos: number;
      bandLevel: TeamLevel;
      activePitchLevel: TeamLevel;
    }
  ) => {
    const matchesSeries =
      seriesFilter === 'ALL' || row.currentSeries === seriesFilter;
    const q = query.trim().toLowerCase();
    const displayName = getTeamDisplayName(
      row.team.code,
      row.team.name,
      season.customTeamNames
    );
    const matchesQuery =
      !q ||
      displayName.toLowerCase().includes(q) ||
      row.team.name.toLowerCase().includes(q) ||
      row.team.code.toLowerCase().includes(q);
    return matchesSeries && matchesQuery;
  };

  return (
    <div className="space-y-6">
      {/* Header & Top Switcher */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-wide text-white">
              Classifica Generale · Fasce ogni 20 Squadre
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Stagione {season.seasonNumber} ·{' '}
              {season.seasonNumber === 1
                ? 'Dalla Stagione 2 la fascia di Classifica Generale (1–20, 21–40, 41–60, 61–80, 81–100) determina il livello di ogni squadra: se due avversarie hanno pari livello il campo è 14–15, mentre con scarto di livello la squadra inferiore tiene 14–15 e quella superiore allunga il proprio campo in base alla differenza (fino a 18–19).'
                : 'La fascia da 20 determina il livello di ogni squadra: pari livello → campo 14–15; con scarto di livello la squadra inferiore tiene 14–15 e quella superiore allunga il proprio campo in base alla differenza (fino a 18–19).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={onSwitchToLeagueStandings}
                className="px-3 py-1.5 text-xs font-medium rounded-md text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Classifiche Campionati
              </button>
              <button
                type="button"
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 whitespace-nowrap shrink-0"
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

        {/* Filters & Sort */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
            {SERIES_FILTERS.map((f) => (
              <button
                key={String(f)}
                type="button"
                onClick={() => setSeriesFilter(f)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  seriesFilter === f
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f === 'ALL' ? 'Tutte (100)' : LEVEL_CONFIG[f].seriesName}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setSortBy('COEFFICIENT')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sortBy === 'COEFFICIENT'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Ordina: Valore (Coeff.)
              </button>
              <button
                type="button"
                onClick={() => setSortBy('POINTS')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sortBy === 'POINTS'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Ordina: Punti Totali
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cerca nazione o sigla..."
                aria-label="Cerca squadra nella classifica generale"
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#0D1520] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5 Separated 20-Team Blocks ("stacco ogni 20 squadre") */}
      <div className="space-y-6">
        {TIER_BANDS.map((band) => {
          const bandRows = rankedRows
            .slice(band.start - 1, band.end)
            .filter(matchesFilters);

          if (bandRows.length === 0) return null;

          const tierInfo = LEVEL_CONFIG[band.level];

          return (
            <section
              key={band.level}
              aria-label={`Fascia ${band.start}-${band.end}`}
              className="bg-[#111B27] border border-slate-800/90 rounded-xl overflow-hidden"
            >
              {/* Band Header */}
              <div className="px-4 sm:px-5 py-3 bg-[#0E1724] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-xl font-extrabold text-amber-300">
                    Posizioni {band.start}–{band.end}
                  </span>
                  <span className="text-xs font-mono text-slate-300">
                    · {tierInfo.title} · {tierInfo.rankRange}
                  </span>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {bandRows.length} squadre visualizzate
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-[#0D1520] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 pl-4 pr-2 w-14">Pos</th>
                      <th className="py-2.5 px-3">Squadra</th>
                      <th className="py-2.5 px-2.5">Serie Attuale</th>
                      <th className="py-2.5 px-2.5">Livello Attivo</th>
                      <th className="py-2.5 px-2.5 text-right">PG</th>
                      <th className="py-2.5 px-2.5 text-right">V-N-P</th>
                      <th className="py-2.5 px-2.5 text-right">GF:GS</th>
                      <th className="py-2.5 px-2.5 text-right">DR</th>
                      <th className="py-2.5 px-3 text-right">Punti Tot.</th>
                      <th className="py-2.5 pl-3 pr-4 text-right text-amber-300">
                        Valore (Coeff.)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {bandRows.map((row) => {
                      const seriesInfo = LEVEL_CONFIG[row.currentSeries];
                      const hasAdvantage = row.activePitchLevel < row.currentSeries;
                      const hasDisadvantage = row.activePitchLevel > row.currentSeries;

                      return (
                        <tr
                          key={row.team.code}
                          className="hover:bg-slate-800/35 transition-colors"
                        >
                          <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums font-bold text-slate-200">
                            {row.globalPos}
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
                                      Rank #{row.team.rank}
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}
                          </td>
                          <td className="py-2.5 px-2.5 text-xs font-mono whitespace-nowrap">
                            <span className="text-slate-200">{seriesInfo.seriesName}</span>
                            <span className="text-slate-500 ml-1">
                              ({formatSeriesMultiplier(seriesInfo.seriesMultiplier)})
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-xs font-mono whitespace-nowrap">
                            <span
                              className={
                                hasAdvantage
                                  ? 'text-emerald-300 font-semibold'
                                  : hasDisadvantage
                                  ? 'text-rose-300 font-semibold'
                                  : 'text-slate-300'
                              }
                            >
                              Liv. {row.activePitchLevel}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-200">
                            {row.played}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                            {row.won}-{row.drawn}-{row.lost}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                            {row.goalsFor}:{row.goalsAgainst}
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
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            <span className="font-semibold text-white">
                              {row.totalPoints}
                            </span>
                            {row.archivedPoints > 0 && row.currentSeasonPoints > 0 && (
                              <span className="block text-[10px] text-slate-400">
                                {row.archivedPoints} + {row.currentSeasonPoints}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums">
                            <span className="font-bold text-amber-300">
                              {formatDecimal(row.totalCoefficient)}
                            </span>
                            {row.archivedCoefficient !== 0 &&
                              row.currentSeasonCoefficient !== 0 && (
                                <span className="block text-[10px] text-slate-400">
                                  {formatDecimal(row.archivedCoefficient)} +{' '}
                                  {formatDecimal(row.currentSeasonCoefficient)}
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
          );
        })}
      </div>
    </div>
  );
};
