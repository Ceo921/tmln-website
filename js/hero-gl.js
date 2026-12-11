/* TMLN — hero portal: fullscreen shader-distorted portal ring + particle tunnel.
   Raw WebGL (no library) so the first screen stays light. */
(function () {
  'use strict';
  var T = window.TMLN || {};
  var canvas = document.getElementById('hero-gl');
  if (!canvas || !T.hasWebGL) return;
  var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { document.documentElement.classList.add('no-webgl'); return; }

  var isMobile = Math.min(screen.width, screen.height) < 700;
  var DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
  var N = isMobile ? 900 : 2200;

  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); }
    return s;
  }
  function prog(vs, fs) {
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.warn(gl.getProgramInfoLog(p));
    return p;
  }

  // ---------- portal (fullscreen) ----------
  var portalFS = [
    'precision highp float;',
    'uniform vec2 uRes; uniform float uTime; uniform vec2 uPtr; uniform float uWarp; uniform float uScroll;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }',
    'float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return v; }',
    'void main(){',
    '  vec2 uv = (gl_FragCoord.xy - 0.5*uRes) / min(uRes.x, uRes.y);',
    '  uv -= uPtr * 0.06;',
    '  float t = uTime * 0.12;',
    '  float r = length(uv); float a = atan(uv.y, uv.x);',
    // shader distortion: domain-warped noise bends the ring
    '  vec2 q = vec2(fbm(uv*2.2 + t), fbm(uv*2.2 - t + 4.0));',
    '  float d = fbm(uv*3.0 + q*1.6 + vec2(t*1.4, -t));',
    '  float R = mix(0.34, 2.2, smoothstep(0.0, 1.0, uWarp)) + uScroll*0.25;',
    '  float ring = R + (d-0.5)*0.12;',
    '  float edge = abs(r - ring);',
    '  float glow = 0.012/ (edge*edge*6.0 + 0.004);',
    '  float halo = exp(-edge*7.0) * 0.55;',
    '  vec3 violet = vec3(0.56,0.42,1.0), cyan = vec3(0.37,0.88,1.0), rose = vec3(1.0,0.48,0.78);',
    '  float hue = 0.5 + 0.5*sin(a*2.0 + t*3.0 + d*4.0);',
    '  vec3 col = mix(violet, cyan, hue); col = mix(col, rose, smoothstep(0.65,1.0,d));',
    '  vec3 c = col * (glow*0.06 + halo);',
    // interior of the portal: deep swirling nebula
    '  float inside = smoothstep(ring, ring-0.25, r);',
    '  float swirl = fbm(vec2(a*1.5 + t*2.0 + r*3.0, r*4.0 - t*3.0));',
    '  c += inside * (vec3(0.10,0.07,0.22) + col*0.18*swirl) * (0.6 + 0.4*uWarp);',
    // outer nebula
    '  c += vec3(0.05,0.035,0.09) * fbm(uv*1.4 - t*0.5) * (1.0 - inside);',
    '  c *= 1.0 - smoothstep(0.9, 1.9, r) * 0.6;',
    '  c += hash(gl_FragCoord.xy + uTime) * 0.015;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');
  var quadVS = 'attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }';
  var P1 = prog(quadVS, portalFS);
  var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  // ---------- particle tunnel ----------
  var ptsVS = [
    'attribute vec3 a; attribute float s;',
    'uniform float uTime; uniform float uSpeed; uniform vec2 uPtr; uniform float uAspect; uniform float uDpr; uniform float uWarp;',
    'varying float vA;',
    'void main(){',
    '  float z = mod(a.z - uTime*uSpeed, 20.0);',  // 0 (near) .. 20 (far)
    '  float ang = a.x + uTime*0.03;',
    '  float rad = a.y;',
    '  vec3 pos = vec3(cos(ang)*rad, sin(ang)*rad, z);',
    '  pos.xy -= uPtr * vec2(0.6, -0.6) * (1.0 - z/20.0);',
    '  float persp = 1.0 / max(pos.z, 0.05);',
    '  vec2 sc = pos.xy * persp * 0.9; sc.x /= uAspect;',
    '  gl_Position = vec4(sc, 0.0, 1.0);',
    '  float near = 1.0 - z/20.0;',
    '  gl_PointSize = s * uDpr * (1.0 + near*3.0 + uWarp*near*6.0);',
    '  vA = smoothstep(0.0, 0.35, near) * smoothstep(1.0, 0.85, near) * (0.35 + 0.65*s/3.0);',
    '}'
  ].join('\n');
  var ptsFS = [
    'precision mediump float; varying float vA;',
    'void main(){ vec2 c = gl_PointCoord - 0.5; float d = dot(c,c); if(d>0.25) discard;',
    '  float g = exp(-d*14.0); gl_FragColor = vec4(vec3(0.85,0.82,1.0)*g*vA, g*vA); }'
  ].join('\n');
  var P2 = prog(ptsVS, ptsFS);
  var data = new Float32Array(N * 4);
  for (var i = 0; i < N; i++) {
    data[i * 4] = Math.random() * Math.PI * 2;
    data[i * 4 + 1] = 0.6 + Math.pow(Math.random(), 0.6) * 3.4;
    data[i * 4 + 2] = Math.random() * 20;
    data[i * 4 + 3] = 0.6 + Math.random() * 2.4;
  }
  var pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

  var U1 = { res: gl.getUniformLocation(P1, 'uRes'), time: gl.getUniformLocation(P1, 'uTime'), ptr: gl.getUniformLocation(P1, 'uPtr'), warp: gl.getUniformLocation(P1, 'uWarp'), scroll: gl.getUniformLocation(P1, 'uScroll') };
  var U2 = { time: gl.getUniformLocation(P2, 'uTime'), speed: gl.getUniformLocation(P2, 'uSpeed'), ptr: gl.getUniformLocation(P2, 'uPtr'), aspect: gl.getUniformLocation(P2, 'uAspect'), dpr: gl.getUniformLocation(P2, 'uDpr'), warp: gl.getUniformLocation(P2, 'uWarp') };
  var A1 = gl.getAttribLocation(P1, 'p'), A2a = gl.getAttribLocation(P2, 'a'), A2s = gl.getAttribLocation(P2, 's');

  // ---------- state ----------
  var entered = document.documentElement.classList.contains('entered');
  var warp = 0, warpTarget = 0, ptime = 0, last = performance.now(), visible = true, running = false;
  var w = 0, h = 0;
  function resize() {
    var r = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width * DPR)); h = Math.max(1, Math.round(r.height * DPR));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    if (T.reduced && T.reduced()) draw(0);
  }
  window.addEventListener('resize', resize);

  document.addEventListener('tmln:enter', function (e) {
    if (e.detail && e.detail.skip) return;
    warpTarget = 1;
    setTimeout(function () { warpTarget = 0; }, 900); // pass through, ring settles behind the content
  });

  function draw(dt) {
    var reduced = T.reduced && T.reduced();
    warp += (warpTarget - warp) * Math.min(1, dt * (warpTarget > warp ? 3.2 : 1.6));
    var speed = 0.35 + warp * 9.0;
    if (!reduced) ptime += dt;
    var sc = Math.min(1, (T.scroll || 0) / Math.max(1, window.innerHeight));
    var p = T.pointer || { x: 0, y: 0 };

    gl.disable(gl.BLEND);
    gl.useProgram(P1);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(A1); gl.vertexAttribPointer(A1, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(U1.res, w, h); gl.uniform1f(U1.time, ptime + 10.0); gl.uniform2f(U1.ptr, p.x, p.y);
    gl.uniform1f(U1.warp, warp); gl.uniform1f(U1.scroll, sc);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(A1);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(P2);
    gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
    gl.enableVertexAttribArray(A2a); gl.vertexAttribPointer(A2a, 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(A2s); gl.vertexAttribPointer(A2s, 1, gl.FLOAT, false, 16, 12);
    gl.uniform1f(U2.time, ptime); gl.uniform1f(U2.speed, speed); gl.uniform2f(U2.ptr, p.x, p.y);
    gl.uniform1f(U2.aspect, w / h); gl.uniform1f(U2.dpr, DPR); gl.uniform1f(U2.warp, warp);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.disableVertexAttribArray(A2a); gl.disableVertexAttribArray(A2s);
  }

  function loop(now) {
    if (!visible || document.hidden) { running = false; return; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    draw(dt);
    if (T.reduced && T.reduced() && Math.abs(warp - warpTarget) < 0.001) { running = false; return; }
    requestAnimationFrame(loop);
  }
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  document.addEventListener('tmln:motion', start);
  window.addEventListener('pointermove', function () { if (T.reduced && T.reduced()) { draw(0); } }, { passive: true });

  resize(); draw(0.016); start();
})();
