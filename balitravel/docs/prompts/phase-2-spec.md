# TECHNICAL SPECIFICATION PROMPT — PHASE 2
# Bạc Liêu Detail Map: Semantic Zoom, Districts & Landmark Pins

> Đây là prompt handoff dùng khi mở session mới. Đọc toàn bộ trước khi code.

## READ FIRST — Áp dụng trước khi làm việc với mọi project

Đọc và tuân thủ theo thứ tự, trước khi khảo sát hoặc sửa code:

1. `C:\Users\kienq\.config\opencode\AGENTS.md` — global rules cho mọi project/session.
2. `D:\OpenCode\AGENTS.md` — workspace rules và danh sách tài liệu READ FIRST.
3. Các tài liệu được workspace yêu cầu: `USER-PLAYBOOK.md`, `PHAN-TICH-TU-DUY-CACH-LAM-VIEC.md`, `BAO-CAO-YEU-CAU-LAP-LAI.md`, `MEMORY/INDEX.md`, `MEMORY/MEMORY-PROTOCOL.md`. Chỉ mở memory chuyên đề liên quan theo index, không đọc cả thư mục.
4. `C:\Users\kienq\.config\opencode\LOGIC-FIRST.md` trước khi sửa code; `D:\OpenCode\MEMORY\REUSE-FIRST.md` trước khi tạo hàm/file; `D:\OpenCode\MEMORY\EDIT-NOT-REWRITE.md` trước khi sửa code hiện có.
5. `D:\OpenCode\Balitravel\AGENTS.md` và `START_HERE.md` — quy ước và trạng thái project cụ thể.
6. Prompt này; sau đó khởi tạo Serena, khảo sát Codegraph và viết reuse check/logic note.

Đây là thứ tự đọc đầu phiên, không phải yêu cầu đọc lại cùng file sau mỗi thao tác. Nếu môi trường đã nạp nguyên văn một tài liệu vào context, dùng nội dung đó và chỉ đọc lại khi có bằng chứng file đã đổi.

## 0. Project, model allocation và nguyên tắc làm việc

**Canonical project path:** `D:\OpenCode\Balitravel`.

Không dùng `D:\Balitravel` trừ khi đã xác nhận đó là worktree khác chứa đúng source. Không tạo implementation song song ở hai đường dẫn.

### Phân công model

- **GPT-6.1 Sol:** điều phối, viết prompt, nghiên cứu nguồn dữ liệu, review, kiểm chứng, acceptance và code thông thường.
- **GPT-6 Astra:** geometry SVG phức tạp, affine registration, animation chuyển cảnh, projection và performance khó.
- Sol phải nghiệm thu output của Astra bằng test và bằng chứng cụ thể; không coi báo cáo agent là acceptance.

### Bất biến từ Phase 1

- Giữ Lenis `lerp: 0.08`, `wheelMultiplier: 0.9`, GSAP ticker synchronization.
- Giữ ScrollTrigger `scrub: 1.2` và SVG base viewBox `0 0 1000 1600`.
- Giữ semantic zoom tự động theo scroll hiện tại: Phase 1 đưa camera về Bạc Liêu; không yêu cầu người dùng click để chọn region.
- Giữ các cửa sổ Phase 1: camera `0–80%`, dim `20–55%`, heading `45–65%`, extrusion `50–80%`, pulse sau khi zoom tối đa.
- Không hủy ScrollTrigger camera hoặc làm mất khả năng reverse scroll.
- Không khôi phục click dive cũ. Event `enter-bac-lieu-detail` hiện là hook tương lai/dormant nếu chưa có flow Phase 2 hoàn chỉnh.
- Khối Bạc Liêu phải là geometry đặc, chân bám nền khi pulse; không quay lại các `<use>` xếp tầng rời nhau.
- Giữ cream/teal/warm orange palette, typography hiện tại và editor `?edit=1`.
- Không thêm native SVG `<title>` hoặc browser tooltip tên đối tượng.

## 1. Quy trình bắt buộc trước khi sửa code

### 1.1 Serena và Codegraph

Trước khi tạo hoặc sửa file, thực hiện tuần tự:

1. Gọi `tools.serena.initial_instructions()` trong `execute`; đọc manual và dùng đúng session Serena.
2. Gọi đúng project path:

```js
await tools.codegraph.codegraph_explore({
  projectPath: "D:\\OpenCode\\Balitravel",
  query: "Phase 1 bootstrap mountVietnamMap createCameraRig createExtrusionRig attachClickDive ScrollTrigger Lenis solidRenderer map-data province geometry",
  maxFiles: 12
});
```

3. Truy vết call path từ `bootstrap` tới camera/extrusion/event/state trước khi sửa.
4. Dùng Serena overview để lập bản đồ symbol; dùng `find_symbol(..., include_body=true)` đọc **toàn bộ thân hàm** của mọi symbol sẽ sửa; dùng `find_referencing_symbols` trước khi đổi signature.

Nếu Codegraph hoặc Serena không khả dụng trong session mới, dừng ở bước khảo sát và báo blocker; không giả vờ đã dùng chúng, không tự thay bằng đọc lướt.

### 1.2 REUSE-FIRST và LOGIC-FIRST

Viết trong report trước khi edit:

**Reuse check**

1. Phase 1 đã có SVG map, geometry parser/anchor/solid renderer, camera rig, smooth scroll, HUD và state nào?
2. Có thể mở rộng state/renderer hiện tại bằng props hoặc module mới nhỏ nào?
3. Những phần nào không được dựng lại?
4. Có file/hàm tương tự nào sẽ tái sử dụng?

**Logic note 5 dòng cho từng file/symbol**

1. Hiện tại symbol làm gì?
2. Ai gọi hoặc phụ thuộc vào nó?
3. Invariant nào phải giữ?
4. Chính xác vùng nào sẽ đổi?
5. Vùng/file nào tuyệt đối không đụng?

Không có logic note thì không edit. Dùng edit cục bộ/symbol edit, diff mỗi vòng <=400 dòng. Không tạo `BacLieuMapV2`, `MapNew`, `zoom_fixed` hoặc bản sao tương tự.

## 2. Mục tiêu Phase 2

Xây LOD 2 cho khu vực Bạc Liêu cũ, được kích hoạt sau khi Phase 1 đã semantic-zoom tới vùng Bạc Liêu. LOD 2 cần có:

- Bản đồ hành chính chi tiết với các đơn vị cấp huyện/thành phố phù hợp **với dữ liệu pháp lý và nguồn địa lý đã xác minh**.
- Landmark pins có keyboard access, hover/focus state và micro-preview card.
- Chuyển cảnh vào/ra có screen-space registration ổn định, không jump khi thay viewBox/SVG.
- Reverse transition về Phase 1, trả lại quyền điều khiển scroll và state sạch.

### Không được giả định dữ liệu

Danh sách “7 huyện” trong prompt cũ là một giả định cần kiểm chứng. Trước khi dựng path:

- Xác định rõ đang mô tả **Bạc Liêu lịch sử trước sáp nhập** hay đơn vị hành chính hiện hành.
- Lưu nguồn GeoJSON/shapefile, giấy phép, ngày truy cập và mapping code/name.
- Không tự vẽ hoặc tự bịa polygon, centroid, coastline, route hay landmark coordinate để lấp chỗ trống.
- Nếu dữ liệu chưa đủ, dựng vertical slice với 1–2 district/landmark và báo rõ phần còn thiếu; không tạo fake-complete map.

## 3. Kiến trúc LOD 2

Tạo một module/detail component riêng, nhưng tái sử dụng geometry helpers và state contracts của Phase 1. Không thay toàn bộ `main.js` hoặc `effects.js` nếu chỉ cần adapter.

SVG detail đề xuất `viewBox="0 0 1000 800"`, thứ tự lớp:

1. `#bl-sea-contours` — trang trí, `pointer-events:none`.
2. `#bl-ambient-shadow` — shadow độc lập, không kế thừa fill từ source.
3. `#bl-districts-base` — polygon/path district thật.
4. `#bl-district-elevated` — cap/wall/hover decoration, chỉ một active target.
5. `#bl-typography-and-routes` — labels/routes, `pointer-events:none`.
6. `#bl-landmark-pins` — pins tương tác, keyboard accessible.

Mỗi layer phải có contract và test DOM tối thiểu. Không dùng `<use>` nếu source inline fill/fillOpacity có thể làm sai màu; ưu tiên path độc lập khi cần.

## 3.1. Bắt buộc xử lý bản đồ 3D/2.5D

Bản đồ chi tiết không được chỉ là các path phẳng đổi màu. District phải có cảm giác là những khối địa hình hành chính liên tục, cùng ngồi trên một mặt nền.

### Mô hình ưu tiên

- Ưu tiên **SVG 2.5D bằng path độc lập** để tái sử dụng pipeline Phase 1; chưa chuyển sang WebGL hoặc Three.js nếu SVG vẫn đáp ứng chất lượng.
- Mỗi district active cần có `base`, `wall` và `cap` hoặc một renderer tương đương. Không dùng các `<use>` xếp tầng rời nhau làm giả vách.
- `cap` dùng geometry đã scale/translate từ polygon gốc; `wall` dùng chính các đỉnh tương ứng với cap. Không được lấy bbox center làm transform center nếu làm sai hình học lõm.
- District có nhiều ring phải giữ riêng từng đảo/lỗ; tuyệt đối không nối các island bằng cạnh giả hoặc convex hull.

### Invariants hình học

1. Mặt trên kín, vách kín, không có vùng trong suốt ngoài các hole hợp lệ của dữ liệu.
2. Chân mọi vách luôn nằm trên mặt nền; khi khối pulse/hover, chỉ thay đổi độ cao hoặc scale theo trục đã định, không dịch cả khối khỏi sàn.
3. Các quad vách phải có winding nhất quán để `fill-rule: nonzero` không triệt tiêu những vùng chồng nhau. Test phải có polygon lõm thật và dữ liệu district thật.
4. Pulse giữ đáy cố định và chỉ dao động chiều cao nhẹ; `bob` cộng vào độ nâng của cap và đầu trên vách, không dịch đáy. Khi dừng pulse, bob về 0 nhưng giữ độ nâng cơ sở đang có; chỉ khi hạ khối hoàn toàn thì lift về 0.
5. Cap, wall và shadow có fill/opacity/stroke độc lập với path nguồn; không để inline style của source truyền màu crater hoặc opacity sai sang khối nổi.
6. Không có seam trắng, khe dưới đáy, mặt vách đảo hướng, z-fighting hoặc sliver do rounding. Số làm tròn chỉ ở bước serialize cuối.

### Renderer và trạng thái 3D

Tạo hoặc mở rộng một renderer dùng chung cho district hover, selected district và transition. Renderer phải nhận state thuần dữ liệu tương tự:

```js
{
  path,
  lift: 0,
  scale: 1,
  bob: 0,
  active: false,
  hovered: false,
  locked: false
}
```

Renderer phải:

- cache rings, anchor và base bounds một lần;
- render cap/wall/shadow từ cùng một state trong một hàm update;
- chỉ cho một district active trong mỗi frame;
- stop/kills tween cũ trước khi đổi district hoặc reverse transition;
- hỗ trợ `prefers-reduced-motion` bằng trạng thái tĩnh nhưng vẫn giữ khối kín;
- expose diagnostics trong debug mode: district id, lift, bob, scale, cap/wall path length, wall visibility, base-cap contact và active tween count.

### Ánh sáng và màu

- Giữ palette cream/teal/warm orange của Phase 1; không thêm gradient 3D nặng hoặc màu neon.
- Cap sáng hơn, wall tối hơn cùng hue, shadow mềm và thấp; đường ranh huyện vẫn đọc được khi cap nâng.
- District chưa active không được đổi màu ngoài mức dimming đã định; hover phải có contrast đủ nhưng không làm mất toàn bản đồ.

### 3D transition và kiểm thử hình học

- Trong semantic zoom, silhouette Bạc Liêu ở LOD 1 phải khớp silhouette detail ở LOD 2 trước khi district walls/labels/pins xuất hiện.
- Transition không được làm cap/wall nhảy độ cao, lộ mặt đáy hoặc mất anchor. Cross-dissolve chỉ bắt đầu sau khi registration đạt sai số cho phép.
- Test bắt buộc: polygon lõm, nhiều ring, hole, district thật, hover nhanh A→B→leave, pulse ở max zoom, reverse khi đang pulse và resize trong transition.
- Browser inspection phải chụp ít nhất một frame giữa transition, một frame max extrusion và một frame sau reverse ở desktop/mobile để kiểm tra trực quan khe/rỗng/seam.

### Ranh giới SVG 2.5D và 3D thật

Không gọi đây là true 3D nếu chỉ có SVG extrusion. Nếu sau này cần xoay camera, perspective, occlusion hoặc terrain thật vượt khả năng SVG, phải viết proposal riêng nêu chi phí, dependency, accessibility fallback và lý do SVG 2.5D không đủ. Không tự thêm WebGL vào Phase 2 chỉ để tạo cảm giác “3D”.

## 4. State machine và transition contract

State tối thiểu:

```text
PHASE_1_OVERVIEW
  -> P2_TRANSITION_IN
  -> P2_OVERVIEW_IDLE
  <-> P2_DISTRICT_HOVER
  <-> P2_PIN_ACTIVE
  -> P2_TRANSITION_OUT
  -> PHASE_1_OVERVIEW
```

Quy tắc:

- Phase 2 chỉ bắt đầu khi Phase 1 camera đã tới target và có trigger rõ ràng; không tự cạnh tranh với Phase 1 ScrollTrigger.
- Trong transition, khóa pointer events của detail layer và hủy/giữ đúng tween liên quan; không kill camera tween không thuộc Phase 2.
- `ResizeObserver` hoặc resize handler phải re-register screen-space alignment; debounce hợp lý.
- Reverse phải idempotent: click Back nhiều lần không tạo transition chồng, không tạo trigger vô hạn, không để detail SVG còn visible/pointer-events.
- Event đề xuất:

```js
new CustomEvent("enter-bac-lieu-detail", {
  detail: { sourceId: "VN-55", sourceBBox, sourceScreenBounds, sourceViewBox }
});
new CustomEvent("exit-bac-lieu-detail", {
  detail: { reason: "back" | "reverse-scroll" }
});
```

Giữ backward compatibility với event hiện có; không tự đổi payload cũ nếu chưa có caller migration.

## 5. Screen-space registration

Không dùng scale ước lượng bằng width riêng lẻ. Cache và test transform qua screen CTM:

```js
function screenBounds(svg, node) {
  const box = node.getBBox();
  const ctm = node.getScreenCTM();
  if (!ctm) throw new Error("Target has no screen CTM");
  const p = svg.createSVGPoint();
  p.x = box.x;
  p.y = box.y;
  const a = p.matrixTransform(ctm);
  p.x = box.x + box.width;
  p.y = box.y + box.height;
  const b = p.matrixTransform(ctm);
  return { left: a.x, top: a.y, width: b.x-a.x, height: b.y-a.y,
    cx: (a.x+b.x)/2, cy: (a.y+b.y)/2 };
}
```

Trước transition:

- Đo source `#VN-55` sau khi Phase 1 target camera ổn định.
- Đo detail silhouette ở trạng thái đích.
- Công thức hai góc trên chỉ áp dụng khi CTM không có rotation/skew. Trường hợp tổng quát phải biến đổi đủ bốn góc rồi lấy min/max, hoặc dùng landmark tương ứng để xác minh registration.
- Tính transform bằng CTM giữa hai hệ tọa độ, không dùng bbox width ratio đơn lẻ để khẳng định silhouette khớp. Hai dataset phải dùng chung projection và biên ngoài tương thích; một affine transform không thể sửa hai đường bờ khác hình dạng. Kiểm tra tỷ lệ preserveAspectRatio và báo sai lệch dữ liệu trước khi morph.
- Cross-dissolve source/detail chỉ sau khi registration sai số <=1 CSS px trong test viewport.
- Dùng `vector-effect:non-scaling-stroke`; gỡ `will-change` sau transition.

## 6. Districts, pins và interaction

### Districts

- Dataset thật: `id`, stable code, display name, source, centroid/label anchor.
- Label anchor phải là điểm trong polygon; bbox center chỉ dùng khi đã chứng minh nằm trong polygon.
- Hover nâng nhẹ bằng shared solid renderer hoặc adapter có cùng invariant: cap/wall/base liên tục, không seam/hollow.
- Hỗ trợ mouse, touch phù hợp và keyboard focus; focus không phụ thuộc hover.

### Landmark pins

Chỉ dùng landmarks đã có nguồn xác minh. Mỗi pin cần:

- stable id, display name, district id, category, coordinates, source/credit, optional image source/license;
- `<g class="bl-pin" tabindex="0" role="button" aria-label="...">`;
- ground shadow, stem, head, index và pulse tách layer;
- reduced-motion fallback: không elastic/radar loop nếu user yêu cầu reduced motion;
- micro-card clamp trong viewport, không che nút/không tràn màn hình, đóng được bằng Escape và mất khi blur/leave.

Magnetic pull chỉ là microinteraction; cache pin centers, không gọi `getBBox()`/`getBoundingClientRect()` cho mọi pin ở mỗi mousemove. Cập nhật cache khi resize/CTM thay đổi.

## 7. Data, accessibility và performance

- Dữ liệu địa lý và landmark tách khỏi renderer; schema có source/license/date.
- Không tải ảnh không có license; nếu chưa có ảnh, dùng placeholder trạng thái rõ ràng hoặc bỏ thumbnail.
- Tên tiếng Việt giữ dấu trong UI; label decorative có thể dùng ASCII chỉ khi đã ghi rõ lý do.
- `prefers-reduced-motion` phải dừng elastic, radar loop và transition dài; nội dung vẫn visible.
- Không để interval/listener/ScrollTrigger tồn tại sau reverse/unmount.
- Không layout-read trong animation loop nếu có thể cache; chỉ invalidate qua ResizeObserver/resize.
- Không thêm dependency trước khi kiểm tra dependency hiện có.

## 8. Test-first và verification gate

Trước implementation phải có failing tests cho:

1. registration source/detail sai số screen <=1px;
2. reverse trả đúng state và không tạo trigger thừa;
3. district label anchor nằm trong polygon;
4. pins có stable data/accessibility contract;
5. reduced-motion không chạy loop;
6. dữ liệu thiếu nguồn bị reject hoặc được đánh dấu incomplete.

Sau mỗi vòng <=400 dòng:

- `node --test ...` test unit/data/geometry;
- `node --check` các module JS;
- browser thật ở `1440x900`, `1024x768`, `768x1024`, `390x844`;
- kiểm tra console, horizontal overflow, focus/keyboard, reverse transition, resize giữa transition;
- kiểm tra Phase 1 regression: scroll đầu → Bạc Liêu → reverse đầu, hover/tag/editor vẫn hoạt động.

Không báo “done” nếu chỉ test syntax. Báo rõ cái nào đã xác minh bằng số liệu, cái nào user cần nghiệm thu bằng mắt.

## 9. Handoff cuối session

Cập nhật `START_HERE.md` với:

- current state, next action, reason stopped, known traps;
- file ownership và token/build version;
- data sources/licenses đã dùng;
- tests và browser matrix;
- event/state contract Phase 1 ↔ Phase 2;
- mọi blocker hoặc assumption chưa được xác minh.

Khi reset context, đọc theo thứ tự:

1. Global/workspace rules và các tài liệu READ FIRST nêu ở đầu prompt;
2. `AGENTS.md` và `START_HERE.md` của project;
3. `docs/prompts/phase-2-handoff.md`;
4. `tools.serena.initial_instructions()`;
5. Codegraph query với `projectPath: D:\\OpenCode\\Balitravel`.

Không đọc lại toàn bộ `src/provinces.generated.js` hoặc dump SVG lớn nếu codegraph/symbol query đã đủ thông tin.
