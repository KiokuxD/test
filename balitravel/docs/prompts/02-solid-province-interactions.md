# Vòng 2 — Khối tỉnh liền mạch và nhãn tương tác

## Mục tiêu đã được người dùng duyệt

Giữ bản đồ 34 tỉnh năm 2025 và mảng Bạc Liêu cũ trên Cà Mau. Thay hiệu ứng các bản sao 2D rời nhau bằng một khối nổi có mặt trên đặc và vách nối liền. Khi hover tỉnh trước 35% tiến độ, nâng nhẹ khối, đổi màu và hiển thị tên tỉnh trong tag bát giác với leader line đi chéo lên rồi ngang vào cạnh tag. Từ 45% khóa về Bạc Liêu. Không có tooltip native.

## Bất biến

- Giữ Lenis, GSAP, cửa sổ cuộn và sự kiện `enter-bac-lieu-detail`.
- Tên địa danh giữ tiếng Việt; nội dung hướng dẫn dùng tiếng Anh.
- Giữ palette kem/xanh/vàng, tương phản tăng nhẹ.
- Không đổi dữ liệu địa giới hoặc thư viện vendor.
- Mặt trên không kế thừa màu crater hoặc fill-opacity từ path nền.
- Geometry nhiều subpath phải được xử lý riêng, không nối các đảo bằng cạnh giả.

## Triển khai

1. Tái dùng dữ liệu path M/L/Z hiện có để dựng các mặt vách nối biên nền và biên mặt trên; mọi cạnh dùng đúng cùng phép scale/translate.
2. Dùng chung một renderer cho hover và trạng thái khóa Bạc Liêu; chỉ một target active.
3. Neo leader vào điểm thực sự nằm trong phần đất chính của tỉnh, không dùng tâm bbox khi có đảo xa.
4. Dựng tag bát giác theo kích thước text; chuyển phía hoặc giới hạn vị trí khi gần biên SVG. Leader có ba điểm không thẳng hàng, đi lên chéo rồi ngang.
5. Float dịch cả khối đồng bộ; không để mặt trên tách khỏi vách hoặc line neo sai vị trí.
6. Dừng hover/tween cũ trước khi khóa target và khi click dive.

## Phân công thực thi

- Agent typography: chỉ `index.html`, `styles.css`, font local.
- Agent geometry: chỉ `src/svg-geometry.js`, `tests/svg-geometry.test.mjs`; API `parseRings`, `solidGeometry`, `interiorAnchor`.
- Agent interaction: chỉ `src/effects.js`; tích hợp geometry và tái dùng toàn bộ DOM refs hiện có.
- Main: kiểm tra browser, xử lý tích hợp ở `main.js` khi có bằng chứng cần thiết và cập nhật tài liệu.
- Review read-only xác nhận: màu crater inline ở path nền truyền vào `<use>`; float cap độc lập và ba bản sao rời gây cảm giác nhiều tấm 2D. Dùng path riêng cho mặt trên/vách để loại bỏ phụ thuộc style nguồn.

## Nghiệm thu

Kiểm tra desktop/mobile, hover tỉnh Bắc và Nam, đảo rời, rời hover, scroll qua 35%/45%/62%/82%, cuộn ngược và click dive. Không tràn viewport, không xuất hiện nét trắng chia vách, không để màu crater lan sang mặt trên, không tăng DOM vô hạn. Test geometry phải có trường hợp nhiều ring và so khớp cạnh vách với cạnh mặt trên.
