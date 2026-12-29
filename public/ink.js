// The comic look: draws the finished 3D frame again with ink outlines, flat tone steps and halftone shadows.
function inkPass(THREE, renderer) {
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
  const material = new THREE.ShaderMaterial({
    uniforms: { frame: { value: target.texture }, depth: { value: target.depthTexture }, px: { value: new THREE.Vector2() }, screen: { value: 5 } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D frame, depth; uniform vec2 px; uniform float screen; varying vec2 at;
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main() {
        vec3 c = texture2D(frame, at).rgb;
        vec2 x = vec2(px.x, 0.0), y = vec2(0.0, px.y);
        float d = texture2D(depth, at).r, l = texture2D(depth, at - x).r, r = texture2D(depth, at + x).r,
          u = texture2D(depth, at + y).r, b = texture2D(depth, at - y).r;
        // depth is straight across any flat face, so only real steps and creases remain
        float near = 1.0 - min(d, min(min(l, r), min(u, b)));
        float ink = smoothstep(0.02, 0.05, (abs(l + r - 2.0 * d) + abs(u + b - 2.0 * d)) / max(near, 1e-5));
        // a lighter line where the colour jumps: frames, bricks, lettering
        float jump = abs(luma(texture2D(frame, at - x).rgb) - luma(texture2D(frame, at + x).rgb))
          + abs(luma(texture2D(frame, at - y).rgb) - luma(texture2D(frame, at + y).rgb));
        ink = max(ink, smoothstep(0.35, 0.7, jump) * 0.55);
        c = pow(clamp(c * 1.05 / max(1.0, luma(c)), 0.0, 1.0), vec3(1.0 / 2.45)); // a printed page has no deep shadows
        float tone = luma(c), step_ = floor(tone * 5.0 + 0.5) / 5.0;
        c *= mix(1.0, step_ / max(tone, 0.001), 0.55);
        c = mix(vec3(luma(c)), c, 1.25);
        if (d < 1.0) { // halftone dots in the shade, on the usual 45 degree screen
          vec2 cell = mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / screen;
          float shade = clamp((0.46 - tone) * 2.2, 0.0, 0.65);
          c *= 1.0 - 0.34 * (1.0 - smoothstep(shade * 0.55, shade * 0.55 + 0.12, length(fract(cell) - 0.5)));
        }
        c = mix(c * vec3(1.0, 0.975, 0.92), vec3(0.07, 0.05, 0.08), ink);
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return (scene, camera, samples) => {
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
  };
}
