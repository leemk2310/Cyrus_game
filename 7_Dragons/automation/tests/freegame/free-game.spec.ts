import { envConfig } from '../../src/config/env.config';
import { DRAGONS, MYSTERY_OPTION, round2, verifySpin } from '../../src/data/game.data';
import { test, expect } from '../../src/fixtures/base.fixture';
import { expectUnchangedFor } from '../../src/helpers/assertions';
import { openMockGame, triggerFeature } from '../../src/helpers/sessions';
import { LOSING_BOARD, TRIGGER_BOARD } from '../../src/mocks/mock-slot-server';

/**
 * Time from the trigger spin until the selection screen accepts taps. Headless software rendering
 * needs 25-35 s (scatter animation, then the rows slide in); earlier taps are ignored.
 */
const SELECTION_READY_MS = 45_000;
const GREEN = 6; // 6 free spins: the shortest set
const TC_BY_OPTION: Record<number, string> = { 0: '002', 1: '003', 2: '004', 4: '006', 5: '007', 6: '008' };

/*
 * @mock: kiểm tra CLIENT. Định dạng response Free Games suy ra từ bundle game (chưa bắt được
 * lần kích hoạt thật nào), nên cần đối chiếu lại với server bằng test @live ở cuối file.
 */
test.describe('Free Games @mock @freegame', () => {
  test('SD7_FG_TC_001 / SCAT_TC_001 — 3 Scatter mở màn chọn 7 rồng', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await triggerFeature(game, server);
    await page.waitForTimeout(SELECTION_READY_MS);
    // The footer carries a live clock, so it is left out.
    await expect(page).toHaveScreenshot('selection-screen.png', {
      clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.92 }),
      timeout: 60_000,
    });
    expect(server.featureRequests()).toHaveLength(0);
  });

  for (const dragon of DRAGONS) {
    test(`SD7_FG_TC_${TC_BY_OPTION[dragon.option]}/012/013/024 — rồng ${dragon.name}: ${dragon.spins} Free Games`, async ({ page, game }) => {
      test.setTimeout(900_000);
      const server = await openMockGame(page, game);
      await triggerFeature(game, server);
      await game.pickDragon(dragon.option, () => server.featureRequests().length);

      expect(server.featureRequests()).toHaveLength(1);
      expect(server.featureRequests()[0]).toMatchObject({ gameCode: envConfig.gameCode, totalBet: 0.6, fgOptnNo: dragon.option });

      await game.playFreeSpins(1, () => server.freeSpinRequests().length, 60_000);
      await test.info().attach(`free-game-${dragon.spins}`, { body: await page.screenshot(), contentType: 'image/png' });
      await game.playFreeSpins(dragon.spins, () => server.freeSpinRequests().length, dragon.spins * 20_000);
      for (const request of server.freeSpinRequests()) expect.soft(request.totalBet, 'SD7_FG_TC_013').toBe(0.6);
      await game.dismissTotalWin();
      expect(server.freeSpinRequests(), 'đúng số Free Games').toHaveLength(dragon.spins);

      await game.spin(() => server.spinRequests().length);
      expect(server.spinRequests().at(-1)!.freeSpin, 'về base game').toBe(0);
    });
  }

  test('SD7_FG_TC_005 — Mystery: gửi fgOptnNo 3 và chơi đúng số ván server trả', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game, { mysteryResult: GREEN });
    await triggerFeature(game, server);
    await game.pickDragon(MYSTERY_OPTION, () => server.featureRequests().length);
    expect(server.featureRequests()[0].fgOptnNo).toBe(MYSTERY_OPTION);
    // The reveal animation never stands still, so the frames are attached for manual review.
    for (let i = 1; i <= 4; i++) {
      await page.waitForTimeout(2_000);
      await test.info().attach(`mystery-reveal-${i}`, { body: await page.screenshot(), contentType: 'image/png' });
    }
    test.info().annotations.push({ type: 'manual-check', description: 'QC xem ảnh/video: Mystery hiện 6 Free Games, hệ số 15/30/40' });
    await game.playFreeSpins(6, () => server.freeSpinRequests().length, 120_000);
    await game.dismissTotalWin();
    expect(server.freeSpinRequests()).toHaveLength(6);
    await game.spin(() => server.spinRequests().length);
    expect(server.spinRequests().at(-1)!.freeSpin, 'về base game').toBe(0);
  });

  test('SD7_FG_TC_009 — chạm ngoài 7 rồng không chọn gì', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await triggerFeature(game, server);
    await page.waitForTimeout(SELECTION_READY_MS);
    await game.tapOutsideDragons();
    await expectUnchangedFor(() => server.featureRequests().length, 5_000, 'Không được gửi 999');
    await game.pickDragon(GREEN, () => server.featureRequests().length);
    expect(server.featureRequests()).toHaveLength(1);
  });

  test('SD7_FG_TC_010 — chạm nhanh 2 rồng chỉ nhận rồng đầu', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await triggerFeature(game, server);
    await page.waitForTimeout(SELECTION_READY_MS);
    await game.tapDragon(0);
    await game.tapDragon(1);
    await expect.poll(() => server.featureRequests().length).toBe(1);
    await expectUnchangedFor(() => server.featureRequests().length, 8_000, 'Chỉ 1 request 999');
    expect(server.featureRequests()[0].fgOptnNo).toBe(0);
  });

  test('SD7_FG_TC_011 — chờ 2 phút không tự chọn', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await triggerFeature(game, server);
    await expectUnchangedFor(() => server.featureRequests().length + server.spinRequests().length, 120_000, 'Không tự chọn');
    expect(server.featureRequests()).toHaveLength(0);
  });

  test('SD7_FG_TC_014/023 — giao diện Free Games 576 ways @visual', async ({ page, game }) => {
    // The delay also slows the trigger spin; it keeps the first free spin pending during the capture.
    const server = await openMockGame(page, game, { spinResponseDelayMs: 30_000 });
    test.setTimeout(600_000);
    await triggerFeature(game, server);
    await expect.poll(() => server.spinResponses().length, { timeout: 60_000 }).toBe(1);
    await page.waitForTimeout(SELECTION_READY_MS);
    await game.pickDragon(GREEN, () => server.featureRequests().length);
    await expect.poll(() => server.freeSpinRequests().length, { timeout: 60_000 }).toBe(1);
    await page.waitForTimeout(3_000);
    // The slow response keeps the first free spin pending while the screen is captured.
    await expect(page).toHaveScreenshot('free-game-ui.png', {
      clip: await game.clipOf({ x: 0, y: 0, width: 1, height: 0.92 }),
      maxDiffPixelRatio: 0.15,
      timeout: 30_000,
    });
  });

  test('SD7_BET_TC_008 / FG_TC_023 — không đổi được bet trong Free Games', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game);
    await triggerFeature(game, server);
    await game.pickDragon(GREEN, () => server.featureRequests().length);
    await game.playFreeSpins(2, () => server.freeSpinRequests().length, 60_000);
    await game.increaseBet(3);
    await game.playFreeSpins(6, () => server.freeSpinRequests().length, 120_000);
    await game.dismissTotalWin();
    await game.spin(() => server.spinRequests().length);
    expect(server.spinRequests().every((r) => r.totalBet === 0.6)).toBe(true);
  });

  test('SD7_FG_TC_017 — popup Total Win đúng tổng và đóng về base game', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game);
    await triggerFeature(game, server);
    // Free spin 1: Phoenix x3 on the middle row = 1.00; the other five spins lose.
    server.queueSpins({ board: [0, 0, 0, 0, 0, 7, 10, 7, 10, 7, 2, 2, 2, 11, 8, 9, 12, 9, 12, 9] });
    await game.pickDragon(GREEN, () => server.featureRequests().length);
    await game.playFreeSpins(6, () => server.freeSpinRequests().length, 120_000);
    // The popup animates in after the last reel stops: frames are attached for manual review.
    for (let i = 1; i <= 6; i++) {
      await page.waitForTimeout(2_000);
      await test.info().attach(`total-win-${i}`, { body: await page.screenshot(), contentType: 'image/png' });
    }
    test.info().annotations.push({ type: 'manual-check', description: 'QC xem ảnh/video: popup Total Win hiện 1.00' });
    expect(server.spinResponses().at(-1)!.featureResults.accmWin).toBe(1);
    await game.dismissTotalWin();
  });

  for (const [id, retriggers] of [['018', 1], ['025', 2]] as const) {
    test(`SD7_FG_TC_${id} — kích hoạt lại ${retriggers} lần: chọn rồng tiếp sau khi hết bộ đang chơi`, async ({ page, game }) => {
      test.setTimeout(900_000);
      // Theo code client: lượt chọn mới được xếp hàng và màn chọn mở sau ván cuối của bộ đang chơi.
      // PO (Q5) chỉ xác nhận "hiện lại màn chọn"; QC cần xác nhận thời điểm hiện với server thật.
      const server = await openMockGame(page, game);
      await triggerFeature(game, server);
      server.queueBoards(...Array.from({ length: retriggers }, () => [...TRIGGER_BOARD]), LOSING_BOARD);
      await game.pickDragon(GREEN, () => server.featureRequests().length);
      for (let set = 1; set <= retriggers; set++) {
        await game.playFreeSpins(set * 6, () => server.freeSpinRequests().length, 120_000);
        expect(server.featureRequests()).toHaveLength(set);
        await game.pickDragon(GREEN, () => server.featureRequests().length);
      }
      const total = (retriggers + 1) * 6;
      await game.playFreeSpins(total, () => server.freeSpinRequests().length, 120_000);
      await game.dismissTotalWin();
      expect(server.featureRequests()).toHaveLength(retriggers + 1);
      expect(server.freeSpinRequests()).toHaveLength(total);
    });
  }

  test('SD7_FG_TC_020 — reload ở màn chọn rồng không mất Feature', async ({ page, game }) => {
    const server = await openMockGame(page, game);
    await triggerFeature(game, server);
    await page.reload();
    // START sits on top of dragon box 6, so the taps that pass the splash also pick that dragon.
    await game.tapStartUntil(async () => server.featureRequests().length > 0);
    expect(server.connectionCount()).toBe(2);
    expect(server.featureRequests()[0].fgOptnNo).toBe(GREEN);
    await game.playFreeSpins(6, () => server.freeSpinRequests().length, 120_000);
  });

  for (const [id, how] of [['021', 'reload'], ['022', 'mất mạng']] as const) {
    test(`SD7_FG_TC_${id} — ${how} giữa Free Games: tiếp tục đúng số ván còn lại`, async ({ page, game }) => {
      test.setTimeout(600_000);
      const server = await openMockGame(page, game);
      await triggerFeature(game, server);
      await game.pickDragon(GREEN, () => server.featureRequests().length);
      await game.playFreeSpins(2, () => server.freeSpinRequests().length, 60_000);
      if (how === 'mất mạng') {
        await server.dropConnection();
        await expect(page).toHaveScreenshot('connection-error-free-game.png', { clip: await game.regionClip('popup') });
      }
      const played = server.freeSpinRequests().length;
      await page.reload();
      // Splash START, then the "continue with the remaining Free Spins" popup button.
      await game.tapStartUntil(async () => {
        await game.tapPopupButton('single');
        await page.waitForTimeout(2_000);
        return server.freeSpinRequests().length > played;
      });
      await game.playFreeSpins(6, () => server.freeSpinRequests().length, 120_000);
      await game.dismissTotalWin();
      expect(server.freeSpinRequests(), 'không mất, không thừa ván').toHaveLength(6);
      expect(server.featureRequests(), 'không phải chọn lại').toHaveLength(1);
    });
  }

  test('SD7_NET_TC_005 — mất mạng ngay sau khi chọn rồng: giữ đúng lựa chọn', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game, { spinResponseDelayMs: 5_000 });
    await triggerFeature(game, server);
    await game.pickDragon(GREEN, () => server.featureRequests().length);
    await server.dropConnection();
    const sent = server.freeSpinRequests().length;
    await page.reload();
    await game.tapStartUntil(async () => {
      await game.tapPopupButton('single');
      await page.waitForTimeout(2_000);
      return server.freeSpinRequests().length > sent;
    });
    expect(server.featureRequests()).toHaveLength(1);
  });

  test('SD7_AUTO_TC_010/011 — Feature khi Auto: dừng ở màn chọn, popup Total Win tự đóng', async ({ page, game }) => {
    test.setTimeout(600_000);
    const server = await openMockGame(page, game);
    server.queueBoards(LOSING_BOARD, LOSING_BOARD, TRIGGER_BOARD);
    await game.startAutoSpin('infinite');
    await expect.poll(() => server.spinRequests().length, { timeout: 60_000 }).toBe(3);
    await expectUnchangedFor(() => server.spinRequests().length + server.featureRequests().length, 20_000, 'Auto chờ người chơi chọn');
    await game.pickDragon(GREEN, () => server.featureRequests().length);
    await game.playFreeSpins(6, () => server.freeSpinRequests().length, 120_000);
    // No tap from here on: the Total Win popup must close by itself.
    await game.waitUntilIdle(60_000).catch(async (error) => {
      // Auto may keep running after Free Games, which also proves the popup closed.
      if (server.spinRequests().at(-1)!.freeSpin !== 0) throw error;
    });
    const resumed = server.spinRequests().at(-1)!.freeSpin === 0;
    test.info().annotations.push({ type: 'SD7_AUTO_TC_010', description: `Auto chạy tiếp sau Free Games: ${resumed ? 'CÓ' : 'KHÔNG'}` });
  });
});

test.describe('Free Games — server QA @live', () => {
  test('SD7_SCAT_TC_001..003, FG_TC_012..016/019, WILD_TC_005..007 — săn 1 lần kích hoạt thật', async ({
    page,
    game,
    wsRecorder,
  }) => {
    const maxSpins = envConfig.liveFeatureHuntSpins;
    test.skip(maxSpins <= 0, 'Đặt LIVE_FG_HUNT_SPINS để bật (cần quay rất nhiều ván)');
    test.setTimeout(maxSpins * 12_000 + 900_000);
    await game.open(envConfig.gameUrl);
    await game.enterGame();
    await game.toggleTurbo();

    let triggered = false;
    for (let i = 0; i < maxSpins && !triggered; i++) {
      await game.spin(() => wsRecorder.spinRequests().length);
      await expect.poll(() => wsRecorder.spinResponses().length, { timeout: 30_000 }).toBe(i + 1);
      const response = wsRecorder.spinResponses()[i];
      triggered = (response.fgRemainAccumReward ?? 0) > 0 || !!response.freeGame;
      if (!triggered) await game.waitUntilIdle();
    }
    // Raw frames are the evidence to correct the mock server, whatever happens next.
    const attach = () =>
      test.info().attach('ws-frames.json', {
        body: JSON.stringify({ sent: wsRecorder.sent, received: wsRecorder.received }),
        contentType: 'application/json',
      });
    if (!triggered) await attach();
    test.skip(!triggered, `Không ra Feature trong ${maxSpins} ván: các TC chưa được kiểm chứng`);

    const trigger = wsRecorder.spinResponses().at(-1)!;
    try {
      await game.pickDragon(GREEN, () => wsRecorder.featureRequests().length);
      await expect.poll(() => wsRecorder.featureResponses().length).toBe(1);
      const pick = wsRecorder.featureResponses()[0];
      expect(pick.code).toBe(0);
      expect(pick.featureGame.featureFreeSpin).toBe('6');
      expect([...pick.featureGame.featureMultiply].map(Number).sort((a, b) => a - b)).toEqual([15, 30, 40]);

      const freeResponses = () => wsRecorder.spinResponses().slice(wsRecorder.spinResponses().indexOf(trigger) + 1);
      await expect(async () => {
        await game.tapSpin();
        await page.waitForTimeout(3_000);
        expect(freeResponses().at(-1)?.fgRemainGame).toBe(0);
      }).toPass({ timeout: 600_000, intervals: [1_000] });

      let balance: number = trigger.balance;
      let accumulated = 0;
      expect.soft(verifySpin(trigger, 0.02), `SD7_SCAT_TC_001..003 ticket ${trigger.tnum}`).toEqual([]);
      let remaining = 6;
      for (const response of freeResponses()) {
        accumulated += response.totalWin;
        // A retrigger queues another pick, so within one set the counter only goes down by one.
        expect.soft(response.fgRemainGame, `SD7_FG_TC_015 ticket ${response.tnum}`).toBe(--remaining);
        expect.soft(verifySpin(response, 0.02, true, [15, 30, 40]), `ticket ${response.tnum}`).toEqual([]);
        expect.soft(round2(response.balance), 'Free Games không trừ tiền').toBe(round2(balance + response.totalWin));
        expect.soft(response.symbol.slice(1, 4).every((s: number) => s > 0), 'cuộn 2-4 có ô thêm').toBe(true);
        balance = response.balance;
      }
      expect.soft(round2(freeResponses().at(-1)!.featureResults?.accmWin ?? -1)).toBe(round2(accumulated));
    } finally {
      await attach();
    }
  });
});
