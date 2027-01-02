// Buildings a game places with build(): how each kind looks, in 2D and 3D. It knows one building at a time and nothing about the map
// round it, except which neighbours a wall joins.
//
// Every kind is drawn with its front towards +z, on a floor at height 0 that runs from 0, 0 to c.W, c.D. draw() turns and lifts it.
const buildings = (() => {
  const NEW = new Set(['medieval', 'steam', 'victorian', 'salvaged']), isOld = style => style === 'old' || NEW.has(style); // the sets, all with the old carts, planks and cannons
  const LOOKS = {
    old: { wall: ['brick', '#c99a7e'], wall2: ['ashlar', '#ffffff'], roof: ['slate', '#8f949c'], base: ['stone', '#9b9384'], ground: ['cobble', '#b9ae9a'], beam: ['paint', '#7a5a3e'],
      steel: ['paint', '#7d7468'], tank: ['paint', '#b4714a'], trim: '#4a382b', dark: '#2d2620', glass: '#7f9aa0', light: '#ffb45a', canvas: ['#cbb98d', '#b7a273', '#d8c9a4'], map: '#a9745a' },
    modern: { wall: ['concrete', '#dcd8c6'], wall2: ['corrugated', '#ffffff'], roof: ['paint', '#7e8871'], base: ['concrete', '#8f9086'], ground: ['concrete', '#a7a89d'], beam: ['paint', '#878d84'],
      steel: ['paint', '#a9afa6'], tank: ['paint', '#dcdccf'], trim: '#3f473c', dark: '#262a25', glass: '#6d98a8', light: '#ffd489', canvas: ['#8c8f63', '#7d825a', '#9a986c'], map: '#9aa08c' },
    future: { wall: ['composite', '#e8f0f2'], wall2: ['paint', '#6d7f8d'], roof: ['composite', '#a9bdc6'], base: ['paint', '#4c5963'], ground: ['hex', '#a3b4bc'], beam: ['paint', '#73838f'],
      steel: ['paint', '#a3b1ba'], tank: ['composite', '#dbe6ea'], trim: '#2c3b46', dark: '#18242c', glass: '#5fb8c8', light: '#5bf0e4', canvas: ['#e2ecee', '#cfdde2', '#f0f5f6'], map: '#a9bcc6' },
    medieval: { wall: ['plaster', '#e9dfc8'], wall2: ['ashlar', '#efe8d8'], roof: ['tile', '#d3b7a6'], base: ['stone', '#a7a297'], ground: ['cobble', '#b5a78f'], beam: ['timber', '#c6ccc8'], flue: ['brick', '#b98f7c'],
      steel: ['metal', '#8b8782'], tank: ['planks', '#9c7a55'], trim: '#4a3626', dark: '#2a231c', glass: '#8fa6a2', light: '#ffb45a', canvas: ['#d8c9a4', '#c9b88d', '#e3d7b8'], map: '#b9694c' },
    steam: { wall: ['stone', '#c4c0b6'], wall2: ['ashlar', '#a9a296'], roof: ['slate', '#dcb698'], base: ['stone', '#8f8a80'], ground: ['cobble', '#9a8f7e'], beam: ['timber', '#aab2b0'], flue: ['brick', '#b08474'],
      steel: ['paint', '#a8683f'], tank: ['paint', '#a9663c'], trim: '#3c2f26', dark: '#241f1a', glass: '#93a79c', light: '#ffb45a', canvas: ['#b9a67e', '#a8946b', '#c9b88d'], map: '#a4714f' },
    victorian: { wall: ['brick', '#b9806c'], wall2: ['ashlar', '#efe3c8'], roof: ['slate', '#b4bec8'], base: ['stone', '#a39d90'], ground: ['cobble', '#a39f97'], beam: ['paint', '#4b4f4b'], flue: ['brick', '#b07a66'],
      steel: ['metal', '#8b8782'], tank: ['metal', '#9a928a'], trim: '#2f3a35', dark: '#1f211f', glass: '#8aa3a6', light: '#ffc46a', canvas: ['#cfc3a0', '#bdb08c', '#ddd2b2'], map: '#a2503c' },
    salvaged: { wall: ['concrete', '#d8cdb6'], wall2: ['brick', '#b8735a'], roof: ['corrugated', '#b98f78'], base: ['concrete', '#8d897d'], ground: ['concrete', '#9f9a8c'], beam: ['timber', '#eef0e6'], flue: ['brick', '#b8735a'],
      steel: ['metal', '#a08c7c'], tank: ['corrugated', '#a98d7a'], trim: '#5a4632', dark: '#2a2620', glass: '#8b9c98', light: '#ffb45a', canvas: ['#7f8257', '#8f8c63', '#73754f'], map: '#8f8263' },
  };
  // Other colours a variation can have.
  const WALLS = { old: ['#c99a7e', '#e0b48e', '#b98f86', '#d8c7a8', '#c7b19c'], modern: ['#dcd8c6', '#e8d3ab', '#c4d0c0', '#e6e6e2', '#c9b8a4'], future: ['#e8f0f2', '#f4ead8', '#cfe0ea', '#e4dcee', '#d6e8dc'],
    medieval: ['#e9dfc8', '#e2cfa8', '#dcd6c8', '#e6c9ae', '#d5cdb0'], steam: ['#c4c0b6', '#d2c4a8', '#b4b6b4', '#c9b49c'], victorian: ['#b9806c', '#a8705c', '#c49078', '#b88a7c', '#d9c0a0'], salvaged: ['#d8cdb6', '#c9bfae', '#b9c0b0', '#d9bf9c', '#bdb4a8'] };
  const STONES = ['#ffffff', '#f3e4c8', '#d3dae6', '#ecd2c4', '#d2dacb'], CASTLE = new Set(['keep', 'tower']), STONY = new Set(['old', 'medieval', 'steam']);
  const ROOFS = { old: ['#8f949c', '#b5705a', '#9aa68e', '#a68f78'], modern: ['#7e8871', '#8c6656', '#66788a', '#8f8f88', '#a39468'], future: ['#a9bdc6', '#7f9cc0', '#c0b2d0', '#96b8a8'],
    medieval: ['#d3b7a6', '#bfa08e', '#dcc4ae', '#b8a498'], steam: ['#dcb698', '#c4a48c', '#b8b0a4'], victorian: ['#b4bec8', '#a3aab4', '#c0b6b4', '#a8b4ac'], salvaged: ['#b98f78', '#a9a69c', '#c0886c', '#9a9c94'] };
  // How high each kind stands, for its scaffolding and its wreck.
  const HIGH = { barracks: 2.1, tent: 1.5, command: 3.2, motorpool: 2.1, factory: 2.8, refinery: 3, lab: 2.4, power: 2.9, turret: 1, tower: 3.1, keep: 4.6, gate: 1.7,
    warehouse: 2.8, foundry: 2.6, workshop: 2.2, armory: 2.8, house: 2.5, school: 2.5, clinic: 2.3, food: 2.4 };
  const NAMES = { motorpool: 'motor pool', power: 'power plant', lab: 'science lab', command: 'command post', sandbags: 'sandbags', tower: 'cannon tower', keep: 'castle keep', food: 'food store' };
  // What the same building is called in a set, so that one can grow into the next: a blacksmith, an iron mill, a steel mill.
  const CALLED = {
    foundry: { old: 'smithy', medieval: 'blacksmith', steam: 'iron mill', victorian: 'iron foundry', salvaged: 'scrap smithy', modern: 'steel mill', future: 'smelter' },
    factory: { medieval: 'mill', steam: 'steam mill', salvaged: 'patched-up works' },
    workshop: { medieval: 'wheelwright', steam: 'sawmill', salvaged: 'repair shop', modern: 'machine shop' },
    warehouse: { medieval: 'great barn', salvaged: 'tin store' }, motorpool: { medieval: 'wagon yard', steam: 'wagon yard', victorian: 'coach house' }, command: { medieval: 'guard house', steam: 'guard house', victorian: 'headquarters' },
    power: { medieval: 'boiler house', steam: 'boiler house', victorian: 'boiler house' }, refinery: { medieval: 'distillery', steam: 'distillery', victorian: 'gasworks' },
    food: { medieval: 'windmill and bakery', steam: 'water mill and bakery', victorian: 'flour mill', salvaged: 'greenhouse and grain bin', modern: 'silos and greenhouse', future: 'food dome' },
    lab: { medieval: 'alchemist', steam: 'observatory', victorian: 'observatory' }, clinic: { medieval: 'hospital', victorian: 'infirmary', salvaged: 'field hospital' }, tower: { salvaged: 'lookout' },
  };

  // Eras drawn in ink have no photographed surfaces, so what they lack becomes flat colour.
  const INKED = {
    c: { brick: 'c_redbrick', stone: 'c_limestone', ashlar: 'c_castle', slate: 'c_shingle', concrete: 'c_pave', asphalt: 'c_asphalt', corrugated: 'c_steel', timber: 'c_oak', planks: 'c_planks', cobble: 'c_cobble', composite: 'c_hull', graphite: 'c_navy', hex: 'c_hexpave', copper: 'c_copper', dirt: 'c_dirt', rubble: 'c_field', plaster: 'c_plaster', thatch: 'c_thatch', tile: 'c_shingle', boards: 'c_cedar' },
    t: { brick: 't_redbrick', stone: 't_limestone', ashlar: 't_limestone', slate: 't_shingle', concrete: 't_pave', asphalt: 't_asphalt', corrugated: 't_steel', planks: 't_planks', tile: 't_shingle', boards: 't_planks' },
    e: { brick: 'e_redbrick', stone: 'e_limestone', ashlar: 'e_limestone', slate: 'e_shingle', concrete: 'e_pave', asphalt: 'e_asphalt', corrugated: 'e_steel', planks: 'e_planks', tile: 'e_shingle', boards: 'e_planks' },
  };
  const PLAIN = new Set(['paint', 'glass', 'lamp', 'glow', 'fire', 'water', 'smoke']);
  function skin(k, town, style, home) {
    let ink = INKED[DRAWN[town.era]];
    if (ink?.slate === 'c_shingle' && NEW.has(style)) ink = { ...ink, slate: 'c_slate' }; // tiles and slates side by side
    if (!ink) return k;
    const own = home && typeof SWAPS !== 'undefined' && SWAPS[town.era] || {}; // what the mesh builder exchanges by itself
    const as = (m, t) => PLAIN.has(m) || /^c_/.test(m) || own[m] ? [m, t] : ink[m] ? [ink[m], '#ffffff'] : ['paint', t.isColor && Math.max(t.r, t.g, t.b) > 1.2 ? '#8a8276' : t]; // a tint over 1 is for a dark photo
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
    if (c.b.team == null) return; // it is the flag of a player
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
    c.tube(...(c.old ? c.L.flue || c.L.wall : c.L.steel), [u, y, v], [u, y + h, v], r, r * .74);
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
    if (c.steam) { c.shape(...DOME, c.geo.dome, X, y, Z, R * 2.3, R * 2.1, R * 2.3); return c.tube(...c.L.steel, [X, y + R, Z], [X, y + R * 1.6 + .5, Z], .05, .02); }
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

  // ---- Sets ----
  // Medieval, steam (medieval with boilers and copper), Victorian and salvaged (a modern shell patched with timber and tin) have walls, windows and
  // roofs of their own. The parts below ask the style once, so a kind says only what stands where. c.mid: built like a medieval house.
  const BOARD = ['boards', '#d8b694'], WOOD = ['planks', '#a5875f'], RUST = ['corrugated', '#b9826a'], IRON = ['metal', '#8b8782'], LIME = ['plaster', '#e9dfc8'], COPPER = ['paint', '#b06d42'], DOME = ['paint', '#7aa893'], RED = ['brick', '#b9806c'];
  // The same drawing with across and along swapped: a gable that looks to the front, a lean-to at the side.
  function across(c) {
    const f = p => [p[2], p[1], p[0]];
    return { ...c, box: (a, t, x, y, z, w, h, d) => c.box(a, t, z, y, x, d, h, w), quad: (a, t, ...p) => c.quad(a, t, ...p.map(f)), tri: (a, t, ...p) => c.tri(a, t, ...p.map(f)),
      tube: (a, t, p, q, ...r) => c.tube(a, t, f(p), f(q), ...r), shape: (a, t, g, x, y, z, w, h, d) => c.shape(a, t, g, z, y, x, d, h, w) };
  }
  // put(k, from, to, at, side) for each wall: k draws with the wall along its x, at is where it stands, side which way it looks.
  const faces = (c, x0, z0, x1, z1, sides, put) => { for (const s of sides) s === 'n' || s === 's' ? put(c, x0, x1, s === 'n' ? z0 : z1, s === 'n' ? -1 : 1, s) : put(across(c), z0, z1, s === 'w' ? x0 : x1, s === 'w' ? -1 : 1, s); };
  function timbers(c, x0, z0, x1, z1, y0, y1) {
    faces(c, x0, z0, x1, z1, 'nsew', (k, a, b, at, s) => {
      const n = Math.max(1, Math.round((b - a) / (c.low ? 1.8 : .95))), step = (b - a) / n;
      for (let i = 0; i <= n; i++) k.box(...c.L.beam, a + i * step, y0, at, .11, y1 - y0, .09);
      for (const y of [y0, y1 - .1]) k.box(...c.L.beam, (a + b) / 2, y, at, b - a + .12, .11, .1);
      if (!c.low && n > 1) for (const [i, up] of [[0, 1], [n - 1, 0]]) k.tube(...c.L.beam, [a + (i + .05) * step, up ? y0 + .1 : y1 - .1, at + s * .02], [a + (i + .95) * step, up ? y1 - .1 : y0 + .1, at + s * .02], .045, .045);
    });
  }
  // The walls of a house up to h. g: how high a floor is.
  function walls(c, x0, z0, x1, z1, h, g = 1.45) {
    const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, L = c.L, ring = (mat, y, t, o) => c.box(...mat, X, y, Z, x1 - x0 + o, t, z1 - z0 + o);
    const corners = (mat, y, t, s) => { for (const [x, i] of [[x0, 1], [x1, -1]]) for (const [z, j] of [[z0, 1], [z1, -1]]) c.box(...mat, x + i * (s / 2 - .05), y, z + j * (s / 2 - .05), s, t, s); };
    if (c.mid) {
      const low = Math.min(h, g);
      ring(L.wall, 0, low, 0); ring(L.wall2, 0, .32, .1); corners(L.wall2, 0, low - .12, .36);
      if (h > g + .1) { ring(c.steam ? BOARD : LIME, g, h - g, .2); timbers(c, x0 - .1, z0 - .1, x1 + .1, z1 + .1, g, h); }
    } else if (c.vic) {
      ring(L.wall, 0, h, 0); ring(L.wall2, 0, .34, .1); corners(L.wall2, 0, h, .3); ring(L.wall2, h - .15, .15, .16);
      for (let y = g; y < h - .5; y += g) ring(L.wall2, y - .06, .12, .07);
    } else if (c.junk) {
      ring(L.wall, 0, h, 0); ring(L.base, 0, .22, .1);
      faces(c, x0, z0, x1, z1, 'nsew', (k, a, b, at, s, side) => { // patches of plank and brick
        for (let i = 0; i < (c.low ? 1 : 2); i++) { const n = 420 + i * 7 + 'nsew'.indexOf(side) * 3, w = .5 + c.r(n, .5) * .7, t = .35 + c.r(n + 1, .4) * .4; k.box(...[WOOD, L.wall2][i], a + w / 2 + .1 + (b - a - w - .2) * c.r(n + 2, [.9, .2][i]), .2 + (h - t - .3) * c.r(n + 3, [.7, .1][i]), at, w, t, .07); }
      });
    } else if (c.fut) { ring(L.wall, 0, h, 0); ring(L.base, 0, .2, .1); ring(['glow', L.light], .3, .05, .04); ring(L.wall2, h - .16, .16, .08); }
    else { ring(L.wall, 0, h, 0); ring(L.base, 0, .2, .1); ring(['corrugated', c.sheet], h * .62, h * .38, .06); corners(['paint', L.trim], h * .62, h * .38, .1); }
  }
  const fan = (k, mat, u, y, at, r, n = 5) => { for (let i = 0; i < n; i++) { const p = j => [u - Math.cos(Math.PI * j / n) * r, y + Math.sin(Math.PI * j / n) * r, at]; k.tri(...mat, [u, y, at], p(i), p(i + 1)); } };
  const arch = (k, mat, u, y, at, r, thick, n = 5) => { const p = j => [u - Math.cos(Math.PI * j / n) * r, y + Math.sin(Math.PI * j / n) * r, at]; for (let i = 0; i < n; i++) k.tube(...mat, p(i), p(i + 1), thick, thick); };
  // Windows as the style has them: shutters, stone arches, boards nailed over, or a long pane. keep(u, side) false leaves one out.
  function lights(c, x0, z0, x1, z1, y, { h = .6, w = .44, every = 1.2, sides = 'nsew', keep = () => true } = {}) {
    const o = c.mid && y > 1.45 ? .1 : 0; // a timbered floor stands out over the one below
    faces(c, x0 - o, z0 - o, x1 + o, z1 + o, sides, (k, a, b, at, s, side) => {
      const n = Math.max(1, Math.floor((b - a - .3) / every)), gap = (b - a) / n, trim = ['paint', c.L.trim], pane = ['glass', c.L.glass];
      for (let i = 0; i < n; i++) {
        const u = a + gap * (i + .5), m = 430 + i * 5 + 'nsew'.indexOf(side) * 31, put = (mat, du, dy, l, t, out = .03, d = .08) => k.box(...mat, u + du, y + dy, at + s * out, l, t, d);
        if (!keep(u, side)) continue;
        if (c.junk && c.r(m, (i * 3 + side.charCodeAt(0)) % 5 / 5) < .5) { put(['paint', c.L.dark], 0, 0, w, h); for (const j of [0, 1, 2]) put(WOOD, (j % 2 - .5) * .08, j * h / 3 + .02, w + .2, h / 4, .07, .05); continue; }
        const wide = c.mid || c.vic ? w : Math.min(w * 2, gap - .2);
        put(pane, 0, 0, wide, h);
        if (c.vic) fan(k, pane, u, y + h, at + s * .07, w / 2);
        if (c.low) continue;
        if (c.vic) { arch(k, c.L.wall2, u, y + h, at + s * .05, w / 2 + .03, .05); put(c.L.wall2, 0, -.1, w + .18, .1, .05, .12); put(trim, 0, 0, .035, h + w / 2, .06); put(trim, 0, h * .55, w, .035, .06); }
        else if (c.mid) { put(c.L.beam, 0, h, w + .18, .09, .05); put(c.L.beam, 0, -.07, w + .18, .07, .07, .1); put(trim, 0, 0, .035, h, .06); for (const j of [-1, 1]) put(['paint', c.team], j * (w * .76), 0, w * .48, h, .05, .05); }
        else { put(trim, 0, -.07, wide + .1, .07, .05, .1); put(trim, 0, h, wide + .1, .05, .05); put(trim, 0, 0, .04, h, .06); }
      }
    });
  }
  // A gabled roof. along: which way its ridge runs. dormers look over the far slope, the front for a ridge along x.
  function roof(c, x0, z0, x1, z1, y, rise, { along = 'x', dormers = 0, lantern = false, mat = c.L.roof } = {}) {
    const k = along === 'x' ? c : across(c), [a0, b0, a1, b1] = along === 'x' ? [x0, z0, x1, z1] : [z0, x0, z1, x1], B = (b0 + b1) / 2, half = (b1 - b0) / 2, on = (a, f, s, up = 0) => [a, y + rise * (1 - f) + up, B + s * half * f];
    gable(k, a0, b0, a1, b1, y, rise, mat, c.steam ? BOARD : c.mid ? LIME : c.L.wall);
    if (mat[0] === 'tile' && !c.low) for (const s of [-1, 1]) for (let f = .14; f < 1; f += .15) k.quad('paint', '#6b3a2c', on(a0 - .1, f, s, .012), on(a1 + .1, f, s, .012), on(a1 + .1, f + .03, s, .012), on(a0 - .1, f + .03, s, .012)); // courses of tiles
    for (const [a, o] of [[a0, -1], [a1, 1]]) {
      if (c.mid) { k.box(...c.L.beam, a + o * .03, y - .05, B, .1, .12, half * 2); k.box(...c.L.beam, a + o * .03, y, B, .08, rise - .1, .11); if (!c.low) for (const s of [-1, 1]) { k.tube(...c.L.beam, on(a + o * .04, 1, s), on(a + o * .04, 0, s, -.04), .05, .05); k.box(...c.L.beam, a + o * .03, y, B + s * half * .5, .07, rise * .48, .09); } }
      if (c.vic) { for (const s of [-1, 1]) { k.tube(...c.L.wall2, on(a, 1.08, s, .12), on(a, 0, s, .12), .1, .1); k.box(...c.L.wall2, a, y - .2, B + s * half, .26, .34, .24); } k.box(...c.L.wall2, a, y + rise, B, .2, .3, .2); }
    }
    if (c.junk || c.steam) for (let i = 0; i < (c.low ? 2 : 4); i++) { // tin over the holes
      const s = i % 2 ? 1 : -1, f = .18 + c.r(450 + i, (i * .37) % 1) * .45, l = .45 + c.r(455 + i, .5) * .5, a = a0 + .2 + (a1 - a0 - l - .4) * c.r(460 + i, (i * .29 + .15) % 1);
      k.quad(...(c.junk ? [['planks', '#8c7457'], ['corrugated', '#8f9690']][i % 2] : ['corrugated', i > 1 ? '#c08a70' : '#a9aaa4']), on(a, f, s, .05), on(a + l, f, s, .05), on(a + l, f + .3, s, .05), on(a, f + .3, s, .05));
    }
    for (let i = 0; i < dormers; i++) {
      const a = a0 + (a1 - a0) * (i + .5) / dormers, [, top, back] = on(a, .3, 1), [, low, front] = on(a, .74, 1), t = top - low + .1;
      k.box(...(c.mid ? WOOD : c.vic ? c.L.wall : c.L.wall2), a, low - .1, (back + front) / 2, .66, t, front - back);
      k.box('glass', c.L.glass, a, low + .08, front + .02, .36, t * .6, .05);
      if (!c.low) for (const j of [-1, 1]) k.box(...(c.vic ? c.L.wall2 : c.L.beam), a + j * .28, low, front + .01, .1, t - .1, .07);
      for (const j of [-1, 1]) k.quad(...mat, [a, low + t + .26, back - .2], [a, low + t + .26, front + .14], [a + j * .44, low + t - .12, front + .14], [a + j * .44, low + t - .12, back - .2]);
      k.tri(...(c.mid ? WOOD : c.L.wall), [a - .33, low + t - .1, front + .01], [a + .33, low + t - .1, front + .01], [a, low + t + .22, front + .01]);
    }
    if (lantern) { // light and air along the ridge
      const A = (a0 + a1) / 2, l = (a1 - a0) * .62, t = y + rise - .22;
      k.box(...(c.mid ? WOOD : ['paint', c.L.trim]), A, t, B, l, .5, .8); k.box('glass', c.L.glass, A, t + .2, B, l - .1, .22, .84);
      gable(k, A - l / 2, B - .4, A + l / 2, B + .4, t + .5, .26, mat, ['paint', c.L.trim]);
    }
  }
  const hip = (c, mat, x0, z0, x1, z1, y, rise, o = .2) => { const p = [[x0 - o, y, z0 - o], [x1 + o, y, z0 - o], [x1 + o, y, z1 + o], [x0 - o, y, z1 + o]], top = [(x0 + x1) / 2, y + rise, (z0 + z1) / 2]; for (let i = 0; i < 4; i++) c.tri(...mat, p[i], p[(i + 1) % 4], top); c.box('paint', c.L.trim, top[0], y - .06, top[2], x1 - x0 + 2 * o, .07, z1 - z0 + 2 * o); };
  // A tall chimney: round and bound with iron, or square on a foot of stone.
  function stack(c, u, v, h, r = .32, y = 0, puff = true) {
    if (!c.mid && !c.vic && !c.junk) return chimney(c, u, v, h - y, r, y);
    const top = h, dark = ['paint', c.L.dark], brick = c.L.flue || RED;
    if (c.vic) {
      const at = (q, s, t) => [u + [-1, 1, 1, -1][q % 4] * s, t, v + [-1, -1, 1, 1][q % 4] * s], foot = y + (h - y) * .16;
      c.box(...brick, u, y, v, r * 2.5, foot - y, r * 2.5); c.box(...c.L.wall2, u, foot, v, r * 2.7, .1, r * 2.7);
      for (let q = 0; q < 4; q++) c.quad(...brick, at(q, r, foot), at(q + 1, r, foot), at(q + 1, r * .74, top), at(q, r * .74, top));
      for (const [d, s, t] of [[.42, 1.75, .09], [0, 2.1, .16]]) c.box(...c.L.wall2, u, top - d, v, r * s, t, r * s);
    } else {
      c.tube(...brick, [u, y, v], [u, top, v], r, r * .74);
      for (const f of c.low ? [.97] : [.25, .5, .74, .97]) { const q = r * 2.12 * (1 - .26 * f); c.shape(...(f > .9 ? c.L.wall2 : IRON), c.geo.barrel, u, y + (top - y) * f, v, q, f > .9 ? .16 : .07, q); }
    }
    c.shape(...dark, c.geo.barrel, u, top + (c.vic ? .17 : .06), v, r * 1.1, .03, r * 1.1);
    if (puff) smoke(c, u, v, top, r * 1.3);
  }
  // A chimney of a house, from the floor or from y up to h.
  const pot = (c, u, v, h, y = 0) => { if (c.junk) { c.tube(...c.L.steel, [u, y, v], [u, h, v], .09, .09); return c.shape(...c.L.steel, c.geo.cone, u, h + .12, v, .34, .18, .34); } c.box(...(c.L.flue || c.L.wall), u, y, v, .46, h - y, .46); c.box(...c.L.wall2, u, h - .1, v, .58, .12, .58); c.shape('paint', '#7d4a38', c.geo.barrel, u, h + .12, v, .22, .26, .22); };
  // A lean-to from a wall at z0 down to posts at z1.
  function canopy(c, x0, z0, x1, z1, y, drop = .35, mat = c.junk || c.steam ? RUST : c.L.roof, posts = true) {
    const n = Math.max(1, Math.round((x1 - x0) / 1.7)), post = c.mid || c.junk ? c.L.beam : ['paint', c.L.trim];
    for (const t of [0, -.06]) c.quad(...(t ? WOOD : mat), [x0, y + t, z0], [x1, y + t, z0], [x1, y - drop + t, z1], [x0, y - drop + t, z1]);
    c.box(...post, (x0 + x1) / 2, y - drop - .15, z1 - .08, x1 - x0, .1, .1);
    if (posts) for (let i = 0; i <= n; i++) c.box(...post, x0 + .08 + (x1 - x0 - .16) * i / n, 0, z1 - .08, .11, y - drop - .1, .11);
  }
  // Big doors, folded back to show the work inside, or a shutter half way up.
  function barn(c, u, z, w, h, { fire = false, open = true } = {}) {
    const wood = c.junk || c.mid ? ['planks', '#8d7352'] : ['planks', '#7b6a58'], round = c.vic;
    if (c.mod || c.fut) {
      c.box('paint', c.L.trim, u, 0, z, w + .24, h + .14, .12); c.box('paint', open ? c.L.dark : c.team, u, .02, z + .03, w, h, .09); if (fire) c.box('glow', '#ff8a3a', u, .1, z + .05, w * .4, h * .3, .08);
      for (let i = 0; i < 3; i++) c.box(...c.L.steel, u, h * (open ? .7 : .1) + i * h * (open ? .1 : .3), z + .06, w, h * (open ? .09 : .27), .1);
      c.box('paint', c.team, u, h + .1, z + .03, w + .3, .14, .2); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.box('paint', i % 2 ? '#26261f' : '#e9bb3a', u + s * (w / 2 + .1), i * h / 4, z + .04, .12, h / 4, .14);
      return;
    }
    c.box('paint', c.L.dark, u, .02, z + .01, w, h, .08); if (round) { fan(c, ['paint', c.L.dark], u, h, z + .05, w / 2); arch(c, c.L.wall2, u, h, z + .05, w / 2 + .06, .1); for (const s of [-1, 1]) c.box(...c.L.wall2, u + s * (w / 2 + .08), 0, z + .03, .2, h, .16); }
    else { c.box(...c.L.beam, u, h, z + .04, w + .36, .17, .16); for (const s of [-1, 1]) c.box(...c.L.beam, u + s * (w / 2 + .06), 0, z + .04, .13, h, .14); }
    if (fire) { c.box('glow', '#ff8a3a', u, .12, z + .03, w * .42, h * .34, .07); c.box('glow', '#ffd07a', u, .14, z + .04, w * .22, h * .18, .07); }
    for (const s of [-1, 1]) {
      const X = open ? u + s * (w / 2 + .1) : u + s * w / 4, V = open ? z + w * .22 + .06 : z + .08, a = open ? .07 : w / 2 - .03, d = open ? w * .44 : .07;
      c.box(...wood, X, .04, V, a, h, d); for (const y of [.25, h - .25]) c.box(...IRON, X, y, V, a + .03, .07, d + .02);
    }
  }
  const step = (c, u, z, w = 1.1) => { c.box(...c.L.base, u, 0, z, w, .1, .5); c.box(...c.L.base, u, .1, z - .12, w - .2, .08, .26); };
  // ---- What lies about ----
  function barrels(c, u, v, n = 3) { for (let i = 0; i < n; i++) { const x = u + (i % 2) * .42 + (i > 1 ? .1 : 0), z = v + (i >> 1) * .38, mat = c.mod ? ['paint', i % 2 ? c.team : '#4f6f8c'] : c.fut ? c.L.tank : ['planks', '#8f6f4c']; c.shape(...mat, c.geo.barrel, x, .29, z, .4, .58, .4); if (!c.low) for (const y of [.14, .44]) c.shape(...IRON, c.geo.barrel, x, y, z, .42, .05, .42); } }
  function logs(c, u, v, n = 3, long = 1.4) { for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { const z = v + (i - (n - j - 1) / 2) * .25, y = .13 + j * .21; c.tube('timber', '#f4f0e2', [u - long / 2, y, z], [u + long / 2, y, z], .125, .115); c.tube('paint', '#d9b98a', [u + long / 2, y, z], [u + long / 2 + .01, y, z], .1, .1); } }
  function coal(c, u, v, r = .9) { c.shape('paint', '#2b2826', c.geo.cone, u, r * .33, v, r * 2, r * .66, r * 1.7); for (let i = 0; i < (c.low ? 2 : 6); i++) c.shape('paint', i % 2 ? '#1d1b1a' : '#3a3633', c.geo.leaves, u + Math.cos(i * 1.1) * r * .85, .07, v + Math.sin(i * 1.1) * r * .75, .2, .16, .2); }
  function bags(c, x0, z0, x1, z1, rows = 2, y = 0) {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(l / (c.low ? .6 : .42))), a = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n - j % 2; i++) { const f = (i + .5 + (j % 2) * .5) / n; c.shape(...(c.inked ? ['paint', '#d9bd86'] : ['plaster', j % 2 ? '#b8a27a' : '#a8946e']), c.geo.leaves, x0 + (x1 - x0) * f, y + .1 + j * .17, z0 + (z1 - z0) * f, a ? l / n * 1.2 : .34, .25, a ? .34 : l / n * 1.2); }
  }
  // A boiler lying on a brick hearth, its fire door to the left end.
  function boiler(c, u, v, long = 1.7, r = .42, y = .35) {
    const m = c.L.tank, Y = y + r, at = (f, dy = 0, dz = 0) => [u + f * long / 2, Y + dy, v + dz];
    c.box(...(c.L.flue || RED), u, 0, v, long * .86, y + .12, r * 1.5); c.box('glow', '#ff8a3a', u - long * .28, .1, v + r * .76, .3, .2, .03); c.box(...IRON, u + long * .1, .08, v + r * .76, .34, .28, .04);
    c.tube(...m, at(-1), at(1), r, r); for (const s of [-1, 1]) { c.tube(...m, at(s), at(s * 1.1), r, r * .5); c.tube(...m, at(s * 1.1), at(s * 1.11), r * .5, 0); } for (const f of c.low ? [0] : [-.8, 0, .8]) c.tube(...IRON, at(f - .03), at(f + .03), r * 1.05, r * 1.05);
    c.shape(...m, c.geo.dome, u + long * .22, Y + r * .9, v, r * .9, r * .9, r * .9); c.tube(...c.L.steel, at(-.6, r), at(-.6, r + .5), .05, .05);
  }
  // A copper still: a pot, its head and the pipe down into a tub.
  function still(c, u, v, s = 1) {
    const m = c.mid && !c.steam && !c.medieval ? c.L.tank : COPPER; c.shape(...c.L.base, c.geo.barrel, u, .12 * s, v, .8 * s, .24 * s, .8 * s); c.shape(...m, c.geo.leaves, u, .55 * s, v, .8 * s, .72 * s, .8 * s); c.shape(...m, c.geo.cone, u, 1.05 * s, v, .36 * s, .5 * s, .36 * s);
    c.tube(...m, [u, 1.2 * s, v], [u + .45 * s, 1.1 * s, v], .05 * s, .05 * s); c.tube(...m, [u + .45 * s, 1.1 * s, v], [u + .66 * s, .5 * s, v], .05 * s, .035 * s); c.shape(...WOOD, c.geo.barrel, u + .68 * s, .22 * s, v, .42 * s, .44 * s, .42 * s);
  }
  // A water wheel that turns in the plane of x, its axle along z, under a wooden flume.
  function waterwheel(c, u, v, R = 1.3, w = .55) {
    const n = c.low ? 8 : 14, Y = R * .92, at = (i, r, z) => [u + Math.cos(i * 2 * Math.PI / n) * r, Y + Math.sin(i * 2 * Math.PI / n) * r, v + z], m = ['timber', '#d6dad2'];
    for (let i = 0; i < n; i++) { for (const z of [-w / 2, w / 2]) { c.tube(...m, at(i, R, z), at(i + 1, R, z), .06, .06); if (i % 2 === 0) c.tube(...m, at(0, 0, z), at(i, R, z), .04, .04); } c.quad(...WOOD, at(i, R * .78, -w / 2), at(i, R * .78, w / 2), at(i, R * 1.04, w / 2), at(i, R * 1.04, -w / 2)); }
    c.tube(...IRON, [u, Y, v - w], [u, Y, v + w], .08, .08); c.box(...c.L.wall2, u, 0, v + w / 2 + .18, .5, Y + .1, .22);
    c.box('paint', '#6f97a0', u, .03, v, R * 2, .06, w + .1); for (const z of [-1, 1]) c.box(...c.L.wall2, u, 0, v + z * (w / 2 + .1), R * 2.1, .22, .12);
    const T = Y + R + .12; c.box(...WOOD, u + R * .35, T, v, R * 1.5, .07, w * .8); for (const z of [-1, 1]) c.box(...WOOD, u + R * .35, T, v + z * w * .4, R * 1.5, .2, .06); c.box('paint', '#86aeb6', u + R * .35, T + .07, v, R * 1.48, .05, w * .7); c.box('paint', '#a8c8cc', u - R * .42, Y + R * .5, v, .08, R * .55, w * .6);
    for (const z of [-1, 1]) c.box(...m, u + R * 1.02, 0, v + z * w * .5, .12, T, .12);
  }
  function crane(c, u, v, h = 2.6, reach = 1.5) { // its arm points to +x
    const m = c.mid || c.junk ? c.L.beam : IRON;
    c.box(...m, u, 0, v, .55, .14, .55); c.tube(...m, [u, 0, v], [u, h, v], .1, .08); c.tube(...m, [u, h * .55, v], [u + reach * .6, h * .98, v], .05, .05); c.tube(...m, [u - .35, h * .84, v], [u + reach, h * 1.1, v], .07, .05);
    c.tube('paint', c.L.dark, [u + reach * .94, h * 1.08, v], [u + reach * .94, h * .42, v], .018, .018); c.box(...IRON, u + reach * .94, h * .34, v, .16, .18, .12); if (!c.low) c.shape(...WOOD, c.geo.barrel, u, .6, v, .34, .3, .34);
  }
  function rack(c, u, v, n = 4) { for (const s of [-1, 1]) c.box(...c.L.beam, u + s * .55, 0, v, .08, .85, .08); c.box(...c.L.beam, u, .66, v, 1.2, .07, .08); for (let i = 0; i < n; i++) { const x = u - .42 + i * .84 / (n - 1); c.tube('paint', c.mid ? '#8a6a48' : '#4a3a2e', [x, .04, v + .2], [x, 1, v], .028, .022); c.tube(...(c.mid ? ['paint', '#b9bcbc'] : IRON), [x, 1, v], [x, 1.22, v - .04], .04, .01); } }
  const shot = (c, u, v) => { for (const [x, y, z] of [[-.15, .1, -.15], [.15, .1, -.15], [-.15, .1, .15], [.15, .1, .15], [0, .28, 0]]) c.shape('paint', '#2f2e2d', c.geo.leaves, u + x, y, v + z, .26, .26, .26); };
  // A white board with a green cross: the red one belongs to the Red Cross.
  function cross(c, u, y, z, s = .7) { c.box('paint', '#f6f4ea', u, y, z, s, s, .05); c.box('paint', '#2f8f57', u, y + s * .14, z + .03, s * .24, s * .72, .03); c.box('paint', '#2f8f57', u, y + s * .38, z + .03, s * .72, s * .24, .03); }
  // A bell under a little roof on four posts.
  function belfry(c, u, v, y, s = .8) {
    const m = c.vic ? ['paint', '#e6dfcd'] : c.mid ? c.L.beam : ['paint', c.L.trim];
    c.box(...(c.mid ? WOOD : m), u, y, v, s, .3, s); for (const i of [-1, 1]) for (const j of [-1, 1]) c.box(...m, u + i * s * .4, y + .3, v + j * s * .4, .1, .7, .1);
    c.shape('paint', '#c29a45', c.geo.dome, u, y + .45, v, s * .46, s * .5, s * .46); c.shape('paint', '#c29a45', c.geo.barrel, u, y + .44, v, s * .54, .06, s * .54);
    hip(c, c.steam || c.vic ? DOME : c.L.roof, u - s / 2, v - s / 2, u + s / 2, v + s / 2, y + 1, s * 1.05, .1); c.tube(...IRON, [u, y + 1 + s, v], [u, y + 1.5 + s, v], .025, .015);
  }
  function clock(c, u, y, z, r = .34) { const n = 10, p = i => [u + Math.cos(i * 2 * Math.PI / n) * r, y + Math.sin(i * 2 * Math.PI / n) * r, z]; for (let i = 0; i < n; i++) { c.tri('paint', '#f4efdd', [u, y, z], p(i), p(i + 1)); c.tube(...(c.vic ? c.L.wall2 : c.L.beam), p(i), p(i + 1), .05, .05); } c.tube('paint', '#26221d', [u, y, z + .02], [u, y + r * .75, z + .02], .025, .015); c.tube('paint', '#26221d', [u, y, z + .02], [u + r * .5, y - r * .2, z + .02], .025, .015); }
  // Beds of vegetables in rows.
  function beds(c, x0, z0, x1, z1) {
    const n = Math.max(1, Math.round((z1 - z0) / .62)); for (let j = 0; j < n; j++) { const z = z0 + (j + .5) * (z1 - z0) / n; c.box(c.inked ? 'paint' : 'soil', c.inked ? '#7b5b40' : '#9a7a5c', (x0 + x1) / 2, 0, z, x1 - x0, .12, .42);
      for (let x = x0 + .2; x < x1 - .1; x += c.low ? .6 : .36) c.shape('paint', ['#6f9a45', '#88a83f', '#4f8442', '#c9793f'][(j + (c.r(470 + j, .5) * 4 | 0)) % 4], c.geo.leaves, x, .2, z, .28, .26, .28); } }
  // Glass on a frame, over green things.
  function greenhouse(c, x0, z0, x1, z1, h = .9, rise = .55) {
    beds(c, x0 + .15, z0 + .1, x1 - .15, z1 - .1); const Z = (z0 + z1) / 2, X = (x0 + x1) / 2, m = c.junk ? c.L.beam : ['paint', c.fut ? '#dfe9ec' : '#e8ece6'], n = Math.round((x1 - x0) / .8), pane = ['glass', c.fut ? '#8fd6c8' : '#a9c8c4'];
    c.box(...(c.junk ? c.L.wall2 : c.L.base), X, 0, z1, x1 - x0, .24, .1); for (const x of [x0, x1]) c.box(...pane, x, .2, Z, .05, h - .2, z1 - z0);
    for (const [z, s] of [[z0, -1], [z1, 1]]) { c.box(...pane, X, .2, z, x1 - x0, h - .2, .05); c.quad(...(c.junk && s > 0 ? ['corrugated', '#a9aaa4'] : pane), [x0, h + rise, Z], [x1, h + rise, Z], [x1, h, z], [x0, h, z]); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; c.box(...m, x, 0, z, .07, h, .08); c.tube(...m, [x, h, z], [x, h + rise, Z], .035, .035); } c.box(...m, X, h - .04, z, x1 - x0, .07, .09); }
    c.box(...m, X, h + rise - .03, Z, x1 - x0, .07, .09);
  }
  // A cart wheel that leans on something.
  const wheelOf = (c, x, z, R = .42) => { const n = 8, at = (i, r) => [x + Math.cos(i * Math.PI / 4) * r, R + Math.sin(i * Math.PI / 4) * r, z]; for (let i = 0; i < n; i++) { c.tube(...c.L.beam, at(i, R), at(i + 1, R), .045, .045); if (!c.low || i % 2) c.tube(...c.L.beam, at(0, 0), at(i, R), .03, .03); } };

  // ---- As the town builds ----
  // What is placed is built like the houses round it: house() of view3d.js draws the walls, windows, doors and roofs of every era, and the kinds below add what their trade needs.
  // The set decides the trade, such as a forge, boilers or a blast furnace. The era of the map decides how it is built.
  const OLDEST = ['medieval', 'castle', 'renaissance', 'japan'], RURAL = ['country', 'colonial', 'american', 'west'], CITY = ['victorian', 'newyork'], MOTOR = ['modern', 'fifties', 'mainstreet', 'nineties', 'comic', 'cel', 'toon'];
  // Where a set is at home. On any other map it brings along the first of them.
  const HOMES = { old: ['country', ...OLDEST, ...RURAL, ...CITY], medieval: [...OLDEST, ...RURAL], steam: ['castle', ...OLDEST, ...RURAL, ...CITY], victorian: [...CITY, 'colonial'], salvaged: ['west'], modern: MOTOR, future: ['future'] };
  // Which of the town's houses and landmarks they are like: places of work, stores, and those for the public. Or a look of its own.
  const SORT = { foundry: 0, workshop: 0, factory: 0, power: 0, motorpool: 0, refinery: 0, warehouse: 1, food: 1, school: 2, clinic: 2, armory: 2, barracks: 2, lab: 2, command: 2, house: 2 };
  const pale = (r, g, b) => ({ isColor: true, r, g, b }); // the photo of sheet metal is dark
  const TIN = [['corrugated', '#dfe6e8'], ['corrugated', '#a9bdb0'], ['corrugated', '#c9a08c'], ['corrugated', '#a9b6c6']], FRAME = ['paint', '#e9ebe4'];
  const HALL = { roof: 'gable', pitch: .34, walls: [['corrugated', pale(2.3, 2.3, 2.2)], ['redbrick', '#ecd6c8'], ['corrugated', pale(2.4, 2.1, 1.6)], ['corrugated', pale(1.2, 1.6, 2)]], roofs: TIN, trim: FRAME, window: [1.05, .6], sheds: true };
  const STOCK = {
    medieval: ['stone house', 'long barn', 'timber house', { armory: 'stone house', lab: 'stone house', food: 'timber house' }], castle: ['stone cottage', 'stone cottage', 'townhouse', { armory: 'stone cottage' }],
    renaissance: ['Smithy', 'Tithe Barn', 'Manor House', { armory: 'Smithy', food: 'Alehouse' }], japan: ['machiya townhouse', 'kura storehouse', 'samurai house', { armory: 'kura storehouse', food: 'minka farmhouse' }],
    country: ['Smithy', 'Hay Barn', 'Inn', { armory: 'Smithy', food: 'Bakery' }], colonial: ['Ship Chandler', 'Warehouse', 'Customs', { food: 'Cooper' }], american: ['Blacksmith', 'Feed Store', 'Church', { barracks: 'Blacksmith', armory: 'Blacksmith', clinic: 'General Store', command: 'General Store' }],
    west: ['homestead', 'homestead', 'false front', { armory: 'adobe', barracks: 'adobe', school: 'homestead' }], victorian: ['brick terrace', 'brick terrace', 'gothic villa', { clinic: 'mansard townhouse', command: 'mansard townhouse' }], newyork: ['Tailor', 'Dry Goods', 'Pharmacy'],
    future: ['vault house', 'vault house', 'wing house', { armory: 'vault house' }],
  };
  for (const era of MOTOR) STOCK[era] = [HALL, HALL, { roof: 'flat' }, { food: { roof: 'flat' }, barracks: { roof: 'gable', pitch: .5, walls: [['planks', '#dfe0cf'], ['planks', '#b9c0a0'], ['plaster', '#e6dcc4']], roofs: [['slate', '#8d9488'], ['slate', '#a8958a']], trim: FRAME, window: [.62, .72] } }];
  const SCRAP = { roof: 'gable', pitch: .48, walls: [['concrete', '#d8cdb6'], ['planks', '#b89f82'], ['brick', '#c08a72']], roofs: [['corrugated', '#c9937a'], ['corrugated', '#b3a89c'], ['corrugated', '#a8705c']], trim: ['planks', '#a98d6c'], window: [.66, .58], floor: 1.45, shutters: null, chimney: null };
  // How many floors a house has, the standard one first.
  const FLOORS = { medieval: [2, 1, 2], castle: [2, 1], renaissance: [1, 2], japan: [1, 2], country: [1, 2], colonial: [2], american: [1, 2], west: [1, 2], victorian: [2, 3], newyork: [4, 3, 4], comic: [3, 2], cel: [3, 2], future: [2, 1], modern: [2, 1], toon: [2, 1], nineties: [2], fifties: [1, 2], mainstreet: [1, 2] };
  const tradeOf = (era, style) => style !== 'old' ? style : CITY.includes(era.replace(/^comic(?=.)/, '')) ? 'victorian' : 'medieval';
  function native(town, { style, kind, seed }, r) {
    const own = town.era.replace(/^comic(?=.)/, ''), home = HOMES[style].includes(own) && style !== 'salvaged', era = home ? town.era : HOMES[style][0], key = home ? own : era;
    const T = TEMPLATES[era] || TEMPLATES[baseEra(era)], [like, one] = [STOCK[key], (list, n) => list[Math.floor(r(n, Object.keys(SORT).indexOf(kind) * .37 % 1) * list.length)]];
    const name = style === 'salvaged' ? SCRAP : like[3]?.[kind] ?? like[SORT[kind]], from = typeof name === 'string' ? T.landmarks?.[name] || (HOUSES[era] || HOUSES[baseEra(era)]).find(h => h.name === name) : name;
    return { era, home, T, trade: tradeOf(town.era, style), floors: style === 'salvaged' ? 1 : FLOORS[key][(seed || 0) % FLOORS[key].length],
      look: { roof: T.roof, pitch: T.pitch, ...from, church: undefined, max: undefined, min: undefined, landmarkWall: one(from.walls || (from.landmarkWall ? [from.landmarkWall] : T.walls), 11), roofs: [one(from.roofs || T.roofs, 12)] } };
  }
  // One of the town's houses on a part of the lot, with all it has. It tells how high it is. gap(side, where along it, floor) leaves a window out.
  function hall(c, x0, z0, x1, z1, floors, { door = null, gap, ridge, name = true, sign, own = false, n = 0, ...more } = {}) { // `sign`: the height of the name, over a canopy
    const turned = u => c.flipped ? c.W - u : u, x = Math.min(turned(x0), turned(x1)) - .08, y = z0 - .08, w = x1 - x0 + .16, h = z1 - z0 + .16, T = { ...c.T, ...c.look, ...more }, signs = [];
    const along = ridge ? ridge === 'x' : w >= h; if (name && door !== null && floors === 1) more.floor = T.floor = Math.max(T.floor, T.roof === 'flat' || !along && T.roof !== 'irimoya' ? 1.66 : 1.58 + .32 * (T.pitch || .6)); // the eaves stay above the name
    const S = (along ? h : w) / 2 - .08, top = floors * T.floor, rise = Math.min(3.2, S * (T.pitch || .6)), flat = T.roof === 'flat' || floors > 4;
    const b = { x, y, w, h, floors, ridge: own ? undefined : along, landmark: !own, look: own ? undefined : { ...c.look, ...more }, bays: own ? 2 : undefined, name: name ? title(c.b.kind, c.trade).replace(/^./, a => a.toUpperCase()) : '', door: door === null ? [-99, -99] : [turned(door) - .5, y + h - 1],
      gap: gap && ((side, u, floor) => side < 2 ? gap('ns'[side], turned(x + .08 + u), floor) : gap((side === 2) === !c.flipped ? 'w' : 'e', z0 + u, floor)) };
    house(c.pen, { era: c.era, seed: 7, setting: 'rural', condition: 'intact', tiles: [], buildings: [], fort: !own }, b, c.b.seed * 13 + n, c.geo, signs, false, () => {});
    for (const s of signs) if (name && s.ad === undefined) c.signs?.push({ ...s, at: (u, o) => { const [p, q] = s.at(u, sign ? o + .08 : o), at = c.to([p, 0, q]); return [at[0], at[2]]; }, y: c.to([0, sign || s.y, 0])[1],
      hang: s.hang && (mesh => s.hang({ scale: mesh.scale, up: mesh.up, position: { set: (...p) => mesh.position.set(...c.to(p)) }, lookAt: (...p) => mesh.lookAt(...c.to(p)) })) }); // a board on the front turns with the building
    return { x0, x1, z0, z1, along, S, top, rise: flat ? 0 : rise, peak: flat ? top + .34 : T.roof === 'vault' ? top + Math.min(2.6, S * .8) : T.roof === 'gambrel' ? top + rise * 1.15 : top + rise, flat };
  }
  const beside = (...doors) => (side, p, floor) => side === 's' && !floor && doors.some(([u, w]) => Math.abs(p - u) < w / 2 + .55); // no windows behind big doors
  // A raised strip of glass along the ridge, for light and air.
  function lantern(c, t) {
    if (t.flat) return;
    const k = t.along ? c : across(c), U = (t.x0 + t.x1) / 2, V = (t.z0 + t.z1) / 2, [a, b] = t.along ? [U, V] : [V, U], l = (t.along ? t.x1 - t.x0 : t.z1 - t.z0) * .62, y = t.peak - .3, n = Math.round(l / .55);
    k.box(...c.T.trim, a, y, b, l, .64, .84); k.box('glass', c.L.glass, a, y + .24, b, l - .1, .28, .9); if (!c.low) for (let i = 0; i <= n; i++) k.box(...c.T.trim, a - l / 2 + .05 + (l - .1) * i / n, y + .22, b, .05, .32, .94);
    gable(k, a - l / 2, b - .44, a + l / 2, b + .44, y + .64, .24, c.L.roof, c.T.trim);
  }
  // Tin over the holes of a roof, and boards over those of the walls.
  function patches(c, t) {
    const P = (l, s, up) => { const a = (t.along ? t.x0 + t.x1 : t.z0 + t.z1) / 2 + l, q = (t.along ? t.z0 + t.z1 : t.x0 + t.x1) / 2 + s * t.S, y = (t.flat ? t.top + .1 : t.top + t.rise * (1 - Math.abs(s))) + up; return t.along ? [a, y, q] : [q, y, a]; }, L = ((t.along ? t.x1 - t.x0 : t.z1 - t.z0)) / 2;
    for (let i = 0; i < (c.low ? 2 : 5); i++) { const s = i % 2 ? 1 : -1, l = -L + .1 + (2 * L - 1.1) * c.r(460 + i, (i * .29 + .15) % 1), f = .15 + c.r(450 + i, (i * .37) % 1) * .45, w = .5 + c.r(455 + i, .5) * .5; c.quad(...[['corrugated', '#dfe0da'], WOOD, ['corrugated', '#8d5a48']][i % 3], P(l, s * f, .05), P(l + w, s * f, .05), P(l + w, s * (f + .32), .05), P(l, s * (f + .32), .05)); }
    for (let i = 0; i < 3; i++) { const u = t.x0 + .35 + (t.x1 - t.x0 - .7) * c.r(465 + i, i / 2.2), y = .25 + c.r(470 + i, .4) * (t.top - .9); for (const s of [-1, 1]) c.box(...[WOOD, RUST][i % 2], s < 0 ? u : t.x1 + t.x0 - u, y, s < 0 ? t.z0 - .03 : t.z0 - .03, .6, .42, .07); }
    for (const x of [t.x0 - .03, t.x1 + .03]) for (const i of [0, 1]) c.box(...[RUST, WOOD][i], x, .3 + i * .5, t.z0 + .5 + (t.z1 - t.z0 - 1) * c.r(475 + i, i * .7 + .1), .07, .5, .7);
  }
  // Pipes, a meter and a light on the wall of something modern.
  function fittings(c, t) {
    for (const x of [t.x0 + .12, t.x1 - .12]) { c.tube('paint', '#c9cec9', [x, .05, t.z1 + .1], [x, t.top - .05, t.z1 + .1], .04, .04); if (!c.low) for (const y of [.5, t.top - .4]) c.box('paint', '#8c918c', x, y, t.z1 + .08, .13, .05, .07); }
    c.box('paint', '#9aa39c', t.x1 + .09, .55, t.z0 + .7, .16, .42, .34); c.tube('paint', '#7d857f', [t.x1 + .08, .95, t.z0 + .7], [t.x1 + .08, t.top - .1, t.z0 + .7], .03, .03);
  }

  // ---- The kinds ----
  const KINDS = {
    barracks(c) {
      const { W, D } = c, u = c.door, x0 = .35, x1 = W - .35, z0 = .35, z1 = D - .6;
      if (c.fut || c.mod && c.r(13, 0) > .6) { // a Quonset hut, or its grandchild
        const mat = c.fut ? c.L.roof : ['corrugated', '#cfd6cf'], end = c.fut ? c.L.wall : ['corrugated', '#dfe0d2'];
        c.box(...c.L.base, W / 2, 0, D / 2, W - .4, .22, D - .4); vault(c, .3, z0, W - .3, D - .3, .22, 2, mat, end);
        c.box(...end, u, .1, D - .55, 1.7, 1.5, .9); c.box(...c.T.trim, u, 1.6, D - .55, 1.9, .1, 1.1); door(c, u, D - .1);
        for (const s of [-1, 1]) for (const v of [-.9, 0, .9]) { c.box('glass', c.L.glass, W / 2 + s * (W / 2 - .29), .75, D / 2 + v, .06, .5, .6); c.box(...c.T.trim, W / 2 + s * (W / 2 - .28), .68, D / 2 + v, .08, .07, .7); }
        for (let i = 0; i < 4; i++) { const x = 1 + i * (W - 2) / 3; if (Math.abs(x - u) > 1.2) { c.box(...c.T.trim, x, .78, D - .54, .84, .58, .5); c.box('glass', c.L.glass, x, .85, D - .52, .7, .42, .5); } }
        if (c.fut) c.box('glow', c.L.light, W / 2, .3, D - .28, W - .7, .05, .05); else for (const x of [1.3, W - 1.3]) { c.tube(...c.L.steel, [x, 2, D / 2 - .5], [x, 2.75, D / 2 - .5], .08, .08); c.shape(...c.L.steel, c.geo.cone, x, 2.85, D / 2 - .5, .3, .18, .3); }
        return flag(c, W - .8, D - .6, 1.3, 1.5);
      }
      const t = hall(c, x0, z0, x1, z1, c.vic ? 2 : 1, { door: u, floor: Math.max(c.F, c.mod ? 1.72 : 1.5), ...(c.mod && { chimney: ['brick', '#b98a78'] }) });
      if (c.junk) { patches(c, t); for (const s of [-1, 1]) bags(c, u + s * 1, D - .2, u + s * 3, D - .2, 3); }
      else if (c.mod) { fittings(c, t); for (const s of [-1, 1]) bags(c, u + s * .9, D - .2, u + s * 1.9, D - .2, 2); crates(c, W - 1.2, D - .3, 2); }
      else { rack(c, u + 1.55, D - .28); barrels(c, .5, D - .3, 2); c.box(...c.L.beam, u - 1.7, .3, D - .28, 1.1, .07, .3); for (const s of [-1, 1]) c.box(...c.L.beam, u - 1.7 + s * .42, 0, D - .28, .08, .3, .26); }
      if (c.steam) { c.tube(...COPPER, [x0 - .06, .2, 1.4], [x0 - .06, t.top + .5, 1.4], .08, .08); c.shape(...COPPER, c.geo.dome, .2, .05, 2.1, .6, 1.5, .6); stack(c, W - .35, .5, t.peak + .9, .16); }
      flag(c, x1 - .5, z1 - .2, t.top, 2);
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
      const { W, D } = c, u = c.door;
      if (c.fut) {
        const at = (i, s, y) => { const a = (i + .5) * Math.PI / 4, X = W / 2, Z = D / 2; return [X + Math.cos(a) * s * (W / 2 - .1), y, Z + Math.sin(a) * s * (D / 2 - .1)]; };
        const ring = (mat, a, ya, b, yb) => { for (let i = 0; i < 8; i++) c.quad(...mat, at(i, a, ya), at(i + 1, a, ya), at(i + 1, b, yb), at(i, b, yb)); };
        ring(c.L.base, 1, 0, .98, .25); ring(c.L.wall, .97, .25, .72, 1.9); ring(['glass', c.L.glass], .74, 1.9, .86, 2.5); ring(['glow', c.L.light], .75, 1.84, .75, 1.92); ring(c.L.wall2, .9, 2.5, .8, 2.85); ring(c.L.roof, .8, 2.85, 0, 2.95);
        ring(['paint', c.team], .85, 1.15, .82, 1.35);
        c.box(...c.L.wall2, u, 0, D - .7, 1.5, 1.4, 1.1); door(c, u, D - .14);
        mast(c, W / 2 + .7, D / 2 - .5, 2.9, 1.7); return dish(c, W / 2 - .8, D / 2, 2.9, .62);
      }
      const t = hall(c, .4, .4, W - .4, D - .75, c.junk ? 2 : c.r(14, 0) > .5 && c.F < 1.5 ? 3 : 2, { door: u, sign: c.mod ? 1.76 : undefined });
      if (c.mod || c.junk) {
        if (c.junk) patches(c, t); else { fittings(c, t); c.box(...c.T.trim, u, 1.42, D - .45, 2, .12, .8); for (const s of [-1, 1]) c.tube(...c.L.steel, [u + s * .9, 0, D - .15], [u + s * .9, 1.42, D - .15], .045, .045); }
        dish(c, 1.4, 1.3, t.top + .08, .7); mast(c, W - 1.3, 1.2, t.top + .08, 1.9); for (const s of [-1, 1]) bags(c, u + s * 1.1, D - .2, u + s * 1.9, D - .2, 3);
      } else if (c.vic) { belfry(c, W / 2, (.4 + D - .75) / 2, t.flat ? t.top + .1 : t.peak - .3, .95); for (const x of [.8, W - 1]) rack(c, x + .1, D - .3);
      } else { // a watch tower on the corner
        const X = W - .85, h = t.top + 1.35; drum({ ...c, L: { ...c.L, wall: c.stone } }, X, .9, .62, h); spire(c, X, .9, .62, h + .5); for (const x of [.6, W - 1.2]) rack(c, x + .2, D - .3); if (c.steam) { stack(c, .35, .6, t.peak + .8, .2); c.tube(...COPPER, [.3, .2, 1.5], [.3, t.top, 1.5], .07, .07); }
      }
      flag(c, .8, D - 1, t.top, 2);
    },
    motorpool(c) {
      const { W, D } = c, z1 = c.mod || c.fut ? 2.7 : 2.2; // the wings of a barn door stay off the yard
      const t = hall(c, .3, .3, W - .3, z1, 1, { door: c.door, floor: c.T.tenement ? 2.4 : 2, gap: beside([1.6, 1.9], [W - 1.6, 1.9]) });
      if (c.junk) patches(c, t); if (c.mod || c.fut) { roller(c, 1.6, z1 + .08); roller(c, W - 1.6, z1 + .08); if (c.mod) fittings(c, t); } else { barn(c, 1.6, z1 + .08, 1.7, 1.5); barn(c, W - 1.6, z1 + .08, 1.7, 1.5, { open: false }); }
      // Painted bays, two vehicles, a pump and a store of drums.
      if (!c.old) for (let i = 0; i <= 4; i++) c.box('paint', '#e6e2cf', 1 + i * 1.5, .035, 6, .06, .01, 2.1);
      truck(c, 1.75, 6); if (c.r(5, 1) > .3) truck(c, W - 1.75, 6); else crates(c, W - 2.1, 6, 4);
      if (!c.old) { c.box('paint', c.team, W - .5, 0, 3.6, .4, .95, .34); c.box('paint', '#f2efe2', W - .5, .5, 3.79, .26, .22, .03); c.box('paint', c.L.trim, W - .5, .95, 3.6, .5, .07, .44); } else for (const x of [W - .55, W - .4]) wheelOf(c, x, 3.2);
      for (let i = 0; i < 4; i++) c.shape(...(c.old ? ['planks', '#9b7a58'] : ['paint', i % 2 ? c.team : '#50635a']), c.geo.barrel, .28 + (i % 2) * .42, .32, 3.3 + (i >> 1) * .42, .4, .62, .4);
    },
    factory(c) {
      const { W, D } = c, u = c.door, z0 = .4, z1 = D - 1;
      if (c.mod || c.fut) { // a long hall under a saw-tooth roof, its glass towards the light
        const x0 = .35, x1 = W - .35, Z = D - .6, n = 2 + Math.floor(c.r(15, .5) * 3), step = (x1 - x0) / n, t = hall(c, x0, .35, x1, Z, 1, { door: u, floor: 2, roof: 'flat', clearRoof: true, gap: beside([2.9, 2.3]) }), h = t.top + .1;
        for (let i = 0; i < n; i++) {
          const a = x0 + .1 + i * step, b = a + step - .2, y = h + 1.1, p = z0 + .05, q = Z - .1;
          c.quad(...c.L.roof, [a, h, p], [a, h, q], [b, y, q], [b, y, p]); c.quad('glass', c.L.glass, [b, h, p], [b, h, q], [b, y, q], [b, y, p]);
          for (const z of [p, q]) c.tri(...c.L.wall, [a, h, z], [b, h, z], [b, y, z]);
          c.box(...c.T.trim, b, y - .06, (p + q) / 2, .14, .12, q - p + .2); if (!c.low) for (let v = p; v <= q + .01; v += (q - p) / 5) c.box(...c.T.trim, b + .02, h, v, .07, 1.1, .07);
        }
        if (c.fut) c.box('glow', c.L.light, W / 2, .32, Z + .06, W - .8, .05, .05); else fittings(c, t);
        roller(c, 2.9, Z + .08, 2.1, 1.45); for (let i = 0; i < 1 + Math.floor(c.r(6, .4) * 3); i++) chimney(c, 1 + i * 1.3, .85, 4.9 - i * .5, .32); return crates(c, W - 1, D - .28, 2);
      }
      if (c.junk) { // an old works: a light floor on the roof, a boiler outside and a shelter of timber
        const x0 = 2, x1 = W - .4, t = hall(c, x0, z0, x1, z1, 2, { door: u, roof: 'flat', clearRoof: true, gap: beside([3.2, 1.4]) }), h = t.top; patches(c, t);
        c.box(...c.L.wall, 4.8, h, 2.2, 4, .8, 2); lights(c, 2.8, 1.2, 6.8, 3.2, h + .25, { h: .36, every: .8 }); c.box(...RUST, 4.8, h + .8, 2.2, 4.3, .1, 2.3);
        stack(c, 1, 1, 6.2, .42); boiler(c, 1.05, 2.9, 1.5, .46); pipe(c, .1, [1.4, 1.5, 2.9], [1.4, 2.2, 2.9], [2.1, 2.2, 2.9]); barn(c, 3.2, z1 + .08, 1.4, 1.3); canopy(c, 2.1, z1, 4.4, D - .15, 2, .35); coal(c, .95, 4.3, .65);
        for (let i = 0; i < 9; i++) { const X = 6.5 + c.r(480 + i, (i * .37) % 1) * 1.1, V = D - .8 + c.r(490 + i, (i * .61) % 1) * .6; i % 3 ? c.tube(...IRON, [X, .05 + i * .03, V], [X + .5 - (i % 4) * .3, .2 + i * .05, V + .2], .05, .05) : c.box(...RUST, X, .02 * i, V, .5, .08, .4); } return flag(c, x1 - .6, 1, h + .1, 1.6);
      }
      if (c.vic) { // floors of tall windows, a chimney to be seen from afar
        const x1 = 6.7, t = hall(c, .4, z0, x1, z1, c.T.tenement ? 3 : 2, { door: u, floor: 1.65, window: [.66, 1.02], gap: beside([3.2, 1.2]) }); lantern(c, t);
        stack(c, 7.25, 1, 7.4, .44); barn(c, 3.2, z1 + .08, 1.1, .85); canopy(c, 2.3, z1, 4.1, D - .2, 1.85, .2, ['paint', '#55605c']); boiler(c, 7.2, 3.2, 1.1, .36); crates(c, .5, D - .5, 4); barrels(c, 1.6, D - .5, 2); wheelOf(c, 6.6, D - .6, .5); return flag(c, 1, z0 + 1, t.top, 2);
      }
      // A mill with a wheel, or boilers, to drive it.
      const x0 = 3.1, x1 = W - .4, t = hall(c, x0, z0, x1, z1, 2, { door: u, dormers: true, gap: beside([4.1, 1.2]) }); barn(c, 4.1, z1 + .08, 1.1, 1.15);
      const back = { ...across(c) }; waterwheel(c, 1.5, c.steam ? 4 : 3.3, 1.25, .6); stack(c, 1.7, 1, t.peak + (c.steam ? 1.4 : .5), c.steam ? .46 : .4); if (c.steam) { boiler(back, 1.6, .6, 2, .36); pipe(c, .09, [.6, 1.3, 1.5], [.6, 2.4, 1.5], [3.2, 2.4, 1.5]); stack(c, 2.5, .7, t.peak + .6, .24); } else coal(c, .9, 1.4, .6);
      crates(c, 6.6, D - .5, 4); barrels(c, 5.2, D - .25, 1); flag(c, x1 - .6, 2.3, t.top, t.peak - t.top + 1.2);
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
      hall(c, 4.3, .35, 8.65, 1.6, 1, { name: false, floor: 1.4, n: 1 });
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
      hall(c, .3, 5.95, 2.75, 6.8, 1, { door: c.door, floor: 1.35, pitch: .5, window: [.4, .5] });
    },
    lab(c) {
      const { W, D } = c, u = c.door, x0 = .4, x1 = W - .4;
      if (c.medieval) { // an alchemist's house: stills under a lean-to and a turret to watch the stars
        const z1 = D - 1, t = hall(c, x0, .5, x1, z1, 2, { door: u, dormers: true }), X = 1.05, Z = 4.7, H = t.top + 1.5;
        canopy(c, 3.5, z1, x1, D - .1, 1.45, .25); still(c, 4, D - .5, .8); still(c, 5, D - .5, .6); c.tube(...c.stone, [X, 0, Z], [X, H, Z], .9, .78); c.shape(...c.L.beam, c.geo.barrel, X, H, Z, 1.8, .14, 1.8); c.shape(...c.L.roof, c.geo.cone, X, H + .8, Z, 2.2, 1.5, 2.2);
        for (let y = .9; y < H - .5; y += 1.2) { c.box('glass', c.L.glass, X, y, Z + .9 - y * .03, .28, .5, .08); c.box(...c.T.trim, X, y - .08, Z + .9 - y * .03, .4, .08, .14); } c.tube('paint', '#c9974f', [X + .3, H - .7, Z + .3], [X + .9, H - .1, Z + 1.1], .1, .15); return flag(c, x1 - .5, 1.5, t.top, t.peak - t.top + 1.2);
      }
      if (c.junk) { const t = hall(c, x0, .5, x1, D - 1, 1, { door: u, floor: 1.8, roof: 'flat', clearRoof: true, sign: 1.98 }); patches(c, t); canopy(c, 1.5, D - 1, 3.5, D - .1, 1.6, .2); greenhouse(c, 3.7, D - .9, W - .2, D - .15, .9, .4); mast(c, x1 - .6, 1.1, 1.9, 2.4); dish(c, x0 + .9, 1.3, 1.9, .75); for (const x of [2.6, 3.5]) c.shape(...c.L.tank, c.geo.barrel, x, 2.3, 1.3, .75, .95, .75); still(c, .6, D - .5, .8); return flag(c, x0 + .3, D - 1.3, 1.95, 1.5); }
      // A dome: an observatory that opens for its telescope, a radome or a glass house. A wing of glass, boilers or offices beside it.
      const t = hall(c, x0, 2.5, x1, D - .55, 1, { door: u, floor: c.T.tenement ? 2.3 : Math.max(c.F, 1.75), ...(c.mod && { clearRoof: true }) }), X = 2, Z = 1.95, R = 1.65, drum = c.old ? c.stone : c.L.wall, y = t.top + .3;
      c.shape(...drum, c.geo.barrel, X, y / 2, Z, R * 2, y, R * 2); for (const [h, s, q] of [[.12, 2.1, .24], [y, 2.12, .16]]) c.shape(...(c.old ? c.L.base : c.T.trim), c.geo.barrel, X, h, Z, R * s, q, R * s);
      c.shape(...(c.old ? DOME : c.fut ? [c.night ? 'paint' : 'glass', c.L.glass] : ['paint', '#f1f2ec']), c.geo.dome, X, y + .06, Z, R * 1.96, R * 1.8, R * 1.96);
      if (c.old) { c.box('paint', c.L.dark, X, y + .45, Z + R * .6, .5, .85, .8); c.tube('paint', '#c9974f', [X, y + .7, Z + .5], [X, y + 1.7, Z + R + .6], .17, .24); for (let i = 0; i < 8 && !c.low; i++) { const a = i * Math.PI / 4; c.tube('paint', '#5f8f7c', [X + Math.cos(a) * R * .98, y + .08, Z + Math.sin(a) * R * .98], [X + Math.cos(a) * R * .7, y + R * .66, Z + Math.sin(a) * R * .7], .03, .03); } }
      else if (c.fut) for (let i = 0; i < 3; i++) c.shape('glow', i ? c.L.light : '#ff7ad9', c.geo.leaves, X + Math.cos(i * 2.1) * .5, y + .7 + i * .25, Z + Math.sin(i * 2.1) * .5, .5, .5, .5);
      else for (const [h, s] of [[.4, 1.94], [.95, 1.66]]) c.shape('paint', '#cfd4cc', c.geo.barrel, X, y + h, Z, R * s, .04, R * s);
      if (c.vic) greenhouse(c, 3.85, .4, x1, 2.3, 1.2, .5);
      else if (c.steam) { boiler(c, 4.7, 1.4, 1.6, .44); stack(c, 5.5, .6, 5, .24); pipe(c, .09, [4.9, 1.6, 1.5], [4.9, 2.3, 1.5], [3.3, 2.3, 1.7]); still(c, 5, D - .3, .6); }
      else { hall(c, 3.9, .4, x1, 2.5, 1, { name: false, n: 1, floor: 1.35, roof: 'flat', clearRoof: true }); if (c.r(7, 0) > .5) mast(c, 4.8, 1.4, 1.4, 2.2); else dish(c, 4.8, 1.4, 1.4, .8); for (let i = 0; i < 3; i++) tank(c, 4.3 + i * .42, 3.2, .17, 1, t.top + .08, false); if (c.mod) fittings(c, t); }
      flag(c, x1 - .5, D - .9, t.top, c.old ? t.peak - t.top + 1.2 : 1.6);
    },
    power(c) {
      const { W, D } = c, x1 = W - .35;
      const t = hall(c, 3.6, 3.15, x1, D - .5, 1, { door: c.door, floor: c.T.tenement ? 2.3 : 1.85 });
      if (c.junk) patches(c, t); if (c.mod) fittings(c, t);
      if (c.old) { // a boiler house with tall stacks and a coal heap
        const big = hall(c, .35, .35, x1, 3.15, 1, { name: false, n: 1, floor: 2.5, window: [.7, 1.3], ridge: 'x' }); lantern(c, big);
        for (const u of [1.2, 2.9]) stack(c, u, 3.6, 6.2, .42);
        coal(c, 1.8, D - 1, 1.1); boiler(c, 1.9, 4.2, 1.3, .32, .15);
      } else if (c.fut) { // a reactor held between rings
        c.shape(...c.L.base, c.geo.barrel, 2.1, .35, 2.3, 3.7, .7, 3.7); c.shape('glow', c.L.light, c.geo.leaves, 2.1, 2.1, 2.3, 1.9, 1.9, 1.9);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a), z = Math.sin(a), at = (r, y) => [2.1 + x * r, y, 2.3 + z * r]; c.tube(...c.L.wall2, at(1.6, .6), at(1.45, 2.2), .14, .1); c.tube(...c.L.wall2, at(1.45, 2.2), at(.5, 3.4), .1, .06); }
        c.shape(...c.L.wall, c.geo.barrel, 2.1, 3.45, 2.3, 1.3, .22, 1.3); c.shape('paint', c.team, c.geo.barrel, 2.1, .72, 2.3, 3.5, .1, 3.5);
        for (const v of [1, 1.9, 2.7]) tank(c, 5.2, v - .1, .36, 1.6, 0, false);
      } else if (c.junk || c.r(10, 0) > .5) { // oil fired: a boiler block with a row of stacks
        const big = hall(c, .4, .4, 3.5, 3.6, 1, { name: false, n: 1, floor: 2.6, roof: 'flat' }); if (c.junk) patches(c, big);
        for (let i = 0; i < 3; i++) chimney(c, 4.2 + i * 1.05, 1.3, 5.2, .3);
        for (let i = 0; i < 3; i++) pipe(c, .12, [3.5, 1.5 + i * .25, .8 + i * .5], [4.2 + i * 1.05, 1.5 + i * .25, .8 + i * .5], [4.2 + i * 1.05, 1.5 + i * .25, 1.3]); tank(c, 1.3, 4.6, .6, .9, 0, false);
      } else { // a cooling tower
        const n = c.low ? 10 : 24, X = 1.95, Z = 2.2, prof = [[.35, 1.6], [.9, 1.42], [1.9, 1.2], [2.9, 1.08], [3.7, 1.12], [4.3, 1.24]], at = (i, [y, r]) => [X + Math.cos(i * Math.PI * 2 / n) * r, y, Z + Math.sin(i * Math.PI * 2 / n) * r];
        for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) c.quad('concrete', '#dcd8c6', at(i, prof[j - 1]), at(i + 1, prof[j - 1]), at(i + 1, prof[j]), at(i, prof[j]));
        for (let i = 0; i < n; i += c.low ? 2 : 1) { c.tube('concrete', '#c4c0b0', at(i, [0, 1.68]), at(i + .5, [.38, 1.6]), .05, .05); c.tube('concrete', '#c4c0b0', at(i + 1, [0, 1.68]), at(i + .5, [.38, 1.6]), .05, .05); } for (const q of [[.36, 1.62], [4.28, 1.26]]) for (let i = 0; i < n; i++) c.tube('concrete', '#cfcaba', at(i, q), at(i + 1, q), .07, .07);
        c.shape('paint', '#3b3f3a', c.geo.barrel, X, 3.6, Z, 2.1, .05, 2.1); smoke(c, X, Z, 4, 1.1, '#e6e6e2');
        for (const v of [.9, 2]) { c.box(...c.L.steel, 5.2, .1, v, 1.3, .9, .7); for (let i = 0; i < 6 && !c.low; i++) c.box('paint', '#878d84', 4.7 + i * .2, .2, v + .38, .05, .7, .08); for (const s of [-.35, 0, .35]) { c.tube('paint', '#7c4c36', [5.2 + s, 1, v], [5.2 + s, 1.45, v], .08, .05); c.tube('paint', '#33362f', [5.2 + s, 1.45, v], [5.2 + s, 2.3, 1.45], .014, .014); } } // transformers under their wires
        for (const x of [4.6, 5.8]) c.tube(...c.L.steel, [x, 0, 1.45], [x, 2.5, 1.45], .05, .05); c.box(...c.L.steel, 5.2, 2.3, 1.45, 1.4, .07, .07);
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
    // ---- What every set has: houses, trade and supplies ----
    warehouse(c) {
      const { W, D } = c, u = c.door, x0 = .35, x1 = W - .35, z0 = .35, z1 = D - .95, B = 2.4;
      if (c.junk) { // a tin hall, open at the front
        const k = across(c); c.box(...c.L.base, W / 2, 0, (z0 + z1) / 2, x1 - x0 + .1, .5, z1 - z0); vault(k, z0, x0, z1, x1, .5, 2.9, RUST, c.L.wall2);
        barn(c, 3.1, z1, 2.4, 1.9); door(c, u + .1, z1); c.box('glass', c.L.glass, 3.1, 2.35, z1 + .02, 1.6, .4, .06); flag(c, 3.1, z1 - .2, 3.35, 1.1);
        bags(c, .4, D - .3, 1.5, D - .3, 3); crates(c, W - 1.1, D - .5, 4); return barrels(c, .5, z1 + .2, 2);
      }
      const big = c.mod || c.fut, t = hall(c, x0, z0, x1, z1, c.vic ? c.T.tenement ? 3 : 2 : 1, { door: u, floor: big ? 2.3 : c.vic ? c.F : Math.max(c.F * 1.15, 1.8), window: big ? [1, .42] : [.44, .46], gap: beside([B, 1.9], ...(big ? [[7, .8]] : [])) });
      barn(c, B, z1 + .09, c.vic ? 1.5 : 1.8, c.vic ? 1 : 1.5);
      if (c.mod) { barn(c, 6.95, z1 + .09, .9, 1.5, { open: false }); fittings(c, t); if (!t.flat) for (let i = 0; i < 4; i++) { const x = x0 + 1.2 + i * (x1 - x0 - 2.4) / 3; c.shape(...c.L.steel, c.geo.barrel, x, t.peak + .08, (z0 + z1) / 2, .4, .4, .4); c.shape(...c.L.steel, c.geo.dome, x, t.peak + .26, (z0 + z1) / 2, .5, .24, .5); } for (const s of [-1, 1]) c.box('paint', '#e9bb3a', B + s * 1.25, 0, D - .35, .14, .7, .14); }
      else if (c.vic && !c.T.tenement) { // goods go up by rope to a door on the floor above
        const y = t.top - 1.1; c.box(...c.T.trim, B, y - .06, z1 + .06, 1.1, 1.08, .14); c.box(...WOOD, B, y, z1 + .1, .9, .96, .12); c.box('paint', c.L.dark, B, y, z1 + .17, .03, .96, .01); c.box(...c.L.beam, B, t.top + .02, z1 + .35, .13, .13, 1); c.tube('paint', c.L.dark, [B, t.top, z1 + .75], [B, 1.7, z1 + .75], .018, .018); c.box(...WOOD, B, 1.35, z1 + .75, .4, .34, .34);
      } else if (c.old) { for (const x of [x0 + .1, W / 2, x1 - .1]) { c.box(...c.stone, x, 0, z0 - .12, .34, 1.1, .34); } logs(c, 4.3, D - .4, 3, 1); wheelOf(c, 6.7, D - .7); if (c.steam) { boiler(c, 6.4, D - .4, 1.3, .3, .15); crane(c, .75, D - .5, 2.5, 1.1); } }
      crates(c, .55, D - .5, 3); if (c.old) barrels(c, 3.75, D - .45, 2); flag(c, x1 - .5, z1 - .3, t.top, 2.2);
    },
    foundry(c) { // a blacksmith, an iron mill, an iron foundry or a steel mill
      const { W, D } = c, u = c.door, z0 = .4;
      if (c.fut) {
        hall(c, 3, z0, W - .35, D - .7, 1, { door: u, floor: 2, gap: beside([5.9, 1]) }); barn(c, 5.9, D - .62, 1, 1.3, { fire: true });
        c.shape(...c.L.base, c.geo.barrel, 1.5, .5, 2, 2.3, 1, 2.3); c.shape(...c.L.wall, c.geo.barrel, 1.5, 1.7, 2, 1.7, 1.4, 1.7); c.shape('glow', '#ff9a4a', c.geo.barrel, 1.5, 2.45, 2, 1.5, .12, 1.5); for (let i = 0; i < 4; i++) { const a = Math.PI * (i / 2 + .25); c.tube(...c.L.wall2, [1.5 + Math.cos(a) * 1.15, .9, 2 + Math.sin(a) * 1.15], [1.5 + Math.cos(a) * .9, 3.3, 2 + Math.sin(a) * .9], .1, .06); }
        c.shape('paint', c.team, c.geo.barrel, 1.5, 3.3, 2, 2, .14, 2); pipe(c, .1, [1.5, 1.6, 2.8], [1.5, 1.6, 4.4], [3, 1.6, 4.4]); return crates(c, .7, D - .6, 4);
      }
      if (c.mod) { // the blast furnace, its stoves and the long hall where the steel is rolled
        const z1 = D - .9, t = hall(c, 2.95, z0, W - .35, z1, 1, { door: u, sign: 1.76, floor: 2.6, ridge: 'z', window: [.9, .9], gap: beside([5.75, 1.2]) }); lantern(c, t); fittings(c, t); barn(c, 5.8, z1 + .09, 1.05, 1.6, { fire: true }); c.box('paint', c.team, u, 1.45, z1 + .3, 1.3, .1, .6);
        const X = 1.45, Z = 1.7, m = ['paint', '#8c5b46'];
        c.shape(...c.L.base, c.geo.barrel, X, .35, Z, 2.1, .7, 2.1); c.tube(...m, [X, .6, Z], [X, 2, Z], .62, .88); c.tube(...m, [X, 2, Z], [X, 3.9, Z], .88, .42); c.tube(...c.L.steel, [X, 3.9, Z], [X, 4.6, Z], .3, .3); c.box('glow', '#ff8a3a', X, .7, Z + .68, .4, .34, .2);
        for (const y of [1.2, 2.1, 3.1]) c.shape('paint', c.L.trim, c.geo.barrel, X, y, Z, y > 3 ? 1.6 : 2, .07, y > 3 ? 1.6 : 2); for (const a of [.8, 2.4, 3.9, 5.5]) c.tube('paint', c.L.trim, [X + Math.cos(a) * 1.05, 0, Z + Math.sin(a) * 1.05], [X + Math.cos(a) * .8, 3.5, Z + Math.sin(a) * .8], .05, .05);
        pipe(c, .17, [X, 4.5, Z], [X + .9, 5.2, Z], [2.6, 3.3, .9], [3.2, 3.3, .9]); tank(c, .75, 3.6, .38, 2.2, 0, true); tank(c, 1.65, 3.6, .38, 2.2, 0, false); chimney(c, W - .9, 1, 3.6, .26, 2.4); c.tube(...c.L.steel, [.6, .2, 5.2], [X, 3.9, Z], .11, .11);
        coal(c, .95, D - .75, .7); for (let i = 0; i < 6; i++) c.tube('paint', '#9a6a52', [1.9, .1 + (i / 3 | 0) * .17, D - .8 + i % 3 * .18], [3.5, .1 + (i / 3 | 0) * .17, D - .8 + i % 3 * .18], .07, .07); return flag(c, W - .8, z1 - .3, t.top, 2);
      }
      if (c.vic) { // a hall with its gable to the front and a row of stacks
        const x0 = 2.3, x1 = W - .4, z1 = D - .85, t = hall(c, x0, z0, x1, z1, 1, { door: u, floor: 2.5, ridge: 'z', window: [.62, 1.3], gap: beside([3.2, 1]) }); lantern(c, t); barn(c, 3.2, z1 + .09, 1.1, 1.1, { fire: true });
        stack(c, 1.5, .95, 7, .42); stack(c, 1.5, 2.35, 6.2, .36); boiler(c, 1.15, 3.55, 1.5, .4); crane(c, .8, D - .55, 2.8, 1.5); coal(c, W - .85, D - .4, .45); for (let i = 0; i < 3; i++) c.box(...IRON, 2.2 + i * .05, i * .12, D - .35, .9, .1, .3);
        return flag(c, x1 - .6, z1 - .4, t.top, 2.2);
      }
      // The forge, or the furnace, in the yard beside the house.
      const mill = c.steam || c.junk, x0 = 2.7, x1 = W - .4, z1 = D - .75, t = hall(c, x0, z0, x1, z1, c.steam && c.F < 1.5 ? 2 : 1, { door: u, ridge: 'z', floor: c.steam && c.F < 1.5 ? c.F : Math.max(c.F, 1.75), gap: beside([5.9, 1]) }), Y = Math.min(t.top - .05, 1.95); if (c.junk) patches(c, t);
      barn(c, 5.85, z1 + .09, .95, 1.2, { fire: true });
      if (mill) { // a blast furnace in a cage of timber, fed from above
        stack(c, 1.4, 1.5, 5.4, .8); c.shape(...c.stone, c.geo.barrel, 1.4, .55, 1.5, 2.1, 1.1, 2.1); c.box('glow', '#ff8a3a', 1.4, .2, 2.55, .5, .5, .1); c.box('paint', c.L.dark, 1.4, .15, 2.52, .7, .7, .1);
        for (const y of [2.3, 3.8]) { c.box(...WOOD, 1.4, y, 1.5, 2.1, .08, 2.1); c.box(...c.L.beam, 1.4, y + .42, 2.5, 2.1, .06, .06); c.box(...c.L.beam, .38, y + .42, 1.5, .06, .06, 2.1); } for (const i of [-1, 1]) for (const j of [-1, 1]) c.tube(...c.L.beam, [1.4 + i, 0, 1.5 + j], [1.4 + i * .95, 4.4, 1.5 + j * .95], .07, .06);
        c.tube(...c.L.beam, [1.4, 4.2, 2.3], [.5, 4.9, 3.4], .06, .05); c.tube('paint', c.L.dark, [.5, 4.9, 3.4], [.5, 1.8, 3.4], .016, .016); c.shape(...WOOD, c.geo.barrel, .5, 1.6, 3.4, .4, .4, .4);
        if (c.steam) { waterwheel(c, 1.5, 3.75, 1.15, .5); boiler(c, 1.2, D - .55, 1.5, .34, .2); } else { coal(c, 1.1, 4, .8); logs(c, 1.3, D - .6, 3, 1.6); }
      } else { // the smith at work under a lean-to
        stack(c, 1.2, .95, t.peak + .7, .46, 0); c.box(...c.stone, 1.2, 0, 1.55, 1.3, .72, .8); c.box('glow', '#ff8a3a', 1.2, .7, 1.6, .8, .1, .46); c.shape('paint', '#6f4a30', c.geo.leaves, 2.1, .7, 1.5, .62, .36, .4); canopy(across(c), z0 + .1, x0 - .02, 3.6, .2, Y, .38);
        c.box(...c.L.beam, 1.4, 0, 2.75, .42, .42, .42); c.box(...IRON, 1.4, .42, 2.75, .62, .1, .2); c.box(...IRON, 1.4, .52, 2.75, .4, .12, .24); c.shape(...IRON, c.geo.cone, 1.75, .55, 2.75, .16, .14, .16); c.shape(...WOOD, c.geo.barrel, .6, .3, 2.9, .5, .6, .5); c.shape('paint', '#5f7f88', c.geo.barrel, .6, .6, 2.9, .42, .03, .42);
        coal(c, .95, 4.5, .6); rack(c, 2.05, D - 1.3, 5); logs(c, 1, D - .35, 2, 1.3); for (const x of [6.1, 6.5]) wheelOf(c, x, D - .35);
        for (let i = 0; i < 4 && !c.low; i++) c.tube(...IRON, [x0 - .12, 1.25, 1 + i * .3], [x0 - .12, .95 - (i % 2) * .12, 1 + i * .3], .03, .05); // tools on the wall
      }
      flag(c, x1 - .5, z1 - .3, t.top, 2);
    },
    workshop(c) { // joiners, wheelwrights and mechanics
      const { W, D } = c, u = c.door, x0 = .35, x1 = 5.35, z0 = .45, z1 = D - .8, t = hall(c, x0, z0, x1, z1, c.T.tenement ? 2 : 1, { door: u, floor: Math.max(c.F, 1.75), gap: beside([2, 1.9]) });
      if (c.junk) { patches(c, t); c.box(...c.L.wall, 2.1, t.top - .1, z1 + .1, 3.3, .9, .12); c.box('paint', c.team, 2.1, t.top + .15, z1 + .18, 2.7, .42, .05); } if (c.mod) { fittings(c, t); lantern(c, t); } if (c.vic) lantern(c, t);
      barn(c, 2, z1 + .09, 1.7, c.vic ? .8 : 1.3, { fire: !c.mod });
      const k = across(c), Y = Math.min(t.top - .05, 1.9); canopy(k, z0 + .3, x1 + .02, z1 - .2, W - .2, Y, .4); c.box(...WOOD, 6.05, .55, 2.2, .7, .08, 1.9); for (const z of [1.4, 3]) c.box(...c.L.beam, 6.05, 0, z, .6, .55, .1); c.box(...IRON, 6.1, .63, 1.6, .18, .16, .3); c.box(...BOARD, 6, .63, 2.4, .12, .05, 1); crates(c, 5.85, 3.9, 3);
      if (c.mod) { c.tube(...c.L.steel, [.55, 0, D - .4], [.55, 1.1, D - .4], .05, .05); c.shape(...c.L.steel, c.geo.barrel, .55, 1.7, D - .4, .62, .6, .62); pipe(c, .1, [.55, 1.8, D - .4], [.55, 2.1, D - .4], [.55, 2.1, z1]); }
      else if (c.fut) { c.tube(...c.L.wall2, [.8, 0, D - .4], [.8, 1.2, D - .4], .12, .1); c.tube(...c.L.wall2, [.8, 1.2, D - .4], [1.7, 1.7, D - .35], .09, .06); c.box('glow', c.L.light, 1.7, 1.62, D - .35, .12, .12, .12); }
      else if (c.steam) { stack(c, 1, 1.1, t.peak + 1, .3); boiler(c, .95, D - .4, 1.1, .28, .15); c.tube(...COPPER, [.7, .9, D - .43], [.7, 1.4, z1 + .1], .05, .05); } else { if (c.vic || c.junk) stack(c, 1, 1.1, t.peak + 1.1, .3, c.junk ? t.top : 0); logs(c, .8, D - .38, 2, .9); }
      if (c.old) { for (const x of [3.35, 3.7]) wheelOf(c, x, D - .45, .36); for (const s of [-1, 1]) { c.tube(...c.L.beam, [5.9 + s * .5, 0, D - .8], [5.9 + s * .5, .6, D - .45], .05, .05); c.tube(...c.L.beam, [5.9 + s * .5, 0, D - .2], [5.9 + s * .5, .6, D - .6], .05, .05); } c.tube('timber', '#f4f0e2', [5.15, .62, D - .5], [6.75, .62, D - .5], .14, .13); }
      else { barrels(c, 5.6, D - .5, 3); for (let i = 0; i < 3; i++) c.shape('paint', '#26282a', c.geo.barrel, 3.45, .1 + i * .2, D - .4, .56, .18, .56); }
      flag(c, x1 - .5, z1 - .4, t.top, 2);
    },
    armory(c) {
      const { W, D } = c, u = c.door, x0 = .75, x1 = W - .75, z0 = .5, z1 = D - 1.1, small = { window: [.24, .5], shutters: null, chimney: null, dormers: false };
      if (c.mod || c.fut) { // thick walls that lean in, and a door for a bank
        const o = .5, at = (x, z, y) => [x, y, z]; for (const [a, b, e, f] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) { const i = p => p === x0 ? x0 - o : x1 + o, j = p => p === z0 ? z0 - o + .2 : z1 + o; c.quad(...c.L.base, at(i(a), j(b), 0), at(i(e), j(f), 0), at(e, f, 1), at(a, b, 1)); }
        const t = hall(c, x0, z0, x1, z1, 1, { floor: 2, window: [.95, .26], clearRoof: true, name: false, landmarkWall: c.mod ? ['concrete', '#c9cabb'] : c.L.wall, gap: beside([u, 1]) }); hall(c, u - 1, z1 - .3, u + 1, D - .4, 1, { door: u, n: 2, floor: 1.7, roof: 'flat', clearRoof: true, landmarkWall: c.mod ? ['concrete', '#dcdccf'] : c.L.wall }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) c.box('paint', i % 2 ? '#26261f' : '#e9bb3a', u + s * .82, .1 + i * .28, D - .36, .14, .28, .08);
        mast(c, x1 - .5, 1, t.top, 1.5); crates(c, .7, D - .4, 4); if (c.mod) bags(c, 5.4, D - .25, 6.8, D - .25, 3); return flag(c, x0 + .5, 1.2, t.top, 1.8);
      }
      const castle = c.medieval && /^(comic)?(medieval|castle)$/.test(c.era), t = hall(c, x0, z0, x1, z1, c.junk ? 1 : 2, { door: u, ...small, ...(castle && { roof: 'flat', clearRoof: true }), ...(c.junk && { floor: 2.3, sign: 2 }) }), k = { ...c, L: { ...c.L, wall: c.stone } };
      if (castle) { battlements(k, x0, z0, x1, z1, t.top + .1); for (const x of [x0, x1]) { drum(k, x, z1, .6, t.top + 1); spire(c, x, z1, .58, t.top + 1.45); } hall(c, W / 2 - 1.3, 1.2, W / 2 + 1.3, 3.2, 1, { name: false, n: 3, floor: t.top + 1, ...small, window: [.01, .01], gap: () => true, pitch: .9, roof: 'gable' }); }
      if (!c.low) for (const s of [-1, 1]) for (const x of [u + s * 1.35]) { c.tube(...c.L.beam, [x, 1.2, z1 + .1], [x, 2, z1 + .3], .03, .02); for (const [r, o, m] of [[.25, .12, c.L.beam], [.21, .15, ['paint', c.team]]]) c.tube(...m, [x + s * .42, 1.3, z1 + o], [x + s * .42, 1.3, z1 + o + .06], r, .05); } // a shield by the door
      if (c.junk) { patches(c, t); canopy(c, x0, z1, x1, D - .3, 1.6, .2, WOOD); bags(c, x0 + .1, D - .3, u - .8, D - .3, 3); rack(c, 6, D - .5); crates(c, .5, D - .6, 2); }
      else { cannon(c, 1.3, 0, D - .55, 0, 1, .75); shot(c, 2.1, D - .4); shot(c, 2.6, D - .4); rack(c, 3.1, z1 + .25); if (c.steam) { boiler(c, 5.9, D - .5, 1.3, .32, .2); stack(c, W - .4, 3.6, t.peak + .9, .2); } else cannon(c, 6.1, 0, D - .55, 0, 1, .75); }
      if (c.vic) { const y = t.top - 1.1; c.box(...c.T.trim, 2.2, y - .06, z1 + .06, .9, 1.02, .14); c.box(...WOOD, 2.2, y, z1 + .1, .72, .9, .12); c.box(...IRON, 2.2, t.top + .02, z1 + .4, .12, .12, 1); c.tube('paint', c.L.dark, [2.2, t.top, z1 + .8], [2.2, 1.9, z1 + .8], .018, .018); c.box(...WOOD, 2.2, 1.6, z1 + .8, .36, .3, .3); } // arms go up by crane
      flag(c, W / 2, castle ? 2.2 : z1 - .3, castle ? t.top + 1.6 : t.top, 2);
    },
    house(c) {
      const { W, D } = c, u = c.door, x0 = .3, x1 = W - .3, z0 = .3, z1 = D - .65;
      if (c.junk) { const t = hall(c, x0, z0, x1, z1, 1, { door: u, name: false }); patches(c, t); canopy(c, x0, z1, x1, D - .1, 1.4, .15, RUST, false); c.tube(...c.L.steel, [x1 - .5, t.top, 1], [x1 - .5, t.peak + .6, 1], .08, .08); return c.shape(...c.L.tank, c.geo.barrel, W - .3, .4, z1 - .5, .5, .8, .5); }
      hall(c, x0, z0, x1, z1, c.floors, { door: u, name: false, own: true }); // one of the town's own
      if (c.steam) { const h = c.floors * c.F; c.tube(...COPPER, [.2, .3, .9], [.2, h + .6, .9], .07, .07); c.shape(...COPPER, c.geo.dome, .22, .05, 1.5, .42, 1.1, .5); }
    },
    school(c) { // a long room with tall windows, and a bell over the door
      const { W, D } = c, u = c.door, x0 = .35, x1 = W - .35, z0 = .4, z1 = D - 1.5, pz = D - .55, big = c.mod || c.fut;
      const t = hall(c, x0, z0, x1, z1, c.T.tenement ? 3 : c.mod ? 2 : 1, { name: false, floor: c.T.tenement ? c.F : c.mod ? 1.4 : 1.95, window: big ? [1.15, .8] : [Math.min(c.T.window[0], .6), c.T.tenement ? .9 : 1.1], dormers: false, veranda: undefined, facade: undefined, falseFront: undefined, gap: beside([u, 1.3]), ...(c.junk && { roof: 'gable' }) });
      const p = hall(c, u - 1, z1 - .3, u + 1, pz, 1, { door: u, n: 5, sign: big ? 1.86 : undefined, ridge: 'z', floor: big ? 1.7 : c.junk ? 1.5 : c.vic || c.T.tenement ? 3 : 2.3, window: [.3, .6], dormers: false, chimney: null, stacks: null, lucarnes: false, veranda: undefined, facade: undefined, falseFront: undefined, jetty: undefined, clearRoof: true });
      if (big) { c.box('paint', c.team, u, 1.5, pz + .15, 2.5, .12, .7); for (const s of [-1, 1]) c.tube(...c.L.steel, [u + s * 1.1, 0, D - .1], [u + s * 1.1, 1.5, D - .1], .05, .05); c.tube(...c.L.steel, [.8, 0, D - .6], [.8, 1.5, D - .6], .05, .04); c.box('paint', '#f2f2ea', .8, 1.3, D - .55, .6, .42, .05); c.shape('paint', '#d9662c', c.geo.barrel, .8, 1.34, D - .36, .3, .04, .3); if (c.mod) fittings(c, t); clock(c, u, t.top - .35, z1 + .1, .24); }
      else {
        if (c.junk) { patches(c, t); belfry(c, 1.1, D - .7, 1, .6); for (const s of [-1, 1]) c.tube(...c.L.beam, [1.1 + s * .22, 0, D - .7], [1.1 + s * .22, 1.05, D - .7], .06, .06); } else belfry(c, u, (z1 - .3 + pz) / 2, p.flat ? p.top + .1 : p.peak - .3, .78);
        if (c.vic || c.steam) clock(c, u, p.top - (p.flat ? .95 : .42), pz + .12, .3);
        for (const x of [1, W - 1]) { c.box(...c.L.beam, x, .3, D - .5, 1.1, .07, .34); for (const s of [-1, 1]) c.box(...c.L.beam, x + s * .42, 0, D - .5, .08, .3, .3); }
      }
      flag(c, W - .9, big ? 1.2 : z1 - .3, t.top, 2);
    },
    clinic(c) {
      const { W, D } = c, u = c.door, x0 = .4, x1 = W - .4, z0 = .4, z1 = D - 1, X1 = c.junk ? 4.1 : x1, big = c.mod || c.fut;
      const t = hall(c, x0, z0, X1, z1, c.vic ? c.T.tenement ? 3 : 2 : c.mod ? 2 : c.junk || c.fut ? 1 : c.floors, { door: u, ...(c.mod && { floor: 1.5 }), ...(c.junk && { floor: 1.9, roof: 'flat', clearRoof: true }), ...(c.fut && { floor: 1.9 }), sign: big || c.junk ? 2.04 : undefined, ...(!c.junk && { gap: beside([big ? 4.6 : u + 1.5, .4]) }) });
      if (big) { c.quad('paint', c.team, [u - 1.1, 1.8, z1], [u + 1.1, 1.8, z1], [u + 1.1, 1.62, D - .1], [u - 1.1, 1.62, D - .1]); for (const s of [-1, 1]) c.tube(...c.L.steel, [u + s, 0, D - .15], [u + s, 1.64, D - .15], .04, .04); cross(c, 4.6, .55, z1 + .1, .7); c.box(...c.L.base, 4.3, 0, D - .4, 2, .12, .5); for (const z of [D - .62, D - .18]) c.box(...c.L.steel, 4.3, .55, z, 2, .05, .05); if (t.flat) { c.box('paint', '#f6f4ea', 1.4, t.top + .1, 1.5, 1.2, .5, 1.2); cross(c, 1.4, t.top + .1, 2.14, .48); } if (c.mod) fittings(c, t); }
      else {
        if (c.junk) { // beds under canvas beside it, and a cross for the air
          const cloth = ['paint', '#7f8257']; for (const [a, b] of [[4.1, 4.95], [5.8, 4.95]]) { c.quad(...cloth, [a, .95, .6], [a, .95, D - .7], [b, 1.6, D - .7], [b, 1.6, .6]); c.quad(...cloth, [a, 0, .6], [a, 0, D - .7], [a, .95, D - .7], [a, .95, .6]); } for (const z of [.6, D - .7]) { c.tri(...cloth, [4.1, .95, z], [5.8, .95, z], [4.95, 1.6, z]); c.quad(...cloth, [4.1, 0, z], [5.8, 0, z], [5.8, .95, z], [4.1, .95, z]); }
          patches(c, t); cross(c, 4.95, .5, D - .67, .6); c.box('paint', '#2f8f57', 2.2, t.top + .1, 2.1, 1.7, .03, .5); c.box('paint', '#2f8f57', 2.2, t.top + .1, 2.1, .5, .03, 1.7); barrels(c, .5, D - .5, 3); bags(c, 3.4, D - .4, 4.6, D - .4, 3); canopy(c, u - 1, z1, u + 1, D - .2, 1.6, .25);
        }
        if (c.vic && !t.flat) { const X = W / 2, Z = (z0 + z1) / 2, y = t.peak - .3; c.box(...c.T.trim, X, y, Z, .9, .8, .9); c.box('glass', c.L.glass, X, y + .3, Z, .5, .36, .94); c.box('glass', c.L.glass, X, y + .3, Z, .94, .36, .5); c.shape(...DOME, c.geo.dome, X, y + .8, Z, 1, .8, 1); c.tube(...IRON, [X, y + 1.1, Z], [X, y + 1.8, Z], .03, .02); }
        if (!c.junk) cross(c, u + 1.5, .6, z1 + .13, .56);
        if (c.mid) { still(c, 4.5, D - .42, c.steam ? 1 : .8); beds(c, .2, D - .75, 1.5, D - .1); c.box(...c.L.beam, 5.3, .3, D - .4, .9, .07, .3); for (const s of [-1, 1]) c.box(...c.L.beam, 5.3 + s * .35, 0, D - .4, .07, .3, .26); } if (c.steam) stack(c, .75, .9, t.peak + 1, .2);
      }
      flag(c, x0 + .5, z1 - .3, t.top, 2);
    },
    food(c) { // a mill or silos, a kitchen and its garden
      const { W, D } = c, u = c.door, x0 = 3.35, x1 = W - .35, z0 = .5, z1 = D - .7, X = 1.65, Z = 1.75, t = hall(c, x0, z0, x1, z1, c.vic && c.T.tenement ? 2 : 1, { door: u, floor: Math.max(c.F, c.mod || c.junk ? 1.9 : 1.6), ...(c.junk && { chimney: null }), sign: c.mod || c.junk ? 2.08 : undefined });
      if (c.mod || c.junk) { c.quad('paint', c.team, [x0, 1.82, z1], [x1, 1.82, z1], [x1, 1.62, D - .1], [x0, 1.62, D - .1]); for (const x of [x0 + .1, x1 - .1]) c.tube(...c.L.steel, [x, 0, D - .14], [x, 1.64, D - .14], .035, .035); }
      if (c.fut) { c.shape(...c.L.base, c.geo.barrel, X, .2, Z, 3, .4, 3); beds(c, .6, .7, 2.7, 2.8); c.shape(c.night ? 'paint' : 'glass', '#8fd6c8', c.geo.dome, X, .35, Z, 2.8, 3.4, 2.8); c.shape('glow', c.L.light, c.geo.barrel, X, .42, Z, 2.86, .06, 2.86); for (const v of [3.6, 4.6]) tank(c, 2.5, v, .36, 1.5, 0, v < 4); return beds(c, .2, 3.5, 1.9, D - .2); }
      if (c.mod || c.junk) { // grain bins
        for (const [i, v] of (c.mod ? [1.1, 2.75] : [1.3]).entries()) { const H = c.mod ? 3.1 - i * .5 : 2.2, R = c.mod ? .72 : .95; c.shape(...(c.mod ? ['corrugated', '#d7dbdc'] : RUST), c.geo.barrel, 1.1, H / 2, v, R * 2, H, R * 2); c.shape(...(c.mod ? ['paint', '#c3c8c9'] : ['corrugated', '#a9aaa4']), c.geo.cone, 1.1, H + .3, v, R * 2.1, .6, R * 2.1); c.shape('paint', c.team, c.geo.barrel, 1.1, H * .8, v, R * 2.03, .16, R * 2.03); if (!c.low) for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; c.tube(...c.L.steel, [1.1 + Math.cos(a) * R, 0, v + Math.sin(a) * R], [1.1 + Math.cos(a) * R, H, v + Math.sin(a) * R], .025, .025); } }
        c.tube(...c.L.steel, [2.4, .2, 3.2], [1.1, 3.9, 1.1], .09, .09); c.tube(...c.L.steel, [1.1, 3.6, 1.1], [3.6, t.top + .3, 1.3], .08, .08); greenhouse(c, .25, 3.9, 3, D - .25, .9, .5); if (c.junk) { patches(c, t); for (const a of [2.35, 3]) for (const b of [.6, 1.3]) c.box(...c.L.beam, a, 0, b, .08, 2, .08); c.shape(...c.L.tank, c.geo.barrel, 2.68, 2.4, .95, .95, .8, .95); } else { chimney(c, x1 - .7, 1.2, 1.2, .2, t.top); fittings(c, t); } return flag(c, x1 - .5, z1 - .6, t.top, 1.8);
      }
      if (c.vic) { const m = hall(c, .45, .5, 2.95, 3.1, 3, { name: false, n: 7, floor: Math.min(c.F, 1.45), ridge: 'z', window: [.46, .5] }), y = m.top + .15; c.box(...c.L.beam, X, y, 3.4, .12, .12, .9); c.tube('paint', c.L.dark, [X, y, 3.75], [X, 1.9, 3.75], .018, .018); c.shape('soil', '#e4c38c', c.geo.leaves, X, 1.7, 3.75, .4, .5, .4); stack(c, W - .8, .9, t.peak + 1.8, .3); }
      else {
        const H = 3.3, n = 8, o = (i, r, y) => [X + Math.cos((i + .5) * Math.PI / 4) * r, y, Z + Math.sin((i + .5) * Math.PI / 4) * r], R = y => 1.3 - .4 * y / H;
        for (let i = 0; i < n; i++) { c.quad(...c.mill, o(i, R(0), 0), o(i + 1, R(0), 0), o(i + 1, R(H), H), o(i, R(H), H)); c.tube(...c.L.beam, o(i, R(0) + .01, 0), o(i, R(H) + .01, H), .06, .05); c.tri(...c.L.roof, o(i, R(H) + .2, H - .06), o(i + 1, R(H) + .2, H - .06), [X, H + 1.25, Z]); if (!c.low) for (const y of [H * .36, H * .7]) c.tube(...c.L.beam, o(i, R(y) + .01, y), o(i + 1, R(y) + .01, y), .04, .04); }
        c.shape(...c.stone, c.geo.barrel, X, .25, Z, 2.72, .5, 2.72); for (const y of [.75, 2]) { c.box(...c.T.trim, X, y - .06, Z + 1.18 - y * .11, .5, .62, .1); c.box('glass', c.L.glass, X, y, Z + 1.2 - y * .11, .34, .5, .1); }
        if (c.steam) { waterwheel(c, 1.5, 3.4, 1.05, .46); stack(c, 3.1, .5, t.peak + 1.5, .24); boiler(c, 1.2, D - .5, 1.4, .32, .2); }
        else { const y = 3, z = Z + 1.28, a0 = c.r(26, .1) * 1.5; c.tube(...c.L.beam, [X, y, Z], [X, y, z + .1], .1, .1); // four sails of cloth on lattice
          for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2, d = [Math.cos(a), Math.sin(a)], q = [-d[1], d[0]], at = (f, s) => [X + d[0] * f + q[0] * s, y + d[1] * f + q[1] * s, z]; c.tube(...c.L.beam, at(0, 0), at(2.1, 0), .06, .04); c.quad('paint', i % 2 || c.b.team == null ? '#e9dfc4' : c.team, at(.45, .04), at(2.05, .04), at(2.05, .46), at(.45, .46)); if (!c.low) { for (let j = 0; j < 7; j++) c.tube(...c.L.beam, at(.45 + j * .267, 0), at(.45 + j * .267, .48), .018, .018); c.tube(...c.L.beam, at(.45, .48), at(2.05, .48), .018, .018); } } }
      }
      if (!c.steam) beds(c, .25, c.vic ? 4 : 3.9, 2.9, D - .2); barrels(c, 5.95, D - .35, 2); flag(c, x1 - .5, z1 - .3, t.top, 2);
    },
  };

  // The cannon tower of the four sets.
  const SETS = {
    tower(c) { // guns to the front and to both sides, as in every style
      const a = .45, b = 2.55, X = 1.5;
      if (c.junk) { // sandbags, a deck on legs and a tin roof
        for (const [p, q, r, s] of [[.25, 2.75, 2.75, 2.75], [.25, .25, 2.75, .25], [.25, .5, .25, 2.5], [2.75, .5, 2.75, 2.5]]) bags(c, p, q, r, s, 4); c.box(...c.L.wall2, X, 0, X, 1.5, 1.3, 1.5);
        for (const x of [a, b]) for (const z of [a, b]) { c.tube(...c.L.beam, [x, 0, z], [x, 4.5, z], .09, .07); } faces(c, a, a, b, b, 'nsew', (k, p, q, at) => { k.tube(...c.L.beam, [p, .5, at], [q, 2.4, at], .05, .05); k.tube(...c.L.beam, [q, .5, at], [p, 2.4, at], .05, .05); });
        c.box(...WOOD, X, 2.5, X, 2.6, .14, 2.6); for (const [p, q, r, s] of [[.3, 2.7, 2.7, 2.7], [.3, .3, 2.7, .3], [.3, .5, .3, 2.5], [2.7, .5, 2.7, 2.5]]) bags(c, p, q, r, s, 3, 2.64); const k = { ...c, old: false }; cannon(k, X, 2.75, X + .1, 0, 1, .95); canopy(c, .2, .2, 2.8, 2.8, 4.6, .35, RUST, false);
        for (let i = 0; i < 8; i++) c.box(...c.L.beam, 2.95, .2 + i * .3, 1.5, .05, .05, .4); for (const s of [-.2, .2]) c.box(...c.L.beam, 2.95, 0, 1.5 + s, .06, 2.6, .05); return flag(c, .5, .5, 4.5, 1.1);
      }
      const k = c.mid ? { ...c, L: { ...c.L, wall: c.L.wall2, wall2: c.L.base } } : c, guns = (y, r) => { for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) cannon(c, X + dx * r, y, X + dz * r, dx, dz, .7); }, slit = y => faces(c, a, a, b, b, 'sew', (q, m, n, at) => q.box('paint', c.L.dark, X, y, at, .16, .55, .12));
      if (c.vic) { walls(k, a, a, b, b, 3.2, 1.6); slit(.7); faces(c, a, a, b, b, 'sew', (q, m, n, at, s) => { q.box('paint', c.L.dark, X, 1.95, at, .5, .42, .12); q.tube('metal', '#5b5a58', [X, 2.15, at - s * .1], [X, 2.17, at + s * .35], .12, .1); }); c.box(...c.L.wall2, X, 3.2, X, 2.5, .16, 2.5); battlements(k, a, a, b, b, 3.3); guns(3.36, .62); return flag(c, a + .25, a + .25, 3.4, 1.7); }
      const o = .28, y = 2.5; walls(k, a, a, b, b, y, y); slit(1); for (const x of [a, b]) for (const z of [a, b]) c.box(...c.L.wall2, x, 0, z, .44, 1.2, .44); // a deck of timber on a foot of stone
      c.box(...c.L.beam, X, y, X, b - a + 2 * o + .1, .16, b - a + 2 * o + .1); faces(c, a - o, a - o, b + o, b + o, 'nsew', (q, m, n, at) => { q.box(...WOOD, X, y + .16, at, n - m, .5, .09); for (const p of [m + .05, X - .5, X + .5, n - .05]) q.box(...c.L.beam, p, y + .1, at, .11, 1.5, .11); q.box(...WOOD, m + .4, y + .66, at, .7, .8, .06); q.box(...WOOD, n - .4, y + .66, at, .7, .8, .06); });
      guns(y + .4, .7); hip(c, c.L.roof, a - o, a - o, b + o, b + o, y + 1.55, 1.15, .22);
      if (c.steam) { c.tube(...c.L.beam, [X, y + 2.4, X], [X, y + 4, X], .07, .06); for (const [s, t] of [[-1, .35], [1, -.3]]) { c.tube('paint', '#e8e2d2', [X, y + 3.7, X], [X + s * .6, y + 3.7, X], .05, .05); c.tube('paint', s < 0 ? c.team : '#e8e2d2', [X + s * .6, y + 3.7, X], [X + s * 1, y + 3.7 + t, X], .07, .07); } c.tube(...COPPER, [b + .1, 0, a + .3], [b + .1, y, a + .3], .07, .07); } else flag(c, X, X, y + 2.6, 1.1);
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
  const TRACKS = { old: { top: ['dirt', '#a88c66'], edge: '#7d6547', map: '#a88c66' }, modern: { top: ['asphalt', '#8c8e92'], edge: '#c9c7bd', map: '#74767b' }, future: { top: ['paint', '#3a4753'], edge: '#5bf0e4', map: '#3a4753' },
    medieval: { top: ['dirt', '#a88c66'], edge: '#7d6547', map: '#a88c66' }, steam: { top: ['dirt', '#94805f'], edge: '#6d5a44', map: '#94805f' }, victorian: { top: ['cobble', '#a8a49c'], edge: '#8f8a80', map: '#98948b', paved: true }, salvaged: { top: ['asphalt', '#a8a294'], edge: '#8b7150', map: '#8b867a', paved: true } };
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
      else if (c.old && !look.paved && !(dx ? ns : ew)) for (const o of [.24, .68]) { const [a, b] = dx + dy > 0 ? [.5, 1] : [0, .5]; strip('paint', '#8b7150', ...(dx ? [a, o, b, o + .08] : [o, a, o + .08, b]), .04); } // ruts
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
  function draw(k, geo, town, b, signs) {
    const plan = BUILDABLE[b.kind], look = LOOKS[b.style], L = STONY.has(b.style) && CASTLE.has(b.kind) && !(b.kind === 'tower' && b.style !== 'old') ? { ...look, wall: look.wall2 } : look, W = plan[0].length, D = plan.length, rand = (n, usual) => { if (usual !== undefined && !b.seed) return usual; const v = Math.sin((b.seed + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const [du, dv] = [Math.max(0, plan[D - 1].indexOf('D')), D], row = plan.findIndex(s => s.includes('D'));
    const fit = b.kind in SORT && native(town, b, rand), trade = fit ? fit.trade : b.style, pen = skin(k, town, b.style);
    const c = { ...pen, geo, b, W, D: dv, L: tinted(fit ? LOOKS[trade] : L, { ...b, style: trade }), r: rand, team: colour(b.team) || L.trim, style: trade, old: isOld(trade) && trade !== 'salvaged' || !fit && isOld(trade), fut: trade === 'future', mod: trade === 'modern', mid: STONY.has(trade), vic: trade === 'victorian', junk: trade === 'salvaged', steam: trade === 'steam', medieval: trade === 'medieval', old1: trade === 'old',
      sheet: '#a9bccb', inked: !!INKED[DRAWN[town.era]], door: (row < 0 ? du : plan[row].indexOf('D')) + .5 };
    if (fit) { // the town's own walls and roofs
      const { T, look: l, era, home, floors } = fit, timber = T.trim[0] === 'timber' ? T.trim : c.L.beam, rocky = m => /stone|rubble|ashlar|brick|concrete|composite|c_/.test(m[0]);
      const hands = home ? skin(k, town, b.style, true) : pen, blank = { get warp() { return null; }, set warp(_) {} }; // it is turned already
      Object.assign(c, { T: { ...T, trim: l.trim || T.trim }, F: T.floor, look: l, era, floors, trade, signs, stone: rocky(l.landmarkWall) ? l.landmarkWall : T.landmarks?.Smithy?.landmarkWall || (T.period ? ['rubble', '#ffffff'] : c.L.wall2), mill: l.landmarkWall, pen: Object.defineProperties({ ...k, ...hands }, Object.getOwnPropertyDescriptors(blank)),
        L: { ...c.L, wall: l.landmarkWall, roof: l.roofs[0], beam: isOld(trade) ? timber : c.L.beam, ground: T.mud ? ['dirt', '#a8937a'] : c.L.ground, flue: c.old && (T.stacks?.[0] || T.chimney) || c.L.flue } });
    }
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
    const to = c.to = ([u, up, v]) => { const [i, j] = [[u, v], [D - v, u], [W - u, D - v], [v, W - u]][b.turn]; return [x + i, base + up, y + j]; };
    k.warp = Object.assign(to, { rigid: true });
    c.quad(...(b.ruined ? ['dirt', '#6a5a4a'] : c.L.ground), [0, 0, 0], [0, 0, D], [W, 0, D], [W, 0, 0]);
    const high = b.kind === 'house' ? c.floors * c.F + .6 : HIGH[b.kind];
    if (b.ruined) wreck({ ...c, r: n => rand(n + b.x * 3 + b.y * 5) }, plan, high); // no two wrecks alike
    else if (b.stage < 1) site(c, plan, high, b.stage);
    else { // a variation can be the other way round
      const kind = NEW.has(b.style) && SETS[b.kind] || KINDS[b.kind];
      kind(c.r(9, 0) > .5 && !plan.some(s => s.includes('.')) && b.kind !== 'gate' ? mirrored(c) : c);
    }
    k.warp = null;
    if (level == null) return;
    // A kerb from the ground round it to the level of the floor.
    const land = (town.battlefield || town.wilderness || town.openland).heights, at = (i, j) => [i, land[j][i], j], down = p => [p[0], base, p[2]];
    const edge = (p, q) => (Math.abs(p[1] - base) > .01 || Math.abs(q[1] - base) > .01) && pen.quad(...L.base, p, q, down(q), down(p));
    for (let i = x; i < x + w; i++) { edge(at(i, y), at(i + 1, y)); edge(at(i, y + h), at(i + 1, y + h)); }
    for (let j = y; j < y + h; j++) { edge(at(x, j), at(x, j + 1)); edge(at(x + w, j), at(x + w, j + 1)); }
  }
  // A variation has its own shade of wall and roof.
  function tinted(L, { seed, style, kind }) {
    if (!seed) return L;
    const f = n => { const v = Math.sin(seed * 91.7 + n * 47.3) * 43758.5453; return .84 + .2 * (v - Math.floor(v)); }, pick = (list, n) => list[Math.floor((f(n) - .84) / .2 * list.length)];
    const shade = ([m, t], n) => [m, '#' + [1, 3, 5].map((i, j) => Math.min(255, Math.round(parseInt(t.slice(i, i + 2), 16) * f(n) * (.96 + .06 * f(n + j + 5)))).toString(16).padStart(2, '0')).join('')];
    return { ...L, wall: shade([L.wall[0], pick(style !== 'steam' && STONY.has(style) && L.wall === L.wall2 ? STONES : WALLS[style], 11)], 1), wall2: shade(L.wall2, 2), roof: shade([L.roof[0], pick(ROOFS[style], 12)], 3), tank: shade(L.tank, 4) };
  }
  function mirrored(c) {
    const m = p => [c.W - p[0], p[1], p[2]];
    return { ...c, door: c.W - c.door, flipped: true, box: (a, t, x, ...r) => c.box(a, t, c.W - x, ...r), quad: (a, t, ...p) => c.quad(a, t, ...p.map(m)), tri: (a, t, ...p) => c.tri(a, t, ...p.map(m)),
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
        rect(done ? { old: '#ae8053', modern: '#b4b5ae', future: '#b9cbd3' }[b.style] || '#ae8053' : 'rgba(174,128,83,.45)', x, y, w, h);
        for (let n = 0; n < Math.max(w, h) * 3; n++) across ? rect('rgba(0,0,0,.25)', x + n / 3, y, .05, 1) : rect('rgba(0,0,0,.25)', x, y + n / 3, 1, .05);
        for (const o of [0, .88]) across ? rect(L.dark, x, y + o, w, .12) : rect(L.dark, x + o, y, .12, h);
        rect(team, x + w / 2 - .15, y + h / 2 - .15, .3, .3);
        continue;
      }
      if (b.kind === 'road' && !b.ruined) { rect(b.stage < 1 ? '#94805f' : TRACKS[b.style].map, x, y, 1, 1); if (!isOld(b.style) && (x + y) % 2) rect(b.style === 'future' ? '#5bf0e4' : '#efe8cf', x + .42, y + .42, .16, .16); continue; }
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
      const name = title(b.kind, b.style); g.font = 'bold .8px system-ui';
      const wide = g.measureText(name).width + .5;
      rect('#f4ead2', x + w / 2 - wide / 2, y + h / 2 - .55, wide, 1.1); g.fillStyle = '#111'; g.fillText(name, x + w / 2, y + h / 2 + .04);
    }
    g.restore();
  }
  // With the era of its map, for a building that is built like the town.
  const title = (kind, style, era) => CALLED[kind]?.[style === 'old' && era && kind in SORT ? tradeOf(era, style) : style] || NAMES[kind] || kind;
  // The map without what was placed on it: grass as it was, or the water under a bridge.
  function bare(town) {
    const tiles = town.tiles.map(row => [...row]);
    for (const b of town.placed) for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) tiles[j][i] = b.over ? b.over[(j - b.y) * b.w + i - b.x] : T.GRASS;
    return Object.create(town, { tiles: { value: tiles } });
  }
  return { draw, map, title, bare, high: HIGH };
})();
