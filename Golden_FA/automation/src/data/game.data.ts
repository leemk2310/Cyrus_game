/**
 * Static game rules of Golden Fa, taken from paytable-rules/config.json and the game bundle.
 */
export type FaSymbol = 0 | 1 | 2 | 3;

export const Symbol = { BLANK: 0, RED: 1, BLUE: 2, GREEN: 3 } as const;

/** Bet levels returned by the server in 4110.setting.domination. */
export const BET_LEVELS = [0.01, 0.5, 1, 1.5, 2.5, 5, 10, 15, 30, 60, 125, 180, 300] as const;
export const DEFAULT_BET = 0.01;

/** Multipliers of total bet. */
export const PAYTABLE = { threeRed: 100, threeBlue: 50, threeGreen: 25, anyThree: 5 } as const;

/**
 * Payline cells in the 15-symbol board. Verified 2026-11-27 against the screen (ticket 14983358 shows
 * Blue-Blue-Red = board[6,7,8]) and against 150/150 live payouts. The old [2, 7, 12] gave false PAY mismatches.
 */
export const PAYLINE_INDEXES = [6, 7, 8] as const;
export const AUTO_SPIN_OPTIONS = [5, 10, 25, 50, 100, Infinity] as const;

export const GameStatus = { FREE_ROUND_FEATURE: 651, FREE_ROUND: 652, FREE_GAME: 653, NORMAL: 654 } as const;

export function paylineOf(board: number[]): [number, number, number] {
  return [board[PAYLINE_INDEXES[0]], board[PAYLINE_INDEXES[1]], board[PAYLINE_INDEXES[2]]];
}

/** Expected win multiplier for a payline, applying "only the highest winner is paid". */
export function payoutMultiplier(payline: readonly number[]): number {
  if (payline.some((s) => s === Symbol.BLANK)) return 0;
  const [a, b, c] = payline;
  if (a === b && b === c) {
    if (a === Symbol.RED) return PAYTABLE.threeRed;
    if (a === Symbol.BLUE) return PAYTABLE.threeBlue;
    if (a === Symbol.GREEN) return PAYTABLE.threeGreen;
  }
  return PAYTABLE.anyThree;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Builds a full 15-cell board with the given payline and blanks elsewhere. */
export function boardWithPayline(payline: readonly number[]): number[] {
  const board = new Array<number>(15).fill(Symbol.BLANK);
  PAYLINE_INDEXES.forEach((idx, reel) => (board[idx] = payline[reel]));
  return board;
}
