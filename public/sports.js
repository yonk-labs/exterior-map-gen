// Painted surfaces are shared by the map and the 3D ground. Local x runs down the long side.
const sports = (() => {
  const cache = new Map(), white = '#fff8da', margin = 0.32;
  function surface(kind, era) {
    const key = kind + (kind === 'basketball' ? era : '');
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    const court = kind === 'basketball';
    canvas.width = 1024; canvas.height = court ? 576 : 1024;
    g.lineWidth = 6; g.strokeStyle = white;
    function line(...points) {
      g.beginPath();
      for (const [x,y] of points) g.lineTo(x,y);
      g.stroke();
    }
    function circle(x,y,r,col,start = 0,end = 2*Math.PI) {
      g.beginPath(); if (col && end < Math.PI*2) g.moveTo(x,y); g.arc(x,y,r,start,end);
      if (col) { g.fillStyle = col; g.fill(); } else g.stroke();
    }
    if (court) {
      const retro = era === 'nineties';
      g.fillStyle = retro ? '#267461' : '#295653'; g.fillRect(0,0,1024,576);
      g.fillStyle = retro ? '#b66547' : '#407ab1'; g.fillRect(48,43,928,490);
      g.strokeRect(48,43,928,490);
      line([512,43],[512,533]);
      circle(512,288,62,retro ? '#267461' : '#193e67'); circle(512,288,62);
      for (let i = 0; i < 2; i++) {
        g.fillStyle = retro ? '#267461' : '#193e67'; g.fillRect(48,207,182,162);
        g.strokeRect(48,207,182,162); circle(230,288,57);
        circle(106,288,213,null,-Math.PI/2,Math.PI/2);
        for (const y of [75,501]) line([48,y],[106,y]);
        for (const y of [196,380]) for (const x of [93,128,163,198]) g.fillRect(x,y,6,8);
        g.translate(1024,576); g.scale(-1,-1);
      }
    } else {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i%2 ? '#5b9148' : '#67994d';
        g.fillRect(i*64,0,64,1024);
      }
      // Home plate at bottom left, foul lines through first and third.
      g.translate(128,896); g.scale(1,-1);
      circle(0,0,578,'#c18555',0,Math.PI/2);
      g.fillStyle = '#c18555'; g.fillRect(0,0,410,410);
      g.fillStyle = '#639445'; g.fillRect(39,39,314,314);
      circle(196,196,55,'#c18555'); circle(0,0,80,'#c18555');
      line([0,868],[0,0],[868,0]);
      g.fillStyle = white;
      for (const [x,y] of [[392,0],[392,392],[0,392]]) g.fillRect(x-14,y-14,28,28);
      g.fillRect(180,192,32,8); g.fillRect(-12,-12,24,24);
      for (const s of [-1,1]) {
        g.save(); g.rotate(-Math.PI/4);
        g.strokeRect(s*35-12,-26,24,52); g.restore();
      }
    }
    // Fine grain softens the transition to the scanned grass and pavement around the park.
    const image = g.getImageData(0,0,canvas.width,canvas.height);
    let seed = 711;
    for (let i = 0; i < image.data.length; i += 4) {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      const delta = ((seed >>> 24)-128) * (court ? 0.08 : 0.22);
      for (let j = 0; j < 3; j++) image.data[i+j] += delta;
    }
    g.putImageData(image,0,0);
    cache.set(key, canvas);
    return canvas;
  }

  function draw(k, p, era, bodies) {
    const flip = p.h > p.w, w = Math.max(p.w,p.h) - margin*2, h = Math.min(p.w,p.h) - margin*2;
    const x0 = p.x + margin, z0 = p.y + margin;
    const at = (u,y,v) => flip ? [x0 + h - v, y, z0 + u] : [x0 + u, y, z0 + v];
    const box = (col,x,y,z,a,b,c) => k.box('paint', col, ...at(x,y,z), flip ? c : a, b, flip ? a : c);
    const rod = (col,a,b,r) => k.tube('paint',col,at(...a),at(...b),r,r);
    const block = (u,v,r) => {
      const [x,,z] = at(u,0,v);
      bodies.push([x-r,z-r,x+r,z+r]);
    };
    const art = surface(p.kind, era);
    k.panel('park:' + p.kind + era, art, (s,t) => at(w*s,0.023,h*(1-t)), true);
    const steel = '#526268';
    if (p.kind === 'basketball') {
      const z = h/2;
      for (const side of [1,-1]) {
        const post = side === 1 ? 0.16 : w-0.16, board = post + 0.42*side, hoop = board + 0.16*side;
        block(post,z,0.09);
        box(steel,post,0,z,0.09,1.58,0.09);
        box('#1c3954',post,0,z,0.15,0.75,0.15);
        box(steel,post+0.21*side,1.5,z,0.42,0.085,0.085);
        box(white,board,1.31,z,0.055,0.53,0.86);
        for (const s of [-1,1]) {
          box('#b3371d',board+side*0.03,1.39,z+s*0.15,0.014,0.22,0.022);
          box('#b3371d',board+side*0.03,1.49+s*0.11,z,0.014,0.022,0.32);
        }
        const ring = (i,y,r) => [hoop+r*Math.cos(i*Math.PI/8),y,z+r*Math.sin(i*Math.PI/8)];
        for (let i = 0; i < 16; i++) {
          rod('#ff4b17',ring(i,1.365,0.125),ring(i+1,1.365,0.125),0.014);
          if (i%2 === 0) for (const s of [-1,1]) rod(white,ring(i,1.36,0.12),ring(i+s,1.18,0.08),0.005);
        }
      }
    } else {
      const home = w/8, base = w*392/1024;
      for (const [x,y] of [[0,0],[base,0],[base,base],[0,base]])
        box(white,home+x,0.025,h-home-y,w*0.027,0.035,w*0.027);
      // Three sections of mesh behind home plate, open to the field on both sides.
      const reach = home + 1.05;
      const posts = [[0.16,h-reach],[0.16,h-0.67],[0.67,h-0.16],[reach,h-0.16]];
      for (const [x,z] of posts) { box(steel,x,0,z,0.07,1.85,0.07); block(x,z,0.05); }
      for (let j = 1; j < posts.length; j++) {
        const [x,z] = posts[j-1], [a,b] = posts[j];
        bodies.push([x0+x-0.025,z0+b-0.025,x0+a+0.025,z0+z+0.025]);
        for (let i = 0; i <= 12; i++) {
          rod(steel,[x,0.06+i*0.148,z],[a,0.06+i*0.148,b],i%12 ? 0.006 : 0.026);
          if (i) rod(steel,[x+(a-x)*i/12,0.06,z+(b-z)*i/12],[x+(a-x)*i/12,1.84,z+(b-z)*i/12],0.006);
        }
      }
    }
  }
  function map(ctx,p,era,size) {
    ctx.save(); ctx.translate(p.x*size,p.y*size);
    if (p.h > p.w) { ctx.translate(p.w*size,0); ctx.rotate(Math.PI/2); }
    ctx.drawImage(surface(p.kind,era),margin*size,margin*size,
      (Math.max(p.w,p.h)-2*margin)*size,(Math.min(p.w,p.h)-2*margin)*size);
    ctx.restore();
  }
  return { draw, map };
})();
