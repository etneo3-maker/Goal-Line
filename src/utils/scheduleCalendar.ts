export type BiWeeklyPhase =
  | 'CHAMPIONSHIP'
  | 'CUP_RENAME'
  | 'CUP_PLAY'
  | 'NEXT_CHAMPIONSHIP_WAIT';

export interface RomeWallClock {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  weekdayIndex: number; // 0=Lunedì .. 6=Domenica
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
}

export interface BiWeeklyScheduleSnapshot {
  nowMs: number;
  romeNow: RomeWallClock;
  formattedRomeNow: string;
  phase: BiWeeklyPhase;
  phaseLabel: string;
  phaseTitle: string;
  phaseDescription: string;
  phaseStartMs: number;
  phaseEndMs: number;
  remainingMs: number;
  championshipStartMs: number;
  championshipEndMs: number;
  cupRenameStartMs: number;
  cupRenameEndMs: number;
  cupPlayStartMs: number;
  cupPlayEndMs: number;
  nextChampionshipStartMs: number;
  cycleIndex: number; // 1-based global bi-weekly cycle index from anchor
}

const ROME_TZ = 'Europe/Rome';
// 2026-11-30 is Monday in Europe/Rome; every 14 days starts a new bi-weekly Championship + Cup cycle
const ANCHOR_MONDAY_UTC_DAYS = Math.floor(Date.UTC(2026, 10, 30) / 86_400_000);

const WEEKDAY_MAP: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

const romePartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: ROME_TZ,
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const romeDisplayFormatter = new Intl.DateTimeFormat('it-IT', {
  timeZone: ROME_TZ,
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const romeShortDateTimeFormatter = new Intl.DateTimeFormat('it-IT', {
  timeZone: ROME_TZ,
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function getRomeWallClock(epochMs: number): RomeWallClock {
  const parts = romePartsFormatter.formatToParts(new Date(epochMs));
  const lookup: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      lookup[p.type] = p.value;
    }
  }
  const hourRaw = Number(lookup.hour ?? '0');
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const weekdayIndex = WEEKDAY_MAP[lookup.weekday ?? 'Mon'] ?? 0;

  return {
    year: Number(lookup.year ?? '2026'),
    month: Number(lookup.month ?? '1'),
    day: Number(lookup.day ?? '1'),
    weekdayIndex,
    hour,
    minute: Number(lookup.minute ?? '0'),
    second: Number(lookup.second ?? '0'),
  };
}

function addRomeCalendarDays(
  year: number,
  month: number,
  day: number,
  deltaDays: number
): { year: number; month: number; day: number } {
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

function calendarDayNumber(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

/**
 * Converts a Europe/Rome local date & time to UTC milliseconds (DST-aware via 2-pass convergence).
 */
export function romeWallClockToMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms = 0
): number {
  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  let candidate = targetAsUtc - 3_600_000; // initial CET guess

  for (let i = 0; i < 3; i += 1) {
    const actual = getRomeWallClock(candidate);
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      actual.second,
      ms
    );
    const diff = targetAsUtc - actualAsUtc;
    if (diff === 0) break;
    candidate += diff;
  }

  return candidate;
}

function buildCycleWindowsFromMonday(
  mondayYear: number,
  mondayMonth: number,
  mondayDay: number
) {
  const d0 = { year: mondayYear, month: mondayMonth, day: mondayDay };
  const d6 = addRomeCalendarDays(d0.year, d0.month, d0.day, 6); // Domenica Week 1
  const d7 = addRomeCalendarDays(d0.year, d0.month, d0.day, 7); // Lunedì Week 2 (= Domenica 24:00)
  const d8 = addRomeCalendarDays(d0.year, d0.month, d0.day, 8); // Martedì Week 2 (= Lunedì 24:00)
  const d13 = addRomeCalendarDays(d0.year, d0.month, d0.day, 13); // Domenica Week 2
  const d14 = addRomeCalendarDays(d0.year, d0.month, d0.day, 14); // Lunedì Ciclo Successivo

  const championshipStartMs = romeWallClockToMs(d0.year, d0.month, d0.day, 8, 0, 0, 0);
  const championshipEndMs = romeWallClockToMs(d6.year, d6.month, d6.day, 23, 59, 59, 999);
  const cupRenameStartMs = romeWallClockToMs(d7.year, d7.month, d7.day, 0, 0, 0, 0);
  const cupRenameEndMs = romeWallClockToMs(d7.year, d7.month, d7.day, 23, 59, 59, 999);
  const cupPlayStartMs = romeWallClockToMs(d8.year, d8.month, d8.day, 0, 0, 0, 0);
  const cupPlayEndMs = romeWallClockToMs(d13.year, d13.month, d13.day, 23, 59, 59, 999);
  const nextChampionshipStartMs = romeWallClockToMs(d14.year, d14.month, d14.day, 8, 0, 0, 0);

  return {
    championshipStartMs,
    championshipEndMs,
    cupRenameStartMs,
    cupRenameEndMs,
    cupPlayStartMs,
    cupPlayEndMs,
    nextChampionshipStartMs,
  };
}

/**
 * Computes the current bi-weekly (1 week Campionato + 1 week Coppa) schedule state in Europe/Rome:
 * - Week 1: Mon 08:00:00 -> Sun 23:59:59 (Serie A manuale + B–Inf. facoltative)
 * - Week 2 Day 1 (24h): Sun 24:00 (Mon 00:00:00) -> Mon 23:59:59 (Qualificate & Cambio Nomi Obbligatorio)
 * - Week 2 Days 2-7: Mon 24:00 (Tue 00:00:00) -> Sun 23:59:59 (Partite IN CASA Coppe, 0-3 ai non giocati, Proclamazione)
 * - Gap: Mon 00:00:00 -> Mon 07:59:59 before Next Championship at Mon 08:00:00
 */
export function getBiWeeklyScheduleSnapshot(
  nowMs: number = Date.now()
): BiWeeklyScheduleSnapshot {
  const romeNow = getRomeWallClock(nowMs);
  const todayDays = calendarDayNumber(romeNow.year, romeNow.month, romeNow.day);
  const currentMondayDays = todayDays - romeNow.weekdayIndex;
  const weeksFromAnchor = Math.floor((currentMondayDays - ANCHOR_MONDAY_UTC_DAYS) / 7);
  const isEvenWeek = ((weeksFromAnchor % 2) + 2) % 2 === 0;

  let cycleStartMondayDays: number;
  if (isEvenWeek && romeNow.weekdayIndex === 0 && romeNow.hour < 8) {
    // Mon 00:00–07:59 right after Week 2 Cup Sunday 23:59:59 belongs to closing gap of prior cycle
    cycleStartMondayDays = currentMondayDays - 14;
  } else if (isEvenWeek) {
    cycleStartMondayDays = currentMondayDays;
  } else {
    cycleStartMondayDays = currentMondayDays - 7;
  }

  const mondayUtcDate = new Date(cycleStartMondayDays * 86_400_000);
  const windows = buildCycleWindowsFromMonday(
    mondayUtcDate.getUTCFullYear(),
    mondayUtcDate.getUTCMonth() + 1,
    mondayUtcDate.getUTCDate()
  );

  const cycleNumberIndex = Math.floor((cycleStartMondayDays - ANCHOR_MONDAY_UTC_DAYS) / 14) + 1;
  const cycleIndex = Math.max(1, cycleNumberIndex);

  let phase: BiWeeklyPhase;
  let phaseLabel: string;
  let phaseTitle: string;
  let phaseDescription: string;
  let phaseStartMs: number;
  let phaseEndMs: number;

  if (nowMs < windows.cupRenameStartMs) {
    phase = 'CHAMPIONSHIP';
    phaseLabel = 'Settimana 1 · Campionato';
    phaseTitle = 'Campionato in Corso (Lunedì 08:00 → Domenica 23:59:59)';
    phaseDescription =
      'Completa in manuale la Serie A entro Domenica alle 23:59:59 (Serie B, C, D e Inferiori facoltative/automatiche). Domenica alle 24:00 appariranno le qualificate alle Coppe.';
    phaseStartMs = windows.championshipStartMs;
    phaseEndMs = windows.championshipEndMs;
  } else if (nowMs < windows.cupPlayStartMs) {
    phase = 'CUP_RENAME';
    phaseLabel = 'Settimana 2 · Finestra 24h Nomi Coppa';
    phaseTitle = 'Cambio Nomi Obbligatorio (24 ore · fino a Lunedì 23:59:59)';
    phaseDescription =
      'Le 6 squadre qualificate di Serie A (1ª–2ª Golden, 3ª–4ª Silver, 5ª–6ª Bronze) sono ufficiali! Completa il cambio nome per iscriverti subito in ordine di arrivo fino a max 40 posti per Coppa.';
    phaseStartMs = windows.cupRenameStartMs;
    phaseEndMs = windows.cupRenameEndMs;
  } else if (nowMs <= windows.cupPlayEndMs) {
    phase = 'CUP_PLAY';
    phaseLabel = 'Settimana 2 · Coppe Online IN CASA';
    phaseTitle = 'Partite di Coppa IN CASA (Martedì 00:00 → Domenica 23:59:59)';
    phaseDescription =
      'Gioca le tue partite IN CASA in qualsiasi momento anche se l’avversario non è presente, entro le 23:59:59 di Domenica. Le gare non giocate assegnano 0–3 a tavolino all’avversario e viene proclamato il Campione.';
    phaseStartMs = windows.cupPlayStartMs;
    phaseEndMs = windows.cupPlayEndMs;
  } else {
    phase = 'NEXT_CHAMPIONSHIP_WAIT';
    phaseLabel = 'Pausa Notturna · Prossimo Campionato alle 08:00';
    phaseTitle = 'Coppe concluse · Nuovo Campionato Lunedì alle 08:00:00';
    phaseDescription =
      'Le Coppe della settimana si sono chiuse Domenica alle 23:59:59 (con proclamazione dei vincitori e 0–3 ai non giocati). Alle 08:00:00 di Lunedì inizia il nuovo Campionato!';
    phaseStartMs = windows.cupPlayEndMs + 1;
    phaseEndMs = windows.nextChampionshipStartMs;
  }

  return {
    nowMs,
    romeNow,
    formattedRomeNow: romeDisplayFormatter.format(new Date(nowMs)),
    phase,
    phaseLabel,
    phaseTitle,
    phaseDescription,
    phaseStartMs,
    phaseEndMs,
    remainingMs: Math.max(0, phaseEndMs - nowMs),
    ...windows,
    cycleIndex,
  };
}

/**
 * Returns the active (or next upcoming) Cup Sunday 23:59:59 (Europe/Rome) deadline timestamp in ms.
 * Used as the hard cutoff for Cup tournaments so every match ends by Sunday 23:59:59 Italian time.
 */
export function getActiveCupSundayDeadlineMs(nowMs: number = Date.now()): number {
  const snapshot = getBiWeeklyScheduleSnapshot(nowMs);
  if (nowMs <= snapshot.cupPlayEndMs) {
    return snapshot.cupPlayEndMs;
  }
  // If we are in Monday 00:00-07:59 gap right after Sunday 23:59:59, keep that just-ended Sunday cutoff
  return snapshot.cupPlayEndMs;
}

export function formatCountdownRome(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (days > 0) {
    return `${days}g ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatRomeDateTime(epochMs: number): string {
  return romeShortDateTimeFormatter.format(new Date(epochMs));
}
