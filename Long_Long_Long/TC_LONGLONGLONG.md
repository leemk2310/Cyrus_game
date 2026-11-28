# Long Long Long (sLongX3) — Test Cases

| Thông tin | Chi tiết |
|---|---|
| **Build** | `202611250907` |
| **Requirements** | [Requirements_LongLongLong.md](Requirements_LongLongLong.md) |
| **Ngày tạo** | 2026-11-28 (chủ dự án cho phép chạy automation không cần duyệt trước) |
| **Trọng tâm** | UI và gameplay; mỗi chức năng nêu trong Rules / Paytable có TC kích hoạt |
| **Chế độ** | Mock = server WebSocket giả lập (chứng minh client) · Live = server QA thật |

## 1. LOAD

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_LOAD_TC_001 | LOAD | Splash screen | Mobile portrait | 1. Mở URL, chờ tải | 1. Build `202611250907`, "Long Long Long / DEMO", logo, "Win Up to 88x of Total Bet", START, NEXTSPIN | Mock | High |
| LLL_LOAD_TC_002 | LOAD | Login và game info | — | 1. Xem frame 1001, 4110 | 1. code 0, currency PTS, balance 500,000,000; gameCode sLongX3, line 1, 15 mức domination, default 0.02, buyFeature [], gameStatus 654 | Live | Critical |
| LLL_LOAD_TC_003 | LOAD | Vào màn chơi, bàn cờ ban đầu | Ở splash | 1. Bấm START | 1. Bảng x88/x58/x28/ANY x8, Total Win 0.00, 3 cuộn đủ hình, balance, bet 0.02, đủ nút, nhãn DEMO | Mock | Critical |
| LLL_LOAD_TC_004 | LOAD | Footer | Màn chơi | 1. Xem footer | 1. Giờ GMT+8 đúng, VN 202611250907, Powered by NEXTSPIN | Mock | Medium |
| LLL_LOAD_TC_005 | LOAD | Token không hợp lệ | URL token sai | 1. Mở URL | 1. Login trả code 5 hoặc 7, không vào được game | Live | High |
| LLL_LOAD_TC_006 | LOAD | Tải chậm Slow 3G | Throttling | 1. Mở URL, chờ, bấm START | 1. Vào được màn chơi | Mock | Medium |

## 2. BET

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_BET_TC_001 | BET | Bet mặc định | Vừa vào | 1. Quay, xem 4111 | 1. totalBet = unit = domination = 0.02, credit 1, line 1 | Mock | Critical |
| LLL_BET_TC_002 | BET | Tăng qua đủ 15 mức | Bet 0.02 | 1. Bấm + và quay ở mỗi mức | 1. totalBet lần lượt 0.04, 0.06, 0.08, 0.10, 0.20, 0.40, 0.60, 0.80, 1, 2, 50, 100, 150, 200 | Mock | Critical |
| LLL_BET_TC_003 | BET | Giữ ở max | Bet 200 | 1. Bấm + 2 lần | 1. Vẫn 200 | Mock | High |
| LLL_BET_TC_004 | BET | Giảm về min và giữ | Bet 200 | 1. Bấm − tới min, bấm thêm | 1. Giảm đúng thứ tự, dừng 0.02 | Mock | High |
| LLL_BET_TC_005 | BET | Không đổi bet khi đang quay | Đang quay | 1. Bấm +/− | 1. Ván sau vẫn bet cũ | Mock | High |
| LLL_BET_TC_006 | BET | Không đổi bet khi Auto | Auto 10 | 1. Bấm + | 1. Mọi ván bet cũ | Mock | High |
| LLL_BET_TC_007 | BET | 15 mức trên server thật | — | 1. Mỗi mức quay 1 ván | 1. code 0, successBet = totalBet, balance đúng | Live | Critical |
| LLL_BET_TC_008 | BET | Không đủ tiền | Balance < bet | 1. Bấm Spin | 1. Popup "Insufficient Balance!", không gửi 4111 | Mock | High |

## 3. SPIN và hiển thị thắng

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_SPIN_TC_001 | SPIN | Response hợp lệ, balance đúng | — | 1. Quay 30 ván | 1. code 0, symbol 15 số, tnum khác nhau, balance = trước − bet + win | Live | Critical |
| LLL_SPIN_TC_002 | SPIN | Bàn cờ khớp response | Ván ép | 1. Quay, so màn hình | 1. Payline = symbol[6..8] | Mock | Critical |
| LLL_SPIN_TC_003 | SPIN | Double-click chỉ 1 request | Rảnh | 1. Bấm Spin 2 lần nhanh | 1. 1 request | Live | Critical |
| LLL_SPIN_TC_004 | SPIN | Quick stop | Đang quay | 1. Bấm Spin khi đang quay | 1. Không gửi thêm request | Mock | Medium |
| LLL_SPIN_TC_005 | SPIN | Space (desktop) | Desktop | 1. Nhấn Space | 1. Gửi 4111; Space nữa không gửi thêm | Mock | Medium |
| LLL_SPIN_TC_006 | SPIN | Không quay khi mở popup | Rules / Paytable / History mở | 1. Space, chạm Spin | 1. Không gửi 4111 | Mock | Medium |
| LLL_SPIN_TC_007 | SPIN | Nút bị ẩn khi đang quay | Đang quay | 1. Quan sát | 1. Turbo, −, +, Auto ẩn; hiện lại khi xong ván thua | Mock | Medium |
| LLL_SPIN_TC_008 | SPIN | Ticket ở footer | — | 1. Quay | 1. Footer hiện tnum của ván | Mock | Medium |
| LLL_SPIN_TC_009 | SPIN | Ván thắng tự kết thúc, cộng số dư | Ván thắng, không thao tác | 1. Quay ra thắng, chờ 30 s | 1. Số dư được cộng và các nút hiện lại mà không cần thao tác | Mock | Critical |
| LLL_SPIN_TC_010 | SPIN | Bấm Spin sau ván thắng | Đang chiếu thắng | 1. Bấm Spin | 1. Không gửi thêm 4111; số dư cộng; nút hiện lại | Mock | Critical |
| LLL_SPIN_TC_011 | SPIN | Total Win và highlight bảng thưởng | Ván thắng từng loại | 1. Quay 4 ván ép (vàng, đỏ, xanh, ANY) | 1. Total Win đúng; dòng tương ứng trên bảng đầu màn sáng, dòng khác mờ | Mock | High |

## 4. PAY

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_PAY_TC_001 | PAY | Oracle trên N ván thật | — | 1. Quay N ≥ 150 ván | 1. totalWin = hệ số × bet theo payline, balance liên tục | Live | Critical |
| LLL_PAY_TC_002 | PAY | 3 rồng vàng | — | 1. Gặp / ép payline 1-1-1 | 1. 88 × bet | Live + Mock | Critical |
| LLL_PAY_TC_003 | PAY | 3 rồng đỏ | — | 1. payline 2-2-2 | 1. 58 × bet | Live + Mock | Critical |
| LLL_PAY_TC_004 | PAY | 3 rồng xanh | — | 1. payline 3-3-3 | 1. 28 × bet | Live + Mock | Critical |
| LLL_PAY_TC_005 | PAY | ANY | — | 1. payline 3 rồng khác màu | 1. 8 × bet | Live | Critical |
| LLL_PAY_TC_006 | PAY | Có ô trống không thắng | — | 1. payline chứa 0 | 1. Win 0 | Live | High |
| LLL_PAY_TC_007 | PAY | Chỉ tính hàng giữa | — | 1. 3 rồng cùng màu ở hàng khác | 1. Không trả theo hàng đó | Live | High |

## 5. AUTO và TURBO

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_AUTO_TC_001 | AUTO | Mở và đóng panel | Rảnh | 1. Auto, ✕ | 1. Panel 5/10/25/50/100/∞/✕; đóng không quay | Mock | High |
| LLL_AUTO_TC_002 | AUTO | Auto 5 | — | 1. Chọn 5 | 1. Đúng 5 ván rồi dừng | Mock | Critical |
| LLL_AUTO_TC_003 | AUTO | Auto 10 | Turbo | 1. Chọn 10 | 1. Đúng 10 ván | Mock | High |
| LLL_AUTO_TC_004 | AUTO | Auto 25 | Turbo | 1. Chọn 25 | 1. Đúng 25 ván | Mock | Medium |
| LLL_AUTO_TC_005 | AUTO | Auto 50 | Turbo | 1. Chọn 50 | 1. Đúng 50 ván | Mock | Medium |
| LLL_AUTO_TC_006 | AUTO | Auto 100 | Turbo | 1. Chọn 100 | 1. Đúng 100 ván | Mock | Medium |
| LLL_AUTO_TC_007 | AUTO | Auto ∞ và Stop | — | 1. ∞, sau vài ván bấm Stop | 1. Dừng sau ván đang quay | Mock | High |
| LLL_AUTO_TC_008 | AUTO | Bet và Menu bị khóa khi Auto | Auto 10 | 1. Bấm +, −, Menu | 1. Không đổi bet, không mở Menu | Mock | High |
| LLL_AUTO_TC_009 | AUTO | Auto đi qua ván thắng | Auto 5, ván 2 thắng | 1. Chọn 5, không thao tác | 1. Đủ 5 ván, Auto không bị kẹt ở ván thắng; số dư cộng đúng | Mock | Critical |
| LLL_TURBO_TC_001 | TURBO | Bật và tắt | Rảnh | 1. Bấm ⚡ 2 lần | 1. Icon đổi trạng thái | Mock | Medium |
| LLL_TURBO_TC_002 | TURBO | Nhanh hơn | — | 1. Đo 10 ván mỗi chế độ | 1. Turbo nhanh hơn | Mock | Low |
| LLL_TURBO_TC_003 | TURBO | Không đổi request | — | 1. So request | 1. Giống nhau | Mock | High |

## 6. MENU

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_MENU_TC_001 | MENU | Mở, đóng Menu | Rảnh | 1. ☰, ✕, Spin | 1. Sound, Rules, History, Paytable, ✕; đóng và quay được | Mock | High |
| LLL_MENU_TC_002 | MENU | Tắt / bật âm | — | 1. Sound 2 lần | 1. Volume 0 rồi 1 | Mock | Medium |
| LLL_MENU_TC_003 | MENU | Giữ tắt âm sau reload | Sound off | 1. Reload | 1. Vẫn tắt | Mock | Medium |
| LLL_MENU_TC_004 | MENU | Không có Exit với URL thường | — | 1. Mở Menu | 1. Không có Exit | Mock | Low |
| LLL_MENU_TC_005 | MENU | Exit returnURL, No | `?returnURL=` | 1. Exit, No | 1. Popup xác nhận; ở lại game | Mock | Medium |
| LLL_MENU_TC_006 | MENU | Exit returnURL, Yes | `?returnURL=` | 1. Exit, Yes | 1. Chuyển tới returnURL | Mock | Medium |
| LLL_MENU_TC_007 | MENU | Exit với exitButton=enable | `?exitButton=enable` | 1. Exit, Yes | 1. Game gọi đóng cửa sổ | Mock | Low |
| LLL_MENU_TC_008 | MENU | Rules có dòng EXIT GAME | `?returnURL=` | 1. Rules | 1. Hiện "EXIT GAME – click to exit the game" | Mock | Low |
| LLL_MENU_TC_009 | MENU | Menu khi đang quay | Đang quay | 1. ☰ | 1. Không mở được Rules | Mock | Low |

## 7. PT và RULES

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_PT_TC_001 | PT | Mở, đóng Paytable | — | 1. Paytable, ✕ | 1. Mở và đóng đúng | Mock | High |
| LLL_PT_TC_002 | PT | Giá trị ở bet 0.02 | Bet 0.02 | 1. Đọc | 1. 1.76 / 1.16 / 0.56 / 0.16 | Mock | Critical |
| LLL_PT_TC_003 | PT | Giá trị ở bet 1.00 | Bet 1 | 1. Đọc | 1. 88 / 58 / 28 / 8 | Mock | High |
| LLL_PT_TC_004 | PT | Giá trị ở max bet, không tràn | Bet 200 | 1. Đọc | 1. 17,600 / 11,600 / 5,600 / 1,600; không tràn | Mock | Medium |
| LLL_PT_TC_005 | PT | Chú thích | — | 1. Đọc | 1. Có "All win in cash is equal to value shown in the 'Paytable'", "Malfunction voids all pays and plays" | Mock | Low |
| LLL_PT_TC_006 | PT | Bảng thưởng đầu màn khớp Paytable | Màn chơi | 1. So sánh | 1. x88, x58, x28, ANY x8 | Mock | High |
| LLL_RULES_TC_001 | RULES | Mở, đủ mục, đóng | — | 1. Rules | 1. 3 reels 1 payline, HOW TO PLAY, AUTO SPIN FEATURE, GAME OPTION, RULES, OTHERS | Mock | High |
| LLL_RULES_TC_002 | RULES | Ảnh hướng dẫn khớp nút thật | — | 1. So icon −, +, Spin, Auto, Turbo, panel Auto | 1. Giống nút trong game | Mock | Low |
| LLL_RULES_TC_003 | RULES | Ngữ pháp | — | 1. Đọc | 1. Không lỗi ("disabled") | Mock | Low |
| LLL_RULES_TC_004 | RULES | "Bet multiplier" có trên UI | — | 1. Tìm nút chọn multiplier | 1. Rules không nhắc chức năng không tồn tại (@Clarify) | Mock | Low |

## 8. HIST, NET, DEV, SEC

| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| LLL_HIST_TC_001 | HIST | Mở History đúng ngày, đóng | — | 1. History, ✕ | 1. Ngày hôm nay GMT+8, đủ 4 cột, đóng được | Live | High |
| LLL_HIST_TC_002 | HIST | Ván vừa quay có trong History | Đã quay 2 ván | 1. History | 1. Có 2 ticket | Live | Critical |
| LLL_HIST_TC_003 | HIST | Request History thành công | — | 1. Xem request | 1. 200, không lỗi, URL không "//" | Live | High |
| LLL_HIST_TC_004 | HIST | Chọn ngày khác | — | 1. Chọn hôm qua | 1. Ngày đổi | Live | Medium |
| LLL_NET_TC_001 | NET | Mất mạng khi rảnh | — | 1. Đóng WebSocket | 1. "Connection Error!"; reload và quay được | Mock | High |
| LLL_NET_TC_002 | NET | Mất mạng ngay sau Spin | — | 1. Spin, ngắt, reload | 1. Không tự gửi lại bet | Mock | Critical |
| LLL_NET_TC_003 | NET | Heartbeat | ≥ 2 phút | 1. Theo dõi lệnh 6 | 1. ~30 s, code 0, +0800 | Live | Medium |
| LLL_NET_TC_004 | NET | Mạng chậm, bấm liên tục | Trễ 30 s | 1. Bấm Spin 5 lần | 1. 1 request chờ | Mock | High |
| LLL_NET_TC_005 | NET | Session hết hạn | Server trả code 7 | 1. Spin | 1. "Session Expired!", Reload | Mock | Medium |
| LLL_DEV_TC_001 | DEV | Mobile portrait, định dạng tiền | iPhone 13 | 1. Vào game | 1. Bố cục đúng, PTS, dấu phẩy, 2 số lẻ | Mock | High |
| LLL_DEV_TC_002 | DEV | Xoay ngang | Mobile | 1. Landscape | 1. "Please switch back to portrait mode…" | Mock | Medium |
| LLL_DEV_TC_003 | DEV | Desktop | 1920×1080 | 1. Mở, quay | 1. Canvas giữa, không méo, chơi được | Mock | Medium |
| LLL_DEV_TC_004 | DEV | Màn nhỏ 360×640 | — | 1. Mở | 1. Không mất nút | Mock | Low |
| LLL_DEV_TC_005 | DEV | Không lỗi console | — | 1. Chơi 20 ván, mở popup | 1. Không lỗi ngoài ERR_NAME_NOT_RESOLVED, CORS History | Mock | Low |
| LLL_SEC_TC_001 | SEC | totalBet sai bị từ chối | Proxy | 1. totalBet 0.03 | 1. Server từ chối | Live | Critical |
| LLL_SEC_TC_002 | SEC | freeSpin=1 không miễn phí | Proxy | 1. Sửa freeSpin 1 | 1. Từ chối hoặc vẫn trừ tiền | Live | Critical |
| LLL_SEC_TC_003 | SEC | totalBet không khớp domination | Proxy | 1. domination 200, totalBet 0.02 | 1. Server từ chối hoặc trả thưởng theo tiền thực trừ | Live | Critical |
