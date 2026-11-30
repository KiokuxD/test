import { parseRings } from './svg-geometry.js?v=20261130-direct-coastal-arrival';

/** Reject incomplete Phase 2 provenance before creating interactive map nodes. */
export function validateDetailData(data) {
  const nonempty = value => typeof value === 'string' && value.trim().length > 0;
  const require = (condition, message) => { if (!condition) throw new TypeError(message); };
  const provenance = source => {
    require(source && nonempty(source.url) && nonempty(source.license) && nonempty(source.accessed), 'Missing source URL/license/accessed date');
    let url;
    try { url = new URL(source.url); } catch { throw new TypeError('Invalid source URL'); }
    require(['http:', 'https:'].includes(url.protocol), 'Invalid source URL protocol');
    const date = new Date(`${source.accessed}T00:00:00Z`);
    require(/^\d{4}-\d{2}-\d{2}$/.test(source.accessed) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === source.accessed, 'Invalid source date');
  };
  require(data && data.historical === true && nonempty(data.snapshot), 'Historical snapshot is required');
  provenance(data.source);
  require(Array.isArray(data.districts) && data.districts.length > 0 && Array.isArray(data.pins), 'District and pin arrays required');
  const districts = new Set(), pins = new Set();
  for (const district of data.districts) {
    require(district && nonempty(district.id) && !districts.has(district.id), 'Invalid or duplicate district ID');
    require(nonempty(district.name) && nonempty(district.code) && nonempty(district.d), 'Incomplete district geometry/name/code');
    let rings;
    try { rings = parseRings(district.d); } catch { throw new TypeError('Invalid district geometry'); }
    require(rings.length > 0 && rings.every(ring => ring.length >= 3 && Math.abs(ring.reduce((sum, [x, y], i) => {
      const [nx, ny] = ring[(i + 1) % ring.length]; return sum + x * ny - nx * y;
    }, 0)) > 1e-9), 'Degenerate district geometry');
    provenance(district.source); districts.add(district.id);
  }
  for (const pin of data.pins) {
    require(pin && nonempty(pin.id) && !pins.has(pin.id), 'Invalid or duplicate pin ID');
    require(nonempty(pin.name) && nonempty(pin.category) && districts.has(pin.districtId), 'Incomplete pin or absent parent district');
    require(Array.isArray(pin.coordinates) && pin.coordinates.length === 2 && pin.coordinates.every(Number.isFinite) && Math.abs(pin.coordinates[0]) <= 180 && Math.abs(pin.coordinates[1]) <= 90, 'Invalid landmark coordinates');
    provenance(pin.source); pins.add(pin.id);
  }
  return data;
}
