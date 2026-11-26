# Vòng 5 — Cuộn tự động và khối bám nền

Yêu cầu mới nhất thay thế cơ chế chọn vùng của vòng 4.

- Không cần click: scroll từ toàn cảnh tự đưa camera tới Bạc Liêu, reverse về toàn cảnh.
- Hover đầu bản đồ áp dụng mọi tỉnh, gồm Bạc Liêu cũ.
- Leader giữ kiểu ban đầu: interior anchor → chéo lên → ngang tới tag bát giác.
- Camera 0–80%, dim 20–55%, heading 45–65%, extrusion 50–80%, pulse 80–100% khi camera đã tới đích.
- Pulse đổi chiều cao nhẹ, đáy vách cố định trên nền. Không dịch cả khối lên khỏi sàn; giữ màu cam nhạt và geometry kín.
- Không dùng click dive hủy camera; Phase 2 event tạm dormant.
- Build `20261116-scroll5` cho entry và nested imports.

Astra sửa effects/main/test; Sol cập nhật HTML/debug/docs và chạy kiểm tra code. User tự nghiệm thu trực quan: giao checklist cụ thể, không tự đánh dấu visual pass.
