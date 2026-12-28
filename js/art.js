// Вся графика, кроме Никиты: пиксельный мини-рисовальщик и спрайты, собранные из примитивов.
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const INK = '#0c0a10';
// Детерминированный шум, чтобы картинка была одинаковой при каждом запуске.
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
  r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); return this; }
  // Эллипс с объёмом: base, тень снизу-справа, блик сверху-слева.
  e(cx, cy, rx, ry, c, sh, li) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v > 1) continue;
      const k = u * .5 + v * .8; this.p(x, y, sh && k > .38 ? sh : li && k < -.55 ? li : c);
    } return this;
  }
  l(x0, y0, x1, y1, c, t = 1) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (t === 1) this.p(x, y, c); else this.r(Math.round(x - t / 2), Math.round(y - t / 2), t, t, c); }
    return this;
  }
  poly(pts, c) {
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y + .5) !== (by <= y + .5)) xs.push(ax + (y + .5 - ay) * (bx - ax) / (by - ay)); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.p(x, y, c);
    } return this;
  }
  s(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) this.p(x + i, y + j, pal[ch]); })); return this; }
  outline(c) {
    const o = this.d.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!o[y * this.w + x]) {
      const g = (a, b) => a >= 0 && b >= 0 && a < this.w && b < this.h && o[b * this.w + a];
      if (g(x - 1, y) || g(x + 1, y) || g(x, y - 1) || g(x, y + 1)) this.d[y * this.w + x] = c;
    } return this;
  }
  canvas() {
    const c = mkCanvas(this.w, this.h), x = c.getContext('2d'), im = x.createImageData(this.w, this.h);
    this.d.forEach((v, i) => { if (v) { const a = hex(v); im.data.set([a[0], a[1], a[2], 255], i * 4); } });
    x.putImageData(im, 0, 0); return c;
  }
}
const spr = (w, h, fn, line = INK) => { const g = new Px(w, h); fn(g); if (line) g.outline(line); return g.canvas(); };

const ART = {};
function shades(g, x, y, w = 9) { const l = (w - 1) >> 1, h = w > 13 ? 6 : 2; g.r(x, y, w, h > 2 ? 2 : 1, INK); g.r(x, y + 1, l, h, INK); g.r(x + w - l, y + 1, l, h, INK); g.r(x + 1, y + 1, h > 2 ? 3 : 1, 1, '#5fe0e8'); g.r(x + w - l + 1, y + 1, h > 2 ? 3 : 1, 1, '#5fe0e8'); }
function partyHat(g, x, y) { g.poly([[x - 4, y], [x, y - 9], [x + 1, y - 9], [x + 5, y]], '#e8417a'); g.l(x - 2, y - 3, x + 3, y - 2, '#ffd84a'); g.r(x - 1, y - 11, 3, 3, '#ffd84a'); }

// --- Ленивец (тот самый, с шортов) ---
function sloth(pal, f) {
  return spr(28, 28, g => {
    const [b, s, li, face, eye] = pal, up = f ? 0 : 5;
    g.l(7, 17, 4, 8 + up, b, 4); g.l(20, 17, 23, 13 - up, b, 4);
    g.l(4, 6 + up, 4, 8 + up, face, 2); g.l(23, 11 - up, 23, 13 - up, face, 2);
    g.e(13.5, 20, 7, 6, b, s); g.e(13.5, 21, 4, 4, li);
    g.l(9, 25, 8, 26, s, 3); g.l(18, 25, 19, 26, s, 3);
    g.e(13.5, 11, 8, 7, b, s, li); g.e(13.5, 12, 6, 4.6, face);
    g.l(8, 13, 11, 11, eye, 3); g.l(19, 13, 16, 11, eye, 3);
    if (f) { g.p(10, 11, '#ffffff'); g.p(17, 11, '#ffffff'); }
    g.r(13, 12, 2, 2, eye); g.l(11, 15, 13, 16, eye); g.l(14, 16, 16, 15, eye);
    g.l(12, 4, 14, 6, s);
  });
}
const SLOTH_BLUE = ['#8fc4f0', '#5a8fd6', '#c4e4fb', '#f4f4fa', '#24386f'];
const SLOTH_PINK = ['#ff8fc0', '#d95a9c', '#ffc4de', '#fff0f4', '#7a2a6a'];
ART.sloth = [sloth(SLOTH_BLUE, 0), sloth(SLOTH_BLUE, 1)];
ART.slothPink = [sloth(SLOTH_PINK, 0), sloth(SLOTH_PINK, 1)];

// --- Глючная платформа: розовые ленивцы, взявшиеся за лапы ---
ART.hallu = [0, 1].map(f => spr(32, 20, g => {
  const [b, s, li, face, eye] = SLOTH_PINK;
  g.r(0, 4, 32, 7, b); g.r(0, 4, 32, 2, li); g.r(0, 9, 32, 2, s);
  g.e(16, 9, 9, 7, b, s, li); g.e(16, 10, 7, 4.6, face);
  g.l(10, 11, 13, 9, eye, 3); g.l(22, 11, 19, 9, eye, 3); g.r(15, 10, 2, 2, eye); g.l(13, 13, 15, 14, eye); g.l(16, 14, 18, 13, eye);
  if (f) { g.p(12, 9, '#ffffff'); g.p(19, 9, '#ffffff'); }
}));

// --- Козёл ---
function goat(o) {
  return spr(44, 40, g => {
    const W = '#f0ead8', S = '#c0b498', D = '#5a4a40', y = o.y || 0, hy = y + (o.head || 0);
    const leg = (x, dx, c) => { g.l(x, 26 + y, x + dx, 34, c, 3); g.r(Math.round(x + dx) - 2, 35, 4, 3, D); };
    if (o.stand) {
      g.l(17, 28, 15 + o.stand, 34, S, 4); g.l(22, 28, 24 + o.stand, 34, W, 4); g.r(13 + o.stand, 35, 5, 3, D); g.r(22 + o.stand, 35, 5, 3, D);
      g.e(20, 22, 7, 9, W, S); g.l(24, 18, 31, 14 - o.stand * 2, W, 3); g.l(15, 18, 9, 15 + o.stand * 2, S, 3); g.r(30, 11 - o.stand * 2, 3, 3, D); g.r(7, 13 + o.stand * 2, 3, 3, D);
      g.l(12, 27, 9, 24, W, 2);
    } else {
      leg(12, -o.leg, S); leg(27, o.leg, S); g.e(19, 22 + y, 11, 7, W, S, '#fffaf0'); leg(14, o.leg, W); leg(25, -o.leg, W);
      g.l(8, 19 + y, 5, 16 + y, W, 3);
    }
    const hx = o.stand ? 23 : 31, h0 = o.stand ? 11 : 16 + hy;
    if (!o.stand) g.l(27, 19 + y, 31, 15 + hy, W, 7);
    g.l(hx - 2, h0 - 4, hx - 6, h0 - 9, '#a08050', 2); g.l(hx - 6, h0 - 9, hx - 10, h0 - 8, '#a08050', 2); g.l(hx + 1, h0 - 4, hx - 1, h0 - 10, '#c8a468', 2);
    g.e(hx, h0, 5, 4.5, W, S); g.r(hx + 2, h0 - 1, 6, 5, W); g.r(hx + 6, h0, 2, 3, '#e8a8a0'); g.p(hx + 7, h0, D);
    g.l(hx - 5, h0 - 1, hx - 8, h0 + 1, S, 2); g.l(hx + 3, h0 + 5, hx + 2, h0 + 8, S, 2);
    if (o.shades) shades(g, hx - 2, h0 - 2, 9);
    else { g.r(hx + 1, h0 - 2, 3, 3, o.mad ? '#ff4a3a' : '#ffd84a'); g.r(hx + 2, h0 - 1, 2, 1, INK); if (o.mad) g.l(hx, h0 - 4, hx + 4, h0 - 2, D); }
    if (o.hat) partyHat(g, hx - 1, h0 - 4);
  });
}
ART.goat = { walk: [goat({ leg: 3 }), goat({ leg: 0, y: 1 }), goat({ leg: -3 }), goat({ leg: 0, y: 1 })], mad: [goat({ leg: 5, head: 5, mad: 1 }), goat({ leg: -5, head: 5, y: 1, mad: 1 })], dance: [goat({ stand: 1, shades: 1 }), goat({ stand: -1, shades: 1 })] };

// --- Летучая мышь ---
function bat(w, dance) {
  return spr(40, 28, g => {
    const B = '#7d4fa8', S = '#4c2d74', L = '#b483d8';
    for (const s of [-1, 1]) g.poly([[20, 13], [20 + s * 9, 13 - w], [20 + s * 17, 12 - w * .6], [20 + s * 15, 17 - w * .3], [20 + s * 11, 15], [20 + s * 8, 19], [20, 18]], S);
    for (const s of [-1, 1]) g.l(20 + s * 5, 14, 20 + s * 16, 12 - w * .6, B, 2);
    g.poly([[13, 12], [13, 3], [18, 9]], B); g.poly([[27, 12], [27, 3], [22, 9]], B);
    g.e(20, 14, 7, 7, B, S, L); if (dance) shades(g, 15, 12, 10); else { g.r(16, 12, 3, 3, '#ffe25a'); g.r(22, 12, 3, 3, '#ffe25a'); g.r(17, 13, 2, 2, INK); g.r(22, 13, 2, 2, INK); }
    g.r(17, 17, 6, 1, INK); g.p(18, 18, '#ffffff'); g.p(21, 18, '#ffffff');
  });
}
ART.bat = { fly: [bat(9), bat(2), bat(-7), bat(2)], dance: [bat(8, 1), bat(-6, 1)] };

// --- Душнила: инструктор по технике безопасности ---
function dushnila(o) {
  return spr(44, 50, g => {
    const d = o.d || 0, SK = '#f2b48c', SS = '#c98458', V = '#ff8a2a', VS = '#cf5a18', Y = '#f8f060', P = '#5a5f78', PS = '#3c4058';
    g.l(19 + d, 36, 17, 45, P, 5); g.l(25 + d, 36, 27, 45, PS, 5); g.r(13, 46, 7, 3, '#3a2820'); g.r(24, 46, 7, 3, '#3a2820');
    const arm = (x0, x1, y1, c) => { g.l(x0, 26, (x0 + x1) / 2, (26 + y1) / 2 + 1, c, 4); g.l((x0 + x1) / 2, (26 + y1) / 2 + 1, x1, y1, SK, 3); };
    if (o.arms === 'up') { arm(16 + d, 7, 15 - d * 2, V); arm(28 + d, 37, 15 + d * 2, V); }
    else if (o.arms === 'throw') { arm(28, 39, 20, V); arm(17, 10, 33, VS); }
    else { arm(28, 34, 29, V); arm(17, 12, 34, VS); }
    g.e(22 + d, 30, 8, 8.5, V, VS); g.r(15 + d, 28, 15, 2, Y); g.r(15 + d, 34, 15, 2, Y); g.r(21 + d, 23, 3, 14, '#e8e8f0'); g.r(22 + d, 25, 1, 9, '#c02840');
    g.e(22 + d, 15, 7.5, 8, SK, SS); g.r(28 + d, 15, 3, 3, SK); g.p(30 + d, 17, SS);
    g.e(22 + d, 9, 9, 6, '#ffffff', '#c8ccdc'); g.r(12 + d, 10, 21, 2, '#e4e8f4'); g.r(12 + d, 12, 21, 1, SS); g.r(20 + d, 3, 4, 7, '#f0c030');
    if (o.arms === 'up') { shades(g, 18 + d, 13, 12); g.r(23 + d, 20, 5, 2, '#7a1f1f'); }
    else { g.r(19 + d, 13, 5, 5, '#e8f8ff'); g.r(26 + d, 13, 5, 5, '#e8f8ff'); g.r(24 + d, 14, 2, 1, INK); g.r(21 + d, 15, 2, 2, INK); g.r(28 + d, 15, 2, 2, INK); if (o.arms === 'throw') g.r(24, 20, 4, 3, '#7a1f1f'); else g.r(23, 21, 6, 1, '#7a3a28'); }
    if (!o.arms) { g.r(31, 21, 10, 13, '#a0683a'); g.r(32, 23, 8, 10, '#ffffff'); g.r(34, 20, 4, 2, '#c8ccdc'); for (let i = 0; i < 4; i++) g.r(33, 25 + i * 2, 5 - i % 2 * 2, 1, '#8890a8'); }
  });
}
ART.dush = { idle: [dushnila({}), dushnila({})], attack: [dushnila({ arms: 'throw' })], dance: [dushnila({ arms: 'up', d: 1 }), dushnila({ arms: 'up', d: -1 })] };

// --- Йети ---
function yeti(o) {
  return spr(64, 62, g => {
    const W = '#e4eefc', S = '#9fb4e0', L = '#ffffff', F = '#6a86c8', d = o.d || 0;
    g.l(24, 48, 22, 56, S, 11); g.l(40, 48, 42, 56, S, 11); g.r(14, 56, 15, 4, F); g.r(36, 56, 15, 4, F);
    const arm = (s, hx, hy) => { g.l(32 + s * 14 + d, 28, hx, hy, s > 0 ? S : W, 10); g.e(hx, hy, 6, 6, F, '#4a62a0'); };
    if (o.arms === 'up') { arm(-1, 9, 12 - d * 3); arm(1, 55, 12 + d * 3); } else if (o.arms === 'throw') { arm(-1, 12, 42); arm(1, 55, 13); g.e(55, 7, 6, 6, L, '#b8c8ec'); } else { arm(-1, 11, 42); arm(1, 53, 42); }
    g.e(32 + d, 34, 18, 20, W, S, L);
    for (let i = 0; i < 9; i++) { const x = 20 + d + rnd(i) * 24, y = 38 + rnd(i + 20) * 12; g.l(x, y, x + 1, y + 3, S); }
    g.e(32 + d, 19, 14, 13, W, S, L); g.e(34 + d, 21, 10, 8, F, '#4a62a0');
    g.poly([[21 + d, 9], [16 + d, 1], [26 + d, 6]], '#c8a468'); g.poly([[43 + d, 9], [48 + d, 1], [38 + d, 6]], '#c8a468');
    if (o.arms === 'up') { shades(g, 27 + d, 17, 15); g.r(30 + d, 24, 9, 3, '#3a1830'); g.r(31 + d, 24, 7, 1, L); } else {
      g.r(28 + d, 17, 4, 4, L); g.r(37 + d, 17, 4, 4, L); g.r(30 + d, 18, 2, 3, INK); g.r(38 + d, 18, 2, 3, INK); g.l(26 + d, 14, 32 + d, 16, W, 2); g.l(43 + d, 14, 37 + d, 16, W, 2);
      g.r(30 + d, 25, 9, 2, '#3a1830'); g.p(31 + d, 24, L); g.p(37 + d, 24, L);
    }
  });
}
ART.yeti = { idle: [yeti({}), yeti({ d: 1 })], attack: [yeti({ arms: 'throw' })], dance: [yeti({ arms: 'up', d: 2 }), yeti({ arms: 'up', d: -2 })] };

// --- Предметы ---
ART.bottle = spr(18, 24, g => { g.r(7, 1, 4, 3, '#f0c030'); g.r(7, 4, 4, 6, '#2c6b3f'); g.e(9, 15, 7, 7, '#1f3a2a', '#12241c', '#4f9a68'); g.e(9, 15, 4, 4, '#d6322c'); g.r(8, 13, 2, 5, '#f7d86a'); g.r(7, 14, 4, 2, '#f7d86a'); g.p(4, 11, '#c8f0d0'); });
ART.pickle = spr(18, 22, g => { g.r(4, 1, 10, 3, '#e04040'); g.r(4, 1, 10, 1, '#ff8a7a'); g.r(2, 5, 14, 15, '#a8d8a0'); g.r(3, 4, 12, 1, '#d0f0c8'); g.l(6, 9, 7, 17, '#4f9a30', 4); g.l(11, 8, 11, 16, '#6cba3c', 4); g.r(3, 6, 1, 11, '#f0fff0'); g.p(7, 11, '#a8e070'); g.p(11, 13, '#a8e070'); });
ART.heart = [0, 1].map(e => spr(13, 12, g => g.s(1, 1, ['.aa...aa.', 'abba.aaaa', 'abaaaaaaa', 'aaaaaaaaa', '.aaaaaac.', '..aaaac..', '...aac...', '....a....'], e ? { a: '#4a4060', b: '#5c5274', c: '#3a3050' } : { a: '#ef3b4a', b: '#ffd0d0', c: '#b0203a' })));
ART.fire = [0, 1, 2].map(f => spr(32, 34, g => {
  g.l(6, 30, 25, 26, '#7a4a28', 4); g.l(6, 26, 25, 30, '#9a6234', 4); g.r(4, 30, 4, 3, '#8f93ad'); g.r(24, 30, 4, 3, '#6a6e88'); g.r(13, 31, 6, 2, '#8f93ad');
  if (f) { const k = f === 1 ? 1 : -1; g.poly([[8, 27], [10 - k, 14], [13, 18], [16 + k * 2, 5], [20, 17], [23 + k, 12], [24, 27]], '#f4602a'); g.poly([[11, 27], [13, 19], [16 - k, 12], [19, 20], [21, 27]], '#ffb830'); g.poly([[13, 27], [16, 19], [19, 27]], '#fff4a8'); }
}));
ART.crystal = [0, 1].map(o => spr(26, 34, g => {
  const c = o ? ['#8ff8f0', '#3cc8d8', '#ffffff'] : ['#5a6ea8', '#3a4878', '#8a9ed0'];
  g.poly([[9, 32], [6, 12], [12, 1], [19, 12], [17, 32]], c[0]); g.poly([[13, 32], [13, 2], [19, 12], [17, 32]], c[1]); g.poly([[3, 32], [1, 22], [5, 16], [9, 24], [9, 32]], c[1]); g.poly([[17, 32], [18, 23], [22, 18], [24, 25], [22, 32]], c[0]); g.l(9, 12, 10, 26, c[2]);
}));
ART.amp = [0, 1].map(o => spr(34, 38, g => { g.r(1, 2, 32, 34, '#3a3048'); g.r(1, 2, 32, 2, '#5c4e72'); g.r(3, 5, 28, 5, '#c8a468'); for (let i = 0; i < 5; i++) g.r(5 + i * 5, 6, 2, 3, i === 4 ? '#ef3b4a' : '#1f1a1c'); g.e(17, 23, 11 + o, 11 + o, '#1f1a28'); g.e(17, 23, 8, 8, '#6a5c84', '#4a3e60'); g.e(17, 23, 3 + o, 3 + o, '#c6cadd', '#8f93ad'); }));
ART.sign = spr(26, 28, g => { g.r(11, 12, 4, 15, '#7a4a28'); g.r(1, 2, 24, 13, '#c08a4c'); g.r(1, 2, 24, 2, '#e0b070'); g.r(1, 13, 24, 2, '#8f5c30'); g.r(4, 6, 13, 1, '#5a3a20'); g.r(4, 9, 17, 1, '#5a3a20'); g.r(19, 5, 2, 2, '#5a3a20'); });
ART.paper = [0, 1].map(f => spr(20, 18, g => { g.poly(f ? [[2, 4], [16, 1], [18, 13], [4, 16]] : [[1, 2], [18, 3], [17, 15], [2, 16]], '#ffffff'); g.e(9.5, 9, 5, 5, '#e03030'); g.e(9.5, 9, 3, 3, '#ffffff'); g.l(6, 6, 13, 12, '#e03030', 2); }));
ART.snowball = spr(16, 16, g => g.e(7.5, 7.5, 6, 6, '#e8f2ff', '#a8bce8', '#ffffff'));
ART.icicle = spr(16, 30, g => { g.poly([[1, 1], [15, 1], [8, 28]], '#bfe4fc'); g.poly([[9, 1], [15, 1], [8, 28]], '#7ab0e8'); g.l(4, 2, 6, 14, '#ffffff'); });
ART.stalactite = spr(16, 30, g => { g.poly([[1, 1], [15, 1], [8, 28]], '#8a6a9c'); g.poly([[9, 1], [15, 1], [8, 28]], '#5c4274'); g.l(4, 2, 6, 14, '#b898c8'); });
ART.rock = spr(30, 24, g => { g.poly([[2, 22], [4, 9], [12, 2], [21, 4], [28, 13], [28, 22]], '#8a92b8'); g.poly([[14, 22], [18, 9], [21, 4], [28, 13], [28, 22]], '#5c648c'); g.l(6, 8, 12, 3, '#ffffff', 2); g.l(13, 3, 19, 4, '#ffffff', 2); });
ART.gondola = spr(66, 60, g => { g.r(31, 1, 4, 14, '#5a5f78'); g.r(24, 1, 18, 4, '#8f93ad'); g.r(4, 15, 58, 5, '#e84a3a'); g.r(4, 15, 58, 2, '#ff8a6a'); g.r(6, 20, 54, 32, '#d63c30'); g.r(10, 24, 20, 14, '#a8dcf8'); g.r(36, 24, 20, 14, '#a8dcf8'); g.l(12, 36, 20, 25, '#ffffff', 2); g.l(39, 36, 47, 25, '#ffffff', 2); g.r(6, 43, 54, 3, '#fff0c8'); g.r(8, 52, 50, 4, '#5a5f78'); });
ART.slipper = spr(92, 48, g => { g.poly([[4, 40], [4, 30], [40, 28], [58, 10], [74, 8], [87, 20], [88, 40]], '#e8417a'); g.poly([[44, 40], [58, 14], [74, 10], [86, 22], [88, 40]], '#ff6fa0'); g.r(3, 40, 87, 6, '#8a3a5a'); g.r(3, 40, 87, 2, '#c05a80'); for (let i = 0; i < 6; i++) g.e(66 + Math.cos(i * 1.05) * 8, 24 + Math.sin(i * 1.05) * 6, 5, 5, '#fff0f8', '#e0b8d0'); g.e(66, 24, 4, 4, '#ffd84a'); g.r(8, 31, 30, 3, '#ffc0d8'); });

// --- Деревья и декор ---
ART.pine = [0, 1, 2].map(v => spr(56, 84, g => {
  const c = v === 2 ? ['#e8f0ff', '#5a7ab0', '#3a5488'] : v ? ['#4a9a5c', '#2f7250', '#1f5244'] : ['#6ab85a', '#3f8a50', '#286046'];
  g.r(25, 68, 6, 15, '#6a4228'); g.r(29, 68, 2, 15, '#4a2c1c');
  for (let i = 3; i >= 0; i--) { const y = 6 + i * 15, w = 9 + i * 5.5; g.poly([[28, y - 5], [28 - w, y + 20], [28 + w, y + 20]], c[1]); g.poly([[28, y - 5], [30, y + 20], [28 + w, y + 20]], c[2]); g.poly([[28, y - 5], [28 - w, y + 20], [28 - w * .5, y + 17], [27, y + 4]], c[0]); }
}));
ART.bush = spr(40, 20, g => { g.e(10, 14, 9, 7, '#3f9a50', '#27704a', '#7ccc5c'); g.e(28, 14, 10, 7, '#3f9a50', '#27704a', '#7ccc5c'); g.e(19, 10, 10, 9, '#4aa854', '#27704a', '#8cdc68'); g.r(0, 18, 40, 2, null); g.r(14, 8, 2, 2, '#ef3b4a'); g.r(24, 12, 2, 2, '#ef3b4a'); });
ART.flower = [['#ffd84a', '#ffffff'], ['#ffffff', '#ff7a9a'], ['#ffd84a', '#c89aff']].map(([a, b]) => spr(9, 12, g => { g.r(4, 6, 1, 5, '#2f7a46'); g.r(3, 1, 3, 7, b); g.r(1, 3, 7, 3, b); g.r(3, 3, 3, 3, a); }, null));
ART.mush = spr(24, 26, g => { g.e(12, 9, 11, 8, '#48d8c0', '#2a94a0', '#a0fff0'); g.r(0, 13, 24, 5, null); g.r(9, 13, 6, 12, '#e8dcf0'); g.r(13, 13, 2, 12, '#b0a0c8'); g.r(5, 7, 3, 3, '#ffffff'); g.r(14, 5, 4, 3, '#ffffff'); });
ART.tent = spr(80, 50, g => { g.poly([[4, 48], [36, 4], [76, 48]], '#f0a030'); g.poly([[36, 4], [76, 48], [48, 48]], '#c06c20'); g.poly([[36, 8], [24, 48], [47, 48]], '#3a2430'); g.l(4, 48, 36, 4, '#ffd070', 2); });
ART.guitarIcon = spr(22, 22, g => { g.l(10, 12, 19, 3, '#8a4a28', 2); g.e(6, 15, 5, 5, '#f5b04a', '#d98a2e', '#f7d86a'); g.e(10, 11, 3.6, 3.6, '#f5b04a', '#d98a2e'); g.r(6, 13, 3, 3, INK); });

// --- Гора Аркадьевна. mood: angry | listen | hit | sing ---
function gora(mood, mouth) {
  return spr(250, 236, g => {
    const R = '#7f7aa8', S = '#565080', L = '#a9a4cc', N = '#f0f4ff', NS = '#b4c0e8';
    // туловище-гора с халатом
    const L0 = [], R0 = []; for (let y = 24; y < 236; y++) { const t = (y - 24) / 212, w = 30 + Math.pow(t, .8) * 92; L0.push([125 - w + Math.round(rnd(y >> 3) * 5), y]); R0.push([125 + w - Math.round(rnd((y >> 3) + 50) * 5), y]); }
    for (let i = 0; i < L0.length; i++) { const y = L0[i][1], a = L0[i][0], b = R0[i][0], m = 158 + Math.round(rnd(y >> 4) * 14) + i * .12; for (let x = a; x < b; x++) g.p(x, y, x > m ? S : x < a + 10 ? L : R); }
    for (let i = 0; i < 26; i++) { const x = 50 + rnd(i) * 150, y = 70 + rnd(i + 9) * 90; g.l(x, y, x + 5, y + 7, S, 2); }
    // халат в цветочек
    g.poly([[4, 236], [22, 196], [80, 178], [125, 214], [172, 178], [228, 196], [246, 236]], '#d0487a'); g.poly([[125, 214], [172, 178], [228, 196], [246, 236], [130, 236]], '#a83264');
    g.poly([[80, 178], [96, 174], [125, 206], [156, 174], [172, 178], [125, 220]], '#ffd0e0');
    for (let i = 0; i < 16; i++) { const x = 24 + i * 14, y = 210 + (i % 3) * 8; if (Math.abs(x - 125) > 14) { g.e(x, y, 3.5, 3.5, '#ffe89a'); g.e(x, y, 1.2, 1.2, '#e86a2a'); } }
    // снежная шевелюра
    g.e(125, 34, 46, 30, N, NS); g.e(88, 58, 18, 22, N, NS); g.e(163, 58, 18, 22, N, NS); g.e(125, 78, 40, 20, R); g.e(150, 80, 18, 18, R, S);
    for (let i = 0; i < 9; i++) g.poly([[86 + i * 9, 52], [91 + i * 9, 64 + (i % 2) * 5], [96 + i * 9, 52]], N);
    // бигуди
    const roll = (x, y, c, d) => { g.r(x - 12, y - 7, 24, 14, c); g.r(x - 12, y + 3, 24, 4, d); g.r(x - 12, y - 7, 24, 2, '#ffd8ea'); for (let k = -8; k <= 8; k += 4) { g.r(x + k, y - 3, 1, 2, d); g.r(x + k + 2, y + 1, 1, 2, d); } g.r(x - 14, y - 4, 2, 8, N); g.r(x + 12, y - 4, 2, 8, N); };
    roll(125, 12, '#ff6fa0', '#c83c70'); roll(94, 26, '#5fd0e0', '#2f8ab0'); roll(156, 26, '#5fd0e0', '#2f8ab0'); roll(125, 34, '#ffb840', '#d07a20'); roll(80, 48, '#ff6fa0', '#c83c70'); roll(170, 48, '#ff6fa0', '#c83c70');
    // лицо
    const eye = x => {
      if (mood === 'sing') { g.l(x - 12, 92, x, 84, INK, 3); g.l(x, 84, x + 12, 92, INK, 3); return; }
      if (mood === 'hit') { g.l(x - 9, 82, x + 9, 96, INK, 3); g.l(x + 9, 82, x - 9, 96, INK, 3); return; }
      g.e(x, 90, 14, 11, '#ffffff', '#c8cce8'); g.e(x - 5, 92, 5, 6, '#3a7a5a', '#1f4a3a'); g.r(x - 7, 90, 4, 5, INK); g.p(x - 7, 89, '#ffffff');
      for (let xx = -15; xx <= 15; xx++) for (let yy = -13; yy < (mood === 'listen' ? -6 : -3); yy++) if ((xx * xx) / 225 + (yy * yy) / 156 <= 1) g.p(x + xx, 90 + yy, '#6a8ae0');
    };
    eye(98); eye(150);
    const B = '#3a3458'; if (mood === 'listen') { g.l(82, 68, 112, 72, B, 5); g.l(138, 66, 166, 70, B, 5); } else if (mood === 'sing') { g.l(84, 72, 110, 68, B, 5); g.l(140, 68, 166, 72, B, 5); } else { g.l(82, 68, 114, 80, B, 6); g.l(168, 68, 134, 80, B, 6); }
    g.e(121, 110, 15, 17, '#c08a9c', '#94607c', '#e0b4c0'); g.e(114, 119, 4, 3, '#5a3450'); g.e(127, 119, 4, 3, '#5a3450'); g.e(130, 104, 3, 3, '#7a4860');
    g.e(82, 118, 11, 7, '#c86a90'); g.e(166, 118, 11, 7, '#a84a78');
    const M = [[24, 5], [26, 15], [22, 20]][mouth]; g.e(123, 146, M[0] + 4, M[1] + 5, '#e0385a', '#a82048'); g.e(123, 146, M[0], M[1], '#4a1028'); if (mouth) { g.r(108, 146 - M[1] + 2, 30, 5, '#ffffff'); g.r(118, 146 - M[1] + 2, 5, 5, '#ffd84a'); g.e(124, 146 + M[1] - 5, 12, 5, '#f07090'); }
    if (mood === 'listen') { g.e(216, 104, 16, 20, R, S, L); g.e(214, 106, 9, 12, S); g.l(196, 128, 210, 122, R, 8); }
  });
}
ART.gora = {}; for (const m of ['angry', 'listen', 'hit', 'sing']) ART.gora[m] = [0, 1, 2].map(k => gora(m, k));

// --- Тайлы ---
const THEMES = {
  meadow: { top: ['#a8e85c', '#5cc04a', '#2f8a46'], body: ['#a8683c', '#8a4e30', '#c4844c', '#6a3826'] },
  cave: { top: ['#7af0d0', '#3aa8a0', '#2a6c80'], body: ['#54407c', '#43306a', '#6a5498', '#2e2050'] },
  ice: { top: ['#ffffff', '#dceafe', '#a8c4f0'], body: ['#6a94d8', '#5078c0', '#96bcf0', '#3a5a9c'] },
  night: { top: ['#f0f4ff', '#b8c4f0', '#7a88c8'], body: ['#4a4880', '#3a386c', '#625fa0', '#282650'] },
};
function makeTiles(t) {
  const { top, body } = THEMES[t], [b, s, l, d] = body, out = {};
  // маска соседей: 1 верх, 2 право, 4 низ, 8 лево (бит = сосед есть)
  for (let m = 0; m < 16; m++) out[m] = [0, 1, 2, 3].map(v => spr(16, 16, g => {
    g.r(0, 0, 16, 16, b);
    for (let i = 0; i < 5; i++) { const x = Math.floor(rnd(v * 31 + i) * 13), y = Math.floor(rnd(v * 17 + i + 7) * 13); if (t === 'ice') { g.l(x, y + 3, x + 3, y, i % 2 ? l : s); } else { g.r(x, y, 3, 2, i % 2 ? l : s); g.p(x + 1, y + 2, i % 2 ? b : d); } }
    if (t === 'cave' && v === 3) { g.r(6, 6, 3, 4, '#48d8c0'); g.p(6, 6, '#c0fff0'); }
    if (!(m & 2)) { g.r(14, 0, 1, 16, d); g.r(15, 0, 1, 16, INK); } if (!(m & 8)) { g.r(1, 0, 1, 16, l); g.r(0, 0, 1, 16, INK); }
    if (!(m & 4)) { g.r(0, 13, 16, 2, d); g.r(0, 15, 16, 1, INK); }
    if (!(m & 1)) { g.r(0, 0, 16, 1, INK); g.r(0, 1, 16, 2, top[0]); g.r(0, 3, 16, 2, top[1]); for (let x = 0; x < 16; x++) { const h = 1 + Math.floor(rnd(x * 3 + v * 9) * 3.4); g.r(x, 5, 1, h, top[1]); g.p(x, 5 + h, top[2]); } }
  }, null));
  out.plat = [0, 1, 2].map(k => spr(16, 10, g => { g.r(0, 0, 16, 8, l); g.r(0, 0, 16, 1, INK); g.r(0, 1, 16, 2, top[0]); g.r(0, 3, 16, 1, top[1]); g.r(0, 6, 16, 1, s); g.r(0, 7, 16, 1, INK); g.p(5, 5, d); g.p(12, 4, d); if (k === 0) g.r(0, 0, 1, 8, INK); if (k === 2) g.r(15, 0, 1, 8, INK); }, null));
  return out;
}
ART.tiles = Object.fromEntries(Object.keys(THEMES).map(k => [k, makeTiles(k)]));
ART.spikes = { meadow: ['#c4844c', '#6a3826'], cave: ['#b898c8', '#5c4274'], ice: ['#e8f8ff', '#7ab0e8'], night: ['#e8f8ff', '#7ab0e8'] };
for (const k in ART.spikes) { const [a, b] = ART.spikes[k]; ART.spikes[k] = spr(16, 16, g => { for (const x of [1, 6, 11]) { g.poly([[x, 16], [x + 2.5, 4 + (x === 6 ? -2 : 0)], [x + 5, 16]], a); g.poly([[x + 2.5, 16], [x + 2.5, 5 + (x === 6 ? -2 : 0)], [x + 5, 16]], b); } }); }
ART.beat = [['#ff5f8f', '#ffb0c8', '#a82860'], ['#4ac8f0', '#b0f0ff', '#2470a8']].map(([a, l, d]) => spr(16, 16, g => { g.r(0, 0, 16, 16, INK); g.r(1, 1, 14, 14, a); g.r(1, 1, 14, 2, l); g.r(1, 1, 2, 14, l); g.r(1, 13, 14, 2, d); g.r(13, 1, 2, 14, d); g.r(8, 4, 1, 6, '#ffffff'); g.r(9, 4, 2, 2, '#ffffff'); g.r(6, 9, 3, 3, '#ffffff'); }, null));
ART.bridge = spr(16, 10, g => { g.r(0, 0, 16, 7, '#3cc8d8'); g.r(0, 0, 16, 2, '#d0fffa'); g.r(0, 5, 16, 2, '#2478a0'); g.r(3, 2, 2, 3, '#8ff8f0'); g.r(11, 2, 2, 3, '#8ff8f0'); g.r(0, 7, 16, 1, INK); }, null);

// --- Фоны ---
function skyCanvas(cols, w = 480, h = 270) {
  const g = new Px(w, h), n = cols.length - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = Math.min(.9999, y / h) * n, i = Math.floor(t); g.d[y * w + x] = cols[i + (t - i > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)]; }
  return g;
}
// Горный хребет, бесшовный по ширине: пики со светлой и тёмной стороной и снежной шапкой.
function ridge(w, h, seed, n, hMin, hMax, c, snow, line = null) {
  const g = new Px(w, h), pk = [];
  for (let i = 0; i < n; i++) pk.push([(i + .5 + (rnd(seed + i) - .5) * .7) * w / n, hMin + rnd(seed + i + 40) * (hMax - hMin), seed + i * 13]);
  pk.sort((a, b) => a[1] - b[1]); pk.reverse(); // дальние высокие рисуем первыми
  for (const [cx, ph, sd] of pk) for (let k = 0; k < ph; k++) {
    const y = h - ph + k, wl = k * (.75 + .25 * rnd(sd)) + rnd(sd + (k >> 2)) * 5, wr = k * (.75 + .3 * rnd(sd + 1)) + rnd(sd + 99 + (k >> 2)) * 5, rx = cx + (rnd(sd + 7 + (k >> 3)) - .4) * k * .28;
    const sl = snow ? ph * snow : 0;
    for (let x = Math.floor(cx - wl); x <= cx + wr; x++) {
      const dark = x > rx, z = sl * (.65 + .5 * rnd(sd + Math.floor(x / 5))) - Math.abs(x - cx) * .12, isSnow = k < z;
      const edge = line && (x <= cx - wl + 1 || x >= cx + wr - 1);
      g.p(((x % w) + w) % w, y, edge ? line : isSnow ? (dark ? c[3] : c[2]) : (dark ? c[1] : c[0]));
    }
  } return g;
}
function forest(w, h, seed, n, c) { const g = new Px(w, h); for (let i = 0; i < n; i++) { const x = i * w / n + rnd(seed + i) * 8, t = h * (.45 + rnd(seed + i + 70) * .5); for (let k = 0; k < t; k++) { const ww = (k % 9) * .55 + k * .16; for (let xx = -ww; xx <= ww; xx++) g.p(((Math.round(x + xx) % w) + w) % w, h - t + k, xx > 0 ? c[1] : c[0]); } } return g; }
function clouds(w, h, seed, n, c) { const g = new Px(w, h); for (let i = 0; i < n; i++) { const x = rnd(seed + i) * w, y = 12 + rnd(seed + i + 5) * (h - 30), s = .6 + rnd(seed + i + 9) * .8; for (const [dx, dy, r] of [[-20, 4, 8], [-8, -1, 11], [6, -4, 13], [20, 2, 9]]) { const R = r * s; for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) if (xx * xx + yy * yy < R * R && dy * s + yy < 7 * s) g.p((((Math.round(x + dx * s + xx)) % w) + w) % w, Math.round(y + dy * s + yy), yy + dy * s > 2 * s ? c[1] : c[0]); } } return g; }
function stalac(w, h, seed, n, c, up) { const g = new Px(w, h); for (let i = 0; i < n; i++) { const x = i * w / n, ww = w / n * (.5 + rnd(seed + i) * .6), t = h * (.3 + rnd(seed + i + 30) * .7); for (let k = 0; k < t; k++) { const q = ww * Math.pow(1 - k / t, 1.4) + 1; for (let xx = -q; xx <= q; xx++) g.p(((Math.round(x + xx) % w) + w) % w, up ? k : h - 1 - k, xx > q * .2 ? c[1] : c[0]); } } return g; }
const stars = (g, n, c) => { for (let i = 0; i < n; i++) { const x = rnd(i) * g.w, y = rnd(i + 300) * g.h * .7; g.p(x, y, c); if (i % 9 === 0) { g.p(x + 1, y, c); g.p(x - 1, y, c); g.p(x, y + 1, c); g.p(x, y - 1, c); } } };
const bgCache = {};
let backdrop = function (name) {
  if (bgCache[name]) return bgCache[name];
  let sky, L = [];
  const add = (g, f, y, drift = 0) => L.push({ c: g.canvas(), f, y, drift });
  if (name === 'meadow') {
    sky = skyCanvas(['#3b74cc', '#5a9ae0', '#8accee', '#c8eee8', '#fdeec0']); sky.e(372, 62, 20, 20, '#fff8d0');
    add(clouds(640, 90, 3, 6, ['#ffffff', '#cfe6f8']), .06, 14, .05); add(ridge(960, 190, 11, 8, 90, 180, ['#9ab4e4', '#7b93cc', '#ffffff', '#cad8f4'], .36), .12, 62);
    add(ridge(960, 120, 60, 11, 45, 105, ['#6a9cb8', '#4c7ca0', '#dff0f4', '#b0d0e0'], .12), .25, 140); add(forest(960, 80, 5, 70, ['#3f8a68', '#2c6c5a']), .42, 192);
  } else if (name === 'cave') {
    sky = skyCanvas(['#0e0a22', '#1a1236', '#2a1c4e', '#241a48']); for (let i = 0; i < 60; i++) sky.p(rnd(i) * 480, rnd(i + 80) * 270, i % 3 ? '#5a4a94' : '#48d8c0');
    add(stalac(640, 130, 4, 14, ['#38285e', '#2c1f4e'], 1), .12, 0); add(stalac(640, 130, 24, 12, ['#38285e', '#2c1f4e'], 0), .12, 140);
    add(stalac(960, 90, 44, 15, ['#4a3678', '#382860'], 1), .3, -8); add(stalac(960, 90, 64, 13, ['#4a3678', '#382860'], 0), .3, 190);
  } else if (name === 'ice') {
    sky = skyCanvas(['#251c58', '#4a2f80', '#8c4890', '#dc6c8c', '#f8ac80']); stars(sky, 40, '#e8d0ff'); sky.e(110, 176, 26, 26, '#ffd890').e(110, 176, 22, 22, '#fff0b0');
    add(clouds(640, 80, 9, 5, ['#e88aa0', '#a85a98']), .06, 60, .08); add(ridge(960, 200, 31, 7, 110, 190, ['#8a62ac', '#5c4690', '#ffd8d8', '#b48ac4'], .42), .12, 70); add(ridge(960, 130, 90, 10, 55, 120, ['#6c6cb8', '#4a4c94', '#f4f0ff', '#98a4e0'], .45), .28, 145);
  } else if (name === 'night') {
    sky = skyCanvas(['#06061a', '#0d1034', '#1a1e54', '#30347a']); stars(sky, 130, '#d8e0ff'); sky.e(70, 50, 18, 18, '#f8f4d8'); sky.e(64, 46, 4, 4, '#d8d0a8'); sky.e(76, 56, 3, 3, '#d8d0a8');
    add(ridge(960, 150, 71, 9, 60, 140, ['#2c3070', '#20245a', '#8a94d0', '#5a62a4'], .35), .12, 125);
  } else {
    sky = skyCanvas(['#2c2a68', '#6a4a9a', '#d86e90', '#fba878', '#ffe8a8']); stars(sky, 30, '#ffffff'); sky.e(240, 196, 44, 44, '#ffe890').e(240, 196, 38, 38, '#fffbe0');
    add(clouds(640, 80, 21, 6, ['#ffd0b0', '#e08898']), .06, 40, .1); add(ridge(960, 150, 31, 9, 60, 135, ['#9a5c9c', '#6c4488', '#ffe0d0', '#c888b0'], .4), .12, 125); add(ridge(960, 90, 13, 13, 30, 80, ['#5c4a90', '#443878', '#e8c8e0', '#9880b8'], .3), .25, 185);
  }
  return bgCache[name] = { sky: sky.canvas(), layers: L };
};

// --- Никита: загрузка и перекраска ленивцев на шортах ---
const HERO = {};
function loadHero(cb) {
  let n = 0; const go = (key, src, cell) => { const im = new Image(); im.onload = () => { HERO[key] = { im, cell, cache: {} }; if (++n === 2) cb(); }; im.src = src; };
  go('s', HERO_S, 64); go('b', HERO_B, 96);
}
// Гитара и костюм — перекраска палитры спрайта: видно во всей игре. Гитара: светлое дерево, тень, блик. Одежда: рубашка (3 тона), шорты (2 тона), кроссовки (2 тона)
const LOOK = { gtr: 'wood', suit: 'none' }, LOOKS = (() => {
  const g = (a, b, d) => ({ f5b04a: a, a05f22: b, d98a2e: d }), s = (a, b, d, e, f, m, n) => ({ a3c2f0: a, '84a3dc': b, '5f7dbb': d, '24386f': e, '16244f': f, ...(m ? { f4f4fa: m, c6cadd: n } : {}) });
  return { gtr: { bolt: g(0xe8303c, 0x8a1424, 0xff7a6a), twin: g(0x3ac8b0, 0x1c6a78, 0xa8f4d8), anvil: g(0x4a4458, 0x1c1826, 0x8a84a8), ice: g(0xa8e4ff, 0x5a94d8, 0xffffff), gold: g(0xffd84a, 0xb07a14, 0xfff8c0) },
    suit: { rock: s(0x3a3644, 0x2a2632, 0x1a1720, 0x4a4060, 0x2e2740), glam: s(0xff7ac0, 0xe0509c, 0xa82c74, 0x7a3ac8, 0x4a1c8a, 0xffe060, 0xd8a820), disco: s(0xffe9a8, 0xe8c870, 0xb08c3c, 0xe8417a, 0x9c1c4c), snow: s(0xffffff, 0xd8e8fa, 0x9ab8e0, 0x2f9ac8, 0x1c6490, 0xff7a4a, 0xc04a24), star: s(0xffd84a, 0xf0a828, 0xb0701c, 0x9c1c3c, 0x5c0c24, 0xffffff, 0xe0e0f0) } };
})();
// k: 0..8 — какая доля ленивцев вернулась на шорты
function heroSheet(key, k) {
  const h = HERO[key]; k = Math.max(0, Math.min(8, k)); const id = k + LOOK.gtr + LOOK.suit, swap = { ...(LOOKS.gtr[LOOK.gtr] || {}), ...(LOOKS.suit[LOOK.suit] || {}) }; if (h.cache[id]) return h.cache[id];
  const c = mkCanvas(h.im.width, h.im.height), x = c.getContext('2d'); x.drawImage(h.im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) if (a[i + 3] && a[i] === 90 && a[i + 1] === 162 && a[i + 2] === 230) {
    const p = i / 4, px = p % h.cell, py = Math.floor(p / c.width) % h.cell, on = rnd((px >> 1) * 7 + (py >> 1) * 13) * 8 < k;
    const col = on ? [170, 220, 255] : [36, 56, 111]; a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2];
  } else if (a[i + 3]) { const q = swap[(a[i] << 16 | a[i + 1] << 8 | a[i + 2]).toString(16).padStart(6, '0')]; if (q) { a[i] = q >> 16; a[i + 1] = q >> 8 & 255; a[i + 2] = q & 255; } }
  x.putImageData(d, 0, 0); return h.cache[id] = c;
}

// --- Текст ---
const fontCache = {};
function glyphs(col) {
  if (fontCache[col]) return fontCache[col];
  const keys = Object.keys(FONT), g = new Px(keys.length * 8, 8), idx = {};
  keys.forEach((ch, i) => { idx[ch] = i; for (let y = 0; y < 8; y++) { const b = parseInt(FONT[ch].substr(y * 2, 2), 16); for (let x = 0; x < 8; x++) if (b >> (7 - x) & 1) g.p(i * 8 + x, y, col); } });
  return fontCache[col] = { c: g.canvas(), idx };
}
function text(ctx, s, x, y, col = '#ffffff', o = {}) {
  s = tr(s); const sc = o.scale || 1, w = s.length * 8 * sc; if (o.align === 'center') x -= w / 2; else if (o.align === 'right') x -= w; x = Math.round(x); y = Math.round(y);
  const put = (c, dx, dy) => { const f = glyphs(c); for (let i = 0; i < s.length; i++) { const k = f.idx[s[i]]; if (k !== undefined) ctx.drawImage(f.c, k * 8, 0, 8, 8, x + i * 8 * sc + dx, y + dy + (o.wave ? Math.round(Math.sin(o.wave + i * .6) * 2 * sc) : 0), 8 * sc, 8 * sc); } };
  if (o.line) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) put(o.line, a * sc, b * sc); if (o.shadow) put(o.shadow, sc, sc);
  put(col, 0, 0);
}
function wrap(s, n) { s = tr(s); const out = []; let l = ''; for (const w of s.split(' ')) { if ((l + ' ' + w).trim().length > n) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); } if (l) out.push(l); return out; }
