import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const code = html.match(/<script id="loading-boot">([\s\S]*?)<\/script>/)?.[1] || '';
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
function setup() {
  const classes = new Set(), timers = new Map(); let now = 0, id = 0;
  const screen = { hidden: true }, stage = { inert: false };
  const root = { classList: { add: key => classes.add(key), remove: key => classes.delete(key) } };
  const window = {}, document = { documentElement: root, getElementById: key => key === 'loading-screen' ? screen : stage };
  runInNewContext(code, { window, document, Promise,
    setTimeout(fn, ms) { timers.set(++id, { fn, time: now + ms }); return id; }, clearTimeout(key) { timers.delete(key); } });
  return { window, screen, stage, classes, timers,
    advance(ms) { now += ms; for (const [key, timer] of [...timers]) if (timer.time <= now && timers.delete(key)) timer.fn(); } };
}

test('loading holds the real content inert until work and the short minimum have finished', async () => {
  const h = setup();
  assert.equal(h.screen.hidden, false); assert.equal(h.stage.inert, true);
  let resolve; const work = new Promise(done => { resolve = done; });
  const ready = h.window.BalitravelLoading.ready(work);
  h.advance(500); await flush(); assert.equal(h.stage.inert, true);
  resolve(); await ready;
  assert.equal(h.screen.hidden, true); assert.equal(h.stage.inert, false);
  assert.equal(h.classes.has('is-loading'), false); assert.equal(h.timers.size, 0);
});

test('a warm cache finishes at the minimum without a fake extra loading duration', async () => {
  const h = setup(); assert.equal(h.screen.hidden, false);
  const ready = h.window.BalitravelLoading.ready(Promise.resolve()); await flush();
  h.advance(499); assert.equal(h.screen.hidden, false);
  h.advance(1); await ready; assert.equal(h.screen.hidden, true);
});

test('blocked bootstrap releases the screen and scroll lock at the maximum independently', async () => {
  const h = setup(); assert.equal(h.stage.inert, true);
  h.advance(7999); assert.equal(h.screen.hidden, false);
  h.advance(1); assert.equal(h.screen.hidden, true); assert.equal(h.stage.inert, false);
  await h.window.BalitravelLoading.ready(new Promise(() => {}));
  assert.equal(h.classes.has('is-loading'), false);
});

test('failed resources still enter and late completion never reopens the loading screen', async () => {
  const h = setup(); assert.equal(h.screen.hidden, false);
  const ready = h.window.BalitravelLoading.ready(Promise.reject(new Error('offline')));
  await flush(); h.advance(500); await ready;
  h.advance(8000); assert.equal(h.screen.hidden, true); assert.equal(h.stage.inert, false);
});
