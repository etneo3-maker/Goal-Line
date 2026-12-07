import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Trophy,
  X,
} from 'lucide-react';
import { Team } from '../data/teams';
import {
  MatchAbilityQuotas,
  MatchLogEntry,
  TurnSpecialMarkers,
} from '../utils/matchSpecials';
import { CountryFlag } from './CountryFlag';

interface MatchLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchSubtitle: string;
  leftTeam: Team;
  rightTeam: Team;
  leftDisplayName?: string;
  rightDisplayName?: string;
  leftDefensiveLimit: number;
  rightDefensiveLimit: number;
  score: { left: number; right: number };
  turnCount: number;
  totalTurns: number;
  entries: MatchLogEntry[];
  specialPlan?: TurnSpecialMarkers[] | null;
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

type LogFilterMode = 'ALL' | 'EVENTS' | 'WITH_MARKERS';
type LogOrderMode = 'CONSECUTIVE' | 'RECENT';

function formatPitchPos(pos: number): string {
  if (pos === 0) return 'Centro (0)';
  return pos > 0 ? `Destra ${pos}` : `Sinistra ${Math.abs(pos)}`;
}

function hasAnySpecialMarker(markers?: TurnSpecialMarkers | null): boolean {
  if (!markers) return false;
  return Boolean(
    markers.volleyCell !== null && markers.volleyCell !== undefined ||
      markers.keeperSaveGoalSide !== null && markers.keeperSaveGoalSide !== undefined ||
      markers.defenderCell !== null && markers.defenderCell !== undefined ||
      markers.longShotCell !== null && markers.longShotCell !== undefined ||
      markers.actionCell !== null && markers.actionCell !== undefined
  );
}

function hasTriggeredSpecialOrGoal(entry: MatchLogEntry): boolean {
  return Boolean(
    entry.goalBy !== null ||
      entry.volleyTriggered ||
      entry.keeperSaved ||
      entry.defenderCleared ||
      entry.longShotTriggered ||
      entry.actionTriggered ||
      entry.actionInterrupted
  );
}

export const MatchLogModal: React.FC<MatchLogModalProps> = ({
  isOpen,
  onClose,
  matchSubtitle,
  leftTeam,
  rightTeam,
  leftDisplayName,
  rightDisplayName,
  leftDefensiveLimit,
  rightDefensiveLimit,
  score,
  turnCount,
  totalTurns,
  entries,
  specialPlan = null,
  specialCounts = null,
  specialTotals = null,
}) => {
  const [filterMode, setFilterMode] = useState<LogFilterMode>('ALL');
  const [orderMode, setOrderMode] = useState<LogOrderMode>('CONSECUTIVE');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const leftName = leftDisplayName ?? leftTeam.name;
  const rightName = rightDisplayName ?? rightTeam.name;

  const enrichedConsecutive = useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.turn - b.turn);
    let runningLeft = 0;
    let runningRight = 0;
    return sorted.map((entry) => {
      if (entry.goalBy === 'LEFT') runningLeft += 1;
      if (entry.goalBy === 'RIGHT') runningRight += 1;
      const markers =
        entry.turnMarkers ??
        (specialPlan && entry.turn >= 1 && entry.turn <= specialPlan.length
          ? specialPlan[entry.turn - 1]
          : null);
      return {
        entry,
        markers,
        scoreAfter: { left: runningLeft, right: runningRight },
      };
    });
  }, [entries, specialPlan]);

  const countsByFilter = useMemo(() => {
    let events = 0;
    let withMarkers = 0;
    for (const item of enrichedConsecutive) {
      if (hasTriggeredSpecialOrGoal(item.entry)) events += 1;
      if (hasTriggeredSpecialOrGoal(item.entry) || hasAnySpecialMarker(item.markers)) {
        withMarkers += 1;
      }
    }
    return {
      all: enrichedConsecutive.length,
      events,
      withMarkers,
    };
  }, [enrichedConsecutive]);

  const visibleItems = useMemo(() => {
    const filtered = enrichedConsecutive.filter((item) => {
      if (filterMode === 'EVENTS') return hasTriggeredSpecialOrGoal(item.entry);
      if (filterMode === 'WITH_MARKERS') {
        return hasTriggeredSpecialOrGoal(item.entry) || hasAnySpecialMarker(item.markers);
      }
      return true;
    });
    return orderMode === 'CONSECUTIVE' ? filtered : [...filtered].reverse();
  }, [enrichedConsecutive, filterMode, orderMode]);

  if (!isOpen) return null;

  const homeTotals = specialTotals?.home;
  const awayTotals = specialTotals?.away;

  const abilityRows: Array<{
    key: 'volley' | 'keeper' | 'defender' | 'longShot' | 'action';
    label: string;
    colorClass: string;
    homeAssigned: number;
    awayAssigned: number;
    homeRemaining: number | undefined;
    awayRemaining: number | undefined;
  }> = [
    {
      key: 'volley',
      label: 'Tiro al Volo (×2)',
      colorClass: 'text-lime-300',
      homeAssigned: homeTotals?.volley ?? 0,
      awayAssigned: awayTotals?.volley ?? 0,
      homeRemaining: specialCounts?.homeVolleyRemaining,
      awayRemaining: specialCounts?.awayVolleyRemaining,
    },
    {
      key: 'keeper',
      label: 'Portiere Imbattibile',
      colorClass: 'text-sky-300',
      homeAssigned: homeTotals?.keeper ?? 0,
      awayAssigned: awayTotals?.keeper ?? 0,
      homeRemaining: specialCounts?.homeKeeperRemaining,
      awayRemaining: specialCounts?.awayKeeperRemaining,
    },
    {
      key: 'defender',
      label: 'Difensore Feroce',
      colorClass: 'text-purple-300',
      homeAssigned: homeTotals?.defender ?? 0,
      awayAssigned: awayTotals?.defender ?? 0,
      homeRemaining: specialCounts?.homeDefenderRemaining,
      awayRemaining: specialCounts?.awayDefenderRemaining,
    },
    {
      key: 'longShot',
      label: 'Tiro dalla Distanza',
      colorClass: 'text-red-300',
      homeAssigned: homeTotals?.longShot ?? 0,
      awayAssigned: awayTotals?.longShot ?? 0,
      homeRemaining: specialCounts?.homeLongShotRemaining,
      awayRemaining: specialCounts?.awayLongShotRemaining,
    },
    {
      key: 'action',
      label: 'Azione (3 estr.)',
      colorClass: 'text-orange-300',
      homeAssigned: homeTotals?.action ?? 0,
      awayAssigned: awayTotals?.action ?? 0,
      homeRemaining: specialCounts?.homeActionRemaining,
      awayRemaining: specialCounts?.awayActionRemaining,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-log-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-[#111B27] border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-800 bg-[#0D1520] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ClipboardList className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2
                id="match-log-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-white leading-tight truncate"
              >
                Riepilogo Incontro · Estrazioni e Abilità
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 font-mono truncate">
                {matchSubtitle} · Turno {turnCount}/{totalTurns}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi riepilogo incontro"
            className="p-2 rounded-lg border border-slate-700 bg-[#111B27] hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
          {/* Scoreboard + Assigned Special Abilities Table */}
          <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-3 sm:p-4 space-y-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
              <div className="flex items-center gap-2 min-w-0">
                <CountryFlag
                  code={leftTeam.code}
                  name={leftTeam.name}
                  className="w-7 h-5 ring-1 ring-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-amber-200 truncate">
                    {leftName}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-mono text-slate-400">
                    {leftTeam.code} · Linea Goal {leftDefensiveLimit}–{leftDefensiveLimit + 1}
                  </div>
                </div>
              </div>

              <div className="text-center px-2">
                <div className="font-display text-2xl sm:text-4xl font-extrabold tabular-nums text-white leading-none">
                  {score.left} <span className="text-slate-600">-</span> {score.right}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 min-w-0 text-right">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-sky-200 truncate">
                    {rightName}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-mono text-slate-400">
                    {rightTeam.code} · Linea Goal {rightDefensiveLimit}–{rightDefensiveLimit + 1}
                  </div>
                </div>
                <CountryFlag
                  code={rightTeam.code}
                  name={rightTeam.name}
                  className="w-7 h-5 ring-1 ring-white/20 shrink-0"
                />
              </div>
            </div>

            {specialTotals && (
              <div className="pt-2.5 border-t border-slate-800/80">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Abilità Speciali Assegnate nell’Incontro
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {abilityRows.map((row) => (
                    <div
                      key={row.key}
                      className="rounded-lg border border-slate-800/90 bg-[#111B27] px-2.5 py-2 text-[11px]"
                    >
                      <div className={`font-semibold truncate ${row.colorClass}`}>
                        {row.label}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums text-slate-300">
                        <span>
                          {leftTeam.code}:{' '}
                          <strong className="text-white">{row.homeAssigned}</strong>
                          {row.homeRemaining !== undefined && (
                            <span className="text-slate-400"> ({row.homeRemaining} rim.)</span>
                          )}
                        </span>
                        <span>
                          {rightTeam.code}:{' '}
                          <strong className="text-white">{row.awayAssigned}</strong>
                          {row.awayRemaining !== undefined && (
                            <span className="text-slate-400"> ({row.awayRemaining} rim.)</span>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Filter & Order Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  filterMode === 'ALL'
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-[#0D1520] text-slate-300 hover:bg-slate-800'
                }`}
              >
                Tutte ({countsByFilter.all})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('EVENTS')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  filterMode === 'EVENTS'
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-[#0D1520] text-slate-300 hover:bg-slate-800'
                }`}
              >
                Goal &amp; Abilità scattate ({countsByFilter.events})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('WITH_MARKERS')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  filterMode === 'WITH_MARKERS'
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-[#0D1520] text-slate-300 hover:bg-slate-800'
                }`}
              >
                Con Abilità in campo ({countsByFilter.withMarkers})
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setOrderMode((prev) =>
                  prev === 'CONSECUTIVE' ? 'RECENT' : 'CONSECUTIVE'
                )
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700/80 bg-[#0D1520] hover:bg-slate-800 text-xs font-mono font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              <ArrowDownUp className="w-3.5 h-3.5 text-amber-400" />
              {orderMode === 'CONSECUTIVE' ? 'Ordine: 1 → N Consecutivo' : 'Ordine: N → 1 Recenti'}
            </button>
          </div>

          {/* Vertical Consecutive List of Extractions */}
          {visibleItems.length === 0 ? (
            <div className="bg-[#0D1520] border border-slate-800 rounded-xl p-6 text-center text-xs sm:text-sm text-slate-400">
              {entries.length === 0
                ? 'Nessuna estrazione ancora effettuata. Premi Estrai Numero per registrare ogni turno in sequenza.'
                : 'Nessun turno corrisponde al filtro selezionato.'}
            </div>
          ) : (
            <div className="space-y-2">
              {visibleItems.map(({ entry, markers, scoreAfter }) => {
                const actingCode =
                  entry.direction === 'RIGHT' ? leftTeam.code : rightTeam.code;
                const activeOnPitch: string[] = [];
                if (markers?.volleyCell !== null && markers?.volleyCell !== undefined) {
                  activeOnPitch.push(
                    `Volo ${Math.abs(markers.volleyCell)} (${
                      markers.volleyCell > 0 ? leftTeam.code : rightTeam.code
                    })`
                  );
                }
                if (markers?.keeperSaveGoalSide) {
                  const ownerCode =
                    markers.keeperSaveGoalSide === 'LEFT'
                      ? leftTeam.code
                      : rightTeam.code;
                  activeOnPitch.push(
                    `Portiere ${markers.keeperStep ? `${markers.keeperStep}/3 ` : ''}(${ownerCode})`
                  );
                }
                if (markers?.defenderCell !== null && markers?.defenderCell !== undefined) {
                  const ownerCode =
                    markers.defenderCell < 0 ? leftTeam.code : rightTeam.code;
                  activeOnPitch.push(
                    `Difensore ${Math.abs(markers.defenderCell)} ${
                      markers.defenderStep ? `${markers.defenderStep}/3 ` : ''
                    }(${ownerCode})`
                  );
                }
                if (markers?.longShotCell !== null && markers?.longShotCell !== undefined) {
                  activeOnPitch.push(
                    `Missile ${Math.abs(markers.longShotCell)} (${
                      markers.longShotCell > 0 ? leftTeam.code : rightTeam.code
                    })`
                  );
                }
                if (markers?.actionCell !== null && markers?.actionCell !== undefined) {
                  activeOnPitch.push(
                    `Azione ${Math.abs(markers.actionCell)} (${
                      markers.actionCell < 0 ? leftTeam.code : rightTeam.code
                    })`
                  );
                }

                const turnBadgeClass = entry.goalBy
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : entry.isBetBonus
                  ? 'bg-red-500 text-white border-red-400'
                  : entry.isRecordBonus
                  ? 'bg-yellow-300 text-slate-950 border-yellow-200'
                  : entry.isBonus
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                  : entry.actionTriggered || entry.actionInterrupted
                  ? 'bg-orange-500/20 text-orange-200 border-orange-400/50'
                  : 'bg-slate-800 text-slate-200 border-slate-700';

                return (
                  <div
                    key={entry.turn}
                    className={`rounded-xl border px-3 py-2.5 transition-colors ${
                      entry.goalBy
                        ? 'bg-amber-500/10 border-amber-400/55'
                        : hasTriggeredSpecialOrGoal(entry)
                        ? 'bg-[#0D1520] border-slate-700'
                        : 'bg-[#0D1520]/80 border-slate-800/90'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      {/* Left: Turn + Team + Direction + Drawn Value */}
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center min-w-[40px] px-2 py-0.5 rounded-md border font-mono text-xs font-extrabold tabular-nums ${turnBadgeClass}`}
                        >
                          #{entry.turn}
                        </span>

                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-white">
                          <span
                            className={
                              entry.direction === 'RIGHT'
                                ? 'text-amber-300'
                                : 'text-sky-300'
                            }
                          >
                            {actingCode}
                          </span>
                          {entry.direction === 'RIGHT' ? (
                            <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          ) : (
                            <ArrowLeft className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          )}
                        </span>

                        <span className="font-mono text-xs text-slate-200">
                          Estratto{' '}
                          <strong className="text-amber-300 text-sm">{entry.value}</strong>
                          {entry.volleyTriggered && (
                            <span className="text-lime-300 font-bold">
                              {' '}
                              → ×2 = {entry.effectiveValue ?? entry.value * 2}
                            </span>
                          )}
                        </span>

                        <span className="font-mono text-[11px] text-slate-400">
                          ({formatPitchPos(entry.from)} → {formatPitchPos(entry.to)})
                        </span>
                      </div>

                      {/* Right: Turn type / Goal score */}
                      <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                        {entry.isBetBonus && (
                          <span className="px-1.5 py-0.5 rounded bg-red-500/25 border border-red-400/50 text-[10px] font-mono font-bold text-red-200">
                            ★ {entry.betMode === 'PENALTY' ? 'Danno Scommessa' : 'Bonus Scommessa'}
                          </span>
                        )}
                        {entry.isRecordBonus && (
                          <span className="px-1.5 py-0.5 rounded bg-yellow-400/20 border border-yellow-300/60 text-[10px] font-mono font-bold text-yellow-200">
                            ★ Bonus Primato
                          </span>
                        )}
                        {entry.isBonus && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/45 text-[10px] font-mono font-bold text-emerald-300">
                            ★ Bonus Punti
                          </span>
                        )}
                        {entry.goalBy && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono text-[11px] font-extrabold">
                            <Trophy className="w-3 h-3 shrink-0" />
                            GOAL {entry.goalBy === 'LEFT' ? leftTeam.code : rightTeam.code} ({scoreAfter.left}-{scoreAfter.right})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Triggered Special Events */}
                    {(entry.volleyTriggered ||
                      entry.defenderCleared ||
                      entry.keeperSaved ||
                      entry.longShotTriggered ||
                      entry.actionTriggered ||
                      entry.actionInterrupted) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        {entry.volleyTriggered && (
                          <span className="px-2 py-0.5 rounded border border-lime-400/45 bg-lime-500/15 text-lime-200 font-semibold">
                            ⚡ Tiro al Volo ×2
                          </span>
                        )}
                        {entry.defenderCleared && (
                          <span className="px-2 py-0.5 rounded border border-purple-400/45 bg-purple-500/15 text-purple-200 font-semibold">
                            🐕 Difensore Feroce · Spazzata da casella{' '}
                            {entry.defenderCellHit != null
                              ? Math.abs(entry.defenderCellHit)
                              : Math.abs(entry.to)}
                          </span>
                        )}
                        {entry.keeperSaved && (
                          <span className="px-2 py-0.5 rounded border border-sky-400/45 bg-sky-500/15 text-sky-200 font-semibold">
                            🧤 Portiere Imbattibile · Respinta a {formatPitchPos(entry.to)}
                          </span>
                        )}
                        {entry.longShotTriggered && (
                          <span className="px-2 py-0.5 rounded border border-red-400/45 bg-red-500/15 text-red-200 font-semibold">
                            🚀 Tiro dalla Distanza · Missile casella{' '}
                            {entry.longShotCellHit != null
                              ? Math.abs(entry.longShotCellHit)
                              : Math.abs(entry.to)}
                          </span>
                        )}
                        {entry.actionTriggered && (
                          <span className="px-2 py-0.5 rounded border border-orange-400/50 bg-orange-500/15 text-orange-200 font-semibold">
                            ⏩ Azione per{' '}
                            {(entry.actionCellHit ?? entry.to) < 0
                              ? leftTeam.code
                              : rightTeam.code}{' '}
                            · 3 estrazioni consecutive da casella{' '}
                            {Math.abs(entry.actionCellHit ?? entry.to)}
                          </span>
                        )}
                        {entry.actionInterrupted && (
                          <span className="px-2 py-0.5 rounded border border-rose-400/50 bg-rose-500/15 text-rose-200 font-semibold">
                            ⛔ Azione interrotta dalla difesa
                          </span>
                        )}
                      </div>
                    )}

                    {/* Active Special Abilities on Pitch during this extraction */}
                    {activeOnPitch.length > 0 && (
                      <div className="mt-1.5 text-[10px] sm:text-[11px] font-mono text-slate-400">
                        <span className="text-slate-500">Abilità in campo:</span>{' '}
                        {activeOnPitch.join(' · ')}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
