import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/street-map.js', import.meta.url), 'utf8');
const illustration = `data:text/javascript;base64,${Buffer.from(await readFile(new URL('../src/house-illustration.js', import.meta.url), 'utf8')).toString('base64')}`;
const model = `data:text/javascript;base64,${Buffer.from('export function createHouseModelLayer() { return { id: "house-model" }; }').toString('base64')}`;
const freshModule = () => import(`data:text/javascript;base64,${Buffer.from(source.replace('./house-illustration.js', illustration).replace('./house-model.js', model)).toString('base64')}#${Math.random()}`);
const { createStreetMapController } = await freshModule();

class Element {
  constructor(tag, ownerDocument) {
    Object.assign(this, { tagName: tag, ownerDocument, children: [], style: {}, attrs: {}, hidden: false, inert: false });
  }
  setAttribute(key, value) { this.attrs[key] = String(value); }
  getAttribute(key) { return this.attrs[key] ?? null; }
  appendChild(node) { this.children.push(node); node.parentNode = this; return node; }
  querySelector(tag) { return this.children.find(node => node.tagName === tag) || null; }
  remove() { this.parentNode.children = this.parentNode.children.filter(node => node !== this); }
}
function container() {
  const listeners = new Map();
  const view = { devicePixelRatio: 3, listeners,
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); }
  };
  const doc = { defaultView: view, createElement: tag => new Element(tag, doc) };
  doc.head = doc.createElement('head');
  return doc.createElement('div');
}
function maplibre() {
  const calls = { maps: [], instances: [], views: [], markers: [], layers: [], removed: 0, resized: 0, stopped: 0, markerRemoved: 0 };
  class Map {
    constructor(options) {
      assert.equal(options.container.children.length, 0, 'MapLibre requires an empty canvas host');
      this.handlers = new globalThis.Map();
      calls.maps.push(options); calls.instances.push(this);
    }
    on(name, callback) { this.handlers.set(name, callback); return this; }
    off(name, callback) { if (this.handlers.get(name) === callback) this.handlers.delete(name); return this; }
    emit(name, event) { this.handlers.get(name)?.(event); }
    jumpTo(options) { calls.views.push(options); return this; }
    resize() { calls.resized++; return this; }
    stop() { calls.stopped++; return this; }
    isStyleLoaded() { return this.styleReady !== false; }
    areTilesLoaded() { return this.tilesReady !== false; }
    addLayer(layer) { calls.layers.push(layer); return this; }
    remove() { calls.removed++; }
  }
  class Marker {
    constructor(options) { calls.markers.push({ options }); }
    setLngLat(position) { calls.markers.at(-1).position = position; return this; }
    addTo(map) { calls.markers.at(-1).map = map; return this; }
    remove() { calls.markerRemoved++; }
  }
  return { library: { Map, Marker }, calls, emit: (name, event) => calls.instances.at(-1)?.emit(name, event) };
}
function setup(options = {}) {
  const el = container(), fake = maplibre();
  let loads = 0;
  const controller = createStreetMapController({ container: el, loadLibrary: () => { loads++; return Promise.resolve(fake.library); }, createModelLayer: () => ({ id: 'house-model' }), ...options });
  return { ...fake, el, controller, loads: () => loads };
}
function close(actual, expected) { assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`); }
const status = el => el.children.find(node => node.getAttribute('role') === 'status');
const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };
async function activate(fixture, progress = 0.5) {
  fixture.controller.update(progress); await flush(); fixture.emit('load');
  return fixture.controller.whenReady();
}

test('loads only on first positive progress and reuses the same map after hiding', async () => {
  const fixture = setup();
  const { controller, el, calls, loads, emit } = fixture;
  controller.update(0);
  assert.equal(loads(), 0);
  assert.equal(el.hidden, true);
  assert.equal(el.inert, true);
  assert.equal(controller.diagnostics().initialized, false);
  controller.update(0.2);
  assert.equal(controller.diagnostics().status, 'loading');
  assert.equal(calls.maps.length, 0);
  let readySettled = false;
  const ready = controller.whenReady().then(value => { readySettled = true; return value; });
  await flush();
  assert.equal(readySettled, false, 'the library alone is not a loaded map');
  assert.equal(controller.diagnostics().loaded, false);
  emit('load');
  assert.equal(await ready, true);
  assert.equal(await controller.whenReady(), true);
  assert.equal(el.hidden, false);
  assert.equal(el.inert, false);
  const canvas = calls.maps[0].container;
  assert.equal(canvas.parentNode, el);
  assert.notEqual(canvas, el);
  assert.equal(status(el).parentNode, el);
  assert.equal(calls.resized, 1);
  controller.update(0);
  assert.equal(el.hidden, true);
  assert.equal(calls.removed, 0);
  assert.equal(calls.stopped, 1);
  controller.update(0);
  assert.equal(calls.stopped, 1);
  controller.update(0.3);
  assert.equal(loads(), 1);
  assert.equal(calls.maps.length, 1);
  assert.equal(calls.resized, 2);
});

test('preloads the actual map and first model frame at zero journey without revealing it', async () => {
  let model;
  const f = setup({ createModelLayer(options) { model = options; return { id: 'house-model' }; } });
  assert.equal(typeof f.controller.preload, 'function');
  let settled = false;
  const warm = f.controller.preload().then(value => { settled = true; return value; });
  await flush();
  assert.equal(f.calls.maps.length, 1); assert.equal(f.calls.maps[0].zoom, 13);
  assert.equal(f.calls.resized, 1); assert.equal(f.el.hidden, true); assert.equal(f.el.inert, true);
  assert.equal(f.controller.diagnostics().progress, 0);
  f.emit('load'); await flush();
  assert.equal(await f.controller.whenReady(), true);
  assert.equal(settled, false, 'map load alone must not claim a warmed 3D frame');
  assert.equal(model.isVisible(), true); model.onReady();
  assert.equal(await warm, true); assert.equal(model.isVisible(), false);
  f.controller.update(.5);
  assert.equal(f.calls.maps.length, 1); assert.equal(f.calls.layers.length, 1);
  close(f.calls.views.at(-1).zoom, 16.375);
});

for (const failure of ['library', 'map', 'model', 'addLayer', 'dispose', 'abort']) {
  test(`preload settles safely after ${failure} without unlocking the hidden map`, async () => {
    let model;
    const f = setup({ ...(failure === 'library' ? { loadLibrary: () => Promise.reject(new Error('offline')) } : {}),
      createModelLayer(options) { model = options; if (failure === 'addLayer') throw new Error('no GPU'); return { id: 'house-model' }; } });
    assert.equal(typeof f.controller.preload, 'function');
    const abort = new AbortController(), warm = f.controller.preload(abort.signal);
    await flush();
    if (failure === 'map') f.emit('error', { error: new Error('no tiles') });
    if (failure === 'model' || failure === 'addLayer') f.emit('load');
    if (failure === 'model') model.onError(new Error('bad GLB'));
    if (failure === 'dispose') f.controller.dispose();
    if (failure === 'abort') abort.abort();
    assert.equal(await warm, false); assert.equal(f.el.hidden, true); assert.equal(f.el.inert, true);
    assert.equal(f.controller.diagnostics().progress, 0);
  });
}

test('zooms straight into the house from its first frame and reverses without center drift', async () => {
  const fixture = setup();
  const { controller, calls } = fixture;
  await activate(fixture, Number.MIN_VALUE);
  assert.deepEqual(calls.maps[0].center, [105.72370, 9.28409]);
  assert.equal(calls.maps[0].zoom, 13);
  controller.update(0.5);
  assert.deepEqual(calls.views.at(-1).center, [105.72370, 9.28409]);
  close(calls.views.at(-1).zoom, 16.375);
  controller.update(1);
  assert.deepEqual(calls.views.at(-1), { center: [105.72370, 9.28409], zoom: 19.75, pitch: 48, bearing: 0 });
  const count = calls.views.length;
  controller.update(1); controller.update(1 - 1e-10);
  assert.equal(calls.views.length, count);
  controller.update(0.25);
  close(calls.views.at(-1).zoom, 14.0546875);
  controller.update(Number.MIN_VALUE);
  assert.deepEqual(calls.views.at(-1).center, [105.72370, 9.28409]);
  assert.equal(calls.views.at(-1).zoom, 13);
});

test('rejects invalid progress before triggering any load', () => {
  const { controller, loads } = setup();
  for (const value of [-1, 1.1, NaN, Infinity, '0.5', null, undefined]) {
    assert.throws(() => controller.update(value), RangeError);
  }
  assert.equal(loads(), 0);
});

test('uses the latest registered SVG camera before handoff, then the street camera without its own animation', async () => {
  let readyCalls = 0;
  const fixture = setup({ onReady: () => { readyCalls++; } });
  const first = { lat: 9.3, lng: 105.6, zoom: 10.2, pitch: 0 };
  const latest = { lat: 9.28409, lng: 105.7237, zoom: 13, pitch: 0 };
  fixture.controller.update(Number.EPSILON, first); await flush();
  close(fixture.calls.maps[0].zoom, first.zoom);
  fixture.controller.update(Number.EPSILON, latest); fixture.emit('load');
  assert.equal(readyCalls, 1);
  assert.deepEqual(fixture.calls.views.at(-1), { center: [latest.lng, latest.lat], zoom: 13, pitch: 0, bearing: 0 });
  fixture.controller.update(1);
  close(fixture.calls.views.at(-1).zoom, 19.75);
  fixture.controller.update(Number.EPSILON, latest);
  assert.deepEqual(fixture.controller.diagnostics().camera, latest);
});

test('allows fractional vector camera updates within a single integer zoom level', async () => {
  const fixture = setup();
  await activate(fixture);
  const count = fixture.calls.views.length;
  fixture.controller.update(0.51);
  assert.equal(fixture.calls.views.length, count + 1);
  close(fixture.calls.views.at(-1).zoom, 16.4762365);
});

test('uses only latest progress when pending load resolves, deferring hidden map initialization', async () => {
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  const { controller, calls, library, emit } = setup({ loadLibrary: () => pending });
  controller.update(0.1); controller.update(0.6); controller.update(1);
  resolve(library); await flush();
  assert.deepEqual(calls.maps[0].center, [105.72370, 9.28409]);
  assert.equal(calls.maps[0].zoom, 19.75, 'a late library starts at the latest scroll view, never a stale regional camera');
  assert.equal(calls.views.length, 0);
  controller.update(0.25); controller.update(1);
  assert.equal(calls.views.length, 0);
  emit('load');
  await controller.whenReady();
  assert.equal(calls.views.length, 1);
  assert.equal(calls.views[0].zoom, 19.75);
  let resolveHidden;
  const hidden = setup({ loadLibrary: () => new Promise(done => { resolveHidden = done; }) });
  hidden.controller.update(0.5); hidden.controller.update(0);
  resolveHidden(hidden.library);
  assert.equal(await hidden.controller.whenReady(), false);
  assert.equal(hidden.calls.maps.length, 0);
  hidden.controller.update(1);
  assert.equal(hidden.calls.maps.length, 1);
  hidden.emit('load');
  assert.equal(await hidden.controller.whenReady(), true);
  assert.equal(hidden.calls.views.at(-1).zoom, 19.75);
});

test('ignores a late load after dispose and removes initialized maps exactly once', async () => {
  let resolve;
  const { controller, calls, library, el } = setup({ loadLibrary: () => new Promise(done => { resolve = done; }) });
  controller.update(0.4); controller.dispose(); resolve(library);
  assert.equal(await controller.whenReady(), false);
  assert.equal(calls.maps.length, 0);
  assert.equal(el.hidden, true);
  controller.update(1);
  assert.equal(calls.maps.length, 0);
  const live = setup(); live.controller.update(1); await flush();
  const lateLoad = live.calls.instances[0].handlers.get('load');
  const ready = live.controller.whenReady();
  live.controller.dispose(); live.controller.dispose();
  assert.equal(await ready, false);
  lateLoad();
  assert.equal(live.calls.removed, 1);
  assert.equal(live.calls.markerRemoved, 1);
  assert.equal(live.calls.views.length, 0);
  assert.equal(live.calls.instances[0].handlers.size, 0);
  assert.equal(live.el.children.length, 0);
});

test('uses the local vector style, bounded pixel/cache settings and no interaction or camera animation', async () => {
  const fixture = setup({ styleUrl: 'assets/custom-streets.json' });
  await activate(fixture);
  const options = fixture.calls.maps[0];
  assert.equal(options.style, 'assets/custom-streets.json');
  assert.equal(options.interactive, false);
  assert.equal(options.attributionControl, true);
  assert.equal(options.pixelRatio, 1.5);
  assert.equal(options.maxTileCacheSize, 48);
  assert.equal(options.fadeDuration, 0);
  assert.equal(options.renderWorldCopies, false);
  assert.equal(options.pitch, 24); assert.equal(options.bearing, 0);
  assert.equal(options.trackResize, false);
  assert.deepEqual(options.canvasContextAttributes, { antialias: true });
});

test('anchors a simple accessible marker at the house map coordinate', async () => {
  const fixture = setup();
  fixture.el.ownerDocument.defaultView.devicePixelRatio = 1;
  await activate(fixture, 1);
  const { calls } = fixture;
  assert.equal(calls.maps[0].style, 'https://tiles.openfreemap.org/styles/liberty');
  assert.equal(calls.maps[0].pixelRatio, 1);
  assert.equal(calls.markers.length, 1);
  assert.deepEqual(calls.markers[0].position, [105.72370, 9.28409]);
  const marker = calls.markers[0].options.element;
  assert.equal(marker.className, 'street-map__marker');
  assert.equal(marker.getAttribute('role'), 'img');
  assert.match(marker.getAttribute('aria-label'), /House.*Bạc Liêu/);
  assert.equal(calls.markers[0].options.anchor, 'bottom');
  assert.equal(marker.querySelector('img'), null);
  assert.equal(calls.maps[0].container.getAttribute('aria-label'), 'Street map of Bạc Liêu');
});

test('default map preloads without a 3D house layer or house illustration', async () => {
  const fixture = setup({ createModelLayer: undefined });
  const warm = fixture.controller.preload();
  await flush();
  fixture.emit('load');
  assert.equal(await warm, true);
  assert.equal(fixture.calls.layers.length, 0);
  assert.equal(fixture.controller.diagnostics().model, null);
  fixture.controller.update(1);
  const marker = fixture.calls.markers[0].options.element;
  assert.equal(marker.hidden, false);
  assert.equal(marker.querySelector('img'), null);
  assert.doesNotMatch(source, /house-illustration/);
  assert.equal(await fixture.controller.preload(), true);
});

test('shows English fallback for rejected or invalid library without claiming readiness', async () => {
  for (const loadLibrary of [() => Promise.reject(new Error('offline')), () => ({}), () => { throw new Error('blocked'); }]) {
    const { controller, el } = setup({ loadLibrary });
    controller.update(1);
    assert.equal(await controller.whenReady(), false);
    assert.equal(controller.diagnostics().status, 'error');
    assert.equal(controller.diagnostics().initialized, false);
    assert.match(status(el).textContent, /Street map unavailable/i);
    assert.equal(status(el).hidden, false);
    assert.equal(el.hidden, false);
  }
});

test('provides a visible fallback when MapLibre cannot create a WebGL map', async () => {
  const fixture = setup({ loadLibrary: () => ({
    Map: class { constructor() { throw new Error('WebGL unavailable'); } }, Marker: class {}
  }) });
  fixture.controller.update(1);
  assert.equal(await fixture.controller.whenReady(), false);
  assert.equal(fixture.controller.diagnostics().initialized, false);
  assert.equal(fixture.controller.diagnostics().error, 'WebGL unavailable');
  assert.equal(status(fixture.el).hidden, false);
  assert.match(status(fixture.el).textContent, /Street map unavailable/);
  fixture.controller.dispose();
});

test('dispose settles readiness even when the library promise never resolves', async () => {
  const fixture = setup({ loadLibrary: () => new Promise(() => {}) });
  fixture.controller.update(0.5);
  const ready = fixture.controller.whenReady();
  fixture.controller.dispose();
  assert.equal(await ready, false);
  assert.equal(fixture.calls.maps.length, 0);
});

test('shows map/style error fallback persistently through scroll and clears listeners on dispose', async () => {
  const fixture = setup();
  const { controller, emit, el, calls } = fixture;
  await activate(fixture, 0.4);
  emit('error', { error: new Error('tile/style unavailable') });
  assert.match(status(el).textContent, /Street map.*unavailable/i);
  assert.equal(status(el).hidden, false);
  controller.update(0.5);
  assert.equal(controller.diagnostics().status, 'error');
  assert.equal(await controller.whenReady(), false);
  controller.dispose();
  assert.equal(calls.instances[0].handlers.size, 0);
  assert.doesNotThrow(() => emit('error'));
});

test('settles readiness false on initial style error and ignores load while hidden until reentry', async () => {
  const failed = setup(); failed.controller.update(0.4); await flush();
  failed.emit('error', { error: new Error('style JSON failed') });
  assert.equal(await failed.controller.whenReady(), false);
  const hidden = setup(); hidden.controller.update(0.4); await flush();
  hidden.controller.update(0); hidden.emit('load');
  assert.equal(hidden.calls.views.length, 0);
  hidden.controller.update(1);
  assert.equal(hidden.calls.views.at(-1).zoom, 19.75);
});

test('successful load clears an earlier resource error after readiness settled false', async () => {
  const { controller, emit, el } = setup();
  controller.update(0.4); await flush();
  emit('error', { error: new Error('glyph unavailable') });
  assert.equal(await controller.whenReady(), false);
  emit('idle');
  assert.equal(controller.diagnostics().status, 'error', 'idle cannot replace the initial load');
  emit('load');
  assert.equal(await controller.whenReady(), true);
  assert.equal(controller.diagnostics().error, null);
  assert.equal(status(el).hidden, true);
});

test('idle recovers a loaded map only after style and tiles genuinely recover', async () => {
  const fixture = setup(), { controller, emit, calls, el } = fixture;
  await activate(fixture);
  const map = calls.instances[0], tile = { state: 'errored' };
  emit('error', { error: new Error('tile unavailable'), tile });
  assert.equal(await controller.whenReady(), false);
  for (const [styleReady, tilesReady, tileState] of [
    [false, true, 'loaded'], [true, false, 'loaded'], [true, true, 'errored']
  ]) {
    Object.assign(map, { styleReady, tilesReady }); tile.state = tileState;
    emit('idle'); controller.update(0.6);
    assert.equal(controller.diagnostics().status, 'error');
    assert.equal(status(el).hidden, false);
    assert.equal(await controller.whenReady(), false);
  }
  tile.state = 'loaded'; emit('idle');
  assert.equal(await controller.whenReady(), true);
  assert.equal(controller.diagnostics().error, null);
  assert.equal(status(el).hidden, true);
  const lateIdle = map.handlers.get('idle');
  assert.equal(typeof lateIdle, 'function');
  controller.dispose();
  assert.equal(map.handlers.size, 0);
  lateIdle();
  assert.equal(controller.diagnostics().status, 'disposed');
});

test('resizes only on entry and visible native resize, removing its listener on dispose', async () => {
  const fixture = setup(); const view = fixture.el.ownerDocument.defaultView;
  await activate(fixture);
  assert.equal(view.listeners.size, 1);
  fixture.controller.update(0.51); fixture.controller.update(0.52);
  assert.equal(fixture.calls.resized, 1);
  view.listeners.get('resize')();
  assert.equal(fixture.calls.resized, 2);
  fixture.controller.update(0); view.listeners.get('resize')();
  assert.equal(fixture.calls.resized, 2);
  fixture.controller.dispose();
  assert.equal(view.listeners.size, 0);
});

test('default loader injects local CSS/script once and waits for both real load events', async t => {
  const oldDocument = globalThis.document, oldWindow = globalThis.window;
  t.after(() => { globalThis.document = oldDocument; globalThis.window = oldWindow; });
  const el = container(), { library, calls } = maplibre();
  globalThis.document = el.ownerDocument;
  globalThis.window = {};
  const { createStreetMapController: create } = await freshModule();
  const first = create({ container: el }), second = create({ container: container() });
  first.update(0.5); second.update(1);
  const assets = el.ownerDocument.head.children;
  assert.equal(assets.length, 2);
  const script = assets.find(node => node.tagName === 'script');
  const css = assets.find(node => node.tagName === 'link');
  assert.equal(script.src, 'vendor/maplibre/maplibre-gl.js');
  assert.equal(css.href, 'vendor/maplibre/maplibre-gl.css');
  globalThis.window.maplibregl = library;
  script.onload();
  await Promise.resolve();
  assert.equal(calls.maps.length, 0);
  css.onload();
  await flush();
  assert.equal(calls.maps.length, 2);
  calls.instances.forEach(map => map.emit('load'));
  assert.equal(await first.whenReady(), true);
  assert.equal(await second.whenReady(), true);
  assert.equal(calls.maps.length, 2);
});

test('loads one 3D layer after map readiness, keeping the image until a successful model frame', async () => {
  let callbacks;
  const fixture = setup({ createModelLayer(options) {
    callbacks = options;
    return { id: 'house-model', diagnostics: () => ({ status: 'ready', triangles: 24000 }) };
  } });
  fixture.controller.update(1); await flush();
  assert.equal(fixture.calls.layers.length, 0);
  fixture.emit('load');
  assert.equal(await fixture.controller.whenReady(), true);
  assert.equal(fixture.calls.layers.length, 1);
  const image = fixture.calls.markers[0].options.element;
  assert.equal(image.hidden, false);
  callbacks.onReady();
  assert.equal(image.hidden, true);
  assert.equal(fixture.controller.diagnostics().model.triangles, 24000);
  fixture.emit('load'); fixture.controller.update(0); fixture.controller.update(1);
  assert.equal(fixture.calls.layers.length, 1);
});

test('model failure restores the image without making a healthy street map unavailable', async () => {
  let callbacks;
  const fixture = setup({ createModelLayer(options) { callbacks = options; return { id: 'house-model' }; } });
  await activate(fixture, 1);
  callbacks.onReady(); callbacks.onError(new Error('model unavailable'));
  assert.equal(fixture.calls.markers[0].options.element.hidden, false);
  assert.equal(fixture.controller.diagnostics().status, 'ready');
  assert.equal(await fixture.controller.whenReady(), true);
  assert.equal(status(fixture.el).hidden, true);
});

test('restored WebGL replaces stale map buffers and uses the latest scroll camera', async () => {
  const fixture = setup();
  await activate(fixture, .5);
  fixture.controller.update(1);
  fixture.emit('webglcontextrestored'); await flush();
  assert.equal(fixture.calls.removed, 1);
  assert.equal(fixture.calls.maps.length, 2);
  assert.equal(fixture.calls.maps[1].zoom, 19.75);
  assert.equal(fixture.calls.layers.length, 1);
  fixture.emit('load');
  assert.equal(await fixture.controller.whenReady(), true);
  assert.equal(fixture.calls.layers.length, 2);
});

test('WebGL recreation is deferred while hidden and cancelled by disposal', async () => {
  const fixture = setup();
  await activate(fixture, 1);
  fixture.controller.update(0); fixture.emit('webglcontextrestored'); await flush();
  assert.equal(fixture.calls.maps.length, 1);
  assert.equal(fixture.controller.diagnostics().initialized, false);
  fixture.controller.update(1);
  assert.equal(fixture.calls.maps.length, 2);
  fixture.emit('webglcontextrestored'); fixture.controller.dispose(); await flush();
  assert.equal(fixture.calls.maps.length, 2);
});

test('WebGL recreation settles readiness for the interrupted initial map', async () => {
  const fixture = setup();
  fixture.controller.update(1); await flush();
  const interrupted = fixture.controller.whenReady();
  fixture.emit('webglcontextrestored'); await flush();
  assert.equal(await interrupted, false);
  fixture.emit('load');
  assert.equal(await fixture.controller.whenReady(), true);
});
