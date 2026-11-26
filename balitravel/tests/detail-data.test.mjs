import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const text = await readFile(new URL('../src/detail-data.js', import.meta.url), 'utf8');
const geometry = await readFile(new URL('../src/svg-geometry.js', import.meta.url), 'utf8');
const moduleURL = value => `data:text/javascript;base64,${Buffer.from(value).toString('base64')}`;
const { validateDetailData } = await import(moduleURL(text.replace('./svg-geometry.js', moduleURL(geometry))));
const source = { url: 'https://example.org/data', license: 'CC BY 3.0 IGO', accessed: '2026-11-17' };
const fixture = () => ({ snapshot: '2020', historical: true, source: { ...source },
  districts: [{ id: 'district-1', name: 'Đơn vị thử nghiệm', code: 'source-id-1', d: 'M0 0L10 0L10 10L0 10Z', source: { ...source } }],
  pins: [{ id: 'pin-1', name: 'Điểm thử nghiệm', districtId: 'district-1', category: 'heritage', coordinates: [105.7, 9.3], source: { ...source } }] });

test('valid historical data retains stable IDs and source metadata', () => {
  const input = fixture();
  assert.equal(validateDetailData(input), input);
});

test('missing provenance and incomplete dates are rejected before rendering', () => {
  for (const target of ['source', 'districts', 'pins']) {
    for (const key of ['url', 'license', 'accessed']) {
      const data = fixture();
      delete (target === 'source' ? data.source : data[target][0].source)[key];
      assert.throws(() => validateDetailData(data), /source/i);
    }
  }
  const data = fixture(); data.source.accessed = '2026-02-31';
  assert.throws(() => validateDetailData(data), /source/i);
});

test('duplicate IDs, absent parent district and fabricated nonfinite coordinates reject', () => {
  const mutations = [
    d => d.districts.push({ ...d.districts[0] }),
    d => d.pins.push({ ...d.pins[0] }),
    d => d.pins[0].districtId = 'unknown',
    d => d.pins[0].coordinates = [NaN, 9],
    d => d.pins[0].coordinates = [105, 91],
    d => d.districts[0].d = '',
    d => d.historical = false,
    d => d.snapshot = ''
  ];
  for (const mutate of mutations) {
    const data = fixture(); mutate(data);
    assert.throws(() => validateDetailData(data));
  }
});

test('invalid paths and zero-area districts reject before DOM creation', () => {
  for (const d of ['not-a-path', 'M0 0LNaN 10Z', 'M0 0Z', 'M0 0L5 0L10 0Z']) {
    const data = fixture(); data.districts[0].d = d;
    assert.throws(() => validateDetailData(data), /geometry/i);
  }
});
