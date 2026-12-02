/**
 * main.js — điều phối Giai đoạn 1: Lenis smooth scroll + GSAP ScrollTrigger + 6 hiệu ứng.
 *
 * Luồng: DOMContentLoaded → dựng bản đồ → đo bbox Bạc Liêu → init Lenis → chạy
 * initMapDraw → gắn hover/camera/heading/extrusion/click/HUD.
 *
 * Lưu ý Windows: Lenis phải được lái bằng gsap.ticker (không dùng requestAnimationFrame
 * riêng) để tránh 2 vòng lặp giành nhau gây giật khi cuộn bằng con lăn chuột.
 */

import { mountVietnamMap, MEKONG_PROVINCE_IDS, MAP_VIEW } from "./map-data.js?v=20261203-performance";
import { validateDetailData } from './detail-data.js?v=20261203-performance';
import { createDetailController } from './detail-controller.js?v=20261203-performance';
import { createStreetMapController } from './street-map.js?v=20261203-performance';
import { createJourneyController } from './journey-controller.js?v=20261203-performance';
import { createHouseModelLayer, createHouseCampus } from './house-model.js?v=20261203-performance';
import {
  measureProvince,
  initMapDraw,
  createHoverController,
  createCameraRig,
  createHeadingCrossfade,
  createExtrusionRig,
  createHudBinder,
  mapJourneyProgress
} from "./effects.js?v=20261203-performance";

const BAC_LIEU_ID = "VN-55";

/** Gom toàn bộ tham chiếu DOM/SVG vào một object để truyền cho các hiệu ứng. */
function collectRefs() {
  const q = (id) => document.getElementById(id);
  return {
    svg: q("vietnam-map"),
    stageEl: q("scroll-stage"),
    baseLayer: q("base-map-layer"),
    shadowLayer: q("cast-shadow-layer"),
    wallLayer: q("extrusion-wall-layer"),
    capLayer: q("elevated-cap-layer"),
    overlayLayer: q("overlay-layer"),
    capUse: q("elevated-province"),
    shadowUse: q("active-province-shadow"),
    wallUses: Array.from(document.querySelectorAll(".extrusion-wall")),
    blurFilter: q("cast-blur"),
    radarGroup: q("radar-callout-group"),
    rings: [q("radar-ring-1"), q("radar-ring-2")],
    polyline: q("callout-polyline"),
    labelGroup: q("callout-label-group"),
    labelBg: q("callout-label-bg"),
    labelText: q("callout-label-text"),
    tooltip: null,
    progressPill: q("scroll-progress-pill"),
    modeBadge: q("interaction-mode-badge"),
    phaseBanner: q("phase-status-banner"),
    headingIntro: q("heading-intro"),
    headingQuestion: q("heading-question"),
    homeReturn: q('home-return'),
    homeAction: q('home-journey'),
    bacLieuId: BAC_LIEU_ID,
    bacLieuName: "Bạc Liêu"
  };
}

/** Lenis + gsap.ticker: một vòng lặp duy nhất lái cả smooth scroll và ScrollTrigger. */
function initSmoothScroll(gsap, LenisCtor, chapter) {
  const motion = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let lenis, deltaY = 0;
  const tick = time => lenis?.raf(time * 1000);
  const syncMotion = () => {
    if (motion?.matches) {
      if (lenis) {
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenis = undefined;
      }
      return;
    }
    if (lenis) return;
    lenis = new LenisCtor({ lerp: 0.08, wheelMultiplier: 0.9, smoothWheel: true,
      virtualScroll: event => { deltaY = event.deltaY; },
      prevent: node => {
        if (node !== chapter) return false;
        const overflow = node.scrollHeight - node.clientHeight;
        return overflow > 1 && (deltaY < 0 ? node.scrollTop > 1 : deltaY > 0 && node.scrollTop < overflow - 1);
      }
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  };
  syncMotion();
  motion?.addEventListener?.('change', syncMotion);
  return { scrollTo(top, { animate = false, onComplete } = {}) {
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(top, { immediate: !animate, duration: 1.8, force: true, onComplete });
    } else {
      window.scrollTo({ top, behavior: 'instant' });
      onComplete?.();
    }
  } };
}

async function bootstrap() {
  // Mobile landing uses the native journey link and does not initialize a hidden map.
  if (document.documentElement?.dataset?.homeView === 'landing') return;
  const { gsap } = window;
  const { Lenis } = window;
  if (!gsap || !window.ScrollTrigger) {
    console.error("[Balitravel] Thiếu GSAP/ScrollTrigger — hiệu ứng không chạy.");
    return;
  }
  gsap.registerPlugin(window.ScrollTrigger);

  const refs = collectRefs();
  if (!refs.svg || !refs.baseLayer) {
    console.error("[Balitravel] Không tìm thấy SVG bản đồ.");
    return;
  }

  // 1) Dựng 34 tỉnh + mảng Bạc Liêu (append sau cùng để đè lên Cà Mau) + 2 cụm đảo.
  const { provinces, allPaths, bacLieuPath, archipelagos } = mountVietnamMap(refs.baseLayer);
  refs.basePath = bacLieuPath;
  refs.archipelagos = archipelagos;
  let detailData;
  try {
    const response = await fetch('./data/bac-lieu-districts.json', { signal: window.AbortSignal?.timeout?.(4500) });
    if (!response.ok) throw new Error(`District data HTTP ${response.status}`);
    detailData = validateDetailData(await response.json());
    bacLieuPath.setAttribute('d', detailData.silhouette.d);
  } catch (error) { console.error('[Balitravel Phase 2] Detail unavailable:', error); }

  // Khung nhìn gốc lấy từ dữ liệu sinh tự động, không hard-code trong HTML.
  const baseView = MAP_VIEW.split(/\s+/).map(Number);
  refs.svg.setAttribute("viewBox", MAP_VIEW);

  // 2) Đo bbox Bạc Liêu ngay lúc khởi tạo (viewBox gốc chưa bị biến đổi).
  const bacLieuBox = measureProvince(bacLieuPath);

  // 3) HUD + trạng thái (progress, locked).
  const hud = createHudBinder({ gsap, stageEl: refs.stageEl, refs });

  // 5) Hiệu ứng 1 — vẽ nét + tô màu từ Bắc vào Nam (gồm cả mảng Bạc Liêu).
  const mapDrawn = new Promise(resolve => initMapDraw(gsap, allPaths, { onComplete: resolve }));

  // 6) Hiệu ứng 2 — hover nâng nhẹ + tooltip bám chuột.
  const hover = createHoverController({
    gsap,
    provinceEls: allPaths,
    refs,
    isHoverAllowed: () => (refs.solid?.state.journeyProgress || 0) < 0.35
  });
  hover.bind();

  const heading = createHeadingCrossfade({ gsap, stageEl: refs.stageEl,
    introEl: refs.headingIntro, questionEl: refs.headingQuestion, controlled: true });
  const extrusion = createExtrusionRig({ gsap, stageEl: refs.stageEl, refs,
    provinceEls: allPaths, bacLieuId: BAC_LIEU_ID, bacLieuBox });
  const detail = detailData ? createDetailController({ gsap, refs, data: detailData, extrusion }) : null;
  refs.detailPanel = detail ? document.querySelector(".detail-panel") : null;
  refs.detailSvg = refs.detailPanel?.querySelector(".detail-svg");
  refs.chapter = refs.detailPanel?.querySelector("#bac-lieu-chapter");
  if (refs.chapter) refs.chapter.style.overscrollBehaviorY = 'auto';
  let street, camera, chapterFurniture, journeyController, smoothScroll, houseMasterProgress, restoringHouse = false;
  if (refs.detailPanel) {
    refs.streetMap = document.createElement('div');
    refs.streetMap.className = 'street-map';
    refs.detailPanel.appendChild(refs.streetMap);
    street = createStreetMapController({ container: refs.streetMap, onReady: () => camera?.update(),
      createModelLayer: options => createHouseModelLayer({...options,buildModel:createHouseCampus}) });
  }

  // One reversible scroll driver synchronizes camera, headings and extrusion.
  camera = createCameraRig({
    gsap,
    svg: refs.svg,
    stageEl: refs.stageEl,
    provinceEls: allPaths,
    mekongIds: MEKONG_PROVINCE_IDS,
    bacLieuBox,
    selectionState: refs.solid.state,
    mapProgress: mapJourneyProgress,
    // Lenis already smooths wheel input; keep the shared journey in sync with actual scroll.
    scrub: true,
    onJourney: (progress, journey, master) => {
      if (journeyController?.isActive() && !restoringHouse) return;
      if (!restoringHouse && Number.isFinite(master)) houseMasterProgress = master;
      const hadStreetMap = refs.detailPanel?.classList.contains('has-street-map');
      const ownedArticleFocus = refs.chapter?.contains(document.activeElement);
      const ownedStreetFocus = refs.streetMap?.contains(document.activeElement);
      const ownedChapterFocus = ownedArticleFocus
        || ownedStreetFocus || document.activeElement === refs.detailPanel;
      const ownedDistrictFocus = refs.detailSvg?.contains(document.activeElement);
      heading.progress(Math.max(0, Math.min(1, (progress - 0.45) / 0.2)));
      refs.headingIntro.setAttribute("aria-hidden", String(progress >= 0.65));
      refs.headingQuestion.setAttribute("aria-hidden", String(progress <= 0.45));
      if (progress >= 0.35 && ((refs.homeReturn && document.activeElement === refs.homeReturn) || (refs.homeAction && document.activeElement === refs.homeAction))) {
        refs.svg.focus({ preventScroll: true });
      }
      if (refs.homeReturn) refs.homeReturn.hidden = progress >= 0.35;
      if (refs.homeAction) refs.homeAction.hidden = !refs.chapter || progress >= 0.35;
      if (!detail?.isActive()) extrusion.update(progress);
      if (!detail?.isActive()) detail?.update(progress, 0);
      const chapterVisible = Boolean(refs.chapter && journey.chapterActive && journey.chapterProgress > 0 && detail?.isActive());
      const p = journey.chapterProgress, ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
      const reduced = detail?.diagnostics().reducedMotion;
      // The house camera finishes first; the remaining scroll opens the story toward the left.
      const chapterOpacity = chapterVisible ? (reduced ? Number(p >= 1) : ease(journey.chapterRevealProgress || 0)) : 0;
      const chapterReadable = chapterOpacity === 1;
      if (chapterVisible && !hadStreetMap) chapterFurniture = [...refs.detailPanel.querySelectorAll('.detail-toolbar, .detail-credit')]
        .map(el => ({ el, rect: el.getBoundingClientRect(), display: getComputedStyle(el).display }));
      refs.stageEl.dataset.chapter = chapterVisible ? "bac-lieu" : "";
      refs.detailPanel?.classList.toggle("has-chapter", chapterVisible);
      refs.detailPanel?.classList.toggle('has-street-map', chapterVisible);
      if (refs.chapter && chapterVisible) refs.chapter.hidden = false;
      if (refs.detailPanel) refs.detailPanel.style.overflow = chapterVisible ? 'hidden' : '';
      chapterFurniture?.forEach(({ el, rect, display }) => Object.assign(el.style, chapterVisible ? {
        display, position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, opacity: String(1 - ease(p / .16))
      } : { display: '', position: '', left: '', top: '', width: '', opacity: '' }));
      // Keep both registered cameras moving until the graphic handoff finishes.
      detail?.update(progress, Math.min(1, p / .52)); hud.update();
      const handoff = reduced ? Number(p >= .44) : ease((p - .36) / .16);
      const streetReadable = chapterVisible && handoff === 1;
      if (ownedStreetFocus && !streetReadable && detail?.isActive()) {
        if (refs.detailPanel.getAttribute('tabindex') === null) refs.detailPanel.setAttribute('tabindex', '-1');
        refs.detailPanel.focus({ preventScroll: true });
      }
      street?.update(chapterVisible ? Math.max(Number.EPSILON, reduced ? 1 : (p - .52) / .48) : 0,
        chapterVisible && p <= .52 && !reduced ? detail.diagnostics().chapterCamera : null);
      const fade = street?.diagnostics().status === 'ready' ? handoff : 0;
      // The status host follows the timeline even while its graphic is unavailable.
      if (refs.streetMap) {
        refs.streetMap.inert = !streetReadable;
        refs.streetMap.style.opacity = String(chapterVisible ? handoff : 0);
      }
      if (detail?.isActive() && ((ownedArticleFocus && !chapterReadable) || (ownedChapterFocus && p <= .52) || (ownedDistrictFocus && fade === 1))) {
        const target = chapterVisible ? refs.detailPanel : refs.detailSvg;
        if (target === refs.detailSvg) Object.assign(target.style, { visibility: 'visible', opacity: String(1 - fade) });
        if (target.getAttribute('tabindex') === null) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      if (refs.detailSvg) {
        Object.assign(refs.detailSvg.style, { visibility: fade === 1 ? 'hidden' : 'visible', opacity: String(1 - fade) });
      }
      if (!chapterVisible && ownedChapterFocus && detail?.isActive()) refs.detailSvg?.focus({ preventScroll: true });
      if (refs.chapter) {
        refs.chapter.hidden = !chapterVisible;
        refs.chapter.inert = !chapterReadable;
        refs.chapter.setAttribute("aria-hidden", String(!chapterReadable));
        refs.chapter.style.opacity = String(chapterOpacity);
        refs.chapter.style.clipPath = `inset(0 0 0 ${Math.round((1 - chapterOpacity) * 1000000) / 10000}%)`;
        refs.chapter.style.visibility = chapterOpacity === 0 ? 'hidden' : 'visible';
      }
    },
    baseView: {
      x: baseView[0],
      y: baseView[1],
      w: baseView[2],
      h: baseView[3]
    }
  });

  function restoreHouseProgress() {
    if (!Number.isFinite(houseMasterProgress)) { camera.update(); return; }
    const master = houseMasterProgress;
    restoringHouse = true;
    try {
      window.ScrollTrigger.refresh();
      const trigger = camera.panTween.scrollTrigger;
      const top = trigger.start + (trigger.end - trigger.start) * master;
      if (smoothScroll) smoothScroll.scrollTo(top);
      else window.scrollTo({ top, behavior: 'instant' });
      window.ScrollTrigger.update();
      camera.update();
    } finally { restoringHouse = false; }
  }
  if (refs.chapter && street) journeyController = createJourneyController({ gsap, refs, street, onExit: restoreHouseProgress });
  window.addEventListener("balitravel:enter-detail", () => extrusion.stopFloat());

  // expose để debug + để giai đoạn 2 gắn tiếp
  window.Balitravel = { gsap, refs, provinces, bacLieuBox, hud, camera, extrusion, detail, street, journey: journeyController };
  if (window.BalitravelLoading) {
    const warmup = new AbortController();
    try {
      await window.BalitravelLoading.ready(Promise.allSettled([document.fonts?.ready, mapDrawn, detail?.preload(), street?.preload(warmup.signal)]));
    } finally { warmup.abort(); }
    window.ScrollTrigger.refresh();
  }
  // Start wheel smoothing only after the curtain releases native input.
  if (Lenis) smoothScroll = initSmoothScroll(gsap, Lenis, refs.chapter);
  const homeShell = document.getElementById('home-shell');
  if (homeShell) {
    const journeyPage = document.documentElement?.dataset?.homeView === 'journey';
    if (journeyPage) {
      refs.headingIntro.querySelector('.heading-title').setAttribute('role', 'heading');
      refs.headingIntro.querySelector('.heading-title').setAttribute('aria-level', '1');
      document.querySelector('.skip-link').setAttribute('href', '#narrative');
    }
    // Keep the same map and camera mounted while the travel homepage opens into it.
    const travelTo = (top, target) => {
      const onComplete = () => {
        window.ScrollTrigger.update(); camera.update();
        target?.focus({ preventScroll: true });
      };
      if (smoothScroll) smoothScroll.scrollTo(top, { animate: true, onComplete });
      else { window.scrollTo({ top, behavior: 'instant' }); window.ScrollTrigger.update(); onComplete(); }
    };
    refs.svg.setAttribute('tabindex', '-1');
    document.querySelectorAll('a[data-home-map], a.home-return').forEach(link => {
      link.addEventListener('click', event => {
        if (journeyPage) return;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const entering = link.hasAttribute('data-home-map');
        const top = entering ? refs.stageEl.getBoundingClientRect().top + window.scrollY : 0;
        travelTo(top, entering ? refs.svg : document.getElementById('home-title'));
      });
    });
    const enterJourney = document.querySelector('[data-home-journey]');
    if (enterJourney && refs.chapter) {
      enterJourney.hidden = false;
      refs.chapter.setAttribute('tabindex', '-1');
      enterJourney.addEventListener('click', () => {
        window.ScrollTrigger.refresh();
        travelTo(camera.panTween.scrollTrigger.end, refs.chapter);
      });
    }
    if (!journeyPage) gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(refs.stageEl.querySelector('.sticky-viewport'),
        { clipPath: 'inset(3% 3% 0% 3%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
          scrollTrigger: { trigger: refs.stageEl, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });
    });
    window.ScrollTrigger.refresh();
  }
  if (journeyController?.isAdmin?.()) {
    window.scrollTo(0, document.documentElement.scrollHeight);
    window.ScrollTrigger.update();
    camera.update();
    journeyController.openAdmin();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
