// Map coordinates as squares or hexes, drawn once and used by both the 2D map and the 3D ground.
// Squares match tiles[row][col]. Hexes are pointy-topped, one tile wide, with odd rows shoved half a hex right.
(() => {
  const R = 1 / Math.sqrt(3), STEP = 1.5 * R; // hex corner radius and row spacing, in tiles
  const centre = (kind, c, r) => kind === 'hex' ? [c + 0.5 + (r % 2) / 2, R + r * STEP] : [c + 0.5, r + 0.5];
  const count = (kind, w, h) => kind === 'hex' ? [w, Math.floor((h - 2 * R) / STEP) + 1] : [w, h];
  const label = (c, r) => `${String(c).padStart(2, '0')},${String(r).padStart(2, '0')}`;

  // Which cell holds the point (x, y), given in tiles? The nearest centre, which is exact for hexes too.
  function cell(kind, x, y, w, h) {
    if (kind !== 'hex') return [Math.floor(x), Math.floor(y)];
    const [cols, rows] = count(kind, w, h), near = Math.round((y - R) / STEP);
    let best, d = Infinity;
    for (const r of [near - 1, near, near + 1]) {
      if (r < 0 || r >= rows) continue;
      const c = Math.max(0, Math.min(cols - 1, Math.round(x - 0.5 - (r % 2) / 2))), [cx, cy] = centre(kind, c, r);
      const e = Math.hypot(x - cx, y - cy);
      if (e < d) { d = e; best = [c, r]; }
    }
    return best;
  }

  // s = pixels per tile.
  function draw(ctx, kind, w, h, s) {
    const [cols, rows] = count(kind, w, h);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.font = `${Math.max(6, Math.round(s * 0.3))}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const [x, y] = centre(kind, c, r).map(v => v * s);
        ctx.beginPath();
        if (kind === 'hex') {
          for (let i = 0; i < 6; i++) ctx.lineTo(x + Math.sin(i * Math.PI / 3) * R * s, y + Math.cos(i * Math.PI / 3) * R * s);
          ctx.closePath();
        } else ctx.rect(x - s / 2, y - s / 2, s, s);
        ctx.strokeStyle = 'rgba(0,0,0,.55)';
        ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,.6)'; // a dark shadow keeps the number readable on any ground
        ctx.fillText(label(c, r), x + 1, y + 1);
        ctx.fillStyle = '#fff';
        ctx.fillText(label(c, r), x, y);
      }
    ctx.restore();
  }

  if (typeof module !== 'undefined') { module.exports = { cell, centre, count, label }; return; }

  // A see-through sheet just above the ground. kind 'off' removes it.
  // Duplicate edge vertices where trench floors meet vertical banks.
  function surface(THREE,town) {
    const {width:w,height:h} = town;
    if (!town.battlefield && !town.wilderness && !town.openland) return new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2).translate(w/2,0,h/2);
    const positions=[], uv=[];
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
      const p=town.battlefield ? battlefield.gridCorners(town,x,y) : terrainCorners(town,x,y);
      if (town.openland) for (const v of p) v[1]=Math.max(v[1],-.1); // over the water, not under it
      for (const i of [0,1,2,0,2,3]) {
        positions.push(...p[i]);
        uv.push(p[i][0]/w,1-p[i][2]/h);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    return geometry;
  }
  let sheet, made, relief;
  function lay(world, town, kind) {
    const key = kind === 'off' ? '' : `${kind} ${town.width}x${town.height}`;
    const land = town.battlefield || town.wilderness || town.openland;
    if (made !== key || relief !== land) {
      relief = land;
      if (sheet) { world.scene.remove(sheet); sheet.geometry.dispose(); sheet.material.map.dispose(); sheet.material.dispose(); sheet = null; }
      made = key;
      if (key) {
        const { THREE } = world, s = Math.min(32, Math.floor(4096 / Math.max(town.width, town.height)));
        const canvas = Object.assign(document.createElement('canvas'), { width: town.width * s, height: town.height * s });
        draw(canvas.getContext('2d'), kind, town.width, town.height, s);
        const map = Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace, anisotropy: world.renderer.capabilities.getMaxAnisotropy() });
        sheet = new THREE.Mesh(surface(THREE,town),
          new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
        sheet.position.y = .06;
        world.scene.add(sheet);
      }
    }
    world.draw();
  }

  window.gridlines = { cell, draw, lay, label };
})();
