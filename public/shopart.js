// Original enamel signs and window art for Main Street. Each canvas is shared across buildings and rebuilds.
const shopArt = (() => {
  const cream = '#ffe4ac', red = '#b63125', ink = '#351f18', brass = '#e6a648', teal = '#157973';
  // Colour, facade family, emblem and (when different) display.
  const designs = {
    "Rita's Diner": [red, 'awning', 'star', 'sundae'],
    'Bijou Theater': ['#9a2024', 'cinema', 'reel'],
    'WFM Radio': ['#185887', 'neon', 'bolt', 'radio'],
    Pharmacy: [teal, 'neon', 'cross', 'bottles'],
    'General Store': ['#2b7246', 'awning', 'apple', 'produce'],
    Library: ['#184841', 'portico', 'book', 'books'],
    "Sal's Barbershop": ['#9e3031', 'awning', 'pole'],
    'Post Office': ['#214a73', 'deco', 'mail'],
    'Spin City Records': ['#67294b', 'neon', 'record'],
    'Maple Falls Bank': ['#583924', 'portico', 'clock', 'vault'],
    "Pip's Garage": ['#b23f24', 'service', 'wheel'],
    "Hank's Hardware": ['#24516a', 'service', 'hammer'],
    'Starlite Motel': ['#10726d', 'neon', 'star', 'vacancy'],
    Bakery: ['#ae4b32', 'awning', 'pretzel'],
    Florist: ['#49743b', 'awning', 'flower'],
    'Soda Pop': ['#147b82', 'awning', 'star', 'bottles'],
    'Maple Lanes': ['#963c29', 'neon', 'ball'],
    'Daily News': ['#263542', 'deco', 'news'],
    'Clock Shop': ['#6c3529', 'awning', 'clock'],
    "Gus's Gas": ['#ae2e21', 'gas', 'wheel'],
    'Skyview Drive-In': ['#af2427', 'drivein', 'star', 'tickets'],
    'Maple Falls High': ['#183e52', 'school', 'book'],
    'Wonder Wheel': ['#9d202e', 'fair', 'star', 'tickets'],
    'Maple Books': ['#306253', 'awning', 'book', 'books'],
    'Five & Dime': ['#9c3926', 'deco', 'star', 'bottles'],
    'Gem Jewelers': ['#543451', 'deco', 'gem'],
    "Rosa's Trading Post": ['#883929', 'awning', 'apple', 'produce'],
    'Town Arcade': ['#6b345d', 'neon', 'bolt'],
    'Hi-Fi Repair': ['#2d5a71', 'service', 'bolt', 'radio'],
    'Ice Cream': ['#a64e58', 'awning', 'star', 'sundae'],
  };
  const cache = new Map();
  function art(key, width, height, draw) {
    if (cache.has(key)) return cache.get(key);
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const g = canvas.getContext('2d');
    g.lineJoin = 'round'; g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    draw(g);
    cache.set(key, canvas);
    return canvas;
  }
  function fill(g, colour, stroke = ink, line = 3) {
    g.fillStyle = colour; g.fill();
    if (line) { g.strokeStyle = stroke; g.lineWidth = line; g.stroke(); }
  }
  function box(g, x, y, w, h, r, ...style) {
    g.beginPath(); g.roundRect(x, y, w, h, r); fill(g, ...style);
  }
  function disc(g, x, y, radius, ...style) {
    g.beginPath(); g.arc(x, y, radius, 0, 7); fill(g, ...style);
  }
  function path(g, points, ...style) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath(); fill(g, ...style);
  }
  function text(g, str, x, y, w, font, colour, stroke = 0) {
    g.font = font;
    if (stroke) { g.lineWidth = stroke; g.strokeStyle = ink; g.strokeText(str, x, y, w); }
    g.fillStyle = colour; g.fillText(str, x, y, w);
  }

  // One centred motif can be used on a fascia, a projecting sign or in a window.
  function motif(g, kind, x, y, scale) {
    g.save(); g.translate(x, y); g.scale(scale, scale);
    const dot = (...args) => disc(g, ...args), rect = (...args) => box(g, ...args);
    switch (kind) {
      case 'book':
        for (const s of [1, -1]) {
          path(g, [[0,30],[s*42,20],[s*42,-22],[0,-14]], brass);
          path(g, [[0,23],[s*15,15],[s*35,13],[s*35,-29],[s*14,-26],[0,-18]], cream);
          for (const h of [-11, 0, 10]) path(g, [[s*7,h],[s*28,h-6]], ink, ink, 2);
        }
        break;
      case 'mail':
        rect(-41,-28,82,56,4,cream); path(g,[[-40,-26],[0,5],[40,-26]],brass);
        dot(0,4,7,red); break;
      case 'clock':
        dot(0,0,39,brass); dot(0,0,33,cream);
        for (let i = 0; i < 12; i++) { rect(-1,-29,2,5,1,ink); g.rotate(Math.PI/6); }
        path(g,[[-15,-10],[0,0],[17,-19]],'transparent',ink,5); dot(0,0,4,red); break;
      case 'record': case 'reel': case 'wheel': case 'ball':
        dot(0,0,39,ink,cream);
        if (kind === 'ball') { for (const [a,b] of [[-13,-13],[0,-21],[4,-6]]) dot(a,b,4,cream); break; }
        if (kind === 'wheel') { dot(0,0,26,cream); dot(0,0,18,teal); }
        if (kind === 'reel') for (let j = 0; j < 5; j++) { dot(0,-23,10,cream); g.rotate(2*Math.PI/5); }
        dot(0,0,kind === 'record' ? 16 : 7,red); dot(0,0,3,cream); break;
      case 'cross':
        path(g,[[-13,-38],[13,-38],[13,-13],[38,-13],[38,13],[13,13],[13,38],[-13,38],[-13,13],[-38,13],[-38,-13],[-13,-13]],cream); break;
      case 'bolt':
        path(g,[[2,-40],[30,-40],[8,-6],[28,-6],[-20,40],[-6,6],[-28,6]],'#ffc435'); break;
      case 'gem':
        path(g,[[-40,-10],[-20,-31],[20,-31],[40,-10],[0,35]],'#55c8c1');
        path(g,[[-40,-10],[40,-10],[0,-30]],cream);
        path(g,[[-15,-10],[0,35],[15,-10]],'#d3fff3'); break;
      case 'pole':
        rect(-17,-34,34,68,4,cream);
        for (let j = 0; j < 4; j++) path(g,[[-16,j*14-20],[16,j*14-32],[16,j*14-23],[-16,j*14-11]],j%2 ? '#20569a' : red,ink,0);
        for (const h of [-39,30]) rect(-21,h,42,9,4,brass); break;
      case 'hammer':
        g.rotate(0.6); rect(-7,-20,14,62,5,brass); rect(-33,-32,66,23,4,cream); break;
      case 'pretzel':
        for (const s of [-1,1]) dot(15*s,0,21,'transparent',ink,16);
        for (const s of [-1,1]) dot(15*s,0,21,'transparent',brass,10);
        path(g,[[-24,23],[0,34],[24,23]],'transparent',brass,10); break;
      case 'flower':
        for (let i = 0; i < 7; i++) { dot(0,-23,13,'#f4887d'); g.rotate(2*Math.PI/7); }
        dot(0,0,15,brass); break;
      case 'apple':
        dot(0,7,29,red); path(g,[[0,-19],[10,-36],[32,-36],[20,-22]],'#98b247'); break;
      case 'news':
        rect(-34,-36,68,72,2,cream); text(g,'NEWS',0,-18,56,'bold 20px serif',ink);
        for (const h of [-2,8,18,28]) rect(-26,h,52,2,0,ink,ink,0); break;
      default:
        path(g,Array.from({length:10},(_,i) => {
          const a = Math.PI*i/5, r = i%2 ? 17 : 40;
          return [Math.sin(a)*r,-Math.cos(a)*r];
        }), '#ffbf33');
    }
    g.restore();
  }

  function board(name) {
    return art('board:' + name, 720, 120, g => {
      const [accent, family, symbol] = designs[name] || ['#235a62','deco','star'];
      const classic = family === 'school' || family === 'portico' || family === 'deco';
      const bright = family === 'neon', pale = ["Rita's Diner", 'Soda Pop', 'Bakery', 'Florist'].includes(name);
      const face = pale ? cream : accent, letters = pale ? accent : cream;
      box(g,0,0,720,120,0,ink,ink,0);
      box(g,6,6,708,108,pale ? 52 : classic ? 0 : 15,face,classic ? brass : letters,5);
      if (classic) box(g,14,14,692,92,0,'transparent',brass,2);
      if (bright) for (const h of [20,100]) box(g,80,h,560,3,1,'#ffb75e',ink,0);
      for (const x of [64,656]) motif(g,symbol,x,60,0.92);
      const font = classic ? 'bold 74px Georgia, serif' : bright || pale ? 'italic 1000 80px system-ui' : '1000 85px system-ui';
      text(g,pale ? name : name.toUpperCase(),360,62,492,font,letters,classic ? 0 : 4);
    });
  }
  function badge(symbol) {
    return art('badge:' + symbol, 192, 192, g => {
      disc(g,96,96,91,brass,ink,8); disc(g,96,96,79,'#193e43',cream,5);
      motif(g,symbol,96,96,1.65);
    });
  }
  function vertical(word) {
    return art('vertical:' + word, 144, 640, g => {
      box(g,5,5,134,630,55,word === 'BIJOU' ? '#76182a' : teal,brass,9);
      box(g,17,17,110,606,40,'transparent',cream,3);
      Array.from(word).forEach((letter,i) => text(g,letter,72,94+113*i,87,'1000 109px system-ui',cream,6));
    });
  }
  function programme() {
    return art('programme', 880, 110, g => {
      box(g,0,0,880,110,0,cream,ink,8);
      text(g,'THE MIDNIGHT SIGNAL',440,36,806,'900 58px system-ui',ink);
      text(g,'★   TONIGHT   •   7 & 9 PM   •   25¢   ★',440,84,790,'900 34px system-ui',red);
    });
  }
  function poster(matinee) {
    return art('poster:' + matinee, 176, 248, g => {
      box(g,2,2,172,244,3,matinee ? '#a33125' : '#143142',brass,8);
      disc(g,88,91,65,matinee ? '#f8c061' : '#4caab1');
      if (matinee) {
        box(g,51,60,74,62,10,'#87b4ae'); box(g,74,41,28,19,5,red);
        for (const x of [70,106]) disc(g,x,84,10,cream);
        box(g,69,102,38,8,3,ink);
      } else {
        for (const r of [32,48]) disc(g,88,73,r,'transparent',cream,3);
        path(g,[[60,158],[88,69],[116,158]],ink); disc(g,88,69,9,red);
        motif(g,'bolt',88,126,0.48);
      }
      text(g,matinee ? 'TIN' : 'MIDNIGHT',88,183,145,'1000 40px system-ui',cream,4);
      text(g,matinee ? 'HEART' : 'SIGNAL',88,219,145,'1000 37px system-ui',cream,4);
    });
  }

  function fairSign(item, col) {
    return art('booth:' + item, 400, 76, g => {
      box(g,1,1,398,74,8,col,brass,5);
      text(g,item.toUpperCase(),200,40,372,'1000 48px system-ui',cream,3);
    });
  }
  // Cutouts keep the display windows backlit at night.
  function display(name) {
    return art('display:' + name, 320, 144, g => {
      if (['Open', 'vacancy', 'tickets'].includes(name)) {
        box(g, 33, 35, 254, 78, 14, ink, brass);
        text(g, name.toUpperCase(), 160, 77, 220, '900 56px system-ui', cream);
      } else if (name === 'hotdogs') {
        for (const x of [81,238]) {
          g.save(); g.translate(x,86); g.rotate(-0.34);
          box(g,-67,-31,134,69,31,'#df853a');
          box(g,-76,-21,152,39,19,red);
          g.beginPath();
          for (let i = 0; i <= 10; i++) g.lineTo(i*12-60, i%2 ? -11 : 7);
          g.strokeStyle = '#ffdf35'; g.lineWidth = 6; g.stroke();
          box(g,-64,14,128,26,13,'#ffc575');
          g.restore();
        }
      } else if (name === 'popcorn') {
        for (const x of [72, 160, 248]) {
          for (let j = 0; j < 9; j++) disc(g, x - 24 + j*6, 65 - 17*Math.sin(j*0.39) + (j%2)*7, 12, '#fff09a', brass, 2);
          path(g, [[x-34,68],[x+34,68],[x+24,144],[x-24,144]], cream);
          for (const s of [-1,0,1]) path(g, [[x+s*22-5,70],[x+s*22+5,70],[x+s*16+4,144],[x+s*16-4,144]], red, ink, 0);
        }
      } else if (name === 'sundae') {
        for (const x of [68, 160, 252]) {
          box(g, x - 38, 126, 76, 10, 5, cream);
          box(g, x - 29, 108, 58, 18, 7, brass);
          box(g, x - 31, 99, 62, 11, 5, red);
          disc(g, x, 86, 21, cream);
          disc(g, x, 64, 8, red);
        }
        box(g, 0, 136, 320, 9, 0, ink);
      } else if (name === 'radio') {
        for (const x of [84, 236]) {
          box(g, x - 38, 37, 76, 36, 12, ink);
          box(g, x - 63, 55, 126, 87, 15, x < 160 ? '#38988f' : red);
          box(g, x - 51, 66, 102, 17, 4, cream);
          for (const y of [95, 106, 117, 128]) box(g, x - 51, y, 60, 3, 1, ink);
          disc(g, x + 33, 111, 15, cream);
        }
      } else if (name === 'books') {
        for (let row = 0; row < 2; row++) {
          const y = 67 + row * 72;
          for (let j = 0; j < 16; j++) {
            const h = 36 + (j * 17 + row * 7) % 26;
            box(g, 3 + j*20, y-h, 17, h, 2, [red, teal, brass, '#63413f', '#5b7695'][(j+row*2)%5]);
            box(g, 6 + j*20, y-h+8, 11, 4, 0, cream, ink, 0);
          }
          box(g, 0, y, 320, 6, 0, '#8a4c2a');
        }
      } else if (name === 'produce') {
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 5; i++) disc(g, 20 + 105*j + 16*i, 93 - (i%2)*19, 16, [red, brass, '#86a543'][j]);
          box(g, 4+j*105, 98, 100, 41, 3, '#ae693a');
          box(g, 30+j*105, 104, 48, 24, 3, cream);
        }
      } else if (name === 'bottles') {
        for (let j = 0; j < 6; j++) {
          const x = 32 + j * 51, y = 66 + (j % 3) * 12, colour = [red, brass, '#338e87'][j % 3];
          box(g, x - 9, y - 20, 18, 30, 4, colour);
          box(g, x - 12, y - 23, 24, 9, 2, cream);
          box(g, x - 20, y, 40, 142 - y, 10, colour);
          box(g, x - 20, y + 15, 40, 25, 2, cream);
        }
      } else {
        if (name === 'mail') {
          for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
            box(g, 9+i*61, 8+j*45, 57, 41, 4, '#805839', brass);
            box(g, 20+i*61, 15+j*45, 33, 13, 1, cream);
            disc(g, 37+i*61, 37+j*45, 4, ink);
          }
        } else if (name === 'pole') {
          for (const x of [68, 226]) {
            box(g,x-13,96,26,44,3,brass);
            box(g,x-39,133,78,10,3,cream);
            box(g,x-40,44,80,60,16,red);
            box(g,x-48,89,96,23,9,cream);
            box(g,x-24,24,48,24,7,red);
          }
        } else {
          motif(g, name, 160, 74, 1.42);
          for (const x of [55,265]) for (let i = 0; i < 3; i++)
            box(g,x-30,58+14*i,60,5,2,brass,ink,1);
        }
      }
      g.strokeStyle = '#aad5cd';
      for (const x of [8, 23, 253]) {
        g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 49, 7); g.stroke();
      }
    });
  }
  function pump() {
    return art('pump', 120, 144, g => {
      box(g,4,3,112,78,8,cream,ink,6);
      text(g,'29.9¢',60,31,96,'900 36px monospace',ink);
      text(g,'GALLON',60,64,92,'900 17px system-ui',ink);
      disc(g,60,115,23,brass); disc(g,60,115,13,ink);
    });
  }
  function screen(night) {
    return art('screen:' + night, 896, 448, g => {
      const sky = g.createLinearGradient(0,0,0,448);
      sky.addColorStop(0, night ? '#081732' : '#ffefc5');
      sky.addColorStop(1, night ? '#157486' : '#e7bf82');
      box(g,0,0,896,448,0,sky,ink,0);
      if (!night) {
        motif(g,'star',448,107,1.8);
        text(g,'Skyview',448,224,720,'italic 1000 148px Georgia, serif',red);
        text(g,'DOUBLE FEATURE  •  AT DUSK',448,367,760,'900 44px system-ui',ink);
        return;
      }
      for (let i = 1; i < 80; i++) disc(g,i*127%896,i*i*73%448,i%3+1,cream,ink,0);
      disc(g,683,232,140,'#ed963d');
      g.save(); g.translate(683,232); g.rotate(-0.34);
      g.beginPath(); g.ellipse(0,0,226,40,0,0,Math.PI); g.lineWidth = 23; g.strokeStyle = cream; g.stroke();
      g.restore();
      g.save(); g.translate(395,234); g.rotate(-0.44);
      path(g,[[-55,-20],[-295,0],[-55,25]],brass);
      path(g,[[-22,-12],[-107,-72],[-78,-7],[-105,72],[-22,20]],red);
      path(g,[[-76,-24],[15,-35],[108,0],[15,35],[-76,24]],cream);
      disc(g,21,0,21,teal,ink,5); g.restore();
      text(g,'ORBIT  X',251,85,440,'italic 1000 96px system-ui',cream,7);
    });
  }
  return { designs, board, display, badge, programme, poster, vertical, pump, screen, fairSign, cream, red, brass, ink };
})();
