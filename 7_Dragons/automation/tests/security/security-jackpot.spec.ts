import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { TamperingProxy } from '../../src/mocks/tampering-proxy';
import type { GamePage } from '../../src/pages/game.page';

/** Spins once through the proxy and returns the server answer to the (tampered) request. */
async function spinThroughProxy(game: GamePage, proxy: TamperingProxy): Promise<Record<string, any>> {
  await game.open(envConfig.gameUrl);
  await game.enterGame();
  await game.spin(() => proxy.spinRequests().length);
  await expect.poll(() => proxy.spinResponses().length, { timeout: 30_000 }).toBe(1);
  return proxy.spinResponses()[0];
}

const forgedBets = [
  { id: 'GFA_SEC_TC_001', title: 'totalBet 0.02 không thuộc danh sách', bet: 0.02 },
  { id: 'GFA_SEC_TC_002', title: 'totalBet âm -1', bet: -1 },
  { id: 'GFA_SEC_TC_002b', title: 'totalBet = 0', bet: 0 },
  { id: 'GFA_SEC_TC_003', title: 'totalBet 301 vượt max', bet: 301 },
];

test.describe('SECURITY — giả mạo request tới server QA @live', () => {
  for (const forged of forgedBets) {
    test(`${forged.id} — ${forged.title} bị từ chối`, async ({ game, page }) => {
      const proxy = new TamperingProxy((cmd, body) =>
        cmd === '4111' ? { ...body, totalBet: forged.bet, domination: forged.bet, unit: forged.bet } : body,
      );
      await proxy.attach(page);
      const response = await spinThroughProxy(game, proxy);

      expect(response.code, `Server must reject totalBet=${forged.bet}`).not.toBe(0);
      expect(response.tnum, 'No ticket may be created').toBeUndefined();
    });
  }

  test('GFA_SEC_TC_004 — spin với gameCode khác bị từ chối', async ({ game, page }) => {
    const proxy = new TamperingProxy((cmd, body) => (cmd === '4111' ? { ...body, gameCode: 'sRomaII' } : body));
    await proxy.attach(page);
    const response = await spinThroughProxy(game, proxy);
    expect(response.code, 'Spin for a game not opened in this session must be rejected').not.toBe(0);
  });

  test('GFA_FR_TC_021 — giả mạo freeRound=1 không được quay miễn phí', async ({ game, page }) => {
    const proxy = new TamperingProxy((cmd, body) => (cmd === '4111' ? { ...body, freeRound: 1 } : body));
    await proxy.attach(page);
    const response = await spinThroughProxy(game, proxy);
    const bet = proxy.spinRequests()[0].totalBet as number;

    if (response.code === 0) {
      const expected = Math.round((proxy.loginBalance() - bet + response.totalWin) * 100) / 100;
      expect(Math.round(response.balance * 100) / 100, 'Forged free round must still be charged').toBe(expected);
      expect(response.freeRoundResponse, 'No free round state may be created').toBeUndefined();
    } else {
      expect(response.code).not.toBe(0);
    }
  });
});

test.describe('JACKPOT — nguồn dữ liệu meter @live', () => {
  test('GFA_JP_TC_005 — server gửi thông tin pool jackpot (F1)', async ({ game, wsRecorder }) => {
    test.fail(true, 'Known defect F1: no JACKPOT_INFO frame, the meter shows client-side random values from a dummy pool');
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.spin(() => wsRecorder.spinRequests().length);
    await expect.poll(() => wsRecorder.spinResponses().length).toBe(1);

    const knownCommands = ['1001', '4110', '4111', '6'];
    const jackpotFrames = wsRecorder.receivedCommands().filter((cmd) => !knownCommands.includes(cmd));
    expect(jackpotFrames, 'A jackpot pool command must be received').not.toHaveLength(0);
  });
});
