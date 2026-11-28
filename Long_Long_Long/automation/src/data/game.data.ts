/**
 * Static rules of Long Long Long, from paytable-rules/config.json, the Rules page and live frames.
 */
export const Sym = { BLANK: 0, YELLOW: 1, RED: 2, GREEN: 3 } as const;

/** Total bet levels (= domination, credit 1) returned in 4110.setting.domination. */
export const BET_LEVELS = [0.02, 0.04, 0.06, 0.08, 0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 50, 100, 150, 200] as const;

/** Multipliers of total bet. */
export const PAYTABLE = { yellow: 88, red: 58, green: 28, any: 8 } as const;

/**
 * The board has 15 cells (5 rows x 3 reels, row-major). The payline is the middle row.
 * Verified 2026-11-28 against the screen (ticket 15001317: Blank-Green-Blank = board[6,7,8]).
 */
export const PAYLINE_INDEXES = [6, 7, 8] as const;
export const AUTO_SPIN_OPTIONS = [5, 10, 25, 50, 100] as const;
export const GameStatus = { NORMAL: 654 } as const;

export function paylineOf(board: number[]): number[] {
  return PAYLINE_INDEXES.map((i) => board[i]);
}

/** Expected multiplier of the payline; only the highest winner is paid. */
export function payoutMultiplier(payline: readonly number[]): number {
  if (payline.some((s) => s === Sym.BLANK)) return 0;
  const [a, b, c] = payline;
  if (a === b && b === c) {
    if (a === Sym.YELLOW) return PAYTABLE.yellow;
    if (a === Sym.RED) return PAYTABLE.red;
    if (a === Sym.GREEN) return PAYTABLE.green;
  }
  return PAYTABLE.any;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Full board with the given payline. The other rows hold blanks and dragons like a real board. */
export function boardWithPayline(payline: readonly number[]): number[] {
  const board = [1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1];
  PAYLINE_INDEXES.forEach((index, reel) => (board[index] = payline[reel]));
  return board;
}

export const LOSING_BOARD = boardWithPayline([0, 3, 0]);
