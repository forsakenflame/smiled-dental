/* =========================================================
   Гладкий белый зуб с мягкой аурой, как лента на логотипе (личная страница NaviDent).
   Форма зуба — из tooth.js, аура строится здесь; рисуются одной сценой, поэтому свет,
   оттенки и отсветы у них общие.
   makeAuraTooth(canvas, { path, still }) → { draw(наклон, поворот), resize(), nudge(°), settle() } или null
   ========================================================= */
window.makeAuraTooth = (canvas, opts) => {
  'use strict';
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const VIEW = 1.86, CAM = 6;                 // сколько «мира» видно и откуда смотрим
  const RING = { r: 1.4, pitch: 19, roll: 13, y: 0.36, from: -60, to: 250 };
  const rad = Math.PI / 180;

  const VS = `
    attribute vec3 p; attribute vec3 n; attribute vec3 k;
    uniform mat3 m; uniform vec3 c;
    varying vec3 vn; varying vec3 vp; varying vec3 vk; varying vec3 vo;
    void main() {
      vec3 q = m * p + c; vn = m * n; vp = q; vk = k; vo = p;
      gl_Position = vec4(q.xy / ${VIEW.toFixed(2)} * ${CAM.toFixed(1)}, -q.z * 0.3 * ${CAM.toFixed(1)}, ${CAM.toFixed(1)} - q.z);
    }`;
  // тот же свет и те же оттенки, что у гладкого зуба в tooth.js
  const LIGHT = 'normalize(vec3(-0.5, 0.65, 0.8))';
  const TOOTH = `
    precision highp float;
    varying vec3 vn; varying vec3 vp;
    uniform mat3 ri; uniform vec3 rc; uniform vec2 band; uniform vec3 accent;
    // насколько близко аура: 1 — у самой ленты, 0 — далеко или там, где её нет
    float near(vec3 p, float wide) {
      vec3 a = ri * (p - rc);
      float g = mod(atan(a.z, a.x) * 57.29578 - band.x + 360.0, 360.0) / band.y;
      float on = g < 1.0 ? pow(max(sin(3.14159 * g), 0.0), 0.7) : 0.0;
      return on * exp(-a.y * a.y / wide);
    }
    void main() {
      vec3 n = normalize(vn);
      vec3 v = normalize(vec3(0.0, 0.0, ${CAM.toFixed(1)}) - vp);
      vec3 l = ${LIGHT};
      float lit = dot(n, l) * 0.5 + 0.5;
      vec3 shade = mix(accent, vec3(0.88, 0.93, 0.92), 0.74);
      vec3 col = mix(shade, vec3(1.0), smoothstep(0.05, 0.97, lit));
      float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      col = mix(col, mix(accent, vec3(1.0), 0.74), rim * 0.35);
      float spec = pow(max(dot(n, normalize(l + v)), 0.0), 26.0) * 0.2;
      // мягкий голубой отсвет и тень ауры на эмали
      float glow = near(vp, 0.035);
      col *= mix(vec3(1.0), mix(accent, vec3(1.0), 0.66), glow * 0.42);
      gl_FragColor = vec4(min(col + spec * (1.0 - glow * 0.5), 1.0), 1.0);
    }`;
  // аура — полупрозрачный валик: тает там, где поверхность уходит от взгляда, поэтому края мягкие с любой стороны;
  // к концам и вдаль тоже растворяется. k = (вдоль 0…1, мягкость, плотность)
  const BAND = `
    precision highp float;
    uniform vec3 accent;
    varying vec3 vn; varying vec3 vp; varying vec3 vk;
    void main() {
      vec3 n = normalize(vn), v = normalize(vec3(0.0, 0.0, ${CAM.toFixed(1)}) - vp);
      float nv = dot(n, v);
      if (nv <= 0.0) discard;
      float lit = dot(n, ${LIGHT}) * 0.5 + 0.5;
      float far = smoothstep(0.7, -1.3, vp.z);
      float side = smoothstep(0.35, -1.35, vp.x) * 0.75 + smoothstep(0.7, 1.45, vp.x) * 0.5;   // к бокам глубже, к середине светлее
      vec3 deep = mix(accent, vec3(0.16, 0.47, 0.86), 0.42), light = mix(vec3(0.58, 0.80, 0.98), mix(accent, vec3(0.45, 0.72, 0.97), 0.55), side);
      vec3 col = mix(deep, light, smoothstep(0.30, 1.05, lit) * 0.92);
      col = mix(col, vec3(0.72, 0.88, 0.99), far * 0.4 + (1.0 - smoothstep(0.0, 0.75, nv)) * 0.45);
      float a = pow(smoothstep(0.0, 1.0, nv), vk.y) * smoothstep(0.0, 0.26, vk.x) * smoothstep(1.0, 0.74, vk.x) * vk.z * (1.0 - far * 0.4);
      gl_FragColor = vec4(col * a, a);
    }`;

  /* ---------- Аура: сплюснутый валик, к концам сужается ---------- */
  const strip = (out, r0, y0, half, thin, soft, dens, from, to, segs, ring) => {
    const B = 44 * rad, M = 28, base = out.v.length / 9;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, a = (from + (to - from) * u) * rad, q = ring ? 1 : Math.pow(Math.sin(Math.PI * u), 0.7);
      const w = Math.max(0.002, half * q), h = Math.max(0.002, thin * q), ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j < M; j++) {
        const t = (j / M) * 2 * Math.PI, x = Math.cos(t) * w, z = Math.sin(t) * h;
        let nx = Math.cos(t) / w, nz = Math.sin(t) / h;
        const l = Math.hypot(nx, nz); nx /= l; nz /= l;
        const R = r0 - x * Math.sin(B) + z * Math.cos(B), Y = y0 + x * Math.cos(B) + z * Math.sin(B);
        const NR = -nx * Math.sin(B) + nz * Math.cos(B), NY = nx * Math.cos(B) + nz * Math.sin(B);
        out.v.push(R * ca, Y, R * sa, NR * ca, NY, NR * sa, ring ? 0.5 : u, soft, dens);
        if (i < segs) { const p = base + i * M + j, p2 = base + i * M + (j + 1) % M; out.i.push(p, p + M, p2, p2, p + M, p2 + M); }
      }
    }
  };
  const makeBand = () => {
    const o = { v: [], i: [] };
    strip(o, RING.r - 0.06, 0, 0.25, 0.17, 2.2, 0.26, 0, 360, 160, true);   // дымка — целое кольцо
    strip(o, RING.r - 0.06, 0, 0.142, 0.105, 1.15, 0.97, RING.from, RING.to, 160);         // сама лента
    strip(o, RING.r - 0.29, 0.05, 0.026, 0.02, 1.0, 0.6, 112, 230, 80);                   // две тонкие линии, как на логотипе
    strip(o, RING.r + 0.03, -0.21, 0.026, 0.02, 1.0, 0.6, 94, 158, 60);
    return { v: new Float32Array(o.v), i: new Uint16Array(o.i) };
  };

  const compile = (fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    ['p', 'n', 'k'].forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    const u = {}; ['m', 'c', 'ri', 'rc', 'band', 'accent'].forEach((q) => { u[q] = gl.getUniformLocation(p, q); });
    return { p, u };
  };
  const buffer = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
  const model = window.makeTooth(null, opts.path, { meshOnly: true, relief: 1 });
  let S = null, tint = [0.05, 0.33, 0.61];
  const init = () => {
    const band = makeBand(), t = model;
    S = { tooth: compile(TOOTH), band: compile(BAND), tv: buffer(gl.ARRAY_BUFFER, t.verts), ti: buffer(gl.ELEMENT_ARRAY_BUFFER, t.index), tn: t.index.length,
      bv: buffer(gl.ARRAY_BUFFER, band.v), bi: buffer(gl.ELEMENT_ARRAY_BUFFER, band.i), bn: band.i.length };
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  };
  // матрица поворота по столбцам: Rz · Rx · Ry
  const rot = (x, y, z) => {
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    const a = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy], o = [];
    for (let c = 0; c < 3; c++) { const [X, Y, Z] = a.slice(c * 3, c * 3 + 3); o.push(cz * X - sz * Y, sz * X + cz * Y, Z); }
    return o;
  };
  const flip = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

  let rx = 0, ry = 0, sway = 0, phase = 0, vel = 0, held = false, last = 0, moved = 0, seen = true, raf = 0;
  const paint = () => {
    if (!S || gl.isContextLost()) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const F = gl.FLOAT, ring = rot(RING.pitch * rad, phase * rad, RING.roll * rad);
    gl.useProgram(S.tooth.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.tv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.ti);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttrib3f(2, 0, 0, 0);
    gl.vertexAttribPointer(0, 3, F, false, 24, 0); gl.vertexAttribPointer(1, 3, F, false, 24, 12);
    gl.uniform3f(S.tooth.u.accent, ...tint);
    gl.uniformMatrix3fv(S.tooth.u.m, false, rot(rx * rad, (ry + sway) * rad, 0));
    gl.uniform3f(S.tooth.u.c, 0, 0, 0);
    gl.uniformMatrix3fv(S.tooth.u.ri, false, flip(ring)); gl.uniform3f(S.tooth.u.rc, 0, RING.y, 0); gl.uniform2f(S.tooth.u.band, RING.from, RING.to - RING.from);
    gl.drawElements(gl.TRIANGLES, S.tn, gl.UNSIGNED_SHORT, 0);
    // аура полупрозрачная: зуб закрывает её дальнюю часть, сама она глубину не пишет
    gl.useProgram(S.band.p); gl.enable(gl.BLEND); gl.depthMask(false);
    gl.uniform3f(S.band.u.accent, ...tint); gl.enableVertexAttribArray(2);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.bv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.bi);
    [0, 1, 2].forEach((i) => gl.vertexAttribPointer(i, 3, F, false, 36, i * 12));
    gl.uniformMatrix3fv(S.band.u.m, false, ring); gl.uniform3f(S.band.u.c, 0, RING.y, 0);
    gl.drawElements(gl.TRIANGLES, S.bn, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.BLEND); gl.depthMask(true);
  };
  // аура крутится сама, без остановок: оборот за 9 секунд. Покрутили зуб — летит вместе с ним и плавно
  // возвращается к своей скорости
  const SPEED = 40;                             // градусов в секунду
  const loop = (now) => {
    raf = 0;
    if (!seen) { last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!held) {
      vel += (SPEED - vel) * (1 - Math.exp(-dt * 1.6));
      phase = (phase + vel * dt) % 360;
    }
    sway = Math.sin(now / 2600) * 4;             // зуб чуть поворачивается — свет живёт на эмали
    paint();
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!opts.still && S && seen && !raf) raf = requestAnimationFrame(loop); };
  const api = {
    draw(x, y, accent) { rx = x; ry = y; if (accent) tint = accent; if (!raf) paint(); },
    resize() {
      const size = Math.round(canvas.offsetWidth * 2) || 1;     // всегда вдвое плотнее: на обычном мониторе тонкие линии без «лесенки»
      if (canvas.width !== size) { canvas.width = size; canvas.height = size; }
      paint();
    },
    nudge(deg) {
      const now = performance.now(), dt = Math.max(8, now - moved);
      if (!held) vel = 0;
      held = true; moved = now; phase += deg;
      vel = vel * 0.6 + Math.max(-420, Math.min(420, deg / dt * 1000)) * 0.4;   // скорость пальца — для инерции
      if (!raf) paint();
    },
    settle() { if (held && performance.now() - moved > 120) vel = 0; held = false; if (opts.still) { phase = 0; paint(); } }
  };
  init();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S = null; });
  canvas.addEventListener('webglcontextrestored', () => { init(); paint(); wake(); });
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; wake(); }).observe(canvas);
  wake();
  return api;
};
