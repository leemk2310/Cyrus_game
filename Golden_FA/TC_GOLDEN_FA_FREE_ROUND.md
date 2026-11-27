# Golden Fa (sGoldenFa) — Free Round: Phân tích & Test Cases

| Thông tin | Chi tiết |
|---|---|
| **URL** | https://play-qa.hoyou.xyz/gen3/sGoldenFa/202611160824/ |
| **Build** | `202611160824` |
| **Ngày tạo** | 2026-11-26 |
| **Liên quan** | [Requirements_GoldenFa.md](Requirements_GoldenFa.md) · [TC_GOLDEN_FA.md](TC_GOLDEN_FA.md) · [AUTOMATION_TC_GOLDEN_FA.md](AUTOMATION_TC_GOLDEN_FA.md) |
| **Format TC ID** | `GFA_FR_TC_<NNN>` |

---

## 0. Kết quả đọc phần Help (Rules)

Phần Help ("GAME RULES") và Paytable của Golden Fa **không có mục Free Game / Free Spin / Free Round nào** (tìm "free" trong `rules.html` = 0 kết quả):

| Kiểm tra | Kết quả |
|---|---|
| Rules có mục Free Games / Scatter / Buy Free Game | ❌ Không có |
| Server `4110.setting.buyFeature` | `[]` — không có Buy Free Game |
| Symbol của game | Chỉ có Fa Đỏ / Xanh dương / Xanh lá + ô trống; `SymbolScatter = -1` (không tồn tại) |
| Locale `HELP_BUYFREEGAME_*`, `MSG_FREESPIN_POPUP` | Là text dùng chung của nền tảng, **không được dùng** trong Rules của Golden Fa |

👉 Golden Fa **không có Free Game do quay trúng**. Tính năng "free" duy nhất trong game là **Free Round**: lượt quay miễn phí do nhà điều hành (operator) tặng qua hệ thống bonusing. Tài liệu này đặc tả và test **Free Round**, dựa trên logic trong bundle game và việc chạy thật với server giả lập. Free Round chưa được mô tả trong Help (xem FRF1).

---

## 1. Requirement tái dựng — Free Round

### 1.1 Luồng chính (State Transition)

```
[Operator tặng N Free Round]
        │  4110 trả gameStatus=652, freeRoundResponse{freeRoundTotalGain=N, currRound=k, accmWin}, resumeLineBet=<bet>
        ▼
[Vào game] ──► Popup "You have <N-k> Free Rounds" [Confirm]
        │  Confirm
        ▼
[Free Round đang chạy] — bet khóa = resumeLineBet, tự quay (auto) N-k lượt,
        │  mỗi spin gửi freeRound=1, KHÔNG trừ balance, thắng cộng vào balance & accmWin
        │  sự kiện freeRoundBarUpdate{freeRounds: còn lại, winAmount: accmWin}
        ▼  currRound == freeRoundTotalGain
[Kết thúc] ──► Popup "Congratulations! You have completed N Free Rounds. Your Total Winning is <accmWin>" [Confirm]
        │  freeRoundBarVisibility{show:false}, isFreeround=false
        ▼
[Game thường] — gameStatus=654, bet trở lại danh sách thường, spin trừ tiền bình thường
```

### 1.2 Quy tắc chi tiết (từ bundle `game.fQMSK1.js`)

| # | Quy tắc | Bằng chứng |
|---|---|---|
| FR-R1 | Free Round kích hoạt khi `4110` trả `gameStatus = 652` (FreeRound) kèm `freeRoundResponse` | `onGameResume`: `s.gameStatus===FreeRound && this.cT()` |
| FR-R2 | Popup "You have **N** Free Rounds" với N = `freeRoundTotalGain − currRound`, nút **Confirm** | `FreeRoundPopups.showActive` |
| FR-R3 | Sau Confirm: bật chế độ Free Round, tự động quay **N** lượt (không cần bấm Spin) | `ACTIVE_AUTO_SPIN, s, true` |
| FR-R4 | Mức cược = `resumeLineBet` từ server, không đổi được bằng −/+ | getter `unit` / `selectedDenomination` |
| FR-R5 | Request spin có `freeRound: 1` khi `currRound < freeRoundTotalGain` | `spinLineGameRequest` |
| FR-R6 | Client **không trừ balance** khi spin Free Round; không chặn khi balance < bet | `isFreeround \|\| useBalance(...)`; kiểm tra `RES_11101` bỏ qua khi `isFreeround` |
| FR-R7 | Thanh Free Round (do script bonusing vẽ) nhận `freeRoundBarUpdate {freeRounds, winAmount}`; số lượt giảm khi bắt đầu mỗi spin, winAmount = `accmWin` | `dispatchFreeRoundBarUpdate` |
| FR-R8 | Khi `currRound == freeRoundTotalGain`: ẩn thanh (`freeRoundBarVisibility false`), popup "Congratulations!…Your Total Winning is <accmWin>", về game thường | `FreeRoundPopups.showEnd` |
| FR-R9 | Vào lại game giữa chừng (currRound = k > 0): popup hiện số lượt còn lại, accmWin tiếp tục từ giá trị cũ | `onActive` |
| FR-R10 | `4110` trả `code = 20689`: còn Free Round chưa dùng ở **game khác** → popup "Attention! You have N unclaimed Free Rounds in <game>, please continue…" → Confirm đóng cửa sổ; nút −/+ bị vô hiệu | `requestGameSettings`, `canIncreaseDenomination` |
| FR-R11 | Nhận Free Round khi đang chơi (sự kiện `freeRoundClaimed` từ bonusing, đúng `gameCode`): game gọi lại `4110` và hiện popup kích hoạt | `registerFreeRoundsEvent` |
| FR-R12 | Icon bonusing bị khóa (`bonusingIconInteraction false`) trong suốt Free Round, mở lại sau khi kết thúc | `dispatchBonusingIconInteraction` |

### 1.3 Phát hiện khi phân tích Free Round

| # | Mức | Phát hiện | Bằng chứng |
|---|---|---|---|
| FRF1 | 🟡 Medium | Help/Rules **không mô tả Free Round** (cách nhận, bet cố định, không trừ tiền, cách cộng thưởng) | `rules.html` |
| FRF2 | 🟡 Medium | Ngay sau khi hiện popup "You have N Free Rounds" (trước khi bấm Confirm), game phát `bonusingIconInteraction {enabled:true}` → icon bonusing có thể bấm được trong lúc Free Round đang chờ, trái FR-R12 | Event log khi chạy mock (lặp lại 3/3 lần) |
| FRF3 | 🟢 Low | Popup kết thúc ghi "**PTS2.50**" — thiếu khoảng trắng giữa đơn vị và số tiền (thanh balance ghi "PTS 1,002.50") | Ảnh `screenshots/10_free_round_end_popup.png` |
| FRF4 | 🟢 Low | Thanh Free Round do script bonusing `https://www.socialbonusing.com/.../loader.js` vẽ; trên QA script này **không tải** (HEAD check thất bại) → người chơi không thấy thanh số lượt còn lại | `#bonus-loader` không tồn tại, `#bonusing-api-container` rỗng |
| FRF5 | 🟢 Low | Bundle còn code debug: cờ nội bộ có thể **tự chèn 6 free game giả** vào response thắng (ngẫu nhiên 50%) và danh sách response mock. Hiện cờ luôn tắt — đề xuất xóa khỏi bản Prod | Hàm `spinLineGameRequest` |

### 1.4 Câu hỏi cho PO

| # | Câu hỏi |
|---|---|
| FQ1 | Free Round có phải tính năng "Free game" mà team muốn test không? (game không có Free Game trong Help) |
| FQ2 | Thắng trong Free Round có cộng thẳng vào balance (cash) hay có điều kiện cược (wagering)? |
| FQ3 | Có được bấm Stop để tạm dừng auto Free Round không? Nếu tạm dừng, có nút để chơi tiếp lượt Free Round không? |
| FQ4 | Free Round hết hạn giữa chừng thì hiển thị gì? (bundle có `isFreeroundExpired` nhưng không có text riêng) |
| FQ5 | Trên QA, cách nào tặng Free Round cho tài khoản test (công cụ admin / API bonusing)? Cần để chạy nhóm test `@live` của Free Round |

---

## 2. Test Cases — Free Round

> Cột **Auto** chỉ ra spec tự động hóa tương ứng (xem [AUTOMATION_TC_GOLDEN_FA.md](AUTOMATION_TC_GOLDEN_FA.md)). `@mock` = chạy với server giả lập (Playwright `routeWebSocket`), `@live` = cần Free Round thật trên QA.

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Test Data | Priority | Automatable | Auto Type | Tags |
|---|---|---|---|---|---|---|---|---|---|---|
| GFA_FR_TC_001 | FR | Popup kích hoạt khi vào game có Free Round | Tài khoản được tặng 3 Free Round, bet 0.50 | 1. Mở game<br>2. Bấm START | 1. `4110` trả `gameStatus:652`, `freeRoundResponse.freeRoundTotalGain:3`, `currRound:0`<br>2. Popup "You have **3** Free Rounds" + nút Confirm; sự kiện `freeRoundBarUpdate {freeRounds:3, winAmount:0}`, `freeRoundBarVisibility {show:true}` | total 3, bet 0.50, balance 1,000.00 | Critical | Yes | UI | @Smoke @CriticalPath |
| GFA_FR_TC_002 | FR | Không tự quay trước khi Confirm | Popup kích hoạt đang hiện | 1. Không bấm gì trong 10 giây | 1. Không gửi `4111` nào | — | High | Yes | UI | @Regression |
| GFA_FR_TC_003 | FR | Confirm → tự quay đủ số lượt | Popup kích hoạt 3 lượt | 1. Bấm Confirm | 1. Tự gửi đúng **3** request `4111`, không cần bấm Spin; không có request thứ 4 | total 3 | Critical | Yes | UI | @CriticalPath |
| GFA_FR_TC_004 | FR | Request spin đánh dấu Free Round | Đang chạy Free Round | 1. Kiểm tra từng request `4111` | 1. Mỗi request có `freeRound:1`, `totalBet:0.5`, `domination:0.5`, `line:1` | bet 0.50 | Critical | Yes | API | @CriticalPath |
| GFA_FR_TC_005 | FR | Bet khóa theo Free Round | Free Round bet 0.50, bet thường trước đó 0.01 | 1. Vào game, Confirm<br>2. Bấm + và − trong lúc Free Round | 1. Bet hiển thị `PTS 0.50`<br>2. Bet không đổi; request vẫn `totalBet:0.5` | resumeLineBet 0.5 | High | Yes | UI | @Regression |
| GFA_FR_TC_006 | FR | Không trừ balance | Balance 1,000.00 | 1. Chạy hết 3 Free Round không thắng | 1. Balance vẫn `PTS 1,000.00` sau mỗi lượt | 3 lượt thua | Critical | Yes | UI | @CriticalPath |
| GFA_FR_TC_007 | FR | Đếm lượt còn lại | Free Round 3 lượt | 1. Theo dõi `freeRoundBarUpdate` | 1. `freeRounds` giảm 3 → 2 → 1 → 0 theo từng spin | — | High | Yes | UI | @Regression |
| GFA_FR_TC_008 | FR | Cộng dồn tiền thắng | Lượt 2 thắng Any 3 (5 × 0.50) | 1. Chạy 3 lượt | 1. `winAmount` = 0 → 0 → 2.50 → 2.50; balance cuối = 1,002.50 | Lượt 2 payline `[1,3,1]`, win 2.50 | Critical | Yes | UI | @CriticalPath |
| GFA_FR_TC_009 | FR | Popup kết thúc | Đã chạy hết 3 lượt, tổng thắng 2.50 | 1. Quan sát sau lượt cuối | 1. Popup "Congratulations! You have completed **3** Free Rounds. Your Total Winning is **PTS 2.50**" + Confirm; `freeRoundBarVisibility {show:false}` | accmWin 2.50 | Critical | Yes | UI | @CriticalPath |
| GFA_FR_TC_010 | FR | Định dạng tiền trong popup kết thúc (FRF3) | Như TC_009 | 1. Đọc dòng số tiền | 1. Có khoảng trắng "PTS 2.50" — hiện tại **FAIL** ("PTS2.50") | — | Low | Partial | UI | @Content |
| GFA_FR_TC_011 | FR | Về game thường sau Free Round | Đã Confirm popup kết thúc | 1. Bấm Spin | 1. Request `4111` **không** có `freeRound`; balance bị trừ bet; −/+ dùng được lại | Bet 0.50 | Critical | Yes | UI | @CriticalPath |
| GFA_FR_TC_012 | FR | Vào lại giữa chừng (resume) | Đã dùng 1/3 lượt, accmWin 0.50 | 1. Mở lại game, bấm START | 1. Popup "You have **2** Free Rounds"; `freeRoundBarUpdate {freeRounds:2, winAmount:0.5}`; Confirm → quay đúng 2 lượt | currRound 1, accmWin 0.5 | Critical | Yes | UI | @CriticalPath |
| GFA_FR_TC_013 | FR | Chỉ còn 1 lượt | currRound 4 / total 5 | 1. Vào game, Confirm | 1. Popup "You have **1** Free Rounds"; quay 1 lượt rồi hiện popup kết thúc "completed **5** Free Rounds" | total 5, currRound 4 | High | Yes | UI | @Boundary |
| GFA_FR_TC_014 | FR | Free Round khi balance = 0 | Balance 0.00 | 1. Vào game, Confirm | 1. Không hiện "Insufficient Balance!"; 3 lượt vẫn quay | balance 0 | Critical | Yes | UI | @Boundary |
| GFA_FR_TC_015 | FR | Có Free Round ở game khác (code 20689) | Server trả `4110 code:20689`; bonusing trả 4 lượt ở "7 Dragons" | 1. Mở Golden Fa<br>2. Bấm Confirm | 1. Popup "Attention! You have **4** unclaimed Free Rounds in **7 Dragons**, please continue to complete your Free Rounds."<br>2. Cửa sổ game đóng | remainRound 4, gameName "7 Dragons", gameCode s7Dragons | High | Yes | UI | @Regression |
| GFA_FR_TC_016 | FR | Nhận Free Round khi đang chơi | Đang ở màn chơi thường | 1. Bonusing phát `freeRoundClaimed {gameCode:"sGoldenFa"}` | 1. Game gửi lại `4110`; hiện popup "You have **3** Free Rounds"; Confirm → quay 3 lượt `freeRound:1` | gameCode sGoldenFa | High | Yes | UI | @Regression |
| GFA_FR_TC_017 | FR | Bỏ qua sự kiện của game khác | Đang ở màn chơi thường | 1. Bonusing phát `freeRoundClaimed {gameCode:"s7Dragons"}` | 1. Không gửi lại `4110`, không hiện popup | gameCode s7Dragons | Medium | Yes | UI | @Negative |
| GFA_FR_TC_018 | FR | Khóa icon bonusing (FRF2) | Popup kích hoạt đang hiện | 1. Theo dõi `bonusingIconInteraction` từ lúc hiện popup tới khi kết thúc Free Round | 1. Chỉ có `enabled:false` cho tới popup kết thúc — hiện tại **FAIL** (có `enabled:true` ngay sau popup kích hoạt) | — | Medium | Yes | UI | @Regression |
| GFA_FR_TC_019 | FR | Mở lại icon bonusing khi kết thúc | Free Round đã kết thúc | 1. Theo dõi sự kiện | 1. `bonusingIconInteraction {enabled:true}` sau popup kết thúc | — | Medium | Yes | UI | @Regression |
| GFA_FR_TC_020 | FR | Ticket Free Round trong History | Đã chơi Free Round thật trên QA | 1. Menu > History | 1. Các ván Free Round có Bet Amount 0.00 (hoặc nhãn Free Round theo PO), Profit = tiền thắng | — | High | Partial | UI | @live |
| GFA_FR_TC_021 | FR | Server từ chối freeRound=1 khi không có Free Round | Tài khoản không có Free Round | 1. Sửa request `4111` thêm `freeRound:1` | 1. Server từ chối hoặc vẫn trừ tiền bình thường; không được quay miễn phí | `freeRound:1` | Critical | Yes | API | @Security @live |
| GFA_FR_TC_022 | FR | Mất mạng giữa Free Round | Đang ở lượt 2/3 | 1. Ngắt mạng sau request lượt 2<br>2. Bật lại, Reload | 1. Báo "Connection Error!"<br>2. Resume đúng số lượt còn lại theo server, không mất lượt, không trừ tiền | — | High | Partial | UI | @Network @live |
| GFA_FR_TC_023 | FR | Help mô tả Free Round (FRF1) | — | 1. Mở Rules | 1. Có mục mô tả Free Round — hiện tại **FAIL** | — | Medium | Yes | UI | @Content |
| GFA_FR_TC_024 | FR | Free Round trên desktop | Chrome 1920×1080 | 1. Thực hiện TC_001 → TC_009 trên desktop | 1. Popup và luồng giống mobile | 1920×1080 | Medium | Yes | UI | @Desktop |

### Self-Quality Gate
- ✅ 24 TC, ID duy nhất `GFA_FR_TC_001–024`; bước ↔ kết quả tương ứng; dữ liệu cụ thể (số lượt, bet, accmWin, payload)
- ✅ Bao phủ: Happy path, resume, biên (1 lượt, balance 0), negative (20689, sự kiện game khác, giả mạo `freeRound:1`), mạng, nội dung
- ⚠️ TC_020–022 cần Free Round thật trên QA (FQ5)
