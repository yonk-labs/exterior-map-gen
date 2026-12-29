// Exaggerated buildings: cartoon bellies, leans, twists and tall crooked roofs. It bends the finished
// geometry, and leaves walls straight up to head height, so walking, doors and the exported map do not change.
(() => {
  // [how the width changes on the way up (t = 0 ground, 1 eaves), strength]
  const SHAPES = [
    t => 1 + 0.34 * Math.sin(Math.PI * t), // pot belly
    t => 1 + 0.42 * t * t,                // top heavy
    t => 1 - 0.26 * Math.sin(Math.PI * t), // pinched waist
    t => 1 - 0.34 * t,                    // tapering
  ];
  // A point-mover for building i, whose eaves are `top` high. The same building always bends the same way.
  function warpFor(town, b, i, top) {
    const rnd = n => { const v = Math.sin((town.seed + 1) * 4.1414 + i * 91.17 + n * 17.93) * 43758.5453; return v - Math.floor(v); };
    const cx = b.x + b.w / 2, cz = b.y + b.h / 2;
    const shape = SHAPES[Math.floor(rnd(1) * SHAPES.length)];
    const side = rnd(2) < 0.5 ? -1 : 1;
    const leanX = side * (0.3 + rnd(3) * 0.45), leanZ = (rnd(4) - 0.5) * 0.45;
    const twist = (rnd(5) - 0.5) * 0.35, stretch = 0.85 + rnd(6) * 0.65, hat = 1.9 + rnd(7) * 1.4, curl = -side * (0.1 + rnd(8) * 0.18);
    const slant = (rnd(9) - 0.5) * 0.7 * Math.min(1, 4 / b.w); // a crooked roofline, up at one end
    // Nothing bends sideways below head height, or you would walk into bulging walls. Low buildings bend less.
    const head = Math.min(1, top * 0.6), much = Math.min(1, (top - head) / 2);
    return ([x, y, z]) => {
      const t = Math.max(0, y - head) / (top - head), u = Math.min(1, t), s = 1 + (shape(u) - 1) * much, a = twist * much * u * u;
      const dx = (x - cx) * s, dz = (z - cz) * s, over = Math.max(0, y - top);
      return [
        cx + dx * Math.cos(a) - dz * Math.sin(a) + leanX * much * t * t + curl * over * over,
        (y <= top ? y * stretch : top * stretch + over * hat) + slant * (x - cx) * u * u, // roofs grow into tall hats
        cz + dx * Math.sin(a) + dz * Math.cos(a) + leanZ * much * t * t,
      ];
    };
  }
  window.wonky = { warpFor };
})();
