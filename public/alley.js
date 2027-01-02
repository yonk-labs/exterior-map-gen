// What fills an alley: the cover you fight from, the rubbish along the walls, and what hangs overhead.
// Sizes are in tiles; your eyes are at 0.72. Era is the base era (no "comic" prefix on the variants).
(() => {
  const urban = era => /fifties|nineties|modern|comic/.test(era);
  const recycles = era => /nineties|modern|comic/.test(era);
  const pick = (r, list) => list[Math.floor(r() * list.length)];

  // Each item is drawn at (x, z) standing against a wall; `out` is +1 or -1, the way it faces into the alley.
  const ITEMS = {
    can(k, geo, x, z, r) { // ribbed metal trash can with a lid
      const lid = r() < 0.2 ? 0.07 : 0;
      k.shape('metal', '#c8ccd0', geo.barrel, x, 0.22, z, 0.3, 0.44, 0.3);
      for (const y of [0.1, 0.34]) k.shape('paint', '#70747a', geo.barrel, x, y, z, 0.315, 0.025, 0.315);
      k.shape('paint', '#8a8e94', geo.barrel, x + lid, 0.46 + lid / 2, z, 0.34, 0.045, 0.34);
      k.box('paint', '#55585e', x + lid, 0.48 + lid / 2, z, 0.1, 0.03, 0.03);
    },
    bags(k, geo, x, z, r) {
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const s = 0.22 + r() * 0.12, bx = x + (r() - 0.5) * 0.5, bz = z + (r() - 0.5) * 0.12, y = i > 1 ? 0.22 : s * 0.38;
        const tint = pick(r, ['#202226', '#2a2c30', '#1c2420']);
        k.shape('paint', tint, geo.leaves, bx, y, bz, s, s * 0.85, s);
        k.shape('paint', tint, geo.cone, bx, y + s * 0.5, bz, 0.08, 0.1, 0.08); // the knot
      }
    },
    boxes(k, geo, x, z, r) { // cardboard, taped shut
      for (let i = 0, y = 0; i < 1 + Math.floor(r() * 3); i++) {
        const w = 0.42 - i * 0.07, h = 0.2 + r() * 0.1, bx = x + (r() - 0.5) * 0.14;
        k.box('paint', pick(r, ['#b08a5a', '#a67c4c', '#c09a68']), bx, y, z, w, h, 0.26);
        k.box('paint', '#d8c8a0', bx, y + h, z, 0.07, 0.008, 0.265);
        y += h;
      }
    },
    recycle(k, geo, x, z, r) { // a pair of wheeled bins with coloured lids
      [['#2a5a8a', '#3a7ac0'], ['#2c6a40', '#3c9a58']].forEach(([body, lid], i) => {
        const bx = x + (i - 0.5) * 0.34;
        k.box('paint', body, bx, 0.05, z, 0.29, 0.5, 0.28);
        k.box('paint', lid, bx, 0.55, z, 0.32, 0.06, 0.31);
        for (const s of [-0.1, 0.1]) k.shape('paint', '#1a1a1c', geo.wheel, bx + s, 0.06, z, 0.11, 0.11, 0.3);
        k.box('paint', '#e8ecf0', bx, 0.3, z, 0.12, 0.12, 0.285);
      });
    },
    pallets(k, geo, x, z, r) {
      for (let i = 0; i < 2 + Math.floor(r() * 4); i++) {
        for (const s of [-0.2, 0, 0.2]) k.box('planks', '#b09468', x + s, i * 0.085, z, 0.09, 0.04, 0.3);
        k.box('planks', '#c8ac80', x, i * 0.085 + 0.04, z, 0.56, 0.028, 0.3);
      }
    },
    barrel(k, geo, x, z, r) {
      for (let i = 0; i < (r() < 0.4 ? 2 : 1); i++) {
        const bx = x + i * 0.34 - 0.1;
        k.shape('planks', pick(r, ['#a87c50', '#8a6038']), geo.barrel, bx, 0.24, z, 0.32, 0.48, 0.32);
        for (const y of [0.09, 0.39]) k.shape('paint', '#38302a', geo.barrel, bx, y, z, 0.34, 0.035, 0.34);
      }
    },
    crates(k, geo, x, z, r) {
      for (let i = 0, y = 0; i < 1 + Math.floor(r() * 2.5); i++) {
        const s = 0.36 - i * 0.08, bx = x + (r() - 0.5) * 0.18;
        k.box('planks', pick(r, ['#c8a470', '#b08c58']), bx, y, z, s, s, Math.min(s, 0.3));
        k.box('timber', '#6a4a30', bx, y + s * 0.42, z, s + 0.02, 0.04, Math.min(s, 0.3) + 0.02);
        y += s;
      }
    },
    sacks(k, geo, x, z, r) {
      for (let i = 0; i < 3; i++) {
        const bx = x + (i - 1) * 0.2 * (i < 2 ? 1 : 0), y = i === 2 ? 0.3 : 0.13;
        k.shape('paint', pick(r, ['#c0a878', '#a89068']), geo.leaves, bx - (i === 1 ? 0 : 0.02), y, z, 0.3, 0.28, 0.24);
        k.shape('paint', '#7a6442', geo.cone, bx, y + 0.16, z, 0.09, 0.09, 0.09);
      }
    },
    wood(k, geo, x, z, r) { // stacked firewood, ends outward
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 6 - (row % 2); i++)
          k.shape('timber', pick(r, ['#a07848', '#8a6238', '#b89060']), geo.wheel, x - 0.28 + i * 0.11 + (row % 2) * 0.055, 0.055 + row * 0.095, z, 0.11, 0.11, 0.28);
      for (const s of [-0.37, 0.37]) k.box('timber', '#5a4028', x + s, 0, z, 0.05, 0.44, 0.06);
    },
    pod(k, geo, x, z, r) { // future: sealed recycler canisters
      for (const s of [-0.17, 0.17]) {
        k.shape('composite', '#e8f0f4', geo.barrel, x + s, 0.26, z, 0.3, 0.52, 0.3);
        k.shape('glow', pick(r, ['#5ff0ff', '#7dffb0', '#ff5fd2']), geo.barrel, x + s, 0.4, z, 0.31, 0.04, 0.31);
        k.shape('graphite', '#a8b0c0', geo.dome, x + s, 0.52, z, 0.3, 0.2, 0.3);
      }
    },
    cargo(k, geo, x, z, r) {
      for (let i = 0, y = 0; i < 1 + Math.floor(r() * 2.5); i++) {
        k.box('composite', pick(r, ['#c8d0dc', '#e8a860', '#88a8c8']), x, y, z, 0.5, 0.26, 0.3);
        k.box('glow', '#5ff0ff', x, y + 0.11, z, 0.3, 0.025, 0.31);
        y += 0.27;
      }
    },
  };

  const litterFor = era => era === 'future' ? ['pod', 'cargo', 'pod', 'cargo', 'boxes']
    : urban(era) ? ['can', 'can', 'bags', 'bags', 'boxes', 'boxes', 'pallets', ...(recycles(era) ? ['recycle', 'recycle'] : ['crates'])]
    : ['barrel', 'barrel', 'crates', 'sacks', 'wood', 'crates'];

  // The big cover in the middle of the way: it fills its tile, which already blocks movement.
  function cover(k, geo, era, r, x, z) {
    if (urban(era)) {
      const kind = r();
      if (kind < 0.6) { // dumpster
        const tint = pick(r, ['#2e6a48', '#2d5080', '#7a3a2c']);
        k.box('metal', tint, x, 0.1, z, 0.94, 0.5, 0.6);
        for (const s of [-0.24, 0.24]) k.box('paint', '#2a2c30', x + s, 0.6 + (r() < 0.25 ? 0.05 : 0), z, 0.46, 0.05, 0.64);
        for (const s of [-0.32, 0, 0.32]) k.box('paint', tint, x + s, 0.14, z, 0.05, 0.42, 0.64);
        for (const sx of [-0.38, 0.38]) for (const sz of [-0.22, 0.22]) k.shape('paint', '#1a1a1c', geo.wheel, x + sx, 0.06, z + sz, 0.12, 0.12, 0.08);
        ITEMS.bags(k, geo, x + (r() - 0.5) * 0.4, z + (r() < 0.5 ? 0.38 : -0.38), r);
      } else if (kind < 0.8) { ITEMS.pallets(k, geo, x, z - 0.18, r); ITEMS.boxes(k, geo, x, z + 0.2, r); }
      else { ITEMS.can(k, geo, x - 0.22, z, r); ITEMS.can(k, geo, x + 0.18, z + 0.16, r); ITEMS.boxes(k, geo, x + 0.1, z - 0.22, r); }
    } else if (era === 'future') { ITEMS.cargo(k, geo, x, z - 0.17, r); ITEMS.cargo(k, geo, x - 0.12, z + 0.17, r); ITEMS.pod(k, geo, x + 0.2, z + 0.2, r); }
    else {
      const first = pick(r, ['barrel', 'crates', 'wood']);
      ITEMS[first](k, geo, x, z - 0.17, r);
      ITEMS[pick(r, ['barrel', 'crates', 'sacks'])](k, geo, x, z + 0.2, r);
    }
  }

  // Rubbish along every building front, clear of its door; pipes, air units and fire escapes up the walls;
  // washing lines and lanterns across the gap. `roofs` off means no walls stand, so only the floor litter.
  function dress(k, geo, town, era, r, roofs, FH, bendy, outdoors = []) {
    // Outdoor attractions have no upper walls to carry fire escapes or washing lines.
    const fronts = town.buildings.filter(b => !outdoors.includes(b)).map(b => ({ b, north: b.door[1] === b.y + b.h - 1, z: b.door[1] === b.y ? b.y : b.y + b.h }));
    for (const { b, north, z } of fronts) {
      r.back(`${b.x} ${b.y}`);
      if (!k.part(b.x, b.y)) continue;
      k.warp = bendy && !b.ruined ? wonky.warpFor(town, b, town.buildings.indexOf(b), b.floors * FH) : null; // bend with the wall it hangs on
      if (k.warp && TEMPLATES[town.era]?.period) k.warp = period.warp(town, b, town.buildings.indexOf(b), b.floors * FH, TEMPLATES[town.era].landmarks[b.name] || {});
      if (b.door[1] !== b.y && !north) continue;
      const out = north ? 1 : -1, door = b.door[0] + 0.5, wall = z - out * 0.08; // the drawn wall sits just inside the tile
      const clearOfDoor = (x, half) => Math.abs(x - door) > half + 0.55;
      for (let x = b.x + 0.55; x < b.x + b.w - 0.45; x += 0.75 + r() * 0.8)
        if (clearOfDoor(x, 0.35) && r() < (k.low ? 0.4 : 0.85)) ITEMS[pick(r, litterFor(era))](k, geo, x, wall + out * 0.2, r);
      if (!roofs || b.ruined) continue;
      const top = b.floors * FH;
      if (urban(era) || era === 'future') {
        k.tube(era === 'future' ? 'composite' : 'metal', '#9098a0', [b.x + 0.22, 0, wall + out * 0.07], [b.x + 0.22, top, wall + out * 0.07], 0.045, 0.045);
        for (let f = 1; f < b.floors; f++)
          if (r() < 0.35) {
            const x = b.x + 0.7 + r() * (b.w - 1.4);
            k.box('metal', '#d0d4d8', x, f * FH + 0.12, wall + out * 0.14, 0.36, 0.24, 0.22);
            k.box('paint', '#40444a', x, f * FH + 0.16, wall + out * 0.255, 0.26, 0.16, 0.012);
          }
      }
      if (urban(era) && b.floors >= 2 && b.w >= 5 && r() < 0.75) {
        const cx = door > b.x + b.w / 2 ? b.x + 1.25 : b.x + b.w - 1.25, iron = '#26282c';
        for (let f = 1; f < b.floors; f++) {
          const y = f * FH + 0.02, edge = wall + out * 0.42;
          k.box('paint', iron, cx, y, wall + out * 0.21, 1.7, 0.035, 0.42); // landing
          for (let i = 0; i <= 8; i++) k.box('paint', iron, cx - 0.85 + i * 0.2125, y, edge, 0.022, 0.34, 0.022);
          k.box('paint', iron, cx, y + 0.34, edge, 1.74, 0.03, 0.03);
          for (const s of [-0.85, 0.85]) k.box('paint', iron, cx + s, y + 0.34, wall + out * 0.21, 0.03, 0.03, 0.42);
          // the stair down to the landing below, or the drop ladder on the first floor
          const dir = f % 2 ? 1 : -1, from = [cx - dir * 0.6, y - (f > 1 ? FH : 0.55)], to = [cx + dir * (f > 1 ? 0.6 : -0.6), y];
          for (const lane of [0.17, 0.37]) k.tube('paint', iron, [from[0], from[1], wall + out * lane], [to[0], to[1], wall + out * lane], 0.018, 0.018);
          for (let i = 1; i < 7; i++)
            k.box('paint', iron, from[0] + (to[0] - from[0]) * i / 7, from[1] + (to[1] - from[1]) * i / 7, wall + out * 0.27, 0.07, 0.018, 0.2);
        }
      }
      if (era === 'japan')
        for (let x = b.x + 0.9; x < b.x + b.w - 0.5; x += 1.6)
          if (clearOfDoor(x, 0.15)) {
            k.box('timber', '#5a4030', x, 1.34, wall + out * 0.14, 0.03, 0.03, 0.28);
            k.shape(k.night ? 'lamp' : 'paint', '#d8402c', geo.barrel, x, 1.17, wall + out * 0.26, 0.2, 0.28, 0.2);
            for (const y of [1.02, 1.32]) k.shape('paint', '#1c1614', geo.barrel, x, y, wall + out * 0.26, 0.13, 0.04, 0.13);
          }
    }
    k.warp = null;
    if (!roofs || era === 'future' || era === 'nineties' || era === 'modern') return;
    // Washing strung from one side of the alley to the other.
    for (const n of fronts.filter(f => f.north && !f.b.ruined && f.b.floors >= 2)) {
      r.back(`line ${n.b.x} ${n.b.y}`);
      const x = n.b.x + 1 + r() * (n.b.w - 2);
      const s = fronts.find(f => !f.north && !f.b.ruined && f.b.floors >= 2 && x > f.b.x + 0.5 && x < f.b.x + f.b.w - 0.5 && f.z > n.z && f.z - n.z <= 7);
      if (!s || r() < 0.45 || !k.part(x, n.z)) continue;
      const y = 1.9 + r() * 0.35, sag = 0.22, at = t => [x, y - sag * Math.sin(Math.PI * t), n.z + (s.z - n.z) * t];
      for (let i = 0; i < 8; i++) k.tube('paint', '#d8d0c0', at(i / 8), at((i + 1) / 8), 0.008, 0.008);
      for (let t = 0.14; t < 0.86; t += 0.13 + r() * 0.08) {
        const [, top, z] = at(t), wide = 0.22 + r() * 0.22, drop = 0.24 + r() * 0.3;
        k.box('paint', pick(r, ['#f0ece0', '#c8584c', '#5878a8', '#d8b050', '#7a9a68']), x, top - drop, z + wide / 2, 0.018, drop, wide);
      }
    }
  }

  window.alley = { cover, dress };
})();
