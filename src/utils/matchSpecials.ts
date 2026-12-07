export type FieldDirection = 'RIGHT' | 'LEFT';

export const VOLLEY_BOOT_CELLS = [10, 11, 12, 13, 14] as const;
export const LONG_SHOT_CELLS = [6, 7] as const;
export const ACTION_CELLS = [13, 14] as const;
export const SPECIAL_EVENTS_PER_TEAM = 5;
export const DEFENDER_CLEARANCES_PER_TEAM = 5;
export const LONG_SHOT_EVENTS_PER_TEAM = 5;
export const ACTION_EVENTS_PER_TEAM = 5;
export const ACTION_PASSES_COUNT = 3;
export const DEFENDER_MAX_TURN_WINDOW = 90;
/** Keep Missile & Azione inside turns 0..88 so follow-up draws can start within the 90 Numeratore tiles. */
export const LONG_SHOT_MAX_TURN_WINDOW = 89;
export const ACTION_MAX_TURN_WINDOW = 89;
export const KEEPER_DURATION_TURNS = 3;
export const DEFENDER_DURATION_TURNS = 3;

export type SpecialAbilityKey = 'volley' | 'keeper' | 'defender' | 'longShot' | 'action';

export interface TeamAbilityCounts {
  volley: number;
  keeper: number;
  defender: number;
  longShot: number;
  action: number;
}

export interface MatchAbilityQuotas {
  home: TeamAbilityCounts;
  away: TeamAbilityCounts;
}

export const ZERO_TEAM_ABILITY_COUNTS: TeamAbilityCounts = {
  volley: 0,
  keeper: 0,
  defender: 0,
  longShot: 0,
  action: 0,
};

export const DEFAULT_TEAM_ABILITY_COUNTS: TeamAbilityCounts = {
  volley: SPECIAL_EVENTS_PER_TEAM,
  keeper: SPECIAL_EVENTS_PER_TEAM,
  defender: DEFENDER_CLEARANCES_PER_TEAM,
  longShot: LONG_SHOT_EVENTS_PER_TEAM,
  action: ACTION_EVENTS_PER_TEAM,
};

export const ZERO_MATCH_ABILITY_QUOTAS: MatchAbilityQuotas = {
  home: { ...ZERO_TEAM_ABILITY_COUNTS },
  away: { ...ZERO_TEAM_ABILITY_COUNTS },
};

export const DEFAULT_MATCH_ABILITY_QUOTAS: MatchAbilityQuotas = {
  home: { ...DEFAULT_TEAM_ABILITY_COUNTS },
  away: { ...DEFAULT_TEAM_ABILITY_COUNTS },
};

export function normalizeTeamAbilityCounts(
  counts?: Partial<TeamAbilityCounts> | null
): TeamAbilityCounts {
  const safe = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  return {
    volley: safe(counts?.volley),
    keeper: safe(counts?.keeper),
    defender: safe(counts?.defender),
    longShot: safe(counts?.longShot),
    action: safe(counts?.action),
  };
}

export interface TurnSpecialMarkers {
  /** Signed pitch cell (+10..+14 for RIGHT attack, -10..-14 for LEFT attack) active for this 1 extraction. */
  volleyCell: number | null;
  /** Team side performing the Tiro al Volo ('LEFT' attacks RIGHT, 'RIGHT' attacks LEFT). */
  volleyTeamSide: 'LEFT' | 'RIGHT' | null;
  /** Goal line protected by Portiere Imbattibile ('RIGHT' when RIGHT attacks, 'LEFT' when LEFT attacks), active for 3 consecutive extractions. */
  keeperSaveGoalSide: 'LEFT' | 'RIGHT' | null;
  /** Step (1, 2 or 3) inside the 3-consecutive-extraction Portiere Imbattibile window. */
  keeperStep?: 1 | 2 | 3 | null;
  /** Signed pitch cell (+10..+14 when RIGHT attacks, -10..-14 when LEFT attacks) protected by Difensore Feroce, active for 3 consecutive extractions. */
  defenderCell?: number | null;
  /** Defending team side clearing the ball ('RIGHT' defends +10..+14, 'LEFT' defends -10..-14). */
  defenderTeamSide?: 'LEFT' | 'RIGHT' | null;
  /** Step (1, 2 or 3) inside the 3-consecutive-extraction Difensore Feroce window. */
  defenderStep?: 1 | 2 | 3 | null;
  /** Signed pitch cell (+6/+7 for RIGHT attack, -6/-7 for LEFT attack) active for Tiro dalla Distanza (missile). */
  longShotCell?: number | null;
  /** Attacking team side triggering the Tiro dalla Distanza ('LEFT' attacks RIGHT, 'RIGHT' attacks LEFT). */
  longShotTeamSide?: 'LEFT' | 'RIGHT' | null;
  /** Signed pitch cell (-13/-14 in LEFT team's half for LEFT action, +13/+14 in RIGHT team's half for RIGHT action). */
  actionCell?: number | null;
  /** Team side owning the half where Azione is active and performing the 3 consecutive passes ('LEFT' attacks RIGHT, 'RIGHT' attacks LEFT). */
  actionTeamSide?: 'LEFT' | 'RIGHT' | null;
}

export interface MatchPhysicsResolution {
  startPos: number;
  drawnValue: number;
  effectiveValue: number;
  firstStepTarget: number;
  rawTarget: number;
  visualTarget: number;
  nextCursorPos: number;
  goalBy: 'LEFT' | 'RIGHT' | null;
  volleyTriggered: boolean;
  volleyCellHit: number | null;
  keeperSaved: boolean;
  savedAtGoalSide: 'LEFT' | 'RIGHT' | null;
  defenderCleared: boolean;
  defenderCellHit: number | null;
  longShotTriggered: boolean;
  longShotCellHit: number | null;
  actionTriggered: boolean;
  actionCellHit: number | null;
  actionDirection: FieldDirection | null;
}

export interface MatchLogEntry {
  turn: number;
  value: number;
  effectiveValue?: number;
  direction: FieldDirection;
  from: number;
  to: number;
  goalBy: 'LEFT' | 'RIGHT' | null;
  isBonus?: boolean;
  isRecordBonus?: boolean;
  isBetBonus?: boolean;
  betMode?: 'BONUS' | 'PENALTY';
  betTeamCode?: string;
  volleyTriggered?: boolean;
  keeperSaved?: boolean;
  defenderCleared?: boolean;
  defenderCellHit?: number | null;
  longShotTriggered?: boolean;
  longShotCellHit?: number | null;
  actionTriggered?: boolean;
  actionCellHit?: number | null;
  actionInterrupted?: boolean;
  turnMarkers?: TurnSpecialMarkers | null;
}

function fnv1a32(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seedNum: number): () => number {
  let a = seedNum >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function createDefaultAlternatingDirections(count = 90): FieldDirection[] {
  return Array.from({ length: count }, (_, idx) =>
    idx % 2 === 0 ? 'RIGHT' : 'LEFT'
  );
}

/**
 * Picks a 3-consecutive-turn Portiere Imbattibile slot [idx, idx + 1, idx + 2] from `candidates`
 * without overwriting any existing keeper slot, preferring non-volley and non-adjacent windows.
 */
function pickKeeperWindowIndex(
  plan: TurnSpecialMarkers[],
  candidates: number[],
  rand: () => number
): number | null {
  const shuffled = shuffleInPlace([...candidates], rand);
  // Tier 1: full 3-turn window, no volley on start turn, 1-turn buffer before & after
  const t1 = shuffled.find(
    (i) =>
      i + 2 < plan.length &&
      plan[i].keeperSaveGoalSide === null &&
      plan[i + 1].keeperSaveGoalSide === null &&
      plan[i + 2].keeperSaveGoalSide === null &&
      plan[i].volleyCell === null &&
      (i === 0 || plan[i - 1].keeperSaveGoalSide === null) &&
      (i + 3 >= plan.length || plan[i + 3].keeperSaveGoalSide === null)
  );
  if (t1 !== undefined) return t1;

  // Tier 2: full 3-turn window, no volley on start turn
  const t2 = shuffled.find(
    (i) =>
      i + 2 < plan.length &&
      plan[i].keeperSaveGoalSide === null &&
      plan[i + 1].keeperSaveGoalSide === null &&
      plan[i + 2].keeperSaveGoalSide === null &&
      plan[i].volleyCell === null
  );
  if (t2 !== undefined) return t2;

  // Tier 3: any free 3-turn window
  const t3 = shuffled.find(
    (i) =>
      i + 2 < plan.length &&
      plan[i].keeperSaveGoalSide === null &&
      plan[i + 1].keeperSaveGoalSide === null &&
      plan[i + 2].keeperSaveGoalSide === null
  );
  if (t3 !== undefined) return t3;

  // Tier 4: free 2-turn window fallback near end of match
  const t4 = shuffled.find(
    (i) =>
      i + 1 < plan.length &&
      plan[i].keeperSaveGoalSide === null &&
      plan[i + 1].keeperSaveGoalSide === null
  );
  if (t4 !== undefined) return t4;

  // Tier 5: ultra-late match fallback (single turn remains free)
  const t5 = shuffled.find((i) => plan[i].keeperSaveGoalSide === null);
  return t5 !== undefined ? t5 : null;
}

function assignKeeperPairWindows(
  plan: TurnSpecialMarkers[],
  rightCandidates: number[],
  leftCandidates: number[],
  needRight: number,
  needLeft: number,
  rand: () => number
): void {
  let remRight = needRight;
  let remLeft = needLeft;
  while (remRight > 0 || remLeft > 0) {
    let placedAny = false;
    if (remRight > 0) {
      const idx = pickKeeperWindowIndex(plan, rightCandidates, rand);
      if (idx !== null) {
        plan[idx].keeperSaveGoalSide = 'RIGHT';
        plan[idx].keeperStep = 1;
        if (idx + 1 < plan.length && plan[idx + 1].keeperSaveGoalSide === null) {
          plan[idx + 1].keeperSaveGoalSide = 'RIGHT';
          plan[idx + 1].keeperStep = 2;
          if (idx + 2 < plan.length && plan[idx + 2].keeperSaveGoalSide === null) {
            plan[idx + 2].keeperSaveGoalSide = 'RIGHT';
            plan[idx + 2].keeperStep = 3;
          }
        }
        remRight -= 1;
        placedAny = true;
      } else {
        remRight = 0;
      }
    }
    if (remLeft > 0) {
      const idx = pickKeeperWindowIndex(plan, leftCandidates, rand);
      if (idx !== null) {
        plan[idx].keeperSaveGoalSide = 'LEFT';
        plan[idx].keeperStep = 1;
        if (idx + 1 < plan.length && plan[idx + 1].keeperSaveGoalSide === null) {
          plan[idx + 1].keeperSaveGoalSide = 'LEFT';
          plan[idx + 1].keeperStep = 2;
          if (idx + 2 < plan.length && plan[idx + 2].keeperSaveGoalSide === null) {
            plan[idx + 2].keeperSaveGoalSide = 'LEFT';
            plan[idx + 2].keeperStep = 3;
          }
        }
        remLeft -= 1;
        placedAny = true;
      } else {
        remLeft = 0;
      }
    }
    if (!placedAny) break;
  }
}

/**
 * Picks a 3-consecutive-turn Difensore Feroce slot [idx, idx + 1, idx + 2] from `candidates`
 * within `preferredLimit` (90 turns), preferring non-volley, non-keeper, and non-adjacent windows.
 */
function pickDefenderWindowIndex(
  plan: TurnSpecialMarkers[],
  candidates: number[],
  preferredLimit: number,
  rand: () => number
): number | null {
  const shuffled = shuffleInPlace([...candidates], rand);
  // Tier 1: full 3-turn window inside preferredLimit, no volley, no keeper, 1-turn buffer
  const t1 = shuffled.find(
    (i) =>
      i + 2 < preferredLimit &&
      plan[i].defenderCell === null &&
      plan[i + 1].defenderCell === null &&
      plan[i + 2].defenderCell === null &&
      plan[i].volleyCell === null &&
      plan[i].keeperSaveGoalSide === null &&
      (i === 0 || plan[i - 1].defenderCell === null) &&
      (i + 3 >= plan.length || plan[i + 3].defenderCell === null)
  );
  if (t1 !== undefined) return t1;

  // Tier 2: full 3-turn window inside preferredLimit, no volley
  const t2 = shuffled.find(
    (i) =>
      i + 2 < preferredLimit &&
      plan[i].defenderCell === null &&
      plan[i + 1].defenderCell === null &&
      plan[i + 2].defenderCell === null &&
      plan[i].volleyCell === null
  );
  if (t2 !== undefined) return t2;

  // Tier 3: any free 3-turn window inside preferredLimit
  const t3 = shuffled.find(
    (i) =>
      i + 2 < preferredLimit &&
      plan[i].defenderCell === null &&
      plan[i + 1].defenderCell === null &&
      plan[i + 2].defenderCell === null
  );
  if (t3 !== undefined) return t3;

  // Tier 4: any free 3-turn window anywhere in plan
  const t4 = shuffled.find(
    (i) =>
      i + 2 < plan.length &&
      plan[i].defenderCell === null &&
      plan[i + 1].defenderCell === null &&
      plan[i + 2].defenderCell === null
  );
  if (t4 !== undefined) return t4;

  // Tier 5: free 2-turn window fallback near end of match
  const t5 = shuffled.find(
    (i) =>
      i + 1 < plan.length &&
      plan[i].defenderCell === null &&
      plan[i + 1].defenderCell === null
  );
  if (t5 !== undefined) return t5;

  // Tier 6: ultra-late match fallback (single turn remains free)
  const t6 = shuffled.find((i) => plan[i].defenderCell === null);
  return t6 !== undefined ? t6 : null;
}

function assignDefenderPairWindows(
  plan: TurnSpecialMarkers[],
  rightCandidates: number[],
  leftCandidates: number[],
  needRight: number,
  needLeft: number,
  preferredLimit: number,
  rand: () => number
): void {
  let remRight = needRight;
  let remLeft = needLeft;
  while (remRight > 0 || remLeft > 0) {
    let placedAny = false;
    if (remRight > 0) {
      const idx = pickDefenderWindowIndex(plan, rightCandidates, preferredLimit, rand);
      if (idx !== null) {
        const cell = VOLLEY_BOOT_CELLS[Math.floor(rand() * VOLLEY_BOOT_CELLS.length)];
        plan[idx].defenderCell = cell;
        plan[idx].defenderTeamSide = 'RIGHT';
        plan[idx].defenderStep = 1;
        if (idx + 1 < plan.length && plan[idx + 1].defenderCell === null) {
          plan[idx + 1].defenderCell = cell;
          plan[idx + 1].defenderTeamSide = 'RIGHT';
          plan[idx + 1].defenderStep = 2;
          if (idx + 2 < plan.length && plan[idx + 2].defenderCell === null) {
            plan[idx + 2].defenderCell = cell;
            plan[idx + 2].defenderTeamSide = 'RIGHT';
            plan[idx + 2].defenderStep = 3;
          }
        }
        remRight -= 1;
        placedAny = true;
      } else {
        remRight = 0;
      }
    }
    if (remLeft > 0) {
      const idx = pickDefenderWindowIndex(plan, leftCandidates, preferredLimit, rand);
      if (idx !== null) {
        const cell = VOLLEY_BOOT_CELLS[Math.floor(rand() * VOLLEY_BOOT_CELLS.length)];
        plan[idx].defenderCell = -cell;
        plan[idx].defenderTeamSide = 'LEFT';
        plan[idx].defenderStep = 1;
        if (idx + 1 < plan.length && plan[idx + 1].defenderCell === null) {
          plan[idx + 1].defenderCell = -cell;
          plan[idx + 1].defenderTeamSide = 'LEFT';
          plan[idx + 1].defenderStep = 2;
          if (idx + 2 < plan.length && plan[idx + 2].defenderCell === null) {
            plan[idx + 2].defenderCell = -cell;
            plan[idx + 2].defenderTeamSide = 'LEFT';
            plan[idx + 2].defenderStep = 3;
          }
        }
        remLeft -= 1;
        placedAny = true;
      } else {
        remLeft = 0;
      }
    }
    if (!placedAny) break;
  }
}

/**
 * Generates per-turn special event markers for a match:
 * - Tiro al Volo: 5 random turns per team (RIGHT & LEFT) place a football boot on cell 10..14
 *   in front of the goal being attacked, active for that 1 extraction only.
 * - Portiere Imbattibile: 5 random appearances per team place a goalkeeper glove on that goal line,
 *   remaining active with full save/rebound function for 3 consecutive extractions.
 * - Difensore Feroce: 5 random "spazzate" appearances per team within the 90 Numeratore draws on cells 10..14,
 *   remaining active with full clearance function for 3 consecutive extractions on that cell.
 * - Tiro dalla Distanza: 5 random turns per team within the 90 extractions place a missile on cells 6 or 7
 *   of the attacked half. If the ball stops there, another number is automatically drawn immediately
 *   for the same team skipping the draw order; 8 or 9 can score unless Portiere Imbattibile is active.
 * - Azione: 5 random turns per team within the 90 extractions activate cell 13 or 14 of that team's OWN half
 *   (-13/-14 for Home/LEFT when Away attacks LEFT; +13/+14 for Away/RIGHT when Home attacks RIGHT) for 1 extraction;
 *   if the opponent's shot stops there, possession passes to the half's team for 3 consecutive draws toward the
 *   opposite goal unless interrupted by enemy defense (Difensore Feroce, Tiro dalla Distanza, Portiere Imbattibile) or Goal.
 */
export function createMatchSpecialPlan(
  directions: FieldDirection[],
  seed?: string,
  quotas: MatchAbilityQuotas = DEFAULT_MATCH_ABILITY_QUOTAS
): TurnSpecialMarkers[] {
  const homeQ = normalizeTeamAbilityCounts(quotas.home);
  const awayQ = normalizeTeamAbilityCounts(quotas.away);

  const rand = seed ? mulberry32(fnv1a32(seed)) : Math.random;
  const plan: TurnSpecialMarkers[] = directions.map(() => ({
    volleyCell: null,
    volleyTeamSide: null,
    keeperSaveGoalSide: null,
    keeperStep: null,
    defenderCell: null,
    defenderTeamSide: null,
    defenderStep: null,
    longShotCell: null,
    longShotTeamSide: null,
    actionCell: null,
    actionTeamSide: null,
  }));

  const rightIndices: number[] = [];
  const leftIndices: number[] = [];
  directions.forEach((dir, idx) => {
    if (dir === 'RIGHT') rightIndices.push(idx);
    else leftIndices.push(idx);
  });

  // Home team (LEFT, attacks RIGHT): homeQ.volley turns (1 extraction each)
  const shuffledRightVolley = shuffleInPlace([...rightIndices], rand);
  const homeVolleyPicked = new Set(
    shuffledRightVolley.slice(0, Math.min(homeQ.volley, shuffledRightVolley.length))
  );
  for (const idx of homeVolleyPicked) {
    const cell = VOLLEY_BOOT_CELLS[Math.floor(rand() * VOLLEY_BOOT_CELLS.length)];
    plan[idx].volleyCell = cell;
    plan[idx].volleyTeamSide = 'LEFT';
  }

  // Away team (RIGHT, attacks LEFT): awayQ.volley turns (1 extraction each)
  const shuffledLeftVolley = shuffleInPlace([...leftIndices], rand);
  const awayVolleyPicked = new Set(
    shuffledLeftVolley.slice(0, Math.min(awayQ.volley, shuffledLeftVolley.length))
  );
  for (const idx of awayVolleyPicked) {
    const cell = VOLLEY_BOOT_CELLS[Math.floor(rand() * VOLLEY_BOOT_CELLS.length)];
    plan[idx].volleyCell = -cell;
    plan[idx].volleyTeamSide = 'RIGHT';
  }

  // Portiere Imbattibile: Home defends 'LEFT' goal (when Away attacks LEFT on leftIndices),
  // Away defends 'RIGHT' goal (when Home attacks RIGHT on rightIndices).
  assignKeeperPairWindows(
    plan,
    rightIndices,
    leftIndices,
    Math.min(awayQ.keeper, rightIndices.length),
    Math.min(homeQ.keeper, leftIndices.length),
    rand
  );

  // Difensore Feroce: Home clears on -10..-14 ('LEFT', leftIndices), Away clears on +10..+14 ('RIGHT', rightIndices)
  const defenderLimit = Math.min(DEFENDER_MAX_TURN_WINDOW, directions.length);
  assignDefenderPairWindows(
    plan,
    rightIndices,
    leftIndices,
    Math.min(awayQ.defender, rightIndices.length),
    Math.min(homeQ.defender, leftIndices.length),
    defenderLimit,
    rand
  );

  // Tiro dalla Distanza (Missile on cells 6 & 7): uncapped per team inside first 89 draws (with fallback if > available)
  const longShotLimit = Math.min(LONG_SHOT_MAX_TURN_WINDOW, directions.length);
  const rightLongShotBase = rightIndices.filter((i) => i < longShotLimit);
  const rightLongShotSource =
    rightLongShotBase.length >= homeQ.longShot ? rightLongShotBase : rightIndices;
  const rightLongShotPool = [
    ...shuffleInPlace(
      rightLongShotSource.filter(
        (i) => plan[i].volleyCell === null && plan[i].defenderCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      rightLongShotSource.filter(
        (i) => plan[i].volleyCell !== null || plan[i].defenderCell !== null
      ),
      rand
    ),
  ];
  for (const idx of rightLongShotPool.slice(
    0,
    Math.min(homeQ.longShot, rightLongShotPool.length)
  )) {
    const cell = LONG_SHOT_CELLS[Math.floor(rand() * LONG_SHOT_CELLS.length)];
    plan[idx].longShotCell = cell;
    plan[idx].longShotTeamSide = 'LEFT';
  }

  const leftLongShotBase = leftIndices.filter((i) => i < longShotLimit);
  const leftLongShotSource =
    leftLongShotBase.length >= awayQ.longShot ? leftLongShotBase : leftIndices;
  const leftLongShotPool = [
    ...shuffleInPlace(
      leftLongShotSource.filter(
        (i) => plan[i].volleyCell === null && plan[i].defenderCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      leftLongShotSource.filter(
        (i) => plan[i].volleyCell !== null || plan[i].defenderCell !== null
      ),
      rand
    ),
  ];
  for (const idx of leftLongShotPool.slice(
    0,
    Math.min(awayQ.longShot, leftLongShotPool.length)
  )) {
    const cell = LONG_SHOT_CELLS[Math.floor(rand() * LONG_SHOT_CELLS.length)];
    plan[idx].longShotCell = -cell;
    plan[idx].longShotTeamSide = 'RIGHT';
  }

  // Azione (cells 13 & 14 in each team's own half): Home (-13/-14) on leftIndices, Away (+13/+14) on rightIndices
  const actionLimit = Math.min(ACTION_MAX_TURN_WINDOW, directions.length);
  const leftActionBase = leftIndices.filter((i) => i < actionLimit);
  const leftActionSource =
    leftActionBase.length >= homeQ.action ? leftActionBase : leftIndices;
  const leftActionPool = [
    ...shuffleInPlace(
      leftActionSource.filter(
        (i) =>
          plan[i].volleyCell === null &&
          plan[i].defenderCell === null &&
          plan[i].longShotCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      leftActionSource.filter(
        (i) =>
          plan[i].volleyCell !== null ||
          plan[i].defenderCell !== null ||
          plan[i].longShotCell !== null
      ),
      rand
    ),
  ];
  for (const idx of leftActionPool.slice(
    0,
    Math.min(homeQ.action, leftActionPool.length)
  )) {
    const cell = ACTION_CELLS[Math.floor(rand() * ACTION_CELLS.length)];
    plan[idx].actionCell = -cell;
    plan[idx].actionTeamSide = 'LEFT';
  }

  const rightActionBase = rightIndices.filter((i) => i < actionLimit);
  const rightActionSource =
    rightActionBase.length >= awayQ.action ? rightActionBase : rightIndices;
  const rightActionPool = [
    ...shuffleInPlace(
      rightActionSource.filter(
        (i) =>
          plan[i].volleyCell === null &&
          plan[i].defenderCell === null &&
          plan[i].longShotCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      rightActionSource.filter(
        (i) =>
          plan[i].volleyCell !== null ||
          plan[i].defenderCell !== null ||
          plan[i].longShotCell !== null
      ),
      rand
    ),
  ];
  for (const idx of rightActionPool.slice(
    0,
    Math.min(awayQ.action, rightActionPool.length)
  )) {
    const cell = ACTION_CELLS[Math.floor(rand() * ACTION_CELLS.length)];
    plan[idx].actionCell = cell;
    plan[idx].actionTeamSide = 'RIGHT';
  }

  return plan;
}

export function isValidMatchSpecialPlan(
  value: unknown,
  expectedLength?: number
): value is TurnSpecialMarkers[] {
  if (!Array.isArray(value)) return false;
  if (expectedLength !== undefined && value.length !== expectedLength) return false;
  return value.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const candidate = item as Partial<TurnSpecialMarkers>;
    const validVolleyCell =
      candidate.volleyCell === null ||
      (typeof candidate.volleyCell === 'number' &&
        VOLLEY_BOOT_CELLS.includes(Math.abs(candidate.volleyCell) as 10 | 11 | 12 | 13 | 14));
    const validVolleySide =
      candidate.volleyTeamSide === null ||
      candidate.volleyTeamSide === 'LEFT' ||
      candidate.volleyTeamSide === 'RIGHT';
    const validKeeper =
      candidate.keeperSaveGoalSide === null ||
      candidate.keeperSaveGoalSide === 'LEFT' ||
      candidate.keeperSaveGoalSide === 'RIGHT';
    const validKeeperStep =
      candidate.keeperStep === undefined ||
      candidate.keeperStep === null ||
      candidate.keeperStep === 1 ||
      candidate.keeperStep === 2 ||
      candidate.keeperStep === 3;
    const validDefenderCell =
      candidate.defenderCell === undefined ||
      candidate.defenderCell === null ||
      (typeof candidate.defenderCell === 'number' &&
        VOLLEY_BOOT_CELLS.includes(Math.abs(candidate.defenderCell) as 10 | 11 | 12 | 13 | 14));
    const validDefenderSide =
      candidate.defenderTeamSide === undefined ||
      candidate.defenderTeamSide === null ||
      candidate.defenderTeamSide === 'LEFT' ||
      candidate.defenderTeamSide === 'RIGHT';
    const validDefenderStep =
      candidate.defenderStep === undefined ||
      candidate.defenderStep === null ||
      candidate.defenderStep === 1 ||
      candidate.defenderStep === 2 ||
      candidate.defenderStep === 3;
    const validLongShotCell =
      candidate.longShotCell === undefined ||
      candidate.longShotCell === null ||
      (typeof candidate.longShotCell === 'number' &&
        LONG_SHOT_CELLS.includes(Math.abs(candidate.longShotCell) as 6 | 7));
    const validLongShotSide =
      candidate.longShotTeamSide === undefined ||
      candidate.longShotTeamSide === null ||
      candidate.longShotTeamSide === 'LEFT' ||
      candidate.longShotTeamSide === 'RIGHT';
    const validActionCell =
      candidate.actionCell === undefined ||
      candidate.actionCell === null ||
      (typeof candidate.actionCell === 'number' &&
        ACTION_CELLS.includes(Math.abs(candidate.actionCell) as 13 | 14));
    const validActionSide =
      candidate.actionTeamSide === undefined ||
      candidate.actionTeamSide === null ||
      candidate.actionTeamSide === 'LEFT' ||
      candidate.actionTeamSide === 'RIGHT';
    return (
      validVolleyCell &&
      validVolleySide &&
      validKeeper &&
      validKeeperStep &&
      validDefenderCell &&
      validDefenderSide &&
      validDefenderStep &&
      validLongShotCell &&
      validLongShotSide &&
      validActionCell &&
      validActionSide
    );
  });
}

export function hasDefenderMarkersInPlan(
  plan: TurnSpecialMarkers[] | null | undefined
): boolean {
  if (!plan || plan.length === 0) return false;
  return plan.some(
    (m) => m.defenderTeamSide === 'LEFT' || m.defenderTeamSide === 'RIGHT'
  );
}

export function hasLongShotMarkersInPlan(
  plan: TurnSpecialMarkers[] | null | undefined
): boolean {
  if (!plan || plan.length === 0) return false;
  return plan.some(
    (m) => m.longShotTeamSide === 'LEFT' || m.longShotTeamSide === 'RIGHT'
  );
}

export function hasActionMarkersInPlan(
  plan: TurnSpecialMarkers[] | null | undefined
): boolean {
  if (!plan || plan.length === 0) return false;
  return plan.some(
    (m) => m.actionTeamSide === 'LEFT' || m.actionTeamSide === 'RIGHT'
  );
}

/**
 * Checks whether all remaining Portiere Imbattibile and Difensore Feroce windows from
 * `fromTurnIndex` onward carry full 3-consecutive-turn metadata (`step === 1 | 2 | 3`).
 */
export function hasThreeTurnKeeperDefenderPlan(
  plan: TurnSpecialMarkers[] | null | undefined,
  fromTurnIndex = 0
): boolean {
  if (!plan || plan.length === 0) return false;
  const start = Math.max(0, fromTurnIndex);
  for (let i = start; i < plan.length; i++) {
    const m = plan[i];
    if (!m) return false;
    if (
      m.keeperSaveGoalSide !== null &&
      m.keeperStep !== 1 &&
      m.keeperStep !== 2 &&
      m.keeperStep !== 3
    ) {
      return false;
    }
    if (
      m.keeperStep === 1 &&
      ((i + 1 < plan.length && plan[i + 1].keeperSaveGoalSide === null) ||
        (i + 2 < plan.length &&
          plan[i + 1]?.keeperSaveGoalSide === m.keeperSaveGoalSide &&
          plan[i + 1]?.keeperStep === 2 &&
          plan[i + 2].keeperSaveGoalSide === null))
    ) {
      return false;
    }
    if (
      i === start &&
      m.keeperStep === 2 &&
      i + 1 < plan.length &&
      plan[i + 1].keeperSaveGoalSide === null
    ) {
      return false;
    }
    if (
      (m.defenderTeamSide === 'LEFT' || m.defenderTeamSide === 'RIGHT') &&
      m.defenderStep !== 1 &&
      m.defenderStep !== 2 &&
      m.defenderStep !== 3
    ) {
      return false;
    }
    if (
      m.defenderStep === 1 &&
      ((i + 1 < plan.length && plan[i + 1].defenderCell === null) ||
        (i + 2 < plan.length &&
          plan[i + 1]?.defenderTeamSide === m.defenderTeamSide &&
          plan[i + 1]?.defenderStep === 2 &&
          plan[i + 2].defenderCell === null))
    ) {
      return false;
    }
    if (
      i === start &&
      m.defenderStep === 2 &&
      i + 1 < plan.length &&
      plan[i + 1].defenderCell === null
    ) {
      return false;
    }
  }
  return true;
}

export const hasTwoTurnKeeperDefenderPlan = hasThreeTurnKeeperDefenderPlan;

/**
 * Checks whether a full 90-turn plan includes the expected number of Difensore Feroce
 * appearances per team (`DEFENDER_CLEARANCES_PER_TEAM` = 5 per team).
 */
export function hasExpectedDefenderQuotaInPlan(
  plan: TurnSpecialMarkers[] | null | undefined
): boolean {
  if (!plan || plan.length === 0) return false;
  let rightCount = 0;
  let leftCount = 0;
  for (const m of plan) {
    if (!m) continue;
    if (m.defenderTeamSide === 'RIGHT' && m.defenderStep !== 2 && m.defenderStep !== 3) {
      rightCount += 1;
    }
    if (m.defenderTeamSide === 'LEFT' && m.defenderStep !== 2 && m.defenderStep !== 3) {
      leftCount += 1;
    }
  }
  return (
    rightCount >= DEFENDER_CLEARANCES_PER_TEAM &&
    leftCount >= DEFENDER_CLEARANCES_PER_TEAM
  );
}

/**
 * Checks whether an existing match plan already matches `quotas` from `fromTurnIndex`
 * onward (including 3-turn keeper/defender integrity), without re-rolling valid plans.
 */
export function doesSpecialPlanMatchQuotas(
  plan: TurnSpecialMarkers[] | null | undefined,
  quotas: MatchAbilityQuotas,
  directions: FieldDirection[],
  fromTurnIndex = 0
): boolean {
  if (!plan || plan.length === 0 || plan.length !== directions.length) return false;
  if (!hasThreeTurnKeeperDefenderPlan(plan, fromTurnIndex)) return false;

  const homeQ = normalizeTeamAbilityCounts(quotas.home);
  const awayQ = normalizeTeamAbilityCounts(quotas.away);
  const safeFrom = Math.max(0, Math.min(fromTurnIndex, directions.length));

  let usedBefore = {
    homeVolley: 0,
    awayVolley: 0,
    homeKeeper: 0,
    awayKeeper: 0,
    homeDefender: 0,
    awayDefender: 0,
    homeLongShot: 0,
    awayLongShot: 0,
    homeAction: 0,
    awayAction: 0,
  };

  let remActual = {
    homeVolley: 0,
    awayVolley: 0,
    homeKeeper: 0,
    awayKeeper: 0,
    homeDefender: 0,
    awayDefender: 0,
    homeLongShot: 0,
    awayLongShot: 0,
    homeAction: 0,
    awayAction: 0,
  };

  let remRightDirs = 0;
  let remLeftDirs = 0;
  let freeKeeperRightDirs = 0;
  let freeKeeperLeftDirs = 0;
  let freeDefenderRightDirs = 0;
  let freeDefenderLeftDirs = 0;

  for (let i = 0; i < plan.length; i++) {
    const m = plan[i];
    if (!m) return false;
    const target = i < safeFrom ? usedBefore : remActual;
    if (m.volleyTeamSide === 'LEFT') target.homeVolley += 1;
    if (m.volleyTeamSide === 'RIGHT') target.awayVolley += 1;
    if (m.keeperSaveGoalSide === 'LEFT' && m.keeperStep !== 2 && m.keeperStep !== 3) {
      target.homeKeeper += 1;
    }
    if (m.keeperSaveGoalSide === 'RIGHT' && m.keeperStep !== 2 && m.keeperStep !== 3) {
      target.awayKeeper += 1;
    }
    if (m.defenderTeamSide === 'LEFT' && m.defenderStep !== 2 && m.defenderStep !== 3) {
      target.homeDefender += 1;
    }
    if (m.defenderTeamSide === 'RIGHT' && m.defenderStep !== 2 && m.defenderStep !== 3) {
      target.awayDefender += 1;
    }
    if (m.longShotTeamSide === 'LEFT') target.homeLongShot += 1;
    if (m.longShotTeamSide === 'RIGHT') target.awayLongShot += 1;
    if (m.actionTeamSide === 'LEFT') target.homeAction += 1;
    if (m.actionTeamSide === 'RIGHT') target.awayAction += 1;

    if (i >= safeFrom) {
      if (
        m.actionTeamSide === 'LEFT' &&
        (m.actionCell === null || m.actionCell === undefined || m.actionCell >= 0)
      ) {
        return false;
      }
      if (
        m.actionTeamSide === 'RIGHT' &&
        (m.actionCell === null || m.actionCell === undefined || m.actionCell <= 0)
      ) {
        return false;
      }
      if (directions[i] === 'RIGHT') {
        remRightDirs += 1;
        if (m.keeperSaveGoalSide === null) freeKeeperRightDirs += 1;
        if (m.defenderCell === null) freeDefenderRightDirs += 1;
      } else {
        remLeftDirs += 1;
        if (m.keeperSaveGoalSide === null) freeKeeperLeftDirs += 1;
        if (m.defenderCell === null) freeDefenderLeftDirs += 1;
      }
    }
  }

  const checkSingle = (quota: number, used: number, remActualCount: number, remCap: number) => {
    const expected = Math.min(Math.max(0, quota - used), remCap);
    return remActualCount === expected;
  };

  if (!checkSingle(homeQ.volley, usedBefore.homeVolley, remActual.homeVolley, remRightDirs)) return false;
  if (!checkSingle(awayQ.volley, usedBefore.awayVolley, remActual.awayVolley, remLeftDirs)) return false;
  if (!checkSingle(homeQ.longShot, usedBefore.homeLongShot, remActual.homeLongShot, remRightDirs)) return false;
  if (!checkSingle(awayQ.longShot, usedBefore.awayLongShot, remActual.awayLongShot, remLeftDirs)) return false;
  if (!checkSingle(homeQ.action, usedBefore.homeAction, remActual.homeAction, remLeftDirs)) return false;
  if (!checkSingle(awayQ.action, usedBefore.awayAction, remActual.awayAction, remRightDirs)) return false;

  const checkWindowed = (
    quota: number,
    used: number,
    remActualCount: number,
    freeDirs: number
  ) => {
    const needed = Math.max(0, quota - used);
    if (needed === 0) return remActualCount === 0;
    if (remActualCount > needed) return false;
    if (remActualCount < needed && freeDirs > 0) return false;
    return true;
  };

  if (!checkWindowed(homeQ.keeper, usedBefore.homeKeeper, remActual.homeKeeper, freeKeeperLeftDirs)) return false;
  if (!checkWindowed(awayQ.keeper, usedBefore.awayKeeper, remActual.awayKeeper, freeKeeperRightDirs)) return false;
  if (!checkWindowed(homeQ.defender, usedBefore.homeDefender, remActual.homeDefender, freeDefenderLeftDirs)) return false;
  if (!checkWindowed(awayQ.defender, usedBefore.awayDefender, remActual.awayDefender, freeDefenderRightDirs)) return false;

  return true;
}

/**
 * Preserves already-played turns [0..playedCount-1] (carrying over any open 3-turn window
 * into its remaining step 2 / step 3 extractions from playedCount) and fills/reconciles
 * remaining uncapped ability quotas across [playedCount..end].
 */
export function reconcileMatchSpecialPlan(
  existingPlan: TurnSpecialMarkers[] | null | undefined,
  directions: FieldDirection[],
  playedCount: number,
  seed?: string,
  quotas: MatchAbilityQuotas = DEFAULT_MATCH_ABILITY_QUOTAS
): TurnSpecialMarkers[] {
  const safePlayed = Math.max(0, Math.min(playedCount, directions.length));
  if (!existingPlan || existingPlan.length === 0) {
    return createMatchSpecialPlan(directions, seed, quotas);
  }

  const homeQ = normalizeTeamAbilityCounts(quotas.home);
  const awayQ = normalizeTeamAbilityCounts(quotas.away);

  const rand = seed ? mulberry32(fnv1a32(seed)) : Math.random;
  const result: TurnSpecialMarkers[] = directions.map((_, idx) => {
    if (idx < safePlayed && existingPlan[idx]) {
      return {
        volleyCell: existingPlan[idx].volleyCell ?? null,
        volleyTeamSide: existingPlan[idx].volleyTeamSide ?? null,
        keeperSaveGoalSide: existingPlan[idx].keeperSaveGoalSide ?? null,
        keeperStep: existingPlan[idx].keeperStep ?? null,
        defenderCell: existingPlan[idx].defenderCell ?? null,
        defenderTeamSide: existingPlan[idx].defenderTeamSide ?? null,
        defenderStep: existingPlan[idx].defenderStep ?? null,
        longShotCell: existingPlan[idx].longShotCell ?? null,
        longShotTeamSide: existingPlan[idx].longShotTeamSide ?? null,
        actionCell: existingPlan[idx].actionCell ?? null,
        actionTeamSide: existingPlan[idx].actionTeamSide ?? null,
      };
    }
    return {
      volleyCell: null,
      volleyTeamSide: null,
      keeperSaveGoalSide: null,
      keeperStep: null,
      defenderCell: null,
      defenderTeamSide: null,
      defenderStep: null,
      longShotCell: null,
      longShotTeamSide: null,
      actionCell: null,
      actionTeamSide: null,
    };
  });

  // Carry over any open step-1 or step-2 Portiere Imbattibile or Difensore Feroce window at safePlayed - 1
  if (safePlayed > 0 && safePlayed < directions.length) {
    const prev = result[safePlayed - 1];
    if (prev.keeperStep === 1 && prev.keeperSaveGoalSide) {
      result[safePlayed].keeperSaveGoalSide = prev.keeperSaveGoalSide;
      result[safePlayed].keeperStep = 2;
      if (safePlayed + 1 < directions.length) {
        result[safePlayed + 1].keeperSaveGoalSide = prev.keeperSaveGoalSide;
        result[safePlayed + 1].keeperStep = 3;
      }
    } else if (prev.keeperStep === 2 && prev.keeperSaveGoalSide) {
      result[safePlayed].keeperSaveGoalSide = prev.keeperSaveGoalSide;
      result[safePlayed].keeperStep = 3;
    }

    if (
      prev.defenderStep === 1 &&
      prev.defenderCell !== null &&
      prev.defenderCell !== undefined &&
      prev.defenderTeamSide
    ) {
      result[safePlayed].defenderCell = prev.defenderCell;
      result[safePlayed].defenderTeamSide = prev.defenderTeamSide;
      result[safePlayed].defenderStep = 2;
      if (safePlayed + 1 < directions.length) {
        result[safePlayed + 1].defenderCell = prev.defenderCell;
        result[safePlayed + 1].defenderTeamSide = prev.defenderTeamSide;
        result[safePlayed + 1].defenderStep = 3;
      }
    } else if (
      prev.defenderStep === 2 &&
      prev.defenderCell !== null &&
      prev.defenderCell !== undefined &&
      prev.defenderTeamSide
    ) {
      result[safePlayed].defenderCell = prev.defenderCell;
      result[safePlayed].defenderTeamSide = prev.defenderTeamSide;
      result[safePlayed].defenderStep = 3;
    }
  }

  let usedHomeVolley = 0;
  let usedAwayVolley = 0;
  let usedRightKeeper = 0;
  let usedLeftKeeper = 0;
  let usedRightDefender = 0;
  let usedLeftDefender = 0;
  let usedHomeLongShot = 0;
  let usedAwayLongShot = 0;
  let usedHomeAction = 0;
  let usedAwayAction = 0;

  for (let i = 0; i < safePlayed; i++) {
    const m = result[i];
    if (m.volleyTeamSide === 'LEFT') usedHomeVolley += 1;
    if (m.volleyTeamSide === 'RIGHT') usedAwayVolley += 1;
    if (m.keeperSaveGoalSide === 'RIGHT' && m.keeperStep !== 2 && m.keeperStep !== 3) {
      usedRightKeeper += 1;
    }
    if (m.keeperSaveGoalSide === 'LEFT' && m.keeperStep !== 2 && m.keeperStep !== 3) {
      usedLeftKeeper += 1;
    }
    if (m.defenderTeamSide === 'RIGHT' && m.defenderStep !== 2 && m.defenderStep !== 3) {
      usedRightDefender += 1;
    }
    if (m.defenderTeamSide === 'LEFT' && m.defenderStep !== 2 && m.defenderStep !== 3) {
      usedLeftDefender += 1;
    }
    if (m.longShotTeamSide === 'LEFT') usedHomeLongShot += 1;
    if (m.longShotTeamSide === 'RIGHT') usedAwayLongShot += 1;
    if (m.actionTeamSide === 'LEFT') usedHomeAction += 1;
    if (m.actionTeamSide === 'RIGHT') usedAwayAction += 1;
  }

  const remRightIndices: number[] = [];
  const remLeftIndices: number[] = [];
  for (let i = safePlayed; i < directions.length; i++) {
    if (directions[i] === 'RIGHT') remRightIndices.push(i);
    else remLeftIndices.push(i);
  }

  const needHomeVolley = Math.max(0, homeQ.volley - usedHomeVolley);
  const needAwayVolley = Math.max(0, awayQ.volley - usedAwayVolley);
  const needRightKeeper = Math.max(0, awayQ.keeper - usedRightKeeper);
  const needLeftKeeper = Math.max(0, homeQ.keeper - usedLeftKeeper);
  const needRightDefender = Math.max(0, awayQ.defender - usedRightDefender);
  const needLeftDefender = Math.max(0, homeQ.defender - usedLeftDefender);
  const needHomeLongShot = Math.max(0, homeQ.longShot - usedHomeLongShot);
  const needAwayLongShot = Math.max(0, awayQ.longShot - usedAwayLongShot);
  const needHomeAction = Math.max(0, homeQ.action - usedHomeAction);
  const needAwayAction = Math.max(0, awayQ.action - usedAwayAction);

  const pickedHomeVolley = new Set(
    shuffleInPlace([...remRightIndices], rand).slice(0, needHomeVolley)
  );
  for (const idx of pickedHomeVolley) {
    const cell = VOLLEY_BOOT_CELLS[Math.floor(rand() * VOLLEY_BOOT_CELLS.length)];
    result[idx].volleyCell = cell;
    result[idx].volleyTeamSide = 'LEFT';
  }

  const pickedAwayVolley = new Set(
    shuffleInPlace([...remLeftIndices], rand).slice(0, needAwayVolley)
  );
  for (const idx of pickedAwayVolley) {
    const cell = VOLLEY_BOOT_CELLS[Math.floor(rand() * VOLLEY_BOOT_CELLS.length)];
    result[idx].volleyCell = -cell;
    result[idx].volleyTeamSide = 'RIGHT';
  }

  assignKeeperPairWindows(
    result,
    remRightIndices,
    remLeftIndices,
    needRightKeeper,
    needLeftKeeper,
    rand
  );

  const defenderLimit = Math.min(DEFENDER_MAX_TURN_WINDOW, directions.length);
  assignDefenderPairWindows(
    result,
    remRightIndices,
    remLeftIndices,
    needRightDefender,
    needLeftDefender,
    defenderLimit,
    rand
  );

  const longShotLimit = Math.min(LONG_SHOT_MAX_TURN_WINDOW, directions.length);
  const remRightLongShotBase = remRightIndices.filter((i) => i < longShotLimit);
  const rightLongShotFallback =
    remRightLongShotBase.length >= needHomeLongShot
      ? remRightLongShotBase
      : remRightIndices;
  const rightLongShotPool = [
    ...shuffleInPlace(
      rightLongShotFallback.filter(
        (i) => result[i].volleyCell === null && result[i].defenderCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      rightLongShotFallback.filter(
        (i) => result[i].volleyCell !== null || result[i].defenderCell !== null
      ),
      rand
    ),
  ];
  for (const idx of rightLongShotPool.slice(0, needHomeLongShot)) {
    const cell = LONG_SHOT_CELLS[Math.floor(rand() * LONG_SHOT_CELLS.length)];
    result[idx].longShotCell = cell;
    result[idx].longShotTeamSide = 'LEFT';
  }

  const remLeftLongShotBase = remLeftIndices.filter((i) => i < longShotLimit);
  const leftLongShotFallback =
    remLeftLongShotBase.length >= needAwayLongShot
      ? remLeftLongShotBase
      : remLeftIndices;
  const leftLongShotPool = [
    ...shuffleInPlace(
      leftLongShotFallback.filter(
        (i) => result[i].volleyCell === null && result[i].defenderCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      leftLongShotFallback.filter(
        (i) => result[i].volleyCell !== null || result[i].defenderCell !== null
      ),
      rand
    ),
  ];
  for (const idx of leftLongShotPool.slice(0, needAwayLongShot)) {
    const cell = LONG_SHOT_CELLS[Math.floor(rand() * LONG_SHOT_CELLS.length)];
    result[idx].longShotCell = -cell;
    result[idx].longShotTeamSide = 'RIGHT';
  }

  const actionLimit = Math.min(ACTION_MAX_TURN_WINDOW, directions.length);
  const remLeftActionBase = remLeftIndices.filter((i) => i < actionLimit);
  const leftActionFallback =
    remLeftActionBase.length >= needHomeAction ? remLeftActionBase : remLeftIndices;
  const leftActionPool = [
    ...shuffleInPlace(
      leftActionFallback.filter(
        (i) =>
          result[i].volleyCell === null &&
          result[i].defenderCell === null &&
          result[i].longShotCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      leftActionFallback.filter(
        (i) =>
          result[i].volleyCell !== null ||
          result[i].defenderCell !== null ||
          result[i].longShotCell !== null
      ),
      rand
    ),
  ];
  for (const idx of leftActionPool.slice(0, needHomeAction)) {
    const cell = ACTION_CELLS[Math.floor(rand() * ACTION_CELLS.length)];
    result[idx].actionCell = -cell;
    result[idx].actionTeamSide = 'LEFT';
  }

  const remRightActionBase = remRightIndices.filter((i) => i < actionLimit);
  const rightActionFallback =
    remRightActionBase.length >= needAwayAction ? remRightActionBase : remRightIndices;
  const rightActionPool = [
    ...shuffleInPlace(
      rightActionFallback.filter(
        (i) =>
          result[i].volleyCell === null &&
          result[i].defenderCell === null &&
          result[i].longShotCell === null
      ),
      rand
    ),
    ...shuffleInPlace(
      rightActionFallback.filter(
        (i) =>
          result[i].volleyCell !== null ||
          result[i].defenderCell !== null ||
          result[i].longShotCell !== null
      ),
      rand
    ),
  ];
  for (const idx of rightActionPool.slice(0, needAwayAction)) {
    const cell = ACTION_CELLS[Math.floor(rand() * ACTION_CELLS.length)];
    result[idx].actionCell = cell;
    result[idx].actionTeamSide = 'RIGHT';
  }

  return result;
}

export function getRemainingSpecialCounts(
  plan: TurnSpecialMarkers[] | null | undefined,
  fromTurnIndex: number
): {
  homeVolleyRemaining: number;
  awayVolleyRemaining: number;
  homeKeeperRemaining: number;
  awayKeeperRemaining: number;
  homeDefenderRemaining: number;
  awayDefenderRemaining: number;
  homeLongShotRemaining: number;
  awayLongShotRemaining: number;
  homeActionRemaining: number;
  awayActionRemaining: number;
} {
  let homeVolleyRemaining = 0;
  let awayVolleyRemaining = 0;
  let homeKeeperRemaining = 0;
  let awayKeeperRemaining = 0;
  let homeDefenderRemaining = 0;
  let awayDefenderRemaining = 0;
  let homeLongShotRemaining = 0;
  let awayLongShotRemaining = 0;
  let homeActionRemaining = 0;
  let awayActionRemaining = 0;
  if (!plan) {
    return {
      homeVolleyRemaining,
      awayVolleyRemaining,
      homeKeeperRemaining,
      awayKeeperRemaining,
      homeDefenderRemaining,
      awayDefenderRemaining,
      homeLongShotRemaining,
      awayLongShotRemaining,
      homeActionRemaining,
      awayActionRemaining,
    };
  }
  const start = Math.max(0, fromTurnIndex);
  for (let i = start; i < plan.length; i++) {
    const m = plan[i];
    if (!m) continue;
    if (m.volleyTeamSide === 'LEFT') homeVolleyRemaining += 1;
    if (m.volleyTeamSide === 'RIGHT') awayVolleyRemaining += 1;
    if (
      m.keeperSaveGoalSide === 'LEFT' &&
      ((m.keeperStep !== 2 && m.keeperStep !== 3) || i === start)
    ) {
      homeKeeperRemaining += 1;
    }
    if (
      m.keeperSaveGoalSide === 'RIGHT' &&
      ((m.keeperStep !== 2 && m.keeperStep !== 3) || i === start)
    ) {
      awayKeeperRemaining += 1;
    }
    if (
      m.defenderTeamSide === 'LEFT' &&
      ((m.defenderStep !== 2 && m.defenderStep !== 3) || i === start)
    ) {
      homeDefenderRemaining += 1;
    }
    if (
      m.defenderTeamSide === 'RIGHT' &&
      ((m.defenderStep !== 2 && m.defenderStep !== 3) || i === start)
    ) {
      awayDefenderRemaining += 1;
    }
    if (m.longShotTeamSide === 'LEFT') homeLongShotRemaining += 1;
    if (m.longShotTeamSide === 'RIGHT') awayLongShotRemaining += 1;
    if (m.actionTeamSide === 'LEFT') homeActionRemaining += 1;
    if (m.actionTeamSide === 'RIGHT') awayActionRemaining += 1;
  }
  return {
    homeVolleyRemaining,
    awayVolleyRemaining,
    homeKeeperRemaining,
    awayKeeperRemaining,
    homeDefenderRemaining,
    awayDefenderRemaining,
    homeLongShotRemaining,
    awayLongShotRemaining,
    homeActionRemaining,
    awayActionRemaining,
  };
}

/**
 * Resolves a single ball movement turn including:
 * 1) Tiro al Volo (football boot on cell 10..14): if ball lands on that cell with value > 0,
 *    the exact drawn value is automatically repeated (doubled) without drawing from the Numeratore.
 * 2) Tiro dalla Distanza (missile on cell 6 or 7): if ball stops on that active cell,
 *    triggers an immediate automatic follow-up extraction in favor of the same team skipping turn order.
 * 3) Difensore Feroce (dog head on cell 10..14): if the ball stops on that active cell,
 *    it is cleared all the way back to the exact same cell number in the opposite half (-defenderCell).
 * 4) Portiere Imbattibile (goalkeeper glove): if active on the target goal line for this shot,
 *    even a shot reaching or crossing the goal line is saved and rebounded backwards by the remaining steps
 *    beyond the goal threshold (reflected back onto the field).
 * 5) Azione (cells 13 or 14 in each team's own half): if the ball stops on that active cell (and we are not
 *    already inside an action), possession passes to that half's team for 3 consecutive extractions toward
 *    the opponent's goal unless interrupted by Difensore Feroce, Tiro dalla Distanza, Portiere Imbattibile, or Goal.
 */
export function resolveMatchMovePhysics(params: {
  startPos: number;
  drawnValue: number;
  direction: FieldDirection;
  leftDefLimit: number;
  rightDefLimit: number;
  markers?: TurnSpecialMarkers | null;
  suppressActionTrigger?: boolean;
}): MatchPhysicsResolution {
  const {
    startPos,
    drawnValue,
    direction,
    leftDefLimit,
    rightDefLimit,
    markers,
    suppressActionTrigger = false,
  } = params;
  const rightThreshold = rightDefLimit + 1;
  const leftThreshold = leftDefLimit + 1;
  const unit = direction === 'RIGHT' ? 1 : -1;

  const firstStepTarget = startPos + unit * drawnValue;
  const volleyMatches =
    drawnValue > 0 &&
    markers?.volleyCell !== null &&
    markers?.volleyCell !== undefined &&
    firstStepTarget === markers.volleyCell;

  const effectiveValue = volleyMatches ? drawnValue * 2 : drawnValue;
  const rawTarget = startPos + unit * effectiveValue;

  if (
    markers?.defenderCell !== null &&
    markers?.defenderCell !== undefined &&
    rawTarget === markers.defenderCell
  ) {
    const clearedPos = Math.max(
      -leftDefLimit,
      Math.min(rightDefLimit, -markers.defenderCell)
    );
    return {
      startPos,
      drawnValue,
      effectiveValue,
      firstStepTarget,
      rawTarget,
      visualTarget: clearedPos,
      nextCursorPos: clearedPos,
      goalBy: null,
      volleyTriggered: volleyMatches,
      volleyCellHit: volleyMatches ? (markers?.volleyCell ?? null) : null,
      keeperSaved: false,
      savedAtGoalSide: null,
      defenderCleared: true,
      defenderCellHit: markers.defenderCell,
      longShotTriggered: false,
      longShotCellHit: null,
      actionTriggered: false,
      actionCellHit: null,
      actionDirection: null,
    };
  }

  if (direction === 'RIGHT' && rawTarget >= rightThreshold) {
    if (markers?.keeperSaveGoalSide === 'RIGHT') {
      const overshoot = rawTarget - rightThreshold;
      const reboundPos = Math.max(-leftDefLimit, Math.min(rightDefLimit, rightDefLimit - overshoot));
      return {
        startPos,
        drawnValue,
        effectiveValue,
        firstStepTarget,
        rawTarget,
        visualTarget: reboundPos,
        nextCursorPos: reboundPos,
        goalBy: null,
        volleyTriggered: volleyMatches,
        volleyCellHit: volleyMatches ? (markers?.volleyCell ?? null) : null,
        keeperSaved: true,
        savedAtGoalSide: 'RIGHT',
        defenderCleared: false,
        defenderCellHit: null,
        longShotTriggered: false,
        longShotCellHit: null,
        actionTriggered: false,
        actionCellHit: null,
        actionDirection: null,
      };
    }

    const visualGoalPos = Math.min(rightThreshold, rawTarget);
    return {
      startPos,
      drawnValue,
      effectiveValue,
      firstStepTarget,
      rawTarget,
      visualTarget: visualGoalPos,
      nextCursorPos: 0,
      goalBy: 'LEFT',
      volleyTriggered: volleyMatches,
      volleyCellHit: volleyMatches ? (markers?.volleyCell ?? null) : null,
      keeperSaved: false,
      savedAtGoalSide: null,
      defenderCleared: false,
      defenderCellHit: null,
      longShotTriggered: false,
      longShotCellHit: null,
      actionTriggered: false,
      actionCellHit: null,
      actionDirection: null,
    };
  }

  if (direction === 'LEFT' && rawTarget <= -leftThreshold) {
    if (markers?.keeperSaveGoalSide === 'LEFT') {
      const overshoot = -leftThreshold - rawTarget; // >= 0
      const reboundPos = Math.min(rightDefLimit, Math.max(-leftDefLimit, -leftDefLimit + overshoot));
      return {
        startPos,
        drawnValue,
        effectiveValue,
        firstStepTarget,
        rawTarget,
        visualTarget: reboundPos,
        nextCursorPos: reboundPos,
        goalBy: null,
        volleyTriggered: volleyMatches,
        volleyCellHit: volleyMatches ? (markers?.volleyCell ?? null) : null,
        keeperSaved: true,
        savedAtGoalSide: 'LEFT',
        defenderCleared: false,
        defenderCellHit: null,
        longShotTriggered: false,
        longShotCellHit: null,
        actionTriggered: false,
        actionCellHit: null,
        actionDirection: null,
      };
    }

    const visualGoalPos = Math.max(-leftThreshold, rawTarget);
    return {
      startPos,
      drawnValue,
      effectiveValue,
      firstStepTarget,
      rawTarget,
      visualTarget: visualGoalPos,
      nextCursorPos: 0,
      goalBy: 'RIGHT',
      volleyTriggered: volleyMatches,
      volleyCellHit: volleyMatches ? (markers?.volleyCell ?? null) : null,
      keeperSaved: false,
      savedAtGoalSide: null,
      defenderCleared: false,
      defenderCellHit: null,
      longShotTriggered: false,
      longShotCellHit: null,
      actionTriggered: false,
      actionCellHit: null,
      actionDirection: null,
    };
  }

  const longShotMatches =
    markers?.longShotCell !== null &&
    markers?.longShotCell !== undefined &&
    rawTarget === markers.longShotCell;

  const actionMatches =
    !suppressActionTrigger &&
    !longShotMatches &&
    markers?.actionCell !== null &&
    markers?.actionCell !== undefined &&
    rawTarget === markers.actionCell;

  const resolvedActionOwner: 'LEFT' | 'RIGHT' | null = actionMatches
    ? markers?.actionTeamSide ?? (markers!.actionCell! < 0 ? 'LEFT' : 'RIGHT')
    : null;
  const resolvedActionDirection: FieldDirection | null =
    resolvedActionOwner === 'LEFT'
      ? 'RIGHT'
      : resolvedActionOwner === 'RIGHT'
      ? 'LEFT'
      : null;

  return {
    startPos,
    drawnValue,
    effectiveValue,
    firstStepTarget,
    rawTarget,
    visualTarget: rawTarget,
    nextCursorPos: rawTarget,
    goalBy: null,
    volleyTriggered: volleyMatches,
    volleyCellHit: volleyMatches ? (markers?.volleyCell ?? null) : null,
    keeperSaved: false,
    savedAtGoalSide: null,
    defenderCleared: false,
    defenderCellHit: null,
    longShotTriggered: longShotMatches,
    longShotCellHit: longShotMatches ? (markers?.longShotCell ?? null) : null,
    actionTriggered: actionMatches,
    actionCellHit: actionMatches ? (markers?.actionCell ?? null) : null,
    actionDirection: resolvedActionDirection,
  };
}

/**
 * Prepares the markers for the automatic follow-up shot triggered by Tiro dalla Distanza:
 * - Suppresses chaining another Missile or starting Azione on the immediate follow-up turn.
 * - Preserves Portiere Imbattibile if it was active at the exact moment of the Missile trigger.
 */
export function getLongShotFollowUpMarkers(
  triggeredMarkers: TurnSpecialMarkers | null | undefined,
  nextTurnMarkers: TurnSpecialMarkers | null | undefined
): TurnSpecialMarkers {
  const inheritedKeeper =
    triggeredMarkers?.keeperSaveGoalSide ??
    nextTurnMarkers?.keeperSaveGoalSide ??
    null;
  const inheritedKeeperStep = nextTurnMarkers?.keeperSaveGoalSide
    ? nextTurnMarkers.keeperStep ?? null
    : triggeredMarkers?.keeperSaveGoalSide
    ? triggeredMarkers.keeperStep ?? 3
    : null;
  return {
    volleyCell: nextTurnMarkers?.volleyCell ?? null,
    volleyTeamSide: nextTurnMarkers?.volleyTeamSide ?? null,
    keeperSaveGoalSide: inheritedKeeper,
    keeperStep: inheritedKeeperStep,
    defenderCell: nextTurnMarkers?.defenderCell ?? null,
    defenderTeamSide: nextTurnMarkers?.defenderTeamSide ?? null,
    defenderStep: nextTurnMarkers?.defenderStep ?? null,
    longShotCell: null,
    longShotTeamSide: null,
    actionCell: null,
    actionTeamSide: null,
  };
}

/**
 * Replays a completed prefix of drawnTileIds deterministically for online 1v1 Cup matches
 * so both players reconstruct identical special markers, turn directions, Azione passes, and
 * follow-up shots without syncing extra arrays to Firestore.
 */
export function replayOnlineCupSpecials(params: {
  matchId: string;
  drawnTileIds: number[];
  getTileValue: (tileId: number) => number;
  leftDefLimit: number;
  rightDefLimit: number;
  totalTiles?: number;
  quotas?: MatchAbilityQuotas;
}): {
  directions: FieldDirection[];
  specialPlan: TurnSpecialMarkers[];
  cursorPos: number;
  nextDirection: FieldDirection;
  lastPhysics: MatchPhysicsResolution | null;
  prevPhysics: MatchPhysicsResolution | null;
  actionPassesLeft: number;
  lastActionInterrupted: boolean;
  timeline: MatchLogEntry[];
} {
  const {
    matchId,
    drawnTileIds,
    getTileValue,
    leftDefLimit,
    rightDefLimit,
    totalTiles = 90,
    quotas = ZERO_MATCH_ABILITY_QUOTAS,
  } = params;

  const directions = createDefaultAlternatingDirections(totalTiles);
  let specialPlan = createMatchSpecialPlan(directions, matchId, quotas);
  let cursor = 0;
  let lastPhysics: MatchPhysicsResolution | null = null;
  let prevPhysics: MatchPhysicsResolution | null = null;
  let actionPassesLeft = 0;
  let lastActionInterrupted = false;
  const timeline: MatchLogEntry[] = [];

  for (let i = 0; i < drawnTileIds.length; i++) {
    const startPos = cursor;
    const dir = directions[i] ?? 'RIGHT';
    const oppositeDir: FieldDirection = dir === 'RIGHT' ? 'LEFT' : 'RIGHT';
    const markers = specialPlan[i] ?? null;
    const val = getTileValue(drawnTileIds[i]);
    const isInsideAction = actionPassesLeft > 0;
    lastActionInterrupted = false;
    const physics = resolveMatchMovePhysics({
      startPos,
      drawnValue: val,
      direction: dir,
      leftDefLimit,
      rightDefLimit,
      markers,
      suppressActionTrigger: isInsideAction,
    });
    prevPhysics = lastPhysics;
    lastPhysics = physics;
    cursor = physics.nextCursorPos;

    let actionInterruptedNow = false;
    if (isInsideAction) {
      const interrupted =
        physics.defenderCleared ||
        physics.keeperSaved ||
        physics.longShotTriggered ||
        physics.goalBy !== null;
      if (interrupted) {
        actionPassesLeft = 0;
        lastActionInterrupted = true;
        actionInterruptedNow = true;
        if (physics.longShotTriggered && i + 1 < totalTiles) {
          directions[i + 1] = dir;
          for (let j = i + 2; j < totalTiles; j++) {
            directions[j] = (j - (i + 2)) % 2 === 0 ? oppositeDir : dir;
          }
          specialPlan = reconcileMatchSpecialPlan(
            specialPlan,
            directions,
            i + 1,
            `${matchId}:ls:${i + 1}`,
            quotas
          );
          specialPlan[i + 1] = getLongShotFollowUpMarkers(markers, specialPlan[i + 1]);
        } else if (i + 1 < totalTiles) {
          for (let j = i + 1; j < totalTiles; j++) {
            directions[j] = (j - (i + 1)) % 2 === 0 ? oppositeDir : dir;
          }
          specialPlan = reconcileMatchSpecialPlan(
            specialPlan,
            directions,
            i + 1,
            `${matchId}:act-int:${i + 1}`,
            quotas
          );
        }
      } else {
        actionPassesLeft -= 1;
      }
      timeline.push({
        turn: i + 1,
        value: val,
        effectiveValue: physics.effectiveValue,
        direction: dir,
        from: startPos,
        to: physics.visualTarget,
        goalBy: physics.goalBy,
        volleyTriggered: physics.volleyTriggered,
        keeperSaved: physics.keeperSaved,
        defenderCleared: physics.defenderCleared,
        defenderCellHit: physics.defenderCellHit,
        longShotTriggered: physics.longShotTriggered,
        longShotCellHit: physics.longShotCellHit,
        actionTriggered: physics.actionTriggered,
        actionCellHit: physics.actionCellHit,
        actionInterrupted: actionInterruptedNow,
        turnMarkers: markers ? { ...markers } : null,
      });
      continue;
    }

    if (physics.longShotTriggered && i + 1 < totalTiles) {
      directions[i + 1] = dir;
      for (let j = i + 2; j < totalTiles; j++) {
        directions[j] = (j - (i + 2)) % 2 === 0 ? oppositeDir : dir;
      }
      specialPlan = reconcileMatchSpecialPlan(
        specialPlan,
        directions,
        i + 1,
        `${matchId}:ls:${i + 1}`,
        quotas
      );
      specialPlan[i + 1] = getLongShotFollowUpMarkers(markers, specialPlan[i + 1]);
    } else if (physics.actionTriggered && i + 1 < totalTiles) {
      const actionDir: FieldDirection = physics.actionDirection ?? oppositeDir;
      const afterActionOppositeDir: FieldDirection =
        actionDir === 'RIGHT' ? 'LEFT' : 'RIGHT';
      const grant = Math.min(ACTION_PASSES_COUNT, totalTiles - (i + 1));
      actionPassesLeft = grant;
      for (let k = 0; k < grant; k++) {
        directions[i + 1 + k] = actionDir;
      }
      for (let j = i + 1 + grant; j < totalTiles; j++) {
        directions[j] =
          (j - (i + 1 + grant)) % 2 === 0 ? afterActionOppositeDir : actionDir;
      }
      specialPlan = reconcileMatchSpecialPlan(
        specialPlan,
        directions,
        i + 1,
        `${matchId}:act:${i + 1}`,
        quotas
      );
    }

    timeline.push({
      turn: i + 1,
      value: val,
      effectiveValue: physics.effectiveValue,
      direction: dir,
      from: startPos,
      to: physics.visualTarget,
      goalBy: physics.goalBy,
      volleyTriggered: physics.volleyTriggered,
      keeperSaved: physics.keeperSaved,
      defenderCleared: physics.defenderCleared,
      defenderCellHit: physics.defenderCellHit,
      longShotTriggered: physics.longShotTriggered,
      longShotCellHit: physics.longShotCellHit,
      actionTriggered: physics.actionTriggered,
      actionCellHit: physics.actionCellHit,
      actionInterrupted: false,
      turnMarkers: markers ? { ...markers } : null,
    });
  }

  const nextIdx = drawnTileIds.length;
  const nextDirection: FieldDirection =
    nextIdx < directions.length
      ? directions[nextIdx]
      : (directions[Math.max(0, nextIdx - 1)] ?? 'RIGHT') === 'RIGHT'
      ? 'LEFT'
      : 'RIGHT';

  return {
    directions,
    specialPlan,
    cursorPos: cursor,
    nextDirection,
    lastPhysics,
    prevPhysics,
    actionPassesLeft,
    lastActionInterrupted,
    timeline,
  };
}

