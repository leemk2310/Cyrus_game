import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { PAYLINES, Sym, boardWith, evaluate, lineBoard, round2 } from '../../src/data/game.data';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame } from '../../src/helpers/sessions';
import type { MockSlotServer } from '../../src/mocks/mock-slot-server';
import type { GamePage } from '../../src/pages/game.page';
import type { Page, TestInfo } from '@playwright/test';

async function attachShot(page: Page, info: TestInfo, name: string): Promise<void> {
  await info.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
}

/** Plays one queued board at bet 5.00 (domination 1) and attaches frames of the win presentation. */
async function playWin(page: Page, game: GamePage, server: MockSlotServer, board: number[], name: string): Promise<number> {
  await game.increaseBet(9);
  server.queueBoards(board);
  await game.spin(() => server.spinRequests().length);
  for (let i = 1; i <= 4; i++) {
    await page.waitForTimeout(2_500);
    await attachShot(page, test.info(), `${name}-${i}`);
  }
  await game.skipWin();
  await attachShot(page, test.info(), `${name}-end`);
  const expected = evaluate(board, 1).totalWin;
  expect(server.spinRequests()[0].domination).toBe(1);
  expect(server.spinResponses()[0].totalWin).toBe(expected);
  test.info().annotations.push({ type: 'manual-check', description: `${name}: Total Win ${expected}, số dư ${100_000 - 5 + expected}` });
  return expected;
}

test.describe('SPIN @mock', () => {
  test('CF7_SPIN_TC_002/008 — bàn cờ đủ 8 symbol và ticket khớp response', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    // No payline starts with two equal symbols and only two bells: nothing wins, all 8 symbols show.
    const board = [1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 8];
    expect(evaluate(board, 0.02).totalWin).toBe(0);
    server.queueBoards(board);
    await game.spin(() => server.spinRequests().length);
    await game.waitUntilIdle();
    await expect(page).toHaveScreenshot('board-all-symbols.png', { clip: await game.regionClip('reels') });
    await expect(page).toHaveScreenshot('ticket-90001.png', { clip: await game.clipOf({ x: 0.36, y: 0.975, width: 0.22, height: 0.022 }) });
  });

  test('CF7_SPIN_TC_004 — quick stop không gửi thêm request', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.spin(() => server.spinRequests().length);
    await game.tapSpin();
    await game.waitUntilIdle();
    expect(server.spinRequests()).toHaveLength(1);
  });

  test('CF7_SPIN_TC_005 — Space để quay @desktop', async ({ page, game }) => {
    const server = await openMockGame(page, game, { spinResponseDelayMs: 5_000 });
    await page.keyboard.press('Space');
    await expect.poll(() => server.spinRequests().length).toBe(1);
    await page.keyboard.press('Space');
    await expectUnchangedFor(() => server.spinRequests().length, 4_000, 'Space lần 2 không gửi thêm');
  });

  for (const item of ['rules', 'paytable', 'history'] as const) {
    test(`CF7_SPIN_TC_006 — không quay khi đang mở ${item}`, async ({ page, game }) => {
      const server = await openMockGame(page, game);
      await game.chooseMenuItem(item);
      await expect(page.locator(item === 'history' ? '#betHistory' : `#${item}`)).toBeVisible();
      await page.keyboard.press('Space');
      await game.tapSpin();
      await expectUnchangedFor(() => server.spinRequests().length, 5_000, 'Không được gửi 4111');
      expect(server.spinRequests()).toHaveLength(0);
    });
  }

  test('CF7_SPIN_TC_007 — nút phụ bị khóa khi đang quay, bật lại khi xong', async ({ page, game }) => {
    const server = await openMockGame(page, game, { spinResponseDelayMs: 8_000 });
    await game.spin(() => server.spinRequests().length);
    await expect.poll(() => game.sideButtonsShown(), { timeout: 6_000 }).toBe(false);
    await attachShot(page, test.info(), 'spinning');
    await game.waitUntilIdle();
  });

  test('CF7_SPIN_TC_009 — ván thắng tự kết thúc và cộng số dư, không cần thao tác (C5)', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.queueBoards(lineBoard(1, Sym.GRAPE));
    await game.spin(() => server.spinRequests().length);
    await game.waitUntilIdle(60_000);
    await attachShot(page, test.info(), 'win-finished');
    // 100,000 - 0.10 + 50 x 0.02
    await expect(page).toHaveScreenshot('balance-after-win.png', { clip: await game.clipOf({ x: 0, y: 0.76, width: 1, height: 0.05 }) });
  });

  test('CF7_SPIN_TC_010 — bấm Spin khi đang chiếu thắng: bỏ qua, không gửi ván mới', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.queueBoards(lineBoard(1, Sym.SEVEN, 4));
    await game.spin(() => server.spinRequests().length);
    await page.waitForTimeout(5_000);
    await attachShot(page, test.info(), 'before-skip');
    await game.skipWin();
    await attachShot(page, test.info(), 'after-skip');
    expect(server.spinRequests()).toHaveLength(1);
  });

  for (const line of [1, 2, 3, 4, 5]) {
    test(`CF7_SPIN_TC_${String(10 + line).padStart(3, '0')} — payline ${line} vẽ đúng đường, đúng tiền`, async ({ page, game }) => {
      const server = await openMockGame(page, game);
      const board = lineBoard(line, Sym.MELON); // melon: no second line on the losing board
      expect(evaluate(board, 1).lines.map((w) => w.line), 'chỉ line này thắng').toEqual([line]);
      expect(await playWin(page, game, server, board, `line${line}`)).toBe(50);
    });
  }

  test('CF7_SPIN_TC_016 — 5 line cùng thắng, tổng đúng', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    const board = boardWith(Object.fromEntries(Object.values(PAYLINES).flatMap((cells) => cells.slice(0, 3).map((c) => [c, Sym.CHERRY]))));
    expect(evaluate(board, 1).lines).toHaveLength(5);
    await playWin(page, game, server, board, 'five-lines');
  });

  test('CF7_SPIN_TC_017 — Scatter 3 chuông vị trí bất kỳ', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    const board = boardWith({ 2: Sym.BELL, 9: Sym.BELL, 11: Sym.BELL });
    expect(round2(await playWin(page, game, server, board, 'scatter3'))).toBe(10);
  });

  test('CF7_SPIN_TC_018 — Big Win: Seven x4', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    expect(await playWin(page, game, server, lineBoard(1, Sym.SEVEN, 4), 'bigwin')).toBe(1000);
  });
});

test.describe('SPIN — server QA @live', () => {
  test('CF7_SPIN_TC_001 — response hợp lệ, số dư đúng cho 30 ván', async ({ game, wsRecorder }) => {
    test.setTimeout(2_400_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    let balance: number = wsRecorder.response('1001')!.acct.balance;
    const tickets = new Set<number>();
    for (let i = 0; i < 30; i++) {
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      const response = wsRecorder.spinResponses()[i];
      expect(response.code).toBe(0);
      expect(response.symbol).toHaveLength(15);
      expect.soft(round2(response.balance), `ván ${i + 1}`).toBe(round2(balance - 0.1 + response.totalWin));
      balance = response.balance;
      tickets.add(response.tnum);
      await game.finishRound(response.totalWin);
    }
    expect(tickets.size).toBe(30);
  });

  test('CF7_SPIN_TC_003 — double click Spin chỉ gửi 1 request', async ({ game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.tapSpin();
    await game.tapSpin();
    await expect.poll(() => wsRecorder.spinRequests().length).toBe(1);
    await expectUnchangedFor(() => wsRecorder.spinRequests().length, 5_000, 'Chỉ được có 1 request');
  });
});
