# What changed

Newest first. **Same seed** says whether a map you already use looks different after the update. Games that save only the seed should check that column.

## 31 December 2026

### Roads and bridges

A game, or the **Click** menu of the page, can now build a `road` and a `bridge`. They are kinds of `build()` like the others, in three styles. See the [building book](BUILDING-BOOK.md#roads-and-bridges).

- A bridge spans the water by itself, from land to land, up to 12 squares. It mends the map's own bridges too, of any length.
- When a bridge is blown up, the water that was there comes back, shallow or deep.
- A crater beside a road that was built is grass again when it is cleared.

Same seed: no change to any map.

### Helpers for games

| New | What it does |
|---|---|
| `world.squareAt(event)` | The square under the pointer in 3D. The code in the building book could hit a blade of grass instead |
| `isConnected(town, a, b)` | Whether one can walk from one square to another, so a game can refuse a wall that locks units in |
| `record()` and `replay()` | Keep the list of calls that a saved game needs, and make them again |
| `lineOfSight(..., { over: true })` | From high ground one sees over a tent, a wall or a pillbox. Off unless a game asks for it |
| Tactical map | Moving the pointer over a Vast map takes about 6 ms instead of 58 |
| `node tools/test_fast.js` | All tests in 3 to 7 minutes, or only the ones you name |

Same seed: no change to any map.

### Fixes after a review

| Fixed | Before | Now |
|---|---|---|
| A vehicle model that fails to download | Every later map with that vehicle failed too, until the page was loaded again | Asked for again with the next map |
| `lineOfSight` with a position such as 10.5 | Could run forever or throw | Counts as the square it is in. Off the map it is `false` |
| `groundHeight` at the far edges | `NaN` or an error | The height of the edge |
| Gate that is still being built | `update(..., { open: true })` opened it, and units could walk through | Opens once `stage` is 1 |
| `stage` outside 0 to 1, `update` without options | Kept as it was, and an error | Kept between 0 and 1, and nothing happens |
| Destroyed sandbags on a battlefield | Still drawn on the 2D map, and still in `battlefield.sandbags` | Gone from both |
| Blowing up a large building that a game placed | Two to four small blasts | One, from its middle |
| Start number in 3D | Stayed in the air over a building on that start | Goes with its post, and comes back when the building is cleared away |
| Unknown `setting`, `era`, `density` or `civic` in `generate` | "Cannot read properties of undefined" | An error that names the option and lists what it can be |

Same seed: no change to any map.

### Buildings a game can place

| New | What it does |
|---|---|
| `build()` | Puts one building on the map: barracks, tent, command post, motor pool, factory, refinery, science lab, power plant, turret, cannon tower, castle keep, gate, wall, fence or sandbags. See the [format](MAP-FORMAT.md#placing-buildings) |
| Four directions, 16 team colors, three styles | Options of `build()`. A seed gives a variation of the standard model |
| `update()` | Building stages, a change of owner, and gates that open |
| `canBuild()` with a name | `canBuild(town, x, y, 'barracks', turn)` also checks the way to the door |
| `bases: 'large'` | More level room around each start on open land. **Start areas** on the page |
| **Click** builds as well | Place buildings on the page. See the [guide](GUIDE.md#building-your-own-base) |
| Building preview | [`buildings.html`](http://yonk.dev/exterior-map-gen/buildings.html) shows one at a time |
| [Building book](BUILDING-BOOK.md) | A picture of every building, and code to copy for a build menu, construction, damage, gates and saved games |
| [`AGENTS.md`](../AGENTS.md) | The same for coding agents, with the full contract and what goes wrong |

Same seed: no change to any map.

| Fixed | Before | Now |
|---|---|---|
| Message above the map | A longer one could push the map down, so the next click hit another square | It has a line of its own, on windows wide enough for it |
| Player start markers in 3D | Stayed at their old height when the ground beside them changed, until the whole map was drawn again | Redrawn with their block, and gone where a building stands |

### Open land, and things you can destroy

| New | What it does |
|---|---|
| **Open land** setting | A natural map with nothing built on it, for strategy, survival and city-building games. See the [guide](GUIDE.md#open-land) |
| Hills | Plateaus, Rolling or Hilly |
| Alien terrain | Giant mushrooms, crystals, glowing water and a ringed planet |
| Giant and Vast sizes | 144 x 104 and 204 x 147 tiles, on open land |
| `destroy()` | Blows up or bulldozes what stands on a tile, on any map. See the [format](MAP-FORMAT.md#destroying-things) |
| `canBuild()` | Says whether a building fits on a spot |
| Blocks | Redraws only the part of a map that was hit, first on open land and now on every map. See the [developer guide](DEVELOPERS.md#blocks-redrawing-only-what-was-hit) |
| Falling buildings | What you destroy comes apart in pieces, trees tip over and cars are thrown. In code: `world.redraw(squares, true)` |
| Pillbox wrecks | A pillbox that was blown up leaves broken walls and roof slabs over a crater, where it left flat rubble |
| **Click** on the page | Blows up or bulldozes what you click. See the [guide](GUIDE.md#blowing-things-up) |

Same seed: no change to any other map.

| Fixed | Before | Now |
|---|---|---|
| Battlefield, a blast on the bottom row | The 3D view failed to load | The crater stays on the map |
| Parked cars after a blast | A car could turn when the road or the car beside it was hit | It stays as it was. `town.before` keeps what stood on each changed tile |
| Alien ground in the comic eras | Drawn as a blue river, on ground that could turn peach | Keeps its own colours, in ink |
| Land and water past the map's edge in the comic eras | Another colour than the drawn map | Drawn the same way. Seen in Walk |
| Fields and alleys after a blast | Destroying one tile could change the crop or clutter around it | Everything that was not hit stays as it was |

### Police cars, fire engines and shadows

| Fixed | Before | Now | Same seed |
|---|---|---|---|
| Station vehicles missing | Most downtown, city and street stations had none | They also wait at a paved kerb. Alleys have no kerb, so none there | On the page, some downtown, city and street maps in car eras move by a tile or two. In code only with `stations: 'kerb'` |
| Road blocked by two of them | A police car and a fire engine could park corner to corner and close the road | The second one takes the next nearest spot | Only maps that had the fault |
| Shadows | Stripes on the ground, dark patches on sunlit roofs | Both gone | No change |
| Light after a lightning flash | Went back to the default | Goes back to what it was | No change |
| Crooked houses | Twice the triangles they needed | About half | No change |
| Pages that share the 3D view | Lost the textures of walls and floors | Get every texture again | No change |

## 30 December 2026

| Fixed or new | What it does now | Same seed |
|---|---|---|
| Pillboxes and towers | One to three of each a side on a battlefield, more on larger maps, and always as many on both sides | Battlefields that gained some |
| Teams in sight of each other | Never at the start, on any street | Nearly every street and alley |
| Cars in walls | None reach into a wall on a street | Nearly every street |
| Closed-off corners in alleys | Every corner can be walked to | Nearly every alley |
| Starts beside a cart or car | Never right beside cover | Starts move on many maps |
| **Vehicles** setting | Changes only the vehicles, not the starts or the war damage | Starts move on many maps |
| Tower sight | A sentry sees the trench below from anywhere on the deck, the same on both sides | No change |
| Flooded trenches | `battlefield.wet` gives the depth of each flooded tile | No change |
| Loading | A note shows while a new 3D map loads | No change |
| Links | A misspelled value is ignored and keeps its default | No change |
| Download size | A first 3D visit loads 30 to 70% less | No change |
