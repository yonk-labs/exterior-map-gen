# What changed

Newest first. **Same seed** says whether a map you already use looks different after the update. Games that save only the seed should check that column.

## 31 December 2026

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
