import { test, expect } from '../../src/fixtures/base.fixture';
import { envConfig } from '../../src/config/env.config';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import type { EventBus } from '../../src/helpers/event-bus';
import { MockSlotServer, type MockServerOptions } from '../../src/mocks/mock-slot-server';
import type { GamePage } from '../../src/pages/game.page';
import scenarios from '../../test-data/free-round.scenarios.json';

type Scenario = { balance: number; grant: MockServerOptions['freeRound']; paylines: number[][] };

function serverFor(scenario: Scenario, extra: MockServerOptions = {}): MockSlotServer {
  return new MockSlotServer({ balance: scenario.balance, freeRound: scenario.grant, ...extra }).queuePaylines(...scenario.paylines);
}

/** Opens the game against the mock server and waits for the "You have N Free Rounds" popup. */
async function openWithFreeRound(game: GamePage, eventBus: EventBus, server: MockSlotServer): Promise<void> {
  await eventBus.install();
  await server.attach(game.page);
  await game.open(envConfig.gameUrl);
  await game.enterGame();
  await expect.poll(() => eventBus.lastBarVisibility(), { message: 'Free Round bar must be shown' }).toBe(true);
}

async function waitForAllFreeRoundSpins(server: MockSlotServer, rounds: number): Promise<void> {
  await expect
    .poll(() => server.spinRequests().filter((r) => r.freeRound === 1).length, {
      message: `All ${rounds} free rounds must be spun automatically`,
      timeout: 25_000 * rounds,
    })
    .toBe(rounds);
}

test.describe('Free Round @mock @freeround', () => {
  test('GFA_FR_TC_001 — popup kích hoạt "You have 3 Free Rounds"', async ({ game, eventBus, page }) => {
    const server = serverFor(scenarios.standard);
    await openWithFreeRound(game, eventBus, server);

    const start = server.responses.find((r) => r.cmd === '4110')!.body;
    expect(start.gameStatus, 'START_GAME must report FreeRound status').toBe(652);
    expect(start.freeRoundResponse).toMatchObject({ freeRoundTotalGain: 3, currRound: 0 });
    expect((await eventBus.events('freeRoundBarUpdate'))[0].detail).toEqual({ freeRounds: 3, winAmount: 0 });
    await expect(page, 'Popup must read "You have 3 Free Rounds" with Confirm').toHaveScreenshot('fr-active-popup-3.png', {
      clip: await game.popupClip('short'),
    });
  });

  test('GFA_FR_TC_002 — không tự quay khi chưa Confirm', async ({ game, eventBus }) => {
    const server = serverFor(scenarios.standard);
    await openWithFreeRound(game, eventBus, server);

    await expectUnchangedFor(() => server.spinRequests().length, 10_000, 'No spin may start before Confirm');
    expect(server.spinRequests()).toHaveLength(0);
  });

  test('GFA_FR_TC_003/004/007/008/009/019 — chạy trọn 3 Free Round và kết thúc', async ({ game, eventBus, page }) => {
    const scenario = scenarios.standard;
    const server = serverFor(scenario);
    await openWithFreeRound(game, eventBus, server);

    await test.step('TC_003: Confirm → tự quay đúng 3 lượt', async () => {
      await game.confirmPopup('short');
      await waitForAllFreeRoundSpins(server, 3);
    });

    await test.step('TC_004: mỗi request có freeRound=1, totalBet=0.5', async () => {
      for (const request of server.spinRequests()) {
        expect(request).toMatchObject({ freeRound: 1, totalBet: 0.5, domination: 0.5, line: 1, gameCode: 'sGoldenFa' });
      }
    });

    await test.step('TC_009: popup kết thúc + ẩn thanh Free Round', async () => {
      await expect.poll(() => eventBus.lastBarVisibility(), { timeout: 30_000 }).toBe(false);
      await expect(page, 'End popup: completed 3 Free Rounds, total winning 2.50').toHaveScreenshot('fr-end-popup-3-2.50.png', {
        clip: await game.popupClip('tall'),
      });
    });

    await test.step('TC_007: số lượt còn lại giảm 3 → 2 → 1 → 0', async () => {
      expect(await eventBus.freeRoundCountdown()).toEqual(scenario.expectedCountdown);
    });

    await test.step('TC_008: tiền thắng cộng dồn = 2.50, balance cuối = 1,002.50', async () => {
      expect(await eventBus.lastFreeRoundWin()).toBe(scenario.expectedTotalWin);
      expect(server.spinResponses().at(-1)!.balance).toBe(scenario.expectedFinalBalance);
    });

    await test.step('TC_019: icon bonusing mở lại sau khi kết thúc', async () => {
      await expect.poll(async () => (await eventBus.events('bonusingIconInteraction')).at(-1)?.detail.enabled).toBe(true);
    });

    expect(server.spinRequests(), 'No 4th free round may be requested').toHaveLength(3);
  });

  test('GFA_FR_TC_005/006 — bet khóa 0.50 và balance không bị trừ', async ({ game, eventBus, page }) => {
    const server = serverFor(scenarios.allLosing);
    await openWithFreeRound(game, eventBus, server);
    await game.confirmPopup('short');

    await test.step('TC_005: bấm +/− trong lúc Free Round không đổi bet', async () => {
      await game.increaseBet(2);
      await game.decreaseBet(1);
      await waitForAllFreeRoundSpins(server, 3);
      expect(server.spinRequests().map((r) => r.totalBet)).toEqual([0.5, 0.5, 0.5]);
    });

    await test.step('TC_006: balance vẫn PTS 1,000.00 sau 3 lượt thua', async () => {
      expect(server.spinResponses().map((r) => r.balance)).toEqual([1000, 1000, 1000]);
      await expect.poll(() => eventBus.lastBarVisibility(), { timeout: 30_000 }).toBe(false);
      await game.confirmPopup('tall');
      await expect(page, 'Info bar must still show PTS 1,000.00 / bet PTS 0.50').toHaveScreenshot('fr-info-bar-1000-bet-0.50.png', {
        clip: await game.infoBarClip(),
      });
    });
  });

  test('GFA_FR_TC_011 — về game thường sau Free Round', async ({ game, eventBus }) => {
    const server = serverFor(scenarios.allLosing);
    await openWithFreeRound(game, eventBus, server);
    await game.confirmPopup('short');
    await waitForAllFreeRoundSpins(server, 3);
    await expect.poll(() => eventBus.lastBarVisibility(), { timeout: 30_000 }).toBe(false);
    await game.confirmPopup('tall');

    await game.spin(() => server.spinRequests().length);
    const normalSpin = server.spinRequests().at(-1)!;
    expect(normalSpin.freeRound, 'Normal spin must not be flagged as free round').toBeUndefined();
    await expect.poll(() => server.spinResponses().length).toBe(4);
    expect(server.spinResponses().at(-1)!.balance, 'Normal spin must deduct the bet').toBe(1000 - normalSpin.totalBet);
  });

  test('GFA_FR_TC_012 — vào lại giữa chừng: còn 2 lượt, accmWin 0.50', async ({ game, eventBus, page }) => {
    const scenario = scenarios.resumeMidway;
    const server = serverFor(scenario);
    await openWithFreeRound(game, eventBus, server);

    expect((await eventBus.events('freeRoundBarUpdate'))[0].detail).toEqual({ freeRounds: 2, winAmount: 0.5 });
    await expect(page).toHaveScreenshot('fr-active-popup-2.png', { clip: await game.popupClip('short') });
    await game.confirmPopup('short');
    await waitForAllFreeRoundSpins(server, scenario.expectedRemaining);
    await expect.poll(() => eventBus.lastBarVisibility(), { timeout: 30_000 }).toBe(false);
    expect(await eventBus.freeRoundCountdown()).toEqual(scenario.expectedCountdown);
    expect(server.spinRequests()).toHaveLength(2);
  });

  test('GFA_FR_TC_013 — chỉ còn 1 lượt (4/5)', async ({ game, eventBus, page }) => {
    const server = serverFor(scenarios.lastRound);
    await openWithFreeRound(game, eventBus, server);
    await expect(page).toHaveScreenshot('fr-active-popup-1.png', { clip: await game.popupClip('short') });

    await game.confirmPopup('short');
    await waitForAllFreeRoundSpins(server, 1);
    expect(server.spinRequests()[0]).toMatchObject({ freeRound: 1, totalBet: 1 });
    await expect.poll(() => eventBus.lastBarVisibility(), { timeout: 30_000 }).toBe(false);
    await expect(page, 'End popup must say "completed 5 Free Rounds"').toHaveScreenshot('fr-end-popup-5-0.00.png', {
      clip: await game.popupClip('tall'),
    });
  });

  test('GFA_FR_TC_014 — Free Round chạy khi balance = 0', async ({ game, eventBus }) => {
    const server = serverFor(scenarios.zeroBalance);
    await openWithFreeRound(game, eventBus, server);
    await game.confirmPopup('short');

    await waitForAllFreeRoundSpins(server, 3);
    expect(server.spinResponses().every((r) => r.code === 0), 'Server must accept every free round').toBe(true);
  });

  test('GFA_FR_TC_015 — còn Free Round ở game khác (code 20689) → đóng game', async ({ game, eventBus, page }) => {
    const scenario = scenarios.pendingInOtherGame;
    const server = new MockSlotServer({ startGameErrorCode: scenario.startGameErrorCode });
    await eventBus.install(scenario.remain);
    await server.attach(page);
    // Chromium ignores window.close() for a tab the script did not open (an operator lobby opens the game
    // with window.open, where it works). Record the call so the test checks the game's intent.
    await page.addInitScript(() => {
      const original = window.close.bind(window);
      window.close = () => {
        (window as any).__closeCalled = true;
        original();
      };
    });
    await game.open(envConfig.gameUrl);

    await expect(async () => {
      await game.tap({ fx: 0.5, fy: 0.881 });
      await expect(page).toHaveScreenshot('fr-pending-other-game.png', { clip: await game.popupClip('tall'), timeout: 3_000 });
    }).toPass({ timeout: 60_000 });

    // The popup scales in on the canvas, so an early tap can land before Confirm is interactive: tap again until
    // the game calls window.close() (bundle: FreeRoundPopups.showResume(..., () => window.close())).
    const closeCalled = async () =>
      page.isClosed() || (await page.evaluate(() => (window as any).__closeCalled === true).catch(() => true));
    await expect(async () => {
      if (!(await closeCalled())) await game.confirmPopup('tall');
      expect(await closeCalled(), 'Confirm must close the game window (window.close)').toBe(true);
    }).toPass({ timeout: 30_000, intervals: [1_000, 2_000] });
  });

  test('GFA_FR_TC_016 — nhận Free Round khi đang chơi (freeRoundClaimed)', async ({ game, eventBus, page }) => {
    const server = serverFor(scenarios.standard, { grantFreeRoundFromStartCall: 2 });
    await eventBus.install();
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    expect(server.startGameCount()).toBe(1);

    await eventBus.emitFreeRoundClaimed('sGoldenFa');
    await expect.poll(() => server.startGameCount(), { message: 'Game must reload START_GAME' }).toBe(2);
    await expect(page).toHaveScreenshot('fr-active-popup-3.png', { clip: await game.popupClip('short') });

    await game.confirmPopup('short');
    await waitForAllFreeRoundSpins(server, 3);
  });

  test('GFA_FR_TC_017 — bỏ qua freeRoundClaimed của game khác', async ({ game, eventBus, page }) => {
    const server = serverFor(scenarios.standard, { grantFreeRoundFromStartCall: 2 });
    await eventBus.install();
    await server.attach(page);
    await game.open(envConfig.gameUrl);
    await game.enterGame();

    await eventBus.emitFreeRoundClaimed('s7Dragons');
    await expectUnchangedFor(() => server.startGameCount(), 5_000, 'START_GAME must not be called again');
    expect(await eventBus.events('freeRoundBarVisibility')).toHaveLength(0);
  });

  test('GFA_FR_TC_018 — icon bonusing bị khóa suốt Free Round (FRF2)', async ({ game, eventBus }) => {
    test.fail(true, 'Known defect FRF2: bonusingIconInteraction{enabled:true} is sent right after the activation popup');
    const server = serverFor(scenarios.allLosing);
    await openWithFreeRound(game, eventBus, server);
    await game.confirmPopup('short');
    await waitForAllFreeRoundSpins(server, 3);
    await expect.poll(() => eventBus.lastBarVisibility(), { timeout: 30_000 }).toBe(false);

    const hideAt = (await eventBus.events('freeRoundBarVisibility')).at(-1)!.at;
    const enabledDuringFreeRound = (await eventBus.events('bonusingIconInteraction')).filter((e) => e.detail.enabled && e.at < hideAt);
    expect(enabledDuringFreeRound, 'Bonus icon must stay disabled until Free Round ends').toHaveLength(0);
  });
});

test.describe('Free Round — desktop @mock @freeround @desktop', () => {
  test('GFA_FR_TC_024 — luồng Free Round trên desktop 1920x1080', async ({ game, eventBus, page }) => {
    const server = serverFor(scenarios.standard);
    await openWithFreeRound(game, eventBus, server);
    await expect(page).toHaveScreenshot('fr-active-popup-3.png', { clip: await game.popupClip('short') });
    await game.confirmPopup('short');
    await waitForAllFreeRoundSpins(server, 3);
    await expect.poll(() => eventBus.lastBarVisibility(), { timeout: 30_000 }).toBe(false);
    expect(await eventBus.freeRoundCountdown()).toEqual(scenarios.standard.expectedCountdown);
  });
});
