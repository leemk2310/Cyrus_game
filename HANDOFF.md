# Cyrus: trạng thái công việc và quy ước

Cập nhật: 2026-11-27. File này dành cho người (hoặc Claude) tiếp tục công việc trên máy khác.

## Quy ước làm việc
- Trả lời bằng tiếng Việt.
- **Không tự chạy automation.** Viết TC xong phải để QC review và đồng ý rồi mới chạy.
- Case **Fail** phải có **video** (không chỉ ảnh), lưu vào thư mục `evidence/` của game. Evidence, screenshots, video không push lên git (xem `.gitignore`).
- Với slot game, trước khi tin oracle payout: đối chiếu mapping ô payline/ways với screenshot ván thắng. Golden Fa từng báo nhầm bug vì giả định payline sai (đúng là board[6,7,8]).

## Golden Fa: xong
- Báo cáo cuối: `Golden_FA/REPORT_GOLDEN_FA_2026-11-27.md`.
- TC + trạng thái: `Golden_FA/TC_GOLDEN_FA.md`, `Golden_FA/TC_GOLDEN_FA_STATUS.xlsx`.

## 7 Dragons: đã có Requirements + TC, chưa chạy automation
- URL: https://play-qa.hoyou.xyz/gen3/s7Dragons/202611190928/
- `7_Dragons/Requirements_7Dragons.md`: luật game, mã symbol, WS (`4111` spin, `999` chọn rồng), tọa độ nút. Mục 8 có trả lời PO Q1–Q12.
- `7_Dragons/TC_7DRAGONS.md` (157 TC), bản Google Sheet: https://docs.google.com/spreadsheets/d/1ks3KlRj_t1cZZDq2ulVGYJlbRt7PCTPvNH03wXF16p0/edit
- 4 TC có "Note: FAIL" chờ QC check và log bug: SD7_PT_TC_008, SD7_RULES_TC_005, SD7_RULES_TC_006, SD7_RULES_TC_007.
- Còn mở: SD7_SCAT_TC_006, SD7_AUTO_TC_013 (`@Clarify`); Auto có chạy tiếp sau Free Games không; khoảng hệ số nhân Wild ở base game.

### Việc tiếp theo (chờ QC duyệt TC)
1. `7_Dragons/automation` hiện vẫn là spec copy từ Golden Fa. Cần viết lại spec cho 7 Dragons.
2. Free Games: đủ 7 lựa chọn rồng. ~160 ván live chưa ra 3+ Scatter, nên đề xuất dùng mock server (`src/mocks/mock-slot-server.ts`) cho đủ 7 lựa chọn, cộng 1 lượt live quay dài.
3. Auto spin.
4. Hỏi QC trước khi chạy bất kỳ bước nào ở trên.

### Công cụ khám phá
- `explore-driver.mjs`: giữ 1 phiên game, đọc lệnh từ `cmd.txt` (tap/shot/wait/eval/hunt/quit), ghi WS vào `ws.jsonl`. `drv.mjs` gửi lệnh. Đổi thư mục phiên bằng biến `DRIVER_DIR`.

## Cài đặt trên máy mới
```bash
git clone https://github.com/leemk2310/Cyrus_game.git
cd Cyrus_game/7_Dragons/automation
npm ci
npx playwright install chromium
```
Ảnh mẫu visual test (`tests/__screenshots__`) không có trong git: tạo lại bằng `npx playwright test --update-snapshots` khi cần.
