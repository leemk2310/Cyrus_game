import type { Page } from '@playwright/test';

export interface BusEvent {
  name: string;
  detail: Record<string, any>;
  at: number;
}

export interface FreeRoundRemainInfo {
  remainRound: number;
  gameName: string;
  gameCode: string;
}

const RECORDED_EVENTS = ['freeRoundBarUpdate', 'freeRoundBarVisibility', 'bonusingIconInteraction'];

/**
 * The game talks to the bonusing overlay (Free Round bar, bonus icon) through
 * window._globalEventBus. This helper records those events and can play the bonusing side.
 */
export class EventBus {
  constructor(private readonly page: Page) {}

  /** Must run before navigation. Optionally answers "freeRoundFetchClaimRemain" like the bonusing script. */
  async install(remainInfo?: FreeRoundRemainInfo): Promise<void> {
    await this.page.addInitScript(
      ({ names, remain }) => {
        const w = window as any;
        w._globalEventBus = w._globalEventBus || new EventTarget();
        w.__busEvents = [];
        for (const name of names) {
          w._globalEventBus.addEventListener(name, (e: CustomEvent) =>
            w.__busEvents.push({ name, detail: e.detail, at: Date.now() }),
          );
        }
        if (remain) {
          w._globalEventBus.addEventListener('freeRoundFetchClaimRemain', (e: CustomEvent) => e.detail.callback(remain));
        }
      },
      { names: RECORDED_EVENTS, remain: remainInfo ?? null },
    );
  }

  async events(name?: string): Promise<BusEvent[]> {
    const all: BusEvent[] = await this.page.evaluate(() => (window as any).__busEvents ?? []);
    return name ? all.filter((e) => e.name === name) : all;
  }

  /** Remaining-rounds values reported to the Free Round bar, without consecutive duplicates. */
  async freeRoundCountdown(): Promise<number[]> {
    const values = (await this.events('freeRoundBarUpdate')).map((e) => e.detail.freeRounds as number);
    return values.filter((v, i) => i === 0 || v !== values[i - 1]);
  }

  async lastFreeRoundWin(): Promise<number | undefined> {
    const updates = await this.events('freeRoundBarUpdate');
    return updates.at(-1)?.detail.winAmount;
  }

  async lastBarVisibility(): Promise<boolean | undefined> {
    return (await this.events('freeRoundBarVisibility')).at(-1)?.detail.show;
  }

  /** Simulates the bonusing script announcing that the player claimed free rounds. */
  async emitFreeRoundClaimed(gameCode: string): Promise<void> {
    await this.page.evaluate((code) => {
      (window as any)._globalEventBus.dispatchEvent(
        new CustomEvent('freeRoundClaimed', { detail: { gameCode: code, expiryDate: '2026-12-31 23:59:59' } }),
      );
    }, gameCode);
  }
}
