import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../src/detail-state.js', import.meta.url), 'utf8').catch(e => {
  if (e.code === 'ENOENT') return '';
  throw e;
});
const api = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const points = [[0, 0], [10, 0], [7, 4], [10, 10], [0, 10]];
const apply = (m, [x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];

test('registration composes inverse detail CTM with full source affine CTM', () => {
  assert.equal(typeof api.registerSilhouettes, 'function');
  const sourceCTM = { a: 0, b: 2, c: -3, d: 1, e: 40, f: -8 };
  const detailCTM = { a: 2, b: 1, c: 1, d: 3, e: -7, f: 12 };
  const result = api.registerSilhouettes({ sourceCTM, detailCTM, sourcePoints: points, detailPoints: points });
  assert.equal(result.aligned, true);
  for (const point of points) {
    const actual = apply(detailCTM, apply(result.matrix, point));
    const expected = apply(sourceCTM, point);
    assert.ok(Math.hypot(actual[0] - expected[0], actual[1] - expected[1]) < 1e-10);
  }
  assert.ok(result.maxError <= 1);
});

test('screen bounds transform all four corners under rotation, skew and reflection', () => {
  assert.equal(typeof api.screenBounds, 'function');
  assert.deepEqual(api.screenBounds({ x: 0, y: 0, width: 4, height: 2 },
    { a: -1, b: 2, c: 3, d: 1, e: 10, f: 20 }),
  { left: 6, top: 20, width: 10, height: 10, cx: 11, cy: 25 });
});

test('equal bounding boxes cannot conceal mismatching silhouette points', () => {
  assert.equal(typeof api.registerSilhouettes, 'function');
  const input = { sourceCTM: I, detailCTM: I, sourcePoints: points,
    detailPoints: points.map(p => [...p]) };
  input.detailPoints[2] = [9, 4];
  assert.deepEqual(api.registerSilhouettes(input), { matrix: I, maxError: 2, aligned: false });
  input.detailPoints[2] = [8, 4];
  assert.equal(api.registerSilhouettes(input).aligned, true);
  input.detailPoints[2] = [8.001, 4];
  assert.equal(api.registerSilhouettes(input).aligned, false);
});

test('registration error is measured in CSS screen pixels rather than local units', () => {
  assert.equal(typeof api.registerSilhouettes, 'function');
  const result = api.registerSilhouettes({ sourceCTM: { ...I, a: 4 }, detailCTM: I,
    sourcePoints: points, detailPoints: points.map(([x, y]) => [x + 0.3, y]) });
  assert.ok(Math.abs(result.maxError - 1.2) < 1e-10);
  assert.equal(result.aligned, false);
});

test('invalid matrices, point correspondences and bounds are rejected', () => {
  assert.equal(typeof api.registerSilhouettes, 'function');
  const input = { sourceCTM: I, detailCTM: I, sourcePoints: points, detailPoints: points };
  for (const bad of [{ ...I, d: 0 }, { ...I, e: Infinity }, { ...I, a: NaN }]) {
    for (const key of ['sourceCTM', 'detailCTM'])
      assert.throws(() => api.registerSilhouettes({ ...input, [key]: bad }), RangeError);
  }
  for (const bad of [[], [[0, 0]], points.slice(1), [...points.slice(1), [NaN, 0]]])
    assert.throws(() => api.registerSilhouettes({ ...input, detailPoints: bad }), RangeError);
  assert.throws(() => api.screenBounds({ x: 0, y: 0, width: -1, height: 2 }, I), RangeError);
});

test('entry requires explicit enter after camera progress reaches 0.8', () => {
  assert.equal(typeof api.createDetailState, 'function');
  let state = api.createDetailState();
  const send = event => state = api.reduceDetailState(state, event);
  assert.equal(send({ type: 'enter' }).phase, 'PHASE_1_OVERVIEW');
  send({ type: 'progress', progress: 0.799 });
  assert.equal(send({ type: 'enter' }).phase, 'PHASE_1_OVERVIEW');
  assert.equal(send({ type: 'progress', progress: 0.8 }).phase, 'PHASE_1_OVERVIEW');
  assert.equal(send({ type: 'enter' }).phase, 'P2_TRANSITION_IN');
  const entering = state;
  assert.equal(send({ type: 'enter' }), entering);
  assert.equal(send({ type: 'entered', generation: state.generation }).phase, 'P2_OVERVIEW_IDLE');
});

test('back, exit and reverse are idempotent including interruption and stale completion', () => {
  assert.equal(typeof api.reduceDetailState, 'function');
  for (const type of ['back', 'exit', 'reverse']) {
    let state = api.reduceDetailState(api.createDetailState(), { type: 'progress', progress: 1 });
    state = api.reduceDetailState(state, { type: 'enter' });
    const out = api.reduceDetailState(state, { type });
    assert.equal(out.phase, 'P2_TRANSITION_OUT');
    assert.equal(api.reduceDetailState(out, { type }), out);
    assert.equal(api.reduceDetailState(out, { type: 'entered', generation: state.generation }), out);
    const clean = api.reduceDetailState(out, { type: 'exited', generation: out.generation });
    assert.equal(clean.phase, 'PHASE_1_OVERVIEW');
    assert.equal(api.reduceDetailState(clean, { type }), clean);
  }
});

test('reverse progress cancels entry; reduced motion is boolean and settles without animation', () => {
  assert.equal(typeof api.createDetailState, 'function');
  let state = api.reduceDetailState(api.createDetailState(), { type: 'progress', progress: 0.8 });
  state = api.reduceDetailState(state, { type: 'enter' });
  assert.equal(api.reduceDetailState(state, { type: 'progress', progress: 0.79 }).phase, 'P2_TRANSITION_OUT');
  state = api.reduceDetailState(api.createDetailState({ reducedMotion: true }), { type: 'progress', progress: 1 });
  state = api.reduceDetailState(state, { type: 'enter' });
  assert.equal(state.phase, 'P2_OVERVIEW_IDLE');
  assert.equal(state.reducedMotion, true);
  assert.equal(api.reduceDetailState(state, { type: 'back' }).phase, 'PHASE_1_OVERVIEW');
  assert.throws(() => api.createDetailState({ reducedMotion: 'true' }), TypeError);
});

test('sparse silhouette arrays reject every missing sample', () => {
  const input = { sourceCTM: I, detailCTM: I, sourcePoints: points, detailPoints: points };
  for (const key of ['sourcePoints', 'detailPoints']) {
    assert.throws(() => api.registerSilhouettes({ ...input, [key]: Array(5) }), RangeError);
    const sparse = points.slice(); delete sparse[2];
    assert.throws(() => api.registerSilhouettes({ ...input, [key]: sparse }), RangeError);
  }
  assert.throws(() => api.registerSilhouettes({ ...input,
    sourcePoints: Array(3), detailPoints: Array(3) }), RangeError);
});

test('completion generation rejects stale enter and exit across two cycles', () => {
  let state = api.createDetailState();
  const send = event => state = api.reduceDetailState(state, event);
  assert.equal(state.generation, 0);
  send({ type: 'progress', progress: 1 });
  send({ type: 'enter' }); const firstIn = state.generation;
  send({ type: 'entered', generation: firstIn });
  send({ type: 'back' }); const firstOut = state.generation;
  send({ type: 'exited', generation: firstOut });
  send({ type: 'enter' }); const secondIn = state;
  assert.ok(secondIn.generation > firstOut && firstOut > firstIn);
  assert.equal(send({ type: 'entered', generation: firstIn }), secondIn);
  assert.equal(send({ type: 'entered' }), secondIn);
  send({ type: 'entered', generation: secondIn.generation });
  assert.equal(state.phase, 'P2_OVERVIEW_IDLE');
  send({ type: 'exit' }); const secondOut = state;
  assert.ok(secondOut.generation > secondIn.generation);
  assert.equal(send({ type: 'exited', generation: firstOut }), secondOut);
  assert.equal(send({ type: 'exited' }), secondOut);
  send({ type: 'exited', generation: secondOut.generation });
  assert.equal(state.phase, 'PHASE_1_OVERVIEW');
});
