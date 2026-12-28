# Town generator

Seeded town maps for RPGs and tactical games: 2D map, tactical line of sight and a textured 3D view.

```sh
python3 -m http.server 8077 --directory public   # then open http://localhost:8077
node test.js                                      # takes a few minutes
```

- `public/town.js`: the generator (no dependencies, usable from node)
- `public/view3d.js`, `scenery.js`, `templates.js`: the 3D view and editable building styles
- Textures are CC0 from ambientCG, listed in `public/textures/SOURCES.txt`
- three.js loads from jsDelivr, so the 3D view needs internet access
