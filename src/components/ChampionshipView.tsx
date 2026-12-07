import React, { useEffect, useState } from 'react';
import { Clock, Edit3, FastForward, Lock, Play, Trophy } from 'lucide-react';
import {
  formatSeriesMultiplier,
  getTeamByCode,
  LEVEL_CONFIG,
  TeamLevel,
} from '../data/teams';
import {
  ChampionshipBet,
  ChampionshipFixture,
  ChampionshipState,
  CupWinnerAward,
  getLeaguePointsMap,
  getTeamDisplayName,
  resolveChampionshipPointsAdvantage,
  resolveMatchPitchSpecs,
  TeamBetEffect,
} from '../utils/championship';
import {
  formatCountdownRome,
  getBiWeeklyScheduleSnapshot,
} from '../utils/scheduleCalendar';
import { CountryFlag } from './CountryFlag';

interface ChampionshipViewProps {
  seasonNumber: number;
  championship: ChampionshipState;
  effectiveLevels: Record<string, TeamLevel>;
  activeBonuses?: Record<string, CupWinnerAward>;
  recordHolders?: Record<string, string[]>;
  betEffects?: TeamBetEffect[];
  sportsBets?: ChampionshipBet[];
  customTeamNames?: Record<string, string>;
  serieACustomizedCount?: number;
  newlyPromotedToACodes?: string[];
  selectedRound: number;
  activeFixtureId: string | null;
  onSelectLevel: (level: TeamLevel) => void;
  onSelectRound: (round: number) => void;
  onPlayFixture: (fixture: ChampionshipFixture) => void;
  onSimulateFixture: (fixtureId: string) => void;
  onSimulateRound: (round: number) => void;
  onSimulateAll: () => void;
  onToggleDoubleRound: (doubleRound: boolean) => void;
  onOpenSerieARename?: () => void;
  onOpenStandings: () => void;
  onOpenPodium: () => void;
}

const LEVELS: TeamLevel[] = [1, 2, 3, 4, 5];

export const ChampionshipView: React.FC<ChampionshipViewProps> = ({
  seasonNumber,
  championship,
  effectiveLevels,
  activeBonuses,
  recordHolders,
  betEffects,
  sportsBets,
  customTeamNames,
  serieACustomizedCount = 0,
  newlyPromotedToACodes = [],
  selectedRound,
  activeFixtureId,
  onSelectLevel,
  onSelectRound,
  onPlayFixture,
  onSimulateFixture,
  onSimulateRound,
  onSimulateAll,
  onToggleDoubleRound,
  onOpenSerieARename,
  onOpenStandings,
  onOpenPodium,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const scheduleSnapshot = React.useMemo(
    () => getBiWeeklyScheduleSnapshot(nowMs),
    [nowMs]
  );

  const levelInfo = LEVEL_CONFIG[championship.level];
  const totalRounds = championship.doubleRound ? 38 : 19;
  const playedTotal = championship.fixtures.filter((f) => f.played).length;
  const totalFixtures = championship.fixtures.length;

  const roundFixtures = championship.fixtures.filter(
    (f) => f.round === selectedRound
  );
  const roundUnplayed = roundFixtures.filter((f) => !f.played).length;
  const isSerieA = championship.level === 1;
  const leaguePointsMap = React.useMemo(
    () => getLeaguePointsMap(championship),
    [championship]
  );

  return (
    <div className="space-y-5">
      {/* Championship Header & Controls */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-wide text-white">
              Campionato {levelInfo.seriesName} · Stagione {seasonNumber}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 font-mono tabular-nums">
              {levelInfo.title} · {championship.doubleRound ? 'Andata/Ritorno (38G)' : 'Solo Andata (19G)'} ·{' '}
              {levelInfo.seriesMultiplier === 1
                ? 'Senza bonus'
                : `Moltiplicatore ${formatSeriesMultiplier(levelInfo.seriesMultiplier)}`}{' '}
              ·{' '}
              <span className="text-slate-200">
                {playedTotal}/{totalFixtures} partite giocate
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenStandings}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Trophy className="w-3.5 h-3.5" />
              Classifica
            </button>

            <button
              type="button"
              onClick={onOpenPodium}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-400/60 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-200 transition-colors whitespace-nowrap shrink-0"
            >
              Podio e Verdetti
            </button>

            {isSerieA && onOpenSerieARename && (
              <button
                type="button"
                onClick={onOpenSerieARename}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-xs font-semibold text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Nomi Serie A ({serieACustomizedCount}/20)
                {seasonNumber >= 2 && newlyPromotedToACodes.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-[10px] font-mono text-emerald-200">
                    +{newlyPromotedToACodes.length} promosse
                  </span>
                )}
              </button>
            )}

            {!isSerieA && roundUnplayed > 0 && (
              <button
                type="button"
                onClick={() => onSimulateRound(selectedRound)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                Simula Giornata {selectedRound}
              </button>
            )}

            {!isSerieA && playedTotal < totalFixtures && (
              <button
                type="button"
                onClick={onSimulateAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <FastForward className="w-3.5 h-3.5" />
                Simula Tutto
              </button>
            )}
          </div>
        </div>

        {isSerieA ? (
          <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 space-y-1">
            <div>
              <strong className="text-amber-300">Serie A · Solo Gioco Manuale:</strong> tutte le partite della massima serie si giocano sul campo premendo <strong>Estrai Numero</strong> (simulazione automatica disabilitata; resta attiva solo per Serie B, C, D e Inferiori).
            </div>
            <div className="text-sky-200/95">
              <strong className="text-sky-300">Cambio Nomi Squadre (solo con accesso in Serie A):</strong>{' '}
              {seasonNumber === 1
                ? 'puoi rinominare subito le squadre di Serie A così arrivano alle Coppe già personalizzate (oppure modificarle anche al momento di accesso alle Coppe).'
                : newlyPromotedToACodes.length > 0
                ? `le ${newlyPromotedToACodes.length} squadre promosse in Serie A (${newlyPromotedToACodes.join(', ')}) possono ora cambiare nome; le squadre già rinominate in Serie A conservano il loro nome anche in B, C, D e Inferiori.`
                : 'solo le squadre che accedono alla Serie A possono cambiare nome, mantenendolo poi anche nelle altre serie.'}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-[#0D1520] px-3.5 py-2 text-xs text-slate-400 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>
              Cambio nome bloccato in <strong className="text-slate-200">{levelInfo.seriesName}</strong>: è consentito <strong className="text-slate-200">soltanto con l’accesso alla Serie A</strong> (le squadre già rinominate in Serie A mantengono il nome scelto anche qui).
            </span>
          </div>
        )}

        <div className="rounded-lg border border-sky-500/35 bg-[#0D1520] px-3.5 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2 text-slate-200">
            <Clock className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-sky-300">
                {scheduleSnapshot.phaseLabel}
              </span>{' '}
              <span className="text-slate-400">·</span>{' '}
              <span className="text-slate-300">
                Settimana 1 (<strong className="text-white">Lun 08:00:00 → Dom 23:59:59</strong> ora italiana): completa la <strong className="text-amber-300">Serie A</strong> in manuale (B, C, D e Inferiori facoltative/auto). Alle <strong className="text-white">24:00 di Domenica</strong> scattano le qualificate e <strong className="text-white">24h</strong> di cambio nomi obbligatorio, poi da <strong className="text-white">Martedì 00:00 a Domenica 23:59:59</strong> si giocano le Coppe IN CASA; Lunedì <strong className="text-white">08:00:00</strong> parte il campionato successivo.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums shrink-0 pl-6 xl:pl-0">
            <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300">
              IT: {scheduleSnapshot.formattedRomeNow}
            </span>
            <span className="px-2 py-1 rounded bg-sky-500/15 border border-sky-500/35 text-sky-200 font-semibold">
              Scade tra {formatCountdownRome(scheduleSnapshot.remainingMs)}
            </span>
          </div>
        </div>

        {/* Division & Format Switcher (preserves all series in the same season) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
            {LEVELS.map((lvl) => {
              const cfg = LEVEL_CONFIG[lvl];
              const active = championship.level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onSelectLevel(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  {cfg.seriesName} ({formatSeriesMultiplier(cfg.seriesMultiplier)})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onToggleDoubleRound(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                championship.doubleRound
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Andata/Ritorno (38G)
            </button>
            <button
              type="button"
              onClick={() => onToggleDoubleRound(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !championship.doubleRound
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Solo Andata (19G)
            </button>
          </div>
        </div>
      </section>

      {/* Round Selector Strip */}
      <section
        aria-label="Selezione giornata"
        className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4"
      >
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="font-display text-lg font-bold text-slate-100">
            Calendario Giornate ({selectedRound}/{totalRounds})
          </h2>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            10 incontri per giornata
          </span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {Array.from({ length: totalRounds }, (_, idx) => idx + 1).map((r) => {
            const fixturesInRound = championship.fixtures.filter(
              (f) => f.round === r
            );
            const doneCount = fixturesInRound.filter((f) => f.played).length;
            const isComplete = doneCount === fixturesInRound.length;
            const isSelected = r === selectedRound;

            return (
              <button
                key={r}
                type="button"
                onClick={() => onSelectRound(r)}
                className={`py-2 px-1.5 rounded-lg border text-center transition-colors ${
                  isSelected
                    ? 'bg-amber-500 border-amber-400 text-slate-950 font-bold'
                    : isComplete
                    ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-200 hover:border-emerald-500'
                    : 'bg-[#0D1520] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="font-display text-sm font-bold leading-none">
                  G{r}
                </div>
                <div
                  className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                    isSelected ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {doneCount}/10
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Round Fixtures */}
      <section
        aria-label={`Incontri Giornata ${selectedRound}`}
        className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-slate-100">
            Giornata {selectedRound} · {levelInfo.seriesName}
          </h2>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {10 - roundUnplayed}/10 completate
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {roundFixtures.map((fixture) => {
            const home = getTeamByCode(fixture.homeCode);
            const away = getTeamByCode(fixture.awayCode);
            const homeDisplayName = getTeamDisplayName(home.code, home.name, customTeamNames);
            const awayDisplayName = getTeamDisplayName(away.code, away.name, customTeamNames);
            const homeLevel = effectiveLevels[home.code] ?? home.level;
            const awayLevel = effectiveLevels[away.code] ?? away.level;
            const specs = resolveMatchPitchSpecs(
              homeLevel,
              awayLevel,
              Boolean(activeBonuses?.[home.code]),
              Boolean(activeBonuses?.[away.code])
            );
            const isActiveMatch = activeFixtureId === fixture.id;
            const homePts = leaguePointsMap[home.code] ?? 0;
            const awayPts = leaguePointsMap[away.code] ?? 0;
            const ptsAdv = !fixture.played
              ? resolveChampionshipPointsAdvantage(homePts, awayPts)
              : null;
            const homeHasRecord =
              !fixture.played && Boolean(recordHolders?.[home.code]?.length);
            const awayHasRecord =
              !fixture.played && Boolean(recordHolders?.[away.code]?.length);
            const fixtureBetEffects = !fixture.played
              ? (betEffects ?? []).filter(
                  (e) =>
                    e.remainingMatches > 0 &&
                    (e.teamCode === home.code || e.teamCode === away.code)
                )
              : [];
            const fixturePendingBets = !fixture.played
              ? (sportsBets ?? []).filter(
                  (b) => b.status === 'PENDING' && b.fixtureId === fixture.id
                )
              : [];

            return (
              <div
                key={fixture.id}
                className={`flex flex-col gap-2 p-3.5 rounded-lg border transition-colors ${
                  isActiveMatch
                    ? 'bg-amber-500/10 border-amber-400/80'
                    : 'bg-[#0D1520] border-slate-800/90'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0 flex-1 justify-end text-right">
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold text-slate-100 leading-none">
                        {home.code}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {homeDisplayName} · Liv.{homeLevel} ({specs.homeLabel}
                        {specs.homeHasCupBonus ? ' +1' : ''})
                      </div>
                    </div>
                    <CountryFlag code={home.code} name={homeDisplayName} className="w-7 h-5" />
                  </div>

                  <div className="w-16 text-center shrink-0">
                    {fixture.played ? (
                      <span className="font-display text-2xl font-extrabold tabular-nums text-white">
                        {fixture.homeScore} - {fixture.awayScore}
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-slate-500">vs</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 min-w-0 flex-1 text-left">
                    <CountryFlag code={away.code} name={awayDisplayName} className="w-7 h-5" />
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold text-slate-100 leading-none">
                        {away.code}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {awayDisplayName} · Liv.{awayLevel} ({specs.awayLabel}
                        {specs.awayHasCupBonus ? ' +1' : ''})
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {fixture.played ? (
                    <span className="px-2 py-1 text-[11px] font-mono text-emerald-300/90 whitespace-nowrap shrink-0">
                      Giocata
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onPlayFixture(fixture)}
                        className="px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Gioca
                      </button>
                      {!isSerieA && (
                        <button
                          type="button"
                          onClick={() => onSimulateFixture(fixture.id)}
                          className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-[11px] font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                        >
                          Simula
                        </button>
                      )}
                    </>
                  )}
                </div>
                </div>

                {ptsAdv && ptsAdv.extraPlays > 0 && (
                  <div className="text-[10px] sm:text-[11px] font-mono text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/25 rounded px-2 py-1 flex items-center justify-between gap-2">
                    <span>
                      Bonus classifica: <strong className="text-emerald-200">{ptsAdv.leaderSide === 'LEFT' ? home.code : away.code}</strong> +{ptsAdv.extraPlays} ({ptsAdv.homeTurns} vs {ptsAdv.awayTurns} su 90)
                    </span>
                    <span className="text-slate-400 shrink-0">
                      {ptsAdv.homePoints} vs {ptsAdv.awayPoints} pt
                    </span>
                  </div>
                )}

                {(homeHasRecord || awayHasRecord) && (
                  <div className="text-[10px] sm:text-[11px] font-mono text-yellow-200 bg-yellow-400/15 border border-yellow-400/45 rounded px-2 py-1 flex items-center justify-between gap-2">
                    <span>
                      ★ Bonus Primato (Albo Record):{' '}
                      <strong className="text-yellow-300">
                        {[
                          homeHasRecord ? `${home.code} +1` : null,
                          awayHasRecord ? `${away.code} +1` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </strong>
                    </span>
                    <span className="text-yellow-300/90 shrink-0">
                      Estrazione gialla
                    </span>
                  </div>
                )}

                {fixtureBetEffects.length > 0 && (
                  <div className="text-[10px] sm:text-[11px] font-mono text-red-100 bg-red-500/15 border border-red-400/50 rounded px-2 py-1 flex items-center justify-between gap-2">
                    <span>
                      ★ Scommesse (Rosso):{' '}
                      <strong className="text-red-300">
                        {fixtureBetEffects
                          .map((eff) =>
                            eff.mode === 'BONUS'
                              ? `${eff.teamCode} +${eff.stake} (${eff.remainingMatches}/${eff.totalMatches})`
                              : `${eff.teamCode === home.code ? away.code : home.code} +${eff.stake} vs ${eff.teamCode} (${eff.remainingMatches}/${eff.totalMatches})`
                          )
                          .join(' · ')}
                      </strong>
                    </span>
                    <span className="text-red-300/90 shrink-0">
                      Estrazione rossa
                    </span>
                  </div>
                )}

                {fixturePendingBets.length > 0 && (
                  <div className="text-[10px] font-mono text-slate-300 px-1 flex flex-wrap items-center gap-x-2">
                    <span className="text-red-300">Scommesse aperte:</span>
                    {fixturePendingBets.map((b) => (
                      <span key={b.id}>
                        {b.playerName} ({b.teamCode} · ±{b.stake} Rossi)
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
