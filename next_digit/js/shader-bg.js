/* Full-Viewport WebGL Liquid Shader Background (Three.js GLSL fBM Plasma)
 * Obsidian void with organic crimson (#f24344) & electric-cyan (#48c6e8) veins.
 * Reacts softly to pointer movement, scroll progress, and Dark/Light theme.
 * Gracefully degrades to a CSS radial canvas if WebGL is unavailable.
 */

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float u_time;
  uniform vec2 u_res;
  uniform vec2 u_mouse;
  uniform float u_scroll;
  uniform float u_light;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
    vec2 m = (u_mouse - 0.5) * 0.45;
    float t = u_time * 0.14;

    vec2 p = uv * 1.38 + vec2(t * 0.25, u_scroll * 0.95) + m * 0.35;
    float q = fbm(p + vec2(t * 1.1, -t * 0.75));
    float r = fbm(p + 1.9 * q + vec2(1.7 - t * 0.55, 9.2 + t * 0.4));

    float vein1 = smoothstep(0.40, 0.86, r);
    float vein2 = smoothstep(0.46, 0.90, fbm(p * 1.3 - r * 1.45 + t * 0.35));

    // Dark midnight-blue palette matching nextdigit.dev (#0b0d10 + #4f9fff / #7b61ff / #06b6d4)
    vec3 darkBase = vec3(0.039, 0.047, 0.068);
    vec3 blueIndigo = vec3(0.32, 0.50, 1.0);
    vec3 cyanViolet = vec3(0.08, 0.74, 0.90);
    vec3 darkCol = darkBase + blueIndigo * vein1 * 0.34 + cyanViolet * vein2 * 0.24;

    // Light crisp palette matching #f5f8ff
    vec3 lightBase = vec3(0.96, 0.973, 1.0);
    vec3 lightBlue = vec3(0.82, 0.88, 1.0);
    vec3 lightCyan = vec3(0.80, 0.93, 0.98);
    vec3 lightCol = mix(lightBase, lightBlue, vein1 * 0.32);
    lightCol = mix(lightCol, lightCyan, vein2 * 0.26);

    vec3 col = mix(darkCol, lightCol, u_light);

    // Subtle edge vignette
    float dist = length(uv);
    float vig = smoothstep(1.65, 0.25, dist);
    col = mix(mix(vec3(0.02, 0.02, 0.025), lightBase, u_light), col, mix(0.68, 1.0, vig));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export async function initShaderBg(canvas, initialTheme = 'dark') {
  if (!canvas) return null;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = {
    theme: initialTheme,
    mouseX: 0.5,
    mouseY: 0.5,
    targetX: 0.5,
    targetY: 0.5,
    scroll: 0,
    visible: true,
    destroyed: false
  };

  let THREE;
  try {
    THREE = await import(THREE_CDN);
  } catch (_err) {
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'low-power'
    });
  } catch (_err) {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.65));

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const uniforms = {
    u_time: { value: 0 },
    u_res: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
    u_scroll: { value: 0 },
    u_light: { value: initialTheme === 'light' ? 1.0 : 0.0 }
  };

  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, depthWrite: false })
  );
  scene.add(quad);

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    uniforms.u_res.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  }
  resize();

  const onMove = (e) => {
    state.targetX = e.clientX / Math.max(1, window.innerWidth);
    state.targetY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
  };
  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    state.scroll = window.scrollY / max;
  };
  const onVis = () => {
    state.visible = !document.hidden;
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVis);

  let rafId = 0;
  let last = performance.now();

  function frame(now) {
    if (state.destroyed) return;
    rafId = requestAnimationFrame(frame);
    if (!state.visible) return;
    if (now - last < 33) return;

    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    uniforms.u_time.value += dt;
    state.mouseX += (state.targetX - state.mouseX) * 0.05;
    state.mouseY += (state.targetY - state.mouseY) * 0.05;
    uniforms.u_mouse.value.set(state.mouseX, state.mouseY);
    uniforms.u_scroll.value += (state.scroll - uniforms.u_scroll.value) * 0.08;
    const targetLight = state.theme === 'light' ? 1.0 : 0.0;
    uniforms.u_light.value += (targetLight - uniforms.u_light.value) * 0.1;

    renderer.render(scene, camera);
  }

  renderer.render(scene, camera);
  if (!prefersReduced) {
    rafId = requestAnimationFrame(frame);
  }

  return {
    setTheme(nextTheme) {
      state.theme = nextTheme;
      uniforms.u_light.value = nextTheme === 'light' ? 1.0 : 0.0;
      if (prefersReduced) renderer.render(scene, camera);
    },
    destroy() {
      state.destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      renderer.dispose();
    }
  };
}
