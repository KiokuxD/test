# Skill registry — Phase 2

Cập nhật 2026-11-17. Đây là bản đồ tải chọn lọc, không nạp toàn bộ skill vào mỗi session.

## Đã tải local, commit cố định

Nguồn: `greensock/gsap-skills`, MIT, commit `aed9cfd3277740755f6bfc1155c7aa645403b760`. Mỗi thư mục giữ LICENSE nguyên bản; SHA-256 trong `download-manifest.json`.

| Skill | Đường dẫn từ root Balitravel | Khi dùng |
|---|---|---|
| gsap-core | `.opencode/skills/gsap-core/SKILL.md` | State tween, overwrite, matchMedia/reduced motion |
| gsap-timeline | `.opencode/skills/gsap-timeline/SKILL.md` | Sequencing/reverse transition, labels và playback |
| gsap-scrolltrigger | `.opencode/skills/gsap-scrolltrigger/SKILL.md` | Đồng bộ scroll, refresh/resize và cleanup scoped |
| gsap-performance | `.opencode/skills/gsap-performance/SKILL.md` | Cache/batch reads-writes, reuse tween, pause inactive |
| gsap-plugins | `.opencode/skills/gsap-plugins/SKILL.md` | Chỉ khi có nhu cầu plugin SVG thật; không tự thêm plugin |
| gsap-utils | `.opencode/skills/gsap-utils/SKILL.md` | Clamp/interpolate/progress mapping; tham khảo khi cần |

OpenCode docs xác nhận project `.opencode/skills/<id>/SKILL.md` được discovery. Session hiện tại chưa kiểm tra refresh catalog; nếu tool skill chưa thấy thì đọc file trực tiếp. Từ workspace root `D:/OpenCode`, discovery có thể chưa quét xuống Balitravel: mở session ở đúng project path. [Docs](https://opencode.ai/docs/skills/).

## Typography và bố cục — đã bổ sung

- **Impeccable 4.9.2**: đã lưu nguyên thư mục skill, 71 file gồm LICENSE/NOTICE, tại `.opencode/skills/impeccable/`. Repo `pbakaus/impeccable`, 111.708 sao main đọc live ngày 17/11/2026; commit `d41d9860b0094dcb68030657da63461212835aaa`, Apache-2.0. Entry `SKILL.md`; đọc chọn lọc `reference/typeset.md`, `reference/layout.md`, `reference/adapt.md`, `reference/craft-floor.md` khi thực hiện UI.
- Skill này có launcher tải binary engine lần đầu. **Chưa tải binary/chạy launcher**, chỉ lưu source/reference/scripts; khi áp dụng phải review cách thực thi trước, không coi engine đã cài. SKILL.md có fallback khi launcher không chạy: đọc project context trực tiếp và tiếp tục bằng công cụ được phép.
- **Taste upstream references**: `docs/research/upstream/taste/{layout-v4.md,cards.md,system.md,LICENSE}`. Repo `Leonxlnx/taste-skill`, 117.252 sao main đọc live; commit `f6b76575f949707b4e3c37cd86cb44b0b98643e8`, MIT. Đây là reference snapshot bổ sung, **không phải** cài lại đầy đủ taste skill; harness đã có skill cùng assets/scripts.
- **Stitch**: repo chính thức `google-labs-code/stitch-skills`, 9.889 sao main đọc live; commit `0337446dadde6f8c94210444e2aa9d546126480f`, Apache-2.0 theo agent audit. Chỉ lưu link: cần MCP/credentials riêng nên chưa tải/cài workflow.
- **Vercel web-design-guidelines**: harness đã có; supporting review focus/overflow/responsive, không phải skill sinh layout. Agent chưa audit đầy đủ license riêng/rules snapshot, không tải đè.

### Acceptance typography bắt buộc riêng cho Balitravel

Không đổi Lora/Desirable hoặc layout đã chốt chỉ vì skill gợi ý family khác. Khi có chỉnh chữ: kiểm tra glyph tiếng Việt thực có trong font, dấu tổ hợp, font load và missing weights; đo ink/stroke cả bốn phía dưới line-mask ở các viewport. Giữ heading hooks/IDs và crossfade; test chữ dài, zoom và mobile. Skill `typeset` không tự chứng minh các tiêu chí này đạt.

## Sẵn có trong harness — không tải đè

- `design-taste-frontend`: user yêu cầu dùng; giữ palette/typography và custom scrollytelling của brief, không thay bằng commercial starter/deal.
- `frontend-design`: supporting hierarchy/interaction, không gọi là skill chuyên 3D.
- `webapp-testing`: browser inspection và screenshot; dùng HTTP thay ví dụ file:// vì ES module.
- `using-superpowers`, `brainstorming`: quy trình câu hỏi thiết kế; handoff đã chốt thì không hỏi lại quyết định đã rõ.
- `LOGIC-FIRST.md` tại cấu hình OpenCode: đọc logic/reuse/note/edit scope trước sửa code; không phải skill tải từ GitHub.

## Guide tạo model — optional offline

`docs/research/upstream/blender/level-design.md` là guide upstream Blender MCP, **không phải SKILL.md**. Dùng tham khảo blockout, scale, modular instances, topology inspection và xuất asset khi user cần. Guide thiên game level; không dùng các kích thước giả định của nó làm số đo công trình Bạc Liêu.

Chưa tìm được skill chuyên dựng model 3D + SVG district geometry thỏa mọi điều kiện. Không tạo skill giả bằng cách đổi tên README/guide.

## Lưu ý review nội dung upstream

- Ví dụ kill mọi ScrollTrigger trong skill không áp dụng cho Phase 2: camera Phase 1 phải còn.
- Ví dụ `Max.max` trong scrolltrigger skill cần sửa thành API đúng nếu dùng; không copy code mà không test.
- Ưu tiên transform/opacity không đồng nghĩa đổi SVG d/viewBox miễn chi phí paint.
- Skill MIT và license runtime/vendor/ảnh/dataset là các giấy phép khác nhau.
