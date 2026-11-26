/** Parse closed absolute M/L/Z SVG subpaths without merging separate rings. */
export function parseRings(d) {
  if (typeof d !== 'string') throw new SyntaxError('Expected SVG path string');
  const tokens = [];
  const token = /\s+|[MLZ,]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/gy;
  let offset = 0;
  while (offset < d.length) {
    token.lastIndex = offset;
    const match = token.exec(d);
    if (!match) throw new SyntaxError(`Unsupported command or malformed path at ${offset}`);
    offset = token.lastIndex;
    if (!/^\s+$/.test(match[0])) tokens.push(match[0]);
  }
  const isNumber = value => value !== undefined && !/^[MLZ,]$/.test(value);
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === ',' && (!isNumber(tokens[i - 1]) || !isNumber(tokens[i + 1]))) {
      throw new SyntaxError('Comma must separate coordinates');
    }
  }
  const values = tokens.filter(value => value !== ',');
  const rings = [];
  let ring = null, command = null;
  for (let i = 0; i < values.length;) {
    const value = values[i];
    if (value === 'Z') {
      if (!ring?.length) throw new SyntaxError('Unexpected Z');
      if (ring.length > 1 && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1]) ring.pop();
      rings.push(ring);
      ring = null;
      command = null;
      i++;
    } else if (value === 'M' || value === 'L') {
      if (value === 'M') {
        if (ring) throw new SyntaxError('Previous ring must close with Z');
        ring = [];
      } else if (!ring?.length) throw new SyntaxError('L must follow M');
      command = value;
      i++;
      if (!isNumber(values[i])) throw new SyntaxError('Missing coordinates');
    } else {
      if (!ring || !command || !isNumber(values[i + 1])) throw new SyntaxError('Expected coordinate pair');
      const point = [Number(value), Number(values[i + 1])];
      if (!point.every(Number.isFinite)) throw new SyntaxError('Coordinates must be finite');
      ring.push(point);
      command = 'L';
      i += 2;
    }
  }
  if (ring) throw new SyntaxError('Ring must close with Z');
  return rings;
}

/** Serialize at most three decimals, avoiding negative zero. */
function number(value) {
  if (!Number.isFinite(value)) throw new RangeError('Geometry must be finite');
  return String(Number(value.toFixed(3)));
}

/** Preserve vertex order (and winding) for each closed subpath. */
function path(ring) {
  return ring.length ? `M ${ring.map(([x, y]) => `${number(x)} ${number(y)}`).join(' L ')} Z` : '';
}

/** Build caps and independent edge quads using one shared scale/lift transform. */
export function solidGeometry(rings, { cx, cy, lift = 0, scale = 1, bob = 0 }) {
  if (![cx, cy, lift, scale, bob].every(Number.isFinite)) throw new RangeError('Transform must be finite');
  const tops = [], walls = [];
  for (const ring of rings) {
    const base = ring.map(([x, y]) => [x, y - bob]);
    const top = ring.map(([x, y]) => [(x - cx) * scale + cx, (y - cy) * scale + cy - lift - bob]);
    tops.push(path(top));
    if (lift === 0 && scale === 1) continue;
    for (let i = 0; i < ring.length; i++) {
      const next = (i + 1) % ring.length;
      const quad = [base[i], base[next], top[next], top[i]];
      // These are opaque faces, not oriented shell boundaries. Opposite
      // winding would cancel overlapping front/back faces under nonzero fill.
      const [ox, oy] = quad[0];
      const area = quad.reduce((sum, [x, y], j) => {
        const [nx, ny] = quad[(j + 1) % quad.length];
        return sum + (x - ox) * (ny - oy) - (nx - ox) * (y - oy);
      }, 0);
      walls.push(path(area < 0 ? quad.reverse() : quad));
    }
  }
  return { topD: tops.filter(Boolean).join(' '), wallD: walls.join(' ') };
}

/** Even/odd point containment for simple rings. */
function contains(ring, [x, y]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

/** Find an interior mainland anchor; nested rings use even/odd hole semantics.
 * Assumes simple, nonintersecting rings. Degenerate input returns a finite point.
 */
export function interiorAnchor(rings) {
  const valid = rings.filter(ring => ring.length && ring.every(p => p.length === 2 && p.every(Number.isFinite)));
  let main = [], largest = -1;
  for (const ring of valid) {
    const [ox, oy] = ring[0];
    let area = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = ring[i], [nx, ny] = ring[(i + 1) % ring.length];
      area += (x - ox) * (ny - oy) - (nx - ox) * (y - oy);
    }
    if (Math.abs(area) > largest) { main = ring; largest = Math.abs(area); }
  }
  if (!main.length) return { x: 0, y: 0 };
  const nested = valid.filter(ring => ring === main || ring.every(point => contains(main, point)));
  const levels = [...new Set(nested.flatMap(ring => ring.map(p => p[1])))].sort((a, b) => a - b);
  const minY = levels[0], maxY = levels.at(-1);
  const slices = Array.from({ length: 15 }, (_, i) => minY + (maxY - minY) * (i + 0.5) / 15);
  // Vertex-band midpoints guarantee a scan through even a very thin interior.
  for (let i = 1; i < levels.length; i++) slices.push(levels[i - 1] / 2 + levels[i] / 2);
  let best = { x: main[0][0], y: main[0][1] }, width = 0;
  for (const y of slices) {
    if (levels.includes(y)) continue;
    const crossings = [];
    for (const ring of nested) {
      for (let i = 0; i < ring.length; i++) {
        const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
        if ((ay > y) !== (by > y)) crossings.push(ax + (y - ay) / (by - ay) * (bx - ax));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const span = crossings[i + 1] - crossings[i];
      const x = crossings[i] / 2 + crossings[i + 1] / 2;
      if (span > width && Number.isFinite(x) && Number.isFinite(y)) {
        width = span;
        best = { x, y };
      }
    }
  }
  return best;
}
