// Крупный босс-машина (робот Бодряка) и предметы арены. Всё рисуется кодом, лениво, с кэшем.
// Свет слева сверху, контур INK, металл — палитры-лесенки с дизерингом BAYER.
const { Bodryak, Prop } = (() => {
  // ---------- Мастерская: палитры и объёмные примитивы ----------
  const R = {
    copper: ['#2e1018', '#5c2022', '#8e3c26', '#bc6032', '#de8c46', '#f6bc74', '#ffeabc'],
    sick: ['#241420', '#4a2428', '#6e3e30', '#94603c', '#b4884e', '#d2b070', '#eedca4'],
    hot: ['#5a0c18', '#a41818', '#dc3418', '#ff6420', '#ff9c2c', '#ffd450', '#fffbd0'],
    steel: ['#171724', '#2c2e44', '#484e6a', '#6c7494', '#9aa4be', '#cad2e2', '#ffffff'],
    iron: ['#100f1a', '#1e1d2e', '#30314a', '#484b68', '#686e8e', '#969db8'],
    brass: ['#3a2010', '#6c4214', '#a26c1c', '#d29c2c', '#f2ca48', '#ffea90', '#fffbe0'],
    red: ['#3c0818', '#780f26', '#b41c30', '#e43a40', '#ff7468', '#ffc8b8'],
    lime: ['#16380c', '#2c6410', '#549a14', '#8ccc18', '#bcf02c', '#e6ff70', '#fbffd8'],
    dimlime: ['#142c1c', '#264c26', '#44722e', '#6c9a38', '#94be50', '#bcd87c', '#e0eeb8'],
    violet: ['#180a34', '#321460', '#54249a', '#7e3cd0', '#a868f0', '#d0a4ff', '#f4e4ff'],
    wood: ['#2e160e', '#542c16', '#7e4822', '#a86a34', '#cc9250', '#eabc7c'],
    glass: ['#0e241c', '#17402c', '#22603e', '#368856', '#62b47c', '#c0f0cc'],
    paper: ['#7c7a94', '#a8a8c0', '#d0d2e2', '#eceef6', '#ffffff'],
    skin: ['#6e3426', '#a85c40', '#d88c64', '#f6bc92', '#ffe0c0'],
    pickle: ['#143010', '#24541a', '#3e7e24', '#62a832', '#98d050', '#d4f48c'],
    blue: ['#101c40', '#1c3470', '#2c58a8', '#4488dc', '#7cbcf8', '#c8e8ff'],
    amber: ['#5a2408', '#96480c', '#d07c14', '#f4ac28', '#ffd860', '#fff4b4'],
    cork: ['#4a2814', '#7c4a24', '#b07c44', '#d4a468', '#f0cc98'],
  };
  const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // Цвет из лесенки: k 0..1; дизеринг только возле границы тонов, чтобы не рябило.
  const tone = (m, k, x, y) => {
    if (typeof m === 'function') return m(x, y, k);
    const v = cl(k) * (m.length - 1), i = Math.floor(v), f = cl((v - i - .5) * 2.7 + .5);
    return m[Math.min(m.length - 1, f > bay(x, y) ? i + 1 : i)];
  };
  const LX = -.52, LY = -.6, LZ = .61;
  const lit = (nx, ny) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), d = nx * LX + ny * LY + nz * LZ; return cl(.2 + Math.max(0, d) * .62 + (d > .93 ? (d - .93) * 3.4 : 0) + (nx > .8 ? (nx - .8) * .9 : 0)); };
  // Отдельный слой со своим контуром: так части машины читаются друг на друге.
  const lay = (g, fn, line = INK) => { const q = new Px(g.w, g.h); fn(q); if (line) q.outline(line); for (let i = 0; i < q.d.length; i++) if (q.d[i]) g.d[i] = q.d[i]; return g; };
  const ball = (g, cx, cy, rx, ry, m, gain = 0) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v <= 1) g.p(x, y, tone(m, lit(u * .96, v * .96) + gain, x, y)); } return g; };
  // Тело вращения с вертикальной осью: wf(y) — полуширина.
  const lathe = (g, cx, y0, y1, wf, m, gain = 0) => { for (let y = Math.round(y0); y <= y1; y++) { const w = wf(y); if (!(w > 0)) continue; const sl = cl((wf(y - 1.5) - wf(y + 1.5)) / 3, -2, 2) || 0, n = Math.hypot(1, sl); for (let x = Math.ceil(cx - w); x <= cx + w; x++) { const u = (x - cx) / w; g.p(x, y, tone(m, lit(u * .97 / n, sl / n) + gain, x, y)); } } return g; };
  const cyl = (g, x, y, w, h, m, gain) => lathe(g, x + (w - 1) / 2, y, y + h - 1, () => w / 2, m, gain);
  const hcyl = (g, x, y, w, h, m, gain = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.p(x + i, y + j, tone(m, lit(0, ((j + .5) / h * 2 - 1) * .97) + gain, x + i, y + j)); return g; };
  // Плоская панель с фаской.
  const slab = (g, x, y, w, h, m, k = .55) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.p(x + i, y + j, tone(m, !j || !i ? k + .28 : j === h - 1 || i === w - 1 ? k - .28 : k + .07 - j / h * .16, x + i, y + j)); return g; };
  const curve = (pts, st = 10) => { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let s = 0; s < st; s++) { const t = s / st, h = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([h(0), h(1)]); } } o.push(pts[pts.length - 1]); return o; };
  // Труба вдоль кривой; rib — шаг гофры, r — число или функция от доли длины.
  const tube = (g, pts, r, m, { rib = 0, gain = 0, raw = 0, flat = 0 } = {}) => {
    const c = raw ? pts : curve(pts), best = new Map(); let len = 0; const tot = c.reduce((s, p, i) => i ? s + Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) : 0, 0) || 1;
    for (let i = 0; i + 1 < c.length; i++) {
      const [ax, ay] = c[i], [bx, by] = c[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-6, rr = typeof r === 'function' ? r(len / tot) : r;
      for (let y = Math.floor(Math.min(ay, by) - rr); y <= Math.max(ay, by) + rr; y++) for (let x = Math.floor(Math.min(ax, bx) - rr); x <= Math.max(ax, bx) + rr; x++) {
        const q = ((x - ax) * dx + (y - ay) * dy) / L / L; if (flat && (q < 0 && !i || q > 1 && i + 2 === c.length)) continue;
        const t = cl(q), px = x - ax - dx * t, py = y - ay - dy * t, d = Math.hypot(px, py); if (d > rr) continue;
        const key = y * 4096 + x, o = best.get(key); if (!o || d / rr < o[0]) best.set(key, [d / rr, px / rr, py / rr, len + L * t, x, y]);
      } len += L;
    }
    for (const [, nx, ny, s, x, y] of best.values()) { let k = lit(nx * .95, ny * .95) + gain; if (rib) { const q = (s % rib) / rib; k += q < .28 ? -.3 : q < .6 ? .08 : 0; } g.p(x, y, tone(m, k, x, y)); }
    return g;
  };
  const rivet = (g, x, y, m) => { const n = m.length; g.p(x, y, m[n - 1]); g.p(x + 1, y, m[n - 3]); g.p(x, y + 1, m[n - 3]); g.p(x + 1, y + 1, m[0]); };
  const glyphs = (g, s, x, y, col) => { [...s].forEach((ch, i) => { const f = typeof FONT !== 'undefined' && FONT[ch]; if (f) for (let j = 0; j < 8; j++) { const b = parseInt(f.substr(j * 2, 2), 16); for (let k = 0; k < 8; k++) if (b >> (7 - k) & 1) g.p(x + i * 8 + k, y + j, col); } }); };
  // Клуб пара или пыли: гроздь шаров, объём тремя тонами, c — [тень, середина, свет].
  const puff = (g, x, y, r, c = ['#9aa4c4', '#d0d6e8', '#ffffff']) => { const P = [[0, 0, r], [-r * .8, r * .35, r * .62], [r * .8, r * .3, r * .66], [r * .25, -r * .6, r * .55]]; for (const [k, col] of [[0, c[0]], [1, c[1]], [2, c[2]]]) for (const [a, b, q] of P) { const R2 = q - k * .9; if (R2 > .4) for (let v = -Math.ceil(q); v <= q; v++) for (let u = -Math.ceil(q); u <= q; u++) if (Math.hypot(u + k * .6, v + k * .8) <= R2) g.p(x + a + u, y + b + v, col); } };
  const flame = (g, x, y, w, h, f = 0) => { const k = f ? 1 : -1; for (const [s, c] of [[1, '#e8401c'], [.7, '#ff9428'], [.42, '#ffe870']]) g.poly([[x - w * s / 2, y], [x - w * s * .42, y - h * s * .5], [x - w * s * .15, y - h * s * .4], [x + k * w * .08, y - h * s], [x + w * s * .2, y - h * s * .45], [x + w * s * .44, y - h * s * .6], [x + w * s / 2, y]], c); };
  const memo = fn => { const m = new Map(); return (...a) => { const k = a.join('|'); if (!m.has(k)) m.set(k, fn(...a)); return m.get(k); }; };
  const lazy = (o, k, fn) => { let v; Object.defineProperty(o, k, { enumerable: true, get: () => v || (v = fn()) }); };
  const fr = (f, n) => ((Math.round(f || 0) % n) + n) % n;

  const HEAT = [0, 1, 2, 3, 4].map(i => R.copper.map((c, j) => mix(c, R.hot[j], i / 4)));
  const corkSpr = memo(() => spr(12, 14, g => { lathe(g, 5.5, 1, 12, y => 3.4 + y * .1, R.cork); for (const [x, y] of [[3, 5], [7, 8], [5, 10], [8, 4]]) g.p(x, y, R.cork[0]); g.r(3, 1, 6, 1, R.cork[4]); }));
  // ---------- Босс 5: Эдуард Бодряк ----------
  const BW = 172, BH = 180, BG = 177, BX = 86, BO = 12; // BO — поля по бокам под волны звука
  const zig = (g, pts, c, w = 2) => { for (let i = 0; i + 1 < pts.length; i++) g.l(...pts[i], ...pts[i + 1], c, w); };
  const bolt = (q, x, y, s, m) => { const P = [[4, 0], [12, 0], [8, 7], [14, 7], [2, 20], [5, 10], [0, 10]].map(([a, b]) => [x + a * s, y + b * s]); q.poly(P, m[4]); q.poly([P[2], P[3], P[4], [x + 6 * s, y + 10 * s]], m[3]); q.l(x + 4.5 * s, y + 1, x + 1.6 * s, y + 8.5 * s, '#ffffff'); };
  // Колонка: корпус и диффузор; pump — ход динамика.
  const speakerBox = (g, x, y, w, pump, dim) => { const c = x + (w - 1) / 2, d = y + (w - 1) / 2 + 1, r = w * .38, glow = dim ? R.dimlime : R.lime;
    lay(g, q => { slab(q, x, y, w, w + 2, R.violet, .42); q.r(x + 2, y + 2, w - 4, w - 2, R.violet[1]); for (const [a, b] of [[2, 2], [w - 4, 2], [2, w - 2], [w - 4, w - 2]]) rivet(q, x + a, y + b, R.steel); });
    lay(g, q => { ball(q, c, d, r + 1.6, r + 1.6, glow); }); g.e(c, d, r, r, INK);
    for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const t = Math.hypot(u, v) / r; if (t < .93) g.p(c + u, d + v, tone(R.iron, t > .8 ? .5 - (u + v) / r * .2 : .2 + (u * .55 + v * .75) / r * .55 * (pump ? .6 : 1) + (Math.round(t * 9) % 3 === 0 ? -.12 : .1), c + u, d + v)); }
    ball(g, c, d, r * (pump ? .5 : .38), r * (pump ? .5 : .38), R.steel); };
  const vinyl = (g, x, y, rx, ry, f, col) => { lay(g, q => { q.e(x, y + 2, rx + 1, ry + 1, R.steel[2]); q.e(x, y, rx, ry, '#181424'); }); for (let a = 0; a < 40; a++) { const t = a * .157; if (Math.sin(t * 2 + f * 1.3) > .35) for (const k of [.62, .8]) g.p(x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k, '#7468a0'); } g.e(x, y, rx * .36, ry * .4, col); g.p(x, y, '#ffffff'); };

  const ROB = {}; // живая геометрия позы для points()
  function bRobot(phase, f, mood) {
    const g = new Px(BW, BH), sl = mood === 'sleep', sleepy = phase === 2 || sl, dy = sl ? 4 + f : phase === 2 ? 2 + f * 2 : phase === 1 ? (f ? 0 : 2) : f ? 2 : 0;
    const L = sleepy ? R.dimlime : phase === 1 ? R.lime.map((c, i) => mix(c, '#fff23c', i * .06)) : R.lime, V = sleepy ? R.violet.map(c => mix(c, '#282848', .28)) : phase === 1 ? R.violet.map(c => mix(c, '#ff2cb0', .3)) : R.violet, Y = y => y + dy, S = R.steel;
    // Гусеницы
    for (const x of [30, 116]) { lay(g, q => { for (let y = 0; y < 24; y++) for (let i = 0; i < 26; i++) { const c = (y < 5 || y > 18) && (i < 4 - Math.min(y, 23 - y) || i > 21 + Math.min(y, 23 - y)); if (!c) q.p(x + i, 153 + y, tone(R.iron, y < 4 ? .85 : y > 19 ? .3 : .45, x, y)); } }); for (let i = 0; i < 5; i++) { g.r(x + 2 + i * 5, 153, 1, 3, INK); g.r(x + 2 + i * 5, 174, 1, 3, INK); } for (const i of [6, 19]) ball(g, x + i, 165, 5, 5, S); }
    // Дальние части рук
    const H = sl ? [[3, 132], [131, 132]] : mood === 'hit' ? [[1, f ? 40 : 46], [133, f ? 46 : 40]] : mood === 'hurt' ? [[4, 116], [128, 84]] : phase === 2 ? [[3, 120 + f * 3], [131, 123 - f * 3]] : phase === 1 ? [[1, f ? 62 : 90], [133, f ? 90 : 62]] : [[2, f ? 88 : 98], [132, f ? 98 : 88]];
    ROB[`${phase}|${f}|${mood}`] = { dy, H };
    H.forEach(([x, y], i) => { const s = i ? 1 : -1; lay(g, q => tube(q, y < 80 ? [[BX + s * 36, Y(98)], [BX + s * 58, Y(106)], [x + 19, y + 30]] : [[BX + s * 34, Y(92)], [BX + s * 50, y - 13 + (sl ? 4 : 0)], [x + 19, y - 6], [x + 19, y + 6]], 6, S, { rib: 4 })); });
    // Банка
    const wf = y => { const t = y - Y(26); return t < 0 ? 0 : t < 9 ? 34 + t * .95 : y > 148 ? 42.5 - (y - 148) * 1.3 : 42.5; };
    const can = (x, y, k) => { const u = cl((x - BX) / 42.5, -1, 1), th = Math.asin(u) * 34, t = y - Y(0), z = Math.abs(((th + 200) % 17) - 8.5); let m = L; if (t < 40 - z * .7) m = V; else if (t < 42.5 - z * .7) m = S; else if (t > 128 + z * .9) m = V; else if (t > 125.5 + z * .9) m = S; return tone(m, k, x, y); };
    lay(g, q => lathe(q, BX, Y(26), 154, wf, can));
    lay(g, q => { lathe(q, BX, Y(21), Y(27), y => 35 - Math.abs(y - Y(24)) * .5, S); }); for (let x = -28; x <= 28; x++) g.p(BX + x, Y(22), S[1]);
    // Ключ-открывашка вместо короны
    lay(g, q => { for (let v = -9; v <= 9; v++) for (let u = -13; u <= 13; u++) { const d = Math.hypot(u / 13, v / 9), h = Math.hypot(u / 7, (v + 1) / 4.4); if (d <= 1 && h > 1) q.p(BX + u, Y(14) + v, tone(S, .62 - u * .016 - v * .035, BX + u, Y(14) + v)); } });
    // Наушники
    lay(g, q => tube(q, [[BX - 45, Y(58)], [BX - 42, Y(28)], [BX - 24, Y(11)], [BX, Y(5)], [BX + 24, Y(11)], [BX + 42, Y(28)], [BX + 45, Y(58)]], 3.6, V));
    for (const s of [-1, 1]) { lay(g, q => ball(q, BX + s * 45, Y(63), 8.5, 14, V, .06)); lay(g, q => ball(q, BX + s * 47, Y(63), 5, 9, L)); }
    // Капли конденсата
    for (let i = 0; i < 26; i++) { const x = Math.round(BX + (i & 1 ? 1 : -1) * (16 + rnd(i) * 22)), y = Math.round(Y(100) + rnd(i + 40) * 24); g.p(x, y, '#ffffff').p(x, y + 1, L[5]).p(x + 1, y + 1, L[2]); }
    // Экран-лицо
    const X0 = BX - 33, YY = Y(42), sw = 67, sh = 40;
    lay(g, q => { for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const e = Math.min(x, sw - 1 - x) + Math.min(y, sh - 1 - y); if (e > 3) q.p(X0 + x, YY + y, tone(S, y < 3 ? .85 : y > sh - 4 ? .3 : x < 3 ? .7 : .4, X0 + x, YY + y)); } });
    const ix = X0 + 4, iy = YY + 4, iw = sw - 8, ih = sh - 8, scr = (x, y, c) => { if (x >= ix && x < ix + iw && y >= iy && y < iy + ih) g.p(x, y, c); };
    g.r(ix - 1, iy - 1, iw + 2, ih + 2, INK); for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) g.p(ix + x, iy + y, y % 3 === 2 ? '#0e0820' : phase === 1 ? '#380a3c' : sleepy ? '#141a3a' : '#1a1040');
    const E = phase === 1 ? ['#ff48d0', '#ffd0f4'] : sleepy ? ['#7c98ff', '#dce4ff'] : ['#38f0ff', '#e8ffff'], ex = [BX - 15, BX + 15], eyy = iy + 12;
    const dot = (x, y, c, r = 1) => { for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) scr(Math.round(x) + i, Math.round(y) + j, c); };
    const seg = (a, b, c, d, col, w = 2) => { const n = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b))) || 1; for (let i = 0; i <= n; i++) dot(a + (c - a) * i / n, b + (d - b) * i / n, col, w); };
    ex.forEach((x, i) => { const s = i ? 1 : -1;
      if (sl) { for (let u = -8; u <= 8; u++) dot(x + u, eyy + 4 - u * u * .07, E[0], 2); }
      else if (mood === 'hurt') { seg(x - 7, eyy - 7, x + 6, eyy + 6, '#ff5a5a', 3); seg(x + 6, eyy - 7, x - 7, eyy + 6, '#ff5a5a', 3); }
      else if (phase === 1) { for (let a = 0; a < 17; a += .07) { const r = a * .62; dot(x + Math.cos(a * s + f * 3.1) * r, eyy + Math.sin(a * s + f * 3.1) * r, a > 12 ? E[1] : E[0], a < 3 ? 2 : 1.9 | 0 || 1); } for (let a = 0; a < 6.3; a += .08) dot(x + Math.cos(a) * 11, eyy + Math.sin(a) * 11, E[0], 1); }
      else { for (let v = -9; v <= 9; v++) for (let u = -9; u <= 9; u++) { if (Math.pow(Math.abs(u) / 9.4, 3) + Math.pow(Math.abs(v) / 9.4, 3) > 1) continue; const lid = phase === 2 ? -1 + f * 3 : -5 - s * u * .45; if (v < lid) continue; const pu = Math.hypot(u - 2, v - (phase === 2 ? 6 : 2)); scr(x + u, eyy + v, pu < 3.6 ? (u < 2 && v < 2 && u > -1 ? '#ffffff' : '#0a0618') : v < lid + 2 ? E[1] : E[0]); } }
      if (mood !== 'hurt' && !sl && phase === 0) seg(x - s * 9, eyy - 5 + (mood === 'hit' ? 1 : 0), x + s * 9, eyy - 12, '#e6ff70', 2); });
    // Рот-эквалайзер
    const my = iy + 27; if (sl) { for (let u = -5; u <= 5; u++) dot(BX + u, my + 1 - u * u * .08, E[0], 1); } else if (phase === 2 && mood === 'idle') { const rv = f ? 6 : 4, ru = f ? 9 : 6; for (let v = -rv; v <= rv; v++) for (let u = -ru; u <= ru; u++) { const d = Math.hypot(u / ru, v / rv); if (d <= 1) scr(BX + u, my - 1 + v, d > .68 ? E[0] : '#3a1030'); } } else if (mood === 'hurt') { for (let u = -14; u <= 14; u++) dot(BX + u, my + Math.round(Math.sin(u * .9) * 2), '#ff5a5a', 2); } else { const big = mood === 'hit' ? 1 : 0; for (let i = -7; i <= 7; i++) { const h = big ? 5 : 2 + Math.round(rnd(i * 3 + f * 17 + phase) * 3); for (let j = 0; j < h; j++) { dot(BX + i * 3 - 1, my + 2 - j - Math.abs(i) * .45, j > 2 ? E[1] : E[0], 1); dot(BX + i * 3, my + 2 - j - Math.abs(i) * .45, j > 2 ? E[1] : E[0], 1); } } }
    if (mood === 'hurt') for (let i = 0; i < 5; i++) { const y = Math.round(rnd(i + f * 9) * ih); for (let x = 0; x < iw; x++) if (rnd(x + i * 31) > .45) scr(ix + x, iy + y, ['#38f0ff', '#ff48d0', '#ffffff'][i % 3]); }
    if (phase === 2 && !sl) { const d = 9 + f * 4; for (let y = 0; y < d; y++) for (let x = 0; x < iw; x++) g.p(ix + x, iy + y, y === d - 1 ? INK : y % 4 === 3 ? V[1] : tone(V, .7 - (y % 4) * .1, ix + x, iy + y)); }
    for (let i = 0; i < 9; i++) { scr(ix + 2 + i, iy + 10 - i, '#8a78c0'); if (i < 5) scr(ix + 2 + i, iy + 14 - i, '#8a78c0'); }
    // Марка и молния
    glyphs(g, 'БОДРЯК', BX - 23, Y(88), INK); glyphs(g, 'БОДРЯК', BX - 24, Y(87), sleepy ? '#d0c0e8' : '#ffffff');
    lay(g, q => bolt(q, BX - 12, Y(98), 1.75, sleepy ? R.brass.map(c => mix(c, '#5a5a6a', .35)) : phase === 1 ? (f ? ['#d07c14', '#d07c14', '#ffd860', '#fff4b4', '#ffffff'] : ['#d07c14', '#d07c14', '#f4ac28', '#ffe870', '#fff4b4']) : R.amber), phase === 1 ? '#c8208c' : INK);
    // Пульт диджея
    lay(g, q => { q.poly([[34, 139], [138, 139], [148, 151], [24, 151]], R.iron[3]); for (let x = 36; x < 137; x++) q.p(x, 139, R.iron[5]); slab(q, 24, 151, 125, 18, V, .4); });
    vinyl(g, 53, 144.5, 17, 5, f, '#ff48a0'); vinyl(g, 119, 144.5, 17, 5, f + 1, '#38e0f0');
    for (let i = 0; i < 5; i++) { g.r(76 + i * 5, 141, 1, 9, INK); g.r(75 + i * 5, 142 + Math.round(rnd(i + f * 7) * 5), 3, 2, ['#ff5a5a', '#ffd84a', '#ffffff', '#7ce040', '#38e0f0'][i]); }
    for (let i = 0; i < 21; i++) { const n = sl ? 1 : sleepy ? 1 + Math.round(rnd(i + f * 13) * 2) : 2 + Math.round(rnd(i * 5 + f * 13 + phase) * 3), x = 31 + i * 5 + (i > 9 ? 3 : 0); g.r(x, 154, 4, 12, '#140a28'); for (let j = 0; j < n; j++) g.r(x, 164 - j * 2.4 | 0, 4, 2, j > 3 ? '#ff48a0' : j > 2 ? '#ffd84a' : L[4]); }
    // Руки-динамики
    H.forEach(([x, y], i) => speakerBox(g, x, y, 38, mood === 'hit' || (phase < 2 && f === i && !sl), sleepy));
    if (sl) { // ночной колпак
      lay(g, q => { q.poly([[BX - 34, Y(24)], [BX - 20, Y(6)], [BX + 4, Y(-2)], [BX + 30, Y(4)], [BX + 50, Y(26)], [BX + 46, Y(32)], [BX + 30, Y(18)], [BX + 34, Y(24)]], '#4a68c8'); q.poly([[BX + 4, Y(-2)], [BX + 30, Y(4)], [BX + 50, Y(26)], [BX + 46, Y(32)], [BX + 28, Y(16)], [BX + 12, Y(10)]], '#2c4494'); for (const [x, y] of [[-14, 14], [2, 6], [8, 17], [-4, 19], [26, 9]]) q.r(BX + x, Y(y), 2, 2, '#ffe870'); }); lay(g, q => hcyl(q, BX - 38, Y(21), 77, 8, R.paper)); lay(g, q => ball(q, BX + 50, Y(33), 6, 6, R.paper, .1)); }
    if (phase === 1 && !sl) { const Z = f ? [[[6, 50], [14, 42], [11, 34], [22, 26], [20, 16]], [[150, 52], [158, 42], [152, 34], [163, 22]], [[70, 2], [62, 8], [66, 12], [56, 18]]] : [[[10, 80], [4, 68], [14, 60], [8, 48], [16, 40]], [[148, 34], [142, 26], [152, 18], [147, 8]], [[104, 3], [112, 8], [108, 13], [118, 18]]]; for (const z of Z) { lay(g, q => zig(q, z, '#ffd84a', 2)); zig(g, z, '#ffffff', 1); } }
    const out = new Px(BW + BO * 2, BH); for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const c = g.get(x, y); if (c) out.p(x + BO, y, c); }
    if (phase === 1 && !sl) for (let i = 0; i < 34; i++) { const x = Math.round(rnd(i + f * 50) * (out.w - 8)) + 3, y = Math.round(rnd(i + 20 + f * 50) * 138) + 4, big = i % 3 === 0; if (out.get(x, y) || out.get(x - 3, y) || out.get(x + 3, y)) continue; const cc = ['#ffe870', '#ff70d8', '#8ff8ff'][i % 3]; for (let k = 1; k <= (big ? 3 : 1); k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) out.p(x + a, y + b, cc); out.p(x, y, '#ffffff'); }
    if (mood === 'hit') H.forEach(([x, y], i) => { for (const [r, c] of [[24, '#ffffff'], [28, L[4]]]) for (let a = -.8; a <= .8; a += .02) { const t = (i ? 0 : Math.PI) + a; out.p(BO + x + 18.5 + Math.cos(t) * r, y + 19.5 + Math.sin(t) * r, c); out.p(BO + x + 18.5 + Math.cos(t) * (r + .8), y + 19.5 + Math.sin(t) * r, c); } });
    return out.canvas();
  }
  function bMan(f) {
    return spr(44, 60, g => {
      const Lm = R.lime, V = R.violet, SK = R.skin, air = f === 1 ? -3 : 0, cx = f === 2 ? 23 : 20, hip = [36, 34 + air, 37, 38][f], sh = [22, 20 + air, 24, 25][f], hx = [21, 21, 28, 24][f], hy = [13, 11 + air, 15, 18][f];
      const limb = (pts, r, m) => lay(g, q => tube(q, pts, r, m, { raw: 1 }));
      const shoe = (x, y) => lay(g, q => { hcyl(q, x - 2, y, 9, 3, R.red); q.r(x - 2, y + 3, 9, 1, '#ffffff'); });
      const LG = [[[cx - 1, hip], [15, 45], [14, 53]], [[cx - 1, hip], [11, 41], [7, 47]], [[cx - 2, hip], [16, 46], [10, 53]], [[cx - 1, hip], [18, 46], [17, 53]]][f], LR = [[[cx + 2, hip], [27, 45], [24, 53]], [[cx + 2, hip], [31, 38], [30, 45]], [[cx + 1, hip], [29, 45], [28, 53]], [[cx + 2, hip], [23, 46], [24, 53]]][f];
      const AB = [[[cx - 4, sh + 2], [10, 31], [14, 36]], [[cx - 4, sh + 2], [9, 14], [6, 4]], [[cx - 4, sh + 3], [13, 33], [8, 27]], [[cx - 4, sh + 3], [14, 35], [14, 43]]][f], AF = [[[cx + 4, sh + 2], [33, 27], [35, 17]], [[cx + 4, sh + 2], [33, 13], [36, 4]], [[cx + 4, sh + 3], [34, 32], [36, 23]], [[cx + 4, sh + 3], [27, 36], [28, 43]]][f];
      const hand = p => lay(g, q => ball(q, p[0], p[1], 2, 2, SK, .1));
      limb(AB, 1.9, V); hand(AB[2]); limb(LG, 2.1, V); shoe(Math.round(LG[2][0]), Math.round(LG[2][1])); limb(LR, 2.1, Lm); shoe(Math.round(LR[2][0]), Math.round(LR[2][1]));
      lay(g, q => { tube(q, [[cx + (f === 2 ? 1 : 0), sh + 1], [cx, hip - 1]], 4.6, Lm, { raw: 1 }); q.l(cx + 2, sh - 2, cx + 1, hip, V[3], 2); q.r(cx - 4, hip - 1, 9, 2, V[1]); }); g.s(cx - 3, sh + 4, ['.a', 'aa', 'a.'], { a: '#ffffff' });
      lay(g, q => { q.l(cx + 1, sh - 3, hx, hy + 4, SK[2], 3); ball(q, hx, hy, 5.4, 6.2, SK, .22); q.r(hx + 5, hy, 2, 3, SK[2]); });
      const H = [[-6, -9], [-1, -11], [4, -10], [8, -8]], hr = ['#0c5c78', '#18a0c0', '#48e0f0', '#c8ffff'];
      lay(g, q => { q.poly([[hx - 6, hy + 1], [hx - 7, hy - 4], ...H.flatMap(([a, b], i) => [[hx + a, hy + b + (f === 3 ? 4 : 0)], [hx + a + 2.6, hy - 5]]), [hx + 5, hy - 3], [hx - 2, hy - 3], [hx - 4, hy + 1]], hr[2]); q.l(hx - 6, hy - 2, hx - 5, hy + 1, hr[1], 2); for (const [a, b] of H) q.l(hx + a, hy + b + 1 + (f === 3 ? 4 : 0), hx + a * .8 + .5, hy - 4, hr[3]); });
      if (f === 3) { g.r(hx - 1, hy + 1, 3, 1, INK); g.r(hx + 4, hy + 1, 2, 1, INK); g.r(hx + 2, hy + 4, 2, 1, '#7a1f1f'); g.r(hx + 4, hy + 4, 1, 3, '#a8e0ff'); g.s(35, 3, ['aaaa', '..a.', '.a..', 'aaaa'], { a: '#c8e8ff' }); }
      else { g.r(hx - 1, hy - 2, 4, 4, '#ffffff'); g.r(hx + 4, hy - 2, 3, 4, '#ffffff'); g.r(hx + 1, hy - 1, 1, 2, INK); g.r(hx + 5, hy - 1, 1, 2, INK); g.r(hx - 1, hy + 2, 3, 1, '#a868b0'); if (f === 2) { g.r(hx + 1, hy + 3, 5, 4, '#5a0c18'); g.r(hx + 1, hy + 3, 5, 1, '#ffffff'); } else { g.r(hx, hy + 3, 6, 2, '#ffffff'); g.r(hx, hy + 5, 5, 1, '#7a1f1f'); g.p(hx + 2, hy + 3, '#a8a8c0').p(hx + 4, hy + 3, '#a8a8c0'); } }
      lay(g, q => ball(q, hx - 4, hy, 2.4, 3, V, .15)); // наушник
      limb(AF, 1.9, Lm); hand(AF[2]);
      if (f === 0) { lay(g, q => { cyl(q, 33, 6, 7, 11, Lm); q.r(33, 10, 7, 3, V[3]); q.r(33, 6, 7, 1, R.steel[5]); }); }
      if (f === 2) lay(g, q => { q.l(36, 22, 35, 17, R.steel[2], 2); ball(q, 35, 17, 2.6, 2.6, R.steel); });
      if (f === 1) for (const [x, y] of [[14, 54], [20, 57], [27, 54]]) g.l(x, y, x, y + 2, '#ffe870');
    });
  }
  const Bodryak = {
    w: BW + BO * 2, h: BH, ax: BX + BO, ay: BG, MOODS: ['idle', 'hit', 'hurt', 'sleep'], man_: { w: 44, h: 60, ax: 21, ay: 57 },
    _r: memo(bRobot), _m: memo(bMan), _s: memo(f => { const g = new Px(42, 44); speakerBox(g, 2, 2, 38, f, 0); return g.canvas(); }),
    robot(phase = 0, f = 0, mood = 'idle') { return this._r(cl(phase | 0, 0, 2), fr(f, 2), this.MOODS.includes(mood) ? mood : 'idle'); },
    man(f = 0) { return this._m(fr(f, 4)); },
    speaker(f = 0) { return this._s(fr(f, 2)); },
    screen: { x: 69, y: 46, w: 59, h: 32 }, // при dy из points()
    points(phase = 0, f = 0, mood = 'idle') { if (!this.MOODS.includes(mood)) mood = 'idle'; const k = `${cl(phase | 0, 0, 2)}|${fr(f, 2)}|${mood}`; this.robot(phase, f, mood); const { dy, H } = ROB[k], p = (x, y) => ({ x: x + BO, y }); return { dy, eyes: [p(71, 58 + dy), p(101, 58 + dy)], mouth: p(86, 73 + dy), bolt: p(86, 115 + dy), deck: p(86, 144), speakers: H.map(([x, y]) => p(x + 19, y + 20)) }; },
    preload(phase) { for (const f of [0, 1]) for (const m of this.MOODS) this.robot(phase, f, m); },
  };
  // Отрезок луча 16×14, стыкуется по горизонтали; веко — шторка на весь экран робота.
  lazy(Bodryak, 'laser', () => { const g = new Px(16, 14), c = ['#7a0c6a', '#e020a8', '#ff70d8', '#ffd0f4', '#ffffff']; for (let x = 0; x < 16; x++) for (let y = 0; y < 14; y++) { const d = Math.abs(y - 6.5 + Math.sin(x / 16 * Math.PI * 2) * .7); if (d < 6.4 && !(d > 5.4 && (x + y) & 1)) g.p(x, y, c[d < 1.4 ? 4 : d < 2.4 ? 3 : d < 3.6 ? 2 : d < 4.9 ? 1 : 0]); } return g.canvas(); });
  lazy(Bodryak, 'eyelid', () => { const g = new Px(59, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 59; x++) g.p(x, y, y > 29 ? (y === 30 ? R.steel[4] : INK) : y % 5 === 4 ? R.violet[0] : tone(R.violet, .72 - (y % 5) * .1 - Math.abs(x - 24) * .003, x, y)); for (let i = 0; i < 13; i++) g.r(3 + i * 4.4 | 0, 28, 2, 2, R.lime[4]); return g.canvas(); });
  // ---------- Предметы: имя -> [ширина, высота, кадры, рисовалка(g, f), контур] ----------
  const bottle = (q, x, y, m = R.glass, lab = '#fff0c8') => { cyl(q, x + 3, y, 4, 3, R.brass); cyl(q, x + 3, y + 3, 4, 5, m); lathe(q, x + 4.5, y + 7, y + 20, t => t < y + 11 ? 2 + (t - y - 7) * .8 : 5, m); q.r(x, y + 13, 10, 5, lab); q.r(x + 7, y + 13, 3, 5, '#d0b080'); q.r(x + 3, y + 14, 3, 3, '#d8342c'); q.l(x + 2, y + 10, x + 1, y + 12, '#f0fff0'); q.p(x + 1, y + 19, '#c0f0cc'); };
  const plank = (q, x, y, w, h, k = .6) => { slab(q, x, y, w, h, R.wood, k); for (let i = 0; i < w / 9; i++) q.l(x + 2 + i * 9, y + (h >> 1), x + 6 + i * 9, y + (h >> 1), R.wood[1]); };
  const wheel = (g, x, y, r, f, m = R.steel) => { lay(g, q => ball(q, x, y, r, r, R.iron)); ball(g, x, y, r - 2, r - 2, m); for (let i = 0; i < 2; i++) { const a = f * .78 + i * 1.57; g.l(x - Math.cos(a) * (r - 2), y - Math.sin(a) * (r - 2), x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), R.iron[2]); } g.p(x, y, '#ffffff'); };
  const T = {
    bottle: [14, 24, 1, g => bottle(g, 2, 1)],
    crate: [32, 28, 1, g => { for (const x of [4, 12, 20]) { lay(g, q => { cyl(q, x + 1, 1, 4, 9, R.glass); q.r(x + 1, 1, 4, 2, R.brass[4]); }); } lay(g, q => { q.r(1, 8, 30, 19, R.wood[0]); for (let i = 0; i < 3; i++) plank(q, 1, 8 + i * 6 + (i ? 1 : 0), 30, 6); slab(q, 1, 8, 4, 19, R.wood, .72); slab(q, 27, 8, 4, 19, R.wood, .5); for (const x of [2, 28]) for (const y of [10, 23]) q.p(x, y, '#ffffff').p(x + 1, y + 1, INK); }); g.e(16, 17, 5, 5, '#f4e4c0'); g.s(13, 15, ['.a.a.', 'aaaaa', '.a.a.', '..a..'], { a: '#8e3c26' }); }],
    crateBroken: [42, 22, 1, g => { const brk = (q, P, k) => { q.poly(P, R.wood[k]); q.l(P[0][0], P[0][1], P[1][0], P[1][1], R.wood[Math.min(5, k + 1)]); };
      lay(g, q => brk(q, [[4, 5], [9, 3], [15, 17], [10, 18]], 3)); lay(g, q => brk(q, [[36, 2], [39, 6], [30, 18], [25, 16]], 2)); lay(g, q => { q.poly([[17, 16], [17, 9], [19, 11], [20, 6], [22, 9], [24, 7], [25, 16]], R.glass[3]); q.l(19, 12, 19, 15, R.glass[5]); });
      lay(g, q => { plank(q, 2, 15, 35, 6, .66); q.poly([[37, 15], [40, 16], [37, 18], [39, 20], [37, 21]], R.wood[3]); q.r(1, 17, 1, 2, R.wood[4]); }); for (const x of [6, 31]) rivet(g, x, 17, R.steel); lay(g, q => q.poly([[27, 5], [32, 8], [28, 9]], R.wood[4])); g.p(14, 3, R.wood[5]).p(15, 4, R.wood[4]); }],
    // бочка-босс на спуске: сразу в натуральную величину, восемь кадров качения
    bigBarrel: [78, 78, 8, (g, f) => {
      const C = 38.5, a = f * .7854, ca = Math.cos(a), sa = Math.sin(a), at = (r, t) => [C + Math.cos(a + t) * r, C + Math.sin(a + t) * r]; ball(g, C, C, 37, 37, R.iron, .08); lay(g, q => ball(q, C, C, 31, 31, R.wood));
      for (let v = -30; v <= 30; v++) for (let u = -30; u <= 30; u++) if (Math.hypot(u, v) < 29.6) { const s = u * ca + v * sa, l = -u * sa + v * ca, n = ((s + 45) % 10 + 10) % 10, br = Math.abs(l) < 5.5; g.p(Math.round(C + u), Math.round(C + v), br ? Math.abs(l) > 4.5 ? R.wood[0] : tone(R.wood, .84 - (u + v) * .006 - (l > 2 ? .12 : 0), u + 40, v + 40) : n < 1 ? R.wood[0] : tone(R.wood, .66 - (u + v) * .007 - (n > 8 ? .14 : n < 2.4 ? -.1 : 0) - (Math.abs(l) < 8 && l > 0 ? .16 : 0), u + 40, v + 40)); }
      for (let i = 0; i < 12; i++) { const [x, y] = at(34, i * .5236); rivet(g, Math.round(x), Math.round(y), R.iron); } for (const s of [-1, 1]) { const [x, y] = at(20 * s, 0); rivet(g, Math.round(x), Math.round(y), R.iron); }
      lay(g, q => { const [x0, y0] = at(-13, 1.5708), [x1, y1] = at(13, 1.5708); tube(q, [[x0 + ca * 16, y0 + sa * 16], [C + ca * 19, C + sa * 19], [x1 + ca * 16, y1 + sa * 16]], 5, R.pickle); }); { const [x, y] = at(-18, 0); lay(g, q => ball(q, x, y, 4, 4, R.cork, .1)); }
    }],
    barrel: [32, 32, 2, (g, f) => { lay(g, q => ball(q, 15.5, 15.5, 14.5, 14.5, R.iron, .1)); ball(g, 15.5, 15.5, 12.5, 12.5, R.wood); for (let v = -11; v <= 11; v++) for (let u = -11; u <= 11; u++) if (Math.hypot(u, v) < 10.8) { const a = f * .78 + .3, s = u * Math.cos(a) + v * Math.sin(a), n = ((s + 30) % 6 + 6) % 6; g.p(15.5 + u, 15.5 + v, n < 1 ? R.wood[0] : tone(R.wood, .72 - (u + v) * .018 - (n > 4.6 ? .16 : 0), u + 16, v + 16)); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + f * .52; g.p(15.5 + Math.cos(a) * 13.5, 15.5 + Math.sin(a) * 13.5, '#ffffff'); } { const a = f * 1.57 - .6, x = 15.5 + Math.cos(a) * 6, y = 15.5 + Math.sin(a) * 6; lay(g, q => ball(q, x, y, 2.4, 2.4, R.cork, .1)); } }],
    mop: [56, 16, 1, g => { lay(g, q => hcyl(q, 1, 6, 42, 4, R.wood, .06)); g.r(1, 6, 5, 4, '#d8342c'); g.r(1, 6, 5, 1, '#ff7468'); lay(g, q => { slab(q, 40, 3, 5, 10, R.blue, .6); }); lay(g, q => { for (let i = 0; i < 6; i++) q.l(45, 3 + i * 1.9, 51 + (i % 3) * 1.4, 1 + i * 2.6, i % 2 ? R.paper[2] : R.paper[3], 2); }); for (let i = 0; i < 3; i++) g.l(46, 5 + i * 3, 52, 4 + i * 4, R.paper[0]); }],
    siphon: [20, 30, 1, g => { lay(g, q => { cyl(q, 6, 2, 6, 7, R.steel); q.r(4, 1, 10, 2, R.steel[4]); tube(q, [[12, 5], [17, 5], [17, 11]], 1.5, R.steel); q.l(5, 3, 2, 9, R.red[3], 2); }); lay(g, q => lathe(q, 9, 9, 28, y => y < 14 ? 3 + (y - 9) * .95 : 7.6, R.blue, .08)); for (let y = 13; y < 28; y++) for (let x = 2; x < 17; x++) if ((x + y) % 5 === 0 || (x - y + 60) % 5 === 0) { const c = g.get(x, y); if (c && c !== INK) g.p(x, y, mix(c, '#101c40', .4)); } g.r(5, 15, 1, 9, '#ffffff'); for (const [x, y] of [[10, 18], [12, 22], [9, 24]]) g.p(x, y, '#ffffff'); }, null],
    pickle: [26, 14, 1, g => { tube(g, [[6, 8], [12, 5.6], [19, 7]], t => 4.2 + Math.sin(t * 3.14) * .7, R.pickle); for (const [x, y] of [[5, 6], [9, 4], [13, 3], [17, 5], [8, 9], [13, 7], [19, 8]]) g.p(x, y, '#ecffb8').p(x + 1, y + 1, R.pickle[1]); g.r(23, 6, 2, 2, R.pickle[2]); }],
    lunch: [28, 20, 1, g => { lay(g, q => { slab(q, 1, 8, 26, 11, R.red, .6); q.r(1, 12, 26, 1, R.red[1]); }); lay(g, q => { for (let i = 0; i < 26; i++) for (let j = 0; j < 7; j++) if (j > 1 || (i > 1 && i < 24)) q.p(1 + i, 2 + j, tone(['#8a94a8', '#b8c4d4', '#dce8f0', '#ffffff'], .8 - j * .08, i, j)); q.r(3, 5, 5, 3, R.pickle[3]); q.e(13, 6, 4, 2.4, '#a85c30', '#7e3c20', '#d88c50'); q.r(19, 4, 6, 4, '#ffe08a'); q.p(20, 5, '#d8a840').p(23, 6, '#d8a840'); }); g.r(11, 10, 6, 4, R.brass[4]); g.r(11, 13, 6, 1, R.brass[1]); g.l(3, 3, 6, 3, '#ffffff'); }],
    flask: [18, 24, 1, g => { lay(g, q => { cyl(q, 6, 1, 5, 4, R.steel); q.l(11, 2, 14, 6, R.steel[3]); }); lay(g, q => { for (let y = 5; y < 23; y++) for (let x = 1; x < 16; x++) { const e = Math.min(x - 1, 15 - x) + Math.min(y - 5, 22 - y); if (e > 1) q.p(x, y, tone(R.steel, .84 - (x - 1) * .045 + (x > 13 ? .2 : 0) - (y > 20 ? .2 : 0), x, y)); } slab(q, 3, 11, 11, 7, ['#4a2014', '#6c3020', '#94482c', '#b8683c'], .6); }); g.s(6, 12, ['a..a', 'aaaa', 'aaaa', '.aa.'], { a: '#ffd84a' }); }],
    coin: [14, 14, 4, (g, f) => { const w = [6, 4.2, 1.2, 4.2][f]; ball(g, 6.5, 6.5, w, 6, R.brass, .08); if (f !== 2) { if (w > 5) { for (let a = 0; a < 6.3; a += .1) g.p(6.5 + Math.cos(a) * 4.9, 6.5 + Math.sin(a) * 4.9, R.brass[2]); g.s(4, 3, ['.aaa.', '.a..a', '.aaa.', 'aa...', 'aaaa.', '.a...', '.a...'], { a: R.brass[0] }); } else { g.r(f === 1 ? 5 : 6, 4, 2, 6, R.brass[1]); g.r(f === 1 ? 8 : 4, 3, 1, 7, '#fffbe0'); } } }],
    cork: [12, 14, 1, () => {}],
    cup: [16, 16, 1, g => { lay(g, q => { q.l(12, 5, 14, 7, R.paper[2], 2); q.l(14, 7, 12, 11, R.paper[2], 2); }); lay(g, q => cyl(q, 2, 3, 10, 12, R.paper)); g.r(3, 4, 8, 2, '#5a2c18'); g.r(3, 4, 4, 1, '#8e5030'); g.r(2, 8, 10, 3, '#e43a40'); g.r(9, 8, 3, 3, '#b41c30'); }],
    sticker: [18, 18, 1, g => { lay(g, q => { q.poly([[1, 1], [17, 1], [17, 12], [12, 17], [1, 17]], '#ffe254'); q.r(1, 1, 16, 3, '#f4c02c'); q.poly([[12, 17], [12, 12], [17, 12]], '#c89018'); }); for (let i = 0; i < 3; i++) { g.r(3, 6 + i * 3, 2, 2, i ? '#5a4a20' : '#2ca048'); g.r(6, 6 + i * 3, [8, 6, 4][i], 1, '#5a4a20'); } }],
    laptop: [30, 22, 1, g => { lay(g, q => { slab(q, 4, 1, 22, 15, R.iron, .6); q.r(6, 3, 18, 11, '#141c3c'); for (const [x, y, w, c] of [[7, 4, 7, '#7ce040'], [9, 6, 10, '#7cbcf8'], [9, 8, 6, '#ffd860'], [11, 10, 9, '#ff7ab8'], [7, 12, 5, '#7ce040']]) q.r(x, y, w, 1, c); }); lay(g, q => { q.poly([[4, 16], [26, 16], [29, 21], [1, 21]], R.steel[4]); q.r(1, 20, 28, 1, R.steel[2]); }); for (let i = 0; i < 9; i++) g.p(5 + i * 2.4, 17, R.iron[1]).p(5 + i * 2.4, 18, R.iron[1]); g.r(12, 19, 6, 1, R.steel[2]); }],
    heater: [36, 32, 2, (g, f) => { lay(g, q => { for (const x of [5, 27]) { q.r(x, 26, 4, 4, R.iron[2]); q.r(x - 2, 29, 8, 2, R.iron[3]); } }); for (let i = 0; i < 6; i++) lay(g, q => { for (let y = 3; y < 27; y++) for (let x = 0; x < 5; x++) if (!((x === 0 || x === 4) && (y === 3 || y === 26))) q.p(2 + i * 5 + x, y, tone(f ? HEAT[2].map((c, j) => mix(R.paper[Math.min(4, j)], R.hot[j], .62)) : R.paper, .95 - x * .17 - y * .006, x, y)); }); lay(g, q => { slab(q, 28, 8, 7, 12, R.iron, .6); q.r(30, 10, 3, 3, f ? '#ff5a30' : '#ffb040'); q.r(30, 15, 3, 1, '#ffffff'); }); if (f) for (const x of [6, 14, 22]) g.p(x, 1, '#ffb040').p(x + 1, 0, '#ff6420'); }],
    sweater: [34, 28, 1, g => { lay(g, q => { q.poly([[9, 3], [2, 9], [1, 22], [7, 22], [9, 13]], R.blue[2]); q.poly([[25, 3], [32, 9], [33, 22], [27, 22], [25, 13]], R.blue[1]); }); lay(g, q => { for (let y = 3; y < 27; y++) for (let x = 8; x < 26; x++) q.p(x, y, tone(R.blue, .68 - (x - 8) * .018 - (x % 2 && y % 2 ? .12 : 0), x, y)); q.r(8, 24, 18, 3, R.blue[1]); q.e(16.5, 3, 5, 2.4, R.blue[0]); }); for (let x = 9; x < 25; x++) { g.p(x, 10 + (x % 4 < 2 ? x % 4 : 4 - x % 4), '#ffffff'); g.p(x, 18 + (x % 4 < 2 ? x % 4 : 4 - x % 4), '#ff7468'); } g.s(13, 13, ['a.a.a', '.aaa.', 'aaaaa', '.aaa.'], { a: '#ffffff' }); g.r(1, 20, 6, 2, '#ffffff'); g.r(27, 20, 6, 2, '#ffffff'); }],
    scarfSeg: [16, 14, 1, g => { for (let x = 0; x < 16; x++) for (let y = 1; y < 13; y++) g.p(x, y, y === 1 || y === 12 ? INK : tone(R.red, .72 - Math.abs(y - 4) * .055 + ((x + (y >> 1)) % 4 < 1 ? -.2 : 0), x, y)); g.r(10, 2, 3, 10, '#ffe8d8'); g.r(10, 9, 3, 3, '#d8a8a0'); }, null],
    blanket: [44, 24, 1, g => { lay(g, q => { for (let x = 0; x < 42; x++) { const t = 3 + Math.round(Math.sin(x * .35) * 1.6 + Math.pow(Math.abs(x - 21) / 21, 3) * 9); for (let y = t; y < 23; y++) { const a = x % 12 < 4, b = (y + (x >> 3)) % 10 < 3; q.p(1 + x, y, tone(a && b ? R.red : a || b ? R.violet : R.blue, .7 - (y - t) * .02 + Math.sin(x * .5) * .14, x, y)); } if (x % 2) q.p(1 + x, 22, '#ffe8c0'); } }); }],
    windowClosed: [60, 80, 1, g => win(g, 0)], windowOpen: [60, 80, 1, g => win(g, 1)],
    stampSmall: [24, 26, 1, g => { lay(g, q => ball(q, 11.5, 5, 5, 4.4, R.wood, .1)); lay(g, q => cyl(q, 9, 8, 6, 8, R.wood)); lay(g, q => { slab(q, 3, 15, 18, 6, R.iron, .65); }); lay(g, q => slab(q, 1, 20, 22, 5, R.red, .55)); }],
    press: [40, 60, 1, g => { lay(g, q => cyl(q, 14, 1, 12, 32, R.steel)); for (let y = 6; y < 30; y += 5) g.r(14, y, 12, 1, R.steel[1]); lay(g, q => slab(q, 5, 1, 30, 8, R.iron, .6)); for (const x of [8, 30]) rivet(g, x, 4, R.steel); lay(g, q => { slab(q, 2, 32, 36, 18, R.steel, .55); for (let y = 36; y < 45; y++) for (let x = 3; x < 37; x++) q.p(x, y, ((x + y) >> 2) % 2 ? (y > 42 ? '#c89018' : '#ffd030') : INK); }); lay(g, q => { slab(q, 0, 50, 40, 9, R.iron, .5); }); for (let i = 0; i < 9; i++) g.r(2 + i * 4, 56, 2, 3, R.steel[4]); for (const x of [4, 34]) rivet(g, x, 52, R.steel); }],
    cart: [64, 42, 2, (g, f) => { lay(g, q => { tube(q, [[10, 28], [5, 14], [2, 6]], 1.8, R.steel, { raw: 1 }); q.l(1, 5, 6, 4, '#d8342c', 3); }); for (let i = 0; i < 6; i++) lay(g, q => bottle(q, 12 + i * 8, 3 + (f + i) % 2, i % 3 === 1 ? R.amber : R.glass)); lay(g, q => { q.r(9, 17, 53, 13, R.wood[0]); plank(q, 9, 17, 53, 6, .66); plank(q, 9, 24, 53, 7, .52); slab(q, 9, 17, 3, 14, R.steel, .6); slab(q, 59, 17, 3, 14, R.steel, .5); }); glyphs(g, '№1', 28, 20, '#fff0c8'); wheel(g, 19, 34, 6.5, f); wheel(g, 51, 34, 6.5, f); }],
    scooterFallen: [56, 24, 1, g => { wheel(g, 6, 16, 5, 0); lay(g, q => { hcyl(q, 9, 15, 26, 5, R.lime); q.r(12, 15, 18, 1, INK); }); wheel(g, 40, 18, 5, 1); lay(g, q => tube(q, [[36, 16], [44, 9], [51, 4]], 2, R.steel, { raw: 1 })); lay(g, q => { tube(q, [[46, 1.5], [54, 9]], 1.6, R.iron, { raw: 1 }); }); lay(g, q => ball(q, 42, 10, 2.5, 2.5, R.amber, .15)); g.p(16, 17, '#ffffff').p(17, 17, '#ffffff'); }],
    energyCan: [14, 22, 1, g => { lathe(g, 6.5, 1, 20, y => y < 4 ? 4 + (y - 1) * .5 : y > 18 ? 5 : 5.6, (x, y, k) => tone(y < 3 || y > 18 ? R.steel : y < 6 || y > 15 ? R.violet : R.lime, k + .05, x, y)); g.s(4, 7, ['..aa', '.aa.', 'aaaa', '.aa.', '.a..', 'a...'], { a: '#ffffff' }); g.r(4, 1, 5, 1, INK); }],
    noteA: [14, 18, 1, g => { ball(g, 4.5, 13.5, 3.6, 2.9, ['#a01868', '#e0389c', '#ff70c4', '#ffd0ec'], .1); g.r(7, 2, 2, 12, '#e0389c'); g.poly([[9, 2], [12, 5], [12, 9], [9, 6]], '#ff70c4'); }],
    noteB: [20, 18, 1, g => { for (const x of [4.5, 13.5]) ball(g, x, 13.5, 3.4, 2.8, R.blue, .15); g.r(7, 3, 2, 11, R.blue[3]); g.r(16, 2, 2, 12, R.blue[3]); g.poly([[7, 3], [18, 1], [18, 5], [7, 7]], R.blue[4]); }],
    cloudSpeech: [90, 34, 1, g => { const m = ['#a8b4d0', '#ccd4e8', '#ffffff']; for (const [x, y, rx, ry] of [[14, 14, 12, 10], [76, 14, 12, 10], [28, 9, 13, 8], [45, 8, 14, 7.5], [62, 9, 13, 8], [28, 19, 13, 8], [45, 20, 15, 7.5], [62, 19, 13, 8]]) g.e(x, y, rx, ry, m[2]); g.r(14, 6, 62, 17, m[2]); g.poly([[38, 26], [50, 26], [43, 33]], m[2]); for (let y = 0; y < 34; y++) for (let x = 0; x < 90; x++) if (g.get(x, y) && (!g.get(x, y + 1) || !g.get(x + 1, y + 1) || !g.get(x, y + 2))) g.p(x, y, m[y > 22 || x > 70 ? 0 : 1]); }],
    bar: [70, 80, 1, g => { for (const x of [6, 59]) { lay(g, q => cyl(q, x, 4, 5, 72, R.blue)); lay(g, q => { slab(q, x - 5, 74, 15, 5, R.iron, .6); }); g.r(x, 60, 5, 6, '#ffd84a'); g.r(x, 63, 5, 1, '#c89018'); } lay(g, q => { q.l(11, 18, 19, 9, R.blue[2], 2); q.l(58, 18, 50, 9, R.blue[1], 2); }); lay(g, q => hcyl(q, 3, 5, 64, 4, R.steel, .06)); for (const x of [20, 41]) g.r(x, 5, 8, 4, '#3a3048'); for (const x of [6, 59]) lay(g, q => ball(q, x + 2, 4, 3.4, 3.4, R.red)); }],
    slide: [70, 50, 1, g => { lay(g, q => { slab(q, 1, 1, 68, 48, R.steel, .6); q.r(4, 4, 62, 42, '#f4f6ff'); q.r(4, 4, 62, 8, '#2c58a8'); }); g.r(7, 7, 26, 2, '#ffffff'); g.r(8, 15, 1, 27, '#6c7494'); g.r(8, 41, 54, 1, '#6c7494'); [7, 11, 9, 16, 21].forEach((h, i) => { g.r(12 + i * 10, 41 - h, 7, h, ['#7cbcf8', '#4488dc', '#ffb830', '#4488dc', '#48b428'][i]); g.r(12 + i * 10, 41 - h, 1, h, '#ffffff'); }); lay(g, q => { zig(q, [[12, 33], [24, 28], [34, 30], [46, 21], [57, 16]], '#e43a40', 2); q.poly([[54, 13], [62, 14], [58, 20]], '#e43a40'); }, null); }],
    sawChart: [28, 28, 4, (g, f) => { const c = 13.5, ro = f * Math.PI / 24, P = ['#e43a40', '#ffb830', '#4488dc', '#48b428']; for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) { const u = x - c, v = y - c, d = Math.hypot(u, v), a = Math.atan2(v, u) - ro, s = ((a / (Math.PI / 6)) % 1 + 1) % 1; if (d < 9.8 + (1 - s) * 3.6) g.p(x, y, tone(R.steel, .75 - (u + v) * .02 - s * .25, x, y)); if (d < 8.6) { const t = (((a + f * 1.05) / 6.2832) % 1 + 1) % 1, i = t < .38 ? 0 : t < .62 ? 1 : t < .85 ? 2 : 3; g.p(x, y, d > 7.6 ? INK : mix(P[i], u + v < -5 ? '#ffffff' : '#000000', u + v < -5 ? .35 : u + v > 6 ? .25 : 0)); } if (d < 2.4) g.p(x, y, d < 1.4 ? '#ffffff' : INK); } }],
    helicopterHelmet: [32, 26, 2, (g, f) => { lay(g, q => { q.r(14, 4, 3, 7, R.steel[3]); }); lay(g, q => f ? q.e(15.5, 4, 6, 2, R.steel[4], R.steel[3]) : (q.r(1, 3, 13, 3, R.steel[4]), q.r(17, 3, 13, 3, R.steel[3]))); if (!f) { g.r(1, 3, 4, 3, '#e43a40'); g.r(26, 3, 4, 3, '#e43a40'); } lay(g, q => { ball(q, 15.5, 20, 11.5, 11, R.paper, .08); q.r(0, 21, 32, 5, null); }); lay(g, q => q.r(14, 9, 4, 12, '#f0c030')); g.r(14, 9, 1, 12, '#fff0a0'); lay(g, q => hcyl(q, 2, 20, 28, 4, R.paper)); }],
    sleepZ: [14, 14, 1, g => { g.r(2, 2, 10, 3, '#c8e8ff'); g.poly([[8, 5], [12, 5], [6, 9], [2, 9]], '#9cc8f8'); g.r(2, 9, 10, 3, '#7ca8f0'); }],
    star: [16, 16, 1, g => { const P = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * .6283, r = i % 2 ? 3.2 : 7; P.push([7.5 + Math.cos(a) * r, 8 + Math.sin(a) * r]); } g.poly(P, '#ffd84a'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (g.get(x, y) && x + y > 17) g.p(x, y, '#e89a20'); g.r(6, 5, 2, 3, '#fffbe0'); }],
    dust: [28, 18, 4, (g, f) => { const c = ['#8a7a78', '#c0b0a8', '#f0e6da']; for (const [x, y, r] of [[[14, 13, 4]], [[9, 12, 4], [19, 12, 4]], [[5, 11, 3], [14, 9, 4], [23, 11, 3]], [[4, 9, 2], [13, 5, 2], [24, 8, 2]]][f]) puff(g, x, y, r, c); if (f > 1) for (let y = 0; y < 18; y++) for (let x = 0; x < 28; x++) if (bay(x, y) < (f - 1) * .25) g.d[y * 28 + x] = null; }, null],
    hitSpark: [32, 32, 4, (g, f) => { const c = 15.5; if (f < 3) { const st = (r, k, col) => { const P = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + f * .2, q = i % 2 ? r * k : r * (i % 4 ? .72 : 1); P.push([c + .5 + Math.cos(a) * q, c + .5 + Math.sin(a) * q]); } g.poly(P, col); }; const r = [8, 14, 15][f]; if (f < 2) { st(r, .5, '#ff7a20'); st(r * .78, .5, '#ffd84a'); st(r * .52, .55, '#ffffff'); } else { st(r, .55, '#ff7a20'); st(r * .82, .55, '#ffd84a'); g.e(c, c, 7, 7, null); } } else for (let i = 0; i < 8; i++) { const a = i * .785 + .3; g.l(c + Math.cos(a) * 11, c + Math.sin(a) * 11, c + Math.cos(a) * 14, c + Math.sin(a) * 14, i % 2 ? '#ffd84a' : '#ff7a20', 2); } }],
    ringWave: [80, 20, 4, (g, f) => { const rx = [14, 24, 33, 39][f], ry = rx / 4.2, th = [.42, .3, .22, .13][f]; for (let y = 0; y < 20; y++) for (let x = 0; x < 80; x++) { const d = Math.hypot((x - 39.5) / rx, (y - 9.5) / ry); if (d <= 1 && d > 1 - th && (f < 2 || bay(x, y) > (f - 1) * .28)) g.p(x, y, d > 1 - th * .35 ? '#ff9c2c' : d > 1 - th * .7 ? '#ffe870' : '#ffffff'); } }, null],
  };
  function win(g, open) {
    lay(g, q => { slab(q, 1, 1, 58, 78, R.steel, .55); }); const sky = open ? ['#a8e0ff', '#7cc8f8'] : ['#7098c8', '#4c70a8'];
    for (let y = 5; y < 74; y++) for (let x = 5; x < 55; x++) g.p(x, y, y / 74 > bay(x, y) * .7 + .15 ? sky[0] : sky[1]); for (const [x, h, w] of [[5, 18, 9], [15, 26, 8], [24, 14, 11], [36, 22, 8], [45, 16, 10]]) { g.r(x, 74 - h, w, h, open ? '#5c7cb0' : '#34507c'); for (let j = 3; j < h - 2; j += 4) for (let i = 2; i < w - 1; i += 3) if (rnd(x + i * 7 + j) > .4) g.p(x + i, 74 - h + j, '#ffe8a0'); }
    g.r(4, 4, 52, 1, INK).r(4, 74, 52, 1, INK).r(4, 4, 1, 71, INK).r(55, 4, 1, 71, INK);
    if (!open) { for (let i = 0; i < 34; i++) { for (const o of [0, 1, 2, 3, 9, 10]) { const x = 14 + i * .8 + o, y = 44 - i; if (y > 5 && x < 54) g.p(x, y, bay(x, y) > .35 ? '#e0f0ff' : g.get(Math.round(x), y)); } } lay(g, q => { slab(q, 48, 36, 5, 11, R.paper, .6); hcyl(q, 40, 39, 11, 4, R.red); }); }
    else { lay(g, q => { q.poly([[5, 5], [24, 11], [24, 79], [5, 74]], R.steel[4]); q.poly([[9, 11], [20, 15], [20, 73], [9, 69]], '#c8ecff'); q.r(23, 12, 1, 66, R.steel[2]); }); g.l(11, 40, 18, 26, '#ffffff', 2); lay(g, q => { q.r(20, 40, 3, 9, R.paper[3]); tube(q, [[22, 42], [22, 52]], 1.8, R.red, { raw: 1 }); }); for (const [y, l] of [[22, 20], [34, 26], [50, 22]]) { for (let i = 0; i < l; i++) g.p(28 + i, y + Math.round(Math.sin(i * .35) * 1.6), '#ffffff').p(28 + i, y + 1 + Math.round(Math.sin(i * .35) * 1.6), '#ffffff'); } }
  }
  const shadowCv = memo(w => { const h = Math.max(3, Math.round(w * .26)), g = new Px(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot((x - (w - 1) / 2) / (w / 2), (y - (h - 1) / 2) / (h / 2)); if (d <= 1 && (d < .62 ? (x + y) & 1 || !(x & 1) : (x + y) & 1)) g.p(x, y, INK); } return g.canvas(); });
  const Prop = {
    names: Object.keys(T), frames: n => T[n] ? T[n][2] : 1, shadow: w => shadowCv(Math.max(4, Math.round(w))),
    _g: memo((n, f) => n === 'cork' ? corkSpr() : spr(T[n][0], T[n][1], g => T[n][3](g, f), T[n][4] === undefined ? INK : T[n][4])),
    get(n, f = 0) { if (n === 'shadow') return this.shadow(f || 24); return T[n] ? this._g(n, ((Math.floor(f) % T[n][2]) + T[n][2]) % T[n][2]) : null; },
    size: n => T[n] ? { w: T[n][0], h: T[n][1] } : null,
  };
  return { Bodryak, Prop };
})();
