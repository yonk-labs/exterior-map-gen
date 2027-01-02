// The dock plan and 3D view share the same hull outlines, cargo and berths.
const dockyard = (() => {
  const navy = '#213543', white = '#fff4d9', gold = '#f3ae33', red = '#c74332', wood = '#916240';
  const { colors, container } = industry;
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
    const p = town.harbor || town.wharf;
    g.save();
    g.scale(S,S);
    const box = (color,x,y,w,h) => { g.fillStyle=color; g.fillRect(x,y,w,h); };
    const circle = (color,x,y,r) => { g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); };
    if (!town.harbor) { p.ships.forEach(vessel); g.restore(); return; } // the wharf of a town: the page draws the rest
    const sea = g.createLinearGradient(0,p.shore,0,town.height);
    sea.addColorStop(0,'#3e9e9d'); sea.addColorStop(1,'#235a79');
    const c = town.core || { x:0, w:town.width }, wet = (x,y) => (x >= c.x && x < c.x+c.w) || town.tiles[y][x] === T.WATER; // open country has a shore of its own
    box(sea,c.x,p.shore,c.w,town.height-p.shore);
    if (town.core) for (let y=p.shore; y<town.height; y++) for (let x=0; x<town.width; x++) if ((x < c.x || x >= c.x+c.w) && wet(x,y)) box(sea,x,y,1.02,1.02);
    for (let y=p.shore; y<town.height; y++) for (let x=0; x<town.width; x++) if (wet(x,y)) {
      const n = Math.sin(13*x+7*y+town.seed);
      if (n>.55) box('#b8f5f347',x+.16,y+n*.8,n*.72,.065);
    }
    box(navy,c.x,p.shore-.16,c.w,.16);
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
    p.ships.forEach(vessel);
    function vessel(s) {
      if (s.masts) return plan(g,s);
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
    for (const {x,y} of p.cranes) {
      box(navy,x,y,2,2); box(p.modern ? gold : wood,x+.14,y+.14,1.72,1.72);
      box(navy,x+.75,y-.6,.5,5); box(gold,x+.83,y-.54,.34,4.9);
      circle(navy,x+1,y+4.42,.21);
    }
    const {x,y} = p.lighthouse;
    [navy,white,red,white,gold].forEach((c,i) => circle(c,x+1,y+1,1.1-i*.21));
    g.restore();
  }

  function ship(k,geo,s,port) {
    if (s.masts) return sailing(k,geo,s,port);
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

  // Ships of sail from the 1700s, built up plank by plank. town.js says where the deck, the masts and the gangway are.
  const tone = (r,g,b) => ({ isColor:true, r, g, b }); // above 1 it brightens the dark pictures of old wood
  const OILED = [tone(5,3.3,1.75),tone(5.7,3.8,2),tone(4.4,2.9,1.6)], TAR = tone(.62,.52,.46), SCRUBBED = [tone(2.6,2.5,2),tone(2.9,2.75,2.2),tone(2.3,2.2,1.75)];
  const PINE = tone(2.7,1.75,.8), SPAR = tone(1.1,.8,.6), OAK = tone(2.3,1.9,1.5), ROPE = '#54452f', TARRED = '#221c17', CLOTH = [tone(1.12,.98,.72),tone(1.02,.88,.63)], GILT = '#c99a3a', IRON = '#26282a';
  const PAINTS = [tone(1,2.6,6.2),tone(1.2,2.9,2),tone(5,1.2,.7),tone(7.2,4.6,1.1),tone(.8,.75,.8)]; // blue, green, oxide red, ochre, black
  const unit = v => Math.min(1,Math.max(0,v));
  const afloat = (town,x,y) => !!town.wharf?.ships.some(s => aboardOf(s,x,y));
  const aboardOf = (s,x,y) => s.gangway && ((x>=s.x && x<s.x+s.w && y>=s.y && y<s.y+s.h) || (x===s.gangway[0] && y===s.gangway[1]));
  // Half the width of the hull, u rows from the stern. f runs from the keel to the rail: the bow leans forward, and the sides lean in above the water.
  const bowOf = s => Math.min(4,s.h*.4);
  function beam(s,u,f) {
    const bow = bowOf(s), t = unit((u-s.h+bow)/bow);
    return s.w/2*(u<3 ? 1-.13*((3-u)/3.45)**2 : 1)*(.955+.085*Math.sin(Math.PI*Math.min(1,f*1.15)))*(1-t**2.5)**.62;
  }

  function sailing(k,geo,s,port) {
    const { x, y:Z, w, h, deck, aft, masts, hold } = s, X = x+w/2, half = w/2, brig = aft>0, low = k.low, poop = deck+(brig ? .5 : 0), paint = PAINTS[s.color%5];
    const pier = port.piers[s.pier], side = pier.x<x ? -1 : 1, gate = s.gangway ? s.gangway[1]-Z : -9, bow = bowOf(s), stern = -.45;
    const sheer = u => .3*unit((u/h-.5)*2)**2+.07*unit((.3-u/h)*3)**2;
    const rail = u => deck+.4+(brig ? .46*(1-unit((u-aft-.45)/.45)) : 0);
    const at = (d,u,y,out=0) => { // a point of the hull: side, rows from the stern, height
      const f = unit((y+.62)/1.55), t = unit((u-h+bow)/bow);
      return [X+d*Math.max(0,beam(s,u,f)+out),y+sheer(u)*unit((y+.25)/.8),Z+u+t*(.3*f-.35*(1-f))];
    };
    const fore = (low ? [.35,.6,.8,.92,1] : [.14,.28,.4,.52,.62,.71,.79,.86,.92,.965,1]).map(t => h-bow+t*bow), us = [stern,aft,aft+.45,aft+.9,gate+.1,gate+.9,...fore];
    for (let u=0; u<=h-bow; u+=low ? 2 : .75) us.push(u);
    const stations = [...new Set(us)].filter(u => u>=stern && u<=h).sort((a,b) => a-b);
    const line = (a,b,r=.014,c=TARRED) => k.tube('paint',c,a,b,r,r);
    const band = (mat,tint,y0,y1,out=0) => stations.slice(1).forEach((v,i) => { // one plank, all along both sides
      const u = stations[i], [a,b] = [u,v].map(e => Math.min(y1,rail(e)));
      if (a<=y0 && b<=y0) return;
      for (const d of [-1,1]) {
        if (d===side && y1>deck+.05 && u>=gate+.09 && v<=gate+.91) continue; // the entry port
        k.quad(mat,tint(Math.floor((u+d)/2.3)),at(d,u,y0,out),at(d,v,y0,out),at(d,v,Math.max(y0,b),out),at(d,u,Math.max(y0,a),out));
      }
    });
    // Tarred bottom, oiled planks between two wales, painted upper works under a gilded moulding.
    band('boards',() => TAR,-.7,-.3);
    for (let i=0; i<2; i++) band('boards',n => OILED[Math.abs(n+i*2)%3],-.3+i*.15,-.15+i*.15);
    band('timber',() => TAR,0,.13,.05); for (const y of [0,.13]) lip(y,.05,'timber',TAR);
    band('boards',n => OILED[Math.abs(n+1)%3],.13,.27);
    band('timber',() => TAR,.27,.37,.04); lip(.37,.04,'timber',TAR);
    for (let i=0; i<7; i++) band('boards',n => { const g = [1,.84,1.14][Math.abs(n+i)%3]; return shade(paint,g); },.37+i*.145,.515+i*.145);
    band('paint',() => GILT,deck+.02,deck+.055,.02);
    if (brig) for (const d of [-1,1]) for (let i=1; i<stations.length && stations[i]<=aft+.5; i++) k.quad('paint',GILT,at(d,stations[i-1],poop+.02,.02),at(d,stations[i],poop+.02,.02),at(d,stations[i],poop+.06,.02),at(d,stations[i-1],poop+.06,.02));
    function shade(c,g) { const id = `${s.color} ${g}`; return shades.get(id) || shades.set(id,tone(c.r*g,c.g*g,c.b*g)).get(id); }
    function lip(y,out,mat,tint) { // the top or the underside of a wale
      stations.slice(1).forEach((v,i) => { for (const d of [-1,1]) k.quad(mat,tint,at(d,stations[i],y),at(d,v,y),at(d,v,y,out),at(d,stations[i],y,out)); });
    }
    // The inside of the bulwark, and the rail on top of it.
    stations.slice(1).forEach((v,i) => {
      const u = stations[i];
      for (const d of [-1,1]) {
        if (d===side && u>=gate+.09 && v<=gate+.91) continue;
        const a = rail(u), b = rail(v), floor = v<=aft && brig ? poop : deck;
        const foot = e => { const p = at(d,e,floor,-.11); return [p[0],floor-.05,p[2]]; }; // the deck stays level where the side sweeps up
        k.quad('boards',OILED[1],foot(u),foot(v),at(d,v,b,-.11),at(d,u,a,-.11));
        k.quad('timber',OAK,at(d,u,a+.035,-.15),at(d,v,b+.035,-.15),at(d,v,b+.035,.06),at(d,u,a+.035,.06));
        for (const o of [-.15,.06]) k.quad('timber',OAK,at(d,u,a-.03,o),at(d,v,b-.03,o),at(d,v,b+.035,o),at(d,u,a+.035,o));
      }
    });
    // Deck planks with tarred seams, laid fore and aft.
    const planks = (y,from,to,wide=half) => {
      for (let i=0, n=Math.round(wide*2/.2); i<n; i++) {
        const c = -wide+(i+.5)*wide*2/n, a = Math.abs(c)+.1, t = a<half*.97 ? (1-(a/half/.97)**(1/.62))**(1/2.5) : 0;
        const end = Math.min(to,h-bow+t*bow), start = Math.max(from,a>half*.86 ? 1.2 : a>half*.8 ? .2 : from);
        for (let u=start, j=0; u<end-.05; j++) {
          const v = Math.min(end,u+(j ? 2.6 : 1+(i*7%5)*.4));
          k.quad('thatch',SCRUBBED[(i*5+j*2)%3],[X+c-.09,y,Z+u+.01],[X+c-.09,y,Z+v-.01],[X+c+.09,y,Z+v-.01],[X+c+.09,y,Z+u+.01]);
          u = v;
        }
      }
    };
    const under = (y,from,to) => stations.slice(1).forEach((v,i) => { const u = Math.max(from,stations[i]), e = Math.min(to,v); if (u<e) k.quad('timber',TAR,...[[-1,u],[-1,e],[1,e],[1,u]].map(([d,r]) => { const p = at(d,r,deck,-.05); return [p[0],y,p[2]]; })); });
    under(deck-.015,stern,h); planks(deck,brig ? aft : stern,h);
    if (brig) { under(poop-.015,stern,aft); planks(poop,stern,aft); planks(poop,aft,aft+1,half-1); k.box('timber',TAR,X,poop-.06,Z+aft+.5,w-2.04,.045,.98); }
    back(); if (brig) cabin(); else trunk();
    hatch(); bows(); rigging();
    for (const u of [.6,h-bow-.2]) { // moored with two ropes that hang through
      const a = at(side,u,rail(u)), b = [side<0 ? pier.x+pier.w-.3 : pier.x+.3,.2,Z+u+(u<1 ? .9 : -.7)], p = t => a.map((v,n) => v+(b[n]-v)*t-(n===1 ? .7*t*(1-t) : 0));
      for (let i=0; i<4; i++) line(p(i/4),p((i+1)/4),.026,ROPE);
    }
    if (s.gangway && port.shore) gangway(k,s);

    // The stern: cabin windows between carved and gilded mouldings, a raised taffrail, the rudder, a lantern and the ensign.
    function back() {
      const z = Z+stern, top = rail(stern)+sheer(stern), edge = y => [-1,1].map(d => at(d,stern,y,.03));
      for (let i=0, n=16; i<n; i++) {
        const [y,e] = [i,i+1].map(i => -.7+i*(rail(stern)+.7)/n), [a,b] = edge(y), [c,d] = edge(e);
        k.quad('boards',y<-.3 ? TAR : y<.3 ? OILED[i%3] : shade(paint,[1,.84,1.14][i%3]),a,b,d,c);
        for (const [p,q] of [[a,c],[b,d]]) k.tube('timber',y<.3 ? TAR : OAK,p,q,.055,.055);
      }
      const arch = e => top+.14+.24*Math.cos(e*Math.PI/2), b = beam(s,stern,1);
      for (let i=-4; i<4; i++) {
        const [p,q] = [i/4,(i+1)/4];
        k.quad('boards',shade(paint,.84),[X+p*b,top,z],[X+q*b,top,z],[X+q*b,arch(q),z],[X+p*b,arch(p),z]);
        k.tube('paint',GILT,[X+p*b,arch(p),z],[X+q*b,arch(q),z],.045,.045);
      }
      const n = brig ? 4 : 2, y = brig ? .62 : .1, tall = brig ? .32 : .2;
      for (let i=0; i<n; i++) {
        const c = X+(i-(n-1)/2)*half*1.5/n;
        k.box('paint','#e9dfc4',c,y-.04,z-.02,.5,tall+.08,.05); k.box('glass','#4c6672',c,y,z-.035,.42,tall,.05);
        for (const o of [-.07,.07]) k.box('paint','#e9dfc4',c+o,y,z-.05,.022,tall,.04);
        k.box('paint','#e9dfc4',c,y+tall/2-.01,z-.05,.42,.022,.04);
      }
      for (const e of [y-.1,y+tall+.08]) k.box('paint',GILT,X,e,z-.03,b*1.9,.04,.07);
      if (brig) for (const d of [-1,1]) { // a small window of the cabin on each side
        const [px,,pz] = at(d,.62,.78);
        k.box('paint',GILT,px,.58,pz,.12,.42,.62); k.box('glass','#4c6672',px+d*.03,.64,pz,.1,.3,.46); k.box('paint','#e9dfc4',px+d*.05,.64,pz,.08,.3,.03);
      }
      k.box('timber',TAR,X,-.7,z-.14,.09,deck+.5,.3);
      for (const c of brig ? [-.8,.8] : [.5]) { k.tube('paint',IRON,[X+c,top,z],[X+c,top+.42,z-.12],.02,.02); k.box('glow','#ffd98a',X+c,top+.42,z-.12,.13,.17,.13); k.shape('paint',GILT,geo.cone,X+c,top+.64,z-.12,.22,.12,.22); }
      const staff = [X,top+2.3,z-.62], flag = (a,v) => [X+.1*Math.sin(a*5)*a,staff[1]-.12-v*.74-a*.2,staff[2]-.02-a*1.25];
      k.tube('thatch',PINE,[X,top,z],staff,.035,.02);
      const cols = 8, cell = (a0,a1,v0,v1,c,o=0) => k.quad('paint',c,...[[a0,v0],[a0,v1],[a1,v1],[a1,v0]].map(([a,v]) => { const p = flag(a,v); p[0] += o; return p; }));
      for (let i=0; i<cols; i++) cell(i/cols,(i+1)/cols,0,1,'#a52a25'); // the red ensign of a merchant ship
      for (const o of [-.008,.008]) for (let i=0; i<3; i++) { const a = i/cols, e = (i+1)/cols; cell(a,e,0,.5,'#22315e',o); cell(a,e,.19,.31,'#efe6d2',o*2); cell(a,e,.22,.28,'#a52a25',o*3); if (i===1) { cell(a,e,0,.5,'#efe6d2',o*2); cell(a+.03,e-.03,0,.5,'#a52a25',o*3); } }
    }
    // Under the quarterdeck: a panelled front with a door, steps on both sides, and the wheel behind a balustrade above it.
    function cabin() {
      const front = Z+aft+1, inner = half-1;
      for (let i=0; i<4; i++) k.quad('boards',OILED[i%3],[X-inner,deck+i*.125,front],[X+inner,deck+i*.125,front],[X+inner,deck+.125+i*.125,front],[X-inner,deck+.125+i*.125,front]);
      k.box('timber',OAK,X,deck,front+.02,.46,.47,.05); k.box('boards',shade(paint,1),X,deck,front+.04,.36,.43,.05); k.box('paint',GILT,X+.12,deck+.2,front+.07,.04,.04,.03);
      for (const c of [-.62,.62]) { k.box('paint','#e9dfc4',X+c,deck+.17,front+.01,.34,.24,.04); k.box('glass','#4c6672',X+c,deck+.2,front+.025,.28,.18,.04); }
      k.box('paint',GILT,X,poop-.03,front+.02,inner*2+.06,.045,.07);
      for (const d of [-1,1]) {
        const c = X+d*(inner+.5), e = X+d*inner;
        k.quad('boards',OILED[0],[e,deck,Z+aft],[e,deck,front],[e,poop,front],[e,poop,Z+aft]);
        k.quad('boards',OILED[2],[c-.5,deck,Z+aft],[c+.5,deck,Z+aft],[c+.5,poop,Z+aft],[c-.5,poop,Z+aft]);
        for (let i=0; i<5; i++) { const y = poop-(i+1)*.5/5; k.box('thatch',SCRUBBED[i%3],c,y-.035,Z+aft+(i+.5)/5,.84,.05,.25); }
        for (const o of [-.43,.43]) for (const q of [0,.1]) k.tube('timber',OAK,[c+o,poop-.02-q,Z+aft],[c+o,deck+.05-q,front],.035,.035);
        for (let i=0; i<=4; i++) k.tube('thatch',PINE,[e,poop,Z+aft+.05+i*.225],[e,poop+.3,Z+aft+.05+i*.225],.03,.03);
        k.box('timber',OAK,e,poop+.3,Z+aft+.5,.09,.05,1);
      }
      for (let i=0; i<=8; i++) k.shape('thatch',PINE,geo.barrel,X-inner+i*inner/4,poop+.15,front-.05,.07,.3,.07);
      k.box('timber',OAK,X,poop+.3,front-.05,inner*2+.09,.05,.1);
      const z = Z+aft+.42, y = poop+.4, R = .3; // the wheel
      for (const c of [-.17,.17]) k.box('timber',OAK,X+c,poop,z,.06,.48,.16);
      k.tube('timber',OAK,[X-.2,y,z],[X+.2,y,z],.07,.07);
      for (let i=0; i<10; i++) {
        const [a,b] = [i,i+1].map(n => n*Math.PI/5), p = (a,r) => [X+r*Math.cos(a),y+r*Math.sin(a),z-.13];
        k.tube('timber',OAK,p(a,R),p(b,R),.026,.026); if (i%2===0 || !low) k.tube('thatch',PINE,p(a,0),p(a,R+.12),.018,.018);
      }
      k.box('timber',OAK,X+.55,poop,z,.3,.42,.26); k.box('glass','#4c6672',X+.55,poop+.27,z-.02,.2,.1,.26); k.shape('paint',GILT,geo.dome,X+.55,poop+.42,z,.2,.18,.2); // the compass
    }
    // The low cabin of a sloop with its sliding hatch, and the tiller.
    function trunk() {
      const [a,b] = hold, long = b-a+.84, z = Z+(a+b+1)/2;
      for (let i=0; i<3; i++) k.box('boards',OILED[i],X,deck+i*.13,z,.84,.13,long);
      k.box('thatch',SCRUBBED[1],X,deck+.39,z,.94,.05,long+.1); k.box('timber',OAK,X,deck+.44,z-long*.2,.5,.06,long*.5);
      for (const d of [-1,1]) for (let i=a; i<=b; i++) k.box('glass','#4c6672',X+d*.42,deck+.16,Z+i+.5,.04,.14,.3);
      k.tube('timber',OAK,[X,deck+.3,Z+stern],[X,deck+.44,Z+.72],.04,.03);
    }
    // The cargo hatch of a brig: the ship's boat is turned over on it, or casks wait beside the grating.
    function hatch() {
      const g = gate+.5;
      if (brig) { k.box('timber',OAK,X,deck,Z+g,1.1,.035,.74); for (let i=0; i<6; i++) k.box('paint','#15110e',X-.4+i*.16,deck+.03,Z+g,.08,.01,.56); }
      if (!brig || !hold) return;
      const [a,b] = hold, long = b-a+1, z = Z+a+long/2;
      k.box('timber',OAK,X,deck,z,1.7,.14,long-.16);
      if (long<2) { for (const [c,e] of [[-.5,0],[.02,.1],[.52,-.06]]) cask(X+c,deck+.14,z+e); return; }
      const ring = [[-.5,.06],[-.42,.3],[-.2,.48],[.12,.5],[.36,.34],[.5,.03]].map(([v,r]) => [v*(long-.1),r*1.15]), arc = low ? 4 : 8;
      for (let i=1; i<ring.length; i++) for (let j=0; j<arc; j++) {
        const p = ([v,r],n) => { const q = n/arc*Math.PI; return [X-r*Math.cos(q),deck+.2+.52*Math.sqrt(r/.58)*Math.sin(q),z+v]; };
        k.quad('boards',j===0 || j===arc-1 ? shade(paint,1.14) : OILED[j%3],p(ring[i-1],j),p(ring[i],j),p(ring[i],j+1),p(ring[i-1],j+1));
      }
      k.tube('timber',OAK,[X,deck+.3,z-long*.49],[X,deck+.74,z-long*.2],.03,.03); k.tube('timber',OAK,[X,deck+.74,z-long*.2],[X,deck+.72,z+long*.3],.03,.03);
      for (const v of [-.24,.24]) for (const d of [-1,1]) line([X+d*.75,deck+.13,z+v*long],[X+d*.3,deck+.69,z+v*long],.016,ROPE);
    }
    function cask(cx,y,z,r=.36) { k.shape('thatch',PINE,geo.barrel,cx,y+.2,z,r,.4,r); for (const e of [.07,.2,.33]) k.shape('paint',IRON,geo.barrel,cx,y+e,z,r+.02,.03,r+.02); }
    // The bow: windlass with the bell over it, catheads with the anchors, stem, figurehead and bowsprit.
    function bows() {
      const z = Z+h-1.5, y = deck+.27;
      for (const c of [-.62,.62].map(c => c*(half-.3)/1.7)) k.box('timber',OAK,X+c,deck,z,.13,.52,.24);
      k.tube('timber',OAK,[X-.72*(half-.3)/1.7,y,z],[X+.72*(half-.3)/1.7,y,z],.15,.15);
      for (const c of [-.3,0,.3]) k.tube('paint',ROPE,[X+c*.9-.07,y,z],[X+c*.9+.07,y,z],.18,.18);
      for (const c of [-.2,.2]) k.box('timber',OAK,X+c,deck+.3,z,.05,.55,.07); k.box('timber',OAK,X,deck+.84,z,.5,.05,.1); k.shape('paint',GILT,geo.cone,X,deck+.68,z,.2,.24,.2);
      const stem = [-.7,-.2,.3,.75,rail(h)+.02].map(y => at(1,h,y));
      for (let i=1; i<stem.length; i++) k.tube('timber',TAR,stem[i-1],stem[i],.1,.1);
      const nose = stem[4], tip = [X,nose[1]+.95,Z+h+1.75], head = [X,nose[1]-.2,nose[2]+.42];
      for (const o of [-.05,.05]) k.tri('timber',TAR,[X+o,stem[1][1],stem[1][2]],[X+o,head[1],head[2]],[X+o,nose[1]-.05,nose[2]]);
      k.tube('paint',GILT,stem[2],head,.04,.05); k.shape('paint',GILT,geo.leaves,X,head[1]+.08,head[2],.15,.3,.17); k.shape('paint',GILT,geo.leaves,X,head[1]+.24,head[2]+.04,.1,.12,.11);
      k.tube('thatch',PINE,[X,deck+.35,Z+h-1.1],[X,nose[1]+.5,Z+h+.75],.11,.085); k.tube('thatch',PINE,[X,nose[1]+.52,Z+h+.3],tip,.055,.03);
      for (const e of [.1,.45]) k.tube('paint',ROPE,[X,nose[1]+.2+e*.66,Z+h+e-.03],[X,nose[1]+.22+e*.66,Z+h+e+.05],.11,.11);
      furled([X,nose[1]+.62,Z+h+.35],[X,nose[1]+1,Z+h+1.5],.075); line(tip,head);
      for (const d of [-1,1]) {
        const u = h-bow*.42, p = at(d,u,rail(u)), o = [p[0]+d*.34,p[1]+.06,p[2]+.16], f = [o[0],o[1]-.66,o[2]];
        k.tube('timber',OAK,[p[0]-d*.3,p[1]-.02,p[2]-.1],o,.06,.06); line(o,[o[0],o[1]-.2,o[2]],.025,ROPE);
        k.tube('timber',OAK,[o[0],o[1]-.22,o[2]-.27],[o[0],o[1]-.22,o[2]+.27],.035,.035); k.tube('paint',IRON,[o[0],o[1]-.16,o[2]],f,.03,.03);
        for (const e of [-1,1]) k.tube('paint',IRON,f,[f[0],f[1]+.2,f[2]+e*.26],.035,.02);
        if (brig) for (let r=aft+1; r<h-bow; r++) if (!(d===side && r===gate)) { // gun ports, shut
          const q = at(d,r+.5,deck+.2,.012);
          k.box('paint',GILT,q[0]-d*.03,q[1]-.13,q[2],.16,.28,.36); k.box('boards',s.color%5===4 ? shade(PAINTS[2],1) : TAR,q[0]-d*.03,q[1]-.1,q[2],.2,.22,.3);
        }
      }
    }
    // A furled sail: canvas rolled up in folds, with gaskets round it.
    function furled(a,b,r,n=low ? 3 : 7) {
      const p = t => a.map((v,i) => v+(b[i]-v)*t-(i===1 ? .035*Math.sin(t*Math.PI*n) **2 : 0)), fat = t => r*(.62+.38*Math.sin(Math.PI*unit(t*.9+.05)))*(1+.16*Math.sin(t*23+a[2]));
      for (let i=0; i<n; i++) { k.tube('plaster',CLOTH[i%2],p(i/n),p((i+1)/n),fat(i/n),fat((i+1)/n)); if (i) k.tube('paint',ROPE,p(i/n-.008),p(i/n+.008),fat(i/n)*1.1,fat(i/n)*1.1); }
    }
    // A sail of sewn cloths that hangs from its gaff to dry, with two rows of reef points.
    function hanging(tack,clew,peak,throat) {
      const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t), rows = low ? 2 : 5, n = low ? 4 : 9;
      const p = (a,b) => { const q = mix(mix(tack,clew,a),mix(throat,peak,a),b); q[0] += .3*Math.sin(a*Math.PI)*Math.sin(b*Math.PI*.9+.2)+.035*Math.sin(a*26); return q; };
      for (let i=0; i<n; i++) for (let j=0; j<rows; j++) k.quad('plaster',CLOTH[i%2],p(i/n,j/rows),p((i+1)/n,j/rows),p((i+1)/n,(j+1)/rows),p(i/n,(j+1)/rows));
      if (!low) for (const b of [.2,.36]) for (let i=0; i<n; i++) { const q = p((i+.5)/n,b); for (const o of [-.02,.02]) line([q[0]+o,q[1],q[2]],[q[0]+o*1.6,q[1]-.14,q[2]],.008,ROPE); }
    }
    function rigging() {
      const q = Math.min(1.1,.74+h/42), tip = [X,rail(h)+sheer(h)+.95,Z+h+1.75];
      const tall = brig ? [8.6*q,7.7*q] : [7.4*q], split = brig ? .55 : .72, cap = masts.map((r,i) => [X,deck+tall[i]*split,Z+r+.5-i*.02]);
      masts.forEach((r,i) => {
        const z = Z+r+.5, H = tall[i], [, hounds] = cap[i], top = deck+H;
        k.tube('thatch',PINE,[X,deck,z],[X,hounds+.35,z],.15,.11); k.tube('thatch',PINE,[X,hounds-.1,z+.14],[X,top,z+.14],.085,.03);
        for (let e=1; e<5; e++) k.tube('paint',e%2 ? IRON : ROPE,[X,deck+e*H*.1,z],[X,deck+e*H*.1+.09,z],.158-e*.008,.158-e*.008);
        k.box('timber',SPAR,X,hounds-.02,z+.08,brig ? .95 : .5,.06,brig ? .72 : .4); k.box('timber',SPAR,X,hounds+.33,z+.07,.26,.09,.4);
        if (brig) k.box('timber',SPAR,X,hounds+.84*split,z+.95*.05,.01,.01,.01);
        // The fife rail round the foot of the mast: pins, and coils of rope.
        const wide = brig ? 1.5 : .8;
        for (const c of [-wide/2,wide/2]) for (const e of [-.3,.3]) k.box('timber',OAK,X+c,deck,z+e,.1,.46,.1);
        for (const e of [-.3,.3]) { k.box('timber',OAK,X,deck+.38,z+e,wide+.16,.07,.12); if (!low) for (let n=0; n<5; n++) k.tube('thatch',PINE,[X+(n-2)*wide/5,deck+.3,z+e],[X+(n-2)*wide/5,deck+.54,z+e],.022,.022); }
        for (const c of [-wide/2,wide/2]) k.box('timber',OAK,X+c,deck+.38,z,.12,.07,.6);
        for (const c of brig ? [-.45,.42] : [-.24,.24]) for (let n=0; n<3; n++) k.shape('paint',n%2 ? ROPE : '#6a583c',geo.barrel,X+c,deck+.03+n*.05,z,.4-n*.05,.05,.4-n*.05);
        // Yards with the sails furled on them. Every yard hangs in front of its mast.
        const yards = brig ? [[.45,half+.25],[.7,half*.8],[.89,half*.54]] : [[.8,half+.1]];
        for (const [f,reach] of yards) {
          const y = deck+H*f, e = z+(f<split ? .24 : .3), lift = [X,Math.min(top,y+H*.12),z+.1];
          k.tube('timber',SPAR,[X-reach,y,e],[X,y,e],.03,.065); k.tube('timber',SPAR,[X,y,e],[X+reach,y,e],.065,.03);
          furled([X-reach*.9,y+.1,e+.03],[X+reach*.9,y+.1,e+.03],f<split ? .15 : .115);
          if (!low) for (const d of [-1,1]) {
            line([X+d*reach*.96,y,e],lift,.011);
            line([X+d*reach*.96,y-.02,e],[X,y-.22,e],.009); // the footrope hangs below the yard
          }
        }
        // Shrouds down to the channels on both sides, with deadeyes and ratlines.
        for (const d of [-1,1]) {
          const offs = low ? [0] : [-.3,0,.3], u = r+.5, base = o => { const p = at(d,u+o,rail(u+o)-.02,.13); return [p[0],p[1],p[2]]; }, a = base(0), head = [X+d*.1,hounds,z];
          k.box('timber',TAR,a[0]-d*.05,deck+.24,a[2],.2,.05,.9);
          for (const o of offs) {
            const p = base(o); line([p[0],deck+.28,p[2]],[p[0],p[1]+.16,p[2]],.018); line([p[0],p[1]+.16,p[2]],head,.017);
            if (!low) for (const e of [.02,.16]) k.shape('timber',TAR,geo.leaves,p[0],p[1]+e,p[2],.09,.1,.09);
          }
          if (!low) for (let n=1; n<11; n++) { const f = n/12, l = [-.3,.3].map(o => base(o).map((v,i) => (i===1 ? v+.16 : v)+(head[i]-(i===1 ? v+.16 : v))*f)); line(...l,.009,ROPE); }
          const back = at(d,Math.max(.2,u-1.15),rail(Math.max(.2,u-1.15)),.02); line(back,[X,top-.5,z+.14],.011); // the backstay
        }
      });
      const last = masts.length-1, main = Z+masts[0]+.5;
      line(cap[last],[X,rail(h)+sheer(h)+.42,Z+h+.6],.024); line([X,deck+tall[last]-.3,Z+masts[last]+.6],tip,.014);
      if (brig) { line(cap[0],[X,deck+.5,Z+masts[1]+.3],.024); line([X,deck+tall[0]-.3,main+.1],[X,deck+tall[1]*.62,Z+masts[1]+.5],.014); }
      // The gaff sail on the after side of the main mast. Its boom swings well above the heads on the quarterdeck.
      const foot = poop+1.1, long = masts[0]+.9, high = deck+tall[0]*(brig ? .5 : .66), luff = main-.16;
      const clew = [X+.12,foot+.14,luff-long], peak = [X+.1,high+long*.42,luff-long*.66];
      k.tube('thatch',PINE,[X,foot,luff],[clew[0],clew[1]-.02,clew[2]-.25],.065,.045); k.tube('thatch',PINE,[X,high,luff],[peak[0],peak[1]+.08,peak[2]-.12],.055,.035);
      hanging([X,foot+.1,luff],[clew[0],clew[1]+.08,clew[2]],[peak[0],peak[1]-.02,peak[2]],[X,high-.05,luff]);
      line(peak,cap[0],.014); line([clew[0],clew[1],clew[2]],[X,rail(stern)+.3,Z+stern+.1],.02,ROPE);
      for (let i=0; i<(low ? 1 : 5); i++) { const t = deck+tall[0]; const p = (a,v) => [X+a*1.5,t-.06-v*.1*(1-a)-.1*Math.sin(a*6)*a,main+.14+.12*Math.sin(a*5)]; const [a,b] = low ? [0,1] : [i/5,(i+1)/5]; k.quad('paint',i%2 ? '#efe6d2' : '#a52a25',p(a,0),p(b,0),p(b,1.4),p(a,1.4)); } // the pennant
    }
  }
  const shades = new Map();

  // A gangway of planks with cleats across it and a rope along each side, from the pier up to the deck.
  function gangway(k,s) {
    const [x,y] = s.gangway, left = x<s.x, p = (t,o) => [left ? x-.3+t*1.42 : x+1.3-t*1.42,.1+unit((t*1.42-.3)/1.02)*(s.deck-.07),y+.5+o];
    for (let i=0; i<4; i++) {
      const o = -.3+i*.2, [a,b,c,d] = [p(0,o-.09),p(1,o-.09),p(1,o+.09),p(0,o+.09)], down = q => [q[0],q[1]-.06,q[2]], m = [p(.212,o-.09),p(.212,o+.09)];
      k.quad('boards',OILED[i%3],a,m[0],m[1],d); k.quad('boards',OILED[i%3],m[0],b,c,m[1]);
      for (const [q,r] of [[m[0],b],[m[1],c],[a,m[0]],[d,m[1]]]) k.quad('timber',OAK,down(q),down(r),r,q);
    }
    for (let i=1; i<7; i++) { const q = p(.2+i*.115,0); k.box('timber',OAK,q[0],q[1],q[2],.05,.035,.76); }
    for (const o of [-.41,.41]) {
      const posts = [.16,.55,.95].map(t => p(t,o)), tops = posts.map(q => [q[0],q[1]+.46,q[2]]);
      posts.forEach((q,i) => k.tube('thatch',PINE,q,tops[i],.028,.024));
      for (let i=1; i<3; i++) { const m = tops[i].map((v,n) => (v+tops[i-1][n])/2-(n===1 ? .06 : 0)); k.tube('paint',ROPE,tops[i-1],m,.018,.018); k.tube('paint',ROPE,m,tops[i],.018,.018); }
    }
  }

  // The same ship from above.
  function plan(g,s) {
    const { w, h, aft, masts, hold } = s, X = s.x+w/2, n = 24, path = (f,from=-.45) => { g.beginPath(); for (const d of [-1,1]) for (let i=0; i<=n; i++) { const u = from+(h-from)*(d<0 ? i : n-i)/n; g.lineTo(X+d*beam(s,u,f)*(f>1 ? .9 : 1),s.y+u); } g.closePath(); };
    const box = (c,x,y,w,h) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
    path(.5); g.fillStyle='#4a3424'; g.fill(); g.strokeStyle='#211a15'; g.lineWidth=.14; g.stroke();
    path(1.01); g.fillStyle='#cdb48a'; g.fill(); g.save(); g.clip();
    for (let i=-half(w); i<half(w); i+=.25) box('#a98f68',X+i,s.y-.5,.035,h+1);
    if (aft) { box('#dcc59c',s.x,s.y-.5,w,aft+.5); box('#dcc59c',s.x+1,s.y+aft,w-2,1); box('#5d4430',s.x+1,s.y+aft+.92,w-2,.1); for (const c of [0,w-1]) for (let i=0; i<4; i++) box('#8b6b47',s.x+c+.1,s.y+aft+i*.25,.8,.06); }
    if (hold) { box('#5d4430',X-(aft ? .85 : .42),s.y+hold[0]+.08,aft ? 1.7 : .84,hold[1]-hold[0]+.84); box('#9a7147',X-(aft ? .5 : .3),s.y+hold[0]+.2,aft ? 1 : .6,hold[1]-hold[0]+.6); }
    box('#5d4430',X-.6,s.y+h-1.65,1.2,.3);
    g.restore();
    for (const m of masts) { box('#7a5534',s.x-.2,s.y+m+.62,w+.4,.14); box('#efe6cf',s.x,s.y+m+.72,w,.22); g.fillStyle='#3a2a1c'; g.beginPath(); g.arc(X,s.y+m+.5,.2,0,7); g.fill(); }
    box('#7a5534',X-.07,s.y+h-.8,.14,2.3);
    if (s.gangway) { const [x,y] = s.gangway; box('#8b6b47',x-.25,y+.12,1.5,.76); for (let i=0; i<5; i++) box('#5d4430',x-.1+i*.28,y+.12,.06,.76); }
  }
  const half = w => w/2;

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
    const modern = (town.harbor || town.industrial).modern, trim = colors[i%5], side = modern ? 'corrugated' : 'planks';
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
    const quay = town.core || { x:0, w:town.width };
    k.box('stone','#bfbaaa',quay.x+quay.w/2,-.55,p.shore,quay.w,.55,.26);
    for (const [i,pier] of p.piers.entries()) {
      number(k,i,pier.x+2,pier.y);
      if (beaconPier(p,pier)) {
        deck({ ...pier, h:pier.h-5 });
        deck(platform(pier));
      } else deck(pier);
    }
    // Quay edge mooring posts and loading lines, clear of the gangways.
    for (let i=1; i<quay.w; i+=2) {
      const x = quay.x+i;
      if (town.tiles[p.shore][x] !== T.WATER) continue;
      if (p.modern) k.box('paint',gold,x+.5,.019,p.shore-.28,1.5,.012,.1);
      if (i%4===1) {
        k.shape('paint',navy,geo.barrel,x+.5,.18,p.shore-.16,.23,.38,.23);
        k.shape('paint',gold,geo.barrel,x+.5,.38,p.shore-.16,.35,.1,.35);
      }
    }
    if (p.modern) for (let x=1; x<town.width; x+=3)
      k.box('paint',white,x,.025,p.road+1.5,1.65,.01,.085);
    lighthouse(k,geo,p.lighthouse.x+1,p.lighthouse.y+1,p.modern);
    for (const v of p.ships) ship(k,geo,v,p);
    for (const c of p.cranes) crane(k,geo,c.x+1,c.y+1,p.modern);
  }
  return { draw, map, warehouse, ship, gangway, afloat };
})();
