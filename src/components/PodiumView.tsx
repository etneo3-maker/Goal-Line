import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Crown,
  FastForward,
  Flame,
  Globe,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getTeamByCode, LEVEL_CONFIG, TeamLevel } from '../data/teams';
import {
  computeAllTimeRecords,
  computeStandings,
  CUP_TIER_META,
  CupHallRecord,
  CupLeagueTier,
  getActiveCupBonusMap,
  getTeamDisplayName,
  MultiSeriesSeasonState,
  RecordCardData,
  StandingRow,
} from '../utils/championship';
import { CountryFlag } from './CountryFlag';
import { CupClubLogo } from './CupClubLogo';
import { CupTrophy } from './CupTrophy';

export type PodiumTab = 'LEAGUES' | 'CUPS' | 'RECORDS';

interface PodiumViewProps {
  season: MultiSeriesSeasonState;
  activeTab?: PodiumTab;
  onChangeTab?: (tab: PodiumTab) => void;
  onSimulateLowerSeries: () => void;
  onAdvanceSeason: () => void;
  onGoToChampionship: (level: TeamLevel) => void;
  onOpenGeneralStandings: () => void;
  onOpenCups?: () => void;
  onOpenTeamHistory?: (teamCode: string) => void;
}

type MedalKind = 'ORO' | 'ARGENTO' | 'BRONZO';
type RecordScopeFilter = 'ALL' | 'CARRIERA' | 'STAGIONE' | 'SERIE_A' | 'COPPE';

const EXCHANGES: { upper: TeamLevel; lower: TeamLevel }[] = [
  { upper: 1, lower: 2 },
  { upper: 2, lower: 3 },
  { upper: 3, lower: 4 },
  { upper: 4, lower: 5 },
];

const CUP_TIERS: CupLeagueTier[] = ['CHAMPIONS', 'SILVER', 'BRONZE'];

function formatDecimal(val: number): string {
  return val.toLocaleString('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const MedalBadge: React.FC<{ kind: MedalKind }> = ({ kind }) => {
  const styles: Record<MedalKind, string> = {
    ORO: 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.35)]',
    ARGENTO: 'bg-slate-200 text-slate-950 border-white shadow-[0_0_12px_rgba(226,232,240,0.25)]',
    BRONZO: 'bg-amber-700 text-amber-50 border-amber-500 shadow-[0_0_12px_rgba(180,83,9,0.3)]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-display text-sm font-extrabold tracking-wider uppercase ${styles[kind]}`}
    >
      <Award className="w-4 h-4 shrink-0" />
      {kind}
    </span>
  );
};

const SCOPE_META: Record<
  RecordCardData['scope'],
  { label: string; className: string }
> = {
  CARRIERA: {
    label: 'Carriera',
    className: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  STAGIONE: {
    label: 'Singola Stagione',
    className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  SERIE_A: {
    label: 'Serie A',
    className: 'border-amber-400/50 bg-amber-500/10 text-amber-300',
  },
  COPPE: {
    label: 'Coppe',
    className: 'border-orange-400/50 bg-orange-500/10 text-orange-300',
  },
};

export const PodiumView: React.FC<PodiumViewProps> = ({
  season,
  activeTab,
  onChangeTab,
  onSimulateLowerSeries,
  onAdvanceSeason,
  onGoToChampionship,
  onOpenGeneralStandings,
  onOpenCups,
  onOpenTeamHistory,
}) => {
  const [internalTab, setInternalTab] = useState<PodiumTab>('LEAGUES');
  const currentTab = activeTab ?? internalTab;
  const setTab = (next: PodiumTab) => {
    setInternalTab(next);
    onChangeTab?.(next);
  };

  const [exchangeIdx, setExchangeIdx] = useState<number>(0);
  const [cupTierFilter, setCupTierFilter] = useState<'ALL' | CupLeagueTier>('ALL');
  const [recordScopeFilter, setRecordScopeFilter] = useState<RecordScopeFilter>('ALL');

  const standingsByLevel = useMemo(
    () => ({
      1: computeStandings(season.leagues[1]),
      2: computeStandings(season.leagues[2]),
      3: computeStandings(season.leagues[3]),
      4: computeStandings(season.leagues[4]),
      5: computeStandings(season.leagues[5]),
    }),
    [season.leagues]
  );

  const playedA = season.leagues[1].fixtures.filter((f) => f.played).length;
  const totalA = season.leagues[1].fixtures.length;
  const isSerieAComplete = playedA === totalA;

  const remainingLowerSeries = ([2, 3, 4, 5] as TeamLevel[]).reduce(
    (sum, lvl) =>
      sum + season.leagues[lvl].fixtures.filter((f) => !f.played).length,
    0
  );
  const remainingAllSeries = remainingLowerSeries + (totalA - playedA);
  const areAllSeriesComplete = remainingAllSeries === 0;

  const serieARows = standingsByLevel[1];
  const podium: { place: 1 | 2 | 3; kind: MedalKind; row: StandingRow }[] = [
    { place: 1, kind: 'ORO', row: serieARows[0] },
    { place: 2, kind: 'ARGENTO', row: serieARows[1] },
    { place: 3, kind: 'BRONZO', row: serieARows[2] },
  ];

  const champion = serieARows[0];
  const activeExchange = EXCHANGES[exchangeIdx];
  const relegated = standingsByLevel[activeExchange.upper].slice(-4);
  const promoted = standingsByLevel[activeExchange.lower].slice(0, 4);

  const upperPlayed = season.leagues[activeExchange.upper].fixtures.filter(
    (f) => f.played
  ).length;
  const upperTotal = season.leagues[activeExchange.upper].fixtures.length;
  const lowerPlayed = season.leagues[activeExchange.lower].fixtures.filter(
    (f) => f.played
  ).length;
  const lowerTotal = season.leagues[activeExchange.lower].fixtures.length;

  // Build unified Cup Hall of Fame entries (local awards + synced online editions)
  const activeBonusMap = useMemo(() => getActiveCupBonusMap(season), [season]);

  const cupHallEntries = useMemo(() => {
    const map = new Map<
      string,
      CupHallRecord & {
        isLocalAward: boolean;
        bonusActiveNow: boolean;
      }
    >();

    // 1. Add synced online Cup tournament & 1v1 records first
    for (const rec of season.cupOnlineHall ?? []) {
      const normalizedKey = rec.id.replace(/^(tour-hall-|match-hall-)/, '');
      map.set(normalizedKey, {
        ...rec,
        isLocalAward: false,
        bonusActiveNow: false,
      });
    }

    // 2. Overlay local CupWinnerAward entries (richer season & bonus window info)
    for (const award of season.cupAwards ?? []) {
      const key = award.matchId ?? award.id;
      const existing = map.get(key);
      const isBonusActive =
        season.seasonNumber >= award.bonusStartSeason &&
        season.seasonNumber <= award.bonusEndSeason;
      map.set(key, {
        id: award.id,
        cupTier: award.cupTier,
        editionLabel: existing?.editionLabel ?? `Stagione ${award.earnedAtSeason}`,
        winnerCode: award.teamCode,
        winnerClubName: award.clubName || existing?.winnerClubName || getTeamByCode(award.teamCode).name,
        winnerFlagCode: existing?.winnerFlagCode ?? award.teamCode,
        winnerLogoId: existing?.winnerLogoId,
        winnerLogoColor: existing?.winnerLogoColor,
        ownerName: existing?.ownerName,
        earnedAtSeason: award.earnedAtSeason,
        bonusStartSeason: award.bonusStartSeason,
        bonusEndSeason: award.bonusEndSeason,
        source: existing?.source ?? 'AWARD',
        isLocalAward: true,
        bonusActiveNow: isBonusActive,
      });
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      const sa = a.earnedAtSeason ?? 0;
      const sb = b.earnedAtSeason ?? 0;
      if (sb !== sa) return sb - sa;
      return CUP_TIERS.indexOf(a.cupTier) - CUP_TIERS.indexOf(b.cupTier);
    });
    return list;
  }, [season.cupAwards, season.cupOnlineHall, season.seasonNumber]);

  const filteredCupHall = useMemo(() => {
    if (cupTierFilter === 'ALL') return cupHallEntries;
    return cupHallEntries.filter((e) => e.cupTier === cupTierFilter);
  }, [cupHallEntries, cupTierFilter]);

  const allTimeRecords = useMemo(() => computeAllTimeRecords(season), [season]);
  const filteredRecords = useMemo(() => {
    if (recordScopeFilter === 'ALL') return allTimeRecords.records;
    return allTimeRecords.records.filter((r) => r.scope === recordScopeFilter);
  }, [allTimeRecords.records, recordScopeFilter]);

  return (
    <div className="space-y-6">
      {/* Page Header & Tabs */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-wide text-white">
              Albo d’Oro e Record · Stagione {season.seasonNumber}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Albo campionati di Serie A, Albo d’Oro delle Coppe (Golden, Silver, Bronze) e Albo storico dei Record.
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

            {remainingLowerSeries > 0 && (
              <button
                type="button"
                onClick={onSimulateLowerSeries}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <FastForward className="w-3.5 h-3.5" />
                Simula Serie B–Inf. ({remainingLowerSeries})
              </button>
            )}

            {areAllSeriesComplete && (
              <button
                type="button"
                onClick={onAdvanceSeason}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4" />
                Avvia Stagione {season.seasonNumber + 1} (Mantieni Punti e Applica Scambi)
              </button>
            )}
          </div>
        </div>

        {/* Manual Serie A Reminder when lower series are done or pending */}
        {!isSerieAComplete && (
          <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-amber-300">Serie A manuale:</strong> mancano{' '}
              <strong className="font-mono text-white">{totalA - playedA}</strong> partite di Serie A da giocare manualmente sul campo prima di poter avviare la Stagione {season.seasonNumber + 1}.
            </span>
            <button
              type="button"
              onClick={() => onGoToChampionship(1)}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vai al Calendario Serie A
            </button>
          </div>
        )}

        {/* Section Segmented Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0D1520] border border-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('LEAGUES')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentTab === 'LEAGUES'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            Albo Campionati
          </button>
          <button
            type="button"
            onClick={() => setTab('CUPS')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentTab === 'CUPS'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Albo d’Oro Coppe ({cupHallEntries.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('RECORDS')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentTab === 'RECORDS'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Albo dei Record
          </button>
        </div>
      </section>

      {/* TAB 1: ALBO CAMPIONATI */}
      {currentTab === 'LEAGUES' && (
        <>
          {playedA === 0 ? (
            <section
              aria-label="Albo Campionati vuoto ad inizio stagione"
              className="bg-[#111B27] border border-slate-800/90 rounded-xl p-8 text-center space-y-3"
            >
              <Trophy className="w-11 h-11 text-amber-400/60 mx-auto" />
              <h2 className="font-display text-2xl font-bold text-white">
                Albo d’Oro Stagione {season.seasonNumber} ancora vuoto
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
                Nessuna partita di Serie A è stata ancora disputata nella Stagione {season.seasonNumber}. I nomi sul podio (Oro, Argento, Bronzo) compariranno solo dopo l’inizio del campionato e il titolo sarà assegnato al termine della stagione.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onGoToChampionship(1)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                >
                  Inizia la Serie A · Stagione {season.seasonNumber}
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Champion Spotlight Card */}
              <section
                aria-label="Campione di Serie A"
                className="bg-[#111B27] border border-amber-400/50 rounded-xl p-5 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-6"
              >
                <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                  {(() => {
                    const champName = getTeamDisplayName(
                      champion.team.code,
                      champion.team.name,
                      season.customTeamNames
                    );
                    return (
                      <>
                        <CountryFlag
                          code={champion.team.code}
                          name={champName}
                          className="w-24 h-16 ring-2 ring-amber-400/70 shadow-lg"
                        />
                        <div>
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mb-2">
                            <MedalBadge kind="ORO" />
                            <span className="text-xs font-mono text-amber-300 uppercase tracking-wider">
                              {isSerieAComplete
                                ? `Campione di Serie A · Stagione ${season.seasonNumber}`
                                : `1° Posto Provvisorio · ${playedA}/${totalA} partite`}
                            </span>
                          </div>
                          <h2 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-wide leading-none">
                            {champName}
                          </h2>
                          <p className="text-sm text-slate-300 font-mono mt-2 tabular-nums">
                            {champion.team.code} · Ranking #{champion.team.rank} · {champion.points} Punti ·
                            Coeff. {formatDecimal(champion.coefficient)} · Reti {champion.goalsFor}:{champion.goalsAgainst}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="flex flex-col items-center md:items-end gap-2 shrink-0">
                  <Trophy className="w-12 h-12 text-amber-400" />
                  <span className="text-xs font-mono text-slate-400">
                    {isSerieAComplete ? 'Titolo Assegnato' : 'In attesa di completamento'}
                  </span>
                </div>
              </section>

              {/* Top 3 Podium Cards (ORO, ARGENTO, BRONZO) */}
              <section aria-label="Podio Serie A" className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {podium.map(({ place, kind, row }) => {
                  const borderHighlight =
                    kind === 'ORO'
                      ? 'border-amber-400/70'
                      : kind === 'ARGENTO'
                      ? 'border-slate-300/60'
                      : 'border-amber-700/80';

                  return (
                    <div
                      key={place}
                      className={`bg-[#111B27] border ${borderHighlight} rounded-xl p-5 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-2xl font-extrabold text-slate-200 tabular-nums">
                          {place}° Posto
                        </span>
                        <MedalBadge kind={kind} />
                      </div>

                      <div className="flex items-center gap-3.5">
                        {(() => {
                          const rowName = getTeamDisplayName(
                            row.team.code,
                            row.team.name,
                            season.customTeamNames
                          );
                          return (
                            <>
                              <CountryFlag
                                code={row.team.code}
                                name={rowName}
                                className="w-14 h-9 ring-1 ring-white/20"
                              />
                              <div className="min-w-0">
                                <div className="font-display text-2xl font-bold text-white leading-tight truncate">
                                  {rowName}
                                </div>
                                <div className="text-xs font-mono text-slate-400 mt-0.5">
                                  {row.team.code} · Rank #{row.team.rank}
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </div>

                      <div className="border-t border-slate-800/80 pt-3 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                        <div>
                          <div className="text-slate-400">Punti</div>
                          <div className="text-base font-bold text-white">{row.points}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">DR</div>
                          <div className="text-base font-bold text-slate-200">
                            {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Coeff.</div>
                          <div className="text-base font-bold text-amber-300">
                            {formatDecimal(row.coefficient)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </section>
            </>
          )}

          {/* Exchanges Across All 5 Series */}
          <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-100">
                  Scambi Promozioni e Retrocessioni (4 per Serie)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Le squadre promosse e retrocesse mantengono i punti accumulati nella Classifica Generale e nella nuova serie maturano punti con il nuovo coefficiente.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
                {EXCHANGES.map((ex, idx) => (
                  <button
                    key={`${ex.upper}-${ex.lower}`}
                    type="button"
                    onClick={() => setExchangeIdx(idx)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      exchangeIdx === idx
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {LEVEL_CONFIG[ex.upper].seriesName} ↔ {LEVEL_CONFIG[ex.lower].seriesName}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1">
              {/* Relegated 4 */}
              <div className="bg-[#0D1520] border border-slate-800/80 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-rose-300 inline-flex items-center gap-1.5">
                      <ArrowDownRight className="w-4 h-4" />
                      Retrocesse in {LEVEL_CONFIG[activeExchange.lower].seriesName} (17°–20°)
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400">
                      {LEVEL_CONFIG[activeExchange.upper].seriesName} · {upperPlayed}/{upperTotal} partite
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToChampionship(activeExchange.upper)}
                    className="text-xs text-slate-300 hover:text-white underline underline-offset-2 whitespace-nowrap shrink-0"
                  >
                    Apri {LEVEL_CONFIG[activeExchange.upper].seriesName}
                  </button>
                </div>

                {upperPlayed === 0 ? (
                  <div className="py-5 text-center text-xs text-slate-400 border-t border-slate-800/80">
                    Nessuna partita disputata finora in {LEVEL_CONFIG[activeExchange.upper].seriesName}: l’elenco sarà popolato a campionato iniziato.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/80">
                    {relegated.map((row, idx) => {
                      const rowName = getTeamDisplayName(
                        row.team.code,
                        row.team.name,
                        season.customTeamNames
                      );
                      return (
                        <div
                          key={row.team.code}
                          className="py-2 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-xs font-bold text-rose-300 w-7 tabular-nums">
                              {17 + idx}°
                            </span>
                            <CountryFlag code={row.team.code} name={rowName} className="w-8 h-5" />
                            <div className="min-w-0">
                              <div className="font-display text-base font-bold text-slate-100 leading-none">
                                {row.team.code} · {rowName}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                PG {row.played} · GF {row.goalsFor} / GS {row.goalsAgainst}
                              </div>
                            </div>
                          </div>
                          <div className="text-right font-mono text-xs tabular-nums shrink-0">
                            <div className="font-bold text-white">{row.points} pt</div>
                            <div className="text-slate-400">Coeff. {formatDecimal(row.coefficient)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Promoted 4 */}
              <div className="bg-[#0D1520] border border-slate-800/80 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-emerald-300 inline-flex items-center gap-1.5">
                      <ArrowUpRight className="w-4 h-4" />
                      Promosse in {LEVEL_CONFIG[activeExchange.upper].seriesName} (1°–4°)
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400">
                      {LEVEL_CONFIG[activeExchange.lower].seriesName} · {lowerPlayed}/{lowerTotal} partite
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToChampionship(activeExchange.lower)}
                    className="text-xs text-slate-300 hover:text-white underline underline-offset-2 whitespace-nowrap shrink-0"
                  >
                    Apri {LEVEL_CONFIG[activeExchange.lower].seriesName}
                  </button>
                </div>

                {lowerPlayed === 0 ? (
                  <div className="py-5 text-center text-xs text-slate-400 border-t border-slate-800/80">
                    Nessuna partita disputata finora in {LEVEL_CONFIG[activeExchange.lower].seriesName}: l’elenco sarà popolato a campionato iniziato.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/80">
                    {promoted.map((row, idx) => {
                      const rowName = getTeamDisplayName(
                        row.team.code,
                        row.team.name,
                        season.customTeamNames
                      );
                      return (
                        <div
                          key={row.team.code}
                          className="py-2 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-xs font-bold text-emerald-300 w-7 tabular-nums">
                              {idx + 1}°
                            </span>
                            <CountryFlag code={row.team.code} name={rowName} className="w-8 h-5" />
                            <div className="min-w-0">
                              <div className="font-display text-base font-bold text-slate-100 leading-none">
                                {row.team.code} · {rowName}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                PG {row.played} · GF {row.goalsFor} / GS {row.goalsAgainst}
                              </div>
                            </div>
                          </div>
                          <div className="text-right font-mono text-xs tabular-nums shrink-0">
                            <div className="font-bold text-white">{row.points} pt</div>
                            <div className="text-slate-400">Coeff. {formatDecimal(row.coefficient)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Historical Archive */}
          {season.archive.length > 0 && (
            <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-100">
                Storico Stagioni Concluse (Serie A)
              </h2>
              <div className="divide-y divide-slate-800/80">
                {season.archive.map((item) => {
                  const champDisplay = getTeamDisplayName(
                    item.champion.code,
                    item.champion.name,
                    season.customTeamNames
                  );
                  return (
                    <div
                      key={item.season}
                      className="py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="font-display text-lg font-bold text-amber-300">
                          Stagione {item.season}
                        </span>
                        <span className="inline-flex items-center gap-2 text-slate-100 font-semibold">
                          <CountryFlag code={item.champion.code} name={champDisplay} className="w-6 h-4" />
                          1° {champDisplay} ({item.champion.code}) · {item.champion.points} pt · {formatDecimal(item.champion.coefficient)}
                        </span>
                        <span className="text-slate-300">
                          2° {getTeamDisplayName(item.second.code, item.second.name, season.customTeamNames)} ({item.second.points} pt)
                        </span>
                        <span className="text-amber-500">
                          3° {getTeamDisplayName(item.third.code, item.third.name, season.customTeamNames)} ({item.third.points} pt)
                        </span>
                      </div>
                      <div className="font-mono text-slate-400">
                        A↔B: ↓ {item.relegatedFromA.join(', ')} · ↑ {item.promotedToA.join(', ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* TAB 2: ALBO D'ORO DELLE COPPE */}
      {currentTab === 'CUPS' && (
        <div className="space-y-5">
          {/* Three Cups Summary Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CUP_TIERS.map((tier) => {
              const meta = CUP_TIER_META[tier];
              const tierEntries = cupHallEntries.filter((e) => e.cupTier === tier);
              const latestWinner = tierEntries[0] ?? null;

              return (
                <div
                  key={tier}
                  className={`bg-[#111B27] border ${meta.borderClass} rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className={`font-display text-2xl font-extrabold ${meta.accentClass}`}>
                        {meta.name}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        {meta.positionsLabel} · {tierEntries.length}{' '}
                        {tierEntries.length === 1 ? 'edizione vinta' : 'edizioni vinte'}
                      </div>
                    </div>
                    <CupTrophy tier={tier} className="w-14 h-14" />
                  </div>

                  {latestWinner ? (
                    <div className="bg-[#0D1520] border border-slate-800 rounded-lg p-3 space-y-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Campione più recente
                      </div>
                      <div className="flex items-center gap-2">
                        <CountryFlag
                          code={latestWinner.winnerFlagCode}
                          name={latestWinner.winnerClubName}
                          className="w-6 h-4 shrink-0"
                        />
                        <span className="font-display text-lg font-bold text-white truncate">
                          {latestWinner.winnerClubName}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-amber-300">
                        {latestWinner.editionLabel} · {latestWinner.winnerCode}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#0D1520] border border-slate-800/80 rounded-lg p-3 text-xs text-slate-400">
                      Trofeo ancora vacante · Completa la Serie A della Stagione per disputare la {meta.name}.
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* Cup Champions Archive */}
          <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  Bacheca Storica dei Vincitori delle Coppe
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tutte le squadre che hanno conquistato Golden, Silver e Bronze League con trofeo, club e stato del Bonus Campo +1 (14 → 15 per 3 campionati).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
                  {(['ALL', 'CHAMPIONS', 'SILVER', 'BRONZE'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setCupTierFilter(tier)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        cupTierFilter === tier
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tier === 'ALL' ? 'Tutte' : CUP_TIER_META[tier].shortName}
                    </button>
                  ))}
                </div>
                {onOpenCups && (
                  <button
                    type="button"
                    onClick={onOpenCups}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/50 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-200 whitespace-nowrap cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Apri Coppe Online
                  </button>
                )}
              </div>
            </div>

            {filteredCupHall.length === 0 ? (
              <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-8 text-center space-y-2.5">
                <Trophy className="w-10 h-10 text-amber-400/60 mx-auto" />
                <div className="font-display text-xl font-bold text-slate-200">
                  Nessuna Coppa ancora proclamata in questa categoria
                </div>
                <p className="text-xs text-slate-400 max-w-lg mx-auto">
                  Al termine di ogni Campionato di Serie A in manuale le prime 6 squadre si qualificano a Golden (1ª–2ª), Silver (3ª–4ª) e Bronze League (5ª–6ª) fino al limite di 40 posti per Coppa. Rinomina le qualificate entro 24h, gioca le gare IN CASA nella settimana delle Coppe e proclama il Campione per scriverne il nome in questo Albo d’Oro.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredCupHall.map((entry) => {
                  const meta = CUP_TIER_META[entry.cupTier];
                  const originTeam = getTeamByCode(entry.winnerCode);
                  const activeBonusForTeam = activeBonusMap[entry.winnerCode];
                  const remainingBonusSeasons =
                    entry.bonusEndSeason !== undefined &&
                    season.seasonNumber >= (entry.bonusStartSeason ?? 0) &&
                    season.seasonNumber <= entry.bonusEndSeason
                      ? entry.bonusEndSeason - season.seasonNumber + 1
                      : 0;

                  return (
                    <div
                      key={entry.id}
                      className={`bg-[#0D1520] border ${meta.borderClass} rounded-xl p-4 flex items-center gap-3.5`}
                    >
                      <CupTrophy tier={entry.cupTier} className="w-14 h-14 shrink-0" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`text-xs font-bold ${meta.accentClass}`}>
                            {meta.name}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {entry.editionLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 min-w-0">
                          {entry.winnerLogoId && entry.winnerLogoColor && (
                            <CupClubLogo
                              logoId={entry.winnerLogoId}
                              color={entry.winnerLogoColor}
                              className="w-7 h-7 shrink-0"
                            />
                          )}
                          <CountryFlag
                            code={entry.winnerFlagCode}
                            name={entry.winnerClubName}
                            className="w-6 h-4 ring-1 ring-white/20 shrink-0"
                          />
                          <span className="font-display text-xl font-bold text-white truncate">
                            {entry.winnerClubName}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                          <span>
                            Nazionale: {originTeam.name} ({originTeam.code})
                            {entry.ownerName ? ` · ${entry.ownerName}` : ''}
                          </span>
                          {onOpenTeamHistory && (
                            <button
                              type="button"
                              onClick={() => onOpenTeamHistory(originTeam.code)}
                              className="text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                            >
                              Palmarès
                            </button>
                          )}
                        </div>

                        {entry.isLocalAward && (
                          <div className="pt-0.5">
                            {remainingBonusSeasons > 0 || activeBonusForTeam?.id === entry.id ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300">
                                <Sparkles className="w-3 h-3" />
                                Bonus Campo +1 (14→15) attivo · Stag. {entry.bonusStartSeason}–{entry.bonusEndSeason}
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono text-slate-500">
                                Bonus Campo +1 concluso (Stag. {entry.bonusStartSeason}–{entry.bonusEndSeason}) · Trofeo conservato
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: ALBO DEI RECORD */}
      {currentTab === 'RECORDS' && (
        <div className="space-y-5">
          <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-300">
              <span>
                Stagioni concluse:{' '}
                <strong className="text-white">{allTimeRecords.totalCompletedSeasons}</strong>
              </span>
              <span>
                Coppe sbloccate (1 per Stagione):{' '}
                <strong className="text-amber-300">{allTimeRecords.totalUnlockedCycles}</strong>
              </span>
              <span>
                Presenze Coppa registrate:{' '}
                <strong className="text-emerald-300">
                  {Math.floor(allTimeRecords.totalCupMatchesRecorded / 2)} incontri (
                  {allTimeRecords.totalCupMatchesRecorded} presenze club)
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
              {(
                [
                  ['ALL', 'Tutti'],
                  ['CARRIERA', 'Carriera'],
                  ['STAGIONE', 'Singola Stagione'],
                  ['SERIE_A', 'Serie A'],
                  ['COPPE', 'Coppe'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRecordScopeFilter(key)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    recordScopeFilter === key
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section
            aria-label="Albo dei Record"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {filteredRecords.map((rec) => {
              const scopeMeta = SCOPE_META[rec.scope];
              const leader = rec.leaders[0] ?? null;
              const runners = rec.leaders.slice(1);

              return (
                <article
                  key={rec.id}
                  className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-white leading-tight">
                        {rec.title}
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">{rec.subtitle}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 ${scopeMeta.className}`}
                    >
                      {scopeMeta.label}
                    </span>
                  </div>

                  {!leader ? (
                    <div className="bg-[#0D1520] border border-slate-800/80 rounded-lg p-3.5 text-xs text-slate-400 flex items-center gap-2.5">
                      {rec.scope === 'COPPE' ? (
                        <Trophy className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : rec.id.includes('defense') ? (
                        <Shield className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <Flame className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <span>{rec.emptyMessage ?? 'Nessun dato ancora disponibile.'}</span>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {/* #1 Record Leader */}
                      {(() => {
                        const displayName = getTeamDisplayName(
                          leader.team.code,
                          leader.team.name,
                          season.customTeamNames
                        );
                        return (
                          <div className="bg-[#0D1520] border border-amber-400/50 rounded-lg p-3.5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-display text-lg font-extrabold text-amber-300 w-5 shrink-0">
                                1°
                              </span>
                              <CountryFlag
                                code={leader.team.code}
                                name={displayName}
                                className="w-9 h-6 ring-1 ring-white/20 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {onOpenTeamHistory ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenTeamHistory(leader.team.code)}
                                      className="font-display text-lg font-bold text-white hover:text-amber-300 truncate text-left cursor-pointer"
                                    >
                                      {displayName}
                                    </button>
                                  ) : (
                                    <span className="font-display text-lg font-bold text-white truncate">
                                      {displayName}
                                    </span>
                                  )}
                                  <span className="text-[11px] font-mono text-slate-400">
                                    ({leader.team.code})
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-400 truncate">
                                  {leader.detailLabel}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="font-display text-2xl font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                                {leader.valueLabel}
                              </div>
                              <div className="mt-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-yellow-300 text-slate-950 font-mono text-[10px] font-extrabold whitespace-nowrap">
                                ★ +1 Estr. Gialla (Camp.)
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* #2 and #3 Runners-Up */}
                      {runners.length > 0 && (
                        <div className="divide-y divide-slate-800/70 bg-[#0D1520]/60 border border-slate-800/80 rounded-lg px-3">
                          {runners.map((entry, idx) => {
                            const displayName = getTeamDisplayName(
                              entry.team.code,
                              entry.team.name,
                              season.customTeamNames
                            );
                            return (
                              <div
                                key={`${rec.id}-${entry.team.code}-${idx}`}
                                className="py-2 flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="font-mono font-bold text-slate-400 w-5 shrink-0 tabular-nums">
                                    {idx + 2}°
                                  </span>
                                  <CountryFlag
                                    code={entry.team.code}
                                    name={displayName}
                                    className="w-6 h-4 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    {onOpenTeamHistory ? (
                                      <button
                                        type="button"
                                        onClick={() => onOpenTeamHistory(entry.team.code)}
                                        className="font-semibold text-slate-200 hover:text-amber-300 truncate text-left cursor-pointer"
                                      >
                                        {displayName} ({entry.team.code})
                                      </button>
                                    ) : (
                                      <span className="font-semibold text-slate-200 truncate">
                                        {displayName} ({entry.team.code})
                                      </span>
                                    )}
                                    <div className="text-[10px] font-mono text-slate-500 truncate">
                                      {entry.detailLabel}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-mono font-bold text-slate-200 tabular-nums whitespace-nowrap shrink-0">
                                  {entry.valueLabel}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
};
