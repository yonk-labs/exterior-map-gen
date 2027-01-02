// What makes each civic building recognisable in 3D, and the name signs over landmark doors.
(() => {
  // front.at(u, o): u along the front wall, o out from it.
  function decorate(k, town, b, front, r) {
    const { top, x0, x1, z0, z1, wall, tint, roof, roofTint, spire, pole } = r;
    const era = baseEra(town.era), night = k.night, mid = front.len / 2, door = front.door;
    const put = (mat, col, u, y, w, h, d, o) => {
      const [x, z] = front.at(u, o);
      k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d);
    };
    const flag = (u, colour) => {
      put('paint', '#d8d8d0', u, 0, 0.06, top + 1, 0.06, 0.55);
      put('paint', colour, u + 0.27, top + 0.55, 0.5, 0.34, 0.03, 0.55);
    };

    if (b.civic === 'church') { // a second tower makes it a cathedral
      if (b.name !== 'Church') {
        const th = top + 3.4, x = x1 - 1.1, z = z0 + 1.1;
        k.box(wall, tint, x, 0, z, 2.1, th, 2.1);
        k.shape(roof, roofTint, spire, x, th + 1.8, z, 3, 3.6, 3);
      }
      put('glass', '#c8803a', mid, top * 0.55, 0.9, 0.9, 0.06, 0.16); // rose window
    } else if (b.civic === 'court') { // columned portico with a pediment
      const [mat, col] = /newyork$/.test(town.era) ? [wall, tint] : era === 'japan' ? ['paint', '#b03428'] : era === 'west' || era === 'medieval' ? ['timber', '#d8c0a0'] : ['stone', '#f0ebe0'];
      const span = Math.min(front.len - 0.6, 4.6), high = Math.max(1.6, Math.min(top, 3));
      put('stone', '#cfc8ba', mid, 0, span + 0.5, 0.12, 0.9, 0.45);
      for (let i = 0; i < 4; i++) {
        const u = mid - span / 2 + (i * span) / 3;
        if (Math.abs(u - door) > 0.45) put(mat, col, u, 0.1, 0.18, high, 0.18, 0.68);
      }
      put(mat, col, mid, high + 0.1, span + 0.4, 0.24, 0.9, 0.45);
      for (let i = 0; i < 4; i++) put(mat, col, mid, high + 0.34 + i * 0.13, (span + 0.4) * (1 - i / 4), 0.13, 0.7, 0.4);
      flag(mid + span / 2 + 0.35, '#2a4a8a');
    } else if (b.civic === 'police') { // blue lamps, blue band and a flag
      for (const s of [-0.62, 0.62]) {
        put('paint', '#202830', door + s, 0.8, 0.14, 0.06, 0.2, 0.14);
        put(night || era === 'future' ? 'glow' : 'paint', '#3a78ff', door + s, 0.86, 0.18, 0.24, 0.18, 0.2);
      }
      put('paint', '#2a4a8a', mid, top - 0.42, front.len + 0.1, 0.26, 0.08, 0.14);
      flag(front.len - 0.5, '#2a4a8a');
    } else if (b.civic === 'fire') { // big red doors and a watch tower
      const red = era === 'future' ? '#e8702a' : '#b02a20';
      for (let u = 0.85; u < front.len - 0.6; u += 1.35) {
        if (Math.abs(u - door) < 1.15) continue;
        put('paint', '#e8e4da', u, 0, 1.18, 1.3, 0.08, 0.16);
        put('planks', red, u, 0, 1.02, 1.2, 0.1, 0.19);
        for (const y of [0.45, 0.85]) put('paint', '#f0ead8', u, y, 1.02, 0.05, 0.04, 0.25);
      }
      const x = x1 - 0.8, z = z1 - 0.8, th = top + 2.2;
      k.box(wall, tint, x, 0, z, 1.3, th, 1.3);
      for (const i of [-0.55, 0.55]) for (const j of [-0.55, 0.55]) k.box('paint', red, x + i, th, z + j, 0.12, 0.8, 0.12);
      k.shape('paint', '#c89838', pole, x, th + 0.4, z, 0.45, 0.45, 0.45); // the bell
      k.shape('paint', red, spire, x, th + 1.15, z, 1.8, 0.8, 1.8);
    }
  }

  const made = new Map();
  let plane;
  function sign(THREE, group, front) {
    const { wide = 1.2, paint } = front, long = Math.round(wide / 1.2 * 256), name = paint ? `${front.name} ${long} ${paint}` : front.name; // a shop board has its own width and colours
    if (!made.has(name)) {
      const c = Object.assign(document.createElement('canvas'), { width: long, height: 56 }), g = c.getContext('2d');
      g.fillStyle = paint?.[0] || '#2c2018';
      g.fillRect(0, 0, long, 56);
      g.strokeStyle = '#d8b868';
      g.lineWidth = paint ? 2 : 4;
      g.strokeRect(4, 4, long - 8, 48);
      g.fillStyle = paint?.[1] || '#f4ead2';
      g.font = paint ? 'bold 34px Georgia, serif' : 'bold 30px system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(paint ? front.name.toUpperCase() : name, long / 2, 30, long - 24);
      const map = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
      made.set(name, new THREE.MeshBasicMaterial({ map }));
    }
    const out = front.civic === 'court' ? 0.92 : 0.2; // clear of the portico
    const [x, z] = front.at(front.door, out), [ax, az] = front.at(front.door, out + 1);
    const mesh = new THREE.Mesh(plane ||= new THREE.PlaneGeometry(1.2, 0.26), made.get(name));
    mesh.scale.x = wide / 1.2;
    mesh.position.set(x, front.y, z);
    mesh.rotation.y = Math.atan2(ax - x, az - z);
    mesh.userData.shared = true; // reused across rebuilds: don't dispose
    group.add(mesh);
  }

  // Advertising wraps for the 1950s and 1990s. The brands are invented.
  const BRANDS = {
    fifties: [['Sunny Cola', '#c8342c'], ['Starlite Motors', '#1f7a8c'], ['Dairy Crown', '#e8b84a']],
    comic: [['KAPOW Cola', '#c8342c'], ['MIGHTY MART', '#1c5fa8'], ['Atomic Radio', '#2f7a4f']],
    toon: [['Pop Fizz', '#e8447a'], ['Zippy Mart', '#1c9ad6'], ['Green Bean Cafe', '#3aa35a']],
    cel: [['TURBO Cola', '#e0342c'], ['Laser Arcade', '#6a2cc8'], ['Video Planet', '#1c5fc0']],
    nineties: [['ZAP! Soda', '#7a2c8c'], ['MegaByte PCs', '#1c4f9c'], ['Radical Video', '#0f8a7a']],
  };
  const ads = new Map();
  let square;
  function wrap(THREE, group, s) {
    const era = group.userData.era, list = BRANDS[era], [text, colour] = list[s.ad % list.length], key = era + text;
    if (!ads.has(key)) {
      const c = Object.assign(document.createElement('canvas'), { width: 512, height: 288 }), g = c.getContext('2d');
      g.fillStyle = colour;
      g.fillRect(0, 0, 512, 288);
      g.fillStyle = '#ffffff30';
      if (era === 'nineties') for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 70, 0); g.lineTo(i * 70 + 40, 0); g.lineTo(i * 70 - 100, 288); g.lineTo(i * 70 - 140, 288); g.fill(); }
      else { g.beginPath(); g.arc(256, 144, 130, 0, 7); g.fill(); }
      g.strokeStyle = '#f6efdc';
      g.lineWidth = 12;
      g.strokeRect(12, 12, 488, 264);
      g.fillStyle = '#fffaf0';
      g.font = `${era === 'nineties' ? 'italic ' : ''}900 74px system-ui`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, 256, 148, 460);
      ads.set(key, new THREE.MeshStandardMaterial({ map: Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }), roughness: 0.8 }));
    }
    const [x, z] = s.at(s.len / 2 + 0.3, 0.2), [ax, az] = s.at(s.len / 2 + 0.3, 1.2);
    const high = Math.min(s.top - 0.3, s.len * 0.56);
    const mesh = new THREE.Mesh(square ||= new THREE.PlaneGeometry(1, 1), ads.get(key));
    mesh.scale.set(s.len, high, 1);
    mesh.position.set(x, s.top - high / 2 - 0.15, z);
    mesh.rotation.y = Math.atan2(ax - x, az - z);
    mesh.userData.shared = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  window.civic = { decorate, sign, wrap };
})();
