// Open land: the look of each landscape, its 2D map, and its trees, rocks, cliffs and water in 3D.
const openland = (() => {
  // ground: five shades for the map. mat and tint: the 3D ground. grass: which plants grow on it (see scenery.js), or none.
  const looks = {
    woodland: { ground: ['#6f8f4a','#7b9b50','#87a657','#93b05f','#9fba68'], mat: 'grass', tint: ['#a8c480','#f4f8c8'], grass: 'medieval',
      cliff: '#8b8172', lip: '#b7ab94', rock: ['#777b74','#a9aba0'], water: '#3f7fa8', shallow: '#86b7bd', bed: '#a08f6c', leaf: ['#274d2f','#3f6f3c','#6a9a4a'], horizon: '#cfe2ea', far: '#6b8a68' },
    jungle: { ground: ['#386b44','#40794b','#478451','#528f53','#5b9659'], mat: 'grass', tint: ['#548566','#bbe09b'], grass: 'modern',
      cliff: '#6f6a58', lip: '#9a9474', rock: ['#5f6a5c','#8d9780'], water: '#2f7f86', shallow: '#78b5a4', bed: '#7c7450', leaf: ['#143e2c','#237040','#5aa943'], horizon: '#b1ddce', far: '#44755a' },
    desert: { ground: ['#cf9b5e','#dba96a','#e5b775','#edc485','#f1ce94'], mat: 'dirt', tint: ['#e9b77b','#fff6cd'], grass: 'west',
      cliff: '#a8623c', lip: '#d08e59', rock: ['#a5653f','#cf8d58'], water: '#3f93a3', shallow: '#9fcfc0', bed: '#d3ac74', leaf: ['#3a5a34','#567d42','#8fa85a'], horizon: '#ffe2b8', far: '#d29a68' },
    alien: { ground: ['#4a3563','#553d70','#61477d','#6d518a','#7a5c97'], mat: 'plaster', tint: ['#4b3180','#8f6cc4'], grass: null,
      cliff: '#2f2a45', lip: '#5b4c80', rock: ['#2c2838','#4b4560'], water: '#08b8b0', shallow: '#4ff0dc', glow: '#0b6f6c', bed: '#33285a', leaf: ['#7a2f7e','#c84f9e','#59f0d0'], horizon: '#f2a3c6', far: '#574a80',
      sky: '#2a1d5e', skyLight: '#b7a0ff', groundLight: '#6a3f78', planet: true },
  };
  const look = town => looks[town.terrain];
  const chance = (town, x, y, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7 + town.seed) * 43758.5453; return v - Math.floor(v); };

  // ---- The 2D map ----
  function map(g, town, S) {
    const L = look(town), { tiles, width: W, height: H, openland: { heights: h } } = town;
    const box = (c, x, y, w = 1, d = 1) => { g.fillStyle = c; g.fillRect(x, y, w, d); };
    const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const wet = t => t === T.WATER || t === T.FORD;
    g.save();
    g.scale(S, S);
    tiles.forEach((row, y) => row.forEach((t, x) => {
      const rise = h[y][x] - h[y + 1][x + 1], high = h[y][x]; // higher ground is lighter
      if (t === T.WATER) box(L.water, x, y);
      else if (t === T.FORD) box(L.shallow, x, y);
      else if (t === T.CLIFF && !town.fort) { // lit from the north-west, with the lip a line of lighter stone
        box(L.cliff, x, y);
        if (rise > 0) box('rgba(255,240,210,.28)', x, y); else box('rgba(0,0,0,.3)', x, y);
        for (let i = 0; i < 3; i++) box(i % 2 ? 'rgba(0,0,0,.18)' : L.lip, x + chance(town, x, y, i) * .7, y + chance(town, x, y, i + 5) * .8, .3, .13);
      } else {
        box(L.ground[Math.min(4, Math.floor(militaryTerrain.shade(town.terrain, town.seed, x, y) * 5))], x, y);
        const light = rise * .4 + high * .075;
        if (light) box(light > 0 ? `rgba(255,244,205,${Math.min(.5, light)})` : `rgba(8,20,24,${Math.min(.5, -light)})`, x, y);
      }
    }));
    // A bright line where land meets water.
    const held = (x, y) => town.fort && `${x},${y}` in town.fort.walls; // there the wall itself is the line
    g.strokeStyle = L.lip; g.lineWidth = .14; g.beginPath();
    tiles.forEach((row, y) => row.forEach((t, x) => {
      if (x + 1 < W && wet(t) !== wet(row[x + 1]) && !held(x, y) && !held(x + 1, y)) { g.moveTo(x + 1, y); g.lineTo(x + 1, y + 1); }
      if (y + 1 < H && wet(t) !== wet(tiles[y + 1][x]) && !held(x, y) && !held(x, y + 1)) { g.moveTo(x, y + 1); g.lineTo(x + 1, y + 1); }
    }));
    g.stroke();
    tiles.forEach((row, y) => row.forEach((t, x) => {
      const X = x + .5, Y = y + .5;
      if (t === T.TREE) {
        disc('rgba(0,0,0,.28)', X + .1, Y + .1, .53);
        if (town.terrain === 'desert' && chance(town, x, y, 2) < .75) { box(L.leaf[0], X - .12, Y - .44, .24, .88); box(L.leaf[1], X - .4, Y - .1, .8, .2); }
        else { disc(L.leaf[0], X, Y, .52); disc(L.leaf[1], X - .06, Y - .07, .38); disc(L.leaf[2], X - .14, Y - .15, .19); }
      } else if (t === T.RAMPART && !(town.fort && atGate(town, x, y))) {
        disc('rgba(0,0,0,.3)', X + .1, Y + .12, .5);
        g.fillStyle = L.rock[0]; g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(X + Math.cos(i * .9) * (.4 + .14 * chance(town, x, y, i)), Y + Math.sin(i * .9) * (.4 + .14 * chance(town, x, y, i))); g.fill();
        disc(L.rock[1], X - .1, Y - .12, .24);
      } else litter(g, town, x, y);
    }));
    g.restore();
    if (town.fort) forts.map(g, town, S);
  }
  // What a blast leaves on the map. Forests use it too, as they do wreck() below.
  function litter(g, town, x, y) {
    const t = town.tiles[y][x], L = look(town);
    if (t === T.RUBBLE) for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? L.rock[0] : L.leaf[0]; g.fillRect(x + .75 * chance(town, x, y, i), y + .75 * chance(town, x, y, i + 9), .24, .16); }
    if (t === T.CRATER) for (const r of [.46, .28]) { g.fillStyle = 'rgba(0,0,0,.33)'; g.beginPath(); g.arc(x + .5, y + .5, r, 0, 7); g.fill(); }
  }

  // ---- 3D ----
  // Everything on the squares of one block, trees and rocks included.
  function block(k, geo, town, x0, y0, size, rng) {
    const L = look(town), { tiles, width: W, height: H, openland: { heights: h } } = town, x1 = Math.min(W, x0 + size), y1 = Math.min(H, y0 + size);
    const mix = (a, b, t) => new k.Color(a).lerp(new k.Color(b), Math.max(0, Math.min(1, t))), hex = c => '#' + c.getHexString();
    // Tints are worked out at the corners, so they run on from square to square.
    const soil = [], sea = [], corner = (list, x, y) => list[(y - y0) * (x1 - x0 + 1) + x - x0];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const rise = h[y][x] - h[Math.min(y + 1, H)][Math.min(x + 1, W)];
      soil.push(h[y][x] < -.05 && !(town.fort && !town.fort.wet) ? L.bed : hex(mix(...L.tint, militaryTerrain.shade(town.terrain, town.seed, x, y)).multiplyScalar(1 + .16 * Math.max(-2, Math.min(2, rise)) + .035 * h[y][x])));
      sea.push(hex(mix(L.shallow, L.water, (-.12 - h[y][x]) * 2.4)));
    }
    const sprouts = Math.min(1, 9000 / (W * H)); // a large map is seen from further away
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const placed = town.pads && `${x},${y}` in town.pads, floor = placed && tiles[y][x] !== T.FORD && town.pads[`${x},${y}`] != null; // a building brings its own floor, a wall stands on the ground and a bridge over the water
      const t = tiles[y][x], p = corners(h, x, y), around = list => [corner(list, x, y), corner(list, x, y + 1), corner(list, x + 1, y + 1), corner(list, x + 1, y)], rand = rng(x, y);
      if (town.fort && `${x},${y}` in town.fort.walls) { forts.wall(k, geo, town, x, y, { mat: L.mat, tints: around(soil), sea: around(sea).map((c, i) => h[y + [0, 1, 1, 0][i]][x + [0, 0, 1, 1][i]] > 0 ? L.water : c) }); continue; }
      const laid = town.fort && !floor && forts.lay(k, town, x, y, p, L.mat, around(soil), geo, around(sea));
      if (laid); // stone, or the floor of the ditch
      else if (t === T.CLIFF) cliff(k, L, p, rand);
      else if ((t !== T.WATER || (town.fort && p.some(v => v[1] > -.1))) && !floor) pave(k, t === T.FORD ? 'dirt' : L.mat, around(soil), p); // nobody sees the bed of deep water, only the bank of a moat
      if (p.some(v => v[1] < -.1) && !(town.fort && !town.fort.wet)) pave(k, 'water', around(sea), p.map(v => [v[0], -.1, v[2]]));
      if (t === T.FORD) for (let i = 0; i < 2; i++) stone(k, L.rock[1], x + rand(), -.3, y + rand(), .13 + rand() * .13, .26);
      if (t === T.CRATER || (t === T.RUBBLE && !(town.fort && forts.fell(town, x, y)))) wreck(k, town, x, y, t, rand);
      if (t === T.TREE) tree(k, geo, L, town, x, y, rand);
      if (t === T.RAMPART && !(town.fort && atGate(town, x, y))) rock(k, geo, L, town, x, y, rand);
      if (t === T.GRASS && !placed && !laid && rand() < sprouts) L.grass ? tufts(k, L.grass, rand, x, y) : sprout(k, L, x, y, rand);
      // The cut edge of the map.
      for (const [on, a, b] of [[x === 0, 0, 1], [y === H - 1, 1, 2], [x === W - 1, 2, 3], [y === 0, 3, 0]]) if (on) {
        const low = v => [v[0], -2.2, v[2]], line = v => [v[0], -.1, v[2]];
        k.quad('dirt', L.bed, p[a], low(p[a]), low(p[b]), p[b]);
        if (t === T.WATER || t === T.FORD) k.quad('water', L.water, line(p[a]), p[a], p[b], line(p[b]));
      }
    }
  }

  const at = (h, x, y) => [x, h[y][x], y], corners = (h, x, y) => [at(h, x, y), at(h, x, y + 1), at(h, x + 1, y + 1), at(h, x + 1, y)];
  function pave(k, mat, tints, p) { k.tri(mat, tints.slice(0, 3), p[0], p[1], p[2]); k.tri(mat, [tints[0], tints[2], tints[3]], p[0], p[2], p[3]); }
  // A rough stone of a few faces: r wide, h high, its foot at y.
  function stone(k, tint, x, y, z, r, h, turn = x * 7 + z * 3, mat = 'stone') {
    const ring = (s, up) => Array.from({ length: 5 }, (_, i) => { const a = turn + i * 1.257, w = r * s * (.8 + .4 * Math.abs(Math.sin(turn * 3 + i * 2.1))); return [x + w * Math.cos(a), y + up, z + w * Math.sin(a)]; });
    const a = ring(1.1, 0), b = ring(.8, h * .7), top = [x + r * .12, y + h, z];
    for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; k.quad(mat, tint, a[i], b[i], b[j], a[j]); k.tri(mat, tint, b[i], top, b[j]); }
  }
  // The face of a cliff, broken up by ledges and boulders that lean out of it.
  function cliff(k, L, p, rand) {
    const hi = Math.max(...p.map(v => v[1])), lo = Math.min(...p.map(v => v[1])), tints = p.map(v => v[1] > hi - .25 ? L.lip : L.cliff);
    k.tri('stone', tints.slice(0, 3), p[0], p[1], p[2]); k.tri('stone', [tints[0], tints[2], tints[3]], p[0], p[2], p[3]);
    for (let i = 0; i < (k.low ? 1 : 2); i++) {
      const u = .15 + .7 * rand(), v = .15 + .7 * rand(), [a, b, c, d] = p.map(q => q[1]), y = a * (1 - Math.max(u, v)) + c * Math.min(u, v) + (u > v ? d * (u - v) : b * (v - u)), r = .26 + rand() * .3;
      stone(k, rand() < .5 ? L.cliff : L.lip, p[0][0] + u, y - .34, p[0][2] + v, r, Math.min(hi - y + .4, .4 + rand() * .5));
    }
    if (hi - lo > 1.5) stone(k, L.cliff, p[0][0] + .5, lo - .2, p[0][2] + .5, .52, (hi - lo) * .62, rand() * 6);
  }
  // Drawn at height 0 by code shared with flat maps, moved up to the ground here.
  function lifted(k, up) {
    const to = p => [p[0], p[1] + up, p[2]];
    return { ...k, tri: (m, t, a, b, c) => k.tri(m, t, to(a), to(b), to(c)), quad: (m, t, ...p) => k.quad(m, t, ...p.map(to)), card: (m, t, c, ...r) => k.card(m, t, to(c), ...r),
      tube: (m, t, a, b, ...r) => k.tube(m, t, to(a), to(b), ...r), box: (m, t, x, y, ...r) => k.box(m, t, x, y + up, ...r), shape: (m, t, g, x, y, ...r) => k.shape(m, t, g, x, y + up, ...r) };
  }
  function tree(k, geo, L, town, x, y, rand) {
    if (town.terrain === 'alien') return fungus(k, L, x + .5, groundHeight(town, x + .5, y + .5), y + .5, rand);
    if (town.terrain !== 'desert') return wilderness.tree(k, town, x, y, rand);
    const X = x + .5, Z = y + .5, up = lifted(k, groundHeight(town, X, Z) - .05);
    if (chance(town, x, y, 2) < .75) return cactus(up, geo, rand, X, Z, .9 + rand() * .7);
    const top = [X + rand() * .6 - .3, 2.6 + rand() * 1.4, Z + rand() * .6 - .3];
    up.tube('timber', '#a07a50', [X, 0, Z], top, .15, .08);
    militaryTerrain.fronds(up, rand, ...top, 1.3 + rand() * .5, k.low ? 7 : 11);
  }
  function rock(k, geo, L, town, x, y, rand) {
    const X = x + .5, Z = y + .5, base = groundHeight(town, X, Z);
    if (town.terrain === 'alien') return pillars(k, L, X, base, Z, rand);
    if (town.terrain !== 'desert') return wilderness.rock(k, town, x, y, rand);
    stone(k, L.rock[1], X, base - .3, Z, .66, 1.3 + rand() * 1.1);
    stone(k, L.rock[0], X + .3 * (rand() - .5), base - .2, Z + .5 * (rand() - .5), .5, .7 + rand() * .5, rand() * 6);
  }
  // What a blast leaves behind.
  function wreck(k, town, x, y, t, rand) {
    const L = look(town), dug = t === T.CRATER, dark = new k.Color(L.cliff).multiplyScalar(dug ? .3 : .55), n = k.low ? 6 : 9;
    // Scorched ground: ragged, wider than its square, so that marks side by side run together.
    const spot = (i, r) => { const a = i * 6.2832 / n, X = Math.max(0, Math.min(town.width - .01, x + .5 + r * Math.cos(a))), Z = Math.max(0, Math.min(town.height - .01, y + .5 + r * Math.sin(a))); return [X, groundHeight(town, X, Z) + (r > .5 ? .015 : .03), Z]; };
    const inner = [], outer = [], black = '#' + dark.getHexString(), edge = '#' + dark.lerp(new k.Color(L.bed), .6).getHexString();
    for (let i = 0; i < n; i++) { inner.push(spot(i, .3 + rand() * .12)); outer.push(spot(i, .54 + rand() * .22)); }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      k.tri('dirt', black, inner[i], spot(0, 0), inner[j]);
      k.tri('dirt', [black, edge, edge], inner[i], outer[i], outer[j]); k.tri('dirt', [black, edge, black], inner[i], outer[j], inner[j]);
      if (dug && i % 2) stone(k, L.cliff, outer[i][0], outer[i][1] - .08, outer[i][2], .1 + rand() * .1, .16 + rand() * .1); // thrown up round the rim
    }
    if (!dug) for (let i = 0; i < 6; i++) {
      const X = x + .12 + rand() * .76, Z = y + .12 + rand() * .76, base = groundHeight(town, X, Z);
      if (i % 2) k.tube(town.terrain === 'alien' ? 'paint' : 'timber', L.leaf[0], [X, base + .05, Z], [X + rand() - .5, base + .1 + rand() * .3, Z + rand() - .5], .07, .03);
      else stone(k, L.rock[i % 2], X, base - .06, Z, .08 + rand() * .15, .14 + rand() * .16);
    }
  }
  // ---- Alien plants and stone ----
  const GLOW = ['#5ff5dc', '#ff7ad9', '#a98bff'], CAP = ['#c2439a', '#7d3fc4', '#2a9c9c'];
  // A mushroom: its cap in three rings, and gills underneath that shine.
  function mushroom(k, x, y, z, h, r, kind, lean) {
    const top = [x + lean[0] * h, y + h, z + lean[1] * h], n = k.low ? 6 : 9, ring = (w, up) => Array.from({ length: n }, (_, i) => { const a = i * 6.2832 / n; return [top[0] + r * w * Math.cos(a), top[1] + r * up, top[2] + r * w * Math.sin(a)]; });
    k.tube('paint', '#cdb9ea', [x, y - .15, z], top, .09 + r * .13, .05 + r * .08);
    const rim = ring(1, -.12), mid = ring(.68, .3), stalk = ring(.16, .02), tip = [top[0], top[1] + r * .5, top[2]];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      k.quad('paint', CAP[kind], rim[i], mid[i], mid[j], rim[j]);
      k.tri('paint', CAP[kind], mid[i], tip, mid[j]);
      k.quad('glow', i % 2 ? GLOW[kind] : '#ffffff', stalk[i], rim[i], rim[j], stalk[j]);
    }
    if (!k.low && r > .5) for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, w = .5 * r; stone(k, GLOW[kind], top[0] + w * Math.cos(a), top[1] + r * .34, top[2] + w * Math.sin(a), r * .1, r * .09, a, 'glow'); }
  }
  function fungus(k, L, X, base, Z, rand) {
    const kind = Math.floor(rand() * 3), pick = rand(), lean = () => [rand() * .24 - .12, rand() * .24 - .12];
    if (pick < .66) { // one giant, often with a young one beside it
      mushroom(k, X, base, Z, 1.9 + rand() * 2.3, .75 + rand() * .55, kind, lean());
      if (rand() < .6) mushroom(k, X + .4, base, Z + .35, .5 + rand() * .6, .26, kind, lean());
    } else if (pick < .86) for (let i = 0; i < 4; i++) mushroom(k, X + rand() * .8 - .4, base, Z + rand() * .8 - .4, .5 + rand() * 1.2, .2 + rand() * .22, kind, lean());
    else { // a stalk that curls over, with a lamp at its end
      const a = rand() * 6.28, at = (u, up) => [X + u * Math.cos(a), base + up, Z + u * Math.sin(a)], h = 2.2 + rand() * 1.4, way = [at(0, -.15), at(.05, h * .6), at(.35, h * .95), at(.85, h), at(1.05, h * .8)];
      for (let i = 1; i < way.length; i++) k.tube('paint', '#4f8f86', way[i - 1], way[i], .17 - i * .03, .14 - i * .03);
      stone(k, GLOW[kind], way[4][0], way[4][1] - .3, way[4][2], .19, .36, a, 'glow');
    }
  }
  // Dark six-sided columns, or a spray of crystals. Each side of a crystal has its own shade, since what glows takes none.
  function prism(k, mat, tints, foot, tip, r0, r1, cap) {
    const n = 6, d = [tip[0] - foot[0], tip[2] - foot[2]], ring = (o, r, slant = 0) => Array.from({ length: n }, (_, i) => { const a = i * 1.0472 + foot[0]; return [o[0] + r * Math.cos(a), o[1] + slant * Math.cos(a), o[2] + r * Math.sin(a)]; }), a = ring(foot, r0), b = ring(tip, r1, cap ? 0 : .07);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.quad(mat, tints[i % tints.length], a[i], b[i], b[j], a[j]); k.tri(mat, tints[(i + 1) % tints.length], b[i], cap ? [tip[0] + d[0] * .25, tip[1] + cap, tip[2] + d[1] * .25] : tip, b[j]); }
  }
  function pillars(k, L, X, base, Z, rand) {
    if (rand() < .4) {
      const c = rand() < .55 ? ['#39d9c4', '#8dfff0', '#1b9e98'] : ['#e257c0', '#ffa6ec', '#9c2f95'];
      for (let i = 0; i < (k.low ? 3 : 5); i++) { const a = i * 1.257 + rand(), out = i ? .5 + rand() * .4 : .1, h = i ? .6 + rand() * .8 : 1.5 + rand() * 1.1; prism(k, 'glow', c, [X + .18 * Math.cos(a), base - .2, Z + .18 * Math.sin(a)], [X + out * Math.cos(a), base + h, Z + out * Math.sin(a)], .13 + (i ? 0 : .07), .1 + (i ? 0 : .06), .28); }
      return stone(k, L.rock[0], X, base - .2, Z, .5, .42);
    }
    const high = .9 + rand() * 1.4;
    for (let i = 0; i < (k.low ? 4 : 7); i++) { const a = i * 1.0472, w = i ? .42 : 0, x = X + w * Math.cos(a), z = Z + w * Math.sin(a); prism(k, 'stone', [L.rock[0], L.rock[1]], [x, base - .3, z], [x, base + high * (i ? .35 + rand() * .6 : 1.1), z], .25, .24); }
  }
  // Small growth on open ground: mostly dull blades, here and there a few that shine.
  function sprout(k, L, x, y, rand) {
    if (k.bare || rand() > .5) return;
    const glows = rand() < .16, tint = glows ? GLOW[Math.floor(rand() * 3)] : ['#8a5cab', '#6b4690', '#a573bd'][Math.floor(rand() * 3)];
    for (let i = 0; i < 4; i++) {
      const X = x + rand(), Z = y + rand(), base = k.ground(X, Z), a = rand() * 6.28, h = .1 + rand() * .2, c = Math.cos(a) * .035, d = Math.sin(a) * .035;
      k.tri(glows ? 'glow' : 'paint', tint, [X - c, base, Z - d], [X + c, base, Z + d], [X + d * 3, base + h, Z - c * 3]);
    }
  }
  // A ringed planet, painted once. One hangs low behind the map for the view from above, one stands in the sky for Walk.
  let globe;
  function planet(THREE, town, walking) {
    if (!globe) {
      const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), g = c.getContext('2d');
      for (let y = 0; y < 128; y++) { const v = Math.sin(y * .19) * .5 + Math.sin(y * .43 + 1) * .3; g.fillStyle = `hsl(${22 + v * 22},${62 + v * 16}%,${66 + v * 12}%)`; g.fillRect(0, y, 256, 1); }
      const shade = g.createLinearGradient(0, 0, 256, 0); // night falls round one side
      for (const [at, dark] of [[0, .72], [.2, .12], [.36, 0], [.5, .3], [.62, .8], [1, .72]]) shade.addColorStop(at, `rgba(42,24,84,${dark})`);
      g.fillStyle = shade; g.fillRect(0, 0, 256, 128);
      const flat = { fog: false, toneMapped: false }, map = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace });
      globe = { ball: new THREE.SphereGeometry(1, 40, 24), skin: new THREE.MeshBasicMaterial({ ...flat, map }), belt: new THREE.RingGeometry(1.35, 2.05, 64), dust: new THREE.MeshBasicMaterial({ ...flat, color: '#ffd9c4', transparent: true, opacity: .62, side: THREE.DoubleSide }) };
    }
    const f = town.width / 72, [x, y] = town.players[0], away = Math.atan2(town.width / 2 - x, town.height / 2 - y) - .3;
    const all = new THREE.Group();
    all.add(new THREE.Mesh(globe.ball, globe.skin), new THREE.Mesh(globe.belt, globe.dust));
    all.children[1].rotation.set(1.25, .32, 0);
    if (walking) all.position.set(x + 260 * f * Math.sin(away), 125 * f, y + 260 * f * Math.cos(away)); else all.position.set(82 * f, -34 * f, -170 * f);
    all.scale.setScalar((walking ? 40 : 21) * f);
    for (const o of all.children) o.userData.shared = true;
    return all;
  }

  // Low hills all round, seen from the ground. They start at the height of the map's own edge.
  function backdrop(k, town, rand) {
    const L = look(town), W = town.width, H = town.height, h = town.openland.heights;
    for (const [x, z, dx, dz, len] of [[0, 0, 1, 0, W], [W, 0, 0, 1, H], [W, H, -1, 0, W], [0, H, 0, -1, H]]) {
      const point = (i, d, up) => [x + dx * (i * len + d * (2 * i - 1)) + dz * d, up, z + dz * (i * len + d * (2 * i - 1)) - dx * d];
      let last;
      for (let n = 0; n <= len; n++) {
        const i = n / len, edge = h[z + dz * n][x + dx * n], wet = edge < -.05, a = point(i, 0, Math.max(edge, -.1)), b = point(i, 9, wet ? -.1 : 1.5 + Math.sin(6 * i * Math.PI) * .8), c = point(i, 70, 9 + Math.sin(4 * i * Math.PI) * 4 + Math.sin(18 * i * Math.PI) * 2);
        if (last) { k.quad(last.wet && wet ? 'water' : L.mat, last.wet && wet ? L.water : L.tint[0], last.a, a, b, last.b); k.quad('paint', L.far, last.b, b, c, last.c); }
        last = { a, b, c, wet };
      }
    }
  }
  return { look, map, litter, block, wreck, backdrop, planet };
})();
