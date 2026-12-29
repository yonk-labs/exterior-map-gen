# Exported map format

**Export JSON** saves one town. You can also generate maps in Node, with no dependencies:

```js
const { generate, lineOfSight, T, WALKABLE } = require('./public/town.js');
const town = generate({ seed: 7, era: 'victorian', setting: 'town', civic: 'auto' });
```

`generate` options and defaults: `seed` 7, `era` `'medieval'`, `density` `'medium'`, `type` `'village'`, `setting` `'town'`, `water` `'none'`,
`size` `'standard'`, `condition` `'intact'`, `civic` `[]`, `neighborhoods` `true`, `vehicles` `1` (share of cover to keep, 0 to 1).
Note that `civic` is empty by default here, while the web page defaults to `'auto'`.

`era` also takes the drawn styles `comic comicmedieval comicjapan comicfuture toon cel mainstreet`. The comic variants use the layout of their named era. `cel` copies `comic` and `toon` copies `modern`.

`mainstreet` uses the same tiles, footprints, doors, and spawn points as `fifties` for the same options. The five primary landmarks are Rita's Diner, Bijou Theater, WFM Radio, Pharmacy and General Store. Available lots without fenced yards can become additional destinations, starting with the Library, Skyview Drive-In, Gus's Gas, Maple Falls High and Wonder Wheel, in that order. Each exports its sign name in `name` with `landmark: true`. The maximum is 1 extra in rural maps, 9 in towns, 16 downtown or in a city, 25 on a street and 5 in an alley. The available names are in `ERAS.mainstreet.destinations`. Skyview and Wonder Wheel keep the original building footprint and door as the fenced boundary and gate. Their outdoor scenery, cottage details and car paint are derived at render time and add no JSON fields.

`players` is a list of 16 `[x, y]` start tiles. `setting` `street` and `alley` give long maps fought from one end to the other.

## Fields

| Field | Meaning |
|---|---|
| `seed`, `era`, `density`, `type`, `setting`, `water`, `size`, `condition` | The settings used |
| `width`, `height` | Map size in tiles |
| `tiles` | `tiles[row][column]`, a tile id |
| `tileNames` | Names in id order (export only) |
| `buildings` | List, below |
| `spawns` | `{ A: [[x, y] x4], B: [[x, y] x4] }` |
| `parks` | On Large and Huge Modern and 1990s maps outside Street and Alley, an array of up to two `{kind, x, y, w, h}` rectangles on grass. Each `kind` is `basketball` or `baseball`. The array may be empty. |
| `lot` | `{ x, y, w, h }` of the car park, or `null` |

## Tiles

| Id | Name | Walkable | Blocks sight |
|---|---|---|---|
| 0 | GRASS | yes | |
| 1 | ROAD | yes | |
| 2 | PATH | yes | |
| 3 | FLOOR | yes | |
| 4 | WALL | | yes |
| 5 | DOOR | yes | yes (counts as closed) |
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

`COVER` is a barrel, cart or vehicle. In 3D, vehicles are longer than one tile and walk mode stops you at the whole body; the tile data marks only the middle tile.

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
