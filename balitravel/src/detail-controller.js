import { parseRings } from './svg-geometry.js?v=20261203-performance';
import { createDetailState, reduceDetailState, registerSilhouettes } from './detail-state.js?v=20261203-performance';
import { mountDetailMap } from './detail-map.js?v=20261203-performance';

/** Derives detail UI from the existing journey progress; owns no camera tween. */
export function createDetailController({ gsap, refs, data, extrusion }) {
  const host = document.querySelector('.map-stage');
  const panel = document.createElement('section');
  panel.className = 'detail-panel'; panel.hidden = true; panel.inert = true; panel.setAttribute('aria-label', 'Bạc Liêu — historical districts');
  panel.innerHTML = '<header class="detail-toolbar"><div><span class="detail-eyebrow">BẠC LIÊU · HISTORIC DISTRICTS</span><p>Seven districts, one coastal region.</p></div><span class="detail-scroll-hint">Scroll back to the Vietnam overview.</span></header><svg id="baclieu-detail-svg" class="detail-svg" viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid meet" role="group" tabindex="-1" aria-label="Historical districts of Bạc Liêu before 2025"></svg><article class="detail-story" id="bac-lieu-chapter" aria-labelledby="bac-lieu-chapter-title" hidden aria-hidden="true" inert><p class="chapter-kicker">Bạc Liêu · Architecture</p><h2 id="bac-lieu-chapter-title">The House of the Prince of Bạc Liêu</h2><p class="chapter-subtitle">Echoes of a golden age in the Mekong Delta</p><p class="chapter-copy">On the banks of the Bạc Liêu River, the house preserves the architecture and way of life of a wealthy southern Vietnamese family in the <strong>early 20th century</strong>.</p><p class="chapter-copy">It is also associated with stories of <strong>Trần Trinh Huy</strong>, better known as Công tử Bạc Liêu.</p><a class="chapter-source" href="https://www.google.com/maps/search/?api=1&amp;query=House+of+the+Prince+of+Bac+Lieu&amp;query_place_id=ChIJs8K_M5EJoTERpMpZTcdUR78" target="_blank" rel="noopener noreferrer">Google Maps <span aria-hidden="true">↗</span></a><a class="chapter-source" href="https://vietnamtourism.gov.vn/post/34786" target="_blank" rel="noopener noreferrer">Source: Vietnam National Authority of Tourism <span aria-hidden="true">↗</span></a></article><p class="detail-credit">Administrative boundaries: 2020 · geoBoundaries / OCHA · CC BY 3.0 IGO</p>';
  const about = document.createElement('a');
  about.className = 'chapter-about'; about.setAttribute('href', './articles/house/');
  about.setAttribute('target', '_blank'); about.setAttribute('rel', 'noopener noreferrer');
  about.textContent = 'About the house'; about.setAttribute('data-house-about', '');
  panel.querySelector('#bac-lieu-chapter').appendChild(about);
  host.append(panel);
  const svg = panel.querySelector('svg');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let state = createDetailState({ reducedMotion: motion.matches }), renderer, resizeFrame, suspended = false, disposed = false;
  if (state.reducedMotion) [panel, svg].forEach(el => { el.style.transitionProperty = 'none'; });
  const points = parseRings(data.silhouette.d).flat();
  const bounds = { x: Math.min(...points.map(p => p[0])), y: Math.min(...points.map(p => p[1])),
    right: Math.max(...points.map(p => p[0])), bottom: Math.max(...points.map(p => p[1])) };
  let registrationCache;
  let registration, houseMarker, layoutProgress = 0, chapterProgress = 0, announced = false;
  let regionalScreen, chapterCamera;
  let sourceTabindexAdded = false, hostTabindexAdded = false, overviewAccess = null, parkedSourceFocus = null, overviewObserver;
  const focusableSelector = '[tabindex], a[href], area[href], button, input, select, textarea, iframe, object, embed, [contenteditable], audio[controls], video[controls], [focusable="true"]';
  const overviewMutationOptions = { subtree: true, childList: true, attributes: true,
    attributeFilter: ['tabindex', 'href', 'contenteditable', 'controls', 'focusable', 'data-province-tabindex'] };
  function visibleFocusTarget(target) {
    for (let node = target; node; node = node.parentElement) {
      const style = window.getComputedStyle?.(node) || node.style;
      if (node.hidden || node.inert || node.getAttribute('hidden') !== null || node.getAttribute('inert') !== null ||
          node.getAttribute('aria-hidden') === 'true' || style.display === 'none' || style.visibility === 'hidden' ||
          style.visibility === 'collapse' || (style.opacity !== '' && Number(style.opacity) === 0)) return false;
    }
    return true;
  }
  function suppressOverviewMutations(records) {
    if (!overviewAccess || !records.length) return;
    overviewObserver.disconnect(); // Our writes must not become another controller's desired tabindex.
    const targets = new Set(), desired = new Map();
    for (const record of records) {
      if (record.type === 'attributes') {
        const el = record.target;
        if (!refs.svg.contains(el)) continue;
        if (el === refs.svg || el.matches(focusableSelector) || overviewAccess.some(item => item.el === el)) targets.add(el);
        if (record.attributeName === 'tabindex') desired.set(el, el.getAttribute('tabindex'));
      } else for (const el of record.addedNodes) {
        if (el.nodeType !== 1 || !refs.svg.contains(el)) continue;
        if (el.matches(focusableSelector)) targets.add(el);
        el.querySelectorAll(focusableSelector).forEach(child => targets.add(child));
      }
    }
    targets.forEach(el => {
      let item = overviewAccess.find(item => item.el === el && item.key === 'tabindex');
      if (!item) { item = { el, key: 'tabindex', before: el.getAttribute('tabindex'), value: '-1', roving: el.getAttribute('data-province-tabindex') }; overviewAccess.push(item); }
      if (desired.has(el)) item.desired = desired.get(el);
      el.setAttribute('tabindex', '-1');
    });
    overviewObserver.observe(refs.svg, overviewMutationOptions);
  }
  function setOverviewHidden(hidden) {
    if (overviewObserver) suppressOverviewMutations(overviewObserver.takeRecords());
    if (hidden === Boolean(overviewAccess)) return;
    if (hidden) {
      const focusables = [refs.svg, ...refs.svg.querySelectorAll(focusableSelector)];
      overviewAccess = focusables.map(el => ({ el, key: 'tabindex', before: el.getAttribute('tabindex'), value: '-1',
        roving: el === refs.svg ? null : el.getAttribute('data-province-tabindex') }));
      overviewAccess.push({ el: refs.svg, key: 'aria-hidden', before: refs.svg.getAttribute('aria-hidden'), value: 'true' });
      if (refs.svg.contains(document.activeElement) && visibleFocusTarget(host)) {
        parkedSourceFocus = document.activeElement;
        if (host.getAttribute('tabindex') === null) { host.setAttribute('tabindex', '-1'); hostTabindexAdded = true; }
        host.focus({ preventScroll: true });
      }
      overviewAccess.forEach(({ el, key, value }) => el.setAttribute(key, value));
      const observer = new MutationObserver(records => { if (overviewObserver === observer) suppressOverviewMutations(records); });
      overviewObserver = observer; observer.observe(refs.svg, overviewMutationOptions);
      return;
    }
    overviewObserver.disconnect(); overviewObserver = null;
    const previous = overviewAccess; overviewAccess = null;
    previous.forEach(item => {
      let { before } = item;
      const { el, key, value, roving } = item;
      if (el.getAttribute(key) !== value) return;
      if ('desired' in item) before = item.desired;
      if (key === 'tabindex' && el !== refs.svg) {
        const current = el.getAttribute('data-province-tabindex');
        if (current !== null) before = current;
        else if (roving !== null && !('desired' in item)) return; // Do not revive an unbound roving entry.
      }
      if (before === null) el.removeAttribute(key); else el.setAttribute(key, before);
    });
    const focus = parkedSourceFocus; parkedSourceFocus = null;
    if (focus && !(disposed && sourceTabindexAdded && focus === refs.svg) && document.activeElement === host &&
        refs.svg.contains(focus) && visibleFocusTarget(focus)) focus.focus({ preventScroll: true });
  }
  function clearRenderer() {
    registrationCache = null;
    const old = renderer; renderer = null; houseMarker = null; old?.dispose(); svg.replaceChildren();
  }
  function align() {
    const source = refs.basePath;
    let sourceCTM = source.getScreenCTM();
    const detailCTM = svg.getScreenCTM();
    if (!sourceCTM || !detailCTM) throw new Error('Detail has no screen CTM');
    const box = source.getBBox(), solid = refs.solid.state;
    const scale = solid.scale, cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const tx = cx * (1 - scale), ty = cy * (1 - scale) - solid.lift - solid.bob;
    sourceCTM = { a: sourceCTM.a * scale, b: sourceCTM.b * scale,
      c: sourceCTM.c * scale, d: sourceCTM.d * scale,
      e: sourceCTM.a * tx + sourceCTM.c * ty + sourceCTM.e,
      f: sourceCTM.b * tx + sourceCTM.d * ty + sourceCTM.f };
    const coefficients = ['a', 'b', 'c', 'd', 'e', 'f'].flatMap(key => [sourceCTM[key], detailCTM[key]]);
    if (!registrationCache || !coefficients.every((value, i) => Object.is(value, registrationCache.coefficients[i]))) {
      registrationCache = { coefficients, result: registerSilhouettes({ sourceCTM, detailCTM, sourcePoints: points, detailPoints: points }) };
    }
    const registration = registrationCache.result;
    if (!registration.aligned) throw new Error(`Silhouette registration error: ${registration.maxError.toFixed(2)}px`);
    const screen = detailCTM;
    const width = bounds.right - bounds.x, height = bounds.bottom - bounds.y;
    const sx = Math.hypot(screen.a, screen.b), sy = Math.hypot(screen.c, screen.d);
    const availableWidth = svg.clientWidth ? svg.clientWidth / sx * 0.9 : 840;
    const availableHeight = svg.clientHeight ? svg.clientHeight / sy * 0.8 : 640;
    const fitScale = Math.min(availableWidth / width, availableHeight / height);
    const fit = { a: fitScale, b: 0, c: 0, d: fitScale,
      e: 500 - (bounds.x + width / 2) * fitScale, f: 400 - (bounds.y + height / 2) * fitScale };
    const t = layoutProgress * layoutProgress * (3 - 2 * layoutProgress);
    const regional = Object.fromEntries(Object.keys(fit).map(key => [key, registration.matrix[key] + (fit[key] - registration.matrix[key]) * t]));
    const projection = data.projection;
    const mercatorY = Math.log(Math.tan(Math.PI / 4 + 9.28409 * Math.PI / 360));
    const poi = { x: 105.72370 * Math.PI / 180 * projection.scale + projection.offsetX,
      y: (projection.maxMercatorY - mercatorY) * projection.scale + projection.pad };
    if (!chapterProgress || !regionalScreen) regionalScreen = {
      scale: screen.a * regional.a, x: screen.a * (regional.a * poi.x + regional.e) + screen.e,
      y: screen.d * (regional.d * poi.y + regional.f) + screen.f
    };
    const surface = refs.streetMap?.hidden ? svg : refs.streetMap;
    const frame = surface?.getBoundingClientRect?.() || { left: 0, top: 0, width: 1000, height: 800 };
    const frameWidth = surface?.clientWidth || frame.width, frameHeight = surface?.clientHeight || frame.height;
    const cityScale = 512 * 2 ** 13 / (2 * Math.PI * projection.scale);
    const focus = state.reducedMotion ? 0 : chapterProgress * chapterProgress * (3 - 2 * chapterProgress);
    const cameraScale = Math.exp(Math.log(regionalScreen.scale) + Math.log(cityScale / regionalScreen.scale) * focus);
    const anchorX = regionalScreen.x + (frame.left + frameWidth / 2 - regionalScreen.x) * focus;
    const anchorY = regionalScreen.y + (frame.top + frameHeight / 2 - regionalScreen.y) * focus;
    const m = chapterProgress ? { a: cameraScale / screen.a, b: 0, c: 0, d: cameraScale / screen.d,
      e: (anchorX - screen.e - poi.x * cameraScale) / screen.a, f: (anchorY - screen.f - poi.y * cameraScale) / screen.d } : regional;
    chapterCamera = { zoom: Math.log2(2 * Math.PI * projection.scale * cameraScale / 512), pitch: 0,
      lng: 105.72370 + (frame.left + frameWidth / 2 - anchorX) / cameraScale / projection.scale * 180 / Math.PI,
      lat: (2 * Math.atan(Math.exp(mercatorY - (frame.top + frameHeight / 2 - anchorY) / cameraScale / projection.scale)) - Math.PI / 2) * 180 / Math.PI };
    const transform = `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`;
    svg.querySelectorAll(':scope > g').forEach(group => {
      if (state.reducedMotion) group.style.transitionProperty = 'none';
      if (group.getAttribute('transform') !== transform) group.setAttribute('transform', transform);
    });
    const screenScale = Math.hypot(screen.a * m.a + screen.c * m.b, screen.b * m.a + screen.d * m.b);
    renderer?.setScreenScale?.(screenScale);
    const pins = svg.querySelector('#bl-landmark-pins');
    if (pins && !houseMarker) {
      houseMarker = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
      houseMarker.setAttribute('data-house-poi', ''); houseMarker.setAttribute('role', 'img');
      houseMarker.setAttribute('aria-label', 'House of the Prince of Bạc Liêu');
      const dot = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('fill', '#B65F3B'); dot.setAttribute('stroke', '#FFFFFF');
      houseMarker.appendChild(dot); pins.appendChild(houseMarker);
    }
    const dot = houseMarker?.children[0];
    if (dot) for (const [key, value] of Object.entries({ cx: poi.x, cy: poi.y, r: 6 / screenScale, 'stroke-width': 2 / screenScale })) {
      if (dot.getAttribute(key) !== String(value)) dot.setAttribute(key, String(value));
    }
    return registration;
  }
  function finishOut(hadFocus = panel.contains(document.activeElement)) {
    state = { ...state, phase: 'PHASE_1_OVERVIEW' };
    renderer?.setActive(null);
    refs.svg.style.opacity = ''; setOverviewHidden(false);
    if (hadFocus) {
      const sourceVisible = visibleFocusTarget(refs.svg);
      const target = sourceVisible ? refs.svg : host;
      if (target.getAttribute('tabindex') === null) {
        target.setAttribute('tabindex', '-1');
        if (sourceVisible) sourceTabindexAdded = true; else hostTabindexAdded = true;
      }
      if (visibleFocusTarget(target)) target.focus({ preventScroll: true });
    }
    panel.hidden = true; panel.inert = true; host.classList.remove('has-detail');
    panel.style.opacity = '0';
    if (!suspended) return;
    suspended = false;
    extrusion.update(state.progress);
    if (state.progress >= 0.8) extrusion.startFloat();
    if (announced) {
      announced = false;
      window.dispatchEvent(new CustomEvent('exit-bac-lieu-detail', { detail: { reason: 'reverse-scroll' } }));
    }
  }
  function rollback(error) {
    const hadFocus = panel.contains(document.activeElement);
    clearRenderer();
    state = { ...state, phase: 'PHASE_1_OVERVIEW', generation: state.generation + 1 };
    finishOut(hadFocus);
    if (error) console.error('[Balitravel Phase 2]', error);
  }
  function update(progress, nextChapterProgress = 0) {
    if (disposed) return false;
    if (typeof nextChapterProgress !== 'number' || !Number.isFinite(nextChapterProgress) || nextChapterProgress < 0 || nextChapterProgress > 1) throw new RangeError('chapterProgress must be between 0 and 1');
    const previous = state;
    state = reduceDetailState(state, { type: 'progress', progress });
    chapterProgress = nextChapterProgress;
    if (progress <= 0.86) { finishOut(); return previous !== state; }
    const entering = !suspended;
    if (entering) state = { ...state, generation: state.generation + 1 };
    state = { ...state, phase: progress >= 0.98 ? 'P2_OVERVIEW_IDLE' : progress < previous.progress ? 'P2_TRANSITION_OUT' : 'P2_TRANSITION_IN' };
    suspended = true; panel.hidden = false; host.classList.add('has-detail');
    if (entering) { extrusion.stopFloat(); gsap.killTweensOf(refs.solid.state, 'bob'); }
    refs.solid.render();
    layoutProgress = Math.max(0, Math.min(1, (progress - 0.90) / 0.08));
    const opacity = Math.max(0, Math.min(1, (progress - 0.86) / 0.04));
    try {
      renderer ||= mountDetailMap({ svg, data, gsap, reducedMotion: state.reducedMotion });
      registration = align();
    } catch (error) { rollback(error); return false; }
    panel.style.opacity = String(opacity);
    if (opacity === 1) setOverviewHidden(true);
    refs.svg.style.opacity = String(1 - opacity);
    if (opacity !== 1) setOverviewHidden(false);
    if (progress < 0.98 && panel.contains(document.activeElement)) {
      const tabindex = host.getAttribute('tabindex');
      if (tabindex === null) { host.setAttribute('tabindex', '-1'); hostTabindexAdded = true; }
      host.focus({ preventScroll: true });
    }
    panel.inert = progress < 0.98;
    if (panel.inert) renderer.setActive(null);
    if (entering) {
      announced = true;
      window.dispatchEvent(new CustomEvent('enter-bac-lieu-detail', { detail: { sourceId: 'VN-55', sourceViewBox: refs.svg.getAttribute('viewBox') } }));
    }
    return previous !== state;
  }
  const resize = () => { if (disposed) return; cancelAnimationFrame(resizeFrame); const generation = state.generation;
    resizeFrame = requestAnimationFrame(() => { if (!disposed && generation === state.generation && !panel.hidden) { try { align(); } catch { rollback(); } } }); };
  const motionChange = () => {
    if (disposed || state.reducedMotion === motion.matches) return;
    const active = document.activeElement;
    const focusedDistrictId = panel.contains(active) ? active?.getAttribute?.('data-district-id') : null;
    state = { ...state, reducedMotion: motion.matches, generation: state.generation + 1 };
    [panel, svg].forEach(el => { el.style.transitionProperty = state.reducedMotion ? 'none' : ''; });
    clearRenderer();
    if (panel.hidden) return;
    update(state.progress, chapterProgress);
    const focusWasReset = document.activeElement === null || document.activeElement === document.body;
    if (focusedDistrictId && focusWasReset && panel.hidden) { finishOut(true); return; }
    if (focusedDistrictId && focusWasReset && !panel.hidden && !panel.inert) {
      const district = Array.from(svg.querySelectorAll('[data-district-id]'))
        .find(el => el.getAttribute('data-district-id') === focusedDistrictId);
      district?.focus({ preventScroll: true });
    }
  };
  window.addEventListener('resize', resize);
  motion.addEventListener('change', motionChange);
  return { update, isActive: () => suspended,
    preload() {
      if (disposed) return false;
      try { renderer ||= mountDetailMap({ svg, data, gsap, reducedMotion: state.reducedMotion }); registration = align(); return true; }
      catch { clearRenderer(); return false; }
    },
    diagnostics: () => ({ ...state, registrationMaxError: registration?.maxError ?? null, layoutProgress, chapterCamera, ...renderer?.diagnostics() }),
    dispose() { if (disposed) return; disposed = true; finishOut();
      if (sourceTabindexAdded && document.activeElement !== refs.svg && refs.svg.getAttribute('tabindex') === '-1') refs.svg.removeAttribute('tabindex');
      if (hostTabindexAdded && document.activeElement !== host && host.getAttribute('tabindex') === '-1') host.removeAttribute('tabindex');
      cancelAnimationFrame(resizeFrame); clearRenderer(); window.removeEventListener('resize', resize); motion.removeEventListener('change', motionChange); panel.remove(); } };
}
