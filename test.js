// node test.js
const assert = require('assert');
const walk = require('./public/walk');
const { generate, lineOfSight, T, WALKABLE, ERAS, TYPES, DENSITY, SETTINGS, WATERS, SIZE_AREA } = require('./public/town');

const SEEDS = 1, mean = {}, floors = {};
let runs = 0;
const total = SEEDS * 2 * WATERS.length * Object.keys(SIZE_AREA).length * Object.keys(SETTINGS).length * TYPES.length * Object.keys(ERAS).length * 3;
for (const condition of ['intact', 'wartorn']) for (const water of WATERS) for (const size in SIZE_AREA) for (const setting in SETTINGS) for (const type of TYPES) for (const era in ERAS) for (const density in DENSITY)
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
