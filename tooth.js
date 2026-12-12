/* =========================================================
   Объёмный зуб. Берём плоский контур зуба и «надуваем» его, как подушечку:
   в середине толще, к краям плавно сходит на нет. Из этого один раз строится
   сетка, а рисует её видеокарта (WebGL). Библиотеки не нужны.
   makeTooth(canvas, контур) → { draw(наклон, поворот, [r,g,b]), resize() }
   или null, если WebGL недоступен (тогда остаётся зуб из слоёв).
   ========================================================= */
window.makeTooth = (canvas, path, opts) => {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- Контур: кривые → короткие отрезки ---------- */
  // понимает M, C, c, S, s, Z — этого хватает для контура зуба
  const outline = () => {
    const t = path.match(/[a-z]|-?\d*\.?\d+/gi);
    const pts = [];
    let i = 0, cmd = '', x = 0, y = 0, hx = 0, hy = 0;
    const num = () => +t[i++];
    while (i < t.length) {
      if (/[a-z]/i.test(t[i])) cmd = t[i++];
      if (cmd === 'Z' || cmd === 'z') break;
      if (cmd === 'M') { x = hx = num(); y = hy = num(); cmd = 'C'; continue; }
      const ox = cmd === cmd.toLowerCase() ? x : 0, oy = cmd === cmd.toLowerCase() ? y : 0;
      let x1 = 2 * x - hx, y1 = 2 * y - hy;
      if (cmd === 'C' || cmd === 'c') { x1 = ox + num(); y1 = oy + num(); }
      const x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num();
      for (let k = 0; k < 14; k++) {
        const u = k / 14, v = 1 - u;
        pts.push([v * v * v * x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3, v * v * v * y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3]);
      }
      x = x3; y = y3; hx = x2; hy = y2;
    }
    // середина картинки 200×220 → начало координат, вверх — плюс
    return pts.map(([px, py]) => [(px - 100) / 100, (110 - py) / 100]);
  };

  /* ---------- «Надувание»: высота мыльной плёнки, натянутой на контур ---------- */
  const inflate = () => {
    const poly = outline(), S = 0.02, GX0 = -0.86, GY0 = -1.16, gx = 87, gy = 117;
    const dist = new Float32Array(gx * gy), u = new Float32Array(gx * gy);
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
      const x = GX0 + i * S, y = GY0 + j * S;
      let best = 9, inside = false;
      for (let k = 0, p = poly.length - 1; k < poly.length; p = k++) {
        const [ax, ay] = poly[p], [bx, by] = poly[k];
        const dx = bx - ax, dy = by - ay;
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        best = Math.min(best, (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2);
        if ((ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * dx) inside = !inside;
      }
      dist[j * gx + i] = inside ? -Math.sqrt(best) : Math.sqrt(best);
    }
    const sample = (f, x, y) => {
      const a = clamp((x - GX0) / S, 0, gx - 1.001), b = clamp((y - GY0) / S, 0, gy - 1.001);
      const i = a | 0, j = b | 0, p = a - i, q = b - j, n = j * gx + i;
      return (f[n] * (1 - p) + f[n + 1] * p) * (1 - q) + (f[n + gx] * (1 - p) + f[n + gx + 1] * p) * q;
    };
    // снаружи продолжаем склон с минусом: край выходит ровно по контуру и без вмятин
    const inner = [], edge = [];
    for (let j = 1; j < gy - 1; j++) for (let i = 1; i < gx - 1; i++) {
      const n = j * gx + i, d = dist[n];
      if (d < 0) { inner.push(n); continue; }
      if (d < S * 8) {
        let nx = dist[n + 1] - dist[n - 1], ny = dist[n + gx] - dist[n - gx];
        const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        edge.push([n, GX0 + i * S - (d + S * 1.5) * nx, GY0 + j * S - (d + S * 1.5) * ny, d / (S * 1.5)]);
      }
    }
    for (let it = 0; it < 220; it++) {
      for (const n of inner) u[n] += 1.85 * ((u[n - 1] + u[n + 1] + u[n - gx] + u[n + gx] + S * S) / 4 - u[n]);
      for (const [n, x, y, k] of edge) u[n] = -k * Math.max(0.001, sample(u, x, y));
    }
    for (let n = 0; n < u.length; n++) if (dist[n] >= S * 8) u[n] = -dist[n] * 0.3;
    return (x, y) => sample(u, x, y);
  };

  /* ---------- Сетка (surface nets) ---------- */
  const build = () => {
    const PUFF = 1.75;                                    // насколько сильно надут
    const base = inflate();
    // лёгкий рельеф (opts.relief): два бугорка на коронке, бороздка между ними и едва заметная «шейка».
    // У самого края рельеф сходит на нет, чтобы силуэт не менялся.
    const R = +(opts && opts.relief) || 0;
    const g = (dx, dy, w) => Math.exp(-(dx * dx + dy * dy) / w);
    const relief = (x, y) => 0.02 * (g(x + 0.34, y - 0.6, 0.035) + g(x - 0.34, y - 0.6, 0.035))
      - 0.016 * Math.exp(-(x * x) / 0.012) * clamp((y - 0.2) / 0.25, 0, 1) * clamp((0.95 - y) / 0.15, 0, 1)
      - 0.007 * Math.exp(-((y - 0.02) ** 2) / 0.006) * clamp(1 - Math.abs(x) / 0.75, 0, 1);
    const film = R ? (x, y) => { const b = base(x, y); return b <= 0 ? b : b + R * relief(x, y) * Math.min(1, b / 0.05); } : base;
    const sdf = (x, y, z) => z * z - PUFF * film(x, y);
    const grad = (x, y, z) => {
      const e = 0.03;
      return [-PUFF * (film(x + e, y) - film(x - e, y)) / (2 * e), -PUFF * (film(x, y + e) - film(x, y - e)) / (2 * e), 2 * z];
    };
    const H = 0.034, nx = 46, ny = 64, nz = 34;
    const X0 = -(nx - 1) * H / 2, Y0 = -(ny - 1) * H / 2, Z0 = -(nz - 1) * H / 2;
    const at = (i, j, k) => i + nx * (j + ny * k);
    const f = new Float32Array(nx * ny * nz);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const h = PUFF * film(X0 + i * H, Y0 + j * H);
      for (let k = 0; k < nz; k++) f[at(i, j, k)] = (Z0 + k * H) ** 2 - h;
    }
    const id = new Int32Array(nx * ny * nz).fill(-1);
    const verts = [], index = [];
    let n = 0;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let cx = 0, cy = 0, cz = 0, c = 0;
      const v = (a) => f[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
      for (let a = 0; a < 8; a++) for (let bit = 1; bit < 8; bit <<= 1) {
        if (a & bit) continue;
        const b = a | bit, fa = v(a), fb = v(b);
        if ((fa < 0) === (fb < 0)) continue;
        const t = fa / (fa - fb);
        cx += (a & 1) + (bit === 1 ? t : 0); cy += ((a >> 1) & 1) + (bit === 2 ? t : 0); cz += (a >> 2) + (bit === 4 ? t : 0); c++;
      }
      if (!c) continue;
      let x = X0 + (i + cx / c) * H, y = Y0 + (j + cy / c) * H, z = Z0 + (k + cz / c) * H, g;
      for (let r = 0; r < 4; r++) {                       // подтягиваем точку точно на поверхность
        g = grad(x, y, z);
        const q = clamp(sdf(x, y, z) / (g[0] * g[0] + g[1] * g[1] + g[2] * g[2] + 1e-4), -0.2, 0.2);
        x -= g[0] * q; y -= g[1] * q; z -= g[2] * q;
      }
      g = grad(x, y, z);
      const l = Math.hypot(g[0], g[1], g[2]) || 1;
      verts.push(x, y, z, g[0] / l, g[1] / l, g[2] / l);
      id[at(i, j, k)] = n++;
    }
    const quad = (a, b, c, d, flip) => { if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const inside = f[at(i, j, k)] < 0;
      if (inside !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !inside);
      if (inside !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !inside);
      if (inside !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !inside);
    }
    return { verts: new Float32Array(verts), index: new Uint16Array(index) };
  };

  /* ---------- Рисование ---------- */
  const VS = `
    attribute vec3 p; attribute vec3 n;
    uniform mat3 r; uniform float view;
    varying vec3 vn; varying vec3 vp;
    void main() {
      vec3 q = r * p; vn = r * n; vp = q;
      float cam = 6.0;
      gl_Position = vec4(q.xy / view * cam, -q.z * 0.3 * cam, cam - q.z);
    }`;
  const FS = `
    precision highp float;
    uniform vec3 accent;
    varying vec3 vn; varying vec3 vp;
    void main() {
      vec3 n = normalize(vn);
      vec3 v = normalize(vec3(0.0, 0.0, 6.0) - vp);
      vec3 l = normalize(vec3(-0.5, 0.65, 0.8));
      float lit = dot(n, l) * 0.5 + 0.5;                 // мягкий свет без резкой границы
      vec3 shade = mix(accent, vec3(0.88, 0.93, 0.92), 0.74);  // тень подкрашена цветом клиники
      vec3 col = mix(shade, vec3(1.0), smoothstep(0.05, 0.97, lit));
      float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      col = mix(col, mix(accent, vec3(1.0), 0.74), rim * 0.35);
      float spec = pow(max(dot(n, normalize(l + v)), 0.0), 26.0) * 0.2;   // один мягкий блик
      gl_FragColor = vec4(min(col + spec, 1.0), 1.0);
    }`;

  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  let mesh, loc, args = null;

  const init = () => {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    mesh = mesh || build();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    [['p', 3, 0], ['n', 3, 12]].forEach(([name, size, off]) => {
      const a = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, size, gl.FLOAT, false, 24, off);
    });
    loc = { r: gl.getUniformLocation(prog, 'r'), view: gl.getUniformLocation(prog, 'view'), accent: gl.getUniformLocation(prog, 'accent') };
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);
    return true;
  };
  if (!init()) return null;

  const draw = (rx, ry, accent) => {
    args = [rx, ry, accent];
    if (gl.isContextLost()) return;
    const a = rx * Math.PI / 180, b = ry * Math.PI / 180;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(loc.r, false, [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb]);
    gl.uniform1f(loc.view, 1.42);
    gl.uniform3f(loc.accent, accent[0], accent[1], accent[2]);
    gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
  };
  const resize = () => {
    const size = Math.round(canvas.offsetWidth * Math.min(window.devicePixelRatio || 1, 2.5)) || 1;
    if (canvas.width !== size) { canvas.width = size; canvas.height = size; }
    if (args) draw(...args);
  };
  // телефон может отобрать видеокарту у свёрнутой вкладки — восстанавливаем картинку
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { if (init() && args) draw(...args); });
  return { draw, resize };
};
