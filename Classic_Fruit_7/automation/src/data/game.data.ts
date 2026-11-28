/**
 * Static rules of Classic Fruit 7, from paytable-rules/config.json, the Paytable payline pictures
 * and 70 live spins (all matched this oracle, 2026-11-28).
 */
export const Sym = { SEVEN: 1, MELON: 2, GRAPE: 3, PLUM: 4, ORANGE: 5, LEMON: 6, CHERRY: 7, BELL: 8 } as const;

/** domination levels returned in 4110.setting; total bet = domination x 5 lines. */
export const DOMINATIONS = [0.02, 0.04, 0.06, 0.08, 0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 50, 100, 150, 200] as const;
export const LINES = 5;

/** symbol -> hits -> multiple of domination. */
export const PAYTABLE: Record<number, Record<number, number>> = {
  [Sym.SEVEN]: { 3: 100, 4: 1000, 5: 5000 },
  [Sym.MELON]: { 3: 50, 4: 200, 5: 500 },
  [Sym.GRAPE]: { 3: 50, 4: 200, 5: 500 },
  [Sym.PLUM]: { 3: 20, 4: 50, 5: 200 },
  [Sym.ORANGE]: { 3: 20, 4: 50, 5: 200 },
  [Sym.LEMON]: { 3: 20, 4: 50, 5: 200 },
  [Sym.CHERRY]: { 2: 5, 3: 20, 4: 50, 5: 200 },
};
/** Scatter (bell) pays anywhere. */
export const SCATTER_PAY: Record<number, number> = { 3: 10, 4: 50, 5: 250 };

/** Board = 15 cells, 3 rows x 5 reels, row-major. */
export const PAYLINES: Record<number, readonly number[]> = {
  1: [5, 6, 7, 8, 9],
  2: [0, 1, 2, 3, 4],
  3: [10, 11, 12, 13, 14],
  4: [0, 6, 12, 8, 4],
  5: [10, 6, 2, 8, 14],
};
export const AUTO_SPIN_OPTIONS = [5, 10, 25, 50, 100] as const;
export const GameStatus = { NORMAL: 654 } as const;

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export const totalBetOf = (domination: number) => round2(domination * LINES);

export interface LineWin {
  line: number;
  symbol: number;
  hits: number;
  win: number;
}

export interface Evaluation {
  lines: LineWin[];
  scatterHits: number;
  scatterCells: number[];
  scatterWin: number;
  totalWin: number;
}

export function evaluate(board: number[], domination: number): Evaluation {
  const lines: LineWin[] = [];
  for (const [line, cells] of Object.entries(PAYLINES)) {
    const symbol = board[cells[0]];
    let hits = 1;
    while (hits < cells.length && board[cells[hits]] === symbol) hits++;
    const pay = PAYTABLE[symbol]?.[hits];
    if (pay) lines.push({ line: Number(line), symbol, hits, win: round2(pay * domination) });
  }
  const scatterCells = board.flatMap((s, i) => (s === Sym.BELL ? [i] : []));
  const scatterWin = round2((SCATTER_PAY[Math.min(scatterCells.length, 5)] ?? 0) * domination);
  const totalWin = round2(lines.reduce((sum, w) => sum + w.win, scatterWin));
  return { lines, scatterHits: scatterCells.length, scatterCells, scatterWin, totalWin };
}

/** No win: reel 1 shares no symbol with reel 2, and there is no bell. */
export const LOSING_BOARD = [2, 5, 2, 5, 2, 3, 6, 3, 6, 3, 4, 1, 4, 1, 4];

export function boardWith(cells: Record<number, number>): number[] {
  const board = [...LOSING_BOARD];
  for (const [index, symbol] of Object.entries(cells)) board[Number(index)] = symbol;
  return board;
}

/** Board where the first `hits` cells of one payline hold the symbol. */
export function lineBoard(line: number, symbol: number, hits = 3): number[] {
  return boardWith(Object.fromEntries(PAYLINES[line].slice(0, hits).map((cell) => [cell, symbol])));
}
