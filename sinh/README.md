# Ôn tập Sinh học 12 — Giữa kì 1 (Kết nối tri thức)

Trang ôn tập tương tác cho **bài kiểm tra giữa kì 1 môn Sinh học 12**, biên soạn bám sát đề cương gồm **206 câu hỏi** (trắc nghiệm nhiều lựa chọn, chia 4 mức B – H – VD).

## Nội dung

| Bài | Chủ đề | Số câu |
|-----|--------|:------:|
| 1 | DNA và cơ chế tái bản | 35 |
| 2 | Gene, quá trình truyền đạt thông tin di truyền và hệ gene | 35 |
| 3 | Điều hòa hoạt động gene (operon Lac) | 35 |
| 4 | Đột biến gene | 35 |
| 5 | Công nghệ gene | 31 |
| 7 | Cấu trúc và chức năng nhiễm sắc thể | 30 |
| 12 | Đột biến nhiễm sắc thể | 35 |

## Cách biên soạn

- **Chỉ giữ kiến thức đúng** — các đáp án đã được xác định từ đề gốc, loại bỏ toàn bộ phương án nhiễu để tránh ghi nhớ sai.
- **Xâu chuỗi mạch kiến thức**: DNA & tái bản → phiên mã/dịch mã → điều hòa gene → đột biến gene → công nghệ gene → NST & đột biến NST.
- **Không dùng bảng nhiều chữ** — thay bằng thẻ tóm tắt ngắn, mỗi thẻ một cụm kiến thức.
- Mỗi thẻ có 3 lớp thông tin tách màu rõ ràng:
  - 🔴 **Bắt buộc nhớ** — phần tối thiểu phải thuộc
  - 🟡 **Mẹo nhớ** — mnemonic, từ khóa neo, cách nhận diện nhanh
  - 🟣 **Công thức / bài mẫu** — lời giải tắt cho các câu vận dụng

## Tính năng

- **24 thẻ kiến thức** chia theo 7 bài + 1 tab tổng hợp.
- **Tab ⭐ Bắt buộc nhớ** — cheat sheet gồm: con số phải nhớ, từ khóa → đáp án, và các bẫy thường gặp trong đề.
- **Chế độ ẩn từ khóa** — che các từ khóa quan trọng để tự nhẩm (active recall), chạm để lật lại.
- **Chế độ thẻ lật** — ôn từng thẻ toàn màn hình, vuốt trái/phải để chuyển, đánh dấu đã thuộc.
- **Thẻ ngẫu nhiên** — xáo trộn để tự kiểm tra, không theo thứ tự.
- **Lưu tiến độ** vào `localStorage` — đóng trang vẫn còn.
- Giao diện tối ưu riêng cho điện thoại: accordion, thanh tiến độ, safe-area cho iPhone, có thể thêm vào màn hình chính.

## Hai phiên bản

- `index.html` — **bản mobile** (mặc định), thiết kế dạng app cho điện thoại.
- `desktop.html` — bản desktop, bố cục nhiều cột cho màn hình rộng.

## Cách dùng

### Chạy trực tiếp
Mở `index.html` bằng trình duyệt bất kỳ — không cần server, không cần cài đặt.

### Chạy local server (khuyến nghị khi test trên điện thoại)
```bash
python -m http.server 8000
```
Rồi truy cập `http://localhost:8000/sinh/`.

### Đưa lên điện thoại
Mở trang bằng Safari/Chrome trên điện thoại → **Chia sẻ** → **Thêm vào màn hình chính** để chạy như app.

## Ghi chú

Một số câu trong đề cương có đáp án in đỏ chưa khớp với SGK (ví dụ câu về "cơ thể soma thừa 1 NST so với 2n" — theo SGK là **thể ba 2n+1**). Những chỗ này được ghi chú rõ trong thẻ tương ứng để tránh nhầm lẫn.
