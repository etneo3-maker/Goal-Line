import { CupLeagueTier } from './championship';
import { TeamAbilityCounts } from './matchSpecials';
import {
  BiWeeklyScheduleSnapshot,
  formatCountdownRome,
  formatRomeDateTime,
  getActiveCupSundayDeadlineMs,
} from './scheduleCalendar';

export const CUP_MAX_TEAMS = 40;

export type CupTournamentStatus =
  | 'REGISTRATION'
  | 'KO_PLAYIN'
  | 'KO_R32'
  | 'KO_R16'
  | 'KO_QF'
  | 'KO_SF'
  | 'KO_FINAL'
  | 'FINISHED';

export type CupTournamentStage = 'PLAYIN' | 'R32' | 'R16' | 'QF' | 'SF' | 'FINAL';

export const CUP_STAGE_META: Record<
  CupTournamentStage,
  {
    roundNumber: number;
    shortLabel: string;
    label: string;
    status: Exclude<CupTournamentStatus, 'REGISTRATION' | 'FINISHED'>;
  }
> = {
  PLAYIN: {
    roundNumber: 1,
    shortLabel: 'Turno 1 (40→32)',
    label: '1° Turno Eliminatorio (40 → 32)',
    status: 'KO_PLAYIN',
  },
  R32: {
    roundNumber: 2,
    shortLabel: 'Sedicesimi (32→16)',
    label: 'Sedicesimi di Finale (32 → 16)',
    status: 'KO_R32',
  },
  R16: {
    roundNumber: 3,
    shortLabel: 'Ottavi (16→8)',
    label: 'Ottavi di Finale (16 → 8)',
    status: 'KO_R16',
  },
  QF: {
    roundNumber: 4,
    shortLabel: 'Quarti (8→4)',
    label: 'Quarti di Finale (8 → 4)',
    status: 'KO_QF',
  },
  SF: {
    roundNumber: 5,
    shortLabel: 'Semifinali (4→2)',
    label: 'Semifinali (4 → 2)',
    status: 'KO_SF',
  },
  FINAL: {
    roundNumber: 6,
    shortLabel: 'Finale Secca',
    label: 'Finale Unica (Casa miglior punteggio)',
    status: 'KO_FINAL',
  },
};

export interface PlayerProfileDoc {
  uid: string;
  playerName: string;
  nickKey?: string;
  registrationNumber?: number;
  contactEmail?: string;
  emailHash?: string;
}

export interface CupTournamentDoc {
  id: string;
  cupTier: CupLeagueTier;
  editionNumber: number;
  status: CupTournamentStatus;
  isPublic: boolean;
  maxTeams: number;
  enrolledCount: number;
  playInPlayedCount: number;
  r32PlayedCount: number;
  r16PlayedCount: number;
  qfPlayedCount: number;
  sfPlayedCount: number;
  finalPlayedCount: number;
  roundDeadlineMs: number;
  playInTeams: string[];
  r32Teams: string[];
  r16Teams: string[];
  qfTeams: string[];
  sfTeams: string[];
  finalTeams: string[];
  lastEnrolledSquadId: string;
  lastCompletedFixtureId: string;
  championSquadId: string;
  championName: string;
  championUid: string;
  championFlagCode: string;
  championLogoId: string;
  championLogoColor: string;
  createdByUid: string;
}

export interface CupTournamentEntryDoc {
  id: string;
  tournamentId: string;
  cupTier: CupLeagueTier;
  isPublic: boolean;
  squadId: string;
  ownerUid: string;
  ownerName: string;
  ownerNickKey?: string;
  ownerEmailHash?: string;
  customName: string;
  logoId: string;
  logoColor: string;
  flagCode: string;
  sourceTeamCode: string;
  qualifiedLevel: number;
  enrolledOrder: number; // 1..40
  abilities?: TeamAbilityCounts;
}

export interface CupTournamentFixtureDoc {
  id: string;
  tournamentId: string;
  cupTier: CupLeagueTier;
  isPublic: boolean;
  stage: CupTournamentStage;
  round: number;
  bracketSlot: number;
  leg: 1 | 2;
  homeSquadId: string;
  homeUid: string;
  homeName: string;
  homeLevel: number;
  awaySquadId: string;
  awayUid: string;
  awayName: string;
  awayLevel: number;
  status: 'FINISHED';
  homeScore: number;
  awayScore: number;
  turnCount: number;
  playedByUid: string;
}

export type ResolvedFixtureStatus = 'PENDING' | 'FINISHED' | 'FORFEIT_HOME';

export interface PlannedCupFixture {
  fixtureId: string;
  tournamentId: string;
  cupTier: CupLeagueTier;
  stage: CupTournamentStage;
  round: number;
  bracketSlot: number;
  leg: 1 | 2;
  home: CupTournamentEntryDoc;
  away: CupTournamentEntryDoc;
  status: ResolvedFixtureStatus;
  homeScore: number | null;
  awayScore: number | null;
  deadlineMs: number;
}

export interface CupTournamentStandingRow {
  entry: CupTournamentEntryDoc;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

export interface ResolvedKnockoutTie {
  bracketSlot: number;
  stage: CupTournamentStage;
  isSingleLeg: boolean;
  team1: CupTournamentEntryDoc;
  team2: CupTournamentEntryDoc;
  leg1: PlannedCupFixture;
  leg2: PlannedCupFixture | null;
  team1Agg: number | null;
  team2Agg: number | null;
  team1AwayGoals: number;
  team2AwayGoals: number;
  isComplete: boolean;
  winner: CupTournamentEntryDoc | null;
  decidedBy: 'SINGLE_LEG' | 'AGGREGATE' | 'AWAY_GOALS' | 'TOURNAMENT_POINTS' | null;
}

export interface TierCupRegistrationState {
  isOpen: boolean;
  reason: 'OPEN_NEW' | 'OPEN_EXISTING' | 'SATURATED_FULL' | 'EDITION_IN_PROGRESS' | 'CYCLE_FINISHED';
  openTournament: CupTournamentDoc | null;
  latestTournament: CupTournamentDoc | null;
  nextEditionNumber: number;
  maxTeams: number;
  enrolledCount: number;
  spotsRemaining: number;
}

export function computeCupStageDeadlineMs(nowMs: number = Date.now()): number {
  return getActiveCupSundayDeadlineMs(nowMs);
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 120) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (v: number, n: number) => (v >>> n) | (v << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + k[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return h.map((val) => val.toString(16).padStart(8, '0')).join('');
}

export async function hashEmailSha256(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  try {
    if (globalThis.crypto?.subtle?.digest) {
      const data = new TextEncoder().encode(normalized);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback to pure JS SHA-256
  }
  return sha256FallbackHex(normalized);
}

export function getKnockoutFixtureId(
  stage: CupTournamentStage,
  bracketSlot: number,
  leg: 1 | 2
): string {
  return `ko_${stage}_${bracketSlot}_l${leg}`;
}

export function getStageFromStatus(status: CupTournamentStatus): CupTournamentStage | null {
  switch (status) {
    case 'KO_PLAYIN':
      return 'PLAYIN';
    case 'KO_R32':
      return 'R32';
    case 'KO_R16':
      return 'R16';
    case 'KO_QF':
      return 'QF';
    case 'KO_SF':
      return 'SF';
    case 'KO_FINAL':
      return 'FINAL';
    default:
      return null;
  }
}

export function getStartingStageForCount(enrolledCount: number): CupTournamentStage {
  if (enrolledCount >= 33) return 'PLAYIN';
  if (enrolledCount >= 17) return 'R32';
  if (enrolledCount >= 9) return 'R16';
  if (enrolledCount >= 5) return 'QF';
  if (enrolledCount >= 3) return 'SF';
  return 'FINAL';
}

export function getByeEntriesForStage(
  entries: CupTournamentEntryDoc[],
  stage: CupTournamentStage
): CupTournamentEntryDoc[] {
  const sorted = [...entries].sort((a, b) => a.enrolledOrder - b.enrolledOrder);
  const n = sorted.length;
  if (n < 2) return [];
  const startingStage = getStartingStageForCount(n);
  if (stage !== startingStage) return [];

  const nextPow =
    startingStage === 'PLAYIN'
      ? 32
      : startingStage === 'R32'
      ? 16
      : startingStage === 'R16'
      ? 8
      : startingStage === 'QF'
      ? 4
      : startingStage === 'SF'
      ? 2
      : 1;

  if (startingStage === 'FINAL') return [];
  const byeCount = Math.max(0, nextPow * 2 - n);
  return sorted.slice(0, byeCount);
}

/**
 * Standard power-of-2 bracket seeding fold so #1 and #2 sit on opposite halves
 * and adjacent tie winners pair naturally through every subsequent round.
 */
export function foldBracketOrder<T>(orderedItems: T[]): T[] {
  const size = orderedItems.length;
  if (size <= 2) return [...orderedItems];

  let indices = [0, 1];
  let currentSize = 2;
  while (currentSize < size) {
    const nextSize = currentSize * 2;
    const expanded: number[] = [];
    for (const idx of indices) {
      expanded.push(idx, nextSize - 1 - idx);
    }
    indices = expanded;
    currentSize = nextSize;
  }
  return indices.map((i) => orderedItems[i]);
}

function pairHighVsLow<T>(orderedItems: T[]): T[] {
  const paired: T[] = [];
  const len = orderedItems.length;
  for (let i = 0; i < Math.floor(len / 2); i += 1) {
    paired.push(orderedItems[i], orderedItems[len - 1 - i]);
  }
  return paired;
}

export function buildInitialKnockoutStage(entries: CupTournamentEntryDoc[]): {
  status: 'KO_PLAYIN' | 'KO_R32' | 'KO_R16' | 'KO_QF' | 'KO_SF' | 'KO_FINAL';
  teamsField: 'playInTeams' | 'r32Teams' | 'r16Teams' | 'qfTeams' | 'sfTeams' | 'finalTeams';
  teamIds: string[];
} | null {
  const sorted = [...entries].sort((a, b) => a.enrolledOrder - b.enrolledOrder);
  const n = sorted.length;
  if (n < 2) return null;

  const startingStage = getStartingStageForCount(n);
  if (startingStage === 'FINAL') {
    return {
      status: 'KO_FINAL',
      teamsField: 'finalTeams',
      teamIds: sorted.slice(0, 2).map((e) => e.squadId),
    };
  }

  const nextPow =
    startingStage === 'PLAYIN'
      ? 32
      : startingStage === 'R32'
      ? 16
      : startingStage === 'R16'
      ? 8
      : startingStage === 'QF'
      ? 4
      : 2;

  const byeCount = Math.max(0, nextPow * 2 - n);
  const activeSlice = sorted.slice(byeCount);
  const arranged =
    byeCount === 0 ? foldBracketOrder(activeSlice) : pairHighVsLow(activeSlice);

  const meta = CUP_STAGE_META[startingStage];
  const fieldMap: Record<
    Exclude<CupTournamentStage, 'FINAL'>,
    'playInTeams' | 'r32Teams' | 'r16Teams' | 'qfTeams' | 'sfTeams'
  > = {
    PLAYIN: 'playInTeams',
    R32: 'r32Teams',
    R16: 'r16Teams',
    QF: 'qfTeams',
    SF: 'sfTeams',
  };

  return {
    status: meta.status,
    teamsField: fieldMap[startingStage],
    teamIds: arranged.map((e) => e.squadId),
  };
}

export function getExpectedStageMatchCount(
  stage: CupTournamentStage,
  teamIds: string[]
): number {
  if (teamIds.length < 2) return 0;
  if (stage === 'FINAL') return 1;
  return Math.floor(teamIds.length / 2) * 2;
}

export function compareTournamentStandingRows(
  aRow: CupTournamentStandingRow | undefined,
  bRow: CupTournamentStandingRow | undefined,
  aEntry: CupTournamentEntryDoc,
  bEntry: CupTournamentEntryDoc
): number {
  const aPts = aRow?.points ?? 0;
  const bPts = bRow?.points ?? 0;
  if (bPts !== aPts) return bPts - aPts;

  const aGd = aRow?.goalDiff ?? 0;
  const bGd = bRow?.goalDiff ?? 0;
  if (bGd !== aGd) return bGd - aGd;

  const aGf = aRow?.goalsFor ?? 0;
  const bGf = bRow?.goalsFor ?? 0;
  if (bGf !== aGf) return bGf - aGf;

  const aWon = aRow?.won ?? 0;
  const bWon = bRow?.won ?? 0;
  if (bWon !== aWon) return bWon - aWon;

  return aEntry.enrolledOrder - bEntry.enrolledOrder;
}

export function buildKnockoutTies(
  tournamentId: string,
  cupTier: CupLeagueTier,
  stage: CupTournamentStage,
  teamIds: string[],
  entryMap: Map<string, CupTournamentEntryDoc>,
  playedMap: Map<string, CupTournamentFixtureDoc>,
  deadlineMs: number,
  nowMs: number,
  standingBySquadId?: Map<string, CupTournamentStandingRow>
): ResolvedKnockoutTie[] {
  if (teamIds.length < 2 || teamIds.length % 2 !== 0) return [];
  if (stage === 'FINAL' && teamIds.length !== 2) return [];

  const isExpired = deadlineMs > 0 && nowMs >= deadlineMs;
  const roundNumber = CUP_STAGE_META[stage].roundNumber;
  const isSingleLeg = stage === 'FINAL';
  const ties: ResolvedKnockoutTie[] = [];

  for (let i = 0; i < teamIds.length; i += 2) {
    const bracketSlot = i / 2 + 1;
    const team1 = entryMap.get(teamIds[i]);
    const team2 = entryMap.get(teamIds[i + 1]);
    if (!team1 || !team2) continue;

    const leg1Id = getKnockoutFixtureId(stage, bracketSlot, 1);
    const p1 = playedMap.get(leg1Id);

    const resolveLeg = (
      fixtureId: string,
      leg: 1 | 2,
      home: CupTournamentEntryDoc,
      away: CupTournamentEntryDoc,
      played?: CupTournamentFixtureDoc
    ): PlannedCupFixture => {
      if (played) {
        return {
          fixtureId,
          tournamentId,
          cupTier,
          stage,
          round: roundNumber,
          bracketSlot,
          leg,
          home,
          away,
          status: 'FINISHED',
          homeScore: played.homeScore,
          awayScore: played.awayScore,
          deadlineMs,
        };
      }
      if (isExpired) {
        return {
          fixtureId,
          tournamentId,
          cupTier,
          stage,
          round: roundNumber,
          bracketSlot,
          leg,
          home,
          away,
          status: 'FORFEIT_HOME',
          homeScore: 0,
          awayScore: 3,
          deadlineMs,
        };
      }
      return {
        fixtureId,
        tournamentId,
        cupTier,
        stage,
        round: roundNumber,
        bracketSlot,
        leg,
        home,
        away,
        status: 'PENDING',
        homeScore: null,
        awayScore: null,
        deadlineMs,
      };
    };

    const leg1 = resolveLeg(leg1Id, 1, team1, team2, p1);

    if (isSingleLeg) {
      const isComplete = leg1.status !== 'PENDING';
      let team1Agg: number | null = null;
      let team2Agg: number | null = null;
      let winner: CupTournamentEntryDoc | null = null;
      let decidedBy: ResolvedKnockoutTie['decidedBy'] = null;

      if (isComplete && leg1.homeScore !== null && leg1.awayScore !== null) {
        team1Agg = leg1.homeScore;
        team2Agg = leg1.awayScore;
        if (leg1.homeScore > leg1.awayScore) {
          winner = team1;
          decidedBy = 'SINGLE_LEG';
        } else if (leg1.awayScore > leg1.homeScore) {
          winner = team2;
          decidedBy = 'SINGLE_LEG';
        } else {
          const cmp = compareTournamentStandingRows(
            standingBySquadId?.get(team1.squadId),
            standingBySquadId?.get(team2.squadId),
            team1,
            team2
          );
          winner = cmp <= 0 ? team1 : team2;
          decidedBy = 'TOURNAMENT_POINTS';
        }
      }

      ties.push({
        bracketSlot,
        stage,
        isSingleLeg: true,
        team1,
        team2,
        leg1,
        leg2: null,
        team1Agg,
        team2Agg,
        team1AwayGoals: 0,
        team2AwayGoals: leg1.awayScore ?? 0,
        isComplete,
        winner,
        decidedBy,
      });
      continue;
    }

    const leg2Id = getKnockoutFixtureId(stage, bracketSlot, 2);
    const p2 = playedMap.get(leg2Id);
    const leg2 = resolveLeg(leg2Id, 2, team2, team1, p2);

    const isComplete = leg1.status !== 'PENDING' && leg2.status !== 'PENDING';
    let team1Agg: number | null = null;
    let team2Agg: number | null = null;
    let team1AwayGoals = 0;
    let team2AwayGoals = 0;
    let winner: CupTournamentEntryDoc | null = null;
    let decidedBy: ResolvedKnockoutTie['decidedBy'] = null;

    if (
      isComplete &&
      leg1.homeScore !== null &&
      leg1.awayScore !== null &&
      leg2.homeScore !== null &&
      leg2.awayScore !== null
    ) {
      team1Agg = leg1.homeScore + leg2.awayScore;
      team2Agg = leg1.awayScore + leg2.homeScore;
      team1AwayGoals = leg2.awayScore;
      team2AwayGoals = leg1.awayScore;

      if (team1Agg > team2Agg) {
        winner = team1;
        decidedBy = 'AGGREGATE';
      } else if (team2Agg > team1Agg) {
        winner = team2;
        decidedBy = 'AGGREGATE';
      } else if (team1AwayGoals > team2AwayGoals) {
        winner = team1;
        decidedBy = 'AWAY_GOALS';
      } else if (team2AwayGoals > team1AwayGoals) {
        winner = team2;
        decidedBy = 'AWAY_GOALS';
      } else {
        const cmp = compareTournamentStandingRows(
          standingBySquadId?.get(team1.squadId),
          standingBySquadId?.get(team2.squadId),
          team1,
          team2
        );
        winner = cmp <= 0 ? team1 : team2;
        decidedBy = 'TOURNAMENT_POINTS';
      }
    }

    ties.push({
      bracketSlot,
      stage,
      isSingleLeg: false,
      team1,
      team2,
      leg1,
      leg2,
      team1Agg,
      team2Agg,
      team1AwayGoals,
      team2AwayGoals,
      isComplete,
      winner,
      decidedBy,
    });
  }

  return ties;
}

export function computeCupTournamentStandings(
  entries: CupTournamentEntryDoc[],
  playedMap: Map<string, CupTournamentFixtureDoc>,
  tournament: CupTournamentDoc,
  nowMs: number,
  options?: { includeFinal?: boolean }
): {
  rows: CupTournamentStandingRow[];
  bySquadId: Map<string, CupTournamentStandingRow>;
} {
  const entryMap = new Map<string, CupTournamentEntryDoc>();
  const rowMap = new Map<string, CupTournamentStandingRow>();
  for (const e of entries) {
    entryMap.set(e.squadId, e);
    rowMap.set(e.squadId, {
      entry: e,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: 0,
    });
  }

  const activeStage = getStageFromStatus(tournament.status);
  const stageInputs: { stage: CupTournamentStage; teams: string[] }[] = [
    { stage: 'PLAYIN', teams: tournament.playInTeams ?? [] },
    { stage: 'R32', teams: tournament.r32Teams ?? [] },
    { stage: 'R16', teams: tournament.r16Teams ?? [] },
    { stage: 'QF', teams: tournament.qfTeams ?? [] },
    { stage: 'SF', teams: tournament.sfTeams ?? [] },
  ];
  if (options?.includeFinal) {
    stageInputs.push({ stage: 'FINAL', teams: tournament.finalTeams ?? [] });
  }

  for (const item of stageInputs) {
    if (item.teams.length < 2) continue;
    const stageDeadline =
      activeStage === item.stage ? tournament.roundDeadlineMs : 1;
    const ties = buildKnockoutTies(
      tournament.id,
      tournament.cupTier,
      item.stage,
      item.teams,
      entryMap,
      playedMap,
      stageDeadline,
      nowMs
    );
    for (const tie of ties) {
      const legs = tie.leg2 ? [tie.leg1, tie.leg2] : [tie.leg1];
      for (const leg of legs) {
        if (leg.status === 'PENDING' || leg.homeScore === null || leg.awayScore === null) {
          continue;
        }
        const homeRow = rowMap.get(leg.home.squadId);
        const awayRow = rowMap.get(leg.away.squadId);
        if (!homeRow || !awayRow) continue;

        homeRow.played += 1;
        awayRow.played += 1;
        homeRow.goalsFor += leg.homeScore;
        homeRow.goalsAgainst += leg.awayScore;
        awayRow.goalsFor += leg.awayScore;
        awayRow.goalsAgainst += leg.homeScore;

        if (leg.homeScore > leg.awayScore) {
          homeRow.won += 1;
          homeRow.points += 3;
          awayRow.lost += 1;
        } else if (leg.awayScore > leg.homeScore) {
          awayRow.won += 1;
          awayRow.points += 3;
          homeRow.lost += 1;
        } else {
          homeRow.drawn += 1;
          awayRow.drawn += 1;
          homeRow.points += 1;
          awayRow.points += 1;
        }
      }
    }
  }

  const rows = Array.from(rowMap.values());
  for (const r of rows) {
    r.goalDiff = r.goalsFor - r.goalsAgainst;
  }
  rows.sort((a, b) => compareTournamentStandingRows(a, b, a.entry, b.entry));

  return { rows, bySquadId: rowMap };
}

export function buildNextKnockoutStage(
  tournament: CupTournamentDoc,
  entries: CupTournamentEntryDoc[],
  playedMap: Map<string, CupTournamentFixtureDoc>,
  nowMs: number,
  overrideDeadlineMs?: number
):
  | {
      nextStatus: 'KO_R32' | 'KO_R16' | 'KO_QF' | 'KO_SF' | 'KO_FINAL';
      updatePayload: Partial<CupTournamentDoc>;
    }
  | {
      nextStatus: 'FINISHED';
      champion: CupTournamentEntryDoc;
    }
  | null {
  const currentStage = getStageFromStatus(tournament.status);
  if (!currentStage) return null;

  const entryMap = new Map<string, CupTournamentEntryDoc>();
  for (const e of entries) {
    entryMap.set(e.squadId, e);
  }

  const { bySquadId } = computeCupTournamentStandings(
    entries,
    playedMap,
    tournament,
    nowMs,
    { includeFinal: false }
  );

  const stageTeamIds =
    currentStage === 'PLAYIN'
      ? tournament.playInTeams ?? []
      : currentStage === 'R32'
      ? tournament.r32Teams ?? []
      : currentStage === 'R16'
      ? tournament.r16Teams ?? []
      : currentStage === 'QF'
      ? tournament.qfTeams ?? []
      : currentStage === 'SF'
      ? tournament.sfTeams ?? []
      : tournament.finalTeams ?? [];

  const evalDeadline = overrideDeadlineMs ?? tournament.roundDeadlineMs;
  const ties = buildKnockoutTies(
    tournament.id,
    tournament.cupTier,
    currentStage,
    stageTeamIds,
    entryMap,
    playedMap,
    evalDeadline,
    nowMs,
    bySquadId
  );

  if (ties.length === 0 || !ties.every((t) => t.isComplete && t.winner !== null)) {
    return null;
  }

  if (currentStage === 'FINAL') {
    return {
      nextStatus: 'FINISHED',
      champion: ties[0].winner!,
    };
  }

  const byes = getByeEntriesForStage(entries, currentStage);
  const winners = ties.map((t) => t.winner!);
  const combined = byes.length > 0 ? foldBracketOrder([...byes, ...winners]) : winners;

  if (currentStage === 'PLAYIN') {
    if (combined.length !== 32) return null;
    return {
      nextStatus: 'KO_R32',
      updatePayload: { r32Teams: combined.map((e) => e.squadId) },
    };
  }
  if (currentStage === 'R32') {
    if (combined.length !== 16) return null;
    return {
      nextStatus: 'KO_R16',
      updatePayload: { r16Teams: combined.map((e) => e.squadId) },
    };
  }
  if (currentStage === 'R16') {
    if (combined.length !== 8) return null;
    return {
      nextStatus: 'KO_QF',
      updatePayload: { qfTeams: combined.map((e) => e.squadId) },
    };
  }
  if (currentStage === 'QF') {
    if (combined.length !== 4) return null;
    return {
      nextStatus: 'KO_SF',
      updatePayload: { sfTeams: combined.map((e) => e.squadId) },
    };
  }

  // SF -> FINAL: Final is hosted at the home of the finalist with the highest tournament points
  if (combined.length !== 2) return null;
  const [f1, f2] = combined;
  const orderedFinalists =
    compareTournamentStandingRows(bySquadId.get(f1.squadId), bySquadId.get(f2.squadId), f1, f2) <=
    0
      ? [f1, f2]
      : [f2, f1];

  return {
    nextStatus: 'KO_FINAL',
    updatePayload: {
      finalTeams: orderedFinalists.map((e) => e.squadId),
    },
  };
}

export function getTierCupRegistrationState(
  tournaments: CupTournamentDoc[],
  tier: CupLeagueTier,
  scheduleSnapshot: BiWeeklyScheduleSnapshot,
  configuredMaxTeams: number = CUP_MAX_TEAMS
): TierCupRegistrationState {
  const safeDefaultMax = Math.max(2, Math.min(CUP_MAX_TEAMS, Math.floor(configuredMaxTeams || CUP_MAX_TEAMS)));
  const tierList = tournaments
    .filter((t) => t.cupTier === tier)
    .sort((a, b) => b.editionNumber - a.editionNumber);

  const latest = tierList[0] ?? null;
  const nextEditionNumber = latest ? latest.editionNumber + 1 : 1;

  if (!latest) {
    return {
      isOpen: true,
      reason: 'OPEN_NEW',
      openTournament: null,
      latestTournament: null,
      nextEditionNumber: 1,
      maxTeams: safeDefaultMax,
      enrolledCount: 0,
      spotsRemaining: safeDefaultMax,
    };
  }

  const latestMax = Math.max(2, Math.min(CUP_MAX_TEAMS, Math.floor(latest.maxTeams || safeDefaultMax)));

  if (latest.status === 'REGISTRATION') {
    if (latest.enrolledCount < latestMax) {
      return {
        isOpen: true,
        reason: 'OPEN_EXISTING',
        openTournament: latest,
        latestTournament: latest,
        nextEditionNumber,
        maxTeams: latestMax,
        enrolledCount: latest.enrolledCount,
        spotsRemaining: latestMax - latest.enrolledCount,
      };
    }
    return {
      isOpen: false,
      reason: 'SATURATED_FULL',
      openTournament: null,
      latestTournament: latest,
      nextEditionNumber,
      maxTeams: latestMax,
      enrolledCount: latest.enrolledCount,
      spotsRemaining: 0,
    };
  }

  if (latest.status !== 'FINISHED') {
    return {
      isOpen: false,
      reason: latest.enrolledCount >= latestMax ? 'SATURATED_FULL' : 'EDITION_IN_PROGRESS',
      openTournament: null,
      latestTournament: latest,
      nextEditionNumber,
      maxTeams: latestMax,
      enrolledCount: latest.enrolledCount,
      spotsRemaining: 0,
    };
  }

  // If the latest FINISHED edition ran within the current bi-weekly cycle, latecomers cannot open a parallel edition.
  if (latest.roundDeadlineMs >= scheduleSnapshot.championshipStartMs) {
    return {
      isOpen: false,
      reason: 'CYCLE_FINISHED',
      openTournament: null,
      latestTournament: latest,
      nextEditionNumber,
      maxTeams: latestMax,
      enrolledCount: latest.enrolledCount,
      spotsRemaining: 0,
    };
  }

  return {
    isOpen: true,
    reason: 'OPEN_NEW',
    openTournament: null,
    latestTournament: latest,
    nextEditionNumber,
    maxTeams: safeDefaultMax,
    enrolledCount: 0,
    spotsRemaining: safeDefaultMax,
  };
}

export function formatCupDeadlineRemaining(deadlineMs: number, nowMs: number): string {
  if (deadlineMs <= 0) return 'In attesa di avvio';
  const diff = deadlineMs - nowMs;
  if (diff <= 0) return 'Scaduta Dom 23:59 (0-3 ai non giocati)';
  return `${formatCountdownRome(diff)} · fine ${formatRomeDateTime(deadlineMs)}`;
}
