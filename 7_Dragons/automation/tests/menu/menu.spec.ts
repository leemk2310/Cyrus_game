import { test, expect } from '../../src/fixtures/base.fixture';
import { gameUrlWith, openMockGame } from '../../src/helpers/sessions';

const RETURN_URL = 'https://example.com/';

test.describe('MENU @mock', () => {
  test('SD7_MENU_TC_001/002/006 — mở Menu (không có Exit), đóng bằng ✕, quay được', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.openMenuAndConfirm();
    await expect(page).toHaveScreenshot('menu.png', { clip: await game.regionClip('bottomPanel') });
    await game.closeMenu();
    await game.spin(() => server.spinRequests().length);
    expect(server.spinRequests()).toHaveLength(1);
  });

  test('SD7_MENU_TC_003/004 — Sound tắt và bật lại', async ({ page, game }) => {
    await openMockGame(page, game);
    expect(await game.soundVolume()).toBe(1);
    await game.chooseMenuItem('sound');
    await expect.poll(() => game.soundVolume()).toBe(0);
    await game.tapMenuItem('sound');
    await expect.poll(() => game.soundVolume()).toBe(1);
  });

  test('SD7_MENU_TC_005 — giữ trạng thái tắt tiếng sau reload (nghi lỗi D3)', async ({ page, game }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('sound');
    await expect.poll(() => game.soundVolume()).toBe(0);
    await page.reload();
    await game.enterGame();
    expect(await game.soundVolume(), 'Phải vẫn tắt tiếng sau reload').toBe(0);
  });

  test('SD7_MENU_TC_007 — Exit với returnURL, Cancel', async ({ page, game }) => {
    const server = await openMockGame(page, game, {}, gameUrlWith({ returnURL: RETURN_URL }), true);
    await game.openMenuAndConfirm();
    await game.tapExitMenuItem('exit');
    await expect(page).toHaveScreenshot('quit-popup.png', { clip: await game.regionClip('popup') });
    await game.tapPopupButton('no');
    await page.waitForTimeout(1_000);
    expect(page.url()).toContain('s7Dragons');
    expect(server.connectionCount()).toBe(1);
  });

  test('SD7_MENU_TC_008 — Exit với returnURL, Quit', async ({ page, game }) => {
    await openMockGame(page, game, {}, gameUrlWith({ returnURL: RETURN_URL }), true);
    await game.openMenuAndConfirm();
    await game.tapExitMenuItem('exit');
    await page.waitForTimeout(1_000);
    await game.tapPopupButton('yes');
    await page.waitForURL(RETURN_URL);
  });

  test('SD7_MENU_TC_009 — Exit với exitButton=enable, Quit rời game', async ({ page, game }) => {
    // Browsers ignore window.close() for a window that no script opened, so the call itself is checked.
    let closeRequested = false;
    await page.exposeFunction('__reportClose', () => {
      closeRequested = true;
    });
    await page.addInitScript(() => {
      const close = window.close.bind(window);
      window.close = () => {
        void (window as any).__reportClose().then(close);
      };
    });
    await openMockGame(page, game, {}, gameUrlWith({ exitButton: 'enable' }), true);
    await game.openMenuAndConfirm();
    await game.tapExitMenuItem('exit');
    await page.waitForTimeout(1_000);
    await game.tapPopupButton('yes');
    await expect.poll(() => closeRequested, { message: 'Quit phải gọi window.close()' }).toBe(true);
  });

  test('SD7_MENU_TC_010 — Rules có dòng EXIT GAME khi Menu có Exit', async ({ page, game, rules }) => {
    await openMockGame(page, game, {}, gameUrlWith({ returnURL: RETURN_URL }), true);
    await game.openMenuAndConfirm();
    await game.tapExitMenuItem('rules');
    await expect(rules.exitLine).toBeVisible();
    await expect(rules.exitLine).toContainText('EXIT GAME');
  });

  test('SD7_MENU_TC_011 — Menu không dùng được khi đang quay', async ({ page, game, rules }) => {
    const server = await openMockGame(page, game, { spinResponseDelayMs: 6_000 });
    await game.spin(() => server.spinRequests().length);
    await game.tapMenuButton();
    await page.waitForTimeout(1_000);
    await game.tapMenuItem('rules');
    await expect(rules.root).toBeHidden();
    expect(server.spinResponses(), 'vẫn đang quay lúc kiểm tra').toHaveLength(0);
  });
});
