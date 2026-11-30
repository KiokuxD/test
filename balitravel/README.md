# Balitravel — Bạc Liêu

Bản xuất website ngày 2026-11-30, build `20261130-coastal-user-sky`: bản đồ Việt Nam, Bạc Liêu, Nhà Công tử và hành trình tới cảnh điện gió minh họa.

## Đã có trong bản này

- Chuyển cảnh camera có thể cuộn thuận/ngược; có khoảng nghỉ ở bản đồ huyện và ngôi nhà.
- Mô hình nhà hiển thị bằng Three.js trong MapLibre; cảnh biển dùng geometry cầu/turbine, ảnh trời và vật liệu nước Three Water.
- Mặt mái nhọn của nhà được quay về phía sông theo bản đồ; vị trí và tỷ lệ mang tính minh họa, chưa phải đo đạc thực địa.
- Bố cục desktop/mobile, điều hướng focus và chế độ giảm chuyển động.
- Thư viện và font được lưu local. Dữ liệu bản đồ phố và glyph từ OpenFreeMap vẫn cần kết nối mạng.

Cảnh điện gió có cuộn thuận/ngược, cánh quạt quay, mũi tên quay lại và chuyển cảnh xe về nhà. Nội dung trang riêng về ngôi nhà vẫn đang chờ; nút About được giữ vô hiệu hóa.

## Chạy tại máy

Trong thư mục `balitravel`:

```sh
python -m http.server 4173
```

Mở `http://localhost:4173/`. Không mở trực tiếp bằng `file://` vì website dùng ES modules.

Nếu phục vụ từ thư mục gốc repository, mở đường dẫn `/balitravel/`.

## Kiểm thử

Đây là bản xuất phục vụ website. Bộ test, công cụ xây dựng, tài liệu nghiên cứu và scene Blender nguồn được giữ trong môi trường phát triển, không kèm theo bản công khai này.

Trước phát hành, source đạt 335 unit test và camera-lab test. Bản xuất dưới subpath đạt 100 kiểm cảnh biển, 195 kiểm chuyển cảnh và 40 kiểm loading bằng Chrome headless, không có exception JavaScript được ghi nhận trong các lượt này.

Cảnh biển được kiểm ở desktop 1440×900, 1366×768, 1280×600 và chế độ giảm chuyển động. Lượt kiểm loading có thêm viewport 390×844; không coi đó là nghiệm thu toàn bộ hành trình trên mobile hoặc phép đo FPS màn hình.

## Tài nguyên và nguồn

- `assets/`: GLB nén, ảnh render và texture cần cho website; hai PNG render đã được bỏ metadata dựng hình, giữ nguyên pixel.
- `data/`: dữ liệu địa lý và tuyến đường phục vụ runtime, kèm dữ liệu nguồn hiện có.
- `vendor/`: thư viện, font và thông tin nguồn/giấy phép đi kèm. Việc đưa lên repo không thay đổi giấy phép của các tài nguyên đó.
