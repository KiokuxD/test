import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { gsap: nativeGsap } = createRequire(import.meta.url)('../vendor/gsap.min.js');
after(() => nativeGsap.ticker.sleep());
const url = text => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const geometry = url(await readFile(new URL('../src/svg-geometry.js', import.meta.url), 'utf8'));
const effects = await import(url((await readFile(new URL('../src/effects.js', import.meta.url), 'utf8'))
  .replace(/"\.\/svg-geometry\.js[^\"]*"/, JSON.stringify(geometry))));
const { PROVINCES, BAC_LIEU_PIECE } = await import(url(await readFile(new URL('../src/provinces.generated.js', import.meta.url), 'utf8')));

class Element {
  constructor(id = '') { this.id = id; this.attrs = new Map(); this.listeners = new Map();
    this.style = { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } }; }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  removeAttribute(k) { this.attrs.delete(k); }
  addEventListener(k, fn) { if (!this.listeners.has(k)) this.listeners.set(k, new Set()); this.listeners.get(k).add(fn); }
  removeEventListener(k, fn) { this.listeners.get(k)?.delete(fn); }
  emit(type, more = {}) { const e = { type, currentTarget: this, preventDefault() { this.prevented = true; }, ...more };
    for (const fn of this.listeners.get(type) || []) fn(e); return e; }
  focus() { if (document.activeElement === this) return; document.activeElement?.emit('blur'); document.activeElement = this; this.emit('focus'); }
  getBBox() { return { y: 0 }; }
  getTotalLength() { return 100; }
}
function harness(reduced = false) {
  const motion = new Element(); motion.matches = reduced;
  motion.change = value => { motion.matches = value; motion.emit('change', { matches: value }); };
  globalThis.window = { innerHeight: 900, matchMedia: () => motion };
  globalThis.document = { activeElement: null };
  const tweens = [], timelines = [];
  const gsap = {
    killTweensOf(target) { tweens.filter(t => t.target === target).forEach(t => t.kill()); },
    to(target, options) { const tween = { target, options, killed: false, kill() { this.killed = true; } }; tweens.push(tween); return tween; },
    timeline(options = {}) { const t = { options, children: [], running: false,
      fromTo(...args) { this.children.push(args); return this; }, play() { this.running = true; return this; },
      pause() { this.running = false; return this; }, repeat(value) { this.options.repeat = value; return this; } }; timelines.push(t); return t; }
  };
  const paths = [...PROVINCES, BAC_LIEU_PIECE].map(({ id, name }) => Object.assign(new Element(id), { dataset: { name } }));
  const state = { lift: 0, bob: 0, scale: 1, locked: false }, label = { textContent: '' }, svg = new Element();
  svg.setAttribute('role', 'img');
  const refs = { svg, rings: [new Element(), new Element()], labelText: label, solid: { state,
    select(path) { state.path = path; label.textContent = path.dataset.name; }, render() {} } };
  return { motion, gsap, tweens, timelines, paths, refs, state, label };
}
const extrusion = h => effects.createExtrusionRig({ gsap: h.gsap, refs: h.refs, provinceEls: h.paths, bacLieuId: 'VN-55' });

test('reduced initial map draw shows all strokes and fills without a reveal tween', () => {
  const h = harness(true); let completed = 0;
  effects.initMapDraw(h.gsap, h.paths, { onComplete: () => completed++ });
  assert.equal(h.tweens.length, 0); assert.equal(completed, 1);
  for (const p of h.paths) { assert.equal(p.style.fillOpacity, '1'); assert.equal(p.style.strokeDashoffset, ''); }
});
test('live reduced preference finishes and kills an in-flight initial reveal once', () => {
  const h = harness(); let completed = 0;
  effects.initMapDraw(h.gsap, h.paths, { onComplete: () => completed++ });
  h.motion.change(true);
  assert.equal(h.tweens[0].killed, true); assert.equal(completed, 1);
  for (const p of h.paths) assert.equal(p.style.fillOpacity, '1');
  h.motion.change(false); h.motion.change(true); assert.equal(completed, 1);
  assert.equal(h.motion.listeners.get('change')?.size ?? 0, 0);
});
test('reduced camera snaps only between overview and focus while journey remains reversible', () => {
  const h = harness(true), views = [], journeys = [];
  h.refs.svg.setAttribute = (k, value) => { h.refs.svg.attrs.set(k, value); if (k === 'viewBox') views.push(value); };
  const camera = effects.createCameraRig({ gsap: h.gsap, svg: h.refs.svg, stageEl: {}, provinceEls: h.paths,
    mekongIds: new Set(), bacLieuBox: { cx: 460, cy: 1450, width: 60, height: 70 },
    onJourney: p => journeys.push(p) });
  const d = h.tweens[0];
  for (const p of [0, .1, .2, .44, .45, .6, .8, 1, .7, .2, 0]) { d.target.progress = p; d.options.onUpdate(); }
  assert.equal(new Set(views).size, 2); assert.ok(views.length <= 3, 'unchanged static cameras must not write each frame');
  assert.deepEqual(camera.view, { x: 0, y: 0, w: 1000, h: 1600 }); assert.equal(journeys.at(-1), 0);
  d.target.progress = .3; h.motion.change(false); camera.update();
  assert.notDeepEqual(camera.view, { x: 0, y: 0, w: 1000, h: 1600 });
  h.motion.change(true); assert.deepEqual(camera.view, { x: 0, y: 0, w: 1000, h: 1600 });
  assert.equal(h.tweens.length, 1, 'preference changes keep the single camera driver');
});
test('reduced extrusion has a static callout and no bob or radar repeat initially or on live change', () => {
  const h = harness(true), rig = extrusion(h);
  rig.update(.8); assert.equal(h.state.label, true); assert.equal(h.label.textContent, 'Bạc Liêu');
  assert.equal(h.state.lift, 16); assert.equal(rig.isFloating(), false);
  assert.ok(!h.timelines.some(t => t.options.repeat === -1)); assert.equal(h.tweens.length, 0);
  h.motion.change(false); assert.equal(rig.isFloating(), true);
  const pulse = h.tweens.at(-1); h.state.bob = 1; h.motion.change(true);
  assert.equal(pulse.killed, true); assert.equal(rig.isFloating(), false); assert.equal(h.state.bob, 0);
  assert.ok(h.timelines.every(t => !t.running && t.options.repeat !== -1));
  assert.ok(!h.tweens.some(t => !t.killed && t.options.repeat === -1));
  rig.update(.65); assert.equal(h.state.lift, 16); rig.update(.2); assert.equal(h.state.lift, 0);
  assert.equal(h.state.locked, false); assert.equal(h.state.label, false);
});

const hover = (h, allowed = () => true) => effects.createHoverController({ gsap: h.gsap, refs: h.refs, provinceEls: h.paths, isHoverAllowed: allowed });
test('one roving entry exposes all 35 province names including Bac Lieu through Arrow/Home/End', () => {
  const h = harness(), controller = hover(h); controller.bind(); controller.bind();
  const tabs = () => h.paths.filter(p => p.getAttribute('tabindex') === '0');
  assert.equal(h.paths.length, 35); assert.deepEqual(tabs(), [h.paths[0]]);
  assert.equal(h.refs.svg.getAttribute('role'), 'img', 'root semantics are owned by main/index');
  h.paths[0].focus();
  for (let i = 0; i < 35; i++) {
    assert.equal(h.label.textContent, h.paths[i].dataset.name); assert.equal(h.state.path, h.paths[i]);
    assert.deepEqual(tabs(), [h.paths[i]]); assert.equal(h.paths[i].getAttribute('data-province-tabindex'), '0');
    assert.equal(h.paths[i].emit('keydown', { key: 'ArrowRight' }).prevented, true);
  }
  assert.equal(document.activeElement, h.paths[0]);
  h.paths[0].emit('keydown', { key: 'End' }); assert.equal(h.label.textContent, 'Bạc Liêu');
  h.paths.at(-1).emit('keydown', { key: 'ArrowDown' }); assert.equal(document.activeElement, h.paths[0]);
  h.paths[0].emit('keydown', { key: 'ArrowLeft' }); assert.equal(document.activeElement, h.paths.at(-1));
  h.paths.at(-1).emit('keydown', { key: 'ArrowUp' }); assert.equal(document.activeElement, h.paths.at(-2));
  h.paths.at(-2).emit('keydown', { key: 'Home' }); assert.equal(document.activeElement, h.paths[0]);
  controller.unbind();
});
test('focus shares mouse label state; Escape and blur dismiss it without moving browser focus', () => {
  const h = harness(), controller = hover(h); controller.bind();
  const p = h.paths[3]; p.emit('mouseenter'); const name = h.label.textContent;
  p.focus(); assert.equal(h.label.textContent, name); assert.equal(h.state.label, true);
  p.emit('mouseleave'); assert.equal(h.state.label, true);
  assert.equal(p.emit('keydown', { key: 'Escape' }).prevented, true);
  assert.equal(h.state.label, false); assert.equal(document.activeElement, p);
  p.emit('keydown', { key: 'Home' }); assert.equal(h.state.label, true);
  document.activeElement.emit('blur'); assert.equal(h.state.label, false); controller.unbind();
});
for (const reduced of [false, true]) test(`pointer leave restores focused province after hovering another (reduced=${reduced})`, () => {
  const h = harness(reduced), controller = hover(h); controller.bind();
  const [a, b] = h.paths; a.focus(); b.emit('mouseenter'); assert.equal(h.label.textContent, b.dataset.name);
  b.emit('mouseleave'); assert.equal(h.state.label, true); assert.equal(h.state.path, a);
  assert.equal(h.label.textContent, a.dataset.name); assert.equal(document.activeElement, a);
  assert.deepEqual(h.paths.filter(p => p.getAttribute('tabindex') === '0'), [a]);
  assert.equal(a.getAttribute('data-province-tabindex'), '0'); assert.equal(b.getAttribute('data-province-tabindex'), '-1');
  if (reduced) assert.equal(h.state.lift, 10); else assert.equal(h.tweens.at(-1).options.lift, 10);
  a.emit('keydown', { key: 'Escape' }); assert.equal(h.state.label, false);
  b.emit('mouseenter'); b.emit('mouseleave'); a.emit('blur'); assert.equal(h.state.label, false);
  b.emit('mouseenter'); b.emit('mouseleave'); controller.unbind(); assert.equal(h.state.label, false);
  for (const p of h.paths) { assert.equal(p.getAttribute('data-province-tabindex'), null);
    assert.ok([...p.listeners.values()].every(listeners => listeners.size === 0)); }
});
test('pointer leave keeps pointer-only dismissal and never restores disallowed focused names', () => {
  for (const reduced of [false, true]) for (const mode of ['pointer-only', 'disallowed', 'hidden', 'inert', 'locked']) {
    const h = harness(reduced); let allowed = true; const controller = hover(h, () => allowed); controller.bind();
    const [a, b] = h.paths; if (mode !== 'pointer-only') a.focus(); b.emit('mouseenter');
    if (mode === 'disallowed') allowed = false;
    if (mode === 'hidden') h.refs.svg.setAttribute('aria-hidden', 'true');
    if (mode === 'inert') h.refs.svg.inert = true;
    if (mode === 'locked') h.state.locked = true;
    b.emit('mouseleave'); assert.equal(h.state.path, b, mode);
    assert.equal(h.state.label, mode === 'locked', mode); controller.unbind();
  }
});
test('keyboard obeys hover/lock and hidden overview gates without stealing scroll keys', () => {
  const h = harness(); let allowed = false; const controller = hover(h, () => allowed); controller.bind();
  const p = h.paths[0]; p.focus(); assert.equal(h.state.label, undefined);
  assert.equal(p.emit('keydown', { key: 'ArrowDown' }).prevented, undefined);
  allowed = true; h.state.locked = true; p.emit('keydown', { key: 'End' }); assert.equal(document.activeElement, p);
  h.state.locked = false; h.refs.svg.setAttribute('aria-hidden', 'true');
  p.emit('keydown', { key: 'End' }); assert.equal(document.activeElement, p);
  h.refs.svg.removeAttribute('aria-hidden'); p.emit('keydown', { key: 'End' });
  assert.equal(document.activeElement, h.paths.at(-1)); controller.unbind();
});
test('unbind restores owned attributes and all listeners, preserving external changes', () => {
  const h = harness(), p = h.paths[0]; p.setAttribute('tabindex', '-1'); p.setAttribute('aria-label', 'Existing name');
  const controller = hover(h); controller.bind();
  h.paths[1].setAttribute('aria-label', 'External name'); controller.unbind(); controller.unbind();
  assert.equal(p.getAttribute('tabindex'), '-1'); assert.equal(p.getAttribute('aria-label'), 'Existing name');
  assert.equal(h.paths[1].getAttribute('aria-label'), 'External name'); assert.equal(h.refs.svg.getAttribute('role'), 'img');
  for (const path of h.paths) { assert.equal(path.getAttribute('data-province-tabindex'), null);
    assert.ok([...path.listeners.values()].every(set => set.size === 0)); }
  assert.equal(h.motion.listeners.get('change')?.size ?? 0, 0);
  controller.bind(); assert.equal(h.paths.filter(p => p.getAttribute('tabindex') === '0').length, 1); controller.unbind();
});
test('reduced focus snaps shared solid and live change ends its active lift tween', () => {
  const h = harness(true), controller = hover(h); controller.bind(); h.paths[0].focus();
  assert.equal(h.tweens.length, 0); assert.equal(h.state.lift, 10);
  h.motion.change(false); h.paths[0].emit('keydown', { key: 'ArrowDown' });
  const lift = h.tweens.at(-1); assert.equal(lift.options.lift, 10);
  h.motion.change(true); assert.equal(lift.killed, true); assert.equal(h.state.lift, 10);
  h.paths[1].emit('keydown', { key: 'Escape' }); assert.equal(h.state.lift, 0); controller.unbind();
});
test('reduced opening uses meaningful static milestones for the existing GSAP heading timeline', () => {
  const h = harness(true), intro = new Element(), question = new Element();
  for (const el of [intro, question]) { Object.assign(el, { autoAlpha: 1, y: 0 }); el.querySelectorAll = () => [{ yPercent: 0 }]; }
  const heading = effects.createHeadingCrossfade({ gsap: nativeGsap, stageEl: {}, introEl: intro, questionEl: question, controlled: true });
  const camera = effects.createCameraRig({ gsap: h.gsap, svg: h.refs.svg, stageEl: {}, provinceEls: h.paths,
    mekongIds: new Set(), bacLieuBox: { cx: 460, cy: 1450, width: 60, height: 70 },
    onJourney: p => heading.progress(Math.max(0, Math.min(1, (p - .45) / .2))) });
  const driver = h.tweens[0];
  driver.target.progress = .55; camera.update(); assert.equal(heading.progress(), 0); assert.equal(intro.y, 0);
  driver.target.progress = .7; camera.update(); assert.equal(heading.progress(), 1); assert.equal(question.y, 0);
  driver.target.progress = .55; camera.update(); assert.equal(heading.progress(), 0);
  h.motion.change(false); assert.ok(Math.abs(heading.progress() - .5) < 1e-6);
  h.motion.change(true); assert.equal(heading.progress(), 0); heading.kill();
});
test('preference changes respect an explicit detail stop and hidden overview Tab suppression', () => {
  const h = harness(), rig = extrusion(h); rig.update(.8); rig.stopFloat();
  h.motion.change(true); h.motion.change(false); assert.equal(rig.isFloating(), false);
  h.refs.svg.setAttribute('aria-hidden', 'true'); const controller = hover(h); controller.bind();
  assert.equal(h.paths.filter(p => p.getAttribute('tabindex') === '0').length, 0);
  assert.equal(h.paths[0].getAttribute('data-province-tabindex'), '0'); controller.unbind();
});
test('live reduced hover cannot relift a province after exploration becomes disallowed', () => {
  const h = harness(); let allowed = true; const controller = hover(h, () => allowed); controller.bind(); h.paths[0].focus();
  allowed = false; h.state.lift = 0; h.motion.change(true); assert.equal(h.state.lift, 0); controller.unbind();
});
test('reduced driver preserves focused exploration until the existing .35 interaction gate', () => {
  const h = harness(true), rig = extrusion(h), controller = hover(h, () => (h.state.journeyProgress || 0) < .35); controller.bind();
  const camera = effects.createCameraRig({ gsap: h.gsap, svg: h.refs.svg, stageEl: {}, provinceEls: h.paths,
    mekongIds: new Set(), bacLieuBox: { cx: 460, cy: 1450, width: 60, height: 70 }, onJourney: p => rig.update(p) });
  const driver = h.tweens[0]; driver.target.progress = .2; camera.update(); h.paths[0].focus();
  driver.target.progress = .25; camera.update(); assert.equal(h.state.label, true); assert.equal(h.state.lift, 10);
  driver.target.progress = .35; camera.update(); assert.equal(h.state.label, false); controller.unbind();
});
for (const reduced of [false, true]) for (const outward of [.4, .6]) for (const reverse of [.2, 0]) {
  test(`same-target Home restores exploration after reset (reduced=${reduced}, phase=${outward}->${reverse})`, () => {
    const h = harness(reduced), rig = extrusion(h), controller = hover(h, () => (h.state.journeyProgress || 0) < .35); controller.bind();
    const camera = effects.createCameraRig({ gsap: h.gsap, svg: h.refs.svg, stageEl: { offsetHeight: 6800 }, provinceEls: h.paths,
      selectionState: h.state, mapProgress: effects.mapJourneyProgress, mekongIds: new Set(),
      bacLieuBox: { cx: 460, cy: 1450, width: 60, height: 70 }, onJourney: p => rig.update(p) });
    const drive = phase => { camera.panTween.target.progress = phase * 1800 / 5900; camera.update(); };
    drive(0); const a = h.paths[0]; a.focus(); drive(outward); drive(reverse); assert.equal(h.state.label, false);
    a.emit('keydown', { key: 'Home' }); assert.equal(h.state.label, true); assert.equal(h.state.path, a);
    assert.equal(h.label.textContent, a.dataset.name); assert.equal(document.activeElement, a);
    assert.deepEqual(h.paths.filter(p => p.getAttribute('tabindex') === '0'), [a]);
    assert.equal(a.getAttribute('data-province-tabindex'), '0');
    if (reduced) assert.equal(h.state.lift, 10); else assert.equal(h.tweens.at(-1).options.lift, 10);
    controller.unbind(); assert.equal(h.state.label, false); assert.equal(a.getAttribute('data-province-tabindex'), null);
  });
}
test('same-target fast path is idempotent only while the shared path and label remain current', () => {
  for (const reduced of [false, true]) {
    const h = harness(reduced), controller = hover(h), a = h.paths[0]; let selections = 0;
    const select = h.refs.solid.select; h.refs.solid.select = path => { selections++; select(path); };
    controller.bind(); a.focus(); const tweenCount = h.tweens.length;
    a.emit('mouseenter'); a.emit('focus'); a.emit('keydown', { key: 'Home' });
    assert.equal(selections, 1); assert.equal(h.tweens.length, tweenCount);
    h.refs.solid.select(h.paths[1]); assert.equal(h.state.label, true);
    a.emit('keydown', { key: 'Home' }); assert.equal(h.state.path, a); assert.equal(selections, 3); controller.unbind();
  }
});
