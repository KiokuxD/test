import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/svg-geometry.js', import.meta.url), 'utf8');
const { parseRings, solidGeometry, interiorAnchor } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
);
const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
const island = square.map(([x, y]) => [x + 100, y + 100]);

test('parser preserves rings, strips closure, accepts SVG number notation', () => {
  assert.deepEqual(parseRings('M0,0L10 0 10 10 0 10 0 0ZM100 100L110 100 110 110 100 110Z'),
    [square, island]);
  assert.deepEqual(parseRings('M.5 -2e1 L+1.5 -19 Z'), [[[0.5, -20], [1.5, -19]]]);
  assert.deepEqual(parseRings(''), []);
});

test('malformed paths and unsupported commands reject explicitly', () => {
  for (const d of ['M0 0Q1 2 3 4Z', 'm0 0l1 1z', 'M0 0H5Z', 'M0 NaNZ',
    'M0 0L1e999 2Z', 'M0 0L1Z', 'L1 2Z', 'M0 0', 'M0 0Z 2 3',
    'M0 0,,L1 2Z', 'M0 0Z garbage', 'M0 0M2 2Z']) {
    assert.throws(() => parseRings(d), { name: 'SyntaxError' }, d);
  }
});

test('wall quads stay on their own islands and share exact top corners', () => {
  const rings = [square, island];
  const { topD, wallD } = solidGeometry(rings, { cx: 5, cy: 5, scale: 1.08, lift: 16 });
  const tops = parseRings(topD);
  const walls = parseRings(wallD);
  assert.equal(tops.length, 2);
  assert.equal(walls.length, 8);
  assert.deepEqual(tops[0][0], [-0.4, -16.4]);
  rings.forEach((ring, r) => ring.forEach((point, i) => {
    const next = (i + 1) % ring.length;
    const expected = [point, ring[next], tops[r][next], tops[r][i]];
    const actual = walls[r * 4 + i];
    assert.ok(JSON.stringify(actual) === JSON.stringify(expected) ||
      JSON.stringify(actual) === JSON.stringify(expected.reverse()));
  }));
});

function winding([x, y], ring) {
  let count = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
    const cross = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
    if (ay <= y && by > y && cross > 0) count++;
    if (ay > y && by <= y && cross < 0) count--;
  }
  return count;
}

test('overlapping concave walls remain opaque outside the top cap', () => {
  const concave = [[0, 0], [12, 0], [12, 2], [2, 2], [2, 10], [12, 10], [12, 12], [0, 12]];
  for (const ring of [concave, [...concave].reverse()]) {
    const { topD, wallD } = solidGeometry([ring], { cx: 6, cy: 6, scale: 1.08, lift: 16 });
    const probe = [6, -1], walls = parseRings(wallD);
    assert.equal(inside(probe, parseRings(topD)[0]), false);
    assert.ok(walls.filter(wall => winding(probe, wall) !== 0).length >= 2);
    assert.notEqual(walls.reduce((sum, wall) => sum + winding(probe, wall), 0), 0,
      'nonzero fill must paint the overlapping walls, not cancel them');
  }
});

test('Bac Lieu walls cover every sampled face overlap outside its cap', async () => {
  const data = await readFile(new URL('../src/provinces.generated.js', import.meta.url), 'utf8');
  const { BAC_LIEU_PIECE } = await import(`data:text/javascript;base64,${Buffer.from(data).toString('base64')}`);
  const rings = parseRings(BAC_LIEU_PIECE.d);
  assert.equal(rings.length, 1, 'the actual cap has no nested hole');
  const points = rings.flat(), xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  let overlaps = 0;
  for (const lift of [6.4, 16]) {
    const { topD, wallD } = solidGeometry(rings, { cx, cy, lift, scale: 1 + 0.06 * lift / 16 });
    const cap = parseRings(topD)[0], walls = parseRings(wallD);
    for (let x = 427.125; x < 489; x += 0.5) {
      for (let y = 1419.125; y < 1498; y += 0.5) {
        const point = [x, y];
        if (inside(point, cap)) continue;
        const hits = walls.map(wall => winding(point, wall)).filter(Boolean);
        if (hits.length < 2) continue;
        overlaps++;
        assert.notEqual(hits.reduce((sum, value) => sum + value, 0), 0, `hole at ${point}, lift ${lift}`);
      }
    }
  }
  assert.ok(overlaps > 0, 'fixture must exercise actual coastline overlaps');
});

test('zero-state is closed, unchanged and has no wall; inputs are not mutated', () => {
  const rings = [square.map(p => [...p])];
  const snapshot = structuredClone(rings);
  const result = solidGeometry(rings, { cx: 5, cy: 5 });
  assert.deepEqual(parseRings(result.topD), rings);
  assert.equal(result.wallD, '');
  assert.deepEqual(rings, snapshot);
  const fractional = solidGeometry([[[0.123456, 0], [1, 0], [0, 1]]], { cx: 0, cy: 0 });
  assert.match(fractional.topD, /0\.123 /);
  assert.throws(() => solidGeometry(rings, { cx: NaN, cy: 0 }));
});

test('bob translates the whole block without changing its extrusion depth', () => {
  const options = { cx: 5, cy: 5, lift: 16, scale: 1.06 };
  const resting = solidGeometry([square], options);
  const floating = solidGeometry([square], { ...options, bob: 4 });
  for (const key of ['topD', 'wallD']) {
    const shifted = parseRings(resting[key]).map(ring => ring.map(([x, y]) => [x, Number((y - 4).toFixed(3))]));
    assert.deepEqual(parseRings(floating[key]), shifted);
  }
});

function inside([x, y], ring) {
  let found = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) found = !found;
  }
  return found;
}

test('concave anchor lies inside mainland, despite bbox center outside and distant island', () => {
  const concave = [[0, 0], [12, 0], [12, 2], [2, 2], [2, 10], [12, 10], [12, 12], [0, 12]];
  assert.equal(inside([6, 6], concave), false);
  for (const ring of [concave, [...concave].reverse()]) {
    const { x, y } = interiorAnchor([island.map(([x, y]) => [x / 10 + 1000, y / 10]), ring]);
    assert.ok(inside([x, y], ring));
    assert.ok(x < 12);
  }
});

test('degenerate anchors remain finite', () => {
  for (const rings of [[], [[]], [[[3, 4]]], [[[0, 0], [5, 0], [10, 0]]]]) {
    const { x, y } = interiorAnchor(rings);
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
  }
});

test('anchor avoids nested holes and handles thin concave vertex bands', () => {
  const outer = [[0, 0], [20, 0], [20, 20], [0, 20]];
  const hole = [[1, 1], [19, 1], [19, 19], [1, 19]];
  const anchor = interiorAnchor([outer, hole]);
  assert.ok(inside([anchor.x, anchor.y], outer));
  assert.equal(inside([anchor.x, anchor.y], hole), false);
  const thin = [[0, 0], [20, 0], [20, 0.0001], [0.0001, 0.0001], [0.0001, 20], [0, 20]];
  const point = interiorAnchor([thin]);
  assert.ok(inside([point.x, point.y], thin));
  assert.deepEqual(parseRings(solidGeometry([outer, [...hole].reverse()], { cx: 0, cy: 0 }).topD),
    [outer, [...hole].reverse()]);
});
