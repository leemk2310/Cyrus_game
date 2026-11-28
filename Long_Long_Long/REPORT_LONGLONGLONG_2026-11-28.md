# Long Long Long (sLongX3) — Báo cáo kết quả Automation

| | |
|---|---|
| Build | 202611250907 |
| Thời gian chạy | 2026-11-28 (5 lượt) |
| Công cụ | Playwright 1.49.1 + TypeScript, Chromium; mobile iPhone 13 và desktop 1920×1080 |
| Môi trường | Server QA `wss://wsslot-qa.hoyou.xyz/s` (live) và mock WebSocket server (mock) |
| Yêu cầu / TC | `Requirements_LongLongLong.md`, `TC_LONGLONGLONG.md` |
| Chi tiết từng TC | `TC_LONGLONGLONG_STATUS.xlsx` |
| Video bug | `evidence/Bug/` (danh sách trong `index.md`) |
| Log 150 ván PAY | `evidence/PAY_oracle_150_spins_2026-11-28.csv` |

Game chưa từng được test manual. Tài liệu yêu cầu và TC được viết từ khảo sát tự động, **chưa được QC duyệt**.

## 1. Tóm tắt

- **80 TC**

  | PASS | DEFECT MỚI | FAIL (cần PO) | CHƯA KIỂM CHỨNG |
  |---|---|---|---|
  | 69 | 7 | 1 | 3 |

- **PASS trên mock chỉ chứng minh client xử lý đúng**, không chứng minh server.
- **Server QA trả thưởng đúng 150/150 ván thật** và số dư liên tục. Tuy vậy chỉ gặp thắng loại ANY (22 ván): **3 rồng cùng màu (88× / 58× / 28×) chưa được kiểm trên server**.
- Hai vấn đề mức **cao**: ván thắng không tự kết thúc (L1) và Bet History không hoạt động (L2).

## 2. Kết quả theo module

| Module | PASS | DEFECT MỚI | FAIL | CHƯA KIỂM CHỨNG | Tổng |
|---|---|---|---|---|---|
| LOAD | 6 | 0 | 0 | 0 | 6 |
| BET | 8 | 0 | 0 | 0 | 8 |
| SPIN | 10 | 1 | 0 | 0 | 11 |
| PAY | 4 | 0 | 0 | 3 | 7 |
| AUTO | 9 | 0 | 0 | 0 | 9 |
| TURBO | 3 | 0 | 0 | 0 | 3 |
| MENU | 7 | 2 | 0 | 0 | 9 |
| PT | 6 | 0 | 0 | 0 | 6 |
| RULES | 2 | 1 | 1 | 0 | 4 |
| HIST | 2 | 2 | 0 | 0 | 4 |
| NET | 5 | 0 | 0 | 0 | 5 |
| DEV | 4 | 1 | 0 | 0 | 5 |
| SEC | 3 | 0 | 0 | 0 | 3 |
| **Tổng** | **69** | **7** | **1** | **3** | **80** |

## 3. Danh sách lỗi

| # | Mức đề xuất | TC | Mô tả | Ghi chú |
|---|---|---|---|---|
| 01 (L1) | **Cao** | SPIN_TC_009 | Sau ván thắng khi quay tay, game đứng ở màn chiếu thắng: **số dư chưa cộng**, nút −/+/Turbo/Auto ẩn, không có chữ hướng dẫn. Phải bấm Spin (không gửi ván mới) mới nhận thưởng | Tái hiện trên server thật, chờ 120 s, Turbo tắt và bật (ảnh `01b`). **Auto không bị** (AUTO_TC_009). Cần PO xác nhận có phải thiết kế |
| 02 (L2) | **Cao** | HIST_TC_002 | Bet History không hiện ticket vừa quay (15001599) | Server thật |
| 03 (L2) | **Cao** | HIST_TC_003 | Request `//betHistoryDetail.action` (thừa `/`) thất bại `net::ERR_FAILED` | Nguyên nhân của lỗi 02; cùng lỗi với 7 Dragons |
| 04 (L6) | Trung bình | MENU_TC_003 | Tắt tiếng rồi reload thì âm thanh tự bật lại | Cùng lỗi với 7 Dragons và Golden Fa |
| 05 (L3) | Thấp | MENU_TC_008 | URL có `returnURL`: Menu có Exit nhưng Rules ẩn dòng "EXIT GAME" | Cùng lỗi với 7 Dragons và Golden Fa |
| 06 (L4) | Thấp | RULES_TC_003 | Rules: "the auto spin option is disable" | |
| 07 (L5) | Thấp | DEV_TC_005 | Console 403 khi tải `/gen3/resshare/brand_loading/` | `index.html` có `img src` thiếu tên file |
| 08 (Q3) | Cần PO | RULES_TC_004 | Rules ghi "Line win is multiplied by the bet multiplier" nhưng giao diện không có chọn bet multiplier | @Clarify |

Lỗi 03, 04, 05, 07 xuất hiện ở nhiều game: nên báo cho nhóm nền tảng một lần.

## 4. UI và gameplay (trọng tâm yêu cầu)

| Chức năng trong Rules / Paytable | Kích hoạt bằng | Kết quả |
|---|---|---|
| Nút −, +, đủ 15 mức cược | Mock + 15 ván thật | Đúng |
| Spin, quick stop, double-click, Space | Mock + Live | Đúng |
| Auto 5 / 10 / 25 / 50 / 100 / ∞, Stop | Mock | Đúng số ván, khóa bet và Menu |
| Fast spin (Turbo) | Mock | Nhanh hơn (11.6 s xuống 8.1 s mỗi ván headless), request không đổi |
| 4 loại thắng: Total Win và dòng thưởng sáng | Mock ép bàn cờ | Đúng cả vàng, đỏ, xanh, ANY |
| Paytable ở bet 0.02 / 1 / 200 | Mock | Đúng giá trị, không tràn khung |
| Game option: Exit, Sound, Rules, History, Paytable, Close | Mock + Live | Lỗi 02–05 |
| "Connection Error" khi mất mạng, Session Expired, thiếu tiền | Mock | Hiện đúng popup |
| Chỉ trả mức cao nhất, chỉ tính hàng giữa | 150 ván thật | Đúng |
| Xoay ngang, màn nhỏ 360×640, desktop | Mock | Đúng |

## 5. PAY trên server thật: 150 ván, bet 0.02

| Trường hợp | Số ván | Kết quả |
|---|---|---|
| Thắng ANY | 22 | Đúng 8× |
| Payline có ô trống | 128 | Đúng, win 0 |
| 3 rồng cùng màu ở hàng khác payline | 5 | Đúng, không trả theo hàng đó |
| 3 vàng / 3 đỏ / 3 xanh trên payline | 0 | **Không xuất hiện** |
| Balance = trước − bet + win | 150 | Đúng |

Tổng cược 3.00, tổng thắng 3.52: mẫu quá nhỏ, không dùng để đánh giá RTP.

## 6. Việc còn mở

| Việc | Ai | TC |
|---|---|---|
| L1 có phải thiết kế "bấm để nhận thưởng" không? Nếu có, có cần chữ hướng dẫn? | PO | SPIN_TC_009 |
| Câu "bet multiplier" và "adjacent reels, beginning from the left most reel" có còn đúng? | PO | RULES_TC_004 |
| Kiểm 3 rồng cùng màu trên server: quay thêm nhiều ván hoặc nhờ Dev ép kết quả | QA / Dev | PAY_TC_002–004 |
| Duyệt Requirements, TC và ảnh baseline | QC | tất cả |
| Sửa History rồi test chi tiết ticket, phân trang (chưa có TC) | QA | — |

## 7. Giới hạn

- Các PASS cần mắt người (splash, footer, highlight thắng, icon Rules) do tôi xem ảnh và video.
- Âm thanh chỉ kiểm bằng mức âm lượng; nhạc và hiệu ứng âm chưa kiểm.
- Quick stop chỉ kiểm không gửi thêm request.
- Nút Stop khi Auto chưa so với hình trong Rules.

## 8. Lỗi script đã sửa trong lúc chạy

| Lỗi | Hậu quả | Cách sửa |
|---|---|---|
| Mock luôn gửi `patternIndex 0` | Dòng ANY sáng cho mọi loại thắng (dễ báo nhầm bug) | Theo mã client: 0 = ANY, 1/2/3 = màu; chạy lại 4 test |
| Test History chờ nút hiện lại sau ván thắng | `HIST_TC_002` fail sai lý do | Thu ván thắng trước khi mở History; chạy lại |
