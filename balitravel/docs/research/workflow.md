# Workflow Phase 2 — tiếp tục sau research

Cập nhật 2026-11-17 theo yêu cầu lưu workflow của user. Trạng thái: district-map slice đã tích hợp, đang kiểm chứng lifecycle/browser; chưa hoàn tất handoff. Xem checkpoint `../../START_HERE.md`.

## 1. Re-entry và truy xuất

1. Session ở `D:/OpenCode/Balitravel`; đọc START_HERE → AGENTS → phase-2-handoff → docs/research/INDEX.
2. Trong Serena, tìm memory topic `balitravel/phase-2-research` nếu active project là OpenCode. Memory là con trỏ; tài liệu trong repo là nội dung chính. Nếu active project khác không thấy memory, mở thẳng `docs/research/INDEX.md`.
3. Đọc `phase-2-logic.md` và chỉ đọc skill/reference khớp tác vụ; không nạp toàn bộ 89 file upstream.
4. Trước khi tin code claim, kiểm marker và hash bằng mem-verify; nếu stale thì đọc symbol thực bằng Serena/Codegraph, cập nhật claim.
   `docs/research/.memlock.json` đã seal 9 đoạn code; verifier còn gắn cờ các dòng research/URL không có marker code, nên không diễn giải exit tổng là toàn bộ research đã được máy xác minh. SHA256 upstream kiểm riêng qua download-manifest.

## 2. Chốt dữ liệu trước renderer

- Chọn snapshot Bạc Liêu lịch sử, xác minh membership bảy đơn vị cấp huyện và code/name từ nguồn gốc.
- Lưu GeoJSON/metadata/license/date/checksum; tách stable dataset ID khỏi mã hành chính chưa xác minh.
- Đo union/biên ngoài với silhouette Phase 1, dùng projection nhất quán; không coi bbox/affine khớp là coastline khớp.
- Chưa đạt data gate thì báo incomplete hoặc làm vertical slice thật; không vẽ bịa polygon/centroid/landmark.

## 3. Chốt lát cắt và logic trước code

- Dựa handoff, xác định module/state/trigger/ownership và test acceptance. Câu hỏi thiết kế dùng quy trình Superpowers, popup từng quyết định có ảnh hưởng; không hỏi lại bất biến đã chốt.
- Theo LOGIC-FIRST: Serena overview → full symbol bodies/references → Codegraph call path → reuse-audit → reuse check → logic note 5 dòng → EDIT SCOPE.
- Giữ một camera scroll driver Phase 1, semantic zoom/reverse, Lenis ticker, palette, typography và editor.
- Test-first: registration <=1 CSS px, reverse idempotent, anchor trong polygon, pins nguồn/a11y, reduced motion và reject data thiếu nguồn.

## 4. Triển khai SVG 2.5D nhẹ

- Pure-data state và shared cap/wall/shadow renderer; cache rings/anchor/bounds, một active district.
- Pulse cộng vào chiều cao, base cố định; giữ holes/islands/winding; không copy renderer V2 hoặc tự thêm WebGL/model runtime.
- GSAP core/timeline/scrolltrigger/performance đọc chọn lọc; cleanup scoped, không kill trigger camera Phase 1.
- Taste cho UI; Impeccable typeset/layout/adapt để hỗ trợ khi cần, giữ font/visual direction đã chốt.
- Model3D/Blender chỉ optional offline assets khi thực sự cần và được chọn; guide không phải geometry pháp lý.

## 5. Chia việc và review

- Riêng đợt hiện tại, user cho ba `xingchiapi/gpt-6-astra`; nhiệm vụ quá khó được dùng variant `high`. Không đổi mặc định các đợt sau. Sol giữ tích hợp/công việc còn lại. Tối đa bốn agent nền; giao từng phần độc lập, READ FIRST, READ-ONLY hoặc WRITE ONLY cụ thể.
- Không giao hai agent sửa cùng symbol; main chốt contract rồi mới tách implementation. Không poll/chờ agent; main làm phần không chồng lấn.
- Mỗi vòng diff <=400 dòng code; lưu checkpoint ngắn và review đối kháng trước mở rộng.
- Upstream skills tải về là vendor source, không tính 89 file là một implementation diff sản phẩm; không sửa upstream để qua checker.

## 6. Kiểm chứng và handoff

- Unit/data/geometry tests, node --check và browser bốn viewport: 1440×900, 1024×768, 768×1024, 390×844.
- Chụp giữa transition, max extrusion, sau reverse; resize giữa transition, hover nhanh, focus/keyboard/Escape, editor và Phase 1 regression.
- Đo script/paint/frame cost và active tweens; không suy SVG nhẹ đồng nghĩa không lag. Dừng loops inactive/hidden/reduced-motion.
- Báo rõ kết quả đo và visual user chưa nghiệm thu; cập nhật START_HERE, logic, nguồn và registry. Chỉ sửa memory liên quan, không nhân bản toàn bộ báo cáo vào Serena.
