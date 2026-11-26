import test from 'node:test';
import assert from 'node:assert/strict';
import { clampScale, viewportBucket, resizeGeometry, resizeTransform, normalizeDraft } from '../src/layout-editor.js';

test('uniform corner resize keeps the opposite visual corner fixed', () => {
  const box = { left: 35, top: 80, width: 200, height: 100 };
  for (const corner of ['nw', 'ne', 'sw', 'se']) {
    const sx = corner.includes('w') ? -1 : 1, sy = corner.includes('n') ? -1 : 1;
    const next = resizeGeometry(box, corner, sx * 100, sy * 50, 1);
    assert.equal(next.scale, 1.5);
    assert.equal(next.width / next.height, 2);
    assert.equal(next.left + (sx < 0 ? next.width : 0), box.left + (sx < 0 ? box.width : 0));
    assert.equal(next.top + (sy < 0 ? next.height : 0), box.top + (sy < 0 ? box.height : 0));
  }
});
test('scale clamps retain the resize anchor even when dragged past it', () => {
  const box = { left: 10, top: 20, width: 200, height: 100 };
  const small = resizeGeometry(box, 'nw', 2000, 1000, 1);
  assert.equal(small.scale, .25); assert.equal(small.left + small.width, 210); assert.equal(small.top + small.height, 120);
  assert.equal(resizeGeometry(box, 'se', 2000, 1000, 2).scale, 4);
  assert.equal(clampScale(.1), .25); assert.equal(clampScale(5), 4);
});
test('draft normalization rejects unknown selectors and nonfinite or executable data', () => {
  assert.deepEqual(normalizeDraft({ '#known': { x: 12000, y: -12000, scale: 7, script: 'bad' },
    '#other': { x: 0, y: 0, scale: 1 } }, ['#known']), { '#known': { x: 10000, y: -10000, scale: 4 } });
  assert.deepEqual(normalizeDraft({ '#known': { x: Infinity, y: 0, scale: 1 } }, ['#known']), {});
  assert.deepEqual(normalizeDraft(null, ['#known']), {});
});
test('viewport draft groups match the page breakpoints', () => {
  assert.deepEqual([320, 640, 641, 1024, 1025, 1920].map(viewportBucket), ['mobile', 'mobile', 'tablet', 'tablet', 'desktop', 'desktop']);
});
test('resize translation compensates for script ink outside the em box', () => {
  const item = { x: 12, y: -8, scale: 1.5 }, origin = { left: 100, top: 200 };
  const box = { left: 75, top: 120, width: 200, height: 100 };
  for (const corner of ['nw', 'ne', 'sw', 'se']) {
    const dx = corner.includes('w') ? -40 : 40, dy = corner.includes('n') ? -20 : 20;
    const next = resizeTransform(item, box, origin, corner, dx, dy), r = next.scale / item.scale;
    const left = origin.left + next.x - item.x + (box.left - origin.left) * r;
    const top = origin.top + next.y - item.y + (box.top - origin.top) * r;
    const anchorX = corner.includes('w') ? box.width : 0, anchorY = corner.includes('n') ? box.height : 0;
    assert.ok(Math.abs(left + anchorX * r - box.left - anchorX) < 1e-10);
    assert.ok(Math.abs(top + anchorY * r - box.top - anchorY) < 1e-10);
  }
});
test('normal route does not access DOM, storage, listeners, or timers', async () => {
  const fail = () => { throw new Error('Normal route side effect'); };
  globalThis.window = { location: { search: '?debug=1' }, addEventListener: fail };
  globalThis.document = new Proxy({}, { get: fail });
  try { await import('../src/layout-editor.js?normal-route-test'); }
  finally { delete globalThis.window; delete globalThis.document; }
});
