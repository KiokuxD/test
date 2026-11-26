/** Usage: node tools/compress-house-model.mjs RAW.glb ISOLATED_NPM_PREFIX */
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const [input, prefix] = process.argv.slice(2);
if (!input || !prefix) throw new Error('Pass a raw GLB and isolated npm tools prefix.');
const require = createRequire(pathToFileURL(resolve(prefix, 'package.json')));
const load = name => import(pathToFileURL(require.resolve(name)).href);
const [{ NodeIO }, { ALL_EXTENSIONS }, { meshopt }, { MeshoptEncoder, MeshoptDecoder }] = await Promise.all([
  load('@gltf-transform/core'), load('@gltf-transform/extensions'), load('@gltf-transform/functions'), load('meshoptimizer')
]);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder
});
const raw = await readFile(resolve(input));
const document = await io.readBinary(raw);
await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
const binary = Buffer.from(await io.writeBinary(document));
const json = JSON.parse(binary.toString('utf8', 20, 20 + binary.readUInt32LE(12)).trim());
const primitives = json.meshes.flatMap(mesh => mesh.primitives);
const metadataUrl = new URL('../assets/house-prince-model.json', import.meta.url);
const metadata = JSON.parse(await readFile(metadataUrl, 'utf8'));
metadata.web = {
  bytes: binary.length, sha256: createHash('sha256').update(binary).digest('hex'),
  triangles: primitives.reduce((sum, primitive) => sum + json.accessors[primitive.indices].count / 3, 0),
  primitives: primitives.length, compression: 'EXT_meshopt_compression',
  tools: { gltfTransform: '4.5.1', meshoptimizer: '1.3.0' }
};
metadata.raw = { bytes: raw.length, sha256: createHash('sha256').update(raw).digest('hex') };
metadata.bytes = metadata.web.bytes;
metadata.sha256 = metadata.web.sha256;
metadata.optimization.compression = 'EXT_meshopt_compression; glTF Transform meshopt medium';
await writeFile(new URL('../assets/house-prince.glb', import.meta.url), binary);
await writeFile(metadataUrl, JSON.stringify(metadata, null, 2) + '\n');
console.log(JSON.stringify(metadata.web, null, 2));
