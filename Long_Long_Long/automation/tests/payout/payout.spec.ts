import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { PAYLINE_INDEXES, Sym, paylineOf, payoutMultiplier, round2 } from '../../src/data/game.data';

const BET = 0.02;

test.describe('PAY — server QA @live', () => {
  test('LLL_PAY_TC_001..007 — oracle trên N ván thật', async ({ page, game, wsRecorder }) => {
    const spins = envConfig.livePayoutSpins;
    test.setTimeout(spins * 25_000 + 300_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    let balance: number = wsRecorder.response('1001')!.acct.balance;
    const winShots = new Set<number>();
    for (let i = 0; i < spins; i++) {
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      const r = wsRecorder.spinResponses()[i];
      expect(r.code).toBe(0);
      const multiplier = payoutMultiplier(paylineOf(r.symbol));
      expect.soft(round2(r.totalWin), `LLL_PAY_TC_001 ticket ${r.tnum} ${JSON.stringify(r.symbol)}`).toBe(round2(BET * multiplier));
      expect.soft(round2(r.balance), `số dư ticket ${r.tnum}`).toBe(round2(balance - BET + r.totalWin));
      balance = r.balance;
      if (r.totalWin > 0) {
        await page.waitForTimeout(5_000);
        // One screenshot per kind of win proves the payline mapping on screen.
        if (!winShots.has(multiplier)) {
          winShots.add(multiplier);
          await test.info().attach(`live-win-x${multiplier}-${r.tnum}`, { body: await page.screenshot(), contentType: 'image/png' });
        }
        await game.collectWin();
      } else await game.waitUntilIdle();
    }

    const all = wsRecorder.spinResponses();
    const line = (r: Record<string, any>) => paylineOf(r.symbol);
    const same = (r: Record<string, any>, s: number) => line(r).every((x) => x === s);
    const otherRows = [0, 3, 9, 12];
    const cover: [string, string, (r: Record<string, any>) => boolean][] = [
      ['LLL_PAY_TC_002', '3 rồng vàng', (r) => same(r, Sym.YELLOW)],
      ['LLL_PAY_TC_003', '3 rồng đỏ', (r) => same(r, Sym.RED)],
      ['LLL_PAY_TC_004', '3 rồng xanh', (r) => same(r, Sym.GREEN)],
      ['LLL_PAY_TC_005', 'ANY', (r) => payoutMultiplier(line(r)) === 8],
      ['LLL_PAY_TC_006', 'payline có ô trống', (r) => line(r).includes(Sym.BLANK)],
      ['LLL_PAY_TC_007', '3 rồng cùng màu ngoài payline', (r) => otherRows.some((start) => {
        const row = [r.symbol[start], r.symbol[start + 1], r.symbol[start + 2]];
        return start !== PAYLINE_INDEXES[0] && row[0] !== 0 && row.every((x) => x === row[0]);
      })],
    ];
    for (const [id, description, matches] of cover) {
      const found = all.filter(matches);
      test.info().annotations.push({
        type: id,
        description: found.length ? `${description}: ${found.length} ván (vd ticket ${found[0].tnum})` : `NOT OBSERVED — ${description}`,
      });
    }
    await test.info().attach('spin-responses.json', { body: JSON.stringify(all), contentType: 'application/json' });
  });
});
