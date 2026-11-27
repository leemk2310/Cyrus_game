import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { MockSlotServer } from '../../src/mocks/mock-slot-server';

test.describe('MENU — Rules & Paytable @mock', () => {
  test.beforeEach(async ({ game, page }) => {
    await new MockSlotServer().attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
  });

  test('GFA_RULES_TC_001/006 — mở Rules đủ 5 mục và đóng', async ({ game, rules }) => {
    await game.chooseMenuItem('rules');
    await expect(rules.root).toBeVisible();
    await expect(rules.title).toHaveText('GAME RULES');
    for (const section of ['HOW TO PLAY', 'AUTO SPIN FEATURE', 'GAME OPTION', 'RULES', 'OTHERS']) {
      await expect(rules.section(section), `Section ${section}`).toBeVisible();
    }
    await expect(rules.root).toContainText('Desktop players can use the spacebar to start/quick stop the game.');
    await rules.close();
    await expect(rules.root).toBeHidden();
  });

  test('GFA_RULES_TC_002 — ngữ pháp "1 payline" (F4)', async ({ game, rules }) => {
    test.fail(true, 'Known defect F4: Rules show "This is a 3 reels, 1 lines slot game."');
    await game.chooseMenuItem('rules');
    await expect(rules.root).toContainText('This is a 3 reels, 1 payline slot game.');
  });

  test('GFA_RULES_TC_003 / GFA_FR_TC_023 — Rules mô tả Jackpot và Free Round (F2, FRF1)', async ({ game, rules }) => {
    test.fail(true, 'Known defects F2/FRF1: Rules have no Jackpot / Free Round section');
    await game.chooseMenuItem('rules');
    await expect(rules.root).toContainText(/jackpot/i);
    await expect(rules.root).toContainText(/free round/i);
  });

  test('GFA_RULES_TC_005 — chính tả "is disabled" (F7)', async ({ game, rules }) => {
    test.fail(true, 'Known defect F7: "the auto spin option is disable"');
    await game.chooseMenuItem('rules');
    await expect(rules.root).toContainText('auto spin option is disabled');
  });

  test('GFA_MENU_TC_005 — không có Exit khi URL không có exitButton/return', async ({ game, rules }) => {
    await game.chooseMenuItem('rules');
    await expect(rules.root.locator('#rules-game-exit')).toBeHidden();
  });

  test('GFA_PT_TC_001/006/008 — Paytable tại bet 0.01', async ({ game, paytable }) => {
    await game.chooseMenuItem('paytable');
    await expect(paytable.root).toBeVisible();
    await expect(paytable.title).toHaveText('Paytable');
    await expect(paytable.payout('red')).toContainText('1.00');
    await expect(paytable.payout('blue')).toContainText('0.50');
    await expect(paytable.payout('green')).toContainText('0.25');
    await expect(paytable.payout('any')).toContainText('0.05');
    await expect(paytable.notes).toHaveText([
      "All win in cash is equal to value shown in the 'Paytable'.",
      'Malfunction voids all pays and plays.',
    ]);
    await paytable.close();
    await expect(paytable.root).toBeHidden();
  });

  test('GFA_PT_TC_002 — Paytable tại bet 300', async ({ game, paytable }) => {
    await game.increaseBet(12);
    await game.chooseMenuItem('paytable');
    await expect(paytable.payout('red')).toContainText('30,000.00');
    await expect(paytable.payout('blue')).toContainText('15,000.00');
    await expect(paytable.payout('green')).toContainText('7,500.00');
    await expect(paytable.payout('any')).toContainText('1,500.00');
  });

  test('GFA_PT_TC_003 — Paytable tại bet 1.50', async ({ game, paytable }) => {
    await game.increaseBet(3);
    await game.chooseMenuItem('paytable');
    await expect(paytable.payout('red')).toContainText('150.00');
    await expect(paytable.payout('blue')).toContainText('75.00');
    await expect(paytable.payout('green')).toContainText('37.50');
    await expect(paytable.payout('any')).toContainText('7.50');
  });
});

test.describe('MENU — Bet History @live', () => {
  test('GFA_HIST_TC_001/002 — History có ngày hôm nay, đủ cột và ticket vừa quay', async ({ game, history, wsRecorder }) => {
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.spin(() => wsRecorder.spinRequests().length);
    await expect.poll(() => wsRecorder.spinResponses().length).toBe(1);
    const ticket = wsRecorder.spinResponses()[0].tnum;

    await expect(async () => {
      await game.chooseMenuItem('history');
      await expect(history.root).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
    await expect(history.title).toHaveText('Bet History');
    const todayGmt8 = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
    await expect(history.dateInput).toHaveValue(todayGmt8);
    for (const column of ['Bet Time', 'Ticket No.', 'Bet Amount', 'Profit']) {
      await expect(history.columnHeader(column)).toBeVisible();
    }
    await expect(history.rowWithTicket(ticket), `Ticket ${ticket} must be listed`).toBeVisible({ timeout: 20_000 });
  });
});
