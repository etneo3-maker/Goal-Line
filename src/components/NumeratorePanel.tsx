import React from 'react';

export interface NumeratoreTile {
  id: number;
  value: number; // 0..9
  drawn: boolean;
  drawnAtTurn: number | null;
}

export interface NumeratoreRecordBonusTile {
  side: 'LEFT' | 'RIGHT';
  teamCode: string;
  drawn: boolean;
  value: number | null;
  turn: number | null;
  isJustDrawn: boolean;
}

export interface NumeratoreBetBonusTile {
  id: string;
  side: 'LEFT' | 'RIGHT';
  attackingTeamCode: string;
  sourceTeamCode: string;
  mode: 'BONUS' | 'PENALTY';
  drawn: boolean;
  value: number | null;
  turn: number | null;
  isJustDrawn: boolean;
}

interface NumeratorePanelProps {
  tiles: NumeratoreTile[];
  lastDrawnTileId: number | null;
  extraPlaysSummary?: string | null;
  recordBonusTiles?: NumeratoreRecordBonusTile[];
  betBonusTiles?: NumeratoreBetBonusTile[];
}

const NUMBERS_1_TO_9 = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const NumeratorePanel: React.FC<NumeratorePanelProps> = ({
  tiles,
  lastDrawnTileId,
  extraPlaysSummary,
  recordBonusTiles = [],
  betBonusTiles = [],
}) => {
  const totalTiles = tiles.length;
  const zeroTiles = tiles.filter((t) => t.value === 0);
  const zeroRemaining = zeroTiles.filter((t) => !t.drawn).length;
  const totalRemaining = tiles.filter((t) => !t.drawn).length;
  const recordBonusRemaining = recordBonusTiles.filter((r) => !r.drawn).length;
  const recordBonusDrawn = recordBonusTiles.length - recordBonusRemaining;
  const betBonusRemaining = betBonusTiles.filter((b) => !b.drawn).length;
  const betBonusDrawn = betBonusTiles.length - betBonusRemaining;

  return (
    <section
      aria-label="Numeratore"
      className="bg-[#111B27] border border-slate-800/90 rounded-xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-wide text-slate-100">
            Numeratore ({totalTiles} Numeri
            {recordBonusTiles.length > 0 ? (
              <span className="text-yellow-300">
                {' '}
                + {recordBonusTiles.length} Bonus Primato
              </span>
            ) : null}
            {betBonusTiles.length > 0 ? (
              <span className="text-red-400">
                {' '}
                + {betBonusTiles.length} Scommesse
              </span>
            ) : null}
            )
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            8× numeri da 1 a 9 · {zeroTiles.length}× numero 0 · Le caselle spente sono già state estratte
            {extraPlaysSummary ? (
              <span className="text-emerald-300 font-medium"> · {extraPlaysSummary}</span>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-slate-300 tabular-nums">
          <span>
            Rimasti:{' '}
            <strong className="text-amber-400">
              {totalRemaining + recordBonusRemaining + betBonusRemaining}
            </strong>
            /{totalTiles + recordBonusTiles.length + betBonusTiles.length}
          </span>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <span>
            Estratti:{' '}
            <strong className="text-slate-100">
              {totalTiles - totalRemaining + recordBonusDrawn + betBonusDrawn}
            </strong>
          </span>
        </div>
      </div>

      {/* Dedicated Yellow Record Bonus Extractions (Championships only) */}
      {recordBonusTiles.length > 0 && (
        <div className="mb-4 bg-yellow-400/10 border border-yellow-400/50 rounded-lg p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-yellow-200 flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-yellow-300" />
              Estrazioni Bonus Albo dei Record (Solo Campionato)
            </span>
            <span className="text-[11px] font-mono text-yellow-300/90">
              +1 estrazione gialla per chi è 1° nell’Albo dei Record
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {recordBonusTiles.map((rb) => (
              <div
                key={`${rb.side}-${rb.teamCode}`}
                title={
                  rb.drawn
                    ? `Bonus Primato ${rb.teamCode}: estratto ${rb.value} al turno ${rb.turn}`
                    : `Bonus Primato ${rb.teamCode}: +1 estrazione gialla disponibile`
                }
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-150 ${
                  rb.isJustDrawn
                    ? 'bg-yellow-300 border-yellow-200 text-slate-950 ring-2 ring-yellow-200 shadow-lg shadow-yellow-400/30'
                    : rb.drawn
                    ? 'bg-yellow-400/85 border-yellow-300 text-slate-950 shadow-sm'
                    : 'bg-yellow-400/15 border-yellow-300/70 text-yellow-100'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded flex items-center justify-center font-mono text-sm font-extrabold tabular-nums ${
                    rb.drawn
                      ? 'bg-slate-950/15 border border-slate-950/25 text-slate-950'
                      : 'bg-yellow-300 text-slate-950'
                  }`}
                >
                  {rb.drawn ? rb.value : '★'}
                </div>
                <div className="text-xs leading-tight">
                  <div className="font-bold">
                    {rb.teamCode} · Bonus Primato
                  </div>
                  <div
                    className={`font-mono text-[11px] ${
                      rb.drawn ? 'text-slate-900 font-semibold' : 'text-yellow-200/90'
                    }`}
                  >
                    {rb.drawn
                      ? `Estratto ${rb.value} (Turno ${rb.turn})`
                      : 'Estrazione gialla pronta'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dedicated Red Calcio Scommesse Extractions (Championships only) */}
      {betBonusTiles.length > 0 && (
        <div className="mb-4 bg-red-500/10 border border-red-500/50 rounded-lg p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-red-200 flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500" />
              Estrazioni Calcio Scommesse · Colore Rosso (Solo Campionato)
            </span>
            <span className="text-[11px] font-mono text-red-300/90">
              Bonus vittoria (3 gare) o danno sconfitta (5 gare)
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {betBonusTiles.map((bt) => (
              <div
                key={bt.id}
                title={
                  bt.drawn
                    ? `Scommessa ${bt.attackingTeamCode}: estratto ${bt.value} al turno ${bt.turn}`
                    : `Scommessa ${bt.attackingTeamCode}: estrazione rossa disponibile`
                }
                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all duration-150 ${
                  bt.isJustDrawn
                    ? 'bg-red-500 border-red-200 text-white ring-2 ring-red-200 shadow-lg shadow-red-500/35'
                    : bt.drawn
                    ? 'bg-red-600/80 border-red-400 text-white shadow-sm'
                    : 'bg-red-500/15 border-red-400/70 text-red-100'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded flex items-center justify-center font-mono text-sm font-extrabold tabular-nums ${
                    bt.drawn
                      ? 'bg-slate-950/25 border border-white/25 text-white'
                      : 'bg-red-500 text-white'
                  }`}
                >
                  {bt.drawn ? bt.value : '★'}
                </div>
                <div className="text-xs leading-tight">
                  <div className="font-bold">
                    {bt.attackingTeamCode} ·{' '}
                    {bt.mode === 'PENALTY'
                      ? `Danno ${bt.sourceTeamCode}`
                      : 'Bonus Scommessa'}
                  </div>
                  <div
                    className={`font-mono text-[11px] ${
                      bt.drawn ? 'text-red-100 font-semibold' : 'text-red-200/90'
                    }`}
                  >
                    {bt.drawn
                      ? `Estratto ${bt.value} (Turno ${bt.turn})`
                      : 'Estrazione rossa pronta'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Layout: 18x Zero block + 9x (8-tile) blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Zero Pool (18 tiles) */}
        <div className="lg:col-span-4 bg-[#0D1520] border border-slate-800/80 rounded-lg p-3">
          <div className="flex items-center justify-between text-xs mb-2.5">
            <span className="font-semibold text-slate-200">Zero (×{zeroTiles.length})</span>
            <span className="font-mono tabular-nums text-slate-400">
              {zeroRemaining}/{zeroTiles.length}
            </span>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-9 lg:grid-cols-6 gap-1.5">
            {zeroTiles.map((tile) => {
              const isJustDrawn = tile.id === lastDrawnTileId;
              return (
                <div
                  key={tile.id}
                  title={
                    tile.drawn
                      ? `0 estratto al turno ${tile.drawnAtTurn}`
                      : '0 disponibile'
                  }
                  className={`h-7 rounded flex items-center justify-center font-mono text-xs sm:text-sm font-bold tabular-nums transition-all duration-150 ${
                    isJustDrawn
                      ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300 shadow'
                      : tile.drawn
                      ? 'bg-slate-900/70 text-slate-600 border border-slate-800/70 line-through'
                      : 'bg-slate-800/90 text-slate-200 border border-slate-700/80'
                  }`}
                >
                  0
                </div>
              );
            })}
          </div>
        </div>

        {/* Numbers 1..9 (8 tiles each) */}
        <div className="lg:col-span-8 grid grid-cols-3 sm:grid-cols-9 gap-2">
          {NUMBERS_1_TO_9.map((num) => {
            const numTiles = tiles.filter((t) => t.value === num);
            const remaining = numTiles.filter((t) => !t.drawn).length;

            return (
              <div
                key={num}
                className="bg-[#0D1520] border border-slate-800/80 rounded-lg p-2 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-display text-base font-bold text-slate-100 leading-none">
                    {num}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">
                    {remaining}/{numTiles.length}
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-2 gap-1">
                  {numTiles.map((tile) => {
                    const isJustDrawn = tile.id === lastDrawnTileId;
                    return (
                      <div
                        key={tile.id}
                        title={
                          tile.drawn
                            ? `${num} estratto al turno ${tile.drawnAtTurn}`
                            : `${num} disponibile`
                        }
                        className={`h-6 rounded flex items-center justify-center font-mono text-[11px] font-bold tabular-nums transition-all duration-150 ${
                          isJustDrawn
                            ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300 shadow'
                            : tile.drawn
                            ? 'bg-slate-900/70 text-slate-600 border border-slate-800/70 line-through'
                            : 'bg-emerald-950/70 text-emerald-200 border border-emerald-700/50'
                        }`}
                      >
                        {num}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
