import { envConfig } from '../../src/config/env.config';
import { round2 } from '../../src/data/game.data';
import { test, expect } from '../../src/fixtures/base.fixture';
import { TamperingProxy, type FrameTamper } from '../../src/mocks/tampering-proxy';
import type { GamePage } from '../../src/pages/game.page';
import type { Page } from '@playwright/test';

/** Authorised QA environment only: forged frames are sent to the QA slot server. */
async function openThroughProxy(page: Page, game: GamePage, tamper?: FrameTamper): Promise<TamperingProxy> {
  const proxy = new TamperingProxy(tamper);
  await proxy.attach(page);
  await game.open(envConfig.gameUrl);
  await game.enterGame();
  return proxy;
}

test.describe('SECURITY — server QA @live', () => {
  test('SD7_SEC_TC_001 — totalBet không hợp lệ bị từ chối', async ({ page, game }) => {
    const proxy = await openThroughProxy(page, game, (cmd, body) => (cmd === '4111' ? { ...body, totalBet: 0.61 } : body));
    await game.spin(() => proxy.spinRequests().length);
    await expect.poll(() => proxy.spinResponses().length, { timeout: 30_000 }).toBe(1);
    const response = proxy.spinResponses()[0];
    expect([1110803, 11108], `code trả về: ${response.code}`).toContain(response.code);
  });

  test('SD7_SEC_TC_002 — freeSpin=1 khi không có Free Games không được miễn phí', async ({ page, game }) => {
    const proxy = await openThroughProxy(page, game, (cmd, body) => (cmd === '4111' ? { ...body, freeSpin: 1 } : body));
    await game.spin(() => proxy.spinRequests().length);
    await expect.poll(() => proxy.spinResponses().length, { timeout: 30_000 }).toBe(1);
    const response = proxy.spinResponses()[0];
    if (response.code === 0) {
      expect(round2(response.balance), 'vẫn phải trừ tiền').toBe(round2(proxy.loginBalance() - 0.6 + response.totalWin));
    }
    test.info().annotations.push({ type: 'server-code', description: String(response.code) });
  });

  test('SD7_SEC_TC_003 — gửi 999 khi không có Feature', async ({ page, game }) => {
    const proxy = await openThroughProxy(page, game);
    proxy.inject('999', { gameCode: envConfig.gameCode, totalBet: 0.6, fgOptnNo: 6 });
    // A silent server is also a rejection, so wait a bounded time for any reply.
    await expect.poll(() => proxy.responsesOf('999').length, { timeout: 15_000 }).toBeGreaterThan(0).catch(() => undefined);
    const reply = proxy.responsesOf('999')[0];
    test.info().annotations.push({ type: 'server-reply', description: reply ? JSON.stringify(reply) : 'không phản hồi' });
    if (reply) expect(reply.code === 0 && !!reply.freeGame?.spins, 'không được tạo Free Games').toBe(false);

    await page.reload();
    await expect.poll(() => proxy.responsesOf('4110').length, { timeout: 60_000 }).toBeGreaterThan(1);
    expect(proxy.responsesOf('4110').at(-1)!.freeGame?.spins ?? 0).toBe(0);
  });

  test('SD7_SEC_TC_005 — bundle không còn code debug chèn free spin (D2)', async ({ page, game }) => {
    const bundle = page.waitForResponse((r) => /\/game\.[\w-]+\.js/.test(r.url()), { timeout: 60_000 });
    await game.open(envConfig.gameUrl);
    const source = await (await bundle).text();
    expect(source.includes('freeGame.spins=6'), 'Còn đoạn debug freeGame.spins=6 trong bundle').toBe(false);
  });
});
