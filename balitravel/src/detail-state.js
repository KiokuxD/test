// Affine convention: x' = a*x + c*y + e; y' = b*x + d*y + f.
function matrix(value) {
  if (!value || !['a', 'b', 'c', 'd', 'e', 'f'].every(k => Number.isFinite(value[k])))
    throw new RangeError('Expected a finite affine matrix');
  const det = value.a * value.d - value.b * value.c;
  if (!Number.isFinite(det) || det === 0) throw new RangeError('Singular affine matrix');
  return value;
}

function point(m, p) {
  if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite))
    throw new RangeError('Expected a finite [x, y] point');
  const result = [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f];
  if (!result.every(Number.isFinite)) throw new RangeError('Nonfinite transformed point');
  return result;
}

/** Pure four-corner screen bounds; CTM must map local units to CSS pixels. */
export function screenBounds(box, ctm) {
  matrix(ctm);
  if (!box || !['x', 'y', 'width', 'height'].every(k => Number.isFinite(box[k])) ||
      box.width < 0 || box.height < 0) throw new RangeError('Invalid bounding box');
  const { x, y, width: w, height: h } = box;
  const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(p => point(ctm, p));
  const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  if (![width, height].every(Number.isFinite)) throw new RangeError('Nonfinite screen bounds');
  return { left, top, width, height, cx: left + width / 2, cy: top + height / 2 };
}

/**
 * Computes inverse(detailCTM)*sourceCTM; apply matrix to the detail silhouette.
 * Both silhouettes must share projection/local coordinates. Ordered corresponding
 * points verify shape agreement independently of their bounding boxes. This is
 * a sample-based gate, not a proof of unsampled coastline/topology compatibility.
 */
export function registerSilhouettes({ sourceCTM, detailCTM, sourcePoints, detailPoints }) {
  const s = matrix(sourceCTM), d = matrix(detailCTM);
  if (!Array.isArray(sourcePoints) || !Array.isArray(detailPoints) || sourcePoints.length < 3 ||
      sourcePoints.length !== detailPoints.length) throw new RangeError('Need corresponding silhouette points');
  const det = d.a * d.d - d.b * d.c;
  const result = matrix({
    a: (d.d * s.a - d.c * s.b) / det,
    b: (d.a * s.b - d.b * s.a) / det,
    c: (d.d * s.c - d.c * s.d) / det,
    d: (d.a * s.d - d.b * s.c) / det,
    e: (d.d * (s.e - d.e) - d.c * (s.f - d.f)) / det,
    f: (d.a * (s.f - d.f) - d.b * (s.e - d.e)) / det
  });
  let maxError = 0;
  for (let i = 0; i < sourcePoints.length; i++) {
    const a = point(s, sourcePoints[i]), b = point(d, point(result, detailPoints[i]));
    maxError = Math.max(maxError, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  if (!Number.isFinite(maxError)) throw new RangeError('Nonfinite registration error');
  return { matrix: result, maxError, aligned: maxError <= 1 };
}

/** No DOM, animation handles, effects or loops are stored in state. */
export function createDetailState({ reducedMotion = false } = {}) {
  if (typeof reducedMotion !== 'boolean') throw new TypeError('reducedMotion must be boolean');
  return { phase: 'PHASE_1_OVERVIEW', progress: 0, reducedMotion, generation: 0 };
}

/** Completion events entered/exited require the generation captured at enter/out. */
export function reduceDetailState(state, event) {
  const phase = state.phase;
  if (event.type === 'progress') {
    if (!Number.isFinite(event.progress) || event.progress < 0 || event.progress > 1)
      throw new RangeError('progress must be between 0 and 1');
    const next = event.progress === state.progress ? state : { ...state, progress: event.progress };
    return event.progress < 0.8 ? reduceDetailState(next, { type: 'reverse' }) : next;
  }
  if (event.type === 'enter' && phase === 'PHASE_1_OVERVIEW' && state.progress >= 0.8)
    return { ...state, generation: state.generation + 1,
      phase: state.reducedMotion ? 'P2_OVERVIEW_IDLE' : 'P2_TRANSITION_IN' };
  if (['back', 'exit', 'reverse'].includes(event.type) &&
      phase !== 'PHASE_1_OVERVIEW' && phase !== 'P2_TRANSITION_OUT')
    return { ...state, generation: state.generation + 1,
      phase: state.reducedMotion ? 'PHASE_1_OVERVIEW' : 'P2_TRANSITION_OUT' };
  if (event.type === 'entered' && phase === 'P2_TRANSITION_IN' && event.generation === state.generation)
    return { ...state, phase: 'P2_OVERVIEW_IDLE' };
  if (event.type === 'exited' && phase === 'P2_TRANSITION_OUT' && event.generation === state.generation)
    return { ...state, phase: 'PHASE_1_OVERVIEW' };
  return state;
}
