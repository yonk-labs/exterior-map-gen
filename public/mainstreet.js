// The flat map and 3D fronts use the same shop names, colours and enamel signs.
const mainStreet = (() => {
  const { designs, board, cream, red, brass, ink } = shopArt;
  const enamel = ['#c72d24', '#31bdb6', '#f1b52f', '#3877b5', '#ed897c', '#358363', '#ffedca', '#713555'];
  function carColor(seed, x, y) {
    const hash = Math.imul(seed ^ Math.imul(x, 73856093) ^ Math.imul(y, 19349663), 2654435761);
    return enamel[(hash >>> 16) % enamel.length];
  }

  // The three period models have red, turquoise and green paint baked into their maps.
  // Use its chroma as a mask so the instance colour leaves glass, tyres and chrome alone.
  const finishes = new WeakMap();
  function carMaterial(source, name) {
    if (finishes.has(source)) return finishes.get(source);
    const material = source.clone();
    const redBody = name === 'conv50';
    material.customProgramCacheKey = () => 'enamel:' + name;
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        vec3 texel = diffuseColor.rgb;
        float paint = ${redBody ? 'texel.r - max(texel.g,texel.b)' : 'texel.g - texel.r - max(0.0, texel.b - texel.g)'};
        float lightness = ${redBody ? 'texel.r / 0.72' : name === 'truck50' ? 'texel.g / 0.23' : 'texel.g / 0.49'};
        float mask = smoothstep(0.025, 0.13, paint) * smoothstep(0.30, 0.63, paint / max(0.01, max(texel.r, texel.g)));
        ${name === 'truck50' ? 'mask *= smoothstep(0.0, 0.18, (texel.g - texel.b) / max(0.01, texel.g));' : ''}
        diffuseColor.rgb = mix(texel, vColor.rgb * lightness, mask);
      `);
    };
    finishes.set(source, material);
    return material;
  }
  function mapSign(ctx, b, x, y, size) {
    const width = Math.min(b.w * size - 4, 134);
    if (ctx.measureText(b.name).width <= width * 0.76) {
      ctx.drawImage(board(b.name), x - width / 2, y - 10, width, 20);
      return;
    }
    // Long names need two lines on small lots. Keep the label inside its own walls.
    const words = b.name.split(' '), last = words.pop();
    const lines = words.length ? [words.join(' '), last] : [last];
    ctx.save();
    ctx.fillStyle = designs[b.name]?.[0] || '#235a62';
    ctx.strokeStyle = cream; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x - width / 2, y - 14, width, 28, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = cream;
    lines.forEach((line, i) => ctx.fillText(line, x, y + 1 + 12 * (i - (lines.length - 1) / 2), width - 5));
    ctx.restore();
  }

  // Paint along the outside edge of each landmark wall, leaving the door tile clear.
  function mapShop(ctx, b, size) {
    const [dx, dy] = b.door, horizontal = dy === b.y || dy === b.y + b.h - 1;
    const end = horizontal ? dy !== b.y : dx !== b.x;
    ctx.save();
    ctx.translate((horizontal ? b.x : dx) * size, (horizontal ? dy : b.y) * size);
    if (!horizontal) ctx.transform(0, 1, 1, 0, 0, 0);
    const [accent, family] = designs[b.name];
    const width = size / 3, y = end ? size * 0.55 : 1;
    for (let i = 0; i < (horizontal ? b.w : b.h) * 3; i++) {
      if (Math.floor(i / 3) === (horizontal ? dx - b.x : dy - b.y)) continue;
      ctx.fillStyle = family === 'awning' && i % 2 ? cream : accent;
      ctx.fillRect(i * width, y, width, size * 0.4);
      if (family !== 'awning') {
        ctx.fillStyle = family === 'cinema' ? '#ffdb52' : cream;
        ctx.fillRect(i * width + 1, y + 2, width - 2, family === 'portico' ? size * 0.32 : 2);
      }
    }
    ctx.restore();
  }

  function shopfront(k, front, name, top, place, geo) {
    const { len, door, at } = front, mid = len / 2;
    const [accent, family, symbol, item = symbol] = designs[name];
    const point = (u, y, out) => { const [x, z] = at(u, out); return [x, y, z]; };
    const [x, z] = at(mid, 0), [ox, oz] = at(mid, 1);
    const facing = oz - z - (ox - x); // left to right from the street
    const panel = (key, art, u, y, w, h, out) =>
      k.panel(key, art, (s, t) => point(u + facing * (s - 0.5) * w, y + t * h, out));
    const paint = (col, ...args) => place('paint', col, ...args);
    const band = (col, y, h, depth) => paint(col, mid, y, len, h, depth);
    const glow = (col, u, y, w, h, out) => place('glow', col, u, y, w, h, 0.04, out);
    const sign = (y, depth, w = 4.8, h = 0.52) => panel(name, board(name), mid, y, Math.min(w, len - 0.24), h, depth);
    const longSide = door < mid ? 1 : -1;
    const corner = longSide > 0 ? len - 0.42 : 0.42;

    // A sign perpendicular to the wall reads from both approaches along the sidewalk.
    function blade(key, art, u, y, w, h, out, offset = 0.035) {
      for (const side of [-1, 1]) k.panel(key, art, (s, t) =>
        point(u + side * offset, y + t * h, out + facing * side * (0.5 - s) * w));
    }
    function vertical(word, u) {
      const art = shopArt.vertical(word);
      // Mount on three separate faces so the side lettering never crosses the front.
      paint(ink, u, 1.8, 0.66, 2.44, 0.93);
      panel(word, art, u, 1.98, 0.66, 2.25, 0.93);
      blade(word, art, u, 1.98, 0.64, 2.25, 0.59, 0.35);
    }
    function pilaster(u, height, col) {
      paint(col, u, 0, 0.19, height, 0.31);
      for (const y of [0, height - 0.15]) {
        paint(col, u, y, 0.32, 0.15, 0.38);
        paint(brass, u, y + 0.06, 0.34, 0.035, 0.41);
      }
    }

    // Work outwards from the real entrance. The narrow bay on either side can be under a tile wide.
    paint(accent, door, 0.08, 0.75, 1.03, 0.16);
    place('glass', '#46939a', door, 0.58, 0.6, 0.43, 0.19);
    paint(brass, door + 0.26, 0.38, 0.05, 0.2, 0.22);
    for (const side of [-1, 1]) {
      const a = side < 0 ? 0.14 : door + 0.47, b = side < 0 ? door - 0.47 : len - 0.14;
      const span = b - a, centre = (a + b) / 2;
      if (span < 0.25) continue;
      if (family === 'cinema') {
        paint('#64202a', centre, 0, span, 1.2, 0.15);
        const bays = Math.max(1, Math.floor(span / 1.08)), w = span / bays;
        for (let j = 0; j < bays; j++) {
          const u = a + (j + 0.5) * w;
          if (side === longSide && j === Math.floor(bays / 2) && w > 0.95) {
            paint(red, u, 0, 0.88, 1.17, 0.47);
            place('glass', '#438b8d', u, 0.43, 0.76, 0.64, 0.50);
            paint(brass, u, 0.38, 0.94, 0.08, 0.55);
            panel('tickets', shopArt.display('tickets'), u, 0.65, 0.77, 0.38, 0.5);
          } else {
            const matinee = (j % 2 === 0) === (side > 0);
            panel('poster:' + matinee, shopArt.poster(matinee), u, 0.16, Math.min(0.65, w - 0.06), 0.93, 0.16);
          }
        }
        continue;
      }
      if ((family === 'gas' || name === "Pip's Garage") && side === longSide) {
        paint(ink, centre, 0, span, 1.18, 0.12);
        for (let j = 0; j < 7; j++) paint('#9ab7ad', centre, j * 0.16, span - 0.16, 0.145, 0.16);
        for (let j = 1; j < 5; j++) place('glass', '#397287', a + span * j / 5, 0.74, span * 0.16, 0.23, 0.2);
        continue;
      }
      const bays = Math.ceil(span / 1.65), w = span / bays;
      paint(cream, centre, 0.17, span, 0.98, 0.1);
      for (let i = 0; i < bays; i++) {
        const u = a + w * (i + 0.5);
        place('glass', '#46939a', u, 0.25, w - 0.07, 0.84, 0.13);
        paint(accent, u, 0.24, w, 0.09, 0.18);
        paint(brass, u, 0.87, w, 0.035, 0.15);
        const featured = side === longSide && i === Math.floor(bays / 2);
        const show = family !== 'portico' && bays >= 3 && featured && item !== 'vacancy' ? 'Open' : item;
        if (family === 'portico' && i) pilaster(a + w * i, 1.2, '#f3dca7');
        if (family === 'school') {
          for (const dx of [-0.2, 0.2]) paint(cream, u + w * dx, 0.25, 0.035, 0.84, 0.16);
          paint(cream, u, 0.62, w, 0.045, 0.16);
        } else if (show === 'vault' || (show === 'vacancy' && !featured)) {
          for (const s of [-1, 0, 1]) paint(brass, u + s * w * 0.25, 0.32, 0.035, 0.76, 0.17);
        } else {
          panel('display:' + show, shopArt.display(show), u, 0.33, w - 0.08, 0.54, 0.13);
        }
      }
    }

    const rod = (col, a, b, radius) => k.tube('paint', col, point(...a), point(...b), radius, radius);
    function pennant(u, y, out, col) {
      rod(ink, [u, y, out], [u, y + 0.55, out], 0.02);
      k.tri('paint', col, point(u, y + 0.55, out), point(u, y + 0.32, out), point(u + 0.45, y + 0.44, out));
    }
    if (family === 'school') {
      for (const u of [0.17, len - 0.17, door - 0.56, door + 0.56]) pilaster(u, 1.34, cream);
      for (let i = 0; i < 3; i++) paint('#d7bfa0', door, 0.05 * i, 1.65 - i * 0.1, 0.05, 0.74 - i * 0.16);
      band(cream, 1.21, 0.67, 0.38);
      sign(1.29, 0.39, 4.8, 0.51);
      const y = top + 0.22;
      place('c_redbrick', '#ffffff', mid, top, 1.28, 1.45, 1.28, -1.05);
      for (const h of [y, y + 1.11]) paint(cream, mid, h, 1.41, 0.13, 1.41, -1.11);
      panel('clock', shopArt.badge('clock'), mid, y + 0.15, 0.91, 0.91, 0.24);
      k.shape('c_slate', '#ffffff', geo.spire, ...point(mid, y + 1.63, -0.41), 1.57, 0.78, 1.57);
      pennant(mid, y + 2, -0.41, red);
      return;
    }
    if (family === 'gas') {
      // Streamlined canopy and winged tyre crest, with the pump island clear of the door.
      band(red, 1.24, 0.25, 0.96);
      band(cream, 1.33, 0.08, 1);
      band(cream, 1.49, 0.49, 0.32);
      sign(1.51, 0.34, 3.5, 0.44);
      for (let j = 0; j < 3; j++) paint(red, mid, 1.96 + j * 0.09, 1.42 + j * 0.35, 0.085, 0.31);
      panel('wheel', shopArt.badge('wheel'), mid, 1.89, 0.66, 0.66, 0.35);
      for (const u of [0.12, len - 0.12]) paint(cream, u, 0, 0.08, 1.26, 0.08, 0.8);
      const island = corner - longSide * 0.59;
      paint(red, island, 0, 1.4, 0.09, 0.41, 0.45);
      for (const s of [-1, 1]) {
        const u = island + s * 0.33;
        paint(red, u, 0.08, 0.32, 0.77, 0.28, 0.52);
        paint(brass, u, 0.8, 0.34, 0.05, 0.3, 0.51);
        panel('pump', shopArt.pump(), u, 0.42, 0.28, 0.34, 0.8);
        k.shape('glow', '#ffe7b5', geo.leaves, ...point(u, 0.99, 0.66), 0.26, 0.26, 0.26);
        const hose = [[0.14,0.66],[0.23,0.72],[0.28,0.58],[0.29,0.22],[0.24,0.16],[0.16,0.27]];
        for (let j = 1; j < hose.length; j++) {
          const end = ([x,y]) => [u + s * x, y, 0.65];
          rod(ink, end(hose[j-1]), end(hose[j]), 0.023);
        }
      }
      return;
    }
    if (family === 'cinema') {
      // Deco fins behind a projecting marquee and a vertical neon blade.
      for (let j = -3; j <= 3; j++) {
        const h = 2.4 - Math.abs(j) * 0.4, u = mid + j * 0.46;
        paint(j % 2 ? red : cream, u, 1.7, 0.47, h, 0.26);
        glow('#ffcb53', u, 1.76, 0.075, h - 0.15, 0.26);
      }
      vertical('BIJOU', mid);
      band(ink, 1.14, 0.86, 0.84);
      band(red, 1.18, 0.79, 0.89);
      const lights = Math.ceil(len / 0.21);
      for (let j = 0; j < lights; j++) for (const y of [1.2, 1.88])
        glow('#ffe686', (j + 0.5) * len / lights, y, 0.065, 0.065, 0.9);
      panel('programme', shopArt.programme(), mid, 1.29, Math.min(5, len - 0.3), 0.56, 0.9);
      for (const u of [0.18, len - 0.18]) {
        pilaster(u, 1.17, red);
        glow('#ffd65e', u, 0.2, 0.05, 0.78, 0.31);
      }
      return;
    }
    if (family === 'portico') {
      const stone = '#f3dca7';
      for (const u of [0.22, len - 0.22, door - 0.62, door + 0.62]) pilaster(u, 1.21, stone);
      band(stone, 1.19, 0.6, 0.52);
      band(accent, 1.21, 0.525, 0.57);
      sign(1.23, 0.58, 4.1, 0.48);
      // A shallow triangular pediment with a book seal or clock.
      const peak = 1.85 + Math.min(1.1, len * 0.19);
      for (const u of [0, len]) {
        const a = point(u, 1.78, 0.51), b = point(mid, peak, 0.51);
        k.tri('paint', stone, a, b, point(mid, 1.78, 0.51));
        k.tube('paint', accent, a, b, 0.065, 0.065);
        k.quad('paint', accent, a, b, point(mid, peak, 0), point(u, 1.78, 0));
      }
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++)
        paint(brass, mid + side * 0.82, 1.92 + i * 0.09, 0.87 - i * 0.24, 0.04, 0.07, 0.51);
      panel(symbol, shopArt.badge(symbol), mid, 1.81, 0.64, 0.64, 0.61);
      return;
    }
    if (family === 'awning') {
      const stripes = 2 * Math.round(len / 0.72) + 1, width = len / stripes;
      for (let i = 0; i < stripes; i++) {
        const a = i * width, b = a + width, colour = i % 2 ? cream : accent;
        k.quad('paint', colour, point(a, 1.35, 0.08), point(b, 1.35, 0.08), point(b, 1.16, 0.65), point(a, 1.16, 0.65));
        paint(colour, a + width / 2, 1.04, width, 0.12, 0.04, 0.63);
      }
      band(accent, 1.32, 0.56, 0.24);
      sign(1.34, 0.24);
    } else {
      const neon = family === 'neon', service = family === 'service';
      band(accent, 1.12, 0.69, 0.25);
      for (const h of [1.13, 1.73]) {
        if (neon) glow('#ffcc71', mid, h, len, 0.05, 0.26);
        else paint(cream, mid, h, len, 0.075, service ? 0.55 : 0.35);
      }
      sign(1.22, 0.27, 4.5, 0.49);
      if (family === 'deco') {
        for (const u of [0.2, len - 0.2]) pilaster(u, top + 0.5, cream);
        paint(accent, mid, top, len * 0.63, 0.59, 0.22);
        paint(brass, mid, top + 0.59, len * 0.65, 0.08, 0.26);
      }
    }
    if (name === 'Starlite Motel') vertical('MOTEL', corner);
    else if (name === 'WFM Radio') {
      for (const s of [-1, 1]) {
        k.tube('paint', red, point(mid + s * 0.58, top, -0.42), point(mid, top + 2.4, -0.42), 0.05, 0.03);
        for (let j = 0; j < 4; j++) k.tube('paint', cream,
          point(mid + s * (4-j)*0.145, top + j*0.6, -0.42), point(mid - s * (3-j)*0.145, top + (j+1)*0.6, -0.42), 0.025, 0.025);
      }
      glow('#ff4023', mid, top + 2.4, 0.14, 0.14, -0.42);
    } else if (symbol !== 'star') {
      paint(ink, corner, 2.38, 0.07, 0.07, 0.98);
      paint(ink, corner, 1.87, 0.07, 0.56, 0.12);
      blade(symbol, shopArt.badge(symbol), corner, 1.68, 0.72, 0.72, 0.61);
    }
  }

  function lamp(k, geo, x, z) {
    k.shape('paint', ink, geo.barrel, x, 0.15, z, 0.23, 0.3, 0.23);
    k.box('paint', ink, x, 0, z, 0.085, 1.68, 0.085);
    for (const y of [0.3, 1.63, 2.03]) k.shape('paint', brass, geo.barrel, x, y, z, 0.19, 0.08, 0.19);
    k.shape(k.night ? 'lamp' : 'glow', '#ffe09a', geo.leaves, x, 1.83, z, 0.36, 0.4, 0.36);
  }
  // The street zigzags. Only stripe a straight run with a pavement on both sides.
  function street(k, geo, at, x, y, width) {
    const road = t => t === T.ROAD || t === T.COVER;
    const dir = road(at(x, y + 1)) ? 1 : -1;
    if (!road(at(x, y + dir))) return;
    const curb = y + 0.5 + dir * 0.47;
    k.box('paint', cream, x + 0.5, 0, curb, 1, 0.04, 0.08);
    if (at(x, y - dir) === T.WALL && at(x - 1, y - dir) !== T.WALL && at(x - 1, y - dir) !== T.DOOR)
      lamp(k, geo, x + 0.18, curb - dir * 0.11);
    if (dir < 0 || at(x, y + width + 1) !== T.PLAZA) return;
    for (let i = 1; i <= width; i++) if (!road(at(x, y + i))) return;
    if (x % 12 === 5) {
      for (let i = 0; i < width * 2; i++) k.box('paint', '#e2cba6', x + 0.5, 0, y + 1.25 + i / 2, 0.85, 0.008, 0.22);
    } else if (x % 2 === 0) k.box('paint', '#f5c56a', x + 0.5, 0, y + 1 + width / 2, 0.88, 0.008, 0.055);
  }
  return { mapSign, mapShop, shopfront, lamp, street, carColor, carMaterial };
})();
