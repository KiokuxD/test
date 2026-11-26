# PHASE 3 — Docked map, six editorial chapters & reversible journey

Prompt vận hành cho session tiếp theo · chuẩn bị 2026-11-18.
Canonical project: `D:\OpenCode\Balitravel`; `D:\Balitravel` là đường dẫn sai trong yêu cầu cũ.
Nhiệm vụ của session viết tài liệu này: chỉ bàn giao spec, không triển khai runtime.

## 1. Trạng thái và điều kiện bắt đầu

- **Phase 2 có browser evidence headless cho cả bốn viewport**, nhưng review sau đó phát hiện
  hai regression focus cần sửa và kiểm chứng; chưa coi gate Phase 2 hoàn tất.
- **Chưa có pin nào được xác minh: artifact hiện `pins: []`.**
- **Chưa có runtime Phase 3; mọi FSM/effect dưới đây là yêu cầu đích.**
- Không triển khai Phase 3 trước khi có bằng chứng Phase 2 đã đạt gate và được chấp nhận.
- Nếu Phase 2 chỉ được chấp nhận như district-map slice, data gate sáu pin vẫn độc lập và bắt buộc.
- Không dùng 55 test/11 controller test hoặc ảnh browser cũ làm bằng chứng cho controller hiện tại.
- Research đã tiếp tục: có nguồn editorial ứng viên, nhưng chưa có sáu tọa độ nguồn mở đủ gate;
  ảnh cần kiểm toán từng trang Commons File cụ thể trước khi sử dụng.

Đọc lần lượt: `START_HERE.md`, `AGENTS.md`, `docs/prompts/phase-2-handoff.md`,
`docs/prompts/phase-2-spec.md` (yêu cầu đích), `docs/research/phase-2-logic.md`,
`docs/research/INDEX.md` và nguồn/manifest liên quan; sau đó đối chiếu code đang chạy.
Khi mâu thuẫn: yêu cầu mới của user về scroll liền mạch ưu tiên hơn mô tả nút cũ.
Tuân thủ global/workspace rules và các tài liệu READ FIRST đã được chúng chỉ định.

## 2. Baseline cần giữ và kiểm tra lại

- `src/main.js`: `bootstrap` mount nền, tải/validate detail rồi thay `VN-55.d` bằng silhouette union.
- Nền là **34 tỉnh hiện hành**, Bạc Liêu cũ là overlay lịch sử; không quay lại nền 63 tỉnh.
- Silhouette chung Phase 1/2 là **union bảy đơn vị cấp huyện lịch sử**; không tự vẽ/warp/clip.
- Bảy đơn vị không phải “bảy huyện”; shapeID không phải mã hành chính nhà nước đã xác minh.
- Contract cuối của user cho `src/detail-controller.js`: `p12 <= 0,86` vẫn là Phase 1;
  khoảng 0,80–0,86 giữ bob Phase 1 đang hiển thị, không dừng float sớm.
- Khi thực sự chuyển district ở `p12 > 0,86`, đóng băng giá trị bob hiện tại;
  0,86–0,90 registered crossfade phải tính cả bob đã đóng băng, không reset bob về 0 gây jump.
- 0,90–0,98 nội suy smoothstep tới fit detail `0 0 1000 800`; `p12 >= 0,98` là idle.
- Reverse phải khôi phục bob/float Phase 1 liên tục khi trả quyền điều khiển, không snap về 0.
- Contract đã có 63 test xanh và browser benchmark trên desktop/mobile; đọc lại code/evidence,
  không suy ra tablet hay thiết bị thật đã đạt.
- `src/detail-map.js`: sáu SVG layer, cache rings/anchors, `setActive`, `setScreenScale`, diagnostics/dispose.
- `src/svg-geometry.js`: tái dùng `solidGeometry`/`interiorAnchor`; chân vách bám nền, chỉ một district active.
- `src/effects.js` sở hữu camera hiện tại; `main.onJourney` đồng bộ heading/extrusion/detail/HUD.
- `map-data.js` mount nền; `tools/build-map-data.mjs` chứa projection; không sửa tay generated paths.
- Giữ cream/teal/warm orange, font đã chốt, vendor local, editor `?edit=1` và hover Phase 1.
- Giữ Lenis `lerp:0.08`, `wheelMultiplier:0.9`, GSAP ticker và camera scrub hiện có.
- Seam giữa union và nền khác nguồn phải được công khai; không che bằng chỉnh geography.
- License nền 34 tỉnh còn cần đối chiếu manifest; comment generator không thay thế provenance audit.

## 3. Trải nghiệm và quyền sở hữu scroll

Cuộn tự nhiên: Phase 1 → registered Phase 2 → dock → sáu chương → finale.
Cuộn ngược đi đúng chuỗi ngược lại, undock rồi trở về toàn cảnh Phase 1.
**Không có nút Explore, Back hoặc click bắt buộc để chuyển Phase 1/2/3.**
Rail/seek là điều hướng tùy chọn giữa các chương, không phải gate mở detail.

Chỉ một scroll progress authority và một camera writer trong mọi trạng thái.
Mở rộng driver hiện tại bằng adapter/ranges; không thêm ScrollTrigger điều khiển camera thứ hai.
Không tạo Lenis, ticker, RAF animation loop hoặc renderer bản sao để chạy Phase 3.
Giữ một detail SVG ổn định qua dock/chapter/finale/reverse; không remount hoặc clone mỗi chương.
Source SVG Phase 1 và detail SVG Phase 2 vốn đã tồn tại; không thêm map SVG Phase 3 thứ ba.
Giữ thứ tự sáu layer detail; route thuộc typography/routes, pin thuộc landmark-pins.
Không giao hai module cùng ghi `viewBox` và transform camera ở cùng frame.

Phân biệt `p12` (progress Phase 1/2 hiện có) với `p3` chuẩn hóa của narrative tiếp nối.
Định nghĩa bảng pixel scroll ↔ ranges ↔ chapter trước khi code; giữ nguyên các ngưỡng p12 đã duyệt.
Không bắt đầu Phase 3 tại global progress 1 của journey Phase 1 gốc vì đã hết scroll range.
Phải mở rộng master journey hoặc stage range bằng chính driver duy nhất, ánh xạ p12/p3 rõ ràng;
đoạn idle P2 từ 0,98 không tự tạo thêm scroll distance cho sáu chương.
Mở rộng scroll stage không được vô tình dồn Phase 1/2 vào toàn bộ sáu chương.
Resize/refresh phải tính lại khoảng scroll, giữ chapter/local progress và registration.

## 4. FSM đích và contract

`P2_OVERVIEW_IDLE ↔ P3_DOCKING ↔ P3_CHAPTER(0..5) ↔ P3_FINALE`.
Reverse qua docking là undock; kết thúc undock trả đúng P2 fit overview trước khi reverse P2.
`P3_SEEKING` là trạng thái điều hướng tạm, nhớ source/target/range/token và quay về state theo scroll.
Không dùng hai FSM song song có thể cùng chiếm camera; adapter phải có owner rõ ràng.

State tối thiểu: phase, direction, chapterIndex, localProgress, routeLength,
cameraOwner, seekGeneration, reducedMotion; giá trị suy ra từ scroll không lưu bản sao dễ lệch.
Transition phải xác định ở boundary, chạy idempotent và hỗ trợ nhảy qua nhiều boundary.
Seek bị ngắt bởi wheel/touch/keyboard hoặc lệnh mới phải bỏ callback cũ bằng generation token.
Dispose/reverse dọn tween/listener/temporary style đúng scope, không kill camera/Lenis dùng chung.
Forward rồi reverse cùng progress phải khôi phục layout/camera/route/district tương ứng.

## 5. Docking, rail và editorial layout

- Desktop: map dock bên trái khoảng **52vw**, editorial ở phần còn lại; rail/HUD có vùng rõ ràng.
- Animate từ fit overview tới dock bằng cùng transform/camera adapter, không jump tại ranh giới.
- Sáu chapter có heading, nội dung có nguồn, ảnh có license, caption/credit và station tương ứng.
- Clip reveal và parallax nhẹ dựa local progress; không làm chữ/caption bị cắt hoặc che rail.
- Mobile/tablet dùng breakpoint theo diện tích đọc thực: map vẫn đủ lớn, editorial đọc được,
  rail không phủ pin/chữ; không ép bố cục 52vw lên màn hình 390px.
- Giữ font Việt có dấu và palette; không đưa debug state/thuật toán vào narrative thường.
- Scroll không tự chuyển focus. Hidden chapter không được giữ focusable controls bị che/inert.
- Rail có tên truy cập, current chapter, focus visible, Enter/Space và thao tác touch phù hợp.
- Seek giữ focus ở control đã kích hoạt; không tự focus heading hoặc announce mỗi frame.
- Nếu cần status announcement, chỉ báo chapter thay đổi và throttle theo event có nghĩa.

## 6. Sáu pin và sourcing gate — chưa đạt

Chưa có danh sách sáu địa điểm đã xác minh; không tự điền tên/tọa độ để đủ chương.
Lập bảng sáu record trước implementation: stable id, tên thật, loại, district lịch sử,
lon/lat WGS84, nguồn tọa độ, URL, ngày truy cập, license/terms, attribution và trạng thái kiểm chứng.
Ghi độ chính xác tọa độ và kiểm tra mapping projection/district; không lấy centroid thay landmark.
Nguồn xác minh địa điểm không mặc nhiên cấp quyền sử dụng ảnh hoặc tái phân phối dữ liệu.
Mỗi ảnh cần file/URL gốc, tác giả, license/permission, ngày truy cập, credit và quyền crop/derive.
Mỗi claim editorial cần citation hỗ trợ trực tiếp; không viết lịch sử/văn hóa từ suy đoán.

Pin thứ sáu trong ý tưởng cũ trộn **điện gió** với **cánh đồng muối Đông Hải**.
Đây không phải một địa điểm kết hợp đã được chứng minh: xác minh rồi chọn một station thật;
địa điểm còn lại chỉ được nhắc trong editorial khi có nguồn riêng, không gộp coordinate/name.
Thiếu bất kỳ gate nào: giữ trạng thái blocked, liệt kê record thiếu; không tạo route giả hoàn chỉnh.
Session triển khai sau acceptance mới tiến hành sourcing có mục tiêu; không coi prompt này là research.

## 7. Route spline, station lengths và chapter scrub

Route đi qua sáu pin thật theo thứ tự biên tập được duyệt; projection dùng cùng hệ của detail.
Đường cong là tuyến minh họa giữa landmark, không tự nhận là đường bộ/đường đi khả dụng.
Công thức cubic có tangent hệ số 0,5 là **uniform Catmull–Rom**, không phải centripetal.
Nếu chọn centripetal phải dùng knot spacing `t[i+1]-t[i]=||P[i+1]-P[i]||^0.5` thật,
xử lý điểm trùng/endpoints và test overshoot; không chỉ đổi tên công thức uniform.

Precompute segment metadata, cumulative arc-length LUT và station lengths một lần sau khi có path.
Ưu tiên station là knot/segment boundary biết trước, tránh nearest search không cần thiết.
Nếu phải tìm nearest trên curve: sample thô từng segment, chọn các bracket ứng viên,
refine từng bracket rồi so global minimum; khoảng cách theo arc length không đơn điệu.
**Không binary-search nearest point**; binary search chỉ dùng trên cumulative length LUT đơn điệu.
Cache theo geometry/projection revision; resize CSS không tự rebuild route geometry bất biến.

Sáu chương nhưng chỉ năm chặng giữa sáu pin: định nghĩa rõ chapter 0 là dwell/reveal station đầu,
chapter 1..5 scrub lần lượt `[L0,L1]` … `[L4,L5]`; không bịa pin/chặng thứ bảy.
Chốt cách chia dwell/travel trong từng local range và hành vi boundary trước implementation.
Route dash/marker/active pin lấy cùng local progress; reverse và seek không trôi khỏi station.
Không gọi `getTotalLength`/full nearest search/getBBox của mọi pin mỗi animation frame.

## 8. Camera, elevation và telemetry

Camera waypoint gắn station; nội suy local bằng `smoothstep(t)=t*t*(3-2*t)` trong driver hiện có.
Waypoint/fit phải chứa pin, cap và labels với padding; không đổi geography để đạt bố cục.
District elevation tái dùng renderer, phân quyền selected/hover rõ; không tích tween khi scrub nhanh.
Nếu cần scrub lift liên tục, mở rộng renderer qua contract nhỏ đã test; không copy solid renderer.
Cap/wall dùng cùng state; bob chỉ cộng vào lift, đáy giữ nguyên, reduced motion không pulse.

Telemetry inverse projection phải dùng đúng Mercator scale/offset/Y-flip của builder đang chạy.
Phân biệt map coordinates, screen CTM và camera transform; round-trip test với tọa độ pin đã biết.
Không suy lon/lat từ viewBox hoặc bbox ratio thiếu projection metadata.
DMS: làm tròn tổng giây trước, carry giây→phút→độ, xử lý dấu/N/S/E/W và negative zero.
Kiểm thử gần 59,999 giây, ranh giới độ và cả hai bán cầu; không hiển thị 60 giây/phút.

**54,8 km chưa có bằng chứng: bỏ số này khỏi copy/HUD mặc định.**
Khoảng cách địa lý tính từ pin đã xác minh, ghi rõ Haversine/geodesic, đơn vị và giả định.
Tách tổng khoảng cách địa lý giữa điểm khỏi độ dài spline SVG minh họa; không đổi SVG units thành km.
Nếu cần quãng đường đi thực, phải có routing source/terms và tuyến xác minh riêng.

## 9. Programmatic seek và finale

Rail gọi Lenis hiện có tới scroll offset suy từ ranges; không tween camera trực tiếp khi seek.
Expose Lenis qua integration contract tối thiểu sau khi đọc caller; không tạo instance mới.
Seek tới đầu/giữa/cuối và bỏ qua nhiều chương phải đồng bộ route/HUD/camera/active district.
Reduced motion dùng seek tức thời hoặc chuyển ngắn phù hợp, không parallax/radar/loop dài.
Finale giữ điểm kết thúc, toàn tuyến và nội dung kết có nguồn; không tự reset về đầu hoặc khóa scroll.
Reverse finale trả chapter cuối; reverse tiếp undock mượt, khôi phục overview và cuối cùng Phase 1.

## 10. Các vòng triển khai sau acceptance

1. Chốt Phase 2 evidence + data/media gate; viết ranges/ownership/FSM contract và reuse check.
2. RED→GREEN cho FSM/ranges/docking adapter; kiểm forward/reverse và một SVG ổn định.
3. RED→GREEN cho spline/LUT/stations/projection/DMS/distance; tích route/camera/elevation.
4. Tích editorial/rail/Lenis seek, cancellation, finale và reduced motion theo lát cắt nhỏ.
5. Review đối kháng, regression Phase 1/2, browser matrix/performance và handoff bằng chứng mới.

Trước code: Serena initial instructions, Codegraph đúng project (fallback nếu chưa có index),
đọc toàn thân symbol/callers, reuse-audit, logic note 5 dòng và EDIT SCOPE; không rewrite tiện tay.
Mỗi vòng **≤400 dòng code thay đổi**, báo riêng test/docs và tổng diff; chia tiếp nếu vượt.
Không hứa toàn bộ Phase 3 hoàn thiện nằm trong 400 dòng; không lách budget bằng minify hoặc bỏ test.
Mỗi vòng có checkpoint/review, chỉ sửa file được giao và giữ thay đổi của main/user.

## 11. Acceptance matrix và bằng chứng bàn giao

| Viewport CSS thực | Bắt buộc kiểm tra trong browser |
|---|---|
| 1440×900 | Dock 52vw, rail/editorial, sáu chapter, finale; forward/seek/reverse đầy đủ |
| 1024×768 | Không chồng rail/HUD/chữ, fit/pin/label rõ, resize giữa dock và seek |
| 768×1024 | Layout tablet đọc được, touch/keyboard, reverse qua mọi boundary |
| 390×844 | Map đủ lớn, chữ/rail không che nhau, không overflow, toàn chuỗi + seek/reverse |

Xác nhận `innerWidth/innerHeight` thực cho từng hàng; viewport yêu cầu không phải bằng chứng đạt.
Mỗi hàng: normal/reduced motion, console sạch, focus visible, không focus theft, không tràn ngang.
Chụp giữa dock, chapter có max elevation, finale và sau undock; đo registration tại P1/P2 ≤1 CSS px.
Chạy forward→six chapters→finale→reverse→P1; rail seek 0→5→2, rapid seek, interrupt và resize.
Đối chiếu số camera writer/ScrollTrigger/listener/tween với baseline mới, sau nhiều vòng không tăng.
Đo frame timing/long tasks/paint và active tweens ở hot path, ghi browser/device/sample duration.
Không claim “60fps” nếu chưa đo; báo p95/worst frame và giới hạn phép đo, không suy từ SVG nhẹ.
Chạy test phù hợp (`node --test tests/*.test.mjs`), syntax các file đổi và builder check nếu đụng data.
Báo output hiện tại, lỗi còn lại và phần user cần nghiệm thu bằng mắt; không tái dùng kết quả cũ.
Cuối session cập nhật START_HERE/handoff trong scope được giao: trạng thái, next step, build token,
nguồn/license, matrix có bằng chứng, performance, ownership và blocker; chưa đạt thì ghi chưa đạt.
