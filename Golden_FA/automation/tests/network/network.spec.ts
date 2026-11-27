import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { MockSlotServer } from '../../src/mocks/mock-slot-server';

/**
 * Network loss is simulated by closing the WebSocket from the mock server side: the game gets the same
 * onclose event as when the network drops. The game shows "Connection Error!" with one Yes button that reloads.
 */
test.describe('NET — mất kết nối @mock', () => {
  test('GFA_NET_TC_001 — mất kết nối khi idle: báo Connection Error, Yes tải lại game', async ({ game, page }) => {
    test.setTimeout(600_000);
    const server = new MockSlotServer();
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    expect(server.connectionCount()).toBe(1);

    await server.dropConnection();
    await expect.poll(() => game.isOrangeButtonAt('single'), { message: 'Connection Error popup must be shown', timeout: 15_000 }).toBe(true);

    const reloaded = page.waitForEvent('load', { timeout: 20_000 });
    await game.tapPopupButton('single');
    await reloaded;
    await expect.poll(() => server.connectionCount(), { message: 'Game must reconnect after reload', timeout: 120_000 }).toBe(2);
    await game.enterGame();
    await game.spin(() => server.spinRequests().length);
  });

  test('GFA_NET_TC_002 — mất kết nối ngay sau khi bấm Spin: không gửi lại bet', async ({ game, page }) => {
    test.setTimeout(600_000);
    const server = new MockSlotServer();
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    server.holdSpinResponses(true);
    await game.spin(() => server.spinRequests().length);
    await server.dropConnection();
    await expect.poll(() => game.isOrangeButtonAt('single'), { message: 'Connection Error popup must be shown', timeout: 15_000 }).toBe(true);

    server.holdSpinResponses(false);
    const reloaded = page.waitForEvent('load', { timeout: 20_000 });
    await game.tapPopupButton('single');
    await reloaded;
    await game.enterGame();
    await expectUnchangedFor(() => server.spinRequests().length, 5_000, 'The lost bet must not be re-sent automatically');
    expect(server.spinRequests(), 'Only the original spin was sent').toHaveLength(1);
  });

  test('GFA_NET_TC_006 — mạng chậm (response 6 s): bấm Spin liên tục không gửi trùng', async ({ game, page }) => {
    test.setTimeout(600_000);
    const server = new MockSlotServer({ spinResponseDelayMs: 6_000 });
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    // Taps are slow under software WebGL, so a tap can land after the response arrived; that legitimately
    // starts a new spin. The defect would be a second request while one is still unanswered.
    for (let i = 1; i <= 5; i++) {
      await game.waitUntilIdle();
      await game.spin(() => server.spinRequests().length);
      const deadline = Date.now() + 5_000;
      while (Date.now() < deadline && server.spinResponses().length < server.spinRequests().length) {
        await game.tapSpin();
        await page.waitForTimeout(500);
      }
      await expect.poll(() => server.spinResponses().length, { timeout: 15_000 }).toBe(server.spinRequests().length);
    }
    const events = [...server.requests.filter((f) => f.cmd === '4111').map((f) => ({ at: f.at, kind: 'req' })),
      ...server.responses.filter((f) => f.cmd === '4111').map((f) => ({ at: f.at, kind: 'res' }))].sort((a, b) => a.at - b.at);
    const timeline = events.map((e) => `${e.kind}@${e.at}`).join(' ');
    test.info().annotations.push({ type: 'timeline', description: timeline });
    let pending = 0;
    for (const e of events) {
      pending += e.kind === 'req' ? 1 : -1;
      expect(pending, `At most one unanswered spin request at a time. Timeline: ${timeline}`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('NET — heartbeat @live', () => {
  test('GFA_NET_TC_003 — heartbeat (lệnh 6) gửi định kỳ ~30 s, server trả code 0, timeZone +0800', async ({ game, wsRecorder }) => {
    test.setTimeout(300_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await expect
      .poll(() => wsRecorder.sent.filter((f) => f.cmd === '6').length, { message: 'At least 3 heartbeats', timeout: 150_000, intervals: [2_000] })
      .toBeGreaterThanOrEqual(3);
    const beats = wsRecorder.sent.filter((f) => f.cmd === '6').map((f) => f.at);
    const gaps = beats.slice(1).map((t, i) => (t - beats[i]) / 1000);
    test.info().annotations.push({ type: 'heartbeat gaps (s)', description: gaps.map((g) => g.toFixed(1)).join(', ') });
    for (const gap of gaps) {
      expect(gap, 'Heartbeat interval ~30 s').toBeGreaterThan(25);
      expect(gap, 'Heartbeat interval ~30 s').toBeLessThan(35);
    }
    const replies = wsRecorder.received.filter((f) => f.cmd === '6').map((f) => f.body);
    expect(replies.length).toBeGreaterThanOrEqual(3);
    for (const reply of replies) expect(reply).toMatchObject({ code: 0, timeZone: '+0800' });
  });
});
