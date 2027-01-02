// What only the village eras have: thatch with a thickness, timber framing, lean-to sheds, a parish church, wattle, wells and mud lanes.
// `k` is the mesh builder from view3d.js. Sizes are in tiles, one is about 1.8 m.
const period = (() => {
  // Boarded surfaces are planks, which are light and yellow: a cool tint makes them weathered. Single beams are timber.
  const WOOD = 'planks', BEAM = 'timber', OAK = GREY_OAK, DARK = '#1e1814';

  // --- Lanes ---
  // Share of the square with half-width r round (X, Z) that is covered by tiles of the mask.
  function cover(mask, X, Z, r) {
    let sum = 0;
    for (let j = Math.floor(Z - r); j < Z + r; j++) for (let i = Math.floor(X - r); i < X + r; i++)
      if (mask(i, j)) sum += (Math.min(X + r, i + 1) - Math.max(X - r, i)) * (Math.min(Z + r, j + 1) - Math.max(Z - r, j));
    return sum / (4 * r * r);
  }
  // Mud from the grassy edge (0.5) to the crown in the middle of the lane (1). The dark band between them is the wheel rut.
  const RAMP = [[0.5, '#8e8c66'], [0.57, '#a8937c'], [0.7, '#b8a48e'], [0.76, '#4c3e36'], [0.82, '#b09a84'], [1, '#c8b49c']];
  let shades;
  function shade(k, v) {
    shades ||= Array.from({ length: 33 }, (_, n) => {
      const at = 0.5 + n / 64, i = Math.max(1, RAMP.findIndex(([p]) => p >= at)), [p, a] = RAMP[i - 1], [q, b] = RAMP[i];
      return '#' + new k.Color(a).lerp(new k.Color(b), (at - p) / (q - p)).getHexString();
    });
    return shades[Math.max(0, Math.min(32, Math.round((v - 0.5) * 64)))];
  }
  // The lane is smoothed over the tiles, so its steps become bends. at(x, y) is 2 for a lane, 1 for a footpath and 0 for anything else.
  function mud(k, town, at, x, y, cobbles) {
    let any = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) any ||= at(x + i, y + j);
    if (!any) return;
    const inside = (v, n) => Math.max(0, Math.min(n - 1, v)), is = n => (i, j) => at(inside(i, town.width), inside(j, town.height)) === n;
    const lane = is(2), path = is(1), N = k.low ? 3 : 8, s = town.seed;
    const deep = (X, Z) => cover(lane, X, Z, 1) + cover(path, X, Z, 0.5) + 0.05 * (Math.sin(X * 2.3 + Z * 1.1 + s) + Math.sin(Z * 2.9 - X * 1.7 + s * 2));
    const grid = Array.from({ length: N + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => { const X = x + i / N, Z = y + j / N; return [X, Z, deep(X, Z)]; }));
    const piece = (v, field, draw) => { // the part of a triangle where the field is above zero
      const out = [];
      v.forEach((a, n) => {
        const b = v[(n + 1) % 3], p = field(a), q = field(b);
        if (p >= 0) out.push(a);
        if (p >= 0 !== q >= 0) out.push(a.map((w, i) => w + (b[i] - w) * p / (p - q)));
      });
      for (let n = 2; n < out.length; n++) draw([out[0], out[n - 1], out[n]]);
    };
    // Water stands here and there in the ruts.
    const pool = ([X, Z, v]) => Math.min(0.07 - Math.abs(v - 0.77), 0.4 * (Math.sin(X * 0.9 + s * 1.3) * Math.sin(Z * 0.8 + s * 0.7) + 0.3 * Math.sin(X * 3.1 + Z * 2.3) - 0.62));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const [a, b, c, d] = [grid[j][i], grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1]];
      for (const v of [[a, b, c], [a, c, d]]) {
        piece(v, p => p[2] - 0.5, ps => k.tri('dirt', ps.map(p => shade(k, p[2])), ...ps.map(p => [p[0], 0.012, p[1]])));
        if (cobbles) piece(v, p => p[2] - 0.71, ps => k.tri('cobble', cobbles, ...ps.map(p => [p[0], 0.016, p[1]]))); // stones in the middle, mud at the sides
        else if (at(x, y) === 2) piece(v, pool, ps => k.tri('water', '#6e6a60', ...ps.map(p => [p[0], 0.018, p[1]])));
      }
    }
  }

  // Planks along the fronts, laid across the way one walks.
  function boardwalk(k, X, Z, at, x, y) {
    const walk = (i, j) => at(x + i, y + j) === T.PATH, across = walk(1, 0) || walk(-1, 0), n = k.low ? 1 : 4;
    for (let i = 0; i < n; i++) {
      const o = (i + 0.5) / n - 0.5, v = Math.abs(Math.sin(x * 12.9 + y * 78.2 + i * 37.7));
      k.box(WOOD, ['#a08e84', '#8c7c76', '#b09c8c'][Math.floor(v * 97) % 3], X + (across ? o : 0), 0, Z + (across ? 0 : o), across ? 1 / n - 0.015 : 1, 0.07 + v * 0.012, across ? 1 : 1 / n - 0.015);
    }
  }

  // --- Small things outdoors ---
  // From a fence tile towards a neighbour that is one too: (1, 0) or (0, 1).
  function wattle(k, X, Z, dx, dz) {
    for (const u of [0, 0.5]) k.box(WOOD, '#8c8690', X + dx * u, 0, Z + dz * u, 0.05, 0.68 + (u ? 0.07 : 0), 0.05);
    for (let n = 0; n < (k.low ? 3 : 9); n++) for (const u of [0.25, 0.75]) { // rods in front of one stake and behind the next
      const o = (n + (u > 0.5)) % 2 ? 0.032 : -0.032;
      k.box(WOOD, ['#a89aa0', '#8a7c80', '#968890'][n % 3], X + dx * u + dz * o, 0.04 + n * (k.low ? 0.2 : 0.066), Z + dz * u + dx * o, dx ? 0.5 : 0.035, k.low ? 0.12 : 0.045, dz ? 0.5 : 0.035);
    }
  }
  function pales(k, X, Z, dx, dz) {
    for (const y of [0.2, 0.52]) k.box(BEAM, OAK, X + dx / 2, y, Z + dz / 2, dx ? 1 : 0.035, 0.05, dz ? 1 : 0.035);
    for (let n = 0; n < (k.low ? 3 : 6); n++) { // no two are as long
      const u = (n + 0.5) / (k.low ? 3 : 6), v = Math.sin((X + dx * u) * 91.3 + (Z + dz * u) * 47.1), o = 0.03;
      k.box(WOOD, v > 0.3 ? '#a49690' : '#86787a', X + dx * u + dz * o, 0, Z + dz * u + dx * o, dx ? 0.1 : 0.03, 0.68 + v * 0.06, dz ? 0.1 : 0.03);
    }
  }
  function rails(k, X, Z, dx, dz) { // split rails between rough posts
    const v = n => Math.sin(X * 91.3 + Z * 47.1 + n * 17) * 0.035;
    for (const u of [0, 1]) k.box(BEAM, OAK, X + dx * u, 0, Z + dz * u, 0.12, 0.84, 0.12);
    for (let n = 0; n < 3; n++) k.tube(BEAM, LOGS[n], [X - dx * 0.1, 0.24 + n * 0.24 + v(n), Z - dz * 0.1], [X + dx * 1.1, 0.24 + n * 0.24 + v(n + 3), Z + dz * 1.1], 0.045, 0.035);
  }
  // Round a garden: wattle, or in later villages pales, and a stone wall for every third house.
  function fence(k, town, t, X, Z, dx, dz) {
    if (t.hoarding) return hoarding(k, X, Z, dx, dz);
    if (t.rails) return rails(k, X, Z, dx, dz);
    if (!t.pales) return wattle(k, X, Z, dx, dz);
    const off = b => Math.hypot(Math.max(b.x - X, 0, X - b.x - b.w), Math.max(b.y - Z, 0, Z - b.y - b.h)), near = town.buildings.reduce((a, b) => off(b) < off(a) ? b : a);
    (near.x * 7 + near.y * 3) % 3 ? pales(k, X, Z, dx, dz) : churchWall(k, X, Z, dx, dz);
  }
  function hoarding(k, X, Z, dx, dz) { // rough boards round a back yard
    for (let n = 0; n < (k.low ? 1 : 4); n++) {
      const w = k.low ? 1 : 0.25, u = (n + 0.5) * w, v = Math.abs(Math.sin((X + dx * u) * 91.3 + (Z + dz * u) * 47.1));
      k.box(WOOD, ['#8a7a70', '#77695f', '#96867a'][Math.floor(v * 97) % 3], X + dx * u, 0, Z + dz * u, dx ? w - 0.015 : 0.05, 0.94 + v * 0.07, dz ? w - 0.015 : 0.05);
    }
    k.box(BEAM, OAK, X, 0, Z, 0.13, 1.04, 0.13);
  }
  function churchWall(k, X, Z, dx, dz) {
    k.box('rubble', '#d8d4c8', X + dx / 2, 0, Z + dz / 2, dx ? 1.3 : 0.3, 0.6, dz ? 1.3 : 0.3);
    k.box('rubble', '#b8b4a8', X + dx / 2, 0.6, Z + dz / 2, dx ? 1.34 : 0.38, 0.09, dz ? 1.34 : 0.38);
  }
  function grave(k, X, Z, rand) {
    const h = 0.34 + rand() * 0.2;
    k.box('stone', '#b8b6ac', X, 0, Z, 0.32, h, 0.09);
    k.box('stone', '#b8b6ac', X, h, Z, 0.2, 0.08, 0.09);
  }
  function well(k, geo, X, Z, windlass) {
    k.shape('rubble', '#d8d4c8', geo.barrel, X, 0.27, Z, 1, 0.54, 1);
    k.shape('stone', '#c8c4b8', geo.barrel, X, 0.56, Z, 1.06, 0.07, 1.06);
    k.shape('paint', '#101416', geo.barrel, X, 0.595, Z, 0.74, 0.01, 0.74);
    if (windlass) { // an open well with a roller and a crank
      for (const s of [-1, 1]) k.box(BEAM, OAK, X + s * 0.5, 0, Z, 0.1, 1.06, 0.1);
      k.tube(BEAM, OAK, [X - 0.52, 0.96, Z], [X + 0.62, 0.96, Z], 0.05, 0.05);
      k.tube('planks', '#b09a78', [X - 0.24, 0.96, Z], [X + 0.24, 0.96, Z], 0.1, 0.1); // the rope on it
      k.tube('paint', '#3c3a38', [X + 0.62, 0.96, Z], [X + 0.62, 0.74, Z + 0.14], 0.025, 0.025); k.tube('paint', '#3c3a38', [X + 0.62, 0.74, Z + 0.14], [X + 0.8, 0.74, Z + 0.14], 0.025, 0.025);
      k.shape('metal', '#8c9094', geo.barrel, X + 0.78, 0.13, Z + 0.5, 0.26, 0.26, 0.26);
      return;
    }
    for (const s of [-1, 1]) k.box(BEAM, OAK, X + s * 0.46, 0, Z, 0.09, 1.3, 0.09);
    k.tube(BEAM, OAK, [X - 0.5, 1.02, Z], [X + 0.5, 1.02, Z], 0.07, 0.07);
    k.tube(BEAM, OAK, [X + 0.52, 1.02, Z], [X + 0.52, 0.84, Z + 0.1], 0.025, 0.025);
    k.box('paint', '#8a7a5c', X, 0.72, Z, 0.02, 0.3, 0.02);
    k.shape('planks', '#a88c68', geo.barrel, X, 0.66, Z, 0.2, 0.2, 0.2);
    for (const s of [-1, 1]) k.quad(WOOD, '#9c9ebc', [X - 0.66, 1.26, Z + s * 0.46], [X + 0.66, 1.26, Z + s * 0.46], [X + 0.66, 1.62, Z], [X - 0.66, 1.62, Z]);
  }

  function pump(k, geo, X, Z) { // a hand pump over a stone trough
    k.box('rubble', FIELDSTONE[0][1], X + 0.12, 0, Z, 0.9, 0.36, 0.56);
    k.box('water', '#7c8a90', X + 0.12, 0.36, Z, 0.7, 0.012, 0.36);
    k.tube('paint', '#3a4440', [X - 0.42, 0, Z], [X - 0.42, 0.98, Z], 0.085, 0.07); k.shape('paint', '#3a4440', geo.barrel, X - 0.42, 1, Z, 0.2, 0.1, 0.2);
    k.tube('paint', '#3a4440', [X - 0.42, 0.74, Z], [X - 0.1, 0.66, Z], 0.045, 0.045); k.tube('paint', '#3a4440', [X - 0.3, 1.1, Z], [X - 0.86, 0.72, Z], 0.025, 0.025);
    k.tube('paint', '#3a4440', [X - 0.42, 1, Z], [X - 0.42, 1.08, Z], 0.03, 0.03);
    k.shape('metal', '#8c9094', geo.barrel, X + 0.3, 0.13, Z + 0.46, 0.26, 0.26, 0.26);
  }

  // --- Buildings ---
  // r is what house() in view3d.js knows about the one it is drawing. P(l, s, y): l along the ridge, s across it.
  function thatch(k, r) {
    const { P, L, S, top, rise, rnd } = r, E = S + 0.4, end = L + 0.34, thick = 0.24, rows = k.low ? 2 : 4, cols = k.low ? 2 : Math.max(3, Math.round(L * 2));
    // The straw texture is dark as well, so these go above 1. A tint may be a Color.
    const straw = (c, by) => new k.Color(c).multiplyScalar(by), cut = straw('#a8946c', 1.3), cache = new Map();
    const tint = (m, n) => cache.get(m * 99 + n) || cache.set(m * 99 + n, straw(r.roofTint, 1.9).lerp(straw(m === 0 ? '#6c7444' : '#e0cc98', 1.9), (m === 0 ? 0.4 : m / rows * 0.35) * (0.4 + rnd(200 + m * 13 + n)))).get(m * 99 + n); // mossy at the eaves, drier at the ridge
    // Its upper face bulges a little, and no two bundles lie quite the same.
    const point = (side, m, n) => {
      const f = m / rows, lump = n === 0 || n === cols || m === rows ? 0 : (rnd(150 + m * 17 + n * 3 + side) - 0.5) * 0.07;
      return P(-end + 2 * end * n / cols, side * E * (1 - f), top - 0.1 + (rise + 0.1) * f + thick * (0.8 + 0.3 * Math.sin(f * Math.PI)) + lump);
    };
    for (const side of [-1, 1]) {
      for (let m = 0; m < rows; m++) for (let n = 0; n < cols; n++) {
        const a = [m, n], b = [m, n + 1], c = [m + 1, n + 1], d = [m + 1, n];
        for (const t of [[a, b, c], [a, c, d]]) k.tri('thatch', t.map(([i, j]) => tint(i, j)), ...t.map(([i, j]) => point(side, i, j)));
      }
      const under = (l, f) => P(l, side * E * (1 - f), top - 0.1 + (rise + 0.1) * f);
      for (let n = 0; n < cols; n++) k.quad('thatch', cut, under(-end + 2 * end * n / cols, 0), under(-end + 2 * end * (n + 1) / cols, 0), point(side, 0, n + 1), point(side, 0, n)); // the cut edge
      for (const e of [0, cols]) for (let m = 0; m < rows; m++) k.quad('thatch', cut, under(e ? end : -end, m / rows), under(e ? end : -end, (m + 1) / rows), point(side, m + 1, e), point(side, m, e));
    }
    const peak = top + rise + thick * 0.8;
    for (let l = -end + 0.35; l < end - 0.1; l += 0.62) for (const s of [-1, 1]) // crossed sticks hold the ridge down
      k.tube(WOOD, '#8c88a0', P(l - 0.05 * s, -0.34 * s, peak - 0.3 * rise / E - 0.02), P(l + 0.05 * s, 0.17 * s, peak + 0.2), 0.03, 0.022);
  }
  // A roof laid piece by piece: shingles, or sheets of tin of every age. Each piece lies on the one below it.
  function patchwork(k, r, mat, tints, course, least, most, lift) {
    const { P, L, S, top, rise, rnd } = r, E = S + 0.36, end = L + 0.3, rows = Math.max(1, Math.round(Math.hypot(E, rise) / course));
    for (const side of [-1, 1]) for (let m = 0; m < rows; m++) {
      const at = (l, f, up) => P(l, side * E * (1 - f), top - 0.08 + (rise + 0.08) * f + up);
      for (let l = -end, n = 0; l < end - 0.02; n++) {
        const v = rnd(300 + m * 41 + n * 7 + side * 3), to = end - l < most * 1.3 ? end : l + least + v * (most - least);
        k.quad(mat, tints[Math.floor(v * 97) % tints.length], at(l, m / rows, 0.06 + lift), at(to, m / rows, 0.06 + lift), at(to, (m + 1) / rows, 0.06), at(l, (m + 1) / rows, 0.06));
        l = to;
      }
    }
  }
  // Logs laid round the walls, crossing at the corners. The wall between them is the chinking.
  function logs(k, r) {
    const { t, sides, top, rnd } = r;
    sides.forEach((s, side) => {
      for (let y = side < 2 ? 0.13 : 0.23, n = 0; y < top - 0.02; y += 0.2, n++) {
        const [a, b] = [s.at(-0.2, -0.074), s.at(s.len + 0.2, -0.074)];
        k.tube(BEAM, t.logs[Math.floor(rnd(400 + side * 20 + n) * t.logs.length)], [a[0], y, a[1]], [b[0], y, b[1]], 0.1, 0.1);
      }
    });
  }
  // A porch with a plank floor. It is as deep as a square where the ground in front is free.
  function veranda(k, geo, town, b, r, front) {
    const { t, rnd, roof, top } = r, [dx, dy] = b.door, [ox, oz] = front.at(0, 1), [qx, qz] = front.at(0, 0), i = Math.round(ox - qx), j = Math.round(oz - qz);
    const free = Array.from({ length: front.flip ? b.h : b.w }, (_, n) => town.tiles[(front.flip ? b.y + n : dy) + j]?.[(front.flip ? dx : b.x + n) + i]).every(id => id === T.GRASS || id === T.PATH);
    const out = free ? 1 : 0.6, span = t.veranda === 'wide' ? front.len : Math.min(front.len, 2.9), mid = Math.max(span / 2, Math.min(front.len - span / 2, front.door)), a = mid - span / 2, z = mid + span / 2, hi = Math.min(top - 0.1, 1.62), lo = hi - 0.3 * out;
    const p = (u, o, y) => { const [x, q] = front.at(u, o); return [x, y, q]; };
    const put = (mat, col, u, o, y, w, h, d) => { const [x, q] = front.at(u, o); k.box(mat, col, x, y, q, front.flip ? d : w, h, front.flip ? w : d); };
    put(WOOD, '#a8a4b4', mid, out / 2, 0, span, 0.13, out); put(WOOD, '#8e8a9a', front.door, out + 0.12, 0, 1, 0.07, 0.26);
    const posts = Math.max(1, Math.round(span / 1.7));
    for (let n = 0; n <= posts; n++) {
      const u = a + 0.07 + (span - 0.14) * n / posts;
      put(BEAM, OAK, u, out - 0.07, 0.1, 0.09, lo - 0.1, 0.09);
      if (!k.low) for (const s of [-1, 1]) if (u + s * 0.3 > a && u + s * 0.3 < z) k.tube(BEAM, OAK, p(u, out - 0.07, lo - 0.34), p(u + s * 0.3, out - 0.07, lo - 0.04), 0.03, 0.03);
    }
    k.tube(BEAM, OAK, p(a, out - 0.07, lo - 0.02), p(z, out - 0.07, lo - 0.02), 0.05, 0.05);
    const tin = roof === 'corrugated' || rnd(310) < 0.4, sheets = Math.max(2, Math.round(span / (tin ? 0.9 : 0.42)));
    for (let n = 0; n < sheets; n++) { // its own roof, in strips
      const u = a - 0.1 + (span + 0.2) * n / sheets, v = u + (span + 0.2) / sheets, v1 = rnd(320 + n), skin = tin ? ['corrugated', t.tin[Math.floor(v1 * t.tin.length)]] : [BEAM, SHAKES[Math.floor(v1 * SHAKES.length)]];
      k.quad(...skin, p(u, 0.02, hi), p(v, 0.02, hi), p(v, out + 0.14, lo + 0.02), p(u, out + 0.14, lo + 0.02));
    }
    k.quad(WOOD, '#6e6a74', p(a - 0.1, 0.02, hi - 0.03), p(z + 0.1, 0.02, hi - 0.03), p(z + 0.1, out + 0.14, lo - 0.01), p(a - 0.1, out + 0.14, lo - 0.01));
    if (b.landmark && front.len > 3.6) { // a bench by the door
      const u = front.door > front.len / 2 ? 0.8 : front.len - 0.8;
      put(WOOD, '#8a7c78', u, 0.26, 0.38, 0.9, 0.05, 0.26); for (const s of [-0.36, 0.36]) put(WOOD, '#8a7c78', u + s, 0.26, 0.13, 0.05, 0.25, 0.22);
    }
  }
  // The heights of a false front: its shoulders, the middle that hides the ridge, and the name, which goes where the trim leaves room.
  const rises = (r, front) => { const low = r.rise * 0.42 + 0.26; return front.flip === r.along && low > 0.74 ? [low, r.rise + 0.3, low / 2] : [0.3, Math.max(1.1, front.flip === r.along ? r.rise + 0.3 : 0), 0.72]; };
  function facade(k, r, front) {
    const { t, top, wall, tint, rnd } = r, [low, high, name] = rises(r, front), mid = front.len / 2, half = front.len * 0.31;
    const put = (mat, col, u, y, w, h, d = 0.36) => { const [x, z] = front.at(u, d / 2 - 0.01); k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d); };
    put(wall, tint, mid, top - 0.02, front.len + 0.06, low); put(...t.trim, mid, top + low - 0.02, front.len + 0.2, 0.09, 0.46);
    put(wall, tint, mid, top + low, half * 2, high - low);
    if (rnd(330) < 0.5) put(...t.trim, mid, top + high, half * 2 + 0.16, 0.1, 0.46);
    else { // a low peak on it
      const p = (u, o, y) => { const [x, z] = front.at(mid + u, o); return [x, top + high + y, z]; };
      for (const o of [0, 0.35]) k.tri(wall, tint, p(-half, o, 0), p(half, o, 0), p(0, o, 0.42));
      for (const s of [-1, 1]) k.quad(...t.trim, p(s * (half + 0.12), -0.05, -0.05), p(s * (half + 0.12), 0.42, -0.05), p(0, 0.42, 0.48), p(0, -0.05, 0.48));
    }
    if (r.named) put('paint', '#d8cca8', mid, top + name - 0.3, 2.3, 0.6, 0.38);
  }
  // The name goes up on the false front, and leans with it where the houses are crooked.
  const board = (k, sign, front, r) => hang(k, sign, front, front.len / 2, 0.37, r.top + rises(r, front)[2], 1.75);
  function hang(k, sign, front, mu, o, y, scale) {
    const bend = k.warp || (p => p), at = (u, v) => { const [x, z] = front.at(mu + u, o); return bend([x, y + v, z]); };
    const c = [at(-1.15, -0.3), at(1.15, -0.3), at(1.15, 0.3), at(-1.15, 0.3)], mid = n => (c[0][n] + c[1][n] + c[2][n] + c[3][n]) / 4, [ox, oz] = front.at(0, 1), [qx, qz] = front.at(0, 0);
    const up = [0, 1, 2].map(n => c[2][n] + c[3][n] - c[0][n] - c[1][n]), side = [0, 1, 2].map(n => c[1][n] + c[2][n] - c[0][n] - c[3][n]);
    let out = [side[1] * up[2] - side[2] * up[1], side[2] * up[0] - side[0] * up[2], side[0] * up[1] - side[1] * up[0]];
    const long = Math.hypot(...out) * Math.sign(out[0] * (ox - qx) + out[2] * (oz - qz)); out = out.map(v => v / long);
    sign.hang = mesh => { mesh.scale.multiplyScalar(scale); mesh.up.set(...up); mesh.position.set(...out.map((v, n) => mid(n) + v * 0.05)); mesh.lookAt(...out.map((v, n) => mid(n) + v)); };
  }
  function barrel(k, geo, x, z, s = 0.4) {
    k.shape(WOOD, '#a88c68', geo.barrel, x, s * 0.65, z, s, s * 1.3, s);
    for (const h of [0.25, 1.05]) k.shape('paint', '#4a443c', geo.barrel, x, s * h, z, s * 1.07, s * 0.09, s * 1.07);
  }
  // The walls of a house whose upper floors stand out over the street: joist ends, brackets, and the posts of the frame higher up.
  function jetty(k, geo, town, b, r) {
    const { t, front, wall, tint, jut, FH, top, cx, cz, W, D, rnd } = r, [ox, oz] = front.at(0, 1), [qx, qz] = front.at(0, 0), i = Math.round(ox - qx), j = Math.round(oz - qz), low = FH - 0.14;
    const p = (u, o, y) => { const [x, z] = front.at(u, o); return [x, y, z]; }, put = (mat, col, u, o, y, w, h, d) => { const [x, z] = front.at(u, o); k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d); };
    k.box(wall, tint, cx - i * jut / 2, 0, cz - j * jut / 2, W - Math.abs(i) * jut, low, D - Math.abs(j) * jut); k.box(wall, tint, cx, low, cz, W, top - low, D);
    put(BEAM, OAK, front.len / 2, -0.02, low - 0.05, front.len + 0.08, 0.17, 0.14);
    for (const u of [0.09, front.len - 0.09]) { put(BEAM, OAK, u, -jut, 0, 0.15, low, 0.12); k.tube(BEAM, OAK, p(u, -jut, low - 0.5), p(u, -0.05, low - 0.04), 0.055, 0.055); }
    if (!k.low) for (let u = 0.45; u < front.len - 0.3; u += 0.42) put(BEAM, OAK, u, -jut / 2 + 0.05, low - 0.1, 0.09, 0.1, jut + 0.08);
    if (t.beams) { const bays = Math.max(1, Math.floor((front.len - 0.6) / (t.window[0] + 0.95))); for (let n = 0; n <= bays; n++) put(...t.trim, Math.min(front.len - 0.07, Math.max(0.07, n * front.len / bays)), 0.03, low, 0.13, top - low, 0.1); }
    if (rnd(340) < 0.5 && !k.low) { const u = front.door > front.len / 2 ? 0.42 : front.len - 0.42; const [x, z] = front.at(u, -0.1); barrel(k, geo, x, z, 0.36); }
  }
  // Canvas on two poles beside the door, over the goods.
  function awning(k, geo, r, front) {
    const { rnd } = r, left = front.door > front.len / 2, a = left ? 0.12 : front.door + 0.62, z = left ? front.door - 0.62 : front.len - 0.12, out = 0.86, hi = 1.5, lo = 1.12, n = k.low ? 1 : 4, canvas = ['#d9c9a4', '#cdb98e', '#c8a878'][Math.floor(rnd(350) * 3)];
    if (z - a < 1) return;
    const p = (u, o, y) => { const [x, q] = front.at(u, o); return [x, y, q]; }, sag = (f, v) => lo + (hi - lo) * (1 - v) - 0.05 * Math.sin(f * Math.PI) * v;
    for (let i = 0; i < n; i++) {
      const f = i / n, g = (i + 1) / n, u = a + (z - a) * f, w = a + (z - a) * g;
      for (const d of [0, -0.02]) k.quad('paint', canvas, p(u, 0.02, hi + d), p(w, 0.02, hi + d), p(w, out, sag(g, 1) + d), p(u, out, sag(f, 1) + d));
      k.quad('paint', canvas, p(u, out, sag(f, 1)), p(w, out, sag(g, 1)), p(w, out + 0.01, sag(g, 1) - 0.13 - (i % 2) * 0.03), p(u, out + 0.01, sag(f, 1) - 0.13 - (i % 2) * 0.03));
    }
    for (const u of [a, z]) { k.tube(BEAM, OAK, p(u, 0.02, lo - 0.25), p(u, out, lo), 0.025, 0.025); k.tube(BEAM, OAK, p(u, 0.02, hi), p(u, out, lo), 0.022, 0.022); }
    const [x, q] = front.at((a + z) / 2, 0.24); // crates of goods against the wall
    for (const [o, h, col] of [[-0.36, 0.34, '#b49a78'], [0.08, 0.26, '#9c8468'], [0.44, 0.38, '#a89070']]) if (Math.abs(o) < (z - a) / 2 - 0.15) k.box(WOOD, col, x + (front.flip ? 0 : o), 0.06, q + (front.flip ? o : 0), 0.34, h, 0.34);
  }
  // A beam with a rope and a hook under the peak, and doors to every loft below it.
  function hoist(k, r, front) {
    const { top, rise, L, P, t } = r, e = (r.along ? front.at(0, 1)[0] > r.cx : front.at(0, 1)[1] > r.cz) ? 1 : -1, y = top + rise - 0.42, f = l => P(e * (L + l), 0, 0);
    if (front.flip !== r.along) return;
    k.tube(BEAM, OAK, P(e * (L - 0.2), 0, y), P(e * (L + 0.85), 0, y), 0.07, 0.06); k.tube('paint', '#3a3028', P(e * (L + 0.76), 0, y), P(e * (L + 0.76), 0, top - 0.3), 0.018, 0.018);
    const [hx, , hz] = f(0.76); k.box('paint', '#2c2824', hx, top - 0.42, hz, 0.1, 0.14, 0.1);
    for (let h = r.FH + 0.22; h < top + 0.3; h += r.FH) { const [x, , z] = f(0.05); k.box(WOOD, '#7a6250', x, h, z, r.along ? 0.12 : 0.9, 1.06, r.along ? 0.9 : 0.12); const [q, , w] = f(0.08); k.box(...t.trim, q, h + 1.06, w, r.along ? 0.14 : 1.06, 0.09, r.along ? 1.06 : 0.14); }
  }
  // A white meeting house: the tower over the door, a belfry on it and a tall spire.
  function steeple(k, r, front, e) {
    const { t, P, L, top, rise, wall, tint, roof, roofTint, geo } = r, w = 0.92, l = e * (L - w + 0.3), high = top + rise + 0.55, [cx, , cz] = P(l, 0, 0);
    const block = (mat, col, y, a, h) => k.box(mat, col, cx, y, cz, a, h, a), face = (a, y, o, half, i, j) => P(l + i * (half + o) + j * a, j * (half + o) + i * a, y);
    const lap = new k.Color(tint).multiplyScalar(0.72); // painted boards: the shadow under each one
    if (!k.low) {
      for (const s of r.sides) for (let y = 0.4; y < top - 0.05; y += 0.2) { const [x, z] = s.at(s.len / 2, 0.004); k.box('paint', lap, x, y, z, s.flip ? 0.012 : s.len, 0.022, s.flip ? s.len : 0.012); }
      for (let y = 0.4; y < high - 0.05; y += 0.2) k.box('paint', lap, cx, y, cz, w * 2 + 0.014, 0.022, w * 2 + 0.014);
    }
    block(wall, tint, 0, w * 2, high); block(...t.trim, high, w * 2 + 0.3, 0.13); block(...t.trim, top, w * 2 + 0.12, 0.1);
    for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(...t.trim, cx + i * (w - 0.05), 0.2, cz + j * (w - 0.05), 0.2, high - 0.2, 0.2);
    block(wall, tint, high + 0.13, 1.3, 1.25); block(...t.trim, high + 1.38, 1.56, 0.11);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [half, y, a, h] of [[0.65, high + 0.3, 0.27, 0.9], [w, top + 0.3, 0.26, 0.95]]) { // louvres, and a round-headed window below them
      const q = (u, v, o) => face(u, y + v, o, half, i, j);
      for (const [m, c, d, o] of [[...t.trim, 0.08, 0.012], [half > 0.7 ? 'glass' : 'paint', half > 0.7 ? '#4a6278' : '#4a5048', 0, 0.024]]) {
        k.quad(m, c, q(-a - d, -d, o), q(a + d, -d, o), q(a + d, h * 0.7, o), q(-a - d, h * 0.7, o));
        for (let n = 0; n < 6; n++) { const A = n * Math.PI / 6, B = (n + 1) * Math.PI / 6; k.tri(m, c, q(0, h * 0.7, o), q(Math.cos(A) * (a + d), h * 0.7 + Math.sin(A) * (a + d), o), q(Math.cos(B) * (a + d), h * 0.7 + Math.sin(B) * (a + d), o)); }
      }
    }
    k.shape(roof, roofTint, geo.spire, cx, high + 1.49 + 1.55, cz, 1.5, 3.1, 1.5);
    k.tube('paint', '#3a3630', [cx, high + 4.5, cz], [cx, high + 5.2, cz], 0.03, 0.02); k.box('paint', '#3a3630', cx, high + 4.94, cz, r.along ? 0.05 : 0.36, 0.05, r.along ? 0.36 : 0.05);
    portal(k, front, front.flip === r.along ? 0.32 : 0.14);
  }
  // A wooden church: a porch in front of the door and an open belfry on the ridge.
  function chapel(k, r, front, e) {
    const { t, P, L, top, rise, wall, tint } = r, l = e * (L - 0.8), base = top + rise - 0.5, [cx, , cz] = P(l, 0, 0), q = (a, o, y) => { const [x, z] = front.at(front.door + a, o); return [x, y, z]; };
    const put = (mat, col, a, o, y, w, h, d) => { const [x, z] = front.at(front.door + a, o); k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d); };
    put(wall, tint, 0, 0.17, 0, 1.56, 1.72, 0.36);
    for (const o of [0, 0.35]) k.tri(wall, tint, q(-0.78, o, 1.72), q(0.78, o, 1.72), q(0, o, 2.42));
    for (const s of [-1, 1]) { k.quad(BEAM, SHAKES[1], q(s * 0.94, 0, 1.58), q(s * 0.94, 0.46, 1.58), q(0, 0.46, 2.52), q(0, 0, 2.52)); k.quad(...t.trim, q(s * 0.94, 0.47, 1.46), q(s * 0.94, 0.47, 1.6), q(0, 0.47, 2.54), q(0, 0.47, 2.36)); put(...t.trim, s * 0.74, 0.18, 0, 0.1, 1.72, 0.4); }
    k.box(wall, tint, cx, base, cz, 1.02, 0.92, 1.02); k.box(...t.trim, cx, base + 0.92, cz, 1.16, 0.08, 1.16);
    for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(...t.trim, cx + i * 0.42, base + 1, cz + j * 0.42, 0.12, 0.62, 0.12);
    k.shape('copper', '#b89858', r.geo.cone, cx, base + 1.3, cz, 0.44, 0.44, 0.44);
    k.box(...t.trim, cx, base + 1.62, cz, 1.16, 0.08, 1.16); k.shape(BEAM, SHAKES[1], r.geo.spire, cx, base + 2.26, cz, 1.36, 1.12, 1.36);
    k.box('paint', '#3a3630', cx, base + 2.76, cz, 0.05, 0.56, 0.05); k.box('paint', '#3a3630', cx, base + 3.06, cz, r.along ? 0.05 : 0.34, 0.05, r.along ? 0.34 : 0.05);
    portal(k, front, 0.36);
  }
  // Framing, boards and a hatch on the two gable ends, and braces at the corners of the walls.
  function gables(k, r) {
    const { t, P, L, S, top, rise, rnd, wall, sides } = r, framed = wall === 'plaster' && t.beams, face = L + 0.05, edge = s => top + rise * (1 - Math.abs(s) / S);
    const beam = (a, b, w = 0.065) => k.tube(t.trim[0], t.trim[1], a, b, w, w);
    for (const e of [-1, 1]) {
      const at = (s, y, o = 0) => P(e * (face + o), s, y);
      if (t.gable === 'boards' || t.logs || (!t.gable && !framed && rnd(110) < 0.5)) k.tri(WOOD, '#a4a6c6', at(-S, top), at(S, top), at(0, top + rise - 0.04));
      else if (framed) {
        beam(at(-S, top), at(S, top), 0.08);
        beam(at(0, top + rise * 0.52), at(0, top + rise));
        beam(at(-S * 0.48, top + rise * 0.5), at(S * 0.48, top + rise * 0.5));
        for (const s of [-1, 1]) { beam(at(s * S * 0.45, top), at(s * S * 0.45, edge(S * 0.45))); beam(at(s * S * 0.92, top), at(s * S * 0.46, top + rise * 0.45), 0.05); }
      }
      if (rise > 1.2 && (!t.stacks || (t.attic && e === -r.back))) { // the hatch of the loft, or a window
        const [x, , z] = at(0, 0, 0.02), y = top + 0.16, w = 0.44, box = (mat, col, yy, a, h, d) => k.box(mat, col, x, yy, z, r.along ? d : a, h, r.along ? a : d);
        box(t.attic ? 'glass' : 'paint', t.attic ? '#6f8aa0' : DARK, y, w, 0.5, 0.06); if (t.attic) { box(...t.trim, y, 0.04, 0.5, 0.09); box(...t.trim, y + 0.24, w, 0.04, 0.09); }
        for (const yy of [y - 0.07, y + 0.5]) box(t.trim[0], t.trim[1], yy, w + 0.16, 0.08, 0.1);
      }
    }
    if (framed) for (const s of sides) for (const [u, v] of [[0.1, 0.62], [s.len - 0.1, s.len - 0.62]]) {
      if (s.door !== null && Math.abs(s.door - v) < 0.6) continue;
      const a = s.at(u, 0.05), b = s.at(v, 0.05);
      beam([a[0], top - 0.82, a[1]], [b[0], top - 0.06, b[1]], 0.05);
    }
  }
  // An open shed against one gable end, if the ground there is free.
  function shed(k, geo, town, b, r, forge) {
    const { t, P, L, S, top, rnd } = r, free = e => {
      for (let i = 0; i < (r.along ? b.h : b.w); i++) {
        const [x, y] = r.along ? [e > 0 ? b.x + b.w : b.x - 1, b.y + i] : [b.x + i, e > 0 ? b.y + b.h : b.y - 1];
        if (town.tiles[y]?.[x] !== T.GRASS) return false;
      }
      return true;
    };
    const first = rnd(120) < 0.5 ? 1 : -1, e = [first, -first].find(free);
    if (!e || (!forge && rnd(121) > 0.6)) return;
    const s0 = -S * 0.9, s1 = S * (forge ? 0.9 : 0.35), out = 1, high = top * 0.94, low = top * 0.66, at = (l, s, y) => P(e * (L + l), s, y);
    const cover = t.tin ? ['corrugated', t.tin[Math.floor(rnd(123) * t.tin.length)]] : [WOOD, '#a2a4c2'];
    k.quad(...cover, at(0.02, s0 - 0.12, high), at(0.02, s1 + 0.12, high), at(out + 0.14, s1 + 0.12, low), at(out + 0.14, s0 - 0.12, low));
    k.quad(WOOD, '#74707c', at(0.02, s0 - 0.12, high - 0.07), at(0.02, s1 + 0.12, high - 0.07), at(out + 0.14, s1 + 0.12, low - 0.07), at(out + 0.14, s0 - 0.12, low - 0.07));
    for (const s of [s0, s1]) { k.tube(BEAM, OAK, at(out, s, 0), at(out, s, low), 0.055, 0.05); k.tube(BEAM, OAK, at(0.02, s, high - 0.08), at(out + 0.1, s, low - 0.04), 0.04, 0.04); }
    k.tube(BEAM, OAK, at(out, s0, low - 0.05), at(out, s1, low - 0.05), 0.05, 0.05);
    if (forge) { // a hearth and an anvil
      const [x, , z] = at(0.3, S * 0.3, 0), [ax, , az] = at(0.66, -S * 0.3, 0);
      k.box('rubble', '#b0a8a0', x, 0, z, 0.55, 0.5, 0.55); k.box('fire', '#ffffff', x, 0.5, z, 0.34, 0.07, 0.34);
      k.shape(BEAM, OAK, geo.barrel, ax, 0.17, az, 0.3, 0.34, 0.3); k.box('metal', '#585c60', ax, 0.34, az, 0.34, 0.13, 0.13);
      return;
    }
    for (let row = 0; row < 3; row++) for (let n = 0; n < 5 - row; n++) { // firewood against the wall
      const s = s0 + 0.14 + row * 0.075 + n * 0.15;
      k.tube(WOOD, ['#c8b4a8', '#a8968c', '#dcc8b8'][(n + row) % 3], at(0.06, s, 0.08 + row * 0.13), at(0.62, s, 0.08 + row * 0.13), 0.072, 0.072);
    }
    const [x, , z] = at(0.5, s1 - 0.4, 0);
    k.shape('planks', '#a88c68', geo.barrel, x, 0.28, z, 0.42, 0.56, 0.42);
    for (const h of [0.12, 0.44]) k.shape('paint', '#4a443c', geo.barrel, x, h, z, 0.45, 0.04, 0.45);
  }
  function smoke(k, x, y, z, rnd) {
    for (let n = 0; n < 11; n++) { const s = 0.18 + 0.62 * Math.sin(Math.PI * (n + 1) / 13); k.shape('smoke', '#ffffff', k.puff, x + n * n * 0.018 + rnd(130 + n) * 0.16, y + 0.12 + n * 0.24, z + rnd(150 + n) * 0.18, s, s * 0.85, s); }
  }
  // A pointed door in a stone arch, over the plain one that every house has.
  function portal(k, front, o) {
    for (const [mat, col, w, h, out] of [['stone', '#d8d4c8', 1.24, 1.72, o], [WOOD, '#8e8088', 0.84, 1.42, o + 0.03]]) {
      const q = (a, y) => { const [x, z] = front.at(front.door + a, out); return [x, y, z]; };
      k.quad(mat, col, q(-w / 2, 0), q(w / 2, 0), q(w / 2, h * 0.7), q(-w / 2, h * 0.7));
      k.tri(mat, col, q(-w / 2, h * 0.7), q(w / 2, h * 0.7), q(0, h));
    }
  }
  // Dressed stones up a corner, long and short by turns. (x, z) is the corner, (i, j) points into the wall.
  function corner(k, [mat, col], x, z, i, j, high) {
    const step = k.low ? 0.5 : 0.25;
    for (let y = 0.2, n = 0; y < high - 0.05; y += step, n++) {
      const [w, d] = n % 2 ? [0.26, 0.46] : [0.46, 0.26];
      k.box(mat, col, x + i * (w / 2 - 0.035), y, z + j * (d / 2 - 0.035), w, Math.min(step - 0.03, high - y), d);
    }
  }
  // Where the plaster has come off: a ragged patch of the stones or bricks behind it.
  function peel(k, r) {
    const { sides, rnd, top, tint } = r;
    sides.forEach((s, side) => {
      for (let n = 0; n < (k.low ? 1 : 3); n++) {
        const a = 210 + side * 40 + n * 12; if (rnd(a) < 0.35) continue;
        const rx = 0.35 + rnd(a + 1) * 0.5, ry = 0.2 + rnd(a + 2) * 0.35, u = 0.5 + rnd(a + 3) * (s.len - 1), y = n ? 0.25 + rnd(a + 4) * (top - 0.4) : 0.3, stone = rnd(a + 5) < 0.6 ? FIELDSTONE[0] : ['redbrick', STOCK_BRICK];
        for (const [grow, out, mat, col] of [[1.2, 0.014, 'plaster', new k.Color(tint).multiplyScalar(0.72)], [1, 0.024, ...stone]]) {
          const p = Array.from({ length: 9 }, (_, i) => { // round, with a ragged rim, and kept on the wall
            const t = i / 9 * Math.PI * 2, far = grow * (0.7 + rnd(a + 20 + i) * 0.45), [x, z] = s.at(Math.max(0.1, Math.min(s.len - 0.1, u + Math.cos(t) * rx * far)), out);
            return [x, Math.max(0.2, Math.min(top - 0.05, y + Math.sin(t) * ry * far)), z];
          });
          for (let i = 1; i < 8; i++) k.tri(mat, col, p[0], p[i], p[i + 1]);
        }
      }
    });
  }
  // Dormers with a gable of their own, on the slope above the door.
  function lucarnes(k, r, front) {
    const { t, P, L, S, top, rise, wall, tint, roof, roofTint } = r, [fx, fz] = front.at(front.door, 0), up = front.flip === r.along ? 1 : (r.along ? fz > r.cz : fx > r.cx) ? 1 : -1;
    const at = h => S * (1 - h / rise), s0 = S * 0.84, y0 = rise * 0.16 + (roof === 'boards' ? 0.15 : 0), y1 = y0 + 0.66, y2 = y1 + 0.42, w = 0.44;
    if (y2 > rise - 0.15 || L < 1.7) return;
    for (const l of L > 2.9 ? [-L * 0.42, L * 0.42] : [0]) {
      const q = (a, s, y) => P(l + a, up * s, top + y);
      k.quad(wall, tint, q(-w, s0, y0 - 0.05), q(w, s0, y0 - 0.05), q(w, s0, y1), q(-w, s0, y1)); k.tri(wall, tint, q(-w, s0, y1), q(w, s0, y1), q(0, s0, y2));
      for (const a of [-w, w]) k.tri(wall, tint, q(a, s0, y0 - 0.05), q(a, s0, y1), q(a, at(y1), y1));
      for (const a of [-1, 1]) k.quad(roof, roofTint, q(a * (w + 0.13), s0 + 0.16, y1 - 0.09), q(a * (w + 0.13), at(y1 - 0.09), y1 - 0.09), q(0, at(y2), y2 + 0.05), q(0, s0 + 0.16, y2 + 0.05));
      const bar = (mat, col, a, y, wide, h, o) => { const [x, yy, z] = q(a, s0 + o, y); k.box(mat, col, x, yy, z, r.along ? wide : 0.06, h, r.along ? 0.06 : wide); };
      bar('glass', '#6f8aa0', 0, y0 + 0.08, 0.5, 0.52, 0);
      for (const a of [-0.27, 0, 0.27]) bar(...t.trim, a, y0 + 0.08, a ? 0.08 : 0.04, 0.52, 0.03);
      for (const y of [y0 + 0.02, y0 + 0.58]) bar(...t.trim, 0, y, 0.66, 0.08, 0.04);
      bar(...t.trim, 0, y0 + 0.34, 0.5, 0.04, 0.03);
    }
  }
  // Broad stacks on the gable ends, with clay pots. Returns the top of one, for the smoke.
  function stacks(k, geo, r) {
    const { t, P, L, top, rise, rnd } = r, [mat, col] = t.stacks[Math.floor(rnd(124) * t.stacks.length)], high = top + rise + 0.62, e = rnd(125) < 0.5 ? 1 : -1;
    const box = (m, c, l, y, a, h, b) => { const [x, , z] = P(l, 0, 0); k.box(m, c, x, y, z, r.along ? a : b, h, r.along ? b : a); };
    for (const s of r.back ? [r.back] : L > 2.4 ? [e, -e] : [e]) {
      const l = s * (L - 0.24);
      box(mat, col, l, top, 0.5, rise + 0.62, 0.86); box('stone', '#c8c0b0', l, high, 0.6, 0.09, 0.96);
      for (const o of [-0.2, 0.2]) { const [x, , z] = P(l, o, 0); k.shape('paint', '#b5653f', geo.barrel, x, high + 0.21, z, 0.2, 0.26, 0.2); }
    }
    const [x, , z] = P((r.back || e) * (L - 0.24), 0.2, 0);
    return [x, high + 0.34, z];
  }
  // A square tower in front of the nave, with the door in it and a small steep roof on top.
  function tower(k, r, front, e) {
    const { t, P, L, S, top, rise, wall, tint, roof, roofTint } = r, w = 1.06, l = e * (L - w + 0.32), high = top + rise + 1.35, [cx, , cz] = P(l, 0, 0);
    const box = (mat, col, a, s, y, along, h, across) => { const [x, , z] = P(a, s, 0); k.box(mat, col, x, y, z, r.along ? along : across, h, r.along ? across : along); };
    box(wall, tint, l, 0, 0, w * 2, high, w * 2);
    for (const i of [-1, 1]) for (const j of [-1, 1]) corner(k, t.quoins, cx - i * w, cz - j * w, i, j, high);
    for (const y of [top - 0.5, high - 1.25, high - 0.08]) box(...t.quoins, l, 0, y, w * 2 + 0.14, 0.1, w * 2 + 0.14);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const o of [-0.34, 0.34]) { // two openings on each side of the bells
      const q = (a, y, out) => P(l + i * (w + out) + j * (o + a), j * (w + out) + i * (o + a), high - 1.05 + y);
      for (const [m, c, a, h, out] of [[...t.quoins, 0.27, 0.9, 0.012], ['paint', DARK, 0.19, 0.8, 0.022]]) { k.quad(m, c, q(-a, 0, out), q(a, 0, out), q(a, h * 0.72, out), q(-a, h * 0.72, out)); k.tri(m, c, q(-a, h * 0.72, out), q(a, h * 0.72, out), q(0, h, out)); }
    }
    for (const s of [-1, 1]) k.quad(roof, roofTint, P(l - w - 0.16, s * (w + 0.2), high - 0.12), P(l + w + 0.16, s * (w + 0.2), high - 0.12), P(l + w + 0.16, 0, high + 1.3), P(l - w - 0.16, 0, high + 1.3));
    for (const o of [-w, w]) k.tri(wall, tint, P(l + o, -w, high), P(l + o, w, high), P(l + o, 0, high + 1.24));
    k.box('paint', '#3a3630', cx, high + 1.25, cz, 0.06, 0.8, 0.06); box('paint', '#3a3630', l, 0, high + 1.72, 0.06, 0.06, 0.42);
    const face = e * (L + 0.32), win = (a, y, out) => P(face + e * out, a, y); // a tall window over the door
    for (const [m, c, a, h, out] of [[...t.quoins, 0.36, 1.2, 0.012], ['glass', '#4a6278', 0.26, 1.06, 0.03]]) { k.quad(m, c, win(-a, top - 0.35, out), win(a, top - 0.35, out), win(a, top - 0.35 + h * 0.7, out), win(-a, top - 0.35 + h * 0.7, out)); k.tri(m, c, win(-a, top - 0.35 + h * 0.7, out), win(a, top - 0.35 + h * 0.7, out), win(0, top - 0.35 + h, out)); }
    portal(k, front, front.flip === r.along ? 0.34 : 0.14);
  }
  // A nave under a steep slate roof, buttresses, tall windows, and the bell in a gable of its own over the door.
  function church(k, r, front) {
    const { P, L, S, top, rise, wall, tint, roof, roofTint } = r, e = (r.along ? front.at(0, 1)[0] > r.cx : front.at(0, 1)[1] > r.cz) ? 1 : -1;
    const box = (mat, col, l, s, y, along, h, across) => { const [x, , z] = P(l, s, y); k.box(mat, col, x, y, z, r.along ? along : across, h, r.along ? across : along); };
    const [fx, fz] = front.at(front.door, 0), end = r.along === front.flip; // the door is on a long side where the church took an ordinary lot
    if (!['chapel', 'steeple'].includes(r.t.church)) for (const s of [-1, 1]) for (let l = -L; l <= L + 0.01; l += (2 * L) / 4) { // buttresses
      const [px, , pz] = P(l, s * S, 0);
      if (Math.hypot(px - fx, pz - fz) < 0.8) continue;
      box(wall, tint, l, s * (S + 0.16), 0, 0.34, top * 0.5, 0.36);
      box(wall, tint, l, s * (S + 0.1), top * 0.5, 0.3, top * 0.28, 0.24);
    }
    if (r.t.church === 'steeple') return steeple(k, r, front, end ? e : 1);
    if (r.t.church === 'chapel') return chapel(k, r, front, end ? e : 1);
    if (r.t.church === 'tower') return tower(k, r, front, end ? e : 1);
    const l = e * (L - 0.28), base = top + rise - 0.55, pier = 1.5, arch = (mat, col, s, y, w, h, o) => { // a pointed opening
      const f = e * (L + o), q = (a, yy) => P(f, s + a, yy);
      k.quad(mat, col, q(-w / 2, y), q(w / 2, y), q(w / 2, y + h * 0.7), q(-w / 2, y + h * 0.7));
      k.tri(mat, col, q(-w / 2, y + h * 0.7), q(w / 2, y + h * 0.7), q(0, y + h));
    };
    for (const s of [-1, 1]) box(wall, tint, l, s * 0.4, base, 0.56, pier, 0.24);
    box(wall, tint, l, 0, base, 0.56, 0.62, 0.9); box(wall, tint, l, 0, base + pier, 0.6, 0.2, 1.1);
    const y = base + pier + 0.2;
    for (const s of [-1, 1]) k.quad(roof, roofTint, P(l - 0.4, s * 0.68, y - 0.04), P(l + 0.4, s * 0.68, y - 0.04), P(l + 0.4, 0, y + 0.72), P(l - 0.4, 0, y + 0.72));
    for (const o of [-0.28, 0.28]) k.tri(wall, tint, P(l + o, -0.52, y), P(l + o, 0.52, y), P(l + o, 0, y + 0.6));
    const [bx, , bz] = P(l, 0, 0);
    k.shape('copper', '#b89858', r.geo.cone, bx, base + 1.05, bz, 0.42, 0.44, 0.42);
    k.box('paint', '#3a3630', bx, y + 0.7, bz, 0.05, 0.6, 0.05); box('paint', '#3a3630', l, 0, y + 1.02, 0.05, 0.05, 0.34);
    arch('glass', '#4a6278', 0, top + 0.1, 0.62, 1, 0.07);
    // The door in a stone arch, over the plain one that every house has.
    portal(k, front, 0.14);
  }

  // Villages have low walls under high roofs. Exaggerated buildings bend by the height of their walls, so this adds some, or the chimneys fly off.
  // --- Old New York ---
  const IRON = '#25292b', CLOTHS = ['#ece6d8', '#e4dccb', '#8fa0b0', '#a8584c', '#d8cfba', '#6f7f74'];
  const TRADES = ['Bakery', 'Butcher', 'Grocer', 'Shoes', 'Hats', 'Barber', 'Cigars', 'Oysters', 'Hardware', 'Laundry', 'Watches', 'Coal & Ice', 'Furniture', 'Books', 'Pawnbroker', 'Trunks'];
  const AWNING_CLOTH = [['#d9cdb0', '#a3967c'], ['#d2c7a8', '#5c7460'], ['#d0c3a6', '#7c4036'], ['#bdb094', '#bdb094']];
  // No windows from the usual code: the street front is drawn here, and a wall against a neighbour has none.
  const blank = (town, b, s, front) => s === front || [0.2, 0.5, 0.8].some(f => {
    const [x, z] = s.at(s.len * f, 0.5);
    return town.buildings.some(o => o !== b && x > o.x && x < o.x + o.w && z > o.y && z < o.y + o.h);
  });
  // u runs along the street front, o stands out from it (and into the house below zero).
  function tenement(k, geo, town, b, r, front) {
    const { t, rnd, top, wall, tint, FH, signs } = r, len = front.len, N = Math.round(top / FH), deep = r.sides.find(s => s.flip !== front.flip).len, door = front.door;
    const put = (mat, col, u, o, y, w, h, d) => { const [x, z] = front.at(u, o); k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d); };
    const p = (u, o, y) => { const [x, z] = front.at(u, o); return [x, y, z]; }, pick = (list, n) => list[Math.floor(rnd(n) * list.length)];
    r.sides.filter(s => s.flip !== front.flip).forEach((s, i) => { if (blank(town, b, s, front)) put(wall, tint, i ? len + 0.05 : -0.05, -deep / 2, 0, 0.1, top + 0.34, deep); }); // up against the neighbour
    const [ww, wh] = t.window, bays = Math.max(2, Math.floor((len - 0.3) / 0.98)), step = len / bays, paint = pick(t.paintwork, 400);
    const pane = (u, y, seed) => {
      put('glass', '#64788a', u, 0.01, y, ww, wh, 0.05);
      for (const s of [-1, 1]) put(...t.trim, u + s * (ww / 2 - 0.02), 0.02, y, 0.06, wh, 0.08);
      put(...t.trim, u, 0.025, y + wh * 0.5, ww, 0.045, 0.08);
      if (t.arched) for (let n = 0, e = k.low ? 4 : 8; n < e; n++) { // a round head of glass in a ring of stone
        const [A, B] = [n, n + 1].map(i => i * Math.PI / e), at = (a, rad, o) => p(u + Math.cos(a) * rad, o, y + wh + Math.sin(a) * rad * 0.9), ra = ww / 2;
        k.tri('glass', '#64788a', p(u, 0.035, y + wh), at(A, ra, 0.035), at(B, ra, 0.035));
        k.quad(...t.sills, at(A, ra, 0.06), at(A, ra + 0.11, 0.06), at(B, ra + 0.11, 0.06), at(B, ra, 0.06));
        k.quad(...t.sills, at(A, ra + 0.11, 0.06), at(A, ra + 0.11, 0), at(B, ra + 0.11, 0), at(B, ra + 0.11, 0.06));
      }
      else put(...t.sills, u, 0.03, y + wh, ww + 0.16, 0.14, 0.08);
      put(...t.sills, u, 0.05, y - 0.07, ww + 0.16, 0.08, 0.14);
      if (!k.low && !k.night && rnd(seed) < 0.55) put('paint', '#d6cbb0', u, 0.015, y + wh * (0.55 + rnd(seed + 0.5) * 0.25), ww - 0.08, wh * 0.2, 0.06); // a blind
    };
    for (let f = 1; f < N; f++) {
      for (let i = 0; i < bays; i++) pane(step * (i + 0.5), f * FH + 0.32, 500 + f * 16 + i);
      if (t.belts) put(...t.sills, len / 2, 0.03, f * FH - 0.03, len, 0.1, 0.08);
    }
    if (!town.fort && (b.landmark || rnd(401) < 0.72)) shopfront(k, geo, b, { ...r, put, p, pick, paint }, front);
    else { // somebody lives on the ground floor: a stone foot, and a hood over the door
      put(...t.sills, len / 2, 0.02, 0.1, len, 0.2, 0.08);
      for (let i = 0; i < bays; i++) { const u = step * (i + 0.5); if (Math.abs(u - door) > 0.78) pane(u, 0.42, 480 + i); }
      put(...t.sills, door, 0.14, 1.24, 1.24, 0.12, 0.32); for (const s of [-0.5, 0.5]) put(...t.sills, door + s, 0.1, 1.02, 0.12, 0.22, 0.2);
    }
    cornice(k, { ...r, put, p, pick }, len);
    if (N > 2 && rnd(410) < 0.8) fireEscape(k, { ...r, put, p, pick, N }, step * (1 + Math.floor((bays - 2) / 2)), step * 2 - 0.12);
    rooftop(k, geo, { ...r, put, p, pick, N, deep }, len);
  }
  // Painted wood between iron pillars: windows over a panelled foot, a board with the name, and an awning over the goods.
  function shopfront(k, geo, b, r, front) {
    const { t, rnd, put, p, pick, paint, signs } = r, len = front.len, door = front.door, name = b.landmark ? b.name : pick(TRADES, 402);
    const parts = [[0.16, door - 0.5], [door + 0.5, len - 0.16]].filter(([a, z]) => z - a > 0.34);
    for (const u of [0.09, door - 0.52, door + 0.52, len - 0.09]) if (u > 0.05 && u < len - 0.05) put('paint', paint, u, 0.05, 0, 0.13, 1.26, 0.14);
    for (const [a, z] of parts) {
      const u = (a + z) / 2, w = z - a;
      put('paint', paint, u, 0.04, 0, w, 0.36, 0.1); if (!k.low) put('paint', '#1e1a18', u, 0.05, 0.12, w - 0.2, 0.14, 0.1);
      put('glass', '#7c94a0', u, 0.02, 0.36, w, 0.88, 0.06); put('paint', paint, u, 0.05, 1, w, 0.05, 0.08);
      for (let n = 1, e = Math.round(w / 0.8); n < e; n++) put('paint', paint, a + n * w / e, 0.05, 0.36, 0.05, 0.88, 0.08);
    }
    put('paint', paint, len / 2, 0.07, 1.24, len, 0.31, 0.12); put('paint', paint, len / 2, 0.1, 1.55, len + 0.04, 0.06, 0.22);
    const sign = b.landmark ? signs.at(-1) : { name, at: front.at, door, y: 1.4 };
    if (!b.landmark) signs.push(sign);
    sign.wide = Math.min(len - 0.3, 1.1 + name.length * 0.09); sign.paint = [paint, '#ead9a8'];
    hang(k, sign, front, len / 2, 0.14, 1.4, 1);
    const long = parts.reduce((a, c) => c[1] - c[0] > a[1] - a[0] ? c : a, [0, 0]), [a, z] = long;
    if (rnd(403) < 0.72 && z > a) { // striped canvas that folds out from under the board
      const [light, dark] = pick(AWNING_CLOTH, 404), n = k.low ? 1 : Math.max(4, Math.round((z - a) / 0.2)), hi = 1.24, lo = 0.98, out = 0.82;
      for (let i = 0; i < n; i++) {
        const u = a + (z - a) * i / n, w = a + (z - a) * (i + 1) / n, col = i % 2 ? dark : light;
        k.quad('paint', col, p(u, 0.12, hi), p(w, 0.12, hi), p(w, out, lo), p(u, out, lo));
        k.quad('paint', col, p(u, out, lo), p(w, out, lo), p(w, out + 0.01, lo - 0.12), p(u, out + 0.01, lo - 0.12));
      }
      k.quad('paint', light, p(a, 0.12, hi - 0.02), p(z, 0.12, hi - 0.02), p(z, out, lo - 0.02), p(a, out, lo - 0.02));
      for (const u of [a, z]) { k.tri('paint', light, p(u, 0.12, hi), p(u, 0.12, lo - 0.02), p(u, out, lo)); k.tube('paint', IRON, p(u, 0.12, 0.8), p(u, out, lo - 0.02), 0.014, 0.014); }
    }
    if (k.low || z - a < 0.9) return;
    if (/Saloon|Oysters|Coal/.test(name)) { const [x, , q] = p((a + z) / 2, 0.36, 0); barrel(k, geo, x, q, 0.38); }
    else if (/Delicatessen|Grocer|Bakery|Dry Goods/.test(name)) for (let n = 0; n < Math.min(3, Math.floor((z - a) / 0.42)); n++) { // crates on a slope, full of fruit
      const u = a + 0.24 + n * 0.42, fruit = ['#b8442e', '#d08a34', '#6f8a3c', '#c8a848', '#7a3040'][Math.floor(rnd(405 + n) * 5)];
      for (const [o, y] of [[0.46, 0.2], [0.22, 0.38]]) { put(WOOD, '#a88c6c', u, o, 0, 0.36, y, 0.22); put('paint', fruit, u, o, y, 0.3, 0.05, 0.17); }
    }
  }
  // Pressed iron at the edge of the roof, on brackets.
  function cornice(k, r, len) {
    const { put, p, pick, top, t, rnd } = r, col = pick(t.cornices, 420), n = Math.max(3, Math.round(len / (k.low ? 1.2 : 0.46)));
    put('paint', col, len / 2, 0.05, top - 0.34, len + 0.02, 0.4, 0.12); put('paint', col, len / 2, 0.08, top - 0.4, len + 0.04, 0.07, 0.2);
    for (let i = 0; i <= n; i++) { const big = i === 0 || i === n; put('paint', col, 0.08 + (len - 0.16) * i / n, 0.16, top - (big ? 0.46 : 0.24), big ? 0.17 : 0.09, big ? 0.56 : 0.32, big ? 0.34 : 0.26); }
    put('paint', col, len / 2, 0.2, top + 0.06, len + 0.06, 0.12, 0.44); put('paint', col, len / 2, 0.23, top + 0.18, len + 0.12, 0.09, 0.54); put('paint', col, len / 2, 0, top + 0.2, len, 0.16, 0.14);
    if (rnd(421) < 0.4) { // a gable in the middle
      const a = len / 2 - 0.75, z = len / 2 + 0.75, y = top + 0.27, c = [p(a, 0.3, y), p(z, 0.3, y), p(len / 2, 0.3, y + 0.5)], d = [p(a, 0, y), p(z, 0, y), p(len / 2, 0, y + 0.5)];
      k.tri('paint', col, ...c); k.tri('paint', col, d[1], d[0], d[2]); k.quad('paint', col, c[0], c[2], d[2], d[0]); k.quad('paint', col, c[2], c[1], d[1], d[2]);
    }
  }
  // Iron balconies joined by steep stairs, with a ladder that hangs over the street. u is the middle and w the width.
  function fireEscape(k, r, u, w) {
    const { put, p, rnd, N, FH } = r, out = 0.5, bar = (a, b, s = 0.014) => k.tube('paint', IRON, a, b, s, s);
    for (let f = 1; f < N; f++) {
      const y = f * FH + 0.16, dir = f % 2 ? 1 : -1;
      put('paint', IRON, u, out / 2, y, w, 0.03, out - 0.04);
      for (const h of k.low ? [0.38] : [0.2, 0.38]) { put('paint', IRON, u, out, y + h, w, 0.025, 0.025); for (const s of [-1, 1]) put('paint', IRON, u + s * w / 2, out / 2, y + h, 0.025, 0.025, out); }
      for (const s of [-1, 1]) { put('paint', IRON, u + s * w / 2, out, y, 0.035, 0.4, 0.035); bar(p(u + s * (w / 2 - 0.1), 0.03, y - 0.34), p(u + s * (w / 2 - 0.1), out - 0.04, y)); }
      if (!k.low) for (let n = 1, e = Math.round(w / 0.17); n < e; n++) put('paint', IRON, u - w / 2 + n * w / e, out, y, 0.016, 0.38, 0.016);
      const from = f > 1 ? [u - dir * w * 0.36, y - FH + 0.03] : [u + w * 0.3, y - 0.18], to = f > 1 ? [u + dir * w * 0.3, y] : [u + w * 0.3, y + 0.5];
      for (const o of [0.2, 0.4]) bar(p(from[0], o, from[1]), p(to[0], o, to[1]), 0.02);
      for (let n = 1, e = k.low ? 4 : 8; n < e; n++) put('paint', IRON, from[0] + (to[0] - from[0]) * n / e, 0.3, from[1] + (to[1] - from[1]) * n / e, f > 1 ? 0.08 : 0.02, 0.018, 0.2);
      if (!k.low && rnd(600 + f) < 0.4) for (let n = 0; n < 4; n++) { // washing over the rail
        const v = rnd(610 + f * 8 + n), cw = 0.14 + v * 0.12, a = u - w / 2 + 0.16 + n * (w - 0.3) / 4;
        put('paint', CLOTHS[Math.floor(v * 60) % 6], a + cw / 2, out + 0.03, y + 0.4 - 0.2 - v * 0.14, cw, 0.2 + v * 0.14, 0.02);
      }
    }
  }
  function rooftop(k, geo, r, len) {
    const { put, p, pick, rnd, top, wall, tint, N, deep } = r;
    let flue;
    for (const [u, n] of [[0.36, 430], [len - 0.36, 431]]) if (rnd(n) < 0.65) { // chimneys on the walls between the houses
      const d = deep * (0.25 + rnd(n + 2) * 0.5), h = 0.8 + rnd(n + 4) * 0.35;
      put(wall, tint, u, -d, top, 0.36, h, 0.94); put('paint', '#5a5048', u, -d, top + h, 0.44, 0.07, 1.02);
      for (const o of [-0.28, 0, 0.28]) { const [x, , z] = p(u, o - d, 0); k.shape('paint', '#a8603e', geo.barrel, x, top + h + 0.18, z, 0.17, 0.24, 0.17); flue = [x, top + h + 0.3, z]; }
    }
    const su = len * (0.38 + rnd(434) * 0.24), sd = deep * (0.5 + rnd(435) * 0.2); // the head of the stairs
    put(wall, tint, su, -sd, top, 1, 1.02, 1.1); put('paint', '#4c463e', su, -sd, top + 1.02, 1.14, 0.08, 1.24); put(WOOD, '#5f6a5c', su, -sd + 0.55, top + 0.06, 0.5, 0.84, 0.05);
    if (k.low) return;
    const [x, , z] = p(len * (rnd(441) < 0.5 ? 0.3 : 0.7), -deep * 0.82, 0);
    if (N > 4 && rnd(440) < 0.4) { // a wooden water tank
      for (const i of [-0.34, 0.34]) for (const j of [-0.34, 0.34]) k.box('paint', IRON, x + i, top, z + j, 0.07, 0.8, 0.07);
      k.box(BEAM, OAK, x, top + 0.8, z, 1.06, 0.08, 1.06); k.shape(WOOD, '#8c7460', geo.barrel, x, top + 1.38, z, 1.04, 1, 1.04);
      for (const h of [1.05, 1.38, 1.7]) k.shape('paint', IRON, geo.barrel, x, top + h, z, 1.07, 0.035, 1.07);
      k.shape('asphalt', '#7c766e', geo.cone, x, top + 2.1, z, 1.26, 0.46, 1.26);
    } else if (rnd(445) < 0.5) { // washing between two poles
      const d = deep * 0.84, a = 0.7, e = len - 0.7;
      for (const u of [a, e]) put(BEAM, OAK, u, -d, top, 0.06, 1, 0.06);
      k.tube('paint', '#cfc8b8', p(a, -d, top + 0.96), p(e, -d, top + 0.96), 0.008, 0.008);
      for (let n = 0, u = a + 0.15; u < e - 0.3; n++) { const v = rnd(450 + n), w = 0.18 + v * 0.2; put('paint', CLOTHS[Math.floor(v * 60) % 6], u + w / 2, -d, top + 0.94 - 0.26 - v * 0.25, w, 0.26 + v * 0.25, 0.02); u += w + 0.08; }
    }
    if (rnd(436) < 0.6) { put('paint', '#5c5850', len * 0.5, -deep * 0.24, top, 0.9, 0.24, 0.66); put('glass', '#8ca0a8', len * 0.5, -deep * 0.24, top + 0.24, 0.8, 0.05, 0.56); }
    if (flue && rnd(122) < 0.3) smoke(k, ...flue, rnd);
  }
  function gaslight(k, geo, x, z) {
    const g = (mat, col, y, w, h) => k.shape(mat, col, geo.barrel, x, y + h / 2, z, w, h, w);
    g('paint', IRON, 0, 0.24, 0.16); g('paint', IRON, 0.16, 0.15, 0.3); k.tube('paint', IRON, [x, 0.4, z], [x, 1.72, z], 0.042, 0.03); k.box('paint', IRON, x, 1.5, z, 0.36, 0.03, 0.03);
    k.shape(k.night ? 'lamp' : 'paint', '#f4e4b4', geo.cone, x, 1.86, z, 0.26, -0.3, 0.26); g('paint', IRON, 2, 0.3, 0.03); k.shape('paint', IRON, geo.cone, x, 2.11, z, 0.3, 0.17, 0.3); g('paint', IRON, 2.18, 0.05, 0.08);
  }

  const warp = (town, b, i, top, t) => wonky.warpFor(town, b, i, top + (t.church === 'steeple' ? 7.5 : t.church ? 3.5 : TEMPLATES[town.era].lift || 1.4));

  // Called at the end of house() for the eras that have `period`.
  function dress(k, geo, town, b, r) {
    const front = r.sides.find(s => s.door !== null), { t, rnd } = r, [hw, hd] = r.along ? [r.L, r.S] : [r.S, r.L];
    if (t.tenement && front) return tenement(k, geo, town, b, r, front);
    if (t.quoins) for (const i of [-1, 1]) for (const j of [-1, 1]) corner(k, t.quoins, r.cx - i * hw, r.cz - j * hd, i, j, r.top - 0.16);
    if (t.peel && r.wall === 'plaster') peel(k, r);
    if (t.logs) logs(k, r);
    if (r.roof === 'boards' && !k.low) patchwork(k, r, BEAM, SHAKES, 0.34, 0.26, 0.56, 0.05);
    if (r.roof === 'corrugated') patchwork(k, r, 'corrugated', t.tin, 1.4, 0.7, 1.1, 0.02);
    if (t.church) return church(k, { ...r, geo }, front);
    if (t.roof === 'gable') {
      if (r.roof === 'thatch') thatch(k, r);
      const back = t.rear && front && front.flip === r.along ? ((r.along ? front.at(0, 1)[0] > r.cx : front.at(0, 1)[1] > r.cz) ? -1 : 1) : 0; // the end away from the street
      gables(k, { ...r, back });
      if (t.lucarnes && front) lucarnes(k, r, front);
      if (t.stacks) r.stack = stacks(k, geo, { ...r, back });
      if (t.awning && front) awning(k, geo, r, front);
      if (t.hoist && front) hoist(k, { ...r, FH: t.floor }, front);
      const forge = /Smithy|Blacksmith/.test(b.name);
      if (forge || t.shed) shed(k, geo, town, b, r, forge);
      if (t.veranda && front) veranda(k, geo, town, b, r, front);
      if (t.facade && front) facade(k, { ...r, named: b.landmark }, front);
    }
    if (r.stack && !k.low && rnd(122) < 0.5) smoke(k, ...r.stack, rnd);
    if (/Barn/.test(b.name) && front) for (const s of [-1, 1]) { // cart doors
      const [x, z] = front.at(front.door + s * 0.42, 0.1);
      k.box(WOOD, '#8c8aa4', x, 0, z, front.flip ? 0.1 : 0.8, 1.34, front.flip ? 0.8 : 0.1);
    }
  }

  return { blank, gaslight, boardwalk, jetty, mud, fence, pales, churchWall, grave, well, pump, board, warp, dress };
})();
