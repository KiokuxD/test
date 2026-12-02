// A static georeferenced model shares MapLibre's WebGL context and render schedule.
async function loadRuntime() {
  const { GLTFLoader, MeshoptDecoder, ...THREE } = await import('../vendor/three/runtime.js?v=20261203-performance');
  return { THREE, GLTFLoader, MeshoptDecoder };
}

export function createHouseModelLayer({ library, isVisible = () => true,
  onReady = () => {}, onError = () => {}, loadRuntime: load = loadRuntime,
  modelUrl = 'assets/house-prince.glb', buildModel = null }) {
  let map, THREE, renderer, scene, camera, root, transform, projection;
  let removed = false, lost = false, announced = false, failed = false;
  let status = 'loading', error = null, drawCalls = 0, triangles = 0;
  const maskedBuildings = [];
  let maskDirty = true, masking = false, buildingStyle = '', tileCoverage;
  const buildingSources = new Set();
  const buildingLayers = () => (map.getStyle?.()?.layers || [])
    .filter(layer => layer.type === 'fill-extrusion' && !layer.id.startsWith('house-model-mask-'));
  function styleKey() {
    return JSON.stringify(buildingLayers().map(layer => {
      const mask = maskedBuildings.find(item => item.id === layer.id);
      return mask && JSON.stringify(layer.filter) === mask.appliedFilter ? {...layer,filter:mask.filter} : layer;
    }));
  }
  function sourceChanged(event) {
    if (buildingSources.has(event.sourceId)) maskDirty = true;
  }
  function styleChanged() {
    if (!masking && styleKey() !== buildingStyle) maskDirty = true;
  }
  function coverageKey() {
    // MapLibre 5.6 querySourceFeatures reads these same renderable tile IDs.
    // Cached tile reuse can change this set without emitting sourcedata.
    try {
      const sources = [];
      for (const id of [...buildingSources].sort()) {
        const cache = map.style?.sourceCaches?.[id];
        if (typeof cache?.getRenderableIds !== 'function') return null;
        const ids = cache.getRenderableIds();
        if (!Array.isArray(ids)) return null;
        sources.push([id, ids.slice().sort()]);
      }
      return JSON.stringify(sources);
    } catch { return null; } // Optional internal API: fall back to scanning every frame.
  }
  function restoreBuildings() {
    for (const {id,filter,replacementId} of maskedBuildings.splice(0)) {
      try {
        if (map.getLayer(id)) map.setFilter(id,filter);
        if (map.getLayer(replacementId)) map.removeLayer(replacementId);
        if (map.getSource(replacementId)) map.removeSource(replacementId);
      } catch { /* The old map may already be removed. */ }
    }
  }
  function overlaps(polygon, campus) {
    const insideRing = (p, ring) => {
      let inside = false;
      for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const a=ring[i],b=ring[j];
        if ((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
      }
      return inside;
    };
    const inside = (p, rings) => insideRing(p,rings[0]) && !rings.slice(1).some(ring=>insideRing(p,ring));
    if (polygon[0].some(p=>inside(p,campus)) || campus[0].some(p=>inside(p,polygon))) return true;
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    return polygon.some(ring=>campus.some(boundary=>ring.some((b,i)=>i>0 && boundary.some((d,j)=>{
      if (!j) return false;
      const a=ring[i-1],c=boundary[j-1];
      return [0,1].every(k=>Math.max(Math.min(a[k],b[k]),Math.min(c[k],d[k]))<=Math.min(Math.max(a[k],b[k]),Math.max(c[k],d[k])))
        && cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0;
    }))));
  }
  function maskBuildings() {
    if (!root?.userData?.footprint || !map.getStyle) return;
    const layers = buildingLayers();
    buildingSources.clear();
    for (const layer of layers) buildingSources.add(layer.source);
    for(const layer of layers) {
      let mask=maskedBuildings.find(item=>item.id===layer.id);
      const currentFilter = map.getFilter(layer.id);
      if (mask && JSON.stringify(currentFilter) !== mask.appliedFilter) {
        mask.filter = currentFilter; mask.key = undefined;
      }
      const original=mask ? mask.filter : currentFilter, groups=new Map();
      // Liberty merges many unrelated buildings into one MultiPolygon ID. Screen
      // picks can miss raised roofs; neither ID exclusion nor `within` clips it.
      for(const feature of map.querySourceFeatures(layer.source,{sourceLayer:layer['source-layer'],filter:original})) {
        if (feature.id == null) continue;
        if (!groups.has(feature.id)) groups.set(feature.id,{feature,polygons:new Map()});
        const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates:[];
        for(const polygon of polygons) groups.get(feature.id).polygons.set(JSON.stringify(polygon),polygon);
      }
      const ids=[],features=[];
      for(const {feature,polygons} of groups.values()) {
        const all=[...polygons.values()], kept=all.filter(polygon=>!overlaps(polygon,root.userData.footprint.coordinates));
        if (kept.length===all.length) continue;
        ids.push(feature.id);
        if (kept.length) features.push({type:'Feature',id:feature.id,properties:feature.properties,geometry:{type:'MultiPolygon',coordinates:kept}});
      }
      if (!mask && !ids.length) continue;
      const data={type:'FeatureCollection',features}, key=JSON.stringify([ids,data]);
      if (mask?.key===key) continue;
      if (!mask) {
        const replacementId=`house-model-mask-${layer.id}`;
        mask={id:layer.id,filter:original,replacementId}; maskedBuildings.push(mask);
        map.addSource(replacementId,{type:'geojson',data});
        const {'source-layer':sourceLayer,...replacement}=layer;
        map.addLayer({...replacement,id:replacementId,source:replacementId},layer.id);
      } else {
        map.getSource(mask.replacementId).setData(data);
      }
      const filter = ['all',...(original?[original]:[]),['!',['within',root.userData.footprint]],
        ['!',['in',['id'],['literal',ids]]]];
      mask.appliedFilter = JSON.stringify(filter);
      map.setFilter(layer.id,filter);
      mask.key=key;
    }
  }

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
    restoreBuildings();
    onError(reason);
  }
  function contextLost() {
    lost = true; maskDirty = true;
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
      map.on('sourcedata', sourceChanged);
      map.on('styledata', styleChanged);
      Promise.resolve().then(load).then(async runtime => {
        if (removed) return;
        THREE = runtime.THREE;
        camera = new THREE.Camera(); scene = new THREE.Scene();
        scene.add(new THREE.AmbientLight(0xfffcf4, 1.5));
        const sunlight = new THREE.DirectionalLight(0xfff4e6, 1.8);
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
        if (buildModel) root = buildModel(THREE);
        else {
          const loader = new runtime.GLTFLoader();
          if (runtime.MeshoptDecoder) loader.setMeshoptDecoder(runtime.MeshoptDecoder);
          root = (await loader.loadAsync(modelUrl)).scene;
        }
        if (removed) { disposeRoot(root); root = undefined; return; }
        scene.add(root);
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
        const coverage = coverageKey();
        if (drawCalls > 0 && triangles > 0 && (maskDirty || coverage === null || coverage !== tileCoverage)) {
          maskDirty = false; masking = true;
          try { maskBuildings(); buildingStyle = styleKey(); tileCoverage = coverageKey(); }
          finally { masking = false; }
        }
        if (!announced && drawCalls > 0 && triangles > 0) {
          announced = true; status = 'ready'; error = null;
          onReady();
        }
      } catch (reason) { release(); fallback(reason, true); }
    },
    onRemove() {
      if (removed) return;
      removed = true; status = 'disposed';
      restoreBuildings();
      map?.off('webglcontextlost', contextLost);
      map?.off('webglcontextrestored', contextRestored);
      map?.off('sourcedata', sourceChanged);
      map?.off('styledata', styleChanged);
      buildingSources.clear();
      release();
    },
    diagnostics() { return { status, error, drawCalls, triangles, architecture: root?.userData?.architecture || null }; }
  };
}

/** Original, photo-referenced geometry; proportions are illustrative, not a measured survey.
 * References: Dân trí aerial set (26 March 2024) and the venue's exterior photographs.
 * Local -Z faces the river, +X points toward the separate Huyện Sổn house.
 */
export function createHouseCampus(THREE) {
  const root = new THREE.Group(); root.name = 'Bac Lieu heritage campus';
  root.userData = { architecture: 'photo-referenced-campus-20261129', surveyed: false,
    landmarks: [{name:'main-house',center:[0,0,0]}, {name:'huyen-son-house',center:[32,0,0]},
      {name:'garden-pavilion',center:[17,0,34]}, {name:'rear-hall',center:[42,0,49]}] };
  const geographic=(x,z)=>[105.72370-(x+z)*Math.SQRT1_2/(111320*Math.cos(9.28409*Math.PI/180)),
    9.28409+(z-x)*Math.SQRT1_2/111320];
  root.userData.footprint={type:'Polygon',coordinates:[[[-14,-14],[55,-14],[55,66],[-14,66],[-14,-14]].map(([x,z])=>geographic(x,z))]};
  root.userData.anchors=[[0,0],[32,0],[42,49],[52,17]].map(([x,z])=>geographic(x,z));
  const colors = { plaster:0xeee4c7, trim:0xfff7e5, recess:0x243f3b, shutter:0x367e81,
    slat:0x528e89, roof:0xbf7150, ridge:0xd18d64, terrace:0xb9b7a5,
    paving:0xbd9277, path:0xd8d6c3, lawn:0x9eb484, leaf:0x6c9062,
    leafLight:0x87a571, trunk:0x8c7d58, iron:0x4a635b, glass:0x739b94, water:0x8fbbb1 };
  const materials = Object.fromEntries(Object.entries(colors).map(([name,color]) =>
    [name,new THREE.MeshStandardMaterial({color,roughness:.9,metalness:0})]));
  const geometries = { box:new THREE.BoxGeometry(1,1,1),
    cylinder:new THREE.CylinderGeometry(.5,.5,1,8), sphere:new THREE.SphereGeometry(.5,8,6) };
  function roofGeometry(hip) {
    const a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5];
    const e=[hip?-.15:-.5,1,0],f=[hip?.15:.5,1,0];
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(
      [a,e,b,b,e,f,b,f,c,c,f,d,d,f,e,d,e,a,a,b,d,b,c,d].flat(),3));
    geometry.computeVertexNormals(); return geometry;
  }
  geometries.hip=roofGeometry(true); geometries.gable=roofGeometry(false);
  const batches = new Map();
  function part(material,x,y,z,w,h,d,ry=0,shape='box') {
    const key=`${material}:${shape}`;
    if(!batches.has(key)) batches.set(key,{material,shape,items:[]});
    batches.get(key).items.push({x,y,z,w,h,d,ry});
  }
  function roof(x,z,w,d,y,rise,hip=true) {
    part('roof',x,y,z,w,rise,d,0,hip?'hip':'gable');
    for(let row=1;row<15;row++) {
      const t=row/15,half=d*.5*(1-t),width=hip?w*(1-.7*t):w;
      for(const sign of [-1,1]) part('ridge',x,y+rise*t+.025,z+sign*half,width,.035,.045);
    }
  }
  function facade(cx,cz,width,depth,height,side,bays) {
    const alongX=side==='front'||side==='back', sign=side==='front'||side==='left'?-1:1;
    const span=alongX?width:depth, edge=(alongX?depth:width)*.5;
    const place=(material,u,y,out,w,h,d)=>alongX
      ?part(material,cx+u,y,cz+sign*(edge+out),w,h,d)
      :part(material,cx+sign*(edge+out),y,cz+u,d,h,w);
    for(let bay=0;bay<bays;bay++) {
      const u=(bay-(bays-1)*.5)*(span-3)/Math.max(1,bays-1);
      for(const floor of [0,1]) {
        const y=2.35+floor*(height*.49),wh=floor?2.45:2.7;
        place('trim',u,y,.05,1.78,wh+.3,.14);
        place('recess',u,y,.14,1.46,wh,.15);
        place('shutter',u,y,.25,1.34,wh-.1,.12);
        place('trim',u,y+wh*.5+.18,.12,2,.15,.28);
        place('terrace',u,y-wh*.5-.09,.18,1.9,.13,.36);
        for(const offset of [-.35,.35]) {
          place('slat',u+offset,y,.33,.04,wh-.18,.035);
          for(let row=0;row<7;row++) place('slat',u+offset,y-wh*.39+row*wh*.13,.33,.55,.045,.035);
        }
      }
    }
    for(let index=0;index<=bays;index++) {
      const u=-span*.5+.25+index*(span-.5)/bays;
      place('trim',u,height*.5+.45,.06,.24,height-.2,.24);
      for(const y of [.85,4.85,height-.05]) place('trim',u,y,.1,.46,.17,.32);
    }
  }
  function mansion(x,z,w,d,h,main) {
    part('terrace',x,.2,z,w+1,.4,d+1);
    part('plaster',x,h*.5+.45,z,w,h,d);
    for(const y of [.65,4.75,5.02,h+.35,h+.65]) {
      part('trim',x,y,z,w+.55,.16,d+.55);
      part('terrace',x,y-.1,z,w+.35,.045,d+.35);
    }
    for(const side of ['front','back','left','right']) facade(x,z,w,d,h,side,side==='front'||side==='back'?7:5);
    const terraceY=h+.85;
    part('terrace',x,terraceY,z,w+.6,.18,d+.6);
    for(const sign of [-1,1]) {
      part('trim',x,terraceY+.75,z+sign*d*.5,w+.7,.18,.25);
      part('trim',x+sign*w*.5,terraceY+.75,z,.25,.18,d+.7);
      for(let u=-w*.5;u<=w*.5;u+=.6) part('trim',x+u,terraceY+.4,z+sign*d*.5,.16,.6,.18);
      for(let u=-d*.5;u<=d*.5;u+=.6) part('trim',x+sign*w*.5,terraceY+.4,z+u,.18,.6,.16);
    }
    if(main) {
      part('plaster',x,5.1,z-d*.5-.48,7.9,9.1,.95);
      facade(x,z-.95,7.9,d,h,'front',3);
      part('trim',x,h+1,z-d*.5-.48,8.5,.28,1.4);
      part('plaster',x,terraceY+.65,z,w*.81,1.1,d*.76);
      roof(x,z,w*.88,d*.84,terraceY+1.15,2.2);
      part('trim',x,terraceY+.9,z-d*.42,.95,1.3,.4);
      part('trim',x,terraceY+1.55,z-d*.42,2.5,.85,.45,0,'gable');
      for(const u of [-6,6]) {
        part('trim',x+u,5.48,z+d*.5+.5,2.5,.2,1.2);
        part('trim',x+u,6,z+d*.5+1,2.5,.12,.12);
        for(let s=-1;s<=1;s+=.3)part('trim',x+u+s,5.75,z+d*.5+1,.12,.55,.12);
      }
      for(let step=0;step<3;step++)part('terrace',x,.13+step*.12,z-d*.5-1.1+step*.2,4-step*.2,.26+step*.24,1.5-step*.3);
    } else {
      part('plaster',x,terraceY+1.2,z,w*.89,2.3,d*.73);
      for(let u=-8;u<=8;u+=4)part('shutter',x+u,terraceY+1.25,z-d*.366,1.1,1.25,.12);
      roof(x,z,w*.94,d*.84,terraceY+2.35,1.65,false);
    }
  }
  // Buildings are independent objects in the references; the main-house anchor never moves.
  part('paving',20,.045,26,67,.09,78);
  mansion(0,0,19.5,18.4,8.8,true);
  mansion(32,0,24,16.8,8.8,false);
  for(const [x,z,w,d] of [[17,0,10.5,10.5],[17,34,10.5,23]]) {
    part('path',x,.16,z,w+2,.16,d+2);
    for(const sx of [-1,1])for(const sz of [-1,1])part('iron',x+sx*w*.48,2.1,z+sz*d*.48,.16,4,.16);
    part('glass',x,4.1,z,w,.7,d,0,'hip');
    for(let rib=-2;rib<=2;rib++)part('iron',x+rib*w/5,4.18,z,.07,.08,d);
    for(const sz of [-1,1])part('iron',x,4.12,z+sz*d*.5,w,.15,.15);
  }
  part('lawn',17,.18,54,11,.17,13);
  part('leaf',17,.31,54,5.4,.38,5.4,0,'cylinder');
  part('path',17,.18,21,17,.12,8);
  part('lawn',37,.14,30,17,.17,10);
  part('terrace',32,.25,16,13,.4,5.5);
  part('water',32,.48,16,12.2,.1,4.7);
  // Rear hall and garden pavilions are simplified from aerial footprints.
  for(const [x,z,w,d,h] of [[42,49,25,20,4.5],[52,17,4.3,39,3.4],[34,27,15,5,2.8]]) {
    part('plaster',x,h*.5+.2,z,w,h,d);roof(x,z,w+.7,d+.7,h+.25,2.1);
    for(let u=-w*.4;u<=w*.4;u+=3)part('shutter',x+u,2,z-d*.5-.04,1,1.6,.1);
  }
  function tree(x,z,index,palm=false) {
    const h=palm?5.2:4.3+(index%3)*.7;
    part('trunk',x,h*.5,z,.22,h,.22,0,'cylinder');
    if(palm)for(let leaf=0;leaf<7;leaf++)part('leafLight',x,h,z,4.2,.25,.85,leaf*Math.PI*2/7,'sphere');
    else for(const [dx,dy,dz,s] of [[0,0,0,1],[-.8,-.45,.5,.8],[.7,-.5,-.6,.85]])
      part(index%2?'leaf':'leafLight',x+dx,h+dy,z+dz,4.7*s,3.3*s,4.7*s,0,'sphere');
    part('terrace',x,.15,z,1.1,.24,1.1);
  }
  for(let index=0;index<10;index++)tree(-10.6,8+index*5.5,index);
  for(let index=0;index<7;index++)tree(-9+index*9.8,-11.5,index);
  for(const [index,[x,z]] of [[11,10],[23,10],[11,22],[23,22],[11,46],[23,46],[11,61],[23,61],[28,27],[45,29],[30,39],[53,36]].entries())tree(x,z,index,true);
  // Material/primitive batching keeps the whole campus to a small static draw budget.
  const dummy=new THREE.Object3D();
  for(const {material,shape,items} of batches.values()) {
    const mesh=new THREE.InstancedMesh(geometries[shape],materials[material],items.length);
    mesh.name=`campus-${material}-${shape}`;
    items.forEach((item,index)=>{
      dummy.position.set(item.x,item.y,item.z);dummy.scale.set(item.w,item.h,item.d);dummy.rotation.set(0,item.ry,0);dummy.updateMatrix();
      mesh.setMatrixAt(index,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
  }
  return root;
}
