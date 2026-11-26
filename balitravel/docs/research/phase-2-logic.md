# Phase 2 — logic và quyết định để tiếp tục

Ngày khảo sát: 2026-11-16; cập nhật implementation checkpoint: 2026-11-17. Controller đang được regression/review, chưa nghiệm thu toàn bộ Phase 2.

## Bằng chứng khảo sát

Đã gọi Serena `initial_instructions`, overview, `find_symbol(include_body=True)` và references; Codegraph query đúng `D:/OpenCode/Balitravel`; đã chạy wrapper rea-map. Không coi kết quả reference rỗng là bằng chứng không có caller: Codegraph và thân bootstrap cho thấy quan hệ gọi.

- `bootstrap` tải/validate district artifact, thay silhouette Bạc Liêu bằng union đã được user duyệt trước đo bbox; tạo detail adapter cạnh camera hiện có. `onJourney` gọi detail update, chỉ trực tiếp cập nhật extrusion khi detail không active; expose `detail` trong `window.Balitravel`. {{src/main.js:67-152#bootstrap}}
- Camera có một driver progress: đạt target ở 80%, vẫn giữ reverse; dim 20–55%. Không thay bằng click dive hoặc kill driver để mở detail. {{src/effects.js:215-260#createCameraRig}}
- `attachClickDive` hiện no-op. Không khôi phục flow click cũ chỉ vì tài liệu AGENTS cũ còn mô tả event. {{src/effects.js:384-386#attachClickDive}}
- `initSmoothScroll` giữ Lenis lerp 0.08, wheelMultiplier 0.9 và gsap ticker. {{src/main.js:59-65#initSmoothScroll}}
- `solidRenderer` dùng path độc lập, WeakMap cache rings/anchor/bounds, một state và một active path. Renderer còn gắn label/radar/DOM refs Phase 1 nên không copy nguyên thành renderer district thứ hai. {{src/effects.js:86-165#solidRenderer}}
- `solidGeometry` dựng cap/wall theo từng ring, chuẩn hóa winding các wall quad. Tham số `bob` của helper dịch cả đáy, nên không truyền bob dao động trực tiếp khi cần chân bám nền. {{src/svg-geometry.js:65-87#solidGeometry}}
- Adapter `extrusionTransform` cộng bob vào lift và truyền bob=0; đây là contract grounded pulse đang được Phase 1 sử dụng. {{src/effects.js:22-24#extrusionTransform}}
- `interiorAnchor` quét khoảng giao trong polygon, tránh hole; tái sử dụng thay bbox center cho label. {{src/svg-geometry.js:102-142#interiorAnchor}}
- Generator nguồn hiện chọn Bạc Liêu từ Simplemaps, dùng Mercator chung với dataset 34 tỉnh, simplify 0.55 và lọc ring diện tích <6. Không sửa tay generated geometry. {{tools/build-map-data.mjs:117-175}}

## Reuse check

1. Đã có SVG layers, parser M/L/Z, anchor, solid geometry, camera driver, hover, HUD và GSAP/Lenis.
2. Hướng đề xuất: detail module nhỏ cùng state contract; tách phần render geometry khỏi phần label/radar nếu cần dùng chung, sau khi đọc thân hàm/caller và viết logic note.
3. Không dựng lại smooth scroll/camera, không sao chép renderer thành V2, không thêm framework/Three.js chỉ để giả 3D.
4. Trước file/hàm code mới: chạy Serena search + Codegraph + reuse-audit trên tên/phạm vi cụ thể. Nghiên cứu này chưa thay thế gate trước edit.

## Quyết định từ user

- Ưu tiên SVG 2.5D để tạo cảm giác khối; model 3D là optional offline asset, không mặc định runtime.
- Dùng taste skill cho UI; dùng Superpowers cho câu hỏi thiết kế, hỏi từng quyết định có ý nghĩa.
- Lưu nguồn/logic/skill để session sau tiếp tục được; không dùng trí nhớ hội thoại làm nguồn duy nhất.
- User đã chọn dùng union bảy district ADM2 làm silhouette cho cả Phase 1 và Phase 2; giữ hình học thật, không warp/clip để che lệch dataset nền.
- Riêng đợt kiểm chứng hiện tại dùng ba Astra; có thể nâng `high` cho nhiệm vụ khó. Không đổi mặc định model cho các đợt sau.

## Blocker dữ liệu đã phát hiện

- Danh mục lịch sử: TP Bạc Liêu, TX Giá Rai, huyện Đông Hải, Hòa Bình, Hồng Dân, Phước Long, Vĩnh Lợi. Đây là **7 đơn vị cấp huyện**, không phải 7 huyện.
- Nguồn pháp lý: [QCVN 02:2022/BXD, PDF trang 31](https://datafiles.chinhphu.vn/cpp/files/vbpq/2022/10/02-bxd.pdf); [NQ 202/2025/QH15 được Chính phủ công bố](https://baochinhphu.vn/nghi-quyet-cua-quoc-hoi-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-102250612191145158.htm); [Luật 72/2025/QH15, Điều 1/51](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-so-72-2025-qh15-to-chuc-chinh-quyen-dia-phuong-119250618161434371.htm).
- GeoBoundaries ADM2 snapshot đại diện 2020, CC BY 3.0 IGO; đã chốt bảy spatial members qua audit. Chưa xác minh mã hành chính từ nguồn nhà nước; không biến shapeID thành mã hành chính chính thức.
- [Metadata dataset](https://www.geoboundaries.org/api/current/gbOpen/VNM/ADM2/); [GeoJSON cố định snapshot](https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/9469f09/releaseData/gbOpen/VNM/ADM2/geoBoundaries-VNM-ADM2_simplified.geojson).
- Audit đã đo union so Simplemaps: IoU xấp xỉ 0,848137, symmetric difference xấp xỉ 401,968 km² (`phase-2-data-audit.json`). Builder GEOS xác nhận valid coverage/overlap 0; artifact giữ 686 đỉnh district, union 354 đỉnh. Kiểm chứng tái lập qua `tests/detail-build.test.mjs`; source/checksum ở `data/sources/`.
- Union có xấp xỉ 25,913 km² ngoài Cà Mau trong dataset nền 34 tỉnh. Diagnostics giữ sai khác, không chỉnh biên để che. Pin chưa qua provenance gate nên `pins` rỗng.
- Không ép affine/morph/clip để che khác biệt coastline. Cần chốt nguồn chung hoặc báo sai lệch trước transition <=1 CSS px.

## Bước tiếp theo sau district-map slice

1. Hoàn tất controller regression hành vi và rollback/stale-callback/reduced-motion; test regex cũ chưa chứng minh lifecycle.
2. Đo registration trong browser với camera interpolation, reverse/resize và đủ bốn viewport thực; không suy từ sample gate thuần dữ liệu.
3. Kiểm tra hình ảnh/readability, max extrusion, keyboard/focus, editor và performance. Detail hiện giữ kích thước entry, chưa có camera phóng lớn thứ hai.
4. Chỉ thêm pins khi có tọa độ/nguồn phù hợp; không điền dữ liệu phỏng đoán để đạt số lượng handoff.
5. Giữ logic note/EDIT SCOPE, diff <=400 dòng và review đối kháng cho vòng tiếp theo. Cập nhật START_HERE và Serena bằng bằng chứng mới.
