// Арт главы «Бар»: фон bar, охранник guard, Геннадий gena, рюкзак и Никита без рюкзака. Наружу торчит BarArt.
const BarArt = {};
(() => {
  // ================= РЮКЗАК =================
  const bagSpr = (sq, open) => spr(24, 26, g => {
    const B = '#4a3e3a', S = '#2c2426', L = '#7a6a60', Y = '#e8a83a', w = sq ? 10 : 9, y = sq ? 3 : 0;
    g.l(8, 5 + y, 9, 1 + y, S, 2); g.l(15, 5 + y, 14, 1 + y, S, 2); g.r(9, 1 + y, 6, 2, S);
    g.e(12, 14 + y / 2, w, 10 - y / 2, B, S, L); g.r(12 - w + 2, 14, w * 2 - 3, 9, B); g.r(12 + w - 4, 13, 3, 10, S);
    g.r(5, 9 + y, 14, 2, L); g.r(5, 11 + y, 14, 1, S); g.r(10, 8 + y, 4, 5, Y); g.r(10, 12 + y, 4, 1, '#a06a1c');
    g.r(7, 16, 10, 6, S); g.r(8, 16, 8, 1, L); g.r(8, 18, 8, 3, '#3a3030');
    if (open) { g.r(8, 0, 3, 7, '#3f8a54'); g.r(8, 0, 3, 2, '#e8c040'); g.r(13, 1, 3, 6, '#a8602c'); g.r(13, 1, 3, 2, '#f0e0b0'); }
    else { g.r(17, 3 + y, 3, 6, '#3f8a54'); g.r(17, 2 + y, 3, 2, '#e8c040'); g.p(17, 5 + y, '#a8f0b8'); } // из рюкзака честно торчит горлышко
  });
  let bags = null; BarArt.bag = (f = 0) => (bags = bags || [bagSpr(0), bagSpr(1), bagSpr(0, 1)])[f];
  // рисует рюкзак центром низа в (x, y); a — поворот
  BarArt.drawBag = (x, y, f = 0, a = 0, s = 1) => { const im = BarArt.bag(f); c.save(); c.translate(Math.round(x), Math.round(y) - (a ? 12 * s : 0)); if (a) c.rotate(a); c.scale(s, s); c.drawImage(im, -12, a ? -13 : -25); c.restore(); };

  // ================= НИКИТА БЕЗ РЮКЗАКА =================
  // Рюкзак нарисован прямо на листе теми же тонами, что волосы. Ищем тёмные пятна: верхнее — волосы, остальное (кроме грифа) — рюкзак
  function strip(im, cell, rows, cols, lying) {
    const k = mkCanvas(im.width, im.height), x = k.getContext('2d'); x.drawImage(im, 0, 0); const id = x.getImageData(0, 0, k.width, k.height), a = id.data, W0 = k.width;
    const at = (px, py) => { const i = (py * W0 + px) * 4; return a[i + 3] ? a[i] << 16 | a[i + 1] << 8 | a[i + 2] : -1; }, DARK = new Set([0x1f1a1c, 0x38302f, 0x4e4442]), INKV = 0x0c0a10, GTR = new Set([0xf5b04a, 0xd98a2e]);
    const [cw, ch] = cell; for (let n = 0; n < rows * cols; n++) {
      const X0 = n % cols * cw, Y0 = Math.floor(n / cols) * ch, seen = new Set(), comps = [];
      for (let y = 0; y < ch; y++) for (let u = 0; u < cw; u++) { const key = y * cw + u; if (seen.has(key) || !DARK.has(at(X0 + u, Y0 + y))) continue; const q = [[u, y]], L = []; seen.add(key); let gt = 0; while (q.length) { const [p, r] = q.pop(); L.push([p, r]); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const P = p + i, R = r + j; if (P < 0 || R < 0 || P >= cw || R >= ch) continue; const v = at(X0 + P, Y0 + R), kk = R * cw + P; if (GTR.has(v)) gt++; if (!seen.has(kk) && DARK.has(v)) { seen.add(kk); q.push([P, R]); } } } comps.push({ L, gt, top: Math.min(...L.map(q => q[1])), left: Math.min(...L.map(q => q[0])) }); }
      const big = comps.filter(q => q.L.length > 14 && q.gt < 9); if (!big.length) continue; const hair = big.reduce((p, q) => (lying.includes(n) ? q.left < p.left : q.top < p.top) ? q : p);
      const kill = []; for (const q of comps) if (q !== hair && q.gt < 9 && (q.L.length > 14)) kill.push(...q.L);
      const bag = new Set(kill.map(([p, r]) => r * cw + p)), ink = new Set(); for (const [p, r] of kill) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const P = p + i, R = r + j; if (P >= 0 && R >= 0 && P < cw && R < ch && at(X0 + P, Y0 + R) === INKV) ink.add(R * cw + P); }
      const dead = new Set(bag); for (const q of ink) { const p = q % cw, r = Math.floor(q / cw); let body = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const P = p + i, R = r + j, v = P < 0 || R < 0 || P >= cw || R >= ch ? -1 : at(X0 + P, Y0 + R); if (v !== -1 && v !== INKV && !bag.has(R * cw + P)) body = 1; } if (!body) dead.add(q); }
      for (const q of dead) a[((Y0 + Math.floor(q / cw)) * W0 + X0 + q % cw) * 4 + 3] = 0;
    }
    x.putImageData(id, 0, 0); return k;
  }
  let bare = false;
  BarArt.bare = () => { // готовит «костюм» nobag для drawHeroFrame
    if (bare || !H2.im || !HERO.s) return bare ? 'nobag' : 'none'; H2.cache.nobag = strip(H2.im, [96, 80], 4, 6, [15, 16]); LOOKS.suit.nobag = {};
    const base = heroSheet('s', 8), k = strip(base, [64, 64], 4, 4, []); HERO.s.cache['8' + LOOK.gtr + 'nobag'] = k; bare = true; return 'nobag';
  };

  // ================= ОХРАННИК =================
  enemyArt.add('guard', (K, kit) => {
    const { T, SK, SK2, face, trap, mix } = kit, GOLD = '#f0c840';
    return {
      dim: { ...K.loader.dim, spine: 22, hip: 20, legR: 4.6, armR: 4.8, handR: 4.6, shA: [-13, 6], shB: [11, 6] }, mood: 'cool',
      vars: [
        { skin: SK, coat: T('#2e3040'), legs: T('#262834'), shoe: T('#3a3440'), hair: '#5a3a28', tie: '#d83a4a', suit: 1 },
        { skin: SK2, coat: T('#262a34'), legs: T('#3a4254'), shoe: T('#4a3c34'), hair: '#1c1820', band: '#f0c840', cap: T('#262a34') },
        { skin: T('#ffc8a4'), coat: T('#3a3246'), legs: T('#2a2632'), shoe: T('#2e2a38'), hair: '#c07a34', roll: 1, beard: '#a8642c' }],
      body(o, V, P, n) {
        const q = V.coat; trap(o, -n, 11, -n + 9, 16, q, 1); trap(o, -n + 9, 16, 3, 10, q, 1.5); o.r(-10, 0, 20, 3, '#14121a').r(3, 0, 4, 3, GOLD);
        if (V.suit) { o.poly([[0, -n], [9, -n], [6, -n + 13]], '#f4f4fa'); o.r(4, -n + 1, 3, 2, V.tie).l(5, -n + 3, 6, -n + 11, V.tie, 2); o.l(-2, -n, 4, -n + 13, q[2]).l(10, -n, 7, -n + 13, q[2]); o.r(-8, -n + 9, 5, 4, GOLD).r(-7, -n + 10, 3, 1, '#7a5a14'); }
        if (V.band) { o.r(-14, -n + 8, 29, 5, V.band); for (let i = 0; i < 7; i++) o.r(-11 + i * 3 + (i > 3 ? 1 : 0), -n + 9, 2, 3, INK).p(-11 + i * 3 + (i > 3 ? 1 : 0) + (i & 1), -n + 10, V.band); }
        if (V.roll) { o.r(-6, -n - 2, 14, 4, q[2]).r(-6, -n, 14, 1, q[1]); o.r(-8, -n + 8, 7, 5, '#f4f4fa').r(-7, -n + 9, 3, 3, '#d8904c').r(-3, -n + 9, 1, 1, INK).r(-3, -n + 11, 1, 1, INK); }
      },
      head(o, V, ex) {
        o.r(-5, 5, 11, 6, V.skin[1]); face(o, { skin: V.skin, rx: 7.8, ry: 8.8, brow: V.hair, thick: 1 }, ex);
        if (V.beard && ex !== 'hurt') { o.r(-5, 5, 5, 4, V.beard).r(-3, 8, 11, 2, V.beard).r(8, 6, 1, 3, V.beard).r(2, 4, 6, 1, V.beard); }
        if (V.cap) { const h = V.cap; o.e(-1, -8, 9, 4.6, h[0], h[1], h[2]).r(-9, -7, 17, 3, h[0]).r(6, -6, 7, 2, h[1]).r(1, -10, 5, 3, GOLD); }
        else { o.e(-1, -8, 7.6, 3, V.hair).r(-8, -7, 5, 5, V.hair).r(-4, -10, 7, 1, mix(V.hair, '#ffffff', .25)); }
        o.r(-8, 0, 2, 3, '#f4f4fa').l(-8, 3, -9, 6, '#d8dce8').l(-9, 6, -7, 9, '#d8dce8'); // наушник с витым проводом
      },
      items(f, st) { if (st === 1 && f.P.radio !== 0) f.obj(f.B[0], f.B[1] - 3, f.P.radio || 0, 10, 18, 4, 11, s => { s.r(2, 5, 6, 11, '#4a5060').r(2, 5, 1, 11, '#8a92a8').r(3, 7, 4, 2, '#8af0a0').r(3, 10, 4, 1, '#22242c').r(3, 12, 4, 1, '#22242c').r(6, 0, 1, 5, '#8a92a8'); }); },
      over: {
        idle: [{ fA: [-9, 0], fB: [8, 0], hA: [-15, 27], hB: [13, 16] }, { fA: [-9, 0], fB: [8, 0], hA: [-15, 27], hB: [12, 5], radio: -15, ex: 'yell' }],
        walk: K.loader.over.walk.map((q, i) => ({ ...q, hB: [15, 17 + (i & 1)], ex: 'cool' })),
        wind: [{ fA: [-12, 0], fB: [9, 0], hA: [-20, 4], hB: [16, 6], lean: -8, ex: 'mad', oA: 1, radio: 0 }, { fA: [-14, 0], fB: [9, 0], hA: [-23, 1], hB: [15, 3], lean: -13, ex: 'yell', oA: 1, radio: 0 }],
        hit: [{ fA: [-15, 0], fB: [14, 0], hA: [30, 7], hB: [28, 3], lean: 18, y: 2, x: 3, oA: 1, oB: 1, radio: 0, ex: 'yell' }, { fA: [-15, 0], fB: [14, 0], hA: [27, 9], hB: [26, 6], lean: 22, y: 3, x: 3, oA: 1, oB: 1, radio: 0, ex: 'yell' }],
        hurt: [{ fA: [-9, 0], fB: [13, -2, -20], hA: [-24, 6], hB: [22, 8], lean: -16, radio: 40 }],
        fall: [{ ...K.loader.over.fall[0], radio: 0 }], down: [{ ...K.loader.over.down[0], radio: 0 }],
        dance: K.loader.over.dance.map(q => ({ ...q, radio: 0 })),
      },
      extra: {
        reach: [{ fA: [-10, 0], fB: [11, 0], hA: [19, 9], hB: [23, 5], lean: 10, x: 1, oA: 1, oB: 1, radio: 0, ex: 'sly' }, { fA: [-11, 0], fB: [12, 0], hA: [24, 8], hB: [28, 4], lean: 14, x: 2, oA: 1, oB: 1, radio: 0, ex: 'sly' }],
        tug: [{ fA: [-14, 0], fB: [12, 0, -12], hA: [18, 13], hB: [20, 11], lean: -10, x: -3, radio: 0, ex: 'mad' }, { fA: [-14, 0], fB: [12, 0, -12], hA: [15, 13], hB: [17, 11], lean: -18, x: -5, y: 1, radio: 0, ex: 'yell' }],
        carry: K.loader.over.walk.map(q => ({ ...q, hA: [13, 15], hB: [15, 11], radio: 0, ex: 'sly', lean: 4 })),
        hold: [{ fA: [-9, 0], fB: [8, 0], hA: [-15, 27], hB: [22, 10], radio: 0, ex: 'cool' }],
      },
    };
  });

  // ================= ГЕННАДИЙ, СТАРШИЙ СМЕНЫ =================
  // Огромный, в бордовом пиджаке с эполетами-«старший», усы щёткой, фуражка швейцара, в руке стойка с канатом
  enemyArt.add('gena', (K, kit) => {
    const { T, trap, mix } = kit, GOLD = ['#f0c040', '#a87820', '#fff0a0'], POST = f => f.P.post;
    return {
      dim: { w: 210, h: 150, ax: 96, ay: 146, hip: 32, spine: 38, leg: 14, legR: 7.6, arm: 21, armR: 7.6, handR: 7, shA: [-23, 11], shB: [19, 11], hipW: 10, shoe: 4, head: 3 }, mood: 'calm',
      vars: [0, 1, 2].map(() => ({ skin: T('#eaa478'), coat: T('#8a2438'), legs: T('#2a2638'), legStripe: '#c89030', shoe: T('#2c2430'), glove: T('#f0f0fa'), cuff: '#f0c040', must: T('#4a2c20') })),
      body(o, V, P, n) {
        const q = V.coat; trap(o, -n + 1, 17, -n + 13, 27, q, 1); trap(o, -n + 13, 27, 8, 20, q, 3);
        o.poly([[2, -n + 1], [15, -n + 1], [11, -n + 15]], '#f8f8ff'); o.poly([[3, -n + 3], [8, -n + 6], [3, -n + 9]], INK).poly([[14, -n + 3], [8, -n + 6], [14, -n + 9]], INK).r(7, -n + 5, 3, 3, '#5a5470'); // бабочка
        o.l(0, -n + 1, 9, -n + 19, q[2], 2).l(17, -n + 1, 12, -n + 19, q[1], 2).l(10, -n + 19, 11, 7, q[1]);
        for (let i = 0; i < 3; i++) o.e(15, -n + 23 + i * 5, 1.6, 1.6, GOLD[0], GOLD[1]).e(5, -n + 23 + i * 5, 1.6, 1.6, GOLD[0], GOLD[1]);
        o.r(-19, -n + 16, 17, 8, GOLD[1]).r(-19, -n + 16, 17, 7, GOLD[0]); for (let i = 0; i < 5; i++) o.r(-17 + i * 3, -n + 18, 2, 3, '#6a4410'); // бейдж
        o.r(-27, -n + 1, 15, 4, GOLD[0]).r(-27, -n + 4, 15, 1, GOLD[1]); for (let i = 0; i < 5; i++) o.r(-27 + i * 3, -n + 5, 2, 4, GOLD[i & 1]); // эполет с бахромой
        o.l(-14, -n + 5, 1, -n + 13, GOLD[0]).l(-14, -n + 7, -1, -n + 16, GOLD[1]); o.r(-20, 4, 42, 4, '#1a1620').r(5, 3, 8, 6, GOLD[0]).r(7, 5, 4, 2, GOLD[1]);
      },
      head(o, V, ex) {
        const S = V.skin, M = V.must, eye = (x, w) => { o.r(x, -4, w, 5, '#ffffff'); }; o.r(-8, 8, 17, 8, S[1]);
        o.e(0, 0, 14, 14, S[0], S[1], S[2]).e(1, 9, 13, 7, S[0], S[1]); o.e(-13, 1, 3, 4, S[0], S[1]).p(-13, 1, S[1]); o.r(-11, -6, 3, 9, M[0]);
        if (ex === 'hurt') o.l(-1, -5, 4, -2, INK, 2).l(4, -2, -1, 1, INK, 2).l(13, -5, 8, -2, INK, 2).l(8, -2, 13, 1, INK, 2);
        else if (ex === 'dizzy') for (const x of [2, 11]) o.e(x, -2, 4, 4, INK).e(x, -2, 3, 3, '#ffffff').e(x, -2, 1.2, 1.2, INK);
        else if (ex === 'cool') o.r(-10, -5, 25, 2, INK).r(-3, -5, 9, 7, INK).r(8, -5, 7, 7, INK).r(-2, -4, 4, 1, '#5fe0e8').r(9, -4, 3, 1, '#5fe0e8');
        else if (ex === 'o') { eye(-2, 7); eye(8, 6); o.r(-2, -7, 7, 3, '#ffffff').r(8, -7, 6, 3, '#ffffff').r(1, -3, 2, 2, INK).r(10, -3, 2, 2, INK).l(-3, -10, 5, -11, M[0], 2).l(8, -11, 14, -10, M[0], 2); }
        else { eye(-2, 7); eye(8, 6); o.r(-2, -4, 7, 2, S[1]).r(8, -4, 6, 2, S[1]).r(2, -2, 3, 3, INK).r(10, -2, 3, 3, INK).p(2, -2, '#ffffff').p(10, -2, '#ffffff');
          if (ex === 'mad' || ex === 'yell') o.l(-3, -8, 6, -4, M[0], 3).l(15, -7, 8, -4, M[0], 3); else o.l(-3, -6, 5, -7, M[0], 2).l(8, -7, 14, -6, M[0], 2); }
        if (ex === 'yell' || ex === 'hurt' || ex === 'o') o.e(7, 12, 6, 4, '#6a1a24').r(3, 9, 8, 1, '#ffffff').r(5, 14, 5, 1, '#e86a70');
        o.e(1, 7, 7, 3.4, M[0], M[1], M[2]).e(12, 7, 5, 3.4, M[0], M[1], M[2]).l(-5, 7, -9, 3, M[0], 3).l(16, 7, 18, 3, M[0], 2).p(-10, 1, M[0]).p(-9, 1, M[0]); // усы щёткой с задранными концами
        o.e(11, 3, 4.6, 3.6, S[2], S[1], '#fff0dc');
        // фуражка
        const q = V.coat; o.e(1, -14, 17, 6.6, q[0], q[1], q[2]).r(-13, -12, 28, 5, q[1]).r(-13, -11, 28, 3, GOLD[0]).r(-13, -9, 28, 1, GOLD[1]); o.poly([[-2, -7], [16, -8], [21, -4], [17, -3], [0, -5]], '#1a1620').l(2, -6, 17, -6, '#5a5470'); o.e(4, -13, 3.4, 3.4, GOLD[2], GOLD[1]).p(4, -13, '#d83a4a');
      },
      items(f, st) {
        const P = f.P; // стойка с канатом: руки держат латунный столбик
        if (st === (P.farTop ? 4 : 1) && P.post) f.obj(f.B[0], f.B[1], P.post[0], 22, 62, 11, P.post[1] || 22, s => { s.r(9, 6, 4, 48, GOLD[0]).r(9, 6, 1, 48, GOLD[2]).r(12, 6, 1, 48, GOLD[1]).e(11, 5, 4, 4, GOLD[0], GOLD[1], GOLD[2]).e(11, 56, 9, 3.6, GOLD[0], GOLD[1], GOLD[2]).r(7, 11, 8, 3, GOLD[1]); });
        if (st === 5 && P.lamp) f.obj(f.A[0], f.A[1], P.lamp - 90, 14, 26, 6, 8, s => { s.r(4, 4, 6, 14, '#3a4050').r(4, 4, 2, 14, '#7a86a0').poly([[2, 18], [12, 18], [13, 23], [1, 23]], '#5a6478').r(2, 23, 11, 2, '#fff8c0'); });
        if (st === 5 && P.menu) f.obj(f.A[0] + 4, f.A[1] - 8, P.menu, 26, 32, 13, 22, s => { s.r(3, 3, 20, 26, '#7a2c34').r(5, 5, 16, 22, '#fff4dc').r(8, 7, 10, 2, '#d83a4a'); for (let i = 0; i < 5; i++) s.r(7, 12 + i * 3, 7, 1, '#8a7a6a').r(16, 12 + i * 3, 4, 1, '#d83a4a'); });
        if (st === 5 && P.cup) f.obj(f.A[0], f.A[1] - 5, 0, 18, 22, 8, 14, s => { s.r(3, 5, 10, 14, '#f0b030').r(3, 5, 2, 14, '#ffe080').r(2, 2, 12, 5, '#ffffff').r(13, 8, 3, 2, '#d8ecfa').r(15, 9, 2, 6, '#d8ecfa').r(13, 14, 3, 2, '#d8ecfa'); });
      },
      over: {
        idle: [{ fA: [-16, 0], fB: [13, 0], hA: [-27, 46], hB: [31, 33], post: [0, 12] }, { fA: [-16, 0], fB: [13, 0], hA: [-27, 46], hB: [31, 34], post: [0, 12] }],
        walk: [{ fA: [15, 0, -10], fB: [-19, -5, 24], hA: [-34, 36], hB: [33, 30], post: [6, 12], y: 2, lean: 5 }, { fA: [1, 0], fB: [-10, -9, 24], hA: [-29, 42], hB: [33, 32], post: [4, 12], lean: 5 }, { fA: [-19, -5, 24], fB: [15, 0, -10], hA: [-14, 44], hB: [33, 30], post: [6, 12], y: 2, lean: 5 }, { fA: [-10, -9, 24], fB: [3, 0], hA: [-22, 44], hB: [33, 32], post: [4, 12], lean: 5 }],
        wind: [{ fA: [-19, 0], fB: [16, 0], hA: [-38, 12], hB: [42, 6], oA: 1, oB: 1, lean: -4, ex: 'mad' }, { fA: [-20, 0], fB: [17, 0], hA: [-40, 2], hB: [42, -4], oA: 1, oB: 1, lean: -9, ex: 'yell' }],
        hit: [{ fA: [-22, 0], fB: [22, 0], hA: [46, 18], hB: [50, 10], oA: 1, oB: 1, lean: 18, y: 5, x: 5, ex: 'yell' }, { fA: [-22, 0], fB: [22, 0], hA: [40, 26], hB: [44, 20], lean: 20, y: 6, x: 5, ex: 'mad' }],
        hurt: [{ fA: [-16, 0], fB: [20, -3, -20], hA: [-38, 14], hB: [38, 12], lean: -12, ex: 'hurt' }],
        fall: [{ fA: [-16, 0], fB: [20, -3, -20], hA: [-38, 4], hB: [38, 2], lean: -20, ex: 'hurt', ha: 0, y: 0, x: 0 }],
        down: [{ squat: 1, ll: 17, fA: [22, 0], fB: [30, 0], x: -6, y: 24, lean: 4, ha: 0, hd: [0, 0], hA: [-20, 38], hB: [24, 40], ex: 'dizzy', oA: 0, eB: -1 }],
        dance: [{ fA: [-16, 0], fB: [17, -7, -18], hA: [-40, -18], hB: [36, -26], x: -4 }, { fA: [-19, -7, 18], fB: [13, 0], hA: [-36, -26], hB: [42, -16], x: 4 }],
      },
      extra: {
        ram: [{ fA: [17, 0, -10], fB: [-24, -6, 24], hA: [26, 26], hB: [38, 24], post: [90, 22], farTop: 1, lean: 22, y: 5, x: 4, ex: 'yell' }, { fA: [-24, -6, 24], fB: [17, 0, -10], hA: [26, 28], hB: [38, 26], post: [90, 22], farTop: 1, lean: 22, y: 6, x: 4, ex: 'yell' }],
        aim: [{ fA: [-22, 0], fB: [16, 0], hA: [4, 28], hB: [16, 26], post: [90, 22], farTop: 1, lean: -8, y: 3, x: -5, ex: 'mad' }, { fA: [-23, 0], fB: [16, 0], hA: [1, 28], hB: [13, 26], post: [90, 22], farTop: 1, lean: -13, y: 4, x: -7, ex: 'yell' }],
        lamp: [{ fA: [-17, 0], fB: [16, 0], hA: [34, 6], hB: [22, 30], lamp: 10, lean: 6, ex: 'mad' }, { fA: [-17, 0], fB: [16, 0], hA: [36, 8], hB: [22, 30], lamp: 14, lean: 9, ex: 'calm' }],
        hug: [{ fA: [-20, 0], fB: [18, 0], hA: [28, 6], hB: [36, 2], lean: 4, ex: 'mad' }, { fA: [-20, 0], fB: [18, 0], hA: [28, 0], hB: [36, -5], lean: 1, ex: 'calm' }],
        read: [{ fA: [-16, 0], fB: [13, 0], hA: [22, 18], hB: [-10, 40], menu: 0, ex: 'calm' }, { fA: [-16, 0], fB: [13, 0], hA: [24, 14], hB: [-10, 40], menu: 4, ex: 'o', y: -1 }],
        cup: [{ fA: [-16, 0], fB: [13, 0], hA: [26, 18], hB: [-10, 40], cup: 1, ex: 'calm' }],
      },
    };
  });

  // ================= ФОН =================
  const N = drawBg.kit, L = 1440, FY = 178;
  addTR(`СО СВОИМ|NO OUTSIDE|SIN BEBIDA
НЕЛЬЗЯ|DRINKS|DE FUERA
ГАРДЕРОБ|COAT CHECK|GUARDARROPA
БАР БУФЕТ|BAR BUFFET|BAR BUFET
БАР|BAR|BAR`);
  drawBg.add('bar', S => {
    const { G, sp, blit, at, R, floor, sign, plant, bottle, strip } = N, BT = [['#3f7a50', '#c8f0b0'], ['#8a5a30', '#f0c890'], ['#a83a3a', '#f8a898'], ['#3a6a9a', '#b0d8f8'], ['#d8a030', '#fff0a8'], ['#7a3a78', '#e0a8e0']];
    S.lay(1, 0, FY, g => {
      g.gr(0, 0, L, 126, ['#3c1c26', '#6a3030', '#8a4436']); g.bricks(0, 0, L, 126, '#4a2428', '#8e4e3e', 16, 8);
      g.r(0, 126, L, 52, '#4a2c2c').r(0, 124, L, 3, INK).r(0, 125, L, 2, '#a8703c').r(0, 125, L, 1, '#e0a860').r(0, 171, L, 7, '#241620').r(0, 171, L, 1, '#6a4438');
      for (let x = 0; x < L; x += 30) g.r(x + 3, 131, 24, 36, '#38202a').r(x + 4, 132, 22, 34, '#5a3632').r(x + 4, 132, 22, 1, '#8a5a44').r(x + 25, 132, 1, 34, '#2c1a24');
      g.r(0, 0, L, 9, '#1a1018').r(0, 9, L, 2, INK).r(0, 8, L, 1, '#5a3830');
      // --- вход: дверь, коврик, вешалка, гардероб ---
      g.r(24, 54, 74, 124, INK).bx(26, 56, 70, 122, '#5a3428', '#8a5a40', '#3a2020').bx(34, 64, 54, 46, '#28305a', '#4a5a90', '#181c3a').di(35, 80, 52, 29, '#5a4a80', (u, v) => v).r(60, 64, 2, 46, INK).bx(34, 118, 54, 50, '#6a4030', '#8a5a40', '#4a2a24').r(82, 112, 5, 14, '#f0c040').r(82, 112, 1, 14, '#fff0a0');
      g.lit(61, 90, 40, 46, '#7088d8', .3, 4);
      g.bx(152, 66, 156, 112, '#2a1a24', null, null).ton(153, 67, 154, 60, '#000000', .3); g.r(156, 76, 148, 3, INK).r(156, 77, 148, 1, '#c8a048'); // ниша гардероба, штанга, пальто
      [['#4a5a78', 0], ['#7a3a40', 5], ['#5a6a4a', 2], ['#8a7050', 7], ['#3a3848', 0], ['#a85a34', 4], ['#4a4a6a', 3], ['#6a4a6a', 6]].forEach(([q, d], i) => { const x = 162 + i * 17; g.r(x + 6, 78, 1, 4, '#c8a048').poly([[x, 90], [x + 6, 82], [x + 13, 90], [x + 14, 120 + d], [x - 1, 120 + d]], q); g.r(x + 6, 86, 1, 34 + d, INK).l(x - 1, 90, x - 1, 120 + d, INK).l(x + 1, 91, x + 1, 118 + d, '#ffffff'); g.ton(x + 1, 91, 1, 27 + d, q, .75); });
      g.bx(144, 126, 172, 10, '#a8683c', '#e0a060', '#6a3c28').bx(150, 136, 160, 42, '#6a3c2c', '#8a5a40', '#44242a'); for (let i = 0; i < 4; i++) g.r(156 + i * 39, 142, 32, 30, '#52302a').r(156 + i * 39, 142, 32, 1, '#8a5a40');
      g.e(292, 124, 6, 4, INK).e(292, 123, 5, 4, '#f0c040', '#a87820', '#fff0a0').r(291, 118, 2, 2, '#f0c040'); // звонок
      // доска «СО СВОИМ НЕЛЬЗЯ»
      g.r(340, 32, 2, 14, INK).r(454, 32, 2, 14, INK).bx(332, 44, 132, 54, '#a8703c', '#e0a860', '#6a4024').bx(337, 49, 122, 44, '#24382e', null, '#1a2a24').di(338, 70, 120, 22, '#30483a', .3);
      g.bx(352, 108, 92, 70, '#5a3428', '#8a5a40', '#3a2020'); for (const x of [362, 398]) g.r(x, 116, 32, 54, '#44242a').r(x, 116, 32, 1, '#8a5a40'); for (let i = 0; i < 5; i++) bottle(g, 358 + i * 17, 108, ...BT[i], 20, '#d8c890', 7);
      // --- барная стойка ---
      g.r(500, 22, 430, 104, INK).r(502, 24, 426, 100, '#2c1822').r(502, 24, 426, 2, '#a8703c');
      for (const x of [500, 604, 708, 812, 922]) g.bx(x, 20, 9, 108, '#8a5434', '#c8864e', '#5a3224');
      [56, 88].forEach((y, r) => { for (let i = 0; i < 4; i++) { const X = 510 + i * 104; g.lit(X + 47, y - 6, 52, 26, '#ffb850', .85, 5); for (let j = 0; j < 9; j++) if (rnd(r * 40 + i * 9 + j) > .1) { const q = BT[Math.floor(rnd(r * 71 + i * 13 + j * 3) * 6)], fat = rnd(i * 5 + j + r) > .6; bottle(g, X + 2 + j * 10, y, q[0], q[1], 17 + Math.floor(rnd(j + i + r * 3) * 7), '#d8c890', fat ? 8 : 6); } g.r(X - 1, y, 96, 4, '#c8864e').r(X - 1, y, 96, 1, '#ffd890').r(X - 1, y + 3, 96, 1, '#5a3224'); } });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const x = 514 + i * 104 + j * 13; g.r(x, 105, 8, 11, '#8aa0b0').r(x + 1, 105, 6, 10, '#c8dce8').r(x + 2, 105, 1, 9, '#ffffff').r(x + 1, 115, 6, 1, '#5a7080'); }
      g.bx(488, 126, 454, 11, '#b87440', '#f8c078', '#7a4428').r(489, 128, 452, 1, '#e09c58').bx(494, 137, 442, 41, '#6a3830', '#9a5a40', '#44222a'); for (let i = 0; i < 13; i++) g.r(500 + i * 34, 142, 27, 27, '#4c282a').r(500 + i * 34, 142, 27, 1, '#9a5a40').r(500 + i * 34, 142, 1, 27, '#7a4634'); g.r(494, 172, 442, 2, '#f0c040').r(494, 174, 442, 1, '#8a6018');
      for (const x of [640, 850]) { g.r(x, 104, 22, 24, INK).r(x + 1, 105, 20, 22, '#f0c040').r(x + 1, 105, 4, 22, '#fff0a0').r(x + 16, 105, 5, 22, '#a87820'); for (let i = 0; i < 3; i++) g.r(x + 2 + i * 7, 98, 4, 9, INK).r(x + 3 + i * 7, 99, 2, 7, ['#d83a4a', '#f4f4fa', '#3a8a5c'][i]); g.r(x + 4, 127, 3, 4, '#a87820'); }
      // --- сцена и танцпол ---
      g.r(960, 26, 300, 152, INK).gr(962, 28, 296, 150, ['#2a1440', '#4a1c50', '#6a2a50']); for (const [x0, d] of [[962, 1], [1258, -1]]) for (let i = 0; i < 5; i++) for (let y = 28; y < 158; y++) { const w = 9 - (i & 1), x = x0 + d * (i * 9 + Math.round(Math.sin(y / 26 + i) * 2) + (d < 0 ? 9 : 0)); g.r(x, y, w, 1, ['#a82438', '#7a1830', '#c83a48', '#8a1c34', '#5a1428'][i]); }
      for (let i = 0; i < 9; i++) { g.e(980 + i * 33, 28, 18, 12, '#a82438', '#6a1428', '#d8485a'); } g.r(960, 22, 300, 7, '#f0c040').r(960, 22, 300, 1, '#fff0a0').r(960, 28, 300, 1, INK);
      g.r(952, 154, 316, 24, INK).r(954, 155, 312, 5, '#b87440').r(954, 155, 312, 1, '#f8c078').r(954, 160, 312, 18, '#5a3028'); for (let i = 0; i < 13; i++) g.e(966 + i * 24, 169, 4, 4, INK).e(966 + i * 24, 169, 3, 3, '#ffd870');
      g.r(1108, 104, 2, 50, INK).r(1109, 104, 1, 50, '#c8d0e0').r(1100, 153, 18, 2, '#8a92a8').l(1108, 106, 1116, 98, '#c8d0e0').e(1118, 96, 4, 4, INK).e(1118, 96, 3, 3, '#8a92a8', '#4a5060', '#e8f0ff'); // микрофон
      const amp = (x, w, h) => { g.bx(x, 155 - h, w, h, '#221c2a', '#5a5068', '#141018').r(x + 3, 155 - h + 4, w - 6, 3, '#c8a048').di(x + 3, 155 - h + 9, w - 6, h - 12, '#4a4258', .5); }; amp(1012, 34, 40); amp(1016, 28, 24); amp(1180, 36, 46);
      g.e(1150, 140, 15, 15, INK).e(1150, 140, 13, 13, '#d83a4a').e(1150, 140, 10, 10, '#f4ecd8', '#c8b8a0').e(1134, 118, 8, 6, INK).e(1134, 118, 7, 5, '#d83a4a').e(1168, 116, 9, 2, '#f0c040', '#a87820'); g.r(1168, 116, 1, 38, '#8a92a8'); // барабаны
      // фотографии и растение за сценой
      for (const [x, y, q] of [[1286, 40, '#5a7a9a'], [1330, 34, '#9a6a4a'], [1374, 42, '#5a8a5c']]) g.bx(x, y, 34, 40, '#c89048', '#f0c880', '#7a5424').bx(x + 4, y + 4, 26, 32, q, null, null).e(x + 17, y + 16, 6, 7, '#f0b88c', '#c88858').r(x + 9, y + 25, 17, 10, '#3a3040').e(x + 17, y + 11, 6, 3, '#4a3024').r(x + 16, y + 16, 1, 2, INK).r(x + 20, y + 16, 1, 2, INK); plant(g, 1410, 178, 46); g.bx(1290, 132, 90, 46, '#7a2c38', '#b84a54', '#4a1a28').bx(1284, 140, 12, 38, '#8a3440', '#b84a54', '#4a1a28').bx(1374, 140, 12, 38, '#8a3440', '#b84a54', '#4a1a28').r(1297, 156, 76, 2, '#4a1a28');
      for (const x of [120, 400, 560, 716, 872, 1040, 1180, 1340]) g.lit(x, 62, 96, 104, '#ffb050', .34, 6);
    }, k => {
      text(k, 'СО СВОИМ', 398, 56, '#f8f4e0', { align: 'center' }); text(k, 'НЕЛЬЗЯ', 398, 68, '#ffb0a0', { align: 'center' });
      sign(k, 'ГАРДЕРОБ', 230, 52, { bg: '#3a1c28', fr: '#f0c040' });
      { const s = tr('БАР БУФЕТ'), w = s.length * 16 + 16; k.fillStyle = INK; k.fillRect(1109 - w / 2, 42, w, 24); k.fillStyle = '#ff5878'; k.fillRect(1109 - w / 2 + 2, 44, w - 4, 20); k.fillStyle = '#2a1024'; k.fillRect(1109 - w / 2 + 4, 46, w - 8, 16); text(k, s, 1109, 46, '#ffc0c8', { align: 'center', scale: 2 }); }
    }, { w: L });
    const lamp = strip(40, 24, g => { g.poly([[16, 0], [24, 0], [36, 12], [4, 12]], '#2e6a4c'); g.l(17, 1, 7, 11, '#6ab888', 2).r(4, 12, 32, 2, INK).r(5, 12, 30, 1, '#f0c040').e(20, 15, 5, 5, '#fff0b0', '#ffd060', '#ffffff'); });
    floor(S, { c: ['#5a3428', '#7a4a34', '#8a5a3e'], ln: '#5e3a2c', sp: 48, st: 1, sl: 26, rows: [6, 15, 27, 42, 58], curb: ['#a8703c', '#4a2a24', '#2a181c', '#e8b068'], cs: 60, over: g => { for (const x of [120, 400, 640, 880]) g.lit(x, 28, 110, 34, '#ffb850', .3, 5); } });
    const ball = strip(26, 26, g => { g.e(13, 13, 12, 12, '#a8b8d8', '#6a78a8', '#ffffff'); for (let y = 2; y < 25; y += 4) for (let x = 1; x < 25; x++) if (g.get(x, y)) g.p(x, y, '#5a6898'); for (let x = 3; x < 25; x += 4) for (let y = 1; y < 25; y++) if (g.get(x, y)) g.p(x, y, '#5a6898'); });
    const man = [0, 1].map(f => sp(40, 52, g => { // бармен протирает стакан
      g.r(8, 24, 24, 28, '#f4f4fa').r(12, 26, 16, 26, '#3a5a4a').r(12, 26, 2, 26, '#5a8068').r(17, 22, 6, 3, INK).r(19, 22, 2, 3, '#d83a4a'); g.l(9, 27, 14 + f, 39, '#dcdcec', 6).l(31, 27, 25 - f, 38, '#f4f4fa', 6).e(15 + f, 40, 3, 3, '#f0b48c').e(25 - f, 38, 3, 3, '#f0b48c'); g.r(17, 32 + f, 6, 9, '#c8e4f4').r(18, 32 + f, 1, 8, '#ffffff'); g.e(20, 13, 8, 9, '#f0b48c', '#c8885c', '#ffd4b0').e(19, 6, 9, 4, '#5a3a28').r(11, 6, 3, 7, '#5a3a28').r(20, 12, 2, 3, INK).r(26, 12, 2, 3, INK).e(28, 15, 2, 2, '#f0b48c').r(21, 18, 6, 2, '#5a3a28'); }));
    S.live((cam, t, o) => {
      const bx = at(736, cam, 60, L); if (bx !== null) c.drawImage(man[t >> 4 & 1], Math.round(bx) - 20, 76); if (bx !== null && o.order) { R(bx + 6, 66, 1, 1, INK); }
      if (bx !== null) { R(bx - 20, 126, 42, 2, '#f8c078'); } // бармен стоит за стойкой
      for (const [i, wx] of [120, 400, 560, 716, 872, 1340].entries()) { const x = at(wx, cam, 40, L); if (x === null) continue; const s = Math.round(Math.sin(t / 60 + i * 2) * 1.2); R(x, 10, 1, 8, INK); R(x + s, 18, 1, 6, INK); c.drawImage(lamp, Math.round(x) - 20 + s, 22); }
      const nx = at(1109, cam, 100, L); if (nx !== null && t % 260 > 6 && t >> 5 & 1) { c.globalAlpha = .25; R(nx - 70, 40, 140, 28, '#ff5878'); c.globalAlpha = 1; }
      const b = at(1200, cam, 60, L); if (b !== null) { R(b, 10, 1, 20, INK); c.drawImage(ball, Math.round(b) - 13, 30); if (t >> 3 & 1) R(b - 5, 35, 3, 3, '#ffffff'); else R(b + 3, 41, 3, 3, '#ffffff'); }
      if (o.slow) { c.globalAlpha = .34; R(0, 0, 480, 178, '#30106a'); R(0, 178, 480, 92, '#50186a'); c.globalAlpha = 1; for (let i = 0; i < 22; i++) { const x = N.mod(i * 71 + t * .7, 520) - 20, y = 20 + (i * 47) % 220; c.globalAlpha = .5; c.fillStyle = ['#ff9ac8', '#ffe08a', '#9ad8ff'][i % 3]; c.fillRect(Math.round(x), y, 7, 4); c.fillRect(Math.round(x) + 1, y - 1, 5, 6); } c.globalAlpha = 1; }
    });
  });
})();
