import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

test('shipped house GLB is compressed, self-contained and within its geometry budget', async () => {
  const binary = await readFile(new URL('../assets/house-prince.glb', import.meta.url));
  assert.equal(binary.readUInt32LE(0), 0x46546c67);
  assert.equal(binary.readUInt32LE(4), 2);
  assert.equal(binary.readUInt32LE(8), binary.length);
  const document = JSON.parse(binary.toString('utf8', 20, 20 + binary.readUInt32LE(12)).trim());
  const primitives = document.meshes.flatMap(mesh => mesh.primitives);
  const triangles = primitives.reduce((sum, primitive) => sum + document.accessors[primitive.indices].count / 3, 0);
  assert.ok(triangles > 0 && triangles <= 50000, `${triangles} triangles`);
  assert.ok(primitives.length <= 20, `${primitives.length} primitives`);
  assert.ok(binary.length < 1000000, `${binary.length} bytes`);
  assert.ok(document.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.ok(!document.images?.length, 'this material-only model must not introduce texture downloads');
  assert.ok(!document.buffers.some(buffer => buffer.uri), 'all buffers must stay inside the GLB');
  assert.ok(!document.cameras?.length, 'source render cameras must not ship');
  const metadata = JSON.parse(await readFile(new URL('../assets/house-prince-model.json', import.meta.url), 'utf8'));
  assert.equal(metadata.web.sha256, createHash('sha256').update(binary).digest('hex'));
  assert.equal(metadata.web.bytes, binary.length);
  assert.equal(metadata.web.triangles, triangles);
});
