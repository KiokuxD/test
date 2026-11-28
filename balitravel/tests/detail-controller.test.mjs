import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const url = text => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const load = name => readFile(new URL(`../src/${name}.js`, import.meta.url), 'utf8');
const geometry = url(await load('svg-geometry'));
const renderer = url((await load('detail-map')).replace('./svg-geometry.js', geometry));
const illustration = url(await load('house-illustration'));
const { createDetailController } = await import(url((await load('detail-controller'))
  .replace('./svg-geometry.js', geometry).replace('./detail-state.js', url(await load('detail-state')))
  .replace('./detail-map.js', renderer).replace('./house-illustration.js', illustration)));
const { createCameraRig } = await import(url((await load('effects')).replace('./svg-geometry.js?v=20261116-scroll5', geometry)));
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
class Node {
  constructor(tag, doc) { Object.assign(this, { tag, nodeType: 1, ownerDocument: doc, children: [], attrs: {}, style: {}, listeners: new Map(), hidden: false, inert: false, ctm: identity() });
    const classes = new Set(); this.classList = { add: x => classes.add(x), remove: x => classes.delete(x), contains: x => classes.has(x), toggle(x, force) { const add = force ?? !classes.has(x); if (add) classes.add(x); else classes.delete(x); return add; } }; }
  setAttribute(k, v) { const oldValue = this.getAttribute(k); this.attrs[k] = String(v); this.ownerDocument.mutate?.({ type: 'attributes', target: this, attributeName: k, oldValue }); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { const oldValue = this.getAttribute(k); delete this.attrs[k]; if (oldValue !== null) this.ownerDocument.mutate?.({ type: 'attributes', target: this, attributeName: k, oldValue }); }
  appendChild(n) { n.parentNode = this; this.children.push(n); this.ownerDocument.mutate?.({ type: 'childList', target: this, addedNodes: [n] }); return n; }
  get parentElement() { return this.parentNode; }
  append(...nodes) { nodes.forEach(n => this.appendChild(n)); }
  replaceChildren(...nodes) { if (this.children.some(n => this.ownerDocument.activeElement && n.contains(this.ownerDocument.activeElement))) this.ownerDocument.activeElement = null;
    this.children.forEach(n => { n.parentNode = null; }); this.children = []; this.append(...nodes); }
  remove() { if (this.ownerDocument.activeElement && this.contains(this.ownerDocument.activeElement)) this.ownerDocument.activeElement = null;
    if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(n => n !== this); }
  set innerHTML(html) { this.markup = html; for (const [, tag, attrs] of html.matchAll(/<(svg|article|div)\b([^>]*)>/g)) {
    const node = new Node(tag, this.ownerDocument);
    for (const [, name, value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) node.setAttribute(name, value);
    node.hidden = /\shidden(?:\s|$)/.test(attrs); node.inert = /\sinert(?:\s|$)/.test(attrs); this.append(node);
  } }
  querySelector(selector) { const find = node => node.children.find(child => (selector.startsWith('#') ? child.getAttribute('id') === selector.slice(1) : child.tag === selector)) || node.children.map(find).find(Boolean); return find(this); }
  matches(selector) { return selector.split(',').some(part => {
      const match = part.trim().match(/^([\w-]+)?(?:\[([\w-]+)(?:="([^"]*)")?\])?$/);
      return match && (!match[1] || this.tag === match[1]) && (!match[2] ||
        (match[3] === undefined ? this.getAttribute(match[2]) !== null : this.getAttribute(match[2]) === match[3]));
    }); }
  querySelectorAll(selector) { if (selector === ':scope > g') return this.children.filter(n => n.tag === 'g');
    const found = [], visit = node => node.children.forEach(child => {
      if (child.matches(selector)) found.push(child);
      visit(child);
    }); visit(this); return found; }
  getScreenCTM() { return this.ctm; }
  getBBox() { return { x: 0, y: 0, width: 10, height: 10 }; }
  contains(node) { return node === this || this.children.some(child => child.contains(node)); }
  focus() { if (!this.hidden && !this.inert) this.ownerDocument.activeElement = this; }
  addEventListener(type, fn) { this.listeners.set(type, [...(this.listeners.get(type) || []), fn]); }
  removeEventListener(type, fn) { this.listeners.set(type, (this.listeners.get(type) || []).filter(f => f !== fn)); }
  emit(type, extra = {}) { for (const fn of this.listeners.get(type) || []) fn({ preventDefault() {}, ...extra }); }
}
function setup(t, reducedMotion = false) {
  const observers = new Set();
  const doc = { activeElement: null, failMount: false, createElement: tag => new Node(tag, doc),
    mutate(record) { for (const observer of observers) {
      if (!observer.target.contains(record.target) || (!observer.options.subtree && observer.target !== record.target)) continue;
      if (record.type === 'attributes' && (!observer.options.attributes || !observer.options.attributeFilter.includes(record.attributeName))) continue;
      if (record.type === 'childList' && !observer.options.childList) continue;
      observer.records.push(record);
      queueMicrotask(() => { const records = observer.takeRecords(); if (records.length) observer.callback(records); });
    } },
    createElementNS: (_, tag) => { if (doc.failMount && tag === 'path') throw new Error('mount failure'); return new Node(tag, doc); } };
  const host = new Node('host', doc); doc.querySelector = () => host;
  const motion = new Node('media', doc); motion.matches = reducedMotion;
  const win = new Node('window', doc); win.matchMedia = () => motion;
  win.getComputedStyle = node => ({ ...node.style, ...node.computedStyle });
  const events = []; win.dispatchEvent = event => events.push(event);
  const frames = new Map(); let frame = 0;
  const restore = [];
  for (const [key, value] of Object.entries({ document: doc, window: win,
    MutationObserver: class {
      constructor(callback) { this.callback = callback; this.records = []; }
      observe(target, options) { this.target = target; this.options = options; observers.add(this); }
      takeRecords() { return this.records.splice(0); }
      disconnect() { observers.delete(this); this.records.length = 0; }
    },
    requestAnimationFrame: fn => { frames.set(++frame, fn); return frame; }, cancelAnimationFrame: id => frames.delete(id),
    CustomEvent: class { constructor(type, options) { Object.assign(this, { type, ...options }); } } })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    restore.push(() => { if (old) Object.defineProperty(globalThis, key, old); else delete globalThis[key]; });
  }
  const tweens = [], gsap = { killTweensOf() {}, to(target, options) {
    const prop = ['value', 'lift', 'progress'].find(k => k in options);
    const tween = { options, killed: false, kill() { this.killed = true; },
      step(value) { target[prop] = value; options.onUpdate?.(); },
      finish() { this.step(options[prop]); options.onComplete?.(); } };
    tweens.push(tween); return tween;
  } };
  const refs = { svg: new Node('svg', doc), basePath: new Node('path', doc), solid: { state: { scale: 1, lift: 0, bob: 0 }, render() {} } };
  refs.svg.setAttribute('viewBox', '0 0 1000 1600');
  const extrusion = { progress: 0, floating: false, stops: 0, update(p) { this.progress = p; },
    stopFloat() { this.stops++; this.floating = false; }, startFloat() { this.floating = true; } };
  const d = 'M 0 0 L 10 0 L 10 10 L 0 10 Z';
  const controller = createDetailController({ gsap, refs, extrusion, data: { silhouette: { d }, districts: [{ id: 'a', name: 'A', d }],
    projection: { type: 'Mercator', scale: 5550.055092029749, offsetX: -9769.083729524647,
      maxMercatorY: 0.42011824705198403, pad: 40 } } });
  t.after(() => { controller.dispose(); restore.forEach(fn => fn()); });
  const panel = host.children.find(n => n.tag === 'section'), svg = panel?.querySelector('svg'), chapter = panel?.querySelector('#bac-lieu-chapter');
  if (chapter) chapter.append(new Node('a', doc));
  return { controller, doc, host, motion, win, events, frames, tweens, gsap, refs, extrusion, panel, svg, chapter,
    toggle(value) { motion.matches = value; motion.emit('change'); },
     flush() { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); },
     district() { return svg.children.find(n => n.getAttribute('id') === 'bl-districts-base').children[0]; } };
}
test('detail panel uses English UI and exposes its map as a focus target', t => {
  const h = setup(t);
  assert.equal(h.panel.getAttribute('aria-label'), 'Bạc Liêu — historical districts');
  assert.match(h.panel.markup, /aria-label="Historical districts of Bạc Liêu before 2025"/);
  assert.match(h.panel.markup, /tabindex="-1"/);
  assert.match(h.panel.markup, /HISTORIC DISTRICTS/);
  assert.match(h.panel.markup, /Seven districts, one coastal region\./);
  assert.match(h.panel.markup, /Scroll back to the Vietnam overview\./);
  assert.match(h.panel.markup, /The House of the Prince of Bạc Liêu/);
  assert.match(h.panel.markup, /By the Bạc Liêu River, the house was built between 1917 and 1919/);
  assert.match(h.panel.markup, /Source: Vietnam National Authority of Tourism/);
  assert.match(h.panel.markup, /https:\/\/vietnamtourism\.gov\.vn\/post\/34786/);
  assert.match(h.panel.markup, /query_place_id=ChIJs8K_M5EJoTERpMpZTcdUR78/);
  assert.match(h.panel.markup, /Administrative boundaries: 2020/);
  assert.equal(h.panel.querySelector('#house-illustration'), undefined, 'the article must not duplicate the map-anchored house');
  assert.doesNotMatch(h.panel.markup, /BẢN ĐỒ|Bảy vùng|Cuộn ngược|Các đơn vị|Ranh giới hành chính/);
});
test('chapter is nested in the existing local panel and starts hidden from assistive technology', t => {
  const h = setup(t);
  assert.ok(h.chapter); assert.equal(h.panel.contains(h.chapter), true);
  assert.equal(h.panel.querySelector('#house-illustration'), undefined);
  assert.equal(h.chapter.hidden, true); assert.equal(h.chapter.inert, true);
  assert.equal(h.chapter.getAttribute('aria-hidden'), 'true');
  assert.equal(h.panel.hidden, true); assert.equal(h.svg.getAttribute('tabindex'), '-1');
});
function recovered(h) {
  assert.equal(h.controller.diagnostics().phase, 'PHASE_1_OVERVIEW'); assert.equal(h.controller.isActive(), false);
  assert.equal(h.panel.hidden, true); assert.equal(h.panel.inert, true);
  assert.equal(h.refs.svg.style.opacity, ''); assert.equal(h.refs.svg.getAttribute('aria-hidden'), null);
  assert.equal(h.host.classList.contains('has-detail'), false);
}
test('preload builds reusable district geometry without entering detail or changing focus', t => {
  const h = setup(t);
  assert.equal(typeof h.controller.preload, 'function');
  assert.equal(h.controller.preload(), true);
  const district = h.district(); assert.ok(district);
  assert.equal(h.controller.isActive(), false); assert.equal(h.panel.hidden, true); assert.equal(h.panel.inert, true);
  assert.equal(h.controller.diagnostics().progress, 0); assert.equal(h.events.length, 0); assert.equal(h.doc.activeElement, null);
  h.controller.update(.88); assert.equal(h.district(), district, 'entry reuses the prepared SVG nodes');
});
test('failed district preload leaves a hidden, retryable controller', t => {
  const h = setup(t); h.doc.failMount = true;
  assert.equal(typeof h.controller.preload, 'function');
  assert.equal(h.controller.preload(), false); assert.equal(h.panel.hidden, true); assert.equal(h.svg.children.length, 0);
  h.doc.failMount = false; h.controller.update(.99);
  assert.equal(h.panel.inert, false); assert.ok(h.district());
});
const near = (actual, expected) => assert.ok(Math.abs(Number(actual) - expected) < 1e-9, `${actual} ≈ ${expected}`);
const transform = h => { const value = h.svg.children[0].getAttribute('transform'); assert.doesNotMatch(value, /NaN|Infinity/); return value; };
test('final fit uses available mobile viewport instead of the letterboxed SVG viewBox', t => {
  const h = setup(t); h.svg.clientWidth = 360; h.svg.clientHeight = 680;
  h.svg.ctm = { a: 0.36, b: 0, c: 0, d: 0.36, e: 0, f: 0 }; h.controller.update(1);
  const [a, b, c, d, e, f] = transform(h).slice(7, -1).trim().split(/[\s,]+/).map(Number);
  near(a, 90); near(d, 90); near(b, 0); near(c, 0); near(e + a * 5, 500); near(f + d * 5, 400);
  near(a * 10 * Math.hypot(h.svg.ctm.a, h.svg.ctm.b), 324);
});
test('chapter progress registers a zoom-13 city camera at the House POI and reverses to the regional fit', t => {
  const h = setup(t);
  h.svg.clientWidth = 600; h.svg.clientHeight = 640;
  h.controller.update(1, 0);
  const regional = transform(h).slice(7, -1).trim().split(/[\s,]+/).map(Number);
  h.controller.update(1, 1);
  const focused = transform(h).slice(7, -1).trim().split(/[\s,]+/).map(Number);
  const [scale, b, c, , x, y] = focused;
  const poi = { x: 472.02590402607711, y: 1468.3984329238972 };
  near(Math.log2(2 * Math.PI * 5550.055092029749 * scale / 512), 13);
  near(b, 0); near(c, 0);
  near(scale * poi.x + x, 500);
  near(scale * poi.y + y, 400);
  assert.match(h.svg.querySelector('#bl-landmark-pins').children[0].getAttribute('aria-label'), /House of the Prince of Bạc Liêu/);
  h.controller.update(1, 0);
  assert.deepEqual(transform(h).slice(7, -1).trim().split(/[\s,]+/).map(Number), regional);
});
test('chapter retains screen registration across layout change and uses reversible logarithmic scale', t => {
  const h = setup(t), poi = [472.02590402607711, 1468.3984329238972];
  const screen = () => {
    const [a, , , , e, f] = transform(h).slice(7, -1).trim().split(/[\s,]+/).map(Number), c = h.svg.ctm;
    return { scale: a * c.a, x: (a * poi[0] + e) * c.a + c.e, y: (a * poi[1] + f) * c.d + c.f };
  };
  h.svg.clientWidth = 1296; h.svg.clientHeight = 761;
  h.svg.ctm = { a: .9, b: 0, c: 0, d: .9, e: 72, f: 104 };
  h.controller.update(1, 0); const original = screen();
  h.refs.streetMap = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 980, height: 900 }) };
  h.svg.ctm = { a: .98, b: 0, c: 0, d: .98, e: 0, f: 58 };
  h.controller.update(1, Number.EPSILON);
  for (const key of ['scale', 'x', 'y']) near(screen()[key], original[key]);
  h.controller.update(1, .5); const middle = screen();
  h.controller.update(1, 1); const city = screen(), camera = h.controller.diagnostics().chapterCamera;
  near(city.x, 490); near(city.y, 450); near(camera.zoom, 13);
  near(camera.lng, 105.7237); near(camera.lat, 9.28409); near(camera.pitch, 0);
  near(middle.scale, Math.sqrt(original.scale * city.scale));
  h.controller.update(1, .5); assert.deepEqual(screen(), middle);
  Object.assign(h.refs.streetMap, { clientWidth: 980, clientHeight: 900,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 980.4, height: 899.8 }) });
  h.controller.update(1, 1); near(screen().x, 490); near(screen().y, 450);
});
test('reduced motion keeps the district camera still until the non-zooming street handoff', t => {
  const h = setup(t, true), values = () => transform(h).match(/-?[\d.]+(?:e[-+]?\d+)?/g).map(Number);
  h.controller.update(1, 0); const regional = values();
  for (const p of [.5, 1]) { h.controller.update(1, p); values().forEach((value, i) => near(value, regional[i])); }
  assert.equal(h.controller.diagnostics().activeTweenCount, 0);
});
test('scroll crossfades registered silhouettes, then fits and unlocks without buttons or time tweens', t => {
  const h = setup(t); h.controller.update(0.86); recovered(h);
  assert.equal(h.host.children.length, 1); assert.doesNotMatch(h.panel.markup, /<button\b/);
  assert.deepEqual(Object.keys(h.controller).sort(), ['diagnostics', 'dispose', 'isActive', 'preload', 'update']);
  h.controller.update(0.88); near(h.panel.style.opacity, 0.5); near(h.refs.svg.style.opacity, 0.5);
  const registered = transform(h); assert.equal(h.panel.inert, true); near(h.controller.diagnostics().layoutProgress, 0);
  h.controller.update(0.90); assert.equal(transform(h), registered); near(h.panel.style.opacity, 1);
  h.controller.update(0.94); near(h.controller.diagnostics().layoutProgress, 0.5); assert.notEqual(transform(h), registered);
  h.controller.update(0.979); assert.equal(h.panel.inert, true);
  h.controller.update(0.98); assert.equal(h.panel.inert, false); assert.equal(h.controller.diagnostics().phase, 'P2_OVERVIEW_IDLE'); near(h.controller.diagnostics().layoutProgress, 1);
  h.controller.update(1); assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'true'); assert.equal(h.tweens.length, 0);
});
test('Phase 1 bobbing survives until entry, freezes without snapping once, and resumes on reverse', t => {
  const h = setup(t); h.extrusion.startFloat(); h.refs.solid.state.bob = 1.2;
  h.controller.update(0.82); recovered(h); assert.equal(h.extrusion.stops, 0); assert.equal(h.extrusion.floating, true);
  h.controller.update(0.87); assert.equal(h.controller.isActive(), true); assert.equal(h.extrusion.stops, 1); near(h.refs.solid.state.bob, 1.2);
  assert.equal(h.extrusion.floating, false); h.controller.update(0.88); h.controller.update(0.88);
  assert.equal(h.extrusion.stops, 1); near(h.refs.solid.state.bob, 1.2); assert.equal(h.doc.activeElement, null);
  h.controller.update(0.84); recovered(h); assert.equal(h.extrusion.floating, true); near(h.extrusion.progress, 0.84);
});
test('reverse retraces opacity and geometry deterministically and balances repeated lifecycle crossings', t => {
  const h = setup(t), snapshots = new Map();
  for (const p of [0.87, 0.88, 0.90, 0.94, 1]) { h.controller.update(p); snapshots.set(p, [transform(h), h.panel.style.opacity]); }
  for (const p of [0.94, 0.90, 0.88, 0.87]) { h.controller.update(p); assert.deepEqual([transform(h), h.panel.style.opacity], snapshots.get(p)); }
  h.controller.update(0.86); recovered(h); h.controller.update(0.7); h.controller.update(1); h.controller.update(0);
  assert.deepEqual(h.events.map(e => e.type), ['enter-bac-lieu-detail', 'exit-bac-lieu-detail', 'enter-bac-lieu-detail', 'exit-bac-lieu-detail']);
});
test('invalid progress leaves state, DOM and side effects unchanged in every scroll phase', t => {
  const h = setup(t);
  const snapshot = () => [h.controller.diagnostics(), { ...h.panel.style }, { ...h.refs.svg.style }, h.panel.hidden, h.panel.inert, h.events.length, h.tweens.length, { ...h.extrusion }];
  for (const p of [0, 0.82, 0.88, 1, 0.94, 0.86]) {
    h.controller.update(p); const before = snapshot();
    for (const invalid of [NaN, Infinity, -Infinity, -1, 1.1, '0.5', undefined, null]) {
      assert.throws(() => h.controller.update(invalid), RangeError); assert.deepEqual(snapshot(), before);
    }
  }
});
test('scroll never steals external focus; reverse restores source only when panel owned focus', t => {
  const h = setup(t), outside = new Node('input', h.doc); outside.focus();
  h.controller.update(1); assert.equal(h.doc.activeElement, outside); h.controller.update(0.84); assert.equal(h.doc.activeElement, outside);
  h.refs.svg.setAttribute('tabindex', '3'); h.controller.update(1); h.district().focus(); h.controller.update(0.84);
  assert.equal(h.doc.activeElement, h.refs.svg); assert.equal(h.refs.svg.getAttribute('tabindex'), '3');
});
test('real camera drives detail progress in both directions without a second animation loop', t => {
  const h = setup(t), selectionState = {};
  const camera = createCameraRig({ gsap: h.gsap, svg: h.refs.svg, stageEl: {}, provinceEls: [], mekongIds: new Set(), selectionState,
    bacLieuBox: { width: 10, height: 10, cx: 5, cy: 5 }, onJourney(p) {
      const [x, y, w] = h.refs.svg.getAttribute('viewBox').split(' ').map(Number);
      h.refs.basePath.ctm = { a: 1000 / w, b: 0, c: 0, d: 1000 / w, e: -x * 1000 / w, f: -y * 1000 / w }; h.controller.update(p);
    } });
  camera.panTween.step(0.88); const registered = transform(h); camera.panTween.step(1); assert.equal(h.panel.inert, false);
  camera.panTween.step(0.88); assert.equal(transform(h), registered); near(selectionState.journeyProgress, 0.88);
  camera.panTween.step(0.7); recovered(h); near(h.extrusion.progress, 0.7); assert.equal(camera.panTween.killed, false); assert.equal(h.tweens.length, 1);
});
test('motion changes rebuild renderer while retaining progress, registration, fit and scroll accessibility', t => {
  const h = setup(t, true); h.controller.update(0.94); const before = transform(h), old = h.district();
  h.toggle(false); assert.notEqual(h.district(), old); assert.equal(transform(h), before); near(h.controller.diagnostics().progress, 0.94);
  assert.equal(h.panel.inert, true); h.controller.update(1); h.toggle(true); h.district().emit('pointerenter');
  near(h.controller.diagnostics().lift, 2.5); assert.equal(h.tweens.length, 0); assert.equal(h.doc.activeElement, null);
  h.controller.update(0.86); h.toggle(false); recovered(h); assert.equal(h.events.length, 2);
});
test('resize coalesces and refreshes registration against current CTMs without changing progress', t => {
  const h = setup(t); h.controller.update(0.88); const before = transform(h); h.refs.basePath.ctm.e = 30;
  h.win.emit('resize'); h.win.emit('resize'); assert.equal(h.frames.size, 1); h.flush();
  assert.notEqual(transform(h), before); near(h.controller.diagnostics().progress, 0.88); near(h.controller.diagnostics().registrationMaxError, 0);
});
test('mount and CTM failures roll back cleanly and allow retry', t => {
  const h = setup(t); t.mock.method(console, 'error', () => {});
  for (const failure of ['mount', 'ctm']) {
    if (failure === 'mount') h.doc.failMount = true; else h.svg.ctm = null;
    assert.equal(h.controller.update(1), false); recovered(h); assert.equal(h.svg.children.length, 0);
    h.doc.failMount = false; h.svg.ctm = identity(); h.controller.update(1); assert.equal(h.panel.inert, false);
    h.controller.update(0.86); h.events.length = 0;
  }
});
test('a failed first entry never emits an unmatched exit event', t => {
  const h = setup(t); t.mock.method(console, 'error', () => {}); h.doc.failMount = true;
  h.controller.update(1); recovered(h); assert.deepEqual(h.events, []);
});
test('resize and motion rebuild failures invalidate stale callbacks and allow fresh entry', t => {
  const h = setup(t); t.mock.method(console, 'error', () => {}); h.controller.update(0.88); h.win.emit('resize');
  const stale = [...h.frames.values()][0]; h.svg.ctm = null; h.flush(); recovered(h);
  h.svg.ctm = identity(); h.controller.update(0.88); const before = transform(h); h.refs.basePath.ctm.e = 30; stale(); assert.equal(transform(h), before);
  h.doc.failMount = true; h.toggle(true); recovered(h); h.doc.failMount = false; h.controller.update(1); assert.equal(h.panel.inert, false);
});
test('dispose is idempotent, removes listeners and makes stale renderer, resize and motion callbacks inert', t => {
  const h = setup(t); h.controller.update(1); h.district().emit('pointerenter'); const tween = h.tweens.at(-1), district = h.district();
  h.win.emit('resize'); const stale = [...h.frames.values()][0], motion = h.motion.listeners.get('change')[0];
  h.controller.dispose(); const before = h.controller.diagnostics(); h.controller.dispose(); tween.finish(); stale(); motion(); district.emit('click');
  assert.deepEqual(h.controller.diagnostics(), before); assert.equal(tween.killed, true); assert.equal(h.host.children.length, 0);
  assert.equal(h.frames.size, 0); assert.equal(h.win.listeners.get('resize').length, 0); assert.equal(h.motion.listeners.get('change').length, 0);
  assert.equal(h.controller.update(NaN), false); assert.equal(h.doc.activeElement, null); recovered(h);
});
test('disposal restores source focus only from detail and synchronous enter disposal leaves no orphan work', t => {
  const h = setup(t); h.controller.update(1); h.district().focus(); h.controller.dispose(); assert.equal(h.doc.activeElement, h.refs.svg);
  assert.equal(h.refs.svg.getAttribute('tabindex'), '-1'); assert.equal(h.events.length, 2);
  const k = setup(t); k.win.dispatchEvent = () => k.controller.dispose(); k.controller.update(1);
  assert.equal(k.controller.isActive(), false); assert.equal(k.host.children.length, 0); assert.equal(k.tweens.length, 0);
});
test('dispose cannot reenter through its synchronous exit listener', t => {
  const h = setup(t); h.controller.update(1); h.district().focus(); let exits = 0;
  h.win.dispatchEvent = event => { if (event.type === 'exit-bac-lieu-detail') { exits++; assert.equal(h.controller.update(1), false); } };
  h.controller.dispose(); recovered(h); assert.equal(exits, 1); assert.equal(h.host.children.length, 0);
  assert.equal(h.doc.activeElement, h.refs.svg); assert.equal(h.controller.update(1), false);
});
test('reverse moves district focus to host before making detail inert, preserving external focus', t => {
  const h = setup(t); h.controller.update(1); h.district().focus(); let inert = h.panel.inert, checked = false;
  Object.defineProperty(h.panel, 'inert', { configurable: true, get: () => inert, set(value) {
    if (value && !inert) { checked = true; assert.ok(h.doc.activeElement === h.host, 'focus must leave district before inert'); }
    inert = value;
  } });
  h.controller.update(0.97); assert.equal(checked, true); assert.ok(h.doc.activeElement === h.host);
  assert.equal(h.panel.inert, true); assert.equal(h.host.getAttribute('tabindex'), '-1');
  assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'true');
  h.controller.update(1); const outside = new Node('input', h.doc); outside.focus();
  Object.defineProperty(h.panel, 'inert', { configurable: true, writable: true, value: false });
  h.controller.update(0.97); assert.ok(h.doc.activeElement === outside, 'external focus must remain untouched');
});

for (const action of ['jump', 'dispose']) test(`${action} transfers district focus before hiding or making detail inert`, t => {
  const h = setup(t); h.controller.update(1); h.district().focus();
  let hidden = false, inert = false;
  for (const key of ['hidden', 'inert']) Object.defineProperty(h.panel, key, {
    configurable: true, get: () => key === 'hidden' ? hidden : inert,
    set(value) {
      if (value) assert.equal(h.doc.activeElement, h.refs.svg, 'source must own focus before panel is hidden/inert');
      if (key === 'hidden') hidden = value; else inert = value;
    }
  });
  if (action === 'jump') h.controller.update(0.84); else h.controller.dispose();
  assert.equal(h.doc.activeElement, h.refs.svg);
});

test('re-entry moves controller-owned source focus to the host before hiding the source', t => {
  const h = setup(t); h.controller.update(1); h.district().focus(); h.controller.update(0.84);
  assert.equal(h.doc.activeElement, h.refs.svg);
  let hiddenSourceHadFocus = false;
  const setAttribute = h.refs.svg.setAttribute.bind(h.refs.svg);
  h.refs.svg.setAttribute = (name, value) => {
    if (name === 'aria-hidden' && value === 'true' && h.doc.activeElement === h.refs.svg) hiddenSourceHadFocus = true;
    setAttribute(name, value);
  };
  h.controller.update(1);
  assert.equal(hiddenSourceHadFocus, false);
  assert.equal(h.doc.activeElement, h.host);
  assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'true');
  h.controller.dispose();
  assert.equal(h.refs.svg.getAttribute('tabindex'), null, 'controller-created source tabindex is removed when source is not focused');
});

test('reduced-motion rebuild restores an owned district focus but never steals external focus', t => {
  const h = setup(t, true); h.controller.update(1); const oldDistrict = h.district(); oldDistrict.focus();
  h.toggle(false);
  const rebuiltDistrict = h.district();
  assert.notEqual(rebuiltDistrict, oldDistrict);
  assert.equal(rebuiltDistrict.getAttribute('data-district-id'), oldDistrict.getAttribute('data-district-id'));
  assert.equal(h.doc.activeElement, rebuiltDistrict);

  const k = setup(t, true); k.controller.update(1); const outside = new Node('input', k.doc); outside.focus();
  k.toggle(false);
  assert.equal(k.doc.activeElement, outside);
});

function overviewChildren(h) {
  const group = new Node('g', h.doc); h.refs.svg.append(group);
  const paths = Array.from({ length: 35 }, (_, i) => {
    const path = new Node('path', h.doc), tabindex = i === 7 ? '0' : '-1';
    path.setAttribute('tabindex', tabindex); path.setAttribute('data-province-tabindex', tabindex);
    group.append(path); return path;
  });
  const link = new Node('a', h.doc), button = new Node('button', h.doc);
  link.setAttribute('href', '#source'); group.append(link, button);
  return { paths, link, button };
}

test('opacity-zero overview removes the root and dynamically mounted descendants from Tab', t => {
  const h = setup(t), { paths, link, button } = overviewChildren(h);
  h.refs.svg.setAttribute('tabindex', '4'); h.refs.svg.setAttribute('aria-hidden', 'false');
  h.controller.update(.88);
  assert.equal(h.refs.svg.getAttribute('tabindex'), '4'); assert.equal(paths[7].getAttribute('tabindex'), '0');
  h.controller.update(.90);
  near(h.refs.svg.style.opacity, 0); assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'true');
  assert.equal(h.refs.svg.getAttribute('tabindex'), '-1');
  for (const node of [...paths, link, button]) assert.equal(node.getAttribute('tabindex'), '-1');
});

for (const tabindex of [null, '-1', '3']) for (const action of ['reverse-fade', 'finishOut', 'dispose']) {
  test(`${action} restores original root tabindex ${tabindex} and one roving entry`, t => {
    const h = setup(t), { paths, link, button } = overviewChildren(h);
    if (tabindex !== null) h.refs.svg.setAttribute('tabindex', tabindex);
    h.refs.svg.setAttribute('aria-hidden', 'false'); h.refs.svg.setAttribute('aria-label', 'Original overview');
    h.controller.update(1);
    if (action === 'dispose') h.controller.dispose(); else h.controller.update(action === 'finishOut' ? .84 : .88);
    assert.equal(h.refs.svg.getAttribute('tabindex'), tabindex);
    assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'false');
    assert.equal(h.refs.svg.getAttribute('aria-label'), 'Original overview');
    assert.deepEqual(paths.map(path => path.getAttribute('tabindex')), Array.from({ length: 35 }, (_, i) => i === 7 ? '0' : '-1'));
    assert.equal(link.getAttribute('tabindex'), null); assert.equal(button.getAttribute('tabindex'), null);
  });
}

test('hidden updates snapshot once and preserve desired tabindex and unrelated ARIA changes', async t => {
  const h = setup(t), { paths, link } = overviewChildren(h);
  h.refs.svg.setAttribute('tabindex', '0'); h.refs.svg.setAttribute('aria-hidden', 'false');
  const query = h.refs.svg.querySelectorAll.bind(h.refs.svg); let queries = 0;
  h.refs.svg.querySelectorAll = selector => { queries++; return query(selector); };
  h.controller.update(1);
  link.setAttribute('tabindex', '7'); h.refs.svg.setAttribute('aria-hidden', 'false');
  h.refs.svg.setAttribute('aria-label', 'Updated elsewhere');
  for (const p of [.94, .98, 1]) h.controller.update(p);
  await Promise.resolve();
  assert.equal(queries, 1, 'descendants are queried on visibility transitions, not every frame');
  assert.equal(link.getAttribute('tabindex'), '-1'); assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'false');
  h.controller.update(.88);
  assert.equal(h.refs.svg.getAttribute('tabindex'), '0'); assert.equal(link.getAttribute('tabindex'), '7');
  assert.equal(h.refs.svg.getAttribute('aria-label'), 'Updated elsewhere');
  assert.equal(paths.filter(path => path.getAttribute('tabindex') === '0').length, 1);
});

test('reverse restores the current roving entry and does not resurrect an unbound entry', t => {
  const h = setup(t), { paths } = overviewChildren(h);
  h.controller.update(1);
  paths[7].setAttribute('data-province-tabindex', '-1'); paths[12].setAttribute('data-province-tabindex', '0');
  h.controller.update(.88);
  assert.equal(paths[7].getAttribute('tabindex'), '-1'); assert.equal(paths[12].getAttribute('tabindex'), '0');
  assert.equal(paths.filter(path => path.getAttribute('tabindex') === '0').length, 1);
  h.controller.update(1);
  for (const [i, path] of paths.entries()) {
    path.removeAttribute('data-province-tabindex');
    if (i !== 12) path.removeAttribute('tabindex');
  }
  h.controller.update(.88);
  assert.equal(paths.filter(path => path.getAttribute('tabindex') === '0').length, 0, 'unbind must not revive stale roving focus');
  assert.equal(paths[7].getAttribute('tabindex'), null, 'an externally removed attribute stays removed');
});

test('a focused source child transfers to a visible host and returns only while focus is owned', t => {
  const h = setup(t), { paths } = overviewChildren(h), source = paths[7]; source.focus();
  const setAttribute = h.refs.svg.setAttribute.bind(h.refs.svg);
  h.refs.svg.setAttribute = (name, value) => {
    if (name === 'aria-hidden' && value === 'true') {
      assert.equal(h.doc.activeElement, h.host); assert.equal(h.host.hidden, false); assert.equal(h.host.inert, false);
    }
    setAttribute(name, value);
  };
  h.controller.update(.88); assert.equal(h.doc.activeElement, source);
  h.controller.update(1); assert.equal(h.doc.activeElement, h.host);
  h.controller.update(.88); assert.equal(h.doc.activeElement, source);
  assert.equal(source.getAttribute('tabindex'), '0');
  h.controller.update(1); const outside = new Node('input', h.doc); outside.focus();
  h.controller.update(.84); assert.equal(h.doc.activeElement, outside);
});

for (const failure of ['first-mount', 'resize', 'motion']) test(`${failure} rollback releases overview attributes`, t => {
  const h = setup(t), { paths, link } = overviewChildren(h); t.mock.method(console, 'error', () => {});
  h.refs.svg.setAttribute('tabindex', '5'); h.refs.svg.setAttribute('aria-hidden', 'false');
  if (failure === 'first-mount') { h.doc.failMount = true; assert.equal(h.controller.update(1), false); }
  else {
    h.controller.update(1);
    if (failure === 'resize') { h.svg.ctm = null; h.win.emit('resize'); h.flush(); }
    else { h.doc.failMount = true; h.toggle(true); }
  }
  assert.equal(h.controller.isActive(), false); assert.equal(h.panel.hidden, true);
  assert.equal(h.refs.svg.getAttribute('tabindex'), '5'); assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'false');
  assert.equal(paths[7].getAttribute('tabindex'), '0'); assert.equal(link.getAttribute('tabindex'), null);
});

test('a roving controller bound while hidden supplies the current entry on reverse', t => {
  const h = setup(t), { paths } = overviewChildren(h);
  paths.forEach(path => path.removeAttribute('data-province-tabindex'));
  h.controller.update(1);
  paths.forEach((path, i) => path.setAttribute('data-province-tabindex', i === 12 ? '0' : '-1'));
  h.controller.update(.88);
  assert.equal(paths[7].getAttribute('tabindex'), '-1'); assert.equal(paths[12].getAttribute('tabindex'), '0');
});

test('reverse never transfers district focus into an overview with preexisting aria-hidden true', t => {
  const h = setup(t); h.refs.svg.setAttribute('aria-hidden', 'true');
  h.controller.update(1); h.district().focus(); h.controller.update(.84);
  assert.equal(h.refs.svg.getAttribute('aria-hidden'), 'true');
  assert.ok(h.doc.activeElement === h.host, 'focus must transfer to the visible host');
});

for (const failure of ['resize', 'motion']) test(`${failure} rollback restores focus after removing a focused district`, t => {
  const h = setup(t); t.mock.method(console, 'error', () => {});
  h.controller.update(1); h.district().focus();
  if (failure === 'resize') { h.svg.ctm = null; h.win.emit('resize'); h.flush(); }
  else { h.doc.failMount = true; h.toggle(true); }
  assert.ok(h.doc.activeElement === h.refs.svg, 'rollback must retain focus ownership across renderer removal');
  assert.equal(h.refs.svg.getAttribute('aria-hidden'), null); assert.equal(h.panel.hidden, true);
});

test('hidden lifetime suppresses late links and changed tabindex while restoring current intent', async t => {
  const h = setup(t), { paths, link } = overviewChildren(h); h.controller.update(1);
  const group = new Node('g', h.doc), late = new Node('a', h.doc), pending = new Node('a', h.doc);
  late.setAttribute('href', '#late'); group.append(late); h.refs.svg.append(group, pending);
  pending.setAttribute('href', '#pending'); link.setAttribute('tabindex', '7'); h.refs.svg.setAttribute('tabindex', '2');
  paths[7].setAttribute('data-province-tabindex', '-1'); paths[12].setAttribute('data-province-tabindex', '0');
  await Promise.resolve();
  for (const node of [h.refs.svg, link, late, pending]) assert.equal(node.getAttribute('tabindex'), '-1');
  link.setAttribute('tabindex', '9'); await Promise.resolve();
  assert.equal(link.getAttribute('tabindex'), '-1', 'suppression remains active after its first mutation delivery');
  h.controller.update(.98); h.controller.update(.88);
  assert.equal(link.getAttribute('tabindex'), '9'); assert.equal(h.refs.svg.getAttribute('tabindex'), '2');
  assert.equal(late.getAttribute('tabindex'), null); assert.equal(pending.getAttribute('tabindex'), null);
  assert.equal(paths[12].getAttribute('tabindex'), '0'); assert.equal(paths[7].getAttribute('tabindex'), '-1');
});

for (const action of ['reverse', 'dispose', 'rollback']) test(`${action} drains pending hidden mutations and releases suppression`, async t => {
  const h = setup(t), { link } = overviewChildren(h); h.controller.update(1);
  link.setAttribute('tabindex', '8');
  if (action === 'reverse') h.controller.update(.88);
  else if (action === 'dispose') h.controller.dispose();
  else { h.svg.ctm = null; h.win.emit('resize'); h.flush(); }
  await Promise.resolve(); assert.equal(link.getAttribute('tabindex'), '8');
  link.setAttribute('tabindex', '9'); await Promise.resolve();
  assert.equal(link.getAttribute('tabindex'), '9', 'the completed hidden lifetime no longer observes mutations');
});

for (const scope of ['target', 'ancestor']) for (const hiding of ['opacity', 'display', 'visibility', 'hidden', 'inert', 'aria-hidden', 'computed-opacity']) {
  test(`reverse retains visible host when parked ${scope} has ${hiding}`, t => {
    const h = setup(t), { paths } = overviewChildren(h), source = paths[7]; source.focus(); h.controller.update(1);
    assert.ok(h.doc.activeElement === h.host);
    const target = scope === 'target' ? source : source.parentElement;
    if (hiding === 'hidden' || hiding === 'inert') target[hiding] = true;
    else if (hiding === 'aria-hidden') target.setAttribute('aria-hidden', 'true');
    else if (hiding === 'computed-opacity') target.computedStyle = { opacity: '0' };
    else target.style[hiding] = { opacity: '0', display: 'none', visibility: 'hidden' }[hiding];
    h.controller.update(.88);
    assert.ok(h.doc.activeElement === h.host, 'never return focus to an invisible destination or subtree');
    const outside = new Node('input', h.doc); outside.focus(); h.controller.update(1); h.controller.update(.84);
    assert.ok(h.doc.activeElement === outside, 'external focus remains untouched');
  });
}
