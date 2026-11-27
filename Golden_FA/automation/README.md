# Golden Fa — Automation (Playwright + TypeScript)

Automation cho game **Golden Fa** (`sGoldenFa`, build `202611160824`). Danh sách TC được tự động hóa: [../AUTOMATION_TC_GOLDEN_FA.md](../AUTOMATION_TC_GOLDEN_FA.md).

## Cài đặt & chạy

```bash
npm install
npx playwright install chromium      # nếu máy chưa có Chromium của Playwright 1.49
npm test                 # nhóm @mock + @desktop (server giả lập, ổn định, chạy tuần tự)
npm run test:live        # nhóm @live: gọi server QA thật, chạy tuần tự (--workers=1)
npm run test:freeround   # chỉ Free Round
npm run report           # mở HTML report
```

Biến môi trường (xem `.env.example`): `GAME_URL`, `LIVE_PAYOUT_SPINS`, `FREEROUND_LAUNCH_URL`. Playwright **không** tự đọc file `.env`. Hãy set biến trong shell, ví dụ PowerShell: `$env:LIVE_PAYOUT_SPINS = '10'; npm run test:live`.

## Vì sao có 2 chế độ

| Chế độ | Cách làm | Dùng cho |
|---|---|---|
| `@mock` | `page.routeWebSocket` thay server slot (1001/4110/4111/6) bằng `MockSlotServer`: tặng Free Round, ép kết quả quay, đặt balance | Free Round (QA chưa có công cụ tặng), auto spin, bet UI, popup — kết quả cố định, không phụ thuộc may rủi |
| `@live` | Chơi thật trên `wss://wsslot-qa.hoyou.xyz/s`, ghi lại frame WebSocket | Kiểm tra server: trả thưởng theo paytable, balance, mức cược hợp lệ, request giả mạo (`TamperingProxy`), History |

## Kiến trúc

```
src/
  config/env.config.ts        URL, pattern WebSocket, số ván live
  data/game.data.ts           Bet levels, paytable, công thức trả thưởng (oracle)
  mocks/mock-slot-server.ts   Server giả lập WebSocket
  mocks/tampering-proxy.ts    Proxy sửa request gửi tới server thật (security)
  helpers/ws-recorder.ts      Ghi frame WebSocket thật
  helpers/event-bus.ts        Nghe window._globalEventBus (thanh Free Round, icon bonusing)
  helpers/assertions.ts       expectUnchangedFor (assert "không xảy ra" trong một khoảng)
  pages/base.page.ts          Thao tác canvas theo tọa độ tương đối, đo độ sáng pixel
  pages/game.page.ts          GamePage: START, Spin, ±Bet, Turbo, Auto, Menu, Confirm popup
  pages/info-popups.page.ts   Rules / Paytable / Bet History (DOM thật, locator CSS)
  fixtures/base.fixture.ts    Fixtures: game, eventBus, wsRecorder, rules, paytable, history
test-data/free-round.scenarios.json
tests/<module>/*.spec.ts      __screenshots__/ chứa ảnh baseline đã review
```

## Lưu ý kỹ thuật

- **Canvas PixiJS:** nút trong game không có DOM → `GamePage` click theo tọa độ tương đối với canvas (tỉ lệ 810:1440 giống nhau trên mobile/desktop). Nếu layout game đổi, chỉ cần sửa bảng `POS` trong `game.page.ts`.
- **Assert không cần OCR:** kết quả kiểm tra qua (1) frame WebSocket, (2) sự kiện `freeRoundBarUpdate` / `freeRoundBarVisibility` / `bonusingIconInteraction`, (3) `globalThis.isTurbo`, (4) DOM của Rules/Paytable/History, (5) ảnh baseline cho popup trên canvas.
- **Không dùng `waitForTimeout`:** chờ bằng `expect.poll` / `toPass`. Assert phủ định ("không có spin thêm") dùng `expectUnchangedFor` với cửa sổ quan sát có giới hạn.
- **Defect đã biết** được đánh dấu `test.fail(...)` kèm mã phát hiện (F1, F2, F4, F7, FRF1, FRF2): suite vẫn xanh, và sẽ **báo đỏ khi lỗi được sửa** để nhắc bỏ đánh dấu.
- **Ảnh baseline** (`tests/__screenshots__`) **chưa có**. Lần chạy đầu tiên sau khi duyệt TC: chạy `npm run update-snapshots`, mở từng ảnh để xác nhận nội dung đúng (ví dụ "You have 3 Free Rounds"), rồi mới dùng `npm test`. Baseline phụ thuộc OS/Chromium.
- **Chạy tuần tự (`workers: 1`):** game render WebGL bằng phần mềm khi headless; chạy 3 trình duyệt song song làm game chậm và vượt timeout.
- **Tài khoản live:** link QA tự đăng nhập tài khoản guest có thể dùng chung, nên nhóm `@live` cần chạy tuần tự để kiểm tra liên tục balance.
