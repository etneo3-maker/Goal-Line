import { getTeamByCode, LEVEL_CONFIG, Team, TeamLevel, TEAMS } from '../data/teams';
import {
  ACTION_PASSES_COUNT,
  createMatchSpecialPlan,
  DEFAULT_MATCH_ABILITY_QUOTAS,
  FieldDirection,
  getLongShotFollowUpMarkers,
  MatchAbilityQuotas,
  reconcileMatchSpecialPlan,
  resolveMatchMovePhysics,
  SpecialAbilityKey,
  TeamAbilityCounts,
  TurnSpecialMarkers,
  ZERO_MATCH_ABILITY_QUOTAS,
  ZERO_TEAM_ABILITY_COUNTS,
} from './matchSpecials';
import { validateCleanPublicText } from './textModeration';

export interface ChampionshipFixture {
  id: string;
  round: number; // 1-based
  homeCode: string;
  awayCode: string;
  homeScore: number | null;
  awayScore: number | null;
  played: boolean;
}

export interface ChampionshipState {
  level: TeamLevel;
  doubleRound: boolean;
  teamCodes: string[];
  fixtures: ChampionshipFixture[];
}

export interface StandingRow {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  coefficient: number;
  previousCoefficient: number | null;
}

export type TeamSeasonOutcome =
  | 'CAMPIONE'
  | 'ARGENTO'
  | 'BRONZO'
  | 'PROMOSSA'
  | 'RETROCESSA'
  | 'SALVA'
  | 'IN_CORSO';

export interface TeamSeasonRecord {
  season: number;
  series: TeamLevel;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  coefficient: number;
  outcome: TeamSeasonOutcome;
}

export interface TeamCareerTotals {
  seasonsPlayed: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  coefficient: number;
  seriesCounts?: Record<TeamLevel, number>;
  seasonHistory?: TeamSeasonRecord[];
}

export interface TeamHistorySummary {
  team: Team;
  currentSeries: TeamLevel;
  currentPosition: number;
  activePitchLevel: TeamLevel;
  completedSeasons: number;
  totalChampionships: number;
  seriesCounts: Record<TeamLevel, number>;
  completedSeriesCounts: Record<TeamLevel, number>;
  titles: number;
  seconds: number;
  thirds: number;
  promotions: number;
  relegations: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  totalPoints: number;
  totalCoefficient: number;
  seasonRecords: TeamSeasonRecord[];
}

export interface GeneralStandingRow {
  team: Team;
  currentSeries: TeamLevel;
  seasonsCompleted: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  archivedPoints: number;
  currentSeasonPoints: number;
  totalPoints: number;
  archivedCoefficient: number;
  currentSeasonCoefficient: number;
  totalCoefficient: number;
}

export interface SeriesExchangeSummary {
  upperLevel: TeamLevel;
  lowerLevel: TeamLevel;
  relegated: string[];
  promoted: string[];
}

export interface SeasonArchiveEntry {
  season: number;
  champion: { code: string; name: string; points: number; coefficient: number };
  second: { code: string; name: string; points: number; coefficient: number };
  third: { code: string; name: string; points: number; coefficient: number };
  relegatedFromA: string[];
  promotedToA: string[];
  exchanges: SeriesExchangeSummary[];
}

export interface CupWinnerAward {
  id: string;
  teamCode: string;
  clubName: string;
  cupTier: CupLeagueTier;
  earnedAtSeason: number;
  bonusStartSeason: number; // inclusive
  bonusEndSeason: number;   // inclusive (3 championships long)
  matchId?: string;
}

export interface CupHallRecord {
  id: string;
  cupTier: CupLeagueTier;
  editionLabel: string;
  winnerCode: string;
  winnerClubName: string;
  winnerFlagCode: string;
  winnerLogoId?: string;
  winnerLogoColor?: string;
  ownerName?: string;
  earnedAtSeason?: number;
  bonusStartSeason?: number;
  bonusEndSeason?: number;
  source: 'TOURNAMENT' | 'MATCH_1V1' | 'AWARD';
}

export const FIXED_BET_STAKE = 3;
export const MAX_BET_STAKE = 4;
export const BET_WIN_DURATION_MATCHES = 3;
export const BET_LOSS_PENALTY_MATCHES = 5;

export type BetOutcomePick = 'WIN' | 'DRAW' | 'LOSS';

export interface ChampionshipBet {
  id: string;
  playerName: string;
  seasonNumber: number;
  level: TeamLevel;
  round: number;
  fixtureId: string;
  teamCode: string;
  opponentCode: string;
  isHome: boolean;
  pick: BetOutcomePick;
  stake: number; // 1..4
  status: 'PENDING' | 'WON' | 'LOST';
  createdAt: number;
  settledAt?: number;
  homeScore?: number;
  awayScore?: number;
}

export interface TeamBetEffect {
  id: string;
  sourceBetId: string;
  playerName: string;
  teamCode: string;
  stake: number; // 1..4
  mode: 'BONUS' | 'PENALTY';
  remainingMatches: number;
  totalMatches: number; // 3 if won, 5 if lost
  createdSeason: number;
  sourceFixtureId: string;
}

export interface ActiveMatchBetDetail {
  effectId: string;
  teamCode: string;
  benefitSide: 'LEFT' | 'RIGHT';
  mode: 'BONUS' | 'PENALTY';
  stake: number;
  remainingMatches: number;
  totalMatches: number;
  playerName: string;
}

export interface MatchBetBonusInfo {
  homeRedDraws: number;
  awayRedDraws: number;
  homeBonusStake: number;
  homePenaltyFromAwayStake: number;
  awayBonusStake: number;
  awayPenaltyFromHomeStake: number;
  activeEffects: ActiveMatchBetDetail[];
}

export interface TeamAbilityProgress {
  earnedOrder: SpecialAbilityKey[];
  cleanSheetStreak: number;
  cleanSheetBucket: number;
  solidUnbeatenStreak: number;
  scoringStreak: number;
  winStreak: number;
  lossStreak: number;
  goallessStreak: number;
  winlessStreak: number;
}

export const SPECIAL_ABILITY_LABELS: Record<SpecialAbilityKey, string> = {
  volley: 'Tiro al Volo',
  keeper: 'Portiere Imbattibile',
  defender: 'Difensore Feroce',
  longShot: 'Tiro dalla Distanza',
  action: 'Azione',
};

export function createEmptyTeamAbilityProgress(): TeamAbilityProgress {
  return {
    earnedOrder: [],
    cleanSheetStreak: 0,
    cleanSheetBucket: 0,
    solidUnbeatenStreak: 0,
    scoringStreak: 0,
    winStreak: 0,
    lossStreak: 0,
    goallessStreak: 0,
    winlessStreak: 0,
  };
}

export function getTeamAbilityCounts(
  teamAbilities: Record<string, TeamAbilityProgress> | undefined,
  teamCode: string
): TeamAbilityCounts {
  const counts: TeamAbilityCounts = { ...ZERO_TEAM_ABILITY_COUNTS };
  const order = teamAbilities?.[teamCode]?.earnedOrder;
  if (!order || order.length === 0) return counts;
  for (const key of order) {
    if (key in counts) {
      counts[key] += 1;
    }
  }
  return counts;
}

export function getMatchAbilityQuotas(
  teamAbilities: Record<string, TeamAbilityProgress> | undefined,
  homeCode: string,
  awayCode: string
): MatchAbilityQuotas {
  return {
    home: getTeamAbilityCounts(teamAbilities, homeCode),
    away: getTeamAbilityCounts(teamAbilities, awayCode),
  };
}

function evaluateTeamMatchAbilities(
  prev: TeamAbilityProgress | undefined,
  goalsFor: number,
  goalsAgainst: number
): TeamAbilityProgress {
  const base = prev
    ? {
        ...prev,
        earnedOrder: [...(prev.earnedOrder ?? [])],
      }
    : createEmptyTeamAbilityProgress();

  const earnedOrder = base.earnedOrder;
  const won = goalsFor > goalsAgainst;
  const lost = goalsFor < goalsAgainst;
  const goalDiff = goalsFor - goalsAgainst;

  // --- Record Positivi (senza limite massimo di 5) ---
  // 1. Portiere Imbattibile: 2 clean sheet consecutivi OPPURE ogni 4 clean sheet totali
  if (goalsAgainst === 0) {
    base.cleanSheetStreak += 1;
    if (base.cleanSheetStreak >= 2) {
      earnedOrder.push('keeper');
      base.cleanSheetStreak = 0;
    }
    base.cleanSheetBucket += 1;
    if (base.cleanSheetBucket >= 4) {
      earnedOrder.push('keeper');
      base.cleanSheetBucket = 0;
    }
  } else {
    base.cleanSheetStreak = 0;
  }

  // 2. Difensore Feroce: 4 partite consecutive senza sconfitte subendo al massimo 1 goal a partita
  if (!lost && goalsAgainst <= 1) {
    base.solidUnbeatenStreak += 1;
    if (base.solidUnbeatenStreak >= 4) {
      earnedOrder.push('defender');
      base.solidUnbeatenStreak = 0;
    }
  } else {
    base.solidUnbeatenStreak = 0;
  }

  // 3. Tiro al Volo: vittoria con almeno 3 goal di scarto
  if (goalDiff >= 3) {
    earnedOrder.push('volley');
  }

  // 4. Tiro dalla Distanza: almeno 4 goal in una partita OPPURE a segno per 5 gare consecutive
  if (goalsFor >= 4) {
    earnedOrder.push('longShot');
  }
  if (goalsFor >= 1) {
    base.scoringStreak += 1;
    if (base.scoringStreak >= 5) {
      earnedOrder.push('longShot');
      base.scoringStreak = 0;
    }
  } else {
    base.scoringStreak = 0;
  }

  // 5. Azione: 3 vittorie consecutive
  if (won) {
    base.winStreak += 1;
    if (base.winStreak >= 3) {
      earnedOrder.push('action');
      base.winStreak = 0;
    }
  } else {
    base.winStreak = 0;
  }

  // --- Record Negativi (rimozione LIFO dell'ultima abilità ottenuta, poi della precedente) ---
  // 1. Goleada subita (>= 5 goal subiti in una gara)
  if (goalsAgainst >= 5) {
    earnedOrder.pop();
  }

  // 2. Caporetto (sconfitta con almeno 4 goal di scarto)
  if (goalsAgainst - goalsFor >= 4) {
    earnedOrder.pop();
  }

  // 3. Crisi di risultati (3 sconfitte consecutive)
  if (lost) {
    base.lossStreak += 1;
    if (base.lossStreak >= 3) {
      base.lossStreak = 0;
      earnedOrder.pop();
    }
  } else {
    base.lossStreak = 0;
  }

  // 4. Sterilità offensiva (3 partite consecutive senza segnare)
  if (goalsFor === 0) {
    base.goallessStreak += 1;
    if (base.goallessStreak >= 3) {
      base.goallessStreak = 0;
      earnedOrder.pop();
    }
  } else {
    base.goallessStreak = 0;
  }

  // 5. Digiuno di vittorie (5 partite consecutive senza vittorie)
  if (!won) {
    base.winlessStreak += 1;
    if (base.winlessStreak >= 5) {
      base.winlessStreak = 0;
      earnedOrder.pop();
    }
  } else {
    base.winlessStreak = 0;
  }

  return base;
}

export function applyCompletedFixtureAbilities(
  state: MultiSeriesSeasonState,
  fixture: ChampionshipFixture
): MultiSeriesSeasonState {
  if (!fixture.played || fixture.homeScore === null || fixture.awayScore === null) {
    return state;
  }

  const prevMap = state.teamAbilities ?? {};
  const nextHome = evaluateTeamMatchAbilities(
    prevMap[fixture.homeCode],
    fixture.homeScore,
    fixture.awayScore
  );
  const nextAway = evaluateTeamMatchAbilities(
    prevMap[fixture.awayCode],
    fixture.awayScore,
    fixture.homeScore
  );

  return {
    ...state,
    teamAbilities: {
      ...prevMap,
      [fixture.homeCode]: nextHome,
      [fixture.awayCode]: nextAway,
    },
  };
}

export interface MultiSeriesSeasonState {
  seasonNumber: number;
  doubleRound: boolean;
  rosters: Record<TeamLevel, string[]>;
  leagues: Record<TeamLevel, ChampionshipState>;
  careerArchive: Record<string, TeamCareerTotals>;
  archive: SeasonArchiveEntry[];
  cupAwards?: CupWinnerAward[];
  customTeamNames?: Record<string, string>;
  cupMatchesPlayed?: Record<string, number>;
  cupRecordedFixtureIds?: string[];
  cupOnlineHall?: CupHallRecord[];
  sportsBets?: ChampionshipBet[];
  betEffects?: TeamBetEffect[];
  teamAbilities?: Record<string, TeamAbilityProgress>;
}

export function getTeamDisplayName(
  teamCode: string,
  fallbackName: string,
  customTeamNames?: Record<string, string>
): string {
  const custom = customTeamNames?.[teamCode]?.trim();
  return custom && custom.length >= 2 ? custom : fallbackName;
}

export function sanitizeCustomTeamName(
  teamCode: string,
  rawName: string | null | undefined
): string | null {
  if (!rawName) return null;
  const check = validateCleanPublicText(rawName, 'Il nome squadra', 2, 30);
  if (!check.valid) return null;
  const cleaned = check.cleaned;
  const originalName = getTeamByCode(teamCode).name.trim().toLowerCase();
  if (cleaned.toLowerCase() === originalName) return null;
  return cleaned;
}

/**
 * Only teams with access to Serie A (currently in Serie A roster) can be renamed.
 * Teams in Serie B, C, D, and Inferiori retain any name earned previously in Serie A
 * but cannot change name until they earn access to Serie A.
 */
export function canRenameTeamInSerieA(
  state: MultiSeriesSeasonState,
  teamCode: string
): boolean {
  return state.rosters[1].includes(teamCode);
}

/**
 * Returns the team codes newly promoted into Serie A for the current season (season 2+).
 */
export function getNewlyPromotedToSerieACodes(
  state: MultiSeriesSeasonState
): string[] {
  if (state.seasonNumber <= 1) return [];
  const prevArchive =
    state.archive.find((a) => a.season === state.seasonNumber - 1) ??
    state.archive[0];
  if (!prevArchive) return [];
  return (prevArchive.promotedToA ?? []).filter((code) =>
    state.rosters[1].includes(code)
  );
}

export function getSerieACustomizedCount(state: MultiSeriesSeasonState): number {
  let count = 0;
  for (const code of state.rosters[1]) {
    const team = getTeamByCode(code);
    const custom = state.customTeamNames?.[code]?.trim();
    if (
      custom &&
      custom.length >= 2 &&
      custom.toLowerCase() !== team.name.trim().toLowerCase()
    ) {
      count += 1;
    }
  }
  return count;
}

export function applySerieACustomTeamNames(
  state: MultiSeriesSeasonState,
  updates: Record<string, string | null>,
  allowCupQualified = false
): MultiSeriesSeasonState {
  const nextNames = { ...(state.customTeamNames ?? {}) };
  let changed = false;

  for (const [teamCode, rawValue] of Object.entries(updates)) {
    const cleaned = sanitizeCustomTeamName(teamCode, rawValue);
    if (cleaned === null) {
      if (Object.prototype.hasOwnProperty.call(nextNames, teamCode)) {
        delete nextNames[teamCode];
        changed = true;
      }
      continue;
    }
    if (!allowCupQualified && !canRenameTeamInSerieA(state, teamCode)) {
      continue;
    }
    if (nextNames[teamCode] !== cleaned) {
      nextNames[teamCode] = cleaned;
      changed = true;
    }
  }

  if (!changed) return state;
  return {
    ...state,
    customTeamNames: nextNames,
  };
}

export function getDefaultRosters(): Record<TeamLevel, string[]> {
  return {
    1: TEAMS.filter((t) => t.level === 1).map((t) => t.code),
    2: TEAMS.filter((t) => t.level === 2).map((t) => t.code),
    3: TEAMS.filter((t) => t.level === 3).map((t) => t.code),
    4: TEAMS.filter((t) => t.level === 4).map((t) => t.code),
    5: TEAMS.filter((t) => t.level === 5).map((t) => t.code),
  };
}

export function getEmptySeriesCounts(): Record<TeamLevel, number> {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

export function getEmptyCareerArchive(): Record<string, TeamCareerTotals> {
  const map: Record<string, TeamCareerTotals> = {};
  for (const t of TEAMS) {
    map[t.code] = {
      seasonsPlayed: 0,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      coefficient: 0,
      seriesCounts: getEmptySeriesCounts(),
      seasonHistory: [],
    };
  }
  return map;
}

/**
 * Generates a balanced round-robin schedule using the circle (Berger) method
 * for the given 20 team codes in a division.
 */
export function createChampionship(
  level: TeamLevel = 1,
  doubleRound = true,
  customTeamCodes?: string[]
): ChampionshipState {
  const codes =
    customTeamCodes && customTeamCodes.length >= 2
      ? [...customTeamCodes]
      : TEAMS.filter((t) => t.level === level).map((t) => t.code);

  const n = codes.length; // 20
  const half = Math.floor(n / 2); // 10
  const rotating = codes.slice(1);
  const totalSingleRounds = n - 1; // 19

  const fixtures: ChampionshipFixture[] = [];

  for (let r = 0; r < totalSingleRounds; r++) {
    const roundNumber = r + 1;
    const order = [codes[0], ...rotating];

    for (let i = 0; i < half; i++) {
      const t1 = order[i];
      const t2 = order[n - 1 - i];
      const swap = (i === 0 && r % 2 === 1) || (i > 0 && (r + i) % 2 === 1);
      const homeCode = swap ? t2 : t1;
      const awayCode = swap ? t1 : t2;

      fixtures.push({
        id: `L${level}-R${roundNumber}-${homeCode}-${awayCode}`,
        round: roundNumber,
        homeCode,
        awayCode,
        homeScore: null,
        awayScore: null,
        played: false,
      });
    }

    const last = rotating.pop()!;
    rotating.unshift(last);
  }

  if (doubleRound) {
    const firstLegCount = fixtures.length;
    for (let i = 0; i < firstLegCount; i++) {
      const f = fixtures[i];
      const returnRound = f.round + totalSingleRounds;
      fixtures.push({
        id: `L${level}-R${returnRound}-${f.awayCode}-${f.homeCode}`,
        round: returnRound,
        homeCode: f.awayCode,
        awayCode: f.homeCode,
        homeScore: null,
        awayScore: null,
        played: false,
      });
    }
  }

  return {
    level,
    doubleRound,
    teamCodes: codes,
    fixtures,
  };
}

export function createInitialSeasonState(doubleRound = true): MultiSeriesSeasonState {
  const rosters = getDefaultRosters();
  return {
    seasonNumber: 1,
    doubleRound,
    rosters,
    leagues: {
      1: createChampionship(1, doubleRound, rosters[1]),
      2: createChampionship(2, doubleRound, rosters[2]),
      3: createChampionship(3, doubleRound, rosters[3]),
      4: createChampionship(4, doubleRound, rosters[4]),
      5: createChampionship(5, doubleRound, rosters[5]),
    },
    careerArchive: getEmptyCareerArchive(),
    archive: [],
    cupAwards: [],
    customTeamNames: {},
    cupMatchesPlayed: {},
    cupRecordedFixtureIds: [],
    cupOnlineHall: [],
    sportsBets: [],
    betEffects: [],
    teamAbilities: {},
  };
}

export function normalizeInitialDoubleRound(
  state: MultiSeriesSeasonState
): MultiSeriesSeasonState {
  if (state.doubleRound || state.seasonNumber !== 1) return state;
  const levels: TeamLevel[] = [1, 2, 3, 4, 5];
  const anyPlayed = levels.some((lvl) =>
    state.leagues[lvl].fixtures.some((f) => f.played)
  );
  if (anyPlayed) return state;
  return createInitialSeasonState(true);
}

/**
 * Resolves the effective pitch level (1..5) for a match between two teams:
 * - Equal levels (diff = 0, in any Series or friendly): both halves use base 14–15 (Level 5).
 * - Different levels (diff = |homeLevel - awayLevel|): weaker team keeps 14–15 (Level 5),
 *   and stronger team lengthens its defensive pitch by `diff` (Level 5 - diff -> e.g. Liv.2 vs Liv.5 => diff 3 => 17–18 vs 14–15).
 */
export function resolveMatchPitchLevels(
  homeLevel: TeamLevel,
  awayLevel: TeamLevel
): { homePitchLevel: TeamLevel; awayPitchLevel: TeamLevel; isReduced: boolean } {
  const diff = Math.abs(homeLevel - awayLevel);
  if (diff === 0) {
    return {
      homePitchLevel: 5,
      awayPitchLevel: 5,
      isReduced: false,
    };
  }
  const extendedLevel = Math.max(1, 5 - diff) as TeamLevel;
  if (homeLevel < awayLevel) {
    return {
      homePitchLevel: extendedLevel,
      awayPitchLevel: 5,
      isReduced: true,
    };
  }
  return {
    homePitchLevel: 5,
    awayPitchLevel: extendedLevel,
    isReduced: true,
  };
}

export interface ResolvedMatchPitchSpecs {
  homePitchLevel: TeamLevel;
  awayPitchLevel: TeamLevel;
  homeDefLimit: number; // 14..19
  awayDefLimit: number; // 14..19
  homeGoalThreshold: number; // 15..20
  awayGoalThreshold: number; // 15..20
  homeLabel: string;
  awayLabel: string;
  isReduced: boolean;
  homeHasCupBonus: boolean;
  awayHasCupBonus: boolean;
}

/**
 * Resolves full pitch dimensions including any active +1 Bonus Campo earned
 * from winning a Golden/Silver/Bronze League Cup (valid for 3 championships).
 */
export function resolveMatchPitchSpecs(
  homeLevel: TeamLevel,
  awayLevel: TeamLevel,
  homeCupBonus = false,
  awayCupBonus = false
): ResolvedMatchPitchSpecs {
  const base = resolveMatchPitchLevels(homeLevel, awayLevel);
  const baseHomeLimit = LEVEL_CONFIG[base.homePitchLevel].defensiveLimit;
  const baseAwayLimit = LEVEL_CONFIG[base.awayPitchLevel].defensiveLimit;

  const homeDefLimit = Math.min(19, baseHomeLimit + (homeCupBonus ? 1 : 0));
  const awayDefLimit = Math.min(19, baseAwayLimit + (awayCupBonus ? 1 : 0));
  const homeGoalThreshold = homeDefLimit + 1;
  const awayGoalThreshold = awayDefLimit + 1;

  return {
    homePitchLevel: base.homePitchLevel,
    awayPitchLevel: base.awayPitchLevel,
    homeDefLimit,
    awayDefLimit,
    homeGoalThreshold,
    awayGoalThreshold,
    homeLabel: `${homeDefLimit}–${homeGoalThreshold}`,
    awayLabel: `${awayDefLimit}–${awayGoalThreshold}`,
    isReduced: base.isReduced,
    homeHasCupBonus: homeCupBonus,
    awayHasCupBonus: awayCupBonus,
  };
}

export const NUMERATORE_ZERO_COUNT = 18;
export const NUMERATORE_DIGIT_COUNT = 8;
export const NUMERATORE_TOTAL_TILES =
  NUMERATORE_ZERO_COUNT + 9 * NUMERATORE_DIGIT_COUNT; // 90

export interface NumeratoreDeckTile {
  id: number;
  value: number;
  drawn: boolean;
  drawnAtTurn: number | null;
}

export function createNumeratoreDeck(): NumeratoreDeckTile[] {
  const tiles: NumeratoreDeckTile[] = [];
  let id = 0;
  for (let i = 0; i < NUMERATORE_ZERO_COUNT; i++) {
    tiles.push({ id: id++, value: 0, drawn: false, drawnAtTurn: null });
  }
  for (let val = 1; val <= 9; val++) {
    for (let c = 0; c < NUMERATORE_DIGIT_COUNT; c++) {
      tiles.push({ id: id++, value: val, drawn: false, drawnAtTurn: null });
    }
  }
  return tiles;
}

export interface MatchScheduleTurn {
  direction: 'RIGHT' | 'LEFT';
  isBonus: boolean;
  isRecordBonus?: boolean;
  isBetBonus?: boolean;
  betMode?: 'BONUS' | 'PENALTY';
  betTeamCode?: string;
}

export interface MatchRecordBonusInfo {
  homeHasRecord: boolean;
  awayHasRecord: boolean;
  homeRecordTitles: string[];
  awayRecordTitles: string[];
}

export interface ChampionshipPointsAdvantage {
  homePoints: number;
  awayPoints: number;
  pointDiff: number;
  leaderSide: 'LEFT' | 'RIGHT' | null;
  extraPlays: number;
  homeTurns: number;
  awayTurns: number;
}

export function isValidChampionshipSchedule(
  schedule: unknown
): schedule is MatchScheduleTurn[] {
  if (!Array.isArray(schedule)) return false;
  let regularCount = 0;
  for (const item of schedule) {
    if (
      !item ||
      typeof item !== 'object' ||
      (item.direction !== 'RIGHT' && item.direction !== 'LEFT')
    ) {
      return false;
    }
    if (!item.isRecordBonus && !item.isBetBonus) {
      regularCount += 1;
    }
  }
  return regularCount === NUMERATORE_TOTAL_TILES;
}

export function drawRandomNumeratoreValue(): number {
  const idx = Math.floor(Math.random() * NUMERATORE_TOTAL_TILES);
  if (idx < NUMERATORE_ZERO_COUNT) return 0;
  return Math.floor((idx - NUMERATORE_ZERO_COUNT) / NUMERATORE_DIGIT_COUNT) + 1;
}

export function createShuffledNumeratoreValues(): number[] {
  const pool: number[] = [];
  for (let i = 0; i < NUMERATORE_ZERO_COUNT; i++) pool.push(0);
  for (let v = 1; v <= 9; v++) {
    for (let c = 0; c < NUMERATORE_DIGIT_COUNT; c++) pool.push(v);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool;
}

/**
 * Computes current championship points (3/1/0) for each team from all played
 * fixtures in that championship, optionally excluding one fixture.
 */
export function getLeaguePointsMap(
  championship: ChampionshipState,
  excludeFixtureId?: string
): Record<string, number> {
  const codes =
    championship.teamCodes && championship.teamCodes.length > 0
      ? championship.teamCodes
      : TEAMS.filter((t) => t.level === championship.level).map((t) => t.code);

  const map: Record<string, number> = {};
  for (const c of codes) {
    map[c] = 0;
  }

  for (const f of championship.fixtures) {
    if (!f.played || f.homeScore === null || f.awayScore === null) continue;
    if (excludeFixtureId && f.id === excludeFixtureId) continue;

    if (f.homeScore > f.awayScore) {
      map[f.homeCode] = (map[f.homeCode] ?? 0) + 3;
    } else if (f.homeScore < f.awayScore) {
      map[f.awayCode] = (map[f.awayCode] ?? 0) + 3;
    } else {
      map[f.homeCode] = (map[f.homeCode] ?? 0) + 1;
      map[f.awayCode] = (map[f.awayCode] ?? 0) + 1;
    }
  }

  return map;
}

export const MAX_CHAMPIONSHIP_BONUS_PLAYS = 3;

export function getChampionshipPointsBonusCount(pointDiff: number): number {
  if (pointDiff <= 3) return 0;
  if (pointDiff <= 6) return 1;
  if (pointDiff <= 10) return 2;
  return MAX_CHAMPIONSHIP_BONUS_PLAYS;
}

export function resolveChampionshipPointsAdvantage(
  homePoints: number,
  awayPoints: number
): ChampionshipPointsAdvantage {
  const pointDiff = Math.abs(homePoints - awayPoints);
  const halfPool = NUMERATORE_TOTAL_TILES / 2; // 45
  const extraPlays = getChampionshipPointsBonusCount(pointDiff);
  const leaderSide: 'LEFT' | 'RIGHT' | null =
    extraPlays === 0 || pointDiff === 0
      ? null
      : homePoints > awayPoints
      ? 'LEFT'
      : 'RIGHT';
  const homeTurns =
    leaderSide === 'LEFT'
      ? halfPool + extraPlays
      : leaderSide === 'RIGHT'
      ? halfPool - extraPlays
      : halfPool;
  const awayTurns = NUMERATORE_TOTAL_TILES - homeTurns;

  return {
    homePoints,
    awayPoints,
    pointDiff,
    leaderSide,
    extraPlays,
    homeTurns,
    awayTurns,
  };
}

/**
 * Returns the currently active RED Calcio Scommesse effect (positive BONUS or
 * negative PENALTY) that a team still has to serve, or null if clear.
 */
export function getTeamActiveBetEffect(
  state: MultiSeriesSeasonState,
  teamCode: string
): TeamBetEffect | null {
  for (const eff of state.betEffects ?? []) {
    if (eff.teamCode === teamCode && eff.remainingMatches > 0 && eff.stake > 0) {
      return eff;
    }
  }
  return null;
}

/**
 * Returns a PENDING bet currently targeting `teamCode`, if any.
 */
export function getTeamPendingBet(
  state: MultiSeriesSeasonState,
  teamCode: string
): ChampionshipBet | null {
  for (const bet of state.sportsBets ?? []) {
    if (bet.status === 'PENDING' && bet.teamCode === teamCode) {
      return bet;
    }
  }
  return null;
}

/**
 * Computes active Red (Calcio Scommesse) extra extractions for a Championship fixture.
 * - BONUS for homeCode -> adds `stake` RED draws for home (RIGHT)
 * - PENALTY against homeCode -> adds `stake` RED draws for away (LEFT)
 * - BONUS for awayCode -> adds `stake` RED draws for away (LEFT)
 * - PENALTY against awayCode -> adds `stake` RED draws for home (RIGHT)
 * Excluded from Cups & Friendlies.
 */
export function resolveMatchBetBonusInfo(
  state: MultiSeriesSeasonState,
  homeCode: string,
  awayCode: string
): MatchBetBonusInfo {
  let homeBonusStake = 0;
  let homePenaltyFromAwayStake = 0;
  let awayBonusStake = 0;
  let awayPenaltyFromHomeStake = 0;
  const activeEffects: ActiveMatchBetDetail[] = [];

  for (const eff of state.betEffects ?? []) {
    if (eff.remainingMatches <= 0 || eff.stake <= 0) continue;
    const safeStake = Math.min(MAX_BET_STAKE, Math.max(1, eff.stake));

    if (eff.teamCode === homeCode) {
      if (eff.mode === 'BONUS') {
        homeBonusStake += safeStake;
        activeEffects.push({
          effectId: eff.id,
          teamCode: eff.teamCode,
          benefitSide: 'LEFT',
          mode: 'BONUS',
          stake: safeStake,
          remainingMatches: eff.remainingMatches,
          totalMatches: eff.totalMatches,
          playerName: eff.playerName,
        });
      } else {
        awayPenaltyFromHomeStake += safeStake;
        activeEffects.push({
          effectId: eff.id,
          teamCode: eff.teamCode,
          benefitSide: 'RIGHT',
          mode: 'PENALTY',
          stake: safeStake,
          remainingMatches: eff.remainingMatches,
          totalMatches: eff.totalMatches,
          playerName: eff.playerName,
        });
      }
    } else if (eff.teamCode === awayCode) {
      if (eff.mode === 'BONUS') {
        awayBonusStake += safeStake;
        activeEffects.push({
          effectId: eff.id,
          teamCode: eff.teamCode,
          benefitSide: 'RIGHT',
          mode: 'BONUS',
          stake: safeStake,
          remainingMatches: eff.remainingMatches,
          totalMatches: eff.totalMatches,
          playerName: eff.playerName,
        });
      } else {
        homePenaltyFromAwayStake += safeStake;
        activeEffects.push({
          effectId: eff.id,
          teamCode: eff.teamCode,
          benefitSide: 'LEFT',
          mode: 'PENALTY',
          stake: safeStake,
          remainingMatches: eff.remainingMatches,
          totalMatches: eff.totalMatches,
          playerName: eff.playerName,
        });
      }
    }
  }

  return {
    homeRedDraws: homeBonusStake + homePenaltyFromAwayStake,
    awayRedDraws: awayBonusStake + awayPenaltyFromHomeStake,
    homeBonusStake,
    homePenaltyFromAwayStake,
    awayBonusStake,
    awayPenaltyFromHomeStake,
    activeEffects,
  };
}

/**
 * Settles any PENDING bets on a completed Championship fixture AND decrements
 * remaining matches on pre-existing active RED effects for both participating teams.
 * Ordering:
 * 1) Consume 1 match from pre-existing active effects on homeCode/awayCode.
 * 2) Settle PENDING bets on `fixture.id` and activate their 3-match BONUS or 5-match PENALTY
 *    starting from the NEXT Championship match.
 */
export function applyCompletedFixtureBetsAndEffects(
  state: MultiSeriesSeasonState,
  fixture: ChampionshipFixture
): MultiSeriesSeasonState {
  if (!fixture.played || fixture.homeScore === null || fixture.awayScore === null) {
    return state;
  }

  const prevEffects = state.betEffects ?? [];
  const prevBets = state.sportsBets ?? [];

  const hasMatchingEffect = prevEffects.some(
    (e) =>
      e.remainingMatches > 0 &&
      (e.teamCode === fixture.homeCode || e.teamCode === fixture.awayCode)
  );
  const hasMatchingPendingBet = prevBets.some(
    (b) => b.status === 'PENDING' && b.fixtureId === fixture.id
  );

  if (!hasMatchingEffect && !hasMatchingPendingBet) {
    return state;
  }

  // Step 1: Decrement pre-existing active effects for both teams in this match
  const nextEffects: TeamBetEffect[] = [];
  for (const eff of prevEffects) {
    if (eff.teamCode === fixture.homeCode || eff.teamCode === fixture.awayCode) {
      const nextRemaining = eff.remainingMatches - 1;
      if (nextRemaining > 0) {
        nextEffects.push({
          ...eff,
          remainingMatches: nextRemaining,
        });
      }
    } else if (eff.remainingMatches > 0) {
      nextEffects.push(eff);
    }
  }

  // Step 2: Settle PENDING bets targeting this fixture and append newly earned effects
  const now = Date.now();
  const nextBets: ChampionshipBet[] = prevBets.map((bet) => {
    if (bet.status !== 'PENDING' || bet.fixtureId !== fixture.id) {
      return bet;
    }

    const homeGoals = fixture.homeScore!;
    const awayGoals = fixture.awayScore!;
    let actualForTeam: BetOutcomePick;
    if (bet.teamCode === fixture.homeCode) {
      actualForTeam =
        homeGoals > awayGoals ? 'WIN' : homeGoals < awayGoals ? 'LOSS' : 'DRAW';
    } else {
      actualForTeam =
        awayGoals > homeGoals ? 'WIN' : awayGoals < homeGoals ? 'LOSS' : 'DRAW';
    }

    const isWon = actualForTeam === bet.pick;
    const safeStake = Math.min(MAX_BET_STAKE, Math.max(1, Math.round(bet.stake)));
    const duration = isWon ? BET_WIN_DURATION_MATCHES : BET_LOSS_PENALTY_MATCHES;

    nextEffects.push({
      id: `eff-${bet.id}`,
      sourceBetId: bet.id,
      playerName: bet.playerName,
      teamCode: bet.teamCode,
      stake: safeStake,
      mode: isWon ? 'BONUS' : 'PENALTY',
      remainingMatches: duration,
      totalMatches: duration,
      createdSeason: state.seasonNumber,
      sourceFixtureId: fixture.id,
    });

    return {
      ...bet,
      status: isWon ? 'WON' : 'LOST',
      settledAt: now,
      homeScore: homeGoals,
      awayScore: awayGoals,
    };
  });

  return {
    ...state,
    sportsBets: nextBets,
    betEffects: nextEffects,
  };
}

function buildRedTurnSpecsForSide(
  betBonus: MatchBetBonusInfo | undefined,
  side: 'LEFT' | 'RIGHT'
): MatchScheduleTurn[] {
  if (!betBonus) return [];
  const direction: 'RIGHT' | 'LEFT' = side === 'LEFT' ? 'RIGHT' : 'LEFT';
  const turns: MatchScheduleTurn[] = [];

  if (betBonus.activeEffects.length > 0) {
    for (const eff of betBonus.activeEffects) {
      if (eff.benefitSide !== side) continue;
      for (let i = 0; i < eff.stake; i++) {
        turns.push({
          direction,
          isBonus: false,
          isRecordBonus: false,
          isBetBonus: true,
          betMode: eff.mode,
          betTeamCode: eff.teamCode,
        });
      }
    }
    return turns;
  }

  const rawCount = side === 'LEFT' ? betBonus.homeRedDraws : betBonus.awayRedDraws;
  for (let i = 0; i < rawCount; i++) {
    turns.push({
      direction,
      isBonus: false,
      isRecordBonus: false,
      isBetBonus: true,
      betMode: 'BONUS',
    });
  }
  return turns;
}

/**
 * Builds a championship match schedule:
 * - Base 90 turns matching the 90 Numeratore tiles, with up to ±3 turns
 *   shifted in favor of the points leader (Verde).
 * - +1 extra yellow extraction for each 1st-place Albo dei Record holder (Giallo).
 * - +N extra red extractions from Calcio Scommesse wins/losses (Rosso).
 * Used exclusively in Championships (NOT in Cups).
 */
export function createChampionshipTurnSchedule(
  homePoints: number,
  awayPoints: number,
  recordBonus?: { homeHasRecord: boolean; awayHasRecord: boolean },
  betBonus?: MatchBetBonusInfo
): MatchScheduleTurn[] {
  const schedule: MatchScheduleTurn[] = Array.from(
    { length: NUMERATORE_TOTAL_TILES },
    (_, idx) => ({
      direction: idx % 2 === 0 ? 'RIGHT' : 'LEFT',
      isBonus: false,
      isRecordBonus: false,
      isBetBonus: false,
    })
  );

  const adv = resolveChampionshipPointsAdvantage(homePoints, awayPoints);
  if (adv.extraPlays > 0 && adv.leaderSide) {
    const bonusDirection: 'RIGHT' | 'LEFT' =
      adv.leaderSide === 'LEFT' ? 'RIGHT' : 'LEFT';

    const trailingIndices: number[] = [];
    for (let i = 0; i < NUMERATORE_TOTAL_TILES; i++) {
      if (schedule[i].direction !== bonusDirection) {
        trailingIndices.push(i);
      }
    }

    for (let i = trailingIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = trailingIndices[i];
      trailingIndices[i] = trailingIndices[j];
      trailingIndices[j] = tmp;
    }

    for (let k = 0; k < adv.extraPlays; k++) {
      const idx = trailingIndices[k];
      schedule[idx] = {
        direction: bonusDirection,
        isBonus: true,
        isRecordBonus: false,
        isBetBonus: false,
      };
    }
  }

  // Yellow: +1 extra extraction at a random point for each 1st-place Record holder
  if (recordBonus?.homeHasRecord) {
    const insertAt = Math.floor(Math.random() * (schedule.length + 1));
    schedule.splice(insertAt, 0, {
      direction: 'RIGHT',
      isBonus: false,
      isRecordBonus: true,
      isBetBonus: false,
    });
  }
  if (recordBonus?.awayHasRecord) {
    const insertAt = Math.floor(Math.random() * (schedule.length + 1));
    schedule.splice(insertAt, 0, {
      direction: 'LEFT',
      isBonus: false,
      isRecordBonus: true,
      isBetBonus: false,
    });
  }

  // Red: extra extractions from active Calcio Scommesse bonuses/penalties
  const homeRedTurns = buildRedTurnSpecsForSide(betBonus, 'LEFT');
  const awayRedTurns = buildRedTurnSpecsForSide(betBonus, 'RIGHT');
  for (const rt of [...homeRedTurns, ...awayRedTurns]) {
    const insertAt = Math.floor(Math.random() * (schedule.length + 1));
    schedule.splice(insertAt, 0, rt);
  }

  return schedule;
}

/**
 * Reconciles a championship schedule for an active match from an ongoing
 * championship (at turn 0 or already mid-match) when no schedule existed yet,
 * standings updated before kick-off, or record-holder / betting bonus changed.
 */
export function reconcileChampionshipTurnSchedule(
  homePoints: number,
  awayPoints: number,
  playedTurns: MatchScheduleTurn[],
  fallbackStartDirection: 'RIGHT' | 'LEFT' = 'RIGHT',
  recordBonus?: { homeHasRecord: boolean; awayHasRecord: boolean },
  betBonus?: MatchBetBonusInfo
): MatchScheduleTurn[] {
  const k = playedTurns.length;
  if (k === 0) {
    return createChampionshipTurnSchedule(
      homePoints,
      awayPoints,
      recordBonus,
      betBonus
    );
  }

  const adv = resolveChampionshipPointsAdvantage(homePoints, awayPoints);
  const prefix: MatchScheduleTurn[] = playedTurns.map((t) => ({
    direction: t.direction,
    isBonus: Boolean(t.isBonus),
    isRecordBonus: Boolean(t.isRecordBonus),
    isBetBonus: Boolean(t.isBetBonus),
    betMode: t.betMode,
    betTeamCode: t.betTeamCode,
  }));

  const regularPlayed = prefix.filter((t) => !t.isRecordBonus && !t.isBetBonus);
  const remainingRegularCount = Math.max(
    0,
    NUMERATORE_TOTAL_TILES - regularPlayed.length
  );

  const playedHomeRegular = regularPlayed.filter(
    (t) => t.direction === 'RIGHT'
  ).length;
  const targetRemainingHome = Math.max(
    0,
    Math.min(remainingRegularCount, adv.homeTurns - playedHomeRegular)
  );

  const tail: MatchScheduleTurn[] = Array.from(
    { length: remainingRegularCount },
    (_, offset) => {
      const dir: 'RIGHT' | 'LEFT' =
        offset % 2 === 0
          ? fallbackStartDirection
          : fallbackStartDirection === 'RIGHT'
          ? 'LEFT'
          : 'RIGHT';
      return {
        direction: dir,
        isBonus: false,
        isRecordBonus: false,
        isBetBonus: false,
      };
    }
  );

  const baseHome = tail.filter((t) => t.direction === 'RIGHT').length;
  if (targetRemainingHome !== baseHome) {
    const targetDir: 'RIGHT' | 'LEFT' =
      targetRemainingHome > baseHome ? 'RIGHT' : 'LEFT';
    const flipCount = Math.abs(targetRemainingHome - baseHome);
    const candidateIndices: number[] = [];
    for (let i = 0; i < tail.length; i++) {
      if (tail[i].direction !== targetDir) {
        candidateIndices.push(i);
      }
    }
    for (let i = candidateIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = candidateIndices[i];
      candidateIndices[i] = candidateIndices[j];
      candidateIndices[j] = tmp;
    }
    for (let c = 0; c < flipCount && c < candidateIndices.length; c++) {
      tail[candidateIndices[c]] = {
        direction: targetDir,
        isBonus: true,
        isRecordBonus: false,
        isBetBonus: false,
      };
    }
  }

  const homeAlreadyPlayedRecord = prefix.some(
    (t) => t.isRecordBonus && t.direction === 'RIGHT'
  );
  const awayAlreadyPlayedRecord = prefix.some(
    (t) => t.isRecordBonus && t.direction === 'LEFT'
  );

  if (recordBonus?.homeHasRecord && !homeAlreadyPlayedRecord) {
    const insertAt = Math.floor(Math.random() * (tail.length + 1));
    tail.splice(insertAt, 0, {
      direction: 'RIGHT',
      isBonus: false,
      isRecordBonus: true,
      isBetBonus: false,
    });
  }
  if (recordBonus?.awayHasRecord && !awayAlreadyPlayedRecord) {
    const insertAt = Math.floor(Math.random() * (tail.length + 1));
    tail.splice(insertAt, 0, {
      direction: 'LEFT',
      isBonus: false,
      isRecordBonus: true,
      isBetBonus: false,
    });
  }

  // Reconcile any unplayed Red Calcio Scommesse turns
  const homePlayedRedCount = prefix.filter(
    (t) => t.isBetBonus && t.direction === 'RIGHT'
  ).length;
  const awayPlayedRedCount = prefix.filter(
    (t) => t.isBetBonus && t.direction === 'LEFT'
  ).length;
  const homeRedTurns = buildRedTurnSpecsForSide(betBonus, 'LEFT').slice(
    homePlayedRedCount
  );
  const awayRedTurns = buildRedTurnSpecsForSide(betBonus, 'RIGHT').slice(
    awayPlayedRedCount
  );
  for (const rt of [...homeRedTurns, ...awayRedTurns]) {
    const insertAt = Math.floor(Math.random() * (tail.length + 1));
    tail.splice(insertAt, 0, rt);
  }

  return [...prefix, ...tail];
}

/**
 * Simulates a single match using the exact 90-tile Numeratore rules:
 * 18x 0 + 8x (1..9), cursor starts at 0, resetting cursor to 0 after each goal.
 * In Championship matches:
 * - `pointsBonus` reallocates tiered Verde turns within the 90 extractions
 *   (0 for ≤3 pt diff, +1 for 4–6, +2 for 7–10, +3 for >10).
 * - `recordBonus` grants +1 extra extraction to each 1st-place Albo dei Record holder (Giallo).
 * - `betBonus` grants +N extra red extractions from active Calcio Scommesse bonuses/penalties (Rosso).
 */
/**
 * Reorders remaining regular turns in a Championship schedule right after a special streak
 * trigger (`streakCount = 1` for Tiro dalla Distanza, `streakCount = 3` for Azione,
 * or `streakCount = 0` when an Azione is interrupted so alternation immediately resumes
 * with the opponent) while preserving any pending Yellow (Record), Red (Scommesse),
 * and Green (Differenza Punti) bonus turns.
 */
export function applyConsecutiveTurnOverride(
  schedule: MatchScheduleTurn[],
  nextIdx: number,
  attackingDir: 'RIGHT' | 'LEFT',
  streakCount = 1
): MatchScheduleTurn[] {
  if (nextIdx < 0 || nextIdx >= schedule.length) {
    return schedule;
  }

  const copy = schedule.map((t) => ({ ...t }));
  const oppositeDir: 'RIGHT' | 'LEFT' =
    attackingDir === 'RIGHT' ? 'LEFT' : 'RIGHT';

  // Preserve Yellow/Red extra turns and Green bonus counts across [nextIdx .. end]
  let greenRightRemaining = 0;
  let greenLeftRemaining = 0;
  const regularIndices: number[] = [];
  for (let i = nextIdx; i < copy.length; i++) {
    const t = copy[i];
    if (t.isRecordBonus || t.isBetBonus) continue;
    if (t.isBonus) {
      if (t.direction === 'RIGHT') greenRightRemaining += 1;
      else greenLeftRemaining += 1;
    }
    regularIndices.push(i);
  }

  // If streakCount > 0 and `nextIdx` happens to be a Yellow/Red extra turn, swap it with the first regular slot after `nextIdx`
  if (streakCount > 0 && (copy[nextIdx].isRecordBonus || copy[nextIdx].isBetBonus)) {
    const firstRegPos = regularIndices.findIndex((idx) => idx > nextIdx);
    if (firstRegPos !== -1) {
      const regIdx = regularIndices[firstRegPos];
      const bonusTurn = copy[nextIdx];
      copy[nextIdx] = copy[regIdx];
      copy[regIdx] = bonusTurn;
      regularIndices[firstRegPos] = nextIdx;
      regularIndices.sort((a, b) => a - b);
    }
  }

  const assignedStreak = Math.max(0, Math.min(streakCount, regularIndices.length));
  for (let k = 0; k < assignedStreak; k++) {
    const schedIdx = regularIndices[k];
    copy[schedIdx] = {
      direction: attackingDir,
      isBonus: false,
      isRecordBonus: false,
      isBetBonus: false,
    };
  }

  const tailRegularIndices = regularIndices.slice(assignedStreak);
  tailRegularIndices.forEach((schedIdx, offset) => {
    copy[schedIdx] = {
      direction: offset % 2 === 0 ? oppositeDir : attackingDir,
      isBonus: false,
      isRecordBonus: false,
      isBetBonus: false,
    };
  });

  const applyGreen = (targetDir: 'RIGHT' | 'LEFT', count: number) => {
    if (count <= 0) return;
    const candidates = tailRegularIndices.filter(
      (idx) => copy[idx].direction !== targetDir && !copy[idx].isBonus
    );
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = candidates[i];
      candidates[i] = candidates[j];
      candidates[j] = tmp;
    }
    for (let k = 0; k < count && k < candidates.length; k++) {
      copy[candidates[k]] = {
        direction: targetDir,
        isBonus: true,
        isRecordBonus: false,
        isBetBonus: false,
      };
    }
  };

  applyGreen('RIGHT', greenRightRemaining);
  applyGreen('LEFT', greenLeftRemaining);

  return copy;
}

export function applyLongShotTurnOrderOverride(
  schedule: MatchScheduleTurn[],
  nextIdx: number,
  attackingDir: 'RIGHT' | 'LEFT'
): MatchScheduleTurn[] {
  return applyConsecutiveTurnOverride(schedule, nextIdx, attackingDir, 1);
}

export function simulateNumeratoreMatch(
  homeTeam: Team,
  awayTeam: Team,
  homePitchLevel?: TeamLevel,
  awayPitchLevel?: TeamLevel,
  homeCupBonus = false,
  awayCupBonus = false,
  pointsBonus?: { homePoints: number; awayPoints: number },
  recordBonus?: { homeHasRecord: boolean; awayHasRecord: boolean },
  betBonus?: MatchBetBonusInfo,
  abilityQuotas: MatchAbilityQuotas = ZERO_MATCH_ABILITY_QUOTAS
): { homeScore: number; awayScore: number } {
  const pool = createShuffledNumeratoreValues();

  const rawHomeLevel = homePitchLevel ?? homeTeam.level;
  const rawAwayLevel = awayPitchLevel ?? awayTeam.level;
  const specs = resolveMatchPitchSpecs(
    rawHomeLevel,
    rawAwayLevel,
    homeCupBonus,
    awayCupBonus
  );

  const hasRedBonuses = Boolean(
    betBonus && (betBonus.homeRedDraws > 0 || betBonus.awayRedDraws > 0)
  );
  const needsSchedule =
    Boolean(pointsBonus && pointsBonus.homePoints !== pointsBonus.awayPoints) ||
    Boolean(recordBonus?.homeHasRecord || recordBonus?.awayHasRecord) ||
    hasRedBonuses;

  let schedule = needsSchedule
    ? createChampionshipTurnSchedule(
        pointsBonus?.homePoints ?? 0,
        pointsBonus?.awayPoints ?? 0,
        recordBonus,
        betBonus
      )
    : null;

  const totalSteps = schedule ? schedule.length : pool.length;
  let directions: FieldDirection[] = schedule
    ? schedule.map((t) => t.direction)
    : Array.from({ length: totalSteps }, (_, idx) =>
        idx % 2 === 0 ? 'RIGHT' : 'LEFT'
      );
  let specialPlan = createMatchSpecialPlan(directions, undefined, abilityQuotas);

  let cursor = 0;
  let homeScore = 0;
  let awayScore = 0;
  let tileIdx = 0;
  let pendingFollowUpFrom: TurnSpecialMarkers | null = null;
  let actionPassesLeft = 0;

  for (let idx = 0; idx < totalSteps; idx++) {
    const turn = schedule ? schedule[idx] : null;
    const turnDir = directions[idx];
    const oppositeDir: FieldDirection = turnDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
    const isExtraPoolDraw = Boolean(turn?.isRecordBonus || turn?.isBetBonus);
    const val =
      isExtraPoolDraw || tileIdx >= pool.length
        ? drawRandomNumeratoreValue()
        : pool[tileIdx++];

    const baseMarkers = specialPlan[idx] ?? null;
    const activeMarkers: TurnSpecialMarkers | null = pendingFollowUpFrom
      ? getLongShotFollowUpMarkers(pendingFollowUpFrom, baseMarkers)
      : baseMarkers;
    pendingFollowUpFrom = null;

    const isInsideAction = actionPassesLeft > 0;
    const resolution = resolveMatchMovePhysics({
      startPos: cursor,
      drawnValue: val,
      direction: turnDir,
      leftDefLimit: specs.homeDefLimit,
      rightDefLimit: specs.awayDefLimit,
      markers: activeMarkers,
      suppressActionTrigger: isInsideAction,
    });

    if (resolution.goalBy === 'LEFT') {
      homeScore += 1;
    } else if (resolution.goalBy === 'RIGHT') {
      awayScore += 1;
    }
    cursor = resolution.nextCursorPos;

    if (isInsideAction) {
      const interrupted =
        resolution.defenderCleared ||
        resolution.keeperSaved ||
        resolution.longShotTriggered ||
        resolution.goalBy !== null;
      if (interrupted) {
        actionPassesLeft = 0;
        if (resolution.longShotTriggered && idx + 1 < totalSteps) {
          pendingFollowUpFrom = activeMarkers;
          if (schedule) {
            schedule = applyConsecutiveTurnOverride(schedule, idx + 1, turnDir, 1);
            directions = schedule.map((t) => t.direction);
          } else {
            directions[idx + 1] = turnDir;
            for (let j = idx + 2; j < totalSteps; j++) {
              directions[j] = (j - (idx + 2)) % 2 === 0 ? oppositeDir : turnDir;
            }
          }
          specialPlan = reconcileMatchSpecialPlan(
            specialPlan,
            directions,
            idx + 1,
            undefined,
            abilityQuotas
          );
          specialPlan[idx + 1] = getLongShotFollowUpMarkers(
            activeMarkers,
            specialPlan[idx + 1]
          );
        } else if (idx + 1 < totalSteps) {
          if (schedule) {
            schedule = applyConsecutiveTurnOverride(schedule, idx + 1, turnDir, 0);
            directions = schedule.map((t) => t.direction);
          } else {
            for (let j = idx + 1; j < totalSteps; j++) {
              directions[j] = (j - (idx + 1)) % 2 === 0 ? oppositeDir : turnDir;
            }
          }
          specialPlan = reconcileMatchSpecialPlan(
            specialPlan,
            directions,
            idx + 1,
            undefined,
            abilityQuotas
          );
        }
      } else {
        actionPassesLeft -= 1;
      }
      continue;
    }

    if (resolution.longShotTriggered && idx + 1 < totalSteps) {
      pendingFollowUpFrom = activeMarkers;
      if (schedule) {
        schedule = applyLongShotTurnOrderOverride(schedule, idx + 1, turnDir);
        directions = schedule.map((t) => t.direction);
      } else {
        directions[idx + 1] = turnDir;
        for (let j = idx + 2; j < totalSteps; j++) {
          directions[j] = (j - (idx + 2)) % 2 === 0 ? oppositeDir : turnDir;
        }
      }
      specialPlan = reconcileMatchSpecialPlan(
        specialPlan,
        directions,
        idx + 1,
        undefined,
        abilityQuotas
      );
      specialPlan[idx + 1] = getLongShotFollowUpMarkers(
        activeMarkers,
        specialPlan[idx + 1]
      );
    } else if (resolution.actionTriggered && idx + 1 < totalSteps) {
      const actionDir: FieldDirection = resolution.actionDirection ?? oppositeDir;
      const afterActionOppositeDir: FieldDirection =
        actionDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
      const grant = Math.min(ACTION_PASSES_COUNT, totalSteps - (idx + 1));
      actionPassesLeft = grant;
      if (schedule) {
        schedule = applyConsecutiveTurnOverride(schedule, idx + 1, actionDir, grant);
        directions = schedule.map((t) => t.direction);
      } else {
        for (let k = 0; k < grant; k++) {
          directions[idx + 1 + k] = actionDir;
        }
        for (let j = idx + 1 + grant; j < totalSteps; j++) {
          directions[j] =
            (j - (idx + 1 + grant)) % 2 === 0 ? afterActionOppositeDir : actionDir;
        }
      }
      specialPlan = reconcileMatchSpecialPlan(
        specialPlan,
        directions,
        idx + 1,
        undefined,
        abilityQuotas
      );
    }
  }

  return { homeScore, awayScore };
}

/**
 * Computes progressive standings up to a given round number using the
 * league's current team roster and series multiplier.
 */
export function computeStandings(
  championship: ChampionshipState,
  upToRound?: number,
  sortBy: 'COEFFICIENT' | 'POINTS' = 'COEFFICIENT'
): StandingRow[] {
  const codes =
    championship.teamCodes && championship.teamCodes.length > 0
      ? championship.teamCodes
      : TEAMS.filter((t) => t.level === championship.level).map((t) => t.code);

  const leagueTeams = codes.map((c) => getTeamByCode(c));
  const multiplier = LEVEL_CONFIG[championship.level].seriesMultiplier;

  const accumulate = (maxRound?: number) => {
    const map = new Map<
      string,
      {
        played: number;
        won: number;
        drawn: number;
        lost: number;
        goalsFor: number;
        goalsAgainst: number;
        points: number;
      }
    >();

    for (const t of leagueTeams) {
      map.set(t.code, {
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      });
    }

    for (const f of championship.fixtures) {
      if (!f.played || f.homeScore === null || f.awayScore === null) continue;
      if (maxRound !== undefined && f.round > maxRound) continue;

      const home = map.get(f.homeCode);
      const away = map.get(f.awayCode);
      if (!home || !away) continue;

      home.played += 1;
      away.played += 1;
      home.goalsFor += f.homeScore;
      home.goalsAgainst += f.awayScore;
      away.goalsFor += f.awayScore;
      away.goalsAgainst += f.homeScore;

      if (f.homeScore > f.awayScore) {
        home.won += 1;
        home.points += 3;
        away.lost += 1;
      } else if (f.homeScore < f.awayScore) {
        away.won += 1;
        away.points += 3;
        home.lost += 1;
      } else {
        home.drawn += 1;
        away.drawn += 1;
        home.points += 1;
        away.points += 1;
      }
    }

    return map;
  };

  const currentMap = accumulate(upToRound);
  const prevMap =
    upToRound !== undefined && upToRound > 1 ? accumulate(upToRound - 1) : null;

  const rows: StandingRow[] = leagueTeams.map((team) => {
    const s = currentMap.get(team.code)!;
    const goalDiff = s.goalsFor - s.goalsAgainst;
    const baseScore = s.points + goalDiff * 0.5;
    const coefficient = Number((baseScore * multiplier).toFixed(2));

    let previousCoefficient: number | null = null;
    if (prevMap) {
      const p = prevMap.get(team.code)!;
      const pDiff = p.goalsFor - p.goalsAgainst;
      previousCoefficient = Number(((p.points + pDiff * 0.5) * multiplier).toFixed(2));
    }

    return {
      team,
      played: s.played,
      won: s.won,
      drawn: s.drawn,
      lost: s.lost,
      goalsFor: s.goalsFor,
      goalsAgainst: s.goalsAgainst,
      goalDiff,
      points: s.points,
      coefficient,
      previousCoefficient,
    };
  });

  rows.sort((a, b) => {
    if (sortBy === 'COEFFICIENT') {
      if (b.coefficient !== a.coefficient) return b.coefficient - a.coefficient;
      if (b.points !== a.points) return b.points - a.points;
    } else {
      if (b.points !== a.points) return b.points - a.points;
      if (b.coefficient !== a.coefficient) return b.coefficient - a.coefficient;
    }
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.team.rank - b.team.rank;
  });

  return rows;
}

/**
 * Computes the General Standings across ALL 100 teams, preserving points &
 * series-weighted coefficients from every previous season plus the current season.
 */
export function computeGeneralStandings(
  state: MultiSeriesSeasonState,
  sortBy: 'COEFFICIENT' | 'POINTS' = 'COEFFICIENT'
): GeneralStandingRow[] {
  const levels: TeamLevel[] = [1, 2, 3, 4, 5];
  const currentTeamSeries = new Map<string, TeamLevel>();
  const currentSeasonRowMap = new Map<string, StandingRow>();

  for (const lvl of levels) {
    const rows = computeStandings(state.leagues[lvl]);
    for (const r of rows) {
      currentTeamSeries.set(r.team.code, lvl);
      currentSeasonRowMap.set(r.team.code, r);
    }
  }

  const archiveMap = state.careerArchive ?? getEmptyCareerArchive();

  const generalRows: GeneralStandingRow[] = TEAMS.map((team) => {
    const archived = archiveMap[team.code] ?? {
      seasonsPlayed: 0,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      coefficient: 0,
    };
    const curr = currentSeasonRowMap.get(team.code);
    const currentSeries = currentTeamSeries.get(team.code) ?? team.level;

    const currPlayed = curr?.played ?? 0;
    const currWon = curr?.won ?? 0;
    const currDrawn = curr?.drawn ?? 0;
    const currLost = curr?.lost ?? 0;
    const currGF = curr?.goalsFor ?? 0;
    const currGS = curr?.goalsAgainst ?? 0;
    const currPoints = curr?.points ?? 0;
    const currCoeff = curr?.coefficient ?? 0;

    const totalGF = archived.goalsFor + currGF;
    const totalGS = archived.goalsAgainst + currGS;

    return {
      team,
      currentSeries,
      seasonsCompleted: archived.seasonsPlayed,
      played: archived.played + currPlayed,
      won: archived.won + currWon,
      drawn: archived.drawn + currDrawn,
      lost: archived.lost + currLost,
      goalsFor: totalGF,
      goalsAgainst: totalGS,
      goalDiff: totalGF - totalGS,
      archivedPoints: archived.points,
      currentSeasonPoints: currPoints,
      totalPoints: archived.points + currPoints,
      archivedCoefficient: Number(archived.coefficient.toFixed(2)),
      currentSeasonCoefficient: Number(currCoeff.toFixed(2)),
      totalCoefficient: Number((archived.coefficient + currCoeff).toFixed(2)),
    };
  });

  generalRows.sort((a, b) => {
    if (sortBy === 'COEFFICIENT') {
      if (b.totalCoefficient !== a.totalCoefficient) {
        return b.totalCoefficient - a.totalCoefficient;
      }
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
    } else {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (b.totalCoefficient !== a.totalCoefficient) {
        return b.totalCoefficient - a.totalCoefficient;
      }
    }
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.team.rank - b.team.rank;
  });

  return generalRows;
}

/**
 * Transitions ALL 5 series to the next season:
 * - Preserves each team's accumulated points and series-weighted coefficient in careerArchive
 * - Applies 4-relegated / 4-promoted swaps between every adjacent pair of series:
 *   1 <-> 2, 2 <-> 3, 3 <-> 4, 4 <-> 5
 * - Archives Serie A podium (1st ORO, 2nd ARGENTO, 3rd BRONZO) and all exchanges
 */
export function advanceToNextSeason(
  state: MultiSeriesSeasonState
): MultiSeriesSeasonState {
  const levels: TeamLevel[] = [1, 2, 3, 4, 5];
  const standingsByLevel: Record<TeamLevel, StandingRow[]> = {
    1: computeStandings(state.leagues[1]),
    2: computeStandings(state.leagues[2]),
    3: computeStandings(state.leagues[3]),
    4: computeStandings(state.leagues[4]),
    5: computeStandings(state.leagues[5]),
  };

  // 1. Persist every team's season points & series-weighted coefficient into careerArchive
  const nextArchiveMap: Record<string, TeamCareerTotals> = {
    ...(state.careerArchive ?? getEmptyCareerArchive()),
  };

  for (const lvl of levels) {
    const rows = standingsByLevel[lvl];
    rows.forEach((row, idx) => {
      const position = idx + 1;
      let outcome: TeamSeasonOutcome = 'SALVA';
      if (lvl === 1 && position === 1) {
        outcome = 'CAMPIONE';
      } else if (lvl === 1 && position === 2) {
        outcome = 'ARGENTO';
      } else if (lvl === 1 && position === 3) {
        outcome = 'BRONZO';
      } else if (lvl < 5 && position >= 17) {
        outcome = 'RETROCESSA';
      } else if (lvl > 1 && position <= 4) {
        outcome = 'PROMOSSA';
      }

      const prev = nextArchiveMap[row.team.code] ?? {
        seasonsPlayed: 0,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        coefficient: 0,
        seriesCounts: getEmptySeriesCounts(),
        seasonHistory: [],
      };

      const prevCounts = prev.seriesCounts ?? getEmptySeriesCounts();
      const nextSeriesCounts: Record<TeamLevel, number> = {
        1: prevCounts[1] ?? 0,
        2: prevCounts[2] ?? 0,
        3: prevCounts[3] ?? 0,
        4: prevCounts[4] ?? 0,
        5: prevCounts[5] ?? 0,
      };
      nextSeriesCounts[lvl] += 1;

      const seasonRecord: TeamSeasonRecord = {
        season: state.seasonNumber,
        series: lvl,
        position,
        played: row.played,
        won: row.won,
        drawn: row.drawn,
        lost: row.lost,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        points: row.points,
        coefficient: row.coefficient,
        outcome,
      };

      nextArchiveMap[row.team.code] = {
        seasonsPlayed: prev.seasonsPlayed + 1,
        played: prev.played + row.played,
        won: prev.won + row.won,
        drawn: prev.drawn + row.drawn,
        lost: prev.lost + row.lost,
        goalsFor: prev.goalsFor + row.goalsFor,
        goalsAgainst: prev.goalsAgainst + row.goalsAgainst,
        points: prev.points + row.points,
        coefficient: Number((prev.coefficient + row.coefficient).toFixed(2)),
        seriesCounts: nextSeriesCounts,
        seasonHistory: [...(prev.seasonHistory ?? []), seasonRecord],
      };
    });
  }

  // 2. Compute 4-up / 4-down exchanges for every adjacent pair of series
  const exchanges: SeriesExchangeSummary[] = [
    { upperLevel: 1, lowerLevel: 2, relegated: [], promoted: [] },
    { upperLevel: 2, lowerLevel: 3, relegated: [], promoted: [] },
    { upperLevel: 3, lowerLevel: 4, relegated: [], promoted: [] },
    { upperLevel: 4, lowerLevel: 5, relegated: [], promoted: [] },
  ];

  for (const ex of exchanges) {
    ex.relegated = standingsByLevel[ex.upperLevel].slice(-4).map((r) => r.team.code);
    ex.promoted = standingsByLevel[ex.lowerLevel].slice(0, 4).map((r) => r.team.code);
  }

  const nextRosters: Record<TeamLevel, string[]> = {
    1: [
      ...standingsByLevel[1].slice(0, 16).map((r) => r.team.code),
      ...exchanges[0].promoted,
    ],
    2: [
      ...exchanges[0].relegated,
      ...standingsByLevel[2].slice(4, 16).map((r) => r.team.code),
      ...exchanges[1].promoted,
    ],
    3: [
      ...exchanges[1].relegated,
      ...standingsByLevel[3].slice(4, 16).map((r) => r.team.code),
      ...exchanges[2].promoted,
    ],
    4: [
      ...exchanges[2].relegated,
      ...standingsByLevel[4].slice(4, 16).map((r) => r.team.code),
      ...exchanges[3].promoted,
    ],
    5: [
      ...exchanges[3].relegated,
      ...standingsByLevel[5].slice(4, 20).map((r) => r.team.code),
    ],
  };

  const serieARows = standingsByLevel[1];
  const entry: SeasonArchiveEntry = {
    season: state.seasonNumber,
    champion: {
      code: serieARows[0].team.code,
      name: serieARows[0].team.name,
      points: serieARows[0].points,
      coefficient: serieARows[0].coefficient,
    },
    second: {
      code: serieARows[1].team.code,
      name: serieARows[1].team.name,
      points: serieARows[1].points,
      coefficient: serieARows[1].coefficient,
    },
    third: {
      code: serieARows[2].team.code,
      name: serieARows[2].team.name,
      points: serieARows[2].points,
      coefficient: serieARows[2].coefficient,
    },
    relegatedFromA: exchanges[0].relegated,
    promotedToA: exchanges[0].promoted,
    exchanges,
  };

  return {
    seasonNumber: state.seasonNumber + 1,
    doubleRound: state.doubleRound,
    rosters: nextRosters,
    leagues: {
      1: createChampionship(1, state.doubleRound, nextRosters[1]),
      2: createChampionship(2, state.doubleRound, nextRosters[2]),
      3: createChampionship(3, state.doubleRound, nextRosters[3]),
      4: createChampionship(4, state.doubleRound, nextRosters[4]),
      5: createChampionship(5, state.doubleRound, nextRosters[5]),
    },
    careerArchive: nextArchiveMap,
    archive: [entry, ...state.archive],
    cupAwards: state.cupAwards ?? [],
    customTeamNames: state.customTeamNames ?? {},
    cupMatchesPlayed: state.cupMatchesPlayed ?? {},
    cupRecordedFixtureIds: state.cupRecordedFixtureIds ?? [],
    cupOnlineHall: state.cupOnlineHall ?? [],
    sportsBets: state.sportsBets ?? [],
    betEffects: state.betEffects ?? [],
    teamAbilities: state.teamAbilities ?? {},
  };
}

/**
 * Returns active +1 Bonus Campo awards for each team code in the current season.
 */
export function getActiveCupBonusMap(
  state: MultiSeriesSeasonState
): Record<string, CupWinnerAward> {
  const active: Record<string, CupWinnerAward> = {};
  for (const award of state.cupAwards ?? []) {
    if (
      state.seasonNumber >= award.bonusStartSeason &&
      state.seasonNumber <= award.bonusEndSeason
    ) {
      const existing = active[award.teamCode];
      if (!existing || award.bonusEndSeason > existing.bonusEndSeason) {
        active[award.teamCode] = award;
      }
    }
  }
  return active;
}

/**
 * Returns the live pitch level (1..5) for all 100 teams:
 * - Season 1: each team uses its initial ranking tier (team.level).
 * - Season 2+: determined live by the team's 20-team block (1-20, 21-40, 41-60, 61-80, 81-100)
 *   in the Classifica Generale. When a team overtakes a higher-ranked team, their pitch
 *   lengths swap immediately for subsequent matches.
 */
export function getEffectiveLevelsMap(
  state: MultiSeriesSeasonState
): Record<string, TeamLevel> {
  const map: Record<string, TeamLevel> = {};
  if (state.seasonNumber <= 1) {
    for (const t of TEAMS) {
      map[t.code] = t.level;
    }
    return map;
  }

  const generalRows = computeGeneralStandings(state, 'COEFFICIENT');
  generalRows.forEach((row, idx) => {
    const band = Math.min(5, Math.floor(idx / 20) + 1) as TeamLevel;
    map[row.team.code] = band;
  });
  return map;
}

/**
 * Simulates unplayed fixtures chronologically round-by-round for the specified
 * series (or all 5 series), recalculating General Standings pitch levels before each round.
 */
export function simulateRoundsChronologically(
  state: MultiSeriesSeasonState,
  targetLevels: TeamLevel[],
  onlyRound?: number
): MultiSeriesSeasonState {
  const totalRounds = state.doubleRound ? 38 : 19;
  const startRound = onlyRound ?? 1;
  const endRound = onlyRound ?? totalRounds;

  let draft: MultiSeriesSeasonState = {
    ...state,
    leagues: { ...state.leagues },
  };

  for (let r = startRound; r <= endRound; r++) {
    const effectiveLevels = getEffectiveLevelsMap(draft);
    const activeBonuses = getActiveCupBonusMap(draft);
    const recordHolders = getRecordFirstPlaceMap(draft);

    for (const lvl of targetLevels) {
      const league = draft.leagues[lvl];
      const hasUnplayedInRound = league.fixtures.some(
        (f) => f.round === r && !f.played
      );
      if (!hasUnplayedInRound) continue;

      const pointsMap = getLeaguePointsMap(league);
      const completedInRound: ChampionshipFixture[] = [];

      draft.leagues[lvl] = {
        ...league,
        fixtures: league.fixtures.map((f) => {
          if (f.round !== r || f.played) return f;
          const home = getTeamByCode(f.homeCode);
          const away = getTeamByCode(f.awayCode);
          const betBonus = resolveMatchBetBonusInfo(draft, home.code, away.code);
          const abilityQuotas = getMatchAbilityQuotas(
            draft.teamAbilities,
            home.code,
            away.code
          );
          const res = simulateNumeratoreMatch(
            home,
            away,
            effectiveLevels[home.code],
            effectiveLevels[away.code],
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
          const completed: ChampionshipFixture = {
            ...f,
            homeScore: res.homeScore,
            awayScore: res.awayScore,
            played: true,
          };
          completedInRound.push(completed);
          return completed;
        }),
      };

      for (const completed of completedInRound) {
        draft = applyCompletedFixtureBetsAndEffects(draft, completed);
        draft = applyCompletedFixtureAbilities(draft, completed);
      }
    }
  }

  return draft;
}

/**
 * Reconstructs completed series counts from archive exchanges if a legacy save
 * predates explicit per-series tracking.
 */
function buildLegacyArchiveFallback(
  state: MultiSeriesSeasonState
): Record<string, { counts: Record<TeamLevel, number>; titles: number; seconds: number; thirds: number; promotions: number; relegations: number }> {
  const result: Record<
    string,
    {
      counts: Record<TeamLevel, number>;
      titles: number;
      seconds: number;
      thirds: number;
      promotions: number;
      relegations: number;
    }
  > = {};
  const seriesByCode: Record<string, TeamLevel> = {};

  for (const t of TEAMS) {
    seriesByCode[t.code] = t.level;
    result[t.code] = {
      counts: getEmptySeriesCounts(),
      titles: 0,
      seconds: 0,
      thirds: 0,
      promotions: 0,
      relegations: 0,
    };
  }

  const chronological = [...(state.archive ?? [])].sort((a, b) => a.season - b.season);
  for (const entry of chronological) {
    for (const t of TEAMS) {
      const lvl = seriesByCode[t.code];
      result[t.code].counts[lvl] += 1;
    }
    if (result[entry.champion.code]) result[entry.champion.code].titles += 1;
    if (result[entry.second.code]) result[entry.second.code].seconds += 1;
    if (result[entry.third.code]) result[entry.third.code].thirds += 1;

    for (const ex of entry.exchanges ?? []) {
      for (const code of ex.relegated) {
        seriesByCode[code] = ex.lowerLevel;
        if (result[code]) result[code].relegations += 1;
      }
      for (const code of ex.promoted) {
        seriesByCode[code] = ex.upperLevel;
        if (result[code]) result[code].promotions += 1;
      }
    }
  }

  return result;
}

/**
 * Computes full career history and championship counts per series (1..5)
 * across all completed seasons plus the active season for every one of the 100 teams.
 */
export function computeAllTeamHistories(
  state: MultiSeriesSeasonState
): TeamHistorySummary[] {
  const levels: TeamLevel[] = [1, 2, 3, 4, 5];
  const currentTeamSeries = new Map<string, TeamLevel>();
  const currentTeamPosition = new Map<string, number>();
  const currentSeasonRowMap = new Map<string, StandingRow>();

  for (const lvl of levels) {
    const rows = computeStandings(state.leagues[lvl]);
    rows.forEach((r, idx) => {
      currentTeamSeries.set(r.team.code, lvl);
      currentTeamPosition.set(r.team.code, idx + 1);
      currentSeasonRowMap.set(r.team.code, r);
    });
  }

  const effectiveLevels = getEffectiveLevelsMap(state);
  const archiveMap = state.careerArchive ?? getEmptyCareerArchive();
  const legacyFallback = buildLegacyArchiveFallback(state);

  return TEAMS.map((team) => {
    const archived = archiveMap[team.code] ?? {
      seasonsPlayed: 0,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      coefficient: 0,
    };

    const currentSeries = currentTeamSeries.get(team.code) ?? team.level;
    const currentPosition = currentTeamPosition.get(team.code) ?? 1;
    const curr = currentSeasonRowMap.get(team.code);
    const activePitchLevel = effectiveLevels[team.code] ?? team.level;

    const hasExplicitCounts =
      archived.seriesCounts !== undefined &&
      archived.seasonsPlayed ===
        (archived.seriesCounts[1] ?? 0) +
          (archived.seriesCounts[2] ?? 0) +
          (archived.seriesCounts[3] ?? 0) +
          (archived.seriesCounts[4] ?? 0) +
          (archived.seriesCounts[5] ?? 0);

    const completedSeriesCounts: Record<TeamLevel, number> = hasExplicitCounts
      ? {
          1: archived.seriesCounts![1] ?? 0,
          2: archived.seriesCounts![2] ?? 0,
          3: archived.seriesCounts![3] ?? 0,
          4: archived.seriesCounts![4] ?? 0,
          5: archived.seriesCounts![5] ?? 0,
        }
      : { ...legacyFallback[team.code].counts };

    const seriesCounts: Record<TeamLevel, number> = {
      1: completedSeriesCounts[1] + (currentSeries === 1 ? 1 : 0),
      2: completedSeriesCounts[2] + (currentSeries === 2 ? 1 : 0),
      3: completedSeriesCounts[3] + (currentSeries === 3 ? 1 : 0),
      4: completedSeriesCounts[4] + (currentSeries === 4 ? 1 : 0),
      5: completedSeriesCounts[5] + (currentSeries === 5 ? 1 : 0),
    };

    const archivedHistory = archived.seasonHistory ?? [];
    const hasExplicitHistory =
      archivedHistory.length > 0 && archivedHistory.length === archived.seasonsPlayed;

    let titles = 0;
    let seconds = 0;
    let thirds = 0;
    let promotions = 0;
    let relegations = 0;

    if (hasExplicitHistory) {
      for (const rec of archivedHistory) {
        if (rec.outcome === 'CAMPIONE') titles += 1;
        else if (rec.outcome === 'ARGENTO') seconds += 1;
        else if (rec.outcome === 'BRONZO') thirds += 1;
        else if (rec.outcome === 'PROMOSSA') promotions += 1;
        else if (rec.outcome === 'RETROCESSA') relegations += 1;
      }
    } else {
      const fb = legacyFallback[team.code];
      titles = fb.titles;
      seconds = fb.seconds;
      thirds = fb.thirds;
      promotions = fb.promotions;
      relegations = fb.relegations;
    }

    const currentRecord: TeamSeasonRecord = {
      season: state.seasonNumber,
      series: currentSeries,
      position: currentPosition,
      played: curr?.played ?? 0,
      won: curr?.won ?? 0,
      drawn: curr?.drawn ?? 0,
      lost: curr?.lost ?? 0,
      goalsFor: curr?.goalsFor ?? 0,
      goalsAgainst: curr?.goalsAgainst ?? 0,
      points: curr?.points ?? 0,
      coefficient: curr?.coefficient ?? 0,
      outcome: 'IN_CORSO',
    };

    const seasonRecords = [...archivedHistory, currentRecord].sort(
      (a, b) => b.season - a.season
    );

    const totalGF = archived.goalsFor + currentRecord.goalsFor;
    const totalGS = archived.goalsAgainst + currentRecord.goalsAgainst;

    return {
      team,
      currentSeries,
      currentPosition,
      activePitchLevel,
      completedSeasons: archived.seasonsPlayed,
      totalChampionships: archived.seasonsPlayed + 1,
      seriesCounts,
      completedSeriesCounts,
      titles,
      seconds,
      thirds,
      promotions,
      relegations,
      played: archived.played + currentRecord.played,
      won: archived.won + currentRecord.won,
      drawn: archived.drawn + currentRecord.drawn,
      lost: archived.lost + currentRecord.lost,
      goalsFor: totalGF,
      goalsAgainst: totalGS,
      goalDiff: totalGF - totalGS,
      totalPoints: archived.points + currentRecord.points,
      totalCoefficient: Number(
        (archived.coefficient + currentRecord.coefficient).toFixed(2)
      ),
      seasonRecords,
    };
  });
}

export type CupLeagueTier = 'CHAMPIONS' | 'SILVER' | 'BRONZE';

export interface CupQualificationEntry {
  position: number; // 1..6
  cupTier: CupLeagueTier;
  team: Team;
  qualifiedLevel: TeamLevel;
  cyclePoints: number;
  cycleCoefficient: number;
  cycleGoalDiff: number;
  cycleGoalsFor: number;
  seasonsCounted: number;
}

export interface CupQualificationCycle {
  cycleNumber: number; // 1 = Stagione 1, 2 = Stagione 2, ... (1 Campionato -> 1 Coppa)
  startSeason: number;
  endSeason: number;
  completedSeasonsInCycle: number; // 0 or 1
  isUnlocked: boolean; // true once the championship season is completed
  qualifiers: CupQualificationEntry[]; // Top 6 Serie A teams
}

export const CUP_TIER_META: Record<
  CupLeagueTier,
  {
    name: string;
    shortName: string;
    positionsLabel: string;
    accentClass: string;
    borderClass: string;
    bgClass: string;
  }
> = {
  CHAMPIONS: {
    name: 'Golden League',
    shortName: 'Golden',
    positionsLabel: 'Posizioni 1° – 2°',
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-400/50',
    bgClass: 'bg-amber-500/10',
  },
  SILVER: {
    name: 'Silver League',
    shortName: 'Silver',
    positionsLabel: 'Posizioni 3° – 4°',
    accentClass: 'text-slate-200',
    borderClass: 'border-slate-400/50',
    bgClass: 'bg-slate-400/10',
  },
  BRONZE: {
    name: 'Bronze League',
    shortName: 'Bronze',
    positionsLabel: 'Posizioni 5° – 6°',
    accentClass: 'text-orange-300',
    borderClass: 'border-orange-400/50',
    bgClass: 'bg-orange-500/10',
  },
};

function getCupTierByPosition(position: number): CupLeagueTier {
  if (position <= 2) return 'CHAMPIONS';
  if (position <= 4) return 'SILVER';
  return 'BRONZE';
}

/**
 * Computes bi-weekly Cup qualification cycles (1 Championship Week -> 1 Cup Week):
 * - Cycle 1 = Season 1, Cycle 2 = Season 2, etc.
 * - Top 6 ranked teams from each Serie A championship qualify:
 *     1–2 -> Golden League
 *     3–4 -> Silver League
 *     5–6 -> Bronze League
 * - Preserves each team's active qualification pitch level (1..5) at the end of that championship.
 */
export function computeCupQualificationCycles(
  state: MultiSeriesSeasonState
): CupQualificationCycle[] {
  const completedSeasons = Math.max(0, state.seasonNumber - 1);
  const totalCycles = Math.max(1, state.seasonNumber);
  const archiveMap = state.careerArchive ?? getEmptyCareerArchive();

  // Compute current active season rows once (for in-progress cycle projection)
  const currentSeasonRowMap = new Map<string, StandingRow>();
  const currentEffectiveLevels = getEffectiveLevelsMap(state);
  const levels: TeamLevel[] = [1, 2, 3, 4, 5];
  for (const lvl of levels) {
    const rows = computeStandings(state.leagues[lvl]);
    for (const r of rows) {
      currentSeasonRowMap.set(r.team.code, r);
    }
  }

  const cycles: CupQualificationCycle[] = [];

  for (let c = 1; c <= totalCycles; c++) {
    const startSeason = c;
    const endSeason = c;
    const completedInCycle = completedSeasons >= c ? 1 : 0;
    const isUnlocked = completedInCycle === 1;

    // For completed cycles, determine cumulative General Standings band (1..5) through endSeason
    // so every team preserves the exact pitch level with which it ended that championship.
    const cycleLevelMap: Record<string, TeamLevel> = {};
    if (isUnlocked) {
      const cumulativeThroughEnd = TEAMS.map((team) => {
        const hist = (archiveMap[team.code]?.seasonHistory ?? []).filter(
          (rec) => rec.season <= endSeason
        );
        const coeff = hist.reduce((sum, rec) => sum + rec.coefficient, 0);
        const pts = hist.reduce((sum, rec) => sum + rec.points, 0);
        const gf = hist.reduce((sum, rec) => sum + rec.goalsFor, 0);
        const gs = hist.reduce((sum, rec) => sum + rec.goalsAgainst, 0);
        return {
          team,
          coeff,
          pts,
          gd: gf - gs,
          gf,
        };
      });
      cumulativeThroughEnd.sort((a, b) => {
        if (b.coeff !== a.coeff) return b.coeff - a.coeff;
        if (b.pts !== a.pts) return b.pts - a.pts;
        if (b.gd !== a.gd) return b.gd - a.gd;
        if (b.gf !== a.gf) return b.gf - a.gf;
        return a.team.rank - b.team.rank;
      });
      cumulativeThroughEnd.forEach((entry, idx) => {
        cycleLevelMap[entry.team.code] = Math.min(5, Math.floor(idx / 20) + 1) as TeamLevel;
      });
    } else {
      for (const t of TEAMS) {
        cycleLevelMap[t.code] = currentEffectiveLevels[t.code] ?? t.level;
      }
    }

    let qualifiers: CupQualificationEntry[] = [];

    if (isUnlocked) {
      const serieACandidates = TEAMS.flatMap((team) => {
        const rec = (archiveMap[team.code]?.seasonHistory ?? []).find(
          (r) => r.season >= startSeason && r.season <= endSeason && r.series === 1
        );
        if (!rec) return [];
        const qualifiedLevel = cycleLevelMap[team.code] ?? rec.series ?? team.level;
        return [
          {
            team,
            archivedPosition: rec.position,
            qualifiedLevel,
            cyclePoints: rec.points,
            cycleCoefficient: Number(rec.coefficient.toFixed(2)),
            cycleGoalDiff: rec.goalsFor - rec.goalsAgainst,
            cycleGoalsFor: rec.goalsFor,
            seasonsCounted: 1,
          },
        ];
      });

      serieACandidates.sort((a, b) => {
        if (a.archivedPosition !== b.archivedPosition) {
          return a.archivedPosition - b.archivedPosition;
        }
        if (b.cycleCoefficient !== a.cycleCoefficient) {
          return b.cycleCoefficient - a.cycleCoefficient;
        }
        if (b.cyclePoints !== a.cyclePoints) return b.cyclePoints - a.cyclePoints;
        if (b.cycleGoalDiff !== a.cycleGoalDiff) return b.cycleGoalDiff - a.cycleGoalDiff;
        if (b.cycleGoalsFor !== a.cycleGoalsFor) return b.cycleGoalsFor - a.cycleGoalsFor;
        return a.team.rank - b.team.rank;
      });

      qualifiers = serieACandidates.slice(0, 6).map((item, idx) => {
        const position = idx + 1;
        return {
          position,
          cupTier: getCupTierByPosition(position),
          team: item.team,
          qualifiedLevel: item.qualifiedLevel,
          cyclePoints: item.cyclePoints,
          cycleCoefficient: item.cycleCoefficient,
          cycleGoalDiff: item.cycleGoalDiff,
          cycleGoalsFor: item.cycleGoalsFor,
          seasonsCounted: item.seasonsCounted,
        };
      });
    } else {
      const activeSerieAStandings = computeStandings(state.leagues[1]);
      qualifiers = activeSerieAStandings.slice(0, 6).map((row, idx) => {
        const position = idx + 1;
        return {
          position,
          cupTier: getCupTierByPosition(position),
          team: row.team,
          qualifiedLevel: cycleLevelMap[row.team.code] ?? 1,
          cyclePoints: row.points,
          cycleCoefficient: Number(row.coefficient.toFixed(2)),
          cycleGoalDiff: row.goalDiff,
          cycleGoalsFor: row.goalsFor,
          seasonsCounted: row.played > 0 ? 1 : 0,
        };
      });
    }

    cycles.push({
      cycleNumber: c,
      startSeason,
      endSeason,
      completedSeasonsInCycle: completedInCycle,
      isUnlocked,
      qualifiers,
    });
  }

  return cycles.sort((a, b) => b.cycleNumber - a.cycleNumber);
}

export interface RecordHolderEntry {
  team: Team;
  valueLabel: string;
  detailLabel: string;
  numericValue: number;
}

export interface RecordCardData {
  id: string;
  title: string;
  subtitle: string;
  scope: 'CARRIERA' | 'STAGIONE' | 'SERIE_A' | 'COPPE';
  emptyMessage?: string;
  leaders: RecordHolderEntry[];
}

export interface AllTimeRecordsSummary {
  records: RecordCardData[];
  totalCompletedSeasons: number;
  totalCupMatchesRecorded: number;
  totalUnlockedCycles: number;
}

function computeLegacySerieAStreakMap(
  state: MultiSeriesSeasonState,
  currentSerieACodes: Set<string>
): Record<string, { maxStreak: number; currentStreak: number }> {
  const streaks: Record<string, { maxStreak: number; currentStreak: number }> = {};
  const seriesByCode: Record<string, TeamLevel> = {};
  const runningStreak: Record<string, number> = {};

  for (const t of TEAMS) {
    seriesByCode[t.code] = t.level;
    runningStreak[t.code] = 0;
    streaks[t.code] = { maxStreak: 0, currentStreak: 0 };
  }

  const chronological = [...(state.archive ?? [])].sort((a, b) => a.season - b.season);
  for (const entry of chronological) {
    for (const t of TEAMS) {
      if (seriesByCode[t.code] === 1) {
        runningStreak[t.code] += 1;
        if (runningStreak[t.code] > streaks[t.code].maxStreak) {
          streaks[t.code].maxStreak = runningStreak[t.code];
        }
      } else {
        runningStreak[t.code] = 0;
      }
    }
    for (const ex of entry.exchanges ?? []) {
      for (const code of ex.relegated) seriesByCode[code] = ex.lowerLevel;
      for (const code of ex.promoted) seriesByCode[code] = ex.upperLevel;
    }
  }

  for (const t of TEAMS) {
    if (currentSerieACodes.has(t.code)) {
      runningStreak[t.code] += 1;
      if (runningStreak[t.code] > streaks[t.code].maxStreak) {
        streaks[t.code].maxStreak = runningStreak[t.code];
      }
    } else {
      runningStreak[t.code] = 0;
    }
    streaks[t.code].currentStreak = runningStreak[t.code];
  }

  return streaks;
}

/**
 * Computes comprehensive All-Time Records across all completed & active championships,
 * Serie A longevity/streaks, and Cup competitions.
 */
export function computeAllTimeRecords(
  state: MultiSeriesSeasonState
): AllTimeRecordsSummary {
  const histories = computeAllTeamHistories(state);
  const cycles = computeCupQualificationCycles(state);
  const unlockedCycles = cycles.filter((c) => c.isUnlocked);

  const currentSerieACodes = new Set(
    histories.filter((h) => h.currentSeries === 1).map((h) => h.team.code)
  );
  const legacyStreaks = computeLegacySerieAStreakMap(state, currentSerieACodes);

  // Build per-team Serie A consecutive streak across COMPLETED seasons only
  const serieAStreakByTeam = new Map<
    string,
    { maxStreak: number; currentStreak: number; isActive: boolean }
  >();
  for (const h of histories) {
    const completedAsc = h.seasonRecords
      .filter((r) => r.outcome !== 'IN_CORSO')
      .sort((a, b) => a.season - b.season);

    if (completedAsc.length === h.completedSeasons && h.completedSeasons > 0) {
      let maxS = 0;
      let currS = 0;
      for (const rec of completedAsc) {
        if (rec.series === 1) {
          currS += 1;
          if (currS > maxS) maxS = currS;
        } else {
          currS = 0;
        }
      }
      serieAStreakByTeam.set(h.team.code, {
        maxStreak: maxS,
        currentStreak: currS,
        isActive: h.currentSeries === 1,
      });
    } else if (h.completedSeasons === 0) {
      serieAStreakByTeam.set(h.team.code, {
        maxStreak: 0,
        currentStreak: 0,
        isActive: false,
      });
    } else {
      const fb = legacyStreaks[h.team.code] ?? { maxStreak: 0, currentStreak: 0 };
      serieAStreakByTeam.set(h.team.code, {
        maxStreak: fb.maxStreak,
        currentStreak: fb.currentStreak,
        isActive: h.currentSeries === 1,
      });
    }
  }

  // Cup Qualifications per team (across unlocked 3-season cycles)
  const cupQualCounts = new Map<
    string,
    { total: number; gold: number; silver: number; bronze: number }
  >();
  for (const cycle of unlockedCycles) {
    for (const q of cycle.qualifiers) {
      const prev = cupQualCounts.get(q.team.code) ?? {
        total: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
      };
      prev.total += 1;
      if (q.cupTier === 'CHAMPIONS') prev.gold += 1;
      else if (q.cupTier === 'SILVER') prev.silver += 1;
      else prev.bronze += 1;
      cupQualCounts.set(q.team.code, prev);
    }
  }

  // Cup Trophies won per team
  const cupWinsCounts = new Map<
    string,
    { total: number; gold: number; silver: number; bronze: number }
  >();
  for (const award of state.cupAwards ?? []) {
    const prev = cupWinsCounts.get(award.teamCode) ?? {
      total: 0,
      gold: 0,
      silver: 0,
      bronze: 0,
    };
    prev.total += 1;
    if (award.cupTier === 'CHAMPIONS') prev.gold += 1;
    else if (award.cupTier === 'SILVER') prev.silver += 1;
    else prev.bronze += 1;
    cupWinsCounts.set(award.teamCode, prev);
  }

  const cupMatchesMap = state.cupMatchesPlayed ?? {};
  const totalCupMatchesRecorded = Object.values(cupMatchesMap).reduce(
    (sum, n) => sum + (Number.isFinite(n) ? n : 0),
    0
  );

  // Collect single-season records (preferring completed seasons or >= 19 played, fallback to played > 0)
  type SeasonPerf = {
    team: Team;
    record: TeamSeasonRecord;
    goalDiff: number;
    gsPerMatch: number;
  };
  const allPlayedSeasons: SeasonPerf[] = [];
  for (const h of histories) {
    for (const r of h.seasonRecords) {
      if (r.played > 0) {
        allPlayedSeasons.push({
          team: h.team,
          record: r,
          goalDiff: r.goalsFor - r.goalsAgainst,
          gsPerMatch: r.goalsAgainst / r.played,
        });
      }
    }
  }
  const completedOrFullSeasons = allPlayedSeasons.filter(
    (s) => s.record.outcome !== 'IN_CORSO' || s.record.played >= 19
  );
  const seasonPoolForDefensive =
    completedOrFullSeasons.length > 0 ? completedOrFullSeasons : allPlayedSeasons;

  const formatSeasonTag = (rec: TeamSeasonRecord) =>
    `Stag. ${rec.season} · ${LEVEL_CONFIG[rec.series].seriesName}${
      rec.outcome === 'IN_CORSO' ? ' (in corso)' : ''
    }`;

  const topN = <T>(
    items: T[],
    scoreFn: (x: T) => number,
    tieFn: ((a: T, b: T) => number) | null,
    mapFn: (x: T) => RecordHolderEntry,
    ascending = false,
    limit = 3
  ): RecordHolderEntry[] => {
    const sorted = [...items].sort((a, b) => {
      const sa = scoreFn(a);
      const sb = scoreFn(b);
      if (sa !== sb) return ascending ? sa - sb : sb - sa;
      return tieFn ? tieFn(a, b) : 0;
    });
    return sorted.slice(0, limit).map(mapFn);
  };

  const playedTeams = histories.filter((h) => h.played > 0);
  const careerDefenseTeams = histories.filter((h) => h.played >= 10);
  const defenseCareerPool = careerDefenseTeams.length > 0 ? careerDefenseTeams : playedTeams;

  const records: RecordCardData[] = [
    // 1. Migliore Attacco (Carriera)
    {
      id: 'best-attack-career',
      title: 'Migliore Attacco (Carriera)',
      subtitle: 'Totale goal segnati in tutte le stagioni',
      scope: 'CARRIERA',
      emptyMessage: 'Gioca almeno una partita per registrare i primi goal.',
      leaders: topN(
        playedTeams,
        (h) => h.goalsFor,
        (a, b) => b.goalDiff - a.goalDiff || a.team.rank - b.team.rank,
        (h) => ({
          team: h.team,
          valueLabel: `${h.goalsFor} GF`,
          detailLabel: `${(h.goalsFor / Math.max(1, h.played)).toFixed(2)} gol/partita · ${h.played} PG`,
          numericValue: h.goalsFor,
        })
      ),
    },
    // 2. Migliore Attacco (Singola Stagione)
    {
      id: 'best-attack-season',
      title: 'Migliore Attacco (Singola Stagione)',
      subtitle: 'Massimo numero di goal segnati in un solo campionato',
      scope: 'STAGIONE',
      emptyMessage: 'Nessun incontro di campionato disputato finora.',
      leaders: topN(
        allPlayedSeasons,
        (s) => s.record.goalsFor,
        (a, b) => b.goalDiff - a.goalDiff || a.team.rank - b.team.rank,
        (s) => ({
          team: s.team,
          valueLabel: `${s.record.goalsFor} GF`,
          detailLabel: `${formatSeasonTag(s.record)} · ${s.record.played} PG`,
          numericValue: s.record.goalsFor,
        })
      ),
    },
    // 3. Migliore Difesa (Singola Stagione)
    {
      id: 'best-defense-season',
      title: 'Migliore Difesa (Singola Stagione)',
      subtitle:
        completedOrFullSeasons.length > 0
          ? 'Minor numero di goal subiti in un campionato completo'
          : 'Minor media goal subiti per partita (stagione in corso)',
      scope: 'STAGIONE',
      emptyMessage: 'Nessun incontro di campionato disputato finora.',
      leaders: topN(
        seasonPoolForDefensive,
        (s) =>
          completedOrFullSeasons.length > 0
            ? s.record.goalsAgainst
            : Number(s.gsPerMatch.toFixed(4)),
        (a, b) =>
          a.gsPerMatch - b.gsPerMatch ||
          b.record.played - a.record.played ||
          b.goalDiff - a.goalDiff ||
          a.team.rank - b.team.rank,
        (s) => ({
          team: s.team,
          valueLabel: `${s.record.goalsAgainst} GS`,
          detailLabel: `${formatSeasonTag(s.record)} · ${s.gsPerMatch.toFixed(2)} GS/PG (${s.record.played} PG)`,
          numericValue: s.record.goalsAgainst,
        }),
        true
      ),
    },
    // 4. Migliore Difesa (Media Carriera)
    {
      id: 'best-defense-career',
      title: 'Migliore Difesa (Media Carriera)',
      subtitle: 'Minor media goal subiti a partita in carriera',
      scope: 'CARRIERA',
      emptyMessage: 'Gioca almeno una partita per calcolare la media difensiva.',
      leaders: topN(
        defenseCareerPool,
        (h) => Number((h.goalsAgainst / Math.max(1, h.played)).toFixed(4)),
        (a, b) =>
          b.played - a.played || b.goalDiff - a.goalDiff || a.team.rank - b.team.rank,
        (h) => ({
          team: h.team,
          valueLabel: `${(h.goalsAgainst / Math.max(1, h.played)).toFixed(2)} GS/PG`,
          detailLabel: `${h.goalsAgainst} GS subiti in ${h.played} partite`,
          numericValue: h.goalsAgainst / Math.max(1, h.played),
        }),
        true
      ),
    },
    // 5. Migliore Differenza Reti (Carriera)
    {
      id: 'best-gd-career',
      title: 'Migliore Differenza Reti (Carriera)',
      subtitle: 'Saldo complessivo GF − GS attraverso tutte le stagioni',
      scope: 'CARRIERA',
      emptyMessage: 'Gioca almeno una partita per registrare la differenza reti.',
      leaders: topN(
        playedTeams,
        (h) => h.goalDiff,
        (a, b) => b.goalsFor - a.goalsFor || a.team.rank - b.team.rank,
        (h) => ({
          team: h.team,
          valueLabel: `${h.goalDiff > 0 ? `+${h.goalDiff}` : h.goalDiff} DR`,
          detailLabel: `GF ${h.goalsFor} / GS ${h.goalsAgainst} · ${h.played} PG`,
          numericValue: h.goalDiff,
        })
      ),
    },
    // 6. Migliore Differenza Reti (Singola Stagione)
    {
      id: 'best-gd-season',
      title: 'Migliore Differenza Reti (Stagione)',
      subtitle: 'Saldo GF − GS più alto in un singolo campionato',
      scope: 'STAGIONE',
      emptyMessage: 'Nessun incontro di campionato disputato finora.',
      leaders: topN(
        allPlayedSeasons,
        (s) => s.goalDiff,
        (a, b) => b.record.goalsFor - a.record.goalsFor || a.team.rank - b.team.rank,
        (s) => ({
          team: s.team,
          valueLabel: `${s.goalDiff > 0 ? `+${s.goalDiff}` : s.goalDiff} DR`,
          detailLabel: `${formatSeasonTag(s.record)} · GF ${s.record.goalsFor} / GS ${s.record.goalsAgainst}`,
          numericValue: s.goalDiff,
        })
      ),
    },
    // 7. Più Anni Totali in Massima Serie (Serie A) — solo dopo almeno 1 stagione completata
    {
      id: 'most-years-serie-a',
      title: 'Più Anni Totali in Massima Serie',
      subtitle: 'Stagioni complete disputate in Serie A',
      scope: 'SERIE_A',
      emptyMessage:
        'Completa almeno una stagione di Serie A per registrare le stagioni in massima serie.',
      leaders: topN(
        histories.filter((h) => h.completedSeriesCounts[1] > 0),
        (h) => h.completedSeriesCounts[1],
        (a, b) =>
          b.titles - a.titles ||
          b.seconds - a.seconds ||
          b.thirds - a.thirds ||
          b.totalCoefficient - a.totalCoefficient ||
          a.team.rank - b.team.rank,
        (h) => ({
          team: h.team,
          valueLabel: `${h.completedSeriesCounts[1]} ${h.completedSeriesCounts[1] === 1 ? 'anno' : 'anni'}`,
          detailLabel: `${h.titles} Scudetti · ${h.currentSeries === 1 ? 'Attualmente in Serie A' : `Ora in ${LEVEL_CONFIG[h.currentSeries].seriesName}`}`,
          numericValue: h.completedSeriesCounts[1],
        })
      ),
    },
    // 8. Più Anni Consecutivi in Massima Serie (Serie A) — solo dopo almeno 1 stagione completata
    {
      id: 'longest-streak-serie-a',
      title: 'Più Anni Consecutivi in Massima Serie',
      subtitle: 'Striscia record ininterrotta di stagioni complete in Serie A',
      scope: 'SERIE_A',
      emptyMessage:
        'Completa almeno una stagione di Serie A per avviare la striscia record.',
      leaders: topN(
        histories.filter((h) => (serieAStreakByTeam.get(h.team.code)?.maxStreak ?? 0) > 0),
        (h) => serieAStreakByTeam.get(h.team.code)?.maxStreak ?? 0,
        (a, b) => {
          const sa = serieAStreakByTeam.get(a.team.code)!;
          const sb = serieAStreakByTeam.get(b.team.code)!;
          return (
            b.titles - a.titles ||
            Number(sb.isActive) - Number(sa.isActive) ||
            b.completedSeriesCounts[1] - a.completedSeriesCounts[1] ||
            b.totalCoefficient - a.totalCoefficient ||
            a.team.rank - b.team.rank
          );
        },
        (h) => {
          const st = serieAStreakByTeam.get(h.team.code)!;
          return {
            team: h.team,
            valueLabel: `${st.maxStreak} ${st.maxStreak === 1 ? 'anno' : 'anni'}`,
            detailLabel: st.isActive
              ? `Striscia attiva (${st.currentStreak} di fila)`
              : `Striscia storica · Totale ${h.completedSeriesCounts[1]} anni in A`,
            numericValue: st.maxStreak,
          };
        }
      ),
    },
    // 9. Maggior Numero di Partite in Coppa
    {
      id: 'most-cup-matches',
      title: 'Maggior Numero di Partite in Coppa',
      subtitle: 'Incontri disputati in Golden, Silver, Bronze League e sfide 1v1',
      scope: 'COPPE',
      emptyMessage:
        'Apri la sezione Coppe Online e gioca gli incontri di Coppa per registrare le presenze.',
      leaders: topN(
        histories.filter((h) => (cupMatchesMap[h.team.code] ?? 0) > 0),
        (h) => cupMatchesMap[h.team.code] ?? 0,
        (a, b) =>
          (cupWinsCounts.get(b.team.code)?.total ?? 0) -
            (cupWinsCounts.get(a.team.code)?.total ?? 0) ||
          a.team.rank - b.team.rank,
        (h) => {
          const count = cupMatchesMap[h.team.code] ?? 0;
          const wins = cupWinsCounts.get(h.team.code)?.total ?? 0;
          return {
            team: h.team,
            valueLabel: `${count} ${count === 1 ? 'partita' : 'partite'}`,
            detailLabel: `${wins} ${wins === 1 ? 'Coppa vinta' : 'Coppe vinte'} · ${cupQualCounts.get(h.team.code)?.total ?? 0} qualifiche`,
            numericValue: count,
          };
        }
      ),
    },
    // 10. Maggior Numero di Qualifiche in Coppa
    {
      id: 'most-cup-qualifications',
      title: 'Maggior Numero di Qualifiche in Coppa',
      subtitle: 'Accessi ufficiali nella Top 6 di Serie A',
      scope: 'COPPE',
      emptyMessage:
        'Completa il primo campionato di Serie A per assegnare le qualificazioni ufficiali alle Coppe.',
      leaders: topN(
        histories.filter((h) => (cupQualCounts.get(h.team.code)?.total ?? 0) > 0),
        (h) => cupQualCounts.get(h.team.code)?.total ?? 0,
        (a, b) => {
          const qa = cupQualCounts.get(a.team.code)!;
          const qb = cupQualCounts.get(b.team.code)!;
          return qb.gold - qa.gold || qb.silver - qa.silver || a.team.rank - b.team.rank;
        },
        (h) => {
          const q = cupQualCounts.get(h.team.code)!;
          return {
            team: h.team,
            valueLabel: `${q.total} ${q.total === 1 ? 'qualifica' : 'qualifiche'}`,
            detailLabel: `Golden ${q.gold} · Silver ${q.silver} · Bronze ${q.bronze}`,
            numericValue: q.total,
          };
        }
      ),
    },
    // 11. Più Scudetti (Titoli Serie A)
    {
      id: 'most-serie-a-titles',
      title: 'Più Scudetti Vinti (Serie A)',
      subtitle: 'Squadre con il maggior numero di primi posti in Serie A',
      scope: 'SERIE_A',
      emptyMessage: 'Completa la prima stagione di Serie A per proclamare il primo Campione.',
      leaders: topN(
        histories.filter((h) => h.titles > 0),
        (h) => h.titles,
        (a, b) =>
          b.seconds - a.seconds ||
          b.thirds - a.thirds ||
          b.totalCoefficient - a.totalCoefficient ||
          a.team.rank - b.team.rank,
        (h) => ({
          team: h.team,
          valueLabel: `${h.titles} ${h.titles === 1 ? 'Scudetto' : 'Scudetti'}`,
          detailLabel: `Argenti ${h.seconds} · Bronzi ${h.thirds} · ${h.seriesCounts[1]} stag. in A`,
          numericValue: h.titles,
        })
      ),
    },
    // 12. Maggior Numero di Coppe Vinte
    {
      id: 'most-cup-trophies',
      title: 'Più Trofei Coppa Conquistati',
      subtitle: 'Titoli vinti tra Golden, Silver e Bronze League',
      scope: 'COPPE',
      emptyMessage: 'Nessuna Coppa ancora conquistata in questa carriera.',
      leaders: topN(
        histories.filter((h) => (cupWinsCounts.get(h.team.code)?.total ?? 0) > 0),
        (h) => cupWinsCounts.get(h.team.code)?.total ?? 0,
        (a, b) => {
          const wa = cupWinsCounts.get(a.team.code)!;
          const wb = cupWinsCounts.get(b.team.code)!;
          return wb.gold - wa.gold || wb.silver - wa.silver || a.team.rank - b.team.rank;
        },
        (h) => {
          const w = cupWinsCounts.get(h.team.code)!;
          return {
            team: h.team,
            valueLabel: `${w.total} ${w.total === 1 ? 'Coppa' : 'Coppe'}`,
            detailLabel: `Golden ${w.gold} · Silver ${w.silver} · Bronze ${w.bronze}`,
            numericValue: w.total,
          };
        }
      ),
    },
    // 13. Record Punti Totali (Carriera)
    {
      id: 'most-points-career',
      title: 'Maggior Numero di Punti (Carriera)',
      subtitle: 'Punti conquistati complessivamente in tutte le serie',
      scope: 'CARRIERA',
      emptyMessage: 'Gioca almeno una partita per iniziare la classifica punti.',
      leaders: topN(
        playedTeams,
        (h) => h.totalPoints,
        (a, b) => b.totalCoefficient - a.totalCoefficient || a.team.rank - b.team.rank,
        (h) => ({
          team: h.team,
          valueLabel: `${h.totalPoints} pt`,
          detailLabel: `Coeff. ${h.totalCoefficient.toFixed(2)} · ${h.won}V ${h.drawn}N ${h.lost}P`,
          numericValue: h.totalPoints,
        })
      ),
    },
    // 14. Record Coefficiente in Singola Stagione
    {
      id: 'best-coeff-season',
      title: 'Record Valore Singola Stagione',
      subtitle: 'Miglior coefficiente ponderato ottenuto in un campionato',
      scope: 'STAGIONE',
      emptyMessage: 'Nessun incontro di campionato disputato finora.',
      leaders: topN(
        allPlayedSeasons,
        (s) => s.record.coefficient,
        (a, b) => b.record.points - a.record.points || a.team.rank - b.team.rank,
        (s) => ({
          team: s.team,
          valueLabel: `${s.record.coefficient.toFixed(2)}`,
          detailLabel: `${formatSeasonTag(s.record)} · ${s.record.points} pt (DR ${s.goalDiff >= 0 ? `+${s.goalDiff}` : s.goalDiff})`,
          numericValue: s.record.coefficient,
        })
      ),
    },
    // 15. Più Vittorie in Carriera
    {
      id: 'most-wins-career',
      title: 'Maggior Numero di Vittorie (Carriera)',
      subtitle: 'Partite vinte sommando tutte le stagioni disputate',
      scope: 'CARRIERA',
      emptyMessage: 'Gioca almeno una partita per registrare le vittorie.',
      leaders: topN(
        histories.filter((h) => h.won > 0),
        (h) => h.won,
        (a, b) =>
          b.won / Math.max(1, b.played) - a.won / Math.max(1, a.played) ||
          a.team.rank - b.team.rank,
        (h) => ({
          team: h.team,
          valueLabel: `${h.won} V`,
          detailLabel: `${((h.won / Math.max(1, h.played)) * 100).toFixed(1)}% vittorie su ${h.played} PG`,
          numericValue: h.won,
        })
      ),
    },
    // 16. Stagione con Meno Sconfitte & Più Promozioni
    {
      id: 'fewest-losses-season',
      title: 'Stagione più Imbattibile (Meno Sconfitte)',
      subtitle:
        completedOrFullSeasons.length > 0
          ? 'Minor numero di sconfitte in un campionato completo'
          : 'Minor numero di sconfitte (stagione in corso)',
      scope: 'STAGIONE',
      emptyMessage: 'Nessun incontro di campionato disputato finora.',
      leaders: topN(
        seasonPoolForDefensive,
        (s) => s.record.lost,
        (a, b) =>
          b.record.played - a.record.played ||
          b.record.won - a.record.won ||
          b.goalDiff - a.goalDiff ||
          a.team.rank - b.team.rank,
        (s) => ({
          team: s.team,
          valueLabel: `${s.record.lost} P`,
          detailLabel: `${formatSeasonTag(s.record)} · ${s.record.won}V ${s.record.drawn}N ${s.record.lost}P`,
          numericValue: s.record.lost,
        }),
        true
      ),
    },
  ];

  return {
    records,
    totalCompletedSeasons: Math.max(0, state.seasonNumber - 1),
    totalCupMatchesRecorded,
    totalUnlockedCycles: unlockedCycles.length,
  };
}

/**
 * Returns a map from teamCode -> list of Albo dei Record titles where the team
 * currently stands at 1st place (leaders[0]). Active only for Championships.
 */
export function getRecordFirstPlaceMap(
  state: MultiSeriesSeasonState
): Record<string, string[]> {
  const summary = computeAllTimeRecords(state);
  const map: Record<string, string[]> = {};
  for (const rec of summary.records) {
    const leader = rec.leaders[0];
    if (!leader) continue;
    const code = leader.team.code;
    if (!map[code]) {
      map[code] = [];
    }
    map[code].push(rec.title);
  }
  return map;
}




