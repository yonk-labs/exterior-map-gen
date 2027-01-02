# The building book

How to let players put buildings on a map, one at a time: what there is to build, what each one does to the map, and working code for a build menu, construction, damage, gates and saved games.

- To try it without code, open [open land with the build menu](https://yonk.dev/exterior-map-gen/?setting=openland&bases=large&view=3d&hit=barracks) or the [building preview](https://yonk.dev/exterior-map-gen/buildings.html).
- Every option in one table: [Placing buildings](MAP-FORMAT.md#placing-buildings).
- For coding agents, and for using this in another project: [AGENTS.md](../AGENTS.md).

## Contents

1. [The idea in one minute](#the-idea-in-one-minute)
2. [What you can build](#what-you-can-build)
3. [What a building does to the map](#what-a-building-does-to-the-map)
4. [Which way it faces](#which-way-it-faces)
5. [Recipes](#recipes)
6. [Castle plan](#castle-plan)
7. [Speed](#speed)
8. [Questions](#questions)

## The idea in one minute

```js
const options = { setting: 'openland', seed: 6, bases: 'large' };
let town = generate(options);                                            // an empty map
await show3d(element, town, true, 'day', 'medium', 'simple');            // draw it once

if (canBuild(town, x, y, 'barracks')) {                                  // does it fit?
  const squares = build(town, x, y, 'barracks', { team: 1 });            // put it on the map
  await world.redraw(squares);                                           // draw only that part
}
```

Three things to remember:

1. **`x, y` is the top left square** of the building, in whole squares.
2. **The map changes at once.** Walking, sight and the next `canBuild` follow right after `build`. `world.redraw` is only the picture.
3. **Every change gives you squares back.** Hand them to `world.redraw`. An empty list means that nothing happened.

## What you can build

There are 25 kinds. **They look like the town they stand in**: the same call gives a thatched barn on a Renaissance map, a log one in an American village and a brick warehouse in Old New York. Walls, roofs, windows, doors and name signs are those of the town's own houses, in all eras and their comic versions.

![All the buildings on maps of six eras: medieval, Renaissance, feudal Japan, American village, Old New York and modern](images/book-sets.jpg)

A `style` chooses the trade: a forge, a steam engine or a blast furnace. It is a whole set of buildings that belong together, so a player, a faction or an age can have its own:

| `style` | Looks like |
|---|---|
| `medieval` | Forges, barns, windmills, weapon racks, stone towers |
| `steam` | Copper boilers, water wheels, scaffolds and patched roofs. Between medieval and Victorian |
| `victorian` | Brick chimneys, arched gates, cranes, glass roofs |
| `salvaged` | Old shops and sheds patched with planks, rusty tin and sandbags |
| `modern` | Roller doors, tanks, silos, dishes, blast furnaces |
| `future` | White plates with bands of light |
| `old` | For any time before 1900: `victorian` in a Victorian town or Old New York, `medieval` in the others |

Without a `style` a map gets `old`, `modern` or `future`, by its era. The other four are there when you ask for them: `build(town, x, y, 'foundry', { style: 'victorian' })`.

A style from the same time as the map keeps the map's walls and roofs, so a steam mill in a Renaissance village has a thatched roof. One from another time brings its own: a modern steel mill is sheet metal anywhere. Tents, defenses and castles always follow the style. `seed` picks other walls, roofs and colors from those of the era, and a flag flies only over a building with a `team`.

The size and the door of a kind are the same in every style, so a building can [change its style where it stands](#upgrades). Some have another name in each: `buildings.title(kind, style, era)` gives it, and a `foundry` is a blacksmith, an iron mill, an iron foundry or a steel mill.

### Base

![Barracks, tent, command post and motor pool on medieval, Victorian, modern and future maps](images/book-base.jpg)

| Kind | Squares | Good to know |
|---|---|---|
| `barracks` | 7 x 4 | |
| `tent` | 3 x 4 | The smallest building with a door |
| `command` | 6 x 5 | |
| `motorpool` | 8 x 8 | The largest. Its yard is open: units can walk in and around the two trucks |

### Industry

![Factory, refinery, science lab and power plant on medieval, Victorian, modern and future maps](images/book-industry.jpg)

| Kind | Squares | Good to know |
|---|---|---|
| `factory` | 8 x 6 | |
| `refinery` | 9 x 7 | Units can walk between the tanks |
| `lab` | 6 x 6 | |
| `power` | 7 x 6 | |
| `foundry` | 7 x 6 | Blacksmith, iron mill, iron foundry or steel mill |
| `workshop` | 7 x 6 | Carpenter, sawmill or machine shop, with an open shed beside it |
| `warehouse` | 8 x 6 | |

A foundry is in the picture under [Upgrades](#upgrades).

### Town

![House, school, clinic, food store, warehouse and armory on maps of the Renaissance, an American village, Old New York and the 1950s](images/book-town.jpg)

| Kind | Squares | Good to know |
|---|---|---|
| `house` | 4 x 4 | The smallest solid building with a door |
| `school` | 7 x 6 | |
| `clinic` | 6 x 5 | A green cross, because the red one is protected by law |
| `food` | 7 x 6 | Windmill and bakery, flour mill, or silos and a greenhouse |
| `armory` | 7 x 6 | |

### Defenses

![Turret, gate, wall, fence and sandbags in the old, modern and future style](images/book-defenses.jpg)

| Kind | Squares | Good to know |
|---|---|---|
| `turret` | 2 x 2 | A gun. In the `old` style a cannon behind a round wall |
| `gate` | 4 x 1 | The two squares in the middle open and close |
| `wall` | 1 x 1 | Stops units and hides what is behind it |
| `fence` | 1 x 1 | Stops units. They can see and shoot through it |
| `sandbags` | 1 x 1 | Stop units. They can see and shoot over them |

Walls, fences and sandbags join the ones beside them. They can stand on a slope.

### Castle

![Castle keep and cannon tower in the old, modern and future style](images/book-castle.jpg)

| Kind | Squares | Good to know |
|---|---|---|
| `keep` | 7 x 7 | The tallest: four towers, and cannons on the roof |
| `tower` | 3 x 3 | Cannons to the front and to both sides |

With `style: 'old'` walls, gates and turrets are of the same stone, on any map.

### Roads and bridges

![A road and a bridge in the old, modern and future style](images/book-roads.jpg)

| Kind | Squares | Good to know |
|---|---|---|
| `road` | 1 x 1 | A dirt track, asphalt, or a dark road with lit edges. Goes up slopes, and up to a door |
| `bridge` | 1 x 1 | As long as the water is wide, up to 12 squares |

```js
order('build', x, y, 'road', { to: [x + 9, y] }); // a line, like a wall. It skips squares that are taken
order('build', wx, wy, 'bridge', { turn: 0 });    // wx, wy: any square of the water. 0 north to south, 1 west to east
```

- **A bridge goes from land to land, or not at all.** `canBuild(town, wx, wy, 'bridge', turn)` says whether it can. Both banks must be free to walk on, and another bridge that was built is not a bank. Put two side by side for a wide one.
- **It is one building.** A hit takes all of it, and the water is there again. To repair it, build it again. That also mends the bridges a map came with, of any length.
- **Nobody can cross until it is finished:** with `stage` below 1 there is only the water.
- **Roads are for your rules.** Their squares are `T.ROAD`, so units can be faster there. Nothing else changes.

## What a building does to the map

| | Units walk through | Units see through |
|---|---|---|
| Buildings, turrets, towers | no | no |
| Yard of the motor pool, lanes of the refinery | yes | yes |
| Wall, closed gate | no | no |
| Open gate | yes | yes |
| Fence, sandbags | no | yes |
| Road, finished bridge | yes | yes |
| Half finished building | the same as when it is finished, but not over a bridge | the same as when it is finished |
| Wreck | yes | yes |

- **Where it fits:** on empty, level grass. If it has a door, the square in front of the door must be free. Trees and rocks have to go first: `destroy(town, x, y, 'bulldoze')`.
- **The way out:** the square in front of the door is `exit`. Send new units there. Nothing can be built on it while the building stands.
- **Doors do not open.** Units come out of a building in your game's rules. There is no inside.
- **Guns do not fire.** Range, damage and turning are up to your game.

## Which way it faces

`turn` says where the front with the door is. Width and height swap when it faces west or east, so ask `buildSize(kind, turn)`.

```
turn: 0 south    turn: 1 west    turn: 2 north    turn: 3 east

 #######          ####            ###D###          ####
 #######          ####            #######          ####
 #######          ####            #######          ####
 ###D###          D###            #######          ###D
                  ####                             ####
                  ####                             ####
                  ####                             ####
```

## Recipes

The recipes build on each other. They use `options` and `town` from above, and one `log` of everything that happened.

### Change the map in one place

```js
const log = [];
const order = (call, ...args) => record(town, log, call, ...args);
```

`record` makes the call, adds it to the list if anything changed, and returns the squares.

A saved game is then the options of the map and this list. See [Save and load](#save-and-load).

### Find the building on a square

```js
const at = (x, y) => (town.placed || []).find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h);
```

`town.placed` is not there until the first building is.

### Put it under the pointer

People point at the middle of a building, and `build` wants its corner. This also looks around a little when it does not fit right there.

```js
function nearest(kind, x, y, turn = 0, reach = 3) {
  const [w, h] = buildSize(kind, turn), spots = [];
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) spots.push([i, j]);
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const spot = spots.find(([i, j]) => canBuild(town, x + i - (w >> 1), y + j - (h >> 1), kind, turn));
  return spot && [x + spot[0] - (w >> 1), y + spot[1] - (h >> 1)];
}
```

In 3D, `world.squareAt(event)` gives the square under the pointer, or `null` beside the map. One square is one unit in the 3D scene: `x` is across, `z` is down the map and `y` is up.

A drag turns the camera, a right drag moves it and the wheel zooms. So count only a press that stays in place as a click:

```js
let press = [0, 0];
const canvas = world.renderer.domElement;
canvas.addEventListener('pointerdown', e => { press = [e.clientX, e.clientY]; }, true);
canvas.addEventListener('click', e => {
  if (Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 4) return;
  const square = world.squareAt(e);
  if (square) onSquare(...square); // your game
});
```

Add these once, after the first `show3d`. The canvas and the camera stay when `show3d` draws another map.

### Pay for it, then build it over time

Mark the site first and finish it in steps. A site blocks the same squares as the finished building, so nobody ends up inside.

```js
async function construct(kind, x, y, turn, team, seconds) {
  const squares = order('build', x, y, kind, { turn, team, stage: 0 });
  if (!squares.length) return; // it does not fit: take no money
  await world.redraw(squares);
  await finish(at(x, y), seconds);
}
async function finish(site, seconds) {
  for (const stage of [0.25, 0.5, 0.75, 1]) {
    if (stage <= site.stage) continue;
    await new Promise(done => setTimeout(done, seconds * 250));
    if (at(site.x, site.y) !== site || site.ruined) return; // it was hit or cleared meanwhile
    await world.redraw(order('update', site.x, site.y, { stage }));
  }
}
```

After loading a game, go on with the sites that were not finished:

```js
for (const b of town.placed || []) if (b.stage < 1 && !b.ruined) finish(b, 10);
```

Four or five steps are enough. Each step is one redraw, so do not change `stage` in every frame.

### Check that nobody stands there

The map does not know your units.

```js
const clear = (kind, x, y, turn, units) => {
  const [w, h] = buildSize(kind, turn);
  return !units.some(u => u.x >= x && u.y >= y && u.x < x + w && u.y < y + h);
};
```

### Send a unit out of the door

```js
const b = at(x, y), [ux, uy] = b.exit || [b.x, b.y + b.h];
units.push({ x: ux + 0.5, y: uy + 0.5, team: b.team });
```

Turrets, towers and gates have no door and no `exit`.

### Damage, wrecks and rebuilding

Hit points belong to your game. Keep them beside the building:

```js
const health = new Map();
async function hit(x, y, damage) {
  const b = at(x, y);
  if (!b || b.ruined) return;
  health.set(b, (health.get(b) ?? 100) - damage);
  if (health.get(b) <= 0) await world.redraw(order('destroy', x, y, 'blast'), true); // true: it falls apart
}
```

- `'blast'` leaves a wreck that units can walk over. The building stays in `town.placed` with `ruined: true`.
- `'bulldoze'` takes the building or its wreck away, also from `town.placed`, and brings the old ground back. Do that before building there again.

### Upgrades

![One foundry on a medieval map in four styles: blacksmith, iron mill, iron foundry, steel mill](images/book-upgrade.jpg)

A building can move on to the next age without being torn down:

```js
await world.redraw(order('update', x, y, { style: 'steam' }));       // the blacksmith is an iron mill now
await world.redraw(order('update', x, y, { style: 'victorian' }));   // and now an iron foundry
await world.redraw(order('update', x, y, { kind: 'workshop' }));     // or something else
```

- **A new style always works**, for every kind. Team, seed and the squares it blocks stay the same.
- **Another kind needs the same size.** These can turn into each other: `foundry`, `workshop`, `armory`, `school`, `food` and `power`; `factory` and `warehouse`; `command` and `clinic`. Its door may be in another place. If something stands in front of that, or the sizes differ, the list is empty and nothing changes.
- Both can go in one call: `{ kind: 'factory', style: 'modern' }`. To show the work, set `stage: 0` in the same call and raise it again as for a new building.
- Which step comes next, and what it costs, is up to your game. The page uses medieval, steam, Victorian, modern, future: set **Click** to **Upgrades a building**.

### Capture

```js
await world.redraw(order('update', x, y, { team: 2 }));
```

There are 16 team colors, 0 to 15. `null` is no team.

### Walls and gates

Build the gate first, then a line of wall up to it from each side. `to` is where a line ends. Squares that are taken are skipped.

```js
order('build', x, y, 'gate', { team });                        // 4 squares wide
order('build', x - 8, y, 'wall', { team, to: [x - 1, y] });    // west of it
order('build', x + 4, y, 'wall', { team, to: [x + 11, y] });   // east of it
order('update', x + 1, y, { open: true });
```

A line may also run diagonally. It goes in steps, so nobody can slip through at a corner. A wall can lock units in: check that they can still reach what they need.

**What a line costs:** from `x, y` to `a, b` it has at most `Math.abs(a - x) + Math.abs(b - y) + 1` pieces. Check the money against that, then charge for the squares that `build` returned.

### Standard or different every time

`seed: 0` is the standard model, and players know it at once. Any other number is a variation in color and detail, always the same for that number. Size and door never change.

### Let the computer build a base

Look near its start, and keep a free square all round so that units can pass:

```js
function plan(kind, [sx, sy], reach = 14) {
  let best, far = Infinity;
  for (let turn = 0; turn < 4; turn++) {
    const [w, h] = buildSize(kind, turn);
    for (let y = sy - reach; y <= sy + reach; y++) for (let x = sx - reach; x <= sx + reach; x++) {
      const d = Math.hypot(x + w / 2 - sx, y + h / 2 - sy);
      if (d < far && d > 3 && canBuild(town, x, y, kind, turn) && canBuild(town, x - 1, y - 1, w + 2, h + 2)) { far = d; best = { x, y, turn }; }
    }
  }
  return best;
}
```

`town.players` has the starts. With `bases: 'large'` about seven of the twelve kinds that are not lines fit near a start this way, one of each, and about five without it.

### Save and load

```js
const save = () => JSON.stringify({ options, log });

async function load(saved) {
  const game = JSON.parse(saved);
  Object.assign(options, game.options);
  town = generate(game.options);
  await show3d(element, town, true, 'day', 'medium', 'simple'); // first the map as it was
  log.splice(0, log.length, ...game.log);
  await world.redraw(replay(town, log));                        // then everything that happened, at once
}
```

Keep that order: draw first, then repeat the calls. The view remembers how the fields looked before they were hit.

### A flat, empty map

For a test, a level editor, or a game that wants its own ground:

```js
let town = generate({ setting: 'openland', seed: 1, size: 'standard' });
town.tiles = town.tiles.map(row => row.map(() => T.GRASS));
town.openland.heights = town.openland.heights.map(row => row.map(() => 0));
```

Do this before `show3d`.

### Show it on the flat map

`buildings.map(ctx, town, size)` draws what stands on `town` on a canvas, `size` pixels to a square.

## Castle plan

![A stone castle from the code below: a keep, four cannon towers, walls and a gate](images/castle-plan.jpg)

This castle is 25 x 22 squares. It needs that much level grass, so use it on a flat map like the one above.

```js
const stone = { style: 'old', team: 2 }, X = 24, Y = 6; // its top left corner
build(town, X + 9, Y + 6, 'keep', stone);
for (const [i, j] of [[0, 0], [22, 0], [0, 19], [22, 19]]) build(town, X + i, Y + j, 'tower', stone);
build(town, X + 11, Y + 20, 'gate', stone);
for (const [a, b, c, d] of [[3, 20, 10, 20], [15, 20, 21, 20], [3, 1, 21, 1], [1, 3, 1, 18], [23, 3, 23, 18]])
  build(town, X + a, Y + b, 'wall', { ...stone, to: [X + c, Y + d] });
```

## Speed

- One building takes 5 to 15 ms to place and draw at Medium, also on the largest map. A keep takes 12 to 70 ms.
- The first few can take up to 0.2 seconds, while their textures load. To hide that, build one far away before the game starts and bulldoze it.
- Collect squares from several calls and redraw once: `await world.redraw([...first, ...second])`.
- `redraw` waits its turn, so calling it twice in a row is safe.

## Questions

**It says that nothing fits.** `canBuild` wants grass, level ground and a way to the door. On open land use `bases: 'large'`. Rubble and craters have to be bulldozed first.

**It is on the map but not in the picture.** The squares did not reach `world.redraw`, or the view was given a copy of `town`. See [AGENTS.md](../AGENTS.md#when-something-is-wrong).

**Can a wall lock units in?** Yes, `build` only checks the way to a door. Ask `isConnected(town, a, b)` whether one can still walk from one square to another, for example from each start to the next, and take the wall away again if not.

**Can I add my own building?** Yes: a plan of a few lines and one drawing function. See the [developer guide](DEVELOPERS.md#buildings-a-game-places).

**Can I use it on a town?** Yes, on the grass of every kind of map except the indoor factory. A town has little room, so tents, turrets, walls and sandbags work best.

**Will it change my saved maps?** No. A map stays the same until your game builds on it.
