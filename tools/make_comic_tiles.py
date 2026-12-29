#!/usr/bin/env python3
"""Cut three 2x2 comic atlases into seamless 512px tiles. Usage: tools/make_comic_tiles.py ground.jpg walls.jpg roofs.jpg"""
import os, sys
import numpy as np
from PIL import Image, ImageOps

# quadrant order: top left, top right, bottom left, bottom right
NAMES = [('grass', 'pave', 'asphalt', 'water'), ('redbrick', 'ochre', 'bluebrick', 'limestone'), ('tar', 'steel', 'shingle', 'planks')]
ORGANIC = {'grass', 'asphalt', 'water', 'tar'}  # no straight pattern, so edges can be cross-faded

def blend(a, width=48):
    """Fade each edge into the opposite one so the tile repeats without a seam."""
    a = a.astype(float)
    for axis in (0, 1):
        rolled = np.roll(a, a.shape[axis] // 2, axis)
        x = np.abs(np.arange(a.shape[axis]) - (a.shape[axis] - 1) / 2)
        w = np.clip((x - (a.shape[axis] / 2 - width)) / width, 0, 1)
        a = a + (rolled - a) * (w[:, None, None] if axis == 0 else w[None, :, None])
    return Image.fromarray(a.astype(np.uint8))

for path, names in zip(sys.argv[1:4], NAMES):
    atlas = Image.open(path).convert('RGB')
    half = atlas.width // 2
    for i, name in enumerate(names):
        x, y = (i % 2) * half, (i // 2) * half
        tile = atlas.crop((x + 8, y + 8, x + half - 8, y + half - 8))
        if name in ORGANIC:
            tile = blend(np.array(tile.resize((512, 512), Image.LANCZOS)))
        else:  # mirrored: a brick or slab pattern cannot be cross-faded
            q = tile.resize((256, 256), Image.LANCZOS)
            tile = Image.new('RGB', (512, 512))
            for dx, dy, im in ((0, 0, q), (256, 0, ImageOps.mirror(q)), (0, 256, ImageOps.flip(q)), (256, 256, ImageOps.flip(ImageOps.mirror(q)))):
                tile.paste(im, (dx, dy))
        os.makedirs(f'public/textures/c_{name}', exist_ok=True)
        tile.save(f'public/textures/c_{name}/color.jpg', quality=86)
print('comic tiles written')
