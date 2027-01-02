// Shared freight scenery. The map and walk view use the same cargo rectangles.
const industry = (() => {
  const navy='#213543', gold='#f3ae33', white='#fff4d9', red='#c74332';
  const colors=['#c54c32','#1d7892','#d79825','#32836c','#445584'];
  const top = c => colors[(c.color+(c.stacked?2:0))%colors.length];

  function map(g,town,S) {
    const site=town.industrial || town.harbor;
    g.save();
    g.scale(S,S);
    const box = (color,x,y,w,h) => { g.fillStyle=color; g.fillRect(x,y,w,h); };
    const circle = (color,x,y,r) => { g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); };
    for (const c of site.cargo) {
      g.save();
      g.translate(c.x,c.y);
      if (c.h>1) { g.translate(1,0); g.rotate(Math.PI/2); }
      const w=Math.max(c.w,c.h);
      box(navy,0,0,w,1);
      box(c.kind==='container'?top(c):'#bc8548',.09,.09,w-.18,.82);
      if (c.kind==='barrels') circle('#75482e',.5,.5,.34);
      else for (let j=.25;j<w;j+=.34) box('#ffffff55',j,.12,.07,.76);
      if (c.stacked) {
        box('#00000055',.08,.74,w-.16,.18);
        box(white,.12,.12,.16,.16);
        box(white,w-.28,.12,.16,.16);
      }
      g.restore();
    }
    for (const {x,y,w} of site.gantries) {
      box(navy,x,y+.34,w,.32); box(gold,x,y+.4,w,.2);
      for (const u of [x,x+w-1]) {
        box(navy,u,y,1,1); box(gold,u+.1,y+.1,.8,.8);
      }
    }
    for (const {x,y,w} of site.tanks || []) {
      const u=x+w/2,v=y+w/2;
      box(navy,x,y,w,w);
      circle(site.modern?'#c7d6d9':'#b48960',u,v,w*.48);
      circle(site.modern?red:navy,u,v,w*.37);
      circle(white,u,v,w*.31);
      circle(navy,u,v,w*.12);
    }
    for (const {x,y,name} of site.vehicles || []) {
      box(navy,x,y,1,3); box(name==='truck'?white:'#b48554',x+.1,y+.1,.8,1.8);
      box(gold,x+.1,y+2.28,.8,.58);
    }
    g.restore();
  }

  // Paint the ribs and stencilling once per colour instead of building hundreds
  // of separate corrugated walls from thin boxes on large docks.
  const signs = new Map();
  function panel(key,paint) {
    if (!signs.has(key)) {
      const canvas=Object.assign(document.createElement('canvas'),{width:384,height:128});
      paint(canvas.getContext('2d'));
      signs.set(key,canvas);
    }
    return signs.get(key);
  }
  function container(k,x,y,z,w,d,color) {
    const along=w>d, len=Math.max(w,d), depth=Math.min(w,d);
    const point=(a,b,c)=>along?[x+a,y+b,z+c]:[x-c,y+b,z+a];
    const box=(paint,a,b,c,l,h,t)=>k.box('paint',paint,...point(a,b,c),along?l:t,h,along?t:l);
    box(color,0,0,0,len,.94,depth);
    const key='cargo:'+color;
    const image=panel(key,g=>{
      g.fillStyle=color; g.fillRect(0,0,384,128);
      for (let j=6;j<380;j+=16) {
        g.fillStyle='#00000044'; g.fillRect(j,6,6,116);
        g.fillStyle='#ffffff40'; g.fillRect(j+6,6,2,116);
      }
      g.fillStyle=white; g.font='bold 42px monospace';
      g.fillText(['ATLAS','TIDE','NORTH','DELTA','ARGO'][colors.indexOf(color)],22,76);
      g.font='bold 12px monospace'; g.fillText('22G1',323,27);
      g.fillStyle=gold; g.fillRect(329,81,22,16);
    });
    for (const s of [-1,1]) {
      k.panel(key,image,(u,v)=>point(s*(u-.5)*len,.94*v,s*(depth/2+.004)),true);
      box(navy,0,.89,s*depth/2,len,.055,.036);
      box(navy,s*len/2,0,0,.032,.94,depth);
      for (const side of [-1,1]) {
        box(color,s*(len/2+.015),.06,side*depth*.23,.024,.8,depth*.43);
        if (!k.low) box('#c8cbc3',s*(len/2+.032),.08,side*depth*.15,.024,.76,.035);
      }
    }
    if (!k.low) for (let j=.14;j<len;j+=.27)
      box(color,j-len/2,.936,0,.06,.032,depth*.95);
  }

  function gantry(k,{x,y,w}) {
    const z=y+.5, mid=x+w/2;
    for (const u of [x+.5,x+w-.5]) {
      k.box('paint',navy,u,.02,z,.98,.4,.98);
      k.box('paint',gold,u,.4,z,.55,4.7,.66);
      for (let i=0;i<3;i++) k.box('paint',navy,u,.48+i*.31,z,.56,.14,.68);
      k.box('glow',red,u,5.76,z,.16,.22,.16);
    }
    for (const v of [z-.34,z+.34]) {
      for (const h of [4.84,5.61]) k.box('paint',gold,mid,h,v,w+.4,.16,.16);
      for (let i=0;i<w;i++) k.tube('paint',gold,[x+i,4.97+i%2*.7,v],[x+i+1,5.67-i%2*.7,v],.072,.072);
    }
    k.box('paint',navy,mid,4.62,z,1.6,.38,1);
    for (const s of [-1,1]) k.box('paint',navy,mid+s*.61,3.06,z,.045,1.6,.045);
    k.box('paint',gold,mid,2.95,z,2.9,.2,.72);
    k.box('glass','#467180',x+1.5,4,z,1.12,.88,1.2);
    k.box('paint',gold,x+1.5,3.86,z,1.25,.16,1.3);
  }

  // Overhead headers join tanks by row and cross the service lane to the foundry.
  const beside = (site,t) => site.tanks.find(v=>v.y===t.y && v.x===t.x+t.w+1);
  function header(k,t,end) {
    const x=t.x+t.w/2,z=t.y+t.h/2;
    if (end>x) for (const offset of [-.24,.24])
      k.tube('paint',offset<0?gold:'#548996',[x,3.1,z+offset],[end,3.1,z+offset],.16,.16);
  }

  function storage(k,geo,town) {
    const site=town.industrial, modern=site.modern;
    for (const t of site.tanks) {
      const x=t.x+t.w/2,z=t.y+t.h/2,d=t.w-.25,h=modern?4.3:2.4;
      const drum=(mat,c,y,r,height)=>k.shape(mat,c,geo.barrel,x,y,z,r,height,r);
      k.box('concrete','#898b85',x,.01,z,t.w,.32,t.w);
      drum(modern?'paint':'planks',modern?'#dce0dd':'#b78754',.3+h/2,d,h);
      for (const a of [.45,h*.7,h+.24]) drum('paint',modern?red:navy,a,d+.055,.16);
      k.shape('paint',modern?'#afbdc2':'#936b46',geo.dome,x,h+.3,z,d,1.1,d);
      drum('paint',navy,h+.88,.56,.18);
      if (!modern) continue;
      const next=beside(site,t);
      if (next) header(k,t,next.x+d/2);
      if (!k.low) {
        for (const s of [-1,1]) k.box('paint',navy,x+s*.23,.31,z+d/2,.044,h+.54,.06);
        for (let a=.54;a<h+.82;a+=.36) k.box('paint',gold,x,a,z+d/2,.52,.05,.08);
      }
    }
    for (const {name,x,y} of site.vehicles) {
      const u=x+.5,z=y+1.5;
      if (name==='truck') {
        military.truck(k,geo,u,z,'#cf482e','#dbe1dc');
      } else {
        k.box('planks','#be905b',u,.33,z-.35,.94,.46,1.75);
        for (const s of [-1,1]) {
          k.tube('timber',navy,[u+s*.4,.38,z-.3],[u+s*.53,.38,z-.3],.38,.38);
          k.box('timber','#734e34',u+s*.37,.31,z+.9,.075,.085,1.2);
        }
      }
    }
  }

  // The middle of the road through a plant.
  const middle = ({core,height}) => core ? core.y+(core.h>>1)+.5 : (height>>1)+.5;

  // Off-map scenery for street level only. The orbit view keeps the exact map edges.
  function backdrop(k,geo,town) {
    const {width:w,height:h,harbor,terrain,core}=town, land=harbor ? harbor.shore : h, out=core ? core.x : 0;
    const dry=terrain==='desert', ground=dry?'#cd9a61':'#6c914f';
    const modern=!!town.factory || (town.industrial || harbor).modern;
    k.box(dry?'dirt':'grass',ground,w/2,-.53,(land-240)/2,w+480,.5,land+240);
    if (harbor) k.box('water','#195178',w/2,-1,land+145,w+480,.46,290);
    else k.box(dry?'dirt':'grass',ground,w/2,-.53,h+120,w+480,.5,240);
    const road=harbor ? harbor.road+1.5 : middle(town);
    const span=town.industrial && town.type==='crossroads'?5:3;
    for (const side of [-1,1]) {
      const edge=side<0?0:w;
      k.box(modern?'asphalt':'dirt','#a5a29b',edge+side*12,-.11,road,24,.1,span);
      k.box('paint',modern?red:'#664935',edge,.52,road,.1,.14,span);
      for (let j=0;j<span;j++)
        k.box('paint',white,edge,.52,road-span/2+j+.25,.11,.15,.45);
      for (const dz of [-1,1]) k.box('paint',navy,edge,0,road+dz*span/2,.19,.86,.19);
    }
    for (let i=0;i<48;i++) {
      const a=i*Math.PI/24, x=w/2+Math.cos(a)*(113+out), z=h/2+Math.sin(a)*(113+out);
      if (harbor && z>land+20) continue;
      k.shape('paint',dry?'#b68862':'#426355',geo.leaves,x,-2,z,55,14+19*Math.sin(i*7)**2,42);
    }
    if (core) return; // more country, and no sheds
    if (!/colonial$/.test(town.era)) for (let i=-3;i<10;i++) { // sheds, but not yet in the 1700s
      const x=i*14,z=-25+6*Math.cos(i);
      k.box('paint','#75818a',x,0,z,12,5+i%4,10);
      if (modern) k.tube('paint','#8a6254',[x,0,z],[x,12+i%5,z],1,.54);
    }
    for (const x of [-31,w+31]) for (let z=-5;z<land;z+=12) {
      k.box('paint','#637984',x,0,z,11,5,10);
      k.box('paint','#364654',x,5,z,12,.38,11);
      k.box('paint','#aec7c5',x,3,z,11.1,1,9);
    }
  }

  function markings(k,town) {
    const {industrial,harbor}=town;
    if (industrial) {
      const z=middle(town);
      for (let x=1;x<town.width;x+=3) k.box('paint',white,x,.017,z,1.6,.01,.085);
      for (const {x,y} of industrial.vehicles) {
        for (const d of [-1,1]) k.box('paint',white,x+.5+d,.025,y+1.5,.08,.01,3.7);
      }
    } else for (const p of harbor.piers) {
      for (const side of [-1,1]) {
        const x=p.x+2+side*.87;
        k.box('paint',gold,x,.022,(harbor.shore+harbor.road+3)/2,.075,.01,harbor.shore-harbor.road-3);
      }
    }
  }

  // What belongs to one building of the complex and goes when it does: its loading bays, the pipes from the tanks, what stands in an open hall.
  function fittings(k,geo,town,roofs) {
    const site=town.industrial, foundry=town.buildings.find(b=>b.kind==='factory');
    for (const b of town.buildings) if (!b.gone && k.part(b.x,b.y)) {
      if (site.modern) for (const x of [b.x+.3,b.x+b.w-.3]) {
        k.box('paint',gold,x,.025,b.y+b.h+.6,.09,.01,1.2);
        k.box('paint',gold,x,.025,b.y+b.h+1.15,.56,.01,.09);
      }
      if (site.modern && roofs && b===foundry && !b.ruined) for (const t of site.tanks) if (!beside(site,t)) header(k,t,b.x+.1);
      if (b.hall) {
        factoryHall.works(k,geo,town,b,roofs);
        if (roofs && b.kind==='factory') stacks(k,geo,b,site.modern,b.hall.ceiling+.12);
      }
    }
  }

  function draw(k,geo,town) {
    if ((town.industrial || town.harbor).modern) markings(k,town);
    const site=town.industrial || town.harbor;
    for (const c of site.cargo) {
      const X=c.x+c.w/2, Z=c.y+c.h/2;
      for (let level=0;level<=(c.stacked?1:0);level++) {
        if (c.kind==='container') {
          container(k,X,.02+level*.96,Z,c.w-.09,c.h-.09,level?top(c):colors[c.color]);
        } else if (c.kind==='barrels') {
          for (const d of [-.22,.22]) {
            k.shape('planks','#b18954',geo.barrel,X+d,.37+level*.7,Z+d,.55,.7,.55);
            for (const h of [.15,.56]) k.shape('paint',navy,geo.barrel,X+d,h+level*.7,Z+d,.58,.07,.58);
          }
        } else {
          k.box('planks','#caa26f',X,.03+level*.84,Z,.89,.84,.89);
          for (const d of [-.29,.29]) k.box('timber','#805937',X+d,.03+level*.84,Z,.065,.84,.92);
        }
      }
    }
    for (const lift of site.gantries) gantry(k,lift);
    if (town.industrial) storage(k,geo,town);
  }

  function stacks(k,geo,b,modern,base) {
    for (const s of [-1,1]) {
      const u=b.x+b.w*(.5+s*.26), v=b.y+1.45, n=s>0?6:8;
      for (let j=0;j<n;j++)
        k.tube(modern?'paint':'brick',modern?(j%2?white:red):'#b46c49',
          [u,base+j,v],[u,base+1+j,v],.79-.04*j,.75-.04*j);
      k.shape('paint',navy,geo.barrel,u,base+n,v,1.19,.26,1.19);
      k.box('glow',red,u+.39,base+.14+n,v,.13,.19,.13);
    }
  }

  // Sawtooth glazing, loading shutters and a pair of banded exhaust stacks.
  function factory(k,geo,town,b,i,bendy) {
    const {x,y:z,w,h}=b, X=x+w/2,Z=z+h/2,front=z+h, height=3.8;
    const modern=(town.industrial || town.harbor).modern;
    const roof=modern?'corrugated':'slate', trim=modern?'#237780':'#74462c';
    if (bendy) k.warp=wonky.warpFor(town,b,i,height);
    k.box('brick','#b8765a',X,0,Z,w,height,h);
    k.box('concrete','#9f9c8f',X,0,Z,w+.08,.55,h+.08);
    const bays=Math.max(2,Math.round(w/4)), span=w/bays;
    for (let j=0;j<bays;j++) {
      const a=x+j*span, end=a+span;
      k.quad(roof,'#84979f',[a,height,z-.1],[a,height,front+.1],[end,height+1.3,front+.1],[end,height+1.3,z-.1]);
      k.box('glass','#82adbd',end,height,Z,.07,1.29,h+.1);
      k.box('paint',trim,end,height+1.25,Z,.14,.14,h+.3);
      for (const f of [z,front]) {
        k.tri('brick','#bd8363',[a,height,f],[end,height,f],[end,height+1.3,f]);
        k.box('glass','#7195a1',a+span/2,2.62,f,span-.46,.83,.1);
        k.box('paint',trim,a+span/2,2.96,f,span-.35,.065,.14);
        k.box('concrete','#d3c8ae',a,.01,f,.22,height,.22);
      }
    }
    for (const side of [x,x+w]) for (let j=1;j<h;j+=2) {
      k.box('glass','#527587',side,1.26,z+j,.1,1.57,1.48);
      k.box('paint',navy,side,1.96,z+j,.13,.08,1.53);
      k.box('paint',navy,side,1.22,z+j,.13,1.64,.08);
    }
    k.box('paint',trim,X,.01,front,3.5,2.39,.28);
    k.box(roof,'#c0bba9',X,.01,front+.15,3.12,2.18,.07);
    stacks(k,geo,b,modern,4);
    const key='works:'+b.name;
    const sign=panel(key,g=>{
      g.fillStyle=navy; g.fillRect(0,0,384,128);
      g.fillStyle=gold; g.fillRect(0,106,384,13);
      g.fillStyle=white; g.textAlign='center'; g.font='bold 65px monospace';
      g.fillText(b.name.toUpperCase(),192,77,355);
    });
    k.panel(key,sign,(u,v)=>[X+(u-.5)*3.6,2.42+1.2*v,front+.18],true);
    k.warp=null;
  }
  return {map,draw,fittings,container,colors,factory,backdrop};
})();
