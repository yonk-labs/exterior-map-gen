// Buildings a game places with build(): how each kind looks, in 2D and 3D. It knows one building at a time and nothing about the map
// round it, except which neighbours a wall joins.
//
// Every kind is drawn with its front towards +z, on a floor at height 0 that runs from 0, 0 to c.W, c.D. draw() turns and lifts it.
const buildings = (() => {
  const LOOKS = {
    old: { wall: ['brick', '#c99a7e'], wall2: ['ashlar', '#ffffff'], roof: ['slate', '#8f949c'], base: ['stone', '#9b9384'], ground: ['cobble', '#b9ae9a'], beam: ['paint', '#7a5a3e'],
      steel: ['paint', '#7d7468'], tank: ['paint', '#b4714a'], trim: '#4a382b', dark: '#2d2620', glass: '#7f9aa0', light: '#ffb45a', canvas: ['#cbb98d', '#b7a273', '#d8c9a4'], map: '#a9745a' },
    modern: { wall: ['concrete', '#dcd8c6'], wall2: ['corrugated', '#ffffff'], roof: ['paint', '#7e8871'], base: ['concrete', '#8f9086'], ground: ['concrete', '#a7a89d'], beam: ['paint', '#878d84'],
      steel: ['paint', '#a9afa6'], tank: ['paint', '#dcdccf'], trim: '#3f473c', dark: '#262a25', glass: '#6d98a8', light: '#ffd489', canvas: ['#8c8f63', '#7d825a', '#9a986c'], map: '#9aa08c' },
    future: { wall: ['composite', '#e8f0f2'], wall2: ['paint', '#6d7f8d'], roof: ['composite', '#a9bdc6'], base: ['paint', '#4c5963'], ground: ['hex', '#a3b4bc'], beam: ['paint', '#73838f'],
      steel: ['paint', '#a3b1ba'], tank: ['composite', '#dbe6ea'], trim: '#2c3b46', dark: '#18242c', glass: '#5fb8c8', light: '#5bf0e4', canvas: ['#e2ecee', '#cfdde2', '#f0f5f6'], map: '#a9bcc6' },
  };
  // Other colours a variation can have.
  const WALLS = { old: ['#c99a7e', '#e0b48e', '#b98f86', '#d8c7a8', '#c7b19c'], modern: ['#dcd8c6', '#e8d3ab', '#c4d0c0', '#e6e6e2', '#c9b8a4'], future: ['#e8f0f2', '#f4ead8', '#cfe0ea', '#e4dcee', '#d6e8dc'] };
  const STONES = ['#ffffff', '#f3e4c8', '#d3dae6', '#ecd2c4', '#d2dacb'], CASTLE = new Set(['keep', 'tower']);
  const ROOFS = { old: ['#8f949c', '#b5705a', '#9aa68e', '#a68f78'], modern: ['#7e8871', '#8c6656', '#66788a', '#8f8f88', '#a39468'], future: ['#a9bdc6', '#7f9cc0', '#c0b2d0', '#96b8a8'] };
  // How high each kind stands, for its scaffolding and its wreck.
  const HIGH = { barracks: 2.1, tent: 1.5, command: 3.2, motorpool: 2.1, factory: 2.8, refinery: 3, lab: 2.4, power: 2.9, turret: 1, tower: 3.1, keep: 4.6, gate: 1.7 };
  const NAMES = { motorpool: 'motor pool', power: 'power plant', lab: 'science lab', command: 'command post', sandbags: 'sandbags', tower: 'cannon tower', keep: 'castle keep' };

  // Eras drawn in ink have no photographed surfaces, so what they lack becomes flat colour.
  const INKED = {
    c: { brick: 'c_redbrick', stone: 'c_limestone', ashlar: 'c_castle', slate: 'c_shingle', concrete: 'c_pave', asphalt: 'c_asphalt', corrugated: 'c_steel', timber: 'c_oak', planks: 'c_planks', cobble: 'c_cobble', composite: 'c_hull', graphite: 'c_navy', hex: 'c_hexpave', copper: 'c_copper', dirt: 'c_dirt', rubble: 'c_field' },
    t: { brick: 't_redbrick', stone: 't_limestone', ashlar: 't_limestone', slate: 't_shingle', concrete: 't_pave', asphalt: 't_asphalt', corrugated: 't_steel', planks: 't_planks' },
    e: { brick: 'e_redbrick', stone: 'e_limestone', ashlar: 'e_limestone', slate: 'e_shingle', concrete: 'e_pave', asphalt: 'e_asphalt', corrugated: 'e_steel', planks: 'e_planks' },
  };
  const PLAIN = new Set(['paint', 'glass', 'lamp', 'glow', 'fire', 'water', 'smoke']);
  function skin(k, town) {
    const ink = INKED[DRAWN[town.era]];
    if (!ink) return k;
    const as = (m, t) => PLAIN.has(m) ? [m, t] : ink[m] ? [ink[m], '#ffffff'] : ['paint', t];
    return { low: k.low, night: k.night, box: (m, t, ...r) => k.box(...as(m, t), ...r), quad: (m, t, ...r) => k.quad(...as(m, t), ...r), tri: (m, t, ...r) => k.tri(...as(m, t), ...r),
      tube: (m, t, ...r) => k.tube(...as(m, t), ...r), shape: (m, t, ...r) => k.shape(...as(m, t), ...r) };
  }
  const colour = team => team == null ? null : typeof team === 'number' ? PLAYER_COLOURS[team % PLAYER_COLOURS.length] : team;

  // ---- Parts ----
  function shell(c, x0, z0, x1, z1, h, mat = c.L.wall, y = 0) {
    const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    c.box(...mat, X, y, Z, w, h, d);
    if (!y) c.box(...c.L.base, X, 0, Z, w + .1, .2, d + .1);
  }
  // A band all the way round in the team's colour.
  const band = (c, x0, z0, x1, z1, y, h = .16) => c.box('paint', c.team, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 + .07, h, z1 - z0 + .07);
  function flat(c, x0, z0, x1, z1, y, units = 2) {
    const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    c.quad(...c.L.roof, [x0, y + .02, z0], [x0, y + .02, z1], [x1, y + .02, z1], [x1, y + .02, z0]);
    for (const s of [-1, 1]) { c.box('paint', c.L.trim, X, y, Z + s * (d / 2), w + .16, .2, .14); c.box('paint', c.L.trim, X + s * (w / 2), y, Z, .14, .2, d + .16); }
    if (!c.old) for (let i = 0; i < units; i++) { // machines on the roof
      const u = x0 + .8 + (w - 1.6) * c.r(20 + i, i / Math.max(1, units - 1)), v = z0 + .7 + (d - 1.4) * c.r(30 + i, .3);
      c.box(...c.L.steel, u, y, v, .7, .34, .55); c.shape('paint', c.L.dark, c.geo.barrel, u, y + .36, v, .4, .05, .4);
    }
  }
  function gable(c, x0, z0, x1, z1, y, rise, mat = c.L.roof, end = c.L.wall) { // the ridge runs from left to right
    const Z = (z0 + z1) / 2, o = .18, drop = rise * o / ((z1 - z0) / 2);
    for (const [z, s] of [[z0, -1], [z1, 1]]) {
      c.quad(...mat, [x0 - o, y + rise, Z], [x1 + o, y + rise, Z], [x1 + o, y - drop, z + s * o], [x0 - o, y - drop, z + s * o]);
      c.box('paint', c.L.trim, (x0 + x1) / 2, y - drop - .05, z + s * o, x1 - x0 + 2 * o, .08, .07);
    }
    for (const x of [x0, x1]) c.tri(...end, [x, y, z0], [x, y, z1], [x, y + rise, Z]);
    c.box('paint', c.L.trim, (x0 + x1) / 2, y + rise - .03, Z, x1 - x0 + 2 * o, .08, .14);
  }
  function vault(c, x0, z0, x1, z1, y, rise, mat, end) { // half a barrel, lying from left to right
    const n = c.low ? 6 : 10, Z = (z0 + z1) / 2, R = (z1 - z0) / 2, at = (x, i) => [x, y + rise * Math.sin(Math.PI * i / n), Z - R * Math.cos(Math.PI * i / n)];
    for (let i = 0; i < n; i++) {
      c.quad(...mat, at(x0, i), at(x0, i + 1), at(x1, i + 1), at(x1, i));
      for (const x of [x0 + .03, x1 - .03]) c.tri(...end, [x, y, Z], at(x, i), at(x, i + 1));
    }
    if (!c.low) for (let x = x0; x <= x1 + .01; x += (x1 - x0) / Math.round((x1 - x0) / 1.2)) for (let i = 0; i < n; i++) c.tube('paint', c.L.trim, at(x, i), at(x, i + 1), .035, .035);
  }
  // The usual roof of the standard building, or any of them on a variation.
  function cover(c, x0, z0, x1, z1, y, usual, units = 2) {
    const kind = ['flat', 'gable', 'vault'][Math.floor(c.r(12, usual === 'flat' ? 0 : .4) * (c.old ? 2 : 3))], end = c.old ? c.L.wall : c.L.wall2, rise = Math.min(1.1, (z1 - z0) * .3);
    if (kind === 'flat') flat(c, x0, z0, x1, z1, y, units); else if (kind === 'gable') gable(c, x0, z0, x1, z1, y, rise, c.L.roof, end); else vault(c, x0, z0, x1, z1, y, rise, c.L.roof, end);
  }
  // Windows along the walls. keep(u, side) false leaves one out, for a door.
  function windows(c, x0, z0, x1, z1, y, { h = .5, w = .62, every = 1.2, sides = 'nsew', keep = () => true } = {}) {
    const row = (from, to, put) => { const n = Math.max(1, Math.floor((to - from - .3) / every)), gap = (to - from) / n; for (let i = 0; i < n; i++) put(from + gap * (i + .5)); };
    const pane = (u, v, a, b) => { c.box('glass', c.L.glass, u, y, v, a, h, b); if (!c.low) c.box('paint', c.L.trim, u, y - .07, v, a + .12 * (a > b), .07, b + .12 * (b > a)); };
    for (const s of sides) {
      if (s === 'n' || s === 's') row(x0, x1, u => keep(u, s) && pane(u, s === 'n' ? z0 : z1, w, .09));
      else row(z0, z1, v => keep(v, s) && pane(s === 'w' ? x0 : x1, v, .09, w));
    }
  }
  function door(c, u, z = c.D, w = .9, h = 1.15) {
    c.box('paint', c.L.trim, u, 0, z, w + .22, h + .12, .12);
    c.box(...(c.old ? ['planks', '#8a6547'] : ['paint', c.team]), u, .02, z + .03, w, h, .1);
    c.box('paint', '#e8c464', u + w * .33, h * .45, z + .09, .07, .07, .04);
    c.box(c.fut ? 'glow' : 'lamp', c.L.light, u, h + .18, z + .06, .34, .07, .08);
  }
  function roller(c, u, z, w = 1.9, h = 1.5) {
    c.box('paint', c.L.trim, u, 0, z, w + .24, h + .14, .12);
    const n = c.low ? 4 : 9;
    for (let i = 0; i < n; i++) c.box(...(c.old ? ['planks', '#93704f'] : c.L.steel), u, i * h / n, z + .04, w, h / n - .03, .1);
    c.box('paint', c.team, u, h + .14, z + .02, w + .24, .13, .14);
  }
  function flag(c, u, v, y, h = 1.7) {
    c.tube(...c.L.steel, [u, y, v], [u, y + h, v], .035, .025);
    c.box('paint', c.team, u + .46, y + h - .55, v, .9, .5, .03);
    if (!c.low) c.box('paint', '#ffffff', u + .46, y + h - .34, v, .91, .08, .035);
  }
  function mast(c, u, v, y, h = 2) {
    for (const [a, b] of [[-1, -1], [1, -1], [0, 1]]) c.tube(...c.L.steel, [u + a * .22, y, v + b * .22], [u, y + h, v], .03, .02);
    for (const f of [.55, .75, .92]) c.box(...c.L.steel, u, y + h * f, v, .8 * (1.2 - f), .04, .04);
    c.box('glow', c.fut ? c.L.light : '#ff4a34', u, y + h, v, .11, .11, .11);
  }
  function dish(c, u, v, y, r = .7) {
    c.tube(...c.L.steel, [u, y, v], [u, y + r * .8, v], .07, .05);
    const n = c.low ? 7 : 12, at = (i, f, up) => { const a = i * Math.PI * 2 / n, x = Math.cos(a) * r * f, z = Math.sin(a) * r * f; return [u + x, y + r * .8 + up + z * -.55, v + z * .83 + up * .55]; };
    for (let i = 0; i < n; i++) { c.quad('paint', '#eef1ec', at(i, .4, .06), at(i + 1, .4, .06), at(i + 1, 1, .3), at(i, 1, .3)); c.tri('paint', '#d9ded8', [u, y + r * .8, v], at(i, .4, .06), at(i + 1, .4, .06)); }
    c.tube(...c.L.steel, at(0, 0, 0), at(0, 0, .75), .025, .015);
  }
  function smoke(c, u, v, y, size = .5, tint = '#8d8882') {
    for (let i = 0; i < (c.low ? 3 : 5); i++) { const s = size * (1 + i * .5); c.shape('smoke', tint, c.geo.leaves, u + i * i * .07 + (c.r(60 + i) - .5) * .3, y + .3 + i * size * .95, v + (c.r(70 + i) - .5) * .3, s, s * .85, s); }
  }
  function chimney(c, u, v, h, r = .3, y = 0) {
    c.tube(...(c.old ? c.L.wall : c.L.steel), [u, y, v], [u, y + h, v], r, r * .74);
    for (const f of [.62, .95]) c.shape('paint', f < .9 ? c.team : c.L.trim, c.geo.barrel, u, y + h * f, v, r * 1.9, .14, r * 1.9);
    c.shape('paint', c.L.dark, c.geo.barrel, u, y + h + .02, v, r * 1.3, .05, r * 1.3);
    smoke(c, u, v, y + h, r * 1.5);
  }
  function tank(c, u, v, r, h, y = 0, mark = true) {
    c.shape(...c.L.tank, c.geo.barrel, u, y + h / 2, v, r * 2, h, r * 2);
    c.shape(...c.L.tank, c.geo.dome, u, y + h, v, r * 2, r * .7, r * 2);
    if (mark) c.shape('paint', c.team, c.geo.barrel, u, y + h * .78, v, r * 2.03, h * .13, r * 2.03);
    c.shape('paint', c.L.trim, c.geo.barrel, u, y + .06, v, r * 2.1, .12, r * 2.1);
    if (c.low) return;
    c.shape('paint', c.L.trim, c.geo.barrel, u, y + h - .02, v, r * 2.06, .06, r * 2.06);
    for (const s of [-.11, .11]) c.tube('paint', c.L.trim, [u + s, y, v + r + .05], [u + s, y + h + .1, v + r + .05], .02, .02);
    for (let i = 1; i < h / .22; i++) c.box('paint', c.L.trim, u, y + i * .22, v + r + .05, .22, .025, .025);
  }
  function pipe(c, r, ...path) {
    for (let i = 1; i < path.length; i++) {
      c.tube(...c.L.steel, path[i - 1], path[i], r, r);
      if (i < path.length - 1) c.shape(...c.L.steel, c.geo.leaves, ...path[i], r * 2.5, r * 2.5, r * 2.5);
    }
  }
  function crates(c, u, v, n = 3) {
    for (let i = 0; i < n; i++) { const s = .42 + c.r(40 + i, .4) * .2; c.box(...(c.old ? ['planks', '#a07c55'] : c.fut ? c.L.wall2 : ['paint', '#7c8158']), u + (i % 2) * .55, i > 1 ? .5 : 0, v + (i >> 1) * .1, s, s * .9, s); }
  }
  function truck(c, u, v) { // two squares wide enough for one, nose to the front
    const paint = c.fut ? '#dfe8ea' : c.old ? '#7a5638' : '#6d7550';
    for (const s of [-1, 1]) for (const w of c.old ? [-.5, .5] : [-.62, 0, .62]) c.shape('paint', '#232627', c.geo.leaves, u + s * .42, .24, v + w, .16, c.old ? .66 : .48, c.old ? .66 : .48);
    c.box('paint', c.L.dark, u, .24, v, .74, .14, 1.75);
    c.box('paint', paint, u, .36, v - .28, .84, .32, 1.15);
    c.box('paint', c.L.canvas[1], u, .68, v - .28, .8, .42, 1.1);
    if (c.old) return;
    c.box('paint', c.team, u, .36, v + .6, .82, .3, .55); c.box('glass', c.L.glass, u, .66, v + .52, .74, .28, .34); c.box('paint', paint, u, .94, v + .5, .8, .06, .42);
  }

  // ---- Parts of a castle ----
  function battlements(c, x0, z0, x1, z1, y) {
    const row = (a, b, put) => { const n = Math.round((b - a) / .72); for (let i = 0; i <= n; i++) put(a + (b - a) * i / n); }, X = (x0 + x1) / 2, Z = (z0 + z1) / 2;
    for (const z of [z0, z1]) { c.box(...c.L.wall, X, y, z, x1 - x0 + .24, .18, .24); row(x0, x1, x => c.box(...c.L.wall, x, y + .18, z, .36, .34, .24)); }
    for (const x of [x0, x1]) { c.box(...c.L.wall, x, y, Z, .24, .18, z1 - z0); row(z0 + .72, z1 - .72, z => c.box(...c.L.wall, x, y + .18, z, .24, .34, .36)); }
  }
  function drum(c, X, Z, R, h, slits = true) { // a round tower up to its battlements, which leave the front, the back and the sides open for guns
    const ring = (mat, r, y, t) => c.shape(...mat, c.geo.barrel, X, y + t / 2, Z, r * 2, t, r * 2);
    ring(c.L.wall, R, 0, h); ring(c.L.base, R + .1, 0, .4); ring(c.L.wall, R + .12, h - .22, .4); ring(['paint', c.team], R + .03, h - .62, .16);
    if (slits) for (const y of [1.1, 2.5, 3.9]) if (y < h - .9) for (const [dx, dz] of ARMS) c.box(c.fut ? 'glow' : 'paint', c.fut ? c.L.light : c.L.dark, X + dx * R * .97, y, Z + dz * R * .97, dx ? .1 : .11, .55, dz ? .1 : .11); // slits
    for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; c.box(...c.L.wall, X + Math.cos(a) * R, h + .18, Z + Math.sin(a) * R, .34, .32, .34); }
  }
  function spire(c, X, Z, R, y) {
    if (c.fut) { c.shape(...c.L.roof, c.geo.dome, X, y, Z, R * 2.2, R * 1.9, R * 2.2); return c.box('glow', c.L.light, X, y + R * .9, Z, .14, .4, .14); }
    c.shape(...c.L.roof, c.geo.cone, X, y + R, Z, R * 2.7, R * 2, R * 2.7); c.tube(...c.L.steel, [X, y + R * 1.8, Z], [X, y + R * 2 + .6, Z], .03, .02);
    c.box('paint', c.team, X + .24, y + R * 2 + .3, Z, .46, .24, .03);
  }
  function cannon(c, X, y, Z, dx, dz, s = 1) { // its barrel points along dx, dz
    const at = (f, up, side = 0) => [X + (dx * f + dz * side) * s, y + up * s, Z + (dz * f + dx * side) * s], block = (mat, f, up, long, high, wide) => c.box(...mat, ...at(f, up), (dx ? long : wide) * s, high * s, (dz ? long : wide) * s);
    if (c.old) {
      block(c.L.beam, -.15, .08, .95, .2, .32);
      for (const f of c.low ? [.1] : [-.4, .15]) for (const i of [-1, 1]) c.shape(...c.L.beam, c.geo.leaves, ...at(f, .17, i * .22), (dx ? .34 : .1) * s, .34 * s, (dz ? .34 : .1) * s);
      c.tube('metal', '#5b5a58', at(-.55, .36), at(.85, .46), .17 * s, .11 * s); c.tube('metal', '#6a6967', at(.76, .454), at(.9, .464), .145 * s, .145 * s); c.tube('metal', '#5b5a58', at(-.55, .36), at(-.68, .35), .17 * s, .03 * s);
      return c.tube('paint', '#141312', at(.9, .464), at(.915, .465), .145 * s, 0);
    }
    c.shape(...c.L.steel, c.geo.barrel, ...at(0, .15), .5 * s, .3 * s, .5 * s); block(c.fut ? c.L.wall : ['paint', '#5c6444'], 0, .26, .6, .36, .6);
    for (const i of [-.13, .13]) { c.tube(...(c.fut ? c.L.wall2 : ['paint', '#747a72']), at(.2, .46, i), at(1.05, .56, i), .06 * s, .045 * s); if (c.fut) c.box('glow', c.L.light, ...at(1.05, .53, i), .1 * s, .1 * s, .1 * s); else c.tube('paint', c.L.dark, at(.95, .55, i), at(1.1, .567, i), .07 * s, .07 * s); }
  }
  function portal(c, u, z, w, h) { // a round arch with a pair of doors in it
    const n = c.low ? 4 : 8, R = w / 2, at = i => [u - Math.cos(Math.PI * i / n) * R, h + Math.sin(Math.PI * i / n) * R, z + .05], wood = c.fut ? ['paint', c.team] : c.old ? ['planks', '#8a6547'] : c.L.steel;
    c.box(...wood, u, .02, z, w, h, .1); c.box('paint', c.L.dark, u, .02, z + .055, .05, h + R * .8, .02);
    for (let i = 0; i < n; i++) { c.tri(...wood, [u, h, z + .05], at(i), at(i + 1)); c.tube(...c.L.base, at(i), at(i + 1), .1, .1); }
    for (const s of [-1, 1]) { c.box(...c.L.base, u + s * (R + .02), 0, z + .02, .2, h, .2); for (const y of [.35, h - .15]) c.box('metal', '#4d4a47', u + s * R * .5, y, z + .05, R * .8, .08, .03); c.box('lamp', c.L.light, u + s * (R + .3), h, z + .08, .12, .2, .12); }
  }

  // ---- The kinds ----
  const KINDS = {
    barracks(c) {
      const { W, D } = c, u = c.door, z0 = .35, z1 = D - .3, x0 = .3, x1 = W - .3;
      const hut = c.style === 'modern' && c.r(13, 0) < .6;
      if (hut) { // a Quonset hut
        c.box(...c.L.base, W / 2, 0, D / 2, W - .4, .22, D - .4);
        vault(c, x0, z0, x1, z1, .22, 2, c.L.wall2, c.L.wall);
        c.box(...c.L.wall2, u, .1, D - .55, 1.7, 1.5, .9); c.box('paint', c.L.trim, u, 1.6, D - .55, 1.9, .1, 1.1);
        for (const s of [-1, 1]) c.box('glass', c.L.glass, W / 2 + s * (W / 2 - .29), .8, D / 2, .06, .5, .9);
        for (let i = 0; i < 4; i++) { const x = 1 + i * (W - 2) / 3; if (Math.abs(x - u) > 1.2) c.box('glass', c.L.glass, x, .85, D - .52, .7, .42, .5); }
      } else {
        const h = 1.45;
        shell(c, x0, z0, x1, z1, h, c.old ? ['planks', '#c39a6c'] : c.L.wall);
        windows(c, x0, z0, x1, z1, .6, { keep: (a, s) => s !== 's' || Math.abs(a - u) > .9 });
        if (c.style === 'modern') gable(c, x0, z0, x1, z1, h, .8);
        else if (c.old) { gable(c, x0, z0, x1, z1, h, 1.15, c.L.roof, ['planks', '#b38b60']); c.box(...c.L.wall, W * (.15 + .7 * c.r(1, .9)), h, D / 2 - .5, .45, 1.5, .45); }
        else { vault(c, x0, z0, x1, z1, h, .75, c.L.roof, c.L.wall2); c.box('glow', c.L.light, W / 2, h - .06, z1 + .02, W - .7, .05, .05); }
      }
      if (!hut) { band(c, x0, z0, x1, z1, 1.2); door(c, u, D - .3); } else { door(c, u, D - .1); c.box('paint', c.team, u, 1.42, D - .08, 1.72, .16, .06); }
      if (c.r(2, 0) > .5) mast(c, W - .9, D / 2, hut ? 2.1 : 1.9, 1.5);
    },
    tent(c) {
      const { W, D } = c, u = c.door, x0 = .25, x1 = W - .25, cloth = ['paint', c.L.canvas[Math.floor(c.r(3, 0) * 3) % 3]], z0 = .3, z1 = D - .35;
      if (c.fut) { // a dome of panels
        c.shape(...c.L.wall, c.geo.dome, W / 2, .1, D / 2 - .1, W - .5, 3, D - .9); c.shape(...c.L.base, c.geo.barrel, W / 2, .07, D / 2 - .1, W - .3, .14, D - .7);
        c.shape('glow', c.L.light, c.geo.barrel, W / 2, .3, D / 2 - .1, W - .49, .05, D - .89); c.shape('paint', c.team, c.geo.barrel, W / 2, 1.46, D / 2 - .1, .9, .16, 1);
        c.box(...c.L.wall2, u, 0, D - .6, 1.2, 1.3, .8); return door(c, u, D - .2, .8, 1.05);
      }
      const h = .85, top = 1.75, X = W / 2;
      for (const s of [-1, 1]) {
        const e = X + s * (W / 2 - .25);
        c.quad(...cloth, [e, 0, z0], [e, 0, z1], [e, h, z1], [e, h, z0]);
        c.quad(...cloth, [e + s * .12, h - .05, z0 - .12], [e + s * .12, h - .05, z1 + .12], [X, top, z1 + .12], [X, top, z0 - .12]);
        for (const z of [z0, z1]) { c.quad(...cloth, [X, 0, z], [e, 0, z], [e, h, z], [X, h, z]); c.tri(...cloth, [X, h, z], [e, h, z], [X, top, z]); }
        if (!c.low) for (let i = 0; i < 3; i++) { const z = z0 + .2 + i * (z1 - z0 - .4) / 2; c.tube('paint', '#d9cfae', [e, h, z], [X + s * (W / 2 - .03), .03, z], .015, .015); c.box(...c.L.beam, X + s * (W / 2 - .04), 0, z, .07, .16, .07); }
      }
      c.box('paint', c.team, X, top - .05, (z0 + z1) / 2, .3, .09, z1 - z0 + .3);
      c.tri('paint', c.L.dark, [u - .42, 0, z1 + .02], [u + .42, 0, z1 + .02], [u, 1.35, z1 + .02]);
      for (const s of [-1, 1]) c.tri(...cloth, [u + s * .42, 0, z1 + .04], [u + s * .7, 0, z1 + .3], [u, 1.36, z1 + .04]); // the flaps
    },
    command(c) {
      const { W, D } = c, u = c.door, x1 = W - .3, h = 1.6, floors = c.r(14, 0) > .5 ? 3 : 2, top = h * floors;
      if (c.fut) {
        const at = (i, s, y) => { const a = (i + .5) * Math.PI / 4, X = W / 2, Z = D / 2; return [X + Math.cos(a) * s * (W / 2 - .1), y, Z + Math.sin(a) * s * (D / 2 - .1)]; };
        const ring = (mat, a, ya, b, yb) => { for (let i = 0; i < 8; i++) c.quad(...mat, at(i, a, ya), at(i + 1, a, ya), at(i + 1, b, yb), at(i, b, yb)); };
        ring(c.L.base, 1, 0, .98, .25); ring(c.L.wall, .97, .25, .72, 1.9); ring(['glass', c.L.glass], .74, 1.9, .86, 2.5); ring(['glow', c.L.light], .75, 1.84, .75, 1.92); ring(c.L.wall2, .9, 2.5, .8, 2.85); ring(c.L.roof, .8, 2.85, 0, 2.95);
        ring(['paint', c.team], .85, 1.15, .82, 1.35);
        c.box(...c.L.wall2, u, 0, D - .7, 1.5, 1.4, 1.1); door(c, u, D - .14);
        mast(c, W / 2 + .7, D / 2 - .5, 2.9, 1.7); return dish(c, W / 2 - .8, D / 2, 2.9, .62);
      }
      shell(c, .3, .3, x1, D - .3, top, c.old ? c.L.wall2 : c.L.wall);
      for (let y = .6; y < top; y += h) windows(c, .3, .3, x1, D - .3, y, { keep: (a, s) => y > 1 || s !== 's' || Math.abs(a - u) > .95 });
      band(c, .3, .3, x1, D - .3, h - .04); flat(c, .3, .3, x1, D - .3, top, 2); door(c, u, D - .3);
      c.box(...c.L.base, u, 1.38, D - .12, 1.7, .1, .7);
      if (c.old) for (let i = 0; i <= 8; i++) for (const z of [.3, D - .3]) c.box(...c.L.wall2, .4 + i * (W - .8) / 8, top + .15, z, .4, .34, .24); // battlements
      else { dish(c, 1.2, 1.2, top, .7); mast(c, W - 1.1, 1.1, top, 1.9); }
      flag(c, c.r(4, 1) > .5 ? W - .7 : .7, D - .7, top + .1, 1.8);
    },
    motorpool(c) {
      const { W, D } = c, z1 = 2.8, h = 1.95;
      shell(c, .2, .2, W - .2, z1, h, c.old ? c.L.wall : c.L.wall2);
      windows(c, .2, .2, W - .2, z1, 1.1, { sides: 'new', h: .4 });
      cover(c, .2, .2, W - .2, z1, h, c.old ? 'gable' : 'flat');
      band(c, .2, .2, W - .2, z1, h - .3);
      roller(c, 1.55, z1); roller(c, W - 1.55, z1); door(c, c.door, z1, .8);
      // Painted bays, two vehicles, a pump and a store of drums.
      for (let i = 0; i <= 4; i++) c.box('paint', '#e6e2cf', 1 + i * 1.5, .035, 6, .06, .01, 2.1);
      truck(c, 1.75, 6); if (c.r(5, 1) > .3) truck(c, W - 1.75, 6); else crates(c, W - 2.1, 6, 4);
      c.box('paint', c.team, W - .5, 0, 3.6, .4, .95, .34); c.box('paint', '#f2efe2', W - .5, .5, 3.79, .26, .22, .03); c.box('paint', c.L.trim, W - .5, .95, 3.6, .5, .07, .44);
      for (let i = 0; i < 4; i++) c.shape(...(c.old ? ['timber', '#8b6544'] : ['paint', i % 2 ? c.team : '#50635a']), c.geo.barrel, .28 + (i % 2) * .42, .32, 3.3 + (i >> 1) * .42, .4, .62, .4);
    },
    factory(c) {
      const { W, D } = c, h = 1.9, z0 = .3, z1 = D - .4, x0 = .3, x1 = W - .3, n = 2 + Math.floor(c.r(15, .5) * 3), step = (x1 - x0) / n;
      shell(c, x0, z0, x1, z1, h, c.old ? c.L.wall : c.L.wall2);
      windows(c, x0, z0, x1, z1, .95, { h: .55, keep: (a, s) => s !== 's' || a < 1.4 });
      for (let i = 0; i < n; i++) { // a saw-tooth roof with glass towards the light
        const a = x0 + i * step, b = a + step, t = h + 1;
        c.quad(...c.L.roof, [a, h, z0], [a, h, z1], [b, t, z1], [b, t, z0]);
        c.quad('glass', c.L.glass, [b, h, z0], [b, h, z1], [b, t, z1], [b, t, z0]);
        for (const z of [z0, z1]) c.tri(...(c.old ? c.L.wall : c.L.wall2), [a, h, z], [b, h, z], [b, t, z]);
        c.box('paint', c.L.trim, b, t - .05, (z0 + z1) / 2, .1, .1, z1 - z0 + .1);
        if (!c.low) for (let v = z0 + .8; v < z1; v += .9) c.box('paint', c.L.trim, b + .02, h, v, .05, 1, .05);
      }
      band(c, x0, z0, x1, z1, h - .22);
      roller(c, 3, z1, 2.2, 1.45); door(c, c.door, z1, .8);
      for (let i = 0; i < 1 + Math.floor(c.r(6, .4) * 3); i++) chimney(c, 1 + i * 1.3, .85, 4.6 - i * .5, .32);
      if (c.fut) c.box('glow', c.L.light, W / 2, .32, z1 + .03, W - .7, .05, .05);
      crates(c, W - 1, D - .28, 2);
    },
    refinery(c) {
      const { W } = c;
      // Three distillation columns with walkways at the back left, a cracking unit beside the lane, tanks at the front.
      for (const [i, [u, high, r]] of [[.75, 3.6, .42], [1.75, 4.6, .5], [2.55, 2.9, .34]].entries()) {
        const h = high * (.75 + .5 * c.r(16 + i, .5));
        c.shape(...c.L.tank, c.geo.barrel, u, h / 2, 1.2, r * 2, h, r * 2); c.shape(...c.L.tank, c.geo.dome, u, h, 1.2, r * 2, r, r * 2);
        for (let y = 1; y < h; y += 1.15) { c.shape(...c.L.steel, c.geo.barrel, u, y, 1.2, r * 2 + .5, .06, r * 2 + .5); if (!c.low) c.shape('paint', c.L.trim, c.geo.barrel, u, y + .3, 1.2, r * 2 + .5, .03, r * 2 + .5); }
        c.shape('paint', c.team, c.geo.barrel, u, h - .35, 1.2, r * 2.04, .22, r * 2.04);
      }
      c.box(...c.L.base, 1.5, 0, 1.5, 2.9, .16, 2.7);
      shell(c, 4.3, .3, 8.7, 1.5, 1.3, c.old ? c.L.wall : c.L.wall2); flat(c, 4.3, .3, 8.7, 1.5, 1.3, 2); band(c, 4.3, .3, 8.7, 1.5, 1);
      for (let i = 0; i < 4; i++) tank(c, 4.85 + i * 1.1, 2.3, .42, 1.2, 0, i % 2 === 0);
      tank(c, 1.5, 5, 1.05, 1.5);
      const ball = c.r(19, 0) > .5; // gas is kept in balls
      for (const u of [5, 8]) if (!ball) tank(c, u, 5, .82, 1.9); else {
        c.shape(...c.L.tank, c.geo.leaves, u, 1.25, 5, 1.8, 1.8, 1.8); c.shape('paint', c.team, c.geo.barrel, u, 1.25, 5, 1.76, .16, 1.76);
        for (let i = 0; i < 6; i++) c.tube(...c.L.beam, [u + Math.cos(i * 1.047) * .78, 0, 5 + Math.sin(i * 1.047) * .78], [u + Math.cos(i * 1.047) * .74, 1.3, 5 + Math.sin(i * 1.047) * .74], .05, .05);
      }
      // Pipes cross the lanes on racks, above head height.
      for (const [i, y] of [1.75, 2, 2.25].entries()) { pipe(c, .07, [2.6, y, 1 + i * .2], [4.6 + i, y, 1 + i * .2], [4.6 + i, 1.3, 1 + i * .2]); pipe(c, .07, [1.2 + i * .3, y, 1.7], [1.2 + i * .3, y, 4.4], [1.2 + i * .3, 1.4, 4.7]); }
      pipe(c, .09, [5, 1.9, 5], [5, 2.5, 5], [8, 2.5, 5], [8, 1.9, 5]); pipe(c, .09, [6.5, 2.5, 5], [6.5, 2.5, 2.3], [6.5, 1.2, 2.3]);
      for (const v of [.9, 1.5]) { for (const u of [2.95, 4.05]) c.tube(...c.L.beam, [u, 0, v], [u, 2.35, v], .06, .06); c.box(...c.L.beam, 3.5, 2.3, v, 1.2, .08, .1); }
      for (const u of [.9, 2.1]) { for (const v of [2.95, 4.05]) c.tube(...c.L.beam, [u, 0, v], [u, 2.35, v], .06, .06); c.box(...c.L.beam, u, 2.3, 3.5, .1, .08, 1.2); }
      // The flare.
      c.tube(...c.L.steel, [W - .4, 0, .5], [W - .4, 5.4, .5], .1, .07); c.shape('fire', '#ffffff', c.geo.cone, W - .4, 5.75, .5, .34, .8, .34);
      smoke(c, W - .4, .5, 6, .35, '#5f5b57');
      // The control hut by the door.
      shell(c, .2, 6.15, 2.8, 6.85, 1.3); flat(c, .2, 6.15, 2.8, 6.85, 1.3, 0); door(c, c.door, 6.85, .7, 1); c.box('glass', c.L.glass, .6, .6, 6.87, .5, .4, .06); c.box('glass', c.L.glass, 2.35, .6, 6.87, .5, .4, .06);
    },
    lab(c) {
      const { W, D } = c, u = c.door, h = 1.55;
      shell(c, .3, 2.4, W - .3, D - .3, h); windows(c, .3, 2.4, W - .3, D - .3, .5, { h: .7, w: .85, keep: (a, s) => s !== 's' || Math.abs(a - u) > .9 });
      flat(c, .3, 2.4, W - .3, D - .3, h, 1); band(c, .3, 2.4, W - .3, D - .3, h - .24); door(c, u, D - .3);
      // The dome: an observatory, a radome or a glass house.
      const X = 2.1, Z = 2, R = 1.75;
      c.shape(...(c.old ? c.L.wall : c.L.wall2), c.geo.barrel, X, .85, Z, R * 2, 1.7, R * 2); c.shape('paint', c.L.trim, c.geo.barrel, X, 1.72, Z, R * 2.08, .12, R * 2.08);
      c.shape(...(c.old ? ['paint', '#7fae98'] : c.fut ? [c.night ? 'paint' : 'glass', c.L.glass] : ['paint', '#f1f2ec']), c.geo.dome, X, 1.78, Z, R * 2, R * 1.9, R * 2);
      if (c.old) { c.box('paint', c.L.dark, X, 2.4, Z + R * .62, .5, .95, .8); c.tube('paint', '#c9974f', [X, 2.7, Z + .5], [X, 3.7, Z + R + .7], .17, .24); }
      else if (c.fut) for (let i = 0; i < 3; i++) c.shape('glow', i ? c.L.light : '#ff7ad9', c.geo.leaves, X + Math.cos(i * 2.1) * .5, 2.4 + i * .25, Z + Math.sin(i * 2.1) * .5, .5, .5, .5);
      else for (const y of [2.1, 2.7]) c.shape('paint', '#cfd4cc', c.geo.barrel, X, y, Z, (y < 2.5 ? 3.46 : 2.98), .04, (y < 2.5 ? 3.46 : 2.98));
      // Gas bottles, and an annexe with a mast or a dish.
      shell(c, 4.1, .4, W - .3, 2.4, 1.2, c.L.wall2); flat(c, 4.1, .4, W - .3, 2.4, 1.2, 0);
      if (c.old) chimney(c, 4.9, 1.2, 1.7, .24, 1.2); else if (c.r(7, 0) > .5) mast(c, 4.9, 1.4, 1.2, 2.2); else dish(c, 4.9, 1.4, 1.2, .8);
      for (let i = 0; i < 3; i++) tank(c, 4.35 + i * .42, D - 3.85 + 1.2, .17, 1, 1.56, false);
    },
    power(c) {
      const { W, D } = c, h = 1.8;
      shell(c, 3.6, 3.1, W - .3, D - .3, h, c.old ? c.L.wall : c.L.wall2); windows(c, 3.6, 3.1, W - .3, D - .3, .8, { h: .6, sides: 'nes', keep: (a, s) => s !== 's' || Math.abs(a - c.door) > .8 });
      cover(c, 3.6, 3.1, W - .3, D - .3, h, c.old ? 'gable' : 'flat');
      band(c, 3.6, 3.1, W - .3, D - .3, h - .26); door(c, c.door, D - .3, .8);
      if (c.old) { // a boiler house with tall stacks and a coal heap
        shell(c, .3, .3, W - .3, 3.1, 2.4); gable(c, .3, .3, W - .3, 3.1, 2.4, .9); windows(c, .3, .3, W - .3, 3.1, 1.2, { h: .8, sides: 'nw' });
        for (const u of [1.2, 2.9]) chimney(c, u, 3.5, 5.6, .42);
        c.shape('paint', '#2a2725', c.geo.cone, 1.8, .45, D - 1, 2.4, .95, 1.5);
      } else if (c.fut) { // a reactor held between rings
        c.shape(...c.L.base, c.geo.barrel, 2.1, .35, 2.3, 3.7, .7, 3.7); c.shape('glow', c.L.light, c.geo.leaves, 2.1, 2.1, 2.3, 1.9, 1.9, 1.9);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a), z = Math.sin(a), at = (r, y) => [2.1 + x * r, y, 2.3 + z * r]; c.tube(...c.L.wall2, at(1.6, .6), at(1.45, 2.2), .14, .1); c.tube(...c.L.wall2, at(1.45, 2.2), at(.5, 3.4), .1, .06); }
        c.shape(...c.L.wall, c.geo.barrel, 2.1, 3.45, 2.3, 1.3, .22, 1.3); c.shape('paint', c.team, c.geo.barrel, 2.1, .72, 2.3, 3.5, .1, 3.5);
        for (const v of [1, 1.9, 2.7]) tank(c, 5.2, v - .1, .36, 1.6, 0, false);
      } else if (c.r(10, 0) > .5) { // oil fired: a boiler block with a row of stacks
        shell(c, .4, .4, 3.4, 3.6, 2.6, c.L.wall2); flat(c, .4, .4, 3.4, 3.6, 2.6, 1); band(c, .4, .4, 3.4, 3.6, 2.2);
        for (let i = 0; i < 3; i++) chimney(c, 4.2 + i * 1.05, 1.3, 5.2, .3);
        tank(c, 1.3, 4.6, .6, .9, 0, false);
      } else { // a cooling tower
        const n = c.low ? 10 : 18, X = 1.95, Z = 2.2, prof = [[0, 1.65], [.9, 1.42], [1.9, 1.2], [2.9, 1.08], [3.7, 1.12], [4.3, 1.24]], at = (i, [y, r]) => [X + Math.cos(i * Math.PI * 2 / n) * r, y, Z + Math.sin(i * Math.PI * 2 / n) * r];
        for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) c.quad(...c.L.wall, at(i, prof[j - 1]), at(i + 1, prof[j - 1]), at(i + 1, prof[j]), at(i, prof[j]));
        for (let i = 0; i < n; i++) c.quad('paint', c.team, at(i, [3.75, 1.14]), at(i + 1, [3.75, 1.14]), at(i + 1, [4.02, 1.2]), at(i, [4.02, 1.2]));
        c.shape('paint', '#3b3f3a', c.geo.barrel, X, 3.6, Z, 2.1, .05, 2.1); smoke(c, X, Z, 4, 1.1, '#e6e6e2');
        for (const v of [.9, 2]) { c.box(...c.L.steel, 5.2, .1, v, 1.3, .9, .7); for (const s of [-.35, 0, .35]) c.tube('paint', '#7c4c36', [5.2 + s, 1, v], [5.2 + s, 1.45, v], .08, .05); } // transformers
        pipe(c, .13, [2.6, .6, 3.4], [2.6, .6, 4.2], [3.7, .6, 4.2]);
      }
      if (!c.old) for (let i = 0; i < 3; i++) c.box(...c.L.base, .8 + i * .9, 0, D - .9, .6, .5 + c.r(8 + i, .3) * .3, .8);
    },
    turret(c) {
      const X = 1, Z = 1;
      c.shape(...(c.old ? c.L.wall2 : c.L.base), c.geo.barrel, X, .4, Z, 1.9, .8, 1.9); c.shape('paint', c.team, c.geo.barrel, X, .56, Z, 1.94, .16, 1.94);
      if (c.old) { // a cannon on a stone drum
        for (let i = 0; i < 7; i++) { const a = Math.PI * (.75 + i * .25); c.box(...c.L.wall2, X + Math.cos(a) * .82, .8, Z + Math.sin(a) * .82, .34, .3, .34); }
        c.box(...c.L.beam, X, .82, Z - .1, .5, .22, .9); for (const s of [-1, 1]) c.shape(...c.L.beam, c.geo.leaves, X + s * .33, 1, Z + .1, .12, .46, .46);
        return c.tube('metal', '#5b5a58', [X, 1.12, Z - .55], [X, 1.3, Z + 1.05], .2, .13);
      }
      c.shape(...c.L.wall2, c.geo.barrel, X, .95, Z, 1.1, .3, 1.1);
      if (c.fut) {
        c.shape(...c.L.wall, c.geo.dome, X, 1.05, Z, 1.3, 1.1, 1.3); c.tube(...c.L.wall2, [X, 1.4, Z], [X, 1.55, Z + 1.2], .15, .11);
        for (const f of [.55, .8, 1.05]) c.shape('glow', c.L.light, c.geo.leaves, X, 1.42 + f * .11, Z + f, .36, .36, .1);
        return;
      }
      c.box('paint', '#6d7550', X, 1.05, Z - .1, .95, .6, 1); c.box('paint', '#5c6444', X, 1.15, Z + .42, .8, .4, .16); c.box('paint', c.team, X, 1.65, Z - .15, .5, .06, .5);
      const one = c.r(18, 0) > .5, w = one ? 1.7 : 1; // one heavy gun or two light ones
      for (const s of one ? [0] : [-.2, .2]) { c.tube('paint', '#747a72', [X + s, 1.35, Z + .4], [X + s, 1.5, Z + 1.3], .075 * w, .055 * w); c.tube('paint', c.L.dark, [X + s, 1.48, Z + 1.18], [X + s, 1.51, Z + 1.36], .09 * w, .09 * w); }
      c.tube(...c.L.steel, [X - .4, 1.6, Z - .4], [X - .46, 2.4, Z - .5], .02, .01);
    },
    tower(c) {
      const X = 1.5, Z = 1.5, h = 3.1;
      drum(c, X, Z, 1.2, h, false); c.shape(...c.L.roof, c.geo.barrel, X, h + .19, Z, 2.1, .02, 2.1);
      for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) { // a gun below in each of three walls
        c.box('paint', c.L.dark, X + dx * 1.17, 1.72, Z + dz * 1.17, dx ? .1 : .42, .4, dz ? .1 : .42);
        c.tube('metal', '#5b5a58', [X + dx, 1.9, Z + dz], [X + dx * 1.45, 1.93, Z + dz * 1.45], .12, .1); c.tube('paint', '#141312', [X + dx * 1.45, 1.93, Z + dz * 1.45], [X + dx * 1.46, 1.93, Z + dz * 1.46], .1, 0);
      }
      if (c.style === 'modern') cannon(c, X, h + .2, Z - .2, 0, 1, 1.45); // one heavy mount
      else for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) cannon(c, X + dx * .74, h + .2, Z + dz * .74, dx, dz, .72);
      if (c.old && c.r(21, 0) > .5) { // under a roof on posts
        for (const a of [1, 3, 5, 7]) c.tube(...c.L.beam, [X + Math.cos(a * Math.PI / 4) * 1.05, h + .4, Z + Math.sin(a * Math.PI / 4) * 1.05], [X + Math.cos(a * Math.PI / 4) * 1.05, h + 1.45, Z + Math.sin(a * Math.PI / 4) * 1.05], .07, .07);
        spire(c, X, Z, 1.05, h + 1.4);
      } else flag(c, X - .1, Z - .75, h + .2, 1.7);
    },
    keep(c) { // a square great tower with a round one on every corner
      const { W, D } = c, u = c.door, a = .9, h = 4.6, R = .8, roofed = !c.old ? c.fut : c.r(22, 0) < .6;
      shell(c, a, a, W - a, D - a, h);
      windows(c, a, a, W - a, D - a, 3.1, { h: .8, w: .34, every: 1.05, keep: (p, s) => Math.abs(p - W / 2) < 1.8 }); windows(c, a, a, W - a, D - a, 1.5, { h: .6, w: .16, every: 1.05, sides: 'new', keep: p => Math.abs(p - W / 2) < 1.8 });
      c.box(...c.L.base, W / 2, 2.6, D / 2, W - 2 * a + .1, .12, D - 2 * a + .1);
      flat(c, a, a, W - a, D - a, h, 0); battlements(c, a, a, W - a, D - a, h);
      for (const X of [R + .1, W - R - .1]) for (const Z of [R + .1, D - R - .1]) {
        const high = h + .5 + .7 * c.r(23 + (X > 2) + 2 * (Z > 2), Z > 2 ? .2 : .9);
        drum(c, X, Z, R, high); c.shape(...c.L.roof, c.geo.barrel, X, high + .19, Z, 1.4, .02, 1.4);
        if (roofed) spire(c, X, Z, R, high + .4); else cannon(c, X, high + .2, Z, 0, Z > 2 ? 1 : -1, .8);
      }
      // The top of the great tower, guns on the roof, a gatehouse and the owner's banners.
      shell(c, 2.4, 1.9, W - 2.4, 4.1, 1.5, c.L.wall, h); windows(c, 2.4, 1.9, W - 2.4, 4.1, h + .6, { h: .5, w: .3, every: .9 }); flat(c, 2.4, 1.9, W - 2.4, 4.1, h + 1.5, 0); battlements(c, 2.4, 1.9, W - 2.4, 4.1, h + 1.5);
      flag(c, W / 2, 3, h + 1.5, 2);
      for (const s of [-1, 1]) cannon(c, W / 2 + s * .72, h + .04, D - a - .55, 0, 1, .95);
      shell(c, u - 1, D - 1.3, u + 1, D - .25, 2.35); battlements(c, u - .95, D - 1.1, u + .95, D - .35, 2.35); portal(c, u, D - .24, 1.15, 1.05);
      for (const s of [-1, 1]) { c.box('paint', c.team, u + s * 1.45, 1.5, D - a + .06, .5, 1.5, .05); c.box('paint', '#f4efe0', u + s * 1.45, 1.95, D - a + .09, .26, .5, .03); c.box(...c.L.beam, u + s * 1.45, 3, D - a + .08, .62, .07, .07); }
    },
    gate(c) {
      const { W } = c, Z = .5, h = 1.7;
      for (const u of [.5, W - .5]) { c.box(...(c.old ? c.L.wall2 : c.fut ? c.L.wall2 : c.L.wall), u, 0, Z, .95, h, .95); c.box('paint', c.team, u, h - .3, Z, .99, .16, .99); c.box('paint', c.L.trim, u, h, Z, 1.06, .12, 1.06); c.box(c.fut ? 'glow' : 'lamp', c.L.light, u, h + .12, Z, .24, .18, .24); }
      if (c.old) { c.box(...c.L.beam, W / 2, h, Z, W - 1, .3, .5); if (!c.low) for (let i = 0; i < 3; i++) c.box(...c.L.wall2, 1.4 + i * .6, h + .3, Z, .34, .26, .4); }
      const leaf = (hinge, s) => { // shut it lies across the road, open it stands along it
        const [a, b] = c.b.open ? [[hinge, Z], [hinge, Z + 1.05]] : [[hinge, Z], [hinge + s * 1, Z]], X = (a[0] + b[0]) / 2, V = (a[1] + b[1]) / 2, along = !c.b.open, L = 1;
        if (c.fut) { if (!c.b.open) for (let y = .2; y < 1.5; y += .3) c.box('glow', c.L.light, X, y, V, L, .07, .05); return; }
        const slab = (m, t, y, hh, thick, long = L) => c.box(m, t, X, y, V, along ? long : thick, hh, along ? thick : long);
        if (c.old) { slab('planks', '#8a6547', .05, 1.4, .1); for (const y of [.35, 1.1]) slab('metal', '#4d4a47', y, .1, .14); }
        else { for (const y of [.12, .72, 1.32]) slab(...c.L.steel, y, .07, .07); for (let i = 0; i < 6; i++) { const f = (i + .5) / 6; c.box(...c.L.steel, a[0] + (b[0] - a[0]) * f, .12, a[1] + (b[1] - a[1]) * f, .04, 1.24, .04); } }
      };
      leaf(1, 1); leaf(W - 1, -1);
    },
  };

  // ---- Walls, fences and sandbags: a post in the middle of the square and an arm to every neighbour they join ----
  const ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function line(c, town, b) {
    const { x, y, kind } = b, X = x + .5, Z = y + .5, ground = groundHeight(town, X, Z), sink = .7;
    const joined = ARMS.filter(([dx, dy]) => { const n = placedAt(town, x + dx, y + dy); return n && !n.ruined && !WAYS.has(n.kind) && (n.kind === kind || (kind !== 'sandbags' && !(n.kind in LINES)) || (n.kind in LINES && kind !== 'sandbags' && n.kind !== 'sandbags')); });
    const arms = joined.length ? joined : [[1, 0], [-1, 0]], h = 1.55, up = y => ground + y;
    const arm = ([dx, dy], m, t, y, hh, thick, from = 0, to = .5) => { const mid = (from + to) / 2, long = to - from; c.box(m, t, X + dx * mid, up(y), Z + dy * mid, dx ? long : thick, hh, dy ? long : thick); };
    const straight = arms.length === 2 && arms[0][0] === -arms[1][0] && arms[0][1] === -arms[1][1], post = !straight || (x + y) % 3 === 0;
    if (kind === 'wall') {
      const mat = c.old ? c.L.wall2 : c.fut ? c.L.wall2 : c.L.wall;
      if (c.fut) {
        c.box(...mat, X, up(-sink), Z, .34, h + sink + .1, .34); c.box('glow', c.L.light, X, up(h + .1), Z, .2, .08, .2);
        for (const a of arms) { arm(a, ...c.L.base, -sink, sink + .3, .3); arm(a, c.night ? 'paint' : 'glass', c.L.glass, .3, h - .5, .07); arm(a, 'glow', c.L.light, h - .22, .06, .1); arm(a, 'paint', c.team, .3, .08, .32); }
        return;
      }
      if (post) { c.box(...mat, X, up(-sink), Z, .62, h + sink + .16, .62); c.box('paint', c.L.trim, X, up(h + .16), Z, .7, .1, .7); }
      for (const a of arms) {
        arm(a, ...mat, -sink, h + sink, .36); arm(a, ...c.L.base, -sink, sink + .22, .5);
        if (c.old) arm(a, ...mat, h, .3, .4, .14, .4); // battlements
        else if (!c.low) { arm(a, ...c.L.steel, h + .22, .03, .03); arm(a, ...c.L.steel, h + .1, .03, .03, 0, .5); if (post) c.tube(...c.L.steel, [X, up(h), Z], [X, up(h + .45), Z], .03, .03); }
        arm(a, 'paint', c.team, h - .3, .1, .38);
      }
    } else if (kind === 'fence') {
      const m = c.old ? c.L.beam : c.L.steel;
      c.tube(...m, [X, up(-.3), Z], [X, up(1.25), Z], .06, .05); if (post) c.box('paint', c.team, X, up(1.2), Z, .15, .12, .15);
      for (const a of arms) {
        if (c.fut) { for (const y of [.3, .65, 1]) arm(a, 'glow', c.L.light, y, .035, .035); continue; }
        for (const y of c.old ? [.45, .95] : [.12, 1.12]) arm(a, ...m, y, .06, .05);
        for (let i = 0; i < (c.low ? 1 : 3); i++) { const f = .09 + i * .16; c.old ? arm(a, ...m, -.2, 1.35 + (i % 2) * .08, .05, f - .04, f + .04) : c.tube(...m, [X + a[0] * (f - .09), up(.14), Z + a[1] * (f - .09)], [X + a[0] * (f + .16), up(1.14), Z + a[1] * (f + .16)], .012, .012); }
      }
    } else for (const a of arms) { // sandbags
      if (c.fut) { arm(a, ...c.L.wall, -.4, 1, .42, .02, .48); arm(a, 'paint', c.team, .44, .06, .44, .02, .48); continue; }
      for (let j = 0; j < 3; j++) for (const s of [-1, 1]) {
        const f = .13 + (j % 2) * .1 + (s > 0 ? .25 : 0), side = j < 2 ? s * .13 : 0;
        c.shape(...(c.inked ? ['paint', '#d9bd86'] : ['soil', j % 2 ? '#e4c38c' : '#dac694']), c.geo.leaves, X + a[0] * f + a[1] * side, up(.1 + j * .18), Z + a[1] * f + a[0] * side, a[0] ? .5 : .36, .26, a[0] ? .36 : .5);
      }
    }
  }

  // ---- Roads and bridges ----
  const WAYS = new Set(['road', 'bridge']), PAVED = new Set([T.ROAD, T.BRIDGE, T.PLAZA, T.PATH, T.FLOOR]);
  const TRACKS = { old: { top: ['dirt', '#a88c66'], edge: '#7d6547', map: '#a88c66' }, modern: { top: ['asphalt', '#8c8e92'], edge: '#c9c7bd', map: '#74767b' }, future: { top: ['paint', '#3a4753'], edge: '#5bf0e4', map: '#3a4753' } };
  function road(c, town, b) {
    const { x, y } = b, land = town.battlefield || town.wilderness || town.openland, [p, q, r, s] = land ? fieldCorners(town, x, y) : [0, 0, 0, 0], look = TRACKS[b.style];
    const at = (u, v, up = .03) => [x + u, (u > v ? p + (s - p) * u + (r - s) * v : p + (q - p) * v + (r - q) * u) + up, y + v]; // the same two triangles as the ground under it
    const strip = (m, t, u0, v0, u1, v1, up) => c.quad(m, t, at(u0, v0, up), at(u0, v1, up), at(u1, v1, up), at(u1, v0, up));
    const top = b.stage < 1 ? ['dirt', '#94805f'] : look.top;
    c.tri(...top, at(0, 0), at(0, 1), at(1, 1)); c.tri(...top, at(0, 0), at(1, 1), at(1, 0));
    if (b.stage < 1) { for (let i = 0; i < 4; i++) c.box(...c.L.base, ...at(.2 + i * .19, i % 2 ? .3 : .68, 0), .13, .09, .16); return; } // gravel
    const joins = ARMS.map(([dx, dy]) => { const n = placedAt(town, x + dx, y + dy); return PAVED.has(town.tiles[y + dy]?.[x + dx]) || !!(n?.door && n.door[0] === x + dx && n.door[1] === y + dy && n.exit[0] === x && n.exit[1] === y); });
    const [e, w1, so, n] = joins, ew = e && w1, ns = so && n;
    joins.forEach((joined, i) => {
      const [dx, dy] = ARMS[i], w = c.fut ? .05 : .08, side = (o, a, b) => dx ? [o, a, o + w, b] : [a, o, b, o + w]; // a strip along the edge, from a to b
      if (!joined) strip(c.fut ? 'glow' : 'paint', look.edge, ...side(dx + dy > 0 ? 1 - w : 0, 0, 1), .045);
      else if (c.old && !(dx ? ns : ew)) for (const o of [.24, .68]) { const [a, b] = dx + dy > 0 ? [.5, 1] : [0, .5]; strip('paint', '#8b7150', ...(dx ? [a, o, b, o + .08] : [o, a, o + .08, b]), .04); } // ruts
    });
    if (!c.old && (x + y) % 2 && ((ew && !so && !n) || (ns && !e && !w1))) strip(c.fut ? 'glow' : 'paint', c.fut ? look.edge : '#efe8cf', ...(e ? [.15, .47, .85, .53] : [.47, .15, .53, .85]), .045); // the middle of a street one square wide
  }
  // Square by square, as each belongs to a block of its own.
  function bridge(c, town, b, part) {
    const long = b.over.length, across = b.turn % 2, steel = c.L.steel, done = b.stage >= 1, wet = (i, j) => { const t = town.tiles[j]?.[i]; return t === T.WATER || t === T.FORD; };
    for (let n = 0; n < long; n++) {
      const i = b.x + (across ? n : 0), j = b.y + (across ? 0 : n), X = i + .5, Z = j + .5;
      if (!part(i, j)) continue;
      const rail = [-1, 1].map(s => wet(across ? i : i + s, across ? j + s : j)); // none between two bridges side by side
      // along runs from bank to bank, side from rail to rail
      const box = (m, t, along, y, side, l, h, w) => across ? c.box(m, t, X + along, y, Z + side, l, h, w) : c.box(m, t, X + side, y, Z + along, w, h, l);
      for (const s of [-1, 1]) if (n % 2 || long < 3) { if (c.old) box('timber', '#7b6047', 0, -1.4, s * .38, .16, 1.3, .16); else if (s > 0) box('concrete', '#a9aaa2', 0, -1.4, 0, .4, 1.3, .8); }
      if (n >= Math.ceil(b.stage * long)) { for (const s of [-1, 1]) box(...(c.old ? c.L.beam : steel), 0, -.12, s * .36, 1, .12, .1); continue; } // beams, until the deck is on them
      if (c.old) { box('planks', '#c0986a', 0, -.1, 0, 1, .13, 1); for (const s of [-1, 1]) box('timber', '#7b6047', 0, -.24, s * .42, 1, .14, .12); }
      else { box(...(c.fut ? ['composite', '#b9cbd3'] : ['concrete', '#b4b5ae']), 0, -.24, 0, 1, .25, 1); const [l, r] = rail.map(v => v ? .4 : .5); box(...(c.fut ? TRACKS.future : TRACKS.modern).top, 0, .01, (r - l) / 2, 1, .02, l + r); }
      if (!done) continue;
      for (const s of [-1, 1]) {
        if (!rail[s < 0 ? 0 : 1]) continue;
        if (c.old) { box('timber', '#8a6a48', 0, .44, s * .46, 1, .08, .08); for (const o of [-.3, .3]) box('timber', '#8a6a48', o, 0, s * .46, .09, .46, .09); }
        else if (c.fut) { box('glass', c.L.glass, 0, .03, s * .47, 1, .34, .04); box('glow', c.L.light, 0, .37, s * .47, 1, .04, .06); }
        else { box('concrete', '#c4c5bd', 0, .02, s * .45, 1, .12, .1); for (const h of [.28, .46]) box(...steel, 0, h, s * .46, 1, .045, .045); for (const o of [-.33, .33]) box(...steel, o, .1, s * .46, .05, .4, .05); }
        for (const [end, o] of [[0, -.4], [long - 1, .4]]) if (n === end) { box(...(c.old ? ['timber', '#6d5138'] : c.L.base), o, -.24, s * .47, .2, .88, .15); box('paint', c.team, o, .64, s * .47, .24, .1, .17); }
      }
    }
  }

  // ---- While it is being built ----
  function site(c, plan, high, stage) {
    const { W, D } = c, solid = (u, v) => '#DG'.includes(plan[v]?.[u] || ' '), top = high * Math.min(1, stage * 1.4);
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) {
      if (!solid(u, v)) continue;
      c.box(...c.L.base, u + .5, 0, v + .5, 1, .16, 1);
      if (stage <= .05) continue;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { // a column on every other corner of the outline
        const x = u + a, z = v + b, inside = solid(x - 1, z - 1) && solid(x, z - 1) && solid(x - 1, z) && solid(x, z);
        if (!inside && (x + z) % 2 === 0 && (a === 0 || !solid(u + 1, v)) && (b === 0 || !solid(u, v + 1))) c.tube(...c.L.beam, [Math.min(W - .12, Math.max(.12, x)), 0, Math.min(D - .12, Math.max(.12, z))], [Math.min(W - .12, Math.max(.12, x)), top + .3, Math.min(D - .12, Math.max(.12, z))], .08, .08);
      }
      for (const [dx, dz] of ARMS) if (!solid(u + dx, v + dz)) {
        const X = u + .5 + dx * .42, Z = v + .5 + dz * .42, wall = high * Math.max(0, stage - .12) * (.75 + .4 * c.r(u * 7 + v * 13 + dx * 3 + dz));
        c.box(...c.L.beam, X, top + .2, Z, dx ? .1 : 1, .1, dz ? .1 : 1);
        if (wall > .1) c.box(...c.L.wall, X, .16, Z, dx ? .14 : 1, Math.min(wall, top), dz ? .14 : 1);
      }
    }
    if (stage <= .05) { // pegs and string
      for (const [a, b] of [[.1, .1], [W - .1, .1], [W - .1, D - .1], [.1, D - .1]]) c.box('timber', '#b08a5e', a, 0, b, .09, .6, .09);
      for (const z of [.1, D - .1]) c.box('paint', '#f4efe0', W / 2, .5, z, W - .2, .02, .02);
      for (const x of [.1, W - .1]) c.box('paint', '#f4efe0', x, .5, D / 2, .02, .02, D - .2);
    } else if (W > 3) { // scaffolding along the front, and a hoist
      for (let u = .4; u < W; u += 1.3) c.tube(...c.L.beam, [u, 0, D - .06], [u, top + .5, D - .06], .035, .035);
      for (let y = .9; y < top + .2; y += .9) c.box('planks', '#c9a676', W / 2, y, D - .2, W - .6, .06, .4);
      const X = W - .5, H = high + 2.2;
      c.tube('paint', '#e8b02c', [X, 0, .5], [X, H, .5], .09, .07); c.tube('paint', '#e8b02c', [X + .3, H - .1, .5], [X - W * .55, H - .1, .5], .07, .05); c.tube('paint', c.L.dark, [X - W * .4, H - .1, .5], [X - W * .4, top + .7, .5], .015, .015);
      c.box('planks', '#b98f5f', X - W * .4, top + .45, .5, .8, .25, .4); c.box('paint', c.team, X, H, .5, .3, .24, .3);
    }
    for (let i = 0; i < 4; i++) c.box(...(i % 2 ? c.L.wall : ['planks', '#c9a676']), .55 + i * .3, .16 + (i > 2 ? .2 : 0), D * .45, .26, .2, .7); // materials
  }

  // ---- What a blast leaves ----
  function scraps(c, town, b) { // of a wall, a fence, sandbags or a road
    const r = n => { const v = Math.sin(b.x * 12.9898 + b.y * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); }, wall = b.kind === 'wall';
    if (b.kind === 'road') { road({ ...c, fut: false, old: false }, town, { ...b, stage: 0 }); for (let i = 0; i < 7; i++) { const X = b.x + .2 + r(i) * .6, Z = b.y + .2 + r(i + 20) * .6; c.box(...(i % 3 ? TRACKS[b.style].top : ['dirt', '#6a5a4a']), X, groundHeight(town, X, Z), Z, .16 + r(i + 40) * .24, .07 + r(i + 50) * .1, .14 + r(i + 60) * .22); } return; }
    for (let i = 0; i < (wall ? 9 : 6); i++) {
      const X = b.x + .15 + r(i) * .7, Z = b.y + .15 + r(i + 20) * .7, g = groundHeight(town, X, Z), s = .14 + r(i + 40) * .2;
      if (wall) c.box(...(i % 3 ? c.old || c.fut ? c.L.wall2 : c.L.wall : c.L.base), X, g - .1, Z, s, .1 + s * (i < 2 ? 2.4 : .9), s * 1.1);
      else if (b.kind === 'fence') c.tube(...(c.old ? c.L.beam : c.L.steel), [X, g + .05, Z], [X + r(i + 60) * .8 - .4, g + .05 + r(i + 80) * .3, Z + r(i + 90) * .8 - .4], .035, .03);
      else c.shape('paint', i % 2 ? '#bfa36c' : '#a58a57', c.geo.leaves, X, g + .05, Z, s * 1.7, .16, s * 1.4);
    }
  }
  function wreck(c, plan, high) {
    const { W, D, r } = c, solid = (u, v) => '#DG'.includes(plan[v]?.[u] || ' '), burnt = '#3a332c';
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) {
      const n = u * 11 + v * 17, some = i => r(n + i * 5);
      if (solid(u, v)) for (const [dx, dz] of ARMS) if (!solid(u + dx, v + dz)) for (const t of [-1, 0, 1]) { // stumps of wall along the outline
        const i = t + dx * 3 + dz * 7 + 9, up = some(i) < .25 ? .08 : .15 + some(i + 1) * Math.min(high > 4 ? 2.2 : 1.05, high * .4);
        c.box(...c.L.wall, u + .5 + (dx ? dx * .4 : t / 3), 0, v + .5 + (dz ? dz * .4 : t / 3), dx ? .2 : .34, up, dz ? .2 : .34);
        if (some(i + 2) < .2) c.tube('metal', '#5b4336', [u + .5 + (dx ? dx * .4 : t / 3), up, v + .5 + (dz ? dz * .4 : t / 3)], [u + .5 + dx * .2 + some(i + 3) * .4, up + .4, v + .5 + dz * .2], .025, .015);
      }
      for (let i = 0; i < (c.low ? 2 : 5); i++) c.box(...(i % 2 ? c.L.wall : c.L.base), u + .15 + some(20 + i) * .7, 0, v + .15 + some(30 + i) * .7, .12 + some(40 + i) * .28, .06 + some(50 + i) * .2, .12 + some(60 + i) * .25);
    }
    for (let i = 0; i < W * D / 6; i++) { // pieces of roof, one end up, and girders
      const a = r(200 + i) * Math.PI, X = 1 + r(210 + i) * (W - 2), Z = 1 + r(220 + i) * (D - 2), l = .5 + r(230 + i) * .7, s = .35 + r(240 + i) * .4, rise = .15 + r(250 + i) * .5;
      const at = (p, q, y) => [X + Math.cos(a) * p * l - Math.sin(a) * q * s, .1 + (p + 1) * rise * .5 + y, Z + Math.sin(a) * p * l + Math.cos(a) * q * s], edge = [[-1, -1], [1, -.8], [.8, 1], [-1, .7]];
      for (const y of [0, .1]) c.quad(...(y ? c.L.roof : ['paint', burnt]), ...edge.map(([p, q]) => at(p, q, y)));
      edge.forEach(([p, q], m) => { const [e, f] = edge[(m + 1) % 4]; c.quad('paint', burnt, at(p, q, 0), at(e, f, 0), at(e, f, .1), at(p, q, .1)); });
      c.tube(...c.L.beam, [X - .8, .08, Z + .4], [X + r(260 + i) - .2, .3 + r(270 + i) * .9, Z - .5], .06, .05);
    }
    if (['refinery', 'power', 'lab'].includes(c.b.kind)) for (let i = 0; i < 2; i++) { // a burst tank
      const X = W * (.3 + i * .42), Z = D * (.35 + r(280 + i) * .3), R = .7, n = 10;
      for (let j = 0; j < n; j++) { const p = q => [X + Math.cos(q * Math.PI * 2 / n) * R, 0, Z + Math.sin(q * Math.PI * 2 / n) * R], a = p(j), b = p(j + 1), y = .2 + r(290 + j + i * 20) * .9; c.quad(...c.L.tank, a, b, [b[0], y, b[2]], [a[0], y * .8, a[2]]); }
    }
    if (W * D > 8 && r(300) < .6) { smoke(c, W / 2, D / 2, .5, .8, '#6a6662'); c.box('fire', '#ffffff', W / 2, .05, D / 2, .5, .25, .5); }
  }

  // ---- One building on the map ----
  function draw(k, geo, town, b) {
    const plan = BUILDABLE[b.kind], look = LOOKS[b.style], L = b.style === 'old' && CASTLE.has(b.kind) ? { ...look, wall: look.wall2 } : look, W = plan[0].length, D = plan.length, rand = (n, usual) => { if (usual !== undefined && !b.seed) return usual; const v = Math.sin((b.seed + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const [du, dv] = [Math.max(0, plan[D - 1].indexOf('D')), D], row = plan.findIndex(s => s.includes('D'));
    const pen = skin(k, town), c = { ...pen, geo, b, W, D: dv, L: tinted(L, b), r: rand, team: colour(b.team) || L.trim, style: b.style, old: b.style === 'old', fut: b.style === 'future', inked: !!INKED[DRAWN[town.era]],
      door: (row < 0 ? du : plan[row].indexOf('D')) + .5 };
    if (b.kind === 'bridge') return bridge(c, town, b, k.part);
    if (b.kind in LINES) {
      if (b.ruined) return scraps(c, town, b);
      if (b.kind === 'road') return road(c, town, b);
      const g = groundHeight(town, b.x + .5, b.y + .5), f = Math.max(.12, b.stage);
      if (f < 1) k.warp = Object.assign(p => [p[0], p[1] > g ? g + (p[1] - g) * f : p[1], p[2]], { rigid: true }); // it grows out of the ground
      line(c, town, b);
      return k.warp = null;
    }
    const level = town.pads[`${b.x},${b.y}`], { x, y, w, h } = b, base = (level ?? 0) + .04;
    k.warp = Object.assign(([u, up, v]) => { const [i, j] = [[u, v], [D - v, u], [W - u, D - v], [v, W - u]][b.turn]; return [x + i, base + up, y + j]; }, { rigid: true });
    c.quad(...(b.ruined ? ['dirt', '#6a5a4a'] : c.L.ground), [0, 0, 0], [0, 0, D], [W, 0, D], [W, 0, 0]);
    if (b.ruined) wreck({ ...c, r: n => rand(n + b.x * 3 + b.y * 5) }, plan, HIGH[b.kind]); // no two wrecks alike
    else if (b.stage < 1) site(c, plan, HIGH[b.kind], b.stage);
    else if (c.r(9, 0) > .5 && !plan.some(s => s.includes('.')) && b.kind !== 'gate') KINDS[b.kind](mirrored(c)); // a variation can be the other way round
    else KINDS[b.kind](c);
    k.warp = null;
    if (level == null) return;
    // A kerb from the ground round it to the level of the floor.
    const land = (town.battlefield || town.wilderness || town.openland).heights, at = (i, j) => [i, land[j][i], j], to = p => [p[0], base, p[2]];
    const edge = (p, q) => (Math.abs(p[1] - base) > .01 || Math.abs(q[1] - base) > .01) && pen.quad(...L.base, p, q, to(q), to(p));
    for (let i = x; i < x + w; i++) { edge(at(i, y), at(i + 1, y)); edge(at(i, y + h), at(i + 1, y + h)); }
    for (let j = y; j < y + h; j++) { edge(at(x, j), at(x, j + 1)); edge(at(x + w, j), at(x + w, j + 1)); }
  }
  // A variation has its own shade of wall and roof.
  function tinted(L, { seed, style, kind }) {
    if (!seed) return L;
    const f = n => { const v = Math.sin(seed * 91.7 + n * 47.3) * 43758.5453; return .84 + .2 * (v - Math.floor(v)); }, pick = (list, n) => list[Math.floor((f(n) - .84) / .2 * list.length)];
    const shade = ([m, t], n) => [m, '#' + [1, 3, 5].map((i, j) => Math.min(255, Math.round(parseInt(t.slice(i, i + 2), 16) * f(n) * (.96 + .06 * f(n + j + 5)))).toString(16).padStart(2, '0')).join('')];
    return { ...L, wall: shade([L.wall[0], pick(style === 'old' && CASTLE.has(kind) ? STONES : WALLS[style], 11)], 1), wall2: shade(L.wall2, 2), roof: shade([L.roof[0], pick(ROOFS[style], 12)], 3), tank: shade(L.tank, 4) };
  }
  function mirrored(c) {
    const m = p => [c.W - p[0], p[1], p[2]];
    return { ...c, door: c.W - c.door, box: (a, t, x, ...r) => c.box(a, t, c.W - x, ...r), quad: (a, t, ...p) => c.quad(a, t, ...p.map(m)), tri: (a, t, ...p) => c.tri(a, t, ...p.map(m)),
      tube: (a, t, p, q, ...r) => c.tube(a, t, m(p), m(q), ...r), shape: (a, t, g, x, ...r) => c.shape(a, t, g, c.W - x, ...r) };
  }

  // ---- The 2D map ----
  function map(g, town, S) {
    if (!town.placed) return;
    g.save(); g.scale(S, S); g.textAlign = 'center'; g.textBaseline = 'middle';
    const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (const b of town.placed) {
      const { x, y, w, h } = b, L = LOOKS[b.style], team = colour(b.team) || L.trim;
      if (b.kind === 'bridge') {
        const across = b.turn % 2, done = b.stage >= 1;
        rect(done ? { old: '#ae8053', modern: '#b4b5ae', future: '#b9cbd3' }[b.style] : 'rgba(174,128,83,.45)', x, y, w, h);
        for (let n = 0; n < Math.max(w, h) * 3; n++) across ? rect('rgba(0,0,0,.25)', x + n / 3, y, .05, 1) : rect('rgba(0,0,0,.25)', x, y + n / 3, 1, .05);
        for (const o of [0, .88]) across ? rect(L.dark, x, y + o, w, .12) : rect(L.dark, x + o, y, .12, h);
        rect(team, x + w / 2 - .15, y + h / 2 - .15, .3, .3);
        continue;
      }
      if (b.kind === 'road' && !b.ruined) { rect(b.stage < 1 ? '#94805f' : TRACKS[b.style].map, x, y, 1, 1); if (b.style !== 'old' && (x + y) % 2) rect(b.style === 'future' ? '#5bf0e4' : '#efe8cf', x + .42, y + .42, .16, .16); continue; }
      if (b.ruined) { // stumps and rubble on burnt ground
        rect('rgba(50,40,32,.6)', x, y, w, h);
        for (let i = 0; i < w * h * 4; i++) { const v = n => { const s = Math.sin((x + i) * 12.9898 + y * 78.233 + n * 37.7) * 43758.5453; return s - Math.floor(s); }; rect(i % 3 ? L.map : L.dark, x + v(1) * (w - .3), y + v(2) * (h - .25), .3, .22); }
        continue;
      }
      if (b.kind in LINES) {
        if (b.kind === 'fence') { rect('rgba(0,0,0,.12)', x, y, 1, 1); g.strokeStyle = L.trim; g.lineWidth = .1; g.beginPath(); g.moveTo(x + .1, y + .1); g.lineTo(x + .9, y + .9); g.moveTo(x + .9, y + .1); g.lineTo(x + .1, y + .9); g.stroke(); }
        else { rect(L.dark, x, y, 1, 1); rect(b.kind === 'wall' ? L.map : '#d9bd86', x + .1, y + .1, .8, .8); }
        rect(team, x + .38, y + .38, .24, .24);
        continue;
      }
      rect('#b9b7aa', x, y, w, h); // the yard, with the building on it
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!WALKABLE.has(town.tiles[j][i])) {
        rect(b.stage < 1 ? '#8d8672' : L.map, i, j, 1.02, 1.02);
        if (b.stage < 1) { g.strokeStyle = '#e8b02c'; g.lineWidth = .08; g.beginPath(); g.moveTo(i, j + 1); g.lineTo(i + 1, j); g.stroke(); }
        g.fillStyle = L.dark;
        for (const [dx, dy] of ARMS) if (i + dx < x || j + dy < y || i + dx >= x + w || j + dy >= y + h || WALKABLE.has(town.tiles[j + dy][i + dx])) g.fillRect(i + (dx > 0 ? .88 : 0), j + (dy > 0 ? .88 : 0), dx ? .12 : 1, dy ? .12 : 1);
      }
      if (b.door) rect(team, b.door[0] + .2 + (b.exit[0] - b.door[0]) * .3, b.door[1] + .2 + (b.exit[1] - b.door[1]) * .3, .6, .6);
      else rect(team, x + w / 2 - .25, y + h / 2 - .25, .5, .5);
      if (w * h < 9) continue;
      const name = title(b.kind); g.font = 'bold .8px system-ui';
      const wide = g.measureText(name).width + .5;
      rect('#f4ead2', x + w / 2 - wide / 2, y + h / 2 - .55, wide, 1.1); g.fillStyle = '#111'; g.fillText(name, x + w / 2, y + h / 2 + .04);
    }
    g.restore();
  }
  const title = kind => NAMES[kind] || kind;
  // The map without what was placed on it: grass as it was, or the water under a bridge.
  function bare(town) {
    const tiles = town.tiles.map(row => [...row]);
    for (const b of town.placed) for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) tiles[j][i] = b.over ? b.over[(j - b.y) * b.w + i - b.x] : T.GRASS;
    return Object.create(town, { tiles: { value: tiles } });
  }
  return { draw, map, title, bare, high: HIGH };
})();
