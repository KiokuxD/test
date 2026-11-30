let libraryPromise;

function defaultLoader() {
  if (!libraryPromise) {
    libraryPromise = Promise.all([
      new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'vendor/maplibre/maplibre-gl.css';
        link.onload = resolve;
        link.onerror = () => reject(new Error('Local MapLibre stylesheet unavailable'));
        document.head.appendChild(link);
      }),
      new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'vendor/maplibre/maplibre-gl.js';
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Local MapLibre library unavailable'));
        document.head.appendChild(script);
      })
    ]).then(() => window.maplibregl);
  }
  return libraryPromise;
}

/** Scroll owns scheduling. whenReady() waits for MapLibre's real load event. */
export function createStreetMapController({
  container, loadLibrary = defaultLoader, styleUrl = 'https://tiles.openfreemap.org/styles/liberty',
  createModelLayer = null, onReady = () => {}
}) {
  const doc = container.ownerDocument, view = doc.defaultView || globalThis.window;
  // MapLibre owns an initially empty child; the loading/error status stays outside it.
  const canvas = doc.createElement('div');
  canvas.className = 'street-map__canvas';
  canvas.setAttribute('role', 'region');
  canvas.setAttribute('aria-label', 'Street map of Bạc Liêu');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
  const message = doc.createElement('p');
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');
  message.className = 'street-map__status';
  Object.assign(message.style, {
    position: 'absolute', top: '1rem', left: '1rem', right: '1rem', zIndex: '1000',
    padding: '0.75rem', margin: '0', background: '#F4F1EA', color: '#15212A', pointerEvents: 'none'
  });
  message.hidden = true;
  container.appendChild(canvas);
  container.appendChild(message);
  let progress = 0, disposed = false, loaded = false, map, marker, library, pending, readyPromise, resolveReady;
  let state = 'idle', error = null, camera = null, viewUpdates = 0;
  let modelLayer, fallbackImage;
  let registeredCamera, journeyCamera = null;
  let preloading = false, preloadPromise, resolvePreload, preloadSignal;
  const failedTiles = new Set();
  let resolveDisposed;
  const disposedPromise = new Promise(resolve => { resolveDisposed = resolve; });
  container.hidden = true;
  container.inert = true;

  function showStatus(next, text = '') {
    state = next;
    message.textContent = text;
    message.hidden = !text;
  }
  function settleReady(value) {
    resolveReady?.(value);
    resolveReady = undefined;
  }
  function settlePreload(value) {
    preloading = false;
    preloadSignal?.removeEventListener('abort', cancelPreload);
    resolvePreload?.(value); resolvePreload = undefined;
  }
  function cancelPreload() { settlePreload(false); }
  function resize() {
    if (!disposed && map && (progress > 0 || preloading)) map.resize();
  }
  function clearMap() {
    view?.removeEventListener('resize', resize);
    map?.off('load', onLoad);
    map?.off('error', onMapError);
    map?.off('idle', onIdle);
    map?.off('webglcontextrestored', onContextRestored);
    failedTiles.clear();
    marker?.remove();
    map?.remove();
    modelLayer = fallbackImage = undefined;
    map = marker = undefined;
    loaded = false;
  }
  function fail(reason) {
    if (disposed) return false;
    error = String(reason?.message || reason);
    clearMap();
    showStatus('error', 'Street map unavailable. Please check your connection and reload.');
    settleReady(false);
    settlePreload(false);
    return false;
  }
  function onMapError(event) {
    if (disposed || !map) return;
    if (event?.tile) failedTiles.add(event.tile);
    error = String(event?.error?.message || 'Map data unavailable');
    showStatus('error', 'Street map data unavailable. Please check your connection and reload.');
    settleReady(false);
    settlePreload(false);
  }
  function onIdle() {
    // MapLibre 5 counts errored tiles as settled in areTilesLoaded().
    if (!disposed && map && loaded && state === 'error' && map.isStyleLoaded()
      && map.areTilesLoaded() && ![...failedTiles].some(tile => tile.state === 'errored')) onLoad();
  }
  function onContextRestored() {
    const previous = map;
    // MapLibre 5.6 retains stale tile buffers after restoration. Rebuild after
    // all canvas restore listeners run, preserving scroll and deferred entry.
    Promise.resolve().then(() => {
      if (disposed || map !== previous) return;
      settleReady(false);
      clearMap();
      showStatus('loaded');
      try { initialize(); } catch (reason) { fail(reason); }
    });
  }
  function setCamera(force = false) {
    const t = progress * progress * (3 - 2 * progress);
    const next = journeyCamera || registeredCamera || { lat: 9.28409, lng: 105.72370, zoom: 13 + 6.75 * t, pitch: 48 * t };
    const changed = force || !camera || Math.abs(next.zoom - camera.zoom) > 0.0001
      || Math.abs(next.lat - camera.lat) > 0.0000001 || Math.abs(next.lng - camera.lng) > 0.0000001 || Math.abs(next.pitch - camera.pitch) > 0.0001
      || (next.bearing || 0) !== (camera.bearing || 0)
      || ['top','right','bottom','left'].some(side => (next.padding?.[side] || 0) !== (camera.padding?.[side] || 0));
    if (!loaded || !progress || !changed) return false;
    map.jumpTo({ center: [next.lng, next.lat], zoom: next.zoom, pitch: next.pitch, bearing: next.bearing || 0,
      ...(next.padding ? {padding:next.padding} : camera?.padding ? {padding:{top:0,right:0,bottom:0,left:0}} : {}) });
    camera = next;
    viewUpdates++;
    return true;
  }
  function onLoad() {
    if (disposed || !map) return;
    const firstLoad = !loaded;
    loaded = true;
    try {
      if (firstLoad) setCamera(true);
      if (createModelLayer && !modelLayer) {
        try {
          modelLayer = createModelLayer({ library, isVisible: () => !disposed && (preloading || !container.hidden),
            onReady: () => { if (!disposed && fallbackImage) fallbackImage.hidden = true; settlePreload(true); },
            onError: () => { if (!disposed && fallbackImage) fallbackImage.hidden = false; settlePreload(false); } });
          map.addLayer(modelLayer);
        } catch { modelLayer?.onRemove?.(); settlePreload(false); }
      } else if (!createModelLayer) settlePreload(true);
      error = null;
      failedTiles.clear();
      showStatus('ready');
      settleReady(true);
      onReady();
    } catch (reason) { fail(reason); }
  }
  function initialize() {
    if (disposed || (!progress && !preloading) || map || !library || state === 'error') return Boolean(map);
    showStatus('loading', 'Loading street map…');
    readyPromise = new Promise(resolve => { resolveReady = resolve; });
    const t = progress * progress * (3 - 2 * progress);
    camera = journeyCamera || registeredCamera || { lat: 9.28409, lng: 105.72370, zoom: 13 + 6.75 * t, pitch: 48 * t };
    map = new library.Map({
      container: canvas, style: styleUrl, center: [camera.lng, camera.lat], zoom: camera.zoom,
      interactive: false, attributionControl: true,
      pixelRatio: Math.min(view?.devicePixelRatio || 1, 1.5), maxTileCacheSize: 48,
      fadeDuration: 0, renderWorldCopies: false, pitch: camera.pitch, bearing: camera.bearing || 0,
      canvasContextAttributes: { antialias: true }, trackResize: false
    });
    map.on('load', onLoad);
    map.on('error', onMapError);
    map.on('idle', onIdle);
    map.on('webglcontextrestored', onContextRestored);
    const dot = doc.createElement('div');
    dot.className = 'street-map__marker';
    fallbackImage = dot;
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', 'House of the Prince of Bạc Liêu');
    marker = new library.Marker({ element: dot, anchor: 'bottom' });
    marker.setLngLat([105.72370, 9.28409]).addTo(map);
    view?.addEventListener('resize', resize);
    resize();
    return true;
  }
  function startLoading() {
    showStatus('loading', 'Loading street map…');
    try {
      pending = Promise.resolve(loadLibrary()).then(value => {
        if (disposed) return false;
        if (!value || typeof value.Map !== 'function' || typeof value.Marker !== 'function') {
          throw new Error('MapLibre did not load');
        }
        library = value;
        showStatus('loaded');
        return initialize();
      }).catch(fail);
    } catch (reason) { pending = Promise.resolve(fail(reason)); }
  }
  return {
    getMapContext() { return !disposed && loaded && map ? { map, library } : null; },
    setJourneyCamera(next, force = false) {
      if (disposed) return false;
      if (next && !['lng', 'lat', 'zoom', 'pitch'].every(key => Number.isFinite(next[key]))) {
        throw new RangeError('Journey camera must be finite');
      }
      journeyCamera = next ? { ...next } : null;
      return setCamera(force);
    },
    preload(signal) {
      if (disposed || signal?.aborted) return Promise.resolve(false);
      if (preloadPromise) return preloadPromise;
      preloading = true; preloadSignal = signal;
      preloadPromise = new Promise(resolve => { resolvePreload = resolve; });
      signal?.addEventListener('abort', cancelPreload, { once: true });
      if (!pending) startLoading();
      else try {
        initialize();
        if (state === 'error' || modelLayer?.diagnostics?.().status === 'fallback') settlePreload(false);
        else if (modelLayer?.diagnostics?.().status === 'ready') settlePreload(true);
      } catch (reason) { fail(reason); }
      return preloadPromise;
    },
    update(value, registration = null) {
      if (disposed) return false;
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
        throw new RangeError('progress must be between 0 and 1');
      }
      const wasHidden = container.hidden;
      registeredCamera = registration;
      progress = value;
      container.hidden = value === 0;
      container.inert = value === 0;
      if (!value) {
        if (map && !wasHidden) map.stop();
        return false;
      }
      if (!pending) { startLoading(); return false; }
      try {
        if (!map) return initialize();
        if (wasHidden) resize();
        return setCamera();
      } catch (reason) { return fail(reason); }
    },
    whenReady() {
      const readiness = (pending || Promise.resolve()).then(() => readyPromise || false)
        .then(() => !disposed && loaded && state === 'ready');
      return Promise.race([readiness, disposedPromise]);
    },
    diagnostics() {
      return { progress, status: state, initialized: Boolean(map), loaded, disposed, preloading,
        camera: camera ? { ...camera } : null, viewUpdates, error,
        model: modelLayer?.diagnostics?.() || null };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clearMap();
      library = undefined;
      container.hidden = true;
      container.inert = true;
      showStatus('disposed');
      settleReady(false);
      settlePreload(false);
      resolveDisposed(false);
      canvas.remove();
      message.remove();
    }
  };
}
