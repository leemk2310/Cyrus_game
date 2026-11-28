# Classic Fruit 7 (sClaFruit7) — Báo cáo kết quả Automation

| | |
|---|---|
| Build | 202611270348 |
| Thời gian chạy | 2026-11-28 (4 lượt) |
| Công cụ | Playwright 1.49.1 + TypeScript, Chromium; mobile iPhone 13 và desktop 1920×1080 |
| Môi trường | Server QA `wss://wsslot-qa.hoyou.xyz/s` (live) và mock WebSocket server (mock) |
| Yêu cầu / TC | `Requirements_ClassicFruit7.md`, `TC_CLASSICFRUIT7.md` |
| Chi tiết từng TC | `TC_CLASSICFRUIT7_STATUS.xlsx` |
| Video bug | `evidence/Bug/` (danh sách trong `index.md`) |
| Log 150 ván PAY | `evidence/PAY_oracle_150_spins_2026-11-28.csv` |

Game chưa từng được test manual. Tài liệu yêu cầu và TC được viết từ khảo sát tự động, **chưa được QC duyệt**.

## 1. Tóm tắt

- **90 TC**

  | PASS | DEFECT MỚI | CHƯA KIỂM CHỨNG |
  |---|---|---|
  | 80 | 7 | 3 |

- **PASS trên mock chỉ chứng minh client xử lý đúng**, không chứng minh server.
- **Server QA trả thưởng đúng 150/150 ván thật**: từng payline, Scatter, Total Win và số dư liên tục. Cả 5 payline đều có ván thắng. Chưa gặp 4, 5 of a kind và 4+ Scatter.
- Hai vấn đề mức **cao**: ván thắng không tự kết thúc (C5) và Bet History không hoạt động (C2).

## 2. Kết quả theo module

| Module | PASS | DEFECT MỚI | CHƯA KIỂM CHỨNG | Tổng |
|---|---|---|---|---|
| LOAD | 6 | 0 | 0 | 6 |
| BET | 8 | 0 | 0 | 8 |
| SPIN | 17 | 1 | 0 | 18 |
| PAY | 8 | 0 | 3 | 11 |
| AUTO | 9 | 0 | 0 | 9 |
| TURBO | 3 | 0 | 0 | 3 |
| MENU | 7 | 2 | 0 | 9 |
| PT | 6 | 0 | 0 | 6 |
| RULES | 2 | 1 | 0 | 3 |
| HIST | 2 | 2 | 0 | 4 |
| NET | 5 | 0 | 0 | 5 |
| DEV | 4 | 1 | 0 | 5 |
| SEC | 3 | 0 | 0 | 3 |
| **Tổng** | **80** | **7** | **3** | **90** |

## 3. Danh sách lỗi

| # | Mức đề xuất | TC | Mô tả | Ghi chú |
|---|---|---|---|---|
| 01 (C5) | **Cao** | SPIN_TC_009 | Sau ván thắng khi quay tay, game đứng ở màn chiếu thắng: **số dư chưa cộng**, nút phụ ẩn hoặc mờ, không có chữ hướng dẫn; phải bấm Spin (không gửi ván mới) mới nhận thưởng | Tái hiện trên server thật, chờ 90 s với Turbo tắt (ảnh `01b`). Auto không bị. Giống Long Long Long. Cần PO xác nhận |
| 02 (C2) | **Cao** | HIST_TC_002 | Bet History không hiện ticket vừa quay (15001687) | Server thật |
| 03 (C2) | **Cao** | HIST_TC_003 | Request History thất bại | Nguyên nhân của lỗi 02 |
| 04 (C6) | Trung bình | MENU_TC_003 | Tắt tiếng rồi reload thì âm thanh tự bật lại | |
| 05 (C7) | Thấp | MENU_TC_008 | URL có `returnURL`: Rules ẩn dòng "EXIT GAME" | |
| 06 (C3) | Thấp | RULES_TC_003 | Rules: "the auto spin option is disable" | |
| 07 (C1) | Thấp | DEV_TC_005 | Console 403 khi tải `/gen3/resshare/brand_loading/` | |

Lỗi 02–07 cũng có ở Long Long Long, phần lớn có cả ở 7 Dragons: nên báo nhóm nền tảng một lần.

## 4. UI và gameplay (trọng tâm yêu cầu)

| Chức năng trong Rules / Paytable | Kích hoạt bằng | Kết quả |
|---|---|---|
| Nút −, +, 15 mức cược (0.10 → 1,000) | Mock + 15 ván thật | Đúng |
| Spin, quick stop, double-click, Space | Mock + Live | Đúng |
| Auto 5 / 10 / 25 / 50 / 100 / ∞, Stop | Mock | Đúng số ván, khóa bet và Menu |
| Fast spin | Mock | Nhanh hơn (13.4 s xuống 9.5 s mỗi ván headless) |
| 8 symbol | Mock | Hiển thị đúng hình và vị trí |
| 5 payline (đường vẽ và tiền) | Mock ép từng line + 150 ván thật | Đúng cả 5 |
| Nhiều line cùng lúc | Mock + Live | Đúng |
| Scatter "Pays in any position" | Mock + 4 ván thật | Đúng |
| BIG WIN (Seven ×4) | Mock | Hiện BIG WIN, số cuối 1,000 |
| Paytable ở bet 0.10 / 5 / 1,000 | Mock | Đúng giá trị (tối đa 1,000,000.00), không tràn khung |
| Sơ đồ 5 payline trong Paytable | Mock | Khớp công thức đã kiểm trên server |
| Game option: Exit, Sound, Rules, History, Paytable | Mock + Live | Lỗi 02–05 |
| Connection Error, Session Expired, thiếu tiền | Mock | Hiện đúng popup |
| Xoay ngang, 360×640, desktop | Mock | Đúng |

## 5. PAY trên server thật: 150 ván, bet 0.10

| Trường hợp | Số ván |
|---|---|
| Ván thắng | 23 |
| Cherry 2 | 11 |
| 3 of a kind | 12 |
| Nhiều payline cùng lúc | 10 |
| Payline 1 / 2 / 3 / 4 / 5 | 6 / 5 / 11 / 9 / 7 |
| 3 Scatter | 4 |
| Seven thắng | 1 |
| 3 symbol giống nhau bắt đầu từ cuộn 2 (không trả) | 9 |
| 4 of a kind, 5 of a kind, 4+ Scatter | **Không xuất hiện** |

Tổng cược 15.00, tổng thắng 13.10: mẫu quá nhỏ, không dùng để đánh giá RTP.

## 6. Việc còn mở

| Việc | Ai | TC |
|---|---|---|
| C5 có phải thiết kế "bấm để nhận thưởng" không? Nếu có, có cần chữ hướng dẫn? | PO | SPIN_TC_009 |
| Ngưỡng bội số để hiện BIG WIN và các mức cao hơn; Scatter trên 5 chuông | PO | SPIN_TC_018 |
| Kiểm 4, 5 of a kind và 4+ Scatter trên server: quay thêm hoặc Dev ép kết quả | QA / Dev | PAY_TC_004, 005, 009 |
| Duyệt Requirements, TC và ảnh baseline | QC | tất cả |

## 7. Giới hạn

- Các PASS cần mắt người (splash, footer, đường payline, Scatter, BIG WIN, icon Rules) do tôi xem ảnh và video.
- Mới kích hoạt BIG WIN; các mức hiệu ứng cao hơn (nếu có) chưa kiểm riêng.
- Âm thanh chỉ kiểm mức âm lượng. Quick stop chỉ kiểm không gửi thêm request.
- Hiệu ứng đếm tiền rất chậm khi chạy headless (C4), chưa so với thiết bị thật.

## 8. Lỗi script đã sửa trong lúc chạy

| Lỗi | Hậu quả | Cách sửa |
|---|---|---|
| Bàn cờ test payline 4, 5 tạo thêm đường thắng ở line 1 | `SPIN_TC_014`, `015` fail giả | Đổi symbol, chạy lại cả 5 test payline |
| Vùng chụp bàn cờ cắt mất hàng dưới | Ảnh mẫu thiếu | Nới vùng, chụp lại |
