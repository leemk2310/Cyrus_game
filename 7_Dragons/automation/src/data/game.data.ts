/**
 * Static game rules of 7 Dragons (Requirements_7Dragons.md sections 2-4) and the payout oracle.
 */
export const Sym = {
  EMPTY: 0, WILD: 1, PHOENIX: 2, LION: 3, FISH: 4, TURTLE: 5, ANGPOW: 6,
  A: 7, K: 8, Q: 9, J: 10, TEN: 11, NINE: 12, SCATTER: 13,
} as const;

/** Credits paid per way for 3 / 4 / 5 of a kind. Wild has no value of its own (PO, Q3). */
export const PAYTABLE: Record<number, Record<number, number>> = {
  2: { 3: 50, 4: 100, 5: 1000 },
  3: { 3: 35, 4: 100, 5: 800 },
  4: { 3: 30, 4: 100, 5: 800 },
  5: { 3: 20, 4: 50, 5: 300 },
  6: { 3: 15, 4: 35, 5: 300 },
  7: { 3: 10, 4: 30, 5: 200 },
  8: { 3: 10, 4: 20, 5: 200 },
  9: { 3: 10, 4: 15, 5: 100 },
  10: { 3: 10, 4: 15, 5: 100 },
  11: { 3: 5, 4: 15, 5: 100 },
  12: { 3: 5, 4: 10, 5: 100 },
};

/** Scatter pays this multiple of the total bet. */
export const SCATTER_PAY: Record<number, number> = { 3: 2, 4: 5, 5: 20 };

/** 4110.setting.domination. Total bet = domination x CREDIT. */
export const DOMINATIONS = [0.02, 0.04, 0.06, 0.08, 0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 50, 100, 150, 200] as const;
export const CREDIT = 30;
export const LINES = 243;
export const TOTAL_BETS = [0.6, 1.2, 1.8, 2.4, 3, 6, 12, 18, 24, 30, 60, 1500, 3000, 4500, 6000] as const;

export const AUTO_SPIN_OPTIONS = [5, 10, 25, 50, 100] as const;

export const GameStatus = { FREE_GAME: 653, NORMAL: 654 } as const;

export interface Dragon {
  /** fgOptnNo sent in command 999 (also the box index, top to bottom). */
  option: number;
  name: string;
  spins: number;
  multipliers: number[];
}

/** The 6 fixed picks. Option 3 (Mystery) resolves to one of these on the server. */
export const DRAGONS: Dragon[] = [
  { option: 0, name: 'Bạc', spins: 25, multipliers: [2, 3, 5] },
  { option: 1, name: 'Đỏ', spins: 20, multipliers: [3, 5, 8] },
  { option: 2, name: 'Đen', spins: 15, multipliers: [5, 8, 10] },
  { option: 4, name: 'Xanh dương', spins: 13, multipliers: [8, 10, 15] },
  { option: 5, name: 'Vàng', spins: 10, multipliers: [10, 15, 30] },
  { option: 6, name: 'Xanh lá', spins: 6, multipliers: [15, 30, 40] },
];
export const MYSTERY_OPTION = 3;

export const REELS = 5;

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function reelOf(index: number): number {
  return index % REELS;
}

/**
 * Board indexes in play on a reel. The board is 4 rows x 5 reels, row-major: row 0 (index 0-4)
 * is the extra cell used only by reels 2-4 during Free Games.
 */
export function activeCells(reel: number, freeGame: boolean): number[] {
  const rows = freeGame && reel >= 1 && reel <= 3 ? [0, 1, 2, 3] : [1, 2, 3];
  return rows.map((row) => row * REELS + reel);
}

export interface ExpectedWay {
  symbol: number;
  hits: number;
  ways: number;
  /** Win before any multiplier. */
  baseWin: number;
  /** Every winning cell (symbol or Wild). */
  cells: number[];
  wildCells: number[];
}

export interface Evaluation {
  ways: ExpectedWay[];
  scatterHits: number;
  scatterCells: number[];
  scatterWin: number;
}

/** Independent evaluation of a board: ways wins from reel 1 plus the scatter pay. */
export function evaluate(board: number[], domination: number, freeGame = false): Evaluation {
  const ways: ExpectedWay[] = [];
  for (const symbol of Object.keys(PAYTABLE).map(Number)) {
    let hits = 0;
    let count = 1;
    const cells: number[] = [];
    for (let reel = 0; reel < REELS; reel++) {
      const matches = activeCells(reel, freeGame).filter((i) => board[i] === symbol || board[i] === Sym.WILD);
      if (!matches.length) break;
      hits++;
      count *= matches.length;
      cells.push(...matches);
    }
    if (hits >= 3 && cells.some((i) => board[i] === symbol)) {
      const wildCells = cells.filter((i) => board[i] === Sym.WILD);
      ways.push({ symbol, hits, ways: count, baseWin: round2(PAYTABLE[symbol][hits] * domination * count), cells, wildCells });
    }
  }
  let scatterHits = 0;
  const scatterCells: number[] = [];
  for (let reel = 0; reel < REELS; reel++) {
    const matches = activeCells(reel, freeGame).filter((i) => board[i] === Sym.SCATTER);
    if (!matches.length) break;
    scatterHits++;
    scatterCells.push(...matches);
  }
  const scatterWin = round2((SCATTER_PAY[scatterHits] ?? 0) * domination * CREDIT);
  return { ways, scatterHits, scatterCells, scatterWin };
}

/**
 * Compares one 4111 response with the oracle. Returns readable mismatches (empty = correct).
 * The Wild multiplier range is not documented for the base game, so the server value is used and
 * only constrained: 1 without a Wild; inside `allowedMultipliers` (picked dragon) when given.
 */
export function verifySpin(
  response: Record<string, any>,
  domination: number,
  freeGame = false,
  allowedMultipliers?: number[],
): string[] {
  const errors: string[] = [];
  const expected = evaluate(response.symbol, domination, freeGame);
  const actual: Record<string, any>[] = (response.wayWins ?? []).filter((w: any) => w.symbol !== Sym.SCATTER);
  let total = expected.scatterWin;

  for (const way of expected.ways) {
    const got = actual.find((w) => w.symbol === way.symbol);
    if (!got) {
      errors.push(`missing way win: symbol ${way.symbol} x${way.hits}`);
      total += way.baseWin;
      continue;
    }
    const multiplier = got.multiplier ?? 1;
    const win = round2(way.baseWin * multiplier);
    total += win;
    if (got.hits !== way.hits) errors.push(`symbol ${way.symbol}: hits ${got.hits}, expected ${way.hits}`);
    if (got.ways !== way.ways) errors.push(`symbol ${way.symbol}: ways ${got.ways}, expected ${way.ways}`);
    if (round2(got.win) !== win) errors.push(`symbol ${way.symbol}: win ${got.win}, expected ${win} (x${multiplier})`);
    if (!way.wildCells.length && multiplier !== 1) errors.push(`symbol ${way.symbol}: x${multiplier} without a Wild`);
    if (way.wildCells.length && allowedMultipliers && ![1, ...allowedMultipliers].includes(multiplier)) {
      errors.push(`symbol ${way.symbol}: x${multiplier} not in the picked set ${allowedMultipliers.join('/')}`);
    }
  }
  for (const got of actual) {
    if (!expected.ways.some((w) => w.symbol === got.symbol)) errors.push(`unexpected way win: symbol ${got.symbol} x${got.hits}`);
  }
  if (round2(response.totalWin) !== round2(total)) errors.push(`totalWin ${response.totalWin}, expected ${round2(total)}`);
  return errors;
}
