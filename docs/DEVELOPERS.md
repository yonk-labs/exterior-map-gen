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
| `public/wonky.js` | Exaggerated buildings |
| `test.js` | All tests |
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

## How 3D draws it

Noir is a view option independent of the era. The 2D canvas caches the printed base while the pointer moves in Tactical mode. In 3D the existing ink shader reads `world.noir` on each draw. Halftone and grain shift the thresholds before color selection.

The storm caches two sky textures. A timer schedules each bolt, and animation frames adjust the lighting only during the fade. `syncStorm` stops the timer and resets the lighting on leaving 3D, hiding the tab or disabling flashes.

- All static geometry is merged into one mesh per material per 24-tile square.
- Vehicles are instanced: one stored copy per model.
- Nothing renders unless something changed, and shadows are computed once per town.
- Lush grass and flowers are instanced too (`plantShapes` and `meadow` in `scenery.js`). Just before each render, distant patches draw fewer of them.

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

- The [interiors generator](https://github.com/Yonk-labs/interior-map-gen) runs on this `public/` folder. It calls `setup`, `builder`, `world.load` and `world.quality`, and copies `world.materials`, so `world.quality(level)` loads every texture set. Only `show3d` passes `false` and fetches what the town needs. After a change to `view3d.js`, `ink.js`, `noir.js` or `storm.js`, open a few rooms there as well.
- Games built with a copy of `town.js` save the seed and not the map. A change that moves squares, starts or doors on an existing map goes behind an option that is off by default, as with `stations: 'kerb'`; the page can turn it on. `node test.js` stops if maps without that option change.

## Known rough edges

- A vehicle model that fails to load stays failed until the page is reloaded. A failed texture is asked for again on the next map.
- No recovery if the browser drops the WebGL context.

## The comic look

The 1970s Comic era is an ordinary era (`ERAS`, `HOUSES`, `TEMPLATES`). Comic medieval and future reuse their base era (`baseEra` in `town.js`). All three add two extras: `public/ink.js` redraws each finished 3D frame with outlines and halftone, and `SWAPS` in `view3d.js` swaps plain materials for drawn ones. Its tiles are `public/textures/c_*`; `tools/make_comic_tiles.py` cuts them from 2x2 atlases kept in `art-src/raw/comic/` (not in git).

**Toon and cel** work the same way: `DRAWN` in `town.js` names each drawn era's texture prefix, `BASE` says which city it copies (toon: modern, cel: comic), `SWAPS` in `view3d.js` picks its tiles, and `LOOKS` in `ink.js` sets its outlines, tone steps, clouds and grain. A new style is an entry in each.

**Main Street** keeps `fifties` as its base and uses the `c_` texture set. Its own entries in `ERAS`, `TEMPLATES` and `VEHICLES` supply landmark names, building details and civilian traffic. The flat map and 3D view share sign artwork from `shopart.js`. Add optional locations to `ERAS.mainstreet.destinations` and give each a matching design in `shopart.js`. The design selects a facade family in `templates.js` and `mainstreet.js`. The first five optional destinations have priority on smaller maps. The mesh builder's `panel` maps a canvas onto a facade and follows the building when exaggerated shapes are on.

The `outdoor` template flag routes the lot to `outdoorLots.draw` before any walls or roof are built. Depth runs inward from the door. The wheel and screen keep their ground supports in exaggerated mode. Outdoor lots are excluded from alley wall decorations.

On Large and Huge Modern and 1990s maps, `sportsParks` looks for open rectangles after placing player starts. It can clear scattered trees within the chosen rectangles. The tiles stay walkable grass. The 3D renderer adds collision boxes around hoop posts and backstops.

Main Street uses `mainStreet.carColor(seed, x, y)` on the map and on each civilian car instance in intact towns. The material uses the original paint hue to mask the bodywork. If you replace any of the three 1950s models, check the colour mask in `carMaterial` against both levels of detail. Emergency vehicles and war damage retain their original treatments.

## Exaggerated buildings

`wonky.warpFor(town, building, index, eaveHeight)` returns a function that moves one point. While `k.warp` is set, the mesh builder moves every point. It first cuts an edge where the bend moves its middle more than 0.05 tiles off the straight line, or where it is longer than 2.4 tiles. Textures and shading use the unmoved points. The ground line never moves, and nothing moves sideways below head height. `alley.js` applies the same warp to what hangs on a wall, and name signs are moved to match.
