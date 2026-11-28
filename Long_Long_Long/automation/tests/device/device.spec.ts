import { test, expect } from '../../src/fixtures/base.fixture';
import { Sym, boardWithPayline } from '../../src/data/game.data';
import { openMockGame } from '../../src/helpers/sessions';

const KNOWN_ERRORS = [/ERR_NAME_NOT_RESOLVED/, /CORS/i, /betHistory/i];

test.describe('DEVICE @mock', () => {
  test('LLL_DEV_TC_001 — mobile portrait, định dạng tiền', async ({ page, game }) => {
    await openMockGame(page, game, { balance: 500_000_000 });
    await expect(page).toHaveScreenshot('mobile-portrait.png', { clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.93 }) });
  });

  test('LLL_DEV_TC_002 — xoay ngang hiện thông báo', async ({ page, game }) => {
    await openMockGame(page, game);
    await page.setViewportSize({ width: 664, height: 390 });
    await expect(page.locator('#landscape-to-portrait')).toBeVisible();
    await expect(page.locator('#landscape-to-portrait')).toContainText('Please switch back to portrait mode');
  });

  test('LLL_DEV_TC_003 — desktop: canvas canh giữa, đúng tỉ lệ, chơi được @desktop', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    const box = (await game.canvas.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - 960)).toBeLessThan(2);
    expect(box.width / box.height).toBeCloseTo(810 / 1440, 2);
    await game.spin(() => server.spinRequests().length);
    await game.waitUntilIdle();
    await page.keyboard.press('Space');
    await expect.poll(() => server.spinRequests().length).toBe(2);
  });

  test('LLL_DEV_TC_004 — màn hình 360×640', async ({ page, game }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openMockGame(page, game);
    await expect(page).toHaveScreenshot('small-screen.png', { clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.93 }) });
  });

  test('LLL_DEV_TC_005 — không có lỗi console mới qua 20 ván và mọi popup', async ({ page, game, rules, paytable, history }) => {
    test.setTimeout(600_000);
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} ${m.location().url}`));
    page.on('pageerror', (e) => errors.push(String(e)));
    const server = await openMockGame(page, game);
    server.queueBoards(boardWithPayline([Sym.RED, Sym.RED, Sym.RED]));
    await game.toggleTurbo();
    for (let i = 0; i < 20; i++) {
      await game.spin(() => server.spinRequests().length);
      if (i === 0) {
        await page.waitForTimeout(6_000);
        await game.collectWin();
      } else await game.waitUntilIdle(60_000, 600);
    }
    await game.openMenuAndConfirm();
    for (const [item, popup] of [['rules', rules], ['paytable', paytable], ['history', history]] as const) {
      await game.tapMenuItem(item);
      await expect(popup.root).toBeVisible();
      await popup.close();
      await expect(popup.root).toBeHidden();
    }
    expect(errors.filter((e) => !KNOWN_ERRORS.some((known) => known.test(e)))).toEqual([]);
  });
});
