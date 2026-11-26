# Phase 2 — nguồn và công cụ AI

Kiểm chứng ngày 2026-11-17. Research-only; không cài dependency runtime/MCP, không đổi UI.

## Hướng triển khai đề xuất

Polygon thật → tiền xử lý projection/topology offline → geometry SVG tĩnh → shared cap/wall/shadow renderer → GSAP điều phối state/transition → browser kiểm chứng.

Đây là bản đồ hành chính tạo cảm giác 3D, không phải bản tái dựng đô thị chính xác. Nếu cần mô hình công trình thật, phải có ảnh/số đo/nguồn riêng; không suy tọa độ hoặc kiến trúc từ model sinh ảnh.

### Tạo chiều sâu mà giữ runtime nhẹ

- Dùng mặt cap sáng, wall tối cùng hue và bóng nhẹ; chân wall bám polygon nền, pulse chỉ đổi chiều cao.
- Cache rings/anchor/bounds một lần. Chỉ một district active. Không dựng mesh/model toàn thành phố trong browser.
- Tween transform/opacity khi phù hợp; thay path `d` để đổi chiều cao vẫn có chi phí CPU/paint, không được gọi là compositor-only.
- Đo CTM/layout theo resize/invalidation; không đo toàn bộ pins mỗi mousemove. Batch DOM reads trước writes.
- Dừng pulse/radar khi reverse, hidden tab hoặc reduced motion; cleanup chỉ tài nguyên Phase 2.
- Nếu dùng Blender: agent tạo asset ngoại tuyến, kiểm tra góc nhìn orthographic rồi xuất ảnh tối ưu. Người xem chỉ nhận SVG/ảnh; chưa triển khai và chưa benchmark.

## Repo đạt ngưỡng và giúp AI trực tiếp

Số sao dưới đây main đọc từ `stargazerCount` trong HTML GitHub ngày 17/11/2026; GitHub API main bị rate-limit 403 nên dùng trang chính repo. Số sao là snapshot, không phải hằng số.
File `github-evidence.json` giữ lần kiểm tra lại mới nhất, thời điểm UTC, đoạn HTML và hash trang. Số sao ở đó có thể nhích lên so với bảng ghi lúc khảo sát; mọi repo trong shortlist vẫn vượt 5.000. Không lưu toàn trang HTML lớn.

| Repo | Stars | Vai trò | License và giới hạn |
|---|---:|---|---|
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | 18.593 | Official AI skills: timeline, ScrollTrigger, performance, core, plugins, utils | Skill repo MIT. Đã tải 6 skill theo commit `aed9cfd3277740755f6bfc1155c7aa645403b760`. Không suy runtime GSAP là MIT. |
| [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | 34.738 | AI điều khiển Blender Python, dựng/sửa scene và xem/render để tự kiểm tra; tên cũ blender-mcp | MIT; third-party, không phải Blender official. Đã lưu level-design guide + license theo commit `b6a2ce30c14636a562b5549684d9db6fc01f29ab`; đây là guide, không phải SKILL.md. Chưa cài MCP/Blender. |
| [anthropics/skills](https://github.com/anthropics/skills) | 196.354 | Supporting frontend-design/webapp-testing; đã có skill tương ứng trong harness | Hai skill có Apache-2.0 riêng theo agent audit. Không phải skill geometry/3D chuyên dụng. Không cài đè bản sẵn có. |
| [remotion-dev/skills](https://github.com/remotion-dev/skills) | 7.390 | AI làm video/animation render offline | Chỉ lưu link ở đợt này: chưa audit đủ license và nội dung để tải/install. Không thay GSAP runtime. |

### Font chữ và bố cục — bổ sung

| Repo/skill | Stars main xác minh | Dùng cho Phase 2 | Lưu local |
|---|---:|---|---|
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable), `typeset` / `layout` / `adapt` | 111.708 | AI sửa hierarchy, line-height, responsive và spacing, giữ font đã xác nhận | Nguyên skill + license/notice, commit pinned; chưa chạy engine |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | 117.252 | AI thiết kế/kiểm tra layout/editorial; brief Balitravel ưu tiên hơn template | Ba layout/card/system references + MIT; skill đầy đủ đã có trong harness |
| [google-labs-code/stitch-skills](https://github.com/google-labs-code/stitch-skills) | 9.889 | Optional sinh variants layout desktop/mobile qua Stitch | Chỉ link vì chưa có MCP/credentials trong workflow này |

Xem `skill-registry.md` để biết đường dẫn/commit và giới hạn. Không tìm thấy bằng chứng skill đủ chuẩn chuyên kiểm glyph tiếng Việt và calligraphy ink clipping; vẫn phải kiểm trực tiếp font/render.

## Các ứng viên loại hoặc chưa tải

- `CloudAI-X/threejs-skills`: agent đọc 4.239 sao, dưới ngưỡng; không tải.
- `mapbox/mapbox-agent-skills`: 87 sao; `mapbox/mcp-server`: 372; `opengeos/geoai`: 3.477. Agent đã kiểm tra nhưng không đạt ngưỡng; không tải.
- `microsoft/skills`: 3.213 sao theo agent; không đạt ngưỡng.
- Cesium/TopoJSON/PROJ là công nghệ/reference, không mặc nhiên là công cụ hướng dẫn AI. Không dùng số sao thư viện để thay điều kiện AI-direct.
- TRELLIS/Hunyuan3D: agent có nghiên cứu thêm nhưng main chưa audit metadata/license đầy đủ; không đưa vào bộ tải. Model generative không thay thế địa giới hoặc landmark coordinates.

## Tài liệu đáng tin cho AI thực hiện đúng ý đồ

| Cần làm | Nguồn | Áp dụng và giới hạn |
|---|---|---|
| Giữ polygon, đảo, holes đúng | [IETF RFC 7946](https://www.rfc-editor.org/rfc/rfc7946) | Agent đọc chuẩn GeoJSON; lon/lat WGS84, Polygon/MultiPolygon, ring exterior/holes. Không được nối đảo bằng cạnh giả. |
| Giữ biên huyện chung khi tiền xử lý | [TopoJSON specification](https://github.com/topojson/topojson-specification/blob/master/README.md) | Reference shared arcs; không phải AI repo đề xuất, không tự bảo đảm simplify đúng topology. |
| Thống nhất projection | [PROJ docs](https://proj.org/en/stable/usage/projections.html) | Reference projection; tham số cụ thể phải khớp generator Phase 1. |
| Registration source/detail | [SVG WG getScreenCTM](https://svgwg.org/svg2-draft/types.html#__svg__SVGGraphicsElement__getScreenCTM), [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SVGGraphicsElement/getScreenCTM) | Main đọc MDN; CTM đổi hệ tọa độ. Kiểm tra null và đủ bốn góc khi rotation/skew; bbox khớp chưa chứng minh silhouette khớp. |
| Reduced motion + responsive cleanup | [GSAP matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/) | Main đọc docs trực tiếp và Context7. Context thu tween/trigger, revert khi điều kiện đổi. Không kill toàn bộ ScrollTrigger của trang. |
| Tránh animation tốn tài nguyên | [MDN animation performance](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate) | Main đọc: frame 60Hz khoảng 16,7ms cho cả script/layout/paint; đây là budget lý thuyết, chưa đo Balitravel. |
| Tạm dừng khi tab ẩn | [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) | Main đọc: visibilitychange/document.hidden; trình duyệt throttle không thay cleanup rõ ràng. |

## Gate trước code

Skill không cung cấp sẵn thuật toán kín vách, CTM <=1px hay xử lý khác biệt dataset. Các thuật toán này phải có test riêng trên polygon thật, holes/đảo, reverse/pulse/resize và browser measurements.

Chưa tuyên bố không lag hoặc đạt 60fps. Cần đo long frame, chi phí scripting/paint, số path/đỉnh, active tween và tải asset trên máy/viewport đại diện.
