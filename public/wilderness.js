// Woodland and rainforest share the trail network and shelter footprints.
const wilderness = (() => {
  function map(g,town,S) {
    const jungle=town.setting==='jungle';
    const box=(c,x,y,w,h)=>{ g.fillStyle=c; g.fillRect(x,y,w,h); };
    const disc=(c,x,y,r)=>{
      g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
    };
    const grass=jungle ? ['#537e43','#5d8a46','#669749','#729f4d'] : ['#799556','#889f58','#95ac5f','#a2b969'];
    g.save();
    g.scale(S,S);
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      const shade=militaryTerrain.shade(town.terrain,town.seed,x,y);
      box(grass[Math.floor(shade*4)],x,y,1,1);
      const [a,,c]=fieldCorners(town,x,y);
      const light=(a-c)*.35+a*.09;
      if (light) box(light>0 ? `rgba(255,231,135,${light})` : `rgba(15,48,30,${-light})`,x,y,1,1);
    }));
    // Stroke the whole trail before filling it, so bends have a continuous border.
    for (const [r,col] of [[.5,'#86613a'],[.4,'#deb675']]) {
      town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
        if (t!==T.PATH) return;
        if (row[x-1]===T.PATH) box(col,x-.5,y+.5-r,1,r*2);
        if (town.tiles[y-1][x]===T.PATH) box(col,x+.5-r,y-.5,2*r,1);
        disc(col,x+.5,y+.5,r);
      }));
    }
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      if (t===T.TREE) {
        const X=x+.5,Y=y+.5;
        disc('#183a2a99',X+.09,Y+.08,.57);
        if (jungle && militaryTerrain.obstacle('jungle',town.seed,x,y)==='palm') {
          for (let i=0;i<7;i++) {
            const a=i*.898+x+y;
            g.fillStyle=i%2?'#145538':'#2b6c3c';
            g.beginPath(); g.ellipse(X+.27*Math.cos(a),Y+.27*Math.sin(a),.38,.13,a,0,Math.PI*2); g.fill();
          }
          disc('#a4c343',X,Y,.12);
        } else {
          disc(jungle?'#144a31':'#214731',X,Y,.51);
          disc(jungle?'#237940':'#366638',X-.07,Y-.07,.4);
          disc(jungle?'#54a943':'#619046',X-.15,Y-.16,.24);
        }
      } else if (t===T.RAMPART) {
        disc('#38403a',x+.5,y+.5,.62);
        disc('#737b69',x+.5,y+.42,.51);
        disc('#abae91',x+.42,y+.29,.31);
      } else openland.litter(g,town,x,y);
    }));
    for (const b of town.buildings) if (!b.gone && !b.ruined) {
      const cave=b.kind==='cave';
      for (let y=b.y;y<b.y+b.h;y++) for (let x=b.x;x<b.x+b.w;x++) {
        const t=town.tiles[y][x];
        if (t===T.WALL) {
          box(cave?'#313934':'#543526',x,y,1,1);
          box(cave?'#767d70':'#995a31',x+.08,y+.08,.84,.84);
          box(cave?'#a8ab95':'#d19b56',x+.12,y+.1,.74,.15);
        } else box(t===T.DOOR?'#ffe398':cave?'#42483f':'#c29869',x,y,1,1);
      }
    }
    g.restore();
  }

  // A tall trunk leaves the trail legible from below the canopy.
  function tree(k,town,x,y,rand) {
    const jungle=(town.openland ? town.terrain : town.setting)==='jungle', X=x+.5, Z=y+.5, base=groundHeight(town,X,Z);
    const palm=jungle && militaryTerrain.obstacle('jungle',town.seed,x,y)==='palm';
    const pine=!jungle && rand()<.58;
    const h=(pine?4.6:3.2)+rand()*2.1, bark=palm?'#ba966b':'#876246';
    const tx=X+rand()*.4-.2, tz=Z+rand()*.4-.2;
    k.tube('timber',bark,[X,base-.22,Z],[tx,base+h,tz],palm ? .18 : .25,.09);
    if (pine) {
      for (let i=0;i<4;i++) {
        const r=1.1-i*.19, low=base+h*(.32+.17*i);
        const tip=[tx,low+h*.27,tz];
        const point=a=>[tx+Math.sin(a)*r,low+Math.sin(3*a)*.14,tz+Math.cos(a)*r];
        for (let j=0;j<8;j++) {
          const a=j*Math.PI/4+i;
          k.tri('paint',j%2?'#2b633e':'#346e44',point(a),point(a+Math.PI/4),tip);
        }
      }
    } else if (palm) {
      militaryTerrain.fronds(k,rand,tx,base+h,tz,1.7+rand()*.6,k.low?8:12);
    } else {
      const colors=jungle ? ['#216447','#3b8146','#86bb43'] : ['#507e36','#80a345','#659639'];
      crown(k,rand,colors,tx,base+h,tz,1.36,1.06,k.low?11:19,k.low?1.85:1.42);
      for (const s of [-1,1]) {
        k.tube('timber',bark,[tx,base+h-.96,tz],[tx+.86*s,base+h,tz+.42*s],.11,.05);
        if (jungle) k.tube('paint','#406125',[tx+.82*s,base+h,tz+.42*s],
          [tx+.77*s,base+1.6+rand(),tz+.4*s],.027,.019);
      }
    }
    if (jungle || rand()<.36) militaryTerrain.fronds(k,rand,X,base+.18,Z,.49+rand()*.29,k.low?5:8);
  }

  function rock(k,town,x,y,rand) {
    const X=x+.5,Z=y+.5,base=groundHeight(town,X,Z);
    const h=1.05+rand()*1.47;
    const edge=Array.from({length:7},(_,i)=>{
      const a=i*.898+rand()*.1, dx=Math.cos(a), dz=Math.sin(a);
      return [[X+.73*dx,base-.38,Z+.73*dz],[X+.57*dx,base+h*.61,Z+.57*dz],
        [X+(.25+rand()*.24)*dx,base+h+dz*.17,Z+.39*dz]];
    });
    edge.forEach(([a,b,c],i)=>{
      const [d,e,f]=edge[(i+1)%edge.length];
      k.quad('rubble','#888a81',a,b,e,d);
      k.quad('rubble','#b3b0a0',b,c,f,e);
      k.tri('grass','#849b59',c,[X,base+h+.05,Z],f);
    });
  }

  function hut(k,b,jungle,roofs) {
    const {x,y,w,h,door:[dx,dy]}=b, X=x+w/2, Z=y+h/2, face=dy===y?-1:1;
    const front=Z+face*h/2, back=Z-face*h/2, wood='#865233', eave=1.39;
    const wall=jungle?'#f8cd83':'#bd895a';
    const beam=(a,z,width,depth)=>k.box('timber',wood,a,0,z,width,eave,depth);
    k.box('boards','#d1a87c',X,-.1,Z,w,.12,h);
    k.box('planks',wall,X,0,back-face*.5,w,eave,1);
    for (const s of [-1,1]) {
      k.box('planks',wall,X+2*s,0,Z,1,eave,3);
      k.box('planks',wall,X+1.5*s,0,dy+.5,2,eave,1);
      for (const z of [back,front]) beam(X+2.43*s,z,.22,.22);
      beam(X+.57*s,front,.16,.18);
      k.box('timber',wood,X+1.53*s,.32,front,1.8,.1,.09);
      k.box('timber',wood,X+1.53*s,1.02,front,1.8,.1,.09);
      // Shutters, a sill, and a pair of pegged supports for the overhang.
      k.box('timber','#573724',X+1.49*s,.48,front,1.05,.62,.13);
      for (let i=-2;i<=2;i++) k.box('boards',jungle?'#69885e':'#96512d',
        X+1.49*s+i*.18,.52,front+face*.08,.17,.53,.055);
      k.box('timber',wood,X+1.49*s,.46,front,1.16,.07,.31);
      k.tube('timber',wood,[X+s*2.4,.89,front],[X+s*2.4,1.35,front+face*.43],.065,.065);
      k.box('timber',wood,X+1.44*s,0,Z,.13,eave,.16);
      k.box('boards','#b07b49',X+1.39*s,.31,Z-.65*face,.2,.07,1.34);
    }
    k.box('timber',wood,dx+.5,1.06,dy+.5,1,.33,1);
    k.quad('timber',wood,[X-.5,1.06,dy],[X+.5,1.06,dy],[X+.5,1.06,dy+1],[X-.5,1.06,dy+1]);
    k.box('lamp','#ffd895',X,1.12,front+face*.09,.24,.17,.14);
    k.box('timber',wood,X,1.29,front,w+.42,.14,.29);
    // A hanging lantern and a runner mark the open path through the room.
    k.box('paint',jungle?'#365e51':'#913f29',X,.022,Z,1.06,.008,2.85);
    k.box('boards',wood,X,.47,back-face*1.09,2.24,.07,.18);
    for (const d of [-1,1]) {
      k.box('paint','#d3ab6f',X+d*.44,.031,Z,.045,.006,2.8);
      k.box('timber',wood,X+d*.78,.03,back-face*1.07,.11,.44,.11);
    }
    if (!roofs) return;
    k.box('timber',wood,X,1.32,Z,3,.11,.13);
    k.box('metal','#695239',X,1.2,Z,.21,.12,.21);
    k.box('lamp','#ffd48b',X,1.05,Z,.16,.15,.16);
    k.box('metal','#695239',X,1.02,Z,.19,.03,.19);
    const top=jungle?3.15:2.65, ridge=jungle ? .74 : 3;
    const end=(s,d)=>[X+3*s,eave,Z+3*d], peak=d=>[X,top,Z+d*ridge];
    for (const s of [-1,1]) {
      k.quad(jungle?'thatch':'slate',jungle?'#eac17a':'#b67450',end(s,-1),end(s,1),peak(1),peak(-1));
      k.tri(jungle?'thatch':'planks',jungle?'#e1b474':wall,end(-1,s),peak(s),end(1,s));
      for (const d of [-1,1]) k.tube('timber',wood,end(s,d),peak(d),.08,.08);
      k.box('timber',wood,X+3*s,eave-.06,Z,.11,.12,6);
    }
    k.box('timber',wood,X,top-.05,Z,.17,.13,2*ridge+.26);
  }

  function cave(k,town,b,roofs,rand) {
    const {x,y,w,h}=b, X=x+w/2, Z=y+h/2;
    // The lower stone shell stays visible in cutaway. The two passages have
    // separate lintels beneath a continuous, faceted stone canopy.
    k.box('soil','#8c795e',X,-.1,Z,w,.11,h);
    for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) {
      const t=town.tiles[j][i];
      if (t===T.WALL) {
        k.box('rubble','#938e81',i+.5,0,j+.5,1,1.4,1);
        k.shape('rubble','#aba692',k.puff,i+.5,.66,j+.5,1.29,1.85,1.28);
        if (!roofs) k.shape('stone','#9e9c89',k.puff,i+.5,1.4,j+.5,1.2,.4+rand()*.6,1.21);
      } else if (t===T.DOOR) {
        k.box('stone','#a19d86',i+.5,1.12,j+.5,1,.28,1);
        k.shape('stone','#bcb498',k.puff,i+.5,1.32,j+.5,1.65,.53,1.43);
      }
    }
    for (const s of [-1,1]) {
      const z=Z+s*3.43;
      for (const d of [-1,1]) {
        k.shape('stone','#a39e8c',k.puff,X+d*2.34,.69,z,2.1,2.6,1.54);
        k.shape('grass','#8f9a55',k.puff,X+d*2.34,1.78,z,1.51,.56,1.12);
      }
      // Mineral seams glint along the side walls, outside the through route.
      for (let i=0;i<6;i++) {
        const a=[X+s*2.39,.02,Z+rand()-.5];
        k.tube('glow',s===1?'#85cec2':'#efbc74',a,[a[0]-s*.15,.18+rand()*.54,a[2]+.1],.065,.001);
      }
    }
    if (!roofs) return;
    const p=(u,v,top)=>{
      const r=Math.hypot(u-w/2,v-h/2), n=Math.sin(u*41+v*17+town.seed);
      return [x+u,top ? Math.max(1.61,4.1-r*.54+n*.43) : 1.4+Math.max(0,3.5-r)*(.23+n*.08),y+v];
    };
    for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
      const a=p(i,j,true), c=p(i+1,j+1,true);
      k.quad(rand()<.38?'grass':'rubble','#b2b294',a,p(i,j+1,true),c,p(i+1,j,true));
      k.quad('stone','#746e68',p(i,j,false),p(i+1,j,false),p(i+1,j+1,false),p(i,j+1,false));
    }
    function rim(i,j,u,v) {
      k.quad('rubble','#9d977f',p(i,j,false),p(i,j,true),p(u,v,true),p(u,v,false));
    }
    for (const i of [0,w]) for (let j=0;j<h;j++) rim(i,j,i,j+1);
    for (const j of [0,h]) for (let i=0;i<w;i++) rim(i,j,i+1,j);
  }

  function draw(k,town,roofs,rng) {
    const jungle=town.setting==='jungle';
    for (const b of town.buildings) if (!b.gone && !b.ruined && k.part(b.x, b.y)) {
      if (b.kind==='hut') hut(k,b,jungle,roofs);
      else cave(k,town,b,roofs,rng(b.x,b.y));
    }
  }

  function backdrop(k,town,rand) {
    const W=town.width, H=town.height;
    for (const [x,z,dx,dz,len] of [[0,0,1,0,W],[W,0,0,1,H],[W,H,-1,0,W],[0,H,0,-1,H]]) {
      const edge=(i,d,h)=>[x+dx*(i*len+d*(2*i-1))+dz*d,h,z+dz*(i*len+d*(2*i-1))-dx*d];
      let a=edge(0,0,0), b=edge(0,9,3), c=edge(0,70,12);
      for (let i=1;i<=len;i++) {
        const t=i/len;
        const p=edge(t,0,0), q=edge(t,9,3+Math.sin(6*t*Math.PI)*1.5);
        const r=edge(t,70,12+Math.sin(4*t*Math.PI)*4+Math.sin(18*t*Math.PI)*2);
        k.quad('grass','#65814b',a,p,q,b);
        k.quad('paint','#5c7864',b,q,r,c);
        const [X,Y,Z]=edge(t,6,q[1]*2/3);
        k.shape('paint','#345537',k.puff,X,Y+1.25,Z,4,5+rand()*5,4);
        a=p; b=q; c=r;
      }
    }
  }
  return {map,draw,tree,rock,backdrop};
})();
