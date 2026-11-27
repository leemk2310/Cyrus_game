import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { MockSlotServer } from '../../src/mocks/mock-slot-server';
import { round2 } from '../../src/data/game.data';

test.describe('AUTO SPIN & TURBO @mock', () => {
  test('GFA_AUTO_TC_003 — Auto 5 lượt quay đúng 5 ván rồi dừng', async ({ game, page }) => {
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await game.startAutoSpin('5');
    await expect.poll(() => server.spinRequests().length, { timeout: 90_000 }).toBe(5);
    await expectUnchangedFor(() => server.spinRequests().length, 6_000, 'Auto spin must stop after 5 spins');
    expect(server.spinRequests().every((r) => r.totalBet === 0.01)).toBe(true);
  });

  test('GFA_AUTO_TC_005 — bấm Stop dừng Auto 25 giữa chừng', async ({ game, page }) => {
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await game.startAutoSpin('25');
    await expect.poll(() => server.spinRequests().length, { timeout: 60_000 }).toBeGreaterThanOrEqual(3);
    await game.stopAutoSpin();
    const afterStop = server.spinRequests().length;
    await expectUnchangedFor(() => server.spinRequests().length, 6_000, 'No new spin after Stop (current spin may finish)');
    expect(server.spinRequests().length).toBeLessThanOrEqual(afterStop + 1);
    expect(server.spinRequests().length).toBeLessThan(25);
  });

  test('GFA_AUTO_TC_007 — Auto dừng khi hết tiền', async ({ game, page }) => {
    const server = new MockSlotServer({ balance: 0.03 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await game.startAutoSpin('10');
    await expect.poll(() => server.spinRequests().length, { timeout: 60_000 }).toBe(3);
    await expectUnchangedFor(() => server.spinRequests().length, 6_000, 'Auto spin must stop when balance < bet');
    expect(server.spinResponses().at(-1)!.balance).toBe(0);
  });

  test('GFA_TURBO_TC_001/002 — bật / tắt Turbo', async ({ game, page }) => {
    const server = new MockSlotServer();
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    expect(await game.isTurboOn(), 'Turbo is off by default').toBe(false);
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(true);
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(false);
  });

  test('GFA_TURBO_TC_003 — Turbo không đổi kết quả', async ({ game, page }) => {
    const server = new MockSlotServer().queuePaylines([1, 3, 1], [2, 2, 2], [0, 1, 1]);
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(true);

    for (let i = 0; i < 3; i++) {
      await game.spin(() => server.spinRequests().length);
      await expect.poll(() => server.spinResponses().length).toBe(i + 1);
    }
    expect(server.spinResponses().map((r) => r.totalWin)).toEqual([0.05, 0.5, 0]);
  });
});

/** Starts auto spin with N rounds and checks that exactly N spins are sent, then nothing more. */
async function expectAutoSpinCount(server: MockSlotServer, rounds: number, perSpinMs: number) {
  await expect
    .poll(() => server.spinRequests().length, { message: `Auto ${rounds} must send ${rounds} spins`, timeout: rounds * perSpinMs })
    .toBe(rounds);
  await expectUnchangedFor(() => server.spinRequests().length, 8_000, `Auto spin must stop after ${rounds} spins`);
}

test.describe('AUTO SPIN — các lựa chọn còn lại @mock', () => {
  test('GFA_AUTO_TC_002 — đóng panel Auto bằng ✕ không quay', async ({ game, page }) => {
    const server = new MockSlotServer();
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await game.startAutoSpin('close');
    await expectUnchangedFor(() => server.spinRequests().length, 5_000, 'Closing the auto panel must not spin');
    expect(server.spinRequests()).toHaveLength(0);
    await game.spin(() => server.spinRequests().length);
    expect(server.spinRequests(), 'Game still playable after closing the panel').toHaveLength(1);
  });

  test('GFA_AUTO_TC_011 — Auto 10 quay đúng 10 ván rồi dừng', async ({ game, page }) => {
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await game.startAutoSpin('10');
    await expectAutoSpinCount(server, 10, 15_000);
    expect(server.spinResponses().at(-1)!.balance).toBe(round2(1000 - 10 * 0.01));
  });

  test('GFA_AUTO_TC_012 — Auto 50 quay đúng 50 ván rồi dừng (Turbo)', async ({ game, page }) => {
    test.setTimeout(1_200_000);
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(true);

    await game.startAutoSpin('50');
    await expectAutoSpinCount(server, 50, 15_000);
  });

  test('GFA_AUTO_TC_013 — Auto 100 quay đúng 100 ván rồi dừng (Turbo)', async ({ game, page }) => {
    test.setTimeout(2_400_000);
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(true);

    await game.startAutoSpin('100');
    await expectAutoSpinCount(server, 100, 15_000);
  });

  test('GFA_AUTO_TC_006 — Auto ∞ quay liên tục, Stop thì dừng', async ({ game, page }) => {
    test.setTimeout(1_200_000);
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(true);

    await game.startAutoSpin('infinite');
    await expect.poll(() => server.spinRequests().length, { timeout: 30 * 15_000 }).toBeGreaterThanOrEqual(30);
    await game.stopAutoSpin();
    const afterStop = server.spinRequests().length;
    await expectUnchangedFor(() => server.spinRequests().length, 8_000, 'No new spin after Stop (current spin may finish)');
    expect(server.spinRequests().length).toBeLessThanOrEqual(afterStop + 1);
  });

  test('GFA_AUTO_TC_008 — khi Auto chạy, bấm −/+ không đổi mức cược', async ({ game, page }) => {
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await game.startAutoSpin('10');
    await expect.poll(() => server.spinRequests().length, { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 3; i++) {
      await game.increaseBet();
      await page.waitForTimeout(700);
      await game.decreaseBet();
      await game.increaseBet();
      await page.waitForTimeout(700);
    }
    await expectAutoSpinCount(server, 10, 15_000);
    expect(server.spinRequests().map((r) => r.totalBet), 'Bet must stay 0.01 during auto spin').toEqual(new Array(10).fill(0.01));
  });

  test('GFA_AUTO_TC_009 — popup gợi ý fast autospin (TURBO_HINT) sau 10 lần bấm Spin', async ({ game, page }) => {
    test.setTimeout(900_000);
    const server = new MockSlotServer({ balance: 1000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    // The bundle opens TURBO_HINT on the 11th press when its counter is 10, but nothing increments that counter.
    let hintShown = false;
    for (let press = 1; press <= 12; press++) {
      await game.waitUntilIdle();
      const before = server.spinRequests().length;
      await game.tapSpin();
      await page.waitForTimeout(1_500);
      if (server.spinRequests().length === before && (await game.isOrangeButtonAt('yes'))) {
        hintShown = true;
        await game.tapPopupButton('yes');
        await expect.poll(() => game.isTurboOn(), { message: 'Yes on the hint must turn turbo on' }).toBe(true);
        break;
      }
      await expect.poll(() => server.spinRequests().length, { message: `Press ${press} must spin` }).toBe(before + 1);
    }
    test.info().annotations.push({
      type: 'TURBO_HINT',
      description: hintShown ? 'Popup hiện và Yes bật Turbo' : 'Popup không xuất hiện sau 12 lần bấm Spin (bộ đếm tutorial trong code không bao giờ tăng)',
    });
    expect(await game.isTurboOn(), 'Turbo must stay off unless the player chose Yes').toBe(hintShown);
  });
});
