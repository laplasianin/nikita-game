// Мини-игра «Подними прод»: оборона серверной от багов. 4 дорожки × 6 клеток, слева серверы и Никита, справа дверь «Бэклог».
// Кофе капает сам. Поставить карточку можно заранее («заказ»): друг придёт, как только хватит кофе.
// Баг дошёл до сервера: Никита «чинит» его гитарой, дорожка чистая, но аптайм падает. Аптайм кончился — прод лёг.
// Устройство: G — состояние партии (Mini2.night.g), CARD — карточки, EN — баги, PLAN — расписание по уровням.
// Знакомства: MEET — тексты карточек, labStart и labStep — живой показ (те же stepUnit и stepBug в отдельном состоянии), G.meet — открытая карточка, игра стоит.
//   Кого игрок уже видел: save2.stat.night = { coffee: 1, … }. Подсказки зависят от того, чем играют: how = mouse | key | touch, см. by3.
// Для ботов: Mini2.night.use(id, r, k), .act(r, k), .hint(id), .g. Mini2.night.lab — кисти, ими же рисует mini-beach.js.
(() => {
  let told = false; // сценка перед первым уровнем: один раз за запуск
  const X0 = 88, Y0 = 64, CW = 56, CH = 42, ROWS = 4, COLS = 6, XR = X0 + CW * COLS, TAU = Math.PI * 2;
  const cx = k => X0 + k * CW + CW / 2, by = r => Y0 + r * CH + 37; // центр клетки и линия подошв

  // ---------- Мастерская спрайтов ----------
  const RAMP = {
    steel: ['#1c1c2c', '#3a3c56', '#646a8a', '#949cb8', '#c8d0e2', '#ffffff'], dark: ['#0e1020', '#1c2036', '#2c3352', '#414b74', '#6472a0'], wood: ['#341a10', '#5c3018', '#8a5026', '#b47438', '#d89c58', '#f4c888'],
    skin: ['#7a3a2a', '#b4684a', '#e09a70', '#f8c49c', '#ffe4c8'], red: ['#4a0c1c', '#8a1a2a', '#c8323a', '#f05c50', '#ff9c84'], blue: ['#141c40', '#243a74', '#3c62ac', '#6494dc', '#a0c8f8'], lilac: ['#2c1848', '#50307c', '#7c54b0', '#a884dc', '#d8c0fa'],
    green: ['#0e2c20', '#1c5a34', '#38943c', '#74cc48', '#d0f88c'], teal: ['#0c2c38', '#14586a', '#2090a0', '#54ccc8', '#c0fff0'], amber: ['#4a1c0c', '#8c4414', '#d07c20', '#f8b83c', '#fff0a0'], pink: ['#4a1038', '#8c2464', '#d0508c', '#ff8cb8', '#ffd4e4'],
    fur: ['#24386f', '#4a78c0', '#7ab0e8', '#a4d4f8', '#dcf2ff'], cream: ['#8a7a70', '#c4b4a0', '#ece0cc', '#fff8ea', '#ffffff'], felt: ['#26242e', '#48464f', '#706e78', '#9a98a0', '#c4c2c8'],
  };
  const tone = (R, k, x, y) => { const v = clamp(k, 0, .999) * (R.length - 1), i = Math.floor(v), f = clamp((v - i - .5) * 2.6 + .5, 0, 1); return R[Math.min(R.length - 1, f > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i)]; };
  const ball = (g, x0, y0, rx, ry, R, gain = 0) => { for (let y = Math.floor(y0 - ry); y <= y0 + ry; y++) for (let x = Math.floor(x0 - rx); x <= x0 + rx; x++) { const u = (x - x0) / rx, v = (y - y0) / ry, q = u * u + v * v; if (q <= 1) g.p(x, y, tone(R, .22 + Math.max(0, -u * .5 - v * .6 + Math.sqrt(1 - q) * .62) * .72 + gain, x, y)); } return g; };
  const cyl = (g, x0, y0, w, h, R, gain = 0) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + .5) / w; g.p(x0 + x, y0 + y, tone(R, .18 + .8 * Math.pow(Math.max(0, Math.sin(Math.min(1, u * 1.25 + .08) * 3)), 1.2) + gain, x0 + x, y0 + y)); } return g; };
  const lay = (g, fn, line = INK) => { const q = new Px(g.w, g.h); fn(q); if (line) q.outline(line); for (let i = 0; i < q.d.length; i++) if (q.d[i]) g.d[i] = q.d[i]; return g; };
  const limb = (g, P, R, t) => { for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, b_] = P[i + 1], n = Math.ceil(Math.hypot(bx - ax, b_ - ay)) || 1; for (let j = 0; j <= n; j++) { const x = ax + (bx - ax) * j / n, y = ay + (b_ - ay) * j / n; for (let a = -t; a <= t; a++) for (let b = -t; b <= t; b++) if (a * a + b * b <= t * t + .4) g.p(x + a, y + b, tone(R, .55 - (a + b) / t * .22, Math.round(x + a), Math.round(y + b))); } } };
  const memo = f => { const m = new Map(); return (...a) => { const k = a.join(); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); }; };
  // Ленивец лежит на боку, голова слева: общий для серверной и пляжа. d — помятость 0..2, f — вдох
  const slothLie = (g, x, y, f, d = 0) => {
    lay(g, q => { ball(q, x + 27, y + 13 - f * .5, 14, 9.5 + f * .5, RAMP.fur); limb(q, [[x + 36, y + 17], [x + 44, y + 20]], RAMP.fur, 2.6); limb(q, [[x + 24, y + 19], [x + 17, y + 21]], RAMP.fur, 2.4); });
    ball(g, x + 25, y + 17, 7, 4, RAMP.cream, -.05);
    lay(g, q => ball(q, x + 11, y + 12, 9.5, 8.5, RAMP.fur, .04)); ball(g, x + 10, y + 13, 7.4, 5.8, RAMP.cream, .1);
    g.l(x + 3, y + 15, x + 6, y + 12, '#24386f', 3).l(x + 16, y + 15, x + 14, y + 12, '#24386f', 3); g.r(x + 9, y + 13, 3, 2, '#24386f');
    if (d > 1) { g.r(x + 5, y + 12, 2, 2, '#ffffff').r(x + 14, y + 12, 2, 2, '#ffffff'); g.r(x + 8, y + 16, 5, 1, '#24386f'); } else { g.l(x + 7, y + 16, x + 9, y + 17, '#24386f').l(x + 10, y + 17, x + 13, y + 16, '#24386f'); if (f) g.r(x + 9, y + 17, 2, 2, '#c05070'); }
    if (d) { g.l(x + 24, y + 6, x + 29, y + 10, '#fff4dc', 2).l(x + 29, y + 6, x + 24, y + 10, '#fff4dc', 2); }
  };

  const DW = 64, DH = 56, DX = 32, DY = 52; // клетка защитника и опора; рисуются с масштабом .75
  // Кофемашина: n 0..4 — сколько налилось, f — пар и подмигивание
  const A_coffee = (f, n) => spr(DW, DH, g => {
    lay(g, q => { cyl(q, 11, 44, 42, 7, RAMP.dark, .1); q.r(11, 44, 42, 1, RAMP.steel[3]); q.r(13, 51, 5, 2, INK); q.r(46, 51, 5, 2, INK); });
    lay(g, q => { cyl(q, 12, 14, 40, 14, RAMP.red, .04); q.r(12, 26, 40, 2, RAMP.red[1]); q.r(12, 14, 40, 2, RAMP.red[4]); cyl(q, 12, 28, 11, 16, RAMP.red, -.04); });
    lay(g, q => { cyl(q, 15, 9, 34, 5, RAMP.steel); q.r(15, 9, 34, 1, '#ffffff'); }); lay(g, q => { cyl(q, 20, 3, 9, 6, RAMP.cream); q.r(29, 4, 3, 3, RAMP.cream[1]); cyl(q, 35, 3, 9, 6, RAMP.cream); q.r(44, 4, 3, 3, RAMP.cream[1]); });
    lay(g, q => { q.r(28, 28, 18, 4, RAMP.steel[3]); q.r(28, 28, 18, 1, '#ffffff'); q.r(34, 32, 6, 2, RAMP.steel[1]); q.r(46, 29, 9, 3, RAMP.wood[2]); });
    if (n > 0 && n < 4) g.r(36, 34, 2, 5, '#6a3418'); lay(g, q => { q.r(30, 37, 14, 7, '#fff8ea'); q.r(44, 39, 3, 3, '#e0d0bc'); q.r(31, 43, 12, 1, '#c4b4a0'); }); if (n) g.r(31, 43 - n - 1, 12, n + 1, '#7a3c1a').r(31, 43 - n - 1, 12, 1, '#d8a060');
    for (const x of [19, 31]) { g.r(x, 17, 7, 7, '#fff8ea'); if (f && x === 31) g.r(x, 20, 7, 2, INK); else g.r(x + 2, 19, 4, 4, INK).p(x + 3, 19, '#ffffff'); } g.r(44, 18, 4, 4, n > 3 ? '#a8ff70' : '#ffd84a'); g.r(26, 25, 5, 1, INK);
  });
  const A_sloth = (d, f) => spr(DW, DH, g => { lay(g, q => { ball(q, 13, 45, 12, 6, RAMP.cream, .05); if (d > 0) q.l(4, 42, 9, 47, '#c4b4a0', 2); }); lay(g, q => { for (let j = 0; j < 4; j++) q.r(18 + j, 47 + j, 42 - j, 1, j ? '#d0508c' : '#ff8cb8'); }); slothLie(g, 8, 28, f, d); if (d > 0) for (const [x, y] of [[3, 34], [2, 50], [58, 41]]) g.r(x, y, 3, 2, '#ffffff'); });
  // Геннадий, старший смены: 0–1 стоит, 2 берёт под локоток, 3 выносит, 4 перерыв на табурете
  const A_gena = p => spr(DW, DH, g => {
    const D = RAMP.dark, y = p === 1 ? 1 : 0, sit = p === 4 ? 6 : 0, b = p === 2 ? -2 : p === 3 ? 4 : 0;
    if (sit) lay(g, q => { q.r(20, 43, 20, 3, RAMP.wood[4]); q.r(22, 46, 3, 7, RAMP.wood[2]); q.r(35, 46, 3, 7, RAMP.wood[2]); });
    lay(g, q => { if (sit) { limb(q, [[27, 42], [41, 43], [42, 50]], D, 3); limb(q, [[33, 42], [46, 43], [47, 50]], D, 3); q.r(39, 50, 8, 3, INK); q.r(45, 50, 8, 3, '#2a1c30'); } else { limb(q, [[26, 40], [p === 3 ? 20 : 25, 50]], D, 3.4); limb(q, [[36, 40], [p === 3 ? 41 : 37, 50]], D, 3.4); q.r(p === 3 ? 16 : 21, 50, 9, 3, '#2a1c30'); q.r(p === 3 ? 38 : 34, 50, 9, 3, '#2a1c30'); } });
    const Y = y + sit; lay(g, q => { ball(q, 31 + b, 32 + Y, 13, 12.5, ['#14162a', '#262a4a', '#3c4270', '#5a64a0', '#8a94c8']); }); g.poly([[28 + b, 22 + Y], [38 + b, 22 + Y], [34 + b, 31 + Y]], '#ffffff'); g.l(34 + b, 24 + Y, 34 + b, 31 + Y, '#c8323a', 2); g.r(23 + b, 28 + Y, 5, 4, '#ffd84a').r(24 + b, 29 + Y, 3, 1, '#a07014'); g.r(20 + b, 39 + Y, 23, 2, INK).r(30 + b, 39 + Y, 4, 2, '#ffd84a');
    lay(g, q => ball(q, 32 + b, 15 + Y, 9, 8.5, RAMP.skin, .04)); g.r(29 + b, 13 + Y, 4, 4, '#ffffff').r(36 + b, 13 + Y, 4, 4, '#ffffff'); if (p === 1 || sit) g.r(29 + b, 13 + Y, 4, 2, RAMP.skin[2]).r(36 + b, 13 + Y, 4, 2, RAMP.skin[2]); g.r(31 + b, 15 + Y, 2, 2, INK).r(38 + b, 15 + Y, 2, 2, INK); g.l(28 + b, 18 + Y, 31 + b, 19 + Y, RAMP.skin[1]); lay(g, q => { ball(q, 34 + b, 20 + Y, 6, 2.3, RAMP.felt, .35); });
    lay(g, q => { q.r(23 + b, 8 + Y, 19, 4, '#1c2036'); q.r(23 + b, 10 + Y, 19, 1, '#ffd84a'); q.r(33 + b, 11 + Y, 12, 2, INK); ball(q, 31 + b, 5 + Y, 12, 4.4, ['#14162a', '#262a4a', '#3c4270', '#5a64a0', '#8a94c8'], .05); }); g.r(32 + b, 5 + Y, 4, 3, '#ffd84a');
    const arm = P => lay(g, q => { limb(q, P, ['#14162a', '#262a4a', '#3c4270', '#5a64a0', '#8a94c8'], 3); ball(q, ...P[P.length - 1], 3.4, 3.4, RAMP.skin, .1); });
    if (p === 2) { arm([[22, 27], [15, 32], [14, 24]]); arm([[38, 28], [44, 34], [50, 32]]); } else if (p === 3) { arm([[28, 27], [42, 25], [56, 22]]); arm([[40, 29], [48, 32], [58, 28]]); } else if (sit) { arm([[21, 34], [16, 42], [20, 47]]); arm([[40, 34], [46, 38], [44, 31]]); lay(g, q => { q.r(42, 24, 7, 6, '#ffffff'); q.r(43, 24, 5, 1, '#7a3c1a'); }); } else { arm([[20, 28 + y], [16, 36 + y], [23, 39 + y]]); arm([[42, 28 + y], [47, 36 + y], [40, 39 + y]]); }
  });
  // Сервер на краю дорожки: s 0 жив, 1 устал, 2 лежит; f — мигание
  const A_rack = (s, f) => spr(48, 58, g => {
    lay(g, q => { for (let y = 0; y < 50; y++) for (let x = 0; x < 34; x++) q.p(6 + x, 4 + y, tone(RAMP.dark, .72 - x / 70 - (y < 2 ? -.2 : 0), x, y)); q.r(8, 54, 6, 2, INK); q.r(32, 54, 6, 2, INK); q.r(40, 6, 3, 46, RAMP.dark[0]); });
    lay(g, q => { q.r(9, 8, 28, 17, s > 1 ? '#201018' : s ? '#4a3a10' : '#0c4438'); }); const E = s > 1 ? '#ff5a4a' : s ? '#ffd84a' : '#8cffb0';
    if (s > 1) for (const x of [15, 27]) g.l(x, 12, x + 4, 16, E).l(x + 4, 12, x, 16, E); else for (const x of [15, 27]) g.r(x, 12, 4, f ? 1 : 5, E); if (s > 1) g.l(18, 22, 22, 19, E).l(23, 19, 27, 22, E); else if (s) g.r(19, 20, 8, 1, E); else g.l(18, 19, 21, 21, E).l(24, 21, 27, 19, E).r(21, 21, 4, 1, E);
    for (let i = 0; i < 4; i++) { const y = 28 + i * 6; lay(g, q => { q.r(9, y, 28, 4, RAMP.steel[1]); q.r(9, y, 28, 1, RAMP.steel[2]); }); for (let j = 0; j < 4; j++) g.r(11 + j * 3, y + 1, 2, 2, s > 1 ? (f && i === 1 && j === 1 ? '#ff5a4a' : '#40303a') : rnd(i * 5 + j + f * 9) > .4 ? (s && j > 1 ? '#ffb030' : '#6cf08c') : '#1c5a34'); g.r(27, y + 1, 8, 2, INK); }
  });
  // Баги смотрят влево. m: 0–1 шаг, 2 кусает, 3 спит кверху лапами, 4 сомневается. Клетка 64×52, опора (32,47)
  const BX = 32, BY = 47;
  const eyes = (g, x, y, m, s = 1) => { for (const a of [0, 8 * s]) { const X = Math.round(x + a); if (m === 3) { g.l(X, y + 1, X + 2, y + 3, INK).l(X + 3, y + 3, X + 5, y + 1, INK); continue; } g.e(X + 3, y + 3, 3.4, 4, '#ffffff'); if (m === 4) g.r(X + 3, y, 3, 3, INK); else g.r(X + 1, y + 2, 3, 4, INK).p(X + 2, y + 2, '#ffffff'); } };
  const legs = (g, X, y, m, R) => X.forEach((x, i) => { const d = m === 1 ? (i & 1 ? 2 : -2) : m === 0 ? (i & 1 ? -2 : 2) : 0; lay(g, q => { limb(q, [[x, y - 5], [x + d, y]], R, 1.4); q.r(x + d - 3, y, 5, 2, R[0]); }); });
  const horn = (g, x, y, dx, R) => { lay(g, q => { q.l(x, y, x + dx, y - 7, R[1], 2); ball(q, x + dx, y - 9, 2.4, 2.4, R, .3); }); };
  const B_bug = (v, m, mini) => spr(64, 52, g => {
    const R = [RAMP.green, RAMP.teal, RAMP.amber, RAMP.pink, RAMP.lilac][v]; if (m === 3) g.flip = 1; legs(g, mini ? [27, 36] : [22, 32, 42], 46, m, R);
    if (mini) { lay(g, q => { ball(q, 36, 36, 11, 9, R); }); g.l(36, 28, 37, 44, R[1]); g.r(41, 33, 3, 3, R[1]); horn(g, 22, 28, -3, R); horn(g, 28, 27, 3, R); lay(g, q => ball(q, 25, 35, 9, 8.5, R, .1)); eyes(g, 17, 30, m, .9); g.r(21, 39, m === 2 ? 5 : 4, m === 2 ? 4 : 1, INK); return; }
    lay(g, q => { ball(q, 37, 31, 18, 14, R); }); for (let j = 19; j < 45; j++) if (g.get(38, j)) g.p(38 + Math.round((j - 31) * .04), j, R[0]).p(39, j, R[4]); for (const [x, y, r] of [[29, 25, 2.6], [46, 26, 3], [32, 37, 2.4], [47, 36, 2.2]]) g.e(x, y, r, r, R[1], R[0]);
    horn(g, 14, 22, -4, R); horn(g, 21, 20, 2, R); lay(g, q => { ball(q, 18, 31, 11.5, 10.5, R, .12); }); eyes(g, 9, 25, m); g.p(8, 35, RAMP.pink[3]).r(25, 34, 2, 2, RAMP.pink[3]);
    if (m === 2) { g.r(12, 35, 9, 5, '#4a1020').r(13, 35, 2, 2, '#ffffff').r(18, 35, 2, 2, '#ffffff'); } else if (m === 4) g.e(15.5, 37, 2, 2, INK); else { g.l(12, 36, 14, 37, INK).r(14, 37, 4, 1, INK).l(18, 37, 20, 36, INK); g.r(15, 38, 2, 2, '#ffffff'); }
  });
  // Двойной: две головы в разные стороны и застёжка посередине
  const B_twin = m => spr(64, 52, g => {
    const A = RAMP.pink, L = RAMP.lilac; legs(g, [20, 28, 37, 45], 46, m, A); lay(g, q => { ball(q, 25, 32, 13, 13, A); ball(q, 40, 32, 13, 13, L); }); for (let y = 20; y < 45; y++) g.r(32, y, 2, 1, y & 1 ? '#ffe060' : INK); g.r(31, 18, 4, 4, '#ffe060');
    horn(g, 11, 22, -4, A); horn(g, 17, 20, 1, A); horn(g, 48, 20, 0, L); horn(g, 53, 22, 4, L); lay(g, q => ball(q, 14, 31, 10, 9.5, A, .12)); lay(g, q => ball(q, 51, 31, 10, 9.5, L, .12)); eyes(g, 6, 26, m, .95); 
    if (m === 3) eyes(g, 44, 26, 3, .95); else for (const X of [45, 53]) { g.e(X + 2, 29, 3.2, 4, '#ffffff'); g.r(X + 2, 28, 3, 4, INK).p(X + 3, 28, '#ffffff'); }
    if (m === 2) g.r(10, 36, 7, 4, '#4a1020').r(11, 36, 2, 2, '#ffffff'); else g.l(9, 36, 12, 37, INK).l(12, 37, 16, 36, INK); g.r(49, 37, 5, 1, INK);
  });
  // Большой баг: старый, с седой бородой, тростью и заплатой. Клетка 84×72, опора (42,67)
  const B_fri = (m, s) => spr(84, 72, g => {
    const R = ['#2a1018', '#5a2430', '#8c4040', '#bc6a54', '#e8a878']; legs(g, [30, 42, 54, 65], 66, m, R); lay(g, q => ball(q, 52, 42, 26, 23, R)); for (let j = 21; j < 65; j++) if (g.get(54, j)) g.p(54 + Math.round((j - 42) * .05), j, R[0]).p(55, j, R[4]); for (const [x, y, q] of [[42, 30, 4], [66, 33, 4.4], [64, 52, 3.6]]) g.e(x, y, q, q, R[1], R[0]);
    lay(g, q => { q.poly([[40, 42], [54, 38], [58, 51], [44, 55]], '#6494dc'); }); for (let i = 0; i < 4; i++) g.l(41 + i * 4, 40 - i, 42 + i * 4, 43 - i, '#fff8ea').l(45 + i * 4, 52 - i, 46 + i * 4, 55 - i, '#fff8ea'); g.l(45, 47, 53, 45, '#a0c8f8');
    lay(g, q => { q.l(19, 26, 13, 15, R[1], 2); ball(q, 12, 13, 2.6, 2.6, R, .3); q.l(27, 24, 31, 15, R[1], 2); q.l(31, 15, 36, 17, R[1], 2); ball(q, 37, 18, 2.6, 2.6, R, .3); }); lay(g, q => ball(q, 23, 37, 14.5, 13, R, .14));
    if (m === 3) eyes(g, 13, 32, 3, 1.3); else for (const x of [12, 24]) { g.e(x + 3, 36, 4, 4.4, '#ffffff'); g.r(x + 1, 35, 3, 4, INK).p(x + 1, 35, '#ffffff'); } lay(g, q => { q.l(9, 31, 18, 29, '#ffffff', 3); q.l(23, 29, 32, 31, '#ffffff', 3); }, '#8a94a8');
    lay(g, q => { q.poly([[10, 43], [22, 41], [35, 43], [33, 52], [27, 60], [22, 65], [17, 59], [12, 52]], '#dce4f0'); for (let i = 0; i < 5; i++) q.l(14 + i * 4, 46, 19 + i * 1.6, 60, i & 1 ? '#ffffff' : '#a8b4c8'); }); g.r(17, 45, 11, m === 2 ? 6 : m === 3 ? 1 : 3, '#4a1020'); if (m === 2) g.r(19, 45, 3, 2, '#ffffff'); lay(g, q => ball(q, 21, 40, 3.4, 2.8, RAMP.red, .15));
    const k = s ? 2 : 0; if (m !== 3) lay(g, q => { q.l(5 - k, 40, 6, 67, RAMP.wood[4], 3); q.l(5 - k, 40, 10 - k, 37, RAMP.wood[4], 3); q.l(10 - k, 37, 13 - k, 41, RAMP.wood[4], 3); limb(q, [[30, 53], [18, 54], [7 - k, 47]], R, 1.8); });
  });
  const ART_D = { coffee: memo(A_coffee), sloth: memo(A_sloth), rack: memo(A_rack), gena: memo(A_gena), bug: memo((v, m) => B_bug(v, m)), mini: memo((v, m) => B_bug(v, m, 1)), twin: memo(B_twin), fri: memo(B_fri) };
  const O = {
    cup: memo(() => spr(16, 14, g => { g.r(2, 4, 9, 8, '#fff8ea'); g.r(11, 6, 3, 1, '#ece0cc').r(13, 6, 1, 4, '#ece0cc').r(11, 9, 3, 1, '#ece0cc'); g.r(2, 4, 9, 3, '#7a3c1a').r(3, 4, 7, 1, '#d8a060'); g.r(3, 11, 7, 1, '#c4b4a0'); })),
    lunch: memo(() => spr(24, 18, g => { g.r(2, 7, 19, 8, '#e8781c').r(2, 7, 19, 2, '#ffb050').r(2, 13, 19, 2, '#a04c10'); g.r(2, 3, 19, 4, '#fff8ea').r(2, 3, 19, 1, '#ffffff'); g.r(9, 1, 5, 2, '#c4b4a0'); g.r(10, 9, 4, 3, '#fff0a0'); })),
    zz: memo(() => spr(10, 10, g => { g.r(2, 1, 6, 2, '#c8e8ff').r(2, 7, 6, 2, '#c8e8ff').l(7, 3, 2, 6, '#9cc8f8', 2); })),
    shade: memo(w => { const h = Math.max(4, Math.round(w * .24)), k = mkCanvas(w, h), x = k.getContext('2d'); x.fillStyle = 'rgba(8,6,20,.42)'; for (let j = 0; j < h; j++) { const u = (j + .5 - h / 2) / (h / 2), q = Math.round(w / 2 * Math.sqrt(1 - u * u)); x.fillRect(w / 2 - q, j, q * 2, 1); } return k; }),
  };

  // ---------- Рисование с ровным нецелым масштабом: копия под физические пиксели хранится в кэше ----------
  const scaled = new Map();
  function fit2(im, k) { let m = scaled.get(im); if (!m) scaled.set(im, m = {}); if (m[k]) return m[k]; const w = Math.max(1, Math.round(im.width * k * 2)), h = Math.max(1, Math.round(im.height * k * 2)), o = mkCanvas(w, h), x = o.getContext('2d'); if (Number.isInteger(k * 2)) { x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, w, h); } else { const n = k * 2 < 1 ? 1 : 4, b = mkCanvas(im.width * n, im.height * n), y = b.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(im, 0, 0, b.width, b.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, w, h); } return m[k] = o; }
  const H = v => Math.round(v * 2) / 2;
  function put(im, x, y, ax, ay, o = {}) {
    const k = o.k || .75; let s = fit2(im, k); if (o.white && typeof whiteOf === 'function') s = whiteOf(s);
    const dx = -H(ax * k), dy = -H(ay * k); if (!o.rot && !o.sx && !o.sy && (o.face || 1) > 0) return c.drawImage(s, H(x) + dx, H(y) + dy, s.width / 2, s.height / 2);
    c.save(); c.translate(H(x), H(y)); if (o.rot) c.rotate(o.rot); c.scale((o.face || 1) * (o.sx || 1), o.sy || 1); c.drawImage(s, dx, dy, s.width / 2, s.height / 2); c.restore();
  }
  const shade = (x, y, w) => { const s = O.shade(Math.round(w)); c.drawImage(s, Math.round(x - w / 2), Math.round(y - s.height / 2)); };
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  function frameBox(x, y, w, h, col) { rect(x, y, w, 1, col); rect(x, y + h - 1, w, 1, col); rect(x, y, 1, h, col); rect(x + w - 1, y, 1, h, col); }
  // Кадр друга вырезается из листа один раз
  const cut = memo((id, f) => { const k = mkCanvas(192, 192); k.getContext('2d').drawImage(friendSheet(id), f % 4 * 192, (f >> 2) * 192, 192, 192, 0, 0, 192, 192); return k; });
  const pal = (id, f) => { const s = friendSheet(id); return s && s.complete !== false && (s.naturalWidth || s.width) ? cut(id, f) : null; };

  // ---------- Фон: серверная. Считается один раз ----------
  const bg = memo(() => {
    const k = mkCanvas(VW, VH), x = k.getContext('2d'), im = x.createImageData(VW, VH), mats = {}, M = s => mats[s] || (mats[s] = hex(s));
    for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) {
      const bay = BAYER[(j & 3) * 4 + (i & 3)]; let m = '#141828', L = 1, cy = 0;
      if (j < Y0) { // дальняя стена: стойки с огоньками, сверху короб с кабелями
        const u = (i + 6) % 34, n = Math.floor((i + 6) / 34), v = j - 42; m = u < 2 || u > 31 ? '#0c0e1a' : '#262c46'; if (u > 3 && u < 30 && v > 0 && v % 5 < 3) m = v % 5 === 0 ? '#3a4468' : '#1c2136'; if (u > 5 && u < 18 && v > 0 && v % 5 === 1 && (u & 1) && rnd(n * 31 + (v / 5 | 0) * 7 + u) > .55) { m = ['#5cf08c', '#54ccc8', '#ffb84a'][Math.floor(rnd(n + v * u) * 3)]; L = 1.2; } if (j > Y0 - 3) m = '#0c0e1a';
      } else if (j >= Y0 + CH * ROWS) m = '#0e1020';
      else { // фальшпол: плитки 28×21, между дорожками светится кабель
        const fy = j - Y0, r = Math.floor(fy / CH), ly = fy % CH, q = Math.floor((i - X0) / CW), a = ((i - X0) % 28 + 28) % 28, b = ly % 21, id = r * 97 + Math.floor((i - X0) / 28) * 13 + (ly / 21 | 0) * 5, chk = i >= X0 && i < XR ? (r + q) & 1 : 0;
        m = a === 0 || b === 0 ? '#39456a' : a === 27 || b === 20 ? '#222a48' : rnd(id) > .86 && a > 4 && a < 24 && b > 4 && b < 17 && a % 4 < 2 && b % 4 < 2 ? '#1a2038' : ['#4e5c86', '#535f8c', '#495680'][Math.floor(rnd(id * 3) * 3)]; L = chk ? .84 : 1.06;
        if (ly < 2) { m = '#101426'; L = 1; } if (ly === 1 && (i + r * 11) % 14 < 9) m = ['#2a8a9a', '#7a4ab0', '#2a9a5a', '#b06a2a'][r]; cy = Math.max(0, 1 - Math.abs(i - 60) / 110) * .22 + Math.max(0, 1 - (j - Y0) / 60) * .14;
        if (i >= XR) { L *= Math.max(.12, 1 - (i - XR) / 46); }
      }
      const q = Math.floor((L + cy) * 14 + bay) / 14, C = M(m); im.data.set([C[0] * q, C[1] * (q + cy * .3), C[2] * (q + cy * .5), 255], (j * VW + i) * 4);
    }
    x.putImageData(im, 0, 0);
    // Дверь «Бэклог»: косяк и темнота за ней
    x.fillStyle = '#05060e'; x.fillRect(XR + 30, Y0, 26, CH * ROWS); x.fillStyle = '#8a5a2a'; x.fillRect(XR + 25, Y0 - 6, 5, CH * ROWS + 6); x.fillStyle = '#d89c58'; x.fillRect(XR + 25, Y0 - 6, 1, CH * ROWS + 6);
    for (let q = 0; q < 26; q++) { x.fillStyle = q & 1 ? '#f8c83c' : '#1a1420'; x.fillRect(XR - 1, Y0 + q * 6.5, 2, 6.5); }
    return k;
  });

  // ---------- Карточки, баги, расписание ----------
  // cost кофе, cd перезарядка (кадры), hp стойкость
  const CARD = {
    coffee: { n: 'Кофемашина', d: 'варит кофе: на него зовут друзей', cost: 50, cd: 150, hp: 60 }, vadim: { n: 'Дядя Вадим', d: 'кидает обеды: баг наелся и уснул', cost: 75, cd: 130, hp: 80 },
    sloth: { n: 'Ленивец', d: 'спит поперёк дороги, баги упираются', cost: 50, cd: 330, hp: 340 }, gena: { n: 'Геннадий', d: 'выносит багов. Устал: дай ему кофе', cost: 125, cd: 300, hp: 160 }, ivan: { n: 'Иван-Не-Иван', d: 'отговаривает багов: они идут назад', cost: 75, cd: 300, hp: 90 }, kir: { n: 'Кирюшка', d: 'сильно бьёт багов. Устал: дай кофе', cost: 125, cd: 300, hp: 160 },
  };
  // В сюжете Кирюшка ещё не друг: на первом уровне багов выводит Геннадий. Дальше, из автоматов, бьёт Кирюшка
  const heavy = lv => lv > 1 ? 'kir' : 'gena', isHeavy = id => id === 'kir' || id === 'gena', NORM = 25, SHARE = 20;
  // hp — сколько обедов до сна, sp — скорость, dmg/cd — укус
  const EN = { bug: { hp: 3, sp: .46, dmg: 10, cd: 40, w: 26 }, twin: { hp: 3, sp: .4, dmg: 10, cd: 40, w: 30 }, mini: { hp: 2, sp: .62, dmg: 6, cd: 34, w: 18 }, fri: { hp: 13, sp: .6, dmg: 45, cd: 46, w: 40 } };
  // Первый уровень расписан по секундам, новое приходит по одному; дальше волны считает gen()
  const PLAN1 = [[14, 'bug', 1], [21, 'bug', 2], [27, 'bug', 1], [31, 'bug', 0], [36, 'bug', 2], [40, 'twin', 1], [45, 'bug', 3], [47.5, 'bug', 0], [49.3, 'twin', 2], [51.8, 'bug', 3], [53.7, 'bug', 1], [55.5, 'twin', 0], [56.8, 'bug', 1], [58, 'bug', 2], [59.3, 'bug', 3], [60.5, 'twin', 2], [62.4, 'fri', 1], [63.2, 'twin', 0], [63.6, 'bug', 3], [64.2, 'twin', 2], [64.8, 'bug', 0], [65.4, 'twin', 3], [66.1, 'bug', 1], [66.7, 'twin', 2], [67.3, 'bug', 0], [67.9, 'twin', 3], [68.3, 'bug', 1], [68.6, 'twin', 0]];
  const OPEN1 = { coffee: 0, vadim: 7, sloth: 24, ivan: 38, gena: 46 }, LEN = [69, 92, 100];
  function gen(lv) { // 2: пятница дважды, 3: пятница весь вечер
    const L = [], T = LEN[lv - 1], N = lv === 2 ? 24 : 44; let bag = [], last = -1; const row = () => { if (!bag.length) bag = [0, 1, 2, 3]; let i = ri(0, bag.length - 1); if (bag[i] === last && bag.length > 1) i = (i + 1) % bag.length; return last = bag.splice(i, 1)[0]; };
    for (let i = 0; i < N; i++) { const k = i / (N - 1), t = 13 + (T - 13) * Math.pow(k, lv === 2 ? .8 : .72); L.push([t, i > 3 && i % (lv === 2 ? 4 : 3) === 1 ? 'twin' : 'bug', row()]); } for (const f of lv === 2 ? [.6, .95] : [.36, .58, .76, .9, .97]) L.push([T * f, 'fri', row()]); return L.sort((a, b) => a[0] - b[0]);
  }
  const BUG_SAY = { bug: ['Меня никто не проверял!', 'Я тут три года живу!'], twin: ['Меня уже чинили! Два раза!'], mini: ['И нас чинили!'], fri: ['Я ВРЕМЕННОЕ РЕШЕНИЕ!'] };
  const twice = (o, s, n) => { const q = G.said = G.said || {}; if ((q[s] = (q[s] || 0) + 1) < 3) say2(o, s, n); }; // дважды смешно, дальше молча
  const CHEER = { vadim: ['Кушай, кушай!', 'Голодный, вот и ломаешь!', 'Добавки?'], ivan: ['А может, не надо?', 'Тут сквозит. Из сервера.'], sloth: ['Понимаю его.'], kir: ['Раз!', 'И ещё раз!'], gena: ['Летим аккуратно!', 'Осторожно, ступенька!', 'Хорошего вечера!'] }, DOUBT = ['И правда...', 'Зачем я?', 'Пойду уточню'];
  let G = null, quiet = false; // quiet: идёт показ на карточке знакомства
  // Чем играют прямо сейчас: от этого зависят подсказки
  let how = TOUCH ? 'touch' : 'mouse'; const by3 = (mouse, key, touch) => ({ mouse, key, touch }), told3 = s => typeof s === 'string' ? s : s[how];
  addEventListener('pointerdown', e => { how = e.pointerType === 'mouse' ? 'mouse' : 'touch'; }, true); addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 1) how = 'mouse'; }, true);
  addEventListener('keydown', e => { if (KEY1[e.code] && !['esc', 'm'].includes(KEY1[e.code]) || /^(Digit|Numpad)\d$/.test(e.code)) how = 'key'; }, true);
  const S = (n, ...a) => { if (quiet) return; const f = Sound.sfx[n]; if (f) f(...a); };
  const spark = (x, y, k, life = 20, o = {}) => { if (G.fx.length < 160) G.fx.push({ x, y, k, t: 0, life, ...o }); };
  const say2 = (e, s, n = 80) => { if (quiet) return; e.bub = s; e.bubT = n; };
  const banner2 = (s, n = 110, col = '#ffd84a', sub = '') => { G.ban = { s, n, m: n, col, sub }; };
  const alive = e => !e.out, inRow = r => G.en.filter(e => e.r === r && !e.out), units = () => G.grid.flat().filter(Boolean), has = id => units().filter(u => u.id === id);

  function blank(lv) { const all = lv > 1;
    return { lv, t: 0, cof: [50, 150, 100][lv - 1], shown: [50, 150, 100][lv - 1], cards: ['coffee', 'vadim', 'sloth', 'ivan', heavy(lv)].map(id => ({ id, ...CARD[id], left: 0, open: all || id === 'coffee', born: all ? 99 : 0, used: 0 })), sel: 0, r: 1, k: 0, rep: {}, grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)), en: [], fx: [], up: 100, falls: 0, hurt: [0, 0, 0, 0], warn: [0, 0, 0, 0], drip: 240, q: [], n0: 0, order: null, drag: null, shake: 0, stop: 0, bump: 0, no: 0, lose: 0, win: 0, tip: '', tipT: 0, seen: {}, ban: null, nik: { r: 1, y: by(1), t: 99, q: [] }, idle: 0, moved: 0, waves: [], meet: null, meets: [], hov: null, off: false, deny: null, mute: false };
  }
  function start(lv) {
    lv = clamp(lv | 0 || 1, 1, 3); const all = lv > 1; G = Mini2.night.g = blank(lv); G.mute = MiniDemo.on;
    const flip = ri(0, 1); G.q = (all ? gen(lv) : PLAN1.map(([t, k, r]) => [t, k, flip ? 3 - r : r])).map(([t, kind, r]) => ({ at: Math.round(t * 60), kind, r })); G.n0 = G.q.length; if (flip && !all) { G.r = 2; G.nik.r = 2; G.nik.y = by(2); }
    if (!all && !told && !MiniDemo.on) { told = true; say([['kir', 'Прод лежит.'], ['sloth', 'Понимаю его.'], ['nik', 'Кто лежит?'], ['kir', 'Сайт. Для всех. Поднимаем до шести.']]); }
    tip(all ? 'Сначала кофе, потом друзья' : by3('Кликни клетку, где стрелка', 'Жми {a}. Мышью проще: кликни клетку', 'Тапни клетку, где стрелка'), 500);
    if (all) G.cards.filter(q => fresh1(q.id)).slice(0, 3).forEach(q => meet(q.id)); else meet('coffee');
  }
  const tip = (s, n = 300) => { G.tip = s; G.tipT = n; }, once = (k, s, n = 320) => { if (!G.seen[k]) { G.seen[k] = 1; tip(s, n); return true; } };

  // --- Карточки ---
  const card = id => G.cards.find(q => q.id === id), cardOk = q => q.open && G.cof >= q.cost && q.left <= 0;
  const cellOk = (r, k) => r >= 0 && r < ROWS && k >= 0 && k < COLS && !G.grid[r][k];
  function use(id, r, k) {
    const q = card(id); if (!q || !q.open || G.lose || G.win || !cellOk(r, k)) { nope(G.grid[r] && G.grid[r][k] ? 'Тут занято' : '', r, k); return false; }
    if (!cardOk(q)) { G.order = { id, r, k }; S('tick'); once('order', 'Заказ принят! Встанет сюда сам'); return false; }
    G.cof -= q.cost; q.left = q.cd; q.used++; if (G.order && G.order.r === r && G.order.k === k) G.order = null;
    G.grid[r][k] = { id, r, k, x: cx(k), y: by(r), hp: q.hp, max: q.hp, t: 0, born: 0, cd: id === 'coffee' ? 240 : id === 'ivan' ? 30 : 20, act: 0, flash: 0, n: 0, need: 0 };
    S('land'); S(id === 'sloth' ? 'sloth' : 'clank'); for (let j = 0; j < 5; j++) spark(cx(k) - 16 + j * 8, by(r) - 1, 'dust', 16 + j, { vx: (j - 2) * .5 }); if (CHEER[id] && (q.used === 1 || rng() < .25)) twice(G.grid[r][k], CHEER[id][0], 70);
    if (G.lv === 1 && q.used === 1) { if (id === 'coffee') { tip('Кофе капает сам. На него зовут друзей', 300); const v = G.q[0]; if (v) v.at = Math.min(v.at, Math.max(G.t + 480, 600)); } if (id === 'vadim') tip('Сытый баг тяжелеет, а потом спит', 300); if (id === 'gena') tip('Вынесет пятерых и попросит кофе', 300); }
    return true;
  }
  const nope = (s, r, k) => { G.no = 14; S('bad'); if (s) G.deny = { s, r, k, n: 70 }; };
  function gain(n, x, y) { G.fx.push({ x, y, k: 'gain', n, t: 0, life: 40, x0: x, y0: y }); }
  function act(r, k) { // главное действие в клетке: напоить Кирюшку либо поставить выбранное
    const u = G.grid[r][k]; if (u && u.need) { if (G.cof < NORM) { nope(); return tip('Мало кофе! Ему нужно 25', 120); } G.cof -= NORM; u.need = 0; u.n = 0; u.chin = 66; S('drink'); S('power'); say2(u, u.id === 'kir' ? 'Засчитано!' : 'Продолжим?', 70); spark(u.x, u.y - 40, 'cup', 30, { vy: -.5 }); return; }
    if (G.order && G.order.r === r && G.order.k === k && G.order.id === G.cards[G.sel].id) { G.order = null; S('pop'); return; }
    use(G.cards[G.sel].id, r, k);
  }
  function pickCard(i) { const q = G.cards[i]; if (!q || !q.open) { nope(); if (q) tip('Этот друг придёт позже', 120); return; } G.sel = i; S('menu'); if (G.lv > 1) meet(q.id); }
  const nextCard = d => { let i = G.sel; do i = (i + d + G.cards.length) % G.cards.length; while (!G.cards[i].open); pickCard(i); };
  function openCard(q) {
    q.open = true; q.born = 0; S('item'); const i = G.cards.indexOf(q); if (!G.order) { G.sel = i; const h = hint(q.id); if (h && G.idle > 40 && how !== 'mouse') [G.r, G.k] = h; } meet(q.id);
    const n = G.q.find(s => EN1.includes(s.kind) && fresh1(s.kind)); if (n && n.at - G.t < 240) meet(n.kind); // новый баг на подходе: знакомим сразу, чтобы не останавливать игру дважды
    tip({ vadim: 'Пришёл Вадим! Ставь его против бага', sloth: 'Ленивец: клади багу поперёк дороги', ivan: 'Иван: ставь туда, где багов много', gena: 'Геннадий: ставь поближе к багам' }[q.id], 420);
  }
  // Куда просится карточка: стрелка «сюда» и подсказка ботам
  function hint(id) {
    const near_ = r => Math.min(999, ...inRow(r).map(e => e.x), ...G.q.slice(0, 2).filter(s => s.r === r && s.at - G.t < 480).map(() => 500)), num = (r, i) => G.grid[r].filter(u => u && u.id === i).length, hot = [0, 1, 2, 3].sort((a, b) => near_(a) - near_(b)), first = (r, ks) => { const k = ks.find(k => cellOk(r, k)); return k === undefined ? null : [r, k]; };
    if (id === 'coffee') { const a = G.lv === 1 && G.r >= 0 ? [G.nik.r, 3 - G.nik.r, 0, 1, 2, 3] : [1, 2, 0, 3]; for (const k of [0, 1]) for (const r of a) if (cellOk(r, k)) return [r, k]; return null; }
    if (id === 'vadim') { const r = hot.find(r => !num(r, 'vadim')); return first(r === undefined ? hot[0] : r, [1, 2, 0, 3]); }
    const load = r => inRow(r).reduce((a, e) => a + e.hp, 0), big = [0, 1, 2, 3].sort((a, b) => load(b) - load(a) + (near_(a) - near_(b)) / 200); if (id === 'sloth') { const r = hot.find(r => !num(r, 'sloth')); if (r === undefined) return null; const lim = near_(r) - X0 - 30; return first(r, [3, 4, 2, 1].filter(k => k * CW < lim)); }
    const r = big.find(r => !num(r, id)); return r === undefined ? null : first(r, isHeavy(id) ? [2, 3, 1] : [2, 1, 3]);
  }

  // --- Баги ---
  function spawn(s) {
    const E = EN[s.kind]; const e = { kind: s.kind, v: s.kind === 'mini' ? s.v : ri(0, 2), r: s.r, x: s.x || 488, hp: E.hp + (G.lv === 3 && s.kind === 'fri' ? 3 : 0), st: 'walk', t: ri(0, 40), walk: ri(0, 30), off: ri(-2, 2), fat: 0, back: 0, sure: 0, flash: 0, out: '', born: 0 }; e.max = e.hp; G.en.push(e);
    if (s.kind === 'fri') { say2(e, pick(BUG_SAY.fri), 110); if (!G.seen.fri) { G.seen.fri = 1; G.kirSay = 400; } banner2('ПЯТНИЦА. ВЕЧЕР.', 130, '#ff7a5a', 'ОБНОВЛЕНИЕ.'); S('rumble'); S('fire'); G.shake = 5; } else if (s.kind !== 'mini' && rng() < .4) say2(e, pick(BUG_SAY[s.kind]), 100);
    if (s.kind === 'twin') once('twin', 'Этого уже чинили: станет два!'); else if (G.lv === 1) once('bug', 'Баг идёт к серверу! Не пускай до 18:00', 400); return e;
  }
  function hitE(e, n, how) { if (e.out) return; e.hp -= n; e.flash = 5; if (e.hp > 0) return;
    e.out = how; e.t = 0; e.bubT = 0; e.y = 0; e.vy = how === 'kick' || how === 'riff' ? -3.4 : 0; S(how === 'full' ? 'sloth' : 'boing'); if (e.kind === 'fri') { G.shake = 6; G.stop = 6; banner2('ПЕРЕНЕСЛИ НА ПОНЕДЕЛЬНИК', 110, '#a8e85c'); S('cheer'); }
    if (e.kind === 'twin' && how !== 'riff') { S('pop'); spark(e.x, by(e.r) - 16, 'poof', 24); e.gone = 1; const o = G.lv > 1 ? e.r + (e.r === 0 ? 1 : e.r === 3 ? -1 : pick([-1, 1])) : e.r; for (const [i, r] of [e.r, o].entries()) { const m = spawn({ kind: 'mini', v: 3 + i, r, x: e.x + (i ? 16 : -6) }); m.hop = 14; m.y0 = by(e.r) - by(r); if (!i) say2(m, pick(BUG_SAY.mini), 60); } } }
  function stepBug(e) {
    e.t++; e.born++; if (e.flash) e.flash--; if (e.bubT) e.bubT--; if (e.hop) { e.hop--; return true; } if (e.gone) return false;
    if (e.out === 'kick' || e.out === 'riff') { e.y += e.vy; e.vy += .2; e.x += 3.2; if (e.y > 0) { e.y = 0; e.vy *= -.55; } if (e.t === 26) spark(e.x, by(e.r) - 26, 'txt', 44, { s: 'ЗАКРЫТ', col: '#a8e85c' }); return e.t < 46 && e.x < 520; }
    if (e.out) { if (e.t === 30) { spark(e.x, by(e.r) - 26, 'txt', 44, { s: e.kind === 'fri' ? 'В ПОНЕДЕЛЬНИК' : 'СЫТ', col: '#ffe9a8' }); } return e.t < 76; }
    const E = EN[e.kind], sp = E.sp * Math.max(.4, 1 - e.fat * .15) * (1 + (G.lv - 1) * .06); if (e.sure) e.sure--;
    if (G.home) { e.st = 'walk'; e.back = 2; e.x += 2.4; e.walk += 1.6; return e.x < 510; }
    if (e.back > 0) { e.back--; e.st = 'walk'; e.x = Math.min(474, e.x + sp * 1.1); e.walk += sp; if (!e.back) e.sure = 170; return true; }
    let u = null; for (let k = COLS - 1; k >= 0; k--) { const q = G.grid[e.r][k]; if (q && e.x - q.x < E.w && e.x - q.x > -10) { u = q; break; } }
    if (u) {
      if (e.st === 'walk') { e.st = 'bite'; e.t = 0; } if (e.t >= E.cd) { e.t = 0; e.hitT = 12; u.hp -= E.dmg; u.flash = 5; if (u.id === 'sloth' && !u.woke && u.hp < u.max * .5) { u.woke = 1; say2(u, 'Выключил и включил. Себя.', 120); } S(e.kind === 'fri' ? 'slam' : 'land'); if (e.kind === 'fri') G.shake = Math.max(G.shake, 3); if (u.hp <= 0) { G.grid[e.r][u.k] = null; spark(u.x, u.y - 12, 'poof', 24); spark(u.x, u.y - 34, 'txt', 60, { s: { coffee: 'ПШИК!', sloth: 'ПОДВИНУЛИ', vadim: 'ЗА ДОБАВКОЙ!', ivan: 'Я ПОДУМАЮ', kir: 'ПЕРЕРЫВ!', gena: 'СМЕНА ВСЁ!' }[u.id], col: '#fff4dc' }); S('boo'); } } if (e.hitT) e.hitT--; return true;
    }
    e.st = 'walk'; e.hitT = 0; e.x -= sp; e.walk += sp; if (e.x < X0 - 12 && !e.brk) { e.brk = 1; breach(e); } if (e.brk) e.x = X0 - 13; return true;
  }
  // Прорыв: Никита выключает и включает сервер гитарой, волна сносит дорожку
  function breach(e) {
    const r = e.r; G.up = Math.max(0, G.up - SHARE); G.falls++; G.hurt[r]++; G.nik.q.push(r); e.x = X0 - 11; G.waves.push({ r, x: X0 - 40, t: 0 }); G.shake = 8; S('crash2'); S('strum'); G.red = 40; spark(66, by(r) - 40, 'txt', 60, { s: '-' + SHARE + '%', col: '#ff7a5a' }); banner2('ВЫКЛЮЧИЛ. ВКЛЮЧИЛ.', 90, '#8ad0ff'); if (G.falls === 1) once('fall', 'Баг у сервера: минус 20%. На нуле прод ляжет', 420);
    if (G.up <= 0) { G.lose = 1; G.ban = null; S('dead'); }
  }
  // --- Друзья ---
  function stepUnit(u) {
    u.t++; u.born++; for (const k of ['flash', 'bubT', 'act', 'chin']) if (u[k]) u[k]--; u.cd--; const L = inRow(u.r).filter(e => !e.hop);
    if (u.id === 'coffee') { if (u.cd <= 0) { u.cd = 330; u.act = 20; gain(25, u.x, u.y - 14); S('pop'); } }
    else if (u.id === 'sloth') { if (u.t % 260 === 130 && rng() < .12) twice(u, pick(CHEER.sloth), 70); }
    else if (u.id === 'vadim') {
      if (u.wd) { if (--u.wd === 0) { const e = u.e; u.act = 16; if (e && alive(e)) { G.fx.push({ k: 'lunch', x: u.x, y: u.y - 26, x0: u.x + 10, y0: u.y - 26, e, t: 0, life: 14 + Math.round(Math.abs(e.x - u.x) / 9) }); S('throw'); } } }
      else if (u.cd <= 0) { const e = L.filter(e => e.x > u.x - 6 && e.x < 456).sort((a, b) => a.x - b.x)[0]; if (e) { u.e = e; u.wd = 14; u.cd = 96; if (rng() < .1) twice(u, pick(CHEER.vadim), 70); } }
    } else if (u.id === 'ivan') { const T = L.filter(e => e.x > u.x - 8 && e.x < u.x + CW * 3 && !e.back && !e.sure); if (u.cd <= 0 && T.length) { u.cd = 270; u.act = 60; S('charm'); twice(u, pick(CHEER.ivan), 64); spark(u.x + 10, u.y - 20, 'wave', 26); T.forEach((e, i) => { e.back = e.kind === 'fri' ? 60 : 130; e.bubT = 0; if (!i) twice(e, pick(DOUBT), 80); }); } }
    else if (isHeavy(u.id)) { const ask = u.id === 'kir' ? 'Где норма?!' : 'Погоди. Спина.'; if (u.need || u.chin) { if (u.need && u.t % 300 === 0) say2(u, ask, 90); return; } const T = L.filter(e => e.x > u.x - 14 && e.x < u.x + 56);
      if (u.wd) { if (--u.wd === 0) { u.act = 18; u.n++; S('hitFoe', 1, u.n); G.shake = Math.max(G.shake, 3); G.stop = Math.max(G.stop, 2); for (const e of T) { hitE(e, 4, 'kick'); if (!e.out) e.x = Math.min(470, e.x + (e.kind === 'fri' ? 14 : 30)); spark(e.x - 6, by(e.r) - 16, 'hit', 12); } if (u.id === 'kir') spark(u.x + 6, u.y - 42, 'txt', 36, { s: String(u.n), col: '#8ad0ff' }); else if (u.n % 2) twice(u, pick(CHEER.gena), 60); if (u.n >= 5) { u.need = 1; u.t = 1; say2(u, ask, 110); S('bad'); if (!G.seen.norm) { G.seen.norm = 1; tip(by3('Устал! Кликни по нему: дашь кофе', 'Устал! Встань на него и жми {a}: дашь кофе', 'Устал! Тапни по нему: дашь кофе'), 420); } } } }
      else if (u.cd <= 0 && T.length) { u.cd = 62; u.wd = 12; } }
  }

  // --- Управление ---
  function control() {
    const mv = {}; let any = hit.a || hit.b || hit.ok || hit.c; for (const d of ['l', 'r', 'u', 'd']) { if (hit[d]) { mv[d] = any = 1; G.rep[d] = 15; } else if (held[d]) { any = 1; if ((G.rep[d] = (G.rep[d] || 15) - 1) <= 0) { mv[d] = 1; G.rep[d] = 5; } } } G.idle = any ? 0 : G.idle + 1; if (any && how === 'mouse') how = 'key'; if (how !== 'mouse') { G.off = false; G.hov = null; } // геймпад тоже «клавиши»
    if (G.r < 0) { if (mv.l) nextCard(-1); if (mv.r) nextCard(1); if (hit.d || hit.a || hit.ok) { G.r = 0; S('tick'); } if (hit.b || hit.c) nextCard(1); return; } // верхний ряд — выбор карточки стрелками
    if (mv.l || mv.r || mv.u || mv.d) { const r = G.r, k = G.k; if (mv.l) G.k = Math.max(0, G.k - 1); if (mv.r) G.k = Math.min(COLS - 1, G.k + 1); if (mv.d) G.r = Math.min(ROWS - 1, G.r + 1); if (mv.u) { if (G.r > 0) G.r--; else if (hit.u) G.r = -1; } if (r !== G.r || k !== G.k) S('tick'); }
    if (hit.b || hit.c) nextCard(1); if (G.r >= 0 && (hit.a || hit.ok)) act(G.r, G.k);
  }
  const cardX = i => 64 + i * 53, CRD = 51, cardAt = (x, y) => { const i = Math.floor((x - 63) / 53); return y <= 46 && i >= 0 && i < 5 ? i : -1; };
  const cellAt = (x, y) => x > X0 - 8 && x < XR + 8 && y > Y0 - 6 && y < Y0 + CH * ROWS + 6 ? [clamp(Math.floor((y - Y0) / CH), 0, 3), clamp(Math.floor((x - X0) / CW), 0, 5)] : null;
  // Мышь просто водят: клетка под курсором подсвечена, карточка в рамке, внизу строка про то, на что навели
  function hover(x, y) { const i = cardAt(x, y), q = cellAt(x, y); G.hov = i >= 0 ? { card: i } : y < 41 ? { hud: x < 62 ? 'cof' : 'up' } : y > 246 ? { hud: 'time' } : null; if (q && !(G.drag && !G.drag.far)) { if (G.r !== q[0] || G.k !== q[1]) G.idle = 0; [G.r, G.k] = q; } G.off = !q; }
  function touch(x, y, id, ph) {
    if (!G) return; if (G.meet) { if (ph === 'down') { if (x < 170 && y > 208) skipMeets(); else nextMeet(); } return; } if (how === 'mouse') hover(x, y); if (G.lose || G.win) { if (ph === 'down') hit.ok = 1; return; } const q = cellAt(x, y);
    if (ph === 'down') { G.idle = 0; const i = cardAt(x, y); if (i >= 0) { pickCard(i); G.drag = { id, x, y, far: false }; return; } if (q) { [G.r, G.k] = q; act(...q); } return; }
    if (ph === 'move') { if (q && G.drag) [G.r, G.k] = q; if (G.drag && G.drag.id === id) { G.drag.x = x; G.drag.y = y; if (y > 54) G.drag.far = true; } return; }
    if (G.drag && G.drag.id === id) { const d = G.drag; G.drag = null; if (d.far && q) { [G.r, G.k] = q; act(...q); } }
  }
  function key(code, rep) { if (G && G.meet && code === 'Escape') { if (!rep) skipMeets(); return true; } if (G && G.meet || Keys.used(code)) return false; const m = /^(?:Digit|Numpad)(\d)$/.exec(code); if (!m || !G) return false; if (!rep) { const i = +m[1] - 1; if (G.cards[i]) { pickCard(i); if (G.r < 0) G.r = 0; } } return true; }

  const WARM = [() => bg()]; for (const f of [0, 1]) { for (const n of [0, 1, 2, 3, 4]) WARM.push(() => fit2(ART_D.coffee(f, n), .75)); for (const d of [0, 1, 2]) WARM.push(() => { fit2(ART_D.sloth(d, f), .75); fit2(ART_D.rack(d, f), .75); }); }
  for (const m of [0, 1, 2, 3, 4]) { WARM.push(() => fit2(ART_D.gena(m), .75), () => { for (const v of [0, 1, 2]) fit2(ART_D.bug(v, m), .75); }, () => { for (const v of [3, 4]) fit2(ART_D.mini(v, m), .75); fit2(ART_D.twin(m), .75); }, () => { fit2(ART_D.fri(m, 0), .75); fit2(ART_D.fri(m, 1), .75); }); }
  for (const [id, F] of [['vadim', [0, 8, 9, 2]], ['ivan', [0, 2, 3]], ['kir', [0, 2, 3, 10, 11, 12, 13, 15]]]) for (const f of F) WARM.push(() => { const im = pal(id, f); if (im) { const w = fit2(im, .28); if (typeof whiteOf === 'function') whiteOf(w); } });
  let warmN = 0;
  function stepFx() { for (const f of G.fx) { f.t++; f.x += f.vx || 0; f.y += f.vy || 0; if (f.k === 'gain') { const k = clamp((f.t - 10) / 28, 0, 1), e = k * k; f.x = lerp(f.x0, G.to ? G.to[0] : 24, e); f.y = lerp(f.y0 - Math.min(10, f.t) * .8, G.to ? G.to[1] : 18, e); if (f.t === f.life) { G.cof += f.n; G.bump = 8; S('tick'); } } if (f.k === 'lunch') { const k = f.t / f.life; f.x = lerp(f.x0, f.e.x, k); f.y = lerp(f.y0, by(f.e.r) - 16, k) - Math.sin(k * 3.14) * 26; if (f.t === f.life && alive(f.e)) { f.e.fat++; f.e.munch = 16; S('item'); if (rng() < .3 && !f.e.bubT) twice(f.e, 'Ням!', 34); hitE(f.e, 1, 'full'); } } } G.fx = G.fx.filter(f => f.t < f.life); }
  function step() {
    if (warmN < WARM.length) WARM[warmN++](); if (G.meet || G.meets.length) return stepMeet(); if (G.stop > 0) { G.stop--; return; } G.t++;
    for (const k of ['shake', 'no', 'tipT', 'red', 'bump']) if (G[k] > 0) G[k]--; if (G.ban && --G.ban.n <= 0) G.ban = null; if (G.deny && --G.deny.n <= 0) G.deny = null; for (let r = 0; r < 4; r++) if (G.warn[r]) G.warn[r]--; for (const q of G.cards) if (q.open) q.born++;
    G.shown += (G.cof - G.shown) * .25; if (Math.abs(G.cof - G.shown) < .6) G.shown = G.cof;
    stepFx();
    const N = G.nik; N.t++; if (N.q.length && N.t > 26) { N.r = N.q.shift(); N.t = 0; } N.y += (by(N.r) - N.y) * .3;
    for (const w of G.waves) { w.t++; if (w.t > 10) w.x += 8; for (const e of inRow(w.r)) if (e.x < w.x + 10) hitE(e, 999, 'riff'); if (w.t % 3 === 0) spark(w.x, by(w.r) - 14 - rng() * 14, 'note', 26, { f: w.t }); } G.waves = G.waves.filter(w => w.x < 500);
    if (G.kirSay) G.kirSay--; if (G.lose) { G.lose++; for (let r = 0; r < ROWS; r++) if (G.lose === 22 + r * 14) { G.shake = 4; S('slam'); } if (G.lose === 30) banner2('ПРОД ЛЕЖИТ', 240, '#ff5a4a', 'Зато ровно.'); if (G.lose > 170 || G.lose > 70 && anyOk()) finish(0); return; }
    if (G.win) return stepWin();
    for (const u of units()) stepUnit(u); G.en = G.en.filter(stepBug); if (G.lose) return;
    for (const q of G.cards) { if (q.left > 0) q.left--; if (!q.open && (G.t >= OPEN1[q.id] * 60 || q.id === 'vadim' && card('coffee').used && G.t > 200)) openCard(q); }
    if (--G.drip <= 0) { G.drip = 300; gain(25, 24, 60); }
    control(); if (G.order) { const o = G.order; if (!cellOk(o.r, o.k)) G.order = null; else if (cardOk(card(o.id))) { G.order = null; use(o.id, o.r, o.k); } }
    for (const s of G.q) if (!s.w && s.at - G.t < 110) { s.w = 1; G.warn[s.r] = 120; } while (G.q.length && G.q[0].at <= G.t) spawn(G.q.shift()); if (!G.home && !G.q.length && G.t > LEN[G.lv - 1] * 60 + 600) { G.home = 1; banner2('18:00. БАГИ УШЛИ ДОМОЙ', 130, '#a8e85c'); S('door'); } if (!G.q.length && !G.en.some(alive)) { G.win = 1; G.tipT = 0; G.ban = null; }
    if (!G.lose) for (const e of G.en) if (!e.out && (e.kind === 'twin' && e.x < 446 || e.kind === 'fri' && e.born > 135)) meet(e.kind); // баг уже виден целиком
  }
  // Прод стоит ровно три секунды: все замерли, а у ленивца чешется нос
  function stepWin() {
    const t = ++G.win; G.en = G.en.filter(stepBug); if (t === 20) { banner2('ПРОД СТОИТ!', 190, '#a8e85c', 'Никому не дышать!'); S('power'); S('cheer'); G.fx = []; } for (const [i, q] of [60, 110, 160].entries()) if (t === q) { G.sec = i + 1; S('tick'); }
    if (t === 90 || t === 140 || t === 185) { G.nose = t < 100 ? 'А...' : t < 150 ? 'А-а...' : 'А-а-а...'; S('blip'); } if (t === 212) { G.nose = 'АПЧХИ!'; G.dark = 1; G.shake = 10; G.ban = null; S('crash2'); S('boo'); for (let i = 0; i < 12; i++) spark(150 + i * 6, 214 - i % 4 * 4, 'dust', 40, { vx: 1 + i % 3, vy: -.4 }); } if (t === 262) { G.nose = ''; banner2('ПРОД СИДИТ', 220, '#ffd84a', 'Уже хорошо.'); S('pick', 3); } if (t > 440 || t > 300 && anyOk()) finish(1);
  }
  function finish(win) {
    const stars = !win ? 0 : G.falls === 0 ? 3 : G.falls <= 2 ? 2 : 1, sec = Math.round(G.t / 60); Mini2.night.stats = { win, falls: G.falls, up: G.up, sec };
    Mini2.night.over = { stars, reward: win ? { rub: 40 + stars * 40 + G.lv * 20, charge: { flasks: stars } } : { rub: 15 }, note: win ? tr('Прод сидит. Для пятницы это успех') + (G.falls ? ' ' + tr('Багов пропущено: ') + G.falls : '') : 'Пять багов дошли до серверов. Ставь Вадима на каждую дорожку' };
  }

  // ---------- Картинка ----------
  const FK = .28; // масштаб друзей
  function unitPic(u) { // [картинка, ax, ay, масштаб]
    const t = u.t; if (u.id === 'coffee') return [ART_D.coffee(t % 140 > 128 ? 1 : 0, u.act ? 4 : clamp(Math.floor((1 - u.cd / 330) * 5), 0, 4)), DX, DY, .75]; if (u.id === 'sloth') return [ART_D.sloth(u.hp > u.max * .66 ? 0 : u.hp > u.max * .33 ? 1 : 2, t >> 5 & 1), DX, DY, .75];
    if (u.id === 'gena') return [ART_D.gena(u.need ? 4 : u.wd ? 2 : u.act ? 3 : u.chin ? 1 : t >> 5 & 1), DX, DY, .75]; const f = u.id === 'vadim' ? u.wd ? 8 : u.act ? 9 : 0 : u.id === 'ivan' ? u.act > 30 ? 2 : u.act ? 3 : 0 : u.need ? 15 : u.chin ? 12 + (u.chin >> 3 & 1) : u.wd ? 10 : u.act ? 11 : 0; return [pal(u.id, f), 96, 182, FK];
  }
  function drawUnit(u) {
    const b = u.born, q = b < 16 ? 1 + Math.sin(b / 16 * 9) * .22 * (1 - b / 16) : 1, dy = b < 6 ? (6 - b) * -3 : 0, sh = u.flash > 2 ? (u.t & 1 ? 1 : -1) : 0, [im, ax, ay, k] = unitPic(u); shade(u.x, u.y, 38); const br = k === FK && !u.act && !u.wd ? 1 + Math.sin(u.t * .07 + u.k) * .012 : 1;
    if (im) put(im, u.x + sh, u.y + dy, ax, ay, { k, white: u.flash > 3, sx: q === 1 ? 0 : 2 - q, sy: q === 1 ? br === 1 ? 0 : br : q });
    if (u.id === 'coffee' && u.t % 60 < 34) { const k = u.t % 60; c.globalAlpha = .6 - k / 60; rect(u.x + 4 + (k >> 3 & 1), u.y - 12 - k * .5, 2 + (k >> 4), 3, '#ffffff'); c.globalAlpha = 1; }
    if (u.id === 'sloth') { const k = (u.t + u.k * 9) % 60; put(O.zz(), u.x - 14 + k * .2, u.y - 26 - k * .3, 5, 5, { k: k < 30 ? .5 : .75 }); }
    if (isHeavy(u.id) && !u.need && !u.chin) for (let i = 0; i < 5; i++) rect(u.x - 12 + i * 5, u.y + 2, 4, 2, i < 5 - u.n ? '#8ad0ff' : '#26304c');
    if (u.need && u.t % 40 < 30) { const y = u.y - 58 + Math.sin(u.t * .15) * 2; rect(u.x + 4, y, 40, 14, INK); rect(u.x + 5, y + 1, 38, 12, G.cof >= NORM ? '#ffd84a' : '#d8c8b0'); put(O.cup(), u.x + 7, y + 1, 2, 3, { k: .75 }); text(c, '25', u.x + 22, y + 3, '#2a1c30'); }
    if (u.hp < u.max) bar(u.x - 11, u.y + (isHeavy(u.id) ? 5 : 2), 22, 2, u.hp / u.max, u.hp > u.max * .4 ? '#8ce05a' : '#ff7a3a');
  }
  function drawBug(e) {
    if (e.gone) return; const fr = e.kind === 'fri', K = .75; let y = by(e.r) + e.off * .5 + (e.y || 0), x = e.x, m = 0, face = 1, rot = 0, a = 1; if (e.hop) { const k = e.hop / 14; y += (e.y0 || 0) * k - Math.sin(k * 3.14) * 16; }
    if (e.out) { m = 3; if (e.out === 'full') { a = e.t > 56 ? (76 - e.t) / 20 : 1; } else rot = e.t * .22; } else if (e.back) { m = Math.floor(e.walk / 5) & 1; face = -1; if (e.back > 110) { face = 1; m = 4; } } else if (e.st === 'bite') m = e.hitT ? 2 : 0; else m = Math.floor(e.walk / 5) & 1;
    const im = e.kind === 'bug' ? ART_D.bug(e.v, m) : e.kind === 'mini' ? ART_D.mini(e.v, m) : e.kind === 'twin' ? ART_D.twin(m) : ART_D.fri(m, G.t >> 3 & 1), ax = fr ? 42 : BX, ay = fr ? 67 : BY, w = 1 + Math.min(4, e.fat) * (fr ? .02 : .1), mu = e.munch ? Math.sin(e.munch-- * .8) * .1 : 0; if (!e.out || e.out === 'full') shade(x, by(e.r), (fr ? 52 : e.kind === 'mini' ? 24 : 34) * w);
    c.globalAlpha = a; const flop = e.out === 'full' ? Math.min(1, e.t / 12) : 0; if (flop) put(im, x, y - (fr ? 40 : 28) * flop, ax, ay, { k: K, sx: w, sy: flop > .5 ? -1 : .4 }); else if (rot) put(im, x, y - 16, ax, ay - 21, { k: K, rot }); else put(im, x, y, ax, ay, { k: K, face, sx: w + mu, sy: 1 + (w - 1) * .35 - mu, white: e.flash > 3 }); c.globalAlpha = 1;
    if (e.out === 'full') { const k = e.t % 44; put(O.zz(), x + 4 + k * .3, y - 24 - k * .4, 5, 5, { k: .75 }); } if (e.back && !e.out) text(c, '?', x - 4, y - (fr ? 60 : 44) + Math.sin(G.t * .15) * 2, '#ff9ac0', { line: INK }); if (!e.out && e.hp < e.max) bar(x - 10, y - (fr ? 53 : e.kind === 'mini' ? 29 : 39), 20, 2, e.hp / e.max, '#ff5a4a');
  }
  function bubble(o, x, y) { if (!(o.bubT > 0) || !o.bub) return; const w = tr(o.bub).length * 8 + 8; x = clamp(Math.round(x - w / 2), 2, VW - w - 2); y = Math.max(58, Math.round(y)); rect(x, y - 13, w, 13, INK); rect(x + 1, y - 12, w - 2, 11, '#fff4dc'); text(c, o.bub, x + 4, y - 10, '#2a1c30'); }
  function drawFx(f) {
    const k = f.t / f.life, x = H(f.x), y = H(f.y); switch (f.k) {
      case 'dust': c.globalAlpha = .6 * (1 - k); rect(x - 2 - k * 2, y - 3 - k * 7, 4 + k * 4, 4 + k * 3, '#c8d0e8'); c.globalAlpha = 1; break;
      case 'hit': { const r = 3 + k * 9; c.fillStyle = k < .5 ? '#ffffff' : '#ffd84a'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4; c.fillRect(H(x + Math.cos(a) * r) - 1, H(y + Math.sin(a) * r) - 1, 3 - k * 2, 3 - k * 2); } if (k < .4) rect(x - 3, y - 3, 6, 6, '#ffffff'); break; }
      case 'poof': for (let i = 0; i < 7; i++) { const a = i * .9, r = k * 20; c.globalAlpha = 1 - k; rect(x + Math.cos(a) * r - 4, y + Math.sin(a) * r * .7 - 4, 8 - k * 4, 8 - k * 4, i & 1 ? '#fff4dc' : '#a8b0d0'); } c.globalAlpha = 1; break;
      case 'gain': put(O.cup(), x, y, 7, 7, { k: 1 }); if (f.t < 28) text(c, '+' + f.n, x + 8, y - 5, '#ffe070', { line: INK }); break; case 'cup': put(O.cup(), x, y, 7, 7, { k: 1 }); break;
      case 'txt': c.globalAlpha = Math.min(1, (1 - k) * 3); { const w = tr(f.s).length * 4; text(c, f.s, clamp(x, w + 2, VW - w - 2), y - k * 12, f.col, { align: 'center', line: INK }); } c.globalAlpha = 1; break;
      case 'wave': c.globalAlpha = 1 - k; c.strokeStyle = '#ff9ac0'; c.lineWidth = 2; for (const q of [0, 14]) { c.beginPath(); c.ellipse(x, y, Math.max(1, 8 + k * 130 - q), 16, 0, -.7, .7); c.stroke(); } c.globalAlpha = 1; break;
      case 'lunch': put(O.lunch(), x, y, 12, 9, { k: .75, rot: f.t * .25 }); break; case 'note': text(c, f.f & 1 ? '♪' : '♥', x, y, ['#8ad0ff', '#ffd84a', '#ff9ac0'][f.f % 3], { line: INK }); break; case 'conf': rect(x, y, 3, f.t >> 2 & 1 ? 4 : 2, ['#ffd84a', '#ff7ab0', '#8cffb0', '#8ad0ff'][f.f % 4]); break; } }

  const faceBox = { vadim: ['#7ab86a', 0], ivan: ['#8ac0b0', 0], kir: ['#7aa8d0', 0] };
  function icon(id, x, y, w, h) { // портрет в карточке
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); rect(x, y, w, h, faceBox[id] ? faceBox[id][0] : id === 'gena' ? '#a88a5a' : id === 'coffee' ? '#4a5a86' : '#5a3a70'); if (faceBox[id]) { const im = pal(id, 0); if (im) put(im, x + w / 2, y + 1, 96, { vadim: 26, ivan: 24, kir: 22 }[id], { k: .3 }); } else if (id === 'gena') put(ART_D.gena(0), x + w / 2, y + 1, 32, 0, { k: .75 }); else put(id === 'coffee' ? ART_D.coffee(0, 3) : ART_D.sloth(0, 0), x + w / 2, y + h, DX, DY, { k: .5 }); c.restore();
  }
  function drawTop() {
    rect(0, 0, VW, 41, '#151a2e'); rect(0, 39, VW, 2, INK); rect(0, 0, VW, 1, '#3a4468'); const bp = G.bump > 0 ? 1 : 0; panel(3, 3, 56, 34, G.no && G.no & 4 ? '#ff9a7a' : '#fff4dc'); put(O.cup(), 31, 12 - bp, 7, 7, { k: 1 }); text(c, String(Math.round(G.shown)), 31, 23 - bp, '#7a3410', { align: 'center' });
    G.cards.forEach((q, i) => {
      const on = i === G.sel && q.open, x = cardX(i), y = on ? 4 : 2, ok = cardOk(q), w = CRD; if (!q.open) { rect(x, 2, w, 35, INK); rect(x + 1, 3, w - 2, 33, '#232a44'); text(c, '?', x + w / 2, 15, '#4a5680', { align: 'center' }); return; }
      if (on) rect(x - 2, y - 2, w + 4, 39, G.r < 0 && G.t & 8 ? '#ffffff' : '#ffd84a'); else if (q.born < 90 && q.born & 8) rect(x - 1, y - 1, w + 2, 37, '#ffffff'); rect(x, y, w, 35, INK); rect(x + 1, y + 1, w - 2, 33, '#fff4dc'); icon(q.id, x + 3, y + 3, w - 6, 21); text(c, String(q.cost), x + w / 2, y + 26, G.cof >= q.cost ? '#2a1c30' : '#d8323a', { align: 'center' });
      if (G.hov && G.hov.card === i && !on) frameBox(x - 1, y - 1, w + 2, 37, '#ffffff');
      if (!ok) { rect(x + 3, y + 3, w - 6, 21, 'rgba(14,16,40,.42)'); if (q.left > 0) { const h = Math.ceil(21 * q.left / q.cd); rect(x + 3, y + 3, w - 6, h, 'rgba(14,16,40,.5)'); rect(x + 3, y + 3 + h, w - 6, 1, '#ffd84a'); } }
    });
    const up = G.dark ? G.win > 262 ? 50 : 0 : G.win > 20 ? 100 : G.up, col = up > 60 ? '#6cf08c' : up > 20 ? '#ffd84a' : '#ff5a4a', bad = G.red && G.red & 8; text(c, 'АПТАЙМ', 336, 7, bad ? '#ff7a5a' : '#a8b8e8'); text(c, up + '%', 474, 7, bad ? '#ffffff' : col, { align: 'right' }); for (let i = 0; i < 5; i++) { rect(336 + i * 28, 20, 26, 12, INK); rect(337 + i * 28, 21, 24, 10, i * 20 < up ? col : '#2a3050'); if (i * 20 < up) rect(337 + i * 28, 21, 24, 2, 'rgba(255,255,255,.4)'); }
  }
  const HUD = { cof: { n: 'Кофе', d: 'на него зовут друзей. Капает сам' }, up: { n: 'Аптайм', d: 'баг дошёл до сервера: минус 20%. Ноль: прод лёг' }, time: { n: 'Пятница', d: 'продержись до 18:00. Флажок: большой баг' }, wait: { n: '???', d: 'этот друг придёт позже' } };
  // Про кого строка внизу: на кого навели, иначе выбранная карточка
  function about() { const h = G.hov, u = how === 'mouse' && !h && !G.off && G.r >= 0 && G.grid[G.r][G.k]; if (h && h.hud) return HUD[h.hud]; const q = h ? G.cards[h.card] : u ? CARD[u.id] : G.cards[G.sel]; return h && !q.open ? HUD.wait : q; }
  function drawBottom() {
    const q = about(); rect(0, 233, VW, 37, '#151a2e'); rect(0, 233, VW, 1, '#3a4468'); { const n = tr(q.n), d = tr(q.d), wd = z => Type.width(c, n, z) + 8 + Type.width(c, d, z), z = [1.4, 1.25, 1.12].find(z => wd(z) <= 466) || 1.05; text(c, n, 7, 238, '#ffd84a', { scale: z }); text(c, d, 15 + Type.width(c, n, z), 238, '#ffffff', { scale: z }); }
    // Время пятницы: от утра до 18:00
    const all = LEN[G.lv - 1] * 60, k = Math.min(1, G.t / all), min = 540 + Math.floor(k * 539), x = 104, w = 316; text(c, '18:00', 472, 254, '#a8b8e8', { align: 'right', shadow: INK }); text(c, tr('ПТ ') + (min / 60 | 0) + ':' + String(min % 60).padStart(2, '0'), 8, 254, k > .85 ? '#ff7a5a' : '#fff4dc', { shadow: INK }); bar(x, 256, w, 5, k, k > .85 ? '#ff7a4a' : '#54ccc8'); for (const s of G.q) if (s.kind === 'fri') { const X = Math.round(x + w * s.at / all); rect(X - 1, 250, 1, 13, '#fff4dc'); rect(X, 250, 9, 6, '#ff4a4a'); rect(X + 4, 251, 1, 2, '#ffffff'); rect(X + 4, 254, 1, 1, '#ffffff'); } { const X = Math.round(x + w * k); rect(X - 3, 253, 7, 11, INK); rect(X - 2, 254, 5, 9, '#fff4dc'); }
  }
  function drawField() {
    if (G.lose || G.win) return; const q = G.cards[G.sel], ok = cardOk(q), p = .5 + Math.sin(G.t * .12) * .5;
    if (ok) for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) if (cellOk(r, k)) { const x = X0 + k * CW, y = Y0 + r * CH; c.fillStyle = `rgba(150,255,190,${.22 + p * .2})`; for (const [a, b, w, h] of [[3, 4, 7, 1], [3, 4, 1, 7], [46, 4, 7, 1], [52, 4, 1, 7], [3, 38, 7, 1], [3, 32, 1, 7], [46, 38, 7, 1], [52, 32, 1, 7]]) c.fillRect(x + a, y + b, w, h); }
    if (G.r >= 0 && !G.off) { const x = X0 + G.k * CW, y = Y0 + G.r * CH, u = G.grid[G.r][G.k], free = !u, col = u && u.need ? '#ffd84a' : free ? ok ? '#a8ffb8' : '#ffd84a' : '#8a94c0'; if (free) { if (q.id === 'vadim') rect(x + CW, y + 8, XR - x - CW, CH - 14, 'rgba(255,220,120,.1)'); if (q.id === 'ivan') rect(x + CW, y + 8, Math.min(CW * 2.5, XR - x - CW), CH - 14, 'rgba(255,150,200,.16)'); if (isHeavy(q.id)) rect(x + CW, y + 6, Math.min(30, XR - x - CW), CH - 10, 'rgba(138,208,255,.24)'); }
      rect(x + 1, y + 1, CW - 2, CH - 2, free && ok ? 'rgba(170,255,190,.18)' : 'rgba(255,220,120,.08)'); frameBox(x, y, CW, CH, INK); frameBox(x + 1, y + 1, CW - 2, CH - 2, col); frameBox(x + 2, y + 2, CW - 4, CH - 4, col); if (free) { ghost(q.id, G.r, G.k, ok ? .6 : .32); } }
    if (G.order) { const o = G.order; ghost(o.id, o.r, o.k, .4 + p * .25); }
    // «Сюда!»: пока карточку ни разу не ставили
    const h = G.lv === 1 && !G.mute && !G.order && ok && (!q.used || q.id === 'vadim' && q.used < 3) ? hint(q.id) : null; if (h) { const X = cx(h[1]), Y = Y0 + h[0] * CH - 2 + Math.abs(Math.sin(G.t * .1)) * -6; frameBox(X0 + h[1] * CW + 3, Y0 + h[0] * CH + 3, CW - 6, CH - 6, G.t & 8 ? '#ffd84a' : '#ffffff'); text(c, '↓', X - 8, Y, '#ffd84a', { scale: 2, line: INK }); }
  }
  const why = q => G.cof < q.cost ? tr('Кофе: ') + Math.floor(G.cof) + '/' + q.cost : tr('Готов через ') + Math.ceil(q.left / 60) + tr(' с'); // чего ждём
  function over(s, r, k, col) { const t = tr(s), w = t.length * 8 + 6, x = clamp(cx(k) - w / 2, 2, VW - w - 2), y = Math.max(62, by(r) - 42); rect(x, y, w, 12, INK); text(c, t, x + 3, y + 2, col); }
  function labels() { // поверх друзей: почему нельзя поставить и чего ждёт заказ
    if (G.lose || G.win) return; const o = G.order, q = G.cards[G.sel]; if (o) over(why(card(o.id)), o.r, o.k, '#ffd84a'); else if (how === 'mouse' && !G.off && G.r >= 0 && !G.grid[G.r][G.k] && !cardOk(q)) over(why(q), G.r, G.k, '#fff4dc'); if (G.deny) over(G.deny.s, G.deny.r, G.deny.k, '#ff9a7a'); }
  function ghost(id, r, k, a) { c.globalAlpha = a; const [im, ax, ay, q] = unitPic({ id, t: 0, hp: 1, max: 1, cd: 330, n: 0 }); if (im) put(im, cx(k), by(r), ax, ay, { k: q }); c.globalAlpha = 1; }
  function draw() {
    if (!G) return; const sh = G.shake > 0 ? [(G.t & 1 ? 1 : -1) * Math.min(3, G.shake * .5), (G.t & 2 ? 1 : -1) * Math.min(2, G.shake * .3)] : [0, 0]; rect(0, 0, VW, VH, INK); c.save(); c.translate(H(sh[0]), H(sh[1])); c.drawImage(bg(), 0, 0);
    // огоньки на стойках, глаза в «Бэклоге»
    for (let i = 0; i < 26; i++) if (rnd(i + (G.t >> 4) * 1.7) > .6 && !G.dark) rect(4 + (i * 97) % 412, 44 + (i * 5) % 4 * 5, 2, 1, i & 1 ? '#a8ffc8' : '#ffe08a');
    for (let i = 0; i < 7; i++) { const s = (G.t + i * 71) % 260; if (s > 12) { const x = XR + 33 + (i * 7) % 14, y = Y0 + 12 + i * 22 + Math.sin(G.t * .02 + i) * 3; rect(x, y, 3, 3, '#ffe060'); rect(x + 6, y, 3, 3, '#ffe060'); rect(x + (s % 130 > 65 ? 0 : 1), y + 1, 1, 2, INK); rect(x + 6 + (s % 130 > 65 ? 0 : 1), y + 1, 1, 2, INK); } }
    { const w = tr('БЭКЛОГ').length * 8 + 6, x = 478 - w; rect(x, 45, w, 13, INK); rect(x + 1, 46, w - 2, 11, '#f8c83c'); text(c, 'БЭКЛОГ', x + 3, 48, '#2a1c30'); } if (!G.ban && G.tipT <= 0) { const w = tr('НЕ ТРОГАЙ: РАБОТАЕТ').length * 8 + 6; rect(92, 45, w, 13, INK); rect(93, 46, w - 2, 11, '#fff8ea'); text(c, 'НЕ ТРОГАЙ: РАБОТАЕТ', 95, 48, '#c8323a'); }
    drawField(); const N = G.nik, dead = G.lose > 10 || G.dark;
    for (let r = 0; r < ROWS; r++) {
      shade(66, by(r), 34); const lay = G.lose ? clamp((G.lose - 14 - r * 14) / 8, 0, 1) : 0, s = G.dark && G.win > 262 ? 1 : dead || talk.length && G.t < 9 ? 2 : G.win > 20 ? 0 : G.hurt[r] ? 1 : 0; if (lay) { const im = ART_D.rack(2, 0); c.save(); c.translate(82, by(r) + 1); c.rotate(1.57 * lay * lay); c.scale(.75, .75); c.drawImage(im, -44, -56); c.restore(); } else put(ART_D.rack(s, G.t + r * 13 & 16 ? 1 : 0), 66 + (N.r === r && N.t > 9 && N.t < 18 ? (G.t & 2) - 1 : 0), by(r) + 1, 24, 56);
      for (let k = COLS - 1; k >= 0; k--) if (G.grid[r][k]) drawUnit(G.grid[r][k]);
      if (G.lv === 1 && r === (N.r === 0 ? 3 : 0)) { const im = pal('kir', G.kirSay > 130 && G.kirSay < 265 ? 3 : 2); shade(24, by(r), 28); if (im) put(im, 24, by(r) + 2, 96, 182, { k: FK, sy: 1 + Math.sin(G.t * .07) * .012 }); G.kirY = by(r) - 44; }
      if (N.r === r) { const go = N.t < 26, f = go ? N.t < 8 ? 103 : N.t < 12 ? 104 : 105 : dead ? 11 : G.win > 20 ? 120 : G.t % 170 < 8 ? 1 : 0; shade(24, N.y, 24); drawHeroFrame(f, 24, N.y, 1); }
      for (const w of G.waves) if (w.r === r && w.t > 10) { c.globalAlpha = .75; for (let i = 0; i < 3; i++) rect(w.x - i * 9, by(r) - 34 + i * 3, 4 - i, 34 - i * 5, ['#ffffff', '#8ad0ff', '#4a7ac8'][i]); c.globalAlpha = 1; }
      for (const e of G.en) if (e.r === r) drawBug(e);
    }
    for (let r = 0; r < ROWS; r++) if (G.warn[r] > 0 && G.warn[r] >> 3 & 1) { rect(XR + 4, by(r) - 27, 16, 18, INK); rect(XR + 5, by(r) - 26, 14, 16, '#ff4a4a'); text(c, '!', XR + 8, by(r) - 22, '#ffffff'); }
    labels(); for (const f of G.fx) drawFx(f); if (G.kirSay && G.lv === 1 && !G.win) { if (G.kirSay > 130 && G.kirSay < 265) bubble({ bub: 'Кто обновляет в пятницу?!', bubT: 1 }, 40, G.kirY); else if (G.kirSay < 100) bubble({ bub: '…А. Я.', bubT: 1 }, 30, G.kirY); } if (!G.win) for (const u of units()) bubble(u, u.x, u.y - 42); for (const e of G.en) if (!e.out) bubble(e, e.x, by(e.r) - (e.kind === 'fri' ? 52 : 38));
    if (dead) { rect(0, 41, VW, 192, `rgba(6,4,20,${G.win > 262 ? .35 : .62})`); if (G.t & 32) rect(0, 41, VW, 192, 'rgba(255,40,30,.1)'); } c.restore(); drawTop(); drawBottom();
    if (G.win > 60 && !G.dark) { text(c, String(G.sec), 280, 134, '#ffffff', { align: 'center', scale: 6, line: INK }); text(c, G.sec > 1 ? 'секунды' : 'секунда', 280, 190, '#a8e85c', { align: 'center', scale: 2, line: INK }); }
    if (G.drag && G.drag.far) { c.globalAlpha = .8; const [im, ax, ay, k] = unitPic({ id: G.cards[G.sel].id, t: 0, hp: 1, max: 1, cd: 330, n: 0 }); if (im) put(im, G.drag.x, G.drag.y + 10, ax, ay, { k }); c.globalAlpha = 1; }
    if (G.tipT > 0 && !G.ban) { const s = hintKeys(told3(G.tip)), w = s.length * 8 + 14, x = Math.round(240 - w / 2); c.globalAlpha = Math.min(1, G.tipT / 20); rect(x, 43, w, 17, INK); rect(x + 1, 44, w - 2, 15, '#ffe9a8'); text(c, s, 240, 48, '#2a1c30', { align: 'center' }); c.globalAlpha = 1; }
    if (G.ban) { const b = G.ban, k = Math.min(1, (b.m - b.n) / 8), o = Math.min(1, b.n / 12), long = tr(b.s).length > 27, w = Math.max(tr(b.s).length * (long ? 8 : 16), tr(b.sub).length * 8) + 28, h = b.sub ? 34 : 22, y = G.win || G.lose ? 92 : 42; c.globalAlpha = o; rect(240 - w / 2 * k, y, w * k, h, INK); rect(240 - w / 2 * k, y + 2, w * k, h - 4, '#1c2446'); if (k === 1) { text(c, b.s, 240, y + (long ? 7 : 3), b.col, { align: 'center', scale: long ? 1 : 2, shadow: INK }); if (b.sub) text(c, b.sub, 240, y + 21, '#fff4dc', { align: 'center' }); } c.globalAlpha = 1; } if (G.win > 20 && G.win < 262 || G.lose > 30) { const q = G.nose === 'АПЧХИ!' ? 1.25 : 1 + (G.nose || '').length * .012; put(ART_D.sloth(0, G.t >> 5 & 1), G.lose ? 74 : 132, G.lose ? 206 : 226, DX, DY, { k: 1.5, sy: q, sx: 2 - q }); if (G.nose) bubble({ bub: G.nose, bubT: 1 }, 124, 170); }
    if (G.meet) drawMeet();
  }

  // ---------- Знакомства: кто новый и что он делает. Игра стоит, пока карточка открыта ----------
  // n имя, d что делает, s реплика; show — живой показ: len кадров, init расставляет, tick(t) подталкивает
  const V0 = 50, VWD = 240, EN1 = ['twin', 'fri'], put1 = (id, k, o) => { use(id, 1, k); return Object.assign(G.grid[1][k], { born: 30 }, o); }, bug1 = (kind, x, o) => Object.assign(spawn({ kind, r: 1, x }), { bubT: 0, v: 0, off: 0 }, o), fast = u => { if (u && u.id === 'vadim' && u.cd > 30) u.cd = 30; };
  const MEET = {
    coffee: { d: 'Варит кофе. На кофе приходят друзья.', s: 'Вам с молоком? Молока нет.', show: { len: 230, init() { put1('coffee', 0, { cd: 24 }); G.cof = G.shown = 50; }, tick(t) { if (t === 110) { G.cards[1].open = true; use('vadim', 1, 1); } } } },
    vadim: { d: 'Кидает в багов обеды. Баг наелся и уснул.', s: 'Сначала заимочка, потом ломай!', show: { len: 215, init() { put1('vadim', 0, { cd: 14 }); bug1('bug', 262); }, tick() { fast(G.grid[1][0]); } } },
    sloth: { d: 'Спит поперёк дороги. Баги упираются и стоят.', s: 'Я на работе. Не будите.', show: { len: 210, init() { put1('sloth', 1); bug1('bug', 226); }, tick() {} } },
    ivan: { d: 'Отговаривает багов. Они уходят, но потом вернутся.', s: 'Я бы туда не шёл. Там сквозняк.', show: { len: 200, init() { put1('ivan', 0, { cd: 34 }); bug1('bug', 212); }, tick() {} } },
    gena: { d: 'Выносит багов за дверь. Устанет: дай ему кофе.', s: 'Выход там, уважаемый. Ой, спина.', show: { len: 230, init() { put1('gena', 0, { cd: 0, n: 4 }); bug1('bug', 190); G.cof = 200; }, tick(t) { if (t === 160) act(1, 0); } } },
    kir: { d: 'Сильно бьёт багов. Устанет: дай ему кофе.', s: 'Один баг, сорок строк. Я посчитал.', show: { len: 230, init() { put1('kir', 0, { cd: 0, n: 4 }); bug1('bug', 190); G.cof = 200; }, tick(t) { if (t === 160) act(1, 0); } } },
    twin: { n: 'Двойной баг', d: 'Уснёт, и из него выскочат два маленьких.', s: 'Меня уже чинили! Два раза!', bug: 1, show: { len: 220, init() { put1('vadim', 0, { cd: 20 }); bug1('twin', 226, { hp: 1, max: 3 }); }, tick() { fast(G.grid[1][0]); } } },
    fri: { n: 'Большой баг', d: 'Очень крепкий, кусает больно. Одного Вадима мало.', s: 'Я временное решение. С 2009 года.', bug: 1, show: { len: 230, init() { put1('vadim', 0, { cd: 14 }); put1('sloth', 1, { hp: 130 }); bug1('fri', 246); }, tick() { fast(G.grid[1][0]); } } },
  };
  const know = () => { const s = save2.stat; if (!s.night || typeof s.night !== 'object') s.night = {}; return s.night; }, fresh1 = id => !know()[id];
  const meet = id => { if (quiet || G.mute || !fresh1(id) || G.meets.includes(id) || G.meet && G.meet.id === id) return; G.meets.push(id); };
  // Показ живёт в своём состоянии: та же логика, без звука, случайность игры не тронута
  function inLab(M, f) { const g = G, r = rngS; G = M.lab; quiet = true; rngS = M.rnd; try { f(); } finally { M.lab = G; M.rnd = rngS; G = g; rngS = r; quiet = false; } }
  function labStart(M) { M.lt = 0; M.rnd = 4242; M.lab = blank(1); inLab(M, () => { Object.assign(G, { mute: true, cof: 900, shown: 900, q: [], to: [V0 + 12, 98] }); for (const q of G.cards) q.open = true; G.cards.push({ id: 'kir', ...CARD.kir, left: 0, open: true }); MEET[M.id].show.init(); if (M.id !== 'coffee') G.cof = G.shown = 200; G.fx = []; }); }
  function labStep(M) { const D = MEET[M.id].show; if (++M.lt >= D.len) return labStart(M); inLab(M, () => { G.t++; G.shake = G.stop = 0; G.shown += (G.cof - G.shown) * .25; if (G.bump) G.bump--; stepFx(); for (const u of units()) stepUnit(u); G.en = G.en.filter(stepBug); D.tick(M.lt); for (const o of [...units(), ...G.en]) o.bubT = 0; }); }
  function stepMeet() {
    if (!G.meet) { G.meet = { id: G.meets.shift(), t: 0 }; G.drag = null; labStart(G.meet); S('item'); return; }
    const M = G.meet; M.t++; labStep(M); if (hit.a || hit.b || hit.ok || hit.c || hit.r) nextMeet();
  }
  function nextMeet() { if (G.meet.t < 24) return; know()[G.meet.id] = 1; store(); G.meet = null; S('menu'); } // первые кадры не считаем: вдруг игрок как раз жал своё
  function skipMeets() { for (const id in MEET) know()[id] = 1; store(); G.meet = null; G.meets = []; S('menu'); }
  function drawLab(M, x, y, w, h) {
    const z = w / VWD, top = by(1) - h / z + 9; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.scale(z, z); c.translate(-V0, -top); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    inLab(M, () => { c.drawImage(bg(), 0, 0); shade(66, by(1), 34); put(ART_D.rack(0, M.lt & 16 ? 1 : 0), 66, by(1) + 1, 24, 56); for (const u of units().reverse()) drawUnit(u); for (const e of G.en) drawBug(e); for (const f of G.fx) drawFx(f); if (M.id === 'coffee') { rect(V0 + 4, 88, 46, 18, INK); rect(V0 + 5, 89, 44, 16, '#fff4dc'); put(O.cup(), V0 + 14, 97 - (G.bump > 0 ? 1 : 0), 7, 7, { k: 1 }); text(c, String(Math.round(G.shown)), V0 + 46, 93, '#7a3410', { align: 'right' }); } });
    c.restore(); c.imageSmoothingEnabled = false; const e = Math.min(M.lt, MEET[M.id].show.len - M.lt); if (e < 6) { c.globalAlpha = 1 - e / 6; rect(x, y, w, h, INK); c.globalAlpha = 1; }
  }
  const BIG = { coffee: () => [ART_D.coffee(0, 3), DX, DY, 1.75], sloth: () => [ART_D.sloth(0, G.meet.t >> 5 & 1), DX + 3, DY, 1.75], gena: () => [ART_D.gena(G.meet.t >> 5 & 1), DX, DY, 1.75], twin: () => [ART_D.twin(G.meet.t >> 3 & 1), BX, BY, 1.75], fri: () => [ART_D.fri(G.meet.t >> 4 & 1, 0), 42, 67, 1.5] };
  function drawMeet() {
    const M = G.meet, D = MEET[M.id], q = CARD[M.id], k = Math.min(1, M.t / 10), x = 14, y = 26 + Math.round((1 - k) * (1 - k) * 40), W0 = 452; rect(0, 0, VW, VH, `rgba(10,8,24,${.72 * k})`); panel(x, y, W0, 208); 
    text(c, D.bug ? 'НОВЫЙ БАГ' : M.id === 'coffee' ? 'БЕЗ НЕЁ НИКАК' : 'НОВЫЙ ДРУГ', x + 12, y + 9, D.bug ? '#c8323a' : '#3a7a4a'); text(c, D.n || q.n, x + 12, y + 21, '#d0386a', { scale: 2.2 });
    if (!D.bug) { const s = tr('Цена: ') + q.cost, w = Type.width(c, s, 1.5); text(c, s, x + W0 - 34 - w, y + 20, '#7a3410', { scale: 1.5 }); put(O.cup(), x + W0 - 20, y + 25, 7, 7, { k: 1 }); }
    // Крупный портрет и окошко, где он уже за делом
    rect(x + 10, y + 44, 124, 98, INK); c.save(); c.beginPath(); c.rect(x + 12, y + 46, 120, 94); c.clip(); rect(x + 12, y + 46, 120, 94, faceBox[M.id] ? faceBox[M.id][0] : { coffee: '#4a5a86', sloth: '#5a3a70', gena: '#a88a5a', twin: '#3a5a4a', fri: '#5a4a3a' }[M.id]); rect(x + 12, y + 126, 120, 14, 'rgba(8,6,20,.22)');
    const br = 1 + Math.sin(M.t * .07) * .012, [im, ax, ay, z] = BIG[M.id] ? BIG[M.id]() : [pal(M.id, M.id === 'ivan' ? 2 : 0), 96, 182, .56]; if (im) put(im, x + 72, y + 135, ax, ay, { k: z, sy: BIG[M.id] ? 0 : br }); c.restore();
    rect(x + 140, y + 44, 302, 98, INK); drawLab(M, x + 142, y + 46, 298, 94);
    { const s = tr(D.d), z = [1.75, 1.6, 1.45, 1.3].find(z => Type.width(c, s, z) <= W0 - 24) || 1.2; text(c, s, 240, y + 149, '#2a1c30', { align: 'center', scale: z }); }
    { const s = lang === 'en' ? '"' + tr(D.s) + '"' : '«' + tr(D.s) + '»'; text(c, s, 240, y + 172, '#a02a62', { align: 'center', scale: Type.width(c, s, 1.5) <= W0 - 24 ? 1.5 : 1.3 }); }
    text(c, how === 'touch' ? 'Пропустить всех' : hintKeys('{esc}: пропустить всех'), x + 12, y + 194, '#8a6a4a'); if (M.t > 24) text(c, hintKeys(how === 'mouse' ? 'КЛИК: дальше' : how === 'touch' ? 'ТАП: дальше' : '{a}: дальше'), x + W0 - 12, y + 194, '#d0386a', { align: 'right' });
  }

  Mini2.night = { prize: 'Награда: рубли и фляжки в следующий бой',
    name: 'ПОДНИМИ ПРОД', music: 'm_night', bg: '#1c2446', over: null,
    rules: ['Ставь друзей на линии. Не пускай багов к серверу.', TOUCH ? 'Тап по карточке, потом по клетке.' : 'Проще мышью: кликни друга, потом клетку.', ...(TOUCH ? [] : ['{move}: клетка. {b}: карточка. {a}: поставить.'])],
    start, step, draw, touch, key, use: (id, r, k) => use(id, r, k), act: (r, k) => act(r, k), hint: id => hint(id), CARD, EN, MEET, get how() { return how; },
    lab: { RAMP, tone, ball, cyl, lay, limb, memo, slothLie, fit2, put, rect, frameBox, shade, zz: () => O.zz(), H },
  };
})();
addTR(`ПОДНИМИ ПРОД|GET THE SITE UP|LEVANTA LA WEB
Ставь друзей на линии. Не пускай багов к серверу.|Put friends in the lanes. Keep bugs off the server.|Pon amigos en las líneas. Que no lleguen al servidor.
Прод лежит.|Production's down.|Producción se ha caído.
Понимаю его.|I know the feeling.|Le entiendo.
Кто лежит?|Who's down?|¿Quién se ha caído?
Сайт. Для всех. Поднимаем до шести.|The website. Everybody's. It has to be up by six.|La web. La de todos. Hay que levantarla antes de las seis.
ПЯТНИЦА. ВЕЧЕР.|FRIDAY. EVENING.|VIERNES. NOCHE.
ОБНОВЛЕНИЕ.|UPDATE.|ACTUALIZACIÓN.
Кто обновляет в пятницу?!|Who updates on a Friday?!|¿Quién actualiza un viernes?
…А. Я.|...Oh. Me.|...Ah. Yo.
Меня никто не проверял!|Nobody tested me!|¡A mí nadie me ha probado!
Я тут три года живу!|I've lived here three years!|¡Llevo tres años viviendo aquí!
Меня уже чинили! Два раза!|They've fixed me already! Twice!|¡A mí ya me arreglaron! ¡Dos veces!
И нас чинили!|They fixed us too!|¡Y a nosotros!
Я ВРЕМЕННОЕ РЕШЕНИЕ!|I'M A TEMPORARY FIX!|¡SOY UNA SOLUCIÓN PROVISIONAL!
Выключил и включил. Себя.|Turned it off and on again. Me.|Apagar y encender. Hecho. Yo.
Тут сквозит. Из сервера.|There's a draught. From the server.|Hay corriente. Del servidor.
ПРОД СТОИТ!|IT'S UP!|¡EN PIE!
Никому не дышать!|Nobody breathe!|¡Que nadie respire!
ПРОД СИДИТ|IT'S SITTING UP|ESTÁ SENTADO
Уже хорошо.|That'll do.|Algo es algo.
ПРОД ЛЕЖИТ|IT'S DOWN|SIGUE EN EL SUELO
Зато ровно.|But neatly.|Pero recto.
А...|Ah...|A...
А-а...|Ah-ah...|A-a...
А-а-а...|Ah-ah-ah...|A-a-a...
АПЧХИ!|ACHOO!|¡ACHÍS!
Прод сидит. Для пятницы это успех|It's sitting up. For a Friday, that's a win|Está sentada. Para ser viernes, es un éxito
Геннадий|Gennady|Guennadi
Летим аккуратно!|Fly safely!|¡Volamos con cuidado!
Осторожно, ступенька!|Mind the step!|¡Cuidado con el escalón!
Хорошего вечера!|Have a lovely evening!|¡Que pase buena noche!
Погоди. Спина.|Hang on. My back.|Espere. La espalda.
Продолжим?|Shall we?|¿Seguimos?
Вынесет пятерых и попросит кофе|Throws out five, then needs coffee|Echa a cinco y pide café
Этого уже чинили: станет два!|Fixed before: it'll become two!|Ya lo arreglaron: ¡serán dos!
СМЕНА ВСЁ!|SHIFT'S OVER!|¡FIN DE TURNO!
{move}: клетка. {b}: карточка. {a}: поставить.|{move}: cell. {b}: card. {a}: place.|{move}: casilla. {b}: carta. {a}: poner.
Тап по карточке, потом по клетке.|Tap a card, then a cell.|Toca una carta y luego una casilla.
Кофемашина|Coffee machine|Cafetera
варит кофе: на него зовут друзей|brews coffee: it buys friends|hace café: con él llamas amigos
Кушай, кушай!|Eat, eat!|¡Come, come!
Голодный, вот и ломаешь!|Hungry, that's why you break things!|¡Con hambre, claro que rompes cosas!
Добавки?|Seconds?|¿Repites?
А может, не надо?|Maybe let's not?|¿Y si mejor no?
Раз!|One!|¡Una!
И ещё раз!|One more!|¡Otra más!
И правда...|Fair point...|Pues es verdad...
Зачем я?|Why am I here?|¿Para qué existo?
Пойду уточню|I'll double-check|Voy a consultarlo
Ням!|Yum!|¡Ñam!
Где норма?!|Where's my quota?!|¿Y mi cuota?
Засчитано!|It counts!|¡Cuenta!
Сначала кофе, потом друзья|Coffee first, friends second|Primero café, luego amigos
Сытый баг тяжелеет, а потом спит|A fed bug gets heavy, then naps|El bug lleno pesa y luego duerme
Пришёл Вадим! Ставь его против бага|Vadim is here! Put him in a bug's lane|¡Llegó Vadim! Ponlo en la fila del bug
Ленивец: клади багу поперёк дороги|Sloth: lay him across a bug's path|Perezoso: atraviésalo en el camino
ПЕРЕНЕСЛИ НА ПОНЕДЕЛЬНИК|MOVED TO MONDAY|APLAZADO AL LUNES
В ПОНЕДЕЛЬНИК|ON MONDAY|EL LUNES
18:00. БАГИ УШЛИ ДОМОЙ|6 PM. BUGS WENT HOME|18:00. LOS BUGS SE VAN
ЗАКРЫТ|CLOSED|CERRADO
СЫТ|FULL|LLENO
ПШИК!|PFFT!|¡PFFF!
ПОДВИНУЛИ|MOVED ASIDE|LO APARTARON
ЗА ДОБАВКОЙ!|GETTING SECONDS!|¡VOY POR MÁS!
Я ПОДУМАЮ|I'LL THINK ABOUT IT|ME LO PIENSO
ПЕРЕРЫВ!|BREAK TIME!|¡DESCANSO!
ВЫКЛЮЧИЛ. ВКЛЮЧИЛ.|OFF. AND ON AGAIN.|APAGO. ENCIENDO.
АПТАЙМ|UPTIME|UPTIME
ПТ |FRI |VIE 
БЭКЛОГ|BACKLOG|BACKLOG
НЕ ТРОГАЙ: РАБОТАЕТ|DON'T TOUCH: IT WORKS|NO TOCAR: FUNCIONA
секунды|seconds|segundos
секунда|second|segundo
Кликни клетку, где стрелка|Click the cell with the arrow|Haz clic en la casilla de la flecha
Жми {a}. Мышью проще: кликни клетку|Press {a}. Mouse is easier: click the cell|Pulsa {a}. Con ratón es más fácil: clic
Тапни клетку, где стрелка|Tap the cell with the arrow|Toca la casilla de la flecha
Кофе капает сам. На него зовут друзей|Coffee drips by itself. It buys friends|El café cae solo. Con él llamas amigos
Мало кофе! Ему нужно 25|Not enough coffee! He needs 25|¡Falta café! Necesita 25
Этот друг придёт позже|This friend comes later|Este amigo llega luego
этот друг придёт позже|this friend comes later|este amigo llega luego
Иван: ставь туда, где багов много|Ivan: put him where bugs crowd|Iván: ponlo donde haya más bugs
Геннадий: ставь поближе к багам|Gennady: put him close to the bugs|Guennadi: ponlo cerca de los bugs
Баг идёт к серверу! Не пускай до 18:00|A bug! Keep it off the server until 18:00|¡Un bug! Protege el servidor hasta las 18
Баг у сервера: минус 20%. На нуле прод ляжет|At the server: minus 20%. Zero: site down|Un bug llegó: menos 20%. A cero, se cae
Устал! Кликни по нему: дашь кофе|He's tired! Click him to give coffee|¡Está cansado! Haz clic y dale café
Устал! Встань на него и жми {a}: дашь кофе|He's tired! Go to him, press {a}: coffee|¡Está cansado! Ve a él y pulsa {a}: café
Устал! Тапни по нему: дашь кофе|He's tired! Tap him to give coffee|¡Está cansado! Tócalo y dale café
Заказ принят! Встанет сюда сам|Order placed! It will come by itself|¡Pedido hecho! Vendrá aquí solo
Тут занято|It's taken|Ocupado
Кофе: |Coffee: |Café: 
Готов через |Ready in |Listo en 
 с| s| s
Кофе|Coffee|Café
на него зовут друзей. Капает сам|it buys friends. Drips by itself|con él llamas amigos. Cae solo
Аптайм|Uptime|Uptime
баг дошёл до сервера: минус 20%. Ноль: прод лёг|a bug at the server costs 20%. Zero: site down|cada bug en el servidor quita 20%. Cero: se cae
Пятница|Friday|Viernes
продержись до 18:00. Флажок: большой баг|hold until 18:00. Flag: a big bug|aguanta hasta las 18:00. Bandera: bug grande
Багов пропущено: |Bugs let in: |Bugs colados: 
Пять багов дошли до серверов. Ставь Вадима на каждую дорожку|Five bugs got to the servers. Put a Vadim in every lane|Cinco bugs llegaron. Pon un Vadim en cada fila
кидает обеды: баг наелся и уснул|throws lunches: a full bug falls asleep|lanza comida: el bug lleno se duerme
спит поперёк дороги, баги упираются|sleeps across the lane, bugs get stuck|duerme en medio, los bugs se atascan
выносит багов. Устал: дай ему кофе|carries bugs out. Tired: give him coffee|saca a los bugs. Si se cansa, dale café
отговаривает багов: они идут назад|talks bugs out of it: they walk back|convence a los bugs: se dan la vuelta
сильно бьёт багов. Устал: дай кофе|hits bugs hard. Tired: give him coffee|pega fuerte. Si se cansa, dale café
БЕЗ НЕЁ НИКАК|YOU NEED THIS ONE|SIN ELLA, NADA
НОВЫЙ ДРУГ|NEW FRIEND|NUEVO AMIGO
НОВЫЙ БАГ|NEW BUG|NUEVO BUG
Цена: |Price: |Precio: 
КЛИК: дальше|CLICK: next|CLIC: seguir
ТАП: дальше|TAP: next|TOCA: seguir
{a}: дальше|{a}: next|{a}: seguir
{esc}: пропустить всех|{esc}: skip them all|{esc}: saltar todos
Пропустить всех|Skip them all|Saltar todos
Варит кофе. На кофе приходят друзья.|Makes coffee. Coffee brings friends.|Hace café. El café trae amigos.
Вам с молоком? Молока нет.|With milk? There is no milk.|¿Con leche? No hay leche.
Кидает в багов обеды. Баг наелся и уснул.|Throws lunches at bugs. A full bug falls asleep.|Lanza comida a los bugs. El bug lleno se duerme.
Сначала заимочка, потом ломай!|First a lunchkin, then break things!|¡Primero la manduquita, luego rompe!
Спит поперёк дороги. Баги упираются и стоят.|Sleeps across the lane. Bugs bump in and stop.|Duerme en medio. Los bugs chocan y se paran.
Я на работе. Не будите.|I'm at work. Don't wake me.|Estoy trabajando. No me despierten.
Отговаривает багов. Они уходят, но потом вернутся.|Talks bugs out of it. They leave, then come back.|Convence a los bugs. Se van, pero luego vuelven.
Я бы туда не шёл. Там сквозняк.|I wouldn't go there. There's a draught.|Yo no iría. Hay corriente.
Выносит багов за дверь. Устанет: дай ему кофе.|Carries bugs out. When he's tired, give him coffee.|Saca a los bugs. Si se cansa, dale café.
Выход там, уважаемый. Ой, спина.|The exit is there, sir. Ow, my back.|La salida es por ahí, señor. Ay, la espalda.
Сильно бьёт багов. Устанет: дай ему кофе.|Hits bugs hard. When he's tired, give him coffee.|Pega fuerte a los bugs. Si se cansa, dale café.
Один баг, сорок строк. Я посчитал.|One bug, forty lines. I counted.|Un bug, cuarenta líneas. Las conté.
Двойной баг|Double bug|Bug doble
Уснёт, и из него выскочат два маленьких.|Falls asleep, and two small ones pop out.|Se duerme y salen dos pequeños.
Большой баг|Big bug|Bug grande
Очень крепкий, кусает больно. Одного Вадима мало.|Very tough, bites hard. One Vadim is not enough.|Muy duro, muerde fuerte. Un solo Vadim no basta.
Я временное решение. С 2009 года.|I'm a temporary fix. Since 2009.|Soy una solución provisional. Desde 2009.
Проще мышью: кликни друга, потом клетку.|Easier with a mouse: click a friend, then a cell.|Más fácil con ratón: clic en un amigo y en una casilla.`);
