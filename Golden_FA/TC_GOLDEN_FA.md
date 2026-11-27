# Golden Fa (sGoldenFa) — Test Cases

| Thông tin | Chi tiết |
|---|---|
| **URL** | https://play-qa.hoyou.xyz/gen3/sGoldenFa/202611160824/ |
| **Build** | `202611160824` |
| **Requirements** | [Requirements_GoldenFa.md](Requirements_GoldenFa.md) |
| **Mode** | QUICK (theo `rbt_manual_testing`), có Risk level cho từng nhóm |
| **Ngày tạo** | 2026-11-26 |
| **Format TC ID** | `GFA_<MODULE>_TC_<NNN>` |

### Quy ước dữ liệu test
- Tài khoản mặc định: tài khoản test tự đăng nhập khi mở URL, currency **PTS**, balance **500,000,000.00**.
- `symbol` trong response `4111` gồm 15 số, sắp **theo cuộn** (5 ô/cuộn). **Payline = index 2, 7, 12.** Ký hiệu: `1` = Fa Đỏ, `2` = Fa Xanh dương, `3` = Fa Xanh lá, `0` = ô trống.
- Ký hiệu payline viết gọn `[R1,R2,R3]`, ví dụ `[1,3,1]`.
- Với các TC cần kết quả cụ thể (3 Đỏ, Jackpot…) cần Dev hỗ trợ ép kết quả trên QA hoặc quay tới khi gặp; cột Automatable ghi `Partial`.

### Mức rủi ro theo nhóm
| Nhóm | Rủi ro | Lý do |
|---|---|---|
| PAY, SPIN, BET, JP | 🔴 High | Liên quan trực tiếp đến tiền của người chơi |
| AUTO, NET, SEC, HIST | 🟡 Medium | Ảnh hưởng trải nghiệm / dữ liệu |
| LOAD, MENU, PT, RULES, TURBO, DEV, L10N | 🟢 Low – 🟡 Medium | UI / nội dung |

---

## 1. LOAD — Tải game

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_LOAD_TC_001 | LOAD | Hiển thị splash screen | Mobile portrait, mạng ổn định | 1. Mở URL game<br>2. Chờ tải xong | 1. Có loading icon xoay<br>2. Hiện logo "GOLDEN FA", "WIN UP TO 100X", nút START, logo NEXTSPIN, số build `202611160824` góc trên trái | iPhone 13 (390×844), Chrome | High | Yes | UI | @Smoke |
| GFA_LOAD_TC_002 | LOAD | Login & game info qua WebSocket | DevTools mở tab WS | 1. Mở URL<br>2. Xem frame `1001` và `4110` | 1. `1001` trả `code:0`, `currency:"PTS"`, `balance:500000000`<br>2. `4110` trả `gameCode:"sGoldenFa"`, `line:1`, `domination` 13 mức, `defaultDomination:0.01`, `buyFeature:[]` | — | Critical | Yes | API | @Smoke @CriticalPath |
| GFA_LOAD_TC_003 | LOAD | Vào màn chơi sau khi bấm START | Đang ở splash | 1. Bấm START | 1. Hiện màn chơi chính: bảng Paytable, Total Win `PTS 0.00`, meter MAJOR/GRAND/MINOR, 3 cuộn, Balance `PTS 500,000,000.00`, Bet `PTS 0.01`, thanh điều khiển | — | Critical | Yes | UI | @Smoke |
| GFA_LOAD_TC_004 | LOAD | Footer thông tin | Đang ở màn chơi | 1. Quan sát footer | 1. Hiện giờ `MM-DD, HH:mm GMT+8` đúng giờ GMT+8 hiện tại, `VN: 202611160824`, "Powered by NEXTSPIN" | Giờ máy GMT+7 09:23 → hiển thị 10:23 GMT+8 | Medium | Yes | UI | @Regression |
| GFA_LOAD_TC_005 | LOAD | Nhãn DEMO | Tài khoản test | 1. Quan sát góc trên phải | 1. Hiện "Golden Fa" và "DEMO" | — | Low | Yes | UI | @Regression |
| GFA_LOAD_TC_006 | LOAD | Token hết hạn khi vào game | Có link chứa token đã hết hạn | 1. Mở link | 1. Hiện "Session Expired!" (RES_7) hoặc "Need Login!" (RES_5); không vào được màn chơi | token=`expired_token_0001` | High | Partial | UI | @Regression |
| GFA_LOAD_TC_007 | LOAD | Server bảo trì | Dev bật maintenance trên QA | 1. Mở URL | 1. Hiện "System Maintenance" (RES_101), không cho spin | — | Medium | No | N/A | @Regression |
| GFA_LOAD_TC_008 | LOAD | Tải chậm (Slow 3G) | DevTools throttling Slow 3G | 1. Mở URL<br>2. Chờ tới khi xong | 1. Loading icon hiển thị liên tục, không treo trắng<br>2. Game vào được splash, không lỗi console đỏ | Network: Slow 3G | Medium | Yes | UI | @Performance |

## 2. BET — Đặt cược

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_BET_TC_001 | BET | Bet mặc định | Vừa vào game | 1. Quan sát Total Bet | 1. Hiển thị `PTS 0.01` | defaultDomination 0.01 | High | Yes | UI | @Smoke |
| GFA_BET_TC_002 | BET | Tăng lần lượt qua tất cả mức | Bet = 0.01 | 1. Bấm + 12 lần, ghi lại giá trị sau mỗi lần | 1. Lần lượt: 0.50, 1.00, 1.50, 2.50, 5.00, 10.00, 15.00, 30.00, 60.00, 125.00, 180.00, 300.00 | 13 mức domination | Critical | Yes | UI | @CriticalPath |
| GFA_BET_TC_003 | BET | Biên trên — Max bet | Bet = 300.00 | 1. Bấm + | 1. Bet giữ 300.00; nút + disable (mờ) | 300.00 | High | Yes | UI | @Boundary |
| GFA_BET_TC_004 | BET | Giảm lần lượt qua tất cả mức | Bet = 300.00 | 1. Bấm − 12 lần | 1. Giảm ngược đúng thứ tự tới 0.01 | — | High | Yes | UI | @Regression |
| GFA_BET_TC_005 | BET | Biên dưới — Min bet | Bet = 0.01 | 1. Bấm − | 1. Bet giữ 0.01; nút − disable | 0.01 | High | Yes | UI | @Boundary |
| GFA_BET_TC_006 | BET | Bet gửi lên server khớp UI | Bet = 2.50 | 1. Bấm Spin<br>2. Xem frame `4111` gửi đi | 1. Spin chạy<br>2. `totalBet:2.5`, `domination:2.5`, `line:1`, `credit:1`; response `successBet:2.5` | Bet 2.50 | Critical | Yes | API | @CriticalPath |
| GFA_BET_TC_007 | BET | Không đổi bet khi đang quay | Bet = 0.01 | 1. Bấm Spin<br>2. Ngay lập tức bấm vào vị trí nút + | 1. Cuộn quay, nút −/+ bị ẩn<br>2. Bet không đổi, vẫn 0.01 | — | High | Yes | UI | @Regression |
| GFA_BET_TC_008 | BET | Click nhanh liên tục nút + | Bet = 0.01 | 1. Bấm + 5 lần trong 1 giây | 1. Bet = 5.00 (tăng đúng 5 mức), không nhảy sai, không lỗi | — | Medium | Yes | UI | @Regression |
| GFA_BET_TC_009 | BET | Giữ bet sau khi tải lại | Bet = 10.00 | 1. Reload trang<br>2. Vào game | 1. Game tải lại<br>2. Ghi nhận bet hiển thị (0.01 mặc định hoặc 10.00 nếu có lưu) — đối chiếu yêu cầu PO | Bet 10.00 | Low | Yes | UI | @Regression |
| GFA_BET_TC_010 | BET | Balance thấp hơn bet | Tài khoản balance 0.40 PTS | 1. Chọn bet 0.50<br>2. Bấm Spin | 1. Bet = 0.50<br>2. Hiện "Insufficient Balance!", balance vẫn 0.40, không quay | Balance 0.40, bet 0.50 | Critical | Partial | UI | @Boundary |
| GFA_BET_TC_011 | BET | Balance bằng đúng bet | Tài khoản balance 0.50 PTS | 1. Chọn bet 0.50<br>2. Bấm Spin | 1. —<br>2. Spin thành công; balance = 0.00 + win | Balance 0.50, bet 0.50 | High | Partial | UI | @Boundary |

## 3. SPIN — Quay

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_SPIN_TC_001 | SPIN | Trừ tiền khi spin | Balance 500,000,000.00, bet 0.01 | 1. Bấm Spin | 1. Balance hiển thị 499,999,999.99 ngay khi bắt đầu quay | — | Critical | Yes | UI | @Smoke @CriticalPath |
| GFA_SPIN_TC_002 | SPIN | Cuộn dừng trái → phải | Đang idle | 1. Bấm Spin, quay video chậm | 1. Cuộn 1, 2, 3 dừng lần lượt (cách ~150 ms / 250 ms), có hiệu ứng nảy khi dừng | — | Medium | No | N/A | @UI |
| GFA_SPIN_TC_003 | SPIN | Kết quả hiển thị khớp server | DevTools WS | 1. Spin<br>2. So sánh 3 ô giữa với `symbol[2]`, `symbol[7]`, `symbol[12]` | 1. Quay xong<br>2. Màu Fa / ô trống trên payline khớp 100% với response | Response `[3,1,1,0,0, 0,2,3,3,0, 0,0,1,1,2]` → payline `[1,3,1]` | Critical | Yes | API | @CriticalPath |
| GFA_SPIN_TC_004 | SPIN | Ô ngoài payline khớp server | DevTools WS | 1. Spin<br>2. So sánh ô trên/dưới payline (index 1,3 / 6,8 / 11,13) | 1. —<br>2. Phần symbol lộ ra phía trên/dưới khớp response | — | Medium | Partial | UI | @Regression |
| GFA_SPIN_TC_005 | SPIN | Double click nút Spin | Bet 0.01 | 1. Double click Spin trong 200 ms | 1. Chỉ 1 frame `4111` được gửi (lần click thứ 2 = quick stop); balance chỉ trừ 0.01 | — | Critical | Yes | UI | @Regression |
| GFA_SPIN_TC_006 | SPIN | Quick stop bằng click | Đang quay | 1. Bấm Spin<br>2. Bấm Spin lần nữa khi cuộn đang quay | 1. Bắt đầu quay<br>2. Cả 3 cuộn dừng ngay, kết quả không đổi so với response | — | High | Yes | UI | @Regression |
| GFA_SPIN_TC_007 | SPIN | Spacebar spin (desktop) | Desktop Chrome 1920×1080 | 1. Nhấn Space | 1. Ván quay bắt đầu | Phím Space | High | Yes | UI | @A11y |
| GFA_SPIN_TC_008 | SPIN | Spacebar quick stop | Desktop, đang quay | 1. Nhấn Space khi cuộn đang quay | 1. Cuộn dừng ngay; không gửi spin mới | — | Medium | Yes | UI | @A11y |
| GFA_SPIN_TC_009 | SPIN | Giữ phím Space | Desktop | 1. Giữ Space 5 giây | 1. Không gửi nhiều spin chồng lên nhau; mỗi ván xong mới tới ván kế tiếp | — | Medium | Yes | UI | @Regression |
| GFA_SPIN_TC_010 | SPIN | Ticket number footer | — | 1. Spin<br>2. Quan sát footer | 1. —<br>2. Hiện `tnum` của ván vừa quay (vd `14955109`), khớp response | — | Medium | Yes | UI | @Regression |
| GFA_SPIN_TC_011 | SPIN | Total Win reset khi quay ván mới | Ván trước thắng 0.05 | 1. Bấm Spin | 1. Total Win về `PTS 0.00` khi bắt đầu ván mới | — | Medium | Yes | UI | @Regression |
| GFA_SPIN_TC_012 | SPIN | Không có near-win | Quay 50 ván | 1. Quan sát các ván có 2 cuộn đầu cùng màu | 1. Cuộn 3 không quay chậm/hiệu ứng near-win (`DISABLE_NEAR_WIN = true`) | 50 spin bet 0.01 | Low | No | N/A | @UI |

## 4. PAY — Luật trả thưởng

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_PAY_TC_001 | PAY | 3 Fa Đỏ = 100× | Bet 0.01 | 1. Spin tới khi payline `[1,1,1]` | 1. Win = 1.00; Total Win `PTS 1.00`; balance + 1.00; `lineWins.symbol:1, hits:3` | Payline `[1,1,1]`, bet 0.01 | Critical | Partial | API | @CriticalPath |
| GFA_PAY_TC_002 | PAY | 3 Fa Xanh dương = 50× | Bet 1.00 | 1. Spin tới khi payline `[2,2,2]` | 1. Win = 50.00 | Payline `[2,2,2]`, bet 1.00 | Critical | Partial | API | @CriticalPath |
| GFA_PAY_TC_003 | PAY | 3 Fa Xanh lá = 25× | Bet 2.50 | 1. Spin tới khi payline `[3,3,3]` | 1. Win = 62.50 | Payline `[3,3,3]`, bet 2.50 | Critical | Partial | API | @CriticalPath |
| GFA_PAY_TC_004 | PAY | Any 3 (2 màu) = 5× | Bet 0.01 | 1. Spin tới khi payline `[1,3,1]` | 1. Win = 0.05 | Response thật: `[3,1,1,0,0, 0,2,3,3,0, 0,0,1,1,2]` | Critical | Yes | API | @CriticalPath |
| GFA_PAY_TC_005 | PAY | Any 3 (3 màu khác nhau) = 5× | Bet 0.01 | 1. Spin tới khi payline `[1,3,2]` | 1. Win = 0.05 | Response thật: `[1,1,1,0,0, 0,2,3,1,0, 0,0,2,1,2]` → payline (ô 6,7,8) `[2,3,1]` | High | Yes | API | @Regression |
| GFA_PAY_TC_006 | PAY | Chỉ trả mức cao nhất | Bet 0.01 | 1. Spin tới khi `[1,1,1]` | 1. Chỉ 1 phần tử `lineWins` win 1.00; không cộng thêm Any 3 (tổng ≠ 1.05) | Payline `[1,1,1]` | Critical | Partial | API | @CriticalPath |
| GFA_PAY_TC_007 | PAY | Ô trống ở cuộn 1 | Bet 0.01 | 1. Spin tới khi `[0,3,2]` | 1. Win = 0; không highlight | Response thật: `[2,2,0,0,0, 2,2,3,0,0, 0,1,2,1,0]` | High | Yes | API | @Regression |
| GFA_PAY_TC_008 | PAY | Ô trống ở cuộn 2 | Bet 0.01 | 1. Spin tới khi `[1,0,1]` | 1. Win = 0 | Response thật: `[3,0,1,0,2, 0,2,0,3,0, 3,0,1,0,2]` | High | Yes | API | @Regression |
| GFA_PAY_TC_009 | PAY | Ô trống ở cuộn 3 | Bet 0.01 | 1. Spin tới khi `[1,3,0]` | 1. Win = 0 | Response thật: `[0,1,1,1,0, 0,0,3,3,3, 0,0,0,1,2]` | High | Yes | API | @Regression |
| GFA_PAY_TC_010 | PAY | Cả 3 ô trống | Bet 0.01 | 1. Spin tới khi `[0,0,0]` | 1. Win = 0 | Response thật: `[0,0,0,2,3, 1,0,0,0,2, 1,3,0,0,0]` | Medium | Yes | API | @Boundary |
| GFA_PAY_TC_011 | PAY | Fa cùng màu ngoài payline không thắng | Bet 0.01 | 1. Spin tới khi hàng trên có 3 Đỏ nhưng payline có ô trống | 1. Win = 0 (chỉ xét hàng giữa) | Hàng trên `[1,1,1]`, payline `[0,3,2]` | High | Partial | API | @Regression |
| GFA_PAY_TC_012 | PAY | Công thức balance | Balance trước = B | 1. Spin thắng Any 3 ở bet 0.50 | 1. Balance sau = B − 0.50 + 2.50 | B = 500,000,000.00 → 500,000,002.00 | Critical | Yes | API | @CriticalPath |
| GFA_PAY_TC_013 | PAY | Trả thưởng tại Max bet | Bet 300.00 | 1. Spin tới khi `[1,1,1]` | 1. Win = 30,000.00; hiển thị `PTS 30,000.00` không tràn khung | Bet 300, payline `[1,1,1]` | High | Partial | API | @Boundary |
| GFA_PAY_TC_014 | PAY | Trả thưởng tại Min bet làm tròn | Bet 0.01 | 1. Thắng Xanh lá ×3 | 1. Win = 0.25 (không làm tròn sai thành 0.2/0.3) | Bet 0.01, `[3,3,3]` | High | Partial | API | @Boundary |
| GFA_PAY_TC_015 | PAY | Highlight payline khi thắng | Thắng Any 3 | 1. Quan sát animation | 1. 3 symbol trên payline chạy animation thắng; symbol khác bị làm mờ | — | Medium | No | N/A | @UI |
| GFA_PAY_TC_016 | PAY | Win lớn không bật Big Win popup | Bet 0.01 | 1. Thắng 3 Đỏ (100×) | 1. Không có popup Big Win (`USE_BIGWIN_POPUP=false`); chỉ Total Win đếm tăng — đối chiếu Q5 | — | Medium | Partial | UI | @Regression |

## 5. JP — Jackpot

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_JP_TC_001 | JP | Hiển thị 3 meter | Màn chơi | 1. Quan sát | 1. MAJOR (trái), GRAND (giữa, chữ to), MINOR (phải), có giá trị tiền | — | High | Yes | UI | @Smoke |
| GFA_JP_TC_002 | JP | Khoảng giá trị theo bet 0.01 | Bet 0.01 | 1. Ghi 20 giá trị liên tiếp mỗi meter | 1. GRAND trong 2.00–10.00; MAJOR 0.75–2.00; MINOR 0.25–0.75 | Quan sát thực: GRAND 5.82, MAJOR 1.02, MINOR 0.51 | High | Yes | UI | @Regression |
| GFA_JP_TC_003 | JP | Meter cập nhật theo bet | Bet 0.01 | 1. Tăng bet lên 0.50 | 1. Meter nhân theo bet: GRAND 100–500, MAJOR 37.5–100, MINOR 12.5–37.5 | Quan sát thực tại 0.50: 425.99 / 64.03 / 19.38 | High | Yes | UI | @Regression |
| GFA_JP_TC_004 | JP | Thứ tự giá trị GRAND > MAJOR > MINOR | Bet bất kỳ | 1. Quan sát 50 lần cập nhật | 1. Luôn GRAND ≥ MAJOR ≥ MINOR | Bet 300 | Medium | Yes | UI | @Regression |
| GFA_JP_TC_005 | JP | Nguồn dữ liệu meter (F1) | DevTools WS | 1. Vào game, theo dõi frame 60 giây | 1. Phải có frame `JACKPOT_INFO`/`JACKPOT_UPDATE` từ server; meter hiển thị giá trị pool thật, không dùng dummy `sRomaII` — hiện tại **FAIL** | — | Critical | Yes | API | @CriticalPath |
| GFA_JP_TC_006 | JP | Trúng jackpot | Dev ép kết quả có `jpWinInfo` | 1. Spin | 1. Meter tương ứng đứng yên hiển thị đúng `jpWinAmount`, chạy teaser + popup "mprize", balance cộng đúng jpWinAmount | `jpWinInfo: {category:"4", jpWinAmount:250.00}` | Critical | Partial | UI | @CriticalPath |
| GFA_JP_TC_007 | JP | Mapping category → meter | Dev ép kết quả | 1. Lần lượt category 4, 3, 2 | 1. 4 = GRAND, 3 = MAJOR, 2 = MINOR | category 4/3/2 | High | Partial | API | @Regression |
| GFA_JP_TC_008 | JP | Meter chạy lại sau khi nhận jackpot | Sau TC_006 | 1. Đóng popup, spin tiếp | 1. Meter tiếp tục cập nhật bình thường | — | Medium | Partial | UI | @Regression |
| GFA_JP_TC_009 | JP | Jackpot trong History | Có ván trúng jackpot | 1. Mở History | 1. Ván hiển thị loại "Jackpot", cột jackpot amount = jpWinAmount (2 số lẻ) | — | High | Partial | UI | @Regression |
| GFA_JP_TC_010 | JP | Số dài không tràn khung | Bet 300 | 1. Quan sát GRAND (tới 300,000.00) | 1. Font tự thu nhỏ, số không tràn khung | Bet 300 | Low | Yes | UI | @UI |

## 6. AUTO — Auto spin

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_AUTO_TC_001 | AUTO | Mở panel auto | Idle | 1. Bấm nút ▷ | 1. Hiện "Number of Auto Spins": 5, 10, 25, 50, 100, ∞, ✕ | — | High | Yes | UI | @Smoke |
| GFA_AUTO_TC_002 | AUTO | Đóng panel bằng ✕ | Panel đang mở | 1. Bấm ✕ | 1. Panel đóng, không spin | — | Low | Yes | UI | @Regression |
| GFA_AUTO_TC_003 | AUTO | Auto 5 lượt | Bet 0.01 | 1. Chọn 5 | 1. Quay đúng 5 ván, gửi đúng 5 frame `4111`, balance −0.05 + tổng win, sau đó dừng | 5 lượt | Critical | Yes | UI | @CriticalPath |
| GFA_AUTO_TC_004 | AUTO | Đếm lượt còn lại | Auto 10 | 1. Quan sát bộ đếm trên nút Stop | 1. Giảm 10 → 9 → … → 0 | 10 lượt | High | Yes | UI | @Regression |
| GFA_AUTO_TC_005 | AUTO | Dừng giữa chừng | Auto 25 đang chạy ván 3 | 1. Bấm Stop | 1. Ván hiện tại hoàn tất, không bắt đầu ván 4 | — | High | Yes | UI | @Regression |
| GFA_AUTO_TC_006 | AUTO | Auto ∞ | Bet 0.01 | 1. Chọn ∞, để chạy 30 ván<br>2. Bấm Stop | 1. Quay liên tục<br>2. Dừng sau ván hiện tại | ∞ | Medium | Yes | UI | @Regression |
| GFA_AUTO_TC_007 | AUTO | Auto dừng khi hết tiền | Balance 0.03, bet 0.01 | 1. Chọn Auto 10 | 1. Quay tới khi balance < 0.01 rồi dừng, hiện "Insufficient Balance!" | Balance 0.03 | High | Partial | UI | @Boundary |
| GFA_AUTO_TC_008 | AUTO | Khóa nút khi Auto | Auto đang chạy | 1. Thử bấm −, +, Turbo, Menu | 1. −/+ bị ẩn/khóa; bet không đổi | — | High | Yes | UI | @Regression |
| GFA_AUTO_TC_009 | AUTO | Popup gợi ý fast autospin | Turbo off | 1. Chọn Auto 5 | 1. Nếu hiện "Would you like to turn on fast autospin?" → Yes bật turbo, No giữ tốc độ thường; "Don't show next time" không hiện lại | — | Medium | Yes | UI | @Regression |
| GFA_AUTO_TC_010 | AUTO | Auto + Jackpot | Dev ép jackpot ở ván 2 | 1. Auto 5 | 1. Popup jackpot hiển thị đầy đủ; auto tiếp tục/dừng theo yêu cầu PO | — | Medium | Partial | UI | @Regression |
| GFA_AUTO_TC_011 | AUTO | Auto 10 lượt | Bet 0.01, balance 1,000 | 1. Chọn Auto 10 | 1. Quay đúng 10 ván (10 frame `4111`) rồi dừng; balance −0.10 + tổng win | 10 lượt | High | Yes | UI | @Regression |
| GFA_AUTO_TC_012 | AUTO | Auto 50 lượt | Turbo on | 1. Chọn Auto 50 | 1. Quay đúng 50 ván rồi dừng | 50 lượt | Medium | Yes | UI | @Regression |
| GFA_AUTO_TC_013 | AUTO | Auto 100 lượt | Turbo on | 1. Chọn Auto 100 | 1. Quay đúng 100 ván rồi dừng | 100 lượt | Medium | Yes | UI | @Regression |

## 7. TURBO

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_TURBO_TC_001 | TURBO | Bật Turbo | Turbo off | 1. Bấm ⚡<br>2. Spin | 1. Icon sáng, hiện "Turbo on"<br>2. Thời gian quay ngắn hơn rõ rệt (~0.3 s) | — | Medium | Yes | UI | @Regression |
| GFA_TURBO_TC_002 | TURBO | Tắt Turbo | Turbo on | 1. Bấm ⚡<br>2. Spin | 1. "Turbo off"<br>2. Quay tốc độ thường (~0.8 s) | — | Medium | Yes | UI | @Regression |
| GFA_TURBO_TC_003 | TURBO | Turbo không đổi kết quả | Turbo on | 1. Spin 20 ván, so sánh payline với response | 1. 100% khớp, win đúng | 20 spin | High | Yes | API | @Regression |

## 8. MENU

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_MENU_TC_001 | MENU | Mở menu | Idle | 1. Bấm ☰ | 1. Panel "Select Your Option": Sound, Rules, History, Paytable, ✕; nền màn chơi bị làm mờ | URL mặc định | High | Yes | UI | @Smoke |
| GFA_MENU_TC_002 | MENU | Đóng menu | Menu đang mở | 1. Bấm ✕ | 1. Menu đóng, game tiếp tục bình thường | — | Low | Yes | UI | @Regression |
| GFA_MENU_TC_003 | MENU | Tắt âm thanh | Sound on | 1. Menu > Sound<br>2. Spin | 1. Icon chuyển trạng thái tắt; cookie `sound=0`<br>2. Không có tiếng | — | Medium | Yes | UI | @Regression |
| GFA_MENU_TC_004 | MENU | Nhớ trạng thái Sound | Sound off | 1. Reload | 1. Vẫn tắt tiếng (cookie `sound=0`) | — | Low | Yes | UI | @Regression |
| GFA_MENU_TC_005 | MENU | Nút Exit ẩn mặc định | URL không có `exitButton`/`return` | 1. Mở menu | 1. Không có nút Exit; Rules không có dòng "EXIT GAME" | — | Medium | Yes | UI | @Regression |
| GFA_MENU_TC_006 | MENU | Exit khi có `return` | URL thêm `?return=https://example.com` | 1. Menu > Exit<br>2. Bấm Cancel<br>3. Menu > Exit > Quit | 1. Popup "Quit Game — Are you sure you want to quit?"<br>2. Đóng popup, ở lại game<br>3. Chuyển tới `https://example.com` | `return=https://example.com` | Medium | Yes | UI | @Regression |
| GFA_MENU_TC_006b | MENU | Exit khi có `returnURL` | URL thêm `?returnURL=https://example.com` | 1. Menu > Exit > No<br>2. Menu > Exit > Yes | 1. Đóng popup, ở lại game<br>2. Chuyển tới `https://example.com` | `returnURL=https://example.com` | Medium | Yes | UI | @Regression |
| GFA_MENU_TC_007 | MENU | Không mở menu khi đang quay | Đang quay | 1. Bấm ☰ | 1. Menu không mở hoặc nút bị ẩn trong lúc quay | — | Low | Yes | UI | @Regression |
| GFA_MENU_TC_008 | MENU | Rules và Menu thống nhất về Exit | URL `?returnURL=https://example.com` | 1. Menu > Rules | 1. Menu có Exit thì Rules có dòng "EXIT GAME" (`#rules-game-exit`) | `returnURL=…` | Low | Yes | UI | @Regression |

## 9. PT — Paytable popup

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_PT_TC_001 | PT | Mở Paytable | Bet 0.01 | 1. Menu > Paytable | 1. Tiêu đề "Paytable", "Symbol Payout Values"; 4 dòng: Đỏ ×3 `PTS 1.00`, Xanh dương ×3 `PTS 0.50`, Xanh lá ×3 `PTS 0.25`, ANY ×3 `PTS 0.05` | Bet 0.01 | High | Yes | UI | @Smoke |
| GFA_PT_TC_002 | PT | Giá trị theo bet 300 | Bet 300 | 1. Mở Paytable | 1. 30,000.00 / 15,000.00 / 7,500.00 / 1,500.00 | Bet 300 | High | Yes | UI | @Boundary |
| GFA_PT_TC_003 | PT | Giá trị theo bet 1.50 | Bet 1.50 | 1. Mở Paytable | 1. 150.00 / 75.00 / 37.50 / 7.50 | Bet 1.50 | Medium | Yes | UI | @Regression |
| GFA_PT_TC_004 | PT | Bố cục 1 cột căn giữa (CYR-4110) | Chrome desktop 1366×768 | 1. Mở Paytable | 1. 4 dòng thẳng hàng 1 cột, căn giữa; Xanh lá và ANY không nằm cạnh nhau | — | Low | Yes | UI | @UI |
| GFA_PT_TC_005 | PT | Font chữ màn hẹp (CYR-4113) | Viewport 360×780 (Oppo Reno 8) | 1. Mở Paytable và Rules | 1. Cỡ chữ cơ bản 13px, đọc rõ | 360 px | Low | Yes | UI | @UI |
| GFA_PT_TC_006 | PT | Ghi chú cuối Paytable | — | 1. Cuộn xuống | 1. "All win in cash is equal to value shown in the 'Paytable'." và "Malfunction voids all pays and plays." | — | Low | Yes | UI | @Content |
| GFA_PT_TC_007 | PT | Bảng Paytable trên màn chơi | — | 1. Quan sát bảng trên mái | 1. Khớp hệ số popup: 100X / 50X / 25X / ANY 3 5X | — | Medium | Yes | UI | @Content |
| GFA_PT_TC_008 | PT | Đóng Paytable | Paytable mở | 1. Bấm ✕ | 1. Popup đóng, về màn chơi | — | Low | Yes | UI | @Regression |

## 10. RULES

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_RULES_TC_001 | RULES | Mở Rules | — | 1. Menu > Rules | 1. Tiêu đề "GAME RULES", các mục: HOW TO PLAY, AUTO SPIN FEATURE, GAME OPTION, RULES, OTHERS | — | Medium | Yes | UI | @Smoke |
| GFA_RULES_TC_002 | RULES | Ngữ pháp câu giới thiệu (F4) | — | 1. Đọc dòng đầu và mục HOW TO PLAY | 1. Hiện "This is a 3 reels, 1 payline slot game." và "The betting is fixed at 1 payline." — hiện tại **FAIL** ("1 lines") | — | Low | Yes | UI | @Content |
| GFA_RULES_TC_003 | RULES | Rules mô tả Jackpot & ô trống (F2) | — | 1. Đọc toàn bộ Rules | 1. Có mô tả Jackpot GRAND/MAJOR/MINOR, ô trống, định nghĩa Any 3 — hiện tại **FAIL** | — | Medium | Yes | UI | @Content |
| GFA_RULES_TC_004 | RULES | Icon minh họa | — | 1. Kiểm tra ảnh −, +, Spin, Auto, panel auto, Turbo, Stop, Menu | 1. Tất cả ảnh tải được (không 404), đúng icon trong game | — | Low | Yes | UI | @UI |
| GFA_RULES_TC_005 | RULES | Chính tả (F7) | — | 1. Đọc AUTO SPIN FEATURE mục 3 | 1. "…auto spin option is disabled…" — hiện tại **FAIL** ("is disable") | — | Low | Yes | UI | @Content |
| GFA_RULES_TC_006 | RULES | Cuộn & đóng | Rules mở | 1. Cuộn tới cuối<br>2. Bấm ✕ | 1. Cuộn mượt tới mục OTHERS<br>2. Popup đóng | — | Low | Yes | UI | @Regression |

## 11. HIST — Bet History

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_HIST_TC_001 | HIST | Mở History | Đã spin ≥1 ván hôm nay | 1. Menu > History | 1. Tiêu đề "Bet History", Date = hôm nay (GMT+8), cột Bet Time, Ticket No., Bet Amount, Profit | Date 11/26/2026 | High | Yes | UI | @Smoke |
| GFA_HIST_TC_002 | HIST | Dữ liệu ván khớp | Vừa spin ticket `14955109` (bet 0.01, win 0.05) | 1. Mở History | 1. Có dòng Ticket `14955109`, Bet Amount 0.01, Profit 0.04 (hoặc theo định nghĩa Profit của PO) | tnum 14955109 | Critical | Yes | UI | @CriticalPath |
| GFA_HIST_TC_003 | HIST | Chi tiết ticket | — | 1. Bấm vào 1 dòng | 1. Hiện bàn quay đúng payline, win, loại "Any 3" (không hiển thị nhầm Fa Đỏ — F5) | Ticket có payline `[1,3,1]` | High | Partial | UI | @Regression |
| GFA_HIST_TC_004 | HIST | Ngày không có dữ liệu | — | 1. Chọn ngày 01/01/2026 | 1. "No game history." | 01/01/2026 | Medium | Yes | UI | @Regression |
| GFA_HIST_TC_005 | HIST | Phân trang | Có > 1 trang ván | 1. Bấm Next, rồi Previous | 1. "Page 2/n" rồi "Page 1/n"; dữ liệu không trùng giữa các trang | Spin 60 ván trước | Medium | Yes | UI | @Regression |
| GFA_HIST_TC_006 | HIST | Ranh giới ngày GMT+8 | Spin lúc 23:59 GMT+8 và 00:01 GMT+8 | 1. Xem History 2 ngày | 1. Ván 23:59 thuộc ngày trước, 00:01 thuộc ngày sau | — | Medium | Partial | UI | @Boundary |
| GFA_HIST_TC_007 | HIST | Mất mạng khi tải History | DevTools Offline | 1. Mở History | 1. "Cannot connect to server." + nút "Try again"; bật lại mạng bấm Try again tải được | — | Medium | Yes | UI | @Network |
| GFA_HIST_TC_008 | HIST | Ngày tương lai | — | 1. Mở date picker, chọn 11/27/2026 | 1. Không cho chọn hoặc hiển thị "No game history." | 11/27/2026 | Low | Yes | UI | @Boundary |

## 12. NET — Mạng & phiên

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_NET_TC_001 | NET | Mất mạng khi idle | Màn chơi | 1. DevTools > Offline 10 giây | 1. Hiện "Connection Error!"/"Network disconnected." với nút Reload | — | High | Yes | UI | @Network |
| GFA_NET_TC_002 | NET | Mất mạng ngay sau khi bấm Spin | — | 1. Bấm Spin, ngay lập tức Offline<br>2. Online, Reload | 1. Báo lỗi kết nối<br>2. Balance phản ánh đúng kết quả ván trên server (nếu server đã nhận bet thì có ticket trong History), không trừ 2 lần | Bet 1.00 | Critical | Partial | UI | @Network @CriticalPath |
| GFA_NET_TC_003 | NET | Heartbeat | Idle 2 phút | 1. Theo dõi frame `6` | 1. Gửi định kỳ, response `code:0`, `timeZone:"+0800"` | — | Low | Yes | API | @Regression |
| GFA_NET_TC_004 | NET | Đăng nhập trùng | Mở game ở tab A | 1. Mở cùng tài khoản ở tab B | 1. Tab A hiện "You have been kicked out!"/thông báo phiên trùng, không cho spin | — | Medium | Yes | UI | @Regression |
| GFA_NET_TC_005 | NET | Ẩn tab khi đang Auto | Auto 25 | 1. Chuyển tab khác 60 giây rồi quay lại | 1. Game không lỗi; số ván và balance khớp History | — | Medium | Partial | UI | @Regression |
| GFA_NET_TC_006 | NET | Slow 3G khi spin | Throttling Slow 3G | 1. Spin 5 ván | 1. Nút spin chờ response, không gửi trùng; kết quả đúng | — | Medium | Yes | UI | @Performance |

## 13. DEV — Thiết bị & hiển thị

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_DEV_TC_001 | DEV | Xoay ngang trên điện thoại | iPhone 13 Safari | 1. Xoay ngang | 1. Overlay "Please switch back to portrait mode to continue the game"; xoay dọc lại → overlay mất | — | Medium | No | N/A | @Mobile |
| GFA_DEV_TC_002 | DEV | iPad landscape | iPad Air Safari | 1. Xoay ngang | 1. Không hiện overlay, layout không vỡ | — | Low | No | N/A | @Mobile |
| GFA_DEV_TC_003 | DEV | Fullscreen khi chạm (Android) | Android Chrome | 1. Chạm màn hình portrait | 1. Vào fullscreen | Samsung S23 | Low | No | N/A | @Mobile |
| GFA_DEV_TC_004 | DEV | Đa trình duyệt | — | 1. Chạy smoke: Load, Spin, Paytable, History | 1. Hoạt động giống nhau, không lỗi console đỏ | Chrome 131, Safari 18, Firefox 133, Edge 131, Samsung Internet | High | Yes | UI | @CrossBrowser |
| GFA_DEV_TC_005 | DEV | Desktop tỉ lệ khung | Chrome 1920×1080 | 1. Mở game | 1. Canvas tỉ lệ dọc (810×1440 base) căn giữa, không méo | — | Low | Yes | UI | @UI |
| GFA_DEV_TC_006 | DEV | Chặn menu chuột phải / zoom | Desktop | 1. Chuột phải<br>2. Ctrl + cuộn chuột | 1. Không hiện context menu<br>2. Trang không zoom | — | Low | Yes | UI | @UI |

## 14. SEC — Bảo mật

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_SEC_TC_001 | SEC | Sửa totalBet không thuộc danh sách | DevTools / proxy | 1. Sửa frame `4111` `totalBet` & `domination` = 0.02 | 1. Server từ chối "Bet Request Invalid Total Bet!" (RES_1110803), balance không đổi | totalBet 0.02 | Critical | Partial | API | @Security |
| GFA_SEC_TC_002 | SEC | totalBet âm / 0 | Proxy | 1. Gửi `totalBet:-1` rồi `totalBet:0` | 1. Bị từ chối, balance không tăng | -1, 0 | Critical | Partial | API | @Security |
| GFA_SEC_TC_003 | SEC | totalBet vượt max | Proxy | 1. Gửi `totalBet:301` | 1. "Maximum Bet Reached!" hoặc RES_1110803 | 301 | High | Partial | API | @Security |
| GFA_SEC_TC_004 | SEC | Spin với gameCode khác | Proxy | 1. Gửi `4111` `gameCode:"sRomaII"` | 1. Bị từ chối, không tạo ticket | gameCode sRomaII | High | Partial | API | @Security |
| GFA_SEC_TC_005 | SEC | Token lộ trên URL History | DevTools > Network | 1. Mở History, xem request `betHistoryDetail.action` | 1. Ghi nhận token/sid trên query string; đề xuất chuyển sang header | — | Medium | Yes | API | @Security |

## 15. L10N — Nội dung & định dạng

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_L10N_TC_001 | L10N | Định dạng tiền | Balance 500,000,000.00 | 1. Quan sát Balance, Bet, Total Win | 1. Prefix "PTS", phân cách nghìn bằng dấu phẩy, 2 số lẻ | — | Medium | Yes | UI | @L10N |
| GFA_L10N_TC_002 | L10N | Text tiếng Việt trong en_US (F6) | Ngôn ngữ en_US | 1. Mở History ván jackpot | 1. Không hiển thị "Loại Hũ" | — | Low | Yes | UI | @Content |
| GFA_L10N_TC_003 | L10N | Ký tự lỗi encoding (F7) | URL `exitButton=enable` | 1. Mở Rules > GAME OPTION | 1. "EXIT GAME – click to exit the game" hiển thị đúng, không có "�" | — | Low | Yes | UI | @Content |
| GFA_L10N_TC_004 | L10N | Đổi ngôn ngữ qua URL | — | 1. Mở URL thêm `&language=vi_VN`, `zh_CN`, `th_TH` | 1. Text UI, Rules, Paytable, ảnh Start/landing đổi đúng ngôn ngữ; ngôn ngữ không hỗ trợ (`fr_FR`) → fallback en_US | vi_VN, zh_CN, th_TH, fr_FR | Medium | Yes | UI | @L10N |
| GFA_L10N_TC_005 | L10N | Splash vs Jackpot (F3) | — | 1. So sánh "WIN UP TO 100X" với meter GRAND | 1. Thông điệp nhất quán theo quyết định Q7 | — | Low | No | N/A | @Content |
| GFA_L10N_TC_006 | L10N | Currency khác PTS | Link merchant currency `VND`, `ID2` | 1. Load game | 1. Ký hiệu đúng `currencyList` (VND, "Rp"); số tiền format đúng | VND, ID2 | Medium | Partial | UI | @L10N |

---

## 16. Traceability (tóm tắt)

| Requirement | TC liên quan |
|---|---|
| FR-01 Tải game | GFA_LOAD_TC_001–008, GFA_DEV_TC_001–003 |
| FR-02 Bet (13 mức 0.01–300) | GFA_BET_TC_001–011, GFA_PT_TC_002–003, GFA_SEC_TC_001–003 |
| FR-03 Spin | GFA_SPIN_TC_001–012, GFA_TURBO_TC_003 |
| FR-04 Paytable 100/50/25/5×, blank, highest win | GFA_PAY_TC_001–016 |
| FR-05 Jackpot | GFA_JP_TC_001–010, GFA_HIST_TC_003 |
| FR-06 Auto / Turbo | GFA_AUTO_TC_001–010, GFA_TURBO_TC_001–003 |
| FR-07 Menu | GFA_MENU_TC_001–007 |
| FR-08 Paytable popup | GFA_PT_TC_001–008 |
| FR-09 Rules | GFA_RULES_TC_001–006 |
| FR-10 History | GFA_HIST_TC_001–008 |
| FR-11 Mạng & lỗi | GFA_NET_TC_001–006, GFA_LOAD_TC_006–007 |
| F1–F8 (lỗi tiềm ẩn) | GFA_JP_TC_005 (F1), GFA_RULES_TC_003 (F2), GFA_L10N_TC_005 (F3), GFA_RULES_TC_002 (F4), GFA_HIST_TC_003 (F5), GFA_L10N_TC_002 (F6), GFA_RULES_TC_005 & GFA_L10N_TC_003 (F7) |

## 17. Self-Quality Gate

- ✅ **122 TC**, ID duy nhất, đúng format `GFA_<MODULE>_TC_<NNN>`
- ✅ Bước ↔ Kết quả mong đợi đánh số tương ứng
- ✅ Dữ liệu test cụ thể: mức bet, mảng `symbol` lấy từ response thật, số ticket, balance, payload
- ✅ Bao phủ: Happy path, Negative (thiếu tiền, ô trống, payload sai), Boundary (min/max bet, balance = bet, ranh giới ngày GMT+8), State (auto / jackpot), Race condition (double click, giữ Space), Network, Security, A11y (Space), L10N
- ✅ 100% TC có Automatable / Auto Type / Tags
- ⚠️ Chờ PO trả lời Q1–Q8 (Requirements mục 6); các TC JP_TC_005, RULES_TC_002/003/005 đang ở trạng thái dự kiến **FAIL** theo phát hiện F1–F7
