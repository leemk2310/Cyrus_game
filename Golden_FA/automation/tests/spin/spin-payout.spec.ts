import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import * as fs from 'node:fs';
import { BET_LEVELS, paylineOf, payoutMultiplier, round2 } from '../../src/data/game.data';

interface SpinLog {
  spin: number;
  tnum: number;
  videoSec: number;
  bet: number;
  payline: string;
  combo: string;
  jackpot: number;
  expectedWin: number;
  totalWin: number;
  expectedBalance: number;
  balance: number;
  code: number;
  extraKeys: string;
  result: string;
}

/** Keys every normal spin response has; anything else (e.g. jackpot info) is logged for analysis. */
const STANDARD_KEYS = new Set(['code', 'timeStamp', 'totalWin', 'balance', 'successBet', 'tnum', 'symbol', 'roundId', 'wayWins',
  'wildWins', 'featureResults', 'gameStatus', 'lineWins', 'patternIndexs']);

const COMBO = ['blank', 'Red', 'Blue', 'Green'];
function comboName(payline: number[]): string {
  const m = payoutMultiplier(payline);
  if (m === 0) return 'no win';
  if (m === 5) return 'Any 3 (5x)';
  return `3 ${COMBO[payline[0]]} (${m}x)`;
}

/** Jackpot amount carried by a spin response (jpWinInfo.jpWinAmount), 0 when none. */
function jackpotOf(response: Record<string, any>): number {
  const info = response.jpWinInfo;
  const list = Array.isArray(info) ? info : info ? [info] : [];
  return round2(list.reduce((sum: number, j: any) => sum + Number(j.jpWinAmount ?? 0), 0));
}

/**
 * Oracle test on the REAL QA server: every spin response is checked against the paytable
 * (100x / 50x / 25x / Any 3 = 5x of total bet, blank on payline = 0) and balance continuity.
 * Run with --workers=1 (npm run test:live): the QA guest account may be shared.
 */
test.describe('SPIN & PAYOUT — server QA @live', () => {
  test('GFA_SPIN_TC_001/003/010 + PAY oracle — trả thưởng & balance đúng cho N ván thật', async ({ game, wsRecorder }) => {
    const spins = envConfig.livePayoutSpins;
    // A real spin incl. reel animation takes ~15 s under software WebGL.
    test.setTimeout(180_000 + spins * 20_000);
    const videoStart = Date.now(); // the page (and its video) was created just before the test body
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.increaseBet(2);
    // Turbo only shortens the animation; GFA_TURBO_TC_003 shows it does not change results.
    await game.toggleTurbo();
    await expect.poll(() => game.isTurboOn()).toBe(true);

    // Raw frames go to disk after every spin: a long run once froze the browser at spin 152 and lost everything.
    fs.mkdirSync('test-results', { recursive: true });
    const rawPath = 'test-results/payout-raw.jsonl';
    fs.writeFileSync(rawPath, '');
    let stopReason = '';
    for (let i = 0; i < spins; i++) {
      try {
        await game.spin(() => wsRecorder.spinRequests().length);
        await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      } catch (error) {
        stopReason = `spin ${i + 1} not answered: ${String(error).split('\n')[0]}`;
        break;
      }
      const response = wsRecorder.spinResponses()[i];
      fs.appendFileSync(rawPath, JSON.stringify({ request: wsRecorder.spinRequests()[i], response, at: Date.now() - videoStart }) + '\n');
      if (response.code !== 0) break;
    }
    if (stopReason) test.info().annotations.push({ type: 'stopped', description: stopReason });

    // Every spin is checked and logged: a mismatch does not stop the run, so all wrong payouts are counted.
    const log: SpinLog[] = [];
    let balance = wsRecorder.response('1001')!.acct.balance as number;
    const responseFrames = wsRecorder.received.filter((f) => f.cmd === '4111');
    wsRecorder.spinResponses().forEach((response, i) => {
      const bet = wsRecorder.spinRequests()[i].totalBet as number;
      const payline = paylineOf(response.symbol ?? []);
      const multiplier = payoutMultiplier(payline);
      const jackpot = jackpotOf(response);
      const expectedWin = round2(multiplier * bet + jackpot);
      const expectedBalance = round2(balance - bet + expectedWin);
      const entry: SpinLog = {
        spin: i + 1,
        tnum: response.tnum,
        videoSec: Math.round((responseFrames[i].at - videoStart) / 1000),
        bet,
        payline: payline.join(','),
        combo: comboName(payline),
        jackpot,
        expectedWin,
        totalWin: round2(response.totalWin ?? 0),
        expectedBalance,
        balance: round2(response.balance ?? 0),
        code: response.code,
        extraKeys: Object.keys(response).filter((k) => !STANDARD_KEYS.has(k)).join(' '),
        result: 'OK',
      };
      const problems: string[] = [];
      if (response.code !== 0) problems.push(`code ${response.code}`);
      if (bet !== BET_LEVELS[2]) problems.push(`bet ${bet}`);
      if ((response.symbol ?? []).length !== 15) problems.push('board size');
      if (entry.totalWin !== expectedWin) problems.push(`totalWin ${entry.totalWin} ≠ ${expectedWin}`);
      if (entry.balance !== expectedBalance) problems.push(`balance ${entry.balance} ≠ ${expectedBalance}`);
      if (problems.length) entry.result = problems.join('; ');
      log.push(entry);
      // Continue from the server balance so one wrong payout does not flag every later spin.
      balance = entry.balance;
    });

    expect(log.length, `No spin was answered. ${stopReason}`).toBeGreaterThan(0);
    const csv = [Object.keys(log[0]).join(','), ...log.map((e) => Object.values(e).map((v) => `"${v}"`).join(','))].join('\n');
    await test.info().attach('payout-log.csv', { body: '﻿' + csv, contentType: 'text/csv' });
    fs.mkdirSync('test-results', { recursive: true });
    fs.writeFileSync('test-results/payout-log.json', JSON.stringify(log, null, 2));

    const byCombo: Record<string, number> = {};
    for (const e of log) byCombo[e.combo] = (byCombo[e.combo] ?? 0) + 1;
    const wrong = log.filter((e) => e.result !== 'OK');
    test.info().annotations.push(
      { type: 'spins', description: String(log.length) },
      { type: 'combos', description: JSON.stringify(byCombo) },
      { type: 'mismatches', description: wrong.map((e) => `#${e.spin} tnum=${e.tnum} [${e.payline}] ${e.result} @${e.videoSec}s`).join(' | ') || 'none' },
    );

    for (const e of wrong) expect.soft(e.result, `spin #${e.spin} tnum=${e.tnum} payline=[${e.payline}] (${e.combo}) video ~${e.videoSec}s`).toBe('OK');
    const tickets = log.map((e) => e.tnum);
    expect.soft(new Set(tickets).size, 'GFA_SPIN_TC_010: ticket numbers must be unique').toBe(tickets.length);
    expect(log.length, `All ${spins} spins must be answered. ${stopReason}`).toBe(spins);
  });

  test('GFA_SPIN_TC_005 — double click Spin chỉ gửi 1 request', async ({ game, wsRecorder, page }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.spin(() => wsRecorder.spinRequests().length);
    await expect.poll(() => wsRecorder.spinResponses().length).toBe(1);
    await expectUnchangedFor(() => wsRecorder.spinRequests().length, 4_000, 'Reels must settle');

    const before = wsRecorder.spinRequests().length;
    const box = (await game.canvas.boundingBox())!;
    await page.mouse.dblclick(box.x + box.width * 0.5, box.y + box.height * 0.896);
    await expect.poll(() => wsRecorder.spinRequests().length).toBe(before + 1);
    await expectUnchangedFor(() => wsRecorder.spinRequests().length, 3_000, 'Second click must be a quick stop, not a new spin');
  });
});

test.describe('SPIN — phím Space trên desktop @live @desktop', () => {
  test('GFA_SPIN_TC_007 — nhấn Space để quay', async ({ game, wsRecorder, page }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await expect(async () => {
      await page.keyboard.press('Space');
      await expect.poll(() => wsRecorder.spinRequests().length, { timeout: 2_000 }).toBeGreaterThan(0);
    }).toPass({ timeout: 30_000 });
    expect(wsRecorder.spinRequests()[0]).toMatchObject({ gameCode: 'sGoldenFa', totalBet: 0.01 });
  });
});
