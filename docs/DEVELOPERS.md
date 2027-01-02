# Developer guide

Plain HTML and JavaScript with no build step. three.js is bundled in `public/vendor/three/` (r188, MIT licence), so `public/` is self-contained.
To ship offline, copy `public/` and serve it. To upgrade three.js, replace those files with the same names; `test.js` checks the imports resolve.

## Files

| File | Role |
|---|---|
| `public/town.js` | Generator, line of sight. Runs in the browser and Node |
| `public/index.html` | Controls, 2D map, tactical view, export |
| `public/view3d.js` | 3D scene, buildings, vehicles, lighting |
| `public/templates.js` | Building styles per era |
| `public/scenery.js` | Trees, fields, special landmarks |
| `public/mainstreet.js` | Main Street facades, map labels, vehicle paint, lamps and street markings |
| `public/outdoor.js` | Main Street outdoor lots, including the midway, screen and parking rows |
| `public/terrain.js` | Desert and jungle ground, obstacle symbols, sandstone and tropical foliage |
| `public/harbor.js` | Shared hull outlines, dock map, 3D harbor scenery, water and warehouses |
| `public/factory.js` | Indoor hall, floor plan, catwalks and Walk-only upper walls and roof |
| `public/industrial.js` | Factory halls, tank farm, freight symbols, shared container and gantry models, walk scenery |
| `public/battlefield.js` | Contours, trenches, water, towers, sandbags, pillboxes and ruins |
| `public/wilderness.js` | Trees, rock outcrops, open huts and caves on the shared terrain mesh |
| `public/openland.js` | Open land: colors of each landscape, its map, and its ground, cliffs, water, alien plants and planet in 3D |
| `public/fort.js` | Forts and castles: walls, guns, gatehouse, breaches and their flat map. The layout is `fortMap()` in `town.js`, with `starPlan()`, `castlePlan()` or `gunPlan()` for the walls. `SKINS` and `CASTLES` have the materials of each era, and `LOGGED` those of a stockade, which is a castle in all the rules (`fort.rings`) and is drawn by `palisade()`, `blockhouse()` and `gateway()`. A shiro is one too: `SHIRO` has its materials, and `turret()`, `gatehall()` and `tenshu()` draw it. A gun fort (`gunfort`) has a ring with a `poly` instead of towers. `manner()` says whether it is brick, concrete or plates, `bays()` divides its walls, `front()` and `back()` draw the two faces of a bay, and `portal()` the gate. Every square of a castle wall draws itself from the heights of its corners, and its towers, gatehouses and keep are drawn whole. Loaded after `openland.js`, which calls it |
| `public/buildings.js` | Buildings a game places: how each kind looks in seven styles, half finished and wrecked, and on the 2D map |
| `public/buildings.html` | Preview of one such building, for work on `buildings.js` |
| `public/military.js` | Compound map symbols, buildings, defenses, range, landing pad and vehicles |
| `public/sports.js` | Shared court and diamond surfaces, hoops and backstops |
| `public/elm.js` | Elm Street cottage palettes, porches and picket fences |
| `public/shopart.js` | Main Street sign designs, posters and window displays |
| `public/civic.js` | Civic details, name signs, advertising wraps |
| `public/walk.js` | Walk mode and collision |
| `public/grid.js` | Square and hex coordinates |
| `public/alley.js` | Alley cover and dressing |
| `public/ink.js` | WebGL finishing pass for drawn art styles and Noir |
| `public/noir.js` | Shared ink colors and 2D map printing |
| `public/storm.js` | Cloud texture, lightning and scene lighting during a storm |
| `public/period.js` | Village eras: thatch, mud lanes, wattle, sheds, well, church and graves |
| `public/wonky.js` | Exaggerated buildings |
| `test.js` | All tests |
| `tools/test_fast.js` | The same tests, several at a time |
| `tools/check_redraw.py`, `tools/check_rooms.py` | Checks in a real browser: fast redraws, and the interiors project |
| `AGENTS.md` | How a coding agent uses the maps in a game, and what to keep intact here. `CLAUDE.md` points to it |
| `tools/` | Asset scripts |

## How a town is built

In order: water, roads and square, town wall, civic and landmark buildings, neighborhoods, other houses, parking, fields, cover, trees,
car park, spawns, war damage. Later steps only use space the earlier ones left free.

For `harbor`, `harborMap` reserves individual water berths, stamps the piers and places the inland lots. `dockyard.draw` draws all tiles from `harbor.shore` south as a single basin with timber decking above it.

The indoor factory stores deck and stair rectangles in `town.factory`. In `walk.js`, `move` checks each proposed axis step against the current level before updating horizontal position and elevation together. The stairs interpolate height along the run. Deck edges stop movement unless all four corners fit the connected walkways. The tests follow this path up one flight, across the bridge, down the other and back under the bridge through both doors.

Both `industrialMap` and modern `harborMap` use `freightYard` to place loads inside blocks with open aisles around them. After each tentative placement a flood fill checks that every remaining open tile can still reach the aisle. Crane supports occupy the two end tiles of a gantry. The beam spans a walkable gap above the cargo.

For `camp` and `base`, `militaryMap` in `town.js` lays out the compound and terrain. It shares the damage and player placement code with towns. The renderer uses `town.military` to distinguish vehicles, targets, crates and sandbags on COVER tiles.

The generator uses its own seeded random numbers, so a seed repeats exactly. Adding or reordering a random call changes the town every seed gives.

The Forest, Jungle and Open battlefield settings share `fieldCorners` and `groundHeight` in `town.js`. The grid, Walk camera and tactical visibility sample the same northwest to southeast diagonal. Each tower has a raised platform and a straight stair run. Walk follows the incline underneath the individual treads. A trench jump checks the landing tile first, then `advanceJump` moves the camera through a short arc.

In `wildernessMap`, trails and clearings reserve open ground before rock and tree placement. A flood fill from the trail junction finds any isolated grass to fill in with trees. Tree density changes leave the buildings, paths and ground elevations in place.

In `openMap`, water comes first, then the starts, then the levels and ramps. Slopes too steep to walk become CLIFF. A place of 40 squares or more that nobody can walk to gets a pass cut into it, if the slope leaves room for one. Trees and rocks go in last. A final flood fill then clears a way to the larger places they closed off, and trees grow over whatever still cannot be reached.

## How 3D draws it

Noir is a view option independent of the era. In Tactical mode the page keeps the finished map as a picture, in every style. Moving the pointer puts it back and darkens what cannot be seen, so nothing is drawn again. In 3D the existing ink shader reads `world.noir` on each draw. Halftone and grain shift the thresholds before color selection.

The storm caches two sky textures. A timer schedules each bolt, and animation frames adjust the lighting only during the fade. `syncStorm` stops the timer and resets the lighting on leaving 3D, hiding the tab or disabling flashes.

`show3d(..., 'storm')` draws the storm without lightning, because flashes can harm people who are sensitive to light. A game with its own page starts them with `world.storm.setActive(true)` after each `show3d`, and should offer a way to switch them off, as this page does.

- All static geometry is merged into one mesh per material per 24-tile square.
- Vehicles are instanced: one stored copy per model.
- That square is a block. One can be replaced by itself after something was destroyed (below).
- Nothing renders unless something changed, and shadows are computed once per town.
- Lush grass and flowers are instanced too (`plantShapes` and `meadow` in `scenery.js`). Just before each render, distant patches draw fewer of them.

### Options of `show3d`

`await show3d(el, town, roofsOn, light, level, grass, players, bendy, blocks)`

| Argument | Values | Default |
|---|---|---|
| `el` | The element to draw in. Only the first call uses it | |
| `town` | What `generate` returned | |
| `roofsOn` | `true`, or `false` to see the floor plans | |
| `light` | `day sunset night storm` | `day` |
| `level` | `high medium low` | `high` |
| `grass` | `lush simple off` | `lush` |
| `players` | How many player starts to mark | `0` |
| `bendy` | Exaggerated buildings | `false` |
| `blocks` | Whether the map can be redrawn in parts | `true` |

### Blocks: redrawing only what was hit

`destroy()` changes the data. The 3D view then has to be drawn again where it changed. Doing that for the whole map takes long enough to see as a stutter, so every map is split into blocks of 24 by 24 tiles and only the blocks that were hit are built again.

```js
const squares = destroy(town, x, y, 'blast');  // the tiles that changed
if (world.redraw) await world.redraw(squares);
else await show3d(el, town, true);             // blocks turned off: all of it
```

`world` is the global of `view3d.js`, set by the first `show3d`. The camera does not move in either case.

1. Everything belongs to the block it stands in, also where it hangs over the edge. A building belongs to the block of its top left tile.
2. `redraw` works out which blocks to build again: those of the tiles, those within two tiles of them (a fence or a road looks different when the tile beside it goes) and those of the buildings close by. It frees the old ones and updates the shadows. Squares from several blasts can go in one call, and each block is still built only once.
3. Heights never change, so blocks always meet without a gap. What was not hit looks the same afterwards.
4. Calls wait for each other, so a game does not have to. A call for a map that is no longer shown does nothing.

**To see it fall**, call `world.redraw(squares, true)`. The map changes at once, as without it, and what is gone comes down on top of it in pieces for a few seconds. The call does not wait for that. After a `'blast'` the pieces fly outwards from the middle of the building with a flash, after a `'bulldoze'` they drop. Trees tip over and vehicles are thrown whole. The pieces are only a picture: nothing collides with them, and they are cleared away by themselves. Leave the `true` out after loading a save, and for people who ask for reduced motion.

One redraw after a blast, at Medium quality on a computer with Intel integrated graphics:

| Map | Blocks on | Blocks off |
|---|---|---|
| Medieval town, Standard | 22 ms | 114 ms |
| Modern downtown, Huge | 11 ms | 140 ms |
| Battlefield, Huge | 14 ms | 202 ms |
| Victorian rural, Huge | 42 ms | 420 ms |
| Open land, Vast | 11 ms | 479 ms |

The slowest single redraw in that run took 100 ms, on the rural map. A block full of trees and houses takes longer than an empty one.

**Blocks do not slow the game down.** The view merges its geometry in pieces of 24 by 24 tiles anyway, so with or without blocks it draws the same meshes. One frame of open land, on the same computer:

| Open land | Blocks on | Blocks off |
|---|---|---|
| Standard, 72 x 52 | 5.0 ms | 5.3 ms |
| Giant, 144 x 104 | 12.1 ms | 12.2 ms |
| Vast, 204 x 147 | 23.7 ms | 23.3 ms |

They are optional. A game that destroys nothing can pass `false` as the last argument of `show3d`; `world.redraw` is then `null`.

**After loading a saved game**, call `show3d` first, then repeat the `destroy` calls and pass all their squares to one `redraw`. The view remembers how fields and alleys looked when they were first drawn. If the damage comes first, a field can grow another crop than before.

**When you add something to the drawing code**, say which block it belongs to. `drawMap` in `view3d.js` draws the map.

- `if (k.part(x, y)) ...` before drawing what stands at `x, y`. It is `false` when that block is not wanted now.
- `if (k.part()) ...` for what `destroy` cannot touch. It is drawn once, with the whole map.
- Take random numbers from `rng(x, y)`, which starts again at each tile. If one stream runs over many things, call `back(key)` before each of them, as `field` in `scenery.js` does. Without it, destroying one thing changes all that come after it.
- Then run `tools/check_redraw.py`. It places and destroys things on 112 maps and compares every triangle after `redraw` with a complete new drawing. It also checks that the falling pieces are cleared away.

### Buildings a game places

How a game uses them is in the [building book](BUILDING-BOOK.md) and, for coding agents, in [AGENTS.md](../AGENTS.md).

`build()` in `town.js` holds the data, `public/buildings.js` the drawing. The [format](MAP-FORMAT.md#placing-buildings) describes the calls.

- Placed buildings are in `town.placed` and not in `town.buildings`, so they never change how the houses of a map look.
- The kinds in `SORT` are built by `house()` of `view3d.js`, like the houses of the town: `hall()` picks a template of the era from `TEMPLATES` and hands it over with its doors, gaps and name. Around that each kind adds its forge, chimney, sheds and goods. `HOMES` lists the eras where a style is at home. There it takes the walls and roofs of the map, elsewhere it brings those of its own era.
- `drawMap` first draws the map as if nothing stood there, then each building on top. Only `build` levels ground: `town.pads` holds the floor height of its tiles, and `groundHeight` reads it.
- Placing one redraws its block like a blast does: usually 5 to 15 ms at Medium, on a Vast map as well. The first few on a map can take up to 0.2 s, while their textures load.

To add a kind:

1. Add its plan to `BUILDABLE` in `town.js`: `#` is solid, `.` can be walked on, `D` is the door and the last row is the front.
2. Add a function with the same name to `KINDS` in `buildings.js`. It draws the building facing south. With `hall()` and an entry in `SORT`, which says what sort of house it is, it follows the era of the map. Turning, slopes, the building site and the wreck come by themselves.
3. If its name is more than one word, add it to `NAMES` in `buildings.js`. The menus on both pages fill themselves.
4. Look at it in `buildings.html`, in several eras, and next to real houses on a map. Then run `node test.js`. The test draws every kind in every era, style and direction. It fails if something sticks out of its tiles or stands in the way on a tile that can be walked on, if the name is not over the door, or if two eras build alike.

To add a style, which is a set of buildings:

1. Add its name to `STYLES` in `town.js`. `styleOf` picks the style of an era, and saved games depend on it, so leave that alone.
2. Add its materials to `LOOKS` in `buildings.js`, and the colors of its variations to `WALLS` and `ROOFS`. Add the eras it belongs to to `HOMES`, the one it brings along first. If it is older than 1900, add it to `NEW` as well: then `c.old` is true, and `SETS` draws its tower.
3. Every function in `KINDS` and `SETS` picks its shapes by flags such as `c.mid`, `c.vic`, `c.junk` and `c.mod`, which are set in `draw`. `stack`, `barn` and the other parts above `KINDS` follow the style by themselves.
4. Add it to the **Style** menu of both pages and, if a building has a name of its own in it, to `CALLED`. `buildings.html?kind=foundry&style=all` shows one kind in all of them, and `?kind=&era=japan` all kinds in one era.

### How `destroy` keeps the map in order

- A destroyed building stays in `town.buildings`, marked `ruined` or `gone`. The style of each house comes from its place in that list, so taking one out would give the houses after it new walls and roofs. Code that loops over buildings has to skip `gone`.
- A watchtower is taken out of `battlefield.towers`, because sight and ground height read that list.
- Cranes, tanks, machines and military vehicles are drawn from lists of their own and not from the tiles, so `destroy` leaves them alone and returns `[]`.
- A bridge that was built is one entry in `town.placed`. `over` has the tiles under it, and `buildings.bare` puts them back while the rest of the map is drawn. The renderer draws it square by square, because it can cross from one block to the next.
- On ground with hills, cleared tiles always become GRASS. On a battlefield PLAZA means the deck of a tower.

## Tests

```sh
node test.js
```

Takes about 12 minutes. It generates every combination of condition, water, size, setting, layout, era and population, and checks
reachability, landmarks, repeatability, civic buildings, neighborhoods, car parks, walk starts, vehicle collision and grid numbering.
It does not test how anything looks.

## Add an era

1. `town.js`: `ERAS` (floors and five names, in the same order as `SIZES`), `TALL`, each row of `CIVIC`, and `MOTOR` if cars park at the kerb.
2. `templates.js`: `HOUSES` and `TEMPLATES`.
3. `scenery.js`: the era's crops.
4. `view3d.js`: `VEHICLES`.
5. `index.html`: `THEMES` (2D colours) and the display name.
6. Run `node test.js`, then look at it.

An era can build on an older one: name it in `BASE` in `town.js`, and whatever it does not set comes from there. These fields of its `ERAS` entry change the layout, and none of them touches the maps of other eras:

| Field | Meaning |
|---|---|
| `village: true` | In Rural and Town: winding lanes, a green with a well, a church at the end of its own lane, and houses set back from the lane |
| `house` | `[min width, max width, min height, max height]` of the ordinary houses |
| `sizes` | The same for each landmark, by name |
| `storeys` | Floors of a landmark, by name |
| `tall` | Extra floors in a big city, in place of the one in `TALL` |
| `port` | Houses side by side along the lane, a wharf on the coast, and narrow houses in a harbor. Its ships can be boarded: `fitOut` in `town.js` makes the deck plan, `board` puts it on the map after everything else, and `sailing` in `harbor.js` draws it |

| `rows` | Houses wall to wall behind a pavement along every straight street: `tenements` in `town.js` lays them. Without `village` |
| `plan` | By setting, what replaces the numbers in `SETTINGS`: the blocks, or the depth of the houses along an alley |

In `TEMPLATES`, `period: true` adds the details of `period.js`, `mud: true` draws the lanes as worn earth, and `landmarks` styles each landmark by name. The optional details are `quoins`, `peel`, `lucarnes`, `stacks`, `tin`, `pales`, `windlass`, `shed` and `church` (`true` for a bell gable, `'tower'` for a tower). `TEMPLATES.country` uses all of them. `TEMPLATES.american` adds `logs`, `facade`, `veranda`, `rails`, `pump`, `pines` and a `church` that is a `'chapel'`. `TEMPLATES.colonial` adds `jetty` (the ground floor is set back, so that the upper floors stand out), `awning`, `hoist`, `attic`, `rear`, `cobbles`, `boardwalk`, a `church` that is a `'steeple'`, and `quay`, which makes harbors use the era's own buildings. `TEMPLATES.newyork` adds `tenement` (flat roofs, and a street front that `period.js` draws as a whole), `cornices`, `paintwork`, `arched`, `belts`, `gaslight` and `hoarding`. `lift` is the height above the walls that the exaggerated look allows for.

The wall of a walled town comes from `TOWN_WALLS` in `scenery.js`: `wall` draws one square of it, `post` a corner or a side of a gate, and `map` is its colour on the flat map. An era without an entry uses that of its base era, and without that the stone wall in `view3d.js`.

## Add a vehicle

1. Get a model:
   - From the Meshy web app: add its name pattern to `NAMES` in `tools/import_uploads.py`, then `python3 tools/import_uploads.py <folder>`.
   - Or through the API: add a prompt to `tools/meshy_props.py` and run it with `MESHY_API_KEY` set. It spends credits (15 per model).
2. `blender -b --python tools/shrink_props.py -- <name>` writes `public/models/<name>.glb` (about 3,000 triangles, 512 px colour texture)
   and `public/models/low/<name>.glb` (about 1,400 triangles, 256 px) for Medium and Low quality.
3. `node tools/pack_models.mjs` stores the new models as whole numbers, about a third smaller. The test fails if you forget.
4. `view3d.js`: add `PROPS.<name>` (height in tiles, roughness) and put it in `VEHICLES`, `SERVICE` or `MILITARY`.

Original downloads go to `art-src/`, which is not in git.

## Textures

Scanned sets are CC0 from ambientCG; `tools/make_textures.py` generates the original ones. Sources are listed in `public/textures/SOURCES.txt`.
The 3D view fetches only the sets a map is drawn with (`dress` in `view3d.js`), so a new set costs nothing on maps that do not use it.

## Other projects that use these files

- To use the files in a project of your own, start with [AGENTS.md](../AGENTS.md).
- The [interiors generator](https://github.com/Yonk-labs/interior-map-gen) runs on this `public/` folder. It calls `setup`, `builder`, `world.load` and `world.quality`, and copies `world.materials`, so `world.quality(level)` loads every texture set. Only `show3d` passes `false` and fetches what the town needs. After a change to `view3d.js`, `ink.js`, `noir.js` or `storm.js`, run `python3 tools/check_rooms.py`. It opens six rooms there and fails if a surface has lost its picture.
- Games built with a copy of `town.js` save the seed and not the map. A change that moves squares, starts or doors on an existing map goes behind an option that is off by default, as with `stations: 'kerb'`; the page can turn it on. `node test.js` stops if maps without that option change.

## Known rough edges

- A vehicle model that fails to load stays failed until the page is reloaded. A failed texture is asked for again on the next map.
- No recovery if the browser drops the WebGL context.

## The comic look

The 1970s Comic era is an ordinary era (`ERAS`, `HOUSES`, `TEMPLATES`). Comic medieval and future reuse their base era (`baseEra` in `town.js`). All three add two extras: `public/ink.js` redraws each finished 3D frame with outlines and halftone, and `SWAPS` in `view3d.js` swaps plain materials for drawn ones. Its tiles are `public/textures/c_*`; `tools/make_comic_tiles.py` cuts them from 2x2 atlases kept in `art-src/raw/comic/` (not in git).

The comic versions of the newer eras share the styles, town walls and carts of the era they draw. Those eras tint one photo into many bricks and boards, and the other swaps drop the tint. So `PERIOD_INK` in `view3d.js` has `tones: true`: `inked` works out which colour the photo and its tint give together, from the averages in `MEAN`, then picks the nearest drawn tile and a tint that brings it close. A new photo or tile needs its average in `MEAN`.

**Toon and cel** work the same way: `DRAWN` in `town.js` names each drawn era's texture prefix, `BASE` says which city it copies (toon: modern, cel: comic), `SWAPS` in `view3d.js` picks its tiles, and `LOOKS` in `ink.js` sets its outlines, tone steps, clouds and grain. A new style is an entry in each.

**Main Street** keeps `fifties` as its base and uses the `c_` texture set. Its own entries in `ERAS`, `TEMPLATES` and `VEHICLES` supply landmark names, building details and civilian traffic. The flat map and 3D view share sign artwork from `shopart.js`. Add optional locations to `ERAS.mainstreet.destinations` and give each a matching design in `shopart.js`. The design selects a facade family in `templates.js` and `mainstreet.js`. The first five optional destinations have priority on smaller maps. The mesh builder's `panel` maps a canvas onto a facade and follows the building when exaggerated shapes are on.

The `outdoor` template flag routes the lot to `outdoorLots.draw` before any walls or roof are built. Depth runs inward from the door. The wheel and screen keep their ground supports in exaggerated mode. Outdoor lots are excluded from alley wall decorations.

On Large and larger Modern and 1990s maps, `sportsParks` looks for open rectangles after placing player starts. It can clear scattered trees within the chosen rectangles. The tiles stay walkable grass. The 3D renderer adds collision boxes around hoop posts and backstops.

Main Street uses `mainStreet.carColor(seed, x, y)` on the map and on each civilian car instance in intact towns. The material uses the original paint hue to mask the bodywork. If you replace any of the three 1950s models, check the colour mask in `carMaterial` against both levels of detail. Emergency vehicles and war damage retain their original treatments.

## Exaggerated buildings

`wonky.warpFor(town, building, index, eaveHeight)` returns a function that moves one point. While `k.warp` is set, the mesh builder moves every point. It first cuts an edge where the bend moves its middle more than 0.05 tiles off the straight line, or where it is longer than 2.4 tiles. Textures and shading use the unmoved points. The ground line never moves, and nothing moves sideways below head height. `alley.js` applies the same warp to what hangs on a wall, and name signs are moved to match.
