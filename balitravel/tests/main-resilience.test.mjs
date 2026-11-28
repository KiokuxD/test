import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const url = text => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const illustration = url(await readFile(new URL('../src/house-illustration.js', import.meta.url), 'utf8'));
const model = url('export const createHouseModelLayer = () => ({ id: "house-model" });');
const { createStreetMapController } = await import(url((await readFile(new URL('../src/street-map.js', import.meta.url), 'utf8'))
  .replace('./house-illustration.js', illustration).replace('./house-model.js', model)));
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const near = (actual, expected) => assert.ok(Math.abs(Number(actual) - expected) < 1e-9, `${actual} != ${expected}`);

class Element {
  constructor(tag, doc) {
    Object.assign(this, { tagName: tag, ownerDocument: doc, children: [], attrs: {}, style: {}, dataset: {}, hidden: false, inert: false });
    const classes = new Set();
    this.classList = { contains: key => classes.has(key), toggle(key, force) { if (force) classes.add(key); else classes.delete(key); } };
  }
  setAttribute(key, value) { this.attrs[key] = String(value); }
  getAttribute(key) { return this.attrs[key] ?? null; }
  appendChild(node) { this.children.push(node); node.parentNode = this; return node; }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  querySelectorAll(selector) {
    const matches = node => selector.split(',').some(part => {
      const s = part.trim();
      return s[0] === '#' ? node.getAttribute('id') === s.slice(1) : s[0] === '.' ? node.className === s.slice(1) : node.tagName === s;
    });
    return this.children.flatMap(child => [...(matches(child) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  contains(node) { return this === node || this.children.some(child => child.contains(node)); }
  getBoundingClientRect() { return { left: 20, top: 20, width: 600, height: 800 }; }
  focus() {
    for (let node = this; node; node = node.parentNode) {
      if (node.hidden || node.inert || node.style.visibility === 'hidden') return;
    }
    this.ownerDocument.activeElement = this;
  }
}

async function setup({ reduced = false, media = true } = {}) {
  const domEvents = new Map(), tickers = new Set(), wheelListeners = new Set(), motionListeners = new Set();
  const motion = { matches: reduced, addEventListener(type, fn) { assert.equal(type, 'change'); motionListeners.add(fn); } };
  const doc = { readyState: 'loading', activeElement: null, createElement: tag => new Element(tag, doc),
    addEventListener: (type, fn) => domEvents.set(type, fn) };
  const elements = new Map(['vietnam-map', 'scroll-stage', 'base-map-layer', 'heading-intro', 'heading-question']
    .map(id => [id, new Element('div', doc)]));
  doc.getElementById = id => elements.get(id) || null;
  doc.querySelectorAll = () => [];
  let panel, latestJourney, cameraOptions, currentMap, updates = 0;
  const calls = { instances: [], scrollUpdates: 0, errors: [] };
  const ScrollTrigger = { update() { calls.scrollUpdates++; } };
  class Lenis {
    constructor(options) {
      this.options = options; this.events = new Map(); this.times = []; this.destroyed = false;
      this.wheel = event => event.preventDefault(); wheelListeners.add(this.wheel); calls.instances.push(this);
    }
    on(type, fn) { this.events.set(type, fn); }
    raf(time) { assert.equal(this.destroyed, false); this.times.push(time); }
    destroy() { this.destroyed = true; this.events.clear(); wheelListeners.delete(this.wheel); }
  }
  const gsap = { registerPlugin() {}, ticker: {
    add: fn => tickers.add(fn), remove: fn => tickers.delete(fn), lagSmoothing() {}
  } };
  const win = { gsap, Lenis, ScrollTrigger, addEventListener() {}, devicePixelRatio: 1,
    ...(media ? { matchMedia(query) { assert.equal(query, '(prefers-reduced-motion: reduce)'); return motion; } } : {}) };
  doc.defaultView = win;
  doc.querySelector = () => panel;
  const library = { Map: class {
    constructor(options) {
      this.handlers = new Map(); currentMap = this;
      const attribution = options.container.appendChild(doc.createElement('a'));
      attribution.className = 'map-attribution'; attribution.setAttribute('href', 'https://openfreemap.org/');
    }
    on(type, fn) { this.handlers.set(type, fn); }
    jumpTo() {} resize() {} stop() {} addLayer() {}
  }, Marker: class { setLngLat() { return this; } addTo() { return this; } } };
  const detailFactory = () => {
    panel = new Element('section', doc);
    for (const [tag, className, id] of [['svg', 'detail-svg'], ['article', 'detail-story', 'bac-lieu-chapter'],
      ['header', 'detail-toolbar'], ['p', 'detail-credit']]) {
      const el = panel.appendChild(new Element(tag, doc)); el.className = className;
      if (id) { el.setAttribute('id', id); el.hidden = el.inert = true; el.appendChild(new Element('a', doc)); }
    }
    let active = false;
    return { isActive: () => active, update(progress) { active = progress > .86; panel.hidden = !active; panel.inert = progress < .98; },
      diagnostics: () => ({ reducedMotion: motion.matches, chapterCamera: { lat: 9.28409, lng: 105.7237, zoom: 13, pitch: 0 } }) };
  };
  const dependencies = {
    './map-data.js': { mountVietnamMap: () => ({ provinces: [], allPaths: [], bacLieuPath: new Element('path', doc), archipelagos: [] }),
      MAP_VIEW: '0 0 1000 1600', MEKONG_PROVINCE_IDS: new Set() },
    './detail-data.js': { validateDetailData: data => data },
    './detail-controller.js': { createDetailController: detailFactory },
    './street-map.js': { createStreetMapController: options => createStreetMapController({ ...options, loadLibrary: () => Promise.resolve(library) }) },
    './effects.js': { measureProvince: () => ({ width: 10, height: 10, cx: 5, cy: 5 }),
      createHudBinder: () => ({ update() {} }), initMapDraw() {}, createHoverController: () => ({ bind() {} }),
      createHeadingCrossfade: () => ({ progress() {} }), mapJourneyProgress() {},
      createExtrusionRig: ({ refs }) => { refs.solid = { state: {} }; return { update() {}, stopFloat() {} }; },
      createCameraRig: options => { cameraOptions = options; return { update() { updates++; if (latestJourney) options.onJourney(...latestJourney); } }; } }
  };
  // Normalize imports only; execute the complete production bootstrap and its actual callback.
  const normalized = source.replace(/import\s+\{([\s\S]*?)\}\s+from\s+["']([^"']+)["'];/g,
    (_, names, path) => `const {${names}} = dependencies[${JSON.stringify(path.split('?')[0])}];`);
  runInNewContext(normalized, { window: win, document: doc, dependencies, ScrollTrigger,
    getComputedStyle: () => ({ display: 'block' }), console: { error: (...args) => calls.errors.push(args) },
    fetch: async () => ({ ok: true, json: async () => ({ silhouette: { d: 'M0 0L1 1Z' } }) }),
    requestAnimationFrame() { assert.fail('main must not introduce another animation driver'); } }, { filename: 'src/main.js' });
  await domEvents.get('DOMContentLoaded')();
  assert.deepEqual(calls.errors, []);
  const refs = win.Balitravel.refs;
  return { refs, doc, calls, tickers, motionListeners,
    move(p, chapterActive = true) { latestJourney = [1, { chapterProgress: p, chapterActive }]; cameraOptions.onJourney(...latestJourney); },
    async ready() { await flush(); currentMap.handlers.get('load')(); },
    async error() { await flush(); currentMap.handlers.get('error')({ error: new Error('style JSON blocked') }); },
    toggle(value) { motion.matches = value; motionListeners.forEach(fn => fn({ matches: value })); },
    nativeWheel() { let prevented = false; wheelListeners.forEach(fn => fn({ preventDefault() { prevented = true; } })); return !prevented; },
    updateCount: () => updates };
}

for (const state of ['loading', 'error']) test(`main keeps the real ${state} message and article/source visible at journey end`, async () => {
  const h = await setup(); h.move(1);
  if (state === 'error') await h.error();
  const status = h.refs.streetMap.children.find(node => node.getAttribute('role') === 'status');
  assert.equal(status.hidden, false);
  assert.match(status.textContent, state === 'error' ? /unavailable/i : /loading/i);
  assert.equal(h.refs.streetMap.hidden, false);
  near(h.refs.streetMap.style.opacity, 1);
  near(h.refs.chapter.style.opacity, 1);
  assert.equal(h.refs.chapter.style.visibility, 'visible');
  assert.equal(h.refs.chapter.hidden, false); assert.equal(h.refs.chapter.inert, false);
  assert.equal(h.refs.chapter.getAttribute('aria-hidden'), 'false');
  const sourceLink = h.refs.chapter.querySelector('a'); sourceLink.focus();
  assert.equal(h.doc.activeElement, sourceLink);
});

for (const state of ['loading', 'error', 'ready']) test(`main locks hidden/fading article links while ${state}`, async () => {
  const h = await setup(); h.move(.01);
  if (state === 'ready') await h.ready();
  if (state === 'error') await h.error();
  for (const p of [.01, .36, .44, .52, .55, .61, .699]) {
    h.move(p);
    assert.equal(h.refs.chapter.inert, true, `inert at ${p}`);
    assert.equal(h.refs.chapter.getAttribute('aria-hidden'), 'true');
    h.refs.chapter.querySelector('a').focus(); assert.equal(h.doc.activeElement, null);
    if (p <= .52) { near(h.refs.chapter.style.opacity, 0); assert.equal(h.refs.chapter.style.visibility, 'hidden'); }
    if (p === .61) near(h.refs.chapter.style.opacity, .5);
  }
  h.move(1); assert.equal(h.refs.chapter.inert, false);
});

test('ready main keeps the normal graphic crossfade and camera handoff samples unchanged', async () => {
  const h = await setup(); h.move(.01); await h.ready();
  for (const [p, graphic, text] of [[.36, 0, 0], [.4, .15625, 0], [.44, .5, 0], [.48, .84375, 0], [.52, 1, 0], [.61, 1, .5], [.7, 1, 1]]) {
    h.move(p); near(h.refs.streetMap.style.opacity, graphic); near(h.refs.detailSvg.style.opacity, 1 - graphic);
    near(h.refs.chapter.style.opacity, text);
    assert.equal(h.refs.detailSvg.style.visibility, graphic === 1 ? 'hidden' : 'visible');
  }
  h.move(0, false); assert.equal(h.refs.chapter.hidden, true); assert.equal(h.refs.chapter.inert, true);
  assert.equal(h.refs.streetMap.hidden, true); near(h.refs.detailSvg.style.opacity, 1);
});

test('late real map readiness redraws graphics without hiding or stealing focus from readable content', async () => {
  const h = await setup(); h.move(1); await h.error();
  const sourceLink = h.refs.chapter.querySelector('a'); sourceLink.focus();
  near(h.refs.chapter.style.opacity, 1);
  await h.ready();
  assert.equal(h.updateCount(), 1); assert.equal(h.doc.activeElement, sourceLink);
  near(h.refs.chapter.style.opacity, 1); near(h.refs.detailSvg.style.opacity, 0);
  assert.equal(h.refs.streetMap.children.find(node => node.getAttribute('role') === 'status').hidden, true);
});

test('reverse fading transfers owned article focus before its source links become inert', async () => {
  const h = await setup(); h.move(1); await h.ready();
  h.refs.chapter.querySelector('a').focus(); h.move(.61);
  assert.ok(h.doc.activeElement === h.refs.detailPanel, 'focus must leave the fading article'); assert.equal(h.refs.chapter.inert, true);
  const outside = new Element('button', h.doc); outside.focus(); h.move(.52);
  assert.equal(h.doc.activeElement, outside); assert.equal(h.refs.chapter.style.visibility, 'hidden');
});

test('reduced-motion ready graphics keep their existing discrete handoff', async () => {
  const h = await setup({ reduced: true }); h.move(.01); await h.ready();
  for (const [p, opacity] of [[.43, 0], [.44, 1], [1, 1], [.43, 0]]) {
    h.move(p); near(h.refs.streetMap.style.opacity, opacity); near(h.refs.detailSvg.style.opacity, 1 - opacity);
  }
});

test('initial reduced motion leaves native wheel usable without starting a Lenis ticker', async () => {
  const h = await setup({ reduced: true });
  assert.equal(h.calls.instances.length, 0); assert.equal(h.tickers.size, 0); assert.equal(h.nativeWheel(), true);
  h.move(1); near(h.refs.chapter.style.opacity, 1);
  h.toggle(false); assert.equal(h.calls.instances.length, 1); assert.equal(h.tickers.size, 1);
});

test('runtime reduced motion destroys Lenis and its ticker, then recreates one driver without accumulating listeners', async () => {
  const h = await setup(), first = h.calls.instances[0];
  assert.equal(h.tickers.size, 1); assert.equal(h.nativeWheel(), false);
  [...h.tickers][0](2); near(first.times[0], 2000);
  first.events.get('scroll')(); assert.equal(h.calls.scrollUpdates, 1);
  for (let i = 0; i < 3; i++) {
    const old = h.calls.instances.at(-1);
    h.toggle(true); assert.equal(old.destroyed, true); assert.equal(old.events.size, 0);
    assert.equal(h.tickers.size, 0); assert.equal(h.nativeWheel(), true);
    h.toggle(true); assert.equal(h.tickers.size, 0);
    h.toggle(false); assert.equal(h.tickers.size, 1);
    const count = h.calls.instances.length; h.toggle(false); assert.equal(h.calls.instances.length, count);
  }
  assert.equal(h.motionListeners.size, 1); assert.equal(h.calls.instances.length, 4);
});

test('missing matchMedia in a Node host preserves the existing normal Lenis integration', async () => {
  const h = await setup({ media: false });
  assert.equal(h.calls.instances.length, 1); assert.equal(h.tickers.size, 1);
  [...h.tickers][0](.25); near(h.calls.instances[0].times[0], 250);
});

for (const reduced of [false, true]) test(`street attribution cannot focus until its host finishes the handoff (reduced=${reduced})`, async () => {
  const h = await setup({ reduced }); h.move(.2); await h.ready();
  const host = h.refs.streetMap, attribution = host.querySelector('.map-attribution');
  assert.ok(attribution?.getAttribute('href'), 'the MapLibre boundary must include a real focusable attribution anchor');
  const samples = reduced ? [[.2, 0], [.43, 0], [.44, 1], [.52, 1]]
    : [[.2, 0], [.36, 0], [.4, .15625], [.44, .5], [.48, .84375], [.52, 1]];
  for (const [p, opacity] of samples) {
    h.doc.activeElement = null;
    h.move(p); h.move(p); // Each real street.update resets inert; main must reapply the presentation gate.
    near(host.style.opacity, opacity);
    attribution.focus();
    assert.ok(opacity === 1 ? h.doc.activeElement === attribution : h.doc.activeElement === null,
      `attribution focus must match host presentation at p=${p}`);
    assert.equal(host.inert, opacity !== 1, `street host inert at p=${p}`);
  }
});

for (const [reduced, p, opacity] of [[false, .48, .84375], [false, 0, 0], [true, .43, 0], [true, 0, 0]]) {
  test(`reverse transfers street focus before opacity/hidden/inert suppression (reduced=${reduced}, p=${p})`, async () => {
    const h = await setup({ reduced }); h.move(1); await h.ready();
    const host = h.refs.streetMap, attribution = host.querySelector('.map-attribution');
    attribution.focus(); assert.ok(h.doc.activeElement === attribution);
    const unsafe = [], hiddenDestinations = [];
    for (const target of [h.refs.detailPanel, h.refs.detailSvg]) {
      const focus = target.focus;
      target.focus = function (...args) {
        if (this.hidden || this.inert || this.style.visibility === 'hidden' || this.style.opacity === '0') hiddenDestinations.push(this.tagName);
        return focus.apply(this, args);
      };
    }
    // Record ordering at the DOM boundary; hidden/inert may clear activeElement in a browser.
    for (const property of ['hidden', 'inert']) {
      let value = host[property];
      Object.defineProperty(host, property, { get: () => value, set(next) {
        if (next && host.contains(h.doc.activeElement)) { unsafe.push(property); h.doc.activeElement = null; }
        value = next;
      } });
    }
    let alpha = host.style.opacity;
    Object.defineProperty(host.style, 'opacity', { get: () => alpha, set(next) {
      if (Number(next) < 1 && host.contains(h.doc.activeElement)) unsafe.push('opacity');
      alpha = next;
    } });
    h.move(p, p > 0);
    assert.deepEqual(unsafe, [], 'focus must leave before the first suppression write');
    assert.deepEqual(hiddenDestinations, [], 'reverse destinations must be visible when focus is called');
    assert.ok(h.doc.activeElement === (p > 0 ? h.refs.detailPanel : h.refs.detailSvg));
    assert.equal(host.inert, true); near(host.style.opacity, opacity);
    const outside = new Element('button', h.doc); outside.focus(); h.move(p, p > 0);
    assert.ok(h.doc.activeElement === outside, 'reverse must not steal external focus');
    h.move(1); attribution.focus();
    assert.ok(h.doc.activeElement === attribution, 'forward re-entry restores attribution interaction');
  });
}
