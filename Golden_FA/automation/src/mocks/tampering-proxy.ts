import type { Page } from '@playwright/test';
import { envConfig } from '../config/env.config';
import type { RecordedFrame } from './mock-slot-server';

export type FrameTamper = (cmd: string, body: Record<string, any>) => Record<string, any>;

/**
 * Man-in-the-middle proxy to the REAL QA slot server. Frames go through unchanged unless
 * the tamper function rewrites them. Used by security tests (forged bet / forged free round).
 */
export class TamperingProxy {
  readonly sent: RecordedFrame[] = [];
  readonly received: RecordedFrame[] = [];

  constructor(private readonly tamper: FrameTamper) {}

  async attach(page: Page): Promise<void> {
    await page.routeWebSocket(envConfig.wsUrlPattern, (ws) => {
      const server = ws.connectToServer();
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

  spinResponses(): Record<string, any>[] {
    return this.received.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  spinRequests(): Record<string, any>[] {
    return this.sent.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  loginBalance(): number {
    return this.received.find((f) => f.cmd === '1001')!.body.acct.balance;
  }

  private static parse(raw: string): { cmd: string; body: Record<string, any> } {
    const dot = raw.indexOf('.');
    return { cmd: raw.slice(0, dot), body: JSON.parse(raw.slice(dot + 1)) };
  }
}
