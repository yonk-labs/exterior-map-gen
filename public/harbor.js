// The dock plan and 3D view share the same hull outlines, cargo and berths.
const dockyard = (() => {
  const navy = '#213543', white = '#fff4d9', gold = '#f3ae33', red = '#c74332', wood = '#916240';
  const colors = ['#c54c32','#1d7892','#d79825','#32836c','#445584'];
  const hull = [[-.39,0],[.39,0],[.5,.11],[.5,.72],[.38,.87],[0,1],[-.38,.87],[-.5,.72],[-.5,.11]];
  const platform = p => ({ x:p.x-1, y:p.y+p.h-5, w:6, h:5 });
  const beaconPier = (port,p) => port.lighthouse.x === p.x+1;
  // Share vertices between ripples, with darker water out past the piers.
  function sea(k,town) {
    const shore = town.harbor.shore, rows = k.low ? 1 : 3;
    const light = new k.Color('#409ea6'), dark = new k.Color('#195178');
    function vertex(x,j) {
      const z = shore+j/rows;
      const wave = Math.sin(2.7*z+x*.54+town.seed)*.6 + Math.cos(z*5.61-x*.79)*.4;
      const depth = (z-shore)/(town.height-shore);
      const tint = light.clone().lerp(dark,Math.min(1,Math.max(0,depth+.08*wave)));
      return { p:[x,-.45+.026*wave,z], c:'#'+tint.getHexString() };
    }
    const triangle = (a,b,c) => k.tri('water',[a.c,b.c,c.c],a.p,b.p,c.p);
    let prev;
    for (let j=0; j<=(town.height-shore)*rows; j++) {
      const row = Array.from({length:town.width+1},(_,x) => vertex(x,j));
      if (prev) for (let x=0; x<town.width; x++) {
        triangle(prev[x],row[x],row[x+1]);
        triangle(prev[x],row[x+1],prev[x+1]);
      }
      prev=row;
    }
  }

  function map(g,town,S) {
    const p = town.harbor;
    g.save();
    g.scale(S,S);
    const box = (color,x,y,w,h) => { g.fillStyle=color; g.fillRect(x,y,w,h); };
    const circle = (color,x,y,r) => { g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); };
    const sea = g.createLinearGradient(0,p.shore,0,town.height);
    sea.addColorStop(0,'#3e9e9d'); sea.addColorStop(1,'#235a79');
    box(sea,0,p.shore,town.width,town.height-p.shore);
    for (let y=p.shore; y<town.height; y++) for (let x=0; x<town.width; x++) {
      const n = Math.sin(13*x+7*y+town.seed);
      if (n>.55) box('#b8f5f347',x+.16,y+n*.8,n*.72,.065);
    }
    box(navy,0,p.shore-.16,town.width,.16);
    const deck = ({x,y,w,h}) => {
      box('#163e51',x-.12,y,w+.24,h+.18);
      box('#bc9369',x,y,w,h);
      for (let j=0; j<h; j+=.5) box('#997353',x,y+j,w,.06);
      for (let j=1; j<=h; j+=3) for (const a of [x,x+w]) circle(navy,a,y+j-.27,.16);
    };
    p.piers.forEach((pier,i) => {
      deck(pier);
      if (beaconPier(p,pier)) deck(platform(pier));
      const cx = pier.x+2;
      box(navy,cx-.75,pier.y+.32,1.5,1.05);
      g.fillStyle=white; g.font='bold .82px monospace'; g.textAlign='center';
      g.fillText(String(i+1).padStart(2,'0'),cx,pier.y+1.12);
    });
    for (const s of p.ships) {
      g.save(); g.translate(s.x+s.w/2,s.y);
      g.beginPath();
      for (const [u,v] of hull) g.lineTo(u*s.w,v*s.h);
      g.closePath(); g.fillStyle='#bd9366'; g.fill(); g.strokeStyle=navy; g.lineWidth=.23; g.stroke();
      if (s.kind==='sailboat') {
        for (const v of [.28,.62]) {
          box(wood,-s.w*.45,s.h*v-.12,s.w*.9,.24);
          box(white,-s.w*.4,s.h*v+.08,s.w*.8,.64);
          circle(navy,0,s.h*v,.18);
        }
      } else {
        box(white,-s.w*.39,.76,s.w*.78,1.9);
        box(navy,-s.w*.31,2,s.w*.62,.35);
        circle(red,0,1.35,.37);
        if (s.kind==='freighter') for (let j=0; j<3; j++) for (let i=0;i<2;i++)
          box(colors[(s.color+i+j)%5],-1.5+i*1.55,3+j*s.h*.16,1.43,s.h*.15);
        else circle(navy,0,s.h*.62,.63);
      }
      g.restore();
    }
    for (const c of p.cargo) {
      box(navy,c.x,c.y,c.w,1);
      box(c.kind==='container' ? colors[c.color] : '#b28148',c.x+.09,c.y+.09,c.w-.18,.82);
      if (c.kind==='barrels') circle(wood,c.x+.5,c.y+.5,.34);
      else for (let j=.25;j<c.w;j+=.44) box('#ffffff66',c.x+j,c.y+.12,.07,.76);
    }
    for (const {x,y} of p.cranes) {
      box(navy,x,y,2,2); box(p.modern ? gold : wood,x+.14,y+.14,1.72,1.72);
      box(navy,x+.75,y-.6,.5,5); box(gold,x+.83,y-.54,.34,4.9);
      circle(navy,x+1,y+4.42,.21);
    }
    const {x,y} = p.lighthouse;
    [navy,white,red,white,gold].forEach((c,i) => circle(c,x+1,y+1,1.1-i*.21));
    g.restore();
  }

  function container(k,x,y,z,w,d,color) {
    k.box('paint',color,x,y,z,w,.94,d);
    for (const side of [-1,1]) {
      k.box('paint',navy,x,y+.89,z+side*d*.5,w,.06,.05);
      k.box('paint',navy,x+side*w*.5,y,z,.055,.96,d+.02);
      for (let i=0; i<w-.1; i+=.28)
        k.box('paint',color,x-w/2+.09+i,y+.04,z+side*d*.5,.07,.84,.065);
    }
    for (let i=0; i<w-.1; i+=.28) k.box('paint',color,x-w/2+.09+i,y+.93,z,.055,.045,d);
  }

  function ship(k,geo,s,port) {
    const X = s.x+s.w/2, {y:z,w,h} = s, sails = s.kind==='sailboat', cargo = s.kind==='freighter';
    const top = cargo ? .82 : .36, paint = colors[s.color];
    const point = ([u,v],height,scale=1) => [X+u*w*scale,height,z+h*(.5+(v-.5)*scale)];
    const pole = (a,b,r=.026,c=navy) => k.tube('paint',c,a,b,r,r);
    for (let i=0; i<hull.length; i++) {
      const a = hull[i], b = hull[(i+1)%hull.length];
      const edge = (mat,c,y0,y1,t0,t1) => k.quad(mat,c,point(a,y0,t0),point(b,y0,t0),point(b,y1,t1),point(a,y1,t1));
      edge('paint',red,-.54,-.18,.85,.94);
      edge(sails ? 'planks' : 'paint',sails ? wood : paint,-.18,top-.1,.94,1);
      edge('paint',sails ? gold : white,top-.1,top,1,1);
      k.tri('planks','#e8c38c',point(a,top),point(b,top),[X,top,z+h/2]);
      pole(point(a,top),point(a,top+.29),.036);
      pole(point(a,top+.29),point(b,top+.29),.035,sails ? wood : white);
    }
    const pier = port.piers[s.pier], side = pier.x < s.x ? -1 : 1;
    for (const v of [.12,.72])
      pole([X+side*w*.5,top,z+h*v],[pier.x+2-side*2,.16,z+h*v+.38],.032,wood);
    if (sails) {
      for (const v of [.3,.63]) {
        const m = z+h*v, height = v<.5 ? 5.5 : 4.25;
        k.tube('timber',wood,[X,top,m],[X,height+.55,m],.11,.06);
        pole([X-w*.55,height,m],[X+w*.55,height,m],.07,wood);
        for (const side of [-1,1]) pole([X,height,m],[X+side*w*.47,top,m+.6]);
        // Billowing square sail, narrowing at the foot.
        const sail = (i,t) => [X+i*w*(.54-.12*t),height-2.45*t,m+.55*Math.sin(t*Math.PI)];
        for (let j=0;j<5;j++) k.quad('paint',j===1 && s.color%2 ? red : white,
          sail(-1,j/5),sail(1,j/5),sail(1,(j+1)/5),sail(-1,(j+1)/5));
        k.tri('paint',red,[X,height+.55,m],[X,height+.16,m],[X+.9,height+.35,m+.1]);
      }
      return;
    }

    const cabin = z+1.85, tall = cargo ? 1.72 : 1.22;
    k.box('paint',white,X,top,cabin,w*.73,tall,2.05);
    k.box('glass','#467180',X,top+tall-.52,cabin,w*.75,.42,2.08);
    for (let i=-1;i<=1;i++) k.box('paint',white,X+i*w*.22,top+tall-.53,cabin,.07,.5,2.13);
    k.box('paint',paint,X,top+tall,cabin,w*.83,.15,2.3);
    k.shape('paint',red,geo.barrel,X-.52,top+tall+.55,cabin-.3,.52,1,.52);
    k.shape('paint',navy,geo.barrel,X-.52,top+tall+1,cabin-.3,.55,.23,.55);
    pole([X+.45,top+tall,cabin],[X+.45,top+tall+1.4,cabin],.055,white);
    k.box('paint',white,X+.45,top+tall+1.05,cabin,.86,.06,.06);
    k.box('glow',gold,X+.45,top+tall+1.4,cabin,.12,.12,.12);
    if (cargo) {
      const length = (h*.78-3)/3;
      for (let i=0;i<3;i++) for (const j of [0,1])
        container(k,X-.77+j*1.54,top,z+3+(i+.5)*length,1.48,length-.08,colors[(s.color+i+j)%5]);
    } else {
      k.shape('paint',navy,geo.barrel,X,top+.18,z+h*.62,1.25,.36,1.25);
      for (let j=0; j<3; j++) for (const side of [-1,1])
        k.shape('paint',navy,geo.leaves,X+side*w*.5,0,z+h*(.22+.2*j),.36,.54,.54);
    }
  }

  // Dockside derrick with counterweight, pulley cable and suspended hook.
  function crane(k,geo,x,z,modern) {
    const mat = modern ? 'paint' : 'timber', paint = modern ? gold : '#c79155';
    const beam = (a,b,r,c=paint) => k.tube(mat,c,a,b,r,r);
    k.box('stone','#bdb19b',x,0,z,2,.38,2);
    for (const a of [-1,1]) for (const b of [-1,1])
      beam([x+a*.77,.36,z+b*.77],[x+a*.38,3,z+b*.38],.12);
    k.box('paint',navy,x,2.95,z,1.78,.25,1.86);
    k.box(mat,paint,x,3.2,z-.66,1.5,1,1.48);
    if (modern) {
      k.box('glass','#386479',x,3.55,z+.29,1.21,.68,.59);
      k.box('paint',paint,x,4.22,z+.29,1.34,.12,.72);
    }
    for (const s of [-1,1]) {
      beam([x+s*.48,3.2,z],[x+s*.09,6.38,z+5.8],.09);
      beam([x+s*.48,3.2,z],[x,6.25,z-.2],.075);
    }
    beam([x,4.26,z],[x,6.38,z+5.8],.09);
    for (let i=1;i<=5;i++) {
      const t=i/6;
      for (const s of [-1,1])
        beam([x+s*(.48-.39*t),3.2+3.18*t,z+5.8*t],[x,4.26+2.12*t,z+5.8*t],.052);
    }
    beam([x,6.25,z-.2],[x,6.38,z+5.8],.035,navy);
    beam([x,6.38,z+5.8],[x,3.82,z+5.8],.036,navy);
    k.box('paint',paint,x,3.52,z+5.8,.27,.34,.25);
    k.shape('paint',navy,geo.barrel,x,3.46,z+5.8,.19,.21,.19);
  }

  function lighthouse(k,geo,x,z,modern) {
    const stripe = modern ? red : '#ac6137';
    for (let i=0;i<5;i++) {
      k.tube(modern ? 'paint' : 'stone',i%2 ? stripe : white,[x,i,z],[x,i+1,z],1.02-i*.085,.935-i*.085);
      if (i%2===0) k.box('glass',navy,x,i+.32,z+.96-i*.085,.23,.43,.12);
    }
    k.shape('paint',navy,geo.barrel,x,5.1,z,1.95,.23,1.95);
    k.shape('glow',k.night ? '#ffbf43' : '#ffea9e',geo.barrel,x,5.74,z,.99,1.12,.99);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      k.box('paint',navy,x+.55*Math.cos(a),5.2,z+.55*Math.sin(a),.076,1.1,.076);
    }
    k.shape('paint',stripe,geo.cone,x,6.76,z,1.83,1.04,1.83);
    k.box('metal',navy,x,7.2,z,.08,.65,.08);
  }

  function warehouse(k,town,b,i,bendy) {
    const {x,y:z,w,h} = b, X=x+w/2, Z=z+h/2, front=z+h, top=2.55;
    const modern = town.harbor.modern, trim = colors[i%5], side = modern ? 'corrugated' : 'planks';
    if (bendy) k.warp = wonky.warpFor(town,b,i,top);
    k.box(side,modern ? '#ccc8b4' : '#be9362',X,0,Z,w,top,h);
    for (const s of [-1,1]) {
      const edge = X+s*(w/2+.18);
      k.quad(modern ? 'corrugated' : 'slate',modern ? '#657581' : '#948779',
        [X,top+1,z-.22],[X,top+1,front+.22],[edge,top,front+.22],[edge,top,z-.22]);
      k.tri('paint',trim,[x,top,Z+s*h/2],[x+w,top,Z+s*h/2],[X,top+1,Z+s*h/2]);
      k.box('paint',trim,edge,top-.13,Z,.13,.17,h+.46);
      for (let j=1;j<h;j+=2) k.box('glass','#6c8e97',X+s*w/2,1.54,z+j,.06,.62,1.49);
    }
    const bays = w >= 11 ? 3 : 1;
    for (let j=0;j<bays;j++) {
      const u = x+(j+.5)*w/bays;
      k.box('paint',trim,u,0,front,3.2,2.14,.14);
      k.box(side,modern ? '#97aaa8' : '#866244',u,0,front+.09,2.86,1.98,.09);
      for (let a=0;a<5;a++) k.box('paint',navy,u,a*.38,front+.15,2.86,.032,.04);
    }
    k.box('paint',white,X,2.26,front+.08,w-.34,.13,.13);
    k.warp=null;
  }

  const markers = new Map();
  function number(k,i,x,z) {
    if (!markers.has(i)) {
      const canvas = Object.assign(document.createElement('canvas'),{width:192,height:128});
      const g = canvas.getContext('2d');
      g.fillStyle=navy; g.fillRect(0,0,192,128);
      g.strokeStyle=white; g.lineWidth=5; g.strokeRect(5,5,182,118);
      g.fillStyle=white; g.font='bold 108px monospace'; g.textAlign='center';
      g.fillText(String(i+1).padStart(2,'0'),96,103);
      markers.set(i,canvas);
    }
    k.panel('berth:'+i,markers.get(i),(u,v) => [x+(u-.5)*1.5,.045,z+1.42-v],true);
  }

  function draw(k,geo,town) {
    const p = town.harbor;
    sea(k,town);
    function deck({x,y,w,h}) {
      k.box('timber',wood,x+w/2,-.24,y+h/2,w,.22,h);
      for (let i=0;i<h*2;i++)
        k.box('planks',i%3 ? '#d7b07e' : '#c29a70',x+w/2,-.025,y+i*.5+.25,w,.055,.49);
      for (const u of [x,x+w]) {
        k.box('timber','#795235',u,-.16,y+h/2,.14,.22,h);
        for (let i=1;i<=h;i+=3) {
          const v = y+i-.27;
          k.shape('timber','#826043',geo.barrel,u,-.31,v,.28,1.27,.28);
          k.shape('paint',navy,geo.barrel,u,.27,v,.31,.12,.31);
          k.shape('paint',white,geo.barrel,u,.16,v,.29,.065,.29);
        }
      }
    }
    k.box('stone','#bfbaaa',town.width/2,-.55,p.shore,town.width,.55,.26);
    for (const [i,pier] of p.piers.entries()) {
      number(k,i,pier.x+2,pier.y);
      if (beaconPier(p,pier)) {
        deck({ ...pier, h:pier.h-5 });
        deck(platform(pier));
      } else deck(pier);
    }
    // Quay edge mooring posts and loading lines, clear of the gangways.
    for (let x=1; x<town.width; x+=2) {
      if (town.tiles[p.shore][x] !== T.WATER) continue;
      if (p.modern) k.box('paint',gold,x+.5,.019,p.shore-.28,1.5,.012,.1);
      if (x%4===1) {
        k.shape('paint',navy,geo.barrel,x+.5,.18,p.shore-.16,.23,.38,.23);
        k.shape('paint',gold,geo.barrel,x+.5,.38,p.shore-.16,.35,.1,.35);
      }
    }
    if (p.modern) for (let x=1; x<town.width; x+=3)
      k.box('paint',white,x,.025,p.road+1.5,1.65,.01,.085);
    lighthouse(k,geo,p.lighthouse.x+1,p.lighthouse.y+1,p.modern);
    for (const v of p.ships) ship(k,geo,v,p);
    for (const c of p.cranes) crane(k,geo,c.x+1,c.y+1,p.modern);
    for (const c of p.cargo) {
      const X=c.x+c.w/2, Z=c.y+.5;
      if (c.kind==='container') {
        container(k,X,.02,Z,2.97,.94,colors[c.color]);
        if (c.stacked) container(k,X,.97,Z,2.97,.94,colors[(c.color+2)%5]);
      } else if (c.kind==='barrels') {
        for (const d of [-.22,.22]) {
          k.shape('planks','#b18954',geo.barrel,X+d,.37,Z+d,.55,.7,.55);
          for (const h of [.15,.56]) k.shape('paint',navy,geo.barrel,X+d,h,Z+d,.58,.07,.58);
        }
      } else {
        k.box('planks','#caa26f',X,.03,Z,.89,.84,.89);
        for (const d of [-.29,.29]) k.box('timber',wood,X+d,.03,Z,.065,.87,.92);
      }
    }
  }
  return { draw, map, warehouse };
})();
