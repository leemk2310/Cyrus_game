import { envConfig } from '../../src/config/env.config';
import { DOMINATIONS, GameStatus } from '../../src/data/game.data';
import { test, expect } from '../../src/fixtures/base.fixture';
import { gameUrlWith, openMockGame } from '../../src/helpers/sessions';
import { MockSlotServer } from '../../src/mocks/mock-slot-server';

test.describe('LOAD @mock', () => {
  test('SD7_LOAD_TC_001 — splash screen', async ({ page, game }) => {
    await new MockSlotServer().attach(page);
    await game.open(envConfig.gameUrl);
    await expect(page).toHaveScreenshot('splash.png', { timeout: 60_000 });
  });

  test('SD7_LOAD_TC_003/005/006 — START vào màn chơi, nhãn DEMO, bàn cờ ban đầu', async ({ page, game }) => {
    await openMockGame(page, game);
    // The footer clock changes every minute, so only the area above the control panel is compared.
    await expect(page).toHaveScreenshot('main-top.png', {
      clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.75 }),
    });
  });

  test('SD7_LOAD_TC_009 — tải chậm (Slow 3G) vẫn vào được game', async ({ page, game }) => {
    test.setTimeout(900_000);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 400, downloadThroughput: (1_500 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
    });
    await new MockSlotServer().attach(page);
    await game.events.install();
    await page.goto(envConfig.gameUrl, { timeout: 600_000 });
    await expect(page.locator('#loading-icon, #game-container canvas').first()).toBeVisible({ timeout: 60_000 });
    await expect(game.canvas).toBeVisible({ timeout: 600_000 });
    // The canvas appears long before the assets finish downloading on a throttled network.
    await game.enterGame({ timeout: 600_000 });
  });
});

test.describe('LOAD — server QA @live', () => {
  test('SD7_LOAD_TC_002/010 — login & game info qua WebSocket', async ({ game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await expect.poll(() => wsRecorder.response('4110'), { timeout: 60_000 }).toBeDefined();

    const login = wsRecorder.response('1001')!;
    expect(login.code).toBe(0);
    expect(login.acct).toMatchObject({ currency: 'PTS', balance: 500_000_000 });

    const info = wsRecorder.response('4110')!;
    expect(info).toMatchObject({ code: 0, gameCode: envConfig.gameCode, gameStatus: GameStatus.NORMAL });
    expect(info.setting).toMatchObject({ line: 243, defaultDomination: 0.02, buyFeature: [] });
    expect(info.setting.domination).toEqual([...DOMINATIONS]);
    expect(info).toMatchObject({ freeSpinUncompleted: 0, remainingCount: 0 });
  });

  test('SD7_LOAD_TC_007 — token không hợp lệ không vào được game', async ({ page, game, wsRecorder }) => {
    const url = gameUrlWith({ token: 'expired_token_0001', sid: 'expired_session_0001', acctId: 'TESTPLAYER000' });
    await game.open(url);
    await expect.poll(() => wsRecorder.response('1001')?.code, { timeout: 60_000 }).toBeDefined();
    expect([5, 7], 'Need Login (5) hoặc Session Expired (7)').toContain(wsRecorder.response('1001')!.code);
    expect(wsRecorder.response('4110')?.code, 'Không được vào màn chơi').not.toBe(0);
    await test.info().attach('error-popup', { body: await page.screenshot(), contentType: 'image/png' });
  });
});
