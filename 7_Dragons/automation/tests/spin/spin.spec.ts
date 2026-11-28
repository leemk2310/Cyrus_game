import { envConfig } from '../../src/config/env.config';
import { Sym, round2 } from '../../src/data/game.data';
import { test, expect } from '../../src/fixtures/base.fixture';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame } from '../../src/helpers/sessions';
import { boardWith } from '../../src/mocks/mock-slot-server';

/** Phoenix x4 on 4 ways at bet 0.60 = 8.00 (13.3x total bet): Big Win. */
const BIG_WIN_BOARD = boardWith({ 10: 2, 11: 2, 6: 2, 12: 2, 7: 2, 13: 2 });
/** Phoenix x5 at bet 0.60 = 20.00 (33x total bet): Mega Win. */
const MEGA_WIN_BOARD = boardWith({ 10: 2, 11: 2, 12: 2, 13: 2, 14: 2 });
/** Fish x3 with a Wild on reel 2, multiplier 3 = 1.80 (same as ticket 14999463). */
const SMALL_WIN_BOARD = boardWith({ 10: Sym.FISH, 6: Sym.WILD, 7: Sym.FISH, 17: Sym.TEN }); // cell 17: no second way via the Wild

test.describe('SPIN @mock', () => {
  test('SD7_SPIN_TC_004 — Total Win hiển thị đúng ván thắng', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.queueSpins({ board: SMALL_WIN_BOARD, wildMultiplier: 3 });
    await game.spin(() => server.spinRequests().length);
    await game.waitUntilIdle();
    expect(server.spinResponses()[0].totalWin).toBe(1.8);
    await expect(page).toHaveScreenshot('total-win-1.80.png', {
      clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.83 }),
    });
  });

  test('SD7_SPIN_TC_006 — quick stop không gửi thêm request', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.spin(() => server.spinRequests().length);
    await game.tapSpin();
    await game.waitUntilIdle();
    expect(server.spinRequests()).toHaveLength(1);
  });

  for (const [id, name, board] of [
    ['010', 'big-win', BIG_WIN_BOARD],
    ['011', 'mega-win', MEGA_WIN_BOARD],
  ] as const) {
    test(`SD7_SPIN_TC_${id} — ${name} hiển thị và quay về màn chơi`, async ({ page, game }) => {
      const server = await openMockGame(page, game);
      server.queueBoards(board);
      await game.spin(() => server.spinRequests().length);
      // The win animation never stands still, so the frames are attached for manual review.
      for (let i = 1; i <= 4; i++) {
        await page.waitForTimeout(2_000);
        await test.info().attach(`${name}-${i}`, { body: await page.screenshot(), contentType: 'image/png' });
      }
      test.info().annotations.push({ type: 'manual-check', description: `QC xem ảnh/video: có hiệu ứng ${name}` });
      await game.waitUntilIdle(90_000);
      await game.spin(() => server.spinRequests().length);
      expect(server.spinRequests()).toHaveLength(2);
    });
  }

  for (const item of ['rules', 'paytable', 'history'] as const) {
    test(`SD7_SPIN_TC_012 — không quay khi đang mở ${item}`, async ({ page, game }) => {
      const server = await openMockGame(page, game);
      await game.chooseMenuItem(item);
      await expect(page.locator(item === 'history' ? '#betHistory' : `#${item}`)).toBeVisible();
      await page.keyboard.press('Space');
      await game.tapSpin();
      await expectUnchangedFor(() => server.spinRequests().length, 5_000, 'Không được gửi 4111');
      expect(server.spinRequests()).toHaveLength(0);
    });
  }
});

test.describe('SPIN — server QA @live', () => {
  test('SD7_SPIN_TC_001/003 — response hợp lệ, số dư đúng cho 30 ván', async ({ game, wsRecorder }) => {
    test.setTimeout(600_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    let balance: number = wsRecorder.response('1001')!.acct.balance;
    const tickets = new Set<number>();
    for (let i = 0; i < 30; i++) {
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      const response = wsRecorder.spinResponses()[i];
      expect(wsRecorder.spinRequests()[i].freeSpin).toBe(0);
      expect(response).toMatchObject({ code: 0, successBet: 0.6, gameStatus: 654 });
      expect(response.symbol).toHaveLength(20);
      expect.soft(response.symbol.slice(0, 5), 'hàng ẩn ở base game').toEqual([0, 0, 0, 0, 0]);
      expect.soft(round2(response.balance), `ván ${i + 1}`).toBe(round2(balance - 0.6 + response.totalWin));
      balance = response.balance;
      tickets.add(response.tnum);
      if (response.fgRemainAccumReward) break;
      await game.waitUntilIdle();
    }
    expect(tickets.size, 'tnum không trùng').toBe(wsRecorder.spinResponses().length);
  });

  test('SD7_SPIN_TC_005 — double click Spin chỉ gửi 1 request', async ({ game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.tapSpin();
    await game.tapSpin();
    await expect.poll(() => wsRecorder.spinRequests().length).toBe(1);
    await expectUnchangedFor(() => wsRecorder.spinRequests().length, 5_000, 'Chỉ được có 1 request');
  });

  test('SD7_SPIN_TC_007 — nhấn Space để quay @desktop', async ({ page, game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await page.keyboard.press('Space');
    await expect.poll(() => wsRecorder.spinRequests().length).toBe(1);
    await page.keyboard.press('Space');
    await expectUnchangedFor(() => wsRecorder.spinRequests().length, 3_000, 'Space lần 2 chỉ dừng nhanh');
  });
});
