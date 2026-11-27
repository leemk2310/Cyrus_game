# 7 Dragons (s7Dragons) — Test Cases

| Thông tin | Chi tiết |
|---|---|
| **URL** | https://play-qa.hoyou.xyz/gen3/s7Dragons/202611190928/ |
| **Build** | `202611190928` |
| **Requirements** | [Requirements_7Dragons.md](Requirements_7Dragons.md) |
| **Mode** | QUICK, có Risk level cho từng nhóm |
| **Ngày tạo** | 2026-11-27 |
| **Cập nhật** | 2026-11-27 — theo trả lời PO Q1–Q12 (Requirements mục 8) |
| **Format TC ID** | `SD7_<MODULE>_TC_<NNN>` |

### Quy ước dữ liệu test
- Tài khoản: tài khoản test tự đăng nhập khi mở URL (`TESTPLAYERxxx`, mỗi lần mở là tài khoản mới), currency **PTS**, balance **500,000,000.00**.
- `symbol` trong response `4111` có **20 số, xếp theo hàng 4 × 5** (row-major). Index 0–4 = hàng thêm (chỉ dùng trong Free Games, cuộn 2–4), 5–9 hàng trên, 10–14 hàng giữa, 15–19 hàng dưới. **Cuộn = index % 5** (cuộn 1 = 0).
- ID symbol: `1` Wild · `2` Phượng hoàng · `3` Sư tử · `4` Cá · `5` Rùa · `6` Lì xì · `7` A · `8` K · `9` Q · `10` J · `11` "10" · `12` "9" · `13` Scatter.
- **Total bet = domination × 30.** Tiền thắng symbol thường = giá trị paytable (credit) × domination × số ways × multiplier. Scatter = 2/5/20 × total bet.
- TC cần kết quả hiếm (3+ Scatter, Rồng Vàng ×40, 5 of a kind…) ghi `Partial`: quay tới khi gặp, hoặc cần Dev ép kết quả trên QA, hoặc dùng mock server.
- Vị trí nút (fx, fy trên canvas): xem Requirements mục 1.1.

### Mức rủi ro theo nhóm
| Nhóm | Rủi ro | Lý do |
|---|---|---|
| PAY, SPIN, BET, SCAT, FG, WILD | 🔴 High | Liên quan trực tiếp đến tiền của người chơi |
| AUTO, NET, SEC, HIST | 🟡 Medium | Ảnh hưởng trải nghiệm / dữ liệu |
| LOAD, MENU, PT, RULES, TURBO, DEV, L10N | 🟢 Low – 🟡 Medium | UI / nội dung |

---

## 1. LOAD — Tải game

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_LOAD_TC_001 | LOAD | Hiển thị splash screen | Mobile portrait, mạng ổn định | 1. Mở URL<br>2. Chờ tải xong | 1. Có loading icon xoay<br>2. Hiện số build `202611190928` góc trên trái, "7 Dragons / DEMO" góc trên phải, logo 7 DRAGONS, "WIN UP TO 40X MULTIPLIER OF TOTAL WIN", nút START, logo NEXTSPIN | iPhone 13 (390×844) | High | Yes | UI | @Smoke |
| SD7_LOAD_TC_002 | LOAD | Login & game info qua WebSocket | — | 1. Mở URL<br>2. Xem frame `1001`, `4110` | 1. `1001`: `code:0`, `currency:"PTS"`, `balance:500000000`<br>2. `4110`: `gameCode:"s7Dragons"`, `line:243`, `domination` 15 mức, `defaultDomination:0.02`, `buyFeature:[]`, `gameStatus:654` | — | Critical | Yes | API | @Smoke |
| SD7_LOAD_TC_003 | LOAD | Vào màn chơi khi bấm START | Đang ở splash | 1. Bấm START | 1. Hiện màn chơi: logo, Total Win(PTS) `0.00`, lưới 5×3, balance `PTS 500,000,000.00`, bet `PTS 0.60`, thanh điều khiển (Turbo, −, Spin, +, Auto, Menu) | — | Critical | Yes | UI | @Smoke |
| SD7_LOAD_TC_004 | LOAD | Footer | Đang ở màn chơi | 1. Quan sát footer | 1. Giờ `MM-DD, HH:mm GMT+8` đúng giờ GMT+8 hiện tại, `VN: 202611190928`, "Powered by NEXTSPIN" | — | Medium | Yes | UI | @Regression |
| SD7_LOAD_TC_005 | LOAD | Nhãn DEMO | Tài khoản test | 1. Quan sát góc trên phải | 1. "7 Dragons" và "DEMO" | — | Low | Yes | UI | @Regression |
| SD7_LOAD_TC_006 | LOAD | Bàn cờ ban đầu | Vừa vào game | 1. Quan sát lưới | 1. Hiện bàn cờ mặc định đủ 15 ô, không có ô trống/lỗi ảnh | — | Low | Yes | Visual | @Regression |
| SD7_LOAD_TC_007 | LOAD | Token hết hạn / không hợp lệ | Link có token sai | 1. Mở link | 1. Hiện "Session Expired!" (RES_7) hoặc "Need Login!" (RES_5); không vào màn chơi | token=`expired_token_0001` | High | Partial | UI | @Regression |
| SD7_LOAD_TC_008 | LOAD | Server bảo trì | Dev bật maintenance | 1. Mở URL | 1. Hiện "System Maintenance" (RES_101), không quay được | — | Medium | No | N/A | @Regression |
| SD7_LOAD_TC_009 | LOAD | Tải chậm (Slow 3G) | DevTools throttling | 1. Mở URL<br>2. Chờ | 1. Loading icon hiển thị liên tục, không trắng màn<br>2. Vào được splash, không lỗi console đỏ (trừ lỗi đã biết) | Slow 3G | Medium | Yes | UI | @Performance |
| SD7_LOAD_TC_010 | LOAD | Không có Free Games dở dang | Tài khoản mới | 1. Mở URL, xem `4110` | 1. `freeSpinUncompleted:0`, `remainingCount:0`; không hiện popup Resume | — | Medium | Yes | API | @Regression |

## 2. BET — Đặt cược

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_BET_TC_001 | BET | Bet mặc định | Vừa vào game | 1. Xem ô Bet<br>2. Quay 1 ván, xem request `4111` | 1. `PTS 0.60`<br>2. `totalBet:0.6`, `unit:0.02`, `domination:0.02`, `credit:30`, `line:243` | — | Critical | Yes | API | @CriticalPath |
| SD7_BET_TC_002 | BET | Tăng bet qua đủ 15 mức | Bet 0.60 | 1. Bấm + 14 lần, ghi lại giá trị mỗi lần | 1. Lần lượt 1.20, 1.80, 2.40, 3.00, 6.00, 12.00, 18.00, 24.00, 30.00, 60.00, 1,500.00, 3,000.00, 4,500.00, 6,000.00 | — | Critical | Yes | UI | @CriticalPath |
| SD7_BET_TC_003 | BET | Max bet | Bet 6,000.00 | 1. Bấm + thêm 2 lần | 1. Vẫn 6,000.00; nút + mờ/không tác dụng | — | High | Yes | UI | @Boundary |
| SD7_BET_TC_004 | BET | Giảm bet về min | Bet 6,000.00 | 1. Bấm − 14 lần | 1. Giảm đúng thứ tự ngược lại về 0.60 | — | High | Yes | UI | @Regression |
| SD7_BET_TC_005 | BET | Min bet | Bet 0.60 | 1. Bấm − | 1. Vẫn 0.60; nút − mờ | — | High | Yes | UI | @Boundary |
| SD7_BET_TC_006 | BET | totalBet trong request khớp UI ở mọi mức | — | 1. Ở mỗi mức bet, quay 1 ván | 1. `totalBet` = giá trị hiển thị = `domination × 30`; `successBet` = `totalBet`; balance giảm đúng bằng bet | 15 mức | Critical | Yes | API | @CriticalPath |
| SD7_BET_TC_007 | BET | Không đổi được bet khi đang quay | Đang quay | 1. Bấm +/− trong lúc cuộn quay | 1. Bet không đổi; ván kế tiếp dùng bet cũ cho tới khi đổi lúc rảnh | — | High | Yes | UI | @Regression |
| SD7_BET_TC_008 | BET | Không đổi được bet trong Free Games / Auto | Đang Free Games hoặc Auto | 1. Bấm +/− | 1. Bet không đổi (nút bị khóa) | — | High | Partial | UI | @Regression |
| SD7_BET_TC_009 | BET | Bet nhỏ hơn balance | Balance < bet (tài khoản riêng) | 1. Bấm Spin | 1. Popup "Insufficient Balance!" (RES_11101/50110), không gửi `4111`, balance giữ nguyên | Cần tài khoản balance thấp | High | No | N/A | @Negative |
| SD7_BET_TC_010 | BET | Bước nhảy 60 → 1,500 | — | 1. Ở bet 60.00 bấm + | 1. Lên 1,500.00 — đúng game design (PO, Q1) | — | Medium | Yes | UI | @Regression |

## 3. SPIN — Quay

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_SPIN_TC_001 | SPIN | Quay 1 ván, balance trừ đúng | Bet 0.60 | 1. Bấm Spin<br>2. Xem `4111` và balance | 1. Request `4111` có `freeSpin:0`<br>2. Response `code:0`, `successBet:0.6`; balance = trước − 0.60 + `totalWin` | — | Critical | Yes | API | @CriticalPath |
| SD7_SPIN_TC_002 | SPIN | Bàn cờ khớp response | — | 1. Quay<br>2. So 15 ô trên màn hình với `symbol[5..19]` | 1. Hàng trên = index 5–9, giữa = 10–14, dưới = 15–19; index 0–4 = 0 ở base game | Ván ticket 14999431 | Critical | Partial | Visual | @CriticalPath |
| SD7_SPIN_TC_003 | SPIN | Response hợp lệ | — | 1. Quay N ván | 1. `code:0`, `symbol` 20 số, `gameStatus:654`, `tnum` khác nhau | N = 30 | Critical | Yes | API | @CriticalPath |
| SD7_SPIN_TC_004 | SPIN | Total Win hiển thị | Ván thắng | 1. Quay tới khi thắng | 1. Ô Total Win(PTS) đếm lên đúng `totalWin`; balance cập nhật khi đếm xong | — | High | Yes | UI | @Regression |
| SD7_SPIN_TC_005 | SPIN | Double-click Spin chỉ gửi 1 request | Rảnh | 1. Double-click Spin | 1. Chỉ 1 request `4111`; click thứ hai là dừng nhanh | — | Critical | Yes | API | @Negative |
| SD7_SPIN_TC_006 | SPIN | Quick stop | Đang quay | 1. Bấm Spin khi cuộn đang quay | 1. Cuộn dừng ngay, kết quả không đổi | — | Medium | Yes | UI | @Regression |
| SD7_SPIN_TC_007 | SPIN | Space để quay (desktop) | Desktop | 1. Nhấn Space | 1. Gửi `4111`, cuộn quay; Space lần nữa = dừng nhanh | 1920×1080 | Medium | Yes | UI | @Desktop |
| SD7_SPIN_TC_008 | SPIN | Highlight ways thắng | Ván thắng | 1. Quan sát | 1. Các ô trong `wayWins.box` được highlight, ô khác mờ | — | Medium | Partial | Visual | @UI |
| SD7_SPIN_TC_009 | SPIN | Ticket ở footer | — | 1. Quay<br>2. Xem ô ticket footer | 1. Hiện `tnum` của ván vừa quay | — | Medium | Yes | UI | @Regression |
| SD7_SPIN_TC_010 | SPIN | Big Win (> 10× bet) | — | 1. Quay tới khi totalWin > 10× bet | 1. Hiện animation Big Win; Space/chạm để tua nhanh; sau đó về màn chơi | — | Medium | Partial | Visual | @Regression |
| SD7_SPIN_TC_011 | SPIN | Mega Win (> 20× bet) | — | 1. Quay tới khi totalWin > 20× bet | 1. Hiện animation Mega Win; số tiền cuối = `totalWin` | — | Medium | Partial | Visual | @Regression |
| SD7_SPIN_TC_012 | SPIN | Không quay khi đang mở popup | Menu/Paytable/Rules/History đang mở | 1. Nhấn Space hoặc chạm vùng Spin | 1. Không gửi `4111` | — | Medium | Yes | API | @Negative |

## 4. PAY — Trả thưởng ways

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_PAY_TC_001 | PAY | Oracle trả thưởng N ván thật | — | 1. Quay N ván<br>2. Với mỗi ván tính lại ways win từ `symbol` | 1. `totalWin` = Σ (giá trị × domination × ways × multiplier) + Scatter; balance liên tục | N ≥ 150 | Critical | Yes | API | @CriticalPath |
| SD7_PAY_TC_002 | PAY | 3 of a kind từ cuộn 1 | — | 1. Gặp ván 3 symbol giống nhau trên cuộn 1–3 | 1. Win = giá trị 3 × domination × ways | Ticket 14999463: Cá ×3, Wild cuộn 2, mult 3 → 1.80 | Critical | Yes | API | @CriticalPath |
| SD7_PAY_TC_003 | PAY | 4 of a kind | — | 1. Gặp ván symbol trên cuộn 1–4 | 1. Trả mức 4, không cộng thêm mức 3 | — | High | Partial | API | @Regression |
| SD7_PAY_TC_004 | PAY | 5 of a kind | — | 1. Gặp ván symbol trên cả 5 cuộn | 1. Trả mức 5 | Phượng hoàng 5 @0.60 = 20.00 | High | Partial | API | @Regression |
| SD7_PAY_TC_005 | PAY | Không bắt đầu từ cuộn 1 → không thắng | — | 1. Gặp ván symbol giống nhau trên cuộn 2–4 nhưng không có ở cuộn 1 | 1. Không có `wayWins` cho symbol đó | — | High | Yes | API | @Negative |
| SD7_PAY_TC_006 | PAY | Ways nhân theo số ô | — | 1. Gặp ván 2 ô cùng symbol trên cuộn 1 và 2 ô trên cuộn 2, 1 ô cuộn 3 | 1. `ways` = 2×2×1 = 4; win = giá trị × domination × 4 | — | Critical | Partial | API | @CriticalPath |
| SD7_PAY_TC_007 | PAY | Nhiều ways win cùng lúc | — | 1. Gặp ván có ≥ 2 symbol thắng | 1. `totalWin` = tổng các `wayWins.win` (+ Scatter) | — | High | Yes | API | @Regression |
| SD7_PAY_TC_008 | PAY | 2 symbol không trả | — | 1. Gặp ván symbol chỉ trên cuộn 1–2 | 1. Không trả (Paytable chỉ có mức 3/4/5) | — | Medium | Yes | API | @Negative |
| SD7_PAY_TC_009 | PAY | Thắng theo bet đã đặt | Bet 6.00 | 1. Quay tới khi thắng | 1. Win tỷ lệ với domination 0.2 (gấp 10 lần ở bet 0.60) | — | High | Partial | API | @Regression |
| SD7_PAY_TC_010 | PAY | Max bet không tràn khung | Bet 6,000.00 | 1. Thắng lớn | 1. Total Win / balance hiển thị đủ số, không tràn khung | — | Medium | Partial | Visual | @Boundary |
| SD7_PAY_TC_011 | PAY | Làm tròn ở min bet | Bet 0.60 | 1. Thắng "9" ×3 (5 credit) | 1. Win = 0.10 (không làm tròn sai) | — | Medium | Partial | API | @Boundary |

## 5. WILD — Wild & Rồng Vàng

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_WILD_TC_001 | WILD | Wild thay symbol thường | — | 1. Gặp ván có Wild (ID 1) tham gia ways win | 1. Win tính như symbol được thay; `wildWin` chứa vị trí Wild | Ticket 14999463 | Critical | Yes | API | @CriticalPath |
| SD7_WILD_TC_002 | WILD | Wild không thay Scatter | — | 1. Gặp ván 2 Scatter + Wild ở cuộn kế | 1. Không tính thành 3 Scatter, không kích hoạt Feature | — | High | Partial | API | @Negative |
| SD7_WILD_TC_003 | WILD | Wild chỉ trên cuộn 2–4 | — | 1. Thống kê vị trí Wild trên N ván | 1. Wild không xuất hiện ở cuộn 1 và 5 (theo Rules) | N ≥ 150 | Medium | Yes | API | @Regression |
| SD7_WILD_TC_004 | WILD | Hệ số nhân của Wild ở base game | — | 1. Gặp ván Wild tham gia ways win | 1. Wild có hệ số nhân ở base game (PO, Q7): win = giá trị × domination × ways × `multiplier`, khớp `wayWins.win` và `featureResults.multiplierList`<br>2. Ghi nhận các giá trị `multiplier` gặp được | Ticket 14999463: Cá ×3, `multiplier:3` → 1.80 | High | Yes | API | @CriticalPath |
| SD7_WILD_TC_008 | WILD | Wild không có giá trị trả riêng | — | 1. Thống kê `wayWins` trên N ván | 1. Không có way win nào có `symbol:1` (Wild chỉ thay symbol khác) (PO, Q3) | N ≥ 150 | Medium | Yes | API | @Regression |
| SD7_WILD_TC_005 | WILD | Rồng Vàng nhân win trong Free Games | Đang Free Games | 1. Gặp ván Rồng Vàng tham gia ways win | 1. Win = win gốc × hệ số thuộc bộ đã chọn (vd bộ 6 ván: 15/30/40) | — | Critical | Partial | API | @CriticalPath |
| SD7_WILD_TC_006 | WILD | Hệ số Rồng Vàng nằm trong bộ đã chọn | Đã chọn rồng X | 1. Ghi `multiplier` của mọi ván Free Games | 1. Mọi hệ số ∈ bộ của rồng X | Bảng ở Requirements 4.2 | Critical | Partial | API | @CriticalPath |
| SD7_WILD_TC_007 | WILD | Win không có Rồng Vàng không bị nhân | Đang Free Games | 1. Gặp ván thắng không có Rồng Vàng tham gia | 1. Multiplier = 1 | — | High | Partial | API | @Regression |

## 6. SCAT — Scatter

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_SCAT_TC_001 | SCAT | 3 Scatter từ cuộn 1 | — | 1. Gặp ván Scatter trên cuộn 1, 2, 3 | 1. Trả 2 × total bet (bet 0.60 → 1.20)<br>2. Kích hoạt Feature (màn chọn rồng) | — | Critical | Partial | API | @CriticalPath |
| SD7_SCAT_TC_002 | SCAT | 4 Scatter | — | 1. Gặp ván Scatter trên cuộn 1–4 | 1. Trả 5 × total bet (3.00) + kích hoạt Feature | — | High | Partial | API | @Regression |
| SD7_SCAT_TC_003 | SCAT | 5 Scatter | — | 1. Gặp ván Scatter trên cả 5 cuộn | 1. Trả 20 × total bet (12.00) + kích hoạt Feature | — | High | Partial | API | @Regression |
| SD7_SCAT_TC_004 | SCAT | Scatter không liền từ cuộn 1 | — | 1. Gặp ván Scatter trên cuộn 2, 3, 4 (không có ở cuộn 1) | 1. Không trả Scatter, không kích hoạt Feature | — | Critical | Yes | API | @Negative |
| SD7_SCAT_TC_005 | SCAT | Scatter đứt quãng | — | 1. Gặp ván Scatter cuộn 1, 2, 4 | 1. Không kích hoạt (chỉ 2 cuộn liền) | — | High | Yes | API | @Negative |
| SD7_SCAT_TC_006 | SCAT | Scatter trả theo total bet, không theo ways | — | 1. Gặp ván 2 Scatter trên cuộn 1 và 1 Scatter mỗi cuộn 2, 3 | 1. Vẫn trả 2 × total bet (không nhân số ô) | — | Medium | Partial | API | @Clarify |
| SD7_SCAT_TC_007 | SCAT | Scatter xuất hiện trên cả 5 cuộn | — | 1. Thống kê vị trí Scatter (ID 13) trên N ván | 1. Scatter có xuất hiện ở mỗi cuộn 1–5 (PO, Q8) | N ≥ 150 | Medium | Yes | API | @Regression |

## 7. FG — Feature Games (Free Games)

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_FG_TC_001 | FG | Hiện màn chọn rồng | Ván có 3+ Scatter từ cuộn 1 | 1. Chờ animation Scatter | 1. Hiện màn chọn với 7 rồng đúng thứ tự: 25 / 20 / 15 / Mystery / 13 / 10 / 6 Free Games | — | Critical | Partial | UI | @CriticalPath |
| SD7_FG_TC_002 | FG | Chọn rồng 25 ván (Bạc) | Màn chọn rồng | 1. Chạm rồng 25 | 1. Gửi `999` với `fgOptnNo:0`<br>2. Response `featureFreeSpin:"25"`, `featureMultiply` = [2,3,5] (thứ tự bất kỳ)<br>3. Vào Free Games, hiện số ván còn lại 25 | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_003 | FG | Chọn rồng 20 ván (Đỏ) | Màn chọn rồng | 1. Chạm rồng 20 | 1. `fgOptnNo:1`, 20 ván, hệ số {3,5,8} | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_004 | FG | Chọn rồng 15 ván (Đen) | Màn chọn rồng | 1. Chạm rồng 15 | 1. `fgOptnNo:2`, 15 ván, hệ số {5,8,10} | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_005 | FG | Chọn Mystery (Tím) | Màn chọn rồng | 1. Chạm rồng Mystery | 1. `fgOptnNo:3`<br>2. Animation quay Mystery rồi hiện số ván và bộ hệ số<br>3. Số ván/bộ hệ số là 1 trong 6 bộ còn lại, khớp `featureFreeSpin`/`featureMultiply` | Lặp ≥ 3 lần | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_006 | FG | Chọn rồng 13 ván (Xanh dương) | Màn chọn rồng | 1. Chạm rồng 13 | 1. `fgOptnNo:4`, 13 ván, hệ số {8,10,15} | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_007 | FG | Chọn rồng 10 ván (Vàng) | Màn chọn rồng | 1. Chạm rồng 10 | 1. `fgOptnNo:5`, 10 ván, hệ số {10,15,30} | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_008 | FG | Chọn rồng 6 ván (Xanh lá) | Màn chọn rồng | 1. Chạm rồng 6 | 1. `fgOptnNo:6`, 6 ván, hệ số {15,30,40} | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_009 | FG | Chạm ngoài 7 rồng | Màn chọn rồng | 1. Chạm vùng trống | 1. Không chọn gì, không gửi `999` | — | Medium | Partial | UI | @Negative |
| SD7_FG_TC_010 | FG | Chạm nhanh 2 rồng | Màn chọn rồng | 1. Chạm 2 rồng liên tiếp rất nhanh | 1. Chỉ 1 request `999`; chỉ rồng đầu được chọn | — | High | Partial | API | @Negative |
| SD7_FG_TC_011 | FG | Màn chọn không tự chọn | Màn chọn rồng | 1. Không chạm, chờ 2 phút | 1. Màn chọn vẫn chờ, không tự gửi `999`; người chơi bắt buộc phải chọn (PO, Q6) | — | Medium | Partial | UI | @Regression |
| SD7_FG_TC_012 | FG | Free Games không trừ tiền | Đang Free Games | 1. Ghi balance mỗi ván | 1. Request `4111` có `freeSpin:1`; balance không giảm theo bet, chỉ cộng tiền thắng | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_013 | FG | Total bet giữ nguyên | Kích hoạt ở bet X | 1. Xem `totalBet` các ván Free Games | 1. `totalBet` = X; không đổi được bet | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_014 | FG | Cuộn 2–4 dài thêm 1 ô (576 ways) | Đang Free Games | 1. Quan sát lưới<br>2. Xem `symbol[0..4]` | 1. Cuộn 2, 3, 4 có 4 ô; cuộn 1, 5 có 3 ô<br>2. `symbol[1..3]` khác 0, `symbol[0]` và `symbol[4]` = 0 | — | Critical | Partial | Visual | @CriticalPath |
| SD7_FG_TC_015 | FG | Đếm số ván còn lại | Đang Free Games | 1. Quan sát bộ đếm sau mỗi ván | 1. Giảm 1 mỗi ván, khớp `fgRemainGame`/`freeGame.spins` | — | High | Partial | UI | @Regression |
| SD7_FG_TC_016 | FG | Cộng dồn tiền thắng Free Games | Đang Free Games | 1. Theo dõi ô tiền thắng tích lũy | 1. Bằng tổng `totalWin` các ván Free Games | — | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_017 | FG | Popup Total Win khi kết thúc | Ván Free Games cuối | 1. Chờ kết thúc | 1. Popup Total Win đúng tổng tiền Free Games (+ Scatter kích hoạt nếu tính chung — xác nhận)<br>2. Đóng popup → về base game, nhạc nền thường | — | High | Partial | UI | @Regression |
| SD7_FG_TC_018 | FG | Kích hoạt lại trong Free Games | Đang Free Games | 1. Gặp ván 3+ Scatter từ cuộn 1 | 1. Feature vẫn kích hoạt, hiện lại màn chọn rồng bình thường (PO, Q5)<br>2. Chọn rồng → gửi `999`; số ván được cộng vào bộ đếm, khớp `fgRemainGame`/`freeGame.spins`<br>3. Ghi nhận số ván cộng thêm và bộ hệ số sau khi chọn lại | — | High | Partial | API | @CriticalPath |
| SD7_FG_TC_019 | FG | Scatter trả tiền trong Free Games | Đang Free Games | 1. Gặp ván 3+ Scatter | 1. Scatter trả 2/5/20 × total bet của ván kích hoạt | — | High | Partial | API | @Regression |
| SD7_FG_TC_020 | FG | Reload khi đang ở màn chọn rồng | Màn chọn rồng | 1. Reload trang | 1. Vào lại vẫn ở trạng thái chọn rồng (hoặc popup resume); không mất Feature | — | High | Partial | UI | @Recovery |
| SD7_FG_TC_021 | FG | Reload giữa Free Games | Đang ván 3/10 | 1. Reload<br>2. Bấm Start ở popup | 1. `4110.freeSpinUncompleted` > 0; popup "Please continue with the remaining Free Spins." + Start<br>2. Tiếp tục đúng số ván còn lại, giữ tiền thắng tích lũy | — | Critical | Partial | UI | @Recovery |
| SD7_FG_TC_022 | FG | Mất mạng giữa Free Games | Đang Free Games | 1. Ngắt mạng → Connection Error → reload | 1. Như FG_TC_021; không mất ván, không trừ tiền | — | High | Partial | UI | @Recovery |
| SD7_FG_TC_023 | FG | Giao diện Free Games | Đang Free Games | 1. Quan sát | 1. Nền/nhạc Free Games, hiện số ván còn lại, tiền thắng tích lũy, hệ số đã chọn; nút −/+, Auto, Menu bị khóa | — | Medium | Partial | Visual | @UI |
| SD7_FG_TC_024 | FG | Đủ 7 lựa chọn trong một đợt test | — | 1. Kích hoạt Feature ≥ 7 lần, mỗi lần chọn một rồng khác nhau | 1. Cả 7 lựa chọn chạy hết Free Games không lỗi; số ván/hệ số khớp bảng | 7 lần kích hoạt | Critical | Partial | API | @CriticalPath |
| SD7_FG_TC_025 | FG | Kích hoạt lại nhiều lần | Đang Free Games | 1. Gặp ≥ 2 lần 3+ Scatter trong cùng một đợt Free Games | 1. Lần nào cũng hiện màn chọn rồng, không giới hạn số lần (PO, Q5)<br>2. Bộ đếm và tiền thắng tích lũy đúng đến hết | — | Medium | Partial | API | @Regression |

## 8. AUTO — Auto spin

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_AUTO_TC_001 | AUTO | Mở panel Auto | Rảnh | 1. Bấm Auto ▶ | 1. Panel "Number of Auto Spins": 5, 10, 25, 50, 100, ∞, ✕ | — | High | Yes | UI | @Smoke |
| SD7_AUTO_TC_002 | AUTO | Đóng panel bằng ✕ | Panel mở | 1. Bấm ✕ | 1. Panel đóng, không gửi `4111` | — | Medium | Yes | UI | @Regression |
| SD7_AUTO_TC_003 | AUTO | Auto 5 | Rảnh | 1. Chọn 5 | 1. Đúng 5 request `4111` rồi dừng; bộ đếm giảm 5 → 0 | — | Critical | Yes | API | @CriticalPath |
| SD7_AUTO_TC_004 | AUTO | Auto 10 | Turbo on | 1. Chọn 10 | 1. Đúng 10 ván rồi dừng | — | High | Yes | API | @Regression |
| SD7_AUTO_TC_005 | AUTO | Auto 25 | Turbo on | 1. Chọn 25 | 1. Đúng 25 ván rồi dừng | — | Medium | Yes | API | @Regression |
| SD7_AUTO_TC_006 | AUTO | Auto 50 | Turbo on | 1. Chọn 50 | 1. Đúng 50 ván rồi dừng | — | Medium | Yes | API | @Regression |
| SD7_AUTO_TC_007 | AUTO | Auto 100 | Turbo on | 1. Chọn 100 | 1. Đúng 100 ván rồi dừng | — | Medium | Yes | API | @Regression |
| SD7_AUTO_TC_008 | AUTO | Auto ∞ và Stop | Rảnh | 1. Chọn ∞<br>2. Sau vài ván bấm Stop | 1. Quay liên tục<br>2. Dừng sau ván đang quay, không gửi thêm request | — | High | Yes | API | @Regression |
| SD7_AUTO_TC_009 | AUTO | −/+ và Menu bị khóa khi Auto | Đang Auto | 1. Bấm −, +, Menu | 1. Không đổi bet, không mở Menu | — | High | Yes | UI | @Regression |
| SD7_AUTO_TC_010 | AUTO | Kích hoạt Feature khi đang Auto | Auto ∞ | 1. Quay tới khi có 3+ Scatter | 1. Auto dừng ở màn chọn rồng, chờ người chơi chọn, không tự chọn (PO, Q6)<br>2. Ghi nhận Auto có chạy tiếp số ván còn lại sau Free Games không | — | High | Partial | UI | @Regression |
| SD7_AUTO_TC_011 | AUTO | Popup Total Win Free Games khi Auto | Auto, đang Free Games | 1. Chờ kết thúc Free Games | 1. Popup Total Win tự đóng sau ~3 s | — | Medium | Partial | UI | @Regression |
| SD7_AUTO_TC_012 | AUTO | Không đủ tiền khi Auto | Balance thấp | 1. Chọn Auto | 1. Popup "Insufficient Balance!", không bắt đầu | Tài khoản riêng | Medium | No | N/A | @Negative |
| SD7_AUTO_TC_013 | AUTO | Popup gợi ý fast autospin | Turbo off | 1. Chọn Auto | 1. Nếu hiện "Would you like to turn on fast autospin?" → Yes bật Turbo, No giữ tốc độ thường | — | Low | Yes | UI | @Clarify |

## 9. TURBO

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_TURBO_TC_001 | TURBO | Bật/tắt Turbo | Rảnh | 1. Bấm ⚡ 2 lần | 1. Lần 1 icon sáng vàng (on); lần 2 về trắng (off) | — | Medium | Yes | UI | @Regression |
| SD7_TURBO_TC_002 | TURBO | Turbo rút ngắn thời gian quay | — | 1. Đo thời gian từ bấm Spin tới khi rảnh, Turbo off và on | 1. Turbo on nhanh hơn rõ rệt | 10 ván mỗi chế độ | Low | Yes | UI | @Performance |
| SD7_TURBO_TC_003 | TURBO | Turbo không đổi kết quả | — | 1. Quay khi Turbo on | 1. Request giống Turbo off (không có cờ ảnh hưởng kết quả); trả thưởng đúng oracle | — | High | Yes | API | @Regression |

## 10. MENU

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_MENU_TC_001 | MENU | Mở Menu | Rảnh | 1. Bấm ☰ | 1. "Select Your Option": Sound, Rules, History, Paytable, ✕ | — | High | Yes | UI | @Smoke |
| SD7_MENU_TC_002 | MENU | Đóng Menu bằng ✕ | Menu mở | 1. Bấm ✕<br>2. Bấm Spin | 1. Menu đóng<br>2. Quay được bình thường | — | Medium | Yes | UI | @Regression |
| SD7_MENU_TC_003 | MENU | Sound tắt tiếng | Sound on | 1. Menu > Sound | 1. Âm thanh tắt (`Howler.volume()` = 0); icon đổi trạng thái | — | Medium | Yes | UI | @Regression |
| SD7_MENU_TC_004 | MENU | Sound bật lại | Sound off | 1. Menu > Sound | 1. Âm thanh bật lại | — | Medium | Yes | UI | @Regression |
| SD7_MENU_TC_005 | MENU | Giữ trạng thái tắt tiếng sau reload | Sound off | 1. Reload | 1. Vẫn tắt tiếng (dự kiến fail do `SKIP_SOUND_COOKIE_SAVE` — D3) | — | Medium | Yes | UI | @Regression |
| SD7_MENU_TC_006 | MENU | Không có Exit khi URL thường | URL không tham số | 1. Mở Menu | 1. Không có nút Exit | — | Low | Yes | UI | @Regression |
| SD7_MENU_TC_007 | MENU | Exit với `returnURL` — Cancel | URL `?returnURL=https://example.com` | 1. Menu > Exit<br>2. Bấm Cancel | 1. Popup "Quit Game / Are you sure you want to quit?" (Cancel / Quit)<br>2. Đóng popup, ở lại game | — | Medium | Yes | UI | @Regression |
| SD7_MENU_TC_008 | MENU | Exit với `returnURL` — Quit | Như trên | 1. Menu > Exit > Quit | 1. Chuyển tới `https://example.com` | — | Medium | Yes | UI | @Regression |
| SD7_MENU_TC_009 | MENU | Exit với `exitButton=enable` | URL `?exitButton=enable` | 1. Menu > Exit > Quit | 1. Có nút Exit; Quit đóng cửa sổ / về trang trước | — | Low | Yes | UI | @Regression |
| SD7_MENU_TC_010 | MENU | Rules có dòng EXIT GAME khi Menu có Exit | URL `?returnURL=…` | 1. Menu > Rules | 1. Mục GAME OPTION có "EXIT GAME – click to exit the game" | — | Low | Yes | UI | @Regression |
| SD7_MENU_TC_011 | MENU | Menu bị khóa khi đang quay | Đang quay | 1. Bấm ☰ | 1. Menu không mở hoặc mở sau khi quay xong | — | Low | Yes | UI | @Regression |

## 11. PT — Paytable

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_PT_TC_001 | PT | Mở / đóng Paytable | Menu mở | 1. Bấm Paytable<br>2. Bấm ✕ | 1. Overlay "Paytable" cuộn được<br>2. Đóng, quay lại game | — | High | Yes | UI | @Smoke |
| SD7_PT_TC_002 | PT | Giá trị symbol theo bet 0.60 | Bet 0.60 | 1. Đọc Symbol Payout Values | 1. Scatter 12.00/3.00/1.20; Phượng hoàng 20/2/1; Sư tử 16/2/0.70; Cá 16/2/0.60; Rùa 6/1/0.40; Lì xì 6/0.70/0.30; A 4/0.60/0.20; K 4/0.40/0.20; Q 2/0.30/0.20; J 2/0.30/0.20; "10" 2/0.30/0.10; "9" 2/0.20/0.10 | `config.json` × 0.02 | Critical | Yes | UI | @CriticalPath |
| SD7_PT_TC_003 | PT | Giá trị đổi theo bet | Bet 6.00 | 1. Mở Paytable | 1. Mọi giá trị gấp 10 lần ở bet 0.60 (Phượng hoàng 5 = 200.00, Scatter 5 = 120.00) | — | High | Yes | UI | @Regression |
| SD7_PT_TC_004 | PT | Giá trị ở max bet không tràn | Bet 6,000.00 | 1. Mở Paytable | 1. Phượng hoàng 5 = 200,000.00, Scatter 5 = 120,000.00; hiển thị đủ, không tràn | — | Medium | Yes | Visual | @Boundary |
| SD7_PT_TC_005 | PT | Mục Feature Games | — | 1. Cuộn tới Feature Games | 1. Có 7 thẻ rồng: 25 (2,3,5), 20 (3,5,8), 15 (5,8,10), Mystery, 13 (8,10,15), 10 (10,15,30), 6 (15,30,40) | — | High | Yes | UI | @Regression |
| SD7_PT_TC_006 | PT | Mục Base & Feature Reels | — | 1. Cuộn tới mục này | 1. Sơ đồ base 5×3, feature cuộn 2–4 có 4 ô; "REELS 2,3 & 4 ARE GOLD" | — | Low | Yes | UI | @Regression |
| SD7_PT_TC_007 | PT | Mục 243 / 576 Ways | — | 1. Cuộn tới cuối | 1. Có sơ đồ 3/4/5 OF KIND và NO WIN cho cả 243 và 576 ways (không kiểm tra "2 OF KIND" — PO, Q4) | — | Low | Yes | UI | @Regression |
| SD7_PT_TC_008 | PT | Nội dung text Paytable | — | 1. Đọc toàn bộ text | 1. Không lỗi chính tả/ngữ pháp (không kiểm tra câu "bought game" — PO, Q9)<br>**⚠ Note: FAIL** — "Payout calculation will based" → will be based; "ALL WINS BEGINS" → BEGIN; "symbol combination… Ways win are" → combinations / Ways wins. QC check lại và log bug khi test (PO, Q10) | — | Low | Yes | UI | @Content |
| SD7_PT_TC_009 | PT | Wild có giá trị trả? | — | 1. Tìm giá trị Wild | 1. Paytable không in giá trị cho Wild — đúng, Wild không có giá trị (PO, Q3) | — | Medium | Yes | UI | @Regression |

## 12. RULES — Game Rules

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_RULES_TC_001 | RULES | Mở / đóng Rules | Menu mở | 1. Bấm Rules<br>2. Bấm ✕ | 1. Overlay "GAME RULES" cuộn được<br>2. Đóng, về game | — | High | Yes | UI | @Smoke |
| SD7_RULES_TC_002 | RULES | Đủ các mục | — | 1. Cuộn hết Rules | 1. Có: 243/576 Ways, HOW TO PLAY, AUTO SPIN FEATURE, GAME OPTION, RULES, WILD SYMBOL, SCATTER SYMBOL, OTHERS | — | Medium | Yes | UI | @Regression |
| SD7_RULES_TC_003 | RULES | Auto spin trong Rules khớp game | — | 1. Đọc AUTO SPIN FEATURE | 1. Các lựa chọn 5/10/25/50/100/∞ khớp panel Auto thật | — | Low | Yes | UI | @Regression |
| SD7_RULES_TC_004 | RULES | Rules mô tả Feature Games đầy đủ | — | 1. Tìm mô tả 7 lựa chọn, Scatter pay, retrigger | 1. **N/A — Out of scope**: Rules theo game master, không update (PO, Q11). Feature Games kiểm tra qua Paytable (SD7_PT) | — | Low | No | N/A | @OutOfScope |
| SD7_RULES_TC_005 | RULES | Nội dung SCATTER SYMBOL đúng | — | 1. Đọc mục SCATTER | 1. Mô tả đúng Scatter, xuất hiện trên tất cả các cuộn (PO, Q8)<br>**⚠ Note: FAIL** — mục SCATTER SYMBOL có hình 7 rồng + "Appears on reels 2, 3 and 4 only", trái với Scatter xuất hiện ở cả 5 cuộn. QC check lại và log bug khi test (PO, Q8) | — | Low | Yes | UI | @Content |
| SD7_RULES_TC_006 | RULES | Ngữ pháp | — | 1. Đọc toàn bộ text | 1. Không lỗi ngữ pháp<br>**⚠ Note: FAIL** — "the auto spin option is disable with fast spin option" → disabled. QC check lại và log bug khi test (PO, Q10) | — | Low | Yes | UI | @Content |
| SD7_RULES_TC_007 | RULES | Icon trong Rules khớp UI | — | 1. So icon −, +, Spin, Auto, Turbo, Stop, Menu | 1. Giống nút trong game<br>**⚠ Note: FAIL** — nút Spin trong Rules là mũi tên cam, nút −/+ khác kiểu; nút Spin thật là vòng xoay vàng. QC check lại và log bug khi test (PO, Q12) | — | Low | Partial | Visual | @Content |

## 13. HIST — Bet History

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_HIST_TC_001 | HIST | Mở Bet History | Menu mở | 1. Bấm History | 1. Overlay "Bet History", Date = hôm nay (GMT+8), cột Bet Time / Ticket No. / Bet Amount / Profit | — | High | Yes | UI | @Smoke |
| SD7_HIST_TC_002 | HIST | Ván vừa quay có trong History | Đã quay 2 ván | 1. Mở History | 1. Có 2 dòng đúng ticket, bet, profit (hiện đang trống — D1) | Ticket 14999566, 14999567 | Critical | Yes | UI | @CriticalPath |
| SD7_HIST_TC_003 | HIST | Request History thành công | — | 1. Mở History, xem Network/Console | 1. Request `betHistoryDetail.action` trả 200, không lỗi CORS, URL không có `//` | — | High | Yes | API | @Regression |
| SD7_HIST_TC_004 | HIST | Chọn ngày khác | — | 1. Bấm lịch, chọn hôm qua | 1. Danh sách theo ngày đã chọn (hoặc trống) | — | Medium | Yes | UI | @Regression |
| SD7_HIST_TC_005 | HIST | Chi tiết ticket | Có dòng History | 1. Bấm 1 dòng | 1. Hiện chi tiết: bàn cờ, ways win, tiền thắng | — | Medium | Partial | UI | @Regression |
| SD7_HIST_TC_006 | HIST | Ván Free Games trong History | Đã chơi Free Games | 1. Mở chi tiết ticket kích hoạt | 1. Có phần Free game với tiền thắng từng ván | — | Medium | Partial | UI | @Regression |
| SD7_HIST_TC_007 | HIST | Phân trang | > 1 trang dữ liệu | 1. Cuộn/chuyển trang | 1. `pageNo` tăng, không trùng dòng | — | Low | Partial | UI | @Regression |
| SD7_HIST_TC_008 | HIST | Đóng History | History mở | 1. Bấm ✕ | 1. Về Menu / game | — | Low | Yes | UI | @Regression |

## 14. NET — Mạng & phiên

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_NET_TC_001 | NET | Mất kết nối khi rảnh | Đang ở game | 1. Đóng WebSocket (mock) / ngắt mạng | 1. Popup "Connection Error!", bấm để reload; vào lại quay được | — | High | Yes | UI | @Recovery |
| SD7_NET_TC_002 | NET | Mất kết nối ngay sau khi bấm Spin | — | 1. Bấm Spin, ngắt trước khi có response<br>2. Reload | 1. Không tự gửi lại bet; balance khớp server | — | Critical | Yes | API | @Recovery |
| SD7_NET_TC_003 | NET | Heartbeat | Ở game ≥ 2 phút | 1. Theo dõi lệnh `6` | 1. Gửi mỗi ~30 s, response `code:0`, `timeZone:"+0800"` | — | Medium | Yes | API | @Regression |
| SD7_NET_TC_004 | NET | Mạng chậm, bấm Spin liên tục | Response chậm 6 s (mock) | 1. Bấm Spin nhiều lần khi đang chờ | 1. Không có 2 request `4111` chờ cùng lúc | — | High | Yes | API | @Negative |
| SD7_NET_TC_005 | NET | Mất kết nối khi chọn rồng | Màn chọn rồng | 1. Ngắt mạng ngay sau khi chạm rồng<br>2. Reload | 1. Feature không mất; vào lại tiếp tục đúng lựa chọn | — | High | Partial | UI | @Recovery |
| SD7_NET_TC_006 | NET | Session hết hạn khi đang chơi | — | 1. Server trả code 7 cho `4111` | 1. Popup "Session Expired!", reload | — | Medium | Partial | UI | @Negative |

## 15. DEV — Thiết bị & hiển thị

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_DEV_TC_001 | DEV | Mobile portrait | iPhone 13 | 1. Chơi bình thường | 1. Bố cục đúng như Requirements 1.1 | 390×844 | High | Yes | Visual | @Smoke |
| SD7_DEV_TC_002 | DEV | Xoay ngang | Mobile | 1. Xoay landscape | 1. Hiện thông báo "Please switch back to portrait mode to continue the game" | — | Medium | Yes | UI | @Regression |
| SD7_DEV_TC_003 | DEV | Desktop | 1920×1080 | 1. Mở game | 1. Canvas canh giữa, không méo; chơi được bằng chuột và Space | — | Medium | Yes | Visual | @Desktop |
| SD7_DEV_TC_004 | DEV | Màn hình nhỏ | 360×640 | 1. Mở game | 1. Không mất nút, không chồng chữ | — | Low | Yes | Visual | @Regression |
| SD7_DEV_TC_005 | DEV | Chuyển tab rồi quay lại | Đang quay | 1. Chuyển tab 30 s rồi quay lại | 1. Game tiếp tục đúng trạng thái, balance đúng | — | Low | Partial | UI | @Regression |
| SD7_DEV_TC_006 | DEV | Không lỗi console | — | 1. Chơi 20 ván, mở mọi popup | 1. Không lỗi console mới ngoài lỗi đã biết (ERR_NAME_NOT_RESOLVED khi tải, CORS History) | — | Low | Yes | API | @Regression |

## 16. SEC — Bảo mật

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_SEC_TC_001 | SEC | Sửa `totalBet` trong request | Proxy sửa frame | 1. Gửi `4111` với `totalBet` không có trong danh sách | 1. Server từ chối (RES_1110803 / 11108), không trừ tiền | totalBet=0.61 | Critical | Yes | API | @Security |
| SD7_SEC_TC_002 | SEC | Gửi `freeSpin:1` khi không có Free Games | — | 1. Sửa request `4111` thành `freeSpin:1` | 1. Server từ chối hoặc tính như ván thường (vẫn trừ tiền) | — | Critical | Yes | API | @Security |
| SD7_SEC_TC_003 | SEC | Gửi `999` khi không có Feature | — | 1. Gửi `999` với `fgOptnNo:6` ngoài màn chọn | 1. Server từ chối, không tạo Free Games | — | Critical | Yes | API | @Security |
| SD7_SEC_TC_004 | SEC | `fgOptnNo` ngoài phạm vi | Màn chọn rồng | 1. Gửi `999` với `fgOptnNo:7` / `-1` | 1. Server từ chối (Invalid Parameters), không lỗi game | — | High | Partial | API | @Security |
| SD7_SEC_TC_005 | SEC | Debug code chèn free spin | — | 1. Rà bundle | 1. Không còn đoạn `freeGame.spins=6` debug (D2) | — | Low | Yes | API | @Security |
| SD7_SEC_TC_006 | SEC | Token/session trong URL History | — | 1. Xem request History | 1. Ghi nhận `sid`, `token` nằm trên query string — đề xuất chuyển sang header | — | Low | Yes | API | @Security |

## 17. L10N — Nội dung & định dạng

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| SD7_L10N_TC_001 | L10N | Định dạng tiền | — | 1. Xem balance, bet, win | 1. Có `PTS`, dấu `,` phân cách nghìn, 2 số thập phân | 500,000,000.00 | Medium | Yes | UI | @Regression |
| SD7_L10N_TC_002 | L10N | Ngôn ngữ en_US | — | 1. Xem `4110` request và các text | 1. `language:"en_US"`; không có key thô kiểu `SD_HELP_…` trên UI | — | Medium | Yes | UI | @Regression |
| SD7_L10N_TC_003 | L10N | Thông báo lỗi có text | — | 1. Gây lỗi (insufficient balance, mất mạng) | 1. Hiện text trong `Language/en_US.json`, không hiện "RES_xxxx" | — | Medium | Partial | UI | @Regression |
| SD7_L10N_TC_004 | L10N | Tên game | — | 1. Xem title tab và nhãn | 1. "7 Dragons" thống nhất | — | Low | Yes | UI | @Regression |
| SD7_L10N_TC_005 | L10N | Giờ GMT+8 | — | 1. So giờ footer với giờ thật | 1. Đúng GMT+8 | — | Low | Yes | UI | @Regression |

---

## 18. Traceability (tóm tắt)

| Yêu cầu (Requirements) | TC |
|---|---|
| 1.1 Bố cục, splash | SD7_LOAD_TC_001–006, SD7_DEV_TC_001–004 |
| 2. Đặt cược 15 mức, domination × 30 | SD7_BET_TC_001–010 |
| 3.1–3.2 Paytable, ways | SD7_PAY_TC_001–011, SD7_PT_TC_002–004 |
| 3.3 Big/Mega Win | SD7_SPIN_TC_010–011 |
| Wild / Rồng Vàng | SD7_WILD_TC_001–008 |
| 4.1 Kích hoạt bằng Scatter | SD7_SCAT_TC_001–007 |
| 4.2 Chọn 7 rồng | SD7_FG_TC_001–011, SD7_FG_TC_024 |
| 4.3 Trong Free Games, retrigger | SD7_FG_TC_012–019, SD7_FG_TC_023, SD7_FG_TC_025 |
| 4.4 Resume | SD7_FG_TC_020–022, SD7_NET_TC_005 |
| 5. Auto & Turbo | SD7_AUTO_TC_001–013, SD7_TURBO_TC_001–003 |
| 6. Menu, Rules, Paytable, History | SD7_MENU, SD7_RULES, SD7_PT, SD7_HIST |
| 7. Mạng & phiên | SD7_NET_TC_001–006 |
| 8. Trả lời PO Q1–Q12 / phát hiện D1–D3 | Cột "Xử lý trong TC" ở Requirements mục 8; SD7_HIST_TC_002–003, SD7_SEC_TC_005, SD7_MENU_TC_005 |

## 19. Tổng hợp

| Nhóm | Số TC | Automatable Yes | Partial | No |
|---|---|---|---|---|
| LOAD | 10 | 8 | 1 | 1 |
| BET | 10 | 8 | 1 | 1 |
| SPIN | 12 | 8 | 4 | 0 |
| PAY | 11 | 5 | 6 | 0 |
| WILD | 8 | 4 | 4 | 0 |
| SCAT | 7 | 3 | 4 | 0 |
| FG | 25 | 0 | 25 | 0 |
| AUTO | 13 | 10 | 2 | 1 |
| TURBO | 3 | 3 | 0 | 0 |
| MENU | 11 | 11 | 0 | 0 |
| PT | 9 | 9 | 0 | 0 |
| RULES | 7 | 5 | 1 | 1 |
| HIST | 8 | 5 | 3 | 0 |
| NET | 6 | 4 | 2 | 0 |
| DEV | 6 | 5 | 1 | 0 |
| SEC | 6 | 5 | 1 | 0 |
| L10N | 5 | 4 | 1 | 0 |
| **Tổng** | **157** | **97** | **56** | **4** |

> FG để `Partial` vì cần Feature được kích hoạt: trên server thật phải quay tới khi ra 3+ Scatter (trong ~160 ván phân tích chưa ra lần nào), hoặc nhờ Dev ép kết quả trên QA, hoặc dùng mock server (giả lập `4111`/`999`). Đề xuất: chạy FG bằng **mock** để chắc chắn đủ 7 lựa chọn, và thêm một lượt **live** quay dài để kiểm chứng ít nhất 1 lần kích hoạt thật.
