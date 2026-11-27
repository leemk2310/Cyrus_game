import type { Page, WebSocketRoute } from '@playwright/test';
import { envConfig } from '../config/env.config';
import {
  BET_LEVELS,
  DEFAULT_BET,
  GameStatus,
  boardWithPayline,
  payoutMultiplier,
  round2,
} from '../data/game.data';

export interface FreeRoundGrant {
  /** Total free rounds granted (freeRoundTotalGain). */
  total: number;
  /** Rounds already played (currRound). */
  played: number;
  /** Win already accumulated (accmWin). */
  accumulatedWin: number;
  /** Fixed bet of the free rounds (resumeLineBet). */
  bet: number;
}

export interface MockServerOptions {
  balance?: number;
  currency?: string;
  freeRound?: FreeRoundGrant;
  /** Error code returned by START_GAME (4110), e.g. 20689 = free rounds pending in another game. */
  startGameErrorCode?: number;
  /** Free round granted only from the N-th START_GAME call (to simulate a mid-session claim). */
  grantFreeRoundFromStartCall?: number;
  /** Delay before each spin (4111) response, to simulate a slow network. */
  spinResponseDelayMs?: number;
}

export interface RecordedFrame {
  cmd: string;
  body: Record<string, any>;
  at: number;
}

const DEFAULT_PAYLINE = [0, 3, 0];

/**
 * Fully mocked slot server for the game WebSocket (commands 1001 / 4110 / 4111 / 6).
 * It makes outcomes deterministic and lets tests grant Free Rounds without a backend.
 */
export class MockSlotServer {
  readonly requests: RecordedFrame[] = [];
  readonly responses: RecordedFrame[] = [];
  private balance: number;
  private readonly currency: string;
  private freeRound?: FreeRoundGrant;
  private readonly startGameErrorCode?: number;
  private readonly grantFromStartCall: number;
  private readonly paylineQueue: number[][] = [];
  private startGameCalls = 0;
  private ticket = 90_000;
  private readonly spinDelayMs: number;
  private holdSpins = false;
  private socket?: WebSocketRoute;
  private connections = 0;

  constructor(options: MockServerOptions = {}) {
    this.balance = options.balance ?? 1000;
    this.currency = options.currency ?? 'PTS';
    this.freeRound = options.freeRound ? { ...options.freeRound } : undefined;
    this.startGameErrorCode = options.startGameErrorCode;
    this.grantFromStartCall = options.grantFreeRoundFromStartCall ?? 1;
    this.spinDelayMs = options.spinResponseDelayMs ?? 0;
  }

  /** Queues the payline of the next spins (reel 1..3). Unqueued spins use a losing payline. */
  queuePaylines(...paylines: number[][]): this {
    this.paylineQueue.push(...paylines);
    return this;
  }

  async attach(page: Page): Promise<void> {
    await page.routeWebSocket(envConfig.wsUrlPattern, (ws) => {
      this.connections++;
      this.socket = ws;
      ws.onMessage((message) => this.handle(ws, String(message)));
    });
  }

  /** Number of WebSocket connections the game opened (a reload or reconnect opens a new one). */
  connectionCount(): number {
    return this.connections;
  }

  /** Server side close of the current connection: what the game sees when the network drops. */
  async dropConnection(): Promise<void> {
    await this.socket?.close({ code: 4000, reason: 'network lost (test)' });
  }

  /** When true, spin requests are recorded but never answered (bet sent, connection lost before the result). */
  holdSpinResponses(hold: boolean): this {
    this.holdSpins = hold;
    return this;
  }

  heartbeatRequests(): Record<string, any>[] {
    return this.requests.filter((f) => f.cmd === '6').map((f) => f.body);
  }

  spinRequests(): Record<string, any>[] {
    return this.requests.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  spinResponses(): Record<string, any>[] {
    return this.responses.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  startGameCount(): number {
    return this.requests.filter((f) => f.cmd === '4110').length;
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
          acct: { acctId: 'AUTO_MOCK01', acctName: 'AUTO_MOCK01', merchant: 'TEST', currency: this.currency, balance: this.balance },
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
    this.startGameCalls++;
    if (this.startGameErrorCode) return { code: this.startGameErrorCode };

    const response: Record<string, any> = {
      code: 0,
      timeStamp: Date.now(),
      time: Date.now(),
      gameCode: envConfig.gameCode,
      setting: {
        line: 1,
        lineBet: [1],
        domination: [...BET_LEVELS],
        defaultLineBet: 1,
        defaultDomination: DEFAULT_BET,
        waysCredit: [],
        buyFeature: [],
      },
      debug: false,
      freeSpinUncompleted: 0,
      remainingCount: 0,
      backHome: false,
      buyFeatureSetting: { buyFeature: [], maxBuyDenoms: [] },
      gameStatus: GameStatus.NORMAL,
    };
    if (this.freeRound && this.startGameCalls >= this.grantFromStartCall) {
      Object.assign(response, {
        gameStatus: GameStatus.FREE_ROUND,
        resumeLineBet: this.freeRound.bet,
        resumeDomination: this.freeRound.bet,
        freeRoundResponse: {
          freeRoundTotalGain: this.freeRound.total,
          currRound: this.freeRound.played,
          accmWin: this.freeRound.accumulatedWin,
        },
      });
    }
    return response;
  }

  private spinResponse(request: Record<string, any>): Record<string, any> {
    const isFreeRoundSpin = request.freeRound === 1 && !!this.freeRound;
    const totalBet = Number(request.totalBet);
    if (!isFreeRoundSpin && totalBet > this.balance) return { code: 11101 };

    const payline = this.paylineQueue.shift() ?? DEFAULT_PAYLINE;
    const win = round2(payoutMultiplier(payline) * totalBet);
    if (!isFreeRoundSpin) this.balance = round2(this.balance - totalBet);
    this.balance = round2(this.balance + win);

    const response: Record<string, any> = {
      code: 0,
      timeStamp: Date.now(),
      totalWin: win,
      balance: this.balance,
      successBet: totalBet,
      tnum: ++this.ticket,
      symbol: boardWithPayline(payline),
      roundId: 0,
      wayWins: [],
      wildWins: [],
      featureResults: {},
      gameStatus: GameStatus.NORMAL,
    };
    if (win > 0) {
      response.lineWins = [{ symbol: payline[0], hits: 3, win, type: 'N', wilds: 0, wildWin: [], patternIndex: 0, line: 1, side: 'L' }];
      response.patternIndexs = [0];
    }
    if (isFreeRoundSpin && this.freeRound) {
      this.freeRound.played++;
      this.freeRound.accumulatedWin = round2(this.freeRound.accumulatedWin + win);
      response.gameStatus = GameStatus.FREE_ROUND;
      response.freeRoundResponse = {
        freeRoundTotalGain: this.freeRound.total,
        currRound: this.freeRound.played,
        accmWin: this.freeRound.accumulatedWin,
      };
      if (this.freeRound.played >= this.freeRound.total) this.freeRound = undefined;
    }
    return response;
  }
}
