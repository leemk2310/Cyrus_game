import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame } from '../../src/helpers/sessions';

test.describe('NETWORK @mock', () => {
  test('SD7_NET_TC_001 — mất kết nối khi rảnh, reload và quay được', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await server.dropConnection();
    await expect(page).toHaveScreenshot('connection-error.png', { clip: await game.regionClip('popup') });
    await expect(async () => {
      await game.tapPopupButton('single');
      await expect.poll(() => server.connectionCount(), { timeout: 5_000 }).toBe(2);
    }).toPass({ timeout: 30_000 });
    await game.enterGame();
    await game.spin(() => server.spinRequests().length);
  });

  test('SD7_NET_TC_002 — mất kết nối ngay sau Spin: không tự gửi lại bet', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.holdSpinResponses(true);
    await game.spin(() => server.spinRequests().length);
    await server.dropConnection();
    server.holdSpinResponses(false);
    await page.reload();
    await game.enterGame();
    await expectUnchangedFor(() => server.spinRequests().length, 10_000, 'Không tự gửi lại 4111');
    expect(server.spinRequests()).toHaveLength(1);
  });

  test('SD7_NET_TC_004 — mạng chậm, bấm Spin liên tục: 1 request đang chờ', async ({ page, game }) => {
    // Each tap takes 2-3 s under headless software rendering: the delay must outlast all five.
    const server = await openMockGame(page, game, { spinResponseDelayMs: 30_000 });
    await game.spin(() => server.spinRequests().length);
    for (let i = 0; i < 5; i++) {
      await game.tapSpin();
      await page.waitForTimeout(500);
    }
    expect(server.spinResponses(), 'response chưa về').toHaveLength(0);
    expect(server.spinRequests()).toHaveLength(1);
  });

  test('SD7_NET_TC_006 — server trả Session Expired (code 7)', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    server.failNextSpin(7);
    await game.spin(() => server.spinRequests().length);
    await expect(page).toHaveScreenshot('session-expired.png', { clip: await game.regionClip('popup') });
    await expect(async () => {
      await game.tapPopupButton('single');
      await expect.poll(() => server.connectionCount(), { timeout: 5_000 }).toBe(2);
    }).toPass({ timeout: 30_000 });
  });
});

test.describe('NETWORK — server QA @live', () => {
  test('SD7_NET_TC_003 — heartbeat mỗi ~30 s', async ({ game, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    const beats = () => wsRecorder.sent.filter((f) => f.cmd === '6');
    await expect.poll(() => beats().length, { timeout: 150_000, intervals: [2_000] }).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < beats().length; i++) {
      const gap = (beats()[i].at - beats()[i - 1].at) / 1_000;
      expect.soft(gap, `khoảng cách heartbeat ${i}`).toBeGreaterThan(25);
      expect.soft(gap).toBeLessThan(35);
    }
    const replies = wsRecorder.received.filter((f) => f.cmd === '6');
    expect(replies.length).toBeGreaterThan(0);
    for (const reply of replies) expect.soft(reply.body).toMatchObject({ code: 0, timeZone: '+0800' });
  });
});
