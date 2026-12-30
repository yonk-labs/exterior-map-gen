// One hall in cutaway, with a full-height envelope in Walk mode.
const factoryHall = (() => {
  const steel='#324554', iron='#192937', gold='#ffb812', white='#fff8d8', teal='#158587', red='#de5426';
  const sides = [-1,1];
  function finishes(town) {
    const era = baseEra(town.era);
    if (era==='future') return ['#57dbea','#8962d4','#e4edf3'];
    if (['medieval','castle','west','victorian','japan'].includes(era)) return ['#327169','#b8612e','#977149'];
    return [teal,red,'#4776ac'];
  }

  // The open edges of the union are the same in plan and perspective.
  function perimeter(f,edge) {
    const surfaces = [...f.walkways,...f.stairs];
    function open(x,y) {
      return !surfaces.some(r=>x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h);
    }
    for (const r of f.walkways) {
      for (let x=r.x;x<r.x+r.w;x++) {
        if (open(x,r.y-1)) edge(x,r.y,1,0);
        if (open(x,r.y+r.h)) edge(x,r.y+r.h,1,0);
      }
      for (let y=r.y;y<r.y+r.h;y++) {
        if (open(r.x-1,y)) edge(r.x,y,0,1);
        if (open(r.x+r.w,y)) edge(r.x+r.w,y,0,1);
      }
    }
  }

  function map(ctx,town,S) {
    const {width:W,height:H,factory:f} = town;
    const rect = (color,...r)=>{ ctx.fillStyle=color; ctx.fillRect(...r); };
    ctx.save();
    ctx.scale(S,S);
    rect(steel,0,0,W,H);
    rect('#949b9d',1,1,W-2,H-2);
    rect('#c8c7bd',f.left,f.front,f.right-f.left+1,f.back-f.front+1);
    rect('#adb3ae',1,f.bay,W-2,f.opening);
    for (const y of [f.bay,f.bay+f.opening]) rect(gold,1,y-.08,W-2,.16);
    for (const row of [f.front,f.back]) rect(iron,f.left,row,f.right-f.left+1,1);
    for (const x of [f.left,f.right]) {
      rect(iron,x,f.front,1,f.bay-f.front);
      rect(iron,x,f.bay+f.opening,1,f.back-f.bay-f.opening);
      for (let i=0;i<6;i++) rect(white,x,f.bay+i,.95,.45);
    }
    symbols(ctx,rect,f,finishes(town));
    ctx.restore();
  }

  function plan(ctx,town,S,b) {
    const {x,y,w,h,hall:f}=b, {bay}=f;
    const rect=(color,...r)=>{ ctx.fillStyle=color; ctx.fillRect(...r); };
    ctx.save();
    ctx.scale(S,S);
    rect(iron,x,y,w,h);
    rect('#c8c7bd',x+1,y+1,w-2,h-2);
    rect('#959f9f',bay.x,y,bay.w,h);
    for (const u of [bay.x,bay.x+bay.w]) rect(gold,u-.08,y,.16,h);
    for (const z of [y,y+h-1]) for (let i=0;i<bay.w;i++)
      rect(white,bay.x+i+.27,z,.46,1);
    symbols(ctx,rect,f,finishes(town));
    ctx.restore();
  }

  function symbols(ctx,rect,f,paints) {
    for (const {kind,x,y,w,h,paint} of f.machines) {
      if (kind==='tank') {
        ctx.fillStyle=paints[paint]; ctx.strokeStyle=iron; ctx.lineWidth=.16;
        ctx.beginPath(); ctx.arc(x+1,y+1,.9,0,7); ctx.fill(); ctx.stroke();
      } else {
        rect(iron,x,y,w,h);
        for (let i=0;i<w;i++) rect(kind==='stock'?'#cb8647':'#849398',x+i+.1,y+.18,.8,h-.36);
        if (kind==='press') rect(paints[paint],x+w/2-.94,y+.08,1.88,h-.16);
      }
    }
    for (const p of f.posts) rect(iron,p.x,p.y,1,1);
    for (const r of f.walkways) rect('rgba(30,66,84,.52)',r.x,r.y,r.w,r.h);
    perimeter(f,(x,y,dx,dy)=>rect(gold,x-.06,y-.06,dx+.12,dy+.12));
    ctx.font='bold 1.4px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    for (const {x,y,w,h,up} of f.stairs) {
      rect(steel,x,y,w,h);
      for (let j=0;j<h*2;j++) rect('#99a9b3',x,y+j*.5,w,.12);
      rect(gold,x,y+h/2-1,w,2);
      ctx.fillStyle=iron; ctx.fillText(up<0?'↑':'↓',x+w/2,y+h/2);
    }
  }

  function underside(k,c,x,y,z,w,d,material='paint') {
    k.quad(material,c,[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]);
  }

  function galleries(k,f) {
    const h=f.height;
    for (const p of f.posts) {
      const x=p.x+.5,z=p.y+.5;
      if (p.y===f.bay) k.box('paint',steel,x,h-.44,f.bay+f.opening/2,.38,.16,f.opening);
      k.box('concrete','#aaaaa6',x,0,z,1,.35,1);
      k.box('paint',steel,x,.35,z,.54,h-.55,.54);
      for (let j=0;j<3;j++) k.box('paint',gold,x,.36+j*.23,z,.56,.115,.56);
    }
    for (const r of f.walkways) {
      const {x,y:z,w,h:d}=r;
      k.box('metal','#93a0ab',x+w/2,h-.16,z+d/2,w,.16,d);
      underside(k,steel,x,h-.16,z,w,d);
      const along = d>w;
      for (let i=0;i<Math.max(w,d);i++) {
        const u=x+(along?w/2:i+.5),v=z+(along?i+.5:d/2);
        k.box('paint',steel,u,h-.28,v,along?w:.12,.12,along ? .12 : d);
        k.box('paint',steel,u,h,v,along?w:.025,.007,along ? .025 : d);
      }
    }
    perimeter(f,(x,z,dx,dz)=>{
      const u=x+dx/2,v=z+dz/2;
      k.box('paint',iron,u,h-.28,v,dx||.09,.32,dz||.09);
      k.box('paint',gold,x,h,z,.05,.51,.05);
      for (const y of [.05,.25,.48]) k.box('paint',gold,u,h+y,v,dx||.044,y===.05 ? .065 : .035,dz||.044);
    });
    for (const s of f.stairs) {
      const n=s.h*4, rise=h/n, foot=s.y+(s.up<0?s.h:0);
      const z=i=>foot+s.up*i/4;
      for (let i=0;i<n;i++) {
        k.box('metal','#8795a0',s.x+s.w/2,i*rise,z(i+.5),s.w,rise,.25);
        k.box('paint',gold,s.x+s.w/2,(i+1)*rise-.036,z(i+.08),s.w,.04,.05);
      }
      for (const x of [s.x,s.x+s.w]) {
        for (let i=0;i<=n;i+=4) k.box('paint',gold,x,i*rise,z(i),.055,.51,.055);
        for (const y of [.25,.5]) k.tube('paint',gold,[x,y,foot],[x,h+y,z(n)],.025,.025);
        k.tri('paint',steel,[x,0,foot],[x,h,z(n)],[x,0,z(n)]);
        k.tube('paint',iron,[x,0,foot],[x,h,z(n)],.085,.085);
      }
      k.box('paint',steel,s.x+s.w/2,0,z(n),s.w,h,.05);
    }
  }

  function equipment(k,geo,m,paint,wall) {
    const {x,y:z,w,h:d,kind}=m, u=x+w/2, v=z+d/2;
    if (kind==='stock') {
      for (let i=0;i<w;i++) for (let j=0;j<d;j++) {
        const a=x+i+.5,b=z+j+.5, top=1+((i+j+m.paint)%3)*.37;
        k.box('planks','#e4b06a',a,0,b,.96,top,.96);
        for (const r of sides) k.box('paint',steel,a+r*.28,0,b,.065,top+.01,.97);
      }
    } else if (kind==='tank' && wall===undefined) {
      // Compact vessels fit below the gallery in a smaller production hall.
      k.shape('metal','#c0cdd2',geo.barrel,u,1,v,1.9,2,1.9);
      k.shape('metal','#d3e0e3',geo.dome,u,2,v,1.9,.68,1.9);
      for (const y of [.24,1.66]) k.shape('paint',paint,geo.barrel,u,y,v,1.96,.3,1.96);
      k.shape('paint',iron,geo.barrel,u,2.36,v,.48,.11,.48);
    } else if (kind==='tank') {
      k.shape('metal','#bccbd0',geo.barrel,u,1.62,v,1.92,3.24,1.92);
      k.shape('metal','#ccd9dc',geo.dome,u,3.24,v,1.92,.72,1.92);
      for (const y of [.3,2.7]) k.shape('paint',paint,geo.barrel,u,y,v,1.97,.44,1.97);
      k.tube('paint',paint,[u,3.5,v],[u,5.8,v],.17,.17);
      k.shape('paint',paint,geo.leaves,u,5.8,v,.39,.39,.39);
      k.tube('paint',paint,[u,5.8,v],[wall,5.8,v],.17,.17);
    } else {
      // Roller conveyor, press head, hydraulic ram and operator controls.
      for (const side of sides) {
        k.box('paint',gold,u,.006,v+side*1.24,w+.56,.01,.07);
        k.box('paint',gold,u+side*(w/2+.25),.006,v,.07,.01,2.48);
      }
      k.box('paint',steel,u,0,v,w,.55,d);
      k.box('paint',iron,u,.55,v,w,.12,d);
      for (let i=.16;i<w;i+=.32) k.shape('metal','#c4d0cf',geo.wheel,x+i,.68,v,.28,.28,d-.16);
      for (const side of sides) {
        const b=v+side*.91;
        k.box('paint',paint,u,.52,b,w,.32,.18);
        k.box('paint',paint,u,.8,b,1.6,1.45,.18);
        k.box('paint',iron,u,1.12,b+side*.095,.74,.45,.05);
        k.box('glow','#8af4ec',u-.12,1.24,b+side*.13,.32,.19,.04);
        k.box('glow',red,u+.19,1.25,b+side*.13,.12,.12,.04);
        k.box('planks','#edbc83',u+side*(w/2-.68),.82,v,.72,.53,.85);
      }
      k.box('paint',paint,u,2.25,v,1.9,.47,2);
      k.shape('metal','#cbd8d8',geo.barrel,u,1.94,v,.52,.67,.52);
      k.box('paint',gold,u,1.45,v,1.35,.18,1.4);
      k.box('paint',iron,u,2.72,v,1.1,.17,1.1);
      k.box('glow','#ff6320',u+.73,2.72,v,.14,.22,.14);
    }
  }

  function sign(k,text,point) {
    const canvas=document.createElement('canvas');
    canvas.width=512; canvas.height=128;
    const p=canvas.getContext('2d');
    p.fillStyle=iron; p.fillRect(0,0,512,128);
    p.fillStyle=gold; p.fillRect(0,0,18,128);
    p.fillStyle=white; p.font='900 92px sans-serif'; p.textAlign='center';
    p.fillText(text,260,97,454);
    k.panel('hall:'+text,canvas,point);
  }

  function draw(k,geo,town) {
    const {width:W,height:H,factory:f}=town, paints=finishes(town);
    const {left:L,right:R,front:N,back:S,bay,opening}=f, mid=bay+opening/2;
    k.box('asphalt','#999b9c',W/2,-1,H/2,W,.98,H);
    k.box('concrete','#dacfbd',W/2,-.02,H/2,R-L+1,.02,S-N+1);
    for (const z of [N+.5,S+.5]) k.box('redbrick','#e0bda6',W/2,0,z,R-L+1,2.6,1);
    for (let x=L+1;x<R;x+=4) k.box('paint','#827e72',x,0,H/2,.021,.004,S-N);
    for (let z=N+1;z<S;z+=4) k.box('paint','#827e72',W/2,0,z,R-L,.004,.021);
    for (const z of [bay+.35,bay+opening-.35]) k.box('paint',gold,W/2,.006,z,W-2,.01,.11);
    for (let x=2;x<W-2;x+=2) k.box('paint',white,x,.006,mid,1,.01,.09);
    for (const side of sides) {
      const x=side<0?L+.5:R+.5;
      // Raised roller door with black and yellow jambs and a clear threshold.
      for (const [a,b] of [[N+1,bay],[bay+opening,S]]) k.box('redbrick','#e0bda6',x,0,(a+b)/2,1,2.6,b-a);
      for (const z of [bay-.22,bay+opening+.22]) {
        k.box('paint',iron,x,0,z,1.18,4.85,.44);
        for (let j=0;j<6;j++) k.box('paint',gold,x,.1+j*.33,z,1.2,.16,.46);
      }
      k.box('paint',iron,x,3.68,mid,1.2,1.18,opening);
      for (let j=0;j<6;j++) k.box('metal','#94a3aa',x,3.7+j*.17,mid,1.23,.15,opening);
      k.box('paint',gold,x,3.58,mid,1.32,.13,opening);
      for (const dir of sides) {
        sign(k,side<0?'BAY 01':'BAY 02',(u,v)=>[x+dir*.63,3.88+v*.72,mid-dir*(u-.5)*2.88]);
        for (let j=0;j<10;j++) k.box('paint',white,x+dir*1.2,.01,mid-2.7+j*.6,1,.01,.29);
      }
      const edge=side<0 ? .5 : W-.5;
      k.box('concrete','#8b9190',edge,-.02,H/2,1,.41,H);
      for (let z=1;z<H;z+=2) k.box('paint',steel,edge,.38,z,.1,.8,.1);
      for (const y of [.66,1.12]) k.box('paint',steel,edge,y,H/2,.08,.07,H);
      k.box('concrete','#8b9190',W/2,-.02,side<0 ? .5 : H-.5,W-2,1,1);
    }
    for (const m of f.machines) equipment(k,geo,m,paints[m.paint],m.x<W/2?L+.5:R+.5);
    galleries(k,f);
  }

  // Upper walls and roof disappear in the overhead cutaway.
  function interior(k,town,roof) {
    const {width:W,height:H,factory:f}=town;
    const {left:L,right:R,front:N,back:S,ceiling:C}=f;
    for (const z of [N+.5,S+.5]) {
      k.box('corrugated','#82949a',W/2,2.6,z,R-L+1,C-2.6,1);
      k.box('paint',teal,W/2,2.6,z,R-L+1,.5,1.05);
      for (let x=L+1;x<R-3;x+=4) {
        k.box('paint',iron,x+2,5.28,z,3.9,2.34,1.06);
        for (let i=0;i<4;i++) for (const y of [5.36,6.47])
          k.box('glow','#bfe2ee',x+.6+i*.94,y,z,.86,1.03,1.08);
      }
    }
    for (const x of [L+.5,R+.5]) {
      for (const [a,b] of [[N+1,f.bay],[f.bay+f.opening,S]]) {
        k.box('corrugated','#82949a',x,2.6,(a+b)/2,1,C-2.6,b-a);
        k.box('paint',teal,x,2.6,(a+b)/2,1.05,.5,b-a);
      }
      k.box('corrugated','#82949a',x,4.86,f.bay+f.opening/2,1,C-4.86,f.opening);
      for (let z=N+2;z<S;z+=4) {
        if (z>f.bay-1 && z<f.bay+f.opening+1) continue;
        k.box('paint',steel,x,2.6,z,1.24,C-2.6,.24);
        k.box('glow','#bfe2ee',x,5.4,z+1,1.05,2,1.62);
      }
    }
    if (!roof) return;
    // Travelling bridge crane over the production lines, clear of both decks.
    const craneX = Math.floor(W*.44), hookZ = f.bay-1.5;
    for (const z of [N+1,S]) k.box('paint',steel,W/2,5.6,z,R-L,.3,.55);
    for (const dx of [-.62,.62]) {
      k.box('paint',gold,craneX+dx,5.9,H/2,.36,.63,S-N);
      for (const y of [5.9,6.49]) k.box('paint','#cd6617',craneX+dx,y,H/2,.48,.07,S-N);
    }
    k.box('paint',steel,craneX,5.66,hookZ,2.1,.85,1.6);
    for (const d of sides) {
      k.box('paint',iron,craneX,4.1,hookZ+d*.24,.05,1.56,.05);
      sign(k,'10 TON',(u,v)=>[craneX+d*1.06,5.96+v*.34,hookZ-d*(u-.5)*1.36]);
    }
    k.box('paint',gold,craneX,3.84,hookZ,.48,.36,.76);
    k.tube('paint',iron,[craneX,3.84,hookZ],[craneX,3.54,hookZ],.06,.06);
    for (let i=0;i<5;i++) {
      const point=j=>[craneX,3.43+.15*Math.cos(j*.97),hookZ+.15+.15*Math.sin(j*.97-Math.PI/2)];
      k.tube('paint',iron,point(i),point(i+1),.05,.05);
    }
    trusses(k,L,R,N,S,C);
    for (const s of f.stairs) {
      const u=s.x+1,z=s.y+(s.up<0?-.4:s.h+.4);
      for (const d of sides) k.box('paint',iron,u+d,6.15,z,.05,C-6.15,.05);
      sign(k,'CATWALK',(a,b)=>[u-s.up*(a-.5)*2.5,5.54+b*.62,z]);
    }
  }
  function trusses(k,L,R,N,S,C) {
    underside(k,'#9ba6aa',L,C,N,R-L+1,S-N+1,'corrugated');
    // Repeating steel trusses, roof lights and suspended fixtures.
    const spans=Math.ceil((S-N)/3), step=(S-N)/spans;
    for (let x=L+1;x<R;x+=6) {
      k.box('paint',steel,x,C-1.3,(N+S+1)/2,.24,.24,S-N);
      for (let j=0;j<spans;j++) {
        const z=N+.5+j*step;
        k.tube('paint',steel,[x,C-.12-(j%2),z],[x,C-1.12+(j%2),z+step],.085,.085);
      }
      for (let z=N+4;z<S-2;z+=7) {
        k.box('paint',steel,x,C-2,z,.06,.7,.06);
        k.box('paint',iron,x,C-2.13,z,.56,.15,2.5);
        underside(k,'#fff6c9',x-.22,C-2.14,z-1.16,.44,2.32,'glow');
      }
    }
    for (let z=N+2;z<S;z+=6) {
      k.box('paint',steel,(L+R+1)/2,C-.22,z,R-L,.22,.16);
      if (z+1.85>S) continue;
      for (let x=L+2;x<R-4;x+=6) underside(k,'#c4e4f2',x,C-.04,z+.5,3.9,1.35,'glow');
    }
  }

  // Industrial complex halls use world tile coordinates. Their doors face
  // north and south, connecting the central road to the service alleys.
  function works(k,geo,town,b,roof) {
    const {x,y,w,h,hall:f}=b, {bay,ceiling:C}=f;
    const mid=bay.x+bay.w/2, X=x+w/2, Z=y+h/2;
    const paints=finishes(town), trim=b.kind==='factory'?teal:'#405f8a';
    k.box('concrete','#dacfbd',X,-1,Z,w,1,h);
    for (const u of [bay.x+.15,bay.x+bay.w-.15]) k.box('paint',gold,u,.02,Z,.09,.01,h+1.8);
    for (let z=y+1.5;z<y+h-1;z+=2) k.box('paint',white,mid,.012,z,.08,.01,1);
    for (const m of f.machines) equipment(k,geo,m,paints[m.paint]);
    galleries(k,f);

    function wall(u,v,a,d) {
      k.box('redbrick','#e0bda6',u,0,v,a,roof?2.6:1.1,d);
      if (!roof) return;
      k.box('corrugated','#92a6ab',u,2.6,v,a,C-2.6,d);
      k.box('paint',trim,u,2.6,v,a+.04,.43,d+.04);
    }
    for (const u of [x+.5,x+w-.5]) {
      wall(u,Z,1,h-2);
      if (roof) for (let z=y+2;z<y+h-2;z+=2) {
        k.box('paint',steel,u,4.45,z,1.04,1.77,1.97);
        for (const sign of sides) k.box('glow','#bfe2ee',u,4.54,z+sign*.46,1.06,1.59,.83);
      }
    }
    for (const side of sides) {
      const z=Z+side*(h-1)/2;
      wall((x+bay.x)/2,z,bay.x-x,1);
      wall((bay.x+bay.w+x+w)/2,z,x+w-bay.x-bay.w,1);
      for (let i=0;i<bay.w*2;i++)
        k.box('paint',white,bay.x+.25+i*.5,.022,z+side,.21,.01,.72);
      for (const u of [bay.x-.18,bay.x+bay.w+.18]) {
        k.box('paint',iron,u,0,z,.36,roof?4.55:1.12,1.12);
        for (let i=0;i<(roof?6:3);i++) k.box('paint',gold,u,.1+i*.34,z,.38,.17,1.14);
      }
      if (!roof) continue;
      k.box('corrugated','#92a6ab',mid,4.5,z,bay.w,C-4.5,1);
      k.box('paint',iron,mid,3.36,z,bay.w,1.16,1.12);
      underside(k,steel,bay.x,3.36,z-.56,bay.w,1.12);
      for (let j=0;j<6;j++) k.box('metal','#94a3aa',mid,3.46+j*.17,z,bay.w,.15,1.15);
      k.box('paint',gold,mid,3.32,z,bay.w,.14,1.2);
      sign(k,b.name.toUpperCase(),(u,v)=>[mid+side*(u-.5)*3.6,3.55+v*.9,z+side*.59]);
    }
    if (!roof) return;
    trusses(k,x,x+w-1,y,y+h-1,C);
    k.box('corrugated','#82939a',X,C,Z,w+.24,.17,h+.24);
    for (let u=x+2;u<x+w-2;u+=5) {
      k.box('paint',steel,u,C+.17,Z,1.6,.21,h-3);
      k.box('glass','#98c9d3',u,C+.38,Z,1.44,.09,h-3.24);
    }
    for (const s of f.stairs) {
      for (const d of sides) k.box('paint',iron,s.x+1+d*.82,4.87,s.y-.15,.04,C-4.87,.04);
      sign(k,'CATWALK',(u,v)=>[s.x+1+(u-.5)*1.94,4.4+v*.48,s.y-.15]);
    }
  }
  return {draw,interior,map,plan,works};
})();
