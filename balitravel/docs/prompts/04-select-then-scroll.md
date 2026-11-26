# Vòng 4 — Chọn vùng rồi cuộn vào vùng đó

## Yêu cầu đã làm rõ

Click Cà Mau hoặc Bạc Liêu để chọn: vùng được chọn nổi lên ngay, camera vẫn ở toàn cảnh. Cuộn xuống sau đó đưa camera vào đúng vùng đã chọn. Cuộn ngược đưa camera về toàn cảnh; không được khóa vĩnh viễn camera bằng click dive. Chưa chọn thì không tự zoom Bạc Liêu.

Hover ở bản đồ đầu phải hiện tên mọi tỉnh, gồm mảng Bạc Liêu cũ. Leader mảnh theo hình user: thẳng hoặc chéo rồi ngang đến tag; không đi xuyên tag. Chỉ Cà Mau/Bạc Liêu có quyền chọn/zoom trong vòng này.

## Nguyên nhân cũ

`attachClickDive` hủy panTween và ScrollTrigger của camera, đặt diving vĩnh viễn và làm mờ tỉnh khác. Cơ chế này không phù hợp luồng chọn rồi cuộn có thể đảo ngược.

## Phân công

- Astra: sửa `src/effects.js`, `src/main.js`, test luồng chọn. Giữ geometry đặc, màu cam và các thông số Lenis/scrub; tách selection khỏi progress, mọi thao tác camera phải đảo ngược được.
- Sol: version tài nguyên trong `index.html`, hướng dẫn tiếng Anh, build/selection debug trong `src/debug-panel.js`; kiểm tra browser và review.
- Build chung: `20261116-selection4`. Version cả CSS, module entry và nested imports để tránh cache bản cũ. Không xóa dữ liệu browser toàn cục.

## Nghiệm thu

1. Chưa chọn: cuộn không tự zoom hoặc tự khóa Bạc Liêu.
2. Hover mọi tỉnh có tên đúng và leader nối tag; leave không để tag cũ.
3. Click Bạc Liêu: nổi ngay, camera không đổi khi chưa cuộn; leave giữ lựa chọn.
4. Cuộn xuống: camera vào Bạc Liêu; cuộn ngược về toàn cảnh.
5. Cà Mau tương tự với bbox riêng; tỉnh khác không kích hoạt zoom.
6. Click lặp và resize không giết camera hoặc tạo trigger vô hạn.
7. Desktop/mobile không tràn, khối không rỗng; debug hiển thị build mới, route thường không panel.
