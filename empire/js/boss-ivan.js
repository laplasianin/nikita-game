// Босс 4: Иван-Не-Иван, заказчик. Урон проходит по текущему пожеланию из облачка; открытое окно решает всё.
// Фаза 1 — опенспейс и «ПРАВКИ!», фаза 2 — обогреватели и пять свитеров, в её середине большой приём «Иван и Не-Иван», фаза 3 — крепость из пледов и шарф-кнут.
// Наружу: Boss.ivan (S — состояние боя, для ботов), BossStage.ivan, PORTRAIT.ivan.
(() => {
  const CELL = 192, OFF = [0, 3, 6, 30, 0, 0, 0, 0, 0, 12, 11, 18, 0, 0, 0, 0], FR = [], SW = [], FR1 = FR, SW1 = SW;
  const WIN2 = [52, 244, 436], WIN3 = [52, 148, 244], WINY = 37, FORTX = 292;
  let S = null, iv = null;

  // --- Лист: нарезка на кадры, свитера вяжутся по маске футболки (один раз, вне кадра) ---
  // Кадры 0–15 из art-friends.js, 16–31 из art-ivan2.js: 16 замах, 17 разгон, 18 удар, 19 возврат, 20 спорит, 21 обиделся, 22 набрал воздух, 23 чихнул, 24 летит назад, 25 лежит, 26 встаёт, 27 шатается, 28 злится, 29 кричит вверх, 30 прыжок, 31 кулаками в пол
  let sheets = 0; const cutSheet = (src, at) => { const im = new Image(); im.onload = () => { for (let i = 0; i < 16; i++) { const k = mkCanvas(CELL, CELL); k.getContext('2d').drawImage(im, -(i % 4) * CELL, -(i >> 2) * CELL); FR[at + i] = k; } sheets++; }; im.src = src; };
  const bigIm = new Image(), BIGX = { 19: 168, 20: 140, 21: 175, 22: 164, 23: 138, 27: 153 }, BIGN = Object.keys(BIGX); // крупные планы: клетка 256, рисуется как 336, пол на 318
  if (typeof IVAN_PNG !== 'undefined') { cutSheet(IVAN_PNG, 0); cutSheet(IVAN2_PNG, 16); bigIm.src = IVAN2_BIG_PNG; }
  const YARN = [['#c8343c', '#8c1c30', '#fff0dc'], ['#3a8c54', '#1f5a3c', '#ffe08a'], ['#3c62b8', '#24407c', '#e8f0ff'], ['#e0a02c', '#a0641c', '#7a3420'], ['#8a48a8', '#582a74', '#ffb0d0']];
  const knitCol = (k, X, Y, dark) => { // узор свитера k в игровых пикселях
    const [a, b, d] = YARN[k]; let m = false;
    if (k === 0) m = (Y + Math.abs((X % 8 + 8) % 8 - 4)) % 12 === 2 || (Y + Math.abs((X % 8 + 8) % 8 - 4)) % 12 === 3; else if (k === 1) m = Y % 7 < 2; else if (k === 2) m = (X + (Y % 12 > 5 ? 3 : 0)) % 6 === 0 && Y % 6 < 2 || Y % 12 === 9; else if (k === 3) m = (Math.abs(X % 10 - 5) + Math.abs(Y % 10 - 5)) === 4; else m = X % 6 < 2 || Y % 9 === 0;
    return m ? (dark ? a : d) : dark ? b : a;
  };
  const rgb = {}, toRgb = s => rgb[s] || (rgb[s] = hex(s));
  // Голова каждого кадра (числа печатает make32.py): вязка и краска не трогают лицо и очки. HEAD2: сдвиг и контур из SHAPE; 25 лежит, там овал
  const SHAPE = {a: [-54, -20, -47, -33, -28, -38, -10, -30, -4, -13, 2, -2, 1, 10, -5, 13, -6, 20, -9, 28, -20, 30, -30, 28, -36, 22, -41, 14, -49, 10, -52, -3], t: [-58, 2, -51, -12, -33, -20, -16, -14, -8, -5, 1, -1, 1, 9, 5, 18, 5, 30, -3, 34, -17, 36, -28, 34, -35, 32, -43, 28, -54, 17], 22: [54, 53, 64, 38, 81, 31, 98, 37, 109, 49, 110, 58, 117, 63, 118, 74, 113, 81, 107, 85, 82, 85, 77, 83, 69, 78, 58, 66], 27: [62, 59, 69, 44, 85, 38, 102, 45, 112, 59, 119, 76, 121, 86, 119, 95, 105, 99, 93, 97, 87, 91, 77, 87, 75, 80, 66, 72], 29: [49, 59, 58, 44, 74, 36, 94, 44, 105, 53, 112, 72, 116, 82, 111, 87, 100, 91, 81, 90, 74, 88, 64, 83, 52, 74]};
  const HEAD2 = { 0: [122, 65, 'a'], 1: [129, 72, 'a'], 2: [117, 63, 'a'], 3: [110, 68, 'a'], 4: [122, 62, 'a'], 5: [122, 62, 'a'], 6: [124, 63, 'a'], 7: [123, 61, 'a'], 8: [126, 67, 'a'], 9: [111, 70, 'a'], 10: [116, 65, 'a'], 11: [92, 69, 'a'], 12: [122, 68, 'a'], 13: [125, 80, 'a'], 14: [91, 50, 't'], 16: [105, 68, 'a'], 17: [125, 72, 'a'], 18: [134, 69, 'a'], 19: [122, 68, 'a'], 20: [127, 69, 'a'], 21: [109, 48, 't'], 23: [117, 68, 'a'], 24: [81, 77, 't'], 26: [104, 100, 'a'], 28: [136, 74, 'a'], 30: [123, 62, 'a'], 31: [130, 98, 'a'], 22: [0, 0, 22], 25: null, 27: [0, 0, 27], 29: [0, 0, 29] };
  function headMask(f, w = CELL, k = 1, dx = 0, dy = 0) {
    const m = mkCanvas(w, w), g = m.getContext('2d'), h = HEAD2[f]; g.fillStyle = '#fff'; g.setTransform(k, 0, 0, k, dx, dy); g.beginPath(); if (!h) g.ellipse(39, 158, 25, 23, 0, 0, 7); else { const P = SHAPE[h[2]]; for (let i = 0; i < P.length; i += 2) g.lineTo(h[0] + P[i], h[1] + P[i + 1]); } g.fill();
    const a = g.getImageData(0, 0, w, w).data, o = new Uint8Array(w * w); for (let i = 0; i < w * w; i++) o[i] = a[i * 4 + 3] > 127 ? 1 : 0; return o;
  }
  function knit(f, dye = 0, only = 0) { // dye — сдвиг узоров для Не-Ивана, only — связать лишь столько свитеров
    const N = CELL * CELL, H = headMask(f), src = FR[f].getContext('2d').getImageData(0, 0, CELL, CELL).data, D = new Float32Array(N).fill(999), seen = new Uint8Array(N), sh = new Uint8Array(N), skin = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const r = src[i * 4], g = src[i * 4 + 1], b = src[i * 4 + 2]; if (src[i * 4 + 3] < 128 || H[i]) continue; if (r > 150 && r - g > 34 && b > g - 24 && g > 85) sh[i] = 1; else if (r > 150 && b <= g - 24) skin[i] = 1; }
    { const m = sh.slice(); for (let y = 3; y < CELL - 3; y++) for (let x = 3; x < CELL - 3; x++) { const p = y * CELL + x; if (m[p] || src[p * 4 + 3] < 128 || src[p * 4] < 100) continue; let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) n += m[p + j * CELL + i]; if (n > 6) { sh[p] = 1; skin[p] = 0; } } } // тени футболки прорежены дизерингом
    let top = CELL, x0 = CELL, x1 = 0, y1 = 0; // мелкие розовые крапинки (губы, искры) не футболка
    for (let i = 0; i < N; i++) if (sh[i] && !seen[i]) { const st = [i], all = [i]; seen[i] = 1; while (st.length) { const p = st.pop(); for (const q of [p - 1, p + 1, p - CELL, p + CELL]) if (q >= 0 && q < N && sh[q] && !seen[q]) { seen[q] = 1; st.push(q); all.push(q); } } if (all.length < (f === 12 ? 60 : 260)) continue; for (const p of all) { D[p] = 0; const x = p % CELL, y = p / CELL | 0; top = Math.min(top, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }
    const rel = (p, q, w) => { if (D[q] + w < D[p]) D[p] = D[q] + w; };
    for (let y = 1; y < CELL - 1; y++) for (let x = 1; x < CELL - 1; x++) { const p = y * CELL + x; rel(p, p - 1, 1); rel(p, p - CELL, 1); rel(p, p - CELL - 1, 1.41); rel(p, p - CELL + 1, 1.41); }
    for (let y = CELL - 2; y > 0; y--) for (let x = CELL - 2; x > 0; x--) { const p = y * CELL + x; rel(p, p + 1, 1); rel(p, p + CELL, 1); rel(p, p + CELL + 1, 1.41); rel(p, p + CELL - 1, 1.41); }
    const cx = (x0 + x1) / 2, cy = (top + y1) / 2, out = [null], lie = f === 25;
    for (let n = 1; n <= 5; n++) {
      if (only && n !== only) continue; const k = mkCanvas(CELL, CELL), g = k.getContext('2d'), o = g.createImageData(CELL, CELL), a = o.data, R = 2 + n * 3.4;
      for (let y = Math.max(0, top - (lie ? 24 : 8)); y < 182; y++) for (let x = 0; x < CELL; x++) {
        const p = y * CELL + x, d = D[p]; if (d > R) continue; const solid = src[p * 4 + 3] >= 128 && d > 0; if (solid && H[p]) continue; if (lie ? x < x0 - 2 : solid && y < top + 7) continue; if (skin[p] && d > 6 + n * 2) continue; const rim = lie ? -99 : top - 5 + Math.max(0, Math.abs(x - cx) - 13) ** 1.25 * .42; if (y < rim) continue;
        const dark = ((x - cx) / (x1 - x0 + 2 * R) * .7 + (y - cy) / (y1 - top + 2 * R) * .9) > .2 + BAYER[(y >> 1 & 3) * 4 + (x >> 1 & 3)] * .12;
        let col = d > R - 2 || y > 180 || lie && x < x0 || (y < rim + 2 && !solid) ? INK : y < rim + 2 + n * 2 ? YARN[(((y - rim | 0) + 40 >> 1) % n + dye) % 5][0] : knitCol((n - 1 + dye) % 5, x >> 1, y >> 1, dark); const q = toRgb(col); a[p * 4] = q[0]; a[p * 4 + 1] = q[1]; a[p * 4 + 2] = q[2]; a[p * 4 + 3] = 255;
      }
      g.putImageData(o, 0, 0); out[n] = k;
    }
    return out;
  }
  const knitAll = () => { if (sheets === 2 && !SW.length) for (let f = 0; f < 32; f++) if (f !== 15) { SW[f] = knit(f); hitOf(FR[f]); } };
  // Не-Иван: тот же лист, розовая футболка перекрашена в голубую. Кадры готовятся по одному, пока Иван идёт на середину
  const FR2 = [], SW2 = [], TWIN = [2, 3, 4, 5, 6, 7, 18, 20, 21, 22, 23, 24, 27, 28, 29]; let dyed = -1, big2 = null;
  function tint(im, H) { // H — маска головы
    const w = im.width, h = im.height, k = mkCanvas(w, h), g = k.getContext('2d'); g.drawImage(im, 0, 0); const o = g.getImageData(0, 0, w, h), a = o.data, m = new Uint8Array(w * h), seen = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const r = a[i * 4], q = a[i * 4 + 1], b = a[i * 4 + 2]; if (a[i * 4 + 3] > 127 && r > 105 && r - q > 24 && b > q - 24 && q > 55 && !H[i]) m[i] = 1; }
    for (let n = 0; n < 2; n++) { const add = []; for (let i = w + 1; i < w * (h - 1) - 1; i++) if (!m[i] && a[i * 4 + 3] > 127 && a[i * 4] > a[i * 4 + 1] && a[i * 4 + 1] > 40 && !H[i] && m[i - 1] + m[i + 1] + m[i - w] + m[i + w] + m[i - w - 1] + m[i - w + 1] + m[i + w - 1] + m[i + w + 1] > 4) add.push(i); for (const i of add) m[i] = 1; } // крапинки между точками
    for (let i = 0; i < w * h; i++) if (m[i] && !seen[i]) { const st = [i], all = [i]; seen[i] = 1; while (st.length) { const p = st.pop(); for (const q of [p - 1, p + 1, p - w, p + w, p - w - 1, p - w + 1, p + w - 1, p + w + 1]) if (q >= 0 && q < w * h && m[q] && !seen[q]) { seen[q] = 1; st.push(q); all.push(q); } } if (all.length < w * h / 140) continue; for (const p of all) { const L = (a[p * 4] + a[p * 4 + 1] + a[p * 4 + 2]) / 3; a[p * 4] = L * .55; a[p * 4 + 1] = L * .92; a[p * 4 + 2] = Math.min(255, L * 1.3); } }
    g.putImageData(o, 0, 0); return k;
  }
  function dye(sw) { // один кадр за шаг; true — всё готово
    if (dyed !== sw) { dyed = sw; SW2.length = 0; } for (const f of TWIN) { if (!FR2[f]) { hitOf(FR2[f] = tint(FR[f], headMask(f))); return false; } if (sw && !SW2[f]) { SW2[f] = knit(f, 2, sw); return false; } }
    if (!big2 && bigIm.naturalWidth) { const k = mkCanvas(256, 256); k.getContext('2d').drawImage(bigIm, -(BIGN.indexOf('23') % 3) * 256, -256); big2 = tint(k, headMask(23, 256, 256 / 168, (138 - 192) * 256 / 336, (318 - 364) * 256 / 336)); return false; } return true;
  }
  function drawIvan(f, x, y, face, white, scale = .5, sw = 0, sy = 1, alt = 0) { const FR = alt ? FR2 : FR1, SW = alt ? SW2 : SW1; if (!FR[f]) return; const ax = 96 - (OFF[f] || 0); if (sy !== 1) { c.save(); c.translate(0, Math.round(y)); c.scale(1, sy); y = 0; } drawSpr(FR[f], x, y, ax, 182, face, white, scale); if (sw > 0 && SW[f]) drawSpr(SW[f][sw], x, y, ax, 182, face, white, scale); if (sy !== 1) c.restore(); }
  function drawBig(f, x, y, face, s, sw = 0, alt = 0) { if (!bigIm.naturalWidth) return drawIvan(f, x, y, face, false, s); const i = BIGN.indexOf('' + f); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.translate(Math.round(x), Math.round(y)); c.scale(face * s / 2, s / 2); if (alt && big2) c.drawImage(big2, -BIGX[f], -318, 336, 336); else c.drawImage(bigIm, i % 3 * 256, (i / 3 | 0) * 256, 256, 256, -BIGX[f], -318, 336, 336); c.restore(); const k = (alt ? SW2 : SW)[f]; if (sw && k && k[sw]) drawSpr(k[sw], x, y, 96, 182, face, false, s); }
  PORTRAIT.ivan = (x, y, t) => { const f = [0, 2, 0, 3][(t >> 6) & 3]; if (FR[f]) c.drawImage(FR[f], [66, 61, 66, 54][(t >> 6) & 3], 31, 56, 56, x, y, 48, 48); };

  // --- Мелкий арт ---
  const memo = fn => { let v; return () => v || (v = fn()); };
  const sweaterCv = [0, 1, 2, 3, 4].map(k => memo(() => spr(34, 28, g => { for (let y = 2; y < 27; y++) for (let x = 1; x < 33; x++) { const body = x > 8 && x < 25, sl = y < 20 && y > 3 && (x <= 8 ? x > 8 - y * .9 && y > 9 - x : x > 24 && 33 - x > 8 - y * .9 && y > x - 24); if ((body && !(y < 5 && x > 13 && x < 20)) || sl) g.p(x, y, knitCol(k, x, y, x > 20 || y > 22)); } }, INK)));
  const folderCv = memo(() => spr(20, 16, g => { g.r(1, 3, 17, 12, '#e8b84a').r(1, 1, 7, 3, '#e8b84a').r(2, 5, 15, 9, '#f8d878').r(4, 4, 12, 2, '#ffffff').r(5, 8, 9, 3, '#d83a4a'); }, INK));
  const planeCv = memo(() => spr(20, 11, g => { g.poly([[0, 1], [19, 5], [5, 7]], '#ffffff').poly([[3, 6], [19, 5], [6, 10]], '#b8c4dc').l(2, 2, 18, 5, '#8a96b4'); }, INK));
  const PLAID = [['#c83848', '#7c1c34', '#ffd86a'], ['#3a6cb0', '#223e74', '#f0f4ff'], ['#4a9860', '#24583c', '#ffc8d8'], ['#8a4ca4', '#522a6c', '#ffe08a'], ['#e08a38', '#a0501e', '#fff0dc']];
  const plaid = (k, x, y) => { const [a, b, d] = PLAID[k % 5], u = x % 14, v = y % 14; return u === 10 || v === 10 ? d : u < 5 && v < 5 ? b : (u < 5 || v < 5) ? ((x + y) & 1 ? b : a) : a; };
  // Крепость: передняя стена из стопок пледов, обогревателей и подушек; за ней шатёр на швабрах
  const FW = 196, FH = 140, wallL = j => Math.round(6 + 10 * Math.sin(j / FH * 3.1) + (1 - j / FH) * 30);
  const fortFront = memo(() => {
    const k = spr(FW, FH, g => {
      for (let i = 0; i < 9; i++) { const y0 = FH - 14 * (i + 1), l = wallL(y0 + 7) + (i & 1 ? 5 : 0); for (let y = y0; y < y0 + 14; y++) for (let x = l; x < FW; x++) { const e = y - y0, r = e < 2 ? 3 - e : e > 11 ? e - 10 : 0; if (x < l + r) continue; g.p(x, y, e === 13 ? INK : x < l + r + 1 ? INK : plaid(i + (x > 104 + (i % 3) * 14 ? 2 : 0), x + i * 5, e < 2 ? 10 - e * 10 + i : y)); } for (let x = l + 4; x < FW; x += 6) g.p(x, y0 + 12, '#fff0dc'); }
      for (let i = 0; i < 6; i++) { const x = 38 + i * 27, y = 12 + (i & 1) * 3; g.e(x, y, 15, 10, ['#fff4e4', '#ffd0dc', '#c8e4ff'][i % 3], ['#d8c0b0', '#d890a8', '#88a8d0'][i % 3], '#ffffff'); g.p(x, y, INK); }
    }, INK), x = k.getContext('2d'); if (typeof Prop !== 'undefined') for (const [hx, hy] of [[40, 104], [150, 104], [96, 60]]) x.drawImage(Prop.get('heater', 1), hx, hy);
    x.fillStyle = INK; x.fillRect(82, 98, 64, 22); x.fillStyle = '#c89858'; x.fillRect(84, 100, 60, 18); x.fillStyle = '#8c5c30'; x.fillRect(84, 116, 60, 2); return k; });
  const fortBack = memo(() => spr(190, 130, g => {
    for (const [x, t] of [[14, 30], [94, 4], [176, 22]]) g.r(x, t, 4, 130 - t, '#b88850').r(x, t, 1, 130 - t, '#e8c088');
    for (let x = 16; x < 178; x++) { const a = x < 96 ? 30 + (6 - 30) * (x - 16) / 80 + Math.sin((x - 16) / 80 * 3.14) * 12 : 6 + (24 - 6) * (x - 96) / 82 + Math.sin((x - 96) / 82 * 3.14) * 12, b = a + 46 + Math.sin(x * .35) * 3; for (let y = Math.round(a); y < b; y++) g.p(x, y, y > b - 3 ? '#fff0dc' : plaid(x < 96 ? 1 : 3, x, y)); }
    for (let i = 0; i < 15; i++) g.r(18 + i * 11, 100 + (i % 3) * 3, 9, 30, PLAID[i % 5][1]);
  }, INK));

  // Облачко пожелания: текст, цвет и значок. Кэш по ключу и языку
  const WISH = {
    left: ['БЕЙ СЛЕВА', '#2a78c8', 'Встань слева от Ивана и бей'], right: ['НЕТ, СПРАВА', '#c85a1e', 'Встань справа от Ивана и бей'],
    jump: ['ТОЛЬКО В ПРЫЖКЕ', '#3a9a4a', 'Бей в прыжке: {b}, потом {a}'], gtr: ['ТОЛЬКО ГИТАРОЙ', '#a83a8a', 'Гитара: 4-й удар серии. Или {b}, вниз и {a}'],
    none: ['ВООБЩЕ НЕ ТРОГАЙ', '#c82a3a', 'Не бей! Подожди, он сам раскроется'], thr: ['БРОСЬ В МЕНЯ ЧТО-НИБУДЬ', '#8a6a1a', 'Подбери предмет ({a}) и брось. Или отбей самолётик'],
    win: ['ТОЛЬКО НЕ ОКНО!', '#1a8a9a', 'Подойди к окну у стены и бей по ручке: {a}'], cold: ['ЗАКРОЙ ОКНО!', '#1a6ac8', 'Он мёрзнет! Бей как хочешь'],
    open: ['ПОЧЕМУ НИКТО НЕ ТРОГАЕТ?', '#d0386a', 'Раскрылся! Бей как хочешь'], fort: ['ТОЛЬКО НЕ ВСЕ ОКНА СРАЗУ!', '#1a8a9a', 'Открой все три окна, пока он не закрыл шарфом'], chg: ['ХОТЯ НЕТ...', '#7a6a8a', ''],
  };
  const ICON = { left: ['...x....', '..xx....', '.xxxxxxx', 'xxxxxxxx', '.xxxxxxx', '..xx....', '...x....'], jump: ['...xx...', '..xxxx..', '.xxxxxx.', 'xxxxxxxx', '..xxxx..', '..xxxx..', '..xxxx..'], gtr: ['......xx', '.....xx.', '....x...', '.xxx....', 'xx.xx...', 'xxxxx...', '.xxx....'], none: ['.xxxxxx.', 'xx....xx', 'x.x....x', 'x..x...x', 'x...x..x', 'x....x.x', 'xx....xx', '.xxxxxx.'], thr: ['...xx...', '...xx...', '..xxxx..', '..x..x..', '..x..x..', '..xxxx..', '..xxxx..'], win: ['xxxxxxxx', 'x..xx..x', 'x..xx..x', 'xxxxxxxx', 'x..xx..x', 'x..xx..x', 'xxxxxxxx'], chg: ['..xxx...', '.x...x..', '.....x..', '....x...', '...x....', '........', '...x....'], cold: ['x..x..x.', '.x.x.x..', '..xxx...', 'xxxxxxx.', '..xxx...', '.x.x.x..', 'x..x..x.'] };
  ICON.right = ICON.left.map(r => [...r].reverse().join('')); ICON.open = ICON.jump.slice().reverse(); ICON.fort = ICON.win;
  const clouds = {};
  function cloudCv(id) {
    const key = lang + id; if (clouds[key]) return clouds[key]; const [s, col] = WISH[id], ls = wrap(s, id === 'fort' ? 9 : 14), tw = Math.max(...ls.map(q => q.length)) * 8, w = tw + 44, h = ls.length * 10 + 22;
    const k = spr(w, h + 10, g => { for (let x = 12; x < w - 10; x += 11) { g.e(x, 9, 9, 7, '#ffffff'); g.e(x, h - 9, 9, 7, '#ffffff', '#d4dcf0'); } g.e(9, h / 2, 8, h / 2 - 5, '#ffffff'); g.e(w - 10, h / 2, 8, h / 2 - 5, '#ffffff', '#d4dcf0'); g.r(9, 8, w - 18, h - 16, '#ffffff'); g.e(w / 2, h + 1, 5, 3, '#ffffff', '#d4dcf0'); g.e(w / 2 + 3, h + 6, 2.5, 2, '#ffffff'); }, INK);
    const x = k.getContext('2d'); x.fillStyle = col; ICON[id].forEach((r, j) => [...r].forEach((q, i) => { if (q === 'x') x.fillRect(10 + i * 2, h / 2 - 8 + j * 2, 2, 2); })); ls.forEach((l, i) => text(x, l, 31, Math.round(h / 2 - ls.length * 5 + i * 10 + 1), col)); return clouds[key] = k;
  }

  // --- Частицы ---
  const PAPER = ['#ffffff', '#e8ecf8', '#fff0c8'];
  function papers(x, z, y, n, vx = 0) { for (let i = 0; i < n; i++) fx((X, Y, k, f) => { const w = 3 + Math.abs(Math.sin(f.t * .2 + f.s)) * 6; c.fillStyle = INK; c.fillRect(Math.round(X - w / 2) - 1, Math.round(Y) - 1, Math.round(w) + 2, 7); c.fillStyle = PAPER[f.s % 3 | 0]; c.fillRect(Math.round(X - w / 2), Math.round(Y), Math.round(w), 5); }, x, y, z, 40 + ri(0, 40), { vx: vx + (rng() - .5) * 3.4, vy: 1.4 - rng() * 1.8, s: rng() * 9 }); }
  const flyImg = (im, x, y, z, vx, vy, life = 80) => fx((X, Y, k, f) => { c.save(); c.translate(Math.round(X), Math.round(Y)); c.rotate(Math.floor(f.t / 4) * .5 * Math.sign(vx || 1)); c.drawImage(im, -im.width >> 1, -im.height >> 1); c.restore(); }, x, y, z, life, { vx, vy });
  const wool = (x, z, y, n) => { for (let i = 0; i < n; i++) fx((X, Y, k, f) => { c.fillStyle = f.col; c.fillRect(Math.round(X), Math.round(Y), 3, 3); }, x, y, z, 20 + ri(0, 14), { vx: (rng() - .5) * 3, vy: rng() * 2 - .4, col: pick(PLAID)[0] }); };
  const talkUp = (s, n = 110) => { S.sp = { s, n: Math.max(n, 30 + 4 * tr(s).length) }; }; // успеть прочесть
  const set = (st, o) => { iv.st = st; iv.t = 0; iv.seen = {}; iv.vx = iv.vz = 0; if (o) Object.assign(iv, o); };
  const amp = () => W.mods.solo > 1 ? 1.5 : 1; // «Усилитель»
  const near2 = () => hero(iv.x, iv.z), D3 = a => a[W.diff], openN = () => S.wins.filter(w => w.open).length;

  // --- Пожелания ---
  const CHAT = ['Я точно знаю! Что-то другое!', 'А почему перестали?', 'Сделайте ярче. Но спокойнее', 'Мне нравится. Переделайте', 'Как у всех, но уникально', 'Это срочно. Начнём в марте', 'Покажу племяннику. Он рисует', 'Душновато, конечно...'];
  const COLD = { freeze: 1, aah: 1, sneeze: 1, run: 1, close: 1 }, BUSY = { card: 1, dress: 1, build: 1, blown: 1, fin: 1, duo: 1 };
  function setWish(w) { S.prev = S.w; S.grace = 24; S.w = w; S.wt = S.wm = w === 'none' ? 250 : w === 'win' ? 420 : 340; S.touched = false; S.cl = 12; S.tipT = 60; if (w === 'thr') stock(2); }
  function nextWish() {
    if (S.teach.length) return setWish(S.teach.shift());
    if (S.phase === 1 && S.sw && S.w !== 'win') return setWish('win');
    if (S.w === 'left' && rng() < .7) return setWish('right');
    setWish(pick(['left', 'right', 'jump', 'gtr', 'none', 'thr'].filter(q => q !== S.w && q !== S.old))); S.old = S.prev;
  }
  const throwables = () => W.items.filter(i => ['bottle', 'crate'].includes(i.name)).length + W.heroes.filter(h => h.carry).length;
  function stock(n) { for (let i = throwables(); i < n; i++) { const h = near2(), x = clamp(h.x + (i ? -1 : 1) * ri(46, 90), 30, S.fort ? 250 : 450); item(rng() < .35 ? 'crate' : 'bottle', x, ri(26, 60), 90); } }
  function fits(w, h) {
    const s = h.src && h.src.team === 'h' ? h.src : null, melee = h.type === 'melee', side = melee && s ? s.x - iv.x : -(h.dir || 1);
    return w === 'left' ? side <= 0 : w === 'right' ? side >= 0 : w === 'jump' ? melee && s && (s.y > 0 || s.mv === 'slam' || s.mv === 'air') : w === 'gtr' ? melee && s && ['swing', 'upper', 'smash', 'slam'].includes(s.mv) : w === 'thr' ? h.type === 'shot' || h.type === 'body' : w === 'open' || w === 'cold';
  }
  function onHit(h, e) {
    if (S.duo) return duoHit(h, 0);
    if (S.solo) { S.solo = false; S.pain = 24; return; }
    if (S.fort) { // в домике его достаёт только брошенное, и то когда высунулся
      if (h.shot && S.peek > .5) { h.dmg = Math.min(14, h.dmg); S.pain = 30; S.act = null; S.gap = 60; talkUp('Ай! Кто бросил?!', 80); return; }
      if (h.shot) h.shot.dead = true; wool(FORTX + 10, h.src ? h.src.z : 40, 30, 8); Sound.sfx.boing(); if (!(S.sayT > 0)) { talkUp('Я в домике!', 80); S.sayT = 150; } return false;
    }
    if (COLD[e.st] || e.st === 'open' || e.st === 'bump') { h.dmg *= S.sw && COLD[e.st] ? .7 : 1.1; S.pain = 10; S.good = 10; wool(e.x, e.z, 40, 2); return; }
    const w = S.w, ok = fits(w, h) || (S.grace > 0 && fits(S.prev, h));
    if (ok) { h.dmg *= ({ jump: 1.6, gtr: 1.5, thr: 1.5 }[w] || 1) * [1, .55, .45, .4, .35, .3][S.sw]; S.good = 12; S.pain = 10; S.stag += h.dmg; if (e.st === 'wind' && S.stag > 40 && S.stagT <= 0) { S.stag = 0; S.stagT = 200; set('stag'); S.flip = -(h.dir || 1); e.vx = (h.dir || 1) * 3; Sound.sfx.hurt(); } if (S.sw) wool(e.x, e.z, 40, 5); else if (rng() < .3) fx(pick(['ВОТ!', 'ТОЧНО!', 'ДА! НЕТ. ДА!']), e.x, 50, e.z, 40, { txt: '#a8e85c' }); return; }
    h.dmg *= .15; S.bad = 14; h.stop = 2; Sound.sfx.boing(); if (S.sw) wool(e.x, e.z, 40, 4);
    if (w === 'none') { S.touched = true; if (e.st === 'walk' || e.st === 'rest') { attack('counter'); talkUp('Просил же не трогать!', 80); } return; }
    if (w === 'gtr' && h.type === 'melee') return; // первые удары серии — подготовка, не ворчит
    if (!(S.sayT > 0)) { S.sayT = 170; talkUp(w === 'win' ? 'Этот был любимый! Или тот' : 'Слева было до правок!', 90); if (h.src && h.src.team === 'h' && w === 'left' && !S.bash) { S.bash = 1; sayUp(h.src, L0('Я и бью слева!|I AM hitting from the left!|¡Si ya pego por la izquierda!'), 90); }; }
  }

  // --- Атаки в рукопашной: замах всегда не короче 30 кадров, полоса удара видна на полу ---
  const ATK = { punch: { f: [8, 9], w: 38, d: 34, box: [0, 52], dmg: 9, kb: 2.2, stun: 20, lunge: 2.4 }, kick: { f: [10, 11], w: 44, d: 42, box: [0, 60], dmg: 11, kb: 4, up: 3.2, lunge: 1.6 }, counter: { f: [8, 9], w: 36, d: 38, box: [0, 58], dmg: 13, kb: 4, up: 3.2, lunge: 5 } };
  function attack(a) { const h = near2(); set('wind', { atk: a }); iv.face = Math.sign(h.x - iv.x) || iv.face; fx('!', iv.x + iv.face * 26, 66, iv.z, 26, { txt: '#ff3a4a' }); }
  const windT = () => Math.max(30, Math.round(ATK[iv.atk].w * D3([1.35, 1, .85])));
  function shout(s, n) { banner(s, n || 60, '#ffd84a'); Sound.sfx.boo(); shake(4); }
  function clerks(n) { const K = ['auditor', 'lawyer', 'bum']; for (let i = 0; i < n; i++) { const side = (S.clerkN++ & 1) ? 1 : -1, e = foe(K[S.clerkN % 3], ri(0, 2), side > 0 ? VW + 24 + i * 16 : -24 - i * 16, ri(8, 62), { folder: true, bark: 0, reflects: false }); e.hp = e.max = 20; e.face = -side; e.step = clerkStep; e.draw = clerkDraw; } }
  function clerkStep(e) {
    if (e.bye) { e.t++; e.inv = 2; e.vx = e.bye * 2.6; e.vz = 0; e.face = e.bye; e.walk += 2.6; if (e.x < -30 || e.x > VW + 30) e.gone = true; return; }
    if (e.st !== 'walk' || !e.folder) { if (e.folder && ['hurt', 'fall', 'dizzy', 'grabbed', 'dance'].includes(e.st)) { e.folder = false; papers(e.x, e.z, 44, 8); Sound.sfx.pop(); fx('ПРАВКА ОТКЛОНЕНА', e.x, 60, e.z, 50, { txt: '#a8e85c' }); } return stepFoe(e); }
    e.t++; if (e.inv > 0) e.inv--; const dx = iv.x - e.x, dz = iv.z - e.z, d = Math.hypot(dx, dz) || 1, sp = D3([.62, .78, .95]); e.vx = dx / d * sp; e.vz = dz / d * sp; e.face = Math.sign(dx) || 1; e.walk += sp;
    if (d < 20 && !BUSY[iv.st]) { heal(iv, Math.round(iv.max * .035)); iv.hp = Math.min(iv.hp, iv.max * (3 - S.phase) / 3); Sound.sfx.charm(); fx('УЧТЕНО!', iv.x, 50, iv.z, 50, { txt: '#ff7a5a' }); papers(iv.x, iv.z, 50, 4); e.folder = false; e.bye = -Math.sign(dx) || 1; e.part = true; }
  }
  function clerkDraw(e, x, y) { if (e.bye) { const s = e.st; e.st = 'walk'; drawFoe(e, x, y); e.st = s; } else drawFoe(e, x, y); if (e.folder) { const b = (e.walk >> 3) & 1; c.drawImage(folderCv(), x + e.face * 9 - 10, y - 34 + b); if (W.t & 16) text(c, '+', x, y - 62, '#ff5a6a', { align: 'center', line: INK }); } }
  const clerksOut = () => { for (const e of W.ents) if (e.team === 'e' && e !== iv && !e.heater && !e.gone) { if (e.step === clerkStep) { for (const h of W.heroes) if (h.hold === e) h.hold = null; e.folder = false; e.st = 'walk'; e.y = 0; e.vy = 0; e.dying = false; e.hp = Math.max(1, e.hp); e.bye = e.x < 240 ? -1 : 1; e.part = true; } else e.gone = true; } };
  function stamp(x, z, warn) { zone({ x, z, rx: 24, rz: 11, warn, act: 5, after: 12, dmg: 10, up: 3, onFire: () => { Sound.sfx.slam(); shake(3); papers(x, z, 10, 4); }, draw: (q, X, Y, k) => { if (k <= 1) { c.globalAlpha = .4; c.fillStyle = '#ff3a4a'; ell(X, Y, 24, 11); c.globalAlpha = .7; ell(X, Y, 24 * k, 11 * k); c.globalAlpha = 1; } const im = folderCv(), y = k < 1 ? Y - (1 - k) * 230 - 8 : Y - 8; c.drawImage(im, X - 20, Math.round(y - 24), 40, 32); if (k >= 1) text(c, 'СРОЧНО', X, Y - 36, '#ff5a6a', { align: 'center', line: INK }); } }); }

  // --- Обогреватели ---
  function heater(x, z, fallH = 160) {
    const e = addEnt({ kind: 'heater', heater: true, part: true, fixed: true, heavy: true, noStagger: true, hp: D3([22, 30, 38]), x, z, y: fallH, w: 15, ht: 32, st: 'drop', cd: 90,
      step(q) { q.t++; if (q.st === 'drop') { q.y = Math.max(0, q.y - 5); if (!q.y) { q.st = 'on'; q.t = 0; shake(4); Sound.sfx.clank(); puff(q.x, q.z, 0, 5); } return; } if (q.pain > 0) q.pain--; if (--q.cd <= 0 && !BUSY[iv.st]) { q.cd = D3([330, 260, 200]); q.hot = 90; Sound.sfx.fire(); q.zone = zone({ x: q.x, z: q.z, rx: 52, rz: 20, warn: 58, act: 34, dmg: 8, up: 2.6, kb: 3, col: '#ff7a1a', draw: drawHeat }); } if (q.hot > 0) q.hot--; },
      draw(q, X, Y) { const im = Prop.get('heater', q.hot > 0 ? 1 : 0), j = q.hot > 32 ? (W.t & 2) - 1 : 0; if (q.flash > 2) c.drawImage(hitOf(im), X - 18, Y - 31); else c.drawImage(im, X - 18 + j, Y - 31); if (q.hp < q.max) bar(X - 12, Y - 40, 24, 2, q.hp / q.max, '#ffb02a'); },
      onSolo(q) { hurt(q, { dmg: 40 * amp(), stop: 0, heavy: true }); },
      onDead(q) { q.gone = true; if (q.zone) q.zone.dead = true; Sound.sfx.crash2(); Sound.sfx.boing(); shake(5); puff(q.x, q.z, 6, 8); flyImg(Prop.get('heater', 0), q.x, 20, q.z, 2.4, 4, 40); fx('ОСТЫЛ!', q.x, 50, q.z, 50, { txt: '#8ae0ff' }); if (rng() < D3([1, .6, .35])) item('pickle', q.x, clamp(q.z + 6, 4, 64), 14); S.heatT = 620; return false; } });
    return e;
  }
  function drawHeat(q, x, y, k) { const on = k > 1; c.fillStyle = on ? '#ffb03a' : '#ff5a1a'; c.globalAlpha = on ? .55 : .2 + .14 * Math.sin(q.t * .4); ell(x, y, q.rx, q.rz); if (!on) { c.globalAlpha = .4; ell(x, y, q.rx * k, q.rz * k); } c.globalAlpha = on ? .8 : .5; for (let i = 0; i < 9; i++) { const a = rnd(i + q.x) * 2 - 1, h = (q.t * (on ? 2 : 1) + i * 17) % 40; c.fillStyle = i & 1 ? '#ffe08a' : '#ff8a2a'; c.fillRect(Math.round(x + a * q.rx * .85 + Math.sin(h * .3 + i) * 3), Math.round(y - h), 2, on ? 7 : 4); } c.globalAlpha = 1; }

  // --- Окна ---
  const mkWins = (xs, tape) => xs.map(x => ({ x, open: false, tape, lock: 0, hit: 0, at: 0 }));
  // После каждого падения в домике одно окно уже распахнуто: ветер помогает
  const fortWins = () => { const l = mkWins(WIN3, D3([1, 1, 2])); l.slice(0, Math.min(2, W.arenaFalls)).forEach(w => { w.open = true; w.at = W.t; w.tape = 0; }); return l; };
  const canOpen = w => !w.open && w.lock <= 0;
  function stepWins() {
    for (const w of S.wins) { if (w.lock > 0) w.lock--; if (w.hit > 0) w.hit--; }
    if (S.phase === 0 || BUSY[iv.st] || S.storm) return;
    for (const h of W.heroes) if (live(h) && h.st === 'mv' && h.t === 4 && h.z < 13) { const w = S.wins.filter(q => Math.abs(q.x - h.x) < 34).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; if (!w) continue;
      if (w.open) { if (S.arm && S.arm.w === w && S.arm.p > .1) { S.arm.p = Math.max(0, S.arm.p - .3); Sound.sfx.clank(); wool(w.x, 1, 80, 8); fx('НЕ ЗАКРОЕШЬ!', w.x, 74, 2, 40, { txt: '#8ae0ff' }); w.hit = 8; } continue; }
      w.hit = 10; if (w.lock > 0) { Sound.sfx.dead(); fx('ЗАКЛЕЕНО', w.x, 74, 2, 40, { txt: '#ffd84a' }); continue; }
      if (w.tape > 0) { w.tape--; Sound.sfx.tape(); papers(w.x, 1, 90, 3); hitstop(3); continue; } openWin(w); }
  }
  function openWin(w) {
    w.open = true; w.at = W.t; W.ban = null; hitstop(6); shake(7); Sound.sfx.slam(); Sound.sfx.dash(); flash('#d8f4ff', 8); papers(w.x, 6, 70, 14, w.x < 240 ? 2 : -2);
    if (S.phase === 1) { if (S.sw > 0) { S.sw--; flyImg(sweaterCv[S.sw](), iv.x, 60, iv.z, iv.x < w.x ? -3.2 : 3.2, 2.6, 90); Sound.sfx.charm(); fx(S.sw ? 'СВИТЕРОВ: ' + S.sw : 'СВИТЕРА КОНЧИЛИСЬ!', iv.x, 50, iv.z, 70, { txt: '#8ae0ff' }); } for (const z of W.zones) if (z.roll) z.dead = true; set('freeze'); S.fell = 0; talkUp(pick(['Вот. Уже горло', 'Мне же надует!', 'Температура! Тридцать шесть и шесть!']), 100); }
    else if (openN() === 3) storm(); else { talkUp(openN() === 1 ? 'Апчхи! Вот! Я же говорил!' : 'Только не третье!', 110); if (!S.arm) S.arm = { w, p: 0 }; if (openN() === 1) S.bless = 42; }
  }
  function closeWin(w, tape, lock) { w.open = false; w.tape = tape; w.lock = lock; w.hit = 12; shake(4); Sound.sfx.slam(); Sound.sfx.tape(); }

  // --- Шаг Ивана ---
  const goTo = (x, z, sp) => { const dx = x - iv.x, dz = z - iv.z; iv.vx = clamp(dx * .1, -sp, sp); iv.vz = clamp(dz * .1, -sp * .7, sp * .7); iv.walk += Math.abs(iv.vx) + Math.abs(iv.vz); if (Math.abs(dx) > 2) iv.face = Math.sign(dx); return Math.abs(dx) < 5 && Math.abs(dz) < 4; };
  function sneezeCone() { const f = iv.face, hit = new Set(), T = D3([62, 50, 42]); [[44, 26, 12], [92, 32, 19], [146, 36, 27]].forEach(([d, rx, rz], i) => zone({ x: iv.x + f * d, z: iv.z, rx, rz, warn: T, act: 8, dmg: 12, kb: 6, up: 3.6, h: 60, cone: 1, onHit: e => { if (hit.has(e.id)) return false; hit.add(e.id); }, draw: i ? () => {} : drawCone(f) })); return T; }
  const drawCone = f => (q, x, y, k) => { const x0 = x - f * 34; for (let i = 0; i < 40; i++) { const h = 7 + i * .62, X = x0 + f * i * 4.2, on = k > 1; c.globalAlpha = on ? .7 : i / 40 < k ? .5 : .22 + .08 * Math.sin(q.t * .4); c.fillStyle = on ? (i + W.t & 3 ? '#c8f4ff' : '#ffffff') : '#ff3a4a'; c.fillRect(Math.round(X), Math.round(y - h), 5, Math.round(h * 2)); } c.globalAlpha = 1; };
  function choose(h) {
    const d = Math.abs(h.x - iv.x), dz = Math.abs(h.z - iv.z); if (iv.cd > 0) return false;
    if (S.w === 'none' && !S.touched) return false;
    if (S.phase === 0 && S.editT <= 0 && foes().length < 3) { S.editT = D3([1000, 820, 680]); set('edits'); return true; }
    if (d < 64 && dz < 9) { attack(rng() < .55 ? 'punch' : 'kick'); return true; }
    if (iv.t > 70) { const r = rng(); if (S.phase === 1 && S.sw > 1 && r < .55) { set('rollW'); iv.face = Math.sign(h.x - iv.x) || 1; S.rollZ = h.z; return true; } if (d > 100 && r < .75) { set('planes'); iv.face = Math.sign(h.x - iv.x) || 1; return true; } if (r > .5) { set('stamps'); return true; } iv.t = 30; }
    return false;
  }
  function stepIvan(e) {
    e.t++; const h = near2(); if (e.cd > 0) e.cd--;
    switch (e.st) {
      case 'card': case 'duo': case 'dress': case 'build': case 'blown': case 'fin': case 'fort': break; // ведёт B.step
      case 'walk': {
        if (!live(h)) { e.vx = e.vz = 0; break; } e.face = Math.sign(h.x - e.x) || e.face;
        if (S.w === 'none' && !S.touched) { e.vx = near(e.vx, 0, .1); e.vz = near(e.vz, 0, .1); break; }
        if (S.stag > 46 && S.stagT <= 0) { S.stag = 0; S.stagT = 260; set('stag'); S.flip = Math.sign(h.x - e.x) || 1; e.vx = (Math.sign(e.x - h.x) || 1) * 3; Sound.sfx.hurt(); break; }
        if (choose(h)) break; const sp = D3([.8, 1.05, 1.3]) * (S.sw > 2 ? .8 : 1), tx = clamp(h.x + (Math.sign(e.x - h.x) || 1) * 44, 66, 414), tz = clamp(h.z, 3, 66); goTo(tx, tz, sp); e.face = Math.sign(h.x - e.x) || e.face; break;
      }
      case 'stag': e.vx = near(e.vx, 0, .12); if (e.t > 34) { set('walk'); e.cd = 20; } break;
      case 'wind': { const T = windT(); if (e.t < T * .5) e.vz = clamp((h.z - e.z) * .08, -.6, .6); else e.vz = 0; if (e.t >= T) { const A = ATK[e.atk]; e.st = 'hit'; e.t = 0; e.seen = {}; e.vz = 0; e.vx = e.face * A.lunge; Sound.sfx.throw(); if (rng() < .4) talkUp(e.atk === 'kick' ? 'И кондиционер тоже!' : 'Я же просил закрыть!', 70); } break; }
      case 'hit': { const A = ATK[e.atk]; e.vx = near(e.vx, 0, .16); if (e.t < 9) strike(e, { y: [0, 60], dz: 9, stop: 6, ...A }); if (e.t > A.d) { if (e.atk === 'punch' && rng() < D3([0, .15, .35])) attack('kick'); else { const c0 = e.atk === 'counter'; set('walk'); e.cd = D3([110, 78, 52]); if (c0 && S.wt > 90) S.wt = 90; } } break; }
      case 'edits': if (e.t === 1) { banner('ПРАВКИ!', 70, '#ffd84a', 40, e.x > 240 ? 90 : 390); Sound.sfx.boo(); shake(4); talkUp('Правка мелкая: всё заново', 110); } if (e.t === 34) clerks(D3([2, 3, 3])); if (e.t > 62) { set('walk'); e.cd = 50; } break;
      case 'planes': if (e.t === 1) { fx('!', e.x + e.face * 26, 66, e.z, 26, { txt: '#ff3a4a' }); talkUp('ТЗ отправил! Ловите!', 80); } if (e.t >= 42 && (e.t - 42) % 13 === 0) { const i = (e.t - 42) / 13, n = D3([2, 3, 4]); if (i < n) { Sound.sfx.throw(); shot({ x: e.x + e.face * 26, z: clamp(h.z + (i - (n - 1) / 2) * 13, 2, 68), y: 27, vx: e.face * D3([2.6, 3.2, 3.8]), dmg: 7, r: 8, kb: 1.4, stun: 14, plane: 1, draw: (s, x, y) => { c.save(); c.translate(Math.round(x), Math.round(y + Math.sin(s.t * .2) * 2)); c.scale(Math.sign(s.vx) || 1, 1); c.drawImage(planeCv(), -10, -5); c.restore(); } }); } else { set('walk'); e.cd = 40; } } break;
      case 'stamps': if (e.t === 1) talkUp('Это всё срочно!', 90); if (e.t % 16 === 4 && e.t < 16 * D3([3, 4, 5])) { const q = pick(W.heroes.filter(live)) || h; stamp(clamp(q.x + q.vx * 20 + ri(-12, 12), 16, 464), clamp(q.z + ri(-8, 8), 4, 66), D3([68, 54, 46])); } if (e.t > 84) { set('walk'); e.cd = 45; } break;
      case 'open': if (e.t > 150) { set('walk'); e.cd = 40; nextWish(); } break;
      // Клубок: в свитерах он круглый и катится по линии
      case 'rollW': e.vz = clamp((S.rollZ - e.z) * .1, -1.4, 1.4); if (e.t === 1) { Sound.sfx.charm(); talkUp('Я укатился в отпуск!', 80); } if (e.t > D3([62, 50, 44])) { set('roll'); Sound.sfx.dash(); } break;
      case 'roll': e.vx = e.face * D3([3.6, 4.4, 5.2]); e.ang = (e.ang || 0) + e.vx * .05; if (e.t % 5 === 0) puff(e.x - e.face * 16, e.z, 0, 1); for (const q of W.heroes) if (live(q) && !e.seen[q.id] && Math.abs(q.x - e.x) < 26 && Math.abs(q.z - e.z) < 11 && q.y < 28) { e.seen[q.id] = 1; hurt(q, { dmg: 12, src: e, dir: e.face, kb: 3.6, up: 3.6, stop: 7, heavy: true, type: 'melee' }); } if ((e.x > 440 && e.face > 0) || (e.x < 40 && e.face < 0)) { set('bump'); e.vx = -e.face * 1.6; shake(9); Sound.sfx.slam(); wool(e.x, e.z, 40, 14); } break;
      case 'bump': e.vx = near(e.vx, 0, .06); if (e.t > 84) { set('walk'); e.cd = 40; } break;
      // Сквозняк: мёрзнет → чихает → бежит закрывать
      case 'freeze': if (e.t === 1) e.vx = 0; if (e.t > D3([150, 120, 95])) { set('aah'); e.face = Math.sign(h.x - e.x) || e.face; S.coneT = sneezeCone(); talkUp('А... А-а... А-А-А...', 60); } break;
      case 'aah': if (e.t >= S.coneT) { set('sneeze'); shake(9); Sound.sfx.boo(); Sound.sfx.dash(); fx('АПЧХИ!', e.x + e.face * 50, 80, e.z, 44, { txt: '#8ae0ff' }); papers(e.x + e.face * 40, e.z, 40, 10, e.face * 4); e.vx = -e.face * 2.4; } break;
      case 'sneeze': e.vx = near(e.vx, 0, .1); if (e.t > 46) { if (S.phase === 2) { if (S.expo <= 0 && !S.again) startBuild(true); else { set('freeze'); S.fell = 0; } } else { set('run'); talkUp('Я же просил закрыть!', 90); } } break;
      case 'run': { const w = S.wins.filter(q => q.open).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0]; if (!w) { set('walk'); e.cd = 40; nextWish(); break; } if (S.pain > 6) { e.vx *= .5; e.vz *= .5; break; } if (goTo(w.x, 6, D3([1.9, 2.4, 2.9]))) { set('close'); S.cw = w; } break; }
      case 'close': if (e.t === 20) closeWin(S.cw, 0, D3([200, 300, 380])); if (e.t > 34) set('run'); break;
    }
  }

  // --- Фазы ---
  function startDress() { knitAll(); S.phase = 1; S.mess = Math.max(S.mess, 1); clerksOut(); W.shots = []; W.zones = []; set('dress'); iv.inv = 9; talkUp('Но я точно знаю, что меня продует!', 150); shout('ЧТО-ТО ДУЕТ!', 80); Sound.sfx.power && Sound.sfx.power(); S.wins = mkWins(WIN2, 0); }
  function startBuild(again) { S.phase = 2; if (again) S.again = 1; S.storm = 0; W.shots = []; W.zones = []; for (const e of W.ents) if (e.heater) { e.gone = true; puff(e.x, e.z, 6, 5); } clerksOut(); set('build', { again }); iv.inv = 9; S.arm = null; for (const w of S.wins) if (w.open) closeWin(w, 0, 0); talkUp(again ? 'Так. Строим заново. Но иначе' : 'Всё, я в домик!', 120); }
  function armed() { S.teach = ['win']; set('walk'); iv.cd = 60; nextWish(); S.heatT = 620; }
  function fortUp() { set('fort'); Object.assign(iv, { x: 396, z: 36, y: 0, w: 98, dz: 40, ht: 150, fixed: true, noShadow: true, inv: 0 }); S.fort = true; S.gap = 40; S.sw = 5; if (S.again === 1) { S.again = 2; S.fall = 300; } }
  // Второй домик недолговечен: Иван чихает внутри, и стены разлетаются сами
  function fortFall() { const n = --S.fall; if (n === 170) talkUp('Тут надёжно. Лишь бы не чих...', 90); if (n === 60) talkUp('А... А-а... А-А-А...', 60); if (n < 60) { S.peekTo = 1; if (n % 6 === 0) shake(2); } if (n <= 0) { for (const w of S.wins) w.open = true; Sound.sfx.boo(); fx('АПЧХИ!', 330, 80, 34, 50, { txt: '#8ae0ff' }); storm(); } }
  function storm() { S.storm = 1; S.mess = 3; S.fort = false; S.arm = null; S.act = null; S.sweep = null; W.zones = []; W.shots = W.shots.filter(s => s.team === 'h'); banner('УРАГАН!', 90, '#8ae0ff'); Sound.sfx.crystal(); Sound.sfx.stomp(); flash('#ffffff', 14); hitstop(14); shake(16); slowmo(30);
    for (let i = 0; i < 26; i++) flyImg(i % 5 === 0 ? Prop.get('heater', 0) : i % 3 === 0 ? sweaterCv[i % 5]() : Prop.get('blanket'), FORTX + 20 + rng() * 170, 20 + rng() * 100, 20 + rng() * 40, -1.5 - rng() * 5, 1 + rng() * 3.4, 60 + ri(0, 50)); papers(380, 40, 80, 40, -3);
    Object.assign(iv, { x: 396, z: 34, y: 60, vy: 2, w: 14, ht: 76, dz: 3, fixed: false, noShadow: false }); set('blown'); iv.vx = -1.6; S.sw = 0; S.expo = D3([560, 440, 370]); talkUp('Ремонт! Я как раз хотел! Наверное', 110); }

  function stepFort() { // бой из крепости: кнут по линии, метла по полу, подушки
    const h = near2(), hot = openN(); if (!S.arm && !W.ban && W.t % 480 === 200) banner('БЕЙ ПО ОКНАМ!', 100, '#8ae0ff', 62, 134); if (S.pain > 0) { S.peekTo = 1; }
    if (S.arm) { S.arm.p += 1 / D3([1000, 800, 560]); if (!W.ban && W.t % 600 === 300) banner('БЕЙ ПО ОКНАМ!', 100, '#8ae0ff', 62, 134); if (S.arm.p >= 1) { closeWin(S.arm.w, 1, 0); talkUp('Закрыто! Не трогайте!', 90); const o = S.wins.filter(w => w.open).sort((a, b) => a.at - b.at)[0]; S.arm = o ? { w: o, p: 0 } : null; } }
    // Не понял про окна — не беда: сквозняк рано или поздно распахнёт их сам
    S.gust = (S.gust || 0) + 1; if (S.gust > Math.max(500, 1700 - 450 * W.arenaFalls) && S.gust % 420 === 0) { const w = S.wins.find(q => !q.open); if (w) { w.lock = 0; w.tape = 0; openWin(w); if (S.storm) return; } }
    if (S.sweep) { const q = S.sweep; q.t++; if (q.t > q.warn) { q.z += q.dir * D3([.95, 1.2, 1.45]); if (q.t % 4 === 0) puff(40 + rng() * 220, q.z, 0, 1); for (const p of W.heroes) if (live(p) && !q.done.has(p.id) && Math.abs(p.z - q.z) < 5 && p.y < 9) { q.done.add(p.id); hurt(p, { dmg: 10, dir: -1, kb: 2, up: 3.4, stop: 5, type: 'zone' }); } if (q.z < -6 || q.z > 76) { S.sweep = null; S.gap = D3([100, 66, 46]); } } return; }
    if (S.act) { const a = S.act; a.t++; S.peekTo = 1; if (a.k === 'whip') { if (a.t === 1 || (a.n > 1 && a.t === 26)) { const z = clamp(h.z, 3, 67), T = D3([66, 50, 42]); zone({ x: 145, z, rx: 156, rz: 6, rect: true, warn: T, act: 7, after: 14, dmg: 12, kb: 3, up: 3, whip: 1, draw: drawWhipLine, onFire: () => { Sound.sfx.slam(); shake(5); for (let i = 0; i < 6; i++) puff(20 + i * 46, z, 0, 1); } }); Sound.sfx.charm(); } if (a.t > 100) end(); }
      else if (a.k === 'pillow') { if (a.t % 22 === 8 && a.t < 22 * D3([2, 3, 4])) { const T = 58, tx = clamp(h.x + h.vx * 22 + ri(-14, 14), 14, 280), tz = clamp(h.z + ri(-8, 8), 3, 67); zone({ x: tx, z: tz, rx: 22, rz: 10, warn: T, act: 4, dmg: 9, up: 2.6 }); shot({ x: 350, z: tz, y: 120, vx: (tx - 350) / T, g: .16, vy: .16 * T / 2 - 120 / T, dmg: 0, r: 0, reflect: false, life: 90, spin: 1, draw: (s, x, y) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(Math.floor(s.t / 4) * .6); c.drawImage(Prop.get('blanket'), -22, -12); c.restore(); }, onLand: s => { wool(s.x, s.z, 6, 10); Sound.sfx.land(); } }); Sound.sfx.throw(); } if (a.t > 110) end(); }
      return; }
    S.peekTo = hot ? 1 : (W.t % 260 < 110 ? 1 : 0); if (--S.gap <= 0 && live(h)) { const r = S.actN++ % 4; if (r === 1 || r === 3 && hot) { S.sweep = { z: h.z > 35 ? -4 : 74, dir: h.z > 35 ? 1 : -1, t: 0, warn: D3([74, 58, 50]), done: new Set() }; talkUp('Заодно приберусь!', 80); Sound.sfx.boing(); } else S.act = { k: r === 2 ? 'pillow' : 'whip', t: 0, n: W.diff + (hot ? 1 : 0) }; }
    if (W.t % 420 === 0) stock(1);
  }
  const end = () => { S.act = null; S.gap = D3([90, 56, 36]); };
  function drawWhipLine(q, x, y, k) { if (k > 1) return; c.globalAlpha = .2 + .14 * Math.sin(q.t * .5); c.fillStyle = '#ff3a4a'; c.fillRect(0, y - 6, 300, 12); c.globalAlpha = .55; c.fillRect(300 - Math.round(300 * k), y - 6, Math.round(300 * k), 12); c.globalAlpha = 1; }

  // --- Большой приём «ИВАН И НЕ-ИВАН» ---
  // Иван раздваивается, оба спорят и открыты. Набил обоих, пока ругаются (полоски злости) — подрались, вылетел один оглушённый. Не успел — помирились и чихают хором, спасает только стол.
  // S.duo = { ph, t, a: [злость Ивана, Не-Ивана], need, hit, sp, desk }. ph: walk → doubt → fork → quar → fight → daze | peace → inhale → boom → after
  const LINES = [[0, 'Бей его!', 20, 21], [1, 'Не бей!', 20, 2], [0, 'Я Иван!', 3, 21], [1, 'И я! Или нет...', 2, 3], [0, 'Голосуем!', 29, 21], [1, 'Один против!', 3, 2]]; // кто, что, поза говорящего, поза второго; третья пара только на лёгкой сложности: там больше времени
  const readT = s => Math.ceil(60 + 3.6 * tr(s).length), DX = 280, DZ = 34, DESK = { x: 84, z: 44 }; let nv = null;
  const hides = h => Math.abs(h.x - DESK.x) < 46 && h.z < DESK.z - 2, floorHp = () => Math.floor(iv.max / 3) + 1;
  const duoSay = (i, s, n) => { S.duo.sp = { i, s, n: n || readT(s) }; }, duoTo = ph => { S.duo.ph = ph; S.duo.t = 0; };
  function duoReady() { // не поверх чужих сцен: подмога, соло, крупная надпись, его собственный приём
    if (S.phase !== 1 || S.duoN || iv.y > 0 || W.over || W.ban || W.as && W.as.id || W.t < (W.soloEnd || 0) || !W.heroes.some(live) || W.heroes.some(h => live(h) && h.st === 'solo')) return false;
    const low = iv.hp <= iv.max * .44 + 1; return iv.st === 'walk' && (iv.hp <= iv.max * .52 || S.p1T > 2700) || low && ['freeze', 'run', 'stag', 'open', 'bump'].includes(iv.st);
  }
  function startDuo() {
    S.duoN = 1; W.shots = []; W.zones = []; clerksOut(); for (const e of W.ents) if (e.heater) { e.gone = true; puff(e.x, e.z, 6, 5); } S.sp = null; W.stage.noAssist = true; set('duo'); iv.inv = 9; S.duo = { ph: 'walk', t: 0, a: [0, 0], need: D3([24, 30, 40]), hit: [0, 0], seen: [0, 0], line: 0, sp: null, desk: null, tip: 0 };
  }
  function endDuo() { if (nv) nv.gone = true; nv = null; S.duo = null; W.stage.noAssist = false; S.heatT = 200; S.windTo = 0; set(openN() ? 'run' : 'walk'); iv.cd = 70; if (!openN()) nextWish(); }
  function duoHit(h, i) {
    const d = S.duo, e = i ? nv : iv; if (d.ph === 'daze') { h.dmg *= 1.1; S.pain = 10; wool(e.x, e.z, 40, 2); return; } if (d.ph !== 'quar' || S.solo) return S.solo ? undefined : false;
    const was = d.a[i]; d.a[i] = Math.min(d.need, was + h.dmg); d.hit[i] = 10; d.seen[i] = 1; h.dmg *= S.sw ? .6 : .8; if (S.sw) wool(e.x, e.z, 40, 3);
    if (was < d.need && d.a[i] >= d.need) { fx('ЗАКИПЕЛ!', e.x, -14, e.z, 70, { txt: '#ff7a5a' }); Sound.sfx.fire(); puff(e.x, e.z, 60, 5); }
    if (i) iv.hp = Math.max(floorHp(), iv.hp - Math.round(h.dmg * W.mods.dmg)); // здоровье общее
  }
  const duoSolo = () => { const d = S.duo; if (d.ph === 'quar') for (const i of [0, 1]) { d.a[i] = Math.min(d.need, d.a[i] + 24); d.hit[i] = 24; d.seen[i] = 1; } };
  function stepDuo() {
    const d = S.duo, t = ++d.t; iv.vx = iv.vz = 0; iv.inv = d.ph === 'quar' || d.ph === 'daze' ? 0 : 2; iv.hp = Math.max(iv.hp, floorHp()); for (const i of [0, 1]) if (d.hit[i] > 0) d.hit[i]--; if (S.pain > 0) S.pain--; if (d.sp && --d.sp.n <= 0) d.sp = null; if (d.tip > 0) d.tip++; if (nv) { nv.hp = nv.max; nv.inv = d.ph === 'quar' ? 0 : 2; }
    if (d.desk) { const q = d.desk; if (q.y > 0) { q.y = Math.max(0, q.y - 7); if (!q.y) { shake(5); Sound.sfx.crash2(); puff(DESK.x, DESK.z, 0, 8); } } if (q.go) { q.x -= 5; if (q.x < -80) d.desk = null; } }
    if (d.ph === 'walk') { const ready = dye(S.sw); if ((goTo(DX, DZ, 4.4) || t > 80) && ready) { iv.vx = iv.vz = 0; duoTo('doubt'); Sound.sfx.charm(); } return; }
    if (d.ph === 'doubt') { if (t % 10 === 0) Sound.sfx.tick(); if (t > 44) { duoTo('fork'); d.title = frame; iv.x = DX; iv.z = DZ; hitstop(88); shake(12); flash('#ffffff', 12); Sound.sfx.slam(); Sound.sfx.stomp();
      nv = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, fixed: true, hp: 9999, x: DX, z: DZ, w: 14, ht: 76, dz: 3, face: -1, st: 'duo', step() {}, draw: (e, x, y) => drawDuo(e, x, y, 1), onHit: h => duoHit(h, 1), onSolo() {}, onDead: () => false }); d.desk = { x: DESK.x, y: 190 }; } return; }
    if (d.ph === 'fork') { if (t === 1) { Sound.sfx.pop(); Sound.sfx.crystal(); flash('#ffffff', 8, .6); shake(8); puff(DX, DZ, 30, 12); fx('ring', DX, 0, DZ, 18); } const k = Math.min(1, t / 30), q = 1 - (1 - k) * (1 - k); iv.x = DX - 52 * q; nv.x = DX + 52 * q; iv.y = nv.y = Math.sin(k * Math.PI) * 22; iv.vy = nv.vy = 0; iv.face = 1; nv.face = -1; if (t === 30) { Sound.sfx.land(); shake(3); puff(iv.x, DZ, 0, 5); puff(nv.x, DZ, 0, 5); } if (t > 38) { iv.y = nv.y = 0; duoTo('quar'); d.tip = 1; } return; }
    if (d.ph === 'quar') {
      if (d.a[0] >= d.need && d.a[1] >= d.need) { d.sp = null; duoTo('fight'); d.tip = 0; if (d.desk) d.desk.go = 1; Sound.sfx.boo(); return; }
      if (!d.sp) { const l = LINES[d.line]; if (!l || d.line > (W.diff ? 3 : 5)) { duoTo('peace'); d.tip = 0; duoSay(0, 'Договорились!'); Sound.sfx.charm(); return; } d.line++; duoSay(l[0], l[1]); Sound.sfx[l[0] ? 'boing' : 'throw'](); } return;
    }
    if (d.ph === 'fight') { const k = Math.min(1, t / 14); iv.x = lerp(DX - 52, DX - 12, k); nv.x = lerp(DX + 52, DX + 12, k); if (t === 14) { shake(8); Sound.sfx.slam(); duoSay(0, 'Ты не я!'); } if (t === 14 + readT('Ты не я!')) duoSay(1, 'Сам ты не я!'); if (t > 14 && t % 13 === 0) { Sound.sfx[['land', 'boing', 'clank', 'land'][t / 13 & 3]](); shake(3); if (t % 26 === 0) papers(DX, DZ, 40, 4); }
      if (t > 14 + readT('Ты не я!') + readT('Сам ты не я!')) { duoTo('daze'); nv.gone = true; nv = null; d.sp = null; S.mess = Math.max(S.mess, 2); iv.x = DX; d.dir = hero(DX, DZ).x > DX ? -1 : 1; iv.face = -d.dir; hitstop(10); shake(14); flash('#ffffff', 10); Sound.sfx.crash2(); Sound.sfx.stomp(); puff(DX, DZ, 10, 12); for (let i = 0; i < S.sw; i++) flyImg(sweaterCv[(i * 2) % 5](), DX, 50, DZ, (i & 1 ? 1 : -1) * (1.6 + i * .6), 3 + i * .4, 90); S.sw = 0; } return; }
    if (d.ph === 'daze') { if (t < 30) { iv.x = clamp(iv.x + d.dir * 3, 70, 410); iv.y = Math.sin(t / 30 * Math.PI) * 34; iv.vy = 0; } else iv.y = 0; if (t === 30) { shake(8); Sound.sfx.slam(); puff(iv.x, iv.z, 0, 8); } if (t === 130) duoSay(0, 'Я победил! Или проиграл...'); if (t > 330) endDuo(); return; }
    if (d.ph === 'peace') { const k = clamp(t / 60, 0, 1); iv.x = lerp(DX - 52, DX + 34, k); nv.x = lerp(DX + 52, DX + 112, k); iv.walk = nv.walk = t * 1.6; iv.face = nv.face = 1; if (k === 1) { iv.face = 1; nv.face = -1; } if (!d.sp) { duoTo('inhale'); iv.face = nv.face = -1; d.T = D3([300, 220, 190]); d.tip = 1; Sound.sfx.power(); } return; }
    if (d.ph === 'inhale') { S.windTo = .5; if (t % 60 === 1 && t < d.T - 30) { Sound.sfx.charm(); shake(2); } if (t >= d.T) { duoTo('boom'); d.tip = 0; d.sp = null; Sound.sfx.boo(); Sound.sfx.slam(); Sound.sfx.stomp(); Sound.sfx.crash2(); flash('#ffffff', 14); shake(18); S.windTo = 1;
      d.safe = new Set(); for (const h of W.heroes) if (live(h)) { if (hides(h) && !['fall', 'down'].includes(h.st)) d.safe.add(h.id); if (h.hold) { h.hold.st = 'walk'; h.hold = null; } h.st = 'script'; h.t = 0; h.pose = 122; h.vx = h.vz = h.vy = 0; h.y = 0; } } return; }
    if (d.ph === 'boom') { if (W.t % 4 === 0) shake(6); for (const h of W.heroes) if (live(h)) h.inv = 2; if (t > 56) { duoTo('after'); S.mess = Math.max(S.mess, 2); papers(300, 30, 60, 40, -6);
      for (const h of W.heroes) if (live(h) && !d.safe.has(h.id)) { h.st = 'walk'; h.inv = 0; hurt(h, { dmg: Math.min(22, Math.max(1, h.hp * .45)), dir: -1, kb: 7.5, up: 6, stop: 4, heavy: true, type: 'zone' }); } } return; }
    if (d.ph === 'after') { S.windTo = t < 70 ? 1 : 0; if (t < 26) { iv.x += 1.4; nv.x -= 1.6; } if (t === 14 && d.desk) { flyImg(deskCv(), DESK.x, 24, DESK.z, -4, 4.4, 70); d.desk = null; Sound.sfx.dash(); }
      if (t === 26) { nv.gone = true; nv = null; puff(iv.x, iv.z, 20, 10); Sound.sfx.pop(); shake(4); } if (t === 30) for (const h of W.heroes) if (live(h) && d.safe.has(h.id)) { h.st = 'walk'; h.t = 0; h.inv = 20; } if (t === 40) { const h = W.heroes.find(q => live(q) && d.safe.has(q.id)); if (h) sayUp(h, L0('Будьте здоровы!|Bless you!|¡Salud!'), 90); } if (t > 26) { iv.inv = 0; } if (t > 84) endDuo(); }
  }
  // Кадр каждого из двоих
  function drawDuo(e, x, y, i) {
    const d = S.duo; if (!d) return; const t = d.t, sw = S.sw, wh = e.flash > 2, P = (f, dx = 0, dy = 0, face = e.face, sy = 1) => drawIvan(f, x + dx, y - dy, face, wh, .5, sw, sy, i), wk = 4 + (Math.floor(iv.walk / 13) & 3);
    if (d.ph === 'walk') return P(wk); if (d.ph === 'doubt') { const s = Math.sin(t * .5) * t / 5; c.globalAlpha = .55; drawIvan(27, x + s, y, 1, false, .5, sw, 1, 1); drawIvan(27, x - s, y, -1, false, .5, sw); c.globalAlpha = 1; return P(27); }
    if (d.ph === 'fork') return P(t < 30 ? 29 : 27, 0, 0, e.face, t > 29 && t < 35 ? .95 : 1);
    if (d.ph === 'quar') {
      const l = LINES[Math.max(0, d.line - 1)], me = d.sp && d.sp.i === i, full = d.a[i] >= d.need, q = (t + i * 9) % 30, jab = me && q < 8 ? e.face * 3 : 0; if (d.hit[i] > 0) P(27, -e.face * Math.min(4, d.hit[i])); else if (full) P(t % 60 < 44 ? 28 : 29); else P(me ? (l[2] === 20 && q > 20 ? 3 : l[2]) : (t % 90 < 60 ? l[3] : 21), jab, me && q < 10 ? hop(q / 10, 3) : 0);
      const X = x - 21, Y = y - 88, k = d.a[i] / d.need; c.fillStyle = INK; c.fillRect(X - 2, Y - 2, 46, 8); c.fillStyle = '#5a3040'; c.fillRect(X, Y, 42, 4); c.fillStyle = full ? (t & 8 ? '#ffd84a' : '#ff3a4a') : '#ff5a3a'; c.fillRect(X, Y, Math.round(42 * k), 4); return;
    }
    if (d.ph === 'fight') { if (t < 14) return P(18); if (i) return; return drawBrawl(DX, y, t); }
    if (d.ph === 'daze') { const f = t < 30 ? 24 : t < 120 ? 25 : t < 170 ? 26 : 27; P(f, f === 27 ? Math.round(Math.sin(t * .12) * 2) : 0); if (t > 30) for (let j = 0; j < 4; j++) { const a = W.t * .1 + j * 1.57, hx = f === 25 ? -e.face * 32 : f === 26 ? -e.face * 9 : 0, hy = f === 25 ? 28 : f === 26 ? 62 : 78; propAt('star', x + hx + Math.cos(a) * 16, y - hy + Math.sin(a) * 4, j); } return; }
    if (d.ph === 'peace') return t < 60 ? P(wk) : P(i ? 2 : 3); if (d.ph === 'inhale') { const left = d.T - t; return P(t < 14 ? 21 : 22, left < 40 ? (W.t & 2) - 1 : 0, t > 14 ? hop((t + i * 6) % 60 / 60, 3) : 0, -1); }
    if (d.ph === 'boom') return P(23, 0, 6); if (d.ph === 'after') return t < 26 ? P(i ? 24 : 23, 0, hop(t / 26, 12)) : P(27);
  }
  // Облако пыли: из него торчат кулаки, ноги и головы
  function drawBrawl(x, y, t) {
    const j = t >> 2, cy = y - 34; for (let i = 0; i < 4; i++) { const a = rnd(j * 3 + i) * 6.28, r = 16 + rnd(j + i * 7) * 16; drawIvan([18, 24, 28, 20][(j + i) & 3], x + Math.cos(a) * r, y - 4 + Math.sin(a) * r * .5, i & 1 ? 1 : -1, false, .5, 0, 1, i & 1); }
    const B = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + t * .03, r = 1 + rnd(j + i) * .16; B.push([x + Math.cos(a) * 46 * r, cy + Math.sin(a) * 27 * r, 15 + rnd(i + j * 2) * 6]); } B.push([x, cy, 34], [x - 20, cy + 4, 24], [x + 20, cy + 2, 24]);
    c.fillStyle = INK; for (const [X, Y, R] of B) ell(X, Y, R + 1.5, R * .85 + 1.5); c.fillStyle = '#b8a898'; for (const [X, Y, R] of B) ell(X, Y, R, R * .85); c.fillStyle = '#e8dccc'; for (const [X, Y, R] of B) ell(X - 2, Y - 3, R * .8, R * .62);
    for (let i = 0; i < 3; i++) { const a = rnd((t >> 3) * 5 + i) * 6.28, X = x + Math.cos(a) * 40, Y = cy + Math.sin(a) * 22; drawIvan([18, 20, 28][((t >> 3) + i) % 3], X, Y + 40, Math.cos(a) > 0 ? 1 : -1, false, .34, 0, 1, ((t >> 3) + i) & 1); propAt('star', x + Math.cos(a + 2) * 58, cy + Math.sin(a + 2) * 36, i); }
  }
  const deskCv = memo(() => spr(96, 62, g => {
    g.r(2, 22, 92, 6, '#c8b498').r(2, 22, 92, 2, '#f0dcb8').r(2, 27, 92, 1, '#8c7c70').r(6, 28, 84, 27, '#7484a0').r(6, 28, 84, 2, '#50607c').r(9, 32, 78, 20, '#98a8c0').r(9, 50, 78, 2, '#5c6c8a').r(8, 55, 5, 6, '#3a3440').r(83, 55, 5, 6, '#3a3440');
    g.r(14, 4, 30, 18, '#2c3040').r(16, 6, 26, 13, '#8ad8c0').r(18, 8, 14, 2, '#ffffff').r(18, 12, 18, 2, '#4a9888').r(26, 20, 6, 3, '#2c3040'); g.r(66, 14, 12, 9, '#c8643c').r(66, 14, 12, 2, '#e89060').e(72, 9, 9, 6, '#4aa05a', '#2c7040', '#7ad080').r(50, 19, 11, 3, '#ffffff').r(51, 17, 11, 2, '#d4dcf0');
  }, INK));
  function drawDesk() { // стол и подсветка укрытия
    const d = S.duo, q = d.desk; if (!q) return; const y = FLOOR + DESK.z - q.y, im = deskCv(), sh = d.ph === 'boom' || d.ph === 'after' ? (W.t & 2) - 1 : 0; c.drawImage(im, Math.round(q.x - im.width / 2) + sh, Math.round(y - im.height + 1));
  }
  function duoFloor() { // пол до чиха краснеет весь, кроме места за столом
    const d = S.duo; if (d.desk && !d.desk.go) shadowAt(d.desk.x, DESK.z - 2, 46); if (d.ph !== 'inhale') return; const k = d.t / d.T, p = Math.sin(d.t * .16), x0 = VW - VW * k; c.fillStyle = '#ff3a4a'; c.globalAlpha = .16 + .05 * p; c.fillRect(-9, FLOOR, 498, DEPTH); c.globalAlpha = .3; c.fillRect(x0, FLOOR, VW - x0 + 9, DEPTH); c.globalAlpha = 1;
    c.fillStyle = '#2a8a4a'; c.fillRect(DESK.x - 48, FLOOR + 2, 96, DESK.z - 4); c.fillStyle = '#7aff9a'; c.globalAlpha = .6 + .3 * p; c.fillRect(DESK.x - 46, FLOOR + 4, 92, DESK.z - 8); c.globalAlpha = 1;
  }
  function duoFront() {
    const d = S.duo, all = W.heroes.filter(live).every(hides); if (d.sp) { const e = d.sp.i && nv ? nv : iv; bubble(e.x, FLOOR + e.z - e.y - (d.ph === 'fight' ? 84 : d.ph === 'daze' ? 90 : 94), d.sp.s, 4); }
    if (d.ph === 'inhale') { const n = d.t < d.T * .4 ? 0 : d.t < d.T * .75 ? 1 : 2; text(c, ['А...', 'А-А...', 'А-А-А...'][n], DX + 73, 98 - n * 4, '#fff4dc', { align: 'center', scale: 2 + n * .5, line: INK, wave: d.t * .15 });
      const b = Math.abs(Math.sin(d.t * .1)) * 8; if (!all) { text(c, 'СЮДА!', DESK.x, 104 - b, '#7aff9a', { align: 'center', scale: 2, line: INK }); for (const [q, col] of [[2, INK], [0, '#7aff9a']]) { c.fillStyle = col; const Y = Math.round(124 - b); c.fillRect(DESK.x - 5 - q, Y - q, 10 + q * 2, 10 + q); for (let i = 0; i < 12 + q; i += 2) c.fillRect(DESK.x - 12 - q + i, Y + 8 + i, 24 + q * 2 - i * 2, 2); } } }
    const s = d.ph === 'quar' ? (d.tip > 150 && d.seen[0] && d.seen[1] ? '' : 'ПОКА РУГАЮТСЯ, БЕЙ ОБОИХ') : d.ph === 'inhale' && !(all && d.tip > 90) ? 'ПРЯЧЬСЯ ЗА СТОЛ!' : ''; if (s) text(c, s, 240, 46, '#ffd84a', { align: 'center', scale: 2, line: INK });
  }
  function duoHud() { // название на весь экран и крупный план чиха
    const d = S.duo, t = frame - d.title; if (d.title && t < 92) { const k = Math.min(1, t / 7), h = 62 * k * (t > 82 ? (92 - t) / 10 : 1); c.save(); c.beginPath(); c.rect(0, 135 - h, VW, h * 2); c.clip(); rays(t * 2, '#7a2a4a', '#2a6a9a'); c.restore(); c.fillStyle = INK; c.fillRect(0, 135 - h - 3, VW, 3); c.fillRect(0, 135 + h, VW, 3); if (t > 5 && t < 84) { let s = t < 11 ? 5 : 4; while (s > 2 && Type.width(c, tr('ИВАН И НЕ-ИВАН'), s) > 460) s -= .5; text(c, 'ИВАН И НЕ-ИВАН', 240, 135 - s * 4, '#fff4dc', { align: 'center', scale: s, line: INK }); } }
    if (d.ph === 'boom') { const b = d.t, j = Math.round(Math.sin(b * 2.3) * Math.max(0, 9 - b / 8)); rays(b * 6, '#e8f8ff', '#8ad4f4'); drawBig(23, 300 - j, 326 + j, -1, 1.7, S.sw, 1); drawBig(23, 420 + j, 350 - j, -1, 2, S.sw);
      for (let i = 0; i < 60; i++) { const v = 5 + rnd(i) * 9, x = 236 - ((b * v + rnd(i + 7) * 330) % 330), y = 150 + (rnd(i + 90) - .5) * (40 + (236 - x) * 1.1), w = 6 + Math.abs(Math.sin(b * .2 + i)) * 12; c.fillStyle = INK; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, 12); c.fillStyle = PAPER[i % 3]; c.fillRect(Math.round(x), Math.round(y), Math.round(w), 10); }
      text(c, 'АПЧХИ!', 150 - j, 30 + j, '#ff3a6a', { align: 'center', scale: b < 6 ? 7 : 6, line: INK }); c.fillStyle = INK; c.fillRect(0, 0, VW, 16); c.fillRect(0, 254, VW, 16); }
  }

  // --- Следы боя в офисе: только картинка, под бойцами и красными зонами. 1 — после первой части, 2 — после ссоры, 3 — после урагана ---
  const boardCv = memo(() => spr(62, 50, g => { g.r(1, 1, 60, 44, '#8a94a8').r(4, 4, 54, 38, '#f4f6fa').r(4, 38, 54, 4, '#d0d8e4').r(8, 45, 46, 4, '#6a7488'); g.l(9, 32, 20, 20, '#3a6cb0').l(20, 20, 30, 26, '#3a6cb0').l(30, 26, 44, 10, '#3a6cb0'); g.l(34, 14, 52, 34, '#d83a4a').l(52, 14, 34, 34, '#d83a4a').r(9, 9, 16, 2, '#8a96b4').r(9, 13, 11, 2, '#8a96b4'); }, INK));
  const jugCv = memo(() => spr(34, 18, g => { g.r(8, 2, 22, 14, '#5ab0e0').r(8, 2, 22, 4, '#a8e0ff').r(13, 2, 2, 14, '#3a88c0').r(22, 2, 2, 14, '#3a88c0').r(2, 6, 7, 6, '#3a88c0').r(1, 6, 2, 6, '#e8f4ff'); }, INK));
  const crackAt = (x, y, s) => { c.fillStyle = '#23202e'; for (const [a, n] of [[.2, 9], [1.5, 6], [2.9, 9], [4.1, 5], [5.3, 7]]) { let X = x, Y = y; for (let i = 0; i < n; i++) { X += Math.cos(a + (rnd(i + x + a) - .5) * 1.6) * 4 * s; Y += Math.sin(a + (rnd(i + x + a) - .5) * 1.6) * 1.8 * s; c.fillRect(Math.round(X), Math.round(Y), 4 * s, 1 + (i < 3)); } } };
  const sheetsAt = (x, y, n, w) => { for (let i = 0; i < n; i++) { const X = Math.round(x + (rnd(i + x) - .5) * w), Y = Math.round(y + (rnd(i + 40 + x) - .5) * 26); c.fillStyle = '#4a4c60'; c.fillRect(X, Y + 1, 10, 4); c.fillStyle = PAPER[i % 3]; c.fillRect(X, Y, 9, 4); c.fillStyle = '#a8b0c8'; c.fillRect(X + 2, Y + 1, 5, 1); } };
  const tiltAt = (im, x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(im, -im.width >> 1, -im.height >> 1); c.restore(); };
  function drawMess() {
    const m = S.mess; if (!m) return; crackAt(196, 214, 1); sheetsAt(330, 222, 6, 90); sheetsAt(120, 200, 4, 70); tiltAt(boardCv(), 162, 150, -.24);
    if (m > 1) { crackAt(290, 206, 1.7); sheetsAt(230, 226, 9, 260); c.fillStyle = 'rgba(120,200,240,.45)'; ell(226, 192, 26, 6); ell(244, 195, 15, 4); c.drawImage(jugCv(), 202, 176);
      c.save(); c.translate(318, 40); c.rotate(.3); for (let i = 0; i < 11; i++) { const X = Math.round(Math.sin(i * 1.7) * 2); c.fillStyle = INK; c.fillRect(X - 1, i * 7 - 1, 58, 6); c.fillStyle = i & 1 ? '#e8dcc4' : '#f8f0dc'; c.fillRect(X, i * 7, 56, 4); } c.fillStyle = '#8a7c68'; c.fillRect(10, -4, 1, 84); c.fillRect(45, -4, 1, 84); c.restore(); }
    if (m > 2) { crackAt(388, 220, 1.4); tiltAt(sweaterCv[1](), 330, 204, .5); tiltAt(Prop.get('blanket'), 420, 210, -.2); tiltAt(sweaterCv[3](), 92, 226, -.7); }
  }

  // --- Финал ---
  function finale() { S.fin = 1; S.fort = false; S.storm = 1; S.arm = S.act = S.sweep = null; W.zones = []; W.shots = []; W.items = W.items.filter(i => i.name === 'coin'); clerksOut(); iv.hp = 1; set('fin'); iv.inv = 9999; iv.y = 0; S.sp = null; for (const w of S.wins) w.open = true; for (const h of W.heroes) if (live(h)) { h.hold = null; h.carry = null; h.st = 'script'; h.t = 0; h.pose = 122; h.vx = h.vz = 0; h.y = 0; h.vy = 0; h.inv = 0; h.hp = Math.max(h.hp, 1); h.face = Math.sign(iv.x - h.x) || 1; } slowmo(40); hitstop(16); flash('#ffffff', 14); shake(12); }
  function stepFin() {
    const t = S.fin++; S.windTo = 1; for (const h of W.heroes) if (live(h)) { h.st = 'script'; h.inv = 0; }
    if (t === 20) talkUp('А...', 60); if (t === 60) { S.sp = null; S.close = 1; Sound.sfx.charm(); } if (S.close) S.close++;
    if (t === 100 || t === 140) Sound.sfx.charm();
    if (t === 180) { S.boom = 1; S.sp = null; flash('#ffffff', 16); shake(18); Sound.sfx.stomp(); Sound.sfx.slam(); Sound.sfx.boo(); Sound.sfx.crash2(); slowmo(60); } if (S.boom) { S.boom++; if (S.boom < 60 && W.t % 3 === 0) shake(8); }
    if (t === 262) { S.close = 0; S.fly = 1; flash('#e8f8ff', 14); for (const h of W.heroes) if (live(h)) { h.pose = 115; h.face = 1; h.vy = 5; h.y = 6; h.vx = -3.2; h.x = Math.min(h.x, 230 - h.n * 40); } papers(240, 40, 100, 60); S.snow = 1; iv.x = 330; iv.z = 30; }
    if (t > 262) for (const h of W.heroes) if (live(h) && h.pose === 115 && h.y <= 0 && t > 270) { h.pose = 116; h.vx = 0; Sound.sfx.land(); shake(4); puff(h.x, h.z, 0, 5); } else if (h.pose === 116 && t > 360) { h.pose = 117; } else if (h.pose === 117 && t > 385) { h.pose = 0; h.face = Math.sign(iv.x - h.x) || 1; }
    if (t === 300) { S.sofa = 1; Sound.sfx.dash(); } if (S.sofa) S.sofa++; if (t === 326) { shake(5); Sound.sfx.boing(); puff(330, 30, 0, 8); }
    if (t === 350) talkUp('Я на больничном. Ноут со мной', 190); if (t > 330) S.windTo = .35;
    if (t === 550) { S.sp = null; W.flags.ivanSofa = 1; for (const e of W.ents) if (e.team === 'e') e.gone = true; W.boss = null; }
  }

  const NAMES = ['ИВАН', 'НЕ ИВАН'];
  const B = Boss.ivan = {
    get name() { const t = W.t || 0, q = Math.floor(t / 70); return NAMES[t % 70 < 14 ? (t >> 2) & 1 : q & 1]; }, col: '#ff8a9a', phases: 3, get phase() { return S ? S.phase : 0; }, get S() { return S; }, drawIvan, get hideBar() { return !!(S && (S.card || S.close || S.sofa || S.duo && S.duo.ph === 'boom')); },
    hpK: () => iv ? (S.fin ? 0 : iv.hp / iv.max) : 0,
    start(W2, from = 0) {
      knitAll(); fortFront(); fortBack(); folderCv(); planeCv(); sweaterCv.forEach(f => f()); for (const k in WISH) cloudCv(k); if (typeof enemyArt === 'function') for (const k of ['auditor', 'lawyer', 'bum']) for (const v of [0, 1, 2]) { const a = enemyArt(k, v); for (const q in a) [].concat(a[q]); } // всё тяжёлое — под затемнением
      S = { phase: 0, w: 'left', prev: 'left', old: '', wt: 340, wm: 340, grace: 0, cl: 0, teach: ['right', 'jump', 'thr', 'gtr', 'none'], good: 0, bad: 0, tipT: 0, pain: 0, stag: 0, stagT: 0, sayT: 0, sp: null, editT: 260, clerkN: 0, sw: 0, wins: [], wind: 0, windTo: 0, heatT: 0, fort: false, fortY: 0, peek: 0, peekTo: 0, gap: 60, actN: 0, act: null, sweep: null, arm: null, storm: 0, expo: 0, fin: 0, duo: null, duoN: 0, p1T: 0, mess: 0, card: from || W.flags.ivanCard ? 0 : 1, chat: 260 };
      nv = null; W.stage.noAssist = false; deskCv(); boardCv(); jugCv(); W.flags.ivanSofa = 0; W.items = W.items.filter(i => i.name === 'coin'); item('bottle', 120, 54); item('crate', 214, 60);
      const hp = Math.round(D3([480, 700, 750]) * (W.heroes.length > 1 ? 1.4 : 1));
      iv = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, hp, x: 360, z: 34, w: 14, ht: 76, dz: 3, face: -1, st: S.card ? 'card' : 'walk', cd: 80, walk: 0, step: stepIvan, draw: drawBoss, onHit, onSolo: e => { if (S.duo) duoSolo(); S.solo = true; hurt(e, { dmg: (S.fort ? 12 : 26) * amp(), src: W.heroes[0], stop: 0, heavy: true, type: 'solo' }); S.solo = false; talkUp('О! Вот это нравится... Наверное', 100); },
        onDead: e => { if (S.fin) { e.hp = 1; return false; } if (S.phase < 2 || S.fort) { e.hp = S.phase < 2 ? Math.max(1, Math.floor(e.max * (2 - S.phase) / 3)) : 1; return false; } finale(); return false; } });
      if (S.card) for (const h of W.heroes) { h.st = 'script'; h.pose = 0; h.vx = h.vz = 0; }
      W.botTarget = botTarget; if (from > 0) { // чекпойнт: сразу в начало достигнутой фазы, с её здоровьем
        S.phase = Math.min(2, from); S.mess = S.phase; iv.hp = Math.floor(hp * (3 - S.phase) / 3);
        if (S.phase === 1) { S.wins = mkWins(WIN2, 0); S.sw = 5; heater(150, 44, 0); heater(350, 48, 0); armed(); }
        else { S.wins = fortWins(); S.fortY = 1; fortUp(); S.gap = 100; item('pickle', 170, 50); talkUp('Я в домике!', 110); }
      }
    },
    step() {
      S.wind = near(S.wind, S.windTo, .02); for (const k of ['grace', 'good', 'bad', 'pain', 'stagT', 'sayT', 'cl', 'editT']) if (S[k] > 0) S[k]--; if (S.sp && --S.sp.n <= 0) S.sp = null; if (S.bless && --S.bless === 0) { const h0 = W.heroes.find(live); if (h0) sayUp(h0, L0('Будьте здоровы!|Bless you!|¡Salud!'), 90); }
      if (S.card) { S.card++; iv.inv = 2; if (S.card === 40 || S.card === 88) Sound.sfx.slam(); if (S.card === 66 || S.card === 116) Sound.sfx.throw(); if (S.card === 138) { Sound.sfx.stomp(); shake(10); } if (S.card > 24 && S.card < 210 && pads.some(p => p.hit.a || p.hit.b || p.hit.ok)) S.card = 210; if (S.card > 224) { S.card = 0; W.flags.ivanCard = 1; set('walk'); iv.cd = 70; for (const h of W.heroes) { h.st = 'walk'; h.t = 0; } talkUp('Я точно знаю! Что-то другое!', 120); } return; }
      if (S.fin) return stepFin();
      if (S.duo) return stepDuo(); if (S.phase === 1 && !BUSY[iv.st]) { S.p1T++; if (!S.duoN) { iv.hp = Math.max(iv.hp, Math.floor(iv.max * .44)); if (duoReady()) return startDuo(); } } // до большого приёма вторая часть не кончается
      if (iv.hp < iv.max * (2 - S.phase) / 3 + .5 && S.phase < 2) { iv.hp = Math.max(1, Math.floor(iv.max * (2 - S.phase) / 3)); S.phase === 0 ? startDress() : startBuild(false); }
      stepWins(); const n = openN(); S.windTo = S.storm ? 1 : n ? (S.phase === 1 ? .6 : n * .35) : 0;
      if (BUSY[iv.st]) iv.inv = 2; else if (iv.st !== 'fort') iv.inv = 0;
      if (iv.st === 'dress') { const t = iv.t; if (t > 44 && goTo(240, 30, 2.6)) iv.face = -1; /* сперва злится и кричит на месте */ if (t === 50) heater(130, 44); if (t === 66) heater(350, 48); if (t === 56) item('pickle', 200, 58, 60); if (t >= 96 && t < 196 && (t - 96) % 20 === 0) { S.sw++; Sound.sfx.pick(S.sw * 2); fx('СВИТЕР ' + S.sw, iv.x, 50, iv.z, 40, { txt: '#ffd84a' }); shake(2); } if (t === 196) banner('ОТКРОЙ ОКНО!', 110, '#8ae0ff'); if (t > 214) { armed(); } }
      if (iv.st === 'build') { const t = iv.t; if (t === 1) { S.wins = fortWins(); } if (t === 30) { puff(iv.x, iv.z, 0, 8); shake(3); Sound.sfx.land(); } if (t > 40 && goTo(392, 34, 6)) iv.face = -1; if (t > 46) { S.fortY = clamp((t - 46) / 90, 0, 1); if (t % 9 === 0 && t < 140) { shake(3); Sound.sfx.land(); wool(330 + rng() * 120, 50, 20 + S.fortY * 90, 6); } } if (t === 60 && !iv.again) { item('lunch', 150, 50, 90); item('flask', 90, 56, 90); } if (t === 60 && iv.again) item('pickle', 130, 52, 90); S.sw = Math.max(S.sw, clamp((t - 40) >> 3, 0, 5)); if (t === 138) { banner('Я В ДОМИКЕ!', 80, '#ffd84a', 62, 134); Sound.sfx.stomp(); shake(8); } if (t > 160) { fortUp(); } }
      if (iv.st === 'blown' && iv.y <= 0 && iv.t > 20) { set('freeze'); S.fell = 1; shake(6); puff(iv.x, iv.z, 0, 8); Sound.sfx.land(); }
      if (S.storm && !S.fin && S.expo > 0) S.expo--;
      if (S.fort) { if (S.fall > 0) fortFall(); else stepFort(); } S.peek = near(S.peek, S.fort ? S.peekTo : 0, .08);
      if (S.fort || (iv.st === 'build' && iv.t > 30)) for (const h of W.heroes.concat(W.items)) if (h.x > FORTX - 12) h.x = Math.max(FORTX - 12, h.x - 7);
      // отдача от чиха и ударов не уносит его за край: иначе бой не закончить
      if (!iv.fixed && iv.st !== 'roll') iv.x = clamp(iv.x, S.storm ? 60 : 38, S.storm ? 410 : 442);
      if (S.tipT > 0) S.tipT--;
      // пожелания идут своим чередом, пока он не занят
      if (S.phase < 2 && !BUSY[iv.st] && !COLD[iv.st] && iv.st !== 'open') { S.wt--; if (S.wt === 44) Sound.sfx.tick(); if (S.wt <= 0) { if (S.w === 'none' && !S.touched && iv.st === 'walk') { set('open'); Sound.sfx.boing(); S.wt = 1; } else if (S.w !== 'none' || S.touched || iv.st === 'walk') nextWish(); } }
      if (S.phase === 1 && !BUSY[iv.st] && --S.heatT <= 0) { S.heatT = 620; if (W.ents.filter(e => e.heater && !e.gone).length < 2) { heater(ri(90, 390), ri(30, 58)); talkUp('Двадцать восемь! Нет, тридцать!', 80); } }
      if (S.phase < 2 && !S.sp && iv.st === 'walk' && --S.chat <= 0) { S.chat = 420 + ri(0, 200); talkUp(pick(CHAT), 110); }
    },
    // --- Рисование ---
    drawBack() {
      if (!S || S.card) return; drawMess(); for (const w of S.wins) drawWin(w); if (S.duo) duoFloor();
      if (S.arm) { const a = S.arm, tx = a.w.x + 24, x = lerp(FORTX + 60, tx, Math.min(1, a.p * 1.15)); for (let X = FORTX + 60; X > x; X -= 14) c.drawImage(Prop.get('scarfSeg'), Math.round(X - 8), Math.round(64 + Math.sin(X * .06 + W.t * .12) * 7)); text(c, '!', x, 46, (W.t >> 2) & 1 ? '#ff3a4a' : '#ffffff', { align: 'center', scale: 2, line: INK }); bar(a.w.x - 24, 112, 48, 3, a.p, '#ff3a4a'); }
      if (iv.st === 'wind') { const A = ATK[iv.atk], k = iv.t / windT(), y = Math.round(FLOOR + iv.z), L = A.box[1] + A.lunge * 6; c.fillStyle = '#ff3a4a'; c.globalAlpha = .25; const X = iv.face > 0 ? iv.x : iv.x - L; c.fillRect(Math.round(X), y - 7, L, 14); c.globalAlpha = .5; c.fillRect(Math.round(iv.face > 0 ? iv.x : iv.x - L * k), y - 7, Math.round(L * k), 14); c.globalAlpha = 1; }
      if (iv.st === 'rollW') { c.fillStyle = '#ff3a4a'; c.globalAlpha = .2 + .14 * Math.sin(iv.t * .5); const y = Math.round(FLOOR + iv.z); c.fillRect(iv.face > 0 ? Math.round(iv.x) : 0, y - 8, iv.face > 0 ? VW - Math.round(iv.x) : Math.round(iv.x), 16); c.globalAlpha = 1; for (let i = 0; i < 5; i++) text(c, iv.face > 0 ? '→' : '!', iv.x + iv.face * (40 + ((W.t * 3 + i * 50) % 250)), y - 4, '#ffffff', { align: 'center' }); }
    },
    sprites() {
      if (!S) return []; const o = []; if (S.duo && S.duo.desk) o.push({ x: 0, z: DESK.z, draw: drawDesk }); if (S.fortY > 0 && (S.fort || iv.st === 'build')) o.push({ x: 0, z: 58, y: 0, draw: drawFort });
      for (const z of W.zones) if (z.whip) o.push({ x: 0, z: z.z + 1, draw: () => drawWhip(z) }); if (S.sweep) o.push({ x: 0, z: S.sweep.z, draw: drawSweep }); return o;
    },
    drawFront() {
      if (!S || S.card) return; const heat = W.ents.some(e => e.heater && e.hot > 0); if (S.phase === 1 && heat) { c.fillStyle = 'rgba(255,110,30,.10)'; c.fillRect(-9, -9, 498, 288); }
      if (S.wind > .1) { c.fillStyle = `rgba(150,215,255,${.12 * S.wind})`; c.fillRect(-9, -9, 498, 288); const n = Math.round(S.wind * 26); for (let i = 0; i < n; i++) { const L = 14 + rnd(i) * 40, x = 520 - ((W.t * (4 + rnd(i + 9) * 7) + i * 71) % 600); c.fillStyle = i & 1 ? 'rgba(255,255,255,.55)' : 'rgba(200,240,255,.4)'; c.fillRect(Math.round(x), Math.round(34 + rnd(i + 50) * 200 + Math.sin(x * .02 + i) * 6), Math.round(L), 1); } }
      if (S.storm || S.snow) drawStorm(S.snow ? 26 : 34); if (S.fin) { if (S.sp) speech(iv.x, FLOOR + iv.z - 84); return; }
      if (S.duo) return duoFront(); if (S.sweep && S.sweep.t < S.sweep.warn + 30 && (W.t >> 3) & 1) text(c, 'ПРЫГАЙ!', 150, 128, '#ffd84a', { align: 'center', scale: 2, line: INK });
      if (S.sp) { const y = FLOOR + iv.z - iv.y - 84; if (S.fort) speech(140, 122); else speech(iv.x, y); }
    },
    // Облако желания важнее всего: рисуется последним, выноски и крупные надписи его обходят
    keep() { if (S && S.duo) return ['quar', 'inhale'].includes(S.duo.ph) ? [[60, 40, 360, 24]] : []; const q = cloudAt(); return q ? [[q.X, q.Y, q.im.width, q.im.height], ...(S.fort ? [] : [[iv.x - 16, FLOOR + iv.z - iv.y - 82, 32, 34]])] : []; },
    drawTop() { const q = cloudAt(); if (q) drawCloud(q); },
    hud() {
      if (!S) return; if (S.card) return drawCard(S.card); if (S.close) return drawClose(); if (S.duo) duoHud(); if (S.fin || W.over) return;
      const id = S.fall > 0 ? '' : S.fort ? 'fort' : BUSY[iv.st] ? '' : COLD[iv.st] ? 'cold' : iv.st === 'open' ? 'open' : S.w; if (id) { const s = hintKeys(tr(WISH[id][2])), q = s.length * 8 + 14, n = S.tipT > 0; c.fillStyle = n ? '#ffd84a' : 'rgba(18,10,28,.85)'; c.fillRect(240 - q / 2, 257, q, 13); text(c, s, 240, 260, n ? '#2a1c30' : '#ffe08a', { align: 'center' }); }
      if (S.sw && S.phase === 1) for (let i = 0; i < S.sw; i++) c.drawImage(sweaterCv[i](), 362 + i * 19, 238, 17, 14);
      if (S.fort && !(S.fall > 0)) S.wins.forEach((w, i) => { c.fillStyle = INK; c.fillRect(362 + i * 18, 238, 14, 16); c.fillStyle = w.open ? '#8ae0ff' : '#5a5a70'; c.fillRect(364 + i * 18, 240, 10, 12); });
    },
  };

  const hop = (k, h) => Math.round(Math.sin(clamp(k, 0, 1) * Math.PI) * h);
  function drawBoss(e, x, y) {
    if (S.card) return drawIvan(2, x, y, e.face); if (S.fort || (e.st === 'build' && e.t > 100)) return; const wh = e.flash > 2, sw = S.sw;
    if (e.st === 'duo') return drawDuo(e, x, y, 0); let f, j = 0, dy = 0, sy = 1, face = e.face; const t = e.t, mv = Math.abs(e.vx) + Math.abs(e.vz) > .3, wk = 4 + (Math.floor(e.walk / 13) & 3);
    if (e.st === 'fin') { if (S.sofa) { const k = Math.min(1, S.sofa / 26); return drawSofa(330 + (1 - k * k) * 300, y); } if (S.fly) return; f = S.fin < 30 ? 27 : 22; }
    else if (e.st === 'roll' || e.st === 'rollW' && e.t > 24) { const a = e.st === 'roll' ? e.ang : 0, im = SW[1] && SW[1][Math.max(1, sw)]; c.save(); c.translate(x, y - 30 - (e.st === 'roll' ? Math.abs(Math.sin(e.t * .3)) * 5 : 0)); c.rotate(a); c.scale(e.face * .5, .5); if (FR[1]) { c.drawImage(FR[1], -93, -118); if (im) c.drawImage(im, -93, -118); } c.restore(); return; }
    else if (e.st === 'wind') { const left = windT() - t; f = e.atk === 'kick' ? 10 : left < 7 ? 17 : e.atk === 'counter' && t < 14 ? 28 : 16; j = left < 14 ? (W.t & 2) - 1 : 0; }
    else if (e.st === 'hit') f = t >= 17 ? 19 : e.atk === 'kick' ? 11 : 18;
    else if (e.st === 'edits') f = t < 34 ? 20 : 3; // спорит, потом зовёт клерков
    else if (e.st === 'planes') f = t < 16 ? 3 : t < 36 ? 16 : t < 42 || (t - 42) % 13 > 7 ? 17 : 3; // замахнулся и пускает по одному
    else if (e.st === 'stamps') f = t < 16 * D3([3, 4, 5]) ? (t % 16 > 3 && t % 16 < 12 ? 3 : 20) : 21; // тычет: это, это и это
    else if (e.st === 'stag') { f = t < 12 ? 24 : t < 23 ? 26 : 27; dy = t < 12 ? hop(t / 12, 8) : 0; if (t < 23) face = S.flip; }
    else if (e.st === 'bump') { f = t < 13 ? 24 : t < 42 ? 25 : t < 60 ? 26 : 27; dy = t < 13 ? hop(t / 13, 10) : 0; }
    else if (e.st === 'blown') { f = 24; face = 1; } // домик снесло: летит спиной вперёд, влево
    else if (e.st === 'open') f = S.pain ? 14 : t > 55 && t < 100 ? 20 : 2;
    else if (e.st === 'freeze') { if (S.fell && t < 60) { f = t < 24 ? 25 : t < 42 ? 26 : 27; face = 1; } else if (S.pain > 4) f = 14; else if (t < 16) f = 27; else { f = 12; j = Math.round(Math.sin(W.t * .9)); } }
    else if (e.st === 'aah') { f = 22; j = S.coneT - t < 14 ? (W.t & 2) - 1 : 0; y -= Math.round(t / 12); }
    else if (e.st === 'sneeze') { f = t < 20 ? 23 : 27; dy = t < 20 ? hop(t / 20, 9) : 0; sy = t > 19 && t < 25 ? .95 : 1; } // сам себя сдул
    else if (e.st === 'close') f = t < 12 ? 16 : t < 19 ? 17 : t < 29 ? 18 : 19; // захлопнул окно кулаком
    else if (e.st === 'dress' && t < 46) f = t < 20 ? 28 : 29; else if (e.st === 'dress' && !mv) f = t < 90 ? 3 : t < 196 ? ((t - 96) % 20 < 8 ? 1 : 0) : 21;
    else if (e.st === 'build' && t < 41) { f = t < 9 ? 28 : t < 19 ? 29 : t < 30 ? 30 : 31; dy = f === 30 ? hop((t - 19) / 11, 14) : 0; sy = t > 29 && t < 34 ? .95 : 1; } else if (e.st === 'build' && !mv) { const q = t % 27; f = q < 18 ? 31 : 30; dy = q < 18 ? 0 : hop((q - 18) / 9, 12); sy = q < 4 ? .95 : 1; } // вбивает домик кулаками: удар в такт сотрясению
    else if (e.st === 'rollW') f = 1; else if (S.pain > 4) f = 14; else if (S.w === 'none' && !S.touched && e.st === 'walk') f = W.t % 200 < 150 ? 21 : 2; else f = mv ? wk : S.sp && e.st === 'walk' && t > 20 ? 2 : (W.t >> 5) & 1;
    if (e.st === 'run' && (W.t & 7) === 0) puff(e.x, e.z, 0, 1); drawIvan(f, x + j, y - dy, face, wh, .5, sw, sy);
  }
  function drawSofa(x, y) { drawIvan(15, x, y, -1); const im = Prop.get('laptop'), cup = Prop.get('cup'); c.drawImage(im, Math.round(x - 2 - im.width / 2), y - 27 - (im.height >> 1)); c.drawImage(cup, Math.round(x + 44), y - cup.height + 1); for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(Math.round(x + 48 + Math.sin(W.t * .08 + i) * 2 + i * 2), y - 20 - (W.t * .3 + i * 6) % 16, 1, 4); } }
  function drawWin(w) {
    const im = Prop.get(w.open ? 'windowOpen' : 'windowClosed'), j = w.hit > 0 ? ((w.hit & 2) - 1) * 2 : 0, x = w.x - 30 + j; c.drawImage(im, x, WINY); if (w.open) { for (let i = 0; i < 5; i++) { const k = (W.t * 3 + i * 23) % 90; c.globalAlpha = 1 - k / 90; c.fillStyle = '#e8fbff'; c.fillRect(Math.round(w.x - 10 + k * .5), WINY + 14 + i * 13 + Math.round(k * .3), 16, 2); } c.globalAlpha = 1; return; }
    const n = w.lock > 0 ? 3 : w.tape; for (let i = 0; i < n; i++) { c.save(); c.translate(x + 30, WINY + 24 + i * 18); c.rotate([.5, -.5, .2][i]); c.fillStyle = '#a07c30'; c.fillRect(-32, -4, 64, 8); c.fillStyle = '#e8c868'; c.fillRect(-32, -4, 64, 6); c.restore(); }
    if (w.lock > 0 || S.fin) return; const y = FLOOR + 6, p = Math.sin(W.t * .14), hh = W.heroes.some(h => live(h) && h.z < 13 && Math.abs(h.x - w.x) < 34); c.globalAlpha = .35 + p * .15; c.fillStyle = hh ? '#ffffff' : '#5ae0ff'; ell(w.x, y, 26, 7); c.globalAlpha = 1; text(c, hh ? keyName('a') : '▼', hh ? clamp(w.x, keyName('a').length * 4 + 3, VW - 3 - keyName('a').length * 4) : w.x, WINY + 88 + p * 3, '#8ae0ff', { align: 'center', line: INK, scale: hh ? 1 : 2 });
  }
  const scarfAt = (x, y, a) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(a); c.drawImage(Prop.get('scarfSeg'), -8, -7); c.restore(); };
  function drawWhip(z) { const y = FLOOR + z.z, k = z.t / z.warn; if (k <= 1) { for (let i = 0; i < 12; i++) { const a = i / 11, x = 330 - Math.sin(a * 2.6 + z.t * .1) * 34 * a, Y = 120 - a * 78 * Math.min(1, k * 1.6) + Math.sin(z.t * .3 + i) * 3; scarfAt(x, Y, 1.57 + Math.sin(z.t * .1 + a * 2) * .4); } return; } const u = (z.t - z.warn) / 21; for (let x = 330; x > 330 - 340 * Math.min(1, u * 5); x -= 14) { const q = Math.sin(x * .05 + u * 14) * 14 * (1 - u); scarfAt(x, y - 9 - Math.abs(q) - (x > 270 ? (x - 270) * .9 : 0), q * .02); } }
  function drawSweep() { const q = S.sweep, y = FLOOR + q.z, w = q.t <= q.warn ? Math.sin(q.t * .6) * 3 : 0; if (q.t <= q.warn) { c.globalAlpha = .3 + .2 * Math.sin(q.t * .4); c.fillStyle = '#ff3a4a'; c.fillRect(0, Math.round(q.dir > 0 ? FLOOR : FLOOR + 62), 296, 8); c.globalAlpha = 1; } for (let x = 306; x > -10; x -= 14) scarfAt(x, y - 5 + Math.sin(x * .07 + q.t * .25) * 3 + w, 0); }
  function drawFort() {
    const k = S.fortY, up = 1 - (1 - k) * (1 - k), dy = Math.round((1 - up) * 170), p = S.peek, jig = S.pain > 0 ? (W.t & 2) - 1 : 0; c.drawImage(fortBack(), 286, 22 + dy);
    for (let i = 0; i < 9; i++) { const a = i / 8, x = 304 + a * 160, y = 62 + dy + Math.sin(a * 3.14) * 16; c.fillStyle = ((W.t >> 4) + i) & 1 ? '#ffe08a' : '#ff7a8a'; c.fillRect(Math.round(x), Math.round(y), 3, 4); }
    if (p > .02 && S.fort) { c.save(); c.beginPath(); c.rect(286, 0, 200, 190); c.clip(); const f = S.pain > 0 ? 27 : S.fall > 0 && S.fall < 60 ? 22 : S.act ? (S.act.t > 20 ? 20 : 28) : S.wins.some(w => w.open) ? 12 : W.t % 520 < 260 ? 1 : 21; drawIvan(f, 434 + jig, 286 - p * 82 + Math.sin(W.t * .06) * 2, -1, S.pain > 26, 1, 5); for (let i = 0; i < 5; i++) scarfAt(394 + i * 13 + jig, 286 - p * 82 - 84 + Math.sin(i * 1.2) * 4, .1); c.restore(); }
    c.drawImage(fortFront(), 284 + jig, 112 + dy); text(c, 'ДОМИК', 284 + 114, 112 + dy + 105, '#3a1c10', { align: 'center' });
    if (p < .5) { const b = W.t % 130 < 6; c.fillStyle = INK; c.fillRect(340, 160 + dy, 34, 14); if (!b) for (const x of [345, 360]) { c.fillStyle = '#fff'; c.fillRect(x, 163 + dy, 8, 7); c.fillStyle = '#3a2a1a'; c.fillRect(x + (W.heroes[0].x < 150 ? 1 : 3), 165 + dy, 3, 4); } }
  }
  function drawStorm(n) { for (let i = 0; i < n; i++) { const s = 3 + rnd(i) * 6 * S.wind, x = 520 - ((W.t * s + rnd(i + 3) * 700) % 580), y = 30 + rnd(i + 60) * 220 + Math.sin(W.t * .05 + i) * 18, w = 4 + Math.abs(Math.sin(W.t * .14 + i)) * 9; c.fillStyle = INK; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, 9); c.fillStyle = PAPER[i % 3]; c.fillRect(Math.round(x), Math.round(y), Math.round(w), 7); } }
  function cloudAt() {
    if (!S || S.card || S.fin || W.over || W.ended || BUSY[iv.st] || S.fall > 0 || W.ban && W.ban.s === 'СОЛО!') return null;
    const id = S.fort ? 'fort' : COLD[iv.st] ? 'cold' : iv.st === 'open' ? 'open' : S.wt < 18 && S.wt > 0 ? 'chg' : S.w, im = cloudCv(id), w = im.width, h = im.height, x = S.fort ? 332 : iv.x, y = S.fort ? 92 : FLOOR + iv.z - iv.y - 80;
    const sh = S.phase < 2 && !COLD[iv.st] && S.wt < 50 ? Math.round(Math.sin(W.t * 1.7) * 3) : S.bad ? (W.t & 2) * 2 - 2 : 0, pop = S.cl > 6 ? -3 : S.cl ? -1 : 0;
    let X = clamp(Math.round(x - w / 2) + sh, 2, VW - w - 2), Y = Math.max(32, Math.round(y - h + pop + Math.sin(W.t * .07) * 1.5));
    if (W.ban) { const sc = 2, bw = Type.width(c, tr(W.ban.s), sc) / 2 + 6, by = W.ban.y || 62; if (X < W.ban.x + bw && X + w > W.ban.x - bw && Y < by + 8 * sc + 5) Y = by + 8 * sc + 5; } // под объявлением
    if (W.tip && Y < 64) Y = 64; if (W.combo > 2 && X + w > 396 && Y < 64) X = 396 - w; if (W.as && W.as.id && X < 240 && Y < 116) X = 240;
    return { id, im, X, Y };
  }
  function drawCloud({ id, im, X, Y }) {
    c.drawImage(im, X, Y); if (S.good || S.bad) { c.globalAlpha = .75; text(c, S.good ? '★' : '!', X + im.width - 14, Y - 3, S.good ? '#5ad84a' : '#ff3a4a', { scale: 2, line: INK }); c.globalAlpha = 1; }
    if (S.phase < 2 && !COLD[iv.st] && iv.st !== 'open') bar(X + 14, Y + im.height - 12, im.width - 30, 2, S.wt / S.wm, S.w === 'none' ? '#5ad84a' : WISH[S.w][1], '#d4dcf0');
  }
  function speech(x, y) { bubble(x, y, S.sp.s, 4); }

  const rays = (t, a, b) => { c.fillStyle = a; c.fillRect(0, 0, VW, VH); c.fillStyle = b; for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283 + t * .006; c.beginPath(); c.moveTo(250, 150); c.lineTo(250 + Math.cos(q) * 500, 150 + Math.sin(q) * 500); c.lineTo(250 + Math.cos(q + .26) * 500, 150 + Math.sin(q + .26) * 500); c.fill(); } };
  function drawCard(t) {
    rays(t, '#2a1c3c', '#3c2a54'); c.fillStyle = INK; c.fillRect(0, 0, VW, 22); c.fillRect(0, 248, VW, 22); const k = Math.min(1, t / 20), f = t < 66 ? 19 : t < 116 ? 21 : t < 138 ? 27 : 20; drawBig(f, 372 + (1 - k) * 260, f === 20 ? 304 : 290, -1, 1.5);
    const strike2 = (x, y, w, a) => { const q = clamp(a / 8, 0, 1); c.fillStyle = INK; c.fillRect(x - 4, y - 2, Math.round(w * q) + 2, 10); c.fillStyle = '#ff3a4a'; c.fillRect(x - 3, y, Math.round(w * q), 6); };
    if (t < 138) { if (t > 36) { const s = t < 42 ? 6 : 5, w = tr('ИВАН').length * 40; text(c, 'ИВАН', 34, 60, '#fff4dc', { scale: s, line: INK }); if (t > 62) strike2(32, 76, w, t - 62); } if (t > 84) { const w = tr('НЕ ИВАН').length * 32; text(c, 'НЕ ИВАН', 34, 122, '#ffd84a', { scale: t < 90 ? 5 : 4, line: INK }); if (t > 112) strike2(32, 134, w, t - 112); } }
    else { const s = t < 144 ? 5 : 4; text(c, 'ИВАН-НЕ-ИВАН', 240, 44 - (s - 4) * 6, '#ff8aa0', { align: 'center', scale: s, line: INK }); if (t > 156) { c.fillStyle = INK; c.fillRect(20, 92, 250, 36); text(c, 'Заказчик. Наверное.', 30, 98, '#fff4dc'); if (t > 172) text(c, 'Боится: сквозняка', 30, 113, '#8ae0ff'); } }
    if (t < 8) { c.globalAlpha = 1 - t / 8; c.fillStyle = '#fff'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
  }
  function drawClose() { // крупный план: копит чих, потом «АПЧХИ» на весь экран
    const t = S.close, b = S.boom || 0, j = b ? Math.round(Math.sin(W.t * 2.3) * Math.max(0, 9 - b / 8)) : Math.round(Math.sin(W.t * 1.8) * t / 40);
    if (!b) { rays(t, '#1c3a5c', '#28527c'); const s = 1 + t / 120 * .7; drawBig(22, 236 + j, 250 + t * .75, -1, s); const n = t < 40 ? 0 : t < 80 ? 1 : 2; text(c, ['А...', 'А-А...', 'А-А-А...'][n], 240, 26 + j, '#fff4dc', { align: 'center', scale: 3 + n, line: INK, wave: t * .2 }); for (let i = 0; i < 26; i++) { const q = 1 - ((t * .02 + rnd(i)) % 1), a = rnd(i + 30) * 6.28; c.fillStyle = PAPER[i % 3]; c.fillRect(Math.round(236 + Math.cos(a) * 320 * q), Math.round(140 + Math.sin(a) * 200 * q), 6, 5); } }
    else { rays(t * 6, '#e8f8ff', '#8ad4f4'); const s = b < 6 ? 2.4 : 2; drawBig(23, 390 + j, 350 + j, -1, s); for (let i = 0; i < 60; i++) { const v = 5 + rnd(i) * 9, x = 330 - ((b * v + rnd(i + 7) * 420) % 420), y = 136 + (rnd(i + 90) - .5) * (40 + (330 - x) * .9); const w = 6 + Math.abs(Math.sin(b * .2 + i)) * 12; c.fillStyle = INK; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, 12); c.fillStyle = PAPER[i % 3]; c.fillRect(Math.round(x), Math.round(y), Math.round(w), 10); }
      text(c, 'АПЧХИ!', 176 - j, 34 + j, '#ff3a6a', { align: 'center', scale: b < 6 ? 8 : 7, line: INK }); }
    c.fillStyle = INK; c.fillRect(0, 0, VW, 16); c.fillRect(0, 254, VW, 16);
  }

  // Подсказка ботам: куда идти по текущему пожеланию
  function botTarget(h) {
    if (!S || !iv || BUSY[iv.st] && !S.duo) return null; const pt = (x, z) => ({ x, z, w: 1, st: 'x' }), left = h.x < iv.x;
    if (S.duo) { const d = S.duo; return d.ph === 'quar' && nv ? (d.a[0] < d.need && (d.a[1] >= d.need || left || d.a[0] > 0) ? iv : nv) : d.ph === 'daze' ? iv : d.ph === 'inhale' || d.ph === 'peace' && d.t > 50 ? pt(DESK.x + (h.n ? 26 : -26), 22) : pt(h.x, h.z); }
    if (S.fort) { const w = S.wins.filter(q => !q.open).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; return w ? pt(w.x, 4) : null; }
    if (iv.st === 'wind' && iv.t > 14 && Math.floor(W.t / 97) % 3 && Math.abs(h.x - iv.x) < 90) return pt(h.x + 16, h.z > 35 && iv.z > 22 ? iv.z - 32 : iv.z + 32);
    if (iv.st === 'aah' && S.phase) return pt(iv.x - iv.face * 26, iv.z);
    if (COLD[iv.st] || iv.st === 'open' || iv.st === 'bump') return iv;
    if (S.phase === 1 && S.sw) { const w = S.wins.filter(canOpen).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; if (w) return pt(w.x, 4); }
    const cl = W.ents.find(e => e.folder && live(e) && Math.abs(e.x - h.x) < 130); if (cl) return cl;
    if (S.w === 'none') return pt(clamp(iv.x + (left ? -130 : 130), 30, 450), h.z);
    if (S.w === 'thr' && !h.carry) { const it = W.items.filter(i => ['bottle', 'crate'].includes(i.name) && !i.y).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; if (it) return pt(it.x + (h.x < it.x ? 14 : -14), it.z); }
    if (S.w === 'left' && !left || S.w === 'right' && left) return pt(iv.x + (S.w === 'left' ? -52 : 52), clamp(iv.z + (iv.z > 35 ? -18 : 18), 2, 68));
    return iv;
  }

  BossStage.ivan = {
    id: 'ivan', bg: 'office', music: 'e_office', bossMusic: 'b_ivan', len: 480, arenas: [{ x: 0, boss: 'ivan' }],
    bgOpt: W => ({ open: S && (W.boss === B || W.flags.ivanSofa) ? S.wind : 0 }),
    sprites: W => W.flags.ivanSofa ? [{ x: 330, z: 30, y: 0, draw: drawSofa }] : [],
    heroStep: (h, H, K) => { if (S && S.duo && W.boss === B && S.duo.ph !== 'quar' && S.duo.ph !== 'daze' && h.courage >= 100) h.bc = 0; }, // соло не тратится впустую посреди сцены
    drawBack: W => { if (W.flags.ivanSofa && W.boss !== B) drawMess(); if (W.flags.ivanSofa && W.boss !== B) for (const w of S.wins) drawWin(w); },
    drawFront: W => { if (W.flags.ivanSofa) { S.wind = near(S.wind, .2, .002); drawStorm(8); } },
    intro: [['nik', L0('Утвердите вывеску. «Бар».|Please approve the sign. "BAR".|Apruébeme el letrero. «BAR».')], ['ivan', L0('Отлично! А можно то же самое, но без букв?|Love it! Can we have the same, but without letters?|¡Me encanta! ¿Puede ser igual, pero sin letras?')], ['nik', L0('ЧАВООООО УДУМАЛ!|YOU WHAAAAAT?!|¡¿PEEEEERO QUÉ DICES?!')], ['ivan', L0('О! «Чаво»! Вот это название! ...Нет. И окно закройте.|Oh! "Whaaaaat"! Now that\'s a name! ...No. And shut the window.|¡Oh! ¡«Peeeeero»! ¡Eso es un nombre! ...No. Y cierre la ventana.')]],
    outro: [['ivan', L0('Слушайте... А мне понравилось. Первый вариант.|You know... I liked it. The first version.|Oiga... Pues me ha gustado. La primera versión.')], ['nik', L0('Мы сделали только один.|We only made one.|Solo hicimos una.')], ['ivan', L0('Вот его и берём! Только чуть-чуть другой.|We\'ll take that one! Just slightly different.|¡Pues esa! Pero un poquito distinta.')], ['ivan', L0('Я с вами. В баре окна есть?|I\'m coming with you. Does the bar have windows?|Me voy con ustedes. ¿El bar tiene ventanas?')], ['nik', L0('Ни одного. Подвал.|None. It\'s a basement.|Ninguna. Es un sótano.')], ['ivan', L0('Наконец-то! ...А проветривать как?|At last! ...But how do you air it?|¡Por fin! ...¿Y cómo se ventila?')]],
  };

  addTR(`ИВАН|IVAN|IVÁN
НЕ ИВАН|NOT IVAN|NO IVÁN
ИВАН-НЕ-ИВАН|IVAN-NOT-IVAN|IVÁN-NO-IVÁN
Заказчик. Наверное.|The client. Probably.|El cliente. Quizás.
Боится: сквозняка|Fears: draughts|Teme: las corrientes
БЕЙ СЛЕВА|HIT FROM LEFT|DESDE LA IZQUIERDA
НЕТ, СПРАВА|NO, FROM RIGHT|NO, POR LA DERECHA
ТОЛЬКО В ПРЫЖКЕ|ONLY WHILE JUMPING|SOLO SALTANDO
ТОЛЬКО ГИТАРОЙ|GUITAR ONLY|SOLO CON GUITARRA
ВООБЩЕ НЕ ТРОГАЙ|DON'T TOUCH ME|NI ME TOQUES
БРОСЬ В МЕНЯ ЧТО-НИБУДЬ|THROW SOMETHING AT ME|TÍRAME ALGO
ТОЛЬКО НЕ ОКНО!|NOT THE WINDOW!|¡LA VENTANA NO!
ЗАКРОЙ ОКНО!|SHUT THE WINDOW!|¡CIERRA LA VENTANA!
ПОЧЕМУ НИКТО НЕ ТРОГАЕТ?|WHY IS NO ONE TOUCHING ME?|¿POR QUÉ NADIE ME TOCA?
ТОЛЬКО НЕ ВСЕ ОКНА СРАЗУ!|NOT ALL WINDOWS AT ONCE!|¡TODAS A LA VEZ NO!
ХОТЯ НЕТ...|ACTUALLY, NO...|MEJOR NO...
Встань слева от Ивана и бей|Stand to the left of Ivan and hit|Ponte a la izquierda de Iván y pega
Встань справа от Ивана и бей|Stand to the right of Ivan and hit|Ponte a la derecha de Iván y pega
Бей в прыжке: {b}, потом {a}|Jump attack: {b}, then {a}|Golpe en salto: {b} y luego {a}
Гитара: 4-й удар серии. Или {b}, вниз и {a}|Guitar: 4th combo hit. Or {b}, down and {a}|Guitarra: golpe 4 del combo. O {b}, abajo y {a}
Не бей! Подожди, он сам раскроется|Don't hit! Wait and he'll drop his guard|¡No pegues! Espera y bajará la guardia
Подбери предмет ({a}) и брось. Или отбей самолётик|Grab an item ({a}) and throw. Or bat a paper plane|Toma un objeto ({a}) y lánzalo. O devuelve un avión
Подойди к окну у стены и бей по ручке: {a}|Go to a window by the wall, hit the handle: {a}|Ve a una ventana y golpea la manija: {a}
Он мёрзнет! Бей как хочешь|He's freezing! Hit any way you like|¡Se congela! Pega como quieras
Раскрылся! Бей как хочешь|He's wide open! Hit any way you like|¡Sin guardia! Pega como quieras
Открой все три окна, пока он не закрыл шарфом|Open all three windows before his scarf shuts them|Abre las tres ventanas antes de que su bufanda cierre
ВОТ!|THAT!|¡ESO!
ТОЧНО!|EXACTLY!|¡EXACTO!
ДА! НЕТ. ДА!|YES! NO. YES!|¡SÍ! NO. ¡SÍ!
ПРАВКИ!|REVISIONS!|¡CAMBIOS!
ПРАВКА ОТКЛОНЕНА|REVISION REJECTED|CAMBIO RECHAZADO
УЧТЕНО!|NOTED!|¡ANOTADO!
СРОЧНО|URGENT|URGENTE
ОСТЫЛ!|COOLED!|¡ENFRIADO!
НЕ ЗАКРОЕШЬ!|NO YOU DON'T!|¡NI HABLAR!
ЗАКЛЕЕНО|TAPED SHUT|PRECINTADA
СВИТЕРОВ: |SWEATERS: |JERSÉIS: 
СВИТЕР |SWEATER |JERSEY 
СВИТЕРА КОНЧИЛИСЬ!|OUT OF SWEATERS!|¡SIN JERSÉIS!
ЧТО-ТО ДУЕТ!|I FEEL A DRAUGHT!|¡HAY CORRIENTE!
ОТКРОЙ ОКНО!|OPEN A WINDOW!|¡ABRE VENTANA!
Я В ДОМИКЕ!|I'M IN MY FORT!|¡EN MI CASITA!
УРАГАН!|HURRICANE!|¡HURACÁN!
ПРЫГАЙ!|JUMP!|¡SALTA!
ДОМИК|FORT|CASITA
АПЧХИ!|ACHOO!|¡ACHÍS!
А...|Ah...|Ah...
А-А...|AH-AH...|AH-AH...
А-А-А...|AH-AH-AH...|AH-AH-AH...
Тут надёжно. Лишь бы не чих...|It's safe in here. As long as nobody snee...|Aquí estoy a salvo. Mientras nadie estor...
А... А-а... А-А-А...|Ah... Ah-ah... AH...|Ah... Ah-ah... AH...
Я точно знаю! Что-то другое!|I know exactly! Something else!|¡Lo tengo claro! ¡Otra cosa!
А почему перестали?|Why did you stop?|¿Y por qué para?
Сделайте ярче. Но спокойнее|Make it brighter. But calmer|Más vivo. Pero más sobrio
Мне нравится. Переделайте|I like it. Redo it|Me gusta. Rehágalo
Как у всех, но уникально|Like everyone's, but unique|Como todos, pero único
Это срочно. Начнём в марте|It's urgent. We start in March|Es urgente. Empezamos en marzo
Покажу племяннику. Он рисует|I'll ask my nephew. He draws|Le pregunto a mi sobrino. Dibuja
Душновато, конечно...|A bit stuffy, of course...|Hace bochorno, claro...
Ай! Кто бросил?!|Ow! Who threw that?!|¡Ay! ¿Quién tiró eso?
Я в домике!|Can't get me, I'm in my fort!|¡Estoy en mi casita!
Просил же не трогать!|I said don't touch!|¡Dije que no me toques!
Этот был любимый! Или тот|That was my favourite! Or that one|¡Ese era mi favorito! O ese otro
Слева было до правок!|Left was before the revisions!|¡La izquierda era antes de los cambios!
И кондиционер тоже!|And the AC too!|¡Y el aire también!
Я же просил закрыть!|I asked you to shut it!|¡Pedí que la cerraran!
Правка мелкая: всё заново|Tiny change: start over|Un cambio pequeñito: todo de nuevo
ТЗ отправил! Ловите!|I've sent the brief! Catch!|¡Briefing enviado! ¡Atrápenlo!
Это всё срочно!|All of it is urgent!|¡Todo es urgente!
Я укатился в отпуск!|Rolling off on holiday!|¡Me voy rodando!
Вот. Уже горло|There. My throat already|Ya está. La garganta
Мне же надует!|I'll catch a chill!|¡Me voy a resfriar!
Температура! Тридцать шесть и шесть!|I'm running a temperature! A normal one!|¡Tengo fiebre! ¡Treinta y seis y medio!
Апчхи! Вот! Я же говорил!|Achoo! See! I told you!|¡Achís! ¿Ve? ¡Lo sabía!
Только не третье!|Not the third one!|¡La tercera no!
Закрыто! Не трогайте!|Shut! Hands off!|¡Cerrada! ¡No tocar!
Но я точно знаю, что меня продует!|But I know I'll catch a cold!|¡Pero sé que me resfriaré!
Двадцать восемь! Нет, тридцать!|Twenty-eight degrees! No, thirty!|¡A veintiocho! ¡No, a treinta!
Так. Строим заново. Но иначе|Right. Rebuild it. Differently|Bien. Otra vez. Distinto
Всё, я в домик!|That's it, fort time!|¡Me voy a mi casita!
Ремонт! Я как раз хотел! Наверное|Renovation! Just what I wanted! Maybe|¡Reforma! ¡Justo lo que quería! Quizás
Заодно приберусь!|I'll tidy up while I'm here!|¡De paso, barro!
О! Вот это нравится... Наверное|Oh! I like that... Probably|¡Oh! Eso me gusta... Quizás
Я на больничном. Ноут со мной|I'm on sick leave. Got my laptop|Estoy de baja. Con el portátil`);
})();

addTR(`ИВАН И НЕ-ИВАН|IVAN AND NOT-IVAN|IVÁN Y NO-IVÁN
ПОКА РУГАЮТСЯ, БЕЙ ОБОИХ|WHILE THEY ARGUE, HIT BOTH|DISCUTEN: ¡PEGA A LOS DOS!
ПРЯЧЬСЯ ЗА СТОЛ!|HIDE BEHIND THE DESK!|¡ESCÓNDETE TRAS LA MESA!
СЮДА!|OVER HERE!|¡AQUÍ!
ЗАКИПЕЛ!|BOILING!|¡HIERVE!
Бей его!|Hit him!|¡Pégale!
Не бей!|Don't hit!|¡No pegues!
Я Иван!|I'm Ivan!|¡Yo soy Iván!
И я! Или нет...|Me too! Or not...|¡Y yo! O no...
Голосуем!|Let's vote!|¡Votemos!
Один против!|One against!|¡Uno en contra!
Договорились!|Deal!|¡Trato hecho!
Ты не я!|You're not me!|¡Tú no eres yo!
Сам ты не я!|No, YOU'RE not me!|¡Tú sí que no eres yo!
Я победил! Или проиграл...|I won! Or lost...|¡He ganado! O perdido...`);
addTR(`БЕЙ ПО ОКНАМ!|HIT THE WINDOWS!|¡A LAS VENTANAS!`);
