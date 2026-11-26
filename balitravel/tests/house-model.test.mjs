import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Production behavior under test: GPU lifecycle, fallback and on-demand rendering.
// WebGL/MapLibre are replaced here; browser verification exercises the real renderer.
const source = await readFile(new URL('../src/house-model.js', import.meta.url), 'utf8');
const { createHouseModelLayer } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const runtimeSource = await readFile(new URL('../vendor/three/runtime.js', import.meta.url), 'utf8');
const { Matrix4, Vector3 } = await import(`data:text/javascript;base64,${Buffer.from(runtimeSource).toString('base64')}`);
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
function fixture({ load, visible = true, shaderFailure = false, drawCalls = 12 } = {}) {
  const calls = { frames: 0, repaint: 0, disposed: 0, geometry: 0, material: 0, ready: 0, errors: [], listeners: new Map() };
  const mesh = { isMesh: true, geometry: { dispose() { calls.geometry++; } },
    material: { dispose() { calls.material++; } } };
  const root = { traverse(callback) { callback(mesh); } };
  class Light { constructor() { this.position = { set() { return { normalize() {} }; } }; } }
  const runtime = { THREE: {
    Camera: class { constructor() { calls.camera = this; } }, Matrix4, Vector3, AmbientLight: Light, DirectionalLight: Light,
    Scene: class { add() {} },
    WebGLRenderer: class {
      constructor() { this.debug = {}; this.info = { render: { calls: drawCalls, triangles: drawCalls ? 24000 : 0 } }; }
      resetState() {} render() { if (shaderFailure) this.debug.onShaderError?.(); calls.frames++; } dispose() { calls.disposed++; }
    }
  }, GLTFLoader: class { setMeshoptDecoder() { return this; } loadAsync() { return load ? load(root) : Promise.resolve({ scene: root }); } } };
  const library = { MercatorCoordinate: { fromLngLat(position) {
    calls.position = position; return { x: 0.5, y: 0.5, z: 0, meterInMercatorCoordinateUnits: () => 1e-8 };
  } } };
  const map = { getCanvas: () => ({}), triggerRepaint() { calls.repaint++; },
    on(name, fn) { calls.listeners.set(name, fn); }, off(name) { calls.listeners.delete(name); } };
  const layer = createHouseModelLayer({ library, loadRuntime: () => Promise.resolve(runtime),
    isVisible: () => visible, onReady: () => { calls.ready++; }, onError: error => calls.errors.push(error.message) });
  return { calls, layer, map, root, render: () => layer.render({}, { defaultProjectionData: { mainMatrix: Array(16).fill(0) } }) };
}
test('creates a geographically anchored 3D layer and signals readiness only after rendering', async () => {
  const f = fixture();
  assert.ok(f.layer, 'a real custom layer is required');
  assert.equal(f.layer.type, 'custom'); assert.equal(f.layer.renderingMode, '3d');
  f.layer.onAdd(f.map, {}); await flush();
  assert.deepEqual(f.calls.position, [105.72370, 9.28409]);
  assert.equal(f.calls.ready, 0, 'download success must not hide fallback before first frame');
  assert.equal(f.calls.repaint, 1);
  f.render(); f.render();
  assert.equal(f.calls.ready, 1);
  assert.equal(f.calls.repaint, 1, 'static model must not schedule an endless repaint loop');
  assert.equal(f.layer.diagnostics().triangles, 24000);
  assert.equal(f.layer.diagnostics().drawCalls, 12);
});
test('points the street roof dormer and entrance gable toward the river bank', async () => {
  const f = fixture();
  f.layer.onAdd(f.map, {}); await flush();
  f.layer.render({}, { defaultProjectionData: { mainMatrix: new Matrix4().elements } });
  // Both pointed features face glTF -Z (Blender +Y), verified in the source scene.
  const facing = new Vector3(0, 0, -1).transformDirection(f.calls.camera.projectionMatrix);
  // Mercator east/south direction from the house anchor to the nearest river bank
  // [105.7239672453, 9.2838219317], on OpenFreeMap water feature 1330118704.
  const towardRiver = new Vector3(0.7013347674570042, 0.7128320587319497, 0);
  assert.ok(facing.dot(towardRiver) > Math.cos(Math.PI / 180),
    `pointed street facade must face the river within 1 degree; got ${facing.toArray()}`);
  f.layer.onRemove();
});
test('does not render or schedule a frame while the chapter is hidden', async () => {
  const f = fixture({ visible: false });
  assert.ok(f.layer); f.layer.onAdd(f.map, {}); await flush(); f.render();
  assert.equal(f.calls.frames, 0); assert.equal(f.calls.repaint, 0); assert.equal(f.calls.ready, 0);
});
test('reports a model load error and disposes the renderer', async () => {
  const f = fixture({ load: () => Promise.reject(new Error('GLB offline')) });
  assert.ok(f.layer); f.layer.onAdd(f.map, {}); await flush();
  assert.deepEqual(f.calls.errors, ['GLB offline']);
  assert.equal(f.layer.diagnostics().status, 'fallback');
  assert.equal(f.calls.disposed, 1); assert.equal(f.calls.ready, 0);
});
test('disposes geometry/materials exactly once even when the GLB arrives after removal', async () => {
  let resolve;
  const f = fixture({ load: () => new Promise(done => { resolve = done; }) });
  assert.ok(f.layer); f.layer.onAdd(f.map, {}); await flush();
  f.layer.onRemove(); f.layer.onRemove(); resolve({ scene: f.root }); await flush();
  assert.equal(f.calls.geometry, 1); assert.equal(f.calls.material, 1);
  assert.equal(f.calls.disposed, 1); assert.equal(f.calls.ready, 0); assert.equal(f.calls.repaint, 0);
  assert.equal(f.calls.listeners.size, 0);
});
test('context loss restores the fallback and context restoration requests one new frame', async () => {
  const f = fixture();
  assert.ok(f.layer); f.layer.onAdd(f.map, {}); await flush(); f.render();
  f.calls.listeners.get('webglcontextlost')();
  assert.equal(f.layer.diagnostics().status, 'fallback');
  assert.equal(f.calls.errors.length, 1);
  f.calls.listeners.get('webglcontextrestored')(); f.render();
  assert.equal(f.calls.ready, 2);
  f.layer.onRemove(); assert.equal(f.calls.listeners.size, 0);
});
test('recovers when WebGL restores before the pending GLB has arrived', async () => {
  let resolve;
  const f = fixture({ load: () => new Promise(done => { resolve = done; }) });
  f.layer.onAdd(f.map, {}); await flush();
  f.calls.listeners.get('webglcontextlost')();
  f.calls.listeners.get('webglcontextrestored')();
  resolve({ scene: f.root }); await flush(); f.render();
  assert.equal(f.calls.ready, 1);
  assert.equal(f.layer.diagnostics().status, 'ready');
});
test('shader compilation failures retain fallback even when Three does not throw by default', async () => {
  const f = fixture({ shaderFailure: true });
  f.layer.onAdd(f.map, {}); await flush(); f.render();
  assert.equal(f.calls.ready, 0);
  assert.equal(f.layer.diagnostics().status, 'fallback');
  assert.match(f.calls.errors[0], /shader/i);
  assert.equal(f.calls.disposed, 1);
});
test('an empty render does not hide the fallback', async () => {
  const f = fixture({ drawCalls: 0 });
  f.layer.onAdd(f.map, {}); await flush(); f.render();
  assert.equal(f.calls.ready, 0);
});
