# Golden Fa — Danh sách TC tự động hóa (chờ duyệt)

| Thông tin | Chi tiết |
|---|---|
| **Trạng thái** | ✅ **Đã chạy 2026-11-26** (5 lượt): 52 PASS · 2 DEFECT MỚI (PAY_TC_002, HIST_TC_002) · 6 DEFECT ĐÃ BIẾT · 2 FAIL chưa kết luận (BET_TC_006, SPIN_TC_010). Kết quả: [TC_GOLDEN_FA_STATUS.xlsx](TC_GOLDEN_FA_STATUS.xlsx) · Video: [evidence/](evidence/) |
| **Project** | [automation/](automation/) — Playwright 1.49.1 + TypeScript, POM ([README](automation/README.md)) |
| **Nguồn TC** | [TC_GOLDEN_FA.md](TC_GOLDEN_FA.md) (122 TC) · [TC_GOLDEN_FA_FREE_ROUND.md](TC_GOLDEN_FA_FREE_ROUND.md) (24 TC) |
| **Ngày** | 2026-11-26 |

## 1. Cách tự động hóa một game canvas

Golden Fa vẽ toàn bộ bằng PixiJS trên 1 `<canvas>` nên không có locator DOM cho nút Spin/Bet/popup. Các TC được chuẩn bị theo 5 cách kiểm tra, **không cần OCR**:

| Nguồn assert | Dùng cho | Độ tin cậy |
|---|---|---|
| Frame WebSocket (`4110`, `4111`) | bet gửi đi, `freeRound:1`, kết quả, balance server | Cao |
| Sự kiện `window._globalEventBus` (`freeRoundBarUpdate`, `freeRoundBarVisibility`, `bonusingIconInteraction`) | số lượt Free Round còn lại, tiền thắng cộng dồn, khóa icon bonusing | Cao |
| `globalThis.isTurbo` | trạng thái Turbo | Cao |
| DOM thật của Rules / Paytable / Bet History | nội dung text, giá trị Paytable, cột History | Cao |
| Ảnh baseline (`toHaveScreenshot`) cắt vùng popup / thanh balance | popup canvas: "You have N Free Rounds", "Congratulations…", balance không đổi | Trung bình — cần duyệt ảnh lần đầu |

Thao tác trên canvas dùng **tọa độ tương đối** (đã đo thật trên build `202611160824`, mobile 374×664 và desktop 608×1080 cùng tỉ lệ).

**2 chế độ chạy:**
- `@mock` — `MockSlotServer` thay server qua `page.routeWebSocket`: tặng Free Round, ép payline, đặt balance. Dùng client game thật; **không** kiểm tra logic server.
- `@live` — chơi thật trên server QA (`wss://wsslot-qa.hoyou.xyz/s`), có tốn credit tài khoản guest QA. `TamperingProxy` sửa request để test bảo mật.

## 2. TC đã chuẩn bị script (61 TC ID trong 45 test)

| Lệnh | Project | Số test | Ghi chú |
|---|---|---|---|
| `npm test` (`@mock`) | mobile (iPhone 13) | 28 | Auto/Turbo 5 · Bet 3 · Free Round 12 · Rules/Paytable 8 |
| `npm test` (`@mock @desktop`) | desktop 1920×1080 | 1 | GFA_FR_TC_024 |
| `npm run test:live` (`@live`) | mobile | 15 | Load 4 · Bet 1 · Spin 2 · History 1 · Security 6 · Jackpot 1 |
| `npm run test:live` (`@live @desktop`) | desktop | 1 | GFA_SPIN_TC_007 |
| **Tổng** | | **45** | 6 test có `test.fail()` (defect đã biết) |

Cột **Kỳ vọng**: ✅ = mong PASS · ❌ = defect đã biết, đánh dấu `test.fail()` (suite báo đỏ khi lỗi được sửa, để nhắc bỏ đánh dấu).

### 2.1 Free Round — `tests/freeround/free-round.spec.ts` (`@mock`)

| TC ID | Test | Dữ liệu (test-data/free-round.scenarios.json) | Assert chính | Kỳ vọng |
|---|---|---|---|---|
| GFA_FR_TC_001 | Popup kích hoạt | `standard`: 3 lượt, bet 0.50, balance 1,000 | `4110.gameStatus=652`; event đầu `{freeRounds:3, winAmount:0}`; ảnh popup "You have 3 Free Rounds" | ✅ |
| GFA_FR_TC_002 | Không tự quay khi chưa Confirm | `standard` | 0 request `4111` trong 10 giây | ✅ |
| GFA_FR_TC_003/004/007/008/009/019 | Chạy trọn 3 lượt | `standard`: lượt 2 payline `[1,3,1]` | đúng 3 request `freeRound:1, totalBet:0.5`; đếm 3→2→1→0; winAmount 2.50; balance 1,002.50; ảnh popup kết thúc; icon bonusing mở lại | ✅ |
| GFA_FR_TC_005/006 | Bet khóa & không trừ tiền | `allLosing` | bấm +2/−1 vẫn `totalBet 0.5`; balance server 1000 ×3; ảnh thanh balance "PTS 1,000.00 / PTS 0.50" | ✅ |
| GFA_FR_TC_011 | Về game thường | `allLosing` | spin sau đó không có `freeRound`, balance trừ bet | ✅ |
| GFA_FR_TC_012 | Resume giữa chừng | `resumeMidway`: 1/3, accmWin 0.50 | event `{freeRounds:2, winAmount:0.5}`; ảnh "You have 2…"; quay đúng 2 lượt | ✅ |
| GFA_FR_TC_013 | Còn 1 lượt | `lastRound`: 4/5, bet 1.00 | ảnh "You have 1…"; 1 request `totalBet:1`; ảnh "completed 5 Free Rounds" | ✅ |
| GFA_FR_TC_014 | Balance = 0 | `zeroBalance` | vẫn quay đủ 3 lượt, mọi response `code 0` | ✅ |
| GFA_FR_TC_015 | Code 20689 | `pendingInOtherGame`: 4 lượt ở "7 Dragons" | ảnh popup "Attention!…"; Confirm → cửa sổ đóng | ✅ |
| GFA_FR_TC_016 | Nhận Free Round khi đang chơi | `standard`, cấp từ lần gọi `4110` thứ 2 | phát `freeRoundClaimed{sGoldenFa}` → gọi lại `4110`, popup, quay 3 lượt | ✅ |
| GFA_FR_TC_017 | Bỏ qua sự kiện game khác | `freeRoundClaimed{s7Dragons}` | không gọi lại `4110` trong 5 giây | ✅ |
| GFA_FR_TC_018 | Khóa icon bonusing (FRF2) | `allLosing` | không có `enabled:true` trước khi ẩn thanh | ❌ FRF2 |
| GFA_FR_TC_024 | Luồng trên desktop | `standard`, 1920×1080 (`@desktop`) | ảnh popup, 3 lượt, đếm 3→0 | ✅ |

### 2.2 Free Round — bảo mật (`@live`, `tests/security/security-jackpot.spec.ts`)

| TC ID | Test | Assert chính | Kỳ vọng |
|---|---|---|---|
| GFA_FR_TC_021 | Thêm `freeRound:1` vào spin thường | server từ chối **hoặc** vẫn trừ tiền, không tạo `freeRoundResponse` | ✅ (chưa xác minh trên server) |

### 2.3 Các module khác

| TC ID | Spec | Chế độ | Assert chính | Kỳ vọng |
|---|---|---|---|---|
| GFA_LOAD_TC_001 | load/load.spec.ts | live | title "Golden Fa", không hiện overlay xoay | ✅ |
| GFA_LOAD_TC_002 | load/load.spec.ts | live | `1001` currency PTS; `4110` 13 mức bet, default 0.01, `buyFeature []` | ✅ |
| GFA_LOAD_TC_003 | load/load.spec.ts | live | splash → START → màn chơi (đo độ sáng thanh info) | ✅ |
| GFA_DEV_TC_001 | load/load.spec.ts | live | viewport ngang → `#landscape-to-portrait` hiện đúng text, dọc lại → ẩn | ✅ |
| GFA_BET_TC_001/002/003 | bet/bet.spec.ts | mock | request lần lượt 0.01 → … → 300; + tại 300 vẫn 300 | ✅ |
| GFA_BET_TC_004/005 | bet/bet.spec.ts | mock | giảm 300 → … → 0.01; − tại 0.01 vẫn 0.01 | ✅ |
| GFA_BET_TC_010 | bet/bet.spec.ts | mock | balance 0.40, bet 0.50 → 0 request spin | ✅ |
| GFA_BET_TC_006 | bet/bet.spec.ts | live | server `successBet` = bet ở cả 13 mức (13 ván thật, tổng cược ≈ 750 PTS) | ✅ |
| GFA_SPIN_TC_001/003/010 + PAY oracle | spin/spin-payout.spec.ts | live | N ván (mặc định 30) tại bet 1.00: `totalWin` = paytable × bet theo payline `[2,7,12]`; balance liên tục; ticket không trùng | ✅ |
| GFA_SPIN_TC_005 | spin/spin-payout.spec.ts | live | double click → chỉ 1 request | ✅ |
| GFA_SPIN_TC_007 | spin/spin-payout.spec.ts | live, desktop | phím Space gửi spin | ✅ |
| GFA_AUTO_TC_003 | autospin/autospin-turbo.spec.ts | mock | Auto 5 → đúng 5 request rồi dừng | ✅ |
| GFA_AUTO_TC_005 | autospin/autospin-turbo.spec.ts | mock | Stop giữa Auto 25 → không thêm spin mới | ✅ |
| GFA_AUTO_TC_007 | autospin/autospin-turbo.spec.ts | mock | balance 0.03 → Auto 10 dừng sau 3 ván | ✅ |
| GFA_TURBO_TC_001/002 | autospin/autospin-turbo.spec.ts | mock | `isTurbo` false → true → false | ✅ |
| GFA_TURBO_TC_003 | autospin/autospin-turbo.spec.ts | mock | Turbo bật, 3 payline ép → win 0.05 / 0.50 / 0 | ✅ |
| GFA_RULES_TC_001/006 | menu/menu-popups.spec.ts | mock | 5 mục, text Spacebar, đóng popup | ✅ |
| GFA_RULES_TC_002 | menu/menu-popups.spec.ts | mock | "1 payline" | ❌ F4 |
| GFA_RULES_TC_003 + GFA_FR_TC_023 | menu/menu-popups.spec.ts | mock | Rules có "jackpot" và "free round" | ❌ F2 / FRF1 |
| GFA_RULES_TC_005 | menu/menu-popups.spec.ts | mock | "is disabled" | ❌ F7 |
| GFA_MENU_TC_005 | menu/menu-popups.spec.ts | mock | `#rules-game-exit` ẩn | ✅ |
| GFA_PT_TC_001/006/008 | menu/menu-popups.spec.ts | mock | 1.00 / 0.50 / 0.25 / 0.05 + 2 ghi chú + đóng | ✅ |
| GFA_PT_TC_002 | menu/menu-popups.spec.ts | mock | 30,000.00 / 15,000.00 / 7,500.00 / 1,500.00 | ✅ |
| GFA_PT_TC_003 | menu/menu-popups.spec.ts | mock | 150.00 / 75.00 / 37.50 / 7.50 | ✅ |
| GFA_HIST_TC_001/002 | menu/menu-popups.spec.ts | live | ngày GMT+8 hôm nay, 4 cột, có dòng ticket vừa quay | ⚠️ chưa chắc — lúc khảo sát bảng History rỗng dù tài khoản đã quay |
| GFA_SEC_TC_001 / 002 / 002b / 003 | security/security-jackpot.spec.ts | live | totalBet 0.02 / −1 / 0 / 301 → `code ≠ 0`, không có ticket | ✅ |
| GFA_SEC_TC_004 | security/security-jackpot.spec.ts | live | `gameCode: sRomaII` → `code ≠ 0` | ✅ |
| GFA_JP_TC_005 | security/security-jackpot.spec.ts | live | có frame jackpot ngoài 1001/4110/4111/6 | ❌ F1 |

## 3. TC chưa tự động hóa và lý do

| Nhóm TC | Lý do | Đề xuất |
|---|---|---|
| PAY_TC_001/002/003/006/013/014 (3 cùng màu), JP_TC_006–009 | Live: phải chờ ngẫu nhiên trúng. Mock: server giả tự tính tiền → không kiểm tra được server | Dev bật cơ chế ép kết quả trên QA, hoặc tăng `LIVE_PAYOUT_SPINS` (test oracle tự kiểm tra mọi tổ hợp xuất hiện) |
| PAY_TC_015/016, SPIN_TC_002/004/012, JP_TC_002–004/010 | Hiệu ứng / số trên canvas thay đổi liên tục (meter jackpot ngẫu nhiên) | Manual hoặc visual test có mask |
| FR_TC_010 (thiếu khoảng trắng "PTS2.50") | Text trên canvas | Manual; ảnh baseline của FR_TC_009 lưu lại trạng thái hiện tại |
| FR_TC_020, FR_TC_022 | Cần Free Round thật trên QA (FQ5) | Có `FREEROUND_LAUNCH_URL` thì viết thêm |
| HIST_TC_003–008, NET_*, MENU_TC_003/004/006, L10N_*, DEV_TC_002–006, LOAD_TC_006–008 | Chưa viết trong đợt này; phần lớn làm được (mạng offline, cookie sound, URL `return=`, `language=`) | Đợt 2 sau khi duyệt đợt này |

## 4. Rủi ro cần biết trước khi chạy

1. **Chưa chạy trọn suite lần nào.** Trong lúc phát triển: GFA_FR_TC_001 PASS khi chạy riêng. Lần chạy nhóm Free Round song song 3 worker → 9/13 timeout do 3 trình duyệt render WebGL bằng phần mềm. Đã đổi sang `workers: 1`, chưa chạy lại.
2. **Chưa có ảnh baseline.** Lần đầu: `npm run update-snapshots`, rồi mở từng ảnh trong `tests/__screenshots__` để xác nhận đúng nội dung.
3. **Tọa độ** nút popup "Attention!" (FR_TC_015) được suy ra từ popup kết thúc, chưa đo trực tiếp.
4. Nhóm `@live` tốn credit của tài khoản guest QA. Nhóm security gửi request giả mạo tới server QA.

5. **Credit live ước tính ≈ 790 PTS** cho 1 lượt `test:live`: GFA_BET_TC_006 ≈ 750 PTS (13 mức, có 1 ván 300) + payout oracle 30 ván × 1.00 + vài ván 0.01 ở các test khác. Tài khoản guest cần đủ balance, nếu không các test live sau sẽ lỗi dây chuyền.

## 5. Checklist sẵn sàng (kiểm tra tĩnh ngày 2026-11-26, chưa chạy test nào)

| Mục | Trạng thái |
|---|---|
| `node_modules` (Playwright 1.49.1, TypeScript 5.7.2) | ✅ đã cài |
| Chromium của Playwright 1.49 (`chromium-1148`, `chromium_headless_shell-1148`) | ✅ đã cài trong `%LOCALAPPDATA%\ms-playwright` |
| 45 test, tag `@mock` / `@live` / `@desktop` khớp với bảng mục 2 | ✅ đối chiếu với source spec |
| `workers: 1`, timeout 180s / expect 15s | ✅ trong `playwright.config.ts` |
| Ảnh baseline `tests/__screenshots__` | ❌ chưa có, cần `update-snapshots` lần đầu |
| Kết quả chạy cũ (`test-results`, `playwright-report`) | không có |
| Typecheck (`npm run typecheck`) | ⏸️ chưa chạy lại trong phiên này |
| File `.env` | ⚠️ Playwright **không** tự đọc `.env` (project không dùng dotenv). Muốn đổi `GAME_URL` / `LIVE_PAYOUT_SPINS` thì set biến môi trường trong shell (xem dưới). Để trống thì dùng mặc định build `202611160824`, 30 ván |

## 6. Lệnh chạy (sau khi duyệt)

Thứ tự đề xuất: chạy mock trước (không tốn credit), duyệt ảnh, rồi mới chạy live.

```powershell
cd Cyrus/Golden_FA/automation
npm run typecheck          # 0. kiểm tra biên dịch
npm run update-snapshots   # 1. lần đầu: chạy 29 test @mock và tạo ảnh baseline, sau đó duyệt từng ảnh
npm test                   # 2. chạy lại @mock + @desktop, so với baseline đã duyệt
npm run test:live          # 3. @live trên server QA (tốn ≈ 790 PTS)
npm run report
```

Đổi tham số (PowerShell): `$env:LIVE_PAYOUT_SPINS = '10'; npm run test:live`
