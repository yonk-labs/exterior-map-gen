// Military terrain. An obstacle always occupies one TREE tile in both views.
const militaryTerrain = (() => {
  const styles = {
    desert: {
      ground: 'dirt', tint: ['#e9b77b','#fff6cd'], map: ['#cf9b5e','#dba96a','#e5b775','#edc485','#f1ce94'],
      tents: ['#d2ae78','#ebcf99'], roof: '#c5ad85', road: '#ac764a', horizon: '#ffe2b8',
    },
    jungle: {
      ground: 'grass', tint: ['#548566','#bbe09b'], map: ['#386b44','#40794b','#478451','#528f53','#5b9659'],
      tents: ['#476341','#768750'], roof: '#517457', road: '#96623d', horizon: '#b1ddce',
    },
  };

  // Dry ground has long wind-swept bands, the jungle floor has mottled patches.
  function shade(terrain, seed, x, y) {
    if (terrain === 'desert') return .5 + .32*Math.sin(.74*y + .18*x + Math.sin(x*.29+seed)) + .16*Math.cos(x*.37-y*.21+seed);
    return .5 + .25*Math.sin(.51*x+seed+.2*y) + .24*Math.cos(.37*y-.23*x);
  }
  function obstacle(terrain, seed, x, y) {
    const n = Math.sin(x*43.37+y*29.17+seed)*43758.5, r = n-Math.floor(n);
    if (terrain === 'desert') return r < .6 ? 'rock' : r < .93 ? 'cactus' : 'palm';
    return r < .4 ? 'palm' : 'canopy';
  }

  function mapTile(g, town, x, y, S, tree) {
    const { terrain, seed } = town;
    const colours = styles[terrain].map;
    g.fillStyle = colours[Math.floor(shade(terrain,seed,x,y)*colours.length)];
    g.fillRect(x*S,y*S,S,S);
    if (!tree) return;
    const kind = obstacle(terrain,seed,x,y);
    g.save();
    g.translate((x+.5)*S,(y+.5)*S);
    g.scale(S,S);
    if (kind === 'rock') {
      g.fillStyle = '#945532';
      g.beginPath(); g.moveTo(-.48,.16); g.lineTo(-.26,-.39); g.lineTo(.26,-.44);
      g.lineTo(.48,.15); g.lineTo(.15,.4); g.lineTo(-.27,.38); g.fill();
      g.fillStyle = '#bb7642'; g.fillRect(-.25,-.28,.45,.39);
    } else if (kind === 'cactus') {
      g.fillStyle = '#406336';
      g.fillRect(-.11,-.46,.22,.92);
      for (const s of [-1,1]) {
        g.fillRect(s*.16-.15,.08,.3,.15);
        g.fillRect(s*.29-.08,s*.1-.22,.16,.4-s*.1);
      }
    } else if (kind === 'palm') {
      g.rotate(x+y);
      for (let i=0; i<7; i++) {
        g.fillStyle = i%2 ? '#163e32' : '#21613a';
        g.beginPath(); g.moveTo(0,0); g.lineTo(-.16,.31); g.lineTo(0,.56); g.lineTo(.14,.27); g.fill();
        g.rotate(Math.PI*2/7);
      }
      g.fillStyle = '#a1c551'; g.fillRect(-.085,-.085,.17,.17);
    } else {
      for (const [dx,dy,r,c] of [[0,0,.5,'#173f2e'],[-.09,-.1,.34,'#25613c'],[-.16,-.19,.18,'#397846']]) {
        g.fillStyle = c; g.beginPath(); g.arc(dx,dy,r,0,Math.PI*2); g.fill();
      }
    }
    g.restore();
  }

  // Folded, arching leaves around a common stem. A small rosette fills the understory.
  function fronds(k, rand, x, y, z, size, count) {
    const spin = rand()*Math.PI*2;
    for (let i=0; i<count; i++) {
      const a = spin + i*2.4, dx = Math.cos(a), dz = Math.sin(a);
      const reach = size*(.82+.36*rand()), rise = i%2 ? .52 : .24;
      const point = (u,h,w) => [x+reach*(u*dx-w*dz),y+reach*h,z+reach*(u*dz+w*dx)];
      const root = [x,y,z], mid = point(.46,rise,0), tip = point(1,rise-.54,0);
      for (const side of [-1,1]) {
        const edge = point(.47,rise-.085,side*.18);
        const tint = side < 0 ? (i%2 ? '#65a449' : '#38854b') : (i%2 ? '#378043' : '#1b5c3b');
        k.tri('paint',tint,root,edge,mid);
        k.tri('paint',tint,mid,edge,tip);
      }
    }
  }

  // Weathered sandstone with a sloping cap and a wider, broken base.
  function outcrop(k, geo, rand, X, Z) {
    const h = .85+rand()*.83, tilt = rand()*.36-.18;
    const ring = Array.from({length:7}, (_, i) => {
      const a = (i + rand()*.32)*Math.PI*2/7, r = .44+rand()*.16;
      const x = r*Math.cos(a), z = r*Math.sin(a);
      const point = (width,y) => [X+x*width+tilt*y, y, Z+z*width];
      return [point(1.1,0),point(.89,h*.51),point(.54+rand()*.22,h*(.88+.17*x))];
    });
    ring.forEach(([a,b,c],i) => {
      const [d,e,f] = ring[(i+1)%ring.length];
      k.quad('stone','#e0a373',a,b,e,d);
      k.quad('stone','#f4bf85',b,c,f,e);
      k.tri('stone','#ffd395',c,[X+tilt*h,h,Z],f);
    });
    for (let i=0; i<4; i++) {
      const a = rand()*Math.PI*2, r = .22+rand()*.37;
      k.shape('stone','#e9b07d',geo.leaves,X+.41*Math.cos(a),.1,Z+.41*Math.sin(a),r,r*.82,r*.72);
    }
  }

  function draw(k, geo, town, rand, x, y) {
    const kind = obstacle(town.terrain,town.seed,x,y);
    const X = x+.5, Z = y+.5;
    if (kind === 'cactus') return cactus(k,geo,rand,X,Z,.8+rand()*.6);
    if (kind === 'rock') return outcrop(k,geo,rand,X,Z);
    const palm = kind === 'palm';
    const h = (palm ? 2.7 : 1.55)+rand()*1.85, tx = X+rand()*.46-.23, tz = Z+rand()*.46-.23;
    k.tube('timber','#956843',[X,0,Z],[tx,h,tz],palm ? .135 : .2,.085);
    if (palm) {
      fronds(k,rand,tx,h,tz,1.3+rand()*.48,k.low ? 7 : 11);
    } else {
      crown(k,rand,['#206346','#387c41','#6c9a3b'],tx,h,tz,1.03,.78,k.low ? 10 : 18,k.low ? 1.36 : 1.08);
    }
    if (town.terrain === 'jungle' && !k.low) fronds(k,rand,X,.12,Z,.57,6);
  }
  return { styles, shade, mapTile, draw, fronds, obstacle };
})();

// Ground mesh and grid share the NW, SW, SE, NE winding and diagonal.
function terrainCorners(town,x,y) {
  const [a,b,c,d]=fieldCorners(town,x,y);
  return [[x,a,y],[x,b,y+1],[x+1,c,y+1],[x+1,d,y]];
}
