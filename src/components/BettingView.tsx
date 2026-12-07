import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Flame, Play, ShieldAlert, Ticket, Trash2, Trophy, XCircle } from 'lucide-react';
import { getTeamByCode, LEVEL_CONFIG, TeamLevel } from '../data/teams';
import {
  BET_LOSS_PENALTY_MATCHES,
  BET_WIN_DURATION_MATCHES,
  BetOutcomePick,
  ChampionshipBet,
  ChampionshipFixture,
  FIXED_BET_STAKE,
  getLeaguePointsMap,
  getRecordFirstPlaceMap,
  getTeamActiveBetEffect,
  getTeamDisplayName,
  getTeamPendingBet,
  MultiSeriesSeasonState,
  resolveChampionshipPointsAdvantage,
  resolveMatchBetBonusInfo,
} from '../utils/championship';
import { CountryFlag } from './CountryFlag';

interface BettingViewProps {
  season: MultiSeriesSeasonState;
  initialLevel: TeamLevel;
  onPlaceBet: (bet: {
    playerName: string;
    level: TeamLevel;
    round: number;
    fixtureId: string;
    teamCode: string;
    opponentCode: string;
    isHome: boolean;
    pick: BetOutcomePick;
  }) => void;
  onCancelBet: (betId: string) => void;
  onPlayFixtureFromBet: (level: TeamLevel, fixture: ChampionshipFixture) => void;
  onOpenChampionship: (level: TeamLevel, round: number) => void;
}

const LEVELS: TeamLevel[] = [1, 2, 3, 4, 5];
const BETTING_PLAYER_STORAGE_KEY = 'goal_line_betting_player_v1';

function loadSavedBettorName(): string {
  try {
    const raw = window.localStorage.getItem(BETTING_PLAYER_STORAGE_KEY);
    if (raw && raw.trim().length > 0) {
      return raw.trim().slice(0, 24);
    }
  } catch {
    // Ignore storage errors
  }
  return 'Player 1';
}

function formatPickLabel(pick: BetOutcomePick, teamCode: string): string {
  if (pick === 'WIN') return `Vittoria ${teamCode}`;
  if (pick === 'DRAW') return `Pareggio (${teamCode})`;
  return `Sconfitta ${teamCode}`;
}

export const BettingView: React.FC<BettingViewProps> = ({
  season,
  initialLevel,
  onPlaceBet,
  onCancelBet,
  onPlayFixtureFromBet,
  onOpenChampionship,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<TeamLevel>(initialLevel);
  const [playerName, setPlayerName] = useState<string>(() => loadSavedBettorName());
  const [pick, setPick] = useState<BetOutcomePick>('WIN');
  const [selectedFixtureId, setSelectedFixtureId] = useState<string>('');
  const [selectedTeamCode, setSelectedTeamCode] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const championship = season.leagues[selectedLevel];
  const levelInfo = LEVEL_CONFIG[selectedLevel];

  // Find earliest round with unplayed fixtures in the chosen Serie
  const availableRounds = useMemo(() => {
    const totalRounds = championship.doubleRound ? 38 : 19;
    const rounds: number[] = [];
    for (let r = 1; r <= totalRounds; r++) {
      if (championship.fixtures.some((f) => f.round === r && !f.played)) {
        rounds.push(r);
      }
    }
    return rounds;
  }, [championship]);

  const [selectedRound, setSelectedRound] = useState<number>(
    () => availableRounds[0] ?? 1
  );

  useEffect(() => {
    if (availableRounds.length > 0 && !availableRounds.includes(selectedRound)) {
      setSelectedRound(availableRounds[0]);
    }
  }, [availableRounds, selectedRound]);

  const roundUnplayedFixtures = useMemo(
    () =>
      championship.fixtures.filter(
        (f) => f.round === selectedRound && !f.played
      ),
    [championship.fixtures, selectedRound]
  );

  const selectedFixture = useMemo(() => {
    if (roundUnplayedFixtures.length === 0) return null;
    return (
      roundUnplayedFixtures.find((f) => f.id === selectedFixtureId) ??
      roundUnplayedFixtures[0]
    );
  }, [roundUnplayedFixtures, selectedFixtureId]);

  useEffect(() => {
    if (!selectedFixture) {
      setSelectedFixtureId('');
      setSelectedTeamCode('');
      return;
    }
    const pickPreferredTeam = () => {
      const homeFree =
        !getTeamActiveBetEffect(season, selectedFixture.homeCode) &&
        !getTeamPendingBet(season, selectedFixture.homeCode);
      const awayFree =
        !getTeamActiveBetEffect(season, selectedFixture.awayCode) &&
        !getTeamPendingBet(season, selectedFixture.awayCode);
      if (homeFree) return selectedFixture.homeCode;
      if (awayFree) return selectedFixture.awayCode;
      return selectedFixture.homeCode;
    };

    if (selectedFixture.id !== selectedFixtureId) {
      setSelectedFixtureId(selectedFixture.id);
      setSelectedTeamCode(pickPreferredTeam());
    } else if (
      selectedTeamCode !== selectedFixture.homeCode &&
      selectedTeamCode !== selectedFixture.awayCode
    ) {
      setSelectedTeamCode(pickPreferredTeam());
    }
  }, [season, selectedFixture, selectedFixtureId, selectedTeamCode]);

  const leaguePointsMap = useMemo(
    () => getLeaguePointsMap(championship),
    [championship]
  );
  const recordHolders = useMemo(() => getRecordFirstPlaceMap(season), [season]);

  // Team series lookup for active effects table
  const teamSeriesMap = useMemo(() => {
    const map: Record<string, TeamLevel> = {};
    for (const lvl of LEVELS) {
      for (const code of season.leagues[lvl].teamCodes) {
        map[code] = lvl;
      }
    }
    return map;
  }, [season.leagues]);

  const allBets = season.sportsBets ?? [];
  const pendingBets = useMemo(
    () =>
      allBets
        .filter((b) => b.status === 'PENDING')
        .sort((a, b) => b.createdAt - a.createdAt),
    [allBets]
  );
  const settledBets = useMemo(
    () =>
      allBets
        .filter((b) => b.status !== 'PENDING')
        .sort((a, b) => (b.settledAt ?? b.createdAt) - (a.settledAt ?? a.createdAt)),
    [allBets]
  );
  const activeEffects = useMemo(
    () => (season.betEffects ?? []).filter((e) => e.remainingMatches > 0),
    [season.betEffects]
  );

  // Per-player scorecard summary
  const playerStats = useMemo(() => {
    const stats = new Map<
      string,
      { name: string; pending: number; won: number; lost: number }
    >();
    for (const bet of allBets) {
      const key = bet.playerName.trim() || 'Player 1';
      const curr = stats.get(key) ?? { name: key, pending: 0, won: 0, lost: 0 };
      if (bet.status === 'PENDING') curr.pending += 1;
      else if (bet.status === 'WON') curr.won += 1;
      else curr.lost += 1;
      stats.set(key, curr);
    }
    return Array.from(stats.values()).sort(
      (a, b) => b.won - a.won || a.lost - b.lost || a.name.localeCompare(b.name)
    );
  }, [allBets]);

  const cleanedPlayerName = (playerName.trim() || 'Player 1').slice(0, 24);
  const duplicatePendingExists = Boolean(
    selectedFixture &&
      pendingBets.some(
        (b) =>
          b.fixtureId === selectedFixture.id &&
          b.playerName.toLowerCase() === cleanedPlayerName.toLowerCase()
      )
  );

  const chosenTeam = selectedTeamCode ? getTeamByCode(selectedTeamCode) : null;
  const chosenTeamDisplayName = chosenTeam
    ? getTeamDisplayName(chosenTeam.code, chosenTeam.name, season.customTeamNames)
    : '';
  const chosenTeamActiveEffect = chosenTeam
    ? getTeamActiveBetEffect(season, chosenTeam.code)
    : null;
  const chosenTeamPendingBet = chosenTeam
    ? getTeamPendingBet(season, chosenTeam.code)
    : null;
  const isChosenTeamLocked = Boolean(
    chosenTeamActiveEffect || chosenTeamPendingBet || duplicatePendingExists
  );

  const handleSavePlayerName = (val: string) => {
    const trimmed = val.slice(0, 24);
    setPlayerName(trimmed);
    try {
      if (trimmed.trim()) {
        window.localStorage.setItem(BETTING_PLAYER_STORAGE_KEY, trimmed.trim());
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleConfirmBet = () => {
    if (!selectedFixture || !chosenTeam) return;
    if (chosenTeamActiveEffect) {
      setStatusNotice(
        `Non puoi scommettere su ${chosenTeamDisplayName}: deve ancora scontare ${chosenTeamActiveEffect.remainingMatches}/${chosenTeamActiveEffect.totalMatches} gare di ${
          chosenTeamActiveEffect.mode === 'BONUS' ? 'Bonus (+' : 'Penalità (-'
        }${chosenTeamActiveEffect.stake} Rosso).`
      );
      return;
    }
    if (chosenTeamPendingBet) {
      setStatusNotice(
        `C’è già una scommessa in attesa su ${chosenTeamDisplayName} (Giornata ${chosenTeamPendingBet.round}). Attendi il risultato prima di scommettere nuovamente su questa squadra.`
      );
      return;
    }
    if (duplicatePendingExists) {
      setStatusNotice(
        `${cleanedPlayerName} ha già una scommessa aperta su questa partita.`
      );
      return;
    }

    const isHome = chosenTeam.code === selectedFixture.homeCode;
    const opponentCode = isHome
      ? selectedFixture.awayCode
      : selectedFixture.homeCode;

    try {
      window.localStorage.setItem(BETTING_PLAYER_STORAGE_KEY, cleanedPlayerName);
    } catch {
      // Ignore storage errors
    }

    onPlaceBet({
      playerName: cleanedPlayerName,
      level: selectedLevel,
      round: selectedFixture.round,
      fixtureId: selectedFixture.id,
      teamCode: chosenTeam.code,
      opponentCode,
      isHome,
      pick,
    });

    setStatusNotice(
      `Scommessa accettata: ${cleanedPlayerName} su ${formatPickLabel(
        pick,
        chosenTeam.code
      )} (Giornata ${selectedFixture.round} · ${levelInfo.seriesName} · +${FIXED_BET_STAKE} / -${FIXED_BET_STAKE} Bonus Rossi).`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Official Betting Rules Banner */}
      <section className="bg-[#111B27] border border-red-500/40 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-red-400">
              <Ticket className="w-4 h-4 shrink-0" />
              <span>Solo Campionati · Stagione {season.seasonNumber} · Escluso dalle Coppe</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-wide text-white mt-1">
              Calcio Scommesse
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
              Ogni player può scommettere su una squadra di Campionato scegliendo <strong className="text-white">Vittoria</strong>, <strong className="text-white">Pareggio</strong> o <strong className="text-white">Sconfitta</strong> e cliccando <strong className="text-red-300">Accetta Scommessa</strong>: <strong className="text-red-400">+{FIXED_BET_STAKE} Bonus Rossi</strong> per le <strong className="text-white">3 partite</strong> seguenti se indovini, oppure <strong className="text-rose-300">-{FIXED_BET_STAKE} Bonus Rossi a danno</strong> per le <strong className="text-white">5 partite</strong> seguenti se sbagli. Non si può scommettere nuovamente sulla stessa squadra finché non ha scontato l’eventuale Bonus Scommesse positivo o negativo. Non vale nelle Coppe.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0 font-mono text-xs">
            <div className="bg-[#0D1520] border border-red-500/50 rounded-lg px-3.5 py-2.5">
              <div className="text-red-300 font-bold">Se Indovini</div>
              <div className="text-white font-semibold mt-0.5">
                +{FIXED_BET_STAKE} Bonus Rossi × {BET_WIN_DURATION_MATCHES} gare
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Si somma a Giallo + Verde
              </div>
            </div>
            <div className="bg-[#0D1520] border border-rose-500/50 rounded-lg px-3.5 py-2.5">
              <div className="text-rose-300 font-bold">Se Sbagli</div>
              <div className="text-white font-semibold mt-0.5">
                -{FIXED_BET_STAKE} Bonus Rossi × {BET_LOSS_PENALTY_MATCHES} gare
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                A danno contro qualsiasi avversario
              </div>
            </div>
          </div>
        </div>

        {/* Series Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
            {LEVELS.map((lvl) => {
              const cfg = LEVEL_CONFIG[lvl];
              const active = selectedLevel === lvl;
              const unplayedCount = season.leagues[lvl].fixtures.filter(
                (f) => !f.played
              ).length;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-red-500 text-white font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  {cfg.seriesName} ({unplayedCount})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenChampionship(selectedLevel, selectedRound)}
            className="text-xs font-medium text-amber-300 hover:text-amber-200 underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Vai al calendario {levelInfo.seriesName}
          </button>
        </div>
      </section>

      {statusNotice && (
        <div className="px-4 py-3 rounded-xl bg-red-500/15 border border-red-400/60 text-xs sm:text-sm text-red-100 flex items-center justify-between gap-3">
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="px-2.5 py-1 rounded bg-red-500/25 hover:bg-red-500/40 text-red-100 text-xs font-semibold shrink-0 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* Main Workspace: Fixture Selector + Bet Slip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Match & Round Picker */}
        <section className="lg:col-span-7 bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Scegli la Partita · {levelInfo.seriesName}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Seleziona una partita non ancora disputata per piazzare la scommessa
              </p>
            </div>

            {availableRounds.length > 0 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="betting-round-select"
                  className="text-xs text-slate-400 font-medium"
                >
                  Giornata:
                </label>
                <select
                  id="betting-round-select"
                  value={selectedRound}
                  onChange={(e) => setSelectedRound(Number(e.target.value))}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0D1520] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-red-400"
                >
                  {availableRounds.map((r) => (
                    <option key={r} value={r}>
                      Giornata {r}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {roundUnplayedFixtures.length === 0 ? (
            <div className="bg-[#0D1520] border border-slate-800 rounded-lg p-6 text-center text-sm text-slate-400">
              Tutte le partite di {levelInfo.seriesName} per la Stagione{' '}
              {season.seasonNumber} sono già state disputate.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {roundUnplayedFixtures.map((fixture) => {
                const home = getTeamByCode(fixture.homeCode);
                const away = getTeamByCode(fixture.awayCode);
                const homeName = getTeamDisplayName(
                  home.code,
                  home.name,
                  season.customTeamNames
                );
                const awayName = getTeamDisplayName(
                  away.code,
                  away.name,
                  season.customTeamNames
                );
                const isSelected = selectedFixture?.id === fixture.id;
                const homePts = leaguePointsMap[home.code] ?? 0;
                const awayPts = leaguePointsMap[away.code] ?? 0;
                const ptsAdv = resolveChampionshipPointsAdvantage(
                  homePts,
                  awayPts
                );
                const betInfo = resolveMatchBetBonusInfo(
                  season,
                  home.code,
                  away.code
                );
                const hasYellow =
                  Boolean(recordHolders[home.code]?.length) ||
                  Boolean(recordHolders[away.code]?.length);
                const openBetCount = pendingBets.filter(
                  (b) => b.fixtureId === fixture.id
                ).length;

                return (
                  <button
                    key={fixture.id}
                    type="button"
                    onClick={() => {
                      setSelectedFixtureId(fixture.id);
                      const homeFree =
                        !getTeamActiveBetEffect(season, fixture.homeCode) &&
                        !getTeamPendingBet(season, fixture.homeCode);
                      const awayFree =
                        !getTeamActiveBetEffect(season, fixture.awayCode) &&
                        !getTeamPendingBet(season, fixture.awayCode);
                      setSelectedTeamCode(
                        !homeFree && awayFree
                          ? fixture.awayCode
                          : fixture.homeCode
                      );
                      setStatusNotice(null);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-red-500/15 border-red-400 ring-1 ring-red-400/50'
                        : 'bg-[#0D1520] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <CountryFlag
                          code={home.code}
                          name={homeName}
                          className="w-6 h-4 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-white leading-none">
                            {home.code}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {homeName} ({homePts}pt)
                          </div>
                        </div>
                      </div>

                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                        vs
                      </span>

                      <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end text-right">
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-white leading-none">
                            {away.code}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {awayName} ({awayPts}pt)
                          </div>
                        </div>
                        <CountryFlag
                          code={away.code}
                          name={awayName}
                          className="w-6 h-4 shrink-0"
                        />
                      </div>
                    </div>

                    {(ptsAdv.extraPlays > 0 ||
                      hasYellow ||
                      betInfo.homeRedDraws > 0 ||
                      betInfo.awayRedDraws > 0 ||
                      openBetCount > 0) && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-slate-400 border-t border-slate-800/80 pt-1.5">
                        {ptsAdv.extraPlays > 0 && (
                          <span className="text-emerald-300">
                            Verde: {ptsAdv.leaderSide === 'LEFT' ? home.code : away.code} +{ptsAdv.extraPlays}
                          </span>
                        )}
                        {hasYellow && (
                          <span className="text-yellow-300">
                            Giallo: Primato
                          </span>
                        )}
                        {(betInfo.homeRedDraws > 0 || betInfo.awayRedDraws > 0) && (
                          <span className="text-red-300 font-semibold">
                            Rosso: {betInfo.homeRedDraws > 0 ? `${home.code} +${betInfo.homeRedDraws}` : ''}{' '}
                            {betInfo.awayRedDraws > 0 ? `${away.code} +${betInfo.awayRedDraws}` : ''}
                          </span>
                        )}
                        {openBetCount > 0 && (
                          <span className="text-amber-300 ml-auto">
                            {openBetCount} scommess{openBetCount === 1 ? 'a' : 'e'}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Bet Slip Builder */}
        <section className="lg:col-span-5 bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Schedina Scommessa
          </h2>

          {/* Player Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="bettor-player-name"
              className="block text-xs font-medium text-slate-300"
            >
              Nome Player
            </label>
            <input
              id="bettor-player-name"
              type="text"
              maxLength={24}
              value={playerName}
              onChange={(e) => handleSavePlayerName(e.target.value)}
              placeholder="Es. Player 1, Marco..."
              className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0D1520] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-400"
            />
          </div>

          {selectedFixture ? (
            <>
              {/* Choose Team inside Selected Fixture */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">
                  Squadra su cui scommettere (Giornata {selectedFixture.round})
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[selectedFixture.homeCode, selectedFixture.awayCode].map(
                    (code, idx) => {
                      const t = getTeamByCode(code);
                      const dName = getTeamDisplayName(
                        t.code,
                        t.name,
                        season.customTeamNames
                      );
                      const active = selectedTeamCode === code;
                      const teamEffect = getTeamActiveBetEffect(season, code);
                      const teamPending = getTeamPendingBet(season, code);
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setSelectedTeamCode(code);
                            setStatusNotice(null);
                          }}
                          className={`min-h-[48px] px-3 py-2 rounded-lg border flex items-center gap-2 text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-red-500/20 border-red-400 text-white'
                              : teamEffect || teamPending
                              ? 'bg-[#0D1520] border-rose-500/40 text-slate-300 hover:border-rose-400/70'
                              : 'bg-[#0D1520] border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <CountryFlag
                            code={t.code}
                            name={dName}
                            className="w-6 h-4 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold leading-none">
                              {t.code} · {idx === 0 ? 'Casa' : 'Ospite'}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {dName}
                            </div>
                            {teamEffect ? (
                              <div className="text-[10px] font-mono text-rose-300 truncate mt-0.5">
                                {teamEffect.mode === 'BONUS'
                                  ? `Bonus +${teamEffect.stake} (${teamEffect.remainingMatches}/${teamEffect.totalMatches})`
                                  : `Danno -${teamEffect.stake} (${teamEffect.remainingMatches}/${teamEffect.totalMatches})`}
                              </div>
                            ) : teamPending ? (
                              <div className="text-[10px] font-mono text-amber-300 truncate mt-0.5">
                                Scommessa in attesa (G{teamPending.round})
                              </div>
                            ) : null}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Outcome Pick */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">
                  Risultato pronosticato per {chosenTeam?.code}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'WIN', label: 'Vittoria' },
                      { id: 'DRAW', label: 'Pareggio' },
                      { id: 'LOSS', label: 'Sconfitta' },
                    ] as const
                  ).map((opt) => {
                    const active = pick === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPick(opt.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-red-500 border-red-400 text-white'
                            : 'bg-[#0D1520] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fixed Bonus Summary */}
              {chosenTeam && (
                <div className="bg-[#0D1520] border border-slate-800 rounded-lg p-3.5 space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-red-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                    <span>
                      <strong className="text-white">In caso di vittoria</strong> ({formatPickLabel(pick, chosenTeam.code)}):{' '}
                      <strong className="text-red-300">
                        {chosenTeamDisplayName}
                      </strong>{' '}
                      disputerà le prossime{' '}
                      <strong className="text-white">
                        {BET_WIN_DURATION_MATCHES} partite
                      </strong>{' '}
                      di Campionato con{' '}
                      <strong className="text-red-400">
                        +{FIXED_BET_STAKE} Bonus Rossi
                      </strong>{' '}
                      oltre a Giallo e Verde.
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-rose-200/90">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                    <span>
                      <strong className="text-white">In caso di pronostico sbagliato:</strong>{' '}
                      <strong className="text-rose-300">
                        -{FIXED_BET_STAKE} Bonus Rossi a danno
                      </strong>{' '}
                      di{' '}
                      <strong className="text-white">
                        {chosenTeamDisplayName}
                      </strong>{' '}
                      per le successive{' '}
                      <strong className="text-white">
                        {BET_LOSS_PENALTY_MATCHES} partite
                      </strong>{' '}
                      contro qualsiasi avversario in Campionato.
                    </span>
                  </div>
                </div>
              )}

              {chosenTeamActiveEffect && (
                <div className="bg-rose-950/50 border border-rose-500/60 rounded-lg p-3 text-xs text-rose-100">
                  <strong className="text-rose-300">Scommessa bloccata su {chosenTeamDisplayName}:</strong>{' '}
                  ha ancora{' '}
                  <strong className="text-white">
                    {chosenTeamActiveEffect.remainingMatches}/{chosenTeamActiveEffect.totalMatches} partite
                  </strong>{' '}
                  da scontare ({chosenTeamActiveEffect.mode === 'BONUS' ? `Bonus +${chosenTeamActiveEffect.stake} Rosso` : `Penalità -${chosenTeamActiveEffect.stake} Rosso a danno`}). Non è possibile scommettere nuovamente su questa squadra finché non avrà scontato tutto il periodo.
                </div>
              )}

              {!chosenTeamActiveEffect && chosenTeamPendingBet && (
                <div className="bg-amber-500/10 border border-amber-400/50 rounded-lg p-3 text-xs text-amber-100">
                  <strong className="text-amber-300">Scommessa già aperta su {chosenTeamDisplayName}:</strong>{' '}
                  in attesa del risultato della Giornata {chosenTeamPendingBet.round} ({chosenTeamPendingBet.playerName}). Attendi l’esito e l’eventuale sconto del bonus/penalità prima di scommettere nuovamente.
                </div>
              )}

              <button
                type="button"
                disabled={isChosenTeamLocked || !chosenTeam}
                onClick={handleConfirmBet}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-lg font-display text-lg font-extrabold tracking-wide transition-colors ${
                  isChosenTeamLocked
                    ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                    : 'bg-red-500 hover:bg-red-400 text-white shadow-md shadow-red-900/40 cursor-pointer'
                }`}
              >
                {chosenTeamActiveEffect
                  ? `${chosenTeam?.code} bloccata (${chosenTeamActiveEffect.remainingMatches}/${chosenTeamActiveEffect.totalMatches} gare da scontare)`
                  : chosenTeamPendingBet
                  ? `Scommessa già in attesa su ${chosenTeam?.code} (G${chosenTeamPendingBet.round})`
                  : duplicatePendingExists
                  ? `${cleanedPlayerName} ha già scommesso su questa gara`
                  : 'Accetta Scommessa'}
              </button>
            </>
          ) : (
            <div className="bg-[#0D1520] border border-slate-800 rounded-lg p-5 text-xs text-slate-400">
              Nessuna partita disponibile nella serie selezionata. Scegli un’altra Serie sopra.
            </div>
          )}
        </section>
      </div>

      {/* Active Red Effects (Bonuses & Penalties currently active in Championship) */}
      <section className="bg-[#111B27] border border-red-500/40 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-red-400 shrink-0" />
            <h2 className="font-display text-xl font-bold text-white">
              Bonus &amp; Penalità Scommessa Attivi (Colore Rosso)
            </h2>
          </div>
          <span className="text-xs font-mono text-red-300">
            Solo Campionato · Non validi in Coppa
          </span>
        </div>

        {activeEffects.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-400">
            Nessun bonus o penalità Scommessa attivo al momento. Piazza una scommessa e completa la partita per attivare le estrazioni Rosse sulle gare successive.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeEffects.map((eff) => {
              const team = getTeamByCode(eff.teamCode);
              const dName = getTeamDisplayName(
                team.code,
                team.name,
                season.customTeamNames
              );
              const teamSeries = teamSeriesMap[eff.teamCode] ?? team.level;
              const isBonus = eff.mode === 'BONUS';
              return (
                <div
                  key={eff.id}
                  className={`rounded-lg border p-3.5 flex items-center justify-between gap-3 ${
                    isBonus
                      ? 'bg-red-500/15 border-red-400/60'
                      : 'bg-rose-950/50 border-rose-500/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CountryFlag
                      code={team.code}
                      name={dName}
                      className="w-7 h-5 shrink-0 ring-1 ring-white/20"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold text-white leading-tight truncate">
                        {dName} ({team.code})
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 mt-0.5 truncate">
                        {LEVEL_CONFIG[teamSeries].seriesName} · di {eff.playerName}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-display text-lg font-extrabold leading-none ${
                        isBonus ? 'text-red-300' : 'text-rose-300'
                      }`}
                    >
                      {isBonus ? `+${eff.stake} Rosso` : `-${eff.stake} Danno`}
                    </div>
                    <div className="text-[11px] font-mono text-slate-200 mt-1">
                      {eff.remainingMatches}/{eff.totalMatches} gare rimaste
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pending & Settled Bets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pending Bets */}
        <section className="lg:col-span-6 bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              Scommesse in Attesa ({pendingBets.length})
            </h2>
            <span className="text-xs font-mono text-slate-400">
              Si chiudono a fine partita
            </span>
          </div>

          {pendingBets.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-400">
              Nessuna scommessa in attesa di risultato.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingBets.map((bet) => {
                const fixture = season.leagues[bet.level]?.fixtures.find(
                  (f) => f.id === bet.fixtureId
                );
                const betTeam = getTeamByCode(bet.teamCode);
                const oppTeam = getTeamByCode(bet.opponentCode);
                const betTeamName = getTeamDisplayName(
                  betTeam.code,
                  betTeam.name,
                  season.customTeamNames
                );
                const oppName = getTeamDisplayName(
                  oppTeam.code,
                  oppTeam.name,
                  season.customTeamNames
                );
                return (
                  <div
                    key={bet.id}
                    className="bg-[#0D1520] border border-slate-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-amber-300">
                          {bet.playerName}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="font-mono text-slate-400">
                          {LEVEL_CONFIG[bet.level].seriesName} · G{bet.round}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-white">
                        {formatPickLabel(bet.pick, betTeamName)} ·{' '}
                        <span className="text-red-400">
                          +{bet.stake} / -{bet.stake} Rossi
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Gara: {bet.isHome ? `${betTeam.code} vs ${oppTeam.code}` : `${oppTeam.code} vs ${betTeam.code}`} ({oppName})
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {fixture && !fixture.played && (
                        <button
                          type="button"
                          onClick={() => onPlayFixtureFromBet(bet.level, fixture)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Gioca
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onCancelBet(bet.id)}
                        aria-label="Annulla scommessa"
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Annulla
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Settled Bets + Player Summary */}
        <section className="lg:col-span-6 bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              Storico &amp; Bilancio Player ({settledBets.length})
            </h2>
          </div>

          {playerStats.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {playerStats.map((ps) => (
                <div
                  key={ps.name}
                  className="bg-[#0D1520] border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-white truncate">
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">{ps.name}</span>
                  </div>
                  <div className="font-mono tabular-nums shrink-0 flex items-center gap-2">
                    <span className="text-emerald-300">{ps.won}V</span>
                    <span className="text-rose-300">{ps.lost}P</span>
                    {ps.pending > 0 && (
                      <span className="text-amber-300">{ps.pending}A</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {settledBets.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-400">
              Nessuna scommessa conclusa finora.
            </p>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {settledBets.slice(0, 30).map((bet) => {
                const won = bet.status === 'WON';
                const betTeam = getTeamByCode(bet.teamCode);
                const oppTeam = getTeamByCode(bet.opponentCode);
                return (
                  <div
                    key={bet.id}
                    className={`rounded-lg border p-3 flex items-center justify-between gap-3 text-xs ${
                      won
                        ? 'bg-red-500/10 border-red-400/40'
                        : 'bg-rose-950/30 border-rose-500/35'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        {won ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        )}
                        <span className="font-bold text-white">
                          {bet.playerName}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono text-slate-400">
                          Stag.{bet.seasonNumber} {LEVEL_CONFIG[bet.level].seriesName} G{bet.round}
                        </span>
                      </div>
                      <div className="text-slate-200">
                        {formatPickLabel(bet.pick, betTeam.code)} · Risultato{' '}
                        <strong className="font-mono text-white">
                          {bet.isHome
                            ? `${betTeam.code} ${bet.homeScore}–${bet.awayScore} ${oppTeam.code}`
                            : `${oppTeam.code} ${bet.homeScore}–${bet.awayScore} ${betTeam.code}`}
                        </strong>
                      </div>
                    </div>

                    <div className="text-right font-mono shrink-0">
                      <div
                        className={`font-bold ${
                          won ? 'text-red-300' : 'text-rose-300'
                        }`}
                      >
                        {won
                          ? `VINTA (+${bet.stake} Rosso × 3G)`
                          : `PERSA (-${bet.stake} Danno × 5G)`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
