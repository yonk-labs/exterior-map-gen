// Street-level walk mode. You collide with the same tile grid the game rules use.
(() => {
  const G = typeof module !== 'undefined' ? require('./town.js') : { T, WALKABLE, groundHeight };
  const R = 0.2, EYE = 0.72, SPEED = 2.6;

  // Roofed shells block entry. Furnished halls use their walls and equipment instead.
  function solid(town, x, y, roofs) {
    if (!G.WALKABLE.has(town.tiles[y]?.[x])) return true;
    return roofs && !town.battlefield && !town.wilderness && (!town.openland || town.fort) && town.buildings.some(b => !b.ruined && !b.gone && !b.hall && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  }
  const blocked = (town, x, z, roofs) =>
    [-R, R].some(i => [-R, R].some(j => solid(town, Math.floor(x + i), Math.floor(z + j), roofs)));

  // Is (x, z) inside a parked vehicle?
  const bumps = (town, x, z) => !!town.bodies?.some(([x0, z0, x1, z1]) => x + R > x0 && x - R < x1 && z + R > z0 && z - R < z1);
  // The same floor tile can have a deck overhead. Only the two stair ends
  // connect levels. Test the whole footprint so rails also stop diagonal cuts.
  function nextHeight(town, at, x, z, roofs) {
    const over = town.fort?.rings?.map(r=>r.over).find(o=>o && at.height>o.top-1 && o.floors.some(d=>x+R>d.x && x-R<d.x+d.w && z+R>d.y && z-R<d.y+d.h));
    if (over) { // on the floor above the gate of a fort, and not on the road below
      for (const u of [x-R,x+R]) for (const v of [z-R,z+R]) {
        if (over.floors.some(d=>u>=d.x && u<=d.x+d.w && v>=d.y && v<=d.y+d.h)) continue;
        if (solid(town,Math.floor(u),Math.floor(v),roofs) || Math.abs(G.groundHeight(town,u,v)-at.height)>.6) return null;
      }
      return over.floors.some(d=>x>=d.x && x<=d.x+d.w && z>=d.y && z<=d.y+d.h) ? over.top : G.groundHeight(town,x,z);
    }
    if (town.battlefield || town.wilderness || town.openland) {
      if (blocked(town,x,z,roofs)) return null;
      const height = G.groundHeight(town,x,z);
      // Stop at the side rails even on the lowest stair.
      for (const {stairs:s} of town.battlefield?.towers || []) {
        if (z+R<=s.y || z-R>=s.y+s.h || x+R<=s.x || x-R>=s.x+s.w) continue;
        if (x-R<s.x || x+R>s.x+s.w) return null;
      }
      // Keep the footprint on one side of a trench bank or tower edge.
      for (const dx of [-R,R]) for (const dz of [-R,R])
        if (Math.abs(G.groundHeight(town,x+dx,z+dz)-height)>(town.fort ? .6 : .32)) return null; // in a fort one climbs the slopes and the breaches
      return height;
    }
    const f = town.factory || (town.industrial?.warehouses && town.buildings.find(b =>
      b.hall && x>=b.x && x<b.x+b.w && z>=b.y && z<b.y+b.h)?.hall);
    if (f) {
      for (const s of f.stairs) {
        if (x+R<=s.x || x-R>=s.x+s.w || z+R<=s.y || z-R>=s.y+s.h) continue;
        if (x-R<s.x || x+R>s.x+s.w) return null;
        const t = (s.up<0 ? s.y+s.h-z : z-s.y)/s.h;
        const y = Math.max(0,Math.min(1,t))*f.height;
        // A running frame travels at most .26 tiles along the incline.
        return Math.abs(y-at.height)<=.2 ? y : null;
      }
      if (at.height>f.height/2) {
        for (const u of [x-R,x+R]) for (const v of [z-R,z+R])
          if (!f.walkways.some(d => u>=d.x && u<=d.x+d.w && v>=d.y && v<=d.y+d.h)) return null;
        return f.height;
      }
    }
    // A body only stops you on the way in, so you can never get stuck inside one.
    return blocked(town,x,z,roofs) || (bumps(town,x,z) && !bumps(town,at.x,at.z)) ? null : G.groundHeight(town,x,z); // only on a ship it is not 0
  }
  const free = (town, at, x, z, roofs) => nextHeight(town,at,x,z,roofs)!==null;
  function move(town,at,x,z,roofs) {
    const height = nextHeight(town,at,x,z,roofs);
    if (height===null) return false;
    Object.assign(at,{x,z,height});
    return true;
  }

  // Jump one trench bank in the direction of travel (or view when stationary).
  // Choose the landing before takeoff so a vault cannot bypass cover or water.
  function jump(town,at,dx,dz) {
    if (!town.battlefield || at.jump) return false;
    const i=Math.floor(at.x), j=Math.floor(at.z);
    const inside=town.tiles[j][i]===G.T.PATH;
    const dot=([a,b])=>dx*a+dz*b;
    const directions=[[1,0],[-1,0],[0,1],[0,-1]].sort((a,b)=>dot(b)-dot(a));
    for (const dir of directions) {
      if (dot(dir)<.45*Math.hypot(dx,dz)) break;
      const [a,b]=dir, tile=town.tiles[j+b]?.[i+a];
      if ((tile===G.T.PATH)===inside || !G.WALKABLE.has(tile) || tile===G.T.PLAZA || tile===G.T.DOOR) continue;
      const x=a ? i+a+.5 : at.x, z=b ? j+b+.5 : at.z;
      const height=nextHeight(town,at,x,z,true);
      if (height===null || Math.abs(height-at.height)>1.35) continue;
      at.jump={x:at.x,z:at.z,h:at.height,dx:x-at.x,dz:z-at.z,rise:height-at.height,time:0};
      return true;
    }
    return false;
  }

  function advanceJump(at,dt) {
    const p=at.jump, t=Math.min(1,(p.time+=dt)/.52);
    // Rise first when climbing out, clear the lip first when jumping in.
    const u=p.rise>.3 ? t*t : p.rise<-.3 ? t*(2-t) : t;
    at.x=p.x+p.dx*u;
    at.z=p.z+p.dz*u;
    at.height=p.h+t*p.rise+3.4*t*(1-t);
    if (t===1) delete at.jump;
  }

  // Where a walk starts. When a game built something there, the nearest free ground.
  function spawn(town, roofs) {
    const at = entrance(town, roofs);
    if (!town.placed || free(town, at, at.x, at.z, roofs)) return at;
    let best, far = Infinity;
    town.tiles.forEach((row, y) => row.forEach((_, x) => {
      const d = Math.hypot(x + .5 - at.x, y + .5 - at.z), height = d < far ? nextHeight(town, at, x + .5, y + .5, roofs) : null;
      if (height !== null) { far = d; best = { x: x + .5, z: y + .5, height }; }
    }));
    return { ...at, ...best };
  }

  // The street tile nearest the middle, facing the longest clear view.
  function entrance(town, roofs) {
    if (town.openland || town.core) { // the first start, looking across the map, at the fort or at the town
      const [x, y] = town.players[0], { x: to, y: down } = town.fort || { x: town.width / 2, y: town.height / 2 };
      return { x: x + .5, z: y + .5, yaw: Math.atan2(to - x, down - y), height: G.groundHeight(town, x + .5, y + .5) };
    }
    if (town.wilderness) {
      const [x,y] = town.buildings[0].door, z=y+4.5;
      return {x:x+.5,z,yaw:Math.PI,pitch:.09,height:G.groundHeight(town,x+.5,z)};
    }
    if (town.battlefield) {
      const [x,y] = town.buildings.find(b=>b.kind==='pillbox').door;
      const z = Math.min(town.height-1.5,y+5.5);
      return {x:x+.5, z, yaw:Math.PI, height:G.groundHeight(town,x+.5,z)};
    }
    if (town.factory) {
      const s = town.factory.stairs[0];
      return { x:s.x+s.w/2, z:Math.min(town.factory.back-.6,s.y+s.h+4), yaw:Math.PI, height:0 };
    }
    if (town.industrial) {
      const b = town.buildings.find(b=>b.hall && b.kind==='factory');
      if (b) return {x:b.door[0]+.5,z:(town.height>>1)+1.75,yaw:Math.PI,pitch:.14,height:0};
    }
    if (town.harbor) {
      const p = town.harbor.piers[0];
      return { x:p.x+p.w/2, z:p.y-1.5, yaw:1.18 }; // along the waterfront
    }
    if (town.military) { // Approach the checkpoint from outside.
      return { x: town.military.gate[0] + .5, z: town.height - 1.5, yaw: Math.PI };
    }
    if (town.setting === 'street' || town.setting === 'alley') { // start at the west end, facing down it
      const [x, y] = town.spawns.A[0];
      return { x: x + 0.5, z: y + 0.5, yaw: Math.PI / 2 };
    }
    let best;
    town.tiles.forEach((row, y) => row.forEach((t, x) => {
      const d = Math.hypot(x - town.width / 2, y - town.height / 2);
      if ((t === G.T.ROAD || t === G.T.BRIDGE) && (!best || d < best.d)) best = { x: x + 0.5, z: y + 0.5, d };
    }));
    const run = yaw => { let n = 0; while (n < 40 && !blocked(town, best.x + Math.sin(yaw) * n, best.z + Math.cos(yaw) * n, roofs)) n++; return n; };
    const yaw = [0, 1, 2, 3].map(i => i * Math.PI / 2).sort((a, b) => run(b) - run(a))[0];
    return { x: best.x, z: best.z, yaw };
  }

  if (typeof module !== 'undefined') { module.exports = { solid, blocked, spawn, free, move, jump, advanceJump }; return; }

  const stick = { x: 0, y: 0 }; // touch thumb stick, -1..1
  let pad, knob, leave, leap;
  const keys = new Set(), MOVES = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
  let world, town, roofs, el, at, saved, pitch = 0, last = 0, hooked = false;
  const live = () => saved && !el.hidden;

  function look() {
    const c = world.camera, flat = Math.cos(pitch), eye = EYE + (at.height || 0);
    c.position.set(at.x, eye, at.z);
    c.lookAt(at.x + Math.sin(at.yaw) * flat, eye + Math.sin(pitch), at.z + Math.cos(at.yaw) * flat);
    world.draw();
  }

  const held = (...k) => k.some(n => keys.has(n)) ? 1 : 0;
  function direction() {
    const f = held('w','arrowup')-held('s','arrowdown')-stick.y, s = held('d')-held('a')+stick.x;
    const sin=Math.sin(at.yaw), cos=Math.cos(at.yaw);
    return [sin*f-cos*s,cos*f+sin*s];
  }
  function takeoff() {
    const idle=!moving();
    let [dx,dz]=direction();
    if (Math.hypot(dx,dz)<.1) { dx=Math.sin(at.yaw); dz=Math.cos(at.yaw); }
    if (jump(town,at,dx,dz) && idle) requestAnimationFrame(step);
  }

  // Keep stepping through the landing even after the key is released.
  function step(now) {
    if (!live() || !moving()) { last = 0; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    at.yaw += (held('arrowleft') - held('arrowright')) * 2 * dt;
    if (at.jump) advanceJump(at,dt);
    else {
      const [dx,dz]=direction();
      const v = SPEED * (held('shift') ? 2 : 1) * dt / Math.max(1,Math.hypot(dx,dz));
      move(town,at,at.x+dx*v,at.z,roofs);
      move(town,at,at.x,at.z+dz*v,roofs);
    }
    look();
    requestAnimationFrame(step);
  }

  function hook(exit) {
    hooked = true;
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (!live() || e.ctrlKey || e.metaKey || e.altKey || /SELECT|TEXTAREA/.test(e.target.tagName) || e.target.type === 'number') return;
      if (k === 'escape') return exit();
      if (k===' ' && town.battlefield && !/BUTTON|INPUT/.test(e.target.tagName)) {
        e.preventDefault();
        if (!e.repeat) takeoff();
        return;
      }
      if (!MOVES.includes(k)) return;
      e.preventDefault();
      const idle = !moving();
      keys.add(k);
      if (idle) requestAnimationFrame(step);
    });
    addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => keys.clear());
    const canvas = world.renderer.domElement;
    // Drag to look. Positions are tracked here: touch pointers report no movementX everywhere.
    let drag;
    canvas.addEventListener('pointerdown', e => {
      if (!live()) return;
      document.activeElement?.blur();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!live() || drag?.id !== e.pointerId || !e.buttons) return;
      at.yaw -= (e.clientX - drag.x) * 0.005;
      pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - drag.y) * 0.005));
      drag.x = e.clientX; drag.y = e.clientY;
      look();
    });
    touchControls(exit);
  }

  const moving = () => at?.jump || keys.size || stick.x || stick.y;

  // A thumb stick and an exit button, shown only while walking on a touch screen.
  function touchControls(exit) {
    pad = Object.assign(document.createElement('div'), { id: 'stick', hidden: true });
    knob = pad.appendChild(document.createElement('i'));
    leave = Object.assign(document.createElement('button'), { id: 'leave', textContent: 'Leave walk', hidden: true, onclick: exit });
    leap = Object.assign(document.createElement('button'), { id:'leap', hidden:true, textContent:'Jump' });
    leap.onpointerdown = e => { e.preventDefault(); takeoff(); };
    el.append(pad,leave,leap);
    let id;
    const push = e => {
      const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
      const n = Math.max(1, Math.hypot(x, y)), idle = !moving();
      stick.x = x / n; stick.y = y / n;
      knob.style.transform = `translate(${stick.x * 36}px, ${stick.y * 36}px)`;
      if (idle) requestAnimationFrame(step);
    };
    pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); push(e); });
    pad.addEventListener('pointermove', e => e.pointerId === id && push(e));
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(end, release);
  }
  function release() {
    stick.x = stick.y = 0;
    if (knob) knob.style.transform = '';
  }
  function touchUI(on) {
    const show = on && matchMedia('(pointer: coarse)').matches;
    pad.hidden = leave.hidden = !show;
    leap.hidden = !show || !town.battlefield;
    document.body.classList.toggle('touchwalk', show);
    if (!show) release();
  }

  // Call after every 3D build. Turning walk off puts the overhead camera back where it was.
  window.walker = (w, nextTown, roofsOn, on, element, exit) => {
    const fresh = town !== nextTown;
    world = w; town = nextTown; roofs = roofsOn; el = element;
    if (fresh) at = null;
    if (!hooked) hook(exit);
    touchUI(on);
    for (const mesh of world.backdrop) mesh.visible = on;
    const { camera, controls } = world;
    if (on) {
      // A new map size reframes the overhead camera, so remember that framing instead.
      if (!saved || saved.size !== world.size)
        saved = { size: world.size, p: camera.position.clone(), t: controls.target.clone() };
      controls.enabled = false;
      camera.near = 0.12; camera.fov = 70; camera.updateProjectionMatrix();
      if (!at || (!at.jump && !free(town, at, at.x, at.z, roofs))) { at = spawn(town, roofs); pitch = at.pitch || 0; }
      if (at.jump) advanceJump(at,1);
      look();
    } else if (saved) {
      keys.clear();
      if (saved.size === world.size) { camera.position.copy(saved.p); controls.target.copy(saved.t); }
      camera.near = 0.5; camera.fov = 45; camera.updateProjectionMatrix();
      controls.enabled = true;
      controls.update();
      saved = null;
      world.draw();
    }
  };
})();
