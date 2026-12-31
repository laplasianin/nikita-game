// Рядовые враги «Пробкового сбора»: 8 видов × 3 раскраски, всё рисуется кодом на Px из art.js.
// enemyArt(kind, variant) -> {w,h,ax,ay, idle:[2], walk:[4], wind:[2], hit:[2], hurt:[1], fall:[1], down:[1], dance:[2], extra:{}}
// Смотрят вправо, (ax, ay) — точка между подошвами. Кадры одного вида (и extra тоже) одного размера.
// extra: bum.beg[2]; gop.squat[2]; tray.guard[1]; scoot — без самоката: foot[2] (стойка), footWalk[4], footWind[2], footHit[2], footHurt[1], footFall[1], footDown[1], footDance[2]; taster.sip[2];
//        loader.carry[4] (шаг с ящиком), loader.hold[1] (стоит с ящиком), loader.toss[1] (бросил); auditor.whistle[2]; lawyer.vanish[3].
//
// Устройство: поза — это скелет (таз, наклон спины, цели кистей и стоп), колени и локти считаются сами.
// Каждая часть рисуется в свой слой с тёмным контуром и накладывается, поэтому руки и ноги не сливаются с телом.
const enemyArt = (() => {
  const KINDS = ['bum', 'gop', 'tray', 'scoot', 'taster', 'loader', 'auditor', 'lawyer'];
  const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // Тройка тонов из одного цвета: основа, тень (в лиловый), блик (в тёплый) + цвет внутреннего контура
  const toneCache = {};
  const T = c => toneCache[c] = toneCache[c] || [c, mix(c, '#2a1650', .34), mix(c, '#fff6dc', .34), mix(c, INK, .8)];
  const WHITE = '#ffffff', MOUTH = '#6a1a24', rad = a => a * Math.PI / 180;
  const turn = (x, y, a) => { const s = Math.sin(rad(a)), k = Math.cos(rad(a)); return [x * k - y * s, x * s + y * k]; };
  // Рисование относительно точки
  const at = (g, X, Y) => {
    const o = { g };
    o.p = (x, y, c) => (g.p(X + x, Y + y, c), o); o.r = (x, y, w, h, c) => (g.r(X + x, Y + y, w, h, c), o);
    o.e = (x, y, a, b, c, s, l) => (g.e(X + x, Y + y, a, b, c, s, l), o); o.l = (x, y, a, b, c, t) => (g.l(X + x, Y + y, X + a, Y + b, c, t), o);
    o.poly = (p, c) => (g.poly(p.map(q => [X + q[0], Y + q[1]]), c), o); return o;
  };
  // Капсула с объёмом: сегмент руки или ноги
  function cap(g, x0, y0, x1, y1, r0, r1, t) {
    const R = Math.max(r0, r1) + 1, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
    for (let y = Math.floor(Math.min(y0, y1) - R); y <= Math.max(y0, y1) + R; y++) for (let x = Math.floor(Math.min(x0, x1) - R); x <= Math.max(x0, x1) + R; x++) {
      const k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L)), r = r0 + (r1 - r0) * k, u = (x - x0 - dx * k) / r, v = (y - y0 - dy * k) / r;
      if (u * u + v * v > 1) continue; const q = u * .5 + v * .8; g.p(x, y, q > .36 ? t[1] : q < -.55 ? t[2] : t[0]);
    }
  }
  // Трапеция туловища: y0..y1, полуширины a..b, выпуклость k
  function trap(o, y0, a, y1, b, t, k = 0, cx = 0) {
    for (let y = y0; y <= y1; y++) {
      const q = (y - y0) / (y1 - y0 || 1); let w = a + (b - a) * q + Math.sin(q * Math.PI) * k; if (y === y0) w -= 1.5;
      for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) { const u = (x - cx) / w; o.p(x, y, u > .52 || y === y1 ? t[1] : u < -.76 ? t[2] : t[0]); }
    }
  }
  // Сустав по двум точкам: длины a и b, sgn — куда гнётся. Слишком далёкая цель просто вытягивает конечность.
  function joint(x0, y0, x1, y1, a, b, sgn) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || .01; if (d >= a + b) return [x0 + dx * a / (a + b), y0 + dy * a / (a + b)];
    const m = Math.max(Math.abs(a - b) + .01, d), k = (a * a - b * b + m * m) / (2 * m), h = Math.sqrt(Math.max(0, a * a - k * k)); return [x0 + dx / d * k - dy / d * h * sgn, y0 + dy / d * k + dx / d * h * sgn];
  }

  // --- Лицо. Центр головы (0,0), лицо x -8..8, y -9..9, смотрит вправо в три четверти ---
  function face(o, F, ex) {
    const S = F.skin, rx = F.rx || 8.5, ry = F.ry || 9.5, n = F.nose || 0;
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const u = Math.abs(x) / rx, v = Math.abs(y) / ry; if (u ** 2.7 + v ** 2.7 <= 1) o.p(x, y, y > ry * .72 || (x < -rx * .5 && y > 3) ? S[1] : y < -5 && x < 2 ? S[2] : S[0]); }
    o.e(-rx, 1, 2.2, 3, S[0], S[1]); o.p(-rx, 1, S[1]); o.p(-rx, 2, S[1]);
    if (F.stubble) for (let y = 4; y <= 9; y++) for (let x = -6; x <= 8; x++) if (o.g.get(22 + x, 26 + y) && (y > 5 || x < -2)) o.p(x, y, (x + y) & 1 ? F.stubble : mix(F.stubble, S[0], .5));
    if (F.under) F.under(o, ex);
    const B = F.brow || '#3a2418', eye = F.eye || INK;
    if (ex === 'hurt') { o.l(-2, -4, 2, -1, INK).l(2, -1, -2, 1, INK).l(8, -4, 5, -1, INK).l(5, -1, 8, 1, INK); }
    else if (ex === 'dizzy') { for (const [x, w] of [[0, 3], [6, 2.6]]) o.e(x, -1, w + .4, 3.4, INK).e(x, -1, w - .6, 2.4, WHITE).e(x, -1, 1.1, 1.1, INK); }
    else if (ex === 'cool') { o.r(-8, -4, 17, 1, INK).r(-3, -4, 7, 5, INK).r(5, -4, 5, 5, INK).r(-2, 1, 5, 1, INK).r(6, 1, 3, 1, INK).r(-2, -3, 3, 1, '#5fe0e8').p(-2, -2, '#5fe0e8').r(6, -3, 2, 1, '#5fe0e8'); }
    else {
      o.r(-2, -3, 5, 5, WHITE).r(5, -3, 4, 5, WHITE).p(-2, 1, S[0]).p(-2, -3, S[0]).p(8, 1, S[0]);
      o.r(1, -2, 2, 3, eye).r(6, -2, 2, 3, eye).p(1, -2, WHITE);
      if (ex === 'sly') o.r(-2, -3, 5, 2, S[1]).r(5, -3, 4, 2, S[1]).r(1, -1, 2, 2, eye).r(6, -1, 2, 2, eye);
      if (ex === 'mad' || ex === 'yell') o.l(-2, -4, 3, -2, B, 2).l(9, -4, 6, -2, B, 2);
      else if (ex === 'sad') o.l(-3, -4, 2, -6, B, 2).l(6, -6, 9, -5, B, 2);
      else o.r(-3, -5, 5, F.thick ? 2 : 1, B).r(5, -5, 4, F.thick ? 2 : 1, B);
    }
    if (F.glasses && ex !== 'cool' && ex !== 'dizzy') { const G = F.glasses, j = ex === 'hurt' ? -6 : 0; /* от удара очки подскакивают на лоб */ for (const [x, w] of [[-3, 7], [5, 6]]) o.r(x, -4 + j, w, 1, G).r(x, 2 + j, w, 1, G).r(x, -4 + j, 1, 7, G).r(x + w - 1, -4 + j, 1, 7, G); o.r(-8, -2 + j / 2, 5, 1, G); }
    // нос выступает за край лица
    const N = F.noseC || S; o.e(8 + n * .5, 2.5, 2.4 + n * .8, 2, N[0], N[1], N[2]);
    if (ex === 'yell') o.r(1, 5, 6, 4, MOUTH).r(1, 5, 6, 1, WHITE).r(3, 8, 3, 1, '#e86a70');
    else if (ex === 'mad') o.r(0, 5, 8, 4, MOUTH).r(1, 6, 6, 2, WHITE).r(3, 6, 1, 2, '#b8b4cc').r(5, 6, 1, 2, '#b8b4cc');
    else if (ex === 'hurt') o.r(2, 5, 5, 4, MOUTH).r(3, 8, 3, 1, '#e86a70');
    else if (ex === 'dizzy') o.r(0, 6, 7, 1, MOUTH).r(4, 7, 3, 2, '#f08088');
    else if (ex === 'cool') o.r(0, 5, 8, 1, MOUTH).r(1, 6, 6, 2, WHITE).r(2, 8, 4, 1, MOUTH);
    else if (ex === 'sly') o.r(1, 7, 5, 1, MOUTH).p(6, 6, MOUTH);
    else if (ex === 'o') o.r(5, 5, 3, 3, MOUTH);
    else if (ex === 'smile') o.r(0, 5, 1, 1, MOUTH).r(1, 6, 5, 1, MOUTH).p(6, 5, MOUTH);
    else o.r(1, 6, 5, 1, MOUTH);
    if (F.over) F.over(o, ex);
  }

  // --- Сборка кадра ---
  const HG = [48, 48, 22, 35], BG = [64, 72, 32, 46]; // сетки головы и туловища: размер и точка крепления
  function figure(K, V, P) {
    const D = K.dim, G = new Px(D.w, D.h), gx = D.ax, gy = D.ay - 1;
    const put = (L, line) => { L.outline(line); for (let i = 0; i < G.d.length; i++) if (L.d[i]) G.d[i] = L.d[i]; };
    const layer = (fn, line = INK) => { const L = new Px(D.w, D.h); fn(L); put(L, line); };
    // поворот нарисованного прямо кусочка: точка (px,py) сетки ложится в (x,y)
    const obj = (x, y, a, w, h, px, py, fn, line = INK) => {
      const s = new Px(w, h); fn(s); x = Math.round(x); y = Math.round(y);
      layer(L => { const R = Math.ceil(Math.hypot(w, h)); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const [u, v] = turn(i, j, -a), c = s.get(Math.round(px + u), Math.round(py + v)); if (c) L.p(x + i, y + j, c); } }, line);
    };
    const lean = P.lean || 0, hip = [gx + (P.x || 0), gy - D.hip + (P.y || 0)], sp = turn(0, -(D.spine - (P.br || 0)), lean), nk = [Math.round(hip[0] + sp[0]), Math.round(hip[1] + sp[1])];
    const off = p => { const q = turn(p[0], p[1], lean); return [nk[0] + q[0], nk[1] + q[1]]; };
    const f = { G, layer, obj, hip, nk, gx, gy, V, P, lean, A: [nk[0] + P.hA[0], nk[1] + P.hA[1]], B: [nk[0] + P.hB[0], nk[1] + P.hB[1]] };
    const items = st => K.items && K.items(f, st);
    const arm = (sh, h, bend, far, open) => {
      const [sx, sy] = off(sh), [ex, ey] = joint(sx, sy, h[0], h[1], D.arm, D.arm, bend), t = V.sleeve, r = D.armR, d = Math.atan2(h[1] - ey, h[0] - ex), S = V.skin;
      layer(L => {
        const fr = V.bare ? S : t, wx = h[0] - Math.cos(d) * D.handR * .6, wy = h[1] - Math.sin(d) * D.handR * .6;
        cap(L, sx, sy, ex, ey, r, r * .92, fr); cap(L, ex, ey, wx, wy, r * .92, r * .8, fr);
        if (V.bare) cap(L, sx, sy, sx + (ex - sx) * .3, sy + (ey - sy) * .3, r + .3, r + .2, V.bare === 1 ? S : V.bare);
        if (V.stripe) { L.l(sx, sy - 1, ex, ey - 1, V.stripe); L.l(ex, ey - 1, wx, wy - 1, V.stripe); }
        if (V.cuff) L.l(wx - Math.sin(d) * r * .7, wy + Math.cos(d) * r * .7, wx + Math.sin(d) * r * .7, wy - Math.cos(d) * r * .7, V.cuff, 2);
        const H = V.glove || S, q = D.handR; L.e(h[0], h[1], q, q, H[0], H[1], H[2]);
        if (open) for (const a of [-.75, 0, .75]) L.l(h[0] + Math.cos(d + a) * (q - .5), h[1] + Math.sin(d + a) * (q - .5), h[0] + Math.cos(d + a) * (q + 2), h[1] + Math.sin(d + a) * (q + 2), a > 0 ? H[1] : H[0], 2);
      }, mix((V.bare ? S : t)[3], INK, .2));
    };
    const leg = (hx, F, far, bend = -1) => {
      const a = F[2] || 0, x = gx + F[0], y = gy + F[1], an = turn(0, -4, a), q = turn(hx, -1, lean), h = [hip[0] + q[0], hip[1] + q[1]], ank = [x + an[0], y + an[1]];
      const [kx, ky] = joint(h[0], h[1], ank[0], ank[1], P.ll || D.leg, P.ll || D.leg, bend), t = far ? [V.legs[1], mix(V.legs[1], INK, .25), V.legs[0]] : V.legs;
      layer(L => { cap(L, h[0], h[1], kx, ky, D.legR, D.legR * .95, t); cap(L, kx, ky, ank[0], ank[1], D.legR * .95, D.legR * .8, t); if (V.legStripe) { L.l(h[0], h[1], kx, ky, V.legStripe); L.l(kx, ky, ank[0], ank[1], V.legStripe); } }, V.legs[3]);
      const c = V.shoe, b = D.shoe || 0;
      obj(x, y, a, 16, 9, 4, 6, s => { s.r(2 - (b >> 1), 2 - b, 5 + b, 5 + b, c[0]); s.r(2 - (b >> 1), 4 - (b >> 1), 8 + b, 3 + (b >> 1), c[0]); s.r(2 - (b >> 1), 2 - b, 2, 4, c[2]); s.r(7, 4 - (b >> 1), 2, 1, c[2]); s.r(2 - (b >> 1), 6, 8 + b, 1, V.sole || c[1]); }, c[3]);
    };
    items(0);
    if (!P.farTop) arm(D.shB, f.B, P.eB || -1, 1, P.oB); items(1);
    leg(D.hipW, P.fB, 1); if (!P.squat) leg(-D.hipW, P.fA, 0);
    obj(hip[0], hip[1], P.tl === undefined ? lean : P.tl, ...BG, g => K.body(at(g, BG[2], BG[3]), V, P, D.spine - (P.br || 0)), V.coat[3]);
    if (P.squat) { leg(D.hipW, P.fB, 0); leg(-D.hipW, P.fA, 0, 1); } items(2);
    const hd = P.hd || [0, 0], ha = P.ha || 0;
    obj(nk[0] + hd[0] + (D.head || 0), nk[1] + 1 + hd[1], ha, ...HG, g => K.head(at(g, 22, 26), V, P.ex || K.mood || 'calm', P), V.skin[3]);
    items(3);
    if (P.farTop) { arm(D.shB, f.B, P.eB || -1, 1, P.oB); items(4); }
    arm(D.shA, f.A, P.eA || 1, 0, P.oA); items(5);
    if (P.after) P.after(f);
    // ниже линии опоры ничего нет; внешний край всегда чёрный
    for (let y = gy + 2; y < D.h; y++) for (let x = 0; x < D.w; x++) G.d[y * D.w + x] = null;
    const o = G.d.slice(); for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) if (o[y * D.w + x] && (y === gy + 1 || !G.get(x - 1, y) && !(x > 0 && o[y * D.w + x - 1]) || !(x < D.w - 1 && o[y * D.w + x + 1]) || !(y > 0 && o[(y - 1) * D.w + x]) || !o[(y + 1) * D.w + x])) G.d[y * D.w + x] = INK;
    return G;
  }

  // --- Общие позы. Кисти — от основания шеи, стопы — от точки опоры [x, y, поворот носка] ---
  const POSES = {
    idle: [{ fA: [-5, 0], fB: [4, 0], hA: [-6, 13], hB: [9, 11] }, { fA: [-5, 0], fB: [4, 0], hA: [-6, 13], hB: [9, 11], br: 1 }],
    walk: [
      { fA: [7, 0, -12], fB: [-9, -3, 28], hA: [-11, 9], hB: [10, 9], y: 1, lean: 4 }, { fA: [1, 0], fB: [-5, -5, 28], hA: [-6, 12], hB: [8, 11], lean: 4 },
      { fA: [-9, -3, 28], fB: [7, 0, -12], hA: [3, 12], hB: [5, 12], y: 1, lean: 4 }, { fA: [-5, -5, 28], fB: [1, 0], hA: [-4, 13], hB: [8, 11], lean: 4 }],
    wind: [{ fA: [-8, 0], fB: [6, 0], hA: [-13, 4], hB: [8, 7], x: -2, y: 1, lean: -10, ex: 'mad' }, { fA: [-9, 0], fB: [6, 0], hA: [-15, 1], hB: [8, 5], x: -3, y: 1, lean: -15, ex: 'mad' }],
    hit: [{ fA: [-9, 0], fB: [10, 0], hA: [18, 3], hB: [6, 9], x: 3, y: 1, lean: 16, ex: 'yell' }, { fA: [-9, 0], fB: [10, 0], hA: [16, 5], hB: [6, 10], x: 3, y: 2, lean: 18, ex: 'yell' }],
    hurt: [{ fA: [-5, 0], fB: [9, -2, -24], hA: [-10, -2], hB: [11, 0], x: -2, lean: -20, hd: [-1, 1], ex: 'hurt', oA: 1, oB: 1 }],
    fall: [{ fA: [20, -21, -70], fB: [17, -11, -50], hA: [6, -14], hB: [-1, 13], x: 4, y: -6, lean: -78, ha: -90, hd: [1, 0], ex: 'hurt', oA: 1, oB: 1, eA: -1 }],
    down: [{ fA: [22, -3, -80], fB: [18, -2, -100], hA: [5, 7], hB: [-5, -8], x: 6, y: 4, lean: -90, ha: -90, hd: [1, -2], ex: 'dizzy', oA: 1, eB: 1 }],
    dance: [{ fA: [-6, 0], fB: [7, -4, -18], hA: [-14, -10], hB: [13, -15], x: -2, lean: -7, hd: [-1, 0], ex: 'cool', oA: 1, oB: 1, eA: -1 }, { fA: [-8, -4, 18], fB: [5, 0], hA: [-12, -15], hB: [15, -10], x: 1, lean: 7, hd: [1, 0], ex: 'cool', oA: 1, oB: 1, eA: -1 }],
  };
  const BASE = { w: 96, h: 70, ax: 44, ay: 67, hip: 11, spine: 12, leg: 5, legR: 2.9, arm: 6, armR: 2.7, handR: 2.7, shA: [-6, 3], shB: [5, 3], hipW: 3 };
  const SK = T('#f6b48a'), SK2 = T('#e09a6c'), SK3 = T('#ffc8a4');
  const METAL = ['#b8c4dc', '#7c88ac', '#f4f8ff', '#2a2e44'], PAPER = ['#f8f6ec', '#c4c6dc', '#ffffff', '#4a4860'];

  // --- Предметы ---
  const seeds = (f, h, a = 0) => f.obj(h[0], h[1] - 1, a, 12, 14, 5, 9, s => { s.poly([[1, 3], [10, 3], [6, 13], [5, 13]], '#f4ecd0'); s.poly([[7, 3], [10, 3], [6, 13]], '#c8b890'); s.e(5.5, 3, 4, 2, '#3a3034', '#1c181c', '#6a6068'); s.r(3, 6, 4, 1, '#a89870'); });
  const bottle = (f, h, a, c) => f.obj(h[0], h[1], a, 11, 20, 5, 4, s => { s.r(4, 1, 3, 3, '#e8c040'); s.r(4, 4, 3, 5, c[0]); s.r(2, 9, 7, 9, c[0]); s.r(3, 8, 5, 1, c[0]); s.r(7, 9, 2, 9, c[1]); s.r(3, 9, 1, 8, c[2]); s.r(2, 12, 7, 4, '#f8f0d8'); s.r(4, 13, 3, 2, '#d04848'); });
  const glass = (f, h, a, c) => f.obj(h[0], h[1], a, 13, 17, 6, 12, s => { s.e(6, 5, 4.6, 5, '#d8ecfa'); s.r(1, 0, 11, 2, null); s.r(2, 5, 9, 2, c[0]); s.e(6, 7, 3.6, 3, c[0], c[1]); s.r(3, 3, 1, 3, WHITE); s.r(6, 10, 1, 4, '#d8ecfa'); s.r(4, 14, 5, 1, '#d8ecfa'); });
  const tray = (f, x, y, a, flat) => f.obj(x, y, a, 20, 38, 9, 18, s => { const w = flat ? 4 : 7; s.e(9, 18, w, 16, METAL[1]); s.e(8.4, 17.6, w - .8, 15.2, METAL[0], METAL[1], METAL[2]); if (!flat) { s.e(9, 18, 4.4, 11.6, METAL[1]); s.e(9.4, 18.6, 4, 11, '#a4b2d0', '#8c98bc', '#dce6f8'); s.l(7, 20, 11, 11, WHITE); s.l(8, 23, 12, 14, WHITE); } });
  const folder = (f, h, a, c) => f.obj(h[0], h[1], a, 18, 22, 8, 16, s => { s.r(3, 1, 13, 17, PAPER[0]); s.r(14, 2, 2, 16, PAPER[1]); s.r(2, 3, 12, 17, c[0]); s.r(2, 3, 2, 17, c[1]); s.r(2, 3, 12, 1, c[2]); s.r(6, 7, 6, 4, PAPER[0]); s.r(7, 8, 4, 1, '#5a5870'); s.r(12, 12, 2, 3, '#e8c040'); });
  const briefcase = (f, h, a, c) => f.obj(h[0], h[1], a, 24, 20, 11, 3, s => { s.r(8, 2, 7, 1, c[1]); s.r(8, 2, 1, 4, c[1]); s.r(14, 2, 1, 4, c[1]); s.r(2, 6, 19, 12, c[0]); s.r(2, 6, 19, 1, c[2]); s.r(2, 15, 19, 3, c[1]); s.r(2, 10, 19, 1, c[1]); s.r(10, 9, 3, 3, '#f0c848'); s.r(2, 6, 2, 2, '#f0c848'); s.r(19, 6, 2, 2, '#f0c848'); });
  const writ = (f, h, a) => f.obj(h[0], h[1], a, 16, 20, 3, 14, s => { s.r(2, 1, 12, 16, PAPER[0]); s.r(12, 2, 2, 15, PAPER[1]); s.r(4, 3, 7, 1, INK); for (let i = 0; i < 3; i++) s.r(4, 6 + i * 2, 7 - i % 2 * 2, 1, '#8a8aa4'); s.e(9.5, 13, 2.4, 2.4, '#e03848'); });
  const crate = (f, x, y, c, a = 0) => f.obj(x, y, a, 34, 24, 16, 20, s => { s.r(1, 1, 31, 20, c[0]); s.r(1, 1, 31, 2, c[2]); for (const y of [7, 14]) s.r(1, y, 31, 1, c[3]); s.r(1, 19, 31, 2, c[1]); s.r(3, 1, 4, 20, c[1]); s.r(27, 1, 4, 20, c[1]); s.r(3, 1, 1, 20, c[2]); s.r(27, 1, 1, 20, c[2]); for (const x of [12, 17, 22]) { s.r(x, 9, 2, 2, '#2c6b3f'); s.r(x - 1, 11, 4, 3, '#4f9a68'); } });
  function scooter(f, x, y, a, V, sp = 0) {
    f.obj(x, y, a, 48, 38, 20, 34, s => {
      const c = V.scoot; s.l(37, 30, 33, 12, METAL[1], 3); s.l(36, 30, 32, 12, METAL[0], 1); s.r(4, 27, 32, 3, c[0]); s.r(4, 27, 32, 1, c[2]); s.r(4, 29, 32, 1, c[1]); s.l(1, 25, 6, 27, c[1], 2); s.l(29, 11, 36, 10, INK, 3); s.r(35, 16, 4, 4, '#fff0a0');
      for (const X of [5, 37]) { s.e(X, 31, 4, 3.8, '#34344a', '#1c1c2c'); s.e(X, 31, 2, 2, METAL[0]); s.p(X + (sp & 1 ? 1 : -1), 31 + (sp & 2 ? 1 : -1), INK); }
    });
  }

  // --- Виды ---
  const K = {};
  K.bum = {
    dim: { ...BASE, spine: 12 }, mood: 'smile',
    vars: [
      { skin: SK2, coat: T('#8a6a4c'), hat: T('#6c6a80'), fur: T('#c8b49c'), scarf: T('#b04848'), patch: '#5878a8', legs: T('#4c5068'), shoe: T('#6a4a34'), stubble: '#a87458' },
      { skin: SK, coat: T('#5c7c50'), hat: T('#7a4c38'), fur: T('#e8d8b8'), scarf: T('#e0a838'), patch: '#c06a4a', legs: T('#6a5a50'), shoe: T('#4a4c60'), stubble: '#b88468', beard: T('#a8a0a4') },
      { skin: SK2, coat: T('#6c5a94'), hat: T('#3c5c88'), fur: T('#e4e8f4'), scarf: T('#58a898'), patch: '#d8b850', legs: T('#58504c'), shoe: T('#8a5a3c'), stubble: '#a87458', beard: T('#b8683c') }],
    body(o, V, P, n) {
      const c = V.coat; trap(o, -n, 7, 5, 10, c, 0); o.r(-1, -n + 3, 1, n + 2, c[3]);
      o.r(2, -6, 2, 2, c[2]).r(2, -1, 2, 2, c[2]); o.r(4, 0, 5, 5, V.patch).p(4, 0, c[3]).p(8, 0, c[3]).p(4, 4, c[3]).p(8, 4, c[3]);
      o.r(-7, -1, 6, 1, c[1]).r(-8, 6, 3, 1, c[0]).r(-2, 6, 2, 1, c[1]).r(4, 6, 3, 1, c[1]); o.l(-6, -5, -3, -3, c[1]).l(4, -4, 6, -5, c[1]);
      o.r(-7, -n - 1, 14, 4, V.scarf[0]).r(-7, -n + 2, 14, 1, V.scarf[1]).r(2, -n + 2, 4, 6, V.scarf[0]).r(5, -n + 2, 1, 6, V.scarf[1]).r(2, -n + 5, 4, 1, V.scarf[2]);
    },
    head(o, V, ex, P) {
      face(o, { skin: V.skin, stubble: V.stubble, nose: .6, noseC: T('#f07860'), thick: 1, brow: V.beard ? V.beard[1] : '#4a3428',
        under(o) { if (V.beard) { const b = V.beard; o.e(1, 8, 8, 5, b[0], b[1], b[2]).r(-7, 2, 3, 6, b[0]); o.r(-3, 3, 11, 1, V.skin[0]); } } }, ex);
      const h = V.hat, u = V.fur, w = P.flap || 0; // ушанка: меховой козырёк, ближнее ухо висит, дальнее торчит вбок
      o.e(-2, -10, 9.5, 5.6, h[0], h[1], h[2]); o.r(-11, -9, 5, 5, h[0]);
      o.l(8, -9, 13, -11 - w, u[3], 6).l(8, -9, 13, -11 - w, u[0], 4).l(9, -10, 13, -13 - w, u[2]).p(16, -11 - w, u[1]);
      o.r(-6, -13, 15, 8, u[3]).r(-5, -12, 13, 6, u[0]).r(-5, -12, 13, 1, u[2]).r(-5, -7, 13, 1, u[1]); for (let i = 0; i < 6; i++) o.p(-4 + i * 2, -10 + (i & 1) * 2, u[1]);
      o.e(-9, 0 + w, 4, 7.5, u[3]).e(-9.4, -1 + w, 3.4, 6.6, u[0], u[1], u[2]); for (let i = 0; i < 4; i++) o.p(-10 + (i & 1) * 2, -4 + i * 2 + w, u[1]); o.l(-10, 7 + w, -11, 10 + w, u[1]);
    },
    over: {
      idle: [{ hB: [14, 6], hA: [-6, 12], oB: 1, lean: 5 }, { hB: [15, 6], hA: [-6, 12], oB: 1, lean: 5, flap: 1 }],
      walk: [{ hB: [14, 7], oB: 1, lean: 8 }, { hB: [14, 6], oB: 1, lean: 8, flap: 1 }, { hB: [14, 7], oB: 1, lean: 8 }, { hB: [14, 6], oB: 1, lean: 8, flap: 1 }],
      wind: [{ hA: [-15, 0], hB: [14, -3], oA: 1, oB: 1 }, { hA: [-16, -7], hB: [15, -9], oA: 1, oB: 1 }],
      hit: [{ hA: [18, 5], hB: [20, 0], oA: 1, oB: 1, flap: -1 }, { hA: [17, 7], hB: [19, 3], oA: 1, oB: 1 }],
    },
    extra: { beg: [{ fA: [-9, -2, 40], fB: [7, 0], y: 5, lean: 8, hA: [12, 7], hB: [16, 4], oA: 1, oB: 1, ex: 'sad' }, { fA: [-9, -2, 40], fB: [7, 0], y: 5, lean: 8, br: 1, hA: [12, 6], hB: [16, 3], oA: 1, oB: 1, ex: 'sad' }] },
  };
  K.gop = {
    dim: { ...BASE }, mood: 'sly',
    vars: [
      { skin: SK, coat: T('#2c4c98'), line: '#f4f6ff', cap: T('#4a4a5c'), legs: T('#2c4c98'), shoe: T('#e8e8f4'), sole: '#8a90b0', hair: '#3a2a20', shirt: '#e8e8f0' },
      { skin: SK3, coat: T('#b8303c'), line: '#ffe8a0', cap: T('#8a6a48'), legs: T('#343448'), shoe: T('#4a4a60'), sole: '#e8e8f0', hair: '#c08038', shirt: '#343448', chain: 1 },
      { skin: SK2, coat: T('#2c8a5c'), line: '#f4f6ff', cap: T('#28344c'), legs: T('#2c8a5c'), shoe: T('#d88838'), sole: '#f0e0c0', hair: '#1c1820', shirt: '#f0d050', tooth: 1 }],
    body(o, V, P, n) {
      const c = V.coat; trap(o, -n, 7, 1, 6, c, 1); o.poly([[-1, -n], [5, -n], [3, -n + 5]], V.shirt); o.r(2, -n + 4, 1, n - 3, V.line); o.r(-6, 0, 13, 2, c[1]);
      o.r(-7, -n + 5, 15, 1, V.line).r(-7, -n + 7, 15, 1, V.line); if (V.chain) o.l(-1, -n + 1, 2, -n + 4, '#ffd040').l(2, -n + 4, 5, -n + 1, '#ffd040');
    },
    head(o, V, ex, P) {
      o.r(-8, -5, 4, 7, V.hair); face(o, { skin: V.skin, brow: V.hair, thick: 1, stubble: 0 }, ex); o.r(-7, -6, 3, 6, V.hair).r(-6, 0, 1, 2, V.hair);
      if (V.tooth && ex !== 'hurt') o.p(4, 6, '#ffd040'); if (ex === 'sly') o.r(7, 6, 1, 1, '#2a2024').p(8, 7, WHITE);
      const h = V.cap; o.e(-1, -9, 10, 5, h[0], h[1], h[2]).r(-10, -8, 19, 3, h[0]).r(-10, -6, 19, 1, h[1]).r(7, -7, 7, 2, h[1]).r(8, -8, 5, 1, h[0]).r(-1, -14, 2, 1, h[1]).l(-1, -13, -4, -8, h[1]).l(1, -13, 4, -8, h[1]);
    },
    items(f, st) { if (st === 1 && f.P.seed !== 0) seeds(f, f.B, f.P.seed || 0); if (st === 5 && f.P.fly) seeds(f, [f.gx + f.P.fly[0], f.gy + f.P.fly[1]], f.P.fly[2]); },
    over: {
      idle: [{ hA: [-2, 11], hB: [11, 8] }, { hA: [3, 7], hB: [11, 8], eA: 1 }], walk: [{ lean: -3, hB: [13, 7] }, { lean: -3, hB: [12, 8] }, { lean: -3, hB: [11, 9] }, { lean: -3, hB: [12, 8] }],
      wind: [{ fA: [-6, 0], fB: [5, -8, -10], hA: [-12, 5], hB: [14, 5], lean: -12 }, { fA: [-6, 0], fB: [8, -11, 5], hA: [-13, 3], hB: [15, 3], lean: -16 }],
      hit: [{ fA: [-5, 0], fB: [22, -15, -35], hA: [-12, 4], hB: [9, 1], x: -1, y: 0, lean: -20, seed: 0, fly: [18, -36, 40], ex: 'yell' }, { fA: [-5, 0], fB: [20, -12, -25], hA: [-12, 6], hB: [9, 3], x: -1, y: 0, lean: -16, seed: 0, fly: [22, -32, 80], ex: 'yell' }],
      hurt: [{ seed: 0, fly: [16, -40, 50] }], fall: [{ seed: 0, fly: [18, -38, 120] }], down: [{ seed: 0, fly: [28, -2, 90] }], dance: [{ seed: 0 }, { seed: 0 }],
    },
    extra: { squat: [{ squat: 1, ll: 7, fA: [-7, 0], fB: [6, 0], x: -2, y: 5, lean: 8, hA: [8, 9], hB: [12, 5], hd: [1, 0] }, { squat: 1, ll: 7, fA: [-7, 0], fB: [6, 0], x: -2, y: 5, lean: 8, br: 1, hA: [8, 1], hB: [12, 5], hd: [1, 0], eA: 1 }] },
  };
  K.tray = {
    dim: { ...BASE, w: 104, ax: 46, h: 74, ay: 71, hip: 12, spine: 13, armR: 3.3, handR: 3, legR: 3.6, hipW: 5, shA: [-9, 4], shB: [8, 4], arm: 7, head: 1 }, mood: 'calm',
    vars: [
      { skin: SK3, coat: T('#c84a6c'), apron: T('#f4f0e4'), scarf: T('#e84848'), dot: '#ffe89a', legs: T('#e0a890'), shoe: T('#5a4048'), sleeve: T('#c84a6c'), hair: '#8a4a28', lip: '#d82848' },
      { skin: SK, coat: T('#3c84a8'), apron: T('#f0c858'), scarf: T('#3c9c68'), dot: '#f4f4e0', legs: T('#c89880'), shoe: T('#3c4464'), hair: '#d8a040', lip: '#c83868', beads: '#e84848' },
      { skin: SK2, coat: T('#7c58a8'), apron: T('#8cc8b8'), scarf: T('#f0943c'), dot: '#fff4d0', legs: T('#b88468'), shoe: T('#7a3c3c'), hair: '#3a2430', lip: '#a82040', gold: 1 }],
    body(o, V, P, n) {
      const c = V.coat, a = V.apron; trap(o, -n, 10, 6, 14, c, 2.5); trap(o, -n + 5, 6, 4, 9, a, 2, 3); o.l(-7, -n, -3, -n + 5, a[1], 2).l(6, -n, 8, -n + 5, a[1], 2);
      o.r(-13, -2, 27, 2, a[1]); o.r(0, 0, 7, 1, a[1]).r(0, 1, 1, 3, a[1]).r(6, 1, 1, 3, a[1]); for (let i = 0; i < 4; i++) o.r(-13 + i * 3, 3 + (i & 1), 1, 1, V.dot); if (V.beads) for (let i = 0; i < 5; i++) o.p(-3 + i * 2, -n + 1 + (i & 1), V.beads);
    },
    head(o, V, ex, P) {
      const h = V.scarf; face(o, { skin: V.skin, rx: 9.4, nose: .2, brow: V.hair, thick: 1, eye: '#2c3c60', under(o) { o.e(-1, 4, 2.4, 1.6, '#f08888').p(8, 5, '#f08888'); } }, ex);
      if (!/yell|hurt|cool|dizzy|mad/.test(ex)) o.r(1, 6, 6, 1, V.lip).r(2, 7, 4, 1, V.lip); if (V.gold) o.r(-9, 4, 2, 3, '#ffd040');
      o.e(3, -7, 6, 2.4, V.hair); o.e(-2, -7, 9.5, 6.5, h[0], h[1], h[2]).e(-8, -1, 4, 8, h[0], h[1]).r(0, -5, 9, 3, null); // платок
      face2(o, V, ex); o.e(5, -6, 5, 1.8, V.hair); o.l(-4, -9, 8, -9, h[1]); for (const [x, y] of [[-6, -8], [-1, -11], [3, -9], [-9, -3], [-8, 3]]) o.r(x, y, 2, 2, V.dot);
      o.e(-10, 8, 3, 2, h[0], h[1]).e(-12, 11, 2, 2.6, h[0], h[1]);
    },
    items(f, st) {
      const P = f.P; if (st !== 5 || P.tray === null) return; const t = P.tray || [0, 0, 0];
      tray(f, f.B[0] + 3 + t[0], f.B[1] + t[1], t[2], t[3]);
    },
    over: {
      idle: [{ hA: [6, 11], hB: [15, 8], fA: [-7, 0], fB: [6, 0] }, { hA: [6, 11], hB: [15, 8], fA: [-7, 0], fB: [6, 0] }],
      walk: [{ hA: [6, 11], hB: [15, 8], lean: 3, fA: [6, 0, -10] }, { hA: [6, 11], hB: [15, 8], lean: 3, fA: [-1, 0] }, { hA: [6, 11], hB: [15, 8], lean: 3 }, { hA: [6, 11], hB: [15, 8], lean: 3 }],
      wind: [{ hA: [-12, -13], hB: [4, -19], tray: [-7, -3, 78], eA: -1 }, { hA: [-15, -12], hB: [-1, -20], tray: [-10, -1, 58], eA: -1 }],
      hit: [{ hA: [15, 6], hB: [20, 4], tray: [6, 0, 68, 0], lean: 14 }, { hA: [14, 9], hB: [19, 8], tray: [6, 1, 88, 1], lean: 16 }],
      hurt: [{ hA: [-14, 0], hB: [14, 2], tray: [6, 0, 24] }], fall: [{ y: -10, hA: [6, -16], tray: [27, -18, 50, 0, 1] }], down: [{ y: 0, hA: [8, 6], fA: [23, -2, -80], fB: [20, -7, -95], hd: [1, 0], hB: [8, 0], tray: [2, -11, 86, 1, 1] }],
      dance: [{ hA: [-17, -8], hB: [15, -16], tray: [-2, -5, 78, 1] }, { hA: [-15, -14], hB: [16, -13], tray: [-1, -5, 102, 1] }],
    },
    extra: { guard: [{ fA: [-8, 0], fB: [7, 0], y: 2, lean: 10, hA: [9, 8], hB: [14, 6], hd: [-2, 2], ex: 'mad' }] },
  };
  // Повторное лицо поверх платка: вырез вокруг глаз
  function face2(o, V, ex) { const s = new Px(48, 48), q = at(s, 22, 26); face(q, { skin: V.skin, rx: 9.4, nose: .2, brow: V.hair, thick: 1, eye: '#2c3c60', under(o) { o.e(-1, 4, 2.4, 1.6, '#f08888').p(8, 5, '#f08888'); } }, ex); if (!/yell|hurt|cool|dizzy|mad/.test(ex)) q.r(1, 6, 6, 1, V.lip).r(2, 7, 4, 1, V.lip); for (let y = -6; y <= 10; y++) for (let x = -5; x <= 13; x++) { const c = s.get(22 + x, 26 + y); if (c && (x + 5) + (y + 6) > 2) o.p(x, y, c); } }
  K.scoot = {
    dim: { ...BASE, w: 104, ax: 46, h: 76, ay: 73, spine: 12 }, mood: 'calm',
    vars: [
      { skin: SK, coat: T('#f0c430'), box: T('#f0c430'), mark: '#3a3448', helm: T('#f4f4fa'), helm2: '#f0c430', legs: T('#3c4460'), shoe: T('#e85a48'), scoot: T('#4a5478'), hair: '#5a3420' },
      { skin: SK2, coat: T('#38b088'), box: T('#38b088'), mark: '#f4fff0', helm: T('#343848'), helm2: '#38d8a0', legs: T('#6a5a48'), shoe: T('#f0f0f8'), scoot: T('#c84848'), hair: '#1c1820', specs: 1 },
      { skin: SK3, coat: T('#e8609c'), box: T('#e8609c'), mark: '#fff0a0', helm: T('#5a8ae0'), helm2: '#fff0f8', legs: T('#44406c'), shoe: T('#48c0d0'), scoot: T('#e8e0f0'), hair: '#e0a040', flag: 1 }],
    body(o, V, P, n) { const c = V.coat; trap(o, -n, 7, 1, 6, c, .5); o.r(2, -n + 1, 1, n, c[3]).r(-7, -n + 6, 14, 2, '#f4f8ff').r(3, -n + 6, 4, 2, '#b8c4dc').r(-5, -n + 1, 2, n - 1, V.mark).r(-3, -n - 1, 8, 2, c[1]); },
    head(o, V, ex, P) {
      const h = V.helm; o.r(-8, -4, 4, 8, V.hair); face(o, { skin: V.skin, brow: V.hair }, ex); o.r(-7, -5, 2, 6, V.hair);
      o.e(-1, -7, 10.4, 8, h[0], h[1], h[2]); o.r(-12, -4, 24, 6, null); const s = new Px(48, 48), q = at(s, 22, 26); face(q, { skin: V.skin, brow: V.hair }, ex); q.r(-8, -5, 3, 7, V.hair).r(-6, 1, 1, 9, '#2a2838');
      for (let y = -4; y < 2; y++) for (let x = -12; x < 13; x++) { const c = s.get(22 + x, 26 + y); if (c) o.p(x, y, c); } for (let y = 2; y < 10; y++) o.p(-5 + (y > 7 ? y - 7 : 0), y, '#2a2838');
      o.r(-11, -6, 22, 2, h[1]).r(7, -6, 6, 1, h[1]).e(-1, -12, 6, 1.6, V.helm2).r(-7, -9, 13, 1, V.helm2); if (V.specs && ex === 'calm') o.r(-3, -9, 11, 3, '#e87838').r(-2, -8, 3, 1, '#ffe0a0');
    },
    items(f, st) {
      const P = f.P, V = f.V; if (st === 0) {
        const a = P.box ? P.box[2] : f.lean, q = P.box ? P.box : [...turn(-15, -8, f.lean)], b = V.box;
        f.obj((P.box ? f.gx : f.hip[0]) + q[0], (P.box ? f.gy : f.hip[1]) + q[1], a, 24, 26, 11, 12, s => { s.r(2, 2, 18, 20, b[0]); s.r(2, 2, 18, 3, b[2]); s.r(16, 5, 4, 17, b[1]); s.r(2, 19, 18, 3, b[1]); s.r(2, 6, 18, 1, b[3]); s.r(6, 10, 8, 6, V.mark); s.r(8, 9, 4, 1, V.mark); s.r(8, 12, 4, 2, b[0]); if (V.flag) { s.r(3, 0, 1, 2, INK); } }, INK);
      }
      if (st === 1 && P.sc && !P.scTop) scooter(f, f.gx + P.sc[0], f.gy + P.sc[1], P.sc[2], V, P.sc[3] || 0);
    },
    over: {
      idle: [{ sc: [0, 0, 0], fA: [-4, -8], fB: [6, -8], y: -7, hA: [10, 7], hB: [14, 6] }, { sc: [0, 0, 0], fA: [-4, -8], fB: [6, -8], y: -7, hA: [10, 8], hB: [14, 7] }],
      walk: [{ sc: [0, 0, 0, 0], fA: [-9, -1, 20], fB: [6, -8], y: -6, lean: 14, hA: [7, 9], hB: [11, 8] }, { sc: [0, 0, 0, 1], fA: [-15, -4, 40], fB: [6, -8], y: -6, lean: 16, hA: [6, 9], hB: [10, 8] }, { sc: [0, 0, 0, 3], fA: [-10, -10, 25], fB: [6, -8], y: -7, lean: 14, hA: [7, 9], hB: [11, 8] }, { sc: [0, 0, 0, 2], fA: [-3, -5, 0], fB: [6, -8], y: -7, lean: 14, hA: [7, 9], hB: [11, 8] }],
      wind: [{ sc: [-4, -4, -14], fA: [-9, -9, -14], fB: [0, -11, -14], x: -7, y: -10, lean: -14, hA: [11, 5], hB: [15, 4] }, { sc: [-6, -6, -22], fA: [-12, -10, -22], fB: [-3, -14, -22], x: -11, y: -12, lean: -20, hA: [12, 4], hB: [16, 3] }],
      hit: [{ sc: [6, 0, 0, 1], fA: [-16, -13, 50], fB: [9, -8], x: 3, y: -8, lean: 36, hA: [9, 9], hB: [12, 8], hd: [2, 1] }, { sc: [7, 0, 0, 2], fA: [-15, -11, 45], fB: [10, -8], x: 4, y: -7, lean: 38, hA: [9, 10], hB: [12, 9], hd: [2, 1] }],
      hurt: [{ sc: [2, 0, 0], fA: [-5, -8], fB: [8, -11, -24], y: -7 }], fall: [{ sc: [22, -14, -60], y: -12, fA: [20, -27, -70], fB: [17, -17, -50], box: [-14, -10, -50] }],
      down: [{ box: [-34, -10, 0], sc: null, x: 10, fA: [26, -3, -80], fB: [22, -2, -100] }],
      dance: [{ sc: null }, { sc: null }],
    },
    extra: { foot: 'set' },
  };
  K.taster = {
    dim: { ...BASE, w: 100, ax: 46, h: 74, ay: 71, hip: 13, leg: 6, spine: 12, armR: 2.4, legR: 2.5, handR: 2.5 }, mood: 'sly',
    vars: [
      { skin: SK3, coat: T('#5a3c6c'), beret: T('#c83848'), scarf: T('#f0b838'), legs: T('#3c3c50'), shoe: T('#6a4030'), hair: '#4a2c1c', wine: ['#c02848', '#8a1838'], glassB: T('#2c7048') },
      { skin: SK, coat: T('#e8dcc4'), beret: T('#2c4c80'), scarf: T('#d84848'), legs: T('#6c4c3c'), shoe: T('#34344a'), hair: '#a8a4b0', wine: ['#f0c040', '#c89028'], glassB: T('#8a4a28'), goatee: 1 },
      { skin: SK2, coat: T('#2c6c70'), beret: T('#3c3848'), scarf: T('#e878a0'), legs: T('#8a7a5c'), shoe: T('#4a3040'), hair: '#c06a28', wine: ['#e87898', '#b84870'], glassB: T('#3c5ca0'), specs: 1 }],
    body(o, V, P, n) { const c = V.coat; trap(o, -n, 6, 2, 5, c, 1); o.r(-1, -n + 4, 1, n - 2, c[3]).r(1, -5, 1, 1, '#ffd040').r(1, -2, 1, 1, '#ffd040'); const s = V.scarf; o.r(-7, -n - 1, 14, 4, s[0]).r(-7, -n + 2, 14, 1, s[1]).r(-7, -n - 1, 14, 1, s[2]); },
    head(o, V, ex, P) {
      o.r(-8, -5, 4, 9, V.hair); face(o, { skin: V.skin, brow: V.hair, nose: 3.4, noseC: T('#f8987c'), glasses: V.specs ? '#4a2450' : 0 }, ex); o.r(-8, -6, 3, 6, V.hair);
      if (V.goatee) o.r(3, 8, 4, 4, V.hair).r(4, 12, 2, 1, V.hair); o.r(1, 4, 6, 1, V.hair).p(0, 3, V.hair).p(-1, 2, V.hair).p(8, 5, V.hair); // тонкие усы
      const h = V.beret; o.e(-4, -10, 11.5, 4.6, h[0], h[1], h[2]).r(-9, -7, 17, 2, h[1]).r(-4, -16, 2, 3, h[0]);
    },
    items(f, st) {
      const P = f.P, s = f.V.scarf; if (st === 0) { const w = P.wv || 0, x = f.nk[0] - 5, y = f.nk[1] + 1; f.layer(L => { cap(L, x, y, x - 7, y + 3 - w, 2.4, 2.4, s); cap(L, x - 7, y + 3 - w, x - 13, y + 1 + w * 1.5, 2.4, 2.6, s); L.l(x - 11, y - 1 + w, x - 11, y + 4 + w, s[2], 1); L.r(x - 17, y + w, 2, 1, s[0]); L.r(x - 17, y + 2 + w, 2, 1, s[1]); }, s[3]); }
      if (st === (P.farTop ? 4 : 1) && P.gl !== null) glass(f, f.B, P.gl || 0, f.V.wine); if (st === 3 && P.bt !== null) bottle(f, f.A, P.bt === undefined ? 180 : P.bt, f.V.glassB);
      if (st === 5 && P.bf) bottle(f, [f.gx + P.bf[0], f.gy + P.bf[1]], P.bf[2], f.V.glassB); if (st === 5 && P.gf) glass(f, [f.gx + P.gf[0], f.gy + P.gf[1]], P.gf[2], f.V.wine);
    },
    over: {
      idle: [{ hB: [14, 4], hA: [-8, 11], bt: 10, wv: 0 }, { hB: [14, 4], hA: [-8, 11], bt: 10, wv: 1 }],
      walk: [{ hB: [14, 5], bt: 20, wv: 2 }, { hB: [14, 5], bt: 10, wv: 0 }, { hB: [14, 5], hA: [-3, 12], bt: 0, wv: 2 }, { hB: [14, 5], hA: [-6, 12], bt: 5, wv: 0 }],
      wind: [{ hA: [-12, -9], hB: [13, 3], bt: 165, eA: 1, wv: 2 }, { hA: [-15, -9], hB: [14, 1], bt: 125, eA: 1, wv: 3 }],
      hit: [{ hA: [18, 1], hB: [9, 9], bt: null, gl: 20, oA: 1, wv: 4 }, { hA: [16, 8], hB: [9, 9], bt: null, gl: 20, oA: 1, wv: 3 }],
      hurt: [{ bt: null, gl: null, gf: [18, -34, 40], wv: -2 }], fall: [{ bt: null, gl: null, gf: [20, -40, 70], wv: -4 }], down: [{ bt: null, gl: null, bf: [34, -4, 90], y: 6, wv: -1 }],
      dance: [{ gl: 10, bt: 170, oA: 0, oB: 0, wv: 2 }, { gl: -10, bt: 195, oA: 0, oB: 0, wv: -1 }],
    },
    extra: { sip: [{ fA: [-5, 0], fB: [4, 0], hA: [-8, 11], bt: 10, hB: [16, 3], gl: -55, lean: -6, farTop: 1, ex: 'sly' }, { fA: [-5, 0], fB: [4, 0], hA: [-8, 11], bt: 10, hB: [16, 1], gl: -75, lean: -10, farTop: 1, ex: 'smile', wv: 1 }] },
  };
  K.loader = {
    dim: { ...BASE, w: 128, h: 96, ax: 58, ay: 93, hip: 19, spine: 23, leg: 8, legR: 5, arm: 13, armR: 5.2, handR: 5.4, shA: [-14, 7], shB: [12, 7], hipW: 6, shoe: 2, head: 2 }, mood: 'mad',
    vars: [
      { skin: SK, bare: 1, coat: T('#3c5ca8'), top: T('#f0f0f8'), legs: T('#3c5ca8'), shoe: T('#5a4438'), hair: '#5a3a28', btn: '#ffd040' },
      { skin: SK2, bare: 1, coat: T('#c06430'), top: T('#48506c'), legs: T('#c06430'), shoe: T('#343848'), hair: '#1c1820', btn: '#f0f0f8', glove: T('#e8d8a0'), beard: 1 },
      { skin: SK3, bare: 1, coat: T('#4c7c54'), top: T('#f0f0f8'), sail: '#3868b0', legs: T('#4c7c54'), shoe: T('#7a4a30'), hair: '#d88838', btn: '#ffd040', bandana: T('#d84048') }],
    body(o, V, P, n) {
      const c = V.coat, t = V.top, S = V.skin; trap(o, -n, 11, -n + 9, 17, S, 1); trap(o, -n + 9, 17, 3, 11, S, 1.5);
      trap(o, -n + 5, 9, -2, 12, t, 3.5); o.l(-9, -n, -7, -n + 8, t[0], 4).l(8, -n, 8, -n + 8, t[1], 4); if (V.sail) for (let y = -n + 7; y < -3; y += 3) o.r(-13, y, 28, 1, V.sail);
      trap(o, -9, 12, 4, 11, c, 1); trap(o, -n + 12, 8, -8, 9, c, 0, 2); o.l(-9, -n + 1, -5, -n + 12, c[0], 3).l(9, -n + 1, 9, -n + 12, c[1], 3).r(-6, -n + 12, 2, 2, V.btn).r(8, -n + 12, 2, 2, V.btn); o.r(-2, -9, 9, 6, c[1]).r(-1, -8, 7, 4, c[0]).r(-12, -2, 24, 1, c[1]);
    },
    head(o, V, ex, P) {
      o.r(-5, 5, 11, 6, V.skin[1]); face(o, { skin: V.skin, rx: 7.8, ry: 8.8, brow: V.hair, thick: 1, stubble: V.beard ? '#6a4a40' : 0 }, ex); // короткая стрижка, тяжёлая челюсть
      if (V.bandana) { const h = V.bandana; o.e(0, -7, 8.4, 4.4, h[0], h[1], h[2]).r(-8, -7, 16, 2, h[0]).r(-8, -5, 5, 1, h[1]).l(-8, -5, -12, -2, h[0], 2).l(-8, -5, -11, -6, h[1], 2); }
      else o.e(-1, -8, 7.4, 3, V.hair).r(-8, -7, 5, 4, V.hair).r(-7, -3, 1, 3, V.hair).r(-4, -10, 7, 1, mix(V.hair, '#ffffff', .25));
    },
    items(f, st) { const P = f.P; if (st === 0 && P.crate) crate(f, f.nk[0] + 2 + (P.crate[0] || 0), Math.min(f.A[1], f.B[1]) - 2 + (P.crate[1] || 0), T('#c08a4c')); },
    over: {
      idle: [{ fA: [-10, 0], fB: [8, 0], hA: [-20, 26], hB: [21, 24] }, { fA: [-10, 0], fB: [8, 0], hA: [-20, 26], hB: [21, 24] }],
      walk: [{ fA: [9, 0, -10], fB: [-13, -3, 24], hA: [-24, 20], hB: [21, 19], lean: 6 }, { fA: [0, 0], fB: [-7, -6, 24], hA: [-20, 25], hB: [20, 23], lean: 6 }, { fA: [-13, -3, 24], fB: [9, 0, -10], hA: [-8, 26], hB: [16, 25], lean: 6 }, { fA: [-7, -6, 24], fB: [2, 0], hA: [-17, 26], hB: [20, 23], lean: 6 }],
      wind: [{ fA: [-13, 0], fB: [9, 0], hA: [-21, -14], hB: [14, -20], eA: 1, eB: -1, lean: -6 }, { fA: [-14, 0], fB: [9, 0], hA: [-13, -24], hB: [1, -26], eA: 1, eB: -1, lean: -12, ex: 'yell' }],
      hit: [{ fA: [-15, 0], fB: [14, 0], hA: [31, 17], hB: [35, 11], hd: [2, -2], lean: 20, y: 3, x: 3 }, { fA: [-15, 0], fB: [14, 0], hA: [28, 25], hB: [32, 21], lean: 26, y: 4, x: 3 }],
      hurt: [{ fA: [-9, 0], fB: [13, -2, -20], hA: [-24, 6], hB: [22, 8], lean: -16 }],
      fall: [{ x: 12, y: -8, hA: [14, -20], hB: [0, 20], fA: [38, -32, -70], fB: [34, -18, -55], lean: -80, hd: [2, 2] }],
      down: [{ x: 14, y: 7, hA: [14, 4], hB: [-14, 8], fA: [41, -4, -80], fB: [36, -4, -100], hd: [2, -1] }],
      dance: [{ fA: [-10, 0], fB: [11, -5, -18], hA: [-26, -10], hB: [22, -20], x: -2 }, { fA: [-12, -5, 18], fB: [8, 0], hA: [-22, -18], hB: [27, -12], x: 2 }],
    },
    extra: {
      hold: [{ fA: [-10, 0], fB: [8, 0], hA: [-12, -20], hB: [15, -20], eA: 1, eB: -1, crate: [0, 0] }],
      carry: [{ fA: [9, 0, -10], fB: [-13, -3, 24], y: 1 }, { fA: [0, 0], fB: [-7, -6, 24] }, { fA: [-13, -3, 24], fB: [9, 0, -10], y: 1 }, { fA: [-7, -6, 24], fB: [2, 0] }].map(p => ({ ...p, hA: [-12, -20], hB: [15, -20], eA: 1, eB: -1, crate: [0, 0] })),
      toss: [{ fA: [-15, 0], fB: [14, 0], hA: [29, 7], hB: [32, 0], hd: [3, -3], lean: 18, y: 2, x: 3, oA: 1, oB: 1, ex: 'yell' }],
    },
  };
  K.auditor = {
    dim: { ...BASE, w: 100, ax: 46, h: 74, ay: 71, hip: 12, spine: 14, hipW: 4, shA: [-7, 4], shB: [6, 4], arm: 6.5 }, mood: 'calm',
    vars: [
      { skin: SK3, coat: T('#8a8478'), tie: '#b83040', legs: T('#6a665c'), shoe: T('#4a3830'), hair: '#5a4a40', gl: '#2a2430', fold: T('#d84848') },
      { skin: SK, coat: T('#5a7494'), tie: '#e0a030', legs: T('#48607c'), shoe: T('#2c2c3c'), hair: '#b8b4c0', gl: '#8a2838', fold: T('#4878c8'), vest: T('#d8c89c') },
      { skin: SK2, coat: T('#7c5040'), tie: '#3c9878', legs: T('#5c4038'), shoe: T('#343040'), hair: '#1c1820', gl: '#3a1c18', fold: T('#58a058'), hat: T('#5c4038') }],
    body(o, V, P, n) {
      const c = V.coat; trap(o, -n, 7, 3, 9, c, 2.5, 1); if (V.vest) o.poly([[-1, -n], [8, -n], [8, 1], [2, 1]], V.vest[0]); o.poly([[0, -n], [8, -n], [4, -n + 9]], '#f8f8ff'); o.r(3, -n + 1, 3, 2, V.tie).l(4, -n + 3, 5, -n + 9, V.tie, 2);
      o.l(-1, -n, 3, -n + 9, c[1], 2).r(4, -2, 1, 1, c[3]).r(4, 1, 1, 1, c[3]).r(-7, -2, 5, 1, c[1]).l(-2, -n, 1, -n + 7, '#ffd040').r(0, -n + 7, 3, 2, '#e8b030');
    },
    head(o, V, ex, P) {
      o.r(-9, -3, 5, 7, V.hair); face(o, { skin: V.skin, brow: V.hair, thick: 1, nose: .8, glasses: V.gl }, ex); o.r(-9, -3, 3, 4, V.hair);
      if (ex !== 'whist') o.r(0, 4, 8, 2, V.hair).p(0, 6, V.hair).p(8, 5, V.hair); // щётка усов
      if (V.hat) { const h = V.hat; o.r(-7, -14, 14, 8, h[0]).r(-6, -15, 5, 1, h[2]).r(2, -15, 4, 1, h[0]).r(4, -14, 3, 8, h[1]).r(-7, -9, 14, 2, V.tie).r(-11, -7, 23, 2, h[0]).r(-11, -6, 23, 1, h[1]); }
      else o.l(-8, -6, 5, -10, V.hair, 2).l(-6, -9, 2, -11, V.hair).p(-9, -8, V.hair);
      if (P.wh) { o.r(7, 5, 6, 3, '#ffd040').e(12, 8, 2.4, 2.4, '#ffd040', '#c08820'); o.p(12, 8, INK); }
    },
    items(f, st) {
      const P = f.P; if (st === 3 && P.fo !== null) folder(f, f.A, P.fo || 0, f.V.fold);
      if (st === 5 && P.ff) folder(f, [f.gx + P.ff[0], f.gy + P.ff[1]], P.ff[2], f.V.fold); if (P.ff && st === 5) f.obj(f.gx + P.ff[0] + 8, f.gy + P.ff[1] - (P.ff[1] < -8 ? 10 : 0), 20, 10, 10, 4, 7, s => { s.r(1, 1, 7, 7, PAPER[0]); s.r(2, 3, 5, 1, PAPER[1]); s.r(2, 5, 4, 1, PAPER[1]); });
      if (st === 5 && P.wh) { const x = f.nk[0] + 18, y = f.nk[1] - 4; f.layer(L => { for (const [a, b, c, d] of [[0, -4, 4, -7], [2, 0, 7 + P.wh, 0], [0, 4, 4, 7]]) L.l(x + a, y + b, x + c, y + d, '#fff4a0', 2); }); }
    },
    over: {
      idle: [{ hA: [4, 13], hB: [12, 9], fo: -8 }, { hA: [4, 13], hB: [12, 9], fo: -8 }],
      walk: [{ hA: [-2, 13], fo: 10 }, { hA: [0, 13], fo: 5 }, { hA: [4, 13], fo: 0 }, { hA: [2, 13], fo: 5 }],
      wind: [{ hA: [-13, -6], hB: [11, 3], fo: -30, eA: 1 }, { hA: [-14, -9], hB: [12, 1], fo: -55, eA: 1 }], hit: [{ hA: [17, 3], hB: [-4, 12], fo: 78 }, { hA: [16, 8], hB: [-4, 12], fo: 105 }],
      hurt: [{ fo: null, ff: [18, -28, 30] }], fall: [{ y: -7, fo: null, ff: [24, -34, 60] }], down: [{ y: 4, fo: null, ff: [36, -8, 90] }], dance: [{ fo: -10, oA: 0 }, { fo: 15, oA: 0 }],
    },
    extra: { whistle: [{ fA: [-6, 0], fB: [5, 0], hA: [-5, 13], fo: 5, hB: [15, -11], oB: 1, farTop: 0, wh: 1, ex: 'mad', lean: 4 }, { fA: [-6, 0], fB: [5, 0], hA: [-5, 13], fo: 5, hB: [16, -13], oB: 1, wh: 3, ex: 'mad', lean: 7, y: -1 }] },
  };
  K.lawyer = {
    dim: { ...BASE, w: 104, ax: 46, h: 76, ay: 73, hip: 14, leg: 6.5, spine: 14, armR: 2.5, legR: 2.6, handR: 2.4, arm: 6.5, shA: [-6, 3], shB: [6, 3] }, mood: 'sly',
    vars: [
      { skin: SK3, coat: T('#34324a'), tie: '#d83048', legs: T('#34324a'), shoe: T('#4a4a68'), hair: T('#241e30'), cuff: '#f8f8ff', bag: T('#8a5430') },
      { skin: SK, coat: T('#5c2c44'), tie: '#f0c040', legs: T('#4a2438'), shoe: T('#3c3040'), hair: T('#c89848'), cuff: '#f8f8ff', bag: T('#3c3c54'), specs: 1 },
      { skin: SK2, coat: T('#28505c'), tie: '#e878a8', legs: T('#22424e'), shoe: T('#5a3c34'), hair: T('#8c8ca4'), cuff: '#f8f8ff', bag: T('#a03c40'), must: 1 }],
    body(o, V, P, n) {
      const c = V.coat; trap(o, -n, 8, 0, 5, c, 0); trap(o, 0, 5, 3, 7, c, 0); o.poly([[0, -n], [7, -n], [4, -n + 10]], '#f8f8ff'); o.r(3, -n + 1, 3, 2, V.tie).l(4, -n + 3, 4, -n + 9, V.tie, 2);
      o.l(-1, -n, 3, -n + 10, c[2]).l(8, -n, 5, -n + 10, c[2]).r(4, -3, 1, 1, '#ffd040').r(-5, -n + 4, 3, 1, V.tie); o.r(-1, 1, 1, 3, c[3]);
    },
    head(o, V, ex, P) {
      const h = V.hair, H = mix(h[0], '#c8d4ff', .5); face(o, { skin: V.skin, brow: h[1], thick: 1, nose: 1.6, rx: 7.8, ry: 10, glasses: V.specs ? '#6a2434' : 0 }, ex); if (V.must) o.r(2, 4, 6, 1, h[1]);
      // зализано назад: высокий лоб, блестящие пряди, острый хвостик на затылке
      o.e(-3, -9, 9, 3.6, h[0], h[1]).poly([[-11, -10], [-5, -11], [-4, -3], [-6, 0], [-8, 1], [-13, 1], [-11, -3]], h[0]).r(3, -8, 3, 2, h[0]); o.l(-9, -8, -10, -1, h[1]).l(-6, -10, -8, 0, H).l(4, -10, -4, -12, H).l(5, -9, -3, -10, h[1]).l(-3, -8, -6, -5, h[1]);
    },
    items(f, st) {
      const P = f.P; if (st === 3 && P.bg !== null) briefcase(f, f.A, P.bg || 0, f.V.bag); if (st === (P.farTop ? 4 : 1) && P.wr !== null) writ(f, f.B, P.wr || 0);
      if (st === 5 && P.bf) briefcase(f, [f.gx + P.bf[0], f.gy + P.bf[1]], P.bf[2], f.V.bag); if (st === 5 && P.pf) for (const [x, y, a] of P.pf) writ(f, [f.gx + x, f.gy + y], a);
    },
    over: {
      idle: [{ hA: [-11, 12], hB: [13, 7], wr: 8 }, { hA: [-11, 12], hB: [13, 7], wr: 8 }],
      walk: [{ hA: [-11, 11], hB: [12, 8], bg: 12, wr: 10 }, { hA: [-8, 13], hB: [12, 8], wr: 10 }, { hA: [-4, 13], hB: [12, 8], bg: -8, wr: 10 }, { hA: [-7, 13], hB: [12, 8], wr: 10 }],
      wind: [{ hA: [-9, 11], hB: [9, -15], wr: -5 }, { hA: [-10, 10], hB: [4, -18], wr: -35 }], hit: [{ hA: [-11, 8], bg: 20, hB: [21, 1], wr: 70, farTop: 1 }, { hA: [-10, 10], bg: 10, hB: [19, 5], wr: 90, farTop: 1 }],
      hurt: [{ wr: null, pf: [[20, -30, 40]], bg: 30 }], fall: [{ y: -4, bg: null, wr: null, bf: [16, -40, 40], pf: [[-30, -34, -30]] }], down: [{ y: 7, bg: null, wr: null, bf: [38, -15, 0], pf: [] }],
      dance: [{ bg: 170, wr: 20, oA: 0, oB: 0 }, { bg: 190, wr: -10, oA: 0, oB: 0 }],
    },
    extra: { vanish: 'paper' },
  };

  // Юрист рассыпается: силуэт стойки из листков. k — 0 плотный, 2 почти разлетелся
  function papers(G, k) {
    const D = K.lawyer.dim, out = new Px(D.w, D.h), pts = []; for (let y = D.ay - 50; y < D.ay; y += 4) for (let x = 18; x < 84; x += 4) if (G.get(x, y)) pts.push([x, y]);
    pts.forEach(([x, y], i) => {
      if (rnd(i + k * 50) < k * .22) return; const q = k * (4 + rnd(i) * 9), dx = (rnd(i + 9) - .35) * q * 1.3, dy = -rnd(i + 33) * q * 1.1, L = new Px(D.w, D.h), X = Math.round(x + dx), Y = Math.min(D.ay - 5, Math.round(y + dy)), s = Math.floor(rnd(i + k * 7) * 3);
      if (s === 0) { L.r(X - 2, Y - 2, 5, 6, PAPER[0]); L.r(X + 2, Y - 2, 1, 6, PAPER[1]); L.r(X - 2, Y - 1, 3, 1, '#8a8aa4'); L.r(X - 2, Y + 1, 4, 1, '#8a8aa4'); }
      else if (s === 1) { L.poly([[X - 3, Y - 1], [X + 2, Y - 3], [X + 4, Y + 2], [X - 1, Y + 4]], PAPER[0]); L.l(X - 1, Y, X + 1, Y - 1, '#8a8aa4'); L.l(X - 1, Y + 3, X + 3, Y + 1, PAPER[1]); }
      else { L.r(X - 3, Y - 2, 6, 4, PAPER[1]); L.r(X - 3, Y - 2, 6, 3, PAPER[0]); if (i % 4 === 0) L.r(X, Y - 1, 2, 2, '#e03848'); }
      L.outline(PAPER[3]); L.d.forEach((v, j) => { if (v) out.d[j] = v; });
    });
    return out;
  }

  const cache = {};
  const build = (k, v, foot) => {
    const M = K[k], V = { ...M.vars[v] }, out = {}; V.sleeve = V.sleeve || V.coat; if (k === 'gop') { V.stripe = V.line; V.legStripe = V.line; }
    const one = P => figure(M, V, P).canvas();
    for (const n in POSES) out[n] = POSES[n].map((p, i) => one({ ...p, ...(!foot && M.over && M.over[n] ? M.over[n][i] || {} : {}) }));
    return [out, one, V];
  };
  const get = (kind, variant = 0) => {
    const k = K[kind] ? kind : KINDS[0], v = ((variant | 0) % 3 + 3) % 3, id = k + v; if (cache[id]) return cache[id];
    const { w, h, ax, ay } = K[k].dim, [set, one, V] = build(k, v), extra = {};
    for (const n in K[k].extra) { const e = K[k].extra[n]; if (e === 'set') { const s = build(k, v, 1)[0]; for (const m in s) extra[m === 'idle' ? n : n + m[0].toUpperCase() + m.slice(1)] = s[m]; } else extra[n] = e === 'paper' ? [0, 1, 2].map(q => papers(figure(K[k], V, { ...POSES.idle[0], ...K[k].over.idle[0], bg: null, wr: null, hA: [-12, 10], hB: [14, 8] }), q).canvas()) : e.map(one); }
    return cache[id] = { w, h, ax, ay, ...set, extra };
  };
  // Новый вид из другого файла: enemyArt.add('guard', K => ({ dim, vars:[3], body, head, ... })) — формат как у K.gop
  get.add = (id, make) => { K[id] = make(K, { T, BASE, SK, SK2, face, trap, POSES, mix }); };
  get.cache = cache; return get;
})();
