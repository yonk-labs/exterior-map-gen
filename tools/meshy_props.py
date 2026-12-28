#!/usr/bin/env python3
"""Generate the vehicle models with Meshy (15 credits each). Usage: MESHY_API_KEY=... tools/meshy_props.py [name...]"""
import json, os, sys, time, urllib.request

API = 'https://api.meshy.ai/openapi/v2/text-to-3d'
STYLE = 'low-poly stylized game prop, clean hard-surface shapes, hand-painted flat colors, single object, no ground, no base, no driver'
PROPS = {
    'sedan': 'a modern four-door sedan car with wheels, windows, headlights and mirrors, red paint',
    'pickup': 'a modern pickup truck with an open cargo bed, wheels and windows, blue paint',
    'van': 'a modern delivery van with wheels, windows and rear doors, white paint',
    'hover': 'a sleek futuristic flying pod vehicle, smooth teardrop fuselage with a dark glass cockpit canopy, two side thruster nacelles with glowing cyan rings, small tail fins, flat smooth underbelly, silver and white',
    'wagon': 'an old west covered wagon with a white canvas cover and four wooden spoked wheels, no horses',
    'cart': 'a medieval wooden hand cart with two spoked wheels, loaded with grain sacks, no animals',
    'carriage': 'a victorian horse-drawn carriage, black enclosed cab with windows and four spoked wheels, no horses',
}

PROPS.update({
    'sedan50': 'a 1950s american sedan with rounded body, chrome bumpers, tail fins and whitewall tires, turquoise and white two-tone paint',
    'pickup50': 'a 1950s pickup truck with rounded fenders, running boards and wooden bed rails, faded red paint',
    'hatch90': 'a 1990s compact hatchback car with boxy rounded body and black plastic bumpers, teal paint',
    'minivan90': 'a 1990s family minivan with sliding door and roof rack, maroon paint',
})
def call(url, body=None):
    req = urllib.request.Request(url, data=body and json.dumps(body).encode(),
                                 headers={'Authorization': 'Bearer ' + os.environ['MESHY_API_KEY'], 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

def wait(ids):
    done = {}
    while len(done) < len(ids):
        time.sleep(10)
        for name, task in ids.items():
            if name not in done:
                t = call(f'{API}/{task}')
                if t['status'] in ('SUCCEEDED', 'FAILED', 'CANCELED'):
                    done[name] = t
                    print(name, t['status'], t.get('consumed_credits'), flush=True)
    return {n: t for n, t in done.items() if t['status'] == 'SUCCEEDED'}

os.makedirs('art-src/raw', exist_ok=True)  # before spending: the folder is gitignored
names = sys.argv[1:] or list(PROPS)
previews = {n: call(API, {'mode': 'preview', 'prompt': f'{PROPS[n]}, {STYLE}', 'ai_model': 'meshy-6-lite',
                          'should_remesh': True, 'topology': 'triangle', 'target_polycount': 5000})['result'] for n in names}
shapes = wait(previews)
refines = {n: call(API, {'mode': 'refine', 'preview_task_id': previews[n], 'ai_model': 'meshy-6-lite', 'enable_pbr': False})['result'] for n in shapes}
for n, t in wait(refines).items():
    urllib.request.urlretrieve(t['model_urls']['glb'], f'art-src/raw/{n}.glb')
    print('saved', n)
