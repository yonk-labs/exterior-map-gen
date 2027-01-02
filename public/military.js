// Compound details shared by the flat map and the merged 3D scene.
const military = (() => {
  const olive = '#646d43', dark = '#303c33', sand = '#c9b07c', cream = '#fff3d0', gold = '#ffc44a';
  const art = new Map();
  function image(key, w, h, draw) {
    if (!art.has(key)) {
      const canvas = Object.assign(document.createElement('canvas'), { width:w, height:h });
      draw(canvas.getContext('2d'));
      art.set(key, canvas);
    }
    return art.get(key);
  }
  function disc(g, x, y, r, colour) {
    g.fillStyle = colour;
    g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fill();
  }
  function pad() {
    return image('pad',512,512,g => {
      g.fillStyle = '#505b59'; g.fillRect(0,0,512,512);
      g.strokeStyle = '#394442'; g.lineWidth = 2;
      for (let i = 0; i < 512; i+=128) {
        g.strokeRect(i,0,128,512); g.strokeRect(0,i,512,128);
      }
      g.strokeStyle = gold; g.lineWidth = 12; g.strokeRect(16,16,480,480);
      g.beginPath(); g.arc(256,256,189,0,2*Math.PI); g.stroke();
      g.fillStyle = cream;
      for (const x of [168,300]) g.fillRect(x,152,44,208);
      g.fillRect(212,234,88,44);
      for (let i = 0; i < 4; i++) {
        g.fillRect(248,36,16,56);
        g.translate(512,0); g.rotate(Math.PI/2);
      }
    });
  }
  function target() {
    return image('target',128,128,g => {
      g.fillStyle = '#433a2d'; g.fillRect(0,0,128,128);
      [cream,'#bf4534',cream,'#bf4534',gold].forEach((c,i) => disc(g,64,64,60-i*12,c));
    });
  }

  function map(g, town, S) {
    const f = town.military, { range, yard, helipad } = f;
    const terrain = militaryTerrain.styles[town.terrain];
    g.save();
    g.scale(S,S);
    const box = (c,x,y,w,h) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
    const label = (p, y, text) => {
      const x = p.x + p.w/2;
      g.font = 'bold .82px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const width = Math.min(p.w+.6,g.measureText(text).width+.7);
      box('#22312be8',x-width/2,y-.59,width,1.18);
      g.fillStyle = cream; g.fillText(text,x,y,width-.36);
    };
    const c = town.core;
    town.tiles.forEach((row,y) => row.forEach((t,x) => {
      if (town.setting === 'camp' && t === T.ROAD) box(terrain?.road || '#a98d66',x,y,1,1);
      if (c && (x < c.x || y < c.y || x >= c.x+c.w || y >= c.y+c.h)) return; // the fences and rocks of the country round it
      if (t === T.FENCE) {
        box('#61734f',x,y,1,1);
        const side = row[x-1] !== T.FENCE && row[x+1] !== T.FENCE;
        box('#c3c7b1',x+(side ? .42 : 0),y+(side?0:.42),side ? .16 : 1,side?1:.16);
        box(dark,x+.34,y+.34,.32,.32);
      } else if (t === T.RAMPART) {
        box(dark,x,y,1,1);
        box(f.perimeter === 'palisade' ? '#ae8050' : '#b4b4a7',x+.05,y+.05,.9,.9);
      } else if (t === T.COVER && f.perimeter === 'sandbags') {
        box('#56442b',x,y,1,1);
        for (const d of [.05,.52]) box(sand,x+.05,y+d,.9,.4);
      }
    }));
    const lot = (p,colour) => {
      for (let y = p.y; y < p.y+p.h; y++) for (let x = p.x; x < p.x+p.w; x++)
        if (![T.CRATER,T.RUBBLE].includes(town.tiles[y][x])) box(colour,x,y,1,1);
    };
    lot(range,'#b99c6a');
    for (const [x,y] of f.targets) {
      box('#f6dfa4',x+.45,y,.1,range.h-2);
      g.drawImage(target(),x-.1,y-.1,1.2,1.2);
    }
    box(cream,range.x,range.y+range.h-1,range.w,.12);
    label(range,range.y+range.h-.4,range.name);
    if (helipad) g.drawImage(pad(),helipad.x,helipad.y,helipad.w,helipad.h);
    lot(yard,f.motor && town.setting === 'base' ? '#777d77' : '#b09a70');
    for (const {x,y,name} of f.vehicles) {
      const tank = name === 'tank' || name === 'abrams' || name === 'bradley';
      box(dark,x-.28,y-1,1.56,3);
      box(olive,x-.04,y-.9,1.08,2.8);
      if (tank) {
        disc(g,x+.5,y+.35,.62,'#a5a36e');
        box('#333c2b',x+.38,y+.48,.24,1.88);
      } else {
        box(sand,x+.04,y-.8,.92,1.48);
        box(f.motor ? '#a6c5bc' : '#815c39',x+.03,y+.93,.94,.43);
      }
    }
    for (const [x,y] of f.crates) {
      box('#654525',x,y,1,1); box('#cea86e',x+.12,y+.12,.76,.76);
      box('#674f36',x+.43,y,.14,1);
    }
    label(yard,yard.y+yard.h-.5,yard.name);
    for (const b of town.buildings) if (!b.gone) {
      if (!b.ruined && b.kind === 'tent') {
        box(terrain?.tents[0] || olive,b.x+.1,b.y+.1,b.w/2-.1,b.h-.2);
        box(terrain?.tents[1] || '#a49c61',b.x+b.w/2,b.y+.1,b.w/2-.1,b.h-.2);
        box(sand,b.x+b.w/2-.07,b.y,.14,b.h);
        box(gold,b.door[0],b.door[1],1,1);
      }
      label(b,b.y+b.h/2,b.name);
    }
    for (const s of [-2,2]) {
      const [x,y] = f.gate;
      box(dark,x+s,y,1,1);
      box(gold,x+s+.15,y+.15,.7,.7);
    }
    g.restore();
  }

  function sign(k, name, x,y,z,w,h) {
    const face = image('sign:'+name,512,96,g => {
      g.fillStyle = dark; g.fillRect(0,0,512,96);
      g.strokeStyle = sand; g.lineWidth = 4; g.strokeRect(6,6,500,84);
      g.fillStyle = cream; g.textAlign = 'center'; g.font = '900 60px monospace';
      g.fillText(name.toUpperCase(),256,69,474);
    });
    k.panel('military:'+name, face, (u,v) => [x+(u-.5)*w,y+v*h,z]);
  }

  function building(k, town, b, index, bendy) {
    const {x,y:z,w,h:d,kind,name,floors} = b, X = x+w/2, Z = z+d/2, front = z+d, door = b.door[0]+.5;
    const tent = kind === 'tent', booth = kind === 'gatehouse', motor = town.military.motor;
    const era = baseEra(town.era), future = era === 'future', japan = era === 'japan';
    const top = tent ? 1.24 : floors*1.52, peak = top + (tent ? 1.08 : .78);
    const trim = future ? '#5bdcd6' : japan ? '#a63220' : dark;
    const wall = motor ? (future ? 'composite' : 'concrete') : 'planks';
    const terrain = militaryTerrain.styles[town.terrain];
    const canvas = terrain ? terrain.tents[index%2] : index%2 ? '#888958' : '#b4a271';
    if (bendy) k.warp = wonky.warpFor(town,b,index,top);
    k.box(tent ? 'paint' : wall,tent ? canvas : motor ? '#d3d2b8' : '#d8b080',X,0,Z,w,top,d);
    k.box('paint',trim,X,.02,Z,w+.04,.16,d+.04);
    if (tent || (!booth && kind !== 'hq') || !motor) {
      const roof = tent ? 'paint' : japan ? 'tile' : motor ? 'corrugated' : 'slate';
      const colour = tent ? canvas : future ? '#689da2' : motor ? terrain?.roof || '#8b9876' : '#747b81';
      const a = z-.14, c = front+.14;
      for (const side of [-1,1]) {
        const edge = X + side*(w/2+.16);
        k.quad(roof,colour,[X,peak,a],[X,peak,c],[edge,top,c],[edge,top,a]);
        for (const end of [z,front]) k.tri(roof,colour,[X,peak,end],[edge,top,end],[X,top,end]);
        k.box('paint',trim,edge,top-.08,Z,.08,.12,d+.32);
        if (tent) for (let i = 0; i < 3; i++) {
          const p = z+.22+i*(d-.44)/2;
          k.tube('paint',dark,[X,peak+.02,p],[edge,top,p],.025,.025);
          k.tube('paint',cream,[edge,top,p],[edge+side*.28,.02,p],.016,.016);
          k.box('timber',dark,edge+side*.28,0,p,.07,.21,.07);
        }
      }
      k.box('paint',trim,X,peak-.06,Z,.1,.1,d+.32);
    } else {
      k.box('metal','#969e94',X,top,Z,w+.44,.16,d+.44);
      k.box('paint',trim,X,top-.15,Z,w+.48,.16,d+.48);
      if (booth) k.box('glow','#ff4c27',X,top+.16,Z,.2,.22,.2);
      else for (let i=0;i<3;i++) k.box('metal','#979b90',x+1+i,top+.16,z+1,.72,.46,.9);
    }
    for (const side of [-1,1]) {
      for (let i=0; i<floors; i++) {
        const base = i*1.52+.5;
        for (let u=1; u<w; u+=1.5) {
          if (side === 1 && !i && Math.abs(x+u-door)<1.06) continue;
          k.box(tent ? 'paint' : 'glass',tent ? dark : '#67929d',x+u,base,Z+side*d/2,.87,.55,.065);
          k.box('paint',trim,x+u,base+.54,Z+side*(d/2+.02),1,.075,.12);
        }
        for (let v=1; v<d; v+=1.5)
          k.box(tent ? 'paint' : 'glass',tent ? dark : '#67929d',X+side*w/2,base,z+v,.065,.55,booth ? 1.38 : .82);
      }
    }
    k.box('paint',trim,door,0,front,1.07,1.14,.1);
    if (tent) {
      for (const side of [-1,1])
        k.tri('paint',sand,[door,1.16,front+.06],[door+side*.59,1.16,front+.06],[door+side*.59,0,front+.06]);
    } else {
      k.box('boards','#ad9668',door,.03,front+.06,.9,1,.05);
      k.box('paint',gold,door+.32,.48,front+.1,.08,.06,.05);
    }
    if (motor && name === 'Workshop') {
      // Ribbed roller shutters either side of the personnel door.
      for (const bay of [x+1.6, x+w-1.6]) {
        k.box('paint',trim,bay,0,front+.1,2.26,1.42,.12);
        for (let i=0; i<9; i++) k.box('metal','#a4aaa3',bay,i*.14,front+.18,2,.124,.06);
      }
    }
    if (motor && name === 'Infirmary') {
      k.box('paint','#197260',X,top+.02,front+.04,.65,.65,.05);
      for (const width of [.12,.48]) k.box('paint',cream,X,top+.325-width/2,front+.08,.6-width,width,.04);
    }
    if (name === 'Signals') {
      const mast = x+1;
      k.box('metal',dark,mast,top,Z,.1,2.95,.1);
      for (const h of [1.68,2.12,2.56]) k.box('metal',cream,mast,top+h,Z,1.28,.05,.05);
      k.box('glow','#ff4432',mast,top+2.95,Z,.12,.12,.12);
    }
    if (booth && motor) k.box('paint',gold,X,.32,Z,w+.07,.11,d+.07);
    sign(k,name,door,1.14,front+.16,1.84,.34);
    if (kind === 'hq' || name === 'Command') {
      const pole = x+w-.42, high = peak+1.42;
      k.box('metal',cream,pole,top,z+.5,.06,high-top,.06);
      k.box('paint',japan ? '#c43732' : '#ce8026',pole-.8,high-.8,z+.5,1.6,.8,.04);
      k.box('paint',cream,pole-.8,high-.49,z+.5,1.61,.18,.05);
      if (motor) for (const s of [-1,1])
        k.tube('metal',dark,[X,top,Z],[X+s*.35,peak+1.4,Z],.04,.015);
    }
    k.warp = null;
  }

  function fence(k, X, Z, dx, dz) {
    const mesh = image('mesh',128,128,g => {
      g.strokeStyle = '#798177'; g.lineWidth = 2;
      for (let i=-128;i<=128;i+=18) {
        g.beginPath(); g.moveTo(i,0); g.lineTo(i+128,128);
        g.moveTo(i,128); g.lineTo(i+128,0); g.stroke();
      }
    });
    for (const side of [1,-1]) k.panel('chainlink',mesh,(u,v) => {
      const t = side===1 ? u : 1-u;
      return [X+dx*t,.04+v*1.1,Z+dz*t];
    });
    k.box('metal','#9ea59a',X+dx*.5,1.12,Z+dz*.5,dx||.04,.045,dz||.04);
  }
  function barrier(k, geo, town, x,y,t) {
    const f = town.military, X = x+.5, Z = y+.5;
    const horizontal = y===f.y0 || y===f.y1 || (x!==f.x0 && x!==f.x1);
    if (t === T.FENCE && f.perimeter === 'concrete') {
      k.box('metal','#9da094',X,0,Z,.06,1.26,.06);
      if (town.tiles[y][x+1]===t) fence(k,X,Z,1,0);
      if (town.tiles[y+1]?.[x]===t) fence(k,X,Z,0,1);
    } else if (t === T.COVER) {
      for (let i=0; i<4; i++) for (const j of [-.25,.25]) {
        const off = j + (i%2 ? .09 : -.04);
        k.shape('paint',i%2 ? sand : '#ad9462',geo.leaves,X+(horizontal ? off : 0),.09+i*.155,Z+(horizontal ? 0 : off),
          horizontal ? .64 : .51,.23,horizontal ? .51 : .64);
      }
    } else if (t === T.FENCE || f.perimeter === 'palisade') {
      const h = t === T.FENCE ? 1 : 2;
      for (const j of [-.33,0,.33]) {
        const a = X+(horizontal ? j : 0), b = Z+(horizontal ? 0 : j);
        k.shape('timber','#b28655',geo.barrel,a,h/2,b,.34,h,.34);
        k.shape('timber','#d2ad76',geo.cone,a,h+.13,b,.34,.26,.34);
      }
    } else {
      const modern = f.perimeter==='concrete';
      const corner = (x===f.x0 || x===f.x1) && (y===f.y0 || y===f.y1);
      k.box(modern ? 'concrete' : 'stone','#cccac0',X,0,Z,1,1.68,1);
      k.box('paint','#797f77',X,1.68,Z,1.04,.1,1.04);
      if (corner) {
        k.box('paint',dark,X,1.78,Z,1.6,.38,1.6);
        k.box('glass','#6e98aa',X,2.16,Z,1.5,.66,1.5);
        k.shape(modern ? 'corrugated' : 'slate','#888e78',geo.spire,X,3.17,Z,2,.7,2);
      } else if ((x+y)%3===0) k.box(modern ? 'concrete' : 'stone','#a9aaa0',X,0,Z,
        horizontal ? .26 : 1.1,1.86,horizontal ? 1.1 : .26);
    }
  }

  // Rounded cast turret and exposed tracks for mid-century maps.
  function tank(k, geo, x,z) {
    for (const s of [-1,1]) {
      const a = x+s*.56;
      k.box('paint','#26292a',a,.04,z,.34,.47,2.7);
      k.box('paint',olive,a,.5,z,.42,.1,2.8);
      for (let i=-2; i<=2; i++)
        k.shape('paint','#848461',geo.leaves,a+s*.16,.26,z+i*.51,.09,.43,.43);
      for (let i=0; i<3; i++) k.box('metal','#646453',a,.09+i*.15,z+1.36,.34,.04,.04);
    }
    k.box('paint',olive,x,.29,z,1.08,.47,2.55);
    k.shape('paint','#7a8153',geo.dome,x,.74,z-.12,1.3,.93,1.55);
    k.shape('paint',dark,geo.barrel,x-.14,1.18,z-.2,.49,.1,.49);
    k.tube('paint',olive,[x,.96,z+.25],[x,.96,z+2.02],.095,.064);
    k.box('paint',dark,x,.89,z+2.02,.15,.15,.21);
    k.tube('metal',dark,[x+.39,.82,z-.46],[x+.42,1.68,z-.67],.019,.01);
  }

  // Six-wheel supply truck with a canvas tilt, cab and a split windscreen.
  function truck(k, geo, x,z,paint=olive,canvas='#a09567') {
    const box = (c,dx,y,dz,w,h,d) => k.box('paint',c,x+dx,y,z+dz,w,h,d);
    box(dark,0,.24,0,1.05,.22,3.1);
    box(paint,0,.45,-.55,1.1,.4,2);
    box(canvas,0,.84,-.55,1.1,.53,2);
    for (const s of [-1,1]) {
      for (const v of [-1.15,-.55,1.02]) {
        const wheel = (p,r,c) => k.tube('paint',c,[x+s*.43,.28,z+v],[x+s*p,.28,z+v],r,r);
        wheel(.61,.28,'#252829'); wheel(.625,.13,paint);
        k.shape('paint','#252829',geo.leaves,x+s*.59,.28,z+v,.055,.57,.57);
        k.shape('paint',paint,geo.leaves,x+s*.62,.28,z+v,.05,.27,.27);
      }
      for (const v of [-1.45,-.91,-.26,.38]) box(paint,s*.55,.63,v,.04,.74,.045);
      box(cream,s*.37,.56,1.53,.18,.12,.05);
    }
    box(paint,0,.46,1,1.04,.38,1.04);
    k.box('glass','#5e8896',x,.84,z+.82,1,.38,.7);
    box(paint,0,.84,1.175,.05,.38,.04);
    box(paint,0,1.22,.82,1.1,.09,.82);
    box(dark,0,.48,1.52,.44,.28,.06);
  }

  function draw(k,geo,town,parked,bodies) {
    const f = town.military, { range, helipad, gate } = f;
    const X = gate[0]+.5, Z = gate[1]+.5, base = town.setting==='base';
    if (helipad) {
      const { x,y,w,h } = helipad;
      k.panel('helipad',pad(),(u,v) => [x+u*w,.045,y+(1-v)*h],true);
      for (const a of [x+.2,x+w-.2]) for (const b of [y+.2,y+h-.2])
        k.box('glow',gold,a,.05,b,.14,.08,.14);
    }
    for (const [x,y] of f.targets) {
      k.box('timber','#805937',x+.5,0,y+.5,.1,1.1,.1);
      k.panel('bullseye',target(),(u,v) => [x+.1+u*.8,.47+v*.8,y+.58]);
      k.box('paint','#473526',x+.5,.46,y+.51,.83,.83,.12);
      k.box('paint',cream,x+.5,.025,y+range.h/2-.5,.046,.015,range.h-2);
    }
    k.box('paint',gold,range.x+range.w/2,.025,range.y+range.h-1,range.w,.02,.1);
    for (const [x,y] of f.crates) {
      k.box('planks','#caa776',x+.5,0,y+.5,.88,.73,.88);
      for (const dx of [.23,.77]) k.box('paint',dark,x+dx,0,y+.5,.07,.75,.9);
    }
    for (const v of f.vehicles) {
      const x = v.x+.5, z = v.y+.5;
      if (v.name === 'tank') {
        tank(k,geo,x,z);
        bodies.push([x-.76,z-1.4,x+.76,z+1.4]);
      } else if (v.name === 'truck') {
        truck(k,geo,x,z);
        bodies.push([x-.63,z-1.55,x+.63,z+1.55]);
      } else parked.push({ name:v.name,x,z,y:.02,turn:-Math.PI/2 });
      if (base && f.motor) for (const s of [-1,1]) k.box('paint',cream,x+s*1.25,.025,z,.06,.01,4.5);
    }
    // Keep the gate open for the road and the walk camera.
    for (const s of [-1,1]) {
      k.box('timber',dark,X+2*s,0,Z,.3,2.68,.3);
      k.box('glow',gold,X+2*s,2.68,Z,.2,.19,.2);
      if (f.motor) for (let i=0; i<9; i++)
        k.box('paint',i%2 ? cream : '#bb4530',X+1.69*s,i*.25,Z+.4,.11,.25,.11);
    }
    k.box('paint',dark,X,2.02,Z,4.25,.64,.28);
    sign(k,base ? 'Main gate' : f.motor ? 'FOB' : 'Camp',X,2.05,Z+.15,3.6,.58);
  }
  const models = fort => [...new Set(fort.vehicles.map(v => v.name).filter(n => n !== 'truck' && n !== 'tank'))];
  return { map, draw, building, barrier, models, truck };
})();
