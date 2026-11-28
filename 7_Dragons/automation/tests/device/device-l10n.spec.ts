import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame } from '../../src/helpers/sessions';
import { MockSlotServer, boardWith } from '../../src/mocks/mock-slot-server';

/** Known console errors listed in SD7_DEV_TC_006. */
const KNOWN_ERRORS = [/ERR_NAME_NOT_RESOLVED/, /CORS/i, /betHistory/i];

test.describe('DEVICE @mock', () => {
  test('SD7_DEV_TC_001 / L10N_TC_001 — mobile portrait, định dạng tiền', async ({ page, game }) => {
    await openMockGame(page, game, { balance: 500_000_000 });
    await expect(page).toHaveScreenshot('mobile-portrait.png', {
      clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.92 }),
    });
  });

  test('SD7_DEV_TC_002 — xoay ngang hiện thông báo', async ({ page, game }) => {
    await openMockGame(page, game);
    await page.setViewportSize({ width: 664, height: 390 });
    await expect(page.locator('#landscape-to-portrait')).toBeVisible();
    await expect(page.locator('#landscape-to-portrait')).toContainText('Please switch back to portrait mode');
  });

  test('SD7_DEV_TC_003 — desktop: canvas canh giữa, đúng tỉ lệ, chơi được @desktop', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    const box = (await game.canvas.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - 960)).toBeLessThan(2);
    expect(box.width / box.height).toBeCloseTo(810 / 1440, 2);
    await game.spin(() => server.spinRequests().length);
    await game.waitUntilIdle();
    await page.keyboard.press('Space');
    await expect.poll(() => server.spinRequests().length).toBe(2);
  });

  test('SD7_DEV_TC_004 — màn hình 360×640', async ({ page, game }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openMockGame(page, game);
    await expect(page).toHaveScreenshot('small-screen.png', {
      clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.92 }),
    });
  });

  test('SD7_DEV_TC_006 — không có lỗi console mới qua 20 ván và mọi popup', async ({ page, game, rules, paytable, history }) => {
    test.setTimeout(600_000);
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} ${m.location().url}`));
    page.on('pageerror', (e) => errors.push(String(e)));
    const server = await openMockGame(page, game);
    server.queueBoards(boardWith({ 10: 4, 11: 4, 12: 4 }));
    await game.toggleTurbo();
    for (let i = 0; i < 20; i++) {
      await game.spin(() => server.spinRequests().length);
      await game.waitUntilIdle(60_000, 600);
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

test.describe('L10N @mock', () => {
  test('SD7_L10N_TC_002/004 — en_US, không có key thô, tên game thống nhất', async ({ page, game, rules, paytable }) => {
    const server = await openMockGame(page, game);
    expect(server.requestsOf('4110')[0].language).toBe('en_US');
    await expect(page).toHaveTitle('7 Dragons');
    await game.openMenuAndConfirm();
    for (const [item, popup] of [['rules', rules], ['paytable', paytable]] as const) {
      await game.tapMenuItem(item);
      await expect(popup.root).toBeVisible();
      // textContent, not innerText: innerText can return only the title while the body is not painted.
      await expect.poll(async () => (await popup.root.textContent())!.length, { message: `${item}: đọc được nội dung` }).toBeGreaterThan(500);
      expect.soft(await popup.root.textContent(), item).not.toMatch(/\b(SD|HELP|PAYTABLE|MSG|TXT)_[A-Z0-9_]+/);
      await popup.close();
      await expect(popup.root).toBeHidden();
    }
  });

  test('SD7_L10N_TC_003 — thiếu tiền: hiện text lỗi, không gửi bet', async ({ page, game }) => {
    const server = await openMockGame(page, game, { balance: 0.1 });
    await game.tapSpin();
    await expect(page).toHaveScreenshot('insufficient-balance.png', { clip: await game.regionClip('popup') });
    await expectUnchangedFor(() => server.spinRequests().length, 3_000, 'Không gửi 4111');
    expect(server.spinRequests()).toHaveLength(0);
  });

  test('SD7_LOAD_TC_004 / L10N_TC_005 — footer GMT+8 (ảnh để QC đối chiếu)', async ({ page, game }) => {
    await new MockSlotServer().attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    // Canvas text with a live clock cannot be asserted reliably: attach it for manual review.
    await test.info().attach(`footer ${new Date().toISOString()}`, {
      body: await page.screenshot({ clip: await game.clipOf({ x: 0, y: 0.9, width: 1, height: 0.1 }) }),
      contentType: 'image/png',
    });
    test.info().annotations.push({ type: 'manual-check', description: 'QC xác nhận giờ GMT+8 và VN trong ảnh đính kèm' });
  });
});
