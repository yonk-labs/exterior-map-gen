// Trees, grass, farms and the special landmark buildings. `k` is the mesh builder from view3d.js.

// Leaf clump drawn once on a canvas; alpha cut-out cards of it make the tree crowns.
function leafTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 230; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 52, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
    const v = 150 + r() * 105 | 0;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath();
    g.ellipse(x, y, 9, 4.5, r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// A tree crown: cards scattered through an ellipsoid, lit as if it were one rounded mass.
function crown(k, rand, tint, x, y, z, rx, ry, count, size) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, b = Math.acos(2 * rand() - 1), d = 0.35 + rand() * 0.65;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    const yaw = rand() * Math.PI, tilt = rand() * 1.2 - 0.6, h = size / 2;
    k.card('leaf', tint[i % tint.length],
      [x + n[0] * rx * d, y + n[1] * ry * d, z + n[2] * rx * d],
      [Math.cos(yaw) * h, 0, Math.sin(yaw) * h],
      [-Math.sin(yaw) * Math.sin(tilt) * h, Math.cos(tilt) * h, Math.cos(yaw) * Math.sin(tilt) * h],
      [n[0], n[1] + 0.7, n[2]]);
  }
}

function cactus(k, geo, rand, x, z, s) {
  const green = '#5c8a4a';
  k.shape('paint', green, geo.barrel, x, 0.75 * s, z, 0.34, 1.5 * s, 0.34);
  k.shape('paint', green, geo.leaves, x, 1.5 * s, z, 0.34, 0.34, 0.34);
  for (const side of [-1, 1]) if (rand() < 0.75) {
    const h = (0.55 + rand() * 0.4) * s;
    k.box('paint', green, x + side * 0.27, h, z, 0.3, 0.18, 0.18);
    k.shape('paint', green, geo.barrel, x + side * 0.42, h + 0.33, z, 0.2, 0.62, 0.2);
    k.shape('paint', green, geo.leaves, x + side * 0.42, h + 0.64, z, 0.2, 0.2, 0.2);
  }
}

function tree(k, geo, era, rand, x, z) {
  const s = 0.8 + rand() * 0.6, kind = rand();
  if (era === 'west') { // cactus, or a bare dead tree
    if (kind < 0.7) return cactus(k, geo, rand, x, z, s);
    k.tube('timber', '#8a7260', [x, 0, z], [x, 1.3 * s, z], 0.13, 0.07);
    for (let i = 0; i < 4; i++)
      k.tube('timber', '#8a7260', [x, (0.6 + i * 0.2) * s, z], [x + (rand() - 0.5) * 1.3, (1.2 + rand() * 0.7) * s, z + (rand() - 0.5) * 1.3], 0.06, 0.02);
    return;
  }
  const bark = '#7a5c46';
  if ((era === 'medieval' || era === 'castle' || era === 'japan') && kind < 0.4) { // pine
    k.tube('timber', bark, [x, 0, z], [x, 2.1 * s, z], 0.14, 0.04);
    for (let tier = 0; tier < 5; tier++) {
      const y = (0.75 + tier * 0.36) * s, reach = (0.85 - tier * 0.14) * s;
      const fronds = k.low ? 4 : 7;
      for (let i = 0; i < fronds; i++) {
        const a = i / fronds * Math.PI * 2 + tier + rand() * 0.4, c = Math.cos(a), sn = Math.sin(a);
        k.card('leaf', tier % 2 ? '#2f6a3c' : '#3a7a46', [x + c * reach * 0.5, y, z + sn * reach * 0.5],
          [c * reach * 0.6, -0.18 * s, sn * reach * 0.6], [-sn * reach * 0.42, 0, c * reach * 0.42], [c, 1.2, sn]);
      }
    }
    crown(k, rand, ['#3a7a46'], x, 2.55 * s, z, 0.18 * s, 0.3 * s, 6, 0.45 * s);
    return;
  }
  const palette = era === 'japan' && kind < 0.72 ? ['#ffc2d8', '#f79cc0', '#ffe0ea'] // cherry blossom
    : era === 'future' ? ['#5ee0b8', '#8af0d8', '#48c0a8']
    : kind < 0.65 ? ['#6f9a3c', '#8ab44a', '#5c8434'] : ['#9aae48', '#7a9a38', '#b0b850'];
  const lean = (rand() - 0.5) * 0.25, top = [x + lean, 1.35 * s, z - lean];
  k.tube('timber', bark, [x, 0, z], top, 0.17 * s, 0.09 * s);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + rand();
    k.tube('timber', bark, [x + lean * 0.7, (0.8 + i * 0.15) * s, z - lean * 0.7], [top[0] + Math.cos(a) * 0.5 * s, 1.65 * s, top[2] + Math.sin(a) * 0.5 * s], 0.07 * s, 0.03 * s);
  }
  crown(k, rand, palette, top[0], 1.85 * s, top[2], 0.8 * s, 0.65 * s, k.low ? 12 : 34, (k.low ? 1.05 : 0.68) * s); // Low: fewer, bigger leaf cards
}

// The plants High quality draws: one stored copy of each, repeated across the map.
function plantShapes(THREE, maps) {
  const make = build => {
    const p = [], c = [], n3 = [], uvs = [], color = new THREE.Color();
    const tri = (points, tints, uv) => {
      // the true face, leaned towards the sky: enough shape for the maps to catch light, never black
      const [a, b, d] = points, e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]);
      const face = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const size = Math.hypot(...face) || 1, side = face[1] < 0 ? -1 : 1;
      const lean = face.map((v, i) => v / size * side * 0.6 + (i === 1 ? 0.75 : 0)), len = Math.hypot(...lean);
      points.forEach((v, i) => { p.push(...v); uvs.push(...uv[i]); n3.push(...lean.map(q => q / len)); color.set(tints[i]); c.push(color.r, color.g, color.b); });
    };
    let n = 0;
    const rand = () => (Math.sin(++n * 91.7) * 43758.5453 % 1 + 1) % 1; // fixed shapes, no seed needed
    // a bent blade: two segments, darker at the root
    const blade = (x, z, a, h, lean, w, low, mid, tip) => {
      const c0 = Math.cos(a), s0 = Math.sin(a), at = (out, y, half) => [-half, half].map(d => [x + c0 * out - s0 * d, y, z + s0 * out + c0 * d]);
      const [a0, b0] = at(0, 0, w), [a1, b1] = at(lean * 0.35, h * 0.65, w * 0.65), [t] = at(lean, h, 0);
      const la = [0, 0], lb = [0.5, 0], ha = [0.09, 0.65], hb = [0.41, 0.65], end = [0.25, 1]; // left half of the foliage maps
      tri([a0, b0, b1], [low, low, mid], [la, lb, hb]); tri([a0, b1, a1], [low, mid, mid], [la, hb, ha]); tri([a1, b1, t], [mid, mid, tip], [ha, hb, end]);
    };
    // a flower head seen mostly from above: petals around a raised centre
    const head = (x, y, z, r, petals, petal, centre) => {
      const heart = [0.75, 0], one = [0.55, 0.8], point = [0.75, 1], two = [0.95, 0.8]; // right half of the maps
      for (let i = 0; i < petals; i++) {
        const a = i / petals * Math.PI * 2, b = a + Math.PI * 2 / petals;
        const rim = (t, m) => [x + Math.cos(t) * r * m, y + r * 0.55 * m, z + Math.sin(t) * r * m]; // cupped, to show from eye height
        tri([[x, y, z], rim(a, 0.75), rim((a + b) / 2, 1.15)], [centre, petal, petal], [heart, one, point]);
        tri([[x, y, z], rim((a + b) / 2, 1.15), rim(b, 0.75)], [centre, petal, petal], [heart, point, two]);
        tri([[x, y + r * 0.6, z], [x + Math.cos(a) * r * 0.3, y + r * 0.2, z + Math.sin(a) * r * 0.3], [x + Math.cos(b) * r * 0.3, y + r * 0.2, z + Math.sin(b) * r * 0.3]], [centre, centre, centre], [one, point, two]);
      }
    };
    build({ blade, head, rand });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n3, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return g;
  };
  // tints are multiplied by each clump's own colour, so blades are drawn in greys here
  const clump = make(({ blade, rand }) => {
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2, r = rand() * 0.09;
      blade(Math.cos(a) * r, Math.sin(a) * r, a + (rand() - 0.5), 0.07 + rand() * 0.11, 0.02 + rand() * 0.07, 0.014 + rand() * 0.008, '#6a6a6a', '#c8c8c8', '#ffffff');
    }
  });
  const flower = (petals, r, petal, centre, stems = 3) => make(({ blade, head, rand }) => {
    for (let i = 0; i < stems; i++) {
      const x = (rand() - 0.5) * 0.14, z = (rand() - 0.5) * 0.14, h = 0.11 + rand() * 0.07;
      blade(x, z, rand() * 6.3, h, 0.01, 0.006, '#3c5c24', '#5c8430', '#6c9838');
      blade(x, z, rand() * 6.3, h * 0.55, 0.05, 0.016, '#3c5c24', '#5c8430', '#78a840'); // leaf
      head(x + 0.008, h, z, r * (0.8 + rand() * 0.4), petals, petal, centre);
    }
  });
  const spike = make(({ blade, head, rand }) => {
    for (let i = 0; i < 4; i++) {
      const x = (rand() - 0.5) * 0.14, z = (rand() - 0.5) * 0.14, h = 0.14 + rand() * 0.08;
      blade(x, z, rand() * 6.3, h, 0.015, 0.006, '#3c5c24', '#5c8430', '#6c9838');
      for (let j = 0; j < 4; j++) head(x + 0.012, h - j * 0.022, z, 0.014 + j * 0.003, 3, j % 2 ? '#7a5cc8' : '#9a7ae0', '#5a3ca0');
    }
  });
  const material = new THREE.MeshStandardMaterial({ ...maps, vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  // three flips the normal on back faces; keep the skyward one, and build the normal map's frame on it
  material.onBeforeCompile = shader => shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
    `#include <normal_fragment_begin>
    normal = normalize(vNormal);
    #ifdef USE_NORMALMAP_TANGENTSPACE
      tbn = getTangentFrame(-vViewPosition, normal, vNormalMapUv);
    #endif`);
  return {
    material,
    geometry: {
      clump, spike, daisy: flower(9, 0.042, '#fbf7ea', '#f0b820'), poppy: flower(5, 0.046, '#d8402c', '#2a1c18'),
      buttercup: flower(5, 0.028, '#f8d424', '#e09818', 5), pink: flower(6, 0.036, '#f08cb8', '#fbe070'),
      glow: flower(6, 0.03, '#70f0ff', '#e8ffff'),
    },
  };
}

// High quality: patchy meadow, with flowers growing in drifts.
function meadow(k, era, rand, x, z) {
  const noise = (a, b) => (Math.sin(x * a + z * b) + Math.sin(z * a * 1.3 - x * b * 0.7) + Math.sin((x + z) * (a + b) * 0.4)) / 3;
  const lush = noise(0.37, 0.21), dry = era === 'west';
  const greens = dry ? ['#c8b068', '#a89458', '#b8a86c'] : era === 'future' ? ['#70d0a8', '#58b89c', '#8ce0bc'] : ['#86b044', '#9cc250', '#6c9a38', '#b0c45c'];
  const clumps = dry ? (rand() < 0.3 ? 2 : 0) : Math.round(7 + lush * 3);
  for (let i = 0; i < clumps; i++) {
    const size = (dry ? 0.9 : 1 + lush * 0.4) * (0.75 + rand() * 0.55);
    k.plant('clump', x + rand(), z + rand(), size, rand() * 6.3, greens[Math.floor(rand() * greens.length)]);
  }
  const drift = noise(0.53, -0.44);
  const kinds = dry ? ['poppy', 'buttercup'] : era === 'future' ? ['glow', 'spike'] : era === 'japan' ? ['pink', 'daisy', 'spike'] : ['daisy', 'buttercup', 'poppy', 'spike', 'pink'];
  const kind = kinds[Math.floor((noise(0.11, 0.09) + 1) * 7) % kinds.length];
  const count = drift > (dry ? 0.6 : 0.18) ? 2 + Math.floor(rand() * 3) : rand() < (dry ? 0.02 : 0.12) ? 1 : 0;
  for (let i = 0; i < count; i++) k.plant(kind, x + rand(), z + rand(), 0.8 + rand() * 0.45, rand() * 6.3, '#ffffff');
}

// Blades, and the odd flower, on a grass tile.
function tufts(k, era, rand, x, z) {
  if (k.bare) return;
  if (k.plants) return meadow(k, era, rand, x, z);
  const dry = era === 'west';
  const count = dry ? (rand() < 0.25 ? 2 : 0) : 5;
  for (let i = 0; i < count; i++) {
    const px = x + rand(), pz = z + rand(), h = 0.08 + rand() * 0.14;
    const base = k.ground ? k.ground(px,pz) : 0;
    const tint = dry ? '#b8a060' : era === 'future' ? '#70d0a8' : ['#6f9a38', '#86ac40', '#5c8830'][i % 3];
    for (let b = 0; b < 3; b++) {
      const a = rand() * Math.PI * 2, c = Math.cos(a) * 0.035, s = Math.sin(a) * 0.035;
      k.tri('paint', tint, [px - c, base, pz - s], [px + c, base, pz + s], [px + s * 2.5, base+h, pz - c * 2.5]);
    }
  }
  if (!dry && !k.ground && rand() < 0.07)
    for (let i = 0; i < 4; i++)
      k.box('paint', ['#f4f0e0', '#f0d040', '#d870a0', '#8090e0'][Math.floor(x * 7 + z * 3) % 4], x + rand(), 0.07, z + rand(), 0.07, 0.06, 0.07);
}

// One fenced field: every field grows one thing.
// `tiles` and `set` are the field as it was sown, `here` says whether a tile is still a field and is to be drawn now.
// thin: half the plants, for the many large fields of open country.
function field(k, geo, era, rand, tiles, set, here, thin) {
  const crops = {
    medieval: ['wheat', 'cabbage', 'furrows', 'pasture'], castle: ['wheat', 'cabbage', 'pasture', 'furrows'],
    japan: ['paddy', 'paddy', 'cabbage'], west: ['corn', 'pasture', 'wheat'], victorian: ['wheat', 'corn', 'cabbage', 'pasture'],
    modern: ['corn', 'wheat', 'cabbage', 'pasture'], fifties: ['corn', 'wheat', 'pasture'], comic: ['cabbage', 'corn', 'pasture'], nineties: ['corn', 'wheat', 'cabbage'], future: ['hydro'],
  }[era];
  const crop = crops[Math.floor(rand() * crops.length)];
  for (const [x, y] of tiles) {
    rand.back(`${x} ${y}`);
    if (!here(x, y)) continue;
    const X = x + 0.5, Z = y + 0.5;
    const ground = (mat, tint, h) => k.quad(mat, tint, [x, h, y], [x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y]);
    if (crop === 'paddy') {
      ground('water', '#6a8a70', 0.015);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const px = x + 0.18 + i * 0.32, pz = y + 0.18 + j * 0.32;
        for (const d of [-0.05, 0.05]) k.tri('paint', '#8ac048', [px - 0.02, 0, pz], [px + 0.02, 0, pz], [px + d, 0.2, pz + d]);
      }
    } else if (crop === 'pasture') {
      ground('grass', '#d8e8a8', 0.005);
      let n = x * 7919 + y * 1049;
      tufts(k, era, () => (Math.sin(++n) * 43758.5453 % 1 + 1) % 1, x, y);
    } else if (crop === 'hydro') {
      ground('metal', '#a8b8c8', 0.005);
      k.box('metal', '#e0e8f0', X, 0, Z, 0.95, 0.18, 0.55);
      k.box('glow', '#22e0ff', X, 0.16, Z, 0.96, 0.03, 0.57);
      for (let i = 0; i < 3; i++) k.shape('paint', '#50c878', geo.leaves, x + 0.2 + i * 0.3, 0.27, Z, 0.26, 0.24, 0.3);
    } else {
      ground('soil', '#a8805c', 0.005);
      for (const o of [0.17, 0.5, 0.83]) {
        k.box('dirt', '#7a5a40', X, 0, y + o, 1, 0.06, 0.17);
        if (crop === 'furrows') continue;
        const n = (crop === 'cabbage' ? 3 : crop === 'corn' ? 4 : 7) >> (thin ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const px = x + (i + 0.3 + rand() * 0.4) / n, pz = y + o + (rand() - 0.5) * 0.08;
          if (crop === 'cabbage') {
            k.shape('paint', rand() < 0.5 ? '#7aa84a' : '#94bc58', geo.leaves, px, 0.12, pz, 0.24, 0.17, 0.24);
          } else if (crop === 'corn') {
            const h = 0.5 + rand() * 0.2;
            k.tri('paint', '#6c9a34', [px - 0.015, 0, pz], [px + 0.015, 0, pz], [px, h, pz]);
            for (const d of [-0.14, 0.14]) k.tri('paint', '#88b040', [px, h * 0.3, pz], [px, h * 0.45, pz], [px + d, h * 0.65, pz + d / 3]);
            k.box('paint', '#e8c850', px, h * 0.55, pz, 0.05, 0.12, 0.05);
          } else {
            const h = 0.24 + rand() * 0.1;
            for (const d of [-0.06, 0, 0.06]) k.tri('paint', '#d8b048', [px - 0.012, 0, pz], [px + 0.012, 0, pz], [px + d, h, pz + (rand() - 0.5) * 0.08]);
            k.box('paint', '#ecca62', px, h - 0.03, pz, 0.035, 0.08, 0.035);
          }
        }
      }
    }
  }
  // Something standing in the field.
  rand.back('standing');
  const inner = tiles.filter(([x, y]) => set(x - 1, y) && set(x + 1, y) && set(x, y - 1) && set(x, y + 1));
  const spot = () => inner[Math.floor(rand() * inner.length)] || tiles[0];
  if (crop === 'pasture') {
    for (let i = 0; i < 4; i++) {
      const [x, y] = spot(), px = x + rand(), pz = y + rand(), turn = rand() < 0.5;
      const sheep = era === 'medieval' || era === 'castle' || era === 'victorian';
      const hide = sheep ? '#eeeae0' : rand() < 0.5 ? '#6a4632' : '#d8d0c0';
      const at = (a, c) => turn ? [px + a, pz + c] : [px + c, pz + a];
      if (!here(x, y)) continue;
      k.shape('paint', hide, geo.leaves, px, 0.42, pz, turn ? 0.75 : 0.42, 0.42, turn ? 0.42 : 0.75);
      const [hx, hz] = at(0.42, 0);
      k.shape('paint', sheep ? '#2c2824' : hide, geo.leaves, hx, 0.52, hz, 0.22, 0.24, 0.22);
      for (const a of [-0.22, 0.22]) for (const c of [-0.11, 0.11]) { const [lx, lz] = at(a, c); k.box('paint', '#3a302a', lx, 0, lz, 0.07, 0.26, 0.07); }
    }
  } else if (crop === 'wheat' || crop === 'corn') {
    const [x, y] = spot(), X = x + 0.5, Z = y + 0.5;
    if (here(x, y)) { // scarecrow
      k.box('timber', '#8a6a48', X, 0, Z, 0.07, 1, 0.07);
      k.box('paint', '#a04838', X, 0.55, Z, 0.7, 0.3, 0.14);
      k.shape('paint', '#d8b878', geo.leaves, X, 1.02, Z, 0.26, 0.28, 0.26);
      k.shape('paint', '#6a4a30', geo.cone, X, 1.22, Z, 0.42, 0.2, 0.42);
    }
    for (let i = 0; i < 3; i++) { // hay bales
      const [hx, hy] = spot();
      if (here(hx, hy)) k.shape('thatch', '#e8c868', geo.wheel, hx + 0.5, 0.28, hy + 0.5, 0.56, 0.56, 0.75);
    }
  } else if (crop === 'furrows' || crop === 'cabbage') {
    if (era === 'west' || era === 'modern' || era === 'fifties') { // wind pump
      const [x, y] = spot(), X = x + 0.5, Z = y + 0.5;
      if (!here(x, y)) return;
      for (const [a, b] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) k.tube('timber', '#9a8060', [X + a, 0, Z + b], [X, 2.8, Z], 0.05, 0.04);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        k.tube('metal', '#c8ccd0', [X, 2.85, Z + 0.1], [X + Math.cos(a) * 0.8, 2.85 + Math.sin(a) * 0.8, Z + 0.1], 0.02, 0.1);
      }
    }
  }
}

// Keep, pagoda and Japanese castle: built on top of the landmark's footprint. r = the roof helpers.
function special(k, geo, town, b, r) {
  const { cx, cz, W, D, top, x0, x1, z0, z1 } = r;
  if (b.name === 'Keep') {
    const merlons = (x, z, w, d, y) => {
      for (let u = 0; u <= w; u += 0.8) for (const s of [z - d / 2, z + d / 2]) k.box('stone', '#c8c0b0', x - w / 2 + u, y, s, 0.4, 0.45, 0.22);
      for (let u = 0.8; u < d; u += 0.8) for (const s of [x - w / 2, x + w / 2]) k.box('stone', '#c8c0b0', s, y, z - d / 2 + u, 0.22, 0.45, 0.4);
    };
    merlons(cx, cz, W, D, top);
    const th = top + 1.8;
    for (const x of [x0, x1]) for (const z of [z0, z1]) {
      k.shape('stone', '#d8d0c0', geo.barrel, x, th / 2, z, 2, th, 2);
      k.shape('slate', '#7888a8', geo.cone, x, th + 1.1, z, 2.5, 2.2, 2.5);
      k.box('paint', '#c02828', x, th + 2.2, z, 0.06, 0.9, 0.06);
      k.box('paint', '#c02828', x + 0.3, th + 2.75, z, 0.55, 0.32, 0.04);
    }
    k.box('stone', '#d0c8b8', cx, top, cz, W * 0.45, 2.6, D * 0.45);
    merlons(cx, cz, W * 0.45, D * 0.45, top + 2.6);
    return true;
  }
  if (b.name === 'Pagoda' || b.name === 'Castle') {
    const castle = b.name === 'Castle', tiers = castle ? 3 : 5;
    let w = castle ? W * 0.72 : Math.min(W, D) * 0.56, d = castle ? D * 0.72 : w, y = top + 0.3;
    for (let i = 0; i < tiers; i++) {
      const h = castle ? 1.35 : 0.8;
      k.box('plaster', castle ? '#f4f0e8' : '#c0483c', cx, y, cz, w, h, d);
      for (const s of [-1, 1]) {
        k.box('glass', '#584838', cx, y + h * 0.35, cz + s * d / 2, w * 0.55, h * 0.35, 0.05);
        k.box('glass', '#584838', cx + s * w / 2, y + h * 0.35, cz, 0.05, h * 0.35, d * 0.55);
      }
      r.eaves(cx, cz, y + h - 0.05, w / 2 + 0.75, d / 2 + 0.75, w / 2 * 0.62, d / 2 * 0.62, 0.6);
      y += h + 0.45; w *= 0.8; d *= 0.8;
    }
    if (castle) for (const s of [-1, 1]) k.shape('paint', '#e8c040', geo.cone, cx + s * w * 0.4, y + 0.3, cz, 0.2, 0.7, 0.2);
    else {
      k.box('paint', '#c8a040', cx, y - 0.2, cz, 0.1, 1.8, 0.1);
      for (let i = 0; i < 4; i++) k.shape('paint', '#c8a040', geo.barrel, cx, y + 0.3 + i * 0.28, cz, 0.45 - i * 0.07, 0.07, 0.45 - i * 0.07);
    }
    return true;
  }
  return false;
}

// The wall round a walled town, by era. Medieval and castle towns are not in the list: view3d.js draws their stone wall.
// Each has a stretch of wall, a post for corners and gates, and a colour for the flat map. All are over 1.8 high, because the map says that nobody can see past them.
const TOWN_WALLS = {
  renaissance: { // fieldstone under a tiled top, with square towers
    map: '#a8705a',
    wall(w) {
      w.box('rubble', FIELDSTONE[0][1], 0, 0, 0, 1, 2, 0.66); w.cap('tile', OLD_TILE, 1.96, 0.48, 0.36);
      if (w.n % 3 === 0) w.box('paint', '#2c2620', 0, 0.95, 0, 0.1, 0.5, 0.69);
    },
    post(w) {
      w.square('rubble', FIELDSTONE[0][1], 0, 1.5, 3.1); w.square('timber', GREY_OAK, 2.96, 1.62, 0.14); w.spire('tile', OLD_TILE, 3.1, 2.1, 1.5);
      w.cross('paint', '#2c2620', 2.05, 0.14, 0.55, 1.53);
    },
  },
  country: { // a garden wall, and dressed piers with a stone ball
    map: '#a89c88',
    wall(w) {
      w.box('rubble', FIELDSTONE[0][1], 0, 0, 0, 1, 1.8, 0.5); w.box('ashlar', LIMESTONE, 0, 1.8, 0, 1, 0.1, 0.64);
      if (w.n % 5 === 0) { w.box('ashlar', LIMESTONE, 0, 0, 0, 0.5, 1.9, 0.68); w.box('ashlar', LIMESTONE, 0, 1.9, 0, 0.62, 0.1, 0.8); }
    },
    post(w) { w.square('ashlar', LIMESTONE, 0, 1, 2.35); w.square('ashlar', LIMESTONE, 2.35, 1.22, 0.14); w.ball('ashlar', LIMESTONE, 2.82, 0.66); },
  },
  american: { // a stockade of pointed logs, with blockhouses
    map: '#6a4c34',
    wall(w) {
      for (let i = 0; i < 4; i++) {
        const u = i * 0.25 - 0.375, v = Math.abs(Math.sin(w.n * 12.9 + i * 78.2)), high = 2 + v * 0.2, tint = LOGS[Math.floor(v * 97) % 3];
        w.tube('timber', tint, [u, 0, 0], [u, high, 0], 0.13, 0.125); w.tube('timber', tint, [u, high, 0], [u, high + 0.26, 0], 0.125, 0.01);
      }
      w.box('timber', LOGS[0], 0, 1.45, 0, 1, 0.1, 0.36);
    },
    post(w) {
      w.square('boards', { isColor: true, r: 2.4, g: 2.6, b: 2.7 }, 0, 1.5, 2); w.square('timber', LOGS[1], 1.94, 2.02, 0.12);
      w.square('boards', { isColor: true, r: 2.1, g: 2.3, b: 2.4 }, 2.06, 1.94, 1); w.cross('paint', '#1e1a16', 2.5, 0.6, 0.15, 1.97); w.spire('boards', { isColor: true, r: 1.7, g: 1.8, b: 1.9 }, 3.06, 2.5, 1.15);
    },
  },
  colonial: { // a wall of sawn planks on a stone foot, as New York had one, with gatehouses
    map: '#7c6850',
    wall(w) {
      w.box('rubble', FIELDSTONE[1][1], 0, 0, 0, 1, 0.5, 0.56);
      w.box('planks', [BARE_BOARD, TAN_BOARD, GREY_BOARD][Math.floor(Math.abs(Math.sin((w.n >> 1) * 12.9)) * 97) % 3][1], 0, 0.5, 0, 1, 1.5, 0.16);
      w.box('timber', GREY_OAK, 0, 2, 0, 1, 0.1, 0.32);
      if (w.n % 2 === 0) w.box('timber', GREY_OAK, 0, 0, 0, 0.18, 2.24, 0.34);
    },
    post(w) {
      w.square('redbrick', OLD_BRICK, 0, 1.36, 2.5); w.square('ashlar', LIMESTONE, 2.5, 1.52, 0.12); w.cross('paint', '#1e1a16', 1.5, 0.16, 0.6, 1.39);
      w.spire('boards', { isColor: true, r: 1.7, g: 1.8, b: 1.9 }, 2.62, 1.8, 1.05);
    },
  },
  newyork: { // a hoarding with bills pasted on it, between brick piers with a lamp
    map: '#4c5a50',
    wall(w) {
      const green = { isColor: true, r: 0.3, g: 0.43, b: 0.52 }, v = n => Math.abs(Math.sin(w.n * 12.9 + n * 78.2)) * 97 % 1;
      w.box('ashlar', BROWNSTONE, 0, 0, 0, 1, 0.3, 0.5); w.box('planks', green, 0, 0.3, 0, 1, 1.65, 0.16); w.box('planks', green, 0, 1.95, 0, 1, 0.1, 0.36);
      if (w.n % 2 === 0) w.box('planks', green, 0, 0.3, 0, 0.14, 1.65, 0.26);
      if (v(1) < 0.75) { // a bill: paper with a line of large print, a picture and some small print
        const [paper, ink] = [['#d8c9a0', '#7a2c24'], ['#c8b890', '#2c3a44'], ['#a8483a', '#e0d0a8'], ['#d0c4a4', '#3a4a34'], ['#c89a48', '#3a2820']][Math.floor(v(2) * 5)], u = (v(3) - 0.5) * 0.2, y = 0.62 + v(4) * 0.2;
        w.box('paint', paper, u, y, 0, 0.6, 0.96, 0.18); w.box('paint', ink, u, y + 0.72, 0, 0.48, 0.14, 0.19); w.box('paint', ink, u, y + 0.24, 0, 0.3, 0.4, 0.19); w.box('paint', ink, u, y + 0.08, 0, 0.44, 0.06, 0.19);
      }
    },
    post(w) {
      w.square('brick', RED_BRICK, 0, 1, 2.3); w.square('ashlar', BROWNSTONE, 0, 1.12, 0.4); w.square('ashlar', BROWNSTONE, 2.3, 1.24, 0.14); w.square('paint', '#25292b', 2.44, 0.14, 0.34);
      w.light(2.78, 0.28, 0.32); w.spire('paint', '#25292b', 3.1, 0.44, 0.24);
    },
  },
  west: { // adobe, worn round at the top, with the ends of beams in it
    map: '#b07a4c',
    wall(w) {
      w.box('plaster', '#d09c6c', 0, 0, 0, 1, 1.85, 0.8); w.box('plaster', '#c89464', 0, 1.85, 0, 1, 0.16, 0.54);
      if (w.n % 2) w.tube('timber', '#a07858', [0, 1.5, -0.6], [0, 1.5, 0.6], 0.065, 0.065);
      if (w.n % 6 === 0) { w.box('plaster', '#c89464', 0, 0, 0, 0.5, 1.2, 1.14); w.box('plaster', '#d09c6c', 0, 1.2, 0, 0.42, 0.3, 0.98); }
    },
    post(w) {
      w.square('plaster', '#d09c6c', 0, 1.6, 2.5); w.square('plaster', '#c89464', 2.5, 1.44, 0.2); w.corners('plaster', '#d09c6c', 2.7, 0.5, 0.44, 0.34);
      w.cross('paint', '#3a2a1e', 1.8, 0.3, 0.42, 1.62); w.cross('timber', '#a07858', 2.22, 0.56, 0.1, 1.74);
    },
  },
  japan: { // white plaster on a stone foot, under tiles, with turrets
    map: '#e4dfd2',
    wall(w) {
      w.box('ashlar', '#d0d4d8', 0, 0, 0, 1, 0.6, 0.9); w.box('plaster', '#f6f3ec', 0, 0.6, 0, 1, 1.2, 0.56); w.box('paint', '#2e2a2a', 0, 1.7, 0, 1, 0.1, 0.62);
      w.cap('slate', '#707a8c', 1.8, 0.54, 0.34); w.tube('slate', '#5c6678', [-0.5, 2.15, 0], [0.5, 2.15, 0], 0.07, 0.07);
      if (w.n % 3 === 0) w.box('paint', '#2e2a2a', 0, 1.1, 0, 0.16, 0.2, 0.58);
    },
    post(w) {
      w.square('ashlar', '#d0d4d8', 0, 1.76, 0.9); w.square('plaster', '#f6f3ec', 0.9, 1.46, 1.9); w.square('paint', '#2e2a2a', 2.66, 1.54, 0.12); w.cross('paint', '#2e2a2a', 1.8, 0.56, 0.4, 1.49);
      w.spire('slate', '#707a8c', 2.76, 2.5, 1); w.square('plaster', '#f6f3ec', 3.1, 0.94, 0.62); w.cross('paint', '#2e2a2a', 3.36, 0.4, 0.2, 0.97); w.spire('slate', '#707a8c', 3.68, 1.72, 0.95);
    },
  },
  victorian: { // brick with iron spikes, and lamps on the piers
    map: '#8e4636',
    wall(w) {
      w.box('redbrick', '#ffffff', 0, 0, 0, 1, 1.5, 0.44); w.box('ashlar', '#e8e4da', 0, 1.5, 0, 1, 0.1, 0.58); w.box('paint', '#23272b', 0, 1.9, 0, 1, 0.045, 0.045);
      for (let i = 0; i < 4; i++) w.tube('paint', '#23272b', [i * 0.25 - 0.375, 1.58, 0], [i * 0.25 - 0.375, 2.2, 0], 0.028, 0.006);
      if (w.n % 4 === 0) { w.box('redbrick', '#ffffff', 0, 0, 0, 0.56, 1.9, 0.62); w.box('ashlar', '#e8e4da', 0, 1.9, 0, 0.7, 0.12, 0.76); }
    },
    post(w) {
      w.square('redbrick', '#ffffff', 0, 1, 2.3); w.square('ashlar', '#e8e4da', 0.2, 1.08, 0.12); w.square('ashlar', '#e8e4da', 2.3, 1.22, 0.14); w.square('paint', '#23272b', 2.44, 0.12, 0.4);
      w.light(2.84, 0.3, 0.34); w.spire('paint', '#23272b', 3.18, 0.46, 0.26);
    },
  },
  fifties: { // pierced garden blocks in pastel on a brick foot
    map: '#8cc8b6',
    wall(w) {
      w.box('redbrick', '#f0d0b8', 0, 0, 0, 1, 0.55, 0.44); w.box('plaster', '#9ed2c2', 0, 0.55, 0, 1, 1.25, 0.24); w.box('plaster', '#fff6e4', 0, 1.8, 0, 1, 0.1, 0.44);
      for (const u of [-0.25, 0.25]) for (const y of [0.6, 1.2]) { w.box('plaster', '#fff6e4', u, y, 0, 0.46, 0.55, 0.3); w.box('paint', '#4f9a8c', u, y + 0.1, 0, 0.26, 0.35, 0.32); }
    },
    post(w) { w.square('redbrick', '#f0d0b8', 0, 1, 2.2); w.square('plaster', '#fff6e4', 2.2, 1.36, 0.12); w.square('paint', '#4f9a8c', 2.32, 0.14, 0.14); w.ball('paint', '#fff0c4', 2.64, 0.46, true); },
  },
  comic: { // the 1970s: city brick with barbed wire
    map: '#a8432f',
    wall(w) {
      w.box('c_redbrick', '#ffffff', 0, 0, 0, 1, 1.85, 0.44); w.box('c_limestone', '#ffffff', 0, 1.85, 0, 1, 0.12, 0.58);
      for (const [y, o] of [[2.12, 0.05], [2.26, 0.13], [2.4, 0.21]]) w.tube('paint', '#3a3c40', [-0.5, y, o], [0.5, y, o], 0.016, 0.016);
      if (w.n % 2) w.tube('paint', '#3a3c40', [0, 1.9, -0.06], [0, 2.46, 0.24], 0.03, 0.03);
    },
    post(w) { w.square('c_redbrick', '#ffffff', 0, 1, 2.5); w.square('c_limestone', '#ffffff', 2.5, 1.22, 0.16); w.light(2.66, 0.44, 0.24); },
  },
  nineties: { // concrete panels between posts, as along a highway
    map: '#b8a482',
    wall(w) {
      w.box('concrete', '#d0bc9c', 0, 0, 0, 1, 2.2, 0.26); for (const y of [0.5, 1.05, 1.6]) w.box('concrete', '#8f7f68', 0, y, 0, 1, 0.05, 0.28);
      w.box('concrete', '#a89880', 0, 2.2, 0, 1, 0.1, 0.4); if (w.n % 3 === 0) w.box('concrete', '#a89880', 0, 0, 0, 0.3, 2.4, 0.5);
    },
    post(w) { w.square('concrete', '#c4b090', 0, 1, 2.6); w.square('concrete', '#8f7f68', 2.3, 1.06, 0.1); w.square('concrete', '#8f7f68', 2.6, 1.2, 0.16); },
  },
  modern: { // white render and dark slats, as round a gated estate
    map: '#e6e4dc',
    wall(w) {
      w.box('ashlar', '#a8a8a4', 0, 0, 0, 1, 0.42, 0.5); w.box('plaster', '#faf8f2', 0, 0.42, 0, 1, 1.18, 0.34);
      for (const y of [1.66, 1.84, 2.02]) w.box('paint', '#54463c', 0, y, 0, 1, 0.12, 0.1);
      if (w.n % 4 === 0) { w.box('ashlar', '#c0c0ba', 0, 0, 0, 0.5, 2.16, 0.56); w.box('paint', '#3c3e42', 0, 2.16, 0, 0.6, 0.06, 0.66); }
    },
    post(w) { w.square('ashlar', '#c0c0ba', 0, 1, 2.5); w.square('paint', '#3c3e42', 2.5, 1.2, 0.1); w.cross(w.lamp, '#f8e8c0', 0.9, 0.12, 1.2, 1.03); },
  },
  future: { // white hull plates with a band of light, and pylons
    map: '#5fd0d8',
    wall(w) {
      w.box('graphite', '#8a98a4', 0, 0, 0, 1, 0.4, 0.66); w.box('composite', '#f0f6f8', 0, 0.4, 0, 1, 1.5, 0.44); w.box('glow', '#46e0e8', 0, 1.42, 0, 1, 0.07, 0.47);
      w.box('graphite', '#8a98a4', 0, 1.9, 0, 1, 0.1, 0.54); if (w.n % 3 === 0) w.box('composite', '#d4e0e4', 0, 0.3, 0, 0.16, 1.66, 0.54);
    },
    post(w) {
      w.round('graphite', '#8a98a4', 0, 1.4, 0.5); w.round('composite', '#f0f6f8', 0.5, 1.1, 2.4); for (const y of [1.42, 2.2, 2.9]) w.round('glow', '#46e0e8', y, 1.16, 0.08);
      w.ball('graphite', '#8a98a4', 2.9, 1.1);
    },
  },
};
const townWallOf = era => TOWN_WALLS[era] || TOWN_WALLS[era.replace(/^comic(?=.)/, '')] || TOWN_WALLS[baseEra(era)];
// Something to hide behind out in the country: boulders, a stack of hay or a fallen trunk. Only boulders in a desert, and no hay in a jungle.
function rough(k, geo, r, x, z, terrain) {
  const pick = r(), a = r() * 3.1, c = Math.cos(a), s = Math.sin(a);
  if (pick < (terrain === 'desert' ? 1 : terrain === 'jungle' ? 0.7 : 0.6)) for (const [off, size] of [[0, 0.42 + r() * 0.12], [0.34, 0.22 + r() * 0.1], [-0.3, 0.15 + r() * 0.08]])
    k.shape('stone', (terrain === 'desert' ? ['#d39a6c', '#e4b487', '#bd8459'] : ['#8f8c82', '#a39f94', '#7d7a72'])[Math.floor(r() * 3)], geo.leaves, x + off * c, size * 0.42, z + off * s, size, size * (0.75 + r() * 0.3), size);
  else if (pick < 0.82 && terrain !== 'jungle') { k.shape('thatch', '#e8c868', geo.barrel, x, 0.3, z, 0.95, 0.6, 0.95); k.shape('thatch', '#d9b85c', geo.cone, x, 0.85, z, 1, 0.55, 1); }
  else { k.tube('planks', '#8a6f52', [x - 0.48 * c, 0.2, z - 0.48 * s], [x + 0.48 * c, 0.24, z + 0.48 * s], 0.2, 0.16); k.tube('planks', '#7c6247', [x + 0.1 * c, 0.3, z + 0.1 * s], [x + 0.1 * c - 0.2 * s, 0.62, z + 0.1 * s + 0.2 * c], 0.06, 0.03); }
}

function townWall(k, geo, town, x, y) {
  const style = townWallOf(town.era);
  if (!style) return false;
  const X = x + 0.5, Z = y + 0.5, any = (ids, ...at) => at.some(([i, j]) => ids.includes(town.tiles[j]?.[i])), row = [[x - 1, y], [x + 1, y]], col = [[x, y - 1], [x, y + 1]];
  const h = any([T.RAMPART], ...row), v = any([T.RAMPART], ...col), along = h || (!v && any([T.RUBBLE, T.CRATER, T.ROAD], ...row)); // a last piece between holes keeps its direction
  const p = ([u, yy, o]) => along ? [X + u, yy, Z + o] : [X + o, yy, Z + u], lamp = k.night ? 'lamp' : 'paint';
  const w = {
    n: x + y, lamp,
    box: (mat, tint, u, yy, o, len, high, deep) => k.box(mat, tint, ...p([u, yy, o]), along ? len : deep, high, along ? deep : len),
    tube: (mat, tint, a, b, r0, r1) => k.tube(mat, tint, p(a), p(b), r0, r1),
    cap: (mat, tint, yy, out, rise) => { for (const s of [-1, 1]) k.quad(mat, tint, p([-0.5, yy, s * out]), p([0.5, yy, s * out]), p([0.5, yy + rise, 0]), p([-0.5, yy + rise, 0])); },
    square: (mat, tint, yy, wide, high) => k.box(mat, tint, X, yy, Z, wide, high, wide),
    round: (mat, tint, yy, wide, high) => k.shape(mat, tint, geo.barrel, X, yy + high / 2, Z, wide, high, wide),
    spire: (mat, tint, yy, wide, high) => k.shape(mat, tint, geo.spire, X, yy + high / 2, Z, wide, high, wide),
    ball: (mat, tint, yy, wide, lit) => { for (const s of [1, -1]) k.shape(lit ? lamp : mat, tint, geo.dome, X, yy, Z, wide, wide * s, wide); },
    cross: (mat, tint, yy, wide, high, deep) => { k.box(mat, tint, X, yy, Z, wide, high, deep); k.box(mat, tint, X, yy, Z, deep, high, wide); }, // openings on all four sides
    corners: (mat, tint, yy, out, wide, high) => { for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(mat, tint, X + i * out, yy, Z + j * out, wide, high, wide); },
    light: (yy, wide, high) => k.box(lamp, '#f8d890', X, yy, Z, wide, high, wide),
  };
  const gate = any([T.ROAD], ...(along ? row : col));
  style[(h && v) || gate ? 'post' : 'wall'](w);
  return true;
}
