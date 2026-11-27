import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { BET_LEVELS } from '../../src/data/game.data';
import { MockSlotServer } from '../../src/mocks/mock-slot-server';
import type { GamePage } from '../../src/pages/game.page';

type Counter = { spinRequests(): Record<string, any>[]; spinResponses(): Record<string, any>[] };

/**
 * Waits for the previous round to finish (bet buttons enabled), changes the bet by one level and spins.
 * The spin request proves which bet the client really uses. No retry of the bet tap: a retry would
 * step the bet twice and hide a real defect.
 */
async function stepBetAndSpin(game: GamePage, source: Counter, direction: 'up' | 'down', expected: number) {
  await game.waitUntilIdle();
  const responsesBefore = source.spinResponses().length;
  if (direction === 'up') await game.increaseBet();
  else await game.decreaseBet();
  await game.spin(() => source.spinRequests().length);
  await expect.poll(() => source.spinResponses().length).toBeGreaterThan(responsesBefore);
  expect(source.spinRequests().at(-1)!.totalBet, `Bet after one ${direction} step`).toBe(expected);
}

test.describe('BET — mức cược (client) @mock', () => {
  test('GFA_BET_TC_001/002/003 — mặc định 0.01, tăng qua 13 mức, không vượt 300', async ({ game, page }) => {
    const server = new MockSlotServer({ balance: 100_000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await test.step('TC_001: bet mặc định 0.01', async () => {
      await game.spin(() => server.spinRequests().length);
      expect(server.spinRequests()[0]).toMatchObject({ totalBet: 0.01, domination: 0.01, line: 1, credit: 1 });
    });

    await test.step('TC_002: + lần lượt qua 12 mức', async () => {
      for (const level of BET_LEVELS.slice(1)) await stepBetAndSpin(game, server, 'up', level);
    });

    await test.step('TC_003: tại 300 bấm + vẫn là 300', async () => {
      await stepBetAndSpin(game, server, 'up', 300);
    });
  });

  test('GFA_BET_TC_004/005 — giảm từ 300 về 0.01, không thấp hơn 0.01', async ({ game, page }) => {
    // 13 bet steps x (wait idle + spin + reel animation) take ~40 s each under software WebGL.
    test.setTimeout(900_000);
    const server = new MockSlotServer({ balance: 100_000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.increaseBet(BET_LEVELS.length - 1);
    await game.spin(() => server.spinRequests().length);
    expect(server.spinRequests()[0].totalBet).toBe(300);

    for (const level of [...BET_LEVELS].reverse().slice(1)) await stepBetAndSpin(game, server, 'down', level);
    await stepBetAndSpin(game, server, 'down', 0.01);
  });

  test('GFA_BET_TC_010 — balance thấp hơn bet: không gửi spin', async ({ game, page }) => {
    const server = new MockSlotServer({ balance: 0.4 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.increaseBet(1);

    await game.tapSpin();
    await game.tapSpin();
    await expect
      .poll(() => server.spinRequests().length, { message: 'Client must block the spin (Insufficient Balance!)', timeout: 5_000 })
      .toBe(0);
  });
});

test.describe('BET — server chấp nhận mọi mức @live', () => {
  test('GFA_BET_TC_006 — successBet khớp totalBet ở cả 13 mức', async ({ game, wsRecorder }) => {
    // 13 bet steps x (wait idle + spin + reel animation) take ~40 s each under software WebGL.
    test.setTimeout(900_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.spin(() => wsRecorder.spinRequests().length);
    for (const level of BET_LEVELS.slice(1)) await stepBetAndSpin(game, wsRecorder, 'up', level);

    await expect.poll(() => wsRecorder.spinResponses().length).toBe(BET_LEVELS.length);
    wsRecorder.spinResponses().forEach((response, i) => {
      expect(response.code, `Bet ${BET_LEVELS[i]} must be accepted`).toBe(0);
      expect(response.successBet).toBe(BET_LEVELS[i]);
    });
  });
});
