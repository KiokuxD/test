import { chooseSprite, mergeVisited } from './journey-math.js?v=20261130-coastal-user-sky';
import { poseAt, routeGeoJSON, visitedGeoJSON } from './journey-geometry.js?v=20261130-coastal-user-sky';

// Temporary top-view fixture, not the final perspective sprite artwork.
// Every direction shares the same design, 64px canvas and center pivot.
const svgImage = body => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(body)}`;
const carImages = Array.from({ length: 8 }, (_, index) => svgImage(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="rotate(${index * 45} 32 32)">
  <ellipse cx="32" cy="34" rx="15" ry="22" fill="#234d4b" opacity=".16"/>
  <path d="M19 19h5v10h-5zm21 0h5v10h-5zM19 38h5v10h-5zm21 0h5v10h-5z" fill="#24383c"/>
  <rect x="22" y="11" width="20" height="42" rx="7" fill="#d77845" stroke="#6f3f31" stroke-width="2"/>
  <path d="m25 22 2-5h10l2 5v5H25zm0 17h14v7H25z" fill="#c3dedc" stroke="#305f5c"/>
  <rect x="26" y="28" width="12" height="10" rx="2" fill="#f6e2bd"/>
  <path d="M25 13h4v3h-4zm10 0h4v3h-4z" fill="#fff6d7"/>
  <path d="M25 49h4v3h-4zm10 0h4v3h-4z" fill="#a24135"/></g></svg>`));
const windImage = svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48">
  <path d="M32 17v28M32 17 29 2M32 17l17 5M32 17 20 30" fill="none" stroke="#305f5c" stroke-width="3"/>
  <circle cx="32" cy="17" r="3" fill="#d77845"/><path d="M6 40h52" stroke="#abc9c2" stroke-width="2"/></svg>`);
const cloudImage = svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 100">
  <path d="M31 82C4 82 2 46 25 42C20 15 54 7 68 25C81 2 119 12 117 39C150 33 160 76 131 82Z"
  fill="#f7fbfa" stroke="#91aaa5" stroke-width="2"/><path d="M47 56h23m16 0h20" stroke="#cadbd6" stroke-width="3" stroke-linecap="round"/></svg>`);
const npcImage = svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48">
  <circle cx="20" cy="11" r="8" fill="#e5b08b" stroke="#6f3f31" stroke-width="2"/>
  <path d="M9 44V31C9 17 31 17 31 31V44M13 44h14" fill="#305f5c" stroke="#234d4b" stroke-width="3" stroke-linecap="round"/></svg>`);

/** Pure presentation on the caller's loaded map; state, camera and clock belong to main. */
export function createJourneyMapView({ map, library, route, onNpc, onCloud, onArticle, onFood }) {
  const doc = map.getContainer().ownerDocument, markers = [], listeners = [];
  const motion = doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const originalPaint = [], styleLayers = map.getStyle?.().layers || [];
  // Change only existing Liberty colors. Its road geometry, labels and extrusion stay owned by Liberty.
  const colors = {
    background: { 'background-color': '#eef0e3' },
    landuse_residential: { 'fill-color': '#e8e9da' },
    landcover_wood: { 'fill-color': '#abc598' }, landcover_grass: { 'fill-color': '#bad0aa' },
    park: { 'fill-color': '#cbdab9', 'fill-outline-color': '#afc59d' },
    water: { 'fill-color': '#9ec9df' },
    building: { 'fill-color': '#d6cbb8', 'fill-outline-color': '#b8ac98' }
  };
  for (const layer of styleLayers) {
    let paint = colors[layer.id];
    if (/^waterway_(tunnel|river|other)$/.test(layer.id)) paint = { 'line-color': '#8fbab5' };
    if (layer.type === 'line' && /^road_(motorway(_link)?|link|minor|service_track|secondary_tertiary|trunk_primary)(_casing)?$/.test(layer.id)) {
      paint = { 'line-color': layer.id.endsWith('_casing') ? '#b9b6a2' : '#fff9e9' };
    }
    for (const [property, color] of Object.entries(paint || {})) {
      if (!Object.hasOwn(layer.paint || {}, property)) continue;
      originalPaint.push([layer.id, property, map.getPaintProperty(layer.id, property)]);
      map.setPaintProperty(layer.id, property, color);
    }
  }
  const beforeLabel = styleLayers.find(layer => layer.type === 'symbol')?.id;
  let disposed = false, previousFrame = null, previousScene = null;
  let lastCarLngLat = null, lastNpcLngLat = null, lastNpcOffset = null;
  const coverage = visited => Object.fromEntries(route.edges.map(edge => [edge.id,
    (visited?.[edge.id] || []).reduce((union, [a, b]) => mergeVisited(union,
      [Math.max(0, Math.min(edge.length, a)), Math.max(0, Math.min(edge.length, b))]), [])]));
  let coverageKey = JSON.stringify(coverage({}));
  map.addSource('journey-route', { type: 'geojson', data: routeGeoJSON(route) });
  map.addSource('journey-trail', { type: 'geojson', data: visitedGeoJSON(route, {}) });
  const routeLayers = [
    ['journey-route-casing', 'journey-route', '#587b70', 8, .72],
    ['journey-route', 'journey-route', '#f3edd9', 5, .95],
    ['journey-trail-casing', 'journey-trail', '#fff8e9', 8, 1],
    ['journey-trail', 'journey-trail', '#d77845', 4.5, 1]
  ];
  for (const [id, source, color, width, opacity] of routeLayers) map.addLayer({ id, type: 'line', source,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': width, 'line-opacity': opacity } }, beforeLabel);

  function marker(name, label, position, callback, button = true) {
    const element = doc.createElement(button ? 'button' : 'div');
    element.className = `journey-marker journey-marker--${name}`;
    element.dataset.journeyMarker = name; element.hidden = true;
    element.dataset.depth = name === 'cloud' ? '5' : ['car', 'npc'].includes(name) ? '3' : '4';
    element.setAttribute('aria-label', label);
    if (button) {
      element.type = 'button'; element.textContent = label;
      const click = event => { event.stopPropagation(); if (!disposed && !element.hidden && !element.disabled) callback?.(); };
      element.addEventListener('click', click); listeners.push(() => element.removeEventListener('click', click));
    } else element.setAttribute('role', 'img');
    const item = new library.Marker({ element, anchor: 'center', rotation: 0,
      rotationAlignment: 'viewport', pitchAlignment: 'viewport' });
    item.setLngLat(position).addTo(map); markers.push(item);
    return { element, item };
  }
  function image(parent, src, width, height) {
    const element = doc.createElement('img'); element.alt = ''; element.width = width; element.height = height;
    element.setAttribute('aria-hidden', 'true');
    element.src = src; element.draggable = false; parent.appendChild(element); return element;
  }
  const routeEnd = poseAt(route, route.length).lngLat, end = route.destination?.lngLat ?? routeEnd;
  const detachedDestination = route.directArrival && end.some((value, index) => Math.abs(value - routeEnd[index]) > 1e-10);
  const meeting = route.meetingM ?? route.length * .9;
  let routeHidden = false;
  const car = marker('car', 'Placeholder car illustration — top view', poseAt(route, 0).lngLat, null, false);
  const carImage = image(car.element, carImages[0], 64, 64);
  const npc = route.directArrival ? null : marker('npc', 'Talk to the mysterious guide', poseAt(route, meeting).lngLat, onNpc);
  let lastNpcLabel = '?????';
  const npcLabel = npc ? doc.createElement('span') : null;
  if (npc) {
    npc.element.textContent = '';
    npcLabel.textContent = lastNpcLabel; npc.element.appendChild(npcLabel);
    image(npc.element, npcImage, 40, 48);
  }
  const cloud = route.directArrival ? null : marker('cloud', 'Clear the cloud to explore', end, onCloud);
  if (cloud) {
    cloud.element.textContent = ''; const cloudFigure = image(cloud.element, cloudImage, 144, 92);
    function finishCloud(event) {
      if (event && event.animationName !== 'journey-cloud-depart') return;
      if (cloud.element.dataset.reveal === 'departing') {
        cloud.element.hidden = true; cloud.element.dataset.reveal = 'hidden';
      }
    }
    for (const name of ['animationend', 'animationcancel']) {
      cloudFigure.addEventListener(name, finishCloud);
      listeners.push(() => cloudFigure.removeEventListener(name, finishCloud));
    }
    const syncMotion = () => { if (motion?.matches) finishCloud(); };
    motion?.addEventListener?.('change', syncMotion);
    listeners.push(() => motion?.removeEventListener?.('change', syncMotion));
  }
  const article = marker('article', 'Open the wind farm article', end, onArticle);
  article.element.textContent = ''; article.element.dataset.discovered = 'false';
  const articleCard = doc.createElement('span'); articleCard.className = 'journey-marker__card';
  articleCard.dataset.depth = '4'; articleCard.hidden = true; article.element.appendChild(articleCard);
  const articleLabel = doc.createElement('span'); articleLabel.textContent = 'Wind farm · Placeholder image';
  articleLabel.hidden = true; articleCard.appendChild(articleLabel);
  const articleImage = image(articleCard, windImage, 64, 48); articleImage.hidden = true;
  const food = typeof onFood === 'function'
    ? marker('food', 'Visit the demo restaurant', poseAt(route, route.length * .45).lngLat, onFood) : null;

  function render({ pose, visited, scene, discovered, bodyBearing }) {
    if (disposed) return;
    const hideRoute = Boolean(detachedDestination && ['cloud', 'revealed'].includes(scene));
    if (hideRoute !== routeHidden) {
      for (const [id] of routeLayers) map.setLayoutProperty(id, 'visibility', hideRoute ? 'none' : 'visible');
      routeHidden = hideRoute;
    }
    const nextCoverage = coverage(visited), nextKey = JSON.stringify(nextCoverage);
    if (nextKey !== coverageKey) {
      map.getSource('journey-trail').setData(visitedGeoJSON(route, nextCoverage)); coverageKey = nextKey;
    }
    if (!lastCarLngLat || pose.lngLat[0] !== lastCarLngLat[0] || pose.lngLat[1] !== lastCarLngLat[1]) {
      car.item.setLngLat(pose.lngLat); lastCarLngLat = [...pose.lngLat];
    }
    car.element.hidden = Boolean(route.directArrival && ['cloud', 'revealed'].includes(scene));
    const frame = chooseSprite(bodyBearing ?? pose.tangentBearing, map.getBearing(), previousFrame);
    if (frame !== previousFrame) { carImage.src = carImages[frame]; car.element.dataset.frame = String(frame); }
    previousFrame = frame;
    if (npc) {
      npc.element.hidden = !['meeting', 'dialogue', 'guiding'].includes(scene);
      npc.element.dataset.scene = scene;
      const npcOffset = scene === 'guiding' ? 0 : 64;
      if (npcOffset !== lastNpcOffset) {
        npc.item.setOffset([npcOffset, 0]); lastNpcOffset = npcOffset;
      }
      let guideDistance = meeting;
      if (scene === 'guiding') {
        let distance = pose.offsetM;
        for (const edge of route.edges) { if (edge.id === pose.edgeId) break; distance += edge.length; }
        guideDistance = Math.min(route.length, Math.max(meeting, distance + Math.min(25, route.length * .02)));
      }
      const npcLngLat = poseAt(route, guideDistance).lngLat;
      if (!lastNpcLngLat || npcLngLat[0] !== lastNpcLngLat[0] || npcLngLat[1] !== lastNpcLngLat[1]) {
        npc.item.setLngLat(npcLngLat); lastNpcLngLat = [...npcLngLat];
      }
      const npcText = scene === 'guiding' ? 'Follow me' : '?????';
      if (npcText !== lastNpcLabel) { npcLabel.textContent = npcText; lastNpcLabel = npcText; }
    }
    if (cloud) {
      const showCloud = scene === 'cloud' && !discovered;
      if (showCloud) {
        cloud.element.hidden = false; cloud.element.dataset.reveal = 'waiting';
      } else if (previousScene === 'cloud' && scene === 'revealed' && !motion?.matches && !cloud.element.hidden) {
        cloud.element.dataset.reveal = 'departing';
      } else if (cloud.element.dataset.reveal !== 'departing' || scene !== 'revealed' || motion?.matches) {
        cloud.element.hidden = true; cloud.element.dataset.reveal = 'hidden';
      }
      cloud.element.disabled = cloud.element.inert = !showCloud;
      cloud.element.setAttribute('aria-hidden', String(!showCloud));
    }
    article.element.hidden = scene !== 'revealed' && !discovered;
    article.element.dataset.discovered = String(Boolean(discovered));
    article.element.setAttribute('aria-label', `Open the wind farm article${discovered ? ' — Placeholder image' : ''}`);
    articleCard.hidden = articleLabel.hidden = articleImage.hidden = !discovered;
    if (food) food.element.hidden = scene !== 'travel';
    previousScene = scene;
  }
  function dispose() {
    if (disposed) return;
    disposed = true; listeners.forEach(remove => remove());
    // The street controller may already have removed this map during context recovery.
    for (const item of markers) { try { item.remove(); } catch { /* Marker already detached with old map. */ } }
    for (const [id] of [...routeLayers].reverse()) {
      try { if (map.getLayer(id)) map.removeLayer(id); } catch { /* Old style may already be gone. */ }
    }
    for (const id of ['journey-trail', 'journey-route']) {
      try { if (map.getSource(id)) map.removeSource(id); } catch { /* Old style may already be gone. */ }
    }
    for (const [id, property, value] of originalPaint) {
      try { if (map.getLayer(id)) map.setPaintProperty(id, property, value); } catch { /* Map was already torn down. */ }
    }
  }
  return { render, dispose };
}
