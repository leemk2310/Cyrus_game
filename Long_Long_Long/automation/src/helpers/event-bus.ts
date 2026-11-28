import type { Page } from '@playwright/test';

/**
 * The game tells the bonusing overlay through window._globalEventBus whether its icon may be used.
 * It sends enabled=false when the Menu opens and enabled=true when the Menu closes, which gives
 * a signal for canvas state without reading pixels.
 */
export class EventBus {
  constructor(private readonly page: Page) {}

  /** Must run before navigation. */
  async install(): Promise<void> {
    await this.page.addInitScript(() => {
      const w = window as any;
      w._globalEventBus = w._globalEventBus || new EventTarget();
      w.__iconStates = [];
      w._globalEventBus.addEventListener('bonusingIconInteraction', (e: CustomEvent) => w.__iconStates.push(e.detail.enabled));
    });
  }

  /** Every enabled flag received since the page loaded. */
  async iconStates(): Promise<boolean[]> {
    return this.page.evaluate(() => (window as any).__iconStates ?? []);
  }
}
