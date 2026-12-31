// Фоны Барселоны: calle (улочка на закате, полоса 1440) и playa (набережная, 960). Подключаются через drawBg.add.
// Наружу: drawBg.bcn = { town() -> холст фасадов 1440×178, SEG — куски [x, ширина, вид], far(y, D, t) — небо и дали, cloth(n), palm(f) } — их берёт погоня.
{
  const { sp, blit, at, R, floor, houses, cloud, sign, mod, strip, G } = drawBg.kit, TW = 1440, FY = 178;
  const SKY = ['#5c3f8a', '#8a5298', '#c26a94', '#f18a89', '#ffb184', '#ffd694'];
  const MOS = { sea: ['#2c8aa8', '#58c0c8', '#f4ecd8', '#2c5c98', '#8ae0d0', '#f0c058'], sun: ['#e8603c', '#f8b040', '#f4ecd8', '#d83c58', '#f8d878', '#4aa098'], mix: ['#e8603c', '#f8b040', '#f4ecd8', '#2c8aa8', '#58c0a0', '#8a58a8', '#f088a0', '#f4ecd8'] };
  const memo = f => { const m = {}; return (...a) => m[a] || (m[a] = f(...a)); };

  // Колотая плитка: ближайшая из точек дрожащей сетки даёт цвет, граница двух — шов
  function mosaic(g, x0, y0, w, h, cols, inside, q = 6, seed = 1) {
    const pt = (i, j) => [(i + .15 + rnd(i * 7.3 + j * 31.7 + seed) * .7) * q, (j + .15 + rnd(i * 17.9 + j * 5.1 + seed) * .7) * q];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (inside && !inside(x, y)) continue; const ci = Math.floor(x / q), cj = Math.floor(y / q); let a = 1e9, b = 1e9, id = 0;
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const p = pt(i, j), d = Math.hypot(p[0] - x, p[1] - y); if (d < a) { b = a; a = d; id = i * 13.7 + j * 3.3; } else if (d < b) b = d; }
      g.p(x, y, b - a < .75 ? '#a88c98' : cols[Math.floor(rnd(id + seed) * cols.length)]);
    }
  }
  // Герань и бугенвиллея: тёмная листва, поверх светлая и цветы
  function bush(g, x, y, w, h, cs = ['#f0486a', '#ff8a9c', '#c02c58'], n = 1) { for (let k = 0; k < 3; k++) for (let i = 0; i < w * h * .13 * n; i++) { const u = rnd(i * 3.1 + x + k * 50) - .5, v = rnd(i * 5.7 + y + k * 90) - .5; if (u * u + v * v > .25) continue; const X = x + u * w, Y = y + v * h + k * -1; if (k < 2) g.r(X, Y, 3, 2, k ? '#5a9a58' : '#2c5a50'); else if (i % 2) g.r(X, Y, 2, 2, cs[i % 3]).p(X, Y, cs[1]); } }
  function pot(g, x, y, r = 5) { g.poly([[x - r, y - r * 1.5], [x + r, y - r * 1.5], [x + r * .7, y], [x - r * .7, y]], '#c0603c').r(x - r - 1, y - r * 1.5 - 1, r * 2 + 2, 3, '#e08858').r(x + r * .3, y - r * 1.5 + 2, 2, r, '#8a3c34'); }
  // Балкон: французское окно со ставнями, плита, кованая решётка, цветы
  function balcony(g, cx, y, w, sh, o = {}) { // y — низ плиты
    const dw = o.dw || 24, t = y - (o.h || 50), l = cx - (dw >> 1); g.r(l - 3, t - 3, dw + 6, y - t, o.trim || '#f0dcb8').r(l - 4, t - 5, dw + 8, 3, '#fff0d0').r(l - 4, t - 2, dw + 8, 1, '#a87870');
    g.r(l, t, dw, y - t, INK).gr(l + 1, t + 1, dw - 2, y - t - 1, o.dark ? ['#3a2c50', '#54406a'] : ['#f8b860', '#ffe098', '#f8c070']); if (!o.dark) { g.poly([[l + 1, t + 1], [l + 9, t + 1], [l + 4, y], [l + 1, y]], '#fff0d8').poly([[l + dw - 1, t + 1], [l + dw - 8, t + 1], [l + dw - 4, y], [l + dw - 1, y]], '#f0d0b8'); } g.r(l + (dw >> 1), t, 1, y - t, '#7a4c48').r(l, t + 14, dw, 1, '#7a4c48');
    for (const s of o.shut || [0, 1]) { const x = s ? l + dw + 1 : l - 13; g.r(x, t, 12, y - t, INK).r(x + 1, t + 1, 10, y - t - 1, sh[0]); for (let j = t + 3; j < y - 3; j += 3) g.r(x + 2, j, 8, 1, sh[1]).r(x + 2, j + 1, 8, 1, sh[2]); g.r(x + 1, t + 1, 1, y - t - 1, sh[1]); }
    const L = cx - (w >> 1); g.r(L - 1, y - 2, w + 2, 7, INK).r(L, y - 1, w, 2, '#fff0d0').r(L, y + 1, w, 3, '#c89c88').poly([[L + 5, y + 5], [L + 12, y + 5], [L + 5, y + 12]], '#a87870').poly([[L + w - 12, y + 5], [L + w - 5, y + 5], [L + w - 5, y + 12]], '#a87870'); g.ton(L, y + 5, w, 7, '#3a2050', .35, v => 1 - v);
    g.r(L, y - 20, w, 2, INK).r(L, y - 20, w, 1, '#6a5a7a'); for (let x = L; x < L + w; x += 4) { g.r(x, y - 19, 1, 18, INK); if ((x - L) % 8 === 4) g.p(x - 1, y - 12, INK).p(x + 1, y - 12, INK).p(x - 1, y - 10, INK).p(x + 1, y - 10, INK).r(x - 1, y - 7, 3, 1, INK); }
    if (o.fl !== 0) for (let i = 0; i < (o.fl || 2); i++) { const x = L + 8 + (w - 16) * (o.fl === 1 ? .8 : i / ((o.fl || 2) - 1)); bush(g, x, y - 18, 20, 14, o.fc); bush(g, x + 2, y - 8, 9, 15, o.fc, .8); }
  }
  // Дом: штукатурка с тёплым верхом и лиловым низом, карниз, русты по углам
  function house(g, x, w, top, c, o = {}) {
    const [a, li, dk] = c; g.r(x, top, w, FY - top, a); g.di(x, top, w, 60, li, (u, v) => .5 - v * .5 + (rnd(Math.floor(u * 9)) - .5) * .1); g.di(x, 120, w, 58, dk, (u, v) => v * .75 - .05); for (let i = 0; i < w / 6; i++) { const X = x + 4 + rnd(i + x) * (w - 16), Y = top + 8 + rnd(i * 3 + x) * (166 - top); g.r(X, Y, 4 + rnd(i) * 8, 1, i & 1 ? li : dk); }
    if (o.brick) for (const [bx, by, bw, bh] of o.brick) g.r(x + bx, by, bw, bh, '#b46a50').bricks(x + bx, by, bw, bh, '#8a4a48', '#cc8060', 9, 5);
    for (let y = top + 4, k = 0; y < 170; y += 11, k++) { g.r(x, y, k & 1 ? 8 : 11, 9, li).r(x, y + 8, k & 1 ? 8 : 11, 1, dk).r(x + w - (k & 1 ? 8 : 11), y, k & 1 ? 8 : 11, 9, dk); }
    if (top > 4) { g.r(x - 4, top - 6, w + 8, 7, INK).r(x - 3, top - 5, w + 6, 2, '#fff0d0').r(x - 3, top - 3, w + 6, 3, li); for (let i = x; i < x + w; i += 8) g.r(i, top + 1, 4, 3, dk); if (o.tiles !== 0) for (let i = x - 4; i < x + w + 4; i += 7) g.e(i + 3, top - 7, 3.4, 3, '#d86848', '#a04440', '#f89868'); }
    g.r(x - 1, top, 1, FY - top, INK).r(x + w, top, 1, FY - top, INK).r(x, 170, w, 8, dk).r(x, 169, w, 1, li).ton(x, 172, w, 6, '#2a1840', .4);
    g.r(x, 98, w, 4, '#f4dcb8').r(x, 101, w, 1, dk).r(x, 102, w, 1, INK);
  }
  function awning(g, x, y, w, a, b, d = 13) { for (let j = 0; j < d; j++) for (let i = -j * .35; i < w + j * .35; i++) g.p(x + i, y + j, (Math.floor((i / (1 + 0)) / 8) & 1) ? a : b); for (let i = -4; i < w + 4; i += 8) g.e(x + i + 4, y + d, 4, 3.4, Math.floor(i / 8 + .5) & 1 ? a : b); g.r(x - 1, y - 1, w + 2, 1, INK).ton(x - 4, y + d + 3, w + 8, 8, '#2a1840', .35, v => 1 - v).ton(x - 4, y + d - 4, w + 8, 4, '#5a2850', .25); }
  function lampW(g, x, y) { g.r(x, y, 12, 2, INK).r(x + 10, y, 2, 6, INK).poly([[x + 6, y + 6], [x + 16, y + 6], [x + 14, y + 17], [x + 8, y + 17]], INK).poly([[x + 8, y + 8], [x + 14, y + 8], [x + 13, y + 15], [x + 9, y + 15]], '#fff0b0').r(x + 10, y + 8, 1, 7, '#ffffff'); g.lit(x + 11, y + 14, 44, 46, '#ffd890', .4, 5); }
  function door(g, x, y, w, c, arch) { const h = FY - y; if (arch) g.e(x + w / 2, y, w / 2 + 1, w / 2 + 1, INK).e(x + w / 2, y, w / 2 - 1, w / 2 - 1, c[0]); g.r(x - 1, y, w + 2, h, INK).r(x, y, w, h, c[0]); for (const q of [2, (w >> 1) + 2]) { g.r(x + q, y + 4, (w >> 1) - 5, 20, c[2]).r(x + q, y + 4, (w >> 1) - 5, 1, INK).r(x + q, y + 30, (w >> 1) - 5, h - 38, c[2]).r(x + q, y + 30, (w >> 1) - 5, 1, INK).r(x + q, y + 24, (w >> 1) - 5, 1, c[1]); } g.r(x + (w >> 1), y - (arch ? w / 2 - 2 : 0), 1, FY, INK).e(x + (w >> 1) - 3, y + 28, 1.6, 1.6, '#ffd860').e(x + (w >> 1) + 4, y + 28, 1.6, 1.6, '#ffd860'); }
  function shopWin(g, x, y, w, h, cols = ['#f8a860', '#ffd890', '#ffe8b0']) { g.r(x - 2, y - 2, w + 4, h + 4, INK).r(x - 1, y - 1, w + 2, h + 2, '#8a4c44').gr(x + 1, y + 1, w - 2, h - 2, cols); }
  function orange(g, x, y) { const cs = ['#8ac068', '#4a8a58', '#2c5a50']; g.r(x - 2, y - 34, 4, 24, '#6a4444').r(x - 2, y - 34, 1, 24, '#9a6a58'); drawBg.kit.crown(g, x, y - 46, 17, cs, x); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 4 + i * 1.25; g.e(x + Math.cos(a) * r, y - 46 + Math.sin(a) * r * .8, 2.4, 2.4, '#f89030', '#d06028', '#ffc870'); } pot(g, x, y, 10); }

  const SEG = [[0, 210, 'h'], [210, 90, 'g'], [300, 200, 'h'], [500, 145, 'h'], [645, 150, 's'], [795, 165, 'h'], [960, 90, 'g'], [1050, 300, 'h'], [1350, 90, 'g']];
  const GREEN = ['#3c8a6c', '#6abc94', '#286050'], BLUE = ['#3c78a8', '#78b0d0', '#2c5080'], WOOD = ['#a85c40', '#d08860', '#743c38'];
  const OCH = ['#e8a850', '#f8cc80', '#c07848'], ROSE = ['#e88878', '#f8b098', '#b85c70'], CREAM = ['#f0d0a0', '#ffe8c4', '#c89880'], TEAL = ['#68b0a0', '#98d4b8', '#487c88'], TERRA = ['#d87050', '#f09870', '#a04c50'];

  // Все фасады одной полосой; пустоты прозрачные: сквозь них видно небо
  const paint = g => {
    // 1. Охристый дом с баром «Luego» — «потом»
    house(g, 0, 210, -4, OCH, { brick: [[150, 120, 30, 18], [14, 30, 18, 14]] }); balcony(g, 52, 88, 62, GREEN, { fc: ['#f0486a', '#ff9aa8', '#c02c58'] }); balcony(g, 150, 88, 62, GREEN, { dark: 1, shut: [0, 1], fl: 1 }); balcony(g, 52, 20, 62, GREEN, { dark: 1 }); balcony(g, 150, 20, 62, GREEN, {});
    shopWin(g, 20, 126, 84, 38); for (let i = 0; i < 9; i++) drawBg.kit.bottle(g, 25 + i * 8, 150, ['#4a8a58', '#a8443c', '#d8a040', '#3c6a98'][i % 4], '#ffffff', 11 + (i % 3) * 3); g.r(21, 150, 82, 2, '#8a4c44'); for (let i = 0; i < 5; i++) g.e(30 + i * 16, 160, 5, 2, '#fff0d8').e(30 + i * 16, 158, 3, 2, ['#e86848', '#f8c050', '#6aa858'][i % 3]); door(g, 126, 122, 30, WOOD); awning(g, 14, 118, 150, '#d8443c', '#fff0d8', 12);
    g.r(176, 136, 22, 34, INK).r(177, 137, 20, 30, '#2c3a40').r(177, 137, 20, 1, '#a87050'); for (let i = 0; i < 6; i++) g.r(180, 141 + i * 4, 6 + rnd(i) * 9, 1, i ? '#d8e0d0' : '#ffd860');
    // 2. Проулок: низкая мозаичная стенка, апельсиновое дерево
    const wall = (x, w) => { g.r(x, 140, w, 38, '#c89c88').r(x, 136, w, 6, INK).r(x, 137, w, 3, '#fff0d0'); mosaic(g, x, 143, w, 24, MOS.sea, null, 6, x); g.r(x, 167, w, 11, '#a87c80').r(x, 142, w, 1, INK).r(x, 167, w, 1, INK).ton(x, 160, w, 18, '#3a2050', .35, v => v); }; wall(210, 90); orange(g, 236, 177); pot(g, 276, 177, 7); bush(g, 276, 160, 22, 18, ['#c050c0', '#f098e0', '#8a3498'], 1.4);
    // 3. Розовый волнистый дом: плывущий карниз, мозаичная арка двери, рыба над входом
    house(g, 300, 200, 22, ROSE, { tiles: 0 }); { const wv = x => 16 + Math.round(Math.sin((x - 300) / 200 * 12.56 - 1.2) * 7); for (let x = 294; x < 506; x++) { const y = wv(x); g.r(x, y, 1, 32 - y, '#e88878').r(x, y - 2, 1, 2, INK); } mosaic(g, 294, 2, 212, 26, MOS.sea, (x, y) => y >= wv(x) && y < wv(x) + 7, 5, 3); for (let x = 294; x < 506; x++) g.r(x, wv(x) + 7, 1, 1, '#8a4460'); }
    balcony(g, 348, 88, 70, BLUE, { trim: '#ffe4d0', fc: ['#f8b030', '#ffe080', '#e07028'] }); balcony(g, 452, 88, 70, BLUE, { trim: '#ffe4d0', shut: [1], fc: ['#c050c0', '#f098e0', '#8a3498'] });
    { const cx = 400, cy = 134; mosaic(g, 362, 96, 76, 82, MOS.mix, (x, y) => { const d = y < cy ? Math.hypot(x - cx, y - cy) : Math.abs(x - cx); return d < 35; }, 6, 9); for (let a = 0; a < 3.15; a += .01) g.p(cx - Math.cos(a) * 35, cy - Math.sin(a) * 35, INK); g.r(364, cy, 1, 44, INK).r(435, cy, 1, 44, INK); door(g, 379, 134, 42, ['#2c6a80', '#58a8b0', '#1c4a68'], 1); g.e(400, 122, 11, 5.5, '#f8c050', '#e08838', '#ffe8a0').poly([[389, 122], [381, 116], [381, 128]], '#f8a040').e(406, 120, 1.4, 1.4, INK); g.r(396, 119, 1, 6, '#e08838'); }
    for (const x of [318, 462]) { g.e(x + 10, 134, 12, 14, INK).e(x + 10, 134, 11, 13, '#ffe4d0').e(x + 10, 134, 8, 10, INK).e(x + 10, 134, 7, 9, '#ffd080', '#f0a060', '#fff0b8').r(x + 9, 124, 2, 20, '#8a4460').r(x + 2, 133, 16, 2, '#8a4460'); bush(g, x + 10, 150, 26, 10); }
    // 4. Кремовый дом с сувенирами
    house(g, 500, 145, -4, CREAM, { brick: [[6, 60, 16, 20]] }); balcony(g, 572, 88, 80, WOOD, { dw: 30, fl: 3 }); balcony(g, 572, 20, 80, WOOD, { dark: 1 }); shopWin(g, 512, 124, 76, 44, ['#58a0b0', '#88c8c0', '#c0e8c8']);
    for (let i = 0; i < 15; i++) { const x = 517 + (i % 5) * 14, y = 129 + Math.floor(i / 5) * 13; g.r(x, y, 10, 9, INK).r(x + 1, y + 1, 8, 7, MOS.mix[i % 8]); if (i % 3 === 0) g.e(x + 5, y + 5, 2, 2, '#ffe060'); else if (i % 3 === 1) g.poly([[x + 2, y + 7], [x + 5, y + 2], [x + 8, y + 7]], '#8a4460'); else g.r(x + 2, y + 4, 6, 1, '#fff'); }
    door(g, 602, 122, 30, GREEN); awning(g, 506, 116, 86, '#2c8aa8', '#fff0d8', 11);
    // 5. Мозаичная лестница. Каждая ступень своего узора; наверху закат
    { const N = 13, y0 = 74; for (let i = 0; i < N; i++) { const k = i / N, y = Math.round(y0 + 8 * i), w = Math.round(66 + 84 * k), x = 720 - (w >> 1); g.r(x, y, w, 3, i % 2 ? '#f8dcb8' : '#fce8c8').r(x, y, w, 1, '#fff8e0'); mosaic(g, x, y + 3, w, 5, i % 3 === 0 ? MOS.sea : i % 3 === 1 ? MOS.sun : MOS.mix, null, 5, i * 9); g.r(x, y + 7, w, 1, '#7a4c68').ton(x, y + 3, w, 5, '#4a2860', .18); }
      for (const s of [-1, 1]) { const e = y => 720 + s * (33 + 42 * (y - y0) / 104); for (let y = y0 - 18; y < 178; y++) { const a = Math.round(e(Math.max(y0, y))), b = 720 + s * 75; const [l, r] = s < 0 ? [b, a] : [a, b]; if (r > l) { g.r(l, y, r - l, 1, y < y0 + 4 ? '#f0c8a0' : '#d09888'); } g.r(s < 0 ? a - 4 : a, y + (y < y0 ? 0 : -9), 4, 1, s < 0 ? '#ffe8c4' : '#c08878'); } g.l(e(y0), y0 - 18, e(178), 166, INK); bush(g, 720 + s * 60, 112, 34, 60, ['#c050c0', '#f098e0', '#e83c88'], 1.2); bush(g, 720 + s * 66, 80, 24, 34, ['#c050c0', '#f098e0', '#e83c88'], 1.2); pot(g, 720 + s * 66, 177, 8); bush(g, 720 + s * 66, 158, 22, 18, undefined, 1.3); } }
    // 6. Бирюзовая гостиница «почти у моря»
    house(g, 795, 165, 30, TEAL, {}); balcony(g, 838, 88, 58, ['#f0e0c0', '#fff8e0', '#b89c90'], { h: 44, trim: '#f0ece0' }); balcony(g, 916, 88, 58, ['#f0e0c0', '#fff8e0', '#b89c90'], { h: 44, dark: 1, trim: '#f0ece0', fl: 1 });
    door(g, 862, 134, 34, WOOD, 1); for (const x of [812, 910]) { shopWin(g, x, 128, 34, 34); g.poly([[x + 1, 129], [x + 14, 129], [x + 5, 161], [x + 1, 161]], '#fff0d8').poly([[x + 33, 129], [x + 20, 129], [x + 29, 161], [x + 33, 161]], '#f0d0b8'); } orange(g, 808, 177);
    // 7. Арка между домами, в ней море
    g.r(960, 44, 90, 134, '#d8a888').di(960, 44, 90, 60, '#f0c8a0', .4).bricks(960, 44, 90, 134, '#b88478', '#ecc09c', 15, 9).r(958, 38, 94, 7, INK).r(959, 39, 92, 3, '#fff0d0'); for (let y = 66; y < 178; y++) for (let x = 965; x < 1045; x++) { const d = y < 104 ? Math.hypot(x - 1005, y - 104) : Math.abs(x - 1005); if (d < 33) g.p(x, y, 0); else if (d < 38) g.p(x, y, d < 34 ? INK : (Math.floor(Math.atan2(y - 104, x - 1005) * 5 + (y >= 104 ? y / 8 : 0)) & 1) ? '#f8dcb8' : '#d09888'); } g.r(972, 148, 66, 30, '#c89c88').r(972, 146, 66, 3, INK).r(972, 147, 66, 1, '#fff0d0'); mosaic(g, 972, 151, 66, 18, MOS.sun, null, 6, 77); g.ton(972, 160, 66, 18, '#3a2050', .3, v => v); bush(g, 1005, 44, 84, 22, ['#c050c0', '#f098e0', '#e83c88'], 1.1);
    // 8. Терракотовый дом: большой балкон бабушки и лавка «Тапки и тапас»
    house(g, 1050, 300, -4, TERRA, { brick: [[10, 108, 24, 20], [262, 40, 20, 20]] }); balcony(g, 1100, 88, 60, GREEN, { fl: 2 }); balcony(g, 1302, 88, 60, GREEN, { dark: 1, fl: 1 }); balcony(g, 1200, 88, 96, GREEN, { dw: 38, h: 54, dark: 1, fl: 0 }); for (const x of [1100, 1200, 1302]) balcony(g, x, 14, 60, GREEN, { dark: x !== 1100 });
    shopWin(g, 1074, 128, 100, 38, ['#f8b870', '#ffd890', '#ffe8c0']); for (let i = 0; i < 7; i++) { const x = 1080 + i * 14, q = MOS.mix[(i * 3) % 8]; for (const d of [0, 5]) g.e(x + d, 137, 2.2, 5, INK).e(x + d, 137, 1.4, 4, q).l(x + d - 1, 137, x + d, 134, '#fff'); } g.r(1075, 146, 98, 2, '#8a4c44'); for (let i = 0; i < 6; i++) g.e(1086 + i * 15, 160, 6, 2.4, '#fff8e8', '#d8c0b0').e(1086 + i * 15, 157, 4, 2.6, ['#e86848', '#8ab058', '#f8c050'][i % 3], '#a84c40'); door(g, 1192, 122, 32, BLUE); awning(g, 1068, 118, 112, '#f0a030', '#fff0d8', 11); awning(g, 1186, 116, 44, '#f0a030', '#fff0d8', 8);
    g.bx(1250, 146, 4, 32, '#6a5a7a').bx(1298, 146, 4, 32, '#6a5a7a').bx(1244, 160, 64, 6, '#b87850', '#e0a878', '#7a4444').bx(1246, 146, 60, 5, '#b87850', '#e0a878', '#7a4444').bx(1246, 153, 60, 4, '#b87850', '#e0a878', '#7a4444'); pot(g, 1330, 177, 9); bush(g, 1330, 158, 26, 22, ['#f8b030', '#ffe080', '#e07028'], 1.4);
    // 9. Проулок с фонтанчиком
    wall(1350, 90); g.r(1384, 112, 26, 66, INK).r(1385, 113, 24, 65, '#f0d8b8').e(1397, 113, 13, 9, INK).e(1397, 114, 12, 8, '#f0d8b8'); mosaic(g, 1388, 114, 18, 30, MOS.sea, null, 5, 5); g.e(1397, 134, 3, 3, '#d8a040', '#8a5c34', '#ffe890').r(1380, 158, 34, 6, INK).r(1381, 159, 32, 4, '#fff0d0').r(1384, 164, 26, 14, '#d0a890'); pot(g, 1366, 177, 7); bush(g, 1366, 161, 20, 18, undefined, 1.4);
    // свет фонарей
    for (const x of [112, 300, 640, 960, 1246]) lampW(g, x === 300 ? 306 : x, 104);
  };
  const SIGNS = [['BAR LUEGO', 89, 105, '#6a2434'], ['СУВЕНИРЫ', 549, 104, '#2c4a68'], ['HOTEL CASI MAR', 878, 104, '#2c4a5c'], ['ТАПКИ И ТАПАС', 1126, 105, '#7a3428']];
  let town = null, townL = null; const getTown = () => { if (town && townL === lang) return town; const g = new G(TW, FY); paint(g); town = g.canvas(); townL = lang; const x = town.getContext('2d'); for (const [s, cx, y, bg] of SIGNS) sign(x, s, cx, y, { bg, fr: '#f8d890', c: '#fff4d0' }); return town; };

  // --- Небо, море и вымышленные башни на горизонте ---
  const spire = (g, x, b, h, w, col, li) => { for (let y = 0; y < h; y++) { const k = y / h, q = Math.max(1, w * Math.pow(k, .62)); g.r(x - q, b - h + y, q * 2, 1, col).r(x - q, b - h + y, Math.max(1, q * .5), 1, li); if (y > 12 && y % 6 < 3 && q > 3) g.r(x - 1, b - h + y, 2, 1, '#ffd890'); } g.r(x, b - h - 5, 1, 6, li).e(x, b - h - 5, 1.6, 1.6, '#ffe8a0'); };
  const skyG = (g, h, sx, sy) => { g.gr(0, 0, 480, h, SKY); g.lit(sx, sy, 150, 80, '#ffe29b', .55, 6); g.e(sx, sy, 27, 27, '#ffd98c').e(sx, sy, 23, 23, '#fff2c0'); };
  const farTown = g => { // холм, город и четыре башни-шишки
    for (let x = 0; x < 960; x++) { const y = 78 - Math.round(Math.sin(x / 960 * 6.283 - .6) * 22 + Math.sin(x / 960 * 18.85) * 5); g.r(x, y, 1, 160 - y, '#a05c8c'); if (rnd(x) > .6) g.r(x, y - 1, 1, 2, '#a05c8c'); g.p(x, y, '#d07c90'); }
    houses(g, 31, 26, 34, 68, { c: ['#8c4c84', '#96548a', '#7c447c', '#6c3c74'], win: ['#ffd890', '#ffb878'], off: '#7a4078', lit: .4, top: '#d0808c', px: 5, py: 6, ww: 2, wh: 2 });
    for (const [x, h, w] of [[236, 112, 8], [252, 142, 9], [272, 146, 9], [289, 114, 8], [262, 92, 14]]) spire(g, x, 140, h, w, '#74407c', '#a05c8c'); for (const [x, h] of [[700, 88], [716, 70]]) spire(g, x, 140, h, 7, '#74407c', '#a05c8c');
  };
  const roofs = g => { // ближние крыши: баки, антенны, бельевые верёвки, пальмы
    houses(g, 61, 13, 52, 88, { c: ['#b8607c', '#a85478', '#c46c7c', '#84406c'], win: ['#ffe098', '#ffc078'], off: '#8c4870', lit: .42, top: '#f8a088', px: 9, py: 10, ww: 4, wh: 5 });
    for (let i = 0; i < 6; i++) { const x = 40 + i * 160, y = 42 + rnd(i) * 14; g.r(x, y, 16, 14, '#84406c').r(x, y, 5, 14, '#c46c7c').r(x - 1, y - 2, 18, 3, '#5c3060').r(x + 2, y + 14, 2, 30, '#5c3060').r(x + 12, y + 14, 2, 30, '#5c3060'); g.r(x + 60, y - 10, 1, 60, '#5c3060').r(x + 54, y - 8, 13, 1, '#5c3060').r(x + 56, y - 4, 9, 1, '#5c3060'); }
  };
  const FAR = memo(() => { const mk = (w, h, fn) => { const g = new G(w, h); fn(g); return g.canvas(); }; return { sky: mk(480, FY, g => skyG(g, FY, 330, 92)), cl: mk(960, 80, g => cloud(g, 14, 9, 14, 58, ['#ffc0a0', '#d8789a'], 5)), town: mk(960, 160, farTown), roofs: mk(960, 130, roofs) }; });
  // Дали для улочки; y — насколько камера спустилась (погоня), D — сдвиг по x
  const far = (D, t, y = 0) => { const F = FAR(), q = Math.round(y); c.drawImage(F.sky, 0, 0); if (y) { c.fillStyle = SKY[5]; c.fillRect(0, FY, 480, 92); } blit(F.cl, D * .04 + t * .05, 14 - Math.round(q * .1)); blit(F.town, D * .1, 30 - Math.round(q * .25)); if (y) { c.fillStyle = '#6c3c74'; c.fillRect(0, 190 - Math.round(q * .25), 480, 90); } blit(F.roofs, D * .32, 58 - Math.round(q * .5)); if (y) { c.fillStyle = '#84406c'; c.fillRect(0, 188 - Math.round(q * .5), 480, 100); } };

  // Бельё: рубашка, простыня, штаны, носки, трусы в горох, полотенце. Два кадра качания
  const cloth = memo((n, f) => sp(24, 36, g => {
    const k = [['#fff4e8', '#d8c0d0'], ['#78c0d8', '#4888a8'], ['#f8b0a8', '#c87888'], ['#ffd868', '#d89c40'], ['#a8d890', '#68a070'], ['#f4f0ff', '#b8a8d0']][n % 6], s = f - 1, X = (x, y) => x + Math.round(s * y / 13);
    const row = (x, y, w, col) => { for (let i = 0; i < w; i++) g.p(X(x, y) + i, y, i > w - 3 ? k[1] : col || k[0]); };
    if (n % 6 === 0) { for (let y = 1; y < 24; y++) row(y < 9 ? 2 : 6, y, y < 9 ? 20 : 12); for (let y = 3; y < 23; y += 4) g.p(X(12, y), y, '#d06080'); }
    else if (n % 6 === 1 || n % 6 === 5) for (let y = 1; y < 33; y++) row(2, y, 20, n % 6 === 5 && y % 6 < 2 ? '#f088a0' : 0);
    else if (n % 6 === 2) for (let y = 1; y < 32; y++) { if (y < 10) row(5, y, 14); else { row(5, y, 6); row(13, y, 6); } }
    else if (n % 6 === 3) for (const x of [3, 14]) { for (let y = 1; y < 15; y++) row(x, y, 5, y < 4 ? '#e8486a' : 0); for (let y = 12; y < 16; y++) row(x, y, 8); }
    else { for (let y = 1; y < 8; y++) row(3, y, 18); for (let y = 8; y < 16; y++) { row(3, y, 8); row(13, y, 8); } for (const [x, y] of [[6, 4], [12, 5], [17, 4], [6, 11], [16, 11]]) g.r(X(x, y), y, 2, 2, '#e8486a'); }
    g.r(5, 0, 2, 3, '#c08858').r(17, 0, 2, 3, '#c08858');
  }));
  const LINE = [[214, 296, 4, [3, 4]], [1350, 1440, 50, [0, 3, 1]], [1350, 1440, 14, [4, 2]]];
  const rope = (x0, x1, y, ns, t, ph) => { c.fillStyle = '#5a3a60'; for (let x = x0; x < x1; x += 2) { const k = (x - x0) / (x1 - x0); c.fillRect(Math.round(x), Math.round(y + Math.sin(k * 3.14) * 5), 2, 1); } ns.forEach((n, i) => { const k = (i + .5) / ns.length, x = lerpB(x0 + 4, x1 - 28, ns.length > 1 ? i / (ns.length - 1) : .5); c.drawImage(cloth(n, Math.round(Math.sin(t * .035 + i + ph) + 1)), Math.round(x), Math.round(y + Math.sin(k * 3.14) * 5)); }); };
  const lerpB = (a, b, k) => a + (b - a) * k;
  const birds = (t, cam, n, y0) => { for (let i = 0; i < n; i++) { const x = mod(t * .4 + i * 97 - cam * .1, 560) - 40, y = y0 + (i * 23) % 40 + Math.sin(t * .02 + i) * 4, f = (t >> 3) + i & 3; R(x, y, 3, 1, '#fff4e8'); R(x - 4, y - (f & 1 ? 2 : f ? 0 : 1), 4, 1, '#fff4e8'); R(x + 3, y - (f & 1 ? 2 : f ? 0 : 1), 4, 1, '#d8b0c8'); } };

  drawBg.add('calle', S => {
    S.live((cam, t) => far(cam, t)); S.live((cam, t) => birds(t, cam, 4, 34));
    S.live((cam, t) => { LINE.forEach(([a, b, y, ns], i) => { const x = at(a, cam, 100, TW); if (x !== null) rope(x, x + b - a, y, ns, t, i * 2); }); });
    const k = getTown(); S.live(cam => blit(k, cam, 0));
    S.live((cam, t) => { const x = at(1397, cam, 40, TW); if (x !== null) for (let i = 0; i < 5; i++) { const q = mod(t * .7 + i * 5, 25); R(x + (i & 1), 136 + q, 1, 3, '#d8f4ff'); } // вода и мотыльки у фонаря
      for (const lx of [123, 317, 651, 971, 1257]) { const m = at(lx, cam, 40, TW); if (m !== null) for (let i = 0; i < 2; i++) R(m + Math.sin(t / 17 + i * 2.4 + lx) * 8, 116 + Math.cos(t / 12 + i * 3) * 6, 1, 1, '#fff8d0'); } });
    floor(S, { c: ['#9c6a7c', '#b48480', '#c09484'], ln: '#a87878', rows: [9, 21, 36, 53], sp: 48, st: 1, sl: 30, spk: '#ac7c7a', curb: ['#f0c8a0', '#a87080', '#6c4468', '#ffe8c0'], cs: 0,
      over: g => { for (let i = 0; i < 60; i++) { const x = (i % 20) * 48 + 24 + (i % 3) * 16, y = [15, 28, 44][i % 3]; g.r(x, y, 4, 1, '#c8a090').r(x + 1, y - 1, 2, 3, '#c8a090'); } for (const x of [120, 316, 650, 966]) g.lit(x, 12, 70, 26, '#ffd890', .3, 4); g.lit(720, 10, 120, 40, '#ffc088', .3, 4); },
      front: g => { mosaic(g, 0, 77, 960, 9, MOS.mix, null, 6, 21); g.r(0, 76, 960, 1, INK).r(0, 86, 960, 1, INK); } });
  });

  // --- Набережная ---
  const palm = memo(f => sp(120, 70, g => { const s = (f - 1) * 2.4; [[-2.95, 50, 0], [-.2, 50, 0], [-2.5, 52, 1], [-.65, 52, 1], [-2.05, 42, 2], [-1.1, 42, 2], [-1.57, 32, 1], [-3.2, 38, 1], [.05, 38, 1]].forEach(([a, L, k], i) => { const c0 = ['#2c5a5c', '#3c7c5c', '#68a860'][k], c1 = ['#3c7c5c', '#68a860', '#b0d078'][k]; for (let q = 0; q <= 60; q++) { const u = q / 60, x = 60 + Math.cos(a) * L * u + s * u, y = 34 + Math.sin(a) * L * .62 * u + u * u * 30, w = Math.sin(Math.min(1, u * 1.1 + .05) * 3.1) * 7; for (let j = 0; j < w; j++) { g.p(x + (Math.cos(a) > 0 ? -j * .5 : j * .5), y + j, (q % 4 < 2 || j < 1) ? (j < 2 ? c1 : c0) : j < w * .5 ? c0 : 0); } } }); for (let i = 0; i < 5; i++) g.e(55 + i * 3, 38 + (i & 1) * 3, 2.4, 2.6, '#c86838', '#8a4038', '#f0a058'); }, '#24304c'));
  const PALMS = [[64, 28], [300, 14], [540, 30], [742, 18]];
  drawBg.add('playa', S => {
    S.lay(0, 0, FY, g => { skyG(g, 122, 250, 88); g.gr(0, 112, 480, 40, ['#f8a888', '#c87c94', '#6c80a8', '#4c8cac', '#58b0b8']); g.r(0, 112, 480, 1, '#ffd8a0'); for (let i = 0; i < 90; i++) { const y = 114 + rnd(i) * 36; g.r(rnd(i + 200) * 480, y, 3 + (y - 112) * .4, 1, i & 1 ? '#88b8c0' : '#5c749c'); } for (let y = 113; y < 150; y++) { const w = 10 + (y - 112) * .9; for (let x = -w; x < w; x++) if (rnd(x * 1.7 + y * 9) > .42 + Math.abs(x) / w * .4) g.p(250 + x, y, '#ffe8b0'); } }, null, { w: 480 });
    S.lay(.03, 10, 80, g => cloud(g, 71, 8, 12, 56, ['#ffc4a0', '#e08098'], 5), null, { dr: .05 });
    S.lay(.07, 30, 86, g => { // мыс: холм, городок и башни уходят в море
      for (let x = 0; x < 230; x++) { const k = (x + 60) / 290, y = 82 - Math.round(Math.sin(k * 3.14) * 34 + Math.sin(k * 14) * 3); g.r(x, y, 1, 84 - y, '#a05c8c').p(x, y, '#e08c90'); } for (let i = 0; i < 21; i++) { const x = i * 9.6, h = (9 + rnd(i) * 17) * (1 - i / 34); g.r(x, 84 - h, 8, h, ['#c87c90', '#b46888', '#d88c90'][i % 3]).r(x, 84 - h, 8, 1, '#ffb898').r(x + 6, 84 - h, 2, h, '#8c4c80'); for (let y = 86 - h; y < 82; y += 4) g.p(x + 2, y, '#ffe8a0').p(x + 4, y, rnd(i + y) > .5 ? '#ffe8a0' : '#8c4c80'); } for (const [x, h, w] of [[112, 54, 5], [123, 70, 6], [136, 72, 6], [147, 55, 5]]) spire(g, x, 84, h, w, '#7c447c', '#b86c90'); });
    S.live((cam, t) => { // блики, парусники, надувной банан вдалеке
      for (let i = 0; i < 26; i++) { const y = 115 + (i * 7) % 34, w = 8 + (y - 112) * .8; if ((t >> 3) + i & 3) R(250 + Math.sin(i * 7.7 + t * .012) * w, y, 3 + (i & 3), 1, '#fff4c8'); }
      for (let i = 0; i < 3; i++) { const x = mod(i * 210 + t * (.05 + i * .02) - cam * .1, 560) - 40, y = 112 + i * 4 + Math.round(Math.sin(t * .03 + i)), s = 1 + i * .4; R(x - 5 * s, y, 11 * s, 2, '#7a3c60'); for (let j = 0; j < 13 * s; j++) { R(x + 1, y - 1 - j, Math.max(1, 6 * s - j * .45), 1, '#fff0e0'); R(x - 1 - (4 * s - j * .3), y - 1 - j, Math.max(1, 4 * s - j * .3), 1, '#f0b0a8'); } } });
    S.live((cam, t) => birds(t, cam, 5, 40));
    S.lay(.5, 126, 40, g => { // пляж: песок, прибой, зонтики, лежаки с полотенцами
      for (let x = 0; x < 960; x++) { const y = 8 + Math.round(Math.sin(x / 960 * 31.4) * 2 + Math.sin(x / 960 * 12.57) * 2); g.r(x, y, 1, 40 - y, '#f0c090').r(x, y, 1, 2, '#fff8f0').r(x, y + 2, 1, 2, '#d0a090'); } g.di(0, 14, 960, 26, '#d89c84', (u, v) => v * .6); for (let i = 0; i < 80; i++) g.r(rnd(i) * 960, 14 + rnd(i + 50) * 22, 4, 1, '#ffdcac');
      for (let i = 0; i < 12; i++) { const x = 30 + i * 80 + rnd(i) * 20, a = MOS.mix[(i * 3) % 6]; g.r(x, 6, 2, 26, '#fff0e0').poly([[x - 17, 10], [x - 9, 2], [x + 1, -1], [x + 11, 2], [x + 19, 10]], a).poly([[x - 6, 10], [x, -1], [x + 2, -1], [x + 8, 10]], '#fff4e4').r(x - 17, 10, 36, 1, '#8a4460'); g.r(x + 14, 24, 26, 3, '#fff4e4').poly([[x + 14, 24], [x + 8, 16], [x + 11, 16], [x + 17, 24]], '#fff4e4').r(x + 18, 23, 18, 2, MOS.mix[(i * 5 + 1) % 6]).r(x + 16, 27, 2, 4, '#a87080').r(x + 36, 27, 2, 4, '#a87080'); } });
    const wv = x => 147 + Math.round(Math.sin(x / 960 * 6.283 * 8) * 5);
    S.lay(1, 0, FY, g => {
      // волнистая мозаичная скамья во всю набережную
      mosaic(g, 0, 138, 960, 32, MOS.mix, (x, y) => y >= wv(x) && y < 160, 6, 41); for (let x = 0; x < 960; x++) { const y = wv(x), k = Math.sin(x / 960 * 6.283 * 8); g.r(x, y - 3, 1, 3, '#fff4dc').p(x, y - 4, INK).p(x, y, '#c8a0a0').r(x, 158, 1, 3, INK).r(x, 159, 1, 5, '#fff0d8').r(x, 164, 1, 1, INK).r(x, 165, 1, 13, k > 0 ? '#c89c94' : '#a87c88'); } g.ton(0, 146, 960, 12, '#3a2050', .3, v => v).ton(0, 165, 960, 13, '#3a2050', .35, v => v);
      for (const [x, y] of PALMS) for (let j = y; j < FY; j++) { const b = Math.round(Math.sin((j - y) / 150 * 2) * 9), w = 7 + Math.round((j - y) / 50); g.r(x + b, j, w, 1, INK).r(x + b + 1, j, w - 2, 1, j % 6 < 2 ? '#7a4c50' : '#b07c60').r(x + b + 1, j, 2, 1, j % 6 < 2 ? '#a87058' : '#e0a878'); }
      // киоск с лимонадом
      g.r(400, 92, 78, 86, INK).r(401, 93, 76, 85, '#f4e4c8').r(401, 93, 10, 85, '#fff8e8').r(467, 93, 10, 85, '#c8a8a0').gr(408, 104, 62, 34, ['#7a4c68', '#a86470', '#d88c70']).r(404, 138, 70, 5, INK).r(404, 139, 70, 3, '#f8c878'); for (let i = 0; i < 5; i++) g.e(418 + i * 11, 134, 4, 4, INK).e(418 + i * 11, 134, 3, 3, i % 2 ? '#a8d048' : '#ffd840', i % 2 ? '#6a9838' : '#e09c30', '#fff8b0'); mosaic(g, 404, 146, 70, 30, MOS.sun, null, 6, 13); awning(g, 396, 88, 86, '#f8c040', '#fff4e4', 12);
      // вход в клуб: колонки, лиловая арка, дорожка света
      g.r(800, 40, 150, 138, INK).gr(801, 41, 148, 137, ['#3c2468', '#542c78', '#7c3c88', '#a04c88']); mosaic(g, 801, 41, 148, 137, ['#54347c', '#6c4490', '#40c0c8', '#4a2c70', '#e84c98', '#5c3884'], (x, y) => { const d = y < 120 ? Math.hypot(x - 875, y - 120) : Math.abs(x - 875); return d > 34 && d < 42; }, 5, 88); for (let y = 86; y < 178; y++) for (let x = 841; x < 910; x++) { const d = y < 120 ? Math.hypot(x - 875, y - 120) : Math.abs(x - 875); if (d < 33) g.p(x, y, d > 32 ? INK : ((x - 875) * .5 + y >> 4) & 1 ? '#e84c98' : '#b83890'); } g.lit(875, 150, 50, 60, '#ffd0f0', .5, 5);
      for (const x of [806, 916]) { for (let i = 0; i < 2; i++) { const y = 82 + i * 48; g.bx(x, y, 28, 46, '#241c38', '#544878', '#100c1c'); for (const [d, r] of [[13, 7], [32, 11]]) g.e(x + 14, y + d, r, r, '#544878').e(x + 14, y + d, r - 1.5, r - 1.5, '#181228').e(x + 14, y + d, r * .4, r * .4, '#8878b0'); } }
    }, k => { sign(k, 'ЛИМОНАД', 439, 72, { bg: '#c0603c', fr: '#ffe8b0', c: '#fff8e0' }); });
    // кроны качаются, вывеска клуба мигает, динамики бьют в такт
    S.live((cam, t) => { for (const [x, y] of PALMS) { const X = at(x, cam, 80); if (X !== null) c.drawImage(palm(Math.round(Math.sin(t * .03 + x) + 1)), Math.round(X - 57), y - 34); }
      const x = at(875, cam, 120); if (x !== null) { const s = 'НЕ СПАТЬ!', w = tr(s).length * 16, on = mod(t, 140) > 9; c.fillStyle = INK; c.fillRect(Math.round(x - w / 2 - 5), 48, w + 10, 26); c.fillStyle = on ? '#ff5aa8' : '#5a3060'; c.fillRect(Math.round(x - w / 2 - 4), 49, w + 8, 24); c.fillStyle = '#1c1030'; c.fillRect(Math.round(x - w / 2 - 2), 51, w + 4, 20); text(c, s, x, 53, on ? (t >> 5) & 1 ? '#ffe070' : '#8affe8' : '#5a3060', { align: 'center', scale: 2 }); const b = Math.max(0, 1 - mod(Sound.beat(), 1) * 3); if (b > 0) for (const q of [-55, 55]) for (const y of [114, 162]) { c.globalAlpha = b * .7; c.strokeStyle = '#ff8ad0'; c.lineWidth = 1; c.beginPath(); c.arc(x + q, y, 12 + (1 - b) * 9, 0, 7); c.stroke(); } c.globalAlpha = 1; } });
    floor(S, { c: ['#c89090', '#d8a894', '#e0b498'], ln: '#d09c8c', rows: [], curb: ['#fff0d0', '#b87c84', '#74486c', '#fff8e8'], cs: 0, spk: '#ccA08c',
      over: g => { for (let r = 0; r < 5; r++) for (let x = 0; x < 960; x++) { const y = [8, 20, 33, 47, 62][r] + Math.sin(x / 960 * 6.283 * 15 + r * 1.6) * (1.5 + r * .7); g.r(x, y, 1, 1 + (r > 1) + (r > 3), '#c89488'); } g.lit(240, 10, 200, 46, '#ffe0a0', .28, 5).lit(720, 10, 160, 40, '#ffe0a0', .2, 4).lit(875, 14, 90, 46, '#ff70c0', .35, 5); },
      front: g => { mosaic(g, 0, 77, 960, 9, MOS.sea, null, 6, 51); g.r(0, 76, 960, 1, INK).r(0, 86, 960, 1, INK); } });
  });
  drawBg.bcn = { town: getTown, SEG, far, cloth, palm, mosaic, MOS };
}
