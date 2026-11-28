import { test, expect } from '../../src/fixtures/base.fixture';
import { BET_LEVELS, PAYTABLE, round2 } from '../../src/data/game.data';
import { openMockGame } from '../../src/helpers/sessions';
import type { PaytableSymbol } from '../../src/pages/info-popups.page';

const ROWS: PaytableSymbol[] = ['yellow', 'red', 'green', 'any'];
const amounts = (text: string) => (text.match(/\d[\d,]*\.\d{2}/g) ?? []).map((v) => Number(v.replace(/,/g, '')));

test.describe('PAYTABLE @mock', () => {
  test('LLL_PT_TC_001/005 — mở, chú thích, đóng', async ({ page, game, paytable }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('paytable');
    await expect(paytable.root).toBeVisible();
    await expect(paytable.title).toHaveText(/Paytable/i);
    await expect(paytable.root).toContainText("All win in cash is equal to value shown in the 'Paytable'");
    await expect(paytable.root).toContainText('Malfunction voids all pays and plays');
    await paytable.close();
    await expect(paytable.root).toBeHidden();
  });

  for (const [id, level] of [['002', 0], ['003', 9], ['004', 14]] as const) {
    const bet = BET_LEVELS[level];
    test(`LLL_PT_TC_${id} — giá trị ở bet ${bet}`, async ({ page, game, paytable }) => {
      await openMockGame(page, game, { balance: 1_000_000 });
      await game.increaseBet(level);
      await game.chooseMenuItem('paytable');
      await expect(paytable.root).toBeVisible();
      for (const row of ROWS) {
        await expect
          .poll(async () => amounts((await paytable.symbol(row).textContent()) ?? ''), { message: row })
          .toEqual([round2(PAYTABLE[row] * bet)]);
      }
      const overflow = await paytable.root.locator('.symbol-container').evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.getAttribute('data-symbol-name')),
      );
      expect.soft(overflow, 'không tràn khung').toEqual([]);
      await test.info().attach(`paytable-${bet}`, { body: await page.screenshot(), contentType: 'image/png' });
    });
  }

  test('LLL_PT_TC_006 — bảng thưởng đầu màn x88 / x58 / x28 / ANY x8', async ({ page, game }) => {
    await openMockGame(page, game);
    await expect(page).toHaveScreenshot('mini-paytable.png', { clip: await game.clipOf({ x: 0, y: 0.17, width: 1, height: 0.1 }), maxDiffPixelRatio: 0.1 });
  });
});

test.describe('RULES @mock', () => {
  test('LLL_RULES_TC_001 — mở, đủ mục, đóng', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await expect(rules.title).toHaveText('GAME RULES');
    await expect(rules.root).toContainText(/This is a 3 reels, 1 payline slot game/);
    for (const section of ['HOW TO PLAY', 'AUTO SPIN FEATURE', 'GAME OPTION', 'RULES', 'OTHERS']) {
      await expect.soft(rules.sectionTitle(section).first(), section).toBeAttached();
    }
    await rules.close();
    await expect(rules.root).toBeHidden();
  });

  test('LLL_RULES_TC_002 — ảnh nút trong Rules (so bằng mắt)', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await test.info().attach('game-buttons', { body: await page.screenshot(), contentType: 'image/png' });
    await game.chooseMenuItem('rules');
    await rules.autoSpinSection.scrollIntoViewIfNeeded();
    await test.info().attach('rules-auto-spin', { body: await rules.autoSpinSection.screenshot(), contentType: 'image/png' });
    await rules.sectionWith('HOW TO PLAY').last().scrollIntoViewIfNeeded();
    await test.info().attach('rules-how-to-play', { body: await page.screenshot(), contentType: 'image/png' });
    test.info().annotations.push({ type: 'manual-check', description: 'So icon trong Rules với nút thật' });
  });

  test('LLL_RULES_TC_003 — ngữ pháp Rules', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await expect(rules.autoSpinSection).toContainText('auto spin option');
    await expect(rules.autoSpinSection, '"is disable" → "is disabled"').not.toContainText('is disable with');
  });

  test('LLL_RULES_TC_004 — Rules không nhắc bet multiplier không tồn tại (@Clarify)', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await expect(rules.root).toContainText('Malfunction');
    await expect(rules.root, 'UI không có nút chọn bet multiplier').not.toContainText('bet multiplier');
  });
});
