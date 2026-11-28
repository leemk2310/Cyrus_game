import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { DOMINATIONS, GameStatus } from '../../src/data/game.data';
import { gameUrlWith, openMockGame } from '../../src/helpers/sessions';
import { MockSlotServer } from '../../src/mocks/mock-slot-server';

test.describe('LOAD @mock', () => {
  test('CF7_LOAD_TC_001 — splash screen', async ({ page, game }) => {
    await new MockSlotServer().attach(page);
    await game.open(envConfig.gameUrl);
    // START appears after loading; the sky animates, so the frames are attached for manual review.
    await page.waitForTimeout(30_000);
    await test.info().attach('splash', { body: await page.screenshot(), contentType: 'image/png' });
    test.info().annotations.push({ type: 'manual-check', description: 'Ảnh splash: build, DEMO, logo, 5000X, START, NEXTSPIN' });
  });

  test('CF7_LOAD_TC_003 — START vào màn chơi, bàn cờ ban đầu', async ({ page, game }) => {
    await openMockGame(page, game);
    await expect(page).toHaveScreenshot('main.png', { clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.94 }) });
  });

  test('CF7_LOAD_TC_004 — footer GMT+8', async ({ page, game }) => {
    await openMockGame(page, game);
    await test.info().attach(`footer ${new Date().toISOString()}`, {
      body: await page.screenshot({ clip: await game.clipOf({ x: 0, y: 0.93, width: 1, height: 0.07 }) }),
      contentType: 'image/png',
    });
    test.info().annotations.push({ type: 'manual-check', description: 'Giờ GMT+8 và VN trong ảnh đính kèm' });
  });

  test('CF7_LOAD_TC_006 — tải chậm (Slow 3G) vẫn vào được game', async ({ page, game }) => {
    test.setTimeout(900_000);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 400, downloadThroughput: (1_500 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
    });
    await new MockSlotServer().attach(page);
    await game.events.install();
    await page.goto(envConfig.gameUrl, { timeout: 600_000 });
    await expect(game.canvas).toBeVisible({ timeout: 600_000 });
    await game.enterGame({ timeout: 600_000 });
  });
});

test.describe('LOAD — server QA @live', () => {
  test('CF7_LOAD_TC_002 — login & game info qua WebSocket', async ({ game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await expect.poll(() => wsRecorder.response('4110'), { timeout: 60_000 }).toBeDefined();
    const login = wsRecorder.response('1001')!;
    expect(login.code).toBe(0);
    expect(login.acct).toMatchObject({ currency: 'PTS', balance: 500_000_000 });
    const info = wsRecorder.response('4110')!;
    expect(info).toMatchObject({ code: 0, gameCode: envConfig.gameCode, gameStatus: GameStatus.NORMAL });
    expect(info.setting).toMatchObject({ line: 5, defaultDomination: 0.02, buyFeature: [] });
    expect(info.setting.domination).toEqual([...DOMINATIONS]);
  });

  test('CF7_LOAD_TC_005 — token không hợp lệ không vào được game', async ({ page, game, wsRecorder }) => {
    await game.open(gameUrlWith({ token: 'expired_token_0001', sid: 'expired_session_0001', acctId: 'TESTPLAYER000' }));
    await expect.poll(() => wsRecorder.response('1001')?.code, { timeout: 60_000 }).toBeDefined();
    expect([5, 7]).toContain(wsRecorder.response('1001')!.code);
    expect(wsRecorder.response('4110')?.code).not.toBe(0);
    await test.info().attach('error-popup', { body: await page.screenshot(), contentType: 'image/png' });
  });
});
