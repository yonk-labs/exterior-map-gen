# Town generator: user guide

Makes town maps for RPGs and tactical games. The same settings and seed always give the same town.

![A walled medieval town with a river](images/overview.jpg)

## Start it

```sh
python3 -m http.server 8077 --directory public
```

Open `http://localhost:8077`. To reach it from other devices, add `--bind <this machine's LAN address>`.
The 2D map also works by opening `public/index.html` directly. The 3D view needs a web server. Nothing is loaded from the internet, so it works offline.

## Quick start

1. Choose an **Era** and a **Setting**.
2. Press **New town** until you like the layout.
3. Set **View** to *3D* and tick **Walk** to stroll through it.
4. Press **Export JSON** to use the map in your game.

## Controls

| Control | Choices | What it changes |
|---|---|---|
| Setting | Rural, Town, Downtown, Big city, Street, Alley, Military camp (FOB), Military base, Open battlefield, Forest, Jungle, Open land, Fort or castle (whole map), Fort or castle under siege, Harbor / Dockyard, Industrial complex, Indoor factory | Rural and Town scatter buildings around winding roads. Downtown and Big city use a street grid, with taller buildings |
| Warehouses open | Off (default), On | Industrial complex only. Opens bays in production halls and larger warehouses |
| Hills | Plateaus (default), Rolling, Hilly | Open land only. The shape of the ground |
| Terrain | Woodland, Desert, Jungle, and Alien on open land | Surroundings for camps, bases, battlefields, harbors, industrial complexes and open land |
| Water | None, River, Canals, Lake, Coast | Roads that cross water become bridges. A fort or castle has None or Moat |
| Trenches | Dry, South flooded, Both flooded | Choose shallow water in the battlefield trenches independently of rivers and lakes |
| Tree density | Low, Medium, High | Changes how thickly trees grow in Forest, Jungle and Open land |
| Size | Small (50%), Standard, Large (150%), Huge (200%), Massive (300%), and on open land Giant (144 x 104) and Vast (204 x 147) | Map area. Standard is 72 x 52 tiles |
| Open country | None, Narrow, Medium, Wide | 16, 30 or 48 squares of fields and open ground on every side of a village, town, city, harbor, industrial complex, camp, base, or a fort or castle that fills the map. See [Open country round a town](#open-country-round-a-town) |
| Players | Off, 1 to 16 | Numbered start points, on the maps and in 3D |
| Era | Medieval, Renaissance village (1600), Country village (1800s), American village (1800s), Colonial port (1700s), Old New York (1900), Castle, Feudal Japan, American West, Victorian, 1950s, Main Street (1950s), 1990s, Modern, Comic (1970s city), Comic (medieval), Comic (Renaissance village), Comic (country village), Comic (American village), Comic (colonial port), Comic (Old New York), Comic (feudal Japan), Comic (future), Toon (modern city), Cel (1980s city), Future | Buildings, names, vehicles, fields and ground |
| Population | Low, Medium, High | How many buildings; High adds a floor |
| Layout | Standard, Crossroads, Walled | Road shape, or a town wall with gates, built the way of the era. Castle towns are always walled |
| Seed | any number | Which town you get |
| Neighborhoods | on, off | Houses in fenced yards: side streets in rural and town maps, outer blocks downtown and in the city |
| Civic | Auto, or Church, Courthouse, Police, Fire | See below |
| Condition | Intact, War-torn | Ruins, broken walls, craters, rubble |
| Vehicles | All, Half, 10% | How many vehicles, carts and barrels. Station vehicles always stay. Streets, war damage and player starts stay the same |
| Grid | Off, Squares, Hexes | Numbered cells |
| View | Map, Tactical, 3D | |
| Click | Off, Blows up, Bulldozes, Upgrades a building, and everything you can build | See [Blowing things up](#blowing-things-up) |
| Overlay | Off, Noir | Changes the rendering of any era without changing the map |
| Light (3D) | Day, Sunset, Night, Thunderstorm | Thunderstorm includes an optional lightning effect |
| Quality (3D) | Auto, High, Medium, Low | See below |
| Grass & flowers (3D) | Auto, Lush (PBR), Simple, Off | See below |
| Roofs (3D) | on, off | Off shows the floor plans |
| Walk (3D) | on, off | Street-level view |

### Noir and thunderstorm lighting

Choose **Overlay → Noir** in Map, Tactical or 3D. The look carries over into Walk mode. **Classic** uses black, white and crimson. **Steel** adds gray for midtones. **Neon** adds cyan and **Pulp** adds mustard yellow. Select **Custom** to pick a fourth color. **Halftone** and **Film grain** change the pattern of dots while keeping the same inks.

| [Classic Noir at the docks](http://localhost:8077/?setting=harbor&era=modern&overlay=noir&view=3d&walk=1) | [Steel Noir in a storm](http://localhost:8077/?setting=harbor&era=modern&overlay=noir&palette=steel&light=storm&flashes=0&view=3d&walk=1) |
|---|---|
| ![A freighter in black, white and crimson](images/noir-classic.png) | ![Lightning illuminating the same quay](images/noir-storm.png) |

In 3D, choose **Light → Thunderstorm** for dark clouds, lit windows and occasional lightning. Clear **Lightning flashes** to keep the storm lighting steady. The browser's reduced motion preference also disables flashes. The example link above opens with flashes off.

In 2D, grid coordinates, player markers and tactical visibility are drawn over the printed map. Changing the overlay or lighting leaves the layout, movement, sight lines and exported JSON unchanged.

### Civic buildings

**Auto** decides per town, so not every place has everything. Untick it to choose.
Chances on Auto (lower on Small maps):

| Setting | Church | Courthouse | Police | Fire |
|---|---|---|---|---|
| Rural | 60% | 5% | 15% | 20% |
| Town | 55% | 35% | 60% | 50% |
| Downtown | 45% | 60% | 80% | 70% |
| Big city | 80% | 80% | 95% | 90% |

Names follow the era: the police station is a *Jail* in the West, a *Guardhouse* in a castle town and *Security* in the future.

## Harbor / Dockyard

Choose **Harbor / Dockyard** to generate a working waterfront. **Size** sets the number of piers from three to six. **Population** controls how many buildings and cargo stacks line the quay. **Vessels** adjusts how many berths are occupied. The harbor always uses a coast, so the Water selector is hidden.

| [Modern dockyard](http://localhost:8077/?setting=harbor&era=modern&view=3d) | [Medieval harbor](http://localhost:8077/?setting=harbor&era=medieval&view=3d) |
|---|---|
| ![Freighters, tugs and cranes along the quay](images/harbor-modern.jpg) | ![Sailing ships and timber piers near the lighthouse](images/harbor-medieval.jpg) |

For a container maze, try [Modern at High population](http://localhost:8077/?setting=harbor&era=modern&density=high). The yellow lanes lead from the waterfront road to the piers. Follow them for a direct route or cut through the stacked cargo. Single loads stop movement. Double stacks also block tactical sight lines. Earlier harbors use timber cranes, crates and barrels.

**Walk** starts by the first numbered pier. Explore the docks on foot, including the lighthouse platform. The ships are scenery on the water, except in the [Colonial port](#things-you-will-see): there a gangway leads on board. Team A and team B start at opposite ends of the waterfront road. **Crossroads** widens the road inland and **Walled** encloses the landward side.

## Industrial complex

Choose [Industrial complex](http://localhost:8077/?setting=industrial&era=modern&view=3d) for a landlocked factory district. Team A starts at the west gate and team B at the east. Follow the overhead pipes from the tank farm to the foundry, or cross the main road to the freight yard between the warehouses.

![Factory halls, storage tanks and a gantry crane over the freight yard](images/industrial.jpg)

**Population** controls cargo density. **Vehicles** controls the trucks at the loading docks. Older eras use carts, wooden vats and stacks of crates. **Crossroads** adds north and south exits. **Walled** replaces the fence with a solid perimeter. **Terrain** changes the surroundings. The complex has no waterways.

Check **Warehouses open** to [walk into the production halls and larger warehouses](http://localhost:8077/?setting=industrial&warehouses=1&era=modern&view=3d&walk=1). Follow the yellow lane through either raised shutter to reach the opposite yard. In taller halls, stairs along the side walls lead to a catwalk above the lane. Leave **Roofs** on to see the high ceiling and lights, or turn it off for a cutaway.

![A view through the open foundry from the road](images/industrial-open.jpg)

## Indoor factory

Open [Indoor factory in Walk mode](http://localhost:8077/?setting=factory&era=modern&view=3d&walk=1). Hold **W** to climb the stairs straight ahead. Turn right at the landing and drag down to look over the railing at the presses. The center bridge crosses the loading lane. Take the stairs at the opposite corner back to the floor.

| View from the catwalk | Open loading bay |
|---|---|
| ![The production lines below the catwalk](images/factory-catwalk.jpg) | ![A raised garage door opens onto the loading yard](images/factory-bay.jpg) |

Follow the yellow lines under the bridge to walk out through either raised garage door. **Machinery** changes how densely the floor is packed. The overhead view cuts away the roof. In Walk, **Ceiling** shows or hides the roof and its fixtures. On the 2D map, arrows point uphill and yellow rails outline the elevated route. Tactical sight lines use the ground floor.

## Forest and Jungle

Choose [Forest](http://localhost:8077/?setting=forest&view=3d&walk=1) for pine woods and timber huts or [Jungle](http://localhost:8077/?setting=jungle&view=3d&walk=1) for palms, vines and thatch. Each map has three open huts and two caves. Walk starts just outside the Trail hut. Follow either side trail through the rocks to a cave, then walk through to the path on the other side. The middle trail bypasses both caves.

Turn off **Roofs & cave ceilings** to see the rooms from above. **Tree density** changes the vegetation while keeping the same routes and landmarks for your seed. Trees and rock outcrops block movement and tactical sight.

## Open land

A blank natural map for a strategy, survival or city-building game: no buildings and no roads, just ground, trees, rocks and water. [Open one](http://localhost:8077/?setting=openland&water=river&view=3d), or [an alien one](http://localhost:8077/?setting=openland&terrain=alien&water=lake&hills=hilly&view=3d).

| ![Forest plateaus with a river and shallow crossings](images/open-land.jpg) | ![Violet ground, giant mushrooms, crystals and a ringed planet](images/alien-land.jpg) |
|---|---|

| Hills | What you get | Good for |
|---|---|---|
| Plateaus | Flat levels with cliffs between them, joined by wide ramps | Strategy and city building |
| Rolling | Gentle slopes, walkable everywhere | Survival, scenery |
| Hilly | Tall and steep, with cliffs on the worst slopes and passes between | Defending high ground |

- **Water** is a river, a lake or a coast. The pale parts are shallow, and you can wade through them.
- **Starts:** 8, or 4 on Small. Each has flat, clear ground with trees and rocks nearby, and you can walk from any start to any other.
- **Alien** has giant mushrooms for trees and crystals and stone columns for rocks. At night the water, crystals and mushrooms glow.
- Vast is about 30,000 squares. On a slow computer use Medium or Low quality for it.

**In your own game** you can build on this land and blow things up. `canBuild` says whether a building fits on a spot, and `destroy` removes one tree, one rock or a whole building. `destroy` works on towns and the other maps as well. To try it here, see [Blowing things up](#blowing-things-up). See [Destroying things](MAP-FORMAT.md#destroying-things) for the calls and [Blocks](DEVELOPERS.md#blocks-redrawing-only-what-was-hit) for how the 3D view keeps up.

## Open country round a town

![A walled town with open country round it](images/outskirts.jpg)

For a squad or an army that marches on a village, town or city, a harbor, an industrial complex, or a military camp or base. Try [a walled town](http://localhost:8077/?era=medieval&setting=town&type=walled&outskirts=medium&seed=5&view=3d&walk=1) or [a military base](http://localhost:8077/?era=modern&setting=base&outskirts=medium&seed=3&view=3d&walk=1).

- **Open country** sets how much there is on each side: Narrow is 16 squares, Medium 30 and Wide 48. The town or castle in the middle is the same one as without.
- The ground is flat, with fields, copses, and boulders, hay and fallen trunks as low cover. Roads and rivers run through it to the edge of the map. War-torn adds craters.
- Walk starts where the attackers do, on the road at the west edge, looking at the town. The defenders are in the middle of the town, where the attackers cannot see them yet.
- With **Players**, odd numbers start out in the country and even numbers in the town.
- A camp or a base is attacked from the south, where its gate is. With Water set to Coast its sea is in the north.
- **Terrain** counts for the country too: a desert has rocks and cactus instead of fields, and a jungle has many more trees.
- Population also sets how many fields there are.

## Castles and star forts

There are two settings, in all eras, sizes and terrains. In **Fort or castle under siege** it takes at most a third of the map, at one end, and the attackers start on the road, far out in the open. In **Fort or castle (whole map)** it fills the map.

**Fort** picks the kind. By era gives the Medieval and Castle eras a castle, the American village, American West and Colonial port a frontier fort of logs, Feudal Japan a Japanese castle, the Renaissance a star fort, and all others a gun fort. Any era can have any of the five. **Gate open** opens and shuts the gate. The ditch is dry unless Water is set to Moat. A frontier fort has no ditch without it.

### Castles

![A stone castle with a moat and a drawbridge](images/fort-castle.jpg)

High walls with a walk on top, round towers, a gatehouse with a portcullis and a drawbridge, and a great tower in the yard. Large castles have a second, higher ring of walls inside the first, and its gate is not in line with the outer one.

- [Castle under siege](http://localhost:8077/?era=medieval&setting=siege&fort=castle&view=3d)
- [Castle (whole map), with a moat](http://localhost:8077/?era=castle&setting=fortress&fort=castle&water=moat&view=3d)

**Defending.** Stairs inside lead up to the walls. The walk goes all the way round: up a few steps and through the round towers, and through the two roofed gate towers with the floor over the gate between them. From up there one sees the field from about seven squares away, and hardly anything of the foot of the wall. The guns on the towers are low cover: ballistas in the Medieval, Castle and Feudal Japan eras, cannons in all later ones. Shut the gate and the drawbridge goes up with it.

**Attacking.** Blow up the gate, or click a wall to bring down a piece of it. A tower falls as a whole, and a fallen gate tower takes the gate with it. What falls is a heap that one can climb, and in a moat it fills a ford. A breach can cut a stretch of the walk off from its stairs.

### Frontier forts

![A frontier fort of logs in a clearing](images/fort-stockade.jpg)

The wooden forts of the American Revolution and of the West. A wall of pointed logs with a plank walk on posts behind it, square blockhouses whose upper floor juts out, and a blockhouse over the gate. Inside are log barracks, a trading post, stables and a smithy round a parade ground with a flag.

- [Frontier fort under siege](http://localhost:8077/?era=american&setting=siege&fort=stockade&view=3d)
- [In the American West](http://localhost:8077/?era=west&setting=siege&fort=stockade&terrain=desert&view=3d)
- [Frontier fort (whole map)](http://localhost:8077/?era=colonial&setting=fortress&fort=stockade&view=3d)

The walls are half as high as those of a castle. One walks all the way round them too, through the blockhouses, where the cannons stand behind loopholes. Uncheck **Roofs** to look into them. A blast leaves a heap of broken logs.

### Open land round a fort

![A castle with two rings of walls in open country](images/fort-country.jpg)

With **Fort or castle (whole map)**, **Open country** keeps the same fort for the same seed and lays 16, 30 or 48 squares of land on every side of it: hills, woods, rocks, a road up to the gate, and level places where the attackers can build their camps. They start out there, out of sight of the defenders.

- [Castle with land all round](http://localhost:8077/?era=medieval&setting=fortress&fort=castle&outskirts=medium&seed=2&view=3d)
- [The same castle without](http://localhost:8077/?era=medieval&setting=fortress&fort=castle&seed=2&view=3d)
- [The attackers' view](http://localhost:8077/?era=medieval&setting=fortress&fort=castle&outskirts=medium&seed=2&view=3d&walk=1)

### Japanese castles

![A Japanese castle with white turrets on high stone walls, and its great tower](images/fort-japan.jpg)

High walls of fitted stone that lean back in a curve, a low white wall under tiles on top, square turrets with curved roofs, and a great tower of three or four tiers with golden fish on its ridge. Inside are a palace, a guard house, a teahouse, stables and rice stores.

- [Japanese castle under siege](http://localhost:8077/?era=japan&setting=siege&fort=shiro&view=3d)
- [Japanese castle (whole map), with a moat](http://localhost:8077/?era=japan&setting=fortress&fort=shiro&water=moat&size=large&view=3d)

One walks all the way round the walls, through the turrets and the long room over the gate, and fires through the barred windows. Large castles have a second ring of walls inside the first.

### Gun forts

![A brick gun fort with two rows of gun rooms](images/fort-gun.jpg)

The coast forts of the 1800s, and what came after them. A thick wall with a broad walk on top goes round a parade ground with a flag. Guns stand on the wall, and there are lookouts at the corners. The era sets how it is built:

| Eras | Fort |
|---|---|
| Country, Victorian, Old New York, and all earlier ones | Two rows of vaulted gun rooms in brick or stone, iron cannons, sentry boxes, an arched gate |
| 1950s, Main Street, 1990s, 1970s comic, Modern, Toon, Cel | Concrete with firing slits under hoods, shielded guns, watchtowers, steel doors |
| Future | White plates with bands of light, energy guns, sensor masts, a gate of energy |

- [Brick gun fort under siege](http://localhost:8077/?era=victorian&setting=siege&fort=gunfort&view=3d)
- [Concrete stronghold](http://localhost:8077/?era=modern&setting=siege&fort=gunfort&view=3d)
- [Plated fort](http://localhost:8077/?era=future&setting=siege&fort=gunfort&seed=5&view=3d)
- [Gun fort (whole map), with a moat](http://localhost:8077/?era=newyork&setting=fortress&fort=gunfort&water=moat&size=large&view=3d)

![A concrete stronghold with watchtowers](images/fort-concrete.jpg)

Stairs lead up to the walk, which goes all the way round and over the gate. The gun rooms inside the wall are only for show: nobody can go in. A blast brings down the wall from front to back and leaves a heap that one can climb.

![A plated fort of the future](images/fort-plated.jpg)

### Star forts

![A brick star fort with a dry ditch](images/star-fort.jpg)

A fort of the gunpowder age: low thick walls with pointed bastions, so that the guns cover every foot of the wall.

- [Star fort under siege](http://localhost:8077/?era=renaissance&setting=siege&view=3d)
- [Star fort (whole map)](http://localhost:8077/?era=colonial&setting=fortress&view=3d)

The walls are brick, stone, adobe, concrete or metal, depending on the era. The yard is paved and packed with buildings. Density sets how many there are.

**Defending.** The steps inside lead up to the wall walk. From there one looks over the parapet at the field, but not at the foot of the wall right below. The guns behind the parapet are low cover. The ports lower down in the wall are only for show: nobody can stand behind them.

**Attacking.** There are two ways in. The gate is one, if it is open or blown up. The other is a breach: set **Click** to Blows up and click a wall. It falls into a slope of rubble that one can climb, and in a moat it also fills a ford. War-torn forts have one to three breaches already.

A walled town (Layout: Walled) is something else: a town with a wall round it.

## Blowing things up

Set **Click** to **Blows up** or **Bulldozes**, then click a building, a tree, a car or the ground. It works in Map, Tactical and 3D, also while you walk, and on every map except the indoor factory. [Try it on a battlefield](http://localhost:8077/?setting=battlefield&view=3d&hit=blast).

![A pillbox before, during and after a blast](images/collapse.jpg)

- In 3D the building comes apart where it stood. A blast throws the pieces outwards, and a bulldozer lets them drop. Trees tip over and cars are thrown into the air.
- A pillbox leaves a wreck: broken walls, roof slabs over a crater and, for about half of them, a column of smoke. You can walk through it. Other buildings leave flat rubble.
- Dragging still turns the view, and the camera stays where it is.
- The damage is not part of the seed. Any change to the map's settings, or a new seed, builds the map whole again. **Export JSON** saves it as you see it.
- If your system asks for reduced motion, the pieces are left out and only the result is shown.

## Building your own base

Set **Click** to one of the **Builds** entries and click the ground. It works in Map, Tactical and 3D, also while you walk, on every map with open grass. [Start with a barracks](http://localhost:8077/?setting=openland&bases=large&view=3d&hit=barracks).

![A walled base with a lab, command post, power plant, refinery, factory, motor pool, barracks, tents, turrets and a gate](images/own-base.jpg)

| Group | What you can build |
|---|---|
| Base | Barracks, tent, command post, motor pool |
| Industry | Factory, foundry, workshop, warehouse, refinery, science lab, power plant |
| Town | House, school, clinic, food store, armory |
| Defenses | Turret, wall, gate, fence, sandbags |
| Ways | Road, bridge |
| Castle | Castle keep, cannon tower. With **Style** on **Old** or **Medieval**, walls and gates are of the same stone |

![A stone castle: a keep with round corner towers, walls, a gate and four cannon towers](images/castle.jpg)

- **R** or **Turn** turns the next one. **Team** sets its color. With **Each one different** off you get the standard model every time.
- If it does not fit under the pointer it goes to the nearest spot within three squares. It needs level, empty ground and a way to its door.
- **Walls, fences and sandbags:** click where the line starts, then Shift-click where it ends. They join up by themselves. With **gate** chosen, click a gate to open or close it.
- **Roads and bridges:** draw a road the same way. For a bridge, click on the water: it goes across by itself if both banks are open and at most 12 squares apart. **R** turns it. If it is blown up, click there again to build a new one.
- Buildings look like the houses of the map's **Era**, with their name over the door. **Style** sets the trade yourself, from a forge to a blast furnace: **Medieval**, **Steam**, **Victorian**, **Salvaged**, **Modern**, **Futuristic** or **Old**. [See them all](BUILDING-BOOK.md#what-you-can-build).
- **Upgrades:** set **Click** to **Upgrades a building** and click one that you built. A blacksmith becomes an iron mill, then an iron foundry, a steel mill and a smelter. With a **Style** chosen it goes straight to that one.
- On open land, set **Start areas** to **Large** for more level room around each start. Of one building of each of the twenty kinds, about nine then fit near a start, and about five without it. There are 2 starts on Small, up to 4 on Standard and up to 8 on the larger sizes.
- To remove one, set **Click** to **Bulldozes**. **Blows up** leaves a wreck.

The [building preview](http://localhost:8077/buildings.html) shows a building in every era, style, color, direction and stage. Set **Style** to **Side by side** to compare them, or **Building** to **All of them** for a whole set.

**In your own game** the calls are `canBuild`, `build` and `update`. The [building book](BUILDING-BOOK.md) has a picture of every building and code to copy.

## Open battlefield

[Walk onto the battlefield](http://localhost:8077/?setting=battlefield&view=3d&walk=1) or choose **Open battlefield** under **Setting**. Pick Woodland, Desert or Jungle. Increasing **Damage** adds more ruins and shell holes. Each side has one to three pillboxes and one to three towers, set by the seed. Both sides get the same number, and larger maps have more: one or two of each on Small, one to three on Standard, two or three on Large and Huge.

In **3D**, turn on **Walk**. You start facing the rear door of Pillbox A. Walk straight in and look through the firing slit. All pillboxes stay open with their roofs on. Turn off **Pillbox roofs** to inspect the floor plans from above.

Walk up to a trench side, face across it and press **Space** or tap **Jump** to jump in or out. When moving, jump follows your direction of travel. The ramps at either end and in the middle still work.

**Water** adds a river, canals, lake or coast. Use the bridges to cross rivers or canals. **Trenches** separately controls shallow water. Choose **South flooded** for one wet and one dry trench line, or **Both flooded** to wade through both. [Try a river and one flooded trench](http://localhost:8077/?setting=battlefield&water=river&flooding=mixed&view=3d).

Walk up the rear stairs of any observation tower for a view above the sandbags. Use the same stairs to descend. Contours mark hills on the map. In **Tactical**, hover over a tower, a trench floor or a pillbox interior to compare sight lines. A sentry sees the trench below from any square of the deck.

## Military camps and bases

Choose **Military camp (FOB)** for a small outpost with tents, barracks and dirt roads. **Military base** fills more of the same map with permanent quarters, headquarters and a gatehouse. Team A and Walk start on the southern approach. Team B holds the central junction.

| [Modern camp](http://localhost:8077/?setting=camp&era=modern&seed=7&view=3d) | [Modern base](http://localhost:8077/?setting=base&era=modern&seed=7&view=3d) |
|---|---|
| ![Sandbags, tents and supply trucks](images/military-camp.jpg) | ![Concrete walls, helipad, gun range and motor pool](images/military-base.jpg) |

Use **Terrain** to change the surroundings in any era. **Woodland** is the default. **Desert** opens long sight lines across sandy ground dotted with cacti and rock outcrops. **Jungle** adds dense palms, broadleaf trees and undergrowth. Keep the seed and other options fixed to play the same compound with different cover.

| [Desert camp](http://localhost:8077/?setting=camp&terrain=desert&era=modern&seed=7&view=3d) | [Jungle base](http://localhost:8077/?setting=base&terrain=jungle&era=modern&seed=7&view=3d) |
|---|---|
| ![Canvas tents and sandstone outcrops](images/desert-camp.jpg) | ![Dense palms around the fenced base](images/jungle-base.jpg) |

From the 1950s on, camps use sandbags and bases have concrete walls with an outer chain-link fence. Both include a helipad and a motor pool. Earlier eras have carts, stables and timber or stone defenses. Medieval and feudal Japanese troops practice archery.

**Standard** has a single gate. **Crossroads** adds side entrances. **Walled** adds staggered barriers behind the gate. **Population** changes how many quarters fit inside. **Vehicles** thins the parked fleet and leaves the defenses and range targets in place. These settings skip civilian neighborhoods and civic buildings.

## Street and alley battles

Long narrow maps to fight through from one end to the other: team A starts at the west end, team B at the east. A **street** is 6 tiles wide with sidewalks; an **alley** is 4 wide. The corridor bends every dozen or so tiles, so nobody can shoot its whole length and the teams never see each other at the start, and the back yards are fenced off. **Size** changes the length. **River**, **Canals** and **Lake** become bridges to fight over, and **Coast** adds a waterfront. **Layout: Crossroads** adds a cross street. In **War-torn** maps only front walls fall. **Walk** starts at team A's end.

Alleys are dressed for their era: dumpsters, trash cans, bags, cardboard, recycling bins (1970s on), drain pipes and fire escapes in the 1950s to modern cities; barrels, crates, sacks, firewood and washing lines in older ones; lanterns in Feudal Japan. The big pieces in the way are cover and block movement. The rubbish along the walls is scenery you can walk through.

## Views

**Map** is the plain top-down plan.

**Tactical** adds two spawn areas (A and B). Hover a tile to darken everything it cannot see, up to 14 tiles away.
Walls, doors, trees and town walls block sight. Fences, water, parked vehicles and other cover do not.

![Tactical view of a Victorian downtown](images/tactical.jpg)

**3D**: drag to orbit, scroll to zoom, right-drag to pan.

## Quality

| Level | What you give up |
|---|---|
| High | Nothing |
| Medium | Lighter vehicle models, flat textures (no bumps or shine), softer shadows, slightly softer picture |
| Low | All of Medium's, plus no shadows, no grass plants (unless you choose them), no window sills or shutters, simpler trees |

**Auto** is Low on touch devices and High elsewhere. On a Huge modern big city, High draws about 605,000 triangles. The heaviest map, a Massive (300%) Old New York city, has about 913,000 on High and 468,000 on Low. Wide open country round that city brings it to about 2.4 million, so use Low or Medium for it on slower machines.
Setting **Vehicles** to 10% cuts more on top of any level.

**Grass & flowers** can be chosen on its own. **Lush** has curved grass clumps and flowers with PBR textures, thinning out with distance.
**Simple** has plain grass blades, and **Off** leaves the ground texture only. **Auto** follows Quality: Lush on High, Simple on Medium, Off on Low.

## Walk mode

| Key | Action |
|---|---|
| W A S D, or up/down arrows | Move |
| Left/right arrows, or drag | Turn and look |
| Shift | Run |
| Space | Jump into or out of a battlefield trench |
| Esc | Back to the overhead view |

- Walls, water, trees, fences, cover and vehicles stop you.
- With **Roofs** on, intact buildings are closed except for wilderness huts, caves, pillboxes, the indoor factory and halls enabled by **Warehouses open**. With it off you can walk through doors and rooms. War-torn ruins are always open.
- On a touch screen the view goes full screen: push the stick (bottom left) to move, drag anywhere else to look, **Leave walk** to get out.
- A tile is about 2.3 m.

![Walking through a car park](images/walk.jpg)

## Grid coordinates

Cells are numbered `column,row` from `00,00` at the top left. With a grid on, the 2D map is drawn larger (scroll to see it all) and hovering shows the cell number.

- **Squares** match the tiles in the exported file.
- **Hexes** are an overlay: walls, movement and line of sight still follow squares, and hex numbers are not exported.

![Hex grid on the 3D ground](images/hex-3d.jpg)

## Things you will see

**Main Street (1950s).** Try [Street with seed 1957 in Walk mode](http://localhost:8077/?era=mainstreet&setting=street&seed=1957&view=3d&walk=1) on your local server. Look for Rita's striped awning, the Bijou's lightbulb marquee and WFM Radio. Set **Light** to **Night** to see the shop windows light up. Switching between **1950s** and **Main Street** keeps your streets, footprints and doors. Main Street gives the five landmarks local names and puts up to 25 additional destinations on available lots. The library gets the first available lot, followed by Skyview Drive-In, Gus's Gas, Maple Falls High and the Wonder Wheel fairground. Skyview has a grassy parking field with speakers and a freestanding screen. The Wonder Wheel stands on a paved midway with balloon darts, a bottle toss and food stands. These are scenery. With roofs on, their fenced lots stay closed in Walk mode. Switch to Night to see the drive-in's space movie and the lights on the wheel.

Try [Town with seed 1957](http://localhost:8077/?era=mainstreet&setting=town&seed=1957&view=3d) for Elm Street cottages in the northeast and two-tone cars in the central car park. The seed and parking spot determine each civilian car’s paint colour in intact towns.

| Elm Street | Main Street parking |
|---|---|
| ![Cottage with a covered porch and picket fence](images/elm-street.jpg) | ![Mixed paint colours on the cars at Rita's](images/mainstreet-cars.jpg) |

| Skyview Drive-In | Wonder Wheel |
|---|---|
| ![Orbit X on the outdoor movie screen](images/skyview.jpg) | ![Ferris wheel on its own footings behind the carnival booths](images/wonder-wheel.jpg) |

| Bijou Theater at night | Library by day |
|---|---|
| ![Bijou marquee, posters and ticket booth](images/bijou.jpg) | ![Library with book emblem and bookshelves](images/library.jpg) |

![Rita's Diner and a convertible in the Main Street era](images/mainstreet.jpg)

**Renaissance village.** A small village around 1600. Try [Rural with seed 7](http://localhost:8077/?era=renaissance&setting=rural&seed=7&view=3d). Low cottages of 4 to 5 squares stand back from one winding mud lane, with steep thatch over oak frames, limewash or fieldstone. Each village has an alehouse, a smithy with an open forge, a tithe barn, a tiled manor house, a green with a well, and a slate church, usually in a walled churchyard. Rural and Town have the lane. The other settings use the same houses on their own streets.

![Thatched cottages around a muddy green, with the church and the manor house](images/renaissance.jpg)

**Country village.** The same kind of village between 1800 and 1900. Try [Rural with seed 21](http://localhost:8077/?era=country&setting=rural&size=small&seed=21&view=3d). Houses are 5 to 6 squares wide with one or two floors: flaking cream plaster over fieldstone, dressed corner stones, slate, orange tile or thatch, dormers and broad chimneys with clay pots. Look for tin-roofed sheds, paling fences, stone garden walls, a well with a windlass and a church with a tower. Its landmarks are an inn, a smithy, a hay barn and a bakery.

![Slate, tile and thatch around the green, with the church tower behind](images/country.jpg)

**American village.** A settlement in the woods between 1800 and 1900. Try [Rural with seed 21](http://localhost:8077/?era=american&setting=rural&size=small&seed=21&view=3d). Houses are 5 to 8 squares wide with one or two floors: log cabins and weathered clapboard, roofs of split shingles or patched tin, and plank porches along the whole front. The shops stand with the gable to the lane, behind a false front with the name on it. Look for split-rail fences, a hand pump with a trough on the green, pines and covered wagons. Its landmarks are a general store, a blacksmith, a feed store, a post office and a wooden church with a belfry. For the dry, treeless kind of town, use American West.

![False fronts, shingles and patched tin around the lane, with the belfry of the church behind](images/american.jpg)

**Colonial port.** New York between 1700 and 1800. Try [Town on the coast with seed 3](http://localhost:8077/?era=colonial&setting=town&water=coast&seed=3&view=3d). Houses are 4 to 6 squares wide with two or three floors, side by side along a cobbled lane with muddy edges. Most turn a gable to the street. Timber frames and clapboard have upper floors that stand out over it, and brick houses have dormers and green shutters. Look for awnings, board walks, barrels and a white church with a tall spire. Its landmarks are a tavern, a cooper, a dry goods shop and a ship chandler. On the **Coast** a lane runs out to a wharf with a ship, and [**Harbor**](http://localhost:8077/?era=colonial&setting=harbor&seed=5&view=3d&walk=1) has a whole quay of two-masted brigs and smaller sloops. In **Walk**, go up a gangway to board one: the steps at the stern of a brig lead to the wheel.

| ![Gables and a white church round the green, with a sloop at the wharf](images/colonial.jpg) | ![A brig at its pier, with the gangway down](images/colonial-ship.jpg) |
|---|---|

**Old New York.** New York around 1900. Try [Big city with seed 3](http://localhost:8077/?era=newyork&setting=city&seed=3&view=3d), or [walk down a street](http://localhost:8077/?era=newyork&setting=street&seed=4&view=3d&walk=1). Tenements 4 to 6 squares wide and 7 to 9 deep stand wall to wall, with four to six floors and flat roofs. Look for fire escapes with washing on the rails, heavy cornices, shopfronts with a name board and a striped awning, water tanks, gas lamps and horse wagons. Its landmarks are a saloon, a delicatessen, a tailor, a dry goods shop and a pharmacy. The names over the other shops are only drawn: on the map those buildings are houses. Industrial and military maps, and the harbor, use the Victorian buildings.

![Tenements with fire escapes and shopfronts around a cobbled square](images/newyork.jpg)

**Comic.** A 1970s city in hand-inked style: drawn brick, pavement and roof tiles on the map and in 3D, ink outlines, halftone shadows, water towers, brand-free ads and older cars. Comic (medieval), Comic (feudal Japan) and Comic (future) are the Medieval, Feudal Japan and Future towns drawn the same way. Grass & flowers is Off in comic eras unless you pick one.

The Renaissance, Country and American villages, the Colonial port and Old New York have a comic version too. The maps are the same, ships and town walls included, and each wall and roof keeps its own colour in the drawn tiles. Try [Old New York](http://localhost:8077/?era=comicnewyork&setting=street&seed=4&view=3d&walk=1) or [the port](http://localhost:8077/?era=comiccolonial&setting=harbor&seed=5&view=3d&walk=1).

![Comic versions of a street in Old New York and of a brig in the colonial port](images/comic-period.jpg)

**Toon and Cel.** **Toon** is the Modern town in a bright stylized cartoon look: chunky hand-painted tiles, thin outlines, painted clouds. **Cel** is a 1980s Saturday-morning cartoon city: flat colour, thick ink lines, film grain and clouds, laid out like the Comic city with its brownstones and older cars. Grass & flowers is off by default in every drawn style.

**Exaggerated buildings.** Tick this in 3D (or add `?wonky=1`) for cartoon architecture: pot bellies, top-heavy or pinched walls, leans, twists and tall crooked roofs. It suits **Toon** best and works in every era. Walls stay straight up to head height, so doors, walking and the exported map do not change. Advertising wraps are left off, and ruins are not bent.

**Sports parks.** Modern and 1990s maps can fit a basketball court and a baseball diamond on open ground at Large (150%) and larger sizes. The generator skips sports that won't fit and skips Street, Alley, Harbor, Industrial complex, Indoor factory and both military settings. Try [Large 1990s Town, seed 7](http://localhost:8077/?era=nineties&setting=town&size=large&seed=7&view=3d). Look for the court in the northwest and the diamond in the southeast.

| Basketball court | Baseball diamond |
|---|---|
| ![1990s court with painted keys and two hoops](images/basketball.jpg) | ![Baseball diamond with bases, foul lines and a backstop](images/diamond.jpg) |

**Car parks.** In 1950s, Main Street, 1990s, Comic and Modern towns the central square is a car park, and police cars and fire engines wait near their stations, except in an alley, where there is no kerb.

![A town car park](images/car-park.jpg)

**War-torn.** Damage only opens ground up, so it never cuts off part of a map. In the 1950s, Main Street, 1990s, Comic, Modern and Future eras it also brings military vehicles.

![A war-torn Victorian town](images/wartorn.jpg)

| Feudal Japan with canals | Future city at night |
|---|---|
| ![Japan](images/japan.jpg) | ![Night](images/night.jpg) |

## Links that open a specific town

Add settings to the address, for example:

```
http://localhost:8077/?era=japan&water=canals&seed=12&view=3d
```

| Parameter | Values |
|---|---|
| `era` | `medieval renaissance country american colonial newyork castle japan west victorian fifties mainstreet nineties comic comicmedieval comicrenaissance comiccountry comicamerican comiccolonial comicnewyork comicjapan comicfuture toon cel modern future` |
| `setting` | `rural town downtown city street alley camp base battlefield forest jungle openland fortress siege harbor industrial factory` |
| `terrain` | `woodland desert jungle` (military, harbor and industrial settings, and open land, which also has `alien`) |
| `hills` | `plateaus rolling hilly` (open land only) |
| `water` | `none river canals lake coast`, and `none moat` for a fort or castle |
| `fort` | `star castle stockade shiro gunfort auto`, for `fortress siege`. `auto` goes by the era. A link without it has a star fort |
| `flooding` | `dry mixed wet` (battlefield only) |
| `size` | `small standard large huge massive`, and `giant vast` on open land |
| `outskirts` | `none narrow medium wide`, for `rural town downtown city harbor industrial camp base fortress` |
| `density` | `low medium high` |
| `type` | `village crossroads walled` |
| `condition` | `intact wartorn` |
| `seed` | a number |
| `view` | `map tactical 3d` |
| `bases` | `normal large`: room around each start (open land only) |
| `hit` | What a click does: `blast bulldoze upgrade`, or build one of `barracks tent command motorpool factory refinery lab power warehouse foundry workshop armory house school clinic food turret tower keep gate wall fence sandbags road bridge` |
| `look` | `medieval steam victorian salvaged modern future old`: the style of what you build. Follows the era if left out |
| `team` | `0` to `15`: the team you build for |
| `overlay` | `off noir` |
| `palette` | `classic steel neon pulp custom` |
| `accent` | Six hex digits for the custom ink, for example `9a70ff` |
| `halftone`, `grain` | `1` enables the effect and `0` disables it. Halftone defaults to on and grain to off |
| `light` | `day sunset night storm` |
| `flashes` | `0` disables storm flashes |
| `grid` | `off square hex` |
| `walk` | `1` |
| `quality` | `auto high medium low` |
| `plants` | `auto lush simple off` |
| `vehicles` | `1 0.5 0.1` |
| `warehouses` | `1` opens industrial halls, `0` keeps them closed (default) |
| `civic` | any of `church,court,police,fire` (empty for none) |
| `neighborhoods` | `0` turns them off |

A choice the page does not know, such as a misspelled setting, is ignored and keeps its default. Unknown names in `civic` are left out.

## Troubleshooting

| Problem | Try |
|---|---|
| "3D failed to load" | Open the page through a web server, then reload |
| A link opens the wrong kind of map | A misspelled value in the address is ignored. Check it against the table above |
| 3D is slow | Set Quality to Low and Vehicles to 10%, or use a smaller Size |
| A saved seed gives a different town | The generator changed between versions. [What changed](CHANGELOG.md) lists which maps. Keep the exported JSON |

## Limits

- Buildings have no interiors; indoor maps are a separate project.
- Touch controls are tested in an emulated phone only. Frame rates have been measured on one computer with integrated graphics, and on no phone.
- There are no 1950s ambulances or fire engines, and the 1950s police car is a later model.
