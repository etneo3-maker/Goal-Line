import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardList,
  Clock,
  Edit3,
  Globe,
  Home,
  Lock,
  LogIn,
  Play,
  ShieldCheck,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { LEVEL_CONFIG, Team, TeamLevel } from '../data/teams';
import {
  createNumeratoreDeck,
  CUP_TIER_META,
  CupLeagueTier,
  CupQualificationCycle,
  CupQualificationEntry,
  getTeamAbilityCounts,
  NUMERATORE_TOTAL_TILES,
  resolveMatchPitchLevels,
  TeamAbilityProgress,
} from '../utils/championship';
import {
  buildKnockoutTies,
  buildNextKnockoutStage,
  computeCupTournamentStandings,
  CUP_MAX_TEAMS,
  CUP_STAGE_META,
  CupTournamentDoc,
  CupTournamentEntryDoc,
  CupTournamentFixtureDoc,
  CupTournamentStage,
  formatCupDeadlineRemaining,
  getByeEntriesForStage,
  getStageFromStatus,
  getTierCupRegistrationState,
  PlannedCupFixture,
  PlayerProfileDoc,
} from '../utils/cupTournament';
import {
  BiWeeklyScheduleSnapshot,
  formatCountdownRome,
  formatRomeDateTime,
} from '../utils/scheduleCalendar';
import {
  ACTION_PASSES_COUNT,
  createDefaultAlternatingDirections,
  createMatchSpecialPlan,
  getLongShotFollowUpMarkers,
  getRemainingSpecialCounts,
  MatchAbilityQuotas,
  MatchLogEntry,
  normalizeTeamAbilityCounts,
  reconcileMatchSpecialPlan,
  resolveMatchMovePhysics,
  TurnSpecialMarkers,
  ZERO_MATCH_ABILITY_QUOTAS,
  ZERO_TEAM_ABILITY_COUNTS,
} from '../utils/matchSpecials';
import {
  playActionRushSound,
  playFierceGrowlSound,
  playGoalSound,
  playKeeperSaveSound,
  playKickSound,
  playLongShotMissileSound,
  playTripleWhistleSound,
  playVolleyStrikeSound,
  playZeroSound,
  preloadGoalAudio,
  stopAllMatchSounds,
} from '../utils/sound';
import { CountryFlag } from './CountryFlag';
import { CupClubLogo } from './CupClubLogo';
import { CupTrophy } from './CupTrophy';
import { MatchLogModal } from './MatchLogModal';
import { NumeratorePanel, NumeratoreTile } from './NumeratorePanel';
import { Direction, PitchBoard } from './PitchBoard';

export interface LocalSquadConfigSnapshot {
  customName: string;
  logoId: string;
  logoColor: string;
  flagCode: string;
}

interface CupChampionshipPanelProps {
  user: User | null;
  authLoading: boolean;
  onGuestLogin: () => void;
  onGoogleLogin: () => void;
  playerProfile: PlayerProfileDoc | null;
  onOpenEmailForm: () => void;
  cycles: CupQualificationCycle[];
  activeCycle: CupQualificationCycle | undefined;
  getEffectiveConfig: (
    cycleNumber: number,
    entry: CupQualificationEntry
  ) => LocalSquadConfigSnapshot;
  getSquadDocIdForSlot: (uid: string, cycleNumber: number, position: number) => string;
  onOpenCustomize: (entry: CupQualificationEntry) => void;
  tournaments: CupTournamentDoc[];
  selectedTier: CupLeagueTier;
  onSelectTier: (tier: CupLeagueTier) => void;
  selectedTournamentId: string | null;
  onSelectTournamentId: (id: string) => void;
  entries: CupTournamentEntryDoc[];
  playedFixtures: CupTournamentFixtureDoc[];
  busyAction: boolean;
  onEnrollSquad: (cycleNumber: number, entry: CupQualificationEntry) => Promise<boolean>;
  onCompleteHomeFixture: (
    tournament: CupTournamentDoc,
    fixture: PlannedCupFixture,
    homeScore: number,
    awayScore: number
  ) => Promise<void>;
  onAdvanceStage: (
    tournament: CupTournamentDoc,
    decision: NonNullable<ReturnType<typeof buildNextKnockoutStage>>
  ) => Promise<void>;
  onSettleExpiredTournament?: (tournament: CupTournamentDoc) => Promise<void>;
  scheduleSnapshot: BiWeeklyScheduleSnapshot;
  configuredMaxTeams?: number;
  activePlayerNickKey?: string;
  testBypassScheduleGate?: boolean;
  teamAbilities?: Record<string, TeamAbilityProgress>;
  muted: boolean;
  onToggleMuted: () => void;
}

const TIER_ORDER: CupLeagueTier[] = ['CHAMPIONS', 'SILVER', 'BRONZE'];
const STAGE_ORDER: CupTournamentStage[] = ['PLAYIN', 'R32', 'R16', 'QF', 'SF', 'FINAL'];

function createHomeMatchDeck(): NumeratoreTile[] {
  return createNumeratoreDeck();
}

export const CupChampionshipPanel: React.FC<CupChampionshipPanelProps> = ({
  user,
  authLoading,
  onGuestLogin,
  onGoogleLogin,
  playerProfile,
  onOpenEmailForm,
  activeCycle,
  getEffectiveConfig,
  getSquadDocIdForSlot,
  onOpenCustomize,
  tournaments,
  selectedTier,
  onSelectTier,
  selectedTournamentId,
  onSelectTournamentId,
  entries,
  playedFixtures,
  busyAction,
  onEnrollSquad,
  onCompleteHomeFixture,
  onAdvanceStage,
  onSettleExpiredTournament,
  scheduleSnapshot,
  configuredMaxTeams = CUP_MAX_TEAMS,
  activePlayerNickKey,
  testBypassScheduleGate = false,
  teamAbilities,
  muted,
  onToggleMuted,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [subView, setSubView] = useState<'BRACKET' | 'STANDINGS' | 'ENROLLED'>('BRACKET');

  // Local Interactive Home Match Arena state (commits to Firestore upon turn 90)
  const [playingFixture, setPlayingFixture] = useState<PlannedCupFixture | null>(null);
  const [matchTiles, setMatchTiles] = useState<NumeratoreTile[]>(() => createHomeMatchDeck());
  const [cursorPos, setCursorPos] = useState<number>(0);
  const [nextDirection, setNextDirection] = useState<Direction>('RIGHT');
  const [score, setScore] = useState<{ left: number; right: number }>({ left: 0, right: 0 });
  const [turnCount, setTurnCount] = useState<number>(0);
  const [lastDrawnTileId, setLastDrawnTileId] = useState<number | null>(null);
  const [lastGoalTeam, setLastGoalTeam] = useState<'LEFT' | 'RIGHT' | null>(null);
  const [lastMove, setLastMove] = useState<{
    from: number;
    to: number;
    value: number;
    effectiveValue?: number;
    direction: Direction;
    volleyTriggered?: boolean;
    keeperSaved?: boolean;
    defenderCleared?: boolean;
    defenderCellHit?: number | null;
    longShotTriggered?: boolean;
    longShotCellHit?: number | null;
    actionTriggered?: boolean;
    actionCellHit?: number | null;
    actionInterrupted?: boolean;
  } | null>(null);
  const [matchSpecialPlan, setMatchSpecialPlan] = useState<TurnSpecialMarkers[]>(() =>
    createMatchSpecialPlan(createDefaultAlternatingDirections(NUMERATORE_TOTAL_TILES))
  );
  const [longShotFollowUp, setLongShotFollowUp] = useState<{
    fromMarkers: TurnSpecialMarkers | null;
  } | null>(null);
  const [actionPassesLeft, setActionPassesLeft] = useState<number>(0);
  const [savingResult, setSavingResult] = useState<boolean>(false);
  const [savedConfirmed, setSavedConfirmed] = useState<boolean>(false);
  const [matchLog, setMatchLog] = useState<MatchLogEntry[]>([]);
  const [showMatchLogModal, setShowMatchLogModal] = useState<boolean>(false);

  const goalResetTimeoutRef = useRef<number | null>(null);
  const cupArenaRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (goalResetTimeoutRef.current !== null) {
        window.clearTimeout(goalResetTimeoutRef.current);
      }
    };
  }, []);

  const tierTournaments = useMemo(
    () =>
      tournaments
        .filter((t) => t.cupTier === selectedTier)
        .sort((a, b) => b.editionNumber - a.editionNumber),
    [tournaments, selectedTier]
  );

  const selectedTournament = useMemo(
    () =>
      tierTournaments.find((t) => t.id === selectedTournamentId) ??
      tierTournaments[0] ??
      null,
    [tierTournaments, selectedTournamentId]
  );

  const selectedRegState = useMemo(
    () =>
      getTierCupRegistrationState(
        tournaments,
        selectedTier,
        scheduleSnapshot,
        configuredMaxTeams
      ),
    [tournaments, selectedTier, scheduleSnapshot, configuredMaxTeams]
  );

  const entryMap = useMemo(() => {
    const map = new Map<string, CupTournamentEntryDoc>();
    for (const e of entries) {
      map.set(e.squadId, e);
    }
    return map;
  }, [entries]);

  const playedMap = useMemo(() => {
    const map = new Map<string, CupTournamentFixtureDoc>();
    for (const f of playedFixtures) {
      map.set(f.id, f);
    }
    return map;
  }, [playedFixtures]);

  const standingsData = useMemo(() => {
    if (!selectedTournament) {
      return { rows: [], bySquadId: new Map() };
    }
    return computeCupTournamentStandings(entries, playedMap, selectedTournament, nowMs, {
      includeFinal: selectedTournament.status === 'FINISHED',
    });
  }, [selectedTournament, entries, playedMap, nowMs]);

  const stageDeadline = (stage: CupTournamentStage): number => {
    if (!selectedTournament) return 0;
    const activeStage = getStageFromStatus(selectedTournament.status);
    return activeStage === stage ? selectedTournament.roundDeadlineMs : 1;
  };

  const stageTiesByStage = useMemo(() => {
    const empty: Record<CupTournamentStage, ReturnType<typeof buildKnockoutTies>> = {
      PLAYIN: [],
      R32: [],
      R16: [],
      QF: [],
      SF: [],
      FINAL: [],
    };
    if (!selectedTournament) return empty;
    const teamsByStage: Record<CupTournamentStage, string[]> = {
      PLAYIN: selectedTournament.playInTeams ?? [],
      R32: selectedTournament.r32Teams ?? [],
      R16: selectedTournament.r16Teams ?? [],
      QF: selectedTournament.qfTeams ?? [],
      SF: selectedTournament.sfTeams ?? [],
      FINAL: selectedTournament.finalTeams ?? [],
    };

    for (const stage of STAGE_ORDER) {
      const teamIds = teamsByStage[stage];
      if (teamIds.length < 2) continue;
      empty[stage] = buildKnockoutTies(
        selectedTournament.id,
        selectedTournament.cupTier,
        stage,
        teamIds,
        entryMap,
        playedMap,
        stageDeadline(stage),
        nowMs,
        standingsData.bySquadId
      );
    }
    return empty;
  }, [selectedTournament, entryMap, playedMap, nowMs, standingsData.bySquadId]);

  const activeStage = selectedTournament ? getStageFromStatus(selectedTournament.status) : null;
  const activeStageTies = activeStage ? stageTiesByStage[activeStage] : [];

  const isEntryOwnedByMe = (entry: CupTournamentEntryDoc): boolean =>
    Boolean(user && entry.ownerUid === user.uid) ||
    Boolean(activePlayerNickKey && entry.ownerNickKey === activePlayerNickKey);

  // All PENDING home fixtures for the signed-in user in the active stage
  const myPendingHomeFixtures = useMemo(() => {
    if (!user || !selectedTournament || !activeStage) return [];
    return activeStageTies
      .flatMap((t) => (t.leg2 ? [t.leg1, t.leg2] : [t.leg1]))
      .filter((f) => f.status === 'PENDING' && isEntryOwnedByMe(f.home));
  }, [user, activePlayerNickKey, selectedTournament, activeStage, activeStageTies]);

  // Qualified local squads eligible for this tier (Top 6 Serie A only: 1-2 Golden, 3-4 Silver, 5-6 Bronze)
  const eligibleTierEntries = useMemo(() => {
    if (!activeCycle) return [];
    return activeCycle.qualifiers.filter((q) => q.cupTier === selectedTier);
  }, [activeCycle, selectedTier]);

  const scrollToCupArena = () => {
    window.requestAnimationFrame(() => {
      cupArenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const isRenameLockActive =
    !testBypassScheduleGate && scheduleSnapshot.phase === 'CUP_RENAME';
  const activeStageDeadlineMs =
    selectedTournament &&
    selectedTournament.status !== 'REGISTRATION' &&
    selectedTournament.status !== 'FINISHED'
      ? selectedTournament.roundDeadlineMs
      : 0;
  const isStageExpired =
    Boolean(selectedTournament) &&
    activeStageDeadlineMs > 0 &&
    nowMs >= activeStageDeadlineMs;

  const resolveFixtureQuotas = (fixture: PlannedCupFixture): MatchAbilityQuotas => {
    const home = fixture.home.abilities
      ? normalizeTeamAbilityCounts(fixture.home.abilities)
      : isEntryOwnedByMe(fixture.home)
      ? getTeamAbilityCounts(teamAbilities, fixture.home.sourceTeamCode)
      : { ...ZERO_TEAM_ABILITY_COUNTS };
    const away = fixture.away.abilities
      ? normalizeTeamAbilityCounts(fixture.away.abilities)
      : isEntryOwnedByMe(fixture.away)
      ? getTeamAbilityCounts(teamAbilities, fixture.away.sourceTeamCode)
      : { ...ZERO_TEAM_ABILITY_COUNTS };
    return { home, away };
  };

  const startPlayingHomeFixture = (fixture: PlannedCupFixture) => {
    if (isRenameLockActive || isStageExpired) return;
    if (goalResetTimeoutRef.current !== null) {
      window.clearTimeout(goalResetTimeoutRef.current);
      goalResetTimeoutRef.current = null;
    }
    stopAllMatchSounds();
    void preloadGoalAudio();
    const quotas = resolveFixtureQuotas(fixture);
    setPlayingFixture(fixture);
    setMatchTiles(createHomeMatchDeck());
    setCursorPos(0);
    setNextDirection('RIGHT');
    setScore({ left: 0, right: 0 });
    setTurnCount(0);
    setLastDrawnTileId(null);
    setLastGoalTeam(null);
    setLastMove(null);
    setLongShotFollowUp(null);
    setActionPassesLeft(0);
    setMatchSpecialPlan(
      createMatchSpecialPlan(
        createDefaultAlternatingDirections(NUMERATORE_TOTAL_TILES),
        undefined,
        quotas
      )
    );
    setSavingResult(false);
    setSavedConfirmed(false);
    setMatchLog([]);
    setShowMatchLogModal(false);
    scrollToCupArena();
  };

  const nextPendingCupFixture = useMemo(() => {
    if (!playingFixture) return null;
    const candidates = myPendingHomeFixtures.filter(
      (f) => f.fixtureId !== playingFixture.fixtureId
    );
    if (candidates.length === 0) return null;
    return (
      candidates.find((f) => f.stage === playingFixture.stage) ?? candidates[0]
    );
  }, [myPendingHomeFixtures, playingFixture]);

  const remainingArenaTiles = useMemo(
    () => matchTiles.filter((t) => !t.drawn),
    [matchTiles]
  );

  const arenaTeams = useMemo(() => {
    if (!playingFixture) return null;
    const homeTeam: Team = {
      rank: 1,
      code: playingFixture.home.flagCode,
      name: playingFixture.home.customName,
      level: playingFixture.home.qualifiedLevel as TeamLevel,
      confederation: 'UEFA',
    };
    const awayTeam: Team = {
      rank: 2,
      code: playingFixture.away.flagCode,
      name: playingFixture.away.customName,
      level: playingFixture.away.qualifiedLevel as TeamLevel,
      confederation: 'UEFA',
    };
    const { homePitchLevel, awayPitchLevel } = resolveMatchPitchLevels(
      homeTeam.level,
      awayTeam.level
    );
    return { homeTeam, awayTeam, homePitchLevel, awayPitchLevel };
  }, [playingFixture]);

  const activeArenaMarkers = useMemo<TurnSpecialMarkers | null>(() => {
    if (remainingArenaTiles.length === 0 || turnCount >= matchSpecialPlan.length) {
      return null;
    }
    return matchSpecialPlan[turnCount] ?? null;
  }, [matchSpecialPlan, remainingArenaTiles.length, turnCount]);

  const arenaSpecialCounts = useMemo(
    () => getRemainingSpecialCounts(matchSpecialPlan, turnCount),
    [matchSpecialPlan, turnCount]
  );

  const arenaQuotas = useMemo<MatchAbilityQuotas>(
    () => (playingFixture ? resolveFixtureQuotas(playingFixture) : ZERO_MATCH_ABILITY_QUOTAS),
    [playingFixture, teamAbilities, user?.uid]
  );

  const executeDrawArenaTurn = async (
    followUpFromMarkers: TurnSpecialMarkers | null = null
  ) => {
    if (!playingFixture || !arenaTeams || !selectedTournament || remainingArenaTiles.length === 0) {
      return;
    }

    let startPos = cursorPos;
    if (lastGoalTeam !== null) {
      if (goalResetTimeoutRef.current !== null) {
        window.clearTimeout(goalResetTimeoutRef.current);
        goalResetTimeoutRef.current = null;
      }
      setLastGoalTeam(null);
      startPos = 0;
    }

    const chosenTile =
      remainingArenaTiles[Math.floor(Math.random() * remainingArenaTiles.length)];
    const nextTurn = turnCount + 1;
    const currentDir = nextDirection;

    const leftDefLimit = LEVEL_CONFIG[arenaTeams.homePitchLevel].defensiveLimit;
    const rightDefLimit = LEVEL_CONFIG[arenaTeams.awayPitchLevel].defensiveLimit;
    const rawMarkers = matchSpecialPlan[turnCount] ?? null;
    const activeMarkers = followUpFromMarkers
      ? getLongShotFollowUpMarkers(followUpFromMarkers, rawMarkers)
      : rawMarkers;
    const isInsideAction = actionPassesLeft > 0;
    const physics = resolveMatchMovePhysics({
      startPos,
      drawnValue: chosenTile.value,
      direction: currentDir,
      leftDefLimit,
      rightDefLimit,
      markers: activeMarkers,
      suppressActionTrigger: isInsideAction,
    });
    const goalBy = physics.goalBy;
    const visualTarget = physics.visualTarget;

    const nextLeft = score.left + (goalBy === 'LEFT' ? 1 : 0);
    const nextRight = score.right + (goalBy === 'RIGHT' ? 1 : 0);
    const isFinalDraw = remainingArenaTiles.length === 1;

    setMatchTiles((prev) =>
      prev.map((t) =>
        t.id === chosenTile.id ? { ...t, drawn: true, drawnAtTurn: nextTurn } : t
      )
    );
    setTurnCount(nextTurn);
    setLastDrawnTileId(chosenTile.id);
    setCursorPos(visualTarget);

    const oppositeDir: Direction = currentDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
    let actionInterruptedNow = false;
    if (isInsideAction) {
      const interrupted =
        physics.defenderCleared ||
        physics.keeperSaved ||
        physics.longShotTriggered ||
        physics.goalBy !== null;
      if (interrupted) {
        actionInterruptedNow = true;
        setActionPassesLeft(0);
        if (physics.longShotTriggered && !isFinalDraw) {
          const totalLen = Math.max(NUMERATORE_TOTAL_TILES, matchSpecialPlan.length);
          const updatedDirs = createDefaultAlternatingDirections(totalLen);
          if (nextTurn < totalLen) {
            updatedDirs[nextTurn] = currentDir;
          }
          for (let j = nextTurn + 1; j < totalLen; j++) {
            updatedDirs[j] =
              (j - (nextTurn + 1)) % 2 === 0 ? oppositeDir : currentDir;
          }
          const reconciled = reconcileMatchSpecialPlan(
            matchSpecialPlan,
            updatedDirs,
            nextTurn,
            undefined,
            arenaQuotas
          );
          if (nextTurn < reconciled.length) {
            reconciled[nextTurn] = getLongShotFollowUpMarkers(
              activeMarkers,
              reconciled[nextTurn]
            );
          }
          setMatchSpecialPlan(reconciled);
          setNextDirection(currentDir);
          setLongShotFollowUp({ fromMarkers: activeMarkers });
        } else if (!isFinalDraw) {
          const totalLen = Math.max(NUMERATORE_TOTAL_TILES, matchSpecialPlan.length);
          const updatedDirs = createDefaultAlternatingDirections(totalLen);
          for (let j = nextTurn; j < totalLen; j++) {
            updatedDirs[j] = (j - nextTurn) % 2 === 0 ? oppositeDir : currentDir;
          }
          setMatchSpecialPlan(
            reconcileMatchSpecialPlan(matchSpecialPlan, updatedDirs, nextTurn, undefined, arenaQuotas)
          );
          setNextDirection(oppositeDir);
        } else {
          setNextDirection(oppositeDir);
        }
      } else {
        const remainingAction = Math.max(0, actionPassesLeft - 1);
        setActionPassesLeft(remainingAction);
        setNextDirection(remainingAction > 0 ? currentDir : oppositeDir);
      }
    } else if (physics.longShotTriggered && !isFinalDraw) {
      const totalLen = Math.max(NUMERATORE_TOTAL_TILES, matchSpecialPlan.length);
      const updatedDirs = createDefaultAlternatingDirections(totalLen);
      if (nextTurn < totalLen) {
        updatedDirs[nextTurn] = currentDir;
      }
      for (let j = nextTurn + 1; j < totalLen; j++) {
        updatedDirs[j] =
          (j - (nextTurn + 1)) % 2 === 0 ? oppositeDir : currentDir;
      }
      const reconciled = reconcileMatchSpecialPlan(
        matchSpecialPlan,
        updatedDirs,
        nextTurn,
        undefined,
        arenaQuotas
      );
      if (nextTurn < reconciled.length) {
        reconciled[nextTurn] = getLongShotFollowUpMarkers(
          activeMarkers,
          reconciled[nextTurn]
        );
      }
      setMatchSpecialPlan(reconciled);
      setNextDirection(currentDir);
      setLongShotFollowUp({ fromMarkers: activeMarkers });
    } else if (physics.actionTriggered && !isFinalDraw) {
      const actionDir: Direction = physics.actionDirection ?? oppositeDir;
      const afterActionOppositeDir: Direction =
        actionDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
      const totalLen = Math.max(NUMERATORE_TOTAL_TILES, matchSpecialPlan.length);
      const grant = Math.min(ACTION_PASSES_COUNT, Math.max(0, totalLen - nextTurn));
      setActionPassesLeft(grant);
      const updatedDirs = createDefaultAlternatingDirections(totalLen);
      for (let k = 0; k < grant && nextTurn + k < totalLen; k++) {
        updatedDirs[nextTurn + k] = actionDir;
      }
      for (let j = nextTurn + grant; j < totalLen; j++) {
        updatedDirs[j] =
          (j - (nextTurn + grant)) % 2 === 0 ? afterActionOppositeDir : actionDir;
      }
      setMatchSpecialPlan(
        reconcileMatchSpecialPlan(matchSpecialPlan, updatedDirs, nextTurn, undefined, arenaQuotas)
      );
      setNextDirection(grant > 0 ? actionDir : oppositeDir);
    } else {
      setNextDirection(oppositeDir);
    }

    setLastMove({
      from: startPos,
      to: visualTarget,
      value: chosenTile.value,
      effectiveValue: physics.effectiveValue,
      direction: currentDir,
      volleyTriggered: physics.volleyTriggered,
      keeperSaved: physics.keeperSaved,
      defenderCleared: physics.defenderCleared,
      defenderCellHit: physics.defenderCellHit,
      longShotTriggered: physics.longShotTriggered,
      longShotCellHit: physics.longShotCellHit,
      actionTriggered: physics.actionTriggered,
      actionCellHit: physics.actionCellHit,
      actionInterrupted: actionInterruptedNow,
    });

    setMatchLog((prev) => [
      ...prev,
      {
        turn: nextTurn,
        value: chosenTile.value,
        effectiveValue: physics.effectiveValue,
        direction: currentDir,
        from: startPos,
        to: visualTarget,
        goalBy,
        volleyTriggered: physics.volleyTriggered,
        keeperSaved: physics.keeperSaved,
        defenderCleared: physics.defenderCleared,
        defenderCellHit: physics.defenderCellHit,
        longShotTriggered: physics.longShotTriggered,
        longShotCellHit: physics.longShotCellHit,
        actionTriggered: physics.actionTriggered,
        actionCellHit: physics.actionCellHit,
        actionInterrupted: actionInterruptedNow,
        turnMarkers: activeMarkers ? { ...activeMarkers } : null,
      },
    ]);

    if (goalBy) {
      setScore({ left: nextLeft, right: nextRight });
      setLastGoalTeam(goalBy);
      if (physics.volleyTriggered) {
        playVolleyStrikeSound(muted);
      } else {
        playKickSound(muted);
      }
      playGoalSound(muted, 0.11);
      goalResetTimeoutRef.current = window.setTimeout(() => {
        setLastGoalTeam(null);
        setCursorPos(0);
        goalResetTimeoutRef.current = null;
        if (isFinalDraw) playTripleWhistleSound(muted);
      }, 1150);
    } else {
      if (physics.longShotTriggered) {
        playLongShotMissileSound(muted);
      } else if (physics.defenderCleared) {
        playFierceGrowlSound(muted);
      } else if (physics.keeperSaved) {
        playKeeperSaveSound(muted);
      } else if (physics.actionTriggered) {
        playActionRushSound(muted);
      } else if (physics.volleyTriggered) {
        playVolleyStrikeSound(muted);
      } else if (chosenTile.value === 0) {
        playZeroSound(muted);
      } else {
        playKickSound(muted);
      }
      if (isFinalDraw) {
        window.setTimeout(() => playTripleWhistleSound(muted), 260);
      }
    }

    if (isFinalDraw) {
      setLongShotFollowUp(null);
      setActionPassesLeft(0);
      setSavingResult(true);
      try {
        await onCompleteHomeFixture(selectedTournament, playingFixture, nextLeft, nextRight);
        setSavedConfirmed(true);
      } finally {
        setSavingResult(false);
      }
    }
  };

  useEffect(() => {
    if (!longShotFollowUp || !playingFixture || remainingArenaTiles.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      const markersSnap = longShotFollowUp.fromMarkers;
      setLongShotFollowUp(null);
      void executeDrawArenaTurn(markersSnap);
    }, 560);
    return () => window.clearTimeout(timer);
  });

  const handleDrawArenaTurn = async () => {
    if (longShotFollowUp) return;
    await executeDrawArenaTurn(null);
  };

  const nextStageDecision = useMemo(() => {
    if (
      !selectedTournament ||
      selectedTournament.status === 'REGISTRATION' ||
      selectedTournament.status === 'FINISHED'
    ) {
      return null;
    }
    return buildNextKnockoutStage(selectedTournament, entries, playedMap, nowMs);
  }, [selectedTournament, entries, playedMap, nowMs]);

  const selectedTournamentMaxTeams =
    selectedTournament?.maxTeams || selectedRegState.maxTeams || configuredMaxTeams;

  if (!user) {
    return (
      <section className="bg-[#111B27] border border-slate-800 rounded-xl p-8 text-center space-y-4">
        <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
        <h2 className="font-display text-2xl font-bold text-white">
          Iscrivi le tue squadre alle Coppe (Max {configuredMaxTeams} Squadre)
        </h2>
        <p className="text-sm text-slate-300 max-w-lg mx-auto">
          Non serve alcun account Google: puoi partecipare subito dal tuo dispositivo. Accedono le prime 6 della Serie A (1ª–2ª Golden, 3ª–4ª Silver, 5ª–6ª Bronze) fino a saturazione di {configuredMaxTeams} posti per Coppa in turni ad eliminazione diretta e Finale secca in casa del miglior punteggio.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGuestLogin}
            disabled={authLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {authLoading ? 'Collegamento...' : 'Entra nelle Coppe (Senza Account)'}
          </button>
          <button
            type="button"
            onClick={onGoogleLogin}
            disabled={authLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 disabled:opacity-60 text-slate-200 font-medium text-xs cursor-pointer"
          >
            Accedi con Google (Opzionale)
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cup Selector & Active Edition Header */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {TIER_ORDER.map((tier) => {
              const meta = CUP_TIER_META[tier];
              const isSelected = selectedTier === tier;
              const regState = getTierCupRegistrationState(
                tournaments,
                tier,
                scheduleSnapshot,
                configuredMaxTeams
              );
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    onSelectTier(tier);
                    setPlayingFixture(null);
                  }}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-[#0D1520] border-slate-800 text-slate-200 hover:border-slate-600'
                  }`}
                >
                  {meta.name}
                  {regState.isOpen
                    ? ` · ${regState.enrolledCount}/${regState.maxTeams}`
                    : regState.reason === 'SATURATED_FULL'
                    ? ` · Satura (${regState.maxTeams}/${regState.maxTeams})`
                    : regState.reason === 'EDITION_IN_PROGRESS'
                    ? ' · In Corso'
                    : ' · Chiusa'}
                </button>
              );
            })}
          </div>

          {tierTournaments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Edizione:</span>
              <select
                aria-label="Seleziona edizione Coppa"
                value={selectedTournament?.id ?? ''}
                onChange={(e) => {
                  onSelectTournamentId(e.target.value);
                  setPlayingFixture(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0D1520] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
              >
                {tierTournaments.map((t) => {
                  const st = getStageFromStatus(t.status);
                  const tMax = t.maxTeams || configuredMaxTeams;
                  return (
                    <option key={t.id} value={t.id}>
                      Edizione #{t.editionNumber} ·{' '}
                      {t.status === 'REGISTRATION'
                        ? `Iscrizioni (${t.enrolledCount}/${tMax})`
                        : st
                        ? CUP_STAGE_META[st].shortLabel
                        : `Conclusa (${t.championName})`}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>

        {/* Status Summary Bar */}
        <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={`font-display text-2xl font-extrabold ${CUP_TIER_META[selectedTier].accentClass}`}>
                Campionato {CUP_TIER_META[selectedTier].name}
                {selectedTournament ? ` · Ed. #${selectedTournament.editionNumber}` : ''}
              </h2>
              <span className="text-xs font-mono text-slate-400">
                · Max {selectedTournamentMaxTeams} Squadre (5 turni: 40 → 32 → 16 → 8 → 4 → 2 · Finale Secca)
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {!selectedTournament || selectedTournament.status === 'REGISTRATION' ? (
                <>
                  Posti riempiti progressivamente fino a saturazione ({selectedTournamentMaxTeams} posti) completando la Serie A in manuale e rinominando le squadre qualificate ({CUP_TIER_META[selectedTier].positionsLabel}). Al raggiungimento di {selectedTournamentMaxTeams} squadre le iscrizioni chiudono: chi arriva tardi non accede fino al prossimo ciclo.
                </>
              ) : selectedTournament.status === 'FINISHED' ? (
                <>
                  Torneo concluso! Campione proclamato: <strong className="text-amber-300">{selectedTournament.championName}</strong>.
                </>
              ) : selectedTournament.status === 'KO_FINAL' ? (
                <>
                  <strong className="text-amber-300">Finale Unica</strong> disputata in casa della finalista con il maggior numero di punti nel torneo, giocabile entro <strong className="text-amber-300">Domenica 23:59:59</strong>.
                </>
              ) : (
                <>
                  Eliminazione diretta (Andata &amp; Ritorno · <strong className="text-white">{activeStage ? CUP_STAGE_META[activeStage].label : ''}</strong>) · Gioca la gara <strong className="text-emerald-300">IN CASA</strong> entro <strong className="text-amber-300">Domenica 23:59:59</strong> (pena 0-3 a tavolino).
                </>
              )}
            </p>
          </div>

          {selectedTournament && selectedTournament.status !== 'REGISTRATION' && selectedTournament.status !== 'FINISHED' && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-amber-400/40 bg-amber-500/10 text-xs font-mono text-amber-200 shrink-0">
              <Clock className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                Fine Coppe:{' '}
                <strong>
                  {formatCupDeadlineRemaining(activeStageDeadlineMs, nowMs)}
                </strong>
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ACTIVE HOME MATCH ARENA (90-Tile Numeratore & PitchBoard) */}
      {playingFixture && arenaTeams && selectedTournament && (
        <section
          ref={cupArenaRef}
          className="scroll-mt-16 bg-[#111B27] border border-amber-400/70 rounded-xl p-4 sm:p-5 space-y-4 shadow-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="font-display text-xl font-bold text-white">
                {CUP_STAGE_META[playingFixture.stage].shortLabel} ·{' '}
                {playingFixture.stage === 'FINAL'
                  ? 'Finale Secca (Gara Unica)'
                  : playingFixture.leg === 1
                  ? 'Andata'
                  : 'Ritorno'}
              </div>
              <div className="text-xs font-mono text-amber-300 mt-0.5">
                Partita in Casa di {playingFixture.home.customName} · Turno {turnCount}/{NUMERATORE_TOTAL_TILES}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMatchLogModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-200 cursor-pointer"
              >
                <ClipboardList className="w-3.5 h-3.5 text-amber-300" />
                Riepilogo ({turnCount})
              </button>
              <button
                type="button"
                onClick={onToggleMuted}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-xs text-slate-200"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {muted ? 'Muto' : 'Audio'}
              </button>
              <button
                type="button"
                onClick={() => setPlayingFixture(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
                Chiudi Campo
              </button>
            </div>
          </div>

          <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-3 sm:p-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <CupClubLogo
                logoId={playingFixture.home.logoId}
                color={playingFixture.home.logoColor}
                className="w-10 h-10"
              />
              <CountryFlag
                code={playingFixture.home.flagCode}
                name={playingFixture.home.customName}
                className="w-6 h-4 shrink-0 hidden sm:block"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {playingFixture.home.customName} (Casa)
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  Liv.{playingFixture.home.qualifiedLevel} · Campo{' '}
                  {LEVEL_CONFIG[arenaTeams.homePitchLevel].goalLineLabel}
                </div>
              </div>
            </div>

            <div className="font-display text-3xl sm:text-5xl font-extrabold tabular-nums text-white px-2">
              {score.left} <span className="text-slate-600">-</span> {score.right}
            </div>

            <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {playingFixture.away.customName}
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  {playingFixture.away.ownerName} · Liv.{playingFixture.away.qualifiedLevel} · Campo{' '}
                  {LEVEL_CONFIG[arenaTeams.awayPitchLevel].goalLineLabel}
                </div>
              </div>
              <CountryFlag
                code={playingFixture.away.flagCode}
                name={playingFixture.away.customName}
                className="w-6 h-4 shrink-0 hidden sm:block"
              />
              <CupClubLogo
                logoId={playingFixture.away.logoId}
                color={playingFixture.away.logoColor}
                className="w-10 h-10"
              />
            </div>
          </div>

          <PitchBoard
            leftTeam={arenaTeams.homeTeam}
            rightTeam={arenaTeams.awayTeam}
            leftDisplayName={arenaTeams.homeTeam.name}
            rightDisplayName={arenaTeams.awayTeam.name}
            leftEffectiveLevel={arenaTeams.homePitchLevel}
            rightEffectiveLevel={arenaTeams.awayPitchLevel}
            leftDefensiveLimit={LEVEL_CONFIG[arenaTeams.homePitchLevel].defensiveLimit}
            rightDefensiveLimit={LEVEL_CONFIG[arenaTeams.awayPitchLevel].defensiveLimit}
            leftTeamLevel={arenaTeams.homeTeam.level}
            rightTeamLevel={arenaTeams.awayTeam.level}
            cursorPos={cursorPos}
            nextDirection={nextDirection}
            lastGoalTeam={lastGoalTeam}
            lastMove={lastMove}
            activeVolleyCell={activeArenaMarkers?.volleyCell ?? null}
            activeKeeperSaveGoalSide={activeArenaMarkers?.keeperSaveGoalSide ?? null}
            activeKeeperStep={activeArenaMarkers?.keeperStep ?? null}
            activeDefenderCell={activeArenaMarkers?.defenderCell ?? null}
            activeDefenderStep={activeArenaMarkers?.defenderStep ?? null}
            activeLongShotCell={activeArenaMarkers?.longShotCell ?? null}
            activeActionCell={activeArenaMarkers?.actionCell ?? null}
            activeActionPassesLeft={actionPassesLeft}
            specialCounts={arenaSpecialCounts}
            specialTotals={arenaQuotas}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0D1520] border border-slate-800 rounded-xl p-3 sm:p-4">
            {remainingArenaTiles.length === 0 ? (
              <div>
                <div className="font-display text-xl font-bold text-amber-300">
                  Finale: {playingFixture.home.customName} {score.left} - {score.right}{' '}
                  {playingFixture.away.customName}
                </div>
                <div className="text-xs text-slate-300">
                  {savingResult
                    ? 'Salvataggio risultato online in corso...'
                    : savedConfirmed
                    ? 'Risultato registrato online nel tabellone della Coppa!'
                    : 'Partita completata.'}
                </div>
              </div>
            ) : (
              <div className="text-xs font-mono text-slate-300 flex flex-wrap items-center gap-2">
                {lastMove ? (
                  <>
                    <span>
                      Turno {turnCount}: <strong className="text-amber-300">{lastMove.value}</strong>
                    </span>
                    <span>
                      {lastMove.direction === 'RIGHT' ? (
                        <ArrowRight className="w-3.5 h-3.5 inline text-amber-300" />
                      ) : (
                        <ArrowLeft className="w-3.5 h-3.5 inline text-sky-300" />
                      )}
                    </span>
                    {lastMove.volleyTriggered && (
                      <span className="text-lime-300 font-semibold">
                        · ⚡ Tiro al Volo ×2 ({lastMove.effectiveValue ?? lastMove.value * 2})
                      </span>
                    )}
                    {lastMove.keeperSaved && (
                      <span className="text-sky-300 font-semibold">
                        · 🧤 Respinta Imbattibile!
                      </span>
                    )}
                    {lastMove.defenderCleared && (
                      <span className="text-purple-300 font-semibold">
                        · 🐕 Spazzata Feroce!
                      </span>
                    )}
                    {lastMove.longShotTriggered && (
                      <span className="text-red-300 font-semibold">
                        · 🚀 Tiro dalla Distanza!
                      </span>
                    )}
                    {lastMove.actionTriggered && (
                      <span className="text-orange-300 font-semibold">
                        · ⏩ Azione! (3 estrazioni consecutive)
                      </span>
                    )}
                    {lastMove.actionInterrupted && (
                      <span className="text-rose-300 font-semibold">
                        · ⛔ Azione interrotta!
                      </span>
                    )}
                  </>
                ) : (
                  <span>Pronto al calcio d’inizio</span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 ml-auto">
              {remainingArenaTiles.length > 0 && (
                <>
                  <span className="hidden sm:inline text-[11px] font-mono text-slate-400">
                    Coppa · Solo Gioco Manuale
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDrawArenaTurn()}
                    disabled={savingResult || Boolean(longShotFollowUp)}
                    className={`order-2 sm:order-1 inline-flex items-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-lg font-display text-lg font-extrabold whitespace-nowrap ${
                      longShotFollowUp
                        ? 'bg-red-500/80 text-white ring-2 ring-red-300 cursor-wait'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span className="sm:hidden">
                      {longShotFollowUp ? 'Tiro Distanza...' : `Estrai (${remainingArenaTiles.length})`}
                    </span>
                    <span className="hidden sm:inline">
                      {longShotFollowUp
                        ? 'Tiro dalla Distanza...'
                        : `Estrai Numero (${remainingArenaTiles.length})`}
                    </span>
                  </button>
                </>
              )}

              {nextPendingCupFixture && (
                <button
                  type="button"
                  disabled={remainingArenaTiles.length > 0 || savingResult || !savedConfirmed}
                  onClick={() => startPlayingHomeFixture(nextPendingCupFixture)}
                  title={
                    remainingArenaTiles.length === 0 && savedConfirmed
                      ? 'Passa subito alla prossima partita di Coppa sul campo di gioco'
                      : 'Disponibile al termine della partita in corso'
                  }
                  className={`order-1 sm:order-2 inline-flex items-center gap-1.5 min-h-[44px] px-3.5 sm:px-5 py-2.5 rounded-lg font-display text-base sm:text-lg font-extrabold transition-all whitespace-nowrap ${
                    remainingArenaTiles.length === 0 && savedConfirmed && !savingResult
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md cursor-pointer'
                      : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300/50 cursor-not-allowed'
                  }`}
                >
                  <span>Partita Seguente</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              )}

              {remainingArenaTiles.length === 0 && !nextPendingCupFixture && (
                <button
                  type="button"
                  disabled={savingResult}
                  onClick={() => setPlayingFixture(null)}
                  className="order-1 sm:order-2 inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  Torna al Campionato Coppa
                </button>
              )}
            </div>
          </div>

          <NumeratorePanel tiles={matchTiles} lastDrawnTileId={lastDrawnTileId} />

          <MatchLogModal
            isOpen={showMatchLogModal}
            onClose={() => setShowMatchLogModal(false)}
            matchSubtitle={`${CUP_TIER_META[selectedTier].name} · ${
              CUP_STAGE_META[playingFixture.stage].label
            }`}
            leftTeam={arenaTeams.homeTeam}
            rightTeam={arenaTeams.awayTeam}
            leftDisplayName={playingFixture.home.customName}
            rightDisplayName={playingFixture.away.customName}
            leftDefensiveLimit={LEVEL_CONFIG[arenaTeams.homePitchLevel].defensiveLimit}
            rightDefensiveLimit={LEVEL_CONFIG[arenaTeams.awayPitchLevel].defensiveLimit}
            score={score}
            turnCount={turnCount}
            totalTurns={NUMERATORE_TOTAL_TILES}
            entries={matchLog}
            specialPlan={matchSpecialPlan}
            specialCounts={arenaSpecialCounts}
            specialTotals={arenaQuotas}
          />
        </section>
      )}

      {/* REGISTRATION & SATURATION STATUS PANEL */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
              {selectedRegState.isOpen ? (
                <Globe className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <Lock className="w-5 h-5 text-rose-400 shrink-0" />
              )}
              {selectedRegState.openTournament
                ? `Iscrizioni Aperte · ${CUP_TIER_META[selectedTier].name} Ed. #${selectedRegState.openTournament.editionNumber} (${selectedRegState.enrolledCount}/${selectedRegState.maxTeams})`
                : selectedRegState.isOpen
                ? `Apri Iscrizioni · ${CUP_TIER_META[selectedTier].name} Ed. #${selectedRegState.nextEditionNumber} (0/${selectedRegState.maxTeams})`
                : selectedRegState.reason === 'SATURATED_FULL'
                ? `Iscrizioni Chiuse · Coppa Satura (${selectedRegState.maxTeams}/${selectedRegState.maxTeams})`
                : `Iscrizioni Chiuse · ${CUP_TIER_META[selectedTier].name} Ed. #${selectedRegState.latestTournament?.editionNumber ?? 1}`}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {selectedRegState.isOpen
                ? `Iscrizione in ordine di completamento manuale della Serie A (${CUP_TIER_META[selectedTier].positionsLabel}) e cambio nome obbligatorio. I ${selectedRegState.maxTeams} posti disponibili vengono riempiti progressivamente fino a saturazione.`
                : 'Tutti i posti per questa Coppa nel ciclo corrente sono stati saturati o il torneo è già chiuso: chi arriva tardi non ha accesso alle Coppe fino al prossimo ciclo bisettimanale.'}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-1.5 shrink-0">
            <span
              className={`text-xs font-mono font-bold ${
                selectedRegState.isOpen ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {selectedRegState.isOpen
                ? `${selectedRegState.spotsRemaining} posti liberi su ${selectedRegState.maxTeams}`
                : '0 posti disponibili'}
            </span>
            <div className="w-44 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all ${
                  selectedRegState.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((selectedRegState.enrolledCount / Math.max(1, selectedRegState.maxTeams)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        {!selectedRegState.isOpen ? (
          <div className="bg-[#0D1520] border border-rose-500/40 rounded-lg p-4 flex items-center gap-3 text-xs text-rose-200">
            <Lock className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              {selectedRegState.reason === 'SATURATED_FULL'
                ? `Capienza massima raggiunta (${selectedRegState.maxTeams}/${selectedRegState.maxTeams} squadre iscritte per ${CUP_TIER_META[selectedTier].name}). Le squadre che completano il campionato dopo la saturazione non possono iscriversi in questo ciclo.`
                : `La ${CUP_TIER_META[selectedTier].name} di questo ciclo bisettimanale ha già chiuso le iscrizioni ed è passata agli scontri diretti (o si è conclusa). Attendi il prossimo ciclo per una nuova edizione.`}
            </span>
          </div>
        ) : !playerProfile ? (
          <div className="bg-[#0D1520] border border-amber-500/40 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-200">
            <span>
              Prima di iscrivere una squadra alle Coppe imposta il tuo <strong className="text-amber-300">Nome Player</strong> (non serve alcun account Google; l’email è facoltativa).
            </span>
            <button
              type="button"
              onClick={onOpenEmailForm}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs shrink-0 cursor-pointer"
            >
              Imposta Nome Player
            </button>
          </div>
        ) : !activeCycle?.isUnlocked ? (
          <div className="bg-[#0D1520] border border-amber-500/30 rounded-lg p-4 flex items-center gap-3 text-xs text-slate-300">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Completa manualmente la Serie A della Stagione {activeCycle?.endSeason ?? 1} per sbloccare la qualificazione e l’iscrizione delle tue squadre ({CUP_TIER_META[selectedTier].positionsLabel}) in {CUP_TIER_META[selectedTier].name}.
            </span>
          </div>
        ) : eligibleTierEntries.length === 0 ? (
          <div className="bg-[#0D1520] border border-slate-800 rounded-lg p-4 text-xs text-slate-400">
            Nessuna tua squadra qualificata in questa fascia ({CUP_TIER_META[selectedTier].positionsLabel} in Serie A).
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {eligibleTierEntries.map((entry) => {
              const cfg = getEffectiveConfig(activeCycle.cycleNumber, entry);
              const isRenamed =
                cfg.customName.trim().toLowerCase() !== entry.team.name.trim().toLowerCase();
              const squadDocId = getSquadDocIdForSlot(
                user.uid,
                activeCycle.cycleNumber,
                entry.position
              );
              const alreadyEnrolledInSelected =
                selectedTournament && entries.some((e) => e.squadId === squadDocId);

              return (
                <div
                  key={`${activeCycle.cycleNumber}-${entry.position}`}
                  className="bg-[#0D1520] border border-slate-800 rounded-xl p-3 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CupClubLogo logoId={cfg.logoId} color={cfg.logoColor} className="w-9 h-9" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <CountryFlag
                          code={cfg.flagCode}
                          name={cfg.customName}
                          className="w-4 h-3 shrink-0"
                        />
                        <span className="text-xs font-bold text-white truncate">
                          {cfg.customName}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {entry.position}° Serie A · Origine {entry.team.code} · Liv.{entry.qualifiedLevel}
                      </div>
                    </div>
                  </div>

                  {alreadyEnrolledInSelected ? (
                    <div className="text-[11px] font-mono text-emerald-300 inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Iscritta in Ed. #{selectedTournament?.editionNumber}
                    </div>
                  ) : !isRenamed ? (
                    <button
                      type="button"
                      onClick={() => onOpenCustomize(entry)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-[11px] font-semibold text-amber-200 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      Cambia Nome per Iscriverti
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void onEnrollSquad(activeCycle.cycleNumber, entry)}
                      className="w-full px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-[11px] transition-colors cursor-pointer"
                    >
                      {busyAction
                        ? 'Iscrizione...'
                        : `Iscrivi in ${CUP_TIER_META[selectedTier].shortName}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SELECTED TOURNAMENT CONTENT */}
      {selectedTournament && (
        <div className="space-y-4">
          {/* Champion Banner if FINISHED */}
          {selectedTournament.status === 'FINISHED' && (
            <section className="bg-[#111B27] border border-amber-400/70 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <CupTrophy tier={selectedTournament.cupTier} variant="WINNER" className="w-16 h-16" />
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-amber-300 font-bold">
                    Campione {CUP_TIER_META[selectedTournament.cupTier].name} · Ed. #{selectedTournament.editionNumber}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <CupClubLogo
                      logoId={selectedTournament.championLogoId}
                      color={selectedTournament.championLogoColor}
                      className="w-8 h-8"
                    />
                    <CountryFlag
                      code={selectedTournament.championFlagCode}
                      name={selectedTournament.championName}
                      className="w-6 h-4"
                    />
                    <span className="font-display text-2xl font-extrabold text-white">
                      {selectedTournament.championName}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-emerald-300 mt-1">
                    Coppa Trofeo Speciale + Bonus Campo +1 (3 campionati) assegnati al campione!
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Priority Box: User's Pending HOME Matches */}
          {selectedTournament.status !== 'REGISTRATION' &&
            selectedTournament.status !== 'FINISHED' && (
              <section className="bg-[#111B27] border border-emerald-500/40 rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      Le Tue Partite in Casa da Giocare ({myPendingHomeFixtures.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      {isRenameLockActive
                        ? `Finestra 24h cambio nomi in corso: le partite IN CASA apriranno dalle 24:00 di Lunedì (${formatRomeDateTime(scheduleSnapshot.cupPlayStartMs)}) — mancano ${formatCountdownRome(scheduleSnapshot.cupPlayStartMs - nowMs)}.`
                        : isStageExpired
                        ? 'Termine Domenica 23:59:59 raggiunto: le partite non giocate assegnano 0-3 all’avversario per proclamare il Vincitore.'
                        : playerProfile
                        ? `Player ${playerProfile.playerName}${
                            playerProfile.contactEmail ? ` (${playerProfile.contactEmail})` : ''
                          }: gioca IN CASA in qualsiasi momento anche se l’avversario non è presente, entro Domenica 23:59:59.`
                        : 'Gioca IN CASA in qualsiasi momento anche se l’avversario non è presente, entro Domenica 23:59:59.'}
                    </p>
                  </div>

                  {/* Stage Advance & Sunday 23:59 Auto-Settlement Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {isStageExpired &&
                      onSettleExpiredTournament &&
                      selectedTournament.status !== 'KO_FINAL' && (
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => void onSettleExpiredTournament(selectedTournament)}
                          className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer"
                        >
                          Assegna 0-3 Scaduti e Proclama Vincitore
                        </button>
                      )}

                    {nextStageDecision && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void onAdvanceStage(selectedTournament, nextStageDecision)}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer"
                      >
                        {nextStageDecision.nextStatus === 'FINISHED'
                          ? `Proclama Campione ${nextStageDecision.champion.customName}`
                          : nowMs >= selectedTournament.roundDeadlineMs
                          ? `Applica 0-3 Scaduti e Avvia ${
                              CUP_STAGE_META[getStageFromStatus(nextStageDecision.nextStatus)!].shortLabel
                            }`
                          : `Avvia ${
                              CUP_STAGE_META[getStageFromStatus(nextStageDecision.nextStatus)!].shortLabel
                            }`}
                      </button>
                    )}
                  </div>
                </div>

                {isRenameLockActive ? (
                  <div className="text-xs text-amber-200 bg-amber-500/10 border border-amber-400/40 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>24 ore dedicate al Cambio Nome Obbligatorio:</strong> le tue partite IN CASA si sbloccheranno alle <strong>24:00 di Lunedì</strong> ({formatRomeDateTime(scheduleSnapshot.cupPlayStartMs)}).
                    </span>
                    <span className="font-mono font-bold text-amber-300">
                      Apertura tra {formatCountdownRome(scheduleSnapshot.cupPlayStartMs - nowMs)}
                    </span>
                  </div>
                ) : myPendingHomeFixtures.length === 0 ? (
                  <div className="text-xs text-slate-300 bg-[#0D1520] border border-slate-800 rounded-lg px-4 py-3">
                    Nessuna partita in casa in sospeso in questo turno per il tuo account.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {myPendingHomeFixtures.map((f) => (
                      <div
                        key={f.fixtureId}
                        className="bg-[#0D1520] border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono text-amber-300">
                            {CUP_STAGE_META[f.stage].shortLabel} ·{' '}
                            {f.stage === 'FINAL'
                              ? 'Gara Unica'
                              : f.leg === 1
                              ? 'Andata'
                              : 'Ritorno'}
                          </div>
                          <div className="text-xs font-bold text-white truncate mt-0.5">
                            {f.home.customName} vs {f.away.customName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            Liv.{f.home.qualifiedLevel} vs Liv.{f.away.qualifiedLevel} · {f.away.ownerName}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isStageExpired}
                          onClick={() => startPlayingHomeFixture(f)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs shrink-0 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {isStageExpired ? '0-3' : 'Gioca'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

          {/* Tournament Sub-View Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0D1520] border border-slate-800 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setSubView('BRACKET')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                subView === 'BRACKET'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Tabellone Scontri Diretti (40→32→16→8→4→2)
            </button>
            <button
              type="button"
              onClick={() => setSubView('STANDINGS')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                subView === 'STANDINGS'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Classifica Punti Torneo (Casa Finale)
            </button>
            <button
              type="button"
              onClick={() => setSubView('ENROLLED')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                subView === 'ENROLLED'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Ordine Iscrizione ({selectedTournament.enrolledCount}/{selectedTournamentMaxTeams})
            </button>
          </div>

          {/* SUBVIEW 1: 5-ROUND KNOCKOUT BRACKET + FINAL */}
          {subView === 'BRACKET' && (
            <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-5">
              {/* Round Stepper Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {STAGE_ORDER.map((stage) => {
                  const meta = CUP_STAGE_META[stage];
                  const isCurrent = activeStage === stage;
                  const hasTies = stageTiesByStage[stage].length > 0;
                  const isDone =
                    selectedTournament.status === 'FINISHED'
                      ? hasTies
                      : activeStage !== null &&
                        CUP_STAGE_META[activeStage].roundNumber > meta.roundNumber &&
                        hasTies;

                  return (
                    <div
                      key={stage}
                      className={`rounded-lg border px-3 py-2 text-[11px] font-mono ${
                        isCurrent
                          ? 'bg-amber-500/15 border-amber-400 text-amber-200 font-bold'
                          : isDone
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                          : 'bg-[#0D1520] border-slate-800 text-slate-400'
                      }`}
                    >
                      <div>{meta.shortLabel}</div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {isCurrent
                          ? 'In Corso'
                          : isDone
                          ? 'Completato'
                          : hasTies
                          ? 'Generato'
                          : 'In attesa'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedTournament.status === 'REGISTRATION' ? (
                <div className="text-center text-sm text-slate-300 py-6 space-y-1.5">
                  <div>
                    Il tabellone ad eliminazione diretta partirà automaticamente al raggiungimento di{' '}
                    <strong className="text-white">{selectedTournamentMaxTeams} squadre</strong> ({selectedTournament.enrolledCount}/{selectedTournamentMaxTeams}).
                  </div>
                  <div className="text-xs font-mono text-slate-400">
                    Eliminazione diretta (fino a 5 turni A/R) + Finale unica in casa della squadra con più punti nel torneo.
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {[...STAGE_ORDER].reverse().map((stage) => {
                    const ties = stageTiesByStage[stage];
                    if (ties.length === 0) return null;
                    const byes = getByeEntriesForStage(entries, stage);
                    const meta = CUP_STAGE_META[stage];
                    const isFinal = stage === 'FINAL';

                    return (
                      <div key={stage} className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                          <h3 className="font-display text-xl font-bold text-amber-300 flex items-center gap-2">
                            {isFinal && <Home className="w-5 h-5 text-emerald-400 shrink-0" />}
                            {meta.label}
                          </h3>
                          <span className="text-xs font-mono text-slate-400">
                            {isFinal
                              ? 'Gara Unica in casa del miglior punteggio torneo'
                              : `${ties.length} ${ties.length === 1 ? 'sfida' : 'sfide'} · Andata e Ritorno`}
                          </span>
                        </div>

                        {byes.length > 0 && (
                          <div className="bg-[#0D1520] border border-emerald-500/30 rounded-xl p-3 space-y-2">
                            <div className="text-xs font-mono text-emerald-300 font-semibold">
                              Qualificate direttamente al turno successivo ({byes.length} squadre per ordine di iscrizione):
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {byes.map((b) => (
                                <span
                                  key={b.squadId}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#111B27] border border-slate-800 text-[11px] text-slate-200"
                                >
                                  <span className="font-mono text-amber-300">#{b.enrolledOrder}</span>
                                  <CountryFlag code={b.flagCode} name={b.customName} className="w-3.5 h-2.5 shrink-0" />
                                  <span className="truncate max-w-[140px]">{b.customName}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        <div
                          className={`grid gap-3 ${
                            isFinal ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                          }`}
                        >
                          {ties.map((tie) => {
                            const t1Row = standingsData.bySquadId.get(tie.team1.squadId);
                            const t2Row = standingsData.bySquadId.get(tie.team2.squadId);
                            const isMySingleFinalHome = isEntryOwnedByMe(tie.leg1.home);

                            return (
                              <div
                                key={`${tie.stage}-${tie.bracketSlot}`}
                                className={`bg-[#0D1520] border ${
                                  isFinal ? 'border-amber-400/60' : 'border-slate-800'
                                } rounded-xl p-4 space-y-3`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                                  <span>
                                    {isFinal ? (
                                      <span className="text-emerald-300 font-semibold">
                                        In Casa di {tie.leg1.home.customName} ({t1Row?.points ?? 0} pti torneo vs {t2Row?.points ?? 0} pti)
                                      </span>
                                    ) : (
                                      `Sfida #${tie.bracketSlot}`
                                    )}
                                  </span>
                                  {tie.winner ? (
                                    <span className="text-emerald-300 font-semibold">
                                      {isFinal ? 'Campione' : 'Qualificata'}: {tie.winner.customName}
                                      {tie.decidedBy === 'TOURNAMENT_POINTS'
                                        ? ' (Miglior punteggio torneo)'
                                        : tie.decidedBy === 'AWAY_GOALS'
                                        ? ' (Goal fuori casa)'
                                        : ''}
                                    </span>
                                  ) : (
                                    <span>In corso</span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <CupClubLogo
                                      logoId={tie.team1.logoId}
                                      color={tie.team1.logoColor}
                                      className="w-7 h-7"
                                    />
                                    <span className="text-sm font-bold text-white truncate">
                                      {tie.team1.customName}
                                    </span>
                                  </div>
                                  <span className="font-display text-2xl font-extrabold text-amber-300 tabular-nums shrink-0">
                                    {tie.team1Agg !== null && tie.team2Agg !== null
                                      ? `${tie.team1Agg} - ${tie.team2Agg}`
                                      : 'VS'}
                                  </span>
                                  <div className="flex items-center justify-end gap-2 min-w-0 text-right">
                                    <span className="text-sm font-bold text-white truncate">
                                      {tie.team2.customName}
                                    </span>
                                    <CupClubLogo
                                      logoId={tie.team2.logoId}
                                      color={tie.team2.logoColor}
                                      className="w-7 h-7"
                                    />
                                  </div>
                                </div>

                                {isFinal ? (
                                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3 text-xs">
                                    <div className="font-mono text-slate-300">
                                      Gara Unica · Casa{' '}
                                      <strong className="text-white">{tie.leg1.home.customName}</strong>:{' '}
                                      {tie.leg1.status === 'PENDING'
                                        ? 'Da giocare'
                                        : `${tie.leg1.homeScore} - ${tie.leg1.awayScore}${
                                            tie.leg1.status === 'FORFEIT_HOME' ? ' (0-3 a tavolino)' : ''
                                          }`}
                                    </div>
                                    {tie.leg1.status === 'PENDING' && isMySingleFinalHome && (
                                      <button
                                        type="button"
                                        disabled={isRenameLockActive || isStageExpired}
                                        onClick={() => startPlayingHomeFixture(tie.leg1)}
                                        className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                                      >
                                        {isRenameLockActive ? 'Attendi 24:00' : 'Gioca Finale in Casa'}
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                                    {[tie.leg1, tie.leg2].filter(Boolean).map((leg) => {
                                      if (!leg) return null;
                                      const isMyLeg = isEntryOwnedByMe(leg.home);
                                      return (
                                        <div
                                          key={leg.fixtureId}
                                          className="bg-[#111B27] border border-slate-800 rounded-lg p-2 flex items-center justify-between gap-2"
                                        >
                                          <div className="min-w-0">
                                            <div className="font-mono text-slate-400 truncate">
                                              {leg.leg === 1 ? 'Andata' : 'Ritorno'} (Casa {leg.home.customName})
                                            </div>
                                            <div className="font-mono text-white font-semibold">
                                              {leg.status === 'PENDING'
                                                ? 'Da giocare'
                                                : `${leg.homeScore} - ${leg.awayScore}${
                                                    leg.status === 'FORFEIT_HOME' ? ' (0-3)' : ''
                                                  }`}
                                            </div>
                                          </div>
                                          {leg.status === 'PENDING' && isMyLeg && (
                                            <button
                                              type="button"
                                              disabled={isRenameLockActive || isStageExpired}
                                              onClick={() => startPlayingHomeFixture(leg)}
                                              className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold shrink-0 cursor-pointer"
                                            >
                                              {isRenameLockActive ? 'Attendi 24:00' : 'Gioca'}
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SUBVIEW 2: CUMULATIVE TOURNAMENT POINTS (FOR SINGLE-LEG FINAL HOST SELECTION) */}
          {subView === 'STANDINGS' && (
            <section className="bg-[#111B27] border border-slate-800/90 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Classifica Punti nel Torneo
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    La Finale unica si gioca in casa della finalista con più punti accumulati nei turni eliminatori (a parità di punti: DR, GF, Vittorie, Ordine di iscrizione).
                  </p>
                </div>
                <span className="text-xs font-mono text-amber-300">
                  {standingsData.rows.length} partecipanti
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0D1520] border-b border-slate-800 font-mono text-[11px] uppercase text-slate-400">
                      <th className="py-2.5 pl-4 pr-2">#</th>
                      <th className="py-2.5 px-2.5">Club</th>
                      <th className="py-2.5 px-2">Player</th>
                      <th className="py-2.5 px-2 text-right">Iscr.</th>
                      <th className="py-2.5 px-2 text-right">PG</th>
                      <th className="py-2.5 px-2 text-right">V-N-P</th>
                      <th className="py-2.5 px-2 text-right">GF:GS</th>
                      <th className="py-2.5 px-2 text-right">DR</th>
                      <th className="py-2.5 pl-2 pr-4 text-right text-amber-300">Pti</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                    {standingsData.rows.map((row, idx) => (
                      <tr key={row.entry.squadId} className="hover:bg-slate-800/30">
                        <td className="py-2 pl-4 pr-2 font-bold text-slate-300">{idx + 1}°</td>
                        <td className="py-2 px-2.5 font-sans">
                          <div className="flex items-center gap-2 min-w-0">
                            <CupClubLogo
                              logoId={row.entry.logoId}
                              color={row.entry.logoColor}
                              className="w-6 h-6"
                            />
                            <CountryFlag
                              code={row.entry.flagCode}
                              name={row.entry.customName}
                              className="w-4 h-3 shrink-0"
                            />
                            <span className="font-semibold text-white truncate">
                              {row.entry.customName}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-slate-400 truncate max-w-[120px]">
                          {row.entry.ownerName}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-400">
                          #{row.entry.enrolledOrder}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-200">{row.played}</td>
                        <td className="py-2 px-2 text-right text-slate-300">
                          {row.won}-{row.drawn}-{row.lost}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-300">
                          {row.goalsFor}:{row.goalsAgainst}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-200">
                          {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                        </td>
                        <td className="py-2 pl-2 pr-4 text-right font-bold text-amber-300">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* SUBVIEW 3: ORDERED REGISTRATION LIST (1..40) */}
          {subView === 'ENROLLED' && (
            <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-white">
                  Ordine Ufficiale di Iscrizione ({entries.length}/{selectedTournamentMaxTeams})
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  Ammissione cronologica fino a saturazione ({selectedTournamentMaxTeams} posti)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {[...entries]
                  .sort((a, b) => a.enrolledOrder - b.enrolledOrder)
                  .map((e) => (
                    <div
                      key={e.squadId}
                      className="bg-[#0D1520] border border-slate-800 rounded-lg p-3 flex items-center gap-2.5"
                    >
                      <span className="font-mono text-xs font-bold text-amber-300 w-7 shrink-0">
                        #{e.enrolledOrder}
                      </span>
                      <CupClubLogo logoId={e.logoId} color={e.logoColor} className="w-8 h-8" />
                      <CountryFlag
                        code={e.flagCode}
                        name={e.customName}
                        className="w-4 h-3 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">{e.customName}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {e.ownerName} · Liv.{e.qualifiedLevel}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
