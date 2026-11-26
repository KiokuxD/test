import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const url = text => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const geometry = await readFile(new URL('../src/svg-geometry.js', import.meta.url), 'utf8');
const { parseRings } = await import(url(geometry));
const source = await readFile(new URL('../src/detail-map.js', import.meta.url), 'utf8').catch(() => '');
const { mountDetailMap } = await import(url(source.replace('./svg-geometry.js', url(geometry))));
class Node {
  constructor(tag, doc) { this.tagName = tag; this.ownerDocument = doc; this.children = []; this.attrs = {}; this.style = {}; this.listeners = new Map(); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  appendChild(node) { node.parentNode = this; this.children.push(node); return node; }
  remove() { this.parentNode.children = this.parentNode.children.filter(n => n !== this); }
  addEventListener(type, fn) { const list = this.listeners.get(type) || []; list.push(fn); this.listeners.set(type, list); }
  removeEventListener(type, fn) { this.listeners.set(type, this.listeners.get(type).filter(f => f !== fn)); }
  emit(type, extra = {}) { for (const fn of this.listeners.get(type) || []) fn({ preventDefault() {}, ...extra }); }
  getBBox() { assert.fail('renderer must not read layout'); }
  getBoundingClientRect() { assert.fail('renderer must not read layout'); }
}
const layers = ['bl-sea-contours', 'bl-ambient-shadow', 'bl-districts-base', 'bl-district-elevated', 'bl-typography-and-routes', 'bl-landmark-pins'];
const data = { silhouette: 'M 450 1400 L 510 1400 L 510 1470 L 450 1470 Z', source: { url: 'fixture' }, pins: [], districts: [
  { id: 'a', name: 'Huyện Hồng Dân', d: 'M 450 1400 L 480 1400 L 480 1420 L 460 1420 L 460 1470 L 450 1470 Z', anchor: { x: 455, y: 1440 }, source: { fill: 'red' } },
  { id: 'b', name: 'Thành phố Bạc Liêu', d: 'M 480 1400 L 510 1400 L 510 1470 L 480 1470 Z M 490 1420 L 500 1420 L 500 1430 L 490 1430 Z', source: {} }
] };
function setup(reducedMotion = false, input = data) {
  const doc = { createElementNS: (_, tag) => new Node(tag, doc) }, svg = new Node('svg', doc), tweens = [];
  svg.setAttribute('viewBox', '0 0 1000 1600');
  const foreign = svg.appendChild(new Node('g', doc));
  const gsap = { to(target, options) {
    const tween = { killed: false, kill() { this.killed = true; }, step(lift) { target.lift = lift; options.onUpdate(); },
      finish() { if (!this.killed) { this.step(options.lift); options.onComplete(); } } };
    tweens.push(tween); return tween;
  } };
  assert.equal(typeof mountDetailMap, 'function', 'renderer API must be exported');
  const map = mountDetailMap({ svg, data: input, gsap, reducedMotion });
  const layer = id => svg.children.find(n => n.getAttribute('id') === id);
  return { svg, foreign, map, tweens, layer, districts: layer(layers[2]).children.filter(n => n.getAttribute('role') === 'button') };
}
test('ordered own layers, accessible Vietnamese districts and small noninteractive labels', () => {
  const { svg, layer, districts, map } = setup();
  assert.deepEqual(svg.children.slice(1).map(n => n.getAttribute('id')), layers);
  assert.equal(svg.getAttribute('viewBox'), '0 0 1000 1600');
  assert.equal(districts.length, 2);
  districts.forEach((n, i) => { assert.equal(n.getAttribute('tabindex'), '0'); assert.equal(n.getAttribute('aria-label'), data.districts[i].name); });
  assert.equal(layer(layers[4]).getAttribute('pointer-events'), 'none');
  assert.ok(layer(layers[4]).children.every(n => +n.getAttribute('font-size') <= 2));
  assert.equal(layer(layers[5]).children.length, 0);
  assert.equal(map.diagnostics().activeTweenCount, 0);
});
test('screen scale keeps district labels at 11.5 screen pixels without changing geometry', () => {
  const { map, layer } = setup(true);
  const labels = layer(layers[4]).children;
  assert.ok(labels.every(label => label.getAttribute('font-size') === '1.5'));
  assert.equal(typeof map.setScreenScale, 'function');
  map.setActive('a');
  const geometry = layer(layers[3]).children.map(path => path.getAttribute('d'));
  for (const [scale, size] of [[2, 5.75], [0.5, 23], [4, 2.875]]) {
    map.setScreenScale(scale);
    assert.ok(labels.every(label => Number(label.getAttribute('font-size')) === size));
  }
  for (const scale of [0, -1, NaN, Infinity, -Infinity, null, undefined, '2']) {
    map.setScreenScale(scale);
    assert.ok(labels.every(label => Number(label.getAttribute('font-size')) === 2.875));
  }
  assert.deepEqual(layer(layers[3]).children.map(path => path.getAttribute('d')), geometry);
  map.dispose();
  map.setScreenScale(2);
  assert.ok(labels.every(label => Number(label.getAttribute('font-size')) === 2.875));
});
test('district paths support scoped focus styling and constant screen stroke width', () => {
  const { districts } = setup();
  for (const path of districts) {
    assert.equal(path.getAttribute('class'), 'detail-district');
    assert.equal(path.getAttribute('vector-effect'), 'non-scaling-stroke');
    assert.equal(Number(path.getAttribute('stroke-width')), 0.8);
  }
});
test('active district label rises with its cap and settles back at its anchor on leave', () => {
  const { map, layer, districts: [a], tweens } = setup();
  const labels = layer(layers[4]).children;
  const otherAnchor = labels[1].getAttribute('y');
  assert.equal(labels[0].getAttribute('y'), '1440');
  assert.notEqual(otherAnchor, null);
  assert.equal(labels[1].getAttribute('visibility'), 'visible');
  a.emit('pointerenter');
  assert.equal(labels[0].getAttribute('visibility'), 'visible');
  assert.equal(labels[1].getAttribute('visibility'), 'hidden');
  tweens.at(-1).step(1.25);
  assert.equal(labels[0].getAttribute('y'), '1438.75');
  assert.equal(labels[1].getAttribute('y'), otherAnchor);
  tweens.at(-1).finish();
  assert.equal(labels[0].getAttribute('y'), '1437.5');
  a.emit('pointerleave');
  assert.equal(labels[1].getAttribute('visibility'), 'hidden', 'other labels stay hidden while the block descends');
  tweens.at(-1).finish();
  assert.equal(labels[0].getAttribute('y'), '1440');
  assert.ok(labels.every(label => label.getAttribute('visibility') === 'visible'));
  map.dispose();
});
test('one active solid uses independent palette and grounded concave walls', () => {
  const { map, layer, districts } = setup(true);
  const fills = districts.map(n => n.getAttribute('fill'));
  map.setActive('a');
  const [wall, cap] = layer(layers[3]).children;
  assert.equal(cap.getAttribute('fill'), '#E5B08B'); assert.equal(wall.getAttribute('fill'), '#BC805D');
  assert.equal(wall.getAttribute('fill-rule'), 'nonzero');
  const rings = parseRings(data.districts[0].d), quads = parseRings(wall.getAttribute('d'));
  for (let i = 0; i < rings[0].length; i++) for (const point of [rings[0][i], rings[0][(i + 1) % rings[0].length]])
    assert.ok(quads[i].some(p => p[0] === point[0] && p[1] === point[1]));
  assert.deepEqual(districts.map(n => n.getAttribute('fill')), fills);
  assert.deepEqual(map.diagnostics(), { districtId: 'a', lift: 2.5, bob: 0, scale: 1, capPathLength: cap.getAttribute('d').length,
    wallPathLength: wall.getAttribute('d').length, wallVisible: true, activeTweenCount: 0, baseCapContact: true });
  map.setActive('b'); assert.equal(parseRings(cap.getAttribute('d')).length, 2);
  map.setActive(null); assert.equal(map.diagnostics().wallVisible, false);
});
test('rapid hover A to B to leave kills only owned tweens; stale callbacks cannot resurrect A', () => {
  const { map, districts: [a, b], tweens } = setup();
  a.emit('pointerenter'); tweens[0].step(1);
  b.emit('pointerenter'); assert.equal(tweens[0].killed, true);
  a.emit('pointerleave'); assert.equal(map.diagnostics().districtId, 'b');
  tweens[0].step(2); assert.equal(map.diagnostics().lift, 0);
  tweens[1].step(1); b.emit('pointerleave'); assert.equal(tweens[1].killed, true);
  assert.equal(map.diagnostics().activeTweenCount, 1);
  tweens.at(-1).finish(); assert.equal(map.diagnostics().districtId, null);
  assert.equal(map.diagnostics().activeTweenCount, 0);
});
test('focus survives pointerleave and disposal removes own nodes/listeners/tween idempotently', () => {
  const { map, svg, foreign, districts: [a, b], tweens } = setup();
  a.emit('focus'); a.emit('pointerenter'); a.emit('pointerleave');
  assert.equal(map.diagnostics().districtId, 'a');
  b.emit('pointerenter'); assert.equal(map.diagnostics().districtId, 'a');
  a.emit('blur'); assert.equal(map.diagnostics().districtId, 'b');
  b.emit('keydown', { key: 'Escape' }); tweens.at(-1).finish();
  assert.equal(map.diagnostics().districtId, null);
  b.emit('focus'); map.dispose(); map.dispose();
  assert.equal(tweens.at(-1).killed, true); assert.deepEqual(svg.children, [foreign]);
  a.emit('focus'); map.setActive('a'); assert.equal(map.diagnostics().districtId, null);
  assert.ok([a, b].every(n => [...n.listeners.values()].every(list => list.length === 0)));
});
test('reentering the same district during descent cancels descent and raises it again', () => {
  const { map, districts: [a], tweens } = setup();
  a.emit('pointerenter'); tweens.at(-1).finish();
  a.emit('pointerleave'); const descent = tweens.at(-1); descent.step(1);
  a.emit('pointerenter'); assert.equal(descent.killed, true);
  tweens.at(-1).finish(); assert.equal(map.diagnostics().districtId, 'a');
  assert.equal(map.diagnostics().lift, 2.5);
});
test('builder artifact array anchors produce finite labels and active geometry', async () => {
  const artifact = JSON.parse(await readFile(new URL('../data/bac-lieu-districts.json', import.meta.url), 'utf8'));
  assert.ok(artifact.districts.every(district => Array.isArray(district.anchor)));
  const { map, layer } = setup(true, artifact);
  layer(layers[4]).children.forEach((label, i) => {
    for (const [axis, index] of [['x', 0], ['y', 1]]) {
      const coordinate = Number(label.getAttribute(axis));
      assert.ok(Number.isFinite(coordinate), `${axis} must be finite`);
      assert.equal(coordinate, artifact.districts[i].anchor[index]);
    }
    map.setActive(artifact.districts[i].id);
    for (const path of layer(layers[3]).children) {
      assert.ok(parseRings(path.getAttribute('d')).flat().flat().every(Number.isFinite));
    }
  });
});
