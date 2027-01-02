# Exported map format

**Export JSON** saves one town. You can also generate maps in Node, with no dependencies:

```js
const { generate, lineOfSight, T, WALKABLE } = require('./public/town.js');
const town = generate({ seed: 7, era: 'victorian', setting: 'town', civic: 'auto' });
```

`generate` options and defaults: `seed` 7, `era` `'medieval'`, `density` `'medium'`, `type` `'village'`, `setting` `'town'`, `water` `'none'`,
`size` `'standard'`, `condition` `'intact'`, `civic` `[]`, `neighborhoods` `true`, `vehicles` `1` (share of cover to keep, 0 to 1), `warehouses` `false`,
`bases` `'normal'` (`'large'` clears and levels more ground around each start on open land),
`stations` `'grass'` (where police cars and fire engines may wait: only beside grass, or with `'kerb'` also at a paved kerb, and never two corner to corner).
Note that `civic` is empty by default here, while the web page defaults to `'auto'`. The page also always passes `stations: 'kerb'`, so pass it too if you want the page's map. The result then has `stations: 'kerb'`, except in the settings without police or fire stations (`harbor`, `industrial`, `factory`, `camp`, `base`, `battlefield`, `forest`, `jungle` and `openland`), where the option changes nothing.

`era` also takes the drawn styles `comic comicmedieval comicrenaissance comiccountry comicamerican comiccolonial comicnewyork comicjapan comicfuture toon cel mainstreet`. The comic variants use the layout of their named era. `cel` copies `comic` and `toon` copies `modern`.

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
| `outskirts`, `core` | Only with open country round the town. `core` is the rectangle `{x,y,w,h}` of the town itself. See [Open country](#open-country-round-a-town) |
| `parks` | On Large and larger Modern and 1990s maps outside Street, Alley, Harbor, Industrial complex, Indoor factory and military settings, an array of up to two `{kind, x, y, w, h}` rectangles on grass. Each `kind` is `basketball` or `baseball`. The array may be empty. |
| `well` | `[x, y]` of the village well, a COVER tile. Only in Rural and Town maps of a village era: `renaissance`, `country`, `american` or `colonial` |
| `churchyard` | `{x, y, w, h}` of the churchyard, its wall included. Only in those same maps, and missing where the church had to take an ordinary lot |
| `wharf` | `{piers, ships}` with one pier and the ship beside it, in the form of the [harbor](#harbor-maps) fields. Only in Rural and Town maps of `colonial` with `water: 'coast'`. A ship cannot be destroyed. Its gangway can, and a `bridge` built on that square mends it |
| `harbor` | Dockyard data for `setting: 'harbor'`, described below |
| `factory` | Hall and catwalk data for `setting: 'factory'`, described below |
| `industrial` | Factory district data for `setting: 'industrial'`, described below |
| `terrain` | Military, battlefield, wilderness, harbor and industrial maps and open land. One of `woodland` (default), `desert`, `jungle`, and `alien` on open land |
| `hills` | Open land only: `plateaus` (default), `rolling` or `hilly` |
| `openland` | Ground elevations and water depths for `setting: 'openland'`, described below. Forts have it too |
| `fort` | The walls, gate and guns of a fort or castle, for `setting: 'fortress'` and `'siege'`, described below |
| `bases` | `'large'` when open land was made with that option, otherwise not there |
| `placed`, `pads` | What a game has built and the floor level under it. Not there until something is built. See [Placing buildings](#placing-buildings) |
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
| `ships` | Each `{kind,x,y,w,h,color,pier}` gives a vessel's rectangle on WATER, palette index and zero-based berth index. `kind` is `freighter`, `tug`, `steamer` or `sailboat`, and `brig` or `sloop` in `colonial`. Ships add no sight blockers. They stay on unwalkable water, except those of `colonial`, [which can be boarded](#ships-to-board) |
| `cranes` | Top left tiles `{x,y}` of 2 × 2 COVER footprints |
| `cargo` | Each `{kind,x,y,w,h,stacked,color}` gives the full rectangle of a container (3 × 1 or 1 × 3), crate or barrel group (1 × 1). Stacked loads use RAMPART and single loads use COVER. Older exports without `h` have height 1 |
| `gantries` | Each `{x,y,w}` spans one row with RAMPART supports at `x` and `x+w-1`. The beam is overhead |

### Ships to board

A `brig` or `sloop` of the `colonial` era has more fields. Its deck squares are BRIDGE, and COVER where a mast, a hatch, the wheel or the windlass stands. Water separates them from the pier, so the gangway is the only way on board.

| Field | Contents |
|---|---|
| `gangway` | `[x, y]` of the BRIDGE square between pier and ship. It is missing where war damage has cut off the pier: then the ship is on water only |
| `deck` | Height of the deck above the pier |
| `aft` | How many rows at the stern, where `y` is smallest, are the raised quarterdeck. It is 0.5 higher, with steps on both sides in the next row. 0 for a sloop |
| `masts`, `hold` | Rows of the masts, and first and last row of the hatch or cabin, counted from the stern. `hold` can be `null` |

Put units at `groundHeight(town, x, z)`, as on hills: it is the height of the deck, of the steps and of the gangway.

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

## Open land

`setting: 'openland'` is a natural map with nothing built on it: `buildings` is empty. It takes `seed`, `size` (also `giant` and `vast`), `terrain` (also `alien`), `hills`, `water` (`none river lake coast`; `canals` gives a river) and `density` for the trees.

| Data | Meaning |
|---|---|
| GRASS | Open ground of any kind, sand and alien soil included |
| TREE | A tree, cactus, palm or giant mushroom. One tile is one object, so it can be chopped by itself |
| RAMPART | A rock or a stand of crystals, also one object a tile |
| CLIFF | Too steep to walk or build on. Sight passes over it if both ends are high enough |
| WATER, FORD | Deep water, and shallow water you can walk through |
| `openland.heights` | `heights[row][column]` at the tile corners, so one row and one column more than `tiles`. The water's surface is at -0.1. Plateau levels are 2 apart |
| `openland.wet` | `wet[y * width + x]`, the depth of the water, 0 on land |
| `players` | 8 starts, 4 on `small`. Each is flat and clear, has at least 10 trees and 5 rocks within 10 tiles, and can reach all the others on foot. With `bases: 'large'` the clear ground reaches 9 tiles instead of 4, a little less where water takes the room, the trees and rocks lie within 15 tiles, and starts are at least 18 tiles apart. There are then 2 on `small`, up to 4 on `standard` and up to 8 on the rest |

`canBuild(town, x, y, w = 1, h = 1)` is true if a building `w` by `h` tiles with its top left corner there stands on open and nearly level ground. `canBuild(town, x, y, 'barracks', turn)` asks it for a [building](#placing-buildings) by name. `groundHeight(town, x, y)` gives the height at any point.

## Open country round a town

`outskirts: 'narrow'`, `'medium'` or `'wide'` puts 16, 30 or 48 squares of open country on every side of a `rural`, `town`, `downtown`, `city`, `harbor`, `industrial`, `camp`, `base` or `fortress` map. `'none'` is the default, and other settings ignore it. `OUTSKIRTS` has the numbers.

- `width` and `height` grow by twice that much. With `water: 'coast'`, and for a `harbor`, the sea stays at the south edge, so `height` grows by it once. The sea of a `camp` or a `base` is at the north edge, and there `core.y` is 0.
- The town is the one you get without the option, moved by `core.x` and `core.y`. Only trees within 3 squares of its old edge may be gone, and for a `camp` or a `base` any tree outside the walls. What `harbor`, `industrial` and `military` hold is moved along, `shore`, `road`, `x0`, `x1`, `y0` and `y1` included.
- Each river has a footbridge of `BRIDGE` squares halfway to the edge. Towns with a street grid have a ring road over the water instead.
- All of the country can be reached on foot, and at least 85% of its land is walkable, or 80% in a jungle. Fields are `FIELD`, some inside a `FENCE` with gaps, copses are `TREE`, and boulders, hay and trunks are `COVER`.
- `spawns.A` are the attackers on the road at the west edge, or for a `camp` or a `base` on the road at the south edge. `spawns.B` are the defenders near the middle of the town, where nobody of A sees them.
- `players` takes turns: the 1st, 3rd, 5th and so on start in the country near the edge of the map, the 2nd, 4th, 6th in the town. The first is the attacker and the second the defender.
- Round a `fortress` the land rolls, like the field of a `siege`, and has woods (`TREE`) and rocks (`RAMPART`) instead of fields. `openland.heights` covers all of it and is 0 where the land meets the map of the fort, which stays the same square for square, trees included. About half of it is walkable in a dense jungle and 80% or more elsewhere. `players` are the attacker on the road, the defender, 3 to 7 more level places with room for camps, and then others out in the land. All of `town.fort` is moved along, `walls` too.

## Forts

`setting: 'siege'` puts a fort on at most a third of the map and leaves the rest to the attackers. `setting: 'fortress'` gives it the whole map. `fort` says which kind: `'star'` is the default, `'castle'` a stone castle, `'stockade'` a frontier fort of logs, `'shiro'` a Japanese castle, `'gunfort'` a fort of brick, concrete or plates, and `'auto'` goes by the era: a castle in `medieval` and `castle`, a stockade in `american`, `west` and `colonial`, a shiro in `japan`, a star fort in `renaissance`, their drawn versions included, and a gun fort in all others. Both settings take `seed`, `era` (which changes only the look), `size`, `terrain` (also `alien`), `density` for the trees and for how closely the yard is built up, `condition`, and `water`: `'none'` for a dry ditch (a stockade has none then), `'moat'` for a wet one. Any other water gives a moat as well.

The ground is open land, so `openland.heights`, `groundHeight`, `lineOfSight`, `canBuild` and `isConnected` work as they do there. Place units with `groundHeight`: the wall walk of a star fort is up to 2 squares above the yard and that of a castle 3, its inner walls 4, towers half a square more than their wall, a shiro 2.8, a gun fort 3 (2.4 on small maps), a stockade 1.5, and the ditch is 1.3 below. Units must be able to climb as steeply as 1.45 in one square.

| Field of `fort` | Meaning |
|---|---|
| `kind`, `x`, `y`, `turn` | `'star'`, `'castle'`, `'stockade'`, `'shiro'` or `'gunfort'`, the middle of the fort, and where its gate faces, as for a building |
| `walls` | `{ 'x,y': height }` of every square of wall that still stands, up to the top of its parapet. The tile is `CLIFF` |
| `gate` | `{ x, y, w, h, turn, open, ruined }`. Its squares are `DOOR` when open and `RAMPART` when shut |
| `guns` | `[{ x, y, dx, dy }]`: a gun on a `COVER` tile, and where it points, square on to its wall. Gone from the map when the tile is something else. What it is depends only on the era: on a castle a ballista in `medieval`, `castle` and `japan`, and a cannon in all others (`forts.ballistas(town)` in `public/fort.js`) |
| `posts` | Gun forts: the lookouts on the corners, `[{ x, y, dx, dy }]` like the guns |
| `ditch` | How far the ditch reaches out from the wall |
| `top`, `floor`, `wet` | The height of the wall walk, the depth of the ditch, and whether there is water in it |
| `road` | The way in |
| `star`, `inner`, `solid` | Star forts: the outline with fractions, its corners without the bastions, and the outline less the way in |
| `rings` | All but star forts: one or two rings of wall, the outer one first. `x0, y0, x1, y1` is the middle of the wall and `top` the height of its walk. `towers` is `[{ x, y, r, top, gate, box, fallen }]`: `gate` for the two beside a gate, `box` for a square blockhouse or turret, `r` to each side. `stairs` is `[{ x, y, w, h, foot }]`, and `arch` the way through. `over` is the floor above the gate: `{ top, floors: [{ x, y, w, h }] }`. The ring of a gun fort has no towers. Its outline is `poly`, a list of corners, its wall is `thick` squares deep, and `yard` has the corners inside |
| `bridge` | Castles, shiros and gun forts, and stockades with a moat: `{ x, y, w, h }` of the drawbridge. Its squares are `ROAD`, and `CLIFF` while the gate is shut |
| `keep`, `well`, `flag` | Castles, shiros and stockades: the great tower or the headquarters, which is also the first of `buildings`, and the `[x, y]` of the well. Stockades and gun forts: that of the flag. Both are `COVER` tiles |

- `update(town, x, y, { open: false })` on a square of the gate shuts it, and `{ open: true }` opens it. A castle's drawbridge goes up and down with it, and its squares are in the list. Check that nobody stands on them. A gate that was blown up stays open.
- `destroy` on a wall takes down that square and those around it, until there is a way through. It lowers the ground as well, so **the list it returns also has squares whose tile is the same and whose height is not**. Pass all of them to `world.redraw`, and check the height of units that stand there.
- The walk goes all the way round, and `over` takes it across the gate. A square has one tile and one height, and there they are those of the road below, as with the catwalks of the factory. A unit that comes along the walk stays at `over.top` while it is on one of the `floors`: `public/walk.js` does that in `nextHeight`. `over` is gone when the gate is blown up. For a path on squares only, the walk ends at both sides of the gate and goes round the other way.
- A hit on a tower of a castle, stockade or shiro brings down the whole tower. Where a gun stands, the first hit takes the gun. What you built on a castle wall goes down with it and leaves `town.placed`. A breach can cut off a stretch of the walk, so ask `isConnected` before you send somebody there.
- `fortAt(town.fort, x, y)` says where a point lies in the fort as it was built: `layer` is `'road'`, `'rampart'` or `'ditch'`, and `out` is the distance to the wall, negative inside. In all but a star fort `part` is `'wall'`, `'tower'`, `'stair'` or `''`.
- The yard and the wall walk are drawn as paving, but what is free there is `GRASS` in the tiles, so a game can build on it.
- `spawns.A` are the attackers and `spawns.B` the defenders, near the door of the governor's house or the keep. They cannot see each other from there. In `players` the first is the attacker and the second the defender. The other 14 are camps in the field and places in the fort.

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
| 16 | CLIFF | | by its height only |
| 17 | FORD | yes | |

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
| `ruined` | war-torn maps, and after `destroy` | `true` or `false` |
| `gone` | after `destroy` | `true` when it was bulldozed. Leave it in the list and skip it |
| `parking` | police and fire in car eras | Tile where its vehicle waits |

## Coordinates

`x` is the column and `y` the row, from the top left. A tile is about 2.3 m.

## Line of sight

`lineOfSight(town, ax, ay, bx, by)` returns `true` if nothing between the two tiles blocks sight. It is symmetric. A fractional position counts as the tile it is in, and nobody sees anything off the map. `lineOfSight(town, ax, ay, bx, by, { over: true })` also lets a unit on a hill or a tower look over a building that is lower than its line of sight, for example over a tent but not over a keep. Trees and rocks count as the tallest of their sort, 7 and 6.4 high. Without the option they all hide what is behind them, at any height. On flat ground it makes no difference.

## Destroying things

```js
const squares = destroy(town, x, y, 'blast'); // or 'bulldoze'
```

Whatever stands on that tile goes, on any kind of map, and the function returns the `[x, y]` tiles that changed. Movement, sight and `canBuild` follow at once, because they read the same tiles.

| There | `'blast'` | `'bulldoze'` |
|---|---|---|
| Building, hut, pillbox, watchtower | all of it becomes RUBBLE | all of it becomes GRASS |
| Tree, rock, fence, parked vehicle, sandbags | RUBBLE | clean ground: GRASS, or the road or paving around it |
| Open ground, road | CRATER | nothing |
| RUBBLE, CRATER | nothing | clean ground. Under a destroyed building, all of it at once |
| Bridge | WATER | WATER |
| Water, cliff, trench | nothing | nothing |

- Nothing can be built on RUBBLE or a CRATER: `canBuild` is `false` there until you `'bulldoze'` it.
- `town.before` keeps what stood on every changed tile: `town.before['12,7']` is the tile id that `12, 7` had on the new map. It is not there until something is destroyed. The 3D view uses it to leave a parked car pointing the same way when the road or the car beside it goes. A game that works out the direction itself should do the same.
- A building stays in `buildings`, marked `ruined` or `gone`, because how each one looks depends on its place in the list.
- Some things are drawn from a fixed layout and stay: everything in the indoor factory, a port's basin, cranes and cargo, an industrial complex's tanks and freight, and the vehicles, crates and sandbags of a military compound.
- Hit points are up to your game. Save the calls you made next to the seed, and repeat them after loading.

To show it in 3D, call `await world.redraw(squares)`: it draws only the [blocks](DEVELOPERS.md#blocks-redrawing-only-what-was-hit) that were hit and leaves the camera alone. With `world.redraw(squares, true)` the building also comes down in pieces. After loading a save, call `show3d` first and then repeat the damage.

## Placing buildings

```js
if (canBuild(town, x, y, 'barracks', turn)) {
  const squares = build(town, x, y, 'barracks', { turn, team: 1 });
  await world.redraw(squares);
}
```

Pictures and code to copy: the [building book](BUILDING-BOOK.md).

`x, y` is the top left tile. `build` works on GRASS on every kind of map and returns the `[x, y]` tiles it took, or `[]` if it does not fit. Movement, sight and `canBuild` follow at once.

| Kind | Tiles, facing south | Notes |
|---|---|---|
| `barracks` | 7 x 4 | |
| `tent` | 3 x 4 | |
| `command` | 6 x 5 | |
| `motorpool` | 8 x 8 | A yard with two trucks. One can walk around in it |
| `factory` | 8 x 6 | |
| `refinery` | 9 x 7 | One can walk between the tanks |
| `lab`, `power` | 6 x 6, 7 x 6 | |
| `warehouse`, `foundry`, `workshop` | 8 x 6, 7 x 6, 7 x 6 | |
| `armory`, `school`, `food` | 7 x 6, 7 x 6, 7 x 6 | |
| `house`, `clinic` | 4 x 4, 6 x 5 | |
| `turret` | 2 x 2 | A gun, or a cannon in the `old` style |
| `tower` | 3 x 3 | A round tower with cannons to the front and both sides |
| `keep` | 7 x 7 | A castle with cannons on its roof. The tallest of them, about three times a barracks |
| `gate` | 4 x 1 | Opens in the middle |
| `wall`, `fence`, `sandbags` | 1 x 1 | Join the ones beside them. They stand on slopes too. Sandbags give COVER |
| `road` | 1 x 1 | ROAD tiles, on any slope one can walk. The only kind that may lie in front of a door |
| `bridge` | 1 x 1 | BRIDGE tiles from land to land, up to 12 of them. See below |

`buildSize(kind, turn)` gives `[w, h]`, and `BUILDABLE` lists the kinds.

| Option of `build` | Meaning |
|---|---|
| `turn` | Which way the front faces: 0 south, 1 west, 2 north, 3 east |
| `team` | 0 to 15, a color. `null` for none |
| `seed` | 0 is the standard model. Any other number is a variation, always the same one for the same number |
| `style` | `medieval`, `steam`, `victorian`, `salvaged`, `old`, `modern` or `future`. By era one of the last three if left out. In 3D the walls and roofs also follow the `era` of the map |
| `stage` | 0 to 1, how much of it is finished. 1 if left out |
| `to` | `[x, y]`, for `wall`, `fence`, `sandbags` and `road`: a line to there. Squares that are taken are skipped |

- `update(town, x, y, { stage, team, open, style, kind })` changes the building on that tile and returns its tiles for `world.redraw`. Use `stage` while it is being built, `team` when it is captured, `open` for a gate, and `style` or `kind` for an upgrade. Another `kind` has to block the same tiles and needs a walkable tile in front of its door. If not, nothing changes and the list is empty.
- `destroy(town, x, y, 'blast')` leaves a wreck, `'bulldoze'` takes the building or its wreck away and brings the old ground back.
- `town.placed` lists what stands there: `{ kind, x, y, w, h, turn, style, seed, team, stage, door, exit, open, ruined }`. `exit` is the tile in front of the door, where units can come out. Nothing can be built on it while the building stands. Units are up to your game, so check that none stands on the tiles first.
- A building half finished blocks the same tiles as a whole one. A gate opens, and a bridge can be crossed, once `stage` is 1.
- **Bridges:** `x, y` is any WATER or FORD tile. The bridge spans the water there by itself, north to south with `turn` 0 or 2 and west to east with 1 or 3. If there is no walkable land at both ends, or more than 12 tiles between them, nothing is built. A bridge that was built is not land. A hole in one of the map's own bridges is filled again, whatever its length. It is one entry in `town.placed`; `over` lists the tiles it covers. `destroy` takes all of it, in both ways, and brings the water back. There is no wreck. The basin of a harbor cannot be bridged.
- **Saving:** `record(town, log, 'build', x, y, kind, options)` makes a call and adds it to the list `log` if anything changed. It takes `'update'` and `'destroy'` as well. Save the list next to the options of the map. After loading, call `show3d` first, then `world.redraw(replay(town, log))`.
- **Closed off:** `isConnected(town, [x, y], [x, y])` says whether one can walk from one tile to another. It moves up, down, left and right over walkable tiles, and not over a cliff or the bank of a trench. Parked cars, units and the upper floor of a factory do not count.

## Player starts

`players` is a list of 16 `[x, y]` tiles (8 or 4 on open land, 2 to 8 there with `bases: 'large'`), player 1 first. Each is open ground reachable from the rest of the map, and each is placed as far as possible from those before it, so for an N-player game use the first N. `spawns.A` and `spawns.B` are still there for two-team games.
