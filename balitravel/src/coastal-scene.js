// Illustrative metre-scale geometry, guided by the supplied image; not a site survey.
const clamp = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
const loadLocalRuntime = () => import('../vendor/three/runtime.js?v=20261203-performance');

export function sampleCoastalCamera(progress) {
  const p = clamp(progress), t = p * p * (3 - 2 * p);
  return { progress: p, position: [12 * (1 - t), 1.65 + (18 - 1.65) * (1 - t), 38 - 28 * t],
    target: [0, 1.65, -140], horizon: .5 + .095 * t, vanishingX: .5 - .034 * t, fov: 52 };
}

function buildWorld(T, resources, textures) {
  const scene = new T.Scene(), rotors = [];
  const own = resource => { resources.add(resource); return resource; };
  const box = own(new T.BoxGeometry(1, 1, 1));
  const cylinder = own(new T.CylinderGeometry(.5, .5, 1, 12));
  const towerGeometry = own(new T.CylinderGeometry(.64, 1.22, 1, 16));
  const sphere = own(new T.SphereGeometry(1, 16, 10));
  const material = (color, roughness = .8, metalness = 0) => own(new T.MeshStandardMaterial({ color, roughness, metalness }));
  const concrete = material(0xf3f4ef), edge = material(0xe1e6e1), rail = material(0xa1b4b5, .65, .06);
  concrete.map = edge.map = textures.concrete;
  concrete.normalMap = edge.normalMap = textures.concreteNormal;
  concrete.normalScale.set(.32, .32); edge.normalScale.set(.24, .24);
  const paint = material(0xe1e9e7, .62), foundation = material(0x778f94);
  function mesh(geometry, mat, x, y, z, sx, sy, sz, parent = scene) {
    const item = new T.Mesh(geometry, mat);
    item.position.set(x, y, z); item.scale.set(sx, sy, sz); parent.add(item); return item;
  }
  function batch(name, geometry, mat, transforms) {
    const item = new T.InstancedMesh(geometry, mat, transforms.length), dummy = new T.Object3D();
    item.name = name;
    transforms.forEach(([x, y, z, sx, sy, sz, angle = 0], i) => {
      dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix(); item.setMatrixAt(i, dummy.matrix);
    });
    item.instanceMatrix.needsUpdate = true; item.computeBoundingSphere(); scene.add(item); return item;
  }
  // Reuse one bay's geometry across the full pier; deck top is the walking datum y=0.
  const decks = [], edges = [], posts = [], beams = [], supports = [], seams = [];
  // Keep near detail; longer distant bays carry the endpoint below one screen pixel.
  for (let i = 0; i < 250; i++) {
    const span = i < 150 ? 3 : 30, z = i < 150 ? 30 - i * 3 : -420 - (i - 150) * 30;
    decks.push([0, -.16, z - span / 2, 3.3, .32, span]);
    seams.push([0, .003, z, 3.25, .005, .014]);
    for (const side of [-1, 1]) {
      edges.push([side * 2.29, -.025, z - span / 2, 1.28, .45, span]);
      posts.push([side * 2.83, .75, z, .13, 1.1, .13]);
      for (const y of [.4, .79, 1.18]) {
        beams.push([side * 2.83, y, z - span / 2, .08, .095, span]);
      }
      if (i % 2 === 0) supports.push([side * 2.15, -2.35, z, .5, 4.4, .5]);
    }
  }
  batch('coastal-deck', box, concrete, decks).receiveShadow = true;
  const curbs = batch('coastal-curbs', box, edge, edges); curbs.castShadow = curbs.receiveShadow = true;
  batch('coastal-rail-posts', box, rail, posts).castShadow = true;
  batch('coastal-rail-beams', box, rail, beams).castShadow = true;
  batch('coastal-supports', cylinder, foundation, supports);
  batch('coastal-deck-seams', box, edge, seams);
  // One tapered, swept airfoil silhouette shared by every blade, rather than box paddles.
  const blade = own(new T.BufferGeometry());
  const sections = [[.9, .16, 0], [2.4, .55, -.08], [5.3, .49, -.30], [10.8, .32, -.72], [17.4, .12, -1.15], [20.5, .012, -1.4]];
  const vertices = [], indices = [];
  for (const [y, width, sweep] of sections) {
    vertices.push(sweep - width, y, 0, sweep + width, y, 0, sweep, y, .14);
  }
  for (let i = 0; i < sections.length - 1; i++) {
    const a = i * 3, b = a + 3;
    indices.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2, a + 2, b + 2, a, a, b + 2, b);
  }
  indices.push(0, 1, 2, 15, 17, 16);
  blade.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  blade.setIndex(indices); blade.computeVertexNormals();
  // Match image-space silhouettes, not a surveyed turbine layout. Offshore anchors
  // are six distinct rotors; the near row is almost edge-on beside the right rail.
  const locations = [], referenceAspect = 1052 / 610, viewHeight = 2 * Math.tan(52 * Math.PI / 360);
  const offshore = [[.208,.497,.75],[.296,.535,.03],[.390,.545,.08],[.634,.533,.48],[.702,.530,.1],[.778,.503,-.5]];
  offshore.forEach(([u,v,phase]) => {
    const depth = (73.55 - 1.65) / ((.595 - v) * viewHeight);
    locations.push({x:(u-.466)*depth*viewHeight*referenceAspect,z:10-depth,y:-2.2,height:75,width:1.25,yaw:0,phase,row:'offshore',radius:45});
  });
  [110,240,355,520,730,1030,1450].forEach((depth,i) => locations.push({
    x:9.6,z:10-depth,y:-.1,height:75,width:i===0?1.75:1.3,yaw:-Math.PI/2+.045,
    phase:i*.21,row:'pier',radius:43}));
  const towers=[], foundations=[], nacelles=[];
  locations.forEach(({x,z,y,height,width,yaw,phase,row,radius}) => {
    const tower = new T.Group(); tower.name='coastal-turbine'; tower.position.set(x,y,z); tower.rotation.y=yaw; scene.add(tower);
    towers.push([x,y+height/2,z,width,height,width]);
    foundations.push([x,-1,z,width*2.7,2.4,width*2.7]);
    nacelles.push([x,y+height+.75,z,width*1.7,1.5,width*4,yaw]);
    const rotor = new T.Group(); rotor.name = 'coastal-rotor'; rotor.position.set(0,height+.75,width*2.25);
    rotor.userData.phase=phase;rotor.userData.row=row;tower.add(rotor);rotors.push(rotor);
    mesh(sphere,paint,0,0,.12,width*.64,width*.64,width*.85,rotor);
    const wings=new T.InstancedMesh(blade,paint,3),dummy=new T.Object3D();wings.name='coastal-blades';
    for(let j=0;j<3;j++){
      dummy.rotation.set(0,0,j*Math.PI*2/3);dummy.scale.setScalar(radius/20.5);dummy.updateMatrix();wings.setMatrixAt(j,dummy.matrix);
    }
    wings.instanceMatrix.needsUpdate=true;wings.computeBoundingSphere();rotor.add(wings);
  });
  batch('coastal-towers',towerGeometry,paint,towers);
  batch('coastal-foundations',cylinder,foundation,foundations);
  batch('coastal-nacelles',box,paint,nacelles);
  const skyFill = mesh(own(new T.SphereGeometry(9000, 16, 10)), own(new T.MeshBasicMaterial({
    color: 0x067cbe, side: T.BackSide, depthWrite: false, toneMapped: false, fog: false })), 0, 0, 0, 1, 1, 1);
  skyFill.name = 'coastal-sky-fill'; skyFill.renderOrder = -2;
  // User-supplied perspective image, kept intact on a distant front face.
  // Uniform scale preserves its native aspect; foreground sea masks the lower sky.
  const imageAspect = textures.sky.image?.width / textures.sky.image?.height || 1215 / 864;
  const sky = mesh(own(new T.PlaneGeometry(imageAspect, 1)), own(new T.MeshBasicMaterial({
    map: textures.sky, depthWrite: false, toneMapped: false, fog: false })), 0, 465, -4990, 1, 1, 1);
  sky.name = 'coastal-sky'; sky.renderOrder = -1;
  const water = own(new T.Water(own(new T.PlaneGeometry(16000, 16000)), {
    textureWidth: 384, textureHeight: 384, waterNormals: textures.waterNormal, reflectionStrength: .12, diffuseTint: 0x94c9ef,
    sunDirection: new T.Vector3(-90, 60, 40).normalize(), sunColor: 0xfffbef,
    waterColor: 0x3a91b3, distortionScale: 2.5, fog: true
  }));
  const waterMaterial = own(water.material); waterMaterial.uniforms.size.value = 6.4;
  waterMaterial.uniforms.sunColor.value.multiplyScalar(1.15);
  water.position.set(0, -2.2, -300); scene.add(water);
  water.rotation.x = -Math.PI / 2; water.name = 'coastal-water';
  scene.fog = new T.FogExp2(0x84b5ca, .00014);
  scene.add(new T.HemisphereLight(0xc9e6ff, 0x74858a, 1.4));
  const sun = new T.DirectionalLight(0xfffbef, 4.6); sun.position.set(-90, 60, 22); scene.add(sun);
  sun.target.position.set(0, 0, -18); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, {left: -48, right: 48, top: 60, bottom: -60, near: 1, far: 220});
  sun.shadow.bias = -.00015; sun.shadow.normalBias = .025;
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; own(sun.shadow);
  return { scene, rotors, waterMaterial, sky };
}

/** Controller owns time, visibility and resize events. No animation loop is installed here. */
export function createCoastalScene({ host, win = globalThis.window, loadRuntime = loadLocalRuntime } = {}) {
  let disposed = false, isReady = false, renderer, canvas, camera, world, settle;
  let status = 'loading', current = { progress: 0, time: 0, reducedMotion: false };
  let width = 1, height = 1, drawCalls = 0, triangles = 0, waveTime = 0, renderedFrames = 0;
  let paintedProgress, viewportDirty = true;
  const errors = [], resources = new Set();
  const ready = new Promise(resolve => { settle = resolve; });
  function release() {
    canvas?.removeEventListener('webglcontextlost', contextLost);
    world?.scene.traverse(node => { if (node.isInstancedMesh) node.dispose(); });
    resources.forEach(resource => resource.dispose()); resources.clear();
    renderer?.dispose(); renderer = undefined;
    canvas?.remove(); canvas = undefined; world = undefined; camera = undefined;
  }
  function fail(reason) {
    if (disposed) return;
    errors.push(String(reason?.message || reason)); status = 'fallback'; isReady = false;
    release(); settle(false);
  }
  function contextLost(event) {
    event?.preventDefault(); fail(new Error('Coastal WebGL context lost'));
  }
  function resize() {
    if (disposed || !renderer || !camera) return;
    const rect = host.getBoundingClientRect?.();
    width = Math.max(1, Math.round(rect?.width || host.clientWidth || 1));
    height = Math.max(1, Math.round(rect?.height || host.clientHeight || 1));
    renderer.setPixelRatio(Math.max(1, Math.min(1.5, Number(win?.devicePixelRatio) || 1)));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    viewportDirty = true;
  }
  function paint() {
    if (disposed || !renderer || !world) return false;
    try {
      if (viewportDirty || paintedProgress !== current.progress) {
        const pose = sampleCoastalCamera(current.progress);
        camera.position.set(...pose.position); camera.lookAt(...pose.target);
        camera.setViewOffset(width, height, -width * (pose.vanishingX - .5), -height * (pose.horizon - .5), width, height);
        paintedProgress = current.progress;
      }
      waveTime = current.reducedMotion ? 0 : current.time;
      world.waterMaterial.uniforms.time.value = waveTime * .3;
      if (viewportDirty) {
        const skyViewHeight = 5000 * 2 * Math.tan(camera.fov * Math.PI / 360);
        // Cover tall horizons and the tilted camera's wider upper corners without stretching clouds.
        const skyOverscan = Math.max(1.16, 1 + camera.aspect * .06);
        const skyHeight = skyViewHeight * Math.max(.82, camera.aspect * skyOverscan / world.sky.geometry.parameters.width);
        world.sky.scale.setScalar(skyHeight);
        // Anchor the supplied cloud's peak while allowing ordinary viewport cropping.
        world.sky.position.y = 1.65 + (.595 - (.025 + (.5 - 144 / 864) * skyHeight / skyViewHeight)) * skyViewHeight;
        viewportDirty = false;
      }
      world.rotors.forEach(rotor => { rotor.rotation.z = rotor.userData.phase + waveTime * .19; });
      renderer.info.reset?.();
      renderer.render(world.scene, camera);
      renderedFrames++;
      drawCalls = renderer.info.render.calls; triangles = renderer.info.render.triangles;
      return true;
    } catch (reason) { fail(reason); return false; }
  }
  function render({ progress = current.progress, time = current.time, reducedMotion = false } = {}) {
    if (disposed || status === 'fallback') return;
    current = { progress: clamp(progress), time: Number.isFinite(time) ? time : 0, reducedMotion: Boolean(reducedMotion) };
    paint();
  }
  function diagnostics() {
    return { status, ready: isReady, disposed, drawCalls, triangles, renderedFrames,
      canvasCount: canvas && canvas.parentNode === host ? 1 : 0, currentProgress: current.progress,
      waveTime, rotorAngles: world?.rotors.map(rotor => rotor.rotation.z) || [],
      camera: sampleCoastalCamera(current.progress), width, height, errors: [...errors] };
  }
  function dispose() {
    if (disposed) return;
    disposed = true; isReady = false; status = 'disposed'; release(); settle(false);
  }
  Promise.resolve().then(() => disposed ? null : loadRuntime()).then(async T => {
    if (disposed || !T) return;
    if (!host?.appendChild) throw new Error('Coastal scene host is unavailable');
    canvas = host.ownerDocument.createElement('canvas');
    canvas.className = 'coastal-scene-canvas'; canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.info.autoReset = false; // Count both reflection and main passes in diagnostics.
    renderer.debug.onShaderError = () => { throw new Error('Coastal shader compilation failed'); };
    camera = new T.PerspectiveCamera(52, 1, .12, 10000);
    const textures = {}, loader = new T.TextureLoader();
    await Promise.all([
      ['waterNormal', 'waternormals.jpg', false], ['sky', 'sky-user.jpg', true],
      ['concrete', 'concrete-floor-diffuse.jpg', true], ['concreteNormal', 'concrete-floor-normal.jpg', false]
    ].map(([name, file, srgb]) => new Promise((resolve, reject) => {
      const texture = loader.load(`assets/coastal/${file}`, resolve, undefined, reject);
      resources.add(texture); textures[name] = texture;
      if (srgb) texture.colorSpace = T.SRGBColorSpace;
      if (name !== 'sky') texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.anisotropy = 4;
    })));
    if (disposed || status === 'fallback') return;
    world = buildWorld(T, resources, textures);
    canvas.addEventListener('webglcontextlost', contextLost);
    resize();
    if (!paint() || disposed) return;
    if (!drawCalls || !triangles) throw new Error('Coastal renderer produced no geometry');
    host.appendChild(canvas); isReady = true; status = 'ready'; settle(true);
  }).catch(fail);
  return { ready, render, resize, diagnostics, hasError: () => errors.length > 0, dispose };
}
