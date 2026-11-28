import type { Page, WebSocketRoute } from '@playwright/test';
import { envConfig } from '../config/env.config';
import type { RecordedFrame } from './mock-slot-server';

export type FrameTamper = (cmd: string, body: Record<string, any>) => Record<string, any>;

/**
 * Man-in-the-middle proxy to the REAL QA slot server. Frames go through unchanged unless
 * the tamper function rewrites them. Used by security tests (forged bet / spin / feature pick).
 */
export class TamperingProxy {
  readonly sent: RecordedFrame[] = [];
  readonly received: RecordedFrame[] = [];
  private server?: WebSocketRoute;

  constructor(private readonly tamper: FrameTamper = (_cmd, body) => body) {}

  async attach(page: Page): Promise<void> {
    await page.routeWebSocket(envConfig.wsUrlPattern, (ws) => {
      const server = ws.connectToServer();
      this.server = server;
      ws.onMessage((message) => {
        const { cmd, body } = TamperingProxy.parse(String(message));
        const forwarded = this.tamper(cmd, body);
        this.sent.push({ cmd, body: forwarded, at: Date.now() });
        server.send(`${cmd}.${JSON.stringify(forwarded)}`);
      });
      server.onMessage((message) => {
        const raw = String(message);
        const { cmd, body } = TamperingProxy.parse(raw);
        this.received.push({ cmd, body, at: Date.now() });
        ws.send(raw);
      });
    });
  }

  /** Sends a request the game never made, reusing the live session fields. */
  inject(cmd: string, body: Record<string, any>): void {
    const login = this.responsesOf('1001')[0];
    if (!this.server || !login) throw new Error('No live session to inject into');
    const forged = { ...body, sessionId: login.sessionId, token: login.token, serialNo: `${new Date().toISOString()},0.5` };
    this.server.send(`${cmd}.${JSON.stringify(forged)}`);
  }

  responsesOf(cmd: string): Record<string, any>[] {
    return this.received.filter((f) => f.cmd === cmd).map((f) => f.body);
  }

  spinResponses(): Record<string, any>[] {
    return this.responsesOf('4111');
  }

  spinRequests(): Record<string, any>[] {
    return this.sent.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  loginBalance(): number {
    return this.responsesOf('1001')[0].acct.balance;
  }

  private static parse(raw: string): { cmd: string; body: Record<string, any> } {
    const dot = raw.indexOf('.');
    return { cmd: raw.slice(0, dot), body: JSON.parse(raw.slice(dot + 1)) };
  }
}
