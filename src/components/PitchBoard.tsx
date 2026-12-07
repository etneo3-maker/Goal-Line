import React from 'react';
import { ArrowLeft, ArrowRight, Trophy } from 'lucide-react';
import { LEVEL_CONFIG, Team, TeamLevel } from '../data/teams';
import { MatchAbilityQuotas } from '../utils/matchSpecials';
import { CountryFlag } from './CountryFlag';

export type Direction = 'RIGHT' | 'LEFT';

interface PitchBoardProps {
  leftTeam: Team;
  rightTeam: Team;
  leftDisplayName?: string;
  rightDisplayName?: string;
  leftEffectiveLevel?: TeamLevel;
  rightEffectiveLevel?: TeamLevel;
  leftDefensiveLimit?: number;
  rightDefensiveLimit?: number;
  leftTeamLevel?: TeamLevel;
  rightTeamLevel?: TeamLevel;
  cursorPos: number; // -20 to +20
  nextDirection: Direction;
  lastGoalTeam: 'LEFT' | 'RIGHT' | null;
  lastMove?: {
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
  } | null;
  activeVolleyCell?: number | null;
  activeKeeperSaveGoalSide?: 'LEFT' | 'RIGHT' | null;
  activeKeeperStep?: 1 | 2 | 3 | null;
  activeDefenderCell?: number | null;
  activeDefenderStep?: 1 | 2 | 3 | null;
  activeLongShotCell?: number | null;
  activeActionCell?: number | null;
  activeActionPassesLeft?: number;
  specialCounts?: {
    homeVolleyRemaining: number;
    awayVolleyRemaining: number;
    homeKeeperRemaining: number;
    awayKeeperRemaining: number;
    homeDefenderRemaining?: number;
    awayDefenderRemaining?: number;
    homeLongShotRemaining?: number;
    awayLongShotRemaining?: number;
    homeActionRemaining?: number;
    awayActionRemaining?: number;
  } | null;
  specialTotals?: MatchAbilityQuotas | null;
}

const FootballBootIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 14.5V8.5C3 7.7 3.7 7.1 4.5 7.3L8.2 8.2C8.9 8.4 9.5 8.9 9.8 9.6L10.8 11.7C11.1 12.3 11.7 12.7 12.4 12.8L18.4 13.5C20 13.7 21 14.9 21 16.3C21 17.2 20.3 18 19.3 18H4.5C3.7 18 3 17.3 3 16.5V14.5Z"
      fill="currentColor"
      stroke="#052E16"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M5.5 18V20M9.5 18V20M14 18V20M18 18V20" stroke="#FEF08A" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M12.5 12.9L14.5 15.2" stroke="#052E16" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

const GoalkeeperGloveIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 11V5.5C7 4.7 7.6 4 8.4 4C9.2 4 9.8 4.7 9.8 5.5V9.5M9.8 9.5V4.2C9.8 3.4 10.4 2.8 11.2 2.8C12 2.8 12.6 3.4 12.6 4.2V9.5M12.6 9.5V4.6C12.6 3.8 13.2 3.2 14 3.2C14.8 3.2 15.4 3.8 15.4 4.6V10M15.4 10V6.5C15.4 5.7 16 5.1 16.8 5.1C17.6 5.1 18.2 5.7 18.2 6.5V13.4C18.2 16.4 16.1 18.8 13.2 19.2L8.8 19.6C7.6 19.7 6.5 18.9 6.2 17.7L4.7 12.6C4.4 11.8 5 11 5.8 11C6.4 11 6.8 11.3 7 11.8"
      fill="currentColor"
      stroke="#082F49"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="7.5" y="18.2" width="8.2" height="2.8" rx="1" fill="#E0F2FE" stroke="#082F49" strokeWidth="1.2" />
  </svg>
);

const FierceDogIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Pointed fierce dog head silhouette */}
    <path
      d="M5.2 3.4L8.6 7.4C9.7 7 10.8 6.8 12 6.8C13.2 6.8 14.3 7 15.4 7.4L18.8 3.4L19.6 9.6C20.4 10.9 20.8 12.4 20.4 14C19.9 16.3 18.2 18.4 15.8 19.7L13.4 20.7C12.5 21.1 11.5 21.1 10.6 20.7L8.2 19.7C5.8 18.4 4.1 16.3 3.6 14C3.2 12.4 3.6 10.9 4.4 9.6L5.2 3.4Z"
      fill="currentColor"
      stroke="#3B0764"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Furrowed fierce brows & glowing eyes */}
    <path d="M7.6 10.4L10.3 11.7M16.4 10.4L13.7 11.7" stroke="#3B0764" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8.9" cy="12.1" r="1" fill="#FEF08A" />
    <circle cx="15.1" cy="12.1" r="1" fill="#FEF08A" />
    {/* Nose & snarling mouth with fangs */}
    <polygon points="12,13.3 10.5,14.8 13.5,14.8" fill="#3B0764" />
    <path d="M8.7 16.8L10.2 18.1L12 16.9L13.8 18.1L15.3 16.8" stroke="#FAF5FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MissileIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Rocket body angled up-right */}
    <path
      d="M19.8 4.2C16.2 4.3 12.8 5.9 10.2 8.5L7.6 11.1L12.9 16.4L15.5 13.8C18.1 11.2 19.7 7.8 19.8 4.2Z"
      fill="currentColor"
      stroke="#450A0A"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Stabilizer fins */}
    <path d="M10.2 8.5L6.2 7.8L4.8 9.2L7.6 11.1" fill="#FCA5A5" stroke="#450A0A" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M15.5 13.8L16.2 17.8L14.8 19.2L12.9 16.4" fill="#FCA5A5" stroke="#450A0A" strokeWidth="1.2" strokeLinejoin="round" />
    {/* Porthole */}
    <circle cx="14.4" cy="9.6" r="1.6" fill="#FEF08A" stroke="#450A0A" strokeWidth="1.1" />
    {/* Exhaust blast flame */}
    <path d="M7.6 13.4L3.6 17.4M9.4 15.2L5.6 19M10.6 16.4L7.8 19.6" stroke="#F97316" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const ActionBoltIcon: React.FC<{ className?: string; direction?: Direction }> = ({
  className = 'w-4 h-4',
  direction = 'RIGHT',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} ${direction === 'LEFT' ? '-scale-x-100' : ''}`}
    aria-hidden="true"
  >
    {/* Triple rapid forward pass chevrons + tactical spark */}
    <path
      d="M3.5 6.5L8.5 12L3.5 17.5"
      stroke="#FED7AA"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 6.5L14.5 12L9.5 17.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 6.5L20.5 12L15.5 17.5"
      stroke="#FEF08A"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const GRID_COLS_CLASS: Record<number, string> = {
  21: 'grid-cols-21',
  23: 'grid-cols-23',
  25: 'grid-cols-25',
  27: 'grid-cols-27',
  29: 'grid-cols-29',
  31: 'grid-cols-31',
  33: 'grid-cols-33',
  35: 'grid-cols-35',
  37: 'grid-cols-37',
  39: 'grid-cols-39',
  41: 'grid-cols-41',
};

const COL_SPAN_HALF_CLASS: Record<number, string> = {
  10: 'col-span-10',
  11: 'col-span-11',
  12: 'col-span-12',
  13: 'col-span-13',
  14: 'col-span-14',
  15: 'col-span-15',
  16: 'col-span-16',
  17: 'col-span-17',
  18: 'col-span-18',
  19: 'col-span-19',
  20: 'col-span-20',
};

export const PitchBoard: React.FC<PitchBoardProps> = ({
  leftTeam,
  rightTeam,
  leftDisplayName,
  rightDisplayName,
  leftEffectiveLevel,
  rightEffectiveLevel,
  leftDefensiveLimit,
  rightDefensiveLimit,
  leftTeamLevel,
  rightTeamLevel,
  cursorPos,
  nextDirection,
  lastGoalTeam,
  lastMove,
  activeVolleyCell = null,
  activeKeeperSaveGoalSide = null,
  activeKeeperStep = null,
  activeDefenderCell = null,
  activeDefenderStep = null,
  activeLongShotCell = null,
  activeActionCell = null,
  activeActionPassesLeft = 0,
  specialCounts = null,
  specialTotals = null,
}) => {
  const effectiveLeft = leftEffectiveLevel ?? leftTeam.level;
  const effectiveRight = rightEffectiveLevel ?? rightTeam.level;
  const displayLeftLevel = leftTeamLevel ?? effectiveLeft;
  const displayRightLevel = rightTeamLevel ?? effectiveRight;
  const leftLimit = leftDefensiveLimit ?? LEVEL_CONFIG[effectiveLeft].defensiveLimit;
  const rightLimit = rightDefensiveLimit ?? LEVEL_CONFIG[effectiveRight].defensiveLimit;
  const leftLineLabel = `${leftLimit}–${leftLimit + 1}`;
  const rightLineLabel = `${rightLimit}–${rightLimit + 1}`;

  const leftLabel = leftDisplayName ?? leftTeam.code;
  const rightLabel = rightDisplayName ?? rightTeam.code;

  const maxExtent = Math.min(20, Math.max(15, leftLimit + 1, rightLimit + 1));
  const totalCols = maxExtent * 2 + 1;
  const cells = Array.from({ length: totalCols }, (_, i) => i - maxExtent);
  const gridColsClass = GRID_COLS_CLASS[totalCols] ?? 'grid-cols-31';
  const halfSpanClass = COL_SPAN_HALF_CLASS[maxExtent] ?? 'col-span-15';
  const isExtendedTrack = maxExtent >= 15;

  const clampedPos = Math.max(-maxExtent, Math.min(maxExtent, cursorPos));
  const cursorIndex = clampedPos + maxExtent;

  const positionLabel =
    clampedPos === 0
      ? 'Centro (0)'
      : clampedPos > 0
      ? `Destra ${clampedPos}`
      : `Sinistra ${Math.abs(clampedPos)}`;

  return (
    <section
      aria-label="Campo di gioco"
      className="bg-[#111B27] border border-slate-800/90 rounded-xl p-2 sm:p-5 shadow-lg"
    >
      {/* Mobile Compact Pitch Context Row */}
      <div className="flex sm:hidden items-center justify-between gap-2 mb-1.5 text-[10px] text-slate-400">
        <span className="font-mono text-slate-300 truncate max-w-[115px]">
          {leftLabel} · L.{leftLimit}
        </span>
        <span className="font-mono text-amber-400 font-semibold whitespace-nowrap">
          {positionLabel}
        </span>
        <span className="font-mono text-slate-300 truncate max-w-[115px] text-right">
          L.{rightLimit} · {rightLabel}
        </span>
      </div>

      {/* Desktop Pitch Top Context Row */}
      <div className="hidden sm:flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          <CountryFlag code={leftTeam.code} name={leftTeam.name} className="w-6 h-4 shrink-0" />
          <span className="font-semibold text-slate-200 truncate max-w-[180px]">{leftLabel}</span>
          <span aria-hidden="true">·</span>
          <span>Porta Sinistra</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-300">
            Linea Goal {leftLineLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-slate-300">
          <span>Cursore:</span>
          <span className="text-amber-400 font-semibold">{positionLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-slate-200">
            {nextDirection === 'RIGHT' ? (
              <>
                Prossimo: Destra <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
              </>
            ) : (
              <>
                Prossimo: <ArrowLeft className="w-3.5 h-3.5 text-sky-400" /> Sinistra
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-slate-300">
            Linea Goal {rightLineLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>Porta Destra</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-slate-200 truncate max-w-[180px]">{rightLabel}</span>
          <CountryFlag code={rightTeam.code} name={rightTeam.name} className="w-6 h-4 shrink-0" />
        </div>
      </div>

      {/* Full Pitch Container — fits entire dynamic field on mobile and desktop */}
      <div className="w-full relative select-none">
        {/* Attack Direction Header Strip */}
        <div className={`grid ${gridColsClass} mb-1 sm:mb-1.5 text-[9px] sm:text-[11px] font-medium text-slate-400`}>
          <div className={`${halfSpanClass} flex items-center justify-between gap-1 px-1 sm:px-2 min-w-0`}>
            <span className="inline-flex items-center gap-0.5 sm:gap-1 text-sky-300/90 whitespace-nowrap min-w-0">
              <ArrowLeft className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
              <span className="truncate max-w-[90px] sm:max-w-[150px]">{rightLabel}</span>
              <span className="hidden sm:inline shrink-0">attacca verso sinistra</span>
            </span>
            <span className="hidden md:inline font-mono text-[10px] text-slate-500 truncate">
              Zona {leftLabel} (Liv. {displayLeftLevel} · Campo {leftLineLabel})
            </span>
          </div>
          <div className="col-span-1 text-center font-mono text-[9px] sm:text-[10px] text-amber-400/90">
            VIA
          </div>
          <div className={`${halfSpanClass} flex items-center justify-between gap-1 px-1 sm:px-2 min-w-0`}>
            <span className="hidden md:inline font-mono text-[10px] text-slate-500 truncate">
              Zona {rightLabel} (Liv. {displayRightLevel} · Campo {rightLineLabel})
            </span>
            <span className="inline-flex items-center gap-0.5 sm:gap-1 text-amber-300/90 whitespace-nowrap ml-auto min-w-0">
              <span className="truncate max-w-[90px] sm:max-w-[150px]">{leftLabel}</span>
              <span className="hidden sm:inline shrink-0">attacca verso destra</span>
              <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
            </span>
          </div>
        </div>

        {/* Main Pitch Track */}
        <div className="relative rounded-lg border-2 border-white/75 bg-[#0F5132] pitch-turf overflow-hidden shadow-inner">
          {/* Center Circle Chalk Marking */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 sm:w-24 sm:h-24 rounded-full border border-white/25"
          />
          {/* Halfway Vertical Chalk Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white/45"
          />

          {/* Dynamic Cells Grid */}
          <div className={`grid ${gridColsClass} relative z-10`}>
            {cells.map((pos) => {
              const absPos = Math.abs(pos);
              const isCenter = pos === 0;
              const isLeftSide = pos < 0;
              const isRightSide = pos > 0;

              const isLeftGoalZone = isLeftSide && absPos > leftLimit;
              const isRightGoalZone = isRightSide && absPos > rightLimit;
              const isGoalZone = isLeftGoalZone || isRightGoalZone;

              // Goal Line sits between `limit` and `limit + 1`
              const isLeftGoalLineEdge = isLeftSide && absPos === leftLimit + 1;
              const isRightGoalLineEdge = isRightSide && absPos === rightLimit + 1;

              const isCursorHere = clampedPos === pos;
              const isVolleyBootCell =
                activeVolleyCell !== null && activeVolleyCell === pos;
              const isDefenderDogCell =
                activeDefenderCell !== null && activeDefenderCell === pos;
              const isLongShotMissileCell =
                activeLongShotCell !== null && activeLongShotCell === pos;
              const isActionCell =
                activeActionCell !== null && activeActionCell === pos;
              const isLeftKeeperWall =
                activeKeeperSaveGoalSide === 'LEFT' && isLeftSide && absPos === leftLimit;
              const isRightKeeperWall =
                activeKeeperSaveGoalSide === 'RIGHT' && isRightSide && absPos === rightLimit;

              return (
                <div
                  key={pos}
                  className={`relative h-[86px] sm:h-32 flex flex-col items-center justify-between py-1.5 sm:py-2.5 border-r border-white/15 last:border-r-0 transition-colors duration-200 ${
                    isGoalZone ? 'bg-[#082B1B]/80 goal-net-pattern' : ''
                  } ${isCenter ? 'bg-white/[0.06]' : ''} ${
                    isVolleyBootCell
                      ? 'bg-emerald-400/25 ring-1 sm:ring-2 ring-inset ring-lime-300/85'
                      : ''
                  } ${
                    isDefenderDogCell
                      ? 'bg-purple-500/30 ring-1 sm:ring-2 ring-inset ring-purple-400/90'
                      : ''
                  } ${
                    isLongShotMissileCell
                      ? 'bg-red-500/25 ring-1 sm:ring-2 ring-inset ring-red-400/90'
                      : ''
                  } ${
                    isActionCell
                      ? 'bg-orange-500/25 ring-1 sm:ring-2 ring-inset ring-orange-400/90'
                      : ''
                  } ${
                    isLeftKeeperWall || isRightKeeperWall
                      ? 'bg-sky-400/25 ring-1 sm:ring-2 ring-inset ring-sky-300/85'
                      : ''
                  }`}
                >
                  {/* Crisp Goal Line Vertical Barrier */}
                  {isLeftGoalLineEdge && (
                    <div
                      aria-label={`Linea del goal ${leftLabel}`}
                      className={`absolute right-0 top-0 bottom-0 w-[2px] sm:w-[3px] z-20 ${
                        activeKeeperSaveGoalSide === 'LEFT'
                          ? 'bg-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.95)]'
                          : 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                      }`}
                    />
                  )}
                  {isRightGoalLineEdge && (
                    <div
                      aria-label={`Linea del goal ${rightLabel}`}
                      className={`absolute left-0 top-0 bottom-0 w-[2px] sm:w-[3px] z-20 ${
                        activeKeeperSaveGoalSide === 'RIGHT'
                          ? 'bg-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.95)]'
                          : 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                      }`}
                    />
                  )}

                  {/* Top Number Label */}
                  <span
                    className={`font-display ${
                      maxExtent >= 17
                        ? 'text-[7.5px] sm:text-sm lg:text-lg tracking-tighter sm:tracking-normal'
                        : isExtendedTrack
                        ? 'text-[8.5px] sm:text-base lg:text-xl tracking-tighter sm:tracking-normal'
                        : 'text-[11px] sm:text-xl tracking-tight sm:tracking-normal'
                    } font-bold tabular-nums leading-none ${
                      isDefenderDogCell
                        ? 'text-purple-200'
                        : isLongShotMissileCell
                        ? 'text-red-200'
                        : isActionCell
                        ? 'text-orange-200'
                        : isVolleyBootCell
                        ? 'text-lime-200'
                        : isLeftKeeperWall || isRightKeeperWall
                        ? 'text-sky-200'
                        : isCenter
                        ? 'text-amber-300'
                        : isGoalZone
                        ? 'text-amber-300/85'
                        : 'text-white/90'
                    }`}
                  >
                    {absPos}
                  </span>

                  {/* Middle Indicator (Special Boot / Fierce Dog / Long-Shot Missile / Azione / Keeper Glove / Center / Goal) */}
                  <div className="flex flex-col items-center justify-center">
                    {isDefenderDogCell ? (
                      <div
                        title={`Difensore Feroce attivo su casella ${absPos}${
                          activeDefenderStep ? ` (${activeDefenderStep}/3 · 3 estrazioni consecutive)` : ' (3 estrazioni consecutive)'
                        }: se la palla si ferma qui viene respinta alla casella ${absPos} della metà campo avversaria!`}
                        className="flex flex-col items-center justify-center text-purple-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                      >
                        <FierceDogIcon className="w-3.5 h-3.5 sm:w-6 sm:h-6" />
                        <span className="hidden sm:inline font-mono text-[8px] font-extrabold text-purple-200 leading-none mt-0.5 uppercase">
                          Spazza{activeDefenderStep ? ` ${activeDefenderStep}/3` : ''}
                        </span>
                      </div>
                    ) : isLongShotMissileCell ? (
                      <div
                        title={`Tiro dalla Distanza attivo su casella ${absPos}: se la palla si ferma qui parte automaticamente un altro tiro per la stessa squadra (8 o 9 possono segnare se il Portiere Insuperabile non para)!`}
                        className="flex flex-col items-center justify-center text-red-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                      >
                        <MissileIcon className="w-3.5 h-3.5 sm:w-6 sm:h-6" />
                        <span className="hidden sm:inline font-mono text-[8px] font-extrabold text-red-200 leading-none mt-0.5 uppercase">
                          Tiro
                        </span>
                      </div>
                    ) : isActionCell ? (
                      <div
                        title={`Azione attiva su casella ${absPos} (${
                          pos < 0 ? leftLabel : rightLabel
                        }): se la palla si ferma qui passa a ${
                          pos < 0 ? leftLabel : rightLabel
                        } per 3 estrazioni consecutive verso la porta avversaria (salvo Difensore Feroce, Portiere Imbattibile o Goal)!`}
                        className="flex flex-col items-center justify-center text-orange-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                      >
                        <ActionBoltIcon
                          direction={pos < 0 ? 'RIGHT' : 'LEFT'}
                          className="w-3.5 h-3.5 sm:w-6 sm:h-6"
                        />
                        <span className="hidden sm:inline font-mono text-[8px] font-extrabold text-orange-200 leading-none mt-0.5 uppercase">
                          Azione
                        </span>
                      </div>
                    ) : isVolleyBootCell ? (
                      <div
                        title={`Tiro al Volo attivo su casella ${absPos}: se la palla ci finisce raddoppia l'estrazione!`}
                        className="flex flex-col items-center justify-center text-lime-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                      >
                        <FootballBootIcon className="w-3.5 h-3.5 sm:w-6 sm:h-6" />
                        <span className="hidden sm:inline font-mono text-[9px] font-extrabold text-lime-200 leading-none mt-0.5">
                          ×2
                        </span>
                      </div>
                    ) : isLeftKeeperWall || isRightKeeperWall ? (
                      <div
                        title={`Portiere Imbattibile attivo${
                          activeKeeperStep ? ` (${activeKeeperStep}/3 · 3 estrazioni consecutive)` : ' (3 estrazioni consecutive)'
                        }: qualsiasi tiro oltre la linea verrà respinto!`}
                        className="flex flex-col items-center justify-center text-sky-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                      >
                        <GoalkeeperGloveIcon className="w-3.5 h-3.5 sm:w-6 sm:h-6" />
                        <span className="hidden sm:inline font-mono text-[8px] font-extrabold text-sky-200 leading-none mt-0.5 uppercase">
                          Parata{activeKeeperStep ? ` ${activeKeeperStep}/3` : ''}
                        </span>
                      </div>
                    ) : isCenter ? (
                      <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-wider text-white/60">
                        Centro
                      </span>
                    ) : isLeftGoalLineEdge ? (
                      <span className="hidden sm:inline text-[10px] font-display font-bold tracking-wider uppercase text-amber-300">
                        Goal
                      </span>
                    ) : isRightGoalLineEdge ? (
                      <span className="hidden sm:inline text-[10px] font-display font-bold tracking-wider uppercase text-amber-300">
                        Goal
                      </span>
                    ) : isGoalZone ? (
                      <span className="hidden sm:inline text-[9px] font-mono uppercase tracking-wider text-amber-300/75">
                        Goal
                      </span>
                    ) : null}
                  </div>

                  {/* Bottom Subtle Dot / Active Ring */}
                  <div
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-opacity duration-150 ${
                      isCursorHere
                        ? 'bg-amber-400 opacity-100'
                        : isDefenderDogCell
                        ? 'bg-purple-400 opacity-100'
                        : isLongShotMissileCell
                        ? 'bg-red-400 opacity-100'
                        : isActionCell
                        ? 'bg-orange-400 opacity-100'
                        : isVolleyBootCell
                        ? 'bg-lime-300 opacity-100'
                        : isLeftKeeperWall || isRightKeeperWall
                        ? 'bg-sky-300 opacity-100'
                        : isCenter
                        ? 'bg-white/60 opacity-100'
                        : 'bg-white/25 opacity-70'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Animated Cursor / Ball Overlay (pure transform animation) */}
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center">
            <div
              style={{
                width: `calc(100% / ${totalCols})`,
                transform: `translateX(${cursorIndex * 100}%)`,
              }}
              className="transition-cursor transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col items-center justify-center"
            >
              <div
                className={`relative ${
                  maxExtent >= 17
                    ? 'w-4 h-4 sm:w-9 sm:h-9'
                    : isExtendedTrack
                    ? 'w-5 h-5 sm:w-10 sm:h-10'
                    : 'w-6 h-6 sm:w-11 sm:h-11'
                } rounded-full flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.55)] border-[1.5px] sm:border-2 ${
                  lastGoalTeam
                    ? 'bg-amber-400 border-white text-slate-950 scale-110'
                    : 'bg-white border-amber-400 text-slate-950'
                } transition-transform duration-200`}
              >
                {/* Soccer ball geometric core */}
                <svg
                  viewBox="0 0 24 24"
                  className={
                    maxExtent >= 17
                      ? 'w-2.5 h-2.5 sm:w-4.5 sm:h-4.5'
                      : isExtendedTrack
                      ? 'w-3 h-3 sm:w-5 sm:h-5'
                      : 'w-3.5 h-3.5 sm:w-6 sm:h-6'
                  }
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <polygon points="12,7 16,10 14.5,15 9.5,15 8,10" fill="currentColor" />
                  <line x1="12" y1="2.5" x2="12" y2="7" stroke="currentColor" strokeWidth="1.4" />
                  <line x1="20.5" y1="9" x2="16" y2="10" stroke="currentColor" strokeWidth="1.4" />
                  <line x1="17.5" y1="19.5" x2="14.5" y2="15" stroke="currentColor" strokeWidth="1.4" />
                  <line x1="6.5" y1="19.5" x2="9.5" y2="15" stroke="currentColor" strokeWidth="1.4" />
                  <line x1="3.5" y1="9" x2="8" y2="10" stroke="currentColor" strokeWidth="1.4" />
                </svg>

                {/* Next direction indicator */}
                <span
                  className={`absolute -bottom-2 sm:-bottom-2.5 px-1 sm:px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-mono font-bold leading-none shadow ${
                    nextDirection === 'RIGHT'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-sky-400 text-slate-950'
                  }`}
                >
                  {nextDirection === 'RIGHT' ? '→' : '←'}
                </span>
              </div>
            </div>
          </div>

          {/* Goal Celebration Overlay Banner (non-blocking visual cue) */}
          {lastGoalTeam && (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px]">
              <div className="bg-[#111B27]/95 border border-amber-400/70 rounded-xl px-4 py-2 sm:px-6 sm:py-3 flex items-center gap-2.5 sm:gap-3 shadow-2xl max-w-[92%]">
                <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0" />
                <div className="text-left min-w-0">
                  <div className="font-display text-lg sm:text-2xl font-extrabold tracking-wide text-amber-300 leading-none truncate">
                    GOAL · {lastGoalTeam === 'LEFT' ? leftLabel : rightLabel}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5 truncate">
                    {(lastGoalTeam === 'LEFT'
                      ? leftDisplayName ?? leftTeam.name
                      : rightDisplayName ?? rightTeam.name)}{' '}
                    supera la linea del goal!
                    {lastMove ? ` (Estratto ${lastMove.value})` : ''}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Goal Line Markers Footer Row */}
        <div className={`grid ${gridColsClass} mt-1 sm:mt-1.5 text-[8px] sm:text-[10px] font-mono text-slate-400`}>
          {cells.map((pos) => {
            const absPos = Math.abs(pos);
            const isLeftLine = pos < 0 && absPos === leftLimit;
            const isRightLine = pos > 0 && absPos === rightLimit;
            return (
              <div key={pos} className="text-center overflow-visible whitespace-nowrap">
                {isLeftLine ? (
                  <span className="text-amber-400 font-semibold">L.{leftLimit}</span>
                ) : isRightLine ? (
                  <span className="text-amber-400 font-semibold">L.{rightLimit}</span>
                ) : pos === 0 ? (
                  <span className="text-slate-300">0</span>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Active Special Events Strip: 5 Abilità Speciali */}
        {(activeVolleyCell !== null ||
          activeKeeperSaveGoalSide !== null ||
          activeDefenderCell !== null ||
          activeLongShotCell !== null ||
          activeActionCell !== null ||
          activeActionPassesLeft > 0 ||
          lastMove?.volleyTriggered ||
          lastMove?.keeperSaved ||
          lastMove?.defenderCleared ||
          lastMove?.longShotTriggered ||
          lastMove?.actionTriggered ||
          lastMove?.actionInterrupted ||
          specialCounts) && (
          <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              {activeVolleyCell !== null && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-lime-400/50 bg-lime-500/15 text-lime-200 font-semibold">
                  <FootballBootIcon className="w-3.5 h-3.5 text-lime-300 shrink-0" />
                  Tiro al Volo: Casella {Math.abs(activeVolleyCell)} (
                  {activeVolleyCell > 0 ? leftLabel : rightLabel} · ×2 se ci atterra!)
                </span>
              )}
              {activeKeeperSaveGoalSide !== null && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-sky-400/50 bg-sky-500/15 text-sky-200 font-semibold">
                  <GoalkeeperGloveIcon className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  Portiere Imbattibile:{' '}
                  {activeKeeperSaveGoalSide === 'LEFT' ? leftLabel : rightLabel} (
                  {activeKeeperStep === 3
                    ? '3/3 · ultima estrazione'
                    : activeKeeperStep === 2
                    ? '2/3 · attivo 3 estrazioni'
                    : activeKeeperStep === 1
                    ? '1/3 · attivo 3 estrazioni'
                    : 'attivo 3 estrazioni'}
                  )
                </span>
              )}
              {activeDefenderCell !== null && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-purple-400/55 bg-purple-500/15 text-purple-200 font-semibold">
                  <FierceDogIcon className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                  Difensore Feroce: Casella {Math.abs(activeDefenderCell)} (
                  {activeDefenderCell > 0 ? rightLabel : leftLabel} · spazza a{' '}
                  {Math.abs(activeDefenderCell)} opp.
                  {activeDefenderStep ? ` · ${activeDefenderStep}/3` : ' · 3 estr.'})
                </span>
              )}
              {activeLongShotCell !== null && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-red-400/55 bg-red-500/15 text-red-200 font-semibold">
                  <MissileIcon className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  Tiro dalla Distanza: Casella {Math.abs(activeLongShotCell)} (
                  {activeLongShotCell > 0 ? leftLabel : rightLabel} · tiro extra automatico!)
                </span>
              )}
              {activeActionCell !== null && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-orange-400/55 bg-orange-500/15 text-orange-200 font-semibold">
                  <ActionBoltIcon
                    direction={activeActionCell < 0 ? 'RIGHT' : 'LEFT'}
                    className="w-3.5 h-3.5 text-orange-400 shrink-0"
                  />
                  Azione: Casella {Math.abs(activeActionCell)} (
                  {activeActionCell < 0 ? leftLabel : rightLabel} · 3 estrazioni consecutive!)
                </span>
              )}
              {activeActionPassesLeft > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-orange-400/75 bg-orange-500/25 text-orange-100 font-semibold">
                  <ActionBoltIcon
                    direction={nextDirection}
                    className="w-3.5 h-3.5 text-orange-300 shrink-0"
                  />
                  Azione in corso ({nextDirection === 'RIGHT' ? leftLabel : rightLabel}):{' '}
                  {activeActionPassesLeft}{' '}
                  {activeActionPassesLeft === 1
                    ? 'estrazione consecutiva rimasta'
                    : 'estrazioni consecutive rimaste'}
                </span>
              )}
              {lastMove?.volleyTriggered && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-400/60 bg-amber-500/15 text-amber-200 font-semibold">
                  <FootballBootIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  Tiro al Volo! {lastMove.value} raddoppiato → {lastMove.effectiveValue ?? lastMove.value * 2} step
                </span>
              )}
              {lastMove?.keeperSaved && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-cyan-400/60 bg-cyan-500/15 text-cyan-200 font-semibold">
                  <GoalkeeperGloveIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  Respinta Imbattibile! Palla rimbalzata a {Math.abs(lastMove.to)}
                </span>
              )}
              {lastMove?.defenderCleared && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-purple-400/65 bg-purple-500/20 text-purple-200 font-semibold">
                  <FierceDogIcon className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                  Spazzata Feroce! Respinta alla casella {Math.abs(lastMove.to)} opp.
                </span>
              )}
              {lastMove?.longShotTriggered && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-red-400/65 bg-red-500/20 text-red-200 font-semibold">
                  <MissileIcon className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  Tiro dalla Distanza! Missile su casella{' '}
                  {Math.abs(lastMove.longShotCellHit ?? lastMove.to)}
                </span>
              )}
              {lastMove?.actionTriggered && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-orange-400/70 bg-orange-500/20 text-orange-200 font-semibold">
                  <ActionBoltIcon
                    direction={(lastMove.actionCellHit ?? lastMove.to) < 0 ? 'RIGHT' : 'LEFT'}
                    className="w-3.5 h-3.5 text-orange-300 shrink-0"
                  />
                  Azione avviata per{' '}
                  {(lastMove.actionCellHit ?? lastMove.to) < 0 ? leftLabel : rightLabel}! 3 estrazioni
                  consecutive da casella {Math.abs(lastMove.actionCellHit ?? lastMove.to)}
                </span>
              )}
              {lastMove?.actionInterrupted && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-rose-400/65 bg-rose-500/20 text-rose-200 font-semibold">
                  <ActionBoltIcon
                    direction={lastMove.direction}
                    className="w-3.5 h-3.5 text-rose-300 shrink-0"
                  />
                  Azione interrotta dalla difesa avversaria!
                </span>
              )}
            </div>

            {specialCounts && (
              <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-400 tabular-nums ml-auto">
                <span
                  className={`inline-flex items-center gap-1 text-lime-300/90 ${
                    (specialTotals?.home.volley ?? 5) === 0 && (specialTotals?.away.volley ?? 5) === 0
                      ? 'opacity-40'
                      : ''
                  }`}
                >
                  <FootballBootIcon className="w-3 h-3 shrink-0" />
                  {leftTeam.code} {specialCounts.homeVolleyRemaining}/
                  {specialTotals?.home.volley ?? 5} · {rightTeam.code}{' '}
                  {specialCounts.awayVolleyRemaining}/{specialTotals?.away.volley ?? 5}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-sky-300/90 ${
                    (specialTotals?.home.keeper ?? 5) === 0 && (specialTotals?.away.keeper ?? 5) === 0
                      ? 'opacity-40'
                      : ''
                  }`}
                >
                  <GoalkeeperGloveIcon className="w-3 h-3 shrink-0" />
                  {leftTeam.code} {specialCounts.homeKeeperRemaining}/
                  {specialTotals?.home.keeper ?? 5} · {rightTeam.code}{' '}
                  {specialCounts.awayKeeperRemaining}/{specialTotals?.away.keeper ?? 5}
                </span>
                {specialCounts.homeDefenderRemaining !== undefined &&
                  specialCounts.awayDefenderRemaining !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 text-purple-300/90 ${
                        (specialTotals?.home.defender ?? 5) === 0 && (specialTotals?.away.defender ?? 5) === 0
                          ? 'opacity-40'
                          : ''
                      }`}
                    >
                      <FierceDogIcon className="w-3 h-3 shrink-0" />
                      {leftTeam.code} {specialCounts.homeDefenderRemaining}/
                      {specialTotals?.home.defender ?? 5} · {rightTeam.code}{' '}
                      {specialCounts.awayDefenderRemaining}/{specialTotals?.away.defender ?? 5}
                    </span>
                  )}
                {specialCounts.homeLongShotRemaining !== undefined &&
                  specialCounts.awayLongShotRemaining !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 text-red-300/90 ${
                        (specialTotals?.home.longShot ?? 5) === 0 && (specialTotals?.away.longShot ?? 5) === 0
                          ? 'opacity-40'
                          : ''
                      }`}
                    >
                      <MissileIcon className="w-3 h-3 shrink-0" />
                      {leftTeam.code} {specialCounts.homeLongShotRemaining}/
                      {specialTotals?.home.longShot ?? 5} · {rightTeam.code}{' '}
                      {specialCounts.awayLongShotRemaining}/{specialTotals?.away.longShot ?? 5}
                    </span>
                  )}
                {specialCounts.homeActionRemaining !== undefined &&
                  specialCounts.awayActionRemaining !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 text-orange-300/90 ${
                        (specialTotals?.home.action ?? 5) === 0 && (specialTotals?.away.action ?? 5) === 0
                          ? 'opacity-40'
                          : ''
                      }`}
                    >
                      <ActionBoltIcon className="w-3 h-3 shrink-0" />
                      {leftTeam.code} {specialCounts.homeActionRemaining}/
                      {specialTotals?.home.action ?? 5} · {rightTeam.code}{' '}
                      {specialCounts.awayActionRemaining}/{specialTotals?.away.action ?? 5}
                    </span>
                  )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
