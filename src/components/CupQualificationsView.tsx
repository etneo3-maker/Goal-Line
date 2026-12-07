import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ClipboardList,
  Clock,
  Edit3,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  Terminal,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LEVEL_CONFIG, Team, TeamLevel, TEAMS } from '../data/teams';
import {
  auth,
  consumeGoogleRedirectResult,
  db,
  formatAuthErrorMessage,
  getCachedVerifiedAdminStatus,
  getManualSignOut,
  getPublicOwnerHandle,
  OperationType,
  reportFirestoreError,
  setManualSignOut,
  signInAsGuest,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
  verifyAdminAccessOnServer,
} from '../firebase';
import {
  computeCupQualificationCycles,
  createNumeratoreDeck,
  CUP_TIER_META,
  CupHallRecord,
  CupLeagueTier,
  CupQualificationEntry,
  getActiveCupBonusMap,
  getTeamAbilityCounts,
  MultiSeriesSeasonState,
  NUMERATORE_TOTAL_TILES,
  resolveMatchPitchLevels,
} from '../utils/championship';
import { CupConfigState, subscribeToCupConfig } from '../utils/cupConfig';
import {
  buildInitialKnockoutStage,
  buildNextKnockoutStage,
  computeCupStageDeadlineMs,
  CUP_MAX_TEAMS,
  CupTournamentDoc,
  CupTournamentEntryDoc,
  CupTournamentFixtureDoc,
  getTierCupRegistrationState,
  hashEmailSha256,
  isValidEmailAddress,
  PlannedCupFixture,
  PlayerProfileDoc,
} from '../utils/cupTournament';
import {
  formatCountdownRome,
  formatRomeDateTime,
  getBiWeeklyScheduleSnapshot,
} from '../utils/scheduleCalendar';
import { validateCleanPublicText } from '../utils/textModeration';
import {
  loadDeviceCupCustomizationsFromIDB,
  loadDevicePlayerIdentity,
  loadDevicePlayerIdentityFromIDB,
  saveDeviceCupCustomizations,
  saveDevicePlayerIdentity,
} from '../utils/deviceStorage';
import { RegisteredPlayerSession } from '../utils/playerAuth';
import { deleteField } from 'firebase/firestore';
import {
  getLongShotFollowUpMarkers,
  getRemainingSpecialCounts,
  MatchAbilityQuotas,
  normalizeTeamAbilityCounts,
  replayOnlineCupSpecials,
  resolveMatchMovePhysics,
  TeamAbilityCounts,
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
  playWhistleSound,
  playZeroSound,
  preloadGoalAudio,
  stopAllMatchSounds,
} from '../utils/sound';
import { CountryFlag } from './CountryFlag';
import { CupChampionshipPanel } from './CupChampionshipPanel';
import {
  CLUB_LOGO_COLORS,
  CLUB_LOGO_OPTIONS,
  CupClubLogo,
} from './CupClubLogo';
import { CupParticipationCrest, toRomanNumeral } from './CupParticipationCrest';
import { CupTrophy } from './CupTrophy';
import { MatchLogModal } from './MatchLogModal';
import { NumeratorePanel, NumeratoreTile } from './NumeratorePanel';
import { Direction, PitchBoard } from './PitchBoard';

interface CupQualificationsViewProps {
  season: MultiSeriesSeasonState;
  muted: boolean;
  activePlayerSession?: RegisteredPlayerSession | null;
  totalRegisteredPlayers?: number;
  onToggleMuted: () => void;
  onOpenPodium: () => void;
  onOpenCupHallOfFame?: () => void;
  onClaimCupVictory: (award: {
    matchId: string;
    teamCode: string;
    clubName: string;
    cupTier: CupLeagueTier;
  }) => void;
  onRecordCupMatches?: (
    events: { key: string; homeCode: string; awayCode: string }[]
  ) => void;
  onSyncCupOnlineHall?: (records: CupHallRecord[]) => void;
  onSetCustomTeamName?: (
    teamCode: string,
    customName: string | null,
    options?: { allowCupQualified?: boolean; skipCupStorageSync?: boolean }
  ) => void;
  globalResetRevision?: number;
  onOpenAdminConsole?: () => void;
}

interface LocalCupCustomization {
  customName: string;
  logoId: string;
  logoColor: string;
  flagCode: string;
}

interface RemoteCupSquad {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerNickKey?: string;
  cycleNumber: number;
  cupTier: CupLeagueTier;
  qualificationPos: number;
  sourceTeamCode: string;
  customName: string;
  logoId: string;
  logoColor: string;
  flagCode: string;
  qualifiedLevel: TeamLevel;
  isPublic: boolean;
  ownerEmailHash?: string;
  abilities?: TeamAbilityCounts;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

interface RemoteCupMatch {
  id: string;
  cupTier: CupLeagueTier;
  status: 'OPEN' | 'IN_PROGRESS' | 'FINISHED';
  isPublic: boolean;
  homeUid: string;
  homeOwnerName: string;
  homeNickKey?: string;
  homeSquadId: string;
  homeName: string;
  homeLogoId: string;
  homeLogoColor: string;
  homeFlagCode: string;
  homeLevel: TeamLevel;
  awayUid: string;
  awayOwnerName: string;
  awayNickKey?: string;
  awaySquadId: string;
  awayName: string;
  awayLogoId: string;
  awayLogoColor: string;
  awayFlagCode: string;
  awayLevel: number;
  drawnTileIds: number[];
  cursorPos: number;
  nextDirection: Direction;
  activeTurnSide: 'HOME' | 'AWAY';
  homeScore: number;
  awayScore: number;
  turnCount: number;
  lastMoveValue: number;
  lastMoveDir: 'NONE' | 'RIGHT' | 'LEFT';
  lastMoveFrom: number;
  lastMoveTo: number;
  lastGoalSide: 'NONE' | 'HOME' | 'AWAY';
  homeAbilities?: TeamAbilityCounts;
  awayAbilities?: TeamAbilityCounts;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

const CUP_CUSTOM_STORAGE_KEY = 'goal_line_cup_customizations_v1';
const TIER_ORDER: CupLeagueTier[] = ['CHAMPIONS', 'SILVER', 'BRONZE'];

function createBaseDeckList(): NumeratoreTile[] {
  return createNumeratoreDeck();
}

const BASE_TILE_VALUE_MAP = new Map<number, number>(
  createNumeratoreDeck().map((t) => [t.id, t.value])
);
const getTileValueById = (id: number): number => BASE_TILE_VALUE_MAP.get(id) ?? 0;

function loadLocalCustomizations(): Record<string, LocalCupCustomization> {
  try {
    const raw = window.localStorage.getItem(CUP_CUSTOM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, LocalCupCustomization>;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function saveLocalCustomizations(map: Record<string, LocalCupCustomization>): void {
  try {
    window.localStorage.setItem(CUP_CUSTOM_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
  void saveDeviceCupCustomizations(map);
}

function getSlotKey(cycleNumber: number, position: number): string {
  return `c${cycleNumber}_p${position}`;
}

function getTeamCustomKey(teamCode: string): string {
  return `team_${teamCode}`;
}

function getSquadDocId(uid: string, cycleNumber: number, position: number): string {
  return `${uid}_c${cycleNumber}_p${position}`;
}

function defaultCustomizationForEntry(entry: CupQualificationEntry): LocalCupCustomization {
  const defaultLogo = CLUB_LOGO_OPTIONS[(entry.position - 1) % CLUB_LOGO_OPTIONS.length].id;
  const defaultColor = CLUB_LOGO_COLORS[(entry.position - 1) % CLUB_LOGO_COLORS.length].hex;
  return {
    customName: entry.team.name.slice(0, 30),
    logoId: defaultLogo,
    logoColor: defaultColor,
    flagCode: entry.team.code,
  };
}

function sanitizeCustomName(raw: string, fallback: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2) return fallback.slice(0, 30);
  return trimmed.slice(0, 30);
}

export const CupQualificationsView: React.FC<CupQualificationsViewProps> = ({
  season,
  muted,
  activePlayerSession = null,
  totalRegisteredPlayers = 0,
  onToggleMuted,
  onOpenPodium,
  onOpenCupHallOfFame,
  onClaimCupVictory,
  onRecordCupMatches,
  onSyncCupOnlineHall,
  onSetCustomTeamName,
  globalResetRevision = 0,
  onOpenAdminConsole,
}) => {
  const cycles = useMemo(() => computeCupQualificationCycles(season), [season]);
  const [selectedCycleNumber, setSelectedCycleNumber] = useState<number>(() => {
    const unlocked = cycles.find((c) => c.isUnlocked);
    return unlocked ? unlocked.cycleNumber : cycles[0]?.cycleNumber ?? 1;
  });

  useEffect(() => {
    if (!cycles.some((c) => c.cycleNumber === selectedCycleNumber)) {
      setSelectedCycleNumber(cycles[0]?.cycleNumber ?? 1);
    }
  }, [cycles, selectedCycleNumber]);

  const activeCycle = useMemo(
    () => cycles.find((c) => c.cycleNumber === selectedCycleNumber) ?? cycles[0],
    [cycles, selectedCycleNumber]
  );

  const [localCustoms, setLocalCustoms] = useState<Record<string, LocalCupCustomization>>(() =>
    loadLocalCustomizations()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [testBypassScheduleGate, setTestBypassScheduleGate] = useState<boolean>(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const scheduleSnapshot = useMemo(() => getBiWeeklyScheduleSnapshot(nowMs), [nowMs]);

  // Firebase Auth & Online State (isolated exclusively to this page)
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  const initialDeviceIdentity = useMemo(() => loadDevicePlayerIdentity(), []);

  // Player Profile Registration State (saved on device + Firestore; no Google account required)
  const [playerProfile, setPlayerProfile] = useState<PlayerProfileDoc | null>(null);
  const [playerProfileLoaded, setPlayerProfileLoaded] = useState<boolean>(false);
  const [showEmailFormModal, setShowEmailFormModal] = useState<boolean>(false);
  const [emailInput, setEmailInput] = useState<string>(
    () => initialDeviceIdentity?.contactEmail ?? ''
  );
  const [playerNameInput, setPlayerNameInput] = useState<string>(
    () => initialDeviceIdentity?.playerName ?? ''
  );
  const [emailFormError, setEmailFormError] = useState<string | null>(null);
  const [savingPlayerProfile, setSavingPlayerProfile] = useState<boolean>(false);
  const guestInitAttemptedRef = useRef<boolean>(false);
  const signedOutManuallyRef = useRef<boolean>(false);

  const [publicSquads, setPublicSquads] = useState<RemoteCupSquad[]>([]);
  const [myOwnedSquads, setMyOwnedSquads] = useState<RemoteCupSquad[]>([]);
  const [publicMatches, setPublicMatches] = useState<RemoteCupMatch[]>([]);
  const [cupTournaments, setCupTournaments] = useState<CupTournamentDoc[]>([]);
  const [cupConfigState, setCupConfigState] = useState<CupConfigState>({
    maxTeamsPerCup: CUP_MAX_TEAMS,
    updatedByUid: '',
    updatedAtMs: null,
  });
  const [selectedTournamentTier, setSelectedTournamentTier] = useState<CupLeagueTier>('CHAMPIONS');
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);
  const [tournamentEntries, setTournamentEntries] = useState<CupTournamentEntryDoc[]>([]);
  const [tournamentPlayedFixtures, setTournamentPlayedFixtures] = useState<CupTournamentFixtureDoc[]>([]);
  const [busyTournamentAction, setBusyTournamentAction] = useState<boolean>(false);

  const [activeTierFilter, setActiveTierFilter] = useState<CupLeagueTier | 'ALL'>('ALL');
  const [onlineTab, setOnlineTab] = useState<
    'QUALIFIERS' | 'TOURNAMENTS' | 'AWARDS' | 'MATCHES' | 'CLUBS'
  >('QUALIFIERS');

  // Customization Modal State
  const [editingEntry, setEditingEntry] = useState<CupQualificationEntry | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftLogoId, setDraftLogoId] = useState('shield-classic');
  const [draftLogoColor, setDraftLogoColor] = useState('#F59E0B');
  const [draftFlagCode, setDraftFlagCode] = useState('ITA');
  const [flagSearch, setFlagSearch] = useState('');
  const [customizeNotice, setCustomizeNotice] = useState<string | null>(null);
  const [customizeError, setCustomizeError] = useState<string | null>(null);
  const [savingCustomization, setSavingCustomization] = useState<boolean>(false);
  const [publishingKey, setPublishingKey] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Challenge Creation / Join Modals
  const [creatingMatchSquadId, setCreatingMatchSquadId] = useState<string>('');
  const [joiningMatch, setJoiningMatch] = useState<RemoteCupMatch | null>(null);
  const [selectedJoinSquadId, setSelectedJoinSquadId] = useState<string>('');
  const [busyMatchAction, setBusyMatchAction] = useState<boolean>(false);

  // Active Live Online Match Arena
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [localGoalBanner, setLocalGoalBanner] = useState<'LEFT' | 'RIGHT' | null>(null);
  const [showMatchLogModal, setShowMatchLogModal] = useState<boolean>(false);
  const goalBannerTimeoutRef = useRef<number | null>(null);
  const lastSoundedTurnRef = useRef<Record<string, number>>({});
  const liveArenaRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!activeMatchId) return;
    window.requestAnimationFrame(() => {
      liveArenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [activeMatchId]);

  // Hydrate device-local Cup customizations and Player identity from IndexedDB if needed
  useEffect(() => {
    void (async () => {
      try {
        const idbCustoms =
          await loadDeviceCupCustomizationsFromIDB<Record<string, LocalCupCustomization>>();
        if (idbCustoms && Object.keys(idbCustoms).length > 0) {
          setLocalCustoms((prev) => {
            if (Object.keys(prev).length > 0) return prev;
            try {
              window.localStorage.setItem(CUP_CUSTOM_STORAGE_KEY, JSON.stringify(idbCustoms));
            } catch {
              // Ignore storage errors
            }
            return idbCustoms;
          });
        }
        const idbIdentity = await loadDevicePlayerIdentityFromIDB();
        if (idbIdentity?.playerName) {
          setPlayerNameInput((prev) => prev || idbIdentity.playerName);
          if (idbIdentity.contactEmail) {
            setEmailInput((prev) => prev || idbIdentity.contactEmail || '');
          }
        }
      } catch {
        // Ignore IndexedDB errors
      }
    })();
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    void consumeGoogleRedirectResult()
      .then((redirectUser) => {
        if (redirectUser) {
          setUser(redirectUser);
          setAuthReady(true);
          void preloadGoalAudio();
        }
      })
      .catch((err) => {
        setAuthError(formatAuthErrorMessage(err));
      });
    return () => unsub();
  }, []);

  // Reset transient Cup UI, local customizations, and player identity whenever a global Console reset runs
  const lastHandledResetRevisionRef = useRef<number>(globalResetRevision);
  useEffect(() => {
    if (globalResetRevision <= lastHandledResetRevisionRef.current) return;
    lastHandledResetRevisionRef.current = globalResetRevision;
    setLocalCustoms({});
    setPlayerProfile(null);
    setPlayerNameInput('');
    setEmailInput('');
    setActiveMatchId(null);
    setJoiningMatch(null);
    setEditingEntry(null);
    setCreatingMatchSquadId('');
    setStatusFeedback(
      'Console Admin: tutte le Coppe, i Campionati e i dati locali sono stati azzerati globalmente.'
    );
  }, [globalResetRevision]);

  // Automatically create an on-device Guest Cup session (no Google account required)
  useEffect(() => {
    if (
      !authReady ||
      user ||
      guestInitAttemptedRef.current ||
      signedOutManuallyRef.current ||
      getManualSignOut()
    ) {
      return;
    }
    guestInitAttemptedRef.current = true;
    setAuthLoading(true);
    void signInAsGuest()
      .then(() => {
        setAuthError(null);
      })
      .catch((err) => {
        setAuthError(formatAuthErrorMessage(err));
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, [authReady, user]);

  // Only subscribe to Firestore collections while signed in on Qualificazioni Coppe
  useEffect(() => {
    if (!authReady || !user) {
      setPlayerProfile(null);
      setPlayerProfileLoaded(false);
      setPublicSquads([]);
      setMyOwnedSquads([]);
      setPublicMatches([]);
      setCupTournaments([]);
      setCupConfigState({
        maxTeamsPerCup: CUP_MAX_TEAMS,
        updatedByUid: '',
        updatedAtMs: null,
      });
      setTournamentEntries([]);
      setTournamentPlayedFixtures([]);
      return;
    }

    const unsubCupConfig = subscribeToCupConfig((cfg) => {
      setCupConfigState(cfg);
    });

    const profilePath = `playerProfiles/${user.uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'playerProfiles', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as PlayerProfileDoc;
          setPlayerProfile(data);
          setEmailInput(data.contactEmail ?? '');
          setPlayerNameInput(data.playerName);
          saveDevicePlayerIdentity({
            playerName: data.playerName,
            contactEmail: data.contactEmail,
          });
        } else {
          const deviceIdentity = loadDevicePlayerIdentity();
          setPlayerProfile(null);
          setEmailInput((prev) => prev || deviceIdentity?.contactEmail || user.email || '');
          setPlayerNameInput(
            (prev) => prev || deviceIdentity?.playerName || getPublicOwnerHandle(user)
          );
        }
        setPlayerProfileLoaded(true);
      },
      (err) => {
        setActionError(reportFirestoreError(err, OperationType.GET, profilePath));
        setPlayerProfileLoaded(true);
      }
    );

    const squadsPath = 'cupSquads';
    const squadsQ = query(
      collection(db, squadsPath),
      where('isPublic', '==', true),
      limit(250)
    );
    const unsubSquads = onSnapshot(
      squadsQ,
      (snap) => {
        const list: RemoteCupSquad[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RemoteCupSquad, 'id'>),
        }));
        list.sort((a, b) => {
          const at = a.updatedAt?.toMillis?.() ?? 0;
          const bt = b.updatedAt?.toMillis?.() ?? 0;
          return bt - at;
        });
        setPublicSquads(list);
      },
      (err) => {
        setActionError(reportFirestoreError(err, OperationType.LIST, squadsPath));
      }
    );

    const mySquadsQ = query(
      collection(db, squadsPath),
      where('ownerUid', '==', user.uid),
      limit(120)
    );
    const unsubMySquads = onSnapshot(
      mySquadsQ,
      (snap) => {
        const list: RemoteCupSquad[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RemoteCupSquad, 'id'>),
        }));
        list.sort((a, b) => {
          const at = a.updatedAt?.toMillis?.() ?? 0;
          const bt = b.updatedAt?.toMillis?.() ?? 0;
          return bt - at;
        });
        setMyOwnedSquads(list);
      },
      (err) => {
        setActionError(reportFirestoreError(err, OperationType.LIST, squadsPath));
      }
    );

    const matchesPath = 'cupMatches';
    const matchesQ = query(
      collection(db, matchesPath),
      where('isPublic', '==', true),
      limit(60)
    );
    const unsubMatches = onSnapshot(
      matchesQ,
      (snap) => {
        const list: RemoteCupMatch[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RemoteCupMatch, 'id'>),
        }));
        list.sort((a, b) => {
          const order = { IN_PROGRESS: 0, OPEN: 1, FINISHED: 2 };
          const diff = order[a.status] - order[b.status];
          if (diff !== 0) return diff;
          const at = a.updatedAt?.toMillis?.() ?? 0;
          const bt = b.updatedAt?.toMillis?.() ?? 0;
          return bt - at;
        });
        setPublicMatches(list);
      },
      (err) => {
        setActionError(reportFirestoreError(err, OperationType.LIST, matchesPath));
      }
    );

    const tournamentsPath = 'cupTournaments';
    const tournamentsQ = query(
      collection(db, tournamentsPath),
      where('isPublic', '==', true),
      limit(30)
    );
    const unsubTournaments = onSnapshot(
      tournamentsQ,
      (snap) => {
        const list: CupTournamentDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CupTournamentDoc, 'id'>),
        }));
        list.sort((a, b) => b.editionNumber - a.editionNumber);
        setCupTournaments(list);
      },
      (err) => {
        setActionError(reportFirestoreError(err, OperationType.LIST, tournamentsPath));
      }
    );

    return () => {
      unsubCupConfig();
      unsubProfile();
      unsubSquads();
      unsubMySquads();
      unsubMatches();
      unsubTournaments();
    };
  }, [authReady, user]);

  // Keep player profile optional until enrolling or publishing, or triggered from top banner
  // (No forced Google login or forced modal popup on entry)

  // Auto-select appropriate tournament edition for the chosen Cup tier
  useEffect(() => {
    const tierList = cupTournaments
      .filter((t) => t.cupTier === selectedTournamentTier)
      .sort((a, b) => b.editionNumber - a.editionNumber);
    if (tierList.length === 0) {
      if (selectedTournamentId !== null) setSelectedTournamentId(null);
      return;
    }
    if (selectedTournamentId && tierList.some((t) => t.id === selectedTournamentId)) {
      return;
    }
    const preferred =
      tierList.find((t) => t.status !== 'REGISTRATION' && t.status !== 'FINISHED') ??
      tierList.find((t) => t.status === 'REGISTRATION') ??
      tierList[0];
    setSelectedTournamentId(preferred.id);
  }, [cupTournaments, selectedTournamentTier, selectedTournamentId]);

  // Subscribe to entries & played fixtures for the selected Cup tournament
  useEffect(() => {
    if (!authReady || !user || !selectedTournamentId) {
      setTournamentEntries([]);
      setTournamentPlayedFixtures([]);
      return;
    }

    const entriesPath = `cupTournaments/${selectedTournamentId}/entries`;
    const entriesQ = query(
      collection(db, entriesPath),
      where('isPublic', '==', true),
      limit(45)
    );
    const unsubEntries = onSnapshot(
      entriesQ,
      (snap) => {
        const list: CupTournamentEntryDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CupTournamentEntryDoc, 'id'>),
        }));
        list.sort((a, b) => a.enrolledOrder - b.enrolledOrder);
        setTournamentEntries(list);
      },
      (err) => {
        setActionError(reportFirestoreError(err, OperationType.LIST, entriesPath));
      }
    );

    const fixturesPath = `cupTournaments/${selectedTournamentId}/fixtures`;
    const fixturesQ = query(
      collection(db, fixturesPath),
      where('isPublic', '==', true),
      limit(150)
    );
    const unsubFixtures = onSnapshot(
      fixturesQ,
      (snap) => {
        const list: CupTournamentFixtureDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CupTournamentFixtureDoc, 'id'>),
        }));
        setTournamentPlayedFixtures(list);
      },
      (err) => {
        setActionError(reportFirestoreError(err, OperationType.LIST, fixturesPath));
      }
    );

    return () => {
      unsubEntries();
      unsubFixtures();
    };
  }, [authReady, user, selectedTournamentId]);

  const activeNickKey = activePlayerSession?.nickKey || playerProfile?.nickKey || undefined;

  const isSquadOwnedByMe = useCallback(
    (s: Pick<RemoteCupSquad, 'ownerUid' | 'ownerNickKey'>): boolean =>
      Boolean(user && s.ownerUid === user.uid) ||
      Boolean(activeNickKey && s.ownerNickKey === activeNickKey),
    [user, activeNickKey]
  );

  const myPublishedSquads = useMemo(() => {
    if (!user) return [];
    const byId = new Map<string, RemoteCupSquad>();
    for (const s of publicSquads) {
      if (isSquadOwnedByMe(s)) {
        byId.set(s.id, s);
      }
    }
    for (const s of myOwnedSquads) {
      byId.set(s.id, s);
    }
    return Array.from(byId.values()).filter(
      (s) =>
        isSquadOwnedByMe(s) &&
        (s.ownerUid !== user.uid ||
          !playerProfile?.emailHash ||
          !s.ownerEmailHash ||
          s.ownerEmailHash === playerProfile.emailHash)
    );
  }, [publicSquads, myOwnedSquads, user, playerProfile, isSquadOwnedByMe]);

  const mySquadMapBySlot = useMemo(() => {
    const map = new Map<string, RemoteCupSquad>();
    for (const s of myPublishedSquads) {
      map.set(getSlotKey(s.cycleNumber, s.qualificationPos), s);
    }
    return map;
  }, [myPublishedSquads]);

  const resolveSquadDocId = useCallback(
    (uid: string, cycleNumber: number, position: number): string => {
      const slotKey = getSlotKey(cycleNumber, position);
      const existingRemote = mySquadMapBySlot.get(slotKey);
      if (existingRemote) return existingRemote.id;
      if (activeNickKey) {
        return `nick_${activeNickKey}_c${cycleNumber}_p${position}`;
      }
      return getSquadDocId(uid, cycleNumber, position);
    },
    [mySquadMapBySlot, activeNickKey]
  );

  const latestSquadById = useMemo(() => {
    const map = new Map<
      string,
      {
        customName: string;
        logoId: string;
        logoColor: string;
        flagCode: string;
      }
    >();
    for (const s of publicSquads) {
      map.set(s.id, {
        customName: s.customName,
        logoId: s.logoId,
        logoColor: s.logoColor,
        flagCode: s.flagCode,
      });
    }
    for (const s of myOwnedSquads) {
      map.set(s.id, {
        customName: s.customName,
        logoId: s.logoId,
        logoColor: s.logoColor,
        flagCode: s.flagCode,
      });
    }
    if (user) {
      for (const [slotKey, localCfg] of Object.entries(localCustoms)) {
        const match = /^c(\d+)_p(\d+)$/.exec(slotKey);
        if (!match) continue;
        const cycleNum = Number(match[1]);
        const posNum = Number(match[2]);
        const squadId = resolveSquadDocId(user.uid, cycleNum, posNum);
        const safeName = sanitizeCustomName(localCfg.customName, 'Club Cup');
        const safeLogoId = /^[a-z0-9_-]{2,24}$/.test(localCfg.logoId)
          ? localCfg.logoId
          : 'shield-classic';
        const safeLogoColor = /^#[0-9A-Fa-f]{6}$/.test(localCfg.logoColor)
          ? localCfg.logoColor
          : '#F59E0B';
        const safeFlagCode = /^[A-Z]{3}$/.test(localCfg.flagCode)
          ? localCfg.flagCode
          : 'ITA';
        map.set(squadId, {
          customName: safeName,
          logoId: safeLogoId,
          logoColor: safeLogoColor,
          flagCode: safeFlagCode,
        });
      }
    }
    return map;
  }, [publicSquads, myOwnedSquads, user, localCustoms, resolveSquadDocId]);

  const resolvedTournamentEntries = useMemo(() => {
    return tournamentEntries.map((entry) => {
      const latest = latestSquadById.get(entry.squadId);
      if (!latest) return entry;
      return {
        ...entry,
        customName: latest.customName,
        logoId: latest.logoId,
        logoColor: latest.logoColor,
        flagCode: latest.flagCode,
      };
    });
  }, [tournamentEntries, latestSquadById]);

  const resolvedPublicMatches = useMemo(() => {
    return publicMatches.map((m) => {
      const latestHome = m.homeSquadId ? latestSquadById.get(m.homeSquadId) : undefined;
      const latestAway = m.awaySquadId ? latestSquadById.get(m.awaySquadId) : undefined;
      if (!latestHome && !latestAway) return m;
      return {
        ...m,
        homeName: latestHome?.customName ?? m.homeName,
        homeLogoId: latestHome?.logoId ?? m.homeLogoId,
        homeLogoColor: latestHome?.logoColor ?? m.homeLogoColor,
        homeFlagCode: latestHome?.flagCode ?? m.homeFlagCode,
        awayName: latestAway?.customName ?? m.awayName,
        awayLogoId: latestAway?.logoId ?? m.awayLogoId,
        awayLogoColor: latestAway?.logoColor ?? m.awayLogoColor,
        awayFlagCode: latestAway?.flagCode ?? m.awayFlagCode,
      };
    });
  }, [publicMatches, latestSquadById]);

  useEffect(() => {
    if (
      myPublishedSquads.length > 0 &&
      !myPublishedSquads.some((s) => s.id === creatingMatchSquadId)
    ) {
      setCreatingMatchSquadId(myPublishedSquads[0].id);
    }
  }, [myPublishedSquads, creatingMatchSquadId]);

  const activeBonusMap = useMemo(() => getActiveCupBonusMap(season), [season]);

  // Automatically record Special Winner Trophy + 3-championship Bonus Campo +1 for any FINISHED Cup win
  useEffect(() => {
    if (!user) return;
    const claimedIds = new Set((season.cupAwards ?? []).map((a) => a.matchId ?? a.id));

    for (const m of resolvedPublicMatches) {
      if (m.status !== 'FINISHED' || m.homeScore === m.awayScore) continue;
      if (claimedIds.has(m.id)) continue;

      const homeWon = m.homeScore > m.awayScore;
      const isWinnerMine = homeWon
        ? m.homeUid === user.uid || Boolean(activeNickKey && m.homeNickKey === activeNickKey)
        : m.awayUid === user.uid || Boolean(activeNickKey && m.awayNickKey === activeNickKey);
      if (!isWinnerMine) continue;

      const winnerSquadId = homeWon ? m.homeSquadId : m.awaySquadId;
      const winnerSquad = publicSquads.find((s) => s.id === winnerSquadId);
      const fallbackCode = homeWon ? m.homeFlagCode : m.awayFlagCode;
      const teamCode = winnerSquad?.sourceTeamCode ?? fallbackCode;
      const clubName = homeWon ? m.homeName : m.awayName;

      claimedIds.add(m.id);
      onClaimCupVictory({
        matchId: m.id,
        teamCode,
        clubName,
        cupTier: m.cupTier,
      });
    }

    for (const t of cupTournaments) {
      if (t.status !== 'FINISHED') continue;
      const squadFromList = publicSquads.find((s) => s.id === t.championSquadId);
      const isChampionMine =
        t.championUid === user.uid ||
        Boolean(activeNickKey && squadFromList?.ownerNickKey === activeNickKey);
      if (!isChampionMine) continue;
      if (claimedIds.has(t.id)) continue;
      const latestChamp = latestSquadById.get(t.championSquadId);
      let resolvedSourceCode = squadFromList?.sourceTeamCode;
      if (!resolvedSourceCode) {
        const matchSlot = /_c(\d+)_p(\d+)$/.exec(t.championSquadId);
        if (matchSlot) {
          const cyc = Number(matchSlot[1]);
          const pos = Number(matchSlot[2]);
          resolvedSourceCode = cycles
            .find((c) => c.cycleNumber === cyc)
            ?.qualifiers.find((q) => q.position === pos)?.team.code;
        }
      }

      claimedIds.add(t.id);
      onClaimCupVictory({
        matchId: t.id,
        teamCode: resolvedSourceCode ?? latestChamp?.flagCode ?? t.championFlagCode,
        clubName: latestChamp?.customName ?? t.championName,
        cupTier: t.cupTier,
      });
    }
  }, [user, resolvedPublicMatches, publicSquads, latestSquadById, cupTournaments, cycles, season.cupAwards, onClaimCupVictory]);

  // Build per-team Palmarès (Commemorative Participation Crests with Roman numerals + Special Winner Cups)
  const teamPalmaresList = useMemo(() => {
    type TeamPalmaresEntry = {
      team: Team;
      latestClubName: string;
      latestLogoId: string;
      latestLogoColor: string;
      latestFlagCode: string;
      participations: {
        participationOrder: number;
        cycleNumber: number;
        cupTier: CupLeagueTier;
        position: number;
      }[];
      victories: NonNullable<MultiSeriesSeasonState['cupAwards']>;
      activeBonus: NonNullable<MultiSeriesSeasonState['cupAwards']>[number] | null;
    };

    const map = new Map<string, TeamPalmaresEntry>();
    const teamLookup = new Map(TEAMS.map((t) => [t.code, t]));

    const ensureEntry = (team: Team, cycleNum?: number, entry?: CupQualificationEntry) => {
      let existing = map.get(team.code);
      if (!existing) {
        const slotKey = cycleNum && entry ? getSlotKey(cycleNum, entry.position) : '';
        const custom = slotKey ? localCustoms[slotKey] : undefined;
        existing = {
          team,
          latestClubName: custom?.customName ?? team.name,
          latestLogoId: custom?.logoId ?? 'shield-classic',
          latestLogoColor: custom?.logoColor ?? '#F59E0B',
          latestFlagCode: custom?.flagCode ?? team.code,
          participations: [],
          victories: [],
          activeBonus: activeBonusMap[team.code] ?? null,
        };
        map.set(team.code, existing);
      }
      return existing;
    };

    // 1. Commemorative Participation Crests from every unlocked 3-championship cycle
    const chronologicalCycles = [...cycles]
      .filter((c) => c.isUnlocked)
      .sort((a, b) => a.cycleNumber - b.cycleNumber);

    for (const c of chronologicalCycles) {
      for (const q of c.qualifiers) {
        const item = ensureEntry(q.team, c.cycleNumber, q);
        const slotKey = getSlotKey(c.cycleNumber, q.position);
        const custom = localCustoms[slotKey];
        if (custom) {
          item.latestClubName = custom.customName;
          item.latestLogoId = custom.logoId;
          item.latestLogoColor = custom.logoColor;
          item.latestFlagCode = custom.flagCode;
        }
        const participationOrder = item.participations.length + 1;
        item.participations.push({
          participationOrder,
          cycleNumber: c.cycleNumber,
          cupTier: q.cupTier,
          position: q.position,
        });
      }
    }

    // 2. Special Winner Trophies + Bonus Campo from won Cup titles
    for (const award of season.cupAwards ?? []) {
      const team = teamLookup.get(award.teamCode);
      if (!team) continue;
      const item = ensureEntry(team);
      item.victories.push(award);
      item.activeBonus = activeBonusMap[team.code] ?? item.activeBonus;
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (b.victories.length !== a.victories.length) {
        return b.victories.length - a.victories.length;
      }
      if (b.participations.length !== a.participations.length) {
        return b.participations.length - a.participations.length;
      }
      return a.team.rank - b.team.rank;
    });
    return list;
  }, [cycles, localCustoms, season.cupAwards, activeBonusMap]);

  // Public online Cup winners across all players (from 40-team Tournaments + 1v1 matches)
  const onlineWinnersFeed = useMemo(() => {
    const tournamentWins = cupTournaments
      .filter((t) => t.status === 'FINISHED' && t.championName)
      .map((t) => {
        const latestChamp = latestSquadById.get(t.championSquadId);
        return {
          matchId: t.id,
          cupTier: t.cupTier,
          winnerName: latestChamp?.customName ?? t.championName,
          winnerOwner: `Ed. #${t.editionNumber} · ${t.enrolledCount} Squadre`,
          winnerLogoId: latestChamp?.logoId ?? t.championLogoId,
          winnerLogoColor: latestChamp?.logoColor ?? t.championLogoColor,
          winnerFlagCode: latestChamp?.flagCode ?? t.championFlagCode,
          opponentName: 'Finale Coppa',
          scoreLine: 'Campione',
        };
      });

    const matchWins = resolvedPublicMatches
      .filter((m) => m.status === 'FINISHED' && m.homeScore !== m.awayScore)
      .map((m) => {
        const homeWon = m.homeScore > m.awayScore;
        return {
          matchId: m.id,
          cupTier: m.cupTier,
          winnerName: homeWon ? m.homeName : m.awayName,
          winnerOwner: homeWon ? m.homeOwnerName : m.awayOwnerName,
          winnerLogoId: homeWon ? m.homeLogoId : m.awayLogoId,
          winnerLogoColor: homeWon ? m.homeLogoColor : m.awayLogoColor,
          winnerFlagCode: homeWon ? m.homeFlagCode : m.awayFlagCode,
          opponentName: homeWon ? m.awayName : m.homeName,
          scoreLine: homeWon
            ? `${m.homeScore} - ${m.awayScore}`
            : `${m.awayScore} - ${m.homeScore}`,
        };
      });

    return [...tournamentWins, ...matchWins];
  }, [cupTournaments, resolvedPublicMatches, latestSquadById]);

  // Sync played Cup matches (40-team knockout tournaments + 1v1 public matches) into season.cupMatchesPlayed
  useEffect(() => {
    if (!onRecordCupMatches) return;
    const recordedSet = new Set(season.cupRecordedFixtureIds ?? []);
    const resolveCode = (squadId: string | undefined, fallbackFlag: string | undefined): string => {
      if (squadId) {
        const entryMatch = resolvedTournamentEntries.find((e) => e.squadId === squadId);
        if (entryMatch?.sourceTeamCode) return entryMatch.sourceTeamCode;
        const pubMatch = publicSquads.find((s) => s.id === squadId);
        if (pubMatch?.sourceTeamCode) return pubMatch.sourceTeamCode;
        const ownedMatch = myOwnedSquads.find((s) => s.id === squadId);
        if (ownedMatch?.sourceTeamCode) return ownedMatch.sourceTeamCode;
        const slot = /_c(\d+)_p(\d+)$/.exec(squadId);
        if (slot) {
          const cyc = Number(slot[1]);
          const pos = Number(slot[2]);
          const found = cycles
            .find((c) => c.cycleNumber === cyc)
            ?.qualifiers.find((q) => q.position === pos)?.team.code;
          if (found) return found;
        }
      }
      return fallbackFlag || 'ITA';
    };

    const events: { key: string; homeCode: string; awayCode: string }[] = [];
    for (const f of tournamentPlayedFixtures) {
      if (f.status !== 'FINISHED') continue;
      const key = `tour:${f.tournamentId}:${f.id}`;
      if (recordedSet.has(key)) continue;
      recordedSet.add(key);
      events.push({
        key,
        homeCode: resolveCode(f.homeSquadId, undefined),
        awayCode: resolveCode(f.awaySquadId, undefined),
      });
    }

    for (const m of resolvedPublicMatches) {
      if (m.status !== 'FINISHED') continue;
      const key = `match:${m.id}`;
      if (recordedSet.has(key)) continue;
      recordedSet.add(key);
      events.push({
        key,
        homeCode: resolveCode(m.homeSquadId, m.homeFlagCode),
        awayCode: resolveCode(m.awaySquadId, m.awayFlagCode),
      });
    }

    if (events.length > 0) {
      onRecordCupMatches(events);
    }
  }, [
    tournamentPlayedFixtures,
    resolvedPublicMatches,
    resolvedTournamentEntries,
    publicSquads,
    myOwnedSquads,
    cycles,
    season.cupRecordedFixtureIds,
    onRecordCupMatches,
  ]);

  // Sync finished online tournament & 1v1 Cup champions into season.cupOnlineHall
  useEffect(() => {
    if (!onSyncCupOnlineHall) return;
    const resolveCodeFromSquad = (squadId: string | undefined, fallbackFlag: string): string => {
      if (squadId) {
        const pub = publicSquads.find((s) => s.id === squadId);
        if (pub?.sourceTeamCode) return pub.sourceTeamCode;
        const owned = myOwnedSquads.find((s) => s.id === squadId);
        if (owned?.sourceTeamCode) return owned.sourceTeamCode;
        const slot = /_c(\d+)_p(\d+)$/.exec(squadId);
        if (slot) {
          const cyc = Number(slot[1]);
          const pos = Number(slot[2]);
          const found = cycles
            .find((c) => c.cycleNumber === cyc)
            ?.qualifiers.find((q) => q.position === pos)?.team.code;
          if (found) return found;
        }
      }
      return fallbackFlag;
    };

    const records: CupHallRecord[] = [
      ...cupTournaments
        .filter((t) => t.status === 'FINISHED' && t.championName)
        .map((t) => {
          const latestChamp = latestSquadById.get(t.championSquadId);
          return {
            id: `tour-hall-${t.id}`,
            cupTier: t.cupTier,
            editionLabel: `Ed. #${t.editionNumber} · ${t.enrolledCount} Squadre`,
            winnerCode: resolveCodeFromSquad(t.championSquadId, t.championFlagCode),
            winnerClubName: latestChamp?.customName ?? t.championName,
            winnerFlagCode: latestChamp?.flagCode ?? t.championFlagCode,
            winnerLogoId: latestChamp?.logoId ?? t.championLogoId,
            winnerLogoColor: latestChamp?.logoColor ?? t.championLogoColor,
            ownerName: 'Torneo Ufficiale',
            source: 'TOURNAMENT' as const,
          };
        }),
      ...resolvedPublicMatches
        .filter((m) => m.status === 'FINISHED' && m.homeScore !== m.awayScore)
        .map((m) => {
          const homeWon = m.homeScore > m.awayScore;
          const squadId = homeWon ? m.homeSquadId : m.awaySquadId;
          const flagCode = homeWon ? m.homeFlagCode : m.awayFlagCode;
          return {
            id: `match-hall-${m.id}`,
            cupTier: m.cupTier,
            editionLabel: `Sfida 1v1 (${homeWon ? `${m.homeScore}-${m.awayScore}` : `${m.awayScore}-${m.homeScore}`})`,
            winnerCode: resolveCodeFromSquad(squadId, flagCode),
            winnerClubName: homeWon ? m.homeName : m.awayName,
            winnerFlagCode: flagCode,
            winnerLogoId: homeWon ? m.homeLogoId : m.awayLogoId,
            winnerLogoColor: homeWon ? m.homeLogoColor : m.awayLogoColor,
            ownerName: homeWon ? m.homeOwnerName : m.awayOwnerName,
            source: 'MATCH_1V1' as const,
          };
        }),
    ];

    if (records.length > 0) {
      onSyncCupOnlineHall(records);
    }
  }, [
    cupTournaments,
    resolvedPublicMatches,
    publicSquads,
    myOwnedSquads,
    cycles,
    latestSquadById,
    onSyncCupOnlineHall,
  ]);

  const activeMatch = useMemo(
    () => resolvedPublicMatches.find((m) => m.id === activeMatchId) ?? null,
    [resolvedPublicMatches, activeMatchId]
  );

  const activeMatchQuotas = useMemo<MatchAbilityQuotas>(() => {
    if (!activeMatch) return ZERO_MATCH_ABILITY_QUOTAS;
    return {
      home: activeMatch.homeAbilities
        ? normalizeTeamAbilityCounts(activeMatch.homeAbilities)
        : { ...ZERO_TEAM_ABILITY_COUNTS },
      away: activeMatch.awayAbilities
        ? normalizeTeamAbilityCounts(activeMatch.awayAbilities)
        : { ...ZERO_TEAM_ABILITY_COUNTS },
    };
  }, [activeMatch]);

  // Sound + Goal Celebration sync for live online Cup match
  useEffect(() => {
    if (!activeMatch || activeMatch.turnCount === 0) return;
    const prevTurn = lastSoundedTurnRef.current[activeMatch.id];
    if (prevTurn === undefined) {
      lastSoundedTurnRef.current[activeMatch.id] = activeMatch.turnCount;
      return;
    }
    if (activeMatch.turnCount <= prevTurn) return;
    const turnDelta = activeMatch.turnCount - prevTurn;
    lastSoundedTurnRef.current[activeMatch.id] = activeMatch.turnCount;

    const { homePitchLevel, awayPitchLevel } = resolveMatchPitchLevels(
      activeMatch.homeLevel as TeamLevel,
      (activeMatch.awayLevel || 1) as TeamLevel
    );
    const replay = replayOnlineCupSpecials({
      matchId: activeMatch.id,
      drawnTileIds: activeMatch.drawnTileIds,
      getTileValue: getTileValueById,
      leftDefLimit: LEVEL_CONFIG[homePitchLevel].defensiveLimit,
      rightDefLimit: LEVEL_CONFIG[awayPitchLevel].defensiveLimit,
      totalTiles: NUMERATORE_TOTAL_TILES,
      quotas: activeMatchQuotas,
    });
    const soundPhysics = replay.lastPhysics;
    const isLongShotSequence =
      turnDelta >= 2 && Boolean(replay.prevPhysics?.longShotTriggered);

    const playOutcomeSounds = () => {
      if (activeMatch.lastGoalSide !== 'NONE') {
        const side = activeMatch.lastGoalSide === 'HOME' ? 'LEFT' : 'RIGHT';
        setLocalGoalBanner(side);
        if (soundPhysics?.volleyTriggered) {
          playVolleyStrikeSound(muted);
        } else {
          playKickSound(muted);
        }
        playGoalSound(muted, 0.11);
        if (goalBannerTimeoutRef.current !== null) {
          window.clearTimeout(goalBannerTimeoutRef.current);
        }
        goalBannerTimeoutRef.current = window.setTimeout(() => {
          setLocalGoalBanner(null);
          goalBannerTimeoutRef.current = null;
          if (activeMatch.turnCount >= NUMERATORE_TOTAL_TILES) {
            playTripleWhistleSound(muted);
          }
        }, 1250);
      } else {
        if (soundPhysics?.defenderCleared) {
          playFierceGrowlSound(muted);
        } else if (soundPhysics?.keeperSaved) {
          playKeeperSaveSound(muted);
        } else if (soundPhysics?.actionTriggered) {
          playActionRushSound(muted);
        } else if (soundPhysics?.volleyTriggered) {
          playVolleyStrikeSound(muted);
        } else if (activeMatch.lastMoveValue === 0) {
          playZeroSound(muted);
        } else {
          playKickSound(muted);
        }
        if (activeMatch.turnCount >= NUMERATORE_TOTAL_TILES) {
          window.setTimeout(() => {
            playTripleWhistleSound(muted);
          }, 260);
        }
      }
    };

    if (isLongShotSequence) {
      playLongShotMissileSound(muted);
      const followTimer = window.setTimeout(() => {
        playOutcomeSounds();
      }, 420);
      return () => window.clearTimeout(followTimer);
    }

    playOutcomeSounds();
  }, [activeMatch, activeMatchQuotas, muted]);

  useEffect(() => {
    return () => {
      if (goalBannerTimeoutRef.current !== null) {
        window.clearTimeout(goalBannerTimeoutRef.current);
      }
    };
  }, []);

  const filteredFlags = useMemo(() => {
    const q = flagSearch.trim().toLowerCase();
    if (!q) return TEAMS;
    return TEAMS.filter(
      (t) => t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q)
    );
  }, [flagSearch]);

  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState<boolean>(() =>
    getCachedVerifiedAdminStatus(user)
  );
  useEffect(() => {
    let cancelled = false;
    if (!user || user.isAnonymous || !user.emailVerified) {
      setIsVerifiedAdmin(false);
      return;
    }
    void verifyAdminAccessOnServer(user).then((verified) => {
      if (!cancelled) setIsVerifiedAdmin(verified);
    });
    return () => {
      cancelled = true;
    };
  }, [user, user?.uid, user?.isAnonymous, user?.emailVerified]);

  const isRenameGateBlockingPlay =
    !(isVerifiedAdmin && testBypassScheduleGate) && scheduleSnapshot.phase === 'CUP_RENAME';

  const getEffectiveConfig = (
    cycleNumber: number,
    entry: CupQualificationEntry
  ): LocalCupCustomization => {
    const slotKey = getSlotKey(cycleNumber, entry.position);
    const local = localCustoms[slotKey];
    if (local) return local;
    const remote = mySquadMapBySlot.get(slotKey);
    if (remote) {
      return {
        customName: remote.customName,
        logoId: remote.logoId,
        logoColor: remote.logoColor,
        flagCode: remote.flagCode,
      };
    }
    const rememberedByTeam = localCustoms[getTeamCustomKey(entry.team.code)];
    const keptLeagueName = season.customTeamNames?.[entry.team.code]?.trim();
    const fallback = rememberedByTeam ?? defaultCustomizationForEntry(entry);
    if (
      keptLeagueName &&
      keptLeagueName.length >= 2 &&
      keptLeagueName.toLowerCase() !== entry.team.name.trim().toLowerCase()
    ) {
      return {
        ...fallback,
        customName: keptLeagueName.slice(0, 30),
      };
    }
    return fallback;
  };

  const isEntryRenamed = (
    cycleNumber: number,
    entry: CupQualificationEntry,
    cfgOverride?: LocalCupCustomization
  ): boolean => {
    const cfg = cfgOverride ?? getEffectiveConfig(cycleNumber, entry);
    return cfg.customName.trim().toLowerCase() !== entry.team.name.trim().toLowerCase();
  };

  const activeCycleRenamedCount = useMemo(() => {
    if (!activeCycle) return 0;
    return activeCycle.qualifiers.filter((entry) =>
      isEntryRenamed(activeCycle.cycleNumber, entry)
    ).length;
  }, [activeCycle, localCustoms, myOwnedSquads, season.customTeamNames]);

  const handleOpenCustomize = (entry: CupQualificationEntry, notice?: string) => {
    const cfg = getEffectiveConfig(activeCycle.cycleNumber, entry);
    setEditingEntry(entry);
    setDraftName(cfg.customName);
    setDraftLogoId(cfg.logoId);
    setDraftLogoColor(cfg.logoColor);
    setDraftFlagCode(cfg.flagCode);
    setFlagSearch('');
    setCustomizeError(null);
    setCustomizeNotice(notice ?? null);
  };

  const handleSaveCustomization = async (mode: 'LOCAL' | 'PUBLISH' | 'ENROLL') => {
    if (!editingEntry || !activeCycle) return;
    setCustomizeError(null);

    const nameCheck = validateCleanPublicText(draftName, 'Il nome squadra', 2, 30);
    if (!nameCheck.valid) {
      setCustomizeError(nameCheck.error ?? 'Nome squadra non valido.');
      return;
    }

    const cleanName = nameCheck.cleaned;
    if (
      (mode === 'ENROLL' || (mode === 'PUBLISH' && activeCycle.isUnlocked)) &&
      cleanName.toLowerCase() === editingEntry.team.name.trim().toLowerCase()
    ) {
      setCustomizeError(
        `Ogni player deve obbligatoriamente cambiare il nome originale di ${editingEntry.team.name} scegliendone uno a piacere prima della pubblicazione o iscrizione.`
      );
      return;
    }

    const slotKey = getSlotKey(activeCycle.cycleNumber, editingEntry.position);
    const nextCfg: LocalCupCustomization = {
      customName: cleanName,
      logoId: draftLogoId,
      logoColor: draftLogoColor,
      flagCode: draftFlagCode,
    };

    const nextMap = {
      ...localCustoms,
      [slotKey]: nextCfg,
      [getTeamCustomKey(editingEntry.team.code)]: nextCfg,
    };
    setLocalCustoms(nextMap);
    saveLocalCustomizations(nextMap);

    if (cleanName.toLowerCase() !== editingEntry.team.name.trim().toLowerCase()) {
      onSetCustomTeamName?.(editingEntry.team.code, cleanName, {
        allowCupQualified: true,
        skipCupStorageSync: true,
      });
    }

    if (mode === 'LOCAL' || !user || !activeCycle.isUnlocked) {
      setStatusFeedback(`Personalizzazione salvata per ${cleanName} (conservata anche per i Campionati e le Coppe future).`);
      setEditingEntry(null);
      setCustomizeNotice(null);
      return;
    }

    setSavingCustomization(true);
    try {
      if (mode === 'ENROLL') {
        const enrolled = await handleEnrollSquadInTournament(
          activeCycle.cycleNumber,
          editingEntry,
          nextCfg
        );
        if (enrolled || !playerProfile) {
          setEditingEntry(null);
          setCustomizeNotice(null);
        }
      } else {
        const published = await publishSquadToFirestore(
          activeCycle.cycleNumber,
          editingEntry,
          nextCfg
        );
        if (published || !playerProfile) {
          setEditingEntry(null);
          setCustomizeNotice(null);
        }
      }
    } finally {
      setSavingCustomization(false);
    }
  };

  const handleSavePlayerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setEmailFormError(null);
    setActionError(null);

    const playerCheck = validateCleanPublicText(playerNameInput, 'Il Nome Player', 2, 40);
    if (!playerCheck.valid) {
      setEmailFormError(playerCheck.error ?? 'Nome player non valido.');
      return;
    }
    const cleanName = playerCheck.cleaned;

    const cleanEmail = emailInput.trim().toLowerCase();
    if (cleanEmail.length > 0 && (!isValidEmailAddress(cleanEmail) || cleanEmail.length > 120)) {
      setEmailFormError('Se inserisci una email, verifica che sia valida (es. nome@dominio.it), oppure lascia il campo vuoto.');
      return;
    }

    const profileRef = doc(db, 'playerProfiles', user.uid);
    const path = `playerProfiles/${user.uid}`;
    let opType = playerProfile ? OperationType.UPDATE : OperationType.CREATE;
    setSavingPlayerProfile(true);
    try {
      const emailHash = cleanEmail ? await hashEmailSha256(cleanEmail) : undefined;
      const existingSnap = await getDoc(profileRef);
      opType = existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE;

      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as Partial<PlayerProfileDoc>;
        await updateDoc(profileRef, {
          playerName: cleanName,
          contactEmail: cleanEmail ? cleanEmail : deleteField(),
          emailHash: emailHash ? emailHash : deleteField(),
          updatedAt: serverTimestamp(),
        });
        setPlayerProfile({
          uid: user.uid,
          playerName: cleanName,
          nickKey: existingData.nickKey ?? activePlayerSession?.nickKey,
          registrationNumber:
            existingData.registrationNumber ?? activePlayerSession?.registrationNumber,
          contactEmail: cleanEmail || undefined,
          emailHash,
        });
      } else {
        await setDoc(profileRef, {
          uid: user.uid,
          playerName: cleanName,
          ...(activePlayerSession
            ? {
                nickKey: activePlayerSession.nickKey,
                registrationNumber: activePlayerSession.registrationNumber,
              }
            : {}),
          ...(cleanEmail && emailHash ? { contactEmail: cleanEmail, emailHash } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setPlayerProfile({
          uid: user.uid,
          playerName: cleanName,
          nickKey: activePlayerSession?.nickKey,
          registrationNumber: activePlayerSession?.registrationNumber,
          contactEmail: cleanEmail || undefined,
          emailHash,
        });
      }
      saveDevicePlayerIdentity({
        playerName: cleanName,
        contactEmail: cleanEmail || undefined,
      });
      setPlayerProfileLoaded(true);
      setShowEmailFormModal(false);
      setStatusFeedback(
        cleanEmail
          ? `Profilo salvato: ${cleanName} (${cleanEmail}). Ora puoi iscrivere le tue squadre alle Coppe!`
          : `Profilo salvato: ${cleanName}. Ora puoi pubblicare e iscrivere le tue squadre alle Coppe anche senza account Google!`
      );
    } catch (err) {
      const friendly = reportFirestoreError(err, opType, path);
      setEmailFormError(friendly);
    } finally {
      setSavingPlayerProfile(false);
    }
  };

  const ensurePlayerProfileRegistered = (): PlayerProfileDoc | null => {
    if (!user) return null;
    if (!playerProfile) {
      setEmailFormError(null);
      setShowEmailFormModal(true);
      setStatusFeedback(
        'Imposta prima il tuo Nome Player (senza Google) per pubblicare e iscrivere le squadre alle Coppe.'
      );
      return null;
    }
    return playerProfile;
  };

  const publishSquadToFirestore = async (
    cycleNumber: number,
    entry: CupQualificationEntry,
    cfgOverride?: LocalCupCustomization
  ): Promise<boolean> => {
    if (!user) return false;
    const profile = ensurePlayerProfileRegistered();
    if (!profile) return false;

    const slotKey = getSlotKey(cycleNumber, entry.position);
    const cfg = cfgOverride ?? getEffectiveConfig(cycleNumber, entry);
    const squadId = resolveSquadDocId(user.uid, cycleNumber, entry.position);
    const cleanName = sanitizeCustomName(cfg.customName, entry.team.name);
    const ownerName = (profile.playerName || getPublicOwnerHandle(user)).slice(0, 40);
    const squadRef = doc(db, 'cupSquads', squadId);
    const path = `cupSquads/${squadId}`;
    let opType = OperationType.WRITE;

    setPublishingKey(slotKey);
    setStatusFeedback(null);
    setActionError(null);
    setCustomizeError(null);
    const squadAbilities = getTeamAbilityCounts(season.teamAbilities, entry.team.code);
    try {
      const existingSnap = await getDoc(squadRef);
      const createPayload = {
        ownerUid: user.uid,
        ownerName,
        ...(activeNickKey ? { ownerNickKey: activeNickKey } : {}),
        cycleNumber,
        cupTier: entry.cupTier,
        qualificationPos: entry.position,
        sourceTeamCode: entry.team.code,
        customName: cleanName,
        logoId: cfg.logoId,
        logoColor: cfg.logoColor,
        flagCode: cfg.flagCode,
        qualifiedLevel: entry.qualifiedLevel,
        isPublic: true,
        abilities: squadAbilities,
        ...(profile.emailHash ? { ownerEmailHash: profile.emailHash } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as Partial<RemoteCupSquad>;
        const ownerMatches =
          existingData.ownerUid === user.uid ||
          Boolean(activeNickKey && existingData.ownerNickKey === activeNickKey);
        const immutableMatches =
          ownerMatches &&
          existingData.cycleNumber === cycleNumber &&
          existingData.cupTier === entry.cupTier &&
          existingData.qualificationPos === entry.position &&
          existingData.sourceTeamCode === entry.team.code &&
          existingData.qualifiedLevel === entry.qualifiedLevel;

        if (immutableMatches) {
          opType = OperationType.UPDATE;
          await updateDoc(squadRef, {
            ownerName,
            customName: cleanName,
            logoId: cfg.logoId,
            logoColor: cfg.logoColor,
            flagCode: cfg.flagCode,
            isPublic: true,
            abilities: squadAbilities,
            ...(profile.emailHash ? { ownerEmailHash: profile.emailHash } : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          opType = OperationType.CREATE;
          await deleteDoc(squadRef);
          await setDoc(squadRef, createPayload);
        }
      } else {
        opType = OperationType.CREATE;
        await setDoc(squadRef, createPayload);
      }

      setStatusFeedback(
        `${cleanName} (${CUP_TIER_META[entry.cupTier].shortName} · Liv.${entry.qualifiedLevel}) pubblicata online per ${ownerName}.`
      );
      return true;
    } catch (err) {
      const friendly = reportFirestoreError(err, opType, path);
      setActionError(friendly);
      setCustomizeError(friendly);
      return false;
    } finally {
      setPublishingKey(null);
    }
  };

  const handlePublishAllCycleSquads = async () => {
    if (!user || !activeCycle?.isUnlocked) return;
    if (!ensurePlayerProfileRegistered()) return;
    setActionError(null);

    const firstUnrenamed = activeCycle.qualifiers.find(
      (entry) => !isEntryRenamed(activeCycle.cycleNumber, entry)
    );
    if (firstUnrenamed) {
      handleOpenCustomize(
        firstUnrenamed,
        `Obbligatorio modificare il nome di tutte le squadre qualificate prima della pubblicazione online (manca ${firstUnrenamed.team.name}).`
      );
      return;
    }

    let publishedCount = 0;
    for (const entry of activeCycle.qualifiers) {
      const ok = await publishSquadToFirestore(activeCycle.cycleNumber, entry);
      if (!ok) {
        return;
      }
      publishedCount += 1;
    }
    setStatusFeedback(
      `Tutte le ${publishedCount} squadre del Ciclo ${activeCycle.cycleNumber} rinominate e pubblicate per le Coppe.`
    );
  };

  const handleEnrollSquadInTournament = async (
    cycleNumber: number,
    entry: CupQualificationEntry,
    cfgOverride?: LocalCupCustomization
  ): Promise<boolean> => {
    if (!user) return false;
    const profile = ensurePlayerProfileRegistered();
    if (!profile) return false;

    const targetCycle = cycles.find((c) => c.cycleNumber === cycleNumber);
    if (!targetCycle?.isUnlocked) {
      setActionError('Completa prima il Campionato di Serie A della stagione per iscriverti.');
      return false;
    }

    const regState = getTierCupRegistrationState(
      cupTournaments,
      entry.cupTier,
      scheduleSnapshot,
      cupConfigState.maxTeamsPerCup
    );
    const targetMaxTeams = regState.maxTeams;
    if (!regState.isOpen) {
      setStatusFeedback(
        regState.reason === 'SATURATED_FULL'
          ? `Coppa ${CUP_TIER_META[entry.cupTier].name} satura (${targetMaxTeams}/${targetMaxTeams}): posti esauriti, chi arriva tardi non accede in questo ciclo.`
          : `Iscrizioni chiuse per ${CUP_TIER_META[entry.cupTier].name} in questo ciclo: chi arriva tardi non accede fino al prossimo ciclo bisettimanale.`
      );
      return false;
    }

    const cfg = cfgOverride ?? getEffectiveConfig(cycleNumber, entry);
    const cleanName = sanitizeCustomName(cfg.customName, entry.team.name);
    if (cleanName.toLowerCase() === entry.team.name.trim().toLowerCase()) {
      handleOpenCustomize(
        entry,
        `Obbligatorio cambiare il nome originale di ${entry.team.name} prima di iscriverla al Campionato Coppa.`
      );
      return false;
    }

    setBusyTournamentAction(true);
    setStatusFeedback(null);
    setActionError(null);
    try {
      const publishedOk = await publishSquadToFirestore(cycleNumber, entry, cfg);
      if (!publishedOk) return false;

      const squadId = resolveSquadDocId(user.uid, cycleNumber, entry.position);
      const ownerName = (profile.playerName || getPublicOwnerHandle(user)).slice(0, 40);

      const targetTournamentId = regState.openTournament
        ? regState.openTournament.id
        : `${entry.cupTier}_ed${regState.nextEditionNumber}`;
      const targetEdition = regState.openTournament
        ? regState.openTournament.editionNumber
        : regState.nextEditionNumber;

      const tournamentRef = doc(db, 'cupTournaments', targetTournamentId);
      const entryRef = doc(db, 'cupTournaments', targetTournamentId, 'entries', squadId);
      const squadAbilities = getTeamAbilityCounts(season.teamAbilities, entry.team.code);

      let result: { enrolledOrder: number; started: boolean; maxTeams: number } | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        let preFetchedEntries: CupTournamentEntryDoc[] = [];
        if (
          attempt > 0 ||
          (regState.openTournament && regState.openTournament.enrolledCount >= targetMaxTeams - 2)
        ) {
          const snapEntries = await getDocs(
            collection(db, 'cupTournaments', targetTournamentId, 'entries')
          );
          preFetchedEntries = snapEntries.docs.map((d) => ({
            ...(d.data() as CupTournamentEntryDoc),
            id: d.id,
            squadId: d.id,
          }));
        }

        try {
          result = await runTransaction(db, async (tx) => {
            const entrySnap = await tx.get(entryRef);
            if (entrySnap.exists()) {
              throw new Error('ALREADY_ENROLLED');
            }
            const tSnap = await tx.get(tournamentRef);

            if (!tSnap.exists()) {
              const enrolledOrder = 1;
              const configuredCap = Math.max(2, Math.min(CUP_MAX_TEAMS, cupConfigState.maxTeamsPerCup));
              tx.set(entryRef, {
                tournamentId: targetTournamentId,
                cupTier: entry.cupTier,
                isPublic: true,
                squadId,
                ownerUid: user.uid,
                ownerName,
                ...(activeNickKey ? { ownerNickKey: activeNickKey } : {}),
                ...(profile.emailHash ? { ownerEmailHash: profile.emailHash } : {}),
                customName: cleanName,
                logoId: cfg.logoId,
                logoColor: cfg.logoColor,
                flagCode: cfg.flagCode,
                sourceTeamCode: entry.team.code,
                qualifiedLevel: entry.qualifiedLevel,
                enrolledOrder,
                abilities: squadAbilities,
                createdAt: serverTimestamp(),
              });

              tx.set(tournamentRef, {
                cupTier: entry.cupTier,
                editionNumber: targetEdition,
                status: 'REGISTRATION',
                isPublic: true,
                maxTeams: configuredCap,
                enrolledCount: 1,
                playInPlayedCount: 0,
                r32PlayedCount: 0,
                r16PlayedCount: 0,
                qfPlayedCount: 0,
                sfPlayedCount: 0,
                finalPlayedCount: 0,
                roundDeadlineMs: 0,
                playInTeams: [],
                r32Teams: [],
                r16Teams: [],
                qfTeams: [],
                sfTeams: [],
                finalTeams: [],
                lastEnrolledSquadId: squadId,
                lastCompletedFixtureId: '',
                championSquadId: '',
                championName: '',
                championUid: '',
                championFlagCode: '',
                championLogoId: '',
                championLogoColor: '',
                createdByUid: user.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });

              return { enrolledOrder, started: false, maxTeams: configuredCap };
            }

            const tData = tSnap.data() as CupTournamentDoc;
            const effectiveMax = Math.max(2, Math.min(CUP_MAX_TEAMS, tData.maxTeams || targetMaxTeams));
            if (tData.status !== 'REGISTRATION' || tData.enrolledCount >= effectiveMax) {
              throw new Error('TOURNAMENT_FULL');
            }

            const enrolledOrder = tData.enrolledCount + 1;
            const becomesFull = enrolledOrder === effectiveMax;

            const newEntryPayload: CupTournamentEntryDoc = {
              id: squadId,
              tournamentId: targetTournamentId,
              cupTier: entry.cupTier,
              isPublic: true,
              squadId,
              ownerUid: user.uid,
              ownerName,
              ...(activeNickKey ? { ownerNickKey: activeNickKey } : {}),
              ...(profile.emailHash ? { ownerEmailHash: profile.emailHash } : {}),
              customName: cleanName,
              logoId: cfg.logoId,
              logoColor: cfg.logoColor,
              flagCode: cfg.flagCode,
              sourceTeamCode: entry.team.code,
              qualifiedLevel: entry.qualifiedLevel,
              enrolledOrder,
              abilities: squadAbilities,
            };

            let initialStage: ReturnType<typeof buildInitialKnockoutStage> = null;
            if (becomesFull) {
              if (preFetchedEntries.length !== tData.enrolledCount) {
                throw new Error('RETRY_SATURATION');
              }
              initialStage = buildInitialKnockoutStage([
                ...preFetchedEntries,
                newEntryPayload,
              ]);
              if (!initialStage) {
                throw new Error('RETRY_SATURATION');
              }
            }

            tx.set(entryRef, {
              ...newEntryPayload,
              createdAt: serverTimestamp(),
            });

            if (becomesFull && initialStage) {
              tx.update(tournamentRef, {
                enrolledCount: enrolledOrder,
                status: initialStage.status,
                roundDeadlineMs: computeCupStageDeadlineMs(Date.now()),
                [initialStage.teamsField]: initialStage.teamIds,
                lastEnrolledSquadId: squadId,
                updatedAt: serverTimestamp(),
              });
            } else {
              tx.update(tournamentRef, {
                enrolledCount: enrolledOrder,
                status: 'REGISTRATION',
                roundDeadlineMs: 0,
                lastEnrolledSquadId: squadId,
                updatedAt: serverTimestamp(),
              });
            }

            return { enrolledOrder, started: becomesFull, maxTeams: effectiveMax };
          });
          break;
        } catch (innerErr) {
          if (innerErr instanceof Error && innerErr.message === 'RETRY_SATURATION' && attempt === 0) {
            continue;
          }
          throw innerErr;
        }
      }

      if (!result) return false;
      setSelectedTournamentTier(entry.cupTier);
      setSelectedTournamentId(targetTournamentId);
      setOnlineTab('TOURNAMENTS');
      setStatusFeedback(
        result.started
          ? `${cleanName} è la ${result.maxTeams}ª squadra iscritta! Coppa satura (${result.maxTeams}/${result.maxTeams}): parte il tabellone ad eliminazione diretta fino a Domenica 23:59:59.`
          : `${cleanName} iscritta (#${result.enrolledOrder}/${result.maxTeams}) in ${CUP_TIER_META[entry.cupTier].name} Ed. #${targetEdition} (Player: ${ownerName}).`
      );
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'ALREADY_ENROLLED') {
        setStatusFeedback('Questa squadra è già iscritta in questa edizione della Coppa.');
      } else if (msg === 'TOURNAMENT_FULL' || msg === 'RETRY_SATURATION') {
        setStatusFeedback(
          `Capienza massima raggiunta (${targetMaxTeams}/${targetMaxTeams} squadre)! Le iscrizioni sono chiuse per questo ciclo: chi arriva tardi non ha accesso alle Coppe.`
        );
      } else {
        const friendly = reportFirestoreError(err, OperationType.WRITE, 'cupTournaments');
        setActionError(friendly);
        setCustomizeError(friendly);
      }
      return false;
    } finally {
      setBusyTournamentAction(false);
    }
  };

  const handleCompleteTournamentHomeFixture = async (
    tournament: CupTournamentDoc,
    fixture: PlannedCupFixture,
    homeScore: number,
    awayScore: number
  ) => {
    if (!user) return;
    const tournamentRef = doc(db, 'cupTournaments', tournament.id);
    const fixtureRef = doc(db, 'cupTournaments', tournament.id, 'fixtures', fixture.fixtureId);
    const path = `cupTournaments/${tournament.id}/fixtures/${fixture.fixtureId}`;

    setBusyTournamentAction(true);
    setActionError(null);
    try {
      await runTransaction(db, async (tx) => {
        const fSnap = await tx.get(fixtureRef);
        if (fSnap.exists()) return;

        const tSnap = await tx.get(tournamentRef);
        if (!tSnap.exists()) throw new Error('TOURNAMENT_NOT_FOUND');
        const tData = tSnap.data() as CupTournamentDoc;

        const counterField =
          tData.status === 'KO_PLAYIN'
            ? 'playInPlayedCount'
            : tData.status === 'KO_R32'
            ? 'r32PlayedCount'
            : tData.status === 'KO_R16'
            ? 'r16PlayedCount'
            : tData.status === 'KO_QF'
            ? 'qfPlayedCount'
            : tData.status === 'KO_SF'
            ? 'sfPlayedCount'
            : 'finalPlayedCount';
        const prevCount = tData[counterField] ?? 0;

        tx.set(fixtureRef, {
          tournamentId: tournament.id,
          cupTier: tournament.cupTier,
          isPublic: true,
          stage: fixture.stage,
          round: fixture.round,
          bracketSlot: fixture.bracketSlot,
          leg: fixture.leg,
          homeSquadId: fixture.home.squadId,
          homeUid: fixture.home.ownerUid,
          homeName: fixture.home.customName,
          homeLevel: fixture.home.qualifiedLevel,
          awaySquadId: fixture.away.squadId,
          awayUid: fixture.away.ownerUid,
          awayName: fixture.away.customName,
          awayLevel: fixture.away.qualifiedLevel,
          status: 'FINISHED',
          homeScore,
          awayScore,
          turnCount: NUMERATORE_TOTAL_TILES,
          playedByUid: user.uid,
          playedAt: serverTimestamp(),
        });

        tx.update(tournamentRef, {
          [counterField]: prevCount + 1,
          lastCompletedFixtureId: fixture.fixtureId,
          updatedAt: serverTimestamp(),
        });
      });
      onRecordCupMatches?.([
        {
          key: `tour:${tournament.id}:${fixture.fixtureId}`,
          homeCode: fixture.home.sourceTeamCode,
          awayCode: fixture.away.sourceTeamCode,
        },
      ]);
      setStatusFeedback(
        `Risultato online registrato: ${fixture.home.customName} ${homeScore} - ${awayScore} ${fixture.away.customName}.`
      );
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.WRITE, path));
    } finally {
      setBusyTournamentAction(false);
    }
  };

  const handleAdvanceTournamentStage = async (
    tournament: CupTournamentDoc,
    decision: NonNullable<ReturnType<typeof buildNextKnockoutStage>>
  ) => {
    if (!user) return;
    const tournamentRef = doc(db, 'cupTournaments', tournament.id);
    const path = `cupTournaments/${tournament.id}`;
    const sundayDeadlineMs = computeCupStageDeadlineMs(Date.now());

    setBusyTournamentAction(true);
    setActionError(null);
    try {
      await runTransaction(db, async (tx) => {
        const tSnap = await tx.get(tournamentRef);
        if (!tSnap.exists()) return;
        const tData = tSnap.data() as CupTournamentDoc;

        if (decision.nextStatus === 'FINISHED' && tData.status === 'KO_FINAL') {
          const c = decision.champion;
          const entryRef = doc(db, 'cupTournaments', tournament.id, 'entries', c.squadId);
          const entrySnap = await tx.get(entryRef);
          const entryData = entrySnap.exists()
            ? (entrySnap.data() as Partial<CupTournamentEntryDoc>)
            : null;
          const authoritativeOwnerUid = entryData?.ownerUid || c.ownerUid;
          const safeChampionName = sanitizeCustomName(
            c.customName || entryData?.customName || 'Campione',
            'Campione'
          );
          const safeLogoId = /^[a-z0-9_-]{2,24}$/.test(c.logoId)
            ? c.logoId
            : 'shield-classic';
          const safeLogoColor = /^#[0-9A-Fa-f]{6}$/.test(c.logoColor)
            ? c.logoColor
            : '#F59E0B';
          const safeFlagCode = /^[A-Z]{3}$/.test(c.flagCode)
            ? c.flagCode
            : entryData?.flagCode || 'ITA';

          tx.update(tournamentRef, {
            status: 'FINISHED',
            championSquadId: c.squadId,
            championName: safeChampionName,
            championUid: authoritativeOwnerUid,
            championFlagCode: safeFlagCode,
            championLogoId: safeLogoId,
            championLogoColor: safeLogoColor,
            updatedAt: serverTimestamp(),
          });
          return;
        }

        const expectedPrior: Record<string, CupTournamentDoc['status']> = {
          KO_R32: 'KO_PLAYIN',
          KO_R16: 'KO_R32',
          KO_QF: 'KO_R16',
          KO_SF: 'KO_QF',
          KO_FINAL: 'KO_SF',
        };
        if (
          decision.nextStatus !== 'FINISHED' &&
          tData.status === expectedPrior[decision.nextStatus]
        ) {
          tx.update(tournamentRef, {
            status: decision.nextStatus,
            roundDeadlineMs: sundayDeadlineMs,
            ...decision.updatePayload,
            updatedAt: serverTimestamp(),
          });
        }
      });
      setStatusFeedback(
        decision.nextStatus === 'FINISHED'
          ? `${decision.champion.customName} proclamato Campione della ${CUP_TIER_META[tournament.cupTier].name}!`
          : `Turno successivo avviato fino a ${formatRomeDateTime(sundayDeadlineMs)} (ora italiana).`
      );
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.UPDATE, path));
    } finally {
      setBusyTournamentAction(false);
    }
  };

  const handleSettleExpiredTournament = async (tournament: CupTournamentDoc) => {
    if (!user) return;
    const tournamentRef = doc(db, 'cupTournaments', tournament.id);
    const path = `cupTournaments/${tournament.id}`;
    setBusyTournamentAction(true);
    setActionError(null);
    try {
      const [entriesSnap, fixturesSnap, latestTourSnap] = await Promise.all([
        getDocs(collection(db, 'cupTournaments', tournament.id, 'entries')),
        getDocs(collection(db, 'cupTournaments', tournament.id, 'fixtures')),
        getDoc(tournamentRef),
      ]);
      if (!latestTourSnap.exists()) return;

      const freshEntries: CupTournamentEntryDoc[] = entriesSnap.docs.map((d) => ({
        ...(d.data() as CupTournamentEntryDoc),
        id: d.id,
        squadId: d.id,
      }));
      const playedMap = new Map<string, CupTournamentFixtureDoc>();
      for (const d of fixturesSnap.docs) {
        playedMap.set(d.id, { ...(d.data() as CupTournamentFixtureDoc), id: d.id });
      }

      const settleAtMs = Date.now();
      let currentDoc: CupTournamentDoc = {
        ...(latestTourSnap.data() as CupTournamentDoc),
        id: latestTourSnap.id,
      };
      const pastDeadlineMs = Math.max(
        settleAtMs - 5 * 24 * 60 * 60 * 1000,
        (currentDoc.roundDeadlineMs || settleAtMs - 60000) < settleAtMs
          ? currentDoc.roundDeadlineMs
          : settleAtMs - 60000
      );

      let safetySteps = 0;
      let proclaimedChampionName = '';

      while (currentDoc.status !== 'FINISHED' && currentDoc.status !== 'REGISTRATION' && safetySteps < 8) {
        safetySteps += 1;
        const decision = buildNextKnockoutStage(
          currentDoc,
          freshEntries,
          playedMap,
          settleAtMs,
          pastDeadlineMs
        );
        if (!decision) break;

        if (decision.nextStatus === 'FINISHED') {
          const c = decision.champion;
          const safeChampionName = sanitizeCustomName(c.customName || 'Campione', 'Campione');
          const safeLogoId = /^[a-z0-9_-]{2,24}$/.test(c.logoId)
            ? c.logoId
            : 'shield-classic';
          const safeLogoColor = /^#[0-9A-Fa-f]{6}$/.test(c.logoColor)
            ? c.logoColor
            : '#F59E0B';
          const safeFlagCode = /^[A-Z]{3}$/.test(c.flagCode) ? c.flagCode : 'ITA';

          await runTransaction(db, async (tx) => {
            const snap = await tx.get(tournamentRef);
            if (!snap.exists()) return;
            const tData = snap.data() as CupTournamentDoc;
            if (tData.status !== 'KO_FINAL') return;
            const entryRef = doc(db, 'cupTournaments', tournament.id, 'entries', c.squadId);
            const entrySnap = await tx.get(entryRef);
            const entryData = entrySnap.exists()
              ? (entrySnap.data() as Partial<CupTournamentEntryDoc>)
              : null;
            tx.update(tournamentRef, {
              status: 'FINISHED',
              championSquadId: c.squadId,
              championName: safeChampionName,
              championUid: entryData?.ownerUid || c.ownerUid,
              championFlagCode: safeFlagCode,
              championLogoId: safeLogoId,
              championLogoColor: safeLogoColor,
              updatedAt: serverTimestamp(),
            });
          });
          proclaimedChampionName = safeChampionName;
          currentDoc = {
            ...currentDoc,
            status: 'FINISHED',
            championName: safeChampionName,
          };
        } else {
          const prevStatus = currentDoc.status;
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(tournamentRef);
            if (!snap.exists()) return;
            const tData = snap.data() as CupTournamentDoc;
            if (tData.status !== prevStatus) return;
            tx.update(tournamentRef, {
              status: decision.nextStatus,
              roundDeadlineMs: pastDeadlineMs,
              ...decision.updatePayload,
              updatedAt: serverTimestamp(),
            });
          });
          currentDoc = {
            ...currentDoc,
            status: decision.nextStatus,
            roundDeadlineMs: pastDeadlineMs,
            ...decision.updatePayload,
          };
        }
      }

      if (proclaimedChampionName) {
        setStatusFeedback(
          `Scadenza Domenica 23:59:59 applicata (0-3 alle partite non giocate): ${proclaimedChampionName} proclamato Campione della ${CUP_TIER_META[tournament.cupTier].name}!`
        );
      }
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.UPDATE, path));
    } finally {
      setBusyTournamentAction(false);
    }
  };

  const handleCreateOpenMatch = async () => {
    if (!user || !creatingMatchSquadId) return;
    if (isRenameGateBlockingPlay) {
      setStatusFeedback(
        `Finestra 24h cambio nomi in corso: le sfide Coppa apriranno dalle 24:00 di Lunedì (${formatRomeDateTime(scheduleSnapshot.cupPlayStartMs)}).`
      );
      return;
    }
    if (!ensurePlayerProfileRegistered()) return;
    const squad = myPublishedSquads.find((s) => s.id === creatingMatchSquadId);
    if (!squad) return;

    const liveHomeAbilities = season.teamAbilities?.[squad.sourceTeamCode]
      ? getTeamAbilityCounts(season.teamAbilities, squad.sourceTeamCode)
      : squad.abilities
      ? normalizeTeamAbilityCounts(squad.abilities)
      : { ...ZERO_TEAM_ABILITY_COUNTS };

    const matchId = `m_${Date.now()}_${user.uid.slice(0, 6)}`;
    const path = `cupMatches/${matchId}`;
    setBusyMatchAction(true);
    setActionError(null);
    try {
      await setDoc(doc(db, 'cupMatches', matchId), {
        cupTier: squad.cupTier,
        status: 'OPEN',
        isPublic: true,
        homeUid: user.uid,
        homeOwnerName: (playerProfile?.playerName || getPublicOwnerHandle(user)).slice(0, 40),
        ...(activeNickKey ? { homeNickKey: activeNickKey } : {}),
        homeSquadId: squad.id,
        homeName: squad.customName,
        homeLogoId: squad.logoId,
        homeLogoColor: squad.logoColor,
        homeFlagCode: squad.flagCode,
        homeLevel: squad.qualifiedLevel,
        homeAbilities: liveHomeAbilities,
        awayUid: '',
        awayOwnerName: '',
        awaySquadId: '',
        awayName: '',
        awayLogoId: '',
        awayLogoColor: '',
        awayFlagCode: '',
        awayLevel: 0,
        drawnTileIds: [],
        cursorPos: 0,
        nextDirection: 'RIGHT',
        activeTurnSide: 'HOME',
        homeScore: 0,
        awayScore: 0,
        turnCount: 0,
        lastMoveValue: -1,
        lastMoveDir: 'NONE',
        lastMoveFrom: 0,
        lastMoveTo: 0,
        lastGoalSide: 'NONE',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setOnlineTab('MATCHES');
      setStatusFeedback(`Sfida pubblica creata con ${squad.customName} (${CUP_TIER_META[squad.cupTier].name}).`);
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.CREATE, path));
    } finally {
      setBusyMatchAction(false);
    }
  };

  const handleOpenJoinModal = (match: RemoteCupMatch) => {
    if (isRenameGateBlockingPlay) {
      setStatusFeedback(
        `Finestra 24h cambio nomi in corso: le partite Coppa apriranno dalle 24:00 di Lunedì (${formatRomeDateTime(scheduleSnapshot.cupPlayStartMs)}).`
      );
      return;
    }
    if (!ensurePlayerProfileRegistered()) return;
    const eligible = myPublishedSquads.filter((s) => s.cupTier === match.cupTier);
    setJoiningMatch(match);
    setSelectedJoinSquadId(eligible[0]?.id ?? '');
  };

  const handleConfirmJoinMatch = async () => {
    if (!user || !joiningMatch || !selectedJoinSquadId) return;
    const squad = myPublishedSquads.find(
      (s) => s.id === selectedJoinSquadId && s.cupTier === joiningMatch.cupTier
    );
    if (!squad) return;

    const liveAwayAbilities = season.teamAbilities?.[squad.sourceTeamCode]
      ? getTeamAbilityCounts(season.teamAbilities, squad.sourceTeamCode)
      : squad.abilities
      ? normalizeTeamAbilityCounts(squad.abilities)
      : { ...ZERO_TEAM_ABILITY_COUNTS };

    const path = `cupMatches/${joiningMatch.id}`;
    setBusyMatchAction(true);
    setActionError(null);
    try {
      await updateDoc(doc(db, 'cupMatches', joiningMatch.id), {
        awayUid: user.uid,
        awayOwnerName: (playerProfile?.playerName || getPublicOwnerHandle(user)).slice(0, 40),
        ...(activeNickKey ? { awayNickKey: activeNickKey } : {}),
        awaySquadId: squad.id,
        awayName: squad.customName,
        awayLogoId: squad.logoId,
        awayLogoColor: squad.logoColor,
        awayFlagCode: squad.flagCode,
        awayLevel: squad.qualifiedLevel,
        awayAbilities: liveAwayAbilities,
        status: 'IN_PROGRESS',
        updatedAt: serverTimestamp(),
      });
      playWhistleSound(muted);
      setActiveMatchId(joiningMatch.id);
      setJoiningMatch(null);
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.UPDATE, path));
    } finally {
      setBusyMatchAction(false);
    }
  };

  const handleDeleteOpenMatch = async (matchId: string) => {
    if (!user) return;
    const path = `cupMatches/${matchId}`;
    setBusyMatchAction(true);
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'cupMatches', matchId));
      if (activeMatchId === matchId) {
        setActiveMatchId(null);
      }
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.DELETE, path));
    } finally {
      setBusyMatchAction(false);
    }
  };

  const handleDrawOnlineTurn = async () => {
    if (!user || !activeMatch || activeMatch.status !== 'IN_PROGRESS') return;

    const isHomeMine =
      user.uid === activeMatch.homeUid ||
      Boolean(activeNickKey && activeMatch.homeNickKey === activeNickKey);
    const isAwayMine =
      user.uid === activeMatch.awayUid ||
      Boolean(activeNickKey && activeMatch.awayNickKey === activeNickKey);
    const isMyTurn =
      (activeMatch.activeTurnSide === 'HOME' && isHomeMine) ||
      (activeMatch.activeTurnSide === 'AWAY' && isAwayMine);
    if (!isMyTurn) return;

    const baseDeck = createBaseDeckList();
    const drawnSet = new Set(activeMatch.drawnTileIds);
    const available = baseDeck.filter((t) => !drawnSet.has(t.id));
    if (available.length === 0) return;

    const chosenTile = available[Math.floor(Math.random() * available.length)];
    const currentDir = activeMatch.nextDirection;
    const startPos = activeMatch.cursorPos;

    const { homePitchLevel, awayPitchLevel } = resolveMatchPitchLevels(
      activeMatch.homeLevel as TeamLevel,
      (activeMatch.awayLevel || 1) as TeamLevel
    );
    const leftDefLimit = LEVEL_CONFIG[homePitchLevel].defensiveLimit;
    const rightDefLimit = LEVEL_CONFIG[awayPitchLevel].defensiveLimit;

    const replay = replayOnlineCupSpecials({
      matchId: activeMatch.id,
      drawnTileIds: activeMatch.drawnTileIds,
      getTileValue: getTileValueById,
      leftDefLimit,
      rightDefLimit,
      totalTiles: NUMERATORE_TOTAL_TILES,
      quotas: activeMatchQuotas,
    });

    const activeMarkers = replay.specialPlan[activeMatch.turnCount] ?? null;
    const isInsideAction = replay.actionPassesLeft > 0;
    const physics1 = resolveMatchMovePhysics({
      startPos,
      drawnValue: chosenTile.value,
      direction: currentDir,
      leftDefLimit,
      rightDefLimit,
      markers: activeMarkers,
      suppressActionTrigger: isInsideAction,
    });

    const availableAfter1 = available.filter((t) => t.id !== chosenTile.id);
    const nextTurnSide = activeMatch.activeTurnSide === 'HOME' ? 'AWAY' : 'HOME';

    let finalDrawnIds = [...activeMatch.drawnTileIds, chosenTile.id];
    let finalTurnCount = activeMatch.turnCount + 1;
    let finalCursorPos = physics1.nextCursorPos;
    let finalLastMoveValue = chosenTile.value;
    let finalLastMoveFrom = startPos;
    let finalLastMoveTo = physics1.visualTarget;
    let finalGoalSide: 'NONE' | 'HOME' | 'AWAY' =
      physics1.goalBy === 'LEFT'
        ? 'HOME'
        : physics1.goalBy === 'RIGHT'
        ? 'AWAY'
        : 'NONE';

    if (physics1.longShotTriggered && availableAfter1.length > 0) {
      const followUpTile =
        availableAfter1[Math.floor(Math.random() * availableAfter1.length)];
      const followUpMarkers = getLongShotFollowUpMarkers(
        activeMarkers,
        replay.specialPlan[activeMatch.turnCount + 1] ?? null
      );
      const physics2 = resolveMatchMovePhysics({
        startPos: physics1.nextCursorPos,
        drawnValue: followUpTile.value,
        direction: currentDir,
        leftDefLimit,
        rightDefLimit,
        markers: followUpMarkers,
        suppressActionTrigger: true,
      });

      finalDrawnIds = [...finalDrawnIds, followUpTile.id];
      finalTurnCount = activeMatch.turnCount + 2;
      finalCursorPos = physics2.nextCursorPos;
      finalLastMoveValue = followUpTile.value;
      finalLastMoveFrom = physics1.visualTarget;
      finalLastMoveTo = physics2.visualTarget;
      finalGoalSide =
        physics2.goalBy === 'LEFT'
          ? 'HOME'
          : physics2.goalBy === 'RIGHT'
          ? 'AWAY'
          : 'NONE';
    }

    const replayAfter = replayOnlineCupSpecials({
      matchId: activeMatch.id,
      drawnTileIds: finalDrawnIds,
      getTileValue: getTileValueById,
      leftDefLimit,
      rightDefLimit,
      totalTiles: NUMERATORE_TOTAL_TILES,
      quotas: activeMatchQuotas,
    });

    const nextHomeScore = activeMatch.homeScore + (finalGoalSide === 'HOME' ? 1 : 0);
    const nextAwayScore = activeMatch.awayScore + (finalGoalSide === 'AWAY' ? 1 : 0);
    const nextStatus = finalTurnCount >= NUMERATORE_TOTAL_TILES ? 'FINISHED' : 'IN_PROGRESS';

    const path = `cupMatches/${activeMatch.id}`;
    setBusyMatchAction(true);
    setActionError(null);
    try {
      await updateDoc(doc(db, 'cupMatches', activeMatch.id), {
        drawnTileIds: finalDrawnIds,
        cursorPos: finalCursorPos,
        nextDirection: replayAfter.nextDirection,
        activeTurnSide: nextStatus === 'FINISHED' ? activeMatch.activeTurnSide : nextTurnSide,
        homeScore: nextHomeScore,
        awayScore: nextAwayScore,
        turnCount: finalTurnCount,
        lastMoveValue: finalLastMoveValue,
        lastMoveDir: currentDir,
        lastMoveFrom: finalLastMoveFrom,
        lastMoveTo: finalLastMoveTo,
        lastGoalSide: finalGoalSide,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.UPDATE, path));
    } finally {
      setBusyMatchAction(false);
    }
  };

  const handleGuestLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    signedOutManuallyRef.current = false;
    setManualSignOut(false);
    try {
      await signInAsGuest();
      void preloadGoalAudio();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    signedOutManuallyRef.current = false;
    setManualSignOut(false);
    try {
      // Trigger signInWithPopup / linkWithPopup immediately on user tap
      await signInWithGoogle();
      void preloadGoalAudio();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleRedirectLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    signedOutManuallyRef.current = false;
    setManualSignOut(false);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    stopAllMatchSounds();
    signedOutManuallyRef.current = true;
    setManualSignOut(true);
    setActiveMatchId(null);
    await signOutUser();
  };

  const filteredMatches = useMemo(() => {
    if (activeTierFilter === 'ALL') return resolvedPublicMatches;
    return resolvedPublicMatches.filter((m) => m.cupTier === activeTierFilter);
  }, [resolvedPublicMatches, activeTierFilter]);

  const filteredPublicSquads = useMemo(() => {
    if (activeTierFilter === 'ALL') return publicSquads;
    return publicSquads.filter((s) => s.cupTier === activeTierFilter);
  }, [publicSquads, activeTierFilter]);

  // Build synthetic Team objects & Numeratore tiles for the active online match arena
  const arenaData = useMemo(() => {
    if (!activeMatch || activeMatch.status === 'OPEN') return null;

    const homeTeamObj: Team = {
      rank: 1,
      code: activeMatch.homeFlagCode,
      name: activeMatch.homeName,
      level: activeMatch.homeLevel as TeamLevel,
      confederation: 'UEFA',
    };
    const awayTeamObj: Team = {
      rank: 2,
      code: activeMatch.awayFlagCode || 'ARG',
      name: activeMatch.awayName || 'Ospite',
      level: (activeMatch.awayLevel || 1) as TeamLevel,
      confederation: 'UEFA',
    };

    const { homePitchLevel, awayPitchLevel } = resolveMatchPitchLevels(
      homeTeamObj.level,
      awayTeamObj.level
    );

    const tiles = createBaseDeckList();
    activeMatch.drawnTileIds.forEach((tileId, idx) => {
      const target = tiles.find((t) => t.id === tileId);
      if (target) {
        target.drawn = true;
        target.drawnAtTurn = idx + 1;
      }
    });

    const lastDrawnTileId =
      activeMatch.drawnTileIds.length > 0
        ? activeMatch.drawnTileIds[activeMatch.drawnTileIds.length - 1]
        : null;

    const isHomeMine =
      Boolean(user) &&
      (user?.uid === activeMatch.homeUid ||
        Boolean(activeNickKey && activeMatch.homeNickKey === activeNickKey));
    const isAwayMine =
      Boolean(user) &&
      (user?.uid === activeMatch.awayUid ||
        Boolean(activeNickKey && activeMatch.awayNickKey === activeNickKey));
    const isMyTurn =
      Boolean(user) &&
      activeMatch.status === 'IN_PROGRESS' &&
      ((activeMatch.activeTurnSide === 'HOME' && isHomeMine) ||
        (activeMatch.activeTurnSide === 'AWAY' && isAwayMine));

    const replay = replayOnlineCupSpecials({
      matchId: activeMatch.id,
      drawnTileIds: activeMatch.drawnTileIds,
      getTileValue: getTileValueById,
      leftDefLimit: LEVEL_CONFIG[homePitchLevel].defensiveLimit,
      rightDefLimit: LEVEL_CONFIG[awayPitchLevel].defensiveLimit,
      totalTiles: NUMERATORE_TOTAL_TILES,
      quotas: activeMatchQuotas,
    });
    const activeSpecialMarkers =
      activeMatch.status === 'IN_PROGRESS' && activeMatch.turnCount < replay.specialPlan.length
        ? replay.specialPlan[activeMatch.turnCount] ?? null
        : null;
    const specialCounts = getRemainingSpecialCounts(replay.specialPlan, activeMatch.turnCount);

    const lastPhysics = replay.lastPhysics;
    const prevLongShotTriggered = Boolean(replay.prevPhysics?.longShotTriggered);

    const lastMove =
      activeMatch.lastMoveDir !== 'NONE' && activeMatch.lastMoveValue >= 0
        ? {
            from: activeMatch.lastMoveFrom,
            to: activeMatch.lastMoveTo,
            value: activeMatch.lastMoveValue,
            effectiveValue: lastPhysics?.effectiveValue ?? activeMatch.lastMoveValue,
            direction: activeMatch.lastMoveDir as Direction,
            volleyTriggered: lastPhysics?.volleyTriggered ?? false,
            keeperSaved: lastPhysics?.keeperSaved ?? false,
            defenderCleared: lastPhysics?.defenderCleared ?? false,
            defenderCellHit: lastPhysics?.defenderCellHit ?? null,
            longShotTriggered: prevLongShotTriggered,
            longShotCellHit: replay.prevPhysics?.longShotCellHit ?? null,
            actionTriggered: lastPhysics?.actionTriggered ?? false,
            actionCellHit: lastPhysics?.actionCellHit ?? null,
            actionInterrupted: replay.lastActionInterrupted,
          }
        : null;

    return {
      homeTeamObj,
      awayTeamObj,
      homePitchLevel,
      awayPitchLevel,
      tiles,
      lastDrawnTileId,
      isMyTurn,
      lastMove,
      activeSpecialMarkers,
      actionPassesLeft: replay.actionPassesLeft,
      specialCounts,
      matchQuotas: activeMatchQuotas,
      specialPlan: replay.specialPlan,
      timeline: replay.timeline,
    };
  }, [activeMatch, activeMatchQuotas, user, activeNickKey]);

  return (
    <div className="space-y-5">
      {/* Header & Online Auth Gate (ONLY page connected online) */}
      <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-amber-400 shrink-0" />
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white">
                Qualificazioni Coppe Online
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Calendario bisettimanale (ora italiana): Settimana 1 Campionato (Lun 08:00–Dom 23:59), Dom 24:00 24h Cambio Nome obbligatorio delle 6 qualificate di Serie A a{' '}
              <strong className="text-amber-300">Golden (1°–2°)</strong>,{' '}
              <strong className="text-slate-200">Silver (3°–4°)</strong> e{' '}
              <strong className="text-orange-300">Bronze (5°–6°)</strong> (max 40 posti per Coppa in ordine di iscrizione), Settimana 2 Coppe ad eliminazione diretta fino a Dom 23:59:59.
            </p>
          </div>

          {/* Device Player Profile & Optional Google Link Box */}
          <div className="bg-[#0D1520] border border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            {user ? (
              <>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-white flex flex-wrap items-center gap-1.5">
                      {(playerProfile?.registrationNumber ?? activePlayerSession?.registrationNumber) && (
                        <span className="font-mono font-bold text-amber-300">
                          #{playerProfile?.registrationNumber ?? activePlayerSession?.registrationNumber}
                        </span>
                      )}
                      <span>
                        {playerProfile?.playerName || activePlayerSession?.nick || getPublicOwnerHandle(user)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-emerald-300">
                      {playerProfile
                        ? `Iscritti globali: ${totalRegisteredPlayers} (max ${cupConfigState.maxTeamsPerCup}/Coppa) · ${myPublishedSquads.length} squadre registrate`
                        : 'Imposta il tuo Nome Player per giocare le Coppe'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailFormError(null);
                      setShowEmailFormModal(true);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      playerProfile
                        ? 'border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {playerProfile ? 'Profilo Player' : 'Imposta Nome Player'}
                  </button>
                  {user.isAnonymous && (
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={authLoading}
                      title="Opzionale: collega Google per ritrovare le squadre su altri dispositivi"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-700 text-xs font-medium text-slate-300 transition-colors cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Collega Google (Opz.)
                    </button>
                  )}
                  {!user.isAnonymous && (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Esci
                    </button>
                  )}
                  {onOpenAdminConsole && (
                    <button
                      type="button"
                      onClick={onOpenAdminConsole}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-amber-400 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-sm shadow-rose-900/40 transition-all cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5 shrink-0" />
                      Console Admin
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Accesso Coppe Senza Account Google
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Entra subito con il tuo dispositivo (Google resta facoltativo)
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGuestLogin}
                    disabled={authLoading}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    {authLoading ? 'Collegamento...' : 'Entra nelle Coppe'}
                  </button>
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={authLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 disabled:opacity-60 text-slate-200 font-medium text-xs transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Google (Opz.)
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {user && playerProfileLoaded && !playerProfile && (
          <div className="px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-400/50 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="text-amber-300">Nome Player per le Coppe:</strong>{' '}
              scegli il tuo <strong className="text-white">Nome Player</strong> prima di iscrivere le squadre alle Coppe (non serve alcun account Google; l’email è facoltativa).
            </div>
            <button
              type="button"
              onClick={() => {
                setEmailFormError(null);
                setShowEmailFormModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Imposta Nome Player
            </button>
          </div>
        )}

        {authError && (
          <div className="px-3.5 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200 flex flex-wrap items-center justify-between gap-2.5">
            <span>{authError}</span>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleGuestLogin}
                disabled={authLoading}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer touch-manipulation"
              >
                Riprova Senza Account
              </button>
              <button
                type="button"
                onClick={handleGoogleRedirectLogin}
                disabled={authLoading}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs whitespace-nowrap cursor-pointer touch-manipulation"
              >
                Accesso Google (Opz.)
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <div className="px-3.5 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200 flex items-center justify-between gap-2">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-300 hover:text-white shrink-0"
              aria-label="Chiudi errore"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {statusFeedback && (
          <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between gap-2">
            <span>{statusFeedback}</span>
            <button
              type="button"
              onClick={() => setStatusFeedback(null)}
              className="text-emerald-300 hover:text-white"
              aria-label="Chiudi avviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Official Bi-Weekly Italian Schedule Status Strip */}
        <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-semibold text-white">
                Calendario Ufficiale (Ora Italiana {scheduleSnapshot.formattedRomeNow}):
              </span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                  scheduleSnapshot.phase === 'CHAMPIONSHIP'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                    : scheduleSnapshot.phase === 'CUP_RENAME'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-400/50'
                    : scheduleSnapshot.phase === 'CUP_PLAY'
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-400/50'
                    : 'bg-slate-700/60 text-slate-200 border border-slate-600'
                }`}
              >
                {scheduleSnapshot.phaseLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-amber-200">
              <span>
                Prossima fase tra{' '}
                <strong className="text-white">
                  {formatCountdownRome(scheduleSnapshot.remainingMs)}
                </strong>
              </span>
              {isVerifiedAdmin && (
                <button
                  type="button"
                  onClick={() => setTestBypassScheduleGate((v) => !v)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                    testBypassScheduleGate
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  {testBypassScheduleGate ? 'Test Orario: Sbloccato' : 'Test Orario: Reale'}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
            <div
              className={`rounded-lg border p-2.5 ${
                scheduleSnapshot.phase === 'CHAMPIONSHIP'
                  ? 'border-emerald-500/50 bg-emerald-500/10'
                  : 'border-slate-800 bg-[#111B27]'
              }`}
            >
              <div className="font-semibold text-emerald-300">1. Settimana Campionato</div>
              <div className="text-slate-300 mt-0.5">
                Lun 08:00:00 → Dom 23:59:59: Serie A manuale (B–Inf. facoltative in auto).
              </div>
            </div>
            <div
              className={`rounded-lg border p-2.5 ${
                scheduleSnapshot.phase === 'CUP_RENAME'
                  ? 'border-amber-400/60 bg-amber-500/10'
                  : 'border-slate-800 bg-[#111B27]'
              }`}
            >
              <div className="font-semibold text-amber-300">
                2. Dom 24:00 · 24h Cambio Nomi ({activeCycleRenamedCount}/6)
              </div>
              <div className="text-slate-300 mt-0.5">
                Appaiono le 6 qualificate di Serie A: modifica obbligatoria e iscrizione progressiva (max 40 posti).
              </div>
            </div>
            <div
              className={`rounded-lg border p-2.5 ${
                scheduleSnapshot.phase === 'CUP_PLAY'
                  ? 'border-sky-400/60 bg-sky-500/10'
                  : 'border-slate-800 bg-[#111B27]'
              }`}
            >
              <div className="font-semibold text-sky-300">3. Mar 00:00 → Dom 23:59:59 · Coppe</div>
              <div className="text-slate-300 mt-0.5">
                5 turni ad eliminazione (40→32→16→8→4→2) + Finale in casa del miglior punteggio; 0–3 ai non giocati.
              </div>
            </div>
            <div
              className={`rounded-lg border p-2.5 ${
                scheduleSnapshot.phase === 'NEXT_CHAMPIONSHIP_WAIT'
                  ? 'border-amber-400/50 bg-amber-500/10'
                  : 'border-slate-800 bg-[#111B27]'
              }`}
            >
              <div className="font-semibold text-slate-100">4. Lunedì 08:00:00 · Nuovo Ciclo</div>
              <div className="text-slate-300 mt-0.5">
                Inizia il Campionato successivo: puoi mantenere i nomi scelti nelle Coppe e in Campionato.
              </div>
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0D1520] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setOnlineTab('QUALIFIERS')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                onlineTab === 'QUALIFIERS'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              Le Mie Qualificate ({activeCycleRenamedCount}/6 Rinominate)
            </button>
            <button
              type="button"
              onClick={() => setOnlineTab('TOURNAMENTS')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                onlineTab === 'TOURNAMENTS'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Campionati Coppe (Max 40 Squadre)
            </button>
            <button
              type="button"
              onClick={() => setOnlineTab('AWARDS')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                onlineTab === 'AWARDS'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Premi &amp; Coppe
            </button>
            <button
              type="button"
              onClick={() => setOnlineTab('MATCHES')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                onlineTab === 'MATCHES'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              Sfide Coppa Online ({publicMatches.filter((m) => m.status !== 'FINISHED').length})
            </button>
            <button
              type="button"
              onClick={() => setOnlineTab('CLUBS')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                onlineTab === 'CLUBS'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Club Iscritti ({publicSquads.length})
            </button>
          </div>

          {(onlineTab === 'MATCHES' || onlineTab === 'CLUBS') && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'CHAMPIONS', 'SILVER', 'BRONZE'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setActiveTierFilter(tier)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    activeTierFilter === tier
                      ? 'bg-slate-800 border-amber-400 text-amber-300'
                      : 'bg-[#0D1520] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tier === 'ALL' ? 'Tutte le Coppe' : CUP_TIER_META[tier].name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ACTIVE ONLINE MATCH ARENA */}
      {activeMatch && arenaData && (
        <section
          ref={liveArenaRef}
          className="scroll-mt-16 bg-[#111B27] border border-amber-500/50 rounded-xl p-4 sm:p-5 space-y-4 shadow-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <Trophy className={`w-5 h-5 ${CUP_TIER_META[activeMatch.cupTier].accentClass}`} />
              <div>
                <div className="font-display text-lg sm:text-xl font-bold text-white leading-none">
                  {CUP_TIER_META[activeMatch.cupTier].name} · Partita Online
                </div>
                <div className="text-xs text-slate-400 mt-0.5 font-mono">
                  {activeMatch.status === 'FINISHED'
                    ? `Partita conclusa (${NUMERATORE_TOTAL_TILES}/${NUMERATORE_TOTAL_TILES} numeri estratti)`
                    : arenaData.isMyTurn
                    ? 'Tocca a TE estrarre il prossimo numero!'
                    : `In attesa della mossa di ${
                        activeMatch.activeTurnSide === 'HOME'
                          ? activeMatch.homeOwnerName
                          : activeMatch.awayOwnerName
                      }...`}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMatchLogModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-200 cursor-pointer"
              >
                <ClipboardList className="w-3.5 h-3.5 text-amber-300" />
                Riepilogo ({activeMatch.turnCount})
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
                onClick={() => setActiveMatchId(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
                Chiudi Arena
              </button>
            </div>
          </div>

          {/* Online Match Scoreboard with Club Logos + National Flags + Preserved Levels */}
          <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-3 sm:p-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <CupClubLogo
                logoId={activeMatch.homeLogoId}
                color={activeMatch.homeLogoColor}
                className="w-9 h-9 sm:w-11 sm:h-11"
              />
              <CountryFlag
                code={activeMatch.homeFlagCode}
                name={activeMatch.homeName}
                className="w-7 h-5 ring-1 ring-white/20 shrink-0 hidden sm:block"
              />
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-white truncate">
                  {activeMatch.homeName}
                </div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {activeMatch.homeOwnerName} · Liv.{activeMatch.homeLevel} (Campo{' '}
                  {LEVEL_CONFIG[arenaData.homePitchLevel].goalLineLabel})
                </div>
              </div>
            </div>

            <div className="text-center px-2">
              <div className="font-display text-3xl sm:text-5xl font-extrabold tabular-nums text-white leading-none">
                {activeMatch.homeScore} <span className="text-slate-600">-</span>{' '}
                {activeMatch.awayScore}
              </div>
              <div className="text-[11px] font-mono text-amber-300 mt-1">
                Turno {activeMatch.turnCount}/{NUMERATORE_TOTAL_TILES}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-white truncate">
                  {activeMatch.awayName}
                </div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {activeMatch.awayOwnerName} · Liv.{activeMatch.awayLevel} (Campo{' '}
                  {LEVEL_CONFIG[arenaData.awayPitchLevel].goalLineLabel})
                </div>
              </div>
              <CountryFlag
                code={activeMatch.awayFlagCode}
                name={activeMatch.awayName}
                className="w-7 h-5 ring-1 ring-white/20 shrink-0 hidden sm:block"
              />
              <CupClubLogo
                logoId={activeMatch.awayLogoId}
                color={activeMatch.awayLogoColor}
                className="w-9 h-9 sm:w-11 sm:h-11"
              />
            </div>
          </div>

          <PitchBoard
            leftTeam={arenaData.homeTeamObj}
            rightTeam={arenaData.awayTeamObj}
            leftDisplayName={arenaData.homeTeamObj.name}
            rightDisplayName={arenaData.awayTeamObj.name}
            leftEffectiveLevel={arenaData.homePitchLevel}
            rightEffectiveLevel={arenaData.awayPitchLevel}
            leftDefensiveLimit={LEVEL_CONFIG[arenaData.homePitchLevel].defensiveLimit}
            rightDefensiveLimit={LEVEL_CONFIG[arenaData.awayPitchLevel].defensiveLimit}
            leftTeamLevel={arenaData.homeTeamObj.level}
            rightTeamLevel={arenaData.awayTeamObj.level}
            cursorPos={activeMatch.cursorPos}
            nextDirection={activeMatch.nextDirection}
            lastGoalTeam={localGoalBanner}
            lastMove={arenaData.lastMove}
            activeVolleyCell={arenaData.activeSpecialMarkers?.volleyCell ?? null}
            activeKeeperSaveGoalSide={arenaData.activeSpecialMarkers?.keeperSaveGoalSide ?? null}
            activeKeeperStep={arenaData.activeSpecialMarkers?.keeperStep ?? null}
            activeDefenderCell={arenaData.activeSpecialMarkers?.defenderCell ?? null}
            activeDefenderStep={arenaData.activeSpecialMarkers?.defenderStep ?? null}
            activeLongShotCell={arenaData.activeSpecialMarkers?.longShotCell ?? null}
            activeActionCell={arenaData.activeSpecialMarkers?.actionCell ?? null}
            activeActionPassesLeft={arenaData.actionPassesLeft}
            specialCounts={arenaData.specialCounts}
            specialTotals={arenaData.matchQuotas}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0D1520] border border-slate-800 rounded-xl p-3 sm:p-4">
            <div className="text-xs text-slate-300">
              {activeMatch.status === 'FINISHED' ? (
                <span className="font-display text-lg font-bold text-amber-300">
                  {activeMatch.homeScore > activeMatch.awayScore
                    ? `Vince ${activeMatch.homeName} (${activeMatch.homeScore}-${activeMatch.awayScore})`
                    : activeMatch.awayScore > activeMatch.homeScore
                    ? `Vince ${activeMatch.awayName} (${activeMatch.awayScore}-${activeMatch.homeScore})`
                    : `Pareggio ${activeMatch.homeScore}-${activeMatch.awayScore}`}
                </span>
              ) : arenaData.lastMove ? (
                <span className="font-mono">
                  Turno {activeMatch.turnCount}: estratto{' '}
                  <strong className="text-amber-300">{arenaData.lastMove.value}</strong> (
                  {arenaData.lastMove.direction === 'RIGHT' ? '→ Destra' : '← Sinistra'})
                  {arenaData.lastMove.longShotTriggered
                    ? ' · 🚀 Tiro dalla Distanza!'
                    : ''}
                  {arenaData.lastMove.actionTriggered
                    ? ' · ⏩ Azione! (3 passaggi)'
                    : ''}
                  {arenaData.lastMove.actionInterrupted
                    ? ' · ⛔ Azione interrotta!'
                    : ''}
                  {arenaData.lastMove.volleyTriggered
                    ? ` · ⚡ Tiro al Volo ×2 (${arenaData.lastMove.effectiveValue ?? arenaData.lastMove.value * 2})`
                    : ''}
                  {arenaData.lastMove.keeperSaved ? ' · 🧤 Respinto dal Portiere!' : ''}
                  {arenaData.lastMove.defenderCleared ? ' · 🐕 Spazzata Feroce!' : ''}
                  {activeMatch.lastGoalSide !== 'NONE' ? ' · GOAL!' : ''}
                </span>
              ) : (
                <span>Calcio d’inizio: estrae per primo {activeMatch.homeName}.</span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 ml-auto">
              {activeMatch.status === 'IN_PROGRESS' && (
                <button
                  type="button"
                  onClick={handleDrawOnlineTurn}
                  disabled={!arenaData.isMyTurn || busyMatchAction}
                  className="order-2 sm:order-1 inline-flex items-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display text-lg font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {arenaData.isMyTurn ? (
                    <>
                      <span className="sm:hidden">Estrai ({NUMERATORE_TOTAL_TILES - activeMatch.turnCount})</span>
                      <span className="hidden sm:inline">Estrai Numero ({NUMERATORE_TOTAL_TILES - activeMatch.turnCount})</span>
                    </>
                  ) : (
                    'Attendi turno avversario'
                  )}
                </button>
              )}

              {(() => {
                const nextLiveMatch = user
                  ? resolvedPublicMatches.find(
                      (m) =>
                        m.id !== activeMatch.id &&
                        m.status === 'IN_PROGRESS' &&
                        (m.homeUid === user.uid ||
                          m.awayUid === user.uid ||
                          Boolean(
                            activeNickKey &&
                              (m.homeNickKey === activeNickKey || m.awayNickKey === activeNickKey)
                          ))
                    ) ?? null
                  : null;
                if (nextLiveMatch) {
                  return (
                    <button
                      type="button"
                      disabled={activeMatch.status !== 'FINISHED'}
                      onClick={() => setActiveMatchId(nextLiveMatch.id)}
                      className={`order-1 sm:order-2 inline-flex items-center gap-1.5 min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-lg font-display text-base font-extrabold transition-all whitespace-nowrap ${
                        activeMatch.status === 'FINISHED'
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md cursor-pointer'
                          : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300/50 cursor-not-allowed'
                      }`}
                    >
                      <span>Partita Seguente</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  );
                }
                if (activeMatch.status === 'FINISHED') {
                  return (
                    <button
                      type="button"
                      onClick={() => setActiveMatchId(null)}
                      className="order-1 sm:order-2 inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer"
                    >
                      Torna alle Sfide
                    </button>
                  );
                }
                return null;
              })()}
            </div>
          </div>

          <NumeratorePanel
            tiles={arenaData.tiles}
            lastDrawnTileId={arenaData.lastDrawnTileId}
          />

          <MatchLogModal
            isOpen={showMatchLogModal}
            onClose={() => setShowMatchLogModal(false)}
            matchSubtitle={`${CUP_TIER_META[activeMatch.cupTier].name} · Partita Online 1v1`}
            leftTeam={arenaData.homeTeamObj}
            rightTeam={arenaData.awayTeamObj}
            leftDisplayName={activeMatch.homeName}
            rightDisplayName={activeMatch.awayName || 'Ospite'}
            leftDefensiveLimit={LEVEL_CONFIG[arenaData.homePitchLevel].defensiveLimit}
            rightDefensiveLimit={LEVEL_CONFIG[arenaData.awayPitchLevel].defensiveLimit}
            score={{ left: activeMatch.homeScore, right: activeMatch.awayScore }}
            turnCount={activeMatch.turnCount}
            totalTurns={NUMERATORE_TOTAL_TILES}
            entries={arenaData.timeline}
            specialPlan={arenaData.specialPlan}
            specialCounts={arenaData.specialCounts}
            specialTotals={arenaData.matchQuotas}
          />
        </section>
      )}

      {/* TAB 1: QUALIFIERS PER SEASON CYCLE + MANDATORY 24H CUSTOMIZATION */}
      {onlineTab === 'QUALIFIERS' && activeCycle && (
        <div className="space-y-4">
          {/* Cycle Selector & Status */}
          <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {cycles.map((cycle) => (
                <button
                  key={cycle.cycleNumber}
                  type="button"
                  onClick={() => setSelectedCycleNumber(cycle.cycleNumber)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                    cycle.cycleNumber === activeCycle.cycleNumber
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-[#0D1520] text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  Coppa {cycle.cycleNumber} (Stag. {cycle.endSeason})
                  {cycle.isUnlocked ? ' · Qualificate' : ' · In corso'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!activeCycle.isUnlocked ? (
                <button
                  type="button"
                  onClick={onOpenPodium}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-200 transition-colors cursor-pointer touch-manipulation"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Completa Serie A Stagione {activeCycle.endSeason} per sbloccare
                </button>
              ) : user ? (
                <button
                  type="button"
                  onClick={handlePublishAllCycleSquads}
                  disabled={publishingKey !== null}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs transition-colors cursor-pointer touch-manipulation"
                >
                  <Globe className="w-3.5 h-3.5" />
                    {activeCycleRenamedCount < 6
                    ? `Rinomina tutte (${activeCycleRenamedCount}/6) e Pubblica Online`
                    : 'Pubblica Tutte le 6 Squadre Online'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGuestLogin}
                  disabled={authLoading}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-xs transition-colors cursor-pointer touch-manipulation"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {authLoading ? 'Collegamento...' : 'Attiva Coppe (Senza Account)'}
                </button>
              )}
            </div>
          </section>

          {!activeCycle.isUnlocked ? (
            <div className="bg-[#111B27] border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-slate-300">
              <strong className="text-amber-300">Proiezione provvisoria (Stagione {activeCycle.endSeason}):</strong>{' '}
              al completamento manuale del Campionato di Serie A si qualificano le prime 6 (1ª–2ª Golden, 3ª–4ª Silver, 5ª–6ª Bronze) fino a 40 posti per Coppa in ordine di arrivo (chi arriva tardi resta escluso). Se non hai già rinominato in Serie A, puoi farlo nelle 24 ore dedicate prima delle partite.
            </div>
          ) : activeCycleRenamedCount < 6 ? (
            <div className="bg-[#111B27] border border-amber-400/60 rounded-xl px-4 py-3 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-amber-300">Cambio Nome Obbligatorio (24 ore · {activeCycleRenamedCount}/6):</strong>{' '}
                ogni player deve scegliere un nome club personalizzato per tutte le 6 qualificate di Serie A prima di iscriverle alle Coppe.
              </span>
              <span className="font-mono text-amber-300 font-semibold">
                Mancano {6 - activeCycleRenamedCount} nomi da cambiare
              </span>
            </div>
          ) : null}

          {/* 3 Cup Tiers: Golden (1-2), Silver (3-4), Bronze (5-6) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {TIER_ORDER.map((tier) => {
              const meta = CUP_TIER_META[tier];
              const entries = activeCycle.qualifiers.filter((q) => q.cupTier === tier);

              return (
                <section
                  key={tier}
                  className={`bg-[#111B27] border ${meta.borderClass} rounded-xl p-4 space-y-3`}
                >
                  <div className={`rounded-lg px-3.5 py-2.5 ${meta.bgClass} border ${meta.borderClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className={`font-display text-xl font-extrabold tracking-wide ${meta.accentClass}`}>
                        {meta.name}
                      </h2>
                      <span className="text-[11px] font-mono text-slate-300">
                        {meta.positionsLabel}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {entries.map((entry) => {
                      const slotKey = getSlotKey(activeCycle.cycleNumber, entry.position);
                      const cfg = getEffectiveConfig(activeCycle.cycleNumber, entry);
                      const published = mySquadMapBySlot.get(slotKey);
                      const isPublishing = publishingKey === slotKey;

                      return (
                        <div
                          key={slotKey}
                          className="bg-[#0D1520] border border-slate-800/90 rounded-xl p-3 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono text-xs font-bold text-slate-400 w-5 shrink-0">
                                {entry.position}°
                              </span>
                              <CupClubLogo
                                logoId={cfg.logoId}
                                color={cfg.logoColor}
                                className="w-10 h-10"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <CountryFlag
                                    code={cfg.flagCode}
                                    name={cfg.customName}
                                    className="w-5 h-3.5 ring-1 ring-white/20 shrink-0"
                                  />
                                  <span className="text-sm font-bold text-white truncate">
                                    {cfg.customName}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                                  Origine: {entry.team.name} ({entry.team.code}) ·{' '}
                                  <strong className="text-amber-300">
                                    Livello {entry.qualifiedLevel}
                                  </strong>{' '}
                                  ({LEVEL_CONFIG[entry.qualifiedLevel].goalLineLabel})
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono">
                                  Coeff. {entry.cycleCoefficient.toFixed(1)} · Pti {entry.cyclePoints}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleOpenCustomize(entry)}
                              className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-[11px] font-medium text-slate-200 shrink-0 cursor-pointer touch-manipulation"
                            >
                              <Edit3 className="w-3 h-3" />
                              Personalizza
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                            {published ? (
                              <span className="text-emerald-300 font-mono inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                Online · Liv.{published.qualifiedLevel}
                              </span>
                            ) : !isEntryRenamed(activeCycle.cycleNumber, entry, cfg) ? (
                              <span className="text-amber-300 font-mono font-semibold">
                                Obbligatorio cambiare nome
                              </span>
                            ) : (
                              <span className="text-slate-500 font-mono">
                                {activeCycle.isUnlocked
                                  ? 'Nome pronto · Pubblica online'
                                  : `In attesa fine Serie A St.${activeCycle.endSeason}`}
                              </span>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5">
                              {onSetCustomTeamName &&
                                (() => {
                                  const activeCustom = season.customTeamNames?.[entry.team.code];
                                  const hasChangedCupName =
                                    cfg.customName.trim().toLowerCase() !==
                                    entry.team.name.trim().toLowerCase();
                                  const isKeptInLeague =
                                    Boolean(activeCustom) &&
                                    activeCustom?.trim().toLowerCase() ===
                                      cfg.customName.trim().toLowerCase();
                                  if (!hasChangedCupName && !activeCustom) return null;
                                  return isKeptInLeague ? (
                                    <button
                                      type="button"
                                      onClick={() => onSetCustomTeamName(entry.team.code, null)}
                                      className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-medium transition-colors cursor-pointer touch-manipulation"
                                      title={`Ripristina il nome originale ${entry.team.name} nei tuoi campionati`}
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      Ripristina {entry.team.name}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSetCustomTeamName(
                                          entry.team.code,
                                          hasChangedCupName ? cfg.customName : null,
                                          { allowCupQualified: true }
                                        )
                                      }
                                      className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 rounded-md border border-sky-400/50 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 font-medium transition-colors cursor-pointer touch-manipulation"
                                      title={`Mantieni ${cfg.customName} anche nei successivi Campionati e nelle future Coppe`}
                                    >
                                      <Check className="w-3 h-3" />
                                      Mantieni nei Campionati
                                    </button>
                                  );
                                })()}

                              {activeCycle.isUnlocked && (
                                user ? (
                                  !isEntryRenamed(activeCycle.cycleNumber, entry, cfg) ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenCustomize(
                                          entry,
                                          `Scegli un nuovo nome a piacere per ${entry.team.name} (obbligatorio nelle 24h prima della Coppa).`
                                        )
                                      }
                                      className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-colors cursor-pointer touch-manipulation"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      Cambia Nome (Obblig.)
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          publishSquadToFirestore(activeCycle.cycleNumber, entry)
                                        }
                                        disabled={isPublishing}
                                        className="min-h-[38px] px-3 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 font-semibold transition-colors disabled:opacity-50 cursor-pointer touch-manipulation"
                                      >
                                        {isPublishing
                                          ? 'Salvataggio...'
                                          : published
                                          ? 'Aggiorna Online'
                                          : 'Pubblica Online'}
                                      </button>
                                      {(() => {
                                        const tierReg = getTierCupRegistrationState(
                                          cupTournaments,
                                          entry.cupTier,
                                          scheduleSnapshot,
                                          cupConfigState.maxTeamsPerCup
                                        );
                                        return (
                                          <button
                                            type="button"
                                            disabled={busyTournamentAction || !tierReg.isOpen}
                                            onClick={() =>
                                              void handleEnrollSquadInTournament(
                                                activeCycle.cycleNumber,
                                                entry
                                              )
                                            }
                                            title={
                                              tierReg.isOpen
                                                ? `Iscrivi (${tierReg.enrolledCount}/${tierReg.maxTeams})`
                                                : 'Coppa satura o chiusa per questo ciclo'
                                            }
                                            className="min-h-[38px] px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-semibold transition-colors cursor-pointer touch-manipulation"
                                          >
                                            {tierReg.isOpen
                                              ? `Iscrivi Coppa (${tierReg.enrolledCount}/${tierReg.maxTeams})`
                                              : tierReg.reason === 'SATURATED_FULL'
                                              ? `Satura (${tierReg.maxTeams}/${tierReg.maxTeams})`
                                              : 'Coppa Chiusa'}
                                          </button>
                                        );
                                      })()}
                                    </>
                                  )
                                ) : (
                                  <button
                                    type="button"
                                    onClick={handleGuestLogin}
                                    disabled={authLoading}
                                    className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 font-semibold transition-colors cursor-pointer touch-manipulation"
                                  >
                                    <LogIn className="w-3 h-3" />
                                    Entra per Pubblicare
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 1B: 40-TEAM ONLINE CUP CHAMPIONSHIPS (5 KO ROUNDS + SINGLE-LEG FINAL) */}
      {onlineTab === 'TOURNAMENTS' && (
        <CupChampionshipPanel
          user={user}
          authLoading={authLoading}
          onGuestLogin={handleGuestLogin}
          onGoogleLogin={handleGoogleLogin}
          playerProfile={playerProfile}
          onOpenEmailForm={() => {
            setEmailFormError(null);
            setShowEmailFormModal(true);
          }}
          cycles={cycles}
          activeCycle={activeCycle}
          getEffectiveConfig={getEffectiveConfig}
          getSquadDocIdForSlot={resolveSquadDocId}
          onOpenCustomize={handleOpenCustomize}
          tournaments={cupTournaments}
          selectedTier={selectedTournamentTier}
          onSelectTier={setSelectedTournamentTier}
          selectedTournamentId={selectedTournamentId}
          onSelectTournamentId={setSelectedTournamentId}
          entries={resolvedTournamentEntries}
          playedFixtures={tournamentPlayedFixtures}
          busyAction={busyTournamentAction}
          onEnrollSquad={handleEnrollSquadInTournament}
          onCompleteHomeFixture={handleCompleteTournamentHomeFixture}
          onAdvanceStage={handleAdvanceTournamentStage}
          onSettleExpiredTournament={handleSettleExpiredTournament}
          scheduleSnapshot={scheduleSnapshot}
          configuredMaxTeams={cupConfigState.maxTeamsPerCup}
          activePlayerNickKey={activeNickKey}
          testBypassScheduleGate={isVerifiedAdmin && testBypassScheduleGate}
          teamAbilities={season.teamAbilities}
          muted={muted}
          onToggleMuted={onToggleMuted}
        />
      )}

      {/* TAB 2: PUBLIC ONLINE CUP CHALLENGES & MATCHES */}
      {onlineTab === 'MATCHES' && (
        <div className="space-y-4">
          {!user ? (
            <section className="bg-[#111B27] border border-slate-800 rounded-xl p-8 text-center space-y-3">
              <Globe className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="font-display text-2xl font-bold text-white">
                Entra per vedere e giocare le sfide pubbliche
              </h2>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                Non serve alcun account Google: questa sezione si collega online per mostrare le sfide di Golden, Silver e Bronze League degli altri giocatori.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleGuestLogin}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  {authLoading ? 'Collegamento...' : 'Entra Senza Account'}
                </button>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-slate-200 font-medium text-xs cursor-pointer"
                >
                  Google (Opzionale)
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Create Public Challenge Bar */}
              <section className="bg-[#111B27] border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Lancia una Sfida Pubblica di Coppa
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Scegli una tua squadra qualificata pubblicata online; gli altri giocatori della stessa Coppa potranno accettare la sfida.
                  </p>
                </div>

                {myPublishedSquads.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Seleziona tua squadra per sfida online"
                      value={creatingMatchSquadId}
                      onChange={(e) => setCreatingMatchSquadId(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-[#0D1520] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                    >
                      {myPublishedSquads.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.customName} · {CUP_TIER_META[s.cupTier].shortName} · Liv.{s.qualifiedLevel} (Ciclo {s.cycleNumber})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleCreateOpenMatch}
                      disabled={busyMatchAction || !creatingMatchSquadId}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      Crea Sfida Pubblica
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOnlineTab('QUALIFIERS')}
                    className="px-4 py-2 rounded-lg border border-amber-400/60 bg-amber-500/15 text-amber-200 text-xs font-semibold"
                  >
                    Pubblica prima almeno 1 squadra qualificata
                  </button>
                )}
              </section>

              {/* Public Matches List */}
              {filteredMatches.length === 0 ? (
                <section className="bg-[#111B27] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
                  Nessuna sfida online attiva al momento. Lancia la prima sfida pubblica con una tua squadra qualificata!
                </section>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredMatches.map((m) => {
                    const meta = CUP_TIER_META[m.cupTier];
                    const isHomeMine =
                      m.homeUid === user.uid ||
                      Boolean(activeNickKey && m.homeNickKey === activeNickKey);
                    const isAwayMine =
                      m.awayUid === user.uid ||
                      Boolean(activeNickKey && m.awayNickKey === activeNickKey);
                    const isParticipant = isHomeMine || isAwayMine;
                    const canJoin =
                      m.status === 'OPEN' &&
                      !isHomeMine &&
                      myPublishedSquads.some((s) => s.cupTier === m.cupTier);

                    return (
                      <div
                        key={m.id}
                        className={`bg-[#111B27] border ${
                          activeMatchId === m.id ? 'border-amber-400' : 'border-slate-800'
                        } rounded-xl p-4 space-y-3`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className={`font-semibold ${meta.accentClass}`}>
                            {meta.name}
                          </span>
                          <span className="font-mono text-slate-400">
                            {m.status === 'OPEN'
                              ? 'Aperta · In attesa sfidante'
                              : m.status === 'IN_PROGRESS'
                              ? `In corso · Turno ${m.turnCount}/${NUMERATORE_TOTAL_TILES}`
                              : 'Conclusa'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 bg-[#0D1520] border border-slate-800 rounded-lg p-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <CupClubLogo
                              logoId={m.homeLogoId}
                              color={m.homeLogoColor}
                              className="w-9 h-9"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <CountryFlag
                                  code={m.homeFlagCode}
                                  name={m.homeName}
                                  className="w-4 h-3 shrink-0"
                                />
                                <span className="text-xs font-bold text-white truncate">
                                  {m.homeName}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 truncate">
                                {m.homeOwnerName} · Liv.{m.homeLevel}
                              </div>
                            </div>
                          </div>

                          <div className="font-display text-2xl font-extrabold tabular-nums text-white shrink-0">
                            {m.status === 'OPEN'
                              ? 'VS'
                              : `${m.homeScore} - ${m.awayScore}`}
                          </div>

                          {m.status === 'OPEN' ? (
                            <div className="text-right text-[11px] font-mono text-slate-500">
                              Posto libero
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2 min-w-0 text-right">
                              <div className="min-w-0">
                                <div className="flex items-center justify-end gap-1.5">
                                  <span className="text-xs font-bold text-white truncate">
                                    {m.awayName}
                                  </span>
                                  <CountryFlag
                                    code={m.awayFlagCode}
                                    name={m.awayName}
                                    className="w-4 h-3 shrink-0"
                                  />
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 truncate">
                                  {m.awayOwnerName} · Liv.{m.awayLevel}
                                </div>
                              </div>
                              <CupClubLogo
                                logoId={m.awayLogoId}
                                color={m.awayLogoColor}
                                className="w-9 h-9"
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-2">
                          {m.status === 'OPEN' &&
                            (m.homeUid === user.uid ||
                              Boolean(activeNickKey && m.homeNickKey === activeNickKey)) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOpenMatch(m.id)}
                              disabled={busyMatchAction}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-xs text-rose-200"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Annulla Sfida
                            </button>
                          )}

                          {m.status === 'OPEN' &&
                            m.homeUid !== user.uid &&
                            !(activeNickKey && m.homeNickKey === activeNickKey) && (
                            <button
                              type="button"
                              onClick={() => handleOpenJoinModal(m)}
                              disabled={!canJoin || busyMatchAction}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs"
                            >
                              <Swords className="w-3.5 h-3.5" />
                              {canJoin
                                ? 'Accetta Sfida'
                                : `Serve una squadra in ${meta.shortName}`}
                            </button>
                          )}

                          {m.status !== 'OPEN' && (
                            <button
                              type="button"
                              onClick={() => setActiveMatchId(m.id)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                                isParticipant
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
                              }`}
                            >
                              <Play className="w-3.5 h-3.5" />
                              {isParticipant ? 'Apri Partita' : 'Osserva Partita'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: PUBLICLY REGISTERED CLUBS DIRECTORY */}
      {onlineTab === 'CLUBS' && (
        <section className="bg-[#111B27] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          {!user ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-slate-300">
                Collegati online (non serve un account Google) per consultare tutti i club personalizzati dagli altri giocatori.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleGuestLogin}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Entra Senza Account
                </button>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#0D1520] hover:bg-slate-800 text-slate-200 font-medium text-xs cursor-pointer"
                >
                  Google (Opzionale)
                </button>
              </div>
            </div>
          ) : filteredPublicSquads.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-400">
              Nessun club pubblicato ancora in questa categoria.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredPublicSquads.map((s) => {
                const meta = CUP_TIER_META[s.cupTier];
                return (
                  <div
                    key={s.id}
                    className={`bg-[#0D1520] border ${meta.borderClass} rounded-xl p-3.5 flex items-center gap-3`}
                  >
                    <CupClubLogo
                      logoId={s.logoId}
                      color={s.logoColor}
                      className="w-11 h-11"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <CountryFlag
                          code={s.flagCode}
                          name={s.customName}
                          className="w-5 h-3.5 ring-1 ring-white/20 shrink-0"
                        />
                        <span className="text-sm font-bold text-white truncate">
                          {s.customName}
                        </span>
                      </div>
                      <div className={`text-[11px] font-semibold mt-0.5 ${meta.accentClass}`}>
                        {meta.name} · {s.qualificationPos}° posto (Ciclo {s.cycleNumber})
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        {s.ownerName} · Liv.{s.qualifiedLevel} ({LEVEL_CONFIG[s.qualifiedLevel].goalLineLabel})
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: STEMMI DI PARTECIPAZIONE (CON NUMERI ROMANI), COPPE VINCITORI & BONUS CAMPO (+1 PER 3 CAMPIONATI) */}
      {onlineTab === 'AWARDS' && (
        <div className="space-y-5">
          {/* Official Participation Crests, Winner Cups & Bonus Campo Table */}
          <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
                  <Award className="w-6 h-6 text-amber-400" />
                  Stemmi di Partecipazione e Coppe dei Vincitori
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Ogni squadra qualificata riceve nel Palmarès uno <strong className="text-slate-100">Stemma commemorativo</strong> con il numero romano in basso della partecipazione (<span className="font-mono text-amber-200">I, II, III, IV...</span>). Le <strong className="text-amber-300">Coppe</strong> sono riservate esclusivamente ai 3 vincitori insieme al <strong className="text-amber-300">Bonus Campo +1</strong> per 3 campionati.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="bg-[#0D1520] border border-amber-400/40 rounded-lg px-3.5 py-2 text-xs text-slate-200">
                  <div className="font-semibold text-amber-300">Regola Bonus Campo +1</div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Allunga di +1 casella il campo difensivo per 3 campionati (es. 14–15 → 15–16 o 18–19 → 19–20)
                  </div>
                </div>
                {onOpenCupHallOfFame && (
                  <button
                    type="button"
                    onClick={onOpenCupHallOfFame}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    Albo d’Oro Coppe
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {TIER_ORDER.map((tier) => {
                const meta = CUP_TIER_META[tier];
                const crestDesc =
                  tier === 'CHAMPIONS'
                    ? 'Scudetto reale Golden con alloro dorato e numero romano in basso a ricordo di ogni partecipazione.'
                    : tier === 'SILVER'
                    ? 'Scudetto d’argento con fascia metallica e cifra romana incisa nella targhetta inferiore.'
                    : 'Scudetto corinzio in bronzo dorato con fascia inferiore dedicata al numero romano di partecipazione.';
                const titleRewardDesc =
                  tier === 'CHAMPIONS'
                    ? 'Coppa Golden "Grandi Orecchie" in oro zecchino con stella centrale in rilievo.'
                    : tier === 'SILVER'
                    ? 'Anfora Alata Silver in platino lucido con coperchio a corona e gemma celeste.'
                    : 'Calice Solare Bronze in rame dorato con doppi manici a voluta.';

                return (
                  <div
                    key={tier}
                    className={`bg-[#0D1520] border ${meta.borderClass} rounded-xl p-4 space-y-4`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                      <h3 className={`font-display text-xl font-extrabold ${meta.accentClass}`}>
                        {meta.name}
                      </h3>
                      <span className="text-[11px] font-mono text-slate-400">
                        {meta.positionsLabel}
                      </span>
                    </div>

                    {/* Commemorative Participation Crest with Roman Numeral */}
                    <div className="flex items-center gap-3.5">
                      <CupParticipationCrest
                        tier={tier}
                        participationNumber={tier === 'CHAMPIONS' ? 1 : tier === 'SILVER' ? 4 : 9}
                        className="w-16 h-[72px]"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100">
                          Stemma di Partecipazione (I, IV, IX…)
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                          {crestDesc}
                        </div>
                      </div>
                    </div>

                    {/* Winner-Only Cup */}
                    <div className="pt-3 border-t border-slate-800/80 flex items-center gap-3.5">
                      <CupTrophy tier={tier} className="w-16 h-16" />
                      <div className="min-w-0">
                        <div className={`text-xs font-bold flex items-center gap-1 ${meta.accentClass}`}>
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          Coppa Riservata al Vincitore
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                          {titleRewardDesc}
                        </div>
                        <div className="text-[11px] font-mono text-emerald-300 mt-1 font-semibold">
                          + Bonus Campo +1 (3 campionati)
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Team Crests & Cups Palmarès Collection */}
          <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Palmarès Stemmi &amp; Coppe delle Tue Squadre
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Gli Stemmi con numero romano ricordano ogni partecipazione alle qualificazioni; le Coppe celebrano le vittorie finali nei tornei online.
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {teamPalmaresList.length} {teamPalmaresList.length === 1 ? 'squadra' : 'squadre'} nel palmarès
              </span>
            </div>

            {teamPalmaresList.length === 0 ? (
              <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-6 text-center space-y-2">
                <p className="text-sm text-slate-300">
                  Nessuno Stemma o Coppa sbloccato ancora nel Palmarès.
                </p>
                <p className="text-xs text-slate-400 max-w-lg mx-auto">
                  Completa la Serie A della Stagione 1 (Lun 08:00–Dom 23:59) per assegnare i primi 6 Stemmi di partecipazione (I) e sbloccare le Coppe online per i Trofei Vincitore e il Bonus Campo +1 (valido 3 campionati)!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {teamPalmaresList.map((item) => {
                  const remainingBonus = item.activeBonus
                    ? item.activeBonus.bonusEndSeason - season.seasonNumber + 1
                    : 0;

                  return (
                    <div
                      key={item.team.code}
                      className={`bg-[#0D1520] border ${
                        item.victories.length > 0
                          ? 'border-amber-400/50'
                          : 'border-slate-800/90'
                      } rounded-xl p-4 space-y-3`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CupClubLogo
                            logoId={item.latestLogoId}
                            color={item.latestLogoColor}
                            className="w-10 h-10"
                          />
                          <CountryFlag
                            code={item.latestFlagCode}
                            name={item.team.name}
                            className="w-7 h-5 ring-1 ring-white/20 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">
                              {item.latestClubName}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {item.team.name} ({item.team.code}) · {item.participations.length}{' '}
                              {item.participations.length === 1 ? 'stemma' : 'stemmi'} ·{' '}
                              {item.victories.length}{' '}
                              {item.victories.length === 1 ? 'coppa vinta' : 'coppe vinte'}
                            </div>
                          </div>
                        </div>

                        {onSetCustomTeamName &&
                          (() => {
                            const activeLeagueName = season.customTeamNames?.[item.team.code];
                            const winCustomName = [...item.victories]
                              .reverse()
                              .find(
                                (v) =>
                                  v.clubName &&
                                  v.clubName.trim().toLowerCase() !==
                                    item.team.name.trim().toLowerCase()
                              )?.clubName;
                            const candidateClubName =
                              item.latestClubName.trim().toLowerCase() !==
                              item.team.name.trim().toLowerCase()
                                ? item.latestClubName
                                : winCustomName ?? null;
                            if (!activeLeagueName && !candidateClubName) return null;

                            return activeLeagueName ? (
                              <button
                                type="button"
                                onClick={() => onSetCustomTeamName(item.team.code, null)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer shrink-0"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Ripristina {item.team.name} in Campionato
                              </button>
                            ) : candidateClubName ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onSetCustomTeamName(item.team.code, candidateClubName, {
                                    allowCupQualified: true,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-sky-400/50 bg-sky-500/10 hover:bg-sky-500/20 text-[11px] font-medium text-sky-200 transition-colors cursor-pointer shrink-0"
                              >
                                <Check className="w-3 h-3" />
                                Mantieni “{candidateClubName}” nei Campionati
                              </button>
                            ) : null;
                          })()}
                      </div>

                      {item.activeBonus && remainingBonus > 0 && (
                        <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-[11px] font-mono text-emerald-300">
                          Bonus Campo +1 attivo · Stagioni {item.activeBonus.bonusStartSeason}–{item.activeBonus.bonusEndSeason} ({remainingBonus}{' '}
                          {remainingBonus === 1 ? 'campionato rimanente' : 'campionati rimanenti'})
                        </div>
                      )}

                      {/* Earned Winner Cups & Commemorative Participation Crests */}
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        {item.victories.map((v) => (
                          <div
                            key={v.id}
                            className="flex flex-col items-center bg-[#111B27] border border-amber-400/40 rounded-lg p-2 w-24 text-center"
                          >
                            <CupTrophy tier={v.cupTier} className="w-14 h-14" />
                            <span className="text-[10px] font-bold text-amber-300 mt-1 leading-tight">
                              Coppa {CUP_TIER_META[v.cupTier].shortName}
                            </span>
                            <span className="text-[9px] font-mono text-slate-400">
                              Stag. {v.earnedAtSeason}
                            </span>
                          </div>
                        ))}

                        {item.participations.map((p) => (
                          <div
                            key={`${p.cycleNumber}-${p.cupTier}`}
                            className="flex flex-col items-center bg-[#111B27] border border-slate-800 rounded-lg p-2 w-24 text-center"
                          >
                            <CupParticipationCrest
                              tier={p.cupTier}
                              participationNumber={p.participationOrder}
                              className="w-12 h-14"
                            />
                            <span className="text-[10px] font-semibold text-slate-200 mt-1 leading-tight">
                              {CUP_TIER_META[p.cupTier].shortName} · {toRomanNumeral(p.participationOrder)}
                            </span>
                            <span className="text-[9px] font-mono text-slate-400">
                              Ciclo {p.cycleNumber} · {p.position}°
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Online Winners Hall of Fame */}
          {user && onlineWinnersFeed.length > 0 && (
            <section className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-6 space-y-3">
              <h2 className="font-display text-xl font-bold text-white">
                Vincitori Recenti Coppe Online
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {onlineWinnersFeed.map((w) => (
                  <div
                    key={w.matchId}
                    className={`bg-[#0D1520] border ${CUP_TIER_META[w.cupTier].borderClass} rounded-xl p-3 flex items-center gap-3`}
                  >
                    <CupTrophy tier={w.cupTier} className="w-12 h-12" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <CountryFlag code={w.winnerFlagCode} name={w.winnerName} className="w-4 h-3 shrink-0" />
                        <span className="text-xs font-bold text-white truncate">{w.winnerName}</span>
                      </div>
                      <div className={`text-[11px] font-semibold ${CUP_TIER_META[w.cupTier].accentClass}`}>
                        {CUP_TIER_META[w.cupTier].name} ({w.scoreLine} vs {w.opponentName})
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {w.winnerOwner} · Coppa Speciale + Campo +1
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TEAM CUSTOMIZATION MODAL (Name + Logo + National Flag; preserves qualifiedLevel) */}
      {editingEntry && activeCycle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="customize-squad-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#111B27] border border-slate-700 rounded-xl p-4 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2
                  id="customize-squad-title"
                  className="font-display text-2xl font-bold text-white"
                >
                  Personalizza Squadra Qualificata
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {CUP_TIER_META[editingEntry.cupTier].name} · {editingEntry.position}° posto ({editingEntry.team.name}) ·{' '}
                  <strong className="text-amber-300">
                    Livello {editingEntry.qualifiedLevel} bloccato ({LEVEL_CONFIG[editingEntry.qualifiedLevel].goalLineLabel})
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Chiudi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Preview */}
            <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CupClubLogo logoId={draftLogoId} color={draftLogoColor} className="w-12 h-12" />
                <CountryFlag
                  code={draftFlagCode}
                  name={draftName}
                  className="w-8 h-5 ring-1 ring-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-base font-bold text-white truncate">
                    {draftName.trim() || editingEntry.team.name}
                  </div>
                  <div className="text-xs font-mono text-slate-400">
                    {CUP_TIER_META[editingEntry.cupTier].name} · Livello {editingEntry.qualifiedLevel} (
                    {LEVEL_CONFIG[editingEntry.qualifiedLevel].goalLineLabel})
                  </div>
                </div>
              </div>
            </div>

            {/* Team Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="custom-club-name"
                className="block text-xs font-semibold text-slate-200"
              >
                Nome della Squadra (2–30 caratteri)
              </label>
              <input
                id="custom-club-name"
                type="text"
                maxLength={30}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Es. Real Milano FC"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D1520] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Club Logo + Color */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-200">
                Scegli Logo e Colore Club
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {CLUB_LOGO_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraftLogoId(opt.id)}
                    className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                      draftLogoId === opt.id
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-slate-800 bg-[#0D1520] hover:border-slate-600'
                    }`}
                  >
                    <CupClubLogo logoId={opt.id} color={draftLogoColor} className="w-9 h-9" />
                    <span className="text-[10px] text-slate-300 truncate w-full text-center">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {CLUB_LOGO_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setDraftLogoColor(c.hex)}
                    title={c.label}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      draftLogoColor === c.hex
                        ? 'border-white scale-110'
                        : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={`Colore ${c.label}`}
                  />
                ))}
              </div>
            </div>

            {/* National Flag Picker */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200">
                  Abbina Bandiera Nazionale ({draftFlagCode})
                </span>
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={flagSearch}
                    onChange={(e) => setFlagSearch(e.target.value)}
                    placeholder="Cerca bandiera o sigla..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0D1520] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>
              <div className="max-h-40 overflow-y-auto grid grid-cols-3 sm:grid-cols-5 gap-1.5 p-2 rounded-lg bg-[#0D1520] border border-slate-800">
                {filteredFlags.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => setDraftFlagCode(t.code)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-left transition-colors ${
                      draftFlagCode === t.code
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <CountryFlag code={t.code} name={t.name} className="w-5 h-3.5 shrink-0" />
                    <span className="text-[11px] truncate">{t.code}</span>
                  </button>
                ))}
              </div>
            </div>

            {customizeNotice && (
              <div className="px-3.5 py-2.5 rounded-lg bg-amber-500/10 border border-amber-400/50 text-xs text-amber-200">
                {customizeNotice}
              </div>
            )}

            {customizeError && (
              <div className="px-3.5 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
                {customizeError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={savingCustomization}
                onClick={() => {
                  setEditingEntry(null);
                  setCustomizeNotice(null);
                  setCustomizeError(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-medium text-slate-200 cursor-pointer touch-manipulation"
              >
                Annulla
              </button>
              <button
                type="button"
                disabled={savingCustomization}
                onClick={() => void handleSaveCustomization('LOCAL')}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 text-xs font-semibold text-amber-200 cursor-pointer touch-manipulation"
              >
                Salva in Locale
              </button>
              {activeCycle.isUnlocked && (
                user ? (
                  <>
                    <button
                      type="button"
                      disabled={savingCustomization || publishingKey !== null}
                      onClick={() => void handleSaveCustomization('PUBLISH')}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-xs font-semibold text-slate-950 cursor-pointer touch-manipulation"
                    >
                      {savingCustomization ? 'Invio...' : 'Salva e Pubblica Online'}
                    </button>
                    <button
                      type="button"
                      disabled={savingCustomization || busyTournamentAction}
                      onClick={() => void handleSaveCustomization('ENROLL')}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-xs font-semibold text-slate-950 cursor-pointer touch-manipulation"
                    >
                      {savingCustomization ? 'Iscrizione...' : 'Salva e Iscrivi in Coppa'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleGuestLogin}
                    disabled={authLoading}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-xs font-semibold text-slate-950 cursor-pointer touch-manipulation"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Attiva Coppe (Senza Account)
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* JOIN MATCH MODAL */}
      {joiningMatch && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-match-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md bg-[#111B27] border border-slate-700 rounded-xl p-5 shadow-2xl space-y-4">
            <h2 id="join-match-title" className="font-display text-2xl font-bold text-white">
              Accetta Sfida · {CUP_TIER_META[joiningMatch.cupTier].name}
            </h2>
            <p className="text-xs text-slate-300">
              Avversario: <strong className="text-white">{joiningMatch.homeName}</strong> (
              {joiningMatch.homeOwnerName} · Livello {joiningMatch.homeLevel}). Seleziona la tua squadra della stessa Coppa:
            </p>
            <select
              aria-label="Scegli la tua squadra"
              value={selectedJoinSquadId}
              onChange={(e) => setSelectedJoinSquadId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0D1520] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
            >
              {myPublishedSquads
                .filter((s) => s.cupTier === joiningMatch.cupTier)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.customName} · Livello {s.qualifiedLevel} (Ciclo {s.cycleNumber})
                  </option>
                ))}
            </select>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setJoiningMatch(null)}
                className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleConfirmJoinMatch}
                disabled={!selectedJoinSquadId || busyMatchAction}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
              >
                Scendi in Campo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLAYER PROFILE REGISTRATION MODAL (No Google Account Needed) */}
      {showEmailFormModal && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="player-email-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
        >
          <form
            onSubmit={handleSavePlayerProfile}
            className="w-full max-w-md bg-[#111B27] border border-amber-400/50 rounded-xl p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2
                  id="player-email-form-title"
                  className="font-display text-2xl font-bold text-white flex items-center gap-2"
                >
                  <ShieldCheck className="w-5 h-5 text-amber-400" />
                  Profilo Player Coppe
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Non è necessario alcun account Google: scegli il tuo <strong className="text-white">Nome Player</strong> per iscrivere le squadre alle Coppe dal tuo dispositivo (l’email è facoltativa).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowEmailFormModal(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Chiudi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="player-profile-name"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Nome Player (2–40 caratteri · Obbligatorio)
                </label>
                <input
                  id="player-profile-name"
                  type="text"
                  maxLength={40}
                  value={playerNameInput}
                  onChange={(e) => setPlayerNameInput(e.target.value)}
                  placeholder="Es. Mister Marco"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D1520] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="player-profile-email"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Email di Contatto (Facoltativa)
                </label>
                <input
                  id="player-profile-email"
                  type="email"
                  maxLength={120}
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Facoltativa (es. nome@esempio.it)"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0D1520] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {emailFormError && (
              <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
                {emailFormError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setShowEmailFormModal(false);
                }}
                className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={savingPlayerProfile}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                {savingPlayerProfile ? 'Salvataggio...' : 'Salva Profilo Player'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
