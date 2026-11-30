import { mergeVisited } from './journey-math.js?v=20261130-direct-coastal-arrival';

// Mean Earth radius in meters; sampling and clipping use the same spherical arcs.
const RADIUS = 6371008.8;
const RAD = Math.PI / 180;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const degrees = value => ((value % 360) + 360) % 360;

function finite(value) {
  if (!Number.isFinite(value)) throw new RangeError('Distance must be finite');
  return value;
}

function validId(id) {
  if (typeof id !== 'string' || !id.trim()) throw new TypeError('Nonempty string id required');
  return id;
}

function coordinate(point) {
  if (!Array.isArray(point) || point.length !== 2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1])
    || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90) {
    throw new RangeError('Geographic coordinates must be finite [longitude, latitude]');
  }
  return [...point];
}

function arcLength(a, b) {
  const dLat = (b[1] - a[1]) * RAD, dLng = (b[0] - a[0]) * RAD;
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIUS * Math.atan2(Math.sqrt(clamp(h, 0, 1)), Math.sqrt(clamp(1 - h, 0, 1)));
}

function bearing(a, b) {
  const latA = a[1] * RAD, latB = b[1] * RAD, delta = (b[0] - a[0]) * RAD;
  return degrees(Math.atan2(Math.sin(delta) * Math.cos(latB),
    Math.cos(latA) * Math.sin(latB) - Math.sin(latA) * Math.cos(latB) * Math.cos(delta)) / RAD);
}

/** Ordered edges share a travel axis, but gaps never contribute meters or geometry. */
export function createRoute({ id, revision, edges }) {
  validId(id);
  if (!(typeof revision === 'string' && revision.trim()) && !Number.isFinite(revision)) {
    throw new TypeError('Route revision required');
  }
  if (!Array.isArray(edges) || !edges.length) throw new RangeError('Route requires edges');
  let length = 0;
  const ids = new Set();
  const measured = Array.from(edges, edge => {
    validId(edge?.id);
    if (ids.has(edge.id)) throw new TypeError('Duplicate edge id');
    ids.add(edge.id);
    if (!Array.isArray(edge.coordinates)) throw new TypeError('Edge coordinates required');
    const coordinates = [], cumulativeM = [];
    let span = 0;
    for (const input of edge.coordinates) {
      const point = coordinate(input), previous = coordinates.at(-1);
      if (previous) {
        const segment = arcLength(previous, point);
        if (segment < 1e-8) continue;
        if (Math.abs(segment / RADIUS - Math.PI) < 1e-7) {
          throw new RangeError('Antipodal segment has no unique tangent');
        }
        span += segment;
      }
      coordinates.push(point);
      cumulativeM.push(span);
    }
    if (coordinates.length < 2) throw new RangeError('Edge requires a nonzero segment');
    const startM = length;
    length += span;
    return { id: edge.id, coordinates, cumulativeM, length: span, startM, endM: length };
  });
  return { id, revision, edges: measured, length };
}

function sampleEdge(edge, offset) {
  const at = clamp(offset, 0, edge.length), distances = edge.cumulativeM;
  let index = distances.findIndex((end, i) => i > 0 && at < end);
  if (index < 0) index = distances.length - 1;
  const start = edge.coordinates[index - 1], end = edge.coordinates[index];
  const local = at - distances[index - 1];
  let lngLat;
  if (local <= 0) lngLat = [...start];
  else if (at >= distances[index]) lngLat = [...end];
  else {
    const angular = local / RADIUS, heading = bearing(start, end) * RAD, lat = start[1] * RAD;
    const nextLat = Math.asin(clamp(Math.sin(lat) * Math.cos(angular)
      + Math.cos(lat) * Math.sin(angular) * Math.cos(heading), -1, 1));
    const nextLng = start[0] * RAD + Math.atan2(Math.sin(heading) * Math.sin(angular) * Math.cos(lat),
      Math.cos(angular) - Math.sin(lat) * Math.sin(nextLat));
    lngLat = [((nextLng / RAD + 540) % 360) - 180, nextLat / RAD];
  }
  const tangentBearing = at >= distances[index] ? degrees(bearing(end, start) + 180) : bearing(lngLat, end);
  return { lngLat, tangentBearing, edgeId: edge.id, offsetM: at };
}

/** At boundaries use the outgoing edge/segment; at route end retain the final tangent. */
export function poseAt(route, distance) {
  const at = clamp(finite(distance), 0, route.length);
  const edge = route.edges.find(item => at < item.endM) ?? route.edges.at(-1);
  return sampleEdge(edge, at - edge.startM);
}

/** Local ranges are ascending in meters; array order follows actual movement direction. */
export function traversedBetween(route, from, to) {
  const a = clamp(finite(from), 0, route.length), b = clamp(finite(to), 0, route.length);
  const low = Math.min(a, b), high = Math.max(a, b), result = [];
  for (const edge of route.edges) {
    const startM = Math.max(low, edge.startM) - edge.startM;
    const endM = Math.min(high, edge.endM) - edge.startM;
    if (startM < endM) result.push({ edgeId: edge.id, startM, endM });
  }
  return b < a ? result.reverse() : result;
}

function union(ranges) {
  if (!Array.isArray(ranges)) throw new TypeError('Visited intervals must be an array');
  return ranges.reduce((result, range) => {
    if (!Array.isArray(range) || range.length !== 2) throw new TypeError('Visited range requires two offsets');
    finite(range[0]); finite(range[1]);
    return mergeVisited(result, range);
  }, []);
}

/** JSON-compatible copied map; reverse movement only adds to the union. */
export function addVisited(visitedByEdge, traversed) {
  const result = Object.fromEntries(Object.entries(visitedByEdge).map(([id, ranges]) => [id, union(ranges)]));
  for (const { edgeId, startM, endM } of traversed) {
    validId(edgeId);
    finite(startM); finite(endM);
    Object.defineProperty(result, edgeId, { value: mergeVisited(Object.hasOwn(result, edgeId) ? result[edgeId] : [],
      [startM, endM]), enumerable: true, writable: true, configurable: true });
  }
  return result;
}

function feature(route, edge, coordinates, startM, endM) {
  return { type: 'Feature', properties: { routeId: route.id, revision: route.revision, edgeId: edge.id, startM, endM },
    geometry: { type: 'LineString', coordinates } };
}

export function routeGeoJSON(route) {
  return { type: 'FeatureCollection', features: route.edges.map(edge =>
    feature(route, edge, edge.coordinates.map(point => [...point]), 0, edge.length)) };
}

/** Each union interval becomes its own LineString, including all original interior vertices. */
export function visitedGeoJSON(route, visited) {
  const features = [];
  for (const edge of route.edges) {
    const ranges = Object.hasOwn(visited, edge.id) ? visited[edge.id] : [];
    for (const [a, b] of union(ranges)) {
      const startM = clamp(a, 0, edge.length), endM = clamp(b, 0, edge.length);
      if (startM >= endM) continue;
      const coordinates = [sampleEdge(edge, startM).lngLat];
      edge.cumulativeM.forEach((offset, index) => {
        if (offset > startM && offset < endM) coordinates.push([...edge.coordinates[index]]);
      });
      coordinates.push(sampleEdge(edge, endM).lngLat);
      features.push(feature(route, edge, coordinates, startM, endM));
    }
  }
  return { type: 'FeatureCollection', features };
}
