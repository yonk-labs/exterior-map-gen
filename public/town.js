// Seeded town generator: water, roads, square, walls, buildings, farms, cover, trees.
const T = { GRASS: 0, ROAD: 1, PATH: 2, FLOOR: 3, WALL: 4, DOOR: 5, TREE: 6,
  WATER: 7, BRIDGE: 8, PLAZA: 9, FIELD: 10, FENCE: 11, COVER: 12, RAMPART: 13, RUBBLE: 14, CRATER: 15, CLIFF: 16, FORD: 17 };
const WALKABLE = new Set([T.GRASS, T.ROAD, T.PATH, T.FLOOR, T.DOOR, T.BRIDGE, T.PLAZA, T.FIELD, T.RUBBLE, T.CRATER, T.FORD]);
const BLOCKS_SIGHT = new Set([T.WALL, T.DOOR, T.TREE, T.RAMPART]); // doors count as closed

// Landmark names run in the same order as SIZES. floors = [min, max].
// Drawn variants share the base layout. Main Street gives the five landmarks local names.
// The value selects the drawn textures (c_ comic, t_ toon, e_ cel).
const DRAWN = { comic: 'c', comicmedieval: 'c', comicjapan: 'c', comicfuture: 'c', comicrenaissance: 'c', comiccountry: 'c', comicamerican: 'c', comiccolonial: 'c', comicnewyork: 'c', toon: 't', cel: 'e', mainstreet: 'c' };
const BASE = { toon: 'modern', cel: 'comic', mainstreet: 'fifties', renaissance: 'medieval', country: 'victorian', american: 'victorian', colonial: 'victorian', newyork: 'victorian',
  comicrenaissance: 'medieval', comiccountry: 'victorian', comicamerican: 'victorian', comiccolonial: 'victorian', comicnewyork: 'victorian' };
const baseEra = era => BASE[era] || era.replace(/^comic(?=.)/, '');
const PLAYER_COLOURS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00acc1', '#ec407a',
  '#c0ca33', '#3949ab', '#00897b', '#f4511e', '#7cb342', '#d81b60', '#6d4c41', '#546e7a'];
// Player starts: open tiles reachable from `from`, each as far as possible from the ones before it,
// so the first N are well spread for any number of players. No randomness, so it never moves a seed's map.
function spread(g, from, n, exclude, start) {
  const H = g.length, W = g[0].length, open = [T.GRASS, T.ROAD, T.PATH, T.PLAZA, T.BRIDGE];
  const seen = new Set([from[1] * W + from[0]]), todo = [from], spots = [];
  while (todo.length) {
    const [x, y] = todo.pop();
    // Not beside cover: a cart is longer than its tile.
    if (open.includes(g[y][x]) && ![-1, 0, 1].some(j => [-1, 0, 1].some(i => g[y + j]?.[x + i] === T.COVER)) && !exclude?.has(y * W + x) && x > 0 && y > 0 && x < W - 1 && y < H - 1) spots.push([x, y]);
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]])
      if (WALKABLE.has(g[b]?.[a]) && !seen.has(b * W + a)) { seen.add(b * W + a); todo.push([a, b]); }
  }
  spots.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  const gap = spots.map(([x, y]) => -Math.hypot(x - W / 2, y - H / 2)), out = []; // the first is the farthest from the centre
  while (out.length < n && out.length < spots.length) {
    let best = 0;
    for (let i = 1; i < spots.length; i++) if (out.length ? gap[i] > gap[best] : gap[i] < gap[best]) best = i;
    const p = !out.length && start || spots[best];
    out.push(p);
    spots.forEach(([x, y], i) => { const d = Math.hypot(x - p[0], y - p[1]); gap[i] = out.length === 1 ? d : Math.min(gap[i], d); });
  }
  return out;
}
const ERAS = {
  medieval:  { floors: [1, 2], names: ['Inn', 'Temple', 'Smithy', 'Market', 'Hall'] },
  // Europe around 1600. `village`: Rural and Town are low cottages along one winding lane. `house` and `sizes` are footprints like HOUSE
  // and SIZES, `storeys` the landmarks with more floors than a cottage. The second name is the church at the end of its own lane.
  renaissance: { floors: [1, 1], names: ['Alehouse', 'Church', 'Smithy', 'Tithe Barn', 'Manor House'], village: true, house: [4, 5, 4, 5], storeys: { 'Manor House': 2 },
    sizes: { Alehouse: [6, 7, 4, 5], Church: [5, 5, 8, 9], Smithy: [5, 6, 4, 4], 'Tithe Barn': [8, 9, 4, 5], 'Manor House': [6, 7, 5, 5] } },
  castle:    { floors: [1, 2], names: ['Tavern', 'Chapel', 'Armory', 'Market', 'Keep'], sizes: { Keep: [11, 13, 9, 10] } },
  japan:     { floors: [1, 2], names: ['Teahouse', 'Pagoda', 'Forge', 'Market', 'Castle'], sizes: { Castle: [10, 12, 8, 9], Pagoda: [8, 9, 8, 9] } },
  // The same village between 1800 and 1900. `tall` are the extra floors in a big city, like TALL.
  country: { floors: [1, 2], names: ['Inn', 'Church', 'Smithy', 'Hay Barn', 'Bakery'], village: true, house: [5, 6, 4, 5], tall: 2,
    storeys: { Inn: 2, Church: 1, Smithy: 1, 'Hay Barn': 1, Bakery: 2 },
    sizes: { Inn: [7, 8, 5, 5], Church: [5, 5, 9, 10], Smithy: [5, 6, 4, 5], 'Hay Barn': [7, 8, 5, 5], Bakery: [5, 6, 5, 5] } },
  // A settlement in the woods of America, 1800 to 1900. Shops are deeper than they are wide, with the gable behind a false front.
  american: { floors: [1, 2], names: ['General Store', 'Church', 'Blacksmith', 'Feed Store', 'Post Office'], village: true, house: [5, 8, 4, 5], tall: 2,
    storeys: { 'General Store': 1, Church: 1, Blacksmith: 1, 'Feed Store': 2, 'Post Office': 1 },
    sizes: { 'General Store': [5, 6, 6, 7], Church: [5, 5, 8, 9], Blacksmith: [5, 6, 4, 5], 'Feed Store': [5, 6, 6, 7], 'Post Office': [5, 5, 5, 6] } },
  // New York between 1700 and 1800. `port`: the houses stand side by side along the lane, on the coast it ends at a wharf, and a harbor has tall ships.
  colonial: { floors: [2, 3], names: ['Tavern', 'Church', 'Cooper', 'Dry Goods', 'Ship Chandler'], village: true, port: true, house: [4, 6, 5, 7], tall: 1,
    storeys: { Tavern: 2, Church: 1, Cooper: 2, 'Dry Goods': 2, 'Ship Chandler': 3 },
    sizes: { Tavern: [5, 6, 5, 6], Church: [5, 5, 8, 9], Cooper: [4, 5, 5, 6], 'Dry Goods': [4, 5, 5, 7], 'Ship Chandler': [5, 5, 6, 7] } },
  // New York around 1900. `rows`: tenements stand wall to wall behind a pavement, along every street. `plan` has the blocks and lots of its streets.
  newyork: { floors: [4, 5], names: ['Saloon', 'Delicatessen', 'Tailor', 'Dry Goods', 'Pharmacy'], rows: true, house: [4, 6, 7, 9], tall: 1,
    sizes: { Saloon: [5, 6, 7, 8], Delicatessen: [5, 6, 7, 8], Tailor: [5, 6, 7, 8], 'Dry Goods': [5, 6, 7, 8], Pharmacy: [5, 6, 7, 8] },
    plan: { downtown: { edge: 4, bh: 18 }, city: { edge: 4, bh: 20 }, alley: { strip: { depth: 8, road: 4, walk: 0 } } } },
  west:      { floors: [1, 2], names: ['Saloon', 'Bank', 'Blacksmith', 'General Store', 'Sheriff'] },
  victorian: { floors: [2, 3], names: ['Pub', 'Library', 'Foundry', 'Shop', 'Town Hall'] },
  comic:     { floors: [2, 4], names: ['Diner', 'Clinic', 'Pharmacy', 'Pawn Shop', 'Station No. 7'] },
  modern:    { floors: [1, 3], names: ['Diner', 'Bank', 'Garage', 'Market', 'City Hall'] },
  fifties:   { floors: [1, 2], names: ['Diner', 'Barber', 'Gas Station', 'Grocery', 'City Hall'] },
  mainstreet: {
    floors: [1, 2], names: ["Rita's Diner", 'Bijou Theater', 'WFM Radio', 'Pharmacy', 'General Store'],
    // Extra destinations use existing lots, so even a tiny map keeps its 1950s layout.
    destinations: ['Library', 'Skyview Drive-In', "Gus's Gas", 'Maple Falls High', 'Wonder Wheel', "Sal's Barbershop", 'Post Office', 'Spin City Records', 'Maple Falls Bank',
      "Pip's Garage", "Hank's Hardware", 'Starlite Motel', 'Bakery', 'Florist', 'Soda Pop', 'Maple Lanes', 'Daily News', 'Clock Shop',
      'Maple Books', 'Five & Dime', 'Gem Jewelers', "Rosa's Trading Post", 'Town Arcade', 'Hi-Fi Repair', 'Ice Cream'],
  },
  nineties:  { floors: [1, 3], names: ['Video Rental', 'Coffee Shop', 'Arcade', 'Mall', 'City Hall'] },
  future:    { floors: [2, 5], names: ['Cantina', 'Shrine', 'Fabricator', 'Depot', 'Council'] },
};
ERAS.comicmedieval = ERAS.medieval;
ERAS.comicjapan = ERAS.japan;
ERAS.comicfuture = ERAS.future;
for (const era of ['renaissance', 'country', 'american', 'colonial', 'newyork']) ERAS['comic' + era] = ERAS[era];
ERAS.toon = ERAS.modern;
ERAS.cel = ERAS.comic;
const SIZES = [[9, 11, 7, 8], [7, 9, 8, 9], [6, 8, 5, 6], [6, 8, 5, 6], [9, 11, 6, 7]]; // minW maxW minH maxH
const HOUSE = [4, 7, 4, 6];
const DENSITY = {
  low:    { tries: 1500, houses: 12, gap: 2, fields: 14, extraFloor: 0 },
  medium: { tries: 3000, houses: 24, gap: 1, fields: 9, extraFloor: 0 },
  high:   { tries: 6000, houses: 99, gap: 1, fields: 4, extraFloor: 1 },
};
const TYPES = ['village', 'crossroads', 'walled'];
const TERRAINS = ['woodland', 'desert', 'jungle'];
const WATERS = ['none', 'river', 'canals', 'lake', 'coast'];
const SIZE_AREA = { small: 0.5, standard: 1, large: 1.5, huge: 2, massive: 3 }; // map area against the standard 72x52
// Open land has two larger sizes, a landscape of its own, and a choice of hills.
const LAND_AREA = { ...SIZE_AREA, giant: 4, vast: 8 }, LANDSCAPES = [...TERRAINS, 'alien'], HILLS = ['plateaus', 'rolling', 'hilly'];
// Downtown and city are street grids cut into lots. street/bw/bh are tiles; fill is indexed by density.
const SETTINGS = {
  rural:    { houses: { low: 4, medium: 9, high: 15 }, fields: { low: 20, medium: 16, high: 12 } },
  town:     {},
  harbor:   { waterfront: true },
  industrial: { industrial: true },
  factory:  { indoor: true },
  camp:     { military: true },
  base:     { military: true },
  battlefield: { battlefield: true },
  forest:   { wilderness: true },
  jungle:   { wilderness: true },
  openland: { open: true },
  // A fort: `fortress` fills the map, `siege` keeps it to a third and leaves the rest to the attackers.
  fortress: { fort: true },
  siege:    { fort: true },
  downtown: { grid: true, street: 2, bw: 14, bh: 14, lot: [5, 8], tall: 0.6, fill: { low: 0.55, medium: 0.8, high: 1 } },
  city:     { grid: true, street: 3, bw: 20, bh: 14, lot: [6, 10], tall: 1, fill: { low: 0.65, medium: 0.85, high: 1 } },
  // Long narrow battle maps: one corridor with buildings down both sides, fought from end to end.
  street:   { strip: { depth: 7, road: 6, walk: 1 }, tall: 0.15 },
  alley:    { strip: { depth: 6, road: 4, walk: 0 }, tall: 0.3 },
};
const TALL = { castle: 2, japan: 2, west: 2, medieval: 2, victorian: 3, modern: 7, comic: 5, fifties: 3, nineties: 6, future: 10 }; // extra floors in a big city

const MOTOR = ['fifties', 'modern', 'nineties', 'comic']; // eras with cars parked at the kerb

// 'auto': how likely each place is to have church, courthouse, police and fire.
const CIVIC_ODDS = { rural: [0.6, 0.05, 0.15, 0.2], town: [0.55, 0.35, 0.6, 0.5], downtown: [0.45, 0.6, 0.8, 0.7], city: [0.8, 0.8, 0.95, 0.9], street: [0.35, 0.2, 0.45, 0.35], alley: [0.1, 0.05, 0.2, 0.15] };
const OUTSKIRTS = { none: 0, narrow: 16, medium: 30, wide: 48 }; // squares of open country on each side of a town
function autoCivic(seed, setting, size) {
  const small = size === 'small' ? 0.6 : 1;
  return Object.keys(CIVIC).filter((kind, i) => {
    const v = Math.sin((seed + 1) * 91.17 + i * 47.93) * 43758.5453; // its own dice, so the streets don't change
    return v - Math.floor(v) < CIVIC_ODDS[setting][i] * small;
  });
}

// Optional civic buildings, named to suit the era.
const CIVIC = {
  church: { medieval: 'Cathedral', castle: 'Cathedral', japan: 'Great Shrine', west: 'Church', victorian: 'Church', modern: 'Church', comic: 'Church', fifties: 'Church', nineties: 'Church', future: 'Cathedral' },
  court:  { medieval: 'Courthouse', castle: 'Magistrate', japan: 'Magistrate', west: 'Courthouse', victorian: 'Courthouse', modern: 'Courthouse', comic: 'Courthouse', fifties: 'Courthouse', nineties: 'Courthouse', future: 'Tribunal' },
  police: { medieval: 'Watch House', castle: 'Guardhouse', japan: 'Guardhouse', west: 'Jail', victorian: 'Police', modern: 'Police', comic: 'Police', fifties: 'Police', nineties: 'Police', future: 'Security' },
  fire:   { medieval: 'Fire Watch', castle: 'Fire Watch', japan: 'Fire Tower', west: 'Fire Hall', victorian: 'Fire Station', modern: 'Fire Station', comic: 'Fire Station', fifties: 'Fire Station', nineties: 'Fire Station', future: 'Rescue Hub' },
};
const CIVIC_SIZES = { church: [9, 10, 8, 9], court: [9, 10, 7, 8], police: [7, 8, 6, 7], fire: [7, 9, 6, 7] };

function generate({ seed = 7, era = 'medieval', density = 'medium', type = 'village', setting = 'town', terrain = 'woodland', water = 'none', size = 'standard', condition = 'intact', civic = [], neighborhoods = true, vehicles = 1, warehouses = false, flooding = 'dry', hills = 'plateaus', stations = 'grass', bases = 'normal', outskirts = 'none', fort: kind = 'star' } = {}) {
  for (const [key, value, known] of [['setting', setting, SETTINGS], ['era', era, ERAS], ['density', density, DENSITY], ['outskirts', outskirts, OUTSKIRTS], ['fort', kind, FORTS], ...(civic === 'auto' ? [] : civic.map(c => ['civic', c, CIVIC]))])
    if (!Object.hasOwn(known, value)) throw new Error(`generate: ${key} ${value} is not one of ${Object.keys(known).join(', ')}`);
  const S = { ...SETTINGS[setting], ...ERAS[era].plan?.[setting] }, strip = S.strip, area = (S.open ? LAND_AREA : SIZE_AREA)[size] || SIZE_AREA.huge;
  // In a strip the size is its length; how wide it is depends only on what runs down it.
  const W = Math.round((strip ? 112 : 72) * Math.sqrt(area));
  const H = strip ? 2 * (strip.depth + strip.walk) + strip.road + 2 * strip.walk + 8 + (water === 'coast' ? 6 : 0) : Math.round(52 * Math.sqrt(area));
  const base = baseEra(era), E = ERAS[era], P = DENSITY[density], at = (f, n) => Math.round(f * n);
  const flood = strip ? 'none' : water; // a strip lays its own water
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

  // War damage only ever opens ground up (walls to rubble, scars on open ground), so nothing gets sealed off.
  function damage(buildings, fort, port) {
    for (const b of buildings) {
      b.ruined = rand() < 0.6;
      for (let r = b.y; r < b.y + b.h; r++)
        for (let c = b.x; c < b.x + b.w; c++) {
          // In a strip only front walls fall: end walls stop long shots, back walls stop a way round.
          if (strip && (c === b.x || c === b.x + b.w - 1 || r === (b.door[1] === b.y ? b.y + b.h - 1 : b.y))) continue;
          if (g[r][c] === T.WALL && rand() < (b.ruined ? 0.35 : 0.07)) g[r][c] = T.RUBBLE;
          else if (g[r][c] === T.FLOOR && b.ruined && rand() < 0.1) g[r][c] = T.RUBBLE;
        }
    }
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++) {
        // Keep solid scenery in sync with its collision footprint.
        if ((port && r > port.road) || (S.industrial && g[r][c] === T.RAMPART)) continue;
        if (fort && r === fort.y1 && Math.abs(c - fort.gate[0]) === 2) continue; // gate posts
        if ((g[r][c] === T.RAMPART && rand() < 0.14) || (g[r][c] === T.FENCE && !strip && rand() < 0.45)) g[r][c] = T.RUBBLE;
      }
    const soft = [T.GRASS, T.ROAD, T.PLAZA, T.PATH, T.FIELD, T.TREE];
    for (let n = 0; n < 34 * area; n++) { // shell craters with rubble thrown around them
      const x = int(2, W - 3), y = int(2, H - 3), radius = 1 + rand() * 1.4;
      for (let r = y - 3; r <= y + 3; r++)
        for (let c = x - 3; c <= x + 3; c++) {
          if (!inside(c, r) || !soft.includes(g[r][c])) continue;
          const pad = fort?.helipad;
          if (pad && c >= pad.x && r >= pad.y && c < pad.x+pad.w && r < pad.y+pad.h) continue;
          const d = Math.hypot(c - x, r - y);
          if (d <= radius) g[r][c] = T.CRATER;
          else if (d <= radius + 1.2 && rand() < 0.18) g[r][c] = T.RUBBLE;
        }
    }
  }

  if (S.open) {
    const town = { seed, era, density, type: 'village', setting, water: water === 'canals' ? 'river' : water, size, condition: 'intact',
      terrain: LANDSCAPES.includes(terrain) ? terrain : 'woodland', hills: HILLS.includes(hills) ? hills : 'plateaus', ...(bases === 'large' && { bases }),
      width: W, height: H, lot: null, tiles: g, buildings: [] };
    openMap(town, rand, int);
    return town;
  }

  if (S.fort) {
    const town = { seed, era, density, type: 'village', setting, water: water === 'none' ? 'none' : 'moat', size, condition: condition === 'wartorn' ? condition : 'intact',
      terrain: LANDSCAPES.includes(terrain) ? terrain : 'woodland', width: W, height: H, lot: null, tiles: g, buildings: [] };
    const reach = setting === 'fortress' ? OUTSKIRTS[outskirts] : 0; if (reach) town.outskirts = outskirts;
    fortMap(town, rand, int, kind === 'auto' ? FORTS.auto(era) : kind, reach);
    return town;
  }

  if (S.wilderness) {
    const town = { seed, era, density, type:'village', setting, water:'none', size, condition:'intact',
      terrain:setting==='jungle'?'jungle':'woodland', width:W, height:H, lot:null, tiles:g, buildings:[] };
    wildernessMap(town,rand,int);
    town.players = spread(g,town.spawns.A[0],16);
    return town;
  }

  if (S.battlefield) {
    const town = { seed, era, density, type:'village', setting, water, size, condition:'wartorn',
      terrain:TERRAINS.includes(terrain) ? terrain : 'woodland', width:W, height:H, lot:null, tiles:g, buildings:[] };
    battlefieldMap(town, rand, int, flooding);
    const reserved = new Set();
    g.forEach((row,y)=>row.forEach((t,x)=>{ if (t===T.PLAZA) reserved.add(y*W+x); }));
    town.players = spread(g, town.spawns.A[0], 16, reserved);
    return town;
  }

  if (S.indoor) {
    const town = { seed, era, density, type, setting, water:'none', size, condition:'intact', width:W, height:H, lot:null, tiles:g, buildings:[] };
    factoryMap(town, int);
    town.players = spread(g, town.spawns.A[0], 16);
    return town;
  }

  // Open country round it is laid last. What runs off the edge goes on out there, and is read before any damage.
  const reach = strip ? 0 : OUTSKIRTS[outskirts], edges = () => reach && [[...g[0]], [...g[H - 1]], g.map(r => r[0]), g.map(r => r[W - 1])];

  if (S.military || S.waterfront || S.industrial) {
    const town = { seed, era, density, type, setting, water, size, condition, width: W, height: H, lot: null, tiles: g, buildings: [] };
    town.terrain = TERRAINS.includes(terrain) ? terrain : 'woodland';
    if (S.waterfront) {
      town.water = 'coast';
      harborMap(town, rand, int, vehicles);
    } else if (S.industrial) {
      town.water = 'none';
      industrialMap(town, rand, int, vehicles, warehouses);
    } else militaryMap(town, rand, int, vehicles, road);
    const rim = edges();
    if (condition === 'wartorn') damage(town.buildings, town.military, town.harbor);
    // Fit interiors after damage so ruined shells keep their breaches and rubble.
    if (S.industrial && warehouses) for (const b of town.buildings)
      if (!b.ruined && openWorks(b)) fitWorks(town,b);
    // Long vehicles extend past their centre tile in walk mode.
    const occupied = new Set();
    for (const { x, y } of town.military?.vehicles || [])
      for (let d = -2; d <= 2; d++) occupied.add((y+d)*W+x);
    town.players = spread(g, town.spawns.A[0], 16, occupied);
    // Spare vehicles leave last and give back the ground they stood on, so craters and starts stay put.
    for (const [site, long] of [[town.military, 1], [town.industrial, 3]])
      if (site) site.vehicles = site.vehicles.filter(({ x, y, spare }) => {
        if (spare !== undefined) for (let r = y; r < y + long; r++) g[r][x] = spare;
        return spare === undefined;
      });
    if (town.harbor && E.port) board(town);
    const { military: f, harbor: port } = town;
    if (reach) surround(Object.assign(town, { outskirts }), reach, rim, f ? [f.gate[0], (f.y0 + f.y1) >> 1] : [W >> 1, port ? port.road + 1 : H >> 1], false, rand, int);
    return town;
  }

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
  if (flood === 'river') stream(at(0.7, W) + int(0, 3), 4);
  if (flood === 'canals') {
    for (const f of [0.3, 0.72]) stream(at(f, W), 3);
    const row = at(0.2, H);
    for (let c = 0; c < W; c++) for (let r = row; r < row + 3; r++) wet(c, r);
    bands.push([row, row + 2]);
  }
  if (flood === 'lake') {
    const lx = at(0.78, W), ly = at(0.2, H), rx = at(0.15, W), ry = at(0.15, H);
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++)
        if (((c - lx) / rx) ** 2 + ((r - ly) / ry) ** 2 < 1 + (rand() - 0.5) * 0.25) wet(c, r);
  }
  if (flood === 'coast') {
    shore = at(area < 1 ? (E.port && !S.grid ? 0.72 : 0.86) : 0.8, H);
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
  let midY = at(0.46, H) + int(0, 3), sq, vs = [], hs = [], sw = 2, lane, south, well, churchyard, wharf, roomy = true, avenues; // the last seven are for villages and rows of tenements
  if (strip) {
    midY = 1 + strip.depth + 2 * strip.walk + 3 + (strip.road >> 1); // roads are laid with the buildings, below
  } else if (S.grid) {
    sw = area < 1 ? 2 : S.street;
    const edge = S.edge || (area < 1 ? 5 : 8), bwide = area < 1 ? 12 : S.bw, btall = area < 1 ? 12 : S.bh;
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
  } else if (E.village) {
    // One lane winds across the map beside a green. It moves at most one tile sideways at a time, and not at all over water.
    const wind = (n, mid, reach, straight, lay) => {
      const a = rand() * 6.3, b = rand() * 6.3, run = [];
      for (let i = 0, v; i < n; i++) {
        const want = Math.round(mid + reach * (0.65 * Math.sin(i / 10 + a) + 0.35 * Math.sin(i / 5 + b)));
        v = v === undefined ? want : straight(i) ? v : v + Math.sign(want - v);
        lay(i, v); lay(i, v + 1);
        run.push(v);
      }
      return run;
    };
    lane = wind(W, midY, area < 1 ? 3 : 4, inChannel, (x, y) => road(x, y));
    const across = [...(type === 'crossroads' ? [0.5] : []), ...(setting === 'rural' ? (E.port && flood === 'coast' && type !== 'crossroads' ? [0.3] : []) : area < 1 ? [0.2] : [0.18, 0.8]), ...(W > 80 ? [0.34, 0.66] : [])];
    for (const f of across) {
      const out = E.port && flood === 'coast' && f === across[0]; // straight on over the sea, as a wharf with a ship beside it
      const run = wind(out ? H - 1 : shore, clearOf(at(f, W), channels), 3, r => bands.some(([a, b]) => r >= a - 2 && r <= b + 2) || (out && r >= shore - 2), (r, x) => road(x, r));
      if (!out) continue;
      const x = run[H - 2], y = g.findIndex((row, r) => r >= shore - 2 && row.slice(x - 5, x + 7).every(t => t === T.WATER || t === T.BRIDGE)), h = Math.min(11, H - y - 2), brig = h > 8, w = brig ? 4 : 3;
      wharf = { piers: [{ x, y, w: 2, h: H - 1 - y }], ships: y > 0 && h >= 5 ? [fitOut({ kind: brig ? 'brig' : 'sloop', x: x > cx ? x - w - 1 : x + 3, y: y + 1, w, h, color: 1, pier: 0 })] : [] };
    }
    // The church goes on the other side of the lane from the green, and both keep off the water.
    south = flood === 'canals' ? -1 : flood === 'coast' || rand() < 0.5 ? 1 : -1;
    const near = lane.slice(cx - 3, cx + 3), edge = south > 0 ? Math.max(...near) + 2 : Math.min(...near) - 1;
    sq = { x: cx - 3, y: south > 0 ? edge : edge - 3, w: 6, h: 4 };
    for (let c = sq.x; c < sq.x + sq.w; c++)
      for (let r = south > 0 ? lane[c] + 2 : sq.y; r < (south > 0 ? sq.y + sq.h : lane[c]); r++) if (g[r][c] === T.GRASS) g[r][c] = T.PLAZA;
    well = [sq.x + 1, sq.y + 1];
    g[well[1]][well[0]] = T.COVER;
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
    if (E.rows) avenues = lanes;

    // Town square (a small green out in the country) with a ring road.
    sq = setting === 'rural' ? { x: cx - 3, y: midY - 2, w: 6, h: 6 } : area < 1 ? { x: cx - 4, y: midY - 3, w: 8, h: 8 } : { x: cx - 6, y: midY - 4, w: 12, h: 10 };
    for (let r = sq.y - 1; r <= sq.y + sq.h; r++)
      for (let c = sq.x - 1; c <= sq.x + sq.w; c++) {
        if (r < sq.y || c < sq.x || r >= sq.y + sq.h || c >= sq.x + sq.w) road(c, r);
        else g[r][c] = T.PLAZA;
      }
  }

  sq ||= { x: cx - 1, y: midY - 1, w: 2, h: 2 };
  const wall = !strip && (type === 'walled' || base === 'castle') ? { x0: area < 1 ? 2 : 6, y0: area < 1 ? 2 : 5, x1: W - (area < 1 ? 3 : 7), y1: Math.min(H - 6, shore - 2) } : null;
  if (wall && S.edge) Object.assign(wall, { x0: 2, y0: 2, x1: W - 3, y1: Math.min(H - 3, shore - 2) }); // outside the outer streets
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

  if (civic === 'auto') civic = E.village && !S.grid && !strip ? [] : autoCivic(seed, setting, size); // a village has its church already
  const civicName = Object.fromEntries(civic.map(kind => [setting === 'city' && CIVIC[kind][base] === 'Church' ? 'Cathedral' : CIVIC[kind][base], kind]));
  const names = [...E.names, ...Object.keys(civicName)];
  const buildings = [];
  // spread 0..1 = how far from the square the building may start.
  function place(name, [minW, maxW, minH, maxH], spread, landmark) {
    const w = int(minW, maxW), h = int(minH, maxH);
    const x = Math.round(cx - w / 2 + (rand() * 2 - 1) * spread * (cx - 2));
    const top = Math.round(midY - h / 2 + (rand() * 2 - 1) * spread * (H / 2 - 2));
    if (wall && (x <= wall.x0 || top <= wall.y0 || x + w > wall.x1 || top + h > wall.y1)) return false;
    const gap = (landmark ? 1 : P.gap) + (lane && roomy ? 1 : 0), verge = lane && roomy ? 1 : 0; // in a village nothing stands right on the lane
    if (!grassOnly(x - verge, top - verge, x + w - 1 + verge, top + h - 1 + verge)) return false;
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
    stamp(name, landmark, x, top, w, h, best.dx, best.dy, E.storeys?.[name] || int(E.floors[0], E.floors[1]) + P.extraFloor);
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

  // A street or alley from the west edge to the east. It jogs sideways every so often, so no one
  // can shoot the whole length, and water crosses it as bridges to fight over.
  function corridor() {
    const { depth, road: wide, walk } = strip;
    const crossings = ({ river: [[0.6, 4]], canals: [[0.3, 3], [0.7, 3]], lake: [[0.5, 8]] }[water] || [])
      .map(([f, w]) => [at(f, W), at(f, W) + w - 1]);
    const overWater = c => crossings.some(([a, b]) => c >= a && c <= b);
    const lane = type === 'crossroads' ? [cx - 2, cx + 1] : null;
    // The legs sit half a width and a sidewalk either side of the middle, so two in a row share no straight line.
    const home = 1 + depth + 2 * walk + 3, shift = (wide >> 1) + walk, tops = [], ends = [];
    for (let x = 0, side = rand() < 0.5 ? -1 : 1; x < W; side = -side) {
      let run = int(12, 18);
      while (overWater(x + run) || overWater(x + run + 3)) run++; // bend on dry land
      for (let i = 0; i < run && x < W; i++, x++) {
        const top = home + side * shift, cross = i < 3 && x >= run / 2 && tops.length; // where two legs meet
        tops.push(cross ? Math.min(top, home - side * shift) : top);
        ends.push((cross ? Math.max(top, home - side * shift) : top) + wide);
      }
    }
    for (let c = 0; c < W; c++)
      for (let r = tops[c] - walk; r < ends[c] + walk; r++) {
        if (overWater(c)) { g[r][c] = T.BRIDGE; continue; }
        g[r][c] = r >= tops[c] && r < ends[c] ? T.ROAD : T.PLAZA;
      }
    for (const [a, b] of crossings)
      for (let c = a; c <= b; c++)
        for (let r = 0; r < H; r++) if (g[r][c] !== T.BRIDGE) g[r][c] = T.WATER;
    if (water === 'coast')
      for (let r = H - 6; r < H; r++) for (let c = 0; c < W; c++) g[r][c] = T.WATER;
    if (lane) for (let r = 0; r < H; r++) for (let c = lane[0]; c <= lane[1]; c++) if (g[r][c] !== T.WATER && g[r][c] !== T.BRIDGE) g[r][c] = T.ROAD;

    // Lots along both sides: runs of buildings, mostly wall to wall, with the odd nook to duck into.
    const lots = [];
    const taken = c => overWater(c) || (lane && c >= lane[0] && c <= lane[1]);
    for (const north of [true, false])
      for (let x = 1; x < W - 1;) {
        const front = c => north ? tops[c] - walk - 1 : ends[c] + walk, line = north ? tops : ends;
        let w = 0;
        while (w < 8 && x + w < W - 1 && !taken(x + w) && line[x + w] === line[x]) w++;
        if (w >= 5) {
          w = Math.min(w, E.rows ? int(4, 6) : int(5, 8));
          lots.push({ x, w, north, top: north ? front(x) - depth + 1 : front(x), front: front(x) });
          x += w;
          if (rand() > 0.3) continue;
          w = int(1, 2);
        } else w = Math.max(1, w);
        // A nook: a shallow recess with a fence across the back.
        for (let c = x; c < x + w && c < W - 1; c++) {
          if (taken(c)) continue;
          const step = north ? -1 : 1;
          for (let i = 0; i < 2; i++) g[front(c) + i * step][c] = T.PATH;
          g[front(c) + 2 * step][c] = T.FENCE;
        }
        x += w;
      }
    // Fence off the ground behind, so the only way from end to end is down the middle.
    const open = [T.ROAD, T.PLAZA, T.PATH, T.BRIDGE];
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++)
        if (g[r][c] === T.GRASS && [-1, 0, 1].some(j => [-1, 0, 1].some(i => open.includes(g[r + j]?.[c + i])))) g[r][c] = T.FENCE;
    // Landmarks go to lots picked at random, spread along the whole length.
    const order = lots.map((l, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
    lots.forEach((l, i) => {
      const name = names[order.indexOf(i)];
      const extra = Math.round((E.tall || TALL[base]) * S.tall * rand());
      const door = l.x + int(1, l.w - 2);
      stamp(name || 'House', !!name, l.x, l.top, l.w, depth, door, l.north ? l.front : l.top, int(E.floors[0], E.floors[1]) + P.extraFloor + extra);
    });

    // Cover every few steps, swapping sides, never in front of a door.
    for (let x = 6, side = 0; x < W - 6; x += int(4, 6), side ^= 1) {
      const r = side ? ends[x] - 1 : tops[x];
      const beside = [g[r - 1]?.[x], g[r + 1]?.[x], g[r][x - 1], g[r][x + 1]];
      if (g[r][x] === T.ROAD && !beside.includes(T.DOOR) && !beside.includes(T.COVER) && !beside.includes(T.PATH) && beside[2] === T.ROAD && beside[3] === T.ROAD) g[r][x] = T.COVER;
      const mid = tops[x] + (wide >> 1) - (side ? 1 : 0);
      if (wide >= 6 && rand() < 0.35 && g[mid][x + 2] === T.ROAD && g[mid][x + 1] === T.ROAD && g[mid][x + 3] === T.ROAD) g[mid][x + 2] = T.COVER;
    }
  }

  // Residential streets: rows of like-sized houses, each in a fenced yard with a gate onto the street.
  function suburbs(quota) {
    let made = 0;
    const YW = 7, YH = 7; // one yard, fences shared with the neighbours
    for (let n = 0; n < 2500 && quota > 0; n++) {
      const k = n < 300 ? 4 : n < 700 ? 3 : 2, both = n < 1300;
      const wide = k * YW + 1, high = (both ? 2 : 1) * YH + 1;
      if (W - wide < 4 || H - high < 4) continue;
      const x0 = int(2, W - wide - 2), y0 = int(2, H - high - 2), s = y0 + YH; // the street runs along row s
      if (wall && (x0 <= wall.x0 || y0 <= wall.y0 || x0 + wide > wall.x1 || y0 + high > wall.y1)) continue;
      if (!grassOnly(x0, y0, x0 + wide - 1, y0 + high - 1)) continue;
      // The new street has to meet an existing road within a few tiles of either end.
      let link;
      for (const [from, step] of [[x0 - 1, -1], [x0 + wide, 1]]) {
        const run = [];
        for (let c = from; run.length < 10; c += step) {
          if (g[s][c] === T.ROAD) { link ||= run; break; }
          if (g[s][c] !== T.GRASS) break;
          run.push(c);
        }
      }
      if (!link) continue;
      for (const c of link) g[s][c] = T.ROAD;
      for (let c = x0; c < x0 + wide; c++) g[s][c] = T.ROAD;
      for (const up of both ? [true, false] : [true])
        for (let i = 0; i < k; i++) {
          const x = x0 + i * YW, top = up ? y0 : s + 1;
          for (let r = top; r < top + YH; r++)
            for (let c = x; c <= x + YW; c++)
              if (r === top || r === top + YH - 1 || c === x || c === x + YW) g[r][c] = T.FENCE;
          const w = int(4, 5), h = 4, hx = x + 1 + int(0, 6 - w), hy = up ? top + 1 : top + 2;
          const dx = hx + int(1, w - 2), dy = up ? hy + h - 1 : hy;
          g[up ? dy + 1 : dy - 1][dx] = T.PATH;
          g[up ? dy + 2 : dy - 2][dx] = T.PATH; // the gate
          stamp('House', false, hx, hy, w, h, dx, dy, int(E.floors[0], Math.min(E.floors[0] + 1, E.floors[1])) + P.extraFloor);
          buildings[buildings.length - 1].yard = true;
          made++;
        }
      quota--;
    }
    return made;
  }

  // The village church stands at the end of a lane of its own, in a walled churchyard. Where there is no room it gets a lot like any other.
  function churchLane() {
    const name = E.names[1], [w, , short, long] = E.sizes[name], side = -south;
    for (let n = 0; n < 400 && !churchyard; n++) {
      const x = Math.round(cx + (rand() * 2 - 1) * W * 0.32), len = int(3, n < 200 ? 8 : 4), h = int(short, long) - (area < 1 ? 2 : 0);
      if (!(lane[x] >= 0)) continue;
      const row = k => lane[x] + (side > 0 ? 1 : 0) + side * k, span = (a, b) => [Math.min(row(a), row(b)), Math.max(row(a), row(b))];
      let v = x;
      const way = Array.from({ length: len }, (_, k) => k > 1 && k % 2 ? v += int(-1, 1) : v), left = v - (w >> 1);
      // From the lane: the road, the gate in the wall, a step of grass, the church, a strip behind it and the back wall.
      const [y0, y1] = span(len + 1, len + 4 + h), [r0, r1] = span(3, len);
      if (wall && (left - 3 <= wall.x0 || left + w + 2 >= wall.x1 || y0 - 1 <= wall.y0 || y1 + 1 >= wall.y1)) continue;
      if (!grassOnly(left - 3, y0 - 1, left + w + 2, y1 + 1) || !grassOnly(x - 3, r0, x + 4, r1)) continue;
      way.forEach((c, k) => { road(c, row(k + 1)); road(c + 1, row(k + 1)); });
      for (let c = left - 2; c < left + w + 2; c++)
        for (let r = y0; r <= y1; r++)
          if ((c === left - 2 || c === left + w + 1 || r === y0 || r === y1) && !(r === row(len + 1) && Math.abs(c - v) < 2)) g[r][c] = T.FENCE;
      for (const k of [1, 2]) g[row(len + k)][v] = T.PATH;
      stamp(name, true, left, span(len + 3, len + 2 + h)[0], w, h, v, row(len + 3), E.floors[0]);
      churchyard = { x: left - 2, y: y0, w: w + 4, h: y1 - y0 + 1 };
    }
  }

  // A port town: narrow houses side by side along the lane, most of them with a gable to it, and the shops nearest to the green.
  function terrace(cap) {
    const lots = [], [narrow, wide, short, long] = E.house;
    for (const side of [-1, 1]) for (let x = 2; x < W - wide - 1;) {
      const eaves = rand() < 0.25, w = eaves ? wide : int(narrow, wide - 1), h = eaves ? short : int(short, long), run = lane.slice(x, x + w);
      const walk = side > 0 ? Math.max(...run) + 2 : Math.min(...run) - 1, top = side > 0 ? walk + 1 : walk - h, y0 = Math.min(walk, top), y1 = Math.max(walk, top + h - 1);
      const open = g.slice(Math.max(0, y0 - (side < 0)), y1 + 1 + (side > 0)).every(row => row.slice(x - 1, x + w + 1).every(t => t !== T.ROAD && t !== T.PLAZA)); // at the back as well
      if (!open || !grassOnly(x, y0, x + w - 1, y1) || (wall && (x <= wall.x0 || top <= wall.y0 || x + w > wall.x1 || top + h > wall.y1))) { x++; continue; }
      lots.push({ x, top, w, h, walk, side });
      x += w + (rand() < 0.3 ? 0 : rand() < 0.8 ? 1 : 3);
    }
    const off = l => Math.abs(l.x + l.w / 2 - cx), shops = E.names.filter(n => !buildings.some(b => b.name === n));
    lots.sort((a, b) => off(a) - off(b) || a.side - b.side).slice(0, cap + shops.length).forEach(({ x, top, w, h, walk, side }, i) => {
      for (let c = x; c < x + w; c++) for (let r = walk; g[r][c] === T.GRASS; r -= side) g[r][c] = T.PATH;
      stamp(shops[i] || 'House', i < shops.length, x, top, w, h, x + int(1, w - 2), side > 0 ? top : top + h - 1, E.storeys[shops[i]] || int(E.floors[0], E.floors[1]));
    });
    return Math.max(0, Math.min(cap, lots.length - shops.length));
  }

  // Tenements side by side behind a pavement, first round the square and then along the straight streets. u runs along a street and v across it.
  function tenements(cap) {
    const near = (c, r) => [-1, 0, 1].some(j => [-1, 0, 1].some(i => g[r + j]?.[c + i] === T.ROAD)), paved = [];
    for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) if (g[r][c] === T.GRASS && near(c, r)) paved.push([c, r]);
    for (const [c, r] of paved) g[r][c] = T.PLAZA;
    const [narrow, wide] = E.house, lots = [], taken = new Set(), last = [W - 2, H - 2];
    const streets = [[true, sq.x - 1, sq.x + sq.w + 1], [false, sq.y - 1, sq.y + sq.h + 1], [true, 2, W - 2], ...avenues.map(() => [false, 2, shore])];
    for (const [short, long] of [E.house.slice(2), [4, 5]]) if (lots.length < names.length + 2) streets.forEach(([flat, from, to], n) => { // shallow lots only where deep ones do not fit
      const tile = (u, v) => flat ? g[v]?.[u] : g[u]?.[v], key = (u, v) => flat ? v * W + u : u * W + v;
      const start = n === 0 ? [sq.y - 1, sq.y + sq.h] : n === 1 ? [sq.x - 1, sq.x + sq.w] : n === 2 ? [midY, midY + 1] : [avenues[n - 3], avenues[n - 3] + 1];
      // The pavement beside square u of the street, which may have moved a little up or down.
      const kerb = (u, side) => {
        for (let i = -5; i < 6; i++) { const v = start[side > 0 ? 1 : 0] - side * i; if (tile(u, v) === T.ROAD && tile(u, v + side) === T.PLAZA) return v + side; }
      };
      for (const side of [-1, 1]) for (let u = from; u < to - narrow;) {
        const w = int(narrow, wide), deep = int(short, long), walk = [];
        for (let i = 0; i < w; i++) walk.push(kerb(u + i, side));
        const front = side > 0 ? Math.max(...walk) + 1 : Math.min(...walk) - 1, back = front + side * (deep - 1); // not a number where there is no pavement
        let free = back > 1 && back < last[flat ? 1 : 0];
        for (let i = 0; free && i < w; i++) for (let v = walk[i] + side; v !== back + 2 * side; v += side) if ((tile(u + i, v) !== T.GRASS && (tile(u + i, v) !== T.PLAZA || v * side >= front * side)) || taken.has(key(u + i, v))) { free = false; break; }
        if (!free) { u++; continue; }
        for (let i = 0; i < w; i++) for (let v = walk[i] + side; v !== back + side; v += side) taken.add(key(u + i, v));
        const top = Math.min(front, back);
        lots.push(flat ? { x: u, top, w, h: deep, walk, front, side, flat } : { x: top, top: u, w: deep, h: w, walk, front, side, flat });
        u += w + (rand() < 0.15 ? 1 : 0);
      }
    });
    const off = l => Math.hypot(l.x + l.w / 2 - cx, l.top + l.h / 2 - midY), shops = E.names.filter(n => !buildings.some(b => b.name === n));
    lots.sort((a, b) => off(a) - off(b)).slice(0, cap + shops.length).forEach(({ x, top, w, h, walk, front, side, flat }, i) => {
      walk.forEach((v, n) => { for (v += side; v !== front; v += side) flat ? g[v][x + n] = T.PLAZA : g[top + n][v] = T.PLAZA; }); // up to the house, where the street bends
      const door = int(1, walk.length - 2);
      stamp(shops[i] || 'House', i < shops.length, x, top, w, h, flat ? x + door : front, flat ? front : top + door, int(E.floors[0], E.floors[1]) + P.extraFloor);
    });
  }

  // Wattle round a corner of a cottage garden. It is never closed, so it shuts nothing in.
  function crofts() {
    for (const b of buildings) {
      if (b.landmark || rand() < 0.25) continue;
      const [dx, dy] = b.door, flat = dy === b.y || dy === b.y + b.h - 1, far = rand() < 0.5, out = int(2, 3);
      // u runs along the front, v away from it towards the back.
      const back = flat ? (dy === b.y ? 1 : -1) : dx === b.x ? 1 : -1, size = flat ? b.w : b.h, deep = flat ? b.h : b.w, from = flat ? b.x : b.y;
      const post = (u, v) => flat ? [u, dy + back * v] : [dx + back * v, u], line = [];
      for (let i = 0; i < out; i++) line.push(post(far ? from + size + i : from - 1 - i, 0));
      for (let v = 1; v < deep; v++) line.push(post(far ? from + size + out - 1 : from - out, v));
      for (const [c, r] of line) {
        if (!inside(c, r) || g[r][c] !== T.GRASS) break;
        g[r][c] = T.FENCE;
      }
    }
  }

  if (strip) corridor();
  else if (!S.grid) {
    const dims = (name) => (E.sizes?.[name] || CIVIC_SIZES[civicName[name]] || SIZES[names.indexOf(name)]).map(n => area < 1 && !(lane && E.sizes[name]) ? Math.max(5, n - 2) : n);
    if (lane) churchLane();
    const put = name => { for (let n = 0; n < 2500 && !place(name, dims(name), Math.min(1, 0.3 + n / 900), true); n++); };
    if (E.rows) { Object.keys(civicName).forEach(put); tenements(Math.round((S.houses ? S.houses[density] : P.houses * 2.2) * area)); }
    const along = E.port ? terrace(Math.round((S.houses ? S.houses[density] : P.houses) * area)) : 0;
    for (const name of names.filter(n => !buildings.some(b => b.name === n)).sort((a, b) => !!E.sizes?.[b] - !!E.sizes?.[a]))
      for (let n = 0; n < 2500 && !place(name, dims(name), Math.min(1, 0.3 + n / 900), true); n++);
    let houses = E.rows ? Infinity : !neighborhoods || lane ? along : suburbs(Math.round((setting === 'rural' ? 1 : 2) * Math.max(area, 0.6)));
    const cap = Math.round((S.houses ? S.houses[density] : P.houses) * area);
    for (let n = 0; n < P.tries * area && houses < cap; n++)
      if (place('House', E.house || HOUSE, Math.min(1, (setting === 'rural' ? 0.8 : 0.35) + (n / (P.tries * area)) * 1.3), false)) houses++;
    if (lane && neighborhoods) crofts();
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
          let w = Math.min(left, civic.length && area < 1 ? 4 : int(S.lot[0], S.lot[1])); // small maps: narrow lots so everything fits
          if (left - w < 5) w = left;
          if (E.rows) w = left < 8 ? left : int(4, Math.min(6, left - 4));
          lots.push({ x, top, w, h, up, d: Math.hypot(x + w / 2 - cx, top + h / 2 - midY) });
          x += w; left -= w;
        }
    });
    lots.sort((a, b) => a.d - b.d);
    lots.forEach((l, i) => {
      const landmark = i < names.length;
      if (!landmark && rand() > S.fill[density]) { // empty lot becomes a pocket park
        for (let r = l.top; r < l.top + l.h; r++) for (let c = l.x; c < l.x + l.w; c++) g[r][c] = T.GRASS;
        return;
      }
      // Away from the middle, roomy lots become a house with a fenced yard.
      if (neighborhoods && !E.rows && !landmark && l.d > W * 0.18 && l.w >= 6 && l.h >= 6) {
        for (let r = l.top; r < l.top + l.h; r++)
          for (let c = l.x; c < l.x + l.w; c++)
            g[r][c] = r === l.top || r === l.top + l.h - 1 || c === l.x || c === l.x + l.w - 1 ? T.FENCE : T.GRASS;
        const front = l.h >= 7 ? 2 : 1, h = l.h - 1 - front, hy = l.up ? l.top + front : l.top + 1;
        const dx = l.x + 2, dy = l.up ? hy : hy + h - 1;
        for (let r = l.up ? l.top : dy + 1; r <= (l.up ? dy - 1 : l.top + l.h - 1); r++) g[r][dx] = T.PATH;
        stamp('House', false, l.x + 1, hy, l.w - 2, h, dx, dy, int(E.floors[0], E.floors[1]));
        buildings[buildings.length - 1].yard = true;
        return;
      }
      const extra = Math.round((E.tall || TALL[base]) * S.tall * (0.3 + rand() * 0.7) * Math.max(0.4, 1 - l.d / 50));
      stamp(landmark ? names[i] : 'House', landmark, l.x, l.top, l.w, l.h,
        l.x + int(1, Math.min(l.w - 2, 2)), l.up ? l.top : l.top + l.h - 1,
        int(E.floors[0], E.floors[1]) + P.extraFloor + extra);
    });
    for (const name of names) // water or walls left too few lots: fit the rest in wherever there is room
      for (let n = 0; n < 3000 && !buildings.some(b => b.name === name); n++)
        place(name, [5, 7, 5, 6], Math.min(1, 0.3 + n / 1200), true);
  }

  // Cramped maps (walls plus water): anything still missing is built smaller, with a tighter gap.
  roomy = false;
  for (const name of names)
    for (let n = 0; n < 6000 && !buildings.some(b => b.name === name); n++)
      place(name, [4, 6, 4, 5], 1, false);
  // No room left at all (tiny, walled and wet): the outermost house takes the job.
  for (const name of names)
    if (!buildings.some(b => b.name === name)) {
      const spare = buildings.filter(b => b.name === 'House').pop()
        || (civicName[name] && buildings.filter(b => E.names.includes(b.name)).pop());
      if (spare) spare.name = name;
    }
  for (const b of buildings) if (names.includes(b.name)) { b.landmark = true; if (civicName[b.name]) b.civic = civicName[b.name]; }

  if (E.destinations) {
    // Keep homes with fenced gardens. Prefer central lots in town and spread shops along battle maps.
    const lots = buildings.filter(b => !b.landmark && !b.yard);
    const distance = b => Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - midY);
    if (!strip) lots.sort((a, b) => distance(a) - distance(b));
    const limit = { rural: 1, town: 9, alley: 5, city: 16, downtown: 16 }[setting] ?? E.destinations.length;
    const count = Math.min(lots.length, limit);
    // Shuffle only the chosen lots, with a separate stream so the rest of the map stays identical.
    let state = seed >>> 0;
    const priority = 5, choices = E.destinations.slice(priority);
    for (let i = 0; i < count; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = i + Math.floor(state / 4294967296 * ((strip ? lots.length : count) - i));
      [lots[i], lots[j]] = [lots[j], lots[i]];
      // Reserve space for the library and local attractions, then sample shops without replacement.
      lots[i].name = i < priority || count === E.destinations.length ? E.destinations[i] : choices.splice(state % choices.length, 1)[0];
      lots[i].landmark = true;
    }
  }

  // Police cars and fire engines wait at the kerb nearest their station, leaving a lane free.
  const isRoad = (c, r) => g[r]?.[c] === T.ROAD, near = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const parkStations = fits => {
    for (const b of buildings) {
      if (b.parking || !MOTOR.includes(base) || (b.civic !== 'police' && b.civic !== 'fire')) continue;
      const [dx, dy] = b.door;
      let best;
      for (let r = dy - 9; r <= dy + 9; r++)
        for (let c = dx - 9; c <= dx + 9; c++) {
          const d = Math.hypot(c - dx, r - dy);
          if (isRoad(c, r) && (!best || d < best.d) && fits(c, r)) best = { c, r, d };
        }
      if (best) { g[best.r][best.c] = T.COVER; b.parking = [best.c, best.r]; }
    }
  };
  // Games save the seed and not the map, so both newer rules only come with stations: 'kerb'.
  const kerb = stations === 'kerb';
  // Grass or road on every side, so it can never stand across a path or a door. Never corner to corner with
  // another vehicle, which would fill both lanes.
  parkStations((c, r) => near.every(([x, y]) => isRoad(c + x, r + y) || g[r + y]?.[c + x] === T.GRASS)
    && !(kerb && [-1, 1].some(y => [-1, 1].some(x => g[r + y]?.[c + x] === T.COVER)))
    && near.some(([x, y]) => !isRoad(c + x, r + y) && isRoad(c - x, r - y)));

  // Fenced fields (yards, lots or farm domes depending on era) on the outskirts.
  let fields = 0;
  for (let n = 0; n < 900 * area && fields < (S.grid || strip || (E.rows && setting !== 'rural') ? 0 : Math.round((S.fields ? S.fields[density] : P.fields) * area)); n++) {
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
  if (!strip && (S.grid || E.rows || MOTOR.includes(base)))
    for (let r = 2; r < H - 2; r++)
      for (let c = 2; c < W - 2; c++) {
        if (g[r][c] !== T.ROAD || rand() > 0.12) continue;
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const off = g[r + j][c + i], lane = [g[r - j][c - i], g[r + i][c + j], g[r - i][c - j]];
          const near = [-2, -1, 0, 1, 2].some(y => [-2, -1, 0, 1, 2].some(x => [T.COVER, T.DOOR].includes(g[r + y][c + x])));
          if (E.rows && ![-1, 1].some(n => g[r + j + n * i]?.[c + i + n * j] === T.PLAZA)) continue; // the last square of a pavement stays open
          if ((off === T.GRASS || off === T.PLAZA) && !near && lane.every(t => t === T.ROAD)) { g[r][c] = T.COVER; break; }
        }
      }
  for (let r = 1; r < H - 1; r++)
    for (let c = 1; c < W - 1; c++) {
      if (clear(c, r, T.PLAZA) && rand() < 0.16) g[r][c] = T.COVER;
      else if (!strip && !MOTOR.includes(base) && clear(c, r, T.GRASS) && rand() < 0.07) g[r][c] = T.COVER;
    }

  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      const edge = Math.min(r, c, H - 1 - r, W - 1 - c) < 3;
      if (g[r][c] === T.GRASS && rand() < (strip ? 0.04 : S.grid ? 0.12 : edge ? (setting === 'rural' ? 0.5 : 0.3) : (setting === 'rural' ? 0.08 : 0.04))) g[r][c] = T.TREE;
    }

  // Motor eras: the square is a car park, neat rows of stalls with aisles between.
  let lot = null;
  if (MOTOR.includes(base) && !strip) {
    lot = { x: sq.x, y: sq.y, w: sq.w, h: sq.h };
    for (let r = sq.y; r < sq.y + sq.h; r++)
      for (let c = sq.x; c < sq.x + sq.w; c++) {
        if (g[r][c] !== T.PLAZA && g[r][c] !== T.COVER) continue;
        const stall = (r - sq.y) % 3 === 1 && r < sq.y + sq.h - 1 && c > sq.x && c < sq.x + sq.w - 1;
        g[r][c] = stall && rand() < 0.75 ? T.COVER : T.PLAZA;
      }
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

  const rim = edges();
  if (condition === 'wartorn') damage(buildings);

  // In a paved quarter the kerb is a sidewalk: wait along a straight piece of it, clear of doors, other vehicles and the
  // teams. Parked last, so the rest of the map stays as it was.
  const five = [-2, -1, 0, 1, 2], teams = new Set([...spawns.A, ...spawns.B].map(String));
  if (kerb) parkStations((c, r) => !five.some(y => five.some(x => [T.COVER, T.DOOR].includes(g[r + y]?.[c + x])))
    && near.some(([x, y]) => g[r + y]?.[c + x] === T.PLAZA && isRoad(c - x, r - y)
      && five.every(n => isRoad(c + y * n, r + x * n) && !teams.has(`${c + y * n},${r + x * n}`))));

  // Fewer vehicles (and carts and barrels) for slower machines: take them off the map itself, so
  // nothing invisible is left in the way. Station vehicles stay. Its own dice, so streets don't change.
  const players = spread(g, spawns.A[0], 16); // before any vehicle goes, so the setting never moves a start
  if (vehicles < 1)
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++) {
        const v = Math.sin(c * 127.1 + r * 311.7 + seed) * 43758.5453;
        if (g[r][c] !== T.COVER || v - Math.floor(v) < vehicles || (well && c === well[0] && r === well[1]) || buildings.some(b => b.parking?.[0] === c && b.parking?.[1] === r)) continue;
        const beside = id => [g[r][c + 1], g[r][c - 1], g[r + 1]?.[c], g[r - 1]?.[c]].includes(id);
        g[r][c] = beside(T.ROAD) ? T.ROAD : beside(T.PLAZA) ? T.PLAZA : T.GRASS;
      }

  const town = { seed, era, density, type, setting, water, size, condition, ...(kerb && { stations }), width: W, height: H, lot, tiles: g, buildings, spawns, players };
  if (well) Object.assign(town, { well, ...(churchyard && { churchyard }), ...(wharf && { wharf }) });
  if (area >= 1.5 && !strip && (era === 'modern' || era === 'nineties')) town.parks = sportsParks(town);
  if (wharf) board(town);
  if (reach) surround(Object.assign(town, { outskirts }), reach, rim, [mx, my], S.grid, rand, int);
  return town;
}

// Everything in v that has a place moves by dx and dy, once, also where two lists share it. Masts and holds count from the stern of their ship.
function shift(v, dx, dy, done = new Set()) {
  if (done.has(v)) return; if (v && typeof v === 'object') done.add(v);
  if (Array.isArray(v)) { if (v.length === 2 && v.every(Number.isFinite)) { v[0] += dx; v[1] += dy; } else v.forEach(q => shift(q, dx, dy, done)); }
  else if (v && typeof v === 'object') { if ('x' in v) v.x += dx; if ('y' in v) v.y += dy; for (const k in v) if (k !== 'masts' && k !== 'hold') shift(v[k], dx, dy, done); }
}

// Open country round a town, a harbor, a plant, a camp or a base, for whoever marches on it. What is in the middle stays square for square as it is
// without, except that the trees along its edge, or all round the walls of a base, are thinned out. Its roads and rivers run on to the new edge of the
// map. On a coast the sea stays where it is: in the south, and for a camp or a base in the north.
// rim: the outermost squares of the town before any damage, top, bottom, left and right. mx, my: the middle of its square.
function surround(town, reach, rim, [mx, my], grid, rand, int) {
  const { tiles: old, width: w, height: h, density, terrain, military: fort, harbor, industrial: works } = town, village = ERAS[town.era].village && !fort && !harbor && !works;
  const coast = town.water === 'coast', north = coast && !!fort, sea = coast && !fort, R = reach, up = north ? 0 : R, W = w + 2 * R, H = h + (coast ? 1 : 2) * R;
  const [farms, woods, trees] = { desert: [0, 0.4, 0.016], jungle: [0.4, 4, 0.045] }[terrain] || [1, 1, 0.012]; // how much of each, and the share of single trees
  const g = Array.from({ length: H }, () => new Array(W).fill(T.GRASS)), country = W * H - w * h;
  const far = (x, y) => Math.max(R - x, x - R - w + 1, up - y, y - up - h + 1); // how far outside the town, 0 or less in it
  old.forEach((row, y) => row.forEach((t, x) => { g[y + up][x + R] = t === T.TREE && (fort || far(x + R, y + up) > -3) && rand() < (terrain === 'jungle' ? 0.5 : 0.8) ? T.GRASS : t; }));
  const near = (x, y, r, set) => { for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) if (g[j]?.[i] !== undefined) set(i, j, Math.hypot(i - x, j - y)); };

  // What runs off the town's edge goes on: water first, and roads over it as bridges. at: the square i along a side and k out from it.
  const lay = ([x, y], t) => { if (g[y]?.[x] !== undefined) g[y][x] = t === T.ROAD && [T.WATER, T.BRIDGE].includes(g[y][x]) ? T.BRIDGE : t; };
  const runs = (line, kinds) => line.reduce((out, t, i) => { if (kinds.includes(t)) out.length && out[out.length - 1][1] === i - 1 ? out[out.length - 1][1]++ : out.push([i, i]); return out; }, []);
  const sides = [(i, k) => [R + i, up - k], (i, k) => [R + i, up + h - 1 + k], (i, k) => [R - k, up + i], (i, k) => [R + w - 1 + k, up + i]]
    .map((at, n) => ({ at, n, roads: runs(rim[n], [T.ROAD, T.BRIDGE]), rivers: runs(rim[n], [T.WATER, T.BRIDGE]).filter(([a, b]) => (fort || b - a > 1) && rim[n].slice(a, b + 1).includes(T.WATER)) })).filter(s => !(sea && s.n === 1) && !(north && s.n === 0));
  // A line that wanders a square at a time, by up to twice `most`, between lo and hi. Straight at first, where other roads cross it.
  const bend = (most, lo, hi) => { const a = rand() * 6.3; let v = 0; return k => v += k < 7 ? 0 : Math.sign(Math.max(lo, Math.min(hi, Math.round(most * (Math.sin(k / 9 + a) - Math.sin(7 / 9 + a))))) - v); };
  const paths = [], beside = (road, river) => road[0] < river[1] + 3 && road[1] > river[0] - 3;
  for (const { at, n, roads, rivers } of sides) for (const [a, b] of rivers) {
    const shore = sea && b === rim[n].length - 1, head = north && a === 0, left = roads.filter(r => r[1] < a).map(r => r[1] + 4 - a), right = roads.filter(r => r[0] > b).map(r => r[0] - 4 - b);
    const off = town.water === 'canals' || roads.some(r => beside(r, [a, b])) ? () => 0 : bend(3, harbor ? 0 : Math.min(0, Math.max(head ? 1 - b : -9, ...left)), Math.max(0, Math.min(9, ...right)));
    if (fort && town.water === 'lake') { // the edge cut it in two: the other half is its mirror image
      for (let k = 1; k <= R; k++) for (let i = a; i <= b; i++) { const [x, y] = at(i, -k); if (g[y]?.[x] === T.WATER) lay(at(i, k), T.WATER); }
      continue;
    }
    for (let k = 1; k <= R; k++) {
      const d = off(k), foot = !shore && !head && !grid && (k === R >> 1 || k === (R >> 1) + 1); // a footbridge, or this bank could be out of reach
      for (let i = head ? a : a + d; i <= (shore ? b : b + d); i++) lay(at(i, k), foot ? T.BRIDGE : T.WATER);
      if (foot) for (let n = 1; n < 4; n++) { paths.push(at(a + d - n, k), at(b + d + n, k)); }
    }
  }
  // A town with a street grid has a ring road, and one road out on each side. In others every road goes on.
  const RING = 3, street = grid && Math.min(...sides.flatMap(s => s.roads.map(([a, b]) => b - a + 1)));
  let gate = [0, my + up]; // where the attackers come in
  for (const { at, n, roads, rivers } of sides) {
    const mid = n < 2 ? mx : my, main = [...roads].sort((p, q) => q[1] - q[0] - p[1] + p[0] || Math.abs(p[0] - mid) - Math.abs(q[0] - mid))[0];
    if (grid) for (let i = 1 - RING - street; i < (sea && n > 1 ? roads[roads.length - 1][1] + 1 : rim[n].length - 1 + RING + street); i++) for (let k = RING; k < RING + street; k++) lay(at(i, k), T.ROAD);
    for (const run of roads) {
      // A road that leaves the town on or right beside a river turns off to its own bank.
      const river = rivers.find(r => beside(run, r)), bank = !river ? 0 : run[0] + run[1] < river[0] + river[1] ? river[0] - 3 - run[1] : river[1] + 3 - run[0];
      let d = 0;
      const off = river ? () => d + Math.sign(bank - d) : village && !rivers.length ? bend(3, -9, 9) : () => 0;
      for (let k = 1; k <= (grid && run !== main ? RING : R); k++) { d = off(k); for (let i = run[0]; i <= run[1]; i++) lay(at(i + d, k), T.ROAD); }
      if (n === 2 && !fort && run === main) gate = [0, run[0] + d + up];
      if (n === 1 && fort) gate = [run[0] + d + R + 1, H - 2];
    }
  }

  for (const [x, y] of paths) if (g[y]?.[x] === T.GRASS) g[y][x] = T.PATH;

  // Fields, some of them fenced, with a way through. Then copses, single trees, and rocks and hay to hide behind. Most of it stays open.
  const free = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y]?.[x] !== T.GRASS || far(x, y) < 2) return false; return true; };
  for (let n = 0, sown = 0; n < country / 4 && sown < { low: 0.1, medium: 0.16, high: 0.24 }[density] * country * farms; n++) {
    const fw = int(8, 18), fh = int(6, 12), x0 = int(1, W - fw - 2), y0 = int(1, H - fh - 2), fence = rand() < 0.4, way = x0 + int(2, fw - 4);
    if (!free(x0 - 1, y0 - 1, x0 + fw, y0 + fh)) continue;
    for (let y = y0; y < y0 + fh; y++) for (let x = x0; x < x0 + fw; x++) {
      const end = y === y0 || y === y0 + fh - 1;
      g[y][x] = fence && (end || x === x0 || x === x0 + fw - 1) && !(end && (x === way || x === way + 1)) ? T.FENCE : T.FIELD;
    }
    sown += fw * fh;
  }
  for (let n = 0; n < country / 600 * woods; n++) {
    const x = int(0, W - 1), y = int(0, H - 1), r = 1.5 + rand() * 2.5;
    if (far(x, y) > r + 5 && Math.hypot(x - gate[0], y - gate[1]) > 14 && !paths.some(([i, j]) => Math.hypot(i - x, j - y) < 8)) near(x, y, 5, (i, j, d) => { if (g[j][i] === T.GRASS && d < r * (0.7 + rand() * 0.5) && rand() < 0.8) g[j][i] = T.TREE; });
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== T.GRASS || far(x, y) < 1) continue;
    const v = rand();
    if (v < trees) g[y][x] = T.TREE;
    else if (v < trees + 0.012 && x && y && free(x - 1, y - 1, x + 1, y + 1)) g[y][x] = T.COVER;
  }
  if (town.condition === 'wartorn') for (let n = 0; n < country / 150; n++) {
    const r = 1 + rand() * 1.4;
    near(int(2, W - 3), int(2, H - 3), 3, (i, j, d) => { if (far(i, j) > 0 && Math.hypot(i - gate[0], j - gate[1]) > 5 && [T.GRASS, T.ROAD, T.FIELD, T.FENCE, T.TREE].includes(g[j][i])) { if (d <= r) g[j][i] = T.CRATER; else if (d <= r + 1.2 && rand() < 0.18) g[j][i] = T.RUBBLE; } });
  }

  // Everything that has a place moves along with the town.
  const move = v => shift(v, R, up);
  for (const k of ['lot', 'buildings', 'parks', 'well', 'churchyard', 'wharf', 'spawns', 'military', 'harbor', 'industrial']) move(town[k]);
  if (fort) { fort.x0 += R; fort.x1 += R; fort.y0 += up; fort.y1 += up; }
  if (harbor) { harbor.shore += up; harbor.road += up; }

  // A corner that nobody can get to grows over, and a footbridge that nobody can get to was never built.
  const seen = new Uint8Array(W * H), todo = [town.spawns.A[0]], open = [];
  seen[todo[0][1] * W + todo[0][0]] = 1;
  for (const [x, y] of todo) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(g[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; todo.push([i, j]); }
  g.forEach((row, y) => row.forEach((t, x) => { if (far(x, y) > 0 && WALKABLE.has(t) && !seen[y * W + x]) row[x] = t === T.BRIDGE ? T.WATER : T.TREE; }));
  // The attackers come up the road in the west, or the one to the gate of a camp or a base. The defenders are in the middle of the town, out of their sight.
  // Of the other starts every second one is out in the country, near the edge of the map, and the rest are in the town, or inside the walls or the fence.
  const home = fort ? (x, y) => x > fort.x0 && x < fort.x1 && y > fort.y0 && y < fort.y1 : (x, y) => far(x, y) <= (works ? -3 : 0);
  for (const [x, y] of todo) if ([T.GRASS, T.ROAD, T.PATH, T.PLAZA, T.BRIDGE].includes(g[y][x])) open.push([x, y]);
  const team = (x, y, fits = () => true) => {
    const list = open.map(p => [Math.hypot(p[0] - x, p[1] - y), p]).sort((a, b) => a[0] - b[0]), out = [];
    for (let i = 0; i < list.length && out.length < 4; i++) if (fits(list[i][1])) out.push(list[i][1]);
    return out;
  };
  const hidden = ([x, y]) => home(x, y) && !attack.some(a => lineOfSight(town, ...a, x, y));
  Object.assign(town, { width: W, height: H, tiles: g });
  const attack = team(Math.max(1, gate[0]), gate[1]), spawns = { A: attack, B: team(mx + R, my + up, hidden) }, outside = new Set(), inland = new Set();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!home(x, y)) outside.add(y * W + x); if (far(x, y) <= 0 || Math.min(x, north ? W : y, W - 1 - x, sea ? W : H - 1 - y) > 7) inland.add(y * W + x); }
  for (const { x, y } of fort?.vehicles || []) for (let d = -2; d <= 2; d++) outside.add((y + d) * W + x); // longer than their square
  const field = spread(g, spawns.A[0], 8, inland, spawns.A[0]), within = spread(g, spawns.B[0], 8, outside, spawns.B[0]);
  Object.assign(town, { spawns, players: field.flatMap((p, i) => [p, within[i]]).filter(Boolean), core: { x: R, y: up, w, h } });
}

// An open aisle surrounds each stack block. Pack in either direction, rejecting
// any placement that cuts off a pocket of floor from the surrounding aisle.
function freightYard(town, site, rand, int, x, y, w, h, lift) {
  const g = town.tiles, pitch = w+2, cells = new Uint8Array(pitch*(h+2));
  const queue = new Int32Array(cells.length), steps = [-1,1,-pitch,pitch];
  let used = 0;
  function connected() {
    let tail = 1;
    queue[0] = 0;
    cells[0] = 2;
    for (let head=0; head<tail; head++) {
      const i = queue[head];
      for (const step of steps) {
        const j=i+step;
        if (cells[j] !== 0) continue;
        cells[j] = 2;
        queue[tail++] = j;
      }
    }
    for (let i=0; i<tail; i++) cells[queue[i]] = 0;
    return tail === cells.length-used;
  }
  if (lift && site.modern) {
    const row = Math.floor(h/2);
    site.gantries.push({x,y:y+row,w});
    for (const dx of [0,w-1]) {
      cells[(row+1)*pitch+dx+1] = 1;
      g[y+row][x+dx] = T.RAMPART;
      used++;
    }
  }
  const target = w*h*({low:.33,medium:.46,high:.56}[town.density]);
  const choices = [];
  for (let r=0; r<h; r++) for (let c=0; c<w; c++) {
    if (c+3<=w) choices.push([c,r,1]);
    if (r+3<=h) choices.push([c,r,pitch]);
  }
  while (choices.length && used < target) {
    const index = int(0,choices.length-1), [c,r,d] = choices[index];
    choices[index] = choices[choices.length-1];
    choices.pop();
    const i = (r+1)*pitch+c+1;
    if (cells[i] || cells[i+d] || cells[i+2*d]) continue;
    cells[i] = cells[i+d] = cells[i+2*d] = 1;
    used += 3;
    if (!connected()) {
      cells[i] = cells[i+d] = cells[i+2*d] = 0;
      used -= 3;
      continue;
    }
    const across = d===1, stacked = rand()<.69;
    for (let n=0; n<3; n++) {
      const u=x+c+(across?n:0), v=y+r+(across?0:n);
      g[v][u] = stacked ? T.RAMPART : T.COVER;
      if (!site.modern) site.cargo.push({kind: n===1 ? 'barrels' : 'crate',x:u,y:v,w:1,h:1,stacked,color:0});
    }
    if (site.modern) site.cargo.push({kind:'container',x:x+c,y:y+r,w:across?3:1,h:across?1:3,stacked,color:int(0,4)});
  }
}

// Two loading courts and one through aisle. The tile grid represents the floor
// under the galleries. The stairs and decks describe the second walkable level.
function factoryMap(town, int) {
  const {width:W, height:H, tiles:g, density} = town;
  const mid = Math.floor(H/2), left = 6, right = W-7, front = 3, back = H-4;
  const L = Math.floor(W*.24), R = W-L-2, N = Math.max(12, Math.round(H*.29)), S = H-N-2;
  const f = town.factory = {
    left, right, front, back, bay:mid-3, opening:6, height:3.4, ceiling:9,
    walkways: [L,R].map(x => ({x,y:N,w:2,h:S+2-N})),
    stairs: [{x:L,y:S+2,w:2,h:6,up:-1}, {x:R,y:N-6,w:2,h:6,up:1}],
    machines: [], posts: []
  };
  for (const y of [N,mid-1,S]) f.walkways.push({x:L+2,y,w:R-L-2,h:2});
  for (let y=0; y<H; y++) for (let x=0; x<W; x++) {
    const side = x===left || x===right, end = y===front || y===back;
    const inside = x>=left && x<=right && y>=front && y<=back;
    g[y][x] = !x || !y || x===W-1 || y===H-1 ? T.FENCE
      : y>=f.bay && y<f.bay+f.opening ? T.ROAD
      : !inside ? T.PATH : side || end ? T.WALL : T.PLAZA;
  }
  function occupy({x,y,w,h}, tile) {
    for (let j=y; j<y+h; j++) g[j].fill(tile,x,x+w);
  }
  for (const stair of f.stairs) occupy(stair,T.COVER);
  // Pairs of columns carry the center bridge above the loading lane.
  const spans = Math.ceil((R+1-L)/10);
  for (const y of [N,mid-3,mid+2,S+1]) for (let i=0; i<=spans; i++) {
    const x = L+Math.round(i*(R+1-L)/spans);
    f.posts.push({x,y});
    g[y][x] = T.RAMPART;
  }
  function machine(kind,x,y,w,h) {
    const m = {kind,x,y,w,h,paint:int(0,2)};
    f.machines.push(m);
    occupy(m,T.RAMPART);
  }
  // Leave service paths between lines and keep both stair landings clear.
  const gap = {low:6,medium:4,high:2}[density];
  const length = R-L-6, lines = Math.ceil(length/(8+gap));
  const rows = [Math.min(N+3,mid-5), Math.max(S-3,mid+3), N-5, S+5];
  if (H>=64 && density!=='low') rows.push(mid-6,mid+4);
  for (const y of rows) {
    const outer = y<N || y>S;
    if (outer && density==='low') continue;
    const run = length/lines;
    for (let i=0; i<lines; i++) {
      const x = L+4+Math.floor(i*run)+int(0,1);
      machine(outer && int(0,1) ? 'stock' : 'press',x,y,Math.max(4,Math.floor(run)-gap+int(0,1)),2);
    }
  }
  for (const x of [left+2,right-3]) for (let y=front+3; y<back-3; y+=gap+2) {
    if (y+2>f.bay-1 && y<f.bay+f.opening+1) continue;
    machine('tank',x,y,2,2);
  }
  for (const x of [2,W-4]) for (const y of [f.bay-5, f.bay+f.opening+2])
    machine('stock',x,y,2,3);
  const squad = x => [[x,mid],[x+1,mid],[x,mid+1],[x+1,mid+1]];
  town.spawns = {A:squad(1),B:squad(W-3)};
}

// The two production buildings and deep storage sheds have drive-through bays.
// Keep a straight aisle between opposite doors, including the truck apron.
const openWorks = b => b.kind==='factory' || (b.kind==='warehouse' && b.w>=12 && b.h>=10);
function worksBay(b) {
  const w = b.w>=18 ? 5 : 3;
  return {x:b.door[0]-(w>>1),w};
}

function fitWorks(town,b) {
  const {x,y,w,h}=b, end=x+w-1, south=y+h-1, bay=worksBay(b);
  const f=b.hall={bay,ceiling:7,height:3.4,walkways:[],stairs:[],machines:[],posts:[]};
  const g=town.tiles;
  // Intact halls have continuous walls except at the two raised shutters.
  for (let z=y;z<=south;z++) {
    g[z][x]=g[z][end]=T.WALL;
    if (z===y || z===south) {
      g[z].fill(T.WALL,x,end+1);
      g[z].fill(T.FLOOR,bay.x,bay.x+bay.w);
    }
  }
  function place(list,r,tile) {
    list.push(r);
    for (let z=r.y;z<r.y+r.h;z++) g[z].fill(tile,r.x,r.x+r.w);
  }
  const deck = h>=11 && w>=12, paired = deck && w>=19;
  if (deck) {
    const top=y+Math.min(h-10,Math.floor(h*.35));
    f.walkways.push({x:x+1,y:top,w:w-2,h:2});
    for (const u of paired ? [x+1,end-2] : [x+1])
      place(f.stairs,{x:u,y:top+2,w:2,h:6,up:-1},T.COVER);
  }
  // The wall-mounted bridge spans the aisle. Leave space to walk around
  // each line and a clear landing at the bottom of each flight.
  const pitch={low:7,medium:5,high:4}[town.density];
  const gap=w<10 ? 0 : 1;
  for (const [a,c] of [[x+(deck?4:1),bay.x-gap],[bay.x+bay.w+gap,end-(paired?3:0)]]) {
    const width=c-a;
    if (width<1) continue;
    for (let z=y+2;z+2<south;z+=pitch) {
      const paint=(town.seed+z+a)>>>0;
      const kind=b.kind==='warehouse' || width<2 ? 'stock' : width<4 ? 'tank' : 'press';
      place(f.machines,{kind,x:a,y:z,w:kind==='tank'?2:width,h:2,paint:paint%3},T.RAMPART);
    }
  }
}

function industrialMap(town, rand, int, vehicles, warehouses) {
  const {width:W,height:H,tiles:g,type} = town;
  const era = baseEra(town.era), modern = MOTOR.includes(era) || era==='future';
  const site = town.industrial = {modern, warehouses, tanks:[], cargo:[], gantries:[], vehicles:[]};
  const fill = (x,y,w,h,t) => {
    for (let r=y; r<y+h; r++) g[r].fill(t,x,x+w);
  };
  const road = type==='crossroads' ? 5 : 3, mid = H>>1;
  const west = Math.floor(W*.3)+int(-1,1), east = W-Math.floor(W*.3)-road+int(-1,1);
  const south = mid+Math.ceil(road/2);
  const north = mid-Math.floor(road/2);
  fill(3,3,W-6,H-6,T.PLAZA);
  fill(0,north,W,road,T.ROAD);
  for (const x of [west,east]) fill(x,type==='crossroads'?0:3,road,type==='crossroads'?H:H-6,T.ROAD);
  for (let y=0; y<H; y++) for (let x=0; x<W; x++) {
    if (g[y][x] !== T.GRASS) continue;
    const edge = Math.min(x,y,W-1-x,H-1-y);
    if (edge===2) g[y][x] = type==='walled' ? T.RAMPART : T.FENCE;
    else if (rand() < {woodland:.39,desert:.12,jungle:.65}[town.terrain]) g[y][x] = T.TREE;
  }
  function hall(name,kind,x,y,w,h) {
    const dx=x+(w>>1), dy=y+h-1;
    fill(x,y,w,h,T.WALL);
    fill(x+1,y+1,w-2,h-2,T.FLOOR);
    g[dy][dx] = T.DOOR;
    town.buildings.push({name,kind,landmark:true,x,y,w,h,floors:kind==='factory'?2:1,door:[dx,dy]});
  }
  // Receiving at the east gate, production to the north, dispatch to the south.
  const left = west+road+1, right = east+road+1;
  const depth = north-7, front = south+1, room = H-front-5;
  const inset = int(0,1);
  hall(modern?'Foundry':'Ironworks','factory',left,5+inset,east-left-1,depth-inset);
  // Split deep lots with service alleys instead of stretching a single shed.
  const utility = depth>=15 ? int(5,Math.floor(depth*.44)) : 0;
  if (utility) hall(modern?'Power house':'Coal shed','warehouse',right,5,W-right-5,utility);
  const offset = utility ? utility+2 : 0;
  hall(modern?'Assembly':'Workshop','factory',right,5+offset,W-right-5,depth-offset);
  const office = room>=17 ? int(5,7) : 0;
  if (office) hall('Office','office',right,front,W-right-5,office);
  const dock = office ? office+2 : 0;
  hall(modern?'Dispatch':'Storehouse','warehouse',right,front+dock,W-right-5,room-dock-4);
  hall('Warehouse','warehouse',5,front,west-6,room-4);
  const diameter = W>=70 ? 4 : 3;
  const cols = Math.floor((west-5)/(diameter+1)), rows = Math.floor((north-5)/(diameter+1));
  for (let j=0; j<rows; j++) for (let i=0; i<cols; i++) {
    const x=5+i*(diameter+1), y=5+j*(diameter+1);
    site.tanks.push({x,y,w:diameter,h:diameter});
    fill(x,y,diameter,diameter,T.RAMPART);
  }
  freightYard(town,site,rand,int,left,front,east-left-1,room,true);
  for (const b of town.buildings.filter(b=>b.kind==='warehouse' && b.y>=front)) {
    const bay=worksBay(b);
    for (let x=b.x+1; x<b.x+b.w-1; x+=4) {
      const spare = rand()>=vehicles;
      if (warehouses && openWorks(b) && x>=bay.x && x<bay.x+bay.w) continue;
      const y=b.y+b.h+1;
      site.vehicles.push({name:modern?'truck':'cart',x,y,...spare && {spare:g[y][x]}});
      fill(x,y,1,3,T.COVER);
    }
  }
  const squad = x => [[x,mid],[x+1,mid],[x,mid+1],[x+1,mid+1]];
  town.spawns = {A:squad(1),B:squad(W-3)};
}

// The deck plan of a ship of sail. Rows count from the stern, where y is smallest: `aft` of them are the raised quarterdeck of a brig, `masts` and
// `hold` (a hatch, the boat on it, or the cabin of a sloop) stand on the middle line, with room to pass on both sides. `deck` is its height.
function fitOut(s) {
  const { h } = s, brig = s.kind === 'brig', aft = !brig ? 0 : h > 13 ? 4 : h > 10 ? 3 : 2, main = brig ? aft + (h > 10 ? 2 : 1) : Math.ceil(h * 0.55);
  const hold = brig ? [main + 2, h - 6] : [1, Math.max(1, Math.min(2, main - 3))];
  return Object.assign(s, { deck: brig ? 0.5 : 0.42, aft, masts: brig ? [main, h - 4] : [main], hold: hold[1] >= hold[0] ? hold : null });
}
// Lay a gangway to every ship of sail whose pier can be reached, and open its deck. It comes last and draws no random numbers, so the town stays as it was.
function board(town) {
  const { tiles: g } = town, { piers, ships } = town.harbor || town.wharf;
  for (const s of ships) {
    const { x, y, w, h, aft, masts, hold } = s, side = piers[s.pier].x < x ? -1 : 1, row = y + masts[0] + (aft ? 1 : -1), gang = side < 0 ? x - 1 : x + w;
    if (g[row][gang] !== T.WATER || !isConnected(town, [gang + side, row], town.spawns.A[0])) continue; // a hit took the pier away
    const middle = w === 4 ? [1, 2] : [1], stands = r => masts.includes(r) || r === h - 2 || (hold && r >= hold[0] && r <= hold[1]) || (aft && r === aft);
    for (let r = 0; r < h - 1; r++) for (let c = 0; c < w; c++) {
      const inner = middle.includes(c);
      if (inner || r < h - 2) g[y + r][x + c] = inner && stands(r) ? T.COVER : T.BRIDGE; // the bow is too narrow to stand in
    }
    g[row][gang] = T.BRIDGE;
    s.gangway = [gang, row];
  }
}
// Is this a square of a ship one can board, or of its gangway?
const aboard = (s, x, y) => s.gangway && ((x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) || (x === s.gangway[0] && y === s.gangway[1]));
// How high one stands on board. The gangway slopes up from the pier, and steps lead from the deck to the quarterdeck.
function deckHeight(town, x, y) {
  const i = Math.floor(x), j = Math.floor(y), s = (town.harbor || town.wharf)?.ships.find(s => aboard(s, i, j));
  if (!s) return 0;
  if (i === s.gangway[0]) return s.deck * (i < s.x ? x - i : i + 1 - x);
  return s.deck + (s.aft ? 0.5 * Math.min(1, Math.max(0, s.aft + 1 - (y - s.y))) : 0);
}

// A busy shore road separates the warehouses from the quay. Each berth has its
// own strip of water, with a clear route down the pier even beside the cargo.
function harborMap(town, rand, int, vessels) {
  const { width: W, height: H, buildings, tiles: g, density, type } = town;
  const era = baseEra(town.era), modern = MOTOR.includes(era) || era === 'future';
  const level = {low:0, medium:1, high:2}[density], mid = W >> 1;
  const shore = Math.round(H*(modern ? .62 : .54))+int(-1,1);
  const road = modern ? Math.max(10, Math.round(H*.26)) : shore-Math.max(6,Math.round(H*.15))-3;
  const apron = shore-road-3;
  const port = town.harbor = { shore, road, modern, piers:[], ships:[], cranes:[], cargo:[], gantries:[] };
  const fill = (x,y,w,h,t) => {
    for (let r=y; r<y+h; r++) g[r].fill(t,x,x+w);
  };
  fill(0,shore,W,H-shore,T.WATER);
  fill(0,shore-apron,W,apron,T.PLAZA);
  fill(0,road,W,3,T.ROAD);
  fill(0,road-1,W,1,T.PATH);
  const lane = type === 'crossroads' ? 4 : 2;
  fill(mid-lane/2,0,lane,road,T.ROAD);
  if (type === 'walled') {
    for (let x=1; x<W-1; x++) if (g[1][x] === T.GRASS) g[1][x] = T.RAMPART;
    for (const x of [1,W-2]) fill(x,2,1,road-2,T.RAMPART);
  }

  const names = modern ? ['Harbor office','Warehouse','Shipyard','Warehouse','Customs','Cold storage'] : ['Harbor office','Fish market','Customs','Warehouse','Chandlery','Shipwright','Warehouse','Net loft'];
  const port18 = ERAS[town.era].port, lots = Math.max(2,Math.floor((mid-4)/(port18 ? 8 : 12))+level);
  for (const side of [-1,1]) {
    const left = side < 0 ? 3 : mid+lane/2+1, right = side < 0 ? mid-lane/2-1 : W-3;
    for (let i=0; i<lots; i++) {
      const x = left+Math.floor(i*(right-left)/lots), end = left+Math.floor((i+1)*(right-left)/lots);
      const w = Math.min(14,end-x-1), h = Math.min(road-5,int(6,9));
      const y = road-1-h, dx = x+(w>>1), name = (port18 ? ['Harbor office','Tavern','Customs','Warehouse','Ship Chandler','Cooper','Warehouse','Sailmaker','Dry Goods'] : names)[2*i+(side>0 ? 1 : 0)] || 'Warehouse';
      fill(x,y,w,h,T.WALL);
      fill(x+1,y+1,w-2,h-2,T.FLOOR);
      g[road-2][dx] = T.DOOR;
      const kind = modern && name==='Shipyard' ? 'factory' : name==='Warehouse' || name==='Cold storage' ? 'warehouse' : undefined;
      buildings.push({ name, kind, landmark:true, x,y,w,h, floors:kind==='factory' || name === 'Harbor office' || name === 'Customs' || port18 ? 2 : 1, door:[dx,road-2] });
    }
  }
  // Larger docks get a second frontage and a service road behind the sheds.
  if (road >= 21 && level) {
    fill(0,road-14,W,1,T.PATH);
    fill(0,road-13,W,2,T.ROAD);
    for (let x=4; x+12<W-2; x+=15) {
      if (x < mid+lane/2 && x+12 > mid-lane/2) continue;
      const h = Math.min(9,road-17), y = road-14-h;
      fill(x,y,12,h,T.WALL);
      fill(x+1,y+1,10,h-2,T.FLOOR);
      g[road-15][x+6] = T.DOOR;
      buildings.push({ name:'Warehouse', kind:'warehouse', landmark:true, x,y,w:12,h, floors:1, door:[x+6,road-15] });
    }
  }
  const growth = {woodland:.17, desert:.045, jungle:.33}[town.terrain];
  for (let y=0; y<road-2; y++) for (let x=0; x<W; x++)
    if (g[y][x] === T.GRASS && rand()<growth) g[y][x] = T.TREE;

  const count = Math.floor(W/16), span = W/count;
  function cargo(x,y,kind) {
    port.cargo.push({ kind,x,y,w:1,h:1,stacked:false,color:int(0,4) });
    g[y][x] = T.COVER;
  }
  const beacon = rand()<.5 ? 0 : count-1;
  for (let i=0; i<count; i++) {
    const cx = Math.floor((i+.5)*span)+int(-1,1), side = i===count-1 ? -1 : 1;
    const h = H-shore-(i===beacon ? 2 : int(3,Math.floor((H-shore)*.36)));
    const pier = { x:cx-2, y:shore, w:4, h };
    port.piers.push(pier);
    fill(pier.x,shore,4,h,T.BRIDGE);
    if (i===beacon) {
      const y = shore+h-5;
      port.lighthouse = { x:cx-1, y:y+1 };
      fill(cx-3,y,6,5,T.BRIDGE);
      fill(cx-1,y+1,2,2,T.RAMPART);
    }
    // Machinery stands to one side of the entrance. Keep the middle two lanes open.
    if (i%2===0 || level===2) {
      const x = cx+(side>0 ? 3 : -5), y = shore-3;
      port.cranes.push({ x,y });
      fill(x,y,2,2,T.COVER);
    }
    const stackX = cx+(side>0 ? -6 : 3);
    if (!modern) for (let j=0; j<=level; j++) {
      const y = shore-2-j*2;
      for (let n=0; n<3; n++) cargo(stackX+n,y,n===1 ? 'barrels' : 'crate');
    }
    cargo(cx+(side>0 ? -2 : 1),shore+int(2,4),i%2 ? 'crate' : 'barrels');

    const room = port18 && i===beacon ? h-5 : h-1; // the platform of the lighthouse reaches as far as the gangway
    const length = Math.min(port18 ? room-1 : h-2,i%2===0 ? int(11,16) : int(7,10)), large = i%2===0 && !(port18 && length < 9), w = large ? 4 : 3;
    const x = side>0 ? cx+3 : cx-3-w;
    const kind = modern ? (large ? 'freighter' : 'tug') : port18 ? (large ? 'brig' : 'sloop') : era==='victorian' && large ? 'steamer' : 'sailboat';
    const ship = { kind, x, y:shore+int(1,port18 ? room-length : h-length), w, h:length, color:int(0,4), pier:i };
    if (port18) fitOut(ship);
    if (rand()<vessels) port.ships.push(ship);
  }
  if (modern) {
    // Keep both central tiles of each pier clear all the way to the road.
    let left = 1;
    for (const [i,pier] of port.piers.entries()) {
      freightYard(town,port,rand,int,left,road+3,pier.x+1-left,apron-4,i%2===1);
      left = pier.x+3;
    }
    freightYard(town,port,rand,int,left,road+3,W-left-1,apron-4,false);
  }
  const squad = x => [[x,road],[x+1,road],[x,road+1],[x+1,road+1]];
  town.spawns = { A:squad(1), B:squad(W-3) };
}

// A south gate, a central avenue and four blocks. Keep a clear walk around the
// perimeter and each block, even on the 51 x 37 map. Mirror the blocks by seed.
function militaryMap(town, rand, int, vehicles, road) {
  const { width: W, height: H, tiles: g, buildings, seed, water, setting, density, type } = town;
  const era = baseEra(town.era), motor = MOTOR.includes(era) || era === 'future';
  const camp = setting === 'camp', northMirror = rand() < 0.5;
  const rx = camp ? Math.max(15, Math.round(W * .26)) : Math.round(W * .38);
  const ry = camp ? Math.max(10, Math.round(H * .24)) : Math.round(H * .34);
  const cx = (W >> 1) + int(-1, 1), cy = (H >> 1) + int(-1, 1);
  const x0 = cx - rx, x1 = cx + rx, y0 = cy - ry, y1 = cy + ry;
  const perimeter = camp ? (motor ? 'sandbags' : 'stakes') : motor ? 'concrete' : ['west','victorian'].includes(era) ? 'palisade' : 'stone';
  const fort = town.military = { x0, y0, x1, y1, gate: [cx, y1], perimeter, motor, vehicles: [], targets: [], crates: [] };
  const fill = (x, y, w, h, tile) => {
    for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) g[r][c] = tile;
  };
  const ring = (d, tile) => {
    for (const y of [y0-d, y1+d]) fill(x0-d, y, 2*(rx+d)+1, 1, tile);
    for (const x of [x0-d, x1+d]) fill(x, y0-d, 1, 2*(ry+d)+1, tile);
  };
  const barrier = camp ? (motor ? T.COVER : T.FENCE) : T.RAMPART;
  ring(0, barrier);
  if (!camp && motor) ring(2, T.FENCE);

  // One roll per dry tile keeps the compound identical across terrains.
  const [cover, variation] = { woodland: [.16,.1], desert: [.046,.03], jungle: [.34,.125] }[town.terrain];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (Math.max(Math.abs(x-cx)-rx, Math.abs(y-cy)-ry) <= (camp ? 1 : 2)) continue;
    const wave = Math.sin(y * .28 + seed), coast = Math.sin(x * .24 + seed);
    if ((water === 'river' && Math.abs(x - (x0-2)/2 - wave * .7) <= 1.3) ||
        (water === 'canals' && (x === x0-3 || x === x1+3 || y === y0-3)) ||
        (water === 'lake' && ((x-W*.8)/(W*.17))**2 + ((y-1)/(y0-1))**2 < 1 + wave*.1) ||
        (water === 'coast' && y <= (y0-2)*.65 + coast)) g[y][x] = T.WATER;
    else if (rand() < cover + variation * (wave + coast)) g[y][x] = T.TREE;
  }
  for (let y = y0+1; y < H; y++) for (let x = cx-1; x <= cx+1; x++) road(x,y);
  const cross = type === 'crossroads';
  for (let x = cross ? 0 : x0+1; x <= (cross ? W-1 : x1-1); x++)
    for (let y = cy-1; y <= cy+1; y++) road(x,y);
  if (type === 'walled') { // staggered approach to the gate
    fill(cx-1, y1-2, 2, 1, barrier);
    fill(cx, y1-4, 2, 1, barrier);
  }

  // Positions below are relative to the crossroads, with a one-tile aisle around each block.
  const southMirror = rand() < .5;
  const rect = (u,v,w,h) => ({ x: cx + ((v > 0 ? southMirror : northMirror) ? 1-u-w : u), y: cy+v, w, h });
  const build = (name, kind, u,v,w,h, floors = 1) => {
    const { x, y } = rect(u,v,w,h), dx = x + (w >> 1), dy = y+h-1;
    fill(x,y,w,h,T.WALL);
    fill(x+1,y+1,w-2,h-2,T.FLOOR);
    g[dy][dx] = T.DOOR;
    for (let r = dy+1; r <= cy-2 && g[r][dx] === T.GRASS; r++) g[r][dx] = T.PATH;
    if (v > 0) g[dy+1][dx] = T.PATH;
    buildings.push({ name, kind, landmark:true, x,y,w,h, floors, door:[dx,dy] });
  };
  const level = { low:0, medium:1, high:2 }[density];
  const bw = rx-4, bh = ry-4;
  const spacing = camp ? (level === 2 ? 5 : 6) : 8;
  const cols = Math.max(2, Math.floor((bw+1)/spacing));
  const rows = Math.max(1, Math.floor((bh+1)/6));
  const count = Math.min(cols*rows, Math.max(2, Math.ceil(cols*rows * (.48 + level*.25))));
  const stride = Math.floor((bw+1)/cols), depth = Math.floor((bh+1)/rows);
  const quarters = ['Barracks', camp ? 'Field tent' : 'Mess hall', 'Infirmary', 'Stores', 'Armory'];
  if (rand() < .5) [quarters[1], quarters[2]] = [quarters[2], quarters[1]];
  for (let i = 0; i < count; i++) {
    const w = Math.min(stride-1, camp ? 6 : 10), h = Math.min(depth-1, camp ? 5 : 7);
    const u = -rx+2 + i%cols*stride, v = -ry+2 + Math.floor(i/cols)*depth;
    const tent = camp && i !== 0;
    build(quarters[i] || (camp ? 'Field tent' : 'Barracks'), tent ? 'tent' : 'barracks',
      u+int(0,stride-w-1), v+int(0,depth-h-1), w,h, !camp && !i ? 2 : 1);
  }

  const rw = Math.min(12, Math.floor(bw * .52) + int(0,1)), hw = bw-rw-1;
  const range = fort.range = rect(rx-rw-1, -ry+2, rw, bh);
  range.name = motor || ['west','victorian'].includes(era) ? 'Gun range' : 'Archery range';
  fill(range.x, range.y, rw, bh, T.PATH);
  for (let x = range.x+1; x < range.x+rw-1; x+=2) {
    g[range.y+1][x] = T.COVER;
    fort.targets.push([x, range.y+1]);
  }
  build(camp ? 'Command' : 'HQ', camp ? 'tent' : 'hq', 3,-ry+2, Math.min(hw,10),Math.min(bh,7),camp ? 1 : 2);
  if (bh >= 12) build(motor ? 'Signals' : 'Guard hall', camp ? 'tent' : 'barracks', 3,-8,Math.min(hw,8),6);

  // Leave room beside the gate for a checkpoint and a marked landing area.
  if (!camp) build('Gatehouse','gatehouse', 2,ry-6,4,4);
  const padSize = Math.min(rx-8,bh,12);
  if (motor) {
    const p = fort.helipad = rect(rx-padSize-1, 3, padSize,padSize);
    fill(p.x,p.y,p.w,p.h,T.PLAZA);
  } else {
    build('Stables','barracks', rx-padSize-1,3,padSize,Math.min(6,padSize));
  }
  if (camp && level && town.size !== 'small') build('Supply','tent', 3,3,4,4);
  if (!camp && bh >= 12) build('Workshop','barracks', 3,3,Math.min(8,rx-padSize-5),5);
  const yard = fort.yard = rect(-rx+2,3,bw,bh);
  yard.name = motor ? 'Motor pool' : 'Wagon yard';
  fill(yard.x,yard.y,bw,bh,T.PLAZA);
  let fleet = ['cart', 'farmwagon'];
  if (era === 'fifties' || era === 'comic') fleet = ['tank', 'truck', 'truck'];
  else if (motor) fleet = ['abrams', 'truck', era === 'future' ? 'hover' : 'humvee', 'truck', 'bradley'];
  const bays = Math.floor((bw-2)/3), lines = Math.floor((bh+1)/6);
  for (let j = 0; j < lines; j++) for (let i = 0; i < bays; i++) {
    const x = yard.x+1+3*i, y = yard.y+2+6*j;
    const name = fleet[(i+j*bays)%fleet.length];
    fort.vehicles.push({ name, x, y, ...rand() >= vehicles && { spare: g[y][x] } });
    g[y][x] = T.COVER;
  }
  for (let y = yard.y+1; y < yard.y+bh-1; y+=2) {
    const x = yard.x+bw-1;
    fort.crates.push([x,y]);
    g[y][x] = T.COVER;
  }
  const squad = y => [[cx-1,y],[cx+1,y],[cx-1,y+1],[cx+1,y+1]];
  town.spawns = { A: squad(H-2), B: squad(cy-1) };
}

// A loop through two rock tunnels with a woodland trail across the middle.
// Stamp the clearings first so changes to tree density never close a doorway.
function wildernessMap(town, rand, int) {
  const { width:W, height:H, tiles:g, buildings, setting, density } = town;
  const heights = Array.from({length:H+1},()=>Array(W+1).fill(0));
  const woods = town.wilderness = { heights, outcrops:[] };
  const centre = W>>1, mid = H>>1;
  const clear = new Set();
  function clearing(x,y,rx,ry) {
    for (let j=y-ry; j<=y+ry; j++) for (let i=x-rx; i<=x+rx; i++)
      if (((i-x)/rx)**2+((j-y)/ry)**2<=1) clear.add(j*W+i);
  }

  function shelter(name,kind,cx,cy,face) {
    const cave = kind==='cave', r = cave ? 3 : 2;
    const door = [cx,cy+r*face], x=cx-r, y=cy-r;
    const b = { name,kind,landmark:true,x,y,w:r*2+1,h:r*2+1,floors:1,door };
    clearing(cx,cy,r+3,r+2);
    for (let j=-r;j<=r;j++) for (let i=-r;i<=r;i++) {
      const edge = Math.max(Math.abs(i),Math.abs(j))===r;
      // Taper the cave mouths and leave a broad chamber between them.
      const shoulder = cave && Math.abs(i)===2 && Math.abs(j)===2;
      g[cy+j][cx+i] = edge || shoulder ? T.WALL : T.FLOOR;
    }
    g[door[1]][cx]=T.DOOR;
    if (cave) {
      b.exit=[cx,cy-r*face];
      g[b.exit[1]][cx]=T.DOOR;
    }
    buildings.push(b);
    return b;
  }

  const north = shelter('Trail hut','hut',centre+int(-3,3),Math.round(H*.13),1);
  const south = [.31,.69].map((p,i)=>shelter(i?'East hut':'West hut','hut',
    Math.round(W*p)+int(-2,2),H-1-Math.round(H*.13)+int(-1,1),-1));
  const caves = [.18,.82].map((p,i)=>shelter(i?'East cave':'West cave','cave',
    Math.round(W*p)+int(-2,2),mid+int(-1,1),1));
  const [sx,sy] = north.door;
  const hub = [centre+int(-3,3),mid+int(-1,1)];
  // Keep the bends on the approach side of the hut and cave walls.
  function trail([x,y],[u,v],minY=1,maxY=H-2) {
    const dx=u-x, dy=v-y, length=Math.hypot(dx,dy);
    const bend = (rand()-.5)*Math.min(7,length*.34);
    const stamp = (a,b)=>{
      if (g[b][a]===T.GRASS) g[b][a]=T.PATH;
      clearing(a,b,1,1);
    };
    let a=x, b=y;
    stamp(a,b);
    for (let i=1,n=Math.ceil(length*2); i<=n; i++) {
      const t=i/n, wave=bend*Math.sin(t*Math.PI*2)/length;
      const c=Math.round(x+dx*t-dy*wave), d=Math.max(minY,Math.min(maxY,Math.round(y+dy*t+dx*wave)));
      while (a!==c) { a+=Math.sign(c-a); stamp(a,b); }
      while (b!==d) { b+=Math.sign(d-b); stamp(a,b); }
    }
  }
  const fork=[sx,sy+4];
  for (let y=sy+1;y<=fork[1];y++) g[y][sx]=T.PATH;
  clearing(...fork,4,3);
  const lower = [centre,Math.min(H-Math.round(H*.24),...south.map(b=>b.door[1]-1))];
  for (const [i,cave] of caves.entries()) {
    const approach = [south[i].door[0],south[i].door[1]-2];
    trail(fork,[cave.exit[0],cave.exit[1]-2],sy+1,cave.exit[1]-1);
    trail([cave.door[0],cave.door[1]+2],approach,cave.door[1]+1,south[i].door[1]-1);
    trail(approach,lower,1,south[i].door[1]-1);
  }
  trail(fork,hub);
  trail(hub,lower);
  // The trail through each cave must continue straight out of both mouths.
  for (const b of buildings) for (const [x,y] of [b.door,b.exit].filter(Boolean))
    for (const i of [1,2]) g[y+(y===b.y?-i:i)][x]=T.PATH;

  const squad = ([x,y]) => {
    clearing(x,y,3,2);
    return [-2,-1,1,2].map(i=>[x+i,y]);
  };
  town.spawns = { A:squad(fork), B:squad(lower) };

  // Keep a margin around rock clusters so their silhouettes read through the trees.
  for (let i=0;i<100 && woods.outcrops.length<W*H/380;i++) {
    const x=int(4,W-5), y=int(4,H-5), r=int(1,2);
    const cells=[];
    for (let j=-r;j<=r;j++) for (let a=-r;a<=r;a++)
      if (a*a+j*j<=r*r && (a===0 || j===0 || rand()<.55)) cells.push([x+a,y+j]);
    if (cells.some(([u,v])=>clear.has(v*W+u) || g[v][u]!==T.GRASS)) continue;
    for (const [u,v] of cells) g[v][u]=T.RAMPART;
    woods.outcrops.push({x,y,r});
    clearing(x,y,r+2,r+2);
  }

  const thick = { low:.10, medium:.19, high:.29 }[density] + (setting==='jungle' ? .045 : 0);
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
    const edge = Math.min(x,y,W-1-x,H-1-y);
    const grove = Math.sin(x*.47+y*.2+town.seed)+Math.cos(y*.59-x*.23);
    if (!edge || (g[y][x]===T.GRASS && !clear.has(y*W+x) && rand()<thick*(1+.43*grove))) g[y][x]=T.TREE;
  }
  // Fill isolated pockets of grass. Trails, doors and interiors must all be connected.
  const seen = new Set([fork[1]*W+fork[0]]), queue=[fork];
  for (const [x,y] of queue) for (const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
    if (!seen.has(b*W+a) && WALKABLE.has(g[b][a])) {
      seen.add(b*W+a);
      queue.push([a,b]);
    }
  }
  for (let y=1;y<H;y++) for (let x=1;x<W;x++) {
    if (g[y][x]===T.GRASS && !seen.has(y*W+x)) g[y][x]=T.TREE;
    const distance = Math.min(...buildings.map(b=>Math.max(b.x-x,x-b.x-b.w,b.y-y,y-b.y-b.h)));
    const slope = Math.min(x,y,W-x,H-y,distance-1,Math.hypot(x-sx,y-sy)-6);
    if (slope<=0) continue;
    const rise = 1+.52*Math.sin(.26*x+town.seed)+.54*Math.cos(.29*y+.14*x)+.4*Math.sin(.41*y-.16*x);
    heights[y][x] = Math.round(Math.min(slope*.29,Math.max(0,rise))*100)/100;
  }
}

// Pillboxes and towers a side: one, plus one for each mark the seed's roll reaches. Lower marks on larger maps.
const BATTLE_POSTS = { small: [0.5, 1], standard: [0.33, 0.67], large: [0, 0.5], huge: [0, 0.25], massive: [0, 0.125] };

// Two opposing lines, each with rear-entry pillboxes, towers and three ways out of the trench.
// Open land: hills, water, trees and rocks with nothing built, for a game to fill. The order matters: water first, then the starts,
// then the hills around both, then what grows on them. Ground is only ever opened up after that, so nothing gets cut off.
const STEP = 2, STEEP = .8; // one plateau above the next; a square whose corners differ by more than STEEP is a cliff
function openMap(town, rand, int) {
  const { width: W, height: H, tiles: g, hills, terrain, water } = town, cells = W * H, side = Math.sqrt(cells / (72 * 52));
  const wider = town.bases === 'large' ? 5 : 0; // squares added all round to the level, clear ground at each start
  const corners = make => Array.from({ length: H + 1 }, (_, y) => Array.from({ length: W + 1 }, (_, x) => make(x, y)));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // Smooth noise from 0 to 1: random values on a coarse grid, eased from one to the next.
  function noise(scale) {
    const cols = Math.ceil(W / scale) + 2, at = Array.from({ length: cols * (Math.ceil(H / scale) + 2) }, rand), ease = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const i = Math.floor(x / scale), j = Math.floor(y / scale), u = ease(x / scale - i), v = ease(y / scale - j), n = j * cols + i;
      return (at[n] * (1 - u) + at[n + 1] * u) * (1 - v) + (at[n + cols] * (1 - u) + at[n + cols + 1] * u) * v;
    };
  }
  // Every corner's distance to the nearest one that passes the test, in whole steps of a fifth of a square, so it is the same everywhere.
  function distance(test) {
    const d = corners((x, y) => test(x, y) ? 0 : 1e6), look = (x, y, i, j, n) => { const v = d[y + j]?.[x + i]; if (v + n < d[y][x]) d[y][x] = v + n; };
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { look(x, y, -1, 0, 5); look(x, y, 0, -1, 5); look(x, y, -1, -1, 7); look(x, y, 1, -1, 7); }
    for (let y = H; y >= 0; y--) for (let x = W; x >= 0; x--) { look(x, y, 1, 0, 5); look(x, y, 0, 1, 5); look(x, y, 1, 1, 7); look(x, y, -1, 1, 7); }
    return d.map(row => row.map(v => v / 5));
  }
  // Shrink a shape and grow it back: whatever is thinner than twice r is gone.
  const open = (shape, r) => { const inside = distance((x, y) => !shape(x, y)), back = distance((x, y) => inside[y][x] > r); return (x, y) => back[y][x] <= r; };

  // Water, in squares: 1 deep, 2 a shallow place to cross.
  let wet = Array.from({ length: H }, () => new Array(W).fill(0));
  const pour = (cx, cy, r, kind) => { for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++) if (Math.hypot(x + .5 - cx, y + .5 - cy) <= r) wet[y][x] = kind(x, y); };
  if (water === 'river') {
    const across = rand() < .6 && town.size !== 'small', long = across ? W : H, wide = across ? H : W, bend = noise(13), swing = Math.min(16, wide * .25), mid = wide * (.44 + .12 * rand()), r = 1.9 + .5 * side;
    const count = Math.max(2, Math.round(long / 24)), fords = Array.from({ length: count }, (_, i) => long * (i + .5) / count + rand() * 8 - 4);
    const shallow = t => fords.some(f => Math.abs(t + .5 - f) <= 2.1) ? 2 : 1;
    for (let t = 0; t <= long; t += .5) { const c = mid + (bend(across ? t : 3, across ? 3 : t) - .5) * swing; across ? pour(t, c, r, x => shallow(x)) : pour(c, t, r, (x, y) => shallow(y)); }
  } else if (water === 'lake') {
    for (let n = Math.max(1, Math.round(side * side * .8)), i = 0; i < n; i++) {
      const cx = W * (.3 + .4 * rand()), cy = H * (.3 + .4 * rand()), r = 5 + 2.5 * side * rand(), lean = rand() - .5;
      for (let k = 0; k < 5; k++) pour(cx + (rand() - .5) * r * 1.5, cy + (rand() - .5) * r, r * (.5 + .3 * rand()), (x, y) => Math.abs(x + .5 - cx + lean * (y - cy)) <= 1.8 ? 2 : 1);
    }
  } else if (water === 'coast') {
    const shore = noise(9), where = int(0, 3), deep = 4 + 2 * side;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ([y, H - 1 - y, x, W - 1 - x][where] < deep + (shore(x, y) - .5) * 7) wet[y][x] = 1;
  }
  // Nothing narrower than two squares: each piece of water then has a corner to be deep at.
  const wide = (x, y) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([i, j]) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => wet[y + j + b]?.[x + i + a]));
  wet = wet.map((row, y) => row.map((w, x) => w && wide(x, y) ? w : 0));
  const around = (x, y) => [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].filter(([i, j]) => i >= 0 && j >= 0 && i < W && j < H).map(([i, j]) => wet[j][i]);
  const shore = distance((x, y) => around(x, y).some(w => w)), bank = distance((x, y) => around(x, y).some(w => !w));

  // Starts: as far from each other as the land allows, with a little chance in it.
  const starts = [], spots = [];
  // Larger bases keep 18 squares apart, so a map can have fewer of them, but never fewer than two. Where water takes the room they come closer to it.
  const range = n => Math.max(...spots.map(s => s[n])) - Math.min(...spots.map(s => s[n]));
  for (let dry = 9 + wider, m = 6 + wider; !spots.length || (wider && dry > 4 && Math.max(range(0), range(1)) < 20); dry--) {
    spots.length = 0;
    for (let y = m; y < H - m; y++) for (let x = m; x < W - m; x++) if (shore[y][x] >= dry) spots.push([x, y, 4 * rand()]);
  }
  const room = spots.map(([x, y]) => Math.hypot(x - W / 2, y - H / 2));
  while (starts.length < ({ small: 4, standard: wider ? 4 : 8 }[town.size] || 8) / (wider && town.size === 'small' ? 2 : 1)) {
    let best = 0;
    spots.forEach((s, i) => { if (room[i] + s[2] > room[best] + spots[best][2]) best = i; });
    if (wider && starts.length > 1 && room[best] < 18) break;
    const [x, y] = spots[best];
    starts.push([x, y]);
    spots.forEach(([i, j], n) => { const d = Math.hypot(i - x, j - y); room[n] = starts.length === 1 ? d : Math.min(room[n], d); });
  }
  const home = (x, y) => Math.min(...starts.map(([i, j]) => Math.hypot(x - i - .5, y - j - .5)));

  // The ground, by corner.
  let heights;
  const ramps = [];
  if (hills === 'plateaus') {
    const broad = noise(15), fine = noise(7), lie = corners((x, y) => broad(x, y) * .7 + fine(x, y) * .3);
    const homes = corners(home), up = (x, y) => shore[y][x] > 3.5 && (homes[y][x] <= 6.6 + wider || lie[y][x] > .52);
    const solid = open(up, 2.6), gaps = open((x, y) => !solid(x, y), 2.6), first = (x, y) => !gaps(x, y);
    const rim = distance((x, y) => !first(x, y)), second = open((x, y) => rim[y][x] > 4.5 && homes[y][x] > 8 + wider && lie[y][x] > .6, 2.6);
    const level = corners((x, y) => first(x, y) ? second(x, y) ? 2 : 1 : 0);
    // Ramps, straight and four squares wide: first where they join two places, then a few more for each plateau.
    const zone = corners(() => -1), zones = [], flat = (x, y) => x < W && y < H && wet[y][x] !== 1 && [level[y][x + 1], level[y + 1][x], level[y + 1][x + 1]].every(l => l === level[y][x]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (zone[y][x] < 0 && flat(x, y)) {
      const todo = [[x, y]], n = zones.length;
      zone[y][x] = n;
      for (const [i, j] of todo) for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (zone[b]?.[a] === -1 && flat(a, b)) { zone[b][a] = n; todo.push([a, b]); }
      zones.push({ size: todo.length, group: n, ramps: 0 });
    }
    const group = n => zones[n].group === n ? n : zones[n].group = group(zones[n].group), found = [];
    for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (level[y][x]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const top = level[y][x], point = (t, s) => [x + dx * t - dy * s, y + dy * t + dx * s];
      let fits = true;
      for (let t = -2; fits && t <= 7; t++) for (let s = -2; fits && s <= 2; s++) {
        const [i, j] = point(t, s), l = level[j]?.[i];
        fits = i > 0 && j > 0 && i < W && j < H && shore[j][i] >= 1 && (t <= 0 ? l === top : t >= 5 ? l === top - 1 : l === top || l === top - 1) && (t <= 0 || homes[j][i] > 5.8 + wider);
      }
      if (!fits) continue;
      const [a, b] = point(-1, 0), [c, d] = point(6, 0);
      found.push({ x, y, dx, dy, top, from: zone[b][a], to: zone[d][c], order: rand() });
    }
    found.sort((a, b) => a.order - b.order);
    const apart = (r, n) => ramps.every(o => Math.hypot(r.x - o.x, r.y - o.y) >= n);
    const add = r => { ramps.push(r); zones[r.from].ramps++; zones[group(r.from)].group = group(r.to); };
    for (const r of found) if (group(r.from) !== group(r.to) && apart(r, 9)) add(r);
    for (const r of found) if (zones[r.from].ramps < Math.max(2, Math.round(zones[r.from].size / 170)) && apart(r, 13)) add(r);
    heights = corners((x, y) => level[y][x] * STEP);
    for (const { x, y, dx, dy, top } of ramps) for (let t = 0; t <= 5; t++) for (let s = -2; s <= 2; s++) heights[y + dy * t + dx * s][x + dx * t - dy * s] = (top - t / 5) * STEP;
  } else {
    const ford = distance((x, y) => around(x, y).includes(2)), steep = hills === 'hilly', broad = noise(steep ? 15 : 21), fine = noise(steep ? 7 : 10), slope = .4;
    heights = corners((x, y) => {
      const b = broad(x, y), h = steep ? 8.5 * clamp((b - .28) / .6, 0, 1) ** 1.5 + 1.5 * fine(x, y) : 3.4 * b + 1.1 * fine(x, y) - .8;
      return Math.min(Math.max(0, h) * Math.min(1, shore[y][x] / (steep ? 12 : 9)), slope * ford[y][x]);
    });
    // Level each start, and let the ground run up to it no steeper than a walk.
    const seats = starts.map(([x, y]) => ({ x, y, h: Math.min(heights[y][x], slope * (.92 * shore[y][x] - 5.9 - wider)) })); // the distances run up to 8% long
    for (let n = 0; n < seats.length; n++) for (const a of seats) for (const b of seats) if (a !== b) a.h = Math.min(a.h, b.h + slope * Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - 11.4 - 2 * wider));
    heights = heights.map((row, y) => row.map((h, x) => {
      for (const s of seats) { const reach = slope * Math.max(0, Math.hypot(x - s.x - .5, y - s.y - .5) - 5.7 - wider); h = clamp(h, s.h - reach, s.h + reach); }
      return Math.min(h, .4 * shore[y][x]);
    }));
  }
  // The bed of the water: a step down from the bank, deeper towards the middle, and level where people can wade.
  // A point of land stays just dry and a nook of it just wet, which rounds the waterline off.
  const edge = near => { const dry = near.filter(w => !w).length; return near.length < 4 || dry === 2 ? -.12 : dry === 3 ? -.06 : -.2; };
  heights = heights.map((row, y) => row.map((h, x) => Math.round(100 * (shore[y][x] ? h : bank[y][x] ? around(x, y).includes(2) ? -.25 : -.12 - .45 * Math.min(3, bank[y][x]) : edge(around(x, y)))) / 100));
  const span = (x, y) => { const c = [heights[y][x], heights[y][x + 1], heights[y + 1][x], heights[y + 1][x + 1]]; return Math.max(...c) - Math.min(...c); };
  const key = (x, y) => y * W + x, spot = n => [n % W, Math.floor(n / W)], sides = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  const flood = ([x, y]) => {
    const mark = new Uint8Array(cells), list = [key(x, y)], see = (i, j) => { if (i >= 0 && j >= 0 && i < W && j < H && !mark[j * W + i] && WALKABLE.has(g[j][i])) { mark[j * W + i] = 1; list.push(j * W + i); } };
    mark[list[0]] = 1;
    for (const n of list) { const i = n % W, j = (n - i) / W; see(i + 1, j); see(i - 1, j); see(i, j + 1); see(i, j - 1); }
    return { list, size: list.length, has: n => mark[n] === 1 };
  };
  const lay = () => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y][x] = wet[y][x] ? wet[y][x] === 2 ? T.FORD : T.WATER : span(x, y) > STEEP ? T.CLIFF : T.GRASS; };
  lay();
  const clear = new Set(); // squares that stay free of trees and rocks
  for (const { x, y, dx, dy } of ramps) for (let t = -2; t <= 6; t++) for (let s = -3; s <= 2; s++) clear.add(key(x + dx * t - dy * s - (dx < 0 || dy > 0), y + dy * t + dx * s - (dy < 0)));
  // A sizeable place that nobody can walk to gets a gentle pass, cut along the shortest line from it to other ground.
  for (let left = true, round = 0; left && round < 60; round++) {
    const part = new Map(), parts = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (WALKABLE.has(g[y][x]) && !part.has(key(x, y))) { const p = flood([x, y]); for (const n of p.list) part.set(n, parts.length); parts.push(p); }
    const main = part.get(key(...starts[0])), level = (x, y) => (heights[y][x] + heights[y + 1][x + 1]) / 2;
    let best;
    for (const [n, p] of parts.entries()) if (n !== main && (p.size >= 40 || starts.some(s => p.has(key(...s))))) for (const c of p.list) {
      const [x, y] = spot(c);
      if (sides(x, y).every(([i, j]) => p.has(key(i, j)))) continue; // only from its rim
      for (let j = Math.max(1, y - 12); j < Math.min(H - 1, y + 13); j++) for (let i = Math.max(1, x - 12); i < Math.min(W - 1, x + 13); i++) {
        const long = Math.hypot(i - x, j - y), other = part.get(key(i, j));
        if (long < 3 || other === undefined || other === n || (best && long >= best.long) || Math.abs(level(x, y) - level(i, j)) > .42 * long) continue;
        let fits = true; // dry, and straight out from a start instead of along its edge
        for (let t = 0; fits && t <= long; t++) { const a = Math.round(x + (i - x) * t / long), b = Math.round(y + (j - y) * t / long); fits = shore[b][a] > 2 && home(a, b) > (t > 1 ? 6.6 : t ? 5.9 : 5) + wider; }
        if (fits) best = { x, y, i, j, long };
      }
    }
    left = !!best;
    if (!left) break;
    const { x, y, i, j, long } = best, u = (i - x) / long, v = (j - y) / long, from = level(x, y), to = level(i, j);
    for (let b = Math.max(0, Math.min(y, j) - 3); b <= Math.min(H, Math.max(y, j) + 4); b++) for (let a = Math.max(0, Math.min(x, i) - 3); a <= Math.min(W, Math.max(x, i) + 4); a++) {
      const t = (a - x - .5) * u + (b - y - .5) * v;
      if (t < -.8 || t > long + .8 || Math.abs((a - x - .5) * v - (b - y - .5) * u) > 1.8) continue;
      heights[b][a] = Math.round(100 * (from + (to - from) * clamp(t / long, 0, 1))) / 100;
      clear.add(key(Math.min(a, W - 1), Math.min(b, H - 1)));
    }
    lay();
  }

  // Woods in groves and rocks in small groups. Starts, ramps and crossings stay clear.
  g.forEach((row, y) => row.forEach((t, x) => { if (t === T.FORD) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) clear.add(key(x + i, y + j)); }));
  const free = (x, y) => g[y]?.[x] === T.GRASS && !clear.has(key(x, y)) && starts.every(([i, j]) => Math.hypot(x - i, y - j) > 5.2 + wider);
  const grove = noise(6), lie = g.map((row, y) => row.map((_, x) => grove(x, y))), dice = g.map(row => row.map(() => rand()));
  const cover = { low: .15, medium: .27, high: .4 }[town.density] * { woodland: 1, jungle: 1.3, desert: .4, alien: .7 }[terrain];
  const cut = lie.flat().sort((a, b) => b - a)[Math.floor(cells * cover)];
  g.forEach((row, y) => row.forEach((_, x) => { if (free(x, y) && dice[y][x] < (lie[y][x] > cut ? .75 : .05 * cover)) row[x] = T.TREE; }));
  for (let n = Math.round(cells / 130 * { woodland: 1, jungle: .8, desert: 1.7, alien: 1.5 }[terrain]); n > 0; n--) {
    const x = int(1, W - 2), y = int(1, H - 2);
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]].slice(0, int(1, 4))) if (free(x, y) && free(x + i, y + j)) g[y + j][x + i] = T.RAMPART;
  }
  // Each start has wood and stone of its own within ten squares, or as far again from a larger base, on a side where they do not close it in.
  const kept = new Set();
  for (const start of starts) for (const [kind, need] of [[T.RAMPART, 8], [T.TREE, 16]]) {
    const [x, y] = start, ring = [], reach = flood(start).size;
    let have = 0;
    for (let j = y - 10 - wider; j <= y + 10 + wider; j++) for (let i = x - 10 - wider; i <= x + 10 + wider; i++) {
      const d = Math.hypot(i - x, j - y), t = g[j]?.[i];
      if (d <= 10 + wider && t === kind) { have++; kept.add(key(i, j)); }
      if (d <= 9.5 + wider && (free(i, j) || (kind === T.RAMPART && d > 5.2 + wider && t === T.TREE))) ring.push([i, j, t]);
    }
    if (have >= need) continue;
    for (let turn = rand() * 6.283, tries = 0; tries < 9; tries++, turn += .7) {
      const far = ([i, j]) => Math.hypot(i - x - (7.2 + wider) * Math.cos(turn), j - y - (7.2 + wider) * Math.sin(turn)), picked = ring.sort((a, b) => far(a) - far(b)).slice(0, need - have);
      for (const [i, j] of picked) g[j][i] = kind;
      if (tries === 8 || flood(start).size > reach - need - 12) { for (const [i, j] of picked) kept.add(key(i, j)); break; }
      for (const [i, j, was] of picked) g[j][i] = was;
    }
  }

  // Everything on foot from the first start. A sizeable place behind trees or rocks gets a way in; a small one grows over.
  let main = flood(starts[0]);
  // The way back to it through whatever can be cleared. Only a start that is shut in may clear a start's own trees, and its rocks last.
  const past = new Map(main.list.map(n => [n, -1])), spread = own => { for (const [n] of past) for (const [i, j] of sides(...spot(n))) if (!past.has(key(i, j)) && (!kept.has(key(i, j)) || own > (g[j][i] === T.RAMPART)) && (WALKABLE.has(g[j]?.[i]) || g[j]?.[i] === T.TREE || g[j]?.[i] === T.RAMPART)) past.set(key(i, j), n); };
  spread(0);
  const easy = new Set(past.keys());
  spread(1);
  spread(2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (WALKABLE.has(g[y][x]) && !main.has(key(x, y))) {
    const part = flood([x, y]);
    if (starts.some(s => part.has(key(...s))) || (part.size >= 12 && easy.has(key(x, y)))) {
      for (let n = key(x, y); n >= 0; n = past.get(n) ?? -1) if (!WALKABLE.has(g[Math.floor(n / W)][n % W])) g[Math.floor(n / W)][n % W] = T.GRASS;
      main = flood(starts[0]);
    } else for (const n of part.list) g[Math.floor(n / W)][n % W] = T.TREE;
  }

  const depth = (x, y) => Math.round(100 * (-.1 - (heights[y][x] + heights[y][x + 1] + heights[y + 1][x] + heights[y + 1][x + 1]) / 4)) / 100;
  town.openland = { heights, wet: g.flatMap((row, y) => row.map((_, x) => wet[y][x] ? depth(x, y) : 0)) };
  town.players = starts;
  const team = ([x, y]) => [[x, y], ...sides(x, y)];
  town.spawns = { A: team(starts[0]), B: team(starts[1]) };
}

// Can something w by h squares stand here? Clear, dry and level enough. True to the map as it is now, also after destroy().
// Or for a kind of building and its turn: canBuild(town, x, y, 'barracks', 1). That also looks whether one can get to its door.
function canBuild(town, x, y, w = 1, h = typeof w === 'string' ? 0 : 1) {
  if (typeof w === 'string') {
    const plan = planOf(w), turn = quarter(h), at = placer(plan, x, y, turn), v = plan.findIndex(r => r.includes('D')), [i, j] = at(plan[v]?.indexOf('D'), v + 1);
    if (w === 'bridge') return spanOf(town, x, y, turn).length > 0;
    if (w in LINES) return town.tiles[y]?.[x] === T.GRASS && (w === 'road' || !atDoor(town, x, y)); // on any slope
    return canBuild(town, x, y, ...buildSize(w, turn)) && (v < 0 || v + 1 < plan.length || WALKABLE.has(town.tiles[j]?.[i]));
  }
  if (!(w >= 1 && h >= 1 && town.tiles[y]?.[x] === T.GRASS)) return false; // also when one of them is not a number
  let low = Infinity, high = -Infinity;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (town.tiles[j]?.[i] !== T.GRASS || atDoor(town, i, j)) return false;
    if (town.battlefield || town.wilderness || town.openland) for (const c of fieldCorners(town, i, j)) { low = Math.min(low, c); high = Math.max(high, c); }
  }
  return !(high - low > .4);
}

// What build() can place, seen from above with the front at the bottom: # solid, . yard to walk on, D the door, G the opening of a gate.
const BUILDABLE = {
  barracks: ['#######', '#######', '#######', '###D###'],
  tent: ['###', '###', '###', '#D#'],
  command: ['######', '######', '######', '######', '##D###'],
  motorpool: ['########', '########', '###D####', '#......#', '........', '.##..##.', '.##..##.', '........'],
  factory: ['########', '########', '########', '########', '########', '#####D##'],
  refinery: ['###.#####', '###.#####', '###.#####', '.........', '###.##.##', '###.##.##', '#D#......'],
  lab: ['######', '######', '######', '######', '######', '##D###'],
  power: ['#######', '#######', '#######', '#######', '#######', '####D##'],
  warehouse: ['########', '########', '########', '########', '########', '#####D##'],
  foundry: ['#######', '#######', '#######', '#######', '#######', '####D##'],
  workshop: ['#######', '#######', '#######', '#######', '#######', '####D##'],
  armory: ['#######', '#######', '#######', '#######', '#######', '####D##'],
  food: ['#######', '#######', '#######', '#######', '#######', '####D##'],
  school: ['#######', '#######', '#######', '#######', '#######', '###D###'],
  clinic: ['######', '######', '######', '######', '##D###'],
  house: ['####', '####', '####', '#D##'],
  turret: ['##', '##'],
  tower: ['###', '###', '###'],
  keep: ['#######', '#######', '#######', '#######', '#######', '#######', '###D###'],
  gate: ['#GG#'],
  wall: ['#'], fence: ['#'], sandbags: ['#'], road: ['.'],
  bridge: ['.'], // of its length only the water knows
};
const LINES = { wall: T.RAMPART, fence: T.FENCE, sandbags: T.COVER, road: T.ROAD }, STYLES = ['old', 'modern', 'future', 'medieval', 'steam', 'victorian', 'salvaged'];
const quarter = turn => ((Math.round(turn) || 0) % 4 + 4) % 4;
const planOf = kind => { if (!Object.hasOwn(BUILDABLE, kind)) throw new Error(`build: ${kind} is not one of ${Object.keys(BUILDABLE).join(', ')}`); return BUILDABLE[kind]; };

// How many squares it takes, for canBuild(). turn: which way the front faces, in quarter turns: 0 south, 1 west, 2 north, 3 east.
function buildSize(kind, turn = 0) {
  const plan = planOf(kind), size = [plan[0].length, plan.length];
  return quarter(turn) % 2 ? size.reverse() : size;
}

// town.before keeps what stood on each changed tile of the new map.
const changer = (town, changed) => (i, j, to) => { const g = town.tiles; if (g[j][i] !== to) { (town.before ||= {})[`${i},${j}`] ??= g[j][i]; g[j][i] = to; changed.push([i, j]); } };

// Places one building with its top left square at x, y and returns the squares it changed: none when there is no room.
// seed 0 is the standard building, any other a variation. stage: 0 a building site, 1 finished. to: [x, y], the far end of a wall.
// From a plan to the map: u to the right and v towards the front become x and y.
const placer = (plan, x, y, turn) => (u, v) => { const W = plan[0].length, H = plan.length; return [[x + u, y + v], [x + H - 1 - v, y + u], [x + W - 1 - u, y + H - 1 - v], [x + v, y + W - 1 - u]][turn]; };
// The square in front of a door stays free while the building stands.
const atDoor = (town, x, y) => !!town.placed?.some(b => b.exit && !b.ruined && b.exit[0] === x && b.exit[1] === y);
// The squares of a bridge over the water at x, y, in a straight line from land to land: none if there is no land to step on to, or it is too far.
const SPAN = 12;
function spanOf(town, x, y, turn) {
  const { tiles: g, harbor } = town, [dx, dy] = quarter(turn) % 2 ? [1, 0] : [0, 1], was = (i, j) => town.before?.[`${i},${j}`] === T.BRIDGE;
  const wet = (i, j) => (g[j]?.[i] === T.WATER || g[j]?.[i] === T.FORD) && !(harbor && j >= harbor.shore) && !placedAt(town, i, j);
  const dry = (i, j) => WALKABLE.has(g[j]?.[i]) && g[j][i] !== T.FORD && (placedAt(town, i, j)?.kind !== 'bridge' || was(i, j)); // not on a bridge that a hit takes away
  const land = (i, j, side) => dry(i, j) && Math.abs(groundHeight(town, i + .5 + side * dx * .49, j + .5 + side * dy * .49)) < .4;
  const run = (open, banks, most = SPAN) => {
    const span = [];
    let i = x, j = y;
    for (let n = 0; n < most && open(i - dx, j - dy); n++) { i -= dx; j -= dy; }
    while (span.length <= most && open(i + span.length * dx, j + span.length * dy)) span.push([i + span.length * dx, j + span.length * dy]);
    return span.length <= most && banks([i - dx, j - dy], [i + span.length * dx, j + span.length * dy]) ? span : [];
  };
  if (!wet(x, y)) return [];
  // A hole in one of the map's own bridges can be at a corner, or beside a trench, and some are longer: one end is enough there.
  const hole = was(x, y) ? run((i, j) => wet(i, j) && was(i, j), (a, b) => dry(...a) || dry(...b), Infinity) : [];
  return hole.length ? hole : run(wet, (a, b) => land(...a, 1) && land(...b, -1));
}
// Until a bridge is finished there is only the water. Its deck is at height 0, a little above every bank.
const share = n => Math.min(1, Math.max(0, +n || 0));
const squaresOf = b => Array.from({ length: b.w * b.h }, (_, n) => [b.x + n % b.w, b.y + Math.floor(n / b.w)]);
function lay(town, b, there = b.stage >= 1) {
  const put = changer(town, []);
  squaresOf(b).forEach(([i, j], n) => {
    put(i, j, there ? T.BRIDGE : b.over[n]);
    if (there) town.pads[`${i},${j}`] = town.battlefield || town.wilderness || town.openland ? 0 : null; else delete town.pads[`${i},${j}`];
  });
}
function build(town, x, y, kind, { turn = 0, team = null, seed = 0, style, stage = 1, to } = {}) {
  const plan = planOf(kind), line = LINES[kind], changed = [], put = changer(town, changed);
  if (style !== undefined && !STYLES.includes(style)) throw new Error(`build: ${style} is not one of ${STYLES.join(', ')}`);
  if (line && to) { // from square to square without cutting a corner
    const [dx, dy] = [to[0] - x, to[1] - y].map(Math.abs), steps = dx + dy, all = [];
    for (let n = 0, i = 0, j = 0; n <= steps; n++) {
      all.push(...build(town, x + Math.sign(to[0] - x) * i, y + Math.sign(to[1] - y) * j, kind, { team, seed, style, stage }));
      if (j >= dy || (i < dx && (i + .5) * dy < (j + .5) * dx)) i++; else j++;
    }
    return all;
  }
  turn = quarter(turn);
  const [w, h] = buildSize(kind, turn), land = town.battlefield || town.wilderness || town.openland;
  if (!Number.isInteger(x) || !Number.isInteger(y) || !canBuild(town, x, y, kind, turn)) return changed;
  if (kind === 'bridge') {
    const span = spanOf(town, x, y, turn), [[i, j]] = span, long = span.length;
    const b = { kind, x: i, y: j, w: turn % 2 ? long : 1, h: turn % 2 ? 1 : long, turn, style: style || styleOf(town.era), seed, team, stage: share(stage), over: span.map(([i, j]) => town.tiles[j][i]) };
    (town.placed ||= []).push(b); town.pads ||= {};
    lay(town, b);
    return span;
  }
  const place = placer(plan, x, y, turn);
  const b = { kind, x, y, w, h, turn, style: style || styleOf(town.era), seed, team, stage: share(stage) };
  let level = null;
  if (land && !line) { // halfway between the lowest and the highest corner
    let low = Infinity, high = -Infinity;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) for (const c of fieldCorners(town, i, j)) { low = Math.min(low, c); high = Math.max(high, c); }
    level = (low + high) / 2;
  }
  town.pads ||= {};
  plan.forEach((row, v) => [...row].forEach((c, u) => {
    const [i, j] = place(u, v);
    put(i, j, line || { '.': T.FLOOR, G: T.RAMPART }[c] || T.WALL);
    town.pads[`${i},${j}`] = level;
    if (c === 'D') { b.door = [i, j]; b.exit = place(u, v + 1); }
  }));
  if (kind === 'gate') b.open = false;
  (town.placed ||= []).push(b);
  return changed;
}
const styleOf = era => ({ future: 'future', modern: 'modern', nineties: 'modern', comic: 'modern', fifties: 'modern' })[baseEra(era)] || 'old';
const placedAt = (town, x, y) => town.placed?.find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h);

// Makes another kind of a building where it stands, if that takes the same squares and its door is not blocked.
function turnInto(town, b, kind) {
  const [was, plan] = [BUILDABLE[b.kind], BUILDABLE[kind]], W = plan[0].length, at = placer(plan, b.x, b.y, b.turn);
  const solid = rows => rows.join('/').replace(/D/g, '#');
  if (solid(was) !== solid(plan) || W < 2) return false; // a wall, a road and a bridge are not buildings
  const u = plan.at(-1).indexOf('D'), exit = u < 0 ? null : at(u, plan.length);
  if (exit && !WALKABLE.has(town.tiles[exit[1]]?.[exit[0]])) return false;
  b.kind = kind;
  if (exit) { b.door = at(u, plan.length - 1); b.exit = exit; } else { delete b.door; delete b.exit; }
  return true;
}
// Changes what stands at x, y: stage while it is being built, team when it is captured, open for a gate, style and kind when it is upgraded.
// Another kind needs the same size, and a free square in front of its door. Returns its squares, to redraw.
function update(town, x, y, { stage, team, open, style, kind } = {}) {
  if (style !== undefined && !STYLES.includes(style)) throw new Error(`update: ${style} is not one of ${STYLES.join(', ')}`);
  if (kind !== undefined) planOf(kind);
  const b = placedAt(town, x, y), squares = [];
  if (!b && open !== undefined && atGate(town, x, y) && !town.fort.gate.ruined) { // the gate of a fort
    const { gate } = town.fort;
    gate.open = !!open;
    for (let j = gate.y; j < gate.y + gate.h; j++) for (let i = gate.x; i < gate.x + gate.w; i++) { town.tiles[j][i] = open ? T.DOOR : T.RAMPART; squares.push([i, j]); }
    if (town.fort.bridge) squares.push(...drawbridge(town, gate.open));
    return squares;
  }
  if (!b || b.ruined) return squares;
  if (kind !== undefined && kind !== b.kind) { if (!turnInto(town, b, kind)) return squares; } else kind = undefined;
  if (style !== undefined) b.style = style;
  if (stage !== undefined) b.stage = share(stage);
  if (team !== undefined) b.team = team;
  if (b.kind !== 'gate' || b.stage < 1) open = undefined; // a gate opens once it is finished
  if ([stage, team, open, style, kind].every(v => v === undefined)) return squares;
  squares.push(...squaresOf(b));
  if (b.kind === 'bridge') lay(town, b);
  if (open !== undefined) {
    b.open = !!open;
    for (const [i, j] of squares.slice(1, -1)) town.tiles[j][i] = open ? T.FLOOR : T.RAMPART;
  }
  return squares;
}

// ---- Forts ----
// Raised ground behind steep walls, with a ditch round it, in open country. The outline is kept with fractions: the rules go by whole
// squares, and the 3D view cuts the walls along the true line. Heights are in squares. A soldier's eye is .72 above the ground.
// What a fort map has: the kind of fort. It is a star unless one asks, so that a saved map stays what it was. auto goes by the era.
const FORTS = { auto: era => /^(comic)?(medieval|castle)$/.test(era) ? 'castle' : /^(comic)?(american|west|colonial)$/.test(era) ? 'stockade' : /^(comic)?japan$/.test(era) ? 'shiro' : /^(comic)?renaissance$/.test(era) ? 'star' : 'gunfort', star: 1, castle: 1, stockade: 1, shiro: 1, gunfort: 1 };
const FORT_SIDES = { siege: { small: [4, 4], standard: [5, 5], large: [5, 6], huge: [5, 6], massive: [6, 7] }, fortress: { small: [4, 4], standard: [5, 6], large: [6, 6], huge: [6, 7], massive: [7, 8] } }; // bastions: fewest and most
const PARAPET = .5; // the low wall on top, which a soldier behind it looks over

// The ground at a point, in each of its layers: 'road' is the level way in, 'rampart' what the walls hold up, 'ditch' all that is outside.
function fortAt(fort, x, y) {
  if (fort.rings) return castleAt(fort, x, y);
  const { top, floor, walk, flat, slope, road, star, inner } = fort, cent = v => Math.round(v * 100) / 100;
  let inside = false, out = Infinity, depth = Infinity;
  star.forEach(([ax, ay], i) => {
    const [bx, by] = star[(i + 1) % star.length], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
    out = Math.min(out, Math.hypot(x - ax - t * ex, y - ay - t * ey));
    if (ay > y !== by > y && x < ax + ex * (y - ay) / ey) inside = !inside;
  });
  inner.forEach(([ax, ay], i) => { const [bx, by] = inner[(i + 1) % inner.length], ex = bx - ax, ey = by - ay; depth = Math.min(depth, (ex * (y - ay) - ey * (x - ax)) / Math.hypot(ex, ey)); });
  const on = x >= road.x && y >= road.y && x <= road.x + road.w && y <= road.y + road.h;
  return { layer: on ? 'road' : inside ? 'rampart' : 'ditch', out: inside ? -out : out, depth, rampart: cent(Math.max(0, Math.min(top, top - slope * (depth - walk)))), ditch: cent(out <= flat ? floor : Math.min(0, floor + slope * (out - flat))) };
}

const atGate = ({ fort }, x, y) => !!fort && x >= fort.gate.x && y >= fort.gate.y && x < fort.gate.x + fort.gate.w && y < fort.gate.y + fort.gate.h;

// A hit brings down the wall on three squares by three, and what falls makes a slope that one can climb. In a moat it makes a ford.
// A hit on the gate leaves the way through it open for good. 'bulldoze' does the same and leaves no rubble.
function breach(town, x, y, blast) {
  if (town.fort.rings) return undermine(town, x, y, blast);
  const { fort, tiles: g, openland: { heights, wet } } = town, changed = [], put = changer(town, changed), near = new Set(), moved = new Set(), to = blast ? T.RUBBLE : T.GRASS;
  const lie = (i, j, h) => { if (heights[j][i] !== h) { heights[j][i] = h; moved.add(`${i},${j}`); } };
  if (atGate(town, x, y)) {
    Object.assign(fort.gate, { open: true, ruined: true });
    for (let j = fort.gate.y; j < fort.gate.y + fort.gate.h; j++) for (let i = fort.gate.x; i < fort.gate.x + fort.gate.w; i++) put(i, j, blast ? T.RUBBLE : T.ROAD);
    return changed;
  }
  const corners = (i, j) => { for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) near.add(`${a},${b}`); };
  // Three by three is enough for most walls. Where it is thicker, as at the tip of a bastion, more comes down until there is a way in.
  const fallen = [], opens = () => [1, -1].every(side => fallen.some(([i, j]) => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].some(([a, b]) => g[b]?.[a] !== undefined && g[b][a] !== T.CLIFF && !fallen.some(([p, q]) => p === a && q === b) && fortAt(fort, a + .5, b + .5).out * side > 0)));
  for (let r = 1; r < 6 && (r === 1 || !opens()); r++) for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) if (`${i},${j}` in fort.walls) { delete fort.walls[`${i},${j}`]; put(i, j, to); corners(i, j); fallen.push([i, j]); }
  // Worked out from the fort as it was built, so that a second hit beside this one leaves the same slope.
  for (const id of near) {
    const [i, j] = id.split(',').map(Number), { layer, rampart, ditch } = fortAt(fort, i, j);
    if (layer !== 'road') lie(i, j, Math.round(100 * (layer === 'rampart' ? rampart - (rampart - fort.floor) / 3 : ditch + (fort.top - ditch) / 3)) / 100);
  }
  if (fort.wet) for (let j = y - 7; j <= y + 7; j++) for (let i = x - 7; i <= x + 7; i++) if (g[j]?.[i] === T.WATER && Math.hypot(i - x, j - y) <= fort.ditch + 2.5) {
    put(i, j, T.FORD);
    wet[j * town.width + i] = .2;
    for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) lie(a, b, Math.max(heights[b][a], -.3));
  }
  // The ground beside it has moved too, and a gun that stood there went down with the wall.
  for (const id of moved) {
    const [a, b] = id.split(',').map(Number);
    for (const [i, j] of [[a, b], [a - 1, b], [a, b - 1], [a - 1, b - 1]]) {
      if (g[j]?.[i] === undefined) continue;
      if (g[j][i] === T.COVER) put(i, j, to);
      if (!changed.some(([p, q]) => p === i && q === j)) changed.push([i, j]);
    }
  }
  return changed;
}

// ---- Castles ----
// A curtain wall with a walk on top, round towers, and in a large one a second, higher ring inside the first. Each ring is a rectangle through the
// middle of its wall, which is two squares thick, so that one square in three is the walk and the two beside it stop everybody.
// A stockade is a castle of logs in these rules: lower, without a second ring, and with square blockhouses for towers. They hold up a floor and a roof.
// A shiro, a Japanese castle, has the ditch and the rings of a castle, and the square towers and the room over the gate of a stockade.
// A gunfort is one ring on a line with many sides, its poly, without towers. Its wall is three squares thick and hollow: there are rooms for guns in it.

// How far a point is from a tower, negative inside. box: it is square.
const fromTower = (t, x, y) => (t.box ? Math.max(Math.abs(x - t.x), Math.abs(y - t.y)) : Math.hypot(x - t.x, y - t.y)) - t.r;

// How far a point is outside a shape that bulges everywhere, negative inside. Its corners go round like those of a star fort.
function beyond(poly, x, y) {
  let side = -Infinity, near = Infinity;
  poly.forEach(([ax, ay], i) => {
    const [bx, by] = poly[(i + 1) % poly.length], ex = bx - ax, ey = by - ay, long = Math.hypot(ex, ey), t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / long ** 2));
    side = Math.max(side, (ey * (x - ax) - ex * (y - ay)) / long); near = Math.min(near, Math.hypot(x - ax - t * ex, y - ay - t * ey));
  });
  return side <= 0 ? side : near;
}

// The same as fortAt, for a castle. part: what stands there, 'wall', 'tower', 'stair' or ''. rampart: how high it is.
function castleAt(fort, x, y) {
  const { rings, house, floor, flat, slope, road } = fort, cent = v => Math.round(v * 100) / 100, E = 1e-6;
  const on = r => x >= r.x - E && y >= r.y - E && x <= r.x + r.w + E && y <= r.y + r.h + E;
  const away = (x0, y0, x1, y1) => { const a = Math.max(x0 - x, x - x1), b = Math.max(y0 - y, y - y1); return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
  let out = away(house.x, house.y, house.x + house.w, house.y + house.h), rampart = 0, part = '';
  rings.forEach((r, n) => {
    const line = r.poly ? 1 + beyond(r.poly, x, y) : away(r.x0, r.y0, r.x1, r.y1);
    if (!n) out = Math.min(out, line - 1);
    if (on(r.road)) { if (!n) for (const t of r.towers) out = Math.min(out, fromTower(t, x, y)); return; }
    if (r.poly ? line < 1 - E && line >= 1 - r.thick - E : Math.abs(line) <= 1) { rampart = r.top + (r.lift && Math.abs((x - r.arch.x) * r.arch.dx + (y - r.arch.y) * r.arch.dy) <= 1 ? r.lift * Math.min(1, Math.max(0, 3.5 - Math.abs((x - r.arch.x) * r.arch.dy) - Math.abs((y - r.arch.y) * r.arch.dx))) : 0); part = 'wall'; }
    else for (const s of r.stairs) if (on(s)) { rampart = Math.max(0, Math.min(r.top, r.top * ((x - s.foot[0]) * s.dx + (y - s.foot[1]) * s.dy) / s.n)); part = 'stair'; }
    for (const t of r.towers) { const d = fromTower(t, x, y); if (!n) out = Math.min(out, d); if (d <= 0) { rampart = t.top; part = 'tower'; } }
  });
  const way = on(road);
  return { layer: way ? 'road' : out < 0 ? 'rampart' : 'ditch', out, part: way ? '' : part, rampart: way ? 0 : cent(rampart), ditch: cent(out <= flat ? floor : Math.min(0, floor + slope * (out - flat))) };
}

// How high one has to be to see over a square that is part of the walls, or undefined for one that can be walked on. It goes by the ground as it is now.
function castleWall(fort, h, x, y) {
  const at = [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]], lie = at.map(p => castleAt(fort, ...p)), c = at.map(([i, j]) => h[j][i]), high = Math.max(...c), drop = high - Math.min(...c);
  const up = lie.map((l, i) => !!l.part && Math.abs(c[i] - l.rampart) < .01), some = up.some(Boolean);
  if (!(drop > (some || lie.some(l => l.layer === 'road') ? 1.05 : 1.45) || (some && drop > .3 && !up.every(Boolean)))) return undefined;
  return Math.round(100 * (high + .05)) / 100; // one leans out between the merlons
}

// Is this part of a castle that still stands? One can hit the walk on a wall as well as its face.
const onWall = ({ fort, openland }, x, y) => !!fort.rings && [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].every(([i, j]) => { const l = castleAt(fort, i, j); return l.part && l.rampart > .3 && Math.abs(openland.heights[j][i] - l.rampart) < .01; });
const onBridge = ({ fort: { bridge: b } }, x, y) => !!b && x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;

// The bridge goes up when the gate shuts, and leaves the ditch open in front of it.
function drawbridge({ fort: { bridge: b, walls }, tiles: g }, down) {
  const squares = [];
  if (b) for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) { g[j][i] = down ? T.ROAD : T.CLIFF; if (down) delete walls[`${i},${j}`]; else walls[`${i},${j}`] = .05; squares.push([i, j]); }
  return squares;
}

// A hit on a castle. A wall comes down three squares wide, or wider until one can get through, and a tower as a whole. A hit on the gate or its
// bridge leaves the way in open for good, and so does the fall of one of its two towers.
function undermine(town, x, y, blast) {
  const { fort, tiles: g, openland: { heights, wet } } = town, changed = [], put = changer(town, changed), to = blast ? T.RUBBLE : T.GRASS, { gate, rings } = fort, moved = new Set();
  const lie = (i, j, h) => { if (heights[j][i] !== h) { heights[j][i] = h; moved.add(`${i},${j}`); } };
  const tower = !atGate(town, x, y) && !onBridge(town, x, y) && rings.flatMap(r => r.towers).find(t => !t.fallen && [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].some(([i, j]) => fromTower(t, i, j) <= 0)), off = r => Math.abs(Math.max(r.x0 - x - .5, x + .5 - r.x1, r.y0 - y - .5, y + .5 - r.y1)), ring = rings.find(r => tower && r.towers.includes(tower)) || rings.reduce((a, b) => off(b) < off(a) ? b : a);
  // What carries the floor over the gate: one of its towers, or the logs beside it.
  const { arch, lift } = rings[0], holds = (tower?.gate && ring === rings[0]) || ((lift || ring.poly) && Math.abs((x + .5 - arch.x) * arch.dx + (y + .5 - arch.y) * arch.dy) < 2 && Math.abs((x + .5 - arch.x) * arch.dy) + Math.abs((y + .5 - arch.y) * arch.dx) < 3.5);
  if (atGate(town, x, y) || onBridge(town, x, y) || holds) if (!gate.ruined) {
    if (!gate.open) for (const [i, j] of drawbridge(town, true)) changed.push([i, j]);
    Object.assign(gate, { open: true, ruined: true }); delete rings[0].over;
    if (lift) { // the steps up to the room over the gate go with it
      delete rings[0].lift;
      for (const s of [-2.5, 2.5]) for (const v of [-.5, .5]) {
        const i = arch.x - arch.dy * s + arch.dx * v, j = arch.y + arch.dx * s + arch.dy * v;
        if (Math.abs(heights[j][i] - rings[0].top - lift) < .01) heights[j][i] = rings[0].top;
        for (const [a, b] of [[i, j], [i - 1, j], [i, j - 1], [i - 1, j - 1]]) { if (`${a},${b}` in fort.walls) fort.walls[`${a},${b}`] = castleWall(fort, heights, a, b) ?? fort.walls[`${a},${b}`]; if (!changed.some(([p, q]) => p === a && q === b)) changed.push([a, b]); }
      }
    }
    for (let j = gate.y; j < gate.y + gate.h; j++) for (let i = gate.x; i < gate.x + gate.w; i++) put(i, j, blast ? T.RUBBLE : T.ROAD);
    if (fort.bridge) for (let j = fort.bridge.y; j < fort.bridge.y + fort.bridge.h; j++) for (let i = fort.bridge.x; i < fort.bridge.x + fort.bridge.w; i++) if (!changed.some(([p, q]) => p === i && q === j)) changed.push([i, j]);
  }
  if (!tower && (atGate(town, x, y) || onBridge(town, x, y) || ![[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].some(([i, j]) => castleAt(fort, i, j).part))) return changed;
  // Along a wall with many sides: how far a point is from the hit.
  const facing = ring.poly && ring.poly.map(([ax, ay], i) => { const [bx, by] = ring.poly[(i + 1) % ring.poly.length], n = Math.hypot(bx - ax, by - ay); return [(bx - ax) / n, (by - ay) / n, ((by - ay) * (x + .5 - ax) - (bx - ax) * (y + .5 - ay)) / n]; }).reduce((a, b) => b[2] > a[2] ? b : a);
  const fell = new Set(), square = r => { // brings down the corners round the hit, and then sorts out what can be walked on
    const reach = tower ? Math.ceil(tower.r) + 1 : facing ? r + 4 : r + 1, X = Math.floor(tower ? tower.x : x), Y = Math.floor(tower ? tower.y : y), low = [];
    for (let j = Y - reach; j <= Y + reach + 1; j++) for (let i = X - reach; i <= X + reach + 1; i++) {
      const l = heights[j]?.[i] === undefined ? {} : castleAt(fort, i, j);
      if (!l.part || Math.abs(heights[j][i] - l.rampart) > .01) continue;
      if (tower ? fromTower(tower, i, j) <= (l.part === 'tower' ? 0 : 1.2) : l.part !== 'tower' && (facing ? Math.abs((i - x - .5) * facing[0] + (j - y - .5) * facing[1]) <= r + .6 : Math.max(x - i, i - x - 1, y - j, j - y - 1) <= r)) low.push([i, j, l.rampart]);
    }
    // What a game built up there goes down with the wall.
    for (const [i, j] of low) for (const [a, b] of [[i, j], [i - 1, j], [i, j - 1], [i - 1, j - 1]]) if (placedAt(town, a, b)) changed.push(...destroy(town, a, b, 'bulldoze'));
    for (const [i, j, h] of low) { lie(i, j, Math.min(h || .05, .7)); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (castleAt(fort, i + a, j + b).layer === 'ditch') lie(i + a, j + b, Math.max(heights[j + b][i + a], -.3)); }
    for (const id of moved) {
      const [a, b] = id.split(',').map(Number);
      for (const [i, j] of [[a, b], [a - 1, b], [a, b - 1], [a - 1, b - 1]]) {
        const was = g[j]?.[i], key = `${i},${j}`, high = castleAt(fort, i + .5, j + .5);
        if (was === undefined || [T.ROAD, T.DOOR].includes(was) || (high.layer !== 'rampart' && !(key in fort.walls))) continue;
        const wall = castleWall(fort, heights, i, j);
        if (wall !== undefined) { fort.walls[key] = wall; put(i, j, T.CLIFF); }
        else if (key in fort.walls || high.part) { delete fort.walls[key]; fell.add(key); put(i, j, to); }
      }
    }
    // Is there a way from one side to the other over what fell?
    const seen = new Set([...fell].filter(k => WALKABLE.has(g[k.split(',')[1]][k.split(',')[0]])).slice(0, 1)), ends = new Set(), { x0, y0, x1, y1 } = ring;
    for (const k of seen) { const [i, j] = k.split(',').map(Number); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const n = `${a},${b}`; if (fell.has(n)) seen.add(n); else if (WALKABLE.has(g[b]?.[a]) || g[b]?.[a] === T.WATER) { if (Math.max(heights[b][a], heights[b + 1][a + 1]) < .35) ends.add(ring.poly ? beyond(ring.poly, a + .5, b + .5) < -1 : a + .5 > x0 && a + .5 < x1 && b + .5 > y0 && b + .5 < y1); } } }
    return ends.size > 1;
  };
  if (tower) { tower.fallen = true; square(0); } else for (let r = 1; r < 7 && !square(r); r++);
  const reach = fort.ditch + 2.5 + (tower ? tower.r : 0), cx = tower ? tower.x - .5 : x, cy = tower ? tower.y - .5 : y;
  if (fort.wet) for (let j = Math.floor(cy - reach); j <= cy + reach; j++) for (let i = Math.floor(cx - reach); i <= cx + reach; i++) if (g[j]?.[i] === T.WATER && Math.hypot(i - cx, j - cy) <= reach) {
    put(i, j, T.FORD); wet[j * town.width + i] = .2;
    for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) lie(a, b, Math.max(heights[b][a], -.3));
  }
  // A tower takes the ends of its walls along, and the ground beside all of it has moved.
  for (const id of moved) {
    const [a, b] = id.split(',').map(Number);
    for (const [i, j] of [[a, b], [a - 1, b], [a, b - 1], [a - 1, b - 1]]) if (g[j]?.[i] !== undefined && !changed.some(([p, q]) => p === i && q === j)) changed.push([i, j]);
  }
  return changed;
}

// Where the walls of a castle run. On the plan u goes across and v out of the gate, which is at u 0. Lines through walls and the middles of towers are at
// whole numbers, which are the middles of squares on the map.
function castlePlan(town, rand, int, kind) {
  const { width: W, height: H, size } = town, siege = town.setting === 'siege', small = size === 'small', close = siege && size === 'standard', wet = town.water !== 'none', EDGE = 3;
  // A stockade has no ditch, unless there is water for one. It and a shiro have no towers beside the gate: the walk goes through a room over it.
  const wood = kind === 'stockade', square = wood || kind === 'shiro', box = square && { box: true }, top = wood ? small ? 1.3 : 1.5 : small ? 2.4 : square ? 2.8 : 3, floor = wood ? wet ? -1 : 0 : small ? -.9 : close ? -1 : -1.3, flat = wood || small ? 1.2 : close ? 1.5 : 2.2, slope = 1, ditch = Math.round((flat - floor / slope) * 100) / 100;
  const R = wood || (square && small) ? 1.9 : square || small ? 2.6 : 3.2, MID = square ? 1.9 : 2.6, [gu, GR] = square ? [3, 0] : small ? [3, 1.7] : [4, 2.6], LIFT = .5, FRONT = square ? 1.5 : 2.5;
  const turn = siege ? rand() < .5 ? 1 : 3 : rand() < .5 ? 0 : 2, world = (u, v) => [[u, v], [-v, u], [-u, -v], [v, -u]][turn], across = turn % 2 ? H : W, along = turn % 2 ? W : H;
  // A ring from -a to b and from -c to d, with towers at its corners, along its sides and beside its gate at u g. Twelve squares from tower to tower
  // is the least that leaves room for stairs.
  const ring = (a, b, c, d, g, top, r, mid, near, nearR) => {
    const towers = [[-a, d], [b, d], [b, -c], [-a, -c]].map(([u, v]) => ({ u, v, r, top: top + LIFT, ...box, out: [Math.sign(u - g) || 1, Math.sign(v + c - 1)] })), rows = (from, to, put) => { const n = Math.max(0, (square ? Math.round((to - from) / 17) : Math.floor((to - from) / 12)) - 1); for (let i = 1; i <= n; i++) put(Math.round(from + (to - from) * i / (n + 1))); };
    if (mid) {
      rows(-a, b, u => towers.push({ u, v: -c, r: mid, top: top + LIFT, ...box, out: [0, -1] }));
      for (const [from, to] of [[-a, g - near], [g + near, b]]) rows(from, to, u => towers.push({ u, v: d, r: mid, top: top + LIFT, ...box, out: [0, 1] }));
      for (const [u, n] of [[-a, -1], [b, 1]]) rows(-c, d, v => towers.push({ u, v, r: mid, top: top + LIFT, ...box, out: [n, 0] }));
    }
    if (nearR) for (const n of [-1, 1]) towers.push({ u: g + n * near, v: d + 1, r: nearR, top, gate: true, out: [0, 1] }); // one walks through these, and over the gate
    return { a, b, c, d, g, top, towers, stairs: [] };
  };
  const outer = (wide, deep, off) => { const a = Math.round(wide / 2 + off), c = Math.ceil(deep / 2); return ring(a, wide - a, c, deep - c, 0, top, R, small ? 0 : MID, gu, GR); };
  const span = 2 * (R + ditch), widest = across - 2 * EDGE - 1 - Math.ceil(span), deepest = along - 2 * EDGE - 1 - Math.ceil(span), least = Math.ceil(2 * (gu + GR + R) + 1);
  // How many squares it takes, with its ditch.
  const takes = r => { let n = 0; const far = Math.ceil(R + ditch); for (let u = -r.a - far; u <= r.b + far; u++) for (let v = -r.c - far; v <= r.d + far; v++) { const x = Math.max(-r.a - u, u - r.b), y = Math.max(-r.c - v, v - r.d); if ((x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y)) - 1 <= ditch + .3 || r.towers.some(t => (square ? Math.max(Math.abs(u - t.u), Math.abs(v - t.v)) : Math.hypot(u - t.u, v - t.v)) - t.r <= ditch + .3)) n++; } return n; };
  let wide = widest, deep = deepest;
  if (siege) { const shape = .9 + rand() * .35; deep = Math.ceil(least / 1.25); for (let n = deep; n <= deepest; n++) { const w = Math.max(least, Math.min(widest, Math.round(n * shape))); if (takes(outer(w, n, 0)) > .32 * W * H) break; [wide, deep] = [w, n]; } }
  const spare = Math.max(0, Math.floor(wide / 2 - least / 2)), plan = [outer(wide, deep, siege || spare < 3 ? int(-Math.min(spare, 2), Math.min(spare, 2)) : int(-4, 4))], [o] = plan;
  // A second ring, where there is room for it: at the back, and its gate not in line with the first.
  if (!wood && wide >= 36 && deep >= 30) {
    const w = Math.max(20, Math.min(40, Math.round(wide * .46))), d = Math.max(16, Math.min(34, deep - 17, Math.round(deep * .6))), at = int(-o.a + 8, o.b - 8 - w), c = o.c - 7;
    plan.push(ring(-at, at + w, c, d - c, Math.round(at + w / 2 + (rand() < .5 ? -1 : 1) * Math.max(0, w / 2 - 10)), top + 1, MID, 0, 3, square ? 0 : 1.7));
  }
  // The great tower stands at the back of the last ring, in the middle or to one side.
  const last = plan.at(-1), room = last.a + last.b - 3, kw = wood ? Math.max(5, Math.min(8, Math.round(room * .3))) : Math.max(5, Math.min(10, Math.round(room * .38))), kd = wood ? small ? 3 : 4 : Math.max(5, Math.min(9, Math.round((last.c + last.d - 3) * .36))), side = Math.max(0, Math.floor((room - kw) / 2) - (wood || small ? 2 : 3)), middle = (last.b - last.a) / 2;
  const ku = Math.round(middle - kw / 2 + [-1, 0, 1][int(0, 2)] * side) + .5, keep = { u: ku, v: -last.c + 4.5, w: kw, h: kd };
  const far = o.d + 1, long = Math.ceil(ditch - .6), cents = n => Math.round(n * 100) / 100;
  // Stairs along the inside of the walls. Each goes where nothing else is, as near as it can to where it is wanted.
  const steps = wood ? 2 : small ? 3 : 4;
  plan.forEach((r, n) => {
    const P = { left: (s, i) => [-r.a + i, s], right: (s, i) => [r.b - i, s], back: (s, i) => [s, -r.c + i] }, sides = [['right', -r.c, r.d], ['left', -r.c, r.d], ['back', -r.a, r.b]], rise = steps + n;
    for (const [side, from, to] of sides) for (const share of side === 'back' ? [.5] : to - from > 44 ? [.72, .2] : [.72]) {
      if (side === 'back' && to - from < 30) continue;
      let best, least = Infinity;
      for (const dir of [1, -1]) for (let s = from + .5; s < to; s++) {
        const at = k => s + dir * k, clear = [1.5, 2.5, 3.5].every(i => Array.from({ length: rise + 3 }, (_, k) => P[side](at(k - 1), i)).every(([u, v]) => r.towers.every(t => Math.hypot(u - t.u, v - t.v) > t.r + .3) && !(u > keep.u - 1.2 && v > keep.v - 1.2 && u < keep.u + keep.w + 1.2 && v < keep.v + keep.h + 1.2)));
        const ends = [rise, rise + 1].every(k => [-.5, .5].every(i => { const [u, v] = P[side](at(k), i); return r.towers.every(t => Math.hypot(u - t.u, v - t.v) > t.r); })), score = Math.abs(at(rise / 2) - from - share * (to - from)) + (dir > 0 ? 0 : .3);
        if (clear && ends && Math.min(at(-1), at(rise + 1)) > from + 1 && Math.max(at(-1), at(rise + 1)) < to - 1 && score < least) { least = score; best = { s, dir }; }
      }
      if (best) r.stairs.push({ n: rise, at: [P[side](best.s, 1.5), P[side](best.s + best.dir * (rise + 1), 2.5)], dir: side === 'back' ? [best.dir, 0] : [0, best.dir], out: { left: [-1, 0], right: [1, 0], back: [0, -1] }[side] });
    }
  });
  // All of it on the map.
  const reach = R + ditch, [p, q] = [world(-o.a - reach, -o.c - reach), world(o.b + reach, o.d + reach)], [x0, x1, y0, y1] = [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])], slack = Math.max(0, H - 2 * EDGE - 1 - (y1 - y0));
  const cx = Math.floor(!siege ? W / 2 - (x0 + x1) / 2 : turn === 3 ? EDGE - x0 + 1 : W - EDGE - x1 - 1) + .5, cy = Math.floor(H / 2 - (y0 + y1) / 2 + (siege ? (rand() - .5) * slack : 0)) + .5;
  const spot = (u, v) => { const [x, y] = world(u, v); return [cx + x, cy + y]; }, way = (u, v) => world(u, v).map(n => n + 0), rect = (u0, v0, u1, v1) => { const [a, b] = spot(u0, v0), [c, d] = spot(u1, v1); return { x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(c - a), h: Math.abs(d - b) }; };
  const rings = plan.map(r => {
    const { x, y, w, h } = rect(-r.a, -r.c, r.b, r.d), [fx, fy] = way(0, 1);
    return { x0: x, y0: y, x1: x + w, y1: y + h, top: r.top, road: rect(r.g - 1.5, r.d - 2.5, r.g + 1.5, r.d + 2.5), arch: { x: spot(r.g, r.d)[0], y: spot(r.g, r.d)[1], dx: fx, dy: fy, near: r === o ? gu : 3 }, ...(square && { lift: LIFT }),
      // The floor over the gate: the way from side to side, and the room in front of it and behind. Below it is the road.
      over: { top: r.top + (square ? LIFT : 0), floors: [rect(r.g - 2.5, r.d - .5, r.g + 2.5, r.d + .5), square ? rect(r.g - 2.5, r.d - 1.2, r.g + 2.5, r.d + 1.2) : rect(r.g - 1.1, r.d - 1.2, r.g + 1.1, r.d + (r === o ? 2.1 : 1.1))] },
      towers: r.towers.map(t => { const [x, y] = spot(t.u, t.v), [dx, dy] = way(...t.out); return { x, y, r: t.r, top: t.top, dx, dy, ...(t.gate && { gate: true }), ...(t.box && box) }; }),
      stairs: r.stairs.map(s => { const a = s.at[0], b = s.at[1], [dx, dy] = way(...s.dir), [ox, oy] = way(...s.out); return { ...rect(a[0], a[1], b[0], b[1]), foot: spot(...a), dx, dy, ox, oy, n: s.n }; }) };
  });
  const [cu, cv] = [keep.u + (kw >> 1) + .5, keep.v + kd]; // in front of its door
  town.fort = { kind, x: cx, y: cy, turn, top, floor, flat, slope, ditch, wet, rings, house: rect(-2.3, o.d - 1, 2.3, o.d + FRONT), ...((wet || !wood) && { bridge: rect(-1.5, o.d + FRONT, 1.5, o.d + FRONT + long) }), road: rect(-1.5, o.d - 2.5, 1.5, o.d + FRONT + Math.ceil(ditch + .5)), keep: rect(keep.u, keep.v, keep.u + kw, keep.v + kd) };
  return { world, rect, spot, cx, cy, turn, far, top, ditch, lane: o.d - 3, plan, keep, court: [cu, cv] };
}

// Where the walls of a gun fort run, on a plan like that of a castle. It has one of three shapes: a broad front with the gate and two long faces that meet at
// the back, a long hexagon, or an octagon. Its corners are cut, so that the walk on top is as wide there as anywhere.
function gunPlan(town, rand, int) {
  const { width: W, height: H, size } = town, siege = town.setting === 'siege', small = size === 'small', close = siege && size === 'standard', wet = town.water !== 'none', EDGE = 3, THICK = 3;
  const top = small ? 2.4 : 3, floor = small ? -.9 : close ? -1 : -1.3, flat = small ? 1.2 : close ? 1.5 : 2.2, slope = 1, ditch = Math.round((flat - floor / slope) * 100) / 100, rise = small ? 3 : 4, cents = n => Math.round(n * 100) / 100;
  const turn = siege ? rand() < .5 ? 1 : 3 : rand() < .5 ? 0 : 2, world = (u, v) => [[u, v], [-v, u], [-u, -v], [v, -u]][turn], across = turn % 2 ? H : W, along = turn % 2 ? W : H, shape = int(0, 2), ratio = .95 + rand() * .3;
  const plan = (wide, deep) => {
    const a = wide / 2, c = Math.floor(deep / 2), d = deep - c, cut = Math.min(wide, deep) * .27, [p, q, m, n] = [[2, 2, a - 2, deep * .42], [wide * .16, deep / 2 - 2, wide * .16, deep / 2 - 2], [cut, cut, cut, cut]][shape];
    return { a, c, d, line: [[-a + p, d], [-a, d - q], [-a, -c + n], [-a + m, -c], [a - m, -c], [a, -c + n], [a, d - q], [a - p, d]].map(p => p.map(cents)) };
  };
  const takes = ({ line }) => line.reduce((sum, [x, y], i) => { const [a, b] = line[(i + 1) % 8]; return sum + (x * b - a * y) / 2 + Math.hypot(a - x, b - y) * ditch; }, Math.PI * ditch ** 2);
  const room = n => 2 * Math.floor((n - 2 * EDGE - 1 - 2 * Math.ceil(ditch)) / 2), widest = room(across), deepest = room(along);
  let wide = widest, deep = deepest;
  if (siege) for (let n = deep = 16; n <= deepest; n++) { const w = Math.min(widest, 2 * Math.round(n * ratio / 2)); if (takes(plan(w, n)) > .318 * W * H) break; [wide, deep] = [w, n]; }
  const o = plan(wide, deep);
  // The yard: what is left inside walls of that thickness. Each side in turn cuts off what lies behind it.
  const yard = o.line.reduce((rest, [ax, ay], i) => {
    const [bx, by] = o.line[(i + 1) % 8], long = Math.hypot(bx - ax, by - ay), deep = ([x, y]) => ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long - THICK;
    return rest.flatMap((p, k) => { const q = rest[(k + 1) % rest.length], e = deep(p), f = deep(q), t = e / (e - f); return [...e >= 0 ? [p] : [], ...e >= 0 !== f >= 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : []]; });
  }, [[-99, 99], [-99, -99], [99, -99], [99, 99]]).filter(([x, y], i, all) => { const [a, b] = all[(i + 1) % all.length]; return Math.hypot(a - x, b - y) > .02; }).map(p => p.map(cents));
  // Stairs along the straight sides of the yard: on both sides of the gate where there is room, and in the middle of the others.
  const stairs = [];
  yard.forEach(([ax, ay], i) => {
    const [bx, by] = yard[(i + 1) % yard.length], level = Math.abs(ay - by) < .02, upright = Math.abs(ax - bx) < .02; if (!level && !upright) return;
    const out = level ? [0, Math.sign(ay)] : [Math.sign(ax), 0], P = (s, i) => level ? [s, ay - out[1] * (i - 1)] : [ax - out[0] * (i - 1), s], [from, to] = (level ? [ax, bx] : [ay, by]).sort((a, b) => a - b), front = level && ay > 0;
    for (const [lo, hi, want] of front ? [[3, to, to], [from, -3, from]] : [[from, to, (from + to) / 2]]) {
      let best, least = Infinity;
      for (const dir of [1, -1]) for (let s = Math.ceil(lo) - .5; s <= hi; s++) { const ends = [s - dir * 1.2, s + dir * (rise + 1.3)], score = Math.abs(s + dir * rise / 2 - want) + (dir > 0 ? 0 : .3); if (Math.min(...ends) >= lo && Math.max(...ends) <= hi && score < least) { least = score; best = { s, dir }; } }
      if (best) stairs.push({ n: rise, at: [P(best.s, 1.5), P(best.s + best.dir * (rise + 1), 2.5)], dir: level ? [best.dir, 0] : [0, best.dir], out });
    }
  });
  // All of it on the map.
  const [p, q] = [world(-o.a - ditch, -o.c - ditch), world(o.a + ditch, o.d + ditch)], [x0, x1, y0, y1] = [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])], slack = Math.max(0, H - 2 * EDGE - 1 - (y1 - y0));
  const cx = Math.floor(!siege ? W / 2 - (x0 + x1) / 2 : turn === 3 ? EDGE - x0 + 1 : W - EDGE - x1 - 1) + .5, cy = Math.floor(H / 2 - (y0 + y1) / 2 + (siege ? (rand() - .5) * slack : 0)) + .5;
  const spot = (u, v) => { const [x, y] = world(u, v); return [cents(cx + x), cents(cy + y)]; }, way = (u, v) => world(u, v).map(n => n + 0), rect = (u0, v0, u1, v1) => { const [a, b] = spot(u0, v0), [c, d] = spot(u1, v1); return { x: Math.min(a, c), y: Math.min(b, d), w: cents(Math.abs(c - a)), h: cents(Math.abs(d - b)) }; };
  const { d } = o, box = rect(-o.a, -o.c, o.a, d), [fx, fy] = way(0, 1), [gx, gy] = spot(0, d - THICK / 2), long = Math.ceil(ditch - .1);
  const ring = { x0: box.x, y0: box.y, x1: box.x + box.w, y1: box.y + box.h, top, thick: THICK, poly: o.line.map(p => spot(...p)), yard: yard.map(p => spot(...p)), road: rect(-1.5, d - THICK - 1.5, 1.5, d + 1.5), arch: { x: gx, y: gy, dx: fx, dy: fy, near: 3 },
    over: { top, floors: [rect(-2.5, d - 2.5, 2.5, d - .5)] }, towers: [], stairs: stairs.map(({ n, at: [a, b], dir, out }) => { const [dx, dy] = way(...dir), [ox, oy] = way(...out); return { ...rect(...a, ...b), foot: spot(...a), dx, dy, ox, oy, n }; }) };
  town.fort = { kind: 'gunfort', x: cx, y: cy, turn, top, floor, flat, slope, ditch, wet, rings: [ring], house: rect(-2.3, d - 2, 2.3, d + .5), bridge: rect(-1.5, d + .5, 1.5, d + .5 + long), road: rect(-1.5, d - THICK - 1.5, 1.5, d + .5 + Math.ceil(ditch + .5)) };
  return { world, rect, spot, cx, cy, turn, far: d, top, ditch, lane: d - THICK - 2 };
}

// What stands on the walls of a gun fort: a lookout on every corner, and guns along the sides, each square on to its wall. One can walk past all of them, from one side of the gate to the other.
function wallGuns({ tiles: g, fort }, { level }) {
  const [ring] = fort.rings, { poly, top } = ring, key = (x, y) => `${x},${y}`, free = new Set(); fort.guns = []; fort.posts = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === T.GRASS && level(x, y, top)) free.add(key(x, y)); }));
  const whole = () => { const seen = new Set([...free].slice(0, 1)); for (const k of seen) { const [x, y] = k.split(',').map(Number); for (const n of [key(x + 1, y), key(x - 1, y), key(x, y + 1), key(x, y - 1)]) if (free.has(n)) seen.add(n); } return seen.size === free.size; };
  const put = (list, x, y, dx, dy, apart) => {
    const i = Math.floor(x), j = Math.floor(y), k = key(i, j); if (!free.has(k) || g[j][i] !== T.GRASS || Math.hypot(x - ring.arch.x, y - ring.arch.y) < 4.5 || [...fort.guns, ...fort.posts].some(q => Math.hypot(q.x - i, q.y - j) < (list === fort.posts ? apart : 2.9))) return;
    free.delete(k); if (!whole()) { free.add(k); return; }
    g[j][i] = T.COVER; list.push({ x: i, y: j, dx: Math.round(dx * 100) / 100, dy: Math.round(dy * 100) / 100 }); return true;
  };
  const sides = poly.map(([ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length], long = Math.hypot(bx - ax, by - ay); return { ax, ay, bx, by, long, dx: (by - ay) / long, dy: (ax - bx) / long }; });
  const apart = Math.max(11, sides.reduce((n, s) => n + s.long, 0) / 7), post = (x, y, dx, dy) => [[1.5, 0], [1.9, 0], [1.2, 0], [1.5, .8], [1.5, -.8], [2.3, 0]].some(([n, s]) => put(fort.posts, x - dx * n - dy * s, y - dy * n + dx * s, dx, dy, apart));
  for (const { ax, ay, bx, by, long, dx, dy } of sides) if (long < 5) post((ax + bx) / 2, (ay + by) / 2, dx, dy);
  sides.forEach((s, i) => { const p = sides.at(i - 1), x = s.dx + p.dx, y = s.dy + p.dy, n = Math.hypot(x, y); if (s.long >= 5 && p.long >= 5) post(s.ax, s.ay, x / n, y / n); });
  for (const { ax, ay, bx, by, long, dx, dy } of sides) for (let c = 0, count = Math.floor(long / 4.8); c < count; c++) { const s = (c + .5) / count; put(fort.guns, ax + (bx - ax) * s - dx * 1.35, ay + (by - ay) * s - dy * 1.35, dx, dy); }
}

// What stands inside a castle: the great tower with a court in front of it, the way there, and the rest with their backs to the walls.
function castleYard(town, int, { spot, rect, plan, keep, court: [cu, cv], top }, { outside, level }) {
  const { width: W, height: H, tiles: g, buildings, density, fort, size } = town, small = size === 'small', wood = fort.kind === 'stockade', shiro = fort.kind === 'shiro', yard = (x, y) => g[y]?.[x] === T.GRASS && outside(x, y) < 0 && level(x, y, 0);
  const square = (u, v) => spot(u, v).map(Math.floor), each = (r, put) => { for (let y = Math.round(r.y); y < Math.round(r.y + r.h); y++) for (let x = Math.round(r.x); x < Math.round(r.x + r.w); x++) put(x, y); };
  const raise = (name, r, floors, door) => { each(r, (x, y) => { g[y][x] = x > r.x && y > r.y && x < r.x + r.w - 1 && y < r.y + r.h - 1 ? T.FLOOR : T.WALL; }); g[door[1]][door[0]] = T.DOOR; buildings.push({ name, landmark: true, x: r.x, y: r.y, w: r.w, h: r.h, floors, door }); };
  const o = plan[0], r = plan.at(-1), lay = (u0, v0, u1, v1, t) => each(rect(Math.min(u0, u1) - 1.5, Math.min(v0, v1) - 1.5, Math.max(u0, u1) + 1.5, Math.max(v0, v1) + 1.5), (x, y) => { if (yard(x, y)) g[y][x] = t; });
  const box = Object.fromEntries(Object.entries(fort.keep).map(([k, n]) => [k, Math.round(n)])); raise(wood ? 'Headquarters' : 'Keep', box, wood ? small ? 1 : 2 : small ? 3 : 4, square(cu, cv - .5));
  // The foot of every stair stays free.
  for (const { stairs } of fort.rings) for (const s of stairs) for (const n of [.5, 1.5]) { const x = Math.floor(s.foot[0] - s.dx * n - s.ox * .5), y = Math.floor(s.foot[1] - s.dy * n - s.oy * .5); if (yard(x, y)) g[y][x] = T.PATH; }
  // From the gate to the court, round the corner if there is a second gate on the way.
  const deep = Math.min(wood ? 7 : 4, Math.max(2, r.d - 2 - cv)), beside = wood ? 3 : 1; let from = o.d;
  if (r !== o) { const bend = Math.round((o.d + r.d) / 2) + 1; lay(0, from, 0, bend, T.ROAD); lay(0, bend, r.g, bend, T.ROAD); lay(r.g, bend, r.g, r.d, T.ROAD); from = r.d; }
  const turn = Math.round(cv) + 1; lay(r.g, from, r.g, turn, T.ROAD); lay(r.g, turn, cu, turn, T.ROAD);
  each(rect(keep.u - beside, cv, keep.u + keep.w + beside, cv + deep), (x, y) => { if (yard(x, y) || g[y][x] === T.ROAD && outside(x, y) < -1) g[y][x] = T.PLAZA; });
  for (const side of [1, -1]) { // a well at the edge of the court, out of the way
    const [x, y] = square(cu + side * Math.ceil(keep.w / 2), cv + .5); if (fort.well || g[y]?.[x] !== T.PLAZA) continue;
    g[y][x] = T.COVER; fort.well = [x, y];
  }
  if (wood) { // the flag, on the parade ground
    const [x, y] = square(cu, cv + deep - 1.5);
    if (deep > 3 && [-1, 0, 1].every(j => [-1, 0, 1].every(i => g[y + j]?.[x + i] === T.PLAZA))) { g[y][x] = T.COVER; fort.flag = [x, y]; }
  }
  // Guns on the towers and in the blockhouses, turned outwards: ballistas or cannons, by era. One can walk round them.
  fort.guns = [];
  for (const { towers } of fort.rings) towers.forEach((t, n) => {
    const x = Math.floor(t.x), y = Math.floor(t.y), long = Math.hypot(t.dx, t.dy);
    if (t.gate || (n > 3 && n % 2) || (small && n > 1) || g[y][x] !== T.GRASS) return;
    g[y][x] = T.COVER; fort.guns.push({ x, y, dx: Math.round(100 * t.dx / long) / 100, dy: Math.round(100 * t.dy / long) / 100 });
  });
  // The buildings of the yards. Each takes the place with the least room behind it, and faces away from the wall.
  const room = g.reduce((n, row, y) => n + row.filter((_, x) => yard(x, y)).length, 0), full = { low: .34, medium: .48, high: .62 }[density] * (wood ? .75 : 1) * room;
  const far = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => outside(x, y) < 0 && level(x, y, 0) ? 99 : 0)), sweep = (ys, xs, a) => { for (const y of ys) for (const x of xs) far[y][x] = Math.min(far[y][x], (far[y + a]?.[x] ?? 0) + 1, (far[y][x + a] ?? 0) + 1); }, up = n => [...Array(n).keys()], down = n => up(n).reverse();
  sweep(up(H), up(W), -1); sweep(down(H), down(W), 1); // steps to the nearest wall
  const names = wood ? ['Barracks', 'Trading Post', 'Stables', 'Smithy', 'Officers', 'Storehouse', 'Cabin', 'Powder House', 'Bakehouse', 'Barracks'] : shiro ? ['Palace', 'Guard House', 'Stables', 'Smithy', 'Barracks', 'Kitchen', 'Rice Store', 'Armory', 'Teahouse', 'Storehouse'] : ['Great Hall', 'Chapel', 'Stables', 'Smithy', 'Barracks', 'Kitchen', 'Granary', 'Armory', 'Bakehouse', 'Storehouse'];
  const lesser = wood ? ['Cabin', 'Barracks', 'Cabin', 'Workshop', 'Storehouse'] : ['Barracks', 'Stables', 'Quarters', 'Workshop', 'Storehouse'], [hx, hy] = spot(cu, cv + 2);
  const sums = test => { const s = new Int32Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) for (let x = 0, n = 0; x < W; x++) { n += test(x, y) ? 0 : 1; s[(y + 1) * (W + 1) + x + 1] = s[y * (W + 1) + x + 1] + n; } return (x, y, w, h) => x >= 0 && y >= 0 && x + w <= W && y + h <= H && s[(y + h) * (W + 1) + x + w] - s[y * (W + 1) + x + w] - s[(y + h) * (W + 1) + x] + s[y * (W + 1) + x] === 0; };
  for (let n = 0, used = 0, cut = 0; used < full && n < 90 && cut < 3; n++) {
    const name = names[n] || lesser[n % 5], grand = name === 'Great Hall' || name === 'Palace', long = Math.max(3, (grand ? small ? 6 : 8 : name === 'Barracks' ? int(6, 7) : int(4, 6)) - 2 * cut), deep = cut || small ? 3 : grand ? 5 : 4;
    const bare = sums(yard), open = sums((x, y) => [T.GRASS, T.PLAZA, T.ROAD, T.PATH].includes(g[y][x]) && level(x, y, 0)), twist = int(0, 99); let best, least = Infinity;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (g[y][x] === T.GRASS && far[y][x]) for (const [w, h] of [[long, deep], [deep, long]]) {
      if (!bare(x, y, w, h) || !open(x - 1, y - 1, w + 2, h + 2)) continue;
      for (const way of w > h ? [1, -1] : [2, -2]) {
        const flat = w > h, door = flat ? [x + (w >> 1), way > 0 ? y + h - 1 : y] : [way > 0 ? x + w - 1 : x, y + (h >> 1)], back = flat ? [[x, way > 0 ? y : y + h - 1], [x + w - 1, way > 0 ? y : y + h - 1]] : [[way > 0 ? x : x + w - 1, y], [way > 0 ? x : x + w - 1, y + h - 1]];
        const score = 3 * back.reduce((m, [i, j]) => m + far[j][i], 0) + .12 * Math.hypot(door[0] - hx, door[1] - hy) + .9 * Math.abs(Math.sin(x * 3.1 + y * 5.7 + twist));
        if (score < least) { least = score; best = { r: { x, y, w, h }, door, step: flat ? [0, way] : [way / 2, 0] }; }
      }
    }
    if (!best) { if (n >= names.length) cut++; continue; }
    raise(name, best.r, grand || (name === 'Barracks' && !small && !wood) ? 2 : 1, best.door);
    for (let s = 1; s < 5 && yard(best.door[0] + best.step[0] * s, best.door[1] + best.step[1] * s); s++) g[best.door[1] + best.step[1] * s][best.door[0] + best.step[0] * s] = T.PATH;
    used += long * deep;
  }
}

// siege: the fort has at most a third of the map, at one end of it. fortress: it has all of the map.
function fortMap(town, rand, int, kind, reach) {
  const castle = !/star|gunfort/.test(kind), plan = (castle ? castlePlan : kind === 'star' ? starPlan : gunPlan)(town, rand, int, kind), land = fortLand(town, rand, plan);
  (castle ? castleYard : starYard)(town, int, plan, land);
  fortField(town, rand, int, plan, land);
  if (reach) fortCountry(town, reach, rand, int, plan, land);
}

// Open country round a fort that has the map to itself, for the armies that march on it. What is in the middle stays square for square as it is without, and so
// does its ground. The land begins level with it and rolls further out, with woods, rocks and level places for camps, and the road goes on to the new edge.
function fortCountry(town, R, rand, int, { ditch }, { gx, gy, outside }) {
  const { tiles: old, width: w, height: h, fort, openland: land, density, terrain, size } = town, W = w + 2 * R, H = h + 2 * R, drift = drifting(W, H, rand);
  const far = (x, y) => Math.max(R - x, x - R - w + 1, R - y, y - R - h + 1), edge = (x, y) => Math.max(R - x, x - R - w, R - y, y - R - h); // how far out a square is, and a corner. 0 or less in the middle
  const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => old[y - R]?.[x - R] ?? T.GRASS)), broad = drift(19), fine = drift(9);
  const heights = Array.from({ length: H + 1 }, (_, y) => Array.from({ length: W + 1 }, (_, x) => land.heights[y - R]?.[x - R] ?? Math.max(0, 3.6 * broad(x, y) + fine(x, y) - 1.1) * Math.min(1, Math.max(0, edge(x, y) - 3) / 9)));
  // The road winds on from where it left the map, and the first camp lies on it, near the edge.
  const turnOff = rand() * 6.3, bend = k => k < 7 ? 0 : Math.round(3 * (Math.sin(k / 9 + turnOff) - Math.sin(7 / 9 + turnOff))), x0 = Math.floor(fort.x) + R, y0 = Math.floor(fort.y) + R, camps = [];
  for (let n = 0, k = 0, v = 0; k < R; n++) {
    if (far(x0 + gx * n, y0 + gy * n) < 1) continue;
    if (++k < R - 12) v += Math.sign(bend(k) - v); // straight again where the camp is
    for (const s of [-1, 0, 1]) g[y0 + gy * n + gx * (s + v)][x0 + gx * n + gy * (s + v)] = T.ROAD;
    if (k === R - 6) camps.push([x0 + gx * n + gy * v, y0 + gy * n + gx * v]);
  }
  pitch(camps, heights.flatMap((row, y) => row.flatMap((_, x) => x > 5 && y > 5 && x < W - 6 && y < H - 6 && edge(x, y) > 8 ? [[x, y]] : [])), { small: 4, standard: 5, large: 6, huge: 7 }[size] || 8, 20);
  flatten(heights, camps, (x, y) => edge(x, y) > 0, (x, y) => .35 * (edge(x, y) - 8), 7); // low enough for the slope to end before the middle
  heights.forEach(row => row.forEach((v, x) => { row[x] = Math.round(v * 100) / 100; }));

  // Woods and rocks, half as many as in the field of a siege. What grows on the old edge of the map goes on a little.
  const grove = drift(6), cover = { low: .06, medium: .11, high: .17 }[density] * ({ jungle: 1.3, desert: .4, alien: .7 }[terrain] || 1), clamp = (v, most) => Math.max(0, Math.min(most - 1, v - R));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = far(x, y), dice = rand(); if (k < 1 || g[y][x] !== T.GRASS || camps.some(([i, j]) => Math.hypot(x - i, y - j) < 8)) continue;
    if (k < 5 ? old[clamp(y, h)][clamp(x, w)] === T.TREE && dice < .8 - .15 * k : grove(x, y) > 1 - cover * 1.9 && dice < .7) g[y][x] = T.TREE; else if (dice > .993) g[y][x] = T.RAMPART;
  }
  if (town.condition === 'wartorn') for (let n = 22 * (W * H - w * h) / 3744; n > 0; n--) { const x = int(1, W - 2), y = int(1, H - 2); for (const [i, j] of [[x, y], [x + 1, y], [x, y + 1]]) if (far(i, j) > 0 && [T.GRASS, T.TREE].includes(g[j][i])) g[j][i] = T.CRATER; }
  // What nobody can get to grows over.
  const seen = new Uint8Array(W * H), list = [camps[0]]; seen[camps[0][1] * W + camps[0][0]] = 1;
  for (const [x, y] of list) for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(g[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; list.push([i, j]); }
  g.forEach((row, y) => row.forEach((t, x) => { if (far(x, y) > 0 && WALKABLE.has(t) && !seen[y * W + x]) row[x] = T.TREE; }));

  const { walls, rings = [] } = fort; delete fort.walls; shift(fort, R, R); shift(town.buildings, R, R);
  for (const r of rings) { r.x0 += R; r.x1 += R; r.y0 += R; r.y1 += R; }
  fort.walls = Object.fromEntries(Object.entries(walls).map(([id, top]) => [id.split(',').map(v => +v + R).join(), top]));
  Object.assign(town, { width: W, height: H, tiles: g, core: { x: R, y: R, w, h }, openland: { heights, wet: g.flatMap((row, y) => row.map((_, x) => far(x, y) > 0 ? 0 : land.wet[(y - R) * w + x - R])) } });
  const out = (x, y) => far(x, y) > 0 ? Infinity : outside(x - R, y - R);
  fortStarts(town, out, camps.filter(([x, y]) => seen[y * W + x]), camps[0], (x, y) => out(x, y) < ditch + 2);
}

// Where the walls of a star fort run.
function starPlan(town, rand, int) {
  const { width: W, height: H, size } = town, siege = town.setting === 'siege', small = size === 'small', wet = town.water !== 'none';
  const close = siege && size === 'standard', slope = 1, top = small ? 1.5 : close ? 1.8 : 2, floor = small || close ? -1 : -1.3, walk = small ? 1.4 : close ? 1.5 : 1.9, flat = small || close ? 1.5 : 2.2, ditch = flat - floor / slope, EDGE = 3;
  const sides = int(...(FORT_SIDES[town.setting][size] || FORT_SIDES[town.setting].huge)), turn = siege ? rand() < .5 ? 1 : 3 : rand() < .5 ? 0 : 2; // where the gate faces, as for a building
  const world = (u, v) => [[u, v], [-v, u], [-u, -v], [v, -u]][turn];
  const area = p => Math.abs(p.reduce((sum, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return sum + x * b - a * y; }, 0)) / 2;
  const round = p => p.reduce((sum, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return sum + Math.hypot(a - x, b - y); }, 0);
  // A polygon with its flat side to the gate, `far` from the middle, and a bastion on each corner.
  const draw = (far, wide) => {
    const r = far / Math.cos(Math.PI / sides), inner = Array.from({ length: sides }, (_, i) => { const a = Math.PI * (.5 + (2 * i + 1) / sides); return [r * wide * Math.cos(a), r * Math.sin(a)]; }), star = [];
    inner.forEach((v, i) => {
      const unit = ([x, y]) => { const d = Math.hypot(x, y); return [x / d, y / d]; }, go = (p, d, n) => [p[0] + d[0] * n, p[1] + d[1] * n];
      const p = inner[(i + sides - 1) % sides], q = inner[(i + 1) % sides], a = unit([p[0] - v[0], p[1] - v[1]]), b = unit([q[0] - v[0], q[1] - v[1]]);
      const long = Math.min(26, Math.hypot(p[0] - v[0], p[1] - v[1]), Math.hypot(q[0] - v[0], q[1] - v[1])), tip = unit([-a[0] - b[0], -a[1] - b[1]]);
      const P = go(v, a, .23 * long), Q = go(v, b, .23 * long); // the shoulders stand out at right angles to the walls on either side
      star.push(P, go(P, [-a[1], a[0]], .15 * long), go(v, tip, .37 * long), go(Q, [b[1], -b[0]], .15 * long), Q);
    });
    const cent = p => world(...p).map(n => Math.round(n * 100) / 100);
    return { inner: inner.map(cent), star: star.map(cent) };
  };
  const box = p => { const xs = p.map(v => v[0]), ys = p.map(v => v[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const fits = ({ star }) => { const [a, b, c, d] = box(star), share = area(star) + round(star) * ditch + Math.PI * ditch ** 2; return c - a + 2 * ditch <= W - 2 * EDGE - 1 && d - b + 2 * ditch <= H - 2 * EDGE - 1 && (!siege || share <= .33 * W * H); };
  let far = 6, wide = 1;
  while (fits(draw(far + 1, 1))) far++;
  if (siege) while (wide < 1.5 && fits(draw(far, wide + .05))) wide += .05; // what is left of its third
  else for (let n = far, most = 0; n >= far * .7; n--) { // of all that fit the map, the one with the most room
    let w = 1;
    while (w < 2.4 && fits(draw(n, w + .05))) w += .05;
    const size = area(draw(n, w).inner);
    if (size > most) { most = size; far = n; wide = w; }
  }
  const shape = draw(far, wide), [x0, y0, x1, y1] = box(shape.star), slack = H - 2 * EDGE - 1 - (y1 - y0 + 2 * ditch);
  const cx = Math.floor(!siege ? W / 2 : turn === 3 ? EDGE + ditch - x0 + 1 : W - EDGE - ditch - x1 - 1) + .5, cy = Math.floor(H / 2 - (y0 + y1) / 2 + (siege ? (rand() - .5) * slack : 0)) + .5;
  const put = p => p.map(([x, y]) => [Math.round((x + cx) * 100) / 100, Math.round((y + cy) * 100) / 100]), rect = (u0, v0, u1, v1) => { const [a, b] = world(u0, v0), [c, d] = world(u1, v1); return { x: cx + Math.min(a, c), y: cy + Math.min(b, d), w: Math.abs(c - a), h: Math.abs(d - b) }; };
  const foot = Math.ceil(walk + top / slope), fort = town.fort = { kind: 'star', x: cx, y: cy, turn, top, floor, walk, flat, slope, ditch: Math.round(ditch * 100) / 100, wet,
    star: put(shape.star), inner: put(shape.inner), road: rect(-1.5, far - foot - .5, 1.5, far + Math.ceil(ditch) + .5) };
  // The rampart, without the cutting for the road.
  const gap = fort.star.findIndex((p, i) => { const q = fort.star[(i + 1) % fort.star.length], [u, v] = world(0, far); return Math.hypot((p[0] + q[0]) / 2 - cx - u, (p[1] + q[1]) / 2 - cy - v) < .1; });
  fort.solid = [...fort.star.slice(0, gap + 1), ...[[1.5, far], [1.5, far - foot - .5], [-1.5, far - foot - .5], [-1.5, far]].map(([u, v]) => { const [x, y] = world(u, v); return [cx + x, cy + y]; }), ...fort.star.slice(gap + 1)];
  return { world, rect, cx, cy, turn, far, top, walk, ditch, lane: far - foot - 3 };
}

// Smooth noise from 0 to 1 for a map of W by H: drifting(W, H, rand)(scale) is a function of x and y.
const drifting = (W, H, rand) => scale => {
  const cols = Math.ceil(W / scale) + 2, at = Array.from({ length: cols * (Math.ceil(H / scale) + 2) }, rand), ease = t => t * t * (3 - 2 * t);
  return (x, y) => { const i = Math.floor(x / scale), j = Math.floor(y / scale), u = ease(x / scale - i), v = ease(y / scale - j), n = j * cols + i; return (at[n] * (1 - u) + at[n + 1] * u) * (1 - v) + (at[n + cols] * (1 - u) + at[n + cols + 1] * u) * v; };
};
// More camps, as far from the first and from each other as the field allows, and the ground under them, level, with a slope round it.
function pitch(camps, field, many, gap = 13) {
  const away = p => Math.min(...camps.map(c => Math.hypot(p[0] - c[0], p[1] - c[1])));
  while (camps.length < many) { const next = field.reduce((best, p) => away(p) > away(best) ? p : best); if (away(next) < gap) break; camps.push(next); }
}
function flatten(heights, camps, may, most = () => Infinity, flat = 5.5) {
  const seats = camps.map(([x, y]) => [x, y, Math.min(most(x, y), heights[y][x])]);
  heights.forEach((row, y) => row.forEach((h, x) => { if (may(x, y)) for (const [i, j, level] of seats) { const reach = .4 * Math.max(0, Math.hypot(x - i - .5, y - j - .5) - flat); row[x] = Math.max(level - reach, Math.min(level + reach, row[x])); } }));
}

// The ground, the camps of the attackers, the walls and the road with its gate.
// plan: world turns a place as seen from the middle of the fort, with the gate at the far end of v, into steps on the map. rect gives the squares of a box
// on that plan. far is how far out the wall with the gate stands, and lane where the road begins.
function fortLand(town, rand, { world, rect, cx, cy, turn, far, top, ditch, lane }) {
  const { width: W, height: H, tiles: g, size, fort } = town, siege = town.setting === 'siege', { wet } = fort, castle = !!fort.rings;
  // The ground, by corner. Out in the field it rolls.
  const drift = drifting(W, H, rand);
  const broad = drift(19), fine = drift(9), lie = Array.from({ length: H + 1 }, (_, y) => Array.from({ length: W + 1 }, (_, x) => fortAt(fort, x, y)));
  const heights = lie.map((row, y) => row.map(({ layer, out, rampart, ditch: low }, x) => layer === 'road' ? 0 : layer === 'rampart' ? rampart : out < ditch ? low : siege ? Math.max(0, 3.6 * broad(x, y) + fine(x, y) - 1.1) * Math.min(1, Math.max(0, out - ditch - 3) / 9) : 0));
  const key = (x, y) => `${x},${y}`, [gx, gy] = world(0, 1), outside = (x, y) => lie[y][x].out; // gx, gy: one step out of the gate
  // Camps for the attackers on level ground: one on the road, the others as far from it and from each other as the field allows.
  const camps = [], field = [];
  if (siege) {
    for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) if (outside(x, y) > ditch + 7) field.push([x, y]);
    const aim = Math.floor(cy); // the road runs straight out
    camps.push(field.reduce((best, p) => Math.abs(p[1] - aim) < 1 && (!best || (p[0] - best[0]) * gx > 0) ? p : best, null) || field[0]);
    pitch(camps, field, { small: 2, standard: 3, large: 4, huge: 5 }[size] || 6);
    flatten(heights, camps, (x, y) => outside(x, y) > ditch);
  }
  heights.forEach(row => row.forEach((h, x) => { row[x] = Math.round(h * 100) / 100; }));
  const around = (x, y) => [heights[y][x], heights[y + 1][x], heights[y + 1][x + 1], heights[y][x + 1]], level = (x, y, h) => around(x, y).every(c => c === h);

  // The walls: every square that is too steep to walk on, or that a wall runs through.
  fort.walls = {};
  const crossed = (x, y) => castle ? fort.walls[key(x, y)] >= top : fort.star.some(([ax, ay], i) => { // does the line have a stretch inside the square?
    const [bx, by] = fort.star[(i + 1) % fort.star.length]; let a = 0, b = 1;
    for (const [p, d, lo] of [[ax, bx - ax, x + .15], [ay, by - ay, y + .15]]) { if (!d) { if (p < lo || p > lo + .7) return false; continue; } const s = (lo - p) / d, t = (lo + .7 - p) / d; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); }
    return b > a;
  });
  const inRoad = (x, y) => x >= fort.road.x && y >= fort.road.y && x < fort.road.x + fort.road.w && y < fort.road.y + fort.road.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = around(x, y), high = Math.max(...c), low = Math.min(...c);
    if (inRoad(x, y)) g[y][x] = T.ROAD;
    else if (castle && castleWall(fort, heights, x, y) !== undefined) { g[y][x] = T.CLIFF; fort.walls[key(x, y)] = castleWall(fort, heights, x, y); }
    else if (!castle && outside(x, y) < ditch + 2 && (high - low > 1.45 || (outside(x, y) < 1.5 && outside(x, y) > -1.5 && crossed(x, y)))) { g[y][x] = T.CLIFF; fort.walls[key(x, y)] = Math.round(100 * ((high > .3 || crossed(x, y) ? Math.max(high, top) : high) + PARAPET)) / 100; }
    else if (wet && (c[0] + c[1] + c[2] + c[3]) / 4 < -.3) g[y][x] = T.WATER;
  }
  // The road to the edge of the map.
  for (let [x, y] = [Math.floor(cx), Math.floor(cy)], n = 0; n < W + H; n++) {
    for (const s of [-1, 0, 1]) { const i = x + gx * n + gy * s, j = y + gy * n + gx * s; if (n > lane && g[j]?.[i] === T.GRASS) g[j][i] = T.ROAD; }
  }
  const leaves = rect(-1.5, far - 1.5, 1.5, far - .5);
  fort.gate = { ...leaves, turn, open: true };
  for (let y = leaves.y; y < leaves.y + leaves.h; y++) for (let x = leaves.x; x < leaves.x + leaves.w; x++) g[y][x] = T.DOOR;
  return { drift, lie, heights, key, gx, gy, outside, camps, around, level, crossed, leaves };
}

// The guns of a star fort, and what stands inside it.
function starYard(town, int, { cx, cy, top, walk }, { gx, gy, outside, around, level }) {
  const { width: W, height: H, tiles: g, buildings, density, fort } = town, small = town.size === 'small';
  // Guns behind the parapet, each square on to the wall, so that it fires through a port: on the faces of the bastions, and on the long walls
  // between them where the walk is wide enough to pass behind.
  fort.guns = [];
  const many = fort.kind === 'gunfort'; if (many) wallGuns(town, { level });
  else fort.star.forEach(([ax, ay], n) => {
    const [bx, by] = fort.star[(n + 1) % fort.star.length], long = Math.hypot(bx - ax, by - ay), [dx, dy] = [(by - ay) / long, (ax - bx) / long], face = n % 5 === 1 || n % 5 === 2;
    const count = face ? Math.max(1, Math.round(long / 4.2)) : n % 5 === 4 && walk > 1.8 ? Math.floor(long / 5.5) : 0;
    for (let c = 0; c < count; c++) {
      const s = (c + .5) / count + (face ? (n % 5 === 1 ? -.08 : .08) : 0), x = ax + (bx - ax) * s, y = ay + (by - ay) * s, i = Math.floor(x - dx * 1.35), j = Math.floor(y - dy * 1.35);
      if (Math.hypot(x - fort.gate.x - fort.gate.w / 2, y - fort.gate.y - fort.gate.h / 2) < 5 || g[j]?.[i] !== T.GRASS || !level(i, j, top) || fort.guns.some(q => Math.hypot(q.x - i, q.y - j) < 2.5)) continue;
      g[j][i] = T.COVER;
      fort.guns.push({ x: i, y: j, dx: Math.round(dx * 100) / 100, dy: Math.round(dy * 100) / 100 });
    }
  });

  // Inside: a parade ground in the middle, and the buildings round it in rows, each with its door towards the middle.
  const yard = (x, y) => g[y]?.[x] === T.GRASS && outside(x, y) < 0 && level(x, y, 0), mx = Math.floor(cx), my = Math.floor(cy);
  const room = g.flatMap((row, y) => row.map((_, x) => [x, y])).filter(([x, y]) => yard(x, y)).length, half = room < 130 ? 0 : Math.max(1, Math.min(5, Math.round(Math.sqrt(room) / 9)));
  for (let y = my - half; y <= my + half; y++) for (let x = mx - half - (half > 0); x <= mx + half + (half > 0); x++) if (yard(x, y)) g[y][x] = T.PLAZA;
  for (let n = half; n < W; n++) for (const s of [-1, 0, 1]) { const i = mx + gx * n + gy * s, j = my + gy * n + gx * s; if (yard(i, j)) g[j][i] = T.ROAD; }
  if (many) { // the flag in the middle, and the foot of every stair stays free
    if (g[my][mx] === T.PLAZA && half) { g[my][mx] = T.COVER; fort.flag = [mx, my]; }
    for (const s of fort.rings[0].stairs) for (const n of [.5, 1.5]) { const x = Math.floor(s.foot[0] - s.dx * n - s.ox * .5), y = Math.floor(s.foot[1] - s.dy * n - s.oy * .5); if (yard(x, y)) g[y][x] = T.PATH; }
  }
  const names = many ? ['Headquarters', 'Barracks', 'Magazine', 'Officers', 'Storehouse', 'Armory', 'Hospital', 'Workshop', 'Bakehouse', 'Barracks'] : ['Governor', 'Barracks', 'Magazine', 'Chapel', 'Storehouse', 'Armory', 'Hospital', 'Officers', 'Bakehouse', 'Stables'], full = { low: .4, medium: .58, high: .75 }[density] * room, lesser = ['Barracks', 'Storehouse', 'Quarters', 'Workshop'];
  for (let n = 0, used = 0, cut = 0; used < full && n < 160 && cut < 3; n++) {
    // When the large ones no longer fit, smaller ones fill what is left.
    const name = names[n] || lesser[n % 4], tight = room < 260, long = Math.max(tight && cut > 1 ? 3 : 4, (name === 'Barracks' ? int(6, tight ? 6 : 8) : name === names[0] ? tight ? 5 : 6 : int(4, 5)) - 2 * cut), deep = tight || cut ? 3 : 4;
    let best, least = Infinity;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (yard(x, y)) for (const [w, h] of [[long, deep], [deep, long]]) {
      const ax = x + w / 2 - cx, ay = y + h / 2 - cy, flatways = w > h, door = flatways ? [x + (w >> 1), ay < 0 ? y + h - 1 : y] : [ax < 0 ? x + w - 1 : x, y + (h >> 1)];
      const step = flatways ? [0, ay < 0 ? 1 : -1] : [ax < 0 ? 1 : -1, 0], score = Math.hypot(door[0] + .5 - cx, door[1] + .5 - cy) + .6 * Math.abs(flatways ? ax : ay) + (flatways ? 0 : .8);
      if (score >= least || (flatways ? Math.abs(ay) : Math.abs(ax)) < deep / 2 + .5) continue;
      let clear = WALKABLE.has(g[door[1] + step[1]]?.[door[0] + step[0]]);
      for (let j = y - 1; clear && j <= y + h; j++) for (let i = x - 1; clear && i <= x + w; i++) clear = i >= x && j >= y && i < x + w && j < y + h ? yard(i, j) : [T.GRASS, T.PLAZA, T.ROAD, T.PATH].includes(g[j]?.[i]) && Math.max(...around(i, j)) < 1.3;
      if (clear) { least = score; best = { x, y, w, h, door, step }; }
    }
    if (!best) { if (n >= names.length) cut++; continue; }
    const { x, y, w, h, door, step } = best;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = i > x && j > y && i < x + w - 1 && j < y + h - 1 ? T.FLOOR : T.WALL;
    g[door[1]][door[0]] = T.DOOR;
    for (let s = 1; s < 9 && yard(door[0] + step[0] * s, door[1] + step[1] * s); s++) g[door[1] + step[1] * s][door[0] + step[0] * s] = T.PATH;
    buildings.push({ name, landmark: true, x, y, w, h, floors: name === names[0] || (name === 'Barracks' && !small) ? 2 : 1, door });
    used += w * h;
  }
}

// The woods, the war and where everybody starts.
function fortField(town, rand, int, { cx, cy, far, top, ditch }, { drift, lie, heights, key, gx, gy, outside, camps, around, level, crossed, leaves }) {
  const { width: W, height: H, tiles: g, buildings, size, terrain, density, fort } = town, siege = town.setting === 'siege', small = size === 'small', mx = Math.floor(cx), my = Math.floor(cy);
  // Woods in the field, out of range of the walls, and nowhere on the road or in a camp.
  const grove = drift(6), dice = g.map(row => row.map(rand)), cover = { low: .1, medium: .2, high: .32 }[density] * ({ jungle: 1.3, desert: .4, alien: .7 }[terrain] || 1);
  const open = (x, y) => g[y][x] === T.GRASS && outside(x, y) > ditch + (siege ? 7 : 3) && camps.every(([i, j]) => Math.hypot(x - i, y - j) > 6);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y)) { if (grove(x, y) > 1 - cover * 1.9 && dice[y][x] < .7) g[y][x] = T.TREE; else if (dice[y][x] > .993) g[y][x] = T.RAMPART; }

  // On foot from the gate one gets everywhere. What is shut in by trees grows over, and a camp gets its way cleared first.
  const from = [Math.floor(leaves.x + leaves.w / 2), Math.floor(leaves.y + leaves.h / 2)];
  const reached = () => { const seen = new Uint8Array(W * H), list = [from[1] * W + from[0]]; seen[list[0]] = 1; for (const n of list) { const x = n % W, y = (n - x) / W; for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WALKABLE.has(g[j]?.[i]) && !seen[j * W + i]) { seen[j * W + i] = 1; list.push(j * W + i); } } return seen; };
  let seen = reached();
  for (const [x, y] of camps) if (!seen[y * W + x]) { // straight to the road, whatever grows there
    for (let j = y; j !== my; j += Math.sign(my - y)) for (const i of [x, x + 1]) if (g[j][i] === T.TREE || g[j][i] === T.RAMPART) g[j][i] = T.GRASS;
    seen = reached();
  }
  g.forEach((row, y) => row.forEach((t, x) => {
    if (!WALKABLE.has(t) || t === T.FLOOR || seen[y * W + x]) return;
    if (outside(x, y) > 1) row[x] = T.TREE;
    else { row[x] = T.CLIFF; fort.walls[key(x, y)] = top + PARAPET; } // the very tip of a bastion, behind its gun
  }));

  town.openland = { heights, wet: g.flatMap((row, y) => row.map((t, x) => t === T.WATER ? Math.round(100 * (-.1 - around(x, y).reduce((a, b) => a + b) / 4)) / 100 : 0)) };
  if (town.condition === 'wartorn') {
    // After weeks of shelling: breaches on the side of the field, houses in ruins and craters. All of it only opens ground up.
    const facing = Object.keys(fort.walls).map(id => id.split(',').map(Number)).filter(([x, y]) => crossed(x, y) && (x - cx) * gx + (y - cy) * gy > far * .2 && Math.abs((x - cx) * gy) + Math.abs((y - cy) * gx) > (fort.kind === 'castle' ? 7 : 4));
    for (let n = small ? 1 : int(2, 3); n > 0 && facing.length; n--) { const [x, y] = facing[int(0, facing.length - 1)]; if (`${x},${y}` in fort.walls) breach(town, x, y, true); }
    for (const b of buildings) {
      b.ruined = rand() < .45;
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (b.ruined && (g[y][x] === T.WALL || g[y][x] === T.FLOOR) && rand() < (g[y][x] === T.WALL ? .35 : .1)) g[y][x] = T.RUBBLE;
    }
    for (let n = 22 * W * H / 3744; n > 0; n--) { const x = int(1, W - 2), y = int(1, H - 2); for (const [i, j] of [[x, y], [x + 1, y], [x, y + 1]]) if ([T.GRASS, T.PLAZA, T.TREE].includes(g[j][i]) && (outside(i, j) > 0 || level(i, j, 0))) g[j][i] = T.CRATER; }
    delete town.before; // this is how the map begins
  }
  const first = camps[0] || [0, 1, 2, 3].map(n => [mx + gx * (far + Math.ceil(ditch) + 3 - n), my + gy * (far + Math.ceil(ditch) + 3 - n)]).find(([x, y]) => WALKABLE.has(g[y]?.[x]));
  fortStarts(town, outside, camps, first, (x, y) => siege ? outside(x, y) < ditch + 2 : outside(x, y) < ditch + 1 && !level(x, y, 0));
}

// Where everybody starts: A, who attacks, at first, B in the fort, and the others in the camps and wherever shut does not forbid it.
function fortStarts(town, outside, camps, first, shut) {
  const { width: W, tiles: g, buildings, fort, openland: { heights: h } } = town, level = (x, y) => !h[y][x] && !h[y + 1][x] && !h[y + 1][x + 1] && !h[y][x + 1];
  const keep = buildings[0]?.door || [Math.floor(fort.x), Math.floor(fort.y)], team = ([x, y]) => [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([i, j]) => WALKABLE.has(g[j]?.[i]) && g[j][i] !== T.DOOR && g[j][i] !== T.FLOOR);
  // The defender starts as near the governor's door as one can without being seen from where the attacker starts, down the road and through the gate.
  const eyes = team(first), places = g.flatMap((row, y) => row.map((t, x) => [x, y])).filter(([x, y]) => outside(x, y) < -1 && level(x, y) && WALKABLE.has(g[y][x]) && ![T.DOOR, T.FLOOR].includes(g[y][x]) && ![-1, 0, 1].some(j => [-1, 0, 1].some(i => g[y + j][x + i] === T.COVER)));
  places.sort((p, q) => Math.hypot(p[0] - keep[0], p[1] - keep[1]) - Math.hypot(q[0] - keep[0], q[1] - keep[1]));
  const hidden = room => places.find(p => team(p).length >= room && eyes.every(e => team(p).every(q => !lineOfSight(town, ...e, ...q)))), home = hidden(4) || hidden(1) || team(keep)[0];
  town.spawns = { A: eyes, B: team(home) }; // A attacks, B holds the fort
  const taken = new Set(g.flatMap((row, y) => row.flatMap((_, x) => shut(x, y) ? y * W + x : [])));
  const more = spread(g, first, 24, taken).filter(p => [first, home, ...camps].every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 4));
  town.players = [first, home, ...camps.slice(1), ...more].slice(0, 16);
}

function battlefieldMap(town, rand, int, flooding) {
  const { width:W, height:H, tiles:g, buildings } = town;
  const depth = -.92, level = ['low','medium','high'].indexOf(town.density);
  const heights = Array.from({length:H+1}, () => Array(W+1).fill(0));
  const field = town.battlefield = { heights, trenches:{}, wet:{}, hills:[], towers:[], sandbags:[],
    flooding:['mixed','wet'].includes(flooding) ? flooding : 'dry' };
  const north = Math.round(H*.27), mid = W>>1;
  // Its own dice, so the trenches, ruins and squads of a seed don't move. Both sides get the same number.
  const posts = salt => {
    const v = Math.sin((town.seed+1)*salt)*43758.5453;
    return 1+BATTLE_POSTS[town.size].filter(mark => v-Math.floor(v)>=mark).length;
  };
  const pillboxes = posts(37.71), towers = posts(83.23);
  town.spawns = {};
  for (const side of [1,-1]) {
    const row = y => side === 1 ? H-1-y : y;
    const cx = Math.round(W*(side===1 ? .33 : .67)) + int(-2,2);
    const rear = north-6;
    // The squad's own pillbox, then one toward the far flank and one on the near flank.
    [cx, ...[.28,.89].map(f => side===1 ? W-1-Math.round(W*f) : Math.round(W*f))].slice(0,pillboxes).forEach((px,n) => {
      buildings.push({ kind:'pillbox', name:`Pillbox ${side===1?'A':'B'}${n ? n+1 : ''}`, landmark:true,
        x:px-3, y:Math.min(row(rear),row(rear+4)), w:7, h:5, floors:1, door:[px,row(rear)] });
      for (let i=-3; i<=3; i++) for (let j=0; j<=4; j++) {
        const flank = Math.abs(i)===3;
        // COVER marks a firing slit. Solid below eye height, open to sight.
        g[row(rear+j)][px+i] = flank ? (j===2 ? T.COVER : T.WALL)
          : j===0 ? (i===0 ? T.DOOR : T.WALL)
          : j===4 ? (Math.abs(i)<=1 ? T.COVER : T.WALL) : T.FLOOR;
      }
    });
    town.spawns[side===1?'A':'B'] = [-2,-1,1,2].map(i => [cx+i,row(rear-2)]);

    // Each trench tile has its own NW, SW, SE, NE floor corners beneath the flat lip.
    function dig(x,y,a=depth,b=depth,c=depth,d=depth) {
      g[row(y)][x] = T.PATH;
      field.trenches[row(y)*W+x] = side===1 ? [b,a,d,c] : [a,b,c,d];
    }
    const left = int(5,8), right = W-1-int(5,8);
    const bend = [left+int(4,6), mid-int(4,6), mid+int(4,6), right-int(4,6)];
    let y = north;
    for (let x=left; x<=right; x++) {
      dig(x,y);
      if (bend.includes(x)) {
        const target = y===north ? north+int(1,2) : north;
        while (y!==target) { y+=Math.sign(target-y); dig(x,y); }
      }
    }
    for (let i=0; i<2; i++) {
      const a = i*depth/2, b = (i+1)*depth/2;
      dig(left+i,north,a,a,b,b);
      dig(right-i,north,b,b,a,a);
      dig(mid,north+2-i,b,a,a,b);
    }
  }

  // Which squares hold water, and how deep. The surface is waterLine in battlefield.js.
  for (const [i,floor] of Object.entries(field.trenches))
    if (Math.min(...floor)<-.7 && (field.flooding==='wet' || (field.flooding==='mixed' && i>=W*H/2)))
      field.wet[i] = Math.round((-.7-Math.min(...floor))*100)/100;

  // Leave a traversable apron around each broken shell, including on Small.
  const count = 1+level+(W>=88 ? 1 : 0);
  for (let n=0; n<count; n++) {
    const w = int(5,7), h = int(5,7);
    const x = Math.round(W*(.21+.58*(n+.5)/count)-w/2)+int(-1,1);
    const y = Math.floor((H-h)/2)+int(-1,1);
    const door = [x+(w>>1),y+h-1];
    buildings.push({kind:'ruin', name:'Ruins', landmark:true, ruined:true, x,y,w,h,floors:1,door});
    for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
      const edge = i===0 || j===0 || i===w-1 || j===h-1;
      const breach = (j===0 && i===1) || (i===w-1 && j===h-2) || rand()<.26;
      g[y+j][x+i] = !edge ? T.FLOOR : breach ? T.RUBBLE : T.WALL;
    }
    g[y][x+w-1] = g[y+1][x+w-1] = g[y][x+w-2] = T.WALL;
    g[door[1]][door[0]] = T.DOOR;
  }

  // Platforms and straight stair runs, with an unobstructed approach from the rear.
  // Between the pillboxes, then at the far end. Towers of one side share their rows (see fieldCorners).
  for (const up of [1,-1]) for (const c of [Math.round(W*.43),Math.round(W*.72)+5,Math.round(W*.11)].slice(0,towers)) {
    const x=(up>0 ? c : W-c)-1;
    const y=up>0 ? north-4 : H-north+1;
    const stairs={x:x+1,y:up>0 ? y-4 : y+3,w:1,h:4,up};
    const tower={x,y,w:3,h:3,height:2.8,stairs};
    field.towers.push(tower);
    for (const r of [tower,stairs]) for (let j=r.y;j<r.y+r.h;j++)
      g[j].fill(T.PLAZA,r.x,r.x+r.w);
    // Low sandbag walls with a gap onto the deck stairs.
    for (const d of [-1,1]) for (let i=2;i<5;i++) {
      const a=x+1+d*i, b=y+1;
      if (g[b][a]!==T.GRASS || buildings.some(p=>b>=p.y && b<p.y+p.h && Math.abs(p.door[0]-a)<5)) continue;
      g[b][a]=T.COVER;
      field.sandbags.push([a,b]);
    }
  }

  // Waterways fit between the trench lines and the ruined buildings. A bridge
  // always carries the middle ramp route, with alternate crossings on both flanks.
  if (town.water==='river' || town.water==='canals') {
    const river=town.water==='river';
    const span=Math.max(1,Math.floor(H/2)-north-8);
    const width=river ? Math.min(3,span) : 1;
    const crossings=[Math.round(W*.19),mid,Math.round(W*.81)];
    for (let x=0;x<W;x++) {
      const meander=river ? Math.round((span-width)*(.5+.46*Math.sin(x*.19+town.seed))) : 0;
      const start=north+3+meander;
      const t=crossings.some(c=>x===c || x===c+1) ? T.BRIDGE : T.WATER;
      for (let y=start;y<start+width;y++) {
        g[y][x]=t;
        if (!river) g[H-1-y][x]=t;
      }
    }
  } else if (town.water==='lake') {
    const rx=W*.072, ry=H*.115;
    for (let y=0;y<H;y++) for (let x=0;x<W;x++)
      if (((x-W*.84)/rx)**2+((y-H*.5)/ry)**2<1+.09*Math.sin(x+y) && g[y][x]===T.GRASS) g[y][x]=T.WATER;
  } else if (town.water==='coast') {
    for (let y=0;y<H;y++) g[y].fill(T.WATER,0,2+Math.round(.5+.49*Math.sin(y*.39+town.seed)));
  }

  // Broad flanking hills and lower ridges behind the lines. Cap the grade
  // approaching foundations, the trench lips and the edge of the map.
  for (const s of [-1,1]) {
    const x = Math.round(W*(s<0 ? .13 : .87));
    field.hills.push({x:x+int(-1,1), y:(H>>1)+int(-2,2), rx:W*.15, ry:H*.28, peak:int(26,35)/10},
      {x:Math.round(W*(s<0 ? .24 : .76)), y:Math.round(H*(s<0 ? .12 : .88)), rx:W*.21, ry:H*.16, peak:int(17,26)/10});
  }
  for (let y=1; y<H; y++) for (let x=1; x<W; x++) {
    if ([g[y][x],g[y-1][x],g[y][x-1],g[y-1][x-1]].some(t=>t!==T.GRASS)) continue;
    // No hill right in front of a firing slit. Only in this size: the others can have one, and their seeds must not change.
    if (town.size==='massive' && buildings.some(b=>b.kind==='pillbox' && Math.abs(x-b.x-3.5)<4 && y>b.y-5 && y<b.y+b.h+5)) continue;
    for (const p of field.hills) {
      const r2 = ((x-p.x)/p.rx)**2 + ((y-p.y)/p.ry)**2;
      if (r2<1) heights[y][x] += p.peak*(1-r2)**2;
    }
    heights[y][x] = Math.round(heights[y][x]*100)/100;
  }
  for (const dir of [1,-1]) for (let y=dir>0?1:H-1; y>0 && y<H; y+=dir)
    for (let x=dir>0?1:W-1; x>0 && x<W; x+=dir)
      heights[y][x] = Math.min(heights[y][x], .48+Math.min(heights[y-dir][x], heights[y][x-dir]));

  // Shell holes share the ground mesh. Keep trench entrances and foundations clear.
  for (let i=0; i<W*H*(.006+level*.004); i++) {
    const x=int(3,W-3), y=int(north-1,H-north+1);
    if (g.slice(y-2,y+2).some(r=>r.slice(x-2,x+2).some(t=>t!==T.GRASS))) continue;
    for (const r of [y-1,y]) for (const c of [x-1,x]) g[r][c]=T.CRATER;
    heights[y][x] -= .28;
  }
}

function fieldCorners(town,x,y) {
  const pad = town.pads?.[`${x},${y}`]; // under a placed building the ground is level
  if (pad != null) return [pad,pad,pad,pad];
  const {heights:h, trenches} = town.battlefield || town.wilderness || town.openland;
  if (town.battlefield && town.tiles[y][x]===T.PLAZA) {
    const inRow=r=>y>=r.y && y<r.y+r.h;
    const tower=town.battlefield.towers.find(t=>inRow(t) || inRow(t.stairs));
    const s=tower.stairs;
    if (inRow(tower)) return Array(4).fill(tower.height);
    const step=tower.height/s.h;
    const a=(s.up>0 ? y-s.y : s.y+s.h-y)*step;
    const b=a+s.up*step;
    return [a,b,b,a];
  }
  return trenches?.[y*town.width+x] || [h[y][x],h[y+1][x],h[y+1][x+1],h[y][x+1]];
}

// Interpolate the two rendered triangles on either side of the NW-SE diagonal.
function groundHeight(town,x,y) {
  if (!town.battlefield && !town.wilderness && !town.openland) return deckHeight(town,x,y);
  x=Math.min(town.width,Math.max(0,x)); y=Math.min(town.height,Math.max(0,y)); // outside, the height of the edge
  const i=Math.min(town.width-1,Math.floor(x)), j=Math.min(town.height-1,Math.floor(y)), u=x-i, v=y-j;
  const [a,b,c,d]=fieldCorners(town,i,j);
  return a*(1-Math.max(u,v)) + c*Math.min(u,v) + (u>v ? d*(u-v) : b*(v-u));
}

// Find recreation space after placement. Only grass and scattered trees are eligible.
// Reserve existing starts, and use a summed-area table to check each rectangle in constant time.
function sportsParks(town) {
  const { width: W, height: H, tiles, players, spawns } = town;
  const blocked = W*H, stride = W + 1, sum = new Int32Array(stride * (H + 1)), parks = [];
  const starts = new Set([...players, ...spawns.A, ...spawns.B].map(([x,y]) => y*W + x));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      const tile = tiles[y][x];
      row += starts.has(y*W + x) ? blocked : tile === T.GRASS ? 0 : tile === T.TREE ? 1 : blocked;
      sum[(y+1)*stride+x+1] = sum[y*stride+x+1] + row;
    }
  }
  function place(kind, sizes) {
    for (const [w,h] of sizes) {
      let best, score = Infinity;
      for (let y = 1; y + h < H; y++) for (let x = 1; x + w < W; x++) {
        const i = y*stride+x, j = i + h*stride;
        const trees = sum[j+w] - sum[j] - sum[i+w] + sum[i];
        if (trees > w*h*0.22 || parks.some(p => x < p.x+p.w+2 && x+w+2 > p.x && y < p.y+p.h+2 && y+h+2 > p.y)) continue;
        const d = Math.hypot(x + w/2 - W/2, y + h/2 - H/2) + trees*0.8;
        if (d < score) { best = { kind, x, y, w, h }; score = d; }
      }
      if (!best) continue;
      parks.push(best);
      for (let r = best.y; r < best.y+h; r++) tiles[r].fill(T.GRASS, best.x, best.x+w);
      return;
    }
  }
  place('baseball', [[12,12], [10,10], [8,8], [7,7]]);
  place('basketball', [[12,7], [7,12], [10,6], [6,10], [8,5], [5,8], [6,5], [5,6]]);
  return parks;
}

// Bresenham line of sight. Endpoints are ordered so A sees B exactly when B sees A.
// { over: true } lets a unit on high ground look over what is lower than its line of sight. Without it a tent hides as much as a keep.
function lineOfSight(town, ax, ay, bx, by, { over = false } = {}) {
  ax = Math.floor(ax); ay = Math.floor(ay); bx = Math.floor(bx); by = Math.floor(by); // a position counts as the square it is in
  if (!(ax >= 0 && ay >= 0 && bx >= 0 && by >= 0 && ax < town.width && bx < town.width && ay < town.height && by < town.height)) return false; // nobody is off the map
  if (by < ay || (by === ay && bx < ax)) [ax, ay, bx, by] = [bx, by, ax, ay];
  if (town.battlefield || town.wilderness || town.openland) {
    const on = (t,x,y) => x>=t.x && x<t.x+t.w && y>=t.y && y<t.y+t.h;
    const decks = (town.battlefield?.towers || []).filter(t=>on(t,ax,ay) || on(t,bx,by));
    const eye = groundHeight(town,ax+.5,ay+.5)+.72, end = groundHeight(town,bx+.5,by+.5)+.72;
    const steps = 4*Math.max(Math.abs(bx-ax),Math.abs(by-ay));
    for (let i=1; i<steps; i++) {
      const f=i/steps, x=ax+.5+(bx-ax)*f, y=ay+.5+(by-ay)*f;
      const tile=town.tiles[Math.floor(y)][Math.floor(x)], ray=eye+(end-eye)*f;
      if (town.fort) { // over a wall one sees from behind its parapet, and over a gun from behind the gun
        const wall = town.fort.walls[`${Math.floor(x)},${Math.floor(y)}`], low = tile===T.COVER && !town.pads?.[`${Math.floor(x)},${Math.floor(y)}`];
        if (wall!==undefined ? ray<wall : low ? ray-groundHeight(town,x,y)<.54 : tile===T.DOOR && !atGate(town,Math.floor(x),Math.floor(y))) return false;
        if (wall!==undefined || low) continue;
      }
      if (decks.some(t=>on(t,x,y))) continue; // a sentry leans over the rail, so their own deck hides nothing
      if (groundHeight(town,x,y)>=ray) return false;
      if ((tile===T.TREE || tile===T.RAMPART || tile===T.WALL) && !(over && ray-groundHeight(town,x,y)>tallness(town,Math.floor(x),Math.floor(y),tile))) return false;
      if (tile===T.COVER) {
        if (town.pads && `${Math.floor(x)},${Math.floor(y)}` in town.pads) { if (ray-groundHeight(town,x,y)<.54) return false; continue; } // placed sandbags
        if (ray<.54) return false;
        const low=town.battlefield.sandbags.some(([u,v])=>u===Math.floor(x) && v===Math.floor(y));
        if (!low && ray>.91 && ray<1.54) return false;
      }
    }
    return true;
  }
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

// How high what stands on a square reaches in the 3D view, to the top of its roof. A tree or a rock counts as the tallest of its sort: how tall each one is, only the view knows.
const ROOFS = { barracks: 2.6, tent: 1.9, command: 3.8, motorpool: 2.4, factory: 3.1, refinery: 4.8, lab: 3.5, power: 3.7, turret: 1.8, tower: 5, keep: 7.2, gate: 2.3, wall: 1.8, warehouse: 3.4, foundry: 3.4, workshop: 2.8, armory: 3.4, food: 3.2, school: 3.4, clinic: 3, house: 3.2 };
function tallness(town, x, y, tile) {
  const own = placedAt(town, x, y), house = !own && tile === T.WALL && town.buildings.find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h);
  return own ? ROOFS[own.kind] : house ? (house.kind === 'pillbox' ? 1.6 : town.battlefield ? 4.3 : 3.1) : tile === T.TREE ? 7 : 6.4;
}

// Something is hit or cleared away at (x, y). 'blast' leaves rubble, or a crater in open ground. 'bulldoze' leaves clean ground.
// A building goes whole, and stays in town.buildings marked ruined or gone: how a building looks depends on its place in that list.
// Changes the town and returns the squares that are different now.
// ponytail: what is drawn from a fixed layout stays: a port's basin, cranes and cargo, a works' tanks, a base's vehicles, a factory hall.
function destroy(town, x, y, how = 'blast') {
  if (how !== 'blast' && how !== 'bulldoze') throw new Error(`destroy: use 'blast' or 'bulldoze', not ${how}`);
  const { tiles: g, harbor, battlefield: field } = town, blast = how === 'blast', changed = [], tile = g[y]?.[x];
  const on = r => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  const put = changer(town, changed);
  const clear = r => { for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) put(i, j, blast ? T.RUBBLE : T.GRASS); };
  const own = placedAt(town, x, y), wild = town.core && !on(town.core); // out in the country
  if (town.fort && !own && tile !== T.COVER && onWall(town, x, y)) return undermine(town, x, y, blast);
  if (town.fort && !own && (`${x},${y}` in town.fort.walls || (atGate(town, x, y) && !town.fort.gate.ruined))) return breach(town, x, y, blast);
  if (tile === undefined || town.factory || (!own && [T.WATER, T.FORD, T.CLIFF].includes(tile)) || (harbor && y >= harbor.shore && !wild) || town.wharf?.ships.some(s => x !== s.gangway?.[0] && aboard(s, x, y))) return changed; // a ship stays afloat
  if (own?.kind === 'bridge') { // no wreck: the water it went over is there again
    lay(town, own, false);
    town.placed.splice(town.placed.indexOf(own), 1);
    return squaresOf(own);
  }
  if (own) { // blown up it stays as a wreck, bulldozed nothing is left of it
    if (blast && own.ruined) return changed;
    if (blast) own.ruined = true; else town.placed.splice(town.placed.indexOf(own), 1);
    clear(own);
    if (!blast) for (let j = own.y; j < own.y + own.h; j++) for (let i = own.x; i < own.x + own.w; i++) delete town.pads[`${i},${j}`];
    return changed;
  }
  const b = town.buildings.find(b => !b.gone && on(b)), tower = field?.towers.find(t => on(t) || on(t.stairs));
  if (b) {
    b[blast ? 'ruined' : 'gone'] = true;
    delete b.hall; // its machines go with it
    clear(b);
  } else if (tower) {
    field.towers.splice(field.towers.indexOf(tower), 1);
    clear(tower); clear(tower.stairs);
  } else if (tile === T.BRIDGE) put(x, y, T.WATER);
  else if ((tile === T.COVER && !wild && (harbor || town.industrial || town.military)) || (tile === T.RAMPART && (town.industrial || y > harbor?.road)) || (field && tile === T.PATH)) return changed; // the last is a trench
  else if (!WALKABLE.has(tile)) {
    put(x, y, blast ? T.RUBBLE : lie());
    const bag = field ? field.sandbags.findIndex(([i, j]) => i === x && j === y) : -1;
    if (bag >= 0) field.sandbags.splice(bag, 1);
  }
  else if (tile === T.RUBBLE || tile === T.CRATER) { if (!blast) put(x, y, lie()); }
  else if (blast) put(x, y, T.CRATER);
  return changed;
  // Clean ground matches what is round it. Where the land has heights it is grass: paving there is the deck of a tower.
  function lie() {
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => placedAt(town, x + i, y + j) ? T.GRASS : g[y + j]?.[x + i]); // a road that was built is not one of the map's
    return !field && !town.wilderness && !town.openland && [T.ROAD, T.PLAZA, T.PATH].find(t => near.filter(n => n === t).length > 1) || T.GRASS;
  }
}

// Whether one can walk from one square to another, both [x, y]. It is false once a wall closes one of them off.
// On foot from square to square, without jumping a trench. In a factory it is the ground floor. Parked cars and units don't count.
function isConnected(town, from, to) {
  const { width: W, height: H, tiles: g } = town, free = ([x, y]) => WALKABLE.has(g[y]?.[x]), goal = to[1] * W + to[0];
  if (!free(from) || !free(to)) return false;
  const seen = new Uint8Array(W * H), next = [from[1] * W + from[0]], uneven = town.battlefield || ((town.wilderness || town.openland) && town.pads);
  seen[next[0]] = 1;
  for (const n of next) { // grows while it is read
    if (n === goal) return true;
    const x = n % W, y = (n - x) / W, here = uneven && fieldCorners(town, x, y);
    for (const [i, j, a, b, c, d] of [[x + 1, y, 3, 0, 2, 1], [x - 1, y, 0, 3, 1, 2], [x, y + 1, 1, 0, 2, 3], [x, y - 1, 0, 1, 3, 2]]) {
      if (i < 0 || i >= W || seen[j * W + i] || !free([i, j])) continue;
      if (uneven) { const there = fieldCorners(town, i, j); if (Math.max(Math.abs(here[a] - there[b]), Math.abs(here[c] - there[d])) > .4) continue; } // the bank of a trench
      seen[j * W + i] = 1; next.push(j * W + i);
    }
  }
  return false;
}

// A saved game is its options and a list of calls, such as ['build', 12, 8, 'tent', { team: 1 }].
// replay() makes the calls and returns every square that changed. record() makes one and adds it to the list, unless nothing changed.
function replay(town, log) {
  const calls = { build, update, destroy };
  return log.flatMap(([call, ...args]) => {
    if (!Object.hasOwn(calls, call)) throw new Error(`replay: ${call} is not one of ${Object.keys(calls).join(', ')}`);
    return calls[call](town, ...args);
  });
}
function record(town, log, ...call) {
  const squares = replay(town, [call]);
  if (squares.length) log.push(call);
  return squares;
}

if (typeof module !== 'undefined')
  module.exports = { isConnected, record, replay, DRAWN, baseEra, CIVIC, generate, lineOfSight, groundHeight, fieldCorners, T, WALKABLE, ERAS, TYPES, DENSITY, SETTINGS, TERRAINS, WATERS, SIZE_AREA, LANDSCAPES, LAND_AREA, HILLS, OUTSKIRTS, FORTS, fortAt, BUILDABLE, LINES, STYLES, PLAYER_COLOURS, buildSize, build, update, placedAt, canBuild, destroy };
