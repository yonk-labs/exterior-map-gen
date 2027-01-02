---
name: exterior-map-gen
description: Use when a game needs a town, street, alley or battle map (RPG, tactics, brawler), when reading a town JSON export, or when changing the exterior map generator - adding an era, art style, setting, vehicle or building shape, or fixing its 2D, 3D or walk views.
---

# Exterior map generator

Seeded town maps with a 2D map, tactical line of sight and a textured three.js view with walk mode. Plain HTML and JavaScript, no build.
Live: https://yonk.dev/exterior-map-gen/ · Source: https://github.com/yonk-labs/exterior-map-gen (`AGENTS.md` first, then `docs/BUILDING-BOOK.md`, `docs/GUIDE.md`, `docs/MAP-FORMAT.md`, `docs/DEVELOPERS.md`).
Exteriors only: building interiors are a separate project.

## Use a map in a game

```js
const { generate, lineOfSight, T, WALKABLE } = require('./public/town.js'); // no dependencies
const town = generate({ seed: 7, era: 'japan', setting: 'alley', civic: 'auto' });
// town.tiles[row][col], town.buildings (with door), town.spawns.A / .B, town.players (16 [x, y] starts)
```

The same options give the same map, so save the options, not the tiles. **Export JSON** on the page gives the same data.

| Option | Values |
|---|---|
| `era` | `medieval castle japan west victorian fifties nineties modern future`, `renaissance country american` (small villages on a winding mud lane: 1600 thatch, 1800s slate and plaster, or 1800s logs and clapboard, best in `rural` and `town`), `colonial` (New York in the 1700s: gabled houses side by side; `water: 'coast'` adds a wharf with a ship, and ships can be boarded, also in `harbor`), `newyork` (1900: tenements with fire escapes, wall to wall, best in `city`, `downtown` and `street`) |
| drawn eras | `comic` (1970s city), `comicmedieval comicrenaissance comiccountry comicamerican comiccolonial comicnewyork comicjapan comicfuture`, `toon` (modern cartoon), `cel` (1980s Saturday-morning), `mainstreet` (1950s Maple Falls) |
| `setting` | `rural town downtown city`, `street alley` (long battle maps, A west, B east), `battlefield` (trenches, towers, sandbags, ruins and open pillboxes), `forest jungle` (trails, huts, caves and outcrops), `openland` (blank natural map for strategy, survival and city building), `fortress siege` (star fort, or with `fort: 'castle'` a stone castle `'stockade'` a frontier fort of logs, `'shiro'` a Japanese castle or `'gunfort'` a fort of brick, concrete or plates, on the whole map, or on at most a third with open country for the attackers; A attacks, B defends, walls can be breached), `camp base` (military compounds, A south, B inside), `harbor` (coastal dockyard), `industrial` (factory complex), `factory` (indoor hall with catwalks) |
| `type` | `village crossroads walled` (page label: Layout) |
| `warehouses` | `true` to open industrial production halls and large warehouses, off by default. Use `warehouses=1` in a link |
| `terrain` | `woodland desert jungle` (camp, base, battlefield, harbor, industrial and openland, which also has `alien`) |
| `hills` | `plateaus rolling hilly` (openland) |
| `bases` | `normal large`: room to build around each start (openland) |
| `flooding` | `dry mixed wet` (battlefield trench water) |
| `water` | `none river canals lake coast`; `none moat` for forts |
| `outskirts` | `none narrow medium wide`: 0, 16, 30 or 48 squares of open country on each side of a `rural town downtown city harbor industrial camp base fortress` map, for an army that marches on it. `town.core` is the rectangle of the town or the base |
| `size`, `density`, `condition` | `small standard large huge massive` (50, 100, 150, 200 and 300% of the area; openland also `giant vast`), `low medium high`, `intact wartorn` |

Every option also works in a link: `?era=cel&setting=alley&view=3d&walk=1&wonky=1&players=8&quality=low&grid=hex`.
`wonky=1` is the exaggerated cartoon buildings; it changes only the 3D drawing.

To blow up or bulldoze anything: `destroy(town, x, y, 'blast' | 'bulldoze')` returns the changed squares. See "Destroying things" in `docs/MAP-FORMAT.md`. In 3D, `await world.redraw(squares)` redraws only the blocks that were hit, on every map; `world.redraw(squares, true)` also shows them falling apart. On the page, `hit=blast` or `hit=bulldoze` does it with a click.

To place a building: `canBuild(town, x, y, kind, turn)`, then `build(town, x, y, kind, { turn, team, seed, style, stage })` and `world.redraw(squares)`. Kinds: `barracks tent command motorpool factory refinery lab power warehouse foundry workshop armory house school clinic food turret tower keep gate wall fence sandbags road bridge` (a `bridge` starts from any water square and spans it by itself; `tower` has cannons, `keep` is a castle; `style: 'old'` makes both stone in any era). Buildings take the walls and roofs of the map's era. Styles are whole sets: `medieval steam victorian salvaged old modern future`. `update(town, x, y, { stage, team, open, style, kind })` changes one: a new `style` upgrades it where it stands (foundry: blacksmith, iron mill, iron foundry, steel mill), a new `kind` needs the same size. Recipes for construction over time, damage, gates, a computer player's base and saved games are in `docs/BUILDING-BOOK.md`; the full contract and what goes wrong in `AGENTS.md`.

## Change it

| Task | Where |
|---|---|
| Layout rules, tiles, spawns | `public/town.js`; streets and alleys are `corridor()` |
| Building styles | `public/templates.js` (`HOUSES`, `TEMPLATES`) |
| Drawn art style | `DRAWN` and `BASE` in `town.js`, `SWAPS` in `view3d.js`, `LOOKS` in `ink.js`, `THEMES` and `comicFills` in `index.html` |
| Drawn tiles | 2x2 atlas in `art-src/raw/<folder>/`, name it in `tools/make_comic_tiles.py`, add its size to `SCALE` |
| Indoor factory and stairs | `factoryMap()` in `public/town.js`, `public/factory.js` and `public/walk.js` |
| Industrial complex and cargo yards | `industrialMap()` and `freightYard()` in `public/town.js` and `public/industrial.js` |
| Harbor | `harborMap()` in `public/town.js` and `public/harbor.js` |
| Forest and Jungle | `wildernessMap()` in `public/town.js` with `public/wilderness.js` |
| Open land | `openMap()` in `public/town.js` with `public/openland.js` |
| Star forts and castles | `fortMap()`, `starPlan()`, `castlePlan()`, `fortAt()` and `breach()` in `public/town.js` with `public/fort.js` |
| Buildings a game places | `BUILDABLE` and `build()` in `public/town.js`, `KINDS` in `public/buildings.js`, preview in `public/buildings.html` |
| Open battlefield | `battlefieldMap()` and `groundHeight()` in `public/town.js` with `public/battlefield.js` |
| Military compounds | `militaryMap()` in `public/town.js` with `public/military.js` and `public/terrain.js` |
| Alley props | `public/alley.js` |
| Town wall of an era (`type: 'walled'`) | `TOWN_WALLS` in `public/scenery.js` |
| Village eras | `village`, `house`, `sizes`, `storeys` in `ERAS` (`public/town.js`), `period` and `mud` in `TEMPLATES`, drawing in `public/period.js` |
| Exaggeration | `public/wonky.js` |
| Vehicles, vehicle era mix | `tools/`, then `PROPS` and `VEHICLES` in `view3d.js` |

To add a drawn style, copy every line that mentions `toon` in those files and adjust it; each table is keyed by era id.
Drawn variants use `baseEra(town.era)` for layout rules. Main Street also overrides the 1950s landmark names, building template and traffic. Its shop art, street decorations, vehicle paint and cottage details live in `public/shopart.js`, `public/mainstreet.js`, `public/outdoor.js` and `public/elm.js`. Large and Huge Modern and 1990s maps can include `town.parks`, drawn by `public/sports.js`.

## Verify

`node tools/test_fast.js` runs all tests in 3 to 7 minutes: run it in the background. `node tools/test_fast.js "Placing buildings"` runs only the check with those words in its comment.
It cannot judge looks. For any visual change, serve `public/` and screenshot the overview, street level (`walk=1`) and the flat map,
then look at them.

## Traps already hit

| Trap | Rule |
|---|---|
| A new drawn-tile prefix 404s on `normal.jpg` and 3D dies | `setup()` must skip it: drawn tiles are colour only |
| Page element id equal to a script's global (`wonky`) | The script wins; give them different names |
| New random call in `town.js` | Every existing seed changes; add at the end or use a separate stream |
| Bending or moving walls | Keep the ground line still: walk collision and doors use the tile grid |
| War damage in streets and alleys | Only front walls may fall, or a long shot opens |
| Era names in regexes (`/fifties|modern|.../`) | A new era must be added, or pass the base era in |
