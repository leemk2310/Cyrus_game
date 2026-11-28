import { envConfig } from '../../src/config/env.config';
import { Sym, evaluate, reelOf, round2, verifySpin } from '../../src/data/game.data';
import { test, expect } from '../../src/fixtures/base.fixture';

const BET_DOMINATION = 0.02;

/** TC id → [mô tả, ván nào chứng minh được TC]. */
const COVERAGE: Record<string, [string, (r: Record<string, any>) => boolean]> = {
  SD7_PAY_TC_002: ['3 of a kind', (r) => ways(r).some((w) => w.hits === 3)],
  SD7_PAY_TC_003: ['4 of a kind', (r) => ways(r).some((w) => w.hits === 4)],
  SD7_PAY_TC_004: ['5 of a kind', (r) => ways(r).some((w) => w.hits === 5)],
  SD7_PAY_TC_005: ['symbol cuộn 2-4, không có ở cuộn 1', (r) => hasSymbolMissingReel1(r.symbol)],
  SD7_PAY_TC_006: ['ways nhân theo số ô (>= 2 ways)', (r) => ways(r).some((w) => w.ways >= 2)],
  SD7_PAY_TC_007: ['nhiều ways win cùng lúc', (r) => ways(r).length >= 2],
  SD7_PAY_TC_008: ['symbol chỉ trên cuộn 1-2', (r) => hasTwoOfKind(r.symbol)],
  SD7_PAY_TC_011: ['"9" x3 ở min bet', (r) => ways(r).some((w) => w.symbol === Sym.NINE && w.hits === 3)],
  SD7_WILD_TC_001: ['Wild thay symbol', (r) => ways(r).some((w) => w.wildCells.length > 0)],
  SD7_WILD_TC_002: ['2 Scatter + Wild ở cuộn kế', (r) => scatterHits(r) === 2 && r.symbol.some((s: number, i: number) => s === Sym.WILD && reelOf(i) === 2)],
  SD7_SCAT_TC_004: ['Scatter không có ở cuộn 1', (r) => scatterReels(r.symbol).length >= 3 && !scatterReels(r.symbol).includes(0)],
  SD7_SCAT_TC_005: ['Scatter đứt quãng', (r) => scatterReels(r.symbol).length >= 3 && scatterHits(r) < 3],
};

const ways = (r: Record<string, any>) => evaluate(r.symbol, BET_DOMINATION).ways;
const scatterHits = (r: Record<string, any>) => evaluate(r.symbol, BET_DOMINATION).scatterHits;
const scatterReels = (board: number[]) => [...new Set(board.flatMap((s, i) => (s === Sym.SCATTER ? [reelOf(i)] : [])))];
const reelsOf = (board: number[], symbol: number) => new Set(board.flatMap((s, i) => (s === symbol ? [reelOf(i)] : [])));

function hasSymbolMissingReel1(board: number[]): boolean {
  return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].some((s) => {
    const reels = reelsOf(board, s);
    return !reels.has(0) && reels.has(1) && reels.has(2) && reels.has(3);
  });
}

function hasTwoOfKind(board: number[]): boolean {
  return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].some((s) => {
    const reels = reelsOf(board, s);
    const wild = reelsOf(board, Sym.WILD);
    return reels.has(0) && (reels.has(1) || wild.has(1)) && !reels.has(2) && !wild.has(2);
  });
}

/**
 * One long live session; every server rule is checked on the same real spins so that a failure
 * keeps its video. Rare cases that never appeared are listed as "NOT OBSERVED" annotations:
 * those TCs are NOT verified by this run.
 */
test.describe('PAY / WILD / SCAT — server QA @live', () => {
  test('SD7_PAY_TC_001..008/011, WILD_TC_001..004/008, SCAT_TC_004/005/007 — oracle trên N ván thật', async ({
    game,
    wsRecorder,
  }) => {
    const spins = envConfig.livePayoutSpins;
    test.setTimeout(spins * 12_000 + 180_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();

    let balance: number = wsRecorder.response('1001')!.acct.balance;
    for (let i = 0; i < spins; i++) {
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      const response = wsRecorder.spinResponses()[i];
      expect(response.code, `ván ${i + 1}`).toBe(0);
      const ticket = `ticket ${response.tnum}`;
      expect.soft(verifySpin(response, BET_DOMINATION), `SD7_PAY_TC_001 ${ticket}: ${JSON.stringify(response.symbol)}`).toEqual([]);
      expect.soft(round2(response.balance), `số dư ${ticket}`).toBe(round2(balance - 0.6 + response.totalWin));
      balance = response.balance;
      if (response.fgRemainAccumReward || response.freeGame) {
        test.info().annotations.push({ type: 'feature', description: `Feature ra ở ${ticket}, dừng thu thập` });
        break;
      }
      await game.waitUntilIdle();
    }

    const responses = wsRecorder.spinResponses();
    const wilds = responses.flatMap((r) => r.symbol.flatMap((s: number, i: number) => (s === Sym.WILD ? [reelOf(i)] : [])));
    expect.soft(wilds.filter((reel) => reel === 0 || reel === 4), 'SD7_WILD_TC_003: Wild chỉ ở cuộn 2-4').toEqual([]);

    const wayWins = responses.flatMap((r) => r.wayWins ?? []);
    expect.soft(wayWins.filter((w: any) => w.symbol === Sym.WILD), 'SD7_WILD_TC_008: Wild không trả riêng').toEqual([]);

    const multipliers = [...new Set(wayWins.filter((w: any) => w.wilds > 0 || w.wildWin?.length).map((w: any) => w.multiplier))];
    test.info().annotations.push({ type: 'SD7_WILD_TC_004', description: `multiplier Wild gặp được: ${multipliers.join(', ') || 'không có'}` });

    if (responses.length >= 150) {
      const reels = new Set(responses.flatMap((r) => scatterReels(r.symbol)));
      expect.soft([...reels].sort(), 'SD7_SCAT_TC_007: Scatter xuất hiện ở cả 5 cuộn').toEqual([0, 1, 2, 3, 4]);
    }

    for (const [id, [description, matches]] of Object.entries(COVERAGE)) {
      const found = responses.filter(matches);
      test.info().annotations.push({
        type: id,
        description: found.length
          ? `${description}: ${found.length} ván (vd ticket ${found[0].tnum})`
          : `NOT OBSERVED — ${description}: TC chưa được kiểm chứng`,
      });
    }
    await test.info().attach('spin-responses.json', { body: JSON.stringify(responses), contentType: 'application/json' });
  });
});
