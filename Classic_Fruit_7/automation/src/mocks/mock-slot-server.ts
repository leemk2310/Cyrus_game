import type { Page, WebSocketRoute } from '@playwright/test';
import { envConfig } from '../config/env.config';
import { DOMINATIONS, GameStatus, LINES, LOSING_BOARD, Sym, evaluate, round2 } from '../data/game.data';

export interface RecordedFrame {
  cmd: string;
  body: Record<string, any>;
  at: number;
}

export interface MockServerOptions {
  balance?: number;
  /** Delay before each spin (4111) response, to simulate a slow network. */
  spinResponseDelayMs?: number;
}

/**
 * Mocked slot server (commands 1001 / 4110 / 4111 / 6) for deterministic CLIENT tests.
 * Wins use the same formula as the assertions, so mock tests never prove server payouts.
 */
export class MockSlotServer {
  readonly requests: RecordedFrame[] = [];
  readonly responses: RecordedFrame[] = [];
  private balance: number;
  private readonly spinDelayMs: number;
  private readonly queue: number[][] = [];
  private holdSpins = false;
  private nextSpinError?: number;
  private socket?: WebSocketRoute;
  private connections = 0;
  private ticket = 90_000;

  constructor(options: MockServerOptions = {}) {
    this.balance = options.balance ?? 100_000;
    this.spinDelayMs = options.spinResponseDelayMs ?? 0;
  }

  /** Queues the next boards. Unqueued spins use the losing board. */
  queueBoards(...boards: number[][]): this {
    this.queue.push(...boards);
    return this;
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

  spinResponses(): Record<string, any>[] {
    return this.responses.filter((f) => f.cmd === '4111').map((f) => f.body);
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
        return this.send(ws, cmd, {
          code: 0,
          timeStamp: Date.now(),
          time: Date.now(),
          gameCode: envConfig.gameCode,
          setting: {
            line: LINES, lineBet: [1, 2, 3], domination: [...DOMINATIONS], defaultLineBet: 1,
            defaultDomination: DOMINATIONS[0], waysCredit: [], buyFeature: [],
          },
          debug: false,
          freeSpinUncompleted: 0,
          freeSpinMultiply: 0,
          remainingCount: 0,
          bonusRoundUncompleted: 0,
          bonusRoundNo: 0,
          bonusRoundMultiply: 0,
          backHome: false,
          isEnableQuest: false,
          buyFeatureSetting: { buyFeature: [], maxBuyDenoms: [] },
          gameStatus: GameStatus.NORMAL,
        });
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

  private spinResponse(request: Record<string, any>): Record<string, any> {
    if (this.nextSpinError) {
      const code = this.nextSpinError;
      this.nextSpinError = undefined;
      return { code };
    }
    const totalBet = Number(request.totalBet);
    if (totalBet > this.balance) return { code: 11101 };
    const board = this.queue.shift() ?? LOSING_BOARD;
    const result = evaluate(board, Number(request.domination));
    this.balance = round2(this.balance - totalBet + result.totalWin);
    const response: Record<string, any> = {
      code: 0,
      timeStamp: Date.now(),
      totalWin: result.totalWin,
      balance: this.balance,
      successBet: totalBet,
      tnum: ++this.ticket,
      symbol: board,
      roundId: 0,
      wayWins: [],
      wildWins: [],
      featureResults: { sMeterState: 0 },
      gameStatus: GameStatus.NORMAL,
    };
    // Same shapes as the live tickets 15001601 (lines) and 15001607 (scatter).
    if (result.lines.length) response.lineWins = result.lines.map((w) => ({ ...w, type: 'N', wilds: 0, side: 'L' }));
    if (result.scatterWin > 0) {
      response.symbolWins = [
        { symbol: Sym.BELL, hits: result.scatterHits, win: result.scatterWin, type: 'S', box: result.scatterCells, wilds: 0 },
      ];
    }
    return response;
  }
}
