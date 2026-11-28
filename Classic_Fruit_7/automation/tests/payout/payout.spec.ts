import { envConfig } from '../../src/config/env.config';
import { test, expect } from '../../src/fixtures/base.fixture';
import { PAYLINES, Sym, evaluate, round2 } from '../../src/data/game.data';

const DOMINATION = 0.02;

test.describe('PAY — server QA @live', () => {
  test('CF7_PAY_TC_001..011 — oracle trên N ván thật', async ({ page, game, wsRecorder }) => {
    const spins = envConfig.livePayoutSpins;
    test.setTimeout(spins * 40_000 + 300_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();
    let balance: number = wsRecorder.response('1001')!.acct.balance;
    let shots = 0;
    for (let i = 0; i < spins; i++) {
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      const r = wsRecorder.spinResponses()[i];
      expect(r.code).toBe(0);
      const expected = evaluate(r.symbol, DOMINATION);
      const context = `ticket ${r.tnum} ${JSON.stringify(r.symbol)}`;
      expect.soft(round2(r.totalWin), `CF7_PAY_TC_001 totalWin ${context}`).toBe(expected.totalWin);
      const got = (r.lineWins ?? []).map((w: any) => `${w.line}:${w.symbol}x${w.hits}=${round2(w.win)}`).sort();
      expect.soft(got, `lineWins ${context}`).toEqual(expected.lines.map((w) => `${w.line}:${w.symbol}x${w.hits}=${w.win}`).sort());
      expect.soft(round2((r.symbolWins ?? []).reduce((s: number, w: any) => s + w.win, 0)), `scatter ${context}`).toBe(expected.scatterWin);
      expect.soft(round2(r.balance), `số dư ticket ${r.tnum}`).toBe(round2(balance - 0.1 + r.totalWin));
      balance = r.balance;
      if (r.totalWin > 0 && shots < 4) {
        shots++;
        await page.waitForTimeout(2_000);
        await test.info().attach(`live-win-${r.tnum}`, { body: await page.screenshot(), contentType: 'image/png' });
      }
      await game.finishRound(r.totalWin);
    }

    const all = wsRecorder.spinResponses().map((r) => ({ r, e: evaluate(r.symbol, DOMINATION) }));
    const notFromLeft = (board: number[]) => Object.values(PAYLINES).some((cells) => {
      const line = cells.map((c) => board[c]);
      return line[1] !== line[0] && line[1] !== Sym.BELL && line[1] === line[2] && line[2] === line[3];
    });
    type Row = (typeof all)[number];
    const cover: [string, string, (x: Row) => boolean][] = [
      ['CF7_PAY_TC_002', 'Cherry 2', (x) => x.e.lines.some((w) => w.symbol === Sym.CHERRY && w.hits === 2)],
      ['CF7_PAY_TC_003', '3 of a kind', (x) => x.e.lines.some((w) => w.hits === 3)],
      ['CF7_PAY_TC_004', '4 of a kind', (x) => x.e.lines.some((w) => w.hits === 4)],
      ['CF7_PAY_TC_005', '5 of a kind', (x) => x.e.lines.some((w) => w.hits === 5)],
      ...[1, 2, 3, 4, 5].map((n): [string, string, (x: Row) => boolean] => ['CF7_PAY_TC_006', `payline ${n}`, (x) => x.e.lines.some((w) => w.line === n)]),
      ['CF7_PAY_TC_007', 'nhiều line', (x) => x.e.lines.length >= 2],
      ['CF7_PAY_TC_008', 'Scatter 3', (x) => x.e.scatterHits === 3],
      ['CF7_PAY_TC_009', 'Scatter 4+', (x) => x.e.scatterHits >= 4],
      ['CF7_PAY_TC_010', '3 giống nhau từ cuộn 2', (x) => notFromLeft(x.r.symbol)],
      ['CF7_PAY_TC_011', 'Seven thắng', (x) => x.e.lines.some((w) => w.symbol === Sym.SEVEN)],
    ];
    for (const [id, description, matches] of cover) {
      const found = all.filter(matches);
      test.info().annotations.push({
        type: id,
        description: found.length ? `${description}: ${found.length} ván (vd ticket ${found[0].r.tnum})` : `NOT OBSERVED — ${description}`,
      });
    }
    await test.info().attach('spin-responses.json', { body: JSON.stringify(all.map((x) => x.r)), contentType: 'application/json' });
  });
});
