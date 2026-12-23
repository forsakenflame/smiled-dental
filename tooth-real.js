/* =========================================================
   Реалистичный зуб с лентой (личная страница NaviDent).
   Модель моляра — img/molar.bin (лепит dental-tools/tooth3d/bake.js, вне сайта),
   лента строится здесь. Свет «студийный»: мягкие лампы отражаются в эмали и в ленте.
   makeRealTooth(canvas, { url, still }) → { draw(наклон, поворот), resize(), nudge(°), settle(), ready }
   ========================================================= */
window.makeRealTooth = (canvas, opts) => {
  'use strict';
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const VIEW = 1.86, CAM = 7;                 // сколько «мира» видно и откуда смотрим
  const RING = { r: 1.4, pitch: 19, roll: 13, y: 0.36, from: -48, to: 236 };
  const rad = Math.PI / 180;

  const VS = `
    attribute vec3 p; attribute vec3 n; attribute vec3 k;
    uniform mat3 m; uniform vec3 c;
    varying vec3 vn; varying vec3 vp; varying vec3 vk; varying vec3 vo;
    void main() {
      vec3 q = m * p + c; vn = m * n; vp = q; vk = k; vo = p;
      gl_Position = vec4(q.xy / ${VIEW.toFixed(2)} * ${CAM.toFixed(1)}, -q.z * 0.3 * ${CAM.toFixed(1)}, ${CAM.toFixed(1)} - q.z);
    }`;
  // студия: белый купол, тёмный низ и бока, большая лампа слева сверху, узкая справа, верхняя панель
  const ENV = `
    float box(vec3 d, vec3 c, vec3 up, vec2 s, float r) {
      float f = dot(d, c); if (f < 0.02) return 0.0;
      vec3 t = normalize(cross(up, c)), b = cross(c, t);
      vec2 u = abs(vec2(dot(d, t), dot(d, b)) / f) - s;
      float e = 0.04 + r * 0.9;
      return (1.0 - smoothstep(-e, e, u.x)) * (1.0 - smoothstep(-e, e, u.y));
    }
    vec3 studio(vec3 d, float r) {
      vec3 c = mix(vec3(0.30, 0.34, 0.40), vec3(0.80, 0.86, 0.94), smoothstep(-0.55 - r, 0.75 + r, d.y));
      c *= mix(0.42, 1.0, smoothstep(-0.35 - r, 0.55 + r, d.z));                 // тёмные «флаги» по бокам: край читается на белом
      float k = 1.0 / (1.0 + r * 1.6);
      c += vec3(1.0, 0.985, 0.96) * 3.4 * k * box(d, normalize(vec3(-0.62, 0.62, 0.66)), vec3(0.0, 1.0, 0.0), vec2(0.34, 0.50), r) * (1.0 - 0.8 * (1.0 - smoothstep(0.0, 0.05 + r, abs(dot(d, normalize(cross(vec3(0.0, 1.0, 0.0), vec3(-0.62, 0.62, 0.66)))) + 0.02))) * step(r, 0.2));
      c += vec3(0.86, 0.93, 1.0) * 2.0 * k * box(d, normalize(vec3(0.93, 0.12, 0.34)), vec3(0.0, 1.0, 0.0), vec2(0.11, 0.9), r);
      c += vec3(1.0) * 1.1 * k * box(d, normalize(vec3(0.25, 0.95, 0.2)), vec3(0.0, 0.0, 1.0), vec2(0.7, 0.25), r);
      return c;
    }
    vec3 tone(vec3 c) {                                   // мягко прижимает светлое, чтобы белое не «выгорало»
      vec3 hi = 0.62 + 0.38 * (1.0 - exp(-(c - 0.62) / 0.38));
      c = mix(c, hi, step(0.62, c));
      return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
    }`;
  const TOOTH = `
    precision highp float;
    varying vec3 vn; varying vec3 vp; varying vec3 vk; varying vec3 vo;
    uniform mat3 ri; uniform vec3 rc; uniform vec2 band;
    ${ENV}
    float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x) {
      vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    // тень ленты: луч к лампе пересекает плоскость кольца
    float ringShade(vec3 p, vec3 l) {
      vec3 a = ri * (p - rc), d = ri * l;
      float t = -a.y / d.y; if (t < 0.0) return 1.0;
      vec3 q = a + d * t;
      float g = mod(atan(q.z, q.x) * 57.29578 - band.x + 360.0, 360.0) / band.y;
      float w = g < 1.0 ? 0.11 * pow(max(sin(3.14159 * g), 0.0), 0.7) : 0.0;
      float soft = 0.06 + t * 0.06;
      return 1.0 - 0.72 * (1.0 - smoothstep(w - soft, w + soft, abs(length(q.xz) - ${(RING.r - 0.06).toFixed(2)}))) * smoothstep(0.0, 0.06, w);
    }
    void main() {
      float ao = vk.x, thick = vk.y, root = vk.z;
      vec3 n = normalize(vn), v = normalize(vec3(0.0, 0.0, ${CAM.toFixed(1)}) - vp);
      // едва заметные неровности эмали и продольные штрихи корня
      float e = 0.02;
      vec3 s1 = vo * mix(vec3(5.0, 13.0, 5.0), vec3(17.0, 3.0, 17.0), root);
      float h0 = noise(s1);
      vec3 bump = vec3(noise(s1 + vec3(e * 9.0, 0, 0)) - h0, noise(s1 + vec3(0, e * 9.0, 0)) - h0, 0.0);
      n = normalize(n - bump * mix(0.10, 0.22, root));
      float nv = max(dot(n, v), 0.0);
      // цвет: эмаль молочно-белая, к шейке теплее, у кончиков бугорков чуть голубоватая и прозрачная
      float y = vo.y;
      vec3 enamel = mix(vec3(0.86, 0.80, 0.69), vec3(0.93, 0.915, 0.87), smoothstep(-0.02, 0.42, y));
      float tip = smoothstep(0.62, 0.96, y) * (1.0 - smoothstep(0.2, 0.55, thick));
      enamel = mix(enamel, vec3(0.80, 0.86, 0.92), tip * 0.55);
      vec3 cement = mix(vec3(0.80, 0.70, 0.55), vec3(0.86, 0.78, 0.65), noise(vo * 4.0));
      vec3 alb = mix(enamel, cement, root * 0.82);
      alb *= 1.0 - 0.10 * (noise(vo * vec3(3.0, 5.0, 3.0)) - 0.5);
      alb = mix(alb, alb * vec3(0.80, 0.69, 0.55), (1.0 - smoothstep(0.28, 0.72, ao)) * step(0.4, y) * 0.75);   // глубина бороздок
      // свет: лампа, мягкий купол, просвечивание
      vec3 l = normalize(vec3(-0.62, 0.62, 0.66));
      float sh = ringShade(vp, l);
      float nl = dot(n, l);
      vec3 wrap = max(vec3(nl) + vec3(0.42, 0.33, 0.27), 0.0) / vec3(1.42, 1.33, 1.27);    // красный проходит глубже — край тени тёплый
      float a2 = mix(ao * ao, ao, 0.55);
      vec3 dif = wrap * wrap * sh * vec3(1.0, 0.985, 0.955) * 1.02;
      dif += mix(vec3(0.15, 0.17, 0.20), vec3(0.36, 0.405, 0.47), n.y * 0.5 + 0.5) * a2;
      dif += vec3(0.62, 0.70, 0.80) * 0.26 * max(dot(n, normalize(vec3(0.93, 0.12, 0.34))), 0.0);
      dif += vec3(1.0, 0.86, 0.70) * 0.16 * pow(1.0 - thick, 2.0) * (0.4 + 0.6 * max(-nl, 0.0));
      // голубой отсвет ленты рядом с ней
      vec3 a = ri * (vp - rc);
      dif += vec3(0.05, 0.24, 0.62) * 0.34 * exp(-a.y * a.y / 0.05) * smoothstep(0.1, 0.8, a.z) * (0.5 + 0.5 * n.z);
      vec3 col = alb * dif * mix(0.6, 1.0, ao);
      // влажный блеск: резкий слой сверху и широкий мягкий под ним
      vec3 r = reflect(-v, n);
      float occ = clamp(ao * 1.5 - 0.2, 0.0, 1.0);
      float fr = 0.045 + 0.955 * pow(1.0 - nv, 5.0);
      col += (studio(r, 0.045) * (fr + 0.05) * 1.0 + studio(r, 0.42) * 0.045) * occ * mix(1.0, 0.45, root) * mix(0.55, 1.0, sh);
      gl_FragColor = vec4(tone(col * 1.05), 1.0);
    }`;
  const BAND = `
    precision highp float;
    varying vec3 vn; varying vec3 vp; varying vec3 vk; varying vec3 vo;
    ${ENV}
    void main() {
      vec3 n = normalize(vn), v = normalize(vec3(0.0, 0.0, ${CAM.toFixed(1)}) - vp);
      float nv = max(dot(n, v), 0.0);
      vec3 r = reflect(-v, n);
      // полированный синий металл под прозрачным лаком
      float s = smoothstep(-1.3, 0.5, vp.x) * (1.0 - 0.55 * smoothstep(0.7, 1.5, vp.x));
      vec3 base = mix(vec3(0.003, 0.022, 0.12), vec3(0.008, 0.115, 0.46), s);
      vec3 f = base + (vec3(0.55, 0.8, 1.0) - base) * pow(1.0 - nv, 5.0) * 0.6;
      vec3 col = base * (0.22 + 0.45 * max(dot(n, normalize(vec3(-0.62, 0.62, 0.66))), 0.0));
      col += studio(r, 0.16) * f * 0.95;
      // в ленте отражается белый зуб
      float toTooth = max(dot(normalize(vec3(-vp.x, 0.0, -vp.z)), r), 0.0);
      col += vec3(0.75, 0.80, 0.86) * f * smoothstep(0.55, 1.0, toTooth) * 0.5;
      col += studio(r, 0.02) * (0.05 + 0.95 * pow(1.0 - nv, 5.0)) * 0.8;
      gl_FragColor = vec4(tone(col), 1.0);
    }`;

  /* ---------- Лента: сечение — сплюснутый овал, к концам сходит в остриё ---------- */
  const strip = (out, r0, y0, half, thin, from, to, segs) => {
    const B = 44 * rad, M = 20, base = out.v.length / 9;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, a = (from + (to - from) * u) * rad;
      const w = Math.max(0.0015, half * Math.pow(Math.sin(Math.PI * u), 0.7)), h = Math.max(0.001, thin * Math.pow(Math.sin(Math.PI * u), 0.45));
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j < M; j++) {
        const t = (j / M) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
        const q = 0.62, x = Math.sign(c) * Math.pow(Math.abs(c), q) * w, z = Math.sign(s) * Math.pow(Math.abs(s), q) * h;
        let nx = Math.sign(c) * Math.pow(Math.abs(c), 2 - q) / w, nz = Math.sign(s) * Math.pow(Math.abs(s), 2 - q) / h;
        const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        // e — вдоль ширины (вверх и внутрь), f — наружу
        const R = r0 - x * Math.sin(B) + z * Math.cos(B), Y = y0 + x * Math.cos(B) + z * Math.sin(B);
        const NR = -nx * Math.sin(B) + nz * Math.cos(B), NY = nx * Math.cos(B) + nz * Math.sin(B);
        out.v.push(R * ca, Y, R * sa, NR * ca, NY, NR * sa, u, x, 0);
        if (i < segs) { const p = base + i * M + j, p2 = base + i * M + (j + 1) % M; out.i.push(p, p + M, p2, p2, p + M, p2 + M); }
      }
    }
  };
  const makeBand = () => {
    const o = { v: [], i: [] };
    strip(o, RING.r - 0.06, 0, 0.108, 0.024, RING.from, RING.to, 180);
    strip(o, RING.r - 0.27, 0.05, 0.017, 0.008, 116, 226, 70);
    strip(o, RING.r + 0.03, -0.17, 0.017, 0.008, 98, 154, 50);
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
    const u = {}; ['m', 'c', 'ri', 'rc', 'band'].forEach((q) => { u[q] = gl.getUniformLocation(p, q); });
    return { p, u };
  };
  const buffer = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
  let model = null, S = null;
  const init = () => {
    const band = makeBand(), t = model;
    S = { tooth: compile(TOOTH), band: compile(BAND), tv: buffer(gl.ARRAY_BUFFER, t.v), ti: buffer(gl.ELEMENT_ARRAY_BUFFER, t.i), tn: t.i.length,
      bv: buffer(gl.ARRAY_BUFFER, band.v), bi: buffer(gl.ELEMENT_ARRAY_BUFFER, band.i), bn: band.i.length };
    [0, 1, 2].forEach((i) => gl.enableVertexAttribArray(i));
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  };
  const parse = (buf) => {
    const d = new DataView(buf), nv = d.getUint32(0, true), nq = d.getUint32(4, true), q = new Uint16Array(buf, 8 + nv * 12, nq * 4), i = new Uint16Array(nq * 6);
    for (let k = 0; k < nq; k++) { const a = q[k * 4], b = q[k * 4 + 1], c = q[k * 4 + 2], e = q[k * 4 + 3]; i.set([a, b, c, a, c, e], k * 6); }
    return { v: new Uint8Array(buf, 8, nv * 12), i };
  };

  // матрица поворота по столбцам: Rz · Rx · Ry
  const rot = (x, y, z) => {
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    const a = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy], o = [];
    for (let c = 0; c < 3; c++) { const [X, Y, Z] = a.slice(c * 3, c * 3 + 3); o.push(cz * X - sz * Y, sz * X + cz * Y, Z); }
    return o;
  };
  const flip = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

  let rx = 0, ry = 0, sway = 0, phase = 0, turn = null, held = false, nextTurn = 0, seen = true, raf = 0;
  const paint = () => {
    if (!S || gl.isContextLost()) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const F = gl.FLOAT, ring = rot(RING.pitch * rad, phase * rad, RING.roll * rad);
    gl.useProgram(S.tooth.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.tv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.ti);
    gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 12, 9);
    gl.uniformMatrix3fv(S.tooth.u.m, false, rot(rx * rad, (ry + sway) * rad, 0).map((q) => q * 1.25));
    gl.uniform3f(S.tooth.u.c, 0, 0, 0);
    gl.uniformMatrix3fv(S.tooth.u.ri, false, flip(ring)); gl.uniform3f(S.tooth.u.rc, 0, RING.y, 0); gl.uniform2f(S.tooth.u.band, RING.from, RING.to - RING.from);
    gl.drawElements(gl.TRIANGLES, S.tn, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(S.band.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.bv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.bi);
    [0, 1, 2].forEach((i) => gl.vertexAttribPointer(i, 3, F, false, 36, i * 12));
    gl.uniformMatrix3fv(S.band.u.m, false, ring); gl.uniform3f(S.band.u.c, 0, RING.y, 0);
    gl.drawElements(gl.TRIANGLES, S.bn, gl.UNSIGNED_SHORT, 0);
  };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const go = (to, ms) => { turn = { from: phase, to, t0: performance.now(), ms }; };
  const loop = (now) => {
    raf = 0;
    if (!seen) return;
    if (!turn && !held && now > nextTurn) go(360, 4200);
    if (turn) {
      const t = Math.min(1, Math.max(0, now - turn.t0) / turn.ms);
      phase = turn.from + (turn.to - turn.from) * ease(t);
      if (t >= 1) { phase = 0; turn = null; nextTurn = now + 7000; }
    }
    sway = Math.sin(now / 2600) * 5;             // зуб чуть поворачивается — блики живут на эмали
    paint();
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!opts.still && S && seen && !raf) raf = requestAnimationFrame(loop); };
  const api = {
    draw(x, y) { rx = x; ry = y; if (!raf) paint(); },
    resize() {
      const size = Math.round(canvas.offsetWidth * 2) || 1;     // всегда вдвое плотнее: на обычном мониторе тонкие линии без «лесенки»
      if (canvas.width !== size) { canvas.width = size; canvas.height = size; }
      paint();
    },
    nudge(deg) { held = true; turn = null; phase += deg; if (!raf) paint(); },
    settle() { held = false; phase %= 360; if (opts.still) { phase = 0; paint(); } else go(phase > 180 ? 360 : phase < -180 ? -360 : 0, 1800); },
    ready: fetch(opts.url).then((r) => { if (!r.ok) throw new Error('molar ' + r.status); return r.arrayBuffer(); }).then((b) => {
      model = parse(b); init(); nextTurn = performance.now() + 2600; api.resize(); wake();
    })
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S = null; });
  canvas.addEventListener('webglcontextrestored', () => { if (model) { init(); paint(); wake(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; wake(); }).observe(canvas);
  return api;
};
