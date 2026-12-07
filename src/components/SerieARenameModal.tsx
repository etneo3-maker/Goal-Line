import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Edit3, Lock, RotateCcw, Search, Sparkles, X } from 'lucide-react';
import { getTeamByCode, Team } from '../data/teams';
import {
  getNewlyPromotedToSerieACodes,
  MultiSeriesSeasonState,
  sanitizeCustomTeamName,
} from '../utils/championship';
import { CountryFlag } from './CountryFlag';

interface SerieARenameModalProps {
  open: boolean;
  season: MultiSeriesSeasonState;
  isFirstUsePrompt?: boolean;
  onSaveNames: (updates: Record<string, string | null>) => void;
  onClose: () => void;
}

export const SerieARenameModal: React.FC<SerieARenameModalProps> = ({
  open,
  season,
  isFirstUsePrompt = false,
  onSaveNames,
  onClose,
}) => {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [showOtherSerieA, setShowOtherSerieA] = useState(season.seasonNumber <= 1);

  const promotedCodes = useMemo(
    () => getNewlyPromotedToSerieACodes(season),
    [season]
  );
  const promotedSet = useMemo(() => new Set(promotedCodes), [promotedCodes]);

  const serieATeams = useMemo<Team[]>(
    () => season.rosters[1].map((code) => getTeamByCode(code)),
    [season.rosters]
  );

  useEffect(() => {
    if (!open) return;
    const initial: Record<string, string> = {};
    for (const code of season.rosters[1]) {
      initial[code] = season.customTeamNames?.[code] ?? '';
    }
    setDrafts(initial);
    setSearchQuery('');
    setShowOtherSerieA(season.seasonNumber <= 1 || promotedCodes.length === 0);
  }, [open, season.rosters, season.customTeamNames, season.seasonNumber, promotedCodes.length]);

  const promotedTeams = useMemo(
    () => serieATeams.filter((t) => promotedSet.has(t.code)),
    [serieATeams, promotedSet]
  );

  const returningTeams = useMemo(
    () => serieATeams.filter((t) => !promotedSet.has(t.code)),
    [serieATeams, promotedSet]
  );

  const filterList = (list: Team[]) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((t) => {
      const custom = (drafts[t.code] ?? '').toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        custom.includes(q)
      );
    });
  };

  const filteredPromoted = filterList(promotedTeams);
  const filteredReturning = filterList(returningTeams);

  const customizedPreviewCount = useMemo(() => {
    let count = 0;
    for (const t of serieATeams) {
      if (sanitizeCustomTeamName(t.code, drafts[t.code])) {
        count += 1;
      }
    }
    return count;
  }, [drafts, serieATeams]);

  if (!open) return null;

  const isPromotionSeason = season.seasonNumber >= 2 && promotedTeams.length > 0;

  const handleSave = () => {
    const updates: Record<string, string | null> = {};
    for (const t of serieATeams) {
      updates[t.code] = sanitizeCustomTeamName(t.code, drafts[t.code]);
    }
    onSaveNames(updates);
    onClose();
  };

  const renderTeamRow = (team: Team, isNewlyPromoted: boolean) => {
    const draftVal = drafts[team.code] ?? '';
    const sanitized = sanitizeCustomTeamName(team.code, draftVal);
    const hasCustom = Boolean(sanitized);

    return (
      <div
        key={team.code}
        className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isNewlyPromoted
            ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
            : hasCustom
            ? 'border-amber-400/45 bg-amber-500/[0.05]'
            : 'border-slate-800 bg-[#0D1520]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <CountryFlag
            code={team.code}
            name={sanitized ?? team.name}
            className="w-8 h-5 ring-1 ring-white/20 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-bold text-white truncate">
                {team.name}
              </span>
              <span className="font-mono text-[11px] font-semibold text-amber-300">
                ({team.code})
              </span>
              {isNewlyPromoted && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-mono font-bold text-emerald-300">
                  <ArrowUpRight className="w-3 h-3" />
                  Promossa in A
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              Rank #{team.rank} · {hasCustom ? `Nuovo nome: ${sanitized}` : 'Nome originale attivo'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:w-80 shrink-0">
          <input
            type="text"
            maxLength={30}
            value={draftVal}
            onChange={(e) =>
              setDrafts((prev) => ({
                ...prev,
                [team.code]: e.target.value,
              }))
            }
            placeholder={`Nuovo nome per ${team.name}...`}
            aria-label={`Modifica nome per ${team.name}`}
            className="w-full px-3 py-2 rounded-lg bg-[#091019] border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          {draftVal.trim().length > 0 && (
            <button
              type="button"
              onClick={() =>
                setDrafts((prev) => ({
                  ...prev,
                  [team.code]: '',
                }))
              }
              title={`Ripristina nome originale (${team.name})`}
              className="p-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white shrink-0 cursor-pointer"
              aria-label={`Ripristina ${team.name}`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="serie-a-rename-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#111B27] border border-amber-400/50 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-[#0D1520]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
              <h2
                id="serie-a-rename-title"
                className="font-display text-xl sm:text-2xl font-extrabold text-white"
              >
                {isPromotionSeason
                  ? `Nuove Promosse in Serie A · Stagione ${season.seasonNumber}`
                  : `Personalizza Nomi Squadre di Serie A · Stagione ${season.seasonNumber}`}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
              {isPromotionSeason ? (
                <>
                  Le squadre promosse hanno conquistato l’accesso alla{' '}
                  <strong className="text-amber-300">Serie A</strong> e possono ora cambiare nome. Le
                  squadre già rinominate in passato mantengono il nome scelto anche nelle altre serie.
                </>
              ) : (
                <>
                  {isFirstUsePrompt
                    ? 'Al primo utilizzo puoi rinominare subito le squadre di Serie A, così arriveranno già personalizzate alle Coppe.'
                    : 'Modifica a piacere i nomi delle squadre di Serie A.'}{' '}
                  Se preferisci, potrai comunque cambiare il nome anche al momento di accesso alle{' '}
                  <strong className="text-amber-300">Coppe</strong> qualora non lo abbia fatto prima.
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rule Strip + Search */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-800/80 space-y-2.5 bg-[#111B27]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-amber-200 font-medium">
              <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              Soltanto con l’accesso alla Serie A è consentito il cambio Nome.
            </span>
            <span className="font-mono text-slate-300 tabular-nums">
              Personalizzate in Serie A:{' '}
              <strong className="text-amber-300">{customizedPreviewCount}/20</strong>
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca squadra di Serie A, sigla o nuovo nome..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0D1520] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {/* Scrollable Team List */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {isPromotionSeason && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-emerald-300 flex items-center gap-1.5">
                  <ArrowUpRight className="w-4 h-4" />
                  Squadre Promosse in Serie A ({promotedTeams.length})
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  Sbloccate per questa stagione
                </span>
              </div>
              {filteredPromoted.length > 0 ? (
                <div className="space-y-2">
                  {filteredPromoted.map((t) => renderTeamRow(t, true))}
                </div>
              ) : (
                <div className="text-xs text-slate-400 py-2">
                  Nessuna promossa corrisponde alla ricerca.
                </div>
              )}
            </div>
          )}

          {returningTeams.length > 0 && (
            <div className="space-y-2.5">
              {isPromotionSeason ? (
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setShowOtherSerieA((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-amber-300 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                    {showOtherSerieA
                      ? `Nascondi le altre ${returningTeams.length} squadre di Serie A`
                      : `Mostra anche le altre ${returningTeams.length} squadre di Serie A`}
                  </button>
                </div>
              ) : null}

              {(showOtherSerieA || !isPromotionSeason) && (
                <div className="space-y-2">
                  {filteredReturning.map((t) => renderTeamRow(t, false))}
                  {filteredReturning.length === 0 && (
                    <div className="text-xs text-slate-400 py-2">
                      Nessuna squadra corrisponde alla ricerca.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-800 bg-[#0D1520] flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Minimo 2 caratteri per nome · Lascia vuoto per mantenere il nome originale.
          </span>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              {isFirstUsePrompt ? 'Fallo più tardi' : 'Chiudi'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Salva Nomi Serie A
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
