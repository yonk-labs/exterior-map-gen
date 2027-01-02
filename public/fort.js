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
  const skin = town => SKINS[town.era.replace(/^comic(?=.)/, '')] || SKINS[baseEra(town.era)] || (/fifties|modern|nineties|comic/.test(baseEra(town.era)) ? CONCRETE : STONE);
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
  function ground(town, x, y) {
    const { fort, openland: { heights: h } } = town, t = atGate(town, x, y) ? T.ROAD : town.tiles[y][x], L = skin(town), { out } = fortAt(fort, x + .5, y + .5);
    if ([T.WATER, T.FORD, T.CLIFF, T.TREE].includes(t)) return null;
    if (t === T.ROAD) return out < 0 || inside(fort.road, x, y) ? COBBLE : TRACK; // in the field it is only a track
    if (t === T.FLOOR) return PLANKS;
    const steps = [...L.wall, L.steps];
    if (out > 0) return fort.wet || out > fort.ditch ? null : out < fort.flat ? L.ditch : steps;
    const c = [h[y][x], h[y + 1][x], h[y + 1][x + 1], h[y][x + 1]], flat = v => c.every(a => a === v);
    return flat(0) ? t === T.PLAZA ? L.parade : L.yard : flat(fort.top) ? L.way : t === T.RUBBLE || c.some((v, i) => Math.abs(v - fortAt(fort, x + [0, 0, 1, 1][i], y + [0, 1, 1, 0][i]).rampart) > .02) ? EARTH : [...L.wall, L.way[2], true];
  }

  // Draws the ground of one square, and says so. Where one thing meets another the square is cut along the true line, as the walls are.
  // The slopes up to the walls are steps of masonry, and the far side of a dry ditch is faced with it.
  // p: its corners. mat, tints: the land, by corner. It draws nothing where there is only land.
  function lay(k, town, x, y, p, mat, tints) {
    const { fort } = town, own = ground(town, x, y), t = town.tiles[y][x], L = skin(town), all = (m, c) => { k.tri(m, c, p[0], p[1], p[2]); k.tri(m, c, p[0], p[2], p[3]); return true; };
    if (fortAt(fort, x + .5, y + .5).out > fort.ditch + 2 || [T.ROAD, T.PLAZA, T.FLOOR, T.RUBBLE, T.WATER, T.FORD, T.CLIFF, T.TREE].includes(t) || atGate(town, x, y)) return own ? all(own[0], own[1]) : false;
    const spots = [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]].map(c => fortAt(fort, ...c)), { layer } = spots[0], up = layer === 'rampart', foot = fort.walk + fort.top / fort.slope;
    if (layer === 'road' || spots.some(s => s.layer !== layer)) return own ? all(own[0], own[1]) : false;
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
    const { star } = town.fort, L = skin(town), cx = x + .5, cz = y + .5, base = groundHeight(town, cx, cz);
    // How far it is to the wall. The muzzle stands in the port, so the gun is run out as far as its square allows.
    const wall = Math.min(...edges(star).map(([a, b]) => { const ex = b[0] - a[0], ey = b[1] - a[1], w = dx * ey - dy * ex, t = ((a[0] - cx) * ey - (a[1] - cz) * ex) / w, u = ((a[0] - cx) * dy - (a[1] - cz) * dx) / w; return w && t > 0 && u >= 0 && u <= 1 ? t : 9; }));
    const run = Math.max(0, Math.min(.55, wall - 1.1)), X = cx + dx * run, Z = cz + dy * run, at = (f, up, side = 0) => [X + dx * f - dy * side, base + up, Z + dy * f + dx * side];
    k.shape(L.way[0], L.trim[1], geo.barrel, X - dx * .1, base + .03, Z - dy * .1, 1.5, .06, 1.5);
    if (L.glow) {
      k.shape(...L.trim, geo.barrel, X, base + .22, Z, .62, .42, .62);
      for (const s of [-.13, .13]) { k.tube(...L.wall, at(-.3, .46, s), at(1, .46, s), .1, .07); k.tube('glow', L.glow, at(.97, .46, s), at(1.05, .46, s), .08, .08); }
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

  // What stands on the squares of one block, on top of the ground that openland.js draws.
  function block(k, geo, town, x0, y0, size, roofs, rng) {
    const { fort, tiles } = town, L = skin(town), t = TEMPLATES[town.era] || TEMPLATES[baseEra(town.era)];
    for (let y = y0; y < Math.min(town.height, y0 + size); y++) for (let x = x0; x < Math.min(town.width, x0 + size); x++) {
      const tile = tiles[y][x], X = x + .5, Z = y + .5;
      if (tile === T.COVER && !(town.pads && id(x, y) in town.pads)) { const g = fort.guns.find(g => g.x === x && g.y === y); if (g) gun(k, geo, town, g); }
      if (tile === T.RUBBLE && Math.abs(fortAt(fort, X, Z).out) < 2.2) { // the stones of the wall, where it came down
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
  function draw(k, geo, town) { // what belongs to no single square
    const { fort } = town;
    if (k.part(Math.floor(fort.gate.x), Math.floor(fort.gate.y))) gatehouse(k, geo, town);
    if (k.part(Math.floor(fort.x), Math.floor(fort.y))) flag(k, geo, town);
  }

  // ---- The flat map, over the ground that openland.js paints ----
  function map(g, town, S) {
    const { fort, tiles } = town, L = skin(town), path = p => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); };
    const colors = { [T.WALL]: '#5a4a40', [T.DOOR]: '#e2b060', [T.BRIDGE]: '#a07c58' };
    g.save(); g.scale(S, S);
    tiles.forEach((row, y) => row.forEach((t, x) => {
      const { out } = fortAt(fort, x + .5, y + .5), laid = ground(town, x, y), slope = !fort.wet && out > fort.flat && out < fort.ditch;
      if (laid) { g.fillStyle = atGate(town, x, y) ? laid[2] : colors[t] || laid[2]; g.fillRect(x, y, 1, 1); if (slope && laid === L.ditch || laid[3] && !colors[t]) { g.fillStyle = 'rgba(40,30,16,.22)'; g.fillRect(x, y, 1, 1); } }
      if (!(id(x, y) in fort.walls)) return;
      if (!fort.wet) { g.fillStyle = out > 0 ? L.ditch[2] : '#8fae62'; g.fillRect(x, y, 1, 1); }
      if (fort.wet && out < fort.flat + .5) { g.fillStyle = '#3f7fa8'; g.fillRect(x, y, 1, 1); }
      const part = clip(fort.solid, x, y);
      if (part.length > 2) { path(part); g.fillStyle = '#b9ae94'; g.fill(); }
    }));
    g.lineCap = 'round';
    for (const [x, y] of Object.keys(fort.walls).map(k => k.split(',').map(Number))) for (const [a, b] of edges(fort.solid)) {
      const s = stretch([a, b], x, y);
      if (!s || (fortAt(fort, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2).rampart < .3)) continue;
      const p = s.map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      for (const [w, c] of [[.5, '#2c2220'], [.28, L.map]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.stroke(); }
    }
    for (const { x, y, dx, dy } of fort.guns) if (tiles[y][x] === T.COVER) {
      g.fillStyle = '#8a7a62'; g.beginPath(); g.arc(x + .5, y + .5, .46, 0, 7); g.fill();
      g.strokeStyle = '#1e1c1c'; g.lineWidth = .24; g.beginPath(); g.moveTo(x + .5 - dx * .35, y + .5 - dy * .35); g.lineTo(x + .5 + dx * .7, y + .5 + dy * .7); g.stroke();
    }
    if (!fort.gate.ruined) { g.fillStyle = fort.gate.open ? '#e2b060' : '#4a3020'; g.fillRect(fort.gate.x, fort.gate.y, fort.gate.w, fort.gate.h); }
    g.fillStyle = '#b03a30'; g.beginPath(); g.arc(fort.x, fort.y, .4, 0, 7); g.fill();
    g.restore();
  }
  return { skin, lay, wall, block, draw, map };
})();
