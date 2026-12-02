import { createRoute, poseAt } from './journey-geometry.js?v=20261203-performance';
import { createJourneyModel, acceptsArticleMessage } from './journey-state.js?v=20261203-performance';
import { createJourneyMapView } from './journey-map-view.js?v=20261203-performance';
import { JOURNEY_FIXTURE } from './journey-fixture.js?v=20261203-performance';
import { sampleTransitDrive } from './journey-math.js?v=20261203-performance';
import { createCoastalScene } from './coastal-scene.js?v=20261203-performance';

const STORAGE_KEY = 'balitravel:journey:fixture:v1';
const MAP_UNAVAILABLE_NOTICE = 'The map is not ready. Return to the house and try again.';
const MAP_RENDER_TIMEOUT_NOTICE = 'The map is taking too long to display. Return to the house and try again.';

/** Mapped-road journey; uses the application's GSAP ticker and existing MapLibre instance. */
export function createJourneyController({ gsap, refs, street, onExit = () => {} }) {
  const doc = refs.chapter.ownerDocument, win = doc.defaultView;
  const admin = new URLSearchParams(win.location.search).get('admin') === '1';
  const route = createRoute(JOURNEY_FIXTURE);
  route.directArrival = true;
  route.meetingM = route.length;
  route.destination = JOURNEY_FIXTURE.destination;
  const roadSteps=JOURNEY_FIXTURE.metadata.routing.steps.map(step=>{
    const edge=route.edges.find(item=>item.coordinates.some(point=>point[0]===step.location[0]&&point[1]===step.location[1]));
    const index=edge?.coordinates.findIndex(point=>point[0]===step.location[0]&&point[1]===step.location[1]);
    return {...step,atM:edge?edge.startM+edge.cumulativeM[index]:Infinity};
  });
  try { win.localStorage.removeItem(STORAGE_KEY); } catch { /* Legacy progress is ignored even when storage is unavailable. */ }
  const model = createJourneyModel(route);
  let active = false, choosing = false, view, currentMap, pending;
  let touchY = null, cameraPose = null, notice = '', resetArmed = false;
  let previousOverflow = '';
  let renderedUI='';
  let followDirty = true;
  let transitRun = null;
  const outsideInert = new Map();
  let freeCamera = false, freePose = null;
  let coastalScene = null, coastalReady = false, coastalTarget = 0, coastalProgress = 0, coastalTime = 0;
  let coastalMapInert = null, coastalFocus = null, coastalDeadline = null, coastalMapPose = null;
  let coastalNeedsRender = true;
  const cameraHandlers = ['dragPan','scrollZoom','dragRotate','keyboard','doubleClickZoom','boxZoom','touchZoomRotate','touchPitch'];
  let motionTick={id:0,dt:0,before:0,after:0,simulationSeconds:0,maxStepOverrunM:0};
  const reduced = () => win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const entry = doc.createElement('button');
  entry.className = 'journey-entry'; entry.type = 'button'; entry.textContent = 'Explore further';
  refs.chapter.appendChild(entry);
  const ui = doc.createElement('section');
  ui.className = 'journey-ui'; ui.hidden = true; ui.setAttribute('aria-label', 'Explore Bạc Liêu');
  ui.lang = 'en';
  ui.setAttribute('data-lenis-prevent', '');
  const backArrow = '<button type="button" class="journey-back" data-action="exit" aria-label="Back to the house" title="Back to the house"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  ui.innerHTML = `<header class="journey-bar">${backArrow}
    ${admin ? '<nav class="journey-admin" aria-label="Map controls"><button data-action="camera" aria-pressed="false" hidden>Free camera</button><button data-action="auto" aria-pressed="false">Autopilot</button></nav>' : ''}</header>
    <section class="journey-coastal" hidden aria-label="Illustrative 3D view of Bạc Liêu Wind Farm"><div class="journey-coastal__canvas"></div>
      <section class="journey-coastal__intro" aria-labelledby="coastal-intro-title" tabindex="0">
        <p class="journey-eyebrow">BẠC LIÊU · THE COAST</p>
        <h2 id="coastal-intro-title">Bạc Liêu<br> Wind Farm</h2>
        <p class="journey-coastal__subtitle">Sea air. An open horizon.</p>
        <p>A long pier, white turbines and an open coastal horizon. Explore the view, then see photographs and the essentials for a visit.</p>
        <a class="journey-coastal__about" data-wind-about href="./articles/wind-farm/" target="_blank" rel="noopener noreferrer">About the wind farm <span aria-hidden="true">↗</span></a>
        <small>Illustrative 3D view · See the guide for visitor access.</small>
      </section>
      <p class="journey-coastal__hint">Scroll to step onto the pier · Scroll back to the map</p></section>
    ${admin ? `<section class="journey-choice" aria-labelledby="journey-choice-title" tabindex="-1">
      <p class="journey-eyebrow">CHOOSE YOUR JOURNEY</p><h2 id="journey-choice-title">From town to sea.</h2>
      <p>The Prince’s House → Bạc Liêu Wind Farm</p><p>A short transition takes you straight to the wind farm’s coastal viewpoint. No driving route or visitor entrance is implied. Your position is not saved.</p>
      <button data-action="start">Let’s go</button>
    </section><div class="journey-arrival" hidden></div>
    <footer class="journey-dock"><p class="journey-fixture-label" data-road-position>OSM roads · Placeholder artwork</p>
      <p data-prompt role="status" aria-live="polite"></p><div class="journey-actions">
      <button data-action="back" aria-label="Drive backward">Reverse</button><button data-action="forward" aria-label="Drive forward">Forward</button>
      <button data-action="coast" hidden>Step onto the pier</button><button data-action="scene" hidden></button><button data-action="reset">Start over</button></div>
      <small data-notice role="status"></small></footer>` : `<footer class="journey-dock" hidden>
      <small data-notice role="status"></small><button data-action="coast" hidden>Step onto the pier</button></footer>`}
    <section class="journey-transit" hidden tabindex="-1" aria-label="Traveling to the wind farm">
      ${backArrow}
      <p class="journey-eyebrow">THE PRINCE’S HOUSE · BẠC LIÊU WIND FARM</p><h2>A little drive toward the wind.</h2>
      <p class="journey-transit__caption" data-transit-status role="status">On our way to the wind farm…</p>
      <svg class="journey-transit__scene" viewBox="0 0 1000 370" role="img" aria-label="A black vintage car drives from the Prince’s House toward the wind farm, trailing light exhaust and sea breezes">
        <defs>
          <radialGradient id="transit-ground-shadow"><stop stop-color="#213d38" stop-opacity=".3"/><stop offset="1" stop-color="#213d38" stop-opacity="0"/></radialGradient>
          <linearGradient id="transit-sea" x2="0" y2="1"><stop stop-color="#e0eae2"/><stop offset="1" stop-color="#fff9ed"/></linearGradient>
          <filter id="transit-smoke-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
          <g id="transit-rotor" fill="#809e91"><path d="M0 0C-3-14-2-39 0-54C4-42 5-15 2-1Z"/><path d="M0 0C-3-14-2-39 0-54C4-42 5-15 2-1Z" transform="rotate(120)"/><path d="M0 0C-3-14-2-39 0-54C4-42 5-15 2-1Z" transform="rotate(240)"/><circle r="3.5" fill="#547c6d"/></g>
        </defs>
        <g data-transit-sea>
          <path d="M360 242Q640 220 1000 238V354H360Z" fill="url(#transit-sea)"/>
          <path d="M575 253h81m29 8h103m56-12h97M436 275h94m210 7h96m39-9h61" stroke="#b4cec2" fill="none" stroke-linecap="round"/>
          <circle cx="862" cy="97" r="41" fill="#ecd9ae" opacity=".38"/>
        </g>
        <g data-transit-origin fill="none" stroke="#a1b0a0" stroke-width="1.5" stroke-linejoin="round">
          <path d="M34 290V187h126v103M25 187h144M39 175h117l-14-18H55ZM47 201h100M47 241h100M88 201v89M43 290h115"/>
          <path d="M52 213h18v21H52Zm57 0h18v21h-18ZM52 253h18v30H52Zm57 0h18v30h-18Z" fill="#e4e7d7"/>
          <path d="M15 295h169M55 172v-10m90 10v-10"/>
        </g>
        <g data-transit-farm stroke="#78988b" stroke-width="1.7" fill="none">
          <path d="M835 283l2-125h5l3 125M910 286l2-87h3l3 87M942 285l1-63h3l2 63" fill="#a0b8a9" stroke="none"/>
          <g transform="translate(840 157)"><use data-transit-rotor href="#transit-rotor"/></g>
          <g transform="translate(914 198) scale(.7)"><use data-transit-rotor href="#transit-rotor"/></g>
          <g transform="translate(945 221) scale(.5)"><use data-transit-rotor href="#transit-rotor"/></g>
          <path d="M804 287h190M820 296h68m14 0h34" stroke="#b5c8b8"/>
        </g>
        <path d="M25 309H975" stroke="#c9d4c0" stroke-width="1.3"/>
        <g data-transit-smoke fill="#8d9b90" filter="url(#transit-smoke-soft)">${Array.from({length:8}, () => '<circle opacity="0"/>').join('')}</g>
        <g data-transit-wind fill="none" stroke="#94afa2" stroke-width="1.7" stroke-linecap="round">
          <path d="M-190-65h58q30 0 30-13t-21-8m-55 41h109q28 0 28-14M-152-23h70m-20-65h46"/>
        </g>
        <g data-transit-car aria-hidden="true">
          <ellipse cy="2" rx="166" ry="15" fill="url(#transit-ground-shadow)"/>
          <g fill="#29433d" opacity=".16"><ellipse cx="-98.7" cy="1" rx="22" ry="3"/><ellipse cx="94.5" cy="1" rx="23" ry="3"/></g>
          <g transform="translate(-98.7 -23.8) scale(.944444)"><g data-transit-wheel><image href="assets/journey-car-wheel.webp" x="-25.2" y="-25.2" width="50.4" height="50.4"/></g></g>
          <g transform="translate(94.5 -25.2)"><g data-transit-wheel><image href="assets/journey-car-wheel.webp" x="-25.2" y="-25.2" width="50.4" height="50.4"/></g></g>
          <g data-transit-body><image href="assets/journey-car-body.webp" x="-158.2" y="-156.8" width="316.4" height="163.8"/></g>
        </g>
      </svg><div class="journey-transit__legend" aria-hidden="true"><span>The Prince’s House</span><span>Bạc Liêu Wind Farm</span></div>
    </section>`;
  refs.detailPanel.appendChild(ui);
  const q = selector => ui.querySelector(selector);
  const button = name => q(`[data-action="${name}"]`);
  const transitPanels = [q('.journey-bar'), q('.journey-dock'), ...(admin ? [q('.journey-choice')] : [])];
  function hideCoast(dispose = false) {
    coastalTarget = coastalProgress = 0; coastalNeedsRender = true;
    coastalMapPose = null;
    if (q('.journey-coastal').contains?.(doc.activeElement)) button('exit').focus({preventScroll:true});
    q('.journey-coastal').hidden = true; delete ui.dataset.coastal;
    if (coastalMapInert !== null) refs.streetMap.inert = coastalMapInert;
    coastalMapInert = null;
    if (!dispose && coastalFocus?.isConnected && !coastalFocus.closest('[inert]') && !coastalFocus.disabled && coastalFocus.checkVisibility?.()) coastalFocus.focus({preventScroll:true});
    coastalFocus = null;
    if (dispose) { coastalDeadline?.kill(); coastalDeadline = null; coastalScene?.dispose(); coastalScene = null; coastalReady = false; coastalTime = 0; }
    renderedUI = '';
  }
  function moveCoast(target) {
    if (!active || choosing || transitRun || freeCamera || admin || !model.snapshot().arrived) return;
    coastalTarget = Math.max(0, Math.min(1, target));
    if (coastalTarget === 0 && coastalScene && !coastalReady) {
      hideCoast(true); notice = ''; draw(); return;
    }
    if (coastalTarget > 0 && !coastalScene) {
      const instance = createCoastalScene({host:q('.journey-coastal__canvas'),win});
      coastalScene = instance; notice = 'Preparing the coastal view…';
      coastalDeadline = gsap.delayedCall(8, () => {
        if (coastalScene !== instance || coastalReady) return;
        hideCoast(true); notice = 'The 3D view is taking too long to load. You can retry or return to the house.'; draw();
      });
      Promise.resolve(instance.ready).then(ready => {
        if (coastalScene !== instance || !active) return;
        coastalDeadline?.kill(); coastalDeadline = null;
        coastalReady = Boolean(ready);
        notice = ready ? '' : 'The 3D view is unavailable. You can still explore the map or return to the house.';
        if (!ready) { hideCoast(true); }
        draw();
      }, () => {
        if (coastalScene !== instance || !active) return;
        hideCoast(true); notice = 'The 3D view is unavailable. You can still return to the house.'; draw();
      });
    }
    renderedUI = ''; draw();
  }
  function tickCoast(dt) {
    if (!coastalReady) return false;
    if (coastalScene.hasError ? coastalScene.hasError() : coastalScene.diagnostics().errors?.length) {
      hideCoast(true); notice = 'The 3D view was interrupted. You can still use the map or return to the house.'; draw(); return false;
    }
    const previous = coastalProgress, still = reduced();
    const error = coastalTarget - coastalProgress;
    coastalProgress = Math.abs(error) < .001 ? coastalTarget : coastalProgress + error * (still ? 1 : -Math.expm1(-dt * 10));
    if (coastalProgress === 0) { if (coastalMapPose) { hideCoast(); draw(); } return false; }
    coastalMapPose ||= {...cameraPose};
    const mapProgress = Math.min(1, coastalProgress / .45), eased = mapProgress * mapProgress * (3 - 2 * mapProgress);
    cameraPose = {...coastalMapPose, zoom:coastalMapPose.zoom+(18.2-coastalMapPose.zoom)*eased,
      pitch:coastalMapPose.pitch+(60-coastalMapPose.pitch)*eased};
    if (previous !== coastalProgress || coastalNeedsRender) street.setJourneyCamera(cameraPose);
    const sceneProgress = Math.max(0, (coastalProgress - .45) / .55);
    if (sceneProgress === 0) {
      if (q('.journey-coastal').contains?.(doc.activeElement)) button('exit').focus({preventScroll:true});
      q('.journey-coastal').hidden = true; delete ui.dataset.coastal;
      if (coastalMapInert !== null) refs.streetMap.inert = coastalMapInert;
      coastalMapInert = null;
      coastalNeedsRender = false;
      return true;
    }
    q('.journey-coastal').hidden = false; ui.dataset.coastal = 'true';
    if (coastalMapInert === null) {
      if (refs.streetMap.contains?.(doc.activeElement)) { coastalFocus = doc.activeElement; button('exit').focus({preventScroll:true}); }
      coastalMapInert = refs.streetMap.inert; refs.streetMap.inert = true; coastalScene.resize();
    }
    q('.journey-coastal').style.opacity = String(still ? 1 : Math.min(1, sceneProgress * 6));
    coastalTime += dt;
    if (!still || coastalNeedsRender || previous !== coastalProgress) {
      coastalScene.render({progress:sceneProgress,time:coastalTime,reducedMotion:still}); coastalNeedsRender = false;
    }
    return true;
  }
  if (admin) {
    entry.textContent = 'Inspect map · Admin';
    q('.journey-choice .journey-eyebrow').textContent = 'ADMIN · MAP INSPECTION · NOT SAVED';
  }
  const transit = q('.journey-transit'), transitCar = q('[data-transit-car]');
  const transitBody = q('[data-transit-body]'), transitWind = q('[data-transit-wind]');
  const transitWheels = [...ui.querySelectorAll('[data-transit-wheel]')];
  const transitSmoke = [...ui.querySelectorAll('[data-transit-smoke] circle')];
  const transitRotors = [...ui.querySelectorAll('[data-transit-rotor]')];
  const transitOrigin = q('[data-transit-origin]'), transitSea = q('[data-transit-sea]'), transitFarm = q('[data-transit-farm]');
  // Predecode once at chapter creation; a failed image keeps the journey's Exit usable.
  const transitArtwork = Promise.all(['body','wheel'].map(part => {
    const image = new win.Image(); image.src = `assets/journey-car-${part}.webp`;
    return image.decode().then(() => true, () => false);
  }));
  function paintTransit(progress) {
    const frame = sampleTransitDrive(progress, reduced());
    const returning = transitRun?.direction === 'return', landscape = returning ? 1 - frame.landscape : frame.landscape;
    transitCar.setAttribute('transform', `translate(${returning ? 760 - frame.distance : 190 + frame.distance} 306)${returning ? ' scale(-1 1)' : ''}`);
    transitBody.setAttribute('transform', `translate(0 ${frame.heave}) rotate(${frame.pitch} 0 -40)`);
    transitWheels.forEach((wheel, i) => wheel.setAttribute('transform', `rotate(${frame.wheelAngle * (i ? 1 : 36 / 34)})`));
    transitSmoke.forEach((circle, i) => {
      const puff = frame.smoke[i];
      circle.setAttribute('cx', returning ? 950 - puff.x : puff.x); circle.setAttribute('cy', puff.y);
      circle.setAttribute('r', puff.radius); circle.setAttribute('opacity', puff.opacity);
    });
    const windX = 170 + frame.distance - 80 * frame.wind;
    transitWind.setAttribute('transform', `translate(${returning ? 950 - windX : windX} 265)${returning ? ' scale(-1 1)' : ''}`);
    transitWind.setAttribute('opacity', frame.wind * .7);
    transitWind.setAttribute('stroke-dasharray', '52 18 9 12');
    transitWind.setAttribute('stroke-dashoffset', frame.distance * .9);
    transitOrigin.setAttribute('transform', `translate(${-75 * landscape} 0)`);
    transitOrigin.setAttribute('opacity', (1 - landscape) * .8);
    transitSea.setAttribute('opacity', .2 + .8 * landscape);
    transitFarm.setAttribute('opacity', .35 + .65 * landscape);
    transitFarm.setAttribute('transform', `translate(${35 * (1 - landscape)} 0)`);
    for (const rotor of transitRotors) rotor.setAttribute('transform', `rotate(${reduced() ? 0 : progress * 125})`);
    transit.dataset.progress = String(progress);
  }
  function cancelTransit() {
    const run = transitRun; transitRun = null;
    run?.tween?.kill(); run?.fade?.kill(); run?.deadline?.kill();
    if (run?.map && run.onRender) run.map.off('render', run.onRender);
    if (run) refs.streetMap.inert = run.mapInert;
    transit.hidden = true; transit.style.opacity = '';
    delete ui.dataset.transit;
    delete transit.dataset.direction;
    for (const panel of transitPanels) panel.inert = false;
  }
  function startTransit(direction = 'outbound') {
    hideCoast(true); cancelTransit(); model.pause(); pending = null; notice = '';
    const returning = direction === 'return';
    const run = { progress: 0, direction, mapInert: refs.streetMap.inert }; transitRun = run;
    transit.dataset.direction = direction;
    transit.setAttribute('aria-label', returning ? 'Traveling back to the house' : 'Traveling to the wind farm');
    q('.journey-transit .journey-eyebrow').textContent = returning ? 'BẠC LIÊU WIND FARM · THE PRINCE’S HOUSE' : 'THE PRINCE’S HOUSE · BẠC LIÊU WIND FARM';
    q('.journey-transit h2').textContent = returning ? 'A little drive back to the house.' : 'A little drive toward the wind.';
    q('.journey-transit__scene').setAttribute('aria-label', `A black vintage car drives ${returning ? 'from the wind farm back to the Prince’s House' : 'from the Prince’s House toward the wind farm'}, trailing light exhaust and sea breezes`);
    refs.streetMap.inert = true;
    transit.hidden = false; transit.style.opacity = '1'; ui.dataset.transit = 'true'; paintTransit(0);
    transitCar.style.visibility = '';
    q('[data-transit-status]').textContent = 'Preparing your ride…';
    for (const panel of transitPanels) panel.inert = true;
    transit.focus({ preventScroll: true });
    run.deadline = gsap.delayedCall(8, () => {
      if (transitRun !== run) return;
      if (!returning && !admin) { exit(); return; }
      cancelTransit();
      if (returning && run.handoff) {
        refs.detailPanel.classList.add('is-journey'); currentMap = null;
        ensureView(); currentMap?.resize(); follow(1, true); gsap.ticker.add(tick);
      }
      notice = returning ? 'The house is taking too long to display. Try returning again.' : MAP_RENDER_TIMEOUT_NOTICE;
      draw(); button(model.snapshot().arrived ? 'exit' : 'auto').focus({preventScroll:true});
    });
    transitArtwork.then(results => {
      if (transitRun !== run || !active) return;
      run.artworkReady = results.every(Boolean);
      transitCar.style.visibility = run.artworkReady ? '' : 'hidden';
      q('[data-transit-status]').textContent = run.artworkReady ? returning ? 'On our way back to the house…' : 'On our way to the wind farm…' : 'Car artwork unavailable. Opening the map…';
      run.tween = gsap.to(run, { progress: 1, duration: reduced() || !run.artworkReady ? .45 : 2.2, ease: 'none',
      onUpdate: () => { if (transitRun === run && run.artworkReady && !reduced()) paintTransit(run.progress); },
      onComplete: () => {
        if (transitRun !== run || !active) return;
        if (!ensureView()) {
          if (!returning && !admin) { exit(); return; }
          cancelTransit(); notice = MAP_UNAVAILABLE_NOTICE; draw(); button(model.snapshot().arrived ? 'exit' : 'auto').focus({preventScroll:true}); return;
        }
        if (run.artworkReady) paintTransit(1);
        q('[data-transit-status]').textContent = returning ? 'Opening the house…' : 'Opening the map…'; run.map = currentMap;
        run.onRender = () => {
          if (transitRun !== run || !active || run.map !== currentMap) return;
          if (!run.map.areTilesLoaded() || street.diagnostics().status !== 'ready') return;
          if (returning) {
            const diagnostics = street.diagnostics();
            if (diagnostics.model && !['ready','fallback'].includes(diagnostics.model.status)) return;
            if (!run.houseCamera || !['lng','lat','zoom','pitch','bearing'].every(key => Math.abs((diagnostics.camera?.[key] || 0) - (run.houseCamera[key] || 0)) < 1e-6)) return;
          } else if (!run.map.queryRenderedFeatures({layers:['water']}).some(feature => feature.properties.class === 'ocean')) return;
          run.map.off('render', run.onRender); run.onRender = null;
          run.fade = gsap.to(transit, { opacity: 0, duration: reduced() ? 0 : .3, ease: 'power2.out', onComplete: () => {
            if (transitRun !== run) return;
            if (returning) exit();
            else { cancelTransit(); draw(); button('exit').focus({preventScroll:true}); }
          } });
        };
        run.map.on('render', run.onRender);
        if (returning) {
          run.handoff = true; pending = null; gsap.ticker.remove(tick);
          currentMap.off('moveend', rememberFreeCamera); view?.dispose(); view = null;
          refs.detailPanel.classList.remove('is-journey');
          street.setJourneyCamera(null, true); onExit(); currentMap.resize();
          // Main synchronously restores its current house camera, including resize/motion changes.
          run.houseCamera = street.diagnostics().camera;
          refs.streetMap.inert = refs.chapter.inert = true;
        } else { model.cutTo(route.length); draw(); follow(1, true); }
        run.map.triggerRepaint();
      } });
    });
  }
  function draw() {
    if (!active) return;
    const state = model.snapshot();
    if (admin) {
    let roadName=JOURNEY_FIXTURE.metadata.start.roadName;
    for(const step of roadSteps){if(state.distance>=step.atM)roadName=step.name||step.ref||'Unnamed road';}
    const roadLabel=state.arrived ? coastalTarget > 0 ? 'Illustrative 3D view · Bạc Liêu Wind Farm' : 'Bạc Liêu Wind Farm · Coastal viewpoint'
      : `${roadName} · ${(state.distance/1000).toFixed(2)} / ${(route.length/1000).toFixed(2)} km`;
    if(q('[data-road-position]').textContent!==roadLabel)q('[data-road-position]').textContent=roadLabel;
    }
    const uiKey=JSON.stringify([state.scene,state.auto,state.guiding,state.discovered,choosing,resetArmed,notice,freeCamera]);
    if(uiKey!==renderedUI){
    followDirty = true;
    renderedUI=uiKey;
    ui.classList.toggle('has-notice',Boolean(notice));
    const dock=q('.journey-dock'), hideDock=choosing || (state.arrived && !admin && !notice);
    if (hideDock && dock.contains?.(doc.activeElement)) button('exit').focus({preventScroll:true});
    dock.hidden = hideDock;
    if (admin) {
    q('.journey-choice').hidden = !choosing;
    q('.journey-arrival').hidden = true;
    button('auto').hidden = !admin || choosing;
    button('auto').setAttribute('aria-pressed', String(state.auto));
    button('auto').textContent = state.scene === 'travel' && !admin ? 'Go to the wind farm' : state.auto ? 'Stop driving' : 'Autopilot';
    button('camera').hidden = !admin || choosing;
    button('camera').textContent = freeCamera ? 'Follow the car' : 'Free camera';
    button('camera').setAttribute('aria-pressed', String(freeCamera));
    button('auto').disabled = !['travel', 'meeting', 'revealed'].includes(state.scene);
    const prompts = { travel: 'Scroll or swipe on the map to drive. Scroll backward to retrace your path.',
      cloud: 'Select the cloud to reveal the view.',
      revealed: state.discovered ? 'You have discovered Bạc Liêu Wind Farm.' : 'Select the dot to open the introduction in a new tab.' };
    q('[data-prompt]').textContent = freeCamera ? 'Free camera: drag to pan, scroll to zoom, and right-drag to rotate or tilt. Select “Follow the car” to return.' : prompts[state.scene];
    const sceneAction = {cloud:'Reveal the view',revealed:state.discovered?'Reopen demo article':'Open demo article'}[state.scene];
    button('scene').hidden = !admin || !sceneAction; button('scene').textContent = sceneAction || '';
    for (const name of ['back','forward']) {
      button(name).hidden = !admin;
      button(name).disabled = state.scene === 'cloud';
    }
    button('reset').textContent = resetArmed ? 'Confirm restart' : 'Start over';
    button('reset').hidden = !admin;
    }
    button('coast').hidden = admin || choosing || !state.arrived;
    button('coast').textContent = coastalTarget > 0 ? 'Back to the map' : 'Step onto the pier';
    button('coast').setAttribute('aria-pressed', String(coastalTarget > 0));
    q('[data-notice]').textContent = notice;
    }
    if (!choosing) view?.render({ pose: model.pose(), visited: state.visited, scene: state.scene,
      discovered: state.discovered, bodyBearing: model.pose().bodyBearing });
  }
  function ensureView() {
    const context = street.getMapContext();
    if (!context) return false;
    if (context.map !== currentMap) {
      const interruptedTransit = Boolean(transitRun?.map && transitRun.map !== context.map);
      if (interruptedTransit && !admin && transitRun.direction === 'outbound') { exit(); return false; }
      if (interruptedTransit) cancelTransit();
      currentMap?.off('moveend', rememberFreeCamera);
      view?.dispose(); currentMap = context.map; coastalNeedsRender = followDirty = true;
      view = createJourneyMapView({ ...context, route, onArticle: openArticle,
        ...(admin ? { onCloud: reveal, onFood: () => { model.pause(); notice = 'Demo food stop; no venue has been selected. This does not count as a discovery.'; draw(); } } : {}) });
      currentMap.on('moveend', rememberFreeCamera);
      for (const name of cameraHandlers) currentMap[name]?.[freeCamera ? 'enable' : 'disable']();
      if (freeCamera && freePose) currentMap.jumpTo(freePose);
      draw();
      if (interruptedTransit) button('exit').focus({preventScroll:true});
    }
    return true;
  }
  function rememberFreeCamera() {
    if (!freeCamera || !currentMap) return;
    freePose = { center: currentMap.getCenter().toArray(), zoom: currentMap.getZoom(),
      pitch: currentMap.getPitch(), bearing: currentMap.getBearing(), padding: {top:0,right:0,bottom:0,left:0} };
  }
  function setFreeCamera(enabled) {
    if (!admin || !active || choosing || transitRun || !currentMap) return;
    freeCamera = enabled; touchY = null; currentMap.stop();
    for (const name of cameraHandlers) currentMap[name]?.[enabled ? 'enable' : 'disable']();
    if (enabled) { currentMap.jumpTo({padding:{top:0,right:0,bottom:0,left:0}}); rememberFreeCamera(); }
    else { freePose = null; follow(1, true); }
    draw();
  }
  function follow(dt, force = false) {
    if (!currentMap || freeCamera) return;
    const map = currentMap, frame = map.getContainer();
    const w = frame.clientWidth, h = frame.clientHeight;
    if (!w || !h) return;
    const state = model.snapshot(), pose=model.pose();
    const alpha = force || reduced() ? 1 : -Math.expm1(-Math.LN2 * dt / .18);
    const destination = state.arrived && route.destination;
    const zoom = map.getZoom() + ((destination ? 15.7 : 18) - map.getZoom()) * alpha;
    const pitch = map.getPitch() + ((destination ? 45 : 60) - map.getPitch()) * alpha;
    if (!force && !admin && state.arrived && !transitRun && !followDirty && zoom === cameraPose?.zoom && pitch === cameraPose?.pitch) return false;
    const point = map.project(pose.lngLat);
    const frameRect=frame.getBoundingClientRect(), bar=q('.journey-bar').getBoundingClientRect();
    const dock=q('.journey-dock').getBoundingClientRect();
    const arrival=admin ? q('.journey-arrival') : null;
    const top=Math.max(bar.bottom,!arrival || arrival.hidden?0:arrival.getBoundingClientRect().bottom)-frameRect.top+16;
    const sideDock=dock.height>h*.5 && dock.left-frameRect.left>w*.4;
    const right=sideDock?dock.left-frameRect.left-16:w-16;
    const bottom=q('.journey-dock').hidden||sideDock?h-36:dock.top-frameRect.top-16;
    let cy = (top + bottom) / 2, cx = (16+right) / 2;
    let minX=-32, maxX=32, minY=-32, maxY=32;
    const article=refs.streetMap.querySelector('.journey-marker--article');
    if (state.discovered && article && !article.hidden) {
      const ground=article.getBoundingClientRect(), card=(article.querySelector('.journey-marker__card')||article).getBoundingClientRect();
      const end=map.project(route.destination?.lngLat || poseAt(route,route.length).lngLat), dx=end.x-point.x, dy=end.y-point.y;
      const groundX=ground.left+ground.width/2, groundY=ground.top+ground.height/2;
      // Relative DOM offsets cancel Marker pixel rounding; geography stays in map coordinates.
      const bounds=[Math.min(-32,dx+card.left-groundX,dx-ground.width/2),
        Math.max(32,dx+card.right-groundX,dx+ground.width/2),
        Math.min(-32,dy+card.top-groundY,dy-ground.height/2),
        Math.max(32,dy+card.bottom-groundY,dy+ground.height/2)];
      for(let index=0;index<bounds.length;index++)bounds[index]+=index%2?.5:-.5;
      if (bounds[1]-bounds[0]<=right-16 && bounds[3]-bounds[2]<=bottom-top) {
        [minX,maxX,minY,maxY]=bounds;
      }
    }
    cx=Math.max(16-minX,Math.min(right-maxX,cx));
    cy=Math.max(top-minY,Math.min(bottom-maxY,cy));
    const padding={left:Math.max(0,2*cx-w),right:Math.max(0,w-2*cx),
      top:Math.max(0,2*cy-h),bottom:Math.max(0,h-2*cy)};
    // Padding lets MapLibre solve the pitched ground anchor; motion is already eased in state.
    cameraPose = { lng: pose.lngLat[0], lat: pose.lngLat[1], zoom, pitch, bearing: destination ? 160 : 0, padding };
    street.setJourneyCamera(cameraPose, force);
    followDirty = false;
  }
  function expireArticle() {
    if (!pending) return false;
    let closed = false;
    try { closed = pending.source.closed === true; } catch { /* The deadline also handles unavailable window proxies. */ }
    if (!closed && win.performance.now() < pending.expiresAt) return false;
    notice = closed ? 'The introduction tab is no longer responding. You can open it again.'
      : 'The introduction page has not confirmed that it is ready after 30 seconds. You can open it again.';
    pending = null;
    return true;
  }
  function tick(time, deltaMs) {
    if (!active || choosing || transitRun?.handoff) return;
    if (expireArticle()) draw();
    if (doc.hidden) return;
    const dt = Math.max(0, Math.min(.064, Number.isFinite(deltaMs) ? deltaMs / 1000 : 0));
    if (!ensureView()) { model.pause(); if (!notice) notice = MAP_UNAVAILABLE_NOTICE; draw(); return; }
    if (notice === MAP_UNAVAILABLE_NOTICE) { notice = ''; followDirty = true; }
    if (!transitRun && tickCoast(dt)) return;
    const before = model.snapshot().distance;
    model.tick(dt); const after=model.snapshot().distance;
    motionTick={id:motionTick.id+1,dt,before,after,simulationSeconds:motionTick.simulationSeconds+dt,
      maxStepOverrunM:Math.max(motionTick.maxStepOverrunM,Math.abs(after-before)-24*dt)};
    if (follow(dt) !== false) draw();
  }
  function begin() {
    if (!admin || !active || !choosing) return;
    if (!ensureView()) { notice = 'Wait for the map to finish loading, then try again.'; q('.journey-choice p:last-of-type').textContent = notice; return; }
    choosing = false;
    const pose = model.pose();
    cameraPose = {lng:pose.lngLat[0],lat:pose.lngLat[1],zoom:currentMap.getZoom(),pitch:currentMap.getPitch(),bearing:0};
    street.setJourneyCamera(cameraPose); currentMap.resize();
    draw(); (button('forward').disabled ? button('scene') : button('forward')).focus({preventScroll:true});
    if (model.snapshot().scene === 'travel' && !admin) startTransit();
  }
  function enter() {
    if (active) return;
    model.reset(); pending = null;
    active = true; choosing = admin; notice = ''; resetArmed = false;
    previousOverflow = doc.documentElement.style.overflow; doc.documentElement.style.overflow = 'hidden';
    refs.detailPanel.classList.add('is-journey');
    const lock = node => { if (!outsideInert.has(node)) outsideInert.set(node, node.inert); node.inert = true; };
    // Lock sibling branches at every level, keeping both the map and journey UI available.
    for (const root of [ui, refs.streetMap]) {
      for (let branch = root; branch.parentElement; branch = branch.parentElement) {
        for (const sibling of branch.parentElement.children) {
          if (sibling === branch || [ui, refs.streetMap].some(allowed => sibling === allowed || sibling.contains?.(allowed))) continue;
          lock(sibling);
        }
      }
    }
    lock(refs.chapter);
    refs.streetMap.setAttribute('data-lenis-prevent','');
    ui.hidden = false; gsap.ticker.add(tick); draw();
    street.getMapContext()?.map.resize();
    if (admin) q('.journey-choice').focus({preventScroll:true}); else startTransit();
  }
  function exit() {
    if (!active) return;
    const handedOff = Boolean(transitRun?.handoff);
    hideCoast(true); cancelTransit();
    if (!handedOff) setFreeCamera(false);
    freeCamera=false;freePose=null;
    model.pause(); pending = null; active = false; gsap.ticker.remove(tick);
    currentMap?.off('moveend', rememberFreeCamera);
    view?.dispose(); view = currentMap = null;
    ui.hidden = true; refs.detailPanel.classList.remove('is-journey');
    doc.documentElement.style.overflow = previousOverflow;
    refs.streetMap.removeAttribute('data-lenis-prevent');
    if (!handedOff) { street.setJourneyCamera(null); street.getMapContext()?.map.resize(); onExit(); }
    for (const [node, inert] of outsideInert) node.inert = inert;
    outsideInert.clear();
    entry.focus({preventScroll:true});
  }
  function requestExit() {
    if (transitRun?.direction === 'return') return;
    if (!choosing && !transitRun && model.snapshot().arrived) { setFreeCamera(false); startTransit('return'); }
    else exit();
  }
  function manual(delta) {
    if (!active || choosing || transitRun) return;
    if (!admin && model.snapshot().arrived) { moveCoast(coastalTarget + delta / 120); return; }
    model.input(delta); notice = ''; resetArmed = false; draw();
  }
  function reveal() {
    model.reveal(); draw();
    refs.streetMap.querySelector('.journey-marker--article')?.focus({preventScroll:true});
  }
  function openArticle() {
    if (!active || transitRun || model.snapshot().scene !== 'revealed') return;
    if (!admin) { win.open(new URL('./articles/wind-farm/', win.location.href).href, '_blank', 'noopener,noreferrer'); return; }
    model.pause();
    const url = new URL('./articles/journey-preview/', win.location.href);
    const token = win.crypto.randomUUID();
    url.searchParams.set('token',token); url.searchParams.set('place','wind');
    const source = win.open(url.href, '_blank');
    pending = source ? {source,origin:url.origin,token,place:'wind',expiresAt:win.performance.now()+30000} : null;
    notice = source ? 'Waiting for the introduction page to confirm that it is ready…' : 'Your browser blocked the new tab. Allow pop-ups, then try again.';
    draw();
  }
  function sceneAction() {
    const state=model.snapshot();
    if (state.scene==='cloud') reveal();
    else if (state.scene==='revealed') openArticle();
    draw();
  }
  function click(event) {
    const action=event.target.closest('[data-action]')?.dataset.action;
    if (transitRun && action !== 'exit') return;
    if (action==='exit') requestExit();
    else if (action==='start') begin();
    else if (!admin && action!=='coast') return;
    else if (action==='camera') setFreeCamera(!freeCamera);
    else if (action==='auto') { if (model.snapshot().scene === 'travel' && !admin) startTransit(); else model.setAuto(!model.snapshot().auto); draw(); }
    else if (action==='back' || action==='forward') manual((action==='back'?-1:1)*12);
    else if (action==='scene') sceneAction();
    else if (action==='coast') moveCoast(coastalTarget > 0 ? 0 : 1);
    else if (action==='reset') {
      if (!resetArmed) { resetArmed=true; draw(); return; }
      hideCoast(true);setFreeCamera(false);cancelTransit();model.reset();pending=null;notice='';resetArmed=false;cameraPose=null;
      currentMap?.off('moveend', rememberFreeCamera);
      view?.dispose();view=currentMap=null;
      choosing=true;draw();q('.journey-choice').focus({preventScroll:true});
    }
  }
  function wheel(event) {
    if (!active || choosing || transitRun || freeCamera || event.target.closest('button,a,.maplibregl-ctrl,.journey-dock,.journey-coastal__intro')) return;
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX)>Math.abs(event.deltaY)) return;
    event.preventDefault(); event.stopPropagation();
    const units=event.deltaMode===1?16:event.deltaMode===2?win.innerHeight:1;
    manual(Math.max(-180,Math.min(180,event.deltaY*units))*.12);
  }
  function touchstart(event) { touchY=null; if (active && !choosing && !transitRun && !freeCamera && !event.target.closest('button,a,.maplibregl-ctrl,.journey-dock,.journey-coastal__intro')) touchY=event.touches.length===1?event.touches[0].clientY:null; }
  function touchmove(event) {
    if (touchY===null || !active || choosing || transitRun || freeCamera || event.touches.length!==1) return;
    event.preventDefault();event.stopPropagation();
    const next=event.touches[0].clientY;manual(Math.max(-140,Math.min(140,touchY-next))*.16);touchY=next;
  }
  function touchend() { touchY=null; }
  function keydown(event) {
    if (!active) return;
    if (event.key==='Escape') {event.preventDefault();if(transitRun)exit();else requestExit();return;}
    if (choosing || transitRun || freeCamera || event.ctrlKey || event.altKey || event.metaKey ||
      event.target.closest('input,select,textarea,[contenteditable]:not([contenteditable="false"]),.maplibregl-ctrl,.journey-coastal__intro')) return;
    if (['ArrowDown','ArrowUp','PageDown','PageUp'].includes(event.key)) {
      event.preventDefault();manual((['ArrowUp','PageUp'].includes(event.key)?-1:1)*12);
    }
  }
  function message(event) {
    if (expireArticle()) { draw(); return; }
    if (!acceptsArticleMessage(event,pending)) return;
    pending=null;model.discover();notice='The demo page loaded successfully. Discovery recorded for this visit.';draw();
  }
  function suspend() { touchY=null; const wasTransit=Boolean(transitRun);if(transitRun?.handoff || (transitRun?.direction==='outbound' && !admin)){exit();return;}cancelTransit();model.pause();draw();if(wasTransit&&active)button(model.snapshot().arrived ? 'exit' : 'auto').focus({preventScroll:true}); }
  function hidden() { if (doc.hidden) suspend(); else if (expireArticle()) draw(); }
  entry.addEventListener('click',enter);ui.addEventListener('click',click);
  refs.streetMap.addEventListener('wheel',wheel,{passive:false,capture:true});
  refs.streetMap.addEventListener('touchstart',touchstart,{passive:true});
  refs.streetMap.addEventListener('touchmove',touchmove,{passive:false});
  refs.streetMap.addEventListener('touchend',touchend);refs.streetMap.addEventListener('touchcancel',touchend);
  ui.addEventListener('wheel',wheel,{passive:false,capture:true});
  ui.addEventListener('touchstart',touchstart,{passive:true});ui.addEventListener('touchmove',touchmove,{passive:false});
  ui.addEventListener('touchend',touchend);ui.addEventListener('touchcancel',touchend);
  const resizeCoast = () => { followDirty = true; if (coastalScene && coastalMapInert !== null) { coastalScene.resize(); coastalNeedsRender = true; } };
  win.addEventListener('resize',resizeCoast);
  doc.addEventListener('keydown',keydown);doc.addEventListener('visibilitychange',hidden);
  win.addEventListener('pagehide',suspend);win.addEventListener('message',message);
  return { isActive:()=>active && !transitRun?.handoff, isAdmin:()=>admin, openAdmin() { if (admin && !active) { enter(); begin(); } },
    diagnostics:()=>({...model.snapshot(),active,choosing,admin,freeCamera,transit:Boolean(transitRun),transitDirection:transitRun?.direction || null,routeLength:route.length,meetingM:route.meetingM,camera:cameraPose,motionTick:{...motionTick},pendingArticle:Boolean(pending),coastal:{target:coastalTarget,progress:coastalProgress,scene:coastalScene?.diagnostics() || null}}),
    dispose() {
      exit();entry.remove();ui.remove();entry.removeEventListener('click',enter);ui.removeEventListener('click',click);
      refs.streetMap.removeEventListener('wheel',wheel,true);refs.streetMap.removeEventListener('touchstart',touchstart);
      refs.streetMap.removeEventListener('touchmove',touchmove);doc.removeEventListener('keydown',keydown);
      refs.streetMap.removeEventListener('touchend',touchend);refs.streetMap.removeEventListener('touchcancel',touchend);
      ui.removeEventListener('wheel',wheel,true);ui.removeEventListener('touchstart',touchstart);ui.removeEventListener('touchmove',touchmove);
      ui.removeEventListener('touchend',touchend);ui.removeEventListener('touchcancel',touchend);win.removeEventListener('resize',resizeCoast);
      doc.removeEventListener('visibilitychange',hidden);win.removeEventListener('pagehide',suspend);win.removeEventListener('message',message);
    } };
}
