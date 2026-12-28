#!/usr/bin/env python3
"""Copy Meshy web-app downloads into art-src/raw under short names. Usage: tools/import_uploads.py [folder]"""
import glob, os, shutil, sys, tempfile, zipfile

NAMES = {  # short name: text found in the download's file name
    'wagonhorse': 'Covered_Wagon_with_Horse', 'farmwagon': 'Farm_Wagon_with_Horse', 'stagecoach': 'Stagecoach',
    'conv50': '1950s_Low_Poly_Convertible', 'coupe50': '1950s_Low_Poly_Finned_Coupe', 'truck50': '1950s_Low_Poly_Pickup',
    'compact60': '1960s_Low_Poly_European', 'muscle60': '1960s_Low_Poly_Muscle', 'roadster60': '1960s_Low_Poly_Pony',
    'hatch00': '2000s_Low_Poly_Hatchback', 'pickup00': '2000s_Low_Poly_Pickup', 'suv00': '2000s_Low_Poly_SUV',
    'sedan00': '2000s_Low_Poly_Sedan', 'coupe00': '2000s_Low_Poly_Sports', 'ambulance': 'Ambulance', 'firetruck': 'Fire_Truck',
    'police': 'Police_Car', 'semi': 'Semi_Truck', 'humvee': 'Humvee', 'bradley': 'Bradley', 'abrams': 'Abrams',
}
src = sys.argv[1] if len(sys.argv) > 1 else '/data/misc/games/upload/houses'
os.makedirs('art-src/raw', exist_ok=True)
for name, key in NAMES.items():
    found = sorted(f for f in glob.glob(f'{src}/*') if key in os.path.basename(f) and f.endswith(('.glb', '.zip')))
    if not found:
        print('missing', name)
        continue
    f = found[-1]  # "x (1).glb" duplicates sort first
    if f.endswith('.glb'):
        shutil.copy(f, f'art-src/raw/{name}.glb')
        continue
    with zipfile.ZipFile(f) as z:
        inside = z.namelist()
        glbs = [n for n in inside if n.lower().endswith('.glb')]
        if glbs:
            with z.open(glbs[0]) as a, open(f'art-src/raw/{name}.glb', 'wb') as b:
                shutil.copyfileobj(a, b)
        else:  # FBX plus separate PNGs: unpack flat, by base name only
            os.makedirs(f'art-src/raw/{name}', exist_ok=True)
            for n in inside:
                ext = os.path.splitext(n)[1].lower()
                if ext == '.fbx':
                    out = 'model.fbx'
                elif ext == '.png' and not n.endswith(('_metallic.png', '_normal.png', '_roughness.png')):
                    out = 'color.png'
                else:
                    continue
                with z.open(n) as a, open(f'art-src/raw/{name}/{out}', 'wb') as b:
                    shutil.copyfileobj(a, b)
