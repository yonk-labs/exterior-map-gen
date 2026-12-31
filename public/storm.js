// The storm uses the same screen-space sky as the other lighting presets.
// Build the cloud bank once. Only a lightning strike needs animated frames.
function thunderstorm(world) {
  const { THREE, scene, sun, hemi } = world;
  const width = 1024, height = 512;
  const canvas = () => Object.assign(document.createElement('canvas'), {width,height});
  const texture = c => Object.assign(new THREE.CanvasTexture(c), {colorSpace:THREE.SRGBColorSpace});
  const clouds = canvas(), ctx = clouds.getContext('2d');
  const gradient = ctx.createLinearGradient(0,0,0,height);
  gradient.addColorStop(0,'#101625');
  gradient.addColorStop(.48,'#586c88');
  gradient.addColorStop(1,'#182032');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,width,height);
  // Layer smooth noise at different scales, stretched horizontally by wind.
  const noise = canvas(), n = noise.getContext('2d');
  let seed = 27;
  for (let scale=64; scale>=2; scale/=2) {
    const w = width/(2*scale), h = height/scale;
    const pixels = n.createImageData(w,h);
    for (let i=0; i<pixels.data.length; i+=4) {
      seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
      const v = seed>>>24;
      pixels.data.set([v,v,v,255],i);
    }
    n.putImageData(pixels,0,0);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = .46*Math.sqrt(scale/64);
    ctx.drawImage(noise,0,0,w,h,0,0,width,height);
  }
  const dark = texture(clouds), lit = texture(canvas());
  function strike() {
    const g = lit.image.getContext('2d');
    g.drawImage(clouds,0,0);
    const x = (Math.random()<.5 ? .08 : .68)*width + Math.random()*.24*width;
    const glow = g.createRadialGradient(x,72,5,x,72,310);
    glow.addColorStop(0,'#c1dfffcc');
    glow.addColorStop(1,'#7694ff00');
    g.fillStyle = glow;
    g.fillRect(0,0,width,height);
    function fork(u,v,length,drift,weight) {
      const path = new Path2D();
      path.moveTo(u,v);
      for (let i=0; i<length; i++) {
        u += drift + Math.random()*16-8;
        v += 3+Math.random()*6;
        path.lineTo(u,v);
        if (weight>1 && i%8===3) fork(u,v,8+Math.floor(Math.random()*7),Math.random()<.5?-4:4,.65);
      }
      g.lineWidth = weight; g.strokeStyle = '#f8fcff';
      g.shadowColor = '#a6dfff'; g.shadowBlur = 8;
      g.stroke(path);
      g.shadowBlur = 0;
    }
    fork(x,-5,44,Math.random()*3-1.5,1.8);
    lit.needsUpdate = true;
  }

  let timer, frame, calm, active = false;
  function illuminate(amount) {
    scene.background = amount>.22 ? lit : calm[0];
    scene.backgroundIntensity = 1+amount*.55;
    sun.intensity = calm[1] + amount*3.4;
    hemi.intensity = calm[2] + amount*1.25;
    scene.environmentIntensity = calm[3] + amount*.65;
    world.draw();
  }
  function flash() {
    strike();
    let start;
    function fade(now) {
      start ??= now;
      const t = Math.min(1,(now-start)/620);
      illuminate((1-t)**3);
      if (t<1) frame = requestAnimationFrame(fade);
      else timer = setTimeout(flash,5000+Math.random()*8000);
    }
    frame = requestAnimationFrame(fade);
  }
  function setActive(on) {
    if (active === on) return;
    active = on;
    // A flash goes back to the light it found, which a page may have set itself.
    if (on) calm = [scene.background, sun.intensity, hemi.intensity, scene.environmentIntensity];
    if (on) timer = setTimeout(flash,1800);
    else {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      illuminate(0);
    }
  }
  return { dark, setActive };
}
