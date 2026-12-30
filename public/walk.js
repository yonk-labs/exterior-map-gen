// Street-level walk mode. You collide with the same tile grid the game rules use.
(() => {
  const G = typeof module !== 'undefined' ? require('./town.js') : { T, WALKABLE };
  const R = 0.2, EYE = 0.72, SPEED = 2.6;

  // With roofs on, intact houses are closed shells: there is nothing to see inside, so you can't enter.
  function solid(town, x, y, roofs) {
    if (!G.WALKABLE.has(town.tiles[y]?.[x])) return true;
    return roofs && town.buildings.some(b => !b.ruined && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  }
  const blocked = (town, x, z, roofs) =>
    [-R, R].some(i => [-R, R].some(j => solid(town, Math.floor(x + i), Math.floor(z + j), roofs)));

  // Is (x, z) inside a parked vehicle?
  const bumps = (town, x, z) => !!town.bodies?.some(([x0, z0, x1, z1]) => x + R > x0 && x - R < x1 && z + R > z0 && z - R < z1);
  // A body only stops you on the way in, so you can never get stuck inside one.
  const free = (town, at, x, z, roofs) => !blocked(town, x, z, roofs) && (!bumps(town, x, z) || bumps(town, at.x, at.z));

  // The street tile nearest the middle, facing the longest clear view.
  function spawn(town, roofs) {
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

  if (typeof module !== 'undefined') { module.exports = { solid, blocked, spawn, free }; return; }

  const stick = { x: 0, y: 0 }; // touch thumb stick, -1..1
  let pad, knob, leave;
  const keys = new Set(), MOVES = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
  let world, town, roofs, el, at, saved, pitch = 0, last = 0, hooked = false;
  const live = () => saved && !el.hidden;

  function look() {
    const c = world.camera, flat = Math.cos(pitch);
    c.position.set(at.x, EYE, at.z);
    c.lookAt(at.x + Math.sin(at.yaw) * flat, EYE + Math.sin(pitch), at.z + Math.cos(at.yaw) * flat);
    world.draw();
  }

  // Runs only while a movement key is held.
  function step(now) {
    if (!live() || !moving()) { last = 0; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const held = (...k) => k.some(n => keys.has(n)) ? 1 : 0;
    at.yaw += (held('arrowleft') - held('arrowright')) * 2 * dt;
    const f = held('w', 'arrowup') - held('s', 'arrowdown') - stick.y, s = held('d') - held('a') + stick.x;
    const v = SPEED * (held('shift') ? 2 : 1) * dt / Math.max(1, Math.hypot(f, s)); // a half-pushed stick walks slowly
    const dx = (Math.sin(at.yaw) * f - Math.cos(at.yaw) * s) * v, dz = (Math.cos(at.yaw) * f + Math.sin(at.yaw) * s) * v;
    if (free(town, at, at.x + dx, at.z, roofs)) at.x += dx; // one axis at a time, so you slide along walls
    if (free(town, at, at.x, at.z + dz, roofs)) at.z += dz;
    look();
    requestAnimationFrame(step);
  }

  function hook(exit) {
    hooked = true;
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (!live() || e.ctrlKey || e.metaKey || e.altKey || /SELECT|TEXTAREA/.test(e.target.tagName) || e.target.type === 'number') return;
      if (k === 'escape') return exit();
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

  const moving = () => keys.size || stick.x || stick.y;

  // A thumb stick and an exit button, shown only while walking on a touch screen.
  function touchControls(exit) {
    pad = Object.assign(document.createElement('div'), { id: 'stick', hidden: true });
    knob = pad.appendChild(document.createElement('i'));
    leave = Object.assign(document.createElement('button'), { id: 'leave', textContent: 'Leave walk', hidden: true, onclick: exit });
    el.append(pad, leave);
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
    document.body.classList.toggle('touchwalk', show);
    if (!show) release();
  }

  // Call after every 3D build. Turning walk off puts the overhead camera back where it was.
  window.walker = (w, nextTown, roofsOn, on, element, exit) => {
    const fresh = town !== nextTown;
    world = w; town = nextTown; roofs = roofsOn; el = element;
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
      if (fresh || !at || blocked(town, at.x, at.z, roofs)) { at = spawn(town, roofs); pitch = 0; }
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
