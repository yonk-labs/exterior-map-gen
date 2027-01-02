# Exterior map generator

Seeded town maps for RPGs and tactical games: 2D map, tactical line of sight and a textured 3D view with a street-level walk mode.

**Try it:** https://yonk.dev/exterior-map-gen/

**Docs:** [user guide](docs/GUIDE.md) · [building book](docs/BUILDING-BOOK.md) · [for coding agents](AGENTS.md) · [map format](docs/MAP-FORMAT.md) · [developer guide](docs/DEVELOPERS.md) · [what changed](docs/CHANGELOG.md) · [Claude Code skill](skills/exterior-map-gen/SKILL.md)

```sh
python3 -m http.server 8077 --directory public   # then open http://localhost:8077
node tools/test_fast.js                           # all tests, in a few minutes
```

- `public/town.js`: the generator (no dependencies, usable from node)
- `public/view3d.js`, `scenery.js`, `templates.js`: the 3D view and editable building styles
- `public/grid.js`: square or hex coordinates over the map, 2D and 3D
- `public/civic.js`: courthouse, police, fire and cathedral details, and door signs
- `public/harbor.js` draws the dockyard, numbered piers, lighthouse and moored vessels
- `public/industrial.js` draws factories, tanks, gantries and the container yards shared with the harbor
- `public/factory.js` draws the indoor production floor, raised garage doors and climbable catwalks
- `public/battlefield.js` draws open battlefields with trench jumps, waterways, observation towers, sandbags and enterable pillboxes
- `public/wilderness.js` draws forests and jungles with open huts, caves and rocky outcrops
- `public/openland.js` draws open land: forest, jungle, desert or alien ground with hills, cliffs and water, and nothing built on it
- `public/fort.js` draws star forts, castles, Japanese castles, gun forts and frontier forts: walls, towers, guns, the gatehouse and breaches
- `public/buildings.js` draws the buildings a game places with `build()`: barracks, factories, foundries, schools, houses, turrets, castles, walls and more, in seven styles from medieval to future, with the walls and roofs of the map's era. `public/buildings.html` previews them
- `public/military.js`: military camp and base scenery, vehicles and map markers
- `public/alley.js`: what fills an alley: cover, rubbish, fire escapes, washing lines
- `public/ink.js` and `public/noir.js` draw Comic, Toon, Cel and the optional Noir overlay
- `public/storm.js` adds thunderstorm lighting and optional lightning flashes
- `public/period.js` draws the villages of the past: thatch, mud lanes, wattle fences, sheds, the well and the church
- `public/wonky.js`: exaggerated cartoon buildings
- `public/walk.js`: walk mode (3D view, tick Walk: WASD or arrows, drag to look, Shift runs, Esc leaves)
- `public/models/`: vehicles from Meshy: `tools/meshy_props.py` (API) or `tools/import_uploads.py` (web-app downloads), then `blender -b --python tools/shrink_props.py` and `node tools/pack_models.mjs`
- Textures are CC0 from ambientCG, listed in `public/textures/SOURCES.txt`
- three.js (MIT) is bundled in `public/vendor/three/`, so the app runs offline

## License

MIT, see `LICENSE`. Bundled third-party files keep their own terms: three.js (MIT) and the ambientCG textures (CC0).
