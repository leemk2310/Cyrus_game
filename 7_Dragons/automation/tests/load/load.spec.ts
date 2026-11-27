import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { BET_LEVELS, DEFAULT_BET } from '../../src/data/game.data';

test.describe('LOAD — tải game @live', () => {
  test('GFA_LOAD_TC_002 — login 1001 & game info 4110', async ({ game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await expect.poll(() => wsRecorder.response('4110'), { timeout: 30_000 }).toBeTruthy();

    const login = wsRecorder.response('1001')!;
    expect(login.code).toBe(0);
    expect(login.acct.currency).toBe('PTS');
    expect(login.acct.balance).toBeGreaterThan(0);

    const info = wsRecorder.response('4110')!;
    expect(info).toMatchObject({ code: 0, gameCode: envConfig.gameCode });
    expect(info.setting.line).toBe(1);
    expect(info.setting.domination).toEqual([...BET_LEVELS]);
    expect(info.setting.defaultDomination).toBe(DEFAULT_BET);
    expect(info.setting.buyFeature, 'Golden Fa has no Buy Feature').toEqual([]);
  });

  test('GFA_LOAD_TC_003 — START vào màn chơi chính', async ({ game }) => {
    await game.open(envConfig.gameUrl);
    expect(await game.isInMainScene(), 'Splash must be shown first').toBe(false);
    await game.enterGame();
    expect(await game.isInMainScene()).toBe(true);
  });

  test('GFA_LOAD_TC_001 — title "Golden Fa", portrait không hiện overlay xoay', async ({ game, page }) => {
    await game.open(envConfig.gameUrl);
    await expect(page).toHaveTitle('Golden Fa');
    await expect(page.locator('#landscape-to-portrait')).toBeHidden();
  });

  test('GFA_DEV_TC_001 — xoay ngang điện thoại hiện overlay yêu cầu portrait', async ({ game, page }) => {
    await game.open(envConfig.gameUrl);
    await page.setViewportSize({ width: 664, height: 390 });
    const overlay = page.locator('#landscape-to-portrait');
    await expect(overlay).toBeVisible();
    await expect(overlay).toContainText('Please switch back to portrait mode to continue the game');

    await page.setViewportSize({ width: 390, height: 664 });
    await expect(overlay).toBeHidden();
  });
});
