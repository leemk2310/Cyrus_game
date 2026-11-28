# Cyrus: trạng thái công việc và quy ước

Cập nhật: 2026-11-28. File này dành cho người (hoặc Claude) tiếp tục công việc trên máy khác.

## Quy ước làm việc
- Trả lời bằng tiếng Việt.
- **Không tự chạy automation.** Viết TC xong phải để QC review và đồng ý rồi mới chạy.
- Case **Fail** phải có **video** (không chỉ ảnh), lưu vào thư mục `evidence/` của game. Evidence, screenshots, video không push lên git (xem `.gitignore`).
- Với slot game, trước khi tin oracle payout: đối chiếu mapping ô payline/ways với screenshot ván thắng. Golden Fa từng báo nhầm bug vì giả định payline sai (đúng là board[6,7,8]).

## Golden Fa: xong
- Báo cáo cuối: `Golden_FA/REPORT_GOLDEN_FA_2026-11-27.md`.
- TC + trạng thái: `Golden_FA/TC_GOLDEN_FA.md`, `Golden_FA/TC_GOLDEN_FA_STATUS.xlsx`.

## 7 Dragons: xong
- Báo cáo cuối: `7_Dragons/REPORT_7DRAGONS_2026-11-28.md`. Trạng thái TC: `7_Dragons/TC_7DRAGONS_STATUS.xlsx`.
- URL: https://play-qa.hoyou.xyz/gen3/s7Dragons/202611190928/
- Việc còn mở: mục 6 của báo cáo.

## Long Long Long: xong (chưa được QC duyệt)
- Báo cáo: `Long_Long_Long/REPORT_LONGLONGLONG_2026-11-28.md`. URL: https://play-qa.hoyou.xyz/gen3/sLongX3/202611250907/

## Classic Fruit 7: xong (chưa được QC duyệt)
- Báo cáo: `Classic_Fruit_7/REPORT_CLASSICFRUIT7_2026-11-28.md`. URL: https://play-qa.hoyou.xyz/gen3/sClaFruit7/202611270348/

## Lỗi chung giữa các game (nên báo nhóm nền tảng)
- Bet History không hiện ticket vừa quay (7 Dragons, Long Long Long, Classic Fruit 7; Golden Fa cũng có hiện tượng này).
- Không giữ trạng thái tắt tiếng sau reload; Rules ẩn "EXIT GAME" khi dùng `returnURL`; 403 `brand_loading/`; lỗi chữ "is disable".
- Long Long Long và Classic Fruit 7: ván thắng đứng chờ tới khi bấm Spin (cần PO xác nhận).
- Hai game mới chỉ được cho phép chạy không cần duyệt trước; quy ước "QC duyệt TC rồi mới chạy" vẫn áp dụng cho việc khác.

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
