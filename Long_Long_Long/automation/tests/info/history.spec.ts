import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import type { GamePage } from '../../src/pages/game.page';
import type { WsRecorder } from '../../src/helpers/ws-recorder';

async function playTwoSpins(game: GamePage, recorder: WsRecorder): Promise<number[]> {
  await game.open(envConfig.gameUrl);
  await game.enterGame();
  for (let i = 1; i <= 2; i++) {
    await game.spin(() => recorder.spinRequests().length);
    await expect.poll(() => recorder.spinResponses().length, { timeout: 30_000 }).toBe(i);
    // A winning spin stays in its presentation until Spin is tapped (L1).
    if (recorder.spinResponses()[i - 1].totalWin > 0) {
      await game.page.waitForTimeout(5_000);
      await game.collectWin();
    } else await game.waitUntilIdle();
  }
  return recorder.spinResponses().map((r) => r.tnum);
}

test.describe('HISTORY — server QA @live', () => {
  test('LLL_HIST_TC_001 — mở History đúng ngày GMT+8, đóng', async ({ game, history }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.chooseMenuItem('history');
    await expect(history.root).toBeVisible();
    await expect(history.title).toHaveText(/Bet History/i);
    for (const column of ['Bet Time', 'Ticket No.', 'Bet Amount', 'Profit']) {
      await expect.soft(history.columnHeader(column), column).toBeVisible();
    }
    const today = new Date(Date.now() + 8 * 3_600_000);
    const value = await history.dateInput.inputValue();
    expect.soft(value).toContain(String(today.getUTCFullYear()));
    expect.soft(value).toContain(String(today.getUTCDate()).padStart(2, '0'));
    await history.close();
    await expect(history.root).toBeHidden();
  });

  test('LLL_HIST_TC_002 — ván vừa quay có trong History (nghi lỗi D1)', async ({ game, history, wsRecorder }) => {
    const tickets = await playTwoSpins(game, wsRecorder);
    await game.chooseMenuItem('history');
    for (const ticket of tickets) await expect(history.rowWithTicket(ticket), `ticket ${ticket}`).toBeVisible({ timeout: 30_000 });
  });

  test('LLL_HIST_TC_003 — request History thành công, không có "//" (nghi lỗi D1)', async ({ page, game }) => {
    const urls: string[] = [];
    const failures: string[] = [];
    page.on('request', (r) => r.url().includes('betHistory') && r.url().includes('.action') && urls.push(r.url()));
    page.on('requestfailed', (r) => r.url().includes('.action') && failures.push(r.failure()?.errorText ?? 'failed'));
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    const response = page.waitForResponse((r) => r.url().includes('betHistory') && r.url().includes('.action'), { timeout: 30_000 }).catch(() => null);
    await game.chooseMenuItem('history');
    const result = await response;
    await expect.poll(() => urls.length).toBeGreaterThan(0);
    // SEC_TC_006 is an observation: only the parameter names are recorded, never their values.
    const names = [...new URL(urls[0]).searchParams.keys()].filter((k) => /sid|token|session/i.test(k));
    test.info().annotations.push({ type: 'LLL_SEC_TC_006', description: `Query có tham số phiên: ${names.join(', ') || 'không'}` });
    expect.soft(new URL(urls[0]).pathname, 'URL không được có "//"').not.toContain('//');
    expect.soft(failures, 'không lỗi CORS / mạng').toEqual([]);
    expect(result?.status()).toBe(200);
  });

  test('LLL_HIST_TC_004 — chọn ngày hôm qua', async ({ page, game, history }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.chooseMenuItem('history');
    const before = await history.dateInput.inputValue();
    // The field is a native date input: its picker is not part of the DOM, so the value is typed.
    const yesterday = new Date(Date.now() + 8 * 3_600_000 - 86_400_000).toISOString().slice(0, 10);
    await history.dateInput.fill(yesterday);
    await expect(history.dateInput).toHaveValue(yesterday);
    expect(yesterday).not.toBe(before);
    await test.info().attach('history-yesterday', { body: await page.screenshot(), contentType: 'image/png' });
    await expect(history.root).toBeVisible();
  });
});
