"""Places and destroys things in the 3D view and checks that world.redraw() leaves exactly what drawing the whole map again gives.

    python3 -m http.server 8077 --directory public &
    python3 tools/check_redraw.py [http://localhost:8077] [0/4 for the first of four parts] [1-8 for the seeds]

Compares every triangle, plant, vehicle, sign and start number, so a block that keeps something it should have lost shows up. Also checks that nothing
more than twelve tiles from what was hit (twenty with crooked houses, whose tall hats lean far out) changes its looks, and that the pieces
that fall are cleared away and each building goes up in one blast. Needs playwright.
"""
import itertools
import sys

from playwright.sync_api import sync_playwright

CHECK = '''async ([opts, view, how]) => {
  const el = world.renderer.domElement.parentElement, [roofs, bendy] = view, draw = () => show3d(el, town, roofs, 'day', 'medium', 'simple', 2, bendy);
  // What is on screen: the sum over all triangles of a number made from their place and colour, by material. It does not depend on their order.
  // With places, only what is far from them.
  const seen = (places = []) => {
    const reach = bendy ? 20 : 12;
    const far = (x, z) => places.every(p => x < p.x - reach || z < p.y - reach || x > p.x + p.w + reach || z > p.y + p.h + reach);
    const sums = {}, add = (k, v) => { const s = sums[k] ||= [0, 0]; s[0]++; s[1] = (s[1] + v) % 1e9; }, names = new Map([...world.materials].map(([n, m]) => [m, n]));
    const mix = (list, from, n, h = 7) => { for (let i = from; i < from + n; i++) h = (h * 31 + Math.round(list[i] * 512) + 1e6) % 1000003; return h; };
    world.group.updateMatrixWorld(true);
    world.group.traverse(o => {
      if (!o.geometry) return;
      const { position: { array: p }, color: c } = o.geometry.attributes, name = names.get(o.material) || 'other ' + o.material.type;
      if (o.isInstancedMesh) { for (let i = 0; i < o.instanceMatrix.count; i++) if (far(o.instanceMatrix.array[i * 16 + 12], o.instanceMatrix.array[i * 16 + 14])) add(`${name} x ${p.length}`, mix(o.instanceMatrix.array, i * 16, 16, o.instanceColor ? mix(o.instanceColor.array, i * 3, 3) : 7)); }
      else if (o.userData.shared) far(o.position.x, o.position.z) && add(name, mix(o.matrixWorld.elements, 0, 16));
      else for (let i = 0; i < p.length; i += 9) if (far(p[i], p[i + 2])) add(name, mix(p, i, 9, c ? mix(c.array, i, 9) : 7));
    });
    for (const k in sums) if (Number.isNaN(sums[k][1])) throw Error('cannot compare ' + k);
    return sums;
  };
  // Where each vehicle stands and which way it points.
  const cars = () => new Map(world.group.children.filter(o => o.userData.block === 'vehicles').flatMap(o => Array.from({ length: o.count }, (_, i) => { const m = [...o.instanceMatrix.array.slice(i * 16, i * 16 + 16)].map(v => v.toFixed(3)); return [m[12] + ' ' + m[14], m.join()]; })));
  const differ = (a, b) => Object.keys({ ...a, ...b }).filter(k => String(a[k]) !== String(b[k])).map(k => `${k}: ${a[k]} is now ${b[k]}`);
  town = generate(opts); await draw();
  if (!world.redraw) return { bad: ['no redraw here'] };
  const aim = () => [...world.camera.position, ...world.camera.quaternion].map(v => v.toFixed(6)).join(), camera = aim(), // its matrix is only up to date after a frame
     bad = [], dice = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(opts.seed + 11);
  let hits = 0, put = 0, fast = 0, slow = 0, parts = 0;
  for (let round = 0; round < 3; round++) {
    const squares = [], first = town.tiles.flatMap((r, y) => r.map((t, x) => [x, y, t])).find(([, , t]) => t === T.FIELD);
    for (let n = 0; n < 5; n++) { // half of them at buildings, the rest anywhere, some on the seams between blocks
      const all = [...town.buildings, ...(town.placed || [])], b = all[Math.floor(dice() * all.length)], seam = dice() < .3;
      const x = b && dice() < .5 ? b.x + 1 : seam ? 24 * (1 + Math.floor(dice() * (town.width / 24 - 1))) - (dice() < .5) : Math.floor(dice() * town.width), y = b && dice() < .5 ? b.y + 1 : Math.floor(dice() * town.height);
      squares.push([x, y]);
    }
    if (first) squares.push(first.slice(0, 2)); // the corner that decides what grows in the field
    const sites = Array.from({ length: 60 }, () => { const kinds = Object.keys(BUILDABLE), kind = kinds[Math.floor(dice() * kinds.length)], turn = Math.floor(dice() * 4), [w, h] = buildSize(kind, turn); return { x: Math.floor(dice() * town.width), y: Math.floor(dice() * town.height), w: w + 2, h: h + 2, kind, turn }; });
    const wet = town.tiles.flatMap((r, y) => r.map((t, x) => [x, y, t])).filter(([, , t]) => t === T.WATER || t === T.FORD), crossings = wet.length ? Array.from({ length: 6 }, () => { const [x, y] = wet[Math.floor(dice() * wet.length)]; return { x, y, w: 1, h: 1, kind: 'bridge', turn: Math.floor(dice() * 4) }; }) : [];
    const hit = squares.map(([x, y]) => [...town.buildings, ...(town.placed || [])].find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h) || { x, y, w: 1, h: 1 }).concat(sites, crossings.map(({ x, y, turn }) => turn % 2 ? { x: x - SPAN, y, w: 2 * SPAN, h: 1 } : { x, y: y - SPAN, w: 1, h: 2 * SPAN }));
    const grown = (town.placed || []).filter((b, n) => !b.ruined && n % 3 === round); // these get another style
    hit.push(...grown);
    const was = seen(hit), stood = cars();
    squares.splice(0, 9, ...squares.flatMap(([x, y]) => destroy(town, x, y, how)));
    hits += squares.length;
    for (const { x, y, kind, turn } of [...sites, ...crossings]) { // and new buildings, some of them where one just came down
      const added = build(town, x, y, kind, { turn, team: put % 8, seed: put % 3, stage: put % 4 ? 1 : .5, style: put % 2 ? STYLES[(put >> 1) % STYLES.length] : undefined, to: kind in LINES ? [x + 2, y + 2] : undefined });
      if (added.length) { put++; squares.push(...added); if (kind === 'gate' && put % 2) update(town, x, y, { open: true }); }
    }
    grown.forEach((b, n) => squares.push(...update(town, b.x, b.y, { style: STYLES[(n + round) % STYLES.length] })));
    const before = new Set(world.group.children); let t = performance.now();
    await world.redraw(squares, true); fast += performance.now() - t; parts += world.group.children.filter(o => !before.has(o)).length;
    const flashes = world.scene.children.filter(o => o.isGroup && o !== world.group).at(-1)?.children.filter(o => o.userData.wide) || [];
    const split = hit.find(b => b.w > 3 && flashes.filter(({ position: { x, z } }) => x > b.x && z > b.y && x < b.x + b.w && z < b.y + b.h).length > 1 && (b.ruined || b.gone));
    const redrawn = seen(), bodies = JSON.stringify([...town.bodies].sort());
    t = performance.now(); await draw(); slow += performance.now() - t;
    const lines = differ(redrawn, seen()).map(l => 'redrawn ' + l), moved = differ(was, seen(hit)).map(l => 'far away ' + l);
    lines.push(...moved);
    if (split) lines.push(`several blasts in one ${split.kind || split.name}`);
    const now = cars(), turned = [...stood].filter(([at, how]) => now.has(at) && now.get(at) !== how);
    if (turned.length) lines.push('a car turned at ' + turned[0][0]);
    if (JSON.stringify([...town.bodies].sort()) !== bodies) lines.push('vehicles to walk into differ');
    if (aim() !== camera) lines.push('the camera moved');
    if (lines.length) { bad.push(...lines.slice(0, 4), `round ${round}`); break; }
  }
  // The whole map was drawn again, so nothing may still be falling a moment later.
  for (let n = 0; n < 3; n++) await new Promise(requestAnimationFrame);
  const left = world.scene.children.filter(o => o.isGroup && o !== world.group).length;
  if (left) bad.push(left + ' heaps of falling pieces left behind');
  return { bad, hits, put, fast: fast / 3, slow: slow / 3 };
}'''

SETTINGS = ['town', 'rural', 'downtown', 'city', 'street', 'alley', 'harbor', 'industrial', 'camp', 'base', 'battlefield', 'forest', 'jungle', 'openland', 'siege', 'fortress']


def cases(first=1, last=8):
    eras = ['medieval', 'japan', 'west', 'victorian', 'fifties', 'mainstreet', 'comic', 'nineties', 'modern', 'future', 'castle', 'renaissance', 'country', 'american', 'colonial', 'newyork']
    for n, (setting, seed) in enumerate(itertools.product(SETTINGS, range(first, last + 1))):
        era = eras[(n * 5 + seed) % len(eras)]
        yield ({'setting': setting, 'seed': seed, 'era': era, 'size': ['small', 'standard', 'large'][seed % 3], 'water': ['none', 'river', 'canals'][n % 3],
                'condition': 'wartorn' if seed % 4 == 0 else 'intact', 'civic': ['police', 'fire', 'church'], 'stations': 'kerb', 'warehouses': seed % 2 == 0, 'outskirts': {1: 'narrow', 5: 'medium'}.get(seed, 'none'), 'fort': ['star', 'castle', 'stockade', 'shiro', 'gunfort'][seed % 5], 'type': ['village', 'crossroads', 'walled'][n % 3]},
               [seed % 5 != 2, seed % 3 == 1], 'bulldoze' if n % 3 == 1 else 'blast')


def main():
    url = next((a for a in sys.argv[1:] if '://' in a), 'http://localhost:8077')
    part, parts = map(int, next((a for a in sys.argv[1:] if '/' in a and '://' not in a), '0/1').split('/'))
    seeds = map(int, next((a for a in sys.argv[1:] if '-' in a and '://' not in a), '1-8').split('-'))
    failed = done = hits = put = fast = slow = 0
    with sync_playwright() as p:
        page = p.chromium.launch(args=['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist']).new_page()
        page.goto(url + '/?view=3d&quality=medium&size=small')
        page.on('pageerror', lambda e: print('page error:', e, flush=True))
        page.wait_for_function('built', timeout=20000)
        for opts, view, how in list(cases(*seeds))[part::parts]:
            try:
                r = page.evaluate(CHECK, [opts, view, how])
            except Exception as e:  # keep going, so one crash does not hide the rest
                r = {'bad': [str(e).split('\n')[0]]}
            done += 1
            if r['bad']:
                failed += 1
                print('FAIL', opts['setting'], opts['era'], 'seed', opts['seed'], opts['condition'], how, 'roofs, bendy:', view, r['bad'], flush=True)
            else:
                hits, put, fast, slow = hits + r['hits'], put + r['put'], fast + r['fast'], slow + r['slow']
    good = max(1, done - failed)
    print(f'{done} maps, {failed} wrong, {hits} squares destroyed, {put} buildings placed; one round at once: {fast / good:.0f} ms, the whole map: {slow / good:.0f} ms')
    sys.exit(failed > 0)


if __name__ == '__main__':
    main()
