# Classic Fruit 7 (sClaFruit7) — Test Cases

| Thông tin | Chi tiết |
|---|---|
| **Build** | `202611270348` |
| **Requirements** | [Requirements_ClassicFruit7.md](Requirements_ClassicFruit7.md) |
| **Ngày tạo** | 2026-11-28 (được phép chạy automation không cần duyệt trước) |
| **Trọng tâm** | UI và gameplay; mỗi chức năng trong Rules / Paytable có TC kích hoạt |
| **Chế độ** | Mock = server giả lập · Live = server QA |

## 1. LOAD
| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| CF7_LOAD_TC_001 | LOAD | Splash | Mobile | 1. Mở URL | 1. Build, tên + DEMO, logo, START, NEXTSPIN, "win up to 5000X" | Mock | High |
| CF7_LOAD_TC_002 | LOAD | Login, game info | — | 1. Xem 1001, 4110 | 1. code 0, PTS 500,000,000; sClaFruit7, line 5, 15 domination, default 0.02, gameStatus 654 | Live | Critical |
| CF7_LOAD_TC_003 | LOAD | Vào màn chơi | Splash | 1. START | 1. Logo, Total Win 0.00, lưới 5×3, balance, bet 0.10, đủ nút, DEMO | Mock | Critical |
| CF7_LOAD_TC_004 | LOAD | Footer | Màn chơi | 1. Xem footer | 1. GMT+8 đúng, VN 202611270348, NEXTSPIN | Mock | Medium |
| CF7_LOAD_TC_005 | LOAD | Token không hợp lệ | — | 1. URL token sai | 1. code 5/7, không vào game | Live | High |
| CF7_LOAD_TC_006 | LOAD | Slow 3G | Throttling | 1. Mở, START | 1. Vào được màn chơi | Mock | Medium |

## 2. BET
| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| CF7_BET_TC_001 | BET | Mặc định | Vừa vào | 1. Quay | 1. totalBet 0.10, unit = domination 0.02, credit 1, line 5 | Mock | Critical |
| CF7_BET_TC_002 | BET | Tăng đủ 15 mức | 0.10 | 1. + và quay | 1. 0.20 → 1,000 đúng thứ tự | Mock | Critical |
| CF7_BET_TC_003 | BET | Giữ max | 1,000 | 1. + 2 lần | 1. Vẫn 1,000 | Mock | High |
| CF7_BET_TC_004 | BET | Giảm về min, giữ | 1,000 | 1. − | 1. Giảm đúng, dừng 0.10 | Mock | High |
| CF7_BET_TC_005 | BET | Khóa khi đang quay | Đang quay | 1. +/− | 1. Bet không đổi | Mock | High |
| CF7_BET_TC_006 | BET | Khóa khi Auto | Auto 10 | 1. + | 1. Bet không đổi | Mock | High |
| CF7_BET_TC_007 | BET | 15 mức server thật | — | 1. Mỗi mức 1 ván | 1. code 0, successBet, balance đúng | Live | Critical |
| CF7_BET_TC_008 | BET | Không đủ tiền | Balance < bet | 1. Spin | 1. "Insufficient Balance!", không gửi 4111 | Mock | High |

## 3. SPIN và hiển thị thắng
| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| CF7_SPIN_TC_001 | SPIN | Response, balance 30 ván | — | 1. Quay | 1. code 0, 15 symbol, tnum khác nhau, balance đúng | Live | Critical |
| CF7_SPIN_TC_002 | SPIN | Bàn cờ khớp response, đủ 8 symbol | Ván ép | 1. Quay, so ảnh | 1. Đúng vị trí và hình cả 8 symbol | Mock | Critical |
| CF7_SPIN_TC_003 | SPIN | Double-click | Rảnh | 1. 2 lần nhanh | 1. 1 request | Live | Critical |
| CF7_SPIN_TC_004 | SPIN | Quick stop | Đang quay | 1. Spin | 1. Không gửi thêm | Mock | Medium |
| CF7_SPIN_TC_005 | SPIN | Space desktop | Desktop | 1. Space | 1. Gửi 4111, lần 2 không gửi thêm | Mock | Medium |
| CF7_SPIN_TC_006 | SPIN | Không quay khi mở popup | Popup mở | 1. Space, Spin | 1. Không gửi 4111 | Mock | Medium |
| CF7_SPIN_TC_007 | SPIN | Nút phụ khi đang quay | Đang quay | 1. Quan sát | 1. Nút bị khóa/mờ, bật lại khi xong | Mock | Medium |
| CF7_SPIN_TC_008 | SPIN | Ticket footer | — | 1. Quay | 1. Footer hiện tnum | Mock | Medium |
| CF7_SPIN_TC_009 | SPIN | Ván thắng tự kết thúc | Ván thắng | 1. Không thao tác | 1. Nút bật lại, balance cộng | Mock | Critical |
| CF7_SPIN_TC_010 | SPIN | Chạm để bỏ qua hiệu ứng thắng | Đang chiếu thắng | 1. Bấm Spin | 1. Không gửi ván mới, về trạng thái rảnh | Mock | High |
| CF7_SPIN_TC_011 | SPIN | Payline 1 hiển thị đúng đường | Ván ép line 1 | 1. Quay | 1. Vẽ đường hàng giữa, Total Win đúng | Mock | High |
| CF7_SPIN_TC_012 | SPIN | Payline 2 | Ván ép line 2 | 1. Quay | 1. Đường hàng trên, đúng tiền | Mock | High |
| CF7_SPIN_TC_013 | SPIN | Payline 3 | Ván ép line 3 | 1. Quay | 1. Đường hàng dưới, đúng tiền | Mock | High |
| CF7_SPIN_TC_014 | SPIN | Payline 4 | Ván ép line 4 | 1. Quay | 1. Đường chữ V, đúng tiền | Mock | High |
| CF7_SPIN_TC_015 | SPIN | Payline 5 | Ván ép line 5 | 1. Quay | 1. Đường chữ V ngược, đúng tiền | Mock | High |
| CF7_SPIN_TC_016 | SPIN | Nhiều line cùng thắng | Ván ép 5 line | 1. Quay | 1. Total Win = tổng 5 line | Mock | High |
| CF7_SPIN_TC_017 | SPIN | Scatter hiển thị | Ván ép 3 chuông | 1. Quay | 1. Các chuông được làm nổi, Total Win đúng | Mock | High |
| CF7_SPIN_TC_018 | SPIN | Big Win | Ván ép thắng lớn | 1. Quay | 1. Hiệu ứng BIG WIN hoặc cao hơn, số cuối đúng | Mock | Medium |

## 4. PAY (server thật)
| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| CF7_PAY_TC_001 | PAY | Oracle N ≥ 150 ván | — | 1. Quay | 1. totalWin, lineWins, scatter đúng; balance liên tục | Live | Critical |
| CF7_PAY_TC_002 | PAY | Cherry 2 | — | 1. Gặp ván | 1. 5 × domination | Live | High |
| CF7_PAY_TC_003 | PAY | 3 of a kind | — | 1. Gặp ván | 1. Trả mức 3 | Live | Critical |
| CF7_PAY_TC_004 | PAY | 4 of a kind | — | 1. Gặp ván | 1. Trả mức 4 | Live | High |
| CF7_PAY_TC_005 | PAY | 5 of a kind | — | 1. Gặp ván | 1. Trả mức 5 | Live | High |
| CF7_PAY_TC_006 | PAY | Đủ 5 payline | — | 1. Thống kê | 1. Mỗi line 1–5 có ván thắng đúng | Live | Critical |
| CF7_PAY_TC_007 | PAY | Nhiều line | — | 1. Gặp ván | 1. Tổng đúng | Live | High |
| CF7_PAY_TC_008 | PAY | Scatter 3 vị trí bất kỳ | — | 1. Gặp ván | 1. 10 × domination | Live | Critical |
| CF7_PAY_TC_009 | PAY | Scatter 4 / 5 | — | 1. Gặp ván | 1. 50 / 250 × domination | Live | High |
| CF7_PAY_TC_010 | PAY | Không liền từ cuộn 1 | — | 1. Gặp ván 3 giống nhau từ cuộn 2 | 1. Không trả | Live | High |
| CF7_PAY_TC_011 | PAY | Seven thắng | — | 1. Gặp ván | 1. 100/1000/5000 × domination | Live | High |

## 5. AUTO, TURBO
| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| CF7_AUTO_TC_001 | AUTO | Panel mở, đóng | — | 1. Auto, ✕ | 1. 5/10/25/50/100/∞; đóng không quay | Mock | High |
| CF7_AUTO_TC_002 | AUTO | Auto 5 | — | 1. 5 | 1. Đúng 5 | Mock | Critical |
| CF7_AUTO_TC_003 | AUTO | Auto 10 | Turbo | 1. 10 | 1. Đúng 10 | Mock | High |
| CF7_AUTO_TC_004 | AUTO | Auto 25 | Turbo | 1. 25 | 1. Đúng 25 | Mock | Medium |
| CF7_AUTO_TC_005 | AUTO | Auto 50 | Turbo | 1. 50 | 1. Đúng 50 | Mock | Medium |
| CF7_AUTO_TC_006 | AUTO | Auto 100 | Turbo | 1. 100 | 1. Đúng 100 | Mock | Medium |
| CF7_AUTO_TC_007 | AUTO | ∞ và Stop | — | 1. ∞, Stop | 1. Dừng sau ván đang quay | Mock | High |
| CF7_AUTO_TC_008 | AUTO | Khóa bet, Menu | Auto | 1. +, −, Menu | 1. Không đổi, không mở | Mock | High |
| CF7_AUTO_TC_009 | AUTO | Auto đi qua ván thắng | Auto 5 | 1. Ván 2 thắng | 1. Đủ 5 ván | Mock | Critical |
| CF7_TURBO_TC_001 | TURBO | Bật, tắt | — | 1. ⚡ 2 lần | 1. Icon đổi | Mock | Medium |
| CF7_TURBO_TC_002 | TURBO | Nhanh hơn | — | 1. Đo 10 ván | 1. Nhanh hơn | Mock | Low |
| CF7_TURBO_TC_003 | TURBO | Request không đổi | — | 1. So | 1. Giống | Mock | High |

## 6. MENU, PT, RULES
| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| CF7_MENU_TC_001 | MENU | Mở, đóng | — | 1. ☰, ✕, Spin | 1. Đủ mục, quay được | Mock | High |
| CF7_MENU_TC_002 | MENU | Sound | — | 1. 2 lần | 1. Volume 0 rồi 1 | Mock | Medium |
| CF7_MENU_TC_003 | MENU | Giữ tắt âm | Off | 1. Reload | 1. Vẫn tắt | Mock | Medium |
| CF7_MENU_TC_004 | MENU | Không Exit với URL thường | — | 1. Mở | 1. Không Exit | Mock | Low |
| CF7_MENU_TC_005 | MENU | Exit, No | returnURL | 1. Exit, No | 1. Ở lại | Mock | Medium |
| CF7_MENU_TC_006 | MENU | Exit, Yes | returnURL | 1. Yes | 1. Chuyển URL | Mock | Medium |
| CF7_MENU_TC_007 | MENU | exitButton=enable | — | 1. Yes | 1. Gọi đóng cửa sổ | Mock | Low |
| CF7_MENU_TC_008 | MENU | Rules có EXIT GAME | returnURL | 1. Rules | 1. Hiện dòng EXIT GAME | Mock | Low |
| CF7_MENU_TC_009 | MENU | Khóa khi đang quay | Đang quay | 1. ☰ | 1. Không mở Rules | Mock | Low |
| CF7_PT_TC_001 | PT | Mở, chú thích, đóng | — | 1. Paytable | 1. Có chú thích, đóng được | Mock | High |
| CF7_PT_TC_002 | PT | Giá trị bet 0.10 | — | 1. Đọc | 1. Giá trị × 0.02 | Mock | Critical |
| CF7_PT_TC_003 | PT | Giá trị bet 5 | — | 1. Đọc | 1. Giá trị × 1 | Mock | High |
| CF7_PT_TC_004 | PT | Giá trị max bet, không tràn | — | 1. Đọc | 1. Giá trị × 200, không tràn | Mock | Medium |
| CF7_PT_TC_005 | PT | Sơ đồ 5 payline | — | 1. Cuộn xuống | 1. 5 sơ đồ đúng hình | Mock | High |
| CF7_PT_TC_006 | PT | Scatter ghi "Pays in any position" | — | 1. Đọc | 1. Đúng chữ, không lộ thẻ HTML | Mock | Low |
| CF7_RULES_TC_001 | RULES | Đủ mục | — | 1. Rules | 1. 5 reels 5 lines, các mục | Mock | High |
| CF7_RULES_TC_002 | RULES | Icon khớp UI | — | 1. So | 1. Giống nút thật; icon chuông đúng | Mock | Low |
| CF7_RULES_TC_003 | RULES | Ngữ pháp | — | 1. Đọc | 1. Không lỗi | Mock | Low |

## 7. HIST, NET, DEV, SEC
| TC ID | Module | Test Scenario | Pre-Condition | Test Steps | Expected Result | Chế độ | Priority |
|---|---|---|---|---|---|---|---|
| CF7_HIST_TC_001 | HIST | Mở, ngày, đóng | — | 1. History | 1. Hôm nay GMT+8, 4 cột | Live | High |
| CF7_HIST_TC_002 | HIST | Ván vừa quay | 2 ván | 1. History | 1. Có 2 ticket | Live | Critical |
| CF7_HIST_TC_003 | HIST | Request | — | 1. Xem | 1. 200, không "//" | Live | High |
| CF7_HIST_TC_004 | HIST | Ngày khác | — | 1. Hôm qua | 1. Đổi được | Live | Medium |
| CF7_NET_TC_001 | NET | Mất mạng khi rảnh | — | 1. Đóng WS | 1. Connection Error, reload quay được | Mock | High |
| CF7_NET_TC_002 | NET | Mất mạng sau Spin | — | 1. Ngắt, reload | 1. Không gửi lại bet | Mock | Critical |
| CF7_NET_TC_003 | NET | Heartbeat | ≥ 2 phút | 1. Theo dõi | 1. ~30 s, +0800 | Live | Medium |
| CF7_NET_TC_004 | NET | Mạng chậm | Trễ 30 s | 1. Bấm 5 lần | 1. 1 request | Mock | High |
| CF7_NET_TC_005 | NET | Session hết hạn | code 7 | 1. Spin | 1. Session Expired | Mock | Medium |
| CF7_DEV_TC_001 | DEV | Portrait, định dạng tiền | iPhone 13 | 1. Vào | 1. Đúng bố cục | Mock | High |
| CF7_DEV_TC_002 | DEV | Xoay ngang | — | 1. Landscape | 1. Thông báo | Mock | Medium |
| CF7_DEV_TC_003 | DEV | Desktop | 1920×1080 | 1. Chơi | 1. Canvas giữa, chơi được | Mock | Medium |
| CF7_DEV_TC_004 | DEV | 360×640 | — | 1. Mở | 1. Đủ nút | Mock | Low |
| CF7_DEV_TC_005 | DEV | Console | — | 1. 20 ván, popup | 1. Không lỗi mới | Mock | Low |
| CF7_SEC_TC_001 | SEC | totalBet sai | Proxy | 1. 0.11 | 1. Từ chối | Live | Critical |
| CF7_SEC_TC_002 | SEC | freeSpin=1 | Proxy | 1. Sửa | 1. Từ chối hoặc trừ tiền | Live | Critical |
| CF7_SEC_TC_003 | SEC | domination không khớp | Proxy | 1. domination 200 | 1. Từ chối hoặc khớp tiền trừ | Live | Critical |
