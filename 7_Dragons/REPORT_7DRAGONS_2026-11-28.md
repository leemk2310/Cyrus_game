# 7 Dragons (s7Dragons) — Báo cáo kết quả Automation

| | |
|---|---|
| Build | 202611190928 |
| Thời gian chạy | 2026-11-27 → 2026-11-28 (10 lượt) |
| Công cụ | Playwright 1.49.1 + TypeScript, Chromium; mobile iPhone 13 và desktop 1920×1080 |
| Môi trường | Server QA `wss://wsslot-qa.hoyou.xyz/s` (live) và mock WebSocket server (mock) |
| Chi tiết từng TC | `TC_7DRAGONS_STATUS.xlsx` |
| Video bug | `evidence/Bug/` (mở bằng Chrome hoặc VLC), danh sách trong `evidence/Bug/index.md` |
| Free Games | `evidence/FreeGame_7dragons/` (video 7 lựa chọn rồng, dữ liệu WebSocket của 1 đợt thật) |
| Log 150 ván PAY | `evidence/PAY_oracle_150_spins_2026-11-27.csv` |

## 1. Tóm tắt

- **157 TC**

  | PASS | DEFECT MỚI | DEFECT ĐÃ BIẾT | FAIL | CHƯA KIỂM CHỨNG | CHƯA AUTO (MANUAL) | N/A |
  |---|---|---|---|---|---|---|
  | 125 | 3 | 8 | 1 | 4 | 15 | 1 |

- **PASS trên mock chỉ chứng minh client xử lý đúng**, không chứng minh server. Cột "Chế độ" trong xlsx cho biết từng TC được kiểm ở Mock, Live hay cả hai.
- **3 defect mới**, **8 defect đã biết** được auto xác nhận. 10 video và 1 ảnh trong `evidence/Bug`.
- **Server QA trả thưởng đúng 150/150 ván thật**: đúng công thức ways + Wild, số dư liên tục, không trùng ticket.
- **Free Games:** đủ 7 lựa chọn rồng PASS trên mock. 1 đợt Free Games thật (rồng 6 ván) khớp số ván, bộ hệ số, trả thưởng, không trừ tiền, và khớp định dạng của mock.

## 2. Kết quả theo module

| Module | PASS | DEFECT MỚI | DEFECT ĐÃ BIẾT | FAIL | CHƯA KIỂM CHỨNG | CHƯA AUTO | N/A | Tổng |
|---|---|---|---|---|---|---|---|---|
| LOAD | 9 | 0 | 0 | 0 | 0 | 1 | 0 | 10 |
| BET | 8 | 1 | 0 | 0 | 0 | 1 | 0 | 10 |
| SPIN | 9 | 0 | 0 | 0 | 0 | 3 | 0 | 12 |
| PAY | 9 | 0 | 0 | 0 | 0 | 2 | 0 | 11 |
| WILD | 7 | 0 | 0 | 0 | 1 | 0 | 0 | 8 |
| SCAT | 4 | 0 | 0 | 0 | 2 | 1 | 0 | 7 |
| FG | 23 | 0 | 0 | 1 | 1 | 0 | 0 | 25 |
| AUTO | 11 | 0 | 0 | 0 | 0 | 2 | 0 | 13 |
| TURBO | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |
| MENU | 9 | 1 | 1 | 0 | 0 | 0 | 0 | 11 |
| PT | 8 | 0 | 1 | 0 | 0 | 0 | 0 | 9 |
| RULES | 3 | 0 | 3 | 0 | 0 | 0 | 1 | 7 |
| HIST | 3 | 0 | 2 | 0 | 0 | 3 | 0 | 8 |
| NET | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 6 |
| DEV | 4 | 1 | 0 | 0 | 0 | 1 | 0 | 6 |
| SEC | 4 | 0 | 1 | 0 | 0 | 1 | 0 | 6 |
| L10N | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 5 |
| **Tổng** | **125** | **3** | **8** | **1** | **4** | **15** | **1** | **157** |

## 3. Danh sách bug (trong `evidence/Bug`)

### Bug mới

| # | TC | Mô tả | Bằng chứng / ghi chú | Mức đề xuất |
|---|---|---|---|---|
| 01 | SD7_MENU_TC_010 | URL có `?returnURL=…`: Menu có nút Exit nhưng Rules ẩn dòng "EXIT GAME" | Menu đọc `returnURL`, Rules đọc `return`. Cùng loại với Golden Fa bug 11 | Thấp |
| 02 | SD7_DEV_TC_006 | Console báo 403 khi tải `/gen3/resshare/brand_loading/` | URL kết thúc bằng `/`, có vẻ thiếu tên file. Cần Dev xác nhận | Thấp |
| 03 | SD7_BET_TC_006 | Mức cược thứ 3: client gửi `totalBet: 1.7999999999999998` | Server thật chấp nhận, `successBet` 1.80, số dư đúng | Thấp |

### Bug đã biết (đã nêu khi phân tích hoặc ghi "Note: FAIL" trong TC)

| # | TC | Mô tả | Mức đề xuất |
|---|---|---|---|
| 04 (D1) | SD7_HIST_TC_002 | Bet History không hiện ticket vừa quay (15001133), bảng trống | **Cao** |
| 05 (D1) | SD7_HIST_TC_003 | Request `//betHistoryDetail.action` (thừa `/`) thất bại `net::ERR_FAILED`; là nguyên nhân của bug 04 | **Cao** |
| 06 (D3) | SD7_MENU_TC_005 | Tắt tiếng rồi reload thì âm thanh tự bật lại (`SKIP_SOUND_COOKIE_SAVE = true`). Cần PO xác nhận có phải thiết kế | Trung bình |
| 07 (D2) | SD7_SEC_TC_005 | Bundle còn code debug tự gán `freeGame.spins=6` | Trung bình, Dev đánh giá |
| 08 | SD7_PT_TC_008 | Paytable: "will based", "ALL WINS BEGINS", "Ways win are" | Thấp |
| 09 | SD7_RULES_TC_005 | Rules ghi Scatter "Appears on reels 2, 3 and 4 only"; server thật ra Scatter ở cả 5 cuộn | Trung bình |
| 10 | SD7_RULES_TC_006 | Rules: "auto spin option is disable" | Thấp |
| 11 | SD7_RULES_TC_007 | Icon Spin, −/+ trong Rules khác nút trong game (kiểm bằng mắt, chỉ có ảnh) | Thấp |

Ghi chú thêm cho bug 09: Paytable cũng có câu "Appears in reels 2, 3 and 4 only" ở mục Special Symbol. QC kiểm tra câu đó thuộc symbol nào.

## 4. Free Games

### 4.1 Đủ 7 lựa chọn (mock)

| fgOptnNo | Rồng | Số ván | Hệ số trên màn chọn | Kết quả |
|---|---|---|---|---|
| 0 | Bạc | 25 | 2, 3, 5 | PASS |
| 1 | Đỏ | 20 | 3, 5, 8 | PASS |
| 2 | Đen | 15 | 5, 8, 10 | PASS |
| 3 | Mystery | 6 (do mock trả về) | 15, 30, 40 | PASS (1 lần, TC yêu cầu ≥ 3) |
| 4 | Xanh dương | 13 | 8, 10, 15 | PASS |
| 5 | Vàng | 10 | 10, 15, 30 | PASS |
| 6 | Xanh lá | 6 | 15, 30, 40 | PASS |

Cũng PASS trên mock: chạm ngoài / chạm nhanh 2 rồng, chờ 2 phút không tự chọn, kích hoạt lại 1 và 2 lần, reload ở màn chọn, reload và mất mạng giữa Free Games, popup Total Win, Auto dừng ở màn chọn.

### 4.2 Một đợt thật trên server QA

Gặp ở ván 264 của lượt săn (270 ván thật tính cả Free Games), ticket 15001126 → 15001132.

| Kiểm tra | Kết quả |
|---|---|
| 4 Scatter | Trả 3.00 (5 × bet 0.60), `fgRemainAccumReward: 1` |
| Chọn rồng 6 ván | `featureFreeSpin "6"`, `featureMultiply [40,30,15]` |
| 6 ván Free Games | `fgRemainGame` 5 → 0, `successBet 0`, số dư chỉ cộng tiền thắng |
| Wild trong Free Games | 1 ván nhân x40, trả 12.00, đúng công thức |
| Tiền cộng dồn | `accmWin` 16.70, không gồm 3.00 của Scatter kích hoạt |

### 4.3 Chưa kiểm chứng trên server thật

6 bộ rồng còn lại, Mystery, kích hoạt lại trong Free Games, 3 và 5 Scatter.

## 5. PAY oracle trên server thật: 150 ván, bet 0.60

| Trường hợp | Số liệu |
|---|---|
| Ván thắng / không thắng | 51 / 99 |
| Ways win 3 / 4 / 5 of a kind | 40 / 19 / 5 |
| Ván có Wild tham gia thắng | 23 |
| Hệ số Wild ở base game gặp được | 1, 2, 3, 5, 8 |
| Tổng cược / tổng thắng | 90.00 / 110.40 (mẫu nhỏ, không dùng để đánh giá RTP) |
| Thắng lớn nhất | 16.60 |
| Số dư = trước − bet + win | Đúng cả 150 ván |
| Ticket không trùng | Đúng |
| Chưa gặp | 2 Scatter + Wild ở cuộn kế (WILD_TC_002) |

## 6. Việc còn mở

| Việc | Ai | TC liên quan |
|---|---|---|
| Màn Free Games không hiển thị bộ hệ số đã chọn: lỗi game hay TC mô tả sai? | QC / PO | FG_TC_023 (FAIL) |
| Thời điểm mở màn chọn rồng khi kích hoạt lại: sau ván cuối của bộ đang chơi (theo mã client)? | QC / Dev | FG_TC_018, 025 |
| Auto tiếp tục chạy sau Free Games (hành vi client): có đúng thiết kế không? | PO | AUTO_TC_010 |
| Popup thoát game là "Are you sure you want to quit?" No / Yes, TC ghi "Quit Game" Cancel / Quit | QC | MENU_TC_007 |
| Quit với `exitButton=enable` chỉ gọi `window.close()`, không "về trang trước" | PO / Dev | MENU_TC_009 |
| Nút − ở min bet ẩn hẳn thay vì mờ | QC | BET_TC_005 |
| Hệ số Wild base game gồm cả 8 | PO | WILD_TC_004 |
| `sid`, `token` nằm trên query string của History | Dev | SEC_TC_006 |
| Test lại History chi tiết và phân trang sau khi sửa D1 | QA | HIST_TC_005–007 |
| 15 TC chưa có script | QA | Lọc Status = "CHƯA AUTO (MANUAL)" trong xlsx |

## 7. Giới hạn của lần chạy

- **Các PASS cần mắt người** (Big/Mega Win, popup Total Win, giờ footer, splash, màn chọn rồng, Mystery) do tôi xem ảnh/video, QC nên xác nhận lại.
- **Ảnh baseline** tạo trong lần chạy này và mới được tôi duyệt. Một số ảnh chụp lúc cuộn đang quay (`free-game-ui.png`) có thể fail giả khi chạy lại.
- **Một số phần trong TC chưa được script kiểm** (nhạc nền, icon Sound, bộ đếm Auto vẽ trên canvas, hiệu ứng dừng nhanh): ghi ở cột "Lỗi / Ghi chú".
- `BET_TC_002/003/010` được chấm PASS dù test gộp báo fail: giá trị từng mức đúng, test chỉ fail vì số thực ở bug 03.
- `WILD_TC_005/006` mới có 1 mẫu thật.

## 8. Lỗi của script đã sửa trong quá trình chạy (không phải bug game)

| Lỗi | Hậu quả | Cách sửa |
|---|---|---|
| Nhận biết hết ván dựa vào độ sáng nút −/+ lấy mẫu lệch khỏi icon | Fail ở max bet và sau Free Games | Dựa vào độ sáng nút Menu |
| Chạm chọn rồng khi màn chọn chưa trượt xong | Fail giả `FG_TC_010` | Chờ 45 giây |
| Đọc Paytable bằng `innerText` chỉ lấy được tiêu đề | **Pass giả** `PT_TC_008` | Đọc `textContent`, chặn khi nội dung quá ngắn |
| Ảnh so sánh chụp sai thời điểm (màn chọn rồng, Total Win, giao diện FG) | **Pass giả** | Chờ đúng thời điểm hoặc đính kèm ảnh để xem bằng mắt |
| Bàn cờ giả lập tạo thêm đường thắng | Fail giả `SPIN_TC_004` | Sửa dữ liệu test |
| Độ trễ giả lập ngắn hơn thời gian bấm | Fail giả `NET_TC_004` | Tăng độ trễ |
| Chờ tải 90 giây trên mạng chậm | Fail giả `LOAD_TC_009` | Chờ tối đa 10 phút |
| Chọn ngày History qua lịch gốc của trình duyệt | Fail giả `HIST_TC_004` | Nhập ngày trực tiếp |
| `window.close()` bị trình duyệt chặn | Fail giả `MENU_TC_009` | Kiểm tra game có gọi lệnh đóng |

Ngoài ra có 3 lần test fail do không tải được trang từ server QA (`ERR_TIMED_OUT`), chạy lại thì qua.

## 9. Ghi chú kỹ thuật (dùng lại cho game tiếp theo)

- Render WebGL headless chậm: mỗi ảnh chụp khoảng 1,3 giây, mỗi cú bấm có thể mất vài giây. Mọi mốc chờ phải tính theo đó.
- Đo độ sáng pixel trên video trước khi chọn tín hiệu "hết ván".
- Assert phủ định ("không chứa chữ sai") phải kèm kiểm tra đã đọc được nội dung.
- Ảnh baseline phải mở ra xem trước khi tin kết quả PASS.
- Xác minh vị trí ways trong mảng `symbol` bằng ảnh màn hình trước khi viết oracle.

## 10. Cấu trúc thư mục

```
7_Dragons/
├── REPORT_7DRAGONS_2026-11-28.md     ← báo cáo này
├── Requirements_7Dragons.md
├── TC_7DRAGONS.md / .xlsx
├── TC_7DRAGONS_STATUS.xlsx           ← trạng thái từng TC sau khi chạy
├── evidence/                         (không push lên git)
│   ├── Bug/                          ← video bug + index.md
│   ├── FreeGame_7dragons/            ← video 7 rồng + dữ liệu Free Games thật
│   ├── runs/                         ← log và JSON từng lượt
│   └── PAY_oracle_150_spins_2026-11-27.csv
└── automation/                       ← source Playwright
```
