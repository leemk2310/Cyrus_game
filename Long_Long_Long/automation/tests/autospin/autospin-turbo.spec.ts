import { test, expect } from '../../src/fixtures/base.fixture';
import { AUTO_SPIN_OPTIONS, Sym, boardWithPayline } from '../../src/data/game.data';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame } from '../../src/helpers/sessions';
import type { AutoSpinOption } from '../../src/pages/game.page';

const TC_BY_COUNT: Record<number, string> = { 5: '002', 10: '003', 25: '004', 50: '005', 100: '006' };

test.describe('AUTO @mock', () => {
  test('LLL_AUTO_TC_001 — mở panel Auto và đóng bằng ✕', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.openAutoPanel();
    await expect(page).toHaveScreenshot('auto-panel.png', { clip: await game.regionClip('bottomPanel') });
    await game.chooseAutoOption('close');
    await expectUnchangedFor(() => server.spinRequests().length, 5_000, 'Đóng panel không được quay');
    expect(server.spinRequests()).toHaveLength(0);
  });

  for (const count of AUTO_SPIN_OPTIONS) {
    test(`LLL_AUTO_TC_${TC_BY_COUNT[count]} — Auto ${count} quay đúng ${count} ván`, async ({ page, game }) => {
      test.setTimeout(count * 9_000 + 240_000);
      const server = await openMockGame(page, game);
      if (count > 5) await game.toggleTurbo();
      await game.startAutoSpin(String(count) as AutoSpinOption);
      await expect.poll(() => server.spinRequests().length, { timeout: count * 9_000 }).toBe(count);
      await expectUnchangedFor(() => server.spinRequests().length, 10_000, 'Auto phải dừng');
    });
  }

  test('LLL_AUTO_TC_007 — Auto ∞ và Stop', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await game.startAutoSpin('infinite');
    await expect.poll(() => server.spinRequests().length, { timeout: 120_000 }).toBeGreaterThanOrEqual(6);
    await game.stopAutoSpin();
    const atStop = server.spinRequests().length;
    await game.waitUntilIdle();
    expect(server.spinRequests().length, 'tối đa 1 ván đang quay').toBeLessThanOrEqual(atStop + 1);
    await expectUnchangedFor(() => server.spinRequests().length, 10_000, 'Không gửi thêm request');
  });

  test('LLL_AUTO_TC_008 — −/+ và Menu bị khóa khi Auto', async ({ page, game, rules }) => {
    const server = await openMockGame(page, game);
    await game.startAutoSpin('10');
    await expect.poll(() => server.spinRequests().length, { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
    await game.increaseBet();
    await game.decreaseBet();
    await game.increaseBet();
    await game.tapMenuButton();
    await page.waitForTimeout(1_000);
    await game.tapMenuItem('rules');
    await expect(rules.root, 'Menu không mở khi Auto').toBeHidden();
    await expect.poll(() => server.spinRequests().length, { timeout: 150_000 }).toBe(10);
    expect(server.spinRequests().every((r) => r.totalBet === 0.02)).toBe(true);
  });

  test('LLL_AUTO_TC_009 — Auto 5 đi qua ván thắng, không bị kẹt', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.queueBoards(boardWithPayline([0, 3, 0]), boardWithPayline([Sym.YELLOW, Sym.YELLOW, Sym.YELLOW]));
    await game.startAutoSpin('5');
    await expect.poll(() => server.spinRequests().length, { timeout: 120_000, message: 'đủ 5 ván không cần thao tác' }).toBe(5);
    await game.waitUntilIdle();
    await test.info().attach('after-auto', { body: await page.screenshot(), contentType: 'image/png' });
    test.info().annotations.push({ type: 'manual-check', description: `Số dư cuối phải là ${server.currentBalance()}` });
  });
});

test.describe('TURBO @mock', () => {
  test('LLL_TURBO_TC_001 — bật / tắt Turbo', async ({ page, game }) => {
    await openMockGame(page, game);
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(true);
    await expect(page).toHaveScreenshot('turbo-on.png', { clip: await game.regionClip('bottomPanel') });
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(false);
  });

  test('LLL_TURBO_TC_002/003 — Turbo nhanh hơn và không đổi request', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game);
    const measure = async (): Promise<number> => {
      let total = 0;
      for (let i = 0; i < 10; i++) {
        const startedAt = Date.now();
        await game.spin(() => server.spinRequests().length);
        await game.waitUntilIdle(60_000, 600);
        total += Date.now() - startedAt;
      }
      return total / 10;
    };
    const normal = await measure();
    await game.toggleTurbo();
    const turbo = await measure();
    test.info().annotations.push({ type: 'timing', description: `normal ${normal.toFixed(0)} ms, turbo ${turbo.toFixed(0)} ms` });
    expect(turbo).toBeLessThan(normal * 0.9);
    const shape = (r: Record<string, any>) => ({ ...r, serialNo: undefined });
    expect(shape(server.spinRequests()[10])).toEqual(shape(server.spinRequests()[0]));
  });
});
