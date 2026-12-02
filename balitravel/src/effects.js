/**
 * effects.js — 6 hiệu ứng scrollytelling Giai đoạn 1 (Bạc Liêu / Balitravel).
 *
 * Mỗi hiệu ứng là một hàm export độc lập để codegraph/Serena truy vết được
 * call-graph. Không hàm nào tự chạy; main.js là nơi điều phối.
 *
 * Bất biến toàn cục:
 *  - SVG có 4 lớp theo thứ tự DOM: base → shadow → wall → cap (thẻ sau vẽ đè thẻ trước).
 *  - Mặt trên/vách dùng path độc lập với màu tường minh; nguồn không bị sao chép style.
 *  - Hover và extrusion chia sẻ một renderer để cap, wall và điểm neo luôn khớp.
 */

import { parseRings, solidGeometry, interiorAnchor } from "./svg-geometry.js?v=20261203-performance";

const CAP_FILL = "#E5B08B";        // Cam đất nhạt, hài hòa với nền kem
const CAP_STROKE = "#CB916B";      // Viền cam đất ấm
const CRATER_FILL = "#C4C0B4";     // Hố trũng tại vị trí gốc
const WALL_FILL = "#BC805D";       // Vách cam đất tối hơn để giữ chiều sâu
const SHADOW_FILL = "rgba(15, 23, 42, 0.22)";

const motionPreference = () => typeof window === "undefined" ? null : window.matchMedia?.("(prefers-reduced-motion: reduce)");

// Pulse changes extrusion height; the geometry's base translation stays zero.
export function extrusionTransform(state, cx, cy) {
  return { cx, cy, lift: state.lift + state.bob, scale: state.scale, bob: 0 };
}

/** Đo hình học một tỉnh: chu vi (cho stroke-dashoffset) + bbox + tâm. */
export function measureProvince(pathEl) {
  const bbox = pathEl.getBBox();
  return {
    len: pathEl.getTotalLength(),
    x: bbox.x,
    y: bbox.y,
    width: bbox.width,
    height: bbox.height,
    cx: bbox.x + bbox.width / 2,
    cy: bbox.y + bbox.height / 2
  };
}

/** Sắp 63 tỉnh theo toạ độ y của bbox tăng dần: Hà Giang (Bắc) → Cà Mau (Nam). */
export function sortNorthToSouth(provinceEls) {
  return provinceEls.slice().sort((a, b) => a.getBBox().y - b.getBBox().y);
}

/** Đặt màu qua custom property để <use> clone nhận được. */
export function setProvincePaint(el, fillVar, strokeVar) {
  if (fillVar) el.style.setProperty("--province-fill", fillVar);
  if (strokeVar) el.style.setProperty("--province-stroke", strokeVar);
}

/**
 * Hiệu ứng 1 — Initial Map Draw.
 * Path Length Stroke Drawing + North-to-South Staggered Reveal.
 */
export function initMapDraw(gsap, provinceEls, options = {}) {
  const { duration = 1.1, stagger = 0.015, onComplete } = options;
  const ordered = sortNorthToSouth(provinceEls);
  const motion = motionPreference();
  let tween, complete = false;
  const finish = () => {
    if (complete) return;
    complete = true; motion?.removeEventListener?.("change", motionChange);
    ordered.forEach(path => { path.style.strokeDasharray = ""; path.style.strokeDashoffset = ""; path.style.fillOpacity = "1"; });
    if (typeof onComplete === "function") onComplete();
  };
  const motionChange = () => { if (motion.matches) { tween?.kill(); finish(); } };
  if (motion?.matches) { finish(); return null; }
  motion?.addEventListener?.("change", motionChange);

  ordered.forEach((path) => {
    const len = path.getTotalLength();
    path.style.strokeDasharray = String(len);
    path.style.strokeDashoffset = String(len);
    path.style.fillOpacity = "0";
  });

  return (tween = gsap.to(ordered, {
    strokeDashoffset: 0,
    fillOpacity: 1,
    duration,
    stagger,
    ease: "power2.out",
    onComplete: finish,
    onInterrupt: () => motion?.removeEventListener?.("change", motionChange)
  }));
}

/**
 * Hiệu ứng 2 — Interactive Hover.
 * Shared solid geometry and viewport-sized octagonal callout.
 */
function solidRenderer(refs) {
  if (refs.solid) return refs.solid;
  const node = (tag, old) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    el.id = old.id; old.replaceWith(el); return el;
  };
  refs.capUse = node("path", refs.capUse); refs.shadowUse = node("path", refs.shadowUse);
  refs.shadowUse.setAttribute("filter", "url(#cast-shadow-blur)");
  const wall = node("path", refs.wallUses[0]);
  refs.wallUses.slice(1).forEach((el) => el.remove()); refs.wallUses = [wall];
  refs.labelBg = node("polygon", refs.labelBg);
  const state = { lift: 0, scale: 1, bob: 0, locked: false, label: false, path: null };
  const cache = new WeakMap(); let geometryKey = "";
  [refs.capLayer, refs.shadowLayer, refs.wallLayer, refs.overlayLayer].forEach((el) => { el.style.opacity = "1"; });
  [[refs.capUse, CAP_FILL], [wall, WALL_FILL], [refs.shadowUse, SHADOW_FILL]].forEach(([el, fill]) => {
    el.style.fill = fill; el.style.fillOpacity = "1"; el.style.opacity = "1";
    el.setAttribute("stroke-linejoin", "round"); el.setAttribute("fill-rule", "evenodd");
  });
  wall.setAttribute("fill-rule", "nonzero");
  wall.style.stroke = WALL_FILL; wall.style.strokeWidth = "0.35";
  refs.capUse.style.stroke = CAP_STROKE; refs.capUse.style.strokeWidth = "1";
  refs.capUse.setAttribute("vector-effect", "non-scaling-stroke");
  refs.labelBg.style.fill = "#F4F1EA"; refs.labelBg.style.stroke = CAP_STROKE;
  refs.polyline.removeAttribute("marker-end"); refs.polyline.style.strokeDasharray = "none";
  refs.polyline.style.strokeDashoffset = "0"; refs.labelText.style.fontFamily = "Lora, serif";
  function select(path) {
    state.path = path; geometryKey = "";
    if (!cache.has(path)) { const rings = parseRings(path.getAttribute("d")); cache.set(path, { rings, anchor: interiorAnchor(rings), box: measureProvince(path) }); }
    refs.shadowUse.setAttribute("d", path.getAttribute("d"));
    refs.labelText.textContent = path.dataset.name || path.id;
  }
  function render() {
    const visible = state.path && state.lift + state.bob > 0.01;
    [refs.capUse, refs.shadowUse, wall].forEach((el) => { el.style.visibility = visible ? "visible" : "hidden"; });
    refs.capLayer.style.pointerEvents = state.locked && visible ? "auto" : "none";
    refs.capUse.style.pointerEvents = state.locked && visible ? "auto" : "none";
    refs.radarGroup.style.opacity = visible && state.label ? "1" : "0";
    refs.labelGroup.style.opacity = "1";
    if (!visible) return;
    const { rings, anchor, box: { cx, cy } } = cache.get(state.path);
    const lift = state.lift + state.bob, key = `${state.lift}:${state.bob}:${state.scale}`;
    if (geometryKey !== key) {
      const { topD, wallD } = solidGeometry(rings, extrusionTransform(state, cx, cy));
      refs.capUse.setAttribute("d", topD); wall.setAttribute("d", wallD); geometryKey = key;
    }
    const ax = (anchor.x - cx) * state.scale + cx, ay = (anchor.y - cy) * state.scale + cy - lift;
    refs.rings.forEach((ring) => { ring.setAttribute("cx", ax); ring.setAttribute("cy", ay); });
    if (!state.label || refs.svg.getAttribute('aria-hidden') === 'true' || refs.svg.style.opacity === '0') return;
    const box = refs.svg.viewBox.baseVal, matrix = refs.svg.getScreenCTM();
    const unit = matrix ? 1 / Math.hypot(matrix.a, matrix.b) : box.width / Math.max(1, refs.svg.clientWidth);
    let left = box.x, right = box.x + box.width, top = box.y, bottom = box.y + box.height;
    if (matrix) {
      const frame = refs.svg.getBoundingClientRect(), inverse = matrix.inverse();
      const a = new DOMPoint(Math.max(0, frame.left), Math.max(0, frame.top)).matrixTransform(inverse);
      const b = new DOMPoint(Math.min(window.innerWidth, frame.right), Math.min(window.innerHeight, frame.bottom)).matrixTransform(inverse);
      left = Math.max(left, a.x); right = Math.min(right, b.x); top = Math.max(top, a.y); bottom = Math.min(bottom, b.y);
    }
    refs.labelText.setAttribute("font-size", 14 * unit);
    const available = Math.max(1, right - left - 16 * unit), h = 30 * unit;
    let textWidth = refs.labelText.getComputedTextLength() || refs.labelText.textContent.length * 8 * unit;
    const w = Math.min(available, textWidth + 24 * unit), cut = 7 * unit;
    if (textWidth > w - 24 * unit) refs.labelText.setAttribute("font-size", 14 * unit * Math.max(0.1, (w - 24 * unit) / textWidth));
    const toRight = ax + 32 * unit + w < right - 8 * unit;
    const x = Math.max(left + 8 * unit, Math.min(right - w - 8 * unit, toRight ? ax + 32 * unit : ax - 32 * unit - w));
    const y = Math.max(top + 8 * unit, Math.min(bottom - h - 8 * unit, ay - 48 * unit));
    const edge = toRight ? x : x + w, ey = y + h / 2;
    const elbow = edge + (toRight ? -14 : 14) * unit;
    refs.polyline.setAttribute("points", `${ax},${ay} ${elbow},${ey} ${edge},${ey}`);
    refs.polyline.style.strokeWidth = String(1.2 * unit);
    refs.labelGroup.setAttribute("transform", `translate(${x},${y})`);
    refs.labelBg.setAttribute("points", `${cut},0 ${w-cut},0 ${w},${cut} ${w},${h-cut} ${w-cut},${h} ${cut},${h} 0,${h-cut} 0,${cut}`);
    refs.labelBg.style.strokeWidth = String(unit);
    refs.labelText.setAttribute("x", w / 2); refs.labelText.setAttribute("y", h / 2);
    refs.labelText.setAttribute("text-anchor", "middle"); refs.labelText.setAttribute("dominant-baseline", "central");
  }
  const observer = new MutationObserver(render); observer.observe(refs.svg, { attributes: true, attributeFilter: ["viewBox"] });
  window.addEventListener("resize", render);
  document.fonts?.ready.then(render); render();
  return (refs.solid = { state, select, render });
}

export function createHoverController({ gsap, provinceEls, refs, isHoverAllowed }) {
  const solid = solidRenderer(refs), state = solid.state;
  const motion = motionPreference(), owned = new Map();
  let hovered = null, bound = false;
  const hidden = () => refs.svg.inert || refs.svg.hidden || refs.svg.getAttribute("aria-hidden") === "true";
  const allowed = () => !hidden() && isHoverAllowed() && !state.locked;
  function own(el, key, value) {
    if (!owned.has(el)) owned.set(el, new Map());
    const attrs = owned.get(el);
    if (!attrs.has(key)) attrs.set(key, { before: el.getAttribute(key) });
    attrs.get(key).value = value; el.setAttribute(key, value);
  }
  function rove(path) {
    provinceEls.forEach(p => {
      const value = p === path ? "0" : "-1";
      own(p, "data-province-tabindex", value);
      own(p, "tabindex", hidden() ? "-1" : value);
    });
  }
  function handleLeave(event) {
    if (!hovered) return;
    if (event?.type === "mouseleave" && allowed() && provinceEls.includes(document.activeElement)) {
      handleEnter({ currentTarget: document.activeElement }); return;
    }
    hovered = null;
    if (state.locked) return;
    gsap.killTweensOf(state); state.label = false;
    if (motion?.matches) { state.lift = 0; state.scale = 1; solid.render(); }
    else gsap.to(state, { lift: 0, scale: 1, duration: 0.25, onUpdate: solid.render });
  }
  function handleEnter(event) {
    if (!allowed() || (hovered === event.currentTarget && state.path === event.currentTarget && state.label)) return;
    hovered = event.currentTarget; gsap.killTweensOf(state);
    state.label = true; state.bob = 0; solid.select(hovered);
    if (motion?.matches) { state.lift = 10; state.scale = 1.025; solid.render(); }
    else gsap.to(state, { lift: 10, scale: 1.025, duration: 0.3, ease: "power2.out", onUpdate: solid.render });
  }
  function handleFocus(event) { if (allowed()) { rove(event.currentTarget); handleEnter(event); } }
  function handleKey(event) {
    if (!allowed()) return;
    const index = provinceEls.indexOf(event.currentTarget);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (event.key === "Escape") { event.preventDefault(); handleLeave(); return; }
    if (!step && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = provinceEls[event.key === "Home" ? 0 : event.key === "End" ? provinceEls.length - 1 : (index + step + provinceEls.length) % provinceEls.length];
    rove(next); next.focus({ preventScroll: true }); handleEnter({ currentTarget: next });
  }
  function motionChange() {
    if (!motion.matches || state.locked) return;
    if (!allowed()) { hovered = null; state.label = false; }
    gsap.killTweensOf(state, "lift,scale"); state.bob = 0;
    state.lift = hovered ? 10 : 0; state.scale = hovered ? 1.025 : 1; solid.render();
  }
  const handlers = { mouseenter: handleEnter, mouseleave: handleLeave, focus: handleFocus, blur: handleLeave, keydown: handleKey };
  function bind() {
    if (bound) return; bound = true;
    provinceEls.forEach(p => {
      own(p, "role", "img"); own(p, "aria-label", p.getAttribute("aria-label") || p.dataset.name || p.id);
      Object.entries(handlers).forEach(([type, fn]) => p.addEventListener(type, fn));
    });
    rove(provinceEls[0]); motion?.addEventListener?.("change", motionChange);
  }
  function unbind() {
    if (!bound) return; bound = false; handleLeave();
    provinceEls.forEach(p => Object.entries(handlers).forEach(([type, fn]) => p.removeEventListener(type, fn)));
    motion?.removeEventListener?.("change", motionChange);
    owned.forEach((attrs, el) => attrs.forEach(({ before, value }, key) => {
      if (el.getAttribute(key) === value) { if (before === null) el.removeAttribute(key); else el.setAttribute(key, before); }
    })); owned.clear();
  }
  return { bind, unbind };
}

/**
 * Cửa sổ cuộn theo phần trăm của #scroll-stage.
 *
 * Vì sao cần: một timeline GSAP có duration riêng; nếu nhét tween ở vị trí 0.5 mà
 * tổng duration là 0.55 thì ScrollTrigger sẽ ánh xạ progress cuộn 1:1 vào thời gian
 * timeline (progress 0.83 → time 0.46) → hiệu ứng chạy lệch và không bao giờ đạt
 * trạng thái cuối. Cách đúng: mỗi hiệu ứng có ScrollTrigger riêng, start/end đúng
 * đoạn phần trăm của nó, timeline tự chạy trọn vẹn trong đoạn đó.
 */
export function stageWindow(stageEl, from, to) {
  const range = () => Math.max(1, stageEl.offsetHeight - window.innerHeight);
  const origin = () => stageEl.getBoundingClientRect().top + window.scrollY;
  return {
    start: () => origin() + Math.round(range() * from),
    end: () => origin() + Math.round(range() * to)
  };
}

/** Keep the first 162vh, 42vh fit, 24vh overview, 282vh flight, then reveal within the 70vh house dwell. */
export function mapJourneyProgress(masterProgress, stageEl, viewportHeight) {
  const master = Math.max(0, Math.min(1, masterProgress));
  const cssVh = stageEl ? stageEl.offsetHeight / 680 : 1;
  const totalDistance = stageEl ? stageEl.offsetHeight - (viewportHeight ?? cssVh * 100) : 580;
  const fitStart = cssVh * 162 / totalDistance, phaseEnd = cssVh * 204 / totalDistance;
  const overviewEnd = cssVh * 228 / totalDistance;
  if (master <= phaseEnd) return {
    phaseProgress: master <= fitStart ? master * totalDistance / (cssVh * 180)
      : 0.9 + (master - fitStart) / (phaseEnd - fitStart) * 0.1,
    chapterProgress: 0, chapterActive: false
  };
  if (master < overviewEnd) return { phaseProgress: 1, chapterProgress: 0, chapterActive: false };
  return { phaseProgress: 1, chapterProgress: Math.min(1, (master - overviewEnd) * totalDistance / (cssVh * 282)),
    chapterRevealProgress: Math.max(0, Math.min(1, (master * totalDistance / cssVh - 510) / 28)), chapterActive: true };
}

/**
 * Hiệu ứng 3 — Scroll-Driven Camera Pan.
 * Continuous ViewBox Scrubbing + Contextual Selective Dimming.
 */
export function createCameraRig({
  gsap,
  svg,
  stageEl,
  provinceEls,
  mekongIds,
  bacLieuBox,
  selectionState = {},
  onJourney = () => {},
  mapProgress = (master) => ({ phaseProgress: master, chapterProgress: 0, chapterActive: false }),
  baseView = { x: 0, y: 0, w: 1000, h: 1600 },
  zoom = 2.8,
  scrub = 1.2
}) {
  const view = { ...baseView };
  const motion = motionPreference();

  const ratio = baseView.w / baseView.h;
  const target = { ...baseView }, driver = { progress: 0 };
  function setTarget(box) {
    const w = Math.max(box.width * 2.1, (box.height + 32) * ratio * 1.6);
    Object.assign(target, { w, h: w / ratio, x: box.cx - w * 0.42, y: box.cy - 16 - w / ratio * 0.58 });
  }

  const writeViewBox = () => {
    const value = `${view.x} ${view.y} ${view.w} ${view.h}`;
    if (svg.getAttribute?.("viewBox") !== value) svg.setAttribute("viewBox", value);
  };

  setTarget(bacLieuBox);
  const update = () => {
    const master = Math.max(0, Math.min(1, driver.progress)), journey = mapProgress(master, stageEl, window.innerHeight);
    // Static opening milestones also seek the existing heading timeline without spatial scrubbing.
    // Master/chapter mapping and detail's own reduced-motion policy stay unchanged.
    const phase = journey.phaseProgress;
    const p = motion?.matches && phase >= 0.45 && phase < 0.8 ? (phase >= 0.65 ? 0.65 : 0.45) : phase;
    const zoomProgress = motion?.matches ? Number(p >= 0.45) : Math.min(1, p / 0.8);
    selectionState.journeyProgress = p;
    // Equal scroll steps give equal scale ratios; keep the existing pan/scale path and endpoints.
    for (const key of ["w", "h"]) view[key] = baseView[key] * (target[key] / baseView[key]) ** zoomProgress;
    const panProgress = target.w === baseView.w ? zoomProgress : (view.w - baseView.w) / (target.w - baseView.w);
    for (const key of ["x", "y"]) view[key] = baseView[key] + (target[key] - baseView[key]) * panProgress;
    writeViewBox();
    const dim = motion?.matches ? Number(p >= 0.45) : Math.max(0, Math.min(1, (p - 0.2) / 0.35));
    provinceEls.forEach(path => {
      const opacity = String(1 - dim * (path.id === "VN-55" ? 0 : mekongIds.has(path.id) ? 0.1 : 0.78));
      if (path.style.fillOpacity !== opacity) path.style.fillOpacity = opacity;
    });
    onJourney(p, journey, master);
  };
  const panWindow = stageWindow(stageEl, 0, 1);
  const panTween = gsap.to(driver, {
    progress: 1,
    ease: "none",
    onUpdate: update,
    scrollTrigger: { trigger: stageEl, start: panWindow.start, end: panWindow.end, scrub }
  });
  motion?.addEventListener?.("change", update);

  return { panTween, dimTimeline: null, view, target, writeViewBox, setTarget, update, progress: () => driver.progress };
}

/**
 * Hiệu ứng 5 — Heading Storytelling.
 * Masked Line-by-Line Split Reveal (crossfade qua overflow-hidden).
 */
export function createHeadingCrossfade({ gsap, stageEl, introEl, questionEl, scrub = 1.2, controlled = false }) {
  // Swashes extend beyond line boxes: only regular prose uses masked line motion.
  const introLines = introEl.querySelectorAll(".heading-lede .line-inner");
  const questionLines = questionEl.querySelectorAll(".heading-lede .line-inner");

  gsap.set(questionLines, { yPercent: 105 });
  gsap.set(introEl, { autoAlpha: 1, y: 0 });
  gsap.set(questionEl, { autoAlpha: 0, y: 8 });
  introEl.setAttribute("aria-hidden", "false");
  questionEl.setAttribute("aria-hidden", "true");

  const window = stageWindow(stageEl, 0.45, 0.65);
  const timeline = gsap.timeline({
    paused: controlled,
    ...(controlled ? {} : { scrollTrigger: { trigger: stageEl, start: window.start, end: window.end, scrub } })
  });

  const showQuestion = () => {
    questionEl.setAttribute("aria-hidden", "false");
    introEl.setAttribute("aria-hidden", "true");
  };
  const showIntro = () => {
    questionEl.setAttribute("aria-hidden", "true");
    introEl.setAttribute("aria-hidden", "false");
  };
  if (!controlled) ScrollTrigger.create({
    trigger: stageEl,
    start: window.start,
    end: window.end,
    onEnter: showQuestion,
    onEnterBack: showQuestion,
    onLeaveBack: showIntro
  });

  // Vị trí 0 → 1 nằm gọn trong cửa sổ 45%–65%, không phụ thuộc độ dài timeline.
  timeline.to(introEl, { autoAlpha: 0, y: -8, duration: 0.45, ease: "none" }, 0);
  timeline.to(questionEl, { autoAlpha: 1, y: 0, duration: 0.45, ease: "none" }, 0.45);
  timeline.to(introLines, {
    yPercent: -105,
    duration: 0.55,
    ease: "power3.inOut",
    stagger: 0.03
  }, 0);

  timeline.fromTo(questionLines,
    { yPercent: 105 },
    {
      yPercent: 0,
      duration: 0.75,
      ease: "expo.out",
      stagger: 0.06
    }, 0.05);

  return timeline;
}

/**
 * Hiệu ứng 4 — Bạc Liêu 2.5D Levitation.
 * Ground-fixed height pulse + radar and anchored callout after camera arrival.
 */
export function createExtrusionRig({ gsap, stageEl, refs, provinceEls, bacLieuId, bacLieuBox, scrub = 1.2 }) {
  const solid = solidRenderer(refs), state = solid.state;
  const motion = motionPreference();
  let floating = false, floatTween, floatRequested = false, radarBuilt = false;
  const target = provinceEls.find(path => path.id === bacLieuId);
  const radarTimeline = gsap.timeline({ paused: true });
  function startFloat() {
    if (!state.selectedId || state.journeyProgress < 0.8) return;
    floatRequested = true;
    if (floating || motion?.matches) return;
    if (!radarBuilt) {
      refs.rings.forEach((ring, index) => radarTimeline.fromTo(ring,
        { attr: { r: 12 }, opacity: 0.55 },
        { attr: { r: 74 }, opacity: 0, duration: 2.4, ease: "sine.out" }, index * 0.9));
      radarBuilt = true;
    }
    floatTween?.kill();
    refs.rings.forEach(ring => { ring.style.opacity = ""; });
    radarTimeline.repeat?.(-1);
    floating = true; radarTimeline.play();
    floatTween = gsap.to(state, { bob: 1.5, duration: 1.8, repeat: -1, yoyo: true, ease: "sine.inOut", onUpdate: solid.render });
  }
  function stopFloat() {
    floatRequested = false; floating = false; radarTimeline.pause();
    floatTween?.kill();
    if (motion?.matches) {
      radarTimeline.repeat?.(0); state.bob = 0;
      refs.rings.forEach(ring => { ring.style.opacity = "0"; }); solid.render();
    } else floatTween = gsap.to(state, { bob: 0, duration: 0.3, ease: "sine.out", onUpdate: solid.render });
  }
  solid.stopFloat = stopFloat;
  const update = (progress) => {
    state.journeyProgress = progress;
    if (progress >= 0.35 || state.locked || progress === 0) {
      gsap.killTweensOf(state, "lift,scale");
      const rise = motion?.matches ? Number(progress >= 0.45) : Math.max(0, Math.min(1, (progress - 0.5) / 0.3));
      state.locked = progress >= 0.45;
      state.selectedId = state.locked ? bacLieuId : null;
      state.label = state.locked;
      state.lift = 16 * rise; state.scale = 1 + 0.06 * rise;
      if (state.locked && state.path !== target) solid.select(target);
      if (state.locked) setProvincePaint(target, CRATER_FILL);
      else target.style.removeProperty("--province-fill");
    }
    if (state.locked && progress >= 0.8) startFloat();
    else if (floating || floatRequested) stopFloat();
    if (progress <= 0.5) { floatTween?.kill(); state.bob = 0; }
    solid.render();
  };
  motion?.addEventListener?.("change", () => {
    const resume = floatRequested;
    if (motion.matches) { stopFloat(); floatRequested = resume; }
    if (state.locked) {
      const rise = motion.matches ? 1 : Math.max(0, Math.min(1, (state.journeyProgress - 0.5) / 0.3));
      state.lift = 16 * rise; state.scale = 1 + 0.06 * rise; solid.render();
    }
    if (!motion.matches && resume) startFloat();
  });

  return {
    timeline: null,
    radarTimeline,
    startFloat,
    stopFloat,
    floatTrigger: null,
    lockTrigger: null,
    update,
    isFloating: () => floating
  };
}

/**
 * Phase 2 detail entry remains dormant; Phase 1 is entirely scroll-driven.
 */
export function attachClickDive({ refs, provinceEls, extrusion, camera, onSelect = () => {} }) {
  return { handleClick() {}, isDiving: () => false, dispose() {} };
}

/** Cập nhật HUD theo tiến độ cuộn + chế độ tương tác. */
export function createHudBinder({ gsap, stageEl, refs, lockThreshold = 0.45 }) {
  const state = { progress: 0, locked: false };
  const window = stageWindow(stageEl, 0, 1);
  function update() {
    const selected = refs.solid?.state;
    state.locked = Boolean(selected?.selectedId);
    const percent = Math.round((selected?.journeyProgress || 0) * 100);
    const progressText = `${percent < 10 ? "0" : ""}${percent}%`;
    if (refs.progressPill.textContent !== progressText) refs.progressPill.textContent = progressText;
    const name = selected?.path?.dataset.name;
    const modeText = state.locked ? "Bạc Liêu in focus" : "Scroll to explore";
    const phaseText = state.locked ? name : "Vietnam · 34 provinces";
    if (refs.modeBadge.textContent !== modeText) refs.modeBadge.textContent = modeText;
    if (refs.phaseBanner.textContent !== phaseText) refs.phaseBanner.textContent = phaseText;
  }

  ScrollTrigger.create({
    trigger: stageEl,
    start: window.start,
    end: window.end,
    onUpdate: (self) => {
      state.progress = self.progress;
      update();
    }
  });

  update();
  return {
    update,
    progress: () => state.progress,
    isLocked: () => state.locked
  };
}
