import { test, expect } from '../../src/fixtures/base.fixture';
import { DOMINATIONS, PAYTABLE, SCATTER_PAY, Sym, round2, totalBetOf } from '../../src/data/game.data';
import { openMockGame } from '../../src/helpers/sessions';
import type { PaytableSymbol } from '../../src/pages/info-popups.page';

const ROWS: [PaytableSymbol, Record<number, number>][] = [
  ['sym01', PAYTABLE[Sym.SEVEN]], ['sym02', PAYTABLE[Sym.MELON]], ['sym03', PAYTABLE[Sym.GRAPE]], ['sym04', PAYTABLE[Sym.PLUM]],
  ['sym05', PAYTABLE[Sym.ORANGE]], ['sym06', PAYTABLE[Sym.LEMON]], ['sym07', PAYTABLE[Sym.CHERRY]], ['scatter', SCATTER_PAY],
];
const amounts = (text: string) => (text.match(/\d[\d,]*\.\d{2}/g) ?? []).map((v) => Number(v.replace(/,/g, '')));

test.describe('PAYTABLE @mock', () => {
  test('CF7_PT_TC_001/006 — mở, chú thích, Scatter, đóng', async ({ page, game, paytable }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('paytable');
    await expect(paytable.root).toBeVisible();
    await expect(paytable.title).toHaveText(/Paytable/i);
    await expect(paytable.root).toContainText("All win in cash is equal to value shown in the 'Paytable'");
    await expect(paytable.root).toContainText('Malfunction voids all pays and plays');
    await expect(paytable.root).toContainText(/Pays in any position/);
    await expect(paytable.root, 'không lộ thẻ HTML').not.toContainText('<br>');
    await test.info().attach('paytable-top', { body: await page.screenshot(), contentType: 'image/png' });
    await paytable.close();
    await expect(paytable.root).toBeHidden();
  });

  for (const [id, level] of [['002', 0], ['003', 9], ['004', 14]] as const) {
    const domination = DOMINATIONS[level];
    test(`CF7_PT_TC_${id} — giá trị ở bet ${totalBetOf(domination)}`, async ({ page, game, paytable }) => {
      await openMockGame(page, game, { balance: 1_000_000 });
      await game.increaseBet(level);
      await game.chooseMenuItem('paytable');
      await expect(paytable.root).toBeVisible();
      for (const [name, pays] of ROWS) {
        const expected = Object.keys(pays).map(Number).sort((a, b) => b - a).map((hits) => round2(pays[hits] * domination));
        await expect
          .poll(async () => amounts((await paytable.symbol(name).textContent()) ?? ''), { message: name })
          .toEqual(expected);
      }
      const overflow = await paytable.root.locator('.symbol-container').evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.getAttribute('data-symbol-name')),
      );
      expect.soft(overflow, 'không tràn khung').toEqual([]);
      await test.info().attach(`paytable-${domination}`, { body: await page.screenshot(), contentType: 'image/png' });
    });
  }

  test('CF7_PT_TC_005 — sơ đồ 5 payline', async ({ page, game, paytable }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('paytable');
    const images = paytable.root.locator('img[src*="line"]');
    await expect(images).toHaveCount(5);
    await images.last().scrollIntoViewIfNeeded();
    await expect
      .poll(async () => images.evaluateAll((els) => els.every((el) => (el as HTMLImageElement).naturalWidth > 0)))
      .toBe(true);
    await expect(page).toHaveScreenshot('paytable-paylines.png');
  });
});

test.describe('RULES @mock', () => {
  test('CF7_RULES_TC_001 — mở, đủ mục, đóng', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await expect(rules.title).toHaveText('GAME RULES');
    await expect(rules.root).toContainText(/This is a 5 reels, 5 lines slot game/);
    for (const section of ['HOW TO PLAY', 'AUTO SPIN FEATURE', 'GAME OPTION', 'SCATTER SYMBOL', 'RULES', 'OTHERS']) {
      await expect.soft(rules.sectionTitle(section).first(), section).toBeAttached();
    }
    await rules.close();
    await expect(rules.root).toBeHidden();
  });

  test('CF7_RULES_TC_002 — ảnh nút và icon Scatter trong Rules (so bằng mắt)', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await test.info().attach('game-buttons', { body: await page.screenshot(), contentType: 'image/png' });
    await game.chooseMenuItem('rules');
    await rules.autoSpinSection.scrollIntoViewIfNeeded();
    await test.info().attach('rules-auto-spin', { body: await page.screenshot(), contentType: 'image/png' });
    await rules.sectionWith('SCATTER SYMBOL').last().scrollIntoViewIfNeeded();
    await test.info().attach('rules-scatter', { body: await page.screenshot(), contentType: 'image/png' });
    test.info().annotations.push({ type: 'manual-check', description: 'So icon trong Rules với nút thật và icon chuông' });
  });

  test('CF7_RULES_TC_003 — ngữ pháp Rules', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await expect(rules.autoSpinSection).toContainText('auto spin option');
    await expect(rules.autoSpinSection, '"is disable" → "is disabled"').not.toContainText('is disable with');
  });
});
