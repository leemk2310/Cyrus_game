import type { Page } from '@playwright/test';
import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { MockSlotServer } from '../../src/mocks/mock-slot-server';

const RETURN_PAGE = 'https://example.com/';

/** The Exit target is stubbed so the test does not depend on an external site. */
async function stubReturnPage(page: Page) {
  await page.route(`${RETURN_PAGE}**`, (route) => route.fulfill({ contentType: 'text/html', body: '<title>lobby</title>lobby' }));
}

test.describe('MENU — Sound & Exit @mock', () => {
  test('GFA_MENU_TC_001/002 — mở menu rồi đóng bằng ✕, game vẫn quay được', async ({ game, page }) => {
    const server = new MockSlotServer();
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await game.chooseMenuItem('close');
    await page.waitForTimeout(1_000);
    expect(await game.isInMainScene(), 'Menu closed, main scene back').toBe(true);
    await game.spin(() => server.spinRequests().length);
    expect(server.spinRequests()).toHaveLength(1);
  });

  test('GFA_MENU_TC_003 — Menu > Sound tắt âm thanh và lưu cookie sound=0', async ({ game, page }) => {
    await new MockSlotServer().attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    expect(await game.soundVolume(), 'Sound is on by default').toBe(1);

    await game.chooseMenuItem('sound');
    await expect.poll(() => game.soundVolume(), { message: 'Sound must be muted' }).toBe(0);
    const cookies = await page.context().cookies();
    expect(cookies.find((c) => c.name === 'sound')?.value, 'Cookie sound=0 must be saved').toBe('0');
  });

  test('GFA_MENU_TC_004 — reload vẫn giữ trạng thái tắt tiếng', async ({ game, page }) => {
    await new MockSlotServer().attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.chooseMenuItem('sound');
    await expect.poll(() => game.soundVolume()).toBe(0);

    await page.reload();
    await expect(game.canvas).toBeVisible({ timeout: 30_000 });
    await game.enterGame();
    await expect.poll(() => game.soundVolume(), { message: 'Sound must stay off after reload', timeout: 10_000 }).toBe(0);
  });

  test('GFA_MENU_TC_006 — URL có return=: Menu có Exit, Quit chuyển tới trang return', async ({ game, page }) => {
    await new MockSlotServer().attach(page);
    await stubReturnPage(page);
    await game.open(`${envConfig.gameUrl}?return=${encodeURIComponent(RETURN_PAGE)}`);
    await game.enterGame();

    await game.chooseMenuItemWithExit('exit');
    await expect.poll(() => game.isOrangeButtonAt('yes'), { message: 'Exit must open the Quit popup (No / Yes)', timeout: 5_000 }).toBe(true);
    await game.tapPopupButton('yes');
    await page.waitForURL(`${RETURN_PAGE}**`, { timeout: 10_000 });
  });

  test('GFA_MENU_TC_006b — URL có returnURL=: Exit > No ở lại game, Exit > Yes chuyển trang', async ({ game, page }) => {
    await new MockSlotServer().attach(page);
    await stubReturnPage(page);
    await game.open(`${envConfig.gameUrl}?returnURL=${encodeURIComponent(RETURN_PAGE)}`);
    await game.enterGame();

    await game.chooseMenuItemWithExit('exit');
    await expect.poll(() => game.isOrangeButtonAt('yes'), { message: 'Quit popup must open', timeout: 15_000 }).toBe(true);
    await game.tapPopupButton('no');
    await expect.poll(() => game.isOrangeButtonAt('yes'), { message: 'No must close the popup', timeout: 15_000 }).toBe(false);
    expect(page.url()).toContain('sGoldenFa');

    await game.chooseMenuItemWithExit('exit');
    // Popup animation is slow under software WebGL: the first run timed out at 5 s with the popup already opening.
    await expect.poll(() => game.isOrangeButtonAt('yes'), { message: 'Quit popup must open again', timeout: 15_000 }).toBe(true);
    await game.tapPopupButton('yes');
    await page.waitForURL(`${RETURN_PAGE}**`, { timeout: 10_000 });
  });

  test('GFA_MENU_TC_008 — Rules hiện dòng EXIT GAME khi Menu có Exit (returnURL=)', async ({ game, page, rules }) => {
    await new MockSlotServer().attach(page);
    await game.open(`${envConfig.gameUrl}?returnURL=${encodeURIComponent(RETURN_PAGE)}`);
    await game.enterGame();
    await game.chooseMenuItemWithExit('rules');
    await expect(rules.root).toBeVisible();
    await expect(rules.root.locator('#rules-game-exit'), 'Rules must describe the Exit button the menu shows').toBeVisible();
  });
});
