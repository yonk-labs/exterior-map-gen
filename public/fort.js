// Forts: how the walls, the guns, the gatehouse and the ground inside look, in 3D and on the flat map. The layout is fortMap() in town.js.
// The rules go by whole squares. Here each wall square is cut along the true line of the wall, so slanted walls are straight.
const forts = (() => {
  // wall, trim: the masonry and its dressed stone. way: the paving behind the parapet. roof: of the gatehouse and the sentry boxes.
  // steps: the masonry slopes on the flat map. port: what looks out of the wall, a gun or a slit.
  // yard, parade, ditch: what one walks on inside, in the middle and in a dry ditch. The third entry is the color on the flat map.
  const STONE = { map: '#a39c8c', steps: '#a59e8e', port: 'gun', wall: ['ashlar', { isColor: true, r: 1.5, g: 1.42, b: 1.26 }], trim: ['concrete', '#f0e6d0'], way: ['paving', '#cfc4ae', '#b9ae94'], roof: ['slate', '#8090a8'], yard: ['paving', '#d6ccb8', '#cbc1aa'], parade: ['concrete', '#e0d6bf', '#ddd2b6'], ditch: ['dirt', '#b9a27c', '#a8926c'] };
  const BRICK = { ...STONE, map: '#a8604e', steps: '#b0826e', wall: ['brick', { isColor: true, r: .74, g: .52, b: .54 }], trim: ['concrete', '#f2e4c8'], roof: ['slate', '#7f8ca0'] };
  const SKINS = {
    renaissance: BRICK, colonial: BRICK, country: BRICK, american: BRICK, victorian: BRICK, newyork: BRICK,
    japan: { ...STONE, map: '#8f8d84', steps: '#a3a197', port: '', wall: ['rubble', { isColor: true, r: 1.02, g: 1.18, b: 1.5 }], trim: ['plaster', '#f6f1e4'], way: ['dirt', '#d6c6a4', '#c4b48e'], roof: ['tile', '#586070'], yard: ['dirt', '#e0d4b6', '#d2c5a2'], parade: ['dirt', '#ece2c8', '#e0d5b4'] },
    west: { ...STONE, map: '#cfa274', steps: '#bd925f', wall: ['plaster', '#cfa274'], trim: ['plaster', '#e6c49a'], way: ['dirt', '#dcb888', '#c9a672'], yard: ['dirt', '#e2c398', '#d3b381'], parade: ['dirt', '#ecd2a8', '#dfc08e'], roof: ['tile', '#dcc4ae'] },
    future: { map: '#b8c6ce', steps: '#94a5af', port: 'slit', wall: ['paint', '#d4dde2'], trim: ['metal', '#9fb2bd'], way: ['metal', '#b8c6ce', '#a5b3bb'], roof: ['metal', '#6f8794'], yard: ['concrete', '#aebac2', '#aab6bd'], parade: ['concrete', '#cfd9de', '#c6d1d6'], ditch: ['concrete', '#7f8b94', '#78848c'], glow: '#5ff0ff' },
  };
  const CONCRETE = { map: '#a9a598', steps: '#9b9789', port: 'slit', wall: ['concrete', '#c2beb2'], trim: ['concrete', '#e2ddd0'], way: ['concrete', '#b2aea4', '#aba798'], roof: ['metal', '#6c7468'], yard: ['concrete', '#bdb9ae', '#bab5a6'], parade: ['asphalt', '#a8a6a0', '#908e88'], ditch: ['concrete', '#98948a', '#938e80'] };
  // A castle is of pale stone, sandstone in the West, and its yard is cobbled.
  const CASTLE = { ...STONE, yard: ['cobble', '#c9bda4', '#bdb199'], wall: ['ashlar', { isColor: true, r: 1.62, g: 1.54, b: 1.4 }] }, CASTLES = { west: { ...CASTLE, map: '#c79a68', steps: '#bd925f', wall: ['ashlar', { isColor: true, r: 1.9, g: 1.36, b: .92 }], trim: ['concrete', '#ecc694'], roof: SKINS.west.roof, yard: SKINS.west.yard, parade: SKINS.west.parade }, future: SKINS.future };
  // A stockade is of logs in every era, round a yard of trodden earth.
  const LOGGED = { ...STONE, map: '#a58a66', steps: '#b79a72', port: '', wall: ['timber', { isColor: true, r: 2.25, g: 2.95, b: 5 }], trim: ['planks', { isColor: true, r: .62, g: .58, b: .66 }], way: ['planks', { isColor: true, r: .62, g: .58, b: .66 }, '#a98d68'], roof: ['boards', { isColor: true, r: 1.7, g: 1.8, b: 1.9 }], yard: ['dirt', '#c9b08c', '#bda47e'], parade: ['dirt', '#dcc6a0', '#cfb78f'], ditch: ['dirt', '#a08a68', '#94805e'] };
  const DUSTY = { ...LOGGED, yard: SKINS.west.yard, parade: SKINS.west.parade };
  // A Japanese castle is white and grey in every era.
  const SHIRO = { ...SKINS.japan, wall: ['ashlar', { isColor: true, r: 1.3, g: 1.34, b: 1.36 }], roof: ['slate', { isColor: true, r: .62, g: .68, b: .8 }], way: ['cobble', '#c8c4b8', '#c4bca8'] };
  const skin = town => town.fort?.kind === 'shiro' ? SHIRO : town.fort?.kind === 'stockade' ? baseEra(town.era) === 'west' ? DUSTY : LOGGED : town.fort?.kind === 'castle' ? CASTLES[baseEra(town.era)] || CASTLE : SKINS[town.era.replace(/^comic(?=.)/, '')] || SKINS[baseEra(town.era)] || (/fifties|modern|nineties|comic/.test(baseEra(town.era)) ? CONCRETE : STONE);
  // Castles have ballistas before gunpowder, and cannons ever after. By the era itself: the Renaissance borrows its rules from Medieval.
  const ballistas = town => town.fort.kind === 'castle' && /^(comic)?(medieval|castle|japan)$/.test(town.era);
  const id = (x, y) => `${x},${y}`, inside = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  const edges = p => p.map((a, i) => [a, p[(i + 1) % p.length]]);

  // The part of a polygon that lies in one square.
  function clip(poly, x, y) {
    for (const [axis, at, side] of [[0, x, 1], [0, x + 1, -1], [1, y, 1], [1, y + 1, -1]]) {
      const keep = p => (p[axis] - at) * side >= 0, out = [];
      poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (keep(a)) out.push(a); if (keep(a) !== keep(b)) { const t = (at - a[axis]) / (b[axis] - a[axis]), c = [0, 0]; c[axis] = at; c[1 - axis] = a[1 - axis] + t * (b[1 - axis] - a[1 - axis]); out.push(c); } });
      poly = out;
    }
    return poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  }
  // The stretch of a line in one square, as two shares of its length. Nothing if it only touches it.
  function stretch([a, b], x, y) {
    let lo = 0, hi = 1;
    for (const [p, d, at] of [[a[0], b[0] - a[0], x], [a[1], b[1] - a[1], y]]) {
      if (Math.abs(d) < 1e-9) { if (p < at - 1e-6 || p > at + 1 + 1e-6) return null; continue; }
      const s = (at - p) / d, t = (at + 1 - p) / d;
      lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t));
    }
    return (hi - lo) * Math.hypot(b[0] - a[0], b[1] - a[1]) > .01 ? [lo, hi] : null;
  }
  const within = (poly, x, y) => edges(poly).reduce((on, [[ax, ay], [bx, by]]) => ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay) ? !on : on, false);

  // ---- 3D ----
  // What lies on a square: its material, its tint and its color on the flat map, or nothing for the land itself. Inside it goes by the place and
  // not by the tile: what is free to build on is GRASS in the rules, and paved all the same. Broken walls leave bare earth.
  const COBBLE = ['cobble', '#c4b69c', '#b9a888'], TRACK = ['dirt', '#c2a27a', '#b9a888'], PLANKS = ['planks', '#a88660', '#b08a66'], EARTH = ['dirt', '#a8906a', '#9c8560'];
  const street = town => town.fort.kind !== 'gunfort' ? COBBLE : skin(town).glow ? skin(town).way : skin(town) === CONCRETE ? CONCRETE.parade : COBBLE;
  function ground(town, x, y) {
    const { fort, openland: { heights: h } } = town, t = atGate(town, x, y) ? T.ROAD : town.tiles[y][x], L = skin(town), { out } = fortAt(fort, x + .5, y + .5);
    if ([T.WATER, T.FORD, T.CLIFF, T.TREE].includes(t)) return null;
    if (t === T.ROAD) return fort.kind !== 'stockade' && (out < 0 || inside(fort.road, x, y)) ? street(town) : TRACK; // in the field it is only a track
    if (t === T.FLOOR) return PLANKS;
    const steps = [...L.wall, L.steps];
    if (out > 0) return fort.wet || !fort.floor || out > fort.ditch ? null : out < fort.flat ? L.ditch : steps;
    const c = [h[y][x], h[y + 1][x], h[y + 1][x + 1], h[y][x + 1]], flat = v => c.every(a => a === v);
    return flat(0) ? t === T.PLAZA ? L.parade : L.yard : flat(fort.top) ? L.way : t === T.RUBBLE || c.some((v, i) => Math.abs(v - fortAt(fort, x + [0, 0, 1, 1][i], y + [0, 1, 1, 0][i]).rampart) > .02) ? EARTH : [...L.wall, L.way[2], true];
  }

  // Draws the ground of one square, and says so. Where one thing meets another the square is cut along the true line, as the walls are.
  // The slopes up to the walls are steps of masonry, and the far side of a dry ditch is faced with it.
  // p: its corners. mat, tints: the land, by corner. It draws nothing where there is only land.
  function lay(k, town, x, y, p, mat, tints, geo, sea) {
    if (town.fort.rings && castles.square(k, geo, town, x, y, { mat, tints, sea }, false)) return true;
    const { fort } = town, own = ground(town, x, y), t = town.tiles[y][x], L = skin(town), all = (m, c) => { k.tri(m, c, p[0], p[1], p[2]); k.tri(m, c, p[0], p[2], p[3]); return true; };
    if (fortAt(fort, x + .5, y + .5).out > fort.ditch + 2 || [T.ROAD, T.PLAZA, T.FLOOR, T.RUBBLE, T.WATER, T.FORD, T.CLIFF, T.TREE].includes(t) || atGate(town, x, y)) return own ? all(own[0], own[1]) : false;
    const spots = [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]].map(c => fortAt(fort, ...c)), { layer } = spots[0], up = layer === 'rampart' && !fort.rings, foot = fort.walk + fort.top / fort.slope;
    if (layer === 'ditch' && !fort.floor) return false; // no ditch, only the field
    if (layer === 'road' || (fort.rings && layer === 'rampart') || spots.some(s => s.layer !== layer)) return own ? all(own[0], own[1]) : false;
    const broken = up && spots.some((q, i) => Math.abs(q.rampart - p[i][1]) > .02), n = k.low || broken ? 1 : Math.round(fort.top / .25), wide = (foot - fort.walk) / n, face = [L.wall[0], L.wall[1]], none = -Infinity, far = Infinity;
    // Each band: from, to, what it is made of, and the height of a step, if it is one.
    const bands = up ? [[none, fort.walk, L.way, fort.top], ...Array.from({ length: n }, (_, i) => [fort.walk + i * wide, fort.walk + (i + 1) * wide, broken ? EARTH : n > 1 ? L.way : face, n > 1 ? fort.top * (1 - (i + .5) / n) : null]), [foot, far, L.yard, 0]]
      : fort.wet ? [[none, far, null]] : [[none, fort.flat, L.ditch], [fort.flat, fort.ditch, face], [fort.ditch, far, null]];
    const v = spots.map((s, i) => ({ f: up ? s.depth : s.out, p: p[i], c: new k.Color(tints[i]) })), here = bands.filter(([lo, hi]) => v.some(q => q.f > lo) && v.some(q => q.f < hi));
    if (here.length === 1 && here[0][3] == null) return here[0][2] ? all(here[0][2][0], here[0][2][1]) : false;
    const cut = (poly, at, side) => poly.flatMap((a, i) => {
      const b = poly[(i + 1) % poly.length], s = (at - a.f) / (b.f - a.f), on = q => (q.f - at) * side >= 0, mid = () => ({ f: at, p: a.p.map((n, j) => n + (b.p[j] - n) * s), c: a.c.clone().lerp(b.c, s) });
      return [...on(a) ? [a] : [], ...on(a) !== on(b) ? [mid()] : []];
    });
    const stepped = up && n > 1;
    for (const tri of [[v[0], v[1], v[2]], [v[0], v[2], v[3]]]) for (const [lo, hi, stone, height] of here) {
      let poly = tri;
      if (lo > none) poly = cut(poly, lo, 1);
      if (hi < far) poly = cut(poly, hi, -1);
      const lie = a => stepped && height != null ? [a.p[0], height, a.p[2]] : a.p;
      for (let i = 2; i < poly.length; i++) { const q = [poly[0], poly[i - 1], poly[i]]; k.tri(stone ? stone[0] : mat, stone ? stone[1] : q.map(a => a.c), ...q.map(lie)); }
      // The riser up to the step behind it.
      const edge = stepped && lo > none ? poly.filter(a => Math.abs(a.f - lo) < 1e-6) : [], rise = lo === fort.walk ? fort.top : height + (lo === foot ? .5 : 1) * fort.top / n, inner = poly.find(a => a.f > lo + 1e-6);
      if (edge.length === 2 && inner) {
        const [a, b] = edge, turn = (b.p[0] - a.p[0]) * (inner.p[2] - a.p[2]) - (b.p[2] - a.p[2]) * (inner.p[0] - a.p[0]) > 0, [c, d] = turn ? [a, b] : [b, a];
        k.quad(...(L.glow ? L.wall : L.trim), [c.p[0], rise, c.p[2]], [d.p[0], rise, d.p[2]], [d.p[0], height, d.p[2]], [c.p[0], height, c.p[2]]);
      }
    }
    return true;
  }

  // One square of the wall: the ditch in front, the rampart behind, and between them the face with its parapet.
  function wall(k, geo, town, x, y, land) {
    if (town.fort.rings) return castles.square(k, geo, town, x, y, land, true);
    const { fort, openland: { heights: h } } = town, L = skin(town), corners = [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]], lies = corners.map(p => fortAt(fort, ...p));
    const solid = clip(fort.solid, x, y), full = Math.abs(solid.reduce((s, [a, b], i) => { const [c, d] = solid[(i + 1) % solid.length]; return s + a * d - c * b; }, 0)) / 2 > .999;
    if (!full) { const p = corners.map(([a, b], i) => [a, lies[i].ditch, b]), [mat, bed] = fort.wet ? [land.mat, land.tints] : [L.ditch[0], Array(4).fill(L.ditch[1])]; k.tri(mat, bed.slice(0, 3), p[0], p[1], p[2]); k.tri(mat, [bed[0], bed[2], bed[3]], p[0], p[2], p[3]); if (fort.wet && lies.some(l => l.ditch < -.1)) { const p = corners.map(([a, b]) => [a, -.1, b]); k.tri('water', land.sea.slice(0, 3), p[0], p[1], p[2]); k.tri('water', [land.sea[0], land.sea[2], land.sea[3]], p[0], p[2], p[3]); } }
    const up = ([a, b]) => [a, fortAt(fort, a, b).rampart, b];
    if (solid.length > 2) for (const f of world.THREE.ShapeUtils.triangulateShape(solid.map(([a, b]) => new world.THREE.Vector2(a, b)), [])) {
      const [a, b, c] = f.map(i => solid[i]), flip = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      k.tri(L.way[0], L.way[1], up(a), up(flip ? c : b), up(flip ? b : c));
    }
    edges(fort.solid).forEach(([a, b], n) => {
      const part = stretch([a, b], x, y), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!part) return;
      const d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], at = (s, back, up) => [a[0] + d[0] * s - d[1] * back, up, a[1] + d[1] * s + d[0] * back], [s0, s1] = part.map(t => t * long);
      const mid = at((s0 + s1) / 2, -.05, 0), cut = inside(fort.road, mid[0], mid[2]), top = s => { const p = at(s, .01, 0); return fortAt(fort, p[0], p[2]).rampart; }, low = cut ? 0 : fort.floor, t0 = top(s0), t1 = top(s1);
      if (Math.max(t0, t1) - low < .06) return;
      // The face leans back a little. Its foot stands out from the wall, and a round course of stone runs along the top.
      const foot = cut ? 0 : .16;
      k.quad(...L.wall, at(s1, -foot, low), at(s0, -foot, low), at(s0, 0, t0), at(s1, 0, t1));
      if (foot) for (const s of [s0, s1]) { const end = [at(s, -foot, low), at(s, .02, low), at(s, 0, t0)]; k.tri(...L.wall, ...end); k.tri(...L.wall, ...end.reverse()); } // closed where the wall is broken off
      if (Math.min(t0, t1) < fort.top - .01) return;
      if (L.glow) k.quad('glow', L.glow, at(s1, -.03, t0 - .34), at(s0, -.03, t0 - .34), at(s0, -.03, t0 - .24), at(s1, -.03, t0 - .24));
      k.tube(...L.trim, at(s0, -.02, t0 - .06), at(s1, -.02, t1 - .06), .075, .075);
      // The parapet, thick and breast high, with a port in front of every gun and some between them.
      const ports = cut ? [] : portsOf(fort, a, b), marks = [s0, s1], half = .27;
      for (const m of ports) for (const e of [m - half, m + half]) if (e > s0 && e < s1) marks.push(e);
      marks.sort((p, q) => p - q);
      for (let i = 1; i < marks.length; i++) {
        const [p, q] = [marks[i - 1], marks[i]], m = (p + q) / 2, gap = ports.some(v => Math.abs(v - m) < half), high = gap ? .16 : .6, back = .5;
        if (q - p < .005) continue;
        k.quad(...L.wall, at(q, 0, t0), at(p, 0, t0), at(p, 0, t0 + high - .07), at(q, 0, t0 + high - .07));
        k.quad(...L.wall, at(p, back, t0), at(q, back, t0), at(q, back, t0 + high), at(p, back, t0 + high));
        k.quad(...L.trim, at(q, -.03, t0 + high - .07), at(p, -.03, t0 + high - .07), at(p, back + .03, t0 + high), at(q, back + .03, t0 + high));
        for (const [s, face] of [[p, 1], [q, -1]]) { const w = [at(s, 0, t0), at(s, back, t0), at(s, back, t0 + high), at(s, 0, t0 + high - .07)]; k.quad(...L.wall, ...(face > 0 ? w : w.reverse())); }
      }
      // The lower ports, in the face of the wall: a stone frame round a dark opening, with a muzzle in it. Concrete has long slits.
      if (L.port) for (const m of ports) if (m >= s0 && m < s1 && [-.6, .6].every(e => { const p = at(m + e, .1, 0); return id(Math.floor(p[0]), Math.floor(p[2])) in fort.walls; })) {
        const slit = L.port === 'slit', w = slit ? .55 : .24, lo = fort.top * .32, hi = lo + (slit ? .2 : .42), o = -.16 * (fort.top - lo) / (fort.top - fort.floor) - .01;
        const plate = (mat, u0, u1, h0, h1, out) => k.quad(...mat, at(m + u1, o - out, h0), at(m + u0, o - out, h0), at(m + u0, o - out, h1), at(m + u1, o - out, h1));
        const ledge = (u0, u1, h0, h1) => { const c = at(m + (u0 + u1) / 2, o - .02, 0), e = [at(m + u0, o - .02, (h0 + h1) / 2), at(m + u1, o - .02, (h0 + h1) / 2)]; k.tube(...L.trim, ...(u1 - u0 > h1 - h0 ? e : [[c[0], h0, c[2]], [c[0], h1, c[2]]]), .07, .07); };
        plate(slit && L.glow ? ['glow', L.glow] : ['paint', '#15120f'], -w, w, lo, hi, .012);
        ledge(-w - .07, w + .07, lo - .05, lo); ledge(-w - .07, w + .07, hi, hi + .05);
        for (const e of [-w - .04, w + .04]) ledge(e - .01, e + .01, lo - .03, hi + .03);
        if (!slit) { const c = lo + .2; k.tube('paint', '#2f2e31', at(m, .1, c), at(m, o - .3, c + .02), .11, .09); k.tube('paint', '#2f2e31', at(m, o - .26, c + .02), at(m, o - .32, c + .02), .115, .115); k.tube('paint', '#0c0b0b', at(m, o - .32, c + .02), at(m, o - .3, c + .02), .115, .02); }
      }
      // Dressed stone down the corners, and a sentry box at the tip of each bastion.
      if (cut || part[0] > 1e-6) return;
      const i = fort.star.findIndex(p => p[0] === a[0] && p[1] === a[1]);
      if (i < 0) return;
      if (i % 5) k.tube(...L.trim, [a[0], fort.floor, a[1]], [a[0], fort.top + .4, a[1]], .17, .1);
      if (i % 5 === 2) box(k, geo, L, a, fort.top);
    });
    // Beside the way in, and where the wall is broken: the face that shows between this square and the next.
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4], nx = x + [-1, 0, 1, 0][i], ny = y + [0, 1, 0, -1][i];
      if (town.tiles[ny]?.[nx] === undefined || id(nx, ny) in fort.walls) continue;
      const road = inside(fort.road, nx, ny), cuts = [0, 1], point = s => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
      for (const [a, b] of edges(fort.solid)) { const ex = b[0] - a[0], ey = b[1] - a[1], dx = q[0] - p[0], dy = q[1] - p[1], w = dx * ey - dy * ex; if (Math.abs(w) < 1e-9) continue; const s = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / w, t = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / w; if (s > .001 && s < .999 && t >= 0 && t <= 1) cuts.push(s); }
      cuts.sort((a, b) => a - b);
      for (let c = 1; c < cuts.length; c++) {
        const [s0, s1] = [cuts[c - 1], cuts[c]], [mx, my] = point((s0 + s1) / 2), held = within(fort.solid, mx + (x + .5 - mx) * .02, my + (y + .5 - my) * .02);
        if (road && held) continue; // the face of the cutting is drawn with the wall
        const mine = s => { const l = fortAt(fort, ...point(s)); return held ? l.rampart : l.ditch; }, theirs = s => h[p[1]][p[0]] * (1 - s) + h[q[1]][q[0]] * s, [m0, m1, n0, n1] = [mine(s0), mine(s1), road ? 0 : theirs(s0), road ? 0 : theirs(s1)];
        if (Math.max(Math.abs(m0 - n0), Math.abs(m1 - n1)) < .05) continue;
        const [a, b] = [point(s0), point(s1)], face = [[a[0], m0, a[1]], [b[0], m1, b[1]], [b[0], n1, b[1]], [a[0], n0, a[1]]], mat = held || road ? L.wall : ['dirt', '#8d7a5c'];
        k.quad(...mat, ...face); k.quad(...mat, ...face.reverse());
        if (road) { const out = [(nx - x) * .12, (ny - y) * .12], m = [(a[0] + b[0]) / 2 - out[0], (a[1] + b[1]) / 2 - out[1]]; k.box(...L.trim, m[0], 0, m[1], nx === x ? 1 : .24, .34, nx === x ? .24 : 1); } // a low wall along the causeway
      }
    }
  }
  // Where the ports of a stretch of wall are, along its length: one in front of each gun, and others in the gaps.
  function portsOf(fort, [ax, ay], [bx, by]) {
    const long = Math.hypot(bx - ax, by - ay), [dx, dy] = [(bx - ax) / long, (by - ay) / long], list = [];
    for (const g of fort.guns) { const u = g.x + .5 - ax, v = g.y + .5 - ay, s = u * dx + v * dy, d = v * dx - u * dy; if (d > 0 && d < 3 && s > .3 && s < long - .3 && g.dx * dy - g.dy * dx > .99) list.push(s); }
    const n = Math.floor(long / 2.6);
    for (let i = 0; i < n; i++) { const s = (i + .5) * long / n; if (list.every(v => Math.abs(v - s) > 1.7)) list.push(s); }
    return list;
  }
  function box(k, geo, L, [x, z], y) { // it hangs out over the corner of the wall
    k.shape(...L.trim, geo.cone, x, y - .3, z, .78, -.9, .78);
    k.shape(...L.wall, geo.barrel, x, y + .55, z, .7, 1.1, .7);
    k.shape(...L.trim, geo.barrel, x, y + 1.12, z, .82, .1, .82);
    k.shape(...L.roof, L.glow ? geo.dome : geo.cone, x, y + (L.glow ? 1.15 : 1.45), z, .9, .62, .9);
    k.shape(...L.trim, geo.leaves, x, y + 1.82, z, .15, .15, .15);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.box(L.glow ? 'glow' : 'paint', L.glow || '#1c1a18', x + i * .33, y + .55, z + j * .33, i ? .06 : .13, .34, j ? .06 : .13);
  }

  // A garrison gun on its truck carriage, or a pair of barrels that shine.
  function gun(k, geo, town, { x, y, dx, dy }) {
    const { star } = town.fort, L = skin(town), cx = x + .5, cz = y + .5, drum = town.fort.kind === 'castle' ? .24 : 0, base = groundHeight(town, cx, cz) + drum; // on a tower it stands in the middle, on a drum, to fire over the parapet
    // How far it is to the wall. The muzzle stands in the port, so the gun is run out as far as its square allows.
    const wall = Math.min(1.65, ...edges(star || (town.fort.kind === 'gunfort' ? town.fort.rings[0].poly : [])).map(([a, b]) => { const ex = b[0] - a[0], ey = b[1] - a[1], w = dx * ey - dy * ex, t = ((a[0] - cx) * ey - (a[1] - cz) * ex) / w, u = ((a[0] - cx) * dy - (a[1] - cz) * dx) / w; return w && t > 0 && u >= 0 && u <= 1 ? t : 9; }));
    const run = drum ? 0 : Math.max(0, Math.min(.55, wall - 1.1)), X = cx + dx * run, Z = cz + dy * run, at = (f, up, side = 0) => [X + dx * f - dy * side, base + up, Z + dy * f + dx * side];
    if (drum) k.shape(...L.wall, geo.barrel, X, base - drum / 2, Z, 1.45, drum, 1.45);
    k.shape(L.way[0], L.trim[1], geo.barrel, X - dx * .1, base + .03, Z - dy * .1, 1.5, .06, 1.5);
    if (L.glow) {
      k.shape(...L.trim, geo.barrel, X, base + .22, Z, .62, .42, .62);
      for (const s of [-.13, .13]) { k.tube(...L.wall, at(-.3, .46, s), at(1, .46, s), .1, .07); k.tube('glow', L.glow, at(.97, .46, s), at(1.05, .46, s), .08, .08); }
      return;
    }
    if (town.fort.kind === 'gunfort' && L === CONCRETE) { // a long gun behind a shield, on a ring
      const olive = ['paint', '#69704f'], dark = ['paint', '#3b3f33'], side = (...p) => { k.quad(...olive, ...p); k.quad(...olive, p[0], p[3], p[2], p[1]); };
      k.shape('metal', '#555b50', geo.barrel, X, base + .13, Z, .95, .2, .95); k.shape(...olive, geo.barrel, X, base + .32, Z, .5, .24, .5);
      for (const s of [-1, 1]) { side(at(.28, .2, s * .08), at(.06, .2, s * .52), at(-.06, .86, s * .46), at(.14, .86, s * .08)); side(at(.06, .2, s * .52), at(-.4, .24, s * .56), at(-.34, .74, s * .5), at(-.06, .86, s * .46)); k.tube(...dark, at(-.42, .36, s * .26), at(-.42, .36, s * .36), .1, .1); }
      side(at(.18, .7, -.1), at(.18, .7, .1), at(.14, .86, .1), at(.14, .86, -.1)); k.tube(...olive, at(-.5, .47), at(.32, .47), .12, .1); k.tube(...dark, at(.32, .47), at(1.35, .5), .06, .05); k.tube(...dark, at(1.28, .5), at(1.45, .505), .085, .085); k.tube(...olive, at(-.2, .6), at(.5, .6), .04, .04); k.box('planks', '#7d7a50', ...at(-.62, .01, .42), .3, .2, .3);
      return;
    }
    const wood = ['planks', '#9a5f42'], iron = ['paint', '#2f2e31'];
    for (const s of [-.19, .19]) { k.tube(...wood, at(-.6, .2, s), at(.42, .27, s), .09, .09); for (const f of [-.45, .3]) { k.tube(...iron, at(f, .15, s * 1.25), at(f, .15, s * 1.6), .13, .13); k.tube(...iron, at(f, .15, s * 1.6), at(f, .15, s * 1.68), .13, .01); } }
    for (const f of [-.45, .3]) k.tube(...wood, at(f, .15, -.31), at(f, .15, .31), .045, .045);
    k.tube(...iron, at(-.72, .378), at(-.66, .38), .05, .155); k.tube(...iron, at(-.66, .38), at(.2, .41), .155, .135); k.tube(...iron, at(.2, .41), at(1.1, .44), .12, .09); k.tube(...iron, at(1.06, .438), at(1.14, .441), .12, .12);
    k.tube('paint', '#0c0b0b', at(1.14, .441), at(1.12, .441), .12, .02); k.shape(...iron, geo.leaves, ...at(-.74, .378), .13, .13, .13);
    for (const [a, b, c] of [[-.15, 0, 0], [.02, .1, 0], [.14, -.1, 0], [0, 0, 1]]) k.shape(...iron, geo.leaves, ...at(-.5 + a, c ? .25 : .14, .6 + b), .16, .16, .16);
  }

  // The gatehouse stands over the way in: an arch in a stone front, leaves that open inwards, and a bridge with chains.
  function gatehouse(k, geo, town) {
    const { gate, top, x: cx, y: cy } = town.fort, L = skin(town), [ox, oz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][gate.turn], gx = gate.x + gate.w / 2, gz = gate.y + gate.h / 2;
    const P = (u, up, v) => [gx - oz * u + ox * v, up, gz + ox * u + oz * v]; // u across the road, v out of the gate, from the middle of the leaves
    const block = (mat, u, up, v, w, h, d) => { const [X, , Z] = P(u, 0, v); k.box(...mat, X, up, Z, ox ? d : w, h, ox ? w : d); };
    const both = (mat, ...p) => { k.quad(...mat, ...p); k.quad(...mat, ...p.reverse()); };
    const front = 1.25, back = -2.4, high = top + 1.5, R = 1.32, spring = .74;
    block(['planks', '#a07c58'], 0, .015, front + 1.35, 2.9, .07, 2.6);
    for (let i = 0; i < 9; i++) block(['timber', '#6e5138'], 0, .08, front + .2 + i * .29, 2.9, .02, .05);
    if (gate.ruined) { // what is left of it: two stumps and its stones on the ground
      for (const s of [-1, 1]) { block(L.wall, s * 2.05, 0, -.55, 1, top + (s > 0 ? .9 : .2), 3.5); for (let i = 0; i < 4; i++) block(i % 2 ? L.trim : L.wall, s * (1.7 + i * .17), top + (s > 0 ? .9 : .2), .9 - i * .75, .4, .2 + .12 * (i % 3), .5); }
      for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .3 + i * .15; block(i % 3 ? L.wall : L.trim, 1.25 * Math.sin(a) * Math.min(1, r), 0, Math.cos(a) * r, .28 + .1 * (i % 3), .14 + .08 * (i % 4), .34); }
      return;
    }
    for (const s of [-1, 1]) block(L.wall, s * 2.05, 0, (front + back) / 2, 1.1, high, front - back);
    // The arch: its two faces and the vault between them.
    const n = k.low ? 6 : 12, arc = i => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * 1.5, spring + Math.sin(a) * R]; };
    for (let i = 0; i < n; i++) {
      const [u0, h0] = arc(i), [u1, h1] = arc(i + 1);
      for (const v of [front, back]) both(L.wall, P(u0, h0, v), P(u1, h1, v), P(u1, high, v), P(u0, high, v));
      both(L.wall, P(u0, h0, back), P(u1, h1, back), P(u1, h1, front), P(u0, h0, front));
      k.tube(...L.trim, P(u0, h0, front + .05), P(u1, h1, front + .05), .13, .13);
    }
    block(L.trim, 0, spring + R - .12, front + .1, .34, .46, .2);
    for (const s of [-1, 1]) { block(L.trim, s * 1.78, 0, front + .06, .34, high, .16); block(L.trim, s * 2.5, 0, front + .06, .26, high, .16); block(L.trim, s * 1.78, 0, front + .08, .42, .3, .2); }
    for (const v of [front, back]) block(L.trim, 0, high, v, 5.5, .2, .36);
    for (const s of [-1, 1]) block(L.trim, s * 2.6, high, (front + back) / 2, .3, .2, front - back);
    block(L.trim, 0, high - .78, front + .05, 1.5, .5, .1); block(['paint', '#a33a30'], 0, high - .72, front + .11, .5, .4, .04); block(['paint', '#e0c060'], 0, high - .6, front + .14, .2, .2, .03);
    // A gable over the front, and the roof behind it.
    const e = high + .2, r = e + 1.15;
    for (const v of [front + .1, back - .1]) { both(L.wall, P(-2.75, e, v), P(2.75, e, v), P(0, r, v), P(0, r, v)); for (const s of [-1, 1]) k.tube(...L.trim, P(s * 2.8, e, v), P(0, r + .03, v), .09, .09); }
    for (const s of [-1, 1]) both(L.roof, P(s * 2.85, e - .03, front + .15), P(0, r + .03, front + .15), P(0, r + .03, back - .15), P(s * 2.85, e - .03, back - .15));
    k.shape(...L.trim, geo.leaves, ...P(0, r + .12, front + .1), .26, .26, .26);
    // The leaves, standing open along the walls or shut across the road.
    for (const s of [-1, 1]) {
      const wide = gate.open ? [.1, 1.45] : [1.46, .12], u = gate.open ? s * 1.42 : s * .74, v = gate.open ? -.75 : 0;
      block(['planks', '#8a6748'], u, .06, v, wide[0], 1.5, wide[1]);
      for (const up of [.35, 1.2]) block(['metal', '#4a4744'], u, up, v, wide[0] + .03, .09, wide[1] + .03);
    }
    if (!gate.open) block(['planks', '#7d5c40'], 0, 1.5, 0, 2, .5, .1);
    for (const s of [-1, 1]) k.tube('metal', '#55524e', P(s * 1.3, high - .5, front + .08), P(s * 1.36, .1, front + 2.45), .025, .025);
    if (L.glow) for (const s of [-1, 1]) block(['glow', L.glow], s * 1.5, .2, front + .1, .07, 1.3, .06);
  }
  function flag(k, geo, town) { // in the middle of the parade ground
    const { x, y } = town.fort, L = skin(town);
    k.shape(...L.trim, geo.barrel, x, .14, y, 1, .28, 1); k.tube('paint', '#e8e2d2', [x, .2, y], [x, 6.4, y], .07, .04); k.shape('paint', '#d8b050', geo.leaves, x, 6.45, y, .17, .17, .17);
    for (let i = 0; i < 6; i++) { const a = [i * .3, Math.sin(i * 1.1) * .1], b = [(i + 1) * .3, Math.sin((i + 1) * 1.1) * .1], tint = ['#b03a30', '#f0e8d4', '#b03a30']; for (let j = 0; j < 3; j++) { const q = [[x + .05 + a[0], 6.2 - j * .36, y + a[1]], [x + .05 + b[0], 6.2 - j * .36, y + b[1]], [x + .05 + b[0], 5.84 - j * .36, y + b[1]], [x + .05 + a[0], 5.84 - j * .36, y + a[1]]]; k.quad('paint', tint[j], ...q); k.quad('paint', tint[j], ...q.reverse()); } }
  }

  // Does the rubble on this square come from a castle's walls?
  const fell = ({ fort }, x, y) => !!fort.rings && [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]].some(p => fortAt(fort, ...p).part);
  // What stands on the squares of one block, on top of the ground that openland.js draws.
  function block(k, geo, town, x0, y0, size, roofs, rng) {
    const { fort, tiles } = town, L = skin(town), t = TEMPLATES[town.era] || TEMPLATES[baseEra(town.era)];
    for (let y = y0; y < Math.min(town.height, y0 + size); y++) for (let x = x0; x < Math.min(town.width, x0 + size); x++) {
      const tile = tiles[y][x], X = x + .5, Z = y + .5;
      if (tile === T.COVER && !(town.pads && id(x, y) in town.pads)) { const g = fort.guns.find(g => g.x === x && g.y === y); if (g) (ballistas(town) ? castles.ballista : gun)(k, geo, town, g); else if (fort.posts?.some(p => p.x === x && p.y === y)) castles.lookout(k, geo, town, fort.posts.find(p => p.x === x && p.y === y)); else if (id(x, y) === String(fort.well)) castles.well(k, geo, town, fort.well); else if (id(x, y) === String(fort.flag)) castles.colors(k, geo, town, fort.flag); }
      if (tile === T.RUBBLE && fort.kind === 'stockade' && fell(town, x, y)) castles.heap(k, X, Z, .5, k.low ? 2 : 4, x * 7 + y * 3, groundHeight(town, X, Z) - .05);
      else if (tile === T.RUBBLE && (fort.rings ? fell(town, x, y) : Math.abs(fortAt(fort, X, Z).out) < 2.2)) { // the stones of the wall, where it came down
        const r = rng(x + 31, y + 17);
        for (let i = 0; i < (k.low ? 5 : 11); i++) { const a = x + r(), b = y + r(), s = .14 + r() * .3; k.box(...(i % 4 ? L.wall : L.trim), a, groundHeight(town, a, b) - .1, b, s * (1 + r()), s * .8 + .06, s); }
      }
      if (tile !== T.WALL && tile !== T.DOOR) continue;
      const b = town.buildings.find(b => !b.gone && inside(b, x, y));
      if (!b) continue;
      const [mat, tint] = t.landmarkWall, r = rng(x + 7, y + 3);
      if (roofs && b.ruined && tile === T.WALL) k.box(mat, '#a89c90', X, 0, Z, .96, .5 + r() * r() * 3.2, .96);
      else if (!roofs && tile === T.WALL) k.box(mat, tint, X, 0, Z, 1, 1.1, 1);
      else if (!roofs) { const ew = tiles[y][x - 1] === T.WALL; k.box('boards', '#e0a870', X, 0, Z, ew ? .9 : .18, .9, ew ? .18 : .9); }
    }
  }
  function draw(k, geo, town, roofs) { // what belongs to no single square
    const { fort } = town;
    if (fort.rings) return castles.draw(k, geo, town, roofs);
    if (k.part(Math.floor(fort.gate.x), Math.floor(fort.gate.y))) gatehouse(k, geo, town);
    if (k.part(Math.floor(fort.x), Math.floor(fort.y))) flag(k, geo, town);
  }

  // ---- Castles ----
  // Every square of a wall draws itself, from the heights of its own corners, so that a blast redraws only what it hit. Towers, gatehouses and the
  // great tower are drawn as one. Seen from above, o is how far out something is from the middle of its wall and s how far along.
  const castles = (() => {
    const DARK = ['paint', '#15120f'], IRON = ['metal', '#4a4744'], WOOD = ['planks', '#8a6748'], BEAM = ['timber', '#6e5138'], RED = ['paint', '#a33a30'], GOLD = ['paint', '#e0c060'];
    const both = (k, mat, ...p) => { k.quad(...mat, ...p); k.quad(...mat, ...p.reverse()); };
    const level = (k, [mat, tint], poly, y) => { for (let i = 2; i < poly.length; i++) { const [a, b, c] = [poly[0], poly[i - 1], poly[i]], up = (b[1] - a[1]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[1] - a[1]), at = p => [p[0], y, p[1]]; k.tri(mat, tint, at(a), at(up ? b : c), at(up ? c : b)); } };
    const ground = (k, [mat, tint], p) => { k.tri(mat, tint, p[0], p[1], p[2]); k.tri(mat, tint, p[0], p[2], p[3]); };
    const corners = (x, y) => [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]];
    const sides = t => Math.round(t.r * 4.5) * 2, rim = (t, r, i, n) => { const a = (i + .5) * 2 * Math.PI / n; return [t.x + r * Math.cos(a), t.y + r * Math.sin(a)]; };
    const round = t => Array.from({ length: sides(t) }, (_, i) => rim(t, t.r, i, sides(t)));
    const off = (r, x, y) => Math.max(r.x0 - x, x - r.x1, r.y0 - y, y - r.y1); // how far out from the middle of the walls of a ring
    // The stretch of wall that a square belongs to.
    function band({ rings }, X, Z) {
      for (const r of rings) for (const [axis, at, n] of [[0, r.x0, -1], [0, r.x1, 1], [1, r.y0, -1], [1, r.y1, 1]]) {
        const o = Math.round(([X, Z][axis] - at) * n), s = [Z, X][axis];
        if (Math.abs(o) < 2 && s > (axis ? r.x0 : r.y0) && s < (axis ? r.x1 : r.y1)) return { r, o, axis, at: (s, up, o) => axis ? [s, up, at + n * o] : [at + n * o, up, s], s: Math.floor(s) };
      }
    }
    const stands = ({ openland: { heights: h } }, [x, y], l) => !!l.part && Math.abs(h[y][x] - l.rampart) < .02;

    // The steps from the walk up to the floor of a tower, on one square. Their sides are solid as far as the tower goes.
    function climb(k, x, y, here, towers, wall, way, base = Math.min(...here) - .3) {
      const lo = Math.min(...here), rise = Math.max(...here) - lo, [nw, sw, se, ne] = here, dx = Math.sign(Math.round(4 * (ne + se - nw - sw))), dy = Math.sign(Math.round(4 * (sw + se - nw - ne))), n = k.low ? 2 : 4;
      for (let i = 0; i < n; i++) { const a = (i + .5) / n - .5, top = lo + rise * (i + 1) / n; k.box(...wall, x + .5 + dx * a, base, y + .5 + dy * a, dx ? 1 / n : 1, top - base - .05, dx ? 1 : 1 / n); k.box(way[0], way[1], x + .5 + dx * (a - .01), top - .05, y + .5 + dy * (a - .01), dx ? 1 / n + .02 : 1, .05, dx ? 1 : 1 / n + .02); }
      for (const t of towers) for (const s of [-1, 1]) {
        const a = [x + .5 + dx * .5 - dy * .5 * s, y + .5 + dy * .5 + dx * .5 * s], u = (t.x - a[0]) * dx + (t.y - a[1]) * dy, v = (a[0] - t.x) * dy - (a[1] - t.y) * dx, far = Math.min(1, (t.box ? t.r : Math.sqrt(Math.max(0, t.r ** 2 - v ** 2))) - u);
        if (far > .02) { const b = [a[0] - dx * far, a[1] - dy * far]; both(k, wall, [a[0], lo - .1, a[1]], [b[0], lo - .1, b[1]], [b[0], t.top, b[1]], [a[0], t.top, a[1]]); }
      }
    }

    // One square of ground inside or under the castle. True if it has drawn it. cliff: it is part of the walls, and cannot be walked on.
    function square(k, geo, town, x, y, land, cliff) {
      const { fort, tiles, openland: { heights: h } } = town, L = skin(town), at = corners(x, y), lies = at.map(p => fortAt(fort, ...p)), t = tiles[y][x], mid = fortAt(fort, x + .5, y + .5), dug = lies.some(l => l.layer === 'ditch');
      const here = at.map(([i, j]) => h[j][i]), up = at.map((p, i) => stands(town, p, lies[i])), bed = l => l.ditch, road = inside(fort.road, x, y), crosses = !!fort.bridge && inside(fort.bridge, x, y), sunk = fort.kind === 'gunfort' ? .1 : 0; // its walls reach a little into the ground, so that nothing shines through
      const moat = (low, cover) => { // the bottom of the ditch, with the water on it
        const p = at.map(([a, b], i) => [a, low[i], b]), deep = lies.map(l => l.out);
        if (fort.wet || (!fort.floor && !cover)) { k.tri(land.mat, land.tints.slice(0, 3), p[0], p[1], p[2]); k.tri(land.mat, [land.tints[0], land.tints[2], land.tints[3]], p[0], p[2], p[3]); if (Math.min(...low) < -.1) { const q = at.map(([a, b]) => [a, -.1, b]); k.tri('water', land.sea.slice(0, 3), q[0], q[1], q[2]); k.tri('water', [land.sea[0], land.sea[2], land.sea[3]], q[0], q[2], q[3]); } }
        else ground(k, cover || (Math.max(...deep) > fort.flat + .6 ? L.wall : L.ditch), p);
      };
      if (road) {
        const pit = Math.min(...lies.map(bed)) < -.05 && mid.out > -.6;
        if (crosses) {
          moat(lies.map(bed));
          // The ground beside it comes up to the road. A wall holds that, and one sees it when the bridge is up.
          for (const [i, a, b] of [[0, 0, 1], [1, 1, 2], [2, 2, 3], [3, 3, 0]]) { const [m, n] = [[-1, 0], [0, 1], [1, 0], [0, -1]][i]; if (!inside(fort.road, x + m, y + n)) both(k, L.wall, [at[a][0], bed(lies[a]) - sunk, at[a][1]], [at[b][0], bed(lies[b]) - sunk, at[b][1]], [at[b][0], 0, at[b][1]], [at[a][0], 0, at[a][1]]); }
          if (t !== T.ROAD) return true;
          const ew = fort.turn % 2, steel = fort.kind === 'gunfort' && manner(L) !== 'brick'; k.box(...(steel ? ['metal', '#7c847c'] : ['planks', '#a07c58']), x + .5, -.1, y + .5, 1, .11, 1);
          for (const i of [.17, .5, .83]) k.box(...(steel ? ['metal', '#5c635c'] : BEAM), x + (ew ? i : .5), .01, y + (ew ? .5 : i), ew ? .05 : 1, .02, ew ? 1 : .05);
          return true;
        }
        if (pit) k.box(...L.wall, x + .5, fort.floor, y + .5, 1, -fort.floor - .01, 1);
        ground(k, t === T.RUBBLE ? EARTH : fort.kind === 'stockade' ? TRACK : street(town), at.map(([a, b]) => [a, 0, b])); return true;
      }
      if (!cliff && !lies.some(l => l.part)) return false; // the yard and the open ditch: as in any fort
      const w = band(fort, x + .5, y + .5), towers = fort.rings.flatMap(r => r.towers.map(t => ({ ...t, ring: r }))).filter(t => !t.fallen && Math.hypot(t.x - x - .5, t.y - y - .5) < t.r + .75);
      // What shows at the foot of the wall.
      if (!up.every(Boolean)) {
        const beside = l => l.layer === 'road' && (l.out > -.01 || fort.kind === 'gunfort'); // in front of the gate the ground comes up to the road, and so does the heap that is left of a gun fort's wall
        const foot = at.map(([a, b], i) => lies[i].layer === 'ditch' || beside(lies[i]) || (lies[i].part && !up[i]) || (!lies[i].part && !dug) ? here[i] : dug ? bed(lies[i]) : 0), fell = lies.some((l, i) => l.part && !up[i]);
        if (fell && up.some(Boolean)) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [a, b] = [at[i], at[j]]; both(k, EARTH.slice(0, 2), [a[0], fort.floor - .1, a[1]], [b[0], fort.floor - .1, b[1]], [b[0], foot[j], b[1]], [a[0], foot[i], a[1]]); } // where the wall broke off, its foot and the heap lie at different heights
        if (dug) moat(foot, fell && EARTH); else ground(k, fell ? EARTH : L.yard, at.map(([a, b], i) => [a, foot[i], b]));
      }
      if (fort.kind === 'stockade') return palisade(k, town, x, y, { at, lies, here, up, mid, w, towers, cliff });
      if (mid.part === 'stair') {
        const s = fort.rings.flatMap(r => r.stairs).find(s => x + .5 > s.x && y + .5 > s.y && x + .5 < s.x + s.w && y + .5 < s.y + s.h);
        if (up.every(Boolean)) { // steps, or the landing at their top. They reach to the face of the wall.
          const flat = Math.max(...here) - Math.min(...here) < .01, n = flat ? 1 : k.low ? 2 : 4, lo = Math.min(...here), rise = Math.max(...here) - lo;
          for (let i = 0; i < n; i++) {
            const a = (i + .5) / n - .5, high = flat ? lo : lo + rise * (i + 1) / n, X = x + .5 + s.dx * a + s.ox * .25, Z = y + .5 + s.dy * a + s.oy * .25, wide = [s.dx ? 1 / n : 1.5, s.dx ? 1.5 : 1 / n];
            k.box(...L.wall, X, -sunk, Z, wide[0], high - .06 + sunk, wide[1]); k.box(...L.way.slice(0, 2), X, high - .06, Z, wide[0] + (s.dx ? .03 : .04), .06, wide[1] + (s.dx ? .04 : .03));
          }
          return true;
        }
      }
      if (fort.kind === 'gunfort') {
        if (!cliff) { if (up.every(Boolean)) ground(k, L.way, at.map(([a, b], i) => [a, here[i], b])); return true; }
        if (up.every(Boolean) && size(clip(fort.rings[0].yard, x, y)) > 1e-4) ground(k, L.yard, at.map(([a, b]) => [a, 0, b]));
        roofing(k, town, x, y, here); return true;
      }
      if (cliff && !w && up.every(Boolean) && !Math.min(...here)) ground(k, L.yard, at.map(([a, b]) => [a, 0, b])); // between the foot of the stairs and a tower
      const white = fort.kind === 'shiro', within = (t, d) => t.box ? Math.max(Math.abs(x + .5 - t.x), Math.abs(y + .5 - t.y)) < t.r : Math.hypot(x + .5 - t.x, y + .5 - t.y) < t.r - d;
      // The top of it: of a walk, or of the stones where it broke off.
      if (!cliff && up.every(Boolean) && Math.max(...here) - Math.min(...here) > .05) climb(k, x, y, here, towers, L.wall, L.way, white ? 0 : undefined);
      else if (!cliff || (w && !w.o && up.some(Boolean))) ground(k, cliff && !up.every(Boolean) ? L.wall : L.way, at.map(([a, b], i) => [a, cliff && w ? Math.min(here[i], w.r.top) : here[i], b]));
      const arch = white && w?.r.arch, ours = arch && !(w.r === fort.rings[0] && fort.gate.ruined) && Math.abs((x + .5 - arch.x) * arch.dy) + Math.abs((y + .5 - arch.y) * arch.dx) < 2.5 && Math.abs((x + .5 - arch.x) * arch.dx + (y + .5 - arch.y) * arch.dy) < 2; // the stones of the gate stand there
      if (w && w.o && !ours) {
        const g = w.o, outer = w.r === fort.rings[0], P = (s, up, o) => w.at(w.s + s, up, g * o), high = [0, 1].map(s => { const [a, , b] = P(s, 0, .5), i = at.findIndex(p => p[0] === Math.round(a) && p[1] === Math.round(b)); return lies[i].layer === 'road' || up[i] ? w.r.top : Math.min(here[i], w.r.top); }), whole = high.every(v => v === w.r.top);
        if (Math.max(...high) === w.r.top) {
          const base = outer && g > 0 ? fort.floor : 0, lean = g > 0 ? .2 : .06, foot = base + (g > 0 ? 1.3 : .5), box = (mat, s, up, o, l, h, d) => { const [X, , Z] = P(s, 0, o); k.box(...mat, X, up, Z, w.axis ? l : d, h, w.axis ? d : l); };
          const rest = s => 1 + (white && g > 0 ? sag(Math.max(base, high[s]), base, w.r.top) : 0);
          both(k, L.wall, P(0, high[0], .5), P(1, high[1], .5), P(1, high[1], rest(1)), P(0, high[0], rest(0)));
          if (white && g > 0) for (let i = 0, n = k.low ? 2 : 4; i < n; i++) { const p = (s, j) => { const up = Math.min(base + (w.r.top - base) * j / n, Math.max(base, high[s])); return P(s, up, 1 + sag(up, base, w.r.top)); }; both(k, L.wall, p(0, i), p(1, i), p(1, i + 1), p(0, i + 1)); }
          else {
          both(k, L.wall, P(0, foot, 1), P(1, foot, 1), P(1, Math.max(foot, high[1]), 1), P(0, Math.max(foot, high[0]), 1));
          both(k, L.wall, P(0, base, 1 + lean), P(1, base, 1 + lean), P(1, foot, 1), P(0, foot, 1)); // it is thicker at the foot
          }
          for (const s of [0, 1]) if (high[s] < w.r.top) both(k, L.wall, P(s, base, .5), P(s, base, white && g > 0 ? 1 + sag(base, base, w.r.top) : 1 + lean), P(s, white && g > 0 ? high[s] : Math.max(foot, high[s]), white ? rest(s) : 1), P(s, high[s], .5)); // where it broke off one looks at its end
          if (towers.some(t => within(t, .1))) return true; // inside a tower
          if (white && whole && g > 0) { // a low white wall under tiles, with loopholes
            const H = w.r.top; box(CEDAR, .5, H, .86, 1, .14, .17); box(WHITE, .5, H + .12, .86, 1, .36, .13); for (const s of [-1, 1]) both(k, KAWARA, P(0, H + .44, .86 + s * .2), P(1, H + .44, .86 + s * .2), P(1, H + .6, .86), P(0, H + .6, .86)); k.tube(...RIDGE, P(0, H + .61, .86), P(1, H + .61, .86), .045, .045);
            box(DARK, .5, H + .2, .86, w.s % 2 ? .14 : .08, w.s % 2 ? .14 : .22, .14); if (!k.low && w.s % 2) box(LACQUER, 1, H, .72, .07, .42, .2);
          } else if (whole && g > 0) { // a breast wall with one merlon to a square, on a row of corbels
            box(L.trim, .5, w.r.top - .1, 1.03, 1, .1, .2); box(L.wall, .5, w.r.top, .97, 1, .36, .26); box(L.wall, .5, w.r.top + .36, .97, .56, .42, .26); box(L.trim, .5, w.r.top + .78, .97, .62, .06, .32);
            if (!k.low) { for (const s of [.25, .75]) box(L.trim, s, w.r.top - .28, 1.05, .16, .18, .14); for (const s of [.11, .89]) box(L.trim, s, w.r.top + .36, .97, .22, .04, .3); }
            if (w.s % 3 === 0) { box(DARK, .5, w.r.top * .42, 1, .09, .62, .03); if (!k.low) { box(L.trim, .5, w.r.top * .42 + .62, 1.01, .3, .09, .06); box(DARK, .5, w.r.top * .42 + .25, 1, .26, .08, .03); } }
          } else if (whole) box(white ? L.wall : L.trim, .5, w.r.top - .08, .95, 1, white ? .1 : .2, .16);
        }
      }
      if (cliff) for (const t of towers) { const part = clip(t.box ? boxed(t) : round(t), x, y); if (part.length > 2) level(k, L.way, part, t.top); } // the floor of a tower, up to its rim
      return true;
    }

    // Where the walk of a ring goes through a tower, as angles: from, and how far on.
    function doors(r, t) {
      const list = [], TAU = 2 * Math.PI, wall = (axis, at, lo, hi) => {
        const o = at - (axis ? t.y : t.x), mid = axis ? t.x : t.y; if (Math.abs(o) > t.r - .55) return;
        for (const n of [-1, 1]) {
          const end = mid + n * Math.sqrt(t.r ** 2 - o ** 2); if (end < lo || end > hi) continue;
          const [a, b] = [o - .5, o + .5].map(v => { const u = n * Math.sqrt(t.r ** 2 - v ** 2); return axis ? Math.atan2(v, u) : Math.atan2(u, v); }), d = ((b - a) % TAU + TAU) % TAU;
          list.push(d > Math.PI ? [(b + TAU) % TAU, TAU - d] : [(a + TAU) % TAU, d]);
        }
      };
      wall(0, r.x0, r.y0, r.y1); wall(0, r.x1, r.y0, r.y1); wall(1, r.y0, r.x0, r.x1); wall(1, r.y1, r.x0, r.x1);
      return list;
    }

    // A round tower, from the ditch up to its battlements, with openings as wide as the walk. The two beside a gate have a roof over them.
    function tower(k, geo, town, r, t, roofs) {
      const { fort } = town, L = skin(town), n = sides(t), base = r === fort.rings[0] ? fort.floor : 0, R = t.r, out = Math.atan2(t.dy, t.dx), TAU = 2 * Math.PI, p = (r, a, up) => [t.x + r * Math.cos(a), up, t.y + r * Math.sin(a)];
      const ring = (mat, [a, b], r0, y0, r1, y1) => k.quad(...mat, p(r0, b, y0), p(r0, a, y0), p(r1, a, y1), p(r1, b, y1)), inward = (mat, [a, b], r0, y0, y1) => k.quad(...mat, p(r0, a, y0), p(r0, b, y0), p(r0, b, y1), p(r0, a, y1)), even = Array.from({ length: n }, (_, i) => (i + .5) * TAU / n);
      if (t.fallen) { // a ragged stump
        const top = i => .55 + 1.1 * Math.abs(Math.sin(i * 2.3 + t.x * 1.7 + t.y)) * Math.abs(Math.sin(i * .41 + t.x));
        even.forEach((a, i) => { const b = a + TAU / n, h = top(i), g = top((i + 1) % n); k.quad(...L.wall, p(R + .2, b, base), p(R + .2, a, base), p(R, a, h), p(R, b, g)); k.quad(...L.wall, p(R - .5, a, 0), p(R - .5, b, 0), p(R - .5, b, g), p(R - .5, a, h)); both(k, L.wall, p(R, b, g), p(R, a, h), p(R - .5, a, h), p(R - .5, b, g)); });
        return;
      }
      // The wall goes round in pieces that end exactly where an opening does.
      const ways = doors(r, t), past = (a, [from, far]) => ((a - from) % TAU + TAU) % TAU < far, close = a => ways.some(([from, far]) => [from, from + far].some(e => Math.abs(((a - e) % TAU + TAU + Math.PI) % TAU - Math.PI) < .07));
      const cuts = [...even.filter(a => !close(a) && !ways.some(w => past(a, w))), ...ways.flatMap(([from, far]) => [from, from + far])].map(a => (a % TAU + TAU) % TAU).sort((a, b) => a - b), parts = cuts.map((a, i) => [a, i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + TAU]);
      const open = parts.map(([a, b]) => ways.some(w => past((a + b) / 2, w))), room = t.gate && roofs, edge = R + .2, IN = R - .14, crown = t.top - .5, H = t.top + 1.75;
      const high = i => { const j = (i + parts.length) % parts.length; return open[j] ? r.top : t.top + (Math.floor((parts[j][0] + parts[j][1]) / 2 / TAU * n) % 2 ? .42 : room ? 1.2 : .95); };
      parts.forEach((s, i) => {
        ring(L.wall, s, R + .28, base, R, base + 1.5);
        if (open[i]) { ring(L.wall, s, R, base + 1.5, R, r.top - .02); return; }
        const e = high(i); ring(L.wall, s, R, base + 1.5, R, crown); ring(L.trim, s, R, crown, edge, crown + .26); ring(L.wall, s, edge, crown + .26, edge, e); inward(L.wall, s, IN, r.top - .05, e);
        k.quad(...L.trim, p(edge, s[1], e), p(edge, s[0], e), p(IN, s[0], e), p(IN, s[1], e));
        for (const [a, m] of [[s[0], i - 1], [s[1], i + 1]]) { const low = high(m); if (low < e - .01) both(k, L.wall, p(edge, a, low - .05), p(IN, a, low - .05), p(IN, a, e), p(edge, a, e)); }
      });
      k.shape(...L.trim, geo.barrel, t.x, r.top - .16, t.y, 2 * R + .12, .12, 2 * R + .12); // a course of stone, level with the walk
      // Arrow loops that look outwards.
      const plate = (mat, a, w, y0, y1, r) => { const q = (s, up) => [t.x + r * Math.cos(a) - s * Math.sin(a), up, t.y + r * Math.sin(a) + s * Math.cos(a)]; k.quad(...mat, q(w, y0), q(-w, y0), q(-w, y1), q(w, y1)); };
      for (const a of [-.95, 0, .95]) for (const y of [.95]) { plate(L.trim, out + a, .17, y - .08, y + .82, R + .02); plate(DARK, out + a, .05, y, y + .74, R + .035); plate(DARK, out + a, .13, y + .36, y + .46, R + .036); }
      if (!room) return;
      // Over the windows and the two doorways a band of wall, a ceiling of boards and a pointed roof.
      parts.forEach((s, i) => { const y = t.top + 1.2; ring(L.wall, s, edge, y, edge, H); inward(L.wall, s, IN, y, H); k.quad(...L.trim, p(IN, s[0], y), p(edge, s[0], y), p(edge, s[1], y), p(IN, s[1], y)); ring(L.trim, s, edge, H - .12, edge + .12, H); });
      const lid = even.map(a => p(R + .15, a, H - .02)); for (let i = 1; i < n - 1; i++) k.tri('planks', '#8a6748', lid[0], lid[i], lid[i + 1]);
      const wide = 2 * (R + .42), tall = R * 1.75; k.shape(...L.roof, geo.cone, t.x, H + tall / 2 - .04, t.y, wide, tall, wide);
      const tip = H + tall; k.tube('paint', '#d8b050', [t.x, tip - .15, t.y], [t.x, tip + .9, t.y], .035, .02); pennon(k, t.x, tip + .85, t.y, 1);
    }
    function pennon(k, x, y, z, s) { for (let i = 0; i < 4; i++) { const w = [.24, .18, .12, .06, 0], e = j => [x + .05 + j * .3 * s, z + Math.sin(j * 1.3) * .09 * s], [a, b] = [e(i), e(i + 1)]; both(k, i % 2 ? GOLD : RED, [a[0], y - w[i] * s, a[1]], [b[0], y - w[i + 1] * s, b[1]], [b[0], y + w[i + 1] * s, b[1]], [a[0], y + w[i] * s, a[1]]); } }

    // The way through a ring: an arch between two towers. The outer one has a portcullis, doors and a drawbridge.
    function gatehouse(k, geo, town, r) {
      const { fort } = town, { gate, floor, bridge } = fort, L = skin(town), { x: gx, y: gz, dx: ox, dy: oz } = r.arch, main = r === fort.rings[0], ruined = main && gate.ruined, long = ox ? bridge.w : bridge.h;
      const P = (u, up, v) => [gx - oz * u + ox * v, up, gz + ox * u + oz * v], block = (mat, u, up, v, w, h, d) => { const [X, , Z] = P(u, 0, v); k.box(...mat, X, up, Z, ox ? d : w, h, ox ? w : d); };
      const front = main ? 2.42 : 1.5, back = -1.45, high = r.top, spring = r.top > 2.9 ? .95 : .7, R = 1.28, deep = front - back, mid = (front + back) / 2;
      if (main) block(L.wall, 0, floor, 1.72, 4.6, -floor - .02, 1.5); // it stands in the ditch
      if (ruined) {
        for (const s of [-1, 1]) { block(L.wall, s * 2, 0, mid, 1, s > 0 ? 2.3 : 1.2, deep); for (let i = 0; i < 4; i++) block(i % 2 ? L.trim : L.wall, s * (1.72 + i * .17), s > 0 ? 2.3 : 1.2, front - .5 - i * .9, .44, .2 + .16 * (i % 3), .6); }
        for (let i = 0; i < 15; i++) { const a = i * 2.4, d = .3 + i * .14; block(i % 3 ? L.wall : L.trim, 1.3 * Math.sin(a) * Math.min(1, d), 0, .3 + Math.cos(a) * d, .3 + .1 * (i % 3), .14 + .08 * (i % 4), .36); }
        for (let i = 0; i < 4; i++) k.tube(...IRON, P(-.9 + i * .5, .08, -.3), P(-.5 + i * .42, .3, .9), .035, .035);
        return;
      }
      for (const s of [-1, 1]) block(L.wall, s * 2, 0, mid, 1, high, deep);
      const n = k.low ? 6 : 12, arc = i => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * 1.5, spring + Math.sin(a) * R]; };
      for (let i = 0; i < n; i++) {
        const [u0, h0] = arc(i), [u1, h1] = arc(i + 1);
        for (const v of [front, back]) { both(k, L.wall, P(u0, h0, v), P(u1, h1, v), P(u1, high, v), P(u0, high, v)); k.tube(...L.trim, P(u0, h0, v), P(u1, h1, v), .11, .11); }
        both(k, L.wall, P(u0, h0, back), P(u1, h1, back), P(u1, h1, front), P(u0, h0, front));
      }
      block(L.way.slice(0, 2), 0, high - .02, mid, 5, .04, deep);
      // Battlements on corbels over the front, and plain ones over the back.
      for (const [v, e] of [[front + .1, 1], [back, 0]]) {
        block(L.wall, 0, high - .05, v, 4.9, .4, .3); for (const u of [-2, -1, 0, 1, 2]) { block(L.wall, u, high + .35, v, .56, .44, .3); block(L.trim, u, high + .79, v, .62, .06, .36); if (e && !k.low) for (const s of [-.25, .25]) block(L.trim, u + s, high - .24, v, .16, .2, .24); }
        if (e) block(L.trim, 0, high - .1, v, 4.9, .08, .36);
      }
      if (high > 2.9) for (const u of [-1.05, 1.05]) { block(L.trim, u, high - 1.02, front + .01, .26, .74, .05); block(DARK, u, high - .96, front + .03, .09, .6, .05); }
      const crest = high - .24, at = front + .24; block(GOLD, 0, crest, at, .6, .62, .06); block(RED, 0, crest + .05, at + .03, .48, .52, .05); block(GOLD, 0, crest + .05, at + .06, .1, .52, .04); block(GOLD, 0, crest + .3, at + .06, .48, .1, .04);
      for (const s of [-1, 1]) block(['lamp', '#ffdf9c'], s * 1.9, 1.35, front + .1, .14, .26, .14);
      if (!main) return;
      // The portcullis, drawn up into the arch or let down, and the doors behind it.
      const drop = gate.open ? spring + R - .42 : .02, head = spring + R + .1;
      for (let i = 0; i < 9; i++) { const u = -1.36 + i * .34, top = Math.min(head, spring + R * Math.sqrt(Math.max(0, 1 - (u / 1.5) ** 2)) + .04); if (top > drop + .1) { k.tube(...IRON, P(u, drop + .08, 1.1), P(u, top, 1.1), .04, .04); k.tube(...IRON, P(u, drop + .08, 1.1), P(u, drop - .02, 1.1), .045, .005); } }
      for (let y = drop + .25; y < head - .1; y += .34) { const half = y < spring ? 1.48 : 1.5 * Math.sqrt(Math.max(0, 1 - ((y - spring) / R) ** 2)); k.tube(...IRON, P(-half, y, 1.1), P(half, y, 1.1), .035, .035); }
      for (const s of [-1, 1]) { const w = gate.open ? [.1, 1.3] : [1.46, .12], u = gate.open ? s * 1.43 : s * .74, v = gate.open ? -.8 : -.1; block(WOOD, u, .04, v, w[0], spring + .55, w[1]); for (const y of [.35, spring + .2]) block(IRON, u, y, v, w[0] + .03, .09, w[1] + .03); }
      // The bridge hangs on two chains. Drawn up, it closes the arch.
      if (!gate.open) { block(['planks', '#a07c58'], 0, .05, front + .2, 3, long, .12); for (let y = .2; y < long; y += .5) block(BEAM, 0, y, front + .29, 3, .1, .06); for (const u of [-1.2, 1.2]) block(IRON, u, .05, front + .28, .1, long, .05); }
      for (const s of [-1, 1]) k.tube(...IRON, P(s * 1.3, spring + R + .35, front + .02), gate.open ? P(s * 1.38, .04, 2.4 + long) : P(s * 1.38, long, front + .28), .03, .03);
    }

    // The great tower: a square block of several floors with turrets at its corners. Its door is where the rules have it.
    function keep(k, geo, town, b, index, bendy) {
      if (town.fort.kind === 'shiro') return tenshu(k, geo, town, b, index, bendy);
      const L = skin(town), { x, y, w, h, floors, door } = b, X = x + w / 2, Z = y + h / 2, F = 1.8, H = floors * F + .3, side = door[1] === y + h - 1 ? 0 : door[0] === x ? 1 : door[1] === y ? 2 : 3, big = w > 5 && h > 5, tw = big ? 1.5 : 1.15;
      k.warp = bendy ? wonky.warpFor(town, b, index, H) : null;
      k.box(...L.wall, X, 0, Z, w - .3, H, h - .3); k.box(...L.wall, X, 0, Z, w - .02, .7, h - .02); k.box(...L.trim, X, .7, Z, w - .14, .08, h - .14);
      // A wall seen from the front: u along it, v out of it.
      const wall = n => { const [nx, nz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][n], half = (n % 2 ? w : h) / 2 - .15, wide = n % 2 ? h : w; return { wide, box: (mat, u, up, v, a, b, c) => k.box(...mat, X + nx * (half + v) + nz * u, up, Z + nz * (half + v) - nx * u, nx ? c : a, b, nx ? a : c) }; };
      for (let n = 0; n < 4; n++) {
        const { wide, box } = wall(n), room = wide - 2 * tw - .2, at = n === 0 ? door[0] + .5 - X : n === 2 ? X - door[0] - .5 : n === 1 ? door[1] + .5 - Z : Z - door[1] - .5;
        for (let f = 1; f < floors; f++) box(L.trim, 0, f * F + .1, .02, wide - .4, .08, .1);
        const bays = Math.max(1, Math.floor(room / 1.7));
        if (!k.low) for (let i = 1; i < bays; i++) { const u = (i / bays - .5) * room; if (n !== side || Math.abs(u - at) > 1) { box(L.wall, u, .7, .05, .34, H - 1.1, .2); } } // buttresses
        for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) {
          const u = ((i + .5) / bays - .5) * room, sill = f * F + .62, tall = f === floors - 1 ? .78 : f ? .66 : .5, pair = f > 1;
          if (n === side && !f && Math.abs(u - at) < 1.3) continue;
          box(L.trim, u, sill - .1, .03, pair ? .74 : .4, .1, .12); box(L.trim, u, sill, .01, pair ? .66 : .32, tall + .1, .05);
          for (const s of pair ? [-.15, .15] : [0]) { box(f > 1 ? ['glass', '#c8b070'] : DARK, u + s, sill, .03, f ? .2 : .1, tall, .05); k.low || box(DARK, u + s, sill + tall - .02, .03, f ? .12 : .06, .07, .05); }
        }
        if (n === side) { // a round arch, steps and two banners
          for (const s of [-1, 1]) { box(L.trim, at + s * .55, 0, .1, .2, 1.15, .24); if (big) { box(RED, at + s * 1.25, 1.5, .1, .5, 2.1, .04); box(GOLD, at + s * 1.25, 1.55, .12, .5, .08, .04); box(GOLD, at + s * 1.25, 2.4, .12, .24, .3, .04); box(BEAM, at + s * 1.25, 3.6, .12, .6, .07, .07); } }
          box(WOOD, at, 0, .1, .9, 1.15, .08); box(IRON, at, .35, .13, .9, .07, .06); box(IRON, at, .9, .13, .9, .07, .06); box(DARK, at, .02, .135, .035, 1.1, .05);
          for (const [a, c] of [[1.3, 1.15], [1.04, 1.31], [.6, 1.46]]) box(L.trim, at, c, .1, a, .16, .24);
          for (const s of [-1, 1]) box(['lamp', '#ffdf9c'], at + s * .82, 1.05, .2, .13, .24, .13);
        }
        // The battlements.
        const m = Math.max(2, Math.round(room / .95)); box(L.trim, 0, H - .28, .08, wide - .3, .1, .24); box(L.wall, 0, H - .18, .1, wide - .2, .55, .28);
        for (let i = 0; i < m; i++) { const u = ((i + .5) / m - .5) * room; box(L.wall, u, H + .37, .1, .52, .42, .28); box(L.trim, u, H + .79, .1, .58, .06, .34); if (!k.low) box(L.trim, u, H - .44, .08, .16, .17, .2); }
      }
      k.box(...L.way.slice(0, 2), X, H, Z, w - .5, .03, h - .5);
      // Turrets, and a hipped roof between them.
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const tx = X + s * (w / 2 - tw / 2), tz = Z + t * (h / 2 - tw / 2), th = H + 1.25;
        k.box(...L.wall, tx, 0, tz, tw, th, tw); k.box(...L.trim, tx, th - .1, tz, tw + .16, .12, tw + .16); k.box(...L.trim, tx, H - .3, tz, tw + .08, .1, tw + .08);
        for (const a of [-1, 1]) for (const c of [-1, 1]) k.box(...L.wall, tx + a * (tw / 2 - .1), th, tz + c * (tw / 2 - .1), .36, .4, .36);
        for (const f of [1.2, 2.7, 4.2, 5.7]) if (f < th - .8) { k.box(...DARK, tx + s * (tw / 2), f, tz, .03, .56, .09); k.box(...DARK, tx, f, tz + t * (tw / 2), .09, .56, .03); }
        const e = th + .05, top = e + 1.5, q = tw / 2 - .12, c = [[-q, -q], [-q, q], [q, q], [q, -q]].map(([a, b]) => [tx + a, e, tz + b]); for (let i = 0; i < 4; i++) k.tri(...L.roof, c[i], c[(i + 1) % 4], [tx, top, tz]);
        if (s === t) { k.tube('paint', '#d8b050', [tx, top - .05, tz], [tx, top + .8, tz], .035, .02); pennon(k, tx, top + .7, tz, .8); }
      }
      const rw = w / 2 - 1.1, rh = h / 2 - 1.1, e = H + .05, top = H + Math.min(rw, rh) * .9, ew = rw > rh, ridge = Math.abs(rw - rh), A = [X - (ew ? ridge : 0), top, Z - (ew ? 0 : ridge)], B = [X + (ew ? ridge : 0), top, Z + (ew ? 0 : ridge)], [nw, sw, se, ne] = [[-rw, -rh], [-rw, rh], [rw, rh], [rw, -rh]].map(([a, b]) => [X + a, e, Z + b]);
      if (ew) { k.tri(...L.roof, nw, sw, A); k.quad(...L.roof, sw, se, B, A); k.tri(...L.roof, se, ne, B); k.quad(...L.roof, ne, nw, A, B); } else { k.quad(...L.roof, nw, sw, B, A); k.tri(...L.roof, sw, se, B); k.quad(...L.roof, se, ne, A, B); k.tri(...L.roof, ne, nw, A); }
      const pole = top + 3; k.tube('paint', '#e8e2d2', [X, top - .2, Z], [X, pole, Z], .06, .04); k.shape(...GOLD, geo.leaves, X, pole + .05, Z, .16, .16, .16); pennon(k, X, pole - .45, Z, 1.9);
      k.warp = null;
    }

    // A great crossbow on a turntable.
    function ballista(k, geo, town, { x, y, dx, dy }) {
      const L = skin(town), X = x + .5, Z = y + .5, base = groundHeight(town, X, Z), at = (f, up, side = 0) => [X + dx * f - dy * side, base + up, Z + dy * f + dx * side], oak = ['timber', '#8a6444'];
      k.shape(...L.trim, geo.barrel, X, base + .06, Z, .95, .12, .95); k.shape(...oak, geo.barrel, X, base + .2, Z, .5, .2, .5);
      for (const s of [-.16, .16]) { k.tube(...oak, at(-.42, .12, s), at(.05, .52, s * .7), .05, .05); k.tube(...oak, at(.3, .12, s), at(.05, .52, s * .7), .05, .05); k.tube(...oak, at(-.62, .5, s * .5), at(.62, .66, s * .5), .05, .05); }
      for (const s of [-1, 1]) { k.tube(...IRON, at(.42, .5, s * .2), at(.42, .86, s * .2), .07, .07); k.tube(...oak, at(.42, .68, s * .2), at(.2, .7, s * .78), .055, .03); k.tube('paint', '#d8ccb0', at(.2, .7, s * .77), at(-.3, .6, 0), .012, .012); }
      k.tube('timber', '#c0a070', at(-.3, .61), at(.85, .75), .028, .028); k.tube(...IRON, at(.85, .75), at(1, .768), .055, .005); k.tube(...oak, at(-.5, .56, -.3), at(-.5, .56, .3), .04, .04);
    }
    function well(k, geo, town, [x, y]) {
      const L = skin(town), X = x + .5, Z = y + .5;
      k.shape(...L.wall, geo.barrel, X, .24, Z, .92, .48, .92); k.shape(...L.trim, geo.barrel, X, .5, Z, 1, .08, 1); k.shape('paint', '#16262c', geo.barrel, X, .545, Z, .7, .02, .7);
      for (const s of [-.4, .4]) k.box(...BEAM, X + s, .3, Z, .09, 1.15, .09);
      k.tube(...BEAM, [X - .42, 1.1, Z], [X + .42, 1.1, Z], .05, .05); k.tube('paint', '#cbb88c', [X, 1.1, Z], [X, .72, Z], .012, .012); k.shape(...WOOD, geo.barrel, X, .66, Z, .2, .2, .2);
      for (const s of [-1, 1]) both(k, L.roof, [X - .6, 1.36, Z + s * .5], [X + .6, 1.36, Z + s * .5], [X + .6, 1.78, Z], [X - .6, 1.78, Z]);
      for (const s of [-.58, .58]) both(k, WOOD, [X + s, 1.38, Z - .44], [X + s, 1.38, Z + .44], [X + s, 1.74, Z], [X + s, 1.74, Z]);
    }

    // ---- Stockades ----
    // Pointed logs with a plank walk on posts behind them, square blockhouses whose upper floor juts out, and a gate under one more. All of it is
    // wood, so what falls is a heap of logs.
    const PINE = [[2.25, 2.95, 5], [1.85, 2.4, 3.9], [2.65, 3.6, 6.4]].map(([r, g, b]) => ({ isColor: true, r, g, b })), BURNT = ['timber', { isColor: true, r: .5, g: .6, b: .9 }], DECK = ['planks', { isColor: true, r: .62, g: .58, b: .66 }], SHAKES = ['boards', { isColor: true, r: 1.7, g: 1.8, b: 1.9 }], CHINK = ['plaster', '#9c8c74'];
    const chance = n => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }, log = n => ['timber', PINE[Math.floor(chance(n) * 3)]];
    const deck = (k, p) => { ground(k, DECK, p); const q = p.map(([a, h, b]) => [a, h - .07, b]); k.tri(...BEAM, q[0], q[2], q[1]); k.tri(...BEAM, q[0], q[3], q[2]); };
    const boxed = t => [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [t.x + a * t.r, t.y + b * t.r]);

    // One square of the palisade, its walk, its stairs or the floor of a blockhouse. What lies at its foot is drawn already, unless all of it is up.
    function palisade(k, town, x, y, { at, lies, here, up, mid, w, towers, cliff }) {
      const { fort } = town, L = skin(town), all = up.every(Boolean), X = x + .5, Z = y + .5, lay = at.map(([a, b], i) => [a, here[i], b]);
      if (all) ground(k, L.yard, at.map(([a, b]) => [a, 0, b]));
      if (mid.part === 'stair' && all) {
        const s = fort.rings[0].stairs.find(s => inside(s, X, Z)), lo = Math.min(...here), rise = Math.max(...here) - lo, n = k.low ? 2 : 4, side = (a, u, b) => [X + s.dx * a + s.ox * b, u, Z + s.dy * a + s.oy * b];
        if (rise < .01) { deck(k, lay); for (const b of [-.42, .42]) k.tube(...log(x + y + b), side(.35, 0, b), side(.35, lo - .05, b), .07, .07); return true; }
        for (let i = 0; i < n; i++) { const a = (i + .5) / n - .5; k.box(...DECK, X + s.dx * a, lo + rise * (i + 1) / n - .06, Z + s.dy * a, s.dx ? 1.15 / n : .94, .06, s.dx ? .94 : 1.15 / n); }
        for (const b of [-.42, .42]) k.tube(...log(x * 3 + y + b), side(-.5, lo - .05, b), side(.5, lo + rise - .05, b), .07, .07);
        return true;
      }
      if (!cliff && all && Math.max(...here) - Math.min(...here) > .05) climb(k, x, y, here, towers, ['timber', PINE[1]], DECK);
      else if (!cliff ? up.some(Boolean) : w && !w.o && up.some(Boolean)) deck(k, all ? lay : lay.map(([a, h, b]) => [a, w ? Math.min(h, w.r.top) : h, b]));
      for (const t of towers) if (cliff) { const part = clip(boxed(t), x, y); if (part.length > 2) level(k, DECK, part, t.top); }
      const { arch } = fort.rings[0], beside = Math.abs((X - arch.x) * arch.dy) + Math.abs((Z - arch.y) * arch.dx);
      if (!w || !w.o || towers.some(t => Math.max(Math.abs(X - t.x), Math.abs(Z - t.y)) < t.r)) return true;
      if (!fort.gate.ruined && beside < 2.5 && Math.abs((X - arch.x) * arch.dx + (Z - arch.y) * arch.dy) < 2) return true; // the logs of the gatehouse stand there
      const g = w.o, top = w.r.top, P = (s, up, o) => w.at(w.s + s, up, o), high = [0, 1].map(s => { const [a, , b] = P(s, 0, g * .5), i = at.findIndex(p => p[0] === Math.round(a) && p[1] === Math.round(b)); return lies[i].layer === 'road' || up[i] ? top : Math.min(here[i], top); }), whole = Math.min(...high) === top, seed = w.s * 7 + w.axis * 31 + Math.round(w.axis ? w.r.y0 * g : w.r.x0 * g);
      const box = (mat, s, up, o, l, h, d) => { const [a, , b] = P(s, 0, o); k.box(...mat, a, up, b, w.axis ? l : d, h, w.axis ? d : l); };
      if (g > 0) {
        if (fort.floor) both(k, EARTH.slice(0, 2), P(0, fort.floor, .5), P(1, fort.floor, .5), P(1, 0, .5), P(0, 0, .5)); // the bank behind the logs, which stand in the moat
        const n = k.low ? 3 : 4, r = .52 / n;
        for (let i = 0; i < n; i++) {
          const s = (i + .5) / n, c = chance(seed + i * 3.7), o = .88 + (c - .5) * .05, [a, , b] = P(s, 0, o), near = Math.min(...towers.map(t => Math.max(Math.abs(a - t.x), Math.abs(b - t.y)) - t.r), 9), low = high[0] + (high[1] - high[0]) * s;
          if (near < -.1) continue;
          const full = low > top - .01, h = full ? near < .36 ? top + .42 : top + .46 + c * .14 : Math.max(.2 + c * .5, low * (.55 + c * .5)), mat = full ? log(seed + i) : c < .5 ? BURNT : log(seed + i);
          k.tube(...mat, [a, fort.floor, b], [a, h, b], r, r * .96); if (near >= .36) k.tube(...mat, [a, h, b], [a, h + (full ? .24 : .1), b], r * .96, full ? .012 : .05);
        }
        if (whole) {
          box(DECK, .5, top - .07, .64, 1, .07, .32); k.tube(...log(seed + 9), P(0, top + .27, .72), P(1, top + .27, .72), .05, .05);
          if (w.s % 2 === 0 && !k.low) for (const o of [1.015, .745]) box(DARK, .5, top + .12, o, .07, .26, .02); // loopholes
        }
      } else if (whole) {
        box(DECK, .5, top - .07, -.6, 1, .07, .22); k.tube(...log(seed + 5), P(0, top - .14, -.62), P(1, top - .14, -.62), .07, .07); k.tube(...log(seed + 6), P(.5, 0, -.62), P(.5, top - .1, -.62), .08, .075);
        if (!k.low) for (const s of [.08, .92]) k.tube(...log(seed + 8), P(.5, top * .55, -.62), P(s, top - .16, -.62), .04, .04);
      } else for (const s of [.25, .75]) if (chance(seed + s) < .6) k.tube(...BURNT, P(s, 0, -.6), P(s + .1, .3 + chance(seed + s * 2) * .6, -.55), .07, .05);
      return true;
    }

    // Four walls of logs that cross at the corners, hx by hz from the middle. loop: the height of a row of loopholes. gaps: the sides with a doorway, up to door.
    function crib(k, X, Z, hx, hz, from, to, { loop = -9, gaps = [], door = 0 } = {}) {
      const r = .15, step = .265;
      for (let n = 0; n < 4; n++) {
        const [nx, nz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][n], half = nx ? hz : hx, out = nx ? hx : hz, P = (u, up, v = 0) => [X + nx * (out + v) + nz * u, up, Z + nz * (out + v) - nx * u], block = (mat, u, up, v, w, h, d) => { const [a, , b] = P(u, 0, v); k.box(...mat, a, up, b, nx ? d : w, h, nx ? w : d); };
        const runs = y => gaps[n] && y < door ? [[-half - .2, -.56], [.56, half + .2]] : [[-half - .2, half + .2]], fill = (a, b) => { if (b > a + .02) for (const [u, v] of runs((a + b) / 2)) { const [c, d] = [Math.max(u, -half), Math.min(v, half)]; block(CHINK, (c + d) / 2, a, 0, d - c, b - a, .12); } };
        fill(from, Math.min(to, Math.max(from, loop - .15))); if (to > loop + .15) fill(Math.max(from, loop + .15), gaps[n] ? Math.max(door, loop + .15) : to); if (gaps[n] && to > door) fill(door, to);
        for (let i = 0, y = from + (nx ? r + step / 2 : r); y < to; i++, y += step) { if (Math.abs(y - loop) < .2) continue; for (const [u, v] of runs(y)) k.tube(...log(i * 5 + n * 3 + X), P(u, y), P(v, y), r, r); }
        if (to > loop && loop > from) { const m = Math.round(half * 2 / .62); for (let i = 0; i < m; i++) { const u = (i - (m - 1) / 2) * half * 2 / m; if (!gaps[n] || Math.abs(u) > .75) block(log(i + n), u, loop - .2, 0, half * 2 / m - .2, .4, .22); } }
        if (gaps[n]) for (const u of [-.6, .6]) k.tube(...log(u + n), P(u, door - 1.9), P(u, Math.min(to, door + .05)), .1, .1);
      }
    }
    // A hipped or gabled roof of split shakes, hx by hz at its eaves, drawn from both sides.
    function shakes(k, X, Z, hx, hz, y, rise) {
      const long = Math.max(0, hx - hz), deep = Math.max(0, hz - hx), c = [[-hx, -hz], [-hx, hz], [hx, hz], [hx, -hz]].map(([a, b]) => [X + a, y, Z + b]), A = [X - long, y + rise, Z - deep], B = [X + long, y + rise, Z + deep];
      const put = (...p) => both(k, SHAKES, ...(p.length > 3 ? p : [p[0], p[1], p[2], p[2]]));
      if (hx >= hz) { put(c[0], c[1], A); put(c[1], c[2], B, A); put(c[2], c[3], B); put(c[3], c[0], A, B); } else { put(c[0], c[1], B, A); put(c[1], c[2], B); put(c[2], c[3], A, B); put(c[3], c[0], A); }
      for (let i = 0; i < 4; i++) k.tube(...BEAM, c[i], c[(i + 1) % 4], .05, .05);
    }
    // Logs in a heap round a point.
    const heap = (k, X, Z, far, n, seed, base = 0) => { for (let i = 0; i < n; i++) { const a = chance(seed + i) * 6.28, d = far * Math.sqrt(chance(seed + i * 1.7)), b = chance(seed + i * 2.3) * 3.14, l = .4 + chance(seed + i * 3.1) * .7, x = X + d * Math.cos(a), z = Z + d * Math.sin(a), y = base + .12 + chance(seed + i * 4.3) * .3; k.tube(...(i % 3 ? log(seed + i) : BURNT), [x - l * Math.cos(b), y - .08, z - l * Math.sin(b)], [x + l * Math.cos(b), y + .3 * chance(seed + i * 5.9), z + l * Math.sin(b)], .13, .11); } };

    function blockhouse(k, geo, town, r, t, roofs) {
      const { fort } = town, { x: X, y: Z, top: F } = t, base = fort.floor, B = t.r - .15, U = t.r + .28;
      if (t.fallen) { crib(k, X, Z, B, B, base, .45); heap(k, X, Z, B, k.low ? 9 : 18, X * 3 + Z, .15); return; }
      crib(k, X, Z, B, B, base, F - .2);
      const sides = [[0, 1], [-1, 0], [0, -1], [1, 0]], gaps = sides.map(([a, b]) => Math.abs(off(r, X + a * t.r, Z + b * t.r)) < .5);
      sides.forEach(([a, b], n) => { // the joists of the upper floor, and a strip of it all round
        const strip = (u, l) => k.box(...DECK, X + a * (U - .17) + b * u, F - .13, Z + b * (U - .17) - a * u, a ? .36 : l, .12, a ? l : .36);
        if (gaps[n]) for (const s of [-1, 1]) strip(s * (U + .5) / 2, U - .5); else { strip(0, 2 * U); for (const u of [-1.5, -.75, 0, .75, 1.5]) k.tube(...log(u + n), [X + a * B + b * u, F - .2, Z + b * B - a * u], [X + a * (U + .12) + b * u, F - .2, Z + b * (U + .12) - a * u], .08, .08); }
        if (!gaps[n] && !k.low) for (const u of [-.8, .8]) k.box(...DARK, X + a * (B + .15) + b * u, Math.max(.75, F * .45), Z + b * (B + .15) - a * u, a ? .03 : .26, .09, a ? .26 : .03);
      });
      crib(k, X, Z, U, U, F - .02, roofs ? F + 1.5 : F + .5, { loop: F + .67, gaps, door: F + 1.2 });
      if (roofs) { shakes(k, X, Z, U + .42, U + .42, F + 1.45, 1.35); k.tube(...log(3), [X, F + 2.7, Z], [X, F + 3.1, Z], .07, .05); }
    }

    // Two leaves of heavy planks, which open inwards.
    function leaves(k, block, gate, tall, tint) {
      for (const s of [-1, 1]) {
        const open = gate.open, leaf = (mat, a, up, w, h, d) => open ? block(mat, s * (1.5 - d / 2), up, -.05 - a, d, h, w) : block(mat, s * (1.47 - a), up, -d / 2, w, h, d);
        for (let i = 0; i < 5; i++) { const a = .15 + i * .29; leaf(['planks', tint || { isColor: true, r: .5 + .06 * (i % 2), g: .44 + .05 * (i % 2), b: .46 }], a, .05, .28, tall + .05 * (i % 2), .1); }
        for (const y of [.3, tall - .3]) { leaf(BEAM, .73, y, 1.42, .16, .16); leaf(IRON, .55, y + .04, 1, .06, .18); }
      }
      if (!gate.open) block(BEAM, 0, tall * .5 - .09, -.16, 3, .18, .16); // the bar
    }
    // A bridge that goes up with the gate, on two ropes.
    function span(k, P, block, { gate, bridge, turn }, V, F) {
      const long = turn % 2 ? bridge.w : bridge.h;
      if (!gate.open) { block(['planks', '#a07c58'], 0, .05, V + .1, 3, long, .12); for (let y = .2; y < long; y += .5) block(BEAM, 0, y, V + .19, 3, .1, .06); }
      for (const s of [-1, 1]) k.tube('paint', '#cbb88c', P(s * 1.35, F - .2, V), gate.open ? P(s * 1.38, .04, 1.4 + long) : P(s * 1.38, long, V + .18), .03, .03);
    }

    // The gate: two leaves of heavy planks between walls of logs, and a blockhouse over them that the walk goes through. Over a moat there is a
    // bridge that goes up with the gate.
    function gateway(k, geo, town, r, roofs) {
      const { fort } = town, { gate, bridge } = fort, { x: gx, y: gz, dx: ox, dy: oz } = r.arch, F = r.top + r.lift;
      const P = (u, up, v) => [gx - oz * u + ox * v, up, gz + ox * u + oz * v], block = (mat, u, up, v, w, h, d) => { const [X, , Z] = P(u, 0, v); k.box(...mat, X, up, Z, ox ? d : w, h, ox ? w : d); }, U = 2.5, V = 1.5;
      if (gate.ruined) {
        for (const s of [-1, 1]) { for (const v of [-.95, 1.1]) k.tube(...BURNT, P(s * 1.78, fort.floor, v), P(s * 1.78, [.7, 1.5, .4, 1.1][(s > 0 ? 2 : 0) + (v > 0 ? 1 : 0)], v), .19, .17); const [a, , b] = P(s * 1.9, 0, .1); heap(k, a, b, .5, 6, a * 3 + b, .1); }
        return;
      }
      for (const s of [-1, 1]) { const [X, , Z] = P(s * 2.02, 0, 0); crib(k, X, Z, ox ? V - .25 : .3, ox ? .3 : V - .25, fort.floor, F - .2); for (const v of [-1.3, 1.3]) k.tube(...log(s * 2 + v), P(s * 1.6, .6, v), P(s * .9, F - .24, v), .07, .07); }
      block(DECK, 0, F - .09, 0, 2 * U, .08, 2 * V); for (const v of [-1.35, -.7, 0, .7, 1.35]) k.tube(...log(v), P(-U, F - .17, v), P(U, F - .17, v), .08, .08);
      // The blockhouse: a doorway at each end, on the walk.
      const [X, , Z] = P(0, 0, 0); crib(k, X, Z, ox ? V : U, ox ? U : V, F, roofs ? F + 1.5 : F + .5, { loop: F + .67, gaps: ox ? [1, 0, 1, 0] : [0, 1, 0, 1], door: F + 1.2 });
      if (roofs) shakes(k, X, Z, (ox ? V : U) + .42, (ox ? U : V) + .42, F + 1.45, 1.35);
      leaves(k, block, gate, F - .4);
      for (const s of [-1, 1]) block(['lamp', '#ffdf9c'], s * 2.02, 1.1, V, .13, .24, .13);
      if (bridge) span(k, P, block, fort, V, F);
    }

    // The flag on the parade ground: thirteen stripes and a ring of stars in the eras that had it, and a pennon in the others.
    function colors(k, geo, town, [x, y]) {
      const X = x + .5, Z = y + .5, H = 6.4; k.shape(...DECK, geo.barrel, X, .12, Z, .95, .24, .95); k.tube('paint', '#e8e2d2', [X, .2, Z], [X, H, Z], .07, .04); k.shape(...GOLD, geo.leaves, X, H + .05, Z, .17, .17, .17);
      const late = town.fort.kind === 'gunfort', glow = late && skin(town).glow; if (!glow && /medieval|castle|japan|renaissance|country|future/.test(town.era)) return pennon(k, X, H - .5, Z, 2);
      const P = (i, up, off = 0) => [X + .05 + i * .31, up, Z + Math.sin(i * 1.1) * .1 + off], tall = 1.17, n = k.low ? 3 : 6;
      for (let i = 0; i < n; i++) { const a = i * 6 / n, b = (i + 1) * 6 / n; for (let j = 0; j < 13; j++) { const hi = H - .12 - j * tall / 13, lo = hi - tall / 13; both(k, glow ? j > 4 && j < 8 ? ['glow', glow] : ['paint', j < 5 ? '#e8eef2' : '#2f4a5c'] : ['paint', j < 7 && b < 3.01 ? '#2b3f6b' : j % 2 ? '#f0e8d4' : '#b03a30'], P(a, lo), P(b, lo), P(b, hi), P(a, hi)); } }
      if (!k.low && !glow) for (let i = 0; i < (late ? 24 : 13); i++) { const a = i * 6.283 / 13, u = late ? .3 + i % 6 * .48 : 1.5 + Math.cos(a) * .85, v = late ? H - .2 - (i / 6 | 0) * .16 : H - .43 + Math.sin(a) * .22; for (const o of [-.012, .012]) both(k, ['paint', '#f4eede'], P(u - .07, v - .022, o), P(u + .07, v - .022, o), P(u + .07, v + .022, o), P(u - .07, v + .022, o)); }
    }

    // ---- Japanese castles ----
    // Fitted stone that leans back in a curve, white plaster under tiles on top of it, square turrets of two tiers, and a room over the gate.
    const WHITE = ['plaster', '#f8f5ee'], LACQUER = ['paint', '#2e2a2a'], CEDAR = ['boards', '#6a5444'], KAWARA = ['slate', { isColor: true, r: .62, g: .68, b: .8 }], RIDGE = ['paint', '#4a515d'];
    const sag = (up, from, to) => .16 * (to - from) * (1 - (up - from) / (to - from)) ** 2; // how far the foot of a wall stands out
    const facing = (X, Z, hx, hz, n) => { const [nx, nz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][n], out = nx ? hx : hz, at = (u, up, v = 0) => [X + nx * (out + v) + nz * u, up, Z + nz * (out + v) - nx * u]; return { half: nx ? hz : hx, at, block: (k, mat, u, up, v, w, h, d) => { const [a, , b] = at(u, 0, v); if (w > .01 && h > .01) k.box(...mat, a, up, b, nx ? d : w, h, nx ? w : d); } }; };
    function stones(k, mat, X, Z, hx, hz, from, to, wide = 1) {
      const n = k.low ? 2 : 4, ring = i => { const y = from + (to - from) * i / n, o = wide * sag(y, from, to); return [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [X + a * (hx + o), y, Z + b * (hz + o)]); };
      for (let i = 0; i < n; i++) { const lo = ring(i), hi = ring(i + 1); for (let j = 0; j < 4; j++) k.quad(...mat, lo[j], lo[(j + 1) % 4], hi[(j + 1) % 4], hi[j]); }
    }
    // The four walls of a room that one can stand in, with barred windows, and a doorway on the sides in gaps.
    function room(k, X, Z, hx, hz, from, to, gaps = []) {
      const sill = from + .36, head = from + .98, door = from + 1.2;
      for (let n = 0; n < 4; n++) {
        const { half, block } = facing(X, Z, hx, hz, n), put = (...p) => block(k, ...p), stretch = (a, b) => {
          const l = b - a, m = (a + b) / 2, count = to > head ? Math.max(1, Math.round(l / 1.3)) : 0; put(CEDAR, m, from, 0, l, .28, .17); put(WHITE, m, from + .26, 0, l, (count ? sill : to) - from - .26, .14);
          if (!count) return; put(WHITE, m, head, 0, l, to - head, .14);
          for (let i = 0; i < count; i++) {
            const step = l / count, wide = Math.min(.74, step * .62), pier = (step - wide) / 2, c = a + step * (i + .5); for (const s of [-1, 1]) put(WHITE, c + s * (wide + pier) / 2, sill, 0, pier, head - sill, .14);
            put(LACQUER, c, sill - .05, 0, wide + .12, .05, .22); put(LACQUER, c, head, 0, wide + .12, .05, .22); for (const u of k.low ? [0] : [-.33, 0, .33]) put(LACQUER, c + u * wide, sill, 0, .045, head - sill, .06);
          }
        };
        if (gaps[n]) { stretch(-half, -.6); stretch(.6, half); put(WHITE, 0, door, 0, 1.2, to - door, .14); for (const s of [-.6, .6]) put(LACQUER, s, from, 0, .09, Math.min(door, to) - from + .05, .22); if (to > door) put(LACQUER, 0, door, 0, 1.3, .07, .22); } else stretch(-half, half);
        put(LACQUER, 0, to - .06, 0, 2 * half + .2, .08, .2);
      }
    }
    // An upper tier, which one only sees from outside. bare(n, u) leaves a window out.
    function tier(k, X, Z, hx, hz, from, to, bare = () => false) {
      k.box(...WHITE, X, from, Z, 2 * hx, to - from, 2 * hz); k.box(...CEDAR, X, from, Z, 2 * hx + .05, Math.min(.3, (to - from) * .3), 2 * hz + .05); k.box(...LACQUER, X, to - .08, Z, 2 * hx + .07, .08, 2 * hz + .07);
      const low = from + (to - from) * .42, tall = (to - from) * .36;
      for (let n = 0; n < 4; n++) { const { half, block } = facing(X, Z, hx, hz, n), count = Math.max(1, Math.round(half * 2 / 1.25)); for (let i = 0; i < count; i++) { const u = ((i + .5) / count - .5) * 2 * half, wide = Math.min(.62, half); if (bare(n, u)) continue; block(k, DARK, u, low, .01, wide, tall, .05); block(k, LACQUER, u, low - .05, .03, wide + .1, .05, .1); if (!k.low) for (const s of [-.3, 0, .3]) block(k, WHITE, u + s * wide, low, .03, .05, tall, .06); } }
    }
    // Tiles that sweep up to their corners: a skirt from hx by hz at its eaves to ix by iz at its top.
    function skirt(k, X, Z, hx, hz, y, ix, iz, rise) {
      const lift = .1 + .05 * Math.min(hx, hz), at = (j, s, d) => { const w = hx + (ix - hx) * d, e = hz + (iz - hz) * d, [a, b] = [[s * w, e], [-w, s * e], [-s * w, -e], [w, -s * e]][j]; return [X + a, y + rise * d ** 1.45 + lift * Math.abs(s) ** 3 * (1 - d) ** 2, Z + b]; };
      const along = k.low ? [-1, 0, 1] : [-1, -.72, 0, .72, 1], deep = k.low ? [0, 1] : [0, .5, 1];
      for (let j = 0; j < 4; j++) {
        for (let a = 1; a < along.length; a++) for (let b = 1; b < deep.length; b++) { const p = [at(j, along[a - 1], deep[b - 1]), at(j, along[a], deep[b - 1]), at(j, along[a], deep[b]), at(j, along[a - 1], deep[b])]; k.quad(...KAWARA, ...p); k.quad('plaster', '#d8d0c0', ...[p[0], p[3], p[2], p[1]].map(([a, y, b]) => [a, y - .06, b])); }
        for (let b = 1; b < deep.length; b++) k.tube(...RIDGE, at(j, 1, deep[b - 1]), at(j, 1, deep[b]), .07, .06);
        if (!k.low) for (let a = 1; a < along.length; a++) k.tube(...RIDGE, at(j, along[a - 1], 0), at(j, along[a], 0), .045, .045);
      }
    }
    // The roof on top: a skirt below and a gable above it. gold: with a pair of golden fish on its ridge.
    function crown(k, geo, X, Z, hx, hz, y, rise, gold) {
      const ew = hx >= hz, long = ew ? hx : hz, deep = ew ? hz : hx, il = long - deep * .45, id = deep * .52, mid = y + rise * .4, top = y + rise, P = (u, up, v) => ew ? [X + u, up, Z + v] : [X - v, up, Z + u];
      skirt(k, X, Z, hx, hz, y, ew ? il : id, ew ? id : il, rise * .4);
      for (const s of [-1, 1]) {
        both(k, KAWARA, P(-il - .08, mid - .05, s * (id + .1)), P(il + .08, mid - .05, s * (id + .1)), P(il + .08, top, 0), P(-il - .08, top, 0));
        const u = s * (il - .1); both(k, WHITE, P(u, mid - .02, -id), P(u, mid - .02, id), P(u, top - .04, 0), P(u, top - .04, 0)); for (const v of [-1, 1]) k.tube(...RIDGE, P(s * (il + .08), mid - .05, v * (id + .1)), P(s * (il + .08), top, 0), .05, .05);
        if (!k.low) k.shape(...(gold ? GOLD : LACQUER), geo.leaves, ...P(s * (il - .06), mid + (top - mid) * .5, 0), .16, .2, .16);
        if (gold) { const e = s * (il - .02); k.tube(...GOLD, P(e, top, 0), P(e + s * .1, top + .24, 0), .13, .1); k.tube(...GOLD, P(e + s * .1, top + .24, 0), P(e - s * .08, top + .56, 0), .1, .015); k.tube(...GOLD, P(e + s * .05, top + .2, 0), P(e - s * .16, top + .24, 0), .05, .01); } else k.shape(...RIDGE, geo.leaves, ...P(s * (il + .04), top + .08, 0), .2, .26, .2);
      }
      k.tube(...RIDGE, P(-il - .1, top + .03, 0), P(il + .1, top + .03, 0), .09, .09);
    }
    // A gable that stands on a skirt, on side n.
    function gable(k, X, Z, hx, hz, n, y, half, rise, back) {
      const { at } = facing(X, Z, hx, hz, n); both(k, WHITE, at(-half, y, -.14), at(half, y, -.14), at(0, y + rise - .04, -.14), at(0, y + rise - .04, -.14));
      for (const s of [-1, 1]) { both(k, KAWARA, at(s * (half + .16), y - .1, 0), at(0, y + rise, 0), at(0, y + rise, -back), at(s * (half + .16), y - .1, -back)); k.tube(...RIDGE, at(s * (half + .16), y - .1, 0), at(0, y + rise, 0), .05, .05); } k.tube(...RIDGE, at(0, y + rise + .02, .04), at(0, y + rise + .02, -back), .06, .06);
    }
    // What is left of it all: stones, tiles, plaster and beams.
    const spill = (k, L, X, Z, far, n, seed, base = 0) => { for (let i = 0; i < n; i++) { const a = chance(seed + i) * 6.28, d = far * Math.sqrt(chance(seed + i * 1.7)), c = chance(seed + i * 2.9), x = X + d * Math.cos(a), z = Z + d * Math.sin(a); if (i % 5 === 4) k.tube(...BEAM, [x - .5 * Math.cos(c * 6), base + .05, z - .5 * Math.sin(c * 6)], [x + .5 * Math.cos(c * 6), base + .2 + .5 * c, z + .5 * Math.sin(c * 6)], .08, .07); else k.box(...[L.wall, KAWARA, WHITE, L.wall][i % 5], x, base - .05, z, .3 + .4 * c, .16 + .24 * chance(seed + i * 4.1), .3 + .35 * chance(seed + i * 5.3)); } };

    function turret(k, geo, town, r, t, roofs) {
      const { fort } = town, L = skin(town), { x: X, y: Z, top: F } = t, base = r === fort.rings[0] ? fort.floor : 0, U = t.r - .14, V = U * .6;
      if (t.fallen) { stones(k, L.wall, X, Z, t.r, t.r, base, .4, .7); level(k, L.wall, boxed(t), .4); spill(k, L, X, Z, t.r - .2, k.low ? 12 : 26, X * 3 + Z, .4); return; }
      stones(k, L.wall, X, Z, t.r, t.r, base, F - .01);
      room(k, X, Z, U, U, F, roofs ? F + 1.5 : F + .5, [[0, 1], [-1, 0], [0, -1], [1, 0]].map(([a, b]) => Math.abs(off(r, X + a * t.r, Z + b * t.r)) < .5)); if (!roofs) return;
      k.box(...DECK, X, F + 1.46, Z, 2 * U, .04, 2 * U); skirt(k, X, Z, U + .6, U + .6, F + 1.42, V, V, .55); tier(k, X, Z, V, V, F + 1.8, F + 2.75); crown(k, geo, X, Z, V + .55 + .25 * (Math.abs(t.dy) > .5), V + .55 + .25 * (Math.abs(t.dy) <= .5), F + 2.68, 1);
    }

    // The gate: heavy doors between two blocks of stone, and a long white room over them that the walk goes through.
    function gatehall(k, geo, town, r, roofs) {
      const { fort } = town, { gate, bridge } = fort, main = r === fort.rings[0], L = skin(town), { x: gx, y: gz, dx: ox, dy: oz } = r.arch, F = r.top + .5, base = main ? fort.floor : 0, U = 2.5, V = 1.5, tall = Math.min(2.3, F - .5);
      const P = (u, up, v) => [gx - oz * u + ox * v, up, gz + ox * u + oz * v], block = (mat, u, up, v, w, h, d) => { const [X, , Z] = P(u, 0, v); k.box(...mat, X, up, Z, ox ? d : w, h, ox ? w : d); }, [X, , Z] = P(0, 0, 0);
      const blocks = h => { for (const s of [-1, 1]) { const [a, , b] = P(s * 2.03, 0, 0); stones(k, L.wall, a, b, ox ? V : .5, ox ? .5 : V, base, h, .2); level(k, L.wall, [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([i, j]) => [a + i * (ox ? V : .5), b + j * (ox ? .5 : V)]), h); } };
      if (main && gate.ruined) { blocks(1.1); for (const s of [-1, 1]) { const [a, , b] = P(s * 2, 0, .1); spill(k, L, a, b, .75, 9, a * 3 + b, 1.05); const [c, , d] = P(s * .9, 0, .5); spill(k, L, c, d, .8, 7, c + d * 3, .05); } return; }
      blocks(F - .12);
      for (const v of [-1.3, 0, 1.3]) { block(BEAM, 0, tall + .04, v, 3.2, .24, .26); for (const s of [-1, 1]) block(BEAM, s * 1.46, 0, v, .2, tall + .1, .24); } for (const v of [-1.3, 1.3]) block(WHITE, 0, tall + .26, v, 3.1, F - tall - .36, .14);
      block(DECK, 0, F - .1, 0, 2 * U, .09, 2 * V);
      room(k, X, Z, ox ? V - .05 : U, ox ? U : V - .05, F, roofs ? F + 1.5 : F + .5, ox ? [1, 0, 1, 0] : [0, 1, 0, 1]);
      if (roofs) { block(DECK, 0, F + 1.46, 0, 2 * U, .04, 2 * V); crown(k, geo, X, Z, (ox ? V : U) + .62, (ox ? U : V) + .62, F + 1.42, 1.5); }
      for (const s of [-1, 1]) block(['lamp', '#ffdf9c'], s * 2.02, 1.25, V + .12, .15, .26, .15);
      if (!main) return;
      leaves(k, block, gate, tall, { isColor: true, r: .34, g: .3, b: .32 }); if (bridge) span(k, P, block, fort, V, F);
    }

    // The main tower: tiers of white walls and tiled roofs, each smaller than the one below, on a base of stone that holds the door.
    function tenshu(k, geo, town, b, index, bendy) {
      const L = skin(town), { x, y, w, h, floors, door } = b, X = x + w / 2, Z = y + h / 2, S = 1.45, side = door[1] === y + h - 1 ? 0 : door[0] === x ? 1 : door[1] === y ? 2 : 3, size = i => [w, h].map(n => (n / 2 - .62) * (1 - .18 * i)), up = i => S + i * 1.72 - .06 * i * i;
      k.warp = bendy ? wonky.warpFor(town, b, index, up(floors)) : null;
      stones(k, L.wall, X, Z, w / 2 - .32, h / 2 - .32, 0, S, .9); k.box(...L.way.slice(0, 2), X, S - .04, Z, w - .66, .05, h - .66);
      for (let i = 0; i < floors; i++) {
        const [hx, hz] = size(i), [nx, nz] = size(i + 1), from = up(i), to = from + 1.4 - .06 * i, last = i === floors - 1;
        tier(k, X, Z, hx, hz, from, to); if (last) { for (let n = 0; n < 4; n++) { const { half, block } = facing(X, Z, hx, hz, n); block(k, LACQUER, 0, from + .3, .2, 2 * half + .44, .05, .05); for (let q = 0, m = Math.round(half * 4); q <= m; q++) block(k, LACQUER, (q / m - .5) * (2 * half + .4), from, .2, .045, .32, .045); } crown(k, geo, X, Z, hx + .68, hz + .68, to - .06, 1.1 + .3 * Math.min(hx, hz), true); continue; }
        skirt(k, X, Z, hx + .6, hz + .6, to - .06, nx - .02, nz - .02, up(i + 1) - to + .12);
        for (const n of i % 2 ? [1, 3] : [0, 2]) { const wide = (n % 2 ? hz : hx) * (i % 2 ? .42 : .5); gable(k, X, Z, hx + .42, hz + .42, n, to + .06, wide, Math.min(1.15, wide * .8), hx + .42 - nx + .1); }
      }
      // Its door, and a banner on either side.
      const { at, block } = facing(X, Z, w / 2 - .32, h / 2 - .32, side), u = [door[0] + .5 - X, door[1] + .5 - Z, X - door[0] - .5, Z - door[1] - .5][side], put = (...p) => block(k, ...p);
      put(LACQUER, u, 0, .12, 1.3, 1.24, .3); put(WOOD, u, 0, .26, 1, 1.05, .06); put(DARK, u, .02, .285, .035, 1, .03); for (const q of [.28, .8]) put(IRON, u, q, .28, 1, .06, .05); put(KAWARA, u, 1.24, .22, 1.6, .08, .62);
      for (const s of [-1, 1]) { const v = u + s * 1.15; k.tube(...LACQUER, at(v, 0, .3), at(v, 2.7, .3), .035, .03); both(k, RED, at(v + s * .05, .9, .3), at(v + s * .42, .9, .3), at(v + s * .42, 2.62, .3), at(v + s * .05, 2.62, .3)); for (const q of [-.02, .02]) both(k, GOLD, at(v + s * .13, 2.1, .3 + q), at(v + s * .34, 2.1, .3 + q), at(v + s * .34, 2.32, .3 + q), at(v + s * .13, 2.32, .3 + q)); }
      k.warp = null;
    }

    // ---- Gun forts ----
    // One wall with many sides, hollow and flat on top: of brick with arches for guns, of concrete with slits and steel doors, or of plates that shine.
    // Each side is cut into bays of about the same width, which are drawn as one while their wall stands. Of a broken one only the plain wall is left.
    // Along a side: s from its first corner, and o how far out of the fort.
    const manner = L => L.glow ? 'plate' : L.port === 'slit' ? 'block' : 'brick';
    const shade = (k, [mat, tint], f) => [mat, new k.Color(tint.isColor ? new k.Color(tint.r, tint.g, tint.b) : tint).multiplyScalar(f)];
    const line = ([ax, ay], [bx, by]) => { const long = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / long, dy = (by - ay) / long; return { ax, ay, dx, dy, long, at: (s, up, o = 0) => [ax + dx * s + dy * o, up, ay + dy * s - dx * o] }; };
    const plans = new WeakMap();
    function bays(fort) {
      const [ring] = fort.rings, { arch } = ring; if (plans.has(ring)) return plans.get(ring);
      const along = (poly, inner) => edges(poly).flatMap(([a, b]) => {
        const S = line(a, b), list = [], fill = (from, to) => { const n = Math.ceil((to - from) / 2.6 - .01); for (let i = 0; i < n; i++) list.push({ S, inner, s0: from + (to - from) * i / n, s1: from + (to - from) * (i + 1) / n, i, last: i === n - 1 }); };
        if (S.dy * arch.dx - S.dx * arch.dy < .99) fill(0, S.long);
        else { const g = (arch.x - a[0]) * S.dx + (arch.y - a[1]) * S.dy; fill(0, g - 2.5); fill(g + 2.5, S.long); for (const [s0, s1] of [[g - 2.5, g - 1.5], [g + 1.5, g + 2.5]]) list.push({ S, inner, s0, s1, jamb: true }); }
        return list;
      });
      const plan = { out: along(ring.poly, false), yard: along(ring.yard, true) }; plans.set(ring, plan); return plan;
    }
    // How high the top of the wall lies at a corner of the grid: the height of the wall there, or of the wall beside it.
    function crest({ fort, openland: { heights: h } }, i, j) {
      if (fortAt(fort, i, j).part === 'wall') return h[j][i];
      let best = fort.rings[0].top, near = 9;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const d = Math.abs(a) + Math.abs(b); if (d && d <= near && fortAt(fort, i + a, j + b).part === 'wall') { const up = h[j + b][i + a]; if (d < near || up < best) best = up; near = d; } }
      return best;
    }
    const tops = (town, x, y) => corners(x, y).map(([i, j]) => crest(town, i, j)), rise = ([a, b, c, d], u, v) => a * (1 - Math.max(u, v)) + c * Math.min(u, v) + (u > v ? d * (u - v) : b * (v - u));
    // A stretch of a side in pieces that are flat on top, with the height at both ends.
    function pieces(town, { S, inner, s0, s1 }) {
      const list = [s0, s1]; for (const [p, d] of [[S.ax, S.dx], [S.ay, S.dy], [S.ax - S.ay, S.dx - S.dy]]) if (Math.abs(d) > 1e-6) { const [a, b] = [p + d * s0, p + d * s1].sort((a, b) => a - b); for (let n = Math.ceil(a); n <= b; n++) list.push((n - p) / d); }
      const cuts = list.sort((a, b) => a - b).filter((s, i, all) => !i || s - all[i - 1] > 1e-3), e = inner ? .01 : -.01;
      return cuts.slice(1).map((q, i) => { const p = cuts[i], [mx, , mz] = S.at((p + q) / 2, 0, e), x = Math.floor(mx), y = Math.floor(mz), up = tops(town, x, y), h = s => { const [a, , b] = S.at(s, 0); return rise(up, a - x, b - y); }; return [p, q, h(p), h(q)]; });
    }
    const slab = (k, mat, { at }, s0, s1, y0, y1, o0, o1) => {
      k.quad(...mat, at(s1, y0, o1), at(s0, y0, o1), at(s0, y1, o1), at(s1, y1, o1)); k.quad(...mat, at(s0, y0, o0), at(s1, y0, o0), at(s1, y1, o0), at(s0, y1, o0));
      k.quad(...mat, at(s1, y1, o1), at(s0, y1, o1), at(s0, y1, o0), at(s1, y1, o0)); k.quad(...mat, at(s1, y0, o0), at(s0, y0, o0), at(s0, y0, o1), at(s1, y0, o1));
      k.quad(...mat, at(s0, y0, o1), at(s0, y0, o0), at(s0, y1, o0), at(s0, y1, o1)); k.quad(...mat, at(s1, y0, o0), at(s1, y0, o1), at(s1, y1, o1), at(s1, y1, o0));
    };
    const plate = (k, mat, { at }, s0, s1, y0, y1, o, inner) => inner ? k.quad(...mat, at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o)) : k.quad(...mat, at(s1, y0, o), at(s0, y0, o), at(s0, y1, o), at(s1, y1, o));

    // The parapet, thick and breast high, with a gap in front of every gun. At a corner its ends are cut to meet.
    function breast(k, L, fort, S, p, q) {
      const T = fort.rings[0].top, style = manner(L), ports = portsAt(fort, S), half = .27, marks = [p, q], lean = style === 'brick' ? 0 : .14, bend = S.bend ??= corner(fort, S); for (const m of ports) for (const e of [m - half, m + half]) if (e > p && e < q) marks.push(e);
      marks.sort((a, b) => a - b); const at = (s, up, o) => S.at(o < 0 ? Math.max(-o * bend[0], Math.min(S.long + o * bend[1], s)) : s, up, o);
      for (let i = 1; i < marks.length; i++) {
        const a = marks[i - 1], b = marks[i], m = (a + b) / 2, gap = ports.some(v => Math.abs(v - m) < half), up = T + (gap ? .16 : .62), low = up - (gap ? 0 : .09), o = gap ? 0 : -lean; if (b - a < .005) continue;
        k.quad(...L.wall, at(b, T, 0), at(a, T, 0), at(a, low, o), at(b, low, o)); k.quad(...L.wall, at(a, T, -.5), at(b, T, -.5), at(b, up, -.5), at(a, up, -.5));
        k.quad(...L.trim, at(b, low, o + .03), at(a, low, o + .03), at(a, up, -.53), at(b, up, -.53));
        for (const [s, n] of [[a, 1], [b, -1]]) { const w = [at(s, T, 0), at(s, T, -.5), at(s, up, -.5), at(s, low, o)]; k.quad(...L.wall, ...(n > 0 ? w : w.reverse())); }
        if (L.glow && !gap) k.quad('glow', L.glow, at(b, T + .3, -.045), at(a, T + .3, -.045), at(a, T + .37, -.06), at(b, T + .37, -.06));
      }
    }
    const portsAt = (fort, S) => S.ports ??= fort.guns.filter(g => g.dx * S.dy - g.dy * S.dx > .99).map(g => { const u = g.x + .5 - S.ax, v = g.y + .5 - S.ay; return { s: u * S.dx + v * S.dy, o: u * S.dy - v * S.dx }; }).filter(({ s, o }) => o < 0 && o > -3 && s > .3 && s < S.long - .3).map(({ s }) => s);
    function corner({ rings: [{ poly }] }, S) { // how far a line inside this one falls short at either end
      const all = edges(poly), i = all.findIndex(([a]) => a[0] === S.ax && a[1] === S.ay), turn = j => { const [a, b] = all[(j + all.length) % all.length], T = line(a, b); return Math.tan(Math.acos(Math.min(1, T.dx * S.dx + T.dy * S.dy)) / 2); };
      return [turn(i - 1), turn(i + 1)];
    }

    // Does all of the wall stand behind a bay?
    const sound = (town, { S, inner, s0, s1 }) => { const far = inner ? [.05, 1.25] : [-.05]; for (let s = s0 + .05, n = Math.ceil((s1 - s0) * 2), i = 0; i <= n; i++) for (const o of far) { const [x, , z] = S.at(s + (s1 - s0 - .1) * i / n, 0, o); if (corners(Math.floor(x), Math.floor(z)).some(p => { const l = fortAt(town.fort, ...p); return l.part === 'wall' && !stands(town, p, l); })) return false; } return true; };
    // From outside: a foot of stone, two rows of guns behind their ports, and a cornice under the parapet.
    function front(k, geo, town, b) {
      const { fort } = town, L = skin(town), { S, s0, s1 } = b, T = fort.rings[0].top, B = fort.floor, style = manner(L), m = (s0 + s1) / 2, w = s1 - s0, bend = S.bend ??= corner(fort, S), M = { at: (s, up, o = 0) => S.at(s < .01 ? s - o * bend[0] : s > S.long - .01 ? s + o * bend[1] : s, up, o) }, { at } = M, out = { brick: 0, block: .3, plate: .42 }[style], skinOf = y => out * Math.max(0, T - y) / (T - B), put = (mat, a, b, y0, y1, o0, o1) => slab(k, mat, M, a, b, y0, y1, o0, o1);
      if (!sound(town, b)) { for (const [p, q, h0, h1] of pieces(town, b)) { const lo = Math.min(B, h0, h1); k.quad(...L.wall, at(q, lo, skinOf(B)), at(p, lo, skinOf(B)), at(p, h0, skinOf(h0)), at(q, h1, skinOf(h1))); if (out && (h0 < T || h1 < T)) both(k, L.wall, at(p, h0, skinOf(h0)), at(q, h1, skinOf(h1)), at(q, h1, 0), at(p, h0, 0)); if (h0 === T && h1 === T) breast(k, L, fort, S, p, q); } return; }
      k.quad(...L.wall, at(s1, B, skinOf(B)), at(s0, B, skinOf(B)), at(s0, T, 0), at(s1, T, 0)); breast(k, L, fort, S, s0, s1); if (out && b.jamb) for (const s of [s0, s1]) both(k, L.wall, at(s, B, skinOf(B)), at(s, B, 0), at(s, T, 0), at(s, T, 0));
      if (style === 'brick') {
        put(L.trim, s0, s1, B, B + .42, -.02, .1); put(L.trim, s0, s1, T - .1, T, -.02, .15); put(L.wall, s0, s1, T - .24, T - .1, -.02, .08);
        if (b.jamb || w < 1.25) return;
        const two = T > 2.8; if (two) put(L.trim, s0, s1, 1.36, 1.46, -.02, .07);
        for (const y of two ? [.42, 1.8] : [.85]) { // a port with an arch of stone over it, and the muzzle
          const n = k.low ? 3 : 6, arc = (i, r) => { const a = Math.PI * (1 - i / n); return [m + Math.cos(a) * (.3 + r), y + .38 + Math.sin(a) * (.2 + r)]; };
          for (const e of [-1, 1]) put(L.trim, m + e * .37 - .07, m + e * .37 + .07, y, y + .38, -.02, .05); put(L.trim, m - .5, m + .5, y - .1, y, -.02, .09);
          for (let i = 0; i < n; i++) { const [a0, h0] = arc(i, 0), [a1, h1] = arc(i + 1, 0), [b0, g0] = arc(i, .14), [b1, g1] = arc(i + 1, .14); k.quad(...L.trim, at(a1, h1, .05), at(a0, h0, .05), at(b0, g0, .05), at(b1, g1, .05)); k.quad(...DARK, at(a1, y, .012), at(a0, y, .012), at(a0, h0, .012), at(a1, h1, .012)); }
          k.tube('paint', '#2f2e31', at(m, y + .2, -.1), at(m, y + .22, .3), .1, .085); k.tube('paint', '#2f2e31', at(m, y + .22, .27), at(m, y + .22, .33), .11, .11); k.tube('paint', '#0c0b0b', at(m, y + .22, .33), at(m, y + .22, .31), .1, .02);
        }
        return;
      }
      const rib = (s, mat, a, d) => { for (const [u, v] of [[s - a, s + a]]) { k.quad(...mat, at(v, B, skinOf(B) + d), at(u, B, skinOf(B) + d), at(u, T - .12, d), at(v, T - .12, d)); k.quad(...mat, at(u, B, skinOf(B) + d), at(u, B, skinOf(B) - .02), at(u, T - .12, -.02), at(u, T - .12, d)); k.quad(...mat, at(v, B, skinOf(B) - .02), at(v, B, skinOf(B) + d), at(v, T - .12, d), at(v, T - .12, -.02)); } };
      if (style === 'block') {
        const seam = shade(k, L.wall, .78); put(L.trim, s0, s1, T - .16, T, -.02, .12); for (const y of k.low ? [] : [0, .62, 1.9]) plate(k, seam, S, s0, s1, y, y + .025, skinOf(y) + .006);
        if (!b.i) rib(s0 + .16, L.wall, .16, .16); if (!b.jamb) rib(s1 - .16, L.wall, .16, .16); if (b.jamb || w < 1.25) return;
        const y = Math.min(1.15, T * .42), d = skinOf(y), a = w / 2 - .46; put(L.trim, m - a - .1, m + a + .1, y + .42, y + .56, -.02, d + .34); put(L.wall, m - a - .1, m + a + .1, y - .24, y, -.02, d + .16); // a slit in a frame that steps back, under a hood
        for (const e of [-1, 1]) put(L.wall, m + e * (a + .03) - .07, m + e * (a + .03) + .07, y, y + .42, -.02, d + .16); plate(k, seam, S, m - a, m + a, y, y + .42, d + .01); put(DARK, m - a + .1, m + a - .1, y + .14, y + .3, -.02, d + .03);
        if (b.i % 2) { k.tube('paint', '#33352e', at(m, y + .22, d - .05), at(m, y + .22, d + .42), .045, .04); k.tube('paint', '#33352e', at(m, y + .22, d + .34), at(m, y + .22, d + .46), .06, .06); } else if (!k.low) for (const e of [-.3, .3]) k.tube('metal', '#7d8078', at(m + e, T - .5, .02), at(m + e, T - .5, .16), .07, .07);
        return;
      }
      const dark = shade(k, L.wall, .62); put(L.trim, s0, s1, T - .14, T, -.02, .14); plate(k, dark, S, s0, s1, .1, .2, skinOf(.15) + .012); plate(k, ['glow', L.glow], S, s0, s1, T - .3, T - .23, skinOf(T - .26) + .03);
      rib(s1 - .07, L.trim, .07, .1); if (!b.i) rib(s0 + .07, L.trim, .07, .1); if (b.jamb || w < 1.25) return;
      // A raised plate with cut corners, and a slit that shines in it.
      const y0 = .42, y1 = T - .55, a = w / 2 - .26, c = .22, lift = (s, y) => at(s, y, skinOf(y) + .07), shape = [[-a + c, y0], [-a, y0 + c], [-a, y1 - c], [-a + c, y1], [a - c, y1], [a, y1 - c], [a, y0 + c], [a - c, y0]].map(([u, y]) => lift(m + u, y));
      for (let i = 2; i < 8; i++) k.tri(...L.wall, shape[0], shape[i - 1], shape[i]); shape.forEach((p, i) => { const q = shape[(i + 1) % 8]; both(k, L.trim, p, q, ...[q, p].map(r => [r[0] - S.dy * .08, r[1], r[2] + S.dx * .08])); });
      const y = (y0 + y1) / 2; slab(k, dark, { at: (s, y, o) => at(s, y, skinOf(y) + o) }, m - a + .25, m + a - .25, y - .14, y + .14, .05, .12); plate(k, ['glow', L.glow], { at: (s, y, o) => at(s, y, skinOf(y) + o) }, m - a + .33, m + a - .33, y - .045, y + .045, .13);
    }

    // From the yard: the rooms in the wall. Arches with a gun in every other one, steel doors, or doors of light. Under the stairs it is only a wall.
    function back(k, geo, town, b) {
      const { fort } = town, L = skin(town), { S, s0, s1 } = b, T = fort.rings[0].top, style = manner(L), m = (s0 + s1) / 2, w = s1 - s0, { at } = S, put = (mat, a, b, y0, y1, o0, o1) => slab(k, mat, S, a, b, y0, y1, o0, o1), steps = fort.rings[0].stairs.some(r => [s0, (s0 + m) / 2, m, (s1 + m) / 2, s1].some(s => { const [x, , z] = at(s, 0, -.7); return x > r.x - .2 && z > r.y - .2 && x < r.x + r.w + .2 && z < r.y + r.h + .2; }));
      if (!sound(town, b)) { for (const [p, q, h0, h1] of pieces(town, b)) k.quad(...L.wall, at(p, -.1, 0), at(q, -.1, 0), at(q, h1, 0), at(p, h0, 0)); return; }
      if (steps || b.jamb || w < 1.25) { plate(k, L.wall, S, s0, s1, 0, T, 0, true); if (!steps) put(L.trim, s0, s1, T - .1, T + .05, -.07, .12); return; }
      put(L.trim, s0, s1, T - .1, T + .05, -.07, .12);
      // An opening in the wall, with the room behind it. arc: its outline from left to right.
      const room = (y0, y1, arc, deep) => {
        const n = arc.length - 1, inside = shade(k, L.wall, .5), rear = shade(k, L.wall, .34);
        plate(k, L.wall, S, s0, arc[0][0], y0, y1, 0, true); plate(k, L.wall, S, arc[n][0], s1, y0, y1, 0, true);
        for (let i = 0; i < n; i++) { const [p, g] = arc[i], [q, h] = arc[i + 1]; if (q - p > 1e-4) { k.quad(...L.wall, at(p, g), at(q, h), at(q, y1), at(p, y1)); k.quad(...rear, at(p, y0, deep), at(q, y0, deep), at(q, h, deep), at(p, g, deep)); } both(k, inside, at(p, g), at(q, h), at(q, h, deep), at(p, g, deep)); }
        k.quad(...shade(k, L.way, .6), at(arc[0][0], y0 + .01, deep), at(arc[0][0], y0 + .01, 0), at(arc[n][0], y0 + .01, 0), at(arc[n][0], y0 + .01, deep)); k.quad(...shade(k, L.way, .6), at(arc[n][0], y0 + .01, deep), at(arc[n][0], y0 + .01, 0), at(arc[0][0], y0 + .01, 0), at(arc[0][0], y0 + .01, deep));
      };
      if (style === 'brick') {
        const two = T > 2.8, a = w / 2 - .3, tall = two ? T / 2 : T;
        for (let f = 0; f < (two ? 2 : 1); f++) {
          const y = f * tall, spring = y + (two ? .58 : .95), R = Math.min(a * .9, tall - .32 - (spring - y)), n = k.low ? 4 : 8, arc = [[m - a, y], ...Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - i / n); return [m + Math.cos(t) * a, spring + Math.sin(t) * R]; }), [m + a, y]];
          room(y, y + tall, arc, 1.2);
          const ring = (i, r) => { const t = Math.PI * (1 - i / n); return [m + Math.cos(t) * (a + r), spring + Math.sin(t) * (R + r)]; };
          for (let i = 0; i < n; i++) { const [p, g] = ring(i, 0), [q, h] = ring(i + 1, 0), [c, e] = ring(i, .13), [d, j] = ring(i + 1, .13); k.quad(...L.trim, at(p, g, -.03), at(q, h, -.03), at(d, j, -.03), at(c, e, -.03)); }
          put(L.trim, m - .08, m + .08, spring + R - .03, spring + R + .2, -.07, 0); for (const e of [-1, 1]) put(L.trim, m + e * (a + .07) - .1, m + e * (a + .07) + .1, spring - .1, spring, -.06, .04);
          plate(k, ['paint', '#c9d6dc'], S, m - .11, m + .11, y + .36, y + .62, 1.19, true); // daylight in the port
          if (f) { for (const up of [.22, .42]) k.tube(...IRON, at(m - a, y + up, -.01), at(m + a, y + up, -.01), .02, .02); put(L.trim, s0, s1, y - .05, y + .05, -.06, .02); }
          if ((b.i + f) % 2 === 0) { const iron = ['paint', '#2f2e31']; k.tube(...iron, at(m, y + .36, .12), at(m, y + .4, 1.1), .13, .09); k.tube(...iron, at(m, y + .36, .06), at(m, y + .36, .13), .05, .13); for (const e of [-.16, .16]) k.tube('planks', '#9a5f42', at(m + e, y + .16, .1), at(m + e, y + .24, .95), .08, .08); }
          else if (!k.low) for (const [u, o, h] of [[-.35, .5, 0], [-.02, .7, 0], [-.18, .6, .34]]) k.shape('planks', '#a5744c', geo.barrel, ...at(m + u * a * 1.3, y + h + .17, o), .3, .34, .3);
        }
        put(L.wall, s1 - .14, s1, 0, T - .1, -.07, 0); put(L.wall, s0, s0 + .14, 0, T - .1, -.07, 0); return;
      }
      const a = w / 2 - .34, H = 1.34, kind = b.last ? 1 : b.i % 3;
      if (style === 'block') {
        room(0, T, [[m - a, 0], [m - a, H], [m + a, H], [m + a, 0]], kind === 2 ? 1.2 : .32); put(L.trim, m - a - .14, m + a + .14, H, H + .13, -.4, .02); // a hood over every door
        if (kind === 0) { const steel = ['metal', '#7f8877']; for (let i = 0; i < 7; i++) plate(k, shade(k, steel, i % 2 ? 1.1 : .9), S, m - a, m + a, i * H / 7, (i + 1) * H / 7, .2 - .02 * (i % 2), true); for (let i = 0; i < 6; i++) plate(k, ['paint', i % 2 ? '#1f1f1c' : '#d9b23c'], S, m - a + i * a / 3, m - a + (i + 1) * a / 3, .02, .14, .17, true); }
        else if (kind === 1) { plate(k, L.wall, S, m - a, m + a, 0, H, .1, true); put(['metal', '#6c7468'], m - .32, m + .32, 0, 1.12, .02, .1); put(IRON, m + .16, m + .22, .5, .62, -.02, .03); plate(k, ['paint', '#b8433a'], S, m - .1, m + .1, .78, .9, .012, true); }
        else for (const [u, h, s] of [[-.45, 0, .5], [.12, 0, .44], [-.3, .5, .36]]) put(['planks', '#7d7a50'], m + u * a, m + u * a + s, h, h + s * .9, .5, .5 + s);
        if (T > 2.2) { put(L.trim, m - a, m + a, T - .78, T - .72, -.06, 0); for (const e of [-1, 0, 1]) { plate(k, ['glass', '#9fb4b8'], S, m + e * a * .66 - a * .26, m + e * a * .66 + a * .26, T - .72, T - .36, -.012, true); } }
        plate(k, ['lamp', '#ffe6ac'], S, m - .12, m + .12, H - .03, H + .05, -.41, true); k.tube('metal', '#6a6d66', at(s0, H + .3, -.05), at(s1, H + .3, -.05), .035, .035);
        for (const s of b.i ? [s1] : [s0, s1]) k.tube('metal', '#8b9188', at(s, T, .06), at(s, T + .52, .06), .025, .025); for (const y of [.27, .52]) k.tube('metal', '#8b9188', at(s0, T + y, .06), at(s1, T + y, .06), .02, .02); // a rail along the edge
        return;
      }
      const dark = shade(k, L.wall, .6); room(0, T, [[m - a, 0], [m - a, H - .25], [m - a + .25, H], [m + a - .25, H], [m + a, H - .25], [m + a, 0]], kind === 2 ? 1.2 : .3);
      for (const [p, g, q, h] of [[-a, 0, -a, H - .25], [-a, H - .25, -a + .25, H], [-a + .25, H, a - .25, H], [a - .25, H, a, H - .25], [a, H - .25, a, 0]]) k.tube('glow', L.glow, at(m + p, g, -.015), at(m + q, h, -.015), .025, .025);
      if (kind < 2) { for (const e of [-1, 1]) put(L.trim, m + (e < 0 ? -a : .02), m + (e < 0 ? -.02 : a), 0, H - .02, .14, .22); plate(k, ['glow', L.glow], S, m - a + .2, m + a - .2, .62, .68, .13, true); } else { k.shape(...L.trim, geo.barrel, ...at(m, .3, .7), .62, .6, .62); k.shape('glow', L.glow, geo.barrel, ...at(m, .66, .7), .44, .12, .44); k.shape(...L.trim, geo.dome, ...at(m, .72, .7), .5, .4, .5); }
      put(dark, m - a, m + a, T - .8, T - .42, -.03, 0); for (let i = 0; i < 4; i++) plate(k, ['glow', i === b.i % 4 ? '#ffd27a' : L.glow], S, m - a + .1 + i * a * .48, m - a + .1 + i * a * .48 + a * .3, T - .66, T - .56, -.035, true);
      put(L.trim, s1 - .08, s1, 0, T - .1, -.09, 0); put(L.trim, s0, s0 + .08, 0, T - .1, -.09, 0); k.tube('glow', L.glow, at(s0, T + .09, -.02), at(s1, T + .09, -.02), .025, .025);
    }

    const split = (poly, [ax, ay], [bx, by]) => { const f = ([px, py]) => (by - ay) * (px - ax) - (bx - ax) * (py - ay), part = n => poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], e = f(p) * n, g = f(q) * n, t = e / (e - g); return [...e >= 0 ? [p] : [], ...e >= 0 !== g >= 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : []]; }); return [part(1), part(-1)]; };
    function shares(ring, x, y, halves) { // what the wall takes of a square: pieces without a dent
      let rest = clip(ring.poly, x, y), parts = [];
      if (size(clip(ring.yard, x, y)) < 1e-4) parts = [rest]; else for (const [a, b] of edges(ring.yard)) { const [out, held] = split(rest, a, b); if (size(out) > 1e-5) parts.push(out); rest = held; if (size(rest) < 1e-5) break; }
      return halves ? parts.flatMap(p => split(p, [x, y], [x + 1, y + 1])) : parts;
    }
    const size = p => Math.abs(p.reduce((s, [a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return s + a * d - b * c; }, 0)) / 2;
    // The top of the wall on a square that one cannot walk on, cut along the lines of the wall. A broken edge falls away to the heap.
    function roofing(k, town, x, y, here) {
      const { fort } = town, [ring] = fort.rings, L = skin(town), up = tops(town, x, y), whole = up.every(v => v === ring.top); if (!up.includes(ring.top)) return;
      const parts = shares(ring, x, y, !whole);
      const at = ([a, b]) => [a, rise(up, a - x, b - y), b], mat = whole ? L.way : L.wall;
      for (const p of parts) if (size(p) > 1e-5) for (let i = 2; i < p.length; i++) { const [a, b, c] = [p[0], p[i - 1], p[i]], turn = (b[1] - a[1]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[1] - a[1]); k.tri(mat[0], mat[1], at(a), at(turn ? b : c), at(turn ? c : b)); }
      // Beside the way in, and where it is broken, one looks at the inside of the wall.
      const c = corners(x, y); for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, nx = x + [-1, 0, 1, 0][i], ny = y + [0, 1, 0, -1][i]; if (id(nx, ny) in fort.walls) continue;
        const on = parts.flat().filter(p => Math.abs(i % 2 ? p[1] - c[i][1] : p[0] - c[i][0]) < 1e-6).map(p => i % 2 ? p[0] : p[1]); if (on.length < 2) continue;
        const [lo, hi] = [Math.min(...on), Math.max(...on)], spot = v => i % 2 ? [v, c[i][1]] : [c[i][0], v], under = v => { const t = (v - c[i][1 - i % 2]) / (c[j][1 - i % 2] - c[i][1 - i % 2]); return here[i] + (here[j] - here[i]) * t; };
        if (hi - lo > .01 && Math.max(at(spot(lo))[1] - under(lo), at(spot(hi))[1] - under(hi)) > .05) both(k, L.wall, at(spot(lo)), at(spot(hi)), [spot(hi)[0], Math.min(under(hi), 0), spot(hi)[1]], [spot(lo)[0], Math.min(under(lo), 0), spot(lo)[1]]);
      }
    }

    // A lookout on a corner of the wall: a sentry box of stone, a watchtower with glass all round, or a mast that turns.
    function lookout(k, geo, town, { x, y, dx, dy }) {
      const L = skin(town), T = town.fort.rings[0].top, X = x + .5, Z = y + .5, style = manner(L), cap = (mat, up, w, h, g = geo.barrel) => k.shape(...mat, g, X, up + h / 2, Z, w, h, w);
      if (style === 'brick') {
        cap(L.trim, T, 1.02, .12); cap(L.wall, T + .1, .88, 1.3); cap(L.trim, T + 1.36, 1.04, .12); k.shape(...L.roof, geo.cone, X, T + 1.8, Z, 1.14, .68, 1.14); k.shape(...L.trim, geo.leaves, X, T + 2.18, Z, .16, .16, .16);
        for (let i = 0; i < 8; i++) { const a = Math.atan2(dy, dx) + i * Math.PI / 4, back = i === 4, c = Math.cos(a), s = Math.sin(a), q = (u, up, r) => [X + c * r - s * u, up, Z + s * r + c * u], w = back ? .2 : .055; if (i % 2 && k.low) continue; k.quad(...DARK, q(w, T + (back ? .12 : .6), .442), q(-w, T + (back ? .12 : .6), .442), q(-w, T + 1.05, .442), q(w, T + 1.05, .442)); }
      } else if (style === 'block') {
        const steel = ['metal', '#6a7264'], F = T + 1.35; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.tube(...steel, [X + a * .42, T, Z + b * .42], [X + a * .36, F, Z + b * .36], .045, .045); k.tube(...steel, [X + a * .42, T + .1, Z + b * .42], [X - b * .37, F - .1, Z + a * .37], .022, .022); }
        k.box(...L.trim, X, F, Z, 1.3, .1, 1.3); k.box('metal', '#737c6b', X, F + .1, Z, 1.06, .42, 1.06); k.box('glass', '#a9bfc4', X, F + .52, Z, 1, .38, 1); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(...steel, X + a * .5, F + .5, Z + b * .5, .07, .42, .07); k.box('metal', '#5a6154', X, F + .9, Z, 1.42, .09, 1.42);
        k.tube(...steel, [X, F + .95, Z], [X, F + 1.15, Z], .05, .05); k.tube('metal', '#4b5046', [X - dx * .14, F + 1.22, Z - dy * .14], [X + dx * .16, F + 1.2, Z + dy * .16], .12, .17); k.tube('lamp', '#fff0c0', [X + dx * .16, F + 1.2, Z + dy * .16], [X + dx * .18, F + 1.2, Z + dy * .18], .15, .15);
        if (!k.low) { for (const e of [-.16, .16]) k.tube(...steel, [X - dx * .6 - dy * e, T, Z - dy * .6 + dx * e], [X - dx * .56 - dy * e, F + .4, Z - dy * .56 + dx * e], .02, .02); for (let h = .2; h < 1.6; h += .22) k.tube(...steel, [X - dx * .59 - dy * .16, T + h, Z - dy * .59 + dx * .16], [X - dx * .59 + dy * .16, T + h, Z - dy * .59 - dx * .16], .016, .016); k.tube(...steel, [X + .55, F + .95, Z + .55], [X + .55, F + 1.9, Z + .55], .02, .01); }
      } else {
        cap(L.trim, T, .96, .16); k.shape(...L.wall, geo.cone, X, T + 1.05, Z, .78, 1.9, .78); cap(L.wall, T + .9, .46, .95); cap(['glow', L.glow], T + 1.45, .52, .08); cap(L.trim, T + 1.8, 1.16, .1); cap(['glow', L.glow], T + 1.9, 1, .07); k.shape(...L.wall, geo.dome, X, T + 1.97, Z, .98, .8, .98); k.tube(...L.trim, [X, T + 2.3, Z], [X, T + 3.1, Z], .03, .01); k.shape('glow', L.glow, geo.leaves, X, T + 3.1, Z, .1, .1, .1);
      }
    }

    // The way in: an arch in a front of dressed stone, a gate of steel under a hood, or a field of light between two pylons. The walk goes over it.
    function portal(k, geo, town, r) {
      const { fort } = town, { gate, bridge } = fort, L = skin(town), style = manner(L), { x: gx, y: gz, dx: ox, dy: oz } = r.arch, T = r.top, B = fort.floor, V = 1.56, long = ox ? bridge.w : bridge.h;
      const P = (u, up, v) => [gx - oz * u + ox * v, up, gz + ox * u + oz * v], block = (mat, u, up, v, w, h, d) => { const [X, , Z] = P(u, 0, v); k.box(...mat, X, up, Z, ox ? d : w, h, ox ? w : d); };
      if (gate.ruined) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) block(i % 2 ? L.trim : L.wall, s * 1.62, [0, .5, .9, 1.2, 1.4][i], 1.2 - i * .55, .3 - .04 * i, .5 + .1 * (i % 3), .6); for (let i = 0; i < 17; i++) { const a = i * 2.4, d = .3 + i * .13; block([L.wall, L.trim, L.wall, style === 'brick' ? WOOD : IRON][i % 4], 1.25 * Math.sin(a) * Math.min(1, d), 0, Math.cos(a) * d, .28 + .1 * (i % 3), .14 + .08 * (i % 4), .36); } return; }
      const tall = style === 'brick' ? T - .62 : Math.min(2.15, T - .5), spring = style === 'brick' ? tall - 1.18 : tall;
      for (const s of [-1, 1]) block(L.wall, s * 2, B, 0, 1, T - B - .02, 2 * V); block(L.way.slice(0, 2), 0, T - .03, 0, 5, .035, 2 * V - .1); block(L.trim, 0, T - .12, -V, 5, .17, .16);
      for (const v of [V, -V]) for (const s of [-1, 1]) block(L.trim, s * 1.72, v > 0 ? B : 0, v, .44, (v > 0 ? -B : 0) + (style === 'brick' ? spring : tall), .14);
      if (style === 'brick') {
        const n = k.low ? 6 : 12, arc = (i, d = 0) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * (1.5 + d), spring + Math.sin(a) * (1.18 + d)]; };
        for (let i = 0; i < n; i++) { const [u0, h0] = arc(i), [u1, h1] = arc(i + 1), [a0, g0] = arc(i, .22), [a1, g1] = arc(i + 1, .22); for (const v of [V, -V]) { both(k, L.wall, P(u0, h0, v), P(u1, h1, v), P(u1, T - .03, v), P(u0, T - .03, v)); both(k, L.trim, P(u0, h0, v * 1.03), P(u1, h1, v * 1.03), P(a1, g1, v * 1.03), P(a0, g0, v * 1.03)); } both(k, shade(k, L.wall, .7), P(u0, h0, -V), P(u1, h1, -V), P(u1, h1, V), P(u0, h0, V)); }
        for (const v of [V + .08, -V - .08]) block(L.trim, 0, spring + 1.12, v, .3, .42, .14);
        for (const s of [-1, 1]) { block(L.trim, s * 2.28, B, V + .06, .4, T - B + .05, .2); block(L.trim, s * 2.28, B, V + .09, .5, .5, .26); block(['lamp', '#ffdf9c'], s * 1.98, 1.25, V + .1, .14, .26, .14); }
        // A breast wall over it, with a gable that bears the year and the arms.
        block(L.wall, 0, T, V - .28, 5, .56, .5); block(L.trim, 0, T + .56, V - .28, 5.06, .08, .58); block(L.trim, 0, T - .12, V + .06, 5, .14, .3);
        const e = T + .64, h = .72; for (const v of [V - .5, V - .02]) both(k, L.wall, P(-1.7, e, v), P(1.7, e, v), P(0, e + h, v), P(0, e + h, v)); for (const s of [-1, 1]) both(k, L.trim, P(s * 1.82, e - .02, V + .05), P(0, e + h + .05, V + .05), P(0, e + h + .05, V - .58), P(s * 1.82, e - .02, V - .58)); k.shape(...L.trim, geo.leaves, ...P(0, e + h + .14, V - .26), .24, .24, .24);
        block(GOLD, 0, e + .1, V, .36, .36, .03); block(RED, 0, e + .14, V + .02, .28, .28, .03); leaves(k, block, gate, tall - .1); span(k, P, block, fort, V + .1, T);
        return;
      }
      const glow = ['glow', L.glow], steel = style === 'block' ? ['metal', '#6c7468'] : L.trim; block(L.wall, 0, tall, 0, 3, T - tall - .02, 2 * V); block(L.trim, 0, tall, V + .2, 4.4, .16, .6); block(L.wall, 0, T, V - .28, 5, .5, .5); block(L.trim, 0, T + .5, V - .28, 5.06, .1, .58);
      // The bridge: a deck of steel that comes up on two rams.
      if (!gate.open) { block(steel, 0, .03, V + .24, 2.9, Math.min(long, tall - .05), .12); for (let y = .3; y < Math.min(long, tall) - .1; y += .42) block(IRON, 0, y, V + .32, 2.9, .07, .05); } for (const s of [-1, 1]) { const a = P(s * 1.6, 1.05, V + .12), c = gate.open ? P(s * 1.42, .06, V + long * .55) : P(s * 1.42, Math.min(long, tall) - .3, V + .3); k.tube('metal', '#8f958d', a, c, .035, .035); k.tube(...steel, a, a.map((v, i) => v + (c[i] - v) * .5), .06, .06); }
      if (style === 'block') {
        for (const s of [-1, 1]) { // two leaves that slide into the wall
          const u = gate.open ? s * 1.56 : s * .74; block(['metal', '#7f8877'], u, 0, -.1, gate.open ? .2 : 1.46, tall, .16); if (!gate.open) { for (const y of [.35, 1, 1.6]) block(IRON, u, y, -.1, 1.4, .08, .22); for (let i = 0; i < 5; i++) block(['paint', i % 2 ? '#1f1f1c' : '#d9b23c'], s * (.15 + i * .29), .04, -.1, .29, .2, .19); }
          for (let i = 0; i < 6; i++) block(['paint', i % 2 ? '#1f1f1c' : '#d9b23c'], s * 1.72, i * .24, V + .08, .2, .24, .06); block(['lamp', '#ffe6ac'], s * 1.1, tall - .06, V + .3, .3, .06, .14); k.shape('lamp', '#ff6a4a', geo.leaves, ...P(s * 2.2, T + .68, V - .28), .16, .16, .16);
        }
        block(['paint', '#4b5a45'], 0, tall + .22, V + .03, 2.4, .36, .05); block(['paint', '#e9e4cf'], 0, tall + .37, V + .06, 1.9, .05, .02); return;
      }
      for (const s of [-1, 1]) { block(L.trim, s * 1.78, B, V + .2, .5, T - B + .9, .5); block(glow, s * 1.78, .2, V + .46, .1, T + .4, .03); k.shape(...L.trim, geo.dome, ...P(s * 1.78, T + .9, V + .2), .5, .4, .5); k.shape(...glow, geo.leaves, ...P(s * 1.78, T + 1.2, V + .2), .18, .18, .18); block(glow, s * 1.49, 0, 0, .05, tall, .12); }
      block(glow, 0, tall - .05, 0, 2.9, .05, .12); if (!gate.open) { const faint = ['glow', '#2f9fc0']; for (let i = 0; i < 9; i++) block(i % 3 ? faint : glow, 0, .1 + i * (tall - .2) / 9, 0, 2.94, .035, .03); for (let i = 0; i < 11; i++) block(faint, -1.4 + i * .28, .02, 0, .025, tall - .05, .03); }
    }

    function draw(k, geo, town, roofs) {
      if (town.fort.kind === 'gunfort') {
        const [ring] = town.fort.rings, { out, yard } = bays(town.fort), L = skin(town), T = ring.top; for (const [list, show] of [[out, front], [yard, back]]) for (const b of list) { const [x, , z] = b.S.at((b.s0 + b.s1) / 2, 0); if (k.part(Math.floor(x), Math.floor(z))) show(k, geo, town, b); }
        if (k.part(Math.floor(ring.arch.x), Math.floor(ring.arch.y))) portal(k, geo, town, ring);
        if (manner(L) === 'brick') for (const [x, y] of ring.poly) if (k.part(Math.floor(x), Math.floor(y)) && corners(Math.floor(x), Math.floor(y)).every(([i, j]) => crest(town, i, j) === T)) k.tube(...L.trim, [x, town.fort.floor, y], [x, T + .6, y], .17, .13); // dressed stone down the corners
        return;
      }
      const part = (x, y) => k.part(Math.floor(x), Math.floor(y)), [post, door] = { castle: [tower, gatehouse], stockade: [blockhouse, gateway], shiro: [turret, gatehall] }[town.fort.kind];
      for (const r of town.fort.rings) { for (const t of r.towers) if (part(t.x, t.y)) post(k, geo, town, r, t, roofs); if (part(r.arch.x, r.arch.y)) door(k, geo, town, r, roofs); }
    }

    // On the flat map: the walls as bands with a light walk, and the towers as rounds.
    function plan(g, town) { // a gun fort: one band with many sides
      const { fort, tiles, openland: { heights: h } } = town, [ring] = fort.rings, L = skin(town), fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, all = [...edges(ring.poly).map(e => [...e, .34, '#2c2220']), ...edges(ring.yard).map(e => [...e, .14, '#4d463e'])];
      tiles.forEach((row, y) => row.forEach((t, x) => {
        const at = corners(x, y), lies = at.map(p => fortAt(fort, ...p)), up = at.map((p, i) => stands(town, p, lies[i])), wall = id(x, y) in fort.walls, mid = fortAt(fort, x + .5, y + .5);
        if (inside(fort.road, x, y)) return fill(inside(fort.bridge, x, y) ? t === T.ROAD ? '#a07c58' : fort.wet ? '#3f7fa8' : L.ditch[2] : t === T.DOOR ? '#e2b060' : COBBLE[2], x, y, 1, 1);
        if (wall) fill(lies.some(l => l.layer === 'ditch') ? fort.wet ? '#3f7fa8' : L.ditch[2] : L.yard[2], x, y, 1, 1);
        if (mid.part === 'stair' && up.every(Boolean)) { fill(L.steps, x, y, 1, 1); const s = ring.stairs.find(s => inside(s, x + .5, y + .5)); for (const i of [.1, .4, .7]) s?.dx ? fill('rgba(40,30,20,.45)', x + i, y, .08, 1) : fill('rgba(40,30,20,.45)', x, y + i, 1, .08); return; }
        if (!wall) { if (up.every(Boolean) && mid.part) fill(L.map, x, y, 1, 1); return; }
        const top = tops(town, x, y), whole = top.every(v => v === ring.top); if (!top.includes(ring.top)) return;
        g.fillStyle = whole ? L.map : '#8d8271'; for (const p of shares(ring, x, y)) if (p.length > 2) { g.beginPath(); p.forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.fill(); }
      }));
      g.lineCap = 'round'; for (const [a, b, w, c] of all) { const S = line(a, b), near = (ring.arch.x - S.ax) * S.dx + (ring.arch.y - S.ay) * S.dy, front = S.dy * ring.arch.dx - S.dx * ring.arch.dy > .99; g.lineWidth = w; g.strokeStyle = c; for (const [lo, hi] of front ? [[0, near - 1.5], [near + 1.5, S.long]] : [[0, S.long]]) for (const [p, q, h0, h1] of pieces(town, { S, inner: w < .2, s0: lo, s1: hi })) if (h0 === ring.top && h1 === ring.top) { const [e, , f] = S.at(p, 0), [i, , j] = S.at(q, 0); g.beginPath(); g.moveTo(e, f); g.lineTo(i, j); g.stroke(); } }
      for (const { x, y } of fort.posts) if (tiles[y][x] === T.COVER) { disc('#2c2220', x + .5, y + .5, .5); disc(L.glow || (manner(L) === 'block' ? '#8b9188' : '#5f6e84'), x + .5, y + .5, .34); }
      if (fort.flag) { disc('#efe6d2', fort.flag[0] + .5, fort.flag[1] + .5, .42); disc('#b03a30', fort.flag[0] + .5, fort.flag[1] + .5, .28); }
      if (!fort.gate.ruined) fill(fort.gate.open ? '#e2b060' : '#3a2a20', fort.gate.x, fort.gate.y, fort.gate.w, fort.gate.h);
    }
    function map(g, town) {
      if (town.fort.kind === 'gunfort') return plan(g, town);
      const wood = town.fort.kind === 'stockade', white = town.fort.kind === 'shiro', { fort, tiles, openland: { heights: h } } = town, L = skin(town), fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      tiles.forEach((row, y) => row.forEach((t, x) => {
        const at = corners(x, y), lies = at.map(p => fortAt(fort, ...p)), up = at.map((p, i) => stands(town, p, lies[i])), mid = fortAt(fort, x + .5, y + .5), wall = id(x, y) in fort.walls, w = mid.part === 'stair' ? null : band(fort, x + .5, y + .5);
        if (inside(fort.road, x, y)) return fill(fort.bridge && inside(fort.bridge, x, y) ? t === T.ROAD ? '#a07c58' : fort.wet ? '#3f7fa8' : L.ditch[2] : t === T.DOOR ? '#e2b060' : wood ? TRACK[2] : COBBLE[2], x, y, 1, 1);
        if (wall && (fort.floor || !lies.some(l => l.layer === 'ditch'))) fill(lies.some(l => l.layer === 'ditch') ? fort.wet ? '#3f7fa8' : L.ditch[2] : L.yard[2], x, y, 1, 1);
        if (mid.part === 'stair' && up.every(Boolean)) { fill(L.steps, x, y, 1, 1); const s = fort.rings.flatMap(r => r.stairs).find(s => inside({ x: s.x - .5, y: s.y - .5, w: s.w, h: s.h }, x, y) || inside(s, x, y)); for (const i of [.1, .4, .7]) s?.dx ? fill('rgba(40,30,20,.45)', x + i, y, .08, 1) : fill('rgba(40,30,20,.45)', x, y + i, 1, .08); return; }
        if (!w || !up.some(Boolean)) return;
        const [a, , b] = w.at(w.s + .5, 0, w.o * (w.o ? .75 : 1)), long = .5, wide = w.o ? .25 : .5, [hx, hy] = w.axis ? [long, wide] : [wide, long];
        fill(up.every(Boolean) || w.o ? w.o ? w.o > 0 ? wood ? '#5a4230' : white ? '#f4f0e6' : '#4d463e' : wood ? '#8d7350' : '#7d7466' : L.map : '#8d8271', a - hx, b - hy, 2 * hx, 2 * hy);
      }));
      for (const r of fort.rings) for (const t of r.towers) {
        if (t.fallen) { for (let i = 0; i < 22; i++) { const a = i * 2.4, d = t.r * Math.sqrt(i / 22); fill(i % 2 ? '#8d8271' : '#6b6255', t.x + d * Math.cos(a) - .2, t.y + d * Math.sin(a) - .15, .42, .32); } continue; }
        if (t.box) { const q = t.r + .28, c = [[-q, -q], [q, -q], [q, q], [-q, q]]; fill(white ? '#f4f0e6' : '#5a4230', t.x - q, t.y - q, 2 * q, 2 * q); c.forEach(([a, b], i) => { const [e, f] = c[(i + 1) % 4]; g.fillStyle = (white ? ['#7c8596', '#5d6573', '#4f5663', '#6b7382'] : ['#a58a66', '#8f7552', '#7d6446', '#96805c'])[i]; g.beginPath(); g.moveTo(t.x + a * .86, t.y + b * .86); g.lineTo(t.x + e * .86, t.y + f * .86); g.lineTo(t.x, t.y); g.fill(); }); continue; }
        disc('#4d463e', t.x, t.y, t.r); disc(t.gate ? '#5f6e84' : L.map, t.x, t.y, t.r - .32); if (t.gate) disc('#8795aa', t.x - t.r * .18, t.y - t.r * .18, t.r * .36);
      }
      for (const r of fort.rings) { const { x, y, dx } = r.arch; if (r !== fort.rings[0]) fill('rgba(60,50,40,.55)', x - (dx ? 1 : 1.5), y - (dx ? 1.5 : 1), dx ? 2 : 3, dx ? 3 : 2); }
      const k = town.buildings.find(b => b.name === 'Keep' && !b.gone && !b.ruined); if (k && white) for (const [i, c] of ['#5d6573', '#f4f0e6', '#6b7382', '#f4f0e6', '#4f5663'].entries()) { const e = i * Math.min(k.w, k.h) * .1; fill(c, k.x + e, k.y + e, k.w - 2 * e, k.h - 2 * e); } else if (k) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) fill('#4d463e', k.x + i * (k.w - 1.3), k.y + j * (k.h - 1.3), 1.3, 1.3);
      if (fort.well) { disc('#8a8274', fort.well[0] + .5, fort.well[1] + .5, .48); disc('#1f3c4a', fort.well[0] + .5, fort.well[1] + .5, .3); }
      if (fort.flag) { disc('#efe6d2', fort.flag[0] + .5, fort.flag[1] + .5, .42); disc('#b03a30', fort.flag[0] + .5, fort.flag[1] + .5, .28); }
      if (!fort.gate.ruined) fill(fort.gate.open ? '#e2b060' : '#3a2a20', fort.gate.x, fort.gate.y, fort.gate.w, fort.gate.h);
    }
    return { square, draw, keep, ballista, well, map, colors, heap, lookout };
  })();

  // ---- The flat map, over the ground that openland.js paints ----
  function map(g, town, S) {
    const { fort, tiles } = town, L = skin(town), path = p => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); };
    const colors = { [T.WALL]: '#5a4a40', [T.DOOR]: '#e2b060', [T.BRIDGE]: '#a07c58' };
    g.save(); g.scale(S, S);
    tiles.forEach((row, y) => row.forEach((t, x) => {
      const { out } = fortAt(fort, x + .5, y + .5), laid = ground(town, x, y), slope = !fort.wet && out > fort.flat && out < fort.ditch;
      if (laid) { g.fillStyle = atGate(town, x, y) ? laid[2] : colors[t] || laid[2]; g.fillRect(x, y, 1, 1); if (slope && laid === L.ditch || laid[3] && !colors[t]) { g.fillStyle = 'rgba(40,30,16,.22)'; g.fillRect(x, y, 1, 1); } }
      if (!(id(x, y) in fort.walls) || !fort.solid) return;
      if (!fort.wet) { g.fillStyle = out > 0 ? L.ditch[2] : '#8fae62'; g.fillRect(x, y, 1, 1); }
      if (fort.wet && out < fort.flat + .5) { g.fillStyle = '#3f7fa8'; g.fillRect(x, y, 1, 1); }
      const part = clip(fort.solid, x, y);
      if (part.length > 2) { path(part); g.fillStyle = '#b9ae94'; g.fill(); }
    }));
    if (fort.rings) castles.map(g, town);
    g.lineCap = 'round';
    if (fort.solid) for (const [x, y] of Object.keys(fort.walls).map(k => k.split(',').map(Number))) for (const [a, b] of edges(fort.solid)) {
      const s = stretch([a, b], x, y);
      if (!s || (fortAt(fort, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2).rampart < .3)) continue;
      const p = s.map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      for (const [w, c] of [[.5, '#2c2220'], [.28, L.map]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.stroke(); }
    }
    for (const { x, y, dx, dy } of fort.guns) if (tiles[y][x] === T.COVER) {
      g.fillStyle = '#8a7a62'; g.beginPath(); g.arc(x + .5, y + .5, .46, 0, 7); g.fill();
      g.strokeStyle = '#1e1c1c'; g.lineWidth = .24; g.beginPath(); g.moveTo(x + .5 - dx * .35, y + .5 - dy * .35); g.lineTo(x + .5 + dx * .7, y + .5 + dy * .7); g.stroke();
    }
    if (fort.rings) return g.restore();
    if (!fort.gate.ruined) { g.fillStyle = fort.gate.open ? '#e2b060' : '#4a3020'; g.fillRect(fort.gate.x, fort.gate.y, fort.gate.w, fort.gate.h); }
    g.fillStyle = '#b03a30'; g.beginPath(); g.arc(fort.x, fort.y, .4, 0, 7); g.fill();
    g.restore();
  }
  return { skin, lay, wall, block, draw, map, fell, ballistas, keep: castles.keep };
})();
