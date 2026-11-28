import type { Page } from '@playwright/test';
import { envConfig } from '../config/env.config';
import type { RecordedFrame } from '../mocks/mock-slot-server';

/**
 * Records the real WebSocket traffic between the game and the QA slot server (live mode).
 * Frames have the format "<command>.<json>".
 */
export class WsRecorder {
  readonly sent: RecordedFrame[] = [];
  readonly received: RecordedFrame[] = [];

  attach(page: Page): void {
    page.on('websocket', (ws) => {
      if (!envConfig.wsUrlPattern.test(ws.url())) return;
      ws.on('framesent', (f) => WsRecorder.push(this.sent, String(f.payload)));
      ws.on('framereceived', (f) => WsRecorder.push(this.received, String(f.payload)));
    });
  }

  spinRequests(): Record<string, any>[] {
    return this.sent.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  spinResponses(): Record<string, any>[] {
    return this.received.filter((f) => f.cmd === '4111').map((f) => f.body);
  }

  response(cmd: string): Record<string, any> | undefined {
    return this.received.find((f) => f.cmd === cmd)?.body;
  }

  featureRequests(): Record<string, any>[] {
    return this.sent.filter((f) => f.cmd === '999').map((f) => f.body);
  }

  featureResponses(): Record<string, any>[] {
    return this.received.filter((f) => f.cmd === '999').map((f) => f.body);
  }

  receivedCommands(): string[] {
    return [...new Set(this.received.map((f) => f.cmd))];
  }

  private static push(target: RecordedFrame[], raw: string): void {
    const dot = raw.indexOf('.');
    if (dot < 0) return;
    try {
      target.push({ cmd: raw.slice(0, dot), body: JSON.parse(raw.slice(dot + 1)), at: Date.now() });
    } catch {
      /* non-JSON frame: ignored */
    }
  }
}
