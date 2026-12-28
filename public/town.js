// Seeded town generator: water, roads, square, walls, buildings, farms, cover, trees.
const T = { GRASS: 0, ROAD: 1, PATH: 2, FLOOR: 3, WALL: 4, DOOR: 5, TREE: 6,
  WATER: 7, BRIDGE: 8, PLAZA: 9, FIELD: 10, FENCE: 11, COVER: 12, RAMPART: 13, RUBBLE: 14, CRATER: 15 };
const WALKABLE = new Set([T.GRASS, T.ROAD, T.PATH, T.FLOOR, T.DOOR, T.BRIDGE, T.PLAZA, T.FIELD, T.RUBBLE, T.CRATER]);
const BLOCKS_SIGHT = new Set([T.WALL, T.DOOR, T.TREE, T.RAMPART]); // doors count as closed

// Landmark names run in the same order as SIZES. floors = [min, max].
const ERAS = {
  medieval:  { floors: [1, 2], names: ['Inn', 'Temple', 'Smithy', 'Market', 'Hall'] },
  castle:    { floors: [1, 2], names: ['Tavern', 'Chapel', 'Armory', 'Market', 'Keep'], sizes: { Keep: [11, 13, 9, 10] } },
  japan:     { floors: [1, 2], names: ['Teahouse', 'Pagoda', 'Forge', 'Market', 'Castle'], sizes: { Castle: [10, 12, 8, 9], Pagoda: [8, 9, 8, 9] } },
  west:      { floors: [1, 2], names: ['Saloon', 'Church', 'Blacksmith', 'General Store', 'Sheriff'] },
  victorian: { floors: [2, 3], names: ['Pub', 'Church', 'Foundry', 'Shop', 'Town Hall'] },
  modern:    { floors: [1, 3], names: ['Diner', 'Church', 'Garage', 'Market', 'City Hall'] },
  future:    { floors: [2, 5], names: ['Cantina', 'Shrine', 'Fabricator', 'Depot', 'Council'] },
};
const SIZES = [[9, 11, 7, 8], [7, 9, 8, 9], [6, 8, 5, 6], [6, 8, 5, 6], [9, 11, 6, 7]]; // minW maxW minH maxH
const HOUSE = [4, 7, 4, 6];
const DENSITY = {
  low:    { tries: 1500, houses: 12, gap: 2, fields: 14, extraFloor: 0 },
  medium: { tries: 3000, houses: 24, gap: 1, fields: 9, extraFloor: 0 },
  high:   { tries: 6000, houses: 99, gap: 1, fields: 4, extraFloor: 1 },
};
const TYPES = ['village', 'crossroads', 'walled'];
const WATERS = ['none', 'river', 'canals', 'lake', 'coast'];
const SIZE_AREA = { small: 0.5, standard: 1, large: 1.5, huge: 2 }; // map area against the standard 72x52
// Downtown and city are street grids cut into lots. street/bw/bh are tiles; fill is indexed by density.
const SETTINGS = {
  rural:    { houses: { low: 4, medium: 9, high: 15 }, fields: { low: 20, medium: 16, high: 12 } },
  town:     {},
  downtown: { grid: true, street: 2, bw: 14, bh: 14, lot: [5, 8], tall: 0.6, fill: { low: 0.55, medium: 0.8, high: 1 } },
  city:     { grid: true, street: 3, bw: 20, bh: 14, lot: [6, 10], tall: 1, fill: { low: 0.65, medium: 0.85, high: 1 } },
};
const TALL = { castle: 2, japan: 2, west: 2, medieval: 2, victorian: 3, modern: 7, future: 10 }; // extra floors in a big city

function generate({ seed = 7, era = 'medieval', density = 'medium', type = 'village', setting = 'town', water = 'none', size = 'standard', condition = 'intact' } = {}) {
  const area = SIZE_AREA[size], W = Math.round(72 * Math.sqrt(area)), H = Math.round(52 * Math.sqrt(area));
  const E = ERAS[era], P = DENSITY[density], S = SETTINGS[setting], at = (f, n) => Math.round(f * n);
  let s = seed >>> 0; // mulberry32
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const g = Array.from({ length: H }, () => new Array(W).fill(T.GRASS));
  const inside = (c, r) => c >= 0 && r >= 0 && c < W && r < H;
  const road = (c, r) => { if (inside(c, r)) g[r][c] = g[r][c] === T.WATER || g[r][c] === T.BRIDGE ? T.BRIDGE : T.ROAD; };

  // Water goes down first; roads laid over it become bridges. Roads stop at the sea.
  const channels = [], bands = []; // columns and rows that streets should not run along
  const wet = (c, r) => { if (inside(c, r)) g[r][c] = T.WATER; };
  let shore = H;
  const stream = (base, width) => {
    let x = base;
    for (let r = 0; r < H; r++) {
      if (r % 4 === 0) x = Math.max(base - 2, Math.min(base + 2, x + int(-1, 1)));
      for (let c = x; c < x + width; c++) wet(c, r);
    }
    channels.push([base - 2, base + width + 1]);
  };
  if (water === 'river') stream(at(0.7, W) + int(0, 3), 4);
  if (water === 'canals') {
    for (const f of [0.3, 0.72]) stream(at(f, W), 3);
    const row = at(0.2, H);
    for (let c = 0; c < W; c++) for (let r = row; r < row + 3; r++) wet(c, r);
    bands.push([row, row + 2]);
  }
  if (water === 'lake') {
    const lx = at(0.78, W), ly = at(0.2, H), rx = at(0.15, W), ry = at(0.15, H);
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++)
        if (((c - lx) / rx) ** 2 + ((r - ly) / ry) ** 2 < 1 + (rand() - 0.5) * 0.25) wet(c, r);
  }
  if (water === 'coast') {
    shore = at(area < 1 ? 0.86 : 0.8, H);
    for (let c = 0; c < W; c++)
      for (let r = shore + Math.round(Math.sin(c / 6 + (seed % 7)) * 1.4); r < H; r++) wet(c, r);
    shore -= 2;
  }
  const inChannel = x => channels.some(([a, b]) => x + 1 >= a && x <= b);
  const clearOf = (x, list) => { // nudge a street sideways until it is off the water
    for (let d = 0; d < 20; d++)
      for (const n of [x - d, x + d]) if (n > 2 && !list.some(([a, b]) => n + 2 >= a && n <= b)) return n;
    return x;
  };

  const cx = W >> 1;
  let midY = at(0.46, H) + int(0, 3), sq, vs = [], hs = [], sw = 2;
  if (S.grid) {
    sw = area < 1 ? 2 : S.street;
    const edge = area < 1 ? 5 : 8, bwide = area < 1 ? 12 : S.bw, btall = area < 1 ? 12 : S.bh;
    const spread = (size, block) => {
      const n = Math.max(area < 1 ? 1 : 2, Math.round((size - edge * 1.5) / (block + sw))), from = edge, step = (size - edge * 2 - sw) / n;
      return Array.from({ length: n + 1 }, (_, i) => Math.round(from + i * step));
    };
    vs = [...new Set(spread(W, bwide).map(v => clearOf(v, channels)))];
    hs = [...new Set(spread(H, btall).map(v => clearOf(v, bands)))].filter(v => v + sw < shore);
    midY = hs.reduce((a, b) => Math.abs(b - H / 2) < Math.abs(a - H / 2) ? b : a);
    const wide = (v, mid) => type === 'crossroads' && v === mid ? sw + 2 : sw;
    const midX = vs.reduce((a, b) => Math.abs(b - cx) < Math.abs(a - cx) ? b : a);
    for (const x of vs) for (let r = 0; r < shore; r++) for (let i = 0; i < wide(x, midX); i++) road(x + i, r);
    for (const yy of hs) for (let c = 0; c < W; c++) for (let i = 0; i < wide(yy, midY); i++) road(c, yy + i);
  } else {
    // Main street crosses the whole map; lanes run its full height, so roads always connect.
    let y = midY;
    for (let x = 0; x < W; x++) {
      road(x, y); road(x, y + 1);
      if (type !== 'crossroads' && x % 9 === 8) {
        const ny = Math.abs(x - cx) < 14 ? midY : Math.max(midY - 4, Math.min(midY + 4, y + int(-1, 1)));
        road(x, ny); road(x, ny + 1);
        y = ny;
      }
    }
    const lanes = (type === 'crossroads' ? [cx] : setting === 'rural' ? [at(0.22, W) + int(0, 6)] : [at(0.18, W) + int(0, 5), at(0.74, W) + int(0, 4)]).map(x => clearOf(x, channels));
    // Big maps get extra lanes so the far side is not empty.
    if (W > 80 && setting !== 'rural') lanes.push(clearOf(at(0.38, W), channels), clearOf(at(0.9, W), channels));
    for (const x of lanes) for (let r = 0; r < shore; r++) { road(x, r); road(x + 1, r); }

    // Town square (a small green out in the country) with a ring road.
    sq = setting === 'rural' ? { x: cx - 3, y: midY - 2, w: 6, h: 6 } : area < 1 ? { x: cx - 4, y: midY - 3, w: 8, h: 8 } : { x: cx - 6, y: midY - 4, w: 12, h: 10 };
    for (let r = sq.y - 1; r <= sq.y + sq.h; r++)
      for (let c = sq.x - 1; c <= sq.x + sq.w; c++) {
        if (r < sq.y || c < sq.x || r >= sq.y + sq.h || c >= sq.x + sq.w) road(c, r);
        else g[r][c] = T.PLAZA;
      }
  }

  sq ||= { x: cx - 1, y: midY - 1, w: 2, h: 2 };
  const wall = type === 'walled' || era === 'castle' ? { x0: area < 1 ? 2 : 6, y0: area < 1 ? 2 : 5, x1: W - (area < 1 ? 3 : 7), y1: Math.min(H - 6, shore - 2) } : null;
  if (wall)
    for (let r = wall.y0; r <= wall.y1; r++)
      for (let c = wall.x0; c <= wall.x1; c++)
        if ((r === wall.y0 || r === wall.y1 || c === wall.x0 || c === wall.x1) && g[r][c] === T.GRASS)
          g[r][c] = T.RAMPART; // roads stay open and become gates

  const grassOnly = (x0, y0, x1, y1) => {
    for (let r = y0; r <= y1; r++)
      for (let c = x0; c <= x1; c++)
        if (!inside(c, r) || g[r][c] !== T.GRASS) return false;
    return true;
  };

  const buildings = [];
  // spread 0..1 = how far from the square the building may start.
  function place(name, [minW, maxW, minH, maxH], spread, landmark) {
    const w = int(minW, maxW), h = int(minH, maxH);
    const x = Math.round(cx - w / 2 + (rand() * 2 - 1) * spread * (cx - 2));
    const top = Math.round(midY - h / 2 + (rand() * 2 - 1) * spread * (H / 2 - 2));
    if (wall && (x <= wall.x0 || top <= wall.y0 || x + w > wall.x1 || top + h > wall.y1)) return false;
    const gap = landmark ? 1 : P.gap;
    if (!grassOnly(x, top, x + w - 1, top + h - 1)) return false;
    for (let r = top - gap; r < top + h + gap; r++)
      for (let c = x - gap; c < x + w + gap; c++)
        if (g[r]?.[c] === T.WALL || g[r]?.[c] === T.DOOR || g[r]?.[c] === T.RAMPART) return false;

    // Door faces the nearest road or square, straight out, at most 4 tiles away.
    const sides = [
      [x + int(1, w - 2), top, 0, -1], [x + int(1, w - 2), top + h - 1, 0, 1],
      [x, top + int(1, h - 2), -1, 0], [x + w - 1, top + int(1, h - 2), 1, 0],
    ];
    let best = null;
    for (const [dx, dy, sx, sy] of sides) {
      const path = [];
      for (let i = 1; i <= 5; i++) {
        const c = dx + sx * i, r = dy + sy * i, tile = g[r]?.[c];
        if (tile === T.ROAD || tile === T.PLAZA) {
          if (!best || path.length < best.path.length) best = { dx, dy, path };
          break;
        }
        if (tile !== T.GRASS && tile !== T.PATH) break;
        path.push([c, r]);
      }
    }
    if (!best) return false;

    for (const [c, r] of best.path) g[r][c] = T.PATH;
    stamp(name, landmark, x, top, w, h, best.dx, best.dy, int(E.floors[0], E.floors[1]) + P.extraFloor);
    return true;
  }

  function stamp(name, landmark, x, top, w, h, dx, dy, floors) {
    for (let r = top; r < top + h; r++)
      for (let c = x; c < x + w; c++)
        g[r][c] = r === top || r === top + h - 1 || c === x || c === x + w - 1 ? T.WALL : T.FLOOR;
    g[dy][dx] = T.DOOR;
    // Wide buildings split into two rooms with an inner door.
    if (w >= 7) {
      let mid = x + (w >> 1);
      if (mid === dx) mid++;
      for (let r = top + 1; r < top + h - 1; r++) g[r][mid] = T.WALL;
      g[int(top + 2, top + h - 3)][mid] = T.DOOR;
    }
    buildings.push({ name, landmark, x, y: top, w, h, floors, door: [dx, dy] });
  }

  if (!S.grid) {
    const dims = (name) => (E.sizes?.[name] || SIZES[E.names.indexOf(name)]).map(n => area < 1 ? Math.max(5, n - 2) : n);
    for (const name of [...E.names].sort((a, b) => !!E.sizes?.[b] - !!E.sizes?.[a]))
      for (let n = 0; n < 2500 && !place(name, dims(name), Math.min(1, 0.3 + n / 900), true); n++);
    let houses = 0;
    const cap = Math.round((S.houses ? S.houses[density] : P.houses) * area);
    for (let n = 0; n < P.tries * area && houses < cap; n++)
      if (place('House', HOUSE, Math.min(1, (setting === 'rural' ? 0.8 : 0.35) + (n / (P.tries * area)) * 1.3), false)) houses++;
  } else {
    // Blocks are the gaps between streets (and the river): sidewalk ring, then one or two rows of lots.
    const gaps = (size, used) => {
      const out = [];
      for (let i = 0, from = -1; i <= size; i++) {
        const free = i < size && !used(i);
        if (free && from < 0) from = i;
        if (!free && from >= 0) { out.push([from, i - from]); from = -1; }
      }
      return out;
    };
    const lo = wall ? [wall.x0 + 1, wall.y0 + 1] : [1, 1], hi = wall ? [wall.x1 - 1, wall.y1 - 1] : [W - 2, H - 2];
    const xs = gaps(W, c => c < lo[0] || c > hi[0] || g.every((row, r) => r >= shore || (row[c] !== T.GRASS && row[c] !== T.RAMPART)) || inChannel(c));
    const ys = gaps(H, r => r < lo[1] || r > hi[1] || g[r].filter(t => t === T.ROAD || t === T.BRIDGE).length > W / 2 || r >= shore);
    const blocks = [];
    for (const [bx, bw] of xs) for (const [by, bh] of ys)
      if (bw >= 6 && bh >= 6 && grassOnly(bx, by, bx + bw - 1, by + bh - 1))
        blocks.push({ x: bx, y: by, w: bw, h: bh, d: Math.hypot(bx + bw / 2 - cx, by + bh / 2 - midY - sw / 2) });
    blocks.sort((a, b) => a.d - b.d);
    const lots = [];
    blocks.forEach((b, i) => {
      for (let r = b.y; r < b.y + b.h; r++) for (let c = b.x; c < b.x + b.w; c++) g[r][c] = T.PLAZA;
      if (i === 0) { sq = b; return; } // the block nearest the middle is the square
      const iw = b.w - 2, ih = b.h - 2;
      const rows = ih >= 10 ? [[b.y + 1, ih >> 1, true], [b.y + 1 + (ih >> 1), ih - (ih >> 1), false]] : [[b.y + 1, ih, b.y > midY]];
      for (const [top, h, up] of rows)
        for (let x = b.x + 1, left = iw; left >= 4;) {
          let w = Math.min(left, int(S.lot[0], S.lot[1]));
          if (left - w < 5) w = left;
          lots.push({ x, top, w, h, up, d: Math.hypot(x + w / 2 - cx, top + h / 2 - midY) });
          x += w; left -= w;
        }
    });
    lots.sort((a, b) => a.d - b.d);
    lots.forEach((l, i) => {
      const landmark = i < E.names.length;
      if (!landmark && rand() > S.fill[density]) { // empty lot becomes a pocket park
        for (let r = l.top; r < l.top + l.h; r++) for (let c = l.x; c < l.x + l.w; c++) g[r][c] = T.GRASS;
        return;
      }
      const extra = Math.round(TALL[era] * S.tall * (0.3 + rand() * 0.7) * Math.max(0.4, 1 - l.d / 50));
      stamp(landmark ? E.names[i] : 'House', landmark, l.x, l.top, l.w, l.h,
        l.x + int(1, Math.min(l.w - 2, 2)), l.up ? l.top : l.top + l.h - 1,
        int(E.floors[0], E.floors[1]) + P.extraFloor + extra);
    });
    for (const name of E.names) // water or walls left too few lots: fit the rest in wherever there is room
      for (let n = 0; n < 3000 && !buildings.some(b => b.name === name); n++)
        place(name, [5, 7, 5, 6], Math.min(1, 0.3 + n / 1200), true);
  }

  // Cramped maps (walls plus water): anything still missing is built smaller, with a tighter gap.
  for (const name of E.names)
    for (let n = 0; n < 6000 && !buildings.some(b => b.name === name); n++)
      place(name, [4, 6, 4, 5], 1, false);
  for (const b of buildings) if (E.names.includes(b.name)) b.landmark = true;

  // Fenced fields (yards, lots or farm domes depending on era) on the outskirts.
  let fields = 0;
  for (let n = 0; n < 900 * area && fields < (S.grid ? 0 : Math.round((S.fields ? S.fields[density] : P.fields) * area)); n++) {
    const w = int(6, 11), h = int(5, 8), x = int(1, W - w - 2), top = int(1, H - h - 2);
    const far = setting === 'rural' || Math.abs(x + w / 2 - cx) > W * 0.27 || Math.abs(top + h / 2 - midY) > H * 0.28;
    if (!far || !grassOnly(x - 1, top - 1, x + w, top + h)) continue;
    const gate = x + int(2, w - 3);
    for (let r = top; r < top + h; r++)
      for (let c = x; c < x + w; c++) {
        const edge = r === top || r === top + h - 1 || c === x || c === x + w - 1;
        g[r][c] = edge && !(r === top && (c === gate || c === gate + 1)) ? T.FENCE : T.FIELD;
      }
    fields++;
  }

  // Cover: single tiles with clear neighbours, so they can never seal a route.
  const clear = (c, r, base) => {
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) if (g[r + j]?.[c + i] !== base) return false;
    return true;
  };
  // Kerbside cover only takes one lane of a street, so the other lane stays open.
  if (S.grid || era === 'modern')
    for (let r = 2; r < H - 2; r++)
      for (let c = 2; c < W - 2; c++) {
        if (g[r][c] !== T.ROAD || rand() > 0.12) continue;
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const off = g[r + j][c + i], lane = [g[r - j][c - i], g[r + i][c + j], g[r - i][c - j]];
          const near = [-2, -1, 0, 1, 2].some(y => [-2, -1, 0, 1, 2].some(x => [T.COVER, T.DOOR].includes(g[r + y][c + x])));
          if ((off === T.GRASS || off === T.PLAZA) && !near && lane.every(t => t === T.ROAD)) { g[r][c] = T.COVER; break; }
        }
      }
  for (let r = 1; r < H - 1; r++)
    for (let c = 1; c < W - 1; c++) {
      if (clear(c, r, T.PLAZA) && rand() < 0.16) g[r][c] = T.COVER;
      else if (era !== 'modern' && clear(c, r, T.GRASS) && rand() < 0.07) g[r][c] = T.COVER;
    }

  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      const edge = Math.min(r, c, H - 1 - r, W - 1 - c) < 3;
      if (g[r][c] === T.GRASS && rand() < (S.grid ? 0.12 : edge ? (setting === 'rural' ? 0.5 : 0.3) : (setting === 'rural' ? 0.08 : 0.04))) g[r][c] = T.TREE;
    }

  // Attackers enter from the west end of the main street; defenders hold the far side.
  const spawn = (x0) => {
    const out = [];
    for (let x = x0; out.length < 4; x++)
      for (let r = 0; r < H && out.length < 4; r++)
        if ((g[r][x] === T.ROAD || g[r][x] === T.BRIDGE) && Math.abs(r - midY) <= 6) out.push([x, r]);
    return out;
  };
  const spawns = { A: spawn(1), B: spawn(wall ? sq.x + sq.w - 2 : W - 4) };
  const [mx, my] = [sq.x + (sq.w >> 1), sq.y + (sq.h >> 1)];
  if (wall) spawns.B = [[mx, my], [mx + 1, my], [mx, my + 1], [mx + 1, my + 1]]
    .map(([c, r]) => { g[r][c] = T.PLAZA; return [c, r]; });

  // War damage only ever opens ground up (walls to rubble, scars on open ground), so nothing gets sealed off.
  if (condition === 'wartorn') {
    for (const b of buildings) {
      b.ruined = rand() < 0.6;
      for (let r = b.y; r < b.y + b.h; r++)
        for (let c = b.x; c < b.x + b.w; c++) {
          if (g[r][c] === T.WALL && rand() < (b.ruined ? 0.35 : 0.07)) g[r][c] = T.RUBBLE;
          else if (g[r][c] === T.FLOOR && b.ruined && rand() < 0.1) g[r][c] = T.RUBBLE;
        }
    }
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++)
        if ((g[r][c] === T.RAMPART && rand() < 0.14) || (g[r][c] === T.FENCE && rand() < 0.45)) g[r][c] = T.RUBBLE;
    const soft = [T.GRASS, T.ROAD, T.PLAZA, T.PATH, T.FIELD, T.TREE];
    for (let n = 0; n < 34 * area; n++) { // shell craters with rubble thrown around them
      const x = int(2, W - 3), y = int(2, H - 3), radius = 1 + rand() * 1.4;
      for (let r = y - 3; r <= y + 3; r++)
        for (let c = x - 3; c <= x + 3; c++) {
          if (!inside(c, r) || !soft.includes(g[r][c])) continue;
          const d = Math.hypot(c - x, r - y);
          if (d <= radius) g[r][c] = T.CRATER;
          else if (d <= radius + 1.2 && rand() < 0.18) g[r][c] = T.RUBBLE;
        }
    }
  }

  return { seed, era, density, type, setting, water, size, condition, width: W, height: H, tiles: g, buildings, spawns };
}

// Bresenham line of sight. Endpoints are ordered so A sees B exactly when B sees A.
function lineOfSight(town, ax, ay, bx, by) {
  if (by < ay || (by === ay && bx < ax)) [ax, ay, bx, by] = [bx, by, ax, ay];
  const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let x = ax, y = ay, err = dx + dy;
  while (x !== bx || y !== by) {
    const e = 2 * err;
    if (e >= dy) { err += dy; x += sx; }
    if (e <= dx) { err += dx; y += sy; }
    if ((x !== bx || y !== by) && BLOCKS_SIGHT.has(town.tiles[y][x])) return false;
  }
  return true;
}

if (typeof module !== 'undefined')
  module.exports = { generate, lineOfSight, T, WALKABLE, ERAS, TYPES, DENSITY, SETTINGS, WATERS, SIZE_AREA };
