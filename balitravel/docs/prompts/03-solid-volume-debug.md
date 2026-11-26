# Vòng 3 — Khối đặc và công cụ nghiệm thu

Người dùng xác nhận khối nâng còn có cảm giác rỗng. Không coi việc các đỉnh vách khớp mặt trên là bằng chứng đủ để nghiệm thu một khối đặc.

## Phân công

- GPT-6 Astra: điều tra và sửa geometry/render trong `src/svg-geometry.js`, `src/effects.js`, test geometry. Phải chứng minh nguyên nhân trước khi sửa; kiểm tra winding khi các quad vách chồng nhau, mặt trên, và phép dịch khi float. Không nối đảo hoặc bù bằng convex hull làm mất đường bờ lõm.
- GPT-6.1 Sol: prompt, bảng debug, kiểm tra và nghiệm thu. Bảng nằm riêng ở `src/debug-panel.js`, chỉ bật với `?debug=1`; đóng bảng phải dọn bộ lấy mẫu. Không thay đổi trạng thái game từ bảng.

## Màu đã chốt

Mặt trên `#E5B08B`, viền `#CB916B`, vách `#BC805D`: cam đất nhạt hợp nền kem. Giữ palette này khi sửa geometry.

## Tiêu chí nghiệm thu

1. Khối nâng có mặt đặc, vách kín, không xuất hiện khe xuyên nền do triệt tiêu winding; giữ đường bờ và đảo riêng.
2. Float không làm mặt trên tách vách; leader/radar theo đúng khối.
3. Desktop/mobile: hover, đổi tỉnh nhanh, rời hover, 35%/45%/62%/82%, cuộn ngược và click một lần.
4. Tag nằm trong viewport; ba điểm tạo đoạn chéo lên rồi ngang; không tooltip native.
5. Debug hiển thị progress/target/lift/scale/bob/camera/màu và bounds; URL bình thường không có bảng hay bộ lấy mẫu debug.
6. Test hồi quy phải bắt được nguyên nhân thực tế; có ảnh nghiệm thu desktop/mobile sau sửa.
