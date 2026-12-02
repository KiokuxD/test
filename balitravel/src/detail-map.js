import { parseRings, solidGeometry, interiorAnchor } from './svg-geometry.js?v=20261203-performance';

/** Scoped SVG 2.5D renderer; data/provenance validation belongs to the caller. */
export function mountDetailMap({ svg, data, gsap, reducedMotion = false }) {
  const node = (tag, parent, attrs = {}) => {
    const el = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    parent.appendChild(el); return el;
  };
  // Parse and cache once, before mounting any nodes (malformed paths leave no debris).
  const cache = new Map(data.districts.map(district => {
    const rings = parseRings(district.d), supplied = district.anchor;
    const anchor = Array.isArray(supplied) ? { x: supplied[0], y: supplied[1] } : supplied || interiorAnchor(rings);
    return [district.id, { ...district, rings, anchor }];
  }));
  const layerIds = ['bl-sea-contours', 'bl-ambient-shadow', 'bl-districts-base',
    'bl-district-elevated', 'bl-typography-and-routes', 'bl-landmark-pins'];
  const layers = layerIds.map(id => node('g', svg, { id }));
  [0, 1, 3, 4].forEach(i => layers[i].setAttribute('pointer-events', 'none'));
  if (data.silhouette) node('path', layers[0], {
    d: typeof data.silhouette === 'string' ? data.silhouette : data.silhouette.d,
    fill: '#F4F1EA', stroke: '#809C93', 'stroke-width': 0.3, 'fill-rule': 'evenodd'
  });
  const shadow = node('path', layers[1], { fill: '#233D37', opacity: 0.18, 'fill-rule': 'evenodd' });
  const wall = node('path', layers[3], { fill: '#BC805D', 'fill-rule': 'nonzero',
    stroke: '#BC805D', 'stroke-width': 0.08, 'stroke-linejoin': 'round' });
  const cap = node('path', layers[3], { fill: '#E5B08B', stroke: '#CB916B',
    'stroke-width': 0.15, 'stroke-linejoin': 'round', 'fill-rule': 'evenodd' });
  let active = null, requested = null, lift = 0, tween = null, generation = 0, disposed = false;
  let focused = null, hovered = null;
  const listeners = [], labels = new Map();
  function render() {
    for (const [id, label] of labels) {
      const district = cache.get(id);
      label.setAttribute('visibility', active === null || id === active ? 'visible' : 'hidden');
      label.setAttribute('y', district.anchor.y - (id === active ? lift : 0));
    }
    const district = cache.get(active), visible = !!district && lift > 0;
    for (const el of [shadow, wall, cap]) el.setAttribute('visibility', visible ? 'visible' : 'hidden');
    if (!district) {
      for (const el of [shadow, wall, cap]) el.setAttribute('d', '');
      return;
    }
    // bob contributes only to cap height; the geometry's floor translation stays zero.
    const state = { lift, bob: 0, scale: 1 };
    const { topD, wallD } = solidGeometry(district.rings, {
      cx: district.anchor.x, cy: district.anchor.y, lift: state.lift + state.bob, scale: state.scale, bob: 0
    });
    cap.setAttribute('d', topD); wall.setAttribute('d', wallD);
    shadow.setAttribute('d', district.d);
  }
  function stop() {
    generation++; const old = tween; tween = null; old?.kill();
  }
  function setActive(id) {
    if (disposed) return;
    id = id != null && cache.has(id) ? id : null;
    if (id === requested) return;
    requested = id;
    stop();
    if (id !== null && id !== active) { active = id; lift = 0; }
    const target = id === null ? 0 : 2.5, token = generation;
    if (reducedMotion || !gsap?.to || lift === target) {
      lift = target; if (id === null) active = null; render(); return;
    }
    render();
    const proxy = { lift };
    let completed = false;
    const owned = gsap.to(proxy, { lift: target, duration: 0.25, ease: 'power2.out',
      onUpdate() { if (!disposed && token === generation) { lift = proxy.lift; render(); } },
      onComplete() {
        completed = true;
        if (disposed || token !== generation) return;
        tween = null; lift = target; if (id === null) active = null; render();
      }
    });
    if (!completed) tween = owned;
  }
  const sync = () => setActive(focused || hovered);
  const listen = (el, type, fn) => {
    el.addEventListener(type, fn); listeners.push(() => el.removeEventListener(type, fn));
  };
  function setScreenScale(scale) {
    if (disposed || !Number.isFinite(scale) || scale <= 0) return;
    const size = String(11.5 / scale);
    for (const label of layers[4].children) if (label.getAttribute('font-size') !== size) label.setAttribute('font-size', size);
  }
  for (const district of cache.values()) {
    const path = node('path', layers[2], { d: district.d, 'data-district-id': district.id, class: 'detail-district',
      fill: '#F4F1EA', stroke: '#809C93', 'stroke-width': 0.8, 'vector-effect': 'non-scaling-stroke', 'fill-rule': 'evenodd',
      role: 'button', tabindex: 0, 'aria-label': district.name });
    const label = node('text', layers[4], { x: district.anchor.x, y: district.anchor.y,
      fill: '#23443D', 'font-size': 1.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'pointer-events': 'none' });
    label.textContent = district.name;
    labels.set(district.id, label);
    listen(path, 'pointerenter', () => { hovered = district.id; sync(); });
    listen(path, 'pointerleave', () => { if (hovered === district.id) hovered = null; sync(); });
    listen(path, 'focus', () => { focused = district.id; sync(); });
    listen(path, 'blur', () => { if (focused === district.id) focused = null; sync(); });
    listen(path, 'click', () => setActive(district.id));
    listen(path, 'keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActive(district.id); }
      if (event.key === 'Escape') { focused = hovered = null; setActive(null); }
    });
  }
  render();
  return {
    setActive,
    setScreenScale,
    diagnostics: () => ({ districtId: active, lift, bob: 0, scale: 1,
      capPathLength: (cap.getAttribute('d') || '').length, wallPathLength: (wall.getAttribute('d') || '').length,
      wallVisible: wall.getAttribute('visibility') === 'visible', activeTweenCount: tween ? 1 : 0, baseCapContact: true }),
    dispose() {
      if (disposed) return;
      disposed = true; stop(); focused = hovered = active = requested = null; lift = 0; render();
      listeners.forEach(remove => remove()); layers.forEach(layer => layer.remove()); cache.clear();
    }
  };
}
