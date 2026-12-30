// Both views use the same corner order as the walk surface, clockwise on the mesh.
const battlefield = (() => {
  const offsets = [[0,0],[0,1],[1,1],[1,0]];
  const sides = [[-1,0],[0,1],[1,0],[0,-1]];
  const corners = (town,x,y) => fieldCorners(town,x,y).map((h,i)=>[x+offsets[i][0],h,y+offsets[i][1]]);

  // Trace half-tile contours across the same triangles used for hills in 3D.
  function contour(g,points) {
    for (let h=.25; h<Math.max(...points.map(p=>p[1])); h+=.5) {
      let first = true;
      points.forEach(([x,a,y],i)=>{
        const [u,b,v]=points[(i+1)%3];
        if ((a<h)===(b<h)) return;
        const t=(h-a)/(b-a);
        g[first?'moveTo':'lineTo'](x+(u-x)*t,y+(v-y)*t);
        first=false;
      });
    }
  }

  function map(g,town,S) {
    const palette = militaryTerrain.styles[town.terrain]?.map || ['#8d995d','#929f62','#97a566','#9baa69','#a1af6f'];
    const box = (c,x,y,w,h) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
    g.save();
    g.scale(S,S);
    g.beginPath();
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      const [a,b,c,d] = corners(town,x,y);
      const shade = militaryTerrain.shade(town.terrain,town.seed,x,y);
      box(palette[Math.floor(shade*palette.length)],x,y,1,1);
      const relief = (a[1]-c[1])*.45+(a[1]+c[1])*.055;
      if (t===T.GRASS || t===T.CRATER) {
        box(relief>0 ? `rgba(255,236,160,${relief})` : `rgba(43,40,22,${-relief})`,x,y,1,1);
        contour(g,[a,b,c]); contour(g,[a,c,d]);
      } else if (t===T.PATH) {
        box('#483423',x,y,1,1);
        const along=row[x-1]===T.PATH || row[x+1]===T.PATH;
        const ramp = a[1]!==c[1];
        for (let i=0;i<4;i++) {
          const u=.06+i*.25;
          box(ramp?'#e3c384':'#927150',x+(along?u:.17),y+(along?.17:u),along ? .16 : .66,along ? .66 : .16);
        }
        sides.forEach(([dx,dy])=>{
          if (town.tiles[y+dy][x+dx]===T.PATH || (ramp && (along ? dx : dy))) return;
          box('#35271e',x+.5+dx*.48-(dx ? .08 : .5),y+.5+dy*.48-(dy ? .08 : .5),dx ? .16 : 1,dy ? .16 : 1);
        });
      } else if (t===T.WALL || t===T.COVER) {
        box('#343933',x,y,1,1);
        box('#606358',x+.06,y+.06,.88,.88);
        box('#878978',x+.06,y+.06,.88,.13);
        if (t===T.COVER) {
          const side = row[x-1]===T.FLOOR || row[x+1]===T.FLOOR;
          box('#f6da92',x+(side ? .4 : 0),y+(side?0:.4),side ? .2 : 1,side?1:.2);
        }
      } else if (t===T.RUBBLE) {
        box('#a4906a',x,y,1,1);
        box('#635d4d',x+.2,y+.12,.46,.32);
        box('#786a50',x+.54,y+.6,.35,.28);
      } else box(t===T.DOOR?'#ffda79':'#bdb398',x,y,1,1);
    }));
    g.lineWidth=.07; g.strokeStyle='#53412a99'; g.stroke();
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      if (t!==T.CRATER || row[x-1]===T.CRATER || town.tiles[y-1][x]===T.CRATER) return;
      for (const [r,c] of [[1,'#b89968'],[.85,'#856742'],[.62,'#57432f']]) {
        g.fillStyle=c; g.beginPath(); g.arc(x+1,y+1,r,0,Math.PI*2); g.fill();
      }
    }));
    g.restore();
  }

  function trench(k,town,x,y,p) {
    const ramp = p[0][1]!==p[2][1];
    k.quad('boards',ramp?'#ffe0a1':'#b19274',...p);
    sides.forEach(([dx,dy],i)=>{
      if (town.tiles[y+dy][x+dx]===T.PATH) return;
      const a=p[i], b=p[(i+1)%4];
      if (!a[1] && !b[1]) return; // level end of a ramp
      const top = q=>[q[0],0,q[2]];
      k.quad('planks','#ad9068',a,b,top(b),top(a));
      // A worn soil shoulder makes the lip legible even from ground level.
      const lip = q => {
        const X=q[0]+dx*.28+(x+.5-q[0])*.002, Z=q[2]+dy*.28+(y+.5-q[2])*.002;
        return [X,groundHeight(town,X,Z)+.012,Z];
      };
      k.quad('soil','#997455',top(a),lip(a),lip(b),top(b));
      const X=x+.5+dx*.47, Z=y+.5+dy*.47;
      const base=(a[1]+b[1])/2;
      k.box('timber','#71513a',X,base,Z,.075,.05-base,.075);
      if (a[1]===b[1]) {
        k.box('timber','#897050',X,-.09,Z,dx ? .075 : 1,.09,dy ? .075 : 1);
        // Sandbags on the forward parapet leave all three exits clear.
        if (dy && (y<town.height/2 ? dy>0 : dy<0) && town.tiles[y+2*dy][x]!==T.PATH)
          for (const d of [-.24,.24]) k.shape('soil','#e7ca92',k.puff,X+d,.045,Z+dy*.14,.55,.19,.32);
      }
    });
  }

  function pillbox(k,town,b,roofs) {
    const {x,y,w,h,door:[dx,dy]}=b, X=x+w/2, Z=y+h/2;
    const face=dy===y?-1:1, rear=dy+.5+face*.5;
    const cement='#aaa998', iron='#394339';
    // Boxes omit their underside. Close the ceiling, lintel and firing ports explicitly.
    function slab(cx,base,cz,width,height,depth) {
      k.box('concrete',cement,cx,base,cz,width,height,depth);
      const l=cx-width/2, r=cx+width/2, n=cz-depth/2, s=cz+depth/2;
      k.quad('concrete','#79796b',[l,base,n],[r,base,n],[r,base,s],[l,base,s]);
    }
    for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) {
      const t=town.tiles[j][i];
      if (t===T.WALL) k.box('concrete',cement,i+.5,0,j+.5,1,1.17,1);
      if (t===T.COVER) {
        k.box('concrete',cement,i+.5,0,j+.5,1,.51,1);
        k.box('metal',iron,i+.5,.51,j+.5,1,.03,1);
        slab(i+.5,.91,j+.5,1,.26,1);
      }
    }
    slab(X,1.02,dy+.5,1,.15,1);
    if (roofs) {
      slab(X,1.17,Z,w+.34,.26,h+.34);
      k.box('soil','#93905e',X,1.43,Z,w-.12,.11,h-.12);
      const mast=[X+2.6,1.54,Z+face*1.7];
      k.tube('metal',iron,mast,[mast[0],3.85,mast[2]],.035,.012);
      for (const s of [-1,1]) {
        k.box('metal',iron,X+2*s,1.54,Z,.64,.14,.64);
        k.box('metal','#666a55',X+2*s,1.68,Z,.75,.06,.75);
      }
    }
    for (const s of [-1,1]) {
      k.box('metal',iron,X+s*.54,0,rear,.09,1.04,.12);
      for (let n=0;n<4;n++) k.box('paint','#eabd55',X+s*.54,.13+n*.22,rear+face*.064,.09,.095,.015);
      // Interior steel ribs and benches are recessed against the solid rear wall.
      k.box('metal',iron,X+s*1.8,0,dy+.5-face*.54,1.13,.28,.08);
      k.box('boards','#996a48',X+s*1.8,.28,dy+.5-face*.58,1.2,.045,.17);
    }
    // Stencilled team marker on the entrance face.
    const sign = document.createElement('canvas');
    sign.width=sign.height=128;
    const g=sign.getContext('2d');
    g.fillStyle=face===1?'#2d5366':'#894133'; g.fillRect(0,0,128,128);
    g.strokeStyle=g.fillStyle='#f6e4b7'; g.lineWidth=5; g.strokeRect(7,7,114,114);
    g.font='900 98px sans-serif'; g.textAlign='center'; g.fillText(face===1?'A':'B',64,99);
    k.panel(b.name,sign,(u,v)=>[X+face*(u*.5-1.54),.44+v*.5,rear+face*.01]);
    for (let i=0;i<5;i++) k.box('metal',iron,X+face*1.42,.52+i*.075,rear,.64,.044,.065);
    k.box('metal',iron,dx+.5,1.035,rear,.57,.13,.17);
    k.box('lamp','#fff0b9',X,1.05,rear+face*.09,.45,.08,.045);
    if (roofs) for (const d of [-1,1]) {
      k.box('metal',iron,X,1.11,Z+d,1.4,.06,.18);
      k.box('lamp','#ffedb3',X,1.08,Z+d,1.25,.05,.1);
      k.quad('lamp','#ffedb3',[X-.62,1.08,Z+d-.05],[X+.62,1.08,Z+d-.05],
        [X+.62,1.08,Z+d+.05],[X-.62,1.08,Z+d+.05]);
    }
  }

  // Follow the depression on each side of the centre, with a broken ring of spoil.
  function crater(k,town,x,y,rand) {
    const point = (a,r,h) => {
      const X=x+Math.cos(a)*r, Z=y+Math.sin(a)*r;
      return [X,groundHeight(town,X,Z)+h,Z];
    };
    const centre = point(0,0,.022);
    const ring = Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12;
      const rim=point(a,.71+rand()*.13,.07+rand()*.06);
      if (i%2===0) k.shape('soil','#98704b',k.puff,...rim,.19+rand()*.18,.14,.26);
      return [point(a,.46,.024),rim,point(a,.91+rand()*.09,.015)];
    });
    ring.forEach(([a,b,c],i)=>{
      const [d,e,f]=ring[(i+1)%ring.length];
      k.tri('soil','#59422e',centre,d,a);
      k.quad('soil','#916949',a,d,e,b);
      k.quad('soil','#ad8758',b,e,f,c);
    });
  }

  function tile(k,town,x,y,t,rand) {
    const p=corners(town,x,y);
    if (t===T.PATH) return trench(k,town,x,y,p);
    if (t===T.RUBBLE) {
      k.quad('rubble','#b7a794',...p);
      for (let n=0;n<6;n++) k.box('stone','#a49582',x+.14+rand()*.72,0,y+.14+rand()*.72,
        .13+rand()*.19,.08+rand()*.14,.12+rand()*.2);
      return;
    }
    k.quad('concrete','#a5a08e',...p);
    if (t!==T.WALL) return;
    const ruin = town.buildings.find(b=>b.ruined && x>=b.x && y>=b.y && x<b.x+b.w && y<b.y+b.h);
    if (!ruin) return;
    const tower = x===ruin.x+ruin.w-1 && y===ruin.y;
    const high = tower ? 3.7 : .91+rand()*1.85;
    k.box('stone','#b8ab98',x+.5,0,y+.5,1,high,1);
    for (const i of [.25,.75]) for (const j of [.25,.75]) {
      const courses=1+Math.floor(rand()*4);
      for (let n=0;n<courses;n++)
        k.box('brick',n%2?'#b78771':'#c4997b',x+i,high+n*.145,y+j,.485,.145,.485);
    }
    for (const [dx,dy] of sides) {
      if (town.tiles[y+dy][x+dx]===T.WALL) continue;
      for (let i=0;i<4;i++) {
        const d=.56+rand()*.26, along=rand()-.5;
        const X=x+.5+dx*d+dy*along, Z=y+.5+dy*d+dx*along;
        const size=.14+rand()*.23;
        k.shape('rubble','#b1967b',k.puff,X,groundHeight(town,X,Z)+.03,Z,size,size*.74,size);
      }
    }
    if (tower) for (const d of [-1,1])
      k.tube('metal','#573e31',[x+.5+d*.21,high,y+.57],[x+.5+d*.29,high+.85,y+.62],.026,.018);
  }

  // Walk-only perimeter wire and distant ridgelines beyond the playable field.
  function backdrop(k,town,rand) {
    const W=town.width, H=town.height;
    const mat=town.terrain==='desert'?'dirt':'grass';
    for (const [x,z,dx,dz,len] of [[0,0,1,0,W],[W,0,0,1,H],[W,H,-1,0,W],[0,H,0,-1,H]]) {
      for (let i=0;i<len;i+=3) k.box('timber','#594737',x+dx*i,0,z+dz*i,.09,.86,.09);
      for (const h of [.29,.58,.78]) k.box('metal','#4e4942',x+dx*len/2,h,z+dz*len/2,dx*len+.02,.018,dz*len+.02);
      const edge = (i,d,h)=>[x+dx*(i*len+d*(2*i-1))+dz*d,h,z+dz*(i*len+d*(2*i-1))-dx*d];
      let a=edge(0,0,0), b=edge(0,45,5), c=edge(0,110,14);
      for (let i=1;i<=72;i++) {
        const u=i/72, wave=Math.sin(u*6*Math.PI), p=edge(u,0,0);
        const q=edge(u,45,5+wave*(2+rand())+Math.sin(u*14*Math.PI));
        const r=edge(u,110,14-wave*4+Math.sin(u*16*Math.PI)*(2+rand()*2));
        k.quad(mat,'#aba875',a,p,q,b);
        k.quad('paint',mat==='dirt'?'#c0a88b':'#869088',b,q,r,c);
        // Broken tree silhouettes beyond the wire. Interpolate their roots along the slope.
        if (mat!=='dirt' && rand()<.4) {
          const d=.1+rand()*.46;
          const [X,Y,Z]=p.map((v,n)=>v+(q[n]-v)*d);
          const h=1.4+rand()*3.1;
          k.tube('timber','#594a3e',[X,Y-.12,Z],[X+.25,Y+h,Z],.17,.055);
          for (const s of [-1,1]) k.tube('timber','#594a3e',[X+.14,Y+h*.54,Z],
            [X+s*.69,Y+h*(.74+rand()*.32),Z+s*.44],.09,.025);
        }
        a=p; b=q; c=r;
      }
    }
  }
  return {map,tile,pillbox,crater,backdrop,corners};
})();
