# 7 Dragons (s7Dragons) — Tài liệu Yêu cầu (Requirements Specification)

| Thông tin | Chi tiết |
|---|---|
| **URL** | https://play-qa.hoyou.xyz/gen3/s7Dragons/202611190928/ |
| **Build / VN** | `202611190928` (Gen3, PixiJS, bundle `game.uoghCw.js`) |
| **Môi trường** | QA — WebSocket `wss://wsslot-qa.hoyou.xyz/s`, Bet History API `https://lobby-qa.hoyou.xyz/` |
| **Tài khoản khi mở link** | Tự đăng nhập tài khoản test `TESTPLAYERxxx` (merchant `TEST`, currency **PTS**, balance **500,000,000.00**), có nhãn **DEMO**. Mỗi lần mở link là một tài khoản mới |
| **Loại game** | Video slot **5 cuộn × 3 hàng, 243 ways**. Free Games **576 ways** (cuộn 2–4 có 4 hàng). Chọn 1 trong **7 Feature** (rồng) khi kích hoạt Free Games |
| **Nền tảng** | Web, ưu tiên **Mobile Portrait**. Desktop dùng Spacebar |
| **Ngày phân tích** | 2026-11-27 |
| **Nguồn** | Chơi thật bằng Playwright (iPhone 13, ~160 ván, ghi WebSocket), Help (Game Rules), Paytable, `paytable-rules/config.json`, `locale/en_US.json`, `game-locale/en_US.json`, `Language/en_US.json`, bundle game |

> [!NOTE]
> Ảnh chụp thực tế: [analysis/shots/](analysis/shots/). Dữ liệu thô (HTML, locale, bundle, WS): [analysis/raw/](analysis/raw/). Điểm chưa rõ nằm ở **mục 8. Câu hỏi cho PO**, không tự suy diễn.
> **Free Games chưa được kích hoạt trong lần phân tích này** (quay ~160 ván, chưa ra 3 Scatter). Mô tả Free Games lấy từ Help, Paytable và mã game; cần xác nhận lại khi chạy phần Free Game.

---

## 1. Tổng quan

7 Dragons là slot ways 5 cuộn. Thắng khi cùng một symbol xuất hiện trên các cuộn **liền nhau tính từ cuộn 1** (ways, không có payline). **3+ Scatter (đồng xu vàng)** liền nhau từ cuộn 1 trả thưởng theo total bet và kích hoạt **Feature Games**: người chơi chọn 1 trong 7 con rồng, mỗi con là một bộ (số Free Games, các hệ số nhân của Rồng Vàng). Trong Free Games, cuộn 2–4 dài thêm 1 ô (576 ways) và **Rồng Vàng** trên cuộn 2–4 nhân tiền thắng.

### 1.1 Bố cục màn chơi (xem `02_main.png`)

| Khu vực | Thành phần | Vị trí trên canvas (fx, fy) |
|---|---|---|
| Góc trên trái (splash) | Số build `202611190928` | — |
| Góc trên phải | "7 Dragons" + "DEMO" | — |
| Đầu màn hình | Logo 7 DRAGONS, ô **Total Win(PTS)** | — |
| Giữa | Lưới 5 cuộn × 3 hàng | — |
| Thanh số dư | Ví: `PTS 500,000,000.00` · Bet: `PTS 0.60` | — |
| Thanh điều khiển | Turbo ⚡ · − · **Spin** · + · Auto ▶ · Menu ☰ | Turbo (0.134, 0.874) · − (0.294, 0.874) · Spin (0.5, 0.891) · + (0.705, 0.874) · Auto (0.866, 0.871) · Menu (0.93, 0.948) |
| Footer | `MM-DD, HH:mm GMT+8` · `VN: 202611190928` · ô ticket · "Powered by NEXTSPIN" | — |

Splash: logo, dòng "WIN UP TO 40X MULTIPLIER OF TOTAL WIN", nút **START** (0.5, 0.825), logo NEXTSPIN.

## 2. Đặt cược

- `4110.setting`: `line 243`, `domination` 15 mức `[0.02, 0.04, 0.06, 0.08, 0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 50, 100, 150, 200]`, `defaultDomination 0.02`, `lineBet [1,2,3]`, `defaultLineBet 1`, `waysCredit [25,30]`, `buyFeature []` (không có Buy Feature).
- **Total bet = domination × 30 credit.** Request `4111` gửi `credit:30`, `unit = domination`, `totalBet`.
- 15 mức bet hiển thị (đã bấm + đủ 15 lần): **0.60 · 1.20 · 1.80 · 2.40 · 3.00 · 6.00 · 12.00 · 18.00 · 24.00 · 30.00 · 60.00 · 1,500.00 · 3,000.00 · 4,500.00 · 6,000.00**. Mặc định 0.60. Bấm + ở 6,000 thì vẫn là 6,000.
- Từ 60.00 nhảy thẳng lên 1,500.00 (×25) — **đúng game design** (PO xác nhận, Q1).
- **Không có line bet**: game tính thắng theo ways (Paytable trang 3, 243/576 Ways). `lineBet` và `waysCredit` trong `4110` không dùng trên UI (PO, Q2).

## 3. Symbol và bảng trả thưởng

### 3.1 Mã symbol trong `symbol` (đã đối chiếu với màn hình)

`symbol` trong `4111` có **20 số, xếp theo hàng (row-major) 4 hàng × 5 cuộn**: index `0–4` là hàng 0 (ẩn ở base game, chỉ dùng cho hàng thêm ở cuộn 2–4 trong Free Games), `5–9` hàng trên, `10–14` hàng giữa, `15–19` hàng dưới. Cuộn = `index % 5`.

| ID | Symbol | 3 | 4 | 5 | Ghi chú |
|---|---|---|---|---|---|
| 13 | Scatter (đồng xu vàng) | 2× | 5× | 20× | **× total bet**, đếm cuộn liền nhau từ cuộn 1, ở vị trí bất kỳ. **Xuất hiện trên cả 5 cuộn** (PO, Q8) |
| 1 | Wild (7 rồng màu) | 50 | 100 | 1000 | Thay mọi symbol trừ Scatter và Rồng Vàng. **Wild không có giá trị trả riêng** (PO, Q3) — số 50/100/1000 trong `config.json` không dùng. **Có hệ số nhân ở base game** (PO, Q7) |
| 2 | Phượng hoàng | 50 | 100 | 1000 | |
| 3 | Sư tử | 35 | 100 | 800 | |
| 4 | Cá chép | 30 | 100 | 800 | |
| 5 | Rùa | 20 | 50 | 300 | |
| 6 | Bao lì xì | 15 | 35 | 300 | |
| 7 | A | 10 | 30 | 200 | |
| 8 | K | 10 | 20 | 200 | |
| 9 | Q | 10 | 15 | 100 | |
| 10 | J | 10 | 15 | 100 | |
| 11 | 10 | 5 | 15 | 100 | |
| 12 | 9 | 5 | 10 | 100 | |

Giá trị symbol thường là **credit**; tiền thắng = giá trị × domination × số ways × hệ số nhân. Ví dụ Paytable ở bet 0.60 (domination 0.02): Phượng hoàng 3 = 1.00, 4 = 2.00, 5 = 20.00; Scatter 3 = 1.20, 4 = 3.00, 5 = 12.00.

Đã kiểm chứng trên ván thật (ticket 14999463, bet 0.60): Cá ×3 trên cuộn 1–3 với 1 Wild ở cuộn 2, `multiplier:3` → 30 × 0.02 × 1 way × 3 = **1.80** = `totalWin`.

### 3.2 Luật ways
- Thắng tính từ cuộn 1, trên các cuộn liền nhau, trái sang phải. Ways win cộng dồn.
- Paytable chỉ có mức 3/4/5 symbol. Sơ đồ "2 OF KIND" trong mục Ways: **bỏ qua, không kiểm tra** (PO, Q4).
- Wild ở base game có hệ số nhân (PO, Q7): win = giá trị × domination × ways × `multiplier`. Khoảng giá trị hệ số chưa có tài liệu, ghi nhận khi test.
- Response: `wayWins[] = {symbol, hits, win, box[], wilds, multiplier, wildWin[], ways}`; `featureResults.multiplierList = {multiplier, win}`.

### 3.3 Big Win / Mega Win
- `winLevel`: thắng > **10×** total bet → Big Win; > **20×** → Mega Win (có animation, Space để tua nhanh).

## 4. Feature Games (Free Games)

### 4.1 Kích hoạt
- **3 Scatter trở lên trên các cuộn liền nhau tính từ cuộn 1** ("Feature is won with any Scatter win"). Scatter đồng thời được trả 2/5/20 × total bet.
- Không có Buy Feature (`buyFeature: []`).

### 4.2 Màn chọn rồng (FeatureSelection)
- 7 ô `box_dragon_0..6`. **Người chơi bắt buộc phải chọn**, không có cơ chế tự chọn (PO, Q6; khớp mã game).
- Client gửi lệnh **`999`** `{gameCode, totalBet, fgOptnNo, sessionId}`, `fgOptnNo` = index ô (0–6). Response `featureGame` có `playerInput`, `featureId`, `featureFreeSpin`, `featureMultiply`.

| Ô | Rồng (Paytable) | Free Games | Hệ số nhân Rồng Vàng |
|---|---|---|---|
| 0 | Bạc | 25 | 2, 3, 5 |
| 1 | Đỏ | 20 | 3, 5, 8 |
| 2 | Đen | 15 | 5, 8, 10 |
| 3 | Tím — **Mystery Choice Random** | ngẫu nhiên trong các bộ trên | "A multiplier from the awarded set" |
| 4 | Xanh dương | 13 | 8, 10, 15 |
| 5 | Vàng | 10 | 10, 15, 30 |
| 6 | Xanh lá | 6 | 15, 30, 40 |

Mystery: mã client chọn ngẫu nhiên một trong các ô 0, 1, 2, 4, 5, 6 khi chạy mock. Trên server thật, kết quả do server trả trong `featureFreeSpin` / `featureMultiply`.

### 4.3 Trong Free Games
- Cuộn 2, 3, 4 dài thêm 1 ô → **576 ways** (3×4×4×4×3). Hàng thêm dùng index 0–4 của `symbol`.
- **Rồng Vàng** chỉ xuất hiện trên cuộn 2–4, thay mọi symbol trừ Scatter. Nếu 1+ Rồng Vàng tham gia một ways win thì win đó nhân với hệ số của bộ đã chọn (Rules ghi chung "1, 2, 3, 5, 8, 10, 15, 30 or 40").
- Total bet giữ nguyên như ván kích hoạt; ván Free Game không trừ tiền (`freeSpin:1` trong request).
- Feature có thể **kích hoạt lại** trong lúc chơi Free Games (PO, Q5): ra 3+ Scatter từ cuộn 1 thì Feature vẫn kích hoạt và **hiện lại màn chọn rồng** như bình thường. **Không giới hạn số lần** kích hoạt lại.
- Response có `freeGame {spins, currSpin, fgTotalGain, multiples, currMutiply}`, `fgRemainGame`, `gameStatus` (653 = FreeGame, 654 = Normal).
- Kết thúc: popup **Total Win** của Free Games (`SFX_FG_END`); khi đang Auto, popup tự đóng sau 3 s.

### 4.4 Thoát giữa chừng / Resume
- `4110` có `freeSpinUncompleted`, `remainingCount`. Khi vào lại game còn Free Games dở dang, hiện popup **"Please continue with the remaining Free Spins."** với nút **Start**.

## 5. Auto Spin & Turbo

- Panel **"Number of Auto Spins"**: **5 · 10 · 25 · 50 · 100 · ∞** và ✕.
- Không đủ tiền cho một lần quay → popup "Insufficient Balance!".
- Turbo (Fast Spin) bật/tắt bằng ⚡. Có popup gợi ý "Would you like to turn on fast autospin?" (TURBO_HINT).
- Auto dừng khi có lỗi (`onErrorPushEvent → stopAutoSpin`). Kích hoạt Feature trong lúc Auto: Auto dừng ở màn chọn rồng, người chơi phải tự chọn (PO, Q6).

## 6. Menu & các trang thông tin

- Menu "Select Your Option": **Sound · Rules · History · Paytable · ✕** — vị trí (0.166 / 0.334 / 0.5 / 0.666 / 0.832, 0.914).
- **Exit**: chỉ hiện khi URL có `exitButton=enable` hoặc `returnURL=`. Popup "Quit Game — Are you sure you want to quit?" với **Cancel / Quit**.
- **Sound**: `AppConfig.SKIP_SOUND_COOKIE_SAVE = true` → không lưu cookie `sound` (giống Golden Fa).
- **Rules** (GAME RULES, HTML overlay, cuộn được): Ways 243/576, How to play, Auto spin, Game option, Rules, Wild, Scatter, Others (Connection Error, Spacebar).
- **Paytable** (HTML overlay): Symbol Payout Values, Special Symbol, Free Games, Feature Games (7 rồng), Base & Feature Reels, 243 Ways, 576 Ways.
- **Bet History** (HTML overlay): ô Date (mặc định hôm nay), cột Bet Time / Ticket No. / Bet Amount / Profit.

## 7. Mạng & phiên

- Lệnh WS: `1001` login, `4110` game info, `4111` spin, `999` chọn feature, `6` heartbeat ~30 s (trả `timeZone:"+0800"`).
- Mất kết nối → popup **"Connection Error!"**, bấm để reload.
- Mã lỗi `RES_*` trong `Language/en_US.json` (Insufficient Balance 11101/50110, Session Expired 7, Maintenance 101, Maximum Bet Reached 1110801…).

## 8. Câu hỏi cho PO / phát hiện cần xác nhận

PO trả lời ngày 2026-11-27.

| # | Câu hỏi / phát hiện | Trả lời PO | Xử lý trong TC |
|---|---|---|---|
| Q1 | Mức bet nhảy từ 60.00 lên 1,500.00 (domination 2 → 50). | Đúng game design. | SD7_BET_TC_010: kỳ vọng 1,500.00 |
| Q2 | `lineBet [1,2,3]`, `waysCredit [25,30]` có trong setting nhưng UI không dùng. | Game tính thắng theo ways (Paytable trang 3), không có line bet. | Không cần TC lineBet |
| Q3 | Wild có 50/100/1000 trong `config.json` nhưng Paytable không in. | Wild không có giá trị. | SD7_PT_TC_009, SD7_WILD_TC_008 |
| Q4 | Sơ đồ Ways có "2 OF KIND". | Bỏ qua. | SD7_PT_TC_007 không kiểm tra "2 OF KIND"; SD7_PAY_TC_008 theo Paytable 3/4/5 |
| Q5 | Retrigger trong Free Games. | Vẫn kích hoạt, hiện màn chọn rồng bình thường, không giới hạn số lần. | SD7_FG_TC_018, SD7_FG_TC_025 |
| Q6 | Auto / màn chọn rồng có tự chọn không? | Người chơi phải chọn, không có tự chọn. | SD7_FG_TC_011, SD7_AUTO_TC_010 |
| Q7 | Wild ở base game có `multiplier:3` (ticket 14999463). | Wild có hệ số nhân ở base game. | SD7_WILD_TC_004 |
| Q8 | Rules đặt "Appears on reels 2, 3 and 4 only" trong mục SCATTER. | Scatter xuất hiện trên tất cả các cuộn. | SD7_RULES_TC_005 (note FAIL), SD7_SCAT_TC_007 |
| Q9 | Paytable nhắc "bought game". | Bỏ qua. | SD7_PT_TC_008 không kiểm tra câu này |
| Q10 | Lỗi ngữ pháp trong Rules / Paytable. | Note FAIL trong TC, QC check lại và log bug khi test. | SD7_PT_TC_008, SD7_RULES_TC_006 (note FAIL) |
| Q11 | Rules không mô tả Feature Games. | Rules theo game master, không update. | SD7_RULES_TC_004 → Out of scope |
| Q12 | Icon trong Rules khác nút thật. | Note FAIL trong TC, QC check lại và log bug sau. | SD7_RULES_TC_007 (note FAIL) |

Phát hiện khác (chưa hỏi PO):

| # | Phát hiện | Nguồn |
|---|---|---|
| D1 | **Bet History trống** sau khi quay (ticket 14999566, 14999567). Request `https://lobby-qa.hoyou.xyz//betHistoryDetail.action…` (thừa `/`) bị chặn CORS (không có `Access-Control-Allow-Origin`); gọi trực tiếp → Cloudflare **403**. Có thể cùng nguyên nhân với GFA_HIST_TC_002 (Golden Fa). | Console, network |
| D2 | Client có đoạn debug tự cộng 6 free spin khi thắng (`this.yd && totalWin>0 && random → freeGame.spins=6`). `yd` luôn false (code chết) — đề nghị xóa khỏi bản release. | bundle |
| D3 | `AppConfig.SKIP_SOUND_COOKIE_SAVE = true` → tắt tiếng không được nhớ sau reload (giống bug MENU_TC_003/004 của Golden Fa). | bundle |
