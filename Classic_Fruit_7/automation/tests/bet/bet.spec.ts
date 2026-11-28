import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { DOMINATIONS, round2, totalBetOf } from '../../src/data/game.data';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame } from '../../src/helpers/sessions';
import type { MockSlotServer } from '../../src/mocks/mock-slot-server';
import type { GamePage } from '../../src/pages/game.page';

const TOTALS = DOMINATIONS.map(totalBetOf);

/** The bet is drawn on canvas, so it is read from the next spin request. */
async function spinAndReadBet(game: GamePage, server: MockSlotServer): Promise<number> {
  await game.spin(() => server.spinRequests().length);
  await game.waitUntilIdle();
  const totalBet: number = server.spinRequests().at(-1)!.totalBet;
  if (totalBet !== round2(totalBet)) {
    test.info().annotations.push({ type: 'float-totalBet', description: `client gửi totalBet = ${totalBet}` });
  }
  return round2(totalBet);
}

test.describe('BET @mock', () => {
  test('CF7_BET_TC_001 — bet mặc định 0.10', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.spin(() => server.spinRequests().length);
    expect(server.spinRequests()[0]).toMatchObject({ totalBet: 0.1, unit: 0.02, domination: 0.02, credit: 1, line: 5 });
  });

  test('CF7_BET_TC_002/003 — tăng qua đủ 15 mức và giữ ở max', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game, { balance: 1_000_000 });
    for (let level = 1; level < TOTALS.length; level++) {
      await game.increaseBet();
      expect.soft(await spinAndReadBet(game, server), `mức ${level + 1}`).toBe(TOTALS[level]);
    }
    await game.increaseBet(2);
    expect(await spinAndReadBet(game, server), 'giữ ở max').toBe(1000);
  });

  test('CF7_BET_TC_004 — giảm từ max về min và giữ ở min', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game, { balance: 1_000_000 });
    await game.increaseBet(TOTALS.length - 1);
    expect(await spinAndReadBet(game, server)).toBe(1000);
    for (let level = TOTALS.length - 2; level >= 0; level--) {
      await game.decreaseBet();
      expect.soft(await spinAndReadBet(game, server), `mức ${level + 1}`).toBe(TOTALS[level]);
    }
    await game.decreaseBet();
    expect(await spinAndReadBet(game, server), 'giữ ở min').toBe(0.1);
  });

  test('CF7_BET_TC_005 — không đổi được bet khi đang quay', async ({ page, game }) => {
    const server = await openMockGame(page, game, { spinResponseDelayMs: 15_000 });
    await game.spin(() => server.spinRequests().length);
    await game.increaseBet(2);
    expect(server.spinResponses(), 'vẫn đang quay lúc bấm +').toHaveLength(0);
    await game.waitUntilIdle();
    expect(await spinAndReadBet(game, server)).toBe(0.1);
  });

  test('CF7_BET_TC_006 — không đổi được bet khi Auto', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.startAutoSpin('10');
    await expect.poll(() => server.spinRequests().length, { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
    await game.increaseBet(3);
    await expect.poll(() => server.spinRequests().length, { timeout: 150_000 }).toBe(10);
    expect(server.spinRequests().every((r) => r.totalBet === 0.1)).toBe(true);
  });

  test('CF7_BET_TC_008 — không đủ tiền: hiện popup, không gửi bet', async ({ page, game }) => {
    const server = await openMockGame(page, game, { balance: 0.05 });
    await game.tapSpin();
    await expect(page).toHaveScreenshot('insufficient-balance.png', { clip: await game.regionClip('popup') });
    await expectUnchangedFor(() => server.spinRequests().length, 3_000, 'Không gửi 4111');
    expect(server.spinRequests()).toHaveLength(0);
  });
});

test.describe('BET — server QA @live', () => {
  test('CF7_BET_TC_007 — totalBet và số dư đúng ở cả 15 mức', async ({ game, wsRecorder }) => {
    test.setTimeout(2_400_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    let balance: number = wsRecorder.response('1001')!.acct.balance;
    for (let level = 0; level < TOTALS.length; level++) {
      if (level > 0) await game.increaseBet();
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(level + 1);
      const response = wsRecorder.spinResponses()[level];
      expect.soft(round2(wsRecorder.spinRequests()[level].totalBet), `mức ${level + 1}`).toBe(TOTALS[level]);
      expect(response.code).toBe(0);
      expect.soft(round2(response.successBet)).toBe(TOTALS[level]);
      expect.soft(round2(response.balance)).toBe(round2(balance - TOTALS[level] + response.totalWin));
      balance = response.balance;
      await game.finishRound(response.totalWin);
    }
  });
});
