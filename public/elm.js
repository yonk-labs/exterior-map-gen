// Elm Street houses. The porch faces the generated path, including on side entrances.
const elm = (() => {
  // Clapboard, front door, shutters
  const colors = [
    ['#edb64d', '#1e6346', '#275344'], ['#bd4b3b', '#265580', '#583f35'],
    ['#78a15a', '#b43726', '#295334'], ['#83c2c0', '#903027', '#264666'],
  ];
  function palette(town, b, i) {
    if (b.landmark || (!b.yard && ['city', 'downtown', 'alley'].includes(town.setting))) return;
    return colors[((town.seed | 0) + i) & 3];
  }
  function map(ctx, town, size) {
    town.buildings.forEach((b, i) => {
      const scheme = palette(town, b, i);
      if (!scheme || b.ruined) return;
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
        if (town.tiles[y][x] !== T.WALL) continue;
        ctx.fillStyle = scheme[0];
        ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
        ctx.fillStyle = '#50261044';
        for (let j = 1; j <= 3; j++) ctx.fillRect(x * size + 1, (y + j / 4) * size, size - 2, 1);
      }
    });
  }
  function porch(k, geo, front, place, top, rise, scheme, town, yard) {
    const { len, door, at } = front, mid = len / 2;
    const [, accent, shutter] = scheme, white = '#fff2d1';
    const paint = (col, ...args) => place('paint', col, ...args);
    const point = (u, y, out) => { const [x, z] = at(u, out); return [x, y, z]; };
    const pane = (u, y, w, h) => {
      paint(white, u, y, w, h, 0.095);
      place('glass', '#46768a', u, y + 0.055, w - 0.1, h - 0.11, 0.12);
      paint(white, u, y + h / 2, w, 0.035, 0.14);
      paint(white, u, y, 0.035, h, 0.14);
      for (const s of [-1, 1]) paint(shutter, u + s * (w / 2 + 0.095), y, 0.16, h, 0.08);
    };
    for (let y = 0.25; y < top + rise - 0.1; y += 0.16)
      paint('#755037', mid, y, len * Math.min(1, (top + rise - y) / rise), 0.012, 0.04);
    for (const u of [-0.34, len + 0.34])
      k.tube('paint', white, point(u, top - 0.08, 0.28), point(mid, top + rise, 0.28), 0.075, 0.075);
    pane(mid, top + 0.12, 0.56, Math.min(0.62, rise * 0.45));
    paint(white, door, 0, 0.9, 1.28, 0.12);
    paint(accent, door, 0, 0.74, 1.21, 0.16);
    for (const s of [-1, 1]) {
      const u = door + s * 0.14;
      for (const h of [0.72, 0.92]) place('glass', '#6095a3', u, h, 0.23, 0.16, 0.18);
      paint(shutter, u, 0.22, 0.21, 0.35, 0.18);
    }
    paint('#e8b752', door + 0.28, 0.6, 0.06, 0.06, 0.22);
    paint(white, mid, 0, len, 0.15, 0.74);
    paint('#d6c2a7', door, 0, 1.08, 0.08, 0.88);
    paint(white, mid, 1.31, len + 0.15, 0.1, 0.88);
    k.quad('c_slate', '#ffffff', point(0, 1.57, 0), point(len, 1.57, 0),
      point(len, 1.41, 0.87), point(0, 1.41, 0.87));
    for (const s of [-1, 1]) {
      const start = door + s * 0.57, end = s < 0 ? 0.09 : len - 0.09;
      const w = Math.abs(end - start), centre = (start + end) / 2;
      for (const u of [start, end]) paint(white, u, 0.12, 0.105, 1.2, 0.105, 0.6);
      paint(white, centre, 0.55, w, 0.06, 0.1, 0.6);
      const rails = Math.ceil(w / 0.22);
      for (let j = 1; j < rails; j++) paint(white, start + s * w * j / rails, 0.13, 0.044, 0.45, 0.06, 0.62);
      const bays = Math.ceil(w / 2.25);
      for (let j = 0; j < bays; j++) {
        const u = start + s * (j + 0.5) * w / bays;
        pane(u, 0.44, Math.min(0.94, w / bays - 0.38), 0.73);
        if (!yard) continue;
        for (const dx of [-0.19, 0, 0.19]) {
          k.shape('paint', '#386338', geo.leaves, ...point(u + dx, 0.19, 0.83), 0.38, 0.39, 0.35);
          k.shape('paint', dx ? '#ee5436' : '#ffd450', geo.leaves, ...point(u + dx, 0.33, 0.93), 0.09, 0.1, 0.09);
        }
      }
      if (!yard) continue;
      const u = door + s, [x, z] = at(u, 1.58);
      if (s === 1 && town.tiles[Math.floor(z)]?.[Math.floor(x)] === T.FENCE) {
        paint('#865331', u, 0, 0.08, 0.81, 0.08, 1.52);
        paint(accent, u, 0.78, 0.31, 0.21, 0.42, 1.35);
        paint('#cd281e', u + 0.16, 0.89, 0.03, 0.23, 0.03, 1.52);
        paint('#cd281e', u + 0.16, 1.06, 0.03, 0.08, 0.13, 1.52);
      }
    }
  }
  function pickets(k, geo, x, z, dx, dz) {
    for (const t of [0.25, 0.5, 0.75]) {
      const X = x + dx * t, Z = z + dz * t;
      k.box('paint', '#fff2d1', X, 0.03, Z, 0.1 + dx * 0.06, 0.59, 0.1 + dz * 0.06);
      k.shape('paint', '#fff2d1', geo.spire, X, 0.67, Z, 0.1 + dx * 0.06, 0.1, 0.1 + dz * 0.06);
    }
  }
  return { palette, map, porch, pickets };
})();
