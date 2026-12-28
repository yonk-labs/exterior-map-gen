# Town generator

Seeded town maps for RPGs and tactical games: 2D map, tactical line of sight and a textured 3D view with a street-level walk mode.

```sh
python3 -m http.server 8077 --directory public   # then open http://localhost:8077
node test.js                                      # takes a few minutes
```

- `public/town.js`: the generator (no dependencies, usable from node)
- `public/view3d.js`, `scenery.js`, `templates.js`: the 3D view and editable building styles
- `public/walk.js`: walk mode (3D view, tick Walk: WASD or arrows, drag to look, Shift runs, Esc leaves)
- `public/models/`: vehicles generated with Meshy (`tools/meshy_props.py`, then `tools/shrink_props.py` in Blender)
- Textures are CC0 from ambientCG, listed in `public/textures/SOURCES.txt`
- three.js loads from jsDelivr, so the 3D view needs internet access
