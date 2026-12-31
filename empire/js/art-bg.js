// Фоны «Пробкового сбора»: 13 сцен. Наружу торчат только BG_IDS и drawBg(id, camX, t, opt).
// Слои рисуются кодом один раз (лениво, при первом показе сцены) и кэшируются; в кадре только drawImage и мелкая живость от t.
// Стена до Y=178, место боя 178–248, передний бордюр 248–270. Всё, что касается пола, едет один к одному с камерой.
const BG_IDS = ['garage', 'yard', 'market', 'road', 'cowork', 'gym', 'office', 'lift', 'city', 'club', 'conveyor', 'tower', 'roof'];
const drawBg = (() => {
  const W = 960, FY = 178, VW = 480, mod = (a, b) => ((a % b) + b) % b, clamp = v => Math.max(0, Math.min(1, +v || 0));
  // --- Растеризатор: тот же Px, но на Uint32Array и с заворотом по X (любая полоса сама собой бесшовная) ---
  const cc = {}, u32 = s => !s ? 0 : typeof s === 'number' ? s : cc[s] || (cc[s] = (a => (255 << 24 | a[2] << 16 | a[1] << 8 | a[0]) >>> 0)(hex(s)));
  const mix = (v, r, g, b, a) => { const x = v & 255, y = v >> 8 & 255, z = v >> 16 & 255; return (255 << 24 | Math.round(z + (b - z) * a) << 16 | Math.round(y + (g - y) * a) << 8 | Math.round(x + (r - x) * a)) >>> 0; };
  class G extends Px {
    constructor(w, h) { super(0, 0); this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
    p(x, y, c) { x = Math.round(x); y = Math.round(y); if (y >= 0 && y < this.h) this.d[y * this.w + mod(x, this.w)] = u32(c); return this; }
    get(x, y) { return y >= 0 && y < this.h ? this.d[y * this.w + mod(x, this.w)] : 0; }
    r(x, y, w, h, c) { c = u32(c); x = Math.round(x); y = Math.round(y); w = Math.round(w); for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = 0; i < w; i++) this.d[j * this.w + mod(x + i, this.w)] = c; return this; }
    // вертикальный градиент с дизерингом
    gr(x, y, w, h, cols) { const n = cols.length - 1, k = cols.map(u32); for (let j = 0; j < h; j++) { const q = Math.min(.9999, (j + .5) / h) * n, i = Math.floor(q); for (let a = 0; a < w; a++) this.p(x + a, y + j, k[i + (q - i > BAYER[((y + j) & 3) * 4 + (x + a & 3)] ? 1 : 0)]); } return this; }
    // дизеринг цветом c с плотностью k (число или функция от u,v 0..1)
    di(x, y, w, h, c, k) { c = u32(c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((typeof k === 'function' ? k(i / w, j / h) : k) > BAYER[((y + j) & 3) * 4 + (x + i & 3)]) this.p(x + i, y + j, c); return this; }
    // свет: ступенчато подмешивает цвет в уже нарисованное (эллипс), прозрачное не трогает
    lit(cx, cy, rx, ry, c, a, st = 4) {
      const [r, g, b] = hex(c); for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.h - 1, cy + ry); y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = 1 - Math.hypot((x - cx) / rx, (y - cy) / ry); if (d <= 0) continue; const q = Math.floor(d * st + BAYER[(y & 3) * 4 + (x & 3)]) / st, i = y * this.w + mod(x, this.w); if (q && this.d[i]) this.d[i] = mix(this.d[i], r, g, b, a * q);
      } return this;
    }
    // ровная тень/тон прямоугольником: k — плотность дизера, a — сила
    ton(x, y, w, h, c, a, k = 1) { const [r, g, b] = hex(c); for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = 0; i < w; i++) if ((typeof k === 'function' ? k((j - y) / h, i / w) : k) > BAYER[(j & 3) * 4 + (x + i & 3)]) { const q = j * this.w + mod(x + i, this.w); if (this.d[q]) this.d[q] = mix(this.d[q], r, g, b, a); } return this; }
    // коробка с обводкой, бликом сверху и тенью справа-снизу
    bx(x, y, w, h, c, li, dk, ln = INK) { this.r(x, y, w, h, ln).r(x + 1, y + 1, w - 2, h - 2, c); if (li) this.r(x + 1, y + 1, w - 2, 1, li); if (dk) this.r(x + 1, y + h - 2, w - 2, 1, dk).r(x + w - 2, y + 1, 1, h - 2, dk); return this; }
    bricks(x, y, w, h, c, li, bw = 12, bh = 6) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const row = Math.floor(j / bh), q = i + (row & 1) * (bw >> 1); if (j % bh === bh - 1 || q % bw === bw - 1) this.p(x + i, y + j, c); else if (li && rnd(row * 31 + Math.floor(q / bw) * 7) > .8) this.p(x + i, y + j, li); } return this; }
    canvas() { const k = mkCanvas(this.w, this.h); k.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0); return k; }
  }
  const sp = (w, h, fn, line = INK) => { const g = new G(w + 2, h); fn(g); if (line) { const o = g.d.slice(), l = u32(line); for (let y = 0; y < h; y++) for (let x = 0; x < g.w; x++) if (!o[y * g.w + x]) { const q = (a, b) => a >= 0 && b >= 0 && a < g.w && b < h && o[b * g.w + a]; if (q(x - 1, y) || q(x + 1, y) || q(x, y - 1) || q(x, y + 1)) g.d[y * g.w + x] = l; } } return g.canvas(); };

  // --- Сцена: список слоёв и живых функций в порядке рисования ---
  class Scene {
    constructor() { this.it = []; }
    lay(f, y, h, fn, post, o = {}) { const g = new G(o.w || W, h); fn(g); const k = g.canvas(); if (post) { const x = k.getContext('2d'); x.imageSmoothingEnabled = false; post(x); } this.it.push({ k, f, y, w: g.w, h, dr: o.dr || 0 }); return g; }
    live(fn) { this.it.push(fn); }
  }
  const blit = (k, off, y, w = k.width) => { for (let x = -mod(Math.floor(off), w); x < VW; x += w) { const a = Math.max(0, -x), n = Math.min(w - a, VW - Math.max(0, x)); if (n > 0) c.drawImage(k, a, 0, n, k.height, x + a, y, n, k.height); } };
  // экранный X предмета с мировой координатой wx в полосе периода w; null — не видно
  const at = (wx, cam, m = 40, w = W) => { const x = mod(wx - Math.floor(cam) + m, w) - m; return x < VW + m ? x : null; };
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

  // --- Общие детали ---
  // пол: спокойный градиент, поперечные линии реже к зрителю, косые швы, бордюр
  function floor(S, o) {
    return S.lay(1, FY, 92, g => {
      g.gr(0, 0, W, 70, o.c); const rows = o.rows || [7, 17, 30, 47], sl = o.sl === undefined ? 34 : o.sl;
      if (o.mark) o.mark(g);
      if (rows.length) for (const y of rows) g.r(0, y, W, 1, o.ln);
      if (o.sp) { const b = [0, ...rows, 70]; for (let k = 0; k + 1 < b.length; k++) for (let x = 0; x < W; x += o.sp) { const s = o.st && k & 1 ? o.sp / 2 : 0; g.l(x + s + sl * b[k] / 70, b[k], x + s + sl * b[k + 1] / 70, b[k + 1], o.ln); } }
      if (o.spk) for (let i = 0; i < 150; i++) { const x = rnd(i + 5) * W, y = 5 + rnd(i + 900) * 63; g.r(x, y, 2 + (y > 35 ? 1 : 0), 1, o.spk); }
      if (o.over) o.over(g);
      g.ton(0, 0, W, 8, '#0a0814', .45, v => 1 - v);
      const [a, b, d, hi] = o.curb; g.r(0, 70, W, 22, b).r(0, 70, W, 1, INK).r(0, 71, W, 1, hi || a).r(0, 72, W, 3, a).r(0, 75, W, 1, d); g.ton(0, 82, W, 10, '#000000', .4, v => v);
      if (o.cs !== 0) for (let x = 0; x < W; x += o.cs || 48) g.r(x, 72, 1, 14, d);
      if (o.front) o.front(g);
    }, o.post);
  }
  // дома на горизонте
  function houses(g, seed, n, hMin, hMax, o) {
    for (let i = 0; i < n; i++) {
      const w = Math.round(W / n * (.7 + rnd(seed + i) * .5)), h = Math.round(hMin + rnd(seed + i + 50) * (hMax - hMin)), x = Math.round(i * W / n + rnd(seed + i + 90) * 8), y = g.h - h, wall = o.c[Math.floor(rnd(seed + i + 7) * (o.c.length - 1))], dk = o.c[o.c.length - 1];
      g.r(x, y, w, h, wall).r(x + w - Math.max(3, w >> 3), y, Math.max(3, w >> 3), h, dk); if (o.top) g.r(x, y, w, 1, o.top);
      if (rnd(seed + i + 3) > .5) g.r(x + 5, y - 5, 7, 5, dk); if (rnd(seed + i + 4) > .6) g.r(x + (w >> 1), y - 12, 1, 12, dk);
      const px = o.px || 6, py = o.py || 7, ww = o.ww || 2, wh = o.wh || 3;
      for (let yy = y + 5; yy < g.h - 2; yy += py) for (let xx = x + 4; xx < x + w - Math.max(3, w >> 3) - ww; xx += px) { const q = rnd(xx * 3.1 + yy * 7.7 + seed); const col = q < o.lit ? o.win[Math.floor(q / o.lit * o.win.length)] : o.off; if (col) { g.r(xx, yy, ww, wh, col); if (o.list && q < o.lit) o.list.push([mod(xx, W), yy, ww, wh, q]); } }
    }
  }
  function cloud(g, seed, n, y0, y1, cs, flat = 6) { for (let i = 0; i < n; i++) { const x = (i + rnd(seed + i) * .7) * g.w / n, y = y0 + rnd(seed + i + 5) * (y1 - y0), s = .6 + rnd(seed + i + 9) * .8; for (const [dx, dy, r] of [[-22, 4, 7], [-9, 0, 10], [6, -3, 12], [21, 3, 8]]) { const q = r * s; for (let b = -q; b <= q; b++) for (let a = -q * 1.5; a <= q * 1.5; a++) if (a * a / 2.25 + b * b < q * q && dy * s + b < flat * s) g.p(x + dx * s + a, y + dy * s + b, b + dy * s > 1.5 * s ? cs[1] : cs[0]); } } }
  function crown(g, x, y, r, cs, seed = 1) { // листва: силуэт из клубков, тон по высоте и форме клубка, границы тонов дизером
    const b = [[0, r * .1, r * .72]]; for (let i = 0; i < 16; i++) { const a = rnd(seed + i) * 6.3, d = r * (.45 + rnd(seed + i + 20) * .3); b.push([Math.cos(a) * d * 1.1, Math.sin(a) * d * .8, r * (.2 + rnd(seed + i + 40) * .16)]); }
    b.sort((p, q) => p[1] - q[1]); for (const [a, d, q] of b) for (let v = -q; v <= q; v++) for (let u = -q; u <= q; u++) if (u * u + v * v <= q * q) { const X = Math.round(x + a + u), Y = Math.round(y + d + v), k = (d + v + (a + u) * .4) / r + (u * .4 + v * .8) / q * .4 + (BAYER[(Y & 3) * 4 + mod(X, 4)] - .5) * .45 + (rnd((X >> 1) * 3.7 + (Y >> 1) * 9.1) - .5) * .5; g.p(X, Y, k < -.42 ? cs[0] : k < .3 ? cs[1] : cs[2]); }
  }
  function tree(g, x, y, h, r, cs, bark = '#3a2830') { g.r(x - 2, y - h, 4, h, bark); crown(g, x, y - h, r, cs, x); }
  function person(col, h, f, extra) { return sp(16, h + 2, g => { const q = h / 30, s = [3, 1, -3, -1][f]; g.e(8, 4 * q, 3 * q, 3.6 * q, col); g.r(8 - 4 * q, 8 * q, 8 * q, 12 * q, col); g.l(7, 19 * q, 7 - s, h, col, 3); g.l(9, 19 * q, 9 + s, h, col, 3); if (extra) extra(g); }, null); }
  function sign(k, s, cx, y, o = {}) { const w = tr(s).length * 8 + 8, h = 14, x = Math.round(cx - w / 2); k.fillStyle = INK; k.fillRect(x - 1, y - 1, w + 2, h + 2); k.fillStyle = o.fr || '#d8c890'; k.fillRect(x, y, w, h); k.fillStyle = o.bg || '#3a2a30'; k.fillRect(x + 1, y + 1, w - 2, h - 2); text(k, s, cx, y + 3, o.c || '#ffe8a8', { align: 'center', shadow: o.sh }); }
  function plant(g, x, y, h, cs = ['#6ab85a', '#3f8a4c', '#2a5c40'], pot = ['#b8684a', '#8a4636']) { // дуги-листья: дальние темнее, к середине светлее
    for (const [i, k] of [[0, 2], [8, 2], [2, 2], [6, 2], [1, 1], [7, 1], [4, 1], [3, 0], [5, 0]]) { const a = -2.75 + i * .295, L = h * (.62 + rnd(x + i) * .3) * (k === 2 ? 1 : .85), dr = Math.abs(Math.cos(a)) * h * .3; for (let q = 0; q <= 40; q++) { const u = q / 40, X = x + Math.cos(a) * L * .72 * u, Y = y - 9 + Math.sin(a) * L * u * (1.15 - .15 * u) + dr * u * u, w = Math.max(1, Math.round(Math.sin(Math.min(1, u * 1.05) * Math.PI) * h * .1 + .6)); g.r(X - (w >> 1), Y - (w >> 1), w, w, cs[k]); if (w > 2) g.p(X, Y - (w >> 1), cs[Math.max(0, k - 1)]); } }
    g.bx(x - 6, y - 10, 12, 10, pot[0], '#d88a68', pot[1]).r(x - 7, y - 11, 14, 4, INK).r(x - 6, y - 10, 12, 2, pot[0]);
  }
  function bottle(g, x, y, col, li, h = 12, cap = '#d8c890', w = 5) { const n = Math.round(h * .35), m = w - 4; g.r(x, y - h + n, w, h - n, INK).r(x + 1, y - h, m + 2, n, INK).r(x + 1, y - h + n + 1, w - 2, h - n - 2, col).r(x + 2, y - h + 1, m, n, col).r(x + 2, y - h + 1, m, 2, cap).r(x + 1, y - h + n + 1, 1, w > 5 ? 4 : 1, li).r(x + 1, y - 5 - (w > 5 ? 2 : 0), w - 2, w > 5 ? 4 : 2, '#e8e0c8'); }
  function jar(g, x, y, col, li, lid = '#c0a050') { g.bx(x, y - 11, 9, 11, col, null, null); g.r(x + 1, y - 13, 7, 2, lid).r(x + 2, y - 8, 1, 5, li).r(x + 1, y - 9, 7, 1, '#d8e0d0'); }
  function crate(g, x, y, w, h, cs = ['#a87444', '#c8945c', '#6e4630']) { g.bx(x, y, w, h, cs[0], cs[1], cs[2]); for (let j = 5; j < h - 1; j += 5) g.r(x + 1, y + j, w - 2, 1, cs[2]); g.r(x + 2, y + 1, 2, h - 2, cs[1]).r(x + w - 5, y + 1, 2, h - 2, cs[1]); }
  function tire(g, x, y, r = 11) { g.e(x, y, r, r, INK).e(x, y, r - 1, r - 1, '#2c2a34', '#1e1c26', '#454250').e(x, y, r * .5, r * .5, INK).e(x, y, r * .38, r * .38, '#5a5866', '#3c3a48'); }
  const strip = (w, h, fn) => { const g = new G(w, h); fn(g); return g.canvas(); };
  const puff = [3, 5, 7, 8].map(r => null), puffs = () => { if (!puff[0]) [3, 5, 7, 8].forEach((r, i) => puff[i] = sp(20, 20, g => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && [1, .8, .5, .25][i] > BAYER[(y + 20 & 3) * 4 + (x + 20 & 3)]) g.p(10 + x, 10 + y, y > r * .3 ? '#949cac' : '#c4ccd4'); }, null)); return puff; };
  const steam = (x, y, t, ph = 0) => { const P = puffs(); for (let i = 0; i < 6; i++) { const q = mod(t + ph + i * 16, 96) / 96; c.globalAlpha = .55; c.drawImage(P[Math.min(3, Math.floor(q * 4))], Math.round(x - 10 + Math.sin(q * 5 + i) * 4), Math.round(y - 10 - q * 38)); } c.globalAlpha = 1; };

  const B = {}; // строители сцен

  // ================= ГАРАЖ =================
  B.garage = S => {
    S.lay(.25, 28, 150, g => { g.gr(0, 0, W, 150, ['#2c2a5c', '#5a3f78', '#a85a7c', '#e89070', '#f8c080']); houses(g, 3, 16, 50, 92, { c: ['#3a2c50', '#443258', '#2c2244'], win: ['#ffd880', '#f8a860'], off: '#2a2040', lit: .3 }); });
    S.lay(1, 0, FY, g => {
      g.gr(0, 0, W, 104, ['#2c222c', '#483438', '#64483e']); g.bricks(0, 0, W, 104, '#3c2c34', '#5a4038', 14, 7);
      g.r(0, 104, W, 74, '#3e544c').r(0, 104, W, 2, '#6a8468').r(0, 106, W, 1, '#2a3a38').di(0, 140, W, 32, '#32443f', (u, v) => v * .9).r(0, 171, W, 7, '#26302e').r(0, 171, W, 1, '#4c6054');
      for (let i = 0; i < 26; i++) g.r(rnd(i) * W, 110 + rnd(i + 60) * 55, 3 + rnd(i + 9) * 6, 1, i & 1 ? '#4c6458' : '#324640');
      g.r(0, 0, W, 6, '#1a141c').r(0, 30, W, 3, '#3a2a28').r(0, 30, W, 1, '#5a4438'); // балка
      // верстак с щитом инструментов
      g.bx(30, 52, 132, 50, '#8a6844', '#a88458', '#5c4430'); for (let y = 57; y < 98; y += 5) for (let x = 36; x < 158; x += 5) g.p(x, y, '#5c4430');
      const tool = '#a8b0bc', td = '#6a7280', hr = '#c8503c'; // гаечные ключи, молоток, пила, отвёртки
      for (let i = 0; i < 4; i++) { const h = 14 + i * 4; g.r(40 + i * 9, 60, 3, h, tool).e(41 + i * 9, 60, 3, 3, tool).p(41 + i * 9, 58, '#8a6844').r(43 + i * 9, 62, 1, h - 2, td); }
      g.r(82, 60, 12, 5, td).r(82, 60, 12, 1, tool).r(87, 65, 3, 22, '#c8945c'); g.poly([[100, 62], [128, 66], [128, 72], [100, 76]], tool).r(100, 76, 26, 1, td); g.bx(126, 62, 9, 14, hr, '#e87858', '#8a3028');
      for (let i = 0; i < 4; i++) { g.r(103 + i * 7, 82, 4, 7, [hr, '#d8a838', '#4a8a6a', '#4a6aa0'][i]).r(104 + i * 7, 89, 1, 8, tool); } g.e(148, 82, 8, 8, INK).e(148, 82, 7, 7, '#c89038').e(148, 82, 4, 4, '#8a6844');
      g.bx(22, 130, 148, 7, '#a87848', '#c89860', '#6a4a34').bx(28, 137, 8, 41, '#6a4a34', '#8a6444').bx(156, 137, 8, 41, '#6a4a34', '#8a6444').bx(110, 137, 46, 24, '#7a5638', '#9a7048', '#52392c').r(112, 148, 42, 1, INK).r(130, 142, 6, 2, tool).r(130, 153, 6, 2, tool);
      g.bx(48, 116, 22, 8, '#4a6a8a', '#7090b0', '#304a64').r(54, 124, 10, 6, '#304a64').bx(40, 114, 10, 12, '#4a6a8a', '#7090b0').r(70, 119, 9, 2, tool); // тиски
      g.bx(94, 112, 30, 18, '#a84a38', '#d87050', '#702c2c').bx(100, 116, 11, 9, '#e8d8a0').e(118, 121, 4, 4, INK).e(118, 121, 3, 3, '#8a8478').r(120, 98, 1, 14, tool); // приёмник
      for (let i = 0; i < 3; i++) jar(g, 134 + i * 10, 130, ['#8a5a38', '#5a7a48', '#a08038'][i], '#e8d8b0');
      // стеллаж с бутылками
      g.r(196, 40, 4, 138, '#4c3a34').r(312, 40, 4, 138, '#4c3a34').r(196, 40, 1, 138, '#7a5e4c').r(312, 40, 1, 138, '#7a5e4c');
      const J = [['#a84838', '#f0a080'], ['#6a8a3c', '#c8e088'], ['#c08a34', '#ffe090'], ['#7a3a5a', '#d890b0'], ['#4a7a70', '#a8d8c0']];
      [72, 102, 134].forEach((y, r) => { g.ton(200, y - 28, 112, 28, '#140e18', .4); for (let i = 0; i < 9; i++) if (rnd(r * 11 + i) > .12) { const q = J[Math.floor(rnd(r * 7 + i * 3) * 5)]; r === 1 ? bottle(g, 204 + i * 12, y, q[0], q[1], 17) : jar(g, 203 + i * 12, y, q[0], q[1]); } g.bx(194, y, 124, 5, '#8a6244', '#b08458', '#5a3e30'); });
      crate(g, 204, 154, 34, 24); crate(g, 240, 150, 36, 28, ['#8a6a48', '#ac8a5c', '#5a4230']); g.bx(282, 146, 26, 32, '#a03c34', '#d06048', '#6c2830').r(288, 142, 12, 5, INK).r(290, 143, 8, 3, '#702c2c').l(286, 152, 303, 170, '#c85848').l(303, 152, 286, 170, '#c85848');
      // плакат с ленивцем
      g.bx(326, 42, 90, 74, '#e8d8a8', '#fff0c8', '#b89c70').bx(331, 47, 80, 48, '#4a8a90', null, null, '#b89c70').di(332, 72, 78, 22, '#356c78', (u, v) => v); g.lit(371, 68, 36, 26, '#ffe8a0', .5); g.r(323, 40, 9, 4, '#c8b888').r(410, 40, 9, 4, '#c8b888');
      // окно
      g.r(428, 44, 76, 56, INK).r(429, 45, 74, 54, '#7a5a44').r(429, 45, 74, 1, '#a88058'); for (const x of [433, 468]) g.r(x, 49, 31, 46, 0).r(x, 71, 31, 2, '#7a5a44'); g.bx(424, 99, 84, 5, '#8a6a4c', '#b08c60', '#5a4230'); jar(g, 436, 99, '#6a8a3c', '#c8e088'); plant(g, 484, 100, 18);
      // шины, велосипед
      for (let i = 0; i < 4; i++) { const y = 168 - i * 10, x = 424 + [0, 2, -1, 1][i]; g.r(x + 1, y, 44, 10, INK).r(x, y + 2, 46, 6, INK).r(x + 2, y + 1, 42, 8, '#2c2a34').r(x + 1, y + 3, 44, 4, '#2c2a34').r(x + 3, y + 1, 40, 1, '#5c5a68').r(x + 2, y + 7, 42, 2, '#1c1a24'); for (let k = 4; k < 42; k += 5) g.r(x + k, y + 3, 2, 3, '#45424f'); } tire(g, 482, 165, 13);
      // ворота гаража: приоткрыты, видно закат
      g.r(540, 40, 180, 138, INK).r(542, 42, 176, 136, '#6a5a50').r(550, 48, 160, 130, 0); for (let y = 48; y < 92; y++) { const q = y % 8; g.r(550, y, 160, 1, q === 7 ? '#2c3a48' : q < 2 ? '#7a90a0' : q < 5 ? '#5a7082' : '#48596c'); } g.r(550, 92, 160, 4, '#2a3440').r(550, 92, 160, 1, '#90a4b0').r(622, 88, 16, 3, INK);
      g.r(550, 166, 160, 12, '#5a3c50').r(550, 166, 160, 1, '#d88868'); for (let i = 0; i < 9; i++) { g.r(542, 52 + i * 14, 6, 7, i & 1 ? '#d8a838' : '#2a2430').r(712, 52 + i * 14, 6, 7, i & 1 ? '#d8a838' : '#2a2430'); }
      // шкаф, коробки, канистры, велосипед на стене
      g.bx(744, 66, 56, 112, '#50687a', '#7890a0', '#344654').r(771, 68, 2, 108, '#344654').r(766, 116, 3, 12, '#c8d0d8').r(776, 116, 3, 12, '#c8d0d8'); for (let i = 0; i < 4; i++) g.r(751, 74 + i * 4, 14, 1, '#344654').r(780, 74 + i * 4, 14, 1, '#344654'); crate(g, 748, 44, 26, 22); g.bx(776, 50, 20, 16, '#b89868', '#d8b888', '#88683c');
      const bk = (x, y) => { for (const d of [0, 46]) { for (let a = 0; a < 6.3; a += .04) { g.p(x + d + Math.cos(a) * 15, y + Math.sin(a) * 15, '#1c1820'); g.p(x + d + Math.cos(a) * 14, y + Math.sin(a) * 14, '#8a8894'); } for (let a = 0; a < 3.1; a += .52) g.l(x + d - Math.cos(a) * 13, y - Math.sin(a) * 13, x + d + Math.cos(a) * 13, y + Math.sin(a) * 13, '#6a5450'); } const f = '#d8583c'; g.l(x, y, x + 14, y - 20, f, 2).l(x + 14, y - 20, x + 38, y - 20, f, 2).l(x + 38, y - 20, x + 22, y + 2, f, 2).l(x + 22, y + 2, x + 14, y - 20, f, 2).l(x, y, x + 22, y + 2, f, 2).l(x + 46, y, x + 37, y - 25, f, 2).r(x + 8, y - 25, 12, 3, INK).l(x + 37, y - 26, x + 45, y - 28, '#c8c8d0', 2); };
      bk(836, 88); g.bx(816, 142, 24, 36, '#4a7a4c', '#7aa868', '#2e5038').r(822, 137, 12, 6, INK).r(824, 139, 8, 3, '#2e5038').l(820, 150, 835, 170, '#6a9a5c').l(835, 150, 820, 170, '#6a9a5c');
      g.bx(850, 128, 60, 50, '#6a4a3a', '#8a6448', '#48322c').bx(855, 133, 24, 18, '#48322c').bx(881, 133, 24, 18, '#48322c').bx(855, 155, 24, 18, '#48322c').bx(881, 155, 24, 18, '#48322c'); for (let i = 0; i < 5; i++) bottle(g, 854 + i * 11, 128, ['#3f7a50', '#8a5a30'][i & 1], '#c8f0b0', 18);
      for (const x of [250, 610, 890]) g.lit(x, 48, 170, 130, '#ffc870', .42, 6);
    }, k => { k.drawImage(ART.sloth[1], 0, 2, 28, 23, 343, 48, 56, 46); text(k, 'ТИХИЙ ЧАС', 371, 101, '#a83c30', { align: 'center' }); });
    const bulb = strip(34, 22, g => { g.poly([[13, 0], [20, 0], [30, 9], [3, 9]], '#3c5a50'); g.r(3, 9, 28, 1, '#7aa088').r(3, 10, 28, 1, INK).e(16.5, 12, 4, 4, '#fff0b0', '#ffd060', '#ffffff'); });
    floor(S, { c: ['#4a3e42', '#5e5050', '#6c5c58'], ln: '#4c4044', sp: 80, sl: 44, rows: [16, 40], spk: '#54474a', curb: ['#7a6860', '#54464a', '#382e36'],
      over: g => { for (const [x, y, w] of [[130, 40, 26], [600, 26, 34], [820, 52, 20]]) g.e(x, y, w, 5, '#4a3f46').e(x - 4, y - 1, w * .6, 3, '#423842'); g.poly([[550, 0], [710, 0], [760, 42], [600, 42]], 0); const q = g.d; for (let i = 0; i < q.length; i++) if (!q[i] && i < W * 70) { const y = Math.floor(i / W), x = i % W; q[i] = u32(1 - y / 42 > BAYER[(y & 3) * 4 + (x & 3)] ? '#a87868' : '#66544f'); } for (const x of [250, 890]) g.lit(x + 20, 26, 130, 40, '#ffc870', .2, 4); } });
    S.live((cam, t) => { for (const [i, wx] of [[0, 250], [1, 610], [2, 890]]) { const x = at(wx, cam); if (x === null) continue; const s = Math.round(Math.sin(t / 50 + i * 2) * 1.4); R(x, 0, 1, 18, INK); R(x + s, 18, 1, 14, INK); if (!(i === 2 && mod(t, 340) < 9 && t >> 1 & 1)) c.drawImage(bulb, x - 17 + s, 31); }
      const x = at(118, cam); if (x !== null && t >> 4 & 1) R(x, 126, 2, 1, '#ff6040'); });
  };

  // ================= ДВОР =================
  B.yard = S => {
    S.lay(0, 0, FY, g => { g.r(0, 80, 480, 98, '#ffe4a0').gr(0, 0, 480, 88, ['#3c3470', '#6a4688', '#b45c84', '#ec8a6c', '#fcc07c', '#ffe4a0']); g.e(292, 60, 22, 22, '#ffe098').e(292, 60, 18, 18, '#fff4c8'); }, null, { w: 480 });
    S.lay(.05, 20, 90, g => cloud(g, 4, 9, 14, 66, ['#f0a088', '#c06a88']), null, { dr: .06 });
    S.lay(.14, 40, 138, g => houses(g, 12, 15, 74, 138, { c: ['#8a5880', '#7c4e7c', '#955f80', '#6a4270'], win: ['#ffe098', '#ffc070', '#fff0c0'], off: '#6c4474', lit: .3, top: '#b87a88' }));
    S.lay(.4, 30, 148, g => { for (let i = 0; i < 15; i++) tree(g, i * 64 + rnd(i) * 26, 148, 96 + rnd(i + 8) * 16, 16 + rnd(i + 3) * 11, ['#6a5a60', '#4c4258', '#38304c'], '#38304c'); });
    S.lay(1, 0, FY, g => {
      const D = [['#8a5040', '#a86a50', '#5e3438'], ['#4a6a5a', '#648670', '#304a48'], ['#9a7440', '#b8925a', '#6a4c34'], ['#50607c', '#6c7e98', '#384258'], ['#7a4858', '#986074', '#523044'], ['#6a6a58', '#88886c', '#4a483e']];
      g.r(0, 84, W, 94, '#6c5260').bricks(0, 84, W, 94, '#584454', '#7a5e66', 14, 7).r(0, 76, W, 9, '#40344a').r(0, 76, W, 1, '#c88878').r(0, 77, W, 2, '#5e4a5c').r(0, 85, W, 3, '#3a2e42');
      for (let i = 0; i < 10; i++) { const x = i * 96 + 10, [a, li, dk] = D[i * 5 % 6]; if (i === 4 || i === 8) continue; g.r(x - 3, 96, 82, 82, INK).r(x - 2, 97, 80, 81, '#4a3c4c').r(x, 100, 76, 78, a); for (let k = 0; k < 76; k += 6) g.r(x + k, 100, 1, 78, li).r(x + k + 4, 100, 2, 78, dk); g.r(x + 37, 100, 2, 78, INK).r(x, 100, 76, 2, dk).r(x, 124, 76, 3, dk).r(x, 124, 76, 1, li).r(x, 158, 76, 3, dk).r(x, 158, 76, 1, li).r(x + 32, 138, 4, 8, INK).r(x + 40, 138, 4, 8, INK).r(x + 35, 141, 7, 6, '#c8a048').r(x + 37, 143, 2, 2, INK); if (i % 3 === 1) { g.r(x + 5, 104, 14, 14, li).r(x + 6, 105, 12, 12, dk); g.r(x + 8, 107, 8, 8, INK); } g.di(x, 160, 76, 18, '#3a2e40', (u, v) => v * .8); }
      // простенок 4: щиток, доска объявлений; 8: лестница
      g.bx(410, 108, 24, 30, '#7a8088', '#a0a8b0', '#50565e').r(414, 118, 16, 1, '#50565e').poly([[422, 121], [417, 129], [421, 129], [419, 135], [427, 126], [423, 126], [426, 121]], '#f0c040'); g.r(421, 88, 2, 20, INK); g.bx(444, 104, 34, 40, '#a87c50', '#c89c68', '#6e4c3c'); for (const [x, y, q] of [[448, 108, '#f0e8d0'], [462, 110, '#e8d080'], [450, 124, '#d8e8d8'], [463, 126, '#f0c8b8']]) { g.r(x, y, 11, 13, q); for (let i = 3; i < 10; i += 3) g.r(x + 2, y + i, 7, 1, '#8a7a78'); }
      for (const x of [800, 822]) g.r(x, 60, 3, 118, INK).r(x + 1, 60, 1, 118, '#a88878'); for (let y = 66; y < 176; y += 9) g.r(801, y, 23, 2, '#8a6e70'); tire(g, 852, 166, 12); tire(g, 846, 148, 10);
      // на крышах: антенны, труба, голуби
      for (const x of [70, 560]) { g.r(x, 44, 2, 32, '#40344a').r(x - 11, 48, 24, 1, '#40344a').r(x - 8, 53, 18, 1, '#40344a').r(x - 5, 58, 12, 1, '#40344a'); } g.bx(244, 58, 14, 19, '#6a4c58', '#a87078', '#4a3448').r(242, 55, 18, 4, INK); for (const x of [150, 160, 338, 680]) g.e(x, 73, 3, 2.4, '#5a4a64').p(x + 3, 71, '#5a4a64').p(x - 4, 73, '#40344a');
      // турник, лавочка, стол
      for (const x of [214, 282]) g.r(x, 98, 5, 80, INK).r(x + 1, 98, 3, 80, '#5a86a8').r(x + 1, 98, 1, 80, '#9ac0d0'); g.r(212, 98, 77, 5, INK).r(213, 99, 75, 3, '#c0c8d0').r(213, 101, 75, 1, '#7a8494');
      g.bx(604, 152, 76, 5, '#b07848', '#d89c60', '#74503c').bx(604, 140, 76, 5, '#b07848', '#d89c60', '#74503c').bx(604, 131, 76, 5, '#b07848', '#d89c60', '#74503c').bx(610, 130, 5, 48, '#50586a', '#7a8494').bx(668, 130, 5, 48, '#50586a', '#7a8494');
      for (const x of [481, 858]) { g.r(x, 34, 5, 144, INK).r(x + 1, 34, 3, 144, '#54485c').r(x + 1, 34, 1, 144, '#8a7484').r(x, 34, 26, 4, INK).r(x + 1, 35, 24, 1, '#8a7484').poly([[x + 16, 38], [x + 28, 38], [x + 32, 44], [x + 12, 44]], '#38304c').r(x + 13, 44, 19, 2, '#fff0b0'); g.lit(x + 22, 104, 46, 74, '#ffd890', .34, 5); }
      g.ton(0, 170, W, 8, '#2a2038', .5, v => v);
    }, k => { for (let i = 0; i < 10; i++) if (i !== 4 && i !== 8) { k.fillStyle = INK; k.fillRect(i * 96 + 51, 106, 24, 12); k.fillStyle = '#d8ccb0'; k.fillRect(i * 96 + 52, 107, 22, 10); text(k, String(12 + i), i * 96 + 55, 108, '#4a3444'); } sign(k, 'ГСК', 334, 60, { bg: '#4a6a5a', fr: '#d8ccb0', c: '#fff0d0' }); });
    S.live((cam, t) => { const x = at(858 + 22, cam); if (x !== null) for (let i = 0; i < 3; i++) R(x - 8 + Math.sin(t / 17 + i * 2.1) * 9, 49 + Math.cos(t / 13 + i * 3) * 5, 1, 1, '#fff0c0'); });
    floor(S, { c: ['#5e4a5c', '#735a62', '#806668'], ln: '#614c5c', rows: [], spk: '#6a5360', curb: ['#a08a88', '#6c5866', '#4a3a50', '#c8a898'],
      over: g => { for (let i = 0; i < 9; i++) { let x = 40 + i * 106, y = 6 + rnd(i) * 40; for (let k = 0; k < 9; k++) { const nx = x + 5 + rnd(i * 9 + k) * 6, ny = y + (rnd(i * 7 + k) - .42) * 7; if (ny < 66) g.l(x, y, nx, ny, '#5a4658'); x = nx; y = ny; } } for (const [x, y, w] of [[330, 34, 44], [770, 46, 52]]) g.e(x, y, w, 8, '#6a5464').e(x, y, w - 3, 6, '#6e5a78').e(x + 6, y + 1, w * .5, 3, '#9a6e80'); for (const x of [503, 880]) g.lit(x, 24, 70, 34, '#ffd890', .24, 4); for (let i = 0; i < 40; i++) { const x = rnd(i + 70) * W; g.l(x, 3, x + (rnd(i) - .5) * 4, -1, '#6a7a58'); } } });
  };

  // ================= РЫНОК =================
  B.market = S => {
    S.lay(0, 0, FY, g => { g.gr(0, 0, 480, FY, ['#78b4d8', '#98cce0', '#c0e0dc', '#f0ecc8', '#ffe8b8']); g.e(96, 74, 17, 17, '#fff8d8'); }, null, { w: 480 });
    S.lay(.05, 14, 80, g => cloud(g, 31, 8, 14, 56, ['#ffffff', '#d4e4e4']), null, { dr: .08 });
    S.lay(.16, 34, 144, g => houses(g, 22, 14, 50, 104, { c: ['#b8b4c0', '#c8b8b4', '#a8acc0', '#989cb4'], win: ['#e8f0f0', '#d8e8f0'], off: '#8c94ac', lit: .25, top: '#e0d8d0' }));
    const T = [['#c85a4c', '#8a3c40'], ['#4a8a9a', '#305e70'], ['#c89a40', '#8a6634'], ['#6a9a58', '#42684a']];
    S.lay(.5, 60, 118, g => { g.r(0, 84, W, 34, '#8c8494').r(0, 84, W, 2, '#b4acb0').bricks(0, 87, W, 31, '#7c7488', '#988e9c', 16, 7); for (let i = 0; i < 12; i++) { const x = i * 80 + rnd(i) * 14, h = 58 + rnd(i + 4) * 24, q = ['#a8909c', '#90a0ac', '#b0a490', '#98a890'][i % 4], d = ['#887484', '#748494', '#908670', '#7c8c78'][i % 4]; g.poly([[x + 4, 118 - h + 14], [x + 35, 118 - h - 6], [x + 66, 118 - h + 14]], q).poly([[x + 35, 118 - h - 6], [x + 66, 118 - h + 14], [x + 42, 118 - h + 14]], d).r(x + 4, 118 - h + 14, 62, 7, d).r(x + 7, 118 - h + 20, 2, h, '#6c6478').r(x + 61, 118 - h + 20, 2, h, '#6c6478').r(x + 9, 118 - 30, 52, 30, '#8c8290').r(x + 9, 118 - 30, 52, 2, '#b4a8ac'); } });
    const ppl = ['#6a6080', '#7a6478', '#5a6a80'].map((q, i) => [0, 1, 2, 3].map(f => person(q, 46 - i * 2, f, i === 1 ? g => g.r(1, 26, 5, 9, q) : null)));
    S.live((cam, t) => { for (let i = 0; i < 6; i++) { const d = i & 1 ? 1 : -1, x = at(i * 170 + d * t * (.32 + i * .03), cam * .7); if (x !== null) { const k = ppl[i % 3][(t >> 3) + i & 3]; if (d < 0) { c.save(); c.translate(Math.round(x) + 18, 0); c.scale(-1, 1); c.drawImage(k, 0, 132); c.restore(); } else c.drawImage(k, Math.round(x), 132); } } });
    const veg = (g, x, y, w, col, li, dk, r = 3) => { for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor((w - 4 - j * r) / (r * 2)); i++) { const X = x + 2 + r + i * r * 2 + j * r, Y = y - j * r * 1.2 - 1; g.e(X, Y, r + .4, r + .2, dk).e(X, Y - .4, r - .2, r - .2, col).p(X - 1, Y - 2, li); } };
    const VG = [['#d8483c', '#ff9a80', '#8a2c34'], ['#6a9c40', '#b0d870', '#3c6438'], ['#d88430', '#ffc070', '#8a4e2c'], ['#7a4a80', '#b088b8', '#4c2c58'], ['#d0b040', '#fff0a0', '#8c6e30'], ['#a8784c', '#d0a878', '#6c4a38']];
    S.lay(1, 0, FY, g => {
      const stall = (x, w, k, a) => {
        const [q, d] = T[k]; g.r(x + 3, 66, 4, 112, INK).r(x + 4, 66, 2, 112, '#8a6a50').r(x + w - 7, 66, 4, 112, INK).r(x + w - 6, 66, 2, 112, '#8a6a50'); g.r(x + 7, 78, w - 14, 58, '#4c4050').di(x + 7, 92, w - 14, 44, '#5e4c58', (u, v) => v * .8);
        g.r(x + 7, 108, w - 14, 3, '#7a5a48'); for (let i = 0; i < (w - 24) / 11; i++) a & 1 ? jar(g, x + 12 + i * 11, 108, VG[(i + a) % 6][0], VG[(i + a) % 6][1]) : g.bx(x + 11 + i * 11, 98, 10, 10, ['#b89868', '#8a9a80', '#a87c70'][i % 3], '#d8c098');
        for (let y = 56; y < 86; y++) { const ww = w * (.86 + Math.min(1, (y - 56) / 26) * .18); for (let e = 0; e < ww; e++) { const i = Math.floor(e / ww * w), st = Math.floor(i / 10) & 1; if (y < 82 + (i % 10 > 1 && i % 10 < 8 ? 4 : i % 10 ? 3 : 1)) g.p(x + w / 2 - ww / 2 + e, y, y > 78 ? (st ? '#c8bca8' : d) : st ? '#ece0c8' : q); } } g.r(x + w * .07, 55, w * .87, 1, INK).r(x + w * .07, 56, w * .87, 1, '#fff4dc'); g.r(x - 1, 78, w + 2, 1, INK);
        g.r(x + 1, 134, w - 2, 44, INK).r(x + 2, 135, w - 4, 43, '#7a5644').r(x + 2, 135, w - 4, 3, '#b8845c'); for (let i = 8; i < w - 4; i += 9) g.r(x + i, 140, 1, 38, '#5a3e3a'); g.di(x + 2, 156, w - 4, 22, '#4a3438', (u, v) => v * .8);
        const n = Math.floor((w - 28) / 32); for (let i = 0; i < n; i++) { const v = VG[(i * 2 + a) % 6], X = x + 4 + i * 32; veg(g, X, 128, 30, ...v); g.bx(X, 127, 30, 11, '#a87c50', '#c89c68', '#74503c'); }
      };
      stall(14, 132, 0, 0); stall(160, 100, 1, 1);
      // ларёк
      g.r(290, 70, 150, 108, INK).r(291, 71, 148, 107, '#5a8a80').r(291, 71, 148, 2, '#8ab8a4').r(434, 71, 5, 107, '#3c6460'); for (let y = 82; y < 178; y += 8) g.r(291, y, 143, 1, '#4c7870');
      g.bx(302, 92, 86, 42, '#2e3a4c', null, null); for (let r = 0; r < 2; r++) { for (let i = 0; i < 7; i++) (i + r) % 3 ? bottle(g, 306 + i * 11, 111 + r * 20, VG[(i + r * 2) % 6][0], VG[(i + r) % 6][1], 14) : jar(g, 305 + i * 11, 111 + r * 20, VG[(i + 1) % 6][0], '#fff0c0'); g.r(303, 111 + r * 20, 84, 1, '#8aa0a8'); } g.l(306, 126, 330, 94, '#5a7088').l(310, 128, 336, 94, '#5a7088');
      g.bx(298, 134, 94, 6, '#c8b890', '#f0e4c0', '#8a7a60').bx(400, 96, 28, 82, '#486e68', '#6c988a', '#304e4c').bx(405, 102, 18, 24, '#2e3a4c').r(402, 138, 4, 6, '#d8c070'); g.r(284, 64, 162, 8, INK).r(285, 65, 160, 5, '#c85a4c').r(285, 65, 160, 1, '#f09078');
      for (let i = 0; i < 3; i++) crate(g, 448 + (i === 2 ? 13 : i * 25), i === 2 ? 138 : 158, 26, 20); veg(g, 462, 138, 26, ...VG[1], 4);
      stall(520, 132, 2, 2); stall(668, 100, 3, 3); stall(800, 132, 0, 4);
      // весы, ящики, зонт
      g.bx(236, 118, 18, 10, '#c8ccd0', '#f0f0f0', '#80848c').r(234, 115, 22, 3, '#8a9098'); g.bx(744, 118, 18, 10, '#c8ccd0', '#f0f0f0', '#80848c').r(742, 115, 22, 3, '#8a9098');
      for (const x of [276, 506, 786, 950]) g.r(x, 28, 4, 150, INK).r(x + 1, 28, 2, 150, '#8a7a80');
      g.ton(0, 168, W, 10, '#2a2438', .5, v => v);
    }, k => { sign(k, 'У БОРИСА', 365, 48, { bg: '#7a2c38', fr: '#f0d890', c: '#fff0b8' }); sign(k, 'МЁД', 214, 140, { bg: '#f0e4c8', fr: '#8a6a50', c: '#a8582c' }); sign(k, 'КВАС', 586, 144, { bg: '#f0e4c8', fr: '#8a6a50', c: '#6a4030' }); sign(k, 'СВЕЖЕЕ', 80, 144, { bg: '#4a6a4c', fr: '#c8b088', c: '#f0f0d0' }); });
    // гирлянда флажков между столбами
    const fl = ['#e05a48', '#f0c050', '#5aa0a8', '#f0e8d8'];
    S.live((cam, t) => { const P = [276, 506, 786, 950, 1236]; for (let s = 0; s < 4; s++) for (let i = 1, n = Math.floor((P[s + 1] - P[s]) / 14); i < n; i++) { const x = at(P[s] + i * 14, cam, 10); if (x === null) continue; const u = i / n, y = 30 + Math.round(Math.sin(u * Math.PI) * 6), w = Math.sin(t / 14 + i * .8) > 0 ? 1 : 0; R(x - 7, y, 14, 1, '#6a5a68'); const q = fl[i % 4]; R(x - 3, y + 1, 7, 3, q); R(x - 2 + w, y + 4, 5, 2, q); R(x - 1 + w, y + 6, 3, 2, q); } });
    floor(S, { c: ['#8a7c80', '#a09088', '#aa9a8c'], ln: '#908286', sp: 40, sl: 30, rows: [9, 21, 36, 53], st: 1, curb: ['#c8b8a0', '#8a7c80', '#645a68', '#e8dcc0'],
      over: g => { for (let i = 0; i < 16; i++) { const x = rnd(i + 44) * W, y = 8 + rnd(i + 12) * 54; g.e(x, y, 3, 1.4, i & 1 ? '#7e946c' : '#98a870'); } } });
  };

  // ================= СПУСК =================
  B.road = S => {
    S.lay(0, 0, FY, g => { g.gr(0, 0, 480, FY, ['#5a9cd0', '#84bce0', '#b4dce4', '#f0ecd0']); }, null, { w: 480 });
    S.lay(.03, 16, 80, g => cloud(g, 71, 8, 12, 60, ['#ffffff', '#cfe0ea']), null, { dr: .1 });
    S.lay(.06, 70, 108, g => { for (let x = 0; x < W; x++) { const a = x / W * 6.2832, h = 62 + Math.sin(a * 2 + 1) * 14 + Math.sin(a * 5) * 7, h2 = 38 + Math.sin(a * 3) * 10 + Math.sin(a * 7 + 2) * 5; g.r(x, 108 - h, 1, h, '#92b8c8'); if (rnd(x >> 1) > .4) g.p(x, 108 - h - 1, '#92b8c8'); g.r(x, 108 - h2, 1, h2, '#78a4a8').r(x, 108 - h2, 1, 2, '#8cb8b0'); } });
    S.lay(.18, 44, 134, g => houses(g, 41, 17, 40, 92, { c: ['#a8b0c4', '#b8b0b8', '#98a4bc', '#8490ac'], win: ['#d8ecf4'], off: '#7484a4', lit: .3, top: '#d4d8dc' }));
    // дома террасами: крыши ступеньками уходят вниз, у высокого брандмауэра счёт начинается снова
    S.lay(.55, 14, 164, g => {
      const C = [['#c08878', '#96645c'], ['#c8a878', '#9a7c5c'], ['#88a48c', '#64806c'], ['#a894a8', '#80708c'], ['#c89c8c', '#987468']], RF = ['#8a5058', '#5e6880', '#7a5a50'];
      for (let i = 0; i < 12; i++) { const s = i % 6, x = i * 80, y = 26 + s * 12, [a, d] = C[(i * 3 + (i > 5)) % 5]; g.r(x, y, 80, 164, a).r(x + 70, y, 10, 164, d).r(x, y, 1, 164, d); g.poly([[x - 3, y], [x + 12, y - 13], [x + 70, y - 13], [x + 84, y]], RF[i % 3]).r(x - 3, y, 87, 2, '#4a3c50').r(x + 12, y - 13, 58, 1, '#c89890'); g.bx(x + 20, y - 24, 9, 14, d, a, '#5a4858'); for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { const X = x + 9 + q * 21, Y = y + 11 + r * 27; if (Y > 160) continue; g.r(X - 1, Y - 1, 13, 17, '#e8dcc8').r(X, Y, 11, 15, '#506880').r(X, Y, 11, 5, '#7c9cb0').r(X + 5, Y, 1, 15, '#e8dcc8').r(X - 2, Y + 16, 15, 2, d); if (rnd(i * 9 + r * 3 + q) > .7) g.r(X, Y + 10, 11, 5, '#c86858').r(X, Y + 9, 11, 2, '#6a9a58'); } }
    });
    S.lay(1, 0, FY, g => {
      for (let i = 0; i < 12; i++) crown(g, i * 80 + 30, 146 + (i % 3) * 4, 17, ['#7cac60', '#528a54', '#386a4c'], i * 3 + 1);
      g.r(0, 150, W, 28, '#8c8490').r(0, 148, W, 3, '#c0b4b0').r(0, 151, W, 1, '#5c5468').bricks(0, 152, W, 26, '#746c7c', '#9a9098', 20, 9).ton(0, 168, W, 10, '#2a2438', .5, v => v);
      // столбы с проводами
      for (let i = 0; i < 4; i++) { const x = i * 240 + 40; g.r(x, 20, 6, 158, INK).r(x + 1, 20, 4, 158, '#6e5c5c').r(x + 1, 20, 1, 158, '#a08880').r(x - 12, 34, 30, 4, INK).r(x - 11, 35, 28, 2, '#6e5c5c'); for (const q of [-10, 2, 14]) g.r(x + q, 30, 2, 4, '#d8e8e8'); for (let k = 0; k < 240; k++) for (const [o, y] of [[-9, 30], [15, 30]]) g.p(x + o + k, y + Math.sin(k / 240 * Math.PI) * 13, '#4c4458'); }
      // знаки стоянки (синие и квадратные: красный треугольник в игре значит опасность), тумба
      for (const x of [150, 630]) { g.r(x + 13, 106, 3, 72, INK).r(x + 14, 106, 1, 72, '#b8c0c8').r(x + 2, 96, 25, 26, INK).r(x + 3, 97, 23, 24, '#f8f0d8').r(x + 5, 99, 19, 20, '#3a78c0').r(x + 5, 99, 19, 1, '#7cb0e8').r(x + 10, 102, 3, 14, '#f8f0d8').r(x + 13, 102, 5, 3, '#f8f0d8').r(x + 13, 108, 5, 3, '#f8f0d8').r(x + 17, 103, 3, 7, '#f8f0d8'); }
      for (const x of [370, 860]) { g.bx(x, 118, 30, 60, '#5c8078', '#88b0a0', '#3c5854').bx(x + 3, 124, 24, 38, '#e8dcc0').r(x - 2, 114, 34, 5, INK).r(x - 1, 115, 32, 3, '#88b0a0'); g.e(x + 15, 137, 7, 6, '#8fc4f0', '#5a8fd6').r(x + 6, 148, 18, 2, '#c85a4c').r(x + 6, 153, 14, 1, '#8a7a78').r(x + 6, 156, 16, 1, '#8a7a78'); }
      for (const x of [520, 780]) { g.r(x, 128, 5, 50, INK).r(x + 1, 128, 3, 50, '#c85a4c'); for (let y = 134; y < 176; y += 12) g.r(x + 1, y, 3, 6, '#f0e8d8'); }
    });
    let last = 0, v = 0;
    floor(S, { c: ['#555468', '#646274', '#6c6a78'], ln: '#5c5a6c', rows: [], spk: '#5e5c6c', cs: 24, curb: ['#d8d0c0', '#8c8490', '#5c5468', '#f8f0e0'],
      over: g => { g.r(0, 5, W, 1, '#8c8a94'); for (let x = 0; x < W; x += 96) g.poly([[x, 33], [x + 46, 33], [x + 49, 37], [x + 3, 37]], '#a8a498'); }, front: g => { for (let x = 0; x < W; x += 48) g.r(x, 72, 24, 3, '#c85a4c').r(x, 71, 24, 1, '#f09078'); } });
    S.live((cam, t) => { const d = Math.abs(cam - last); last = cam; v += ((d > 60 ? 0 : d) - v) * .2; const n = Math.min(14, Math.floor((v - 2) * 3)); for (let i = 0; i < n; i++) { const w = 30 + rnd(i) * 60; R(mod(rnd(i + 9) * 700 - t * (9 + rnd(i + 4) * 8), 600) - 100, 34 + rnd(i + 30) * 140, w, 1, i % 3 ? '#e8f0f0' : '#b8d0dc'); } });
  };

  // ================= КОВОРКИНГ =================
  B.cowork = S => {
    S.lay(.12, 30, 120, g => { g.gr(0, 0, W, 120, ['#7ab8d0', '#a8d4d8', '#e0ecd8']); houses(g, 61, 16, 30, 86, { c: ['#98a8c0', '#a8a8b8', '#8c9cb4', '#7888a4'], win: ['#e0f0f0'], off: '#7486a4', lit: .35, top: '#d0dcdc' }); });
    S.lay(1, 0, FY, g => {
      g.gr(0, 0, W, 130, ['#3a2e3c', '#5a4448', '#74564e']); g.bricks(0, 0, W, 130, '#4c3a42', '#805f54', 14, 7); g.r(0, 130, W, 48, '#3c4a58').r(0, 128, W, 3, '#8a7264').r(0, 128, W, 1, '#b89880').r(0, 172, W, 6, '#283440').r(0, 172, W, 1, '#54687a'); for (let x = 0; x < W; x += 32) g.r(x, 133, 1, 39, '#32404e');
      g.r(0, 0, W, 10, '#241c28').r(0, 22, W, 5, '#4a5460').r(0, 22, W, 1, '#7c8894').r(0, 27, W, 1, INK); for (let x = 20; x < W; x += 60) g.r(x, 20, 4, 9, '#5c6874'); // труба под потолком
      const win = x => { g.r(x, 40, 104, 84, INK).r(x + 1, 41, 102, 82, '#38404c').r(x + 1, 41, 102, 1, '#7c8894'); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) g.r(x + 5 + i * 33, 45 + j * 39, 29, 35, 0); g.bx(x - 4, 123, 112, 5, '#c0a888', '#e8d4b0', '#86705c'); }; win(20); win(500); win(824);
      // доска со стикерами
      g.bx(156, 44, 106, 70, '#e4e8e4', '#ffffff', '#a8b0b4', '#50586a').r(158, 114, 102, 3, '#8a94a0'); const st = ['#f0d058', '#f08a78', '#88c878', '#78b8d8', '#e8a0c8']; for (let q = 0; q < 3; q++) g.r(160 + q * 34, 58, 24, 1, '#50586a').r(191 + q * 34, 57, 1, 54, '#b8c0c4'); for (let i = 0; i < 17; i++) { const x = 160 + (i % 3) * 34 + rnd(i) * 14, y = 61 + Math.floor(i / 3) * 8 + rnd(i + 5) * 2; g.r(x, y, 10, 9, '#a8a8a8').r(x, y, 9, 8, st[i * 3 % 5]).r(x + 2, y + 2, 5, 1, '#50586a').r(x + 2, y + 4, 4, 1, '#50586a'); }
      // дверной турник
      g.r(290, 60, 66, 118, INK).r(291, 61, 64, 117, '#a87c54').r(291, 61, 64, 1, '#d0a470').r(297, 67, 52, 111, '#2c2834').gr(298, 68, 50, 110, ['#2c2834', '#443c48', '#5a4c50']); g.r(297, 80, 52, 4, INK).r(297, 81, 52, 2, '#c8d0d8').r(306, 80, 7, 4, '#c85a4c').r(333, 80, 7, 4, '#c85a4c');
      // стеллаж с книгами и кубками
      const shelf = (x, w) => { for (const y of [58, 84, 110]) { g.ton(x, y - 20, w, 20, '#140e18', .35); let q = x + 3, i = 0; while (q < x + w - 8) { const b = 3 + Math.floor(rnd(q + y) * 3), h = 11 + Math.floor(rnd(q * 3 + y) * 7); if (rnd(q + y * 2) > .16) g.r(q, y - h, b, h, ['#b85a4c', '#5a8a80', '#c8a050', '#6a6a98', '#d8ccb0'][(i * 3 + y) % 5]).r(q, y - h, 1, h, '#2c2430').r(q + 1, y - h + 3, b - 1, 1, '#f0e0b8'); q += b; i++; } g.bx(x - 2, y, w + 4, 4, '#b08458', '#d8ac78', '#74543c'); } }; shelf(384, 88); shelf(716, 86);
      plant(g, 372, 178, 40); plant(g, 484, 178, 44); plant(g, 700, 178, 40); plant(g, 812, 178, 46, ['#88b860', '#588c50', '#34604c'], ['#d8d0c0', '#a098a0']);
      // столы с ноутбуками
      const desk = (x, w, n) => { g.bx(x, 142, w, 6, '#b88c60', '#e0b884', '#7c5c44').bx(x + 5, 148, 4, 30, '#30343e', '#5c6470').bx(x + w - 9, 148, 4, 30, '#30343e', '#5c6470'); for (let i = 0; i < n; i++) { const X = x + 14 + i * 44; g.bx(X, 124, 26, 17, '#8a94a0', '#c0c8d0').r(X + 2, 126, 22, 13, '#1c3440'); for (let k = 0; k < 5; k++) g.r(X + 4 + (k % 3) * 2, 127 + k * 2, 5 + rnd(X + k) * 10, 1, ['#68d8a8', '#e8c870', '#78b8d8'][k % 3]); g.r(X - 2, 140, 30, 2, '#a8b0b8'); g.r(X + 32, 136, 5, 6, '#e8e0d0').r(X + 37, 137, 2, 3, '#e8e0d0'); g.bx(X + 4, 150, 18, 4, '#c86850', '#f09878').bx(X + 6, 140 - 0, 0, 0, INK).r(X + 12, 154, 3, 18, '#30343e').r(X + 6, 171, 15, 2, '#30343e').r(X + 5, 173, 2, 3, INK).r(X + 20, 173, 2, 3, INK); } }; desk(24, 104, 2); desk(152, 118, 2); desk(390, 82, 1); desk(506, 180, 4); desk(830, 106, 2);
      // кресло-мешок, гири
      for (const [a, b, q, w] of [[746, 163, 26, 15], [742, 150, 15, 11]]) g.e(a, b, q, w, INK); g.e(746, 163, 25, 14, '#b87838', '#8c5830').e(742, 150, 14, 10, '#c88c48', null, '#e8b468').e(738, 160, 17, 9, '#c88c48', '#b87838', '#e8b468').l(726, 164, 744, 170, '#8c5830').l(744, 170, 764, 164, '#8c5830').r(720, 174, 52, 4, INK).r(722, 174, 48, 3, '#8c5830');
      // неоновый человечек на перекладине под вывеской
      g.r(636, 84, 46, 2, '#ffd890').l(652, 86, 656, 95, '#58d0c0', 2).l(666, 86, 662, 95, '#58d0c0', 2).e(659, 92, 3, 3, '#58d0c0').l(659, 96, 659, 106, '#58d0c0', 3).l(658, 106, 655, 114, '#58d0c0', 2).l(660, 106, 664, 113, '#58d0c0', 2); g.lit(659, 98, 40, 32, '#58d0c0', .22, 4); for (const x of [778, 792]) g.e(x, 172, 6, 6, INK).e(x, 172, 5, 5, '#4a4858', '#302e3c', '#7c7a8c').r(x - 3, 161, 7, 2, INK).r(x - 4, 162, 2, 5, INK).r(x + 3, 162, 2, 5, INK);
      for (const x of [76, 211, 430, 594, 760, 880]) g.lit(x, 66, 74, 76, '#ffd890', .3, 5);
    }, k => { { const w = tr('ТУРНИК').length * 16; k.fillStyle = INK; k.fillRect(659 - w / 2 - 4, 47, w + 8, 26); k.fillStyle = '#f0a050'; k.fillRect(659 - w / 2 - 3, 48, w + 6, 24); k.fillStyle = '#1c2c3c'; k.fillRect(659 - w / 2 - 2, 49, w + 4, 22); text(k, 'ТУРНИК', 659, 52, '#ffd890', { align: 'center', scale: 2, shadow: '#a85c30' }); } text(k, 'ПЛАН', 209, 47, '#c85a4c', { align: 'center' }); });
    const lamp = strip(28, 16, g => { g.poly([[10, 0], [18, 0], [26, 11], [2, 11]], '#e0a040'); g.poly([[15, 0], [18, 0], [26, 11], [19, 11]], '#a86c30'); g.r(2, 11, 24, 1, INK).r(6, 12, 16, 2, '#fff4c0'); });
    S.live((cam, t) => { for (const wx of [76, 211, 430, 594, 760, 880]) { const x = at(wx, cam); if (x === null) continue; R(x, 8, 1, 24, INK); c.drawImage(lamp, x - 14, 32); } for (const wx of [38, 82, 166, 210, 404, 520, 564, 608, 652, 844, 888]) { const x = at(wx, cam); if (x === null) continue; const q = (t >> 3) + wx & 15; R(x + 4, 137, Math.min(18, q + 1), 1, '#68d8a8'); if (wx % 3 === 0) { const s = mod(t + wx * 3, 70); R(x + 34 + (s >> 4 & 1), 134 - (s >> 3), 1, 2, '#c8c0c0'); } } });
    floor(S, { c: ['#6c5450', '#84665a', '#907062'], ln: '#735850', sp: 96, sl: 40, rows: [8, 18, 30, 45, 60], st: 1, curb: ['#b89070', '#74584e', '#4c3a40', '#e0b88c'], over: g => { for (const x of [76, 211, 430, 594, 760, 880]) g.lit(x + 14, 20, 60, 26, '#ffd890', .16, 3); } });
  };

  // ================= СПОРТПЛОЩАДКА =================
  B.gym = S => {
    S.lay(0, 0, FY, g => { g.gr(0, 0, 480, FY, ['#281c50', '#4c2868', '#8c3474', '#d8506c', '#f88860', '#ffc070']); for (let i = 0; i < 30; i++) g.p(rnd(i) * 480, 20 + rnd(i + 70) * 45, '#d8b0d8'); g.lit(172, 104, 110, 60, '#ffc070', .5, 5); g.e(172, 104, 28, 28, '#ffb060').e(172, 104, 24, 24, '#ffe8a8'); for (let y = 104; y < 132; y += 6) g.r(142, y, 60, (y - 92) >> 3, '#f87860'); }, null, { w: 480 });
    S.lay(.04, 30, 90, g => cloud(g, 90, 8, 18, 70, ['#d86080', '#8c3c78'], 4), null, { dr: -.05 });
    S.lay(.1, 34, 144, g => houses(g, 81, 13, 44, 104, { c: ['#6a3468', '#743868', '#5c2c60', '#4c2458'], win: ['#ffd080', '#ffa860', '#ffe8b0'], off: '#532858', lit: .34, top: '#b04c70' }));
    S.lay(.28, 30, 148, g => houses(g, 101, 9, 34, 96, { c: ['#42245a', '#3c2050', '#482860', '#2c1844'], win: ['#ffc868', '#f89058', '#a8d0e0', '#ffe8b0'], off: '#30194a', lit: .36, px: 9, py: 10, ww: 4, wh: 5, top: '#7c3868' }));
    S.lay(.6, 78, 100, g => { for (let i = 0; i < 17; i++) crown(g, i * 57 + rnd(i) * 20, 70 + rnd(i + 3) * 14, 24, ['#4c2c58', '#34204c', '#24163c'], i * 5); g.r(0, 84, W, 16, '#24163c'); });
    S.lay(1, 0, FY, g => {
      // рабица
      for (let y = 66; y < 172; y++) for (let x = 0; x < W; x++) { const a = (x + y) % 10, b = mod(x - y, 10); if (!a || !b) g.p(x, y, y < 120 ? '#6c5478' : '#584468'); }
      g.r(0, 64, W, 3, '#9a7c94').r(0, 66, W, 1, INK).r(0, 170, W, 8, '#3c2c48').r(0, 170, W, 1, '#8c6880'); for (let x = 0; x < W; x += 96) g.r(x, 60, 5, 118, INK).r(x + 1, 60, 3, 118, '#6c5878').r(x + 1, 60, 1, 118, '#b894a8');
      const bar = (x, w, y, col = ['#d8a040', '#f8d888', '#8c5c38']) => { for (const q of [x, x + w]) g.r(q, y - 4, 6, 182 - y, INK).r(q + 1, y - 3, 4, 181 - y, col[0]).r(q + 1, y - 3, 1, 181 - y, col[1]).r(q + 4, y - 3, 1, 181 - y, col[2]); g.r(x - 2, y, w + 10, 5, INK).r(x - 1, y + 1, w + 8, 3, '#b8b4c4').r(x - 1, y + 1, w + 8, 1, '#f0e8f0'); };
      bar(36, 58, 86); bar(100, 58, 100); bar(560, 66, 84, ['#5890a8', '#a0d0d8', '#386078']); bar(632, 58, 100, ['#5890a8', '#a0d0d8', '#386078']);
      // шведская стенка
      for (const x of [204, 254]) g.r(x, 74, 6, 104, INK).r(x + 1, 75, 4, 103, '#c8584c').r(x + 1, 75, 1, 103, '#f09070'); for (let y = 82; y < 172; y += 11) g.r(209, y, 46, 4, INK).r(209, y + 1, 46, 2, '#b8b4c4');
      // щит с кольцом
      g.r(400, 56, 6, 122, INK).r(401, 56, 4, 122, '#786888').r(401, 56, 1, 122, '#b8a0b8').bx(374, 42, 58, 38, '#e0d4d8', '#ffffff', '#a08898').bx(392, 56, 22, 16, '#e0d4d8', null, null, '#c8483c').r(391, 80, 24, 3, INK).r(392, 80, 22, 2, '#f07840'); for (let i = 0; i < 5; i++) g.l(393 + i * 5, 83, 396 + i * 3.4, 97, '#d8ccd8').l(413 - i * 5, 83, 410 - i * 3.4, 97, '#d8ccd8');
      // брусья, лавка, шина
      for (const x of [466, 516]) { g.r(x, 130, 5, 48, INK).r(x + 1, 131, 3, 47, '#d8a040'); } g.r(456, 128, 76, 5, INK).r(457, 129, 74, 2, '#d8d0dc');
      g.bx(738, 150, 74, 6, '#a86848', '#d89468', '#6c4038').bx(746, 156, 5, 22, '#4c4058', '#786888').bx(800, 156, 5, 22, '#4c4058', '#786888'); for (let i = 0; i < 4; i++) { const x = 850 + i * 20; for (let a = 3.14; a < 6.29; a += .03) for (let r = 8; r < 14; r++) g.p(x + Math.cos(a) * r, 178 + Math.sin(a) * r * 1.3, r === 8 || r === 13 ? INK : ['#c8584c', '#d8a040', '#5890a8', '#68985c'][i]); }
      g.r(904, 30, 5, 148, INK).r(905, 30, 3, 148, '#54446c').r(905, 30, 1, 148, '#8c7494').bx(892, 26, 30, 10, '#54446c', '#8c7494').r(894, 35, 26, 2, '#fff4d0'); g.lit(907, 100, 80, 90, '#ffe0a0', .3, 5);
    }, k => sign(k, 'НЕ ВИСНИ', 320, 96, { bg: '#2c4868', fr: '#e0d4d8', c: '#f8f0e0' }));
    floor(S, { c: ['#6a3c4c', '#804a50', '#8c5454'], ln: '#744450', rows: [], spk: '#75434e', curb: ['#a07080', '#5c3c58', '#3c2648', '#d89890'],
      over: g => { const l = '#b88880'; g.r(0, 12, W, 1, l).r(0, 58, W, 2, l); for (const x of [0, 480]) g.l(x + 60, 12, x + 88, 58, l, 2); for (const x of [402]) for (let a = 0; a < 3.15; a += .008) g.r(x + Math.cos(a) * 92, 13 + Math.sin(a) * 34, 2, 1, l); g.lit(920, 22, 100, 40, '#ffe0a0', .2, 4); } });
    S.live((cam, t) => { const x = at(907, cam); if (x !== null) for (let i = 0; i < 4; i++) R(x + Math.sin(t / 19 + i * 1.7) * 13, 43 + Math.cos(t / 11 + i * 2.3) * 6, 1, 1, '#fff4d0'); });
  };

  // ================= ОПЕНСПЕЙС =================
  B.office = S => {
    const warm = strip(480, FY, g => g.gr(0, 0, 480, FY, ['#e0b088', '#f0c898', '#f8dcac', '#fce8c0'])), cold = strip(480, FY, g => { g.gr(0, 0, 480, FY, ['#5a84b8', '#7ca4cc', '#a8c8dc', '#d0e4e8']); });
    S.live((cam, t, o) => { const q = clamp(o.open); if (q < 1) c.drawImage(warm, 0, 0); if (q > 0) { c.globalAlpha = q; c.drawImage(cold, 0, 0); c.globalAlpha = 1; } });
    S.lay(.04, 24, 80, g => cloud(g, 17, 8, 14, 60, ['#f8f0ec', '#c8ccdc']), null, { dr: .15 });
    S.lay(.08, 40, 138, g => houses(g, 130, 15, 50, 116, { c: ['#a0a4c0', '#aca8bc', '#949cbc', '#808cb0'], win: ['#e0e8f0', '#f0e0c8'], off: '#7c86ac', lit: .35, top: '#ccd0dc' }));
    S.lay(.2, 40, 138, g => houses(g, 150, 10, 40, 104, { c: ['#6c7ca4', '#7480a0', '#647098', '#50608c'], win: ['#c8dcec', '#f0dcb0'], off: '#50608c', lit: .35, px: 8, py: 9, ww: 4, wh: 4, top: '#98a8c4' }));
    // занавески: 6 фаз × 3 силы ветра
    const cur = [0, 1, 2].map(a => [0, 1, 2, 3, 4, 5].map(f => strip(72, 108, g => { for (let y = 0; y < 100; y++) { const u = y / 100, d = [0, 14, 34][a] * u * u + Math.sin(f / 6 * 6.283 - u * 5) * [1, 5, 9][a] * u, w = 17 + Math.sin(f / 6 * 6.283 - u * 4) * a * 2 * u; for (let x = 0; x < w; x++) { const q = Math.floor(x + u * 2) % 6; g.p(4 + x + d, y - d * .22, q < 2 ? '#f0e8dc' : q < 5 ? '#d4c8c4' : '#a89ca8'); } g.p(4 + d, y - d * .22, '#8c8098').p(4 + w + d, y - d * .22, '#8c8098'); } })));
    S.lay(1, 0, FY, g => {
      g.r(0, 0, W, 34, '#c8c4c4').r(0, 0, W, 20, '#a8a4ac').r(0, 33, W, 2, '#68687c').r(0, 26, W, 1, '#e8e4dc'); for (let x = 0; x < W; x += 48) g.r(x, 0, 1, 26, '#908c9c'); for (let x = 24; x < W; x += 96) g.r(x, 16, 40, 5, '#fff8e0').r(x, 21, 40, 1, '#68687c');
      g.r(0, 136, W, 42, '#8c8c9c').r(0, 134, W, 3, '#d8d4d0').r(0, 137, W, 1, '#5c5c70').di(0, 138, W, 34, '#7a7a8e', (u, v) => v).r(0, 172, W, 6, '#4c4c64').r(0, 172, W, 1, '#8c8ca4');
      for (let x = 0; x < W; x += 96) { g.r(x, 34, 9, 144, INK).r(x + 1, 34, 7, 144, '#b8b4bc').r(x + 1, 34, 2, 144, '#e8e4e4').r(x + 6, 34, 2, 144, '#84849c'); }
      // батареи под окнами
      for (let x = 24; x < W; x += 96) for (let i = 0; i < 8; i++) g.r(x + i * 7, 142, 6, 18, '#d0ccd0').r(x + i * 7 + 5, 142, 1, 18, '#5c5c70').r(x + i * 7, 142, 1, 18, '#f0ecec');
    });
    // створки: закрытая рама уезжает вбок по мере opt.open
    const sash = strip(44, 100, g => { g.r(0, 0, 44, 100, '#50586c').r(3, 3, 38, 94, 0).r(1, 1, 42, 1, '#a0a8b8').r(1, 1, 1, 98, '#a0a8b8'); for (let i = 0; i < 40; i++) { const y = 60 - i; if (i & 1) g.p(5 + i * .8, y + 10, '#e8f0f4').p(7 + i * .8, y + 10, '#e8f0f4'); } g.r(37, 46, 3, 10, '#e8e4e4').r(37, 46, 1, 10, INK); });
    S.live((cam, t, o) => { const q = clamp(o.open), a = q < .08 ? 0 : q < .6 ? 1 : 2, d = Math.round(q * 34); for (let i = 0; i < 10; i++) { const x = at(i * 96 + 9, cam, 96); if (x === null) continue; c.drawImage(sash, x + d, 35); c.drawImage(sash, x + 43, 35); if (q > .3) for (let k = 0; k < 2; k++) R(x + 8 + mod(t * 3 + i * 13 + k * 30, 40), 60 + k * 31 + (i * 7) % 12, 12, 1, '#f0f8fc'); c.drawImage(cur[a][(t / (a ? 6 : 16) + i * 2 | 0) % 6], x - 4, 32); R(x - 4, 34, 26, 3, '#68687c'); } });
    S.lay(1, 96, 82, g => {
      const y0 = 96, desk = (x, k) => { g.bx(x, 138 - y0, 84, 6, '#c8b498', '#f0dcb8', '#8c7c70').bx(x + 3, 144 - y0, 78, 26, '#7484a0', '#98a8c0', '#50607c').r(x + 4, 170 - y0, 4, 8, INK).r(x + 76, 170 - y0, 4, 8, INK); for (const q of [10, 50]) { g.bx(x + q, 116 - y0, 26, 18, '#40485c', '#7884a0').r(x + q + 2, 118 - y0, 22, 13, k & 1 ? '#7cb8c8' : '#a8c8b0').r(x + q + 11, 134 - y0, 4, 3, '#40485c').r(x + q + 7, 137 - y0, 12, 1, '#40485c'); for (let i = 0; i < 4; i++) g.r(x + q + 4, 120 - y0 + i * 3, 6 + rnd(x + q + i) * 11, 1, i ? '#486888' : '#f8f4e0'); } if (k % 3) { for (let i = 0; i < 4; i++) g.r(x + 38 + (i & 1), 136 - y0 - i * 2, 9, 1, '#f8f4ec').r(x + 38, 137 - y0 - i * 2, 9, 1, '#a8a4b0'); } else plant(g, x + 43, 138 - y0, 13); }; for (const [i, x] of [18, 112, 310, 404, 598, 692, 838].entries()) desk(x, i);
      // кулер
      const cl = x => g.bx(x, 130 - y0, 22, 48, '#e0dce0', '#ffffff', '#a09cac').bx(x + 4, 138 - y0, 14, 14, '#686c84').r(x + 6, 140 - y0, 3, 4, '#5890d0').r(x + 13, 140 - y0, 3, 4, '#d85848').bx(x + 2, 106 - y0, 18, 22, '#80b8d8', '#c8e8f4', '#5088b0').r(x + 7, 127 - y0, 8, 4, '#5088b0').r(x + 4, 109 - y0, 2, 14, '#d8f0f8'); cl(222); cl(794);
      plant(g, 268, 82, 44, ['#78a868', '#508058', '#345c50'], ['#d8d0c8', '#a098a0']); plant(g, 562, 82, 40, ['#78a868', '#508058', '#345c50'], ['#d8d0c8', '#a098a0']);
      // принтер
      g.bx(510, 134 - y0, 36, 44, '#b8b4c0', '#e0dce4', '#807c90').bx(508, 126 - y0, 40, 10, '#686c84', '#9498ac').r(514, 122 - y0, 26, 4, '#f8f4ec').r(516, 146 - y0, 24, 2, INK).r(518, 148 - y0, 20, 5, '#f8f4ec');
    });
    floor(S, { c: ['#5a6078', '#686e84', '#72788c'], ln: '#606680', sp: 48, sl: 30, rows: [9, 21, 36, 53], curb: ['#98a0b4', '#5c6480', '#404660', '#c0c8d8'], over: g => { for (let i = 0; i < 10; i++) { const x = i * 96 + 12; g.ton(x, 9, 0, 0, '#ffffff', 0); for (let y = 6; y < 66; y++) g.ton(x + Math.round(y * .43), y, 72, 1, '#f8e8c8', .13); } } });
    const pap = [[9, 6], [9, 4], [7, 2], [9, 5]].map(([w, h], i) => strip(12, 8, g => { g.poly([[0, 0], [w, i & 1 ? 1 : 0], [w + 1, h], [1, h]], '#fcf8f0'); if (h > 3) g.r(2, 2, w - 3, 1, '#a0a4b8'); }));
    S.live((cam, t, o) => { const q = clamp(o.open), n = Math.round(q * 22); for (let i = 0; i < n; i++) { const s = 1.4 + rnd(i) * 2.2, x = mod(rnd(i + 40) * 560 + t * s - cam, 560) - 40, y = 60 + rnd(i + 80) * 120 + Math.sin(t / 24 + i * 1.9) * 16; c.drawImage(pap[(t / 7 + i | 0) & 3], Math.round(x), Math.round(y)); } });
  };

  // ================= ГРУЗОВОЙ ЛИФТ =================
  B.lift = S => {
    const H = 540, back = strip(480, H, g => { g.r(0, 0, 480, H, '#1c1c2c'); g.bricks(0, 0, 480, H, '#151522', '#232336', 24, 12); for (let i = 0; i < 4; i++) { const x = 60 + i * 120; g.r(x - 5, 0, 10, H, '#262a3c').r(x - 5, 0, 1, H, '#3c4258'); } for (let y = 0; y < H; y += 90) g.r(0, y, 480, 8, '#2a2e40').r(0, y, 480, 1, '#444a60'); });
    const shaft = new G(480, H);
    for (let f = 0; f < 3; f++) {
      const y = f * 180, g = shaft; g.r(0, y, 480, 26, '#4a4650').r(0, y, 480, 2, '#7c7478').r(0, y + 24, 480, 2, INK).r(0, y + 12, 480, 1, '#383540'); for (let x = 10; x < 480; x += 24) g.r(x, y + 5, 3, 3, '#8c8484').r(x + 1, y + 6, 2, 2, '#2c2a34'); // перекрытие-балка
      for (const x of [0, 150, 312, 462]) { g.r(x, y, 18, 180, INK).r(x + 1, y, 16, 180, '#5a5058').r(x + 1, y, 3, 180, '#887878').r(x + 13, y, 4, 180, '#3c3844'); for (let k = 8; k < 180; k += 20) g.r(x + 7, y + k, 3, 3, '#a89888').p(x + 9, y + k + 2, '#2c2a34'); }
      // раскосы
      for (const [a, b] of [[18, 150], [330, 462]]) if (f !== 1) { g.l(a, y + 28, b, y + 178, INK, 8).l(a, y + 28, b, y + 178, '#4c4650', 6).l(a, y + 26, b, y + 176, '#6c6468', 1); }
      // этажные ворота
      const d = [['#7c5a40', '#a07c54', '#50382e'], ['#48645c', '#688a78', '#2e4442'], ['#6c4450', '#905c64', '#482c3a']][f]; g.r(170, y + 54, 140, 126, INK).r(172, y + 56, 136, 124, '#3a3844'); for (let i = 0; i < 2; i++) { const x = 176 + i * 65; g.r(x, y + 60, 63, 120, d[0]); for (let k = 0; k < 63; k += 9) g.r(x + k, y + 60, 1, 120, d[1]).r(x + k + 6, y + 60, 2, 120, d[2]); g.r(x + 14, y + 80, 34, 26, INK).gr(x + 15, y + 81, 32, 24, f === 1 ? ['#68b0b0', '#407880'] : ['#ffd880', '#e8984c']); g.r(x + 30, y + 80, 2, 26, INK); }
      g.r(172, y + 172, 136, 8, '#d0a038'); for (let k = 0; k < 136; k++) for (let j = 0; j < 8; j++) if ((k + j) % 16 < 8) g.p(172 + k, y + 172 + j, '#28242e');
      // окно-лампа и щиток на боковых пролётах
      if (f === 1) { for (const x of [40, 352]) { g.bx(x, y + 60, 86, 70, '#3c3844', '#6c6468').gr(x + 4, y + 64, 78, 62, ['#38506c', '#50788c', '#88b0a8']); for (let i = 0; i < 6; i++) g.bx(x + 6 + i * 13, y + 126 - 14 - (i * 7) % 22, 11, 14 + (i * 7) % 22, '#4c3c40', '#7c5c50'); g.r(x + 42, y + 62, 2, 66, INK); } }
      for (const x of [86, 396]) { g.bx(x - 9, y + 32, 20, 9, '#50505e', '#888894').r(x - 7, y + 40, 16, 4, '#ffe8a0'); g.lit(x + 1, y + 76, 62, 66, '#ffc870', .42, 5); } g.lit(240, y + 92, 80, 56, f === 1 ? '#78d0d0' : '#ffc870', .3, 4);
    }
    const sk = shaft.canvas(), sx = sk.getContext('2d'); // вывески «ЭТАЖ N» живые, их рисует ride.js
    const cb = strip(12, 24, g => { g.r(0, 0, 5, 24, INK).r(1, 0, 3, 24, '#6c6878'); for (let y = 0; y < 24; y++) g.p(1 + (y >> 1) % 3, y, '#a8a4b0'); });
    S.live((cam, t) => {
      const y = mod(Math.floor(t * 1.5), H), y2 = mod(Math.floor(t * .6), H); c.drawImage(back, 0, y2 - H); c.drawImage(back, 0, y2); c.drawImage(sk, 0, y - H); c.drawImage(sk, 0, y);
      const q = mod(Math.floor(t * 3), 24); for (const x of [136, 338]) for (let j = -24; j < 156; j += 24) c.drawImage(cb, x, j + q > 0 ? j + q : j + q);
    });
    S.lay(0, 126, 52, g => { // ограждение платформы
      for (const y of [4, 22]) g.r(0, y, 480, 5, INK).r(0, y + 1, 480, 3, '#c89838').r(0, y + 1, 480, 1, '#f0d078'); for (let x = 6; x < 480; x += 58) g.r(x, 0, 7, 52, INK).r(x + 1, 1, 5, 51, '#a87c34').r(x + 1, 1, 1, 51, '#f0d078'); g.r(0, 42, 480, 10, '#3c3a48').r(0, 42, 480, 1, '#8c8898').r(0, 41, 480, 1, INK);
      for (let y = 9; y < 41; y++) for (let x = 0; x < 480; x++) if (!g.get(x, y) && (!((x + y) % 8) || !mod(x - y, 8))) g.p(x, y, '#38343f');
    }, null, { w: 480 });
    const fl = []; const tmp = { lay: (f, y, h, fn, post) => { const g = new G(W, h); fn(g); fl.push(g.canvas()); return g; } };
    floor(tmp, { c: ['#454655', '#535464', '#5c5d6c'], ln: '#3e3f4e', sp: 80, sl: 34, rows: [22, 46], curb: ['#d0a038', '#4c4a58', '#2c2a38', '#f8e090'], cs: 80,
      mark: g => { for (let y = 3; y < 70; y += 5) for (let x = (y % 2) * 5; x < W; x += 10) g.r(x + Math.round(y * .48), y, 3, 1, '#5e6070'); }, front: g => { for (let k = 0; k < W; k++) for (let j = 0; j < 4; j++) if ((k + j) % 20 < 10) g.p(k, 71 + j, '#28242e'); } });
    S.live((cam, t) => { c.drawImage(fl[0], 0, 0, 480, 92, 0, FY, 480, 92); const on = t % 60 < 30; for (const x of [12, 462]) { R(x - 1, 112, 9, 14, INK); R(x, 116, 7, 8, on ? '#ff7040' : '#802c28'); R(x + 1, 113, 5, 3, on ? '#ffc890' : '#a04438'); } });
  };

  // ================= НОЧНОЙ ГОРОД =================
  B.city = S => {
    const N = ['#ff4a90', '#40d8e8', '#ffc840', '#a868ff', '#58e890'];
    S.lay(0, 0, FY, g => g.gr(0, 0, 480, FY, ['#0c0a20', '#181438', '#2c1c50', '#4c2868', '#6c3070']), null, { w: 480 });
    S.lay(.08, 20, 158, g => houses(g, 210, 16, 96, 152, { c: ['#241c48', '#2a2050', '#201840', '#1a1438'], win: ['#c890c0', '#7888c8', '#e8c088'], off: 0, lit: .3, top: '#4c3478' }));
    S.lay(.3, 20, 158, g => { houses(g, 230, 10, 96, 140, { c: ['#18143a', '#1c1640', '#141030', '#100c28'], win: ['#ffc868', '#78c8d8', '#e87898'], off: '#201a44', lit: .32, px: 8, py: 9, ww: 3, wh: 4, top: '#443070' }); for (let i = 0; i < 7; i++) { const x = 40 + i * 137, y = 34 + rnd(i) * 26, q = N[i % 5]; g.bx(x, y, 13, 42, '#100c20', null, null, q); for (let k = 0; k < 4; k++) g.r(x + 4, y + 5 + k * 9, 5, 5, q).r(x + 5 + (k & 1), y + 6 + k * 9, 2, 2, '#100c20'); g.lit(x + 6, y + 20, 34, 40, q, .3, 4); } });
    const SG = [['ЛОМБАРД СНОВ', 96, 60, 2], ['ШАШЛЫК 24', 287, 58, 0], ['КАРАОКЕ', 502, 62, 3], ['АПТЕКА', 660, 60, 4], ['БОДРЯК', 868, 56, 1]];
    const wall = S.lay(1, 0, FY, g => {
      const F = [['#2c2444', '#3a2e54'], ['#342440', '#443050'], ['#24284a', '#30365c'], ['#30243c', '#40304c'], ['#28203e', '#382c50']], X = [0, 192, 420, 584, 776, 960];
      for (let i = 0; i < 5; i++) { const x = X[i], w = X[i + 1] - x - (i & 1 ? 38 : 0), y = [46, 40, 48, 44, 40][i], [a, li] = F[i], q = N[SG[i][3]]; g.r(x, y, w, 178 - y, a).bricks(x, y, w, 178 - y, '#1e1834', li, 14, 7).r(x, y - 3, w, 4, INK).r(x, y - 2, w, 2, '#54407c').r(x, y, 2, 178 - y, INK);
        g.r(x + 6, 84, w - 12, 4, '#1a1430').r(x + 6, 84, w - 12, 1, '#54407c');
        // витрина, дверь
        const vw = w - 78; g.bx(x + 14, 98, vw, 62, '#14102a', null, null, INK).r(x + 15, 99, vw - 2, 1, '#6c5494').gr(x + 16, 100, vw - 4, 58, [['#4c3038', '#a86848'], ['#5c2c48', '#c05868'], ['#38285c', '#7848a0'], ['#1c4844', '#489880'], ['#1c3c5c', '#3c88a8']][i]); g.r(x + 14 + (vw >> 1), 99, 3, 60, INK);
        for (let k = 0; k < Math.floor(vw / 15) - 1; k++) { const X = x + 22 + k * 15, h = 10 + rnd(i * 9 + k) * 20; if (i === 3 || i === 0) bottle(g, X, 158, '#241c3c', q, Math.round(h)); else { g.e(X + 4, 158 - h, 4, 4, '#1c1630').r(X, 162 - h, 9, h - 4, '#1c1630'); } } g.l(x + 22, 150, x + 52, 102, li).l(x + 27, 150, x + 57, 102, li);
        g.bx(x + w - 54, 100, 36, 78, '#1c1630', '#54407c').bx(x + w - 49, 106, 26, 38, i & 1 ? '#6c3c50' : '#345870', null, null).r(x + w - 25, 144, 3, 8, '#d8c890'); g.r(x + 8, 164, vw + 10, 14, '#181230').r(x + 8, 164, vw + 10, 1, '#443468');
        g.lit(x + 14 + vw / 2, 74, vw * .8, 46, q, .4, 5); }
      for (const x of [390, 746]) { g.r(x, 120, 30, 58, '#1c1634').bricks(x, 120, 30, 58, '#141028', '#2c2448', 10, 6).r(x - 8, 118, 38, 3, INK).r(x - 8, 119, 38, 1, '#54407c'); } for (const x of [186, 578]) { g.r(x, 60, 5, 118, INK).r(x + 1, 60, 3, 118, '#443c60').r(x + 1, 60, 1, 118, '#8c80a8').e(x + 2, 56, 7, 7, INK).e(x + 2, 56, 6, 6, '#ffe8b0', '#e8a868', '#ffffff'); g.lit(x + 2, 60, 54, 60, '#ffd8a0', .34, 5); }
      for (let i = 0; i < 5; i++) { const x = [170, 372, 572, 728, 950][i], y = [46, 40, 48, 44, 40][i]; g.r(x, y, 3, 178 - y, INK).r(x + 1, y, 1, 178 - y, '#443468'); }
      g.r(0, 172, W, 6, '#141026').r(0, 172, W, 1, '#4c3c70');
    }, k => { for (const [s, x, y, q] of SG) { const w = tr(s).length * 8 + 12; k.fillStyle = INK; k.fillRect(x - w / 2 - 2, y - 2, w + 4, 20); k.fillStyle = N[q]; k.fillRect(x - w / 2, y, w, 16); k.fillStyle = '#120c24'; k.fillRect(x - w / 2 + 1, y + 1, w - 2, 14); text(k, s, x, y + 4, N[q], { align: 'center' }); } });
    const off = SG.map(([s, , , q]) => { const w = tr(s).length * 8 + 12, k = mkCanvas(w, 16), x = k.getContext('2d'); x.fillStyle = '#120c24'; x.fillRect(0, 0, w, 16); x.fillStyle = '#4c3c60'; x.fillRect(0, 0, w, 1); x.fillRect(0, 15, w, 1); text(x, s, w / 2, 4, '#5c486c', { align: 'center' }); return k; });
    floor(S, { c: ['#241f3c', '#2c2748', '#332d52'], ln: '#28223f', rows: [14, 34], sp: 96, sl: 36, curb: ['#6c5c90', '#2c2448', '#1a1430', '#a088c0'],
      mark: g => { // отражения вывесок и витрин: зеркало стены, размытое по вертикали
        for (let x = 0; x < W; x++) for (let y = 0; y < 70; y++) { let r = 0, e = 0, b = 0; const sx = x + Math.round(Math.sin(y * .9) * (1 + y / 24)); for (let q = -7; q <= 7; q++) { const v = wall.get(sx + (q & 1), 160 - Math.floor(y * 1.6) + q); r += (v & 255) / 15; e += (v >> 8 & 255) / 15; b += (v >> 16 & 255) / 15; } if (Math.max(r, e, b) > 70) { const i = y * W + x, k = (y % 4 ? .5 : .22) * (1 - y / 80); g.d[i] = mix(g.d[i], Math.round(r / 12) * 12, Math.round(e / 12) * 12, Math.round(b / 12) * 12, k); } }
        for (const [s, x, , q] of SG) g.lit(x, 34, 60, 30, N[q], .3, 5); },
      over: g => { for (const [x, y, w] of [[150, 40, 46], [430, 26, 38], [640, 52, 50], [880, 34, 42]]) { for (let a = 0; a < 6.3; a += .01) g.p(x + Math.cos(a) * w, y + Math.sin(a) * 6, '#4c4274'); g.lit(x, y, w, 6, '#7868b0', .3, 3); } } });
    S.live((cam, t) => {
      SG.forEach(([s], i) => { const b = i === 1 ? mod(t, 190) < 40 && t >> 2 & 1 : i === 3 ? mod(t, 260) > 244 : i === 4 ? mod(t, 90) > 78 : 0; if (b) { const w = off[i].width, x = at(SG[i][1] - w / 2, cam, w); if (x !== null) c.drawImage(off[i], Math.round(x), SG[i][2]); } });
      const x = at(762, cam); if (x !== null) steam(x, 172, t);
      c.fillStyle = '#8c88c8'; for (let i = 0; i < 70; i++) { const s = 5 + (i % 3) * 1.5, y = mod(rnd(i) * 300 + t * s, 300) - 20, x = mod(rnd(i + 90) * 520 - t * s * .25 - cam * .8, 520) - 20; c.fillRect(Math.round(x), Math.round(y), 1, 5 + i % 3 * 2); }
      c.fillStyle = '#a8a4d8'; for (let i = 0; i < 12; i++) { const q = t / 14 + i * .37, n = Math.floor(q), f = q - n, x = at(rnd(n * 13 + i) * W, cam), y = 184 + rnd(n * 7 + i + 5) * 58; if (x !== null && f < .6) { const r = 1 + Math.floor(f * 6); c.fillRect(Math.round(x) - r, Math.round(y), 1, 1); c.fillRect(Math.round(x) + r, Math.round(y), 1, 1); if (f < .2) c.fillRect(Math.round(x), Math.round(y) - 2, 1, 2); } }
    });
  };

  // ================= КРЫША КЛУБА =================
  B.club = S => {
    S.lay(0, 0, FY, g => { g.gr(0, 0, 480, FY, ['#080a22', '#101440', '#241c5c', '#442470']); for (let i = 0; i < 60; i++) g.p(rnd(i) * 480, rnd(i + 40) * 80, i % 4 ? '#7078b8' : '#e0e0ff'); for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y < 170 && (x + 5) ** 2 + (y + 4) ** 2 > 125) g.p(396 + x, 52 + y, '#f0e8c8'); }, null, { w: 480 });
    // город: окна гаснут по списку, гашение дорисовывается в тот же холст
    const town = (f, y, h, seed, n, hm, hx, o) => { const list = [], g = new G(W, h); houses(g, seed, n, hm, hx, { ...o, list }); const lit = g.canvas(), k = mkCanvas(W, h), x = k.getContext('2d'); x.drawImage(lit, 0, 0); list.sort((a, b) => a[4] * 7919 % 1 - b[4] * 7919 % 1); let cur = 0;
      S.live((cam, t, op) => { const want = Math.round(clamp(op.sleep) * list.length); if (want < cur) { x.clearRect(0, 0, W, h); x.drawImage(lit, 0, 0); cur = 0; } if (want > cur) { x.fillStyle = o.off; for (; cur < want; cur++) { const q = list[cur]; x.fillRect(q[0], q[1], q[2], q[3]); } } blit(k, cam * f, y); }); };
    const beam = [-1, 1].map(d => strip(240, 176, g => { for (let y = 0; y < 176; y++) { const w = 3 + (170 - y) * .2; for (let x = -w; x <= w; x++) if ((1 - Math.abs(x / w)) * (.25 + y / 420) > BAYER[(y & 3) * 4 + (Math.round(120 + x + d * (170 - y) * .5) & 3)]) g.p(120 + d * (170 - y) * .5 + x, y, d < 0 ? '#8048b0' : '#3878a8'); } }));
    town(.06, 50, 128, 310, 18, 40, 108, { c: ['#241c50', '#2a2058', '#201848', '#1a143e'], win: ['#e8b878', '#a890d8', '#78b0d0'], off: '#1c1642', lit: .4, top: '#403078' });
    S.live((cam, t, o) => { const b = o.beat === undefined ? mod(t, 30) / 30 : mod(+o.beat || 0, 1), z = clamp(o.sleep); if (z > .8) return; for (const [i, wx] of [[0, 130], [1, 420], [0, 700], [1, 900]]) { if (b > .55 && i) continue; const x = at(wx + Math.sin(t / 60 + wx) * 24, cam * .5, 130); if (x !== null) c.drawImage(beam[i], Math.round(x) - 120, 0); } });
    town(.16, 62, 116, 330, 11, 34, 98, { c: ['#1a1440', '#1e1748', '#161038', '#120c30'], win: ['#ffd070', '#ff98a0', '#88d8e0', '#ffe8b0'], off: '#130d32', lit: .42, px: 8, py: 8, ww: 4, wh: 4, top: '#3c2868' });
    const bc = [['#ff5898', '#ffd0e0'], ['#ffc840', '#fff4c0'], ['#48d0e8', '#d8ffff'], ['#90e060', '#f0ffd0']], garl = [0, 1].map(p => strip(320, 60, g => { for (let s = 0; s < 2; s++) for (let k = 0; k <= 160; k++) { const y = 2 + Math.sin(k / 160 * Math.PI) * 26; g.p(s * 160 + k, y, '#403458'); if (k % 16 === 8) { const i = (k >> 4) + s * 10, on = (i & 1) === p, [a, b] = bc[i % 4], X = s * 160 + k; if (on) g.di(X - 7, Math.round(y) - 3, 16, 16, a, (u, v) => .5 - Math.hypot(u - .5, v - .5)); g.r(X - 1, y + 1, 3, 1, INK).r(X - 1, y + 2, 4, 5, on ? a : '#54406c').r(X, y + 3, 2, 2, on ? b : '#806898'); } } }));
    S.live((cam, t, o) => blit(garl[o.beat === undefined ? t / 30 & 1 : mod(+o.beat || 0, 1) < .5 ? 0 : 1], cam, 40));
    S.lay(1, 0, FY, g => {
      g.r(0, 142, W, 36, '#3a2c50').r(0, 138, W, 5, INK).r(0, 139, W, 3, '#806898').r(0, 139, W, 1, '#c0a0c8').bricks(0, 143, W, 29, '#2c2240', '#483860', 16, 7).r(0, 172, W, 6, '#201832');
      for (let x = 0; x < W; x += 160) g.r(x, 40, 4, 102, INK).r(x + 1, 40, 2, 102, '#5c4c78'); // мачты гирлянд
      const spk = (x, y, w, h) => { g.bx(x, y, w, h, '#241e34', '#5c5078', '#16121f'); const r = w / 2 - 5; g.e(x + w / 2, y + h - r - 5, r + 1, r + 1, '#5c5078').e(x + w / 2, y + h - r - 5, r, r, '#16121f').e(x + w / 2, y + h - r - 5, r * .7, r * .7, '#342c48', '#241e34').e(x + w / 2, y + 9, 5, 5, '#5c5078').e(x + w / 2, y + 9, 4, 4, '#16121f'); };
      for (const x of [186, 666]) { spk(x, 128, 44, 50); spk(x + 3, 84, 38, 45); spk(x + 50, 136, 38, 42); }
      // выход на крышу с дверью
      g.r(420, 74, 100, 104, INK).r(421, 75, 98, 103, '#4c3864').bricks(421, 84, 98, 94, '#3c2c54', '#5c4474', 14, 7).r(416, 70, 108, 7, INK).r(417, 71, 106, 4, '#806898').bx(450, 104, 40, 74, '#7c3458', '#b0507c', '#4c2040').bx(456, 112, 28, 18, '#ffb0a0', '#ffe0c0', '#e87888').r(482, 142, 4, 6, '#e8c870'); g.lit(470, 100, 56, 50, '#ff70a0', .32, 5);
      // вентиляция, бочки, ящики
      g.bx(330, 118, 56, 60, '#5c6480', '#8c94b0', '#3c4460'); for (let i = 0; i < 6; i++) g.r(336, 126 + i * 4, 44, 2, '#3c4460'); g.e(358, 162, 11, 11, INK).e(358, 162, 10, 10, '#3c4460'); g.l(350, 154, 366, 170, '#8c94b0', 2).l(366, 154, 350, 170, '#8c94b0', 2);
      crate(g, 60, 150, 36, 28, ['#6c4c58', '#987078', '#443044']); crate(g, 98, 156, 28, 22, ['#6c4c58', '#987078', '#443044']); for (let i = 0; i < 4; i++) bottle(g, 63 + i * 8, 150, '#347868', '#98f0c0', 14); crate(g, 840, 150, 40, 28, ['#6c4c58', '#987078', '#443044']);
      g.r(580, 30, 3, 112, INK).r(581, 30, 1, 112, '#806898'); for (const y of [40, 52, 64]) g.r(568, y, 27, 1, '#806898');
    }, k => { const s = 'НЕ СПАТЬ!', w = tr(s).length * 8 + 14; k.fillStyle = INK; k.fillRect(470 - w / 2 - 2, 46, w + 4, 22); k.fillStyle = '#ff5898'; k.fillRect(470 - w / 2, 48, w, 18); k.fillStyle = '#1c1030'; k.fillRect(470 - w / 2 + 2, 50, w - 4, 14); text(k, s, 470, 53, '#ffb0d0', { align: 'center' }); });
    const cone = strip(26, 26, g => g.e(13, 13, 12, 12, '#806898').e(13, 13, 10, 10, '#241e34').e(13, 13, 7, 7, '#5c4c78', '#342c48'));
    S.live((cam, t, o) => { const b = o.beat === undefined ? mod(t, 30) / 30 : mod(+o.beat || 0, 1), z = clamp(o.sleep); if (b < .25 && z < .9) for (const wx of [186, 666]) { const x = at(wx, cam, 60); if (x !== null) c.drawImage(cone, x + 9, 148); } });
    floor(S, { c: ['#362c4c', '#40345a', '#483c64'], ln: '#392f50', rows: [12, 28, 48], sp: 80, sl: 36, curb: ['#806898', '#3a2c50', '#241a38', '#c0a0c8'], over: g => { for (const [x, q] of [[80, '#ff5898'], [240, '#48d0e8'], [400, '#ffc840'], [560, '#ff5898'], [720, '#48d0e8'], [880, '#ffc840']]) g.lit(x, 30, 84, 32, q, .2, 4); } });
  };

  // ================= ЦЕХ РОЗЛИВА =================
  B.conveyor = S => {
    S.lay(.3, 0, FY, g => { g.gr(0, 0, W, FY, ['#16242c', '#22383e', '#305050', '#3c605a']); for (let i = 0; i < 12; i++) { const x = i * 80; g.r(x + 8, 40, 46, 138, '#28444a').r(x + 8, 40, 5, 138, '#3e6460').r(x + 46, 40, 8, 138, '#1c343c').e(x + 31, 40, 23, 9, '#32525a', '#28444a', '#4c7470').r(x + 8, 80, 46, 2, '#1c343c').r(x + 8, 120, 46, 2, '#1c343c').r(x + 28, 0, 6, 32, '#28444a').r(x + 60, 0, 4, 178, '#1c3038'); } });
    const P = (g, x0, y0, x1, y1, w, [a, li, dk]) => { if (y0 === y1) g.r(x0, y0, x1 - x0, w, INK).r(x0, y0 + 1, x1 - x0, w - 2, a).r(x0, y0 + 2, x1 - x0, 1, li).r(x0, y0 + w - 3, x1 - x0, 2, dk); else g.r(x0, y0, w, y1 - y0, INK).r(x0 + 1, y0, w - 2, y1 - y0, a).r(x0 + 2, y0, 1, y1 - y0, li).r(x0 + w - 3, y0, 2, y1 - y0, dk); }, fl = (g, x, y, w, h) => g.bx(x, y, w, h, '#8c9890', '#c8d0c0', '#58645f');
    const CU = ['#b07040', '#e8a870', '#744430'], GR = ['#5c8478', '#90b8a4', '#3a5850'], RD = ['#a84c40', '#d87c60', '#6c3034'];
    S.lay(1, 0, FY, g => {
      g.r(0, 30, W, 6, INK).r(0, 31, W, 3, '#4c6864').r(0, 31, W, 1, '#789890'); for (let x = 0; x < W; x += 120) { g.r(x, 30, 12, 148, INK).r(x + 1, 30, 10, 148, '#4c6864').r(x + 1, 30, 2, 148, '#789890').r(x + 8, 30, 3, 148, '#30484a'); }
      P(g, 0, 40, W, 40, 11, CU); P(g, 0, 56, W, 56, 8, GR); for (const x of [90, 330, 560, 800]) fl(g, x, 38, 6, 15); for (const x of [180, 420, 700, 900]) fl(g, x, 54, 5, 12);
      // котлы
      const tank = (x, q) => { P(g, x + 26, 50, x + 26, 78, 11, CU); g.r(x, 80, 64, 60, INK).r(x + 1, 81, 62, 58, q[0]).r(x + 5, 81, 5, 58, q[1]).r(x + 50, 81, 13, 58, q[2]).di(x + 38, 81, 12, 58, q[2], .5).e(x + 32, 81, 32, 10, INK).e(x + 32, 81, 31, 9, q[0]).e(x + 32, 79, 24, 5, q[1]).e(x + 34, 80, 23, 5, q[0]).r(x, 96, 64, 2, q[2]).r(x, 122, 64, 2, q[2]); g.e(x + 26, 109, 8, 8, INK).e(x + 26, 109, 7, 7, '#f0e8d0').r(x + 26, 109, 1, 1, INK); for (let k = 0; k < 5; k++) g.p(x + 26 + Math.cos(3.14 + k * .78) * 5, 109 + Math.sin(3.14 + k * .78) * 5, INK); for (const d of [6, 52]) g.r(x + d, 140, 6, 38, INK).r(x + d + 1, 140, 4, 38, '#4c6864'); };
      tank(22, RD); tank(138, GR); tank(616, CU); tank(732, RD);
      // гермоворота
      const gate = x => { g.r(x, 66, 104, 112, INK).r(x + 2, 68, 100, 110, '#c89838'); for (let k = 0; k < 100; k++) for (let j = 0; j < 110; j++) if ((k + j) % 20 < 10 && (k < 8 || k > 91 || j < 8)) g.p(x + 2 + k, 68 + j, '#28242e'); g.r(x + 10, 76, 84, 102, INK).r(x + 11, 77, 82, 101, '#64787c').r(x + 11, 77, 82, 2, '#a0b0ac').r(x + 51, 77, 2, 101, INK); for (const y of [92, 124, 156]) g.r(x + 11, y, 82, 5, '#48595f').r(x + 11, y, 82, 1, '#8c9c9c'); g.e(x + 52, 116, 17, 17, INK).e(x + 52, 116, 16, 16, '#a84c40', '#6c3034', '#d87c60').e(x + 52, 116, 11, 11, '#48595f'); g.l(x + 38, 116, x + 66, 116, '#d87c60', 3).l(x + 52, 102, x + 52, 130, '#d87c60', 3).e(x + 52, 116, 4, 4, INK).e(x + 52, 116, 3, 3, '#d8a838'); }; gate(254); gate(486);
      // щит управления
      g.bx(374, 76, 98, 58, '#4c6864', '#789890', '#30484a').bx(380, 82, 40, 26, '#14282c'); for (let i = 0; i < 6; i++) g.r(383 + i * 6, 104 - 4 - (i * 5) % 14, 4, 4 + (i * 5) % 14, '#58d098'); for (let i = 0; i < 4; i++) g.e(430 + i * 11, 88, 4, 4, INK).e(430 + i * 11, 88, 3, 3, ['#e85840', '#f0c040', '#58c878', '#58a8d8'][i]); for (let i = 0; i < 5; i++) g.r(427 + i * 9, 100, 3, 12, INK).r(426 + i * 9, 101 + (i * 5) % 8, 5, 4, '#d8d0c0');
      for (let i = 0; i < 3; i++) P(g, 836 + i * 34, 60, 836 + i * 34, 140, 12, [CU, GR, RD][i]); for (let i = 0; i < 3; i++) { fl(g, 833 + i * 34, 92, 18, 6); g.e(842 + i * 34, 78, 9, 9, INK).e(842 + i * 34, 78, 8, 8, '#d8a838', '#8c6428', '#f8e090').e(842 + i * 34, 78, 4, 4, '#4c6864'); }
      // станина дальней ленты
      g.r(0, 154, W, 24, '#2c4246').r(0, 152, W, 3, INK).r(0, 153, W, 1, '#8ca49c').r(0, 155, W, 3, '#1c2c32'); for (let x = 0; x < W; x += 24) g.e(x + 12, 160, 4, 4, INK).e(x + 12, 160, 3, 3, '#789890', '#4c6864'); g.r(0, 167, W, 11, '#22343a').r(0, 167, W, 1, '#4c6864');
      for (const x of [54, 170, 648, 764, 430]) g.lit(x, 74, 80, 70, '#ffd890', .22, 4);
    }, k => { sign(k, 'РОЗЛИВ', 306, 48, { bg: '#28242e', fr: '#c89838', c: '#ffd860' }); sign(k, 'ЦЕХ 1', 538, 48, { bg: '#28242e', fr: '#c89838', c: '#ffd860' }); });
    // бутылки едут по дальней ленте
    S.lay(1, 126, 28, g => { for (let i = 0; i < 40; i++) if (i % 9 !== 8) bottle(g, i * 24 + 8, 28, i % 9 < 4 ? '#4c9068' : '#a87838', '#d8f8c0', 21, i % 9 < 5 ? '#e8d8a0' : '#d85848', 8); }, null, { dr: -.5 });
    S.live((cam, t) => { for (const [wx, y, p] of [[98, 56, 0], [335, 54, 40], [706, 60, 70], [880, 58, 20]]) { const x = at(wx, cam); if (x !== null && mod(t + p * 5, 400) < 230) steam(x, y, t, p); } const x = at(430, cam, 60); if (x !== null) { const i = (t >> 4) % 4; R(x + i * 11 - 1, 87, 3, 2, '#ffffff'); } for (const wx of [306, 538]) { const q = at(wx, cam); if (q !== null) { R(q - 4, 62, 9, 5, INK); R(q - 3, 62, 7, 4, t % 50 < 25 ? '#ff8040' : '#7c3430'); } } });
    const edge = strip(W, 92, g => { const fake = []; floor({ lay: (f, y, h, fn) => { const q = new G(W, h); fn(q); fake.push(q); } }, { c: ['#3a4248', '#464e54', '#4e565c'], ln: '#3a4248', rows: [], curb: ['#c89838', '#3c4c50', '#243034', '#f8e090'], cs: 48, front: g => { for (let k = 0; k < W; k++) for (let j = 0; j < 4; j++) if ((k + j) % 24 < 12) g.p(k, 71 + j, '#28242e'); for (let x = 12; x < W; x += 48) g.e(x + 12, 84, 5, 5, INK).e(x + 12, 84, 4, 4, '#789890', '#4c6864', '#b8ccc0'); } }); g.d.set(fake[0].d); });
    const belt = strip(120, 64, g => { for (let x = 0; x < 120; x += 24) g.l(x, 0, x + 30, 64, '#3c444a').l(x + 1, 0, x + 31, 64, '#59626a'); for (let y = 22; y < 41; y++) { const d = Math.abs(31 - y); for (let i = 0; i < 12; i++) g.p(40 + Math.round(y * .47) + i - d, y, '#a88c48'); } });
    let off = 0, lt = null;
    S.live((cam, t, o) => { const v = o.belt === undefined ? .6 : +o.belt || 0; if (lt !== null) off += v * Math.max(0, Math.min(6, t - lt)); lt = t; blit(edge, cam, FY); blit(belt, cam - off, FY + 5); R(0, FY + 4, 480, 1, '#28343a'); R(0, FY + 69, 480, 1, '#28343a'); });
  };

  // ================= БАШНЯ «ТИХИЙ ЧАС» =================
  B.tower = S => {
    const CH = 200, N = 12, sky = strip(480, 270, g => { g.gr(0, 0, 480, 270, ['#1c2450', '#38386c', '#6c4c80', '#b87088', '#e8a088']); });
    const far = strip(W, 160, g => houses(g, 410, 16, 40, 104, { c: ['#4c4070', '#54466f', '#443868', '#3a3060'], win: ['#ffd890', '#f0a878'], off: '#3a3060', lit: .4, top: '#8c6488' }));
    const cell = new G(W, CH); {
      const g = cell, M = '#c8bcb0', ML = '#e8dccc', MD = '#9c90a0', GD = '#d0a048', GL = '#f8dc90', GK = '#8c6434', NV = '#2c3454';
      g.gr(0, 0, W, 128, ['#7c7088', '#98899a', '#b0a0a4']); for (let i = 0; i < 70; i++) { let x = rnd(i) * W, y = rnd(i + 80) * 120; for (let k = 0; k < 16; k++) { g.p(x, y, i & 1 ? '#c0b0b0' : '#8a7c92'); x += 1 + rnd(i + k) * 1.6; y += (rnd(i * 3 + k) - .4) * 2.4; } } // прожилки
      for (let x = 0; x < W; x += 96) g.r(x + 60, 28, 1, 100, '#8a7c92');
      g.r(0, 128, W, 50, NV).r(0, 126, W, 4, INK).r(0, 127, W, 2, GD).r(0, 127, W, 1, GL); for (let x = 6; x < W; x += 48) g.r(x, 135, 36, 30, '#38426a').r(x, 135, 36, 1, '#5c689a').r(x + 1, 136, 34, 28, '#303a5c'); g.r(0, 170, W, 8, '#1c2038').r(0, 170, W, 1, GD);
      g.r(0, 20, W, 8, INK).r(0, 21, W, 6, M).r(0, 21, W, 1, ML).r(0, 26, W, 1, GD).r(0, 0, W, 20, '#5c5474'); for (let x = 0; x < W; x += 12) g.r(x + 4, 23, 5, 2, MD);
      // окна
      for (const x of [170, 650]) { g.r(x, 50, 116, 78, INK).r(x + 1, 51, 114, 77, GD).r(x + 1, 51, 114, 1, GL).r(x + 5, 55, 106, 70, 0).r(x + 39, 55, 3, 70, GK).r(x + 75, 55, 3, 70, GK).r(x + 5, 86, 106, 2, GK); }
      // колонны
      for (const x of [0, 144, 300, 480, 624, 780]) { g.r(x, 26, 24, 152, INK).r(x + 1, 28, 22, 150, M).r(x + 3, 28, 4, 150, ML).r(x + 10, 28, 1, 150, MD).r(x + 15, 28, 1, 150, MD).r(x + 18, 28, 5, 150, MD).r(x - 3, 26, 30, 9, INK).r(x - 2, 27, 28, 6, GD).r(x - 2, 27, 28, 1, GL).r(x - 3, 166, 30, 12, INK).r(x - 2, 167, 28, 10, GD).r(x - 2, 167, 28, 2, GL).r(x - 2, 174, 28, 3, GK); }
      // портреты директоров
      const port = x => { g.r(x, 44, 50, 62, INK).r(x + 1, 45, 48, 60, GD).r(x + 1, 45, 48, 1, GL).r(x + 1, 102, 48, 3, GK).r(x + 46, 45, 3, 60, GK).r(x + 5, 49, 40, 52, INK).gr(x + 6, 50, 38, 50, ['#54304c', '#7c4454', '#985c54']); g.bx(x + 13, 108, 24, 7, GD, GL, GK); }; port(46); port(92); port(330); port(526); port(572); port(826);
      // график на стене
      const ch = x => { g.bx(x, 44, 74, 62, '#f0ecdc', '#ffffff', '#b0a8a4', NV); for (let i = 0; i < 6; i++) g.r(x + 9 + i * 10, 96 - i * 6 - (i % 2) * 5, 7, 4 + i * 6 + (i % 2) * 5, ['#5c88a8', '#d07850'][i & 1]); g.r(x + 5, 100, 64, 1, NV).r(x + 5, 52, 1, 48, NV).l(x + 9, 88, x + 60, 56, '#c04038', 2).l(x + 60, 56, x + 52, 56, '#c04038', 2).l(x + 60, 56, x + 60, 64, '#c04038', 2); }; ch(396); ch(881);
      // диван, стол, пальма, статуя
      g.r(188, 148, 82, 27, INK).r(192, 170, 72, 6, '#141830').r(189, 141, 80, 18, '#8c3c44').r(189, 141, 80, 2, '#c06860').r(189, 158, 80, 9, '#a84c50').r(189, 158, 80, 1, '#d87c70').r(186, 150, 8, 22, '#743038').r(265, 150, 8, 22, '#743038').r(228, 143, 1, 15, '#5c2830').r(192, 172, 5, 6, GK).r(262, 172, 5, 6, GK);
      plant(g, 160 + 130, 178, 40, ['#5c9860', '#3c7050', '#285048'], [GD, GK]); plant(g, 770, 178, 44, ['#5c9860', '#3c7050', '#285048'], [GD, GK]); plant(g, 474, 178, 38, ['#5c9860', '#3c7050', '#285048'], [GD, GK]);
      g.bx(664, 146, 88, 7, '#6c4438', '#a06c50', '#442c30').bx(668, 153, 80, 25, '#543430', '#7c5044', '#3c2428').bx(700, 158, 16, 12, GD, GL, GK).bx(676, 134, 16, 12, '#2c3454', '#5c689a').r(724, 143, 18, 3, '#f0ecdc').r(698, 140, 3, 6, GD).r(694, 134, 11, 6, '#4c8c68');
      // перекрытие
      g.r(0, 178, W, 22, '#443c58').r(0, 178, W, 2, INK).r(0, 180, W, 3, '#8c7c94').r(0, 197, W, 3, INK); for (let x = 0; x < W; x += 24) g.r(x + 6, 186, 12, 8, '#302a44').r(x + 6, 186, 12, 1, INK);
      for (const x of [95, 355, 560, 850]) g.lit(x, 60, 80, 70, '#ffe8b0', .28, 4);
    }
    const ck = cell.canvas(), kx = ck.getContext('2d'); [71, 117, 355, 551, 597, 851].forEach((x, i) => { kx.save(); kx.beginPath(); kx.rect(x - 19, 50, 38, 50); kx.clip(); const s = ART.sloth[i & 1]; kx.fillStyle = '#2c2838'; kx.fillRect(x - 15, 82, 30, 18); kx.fillStyle = '#f0ecdc'; kx.fillRect(x - 4, 82, 9, 18); kx.drawImage(s, 0, 0, 28, 19, x - 14, 64, 28, 19); kx.fillStyle = ['#c04038', '#d0a048', '#4c8c68'][i % 3]; kx.fillRect(x - 1, 84, 3, 13); kx.fillRect(x - 2, 82, 5, 3); if (i % 3 === 1) { kx.fillStyle = INK; kx.fillRect(x - 9, 67, 19, 2); kx.fillRect(x - 6, 57, 13, 10); kx.fillStyle = '#c04038'; kx.fillRect(x - 6, 64, 13, 2); } if (i % 3 === 2) { kx.fillStyle = INK; for (const d of [-7, 1]) { kx.fillRect(x + d, 74, 7, 1); kx.fillRect(x + d, 78, 7, 1); kx.fillRect(x + d, 74, 1, 5); kx.fillRect(x + d + 6, 74, 1, 5); } } kx.restore(); });
    sign(kx, 'ТИХИЙ ЧАС', 228, 32, { bg: '#2c3454', fr: '#d0a048', c: '#f8dc90' }); sign(kx, 'ТИХИЙ ЧАС', 708, 32, { bg: '#2c3454', fr: '#d0a048', c: '#f8dc90' }); text(kx, 'РОСТ', 404, 48, '#2c3454'); text(kx, 'СОН', 889, 48, '#2c3454');
    const tmp = {}; const fs = []; tmp.lay = (f, y, h, fn) => { const g = new G(W, h); fn(g); fs.push(g.canvas()); }; floor(tmp, { c: ['#6c6480', '#7c7288', '#857a8e'], ln: '#726984', sp: 64, sl: 36, rows: [10, 24, 42], curb: ['#d0a048', '#443c58', '#2c2640', '#f8dc90'], cs: 64, over: g => { for (let i = 0; i < 24; i++) { let x = rnd(i) * W, y = 8 + rnd(i + 50) * 50; for (let k = 0; k < 14; k++) { if (y < 68) g.p(x, y, '#8c8296'); x += 1.5; y += rnd(i * 5 + k) - .3; } } for (const x of [170, 650]) for (let y = 3; y < 66; y++) g.ton(x + 8 + Math.round(y * .5), y, 100, 1, '#e8a088', .12); } });
    S.live((cam, t, o) => {
      const fall = clamp(o.fall), end = 270 + CH * (N - 1), off = Math.round(fall * end); c.drawImage(sky, 0, 0); blit(far, cam * .15, -18 + Math.round(fall * 30));
      if (off < 270) { blit(ck, cam, -off); blit(fs[0], cam, FY - off); }
      for (let i = 0; i < N; i++) { const y = 270 + i * CH - off; if (y < 270 && y > -CH) { blit(ck, cam + (i < N - 1 ? (i + 1) * 137 % W : 0), y); if (i === N - 1) blit(fs[0], cam, y + FY); } }
      // Дирекция (41-й этаж и зал двойника): облака за окном, стол совещаний, а на всех портретах один и тот же человек
      const deco = (base, dy) => {
        const x0 = base - cam; if (x0 > 480 || x0 < -480 || dy < -200) return; for (const px of [46, 92, 330]) { const x = x0 + px; if (x < -50 || x > 484) continue; R(x + 6, 50 + dy, 38, 50, '#5a2a34'); if (typeof PORTRAIT !== 'undefined' && PORTRAIT.twin) { c.save(); c.beginPath(); c.rect(x + 6, 50 + dy, 38, 50); c.clip(); PORTRAIT.twin(x + 1, 52 + dy, 0); c.restore(); } }
        const x = x0 + 175; if (x > -110 && x < 484) { for (let i = 0; i < 14; i++) R(x, 55 + i * 5 + dy, 106, 5, ['#6a5ab0', '#7a62b0', '#8c6ab0', '#9e74b0', '#b07eae', '#c088ac', '#d092a8', '#de9ca4', '#e8a6a0', '#f0b09e', '#f6ba9e', '#fac2a0', '#fecaa4', '#ffd0a8'][i]); c.save(); c.beginPath(); c.rect(x, 55 + dy, 106, 70); c.clip(); for (let i = 0; i < 5; i++) { const q = mod(i * 41 - t * .12, 160) - 30; c.fillStyle = i & 1 ? '#ffe8e0' : '#fff6ee'; ell(x + q, 112 + i % 3 * 6 + dy, 22, 7); ell(x + q + 8, 106 + i % 3 * 6 + dy, 12, 7); } c.restore(); R(x + 34, 55 + dy, 3, 70, '#8c6434'); R(x + 70, 55 + dy, 3, 70, '#8c6434'); R(x, 86 + dy, 106, 2, '#8c6434'); }
        const s = x0 + 228; const hw = Math.max(tr('ДИРЕКЦИЯ').length, tr('ТИХИЙ ЧАС').length) * 4 + 12; R(s - hw, 28 + dy, hw * 2, 18, INK); R(s - hw + 1, 29 + dy, hw * 2 - 2, 16, '#d0a048'); R(s - hw + 3, 31 + dy, hw * 2 - 6, 12, '#5a2a34'); text(c, 'ДИРЕКЦИЯ', s, 33 + dy, '#f8dc90', { align: 'center' });
        const k = x0 + 178; if (k > -110 && k < 484) { for (const q of [10, 42, 74]) { R(k + q, 128 + dy, 20, 28, INK); R(k + q + 1, 129 + dy, 18, 26, '#743038'); R(k + q + 1, 129 + dy, 18, 2, '#c06860'); } R(k - 2, 146 + dy, 108, 9, INK); R(k - 1, 147 + dy, 106, 7, '#a06c50'); R(k - 1, 147 + dy, 106, 2, '#d09870'); R(k + 4, 154 + dy, 96, 24, INK); R(k + 5, 155 + dy, 94, 22, '#6c4438'); R(k + 40, 159 + dy, 24, 12, '#d0a048'); for (const q of [14, 46, 78]) { R(k + q, 143 + dy, 14, 3, '#fff8e8'); R(k + q + 17, 139 + dy, 5, 7, '#e8f0ff'); } }
      };
      if (!o.floors && off < 200 && cam < 480) deco(0, -off); if (o.floors && !fall) deco(960, 0);
      // Этажи: приёмная, комната сна, дирекция. Мир идёт вправо, между ними косяк с номером
      if (o.floors && !fall) {
        const zone = (a, z, col) => { const l = Math.max(0, a - cam), q = Math.min(480, z - cam); if (q > l) R(l, 0, q - l, FY, col); }; zone(470, 910, 'rgba(24,28,96,.42)'); zone(910, 2000, 'rgba(150,40,24,.24)');
        for (let i = 0; i < 26; i++) { const x = Math.round(482 + rnd(i) * 416 - cam); if (x > -4 && x < 484 && (t + i * 37) % 160 > 30) R(x, 30 + Math.floor(rnd(i + 60) * 88), 2, 2, i & 1 ? '#fff0b8' : '#c8d0ff'); }
        for (const [bx, k] of [[520, 0], [650, 1], [790, 0]]) { const x = bx - cam; if (x < -90 || x > 490) continue; R(x, 146, 78, 32, INK); R(x + 1, 160, 76, 14, '#7c5044'); R(x + 1, 152, 76, 9, k ? '#5a78b8' : '#8a68a8'); R(x + 1, 152, 76, 2, k ? '#88a8e0' : '#b898d0'); R(x + 3, 147, 20, 8, '#f4f0ff'); R(x, 138, 4, 40, '#543430'); R(x + 74, 146, 4, 32, '#543430'); const im = ART.sloth[0]; c.save(); c.translate(x + 26, 154); c.rotate(-Math.PI / 2); c.drawImage(im, -8, -22, 26, 24); c.restore(); if ((t >> 5) + k & 1) text(c, 'z', x + 20, 128, '#e8f0ff'); }
        { const x = Math.max(0, 910 - cam); if (x < 480) { R(x, FY + 20, 480 - x, 26, 'rgba(176,36,44,.62)'); R(x, FY + 20, 480 - x, 2, '#e8b850'); R(x, FY + 44, 480 - x, 2, '#e8b850'); } }
        for (const [wx, n] of [[462, '27'], [902, '41']]) { const x = wx - cam; if (x < -40 || x > 500) continue; R(x - 10, 0, 20, FY, INK); R(x - 8, 0, 16, FY, '#8c6434'); R(x - 8, 0, 3, FY, '#f8dc90'); R(x - 20, 56, 40, 26, INK); R(x - 18, 58, 36, 22, '#2c3454'); text(c, n, x, 61, '#f8dc90', { align: 'center', scale: 2 }); }
      }
      if (fall > 0 && fall < 1) for (let i = 0; i < 16; i++) { const h = 20 + rnd(i) * 40; R(rnd(i + 20) * 480, mod(rnd(i + 50) * 400 - t * (9 + rnd(i) * 6), 340) - 60, 1, h, i % 3 ? '#f0e8f0' : '#f8dc90'); }
    });
  };

  // ================= ВЕРШИНА =================
  B.roof = S => {
    S.lay(0, 0, FY, g => { g.gr(0, 0, 480, FY, ['#34408c', '#6c5cac', '#c878a8', '#f8a898', '#ffd8a0', '#fff0c0']); for (let i = 0; i < 24; i++) g.p(rnd(i) * 480, rnd(i + 40) * 50, '#d8d0f0'); g.lit(120, 122, 150, 70, '#fff0b0', .7, 6); g.e(120, 122, 23, 23, '#ffe8a0').e(120, 122, 19, 19, '#fffce0'); }, null, { w: 480 });
    S.lay(.03, 26, 70, g => cloud(g, 55, 7, 12, 52, ['#ffd0b8', '#d890b0'], 3), null, { dr: .05 });
    S.lay(.04, 28, 150, g => { // дальние вершины и Гора Аркадьевна
      for (const [cx, h] of [[60, 60], [180, 74], [520, 66], [640, 84], [760, 58], [880, 78]]) for (let k = 0; k < h; k++) { const w = k * 1.15 + rnd(cx + (k >> 2)) * 4; for (let x = -w; x <= w; x++) g.p(cx + x, 150 - h + k, k < h * .3 - Math.abs(x) * .3 ? (x > 0 ? '#e8b8c8' : '#ffe0d8') : x > k * .1 ? '#8c68a4' : '#a87cb0'); }
      if (ART.gora) { const s = ART.gora.sing[0], q = s.getContext('2d').getImageData(0, 0, s.width, s.height).data, z = .62, w = Math.floor(s.width * z), h = Math.floor(s.height * z); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Math.floor(y / z) * s.width + Math.floor(x / z)) * 4; if (q[i + 3]) g.p(274 + x, 6 + y, mix((255 << 24 | q[i + 2] << 16 | q[i + 1] << 8 | q[i]) >>> 0, 232, 160, 180, .3 + .25 * y / h)); } }
    });
    const sea = (f, y, h, seed, n, r0, r1, cs, dr) => S.lay(f, y, h, g => { const hh = new Float32Array(W).fill(h), own = new Float32Array(W); for (let i = 0; i < n; i++) { const cx = (i + rnd(seed + i) * .6) * W / n, r = r0 + rnd(seed + i + 30) * (r1 - r0), cy = r1 * 1.05 + rnd(seed + i + 60) * 8; for (let x = -Math.floor(r); x <= r; x++) { const X = mod(Math.round(cx + x), W), Y = cy - Math.sqrt(r * r - x * x) * .75; if (Y < hh[X]) { hh[X] = Y; own[X] = x / r; } } } const d = u32(cs[3]); for (let x = 0; x < W; x++) for (let Y = Math.floor(Math.min(hh[x], h - 8)); Y < h; Y++) { const k = Y - hh[x], u = own[x], q = k < 2 && u < .3 ? 0 : k + u * 9 < 7 ? 0 : k + u * 9 < 16 + (BAYER[(Y & 3) * 4 + (x & 3)] - .5) * 9 ? 1 : k < 34 + (BAYER[(Y & 3) * 4 + (x & 3)] - .5) * 18 ? 2 : 3; g.d[Y * W + x] = q === 3 ? d : u32(cs[q]); } }, null, { dr });
    sea(.07, 104, 74, 5, 22, 16, 30, ['#ffe8d0', '#f8c0b8', '#d898b8', '#b880b0'], .04); sea(.16, 122, 56, 25, 17, 20, 36, ['#fff0e0', '#f8c8c0', '#d8a0c0', '#b088b8'], .1); sea(.36, 142, 40, 45, 13, 22, 40, ['#fffaf0', '#f8d8d0', '#dcb0c8', '#b894c0'], .2);
    S.lay(1, 0, FY, g => {
      // низкий парапет с балясинами: облака видны сквозь него
      g.r(0, 146, W, 7, INK).r(0, 147, W, 5, '#c8b4bc').r(0, 147, W, 1, '#fff0e0').r(0, 150, W, 2, '#9c88a4').r(0, 170, W, 8, '#8c7898').r(0, 170, W, 1, '#e0c8cc').r(0, 169, W, 1, INK); for (let x = 4; x < W; x += 16) { g.r(x, 153, 8, 16, INK).r(x + 1, 153, 6, 16, '#b09cb0').r(x + 1, 153, 2, 16, '#e8d0d0').r(x + 5, 153, 2, 16, '#806c90').p(x, 160, 0).p(x + 7, 160, 0); }
      for (let x = 0; x < W; x += 192) g.r(x, 138, 26, 40, INK).r(x + 1, 139, 24, 39, '#b09cb0').r(x + 1, 139, 5, 39, '#e8d0d0').r(x + 20, 139, 5, 39, '#806c90').r(x - 2, 136, 30, 5, INK).r(x - 1, 137, 28, 3, '#e0c8cc').e(x + 13, 130, 7, 7, INK).e(x + 13, 130, 6, 6, '#d8a850', '#94683c', '#fff0b0');
      // антенна, тарелка, выход
      g.r(560, 34, 4, 112, INK).r(561, 34, 2, 112, '#806c90'); for (let y = 44; y < 140; y += 12) g.l(552, y + 12, 572, y, '#6c5880').l(552, y, 572, y + 12, '#6c5880'); g.r(551, 40, 2, 106, '#6c5880').r(572, 40, 2, 106, '#6c5880');
      g.r(700, 116, 5, 32, INK).r(701, 116, 3, 32, '#806c90'); for (let y = -16; y <= 16; y++) for (let x = 0; x < 11 - y * y / 26; x++) g.p(698 + x - y * .5, 104 + y, x < 1 ? INK : x < 3 ? '#fff0e0' : '#c8b4c4'); g.l(698, 104, 686, 98, INK, 2).e(685, 97, 2, 2, '#d85848');
      g.r(820, 84, 90, 94, INK).r(821, 85, 88, 93, '#9c88a8').r(821, 85, 10, 93, '#d0b8c0').r(898, 85, 11, 93, '#745f88').r(814, 78, 102, 8, INK).r(815, 79, 100, 5, '#e0c8cc').r(815, 82, 100, 2, '#d8a850').bx(846, 106, 38, 72, '#54407c', '#806cac', '#38285c').r(864, 107, 2, 70, INK).r(859, 140, 3, 8, '#f0d080').r(868, 140, 3, 8, '#f0d080');
    }, k => sign(k, 'ТИХИЙ ЧАС', 865, 88, { bg: '#38285c', fr: '#d8a850', c: '#fff0b0' }));
    S.live((cam, t) => { // флаги и огонёк антенны, птицы
      for (const wx of [205, 397, 781]) { const x = at(wx, cam); if (x === null) continue; R(x - 1, 70, 3, 54, INK); R(x, 71, 1, 53, '#e0c8cc'); for (let i = 0; i < 24; i++) { const y = 72 + Math.round(Math.sin(t / 10 - i * .35) * (i / 11)); R(x + 2 + i, y, 1, 15, Math.sin(t / 10 - i * .35) > .3 ? '#3c94a0' : '#2c7088'); if (i > 6 && i < 17) R(x + 2 + i, y + 5, 1, 5, '#fff0d8'); } }
      const x = at(561, cam); if (x !== null && t % 80 < 40) { R(x - 1, 30, 4, 4, '#ff5848'); R(x, 31, 2, 1, '#ffd0b0'); }
      for (let i = 0; i < 4; i++) { const bx = mod(t * .35 + i * 21 - cam * .1, 560) - 40, by = 62 + i % 2 * 9 + i * 3, f = (t >> 3) + i & 1; R(bx, by, 2, 1, '#5c4880'); R(bx - 3, by - (f ? 2 : -1), 3, 1, '#5c4880'); R(bx + 2, by - (f ? 2 : -1), 3, 1, '#5c4880'); }
    });
    floor(S, { c: ['#82708e', '#97839a', '#a28ea0'], ln: '#8a7794', sp: 64, sl: 40, rows: [10, 24, 42], curb: ['#e0c8cc', '#8c7898', '#5c4c74', '#fff0e0'], cs: 64, over: g => { g.lit(480, 34, 480, 40, '#ffd8b0', .1, 3); } });
  };

  // --- Кэш и вызов ---
  let cache = {}, lg = null;
  function get(id) { const l = typeof lang === 'undefined' ? '' : lang; if (l !== lg) { cache = {}; lg = l; } if (cache[id]) return cache[id]; const S = new Scene(); (B[id] || B.garage)(S); return cache[id] = S; }
  function draw(id, camX = 0, t = 0, opt) {
    const S = get(id), o = opt || {}, sm = c.imageSmoothingEnabled; camX = Math.floor(+camX || 0); t = Math.floor(+t || 0); c.imageSmoothingEnabled = false;
    for (const l of S.it) if (typeof l === 'function') l(camX, t, o); else blit(l.k, camX * l.f + t * l.dr, l.y);
    c.imageSmoothingEnabled = sm;
  }
  // Для сцен из других файлов: drawBg.add('bar', S => { ... }) и набор помощников drawBg.kit
  draw.kit = { G, sp, blit, at, R, floor, houses, cloud, crown, tree, person, sign, plant, bottle, jar, crate, tire, strip, steam, mod, mix, u32, W, FY, VW };
  draw.add = (id, fn) => { B[id] = fn; delete cache[id]; if (!BG_IDS.includes(id)) BG_IDS.push(id); };
  draw.warm = id => { get(id); }; // заранее построить сцену на экране загрузки
  draw.layers = id => get(id).it; // готовые слои сцены { k, f, y, w } и живые функции: «Верните бутылки!» рисует двор со своей камерой
  return draw;
})();
