import { test as base, expect } from '@playwright/test';
import { EventBus } from '../helpers/event-bus';
import { WsRecorder } from '../helpers/ws-recorder';
import { GamePage } from '../pages/game.page';
import { BetHistoryPopup, PaytablePopup, RulesPopup } from '../pages/info-popups.page';

interface GameFixtures {
  game: GamePage;
  eventBus: EventBus;
  wsRecorder: WsRecorder;
  rules: RulesPopup;
  paytable: PaytablePopup;
  history: BetHistoryPopup;
}

/**
 * Shared fixtures. Mock tests create their own MockSlotServer (its options differ per test)
 * and attach it before calling game.open().
 */
export const test = base.extend<GameFixtures>({
  game: async ({ page }, use) => use(new GamePage(page)),
  eventBus: async ({ page }, use) => use(new EventBus(page)),
  wsRecorder: async ({ page }, use) => {
    const recorder = new WsRecorder();
    recorder.attach(page);
    await use(recorder);
  },
  rules: async ({ page }, use) => use(new RulesPopup(page)),
  paytable: async ({ page }, use) => use(new PaytablePopup(page)),
  history: async ({ page }, use) => use(new BetHistoryPopup(page)),
});

export { expect };
