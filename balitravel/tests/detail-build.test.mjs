import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const artifact = new URL('data/bac-lieu-districts.json', root);
const load = () => JSON.parse(readFileSync(artifact, 'utf8'));

test('historical artifact has seven stable dataset IDs and explicit provenance', () => {
  assert.ok(existsSync(artifact), 'district artifact must exist');
  const data = load();
  assert.equal(data.historical, true);
  assert.equal(data.snapshot, '2020');
  assert.deepEqual(data.pins, []);
  assert.equal(new Set(data.districts.map(d => d.id)).size, 7);
  const ids = JSON.parse(readFileSync(new URL('docs/research/phase-2-data-audit.json', root))).spatial_member_ids;
  assert.deepEqual(data.districts.map(d => d.code).sort(), ids.sort());
  for (const d of data.districts) {
    assert.equal(d.source.codeSystem, 'geoBoundaries shapeID (not government code)');
    for (const key of ['url', 'license', 'accessed']) assert.ok(d.source[key]);
  }
  for (const item of data.source.files) {
    const bytes = readFileSync(new URL(item.path, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256);
  }
  assert.equal(data.source.files.find(f => f.path.endsWith('ADM2-metaData.json')).sha256,
    '36ed49efec3a8a553bbb0e62b1e8aa05235262a3286b86dceb7aedd8928e1181');
});

test('district coordinates use the independently computed Phase 1 Mercator fit', () => {
  const vn34 = JSON.parse(readFileSync('D:/cache/temp/opencode/geo/vn34.geojson', 'utf8'));
  const mercatorY = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const mercatorX = lon => lon * Math.PI / 180;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const { geometry } of vn34.features) {
    const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
    for (const ring of rings) {
      const lon = ring.reduce((a, p) => a + p[0], 0) / ring.length;
      const lat = ring.reduce((a, p) => a + p[1], 0) / ring.length;
      if (lon < 102 || lon > 110.2 || lat < 8 || lat > 23.6) continue;
      for (const [x, y] of ring) {
        minX = Math.min(minX, mercatorX(x)); maxX = Math.max(maxX, mercatorX(x));
        minY = Math.min(minY, mercatorY(y)); maxY = Math.max(maxY, mercatorY(y));
      }
    }
  }
  const scale = 1520 / (maxY - minY);
  const offsetX = 500 - (minX + maxX) / 2 * scale;
  const source = JSON.parse(readFileSync(new URL('data/sources/bac-lieu-adm2-source-features.geojson', root)));
  for (const feature of source.features) {
    const [lon, lat] = feature.geometry.coordinates[0][0];
    const district = load().districts.find(d => d.code === feature.properties.shapeID);
    const first = district.d.match(/^M ([^ ]+) ([^ ]+)/).slice(1).map(Number);
    assert.ok(Math.abs(first[0] - (mercatorX(lon) * scale + offsetX)) < 1e-10);
    assert.ok(Math.abs(first[1] - ((maxY - mercatorY(lat)) * scale + 40)) < 1e-10);
  }
});

test('serialized districts form a valid non-overlapping exact union with interior anchors', () => {
  assert.ok(existsSync(artifact), 'district artifact must exist');
  const code = String.raw`
import sys,json,re
sys.path.insert(0,'D:/cache/temp/opencode/balitravel-p2-tools')
import shapely
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
def geometry(d):
    rings=[]
    for part in d.split('M ')[1:]:
        values=[float(x) for x in re.findall(r'[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?',part)]
        rings.append(Polygon(list(zip(values[::2],values[1::2]))))
    result=rings[0]
    for ring in rings[1:]: result=result.symmetric_difference(ring)
    return result
data=json.load(open('data/bac-lieu-districts.json',encoding='utf-8'))
districts=[geometry(d['d']) for d in data['districts']]
assert all(g.is_valid for g in districts)
assert shapely.coverage_is_valid(districts)
for i,a in enumerate(districts):
    assert a.contains(Point(data['districts'][i]['anchor']))
    for b in districts[i+1:]: assert a.intersection(b).area == 0
union=unary_union(districts)
assert union.is_valid
assert union.equals(geometry(data['silhouette']['d']))
assert list(union.bounds)==data['bounds']
assert data['diagnostics']['topology']['rawCoverageValid'] is True
assert data['diagnostics']['topology']['repaired'] is False
print('GEOS: valid coverage, zero overlap, exact silhouette, interior anchors')
`;
  const result = spawnSync('py', ['-3.12', '-c', code], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('builder reproduces the checked artifact with the Phase 1 projection', () => {
  const result = spawnSync('py', ['-3.12', 'tools/build-detail-data.py', '--check'], {
    cwd: root, encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
