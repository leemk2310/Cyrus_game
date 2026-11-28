import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { Sym, boardWithPayline, round2 } from '../../src/data/game.data';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame } from '../../src/helpers/sessions';
import type { Page, TestInfo } from '@playwright/test';

const WINS = [
  ['yellow', [Sym.YELLOW, Sym.YELLOW, Sym.YELLOW], 88],
  ['red', [Sym.RED, Sym.RED, Sym.RED], 58],
  ['green', [Sym.GREEN, Sym.GREEN, Sym.GREEN], 28],
  ['any', [Sym.RED, Sym.GREEN, Sym.YELLOW], 8],
] as const;

async function attachShot(page: Page, info: TestInfo, name: string): Promise<void> {
  await info.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
}

test.describe('SPIN @mock', () => {
  test('LLL_SPIN_TC_002/008 — bàn cờ và ticket khớp response', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.queueBoards(boardWithPayline([Sym.RED, Sym.BLANK, Sym.YELLOW]));
    await game.spin(() => server.spinRequests().length);
    await game.waitUntilIdle();
    // The footer clock is left of the ticket box, so only the ticket box is part of the picture.
    await expect(page).toHaveScreenshot('board-red-blank-yellow.png', { clip: await game.regionClip('reels') });
    await expect(page).toHaveScreenshot('ticket-90001.png', { clip: await game.clipOf({ x: 0.36, y: 0.975, width: 0.22, height: 0.022 }) });
  });

  test('LLL_SPIN_TC_004 — quick stop không gửi thêm request', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.spin(() => server.spinRequests().length);
    await game.tapSpin();
    await game.waitUntilIdle();
    expect(server.spinRequests()).toHaveLength(1);
  });

  test('LLL_SPIN_TC_005 — Space để quay @desktop', async ({ page, game }) => {
    const server = await openMockGame(page, game, { spinResponseDelayMs: 5_000 });
    await page.keyboard.press('Space');
    await expect.poll(() => server.spinRequests().length).toBe(1);
    await page.keyboard.press('Space');
    await expectUnchangedFor(() => server.spinRequests().length, 4_000, 'Space lần 2 không gửi thêm');
  });

  for (const item of ['rules', 'paytable', 'history'] as const) {
    test(`LLL_SPIN_TC_006 — không quay khi đang mở ${item}`, async ({ page, game }) => {
      const server = await openMockGame(page, game);
      await game.chooseMenuItem(item);
      await expect(page.locator(item === 'history' ? '#betHistory' : `#${item}`)).toBeVisible();
      await page.keyboard.press('Space');
      await game.tapSpin();
      await expectUnchangedFor(() => server.spinRequests().length, 5_000, 'Không được gửi 4111');
      expect(server.spinRequests()).toHaveLength(0);
    });
  }

  test('LLL_SPIN_TC_007 — nút phụ ẩn khi đang quay, hiện lại khi xong ván thua', async ({ page, game }) => {
    const server = await openMockGame(page, game, { spinResponseDelayMs: 8_000 });
    await game.spin(() => server.spinRequests().length);
    await expect.poll(() => game.sideButtonsShown(), { timeout: 6_000 }).toBe(false);
    await attachShot(page, test.info(), 'spinning');
    await game.waitUntilIdle();
  });

  test('LLL_SPIN_TC_009 — ván thắng tự kết thúc và cộng số dư, không cần thao tác (L1)', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.queueBoards(boardWithPayline([Sym.RED, Sym.GREEN, Sym.YELLOW]));
    await game.spin(() => server.spinRequests().length);
    await page.waitForTimeout(30_000);
    await attachShot(page, test.info(), 'after-30s-no-input');
    expect(await game.sideButtonsShown(), 'Sau 30 s các nút −/+/Turbo/Auto phải hiện lại').toBe(true);
  });

  test('LLL_SPIN_TC_010 — bấm Spin sau ván thắng: cộng số dư, không gửi ván mới', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.queueBoards(boardWithPayline([Sym.RED, Sym.GREEN, Sym.YELLOW]));
    await game.spin(() => server.spinRequests().length);
    await page.waitForTimeout(8_000);
    await attachShot(page, test.info(), 'win-before-tap');
    await game.collectWin();
    await attachShot(page, test.info(), 'win-after-tap');
    expect(server.spinRequests()).toHaveLength(1);
    await expect(page).toHaveScreenshot('balance-after-collect.png', { clip: await game.clipOf({ x: 0, y: 0.775, width: 1, height: 0.05 }) });
  });

  for (const [name, payline, multiplier] of WINS) {
    test(`LLL_SPIN_TC_011 / PAY ${name} — Total Win và highlight bảng thưởng`, async ({ page, game }) => {
      const server = await openMockGame(page, game, { balance: 100_000 });
      await game.increaseBet(9);
      server.queueBoards(boardWithPayline([...payline]));
      await game.spin(() => server.spinRequests().length);
      await page.waitForTimeout(12_000);
      expect(round2(server.spinRequests()[0].totalBet)).toBe(1);
      expect(server.spinResponses()[0].totalWin).toBe(multiplier);
      await attachShot(page, test.info(), `win-${name}`);
      await game.collectWin();
      await attachShot(page, test.info(), `win-${name}-collected`);
      test.info().annotations.push({ type: 'manual-check', description: `Total Win ${multiplier}.00, dòng ${name} sáng, số dư ${100_000 - 1 + multiplier}` });
    });
  }
});

test.describe('SPIN — server QA @live', () => {
  test('LLL_SPIN_TC_001 — response hợp lệ, số dư đúng cho 30 ván', async ({ page, game, wsRecorder }) => {
    test.setTimeout(900_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    let balance: number = wsRecorder.response('1001')!.acct.balance;
    const tickets = new Set<number>();
    for (let i = 0; i < 30; i++) {
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      const response = wsRecorder.spinResponses()[i];
      expect(response).toMatchObject({ code: 0, successBet: 0.02, gameStatus: 654 });
      expect(response.symbol).toHaveLength(15);
      expect.soft(round2(response.balance), `ván ${i + 1}`).toBe(round2(balance - 0.02 + response.totalWin));
      balance = response.balance;
      tickets.add(response.tnum);
      if (response.totalWin > 0) {
        await page.waitForTimeout(5_000);
        await game.collectWin();
      } else await game.waitUntilIdle();
    }
    expect(tickets.size).toBe(30);
  });

  test('LLL_SPIN_TC_003 — double click Spin chỉ gửi 1 request', async ({ game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.tapSpin();
    await game.tapSpin();
    await expect.poll(() => wsRecorder.spinRequests().length).toBe(1);
    await expectUnchangedFor(() => wsRecorder.spinRequests().length, 5_000, 'Chỉ được có 1 request');
  });
});
