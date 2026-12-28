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
    if (!live() || !keys.size) { last = 0; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const held = (...k) => k.some(n => keys.has(n)) ? 1 : 0;
    at.yaw += (held('arrowleft') - held('arrowright')) * 2 * dt;
    const f = held('w', 'arrowup') - held('s', 'arrowdown'), s = held('d') - held('a');
    const v = SPEED * (held('shift') ? 2 : 1) * dt / (Math.hypot(f, s) || 1);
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
      const idle = !keys.size;
      keys.add(k);
      if (idle) requestAnimationFrame(step);
    });
    addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => keys.clear());
    const canvas = world.renderer.domElement;
    canvas.addEventListener('pointerdown', () => live() && document.activeElement?.blur());
    canvas.addEventListener('pointermove', e => {
      if (!live() || !e.buttons) return;
      at.yaw -= e.movementX * 0.005;
      pitch = Math.max(-1.2, Math.min(1.2, pitch - e.movementY * 0.005));
      look();
    });
  }

  // Call after every 3D build. Turning walk off puts the overhead camera back where it was.
  window.walker = (w, nextTown, roofsOn, on, element, exit) => {
    const fresh = town !== nextTown;
    world = w; town = nextTown; roofs = roofsOn; el = element;
    if (!hooked) hook(exit);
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
