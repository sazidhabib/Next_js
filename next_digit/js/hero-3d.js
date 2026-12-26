/* Futuristic Interactive 3D Hero Engine
 * Primary renderer: Three.js WebGL ES module (CDN)
 * Automatic fallback: Zero-dependency Canvas 2D true 3D perspective projection
 * Supports 4 morphing topologies, pointer damping, scroll parallax, theme sync,
 * IntersectionObserver pausing, and prefers-reduced-motion.
 */

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

function getPalette(theme) {
  if (theme === 'light') {
    return {
      primary: '#cf2027',
      accent: '#15719f',
      neutral: '#424852',
      lineAlpha: 0.16,
      ringAlpha: 0.22,
      nodeAlpha: 0.85
    };
  }
  return {
    primary: '#f24344',
    accent: '#48c6e8',
    neutral: '#9ba3b0',
    lineAlpha: 0.20,
    ringAlpha: 0.26,
    nodeAlpha: 0.90
  };
}

/* Generate deterministic 3D vertex coordinates for all 4 capability topologies */
function buildTopologies(count) {
  const edgeAi = new Float32Array(count * 3);
  const cloudNative = new Float32Array(count * 3);
  const zeroTrust = new Float32Array(count * 3);
  const automation = new Float32Array(count * 3);

  const golden = Math.PI * (3 - Math.sqrt(5));

  // Cluster centers for Cloud Native mesh
  const clusters = [
    [-1.55, 0.75, 0.3],
    [1.45, 0.82, -0.4],
    [-1.1, -0.9, -0.35],
    [1.25, -0.78, 0.55],
    [0.0, 1.35, -0.55],
    [0.0, -0.1, 0.25],
    [0.1, -1.25, 0.3],
    [-0.2, 0.2, -1.25]
  ];

  // Icosahedral shell vertices for Zero-Trust geodesic shield
  const phi = (1 + Math.sqrt(5)) / 2;
  const icoBase = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ].map((v) => {
    const len = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / len, v[1] / len, v[2] / len];
  });

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const i3 = i * 3;

    // 1. Edge AI — Fibonacci neural sphere with outer pulsing synapse shell
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const shell = i % 7 === 0 ? 1.92 : (i % 3 === 0 ? 1.25 : 1.58);
    edgeAi[i3] = Math.cos(theta) * radiusAtY * shell;
    edgeAi[i3 + 1] = y * shell;
    edgeAi[i3 + 2] = Math.sin(theta) * radiusAtY * shell;

    // 2. Cloud Native — Distributed clustered micro-lattices
    const c = clusters[i % clusters.length];
    const localIdx = Math.floor(i / clusters.length);
    const side = 5;
    const lx = ((localIdx % side) - 2) * 0.21;
    const ly = ((Math.floor(localIdx / side) % side) - 2) * 0.21;
    const lz = ((Math.floor(localIdx / (side * side)) % side) - 2) * 0.21;
    cloudNative[i3] = c[0] + lx;
    cloudNative[i3 + 1] = c[1] + ly;
    cloudNative[i3 + 2] = c[2] + lz;

    // 3. Zero-Trust — Concentric geodesic shield bands
    const band = i % 3;
    const a = icoBase[i % icoBase.length];
    const b = icoBase[(i * 7 + 3) % icoBase.length];
    const mix = ((i * 0.6180339) % 1);
    let vx = a[0] * (1 - mix) + b[0] * mix;
    let vy = a[1] * (1 - mix) + b[1] * mix;
    let vz = a[2] * (1 - mix) + b[2] * mix;
    const vLen = Math.hypot(vx, vy, vz) || 1;
    const shieldR = band === 0 ? 1.95 : (band === 1 ? 1.42 : 0.92);
    zeroTrust[i3] = (vx / vLen) * shieldR;
    zeroTrust[i3 + 1] = (vy / vLen) * shieldR;
    zeroTrust[i3 + 2] = (vz / vLen) * shieldR;

    // 4. Automation — Interwoven tilted orbital workflow rings / torus knot
    const p = 2;
    const q = 3;
    const u = t * Math.PI * 2 * (i % 2 === 0 ? 1 : 1.0);
    const ring = i % 3;
    if (ring === 0) {
      const rKnot = 1.25 + 0.52 * Math.cos(q * u);
      automation[i3] = rKnot * Math.cos(p * u);
      automation[i3 + 1] = 0.55 * Math.sin(q * u);
      automation[i3 + 2] = rKnot * Math.sin(p * u);
    } else if (ring === 1) {
      const ang = t * Math.PI * 2;
      const rad = 1.92;
      automation[i3] = Math.cos(ang) * rad;
      automation[i3 + 1] = Math.sin(ang) * rad * 0.48;
      automation[i3 + 2] = Math.sin(ang) * rad * 0.88;
    } else {
      const ang = t * Math.PI * 2;
      const rad = 1.52;
      automation[i3] = Math.cos(ang) * rad * 0.62;
      automation[i3 + 1] = Math.sin(ang) * rad;
      automation[i3 + 2] = Math.cos(ang) * rad * 0.78;
    }
  }

  return {
    'edge-ai': edgeAi,
    'cloud-native': cloudNative,
    'zero-trust': zeroTrust,
    'automation': automation
  };
}

export async function initHero3D(canvas, initialTheme = 'dark') {
  if (!canvas) return null;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = window.innerWidth < 768;
  const nodeCount = isSmall ? 320 : 680;
  const topologies = buildTopologies(nodeCount);

  const state = {
    mode: 'edge-ai',
    theme: initialTheme,
    targetX: 0,
    targetY: 0,
    pointerX: 0,
    pointerY: 0,
    scrollProgress: 0,
    inView: true,
    destroyed: false
  };

  // Pointer & scroll listeners shared by both WebGL and Canvas 2D engines
  const onPointerMove = (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    state.targetX = nx;
    state.targetY = ny;
  };

  const onScroll = () => {
    const h = canvas.parentElement?.offsetHeight || window.innerHeight;
    state.scrollProgress = Math.max(0, Math.min(1, window.scrollY / Math.max(1, h)));
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  const observer = new IntersectionObserver(
    (entries) => {
      state.inView = entries.some((entry) => entry.isIntersecting);
    },
    { threshold: 0.01 }
  );
  observer.observe(canvas);

  // Attempt Three.js WebGL first
  try {
    const THREE = await import(THREE_CDN);
    return startThreeRenderer(THREE, canvas, topologies, nodeCount, state, prefersReduced, observer, onPointerMove, onScroll);
  } catch (_err) {
    // Seamless zero-dependency Canvas 2D 3D-projection fallback
    return startCanvas2DFallback(canvas, topologies, nodeCount, state, prefersReduced, observer, onPointerMove, onScroll);
  }
}

function startThreeRenderer(THREE, canvas, topologies, nodeCount, state, prefersReduced, observer, onPointerMove, onScroll) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  camera.position.set(0, 0, 5.4);

  const root = new THREE.Group();
  scene.add(root);

  // Position 3D core gracefully to the right on desktop
  function applyLayoutOffset() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    root.position.x = w >= 1120 ? 1.85 : 0;
    root.position.y = w >= 1120 ? 0.12 : 0.45;
    const scale = w >= 1120 ? 1.0 : (w >= 768 ? 0.88 : 0.7);
    root.scale.setScalar(scale);
  }
  applyLayoutOffset();

  // Particles geometry
  const currentPositions = new Float32Array(topologies[state.mode]);
  const colors = new Float32Array(nodeCount * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const pointsMat = new THREE.PointsMaterial({
    size: window.innerWidth < 768 ? 0.055 : 0.048,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });
  const points = new THREE.Points(geometry, pointsMat);
  root.add(points);

  // Connecting wireframe filaments between sampled paired nodes
  const linePairCount = Math.min(260, Math.floor(nodeCount / 2));
  const linePositions = new Float32Array(linePairCount * 6);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: '#48c6e8',
    transparent: true,
    opacity: 0.2
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  root.add(lines);

  // Subtle orbital telemetry rings
  const ringGeo1 = new THREE.TorusGeometry(2.38, 0.008, 10, 120);
  const ringMat1 = new THREE.MeshBasicMaterial({ color: '#f24344', transparent: true, opacity: 0.26 });
  const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
  ring1.rotation.x = Math.PI * 0.38;
  root.add(ring1);

  const ringGeo2 = new THREE.TorusGeometry(2.72, 0.006, 8, 120);
  const ringMat2 = new THREE.MeshBasicMaterial({ color: '#48c6e8', transparent: true, opacity: 0.22 });
  const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
  ring2.rotation.x = -Math.PI * 0.28;
  ring2.rotation.y = Math.PI * 0.18;
  root.add(ring2);

  function applyPalette(theme) {
    const pal = getPalette(theme);
    const cPrimary = new THREE.Color(pal.primary);
    const cAccent = new THREE.Color(pal.accent);
    const cNeutral = new THREE.Color(pal.neutral);
    for (let i = 0; i < nodeCount; i++) {
      const pick = i % 5 === 0 ? cPrimary : (i % 3 === 0 ? cAccent : cNeutral);
      colors[i * 3] = pick.r;
      colors[i * 3 + 1] = pick.g;
      colors[i * 3 + 2] = pick.b;
    }
    geometry.attributes.color.needsUpdate = true;
    pointsMat.opacity = pal.nodeAlpha;
    lineMat.color.set(pal.accent);
    lineMat.opacity = pal.lineAlpha;
    ringMat1.color.set(pal.primary);
    ringMat1.opacity = pal.ringAlpha;
    ringMat2.color.set(pal.accent);
    ringMat2.opacity = pal.ringAlpha * 0.85;
  }
  applyPalette(state.theme);

  function updateFilaments() {
    for (let i = 0; i < linePairCount; i++) {
      const a = (i * 2) % nodeCount;
      const b = (a + (i % 5 === 0 ? 13 : 5)) % nodeCount;
      const li = i * 6;
      linePositions[li] = currentPositions[a * 3];
      linePositions[li + 1] = currentPositions[a * 3 + 1];
      linePositions[li + 2] = currentPositions[a * 3 + 2];
      linePositions[li + 3] = currentPositions[b * 3];
      linePositions[li + 4] = currentPositions[b * 3 + 1];
      linePositions[li + 5] = currentPositions[b * 3 + 2];
    }
    lineGeo.attributes.position.needsUpdate = true;
  }
  updateFilaments();

  window.addEventListener('resize', applyLayoutOffset, { passive: true });

  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  function renderFrame(now) {
    if (state.destroyed) return;
    rafId = requestAnimationFrame(renderFrame);
    if (!state.inView) return;

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    const target = topologies[state.mode];
    const lerpSpeed = prefersReduced ? 1 : Math.min(1, dt * 4.5);
    let moved = false;

    for (let i = 0; i < currentPositions.length; i++) {
      const diff = target[i] - currentPositions[i];
      if (Math.abs(diff) > 0.001) {
        currentPositions[i] += diff * lerpSpeed;
        moved = true;
      }
    }
    if (moved) {
      geometry.attributes.position.needsUpdate = true;
      updateFilaments();
    }

    // Damped pointer tracking + subtle scroll camera parallax
    state.pointerX += (state.targetX - state.pointerX) * 0.06;
    state.pointerY += (state.targetY - state.pointerY) * 0.06;

    if (!prefersReduced) {
      root.rotation.y = elapsed * 0.16 + state.pointerX * 0.42 + state.scrollProgress * 0.9;
      root.rotation.x = Math.sin(elapsed * 0.25) * 0.12 + state.pointerY * 0.26 - state.scrollProgress * 0.35;
      ring1.rotation.z = elapsed * 0.18;
      ring2.rotation.z = -elapsed * 0.14;
      camera.position.z = 5.4 + state.scrollProgress * 1.4;
      camera.position.y = -state.scrollProgress * 0.55;
    }

    renderer.render(scene, camera);
  }

  renderer.render(scene, camera);
  if (!prefersReduced) {
    rafId = requestAnimationFrame(renderFrame);
  }

  return {
    engine: 'three-webgl',
    setMode(nextMode) {
      if (!topologies[nextMode]) return;
      state.mode = nextMode;
      if (prefersReduced) {
        const target = topologies[nextMode];
        currentPositions.set(target);
        geometry.attributes.position.needsUpdate = true;
        updateFilaments();
        renderer.render(scene, camera);
      }
    },
    setTheme(theme) {
      state.theme = theme;
      applyPalette(theme);
      if (prefersReduced) renderer.render(scene, camera);
    },
    destroy() {
      state.destroyed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', applyLayoutOffset);
      renderer.dispose();
    }
  };
}

function startCanvas2DFallback(canvas, topologies, nodeCount, state, prefersReduced, observer, onPointerMove, onScroll) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const current = new Float32Array(topologies[state.mode]);
  let width = 1;
  let height = 1;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  let rafId = 0;
  let last = performance.now();
  let t = 0;

  function draw() {
    const pal = getPalette(state.theme);
    ctx.clearRect(0, 0, width, height);

    const cx = width >= 1120 ? width * 0.72 : width * 0.5;
    const cy = width >= 1120 ? height * 0.46 : height * 0.40;
    const scale = Math.min(width, height) * (width >= 1120 ? 0.22 : 0.26);

    const rotY = t * 0.2 + state.pointerX * 0.45 + state.scrollProgress * 0.85;
    const rotX = Math.sin(t * 0.22) * 0.14 + state.pointerY * 0.25;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const projected = [];
    for (let i = 0; i < nodeCount; i++) {
      const x0 = current[i * 3];
      const y0 = current[i * 3 + 1];
      const z0 = current[i * 3 + 2];
      const x1 = x0 * cosY - z0 * sinY;
      const z1 = x0 * sinY + z0 * cosY;
      const y2 = y0 * cosX - z1 * sinX;
      const z2 = y0 * sinX + z1 * cosX;
      const depth = 4.6 + z2;
      const p = 3.2 / Math.max(1.2, depth);
      projected.push({
        x: cx + x1 * scale * p,
        y: cy + y2 * scale * p,
        p,
        z: z2
      });
    }

    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = pal.lineAlpha * 0.9;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < Math.min(180, Math.floor(nodeCount / 2)); i++) {
      const a = projected[(i * 2) % nodeCount];
      const b = projected[((i * 2) + 7) % nodeCount];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    for (let i = 0; i < nodeCount; i++) {
      const pt = projected[i];
      ctx.globalAlpha = Math.max(0.25, Math.min(0.95, 0.55 + pt.z * 0.25));
      ctx.fillStyle = i % 5 === 0 ? pal.primary : (i % 3 === 0 ? pal.accent : pal.neutral);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(1, pt.p * 2.2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (state.destroyed) return;
    rafId = requestAnimationFrame(loop);
    if (!state.inView) return;

    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;

    const target = topologies[state.mode];
    const k = Math.min(1, dt * 4.5);
    for (let i = 0; i < current.length; i++) {
      current[i] += (target[i] - current[i]) * k;
    }

    state.pointerX += (state.targetX - state.pointerX) * 0.06;
    state.pointerY += (state.targetY - state.pointerY) * 0.06;
    draw();
  }

  draw();
  if (!prefersReduced) rafId = requestAnimationFrame(loop);

  return {
    engine: 'canvas-2d-3dproj',
    setMode(nextMode) {
      if (!topologies[nextMode]) return;
      state.mode = nextMode;
      if (prefersReduced) {
        current.set(topologies[nextMode]);
        draw();
      }
    },
    setTheme(theme) {
      state.theme = theme;
      if (prefersReduced) draw();
    },
    destroy() {
      state.destroyed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
    }
  };
}
