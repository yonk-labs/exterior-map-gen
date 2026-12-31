"""Opens rooms of the interiors generator, which draws with this folder's view3d.js, and checks that their surfaces still have pictures.

    python3 tools/check_rooms.py [../indoors-locations/public]

Run it after a change to view3d.js, ink.js, noir.js or storm.js. The folder is a checkout of github.com/Yonk-labs/interior-map-gen
whose public/houses points at this public/. Needs playwright.
"""
import functools
import http.server
import pathlib
import sys
import threading
from concurrent.futures import ThreadPoolExecutor

from playwright.sync_api import sync_playwright

ROOMS = ['kind=home&era=medieval&quality=high', 'kind=shop&era=modern&quality=medium', 'kind=dungeon&era=medieval&quality=low', 'kind=cave&era=medieval&quality=medium',
         'kind=home&era=comic&quality=high', 'kind=shop&era=modern&quality=medium&overlay=noir']
READY = "document.getElementById('info').textContent.includes('failed') || (typeof built !== 'undefined' && !!level && built === level)"
SEEN = '''() => {
  const bare = new Set(), textured = new Set(); let triangles = 0;
  world.group.traverse(o => { if (!o.isMesh) return; triangles += o.geometry.attributes.position.count / 3; if (o.material.map) textured.add(o.material.map.uuid); });
  for (const name of Object.keys(SCALE)) if (!/^[cte]_/.test(name) && world.materials.has(name) && !world.materials.get(name).map) bare.add(name);
  return { info: document.getElementById('info').textContent, triangles, textured: textured.size, bare: [...bare] };
}'''


def main():
    here = pathlib.Path(__file__).resolve().parent.parent
    rooms = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else here.parent / 'indoors-locations' / 'public').resolve()
    if (rooms / 'houses').resolve() != here / 'public':
        sys.exit(f'{rooms}/houses does not point at {here}/public')

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=rooms))
    threading.Thread(target=server.serve_forever, daemon=True).start()

    def look(query):
        with sync_playwright() as p:
            page = p.chromium.launch(args=['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist']).new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)[:150]))
            page.on('response', lambda r: r.status >= 400 and 'favicon' not in r.url and errors.append(f'{r.status} {r.url[-60:]}'))
            page.goto(f'http://127.0.0.1:{server.server_port}/?view=3d&size=small&seed=3&{query}')
            page.wait_for_function(READY, timeout=40000)
            seen = page.evaluate(SEEN)
        if 'failed' in seen['info']:
            errors.append(seen['info'][:150])
        if seen['bare']:
            errors.append(f"{len(seen['bare'])} surfaces without a picture: {', '.join(seen['bare'][:6])}")
        if seen['triangles'] < 500:
            errors.append(f"only {seen['triangles']:.0f} triangles")
        return query, seen, errors

    failed = 0
    with ThreadPoolExecutor(3) as pool:
        for query, seen, errors in pool.map(look, ROOMS):
            failed += bool(errors)
            print('FAIL' if errors else 'pass', query, f"{seen['triangles']:.0f} triangles, {seen['textured']} textured surfaces", *errors)
    sys.exit(failed > 0)


if __name__ == '__main__':
    main()
