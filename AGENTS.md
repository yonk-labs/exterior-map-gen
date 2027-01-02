# For coding agents

Seeded maps (towns, battlefields, natural land) that a game can build on and blow up. Rules and data are in `public/town.js`, which also runs in Node. The 3D view is a set of plain scripts on three.js. No build step and no dependencies.

Read this file first. It says how to use the maps in a game, and what to keep intact when you change this repository.

| You need | Read |
|---|---|
| Buildings one at a time: pictures, recipes, a base for the computer player | [docs/BUILDING-BOOK.md](docs/BUILDING-BOOK.md) |
| Every field and option of the data | [docs/MAP-FORMAT.md](docs/MAP-FORMAT.md) |
| How the 3D view works, tests, adding eras or buildings | [docs/DEVELOPERS.md](docs/DEVELOPERS.md) |
| All settings and links of the page | [docs/GUIDE.md](docs/GUIDE.md) |
| What changed, and whether saved seeds are affected | [docs/CHANGELOG.md](docs/CHANGELOG.md) |

## The contract

```ts
type Square = [x: number, y: number]                 // column, row. Whole numbers, 0,0 is the top left
type Kind = 'barracks' | 'tent' | 'command' | 'motorpool' | 'factory' | 'refinery' | 'lab' | 'power'
          | 'warehouse' | 'foundry' | 'workshop' | 'armory' | 'house' | 'school' | 'clinic' | 'food'
          | 'turret' | 'tower' | 'keep' | 'gate' | 'wall' | 'fence' | 'sandbags' | 'road' | 'bridge'

generate(options): Town                              // same options, same map
canBuild(town, x, y, kind: Kind, turn?): boolean     // for one of the kinds, with the way to its door
canBuild(town, x, y, w?, h?): boolean                // for a building of your own
buildSize(kind, turn?): [w, h]
build(town, x, y, kind, { turn?, team?, seed?, style?, stage?, to? }): Square[]
update(town, x, y, { stage?, team?, open?, style?, kind? }): Square[]
destroy(town, x, y, 'blast' | 'bulldoze'): Square[]
placedAt(town, x, y): Placed | undefined
lineOfSight(town, ax, ay, bx, by, { over? }): boolean    // over: true looks over low buildings from high ground
isConnected(town, a: Square, b: Square): boolean     // can one walk from a to b
record(town, log, 'build' | 'update' | 'destroy', ...args): Square[]   // makes the call, and adds it to log if anything changed
replay(town, log): Square[]                          // makes all the calls of a log again

// 3D, in a browser
show3d(element, town, roofs, light, quality, plants): Promise<void>   // the whole map. Sets the global `world`
                                                     // three more arguments, all optional: docs/DEVELOPERS.md
world.redraw(squares: Square[], falling?: boolean): Promise<void>     // only what changed
world.squareAt(event): Square | null                 // under the pointer
```

- `x, y` is the **top left** square of a building. `turn` is where its front faces: 0 south, 1 west, 2 north, 3 east. Width and height swap for 1 and 3.
- `build`, `update` and `destroy` change `town` in place and return the squares that changed. **An empty list means that nothing happened**: it did not fit, or there was nothing there. They throw only for an unknown kind, style or way to destroy. `generate` throws for an unknown `setting`, `era`, `density`, `outskirts`, `fort` or `civic`.
- `team` is 0 to 15 or `null`. `seed` 0 is the standard model. `stage` runs from 0 to 1. `style` is a set of buildings: `medieval`, `steam`, `victorian`, `salvaged`, `old`, `modern` or `future`. Left out, it is one of the last three, by era. In 3D the walls and roofs follow the `era` of the map as well, like the houses of its towns. `to: [x, y]` draws a line of `wall`, `fence`, `sandbags` or `road`.
- **Upgrades:** `update` with a `style` turns a blacksmith (`foundry`, `medieval`) into an iron mill (`steam`), an iron foundry (`victorian`) or a steel mill (`modern`), where it stands. With a `kind` it becomes another building of the same size, or returns `[]`. `buildings.title(kind, style, era)` is its name.
- A `bridge` starts from any square of the water and spans it by itself, from land to land, up to 12 squares: `turn` 0 north to south, 1 west to east. A hit takes all of it. Building it again repairs it.
- In a fort (`setting: 'siege'` or `'fortress'`), `fort: 'castle'` gives a castle, `fort: 'stockade'` a frontier fort of logs, `fort: 'shiro'` a Japanese castle and `fort: 'gunfort'` a fort of brick, concrete or plates instead of a star fort, `update` opens and shuts the gate, with the drawbridge, and `destroy` breaches the walls. A breach also returns squares whose ground dropped and whose tile is the same: see [Forts](docs/MAP-FORMAT.md#forts).
- What was built is in `town.placed`, which is missing until the first `build`. `exit` is the square in front of a door.
- `WALKABLE.has(town.tiles[y][x])` says whether a unit can stand there. It is right as soon as `build` returns.

## Rules only, in Node or on a server

This runs as it is, from the root of the repository. `node test.js` runs it too.

```js
// runnable
const { generate, canBuild, buildSize, placedAt, isConnected, record, replay, WALKABLE } = require('./public/town.js');

const options = { setting: 'openland', seed: 6, size: 'standard', bases: 'large' };
const town = generate(options), log = [];
const order = (call, ...args) => record(town, log, call, ...args); // returns squares, for world.redraw

// The spot nearest to a start where it fits, with a free square all round.
const spotFor = (kind, [sx, sy], turn = 0) => {
  const [w, h] = buildSize(kind, turn), found = [];
  for (let y = sy - 14; y <= sy + 14; y++) for (let x = sx - 14; x <= sx + 14; x++)
    if (canBuild(town, x, y, kind, turn) && canBuild(town, x - 1, y - 1, w + 2, h + 2)) found.push([x, y]);
  return found.sort((a, b) => Math.hypot(a[0] + w / 2 - sx, a[1] + h / 2 - sy) - Math.hypot(b[0] + w / 2 - sx, b[1] + h / 2 - sy))[0];
};

const [x, y] = spotFor('barracks', town.players[0]);
order('build', x, y, 'barracks', { team: 0, stage: 0 }); // the site is marked, and blocks already
order('update', x, y, { stage: 1 });                     // finished
const [ux, uy] = placedAt(town, x, y).exit;              // new units come out here
if (!WALKABLE.has(town.tiles[uy][ux]) || !isConnected(town, [ux, uy], town.players[1])) throw new Error('the way out is blocked');
order('destroy', x, y, 'blast');                         // a wreck: units can walk over it
order('destroy', x, y, 'bulldoze');                      // and the ground is as it was

// A saved game is the options and the list.
const saved = JSON.stringify({ options, log });
const again = JSON.parse(saved), copy = generate(again.options);
replay(copy, again.log);
if (JSON.stringify(copy) !== JSON.stringify(town)) throw new Error('the saved game differs');
```

## The smallest page with a 3D view

Serve `public/` over HTTP. Opening the file from disk does not work. All the scripts are needed, in this order:

```html
<!DOCTYPE html>
<meta charset="utf-8">
<div id="game" style="position: relative; height: 90vh"></div>
<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js","three/addons/":"./vendor/three/addons/"}}</script>
<script src="town.js"></script>
<script src="templates.js"></script>
<script src="scenery.js"></script>
<script src="civic.js"></script>
<script src="shopart.js"></script>
<script src="elm.js"></script>
<script src="terrain.js"></script>
<script src="industrial.js"></script>
<script src="factory.js"></script>
<script src="harbor.js"></script>
<script src="military.js"></script>
<script src="battlefield.js"></script>
<script src="wilderness.js"></script>
<script src="openland.js"></script>
<script src="fort.js"></script>
<script src="buildings.js"></script>
<script src="sports.js"></script>
<script src="outdoor.js"></script>
<script src="mainstreet.js"></script>
<script src="grid.js"></script>
<script src="noir.js"></script>
<script src="ink.js"></script>
<script src="alley.js"></script>
<script src="wonky.js"></script>
<script src="storm.js"></script>
<script src="period.js"></script>
<script src="view3d.js"></script>
<script>
(async () => {
  const town = generate({ setting: 'openland', seed: 6, bases: 'large' });
  await show3d(document.getElementById('game'), town, true, 'day', 'medium', 'simple');
  const [x, y] = town.players[0];
  await world.redraw(build(town, x - 3, y - 3, 'keep', { style: 'old', team: 1 }));
  world.renderer.domElement.addEventListener('dblclick', () => world.redraw(destroy(town, x, y, 'blast'), true));
})();
</script>
```

On a page every function of the contract is a global, and so are `T`, `WALKABLE`, `BUILDABLE` and `groundHeight`. **Call `show3d` again to show another map**, for example after loading a game. The canvas and the camera stay, so add your event listeners only once.

A drag turns the camera (`world.controls`). Do not count it as a click: the building book has the code. `world.squareAt(event)` finds the square under the pointer.

Your own models go into `world.scene`, not into `world.group`, which is replaced. Then call `world.draw()`. One square is one unit: `x` is across, `z` is down the map, and `groundHeight(town, x, z)` is the height of the ground.

## In a project with a bundler or its own copy

The files share one scope, like scripts on a page. Join them in the order above, or give each file the names it uses.

- **Copy `public/buildings.js` too.** `view3d.js` uses its `buildings`. A map with nothing built on it draws without it, so the first `build` is what fails.
- `buildings.js` uses these names from `town.js`: `T WALKABLE DRAWN PLAYER_COLOURS BUILDABLE LINES placedAt groundHeight`. All of them are exported. It builds with the town's own houses, so it also uses `baseEra` from there, `TEMPLATES` and `HOUSES` from `templates.js`, and `house` and `SWAPS` from `view3d.js`.
- **Hand the view the same `town` object that you build on.** `placed`, `pads` and `before` are added to it later. If you must pass a copy, forward those three with getters.
- If your map has a finer grid than the generator, copy the returned squares to it after every call.
- Textures and models are found next to the page, in `textures/` and `models/`.

## Always

- Change the map only through `build`, `update` and `destroy`.
- Pass every returned square to `world.redraw`. Several lists can go into one call.
- Check that no unit stands on the squares first. The map does not know your units.
- Save the options and the list of calls, not the tiles.
- After loading: `show3d` first, then repeat the calls, then one `redraw`.

## Never

- Never take entries out of `town.buildings` or `town.placed` yourself. How the houses of a map look depends on their place in the list. `destroy` marks a house as `ruined` or `gone` and leaves it there. A placed building becomes `ruined`, and leaves `town.placed` when it is bulldozed. A bridge leaves no wreck, so any hit takes it off the list.
- Never call `show3d` to show a change. It draws the whole map again.
- Never redraw in every frame. Change `stage` in four or five steps.
- Never write to `town.pads`, `town.before` or `town.tiles` of a map that people play on.

## When something is wrong

| What you see | Why |
|---|---|
| `canBuild` is always false | Not GRASS, not level, or no way to the door. Wrecks, rubble and craters have to be bulldozed first. On open land use `bases: 'large'` |
| It blocks units but is not drawn | The squares did not reach `world.redraw`, or the view has a copy of `town` |
| It is drawn in the wrong place | `x, y` is a corner, not the middle: use `x - (w >> 1)` |
| `town.placed` is undefined | Nothing was built yet |
| `buildings is not defined` | `buildings.js` is missing |
| Nothing happens on the second blast | It is a wreck already. Use `'bulldoze'` |
| One click acts twice | Your listeners were added again after a second `show3d`. The canvas is still the same one |
| Units are locked in | A wall closed them off. `build` checks the way to a door, not the way across the map. Ask `isConnected` |
| Fields look different after loading | The calls were repeated before `show3d` |
| `world.redraw` is null | `show3d` was called with its ninth argument, `blocks`, set to `false`. Leave it out |

## Before you say it works

1. Build one of each kind that the game uses, in all four directions, and look at a picture of it.
2. Walk a unit into a wall, out of a door through `exit`, over a wreck and through an open gate.
3. Save, load, and compare `JSON.stringify(town)`.
4. Place on a slope, at the edge of the map and on another building. All must return `[]` and take no money.
5. Move the camera, then build. The camera must stay where it is.

## If you change this repository

- **A saved seed must give the same map forever.** Games save only the seed. Anything that changes a map goes behind a new option that is off by default, and a new random draw goes at the end or in a stream of its own. `node test.js` has a fingerprint of the default maps.
- `node tools/test_fast.js` runs all of `node test.js` in 3 to 7 minutes. Run it in the background. With some words from the comment above a check, such as `"Placing buildings"`, it runs only that one. It cannot judge looks: take pictures as well.
- After a change to the drawing, run `tools/check_redraw.py` against a local server. It compares fast redraws with full ones. If the interiors project is beside this one, run `tools/check_rooms.py` too.
- New building: its plan goes into `BUILDABLE` in `public/town.js`, its drawing into `KINDS` in `public/buildings.js`. See the [developer guide](docs/DEVELOPERS.md#buildings-a-game-places). Look at it in `public/buildings.html`.
- Other projects copy these files and edit them by exact text. Do not reformat lines that you do not change.
- `public/` is the live site. A push to `main` publishes it.
