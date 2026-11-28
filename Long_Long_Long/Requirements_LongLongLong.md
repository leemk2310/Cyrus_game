# Long Long Long (sLongX3) — Tài liệu Yêu cầu

| Thông tin | Chi tiết |
|---|---|
| **URL** | https://play-qa.hoyou.xyz/gen3/sLongX3/202611250907/ |
| **Build / VN** | `202611250907` (Gen3, PixiJS, bundle `game.ft7whr.js`) |
| **Môi trường** | QA — WebSocket `wss://wsslot-qa.hoyou.xyz/s` |
| **Tài khoản khi mở link** | Tự đăng nhập tài khoản test (merchant `TEST`, currency **PTS**, balance **500,000,000.00**), có nhãn **DEMO** |
| **Loại game** | Slot **3 cuộn, 1 payline**. Không có Wild, Scatter, Free Games, jackpot hay Buy Feature (theo Rules, Paytable, `4110`) |
| **Ngày phân tích** | 2026-11-28 |
| **Nguồn** | Chơi thật bằng Playwright (iPhone 13), Rules, Paytable, `paytable-rules/config.json`, locale, bundle |

> [!NOTE]
> Ảnh thực tế: `analysis/shots/` (không đẩy lên git). Điểm chưa rõ ở **mục 8**, không tự suy diễn.

## 1. Bố cục

| Khu vực | Thành phần | Vị trí trên canvas (fx, fy) |
|---|---|---|
| Splash | Số build (trên trái), "Long Long Long / DEMO" (trên phải), logo 龙龙龙, "Win Up to 88x of Total Bet", **START**, NEXTSPIN | START (0.5, 0.80) |
| Đầu màn chơi | Logo, bảng trả thưởng rút gọn (x88, x58, x28, ANY x8), ô **Total Win(PTS)** | — |
| Giữa | 3 cuộn đầu rồng | — |
| Thanh số dư | Ví và mức cược | — |
| Điều khiển | Turbo · − · **Spin** · + · Auto · Menu | Turbo (0.134, 0.884) · − (0.297, 0.899) · Spin (0.5, 0.899) · + (0.703, 0.899) · Auto (0.866, 0.884) · Menu (0.933, 0.953) |
| Footer | `MM-DD, HH:mm GMT+8` · `VN: 202611250907` · ticket · "Powered by NEXTSPIN" | — |

Khi đang quay, các nút Turbo, −, +, Auto **bị ẩn** (chỉ còn Spin và Menu).

## 2. Đặt cược

- `4110.setting`: `line 1`, `domination` 15 mức `[0.02, 0.04, 0.06, 0.08, 0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 50, 100, 150, 200]`, `defaultDomination 0.02`, `lineBet [1,2,3]`, `buyFeature []`.
- **Total bet = domination** (`credit: 1`). Request `4111`: `line 1`, `unit = domination = totalBet`, `freeSpin 0`.

## 3. Symbol và trả thưởng

`symbol` trong `4111` có **15 số = 5 hàng × 3 cuộn (row-major)**. **Payline là hàng giữa: index 6, 7, 8** (đã đối chiếu màn hình ở ticket 15001317).

| ID | Symbol | 3 trên payline |
|---|---|---|
| 1 | Rồng vàng | 88 × total bet |
| 2 | Rồng đỏ | 58 × total bet |
| 3 | Rồng xanh lá | 28 × total bet |
| — | ANY (3 rồng bất kỳ, khác màu) | 8 × total bet |
| 0 | Ô trống | Không thắng |

Rules: payline tính từ cuộn trái nhất, chỉ trả mức cao nhất trên payline.

Response ván thắng có thêm `lineWins` (`hits 3`, `win`, `line 1`) và `patternIndexs`.

## 4. Auto và Turbo

- Panel "Number of Auto Spins": 5, 10, 25, 50, 100, ∞, ✕.
- Turbo bật/tắt bằng nút ⚡.

## 5. Menu

Sound, Rules, History, Paytable, ✕. Có thêm **Exit** khi URL có `returnURL` hoặc `exitButton=enable`; popup "Are you sure you want to quit?" (No / Yes).

## 6. Rules (nội dung trong game)

1. 3 cuộn, 1 payline; cược cố định 1 payline.
2. Nút −, +, Spin; Auto 5/10/25/50/100/∞; nút Fast spin; nút dừng Auto.
3. Game option: Exit, Speaker, Game Rules, Bet History, Paytable, Close.
4. Malfunction voids all pays and plays; trả theo paytable; thắng từ cuộn trái nhất; chỉ trả mức cao nhất; "Line win is multiplied by the bet multiplier".
5. Mất mạng thì hiện "Connection Error"; desktop dùng Spacebar để quay / dừng nhanh.

## 7. Quan sát khi khảo sát

| Mã | Quan sát | Bằng chứng |
|---|---|---|
| L1 | **Sau ván thắng, game đứng ở trạng thái chiếu thắng vô thời hạn** (đã chờ 120 s, Turbo tắt và bật): số dư chưa cộng tiền, Turbo/−/+/Auto bị ẩn, không có hướng dẫn. Bấm Spin 1 lần (không gửi `4111`) thì số dư mới cộng | `analysis/shots/30_noturbo_*`, `20_afterwin_*` |
| L2 | Bet History trống dù vừa quay nhiều ván | `analysis/shots/08_history.png` |
| L3 | URL có `returnURL`: Menu có Exit nhưng Rules ẩn dòng "EXIT GAME" | `analysis/shots/17_rules_with_exit.png` |
| L4 | Rules: "the auto spin option is disable" (phải là "disabled") | `analysis/shots/06_rules.png` |
| L5 | Console 403 khi tải `/gen3/resshare/brand_loading/` (`index.html` có `img src` thiếu tên file) | `analysis/raw/console_errors.txt` |
| L6 | Tắt tiếng rồi reload thì âm thanh tự bật lại (xác nhận khi chạy `MENU_TC_003`) | `evidence/Bug/04_L6_MENU_TC_003.webm` |

## 8. Câu hỏi cho PO

1. L1: sau ván thắng có chủ đích bắt người chơi bấm Spin để nhận thưởng không? Nếu có, cần chữ hướng dẫn?
2. L1: khi đang Auto, ván thắng có tự kết thúc không? (kiểm bằng automation)
3. "Line win is multiplied by the bet multiplier": game không có nút chọn bet multiplier (`lineBet [1,2,3]` không hiển thị). Câu này còn đúng không?
4. Rules nói thắng "on adjacent reels, beginning from the left most reel", game chỉ trả khi đủ 3 cuộn. Có cần sửa câu chữ không?
