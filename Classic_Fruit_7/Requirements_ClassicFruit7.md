# Classic Fruit 7 (sClaFruit7) — Tài liệu Yêu cầu

| Thông tin | Chi tiết |
|---|---|
| **URL** | https://play-qa.hoyou.xyz/gen3/sClaFruit7/202611270348/ |
| **Build / VN** | `202611270348` (Gen3, PixiJS, bundle `game.rsHJJb.js`) |
| **Môi trường** | QA — WebSocket `wss://wsslot-qa.hoyou.xyz/s` |
| **Tài khoản khi mở link** | Tự đăng nhập tài khoản test, currency **PTS**, balance **500,000,000.00**, nhãn **DEMO** |
| **Loại game** | Slot **5 cuộn × 3 hàng, 5 payline**, có **Scatter** trả ở vị trí bất kỳ. Không có Wild, Free Games, Buy Feature (theo Rules, Paytable, `4110`) |
| **Ngày phân tích** | 2026-11-28 |
| **Nguồn** | Chơi thật bằng Playwright (iPhone 13, 70 ván), Rules, Paytable, `paytable-rules/config.json`, locale |

## 1. Bố cục

| Khu vực | Thành phần | Vị trí (fx, fy) |
|---|---|---|
| Splash | Build, "Classic Fruit 7 / DEMO", logo, **START**, NEXTSPIN, "Classic • Fruity • Juicy come and win up to 5000X" | START (0.5, 0.737) |
| Đầu màn chơi | Logo, ô **Total Win(PTS)** | — |
| Giữa | Lưới 5 × 3 | — |
| Điều khiển | Turbo · − · **Spin** · + · Auto · Menu | Turbo (0.134, 0.872) · − (0.297, 0.887) · Spin (0.5, 0.884) · + (0.703, 0.887) · Auto (0.866, 0.872) · Menu (0.932, 0.948) |
| Footer | `MM-DD, HH:mm GMT+8` · `VN: 202611270348` · ticket · "Powered by NEXTSPIN" | — |

## 2. Đặt cược

- `4110.setting`: `line 5`, `domination` 15 mức `[0.02 … 200]`, `defaultDomination 0.02`.
- **Total bet = domination × 5**: 0.10, 0.20, 0.30, 0.40, 0.50, 1, 2, 3, 4, 5, 10, 250, 500, 750, 1,000. Mặc định **0.10**.
- Request `4111`: `line 5`, `credit 1`, `unit = domination`, `totalBet`.

## 3. Symbol, payline và trả thưởng

`symbol` trong `4111`: **15 số, 3 hàng × 5 cuộn, xếp theo hàng** (đã đối chiếu màn hình ticket 15001607).

| Payline | Index |
|---|---|
| 1 | Hàng giữa 5, 6, 7, 8, 9 |
| 2 | Hàng trên 0, 1, 2, 3, 4 |
| 3 | Hàng dưới 10, 11, 12, 13, 14 |
| 4 | Chữ V: 0, 6, 12, 8, 4 |
| 5 | Chữ V ngược: 10, 6, 2, 8, 14 |

| ID | Symbol | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| 1 | Seven | — | 100 | 1000 | 5000 |
| 2 | Dưa hấu | — | 50 | 200 | 500 |
| 3 | Nho | — | 50 | 200 | 500 |
| 4 | Mận | — | 20 | 50 | 200 |
| 5 | Cam | — | 20 | 50 | 200 |
| 6 | Chanh | — | 20 | 50 | 200 |
| 7 | Cherry | 5 | 20 | 50 | 200 |
| 8 | Chuông (Scatter) | — | 10 | 50 | 250 |

- Tiền thắng = giá trị × **domination**. Payline tính từ cuộn trái nhất, liền nhau; chỉ trả mức cao nhất mỗi line.
- Scatter đếm trên cả lưới, vị trí bất kỳ (`symbolWins`, `type "S"`).
- Công thức này khớp 70/70 ván thật.

## 4. Auto, Turbo, Menu, Rules

- Auto: 5, 10, 25, 50, 100, ∞, ✕. Turbo ⚡.
- Menu: Sound, Rules, History, Paytable, ✕; Exit khi URL có `returnURL` / `exitButton=enable`.
- Rules: 5 reels 5 lines; HOW TO PLAY; AUTO SPIN; GAME OPTION; SCATTER SYMBOL ("Three or more [chuông] will award the winning"); RULES; OTHERS (Connection Error, Spacebar).
- Paytable: giá trị 8 symbol theo bet hiện tại, sơ đồ 5 payline.
- Ván thắng lớn có hiệu ứng **BIG WIN** đếm tiền; chạm để bỏ qua.

## 5. Quan sát khi khảo sát

| Mã | Quan sát |
|---|---|
| C1 | Console 403 khi tải `/gen3/resshare/brand_loading/` |
| C2 | Bet History trống, không hiện ticket vừa quay (xác nhận ở `HIST_TC_002/003`) |
| C3 | Rules: "the auto spin option is disable" |
| C4 | Hiệu ứng đếm tiền thắng chậm trong môi trường headless (hơn 18 giây cho ván 1.10) |
| C5 | **Sau ván thắng, game đứng ở màn chiếu thắng** (đã chờ 90 giây, Turbo tắt, ticket 15001671): số dư chưa cộng, nút phụ ẩn; bấm Spin (không gửi ván mới) thì cộng. Giống lỗi L1 của Long Long Long |
| C6 | Tắt tiếng rồi reload thì âm thanh tự bật lại (`MENU_TC_003`) |
| C7 | URL có `returnURL`: Rules ẩn dòng "EXIT GAME" (`MENU_TC_008`) |

## 6. Câu hỏi cho PO

0. C5: có chủ đích bắt người chơi bấm Spin để nhận thưởng không?
1. "BIG WIN" bắt đầu từ bội số nào của total bet? (quan sát thấy ở ván 11×)
2. Scatter có trả khi nhiều hơn 5 chuông không?
