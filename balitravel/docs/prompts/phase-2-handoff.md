# Phase 2 handoff — trạng thái thực tế và việc đang dở

Cập nhật: 2026-11-18. Đây là handoff **vận hành**: người/session sau đọc file này để biết
chính xác cái gì đã xong, cái gì mới sửa nhưng chưa kiểm chứng, cái gì còn thiếu và phải
làm theo thứ tự nào.

> Đặc tả yêu cầu gốc (trước implementation) được giữ nguyên byte-for-byte tại
> `docs/prompts/phase-2-spec.md`. Khi mâu thuẫn giữa file này và spec: file này phản ánh
> **hiện trạng**, spec phản ánh **yêu cầu đích**. Không xoá yêu cầu trong spec để hợp thức
> hoá phần chưa làm.

## Checkpoint mới nhất — scroll liền mạch (2026-11-18)

**Mục này thay thế mô tả trạng thái runtime ở các mục 2–3 bên dưới; các mục đó là lịch sử.**
Yêu cầu mới nhất của user: bỏ Explore/Back, giữ nhấp nhô Phase 1 cho đến khi chuyển sang district thật.

- `createDetailController.update()` dùng progress của camera hiện có; không thêm camera,
  ScrollTrigger hay tween chuyển cảnh. `≤0.86`: Phase 1, float hiển thị ở `0.80–0.86`.
  `0.86–0.90`: crossfade đăng ký silhouette; `0.90–0.98`: fit detail; `≥0.98`: tương tác.
  Khi vào detail, đóng băng **giá trị bob hiện tại**, không ép về 0 gây giật; reverse bật float lại.
- Detail là overlay toàn viewport, SVG `0 0 1000 800`; fit theo kích thước màn hình thực,
  giữ font/palette/geometry và sáu lớp. `setScreenScale()` giữ nhãn **11.5 CSS px**.
- Focus dùng viền district; reverse chuyển focus ra ngoài trước khi panel inert, không cướp
  focus đang ở ngoài. Dispose chặn callback exit tái nhập. Rollback không phát exit thiếu enter.
- Bằng chứng mới: `node --test tests/*.test.mjs` → **67 pass / 0 fail**;
  `node --check` hai module sửa → exit 0; builder `--check` → `check: true`, 686 đỉnh,
  47.660 byte. Warning MODULE_TYPELESS_PACKAGE_JSON có sẵn vẫn xuất hiện.
- Tablet evidence mới nằm ở `docs/research/phase-2-tablet-verification.json`: Chrome headless
  DPR 1, source hash ổn định, **0 failures** ở 1024×768 và 768×1024. Refresh giữa cuộn giữ
  cả hai trigger ở `start=0/end=stage range`; focus, reduced motion, editor và hover đạt trong
  giới hạn harness. Đây không phải bằng chứng touch hoặc thiết bị thật.
- Bounds âm trước đây thuộc trigger HUD dùng chuỗi `top top`/`bottom bottom`, không thuộc camera;
  HUD nay dùng chung `stageWindow()` với camera.
- Review độc lập sau lượt tablet phát hiện hai rủi ro focus chưa được harness bắt: vào lại detail
  sau khi focus được trả về SVG nguồn, và đổi reduced motion khi district đang có focus. Phase 2
  chưa thể coi hoàn tất cho đến khi tái hiện, sửa và kiểm chứng hai chuỗi này.
- `data.pins=[]` vẫn đúng theo provenance gate. Chưa có runtime Phase 3.
  Prompt đã được chuẩn hóa tại `phase-3-handoff.md`, gồm sửa spline/arc search/DMS/km.
- Toàn project đang untracked trong Git workspace: `git diff --stat` không thể chứng minh
  ngân sách thay đổi. Không stage/reset để tạo số liệu giả; cần baseline riêng khi kiểm diff.

## 0. Đọc theo thứ tự

1. File này.
2. `../../START_HERE.md` — checkpoint ngắn của project.
3. `../../AGENTS.md` — kiến trúc Phase 1, thuật toán đã có, bẫy đã gặp.
4. `phase-2-spec.md` — yêu cầu đầy đủ của Phase 2.
5. `../research/INDEX.md` → `phase-2-logic.md` → `workflow.md` → `phase-2-data-audit.json`.
6. Chỉ đọc skill khớp việc đang làm; không nạp toàn bộ 89 file upstream.

---

## 1. Quy tắc bắt buộc (áp dụng trước khi sửa bất cứ thứ gì)

### 1.1 LOGIC-FIRST — bắt buộc trước mọi edit code

Không có logic note thì **không được edit**. Ba bước:

```
1. ĐỌC  — dựng bản đồ symbol (Serena + Codegraph + công cụ theo ngôn ngữ)
2. VIẾT — logic note 5 dòng
3. CHỈ SỬA khi dòng "KHÔNG được đổi" đã rõ
```

Mẫu logic note 5 dòng:

1. Hiện tại symbol làm gì.
2. Ai gọi nó / nó gọi ai / ai phụ thuộc hành vi của nó.
3. Bất biến phải giữ (state, contract, thứ tự lớp SVG, camera, dữ liệu).
4. Sẽ đổi chính xác cái gì.
5. **KHÔNG được đổi** gì trong cùng lần sửa.

Công cụ đọc theo ngôn ngữ — đã đo thực, không đoán:

| Ngôn ngữ | Công cụ | Ghi chú |
|---|---|---|
| JS/TS/TSX/Electron | `powershell -NoProfile -File "C:\Users\kienq\.config\opencode\scripts\rea-map.ps1" -Path <dir> -MaxLines 60` | **Cấm chạy `rea` thô**: đo được 2 file TS cho 1,26 MB ≈ 316.000 token. Wrapper lọc còn ~130–200 token. |
| Python/Go/Rust/C# | `grep`/`Select-String` + đọc nguyên thân hàm + LSP | `rea` parse 0 file trên Python (đo trên `zeroH/src`: 56 file `.py` → 0). Phải ghi rõ "rea không áp dụng", **cấm nói đã đọc bằng rea**. |
| Binary native | `rea doctor` | Hiện `healthy: false` (thiếu Ghidra/Hopper/IDA) → nói thẳng là chưa phân tích được, không bịa. |

Miễn trừ: sửa docs, comment, CSS thuần, đổi text, format — không có logic thì không cần gate.

Kèm EDIT-NOT-REWRITE: đọc **toàn bộ thân hàm** trước khi sửa, dùng `edit` thay vì `write`
đè cả file, và đo lại bằng `git diff --stat` sau khi sửa.

### 1.2 REUSE-FIRST — trước khi tạo file/hàm mới

1. Serena `find_symbol` / `get_symbols_overview` tìm implementation tương đương.
2. Codegraph `codegraph_explore` xem call path và blast radius.
3. `python D:\OpenCode\scripts\reuse-audit.py --root <dir> --only <từ khoá>`.
4. Trả lời 4 câu: đã có gì? tái dùng được gì? khác biệt thật là gì? tại sao không dùng lại?

**Cấm** tạo `foo_new` / `foo_v2` / `foo_fixed` khi `foo` chưa xoá. Không dựng renderer thứ
hai, không dựng smooth scroll/camera thứ hai.

### 1.3 Serena — cách dùng đúng

- Gọi `initial_instructions` **một lần** đầu session trước khi làm coding task.
- Overview trước, đọc thân sau:
  ```python
  s.lsp.get_symbols_overview(relative_path='Balitravel/src/detail-controller.js', depth=0)
  ```
- Đọc đúng thân hàm, không đọc cả file:
  ```python
  s.lsp.find_symbol(name_path_pattern='align',
                    relative_path='Balitravel/src/detail-controller.js',
                    include_body=True)
  ```
- Truy vết caller/callee: `s.lsp.find_referencing_symbols(...)`.
- Tìm pattern ngoài symbol: `s.fs.search_for_pattern(...)`.
- Memory: `s.mem.read_memory('balitravel/phase-2-research')`; memory chỉ là **con trỏ**,
  nội dung thật nằm trong repo. Ghi memory ngắn, không nhân bản tài liệu.
- **Line number của Serena là 0-based**, `read` của harness là 1-based. Đối chiếu marker
  `{{path:line-line#symbol}}` phải cộng/trừ cho đúng.
- Active project phải là `OpenCode` mới thấy memory; nếu không thấy thì mở thẳng
  `docs/research/INDEX.md`, đừng kết luận memory mất.
- Batch nhiều call độc lập trong một lượt để giảm round-trip.

### 1.4 Codegraph — cách dùng đúng

- Server **không có default project**: luôn truyền
  `projectPath: 'D:\\OpenCode\\Balitravel'`.
- Một `codegraph_explore` trả về source verbatim + call path + blast radius; coi như đã Read,
  **không mở lại** đúng những file đó.
- Query bằng tên symbol hoặc câu hỏi flow, `maxFiles` 2–4 để tránh tràn context:
  `"bootstrap createDetailController align registerSilhouettes extrusion"`.
- Nếu project chưa có `.codegraph/`: dùng `Read`/`Grep`/`Glob`, **không tự chạy
  `codegraph init`** — đó là quyết định của user.
- Kết quả có thể lẫn symbol ngoài project (`.opencode/skills`, `vendor`) → lọc theo path,
  không tính là caller thật.
- Sau khi sửa code, index có thể cũ → xác minh lại bằng Serena/đọc file trước khi claim.

### 1.5 TDD, ngân sách diff, subagent, verification

- **TDD**: viết test fail trước, dán output RED, rồi mới code GREEN. Không có RED thì không
  chứng minh được test kiểm đúng thứ cần kiểm.
- **Diff ≤400 dòng/vòng**. Sửa ngoài phạm vi phải xin phép trước. Không tiện tay refactor.
- **Subagent**: chạy nền, tối đa 4, không chờ. Mỗi agent phải có
  `WRITE ONLY: <file/vùng>` và `Do NOT touch: <danh sách cấm>`; không giao hai agent sửa
  cùng symbol. Agent research/review là read-only.
- **Astra**: từ 2026-11-18 `xingchiapi/gpt-6-astra` **đã dùng lại được** (catalog báo `active`,
  variant `low`/`medium`/`high`). Dùng cho việc khó, có thể `#high`; vẫn không phải mặc định cho
  mọi việc. Trước đó provider từng trả
  `Model "gpt-6-astra" is not supported by any configured account in this group`, nên vẫn kiểm
  tra khả dụng trước khi giao hàng loạt và không hứa trước khi chạy.
- **Verification**: việc kiểm chứng được thì chạy lệnh và dán output thật; không báo "đã
  xong" từ trí nhớ hội thoại. Số liệu kỹ thuật phải có nguồn hoặc lệnh tái lập.

---

## 2. Đã xong và đã kiểm chứng (bằng chứng 2026-11-18)

| Hạng mục | Bằng chứng |
|---|---|
| Test toàn bộ | `node --test tests/*.test.mjs` → **63 pass / 0 fail**, ~6,8 s (warning `MODULE_TYPELESS_PACKAGE_JSON` có sẵn từ `layout-editor.js`) |
| Builder tái lập | `py -3.12 tools/build-detail-data.py --check` → `check: true`, **686 đỉnh**, **47.660 byte** |
| Seam với nền Cà Mau | `outsideHostKm2Approx: 25.913346631356223`, `action: "Reported only; no clipping, repair or invented geography"` |
| Artifact runtime | `data/bac-lieu-districts.json` 47.661 byte; 7 district; silhouette union 354 đỉnh (báo cáo builder + test) |
| Topology | GEOS xác nhận polygon/coverage hợp lệ, overlap 0; anchor nằm trong polygon (test `detail-build`) |
| Nguồn/license | geoBoundaries pinned commit `9469f09`, ADM2 2020, **CC BY 3.0 IGO**, accessed 2026-11-17, checksum trong `data/sources/manifest.json` |
| Validator dữ liệu | 4 test: provenance, ID trùng, district cha, path hỏng/zero-area |
| Registration/state | 10 test: affine 4 góc, sparse sample bị reject, generation token, reverse idempotent, reduced motion |
| Renderer | 6 test: 6 layer đúng thứ tự, một active district, wall bám nền, hover nhanh, focus, dispose |
| Controller | Test hành vi scroll/lifecycle: bob preservation, reverse, rollback, stale callback, reduced-motion, focus-before-inert, dispose/re-entry |
| Browser/performance | `docs/research/phase-2-performance.md` + `.json`: Chrome headless, **1440×900 và 390×844 đúng kích thước thực, DPR 1**; `detail.update()` median/p95/max **0.60/1.00/2.50 ms** desktop và **0.50/0.80/1.80 ms** mobile |
| Browser lifecycle | Ba chu kỳ thuận/ngược: luôn **2 ScrollTrigger**, registration khoảng **1e-12 CSS px**, không console/request/overflow; hover, float, reduced motion và editor happy path đạt |
| Browser limitation | Headless không chứng minh compositor/GPU/refresh thật/touch; rAF p95/max desktop **20.9/83.5 ms**, mobile **7.1/62.6 ms**, không claim 60fps |

Các kết quả browser/performance phía trên là cho source snapshot được ghi trong `phase-2-performance.json`;
benchmark subagent xác nhận source hashes ổn định suốt lượt chạy. Không thay thế hai viewport còn thiếu.

---

## 3. Trạng thái sau khi chuyển sang scroll liền mạch

### 3.1 Controller và bố cục detail

Controller suy UI trực tiếp từ progress camera hiện có; không còn nút vào/Back, camera phụ hay
tween chuyển cảnh độc lập. `<=0.86` giữ Phase 1 và bob; `0.86–0.90` crossfade silhouette đã đăng
ký; `0.90–0.98` fit detail; `>=0.98` idle. Reverse khôi phục float. Detail là overlay viewport,
viewBox `0 0 1000 800`, fit theo kích thước SVG/CTM; nhãn giữ 11.5 CSS px. Khi một district
được nâng, nhãn của nó dịch lên đúng bằng lift, các nhãn district khác ẩn; khi khối hạ xong,
mọi nhãn trở lại. Focus rời panel trước khi inert; dispose chặn callback tái nhập. Test renderer
bao phủ chuyển động nhãn và ẩn/hiện.

### 3.2 Browser matrix bốn viewport

Standalone benchmark phủ đúng **1440×900** và **390×844**, còn tablet evidence mới phủ
**1024×768** và **768×1024**, đều xác nhận inner size/DPR 1. Tablet JSON ghi bounds trước/sau
refresh, width resize, focus, registration, overflow, errors và network failures. Headless Chrome
desktop emulation chưa chứng minh touch/compositor hoặc thiết bị thật.

### 3.3 Registration đã đo trong browser

Benchmark ghi registration khoảng `1e-12 CSS px` trong các chu kỳ thuận/ngược. Đây là runtime
sample correspondence, không phải raster comparison mọi pixel đường bờ.

### 3.4 Performance đã benchmark, không suy thành cam kết refresh

`detail.update()` không có mẫu vượt 16.7 ms. rAF delta có outlier 83.5 ms desktop và 62.6 ms
mobile trong headless; không claim 60fps hoặc compositor performance. Phương pháp/JSON tại
`docs/research/phase-2-performance.md` và `.json`.

### 3.5 Phase 1/editor regression đã chạy ở hai viewport

Hover/tag, float, reverse scroll, editor drag/resize/Undo/save/reload, normal-route isolation
và giữ 2 ScrollTrigger đạt trong benchmark desktop/mobile. Touch thật chưa được xác minh.

### 3.6 Trạng thái mặc định khi detail idle

Benchmark quan sát `districtId: null` ở progress 1; không có district nâng cho tới hover/focus/click.
Đây là hành vi hiện tại, chưa được xác nhận là defect hay yêu cầu. Đối chiếu Phase 2 spec/ý đồ
nghiệm thu trước khi tự đổi default active district.

### 3.7 Pins vẫn rỗng

Landmark research mới có một tọa độ ứng viên cho điện gió Bạc Liêu từ Wikidata Q10757741
(9.2212, 105.8009; dữ liệu CC0), nhưng chưa đủ xác minh độc lập và mapping district lịch sử.
Năm ứng viên còn lại thiếu tọa độ có provenance. Báo cáo ảnh Commons ban đầu chưa lưu URL cụ thể;
đang tìm lại từng trang File để kiểm toán. Ảnh không thay thế coordinate/editorial/district gates. `data.pins = []` vẫn
là trạng thái đúng; không gán tọa độ gần đó hoặc tạo route placeholder.

### 3.8 Sai khác dữ liệu được giữ công khai

Union 7 đơn vị có ~25,913 km² nằm ngoài Cà Mau trong dataset 34 tỉnh. Không clip/warp để che.
`code` là geoBoundaries shapeID, **không phải mã hành chính chính phủ**.

---

## 4. Kiến trúc hiện tại và contract

### 4.1 File

| File | Vai trò |
|---|---|
| `src/main.js` | `bootstrap()` async: mount map → fetch/validate district → thay silhouette → đo bbox → effects → camera → detail. `onJourney` gọi `detail.update(progress)` mỗi frame camera; chỉ tự update extrusion khi detail không active. {{src/main.js:67-152#bootstrap}} |
| `src/detail-controller.js` | Sở hữu overlay detail theo camera progress, CTM alignment, rollback, resize, reduced motion, dispose. Không tạo camera/ScrollTrigger thứ hai. |
| `src/detail-state.js` | Thuần dữ liệu: `screenBounds`, `registerSilhouettes`, `createDetailState`, `reduceDetailState`; có `generation` token. |
| `src/detail-map.js` | Renderer SVG 2.5D sáu layer, cache rings/anchor, một active district, lift 0–2.5, keyboard/pointer. |
| `src/detail-data.js` | `validateDetailData`: provenance bắt buộc, ID trùng, district cha, tọa độ, path hợp lệ/không suy biến. |
| `data/bac-lieu-districts.json` | Artifact runtime: `districts[].anchor` là `[x,y]`, `code` là shapeID, `silhouette {id,name,d}`, `bounds [minX,minY,maxX,maxY]`, `pins: []`. |
| `data/sources/` | Feature gốc 7 huyện + metadata + manifest checksum. |
| `tools/build-detail-data.py` | Build tái lập bằng Shapely trong thư mục tools tạm; không sửa topology, không simplify, không clip. |
| `styles.css:74-93` | CSS overlay detail; giữ palette/font hiện có. |
| `index.html` | Build token `20261117-detail1`, CSS/main cùng token. |

### 4.2 API

```js
createDetailController({ gsap, refs, data, extrusion })
// → { update(progress), isActive(), diagnostics(), dispose() }

mountDetailMap({ svg, data, gsap, reducedMotion })
// → { setActive(id|null), diagnostics(), dispose() }

// Current runtime is progress-derived; reducer event types below are legacy unit contracts.
{ type:'progress', progress } | { type:'enter' } | { type:'entered', generation }
| { type:'back' } | { type:'exit' } | { type:'reverse' } | { type:'exited', generation }
```

`registerSilhouettes` yêu cầu hai mảng điểm **tương ứng cùng thứ tự**; trả
`{ matrix, maxError, aligned }`, matrix = `inverse(detailCTM) * sourceCTM`.

---

## 5. Bẫy đã biết

- Camera ghi `viewBox` rồi gọi `onJourney` **mỗi frame interpolation**; không cần thêm ticker
  cho detail và **không được** tạo ScrollTrigger/camera thứ hai.
- `registerSilhouettes` chỉ chứng minh các điểm được cấp, không chứng minh toàn coastline.
- Chrome: `SVGMatrix.multiply(DOMMatrix)` không dùng được → phải tự ghép affine.
  {{src/detail-controller.js:40-57#align}}
- `refs.solid.state` (scale/lift/bob) phải được đưa vào CTM; nếu bỏ qua, silhouette lệch.
- Artifact `anchor` là mảng `[x,y]`, renderer chuẩn hoá một lần; đừng giả định `.x/.y`.
- `bob` của `solidGeometry` dịch cả đáy → muốn chân bám nền phải cộng bob vào lift và truyền
  `bob: 0`.
- Detail overlay dùng fixed viewport để không bị giới hạn bởi cột bản đồ; fit phải dùng SVG client size và CTM.
- Test Node import module qua `data:` URL và thay dependency bằng data URL; giữ pattern này.
- `python` mặc định là MSYS, không có wheel Shapely → dùng `py -3.12` và
  `D:\cache\temp\opencode\balitravel-p2-tools`.
- Phải chạy HTTP, không dùng `file://` (ES module bị CORS chặn).
- Playwright viewport evidence phải ghi `innerWidth/innerHeight` thực, không suy từ requested size.
- Warning `MODULE_TYPELESS_PACKAGE_JSON` từ `layout-editor.js` là có sẵn; không sửa
  `package.json` cha chỉ để dọn warning.

---

## 6. Bước tiếp theo (đúng thứ tự, mỗi bước có tiêu chí đạt)

1. **Re-verify controller sau bản sửa mới nhất** — enter, Back, reverse giữa transition,
   Escape, hover/focus nhanh, resize, reduced motion lúc load + toggle, dispose khi panel mở.
   Đạt: không lỗi console; panel/inert/aria/focus đúng; 2 ScrollTrigger; không tràn ngang.
2. **Sửa khả đọc**: khung detail riêng hoặc camera LOD2 đủ lớn; nhãn đạt ~11–12 CSS px sau
   registration (quy đổi từ CTM, không hard-code); focus indicator rõ, bỏ quầng native.
   Giữ palette/font, không đổi Phase 1 ngoài silhouette đã duyệt.
3. **Đo registration trong browser** khi transition/reverse/resize; ghi `maxError` thực,
   chụp ảnh giữa transition, max extrusion, sau reverse.
4. **Chạy đủ viewport thực** 1440×900, 1024×768, 768×1024, 390×844 (xác nhận inner size bằng
   emulation), kèm reduced motion và Phase 1 regression (hover, editor, reverse).
5. **Benchmark nhẹ** frame/tween, nêu rõ giới hạn phép đo.
6. **Pins chỉ sau data gate**: có tọa độ + license + ngày truy cập; nếu không, giữ rỗng và
   ghi rõ chưa đủ điều kiện.
7. **Cập nhật** `START_HERE.md`, file này, `docs/research/phase-2-logic.md` và memory Serena
   bằng số liệu mới; diff ≤400 dòng; review đối kháng trước khi mở rộng.

---

## 7. Lệnh chạy

```powershell
cd D:\OpenCode\Balitravel

# server (bắt buộc HTTP)
py -3.12 -m http.server 4173 --bind 127.0.0.1

# test + syntax
node --test tests/*.test.mjs
node --check src/detail-controller.js
node --check src/main.js

# tái lập/kiểm artifact (Shapely chỉ trong thư mục tools tạm)
py -3.12 tools/build-detail-data.py --check
```

URL kiểm tra: `http://127.0.0.1:4173/`, `?debug=1`, `?edit=1`, `?p2check=<n>` để tránh cache.

---

## 8. Nguồn dữ liệu và giới hạn pháp lý

- `geoBoundaries` ADM2 simplified, commit `9469f09`, snapshot **2020**, **CC BY 3.0 IGO**,
  accessed 2026-11-17; upstream SHA-256 `2dff75b58e71f736ca9fd6ef7c859be40c6f9a9b7ae5cd0806b36fe8cfa4c4f6`.
- File cache + metadata + checksum: `data/sources/`, xem `manifest.json`.
- ADM1 cùng commit là snapshot **2008, Public Domain** — khác năm/biên, **không trộn** để vá seam.
- Nền 34 tỉnh lấy từ Simplemaps local `D:/cache/temp/opencode/geo/vn34.geojson`; license/version
  của file local **chưa xác minh** (website trả 403).
- `code` trong artifact là shapeID của dataset, không phải mã hành chính đã xác minh.
- Bảy đơn vị lịch sử: TP Bạc Liêu, TX Giá Rai, Đông Hải, Hòa Bình, Hồng Dân, Phước Long,
  Vĩnh Lợi (7 đơn vị cấp huyện, không phải 7 huyện).
