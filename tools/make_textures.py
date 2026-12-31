#!/usr/bin/env python3
"""Generate the original tileable PBR textures (color, normal, rough). Usage: tools/make_textures.py"""
import os
import numpy as np
from PIL import Image

N = 512
y, x = np.mgrid[0:N, 0:N]
rng = np.random.default_rng(7)

def noise(cells, sharp=1):
    """Tileable value noise in 0..1."""
    g = rng.random((cells, cells))
    fy, fx = y * cells / N, x * cells / N
    iy, ix = fy.astype(int), fx.astype(int)
    ty, tx = [(t * t * (3 - 2 * t)) for t in (fy - iy, fx - ix)]
    at = lambda a, b: g[(iy + a) % cells, (ix + b) % cells]
    return ((at(0, 0) * (1 - tx) + at(0, 1) * tx) * (1 - ty) + (at(1, 0) * (1 - tx) + at(1, 1) * tx) * ty) ** sharp

def panels(cols, rows, gap, stagger=0.5):
    """Grid of panels: (seam mask, a random number per panel, position inside the panel)."""
    row = y * rows // N
    u = (x + (row % 2) * stagger * N / cols) % N
    col = (u * cols // N).astype(int)
    px, py = u % (N / cols), y % (N / rows)
    seam = (px < gap) | (py < gap)
    return seam, rng.random((rows, cols))[row, col], px / (N / cols), py / (N / rows)

def rgb(hex_):
    return np.array([int(hex_[i:i + 2], 16) for i in (1, 3, 5)], float)

def save(name, color, height, rough, strength=3.0):
    d = f'public/textures/{name}'
    os.makedirs(d, exist_ok=True)
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.dstack([-gx, gy, np.ones_like(gx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    for file, img in (('color', color), ('normal', n * 127.5 + 127.5), ('rough', np.dstack([rough * 255] * 3))):
        Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(f'{d}/{file}.jpg', quality=85, optimize=True, progressive=True)

def paint(base, vary, mask=None, mask_color=None):
    c = base * vary[..., None]
    if mask is not None:
        c[mask] = mask_color
    return c

# white composite cladding with shadow gaps and the odd vent
seam, r, u, v = panels(3, 4, 4)
vent = (r > 0.82) & (u > 0.25) & (u < 0.75) & (v > 0.35) & (v < 0.65) & (y % 10 < 4)
save('composite', paint(rgb('#e9e7e0'), 0.9 + r * 0.12 + noise(64) * 0.04, seam | vent, rgb('#6d7076')), 1.0 - seam - vent * 0.6, 0.35 + noise(16) * 0.15)
# dark graphite panels, tall and narrow
seam, r, u, v = panels(6, 2, 3, 0.33)
save('graphite', paint(rgb('#474a52'), 0.8 + r * 0.35 + noise(128) * 0.08, seam, rgb('#17181c')), 1.0 - seam, 0.3 + r * 0.25)
# standing-seam copper with patina
seam, r, u, v = panels(8, 1, 6, 0)
patina = np.clip((noise(8) + noise(32) * 0.5 - 0.85) * 3, 0, 1)[..., None]
copper = rgb('#b5714a') * (0.85 + r * 0.25)[..., None] * (1 - patina) + rgb('#5f9e8c') * patina
save('copper', copper * np.where(seam, 0.65, 1)[..., None], seam * 1.0, 0.35 + patina[..., 0] * 0.4)
# terracotta ceramic rods
ridge = np.abs(np.sin(y * np.pi * 14 / N))
_, r, _, _ = panels(2, 14, 0)
save('ceramic', paint(rgb('#c4633c'), 0.55 + ridge * 0.4 + r * 0.18, (x % 256) < 4, rgb('#3a2a24')), ridge, 0.55 + noise(64) * 0.2, 5)
# ivory hexagonal tiles
hx, hy = x * 8 / N, y * 10 / N
best = second = np.full((N, N), 9.0)
cell = np.zeros((N, N))
ids = rng.random((10, 8))
for j in range(-1, 12):
    for i in range(-1, 10):
        d = np.hypot(hx - (i + 0.5 * (j % 2)), (hy - j) * 0.8)
        nearer = d < best
        second = np.where(nearer, best, np.minimum(second, d))
        cell = np.where(nearer, ids[j % 10, i % 8], cell)
        best = np.minimum(best, d)
edge = (second - best) < 0.07
save('hex', paint(rgb('#d9c9a3'), 0.82 + cell * 0.28, edge, rgb('#5d5344')), 1.0 - edge, 0.4 + cell * 0.2)
# living green wall
leaf = noise(48) * 0.6 + noise(96) * 0.4
tone = noise(12)[..., None]
green = (rgb('#2f6b2c') * (1 - tone) + rgb('#8aa83a') * tone) * (0.35 + leaf * 1.15)[..., None]
green[(noise(64) > 0.86) & (noise(8) > 0.55)] = rgb('#e8d47a')
_, _, u, v = panels(1, 4, 0)
green[v < 0.05] = rgb('#55565a')
save('greenwall', green, leaf, np.full((N, N), 0.95), 6)
# warm vertical timber slats
slat = (x % 32) < 22
_, r, _, _ = panels(16, 1, 0, 0)
grain = noise(128) * 0.1 + np.sin(y * 2 * np.pi * 3 / N + noise(8) * 9) * 0.04
save('slats', paint(rgb('#b98452'), 0.85 + r * 0.25 + grain, ~slat, rgb('#2e231b')), slat * 1.0, np.full((N, N), 0.65))
# solar cells
seam, r, u, v = panels(6, 6, 6, 0)
wires = (np.abs(u - 0.5) < 0.02) | (np.abs(v - 0.5) < 0.02)
save('solar', paint(rgb('#1c2f63'), 0.85 + r * 0.3 + noise(96) * 0.1, seam | wires, rgb('#aab4c4')), 1.0 - seam, 0.15 + seam * 0.4, 1.5)
# red brick with pale mortar
seam, r, u, v = panels(8, 16, 4)
save('redbrick', paint(rgb('#9c4a36'), 0.75 + r * 0.45 + noise(96) * 0.15, seam, rgb('#c9bca8')), 1.0 - seam + noise(64) * 0.3, 0.8 + noise(32) * 0.15)
# foliage for High grass and flowers: left half a blade (midrib, parallel veins), right half a petal (finer, softer)
u, v = (x % (N // 2)) / (N // 2), 1 - y / N
left = x < N // 2
midrib = np.exp(-((u - 0.5) / 0.035) ** 2)
veins = np.abs(np.sin(u * np.pi * np.where(left, 9, 17)))
grain = noise(64) * 0.5 + noise(192) * 0.5
height = np.where(left, veins * 0.35 + midrib, veins * 0.2) + grain * 0.15
tone = np.where(left, 214 + veins * 26 + midrib * 40 + grain * 22 - 16, 238 + veins * 14 + grain * 8 - 6)
save('foliage', np.dstack([tone] * 3), height, np.where(left, 0.42 + grain * 0.2 + veins * 0.08, 0.62 + grain * 0.12), 4)
print('textures written')
