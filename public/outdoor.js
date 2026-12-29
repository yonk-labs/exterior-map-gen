// Main Street's outdoor attractions share lot coordinates, fencing and illuminated signs.
const outdoorLots = (() => {
  const { cream, red, ink, brass } = shopArt;
  // An outdoor lot. Depth runs back from the street, independent of the lot's storey count.
  function draw(k, geo, front, depth, name, park) {
    const { len, at, flip } = front, mid = len / 2;
    const point = (u, y, d) => { const [x, z] = at(u, -d); return [x, y, z]; };
    const [x, z] = at(mid, 0), [ox, oz] = at(mid, 1), facing = oz - z - (ox - x);
    const panel = (key, art, u, y, w, h, d, back = false) =>
      k.panel(key, art, (s, t) => point(u + (back ? -1 : 1) * facing * (s - 0.5) * w, y + t * h, d));
    const box = (col, u, y, d, w, h, thick, mat = 'paint') => {
      const [x, z] = at(u, -d);
      k.box(mat, col, x, y, z, flip ? thick : w, h, flip ? w : thick);
    };
    const rod = (col, a, b, r) => k.tube('paint', col, point(...a), point(...b), r, r);
    const bulb = (u, y, d) => box('#ffe071', u, y - 0.042, d, 0.084, 0.084, 0.084, 'glow');
    const lot = { k, geo, front, depth, name, point, box, rod, panel, bulb };
    if (shopArt.designs[name][1] === 'drivein') driveIn(lot, park);
    else fairground(lot);
  }

  function fairground({ k, geo, front, depth, name, point, box, rod, panel, bulb }) {
    const { len } = front, mid = len / 2;
    box('#efd1ad', mid, 0, depth / 2, len, 0.055, depth, 'c_pave');

    // Set the paired A-frames outside the moving parts. Leave room for the lowest car.
    const radius = Math.min(2.55, (len - 0.86) / 2), cy = radius + 0.83, centre = depth * 0.56;
    const rim = (j, d, r = radius) => [mid + Math.sin(j * Math.PI/12) * r, cy + Math.cos(j * Math.PI/12) * r, d];
    for (const side of [-1, 1]) {
      const d = centre + side * 0.29;
      for (const s of [-1, 1]) {
        const u = mid + s * radius * 0.68;
        box('#b4a698', u, 0.055, centre + side * 0.66, 0.5, 0.17, 0.42);
        rod(red, [u, 0.19, centre + side * 0.66], [mid, cy, centre + side * 0.47], 0.11);
      }
      for (let j = 0; j < 24; j++) {
        rod(brass, rim(j, d), rim(j + 1, d), 0.049);
        if (j % 2 === 0) {
          rod(red, [mid, cy, d], rim(j, d), 0.037);
          for (const r of [0.44, 0.72]) bulb(...rim(j, d + side * 0.04, r * radius));
        }
        bulb(...rim(j, d + side * 0.055));
      }
      panel('star', shopArt.badge('star'), mid, cy - 0.35, 0.7, 0.7, centre + side * 0.6, side > 0);
    }
    rod(ink, [mid, cy, centre - 0.59], [mid, cy, centre + 0.59], 0.14);
    for (let j = 0; j < 24; j += 2) {
      const [u, y] = rim(j, centre), col = [red, '#208682', '#ee922e'][(j / 2) % 3];
      rod(ink, rim(j, centre - 0.29), rim(j, centre + 0.29), 0.04);
      for (const d of [centre - 0.22, centre + 0.22])
        for (const s of [-1, 1]) rod(ink, [u, y, d], [u + s*0.16, y-0.28, d], 0.022);
      box(col, u, y-0.44, centre, 0.42, 0.22, 0.48);
      box(cream, u, y-0.25, centre, 0.45, 0.05, 0.51);
      k.shape('paint', col, geo.cone, ...point(u, y+0.055, centre), 0.56, 0.19, 0.54);
    }
    box('#996446', mid, 0.055, centre, radius * 1.03, 0.2, 1.55, 'c_planks');

    // A low perimeter rail keeps the ride visible all the way down to its footings.
    function fence(a, b, d, end) {
      const n = Math.ceil(Math.hypot(b - a, end - d) / 0.24);
      for (let j = 0; j <= n; j++)
        box(cream, a + (b - a) * j/n, 0.055, d + (end - d) * j/n, 0.066, 0.48, 0.066);
      for (const y of [0.15, 0.51]) rod(red, [a,y,d], [b,y,end], 0.039);
    }
    fence(0, 0, 0.08, depth);
    fence(len, len, 0.08, depth);
    fence(0, len, depth, depth);
    const gate = front.door, span = Math.min(2.65, len - 1.4);
    fence(0, gate - 0.52, 0.08, 0.08);
    fence(gate + 0.52, len, 0.08, 0.08);
    for (const s of [-1, 1]) {
      box(red, gate + s * 0.52, 0.05, 0.08, 0.105, 1.66, 0.105);
      for (const h of [0.45, 0.57]) box(brass, gate + s * 0.25, h, 0.08, 0.51, 0.045, 0.06);
    }
    box(red, gate, 1.5, 0.08, span, 0.47, 0.15);
    panel(name, shopArt.board(name), gate, 1.53, span, 0.41, -0.005);
    for (let j = 0; j <= 12; j++) bulb(gate + (j/12 - 0.5) * (span - 0.08), 1.98, 0.035);

    // Front booths face the street. The rear pair sits beyond the wheel's footings.
    const long = gate < mid ? 1 : -1;
    const sideX = (s, w) => s < 0 ? w/2 + 0.08 : len - w/2 - 0.08;
    function booth(item, u, d, w, col) {
      const game = item === 'Balloon Darts' || item === 'Bottle Toss';
      box(col, u, 0.06, d, w, 0.39, 0.63);
      box(col, u, 0.45, d+0.27, w, 0.85, 0.08);
      for (let j = 0; j < 9; j++) {
        const x = u + (j-4)*w/9;
        const stripe = j%2 ? cream : col;
        box(stripe, x, 0.07, d-0.32, w/9, 0.37, 0.035);
        box(stripe, x, 1.31, d, w/9, 0.09, 0.84);
        bulb(x, 1.32, d-0.43);
      }
      box(brass, u, 0.44, d-0.26, w+0.06, 0.07, 0.32);
      for (const s of [-1,1]) box(col, u + s*(w/2-0.035), 0.5, d-0.29, 0.06, 0.86, 0.06);
      box(col, u, 1.04, d-0.32, w, 0.25, 0.09);
      panel('booth:' + item, shopArt.fairSign(item,col), u, 1.045, w, 0.24, d-0.37);
      if (game) {
        box('#34233a', u, 0.46, d+0.21, w-0.08, 0.68, 0.04);
        if (item === 'Balloon Darts') {
          for (let j = -2; j <= 2; j++) for (let r = 0; r < 3; r++) {
            const tint = ['#e73721','#4acade','#ffcc35','#ee6393','#6ad760'][(j+2+r*2)%5];
            k.shape('paint', tint, geo.leaves, ...point(u+j*w/5, 0.58+r*0.18, d+0.1), 0.15, 0.18, 0.14);
          }
        } else {
          box(brass, u, 0.51, d+0.03, w, 0.05, 0.24);
          for (let r = 0; r < 3; r++) for (let j = 0; j < 3-r; j++) {
            const x = u + (j-1+r/2)*0.23, y = 0.56 + 0.16*r;
            k.shape('paint', cream, geo.barrel, ...point(x, y+0.06, d), 0.115, 0.12, 0.115);
            k.shape('paint', red, geo.barrel, ...point(x, y+0.14, d), 0.064, 0.05, 0.064);
          }
          for (const dx of [-0.13,0,0.13]) k.shape('paint', '#fff5d5', geo.leaves, ...point(u+dx,0.57,d-0.33),0.12,0.12,0.12);
        }
      } else {
        box('#255655', u, 0.47, d+0.13, w-0.08, 0.62, 0.05, 'glass');
        const display = item === 'Hot Dogs' ? 'hotdogs' : 'popcorn';
        panel('display:' + display, shopArt.display(display), u, 0.49, w-0.12, 0.54, d-0.03);
      }
    }
    const wide = Math.max(gate, len - gate), narrow = len - wide;
    const gameWidth = Math.min(1.65, wide-0.81);
    booth('Balloon Darts', sideX(long,gameWidth), 0.55, gameWidth, '#107078');
    if (narrow >= 1.86) {
      const foodWidth = Math.min(1.48,narrow-0.81);
      booth('Hot Dogs', sideX(-long,foodWidth), 0.55, foodWidth, '#b12b21');
    }
    booth('Bottle Toss', sideX(-long,1.58), depth-0.51, 1.58, '#433889');
    booth(narrow < 1.86 ? 'Hot Dogs' : 'Popcorn', sideX(long,1.5), depth-0.51, 1.5, '#ad3823');

    // A ticket window beside the gate on roomy lots, a sign on the gate on narrow ones.
    if (wide >= 3.28) {
      const u = gate + long*1.05;
      box(red, u, 0.055, 0.55, 0.82, 1.02, 0.71);
      for (let i = -2; i <= 2; i++) box(cream, u + i*0.16, 0.06, 0.55, 0.08, 1.01, 0.74);
      box('#275659', u, 0.52, 0.14, 0.78, 0.52, 0.06, 'glass');
      box(brass, u, 0.48, 0.1, 0.88, 0.08, 0.28);
      panel('display:tickets', shopArt.display('tickets'), u, 0.55, 0.78, 0.46, 0.1);
      const edge = j => point(u+0.49*Math.cos(j*Math.PI/6),1.06,0.55+0.49*Math.sin(j*Math.PI/6));
      for (let j = 0; j < 12; j++)
        k.tri('paint', j%2 ? red : cream, edge(j), edge(j+1), point(u,1.55,0.55));
    } else panel('display:tickets', shopArt.display('tickets'), gate, 0.33, 0.85, 0.39, 0.02);

    for (const s of [-1,1]) {
      const u = s < 0 ? 0.09 : len-0.09;
      const high = j => 1.97 - 0.34*Math.sin(j*Math.PI/12);
      const along = j => 0.55 + (depth-1.06)*j/12;
      for (const j of [0,12]) {
        rod(ink, [u,0.055,along(j)], [u,2.24,along(j)], 0.023);
        k.tri('paint', red, point(u,2.24,along(j)), point(u,2.02,along(j)), point(u-s*0.4,2.13,along(j)));
      }
      for (let j = 0; j < 12; j++) {
        rod(ink, [u,high(j),along(j)], [u,high(j+1),along(j+1)], 0.01);
        bulb(u,high(j),along(j));
        k.tri('paint', [red,brass,'#208682'][j%3], point(u,high(j),along(j)), point(u,high(j+1),along(j+1)),
          point(u,high(j+0.5)-0.21,along(j+0.5)));
      }
    }
  }

  function driveIn({ k, front, depth, name, point, box, rod, panel, bulb }, park) {
    const { len, door } = front, mid = len / 2;
    box('#c1d594', mid, 0, depth / 2, len, 0.055, depth, 'c_grass');

    // The screen faces the entrance. The trusses and back stays stand on the back edge of the field.
    const w = Math.min(7.6, len - 0.7), h = w / 2, bottom = 1.08, screen = depth - 0.46;
    for (const side of [-1, 1]) {
      const u = mid + side * w / 2, v = u + side * 0.24;
      for (const x of [u, v]) rod(ink, [x, 0.05, screen], [x, bottom + h, screen], 0.042);
      const step = (bottom + h) / 6;
      for (let j = 0; j < 6; j++)
        rod(ink, [j%2 ? u : v, j*step, screen], [j%2 ? v : u, (j+1)*step, screen], 0.024);
      rod(ink, [u, 0.05, depth - 0.07], [u, bottom + h, screen], 0.043);
      rod(ink, [u, 0.05, screen], [mid, bottom, screen], 0.036);
    }
    box(ink, mid, bottom - 0.06, screen, w + 0.12, h + 0.12, 0.13);
    panel('sky:' + k.night, shopArt.screen(k.night), mid, bottom, w, h, screen - 0.07);

    // White stall boundaries, wheel stops and a window speaker between cars.
    const spaces = Math.max(2, Math.floor((len - 0.4) / 1.17)), pitch = (len - 0.4) / spaces;
    const rows = Math.max(1, Math.floor((depth - 1.54) / 2.55));
    const length = Math.min(2.24, depth - 1.72);
    for (let row = 0; row < rows; row++) {
      const end = screen - 0.21 - row * 2.55;
      for (let j = 0; j <= spaces; j++) {
        const edge = 0.2 + j * pitch, u = edge + pitch / 2;
        box(cream, edge, 0.056, end - length / 2, 0.048, 0.014, length);
        if (j === spaces) continue;
        box(cream, u, 0.056, end, pitch, 0.014, 0.047);
        box('#cac0a0', u, 0.055, end - 0.085, 0.68, 0.065, 0.11);
        if (j % 2 === 1) {
          box(ink, edge, 0.055, end - 0.69, 0.037, 0.52, 0.037);
          box('#8baca8', edge, 0.54, end - 0.69, 0.16, 0.15, 0.1);
        }
        if ((row + j) % 2 === 0) {
          const [x, , z] = point(u, 0, end - length / 2);
          const [tx, , tz] = point(u, 0, end);
          park(x, z, Math.atan2(z - tz, tx - x));
        }
      }
    }

    // A small box office beside the entrance leaves a clear view down the parking rows.
    const left = door >= mid, booth = left ? 0.78 : len - 0.78;
    box('#e7bf83', booth, 0.055, 0.55, 1.31, 0.97, 0.86);
    box(red, booth, 0.055, 0.55, 1.36, 0.3, 0.89);
    box('#22656f', booth, 0.39, 0.55, 1.34, 0.55, 0.9, 'glass');
    box(brass, booth, 0.33, 0.55, 1.4, 0.07, 1.02);
    for (const s of [-1, 1]) box(red, booth + s*0.64, 0.35, 0.1, 0.06, 0.68, 0.06);
    panel('display:tickets', shopArt.display('tickets'), booth, 0.42, 1, 0.46, 0.09);
    for (let i = -4; i <= 4; i++) {
      const u = booth + i * 0.17;
      box(i%2 ? cream : red, u, 0.98, 0.51, 0.17, 0.12, 1.08);
      bulb(u, 1.04, -0.035);
    }
    const sign = left ? 1.19 : len - 1.19;
    box(red, sign, 1.1, 0.18, 2.32, 0.43, 0.14);
    panel(name, shopArt.board(name), sign, 1.12, 2.32, 0.39, 0.1);
    panel('star', shopArt.badge('star'), booth, 1.5, 0.4, 0.4, 0.13);
    box('#e6c395', door, 0.055, 0.51, 1.18, 0.008, 1, 'c_pave');
    for (let j = -3; j <= 3; j++) box(j%2 ? red : cream, door + j*0.16, 0.48, 0.09, 0.16, 0.07, 0.065);
    for (const s of [-1, 1]) box(red, door + s * 0.56, 0.055, 0.09, 0.08, 0.54, 0.08);
    for (const side of [0.05, len - 0.05]) {
      const posts = Math.ceil(depth / 1.25);
      for (let i = 0; i <= posts; i++)
        box('#835736', side, 0.05, (depth - 0.12)*i/posts + 0.06, 0.09, 0.44, 0.09);
      for (const y of [0.18, 0.37]) box('#b68c56', side, y, depth/2, 0.06, 0.07, depth);
    }
  }

  function isOutdoor(b) {
    const family = shopArt.designs[b.name]?.[1];
    return !!TEMPLATES.mainstreet.storefront[family]?.outdoor;
  }
  function map(ctx, b, size) {
    const [x,y] = b.door, vertical = x === b.x || x === b.x+b.w-1;
    const end = vertical ? x !== b.x : y !== b.y;
    const len = vertical ? b.h : b.w, depth = vertical ? b.w : b.h;
    const gate = vertical ? y-b.y : x-b.x;
    const drive = shopArt.designs[b.name][1] === 'drivein';
    ctx.save();
    ctx.translate(b.x*size,b.y*size);
    ctx.scale(size,size);
    if (vertical) ctx.transform(0,1,1,0,0,0);
    if (end) { ctx.translate(0,depth); ctx.scale(1,-1); }
    ctx.fillStyle = drive ? '#809949' : '#dba774';
    ctx.fillRect(0.05,0.05,len-0.1,depth-0.1);
    ctx.fillStyle = '#60402c';
    for (let j = 0; j < depth; j++) for (let i = 0; i < len; i++) {
      if ((i && j && i < len-1 && j < depth-1) || (!j && i === gate)) continue;
      ctx.fillRect(i+0.05,j+0.05,0.9,0.9);
      ctx.fillStyle = cream;
      ctx.fillRect(i+0.17,j+0.17,0.66,0.66);
      ctx.fillStyle = '#60402c';
    }
    ctx.fillStyle = '#ffc440'; ctx.fillRect(gate,0,1,1);
    if (drive) {
      ctx.fillStyle = ink; ctx.fillRect(0.23,depth-0.75,len-0.46,0.47);
      ctx.fillStyle = cream; ctx.fillRect(0.32,depth-0.68,len-0.64,0.32);
      for (let i = 1; i < len; i++) ctx.fillRect(i-0.03,1,0.06,depth-2);
    } else {
      const r = Math.min(len,depth)*0.35;
      ctx.beginPath(); ctx.arc(len/2,depth/2,r,0,2*Math.PI);
      for (let i = 0; i < 8; i++) {
        ctx.moveTo(len/2,depth/2); ctx.lineTo(len/2+r*Math.cos(i*Math.PI/4),depth/2+r*Math.sin(i*Math.PI/4));
      }
      ctx.strokeStyle = red; ctx.lineWidth = 0.12; ctx.stroke();
    }
    ctx.restore();
  }

  return { draw, map, isOutdoor };
})();
