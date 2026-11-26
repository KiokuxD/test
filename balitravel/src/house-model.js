// A static georeferenced model shares MapLibre's WebGL context and render schedule.
async function loadRuntime() {
  const { GLTFLoader, MeshoptDecoder, ...THREE } = await import('../vendor/three/runtime.js');
  return { THREE, GLTFLoader, MeshoptDecoder };
}

export function createHouseModelLayer({ library, isVisible = () => true,
  onReady = () => {}, onError = () => {}, loadRuntime: load = loadRuntime,
  modelUrl = 'assets/house-prince.glb' }) {
  let map, THREE, renderer, scene, camera, root, transform, projection;
  let removed = false, lost = false, announced = false, failed = false;
  let status = 'loading', error = null, drawCalls = 0, triangles = 0;

  function disposeRoot(object) {
    const resources = new Set();
    object?.traverse(node => {
      if (node.geometry) resources.add(node.geometry);
      for (const material of [node.material].flat().filter(Boolean)) {
        resources.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      }
    });
    resources.forEach(resource => resource.dispose());
  }
  function release() {
    disposeRoot(root); root = undefined;
    renderer?.dispose(); renderer = undefined;
    scene = camera = undefined;
  }
  function fallback(reason, permanent = false) {
    if (removed) return;
    error = String(reason?.message || reason);
    status = 'fallback'; announced = false;
    failed ||= permanent;
    onError(reason);
  }
  function contextLost() {
    lost = true;
    fallback(new Error('3D context lost'));
  }
  function contextRestored() {
    lost = false;
    if (!removed && !failed) {
      status = 'loading';
      if (root && renderer && isVisible()) map.triggerRepaint();
    }
  }
  return {
    id: 'house-model', type: 'custom', renderingMode: '3d',
    onAdd(owner, gl) {
      map = owner;
      map.on('webglcontextlost', contextLost);
      map.on('webglcontextrestored', contextRestored);
      Promise.resolve().then(load).then(async runtime => {
        if (removed) return;
        THREE = runtime.THREE;
        camera = new THREE.Camera(); scene = new THREE.Scene();
        scene.add(new THREE.AmbientLight(0xffffff, 1.8));
        const sunlight = new THREE.DirectionalLight(0xfff4e6, 2.2);
        sunlight.position.set(-25, 45, 35).normalize(); scene.add(sunlight);
        renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl });
        renderer.autoClear = false;
        renderer.debug.onShaderError = () => { throw new Error('3D shader compilation failed'); };
        const origin = library.MercatorCoordinate.fromLngLat([105.72370, 9.28409], 0);
        // Scene units are an illustrative metre convention, not surveyed dimensions.
        const scale = origin.meterInMercatorCoordinateUnits();
        transform = new THREE.Matrix4().makeTranslation(origin.x, origin.y, origin.z)
          .scale(new THREE.Vector3(scale, -scale, scale))
          .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))
          // The -Z street dormer/entrance gables face the river to the southeast.
          .multiply(new THREE.Matrix4().makeRotationY(-3 * Math.PI / 4));
        projection = new THREE.Matrix4();
        const loader = new runtime.GLTFLoader();
        if (runtime.MeshoptDecoder) loader.setMeshoptDecoder(runtime.MeshoptDecoder);
        const gltf = await loader.loadAsync(modelUrl);
        if (removed) { disposeRoot(gltf.scene); return; }
        root = gltf.scene; scene.add(root);
        if (!lost && isVisible()) map.triggerRepaint();
      }).catch(reason => {
        if (!removed) { release(); fallback(reason, true); }
      });
    },
    render(gl, args) {
      if (removed || lost || !root || !renderer || !isVisible() || status === 'fallback') return;
      try {
        camera.projectionMatrix = projection.fromArray(args.defaultProjectionData.mainMatrix).multiply(transform);
        renderer.resetState();
        renderer.render(scene, camera);
        drawCalls = renderer.info.render.calls; triangles = renderer.info.render.triangles;
        if (!announced && drawCalls > 0 && triangles > 0) {
          announced = true; status = 'ready'; error = null;
          onReady();
        }
      } catch (reason) { release(); fallback(reason, true); }
    },
    onRemove() {
      if (removed) return;
      removed = true; status = 'disposed';
      map?.off('webglcontextlost', contextLost);
      map?.off('webglcontextrestored', contextRestored);
      release();
    },
    diagnostics() { return { status, error, drawCalls, triangles }; }
  };
}
