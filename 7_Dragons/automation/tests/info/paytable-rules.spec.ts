import { CREDIT, DOMINATIONS, PAYTABLE, SCATTER_PAY, Sym, round2 } from '../../src/data/game.data';
import { test, expect } from '../../src/fixtures/base.fixture';
import { openMockGame } from '../../src/helpers/sessions';
import type { PaytableSymbol } from '../../src/pages/info-popups.page';

const SYMBOL_NAMES: [PaytableSymbol, number][] = [
  ['phoenix', Sym.PHOENIX], ['lion', Sym.LION], ['fish', Sym.FISH], ['turtle', Sym.TURTLE], ['angpow', Sym.ANGPOW],
  ['A', Sym.A], ['K', Sym.K], ['Q', Sym.Q], ['J', Sym.J], ['10', Sym.TEN], ['9', Sym.NINE],
];

/** Money values (2 decimals) printed in a block of text. */
const amounts = (text: string) => (text.match(/\d[\d,]*\.\d{2}/g) ?? []).map((v) => Number(v.replace(/,/g, '')));

test.describe('PAYTABLE @mock', () => {
  test('SD7_PT_TC_001 — mở / đóng Paytable', async ({ page, game, paytable }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('paytable');
    await expect(paytable.root).toBeVisible();
    await expect(paytable.title).toHaveText(/Paytable/i);
    await paytable.close();
    await expect(paytable.root).toBeHidden();
  });

  for (const [id, level] of [['002', 0], ['003', 5], ['004', 14]] as const) {
    const domination = DOMINATIONS[level];
    test(`SD7_PT_TC_${id} — giá trị symbol ở bet ${round2(domination * CREDIT)}`, async ({ page, game, paytable }) => {
      await openMockGame(page, game, { balance: 1_000_000 });
      await game.increaseBet(level);
      await game.chooseMenuItem('paytable');
      await expect(paytable.root).toBeVisible();
      const scatter = [5, 4, 3].map((hits) => round2(SCATTER_PAY[hits] * domination * CREDIT));
      await expect.poll(async () => amounts(await paytable.symbol('scatter').innerText()), { message: 'scatter' }).toEqual(scatter);
      for (const [name, symbol] of SYMBOL_NAMES) {
        const expected = [5, 4, 3].map((hits) => round2(PAYTABLE[symbol][hits] * domination));
        expect.soft(amounts(await paytable.symbol(name).innerText()), name).toEqual(expected);
      }
      if (id === '004') {
        const overflow = await paytable.root.locator('.symbol-container').evaluateAll((els) =>
          els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.getAttribute('data-symbol-name')),
        );
        expect.soft(overflow, 'không tràn khung').toEqual([]);
      }
    });
  }

  test('SD7_PT_TC_005/006/007 — Feature Games, Reels, 243 / 576 Ways', async ({ page, game, paytable }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('paytable');
    await expect(paytable.root.locator('img[src*="_p4.webp"]:not([src*="mini_coin"])')).toHaveCount(7);
    await expect(paytable.root).toContainText('REELS 2,3 & 4 ARE GOLD');
    await expect(paytable.root).toContainText(/243\s*Ways/);
    await expect(paytable.root).toContainText(/576\s*Ways/);
    for (const label of ['3 OF KIND', '4 OF KIND', '5 OF KIND', 'NO WIN']) {
      await expect.soft(paytable.root.getByText(label)).toHaveCount(2);
    }
    // The dragon spin counts and multipliers are baked into images: reviewed through the baseline.
    const dragons = paytable.root.locator('section', { has: page.locator('img[src*="dwhite_p4"]') });
    await dragons.scrollIntoViewIfNeeded();
    await expect(dragons).toHaveScreenshot('paytable-feature-games.png');
  });

  test('SD7_PT_TC_008 — chính tả / ngữ pháp Paytable (Note: FAIL, chờ QC)', async ({ page, game, paytable }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('paytable');
    await expect(paytable.root).toContainText('Malfunction');
    // textContent, not innerText: innerText skipped the page body and made this test pass falsely.
    const text = (await paytable.root.textContent())!.replace(/\s+/g, ' ');
    expect(text.length, 'phải đọc được toàn bộ nội dung Paytable').toBeGreaterThan(500);
    expect.soft(text, '"will based" → "will be based"').not.toContain('will based');
    expect.soft(text, '"ALL WINS BEGINS" → "BEGIN"').not.toContain('ALL WINS BEGINS');
    expect.soft(text, '"Ways win are" → "Ways wins are"').not.toContain('Ways win are');
  });

  test('SD7_PT_TC_009 — Paytable không in giá trị cho Wild', async ({ page, game, paytable }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('paytable');
    await expect(paytable.symbol('scatter')).toBeVisible();
    await expect(paytable.symbol('wild')).toHaveCount(0);
  });
});

test.describe('RULES @mock', () => {
  test('SD7_RULES_TC_001/002 — mở, đủ mục, đóng', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await expect(rules.title).toHaveText('GAME RULES');
    await expect(rules.root).toContainText(/Main games 243 Ways. Free games 576 Ways/);
    for (const section of ['HOW TO PLAY', 'AUTO SPIN FEATURE', 'GAME OPTION', 'RULES', 'WILD SYMBOL', 'SCATTER SYMBOL', 'OTHERS']) {
      await expect.soft(rules.sectionTitle(section).first(), section).toBeAttached();
    }
    await rules.close();
    await expect(rules.root).toBeHidden();
  });

  test('SD7_RULES_TC_003 — ảnh panel Auto trong Rules khớp 5/10/25/50/100/∞', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await rules.autoSpinSection.scrollIntoViewIfNeeded();
    await expect(rules.autoSpinSection).toHaveScreenshot('rules-auto-spin.png');
  });

  test('SD7_RULES_TC_005 — mục SCATTER SYMBOL đúng (Note: FAIL, chờ QC)', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    const scatter = rules.sectionWith('SCATTER SYMBOL').last();
    await scatter.scrollIntoViewIfNeeded();
    await expect(scatter, 'Scatter xuất hiện trên cả 5 cuộn (PO, Q8)').not.toContainText('reels 2, 3 and 4 only');
  });

  test('SD7_RULES_TC_006 — ngữ pháp Rules (Note: FAIL, chờ QC)', async ({ page, game, rules }) => {
    await openMockGame(page, game);
    await game.chooseMenuItem('rules');
    await expect(rules.autoSpinSection).toContainText('auto spin option');
    await rules.autoSpinSection.scrollIntoViewIfNeeded();
    await expect(rules.autoSpinSection, '"is disable" → "is disabled"').not.toContainText('is disable with');
  });
});
