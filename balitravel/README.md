# Balitravel — Bạc Liêu

Bản ổn định ngày 2026-11-26: hành trình bản đồ Việt Nam → bảy huyện lịch sử của Bạc Liêu → bản đồ phố và mô hình Nhà Công tử.

## Đã có trong bản này

- Chuyển cảnh camera có thể cuộn thuận/ngược; có khoảng nghỉ ở bản đồ huyện và ngôi nhà.
- Mô hình 3D thật hiển thị bằng Three.js trong MapLibre, chỉ tải khi cần; có ảnh dự phòng khi tải hoặc WebGL lỗi.
- Mặt mái nhọn của nhà được quay về phía sông theo bản đồ; vị trí và tỷ lệ mang tính minh họa, chưa phải đo đạc thực địa.
- Bố cục desktop/mobile, điều hướng focus và chế độ giảm chuyển động.
- Thư viện và font được lưu local. Dữ liệu bản đồ phố và glyph từ OpenFreeMap vẫn cần kết nối mạng.

Bản thử nền nâng lên/tái dựng kiến trúc chưa được tích hợp trong bản phát hành này.

## Chạy tại máy

Trong thư mục `balitravel`:

```sh
python -m http.server 4173
```

Mở `http://localhost:4173/`. Không mở trực tiếp bằng `file://` vì website dùng ES modules.

Nếu phục vụ từ thư mục gốc repository, mở đường dẫn `/balitravel/`.

## Kiểm thử

```sh
node --test --test-reporter=dot tests/*.test.mjs
```

Bản phát hành được kiểm tra trên môi trường phát triển với 113 tests. Một số bài kiểm tra dữ liệu GIS còn tham chiếu dataset và môi trường Python ngoài repository; cần chuẩn bị các đầu vào được nêu trong `tests/detail-build.test.mjs` nếu chạy trên máy mới.

QA trình duyệt dùng Chrome desktop, gồm viewport 1440×900, 390×844, 320×568 và chế độ giảm chuyển động. Đây không phải kiểm thử trên điện thoại vật lý.

## Tài nguyên và nguồn

- `assets/`: GLB nén, scene Blender nguồn và ảnh render. Không chạy lại builder để ghi đè scene nguồn nếu chưa kiểm tra các chỉnh sửa thủ công.
- `tools/`: công cụ chuẩn bị bản đồ và model; môi trường Blender và công cụ nén là bước ngoại tuyến, không cần để chạy website.
- `data/`, `docs/research/`: nguồn dữ liệu và hồ sơ kiểm chứng.
- `vendor/`: thư viện, font và thông tin nguồn/giấy phép đi kèm. Việc đưa lên repo không thay đổi giấy phép của các tài nguyên đó.
