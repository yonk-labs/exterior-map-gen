# What changed

Newest first. **Same seed** says whether a map you already use looks different after the update. Games that save only the seed should check that column.

## 2 January 2027

### Gun forts

The two fort settings have a fifth kind, `fort: 'gunfort'`. On the page, set **Fort** to it, or leave it on By era with any era from the Country village on.

- Brick or stone with two rows of gun rooms until 1900, a concrete stronghold with watchtowers and shielded guns from the 1950s on, and white plates with a gate of energy in the Future era. Three ground plans.
- One walks all the way round on the wall and over the gate. Gate, bridge and breaches work as in a castle, and so does **Open country**.
- New in the data: `posts` in `town.fort`, and `poly`, `yard` and `thick` in its ring.

**Same seed:** every map without the option is the same. `fort: 'auto'`, which the page writes in its links, had a star fort in `country`, `newyork`, `victorian`, `fifties`, `mainstreet`, `nineties`, `modern`, `future`, `comic`, `toon`, `cel`, `comiccountry`, `comicnewyork` and `comicfuture`, and now has a gun fort. Write `fort: 'star'` to keep the old map.

### Open land round a fort or castle

`outskirts`, **Open country** on the page, now works for `setting: 'fortress'` too, for all four kinds of fort. The same seed keeps the same fort, square for square, and gets 16, 30 or 48 squares of land on every side: hills, woods, rocks, a road to the gate, and level places for the camps of the attackers, who start out there.

**Same seed:** yes, without the option. A `fortress` map that was made with `outskirts` set ignored it until now, and gets its land.

### Japanese castles

The two fort settings have a fourth kind, `fort: 'shiro'`, a Japanese castle. On the page, set **Fort** to it, or leave it on By era with Feudal Japan.

- Leaning walls of fitted stone with a low white wall under tiles on top, square turrets with curved roofs and cannons at their windows, and a great tower of three or four tiers. Large castles have a second ring of walls.
- One walks all the way round, through the turrets and the long room over the gate. Gate, drawbridge and breaches work as in a stone castle.
- Battered stone castles no longer show a gap at the broken end of a wall.

**Same seed:** every map without the option is the same. `fort: 'auto'`, which the page writes in its links, had a star fort in `japan` and `comicjapan` and now has a Japanese castle. Write `fort: 'star'` to keep the old map.

### Castles and frontier forts

The two fort settings, `fortress` and `siege`, can now have a stone castle, `fort: 'castle'`, or a fort of logs, `fort: 'stockade'`. On the page, set **Fort**, or leave it on By era: a castle for Medieval and Castle, logs for the American village, American West and Colonial port, and a star fort for the others.

- Curtain walls with a walk on top, round towers with ballistas, or with cannons in the eras after gunpowder, and a gatehouse with a portcullis between two towers. Large castles have a second, higher ring of walls inside the first.
- A great tower, a hall, a chapel, stables, a smithy and more round a cobbled yard with a well.
- Shutting the gate lifts the drawbridge. On the page that is the new box **Gate open**, which works for star forts too.
- Frontier forts have a palisade of pointed logs with a plank walk, square blockhouses with cannons and a blockhouse over the gate. Inside are log cabins round a parade ground with a flag.
- Stairs lead up to the walls, and one can walk all the way round on top: through the towers, and over the gate. A blast brings down a piece of wall, or a whole tower with what stands on it.
- New in the data: the option `fort` (`star`, `castle`, `stockade` or `auto`), and `rings`, `bridge`, `keep`, `well` and `flag` in `town.fort`.
- Star forts: the bank of a moat no longer has gaps at the edge of the water.

Same seed: no change to any map. Without the option a fort is a star fort, in every era.

## 1 January 2027

### Sets of buildings, and upgrades

`build()` has eight new kinds and four new styles, and what it builds now looks like the town around it. [See them all](BUILDING-BOOK.md#what-you-can-build).

- **Fitting in:** placed buildings have the walls, roofs, windows, doors and name signs of the houses of the map's era, in all eras: thatch in the Renaissance, logs in an American village, tenements in Old New York.
- **New kinds:** `warehouse`, `foundry`, `workshop`, `armory`, `house`, `school`, `clinic` and `food`.
- **New styles:** `medieval`, `steam`, `victorian` and `salvaged`, next to `old`, `modern` and `future`. All 25 kinds come in all seven.
- **Upgrades:** `update(town, x, y, { style })` moves a building on to another set where it stands, such as a blacksmith to an iron mill, an iron foundry and a steel mill. `{ kind }` turns it into another building of the same size. On the page, set **Click** to **Upgrades a building**.
- `buildings.title(kind, style, era)` gives the name of a kind in a style.
- **With a bundler:** `buildings.js` now also uses `house` and `SWAPS` from `view3d.js`, `TEMPLATES` and `HOUSES` from `templates.js`, and `baseEra` from `town.js`.

**Same seed:** the same maps, and the same data for what was built. But barracks, command posts, motor pools, factories, refineries, labs and power plants that stand in a saved game look different in 3D: they now follow the era. Sizes, doors and blocked squares stay. Tents, turrets, towers, keeps, gates, walls, fences, sandbags, roads and bridges look the same.

### Open country round a town

A new option, `outskirts`: `narrow`, `medium` or `wide` puts 16, 30 or 48 squares of open country on every side of a village, town, city, harbor, industrial complex, military camp or base, for a squad or an army that marches on it.

- The town is the same one, square for square. Only the trees along its old edge are thinned out. On a coast the sea stays at the south edge.
- Its roads and rivers run on to the new edge, with a footbridge halfway along each river. A town with a street grid gets a ring road instead, which bridges the water. Out there are fields, copses, and rocks and hay to hide behind, and at least 85% of it is open to walk.
- The attackers start on the road in the west and the defenders in the middle of the town, out of their sight. A camp or a base is attacked from the south, where its gate is.
- **Terrain** counts out there too: a desert has rocks and cactus and no fields, and a jungle has many more trees. The trees round the walls of a camp or a base are thinned out, so the last stretch to the gate is open.

**Same seed:** yes. The option is off by default.

### Star forts

Two new settings. In `fortress` a star fort fills the map. In `siege` it takes at most a third of it, at one end, and the rest is open country for the armies that attack it.

- Pointed bastions in brick, stone, adobe or concrete, by era. The guns stand behind a thick parapet and fire through ports, on the bastions and on the long walls between them. More gun ports or firing slits look out of the wall below.
- A paved yard full of buildings round a parade ground: governor's house, barracks, magazine, chapel, stores and workshops. Stone steps lead up to the walls.
- A dry ditch faced with masonry, or a moat (`water: 'moat'`), and a gatehouse with a bridge.
- Soldiers climb those steps and shoot from the walls. The gate opens and shuts with `update`, and any piece of wall can be blown open with `destroy`, which leaves a slope of rubble that one can climb.
- All eras: stone, brick, adobe, concrete, or white plates with a band of light.
- New in the data: `town.fort`, and the function `fortAt`.

Same seed: no change to any map.

### Old New York

A new era, `newyork`: New York around 1900. Tenements of four to six floors stand wall to wall behind a pavement: soot-red and buff brick, brownstone and grey stone, with heavy iron cornices, fire escapes, painted shopfronts under striped awnings, chimneys, stair heads and water tanks. Houses are 4 to 6 squares wide and 7 to 9 deep where there is room. Streets are cobbled, with gas lamps.

- Town and Rural maps keep their straight streets, with rows of houses along them. Downtown, Big city and Alley have deeper lots than in other eras.
- Its walled towns have a green hoarding with posters, between brick piers.

Same seed: no change to any map.

### Comic versions of the newer eras

`comicrenaissance`, `comiccountry`, `comicamerican`, `comiccolonial` and `comicnewyork` draw the five newer eras in ink, in 3D and on the flat map. Each gives exactly the map of the era it draws.

Same seed: no change to any map.

### A 300% map size

`size: 'massive'` has three times the area of a standard map: 125 x 90 squares, and a street or alley 194 squares long. It works in every setting.

Same seed: no change to any map.

### Colonial port

A new era, `colonial`: New York between 1700 and 1800. Narrow houses stand side by side along the lane, most with a gable to it: timber frames and clapboard with upper floors that stand out over the street, brick with dormers and sash windows, canvas awnings, board walks, and a white church with a tall spire. Houses are 4 to 6 by 5 to 7 squares, with two or three floors.

- With `water: 'coast'`, Rural and Town maps have a wharf with a ship beside it. It is in the new field [`wharf`](MAP-FORMAT.md), in this era only.
- In the Harbor setting this era has its own row of houses on the quay, and ships of sail: the new kinds `brig`, with two masts, and `sloop`, with one.
- These ships can be boarded. Each has a `gangway` to its pier, deck squares to walk on and a raised quarterdeck. `groundHeight` gives the height of the deck. Ships of the other eras are still scenery, so their harbors are unchanged.
- Its walled towns have a wall of sawn planks with brick gatehouses.

Same seed: no change to any map.

### A town wall for each era

The **Walled** layout had the same medieval stone wall in every era. Now each era has its own: fieldstone under tiles (Renaissance), a garden wall with stone balls (Country), a log stockade with blockhouses (American village), adobe (West), white plaster with turrets (Japan), brick with iron spikes (Victorian), pastel garden blocks (1950s), brick with barbed wire (1970s comic), concrete panels (1990s), white render and slats (Modern) and hull plates with a band of light (Future). Medieval and Castle keep the stone wall. The drawn eras follow the era they are based on. The flat map shows the wall in its own colour.

Same seed: no change to any map. In 3D, walled towns and harbors of the other eras look different.

### American village

A new era, `american`: a settlement in the woods between 1800 and 1900, on the same kind of winding lane. Log cabins and weathered clapboard, split shingles and patched tin, false fronts with the name on them, deep porches, and a wooden church with a belfry. Houses are 5 to 8 by 4 to 5 squares, with one or two floors.

Same seed: no change to any map.

### Country village

A new era, `country`: a European village between 1800 and 1900, on the same kind of winding lane. Plastered stone, slate and orange tile, dormers, and a church with a tower. Houses are 5 to 6 by 4 to 5 squares, with one or two floors.

Same seed: no change to any map.

### Renaissance village

A new era, `renaissance`: small villages around 1600 with thatched cottages and a winding dirt lane. See the [guide](GUIDE.md#things-you-will-see).

- Cottages are 4 to 5 squares each way and one floor high, smaller than in any other era.
- The map has two new fields, `well` and `churchyard`, in this era only.
- **Pages with their own list of scripts need `period.js`**, before `view3d.js`. Without it this era does not draw. The others do.

Same seed: no change to any map.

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
