/** Shared by the runtime and independent research lab. North-zero clockwise angles. */
const degrees = value => ((value % 360) + 360) % 360;

export function chooseSprite(bodyBearing, cameraBearing, previous = null, count = 8, hysteresis = 4) {
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isFinite(bodyBearing)
    || !Number.isFinite(cameraBearing) || !Number.isFinite(hysteresis) || hysteresis < 0) {
    throw new RangeError('Sprite angles must be finite; count must be a positive safe integer; hysteresis nonnegative');
  }
  const angle = degrees((bodyBearing % 360) - (cameraBearing % 360));
  const step = 360 / count;
  if (Number.isInteger(previous) && previous >= 0 && previous < count) {
    const distance = Math.abs(degrees(angle - previous * step + 180) - 180);
    if (distance <= step / 2 + hysteresis) return previous;
  }
  return Math.round(angle / step) % count;
}

/** Copied union: reverse movement never erases history or connects untraveled gaps. */
export function mergeVisited(intervals, range) {
  const sorted = [...intervals, range].map(([a, b]) => [Math.min(a, b), Math.max(a, b)])
    .filter(([a, b]) => a < b).sort((a, b) => a[0] - b[0]);
  const result = [];
  for (const pair of sorted) {
    const last = result.at(-1);
    if (last && pair[0] <= last[1]) last[1] = Math.max(last[1], pair[1]);
    else result.push(pair);
  }
  return result;
}

/** Single-clock illustrated drive. Units are SVG pixels, seconds and degrees. */
export function sampleTransitDrive(progress, reduced = false) {
  const p = reduced ? 0 : Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const travel = time => {
    const u = Math.max(0, Math.min(1, (time - .08) / .78));
    return u * u * u * (10 + u * (-15 + 6 * u));
  };
  const u = Math.max(0, Math.min(1, (p - .08) / .78));
  const velocity = 30 * u * u * (1 - u) * (1 - u);
  const distance = reduced ? 350 : 570 * travel(p);
  return { distance, speed: reduced ? 0 : 570 * velocity / (.78 * 2.2),
    wheelAngle: reduced ? 0 : distance / 25.2 * 180 / Math.PI,
    pitch: reduced ? 0 : -4.8 * u * (1 - u) * (1 - 2 * u),
    heave: reduced ? 0 : .55 * Math.sin(p * 48) * velocity / 1.875,
    wind: reduced ? 0 : velocity / 1.875,
    landscape: reduced ? 1 : travel(p),
    smoke: Array.from({length: 8}, (_, i) => {
      const birth = .14 + i * .075, age = Math.max(0, p - birth);
      return { x: 190 + 570 * travel(birth) - 155 - age * 2.2 * 65,
        y: 270 - age * 2.2 * 28, radius: 5 + age * 2.2 * 22,
        opacity: reduced || p <= birth || age >= .25 ? 0 : .18 * Math.sin(Math.PI * age / .25) };
    }) };
}
