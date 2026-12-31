# Exported map format

**Export JSON** saves one town. You can also generate maps in Node, with no dependencies:

```js
const { generate, lineOfSight, T, WALKABLE } = require('./public/town.js');
const town = generate({ seed: 7, era: 'victorian', setting: 'town', civic: 'auto' });
```

`generate` options and defaults: `seed` 7, `era` `'medieval'`, `density` `'medium'`, `type` `'village'`, `setting` `'town'`, `water` `'none'`,
`size` `'standard'`, `condition` `'intact'`, `civic` `[]`, `neighborhoods` `true`, `vehicles` `1` (share of cover to keep, 0 to 1), `warehouses` `false`,
`stations` `'grass'` (where police cars and fire engines may wait: only beside grass, or with `'kerb'` also at a paved kerb, and never two corner to corner).
Note that `civic` is empty by default here, while the web page defaults to `'auto'`. The page also always passes `stations: 'kerb'`, so pass it too if you want the page's map. The result then has `stations: 'kerb'`, except in the settings without police or fire stations (`harbor`, `industrial`, `factory`, `camp`, `base`, `battlefield`, `forest` and `jungle`), where the option changes nothing.

`era` also takes the drawn styles `comic comicmedieval comicjapan comicfuture toon cel mainstreet`. The comic variants use the layout of their named era. `cel` copies `comic` and `toon` copies `modern`.

`mainstreet` uses the same tiles, footprints, doors, and spawn points as `fifties` for the same options. The five primary landmarks are Rita's Diner, Bijou Theater, WFM Radio, Pharmacy and General Store. Available lots without fenced yards can become additional destinations, starting with the Library, Skyview Drive-In, Gus's Gas, Maple Falls High and Wonder Wheel, in that order. Each exports its sign name in `name` with `landmark: true`. The maximum is 1 extra in rural maps, 9 in towns, 16 downtown or in a city, 25 on a street and 5 in an alley. The available names are in `ERAS.mainstreet.destinations`. Skyview and Wonder Wheel keep the original building footprint and door as the fenced boundary and gate. Their outdoor scenery, cottage details and car paint are derived at render time and add no JSON fields.

`players` is a list of 16 `[x, y]` start tiles, never right beside COVER, and the same for every `vehicles` setting. `setting` `street` and `alley` give long maps fought from one end to the other.

## Fields

| Field | Meaning |
|---|---|
| `seed`, `era`, `density`, `type`, `setting`, `water`, `size`, `condition` | The settings used |
| `width`, `height` | Map size in tiles |
| `tiles` | `tiles[row][column]`, a tile id |
| `tileNames` | Names in id order (export only) |
| `buildings` | List, below |
| `spawns` | `{ A: [[x, y] x4], B: [[x, y] x4] }` |
| `parks` | On Large and Huge Modern and 1990s maps outside Street, Alley, Harbor, Industrial complex, Indoor factory and military settings, an array of up to two `{kind, x, y, w, h}` rectangles on grass. Each `kind` is `basketball` or `baseball`. The array may be empty. |
| `harbor` | Dockyard data for `setting: 'harbor'`, described below |
| `factory` | Hall and catwalk data for `setting: 'factory'`, described below |
| `industrial` | Factory district data for `setting: 'industrial'`, described below |
| `terrain` | Military, battlefield, wilderness, harbor and industrial maps. One of `woodland` (default), `desert`, `jungle` |
| `wilderness` | Terrain elevations and outcrops for Forest and Jungle |
| `battlefield` | Ground and trench elevations for `setting: 'battlefield'` |
| `military` | Compound data for `setting: 'camp'` or `setting: 'base'`, described below |
| `lot` | `{ x, y, w, h }` of the car park, or `null` |

## Harbor maps

`generate({ setting: 'harbor', era: 'modern' })` always returns `water: 'coast'`. The harbor accepts the same terrain options as military maps. It ignores `civic` and `neighborhoods`. The `vehicles` option controls the share of occupied berths.

| Field in `harbor` | Meaning |
|---|---|
| `shore`, `road` | First water row and first row of the waterfront road |
| `modern` | Whether to use steel cranes and shipping containers |
| `piers` | Walkable BRIDGE rectangles `{x,y,w,h}` ordered west to east. The pier with the lighthouse widens by one tile on each side for the last five rows |
| `lighthouse` | Top left tile `{x,y}` of the 2 × 2 RAMPART footprint |
| `ships` | Each `{kind,x,y,w,h,color,pier}` gives a vessel's rectangle on WATER, palette index and zero-based berth index. Ships stay on unwalkable water and add no sight blockers |
| `cranes` | Top left tiles `{x,y}` of 2 × 2 COVER footprints |
| `cargo` | Each `{kind,x,y,w,h,stacked,color}` gives the full rectangle of a container (3 × 1 or 1 × 3), crate or barrel group (1 × 1). Stacked loads use RAMPART and single loads use COVER. Older exports without `h` have height 1 |
| `gantries` | Each `{x,y,w}` spans one row with RAMPART supports at `x` and `x+w-1`. The beam is overhead |

## Indoor factory

`generate({ setting: 'factory' })` produces a single hall with an empty `buildings` list. The tile grid and tactical line of sight describe the ground floor. The raised garage doors leave a continuous ROAD between the two yards. Machinery and columns use RAMPART tiles. Stairs use COVER on the floor, with the slope defined separately for Walk. The generator uses `size`, `seed` and `density`, with intact walls and no water. Era affects the finish.

| Field in `factory` | Meaning |
|---|---|
| `left`, `right`, `front`, `back` | Inclusive wall tile coordinates |
| `bay`, `opening` | First open row on each side and number of rows in the doorway |
| `height`, `ceiling` | Deck and ceiling elevations in tile units |
| `walkways` | Rectangles `{x,y,w,h}` forming a continuous deck above the floor |
| `stairs` | Rectangles `{x,y,w,h,up}` with `up` equal to the row direction of ascent, −1 north or 1 south |
| `machines` | Floor rectangles `{kind,x,y,w,h,paint}` for presses, tanks and stock, with a palette index |
| `posts` | Single-tile supports `{x,y}` |

## Industrial maps

`generate({ setting: 'industrial', era: 'modern' })` returns `water: 'none'` and accepts all three terrains. The generator ignores `civic` and `neighborhoods`. Buildings use the standard door and footprint data with a `kind` of `factory`, `warehouse` or `office`.

Pass `warehouses: true` to open intact factories and warehouses at least 12 tiles wide and 10 deep. Each open building has a `hall` object with a `bay` giving the first column `x` and width `w` of the openings on both end walls. These are FLOOR tiles with clear sight through the aisle. The original `door` point stays at the center of the south opening. The hall uses the indoor factory fields `height`, `ceiling`, `walkways`, `stairs`, `machines` and `posts` in map coordinates. Halls at least 12 tiles wide and 11 deep have catwalks.

| Field in `industrial` | Meaning |
|---|---|
| `warehouses` | Whether open halls are enabled, false by default |
| `modern` | Selects steel tanks, trucks and shipping containers in place of vats, carts and wooden cargo |
| `tanks` | Storage rectangles `{x,y,w,h}` on RAMPART tiles. Connecting pipes are overhead |
| `cargo`, `gantries` | Same as the harbor fields above |
| `vehicles` | Each `{name,x,y}` gives the north end of a 1 × 3 COVER rectangle for a truck or cart. The `vehicles` option sets the fraction of occupied bays |

## Forest and Jungle

Use `setting: 'forest'` or `setting: 'jungle'`. Both support `seed`, `size`, `era` and `density`. The setting picks woodland or tropical vegetation. These maps are intact and dry. The `density` option controls trees. PATH tiles mark the trails, TREE tiles represent trunks and RAMPART tiles represent rock outcrops. Both obstacles block movement and sight.

All three huts and two caves have open DOOR tiles. The `kind` field is `hut` or `cave`. Each cave has a second opening in `exit`, an `[x,y]` tile opposite its `door`. The `wilderness.heights` grid uses the same corner format as the battlefield. The `wilderness.outcrops` list gives each patch center and radius as `{x,y,r}`. Use the tile grid for the exact outlines.

## Open battlefield

`generate({ setting: 'battlefield', terrain: 'woodland' })` produces two opposing trench lines and open pillboxes. The map always uses `condition: 'wartorn'` and accepts every `water` option. Rivers and canals have BRIDGE crossings. The `density` setting controls damage. Buildings use `kind: 'pillbox'` or `kind: 'ruin'`. Each side has one to three pillboxes, named `Pillbox A`, `Pillbox A2`, `Pillbox A3` and the same for B. The first of each side is the one its squad starts behind. The seed picks the number, both sides match, and a larger map of the same seed never has fewer. DOOR tiles are open. COVER tiles are firing slits or sandbags. The `battlefield.sandbags` array lists the low barriers as `[x,y]` pairs.

Pass `flooding` to set the shallow water independently of the map waterways. `battlefield.flooding` is `dry` by default, `mixed` for the southern line only or `wet` for both. The water surface sits at −0.7 tiles. Flooded trenches stay walkable. `battlefield.wet[y * width + x]` gives the depth of the water in tiles at the deepest point of that square, and has no entry for a dry one. It uses the same keys as `trenches`, so a game can slow people down with `if (town.battlefield.wet[y * town.width + x])`.

Each side also has one to three towers, counted the same way. Each entry in `battlefield.towers` gives the deck rectangle `{x,y,w,h}`, its `height` in tiles and a `stairs` rectangle with row direction `up`. Both use PLAZA tiles. The deck is accessible only from the stairs.

`battlefield.heights` is a grid of ground elevations in tile units, with `height + 1` rows and `width + 1` columns. Each `battlefield.hills` entry gives the original hill center, radii and peak before grading. PATH tiles form the trenches. Their floor corners override the ground at `battlefield.trenches[y * width + x]` in northwest, southwest, southeast, northeast order. A change in height across a tile marks a ramp. A discontinuity between tiles marks a retaining wall.

Use `groundHeight(town, x, y)` from `town.js` for fractional positions inside the map. It interpolates each triangle across the northwest to southeast diagonal. `lineOfSight` checks terrain between the two tile centers at Walk eye height. A sentry anywhere on a tower deck can look over its edge: their own deck never blocks their view, or the view of them. It still blocks everyone else.

## Military maps

Pass `terrain` to `generate` alongside `setting`, for example `generate({ setting: 'camp', terrain: 'desert', era: 'modern' })`. Changing terrain preserves the compound layout. The generator recalculates player starts for the available ground.

Both settings use the standard tile IDs. In the desert, GRASS represents open sand and TREE represents a rock outcrop, cactus or palm. In the jungle, TREE represents a palm or broadleaf tree. All TREE tiles block movement and line of sight. Each building has a `kind` of `tent`, `barracks`, `hq` or `gatehouse` for its shape and a `name` for its use. The generator ignores `civic` and `neighborhoods` on these maps.

| Field in `military` | Meaning |
|---|---|
| `x0, y0, x1, y1` | Inclusive corners of the main perimeter |
| `gate` | Centre tile `[x,y]` of the southern entrance |
| `perimeter` | `sandbags` (COVER), `stakes` (FENCE), or `concrete`, `stone`, `palisade` (RAMPART). Concrete bases also have an outer FENCE |
| `range`, `yard` | Named rectangles `{x,y,w,h,name}` |
| `motor`, `helipad` | If `motor` is true, `helipad` holds a landing area `{x,y,w,h}` |
| `targets`, `crates` | Lists of COVER tiles `[x,y]` in the range and yard |
| `vehicles` | List of `{name,x,y}` with the centre COVER tile of each vehicle. The renderer builds `tank` and `truck` procedurally and loads the rest from bundled models |

## Tiles

| Id | Name | Walkable | Blocks sight |
|---|---|---|---|
| 0 | GRASS | yes | |
| 1 | ROAD | yes | |
| 2 | PATH | yes | |
| 3 | FLOOR | yes | |
| 4 | WALL | | yes |
| 5 | DOOR | yes | yes, except on battlefields and wilderness maps |
| 6 | TREE | | yes |
| 7 | WATER | | |
| 8 | BRIDGE | yes | |
| 9 | PLAZA | yes | |
| 10 | FIELD | yes | |
| 11 | FENCE | | |
| 12 | COVER | | |
| 13 | RAMPART | | yes |
| 14 | RUBBLE | yes | |
| 15 | CRATER | yes | |

In towns, `COVER` is a barrel, cart or vehicle. In 3D, vehicles are longer than one tile and walk mode stops you at the whole body; the tile data marks only the middle tile.

## Buildings

```json
{ "name": "Police", "landmark": true, "civic": "police", "x": 30, "y": 8, "w": 8, "h": 7,
  "floors": 2, "door": [33, 14], "parking": [33, 16] }
```

| Field | Present | Meaning |
|---|---|---|
| `name` | always | `House` or a landmark name |
| `landmark` | always | Named building |
| `x`, `y`, `w`, `h` | always | Footprint including walls |
| `floors` | always | Number of storeys (used by the 3D view) |
| `door` | always | Outer door tile |
| `civic` | civic buildings | `church`, `court`, `police` or `fire` |
| `yard` | fenced houses | `true` |
| `ruined` | war-torn maps | `true` or `false` |
| `parking` | police and fire in car eras | Tile where its vehicle waits |

## Coordinates

`x` is the column and `y` the row, from the top left. A tile is about 2.3 m.

## Line of sight

`lineOfSight(town, ax, ay, bx, by)` returns `true` if nothing between the two tiles blocks sight. It is symmetric.

## Player starts

`players` is a list of 16 `[x, y]` tiles, player 1 first. Each is open ground reachable from the rest of the map, and each is placed as far as possible from those before it, so for an N-player game use the first N. `spawns.A` and `spawns.B` are still there for two-team games.
