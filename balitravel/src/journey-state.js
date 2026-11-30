import { poseAt, traversedBetween, addVisited } from './journey-geometry.js?v=20261130-coastal-user-sky';

export const JOURNEY_MOTION = Object.freeze({
  manualSpeedMps: 24, autoSpeedMps: 22, guideSpeedMps: 6,
  manualAccelerationMps2: 192, autoAccelerationMps2: 44, guideAccelerationMps2: 24,
  inputLimitM: 24, backlogM: 48
});

/** A single source of travel truth. Scene defaults are for the labeled local fixture. */
export function createJourneyModel(route, saved = null) {
  let state, motion = [], target = 0, velocity = 0;
  const meetingDistance = Number.isFinite(route.meetingM)
    ? Math.max(0, Math.min(route.length, route.meetingM)) : route.length * .9;
  const limit = () => state.arrived || state.scene === 'guiding' ? route.length : meetingDistance;
  const fresh = () => ({ version: 1, routeId: route.id, revision: route.revision, distance: 0,
    visited: {}, cloudOpened: false, arrived: false, discovered: false, direction: 1,
    scene: 'travel', auto: false, guiding: false });
  function reset() { state = fresh(); motion = []; target = velocity = 0; }
  reset();
  if (saved?.version === 1 && saved.routeId === route.id && saved.revision === route.revision) {
    const finite = Number.isFinite(saved.distance);
    state.distance = finite ? Math.max(0, Math.min(route.length, saved.distance)) : 0;
    state.arrived = Boolean(finite && saved.arrived);
    state.cloudOpened = Boolean(!route.directArrival && state.arrived && saved.cloudOpened);
    state.discovered = Boolean(state.arrived && (route.directArrival || state.cloudOpened) && saved.discovered);
    state.direction = saved.direction === -1 ? -1 : 1;
    const ranges = [];
    for (const edge of route.edges) {
      const pairs = saved.visited?.[edge.id];
      if (!Array.isArray(pairs)) continue;
      for (const pair of pairs.slice(0, 2000)) {
        if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite)) continue;
        const startM = Math.max(0, Math.min(edge.length, Math.min(...pair)));
        const endM = Math.max(0, Math.min(edge.length, Math.max(...pair)));
        if (endM > startM) ranges.push({ edgeId: edge.id, startM, endM });
      }
    }
    state.visited = addVisited({}, ranges);
    const pausedGuide = !state.arrived && saved.scene === 'guiding' && state.distance >= meetingDistance;
    if (!state.arrived && !pausedGuide) state.distance = Math.min(state.distance, meetingDistance);
    state.scene = state.cloudOpened || (route.directArrival && state.arrived) ? 'revealed' : state.arrived ? 'cloud'
      : pausedGuide ? 'guiding' : state.distance >= meetingDistance ? 'meeting' : 'travel';
  }
  target = state.distance;
  function place(distance) {
    if (!Number.isFinite(distance)) throw new RangeError('Travel distance must be finite');
    const next = Math.max(0, Math.min(limit(), distance));
    if (next !== state.distance) {
      state.direction = next > state.distance ? 1 : -1;
      state.visited = addVisited(state.visited, traversedBetween(route, state.distance, next));
      state.distance = next;
    }
    if (state.scene === 'travel' || state.scene === 'meeting') {
      state.scene = next >= meetingDistance ? 'meeting' : 'travel';
      if (state.scene === 'meeting') state.auto = false;
    }
    if (state.scene === 'guiding' && next === route.length) {
      state.scene = 'cloud'; state.arrived = true; state.guiding = false;
    }
    if (route.directArrival && next === route.length && !state.arrived) {
      state.scene = 'revealed'; state.arrived = true; state.auto = state.guiding = false;
    }
  }
  const pause = () => {
    state.auto = false; state.guiding = false; motion = []; target = state.distance; velocity = 0;
  };
  function plan(destination, speed, acceleration) {
    target = destination; motion = [];
    if (target === state.distance) { velocity = 0; place(target); return; }
    const direction = Math.sign(target - state.distance);
    let remaining = Math.abs(target - state.distance), forwardSpeed = velocity * direction;
    function segment(a, seconds) {
      if (seconds <= 0) return;
      remaining -= forwardSpeed * seconds + a * seconds * seconds / 2;
      forwardSpeed += a * seconds;
      if (Math.abs(forwardSpeed) < 1e-10) forwardSpeed = 0;
      motion.push({ acceleration: a * direction, remaining: seconds, endSpeed: forwardSpeed * direction });
    }
    // Integrate phase boundaries exactly, so frame subdivision cannot change the path or stopping point.
    if (forwardSpeed < 0) {
      const braking = Math.max(acceleration, JOURNEY_MOTION.manualAccelerationMps2);
      segment(braking, -forwardSpeed / braking);
    }
    if (forwardSpeed > 0 && forwardSpeed * forwardSpeed / (2 * acceleration) >= remaining) {
      segment(-forwardSpeed * forwardSpeed / (2 * remaining), 2 * remaining / forwardSpeed);
      return;
    }
    if (forwardSpeed > speed) segment(-acceleration, (forwardSpeed - speed) / acceleration);
    const peak = Math.min(speed, Math.sqrt(acceleration * remaining + forwardSpeed * forwardSpeed / 2));
    segment(acceleration, (peak - forwardSpeed) / acceleration);
    segment(0, Math.max(0, remaining - peak * peak / (2 * acceleration)) / peak);
    segment(-acceleration, peak / acceleration);
  }
  return {
    snapshot() { return { ...structuredClone(state), pendingMotion: target - state.distance, speedMps: velocity }; },
    pose() {
      const pose = poseAt(route, state.distance);
      if (state.arrived && route.destination?.lngLat) pose.lngLat = [...route.destination.lngLat];
      return { ...pose, travelDirection: state.direction,
        bodyBearing: (pose.tangentBearing + (state.direction < 0 ? 180 : 0)) % 360 };
    },
    move(delta) {
      if (!Number.isFinite(delta)) throw new RangeError('Travel delta must be finite');
      pause();
      if (state.scene === 'dialogue' || state.scene === 'guiding' || state.scene === 'cloud') return;
      place(state.distance + delta);
      target = state.distance;
    },
    cutTo(distance) {
      if (!Number.isFinite(distance)) throw new RangeError('Cut distance must be finite');
      if (!['travel', 'meeting'].includes(state.scene)) return;
      pause();
      state.distance = target = Math.max(0, Math.min(meetingDistance, distance));
      state.scene = state.distance >= meetingDistance ? 'meeting' : 'travel';
      if (route.directArrival && state.distance === route.length) {
        state.arrived = true; state.scene = 'revealed';
      }
    },
    input(delta) {
      if (!Number.isFinite(delta)) throw new RangeError('Travel delta must be finite');
      if (!delta || ['dialogue', 'guiding', 'cloud'].includes(state.scene)) { pause(); return; }
      const amount = Math.max(-JOURNEY_MOTION.inputLimitM, Math.min(JOURNEY_MOTION.inputLimitM, delta));
      const base = !state.auto && Math.sign(target - state.distance) === Math.sign(amount) ? target : state.distance;
      state.auto = false; state.guiding = false;
      const destination = Math.max(state.distance - JOURNEY_MOTION.backlogM,
        Math.min(state.distance + JOURNEY_MOTION.backlogM, base + amount));
      plan(Math.max(0, Math.min(limit(), destination)), JOURNEY_MOTION.manualSpeedMps, JOURNEY_MOTION.manualAccelerationMps2);
    },
    setAuto(value) {
      if (!['travel', 'meeting', 'revealed'].includes(state.scene)) return;
      if (!value || state.distance >= limit()) { pause(); return; }
      state.auto = true;
      state.guiding = false;
      plan(limit(), JOURNEY_MOTION.autoSpeedMps, JOURNEY_MOTION.autoAccelerationMps2);
    },
    tick(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw new RangeError('dt must be finite and nonnegative');
      while (dt > 0 && motion.length) {
        const phase = motion[0], seconds = Math.min(dt, phase.remaining), finished = seconds === phase.remaining;
        const next = finished && motion.length === 1 ? target
          : state.distance + velocity * seconds + phase.acceleration * seconds * seconds / 2;
        place(next);
        // A sub-nanometre clamp is integration roundoff; retain the queued reversal after braking.
        if (Math.abs(state.distance - next) > 1e-9) { pause(); break; }
        velocity = finished ? phase.endSpeed : velocity + phase.acceleration * seconds;
        phase.remaining -= seconds; dt -= seconds;
        if (finished) motion.shift();
        if (!motion.length) { velocity = 0; target = state.distance; state.auto = false; }
      }
    },
    pause,
    talk() { if (state.scene === 'meeting') { pause(); state.scene = 'dialogue'; } },
    guide() {
      if (!['dialogue', 'guiding'].includes(state.scene)) return;
      pause(); state.scene = 'guiding'; state.guiding = true;
      plan(route.length, JOURNEY_MOTION.guideSpeedMps, JOURNEY_MOTION.guideAccelerationMps2);
    },
    reveal() { if (state.scene === 'cloud') { state.cloudOpened = true; state.scene = 'revealed'; } },
    discover() { if (state.arrived && (route.directArrival || state.cloudOpened)) state.discovered = true; },
    reset
  };
}

/** Opening a link, returning to the tab, or receiving an unrelated message is not discovery. */
export function acceptsArticleMessage(event, pending) {
  return Boolean(pending && event.origin === pending.origin && event.source === pending.source
    && event.data?.type === 'balitravel:article-ready' && event.data.place === pending.place
    && event.data.token === pending.token);
}

export function validJourneyCamera(camera) {
  return Boolean(camera && ['lng','lat','zoom','pitch','bearing'].every(key => Number.isFinite(camera[key]))
    && Math.abs(camera.lng) <= 180 && Math.abs(camera.lat) < 85
    && camera.zoom >= 0 && camera.zoom <= 22 && camera.pitch >= 0 && camera.pitch <= 60);
}
