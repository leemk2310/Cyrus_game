# Golden Fa (sGoldenFa) — Tài liệu Yêu cầu (Requirements Specification)

| Thông tin | Chi tiết |
|---|---|
| **URL** | https://play-qa.hoyou.xyz/gen3/sGoldenFa/202611160824/ |
| **Build / VN** | `202611160824` (Gen3, PixiJS, bundle `game.fQMSK1.js`) |
| **Môi trường** | QA — WebSocket `wss://wsslot-qa.hoyou.xyz/s`, backend `https://lobby-qa.hoyou.xyz/` |
| **Tài khoản khi mở link** | Tự đăng nhập tài khoản test (merchant `TEST`, currency **PTS**, balance **500,000,000.00**), hiển thị nhãn **DEMO** |
| **Loại game** | Classic slot **3 reel × 1 payline** (dòng giữa), có meter **Jackpot GRAND / MAJOR / MINOR** |
| **Nền tảng** | Web, ưu tiên **Mobile Portrait** (desktop dùng Spacebar) |
| **Ngày phân tích** | 2026-11-26 |
| **Nguồn** | Chơi thật bằng Playwright (iPhone 13, 40 spin, chụp WebSocket), `paytable-rules/config.json`, `paytable.html`, `rules.html`, `Language/en_US.json`, `paytable-rules/locale/en_US.json`, `central-config.json`, `resources.json`, bundle game |

> [!NOTE]
> Ảnh chụp màn hình thực tế nằm trong thư mục [screenshots/](screenshots/). Các điểm chưa có căn cứ trên UI/Rules được đưa vào mục **6. Câu hỏi / Làm rõ với PO**, không tự suy diễn.

---

## 1. Tổng quan (Overview)

Golden Fa là slot cổ điển 3 cuộn, 1 đường thắng duy nhất ở **hàng giữa**. Mỗi cuộn gồm 3 loại symbol chữ "Fa" (发) — **Đỏ, Xanh dương, Xanh lá** — và **ô trống (blank)**. Người chơi đặt cược, quay, và thắng khi 3 vị trí trên payline đều là symbol Fa. Không có Wild, Scatter, Free Games, Buy Feature. Màn hình chính có meter Jackpot GRAND/MAJOR/MINOR (chưa được mô tả trong Rules).

### 1.1 Bố cục màn hình (Layout — xem `02_main_game.png`)

| Khu vực | Thành phần |
|---|---|
| Góc trên phải | Tên game "Golden Fa" + nhãn "DEMO" |
| Bảng Paytable trên mái | Đỏ ×3 = 100X, Xanh dương ×3 = 50X, Xanh lá ×3 = 25X, Any 3 = 5X |
| Thanh Total Win | `Total Win  PTS 0.00` |
| Meter Jackpot | MAJOR (trái) · GRAND (giữa) · MINOR (phải) |
| Bàn quay | 3 cuộn, đường payline ngang ở giữa |
| Thanh thông tin | Balance (icon ví) · Total Bet (icon đồng xu) |
| Thanh điều khiển | Turbo · − · Spin · + · Auto spin · Menu (☰) |
| Footer | Giờ server `MM-DD, HH:mm GMT+8` · `VN: 202611160824` · số ticket (tnum) ván gần nhất · "Powered by NEXTSPIN" |

---

## 2. Yêu cầu chức năng (Functional Requirements)

### FR-01 — Tải game & màn hình Start
- **Mô tả:** Là người chơi, tôi muốn mở link game và thấy màn hình chờ để bắt đầu chơi.
- **Tiêu chí chấp nhận:**
  1. Hiện splash "GOLDEN FA — WIN UP TO 100X", nút **START**, logo NEXTSPIN, số build ở góc trên trái (`01_splash.png`).
  2. Client gửi `1001` (login) → nhận `acct` (acctId, currency, balance); gửi `4110` (game info) → nhận `setting`.
  3. Bấm START → vào màn chơi chính, Balance = balance từ server, Total Bet = `defaultDomination` (0.01).
  4. Xoay ngang trên điện thoại (trừ iPad) → overlay "Please switch back to portrait mode to continue the game".

### FR-02 — Đặt cược (Bet)
- **Mô tả:** Là người chơi, tôi muốn tăng/giảm mức cược bằng nút −/+.
- **Tiêu chí chấp nhận:**
  1. Danh sách mức cược (từ server `domination`, `line=1`, `lineBet=[1]`): **0.01, 0.5, 1, 1.5, 2.5, 5, 10, 15, 30, 60, 125, 180, 300** (13 mức, PTS).
  2. Total Bet = domination × lineBet × line = domination.
  3. Ở mức thấp nhất (0.01) nút − bị vô hiệu/không giảm thêm; ở mức cao nhất (300) nút + bị vô hiệu/không tăng thêm.
  4. Nút −/+ bị ẩn/khóa trong lúc quay và lúc Auto spin.
  5. Giá trị Paytable (popup) và meter Jackpot cập nhật theo Total Bet.

### FR-03 — Quay (Spin)
- **Mô tả:** Là người chơi, tôi muốn bấm Spin để quay với mức cược hiện tại.
- **Tiêu chí chấp nhận:**
  1. Bấm Spin → gửi `4111` với `totalBet`, `domination`, `line=1`; Balance trừ ngay Total Bet.
  2. Response `4111` trả `symbol` (15 phần tử = 3 cuộn × 5 ô, sắp theo cuộn), `totalWin`, `balance`, `tnum`, `lineWins`.
  3. 3 cuộn dừng lần lượt trái → phải (độ trễ 0 / 150 / 250 ms); không có hiệu ứng near-win.
  4. Thắng → highlight payline, Total Win hiển thị số tiền, Balance cộng tiền thắng; số ticket (`tnum`) hiện ở footer.
  5. Desktop: phím **Space** để quay / dừng nhanh (quick stop).
  6. Số dư không đủ → báo lỗi `Insufficient Balance!`, không trừ tiền.

### FR-04 — Luật thắng (Payout Rules)
- **Mô tả:** Là người chơi, tôi muốn được trả thưởng đúng theo Paytable.
- **Tiêu chí chấp nhận:**
  1. Chỉ xét **3 ô giữa** của 3 cuộn (index `2`, `7`, `12` trong mảng `symbol`).
  2. Bảng trả thưởng (nhân theo **Total Bet**):

     | Tổ hợp trên payline | Hệ số | Ví dụ tại bet 0.01 | Ví dụ tại bet 1.00 |
     |---|---|---|---|
     | Fa Đỏ × 3 (`1,1,1`) | 100× | 1.00 | 100.00 |
     | Fa Xanh dương × 3 (`2,2,2`) | 50× | 0.50 | 50.00 |
     | Fa Xanh lá × 3 (`3,3,3`) | 25× | 0.25 | 25.00 |
     | Any 3 — 3 Fa bất kỳ, không cùng màu (vd `1,3,1`, `2,3,3`) | 5× | 0.05 | 5.00 |
     | Có ít nhất 1 ô trống (`0`) trên payline | 0 | 0.00 | 0.00 |

  3. Mỗi ván chỉ trả **1 tổ hợp cao nhất** trên payline ("only the highest winner is paid on payline") — 3 Fa cùng màu không được cộng thêm Any 3.
  4. "Malfunction voids all pays and plays."

### FR-05 — Jackpot GRAND / MAJOR / MINOR
- **Mô tả:** Màn chơi hiển thị 3 meter jackpot; trúng jackpot sẽ phát animation "mprize" và popup số tiền.
- **Hành vi quan sát được (chưa có trong Rules):**
  1. Giá trị meter = số ngẫu nhiên × Total Bet, **tạo ở client** và đổi liên tục theo chu kỳ:
     GRAND 200–1000×, MAJOR 75–200×, MINOR 25–75× Total Bet.
     (Bet 0.01: GRAND 5.82, MAJOR 1.02, MINOR 0.51 · Bet 0.50: GRAND 425.99, MAJOR 64.03, MINOR 19.38.)
  2. Khoảng giá trị lấy từ pool **dummy** cài sẵn trong bundle (`gameCode: "sRomaII"`, `jackpotName: "Roma Dummy Jackpot"`) vì server không gửi `JACKPOT_INFO` trong phiên đã kiểm tra.
  3. Khi response spin có `jpWinInfo {category, jpWinAmount}` → meter tương ứng đứng yên, chạy teaser + popup jackpot; History đánh dấu ván là "Jackpot".
  - ⚠️ Điều kiện trúng, cách trả thưởng và việc hiển thị số ngẫu nhiên → xem Q1–Q3.

### FR-06 — Auto Spin & Turbo
- **Tiêu chí chấp nhận:**
  1. Bấm nút Auto (▷) → panel "Number of Auto Spins": **5, 10, 25, 50, 100, ∞**, nút ✕ để đóng (`05_autospin.png`).
  2. Chọn số lượt → quay tự động với bet hiện tại; số lượt còn lại giảm sau mỗi ván; bấm Stop để dừng.
  3. Khi bật Auto mà Turbo đang tắt có thể hiện popup "Would you like to turn on fast autospin?" (Yes/No, "Don't show next time").
  4. Nút Turbo (⚡) bật/tắt quay nhanh (thời gian quay ~300 ms thay vì 800 ms); thông báo "Turbo on"/"Turbo off".
  5. Auto dừng khi hết lượt, khi bấm Stop, hoặc khi số dư không đủ / lỗi.

### FR-07 — Menu
- **Tiêu chí chấp nhận:** Bấm ☰ → panel "Select Your Option": **Sound, Rules, History, Paytable, ✕** (`04_menu_bet050.png`). Nút **Exit** chỉ hiện khi URL có `exitButton=enable` hoặc `return=<url>`; bấm Exit → popup "Quit Game — Are you sure you want to quit?" (Quit / Cancel).

| Mục | Hành vi |
|---|---|
| Sound | Bật/tắt âm thanh, lưu cookie `sound` (1/0) |
| Rules | Popup "GAME RULES" (`06_rules.png`) |
| History | Popup "Bet History" (`08_history.png`) |
| Paytable | Popup "Paytable" (`07_paytable.png`) |
| ✕ | Đóng menu |

### FR-08 — Paytable popup
- Tiêu đề "Paytable", mục "Symbol Payout Values"; 4 dòng, mỗi dòng một tổ hợp, căn giữa thành 1 cột: Đỏ ×3, Xanh dương ×3, Xanh lá ×3, ANY ×3.
- Giá trị hiển thị **bằng tiền** = hệ số × Total Bet hiện tại (bet 0.01 → 1.00 / 0.50 / 0.25 / 0.05).
- Ghi chú: "All win in cash is equal to value shown in the 'Paytable'." · "Malfunction voids all pays and plays."
- Màn hình hẹp hơn 425px: cỡ chữ cơ bản 13px (CYR-4113).

### FR-09 — Rules popup
Nội dung: "This is a 3 reels, 1 lines slot game." · HOW TO PLAY (fixed 1 lines, −, +, Spin) · AUTO SPIN FEATURE · GAME OPTION (Exit, Speaker, Game Rules, Bet History, Paytable, Close) · RULES (Malfunction, Payouts, Line wins left→right, only highest winner) · OTHERS (Connection Error, Spacebar).

### FR-10 — Bet History
- Bộ chọn **Date** (mặc định hôm nay, theo GMT+8), bảng cột: **Bet Time, Ticket No., Bet Amount, Profit**; phân trang (Previous / Next, "Page x/y"); xem chi tiết ticket.
- Không có dữ liệu → "No game history."; lỗi kết nối → "Cannot connect to server." + "Try again".

### FR-11 — Xử lý mạng & lỗi
- Mất kết nối → đóng game, thông báo "Connection Error!" / "Network disconnected." (Reload).
- Heartbeat `6` định kỳ (đồng bộ giờ server GMT+8).
- Mã lỗi server hiển thị theo `RES_<code>` (bảng ở mục 4).

---

## 3. Đặc tả trường dữ liệu / thành phần UI (Field Specifications)

| Tên (Label) | Loại UI | Giá trị / Ràng buộc | Mặc định | Ghi chú |
|---|---|---|---|---|
| Balance | Text hiển thị | Format `PTS 500,000,000.00` (phân cách nghìn, 2 số lẻ) | Từ `1001.acct.balance` | Trừ bet ngay khi spin, cộng win sau khi hiện kết quả |
| Total Bet | Text hiển thị + nút −/+ | 13 mức 0.01 → 300 | 0.01 | Thay đổi chỉ khi đang rảnh (idle) |
| Nút − | Button | Giảm 1 mức | — | Không hoạt động ở 0.01 |
| Nút + | Button | Tăng 1 mức | — | Không hoạt động ở 300 |
| Spin | Button | Gửi `4111` | — | Trong lúc quay = Quick stop |
| Turbo | Toggle | On / Off | Off | |
| Auto spin | Option list | 5, 10, 25, 50, 100, ∞ | — | |
| Menu | Button | Mở panel option | — | |
| Total Win | Text hiển thị | `PTS x.xx` | 0.00 | Reset khi bắt đầu ván mới |
| GRAND / MAJOR / MINOR | Text hiển thị | 200–1000× / 75–200× / 25–75× Total Bet (ngẫu nhiên) | — | Xem Q1 |
| History > Date | Date picker | Định dạng `MM/DD/YYYY` | Hôm nay (GMT+8) | |
| Sound | Toggle | On / Off | Theo cookie | |
| Footer ticket | Text | `tnum` ván gần nhất | Trống | |

---

## 4. Business Rules & Validation Messages

| Mã | Thông báo hiển thị | Ngữ cảnh |
|---|---|---|
| RES_11101 / RES_50110 | Insufficient Balance! | Balance < Total Bet |
| RES_1110803 | Bet Request Invalid Total Bet! | totalBet không thuộc danh sách |
| RES_1110801 | Maximum Bet Reached! | Vượt max bet |
| RES_11108 / RES_1110802 | Bet Request Invalid! / Invalid Request! | Request spin sai |
| RES_11103 | Bet Type Temporary Suspend! | Game tạm khóa |
| RES_5 / RES_7 | Need Login! / Session Expired! | Token hết hạn |
| RES_101 | System Maintenance | Bảo trì |
| RES_10110 | Acct Locked! | Tài khoản bị khóa |
| RES_12999 / RES_8888 | Connection timeout / Time Out! | Timeout |
| MSG_SOCKET_ERROR | Connection Error! | Mất WebSocket |
| MSG_KICK_OUT | You have been kick out! | Đăng nhập nơi khác |
| PORTRAIT_HINT | Please switch back to portrait mode to continue the game | Xoay ngang |

**Quy tắc nghiệp vụ:**
- BR-01: Win = Hệ số × Total Bet; chỉ 1 tổ hợp cao nhất trên payline.
- BR-02: Ô trống trên payline → không thắng.
- BR-03: Balance sau ván = Balance trước − Total Bet + totalWin.
- BR-04: Không có Wild / Scatter / Free Games / Buy Feature (`buyFeature: []`).
- BR-05: Big Win popup bị tắt (`USE_BIGWIN_POPUP = false`); win lớn nhất ở game thường là 100× (xem Q5).
- BR-06: Giờ hiển thị và ngày History theo GMT+8.

---

## 5. Lỗi tiềm ẩn phát hiện khi phân tích

| # | Mức | Phát hiện | Bằng chứng |
|---|---|---|---|
| F1 | 🔴 High | Meter Jackpot hiển thị **số ngẫu nhiên tạo ở client** từ pool dummy của game khác (`sRomaII`, "Roma Dummy Jackpot — Testing Only"); giá trị nhảy liên tục, không phải giá trị pool thật | Bundle: hàm khởi tạo `jackpotPoolsInfo` + hàm cập nhật meter `randomRange(min,max) × totalBet`; WebSocket không có frame `JACKPOT_INFO` |
| F2 | 🟡 Medium | Rules **không mô tả Jackpot** (điều kiện trúng, mức trả), **không mô tả ô trống** và quy tắc "Any 3" | `rules.html` |
| F3 | 🟡 Medium | Splash ghi "WIN UP TO 100X" trong khi meter GRAND hiển thị tới 1000× bet | `01_splash.png`, `02_main_game.png` |
| F4 | 🟢 Low | Rules sai ngữ pháp: "This is a 3 reels, **1 lines** slot game", "fixed at **1 lines**" — có sẵn key đúng `HELP_INTRO_REELS_1LINE` / `HELP_ONE_PAY_LINE_EXPLAIN` nhưng không dùng | `rules.html`, `06_rules.png` |
| F5 | 🟢 Low | Response tổ hợp "Any 3" trả `lineWins.symbol = 1` (Đỏ) → nếu chi tiết History dùng trường này có thể hiện nhầm là Đỏ | Frame `4111` với payline `1,3,1` / `2,3,3` / `2,2,1` |
| F6 | 🟢 Low | Text tiếng Việt trong en_US: `HISTORY_JP_TYPE = "Loại Hũ"` | `Language/en_US.json` |
| F7 | 🟢 Low | Lỗi chính tả: "auto spin option is **disable**", "You have been **kick out**", "Acct Status **Inactived**", "Red packet **expried**"; `HELP_GAME_EXIT` chứa ký tự lỗi encoding "EXIT GAME **�** click…" | Locale files |
| F8 | 🟢 Low | Tên game `sGoldenFa` không có trong bảng tên game của `Language/en_US.json` (có s7Dragons, sCaiShen…) → kiểm tra tên hiển thị trong History | `Language/en_US.json` |

---

## 6. Câu hỏi / Làm rõ với PO (Q&A)

| # | Câu hỏi |
|---|---|
| Q1 | Jackpot GRAND/MAJOR/MINOR là jackpot tích lũy (progressive) hay "random multiplier"? Meter có được phép hiển thị số ngẫu nhiên thay đổi liên tục không? Pool dummy `sRomaII` có phải hành vi mong muốn trên Prod? |
| Q2 | Điều kiện trúng từng mức Jackpot là gì (ngẫu nhiên mỗi spin, phụ thuộc bet, hay tổ hợp symbol)? Mức trả = giá trị đang hiện trên meter hay giá trị server quyết định? |
| Q3 | Có cần bổ sung phần Jackpot vào Rules/Paytable không? |
| Q4 | "Any 3" có bao gồm trường hợp 3 Fa cùng màu không (khẳng định chỉ trả mức cao nhất)? |
| Q5 | Big Win popup bị tắt có phải chủ ý? Win 100× (3 Đỏ) chỉ hiển thị ở Total Win? |
| Q6 | Có giới hạn max win / max win ratio không? |
| Q7 | Splash "WIN UP TO 100X" có cần sửa khi có Jackpot? |
| Q8 | Có hỗ trợ đa ngôn ngữ nào (resources khai báo 8–17 ngôn ngữ)? |
