#!/usr/bin/env python3
"""Cut 2x2 drawn-style atlases into 512px repeating tiles. Usage: tools/make_comic_tiles.py"""
import os
import numpy as np
from PIL import Image, ImageOps

# atlas file -> tile names, in the order top left, top right, bottom left, bottom right
SHEETS = {
    'ground': ('grass', 'pave', 'asphalt', 'water'), 'walls': ('redbrick', 'ochre', 'bluebrick', 'limestone'), 'roofs': ('tar', 'steel', 'shingle', 'planks'),
    'med_ground': ('cobble', 'dirt', 'thatch', 'slate'), 'med_walls': ('plaster', 'castle', 'field', 'oak'),
    'jp': ('kawara', 'shikkui', 'cedar', 'sand'),
    'fut_walls': ('hull', 'navy', 'copper', 'teal'), 'fut_ground': ('hexpave', 'road', 'solar', 'mint'),
}
ORGANIC = {'grass', 'asphalt', 'water', 'tar', 'dirt', 'plaster', 'shikkui', 'sand'}  # no straight pattern, so edges can be cross-faded
ROWS = {'thatch', 'slate', 'kawara'}  # overlapping rows: never turned upside down

def blend(a, width=48):
    """Fade each edge into the opposite one so the tile repeats without a seam."""
    a = a.astype(float)
    for axis in (0, 1):
        rolled = np.roll(a, a.shape[axis] // 2, axis)
        x = np.abs(np.arange(a.shape[axis]) - (a.shape[axis] - 1) / 2)
        w = np.clip((x - (a.shape[axis] / 2 - width)) / width, 0, 1)
        a = a + (rolled - a) * (w[:, None, None] if axis == 0 else w[None, :, None])
    return Image.fromarray(a.astype(np.uint8))

# raw folder -> texture prefix; a style only has the sheets it draws for itself
for folder, prefix in (('art-src/raw/comic', 'c'), ('art-src/raw/toon', 't'), ('art-src/raw/cel', 'e')):
  for sheet, names in SHEETS.items():
    if not os.path.exists(f'{folder}/{sheet}.jpg'):
        continue
    atlas = Image.open(f'{folder}/{sheet}.jpg').convert('RGB')
    half = atlas.width // 2
    for i, name in enumerate(names):
        x, y = (i % 2) * half, (i // 2) * half
        tile = atlas.crop((x + 8, y + 8, x + half - 8, y + half - 8))
        if name in ORGANIC:
            tile = blend(np.array(tile.resize((512, 512), Image.LANCZOS)))
        else:  # mirrored: a brick or slab pattern cannot be cross-faded
            q = tile.resize((256, 256), Image.LANCZOS)
            tile = Image.new('RGB', (512, 512))
            for dx, dy, im in ((0, 0, q), (256, 0, ImageOps.mirror(q)), (0, 256, q if name in ROWS else ImageOps.flip(q)), (256, 256, ImageOps.mirror(q) if name in ROWS else ImageOps.flip(ImageOps.mirror(q)))):
                tile.paste(im, (dx, dy))
        os.makedirs(f'public/textures/{prefix}_{name}', exist_ok=True)
        tile.save(f'public/textures/{prefix}_{name}/color.jpg', quality=86, optimize=True, progressive=True)
print('drawn tiles written')
