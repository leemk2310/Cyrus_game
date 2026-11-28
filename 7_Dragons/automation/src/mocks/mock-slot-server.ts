import type { Page, WebSocketRoute } from '@playwright/test';
import { envConfig } from '../config/env.config';
import {
  CREDIT, DOMINATIONS, DRAGONS, GameStatus, LINES, MYSTERY_OPTION, Sym,
  evaluate, round2, type Dragon,
} from '../data/game.data';

export interface RecordedFrame {
  cmd: string;
  body: Record<string, any>;
  at: number;
}

export interface MockServerOptions {
  balance?: number;
  /** Delay before each spin (4111) response, to simulate a slow network. */
  spinResponseDelayMs?: number;
  /** Dragon option the server resolves a Mystery pick to. */
  mysteryResult?: number;
}

export interface QueuedSpin {
  board: number[];
  /** Multiplier applied to way wins that contain a Wild. */
  wildMultiplier?: number;
}

interface FreeGameState {
  dragon: Dragon;
  option: number;
  remaining: number;
  played: number;
  accumulatedWin: number;
}

/** Board with no win: reel 1 shares no symbol with reel 2. Row 0 is empty, as in the base game. */
export const LOSING_BOARD = [0, 0, 0, 0, 0, 7, 10, 7, 10, 7, 8, 11, 8, 11, 8, 9, 12, 9, 12, 9];

/** Returns a copy of the losing board with the given cells replaced. */
export function boardWith(cells: Record<number, number>, base: number[] = LOSING_BOARD): number[] {
  const board = [...base];
  for (const [index, symbol] of Object.entries(cells)) board[Number(index)] = symbol;
  return board;
}

/** Scatter on reels 1-3 (middle row): triggers the feature. */
export const TRIGGER_BOARD = boardWith({ 10: Sym.SCATTER, 11: Sym.SCATTER, 12: Sym.SCATTER });

/** Fills the empty extra cells of reels 2-4 (Free Games) with symbols that create no win. */
function withExtraRow(board: number[]): number[] {
  const filler: Record<number, number> = { 1: Sym.NINE, 2: Sym.Q, 3: Sym.NINE };
  return board.map((symbol, i) => (symbol === Sym.EMPTY ? (filler[i] ?? symbol) : symbol));
}

/**
 * Mocked slot server (commands 1001 / 4110 / 4111 / 999 / 6) for deterministic CLIENT tests.
 * Wins are computed with the same oracle as the assertions, so mock tests never prove server
 * payouts; that is the job of the @live tests.
 * The Free Games response shape is derived from the client bundle (no live trigger was captured).
 */
export class MockSlotServer {
  readonly requests: RecordedFrame[] = [];
  readonly responses: RecordedFrame[] = [];
  private balance: number;
  private readonly spinDelayMs: number;
  private readonly mysteryResult: number;
  private readonly queue: QueuedSpin[] = [];
  private freeGame?: FreeGameState;
  /** Feature selections won and not yet played. */
  private pendingSelections = 0;
  private domination: number = DOMINATIONS[0];
  private totalBet: number = DOMINATIONS[0] * CREDIT;
  private lastBoard = LOSING_BOARD;
  private ticket = 90_000;
  private holdSpins = false;
  private nextSpinError?: number;
  private socket?: WebSocketRoute;
  private connections = 0;

  constructor(options: MockServerOptions = {}) {
    this.balance = options.balance ?? 100_000;
    this.spinDelayMs = options.spinResponseDelayMs ?? 0;
    this.mysteryResult = options.mysteryResult ?? 5;
  }

  /** Queues the next spins. Unqueued spins use the losing board. */
  queueSpins(...spins: QueuedSpin[]): this {
    this.queue.push(...spins);
    return this;
  }

  queueBoards(...boards: number[][]): this {
    return this.queueSpins(...boards.map((board) => ({ board })));
  }

  async attach(page: Page): Promise<void> {
    await page.routeWebSocket(envConfig.wsUrlPattern, (ws) => {
      this.connections++;
      this.socket = ws;
      ws.onMessage((message) => this.handle(ws, String(message)));
    });
  }

  connectionCount(): number {
    return this.connections;
  }

  /** Server side close of the current connection: what the game sees when the network drops. */
  async dropConnection(): Promise<void> {
    await this.socket?.close({ code: 4000, reason: 'network lost (test)' });
  }

  /** When true, spin requests are recorded but never answered. */
  holdSpinResponses(hold: boolean): this {
    this.holdSpins = hold;
    return this;
  }

  /** The next spin is answered with this error code (7 = session expired). */
  failNextSpin(code: number): this {
    this.nextSpinError = code;
    return this;
  }

  requestsOf(cmd: string): Record<string, any>[] {
    return this.requests.filter((f) => f.cmd === cmd).map((f) => f.body);
  }

  spinRequests(): Record<string, any>[] {
    return this.requestsOf('4111');
  }

  freeSpinRequests(): Record<string, any>[] {
    return this.spinRequests().filter((r) => r.freeSpin === 1);
  }

  featureRequests(): Record<string, any>[] {
    return this.requestsOf('999');
  }

  spinResponses(): Record<string, any>[] {
    return this.responses.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  featureResponses(): Record<string, any>[] {
    return this.responses.filter((f) => f.cmd === '999').map((f) => f.body);
  }

  currentBalance(): number {
    return this.balance;
  }

  private handle(ws: WebSocketRoute, raw: string): void {
    const dot = raw.indexOf('.');
    const cmd = raw.slice(0, dot);
    const body = JSON.parse(raw.slice(dot + 1));
    this.requests.push({ cmd, body, at: Date.now() });

    switch (cmd) {
      case '1001':
        return this.send(ws, cmd, {
          code: 0,
          sessionId: 'mock-session',
          token: 'mock-token',
          acct: { acctId: 'AUTO_MOCK01', acctName: 'AUTO_MOCK01', merchant: 'TEST', currency: 'PTS', balance: this.balance },
        });
      case '4110':
        return this.send(ws, cmd, this.startGameResponse());
      case '4111': {
        if (this.holdSpins) return;
        const response = this.spinResponse(body);
        if (this.spinDelayMs) setTimeout(() => this.send(ws, cmd, response), this.spinDelayMs);
        else this.send(ws, cmd, response);
        return;
      }
      case '999':
        return this.send(ws, cmd, this.featureResponse(body));
      case '6':
        return this.send(ws, cmd, { code: 0, time: Date.now(), timeMillis: Date.now(), timeZone: '+0800', offset: 0 });
      default:
        return this.send(ws, cmd, { code: 0 });
    }
  }

  private send(ws: WebSocketRoute, cmd: string, body: Record<string, any>): void {
    this.responses.push({ cmd, body, at: Date.now() });
    ws.send(`${cmd}.${JSON.stringify(body)}`);
  }

  private startGameResponse(): Record<string, any> {
    const response: Record<string, any> = {
      code: 0,
      timeStamp: Date.now(),
      time: Date.now(),
      gameCode: envConfig.gameCode,
      setting: {
        line: LINES,
        lineBet: [1, 2, 3],
        domination: [...DOMINATIONS],
        defaultLineBet: 1,
        defaultDomination: DOMINATIONS[0],
        waysCredit: [25, 30],
        buyFeature: [],
      },
      debug: false,
      freeSpinUncompleted: 0,
      remainingCount: 0,
      backHome: false,
      buyFeatureSetting: { buyFeature: [], maxBuyDenoms: [] },
      gameStatus: GameStatus.NORMAL,
    };
    const resume = { resumeDomination: this.domination, resumeLineBet: 1, resumeLastSymbols: this.lastBoard };
    if (this.freeGame) {
      const { remaining, accumulatedWin, option, dragon } = this.freeGame;
      Object.assign(response, resume, {
        freeSpinUncompleted: 1,
        remainingCount: remaining,
        fgRemainGame: remaining,
        freeGame: this.freeGameBlock(this.freeGame),
        featureGame: this.featureBlock(option, dragon),
        resumeFeatureWin: accumulatedWin,
        gameStatus: GameStatus.FREE_GAME,
      });
    } else if (this.pendingSelections > 0) {
      Object.assign(response, resume, { fgRemainAccumReward: this.pendingSelections });
    }
    return response;
  }

  private spinResponse(request: Record<string, any>): Record<string, any> {
    if (this.nextSpinError) {
      const code = this.nextSpinError;
      this.nextSpinError = undefined;
      return { code };
    }
    const state = request.freeSpin === 1 ? this.freeGame : undefined;
    if (!state) {
      this.totalBet = Number(request.totalBet);
      this.domination = Number(request.domination);
      if (this.totalBet > this.balance) return { code: 11101 };
      this.balance = round2(this.balance - this.totalBet);
    }

    const queued = this.queue.shift() ?? { board: LOSING_BOARD };
    const { wildMultiplier = 1 } = queued;
    const board = state ? withExtraRow(queued.board) : queued.board;
    this.lastBoard = board;
    const result = evaluate(board, this.domination, !!state);
    const wayWins = result.ways.map((w) => {
      const multiplier = w.wildCells.length ? wildMultiplier : 1;
      return {
        symbol: w.symbol, hits: w.hits, ways: w.ways, multiplier, win: round2(w.baseWin * multiplier),
        type: 'N', side: 'L', mul: 0, wilds: 0, wildWin: w.wildCells, box: w.cells,
      };
    });
    const totalWin = round2(wayWins.reduce((sum, w) => sum + w.win, result.scatterWin));
    this.balance = round2(this.balance + totalWin);
    if (result.scatterHits >= 3) this.pendingSelections++;

    const response: Record<string, any> = {
      code: 0,
      timeStamp: Date.now(),
      totalWin,
      balance: this.balance,
      successBet: state ? 0 : this.totalBet,
      tnum: ++this.ticket,
      symbol: board,
      roundId: 0,
      wayWins,
      wildWins: board.map((s, i) => (s === Sym.WILD ? i : -1)).filter((i) => i >= 0),
      featureResults: totalWin > 0 ? { multiplierList: { multiplier: wildMultiplier, win: totalWin } } : {},
      fgRemainGame: 0,
      gameStatus: GameStatus.NORMAL,
    };
    if (result.scatterWin > 0) {
      response.symbolWins = [
        { type: 'S', symbol: Sym.SCATTER, hits: result.scatterHits, win: result.scatterWin, box: result.scatterCells, wilds: 0 },
      ];
    }
    if (state) {
      state.remaining--;
      state.played++;
      state.accumulatedWin = round2(state.accumulatedWin + totalWin);
      response.gameStatus = GameStatus.FREE_GAME;
      response.fgRemainGame = state.remaining;
      response.freeGame = this.freeGameBlock(state);
      response.featureResults.accmWin = state.accumulatedWin;
      if (state.remaining === 0) this.freeGame = undefined;
    }
    // The client opens the selection screen from fgRemainAccumReward: right away in the base game,
    // after the last free spin when the feature was retriggered during Free Games.
    if (this.pendingSelections > 0 && !this.freeGame) response.fgRemainAccumReward = this.pendingSelections;
    return response;
  }

  private featureResponse(request: Record<string, any>): Record<string, any> {
    const option = Number(request.fgOptnNo);
    const resolved = option === MYSTERY_OPTION ? this.mysteryResult : option;
    const dragon = DRAGONS.find((d) => d.option === resolved);
    if (!this.pendingSelections || !dragon) return { code: 106 };
    this.pendingSelections--;
    this.freeGame = { dragon, option, remaining: dragon.spins, played: 0, accumulatedWin: 0 };
    return {
      code: 0,
      balance: this.balance,
      freeGame: this.freeGameBlock(this.freeGame),
      featureGame: this.featureBlock(option, dragon),
    };
  }

  private freeGameBlock(state: FreeGameState): Record<string, any> {
    return {
      spins: state.remaining,
      currSpin: state.played,
      fgTotalGain: state.dragon.spins,
      fgAccumReward: this.pendingSelections,
      fgAccumTotalWin: state.accumulatedWin,
      multiples: 1,
      currMutiply: 1,
    };
  }

  private featureBlock(option: number, dragon: Dragon): Record<string, any> {
    return {
      playerInput: String(option),
      featureId: String(option),
      featureFreeSpin: String(dragon.spins),
      featureMultiply: [...dragon.multipliers].reverse(),
    };
  }
}
