import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const geometry = await readFile(new URL('../src/svg-geometry.js', import.meta.url), 'utf8');
const source = await readFile(new URL('../src/effects.js', import.meta.url), 'utf8');
const url = text => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const effects = await import(url(source.replace(/"\.\/svg-geometry\.js[^\"]*"/, JSON.stringify(url(geometry)))));
const { solidGeometry, parseRings } = await import(url(geometry));

test('extended scroll preserves 180vh opening, 60vh district dwell, 270vh flight and 70vh house dwell', () => {
  const map = effects.mapJourneyProgress;
  assert.deepEqual(map?.(90 / 580), { phaseProgress: 0.5, chapterProgress: 0, chapterActive: false });
  const returnProgress = map?.(239 / 580);
  assert.equal(returnProgress?.phaseProgress, 1);
  assert.equal(returnProgress?.chapterProgress, 0);
  assert.equal(returnProgress?.chapterActive, false);
  const chapterEntry = map?.(240 / 580);
  assert.equal(chapterEntry?.phaseProgress, 1);
  assert.equal(chapterEntry?.chapterActive, true);
  assert.ok(Math.abs(chapterEntry?.chapterProgress ?? -1) < 1e-9);
  assert.ok(Math.abs((map?.(375 / 580)?.chapterProgress ?? 0) - 0.5) < 1e-9);
  assert.equal(map?.(511 / 580).chapterProgress, 1);
  assert.deepEqual(map?.(1), { phaseProgress: 1, chapterProgress: 1, chapterActive: true });
  const stage = { offsetHeight: 6800 }, phaseEnd = 1800 / 5900, chapterStart = 2400 / 5900;
  assert.ok(Math.abs(map?.(phaseEnd, stage, 900).phaseProgress - 1) < 1e-9);
  assert.equal(map?.(chapterStart, stage, 900).phaseProgress, 1);
  assert.equal(map?.(chapterStart, stage, 900).chapterActive, true);
});

test('automatic scroll reaches Bac Lieu at 80% and reverses without selection', () => {
  const state = {}, driver = {};
  globalThis.window = { innerHeight: 900 };
  const camera = effects.createCameraRig({
    gsap: { to(target, options) { Object.assign(driver, { target, options }); return {}; } },
    svg: { setAttribute() {} }, stageEl: { offsetHeight: 2500 }, provinceEls: [], mekongIds: new Set(),
    selectionState: state, bacLieuBox: { cx: 460, cy: 1450, width: 60, height: 70 }
  });
  driver.target.progress = 0.8; driver.options.onUpdate();
  for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(camera.view[key] - camera.target[key]) < 1e-9);
  assert.ok(camera.view.w < 300);
  assert.equal(state.journeyProgress, 0.8);
  const zoomed = { ...camera.view };
  driver.target.progress = 1; driver.options.onUpdate();
  assert.deepEqual(camera.view, zoomed);
  driver.target.progress = 0; driver.options.onUpdate();
  assert.deepEqual(camera.view, { x: 0, y: 0, w: 1000, h: 1600 });
});

test('camera holds the Bạc Liêu-local view through interlude and chapter', () => {
  const state = {}, driver = {}, journeys = [];
  globalThis.window = { innerHeight: 1000 };
  const camera = effects.createCameraRig({
    gsap: { to(target, options) { Object.assign(driver, { target, options }); return {}; } },
    svg: { setAttribute() {} }, stageEl: { offsetHeight: 4600 }, provinceEls: [], mekongIds: new Set(),
    selectionState: state, mapProgress: effects.mapJourneyProgress,
    onJourney: (_phase, journey) => journeys.push(journey),
    bacLieuBox: { cx: 460, cy: 1450, width: 60, height: 70 }
  });
  driver.target.progress = 0.525; driver.options.onUpdate();
  for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(camera.view[key] - camera.target[key]) < 1e-9);
  driver.target.progress = 0.56; driver.options.onUpdate();
  for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(camera.view[key] - camera.target[key]) < 1e-9);
  assert.equal(state.journeyProgress, 1);
  assert.equal(journeys.at(-1).chapterActive, true);
  driver.target.progress = 0.9; driver.options.onUpdate();
  for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(camera.view[key] - camera.target[key]) < 1e-9);
  assert.notDeepEqual(camera.view, { x: 0, y: 0, w: 1000, h: 1600 });
});

test('stage scroll range stays absolute when refreshed away from scroll origin', () => {
  globalThis.window = { innerHeight: 1024, scrollY: 1216 };
  const stageEl = { offsetHeight: 2867, getBoundingClientRect: () => ({ top: -1216 }) };
  const { start, end } = effects.stageWindow(stageEl, 0, 1);
  assert.equal(start(), 0);
  assert.equal(end(), 1843);
  window.scrollY = 400;
  stageEl.getBoundingClientRect = () => ({ top: -200 });
  assert.equal(start(), 200); assert.equal(end(), 2043);
  window.innerHeight = 768; stageEl.offsetHeight = 2150;
  assert.equal(end(), 1582);
  const section = effects.stageWindow(stageEl, 0.45, 0.65);
  assert.equal(section.start(), 822); assert.equal(section.end(), 1098);
});

test('HUD progress trigger uses the same absolute stage range as the camera', () => {
  let config;
  globalThis.ScrollTrigger = { create: value => { config = value; } };
  globalThis.window = { innerHeight: 768, scrollY: 600 };
  const stageEl = { offsetHeight: 2150, getBoundingClientRect: () => ({ top: -600 }) };
  const text = { textContent: '' };
  effects.createHudBinder({ gsap: {}, stageEl, refs: { progressPill: text, modeBadge: text, phaseBanner: text } });
  assert.equal(config.start(), 0);
  assert.equal(config.end(), 1382);
});

test('pulse stretches height while every wall base stays on the floor', () => {
  const rings = [[[0, 0], [10, 0], [10, 10], [0, 10]]];
  const base = solidGeometry(rings, effects.extrusionTransform({ lift: 16, bob: 0, scale: 1 }, 5, 5));
  const pulse = solidGeometry(rings, effects.extrusionTransform({ lift: 16, bob: 1.5, scale: 1 }, 5, 5));
  const floor = walls => parseRings(walls).map(quad => quad.filter(([x, y]) => y >= 0).sort());
  assert.deepEqual(floor(pulse.wallD), floor(base.wallD));
  assert.ok(floor(pulse.wallD).every(edge => edge.length === 2));
  assert.notEqual(pulse.topD, base.topD);
  assert.equal(effects.extrusionTransform({ lift: 16, bob: 1.5, scale: 1 }, 5, 5).bob, 0);
});

test('automatic rise and pulse gate reverse smoothly with no click prerequisite', () => {
  const state = { lift: 0, bob: 0, scale: 1 }, tweens = [];
  const path = { id: 'VN-55', style: { setProperty() {}, removeProperty() {} } };
  const refs = { rings: [], solid: { state, select(p) { state.path = p; }, render() {} } };
  const gsap = { killTweensOf() {}, timeline: () => ({ play() {}, pause() {} }),
    to(target, options) { const tween = { target, options, kill() {} }; tweens.push(tween); return tween; } };
  const rig = effects.createExtrusionRig({ gsap, refs, provinceEls: [path], bacLieuId: path.id });
  rig.update(0.45); assert.equal(state.selectedId, 'VN-55'); assert.equal(state.lift, 0);
  rig.update(0.799); assert.equal(rig.isFloating(), false);
  rig.update(0.8); assert.equal(rig.isFloating(), true); assert.equal(state.lift, 16);
  assert.equal(tweens.at(-1).options.bob, 1.5);
  state.bob = 1; rig.update(0.7);
  assert.equal(rig.isFloating(), false); assert.equal(state.bob, 1);
  assert.equal(tweens.at(-1).options.bob, 0);
  rig.update(0); assert.equal(state.lift, 0); assert.equal(state.bob, 0); assert.equal(state.locked, false);
});

test('detail hook never registers a selection click or changes the camera', () => {
  const forbidden = () => assert.fail('scroll journey must not register click controls');
  const hook = effects.attachClickDive({ refs: { capLayer: { addEventListener: forbidden } },
    provinceEls: [{ addEventListener: forbidden }], camera: { setTarget: forbidden } });
  hook.handleClick({}); assert.equal(hook.isDiving(), false); hook.dispose();
});
