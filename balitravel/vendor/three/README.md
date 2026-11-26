# Local Three.js ES modules

Pinned `three@0.187.0` (revision 187), verified against the official npm registry
on 2026-11-26. Package integrity and individual source/output SHA-256 values
are recorded in `manifest.json`. The browser entry is now **`runtime.js`**:
one minified, tree-shaken ESM built with pinned official **esbuild 0.28.2**.
The original local modules remain available for rebuilds. No import map,
project npm installation, runtime bundler, or runtime CDN is required.

From a module under `src/`:

```js
const { GLTFLoader, MeshoptDecoder, ...THREE } =
  await import('../vendor/three/runtime.js');

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const gltf = await loader.loadAsync(localModelURL);
```

The bundle exports exactly `Camera`, `Scene`, `AmbientLight`, `DirectionalLight`,
`WebGLRenderer`, `Matrix4`, `Vector3`, `GLTFLoader`, and `MeshoptDecoder`.
It contains no ESM imports or split chunks: load only `runtime.js` in the
application, not `runtime-entry.js` or the original modules.

Serve over HTTP(S) with a JavaScript MIME type. Meshopt WASM is embedded in the
bundle; there is no separate WASM URL or worker to serve. Do not call `useWorkers()`
unless deliberately enabling the decoder's optional Blob workers.

## Retained source dependency closure

```text
three.module.js -> three.core.js
GLTFLoader.js -> three.module.js + BufferGeometryUtils.js + SkeletonUtils.js
BufferGeometryUtils.js -> three.module.js
SkeletonUtils.js -> three.module.js
meshopt_decoder.module.js -> embedded WASM (no module imports)
```

The only retained upstream source changes are three bare `from 'three'` imports rewritten
to `from '../../three.module.js'` in the loader and its two utility modules.
All six runtime files belong to the same pinned release. Keep them together.

Browser runtime: **647,607 bytes raw**, **163,949 bytes gzip** (gzip level 9),
a **72.25% raw reduction** from the original six-module total of 2,333,552 bytes.
Without HTTP compression, `runtime.js` transfers 647,607 bytes. Retained source
modules total 2,333,552 bytes raw / 466,524 bytes separately gzipped and do not
load when the caller imports only the bundle. Hashes and sizes are in the manifest.

## Rebuild

`runtime-entry.js` contains six lines of explicit local re-exports. The build
uses standard JavaScript minification and tree shaking, with no property
mangling, custom shader processing, or shader string minification.

Install the pinned build tool outside the website (PowerShell):

```powershell
npm.cmd install --prefix "D:\cache\temp\opencode\balitravel-real3d\vendor-tools\esbuild-0.28.2" --save-exact --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org esbuild@0.28.2
```

Run from `D:\OpenCode\Balitravel\vendor\three`:

```powershell
& "D:\cache\temp\opencode\balitravel-real3d\vendor-tools\esbuild-0.28.2\node_modules\.bin\esbuild.cmd" runtime-entry.js --bundle --minify --tree-shaking=true --format=esm --platform=browser --target=es2020 --legal-comments=inline --outfile=runtime.js
```

The manifest records the official esbuild and native binary package tarball
URLs/integrities, tool version, source version, entry hash, bundle SHA-256,
input contribution sizes, and this rebuild command. Keep both license files
with the distribution. No source map or separate legal-comment payload is emitted.

Supports ordinary glTF/GLB and Meshopt compressed geometry. Draco geometry and
KTX2/Basis textures require additional loaders/decoders and are not included.
External buffers/textures referenced by a model still resolve relative to its
URL; package the model with local assets to keep its loading offline.

For a MapLibre custom layer, construct the renderer with MapLibre's existing
canvas and GL context, set `renderer.autoClear = false`, and call
`renderer.resetState()` immediately before rendering your scene. Use the map's
render lifecycle; this package does not start a render loop. Integration and
visual verification belong to the calling custom layer.

`LICENSE` covers Three.js; `LICENSE.meshoptimizer` and the decoder's retained
copyright header cover embedded meshoptimizer 1.1. Provenance sources include
the exact npm tarball and pinned upstream license URL in `manifest.json`.
