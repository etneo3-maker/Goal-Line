import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ClipboardList,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Terminal,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AdminConsoleModal } from './components/AdminConsoleModal';
import { BettingView } from './components/BettingView';
import { ChampionshipView } from './components/ChampionshipView';
import { CountryFlag } from './components/CountryFlag';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameGuideModal } from './components/GameGuideModal';
import { MatchLogModal } from './components/MatchLogModal';
import { PlayerAccountModal } from './components/PlayerAccountModal';
import { PlayerAuthGate } from './components/PlayerAuthGate';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
const CupQualificationsView = lazy(() =>
  import('./components/CupQualificationsView').then((m) => ({
    default: m.CupQualificationsView,
  }))
);
import {
  NumeratoreBetBonusTile,
  NumeratorePanel,
  NumeratoreRecordBonusTile,
  NumeratoreTile,
} from './components/NumeratorePanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Direction, PitchBoard } from './components/PitchBoard';
import { PodiumTab, PodiumView } from './components/PodiumView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RulesView } from './components/RulesView';
import { SerieARenameModal } from './components/SerieARenameModal';
import { StandingsView } from './components/StandingsView';
import { TeamHistoryView } from './components/TeamHistoryView';
import { getTeamByCode, LEVEL_CONFIG, Team, TeamLevel, TEAMS } from './data/teams';
import {
  auth,
  consumeGoogleRedirectResult,
  getCachedVerifiedAdminStatus,
  getManualSignOut,
  signInAsGuest,
  verifyAdminAccessOnServer,
} from './firebase';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  clearDeviceSnapshotFromIDB,
  ensureDeviceCreatedAt,
  loadAppliedGlobalResetEpoch,
  loadAppliedGlobalResetEpochFromIDB,
  loadDeviceCreatedAtFromIDB,
  loadDeviceSnapshotFromIDB,
  requestDevicePersistentStorage,
  saveAppliedGlobalResetEpoch,
  saveDeviceCupCustomizations,
  saveDeviceCreatedAt,
  saveDeviceSnapshotToIDB,
} from './utils/deviceStorage';
import {
  CUP_CUSTOM_STORAGE_KEY,
  fetchGlobalResetControlFromServer,
  GlobalResetControlState,
  SERIE_A_RENAME_PROMPTED_STORAGE_KEY,
  subscribeToGlobalResetControl,
  wipeAllLocalChampionshipAndCupStorage,
} from './utils/globalReset';
import {
  clearActivePlayerSession,
  loadActivePlayerSession,
  PlayerCounterState,
  RegisteredPlayerSession,
  subscribeToPlayerCounter,
} from './utils/playerAuth';
import {
  advanceToNextSeason,
  applyCompletedFixtureAbilities,
  applyCompletedFixtureBetsAndEffects,
  applySerieACustomTeamNames,
  BetOutcomePick,
  ChampionshipBet,
  ChampionshipFixture,
  ChampionshipPointsAdvantage,
  applyConsecutiveTurnOverride,
  applyLongShotTurnOrderOverride,
  createChampionship,
  createChampionshipTurnSchedule,
  createInitialSeasonState,
  createNumeratoreDeck,
  CupHallRecord,
  CupLeagueTier,
  CupWinnerAward,
  drawRandomNumeratoreValue,
  FIXED_BET_STAKE,
  getActiveCupBonusMap,
  getDefaultRosters,
  getEffectiveLevelsMap,
  getLeaguePointsMap,
  getMatchAbilityQuotas,
  getNewlyPromotedToSerieACodes,
  getRecordFirstPlaceMap,
  getSerieACustomizedCount,
  getTeamActiveBetEffect,
  getTeamDisplayName,
  getTeamPendingBet,
  isValidChampionshipSchedule,
  MatchBetBonusInfo,
  MatchRecordBonusInfo,
  MatchScheduleTurn,
  MAX_BET_STAKE,
  MAX_CHAMPIONSHIP_BONUS_PLAYS,
  MultiSeriesSeasonState,
  normalizeInitialDoubleRound,
  NUMERATORE_TOTAL_TILES,
  reconcileChampionshipTurnSchedule,
  resolveChampionshipPointsAdvantage,
  resolveMatchBetBonusInfo,
  resolveMatchPitchSpecs,
  simulateNumeratoreMatch,
  simulateRoundsChronologically,
} from './utils/championship';
import {
  ACTION_PASSES_COUNT,
  createDefaultAlternatingDirections,
  createMatchSpecialPlan,
  DEFAULT_MATCH_ABILITY_QUOTAS,
  doesSpecialPlanMatchQuotas,
  getLongShotFollowUpMarkers,
  getRemainingSpecialCounts,
  isValidMatchSpecialPlan,
  MatchAbilityQuotas,
  MatchLogEntry,
  reconcileMatchSpecialPlan,
  resolveMatchMovePhysics,
  TurnSpecialMarkers,
} from './utils/matchSpecials';
import {
  playActionRushSound,
  playFierceGrowlSound,
  playGoalSound,
  playKeeperSaveSound,
  playKickSound,
  playLongShotMissileSound,
  playTripleWhistleSound,
  playVolleyStrikeSound,
  playWhistleSound,
  playZeroSound,
  preloadGoalAudio,
  stopAllMatchSounds,
} from './utils/sound';

type AppView =
  | 'PITCH'
  | 'CHAMPIONSHIP'
  | 'STANDINGS'
  | 'PODIUM'
  | 'HISTORY'
  | 'CUPS'
  | 'BETTING'
  | 'RULES';

type MoveEntry = MatchLogEntry;

const STORAGE_KEY = 'goal_line_season_v3';
const MATCH_STORAGE_KEY = 'goal_line_match_v1';
const UPDATED_AT_KEY = 'goal_line_updated_at_v3';

interface PersistedMatchState {
  leftCode: string;
  rightCode: string;
  tiles: NumeratoreTile[];
  cursorPos: number;
  nextDirection: Direction;
  score: { left: number; right: number };
  turnCount: number;
  lastDrawnTileId: number | null;
  history: MoveEntry[];
  activeLeagueLevel: TeamLevel;
  selectedRound: number;
  activeMatchRef: { level: TeamLevel; fixtureId: string } | null;
  muted: boolean;
  turnSchedule?: MatchScheduleTurn[] | null;
  pointsAdvantage?: ChampionshipPointsAdvantage | null;
  recordBonusInfo?: MatchRecordBonusInfo | null;
  betBonusInfo?: MatchBetBonusInfo | null;
  specialPlan?: TurnSpecialMarkers[] | null;
  actionPassesLeft?: number;
}

interface PersistedAppSnapshot {
  updatedAt: number;
  season: MultiSeriesSeasonState;
  match: PersistedMatchState;
}

function isValidSeasonState(parsed: unknown): parsed is MultiSeriesSeasonState {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as Partial<MultiSeriesSeasonState>;
  return Boolean(
    typeof candidate.seasonNumber === 'number' &&
      candidate.seasonNumber >= 1 &&
      candidate.leagues &&
      candidate.leagues[1] &&
      candidate.leagues[2] &&
      candidate.leagues[3] &&
      candidate.leagues[4] &&
      candidate.leagues[5] &&
      candidate.rosters &&
      candidate.careerArchive &&
      typeof candidate.careerArchive === 'object' &&
      !Array.isArray(candidate.careerArchive) &&
      Array.isArray(candidate.archive)
  );
}

function isValidMatchState(parsed: unknown): parsed is PersistedMatchState {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as Partial<PersistedMatchState>;
  return Boolean(
    typeof candidate.leftCode === 'string' &&
      typeof candidate.rightCode === 'string' &&
      Array.isArray(candidate.tiles) &&
      candidate.tiles.length === NUMERATORE_TOTAL_TILES
  );
}

function hasAnyPlayedFixture(state: MultiSeriesSeasonState): boolean {
  const levels: TeamLevel[] = [1, 2, 3, 4, 5];
  return levels.some((lvl) =>
    state.leagues[lvl].fixtures.some((f) => f.played)
  );
}

function rostersMatchDefault(rosters: Record<TeamLevel, string[]>): boolean {
  const defaults = getDefaultRosters();
  const levels: TeamLevel[] = [1, 2, 3, 4, 5];
  return levels.every(
    (lvl) =>
      Array.isArray(rosters[lvl]) &&
      rosters[lvl].length === defaults[lvl].length &&
      rosters[lvl].every((code, idx) => code === defaults[lvl][idx])
  );
}

function loadInitialSeason(): MultiSeriesSeasonState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidSeasonState(parsed)) {
        const normalized = normalizeInitialDoubleRound(parsed);
        if (
          normalized.seasonNumber === 1 &&
          normalized.archive.length === 0 &&
          !hasAnyPlayedFixture(normalized) &&
          !rostersMatchDefault(normalized.rosters)
        ) {
          return createInitialSeasonState(normalized.doubleRound);
        }
        return normalized;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return createInitialSeasonState(true);
}

function loadInitialMatch(): PersistedMatchState | null {
  try {
    const raw = window.localStorage.getItem(MATCH_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidMatchState(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function loadLocalUpdatedAt(): number {
  try {
    const raw = window.localStorage.getItem(UPDATED_AT_KEY);
    const parsed = raw ? Number(raw) : 0;
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    if (
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(MATCH_STORAGE_KEY)
    ) {
      return 1;
    }
  } catch {
    // Ignore storage errors
  }
  return 0;
}

function writeLocalSnapshot(snapshot: PersistedAppSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot.season));
    window.localStorage.setItem(MATCH_STORAGE_KEY, JSON.stringify(snapshot.match));
    window.localStorage.setItem(UPDATED_AT_KEY, String(snapshot.updatedAt));
  } catch {
    // Ignore storage errors
  }
}

function createInitialDeck(): NumeratoreTile[] {
  return createNumeratoreDeck();
}

function formatPos(pos: number): string {
  if (pos === 0) return '0';
  return pos > 0 ? `D${pos}` : `S${Math.abs(pos)}`;
}

export default function App() {
  const { isInstalled, isInIframe } = usePWAInstall();
  const showPreviewReset = isInIframe && !isInstalled;
  const initialMatch = useMemo(() => loadInitialMatch(), []);

  const [view, setView] = useState<AppView>('PITCH');
  const [standingsMode, setStandingsMode] = useState<'LEAGUE' | 'GENERAL'>('LEAGUE');
  const [podiumTab, setPodiumTab] = useState<PodiumTab>('LEAGUES');
  const [selectedHistoryCode, setSelectedHistoryCode] = useState<string>('ITA');
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [showAdminConsoleModal, setShowAdminConsoleModal] = useState<boolean>(false);
  const [showPlayerAccountModal, setShowPlayerAccountModal] = useState<boolean>(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [showSerieARenameModal, setShowSerieARenameModal] = useState<boolean>(false);
  const [serieARenameIsFirstUse, setSerieARenameIsFirstUse] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState<boolean>(() =>
    getCachedVerifiedAdminStatus(auth.currentUser)
  );

  useEffect(() => {
    let cancelled = false;
    if (!authUser || authUser.isAnonymous || !authUser.emailVerified) {
      setIsVerifiedAdmin(false);
      return;
    }
    void verifyAdminAccessOnServer(authUser).then((verified) => {
      if (!cancelled) setIsVerifiedAdmin(verified);
    });
    return () => {
      cancelled = true;
    };
  }, [authUser, authUser?.uid, authUser?.isAnonymous, authUser?.emailVerified]);
  const [activePlayerSession, setActivePlayerSession] =
    useState<RegisteredPlayerSession | null>(() => loadActivePlayerSession());
  const [playerCounterState, setPlayerCounterState] = useState<PlayerCounterState>({
    totalRegistered: 0,
    lastNick: '',
    lastNickKey: '',
    updatedAtMs: null,
  });
  const [registrationReceiptBanner, setRegistrationReceiptBanner] =
    useState<RegisteredPlayerSession | null>(null);
  const [globalControlState, setGlobalControlState] =
    useState<GlobalResetControlState | null>(null);
  const [globalResetRevision, setGlobalResetRevision] = useState<number>(0);
  const [globalResetNotice, setGlobalResetNotice] = useState<string | null>(null);
  const [teamPickerSide, setTeamPickerSide] = useState<'LEFT' | 'RIGHT' | null>(null);
  const [teamPickerQuery, setTeamPickerQuery] = useState<string>('');
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('goal_line_pwa_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });

  const [leftTeam, setLeftTeam] = useState<Team>(() =>
    getTeamByCode(initialMatch?.leftCode ?? 'ITA')
  );
  const [rightTeam, setRightTeam] = useState<Team>(() =>
    getTeamByCode(initialMatch?.rightCode ?? 'ARG')
  );

  const [tiles, setTiles] = useState<NumeratoreTile[]>(
    () => initialMatch?.tiles ?? createInitialDeck()
  );
  const [cursorPos, setCursorPos] = useState<number>(
    () => initialMatch?.cursorPos ?? 0
  );
  const [nextDirection, setNextDirection] = useState<Direction>(
    () => initialMatch?.nextDirection ?? 'RIGHT'
  );
  const [score, setScore] = useState<{ left: number; right: number }>(
    () => initialMatch?.score ?? { left: 0, right: 0 }
  );
  const [turnCount, setTurnCount] = useState<number>(
    () => initialMatch?.turnCount ?? 0
  );
  const [lastDrawnTileId, setLastDrawnTileId] = useState<number | null>(
    () => initialMatch?.lastDrawnTileId ?? null
  );
  const [lastGoalTeam, setLastGoalTeam] = useState<'LEFT' | 'RIGHT' | null>(null);
  const [history, setHistory] = useState<MoveEntry[]>(
    () => initialMatch?.history ?? []
  );
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(() => initialMatch?.muted ?? false);

  // Multi-series Season State (Serie A..Inferiori with persistent rosters)
  const [season, setSeason] = useState<MultiSeriesSeasonState>(() =>
    loadInitialSeason()
  );
  const [activeLeagueLevel, setActiveLeagueLevel] = useState<TeamLevel>(
    () => initialMatch?.activeLeagueLevel ?? 1
  );
  const [selectedRound, setSelectedRound] = useState<number>(
    () => initialMatch?.selectedRound ?? 1
  );
  const [activeMatchRef, setActiveMatchRef] = useState<{
    level: TeamLevel;
    fixtureId: string;
  } | null>(() => initialMatch?.activeMatchRef ?? null);
  const [turnSchedule, setTurnSchedule] = useState<MatchScheduleTurn[] | null>(() => {
    const pa = initialMatch?.pointsAdvantage;
    if (pa) {
      const expected = resolveChampionshipPointsAdvantage(
        pa.homePoints,
        pa.awayPoints
      );
      if (pa.extraPlays !== expected.extraPlays) {
        return null;
      }
    }
    return isValidChampionshipSchedule(initialMatch?.turnSchedule)
      ? initialMatch.turnSchedule
      : null;
  });
  const [pointsAdvantage, setPointsAdvantage] =
    useState<ChampionshipPointsAdvantage | null>(() => {
      const pa = initialMatch?.pointsAdvantage;
      if (!pa) return null;
      const expected = resolveChampionshipPointsAdvantage(
        pa.homePoints,
        pa.awayPoints
      );
      return typeof pa.homeTurns === 'number' &&
        pa.extraPlays === expected.extraPlays
        ? pa
        : expected;
    });
  const [recordBonusInfo, setRecordBonusInfo] =
    useState<MatchRecordBonusInfo | null>(
      () => initialMatch?.recordBonusInfo ?? null
    );
  const [betBonusInfo, setBetBonusInfo] =
    useState<MatchBetBonusInfo | null>(
      () => initialMatch?.betBonusInfo ?? null
    );
  const [specialPlan, setSpecialPlan] = useState<TurnSpecialMarkers[] | null>(() => {
    const dirs = isValidChampionshipSchedule(initialMatch?.turnSchedule)
      ? initialMatch.turnSchedule.map((t) => t.direction)
      : createDefaultAlternatingDirections(NUMERATORE_TOTAL_TILES);
    const initialQuotas = initialMatch?.activeMatchRef
      ? getMatchAbilityQuotas(
          season.teamAbilities,
          initialMatch.leftCode,
          initialMatch.rightCode
        )
      : DEFAULT_MATCH_ABILITY_QUOTAS;
    if (isValidMatchSpecialPlan(initialMatch?.specialPlan, dirs.length)) {
      const initialTurn = initialMatch?.turnCount ?? 0;
      return doesSpecialPlanMatchQuotas(
        initialMatch.specialPlan,
        initialQuotas,
        dirs,
        initialTurn
      )
        ? initialMatch.specialPlan
        : reconcileMatchSpecialPlan(
            initialMatch.specialPlan,
            dirs,
            initialTurn,
            undefined,
            initialQuotas
          );
    }
    return createMatchSpecialPlan(dirs, undefined, initialQuotas);
  });
  const [longShotFollowUp, setLongShotFollowUp] = useState<{
    fromMarkers: TurnSpecialMarkers | null;
  } | null>(null);
  const [actionPassesLeft, setActionPassesLeft] = useState<number>(
    () => initialMatch?.actionPassesLeft ?? 0
  );
  const [isDeviceHydrated, setIsDeviceHydrated] = useState<boolean>(false);
  const [showMatchLogModal, setShowMatchLogModal] = useState<boolean>(false);

  const goalResetTimeoutRef = useRef<number | null>(null);
  const endWhistleTimeoutRef = useRef<number | null>(null);
  const lastSpecialSyncSigRef = useRef<string>('');

  const activeChampionship = season.leagues[activeLeagueLevel];
  const effectiveLevels = useMemo(() => getEffectiveLevelsMap(season), [season]);
  const activeCupBonusMap = useMemo(() => getActiveCupBonusMap(season), [season]);
  const recordHoldersMap = useMemo(() => getRecordFirstPlaceMap(season), [season]);
  const leftBaseLevel = activeMatchRef
    ? effectiveLevels[leftTeam.code] ?? leftTeam.level
    : leftTeam.level;
  const rightBaseLevel = activeMatchRef
    ? effectiveLevels[rightTeam.code] ?? rightTeam.level
    : rightTeam.level;
  const leftCupBonus = activeMatchRef ? activeCupBonusMap[leftTeam.code] ?? null : null;
  const rightCupBonus = activeMatchRef ? activeCupBonusMap[rightTeam.code] ?? null : null;
  const pitchSpecs = useMemo(
    () =>
      resolveMatchPitchSpecs(
        leftBaseLevel,
        rightBaseLevel,
        Boolean(leftCupBonus),
        Boolean(rightCupBonus)
      ),
    [leftBaseLevel, rightBaseLevel, leftCupBonus, rightCupBonus]
  );

  const remainingTiles = useMemo(() => tiles.filter((t) => !t.drawn), [tiles]);
  const totalMatchTurns = turnSchedule
    ? turnSchedule.length
    : NUMERATORE_TOTAL_TILES;
  const remainingDraws = turnSchedule
    ? Math.max(0, turnSchedule.length - turnCount)
    : remainingTiles.length;
  const isMatchOver = turnSchedule
    ? turnCount >= turnSchedule.length && remainingTiles.length === 0
    : remainingTiles.length === 0;
  const currentScheduleTurn =
    turnSchedule && turnCount < turnSchedule.length ? turnSchedule[turnCount] : null;
  const isNextTurnRecordBonus = Boolean(
    !isMatchOver && currentScheduleTurn?.isRecordBonus
  );
  const isNextTurnBetBonus = Boolean(
    !isMatchOver && currentScheduleTurn?.isBetBonus
  );
  const isSerieAMatchOnPitch = activeMatchRef?.level === 1;
  const lastMove = history.length > 0 ? history[0] : null;
  const activeSpecialMarkers = useMemo<TurnSpecialMarkers | null>(() => {
    if (isMatchOver || !specialPlan || turnCount >= specialPlan.length) return null;
    return specialPlan[turnCount] ?? null;
  }, [isMatchOver, specialPlan, turnCount]);
  const activeMatchQuotas = useMemo<MatchAbilityQuotas>(
    () =>
      activeMatchRef
        ? getMatchAbilityQuotas(season.teamAbilities, leftTeam.code, rightTeam.code)
        : DEFAULT_MATCH_ABILITY_QUOTAS,
    [activeMatchRef, leftTeam.code, rightTeam.code, season.teamAbilities]
  );
  const specialCounts = useMemo(
    () => getRemainingSpecialCounts(specialPlan, turnCount),
    [specialPlan, turnCount]
  );

  const recordBonusTiles = useMemo<NumeratoreRecordBonusTile[]>(() => {
    if (!activeMatchRef || !recordBonusInfo) return [];
    const list: NumeratoreRecordBonusTile[] = [];
    if (recordBonusInfo.homeHasRecord) {
      const drawnMove = history.find(
        (m) => m.isRecordBonus && m.direction === 'RIGHT'
      );
      list.push({
        side: 'LEFT',
        teamCode: leftTeam.code,
        drawn: Boolean(drawnMove),
        value: drawnMove ? drawnMove.value : null,
        turn: drawnMove ? drawnMove.turn : null,
        isJustDrawn: Boolean(drawnMove && lastMove && drawnMove.turn === lastMove.turn),
      });
    }
    if (recordBonusInfo.awayHasRecord) {
      const drawnMove = history.find(
        (m) => m.isRecordBonus && m.direction === 'LEFT'
      );
      list.push({
        side: 'RIGHT',
        teamCode: rightTeam.code,
        drawn: Boolean(drawnMove),
        value: drawnMove ? drawnMove.value : null,
        turn: drawnMove ? drawnMove.turn : null,
        isJustDrawn: Boolean(drawnMove && lastMove && drawnMove.turn === lastMove.turn),
      });
    }
    return list;
  }, [activeMatchRef, history, lastMove, leftTeam.code, recordBonusInfo, rightTeam.code]);

  const betBonusTiles = useMemo<NumeratoreBetBonusTile[]>(() => {
    if (!activeMatchRef || !turnSchedule) return [];
    const list: NumeratoreBetBonusTile[] = [];
    turnSchedule.forEach((turn, idx) => {
      if (!turn.isBetBonus) return;
      const turnNumber = idx + 1;
      const drawnMove = history.find((m) => m.turn === turnNumber);
      const side: 'LEFT' | 'RIGHT' = turn.direction === 'RIGHT' ? 'LEFT' : 'RIGHT';
      const attackingTeamCode = side === 'LEFT' ? leftTeam.code : rightTeam.code;
      const sourceTeamCode = turn.betTeamCode ?? attackingTeamCode;
      list.push({
        id: `bet-tile-${turnNumber}`,
        side,
        attackingTeamCode,
        sourceTeamCode,
        mode: turn.betMode ?? 'BONUS',
        drawn: Boolean(drawnMove),
        value: drawnMove ? drawnMove.value : null,
        turn: drawnMove ? drawnMove.turn : null,
        isJustDrawn: Boolean(drawnMove && lastMove && drawnMove.turn === lastMove.turn),
      });
    });
    return list;
  }, [activeMatchRef, history, lastMove, leftTeam.code, rightTeam.code, turnSchedule]);

  const activeFixture = useMemo(() => {
    if (!activeMatchRef) return null;
    const league = season.leagues[activeMatchRef.level];
    return league.fixtures.find((f) => f.id === activeMatchRef.fixtureId) ?? null;
  }, [activeMatchRef, season.leagues]);

  const roundProgress = useMemo(() => {
    if (!activeMatchRef || !activeFixture) return null;
    const roundFixtures = season.leagues[activeMatchRef.level].fixtures.filter(
      (f) => f.round === activeFixture.round
    );
    const currentIdx = roundFixtures.findIndex((f) => f.id === activeFixture.id);
    const nextFixture =
      roundFixtures.find((f, idx) => idx > currentIdx && !f.played) ??
      roundFixtures.find((f) => !f.played && f.id !== activeFixture.id) ??
      null;
    const playedCount = roundFixtures.filter((f) => f.played).length;
    return {
      round: activeFixture.round,
      total: roundFixtures.length,
      playedCount,
      nextFixture,
    };
  }, [activeMatchRef, activeFixture, season.leagues]);

  const currentMatchPayload = useMemo<PersistedMatchState>(
    () => ({
      leftCode: leftTeam.code,
      rightCode: rightTeam.code,
      tiles,
      cursorPos,
      nextDirection,
      score,
      turnCount,
      lastDrawnTileId,
      history,
      activeLeagueLevel,
      selectedRound,
      activeMatchRef,
      muted,
      turnSchedule,
      pointsAdvantage,
      recordBonusInfo,
      betBonusInfo,
      specialPlan,
      actionPassesLeft,
    }),
    [
      leftTeam.code,
      rightTeam.code,
      tiles,
      cursorPos,
      nextDirection,
      score,
      turnCount,
      lastDrawnTileId,
      history,
      activeLeagueLevel,
      selectedRound,
      activeMatchRef,
      muted,
      turnSchedule,
      pointsAdvantage,
      recordBonusInfo,
      betBonusInfo,
      specialPlan,
      actionPassesLeft,
    ]
  );

  const updatedAtRef = useRef<number>(loadLocalUpdatedAt());
  const didMountRef = useRef<boolean>(false);
  const skipNextMutationStampRef = useRef<boolean>(false);
  const userMutatedRef = useRef<boolean>(false);
  const pendingResetDeleteRef = useRef<boolean>(false);
  const lastFlushedAtRef = useRef<number>(-1);
  const saveTimerRef = useRef<number | null>(null);
  const latestSnapshotRef = useRef<PersistedAppSnapshot>({
    updatedAt: updatedAtRef.current,
    season,
    match: currentMatchPayload,
  });
  const hadPreExistingLocalStorageRef = useRef<boolean>((() => {
    try {
      return Boolean(
        window.localStorage.getItem(STORAGE_KEY) ||
          window.localStorage.getItem(MATCH_STORAGE_KEY) ||
          window.localStorage.getItem(CUP_CUSTOM_STORAGE_KEY) ||
          window.localStorage.getItem('goal_line_player_identity_v1')
      );
    } catch {
      return false;
    }
  })());
  const appliedGlobalEpochRef = useRef<number>(loadAppliedGlobalResetEpoch());
  const deviceCreatedAtRef = useRef<number>(0);
  const hadPreExistingDataRef = useRef<boolean>(hadPreExistingLocalStorageRef.current);
  const guestAuthInitAttemptedRef = useRef<boolean>(false);

  // Hydrate from this device's IndexedDB backup on startup if newer than localStorage
  useEffect(() => {
    let cancelled = false;
    void requestDevicePersistentStorage();
    void (async () => {
      try {
        const [deviceState, idbAppliedEpoch, idbCreatedAt] = await Promise.all([
          loadDeviceSnapshotFromIDB<PersistedAppSnapshot>(),
          loadAppliedGlobalResetEpochFromIDB(),
          loadDeviceCreatedAtFromIDB(),
        ]);
        if (cancelled) return;

        const mergedEpoch = Math.max(appliedGlobalEpochRef.current, idbAppliedEpoch);
        appliedGlobalEpochRef.current = mergedEpoch;
        if (mergedEpoch > 0) {
          saveAppliedGlobalResetEpoch(mergedEpoch);
        }

        const hadPreExisting = hadPreExistingLocalStorageRef.current || Boolean(deviceState);
        hadPreExistingDataRef.current = hadPreExisting;
        const resolvedCreatedAt =
          idbCreatedAt > 0 ? idbCreatedAt : ensureDeviceCreatedAt(hadPreExisting);
        deviceCreatedAtRef.current = resolvedCreatedAt;
        if (resolvedCreatedAt > 0) {
          saveDeviceCreatedAt(resolvedCreatedAt);
        }

        if (userMutatedRef.current) return;

        if (
          deviceState &&
          typeof deviceState.updatedAt === 'number' &&
          Number.isFinite(deviceState.updatedAt) &&
          deviceState.updatedAt > updatedAtRef.current &&
          isValidSeasonState(deviceState.season)
        ) {
          const normalizedSeason = normalizeInitialDoubleRound(deviceState.season);
          const validMatch = isValidMatchState(deviceState.match)
            ? deviceState.match
            : latestSnapshotRef.current.match;
          const hydratedSnapshot: PersistedAppSnapshot = {
            updatedAt: deviceState.updatedAt,
            season: normalizedSeason,
            match: validMatch,
          };
          updatedAtRef.current = deviceState.updatedAt;
          lastFlushedAtRef.current = deviceState.updatedAt;
          skipNextMutationStampRef.current = true;
          latestSnapshotRef.current = hydratedSnapshot;
          writeLocalSnapshot(hydratedSnapshot);

          setSeason(normalizedSeason);
          if (isValidMatchState(deviceState.match)) {
            const m = deviceState.match;
            setLeftTeam(getTeamByCode(m.leftCode));
            setRightTeam(getTeamByCode(m.rightCode));
            setTiles(m.tiles);
            setCursorPos(m.cursorPos);
            setNextDirection(m.nextDirection);
            setScore(m.score);
            setTurnCount(m.turnCount);
            setLastDrawnTileId(m.lastDrawnTileId);
            setLastGoalTeam(null);
            setHistory(m.history);
            setActiveLeagueLevel(m.activeLeagueLevel);
            setSelectedRound(m.selectedRound);
            setActiveMatchRef(m.activeMatchRef);
            setMuted(m.muted);
            const hydratedPa = m.pointsAdvantage
              ? resolveChampionshipPointsAdvantage(
                  m.pointsAdvantage.homePoints,
                  m.pointsAdvantage.awayPoints
                )
              : null;
            const isPaMatchingRules = Boolean(
              m.pointsAdvantage &&
                hydratedPa &&
                typeof m.pointsAdvantage.homeTurns === 'number' &&
                m.pointsAdvantage.extraPlays === hydratedPa.extraPlays
            );
            const hydratedSchedule =
              (!m.pointsAdvantage || isPaMatchingRules) &&
                isValidChampionshipSchedule(m.turnSchedule)
                ? m.turnSchedule
                : null;
            setTurnSchedule(hydratedSchedule);
            setPointsAdvantage(
              m.pointsAdvantage
                ? isPaMatchingRules
                  ? m.pointsAdvantage
                  : hydratedPa
                : null
            );
            setRecordBonusInfo(m.recordBonusInfo ?? null);
            setBetBonusInfo(m.betBonusInfo ?? null);
            const hydratedDirs = hydratedSchedule
              ? hydratedSchedule.map((t) => t.direction)
              : createDefaultAlternatingDirections(NUMERATORE_TOTAL_TILES);
            const hydratedTurn = m.turnCount ?? 0;
            const hydratedQuotas = m.activeMatchRef
              ? getMatchAbilityQuotas(
                  normalizedSeason.teamAbilities,
                  m.leftCode,
                  m.rightCode
                )
              : DEFAULT_MATCH_ABILITY_QUOTAS;
            setSpecialPlan(
              isValidMatchSpecialPlan(m.specialPlan, hydratedDirs.length)
                ? doesSpecialPlanMatchQuotas(
                    m.specialPlan,
                    hydratedQuotas,
                    hydratedDirs,
                    hydratedTurn
                  )
                  ? m.specialPlan
                  : reconcileMatchSpecialPlan(
                      m.specialPlan,
                      hydratedDirs,
                      hydratedTurn,
                      undefined,
                      hydratedQuotas
                    )
                : createMatchSpecialPlan(hydratedDirs, undefined, hydratedQuotas)
            );
            setActionPassesLeft(m.actionPassesLeft ?? 0);
          }
        } else if (!deviceState && updatedAtRef.current > 0) {
          void saveDeviceSnapshotToIDB(latestSnapshotRef.current);
          lastFlushedAtRef.current = latestSnapshotRef.current.updatedAt;
        }
      } catch {
        // localStorage remains active as synchronous device fallback
      } finally {
        if (!cancelled) {
          setIsDeviceHydrated(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-open Serie A rename modal at first use (Season 1) or when newly promoted teams reach Serie A (Season 2+)
  useEffect(() => {
    if (
      !isDeviceHydrated ||
      !activePlayerSession ||
      showAdminConsoleModal ||
      showResetModal ||
      showGuideModal
    ) {
      return;
    }
    let promptedSeason = 0;
    try {
      const raw = window.localStorage.getItem(SERIE_A_RENAME_PROMPTED_STORAGE_KEY);
      const parsed = raw ? Number(raw) : 0;
      if (Number.isFinite(parsed) && parsed > 0) {
        promptedSeason = Math.floor(parsed);
      }
    } catch {
      promptedSeason = 0;
    }

    if (promptedSeason >= season.seasonNumber) return;

    const serieAHasPlayed = season.leagues[1].fixtures.some((f) => f.played);
    if (season.seasonNumber === 1) {
      if (!hasAnyPlayedFixture(season) && Object.keys(season.customTeamNames ?? {}).length === 0) {
        setSerieARenameIsFirstUse(true);
        setShowSerieARenameModal(true);
      } else {
        try {
          window.localStorage.setItem(SERIE_A_RENAME_PROMPTED_STORAGE_KEY, '1');
        } catch {
          // Ignore storage errors
        }
      }
      return;
    }

    const newlyPromoted = getNewlyPromotedToSerieACodes(season);
    if (!serieAHasPlayed && newlyPromoted.length > 0) {
      setSerieARenameIsFirstUse(false);
      setShowSerieARenameModal(true);
    } else {
      try {
        window.localStorage.setItem(
          SERIE_A_RENAME_PROMPTED_STORAGE_KEY,
          String(season.seasonNumber)
        );
      } catch {
        // Ignore storage errors
      }
    }
  }, [
    isDeviceHydrated,
    activePlayerSession,
    season,
    showAdminConsoleModal,
    showResetModal,
    showGuideModal,
  ]);

  // Keep Firebase Auth state synced across the app so every installed device listens for Console global resets
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
    });
    void consumeGoogleRedirectResult()
      .then((redirectUser) => {
        if (redirectUser) {
          setAuthUser(redirectUser);
          setAuthReady(true);
        }
      })
      .catch(() => {
        // Redirect errors are handled inside Auth modals
      });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || authUser || getManualSignOut()) {
      return;
    }

    const tryGuestSignIn = () => {
      if (getManualSignOut() || auth.currentUser) return;
      if (guestAuthInitAttemptedRef.current) return;
      guestAuthInitAttemptedRef.current = true;
      void signInAsGuest().catch(() => {
        // Allow retry when the device regains connectivity or resumes
        guestAuthInitAttemptedRef.current = false;
      });
    };

    tryGuestSignIn();

    const handleResumeOrOnline = () => {
      if (document.visibilityState === 'hidden') return;
      tryGuestSignIn();
    };

    window.addEventListener('online', handleResumeOrOnline);
    document.addEventListener('visibilitychange', handleResumeOrOnline);
    return () => {
      window.removeEventListener('online', handleResumeOrOnline);
      document.removeEventListener('visibilitychange', handleResumeOrOnline);
    };
  }, [authReady, authUser]);

  useEffect(() => {
    if (!authReady || !authUser) {
      return;
    }

    const unsub = subscribeToGlobalResetControl(
      (state) => {
        setGlobalControlState(state);
      },
      () => {
        // Ignore transient offline errors on background global reset listener
      }
    );

    const unsubCounter = subscribeToPlayerCounter(
      (counter) => {
        setPlayerCounterState(counter);
      },
      () => {
        // Ignore transient offline errors on background counter listener
      }
    );

    const checkServerNow = () => {
      if (document.visibilityState === 'hidden') return;
      void fetchGlobalResetControlFromServer().then((serverState) => {
        if (serverState) {
          setGlobalControlState((prev) =>
            !prev || serverState.resetEpoch > prev.resetEpoch ? serverState : prev
          );
        }
      });
    };

    checkServerNow();
    window.addEventListener('online', checkServerNow);
    window.addEventListener('focus', checkServerNow);
    document.addEventListener('visibilitychange', checkServerNow);

    return () => {
      unsub();
      unsubCounter();
      window.removeEventListener('online', checkServerNow);
      window.removeEventListener('focus', checkServerNow);
      document.removeEventListener('visibilitychange', checkServerNow);
    };
  }, [authReady, authUser]);

  // Ensure any active fixture from an ongoing championship (loaded from an earlier save
  // or waiting at turn 0 after standings/records changed) gets the championship bonuses
  useEffect(() => {
    if (!isDeviceHydrated) return;
    if (!activeMatchRef || !activeFixture || activeFixture.played) return;
    if (isMatchOver || longShotFollowUp) return;

    const league = season.leagues[activeMatchRef.level];
    const pointsMap = getLeaguePointsMap(league, activeFixture.id);
    const homePoints = pointsMap[activeFixture.homeCode] ?? 0;
    const awayPoints = pointsMap[activeFixture.awayCode] ?? 0;
    const adv = resolveChampionshipPointsAdvantage(homePoints, awayPoints);

    const homeRecordTitles = recordHoldersMap[activeFixture.homeCode] ?? [];
    const awayRecordTitles = recordHoldersMap[activeFixture.awayCode] ?? [];
    const nextRecordInfo: MatchRecordBonusInfo = {
      homeHasRecord: homeRecordTitles.length > 0,
      awayHasRecord: awayRecordTitles.length > 0,
      homeRecordTitles,
      awayRecordTitles,
    };
    const nextBetInfo = resolveMatchBetBonusInfo(
      season,
      activeFixture.homeCode,
      activeFixture.awayCode
    );

    const fixtureQuotas = getMatchAbilityQuotas(
      season.teamAbilities,
      activeFixture.homeCode,
      activeFixture.awayCode
    );
    const currentDirs = turnSchedule ? turnSchedule.map((s) => s.direction) : [];
    const specialPlanMatchesFixture =
      turnSchedule !== null &&
      doesSpecialPlanMatchQuotas(
        specialPlan,
        fixtureQuotas,
        currentDirs,
        turnCount
      );

    const needsScheduleOrMetaSync =
      (turnCount === 0 &&
        (!turnSchedule ||
          !pointsAdvantage ||
          !recordBonusInfo ||
          !betBonusInfo ||
          pointsAdvantage.homePoints !== homePoints ||
          pointsAdvantage.awayPoints !== awayPoints ||
          pointsAdvantage.extraPlays !== adv.extraPlays ||
          recordBonusInfo.homeHasRecord !== nextRecordInfo.homeHasRecord ||
          recordBonusInfo.awayHasRecord !== nextRecordInfo.awayHasRecord ||
          betBonusInfo.homeRedDraws !== nextBetInfo.homeRedDraws ||
          betBonusInfo.awayRedDraws !== nextBetInfo.awayRedDraws)) ||
      (turnCount > 0 &&
        (!turnSchedule ||
          !pointsAdvantage ||
          !recordBonusInfo ||
          recordBonusInfo.homeHasRecord !== nextRecordInfo.homeHasRecord ||
          recordBonusInfo.awayHasRecord !== nextRecordInfo.awayHasRecord ||
          pointsAdvantage.extraPlays !== adv.extraPlays ||
          pointsAdvantage.extraPlays > MAX_CHAMPIONSHIP_BONUS_PLAYS));

    if (!needsScheduleOrMetaSync && specialPlanMatchesFixture) {
      return;
    }

    const syncSig = `champ:${activeMatchRef.fixtureId}:${turnCount}:${currentDirs.length}:${JSON.stringify(fixtureQuotas)}`;
    if (!needsScheduleOrMetaSync && !specialPlanMatchesFixture && lastSpecialSyncSigRef.current === syncSig) {
      return;
    }

    const playedTurns: MatchScheduleTurn[] = Array.from(
      { length: turnCount },
      (_, idx) => {
        const fromHistory = history[turnCount - 1 - idx];
        if (fromHistory) {
          return {
            direction: fromHistory.direction,
            isBonus: Boolean(fromHistory.isBonus),
            isRecordBonus: Boolean(fromHistory.isRecordBonus),
            isBetBonus: Boolean(fromHistory.isBetBonus),
            betMode: fromHistory.betMode,
            betTeamCode: fromHistory.betTeamCode,
          };
        }
        return {
          direction: idx % 2 === 0 ? 'RIGHT' : 'LEFT',
          isBonus: false,
          isRecordBonus: false,
          isBetBonus: false,
        };
      }
    );
    const schedule = reconcileChampionshipTurnSchedule(
      homePoints,
      awayPoints,
      playedTurns,
      nextDirection,
      nextRecordInfo,
      nextBetInfo
    );
    lastSpecialSyncSigRef.current = `champ:${activeMatchRef.fixtureId}:${turnCount}:${schedule.length}:${JSON.stringify(fixtureQuotas)}`;

    setPointsAdvantage(adv);
    setRecordBonusInfo(nextRecordInfo);
    setBetBonusInfo(nextBetInfo);
    setTurnSchedule(schedule);
    setSpecialPlan(
      reconcileMatchSpecialPlan(
        specialPlan,
        schedule.map((s) => s.direction),
        turnCount,
        undefined,
        fixtureQuotas
      )
    );
    if (schedule[turnCount]) {
      setNextDirection(schedule[turnCount].direction);
    }
  }, [
    activeFixture,
    activeMatchRef,
    betBonusInfo,
    history,
    isDeviceHydrated,
    isMatchOver,
    longShotFollowUp,
    nextDirection,
    pointsAdvantage,
    recordBonusInfo,
    recordHoldersMap,
    season,
    specialPlan,
    turnCount,
    turnSchedule,
  ]);

  useEffect(() => {
    if (!isDeviceHydrated || activeMatchRef || isMatchOver || longShotFollowUp) return;
    const dirs = createDefaultAlternatingDirections(NUMERATORE_TOTAL_TILES);
    for (let idx = 0; idx < turnCount && idx < dirs.length; idx++) {
      const fromHistory = history[turnCount - 1 - idx];
      if (fromHistory) {
        dirs[idx] = fromHistory.direction;
      }
    }
    const oppositeNext: Direction = nextDirection === 'RIGHT' ? 'LEFT' : 'RIGHT';
    const overrideCount = Math.max(0, actionPassesLeft);
    for (let k = 0; k < overrideCount && turnCount + k < dirs.length; k++) {
      dirs[turnCount + k] = nextDirection;
    }
    for (let j = turnCount + overrideCount; j < dirs.length; j++) {
      const offset = j - (turnCount + overrideCount);
      if (overrideCount > 0) {
        dirs[j] = offset % 2 === 0 ? oppositeNext : nextDirection;
      } else {
        dirs[j] = offset % 2 === 0 ? nextDirection : oppositeNext;
      }
    }
    if (
      !doesSpecialPlanMatchQuotas(
        specialPlan,
        DEFAULT_MATCH_ABILITY_QUOTAS,
        dirs,
        turnCount
      )
    ) {
      const syncSig = `friendly:${turnCount}:${actionPassesLeft}:${nextDirection}`;
      if (lastSpecialSyncSigRef.current === syncSig) return;
      lastSpecialSyncSigRef.current = syncSig;
      setSpecialPlan(
        specialPlan && specialPlan.length === NUMERATORE_TOTAL_TILES
          ? reconcileMatchSpecialPlan(
              specialPlan,
              dirs,
              turnCount,
              undefined,
              DEFAULT_MATCH_ABILITY_QUOTAS
            )
          : createMatchSpecialPlan(dirs, undefined, DEFAULT_MATCH_ABILITY_QUOTAS)
      );
    }
  }, [
    actionPassesLeft,
    activeMatchRef,
    history,
    isDeviceHydrated,
    isMatchOver,
    longShotFollowUp,
    nextDirection,
    specialPlan,
    turnCount,
  ]);

  // Persist season & active match exclusively on this player's device (localStorage + IndexedDB)
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      latestSnapshotRef.current = {
        updatedAt: updatedAtRef.current,
        season,
        match: currentMatchPayload,
      };
      return;
    }

    if (skipNextMutationStampRef.current) {
      skipNextMutationStampRef.current = false;
      latestSnapshotRef.current = {
        updatedAt: updatedAtRef.current,
        season,
        match: currentMatchPayload,
      };
      return;
    }

    userMutatedRef.current = true;
    pendingResetDeleteRef.current = false;
    const nextUpdatedAt = Math.max(Date.now(), updatedAtRef.current + 1);
    updatedAtRef.current = nextUpdatedAt;

    const snapshot: PersistedAppSnapshot = {
      updatedAt: nextUpdatedAt,
      season,
      match: currentMatchPayload,
    };
    latestSnapshotRef.current = snapshot;
    writeLocalSnapshot(snapshot);

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      if (pendingResetDeleteRef.current) return;
      lastFlushedAtRef.current = snapshot.updatedAt;
      void saveDeviceSnapshotToIDB(snapshot);
    }, 250);
  }, [season, currentMatchPayload]);

  // Guaranteed device flush when app closes / enters background
  useEffect(() => {
    const flushImmediately = () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      if (pendingResetDeleteRef.current) {
        if (lastFlushedAtRef.current !== 0) {
          lastFlushedAtRef.current = 0;
          void clearDeviceSnapshotFromIDB();
        }
        return;
      }

      const snapshot = latestSnapshotRef.current;
      if (snapshot.updatedAt > 0) {
        writeLocalSnapshot(snapshot);
        if (lastFlushedAtRef.current !== snapshot.updatedAt) {
          lastFlushedAtRef.current = snapshot.updatedAt;
          void saveDeviceSnapshotToIDB(snapshot);
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushImmediately();
      }
    };

    window.addEventListener('pagehide', flushImmediately);
    window.addEventListener('beforeunload', flushImmediately);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      flushImmediately();
      window.removeEventListener('pagehide', flushImmediately);
      window.removeEventListener('beforeunload', flushImmediately);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const clearGoalTimer = useCallback(() => {
    if (goalResetTimeoutRef.current !== null) {
      window.clearTimeout(goalResetTimeoutRef.current);
      goalResetTimeoutRef.current = null;
    }
    if (endWhistleTimeoutRef.current !== null) {
      window.clearTimeout(endWhistleTimeoutRef.current);
      endWhistleTimeoutRef.current = null;
    }
  }, []);

  const resetMatch = useCallback(
    (
      playStartWhistle = false,
      pointsContext: { homePoints: number; awayPoints: number } | null = null,
      recordContext: MatchRecordBonusInfo | null = null,
      betContext: MatchBetBonusInfo | null = null,
      abilityQuotas: MatchAbilityQuotas = DEFAULT_MATCH_ABILITY_QUOTAS
    ) => {
      clearGoalTimer();
      stopAllMatchSounds();
      lastSpecialSyncSigRef.current = '';
      setAutoPlay(false);
      setLongShotFollowUp(null);
      setActionPassesLeft(0);
      setTiles(createInitialDeck());
      setCursorPos(0);
      setScore({ left: 0, right: 0 });
      setTurnCount(0);
      setLastDrawnTileId(null);
      setLastGoalTeam(null);
      setHistory([]);
      if (pointsContext) {
        const adv = resolveChampionshipPointsAdvantage(
          pointsContext.homePoints,
          pointsContext.awayPoints
        );
        const recCtx: MatchRecordBonusInfo = recordContext ?? {
          homeHasRecord: false,
          awayHasRecord: false,
          homeRecordTitles: [],
          awayRecordTitles: [],
        };
        const betCtx: MatchBetBonusInfo = betContext ?? {
          homeRedDraws: 0,
          awayRedDraws: 0,
          homeBonusStake: 0,
          homePenaltyFromAwayStake: 0,
          awayBonusStake: 0,
          awayPenaltyFromHomeStake: 0,
          activeEffects: [],
        };
        const schedule = createChampionshipTurnSchedule(
          pointsContext.homePoints,
          pointsContext.awayPoints,
          recCtx,
          betCtx
        );
        setPointsAdvantage(adv);
        setRecordBonusInfo(recCtx);
        setBetBonusInfo(betCtx);
        setTurnSchedule(schedule);
        setSpecialPlan(
          createMatchSpecialPlan(
            schedule.map((s) => s.direction),
            undefined,
            abilityQuotas
          )
        );
        setNextDirection(schedule[0]?.direction ?? 'RIGHT');
      } else {
        setPointsAdvantage(null);
        setRecordBonusInfo(null);
        setBetBonusInfo(null);
        setTurnSchedule(null);
        setSpecialPlan(
          createMatchSpecialPlan(
            createDefaultAlternatingDirections(NUMERATORE_TOTAL_TILES),
            undefined,
            abilityQuotas
          )
        );
        setNextDirection('RIGHT');
      }
      if (playStartWhistle) {
        playWhistleSound(muted);
      }
    },
    [clearGoalTimer, muted]
  );

  const executeDrawNumber = useCallback(
    (followUpFromMarkers: TurnSpecialMarkers | null = null) => {
      if (isMatchOver) return;

      const scheduledTurn =
        turnSchedule && turnCount < turnSchedule.length
          ? turnSchedule[turnCount]
          : null;
      const isBonusTurn = Boolean(scheduledTurn?.isBonus);
      const isRecordBonusTurn = Boolean(scheduledTurn?.isRecordBonus);
      const isBetBonusTurn = Boolean(scheduledTurn?.isBetBonus);

      if (
        !isRecordBonusTurn &&
        !isBetBonusTurn &&
        !followUpFromMarkers &&
        remainingTiles.length === 0
      ) {
        return;
      }

      let startPos = cursorPos;
      if (lastGoalTeam !== null) {
        clearGoalTimer();
        setLastGoalTeam(null);
        startPos = 0;
      }

      const nextTurn = turnCount + 1;
      const currentDir = scheduledTurn ? scheduledTurn.direction : nextDirection;

      let drawnValue = 0;
      let chosenTileId: number | null = null;
      if (isRecordBonusTurn || isBetBonusTurn || remainingTiles.length === 0) {
        drawnValue = drawRandomNumeratoreValue();
      } else {
        const randomIndex = Math.floor(Math.random() * remainingTiles.length);
        const chosenTile = remainingTiles[randomIndex];
        drawnValue = chosenTile.value;
        chosenTileId = chosenTile.id;
      }

      const rawMarkers =
        specialPlan && turnCount < specialPlan.length
          ? specialPlan[turnCount]
          : null;
      const activeMarkers = followUpFromMarkers
        ? getLongShotFollowUpMarkers(followUpFromMarkers, rawMarkers)
        : rawMarkers;

      const isInsideAction = actionPassesLeft > 0;
      const physics = resolveMatchMovePhysics({
        startPos,
        drawnValue,
        direction: currentDir,
        leftDefLimit: pitchSpecs.homeDefLimit,
        rightDefLimit: pitchSpecs.awayDefLimit,
        markers: activeMarkers,
        suppressActionTrigger: isInsideAction,
      });
      const goalBy = physics.goalBy;
      const visualTarget = physics.visualTarget;

      const finalLeftScore = score.left + (goalBy === 'LEFT' ? 1 : 0);
      const finalRightScore = score.right + (goalBy === 'RIGHT' ? 1 : 0);

      if (chosenTileId !== null) {
        const targetId = chosenTileId;
        setTiles((prev) =>
          prev.map((t) =>
            t.id === targetId ? { ...t, drawn: true, drawnAtTurn: nextTurn } : t
          )
        );
        setLastDrawnTileId(targetId);
      } else {
        setLastDrawnTileId(null);
      }
      setTurnCount(nextTurn);
      setCursorPos(visualTarget);

      const wasLastTile = turnSchedule
        ? nextTurn >= turnSchedule.length
        : remainingTiles.length <= (chosenTileId !== null ? 1 : 0);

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
          const oppositeDir: Direction = currentDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
          if (physics.longShotTriggered && !wasLastTile) {
            if (turnSchedule) {
              const updatedSchedule = applyConsecutiveTurnOverride(
                turnSchedule,
                nextTurn,
                currentDir,
                1
              );
              setTurnSchedule(updatedSchedule);
              const updatedDirs = updatedSchedule.map((s) => s.direction);
              const reconciled = reconcileMatchSpecialPlan(
                specialPlan,
                updatedDirs,
                nextTurn,
                undefined,
                activeMatchQuotas
              );
              if (nextTurn < reconciled.length) {
                reconciled[nextTurn] = getLongShotFollowUpMarkers(
                  activeMarkers,
                  reconciled[nextTurn]
                );
              }
              setSpecialPlan(reconciled);
            } else {
              const totalLen = specialPlan?.length ?? NUMERATORE_TOTAL_TILES;
              const updatedDirs = createDefaultAlternatingDirections(totalLen);
              if (nextTurn < totalLen) {
                updatedDirs[nextTurn] = currentDir;
              }
              for (let j = nextTurn + 1; j < totalLen; j++) {
                updatedDirs[j] =
                  (j - (nextTurn + 1)) % 2 === 0 ? oppositeDir : currentDir;
              }
              const reconciled = reconcileMatchSpecialPlan(
                specialPlan,
                updatedDirs,
                nextTurn,
                undefined,
                activeMatchQuotas
              );
              if (nextTurn < reconciled.length) {
                reconciled[nextTurn] = getLongShotFollowUpMarkers(
                  activeMarkers,
                  reconciled[nextTurn]
                );
              }
              setSpecialPlan(reconciled);
            }
            setNextDirection(currentDir);
            setLongShotFollowUp({ fromMarkers: activeMarkers ?? null });
          } else if (!wasLastTile) {
            if (turnSchedule) {
              const updatedSchedule = applyConsecutiveTurnOverride(
                turnSchedule,
                nextTurn,
                currentDir,
                0
              );
              setTurnSchedule(updatedSchedule);
              const updatedDirs = updatedSchedule.map((s) => s.direction);
              setSpecialPlan(
                reconcileMatchSpecialPlan(
                  specialPlan,
                  updatedDirs,
                  nextTurn,
                  undefined,
                  activeMatchQuotas
                )
              );
              setNextDirection(updatedSchedule[nextTurn]?.direction ?? oppositeDir);
            } else {
              const totalLen = specialPlan?.length ?? NUMERATORE_TOTAL_TILES;
              const updatedDirs = createDefaultAlternatingDirections(totalLen);
              for (let j = nextTurn; j < totalLen; j++) {
                updatedDirs[j] =
                  (j - nextTurn) % 2 === 0 ? oppositeDir : currentDir;
              }
              setSpecialPlan(
                reconcileMatchSpecialPlan(
                  specialPlan,
                  updatedDirs,
                  nextTurn,
                  undefined,
                  activeMatchQuotas
                )
              );
              setNextDirection(oppositeDir);
            }
          } else {
            setNextDirection(oppositeDir);
          }
        } else {
          const remainingAction = Math.max(0, actionPassesLeft - 1);
          setActionPassesLeft(remainingAction);
          const upcomingDirection: Direction =
            turnSchedule && nextTurn < turnSchedule.length
              ? turnSchedule[nextTurn].direction
              : remainingAction > 0
              ? currentDir
              : currentDir === 'RIGHT'
              ? 'LEFT'
              : 'RIGHT';
          setNextDirection(upcomingDirection);
        }
      } else if (physics.longShotTriggered && !wasLastTile) {
        const oppositeDir: Direction = currentDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
        if (turnSchedule) {
          const updatedSchedule = applyLongShotTurnOrderOverride(
            turnSchedule,
            nextTurn,
            currentDir
          );
          setTurnSchedule(updatedSchedule);
          const updatedDirs = updatedSchedule.map((s) => s.direction);
          const reconciled = reconcileMatchSpecialPlan(
            specialPlan,
            updatedDirs,
            nextTurn,
            undefined,
            activeMatchQuotas
          );
          if (nextTurn < reconciled.length) {
            reconciled[nextTurn] = getLongShotFollowUpMarkers(
              activeMarkers,
              reconciled[nextTurn]
            );
          }
          setSpecialPlan(reconciled);
        } else {
          const totalLen = specialPlan?.length ?? NUMERATORE_TOTAL_TILES;
          const updatedDirs = createDefaultAlternatingDirections(totalLen);
          if (nextTurn < totalLen) {
            updatedDirs[nextTurn] = currentDir;
          }
          for (let j = nextTurn + 1; j < totalLen; j++) {
            updatedDirs[j] =
              (j - (nextTurn + 1)) % 2 === 0 ? oppositeDir : currentDir;
          }
          const reconciled = reconcileMatchSpecialPlan(
            specialPlan,
            updatedDirs,
            nextTurn,
            undefined,
            activeMatchQuotas
          );
          if (nextTurn < reconciled.length) {
            reconciled[nextTurn] = getLongShotFollowUpMarkers(
              activeMarkers,
              reconciled[nextTurn]
            );
          }
          setSpecialPlan(reconciled);
        }
        setNextDirection(currentDir);
        setLongShotFollowUp({ fromMarkers: activeMarkers ?? null });
      } else if (physics.actionTriggered && !wasLastTile) {
        const oppositeDir: Direction = currentDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
        const actionDir: Direction = physics.actionDirection ?? oppositeDir;
        const afterActionOppositeDir: Direction =
          actionDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
        const totalLen = turnSchedule
          ? turnSchedule.length
          : specialPlan?.length ?? NUMERATORE_TOTAL_TILES;
        const grant = Math.min(ACTION_PASSES_COUNT, Math.max(0, totalLen - nextTurn));
        setActionPassesLeft(grant);
        if (turnSchedule) {
          const updatedSchedule = applyConsecutiveTurnOverride(
            turnSchedule,
            nextTurn,
            actionDir,
            grant
          );
          setTurnSchedule(updatedSchedule);
          const updatedDirs = updatedSchedule.map((s) => s.direction);
          setSpecialPlan(
            reconcileMatchSpecialPlan(
              specialPlan,
              updatedDirs,
              nextTurn,
              undefined,
              activeMatchQuotas
            )
          );
          setNextDirection(
            updatedSchedule[nextTurn]?.direction ?? (grant > 0 ? actionDir : oppositeDir)
          );
        } else {
          const updatedDirs = createDefaultAlternatingDirections(totalLen);
          for (let k = 0; k < grant && nextTurn + k < totalLen; k++) {
            updatedDirs[nextTurn + k] = actionDir;
          }
          for (let j = nextTurn + grant; j < totalLen; j++) {
            updatedDirs[j] =
              (j - (nextTurn + grant)) % 2 === 0 ? afterActionOppositeDir : actionDir;
          }
          setSpecialPlan(
            reconcileMatchSpecialPlan(
              specialPlan,
              updatedDirs,
              nextTurn,
              undefined,
              activeMatchQuotas
            )
          );
          setNextDirection(grant > 0 ? actionDir : oppositeDir);
        }
      } else {
        const upcomingDirection: Direction =
          turnSchedule && nextTurn < turnSchedule.length
            ? turnSchedule[nextTurn].direction
            : currentDir === 'RIGHT'
            ? 'LEFT'
            : 'RIGHT';
        setNextDirection(upcomingDirection);
      }

      setHistory((prev) => [
        {
          turn: nextTurn,
          value: drawnValue,
          effectiveValue: physics.effectiveValue,
          direction: currentDir,
          from: startPos,
          to: visualTarget,
          goalBy,
          isBonus: isBonusTurn,
          isRecordBonus: isRecordBonusTurn,
          isBetBonus: isBetBonusTurn,
          betMode: scheduledTurn?.betMode,
          betTeamCode: scheduledTurn?.betTeamCode,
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
        ...prev,
      ]);

      if (goalBy) {
        setScore({ left: finalLeftScore, right: finalRightScore });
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
          if (wasLastTile) {
            playTripleWhistleSound(muted);
          }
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
        } else if (drawnValue === 0) {
          playZeroSound(muted);
        } else {
          playKickSound(muted);
        }
        if (wasLastTile) {
          endWhistleTimeoutRef.current = window.setTimeout(() => {
            endWhistleTimeoutRef.current = null;
            playTripleWhistleSound(muted);
          }, 260);
        }
      }

      if (wasLastTile) {
        setLongShotFollowUp(null);
        setActionPassesLeft(0);
        setAutoPlay(false);
        if (activeMatchRef) {
          const { level, fixtureId } = activeMatchRef;
        setSeason((prev) => {
          let completedFixture: ChampionshipFixture | null = null;
          const nextFixtures = prev.leagues[level].fixtures.map((f) => {
            if (f.id !== fixtureId) return f;
            completedFixture = {
              ...f,
              homeScore: finalLeftScore,
              awayScore: finalRightScore,
              played: true,
            };
            return completedFixture;
          });
          const updatedSeason: MultiSeriesSeasonState = {
            ...prev,
            leagues: {
              ...prev.leagues,
              [level]: {
                ...prev.leagues[level],
                fixtures: nextFixtures,
              },
            },
          };
          if (!completedFixture) return updatedSeason;
          const afterBets = applyCompletedFixtureBetsAndEffects(
            updatedSeason,
            completedFixture
          );
          return applyCompletedFixtureAbilities(afterBets, completedFixture);
        });
      }
    }
  }, [
    actionPassesLeft,
    activeMatchQuotas,
    activeMatchRef,
    clearGoalTimer,
    cursorPos,
    isMatchOver,
    lastGoalTeam,
    muted,
    nextDirection,
    pitchSpecs.awayDefLimit,
    pitchSpecs.homeDefLimit,
    remainingTiles,
    score.left,
    score.right,
    specialPlan,
    turnCount,
    turnSchedule,
  ]);

  const handleDrawNumber = useCallback(() => {
    if (longShotFollowUp) return;
    executeDrawNumber(null);
  }, [executeDrawNumber, longShotFollowUp]);

  // Automatic immediate extra extraction when Tiro dalla Distanza (missile) hits cells 6 or 7
  useEffect(() => {
    if (!longShotFollowUp || isMatchOver) return;
    const timer = window.setTimeout(() => {
      setLongShotFollowUp(null);
      executeDrawNumber(longShotFollowUp.fromMarkers);
    }, 560);
    return () => window.clearTimeout(timer);
  }, [executeDrawNumber, isMatchOver, longShotFollowUp]);

  // Auto-play loop (disabled for Serie A matches)
  useEffect(() => {
    if (
      !autoPlay ||
      isMatchOver ||
      view !== 'PITCH' ||
      isSerieAMatchOnPitch ||
      longShotFollowUp
    ) {
      return;
    }
    const delay = lastGoalTeam ? 1300 : 850;
    const timer = window.setTimeout(() => {
      handleDrawNumber();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [autoPlay, handleDrawNumber, isMatchOver, isSerieAMatchOnPitch, lastGoalTeam, longShotFollowUp, view]);

  useEffect(() => {
    return () => clearGoalTimer();
  }, [clearGoalTimer]);

  // Spacebar shortcut on Pitch view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (view !== 'PITCH' || isMatchOver || longShotFollowUp) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleDrawNumber();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDrawNumber, isMatchOver, view]);

  const handleRandomMatchup = () => {
    setActiveMatchRef(null);
    const idx1 = Math.floor(Math.random() * TEAMS.length);
    let idx2 = Math.floor(Math.random() * TEAMS.length);
    if (idx2 === idx1) {
      idx2 = (idx1 + 1) % TEAMS.length;
    }
    setLeftTeam(TEAMS[idx1]);
    setRightTeam(TEAMS[idx2]);
    resetMatch(false);
  };

  const handleSelectLeftTeam = (team: Team) => {
    setActiveMatchRef(null);
    setLeftTeam(team);
    resetMatch(false);
  };

  const handleSelectRightTeam = (team: Team) => {
    setActiveMatchRef(null);
    setRightTeam(team);
    resetMatch(false);
  };

  const filteredPickerTeams = useMemo(() => {
    const q = teamPickerQuery.trim().toLowerCase();
    if (!q) return TEAMS;
    return TEAMS.filter((t) => {
      const displayName = getTeamDisplayName(
        t.code,
        t.name,
        season.customTeamNames
      );
      return (
        displayName.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        String(t.rank) === q
      );
    });
  }, [teamPickerQuery, season.customTeamNames]);

  // Championship handlers
  const handleSelectLevel = (lvl: TeamLevel) => {
    setActiveLeagueLevel(lvl);
    setSelectedRound(1);
  };

  const scrollToPitchTop = useCallback(() => {
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  const startChampionshipFixtureOnPitch = (
    level: TeamLevel,
    fixture: ChampionshipFixture
  ) => {
    const pointsMap = getLeaguePointsMap(season.leagues[level], fixture.id);
    const homeTitles = recordHoldersMap[fixture.homeCode] ?? [];
    const awayTitles = recordHoldersMap[fixture.awayCode] ?? [];
    const betContext = resolveMatchBetBonusInfo(
      season,
      fixture.homeCode,
      fixture.awayCode
    );
    const fixtureQuotas = getMatchAbilityQuotas(
      season.teamAbilities,
      fixture.homeCode,
      fixture.awayCode
    );
    setActiveLeagueLevel(level);
    setSelectedRound(fixture.round);
    setLeftTeam(getTeamByCode(fixture.homeCode));
    setRightTeam(getTeamByCode(fixture.awayCode));
    setActiveMatchRef({ level, fixtureId: fixture.id });
    resetMatch(
      true,
      {
        homePoints: pointsMap[fixture.homeCode] ?? 0,
        awayPoints: pointsMap[fixture.awayCode] ?? 0,
      },
      {
        homeHasRecord: homeTitles.length > 0,
        awayHasRecord: awayTitles.length > 0,
        homeRecordTitles: homeTitles,
        awayRecordTitles: awayTitles,
      },
      betContext,
      fixtureQuotas
    );
    setView('PITCH');
    scrollToPitchTop();
  };

  const handlePlayFixture = (fixture: ChampionshipFixture) => {
    startChampionshipFixtureOnPitch(activeLeagueLevel, fixture);
  };

  const handlePlayNextFixtureInRound = () => {
    if (!activeMatchRef || !roundProgress?.nextFixture) return;
    startChampionshipFixtureOnPitch(
      activeMatchRef.level,
      roundProgress.nextFixture
    );
  };

  const handleSimulateFixture = (fixtureId: string) => {
    const lvl = activeLeagueLevel;
    if (lvl === 1) return; // Serie A must be played manually
    setSeason((prev) => {
      const levelsMap = getEffectiveLevelsMap(prev);
      const activeBonuses = getActiveCupBonusMap(prev);
      const pointsMap = getLeaguePointsMap(prev.leagues[lvl], fixtureId);
      const recordHolders = getRecordFirstPlaceMap(prev);
      let completedFixture: ChampionshipFixture | null = null;
      const nextFixtures = prev.leagues[lvl].fixtures.map((f) => {
        if (f.id !== fixtureId) return f;
        const home = getTeamByCode(f.homeCode);
        const away = getTeamByCode(f.awayCode);
        const betBonus = resolveMatchBetBonusInfo(prev, home.code, away.code);
        const abilityQuotas = getMatchAbilityQuotas(
          prev.teamAbilities,
          home.code,
          away.code
        );
        const res = simulateNumeratoreMatch(
          home,
          away,
          levelsMap[home.code],
          levelsMap[away.code],
          Boolean(activeBonuses[home.code]),
          Boolean(activeBonuses[away.code]),
          {
            homePoints: pointsMap[home.code] ?? 0,
            awayPoints: pointsMap[away.code] ?? 0,
          },
          {
            homeHasRecord: Boolean(recordHolders[home.code]?.length),
            awayHasRecord: Boolean(recordHolders[away.code]?.length),
          },
          betBonus,
          abilityQuotas
        );
        completedFixture = {
          ...f,
          homeScore: res.homeScore,
          awayScore: res.awayScore,
          played: true,
        };
        return completedFixture;
      });

      const updated: MultiSeriesSeasonState = {
        ...prev,
        leagues: {
          ...prev.leagues,
          [lvl]: {
            ...prev.leagues[lvl],
            fixtures: nextFixtures,
          },
        },
      };
      if (!completedFixture) return updated;
      const afterBets = applyCompletedFixtureBetsAndEffects(
        updated,
        completedFixture
      );
      return applyCompletedFixtureAbilities(afterBets, completedFixture);
    });
  };

  const handleSimulateRound = (round: number) => {
    const lvl = activeLeagueLevel;
    if (lvl === 1) return; // Serie A must be played manually
    setSeason((prev) => simulateRoundsChronologically(prev, [lvl], round));
  };

  const simulateLeagueRemaining = useCallback((lvl: TeamLevel) => {
    if (lvl === 1) return; // Serie A must be played manually
    setSeason((prev) => simulateRoundsChronologically(prev, [lvl]));
  }, []);

  const simulateLowerSeriesRemaining = useCallback(() => {
    setSeason((prev) => simulateRoundsChronologically(prev, [2, 3, 4, 5]));
  }, []);

  const handlePlaceBet = useCallback(
    (payload: {
      playerName: string;
      level: TeamLevel;
      round: number;
      fixtureId: string;
      teamCode: string;
      opponentCode: string;
      isHome: boolean;
      pick: BetOutcomePick;
    }) => {
      const cleanName = (payload.playerName.trim() || 'Player 1').slice(0, 24);
      setSeason((prev) => {
        const targetFixture = prev.leagues[payload.level]?.fixtures.find(
          (f) => f.id === payload.fixtureId
        );
        if (!targetFixture || targetFixture.played) return prev;
        if (
          getTeamActiveBetEffect(prev, payload.teamCode) ||
          getTeamPendingBet(prev, payload.teamCode)
        ) {
          return prev;
        }
        const newBet: ChampionshipBet = {
          id: `bet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          playerName: cleanName,
          seasonNumber: prev.seasonNumber,
          level: payload.level,
          round: payload.round,
          fixtureId: payload.fixtureId,
          teamCode: payload.teamCode,
          opponentCode: payload.opponentCode,
          isHome: payload.isHome,
          pick: payload.pick,
          stake: FIXED_BET_STAKE,
          status: 'PENDING',
          createdAt: Date.now(),
        };
        return {
          ...prev,
          sportsBets: [newBet, ...(prev.sportsBets ?? [])],
        };
      });
    },
    []
  );

  const handleCancelBet = useCallback((betId: string) => {
    setSeason((prev) => ({
      ...prev,
      sportsBets: (prev.sportsBets ?? []).filter(
        (b) => !(b.id === betId && b.status === 'PENDING')
      ),
    }));
  }, []);

  const handleToggleDoubleRound = (doubleRound: boolean) => {
    setSeason((prev) => ({
      ...prev,
      doubleRound,
      leagues: {
        1: createChampionship(1, doubleRound, prev.rosters[1]),
        2: createChampionship(2, doubleRound, prev.rosters[2]),
        3: createChampionship(3, doubleRound, prev.rosters[3]),
        4: createChampionship(4, doubleRound, prev.rosters[4]),
        5: createChampionship(5, doubleRound, prev.rosters[5]),
      },
      sportsBets: (prev.sportsBets ?? []).filter(
        (b) => !(b.status === 'PENDING' && b.seasonNumber === prev.seasonNumber)
      ),
    }));
    setSelectedRound(1);
    setActiveMatchRef(null);
    resetMatch(false);
  };

  const handleAdvanceSeason = () => {
    setSeason((prev) => advanceToNextSeason(prev));
    setActiveLeagueLevel(1);
    setSelectedRound(1);
    setActiveMatchRef(null);
    resetMatch(false);
    playWhistleSound(muted);
  };

  const handleClaimCupVictory = useCallback(
    (award: {
      matchId: string;
      teamCode: string;
      clubName: string;
      cupTier: CupLeagueTier;
    }) => {
      setSeason((prev) => {
        const existing = prev.cupAwards ?? [];
        if (existing.some((a) => a.matchId === award.matchId)) {
          return prev;
        }
        const anyPlayedInCurrent = ([1, 2, 3, 4, 5] as TeamLevel[]).some((lvl) =>
          prev.leagues[lvl].fixtures.some((f) => f.played)
        );
        const bonusStartSeason = anyPlayedInCurrent
          ? prev.seasonNumber + 1
          : prev.seasonNumber;
        const bonusEndSeason = bonusStartSeason + 2;
        const newAward: CupWinnerAward = {
          id: `cup-${award.matchId}`,
          teamCode: award.teamCode,
          clubName: award.clubName,
          cupTier: award.cupTier,
          earnedAtSeason: prev.seasonNumber,
          bonusStartSeason,
          bonusEndSeason,
          matchId: award.matchId,
        };
        return {
          ...prev,
          cupAwards: [...existing, newAward],
        };
      });
    },
    []
  );

  const syncTeamNamesToCupStorage = useCallback(
    (updates: Record<string, string | null>) => {
      try {
        const raw = window.localStorage.getItem(CUP_CUSTOM_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        const map = { ...(parsed as Record<string, { customName?: string; logoId?: string; logoColor?: string; flagCode?: string }>) };
        let changed = false;
        for (const [teamCode, nextName] of Object.entries(updates)) {
          const teamKey = `team_${teamCode}`;
          const existing = map[teamKey];
          if (!existing) continue;
          if (nextName === null) {
            delete map[teamKey];
            changed = true;
          } else if (existing.customName !== nextName) {
            map[teamKey] = {
              ...existing,
              customName: nextName,
            };
            changed = true;
          }
        }
        if (changed) {
          window.localStorage.setItem(CUP_CUSTOM_STORAGE_KEY, JSON.stringify(map));
          void saveDeviceCupCustomizations(map);
        }
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const handleSetCustomTeamName = useCallback(
    (
      teamCode: string,
      customName: string | null,
      options?: { allowCupQualified?: boolean; skipCupStorageSync?: boolean }
    ) => {
      setSeason((prev) =>
        applySerieACustomTeamNames(
          prev,
          { [teamCode]: customName },
          Boolean(options?.allowCupQualified)
        )
      );
      if (!options?.skipCupStorageSync) {
        syncTeamNamesToCupStorage({ [teamCode]: customName });
      }
    },
    [syncTeamNamesToCupStorage]
  );

  const handleSaveSerieANames = useCallback(
    (updates: Record<string, string | null>) => {
      setSeason((prev) => applySerieACustomTeamNames(prev, updates, false));
      syncTeamNamesToCupStorage(updates);
      try {
        window.localStorage.setItem(
          SERIE_A_RENAME_PROMPTED_STORAGE_KEY,
          String(season.seasonNumber)
        );
      } catch {
        // Ignore storage errors
      }
    },
    [season.seasonNumber, syncTeamNamesToCupStorage]
  );

  const handleCloseSerieARenameModal = useCallback(() => {
    setShowSerieARenameModal(false);
    try {
      window.localStorage.setItem(
        SERIE_A_RENAME_PROMPTED_STORAGE_KEY,
        String(season.seasonNumber)
      );
    } catch {
      // Ignore storage errors
    }
  }, [season.seasonNumber]);

  const handleRecordCupMatches = useCallback(
    (events: { key: string; homeCode: string; awayCode: string }[]) => {
      if (events.length === 0) return;
      setSeason((prev) => {
        const recorded = new Set(prev.cupRecordedFixtureIds ?? []);
        const counts = { ...(prev.cupMatchesPlayed ?? {}) };
        let changed = false;

        for (const ev of events) {
          if (recorded.has(ev.key)) continue;
          recorded.add(ev.key);
          changed = true;
          if (ev.homeCode) {
            counts[ev.homeCode] = (counts[ev.homeCode] ?? 0) + 1;
          }
          if (ev.awayCode) {
            counts[ev.awayCode] = (counts[ev.awayCode] ?? 0) + 1;
          }
        }

        if (!changed) return prev;
        return {
          ...prev,
          cupMatchesPlayed: counts,
          cupRecordedFixtureIds: Array.from(recorded),
        };
      });
    },
    []
  );

  const handleSyncCupOnlineHall = useCallback((records: CupHallRecord[]) => {
    if (records.length === 0) return;
    setSeason((prev) => {
      const existing = prev.cupOnlineHall ?? [];
      const map = new Map<string, CupHallRecord>();
      for (const r of existing) {
        map.set(r.id, r);
      }
      let changed = false;
      for (const r of records) {
        const cur = map.get(r.id);
        if (
          !cur ||
          cur.winnerClubName !== r.winnerClubName ||
          cur.winnerCode !== r.winnerCode ||
          cur.winnerFlagCode !== r.winnerFlagCode
        ) {
          map.set(r.id, r);
          changed = true;
        }
      }
      if (!changed) return prev;
      return {
        ...prev,
        cupOnlineHall: Array.from(map.values()),
      };
    });
  }, []);

  const performLocalChampionshipAndCupWipe = useCallback(
    (keepCurrentView = false) => {
      clearGoalTimer();
      stopAllMatchSounds();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      userMutatedRef.current = true;
      pendingResetDeleteRef.current = true;
      skipNextMutationStampRef.current = true;
      updatedAtRef.current = 0;
      lastFlushedAtRef.current = 0;
      setAutoPlay(false);
      wipeAllLocalChampionshipAndCupStorage();
      setSeason(createInitialSeasonState(true));
      setActiveLeagueLevel(1);
      setSelectedRound(1);
      setActiveMatchRef(null);
      setLeftTeam(getTeamByCode('ITA'));
      setRightTeam(getTeamByCode('ARG'));
      setTiles(createInitialDeck());
      setCursorPos(0);
      setNextDirection('RIGHT');
      setScore({ left: 0, right: 0 });
      setTurnCount(0);
      setLastDrawnTileId(null);
      setLastGoalTeam(null);
      setHistory([]);
      setTurnSchedule(null);
      setPointsAdvantage(null);
      setRecordBonusInfo(null);
      setBetBonusInfo(null);
      setLongShotFollowUp(null);
      lastSpecialSyncSigRef.current = '';
      setSpecialPlan(
        createMatchSpecialPlan(
          createDefaultAlternatingDirections(NUMERATORE_TOTAL_TILES),
          undefined,
          DEFAULT_MATCH_ABILITY_QUOTAS
        )
      );
      setGlobalResetRevision((rev) => rev + 1);
      if (!keepCurrentView) {
        setView('PITCH');
      }
    },
    [clearGoalTimer]
  );

  // Automatically wipe local championships & Cup state when the Admin Console triggers a newer global resetEpoch
  useEffect(() => {
    if (!isDeviceHydrated || !globalControlState) return;
    const serverEpoch = globalControlState.resetEpoch;
    if (serverEpoch <= appliedGlobalEpochRef.current) return;

    const prevApplied = appliedGlobalEpochRef.current;
    const shouldWipeDevice =
      prevApplied > 0 ||
      hadPreExistingDataRef.current ||
      updatedAtRef.current > 0 ||
      (globalControlState.updatedAtMs !== null &&
        deviceCreatedAtRef.current > 0 &&
        deviceCreatedAtRef.current <= globalControlState.updatedAtMs);

    appliedGlobalEpochRef.current = serverEpoch;
    saveAppliedGlobalResetEpoch(serverEpoch);

    if (shouldWipeDevice) {
      performLocalChampionshipAndCupWipe(showAdminConsoleModal);
      if (!showAdminConsoleModal) {
        setGlobalResetNotice(
          'Azzeramento globale dalla Console: tutti i dati di campionati e coppe sono stati azzerati su questo dispositivo (Nick e N° iscrizione restano attivi).'
        );
      }
    }
  }, [
    isDeviceHydrated,
    globalControlState,
    performLocalChampionshipAndCupWipe,
    showAdminConsoleModal,
  ]);

  const handleLogoutPlayer = useCallback(() => {
    clearActivePlayerSession();
    setActivePlayerSession(null);
    setRegistrationReceiptBanner(null);
    setShowSerieARenameModal(false);
    setShowPlayerAccountModal(false);
  }, []);

  const handleAccountDeleted = useCallback(() => {
    setShowPlayerAccountModal(false);
    setActivePlayerSession(null);
    setRegistrationReceiptBanner(null);
    setShowSerieARenameModal(false);
    performLocalChampionshipAndCupWipe(true);
  }, [performLocalChampionshipAndCupWipe]);

  const handleFullReset = () => {
    performLocalChampionshipAndCupWipe(false);
    setShowResetModal(false);
  };

  const leftDisplayName = getTeamDisplayName(
    leftTeam.code,
    leftTeam.name,
    season.customTeamNames
  );
  const rightDisplayName = getTeamDisplayName(
    rightTeam.code,
    rightTeam.name,
    season.customTeamNames
  );

  const matchOutcomeText = useMemo(() => {
    if (!isMatchOver) return '';
    if (score.left > score.right) {
      return `Vince ${leftDisplayName} (${leftTeam.code}) ${score.left} - ${score.right}`;
    }
    if (score.right > score.left) {
      return `Vince ${rightDisplayName} (${rightTeam.code}) ${score.right} - ${score.left}`;
    }
    return `Pareggio ${score.left} - ${score.right}`;
  }, [isMatchOver, leftDisplayName, leftTeam.code, rightDisplayName, rightTeam.code, score]);

  if (!activePlayerSession) {
    return (
      <>
        <PlayerAuthGate
          counterState={playerCounterState}
          onAuthenticated={(session) => {
            setActivePlayerSession(session);
            if (session.justRegistered) {
              setRegistrationReceiptBanner(session);
            }
          }}
          onOpenGuide={() => setShowGuideModal(true)}
          onOpenPrivacy={() => setShowPrivacyModal(true)}
          onOpenAdminConsole={() => setShowAdminConsoleModal(true)}
        />
        <GameGuideModal
          open={showGuideModal}
          onClose={() => setShowGuideModal(false)}
        />
        <PrivacyPolicyModal
          open={showPrivacyModal}
          onClose={() => setShowPrivacyModal(false)}
        />
        <AdminConsoleModal
          open={showAdminConsoleModal}
          onClose={() => setShowAdminConsoleModal(false)}
          user={authUser}
          controlState={globalControlState}
          playerCounterState={playerCounterState}
          onAdminStatusVerified={(verified) => setIsVerifiedAdmin(verified)}
          onGlobalResetExecuted={(result) => {
            appliedGlobalEpochRef.current = result.newEpoch;
            saveAppliedGlobalResetEpoch(result.newEpoch);
            performLocalChampionshipAndCupWipe(true);
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B121C] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-800/80 bg-[#0E1724]/95 backdrop-blur-sm sticky top-0 z-50 pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1200px] mx-auto px-2.5 sm:px-5 h-12 sm:h-14 flex items-center justify-between gap-2 sm:gap-3">
          {/* Zone 1: Brand Wordmark + Complete Game Guide Attachment */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <a
              href="#campo"
              onClick={(e) => {
                e.preventDefault();
                setView('PITCH');
              }}
              className="font-display text-lg sm:text-xl lg:text-2xl font-extrabold tracking-wide text-white whitespace-nowrap shrink-0"
            >
              GOAL LINE
            </a>
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              title="Apri l’allegato con la guida completa al gioco"
              className="inline-flex items-center gap-1.5 px-2 py-1 sm:py-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Guida</span>
              <span className="hidden sm:inline">Guida al Gioco</span>
            </button>
          </div>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Navigazione principale"
            className="flex items-center gap-3 lg:gap-4 text-xs lg:text-[13px] font-medium overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-w-0"
          >
            <button
              type="button"
              onClick={() => setView('PITCH')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'PITCH'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Campo di Gioco
            </button>
            <button
              type="button"
              onClick={() => setView('CHAMPIONSHIP')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'CHAMPIONSHIP'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Campionato
            </button>
            <button
              type="button"
              onClick={() => setView('STANDINGS')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'STANDINGS'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Classifica
            </button>
            <button
              type="button"
              onClick={() => setView('PODIUM')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'PODIUM'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Albo d’Oro
            </button>
            <button
              type="button"
              onClick={() => setView('HISTORY')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'HISTORY'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Storico
            </button>
            <button
              type="button"
              onClick={() => setView('CUPS')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'CUPS'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Qualificazioni Coppe
            </button>
            <button
              type="button"
              onClick={() => setView('BETTING')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'BETTING'
                  ? 'border-red-400 text-red-200'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              Calcio Scommesse
            </button>
          </nav>

          {/* Zone 3: Player Badge + Primary Action */}
          <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
            <div className="inline-flex items-center gap-0.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-[11px] sm:text-xs whitespace-nowrap shrink-0">
              <button
                type="button"
                onClick={() => setShowPlayerAccountModal(true)}
                title={`Account Player #${activePlayerSession.registrationNumber} · ${activePlayerSession.nick} (clicca per gestire o eliminare l'account)`}
                className="inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-l-lg hover:bg-emerald-500/15 transition-colors cursor-pointer"
              >
                <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="font-mono font-bold text-amber-300">
                  #{activePlayerSession.registrationNumber}
                </span>
                <span className="font-semibold text-white max-w-[68px] lg:max-w-[96px] truncate">
                  {activePlayerSession.nick}
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogoutPlayer}
                title="Esci e accedi con Nick e password"
                className="pr-1.5 pl-1 py-1 rounded-r-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
                aria-label="Esci dall'account Player"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="sm:hidden">
              <PWAInstallButton variant="header" />
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveMatchRef(null);
                resetMatch(true);
                setView('PITCH');
              }}
              className="hidden sm:block px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Nuova Partita
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-2.5 sm:px-6 py-2.5 sm:py-6 space-y-2.5 sm:space-y-5">
        {registrationReceiptBanner && (
          <div className="px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-400/60 text-xs sm:text-sm text-emerald-100 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div>
              <span className="font-bold text-white">Iscrizione completata!</span>{' '}
              Sei ufficialmente il Player{' '}
              <span className="font-mono font-extrabold text-amber-300">
                #{registrationReceiptBanner.registrationNumber}
              </span>{' '}
              ({registrationReceiptBanner.nick}). Usa Nick e password per accedere alle sessioni successive e alle Coppe.
            </div>
            <button
              type="button"
              onClick={() => setRegistrationReceiptBanner(null)}
              className="px-2.5 py-1 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/30 text-emerald-200 text-xs font-semibold shrink-0 cursor-pointer"
            >
              Ricevuto
            </button>
          </div>
        )}
        {globalResetNotice && (
          <div className="px-4 py-3 rounded-xl bg-amber-500/15 border border-amber-400/70 text-xs sm:text-sm text-amber-100 flex items-center justify-between gap-3 shadow-lg">
            <span>{globalResetNotice}</span>
            <button
              type="button"
              onClick={() => setGlobalResetNotice(null)}
              className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-xs font-semibold shrink-0 cursor-pointer"
            >
              OK
            </button>
          </div>
        )}
        {!installBannerDismissed && (
          <div className={view === 'PITCH' ? 'hidden sm:block' : ''}>
            <PWAInstallButton
              variant="banner"
              onDismissBanner={() => {
                setInstallBannerDismissed(true);
                try {
                  window.sessionStorage.setItem('goal_line_pwa_banner_dismissed', '1');
                } catch {
                  // Ignore storage errors
                }
              }}
            />
          </div>
        )}
        {view === 'PITCH' && (
          <>
            {!activeMatchRef && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#111B27] border border-lime-500/35 rounded-xl text-[11px] sm:text-xs">
                <div className="text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-semibold text-lime-300">
                    Amichevole · Campo di Gioco
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>
                    Tutte le <strong className="text-white">5 Abilità Speciali</strong> sono attive per tutte le squadre (<strong className="text-amber-300">5/squadra</strong>) per impararne il funzionamento; in <strong className="text-white">Campionato</strong> e <strong className="text-white">Coppa</strong> restano a <strong className="text-slate-300">0</strong> finché non vengono guadagnate.
                  </span>
                </div>
              </div>
            )}
            {activeFixture && activeMatchRef && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#111B27] border border-amber-500/40 rounded-xl text-xs">
                <div className="text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-amber-300">
                    {LEVEL_CONFIG[activeMatchRef.level].seriesName} · Stagione {season.seasonNumber}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>Giornata {activeFixture.round}</span>
                  {pointsAdvantage && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      {pointsAdvantage.extraPlays > 0 ? (
                        <span className="font-mono text-emerald-300 font-semibold">
                          Bonus Punti: {pointsAdvantage.leaderSide === 'LEFT' ? leftTeam.code : rightTeam.code} +{pointsAdvantage.extraPlays} ({pointsAdvantage.homeTurns} vs {pointsAdvantage.awayTurns} su {NUMERATORE_TOTAL_TILES} · {pointsAdvantage.homePoints} vs {pointsAdvantage.awayPoints} pt)
                        </span>
                      ) : pointsAdvantage.pointDiff === 0 ? (
                        <span className="font-mono text-slate-400">
                          Parità punti ({pointsAdvantage.homePoints}–{pointsAdvantage.awayPoints} pt · 45 vs 45)
                        </span>
                      ) : (
                        <span className="font-mono text-slate-400">
                          Distacco ≤3 pt ({pointsAdvantage.homePoints}–{pointsAdvantage.awayPoints} pt · 45 vs 45)
                        </span>
                      )}
                    </>
                  )}
                  {recordBonusInfo &&
                    (recordBonusInfo.homeHasRecord || recordBonusInfo.awayHasRecord) && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-yellow-300 font-semibold">
                          ★ Primato Albo:{' '}
                          {[
                            recordBonusInfo.homeHasRecord ? `${leftTeam.code} +1` : null,
                            recordBonusInfo.awayHasRecord ? `${rightTeam.code} +1` : null,
                          ]
                            .filter(Boolean)
                            .join(' / ')}{' '}
                          (estr. gialla)
                        </span>
                      </>
                    )}
                  {betBonusInfo &&
                    (betBonusInfo.homeRedDraws > 0 || betBonusInfo.awayRedDraws > 0) && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-red-300 font-semibold">
                          ★ Scommesse (Rosso):{' '}
                          {[
                            betBonusInfo.homeRedDraws > 0
                              ? `${leftTeam.code} +${betBonusInfo.homeRedDraws}`
                              : null,
                            betBonusInfo.awayRedDraws > 0
                              ? `${rightTeam.code} +${betBonusInfo.awayRedDraws}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' / ')}
                        </span>
                      </>
                    )}
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>
                    {isMatchOver
                      ? 'Risultato registrato in classifica'
                      : `Al termine delle ${totalMatchTurns} estrazioni il risultato aggiornerà la classifica`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setView('CHAMPIONSHIP')}
                    className="text-slate-300 hover:text-white underline underline-offset-2 whitespace-nowrap shrink-0"
                  >
                    Torna al Campionato
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('STANDINGS')}
                    className="text-amber-300 hover:text-amber-200 underline underline-offset-2 whitespace-nowrap shrink-0"
                  >
                    Vedi Classifica
                  </button>
                </div>
              </div>
            )}

            {/* Match Scoreboard Header */}
            <section
              aria-label="Tabellone partita"
              className="bg-[#111B27] border border-slate-800/90 rounded-xl px-3 py-2.5 sm:px-6 sm:py-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:flex items-center justify-between gap-2 sm:gap-4"
            >
              <button
                type="button"
                disabled={Boolean(activeMatchRef)}
                onClick={() => {
                  if (activeMatchRef) return;
                  setTeamPickerQuery('');
                  setTeamPickerSide('LEFT');
                }}
                title={activeMatchRef ? undefined : 'Clicca per cambiare squadra'}
                className={`flex items-center gap-2 sm:gap-3.5 text-left min-w-0 justify-start ${
                  activeMatchRef ? 'cursor-default' : 'group cursor-pointer'
                }`}
              >
                <CountryFlag
                  code={leftTeam.code}
                  name={leftDisplayName}
                  className="w-7 h-5 sm:w-12 sm:h-8 ring-1 ring-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-col md:flex-row md:items-baseline md:gap-2">
                    <span className="hidden md:inline font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white group-hover:text-amber-300 transition-colors leading-none">
                      {leftTeam.code}
                    </span>
                    <span className="text-[13px] sm:text-sm font-bold md:font-medium text-white md:text-slate-300 leading-tight line-clamp-2 sm:truncate">
                      {leftDisplayName}
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-400 font-mono mt-0.5 sm:mt-1 truncate">
                    <span className="md:hidden">
                      {leftTeam.code} · Liv.{leftBaseLevel} ({pitchSpecs.homeLabel}
                      {pitchSpecs.homeHasCupBonus ? ' +1' : ''})
                    </span>
                    <span className="hidden md:inline">
                      Livello {leftBaseLevel} · Rank #{leftTeam.rank} · Campo{' '}
                      {pitchSpecs.homeLabel}
                      {pitchSpecs.homeHasCupBonus ? ' (+1 Coppa)' : ''}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex flex-col items-center justify-center shrink-0 px-1 sm:px-2">
                <div className="flex items-center gap-2 sm:gap-4 font-display text-3xl sm:text-5xl font-extrabold tabular-nums text-white leading-none">
                  <span>{score.left}</span>
                  <span className="text-slate-600 text-2xl sm:text-3xl">-</span>
                  <span>{score.right}</span>
                </div>
                <div className="mt-1 sm:mt-1.5 flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs font-mono text-slate-300 tabular-nums whitespace-nowrap">
                  <span className="sm:hidden">T.{turnCount}/{totalMatchTurns}</span>
                  <span className="hidden sm:inline">Turno {turnCount}/{totalMatchTurns}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  {isMatchOver ? (
                    <span className="text-amber-300 font-semibold">Fine</span>
                  ) : nextDirection === 'RIGHT' ? (
                    <span className="inline-flex items-center gap-0.5 sm:gap-1 text-amber-300">
                      <span className="hidden sm:inline">Direzione: Destra</span>
                      <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 sm:gap-1 text-sky-300">
                      <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="hidden sm:inline">Direzione: Sinistra</span>
                    </span>
                  )}
                  {!isMatchOver && currentScheduleTurn?.isRecordBonus && (
                    <span className="px-1.5 py-0.5 rounded bg-yellow-300 text-slate-950 font-extrabold text-[9px] sm:text-[10px] shadow">
                      ★ BONUS PRIMATO
                    </span>
                  )}
                  {!isMatchOver && currentScheduleTurn?.isBetBonus && (
                    <span className="px-1.5 py-0.5 rounded bg-red-500 text-white font-extrabold text-[9px] sm:text-[10px] shadow">
                      {currentScheduleTurn.betMode === 'PENALTY'
                        ? '★ DANNO SCOMMESSA'
                        : '★ BONUS SCOMMESSA'}
                    </span>
                  )}
                  {!isMatchOver && currentScheduleTurn?.isBonus && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-bold text-[9px] sm:text-[10px]">
                      ★ Bonus
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={Boolean(activeMatchRef)}
                onClick={() => {
                  if (activeMatchRef) return;
                  setTeamPickerQuery('');
                  setTeamPickerSide('RIGHT');
                }}
                title={activeMatchRef ? undefined : 'Clicca per cambiare squadra'}
                className={`flex items-center gap-2 sm:gap-3.5 text-right min-w-0 justify-end ${
                  activeMatchRef ? 'cursor-default' : 'group cursor-pointer'
                }`}
              >
                <div className="min-w-0 text-right">
                  <div className="flex flex-col md:flex-row md:items-baseline md:justify-end md:gap-2">
                    <span className="text-[13px] sm:text-sm font-bold md:font-medium text-white md:text-slate-300 leading-tight line-clamp-2 sm:truncate">
                      {rightDisplayName}
                    </span>
                    <span className="hidden md:inline font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white group-hover:text-sky-300 transition-colors leading-none">
                      {rightTeam.code}
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-400 font-mono mt-0.5 sm:mt-1 truncate">
                    <span className="md:hidden">
                      Liv.{rightBaseLevel} ({pitchSpecs.awayLabel}
                      {pitchSpecs.awayHasCupBonus ? ' +1' : ''}) · {rightTeam.code}
                    </span>
                    <span className="hidden md:inline">
                      Livello {rightBaseLevel} · Rank #{rightTeam.rank} · Campo{' '}
                      {pitchSpecs.awayLabel}
                      {pitchSpecs.awayHasCupBonus ? ' (+1 Coppa)' : ''}
                    </span>
                  </div>
                </div>
                <CountryFlag
                  code={rightTeam.code}
                  name={rightDisplayName}
                  className="w-7 h-5 sm:w-12 sm:h-8 ring-1 ring-white/20 shrink-0"
                />
              </button>
            </section>

            {/* The Pitch Board (Focal Anchor) */}
            <PitchBoard
              leftTeam={leftTeam}
              rightTeam={rightTeam}
              leftDisplayName={season.customTeamNames?.[leftTeam.code]}
              rightDisplayName={season.customTeamNames?.[rightTeam.code]}
              leftEffectiveLevel={pitchSpecs.homePitchLevel}
              rightEffectiveLevel={pitchSpecs.awayPitchLevel}
              leftDefensiveLimit={pitchSpecs.homeDefLimit}
              rightDefensiveLimit={pitchSpecs.awayDefLimit}
              leftTeamLevel={leftBaseLevel}
              rightTeamLevel={rightBaseLevel}
              cursorPos={cursorPos}
              nextDirection={nextDirection}
              lastGoalTeam={lastGoalTeam}
              lastMove={lastMove}
              activeVolleyCell={activeSpecialMarkers?.volleyCell ?? null}
              activeKeeperSaveGoalSide={activeSpecialMarkers?.keeperSaveGoalSide ?? null}
              activeKeeperStep={activeSpecialMarkers?.keeperStep ?? null}
              activeDefenderCell={activeSpecialMarkers?.defenderCell ?? null}
              activeDefenderStep={activeSpecialMarkers?.defenderStep ?? null}
              activeLongShotCell={activeSpecialMarkers?.longShotCell ?? null}
              activeActionCell={activeSpecialMarkers?.actionCell ?? null}
              activeActionPassesLeft={actionPassesLeft}
              specialCounts={specialCounts}
              specialTotals={activeMatchQuotas}
            />

            {/* Primary Draw Action Bar & Last Move Feedback */}
            <section
              aria-label="Controlli estrazione"
              className="bg-[#111B27] border border-slate-800/90 rounded-xl p-2.5 sm:p-4 sm:px-6 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 sm:gap-4"
            >
              {/* Left: Match Over Outcome or Last Move Feedback */}
              <div className="order-1 flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-initial">
                {isMatchOver ? (
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                    <div className="text-left mr-1">
                      <div className="font-display text-lg sm:text-xl font-bold text-amber-300 leading-tight">
                        {matchOutcomeText}
                      </div>
                      <div className="text-[11px] sm:text-xs text-slate-400">
                        {activeFixture
                          ? `${
                              recordBonusTiles.length > 0 || betBonusTiles.length > 0
                                ? `Tutte le ${totalMatchTurns} estrazioni completate (${NUMERATORE_TOTAL_TILES}${
                                    recordBonusTiles.length > 0
                                      ? ` + ${recordBonusTiles.length} Primato`
                                      : ''
                                  }${
                                    betBonusTiles.length > 0
                                      ? ` + ${betBonusTiles.length} Scommesse`
                                      : ''
                                  })`
                                : `Tutti i ${NUMERATORE_TOTAL_TILES} numeri estratti`
                            }${
                              pointsAdvantage && pointsAdvantage.extraPlays > 0
                                ? ` (${leftTeam.code} ${pointsAdvantage.homeTurns} vs ${rightTeam.code} ${pointsAdvantage.awayTurns})`
                                : ''
                            } · Risultato ufficiale registrato.`
                          : `Tutti i ${NUMERATORE_TOTAL_TILES} numeri del numeratore estratti.`}
                      </div>
                    </div>
                    {!activeMatchRef && (
                      <button
                        type="button"
                        onClick={() => resetMatch(true)}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                      >
                        Gioca Ancora
                      </button>
                    )}
                    {activeFixture && (
                      <button
                        type="button"
                        onClick={() => setView('STANDINGS')}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                      >
                        <Trophy className="w-4 h-4" />
                        Classifica
                      </button>
                    )}
                  </div>
                ) : null}

                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div
                    aria-label="Ultimo numero estratto"
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-lg border flex items-center justify-center font-display text-2xl font-extrabold tabular-nums shrink-0 ${
                      lastMove
                        ? lastMove.isBetBonus
                          ? 'bg-red-500 border-red-300 text-white ring-2 ring-red-300 shadow-lg shadow-red-500/35'
                          : lastMove.isRecordBonus
                          ? 'bg-yellow-300 border-yellow-200 text-slate-950 ring-2 ring-yellow-200 shadow-lg shadow-yellow-400/30'
                          : lastMove.value === 0
                          ? 'bg-slate-800 border-slate-700 text-slate-300'
                          : 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                        : 'bg-[#0D1520] border-slate-800 text-slate-600'
                    }`}
                  >
                    {lastMove ? lastMove.value : '–'}
                  </div>

                  <div className="sm:hidden text-[11px] font-mono text-slate-400 truncate">
                    {lastMove
                      ? lastMove.value === 0 && !lastMove.defenderCleared
                        ? `T.${lastMove.turn}${
                            lastMove.isBetBonus
                              ? ' ★SCOMMESSA'
                              : lastMove.isRecordBonus
                              ? ' ★PRIMATO'
                              : lastMove.isBonus
                              ? '★'
                              : ''
                          }: Fermo (0)`
                        : `T.${lastMove.turn}${
                            lastMove.isBetBonus
                              ? ' ★SCOMMESSA'
                              : lastMove.isRecordBonus
                              ? ' ★PRIMATO'
                              : lastMove.isBonus
                              ? '★'
                              : ''
                          }${lastMove.volleyTriggered ? ' ⚡×2' : ''}${
                            lastMove.defenderCleared ? ' 🐕SPAZZATA' : ''
                          }${lastMove.longShotTriggered ? ' 🚀MISSILE' : ''}${
                            lastMove.actionTriggered ? ' ⏩AZIONE×3' : ''
                          }${lastMove.actionInterrupted ? ' ⛔INT.AZIONE' : ''}${
                            lastMove.keeperSaved ? ' 🧤PARATA' : ''
                          }: ${formatPos(lastMove.from)}→${formatPos(lastMove.to)}`
                      : 'Calcio d’inizio'}
                  </div>

                  <div className="hidden sm:block text-xs min-w-0">
                    {lastMove ? (
                      <>
                        <div
                          className={`font-semibold truncate ${
                            lastMove.isBetBonus
                              ? 'text-red-300'
                              : lastMove.isRecordBonus
                              ? 'text-yellow-300'
                              : 'text-slate-200'
                          }`}
                        >
                          Turno {lastMove.turn}
                          {lastMove.isBetBonus
                            ? lastMove.betMode === 'PENALTY'
                              ? ' ★ DANNO SCOMMESSA (Rosso)'
                              : ' ★ BONUS SCOMMESSA (Rosso)'
                            : lastMove.isRecordBonus
                            ? ' ★ BONUS PRIMATO (Albo Record)'
                            : lastMove.isBonus
                            ? ' ★ Bonus'
                            : ''}
                          : estratto {lastMove.value}
                          {lastMove.volleyTriggered
                            ? ` · ⚡ Tiro al Volo ×2 (${lastMove.effectiveValue ?? lastMove.value * 2})`
                            : ''}
                          {lastMove.defenderCleared ? ' · 🐕 Difensore Feroce!' : ''}
                          {lastMove.longShotTriggered ? ' · 🚀 Tiro dalla Distanza!' : ''}
                          {lastMove.actionTriggered
                            ? ` · ⏩ Azione ${
                                lastMove.actionCellHit != null
                                  ? lastMove.actionCellHit < 0
                                    ? leftTeam.code
                                    : rightTeam.code
                                  : ''
                              }! (3 estrazioni)`
                            : ''}
                          {lastMove.actionInterrupted ? ' · ⛔ Azione interrotta!' : ''}
                          {lastMove.keeperSaved ? ' · 🧤 Respinto!' : ''}
                        </div>
                        <div className="text-slate-400 mt-0.5 font-mono truncate">
                          {lastMove.value === 0 && !lastMove.defenderCleared
                            ? 'Cursore fermo (0 passi)'
                            : `${lastMove.direction === 'RIGHT' ? '→ Destra' : '← Sinistra'} (${formatPos(
                                lastMove.from
                              )} → ${formatPos(lastMove.to)})`}
                          {lastMove.defenderCleared ? ' · Spazzata metà campo opp.' : ''}
                          {lastMove.longShotTriggered ? ' · Tiro automatico in corso!' : ''}
                          {lastMove.actionTriggered ? ' · 3 estrazioni consecutive!' : ''}
                          {lastMove.actionInterrupted ? ' · Difesa avversaria!' : ''}
                          {lastMove.keeperSaved ? ' · Respinta Imbattibile' : ''}
                          {lastMove.goalBy ? ' · GOAL!' : ''}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-semibold text-slate-200 truncate">
                          Pronto al calcio d’inizio
                        </div>
                        <div className="text-slate-400 mt-0.5 truncate">
                          Premi Estrai Numero (o Barra Spaziatrice)
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Secondary Controls (only friendly has Cambia Squadre & Azzera) */}
              <div className="order-3 lg:order-2 w-full sm:w-auto lg:ml-auto flex items-center justify-end gap-1.5 sm:gap-2.5 shrink-0">
                {!activeMatchRef && (
                  <button
                    type="button"
                    onClick={() => {
                      setTeamPickerQuery('');
                      setTeamPickerSide('LEFT');
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-slate-700/80 bg-[#0D1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span className="sm:hidden">Squadre</span>
                    <span className="hidden sm:inline">Cambia Squadre</span>
                  </button>
                )}

                {!isMatchOver && !isSerieAMatchOnPitch && (
                  <button
                    type="button"
                    onClick={() => setAutoPlay((v) => !v)}
                    className={`hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      autoPlay
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                        : 'border-slate-700/80 bg-[#0D1520] hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    {autoPlay ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        Ferma Auto
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Auto
                      </>
                    )}
                  </button>
                )}

                {!isMatchOver && isSerieAMatchOnPitch && (
                  <span className="hidden lg:inline-flex items-center px-2.5 py-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 text-[11px] font-mono text-amber-300 whitespace-nowrap shrink-0">
                    Serie A · Solo Manuale
                  </span>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setMuted((prev) => {
                      const next = !prev;
                      if (next) {
                        stopAllMatchSounds();
                      } else {
                        void preloadGoalAudio();
                      }
                      return next;
                    })
                  }
                  aria-label={muted ? 'Attiva audio' : 'Disattiva audio'}
                  className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[36px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-slate-700/80 bg-[#0D1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{muted ? 'Muto' : 'Audio'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowMatchLogModal(true)}
                  aria-label="Apri riepilogo completo estrazioni e abilità"
                  className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[36px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-amber-300" />
                  <span>Riepilogo</span>
                  <span className="font-mono text-[10px] text-amber-300/90 tabular-nums">
                    ({turnCount})
                  </span>
                </button>

                {!activeMatchRef && (
                  <button
                    type="button"
                    onClick={() => resetMatch(true)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-slate-700/80 bg-[#0D1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Azzera
                  </button>
                )}
              </div>

              {/* Right: Primary Draw Action & Partita Seguente (distinct emerald color) */}
              {(!isMatchOver || Boolean(activeMatchRef)) && (
                <div className="order-2 lg:order-3 ml-auto lg:ml-0 flex flex-wrap items-center justify-end gap-2 shrink-0">
                  {!isMatchOver && !isSerieAMatchOnPitch && (
                    <button
                      type="button"
                      onClick={() => setAutoPlay((v) => !v)}
                      aria-label={autoPlay ? 'Ferma Auto Play' : 'Avvia Auto Play'}
                      className={`order-1 lg:hidden inline-flex items-center justify-center gap-1.5 min-h-[46px] px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        autoPlay
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-slate-700/80 bg-[#0D1520] hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      {autoPlay ? (
                        <>
                          <Pause className="w-4 h-4" />
                          <span>Pausa</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          <span>Auto</span>
                        </>
                      )}
                    </button>
                  )}

                  {!isMatchOver && (
                    <button
                      type="button"
                      onClick={handleDrawNumber}
                      disabled={Boolean(longShotFollowUp)}
                      className={`order-3 sm:order-2 min-h-[46px] px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg active:scale-[0.99] font-display text-lg sm:text-xl font-extrabold tracking-wide transition-all whitespace-nowrap shrink-0 flex items-center justify-center gap-2 ${
                        longShotFollowUp
                          ? 'bg-red-500/80 text-white ring-2 ring-red-300 cursor-wait'
                          : isNextTurnBetBonus
                          ? 'bg-red-500 hover:bg-red-400 text-white ring-2 ring-red-300 shadow-lg shadow-red-500/35 cursor-pointer'
                          : isNextTurnRecordBonus
                          ? 'bg-yellow-300 hover:bg-yellow-200 text-slate-950 ring-2 ring-yellow-200 shadow-lg shadow-yellow-400/35 cursor-pointer'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md cursor-pointer'
                      }`}
                    >
                      <Play className="w-4 h-4 sm:hidden fill-current" />
                      <span className="sm:hidden">
                        {longShotFollowUp
                          ? 'Tiro Distanza...'
                          : isNextTurnBetBonus
                          ? `Bonus Scommessa (${remainingDraws})`
                          : isNextTurnRecordBonus
                          ? `Bonus Primato (${remainingDraws})`
                          : `Estrai (${remainingDraws})`}
                      </span>
                      <span className="hidden sm:inline">
                        {longShotFollowUp
                          ? 'Tiro dalla Distanza...'
                          : isNextTurnBetBonus
                          ? `Estrai Bonus Scommessa (${remainingDraws})`
                          : isNextTurnRecordBonus
                          ? `Estrai Bonus Primato (${remainingDraws})`
                          : `Estrai Numero (${remainingDraws})`}
                      </span>
                    </button>
                  )}

                  {activeMatchRef && roundProgress && roundProgress.nextFixture && (
                    <button
                      type="button"
                      disabled={!isMatchOver}
                      onClick={handlePlayNextFixtureInRound}
                      title={
                        isMatchOver
                          ? `Carica la prossima partita della Giornata ${roundProgress.round} sul Campo di Gioco`
                          : 'Disponibile al termine della partita in corso'
                      }
                      className={`order-2 sm:order-3 min-h-[46px] px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-lg font-display text-base sm:text-lg font-extrabold tracking-wide transition-all whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
                        isMatchOver
                          ? 'bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 shadow-md cursor-pointer'
                          : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300/50 cursor-not-allowed'
                      }`}
                    >
                      <span>Partita Seguente</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  {isMatchOver && activeMatchRef && roundProgress && !roundProgress.nextFixture && (
                    <button
                      type="button"
                      onClick={() => {
                        setView('CHAMPIONSHIP');
                        scrollToPitchTop();
                      }}
                      className="order-2 sm:order-3 min-h-[46px] px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display text-base sm:text-lg font-extrabold tracking-wide shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Fine Giornata {roundProgress.round} · Campionato</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* The 90-Number Numeratore Directly Below the Pitch */}
            <NumeratorePanel
              tiles={tiles}
              lastDrawnTileId={lastDrawnTileId}
              recordBonusTiles={recordBonusTiles}
              betBonusTiles={betBonusTiles}
              extraPlaysSummary={
                pointsAdvantage && pointsAdvantage.extraPlays > 0
                  ? `${
                      pointsAdvantage.leaderSide === 'LEFT'
                        ? leftTeam.code
                        : rightTeam.code
                    } +${pointsAdvantage.extraPlays} (${pointsAdvantage.homeTurns} vs ${
                      pointsAdvantage.awayTurns
                    } su 90)`
                  : null
              }
            />

            {/* Compact Recent Actions Strip */}
            {history.length > 0 && (
              <section
                aria-label="Cronologia estrazioni"
                className="bg-[#111B27] border border-slate-800/90 rounded-xl px-4 py-3 flex items-center gap-3 overflow-x-auto"
              >
                <button
                  type="button"
                  onClick={() => setShowMatchLogModal(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-amber-300" />
                  Riepilogo ({history.length})
                </button>
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
                  Ultime:
                </span>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  {history.slice(0, 10).map((item) => (
                    <span
                      key={item.turn}
                      className={`whitespace-nowrap shrink-0 ${
                        item.isBetBonus
                          ? 'px-2 py-0.5 rounded bg-red-500 text-white font-extrabold shadow-xs'
                          : item.isRecordBonus
                          ? 'px-2 py-0.5 rounded bg-yellow-300 text-slate-950 font-extrabold shadow-xs'
                          : item.goalBy
                          ? 'text-amber-300 font-semibold'
                          : item.isBonus
                          ? 'text-emerald-300 font-medium'
                          : 'text-slate-300'
                      }`}
                    >
                      #{item.turn}
                      {item.isBetBonus
                        ? ' ★SCOMMESSA'
                        : item.isRecordBonus
                        ? ' ★PRIMATO'
                        : item.isBonus
                        ? '★'
                        : ''}{' '}
                      {item.direction === 'RIGHT' ? '→' : '←'} {item.value}
                      {item.volleyTriggered ? '⚡×2' : ''}
                      {item.defenderCleared ? ' 🐕Spazzata' : ''}
                      {item.longShotTriggered ? ' 🚀Missile' : ''}
                      {item.actionTriggered ? ' ⏩Azione' : ''}
                      {item.actionInterrupted ? ' ⛔Int.Azione' : ''}
                      {item.keeperSaved ? ' 🧤Respinto' : ''}
                      {item.goalBy
                        ? ` (GOAL ${item.goalBy === 'LEFT' ? leftTeam.code : rightTeam.code})`
                        : ''}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {view === 'CHAMPIONSHIP' && (
          <ChampionshipView
            seasonNumber={season.seasonNumber}
            championship={activeChampionship}
            effectiveLevels={effectiveLevels}
            activeBonuses={activeCupBonusMap}
            recordHolders={recordHoldersMap}
            betEffects={season.betEffects}
            sportsBets={season.sportsBets}
            customTeamNames={season.customTeamNames}
            serieACustomizedCount={getSerieACustomizedCount(season)}
            newlyPromotedToACodes={getNewlyPromotedToSerieACodes(season)}
            selectedRound={selectedRound}
            activeFixtureId={activeMatchRef?.fixtureId ?? null}
            onSelectLevel={handleSelectLevel}
            onSelectRound={setSelectedRound}
            onPlayFixture={handlePlayFixture}
            onSimulateFixture={handleSimulateFixture}
            onSimulateRound={handleSimulateRound}
            onSimulateAll={() => simulateLeagueRemaining(activeLeagueLevel)}
            onToggleDoubleRound={handleToggleDoubleRound}
            onOpenSerieARename={() => {
              setSerieARenameIsFirstUse(false);
              setShowSerieARenameModal(true);
            }}
            onOpenStandings={() => {
              setStandingsMode('LEAGUE');
              setView('STANDINGS');
            }}
            onOpenPodium={() => setView('PODIUM')}
          />
        )}

        {view === 'BETTING' && (
          <BettingView
            season={season}
            initialLevel={activeLeagueLevel}
            onPlaceBet={handlePlaceBet}
            onCancelBet={handleCancelBet}
            onPlayFixtureFromBet={startChampionshipFixtureOnPitch}
            onOpenChampionship={(lvl, round) => {
              setActiveLeagueLevel(lvl);
              setSelectedRound(round);
              setView('CHAMPIONSHIP');
            }}
          />
        )}

        {view === 'STANDINGS' && (
          <StandingsView
            season={season}
            activeLevel={activeLeagueLevel}
            mode={standingsMode}
            onChangeMode={setStandingsMode}
            onSelectLevel={handleSelectLevel}
            onBackToChampionship={() => setView('CHAMPIONSHIP')}
            onOpenPodium={() => setView('PODIUM')}
          />
        )}

        {view === 'PODIUM' && (
          <PodiumView
            season={season}
            activeTab={podiumTab}
            onChangeTab={setPodiumTab}
            onSimulateLowerSeries={simulateLowerSeriesRemaining}
            onAdvanceSeason={handleAdvanceSeason}
            onGoToChampionship={(lvl) => {
              setActiveLeagueLevel(lvl);
              setSelectedRound(1);
              setView('CHAMPIONSHIP');
            }}
            onOpenGeneralStandings={() => {
              setStandingsMode('GENERAL');
              setView('STANDINGS');
            }}
            onOpenCups={() => setView('CUPS')}
            onOpenTeamHistory={(code) => {
              setSelectedHistoryCode(code);
              setView('HISTORY');
            }}
          />
        )}

        {view === 'HISTORY' && (
          <TeamHistoryView
            season={season}
            selectedTeamCode={selectedHistoryCode}
            onSelectTeamCode={setSelectedHistoryCode}
            onOpenChampionship={(lvl) => {
              setActiveLeagueLevel(lvl);
              setSelectedRound(1);
              setView('CHAMPIONSHIP');
            }}
            onOpenGeneralStandings={() => {
              setStandingsMode('GENERAL');
              setView('STANDINGS');
            }}
            onOpenPodium={() => setView('PODIUM')}
            onSetCustomTeamName={handleSetCustomTeamName}
          />
        )}

        {view === 'CUPS' && (
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="bg-[#111B27] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
                  Caricamento Qualificazioni Coppe Online...
                </div>
              }
            >
              <CupQualificationsView
                season={season}
                muted={muted}
                activePlayerSession={activePlayerSession}
                totalRegisteredPlayers={playerCounterState.totalRegistered}
                onToggleMuted={() =>
                  setMuted((prev) => {
                    const next = !prev;
                    if (next) {
                      stopAllMatchSounds();
                    } else {
                      void preloadGoalAudio();
                    }
                    return next;
                  })
                }
                onOpenPodium={() => setView('PODIUM')}
                onOpenCupHallOfFame={() => {
                  setPodiumTab('CUPS');
                  setView('PODIUM');
                }}
                onClaimCupVictory={handleClaimCupVictory}
                onRecordCupMatches={handleRecordCupMatches}
                onSyncCupOnlineHall={handleSyncCupOnlineHall}
                onSetCustomTeamName={handleSetCustomTeamName}
                globalResetRevision={globalResetRevision}
                onOpenAdminConsole={
                  showPreviewReset || isVerifiedAdmin
                    ? () => setShowAdminConsoleModal(true)
                    : undefined
                }
              />
            </Suspense>
          </ErrorBoundary>
        )}

        {view === 'RULES' && <RulesView />}
      </main>

      {/* Footer with PWA install trigger, Rules link & Admin/Preview Console Buttons */}
      <footer className="border-t border-slate-800/70 py-3.5 px-4 sm:px-6 pb-[calc(0.875rem+env(safe-area-inset-bottom))] text-xs text-slate-400">
        <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>
            Goal Line · Stagione {season.seasonNumber} · Dati salvati sul dispositivo
          </span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <PWAInstallButton variant="footer" />
            <button
              type="button"
              onClick={() => setView('RULES')}
              className={`hover:text-slate-200 underline underline-offset-2 transition-colors ${
                view === 'RULES' ? 'text-amber-300' : 'text-slate-400'
              }`}
            >
              Regolamento
            </button>
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="text-slate-400 hover:text-slate-200 underline underline-offset-2 transition-colors cursor-pointer"
            >
              Privacy & Dati
            </button>
            {(showPreviewReset || isVerifiedAdmin) && (
              <button
                type="button"
                onClick={() => setShowAdminConsoleModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 border-amber-400 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-md shadow-rose-900/40 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 shrink-0" />
                Console Admin
              </button>
            )}
            {showPreviewReset && (
              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset Locale
              </button>
            )}
          </div>
        </div>
      </footer>
      <OfflineIndicator />

      {/* In-app Reset Confirmation Modal (Preview only) */}
      {showResetModal && showPreviewReset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md bg-[#111B27] border border-slate-700 rounded-xl p-6 shadow-2xl space-y-4">
            <h2
              id="reset-dialog-title"
              className="font-display text-2xl font-bold text-white"
            >
              Ricominciare da capo?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Questa azione azzera tutti i punteggi salvati, i campionati di tutte le serie, la Classifica Generale e lo storico delle stagioni, riportando tutte le squadre al Ranking Mondiale iniziale.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleFullReset}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors"
              >
                Conferma Reset
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Friendly Quick Team Picker Modal */}
      {teamPickerSide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-picker-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#111B27] border border-slate-700 rounded-xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="team-picker-title" className="font-display text-xl font-bold text-white">
                  Seleziona Squadre Amichevole
                </h2>
                <p className="text-xs text-slate-400">
                  Scegli {teamPickerSide === 'LEFT' ? 'Squadra Casa (Sinistra)' : 'Squadra Ospite (Destra)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeamPickerSide(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Chiudi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTeamPickerSide('LEFT')}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                  teamPickerSide === 'LEFT'
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-[#0D1520] text-slate-300'
                }`}
              >
                Casa: {leftDisplayName}
              </button>
              <button
                type="button"
                onClick={() => setTeamPickerSide('RIGHT')}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                  teamPickerSide === 'RIGHT'
                    ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                    : 'border-slate-700 bg-[#0D1520] text-slate-300'
                }`}
              >
                Ospite: {rightDisplayName}
              </button>
              <button
                type="button"
                onClick={handleRandomMatchup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 ml-auto"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Casuale
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={teamPickerQuery}
                onChange={(e) => setTeamPickerQuery(e.target.value)}
                placeholder="Cerca nazione, sigla (ITA) o rank..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#0D1520] border border-slate-800 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              {filteredPickerTeams.map((t) => {
                const tDisplayName = getTeamDisplayName(
                  t.code,
                  t.name,
                  season.customTeamNames
                );
                return (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => {
                    if (teamPickerSide === 'LEFT') {
                      handleSelectLeftTeam(t);
                      setTeamPickerSide('RIGHT');
                    } else {
                      handleSelectRightTeam(t);
                      setTeamPickerSide(null);
                    }
                  }}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-lg border border-slate-800 bg-[#0D1520] hover:border-amber-400/60 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CountryFlag code={t.code} name={tDisplayName} className="w-7 h-5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {tDisplayName} ({t.code})
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Liv.{t.level} · Rank #{t.rank}
                      </div>
                    </div>
                  </div>
                </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Complete Readable Game Guide Attachment Modal */}
      <GameGuideModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
      />

      {/* Match Consecutive Log & Assigned Abilities Modal */}
      <MatchLogModal
        isOpen={showMatchLogModal}
        onClose={() => setShowMatchLogModal(false)}
        matchSubtitle={
          activeMatchRef
            ? `${LEVEL_CONFIG[activeMatchRef.level].seriesName} · Stagione ${season.seasonNumber}`
            : 'Amichevole · Campo di Gioco'
        }
        leftTeam={leftTeam}
        rightTeam={rightTeam}
        leftDisplayName={leftDisplayName}
        rightDisplayName={rightDisplayName}
        leftDefensiveLimit={pitchSpecs.homeDefLimit}
        rightDefensiveLimit={pitchSpecs.awayDefLimit}
        score={score}
        turnCount={turnCount}
        totalTurns={totalMatchTurns}
        entries={history}
        specialPlan={specialPlan}
        specialCounts={specialCounts}
        specialTotals={activeMatchQuotas}
      />

      {/* Serie A First-Use & Newly Promoted Team Name Customization Modal */}
      <SerieARenameModal
        open={showSerieARenameModal}
        season={season}
        isFirstUsePrompt={serieARenameIsFirstUse}
        onSaveNames={handleSaveSerieANames}
        onClose={handleCloseSerieARenameModal}
      />

      {/* Player Self-Service Account & Deletion Modal */}
      <PlayerAccountModal
        open={showPlayerAccountModal}
        onClose={() => setShowPlayerAccountModal(false)}
        session={activePlayerSession}
        onAccountDeleted={handleAccountDeleted}
        onOpenPrivacy={() => {
          setShowPlayerAccountModal(false);
          setShowPrivacyModal(true);
        }}
      />

      {/* Privacy Policy & Fair Play Modal */}
      <PrivacyPolicyModal
        open={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      {/* Admin Console Modal (Preview or Verified Admin only) */}
      {(showPreviewReset || isVerifiedAdmin) && (
        <AdminConsoleModal
          open={showAdminConsoleModal}
          onClose={() => setShowAdminConsoleModal(false)}
          user={authUser}
          controlState={globalControlState}
          playerCounterState={playerCounterState}
          onAdminStatusVerified={(verified) => setIsVerifiedAdmin(verified)}
          onGlobalResetExecuted={(result) => {
            appliedGlobalEpochRef.current = result.newEpoch;
            saveAppliedGlobalResetEpoch(result.newEpoch);
            performLocalChampionshipAndCupWipe(true);
          }}
        />
      )}
    </div>
  );
}
