/* TMLN — spatial preview (Three.js) + AR placement preview (model-viewer).
   Both load lazily when their section approaches the viewport. */
const T = window.TMLN || {};
const stage = document.getElementById('spatial-stage');
const arStage = document.getElementById('ar-stage');

function whenNear(el, fn) {
  if (!el) return;
  if (!('IntersectionObserver' in window)) { fn(); return; }
  const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '400px 0px' });
  io.observe(el);
}

// =============== Spatial preview =================
whenNear(stage, async () => {
  if (!T.hasWebGL) return;
  const THREE = await import('three');
  const { OrbitControls } = await import('../vendor/OrbitControls.js');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07060c, 0.028);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 100);
  const HOME = new THREE.Vector3(3.9, 2.1, 4.6), TARGET = new THREE.Vector3(-0.3, 1.0, -0.6);
  camera.position.copy(HOME);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(TARGET);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.enableZoom = false;            // no wheel-trap: zoom via buttons / keys / pinch below
  controls.enablePan = false;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.autoRotate = !T.reduced(); controls.autoRotateSpeed = 0.6;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };

  // ---- Illustrative "memory room" built from soft splat-like points ----
  const pts = [], cols = [], sizes = [];
  const C = (hex) => new THREE.Color(hex);
  const push = (x, y, z, col, s = 1, jitter = 0.02) => {
    pts.push(x + (Math.random() - .5) * jitter, y + (Math.random() - .5) * jitter, z + (Math.random() - .5) * jitter);
    const c = col.clone().offsetHSL((Math.random() - .5) * .03, 0, (Math.random() - .5) * .08);
    cols.push(c.r, c.g, c.b); sizes.push(s * (0.6 + Math.random() * 0.8));
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const W = 4, D = 4, H = 2.8;
  // floor (warm wood tones)
  for (let i = 0; i < 16000; i++) { const x = rand(-W, W), z = rand(-D, D); const plank = Math.floor((x + W) * 2.2) % 2; push(x, 0, z, C(plank ? 0x9a6a48 : 0x84593c), 1.0, 0.01); }
  // back wall + left wall
  for (let i = 0; i < 14000; i++) { push(rand(-W, W), rand(0, H), -D, C(0xb3a9c4), 1.0, 0.01); }
  for (let i = 0; i < 12000; i++) { push(-W, rand(0, H), rand(-D, D), C(0x9f96b6), 1.0, 0.01); }
  // window on the back wall — bright, glowing
  for (let i = 0; i < 2600; i++) { const x = rand(0.4, 2.6), y = rand(0.9, 2.3); push(x, y, -D + 0.02, C(0xffe3b0), 1.6, 0.005); }
  // light shaft on the floor
  for (let i = 0; i < 2200; i++) { const t = Math.random(); const x = rand(0.4, 2.6) - t * 1.2, z = -D + t * 4.2; push(x, 0.01, z, C(0xffd79a), 1.3, 0.02); }
  // table
  for (let i = 0; i < 2600; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.9; push(Math.cos(a) * r - 0.4, 0.78, Math.sin(a) * r + 0.2, C(0x3a2a20), 1.1, 0.01); }
  for (let i = 0; i < 500; i++) { push(-0.4 + rand(-.06, .06), rand(0, .78), 0.2 + rand(-.06, .06), C(0x2a1f18), 1); }
  // lamp glow on table
  for (let i = 0; i < 900; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(Math.pow(Math.random(), 2) * 0.35); push(-0.6 + v.x, 1.15 + v.y, 0.0 + v.z, C(0xffc78a), 1.8, 0); }
  // armchair
  for (let i = 0; i < 2400; i++) { push(rand(1.4, 2.4), rand(0.3, 0.5), rand(0.6, 1.6), C(0x4b3f6e), 1.2); }
  for (let i = 0; i < 1600; i++) { push(rand(1.4, 2.4), rand(0.5, 1.3), rand(1.45, 1.65), C(0x42385f), 1.2); }
  // plant
  for (let i = 0; i < 1400; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(0.1, 0.55)); push(-3.2 + v.x, 1.1 + Math.abs(v.y) * 1.2, -3.2 + v.z, C(0x3f7a4a), 1.2); }
  for (let i = 0; i < 400; i++) { push(-3.2 + rand(-.2, .2), rand(0, .5), -3.2 + rand(-.2, .2), C(0xb07a50), 1.1); }
  // floating memory motes
  for (let i = 0; i < 700; i++) { push(rand(-W, W), rand(0.2, H), rand(-D, D), C(0xb9a8ff), 0.9, 0); }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uReveal: { value: 0 } },
    vertexShader: `
      attribute float size; varying vec3 vColor; varying float vFade;
      uniform float uTime; uniform float uPx; uniform float uReveal;
      void main(){
        vColor = color;
        vec3 p = position;
        // reveal sweeps outward from the centre, like a scene resolving
        float d = length(p.xz);
        vFade = smoothstep(uReveal*7.0, uReveal*7.0 - 1.2, d);
        p.y += sin(uTime*0.6 + p.x*2.0 + p.z*1.7) * 0.004;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = size * uPx * 44.0 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vFade;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float r2 = dot(c,c);
        if (r2 > 0.25) discard;
        float g = exp(-r2 * 9.0);          // gaussian falloff, splat-like
        gl_FragColor = vec4(vColor * g * 0.62 * vFade, g * vFade);
      }`,
  });
  const cloud = new THREE.Points(geo, mat);
  scene.add(cloud);

  // ---- sizing + render loop (only while visible) ----
  function size() {
    const r = stage.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
  }
  size(); window.addEventListener('resize', size);

  let visible = true, raf = 0;
  const clock = new THREE.Clock();
  function tick() {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = clock.getDelta();
    mat.uniforms.uTime.value += T.reduced() ? 0 : dt;
    mat.uniforms.uReveal.value = Math.min(1, mat.uniforms.uReveal.value + (T.reduced() ? 1 : dt * 0.45));
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }
  const go = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(tick); } };
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) go(); }).observe(stage);
  document.addEventListener('visibilitychange', go);

  // ---- controls ----
  const dolly = (f) => {
    const off = camera.position.clone().sub(controls.target);
    const len = THREE.MathUtils.clamp(off.length() * f, 2.2, 12);
    camera.position.copy(controls.target).add(off.setLength(len));
  };
  const rotBtn = document.querySelector('[data-sp="rotate"]');
  const syncRot = () => rotBtn && rotBtn.setAttribute('aria-pressed', String(controls.autoRotate));
  syncRot();
  document.querySelectorAll('[data-sp]').forEach((b) => b.addEventListener('click', () => {
    const a = b.getAttribute('data-sp');
    if (a === 'zoom-in') dolly(0.82);
    if (a === 'zoom-out') dolly(1.22);
    if (a === 'rotate') { controls.autoRotate = !controls.autoRotate; syncRot(); }
    if (a === 'reset') { camera.position.copy(HOME); controls.target.copy(TARGET); controls.update(); }
    go();
  }));
  stage.addEventListener('keydown', (e) => {
    const k = e.key; let used = true;
    const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if (k === 'ArrowLeft') sph.theta -= 0.12;
    else if (k === 'ArrowRight') sph.theta += 0.12;
    else if (k === 'ArrowUp') sph.phi = Math.max(0.25, sph.phi - 0.08);
    else if (k === 'ArrowDown') sph.phi = Math.min(Math.PI / 2 - 0.04, sph.phi + 0.08);
    else if (k === '+' || k === '=') { dolly(0.85); used = true; }
    else if (k === '-' || k === '_') { dolly(1.18); used = true; }
    else if (k === '0' || k === 'Home') { camera.position.copy(HOME); controls.target.copy(TARGET); }
    else used = false;
    if (used) {
      e.preventDefault();
      if (k.startsWith('Arrow')) camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
      controls.autoRotate = false; syncRot(); go();
    }
  });
  document.addEventListener('tmln:motion', () => { controls.autoRotate = !T.reduced(); syncRot(); go(); });
});

// =============== AR placement preview =================
whenNear(arStage, () => {
  const status = document.getElementById('ar-status');
  const s = document.createElement('script');
  s.type = 'module'; s.src = 'vendor/model-viewer.min.js';
  s.onerror = () => { status.textContent = 'The 3D viewer could not load.'; };
  document.head.appendChild(s);

  const mv = document.createElement('model-viewer');
  mv.setAttribute('src', 'assets/models/tmln-portal-ring-sample.glb');
  // ios-src omitted on purpose: model-viewer generates a USDZ for AR Quick Look on the fly.
  mv.setAttribute('alt', 'Sample 3D object: the TMLN portal ring, a glowing violet ring on a dark base');
  mv.setAttribute('ar', '');
  mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
  mv.setAttribute('ar-placement', 'floor');
  mv.setAttribute('camera-controls', '');
  mv.setAttribute('touch-action', 'pan-y');
  mv.setAttribute('shadow-intensity', '1');
  mv.setAttribute('exposure', '1.1');
  mv.setAttribute('camera-orbit', '30deg 75deg 1.2m');
  if (!(T.reduced && T.reduced())) mv.setAttribute('auto-rotate', '');
  mv.setAttribute('interaction-prompt', 'none');
  const btn = document.createElement('button');
  btn.slot = 'ar-button'; btn.className = 'btn btn--primary ar-launch'; btn.textContent = 'View in your space';
  mv.appendChild(btn);
  arStage.appendChild(mv);

  const report = () => {
    if (mv.canActivateAR) status.innerHTML = '<span class="status status--available">AR ready</span> This device supports AR. Tap <strong>View in your space</strong> to place the object on your floor.';
    else status.innerHTML = '<span class="status status--concept">3D only</span> AR placement isn’t available on this device or browser. You can still rotate and zoom the object here.';
  };
  mv.addEventListener('load', report);
  mv.addEventListener('ar-status', (e) => {
    if (e.detail.status === 'failed') status.textContent = 'AR couldn’t start on this device. The 3D view still works.';
  });
  mv.addEventListener('error', () => { status.textContent = 'The sample model failed to load.'; });
});
