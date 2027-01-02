// Vehicle models (tools/meshy_props.py and tools/import_uploads.py): height in tiles, paint roughness, height off the ground.
// Walk mode's eye (.72) is a person's, so a tile is about 2.3 m: a 1.5 m sedan is .65 tall.
const PROPS = {
  cart: [.6, .9], farmwagon: [.87, .85], wagonhorse: [1.1, .85], stagecoach: [1.17, .7], carriage: [.95, .6],
  conv50: [.62, .3], coupe50: [.65, .3], truck50: [.78, .45], compact60: [.65, .35], muscle60: [.6, .3], roadster60: [.6, .3],
  sedan: [.65, .4], hatch90: [.7, .4], minivan90: [.78, .4], van: [.9, .45],
  sedan00: [.65, .35], hatch00: [.65, .35], suv00: [.76, .35], pickup00: [.78, .4], coupe00: [.58, .3], semi: [1.55, .45],
  police: [.65, .35], ambulance: [1.1, .4], firetruck: [1.35, .4], humvee: [.85, .8], bradley: [1.25, .8], abrams: [1.05, .75],
  hover: [.6, .3, .14],
};
const VEHICLES = {
  medieval: ['cart', 'farmwagon'], castle: ['cart', 'farmwagon'], japan: ['cart'],
  west: ['wagonhorse', 'stagecoach', 'farmwagon'], country: ['farmwagon', 'cart'], american: ['wagonhorse', 'farmwagon'], colonial: ['farmwagon', 'cart'], newyork: ['carriage', 'farmwagon', 'wagonhorse', 'carriage'], victorian: ['carriage', 'stagecoach'],
  fifties: ['conv50', 'coupe50', 'truck50', 'compact60', 'muscle60', 'roadster60'],
  mainstreet: ['conv50', 'coupe50', 'truck50'],
  future: ['hover'],
};
// Modern and 1990s streets share one mix.
VEHICLES.modern = VEHICLES.nineties = ['sedan00', 'hatch00', 'suv00', 'pickup00', 'coupe00', 'van', 'sedan', 'hatch90', 'minivan90', 'sedan00', 'suv00', 'pickup00', 'semi'];
// An emergency vehicle now and then in traffic, station or not (about one in eight).
VEHICLES.modern.push('police', 'ambulance'); // the same list the 1990s use
for (const era of ['renaissance', 'country', 'american', 'colonial', 'newyork']) VEHICLES['comic' + era] = VEHICLES[era];
VEHICLES.fifties.push('police'); // ponytail: modern-shaped, swap in period models when there are some
const SERVICE = { police: ['police'], fire: ['firetruck', 'firetruck', 'ambulance'] };
const MILITARY = ['humvee', 'humvee', 'bradley', 'abrams'];
VEHICLES.comic = ['muscle60', 'compact60', 'roadster60', 'coupe50', 'truck50', 'muscle60', 'compact60', 'police', 'ambulance'];
const MOTORED = /fifties|modern|nineties|comic|future/; // vehicles at every kerb, and war brings armour

// 3D view. Everything is merged into one mesh per material, with world-space UVs so textures
// tile at the same scale on any wall. The camera is created once and never reset.
let world;
// texture name -> tiles covered by one repeat
const SCALE = { brick: 2.6, stone: 2.8, plaster: 3, timber: 2, planks: 2, boards: 2, cobble: 2.4, paving: 2.6, asphalt: 4,
  concrete: 3, grass: 5, dirt: 4, soil: 5, tile: 2, slate: 2, thatch: 2.5, metal: 2.4, corrugated: 2,
  composite: 3, graphite: 3, copper: 2.6, ceramic: 2, hex: 2.4, greenwall: 2.8, slats: 2, solar: 2, redbrick: 2.6, rubble: 3, ashlar: 2.8,
  // drawn comic tiles, loaded only for that era
  c_grass: 5, c_pave: 4, c_asphalt: 5, c_water: 5, c_redbrick: 2.6, c_ochre: 2.6, c_bluebrick: 2.6, c_limestone: 3, c_tar: 4, c_steel: 3, c_shingle: 2.4, c_planks: 2.6,
  c_cobble: 3, c_dirt: 4, c_thatch: 3, c_slate: 2.4, c_plaster: 4, c_castle: 3, c_field: 2.8, c_oak: 2.6,
  c_kawara: 2.4, c_shikkui: 4, c_cedar: 2.6, c_sand: 4,
  c_hull: 3.2, c_navy: 3.2, c_copper: 3.2, c_teal: 3, c_hexpave: 4, c_road: 5, c_solar: 3, c_mint: 4 };
// The toon and cel sets repeat the comic city's tiles under their own prefix.
const REDRAWN = ['grass', 'pave', 'asphalt', 'water', 'redbrick', 'ochre', 'bluebrick', 'limestone', 'tar', 'steel', 'shingle', 'planks'];
for (const p of ['t', 'e']) for (const n of REDRAWN) SCALE[`${p}_${n}`] = SCALE[`c_${n}`];
// In the drawn eras these plain materials are swapped for drawn ones. 'paint' is flat colour and keeps its tint.
const SWAPS = {
  mainstreet: { grass: 'c_grass', concrete: 'c_limestone', brick: 'c_redbrick', redbrick: 'c_redbrick',
    stone: 'c_limestone', ashlar: 'c_limestone', slate: 'c_shingle', tile: 'c_shingle', boards: 'c_planks',
    timber: 'c_oak', plaster: 'paint', planks: 'paint', metal: 'c_steel', dirt: 'c_dirt' },
  comic: { grass: 'c_grass', water: 'c_water', concrete: 'c_pave', boards: 'c_planks' },
  comicmedieval: { grass: 'c_grass', water: 'c_water', boards: 'c_planks', planks: 'c_planks', timber: 'c_oak', plaster: 'c_plaster',
    stone: 'c_castle', ashlar: 'c_castle', rubble: 'c_field', brick: 'c_redbrick', cobble: 'c_cobble', paving: 'c_cobble', dirt: 'c_dirt', thatch: 'c_thatch', slate: 'c_slate', tile: 'c_shingle' },
  comicjapan: { grass: 'c_grass', water: 'c_water', tile: 'c_kawara', slate: 'c_kawara', thatch: 'c_thatch', plaster: 'c_shikkui', boards: 'c_cedar', planks: 'c_planks',
    timber: 'c_oak', stone: 'c_castle', ashlar: 'c_castle', rubble: 'c_field', cobble: 'c_cobble', paving: 'c_cobble', dirt: 'c_sand' },
  comicfuture: { grass: 'c_grass', water: 'c_water', composite: 'c_hull', concrete: 'c_hull', graphite: 'c_navy', copper: 'c_copper', slats: 'c_copper',
    ceramic: 'c_teal', hex: 'c_teal', paving: 'c_hexpave', asphalt: 'c_road', solar: 'c_solar', metal: 'c_mint', boards: 'c_hexpave' },
  toon: { grass: 't_grass', water: 't_water', concrete: 't_pave', paving: 't_pave', asphalt: 't_asphalt', boards: 't_planks', brick: 't_redbrick', redbrick: 't_redbrick',
    stone: 't_limestone', ashlar: 't_limestone', slate: 't_shingle', tile: 't_shingle', corrugated: 't_steel', plaster: 'paint', planks: 'paint', slats: 'paint' },
  // cel is the comic city, so its comic tiles are exchanged one for one
  cel: { grass: 'e_grass', water: 'e_water', concrete: 'e_pave', boards: 'e_planks', ...Object.fromEntries(REDRAWN.map(n => [`c_${n}`, `e_${n}`])) },
};

// The newer eras tint one photo into many bricks and boards, so their comic versions carry the colour over: `tones`. A list means the nearest one.
const PERIOD_INK = { ...SWAPS.comicmedieval, tones: true, brick: ['c_redbrick', 'c_ochre', 'c_limestone'], redbrick: ['c_redbrick', 'c_ochre'], stone: ['c_castle', 'c_limestone'], ashlar: ['c_limestone', 'c_castle'],
  rubble: ['c_castle', 'c_field'], slate: 'c_slate', tile: 'c_shingle', boards: ['c_planks', 'c_cedar'], asphalt: 'c_tar', soil: 'c_dirt', metal: 'c_steel', corrugated: 'c_steel', concrete: 'c_pave' };
for (const era of ['renaissance', 'country', 'american', 'colonial', 'newyork']) SWAPS['comic' + era] = PERIOD_INK;
SWAPS.comicnewyork = { ...PERIOD_INK, paving: 'c_pave' }; // pavements that differ from the cobbled streets
// The average colour of each picture, in the linear light that tints work in.
const MEAN = { brick: [0.487, 0.299, 0.149], redbrick: [0.422, 0.153, 0.103], ashlar: [0.226, 0.202, 0.165], stone: [0.304, 0.2, 0.098], rubble: [0.284, 0.194, 0.098], plaster: [0.68, 0.652, 0.63],
  planks: [0.554, 0.408, 0.181], boards: [0.082, 0.049, 0.028], timber: [0.104, 0.036, 0.008], slate: [0.066, 0.07, 0.063], tile: [0.382, 0.118, 0.062], thatch: [0.158, 0.124, 0.09],
  corrugated: [0.23, 0.228, 0.227], metal: [0.195, 0.214, 0.221], asphalt: [0.193, 0.193, 0.193], concrete: [0.482, 0.482, 0.482],
  c_redbrick: [0.348, 0.102, 0.061], c_ochre: [0.498, 0.216, 0.075], c_limestone: [0.702, 0.581, 0.373], c_castle: [0.258, 0.233, 0.185], c_field: [0.387, 0.254, 0.129], c_plaster: [0.84, 0.698, 0.442],
  c_planks: [0.245, 0.117, 0.055], c_cedar: [0.108, 0.049, 0.021], c_oak: [0.14, 0.066, 0.03], c_slate: [0.113, 0.162, 0.178], c_shingle: [0.322, 0.106, 0.055], c_thatch: [0.396, 0.236, 0.081],
  c_steel: [0.093, 0.158, 0.224], c_tar: [0.161, 0.135, 0.111], c_pave: [0.734, 0.525, 0.331] };
// The drawn tile for a tinted photo, and the tint that brings it to the same colour. Partly: a drawn tile also keeps some of its own, painted boards the least.
function inked(THREE, mat, tint, tiles) {
  const c = new THREE.Color(tint), want = MEAN[mat].map((v, i) => v * [c.r, c.g, c.b][i]);
  const fits = [].concat(tiles).map(tile => {
    const by = want.map((v, i) => Math.max(v, 0.004) / MEAN[tile][i]), even = Math.cbrt(by[0] * by[1] * by[2]);
    return { tile, by, off: by.reduce((sum, v) => sum + Math.abs(Math.log(v / even)), 0) + Math.abs(Math.log(even)) * 0.4 };
  }).sort((a, b) => a.off - b.off)[0];
  return [fits.tile, new THREE.Color(...fits.by.map(v => 1.12 * v ** (mat === 'planks' ? 0.85 : 0.6)))];
}

async function setup(el) {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.autoUpdate = false; // the town never moves: shadows are redrawn only on rebuild
  // Draw only when something changed, so a still view costs nothing.
  let queued = false;
  // Grass and flowers thin out with distance: all of them close up, few from far above, where a blade is under a pixel.
  const thin = () => scene.traverse(m => {
    if (!m.userData.full) return;
    const far = Math.max(1, camera.position.distanceTo(m.boundingSphere.center) - m.boundingSphere.radius);
    m.count = Math.round(m.userData.full * Math.max(m.userData.floor, Math.min(1, 12 / far)));
  });
  let ink;
  const paint = () => world.comic || world.noir
    ? (ink ||= inkPass(THREE, renderer))(scene, camera, renderer.shadowMap.enabled ? 4 : 0, world.look, world.noir, world.light)
    : renderer.render(scene, camera);
  paint.free = () => ink?.free(); // the ink's page is as large as the screen, up to 100 MB
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.onBeforeRender = thin; // inside render, so no path can skip it
  scene.background = new THREE.Color('#a9cbe6');
  scene.fog = new THREE.Fog('#a9cbe6', 130, 330);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 500);
  camera.position.set(36, 45, 90);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(36, 0, 28);
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();
  controls.addEventListener('change', draw);
  const sun = new THREE.DirectionalLight('#ffe9c4', 3);
  sun.position.set(80, 55, 55);
  sun.target.position.set(36, 0, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 220 });
  const hemi = new THREE.HemisphereLight('#cfe4ff', '#5a4c38', 1);
  scene.add(sun, sun.target, hemi);

  const loader = new THREE.TextureLoader();
  const materials = new Map(), pictures = {};
  const texture = async (name, file) => {
    const t = await loader.loadAsync(`textures/${name}/${file}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  const scanned = Object.keys(SCALE).filter(name => !/^[cte]_/.test(name)); // drawn tiles have no normal maps
  for (const name of scanned) materials.set(name, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })); // dress() brings the pictures
  Object.assign(materials.get('copper'), { metalness: 0.45 });
  Object.assign(materials.get('solar'), { metalness: 0.5 });
  materials.get('metal').color.setScalar(3.2); // the scanned plates are very dark
  const flat = (name, props) => materials.set(name, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...props }));
  flat('paint', { roughness: 0.8 });
  flat('glass', { roughness: 0.15, metalness: 0.6, envMapIntensity: 1.4 });
  flat('smoke', { roughness: 1, transparent: true, opacity: 0.28, depthWrite: false });
  flat('fire', { color: '#000000', emissive: '#ff7a18', emissiveIntensity: 2.4 });
  flat('water', { roughness: 0.12, metalness: 0.4, envMapIntensity: 2, normalScale: new THREE.Vector2(0.35, 0.35) });
  flat('lamp', { color: '#000000', emissive: '#ffb45a', emissiveIntensity: 1.7 }); // lit windows at night
  // Unlit, so each strip shows its own colour (an emissive colour would ignore it).
  materials.set('glow', new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
  flat('leaf', { roughness: 1, map: leafTexture(THREE), alphaTest: 0.5, side: THREE.FrontSide });

  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gltf = new GLTFLoader(), models = {}, pending = {};
  let level; // 'high', 'medium' or 'low', set by quality()
  const fetchModel = async path => {
    const { scene: model } = await gltf.loadAsync(path);
    let found;
    model.updateMatrixWorld(true);
    model.traverse(o => {
      if (!o.isMesh) return;
      o.material.metalness = 0.1;
      const geometry = o.geometry.applyMatrix4(o.matrixWorld);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox; // models are 1 long: the scale is also the length in tiles
      found = { geometry, material: o.material, size: max.y, wide: max.z - min.z };
    });
    return found;
  };
  const load = async name => {
    const path = `models/${level === 'high' ? '' : 'low/'}${name}.glb`;
    const m = await (pending[path] ||= fetchModel(path).catch(e => { delete pending[path]; throw e; })); // asked for again next time
    m.material.roughness = PROPS[name][1];
    models[name] = { ...m, scale: PROPS[name][0] / m.size };
  };

  // A town uses about a third of the pictures, so fetch only those it is drawn with. A failed one is asked for again next time.
  const picture = (name, file) => pictures[`${name}/${file}`] ||= texture(name, file).catch(e => { delete pictures[`${name}/${file}`]; throw e; });
  const dress = async group => {
    const worn = new Set();
    group.traverse(o => worn.add(o.material));
    await Promise.all([...materials].filter(([name, m]) => worn.has(m) && (name in SCALE || name === 'water')).map(async ([name, m]) => {
      const water = name === 'water', fine = level === 'high' && (water || scanned.includes(name));
      const [map, normal, rough] = await Promise.all([
        water ? null : picture(name, 'color'),
        fine ? picture(water ? 'concrete' : name, 'normal') : null,
        fine && !water && name !== 'grass' ? picture(name, 'rough') : null, // the grass scan glints like wet grass up close
      ]);
      if (map) { map.colorSpace = THREE.SRGBColorSpace; m.map = map; }
      if (level === 'high') { m.normalMap = normal; m.roughnessMap = rough; } // not if Low was picked meanwhile
      m.needsUpdate = true;
    }));
  };

  // High: everything. Medium: colour textures only, light models, softer shadows. Low (phones): no shadows either.
  const apply = async next => {
    if (level === next) return;
    level = next;
    const plain = level !== 'high';
    if (plain) for (const m of [...scanned, 'water'].map(name => materials.get(name))) {
      m.normalMap?.dispose(); m.roughnessMap?.dispose(); // frees graphics memory; re-uploaded if High returns
      m.normalMap = m.roughnessMap = null;
    }
    renderer.shadowMap.enabled = sun.castShadow = level !== 'low';
    sun.shadow.mapSize.setScalar(level === 'high' ? 4096 : 2048);
    sun.shadow.map?.dispose(); sun.shadow.map = null; // rebuilt at the new size
    renderer.setPixelRatio(Math.min(devicePixelRatio, { high: 1.5, medium: 1.25, low: 1 }[level]));
    materials.forEach(m => m.needsUpdate = true);
    resize();
  };
  // One change at a time: a slow High must not finish after, and override, the Low picked later.
  let changing = Promise.resolve();
  // The interiors project copies these materials, so by default they come with all their pictures. A town dresses its own.
  const quality = (next, all = true) => changing = changing.catch(() => {}).then(() => apply(next)).then(() => all && dress({ traverse: each => materials.forEach(material => each({ material })) }));

  const resize = () => {
    if (!el.clientWidth) return;
    renderer.setSize(el.clientWidth, el.clientHeight);
    camera.aspect = el.clientWidth / el.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(resize).observe(el);
  resize();
  const world = { THREE, scene, camera, controls, renderer, sun, hemi, materials, models, load, quality, dress, draw, paint, texture, group: null, comic: false, look: 'comic' };
  // The square under the pointer as [x, y], or null beside the map. Plants, smoke and signs don't count. A building counts where it is seen, not what is behind it.
  world.squareAt = event => {
    const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(), [w, h] = (world.size || '').split('x').map(Number);
    ray.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1, 1 - (event.clientY - r.top) / r.height * 2), camera);
    const [hit] = ray.intersectObjects(world.group?.children.filter(o => o.isMesh && o.visible && !o.userData.full && !o.material.transparent) || [], false);
    if (!hit) return null;
    const [x, y] = ['x', 'z'].map(axis => Math.floor(hit.point[axis] + ray.ray.direction[axis] * 0.1)); // a little further on, inside the wall that was hit
    return x >= 0 && y >= 0 && x < w && y < h ? [x, y] : null;
  };
  const tiles = {};
  world.drawnTiles = p => tiles[p] ||= Promise.all(Object.keys(SCALE).filter(n => n.startsWith(`${p}_`)).map(async name => {
    materials.set(name, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.4 }));
  }));
  return world;
}

// Collects triangles per material. UVs come from world position, projected along the face normal.
// The map is drawn in blocks of 24 by 24 tiles. A block is known by where it is: '0 0', '1 0'.
const BLOCK = 24, blockOf = (x, y) => `${Math.floor(x / BLOCK)} ${Math.floor(y / BLOCK)}`;
function builder(THREE, materials, lit = 0, low = false, plants = null, grass = 'lush', swap = {}) {
  // Whatever is drawn after part(x, y) belongs to the block of that tile, also where it hangs over the edge, so redraw() can replace a
  // block by itself. It says whether the block is wanted. After part() come the things that are only drawn with the whole map.
  let home = null, shelf = null;
  const batches = new Map(), shelfOf = block => batches.get(block) || batches.set(block, new Map()).get(block); // block -> material -> triangles
  const part = (x, y) => {
    home = x === undefined ? null : blockOf(x, y); shelf = home && shelfOf(home);
    return home ? !api.only || api.only.has(home) : !api.only;
  };
  const planted = new Map(); // 'kind block' -> placements
  function plant(kind, x, z, size, turn, tint) {
    const key = `${kind} ${home || 'fixed ' + blockOf(x, z)}`;
    if (!planted.has(key)) planted.set(key, []);
    planted.get(key).push([x, z, size, turn, tint]);
  }
  const colors = new Map();
  const rgb = t => colors.get(t) || colors.set(t, new THREE.Color(t)).get(t);
  // One mesh per material per block, so whatever is off screen is skipped.
  const batch = (mat, [x, , z]) => {
    const here = shelf || shelfOf('fixed ' + blockOf(x, z));
    return here.get(mat) || here.set(mat, { p: [], uv: [], c: [] }).get(mat);
  };
  const thin = new Set(['glass', 'lamp', 'glow', 'fire', 'water', 'smoke']), solid = m => !thin.has(m);
  const inks = new Map(), ink = (mat, tint) => { // each pair of photo and tint is worked out once
    const known = inks.get(mat) || inks.set(mat, new Map()).get(mat);
    return known.get(tint) || known.set(tint, inked(THREE, mat, tint, swap[mat])).get(tint);
  };
  function tri(mat, tint, a, b, c) {
    if (swap.tones && swap[mat] && MEAN[mat]) [mat, tint] = Array.isArray(tint) ? [ink(mat, tint[0])[0], tint.map(t => ink(mat, t)[1])] : ink(mat, tint);
    else if (swap[mat]) [mat, tint] = [swap[mat], swap[mat] === 'paint' ? tint : '#ffffff'];
    // At night a share of the panes light up; both triangles of a pane share their first corner.
    if (mat === 'glass' && lit) {
      const h = Math.sin(a[0] * 12.9898 + a[1] * 78.233 + a[2] * 37.719) * 43758.5453;
      if (h - Math.floor(h) < lit) mat = 'lamp';
    }
    const corners = [a, b, c].map((p, n) => [p, rgb(Array.isArray(tint) ? tint[n] : tint)]);
    api.warp && !api.warp.rigid ? bend(mat, corners) : emit(mat, corners, api.warp); // rigid: it only turns and lifts
  }
  // Cut an edge only where the bend moves its middle off the straight line. It asks about the edge alone, so two triangles
  // that share one cut it the same way and leave no gap.
  function bend(mat, v, depth = 0) {
    const len = i => {
      const p = v[i][0], q = v[(i + 1) % 3][0], long = Math.hypot(...p.map((x, n) => x - q[n])), [a, b, m] = [p, q, p.map((x, n) => (x + q[n]) / 2)].map(api.warp);
      return long > 2.4 ? 9 + long : Math.hypot(...m.map((x, n) => x - (a[n] + b[n]) / 2)) / 0.05;
    };
    const l = [len(0), len(1), len(2)], i = l.indexOf(Math.max(...l));
    if (l[i] <= 1 || depth > 12) return emit(mat, v, api.warp);
    const p = v[i], q = v[(i + 1) % 3], r = v[(i + 2) % 3];
    const mid = [p[0].map((x, n) => (x + q[0][n]) / 2), p[1]];
    bend(mat, [p, mid, r], depth + 1);
    bend(mat, [mid, q, r], depth + 1);
  }
  // Textures and shading follow the unbent shape, so they stay stuck to the surface.
  // This runs for every triangle of the map, so it makes no arrays.
  function emit(mat, v, warp) {
    const a = v[0][0], b = v[1][0], c = v[2][0];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const nx = Math.abs(uy * wz - uz * wy), ny = Math.abs(uz * wx - ux * wz), nz = Math.abs(ux * wy - uy * wx);
    const flat = ny >= nx && ny >= nz, i = !flat && nx > nz ? 2 : 0, j = flat ? 2 : 1;
    const out = batch(mat, warp ? warp(a) : a), s = SCALE[mat] || 2, wall = !flat && solid(mat);
    for (let n = 0; n < 3; n++) {
      const p = v[n][0], color = v[n][1], to = warp ? warp(p) : p;
      const shade = wall ? 0.6 + 0.4 * Math.min(1, Math.max(0, p[1]) / 1.3) : 1; // darker where walls meet the ground
      out.p.push(to[0], to[1], to[2]); out.uv.push(p[i] / s, p[j] / s); out.c.push(color.r * shade, color.g * shade, color.b * shade);
    }
  }
  // A cut-out card with its own lighting normal, visible from both sides.
  function card(mat, tint, c, u, v, n) {
    const out = batch(mat, c), len = Math.hypot(...n), color = rgb(tint);
    out.n ||= [];
    const corner = (i, j) => [0, 1, 2].map(a => c[a] + u[a] * i + v[a] * j);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [1, 1], [1, 1], [-1, -1], [-1, 1]]) {
      out.p.push(...corner(i, j));
      out.uv.push((i + 1) / 2, (j + 1) / 2);
      out.c.push(color.r, color.g, color.b);
      out.n.push(n[0] / len, n[1] / len, n[2] / len);
    }
  }
  // A whole image across one panel. Subdivide when the facade bends so the lettering follows it.
  function panel(name, canvas, point, litSurface = false) {
    const mat = 'sign:' + name;
    if (!materials.has(mat)) {
      const map = Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
      materials.set(mat, litSurface ? new THREE.MeshStandardMaterial({ map }) : new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 }));
    }
    const out = batch(mat, point(0.5, 0.5)), cols = api.warp ? 16 : 1;
    for (let i = 0; i < cols; i++) {
      for (const [du, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const u = (i + du) / cols, p = point(u, v);
        out.p.push(...(api.warp ? api.warp(p) : p));
        out.uv.push(u, v);
        out.c.push(1, 1, 1);
      }
    }
  }
  // A tapered limb from a to b.
  function tube(mat, tint, a, b, r0, r1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const side = Math.abs(d[1]) > Math.hypot(d[0], d[2]) ? [1, 0, 0] : [0, 1, 0];
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const unit = p => { const l = Math.hypot(...p) || 1; return p.map(v => v / l); };
    const u = unit(cross(d, side)), w = unit(cross(d, u));
    const ring = (o, r, i) => o.map((v, n) => v + (u[n] * Math.cos(i) + w[n] * Math.sin(i)) * r);
    const sides = low ? 3 : 6;
    for (let i = 0; i < sides; i++) {
      const p = i * Math.PI * 2 / sides, q = (i + 1) * Math.PI * 2 / sides;
      quad(mat, tint, ring(a, r0, p), ring(a, r0, q), ring(b, r1, q), ring(b, r1, p));
    }
  }
  const quad = (mat, tint, a, b, c, d) => { tri(mat, tint, a, b, c); tri(mat, tint, a, c, d); };
  // centre x, bottom y, centre z, size
  function box(mat, tint, x, y, z, w, h, d) {
    const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    quad(mat, tint, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
    quad(mat, tint, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1]);
    quad(mat, tint, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0]);
    quad(mat, tint, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1]);
    quad(mat, tint, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0]);
  }
  // Any three.js geometry, scaled and moved.
  function shape(mat, tint, geometry, x, y, z, sx = 1, sy = 1, sz = 1) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3)
      tri(mat, tint, ...[i, i + 1, i + 2].map(k => [x + p.getX(k) * sx, y + p.getY(k) * sy, z + p.getZ(k) * sz]));
  }
  function build() {
    const group = new THREE.Group();
    for (const [block, here] of batches) for (const [mat, { p, uv, c, n }] of here) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      else g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, materials.get(mat));
      mesh.castShadow = mat !== 'water' && mat !== 'smoke';
      mesh.receiveShadow = true;
      mesh.userData.block = block;
      group.add(mesh);
    }
    const at = new THREE.Object3D(), color = new THREE.Color();
    for (const [key, list] of planted) {
      const mesh = new THREE.InstancedMesh(plants.geometry[key.split(' ')[0]], plants.material, list.length);
      const order = v => Math.sin(v[0] * 12.9898 + v[1] * 78.233) * 43758.5453 % 1;
      list.sort((a, b) => order(a) - order(b));
      list.forEach(([x, z, size, turn, tint], i) => {
        at.position.set(x, api.ground ? api.ground(x,z) : 0, z); at.rotation.y = turn; at.scale.setScalar(size); at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
        mesh.setColorAt(i, color.set(tint));
      });
      mesh.receiveShadow = true; // too small to be worth casting one
      mesh.computeBoundingSphere(); // so off-screen patches are skipped
      mesh.userData.block = key.slice(key.indexOf(' ') + 1);
      mesh.userData.full = list.length;
      mesh.userData.floor = key.startsWith('clump ') ? 0.08 : 0.4; // flowers stay: their colour carries further
      group.add(mesh);
    }
    return group;
  }
  const api = { part, only: null, tri, quad, box, shape, card, panel, tube, build, low, plant, plants, bare: grass === 'off', night: lit > 0, Color: THREE.Color, warp: null };
  return api; // set api.warp to bend whatever is drawn next, api.only to draw just some blocks
}

// One building from its footprint and era template.
function house(k, town, b, i, geo, signs, bendy, park) {
  const quay = town.harbor && TEMPLATES[town.era]?.quay; // an era with harbor buildings of its own
  const era = (town.harbor || town.industrial) && !quay ? TEMPLATES[baseEra(town.era)] : TEMPLATES[town.era] || TEMPLATES[baseEra(town.era)];
  const rnd = n => { const v = Math.sin((town.seed + 1) * 12.9898 + i * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
  const pick = (list, n) => list[Math.floor(rnd(n) * list.length)];
  const church = /Temple|Church|Shrine|Chapel|Cathedral|Mission/.test(b.name);
  // Detached houses may be drawn shorter than their data so low styles still appear; city blocks keep their height.
  const built = ['downtown', 'city', 'alley'].includes(town.setting); // full height: fire escapes hang on it
  const styles = (quay || !town.harbor && !town.industrial) && HOUSES[town.era] || HOUSES[baseEra(town.era)], fits = styles.filter(h => (built ? h.max >= b.floors : h.max < 99 || (h.roof !== 'flat') || b.w >= 7 && rnd(30) < 0.4) && b.floors >= (h.min || 0));
  const landmarkRoof = ['medieval', 'victorian'].includes(baseEra(town.era)) ? undefined : LANDMARK_ROOFS[b.name];
  const storefront = era.storefront && b.landmark && !b.civic && b.name in shopArt.designs;
  const shop = era.shopfronts && !era.storefront && !church && !b.civic && !town.fort && (b.landmark || (town.setting === 'downtown' || town.setting === 'city') && rnd(2) < 0.6);
  const cottage = era.cottage && elm.palette(town, b, i);
  const style = cottage ? era.cottage : storefront ? era.storefront[shopArt.designs[b.name][1]]
    : b.landmark ? era.landmarks?.[b.name] || { roof: landmarkRoof || era.roof, pitch: 0.5 } : pick(fits.length ? fits : styles.slice(-1), 0);
  const t = { ...era, ...(b.look || style) }; // a building that a game placed brings its look
  for (const key of ['glass', 'glow']) // a list means each building picks its own colour
    if (Array.isArray(t[key])) t[key] = t[key][Math.floor(rnd(key === 'glass' ? 61 : 62) * t[key].length)];
  const floors = !built && t.max ? Math.min(b.floors, t.max) : b.floors + (b.name === 'Keep' ? 1 : 0);
  const [wall, clean] = cottage ? ['paint', cottage[0]] : b.landmark ? t.landmarkWall : pick(t.walls, 1);
  const war = town.condition === 'wartorn';
  const tint = war ? '#' + new k.Color(clean).multiplyScalar(0.55 + rnd(60) * 0.2).getHexString() : clean;
  const tower = t.glassTowers && floors >= 6;
  const FH = t.floor, top = floors * FH;
  const x0 = b.x + 0.08, x1 = b.x + b.w - 0.08, z0 = b.y + 0.08, z1 = b.y + b.h - 0.08;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  // Each side: place(mat, tint, along, y, width, height, depth, proud) sits a box on that face.
  const [dx, dy] = b.door;
  const sides = [
    { len: W, door: dy === b.y ? dx + 0.5 - x0 : null, at: (u, o) => [x0 + u, z0 - o], flip: false },
    { len: W, door: dy === b.y + b.h - 1 ? dx + 0.5 - x0 : null, at: (u, o) => [x0 + u, z1 + o], flip: false },
    { len: D, door: dx === b.x && dy !== b.y && dy !== b.y + b.h - 1 ? dy + 0.5 - z0 : null, at: (u, o) => [x0 - o, z0 + u], flip: true },
    { len: D, door: dx === b.x + b.w - 1 && dy !== b.y && dy !== b.y + b.h - 1 ? dy + 0.5 - z0 : null, at: (u, o) => [x1 + o, z0 + u], flip: true },
  ];
  const front = sides.find(s => s.door !== null);
  if (t.outdoor) return outdoorLots.draw(k, geo, front, front.flip ? W : D, b.name, park);
  k.warp = bendy ? wonky.warpFor(town, b, i, b.floors * FH) : null;
  if (bendy && t.period) k.warp = period.warp(town, b, i, b.floors * FH, t);
  k.box('stone', '#9a948a', cx, 0, cz, W + 0.12, 0.22, D + 0.12); // plinth
  const jut = t.jetty && front && floors > 1 && !war ? 0.34 : 0; // the upper floors stand out over the street, because the ground floor is set back
  if (jut) period.jetty(k, geo, town, b, { t, front, wall, tint, jut, FH, top, cx, cz, W, D, rnd }); else
  k.box(wall, tint, cx, 0, cz, W, top, D);

  const shutter = t.shutters && !b.landmark && rnd(3) < 0.65 ? pick(t.shutters, 4) : null;
  const awning = pick(AWNINGS, 5);

  for (const s of sides) {
    const place = (mat, col, u, y, w, h, d, o = 0) => {
      const [x, z] = s.at(u, o + d / 2 - 0.02 - (jut && s === front && y < FH - 0.2 ? jut : 0));
      k.box(mat, col, x, y, z, s.flip ? d : w, h, s.flip ? w : d);
    };
    const bays = Math.max(b.bays || 1, Math.floor((s.len - 0.6) / (t.window[0] + 0.95)));
    const step = s.len / bays;
    const [ww, wh] = t.window;
    const bare = t.tenement && front && period.blank(town, b, s, front);
    for (let f = 0; f < floors; f++) {
      if ((storefront || cottage) && f === 0 && s.door !== null) continue;
      if (bare) continue;
      const y = f * FH;
      if (tower) { // curtain wall: a glass band per floor with thin mullions
        place('glass', t.glass || '#7fa8c8', s.len / 2, y + 0.28, s.len - 0.2, FH - 0.42, 0.06);
        for (let u = 0.1; u <= s.len - 0.05; u += 1.2) place(t.trim[0], t.trim[1], u, y + 0.28, 0.07, FH - 0.42, 0.1);
        if (t.glow && f % 2 === 0) place('glow', t.glow, s.len / 2, y + 0.1, s.len, 0.08, 0.08);
        continue;
      }
      for (let n = 0; n < bays; n++) {
        const u = step * (n + 0.5);
        if (f === 0 && s.door !== null && Math.abs(u - s.door) < 0.95) continue;
        if (b.gap?.(sides.indexOf(s), u, f)) continue;
        if (f === 0 && shop && s.door !== null) { // shopfront and awning on the door side
          const w = Math.min(step - 0.2, 1.7);
          place('glass', '#9cc0d0', u, 0.3, w, 0.85, 0.06);
          place(t.trim[0], t.trim[1], u, 0.2, w + 0.12, 0.1, 0.16);
          place(t.trim[0], t.trim[1], u, 1.15, w + 0.12, 0.09, 0.12);
          for (let q = 0; q < 5; q++) place('paint', q % 2 ? '#f0e8da' : awning, u - w / 2 + (q + 0.5) * w / 5, 1.23, w / 5, 0.09, 0.55);
          continue;
        }
        const wy = y + (FH - wh) / 2 + 0.06, trim = t.sills || t.trim;
        place(t.paper && !k.night ? 'paint' : 'glass', t.paper || '#6f8aa0', u, wy, ww, wh, 0.05);
        for (const sx of [-1, 0, 1]) place(t.trim[0], t.trim[1], u + sx * ww / 2, wy, sx ? 0.08 : 0.04, wh, 0.1);
        place(t.trim[0], t.trim[1], u, wy + wh * 0.52, ww, 0.04, 0.08);
        if (k.low) continue; // no sills, lintels or shutters
        place(trim[0], trim[1], u, wy - 0.08, ww + 0.2, 0.09, 0.17);
        place(trim[0], trim[1], u, wy + wh, ww + 0.18, 0.1, 0.13);
        if (shutter && step > ww * 2 + 0.3) for (const sx of [-1, 1]) place('planks', shutter, u + sx * (ww / 2 + 0.2), wy, 0.28, wh, 0.07);
      }
      if (t.glow && f > 0) place('glow', t.glow, s.len / 2, y - 0.03, s.len, 0.05, 0.05);
    }
    if (t.beams && wall === 'plaster') { // half timbering
      const [m, c] = t.trim;
      for (let f = 0; f <= floors; f++) place(m, c, s.len / 2, Math.max(0, f * FH - 0.12), s.len + 0.06, 0.13, 0.1);
      for (let n = 0; n <= bays; n++) place(m, c, Math.min(s.len - 0.07, Math.max(0.07, n * step)), 0, 0.13, top, 0.1);
      if (!t.period && !b.bays) for (let f = 1; f < floors; f++) // braces in the outer bays
        for (let q = 0; q < 8; q++) {
          place(m, c, 0.12 + q * 0.09, f * FH + q * FH / 9, 0.11, 0.2, 0.08);
          place(m, c, s.len - 0.12 - q * 0.09, f * FH + q * FH / 9, 0.11, 0.2, 0.08);
        }
    }
    if (s.door !== null && cottage) {
      elm.porch(k, geo, s, place, top, Math.min(3.2, s.len / 2 * t.pitch), cottage, town, b.yard);
    } else if (s.door !== null) {
      place(t.trim[0], t.trim[1], s.door, 0, 0.92, 1.2, 0.1);
      place(...(t.leaf || ['boards', '#c89a70']), s.door, 0, 0.7, 1.08, 0.14);
      place('paint', '#d8b04a', s.door + 0.22, 0.52, 0.07, 0.07, 0.18);
      place('stone', '#cfc8ba', s.door, 0, 1.1, 0.1, 0.45);
      if (storefront) mainStreet.shopfront(k, s, b.name, top, place, geo);
    }
    if (!t.beams && !t.tenement) place(t.trim[0], t.trim[1], s.len / 2, top - 0.16, s.len + 0.12, 0.16, 0.12); // cornice
  }

  // porch on the door side
  if (t.porch && front && !b.landmark) {
    const u = Math.min(front.len - 1.1, Math.max(1.1, front.door));
    const put = (mat, col, du, y, w, h, d, o) => {
      const [x, z] = front.at(u + du, o);
      k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d);
    };
    const wide = t.porch === 'wide', span = wide ? front.len : 2.1, mid = wide ? front.len / 2 - u : 0;
    put('planks', '#c8a880', mid, 0, span, 0.14, 0.75, 0.37);
    for (let du = 0; du <= 1.001; du += wide ? 1 / Math.ceil(span / 1.8) : 1) put(t.trim[0], t.trim[1], mid - span / 2 + 0.08 + du * (span - 0.16), 0.1, 0.09, 1.15, 0.09, 0.66);
    put(t.roofs[0][0], t.roofs[0][1], mid, 1.25, span + 0.2, 0.1, 0.9, 0.4);
  }

  if (t.falseFront && front) { // tall square facade with a sign, hiding the gable
    const put = (mat, col, y, w, h, d, o) => {
      const [x, z] = front.at(front.len / 2, o);
      k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d);
    };
    const tall = Math.min(2, Math.min(W, D) * 0.3) + 0.3;
    put(wall, tint, top, front.len, tall, 0.16, 0.06);
    put(t.trim[0], t.trim[1], top + tall, front.len + 0.2, 0.14, 0.34, 0.06);
    put('boards', '#f0d8a8', top + tall * 0.3, front.len * 0.65, tall * 0.42, 0.06, 0.18);
  }
  if (t.vigas) // roof beams poking out of adobe walls
    for (const s of sides.slice(0, 2)) for (let u = 0.5; u < s.len - 0.3; u += 0.8) {
      const [x, z] = s.at(u, 0.12);
      k.box('timber', '#8a6448', x, top - 0.3, z, 0.14, 0.14, 0.34);
    }

  const [roof, roofTint] = pick(t.roofs, 6);
  const along = cottage ? front.flip : b.ridge ?? W >= D, L = (along ? W : D) / 2, S = (along ? D : W) / 2;
  const P = (l, s, y) => along ? [cx + l, y, cz + s] : [cx + s, y, cz + l];
  const rise = Math.min(3.2, S * (t.pitch || 0.6));
  let shape = t.roof;
  if (floors > 4 && !['flat', 'dome'].includes(shape)) shape = 'flat';

  // Roofs that are one cross-section pushed along the ridge. Points are [across, height].
  function ridge(points, half = L, base = top) {
    const end = half + 0.28;
    for (let i = 0; i < points.length - 1; i++) {
      const [s0, h0] = points[i], [s1, h1] = points[i + 1];
      k.quad(roof, roofTint, P(-end, s0, base + h0), P(end, s0, base + h0), P(end, s1, base + h1), P(-end, s1, base + h1));
      const a = Math.max(-S, Math.min(S, s0)), c = Math.max(-S, Math.min(S, s1));
      for (const e of [-half, half]) k.quad(wall, tint, P(e, a, base), P(e, c, base), P(e, c, base + h1 - 0.03), P(e, a, base + h0 - 0.03));
    }
  }
  // Sloped on all four sides up to a smaller rectangle.
  function frustum(y, l0, s0, l1, s1, h) {
    const lo = [[-l0, -s0], [l0, -s0], [l0, s0], [-l0, s0]], hi = [[-l1, -s1], [l1, -s1], [l1, s1], [-l1, s1]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      k.quad(roof, roofTint, P(...lo[i], y), P(...lo[j], y), P(...hi[j], y + h), P(...hi[i], y + h));
    }
  }
  // Japanese eaves: a flat flared skirt, then a steeper pitch, on any centre.
  function eaves(x, z, y, w0, d0, w1, d1, h) {
    const ring = (w, d, yy) => [[x - w, yy, z - d], [x + w, yy, z - d], [x + w, yy, z + d], [x - w, yy, z + d]];
    const a = ring(w0, d0, y + 0.1), m = ring((w0 + w1) / 2, (d0 + d1) / 2, y + h * 0.3), c = ring(w1, d1, y + h);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      k.quad(roof, roofTint, a[i], a[j], m[j], m[i]);
      k.quad(roof, roofTint, m[i], m[j], c[j], c[i]);
      k.tube('paint', '#2c2c30', a[i], c[i], 0.07, 0.07);
    }
  }
  const E = S + 0.34;
  let peak = top + rise, stack;
  if (shape === 'gable') ridge([[-E, -0.08], [0, rise], [E, -0.08]]);
  else if (shape === 'gambrel') ridge([[-E, -0.08], [-S * 0.68, rise * 0.75], [0, rise * 1.15], [S * 0.68, rise * 0.75], [E, -0.08]]);
  else if (shape === 'shed') ridge([[-E, 0], [E, rise * 1.6]]);
  else if (shape === 'butterfly') ridge([[-E, rise * 1.4], [0, 0.15], [E, rise * 1.4]]);
  else if (shape === 'vault') ridge(Array.from({ length: 11 }, (_, i) => [-Math.cos(i * Math.PI / 10) * (S + 0.15), Math.sin(i * Math.PI / 10) * Math.min(2.6, S * 0.8)]));
  else if (shape === 'irimoya') {
    const upper = Math.max(0.3, L - S * 0.55), y1 = top + rise * 0.55, [w, d] = along ? [L, S] : [S, L];
    const [w1, d1] = along ? [upper, S * 0.55] : [S * 0.55, upper];
    eaves(cx, cz, top - 0.12, w + 0.65, d + 0.65, w1, d1, y1 - top + 0.12);
    ridge([[-S * 0.55, 0], [0, rise * 0.55], [S * 0.55, 0]], upper - 0.28, y1);
    peak = y1 + rise * 0.55;
    k.box('paint', '#2c2c30', cx, peak - 0.05, cz, along ? upper * 2 : 0.2, 0.18, along ? 0.2 : upper * 2);
  } else if (shape === 'hip') {
    frustum(top - 0.08, L + 0.34, E, Math.max(0.1, L - S), 0.02, rise + 0.08);
    k.box(roof, roofTint, cx, top - 0.14, cz, W + 0.6, 0.08, D + 0.6);
  } else if (shape === 'mansard') {
    const in1 = Math.min(0.55, S * 0.35), up = 1.15;
    frustum(top, L + 0.15, S + 0.15, L - in1, S - in1, up);
    frustum(top + up, L - in1 + 0.08, S - in1 + 0.08, Math.max(0.1, L - S), 0.02, 0.6);
    k.box(t.trim[0], t.trim[1], cx, top - 0.06, cz, W + 0.36, 0.14, D + 0.36);
    peak = top + up + 0.6;
  } else {
    k.box(shape === 'dome' ? t.trim[0] : roof, shape === 'dome' ? t.trim[1] : roofTint, cx, top, cz, W, 0.08, D);
    for (const [px, pz, w, d] of [[cx, z0, W + 0.1, 0.16], [cx, z1, W + 0.1, 0.16], [x0, cz, 0.16, D], [x1, cz, 0.16, D]])
      k.box(...(t.tenement ? [wall, tint] : t.trim), px, top, pz, w, 0.34, d);
    if (shape === 'dome') {
      k.shape(roof, roofTint, geo.dome, cx, top, cz, W * 0.94, Math.min(W, D) * 0.85, D * 0.94);
      if (t.glow) k.shape('glow', t.glow, geo.barrel, cx, top + 0.12, cz, Math.min(W, D) * 0.97, 0.08, Math.min(W, D) * 0.97);
    } else if (!t.clearRoof) {
      for (let n = 0; n < Math.ceil(W * D / 18); n++) // rooftop plant
        k.box('concrete', '#d4d8dc', x0 + 0.8 + rnd(8 + n) * (W - 1.6), top + 0.08, z0 + 0.8 + rnd(20 + n) * (D - 1.6), 0.7, 0.45, 0.9);
      if (t.waterTowers && rnd(41) < t.waterTowers && Math.min(W, D) >= 4) {
        const wx = x0 + 1.2 + rnd(42) * (W - 2.4), wz = z0 + 1.2 + rnd(43) * (D - 2.4);
        for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) k.box('paint', '#4a2c24', wx + dx, top, wz + dz, 0.09, 0.75, 0.09);
        k.shape('c_planks', '#e07860', geo.barrel, wx, top + 1.25, wz, 1.15, 1.0, 1.15);
        k.shape('paint', '#7a2c24', geo.cone, wx, top + 2.0, wz, 1.3, 0.55, 1.3);
      }
      if (floors >= 6 && rnd(40) < 0.6) {
        k.box(t.trim[0], t.trim[1], cx, top, cz, W * 0.55, 1.1, D * 0.55);
        k.box('paint', '#666a70', cx, top + 1.1, cz, 0.12, 2.4, 0.12);
        if (t.glow) k.box('glow', '#ff5fd2', cx, top + 3.4, cz, 0.22, 0.22, 0.22);
      }
    }
  }

  if (['gable', 'gambrel', 'hip', 'mansard'].includes(shape)) {
    if (shape === 'gable' || shape === 'gambrel')
      k.box(...(t.ridge || ['timber', '#7a5c40']), cx, peak * 1 + (shape === 'gambrel' ? rise * 0.15 : 0) - 0.05, cz, along ? L * 2 + 0.56 : 0.14, 0.11, along ? 0.14 : L * 2 + 0.56);
    if (t.chimney) {
      const [cm, ct] = t.chimney;
      for (const side of b.w >= 7 ? [-1, 1] : [rnd(7) < 0.5 ? -1 : 1]) {
        const p = P(side * Math.max(0.2, shape === 'gable' ? L - 0.45 : L - S), S * 0.25, top);
        k.box(cm, ct, p[0], top, p[2], 0.42, peak - top + 0.35, 0.42);
        k.box('paint', '#3a332e', p[0], peak + 0.35, p[2], 0.5, 0.1, 0.5);
        stack = [p[0], peak + 0.45, p[2]];
      }
    }
    if (t.dormers && L > 1.8) // little windows standing out of the front slope
      for (const l of L > 3 ? [-L * 0.45, L * 0.45] : [0]) {
        const s = S * (shape === 'mansard' ? 0.82 : 0.58), y = top + (shape === 'mansard' ? 0.2 : rise * 0.25);
        const [x, , z] = P(l, s, 0), flat = (w, d) => along ? [w, d] : [d, w];
        const box = (mat, col, yy, w, h, d, o = 0) => { const [sw, sd] = flat(w, d); k.box(mat, col, x + (along ? 0 : o), yy, z + (along ? o : 0), sw, h, sd); };
        box(wall, tint, y, 0.75, 0.7, 0.6);
        box('glass', '#6f8aa0', y + 0.14, 0.5, 0.42, 0.04, 0.32);
        box(t.trim[0], t.trim[1], y + 0.14, 0.05, 0.42, 0.06, 0.33);
        box(roof, roofTint, y + 0.7, 0.95, 0.12, 0.85, 0.05);
      }
  }

  if (war) // shell holes and soot on the walls
    for (const s of sides) for (let n = 0; n < 2; n++) if (rnd(70 + n + s.len) < 0.6) {
      const [x, z] = s.at(0.6 + rnd(80 + n + s.len) * (s.len - 1.2), 0.03), y = 0.3 + rnd(90 + n + s.len) * (top - 1);
      for (const [dx, dy, w, h] of [[0, 0, 0.55, 0.4], [0.2, 0.3, 0.3, 0.3], [-0.22, -0.18, 0.3, 0.25]])
        k.box('paint', '#1c1816', x + (s.flip ? 0 : dx), y + dy, z + (s.flip ? dx : 0), s.flip ? 0.09 : w, h, s.flip ? w : 0.09);
    }
  if (b.landmark && front && !storefront) {
    const bent = (u, o) => { const [x, z] = front.at(u, o + (t.signOut || 0)); if (!k.warp) return [x, z]; const p = k.warp([x, 1.42, z]); return [p[0], p[2]]; };
    const [sx, sz] = front.at(front.door, 0);
    signs.push({ name: b.name, civic: b.civic, at: bent, door: front.door, y: k.warp ? k.warp([sx, 1.42, sz])[1] : 1.42 });
    if (t.facade) period.board(k, signs.at(-1), front, { t, along, S, top, rise });
  }
  if (!k.warp && ADS[town.era] && !b.civic && !church && floors * FH > 1.2 && rnd(70) < ADS[town.era]) { // printed wrap on a blank side
    const side = sides.find(s => s.door === null && s.len > 3);
    if (side) signs.push({ ad: Math.floor(rnd(71) * 6), at: side.at, len: Math.min(side.len - 0.6, 3.6), top });
  }
  if (t.period) period.dress(k, geo, town, b, { t, sides, P, L, S, cx, cz, along, top, rise, rnd, wall, tint, roof, roofTint, stack, FH, signs });
  if (b.civic && front) civic.decorate(k, town, b, front, { top, x0, x1, z0, z1, wall, tint, roof, roofTint, spire: geo.spire, pole: geo.barrel });
  if (special(k, geo, town, b, { cx, cz, W, D, top, x0, x1, z0, z1, eaves })) return;
  if (church && baseEra(town.era) === 'future') {
    k.shape('metal', '#e8f4ff', geo.cone, cx, top + 3.2, cz, 1.6, 6.4, 1.6);
    for (const [h, r] of [[1.4, 2.4], [2.8, 1.7], [4.2, 1.1]]) k.shape('glow', t.glow, geo.barrel, cx, top + h, cz, r, 0.09, r);
  } else if (church && !t.church) { // bell tower and spire
    const th = top + 3, x = x0 + 1.1, z = z0 + 1.1;
    k.box(wall, tint, x, 0, z, 2.1, th, 2.1);
    for (const [ox, oz] of [[0, 1.06], [0, -1.06], [1.06, 0], [-1.06, 0]])
      k.box('paint', '#2a2420', x + ox, th - 1, z + oz, ox ? 0.04 : 0.55, 0.75, oz ? 0.04 : 0.55);
    k.shape(roof, roofTint, geo.spire, x, th + 1.6, z, 3.2, 3.2, 3.2);
  }
}

// Cars are side outlines extruded across their width with rounded edges.
// Outline: [x, y] points, or [controlX, controlY, x, y] for a curve. Length runs along x, nose at +x.
// A burnt-out building: the walls come from the map tiles; this adds fallen beams and smoke.
function ruin(k, town, b, i) {
  const r = n => { const v = Math.sin(i * 91.7 + n * 47.3 + town.seed) * 43758.5453; return v - Math.floor(v); };
  for (let n = 0; n < 4; n++) {
    const x = b.x + 1 + r(n) * (b.w - 2), z = b.y + 1 + r(n + 10) * (b.h - 2);
    k.tube('timber', '#2e2420', [x, 0.1, z], [x + (r(n + 20) - 0.5) * 3, 0.4 + r(n + 30) * 1.4, z + (r(n + 40) - 0.5) * 3], 0.12, 0.09);
  }
  if (r(50) < 0.45) smoulder(k, b, r);
}
function smoulder(k, b, r) { // a smoke column drifting downwind
  const x = b.x + b.w / 2, z = b.y + b.h / 2;
  for (let n = 0; n < 9; n++) {
    const s = 0.7 + n * 0.28;
    k.shape('smoke', '#6a6662', k.puff, x + n * n * 0.06 + r(60 + n) * 0.5, 1 + n * 0.85, z + r(70 + n) * 0.5, s, s * 0.85, s);
  }
  k.box('fire', '#ffffff', x, 0.05, z, 0.5, 0.25, 0.5);
}

// What was destroyed comes down: the triangles of the old blocks that the new ones no longer have, in lumps, and vehicles whole.
// A blast throws them outwards, a bulldozer drops them. `cars` are instanced meshes of one vehicle each.
// ponytail: the lumps are moved on the CPU. Put that in a vertex shader if whole streets must fall at once.
function collapse(town, old, fresh, cars, squares) {
  const { THREE, scene, group } = world, stage = new THREE.Group(), lumps = new Map(), pieces = [], G = 13, any = (a, b) => a + Math.random() * (b - a);
  // Where each blast was: the middle of a building, or of the hit squares close by.
  const down = ([x, y]) => { const own = placedAt(town, x, y); return own?.ruined ? own : town.buildings.find(b => (b.ruined || b.gone) && x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h); };
  const spots = [], loose = squares.filter(p => !down(p)), sources = squares.map(([x, y]) => {
    const b = down([x, y]);
    let spot = spots.find(s => b ? s.b === b : !s.b && Math.abs(s.x - x) < 4 && Math.abs(s.z - y) < 4);
    if (!spot) {
      const near = b ? [] : loose.filter(([i, j]) => Math.abs(i - x) < 4 && Math.abs(j - y) < 4), mean = n => near.reduce((sum, p) => sum + p[n], 0) / near.length + 0.5;
      spots.push(spot = { b, x: b ? b.x + b.w / 2 : mean(0), z: b ? b.y + b.h / 2 : mean(1), blast: [T.RUBBLE, T.CRATER, T.WATER, T.FORD].includes(town.tiles[y][x]), /* a bridge goes with charges, always */ wide: b ? Math.min(b.w, b.h) : 1.6 });
    }
    return { x: x + 0.5, z: y + 0.5, spot, tree: town.before?.[`${x},${y}`] === T.TREE };
  });
  const nearest = (x, z) => sources.reduce((best, s) => { const d = (s.x - x) ** 2 + (s.z - z) ** 2; return d < best.d ? { d, s } : best; }, { d: Infinity }).s;
  const felled = sources.some(s => s.tree);
  const lump = (x, y, z, key) => lumps.get(key) || lumps.set(key, { x: 0, y: 0, z: 0, n: 0 }).get(key);
  const print = (words, i) => { let h = 7; for (let n = i; n < i + 9; n++) h = Math.imul(h ^ words[n], 0x5bd1e995) ^ (h >>> 13); return h; };
  const solid = list => list.filter(o => o.geometry && !o.isInstancedMesh && !o.userData.shared && !o.material.transparent), kept = new Set();
  const read = o => { const p = o.geometry.attributes.position.array; return [p, new Int32Array(p.buffer, p.byteOffset, p.length)]; };
  for (const o of solid(fresh)) { const [p, words] = read(o); for (let i = 0; i < p.length; i += 9) kept.add(print(words, i)); }
  for (const o of solid(old)) {
    const [p, words] = read(o), { normal, uv, color } = o.geometry.attributes, out = { rest: [], normal: [], uv: [], color: [], of: [] };
    const cut = (a, b, c) => { // no piece longer than a tile and a half, or a wall falls as one sheet
      const far = (u, v) => (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2, ab = far(a, b), bc = far(b, c), ca = far(c, a), most = Math.max(ab, bc, ca);
      if (most > 2.2) {
        if (most !== ab) return most === bc ? cut(b, c, a) : cut(c, a, b); // the longest side first
        const m = a.map((v, n) => (v + b[n]) / 2);
        cut(a, m, c); return cut(m, b, c);
      }
      const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3;
      const tree = felled && nearest(x, z), whole = tree && tree.tree; // a tree tips over in one piece, around its foot
      const l = lump(x, y, z, whole ? `tree ${tree.x} ${tree.z}` : `${Math.floor(x / 0.9)} ${Math.floor(y / 0.9)} ${Math.floor(z / 0.9)}`);
      if (whole) Object.assign(l, { x: tree.x, y: groundHeight(town, tree.x, tree.z), z: tree.z, n: 1, tree: true });
      else { l.x += x; l.y += y; l.z += z; l.n++; }
      for (const v of [a, b, c]) { out.rest.push(v[0], v[1], v[2]); out.normal.push(v[3], v[4], v[5]); out.uv.push(v[6], v[7]); out.color.push(v[8], v[9], v[10]); out.of.push(l); }
    };
    for (let i = 0; i < p.length; i += 9) {
      if (kept.has(print(words, i))) continue;
      const x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
      if (Math.max(p[i + 1], p[i + 4], p[i + 7]) < groundHeight(town, Math.min(town.width - 0.01, Math.max(0, x)), Math.min(town.height - 0.01, Math.max(0, z))) + 0.12) continue; // the floor stays down
      cut(...[0, 1, 2].map(n => { const v = i / 3 + n; return [p[v * 3], p[v * 3 + 1], p[v * 3 + 2], normal.getX(v), normal.getY(v), normal.getZ(v), uv.getX(v), uv.getY(v), color.getX(v), color.getY(v), color.getZ(v)]; }));
    }
    if (!out.of.length) continue;
    const geometry = new THREE.BufferGeometry(), at = new Float32Array(out.rest.length);
    geometry.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
    for (const [name, size] of [['normal', 3], ['uv', 2], ['color', 3]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(out[name], size));
    const mesh = new THREE.Mesh(geometry, o.material);
    mesh.frustumCulled = false;
    pieces.push({ ...out, at, mesh }); stage.add(mesh);
  }
  for (const [n, car] of cars.entries()) {
    const m = new THREE.Matrix4(); car.getMatrixAt(0, m);
    const [x, y, z] = m.elements.slice(12, 15), l = lump(x, y, z, 'car ' + n);
    Object.assign(l, { x, y: y + 0.3, z, n: 1, car }); car.matrixAutoUpdate = false; car.frustumCulled = false; stage.add(car);
  }
  let end = 1.7;
  for (const l of lumps.values()) {
    for (const axis of 'xyz') l[axis] /= l.n;
    const { spot } = nearest(l.x, l.z);
    const dx = l.x - spot.x, dz = l.z - spot.z, away = Math.hypot(dx, dz) || 1, push = spot.blast ? any(1, 3.4) : any(0, 0.7);
    l.v = [dx / away * push + any(-0.5, 0.5), spot.blast ? any(2, 6.5) : 0, dz / away * push + any(-0.5, 0.5)];
    l.wait = spot.blast ? away * 0.025 : l.y * 0.07 + any(0, 0.12); // a bulldozed house goes from the ground up
    const floor = groundHeight(town, Math.min(town.width - 0.01, Math.max(0, l.x)), Math.min(town.height - 0.01, Math.max(0, l.z))) + 0.1;
    l.land = (l.v[1] + Math.sqrt(l.v[1] ** 2 + 2 * G * Math.max(0, l.y - floor))) / G;
    l.axis = new THREE.Vector3(any(-1, 1), any(-0.4, 0.4), any(-1, 1)).normalize(); l.spin = any(1, spot.blast ? 7 : 2.5) * (l.car ? 0.5 : 1);
    if (l.tree) { const a = any(0, 6.3); l.v = [0, 0, 0]; l.land = 1.1; l.axis.set(Math.cos(a), 0, Math.sin(a)); }
    l.matrix = new THREE.Matrix4();
    end = Math.max(end, l.wait + l.land + 0.75);
  }
  // Used again by the next blast: throwing them away would build their shaders anew each time.
  const spare = world.spare ||= [], look = spare.pop() || {
    dust: new THREE.MeshStandardMaterial({ color: '#b3a792', roughness: 1, transparent: true, depthWrite: false }),
    flash: new THREE.MeshBasicMaterial({ color: '#ffc866', transparent: true, toneMapped: false }),
  };
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), look.dust, Math.min(70, 6 + squares.length));
  const puffs = Array.from({ length: dust.count }, (_, n) => { const s = sources[Math.floor(n * sources.length / dust.count)]; return { x: s.x + any(-0.6, 0.6), z: s.z + any(-0.6, 0.6), size: any(1.1, 2.6), wait: any(0, 0.35), up: any(0.5, 2) }; });
  dust.frustumCulled = false; stage.add(dust);
  const flashes = spots.filter(s => s.blast).map(s => { const f = new THREE.Mesh(dust.geometry, look.flash); f.position.set(s.x, 0.7 + groundHeight(town, s.x, s.z), s.z); f.userData.wide = s.wide; stage.add(f); return f; });
  const ground = puffs.map(p => groundHeight(town, p.x < 0 ? 0 : Math.min(p.x, town.width - 0.01), p.z < 0 ? 0 : Math.min(p.z, town.height - 0.01)));
  const place = new THREE.Vector3(), turn = new THREE.Quaternion(), scale = new THREE.Vector3(), m = new THREE.Matrix4(), began = performance.now();
  const step = () => {
    const now = (performance.now() - began) / 1000;
    if (now > end || world.group !== group) {
      scene.remove(stage);
      for (const o of stage.children) { if (!cars.includes(o)) o.geometry.dispose(); o.dispose?.(); }
      spare.push(look);
      return world.draw();
    }
    for (const l of lumps.values()) {
      const t = Math.min(l.land, Math.max(0, now - l.wait)), left = 1 - Math.min(1, Math.max(0, now - l.wait - l.land - 0.2) / 0.5); // lies a moment, then sinks into the rubble
      place.set(l.x + l.v[0] * t, l.y + l.v[1] * t - (l.tree ? 0 : G * t * t / 2), l.z + l.v[2] * t);
      l.matrix.compose(place, turn.setFromAxisAngle(l.axis, l.tree ? 1.5 * (t / l.land) ** 2 : l.spin * t), scale.setScalar(Math.max(left, 1e-4)));
      if (l.car) l.car.matrix.copy(l.matrix).multiply(m.makeTranslation(-l.x, -l.y, -l.z));
    }
    for (const { rest, of, at, mesh } of pieces) {
      for (let i = 0, v = 0; v < of.length; v++, i += 3) {
        const l = of[v], e = l.matrix.elements, x = rest[i] - l.x, y = rest[i + 1] - l.y, z = rest[i + 2] - l.z;
        at[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; at[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; at[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      mesh.geometry.attributes.position.needsUpdate = true;
    }
    puffs.forEach((p, n) => { const t = Math.max(0, now - p.wait) / end, s = p.size * (0.25 + 1.3 * Math.sqrt(t)); dust.setMatrixAt(n, m.makeScale(s, s * 0.8, s).setPosition(p.x, ground[n] + 0.3 + p.up * t, p.z)); });
    dust.instanceMatrix.needsUpdate = true;
    look.dust.opacity = 0.5 * Math.max(0, 1 - now / end);
    for (const f of flashes) { const t = now / 0.28; f.visible = t < 1; f.scale.setScalar(f.userData.wide * (0.3 + t * 0.9)); look.flash.opacity = 0.9 * (1 - t); }
    world.draw();
    requestAnimationFrame(step);
  };
  scene.add(stage);
  step();
}

// sky top, horizon, sun colour, sun strength, sun height, sky light, ground light, fill, reflections
const LIGHTS = {
  day:    ['#4f8ad0', '#d4e4f0', '#ffe9c4', 3.2, 55, '#cfe4ff', '#5a4c38', 1, 0.6],
  sunset: ['#3c5688', '#f4b07a', '#ff9648', 3.8, 26, '#b4c0ff', '#4a3428', 0.8, 0.5],
  storm:  ['#0e1628', '#515f7c', '#b6caff', 1.05, 64, '#829abd', '#38364a', 1.3, 0.42],
  night:  ['#050a1a', '#1e2c4c', '#90b0ff', 0.9, 48, '#4a5c90', '#16120e', 1.1, 0.35],
};
const skies = new Map();
function sky(THREE, top, horizon) {
  const key = top + horizon;
  if (!skies.has(key)) {
    const c = Object.assign(document.createElement('canvas'), { width: 2, height: 256 }), g = c.getContext('2d');
    const fill = g.createLinearGradient(0, 0, 0, 256);
    fill.addColorStop(0, top);
    fill.addColorStop(0.55, horizon);
    g.fillStyle = fill;
    g.fillRect(0, 0, 2, 256);
    skies.set(key, Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace }));
  }
  return skies.get(key);
}

// What glass, water and paintwork reflect: a smooth sky over dull ground. Anything with bright
// spots in it (a studio room) makes windows flash on and off as you walk past.
const reflections = new Map();
function environment(THREE, renderer, top, horizon) {
  const key = top + horizon;
  if (!reflections.has(key)) {
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 32 }), g = c.getContext('2d');
    const fill = g.createLinearGradient(0, 0, 0, 32);
    fill.addColorStop(0, top);
    fill.addColorStop(0.45, horizon);
    fill.addColorStop(0.55, '#6c6456');
    fill.addColorStop(1, '#2e2a24');
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 32);
    const t = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, mapping: THREE.EquirectangularReflectionMapping });
    const pmrem = new THREE.PMREMGenerator(renderer);
    reflections.set(key, pmrem.fromEquirectangular(t).texture);
    pmrem.dispose();
    t.dispose();
  }
  return reflections.get(key);
}

let loading, latest = 0;
const badges = [];
// The number that floats over a player's start.
function badge(THREE, i) {
  if (badges[i]) return badges[i];
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = PLAYER_COLOURS[i]; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
  g.font = '900 68px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = '#000'; g.strokeText(i + 1, 64, 68); g.fillStyle = '#fff'; g.fillText(i + 1, 64, 68);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return badges[i] = new THREE.SpriteMaterial({ map, toneMapped: false, fog: false, alphaTest: 0.5, transparent: true, depthTest: false, depthWrite: false }); // seen through buildings
}
// What is asked about a town all over the drawing.
function facts(town) {
  const { military: fort, harbor: port, industrial: works, factory: hall, battlefield: battle, wilderness: woods, openland: open } = town;
  const land = battle || woods || open, era = baseEra(town.era), war = town.condition === 'wartorn';
  const main = town.era === 'mainstreet' && !fort && !port && !works && !hall && !land;
  const noise = (x, y, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7 + town.seed) * 43758.5453; return v - Math.floor(v); };
  // Repeatable random stream per tile, for scenery.
  const rng = (x, y) => { let n = 0; return () => noise(x + 0.37, y + 0.71, ++n); };
  const c = town.core, wild = (x, y) => !!c && (x < c.x || y < c.y || x >= c.x + c.w || y >= c.y + c.h); // out in the open country round it
  return { fort, port, works, hall, battle, woods, open, land, era, war, main, noise, rng, wild, terrain: militaryTerrain.styles[town.terrain] };
}

const remembered = new WeakMap(); // town -> see `memory`
// The blocks to draw again when these squares have changed. A tile can look different when one beside it goes, a house when one by its
// porch does, and Main Street has crossings and stripes as long as the road is wide.
function blocksNear(town, squares) {
  const far = town.setting === 'street' ? SETTINGS.street.strip.road + 1 : 2, only = new Set();
  const inside = (v, size) => Math.max(0, Math.min(size - 1, v));
  for (const [x, y] of squares) for (const dx of [-far, far]) for (const dy of [-far, far]) only.add(blockOf(inside(x + dx, town.width), inside(y + dy, town.height)));
  for (const b of town.buildings) if (squares.some(([x, y]) => x >= b.x - far && y >= b.y - far && x < b.x + b.w + far && y < b.y + b.h + far)) only.add(blockOf(b.x, b.y));
  return only;
}

// Draws the map, or with k.only just those blocks of it. `memory` is what was worked out the first time and must not change when
// something is destroyed.
function drawMap(k, town, geo, { roofsOn, bendy, starts, traffic, parked, parkBodies, signs, memory }) {
  const full = town;
  if (town.placed) town = buildings.bare(town); // what a game placed is drawn at the end, on the map without it
  const { THREE } = world, { fort, port, works, hall, battle, woods, open, land, era, war, main, noise, rng, wild, terrain } = facts(town);
  const t = TEMPLATES[town.era] || TEMPLATES[era], at = (x, y) => town.tiles[y]?.[x];
  const grassEra = town.terrain === 'desert' ? 'west' : town.terrain === 'jungle' ? 'modern'
    : (land || fort || port || works) && era === 'west' ? 'medieval' : era;
  const groundTint = terrain ? terrain.tint : grassEra === 'west' ? ['#c89c68', '#f4d8a0']
    : grassEra === 'future' ? ['#80c0a8', '#c0f0d8'] : ['#a8c480', '#f4f8c8'];
  const built = ['downtown', 'city', 'alley'].includes(town.setting); // full height: fire escapes hang on it
  const apart = fort || port || works || hall || land, village = t.period && !apart, grave = town.churchyard;
  // Lanes that wind and wear: 2 for a lane, a green or what stands on one, 1 for a footpath.
  const worn = t.mud && !apart && !built && ((x, y) => {
    const tile = at(x, y), on = id => id === T.ROAD || id === T.PLAZA || id === T.BRIDGE;
    return on(tile) || (tile === T.COVER && [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)].some(on)) ? 2 : tile === T.PATH || tile === T.DOOR ? 1 : 0;
  });

  // A stream that is read on and on, over a whole field or alley. back(key) returns to where it stood the first time, so what is
  // destroyed does not change what comes after it.
  const stream = (x, y) => {
    let n = 0;
    const next = () => noise(x + 0.37, y + 0.71, ++n);
    next.back = key => { const id = `${x} ${y} ${key}`; memory.has(id) ? n = memory.get(id) : memory.set(id, n); };
    return next;
  };

  const outdoors = main ? town.buildings.filter(b => !b.gone && outdoorLots.isOutdoor(b)) : [];
  if (k.part()) { // what cannot be destroyed
    if (hall) factoryHall.draw(k,geo,town);
    if (port) dockyard.draw(k,geo,town);
    for (const s of town.wharf?.ships || []) dockyard.ship(k,geo,s,town.wharf);
    if (port || works) industry.draw(k,geo,town);
    if (fort) military.draw(k, geo, town, parked, parkBodies);
    for (const p of parked) p.block = 'fixed';
    for (const p of town.parks || []) sports.draw(k, p, town.era, parkBodies);
    if (land && !open) {
      for (const x of [0,town.width]) k.box('dirt','#7a6248',x,-1.5,town.height/2,.01,1.5,town.height);
      for (const z of [0,town.height]) k.box('dirt','#7a6248',town.width/2,-1.5,z,town.width,1.5,.01);
    }
    if (!hall && !open) k.box('dirt', '#7a6248', town.width / 2, -2, town.height / 2, town.width, 1, town.height);
  }
  starts.forEach(([x, y], i) => { // a pad and a post in the player's colour, until something is built there
    if (!k.part(x, y) || (town.placed && placedAt(town, x, y))) return;
    const h = groundHeight(town,x+.5,y+.5);
    k.box('paint', PLAYER_COLOURS[i], x + 0.5, h+0.01, y + 0.5, 0.85, 0.07, 0.85);
    k.box('paint', PLAYER_COLOURS[i], x + 0.5, h+0.05, y + 0.5, 0.08, 2.4, 0.08);
  });
  if (works) industry.fittings(k,geo,town,roofsOn);
  if (woods) wilderness.draw(k,town,roofsOn,rng);
  for (const tower of battle?.towers || []) if (k.part(tower.x, tower.y)) battlefield.tower(k,tower);
  if (battle) for (const b of town.buildings) if (b.kind==='pillbox' && !b.gone && k.part(b.x, b.y)) {
    if (!b.ruined) { battlefield.pillbox(k,town,b,roofsOn); continue; }
    battlefield.wreck(k,town,b,rng(b.x,b.y));
    if (noise(b.x,b.y,50) < 0.5) smoulder(k,b,n => noise(b.x,b.y,n));
  }
  const openHalls = town.buildings.filter(b=>b.hall);
  const eachBlock = draw => { for (let y = 0; y < town.height; y += BLOCK) for (let x = 0; x < town.width; x += BLOCK) if (k.part(x, y)) draw(x, y); };
  if (town.fort) { eachBlock((x, y) => forts.block(k, geo, town, x, y, BLOCK, roofsOn, rng)); forts.draw(k, geo, town, roofsOn); }
  if (open) eachBlock((x, y) => openland.block(k, geo, town, x, y, BLOCK, rng));
  else if (!hall) eachBlock((west, north) => town.tiles.slice(north, north + BLOCK).forEach((row, j) => row.slice(west, west + BLOCK).forEach((tile, i) => {
    const x = west + i, y = north + j;
    if (woods) {
      if (tile===T.WALL || tile===T.DOOR || tile===T.FLOOR) return;
      if (tile===T.PATH) return k.quad('dirt','#c59c6a',...terrainCorners(town,x,y));
      if (tile===T.RUBBLE || tile===T.CRATER) openland.wreck(k,town,x,y,tile,rng(x,y));
      if (tile===T.RAMPART) wilderness.rock(k,town,x,y,rng(x,y));
      if (tile===T.TREE) wilderness.tree(k,town,x,y,rng(x,y));
    }
    if (battle && tile!==T.GRASS && tile!==T.CRATER) return battlefield.tile(k,town,x,y,tile,rng(x,y));
    if (port && y >= port.shore && (tile === T.WATER || !wild(x, y))) return; // dockyard.draw builds the basin and piers as a unit
    const X = x + 0.5, Z = y + 0.5;
    const top = (mat, tint, h = 0) => k.quad(mat, tint, [x, h, y], [x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y]);
    const nextTo = id => [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)].includes(id);
    // Cover sits on the surface it was placed on.
    let surface = tile;
    if (battle && tile===T.CRATER) {
      if (at(x-1,y)!==T.CRATER && at(x,y-1)!==T.CRATER) battlefield.crater(k,town,Math.min(x+1,town.width-1),Math.min(y+1,town.height-1),rng(x,y)); // two tiles wide, so it stays on the map
      surface = T.GRASS;
    }
    if (woods && (tile===T.RUBBLE || tile===T.CRATER)) surface = T.GRASS;
    if (town.wharf && dockyard.afloat(town,x,y)) { // the ship is drawn as a whole, so here is only the water under it
      top('water', '#3f7fa8', -0.45);
      const s = town.wharf.ships.find(s => s.gangway?.[0] === x && s.gangway[1] === y);
      if (s && tile === T.BRIDGE) dockyard.gangway(k,s);
      return;
    }
    const L = town.lot, inLot = L && x >= L.x && x < L.x + L.w && y >= L.y && y < L.y + L.h && (tile === T.PLAZA || tile === T.COVER);
    const on = p => x >= p.x && y >= p.y && x < p.x+p.w && y < p.y+p.h;
    if (openHalls.some(on)) return; // the hall supplies its own concrete floor and walls
    const sandbags = fort && tile === T.COVER && !wild(x, y) && !on(fort.range) && !on(fort.yard);
    const C = town.core || { x: 0, y: 0, w: town.width, h: town.height }, wall = works && tile === T.RAMPART && Math.min(x-C.x,y-C.y,C.x+C.w-1-x,C.y+C.h-1-y)===2;
    if (wall) surface = T.GRASS;
    else if ((works || port) && !wild(x, y) && (tile === T.COVER || (tile === T.RAMPART && (works || y > port.road)))) surface = T.PLAZA;
    else if (fort && tile === T.COVER && !wild(x, y)) surface = sandbags ? T.GRASS : on(fort.range) ? T.PATH : T.PLAZA;
    else if (inLot) surface = T.PLAZA;
    else if (tile === T.COVER) surface = nextTo(T.ROAD) ? T.ROAD : nextTo(T.PLAZA) ? T.PLAZA : T.GRASS;

    const cutaway = !roofsOn && outdoors.find(b => !b.ruined && x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h);
    if (cutaway) {
      top(shopArt.designs[cutaway.name][1] === 'drivein' ? 'c_grass' : 'c_pave', '#fff0cc', 0.03);
      if (tile === T.WALL) {
        k.box('paint', '#934e2c', X, 0, Z, 0.14, 0.58, 0.14);
        if (x < cutaway.x+cutaway.w-1 && at(x+1,y) === T.WALL) k.box('paint','#ffdfaa',x+1,0.4,Z,1,0.08,0.08);
        if (y < cutaway.y+cutaway.h-1 && at(x,y+1) === T.WALL) k.box('paint','#ffdfaa',X,0.4,y+1,0.08,0.08,1);
      }
      return;
    }
    const lane = worn && [T.ROAD, T.PLAZA, T.PATH].includes(surface);
    if (lane) surface = T.GRASS; // the mud goes on top
    if (surface === T.WATER) main ? top('c_water', '#7bffcc', -0.45) : top('water', '#3f7fa8', -0.45);
    else if (surface === T.BRIDGE) {
      top('planks', '#c8a878', 0.02);
      k.box('timber', '#9a7a58', X, -0.2, Z, 1, 0.2, 1);
      const [mat, tint] = /fifties|modern|nineties|comic|future/.test(era) ? ['concrete', '#c8ccd0'] : era === 'japan' ? ['paint', '#b03428'] : era === 'castle' ? ['stone', '#c8c0b0'] : ['timber', '#8a6a48'];
      const open = (i, j) => at(i, j) === T.WATER && !(town.placed && placedAt(town, i, j)?.kind === 'bridge'); // no rail where a new bridge goes on
      if (town.wharf?.piers.some(on)) { // no rail where ships are loaded: posts to tie them to
        if (y % 3 === 0) for (const s of [-1, 1]) if (at(x + s, y) === T.WATER) k.shape('timber', GREY_OAK, geo.barrel, X + s * 0.38, 0.1, Z, 0.24, 0.8, 0.24);
      } else for (const s of [-1, 1]) {
        if (open(x, y + s)) { k.box(mat, tint, X, 0.4, Z + s * 0.45, 1, 0.08, 0.1); for (const o of [-0.3, 0.3]) k.box(mat, tint, X + o, 0, Z + s * 0.45, 0.1, 0.42, 0.1); }
        if (open(x + s, y)) { k.box(mat, tint, X + s * 0.45, 0.4, Z, 0.1, 0.08, 1); for (const o of [-0.3, 0.3]) k.box(mat, tint, X + s * 0.45, 0, Z + o, 0.1, 0.42, 0.1); }
      }
      if ((x + y) % 3 === 0) k.box('stone', '#8a8478', X, -1, Z, 0.45, 0.85, 0.45);
    } else if (fort && ((town.setting === 'camp' && surface === T.ROAD) ||
        (on(fort.yard) && surface === T.PLAZA && (!fort.motor || town.setting === 'camp')) ||
        (on(fort.range) && surface === T.PATH))) top('dirt', '#dec697', .005);
    else if (surface === T.ROAD) top(...(built && (era === 'medieval' || t.mud) ? t.ground.paved : t.ground.road));
    else if (surface === T.PATH) top(...t.ground.path, 0.005);
    else if (inLot) {
      top(...t.ground.road, 0.01);
      if ((y - L.y) % 3 === 1 && y < L.y + L.h - 1 && x > L.x && x < L.x + L.w - 1) // painted stall lines
        for (const at of x === L.x + L.w - 2 ? [x, x + 0.96] : [x]) k.box('paint', '#e8e8e0', at + 0.02, 0.01, Z, 0.04, 0.006, 1.5);
    } else if (surface === T.PLAZA) top(...t.ground.paved, built ? 0.04 : 0.01);
    else if (surface === T.FLOOR || surface === T.WALL || surface === T.DOOR) top('boards', '#e0c8a8', 0.03);
    else if (surface === T.CRATER) {
      top('dirt', '#5a4634', -0.06);
      for (let i = 0; i < 3; i++) k.box('dirt', '#6e5640', x + noise(x, y, i + 20), -0.06, y + noise(x, y, i + 30), 0.2, 0.1, 0.18);
    } else if (surface === T.RUBBLE) {
      top('dirt', '#8a7a68', 0.02);
      for (let i = 0; i < 6; i++) {
        const s = 0.14 + noise(x, y, i + 3) * 0.3;
        k.box(i % 3 ? t.landmarkWall[0] : 'timber', i % 3 ? '#a8a096' : '#4a3a2c',
          x + 0.15 + noise(x, y, i + 40) * 0.7, 0, y + 0.15 + noise(x, y, i + 50) * 0.7, s, s * 0.6, i % 3 ? s : s * 2.2);
      }
    }
    else if (surface === T.FIELD) { // drawn per field, below
    } else {
      // Tint is sampled at the corners so patches blend across tiles.
      const shade = (i, j) => {
        const m = terrain ? militaryTerrain.shade(town.terrain, town.seed, i, j) : 0.5 + 0.25 * (Math.sin((i + town.seed) * 0.31) + Math.sin(j * 0.23 + i * 0.11)) + (noise(i, j, 9) - 0.5) * 0.3;
        const [lo, hi] = groundTint;
        const color = new THREE.Color(lo).lerp(new THREE.Color(hi), Math.max(0, Math.min(1, m)));
        if (land) {
          const h = land.heights[j][i];
          const light = .23*(h-land.heights[Math.min(j+1,town.height)][Math.min(i+1,town.width)]) + h*.09;
          color.multiplyScalar(1+light);
        }
        return '#' + color.getHexString();
      };
      const c = [shade(x, y), shade(x, y + 1), shade(x + 1, y + 1), shade(x + 1, y)];
      const mat = terrain ? terrain.ground : grassEra === 'west' ? 'dirt' : 'grass';
      const p = land ? terrainCorners(town,x,y) : [[x,0,y],[x,0,y+1],[x+1,0,y+1],[x+1,0,y]];
      k.tri(mat, [c[0], c[1], c[2]], p[0],p[1],p[2]);
      k.tri(mat, [c[0], c[2], c[3]], p[0],p[2],p[3]);
      if (worn) period.mud(k, town, worn, x, y, t.cobbles);
      if (worn && t.boardwalk && tile === T.PATH) period.boardwalk(k, X, Z, at, x, y);
      if (village && grave && tile === T.GRASS && on(grave) && noise(x, y, 85) < 0.4) period.grave(k, X, Z, rng(x, y));
      if (surface === T.GRASS && !lane && !(town.pads && `${x},${y}` in town.pads) && tile !== T.CRATER && tile !== T.TREE && tile !== T.RAMPART && !town.parks?.some(p => x >= p.x && x < p.x+p.w && y >= p.y && y < p.y+p.h)
        && (!town.core || on(town.core) || noise(x, y, 91) < 9000 / (town.width * town.height))) tufts(k, grassEra, rng(x, y), x, y); // a large map is seen from further away
    }
    if (woods) return;
    // Banks under anything bordering water.
    if (surface !== T.WATER && surface !== T.BRIDGE && nextTo(T.WATER)) k.box('stone', '#8a8478', X, -0.6, Z, 1, 0.59, 1);

    if (fort && !wild(x, y) && (tile === T.FENCE || tile === T.RAMPART || sandbags))
      military.barrier(k, geo, town, x, y, tile);
    else if (tile === T.TREE) {
      if (war && town.terrain !== 'desert' && noise(x, y, 8) < 0.7) { // shattered trunk
        k.tube('timber', '#3a2e28', [X, 0, Z], [X + (noise(x, y, 9) - 0.5) * 0.3, 0.6 + noise(x, y, 10), Z], 0.15, 0.04);
        k.tube('timber', '#3a2e28', [X, 0.4, Z], [X + (noise(x, y, 11) - 0.5) * 1.1, 0.9, Z + (noise(x, y, 12) - 0.5) * 1.1], 0.06, 0.02);
      } else if (terrain) {
        militaryTerrain.draw(k, geo, town, rng(x, y), x, y);
      } else if (main && nextTo(T.WALL)) {
        // A clipped topiary fits beside the porch where a mature tree would grow through it.
        const dx = at(x - 1, y) === T.WALL ? 0.28 : at(x + 1, y) === T.WALL ? -0.28 : 0;
        const dz = at(x, y - 1) === T.WALL ? 0.28 : at(x, y + 1) === T.WALL ? -0.28 : 0;
        k.box('timber', '#754e31', X + dx, 0, Z + dz, 0.09, 0.61, 0.09);
        k.shape('paint', '#476b31', geo.leaves, X + dx, 0.71, Z + dz, 0.53, 0.82, 0.53);
      } else tree(k, geo, t.pines ? 'medieval' : grassEra, rng(x, y), X, Z);
    } else if (village && town.well?.[0] === x && town.well[1] === y && tile === T.COVER) period[t.pump ? 'pump' : 'well'](k, geo, X, Z, t.windlass);
    else if (tile === T.COVER && wild(x, y)) rough(k, geo, rng(x, y), X, Z, town.terrain);
    else if (tile === T.COVER && !fort && !port && !works) {
      const at = (i, j) => town.before?.[`${i},${j}`] ?? town.tiles[j]?.[i]; // the road as it was, or a blast beside it turns the car
      // Park along the street: vehicles point the way the road runs.
      const road = id => id === T.ROAD || id === T.BRIDGE || id === T.COVER;
      const ew = road(at(x - 1, y)) && road(at(x + 1, y)) ? true : road(at(x, y - 1)) && road(at(x, y + 1)) ? false : noise(x, y, 4) < 0.5;
      const station = town.buildings.find(b => b.parking?.[0] === x && b.parking?.[1] === y);
      let list = station ? SERVICE[station.civic] : war && MOTORED.test(era) && noise(x, y, 2) < 0.4 ? MILITARY : traffic;
      if (inLot) list = list.filter(n => world.models[n].scale <= 2.2); // nothing longer than a stall
      if (town.setting === 'alley' && !station) alley.cover(k, geo, era, rng(x, y), X, Z);
      else if (station || MOTORED.test(era) || noise(x, y, 3) < 0.45) {
        const name = list[Math.floor(noise(x, y, 5) * list.length)];
        const flip = noise(x, y, 7) < 0.5 ? Math.PI : 0;
        parked.push({ name, x: X, z: Z, y: inLot ? 0.012 : surface === T.PLAZA ? 0.045 : 0, turn: (inLot || !ew ? Math.PI / 2 : 0) + flip });
      } else if (noise(x, y, 6) < 0.55) {
        k.shape('planks', '#b08860', geo.barrel, X, 0.38, Z, 0.62, 0.76, 0.62);
        for (const h of [0.14, 0.6]) k.shape('paint', '#3c342c', geo.barrel, X, h, Z, 0.65, 0.06, 0.65);
      } else {
        k.box('planks', '#d8b888', X - 0.08, 0, Z, 0.62, 0.62, 0.62);
        k.box('planks', '#b89468', X + 0.2, 0, Z + 0.22, 0.4, 0.4, 0.4);
      }
    } else if (wall) {
      k.box('concrete','#bdbcb6',X,0,Z,1,1.85,1);
      k.box('paint','#4d5e64',X,1.85,Z,1,.12,1);
    } else if (village && tile === T.FENCE && !nextTo(T.FIELD)) {
      const yard = grave && (x === grave.x || y === grave.y || x === grave.x + grave.w - 1 || y === grave.y + grave.h - 1) && on(grave);
      for (const [i, j] of [[1, 0], [0, 1]]) if (at(x + i, y + j) === T.FENCE) yard ? period[t.rails ? 'pales' : 'churchWall'](k, X, Z, i, j) : period.fence(k, town, t, X, Z, i, j);
    } else if (tile === T.FENCE) {
      const [mat, tint] = village ? t.rail || t.trim : era === 'future' ? ['metal', '#d0e0f0'] : /fifties|nineties|modern|comic|victorian/.test(era) ? ['paint', '#e8e4d8'] : ['timber', '#b89878']; // white pickets in later eras
      k.box(mat, tint, X, 0, Z, 0.16, 0.72, 0.16);
      if (main && at(x + 1, y) === T.FENCE) elm.pickets(k, geo, X, Z, 1, 0);
      if (main && at(x, y + 1) === T.FENCE) elm.pickets(k, geo, X, Z, 0, 1);
      for (const h of [0.28, 0.55]) {
        if (at(x + 1, y) === T.FENCE) k.box(mat, tint, x + 1, h, Z, 1, 0.09, 0.07);
        if (at(x, y + 1) === T.FENCE) k.box(mat, tint, X, h, y + 1, 0.07, 0.09, 1);
      }
    } else if (tile === T.RAMPART && surface === T.RAMPART && !townWall(k, geo, town, x, y)) {
      k.box('stone', '#c8c0b0', X, 0, Z, 1, 2.3, 1);
      if ((x + y) % 2) k.box('stone', '#b0a898', X, 2.3, Z, 0.62, 0.45, 0.62);
      const h = at(x - 1, y) === T.RAMPART || at(x + 1, y) === T.RAMPART, w = at(x, y - 1) === T.RAMPART || at(x, y + 1) === T.RAMPART;
      const gate = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes(T.ROAD);
      if ((h && w) || gate) { // corner and gate towers
        k.shape('stone', '#d0c8b8', geo.barrel, X, 1.7, Z, 1.7, 3.4, 1.7);
        k.shape(era === 'japan' ? 'tile' : 'slate', era === 'japan' ? '#586070' : '#8090b0', geo.cone, X, 4.3, Z, 2.2, 1.8, 2.2);
      }
    }

    // Lamps on square and pavement corners.
    if (t.gaslight && !apart && tile === T.PLAZA && (x + y * 4) % 9 === 0 && nextTo(T.ROAD) && !nextTo(T.DOOR))
      period.gaslight(k, geo, X + 0.34 * ((at(x + 1, y) === T.ROAD) - (at(x - 1, y) === T.ROAD)), Z + 0.34 * ((at(x, y + 1) === T.ROAD) - (at(x, y - 1) === T.ROAD)));
    if (main && tile === T.PLAZA) {
      if (town.setting === 'street') mainStreet.street(k, geo, at, x, y, SETTINGS.street.strip.road);
      else if (nextTo(T.ROAD) && !nextTo(T.DOOR) && !nextTo(T.WALL) && (x + y) % 6 === 0) mainStreet.lamp(k, geo, X, Z);
    } else if (!fort && !port && !works && !village && tile === T.PLAZA && !['medieval', 'castle', 'west'].includes(era) && at(x - 1, y) !== T.PLAZA && at(x, y - 1) !== T.PLAZA) {
      if (era === 'japan') { // stone lantern
        k.box('stone', '#c8c4b8', X - 0.3, 0, Z - 0.3, 0.18, 0.7, 0.18);
        k.box(k.night ? 'lamp' : 'paint', '#f8d890', X - 0.3, 0.7, Z - 0.3, 0.3, 0.28, 0.3);
        k.shape('stone', '#a8a498', geo.spire, X - 0.3, 1.14, Z - 0.3, 0.62, 0.32, 0.62);
        return;
      }
      k.box('paint', '#2c2e32', X - 0.3, 0, Z - 0.3, 0.09, 2.1, 0.09);
      k.box(era === 'future' ? 'glow' : k.night ? 'lamp' : 'paint', era === 'future' ? '#5ff0ff' : '#f8e0a0', X - 0.3, 2.1, Z - 0.3, 0.24, 0.24, 0.24);
    }

    const wallOfRuin = roofsOn && war && (tile === T.WALL || tile === T.DOOR) && town.buildings.some(b => b.ruined && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    if (wallOfRuin && tile === T.WALL) { // jagged remains, taller in places
      const [mat] = t.landmarkWall, high = 0.5 + noise(x, y, 6) * noise(x, y, 7) * 3.2;
      k.box(mat, '#a89c90', X, 0, Z, 0.96, high, 0.96);
      for (let i = 0; i < 2; i++) k.box(mat, '#8a8076', x + 0.25 + i * 0.5, high, Z, 0.42, noise(x, y, i + 13) * 0.55, 0.9);
    }
    if (!roofsOn && (tile === T.WALL || tile === T.DOOR)) { // cutaway: one storey of walls
      const [mat, tint] = t.landmarkWall;
      if (tile === T.WALL) k.box(mat, tint, X, 0, Z, 1, 1.1, 1);
      else k.box('boards', '#e0a870', X, 0, Z, at(x - 1, y) === T.WALL ? 0.9 : 0.18, 0.9, at(x - 1, y) === T.WALL ? 0.18 : 0.9);
    }
  })));
  // Group field tiles into whole fields so each grows one crop.
  if (!memory.fields) {
    const done = memory.sown = new Set(), key = (x, y) => y * town.width + x;
    memory.fields = [];
    town.tiles.forEach((row, y) => row.forEach((tile, x) => {
      if (tile !== T.FIELD || done.has(key(x, y))) return;
      const tiles = [[x, y]];
      done.add(key(x, y));
      for (const [a, b] of tiles) for (const [c, r] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]])
        if (at(c, r) === T.FIELD && !done.has(key(c, r))) { done.add(key(c, r)); tiles.push([c, r]); }
      memory.fields.push(tiles);
    }));
  }
  for (const tiles of memory.fields) field(k, geo, era, stream(...tiles[0]), tiles, (x, y) => memory.sown.has(y * town.width + x), (x, y) => at(x, y) === T.FIELD && k.part(x, y),
    town.core && !(tiles[0][0] >= town.core.x && tiles[0][1] >= town.core.y && tiles[0][0] < town.core.x + town.core.w && tiles[0][1] < town.core.y + town.core.h));
  let lot;
  const park = (x, z, turn) => {
    // Reuse the active fleet. Empty streets also leave the drive-in empty.
    const name = traffic[Math.floor(noise(x, z, 5) * traffic.length)];
    if (parked.some(p => traffic.includes(p.name))) parked.push({ name, x, z, y: 0.06, turn, block: blockOf(lot.x, lot.y) });
  };
  if (roofsOn && (!land || town.fort)) town.buildings.forEach((b, i) => {
    if (b.hall || b.gone || !k.part(b.x, b.y)) return;
    if (b.ruined) return ruin(k, town, b, i);
    if (/castle|shiro/.test(town.fort?.kind) && b.name === 'Keep') return forts.keep(k, geo, town, b, i, bendy);
    if (b.kind === 'factory') return industry.factory(k,geo,town,b,i,bendy);
    if (b.kind === 'warehouse' && !(port && TEMPLATES[town.era]?.quay)) return dockyard.warehouse(k,town,b,i,bendy);
    if (fort) return military.building(k, town, b, i, bendy);
    lot = b;
    house(k, town, b, i, geo, signs, bendy, park);
    for (const sign of signs) sign.block ||= blockOf(b.x, b.y);
    k.warp = null;
  });
  if (town.setting === 'alley') alley.dress(k, geo, town, era, stream(3, 7), roofsOn, t.floor, bendy, [...outdoors, ...town.buildings.filter(b => b.gone)]);
  for (const b of full.placed || []) if (b.kind === 'bridge' || k.part(b.x, b.y)) { // a bridge can cross from one block to the next
    buildings.draw(k, geo, full, b, signs);
    for (const sign of signs) sign.block ||= blockOf(b.x, b.y);
  }
}

async function show3d(el, town, roofsOn, light = 'day', level = 'high', grass = 'lush', players = 0, bendy = false, blocks = true) {
  const low = level === 'low';
  const ticket = ++latest;
  world = await (loading ||= setup(el));
  const traffic = (VEHICLES[town.era] || VEHICLES[baseEra(town.era)])
    .filter(n => n !== 'semi' || town.setting !== 'street'); // it reaches into the wall at a bend
  const { fort, port, works, hall, battle, woods, open, land, era, war, main, terrain, rng } = facts(town);
  const fleet = port || works || hall || land ? [] : fort ? military.models(fort)
    : [...traffic, ...town.buildings.flatMap(b => b.parking ? SERVICE[b.civic] : []), ...(town.condition === 'wartorn' && MOTORED.test(baseEra(town.era)) ? MILITARY : [])];
  world.storm?.setActive(false);
  world.comic = town.era in DRAWN;
  world.look = town.era in LOOKS ? town.era : 'comic';
  if (world.comic) await world.drawnTiles(DRAWN[town.era]);
  await world.quality(level, false);
  await Promise.all(fleet.map(world.load));
  if (ticket !== latest) return; // a newer town was asked for while models loaded
  const { THREE, scene, materials } = world;
  if (grass === 'lush' && !world.plants) {
    const [map, normalMap, roughnessMap] = await Promise.all(['color', 'normal', 'rough'].map(f => world.texture('foliage', f)));
    map.colorSpace = THREE.SRGBColorSpace;
    world.plants ||= plantShapes(THREE, { map, normalMap, roughnessMap });
  }
  const dark = light === 'night' || light === 'storm';
  const swap = (town.terrain === 'alien' ? {} : SWAPS[town.era] || {}); // another planet keeps its own colours, in ink
  const kit = () => builder(THREE, materials, dark ? (war ? 0.08 : 0.55) : 0, low, grass === 'lush' ? world.plants : null, grass, swap);
  const geo = {
    spire: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
    cone: new THREE.ConeGeometry(0.5, 1, 9),
    leaves: new THREE.IcosahedronGeometry(0.5, 1),
    barrel: new THREE.CylinderGeometry(0.5, 0.5, 1, low ? 6 : 10),
    wheel: new THREE.CylinderGeometry(0.5, 0.5, 1, low ? 6 : 10).rotateX(Math.PI / 2),
    dome: new THREE.SphereGeometry(0.5, low ? 10 : 18, low ? 4 : 8, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  const starts = town.players.slice(0, players), parkBodies = [], memory = remembered.get(town) || remembered.set(town, new Map()).get(town);
  let parked = [];
  // The whole map, or only some blocks of it. The vehicles are not cut up into blocks, so they all come along.
  const draw = only => {
    const k = Object.assign(kit(), { only, puff: geo.leaves }), signs = [];
    if (land) k.ground = (x,z)=>groundHeight(town,x,z);
    parked = only ? parked.filter(p => !only.has(p.block)) : [];
    drawMap(k, town, geo, { roofsOn, bendy, starts, traffic, parked, parkBodies, signs, memory });
    for (const p of parked) p.block ||= blockOf(p.x, p.z);
    const group = k.build();
    group.userData.era = ADS[town.era] ? town.era : baseEra(town.era); // whose adverts to print
    starts.forEach(([x, y], i) => { // the number floats over its post, and goes with it
      if ((only && !only.has(blockOf(x, y))) || placedAt(town, x, y)) return;
      const sign = new THREE.Sprite(badge(THREE, i));
      sign.position.set(x + 0.5, 3.1 + groundHeight(town, x + 0.5, y + 0.5), y + 0.5);
      sign.scale.setScalar(1.5);
      sign.userData = { shared: true, block: blockOf(x, y) };
      group.add(sign);
    });
    for (const s of signs) {
      (s.ad === undefined ? civic.sign : civic.wrap)(THREE, group, s);
      group.children.at(-1).userData.block = s.block;
      s.hang?.(group.children.at(-1));
    }
    // Walk mode collides with the bodies too: they reach past their own tile.
    town.bodies = parked.map(p => {
      const { scale, wide } = world.models[p.name], along = scale / 2 - 0.08, across = scale * wide / 2 - 0.08;
      const [hx, hz] = Math.abs(Math.cos(p.turn)) > 0.5 ? [along, across] : [across, along];
      return [p.x - hx, p.z - hz, p.x + hx, p.z + hz];
    });
    town.bodies.push(...parkBodies);
    // One instanced mesh per model: the shape is stored once however many are parked.
    for (const name of Object.keys(world.models)) {
      const here = parked.filter(p => p.name === name);
      if (here.length) group.add(vehicles(name, here));
    }
    return group;
  };
  const vehicles = (name, here) => {
    const pose = new THREE.Object3D(), shade = new THREE.Color(war ? '#5a4c44' : '#ffffff');
    const { geometry, material } = world.models[name];
    const enamel = main && !war && traffic.includes(name);
    const mesh = new THREE.InstancedMesh(geometry, enamel ? mainStreet.carMaterial(material, name) : material, here.length);
    const body = new THREE.Color();
    here.forEach((p, i) => {
      pose.position.set(p.x, p.y + (PROPS[name][2] || 0), p.z);
      pose.rotation.y = p.turn;
      pose.scale.setScalar(world.models[name].scale);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      mesh.setColorAt(i, enamel ? body.set(mainStreet.carColor(town.seed, Math.floor(p.x), Math.floor(p.z))) : shade);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.block = 'vehicles';
    return mesh;
  };
  const group = draw(null);
  let backdrop = [];
  if (works || port || hall || land) {
    const background = builder(THREE,materials,0,true,null,grass,swap);
    background.puff = geo.leaves;
    if (open) openland.backdrop(background,town,rng(2,4));
    else if (woods) wilderness.backdrop(background,town,rng(2,4));
    else if (battle) battlefield.backdrop(background,town,rng(2,4));
    else industry.backdrop(background,geo,town);
    if (hall) factoryHall.interior(background,town,roofsOn);
    backdrop = [...background.build().children];
    for (const mesh of backdrop) {
      mesh.visible = mesh.castShadow = false;
      group.add(mesh);
    }
    if (open && openland.look(town).planet) {
      group.add(openland.planet(THREE, town, false));
      const above = openland.planet(THREE, town, true);
      above.visible = false; backdrop.push(above); group.add(above);
    }
  }
  await world.dress(group);
  if (ticket !== latest) return; // the old town stays up until the newest one is ready
  if (world.group) {
    world.group.traverse(o => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); o.dispose?.(); }); // a room, in the interiors project, has groups inside
    scene.remove(world.group);
  }
  Object.assign(world, { group, backdrop });
  // After destroy(): draws only the blocks its squares are in. One call at a time, so an older picture never lands on a newer one.
  // With `falling`, what was destroyed comes down in pieces first seen where it stood. The call does not wait for them.
  let busy = Promise.resolve();
  world.redraw = !blocks ? null : (squares, falling = false) => busy = busy.catch(() => {}).then(async () => {
    if (world.group !== group || !squares.length) return;
    const stood = parked, only = blocksNear(town, squares), fresh = [...draw(only).children], worn = new Set();
    group.traverse(o => worn.add(o.material));
    const added = fresh.filter(o => !worn.has(o.material));
    if (added.length) await world.dress({ traverse: each => added.forEach(each) }); // rubble, say, on a map that had none
    if (world.group !== group) return;
    const old = group.children.filter(o => only.has(o.userData.block) || o.userData.block === 'vehicles');
    if (falling) collapse(town, old, fresh, stood.filter(p => !parked.some(q => q.x === p.x && q.z === p.z)).map(p => vehicles(p.name, [p])), squares);
    for (const o of old) {
      if (!o.isInstancedMesh && !o.userData.shared) o.geometry.dispose(); // plants and vehicles are used again
      o.dispose?.();
      group.remove(o);
    }
    group.add(...fresh);
    world.renderer.shadowMap.needsUpdate = true;
    world.draw();
  });
  if (!world.comic && !world.noir) world.paint.free();
  scene.add(world.group);
  let [top, horizon, sunColor, strength, height, skyLight, groundLight, fill, reflect] = LIGHTS[light] || LIGHTS.day;
  if (terrain && light === 'day') horizon = terrain.horizon;
  materials.get('water').emissive.set(open && openland.look(town).glow || '#000000');
  if (open && light === 'day') { const seen = openland.look(town); horizon = seen.horizon; top = seen.sky || top; skyLight = seen.skyLight || skyLight; groundLight = seen.groundLight || groundLight; }
  if (main && light === 'day') { top = '#207da1'; horizon = '#78ced9'; }
  if (main && light === 'night') { horizon = '#174953'; skyLight = '#64b6bb'; }
  if (war && !dark) { top = '#6e6a68'; horizon = light === 'sunset' ? '#b08468' : '#a8a29a'; strength *= 0.65; }
  world.light = light;
  scene.backgroundIntensity = 1;
  scene.background = light === 'storm' ? (world.storm ||= thunderstorm(world)).dark : sky(THREE, top, horizon);
  scene.fog.color.set(horizon);
  scene.environment = environment(THREE, world.renderer, top, horizon);
  scene.environmentIntensity = reflect;
  world.sun.color.set(sunColor);
  world.sun.intensity = strength;
  world.hemi.color.set(skyLight);
  world.hemi.groundColor.set(groundLight);
  world.hemi.intensity = fill;
  const size = `${town.width}x${town.height}`;
  if (world.size !== size) { // reframe only when the map itself changes size
    world.size = size;
    const f = town.width / 72, { camera, controls, sun } = world;
    const long = !!SETTINGS[town.setting].strip; // a street or alley: look square on at its middle
    const mid = long ? town.height / 2 : 28 * f;
    camera.position.set(36 * f, long ? 46 * f : 45 * f, long ? mid + 34 * f : 90 * f);
    camera.far = 500 * f;
    camera.updateProjectionMatrix();
    controls.target.set(36 * f, 0, mid);
    controls.update();
    sun.target.position.set(36 * f, 0, long ? mid : 26 * f);
    Object.assign(sun.shadow.camera, { left: -55 * f, right: 55 * f, top: 55 * f, bottom: -55 * f, far: 220 * f });
    sun.shadow.camera.updateProjectionMatrix();
    scene.fog.near = 130 * f;
    scene.fog.far = 330 * f;
  }
  const f = town.width / 72;
  world.sun.castShadow = !low; // a room turns it off, and holds the camera closer
  world.controls.maxDistance = Infinity;
  // Lift the light by two squares of the shadow map, or a surface shades itself in stripes. A square covers more ground on a
  // large map and at Medium. Not normalBias: some roofs have normals that point inwards, and it would push those into the dark.
  const { camera: lamp, mapSize } = world.sun.shadow;
  world.sun.shadow.bias = -2 * (lamp.right - lamp.left) / mapSize.x / (lamp.far - lamp.near);
  world.sun.position.set(80 * f, height * f, 55 * f);
  world.renderer.shadowMap.needsUpdate = true;
  world.draw();
}
