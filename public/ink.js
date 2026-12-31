// The drawn looks: draws the finished 3D frame again with ink outlines, flat tone steps and, per look,
// halftone shadows (comic), painted clouds (toon, cel) or film grain (cel).
const LOOKS = {
  mainstreet: { line: 0.87, jumps: 0.24, steps: 8, flatten: 0.25, sat: 1.12, dots: 0, grain: 0.06, clouds: 1, paper: [1.05, 0.98, 0.86] },
  comic: { line: 1, jumps: 0.55, steps: 5, flatten: 0.55, sat: 1.25, dots: 1, grain: 0, clouds: 0, paper: [1, 0.975, 0.92] },
  toon:  { line: 0.45, jumps: 0, steps: 6, flatten: 0.4, sat: 1.4, dots: 0, grain: 0, clouds: 1, paper: [1.02, 1.01, 1] },
  cel:   { line: 0.95, jumps: 0.4, steps: 4, flatten: 0.75, sat: 1.3, dots: 0, grain: 0.045, clouds: 1, paper: [1.03, 0.99, 0.93] },
};
function inkPass(THREE, renderer) {
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
  const material = new THREE.ShaderMaterial({
    uniforms: { frame: { value: target.texture }, depth: { value: target.depthTexture }, px: { value: new THREE.Vector2() }, screen: { value: 5 },
      line: { value: 1 }, jumps: { value: 0 }, steps: { value: 5 }, flatten: { value: 0 }, sat: { value: 1 }, dots: { value: 0 }, grain: { value: 0 },
      storm: { value: false }, noirMode: { value: 0 }, crimson: { value: new THREE.Vector3() }, accent: { value: new THREE.Vector3() },
      lightBalance: { value: new THREE.Vector3(1,1,1) },
      clouds: { value: 0 }, paper: { value: new THREE.Vector3() }, unproject: { value: new THREE.Matrix4() } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D frame, depth; uniform vec2 px; uniform float screen; varying vec2 at;
      uniform float line, jumps, steps, flatten, sat, dots, grain, clouds; uniform vec3 paper; uniform mat4 unproject;
      uniform bool storm; uniform int noirMode;
      uniform vec3 crimson, accent, lightBalance;
      // flat painted clouds, fixed to the compass so they stay put as you turn: a few overlapping discs per cell
      float cloud(vec3 dir) {
        vec2 p = vec2(atan(dir.x, dir.z) * 5.0, dir.y * 14.0);
        vec2 cell = floor(p), f = p - cell;
        float seed = fract(sin(dot(mod(cell, vec2(31.0, 97.0)), vec2(12.99, 78.23))) * 43758.5);
        if (seed < 0.55 || dir.y < 0.03) return 0.0;
        f -= vec2(0.5, 0.35);
        float d = min(length(f * vec2(1.0, 1.7)) - 0.24, min(length((f - vec2(0.2, -0.03)) * vec2(1.2, 1.9)) - 0.16, length((f + vec2(0.2, 0.04)) * vec2(1.2, 2.0)) - 0.15));
        return (1.0 - smoothstep(0.0, 0.012, d)) * step(-0.12, f.y); // flat bottoms
      }
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      // Separate strongly red details from warm walls and sunlight. Dots and
      // grain vary the threshold, so the finished frame uses only the inks.
      vec3 printNoir(vec3 rgb, float edge, float depthValue) {
        vec3 c = pow(clamp(rgb * lightBalance, 0.0, 1.0), vec3(1.0 / 2.2));
        float tone = luma(c);
        // Keep the sky as negative space so the fourth ink picks out subjects.
        if (depthValue >= 1.0 && !storm) return vec3(step(0.40, tone));
        float delta = 0.0;
        if (dots > 0.5) {
          vec2 p = gl_FragCoord.xy * (5.236 / screen);
          delta += (cos(p.x+p.y) + cos(p.x-p.y)) * 0.075;
        }
        if (grain > 0.0)
          delta += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99,78.23))) * 43758.5) - 0.5) * 0.24;
        // Keep the bolt white against the darker cloud bank and its glow.
        if (depthValue >= 1.0) {
          float sky = luma(rgb);
          if (sky > 0.86) return vec3(1.0);
          if (noirMode == 2) return sky + delta*0.25 > 0.105 ? accent : vec3(0.0);
          return vec3(step(0.21, min(sky,0.19) + delta*0.65));
        }
        if (edge > 0.55) return vec3(0.0);
        if (c.r > 0.36 && c.g < c.r * 0.59 && c.b < c.r * 0.68) return crimson;
        if (noirMode == 3 && ((c.b-c.r > 0.19 && c.g > 0.3) ||
            (c.r-c.b > 0.38 && c.g > 0.52))) return accent;
        if (noirMode == 2) {
          float v = tone + delta * 0.64;
          return v < 0.31 ? vec3(0.0) : v < 0.61 ? accent : vec3(1.0);
        }
        return vec3(step(0.455, tone + delta));
      }
      void main() {
        vec3 c = texture2D(frame, at).rgb;
        vec2 x = vec2(px.x, 0.0), y = vec2(0.0, px.y);
        float d = texture2D(depth, at).r, l = texture2D(depth, at - x).r, r = texture2D(depth, at + x).r,
          u = texture2D(depth, at + y).r, b = texture2D(depth, at - y).r;
        // depth is straight across any flat face, so only real steps and creases remain
        float near = 1.0 - min(d, min(min(l, r), min(u, b)));
        float ink = smoothstep(0.02, 0.05, (abs(l + r - 2.0 * d) + abs(u + b - 2.0 * d)) / max(near, 1e-5)) * line;
        // a lighter line where the colour jumps: frames, bricks, lettering
        float jump = abs(luma(texture2D(frame, at - x).rgb) - luma(texture2D(frame, at + x).rgb))
          + abs(luma(texture2D(frame, at - y).rgb) - luma(texture2D(frame, at + y).rgb));
        if (noirMode != 0) {
          float edge = max(ink, smoothstep(0.36, 0.88, jump) * 0.68);
          gl_FragColor = vec4(printNoir(c, edge, d), 1.0);
          return;
        }
        ink = max(ink, smoothstep(0.35, 0.7, jump) * jumps);
        c = pow(clamp(c * 1.05 / max(1.0, luma(c)), 0.0, 1.0), vec3(1.0 / 2.45)); // a printed page has no deep shadows
        float tone = luma(c), step_ = floor(tone * steps + 0.5) / steps;
        c *= mix(1.0, step_ / max(tone, 0.001), flatten);
        c = mix(vec3(luma(c)), c, sat);
        if (d < 1.0 && dots > 0.5) { // halftone dots in the shade, on the usual 45 degree screen
          vec2 cell = mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / screen;
          float shade = clamp((0.46 - tone) * 2.2, 0.0, 0.65);
          c *= 1.0 - 0.34 * (1.0 - smoothstep(shade * 0.55, shade * 0.55 + 0.12, length(fract(cell) - 0.5)));
        }
        if (!storm && d >= 1.0 && clouds > 0.5) {
          vec4 far = unproject * vec4(at * 2.0 - 1.0, 1.0, 1.0), near_ = unproject * vec4(at * 2.0 - 1.0, -1.0, 1.0);
          c = mix(c, vec3(1.0), cloud(normalize(far.xyz / far.w - near_.xyz / near_.w)) * clamp(luma(c) * 1.3, 0.0, 0.95)); // dim at night
        }
        c = mix(c * paper, vec3(0.07, 0.05, 0.08), ink);
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - 0.5) * grain;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return Object.assign((scene, camera, samples, look = 'comic', style, light) => {
    const u = material.uniforms;
    for (const [k, v] of Object.entries(LOOKS[look])) k === 'paper' ? u.paper.value.set(...v) : u[k].value = v;
    u.storm.value = light === 'storm';
    u.noirMode.value = !style ? 0 : style.steel ? 2 : style.accent ? 3 : 1;
    if (style) {
      u.line.value = 1;
      u.dots.value = Number(style.dots);
      u.grain.value = Number(style.grain);
      u.crimson.value.fromArray(style.red).multiplyScalar(1/255);
      if (style.accent) u.accent.value.fromArray(style.accent).multiplyScalar(1/255);
      // Correct the cast before choosing spot colours, especially at sunset.
      const balance = { night:[7,4.6,2.65], storm:[2.65,2.15,1.5], sunset:[.85,1.18,1.55] };
      u.lightBalance.value.set(...(balance[light] || [1,1,1]));
    }
    u.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    if (target.samples !== samples) { target.samples = samples; target.dispose(); } // rebuilt at the next render
    renderer.getDrawingBufferSize(size);
    if (size.x !== target.width || size.y !== target.height) target.setSize(size.x, size.y);
    const ratio = renderer.getPixelRatio();
    material.uniforms.px.value.set(ratio / size.x, ratio / size.y);
    material.uniforms.screen.value = 5 * ratio;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quad, eye);
  }, { free: () => target.dispose() });
}
