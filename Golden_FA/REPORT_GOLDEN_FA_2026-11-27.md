# Golden Fa (sGoldenFa) — Báo cáo kết quả Automation

| | |
|---|---|
| Build | 202611160824 |
| Thời gian chạy | 2026-11-26 → 2026-11-27 (5 lượt chính + đợt bổ sung) |
| Công cụ | Playwright 1.49.1 + TypeScript, Chromium; mobile iPhone 13 và desktop 1920×1080 |
| Môi trường | Server QA `wss://wsslot-qa.hoyou.xyz/s` (live) và mock WebSocket server (mock) |
| Chi tiết từng TC | `TC_GOLDEN_FA_STATUS.xlsx` |
| Video bug | `evidence/Bug/` (mở bằng Chrome hoặc VLC), danh sách trong `evidence/Bug/index.md` |
| Log 150 ván PAY | `evidence/PAY_oracle_150_spins_2026-11-27.csv` |

## 1. Tóm tắt

- **151 TC**: 127 TC game chính và 24 TC Free Round.

  | PASS | DEFECT MỚI | DEFECT ĐÃ BIẾT | FAIL | CHƯA AUTO (MANUAL) |
  |---|---|---|---|---|
  | 75 | 5 | 6 | 1 | 64 |

- **10 video bug** trong `evidence/Bug`: 5 bug mới, 5 bug đã biết.
  - Trong xlsx có 6 TC "DEFECT ĐÃ BIẾT" vì video 05 dùng chung cho RULES_TC_003 và FR_TC_023.
- Server QA trả thưởng đúng 150/150 ván thật: đúng bảng trả thưởng, balance liên tục, không trùng ticket.
- Bug "3 Fa Xanh dương trả 5× thay vì 50×" báo ở lượt 3 là **dương tính giả** do lỗi script. Đã gỡ khỏi danh sách bug (xem mục 4).

## 2. Kết quả theo module

| Module | PASS | DEFECT MỚI | DEFECT ĐÃ BIẾT | FAIL | CHƯA AUTO | Tổng |
|---|---|---|---|---|---|---|
| LOAD | 3 | 0 | 0 | 0 | 5 | 8 |
| BET | 6 | 0 | 0 | 1 | 4 | 11 |
| SPIN | 5 | 0 | 0 | 0 | 7 | 12 |
| PAY | 8 | 0 | 0 | 0 | 8 | 16 |
| JP | 0 | 0 | 1 | 0 | 9 | 10 |
| AUTO | 10 | 0 | 0 | 0 | 3 | 13 |
| TURBO | 3 | 0 | 0 | 0 | 0 | 3 |
| MENU | 4 | 4 | 0 | 0 | 1 | 9 |
| PT | 5 | 0 | 0 | 0 | 3 | 8 |
| RULES | 2 | 0 | 3 | 0 | 1 | 6 |
| HIST | 1 | 1 | 0 | 0 | 6 | 8 |
| NET | 4 | 0 | 0 | 0 | 2 | 6 |
| DEV | 1 | 0 | 0 | 0 | 5 | 6 |
| SEC | 4 | 0 | 0 | 0 | 1 | 5 |
| L10N | 0 | 0 | 0 | 0 | 6 | 6 |
| FR (Free Round) | 19 | 0 | 2 | 0 | 3 | 24 |
| **Tổng** | **75** | **5** | **6** | **1** | **64** | **151** |

## 3. Danh sách bug (có video trong `evidence/Bug`)

### Bug mới

| # | TC | Mô tả | Bằng chứng |
|---|---|---|---|
| 02 | GFA_HIST_TC_002 | Bet History không hiện ticket vừa quay trong ngày | Ticket 14955147 trên server QA, lặp lại 2 lượt. Cần Dev kiểm tra API history của tài khoản guest QA |
| 08 | GFA_MENU_TC_003 | Menu > Sound tắt được tiếng nhưng không lưu cookie `sound=0` | Mã game có `AppConfig.SKIP_SOUND_COOKIE_SAVE = true` cố định. **Cần PO xác nhận có phải thiết kế không** |
| 09 | GFA_MENU_TC_004 | Tắt tiếng rồi reload thì âm thanh tự bật lại | Hệ quả của bug 08 (`Howler.volume()` = 1 sau reload) |
| 10 | GFA_MENU_TC_006 | URL có `?return=…` nhưng Menu không có nút Exit | Menu chỉ đọc `returnURL` / `exitButton=enable`, còn Rules đọc `return`. Hai tham số không thống nhất |
| 11 | GFA_MENU_TC_008 | URL có `?returnURL=…`: Menu có Exit nhưng Rules thiếu dòng "EXIT GAME" | Cùng nguyên nhân với bug 10 (`#rules-game-exit` bị ẩn) |

### Bug đã biết (đã có trong tài liệu yêu cầu)

| # | TC | Mô tả |
|---|---|---|
| 03 | GFA_JP_TC_005 (F1) | Server không gửi thông tin pool jackpot GRAND/MAJOR/MINOR |
| 04 | GFA_RULES_TC_002 (F4) | Rules sai ngữ pháp "3 reels, 1 lines" |
| 05 | GFA_RULES_TC_003 / GFA_FR_TC_023 (F2, FRF1) | Rules không mô tả Jackpot và Free Round |
| 06 | GFA_RULES_TC_005 (F7) | Sai chính tả "is disabled" trong Rules |
| 07 | GFA_FR_TC_018 (FRF2) | Icon bonusing không bị khóa trong suốt Free Round |

## 4. Bug đã gỡ: GFA_PAY_TC_002 là dương tính giả

- **Lượt 3 (26/11)** báo ticket 14955199 là "3 Fa Xanh dương" nhưng chỉ trả 5×.
- **Lần chạy lại 27/11** gặp trường hợp giống hệt: ticket 14983358.
- **Màn hình ở cả hai ván đều hiện Xanh–Xanh–Đỏ**, nên trả Any 3 = 5× là **đúng**.
- **Nguyên nhân:** script đọc payline ở ô 2, 7, 12 của mảng `symbol`. Payline thật là hàng giữa, tức ô 6, 7, 8.
- **Kiểm chứng:** đọc theo ô 6, 7, 8 thì 150/150 ván khớp trả thưởng của server.
- **Đã sửa:** `automation/src/data/game.data.ts` → `PAYLINE_INDEXES = [6, 7, 8]`, và sửa ghi chú payline của PAY_TC_005 trong `TC_GOLDEN_FA.md`.

## 5. Đợt bổ sung (26–27/11)

### Mục 1 — 17 script mới

| TC | Kết quả | Ghi chú |
|---|---|---|
| AUTO_TC_002 | PASS | Đóng panel Auto bằng ✕ |
| AUTO_TC_011 / 012 / 013 | PASS | Auto 10 / 50 / 100 quay đúng số ván rồi dừng |
| AUTO_TC_006 | PASS | Auto ∞ + Stop |
| AUTO_TC_008 | PASS | Nút −/+ bị khóa khi đang Auto |
| AUTO_TC_009 | PASS | Popup "fast autospin" không bao giờ hiện: chỉ mở khi bộ đếm `tS === 10` nhưng `tS` không tăng (code chết). **Cần PO xác nhận** |
| MENU_TC_001 / 002 | PASS | Mở và đóng menu |
| MENU_TC_003 / 004 / 006 / 008 | DEFECT MỚI | Xem mục 3 |
| MENU_TC_006b | PASS | Exit với `returnURL`: No thì ở lại, Yes thì chuyển trang. Lần đầu fail do script chờ popup ngắn, đã sửa |
| NET_TC_001 | PASS | Mất mạng → popup "Connection Error!" → Yes tải lại game. Game không tự kết nối lại |
| NET_TC_002 | PASS | Mất mạng ngay sau Spin: không gửi lại bet |
| NET_TC_003 | PASS | Heartbeat (lệnh 6) mỗi ~30 s, code 0, timeZone +0800 |
| NET_TC_006 | PASS | Mạng chậm 6 s: bấm Spin trong lúc chờ bị bỏ qua, không trừ bet hai lần. Kết luận dựa trên so giờ bấm với timeline request/response |

### Mục 2 — PAY oracle trên server thật: 150 ván, bet 1.00

| Trường hợp | Số ván | Kết quả |
|---|---|---|
| Không thắng (có ô trống) | 119 | Đúng, win 0 |
| — ô trống ở cuộn 1 / 2 / 3 / cả 3 | 54 / 57 / 69 / 11 | Đúng |
| Any 3, hai màu | 19 | Đúng, 5× |
| Any 3, ba màu | 12 | Đúng, 5× |
| 3 Fa cùng màu ở hàng trên/dưới (ngoài payline) | 4 | Đúng, chỉ tính hàng giữa |
| 3 Đỏ / 3 Xanh dương / 3 Xanh lá | 0 | **Không xuất hiện**, chưa kiểm được |
| Balance = trước − bet + win | 150 | Đúng 150/150 |
| Ticket không trùng | 150 | Đúng |
| Trường jackpot trong response | 0 | Không có ván nào trả jackpot |

Lần chạy 200 ván đầu tiên bị treo trình duyệt ở ván 152 (lỗi môi trường), nên đã chạy lại 150 ván. Script giờ ghi log sau mỗi ván để không mất dữ liệu.

## 6. Việc còn mở

| Việc | Ai | TC liên quan |
|---|---|---|
| Xác nhận cookie Sound có cố ý bị tắt không | PO | MENU_TC_003, 004 |
| Thống nhất tham số `return` / `returnURL` cho Exit | PO / Dev | MENU_TC_006, 008 |
| Có cần popup "fast autospin" không | PO | AUTO_TC_009 |
| Kiểm tra API Bet History của tài khoản guest QA | Dev | HIST_TC_002 |
| Test manual hoặc mock các ván 3 cùng màu (100× / 50× / 25×), Max bet, Min bet, chỉ trả mức cao nhất, không có Big Win popup | QA | PAY_TC_001, 002, 003, 006, 013, 014, 016 |
| Sửa cách nhận diện nút bet sáng lại trên live (lỗi script) | QA auto | BET_TC_006 |
| 64 TC chưa có script: test manual | QA | Lọc Status = "CHƯA AUTO (MANUAL)" trong xlsx |

## 7. Ghi chú kỹ thuật (dùng lại cho game tiếp theo)

- **Xác minh vị trí payline trong mảng `symbol` bằng ảnh màn hình trước khi viết oracle trả thưởng.** Lỗi ô 2/7/12 và 6/7/8 chỉ lộ ra khi gặp đúng một số tổ hợp hiếm.
- Ván dài trên live (hơn 150 ván) có thể làm treo trình duyệt (WebGL chạy phần mềm). Nên ghi log ra file sau mỗi ván.
- Trên server live, việc đóng trình duyệt sau test hay bị treo nên **video có thể không được lưu**. Có thể dựng lại video từ ảnh chụp trong `trace.zip` bằng ffmpeg.
- Mock server (`automation/src/mocks/mock-slot-server.ts`) mô phỏng được: response chậm, giữ response, ngắt kết nối và đếm heartbeat.
- Chạy automation: xem `AUTOMATION_TC_GOLDEN_FA.md` và `automation/README.md`.

## 8. Cấu trúc thư mục sau khi dọn

```
Golden_FA/
├── REPORT_GOLDEN_FA_2026-11-27.md      ← báo cáo này
├── Requirements_GoldenFa.md            ← yêu cầu game
├── TC_GOLDEN_FA.md / .xls              ← TC game chính
├── TC_GOLDEN_FA_FREE_ROUND.md          ← TC Free Round
├── TC_GOLDEN_FA_STATUS.xlsx            ← trạng thái từng TC sau khi chạy
├── AUTOMATION_TC_GOLDEN_FA.md          ← danh sách TC auto và cách chạy
├── screenshots/                        ← ảnh khảo sát ban đầu
├── evidence/
│   ├── Bug/                            ← 10 video bug + index.md
│   └── PAY_oracle_150_spins_2026-11-27.csv
└── automation/                         ← source Playwright (src, tests, scripts, test-data)
```
