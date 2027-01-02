// node test.js
const assert = require('assert');
const walk = require('./public/walk');
const { generate, baseEra, lineOfSight, T, WALKABLE, ERAS: EVERY, TYPES, DENSITY, SETTINGS, TERRAINS, WATERS, SIZE_AREA, CIVIC } = require('./public/town');

// The comic versions of the newer eras give the same maps, which has a check of its own, so the loops over all eras leave them out.
const REPRINTS = ['renaissance', 'country', 'american', 'colonial', 'newyork'].map(era => 'comic' + era), ERAS = Object.fromEntries(Object.entries(EVERY).filter(([era]) => !REPRINTS.includes(era)));
// Special maps have their own buildings and use the same movement rules.
const settlements = Object.keys(SETTINGS).filter(s => !SETTINGS[s].military && !SETTINGS[s].waterfront && !SETTINGS[s].industrial && !SETTINGS[s].indoor && !SETTINGS[s].battlefield && !SETTINGS[s].wilderness && !SETTINGS[s].open && !SETTINGS[s].fort);
const SEEDS = 1, mean = {}, floors = {};
let runs = 0;
const total = SEEDS * 2 * WATERS.length * Object.keys(SIZE_AREA).length * settlements.length * TYPES.length * Object.keys(ERAS).length * 3;
for (const condition of ['intact', 'wartorn']) for (const water of WATERS) for (const size in SIZE_AREA) for (const setting of settlements) for (const type of TYPES) for (const era in ERAS) for (const density in DENSITY)
  for (let seed = 0; seed < SEEDS; seed++) {
    const town = generate({ seed, era, density, type, setting, water, size, condition });
    const { tiles, width: W, height: H, buildings, spawns } = town;
    const id = `${condition}/${water}/${size}/${setting}/${type}/${era}/${density}/${seed}`;
    const [sx, sy] = spawns.A[0];
    const seen = new Set([sy * W + sx]), queue = [[sx, sy]];
    while (queue.length) {
      const [x, y] = queue.pop();
      for (const [c, r] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]])
        if (c >= 0 && r >= 0 && c < W && r < H && WALKABLE.has(tiles[r][c]) && !seen.has(r * W + c)) {
          seen.add(r * W + c); queue.push([c, r]);
        }
    }
    tiles.forEach((row, y) => row.forEach((t, x) => {
      if ([T.FLOOR, T.DOOR, T.ROAD, T.BRIDGE, T.PLAZA].includes(t))
        assert(seen.has(y * W + x), `${id}: unreachable tile ${x},${y}`);
    }));
    for (const [x, y] of [...spawns.A, ...spawns.B]) assert(seen.has(y * W + x), `${id}: bad spawn ${x},${y}`);
    if (water !== 'none') assert(tiles.some(r => r.includes(T.WATER)), `${id}: no water`);
    for (const name of ERAS[era].names) assert(buildings.some(b => b.name === name), `${id}: no ${name}`);
    mean[density] = (mean[density] || 0) + buildings.length / (total / 3);
    floors[setting] = (floors[setting] || 0) + buildings.reduce((n, b) => n + b.floors, 0) / buildings.length / (total / 4);
    if (seed === 0) {
      assert.deepStrictEqual(town, generate({ seed, era, density, type, setting, water, size, condition }), `${id}: not repeatable`);
      for (const [a, b] of [[spawns.A[0], spawns.B[0]], [[10, 10], [30, 22]]])
        assert.strictEqual(lineOfSight(town, ...a, ...b), lineOfSight(town, ...b, ...a), `${id}: sight not mutual`);
    }
    runs++;
  }
assert(mean.low < mean.medium && mean.medium < mean.high, 'density must change building count');
assert(floors.town < floors.downtown && floors.downtown < floors.city, 'bigger settings must build taller');
console.log('mean floors', Object.entries(floors).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
console.log(`ok: ${runs} towns. mean buildings low ${mean.low.toFixed(1)}, medium ${mean.medium.toFixed(1)}, high ${mean.high.toFixed(1)}`);

// Walk mode: you start on a street with room to move, and can't start or end up inside a wall.
let walked = 0;
for (const era of Object.keys(ERAS)) for (const water of WATERS) for (const setting of Object.keys(SETTINGS)) for (const condition of ['intact', 'wartorn']) for (const roofs of [true, false]) {
  const town = generate({ seed: 7, era, water, setting, condition }), at = walk.spawn(town, roofs);
  const tag = `walk ${era} ${water} ${setting} ${condition} roofs=${roofs}`;
  assert(!walk.blocked(town, at.x, at.z, roofs), tag + ': spawn is blocked');
  const seen = new Set(), todo = [[Math.floor(at.x), Math.floor(at.z)]];
  while (todo.length) {
    const [x, y] = todo.pop();
    if (seen.has(y * town.width + x) || walk.solid(town, x, y, roofs)) continue;
    seen.add(y * town.width + x);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  assert(seen.size > 200, tag + ': boxed in, only ' + seen.size + ' tiles');
  walked++;
}
console.log(`ok: ${walked} walk starts`);

// Follow every reachable tile edge in running steps with roofs on. This catches
// broken stairs and abrupt changes in height that a tile flood fill cannot detect.
function checkWalkRoutes(town,id,allowed=WALKABLE) {
  const {tiles,width:W}=town, start=walk.spawn(town,true);
  const {groundHeight}=require('./public/town');
  const queue=[[Math.floor(start.x),Math.floor(start.z)]], seen=new Set([queue[0][1]*W+queue[0][0]]);
  for (const [x,y] of queue) for (const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    const key=(y+dz)*W+x+dx;
    if (seen.has(key) || !allowed.has(tiles[y+dz]?.[x+dx])) continue;
    const at={x:x+.5,z:y+.5};
    let steps=0;
    while (steps<4 && walk.move(town,at,at.x+dx/4,at.z+dz/4,true)) steps++;
    if (steps===4) {
      assert.equal(at.height,groundHeight(town,at.x,at.z));
      queue.push([x+dx,y+dz]);
      seen.add(key);
    }
  }
  assert.equal(seen.size,tiles.flat().filter(t=>allowed.has(t)).length,id);
  return seen;
}

// Woodland and jungle: the same seed keeps paths and clearings at every tree density.
{
  const { groundHeight } = require('./public/town');
  let checked=0;
  for (const setting of ['forest','jungle']) for (const size in SIZE_AREA) for (const seed of [0,7,31,52]) {
    let previous;
    for (const density in DENSITY) {
      const options={setting,seed,size,density,water:'lake',civic:'auto',condition:'wartorn'};
      const town=generate(options), {buildings,tiles,width:W,spawns,wilderness}=town;
      const id=JSON.stringify(options);
      assert.deepStrictEqual(town,generate(options),id);
      assert.equal(buildings.filter(b=>b.kind==='hut').length,3,id);
      assert.equal(buildings.filter(b=>b.kind==='cave').length,2,id);
      assert(wilderness.outcrops.length && wilderness.outcrops.every(({x,y})=>tiles[y][x]===T.RAMPART),id);
      assert(Math.max(...wilderness.heights.flat())>1,id);
      if (previous) {
        assert.deepStrictEqual(previous.buildings,buildings,id);
        assert.deepStrictEqual(previous.wilderness,wilderness,id);
        assert(tiles.flat().filter(t=>t===T.TREE).length>previous.tiles.flat().filter(t=>t===T.TREE).length,id);
      }
      previous=town;
      const at=walk.spawn(town,true);
      assert.equal(at.height,groundHeight(town,at.x,at.z));
      assert(!walk.blocked(town,at.x,at.z,true),id);
      const seen=checkWalkRoutes(town,id);
      // Even without crossing grass the marked loop visits every shelter.
      checkWalkRoutes(town,id,new Set([T.PATH,T.DOOR,T.FLOOR]));
      for (const [x,y] of [...spawns.A,...spawns.B,...town.players]) assert(seen.has(y*W+x),id);
      for (const b of buildings) {
        const [x,y]=b.door, d=y===b.y?1:-1;
        assert.equal(tiles[y][x],T.DOOR,id);
        assert(lineOfSight(town,x,y-d,x,y+d),id);
        assert(!lineOfSight(town,x-1,y-d,x-1,y+d),id);
        if (b.exit) assert.equal(tiles[b.exit[1]][b.exit[0]],T.DOOR,id);
        for (const roofs of [true,false]) {
          const pos={x:x+.5,z:y+.5-2*d};
          const steps=(b.exit?b.h+3:5)*4;
          for (const dir of [1,-1]) for (let j=0;j<steps;j++)
            assert(walk.move(town,pos,pos.x,pos.z+dir*d/4,roofs),id);
        }
      }
      for (const t of [T.TREE,T.RAMPART]) {
        const y=tiles.findIndex(r=>r.includes(t)), x=tiles[y].indexOf(t);
        assert(walk.solid(town,x,y,false),id);
      }
      checked++;
    }
  }
  console.log(`ok: ${checked} forests and jungles with connected paths, open huts and cave tunnels`);
}

// Open land: nothing built, every start fair, all of it reachable on foot.
{
  const { HILLS, LANDSCAPES, LAND_AREA, canBuild, fieldCorners } = require('./public/town');
  const kinds = [T.GRASS, T.TREE, T.WATER, T.RAMPART, T.CLIFF, T.FORD];
  const near = (town, [x, y], r, test) => { let n = 0; for (let j = Math.max(0, y - r); j <= Math.min(town.height - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(town.width - 1, x + r); i++) if (Math.hypot(i - x, j - y) <= r && test(i, j)) n++; return n; };
  let checked = 0;
  const cliffs = { plateaus: 0, hilly: 0 };
  function check(options, walkAll) {
    const town = generate({ setting: 'openland', ...options }), { tiles, width: W, height: H, players, spawns, openland } = town, id = JSON.stringify(options);
    const at = (x, y) => tiles[y][x], span = (x, y) => { const c = fieldCorners(town, x, y); return Math.max(...c) - Math.min(...c); };
    assert.equal(town.buildings.length, 0, id);
    assert(tiles.flat().every(t => kinds.includes(t)), id);
    assert.equal(players.length, options.size === 'small' ? 4 : 8, id);
    const seen = new Set([players[0][1] * W + players[0][0]]);
    for (const key of seen) { const x = key % W, y = (key - x) / W; for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(tiles[j]?.[i])) seen.add(j * W + i); }
    assert.equal(seen.size, tiles.flat().filter(t => WALKABLE.has(t)).length, id + ': ground nobody can walk to');
    assert(seen.size > W * H * .3, `${id}: only ${seen.size} squares to walk on`);
    for (const p of [...players, ...spawns.A, ...spawns.B]) assert(seen.has(p[1] * W + p[0]), id);
    players.forEach((p, i) => {
      assert.equal(near(town, p, 4, (x, y) => !canBuild(town, x, y)), 0, `${id}: start ${i} is not clear`);
      assert(canBuild(town, p[0] - 2, p[1] - 2, 5, 5), id);
      assert(near(town, p, 10, (x, y) => at(x, y) === T.TREE) >= 10, `${id}: start ${i} has too few trees`);
      assert(near(town, p, 10, (x, y) => at(x, y) === T.RAMPART) >= 5, `${id}: start ${i} has too few rocks`);
      for (let j = 0; j < i; j++) assert(Math.hypot(p[0] - players[j][0], p[1] - players[j][1]) >= 12, `${id}: starts ${j} and ${i} too close`);
    });
    tiles.forEach((row, y) => row.forEach((t, x) => {
      const depth = openland.wet[y * W + x];
      assert(t === T.WATER ? depth > 0 : t === T.FORD ? depth > 0 && depth < .3 : depth === 0, `${id}: depth ${depth} at ${x},${y}`);
      if (t === T.CLIFF) assert(span(x, y) > .8 || !WALKABLE.has(t), id); else if (WALKABLE.has(t)) assert(span(x, y) <= .81, `${id}: too steep at ${x},${y}`);
      if (canBuild(town, x, y)) assert(t === T.GRASS && !depth && span(x, y) <= .4, id);
    }));
    assert.equal(tiles.flat().includes(T.WATER), town.water !== 'none', id);
    if (town.water === 'river') assert(tiles.flat().includes(T.FORD), id);
    if (town.hills === 'rolling') assert(!tiles.flat().includes(T.CLIFF), id); else if (tiles.flat().includes(T.CLIFF)) cliffs[town.hills]++;
    if (walkAll) checkWalkRoutes(town, id); // in running steps: up every ramp, through every ford
    checked++;
    return town;
  }
  for (const hills of HILLS) for (const water of ['none', 'river', 'lake', 'coast']) for (const terrain of LANDSCAPES) {
    for (let seed = 0; seed < 12; seed++) check({ hills, water, terrain, seed, size: Object.keys(LAND_AREA)[seed % 4], density: ['low', 'medium', 'high'][seed % 3] }, seed < 2);
    check({ hills, water, terrain, seed: 5, size: 'giant' }); check({ hills, water, terrain, seed: 6, size: 'vast' });
  }
  assert(cliffs.plateaus === checked / 3 && cliffs.hilly > checked / 3 * .9, JSON.stringify(cliffs)); // a small hilly map can do without
  // The land stays the same at every tree density, and more density means more trees.
  const [few, some, many] = ['low', 'medium', 'high'].map(density => generate({ setting: 'openland', seed: 3, density }));
  for (const t of [some, many]) { assert.deepStrictEqual(t.openland, few.openland); assert.deepStrictEqual(t.players, few.players); }
  const trees = t => t.tiles.flat().filter(v => v === T.TREE).length;
  assert(trees(few) < trees(some) && trees(some) < trees(many));
  assert.deepStrictEqual(few, generate({ setting: 'openland', seed: 3, density: 'low' }));
  // Alien ground and the two large sizes are for open land only.
  assert.equal(generate({ setting: 'camp', terrain: 'alien' }).terrain, 'woodland');
  assert.equal(generate({ setting: 'town', size: 'vast' }).width, generate({ setting: 'town', size: 'huge' }).width);
  // From a plateau you see down over its edge.
  console.log(`ok: ${checked} open lands`);
}

// Destroying things: every map still adds up afterwards, and nothing but the squares named has changed.
{
  const { destroy, canBuild } = require('./public/town.js');
  const copy = t => t.tiles.map(r => [...r]), name = Object.fromEntries(Object.entries(T).map(([k, v]) => [v, k]));
  let done = 0;
  for (const setting of Object.keys(SETTINGS)) for (const seed of [1, 2, 3]) for (const how of ['blast', 'bulldoze']) {
    const town = generate({ setting, seed, size: 'small' }), whole = copy(town), fixed = town.harbor || town.industrial || town.factory || town.military, count = town.buildings.length;
    for (let y = 0; y < town.height; y += 2) for (let x = y % 4 / 2; x < town.width; x += 3) {
      const before = copy(town), ground = town.fort && town.openland.heights.map(r => [...r]), was = before[y][x], at = `${setting} ${seed} ${how} ${name[was]} at ${x},${y}`;
      const b = town.buildings.find(b => !b.gone && x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h), squares = destroy(town, x, y, how), named = new Set(squares.map(String));
      const sank = (i, j) => ground && [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].some(([a, b]) => town.openland.heights[b][a] !== ground[b][a]); // a breach in a fort moves the ground too
      town.tiles.forEach((row, j) => row.forEach((t, i) => assert.equal(t !== before[j][i] || !!sank(i, j), named.has(`${i},${j}`), `${at}: ${i},${j} changed unannounced, or was named and did not`)));
      done += squares.length;
      const now = town.tiles[y][x];
      if (b) {
        assert(how === 'blast' ? b.ruined && !b.gone : b.gone, `${at}: building not marked`);
        assert(town.tiles.slice(b.y, b.y + b.h).every(r => r.slice(b.x, b.x + b.w).every(t => WALKABLE.has(t))), `${at}: building still in the way`);
      } else if (town.fort && was === T.CLIFF) assert.equal(now, how === 'blast' ? T.RUBBLE : T.GRASS, `${at}: the wall still stands`);
      else if ([T.WATER, T.FORD, T.CLIFF].includes(was)) assert.equal(squares.length, 0, `${at}: should stay`);
      else if (fixed && !squares.length); // a crane, a tank, a machine
      else if ([T.TREE, T.RAMPART, T.FENCE, T.COVER].includes(was)) assert(how === 'blast' ? now === T.RUBBLE : [T.GRASS, T.ROAD, T.PLAZA, T.PATH].includes(now), `${at}: became ${name[now]}`);
      else if (was === T.GRASS) assert.equal(now, how === 'blast' ? T.CRATER : T.GRASS, at);
      assert.equal(destroy(town, x, y, 'bulldoze').length && destroy(town, x, y, 'bulldoze').length, 0, `${at}: bulldozing twice does nothing more`);
    }
    const { before = {} } = town; // what stood there: with it the whole map comes back
    assert.deepEqual(town.tiles.map((r, y) => r.map((t, x) => before[`${x},${y}`] ?? t)), whole, `${setting} ${seed} ${how}: town.before is wrong`);
    assert.equal(town.buildings.length, count, 'a destroyed building keeps its place in the list, so the others keep their looks');
  }
  assert(done > 5000, `only ${done} squares changed`);
  assert(!('before' in generate({ seed: 1 })), 'a new map has nothing to remember');
  for (const [x, y] of [[-1, 0], [0, -1], [1e4, 0], [0, 1e4]]) assert.deepEqual(destroy(generate({ seed: 1 }), x, y), []);
  assert.throws(() => destroy(generate({ seed: 1 }), 1, 1, 'nuke'), /blast.*bulldoze/);
  // Chop a tree on level ground and you can build there. Blow up a tower and it no longer lifts or hides anyone.
  const land = generate({ setting: 'openland', seed: 4 }), h = land.openland.heights;
  const level = (x, y) => Math.max(h[y][x], h[y][x + 1], h[y + 1][x], h[y + 1][x + 1]) - Math.min(h[y][x], h[y][x + 1], h[y + 1][x], h[y + 1][x + 1]) < .2;
  const y = land.tiles.findIndex((r, j) => r.some((t, i) => t === T.TREE && level(i, j))), x = land.tiles[y].findIndex((t, i) => t === T.TREE && level(i, y));
  assert(!canBuild(land, x, y));
  assert.deepEqual(destroy(land, x, y, 'bulldoze'), [[x, y]]);
  assert(canBuild(land, x, y));
  for (const odd of [[NaN, y], [x, NaN], [x, y, 0], [x, y, 1, NaN], [-1, y], [x, 1e4]]) assert(!canBuild(land, ...odd), `canBuild says yes to ${odd}`);
  assert.equal(generate({ setting: 'openland', size: 'enormous', seed: 4 }).width, generate({ setting: 'town', size: 'enormous', seed: 4 }).width, 'an unknown size falls back as it does elsewhere');
  // A cliff hides what is behind it from below, and nothing from a lookout at its edge.
  const flat = generate({ setting: 'openland', seed: 4 }), G = flat.openland.heights;
  flat.tiles = flat.tiles.map(r => r.map(() => T.GRASS));
  for (let j = 0; j <= flat.height; j++) for (let i = 0; i <= flat.width; i++) G[j][i] = i > 20 ? 2 : 0;
  for (let j = 0; j < flat.height; j++) flat.tiles[j][20] = T.CLIFF;
  assert(!lineOfSight(flat, 12, 10, 30, 10), 'saw through a cliff');
  assert(lineOfSight(flat, 12, 10, 21, 10) && lineOfSight(flat, 21, 10, 12, 10), 'no view from the edge');
  const field = generate({ setting: 'battlefield', seed: 4 }), tower = field.battlefield.towers[0], left = field.battlefield.towers.length;
  assert(destroy(field, tower.x, tower.y, 'blast').length >= 1);
  assert.equal(field.battlefield.towers.length, left - 1);
  // The 2D battlefield can still be drawn when its edges are full of craters. The page scripts get a stand-in canvas.
  for (let i = 0; i < field.width; i++) { destroy(field, i, 0, 'blast'); destroy(field, 0, Math.min(i, field.height - 1), 'blast'); }
  const pen = new Proxy({}, { get: () => () => pen, set: () => true }), page = require('./public/town.js');
  const scripts = ['terrain', 'battlefield'].map(f => require('fs').readFileSync(`public/${f}.js`, 'utf8')).join('\n');
  Function(...Object.keys(page), `${scripts}\nreturn battlefield`)(...Object.values(page)).map(pen, field, 13);
  console.log(`ok: ${done} squares destroyed`);
}

// Placing buildings: what build() puts down blocks what it should, never overlaps, and goes away without a trace.
{
  const { build, update, buildSize, canBuild, destroy, groundHeight, BUILDABLE, STYLES } = require('./public/town.js');
  const kinds = Object.keys(BUILDABLE).filter(k => k !== 'bridge'); // which needs water: Roads and bridges
  let put = 0;
  const met = {}; // how often each kind found room on real ground
  for (const setting of ['openland', 'town', 'battlefield', 'forest']) for (const seed of [2, 3]) {
    const town = generate({ setting, seed, size: 'large', hills: ['plateaus', 'rolling'][seed % 2], bases: 'large' }), plain = JSON.stringify(town), dice = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(seed);
    assert(!town.placed && !town.pads, 'a new map has nothing placed on it');
    for (let n = 0; n < 1300; n++) {
      const kind = kinds[n % kinds.length], turn = Math.floor(dice() * 4), [w, h] = buildSize(kind, turn);
      let x, y, looks = w > 2 && Math.floor(n / kinds.length) % 2 ? 300 : 1; // the large ones rarely fit by chance, so half of them look around
      do { x = Math.floor(dice() * town.width); y = Math.floor(dice() * town.height); } while (--looks && !canBuild(town, x, y, kind, turn));
      const before = town.tiles.map(r => [...r]), room = canBuild(town, x, y, kind, turn), squares = build(town, x, y, kind, { turn, team: n % 8, seed: n }), at = `${setting} ${seed} ${kind} turn ${turn} at ${x},${y}`;
      assert.equal(squares.length > 0, room, `${at}: canBuild says ${room}`);
      if (!room) { assert.deepEqual(town.tiles, before, at); continue; }
      put++; met[kind] = (met[kind] || 0) + 1;
      assert.equal(squares.length, w * h, at);
      for (const [i, j] of squares) { assert.equal(before[j][i], T.GRASS, `${at}: built over something`); assert.notEqual(town.tiles[j][i], T.GRASS, at); assert(!canBuild(town, i, j), at); }
      const b = town.placed.at(-1);
      if (b.door) { // the way out is right in front of the door, on the side it faces
        const [[dx, dy], [ex, ey]] = [b.door, b.exit], side = [[0, 1], [-1, 0], [0, -1], [1, 0]][turn];
        assert.deepEqual([ex - dx, ey - dy], side, `${at}: the exit is not on the front`);
        assert(dx >= x && dy >= y && dx < x + w && dy < y + h, `${at}: door in the wrong place`);
        assert(WALKABLE.has(town.tiles[ey]?.[ex]) && (kind === 'motorpool') === (ex >= x && ey >= y && ex < x + w && ey < y + h), `${at}: exit in the wrong place`); // only the motor pool opens to its own yard
      }
      if (town.openland && w > 1) { // one level under all of it, so nobody trips in the yard
        const heights = squares.map(([i, j]) => groundHeight(town, i + .5, j + .5));
        assert(Math.max(...heights) - Math.min(...heights) < 1e-9, `${at}: crooked floor`);
      }
    }
    // Half of it is blown up first. Bulldozing brings the old map back, to the last corner.
    for (const [n, b] of [...town.placed].entries()) {
      if (n % 2) { assert.equal(destroy(town, b.x, b.y, 'blast').length, b.w * b.h); assert(b.ruined && WALKABLE.has(town.tiles[b.y][b.x]) && !canBuild(town, b.x, b.y)); assert.deepEqual(destroy(town, b.x, b.y, 'blast'), []); }
      assert.equal(destroy(town, b.x + b.w - 1, b.y + b.h - 1, 'bulldoze').length, b.w * b.h);
    }
    assert.deepEqual([town.placed, town.pads], [[], {}]);
    delete town.placed; delete town.pads; delete town.before;
    assert.equal(JSON.stringify(town), plain, `${setting} ${seed}: clearing the site changed the map`);
  }
  assert(put > 600 && kinds.every(k => met[k] >= 5), `too few placed: ${JSON.stringify(met)}`);

  // Larger bases: at least two, apart, level and clear nine squares round, all reachable. Without the option nothing changes.
  for (const hills of ['plateaus', 'rolling', 'hilly']) for (const water of ['none', 'river', 'lake', 'coast']) for (const size of ['small', 'standard', 'large', 'huge']) {
    const town = generate({ setting: 'openland', hills, water, size, seed: 11, bases: 'large' }), { width: W, players } = town, id = `large bases ${hills} ${water} ${size}`;
    assert(players.length >= 2 && players.length <= 8, id);
    const seen = new Set([players[0][1] * W + players[0][0]]);
    for (const n of seen) { const x = n % W, y = (n - x) / W; for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(town.tiles[j]?.[i])) seen.add(j * W + i); }
    players.forEach(([x, y], n) => {
      assert(seen.has(y * W + x), id);
      for (const [i, j] of players.slice(0, n)) assert(Math.hypot(x - i, y - j) >= 18, `${id}: two starts too close`);
      let taken = 0;
      for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (Math.hypot(i, j) <= 9 && !canBuild(town, x + i, y + j)) taken++;
      assert(taken <= (size === 'small' && water !== 'none' ? 30 : 6), `${id}: ${taken} squares of start ${n} are not clear`);
    });
  }
  assert(!('bases' in generate({ setting: 'openland', bases: 'normal' })));

  const land = generate({ setting: 'openland', seed: 4 }); // flat and empty
  land.tiles = land.tiles.map(r => r.map(() => T.GRASS)); land.openland.heights = land.openland.heights.map(r => r.map(() => 3));
  // A wall in a line, with a gate in it: closed it stops people and sight, open it stops neither.
  assert.equal(build(land, 5, 10, 'wall', { to: [14, 10] }).length, 10);
  assert.equal(build(land, 15, 10, 'gate').length, 4);
  assert.equal(build(land, 19, 10, 'wall', { to: [24, 16] }).length, 12); // corners are filled, so nobody slips through diagonally
  const [gx, gy] = [16, 10], through = () => lineOfSight(land, gx, 6, gx, 14);
  assert(!WALKABLE.has(land.tiles[gy][gx]) && !through(), 'a closed gate lets through');
  assert.equal(update(land, gx, gy, { open: true }).length, 4);
  assert(WALKABLE.has(land.tiles[gy][gx]) && through() && !WALKABLE.has(land.tiles[gy][15]), 'an open gate stops people, or its posts do not');
  update(land, gx, gy, { open: false });
  assert(!WALKABLE.has(land.tiles[gy][gx]));
  assert(!lineOfSight(land, 8, 6, 8, 14), 'saw through a wall');
  // Over sandbags and through a fence you can see, also on high ground.
  build(land, 30, 10, 'sandbags'); build(land, 34, 10, 'fence');
  assert(lineOfSight(land, 30, 8, 30, 12) && lineOfSight(land, 34, 8, 34, 12), 'no view over sandbags or through a fence');
  // Progress and capture change the entry and nothing on the map.
  build(land, 30, 20, 'refinery', { stage: 0, team: 1 });
  const site = land.placed.at(-1), tiles = JSON.stringify(land.tiles);
  assert.equal(update(land, 31, 21, { stage: .5, team: 2 }).length, site.w * site.h);
  assert.deepEqual([site.stage, site.team, JSON.stringify(land.tiles)], [.5, 2, tiles]);
  assert.deepEqual(update(land, 1, 1, { stage: 1 }), [], 'nothing stands there');
  assert.throws(() => build(land, 1, 1, 'castle'), /barracks/); assert.throws(() => build(land, 1, 1, 'tent', { style: 'baroque' }), /modern/);
  for (const odd of [[NaN, 1], [-1, 1], [1e4, 1], [1.5, 1]]) assert.deepEqual(build(land, ...odd, 'tent'), []);
  for (const turn of [-1, 4, 7]) assert.deepEqual(buildSize('barracks', turn), buildSize('barracks', (turn + 4) % 4), 'turns go round');
  // The same calls give the same map: that is how a game saves.
  const again = () => { const t = generate({ setting: 'openland', seed: 9 }); for (let i = 0; i < 40; i++) build(t, i * 7 % t.width, i * 11 % t.height, kinds[i % 9], { seed: i, turn: i % 4 }); destroy(t, t.placed[0].x, t.placed[0].y); return JSON.stringify(t); };
  assert.equal(again(), again());

  // Doors: nothing goes in front of one, a building does not fit where it could not be entered, and canBuild with a kind says what build() does.
  for (const kind of kinds) for (let turn = 0; turn < 4; turn++) {
    const lot = { ...land, tiles: land.tiles.map(r => r.map(() => T.GRASS)), placed: undefined, pads: undefined };
    assert(canBuild(lot, 20, 15, kind, turn) && build(lot, 20, 15, kind, { turn }).length);
    const { door, exit } = lot.placed[0];
    if (!door) continue;
    assert.equal(Math.abs(door[0] - exit[0]) + Math.abs(door[1] - exit[1]), 1);
    if (lot.tiles[exit[1]][exit[0]] !== T.GRASS) continue; // it opens to its own yard
    assert(!canBuild(lot, ...exit) && !canBuild(lot, ...exit, 'wall') && !build(lot, ...exit, 'turret').length, `${kind} ${turn}: door blocked`);
    destroy(lot, 20, 15);
    assert(canBuild(lot, ...exit), 'a wreck needs no way in');
    destroy(lot, 20, 15, 'bulldoze');
    lot.tiles[exit[1]][exit[0]] = T.CLIFF;
    assert(!canBuild(lot, 20, 15, kind, turn) && !build(lot, 20, 15, kind, { turn }).length, `${kind} ${turn}: opens against a cliff`);
    assert(canBuild(lot, 20, 15, ...buildSize(kind, turn)));
  }

  // How they look: all in known materials, inside their squares, and nothing at body height where the map says one can walk.
  // They are built with the town's own walls and roofs, so this takes all the scripts of the page.
  const fs = require('fs'), view = fs.readFileSync('public/view3d.js', 'utf8'), page = [...fs.readFileSync('public/index.html', 'utf8').matchAll(/<script src="([\w.]+\.js)"/g)].map(m => m[1]).filter(f => f !== 'walk.js');
  const { drawer, swaps, drawn } = Function('window', page.map(f => fs.readFileSync(`public/${f}`, 'utf8')).join('\n') + '\nreturn { drawer: buildings, swaps: SWAPS, drawn: DRAWN }')(globalThis), scale = Function(view.slice(view.indexOf('const SCALE ='), view.indexOf('// In the drawn eras')) + 'return SCALE')();
  const flats = ['paint', 'glass', 'lamp', 'glow', 'fire', 'smoke'], shapes = { barrel: 1, dome: 1, cone: 1, leaves: 1, spire: 1, wheel: 1 };
  class Shade { // what is used of a colour of three.js
    constructor(t) { Object.assign(this, { isColor: true }, typeof t === 'string' ? Object.fromEntries([...'rgb'].map((c, i) => [c, parseInt(t.slice(1 + i * 2, 3 + i * 2), 16) / 255])) : { r: t.r, g: t.g, b: t.b }); }
    multiplyScalar(v) { this.r *= v; this.g *= v; this.b *= v; return this; }
    lerp(t, v) { for (const c of 'rgb') this[c] += (t[c] - this[c]) * v; return this; }
  }
  const painted = t => Array.isArray(t) ? t.every(painted) : t?.isColor ? [t.r, t.g, t.b].every(v => v >= 0 && v < 16) : /^#[0-9a-f]{6}$/i.test(t);
  let looks = 0;
  for (const [nth, era] of ['modern', 'comic', 'toon', 'cel', ...Object.keys(EVERY).filter(e => !['modern', 'comic', 'toon', 'cel'].includes(e))].entries()) for (const kind of [...kinds, 'bridge']) for (const style of STYLES) for (let n = 0; n < 24; n += nth < 4 ? 1 : 5) {
    const turn = n % 4, how = { turn, style, seed: n >> 2, team: n % 3 ? n : null, stage: [1, 1, 1, .5, 0, 1][n >> 2] }, id = `${era} ${style} ${kind} ${JSON.stringify(how)}`;
    const lot = { ...land, era, tiles: land.tiles.map(r => r.map(() => T.GRASS)), placed: undefined, pads: undefined };
    const over = kind === 'bridge', floor = over ? 0 : 3; // the ground lies at 3, a deck at 0
    if (over) { lot.openland = { heights: land.openland.heights.map(r => r.map(() => -.1)) }; lot.tiles = lot.tiles.map((r, y) => r.map((_, x) => (turn % 2 ? x > 17 && x < 23 : y > 12 && y < 18) ? T.WATER : T.GRASS)); }
    build(lot, 20, 15, kind, how);
    const b = lot.placed[0];
    if (kind === 'gate' && n % 2) update(lot, 20, 15, { open: true });
    if (n >> 2 === 5 && !over) destroy(lot, 20, 15); // of a bridge nothing is left
    let parts = 0;
    const point = (mat, tint, p) => {
      parts++;
      const tiles = [].concat(swaps[era]?.[mat] || mat); // the mesh builder exchanges some photos for drawn tiles
      assert(tiles.every(m => flats.includes(m) || scale[m] && (drawn[era] ? m.startsWith(drawn[era] + '_') : !/^[cte]_/.test(m))), `${id}: material ${mat}`);
      assert(painted(tint) && !(mat === 'paint' && tint.r > 1.5), `${id}: colour ${JSON.stringify(tint)}`);
      const [x, y, z] = k.warp ? k.warp(p) : p, out = mat === 'smoke' ? 4 : 1.1;
      assert(x > b.x - out && x < b.x + b.w + out && z > b.y - out && z < b.y + b.h + out && y > floor - 1.5 && y < floor + 11, `${id}: ${mat} at ${x},${y},${z}`);
      if (b.stage === 1 && !b.ruined && y > floor + .3 && y < floor + 1.7 && [T.FLOOR, T.ROAD, T.BRIDGE].includes(lot.tiles[Math.floor(z)]?.[Math.floor(x)]) && Math.min(x % 1, 1 - x % 1, z % 1, 1 - z % 1) > .12) assert.fail(`${id}: ${mat} in the way at ${x.toFixed(2)},${z.toFixed(2)}`);
    };
    const names = [], k = { Color: Shade, part: () => true, puff: 1, low: n % 2 === 0, night: n % 5 === 0, warp: null, tri: (m, t, ...p) => p.forEach(q => point(m, t, q)), panel: (m, t, ...p) => p.slice(0, 4).forEach(q => point(m, t, q)), quad: (m, t, ...p) => p.forEach(q => point(m, t, q)), tube: (m, t, p, q) => { point(m, t, p); point(m, t, q); },
      box: (m, t, x, y, z, w, h, d) => { assert(w > 0 && h > 0 && d > 0, `${id}: a box without a size`); for (const i of [-.5, .5]) for (const j of [0, 1]) for (const l of [-.5, .5]) point(m, t, [x + i * w, y + j * h, z + l * d]); },
      shape: (m, t, g, x, y, z, w, h, d) => { assert(g && w > 0 && h > 0 && d > 0, id); for (const i of [-.5, .5]) for (const l of [-.5, .5]) point(m, t, [x + i * w * .7, y, z + l * d * .7]); } };
    drawer.draw(k, shapes, lot, b, names);
    assert(parts > 8 && k.warp === null, id);
    for (const s of names) { // a name hangs over the door, in front of the building
      const [x, z] = s.at(s.door, .2), [[dx, dy], [ex, ey]] = [b.door, b.exit], out = (x - dx - .5) * (ex - dx) + (z - dy - .5) * (ey - dy);
      assert(s.name && Math.abs((x - dx - .5) * (ey - dy) + (z - dy - .5) * (ex - dx)) < 1.2 && out > -1 && out < 1.2 && s.y > floor + 1 && s.y < floor + 7, `${id}: the name ${s.name} at ${x},${s.y},${z}`);
    }
    looks++;
  }
  // Without a style they look like the town they stand in: no two eras build alike.
  const built = {};
  for (const era in EVERY) {
    const lot = { ...land, era, tiles: land.tiles.map(r => r.map(() => T.GRASS)), placed: undefined, pads: undefined }, used = new Set(), note = (m, t) => used.add(m + JSON.stringify(t));
    for (const kind of ['house', 'school', 'warehouse', 'barracks']) { build(lot, 20, 15, kind, { team: 1 }); drawer.draw({ Color: Shade, part: () => true, puff: 1, warp: null, tri: note, quad: note, panel: note, tube: note, box: note, shape: note }, shapes, lot, lot.placed[0], []); destroy(lot, 20, 15, 'bulldoze'); }
    built[era] = [...used].sort().join();
  }
  const first = {};
  for (const era in built) { assert(!first[built[era]], `${era} builds like ${first[built[era]]}`); first[built[era]] = era; }
  // A walk starts on free ground, also when something was built where it used to start.
  for (const ask of [{ setting: 'openland', bases: 'large' }, { setting: 'forest' }, { setting: 'battlefield' }]) {
    const walk = require('./public/walk.js'), town = generate({ ...ask, seed: 6 }), was = walk.spawn(town, true), [x, y] = [was.x, was.z].map(Math.floor);
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) build(town, x + i, y + j, 'wall');
    const now = walk.spawn(town, true);
    assert(walk.free(town, now, now.x, now.z, true) && Math.hypot(now.x - was.x, now.z - was.z) < 9, `${ask.setting}: a walk starts inside a wall`);
    if (town.tiles[y][x] === T.RAMPART) assert(!walk.free(town, was, was.x, was.z, true));
  }
  // Upgrades: another set for any building, another kind for one of the same size. The ground, team and seed stay, and a log repeats it.
  const { record, replay, placedAt } = require('./public/town.js');
  const size = k => BUILDABLE[k].join('/').replace(/D/g, '#'), solid = kinds.filter(k => BUILDABLE[k][0].length > 1);
  let changed = 0;
  for (const kind of solid) for (let turn = 0; turn < 4; turn++) {
    const ask = { setting: 'openland', seed: 1, size: 'small' }, start = () => { const t = generate(ask); t.tiles = t.tiles.map(r => r.map(() => T.GRASS)); t.openland.heights = t.openland.heights.map(r => r.map(() => 0)); return t; };
    const lot = start(), ground = JSON.stringify(lot.tiles), log = [], id = `${kind} ${turn}`;
    record(lot, log, 'build', 20, 15, kind, { turn, style: 'medieval', seed: 5, team: 3 });
    const b = placedAt(lot, 20, 15), tiles = JSON.stringify(lot.tiles);
    for (const style of STYLES) {
      assert.equal(record(lot, log, 'update', 20, 15, { style }).length, b.w * b.h, id);
      assert(b.style === style && b.seed === 5 && b.team === 3 && b.stage === 1 && JSON.stringify(lot.tiles) === tiles, id);
    }
    for (const other of solid) if (other !== kind) {
      const was = JSON.stringify(b), now = record(lot, log, 'update', 20, 15, { kind: other, style: 'steam' });
      if (size(other) !== size(kind)) { assert.deepEqual(now, [], `${id} ${other}`); assert.equal(JSON.stringify(b), was, `${id} ${other}: half an upgrade`); continue; }
      const fresh = start(); build(fresh, 20, 15, other, { turn, style: 'steam', seed: 5, team: 3 }); changed++;
      assert.deepEqual([now.length, { ...b }, lot.tiles], [b.w * b.h, { ...placedAt(fresh, 20, 15) }, fresh.tiles], `${id} ${other}: not the same as a new one`);
      record(lot, log, 'update', 20, 15, { kind });
      // The new door needs a way out. If something stands there, all stays as it was.
      const [ex, ey] = placedAt(fresh, 20, 15).exit, full = start(); build(full, 20, 15, kind, { turn });
      if (String(placedAt(full, 20, 15).exit) !== String([ex, ey])) { build(full, ex, ey, 'wall'); const before = JSON.stringify(full.placed); assert.deepEqual(update(full, 20, 15, { kind: other, style: 'old' }), [], id); assert.equal(JSON.stringify(full.placed), before); }
    }
    const copy = start(); replay(copy, log); assert.equal(JSON.stringify(copy), JSON.stringify(lot), `${id}: the log gives another map`);
    destroy(lot, 20, 15); assert.deepEqual(update(lot, 20, 15, { style: 'modern' }), [], 'a wreck was upgraded');
    destroy(lot, 20, 15, 'bulldoze'); assert.equal(JSON.stringify(lot.tiles), ground, id);
  }
  assert(changed >= 4 * (6 * 5 + 2 + 2), `only ${changed} kinds changed into another`);
  { const lot = generate({ setting: 'openland', seed: 6, bases: 'large' }), [x, y] = lot.players[0]; build(lot, x, y, 'wall'); assert.deepEqual(update(lot, x, y, { kind: 'road' }), []); assert.equal(update(lot, x, y, { style: 'victorian' }).length, 1);
    assert.throws(() => update(lot, x, y, { style: 'gothic' }), /medieval/); assert.throws(() => update(lot, x, y, { kind: 'castle' }), /keep/); }
  // What the documents say about them: every kind with its size, and an example that runs as printed.
  for (const doc of ['docs/BUILDING-BOOK.md', 'docs/MAP-FORMAT.md']) {
    const said = {};
    for (const [, names, sizes] of fs.readFileSync(doc, 'utf8').matchAll(/^\| ((?:`\w+`(?:, )?)+) \| (\d+ x \d+(?:, \d+ x \d+)*) \|/gm))
      names.match(/\w+/g).forEach((k, n) => { const all = sizes.split(', '); said[k] = all[n] || all[0]; });
    assert.deepEqual(said, Object.fromEntries(Object.keys(said).map(k => [k, buildSize(k).join(' x ')])), `${doc}: wrong size`);
    assert.deepEqual(Object.keys(said).sort(), Object.keys(BUILDABLE).sort(), `${doc}: a kind is missing`);
  }
  new Function('require', fs.readFileSync('AGENTS.md', 'utf8').match(/```js\r?\n\/\/ runnable\r?\n([\s\S]*?)```/)[1])(file => require(require('path').resolve(file)));
  console.log(`ok: ${put} buildings placed, ${looks} looks drawn`);
}

// Odd input: a wrong name is reported, a sight check always ends, and what was destroyed is not left in any list.
{
  const { build, update, destroy, groundHeight, placedAt, isConnected, record, replay } = require('./public/town.js');
  for (const [key, bad, good] of [['setting', 'twon', /downtown/], ['era', 'mediaeval', /medieval/], ['density', 'huge', /medium/], ['civic', ['polise'], /police/]])
    assert.throws(() => generate({ [key]: bad }), e => String(bad) && e.message.includes(`generate: ${key} ${bad}`) && good.test(e.message), `${key} ${bad}`);
  for (const civic of ['auto', [], ['church', 'police']]) generate({ civic, seed: 2 });

  const flat = generate({ seed: 6 }), open = generate({ setting: 'openland', seed: 6 });
  for (const town of [flat, open]) {
    const { width: W, height: H } = town;
    for (const [ax, ay, bx, by] of [[10.5, 4, 12, 4], [10.2, 4.7, 20.9, 9.1], [3, 3.5, 3, 20.25]])
      assert.equal(lineOfSight(town, ax, ay, bx, by), lineOfSight(town, ...[ax, ay, bx, by].map(Math.floor)), 'a position inside a square counts as that square');
    for (const off of [[-1, 5], [W, 5], [5, -1], [5, H], [NaN, 5], [5, undefined], [Infinity, 5]]) assert(!lineOfSight(town, 5, 5, ...off) && !lineOfSight(town, ...off, 5, 5), `saw ${off}, which is not on the map`);
  }
  const { width: W, height: H, openland: { heights: h } } = open;
  for (const [x, y, u, v] of [[W, 0, W, 0], [0, H, 0, H], [W, H, W, H], [-2, 3, 0, 3], [4, -1, 4, 0], [W + 5, 7, W, 7]]) assert(Math.abs(groundHeight(open, x, y) - h[v][u]) < 1e-9, `height at ${x},${y}`);

  // Destroyed sandbags leave the list that the 2D map draws, one by one.
  const field = generate({ setting: 'battlefield', seed: 6 }), bags = field.battlefield.sandbags, count = bags.length;
  const [[ax, ay], [bx, by]] = [bags[0], bags.at(-1)].map(b => [...b]);
  destroy(field, ax, ay, 'blast'); destroy(field, bx, by, 'bulldoze');
  assert.equal(bags.length, count - 2);
  assert(!bags.some(([x, y]) => field.tiles[y][x] !== T.COVER), 'a destroyed sandbag is still in the list');

  // A gate opens once it is finished, progress stays between 0 and 1, and a call that asks for nothing does nothing.
  const lot = generate({ setting: 'openland', seed: 4 });
  lot.tiles = lot.tiles.map(r => r.map(() => T.GRASS)); lot.openland.heights = lot.openland.heights.map(r => r.map(() => 0));
  build(lot, 10, 10, 'gate', { stage: .4 });
  assert.deepEqual(update(lot, 11, 10, { open: true }), [], 'an unfinished gate opened');
  assert(!lot.placed[0].open && !WALKABLE.has(lot.tiles[10][11]));
  assert.equal(update(lot, 11, 10, { stage: 7, open: true }).length, 4);
  assert(lot.placed[0].stage === 1 && lot.placed[0].open && WALKABLE.has(lot.tiles[10][11]));
  update(lot, 11, 10, { open: false, stage: -3 });
  assert.equal(lot.placed[0].stage, 0);
  build(lot, 20, 10, 'tent', { stage: 4 });
  assert.equal(placedAt(lot, 20, 10).stage, 1);
  assert.deepEqual([update(lot, 20, 10), update(lot, 20, 10, {}), update(lot, 20, 10, { open: true })], [[], [], []], 'nothing was asked, or it is no gate');
  // Can you still get there? Off the map, inside a wall and behind a closed gate you cannot.
  const yard = generate({ setting: 'openland', seed: 4 });
  yard.tiles = yard.tiles.map(r => r.map(() => T.GRASS)); yard.openland.heights = yard.openland.heights.map(r => r.map(() => 0));
  const inside = [22, 22], outside = [5, 5], way = () => isConnected(yard, inside, outside);
  assert(way() && isConnected(yard, inside, inside));
  for (const [x, y, to] of [[18, 18, [26, 18]], [26, 19, [26, 26]], [25, 26, [18, 26]], [18, 25, [18, 23]]]) build(yard, x, y, 'wall', { to });
  assert(way(), 'a gap in a wall was missed');
  build(yard, 18, 19, 'gate', { turn: 1 });
  assert(!way() && !isConnected(yard, outside, inside), 'got through a wall');
  update(yard, 18, 20, { open: true });
  assert(way(), 'an open gate is a way in');
  update(yard, 18, 20, { open: false });
  destroy(yard, 22, 18, 'blast');
  assert(way(), 'a breach is a way in');
  assert(!isConnected(yard, [18, 24], outside) && !isConnected(yard, [-1, 3], outside) && !isConnected(yard, outside, [3, 1e4]) && !isConnected(yard, [NaN, 1], outside));
  for (const seed of [1, 2, 3]) { const town = generate({ setting: 'openland', seed, water: 'river' }); for (const p of town.players) assert(isConnected(town, town.players[0], p)); }

  // In and out of a trench only over its ramps, and up a tower only by its stairs.
  for (const seed of [2, 5]) {
    const war = generate({ setting: 'battlefield', seed }), { trenches, towers } = war.battlefield, [start] = war.players, key = Object.keys(trenches).map(Number), low = key.find(i => trenches[i].every(c => c < -.8)), pit = [low % war.width, Math.floor(low / war.width)];
    const { x, y, stairs } = towers[0], deck = [x + 1, y + 1];
    assert(isConnected(war, start, pit) && isConnected(war, start, deck));
    for (const i of key) if (Math.max(...trenches[i]) > -.1) war.tiles[Math.floor(i / war.width)][i % war.width] = T.RAMPART;
    assert(!isConnected(war, start, pit), 'climbed out of a trench');
    for (let i = stairs.x; i < stairs.x + stairs.w; i++) war.tiles[stairs.y][i] = T.RAMPART;
    assert(!isConnected(war, start, deck), 'climbed a tower');
  }

  // What happened, written down and played again.
  const options = { setting: 'openland', seed: 9, bases: 'large' }, town = generate(options), log = [], [px, py] = town.players[0];
  assert.equal(record(town, log, 'build', px, py, 'tent', { team: 2 }).length, 12);
  assert.deepEqual(record(town, log, 'build', px, py, 'tent'), []); // no room: not written down
  record(town, log, 'update', px, py, { stage: .5 }); record(town, log, 'destroy', px, py, 'blast');
  assert.equal(log.length, 3);
  const again = generate(options), squares = replay(again, JSON.parse(JSON.stringify(log)));
  assert.equal(JSON.stringify(again), JSON.stringify(town));
  assert.equal(new Set(squares.map(String)).size, 12);
  assert.throws(() => record(town, log, 'explode', 1, 1), /build, update, destroy/); assert.throws(() => replay(town, [['constructor']]), /build, update, destroy/);
  console.log('ok: odd input');
}

// Roads and bridges: a bridge goes from land to land or not at all, and the water comes back when it is lost.
{
  const { build, update, canBuild, destroy, groundHeight, isConnected, record, replay, placedAt } = require('./public/town.js');
  const walk = require('./public/walk.js');
  const river = (deep, shallow = 0, at = 10) => { // it runs from west to east
    const t = generate({ setting: 'openland', seed: 4 });
    t.tiles = t.tiles.map((r, y) => r.map(() => y >= at && y < at + deep ? T.WATER : y >= at + deep && y < at + deep + shallow ? T.FORD : T.GRASS));
    t.openland.heights = t.openland.heights.map((r, y) => r.map(() => y > at && y < at + deep + shallow ? -.8 : -.1));
    return t;
  };
  const grid = t => t.tiles.map(r => r.join('')).join();
  { // every square of the water gives the same bridge
    for (const y of [10, 12, 14]) for (const turn of [0, 2]) {
      const t = river(4, 1), plain = grid(t);
      assert(canBuild(t, 20, y, 'bridge', turn) && !canBuild(t, 20, y, 'bridge', 1) && !build(t, 20, y, 'bridge', { turn: 1 }).length);
      assert.deepEqual(build(t, 20, y, 'bridge', { turn, team: 3 }), [10, 11, 12, 13, 14].map(j => [20, j]));
      const b = placedAt(t, 20, 13);
      assert.deepEqual([b.kind, b.x, b.y, b.w, b.h, b.team, b.over], ['bridge', 20, 10, 1, 5, 3, [T.WATER, T.WATER, T.WATER, T.WATER, T.FORD]]);
      assert(t.tiles.slice(10, 15).every(r => r[20] === T.BRIDGE && r[19] !== T.BRIDGE) && groundHeight(t, 20.5, 12.5) === 0);
      assert(!canBuild(t, 20, y, 'bridge', turn), 'a bridge on a bridge');
      assert.equal(destroy(t, 20, 11, y % 4 ? 'blast' : 'bulldoze').length, 5);
      assert.equal(grid(t), plain, 'the water did not come back'); assert(!t.placed.length && !Object.keys(t.pads).length && groundHeight(t, 20.5, 12.5) < -.5);
    }
    const t = river(4), way = () => isConnected(t, [20, 5], [20, 20]);
    assert(!way()); assert.equal(build(t, 20, 11, 'bridge', { stage: .4 }).length, 4);
    assert(!way() && t.tiles[11][20] === T.WATER, 'crossed a bridge that is not finished'); assert(!canBuild(t, 20, 11, 'bridge') && !canBuild(t, 20, 11, 'bridge', 1), 'two bridges in one place');
    assert.equal(update(t, 20, 12, { stage: 1 }).length, 4); assert(way(), 'no way over the bridge');
    assert.equal(update(t, 20, 12, { team: 5 }).length, 4); assert(way());
    build(t, 21, 11, 'bridge'); assert.equal(t.placed.length, 2); // side by side, wide enough for a tank
    destroy(t, 20, 12, 'blast'); assert(way(), 'the other one still stands'); destroy(t, 21, 12, 'blast'); assert(!way());
    build(t, 20, 11, 'bridge', { stage: .4 }); assert.equal(destroy(t, 20, 11, 'blast').length, 4); assert(!t.placed.length); // also before it is finished
  }
  // As long as twelve squares. No land, a tree, a wall or a ledge at the end: nothing at all.
  assert.equal(build(river(12), 20, 11, 'bridge').length, 12); assert.deepEqual(build(river(13), 20, 11, 'bridge'), []);
  assert.deepEqual(build(river(4, 0, 0), 20, 1, 'bridge'), [], 'over the edge of the map');
  for (const put of [t => t.tiles[14][20] = T.TREE, t => t.tiles[9][20] = T.CLIFF, t => build(t, 20, 14, 'wall'), t => t.openland.heights.forEach((r, y) => y > 13 && r.fill(1))]) {
    const t = river(4); put(t); const was = JSON.stringify(t);
    assert.deepEqual(build(t, 20, 11, 'bridge'), []); assert.equal(JSON.stringify(t), was, 'half a bridge');
  }
  for (const odd of [[NaN, 11], [20.5, 11], [-1, 11], [20, 1e4], [20, 5]]) assert.deepEqual(build(river(4), ...odd, 'bridge'), []);

  // On real maps: one can walk over every one of them, step by step, and nothing is left when it is gone.
  let built = 0;
  for (const o of [{ setting: 'openland', water: 'river' }, { setting: 'openland', water: 'lake', hills: 'hilly' }, { setting: 'openland', water: 'river', terrain: 'alien', size: 'vast' }, { setting: 'battlefield', water: 'river' }, { setting: 'battlefield', water: 'canals' }, { setting: 'town', water: 'river' }, { setting: 'city', water: 'canals' }, { setting: 'street', water: 'river' }, { setting: 'harbor' }]) for (const seed of [1, 2, 3]) {
    const t = generate({ seed, ...o }), plain = JSON.stringify(t);
    for (let y = 0; y < t.height; y++) for (let x = y % 7; x < t.width; x += 7) for (const turn of [0, 1]) {
      if (![T.WATER, T.FORD].includes(t.tiles[y][x])) continue;
      const room = canBuild(t, x, y, 'bridge', turn), squares = build(t, x, y, 'bridge', { turn }), id = `${JSON.stringify(o)} seed ${seed} at ${x},${y} turn ${turn}`;
      assert.equal(squares.length > 0, room, id);
      if (!room) continue;
      built++;
      const [dx, dy] = turn ? [1, 0] : [0, 1], ends = [[squares[0][0] - dx, squares[0][1] - dy], [squares.at(-1)[0] + dx, squares.at(-1)[1] + dy]];
      assert(squares.length <= 12 && isConnected(t, ...ends), id); assert(!t.harbor || squares.every(([, j]) => j < t.harbor.shore), id);
      for (let i = ends[0][0], j = ends[0][1], last; i <= ends[1][0] && j <= ends[1][1]; i += dx * .05, j += dy * .05) { const h = groundHeight(t, i + .5, j + .5); assert(!(Math.abs(h - last) > .32), `${id}: a step of ${h - last}`); last = h; }
      if (built % 5 === 0) { // and in Walk mode, with nothing to bump into on the way
        const at = { x: ends[0][0] + .5, z: ends[0][1] + .5, height: groundHeight(t, ends[0][0] + .5, ends[0][1] + .5) }, goal = turn ? ends[1][0] + .5 : ends[1][1] + .5;
        for (let n = 0; n < 400 && (turn ? at.x : at.z) < goal; n++) walk.move(t, at, at.x + dx * .05, at.z + dy * .05, true);
        assert((turn ? at.x : at.z) >= goal, `${id}: stuck at ${at.x},${at.z}`);
      }
      destroy(t, x, y, 'bulldoze');
    }
    if (!t.placed) continue;
    delete t.placed; delete t.pads; delete t.before; assert.equal(JSON.stringify(t), plain);
  }
  assert(built > 300, `only ${built} bridges`);

  // One of the map's own bridges is mended the same way.
  const own = generate({ setting: 'town', seed: 1, water: 'river' }), hole = own.tiles.flatMap((r, y) => r.map((v, x) => [x, y])).find(([x, y]) => [0, 1, -1].every(i => own.tiles[y][x + i] === T.BRIDGE));
  destroy(own, ...hole, 'blast'); assert.equal(own.tiles[hole[1]][hole[0]], T.WATER);
  assert.deepEqual(build(own, ...hole, 'bridge', { turn: 1 }), [hole]); assert.equal(own.tiles[hole[1]][hole[0]], T.BRIDGE);

  // Roads: on grass, up a slope and up to a door. A line skips what is taken. A crater between them is grass again when it is filled.
  const land = river(4), log = [], call = (...a) => record(land, log, ...a);
  land.openland.heights = land.openland.heights.map((r, y) => r.map((h, x) => y > 20 ? Math.max(0, x - 30) * .3 : h));
  assert.equal(call('build', 10, 18, 'tent', {}).length, 12);
  assert.deepEqual(land.placed[0].exit, [11, 22]);
  assert(!canBuild(land, 11, 22, 'wall') && canBuild(land, 11, 22, 'road'));
  assert.equal(call('build', 11, 22, 'road', { to: [40, 22] }).length, 30); assert(land.tiles[22].slice(11, 41).every(v => v === T.ROAD));
  assert(groundHeight(land, 40.5, 22.5) > 2.9 && isConnected(land, [11, 22], [40, 22]), 'the road is not on the slope');
  assert.equal(call('build', 5, 6, 'road', { to: [5, 18] }).length, 9); // not over water
  assert(!canBuild(land, 11, 22, 'road') && !canBuild(land, 12, 22, 2, 2) && !canBuild(land, 5, 11, 'road'));
  assert.equal(call('destroy', 20, 22, 'blast').length, 1); assert(WALKABLE.has(land.tiles[22][20]) && land.tiles[22][20] !== T.ROAD); call('destroy', 20, 22, 'bulldoze'); assert.equal(land.tiles[22][20], T.GRASS);
  call('build', 5, 11, 'bridge', {}); call('destroy', 5, 12, 'blast'); call('build', 5, 12, 'bridge', { style: 'old' });
  const again = river(4); again.openland.heights = JSON.parse(JSON.stringify(land.openland.heights)); replay(again, JSON.parse(JSON.stringify(log))); assert.equal(JSON.stringify(again), JSON.stringify(land), 'a saved game differs');
  const town = generate({ setting: 'town', seed: 3 }); town.tiles = town.tiles.map(r => r.map(() => T.GRASS)); town.buildings = [];
  build(town, 10, 10, 'road', { to: [14, 10] }); destroy(town, 12, 10, 'bulldoze'); destroy(town, 12, 10, 'blast'); destroy(town, 12, 10, 'bulldoze'); assert.equal(town.tiles[10][12], T.GRASS, 'a road nobody built');
  { // no bridge ends on another one that was built: a hit on that would leave it over the water
    const t = generate({ setting: 'openland', seed: 1, water: 'river' });
    assert(build(t, 36, 2, 'bridge').length && !canBuild(t, 37, 3, 'bridge', 1));
    destroy(t, 36, 2, 'blast');
  }
  let holes = 0; // every square of the map's own bridges can be mended, also twice, and beside one that was mended before
  for (const setting of ['rural', 'town', 'battlefield', 'camp', 'base', 'city']) for (const water of ['river', 'canals', 'lake']) for (let seed = 1; seed <= 6; seed++) {
    const t = generate({ setting, seed, water }), was = JSON.stringify(t.tiles), own = t.tiles.flatMap((r, y) => r.map((v, x) => [x, y, v])).filter(([, , v]) => v === T.BRIDGE);
    for (const round of [1, 2]) for (const [x, y] of own) {
      destroy(t, x, y, 'blast');
      const turn = [0, 1].find(n => canBuild(t, x, y, 'bridge', n));
      assert(turn !== undefined, `${setting} ${water} seed ${seed}: the hole at ${x},${y} cannot be mended`);
      build(t, x, y, 'bridge', { turn }); holes++;
    }
    assert.strictEqual(JSON.stringify(t.tiles), was, `${setting} ${water} seed ${seed}`);
  }
  for (const [setting, water, seed] of [['town', 'lake', 1], ['town', 'river', 2], ['battlefield', 'river', 7]]) { // or all of them at once
    const t = generate({ setting, seed, water, size: 'large' }), was = JSON.stringify(t.tiles), own = t.tiles.flatMap((r, y) => r.map((v, x) => [x, y, v])).filter(([, , v]) => v === T.BRIDGE);
    for (const [x, y] of own) destroy(t, x, y, 'blast');
    for (let left = 9; left; left--) for (const [x, y] of own) for (const turn of [0, 1]) if (t.tiles[y][x] === T.WATER) build(t, x, y, 'bridge', { turn });
    assert(own.length > 5 && JSON.stringify(t.tiles) === was, `${setting} ${water}: a bridge that was gone did not come back`);
  }
  assert(holes > 500, holes);
  { const t = generate({ setting: 'openland', seed: 6, bases: 'large' }), [x, y] = t.players[0]; build(t, x, y, 'wall', { stage: NaN }); assert.strictEqual(placedAt(t, x, y).stage, 0); update(t, x, y, { stage: NaN }); assert.strictEqual(placedAt(t, x, y).stage, 0); }
  console.log(`ok: roads, and ${built} bridges`);
}

// Sight over buildings: from high ground one sees over a tent, but not over a keep, and only when a game asks for it.
{
  const { build, buildSize } = require('./public/town.js'), over = { over: true };
  const yard = () => { // a valley between two hills, 4 high
    const t = generate({ setting: 'openland', seed: 4 });
    t.tiles = t.tiles.map(r => r.map(() => T.GRASS)); t.openland.heights = t.openland.heights.map(r => r.map((_, x) => x < 10 || x > 30 ? 4 : 0));
    return t;
  };
  const y = 21, sees = (kind, from, to, options) => { const t = yard(); assert(build(t, 20 - (buildSize(kind)[0] >> 1), y, kind).length); // its back row lies in the way
    const there = lineOfSight(t, from, y, to, y, options); assert.equal(lineOfSight(t, to, y, from, y, options), there, 'not the same both ways'); return there; };
  for (const kind of ['tent', 'barracks', 'motorpool', 'factory', 'turret', 'wall']) {
    assert(!sees(kind, 5, 35), `${kind}: seen over without asking`); assert(!sees(kind, 5, 35, {}));
    assert(sees(kind, 5, 35, over), `${kind} hides what is on the other hill`);
    assert(!sees(kind, 12, 28, over), `${kind}: seen over from the valley`);
  }
  assert(!sees('keep', 5, 35, over) && !sees('tower', 5, 35, over), 'seen over a tower');
  assert(sees('tent', 5, 29, over) && !sees('tent', 5, 22, over), 'right behind it one is hidden, further away not');
  for (const [tile, high] of [[T.TREE, 7], [T.RAMPART, 6.4]]) for (const rise of [-1, 1]) { // nobody knows how tall one tree is, so as tall as they get
    const t = yard(); t.openland.heights = t.openland.heights.map(r => r.map(h => h && high - .72 + rise * .2)); t.tiles[21][20] = tile;
    assert.equal(lineOfSight(t, 5, 21, 35, 21, over), rise > 0); assert(!lineOfSight(t, 5, 21, 35, 21));
  }
  // It only ever adds to what one sees, and on flat ground it changes nothing.
  let more = 0;
  for (const o of [{ setting: 'battlefield' }, { setting: 'forest' }, { setting: 'jungle' }, { setting: 'openland', hills: 'hilly' }, { setting: 'openland' }, { setting: 'town' }, { setting: 'street' }]) for (const seed of [1, 2]) {
    const t = generate({ seed, ...o }), r = n => { const v = Math.sin(seed * 12.9 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let n = 0; n < 6000; n++) {
      const p = [Math.floor(r(n) * t.width), Math.floor(r(n + .3) * t.height), Math.floor(r(n + .5) * t.width), Math.floor(r(n + .7) * t.height)], plain = lineOfSight(t, ...p), high = lineOfSight(t, ...p, over);
      assert(high || !plain); assert.equal(high, lineOfSight(t, p[2], p[3], p[0], p[1], over));
      if (high !== plain) { more++; assert(t.battlefield || t.wilderness || t.openland); }
    }
  }
  assert(more > 50);
  console.log('ok: sight over buildings');
}

// Battlefield: traverse the actual slopes, including the turns and all six ramps.
{
  const { groundHeight } = require('./public/town');
  for (let seed=0; seed<200; seed++) { // the largest size keeps the hills out of every firing slit
    const town = generate({setting:'battlefield', size:'massive', seed});
    for (const {kind,y:top,door:[x,y]} of town.buildings) if (kind==='pillbox') {
      const dir = y===top ? 1 : -1;
      assert(lineOfSight(town,x,y-dir,x,y+5*dir), `massive battlefield ${seed}: a pillbox cannot see out`);
    }
  }
  for (const size in SIZE_AREA) for (const density in DENSITY) for (const [seed,terrain] of TERRAINS.entries()) {
    const options = {setting:'battlefield', size, density, terrain, seed, civic:'auto'};
    const town = generate(options), {tiles, width:W, height:H, battlefield:f} = town;
    assert.deepStrictEqual(town,generate(options));
    assert.equal(town.water,'none');
    assert(town.buildings.some(b=>b.ruined && tiles[b.y].includes(T.RUBBLE)));
    const pillboxes = town.buildings.filter(b=>b.kind==='pillbox');
    assert.equal(pillboxes.length%2,0);
    const start = walk.spawn(town,true);
    assert.equal(start.x,pillboxes[0].door[0]+.5);
    for (const b of pillboxes) for (const roofs of [true,false]) {
      const [x,y] = b.door, dir = y===b.y ? 1 : -1;
      const at = {x:x+.5,z:y+.5-3*dir};
      at.height = groundHeight(town,at.x,at.z); // extra pillboxes can back onto a hill
      for (let i=0;i<24;i++) assert(walk.move(town,at,at.x,at.z+.25*dir,roofs));
      assert.equal(tiles[y+4*dir][x],T.COVER);
      assert(!walk.free(town,at,at.x,at.z+.4*dir,roofs));
      assert(lineOfSight(town,x,y-dir,x,y+5*dir)); // through door and front firing slit
      assert(!lineOfSight(town,x+1,y-dir,x+1,y+2*dir)); // solid back wall
      for (let i=0;i<24;i++) assert(walk.move(town,at,at.x,at.z-.25*dir,roofs));
    }
    const ramps = Object.keys(f.trenches).map(Number).filter(i=>Math.max(...f.trenches[i])===0);
    assert.equal(ramps.length,6);
    for (const i of ramps) {
      const x=i%W,y=Math.floor(i/W), [a,b,,d]=f.trenches[i];
      const dx=Math.sign(a-d), dz=Math.sign(a-b);
      const at={x:x+.5-dx,z:y+.5-dz};
      for (const dir of [1,-1]) for (let j=0;j<12;j++)
        assert(walk.move(town,at,at.x+dx*dir/4,at.z+dz*dir/4,true));
      assert(at.height>=0);
    }
    const cx=W>>1, ty=tiles.findIndex(row=>row[cx]===T.PATH);
    const trench = {x:cx+.5,z:ty+.5};
    assert(groundHeight(town,trench.x,trench.z)<-.72);
    assert(!walk.free(town,trench,trench.x,trench.z-.4,true));
    assert(!lineOfSight(town,cx,ty,cx,ty-5));
    assert(lineOfSight(town,cx-2,ty,cx+2,ty));
    const hill=f.hills[0];
    assert(groundHeight(town,hill.x,hill.y)>1);
    assert(!lineOfSight(town,1,hill.y,Math.round(W*.26),hill.y));
    checkWalkRoutes(town,JSON.stringify(options));
  }
  console.log('ok: battlefield hills, trenches, sight and open pillboxes');
}

// One to three pillboxes and towers a side. The seed picks, and a larger map of the same seed never has fewer.
{
  const seen = {};
  for (let seed=0; seed<60; seed++) {
    let last = [1,1];
    for (const size in SIZE_AREA) for (const water of ['none','coast']) {
      const town = generate({setting:'battlefield',size,seed,water}), {tiles,width:W,height:H,buildings,battlefield:f} = town;
      const id = `battlefield posts ${size}/${seed}/${water}`;
      const boxes = buildings.filter(b=>b.kind==='pillbox');
      const count = [boxes,f.towers].map(list=>{
        const south = list.filter(p=>p.y>H/2).length;
        assert.equal(south*2,list.length,`${id}: uneven sides`);
        assert(south>=1 && south<=3,`${id}: ${south} a side`);
        return south;
      });
      count.forEach((n,i)=>assert(n>=last[i],`${id}: fewer than on a smaller map`));
      last = count;
      count.forEach((n,i)=>(seen[size] ||= [new Set(),new Set()])[i].add(n));
      assert.equal(new Set(boxes.map(b=>b.name)).size,boxes.length,`${id}: repeated name`);
      // Whole on the map, with a gap all around. A blocked slot would hide in the tiles.
      const posts = [...boxes,...f.towers];
      for (const [i,p] of posts.entries()) {
        assert(p.x>2 && p.x+p.w<W-2,`${id}: off the edge`);
        for (const q of posts.slice(i+1)) assert(p.x>q.x+q.w || q.x>p.x+p.w || p.y>q.y+q.h || q.y>p.y+p.h,`${id}: posts touch`);
      }
      for (const t of f.towers) for (const r of [t,t.stairs]) for (let y=r.y;y<r.y+r.h;y++) for (let x=r.x;x<r.x+r.w;x++) assert.equal(tiles[y][x],T.PLAZA,id);
      // A sentry anywhere on a deck sees the trench straight ahead, on both sides alike. The deck still hides what is behind it from the ground.
      for (const t of f.towers) for (let x=t.x;x<t.x+3;x++) {
        const ahead = t.stairs.up, trench = [1,2,3,4,5].map(n=>(ahead>0 ? t.y+2 : t.y)+n*ahead).find(y=>tiles[y][x]===T.PATH);
        if (trench) for (let y=t.y;y<t.y+3;y++) assert(lineOfSight(town,x,y,x,trench) && lineOfSight(town,x,trench,x,y),`${id}: blind tower at ${x},${y}`);
        assert(!lineOfSight(town,t.x-1,t.y+1,t.x+3,t.y+1),`${id}: seen through a tower`);
      }
      for (const b of boxes) assert.equal(tiles[b.door[1]][b.door[0]],T.DOOR,id);
      for (const [x,y] of f.sandbags) assert.equal(tiles[y][x],T.COVER,id);
      checkWalkRoutes(town,id);
    }
  }
  assert.deepStrictEqual(Object.values(seen).map(kinds=>kinds.map(s=>[...s].sort().join(''))),[['12','12'],['123','123'],['23','23'],['23','23'],['23','23']]);
  console.log('ok: 1 to 3 pillboxes and towers a side, more on larger maps');
}

// Vary the waterways independently of trench flooding. Walk every tower stair
// and jump both ways across a bank, including when the trench is flooded.
{
  const { groundHeight } = require('./public/town');
  for (const size in SIZE_AREA) for (const water of WATERS) for (const flooding of ['dry','mixed','wet']) {
    const options={setting:'battlefield',size,water,flooding,seed:7};
    const town=generate(options), {tiles,width:W,battlefield:f}=town;
    // Every square with water in it is marked, with its depth: the deep trench floors and the foot of each ramp.
    const wet=Object.keys(f.trenches).filter(i=>Math.min(...f.trenches[i])<-.7 && (flooding==='wet' || (flooding==='mixed' && i>=W*town.height/2)));
    assert.deepStrictEqual(Object.keys(f.wet),wet);
    assert.equal(wet.length>0,flooding!=='dry');
    for (const i of wet) assert.equal(f.wet[i],.22);
    const id=JSON.stringify(options);
    assert.equal(town.water,water);
    assert.equal(f.flooding,flooding);
    assert.equal(tiles.some(r=>r.includes(T.WATER)),water!=='none',id);
    assert.equal(tiles.some(r=>r.includes(T.BRIDGE)),['river','canals'].includes(water),id);
    assert(f.sandbags.length>0);
    for (const [x,y] of f.sandbags) assert(walk.solid(town,x,y,false),id);
    assert.equal(f.towers.length%2,0);
    for (const tower of f.towers) {
      const s=tower.stairs, z=s.up>0?s.y-.5:s.y+s.h+.5;
      const at={x:s.x+.5,z,height:0};
      for (let i=0;i<24;i++) assert(walk.move(town,at,at.x,at.z+s.up/4,true),id);
      assert.equal(at.height,tower.height);
      assert(!walk.free(town,at,at.x+1.4,at.z,true));
      for (let i=0;i<24;i++) assert(walk.move(town,at,at.x,at.z-s.up/4,true),id);
      assert.equal(at.height,groundHeight(town,at.x,z));
      assert.equal(at.z,z);
    }
    const x=(W>>1)-1.5, y=tiles.findLastIndex(r=>r[Math.floor(x)]===T.PATH);
    const at={x,z:y+1.5,height:groundHeight(town,x,y+1.5)};
    assert(!walk.free(town,at,x,y+1.1,true));
    for (const d of [-1,1]) {
      assert(walk.jump(town,at,0,d),id);
      assert(!walk.jump(town,at,0,d),id);
      walk.advanceJump(at,.26);
      assert(at.height>0);
      walk.advanceJump(at,.26);
      assert(!at.jump);
      assert.equal(at.z,y+(d<0 ? .5 : 1.5));
      assert(Math.abs(at.height-groundHeight(town,at.x,at.z))<1e-8);
    }
    checkWalkRoutes(town,id);
  }
  console.log('ok: battlefield jumps, water, sandbags and observation towers');
}

// Factory: traverse both levels, including the same aisle above and below.
for (const size in SIZE_AREA) for (const density in DENSITY) for (const seed of [0,7,19]) {
  const town = generate({setting:'factory', size, density, seed});
  const f = town.factory, [west,east] = f.stairs, mid = f.bay+f.opening/2;
  const at = walk.spawn(town,true);
  function go(axis,target) {
    const start = at[axis], n = Math.ceil(Math.abs(start-target)/.26);
    for (let i=1;i<=n;i++) {
      const pos = start+(target-start)*i/n;
      assert(walk.move(town,at,axis==='x'?pos:at.x,axis==='z'?pos:at.z,true),
        JSON.stringify({size,density,seed,axis,target,at}));
    }
  }
  go('z',west.y+west.h/2);
  assert.equal(at.height,f.height/2);
  go('x',west.x+.25);
  assert(!walk.free(town,at,west.x+.1,at.z,true));
  go('x',west.x+1);
  // Complete the loop at deck height before taking the center span.
  go('z',west.y-1);
  go('x',east.x+1);
  go('z',east.y+east.h+1);
  go('x',west.x+1);
  go('z',mid);
  assert.equal(at.height,f.height);
  go('x',town.width/2);
  go('z',mid+.75);
  assert(!walk.free(town,at,at.x,mid+.95,true));
  go('z',mid);
  go('x',east.x+1);
  go('z',east.y-.5);
  assert.equal(at.height,0);
  go('x',east.x+3);
  go('z',mid);
  go('x',1.5);
  go('x',town.width-1.5);
  assert.equal(at.height,0);
  // Neither a side approach nor the high end lets a floor player mount a flight.
  const side = {x:west.x-.25,z:west.y+2,height:0};
  assert(!walk.free(town,side,side.x+.15,side.z,true));
  const below = {x:west.x+1.5,z:west.y-.25,height:0};
  assert(!walk.free(town,below,below.x,below.z+.15,true));
  for (const [x,y] of [...town.spawns.A,...town.spawns.B])
    assert(!walk.solid(town,x,y,true));
  const occupied = new Set();
  for (const m of [...f.machines,...f.stairs,...f.posts]) {
    for (let x=m.x;x<m.x+(m.w||1);x++) for (let y=m.y;y<m.y+(m.h||1);y++) {
      assert(!occupied.has(y*town.width+x) && walk.solid(town,x,y,true));
      occupied.add(y*town.width+x);
    }
  }
}
console.log('ok: factory stairs, railings, bridge, floor and open loading bays');

// Cargo rectangles match collision and never overlap another load or a gantry support.
function checkFreightYard(town,id) {
  const {tiles,width:W,spawns,players,buildings} = town;
  const site=town.harbor || town.industrial, occupied=new Set();
  function check(x,y,expected) {
    const key=y*town.width+x;
    assert(!occupied.has(key) && town.tiles[y]?.[x]===expected,id+' freight '+x+','+y);
    occupied.add(key);
  }
  for (const {x,y,w} of site.gantries) {
    check(x,y,T.RAMPART);
    check(x+w-1,y,T.RAMPART);
  }
  for (const c of site.cargo) for (let y=c.y; y<c.y+c.h; y++) for (let x=c.x; x<c.x+c.w; x++)
    check(x,y,c.stacked ? T.RAMPART : T.COVER);
  const containers=site.cargo.filter(c=>c.kind==='container');
  if (site.modern) {
    assert(site.gantries.length && containers.length>=6,id);
    assert(containers.every(c=>c.w*c.h===3),id);
  } else assert(!containers.length && !site.gantries.length,id);

  // Loading lanes, building doors and piers must all stay reachable.
  const seen = new Set(), todo = [spawns.A[0]];
  while (todo.length) {
    const [x,y] = todo.pop();
    if (!WALKABLE.has(tiles[y]?.[x]) || seen.has(y*W+x)) continue;
    seen.add(y*W+x);
    todo.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
  }
  for (const [x,y] of [...spawns.B,...players,...buildings.map(b => b.door)]) assert(seen.has(y*W+x),id);
  tiles.forEach((row,y) => row.forEach((t,x) => {
    if (t === T.BRIDGE || t === T.ROAD || t === T.FLOOR || t===T.PLAZA) assert(seen.has(y*W+x), id);
  }));
}
for (const setting of ['industrial','harbor']) {
  const counts=Object.keys(DENSITY).map(density=>{
    const town=generate({setting,era:'modern',density});
    const stacks=town[setting].cargo.filter(c=>c.kind==='container');
    assert(stacks.some(c=>c.w===3) && stacks.some(c=>c.h===3));
    for (const c of stacks) {
      assert.equal(lineOfSight(town,c.x-1,c.y,c.x+1,c.y),!c.stacked);
      assert(walk.blocked(town,c.x+.5,c.y+.5,true));
    }
    return stacks.length;
  });
  assert(counts[0]<counts[1] && counts[1]<counts[2],setting+' freight density');
}

{
  let checked=0;
  for (const era in ERAS) for (const size in SIZE_AREA) for (const density in DENSITY)
    for (const type of TYPES) for (const condition of ['intact','wartorn']) {
      const options={setting:'industrial',seed:checked++,era,size,density,type,condition,terrain:TERRAINS[checked%3],water:'river',civic:'auto'};
      const town=generate(options), {industrial:site,tiles,buildings}=town;
      const id=JSON.stringify(options);
      assert.deepStrictEqual(town,generate(options),id);
      assert.equal(town.water,'none');
      assert(site.tanks.length && site.vehicles.length && buildings.some(b=>b.kind==='factory') && buildings.some(b=>b.kind==='warehouse'),id);
      checkFreightYard(town,id);
      if (type==='walled') assert.equal(tiles[2][2],T.RAMPART,id);
      for (const t of site.tanks) for (let y=t.y; y<t.y+t.h; y++) for (let x=t.x; x<t.x+t.w; x++)
        assert.equal(tiles[y][x],T.RAMPART,id);
      for (const v of site.vehicles) for (let i=0;i<3;i++) assert.equal(tiles[v.y+i][v.x],T.COVER,id);
    }
  // Opening the bays preserves the district and permits a continuous walk
  // from the road to the service lane with roofs on or off.
  for (const size in SIZE_AREA) for (const type of TYPES) for (const density in DENSITY)
    for (const condition of ['intact','wartorn']) for (const seed of [3,7,18]) {
      const options={setting:'industrial',era:seed===3?'medieval':'modern',size,type,density,condition,seed};
      const closed=generate(options), town=generate({...options,warehouses:true});
      const id=JSON.stringify(options);
      assert(!closed.industrial.warehouses && closed.buildings.every(b=>!b.hall),id);
      const start=walk.spawn(town,true);
      assert(!walk.blocked(town,start.x,start.z,true),id);
      assert.deepStrictEqual(town.industrial.cargo,closed.industrial.cargo,id);
      assert.deepStrictEqual(town.buildings.map(({hall,...b})=>b),closed.buildings,id);
      checkFreightYard(town,id);
      if (condition==='intact') {
        assert(town.buildings.filter(b=>b.kind==='factory').every(b=>b.hall),id);
        if (size!=='small') assert(town.buildings.some(b=>b.kind==='warehouse' && b.hall),id);
      }
      for (const b of town.buildings) {
        if (!b.hall) {
          if (!b.ruined) assert(walk.solid(town,...b.door,true),id);
          continue;
        }
        assert(!b.ruined && walk.solid(closed,...b.door,true),id);
        const {bay,stairs,height,machines}=b.hall;
        assert(machines.length,id);
        for (const m of machines) assert(walk.solid(town,m.x,m.y,false),id);
        for (let x=bay.x;x<bay.x+bay.w;x++) {
          assert(lineOfSight(town,x,b.y-1,x,b.y+b.h),id);
          const at={x:x+.5,z:b.y-.5,height:0};
          for (const roofs of [true,false]) {
            const step=roofs ? .25 : -.25;
            for (let j=0;j<(b.h+1)*4;j++) assert(walk.move(town,at,at.x,at.z+step,roofs),id);
            assert.equal(at.height,0,id);
          }
        }
        for (const s of stairs) {
          const at={x:s.x+1,z:s.y+s.h+.5,height:0};
          assert(!walk.blocked(town,at.x,at.z,true),id);
          for (let i=0;i<4*(s.h+1);i++) assert(walk.move(town,at,at.x,at.z-.25,true),id);
          assert.equal(at.height,height,id);
          const dx=at.x<bay.x ? .25 : -.25;
          while (at.x!==b.door[0]+.5) assert(walk.move(town,at,at.x+dx,at.z,true),id);
          assert.equal(at.height,height,id);
        }
      }
    }
  const empty=generate({setting:'industrial',era:'modern',vehicles:0});
  assert.equal(empty.industrial.vehicles.length,0);
  assert.deepStrictEqual(empty.industrial.cargo,generate({setting:'industrial',era:'modern'}).industrial.cargo);
  console.log('ok: '+checked+' industrial complexes with connected loading yards');
}

// Piers and doors must stay reachable while ships occupy disjoint water berths.
{
  let checked = 0;
  for (const era in ERAS) for (const size in SIZE_AREA) for (const density in DENSITY)
    for (const type of TYPES) for (const condition of ['intact','wartorn']) {
      const options = { setting:'harbor', seed:checked++, era, size, density, type, condition, civic:'auto', terrain:TERRAINS[checked%3] };
      const town = generate(options), { harbor:p, width:W, tiles, buildings } = town;
      const id = JSON.stringify(options);
      assert.deepStrictEqual(town,generate(options),id);
      assert.equal(town.water,'coast');
      assert(p.piers.length >= 3 && p.ships.length === p.piers.length && p.cranes.length && p.cargo.length, id);
      assert(buildings.some(b => b.name === 'Warehouse') && buildings.some(b => b.name === 'Harbor office'),id);
      const occupied = new Set();
      for (const s of p.ships) for (let y=s.y; y<s.y+s.h; y++) for (let x=s.x; x<s.x+s.w; x++) {
        assert((tiles[y]?.[x] === T.WATER || (s.gangway && [T.BRIDGE,T.COVER].includes(tiles[y][x]))) && !occupied.has(y*W+x), id);
        occupied.add(y*W+x);
      }
      checkFreightYard(town,id);
      for (const pier of p.piers) for (let y=p.road; y<p.shore; y++)
        for (const x of [pier.x+1,pier.x+2]) assert(WALKABLE.has(tiles[y][x]),id);
      assert.equal(tiles[p.lighthouse.y][p.lighthouse.x],T.RAMPART,id);
    }
  assert.equal(generate({setting:'harbor', vehicles:0}).harbor.ships.length,0);
  console.log(`ok: ${checked} harbors with connected piers and clear berths`);
}

// Military settings replace civilian landmarks. Cycle water and damage through
// every era, size, layout and population, including the tightest footprints.
{
  let checked = 0;
  for (const era in ERAS) for (const size in SIZE_AREA) for (const type of TYPES) for (const density in DENSITY) {
    const seed = checked / (2*TERRAINS.length), water = WATERS[seed % WATERS.length], condition = seed % 2 ? 'intact' : 'wartorn';
    for (const terrain of TERRAINS) {
      let camp;
      for (const setting of ['camp', 'base']) {
        const options = { seed, setting, terrain, era, size, type, density, water, condition, civic: 'auto' };
        const town = generate(options), { tiles, military: f, buildings, spawns, players, width: W } = town;
        const id = JSON.stringify(options);
        assert.deepStrictEqual(town, generate(options), id);
        assert.equal(town.terrain, terrain, id);
        assert.equal(players.length, 16, id);
        const start = walk.spawn(town, true);
        assert(!walk.blocked(town, start.x, start.z, true), id);
        assert(tiles.some(row => row.includes(T.TREE)), id);
        assert.equal(tiles.some(row => row.includes(T.WATER)), water !== 'none', id);
        assert(buildings.some(b => b.name === 'Barracks') && !town.lot && !town.parks, id);
        if (setting === 'camp') {
          camp = f;
          assert(buildings.some(b => b.kind === 'tent'), id);
        } else {
          assert(f.x1-f.x0 > camp.x1-camp.x0 && f.y1-f.y0 > camp.y1-camp.y0, id);
          assert(buildings.some(b => b.kind === 'gatehouse'), id);
        }
        const motor = ['fifties','comic','modern','nineties','future'].includes(baseEra(era));
        assert.equal(!!f.helipad, motor, id);
        if (motor) {
          assert.equal(f.perimeter, setting === 'camp' ? 'sandbags' : 'concrete', id);
          assert(f.vehicles.some(v => v.name === 'truck') && f.vehicles.some(v => ['tank','abrams'].includes(v.name)), id);
          if (condition === 'intact') {
            assert.equal(tiles[f.y0][f.x0], setting === 'camp' ? T.COVER : T.RAMPART, id);
            if (setting === 'base') assert.equal(tiles[f.y0-2][f.x0], T.FENCE, id);
          }
        } else assert(f.vehicles.every(v => ['cart','farmwagon'].includes(v.name)), id);
        assert(f.targets.length >= 2 && f.crates.length, id);
        for (const [x,y] of [...f.targets, ...f.crates, ...f.vehicles.map(v => [v.x,v.y])])
          assert.equal(tiles[y][x], T.COVER, id);
        const seen = new Set(), todo = [spawns.A[0]];
        while (todo.length) {
          const [x,y] = todo.pop();
          if (!WALKABLE.has(tiles[y]?.[x]) || seen.has(y*W+x)) continue;
          seen.add(y*W+x);
          todo.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
        }
        for (const [x,y] of [f.gate, ...spawns.A, ...spawns.B, ...players, ...buildings.map(b => b.door)])
          assert(seen.has(y*W+x), id + ' blocked ' + [x,y]);
        const occupied = new Set();
        for (const b of [...buildings, f.range, f.yard, ...(f.helipad ? [f.helipad] : [])])
          for (let y=b.y; y<b.y+b.h; y++) for (let x=b.x; x<b.x+b.w; x++) {
            assert(x > f.x0 && y > f.y0 && x < f.x1 && y < f.y1 && !occupied.has(y*W+x), id + ' overlapping lots');
            occupied.add(y*W+x);
          }
        checked++;
      }
    }
  }
  // Terrain changes outside cover, keeping a seed's compound and parking intact.
  for (const setting of ['camp','base']) {
    const options = { setting, era:'modern', seed:7 };
    const original = generate(options);
    assert.deepStrictEqual(original, generate({ ...options, terrain:'woodland' }));
    const counts = ['desert','woodland','jungle'].map(terrain => {
      const town = generate({ ...options, terrain });
      assert.deepStrictEqual(town.military, original.military);
      assert.deepStrictEqual(town.buildings, original.buildings);
      return town.tiles.flat().filter(t => t === T.TREE).length;
    });
    assert(counts[0] < counts[1] && counts[1] < counts[2], setting + ' cover density');
  }
  assert.deepStrictEqual(generate({ terrain:'jungle' }), generate());
  const opts = { setting:'camp', era:'modern' };
  const empty = generate({ ...opts, vehicles:0 }), full = generate(opts);
  assert.deepStrictEqual(empty.buildings,full.buildings);
  assert.equal(empty.military.vehicles.length,0);
  for (const {x,y} of full.military.vehicles) assert.equal(empty.tiles[y][x],T.PLAZA);
  assert.equal(empty.tiles[empty.military.y0][empty.military.x0],T.COVER);
  console.log(`ok: ${checked} military maps, vehicle controls preserve fortifications`);
}

// Civic buildings: every one asked for is built, and you can walk to its door.
let civics = 0;
const kinds = Object.keys(CIVIC);
for (const era of Object.keys(ERAS)) for (const water of WATERS) for (const setting of settlements) for (const size of Object.keys(SIZE_AREA)) for (const type of TYPES) for (const condition of ['intact', 'wartorn']) {
  const town = generate({ seed: 3, era, water, setting, size, type, condition, civic: kinds });
  const tag = `civic ${era} ${water} ${setting} ${size} ${type} ${condition}`;
  const seen = new Set(), todo = [town.spawns.A[0]];
  while (todo.length) {
    const [x, y] = todo.pop();
    if (seen.has(y * town.width + x) || !WALKABLE.has(town.tiles[y]?.[x])) continue;
    seen.add(y * town.width + x);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (const kind of kinds) {
    const b = town.buildings.find(b => b.civic === kind);
    assert(b, tag + ': no ' + kind);
    assert(b.ruined || seen.has(b.door[1] * town.width + b.door[0]), tag + ': ' + kind + ' door unreachable');
  }
  civics++;
}
console.log(`ok: ${civics} towns with civic buildings`);


// On auto, places differ: none gets everything every time, and bigger places get more.
const share = setting => {
  let got = 0;
  for (let seed = 0; seed < 200; seed++) got += generate({ seed, setting, civic: 'auto' }).buildings.filter(b => b.civic).length;
  return got / 200;
};
const [rural, mid, city] = ['rural', 'town', 'city'].map(share);
assert(rural < mid && mid < city && city < 4, `civic auto: rural ${rural}, town ${mid}, city ${city}`);
console.log(`ok: civic buildings per place, rural ${rural.toFixed(1)}, town ${mid.toFixed(1)}, city ${city.toFixed(1)}`);

// Neighbourhoods: fenced houses turn up, and every one of their doors can be walked to.
for (const setting of ['rural', 'town', 'downtown', 'city']) {
  let yards = 0, towns = 0;
  for (let seed = 0; seed < 100; seed++) {
    const town = generate({ seed, setting, era: 'fifties', civic: 'auto' }); // what the page asks for
    const seen = new Set(), todo = [town.spawns.A[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      if (seen.has(y * town.width + x) || !WALKABLE.has(town.tiles[y]?.[x])) continue;
      seen.add(y * town.width + x);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    const fenced = town.buildings.filter(b => b.yard);
    for (const b of fenced) assert(seen.has(b.door[1] * town.width + b.door[0]), `${setting} ${seed}: fenced house unreachable`);
    yards += fenced.length;
    towns += !!fenced.length;
  }
  assert(towns >= 70, `neighbourhoods ${setting}: only ${towns}% of maps have one`);
  console.log(`ok: neighbourhoods ${setting}: ${towns}% of maps, ${(yards / 100).toFixed(1)} fenced houses each`);
}

// ...and switching them off leaves none.
for (const setting of ['rural', 'town', 'downtown', 'city'])
  for (let seed = 0; seed < 50; seed++)
    assert(!generate({ seed, setting, neighborhoods: false }).buildings.some(b => b.yard), `${setting} ${seed}: neighbourhood while off`);
console.log('ok: neighbourhoods switch off');

// The square in a motor-era town is a car park: cars only in the stall rows, and there are some.
for (const era of ['fifties', 'mainstreet', 'nineties', 'modern'])
  for (const setting of ['town', 'downtown', 'city'])
    for (let seed = 0; seed < 30; seed++) {
      const town = generate({ seed, era, setting }), L = town.lot;
      let cars = 0;
      for (let r = L.y; r < L.y + L.h; r++)
        for (let c = L.x; c < L.x + L.w; c++)
          if (town.tiles[r][c] === T.COVER) { cars++; assert((r - L.y) % 3 === 1, `${era} ${setting} ${seed}: car off the rows`); }
      assert(cars > 0 || L.w < 3 || L.h < 3, `${era} ${setting} ${seed}: empty car park`);
    }
console.log('ok: car parks');

// Parked bodies stop you walking in, but never trap you.
const { free } = require('./public/walk.js');
const road = { tiles: [[1, 1, 1, 1, 1]], buildings: [], bodies: [[2, 0, 3, 1]] };
assert(!free(road, { x: 0.5, z: 0.5 }, 1.9, 0.5, true), 'walked into a car');
assert(free(road, { x: 2.5, z: 0.5 }, 2.6, 0.5, true), 'stuck inside a car');
console.log('ok: vehicle bodies');

// Every square and hex centre reads back as its own cell, and every point on the map lands in some cell.
const gridlines = require('./public/grid.js');
for (const kind of ['square', 'hex'])
  for (const [w, h] of [[51, 37], [72, 52], [102, 74]]) {
    const [cols, rows] = gridlines.count(kind, w, h);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) assert.deepStrictEqual(gridlines.cell(kind, ...gridlines.centre(kind, c, r), w, h), [c, r], `${kind} ${c},${r}`);
    for (let y = 0.1; y < h; y += 0.7)
      for (let x = 0.1; x < w; x += 0.7) assert(gridlines.cell(kind, x, y, w, h), `${kind}: no cell at ${x},${y}`);
  }
console.log('ok: square and hex coordinates');

// Noir uses three or four exact inks even with halftone and grain enabled.
{
  const noir = require('./public/noir');
  assert.equal(noir.tiles.length,Object.keys(T).length);
  const swatches = [[0,0,0],[255,255,255],[211,44,54],[28,127,180],[124,124,124]];
  const print = style => {
    const data = new Uint8ClampedArray(64*64*4);
    for (let i=0;i<64*64;i++) data.set([...swatches[i%swatches.length],255],i*4);
    return noir.print({width:64,height:64,data},style).data;
  };
  const effects = new Set();
  for (const name of ['classic','steel','neon','pulp','custom']) {
    for (const dots of [false,true]) for (const grain of [false,true]) {
      const style = noir.options(name,'#ab67cd',dots,grain);
      const pixels = print(style);
      assert.deepStrictEqual(pixels,print(style));
      const colors = new Set();
      for (let i=0;i<pixels.length;i+=4) {
        assert.equal(pixels[i+3],255);
        colors.add(pixels.slice(i,i+3).join());
      }
      const expected = new Set(['0,0,0','255,255,255','220,20,60']);
      if (name!=='classic') expected.add(style.accent.join());
      if (name==='custom') assert.deepStrictEqual(style.accent,[171,103,205]);
      assert.deepStrictEqual(colors,expected,name);
      if (name==='classic') effects.add(pixels.join());
    }
  }
  assert.equal(effects.size,4,'halftone and grain vary the printed dots independently');
  console.log('ok: Noir palettes, custom ink and repeatable effects');
}

// Offline: nothing the page loads comes from the internet, and every vehicle has its light version.
const fs = require('fs');
assert(!/https?:\/\//.test(fs.readFileSync('public/index.html', 'utf8')), 'index.html loads something from the internet');
for (const f of fs.readdirSync('public/models').filter(f => f.endsWith('.glb'))) assert(fs.existsSync('public/models/low/' + f), 'no light model for ' + f);
for (const dir of ['public/models/', 'public/models/low/']) for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glb')))
  assert(fs.readFileSync(dir + f).includes('KHR_mesh_quantization'), `${dir + f} is not packed: run node tools/pack_models.mjs`);
// Textures load only when a map uses them, so a missing one would otherwise go unnoticed.
const viewSource = fs.readFileSync('public/view3d.js', 'utf8');
const sets = Object.keys(new Function(viewSource.slice(viewSource.indexOf('const SCALE ='), viewSource.indexOf('// In the drawn eras')) + 'return SCALE')());
assert(sets.length > 60, 'texture list not found');
for (const name of sets) for (const file of /^[cte]_/.test(name) ? ['color'] : ['color', 'normal', 'rough'])
  assert(fs.existsSync(`public/textures/${name}/${file}.jpg`), `no ${file} picture for ${name}`);
console.log('ok: self-contained, with light, packed models and every texture');
// Every relative import inside the bundled three.js points at a file that is there.
const path = require('path');
for (const f of fs.readdirSync('public/vendor/three', { recursive: true }).filter(f => f.endsWith('.js'))) {
  const file = path.join('public/vendor/three', f);
  for (const [, to] of fs.readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*["'](\.[^"'\n]+\.js)["'];/g))
    assert(fs.existsSync(path.join(path.dirname(file), to)), `${f} imports missing ${to}`);
}
console.log('ok: bundled imports resolve');

// Vehicles: half and 10% leave about that many, and never move a street or a building.
for (const era of ['modern', 'west', 'medieval']) {
  const count = share => {
    let n = 0;
    for (let seed = 0; seed < 40; seed++) n += generate({ seed, era, vehicles: share }).tiles.flat().filter(t => t === 12).length;
    return n;
  };
  const all = count(1), half = count(0.5), few = count(0.1);
  assert(half / all > 0.4 && half / all < 0.6 && few / all > 0.05 && few / all < 0.16, `${era}: ${all} ${half} ${few}`);
  const a = generate({ seed: 3, era }), b = generate({ seed: 3, era, vehicles: 0.1 });
  assert.deepStrictEqual(a.buildings, b.buildings);
  console.log(`ok: ${era} vehicles all ${Math.round(all / 40)}, half ${Math.round(half / 40)}, 10% ${Math.round(few / 40)}`);
}

// Police cars and fire engines wait near their station: with room before and behind, and never on a team or a player.
{
  let stations = 0, waiting = 0;
  for (const setting of ['rural', 'town', 'downtown', 'city', 'street']) for (const era of ['modern', 'comic', 'fifties']) for (const condition of ['intact', 'wartorn']) for (const size of ['small', 'standard', 'large']) for (let seed = 1; seed <= 12; seed++) {
    const town = generate({ seed, setting, era, condition, size, civic: ['police', 'fire'], stations: 'kerb', vehicles: 0.1 }), { tiles, spawns, players } = town;
    for (const b of town.buildings.filter(b => b.civic === 'police' || b.civic === 'fire')) {
      stations++;
      if (!b.parking) continue;
      waiting++;
      const [x, y] = b.parking, id = `${setting} ${era} ${condition} ${size} ${seed}: ${b.civic} at ${x},${y}`;
      assert.equal(tiles[y][x], T.COVER, id);
      assert(Math.hypot(x - b.door[0], y - b.door[1]) <= 13, `${id} is far from its station`);
      assert(![...spawns.A, ...spawns.B, ...players].some(([c, r]) => c === x && r === y), `${id} is on a start`);
      const kerbs = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([i, j]) => tiles[y + j][x + i] === T.PLAZA);
      if (kerbs.length) assert(kerbs.some(([i, j]) => [-2, -1, 1, 2].every(n => tiles[y + i * n][x + j * n] === T.ROAD)), `${id} has no room`);
    }
  }
  assert(waiting / stations > 0.97, `only ${waiting} of ${stations} stations have a vehicle`);
  // Corner to corner, two of them fill both lanes. Beside a bridge that kept the teams apart (the first map here).
  for (const [seed, setting, size, water] of [[4230, 'rural', 'standard', 'canals'], [42, 'rural', 'large', 'none'], [118, 'town', 'small', 'none'], [34, 'city', 'small', 'river']]) {
    const { tiles, spawns, buildings } = generate({ seed, era: 'comic', setting, size, water, civic: ['police', 'fire'], stations: 'kerb' }), id = `${setting} ${size} ${water} ${seed}`;
    const [[a, b], [c, d]] = buildings.filter(b => b.parking).map(b => b.parking);
    assert(Math.abs(a - c) !== 1 || Math.abs(b - d) !== 1, `${id}: vehicles at ${a},${b} and ${c},${d} block both lanes`);
    const seen = new Set(), todo = [spawns.A[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      if (seen.has(`${x},${y}`) || !WALKABLE.has(tiles[y]?.[x])) continue;
      seen.add(`${x},${y}`);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const at of spawns.B) assert(seen.has(`${at}`), `${id}: the teams cannot reach each other`);
  }
  // Without the option, maps stay exactly as games have them already: their saves keep the seed and not the map.
  const hash = require('crypto').createHash('sha1'), civic = ['police', 'fire'];
  for (const setting of ['rural', 'town', 'downtown', 'city', 'street']) for (const era of ['modern', 'fifties']) for (const condition of ['intact', 'wartorn']) for (let seed = 1; seed <= 12; seed++)
    hash.update(JSON.stringify(generate({ seed, setting, era, condition, civic })));
  hash.update(JSON.stringify(generate({ seed: 42, era: 'comic', setting: 'rural', size: 'large', civic })));
  assert.equal(hash.digest('hex').slice(0, 12), '2be15ceccdb8', 'maps without `stations` have changed, which changes the map under games already saved');
  assert.equal(generate({ setting: 'downtown', era: 'modern', civic, stations: 'kerb' }).stations, 'kerb');
  console.log(`ok: ${waiting} of ${stations} stations have their vehicle waiting`);
}

// Town walls: each era has its own, as high as the map says, on its own squares. Medieval and castle towns keep the stone one.
{
  const fs = require('fs'), { DRAWN } = require('./public/town'), files = ['templates', 'scenery'].map(f => fs.readFileSync(`public/${f}.js`, 'utf8')).join('\n');
  const { townWall, townWallOf } = new Function('T', 'baseEra', `${files}\nreturn { townWall, townWallOf };`)(T, baseEra), eras = [...new Set([...Object.keys(ERAS), ...Object.keys(DRAWN)])], looks = new Set();
  const shape = { index: null, attributes: { position: { count: 0 } } }, geo = new Proxy({}, { get: () => shape });
  for (const era of eras) for (const turned of [false, true]) for (const post of [false, true]) {
    const tiles = Array.from({ length: 9 }, () => Array(9).fill(T.GRASS)), id = `${era} ${turned ? 'down' : 'across'} ${post ? 'post' : 'wall'}`, drawn = [], spots = [];
    for (let n = 0; n < 9; n++) tiles[turned ? n : 4][turned ? 4 : n] = T.RAMPART;
    if (post) tiles[turned ? 5 : 4][turned ? 4 : 5] = T.ROAD;
    const put = (x, y, z) => { assert([x, y, z].every(Number.isFinite), id); drawn.push([x - 4.5, y, z - 4.5]); };
    const k = { box: (m, c, x, y, z, w, h, d) => { spots.push([m, c]); for (const s of [-.5, .5]) for (const u of [-.5, .5]) { put(x + w * s, y, z + d * u); put(x + w * s, y + h, z + d * u); } },
      tube: (m, c, a, b) => { put(...a); put(...b); }, quad: (m, c, ...all) => all.forEach(p => put(...p)), shape: (m, c, g, x, y, z, w, h, d) => { put(x - w / 2, y - h / 2, z - d / 2); put(x + w / 2, y + h / 2, z + d / 2); } };
    const own = townWall(k, geo, { era, tiles }, 4, 4);
    assert.equal(own, !['medieval', 'castle'].includes(baseEra(era)) || !!EVERY[era]?.village, `${id}: has the wrong wall`);
    if (!own) { assert.equal(drawn.length, 0, id); continue; }
    assert(Math.max(...drawn.map(p => p[1])) >= 1.8, `${id}: one can see over it`);
    assert(drawn.every(([x, y, z]) => y >= 0 && Math.max(Math.abs(x), Math.abs(z)) <= (post ? 1.26 : 0.63)), `${id}: sticks out`);
    if (!post && !turned) { assert(/^#[0-9a-f]{6}$/.test(townWallOf(era).map), id); looks.add(JSON.stringify(spots)); }
  }
  assert.equal(looks.size, 13, 'two eras share a wall');
  console.log(`ok: ${looks.size} town walls for ${eras.length} eras, besides the stone one`);
}

// Star forts: one gets everywhere on foot, a siege leaves two thirds of the map to the attackers, a shut gate keeps them out and a breach lets them in.
{
  const walker = require('./public/walk.js'), { fortAt, groundHeight, isConnected, canBuild, build, update, destroy, record, replay } = require('./public/town.js');
  const layers = (f, x, y) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(p => fortAt(f, ...p).layer);
  let breaches = 0, steps = 0;
  for (const setting of ['siege', 'fortress']) for (const size of Object.keys(SIZE_AREA)) for (const water of ['none', 'moat']) for (const seed of [1, 2, 3]) {
    const options = { setting, size, water, seed, density: ['low', 'medium', 'high'][seed - 1], terrain: ['woodland', 'desert', 'jungle'][seed - 1] }, id = JSON.stringify(options);
    const town = generate(options), { tiles: g, fort: f, width: W, height: H, players, spawns, openland: { heights: h } } = town;
    assert.equal(JSON.stringify(generate(options)), JSON.stringify(town), id);
    assert.equal(JSON.stringify(generate({ ...options, era: 'future' }).tiles), JSON.stringify(g), `${id}: the era only changes the look`);
    const seen = new Uint8Array(W * H), todo = [players[0]];
    seen[players[0][1] * W + players[0][0]] = 1;
    for (const [x, y] of todo) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(g[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; todo.push([i, j]); }
    let built = 0;
    g.forEach((row, y) => row.forEach((t, x) => {
      const c = [h[y][x], h[y + 1][x], h[y + 1][x + 1], h[y][x + 1]], { out } = fortAt(f, x + .5, y + .5);
      if (out <= f.ditch) built++;
      assert(!WALKABLE.has(t) || seen[y * W + x], `${id}: nobody gets to ${x},${y}`);
      assert(!WALKABLE.has(t) || Math.max(...c) - Math.min(...c) <= 1.45, `${id}: ${x},${y} is too steep to walk on`);
      assert.equal(t === T.CLIFF, `${x},${y}` in f.walls, `${id}: wall ${x},${y}`);
    }));
    if (setting === 'siege') { assert(built <= W * H / 3, `${id}: the fort takes ${built / W / H}`); assert(fortAt(f, ...players[0]).out > f.ditch + 6, `${id}: the attackers start too close`); }
    assert(built > W * H / (setting === 'siege' ? 4 : 2.6), `${id}: the fort is small`);
    assert.equal(f.inner.length * 5, f.star.length); assert(f.guns.length >= f.inner.length, `${id}: ${f.guns.length} guns`); assert(town.buildings.length, `${id}: nobody lives there`);
    assert(fortAt(f, ...spawns.B[0]).out < 0, `${id}: the defenders start outside`); assert.equal(players.length, 16);
    players.forEach((p, i) => players.slice(0, i).forEach(q => assert(Math.hypot(p[0] - q[0], p[1] - q[1]) >= 4, `${id}: starts ${p} and ${q} too close`)));
    for (const [x, y] of players) assert(seen[y * W + x] && g[y][x] !== T.FLOOR && ![-1, 0, 1].some(j => [-1, 0, 1].some(i => g[y + j]?.[x + i] === T.COVER)), `${id}: bad start ${x},${y}`);
    for (const torn of [town, generate({ ...options, condition: 'wartorn' })]) { // no shot on the first turn, and the attacker has some way to go
      const { A, B } = torn.spawns; assert(A.length > 3 && B.length > 3, `${id}: no room to start, ${A.length} and ${B.length}`); assert(Math.hypot(A[0][0] - B[0][0], A[0][1] - B[0][1]) >= (size === 'small' ? 11 : 20), `${id}: attacker and defender too close`);
      for (const a of A) for (const b of B) assert(!lineOfSight(torn, ...a, ...b), `${id}: ${a} sees ${b} at the start`);
    }
    for (const { x, y } of f.guns) { assert.equal(g[y][x], T.COVER); assert.equal(groundHeight(town, x + .5, y + .5), f.top); }

    // On foot, with the real walk: every step near the fort that the squares allow.
    const house = (x, y) => town.buildings.some(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h), free = (x, y) => WALKABLE.has(g[y]?.[x]) && !house(x, y);
    const go = (x, y, i, j) => { const at = { x: x + .5, z: y + .5, height: groundHeight(town, x + .5, y + .5) }; for (let n = 1; n <= 8; n++) if (!walker.move(town, at, x + .5 + (i - x) * n / 8, y + .5 + (j - y) * n / 8, true)) return false; return true; };
    const all = () => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (free(x, y) && fortAt(f, x + .5, y + .5).out < f.ditch + 2) for (const [i, j] of [[x + 1, y], [x, y + 1]]) if (free(i, j)) { steps++; assert(go(x, y, i, j), `${id}: no step from ${x},${y} to ${i},${j}`); } };
    all();

    // The gate shuts, and then only a breach lets anybody in. What is saved is the list of calls.
    const log = [], { x: gx, y: gy } = f.gate, home = spawns.B[0], walls = Object.keys(f.walls).map(k => k.split(',').map(Number)).filter(([x, y]) => layers(f, x, y).includes('rampart') && layers(f, x, y).includes('ditch'));
    assert.equal(record(town, log, 'update', gx, gy, { open: false }).length, 3); assert(!isConnected(town, players[0], home), `${id}: a way in beside the gate`);
    const [x, y] = walls[(seed * 31) % walls.length], fell = record(town, log, 'destroy', x, y, seed === 2 ? 'bulldoze' : 'blast');
    breaches++;
    assert(fell.length > 3 && isConnected(town, players[0], home), `${id}: the breach at ${x},${y} leads nowhere`); assert.equal(g[y][x], seed === 2 ? T.GRASS : T.RUBBLE);
    if (seed !== 2) assert.deepStrictEqual(destroy(town, x, y, 'blast'), [], 'it is down already');
    all();
    record(town, log, 'destroy', gx, gy, 'blast'); assert(f.gate.ruined && f.gate.open && WALKABLE.has(g[gy][gx])); assert.deepStrictEqual(update(town, gx, gy, { open: false }), [], 'a gate that is gone does not shut');
    const again = generate(options); replay(again, JSON.parse(JSON.stringify(log))); assert.equal(JSON.stringify(again), JSON.stringify(town), `${id}: a saved game differs`);
  }
  assert(breaches === 60 && steps > 1e5);

  // Sight: from the wall one sees the field and not the foot of the wall, and it works both ways. Down in the yard one sees nothing of it.
  const town = generate({ setting: 'siege', seed: 1 }), { fort: f, tiles: g, openland: { heights: h } } = town, count = { field: [0, 0], foot: [0, 0], yard: [0, 0] };
  const level = (x, y, v) => g[y][x] === T.GRASS && [h[y][x], h[y][x + 1], h[y + 1][x], h[y + 1][x + 1]].every(c => c === v), squares = g.flatMap((row, y) => row.map((_, x) => [x, y, fortAt(f, x + .5, y + .5).out]));
  const walk = squares.filter(([x, y, out]) => out < 0 && out > -2 && level(x, y, f.top)), yard = squares.filter(([x, y, out]) => out < 0 && level(x, y, 0)), field = squares.filter(([x, y, out]) => out > 0 && g[y][x] === T.GRASS);
  for (const [list, from] of [[walk, 'walk'], [yard, 'yard']]) for (const [x, y] of list) for (const [u, v, out] of field) {
    const far = Math.hypot(u - x, v - y), to = from === 'yard' ? 'yard' : out < f.flat && far < 4 ? 'foot' : out > f.ditch + 4 && far < 20 ? 'field' : '';
    if (!to || (to === 'yard' && g.some((row, j) => j === y && Math.abs(v - y) < 3))) continue; // not along the road, through the open gate
    const sees = lineOfSight(town, x, y, u, v); count[to][0] += sees; count[to][1]++;
    assert.equal(sees, lineOfSight(town, u, v, x, y));
  }
  const share = ([a, b]) => a / b;
  assert(share(count.field) > .25 && share(count.foot) < .1 && share(count.yard) < .2, JSON.stringify(count));

  // A game can build on the ramparts and in the yard, but not on the walls. A war-torn fort has been breached, and any other water is its moat.
  const spot = (kind, high) => squares.find(([x, y]) => h[y][x] === high && fortAt(f, x + .5, y + .5).out < 0 && canBuild(town, x, y, kind));
  assert(spot('turret', f.top) && spot('tent', 0)); const [wx, wy] = Object.keys(f.walls)[0].split(',').map(Number); assert(!canBuild(town, wx, wy));
  const [tx, ty] = spot('turret', f.top); assert(build(town, tx, ty, 'turret', { team: 1 }).length); assert.equal(groundHeight(town, tx + 1, ty + 1), f.top);
  for (const seed of [1, 2, 3, 4]) { const t = generate({ setting: 'siege', seed, condition: 'wartorn', water: 'river' }); assert(!t.before && t.water === 'moat' && t.fort.wet); update(t, t.fort.gate.x, t.fort.gate.y, { open: false }); assert(isConnected(t, t.players[0], t.spawns.B[0]), 'the breaches of a war-torn fort are open'); }
}

// Castles and frontier forts, and gun forts: towers, a walk on the walls that goes all the way round and over the gate, a drawbridge, and walls that come down. A fort is a star unless one asks.
{
  const walker = require('./public/walk.js'), { fortAt, groundHeight, isConnected, canBuild, build, placedAt, update, destroy, record, replay, FORTS } = require('./public/town.js');
  for (const setting of ['siege', 'fortress']) for (const era of ['medieval', 'renaissance']) assert.equal(JSON.stringify(generate({ setting, era, seed: 3 })), JSON.stringify(generate({ setting, era, seed: 3, fort: 'star' })));
  for (const [era, kind] of [['medieval', 'castle'], ['castle', 'castle'], ['comicmedieval', 'castle'], ['renaissance', 'star'], ['modern', 'gunfort'], ['comicrenaissance', 'star'], ['newyork', 'gunfort'], ['future', 'gunfort'], ['toon', 'gunfort'], ['american', 'stockade'], ['west', 'stockade'], ['colonial', 'stockade'], ['comicamerican', 'stockade'], ['japan', 'shiro'], ['comicjapan', 'shiro'], ['country', 'gunfort']]) assert.equal(generate({ setting: 'siege', era, fort: 'auto' }).fort.kind, kind, era);
  assert.throws(() => generate({ setting: 'siege', fort: 'sand' }), /fort/); assert.deepStrictEqual(Object.keys(FORTS), ['auto', 'star', 'castle', 'stockade', 'shiro', 'gunfort']);
  const { ballistas } = Function(require('fs').readFileSync('public/fort.js', 'utf8') + '\nreturn forts')(); // cannons on the towers of every era after gunpowder
  assert.deepStrictEqual(Object.keys(ERAS).filter(era => ballistas({ era, fort: { kind: 'castle' } })), ['medieval', 'castle', 'japan', 'comicmedieval', 'comicjapan']); assert(!ballistas({ era: 'medieval', fort: { kind: 'stockade' } }));
  let steps = 0, wards = 0, felled = 0, rounds = 0;
  for (const fort of ['castle', 'stockade', 'shiro', 'gunfort']) for (const setting of ['siege', 'fortress']) for (const size of Object.keys(SIZE_AREA)) for (const water of ['none', 'moat']) for (const seed of [1, 2, 3]) {
    const options = { setting, size, water, seed, fort, density: ['low', 'medium', 'high'][seed - 1], terrain: ['woodland', 'desert', 'jungle'][seed - 1] }, id = JSON.stringify(options);
    const town = generate(options), { tiles: g, fort: f, width: W, height: H, players, spawns, openland: { heights: h } } = town, { gate, bridge, rings } = f, wood = fort === 'stockade', gun = fort === 'gunfort', square = fort !== 'castle', part = (x, y) => fortAt(f, x + .5, y + .5).part;
    assert.equal(JSON.stringify(generate(options)), JSON.stringify(town), id); assert.equal(JSON.stringify(generate({ ...options, era: 'future' }).tiles), JSON.stringify(g), `${id}: the era only changes the look`);
    const reach = t => { const seen = new Uint8Array(W * H), todo = [players[0]]; seen[players[0][1] * W + players[0][0]] = 1; for (const [x, y] of todo) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(t.tiles[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; todo.push([i, j]); } return (x, y) => !!seen[y * W + x]; };
    const seen = reach(town); let built = 0, high = 0;
    g.forEach((row, y) => row.forEach((t, x) => {
      const c = [h[y][x], h[y + 1][x], h[y + 1][x + 1], h[y][x + 1]];
      if (fortAt(f, x + .5, y + .5).out <= f.ditch) built++;
      if (WALKABLE.has(t) && part(x, y) && c.every(v => v >= f.top)) high++;
      assert(!WALKABLE.has(t) || (seen(x, y) && Math.max(...c) - Math.min(...c) <= 1.45), `${id}: nobody gets to ${x},${y}`);
      assert.equal(t === T.CLIFF, `${x},${y}` in f.walls, `${id}: wall ${x},${y}`);
    }));
    if (setting === 'siege') assert(built <= W * H / 3, `${id}: the castle takes ${built / W / H}`);
    assert(built > W * H * (setting === 'siege' ? .28 : .5) && high > 40, `${id}: ${built} squares, ${high} on the walls`);
    assert.equal(town.buildings[0].name, wood || gun ? 'Headquarters' : 'Keep'); assert(f.guns.length >= 2 && (gun ? f.posts.length >= 2 : f.well) && rings.every(r => r.stairs.length), id); assert(!!bridge === (!wood || water === 'moat') && !!f.flag === (wood || gun), id); wards += rings.length > 1;
    for (const a of spawns.A) for (const b of spawns.B) assert(!lineOfSight(town, ...a, ...b), `${id}: ${a} sees ${b} at the start`);
    for (const [x, y] of players) assert(seen(x, y), `${id}: bad start ${x},${y}`);

    // On foot, with the real walk: every step in and near the castle that the squares allow, up the stairs and into the towers too.
    const house = (x, y) => town.buildings.some(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h), free = (x, y) => WALKABLE.has(g[y]?.[x]) && !house(x, y);
    const all = () => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (free(x, y) && fortAt(f, x + .5, y + .5).out < f.ditch + 2) for (const [i, j] of [[x + 1, y], [x, y + 1]]) if (free(i, j)) { const at = { x: x + .5, z: y + .5, height: groundHeight(town, x + .5, y + .5) }; steps++; for (let n = 1; n <= 8; n++) assert(walker.move(town, at, x + .5 + (i - x) * n / 8, y + .5 + (j - y) * n / 8, true), `${id}: no step from ${x},${y} to ${i},${j}`); } };
    all();
    // All the way round on top of every ring: over the gate, and the other way with the gate left out. Under that floor the road is free, and nobody drops through it.
    if (seed === 1) for (const r of rings) {
      const { x: ax, y: ay, dx, dy } = r.arch, across = (x, z) => (z - ay) * dx - (x - ax) * dy, out = (x, z) => (x - ax) * dx + (z - ay) * dy, inner = gun ? .6 : 0, spot = (u, v = 0) => ({ x: ax - dy * u - dx * v, z: ay + dx * u - dy * v }); // the guns of a gun fort stand in the outer lane
      const round = shut => {
        const from = { ...spot(5, inner), height: r.top }, todo = [{ ...from, i: 0, j: 0 }], been = new Set(['0,0']);
        for (const p of todo) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = p.i + a, j = p.j + b, at = { x: p.x, z: p.z, height: p.height }, x = from.x + i / 5, z = from.z + j / 5; if (!been.has(`${i},${j}`) && !shut(x, z) && walker.move(town, at, x, z, true) && at.height > r.top - .3) { been.add(`${i},${j}`); todo.push({ ...at, i, j }); } }
        return todo.some(p => Math.abs(across(p.x, p.z) + 5) < .3 && Math.abs(out(p.x, p.z) + inner) < .5);
      };
      assert(round((x, z) => Math.abs(across(x, z)) > 7 || Math.abs(out(x, z)) > 3), `${id}: no way over the gate`); assert(round((x, z) => Math.abs(across(x, z)) < 1 && Math.abs(out(x, z)) < 4), `${id}: no way round`); rounds++;
      for (let k = 0; k < 16; k++) { const at = { ...spot(0), height: r.over.top }; for (let n = 0; n < 30 && walker.move(town, at, at.x + Math.cos(k * Math.PI / 8) / 10, at.z + Math.sin(k * Math.PI / 8) / 10, true); n++); assert(at.height > r.top - .3, `${id}: one falls off the floor over the gate`); }
      if (r === rings[0]) { const at = { x: ax + dx * 6, z: ay + dy * 6, height: 0 }; for (let n = 0; n < 110; n++) assert(walker.move(town, at, at.x - dx / 10, at.z - dy / 10, true) && at.height < .5, `${id}: the way through the gate is not free`); }
    }

    // The gate shuts and the bridge goes up with it. Both come back as they were.
    const log = [], was = JSON.stringify(town), home = spawns.B[0], squares = 3 + (bridge ? bridge.w * bridge.h : 0);
    assert.equal(record(town, log, 'update', gate.x, gate.y, { open: false }).length, squares); if (bridge) assert.equal(g[bridge.y][bridge.x], T.CLIFF); assert(!isConnected(town, players[0], home), `${id}: a way in beside the gate`);
    assert.equal(record(town, log, 'update', gate.x, gate.y, { open: true }).length, squares); assert.equal(JSON.stringify(town), was); record(town, log, 'update', gate.x, gate.y, { open: false });
    // A hit brings down a wall, or the whole of a tower with what stands on it.
    const tower = rings[0].towers[seed - 1], [tx, ty] = tower ? [Math.floor(tower.x), Math.floor(tower.y)] : [], spot = tower && g.flatMap((row, y) => row.map((_, x) => [x, y])).find(([x, y]) => Math.hypot(x - tx, y - ty) < tower.r + 1 && h[y][x] === tower.top && canBuild(town, x, y, 'sandbags'));
    if (spot) record(town, log, 'build', ...spot, 'sandbags', {});
    if (tower && seed < 3) {
      const face = Object.keys(f.walls).map(k => k.split(',').map(Number)).find(([x, y]) => (square ? Math.max(Math.abs(x + .5 - tower.x), Math.abs(y + .5 - tower.y)) <= tower.r + .5 : Math.hypot(x + .5 - tower.x, y + .5 - tower.y) < tower.r - .3));
      assert(record(town, log, 'destroy', ...face, 'blast').length > 9 && tower.fallen, `${id}: the tower stands`); assert(!WALKABLE.has(g[ty][tx]) || h[ty][tx] < 1); felled++;
      if (spot) assert(!placedAt(town, ...spot), `${id}: what stood on the tower is still there`);
    } else {
      const walls = Object.keys(f.walls).map(k => k.split(',').map(Number)).filter(([x, y]) => { const l = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(p => fortAt(f, ...p).layer); return l.includes('rampart') && l.includes('ditch'); }), [x, y] = walls[(size.length * 31) % walls.length];
      assert(record(town, log, 'destroy', x, y, 'blast').length > 3, `${id}: nothing fell at ${x},${y}`);
    }
    assert(isConnected(town, players[0], home), `${id}: the breach leads nowhere`); all();
    record(town, log, 'destroy', gate.x, gate.y, 'blast'); assert(gate.ruined && gate.open && WALKABLE.has(g[gate.y][gate.x]) && (!bridge || g[bridge.y][bridge.x] === T.ROAD) && !rings[0].over); all(); assert.deepStrictEqual(update(town, gate.x, gate.y, { open: false }), []);
    const again = generate(options); replay(again, JSON.parse(JSON.stringify(log))); assert.equal(JSON.stringify(again), JSON.stringify(town), `${id}: a saved game differs`);
  }
  assert(steps > 2e5 && wards >= 36 && felled === 120 && rounds >= 80, `${steps} steps, ${wards} with a second ring, ${felled} towers, ${rounds} rounds`);

  // From the walk one sees the field a little way out, and the field sees nothing of the yard. A hit on a shut bridge opens the way as well.
  const town = generate({ setting: 'siege', seed: 1, fort: 'castle' }), { fort: f, tiles: g, openland: { heights: h } } = town, count = { field: [0, 0], yard: [0, 0] }, squares = g.flatMap((row, y) => row.map((_, x) => [x, y, fortAt(f, x + .5, y + .5)]));
  const walk = squares.filter(([x, y, l]) => l.part === 'wall' && WALKABLE.has(g[y][x]) && h[y][x] === f.top), yard = squares.filter(([x, y, l]) => l.out < -1 && !l.part && g[y][x] === T.GRASS), field = squares.filter(([x, y, l]) => l.out > f.ditch + 3 && g[y][x] === T.GRASS);
  for (const [list, to] of [[walk, 'field'], [yard, 'yard']]) for (const [x, y] of list) for (const [u, v] of field) if (Math.hypot(u - x, v - y) < 14) { count[to][0] += lineOfSight(town, x, y, u, v); count[to][1]++; }
  assert(count.field[0] / count.field[1] > .5 && count.yard[0] / count.yard[1] < .08, JSON.stringify(count));
  update(town, f.gate.x, f.gate.y, { open: false }); assert(destroy(town, f.bridge.x, f.bridge.y, 'blast').length); assert(f.gate.ruined && isConnected(town, town.players[0], town.spawns.B[0])); assert(!f.rings[0].towers.some(t => t.fallen));
  const [tx, ty] = squares.find(([x, y]) => h[y][x] >= f.top && canBuild(town, x, y, 'sandbags')); assert(build(town, tx, ty, 'sandbags').length); assert(groundHeight(town, tx + .5, ty + .5) >= f.top);
  for (const seed of [1, 2, 3, 4]) { const t = generate({ setting: 'siege', seed, fort: 'castle', condition: 'wartorn', water: 'river' }); assert(!t.before && t.water === 'moat' && t.fort.wet); update(t, t.fort.gate.x, t.fort.gate.y, { open: false }); assert(isConnected(t, t.players[0], t.spawns.B[0]), 'the breaches of a war-torn castle are open'); }
}

// Open country round a town, a base, a plant or a harbor: what is in the middle is as it is without, all of the country can be walked, and the attackers start at its edge, out of sight.
{
  const { OUTSKIRTS, canBuild, build, destroy, fortAt, record, replay } = require('./public/town.js');
  let maps = 0;
  for (const era of ['medieval', 'renaissance', 'colonial', 'newyork', 'nineties']) for (const setting of ['rural', 'town', 'downtown', 'city']) for (const water of WATERS) for (const [outskirts, size, type, condition] of [['narrow', 'small', 'walled', 'intact'], ['medium', 'standard', 'village', 'wartorn'], ['wide', 'large', 'crossroads', 'intact']]) {
    const options = { era, setting, water, size, type, condition, seed: 5, civic: 'auto', stations: 'kerb' }, id = JSON.stringify({ ...options, outskirts }), R = OUTSKIRTS[outskirts], plain = generate(options), town = generate({ ...options, outskirts });
    const { tiles: g, width: W, height: H, core, spawns, players } = town, out = (x, y) => x < core.x || y < core.y || x >= core.x + core.w || y >= core.y + core.h;
    assert(!('core' in plain) && JSON.stringify(generate({ ...options, outskirts: 'none' })) === JSON.stringify(plain), `${id}: nothing changes without it`);
    assert.deepEqual([W, H, core], [plain.width + 2 * R, plain.height + (water === 'coast' ? 1 : 2) * R, { x: R, y: R, w: plain.width, h: plain.height }], id);
    plain.tiles.forEach((row, y) => row.forEach((t, x) => assert(g[y + R][x + R] === t || (t === T.TREE && g[y + R][x + R] === T.GRASS && Math.min(x, y, plain.width - 1 - x, plain.height - 1 - y) < 3), `${id}: the town differs at ${x},${y}`)));
    plain.buildings.forEach((b, i) => { const q = town.buildings[i]; assert.deepEqual([q.name, q.x, q.y, ...q.door], [b.name, b.x + R, b.y + R, b.door[0] + R, b.door[1] + R], id); });
    const seen = new Uint8Array(W * H), todo = [spawns.A[0]];
    seen[todo[0][1] * W + todo[0][0]] = 1;
    for (const [x, y] of todo) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(g[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; todo.push([i, j]); }
    let land = 0, open = 0;
    g.forEach((row, y) => row.forEach((t, x) => { if (out(x, y) && t !== T.WATER) { land++; if (WALKABLE.has(t)) { open++; assert(seen[y * W + x], `${id}: ${x},${y} is cut off`); } } }));
    assert(open / land > 0.85, `${id}: only ${open / land} is open`);
    if (water === 'river' || water === 'canals') g.forEach((row, y) => assert((y >= R && y < H - R) || row.filter(t => t === T.WATER || t === T.BRIDGE).length > 2, `${id}: the river stops at row ${y}`));
    assert(spawns.A.length === 4 && spawns.B.length === 4 && spawns.A.every(([x]) => x < 7) && spawns.B.every(([x, y]) => !out(x, y)), `${id}: the teams`);
    assert(!spawns.A.some(a => spawns.B.some(b => lineOfSight(town, ...a, ...b))), `${id}: the teams see each other`);
    assert(players.length === 16 && players.every(([x, y], i) => out(x, y) === (i % 2 === 0) && seen[y * W + x]), `${id}: the starts`);
    if (++maps % 10 === 0) { // and a game can build out there
      const spot = todo.find(([x, y]) => out(x, y) && canBuild(town, x, y, 'tent'));
      assert(spot && build(town, ...spot, 'tent').length && destroy(town, ...spot, 'blast').length, `${id}: no room for a tent`);
    }
  }
  // Two maps where the river once ended at the town, and where a copse once grew across it.
  for (const options of [{ setting: 'town', type: 'village', seed: 4 }, { setting: 'rural', type: 'walled', seed: 6 }]) {
    const town = generate({ era: 'renaissance', water: 'river', outskirts: 'narrow', civic: 'auto', ...options });
    town.tiles.forEach((row, y) => assert(row.filter(t => t === T.WATER || t === T.BRIDGE).length > 2, `${JSON.stringify(options)}: the river stops at row ${y}`));
  }
  assert.throws(() => generate({ outskirts: 'huge' }), /outskirts huge/);
  for (const setting of ['street', 'factory', 'battlefield', 'openland', 'siege']) assert.equal(JSON.stringify(generate({ setting, outskirts: 'wide' })), JSON.stringify(generate({ setting })), `${setting} has no open country round it`);

  // Round a fort that has the map to itself: the same fort, square for square and height for height, with level places for camps and a road to the edge.
  let forts = 0, room = 0, places = 0;
  for (const fort of ['star', 'castle', 'stockade', 'shiro', 'gunfort']) for (const [outskirts, size, water, condition, density, terrain, seed] of [['narrow', 'small', 'moat', 'wartorn', 'high', 'jungle', 1], ['narrow', 'large', 'none', 'intact', 'medium', 'woodland', 2], ['medium', 'standard', 'moat', 'intact', 'low', 'desert', 3], ['medium', 'huge', 'none', 'wartorn', 'medium', 'alien', 4], ['wide', 'standard', 'none', 'intact', 'high', 'woodland', 5], ['wide', 'massive', 'moat', 'intact', 'medium', 'jungle', 6]]) {
    const options = { setting: 'fortress', fort, size, water, condition, density, terrain, seed }, id = JSON.stringify({ ...options, outskirts }), R = OUTSKIRTS[outskirts], plain = generate(options), town = generate({ ...options, outskirts });
    const { tiles: g, width: W, height: H, core, spawns, players, openland: land } = town, out = (x, y) => x < core.x || y < core.y || x >= core.x + core.w || y >= core.y + core.h;
    assert(!('core' in plain) && JSON.stringify(generate({ ...options, outskirts: 'none' })) === JSON.stringify(plain), `${id}: nothing changes without it`);
    assert.deepEqual([W, H, core, land.heights.length, land.wet.length], [plain.width + 2 * R, plain.height + 2 * R, { x: R, y: R, w: plain.width, h: plain.height }, H + 1, W * H], id);
    plain.tiles.forEach((row, y) => assert.deepStrictEqual(g[y + R].slice(R, R + plain.width), row, `${id}: row ${y} of the fort differs`));
    plain.openland.heights.forEach((row, y) => assert.deepStrictEqual(land.heights[y + R].slice(R, R + plain.width + 1), row, `${id}: the ground of row ${y} differs`));
    assert.deepStrictEqual(Object.entries(town.fort.walls).map(([k, v]) => [k.split(',').map(n => n - R).join(), v]), Object.entries(plain.fort.walls), `${id}: the walls`);
    for (let y = .5; y < plain.height; y += 2) for (let x = .5; x < plain.width; x += 2) { const a = fortAt(plain.fort, x, y), b = fortAt(town.fort, x + R, y + R); assert(Math.abs(a.out - b.out) < 1e-9 && a.part === b.part && a.rampart === b.rampart && a.ditch === b.ditch, `${id}: the fort lies elsewhere at ${x},${y}`); }
    plain.fort.guns.forEach((gun, i) => assert.deepEqual([town.fort.guns[i].x, town.fort.guns[i].y], [gun.x + R, gun.y + R], id)); plain.buildings.forEach((b, i) => assert.deepEqual(town.buildings[i].door, b.door.map(v => v + R), id));
    const seen = new Uint8Array(W * H), todo = [spawns.A[0]]; seen[todo[0][1] * W + todo[0][0]] = 1; let wide = 0, open = 0;
    for (const [x, y] of todo) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(g[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; todo.push([i, j]); }
    g.forEach((row, y) => row.forEach((t, x) => { if (!out(x, y)) return; wide++; const q = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => land.heights[y + j][x + i]); assert(Math.max(...q) - Math.min(...q) < .9, `${id}: too steep at ${x},${y}`); if (WALKABLE.has(t)) { open++; assert(seen[y * W + x], `${id}: ${x},${y} is cut off`); } }));
    assert(open / wide > (density === 'high' ? .45 : .6), `${id}: only ${open / wide} is open`);
    assert([g[0], g[H - 1], g.map(r => r[0]), g.map(r => r[W - 1])].some(line => line.filter(t => t === T.ROAD).length === 3), `${id}: the road stops`);
    assert(spawns.A.length > 3 && spawns.B.length > 3 && spawns.A.every(p => out(...p)) && spawns.B.every(p => !out(...p)) && !spawns.A.some(a => spawns.B.some(b => lineOfSight(town, ...a, ...b))), `${id}: the teams`);
    assert(players.length === 16 && players.every(([x, y]) => seen[y * W + x]), `${id}: the starts`);
    for (const [x, y] of [players[0], ...players.slice(2, { small: 5, standard: 6, large: 7, huge: 8 }[size] || 9)]) { places++; room += Array.from({ length: 121 }, (_, n) => [x - 6 + n % 11, y - 6 + Math.floor(n / 11)]).some(([i, j]) => [0, 1].some(turn => canBuild(town, i, j, 'barracks', turn))); }
    const log = [], { gate } = town.fort, hit = Object.keys(town.fort.walls)[40].split(',').map(Number); record(town, log, 'update', gate.x, gate.y, { open: false }); assert(record(town, log, 'destroy', ...hit, 'blast').length, `${id}: nothing fell`);
    const copy = generate({ ...options, outskirts }); replay(copy, JSON.parse(JSON.stringify(log))); assert.equal(JSON.stringify(copy), JSON.stringify(town), `${id}: a saved game`); forts++;
  }
  assert(forts === 30 && room === places, `${room} of ${places} camps have room for barracks`);

  // The same round camps, bases, plants and harbors. All that has a place in them moves along, and a camp or a base is attacked from the south, where its gate is.
  const moved = (v, dx, dy) => JSON.stringify(v, (key, n) => key === 'masts' || key === 'hold' ? n : Array.isArray(n) && n.length === 2 && n.every(Number.isFinite) ? `${n[0] + dx},${n[1] + dy}`
    : ['x', 'x0', 'x1'].includes(key) ? n + dx : ['y', 'y0', 'y1', 'shore', 'road'].includes(key) ? n + dy : n);
  for (const era of ['medieval', 'colonial', 'modern']) for (const setting of ['camp', 'base', 'industrial', 'harbor']) for (const terrain of ['woodland', 'desert', 'jungle']) for (const water of /camp|base/.test(setting) ? WATERS : ['none'])
    for (const [outskirts, size, type, condition, seed] of [['narrow', 'small', 'walled', 'wartorn', 5], ['medium', 'standard', 'crossroads', 'intact', 6], ['wide', 'large', 'village', 'intact', 7]]) {
      const options = { era, setting, terrain, water, size, type, condition, seed, warehouses: true }, id = JSON.stringify({ ...options, outskirts }), R = OUTSKIRTS[outskirts], plain = generate(options), town = generate({ ...options, outskirts });
      const { tiles: g, width: W, height: H, core, spawns, players, military: fort } = town, coast = plain.water === 'coast', up = coast && fort ? 0 : R, out = (x, y) => x < core.x || y < core.y || x >= core.x + core.w || y >= core.y + core.h;
      assert.deepEqual([W, H, core], [plain.width + 2 * R, plain.height + (coast ? 1 : 2) * R, { x: R, y: up, w: plain.width, h: plain.height }], id);
      plain.tiles.forEach((row, y) => row.forEach((t, x) => assert(g[y + up][x + R] === t || (t === T.TREE && g[y + up][x + R] === T.GRASS), `${id}: the middle differs at ${x},${y}`)));
      for (const key of ['military', 'industrial', 'harbor', 'buildings']) assert.equal(moved(town[key], 0, 0), moved(plain[key], R, up), `${id}: ${key} did not move along`);
      const seen = new Uint8Array(W * H), todo = [spawns.A[0]];
      seen[todo[0][1] * W + todo[0][0]] = 1;
      for (const [x, y] of todo) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(g[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; todo.push([i, j]); }
      let land = 0, open = 0, rock;
      g.forEach((row, y) => row.forEach((t, x) => { if (out(x, y) && t !== T.WATER) { land++; if (WALKABLE.has(t)) { open++; assert(seen[y * W + x], `${id}: ${x},${y} is cut off`); } else if (t === T.COVER) rock = [x, y]; } }));
      assert(open / land > 0.8, `${id}: only ${open / land} is open`);
      const inside = ([x, y]) => fort ? x > fort.x0 && x < fort.x1 && y > fort.y0 && y < fort.y1 : !out(x, y);
      assert(spawns.A.length === 4 && spawns.B.length === 4 && spawns.A.every(([x, y]) => fort ? y > H - 7 : x < 7) && spawns.B.every(inside), `${id}: the teams`);
      assert(!spawns.A.some(a => spawns.B.some(b => lineOfSight(town, ...a, ...b))), `${id}: the teams see each other`);
      assert(players.length === 16 && players.every((p, i) => (i % 2 ? inside(p) : out(...p)) && seen[p[1] * W + p[0]]), `${id}: the starts`);
      if (fort && (water === 'river' || water === 'canals')) for (const y of [0, H - 1]) assert(g[y].includes(T.WATER), `${id}: the water stops before row ${y}`);
      if (++maps % 10 === 0) {
        assert(!rock || destroy(town, ...rock, 'blast').length, `${id}: a rock out there cannot be hit`);
        const spot = todo.find(([x, y]) => out(x, y) && canBuild(town, x, y, 'tent'));
        assert(spot && build(town, ...spot, 'tent').length, `${id}: no room for a tent`);
      }
    }
}

// Comic versions of the newer eras: the same map as the era itself, and for every tinted photo a drawn tile of about that colour.
{
  let same = 0;
  for (const era of REPRINTS) for (const setting in SETTINGS) for (const type of TYPES) for (const water of ['none', 'river', 'coast']) for (const condition of ['intact', 'wartorn']) {
    const options = { setting, type, water, condition, seed: 5, size: 'small', civic: 'auto' }, plain = era.slice(5);
    assert.deepStrictEqual({ ...generate({ ...options, era }), era: plain }, generate({ ...options, era: plain }), `${era} ${JSON.stringify(options)}: another map`);
    same++;
  }
  const fs = require('fs'), view = fs.readFileSync('public/view3d.js', 'utf8'), part = view.slice(view.indexOf('const SCALE'), view.indexOf('async function setup'));
  const { HOUSES, TEMPLATES, SWAPS, SCALE, MEAN, inked } = new Function(`${fs.readFileSync('public/templates.js', 'utf8')}\n${part}\nreturn { HOUSES, TEMPLATES, SWAPS, SCALE, MEAN, inked };`)();
  const light = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const THREE = { Color: class { constructor(r, g, b) { Object.assign(this, g !== undefined ? { r, g, b } : r.isColor ? r : { r: light(parseInt(r.slice(1, 3), 16) / 255), g: light(parseInt(r.slice(3, 5), 16) / 255), b: light(parseInt(r.slice(5), 16) / 255) }); } } };
  const bricks = new Set();
  let tints = 0;
  for (const era of REPRINTS) {
    assert(TEMPLATES[era] && TEMPLATES[era] === TEMPLATES[era.slice(5)] && HOUSES[era] === HOUSES[era.slice(5)], era);
    const walk = v => {
      if (!v || typeof v !== 'object') return;
      if (!(Array.isArray(v) && typeof v[0] === 'string' && SWAPS[era][v[0]] && MEAN[v[0]] && v[1])) return Object.values(v).forEach(walk);
      const [tile, { r, g, b }] = inked(THREE, v[0], v[1], SWAPS[era][v[0]]);
      assert(SCALE[tile], `${era}: no tile ${tile}`);
      assert([r, g, b].every(n => n > 0.1 && n < 5), `${era}: ${v[0]} ${JSON.stringify(v[1])} becomes ${tile} at ${[r, g, b].map(n => n.toFixed(2))}`);
      if (era === 'comicnewyork' && v[0] === 'brick') bricks.add(tile);
      tints++;
    };
    walk([TEMPLATES[era], HOUSES[era]]);
  }
  assert(bricks.size > 1, 'red and buff tenements look the same in the comic');
  console.log(`ok: ${same} comic maps equal to their era, ${tints} tints have a drawn tile`);
}

// Rows of tenements: wall to wall in Old New York, with every door on a pavement that leads to both teams.
{
  let houses = 0, joined = 0;
  for (const setting of ['rural', 'town', 'downtown', 'city', 'street', 'alley']) for (const size of Object.keys(SIZE_AREA)) for (const type of TYPES) for (const water of WATERS) for (const seed of [1, 2]) {
    const options = { era: 'newyork', setting, size, type, water, seed, civic: seed === 1 ? [] : 'auto' }, town = generate(options), { tiles } = town, id = JSON.stringify(options), [sx, sy] = town.spawns.A[0];
    const seen = new Set([sy * town.width + sx]), todo = [[sx, sy]];
    for (const [x, y] of todo) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]])
      if (WALKABLE.has(tiles[j]?.[i]) && !seen.has(j * town.width + i)) { seen.add(j * town.width + i); todo.push([i, j]); }
    if (seed === 1) for (const name of ERAS.newyork.names) assert(town.buildings.some(b => b.name === name), `${id}: no ${name}`);
    for (const b of town.buildings) {
      assert(seen.has(b.door[1] * town.width + b.door[0]), `${id}: ${b.name} at ${b.x},${b.y} cannot be reached`);
      if (b.civic) continue;
      houses++;
      assert(b.floors >= 4 && b.floors <= 8, `${id}: ${b.floors} floors`);
      joined += town.buildings.some(o => o !== b && o.x <= b.x + b.w && b.x <= o.x + o.w && o.y <= b.y + b.h && b.y <= o.y + o.h);
    }
  }
  assert(joined > houses * 0.75, `only ${joined} of ${houses} tenements touch another`);
  console.log(`ok: ${houses} tenements, ${joined} of them up against another`);
}

// Ships of sail: every deck can be reached, over the gangway only, and walked from the pier to the quarterdeck and the bow without a jump.
{
  const { isConnected, groundHeight, build, destroy } = require('./public/town.js');
  let boarded = 0;
  for (const setting of ['harbor', 'rural', 'town']) for (const size in SIZE_AREA) for (const type of TYPES) for (const condition of ['intact', 'wartorn']) for (let seed = 1; seed <= 3; seed++) {
    const options = { era: 'colonial', setting, size, type, condition, seed, water: 'coast' }, town = generate(options), { tiles } = town, id = JSON.stringify(options), start = town.spawns.A[0];
    for (const s of (town.harbor || town.wharf).ships) {
      if (!s.gangway) { assert(condition === 'wartorn', `${id}: no gangway`); continue; }
      const [gx, gy] = s.gangway, side = gx < s.x ? -1 : 1, deck = [], at = { x: gx + side + .5, z: gy + .5, height: 0 };
      for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (WALKABLE.has(tiles[y][x])) deck.push([x, y]);
      for (const square of deck) assert(isConnected(town, square, start), `${id}: deck square ${square} is cut off`);
      const go = (x, z) => {
        const from = { ...at }, n = Math.ceil(Math.hypot(x - at.x, z - at.z) / .05);
        for (let i = 1, last = at.height; i <= n; i++, last = at.height) assert(walk.move(town, at, from.x + (x - from.x) * i / n, from.z + (z - from.z) * i / n, true) && Math.abs(at.height - last) < .06, `${id}: stopped on board at ${at.x},${at.z}`);
      };
      const near = side < 0 ? s.x + .5 : s.x + s.w - .5;
      go(near, gy + .5); go(near, s.y + .5);
      assert.equal(at.height, s.deck + (s.aft ? .5 : 0), `${id}: the height of the stern`);
      assert.equal(groundHeight(town, near, s.y + .5), at.height, id); // the same for the units of a game
      go(near, s.y + s.h - 2.5);
      if (town.wharf) assert.deepEqual(destroy(town, s.x + 1, s.y + 1), [], `${id}: a ship was sunk`);
      if (town.wharf) assert.deepEqual(destroy(town, gx, gy), [[gx, gy]], `${id}: the gangway was not hit`); else tiles[gy][gx] = T.WATER;
      assert(!isConnected(town, deck[0], start), `${id}: a second way on board`);
      if (town.wharf) assert(build(town, gx, gy, 'bridge', { turn: 1 }).length && isConnected(town, deck[0], start), `${id}: the gangway cannot be mended`);
      boarded++;
    }
  }
  assert(boarded > 300);
  console.log(`ok: ${boarded} ships boarded over their gangways`);
}

// Village eras: a winding lane without steps, low cottages set back from it, and the church at the end of a lane of its own.
{
  const { isConnected } = require('./public/town.js');
  let maps = 0, yards = 0;
  for (const era of Object.keys(ERAS).filter(e => ERAS[e].village)) for (const setting of ['rural', 'town']) for (const size in SIZE_AREA) for (const water of WATERS) for (const type of TYPES) for (const condition of ['intact', 'wartorn']) for (let seed = 1; seed <= 3; seed++) {
    const town = generate({ seed, era, setting, size, water, type, condition, civic: 'auto' }), { tiles, buildings, well, churchyard: yard } = town, id = JSON.stringify({ seed, era, setting, size, water, type, condition });
    const at = (x, y) => tiles[y]?.[x], [low, high] = [Math.min, Math.max].map(f => f(...ERAS[era].house));
    assert.equal(at(...well), T.COVER, `${id}: no well`);
    assert(buildings.every(b => !b.civic), `${id}: a village has its church already`);
    if (ERAS[era].port && water === 'coast') { // a wharf to walk out on, and a ship on the water beside it
      const { piers: [pier], ships: [ship] } = town.wharf;
      if (condition === 'intact') assert(isConnected(town, [pier.x, pier.y + pier.h - 1], town.spawns.A[0]), `${id}: no way onto the wharf`);
      for (let y = ship.y; y < ship.y + ship.h; y++) for (let x = ship.x; x < ship.x + ship.w; x++) assert(at(x, y) === T.WATER || (ship.gangway && [T.BRIDGE, T.COVER].includes(at(x, y))), `${id}: the ship is aground at ${x},${y}`);
    }
    for (const b of buildings.filter(b => b.name === 'House')) assert(b.w >= low && b.w <= high && b.h >= low && b.h <= high, `${id}: a cottage of ${b.w} by ${b.h}`);
    if (type !== 'walled' && condition === 'intact') for (const b of buildings) // nothing stands right on the lane
      for (let x = b.x - 1; x <= b.x + b.w; x++) for (let y = b.y - 1; y <= b.y + b.h; y++) assert(![T.ROAD, T.PLAZA].includes(at(x, y)), `${id}: ${b.name} is on the lane at ${x},${y}`);
    maps++;
    if (!yard) continue;
    yards++;
    const church = buildings.find(b => b.name === ERAS[era].names[1]);
    assert(church.x === yard.x + 2 && church.y > yard.y && church.y + church.h < yard.y + yard.h, `${id}: the church is not in its churchyard`);
    assert(isConnected(town, church.door, town.spawns.A[0]), `${id}: the churchyard is shut`);
  }
  assert(yards > maps * 0.9, `only ${yards} of ${maps} villages have a churchyard`);
  console.log(`ok: ${maps} villages, ${yards} with a churchyard`);
}

// Main Street changes the shop names while keeping 1950s maps interchangeable.
{
  const files = ['templates', 'shopart', 'mainstreet'].map(name => fs.readFileSync('public/' + name + '.js', 'utf8'));
  const { designs, styles, carColor } = require('vm').runInNewContext(files.join('\n') + '\n;({ designs: shopArt.designs, carColor: mainStreet.carColor, styles: TEMPLATES.mainstreet.storefront })');
  const names = [...ERAS.mainstreet.names, ...ERAS.mainstreet.destinations];
  assert.deepStrictEqual(Object.keys(designs).sort(), names.sort());
  const full = generate({ seed: 1957, setting: 'street', era: 'mainstreet', size: 'huge' });
  for (const name of names) assert(full.buildings.some(b => b.name === name), 'missing ' + name);
  const paints = seed => full.tiles.flatMap((row, y) => row.flatMap((tile, x) => tile === T.COVER ? [carColor(seed, x, y)] : []));
  assert(new Set(paints(1957)).size >= 5);
  assert.deepStrictEqual(paints(1957), paints(1957));
  assert.notDeepStrictEqual(paints(1957), paints(1958));
  for (const [name, [, family]] of Object.entries(designs)) assert(styles[family], 'no facade for ' + name);
}
for (const setting in SETTINGS) {
  const options = { seed: 1957, setting, water: 'river', civic: 'auto' };
  const original = generate({ ...options, era: 'fifties' });
  const street = generate({ ...options, era: 'mainstreet' });
  assert.strictEqual(street.era, 'mainstreet');
  for (const b of original.buildings) {
    const i = ERAS.fifties.names.indexOf(b.name);
    if (i >= 0) b.name = ERAS.mainstreet.names[i];
  }
  const extra = street.buildings.filter(b => ERAS.mainstreet.destinations.includes(b.name));
  assert(extra.every(b => b.landmark && !b.yard));
  assert.equal(new Set(extra.map(b => b.name)).size, extra.length);
  if (original.buildings.some(b => !b.landmark && !b.yard)) assert(extra.some(b => b.name === 'Library'));
  if (setting === 'street') {
    const available = original.buildings.filter(b => !b.landmark && !b.yard).length;
    assert.equal(extra.length, Math.min(available, ERAS.mainstreet.destinations.length));
  }
  if (setting === 'street' || setting === 'town')
    for (const name of ['Skyview Drive-In', "Gus's Gas", 'Maple Falls High', 'Wonder Wheel'])
      assert(extra.some(b => b.name === name), 'missing ' + name);

  for (const b of extra) { b.name = 'House'; b.landmark = false; }
  assert.deepStrictEqual(street, { ...original, era: 'mainstreet' });
}

// Outdoor attractions stay on the ground even on deep or multi-storey lots.
{
  const files = ['templates','shopart','elm','outdoor','view3d'].map(name => fs.readFileSync('public/' + name + '.js', 'utf8'));
  const { house, shopArt } = require('vm').runInNewContext(files.join('\n') + '\n;({ house, shopArt })', { ...require('./public/town') });
  for (const key of ['board','screen','display','badge','fairSign']) shopArt[key] = () => null;
  for (const name of ['Wonder Wheel', 'Skyview Drive-In']) for (const [w,h] of [[4,4],[6,7],[10,6]])
    for (const door of [[1,0],[w-2,h-1],[0,1],[w-1,h-2]]) {
      const panels = [], cars = [], tubes = [];
      const k = {
        box(mat,col,x,y,z,width,height,depth) {
          assert(!(width > w-0.3 && depth > h-0.3 && height > 0.1), 'full building under ' + name);
        },
        tube(mat,col,a,b) { tubes.push([a,b]); },
        panel(key) { panels.push(key); }, shape() {}, tri() {},
      };
      house(k, { era:'mainstreet', seed:7, setting:'city' }, { x:0,y:0,w,h,name,door,landmark:true,floors:6 }, 0, {}, [], true,
        (x,z,turn) => cars.push([x,z,turn]));
      assert(panels.includes(name));
      if (name === 'Wonder Wheel') {
        assert.equal(tubes.filter(([a,b]) => a[1] < 0.25 && b[1] > 2 && Math.abs(b[1]-a[1]) > 2 && Math.hypot(a[0]-b[0],a[2]-b[2]) > 0.9).length, 4);
        for (const item of ['Balloon Darts','Bottle Toss','Hot Dogs']) assert(panels.includes('booth:' + item));
      } else {
        assert(cars.length && panels.some(key => key.startsWith('sky:')));
        for (const [x,z,turn] of cars) {
          assert(x > 0 && x < w && z > 0 && z < h);
          const facing = door[0] === 0 ? 0 : door[0] === w-1 ? Math.PI : door[1] === 0 ? -Math.PI/2 : Math.PI/2;
          assert(Math.cos(turn - facing) > 0.999);
        }
      }
    }
}

for (const era of ['modern','nineties']) for (const size in SIZE_AREA) {
  const town = generate({ seed:7, era, size, civic:'auto' });
  if (SIZE_AREA[size] < 1.5) { assert(!town.parks); continue; }
  assert.deepStrictEqual(town.parks.map(p => p.kind), ['baseball','basketball']);
  const used = new Set([...town.players,...town.spawns.A,...town.spawns.B].map(([x,y]) => y*town.width+x));
  for (const p of town.parks) for (let y = p.y; y < p.y+p.h; y++) for (let x = p.x; x < p.x+p.w; x++) {
    assert.equal(town.tiles[y][x], T.GRASS);
    assert(!used.has(y*town.width+x));
    used.add(y*town.width+x);
  }
}
for (const setting of ['street','alley']) assert(!generate({ era:'modern', size:'huge', setting }).parks);
assert(!generate({ era:'mainstreet', size:'large' }).parks);

// The drawn eras have their own tiles: every one they name must be there.
{
  const fs = require('fs'), used = new Set([...['view3d', 'templates'].map(f => fs.readFileSync(`public/${f}.js`, 'utf8')).join().matchAll(/\bc_[a-z]+/g)].map(m => m[0]));
  assert(used.size >= 12, 'comic tiles not found in the source');
  for (const name of used) assert(fs.existsSync(`public/textures/${name}/color.jpg`), `missing ${name}`);
  const redrawn = fs.readFileSync('public/view3d.js', 'utf8').match(/const REDRAWN = \[(.*?)\]/)[1].match(/\w+/g);
  for (const p of ['t', 'e']) for (const n of redrawn) assert(fs.existsSync(`public/textures/${p}_${n}/color.jpg`), `missing ${p}_${n}`);
  console.log(`ok: ${used.size} comic tiles and ${redrawn.length * 2} toon and cel tiles present`);
}

// ...and on every kind of map they leave the starts, the buildings and the war damage alone.
{
  let checked = 0;
  for (const setting in SETTINGS) for (const era of ['medieval', 'modern', 'fifties']) for (const condition of ['intact', 'wartorn']) for (const size in SIZE_AREA) for (let seed = 1; seed <= 6; seed++) {
    const options = { seed, setting, era, condition, size, warehouses: seed % 2 === 0, water: WATERS[seed % WATERS.length], type: TYPES[seed % TYPES.length] };
    const all = generate(options), few = generate({ ...options, vehicles: 0.1 }), id = `vehicles ${JSON.stringify(options)}`;
    assert.deepStrictEqual(few.players, all.players, `${id}: starts moved`);
    assert.deepStrictEqual(few.buildings, all.buildings, id);
    few.tiles.forEach((row, y) => row.forEach((t, x) => assert(t === all.tiles[y][x] || all.tiles[y][x] === T.COVER || setting === 'harbor', `${id}: ground changed at ${x},${y}`))); // a ship is more than cover
    for (const site of ['military', 'industrial']) for (const v of few[site]?.vehicles || []) assert(few.tiles[v.y][v.x] === T.COVER && all[site].vehicles.some(o => o.x === v.x && o.y === v.y && o.name === v.name), id);
    checked++;
  }
  console.log(`ok: vehicles leave ${checked} maps as they are`);
}
// Player starts: 16 of them on open ground, reachable, apart from each other, and the first two far apart.
{
  let checked = 0, tightest = Infinity;
  for (const era of ['medieval', 'modern']) for (const water of WATERS) for (const setting of Object.keys(SETTINGS).filter(s => !SETTINGS[s].open && !SETTINGS[s].fort)) for (const size in SIZE_AREA) for (const type of TYPES) for (const condition of ['intact', 'wartorn']) for (let seed = 1; seed <= 3; seed++) {
    const town = generate({ seed, era, water, setting, size, type, condition }), { players, tiles, width: W, height: H } = town;
    const id = `${seed} ${era} ${water} ${setting} ${size} ${type} ${condition}`;
    assert.strictEqual(players.length, 16, id);
    const seen = new Set(), todo = [town.spawns.A[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      if (seen.has(y * W + x) || !WALKABLE.has(tiles[y]?.[x])) continue;
      seen.add(y * W + x);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const [x, y] of players) assert(seen.has(y * W + x) && tiles[y][x] !== T.FLOOR, `${id}: bad start ${x},${y}`);
    // A cart is longer than its tile, so a start next to one can be inside it.
    for (const [x, y] of players) assert(![-1, 0, 1].some(j => [-1, 0, 1].some(i => tiles[y + j][x + i] === T.COVER)), `${id}: start ${x},${y} beside a vehicle`);
    for (let i = 0; i < 16; i++) for (let j = 0; j < i; j++) tightest = Math.min(tightest, Math.hypot(players[i][0] - players[j][0], players[i][1] - players[j][1]));
    assert(Math.hypot(players[0][0] - players[1][0], players[0][1] - players[1][1]) > Math.hypot(W, H) * 0.6, `${id}: players 1 and 2 too close`);
    checked++;
  }
  assert(tightest >= 4, `starts only ${tightest.toFixed(1)} tiles apart`); // alleys are narrow, so 16 stand closer there
  console.log(`ok: 16 player starts on ${checked} towns, never closer than ${tightest.toFixed(1)} tiles`);
}

// Street and alley: teams at opposite ends, a way through, and no shot from one end to the other.
{
  let checked = 0;
  for (const setting of ['street', 'alley']) for (const era of Object.keys(ERAS)) for (const water of WATERS) for (const size in SIZE_AREA) for (const condition of ['intact', 'wartorn']) for (const type of TYPES) for (let seed = 1; seed <= 3; seed++) {
    const town = generate({ seed, era, water, setting, size, type, condition }), { tiles, width: W, height: H, spawns } = town;
    const id = `${setting} ${seed} ${era} ${water} ${size} ${type} ${condition}`;
    assert(W >= H * 2, `${id}: not long and narrow`);
    assert(spawns.A.every(([x]) => x < 10) && spawns.B.every(([x]) => x > W - 11), `${id}: teams not at the ends`);
    const seen = new Set(), todo = [spawns.A[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      if (seen.has(y * W + x) || !WALKABLE.has(tiles[y]?.[x])) continue;
      seen.add(y * W + x);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const [x, y] of spawns.B) assert(seen.has(y * W + x), `${id}: no way through`);
    assert(![...seen].some(i => tiles[Math.floor(i / W)][i % W] === T.GRASS), `${id}: a way round behind the buildings`);
    for (const a of spawns.A) for (const b of spawns.B) assert(!lineOfSight(town, ...a, ...b), `${id}: can shoot end to end`);
    checked++;
  }
  console.log(`ok: ${checked} street and alley maps run end to end with no long shot`);
}

// Bends hide the teams on every seed, cars fit their lane, and every nook can be ducked into.
{
  let checked = 0;
  for (const setting of ['street', 'alley']) for (const water of WATERS) for (const size in SIZE_AREA) for (const type of TYPES) for (let seed = 1; seed <= 40; seed++) {
    const town = generate({ seed, era: seed % 2 ? 'modern' : 'medieval', water, setting, size, type, stations: 'kerb', civic: seed % 3 ? [] : ['police', 'fire'] }), { tiles, width: W, spawns } = town;
    const id = `${setting} ${seed} ${water} ${size} ${type}`;
    for (const a of spawns.A) for (const b of spawns.B) assert(!lineOfSight(town, ...a, ...b), `${id}: teams see each other`);
    const seen = new Set(), todo = [spawns.A[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      if (seen.has(y * W + x) || !WALKABLE.has(tiles[y]?.[x])) continue;
      seen.add(y * W + x);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    tiles.forEach((row, y) => row.forEach((t, x) => {
      if (t === T.PATH) assert(seen.has(y * W + x) && ![row[x - 1], row[x + 1], tiles[y - 1][x], tiles[y + 1][x]].includes(T.COVER), `${id}: nook closed at ${x},${y}`);
      if (t !== T.COVER || (tiles[y - 1][x] === T.PLAZA && tiles[y + 1][x] === T.PLAZA)) return;
      // Up to three tiles long, so it needs road before and behind. The longer truck stays off streets, in view3d.js.
      // A police car or fire engine may also wait where a bend runs north and south.
      const bend = town.buildings.some(b => b.parking?.[0] === x && b.parking[1] === y) && tiles[y - 1][x] === T.ROAD && tiles[y + 1][x] === T.ROAD;
      assert(bend || (row[x - 1] === T.ROAD && row[x + 1] === T.ROAD), `${id}: car in a wall at ${x},${y}`);
    }));
    checked++;
  }
  console.log(`ok: ${checked} streets and alleys hide the teams, with clear cars and open nooks`);
}
// Alley dressing: every era draws without errors, uses materials that exist, and stays on the map.
{
  const fs = require('fs');
  global.window = global.window || {};
  require('./public/alley.js');
  const known = new Set([...fs.readFileSync('public/view3d.js', 'utf8').matchAll(/(?:flat\('(\w+)'|\b(\w+): [\d.]+[,\n ]|set\('(\w+)')/g)].map(m => m[1] || m[2] || m[3]));
  const geo = new Proxy({}, { get: (_, name) => name });
  let items = 0;
  for (const era of Object.keys(ERAS)) for (const condition of ['intact', 'wartorn']) for (let seed = 1; seed <= 5; seed++) {
    const town = generate({ seed, era, setting: 'alley', condition }), base = require('./public/town').baseEra(era);
    let n = seed, drawn = 0;
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
    r.back = () => {};
    const at = (mat, x, z) => {
      assert(known.has(mat), `${era}: no material ${mat}`);
      assert(x > -1 && x < town.width + 1 && z > -1 && z < town.height + 1, `${era}: ${mat} drawn off the map at ${x},${z}`);
      drawn++;
    };
    const k = { box: (m, t, x, y, z) => at(m, x, z), shape: (m, t, g, x, y, z) => at(m, x, z), tube: (m, t, a) => at(m, a[0], a[2]), part: () => true, low: false, night: false };
    window.alley.cover(k, geo, base, r, 5.5, 5.5);
    window.alley.dress(k, geo, town, base, r, true, 1.3);
    assert(drawn > 100, `${era}: alley is bare`);
    items += drawn;
  }
  console.log(`ok: alley dressing in ${Object.keys(ERAS).length} eras, ${items} pieces`);
}

// Exaggerated buildings: the ground line stays put, walls are straight to head height, walls meet the roof without a gap, and nothing flies off.
{
  global.window = global.window || {};
  require('./public/wonky.js');
  let buildings = 0, furthest = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const town = generate({ seed, era: 'toon', setting: 'downtown' });
    town.buildings.forEach((b, i) => {
      const top = b.floors * 1.3, warp = window.wonky.warpFor(town, b, i, top);
      for (const x of [b.x, b.x + b.w]) for (const z of [b.y, b.y + b.h]) {
        const foot = warp([x, 0, z]);
        assert(Math.abs(foot[0] - x) < 1e-9 && foot[1] === 0 && Math.abs(foot[2] - z) < 1e-9, 'ground floor moved');
        const head = warp([x, Math.min(1, top * 0.6), z]);
        assert(Math.abs(head[0] - x) < 1e-9 && Math.abs(head[2] - z) < 1e-9, 'wall bends where you walk');
        const low = warp([x, top - 1e-6, z]), high = warp([x, top + 1e-6, z]);
        assert(low.every((v, n) => Math.abs(v - high[n]) < 1e-3), 'gap at the eaves');
        const eave = warp([x, top, z]);
        furthest = Math.max(furthest, Math.abs(eave[0] - x), Math.abs(eave[2] - z));
      }
      buildings++;
    });
  }
  assert(furthest > 0.3 && furthest < 5, `eaves move ${furthest} tiles`);
  console.log(`ok: ${buildings} exaggerated buildings stand on their own footprints, eaves lean up to ${furthest.toFixed(1)} tiles`);
}
