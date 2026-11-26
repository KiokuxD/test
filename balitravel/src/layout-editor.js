// Opt-in only. Importing in Node or on the normal route has no DOM/storage effects.
export const clampScale = value => Math.max(.25, Math.min(4, value));
export const viewportBucket = width => width <= 640 ? 'mobile' : width <= 1024 ? 'tablet' : 'desktop';
export function resizeGeometry(box, corner, dx, dy, scale = 1) {
  const sx = corner.includes('w') ? -1 : 1, sy = corner.includes('n') ? -1 : 1;
  const ratio = 1 + (sx * dx * box.width + sy * dy * box.height) / (box.width ** 2 + box.height ** 2);
  const next = clampScale(scale * ratio), r = next / scale;
  return { scale: next, left: box.left + (sx < 0 ? box.width * (1 - r) : 0),
    top: box.top + (sy < 0 ? box.height * (1 - r) : 0), width: box.width * r, height: box.height * r };
}
export function resizeTransform(item, box, origin, corner, dx, dy) {
  const next = resizeGeometry(box, corner, dx, dy, item.scale), ratio = next.scale / item.scale;
  return { scale: next.scale, x: item.x + next.left - box.left + (box.left - origin.left) * (1 - ratio),
    y: item.y + next.top - box.top + (box.top - origin.top) * (1 - ratio) };
}
export function normalizeDraft(value, selectors) {
  const result = {};
  for (const selector of selectors) {
    const item = value?.[selector];
    if (item && [item.x, item.y, item.scale].every(Number.isFinite)) {
      result[selector] = { x: Math.max(-10000, Math.min(10000, item.x)),
        y: Math.max(-10000, Math.min(10000, item.y)), scale: clampScale(item.scale) };
    }
  }
  return result;
}

function startEditor() {
  const stage = document.querySelector('#scroll-stage');
  if (!stage || document.querySelector('#balitravel-layout-editor')) return;
  const key = 'balitravel-layout-editor-v1', version = 1;
  const targets = [
    ['intro', '#heading-intro .calligraphy-line:not(.calligraphy-line--offset)', 'Where music'],
    ['intro', '#heading-intro .calligraphy-line--offset', 'meets the sea.'],
    ['intro', '#heading-intro .destination-signature', 'Location label'],
    ['intro', '#heading-intro .heading-lede', 'Intro description'],
    ['detail', '#heading-question .calligraphy-line', 'Bac Lieu'],
    ['detail', '#heading-question .heading-lede', 'Detail description'],
    ['both', '.hud-row', 'Scroll label']
  ].map(([view, selector, label]) => ({ view, selector, label, el: document.querySelector(selector) })).filter(t => t.el);
  const selectors = targets.map(t => t.selector), gsap = window.gsap;
  const api = window.Balitravel;
  api?.camera?.panTween?.pause();
  api?.extrusion?.radarTimeline?.pause();
  if (api?.refs?.solid?.state) gsap?.getTweensOf(api.refs.solid.state).forEach(t => t.pause());
  window.ScrollTrigger?.getAll().filter(t => t.trigger === stage || stage.contains(t.trigger)).forEach(t => {
    t.animation?.pause(); t.disable(false);
  });
  // Finish the map's entrance, then pause only animations owned by this stage.
  gsap?.globalTimeline.getChildren(true, true, false).forEach(tween => {
    const els = tween.targets();
    if (!els.some(el => el instanceof Element && stage.contains(el))) return;
    if (els.some(el => el.classList?.contains('province'))) tween.progress(1);
    tween.pause();
  });
  const map = document.querySelector('.map-stage');
  if (map) map.style.pointerEvents = 'none';
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  window.scrollTo({ top: 0, behavior: 'instant' });
  const host = document.createElement('aside');
  host.id = 'balitravel-layout-editor';
  host.setAttribute('aria-label', 'Layout editor');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none;font:13px/1.4 system-ui;color:#15212a}
    *{box-sizing:border-box} [hidden]{display:none!important}
    #panel{position:absolute;top:12px;right:12px;width:min(310px,calc(100vw - 24px));max-height:40vh;overflow:auto;
      background:#fffefa;box-shadow:0 4px 24px #0003;border:1px solid #9aa9a7;border-radius:10px;padding:12px;pointer-events:auto}
    h2{font-size:14px;margin:0 0 8px} p{margin:6px 0} label{display:block;margin-top:6px}
    select{width:100%;min-height:36px;font:inherit} button{min-height:36px;font:inherit;cursor:pointer;background:#fff;
      border:1px solid #8c9f9d;border-radius:4px;padding:5px 8px} .actions{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
    button:focus-visible,select:focus-visible,#box:focus-visible{outline:3px solid #116fe8;outline-offset:2px}
    #status{font-size:11px;color:#445956} #box{position:absolute;border:1px solid #1376ec;pointer-events:auto;
      touch-action:none;cursor:move;background:#1376ec08;min-width:1px;min-height:1px}
    .handle{position:absolute;width:44px;height:44px;border:0;padding:0;background:none;touch-action:none;}
    .handle:after{content:'';position:absolute;left:17px;top:17px;width:10px;height:10px;background:white;border:1px solid #1376ec}
    [data-corner=nw]{left:-22px;top:-22px;cursor:nwse-resize} [data-corner=ne]{right:-22px;top:-22px;cursor:nesw-resize}
    [data-corner=sw]{left:-22px;bottom:-22px;cursor:nesw-resize} [data-corner=se]{right:-22px;bottom:-22px;cursor:nwse-resize}
    #help{font-size:11px} @media(max-width:640px){#panel{max-height:29vh;padding:8px} h2{margin-bottom:4px}}
    </style><section id="panel" data-lenis-prevent>
    <h2>Layout editor</h2><p>Draft only · export to apply</p>
    <label>View<select id="view"><option value="intro">Intro</option><option value="detail">Detail</option></select></label>
    <label>Object<select id="object"></select></label>
    <div class="actions"><button id="undo">Undo</button><button id="redo">Redo</button><button id="reset">Reset current view</button>
    <button id="save">Save draft</button><button id="export">Export JSON</button><button id="close">Close editor</button></div>
    <p id="help">Drag the blue box; resize with a corner. Arrow keys: 1px; Shift: 10px. Escape cancels a drag.</p>
    <p id="status" role="status" aria-live="polite"></p></section>
    <div id="box" tabindex="0" role="group" aria-label="Selected object: drag to move">
    ${['nw','ne','sw','se'].map(c => `<button class="handle" data-corner="${c}" aria-label="Resize ${c} corner"></button>`).join('')}</div>`;
  document.documentElement.append(host);
  const q = id => root.getElementById(id), box = q('box'), object = q('object');
  const context = document.createElement('canvas').getContext('2d');
  let view = 'intro', bucket = viewportBucket(innerWidth), selected, state = {}, saved = {}, undo = [], redo = [], gesture, frame;
  const working = {};
  const probes = new WeakMap();
  const snapshot = () => JSON.stringify(state);
  const defaults = () => ({ x: 0, y: 0, scale: 1 });
  const current = target => state[target.selector] || defaults();
  const say = message => { q('status').textContent = `${bucket} · ${message}`; };
  function history() {
    undo.push(snapshot()); if (undo.length > 100) undo.shift(); redo = [];
  }
  function readSaved() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || 'null');
      saved = data?.version === version && data.buckets && typeof data.buckets === 'object' ? data.buckets : {};
    } catch { saved = {}; say('Draft unavailable; working in memory.'); }
  }
  function apply() {
    for (const target of targets) {
      const item = current(target);
      target.el.style.transformOrigin = '0 0';
      target.el.style.translate = `${item.x}px ${item.y}px`;
      target.el.style.scale = String(item.scale);
    }
    q('undo').disabled = !undo.length; q('redo').disabled = !redo.length;
    schedule();
  }
  function bounds(target) {
    const el = target.el, rect = el.getBoundingClientRect();
    if (!el.matches('.calligraphy-line') || !context) return rect;
    const ink = el.querySelector('.line-inner'), style = getComputedStyle(ink), scale = current(target).scale;
    let probe = probes.get(ink);
    if (!probe) {
      probe = document.createElement('span'); probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'display:inline-block;width:0;height:0;padding:0;margin:0;border:0;vertical-align:baseline;';
      ink.append(probe); probes.set(ink, probe);
    }
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.textBaseline = 'alphabetic'; context.textAlign = 'left';
    const metrics = context.measureText(ink.textContent.trim()), origin = ink.getBoundingClientRect();
    const pad = ((parseFloat(style.webkitTextStrokeWidth) || 0) / 2 + 1) * scale;
    const left = origin.left - metrics.actualBoundingBoxLeft * scale - pad;
    const top = probe.getBoundingClientRect().top - metrics.actualBoundingBoxAscent * scale - pad;
    return { left, top, width: (metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight) * scale + pad * 2,
      height: (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) * scale + pad * 2 };
  }
  function draw() {
    frame = null;
    if (!selected) { box.hidden = true; return; }
    const rect = bounds(selected); box.hidden = false;
    Object.assign(box.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    box.setAttribute('aria-label', `${selected.label}: drag to move, arrow keys to nudge`);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw); }
  function select(target) { selected = target; object.value = target.selector; schedule(); }
  function showView() {
    for (const [id, name] of [['heading-intro', 'intro'], ['heading-question', 'detail']]) {
      const group = document.getElementById(id);
      if (!group) continue;
      gsap?.set(group, { y: 0, autoAlpha: name === view ? 1 : 0 });
      if (!gsap) { group.style.visibility = name === view ? 'visible' : 'hidden'; group.style.opacity = name === view ? '1' : '0'; }
      group.setAttribute('aria-hidden', String(name !== view));
      gsap?.set(group.querySelectorAll('.heading-lede .line-inner'), { yPercent: 0, y: 0 });
    }
    const available = targets.filter(t => t.view === view || t.view === 'both');
    object.replaceChildren(...available.map(t => { const option = document.createElement('option'); option.value = t.selector; option.textContent = t.label; return option; }));
    select(available[0]);
  }
  function finish(cancel = false) {
    if (!gesture) return;
    const active = gesture; gesture = null;
    if (cancel) { state = JSON.parse(active.before); apply(); }
    else if (snapshot() !== active.before) { undo.push(active.before); if (undo.length > 100) undo.shift(); redo = []; apply(); say('Unsaved changes'); }
    if (box.hasPointerCapture(active.id)) box.releasePointerCapture(active.id);
  }
  box.addEventListener('pointerdown', event => {
    if (event.button !== 0 || gesture) return;
    event.preventDefault(); box.focus({ preventScroll: true });
    const rect = bounds(selected), origin = selected.el.getBoundingClientRect();
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, before: snapshot(), item: { ...current(selected) },
      rect, origin, corner: event.target.dataset.corner };
    box.setPointerCapture(event.pointerId);
  });
  box.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    event.preventDefault(); const g = gesture, dx = event.clientX - g.x, dy = event.clientY - g.y;
    let item = { ...g.item, x: g.item.x + dx, y: g.item.y + dy };
    if (g.corner) {
      item = resizeTransform(g.item, g.rect, g.origin, g.corner, dx, dy);
    }
    state[selected.selector] = item; apply();
  });
  box.addEventListener('pointerup', event => { if (event.pointerId === gesture?.id) finish(); });
  box.addEventListener('pointercancel', () => finish(true));
  box.addEventListener('lostpointercapture', () => finish(true));
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && gesture) { event.preventDefault(); finish(true); return; }
    if (!box.contains(event.target)) return;
    const delta = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[event.key];
    if (!delta || gesture) return;
    event.preventDefault(); history(); const item = current(selected), step = event.shiftKey ? 10 : 1;
    state[selected.selector] = { ...item, x: item.x + delta[0] * step, y: item.y + delta[1] * step }; apply(); say('Unsaved changes');
  });
  // Click the visible ink itself to select; keep map and panel interactions separate.
  document.addEventListener('pointerdown', event => {
    if (gesture || event.composedPath().includes(host)) return;
    const target = targets.filter(t => t.view === view || t.view === 'both').find(t => {
      const r = bounds(t); return event.clientX >= r.left && event.clientX <= r.left + r.width && event.clientY >= r.top && event.clientY <= r.top + r.height;
    });
    if (target) { event.preventDefault(); select(target); }
  });
  q('view').addEventListener('change', () => { finish(true); view = q('view').value; showView(); });
  object.addEventListener('change', () => { finish(true); select(targets.find(t => t.selector === object.value)); });
  q('undo').addEventListener('click', () => { if (!undo.length) return; redo.push(snapshot()); state = JSON.parse(undo.pop()); apply(); say('Unsaved changes'); });
  q('redo').addEventListener('click', () => { if (!redo.length) return; undo.push(snapshot()); state = JSON.parse(redo.pop()); apply(); say('Unsaved changes'); });
  q('reset').addEventListener('click', () => { history(); targets.filter(t => t.view === view || t.view === 'both').forEach(t => delete state[t.selector]); apply(); say('View reset · save to keep'); });
  q('save').addEventListener('click', () => {
    try {
      saved[bucket] = normalizeDraft(state, selectors);
      localStorage.setItem(key, JSON.stringify({ version, buckets: saved })); say('Draft saved on this device');
    } catch { say('Save failed · export JSON to keep your changes'); }
  });
  q('export').addEventListener('click', () => {
    const payload = { version, bucket, viewport: { width: innerWidth, height: innerHeight }, units: 'CSS px translate relative to original element position; uniform scale about border-box top left',
      view, elements: normalizeDraft(state, selectors) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `balitravel-layout-${bucket}.json`; root.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); say('JSON exported · draft only');
  });
  q('close').addEventListener('click', () => { const url = new URL(location.href); url.searchParams.delete('edit'); location.replace(url.href); });
  const preventPageScroll = event => {
    if (!event.composedPath().includes(q('panel'))) event.preventDefault();
  };
  window.addEventListener('wheel', preventPageScroll, { passive: false, capture: true });
  window.addEventListener('touchmove', preventPageScroll, { passive: false, capture: true });
  window.addEventListener('resize', () => {
    finish(true); const next = viewportBucket(innerWidth);
    if (next !== bucket) {
      working[bucket] = JSON.parse(snapshot()); bucket = next;
      state = normalizeDraft(working[bucket] || saved[bucket], selectors); undo = []; redo = [];
      say('Viewport group changed · drafts kept separately; save this group to keep');
    }
    apply();
  });
  readSaved(); state = normalizeDraft(saved[bucket], selectors); showView(); apply(); say('Draft only · export to apply');
  document.fonts?.ready.then(schedule);
}

if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('edit') === '1') {
  if (document.readyState === 'complete') startEditor();
  else window.addEventListener('load', startEditor, { once: true });
}
