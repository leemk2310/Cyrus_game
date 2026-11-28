# 7 Dragons — Automation (Playwright + TypeScript)

Automation cho game **7 Dragons** (`s7Dragons`, build `202611190928`). TC: [../TC_7DRAGONS.md](../TC_7DRAGONS.md).

> **Trạng thái:** đã chạy 2026-11-27 → 28. Kết quả: [báo cáo](../REPORT_7DRAGONS_2026-11-28.md), trạng thái từng TC trong `../TC_7DRAGONS_STATUS.xlsx`.

Theo dõi tiến trình một lượt đang chạy: ghi log bằng `... | tee ../evidence/runs/<tên>.log`, rồi `npm run progress` ở terminal khác.

## Cài đặt & chạy

```bash
npm ci
npx playwright install chromium
npm run typecheck
npm test                   # @mock: server giả lập
npm run test:live          # @live: server QA thật, tuần tự
npm run test:freegame      # chỉ Free Games (mock)
npm run evidence           # gom video case FAIL vào ../evidence/<ngày>/
npm run report
```

Playwright **không** tự đọc `.env`. Set biến trong shell, ví dụ PowerShell:
`$env:LIVE_PAYOUT_SPINS = '20'; npm run test:live`. Danh sách biến: `.env.example`.

## Hai chế độ

| Chế độ | Chứng minh được | Không chứng minh được |
|---|---|---|
| `@mock` | Hành vi client: bet, auto, menu, popup, luồng Free Games | Server trả thưởng đúng, server thật trả Free Games đúng định dạng |
| `@live` | Server: ways/scatter/wild, balance, mức cược, bảo mật, History | Các trường hợp hiếm không xuất hiện trong lần chạy |

Test trả thưởng `@live` ghi annotation cho từng TC. TC có **`NOT OBSERVED`** nghĩa là chưa được kiểm chứng dù test xanh.

## Lưu ý khi chạy

- Chạy tuần tự; cả bộ mock mất vài giờ, lượt live với `LIVE_FG_HUNT_SPINS=300` thêm khoảng 2 giờ.
- Ảnh baseline không có trong git: lần đầu trên máy mới chạy `npm run update-snapshots` rồi mở từng ảnh để xác nhận.
- Nhận biết hết ván dựa vào độ sáng nút Menu (`waitUntilIdle`).

## Giả định cần QC / Dev xác nhận

- **Định dạng Free Games** (`fgRemainAccumReward`, `freeGame`, `featureGame`) đã đối chiếu với 1 đợt thật: khớp. Resume trong `4110` vẫn suy ra từ bundle.
- **Kích hoạt lại (FG_TC_018/025):** theo code client, màn chọn rồng mở **sau ván cuối** của bộ đang chơi, không phải ngay lúc ra Scatter.
- Server báo tiền Scatter ở đâu chưa rõ; oracle chỉ so `totalWin` = ways + scatter.
- Hệ số Wild ở base game lấy theo server, chỉ kiểm tra bằng 1 khi không có Wild.

## Test đang FAIL do lỗi game (không đánh dấu `test.fail`, để QC xác nhận và có video)

`BET_TC_002/003/010` và `BET_TC_006` (totalBet số thực) · `DEV_TC_006` (403) · `MENU_TC_005` (D3) · `MENU_TC_010` · `PT_TC_008` · `RULES_TC_005/006` · `HIST_TC_002/003` (D1) · `SEC_TC_005` (D2).

## Chưa tự động hóa

| TC | Lý do |
|---|---|
| LOAD_008, BET_009, AUTO_012, RULES_004 | Đánh dấu `No` / Out of scope trong TC (L10N_TC_003 chỉ kiểm tra phía client bằng mock) |
| SPIN_002, 008, 009 · PAY_009, 010 | Chỉ hiển thị trên canvas, cần QC xem bằng mắt |
| RULES_007 | So icon bằng mắt (Note: FAIL) |
| AUTO_013, SCAT_006 | `@Clarify`, chờ PO |
| FG_015, 016 (hiển thị) | Bộ đếm / tiền tích lũy vẽ trên canvas; phía server kiểm tra trong test `@live` săn Feature |
| FG_019, SCAT_002/003, WILD_005–007 | Chỉ được kiểm khi test `@live` săn Feature gặp đúng trường hợp |
| SEC_004 | Cần Feature thật đang ở màn chọn |
| HIST_005–007 | History đang trống (D1) |
| DEV_005 | Chuyển tab không mô phỏng được ổn định |

## Cấu trúc

```
src/
  config/env.config.ts       URL, biến môi trường
  data/game.data.ts          Paytable, mức cược, 7 rồng, oracle ways
  mocks/mock-slot-server.ts  Server giả lập (1001/4110/4111/999/6)
  mocks/tampering-proxy.ts   Sửa / chèn request tới server QA (security)
  helpers/                   Ghi WS, event bus, mở phiên mock
  pages/                     Canvas theo tọa độ tương đối; popup HTML
tests/<module>/*.spec.ts
explore-driver.mjs, drv.mjs  Công cụ khám phá (không phải test)
```
