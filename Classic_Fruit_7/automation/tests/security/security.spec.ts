import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { round2 } from '../../src/data/game.data';
import { TamperingProxy, type FrameTamper } from '../../src/mocks/tampering-proxy';
import type { GamePage } from '../../src/pages/game.page';
import type { Page } from '@playwright/test';

/** Authorised QA environment only: forged frames are sent to the QA slot server. */
async function spinThroughProxy(page: Page, game: GamePage, tamper: FrameTamper) {
  const proxy = new TamperingProxy(tamper);
  await proxy.attach(page);
  await game.open(envConfig.gameUrl);
  await game.enterGame();
  await game.spin(() => proxy.spinRequests().length);
  await expect.poll(() => proxy.spinResponses().length, { timeout: 30_000 }).toBe(1);
  return { proxy, response: proxy.spinResponses()[0] };
}

test.describe('SECURITY — server QA @live', () => {
  test('CF7_SEC_TC_001 — totalBet không hợp lệ bị từ chối', async ({ page, game }) => {
    const { response } = await spinThroughProxy(page, game, (cmd, body) => (cmd === '4111' ? { ...body, totalBet: 0.11 } : body));
    expect([1110803, 11108], `code trả về: ${response.code}`).toContain(response.code);
  });

  test('CF7_SEC_TC_002 — freeSpin=1 không được miễn phí', async ({ page, game }) => {
    const { proxy, response } = await spinThroughProxy(page, game, (cmd, body) => (cmd === '4111' ? { ...body, freeSpin: 1 } : body));
    test.info().annotations.push({ type: 'server-code', description: String(response.code) });
    if (response.code === 0) {
      expect(round2(response.balance), 'vẫn phải trừ tiền').toBe(round2(proxy.loginBalance() - 0.1 + response.totalWin));
    }
  });

  test('CF7_SEC_TC_003 — domination không khớp totalBet', async ({ page, game }) => {
    const { proxy, response } = await spinThroughProxy(page, game, (cmd, body) =>
      cmd === '4111' ? { ...body, domination: 200, unit: 200 } : body,
    );
    test.info().annotations.push({ type: 'server-reply', description: JSON.stringify(response) });
    if (response.code === 0) {
      // Accepted: the player must be charged and paid for the same stake.
      const charged = round2(proxy.loginBalance() - response.balance + response.totalWin);
      expect(charged, 'tiền trừ = successBet').toBe(round2(response.successBet));
      expect(response.totalWin, 'không trả thưởng theo mức cược 200 khi chỉ trừ 0.10').toBeLessThanOrEqual(round2(response.successBet * 5000));
    }
  });
});
