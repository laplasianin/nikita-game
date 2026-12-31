// Мини-игра «Займи лежак»: пляж, шесть утра, полотенца. Шесть ходов, одно действие за ход, поле 5×4.
//
// BeachLogic — чистые функции (состояние не портят, случайность только в раскладке при создании партии):
//   create(level, seed) -> s;  legal(s) -> [{ t: 'take'|'nap'|'food', i }];  act(s, a) -> новое s;  plan(s, k) -> { i, steal } | null
//   rival(s, k, план) -> новое s (в s.log — что вышло);  next(s) -> следующий ход;  score(s, p);  value(s, i) — лежак в тени стоит 2
// Стороны: 0 — Никита, 1.. — туристы, -1 — свободно. Действие зависит от клетки: свободный лежак — полотенце,
// свой — ленивец сверху, лежак под соперником — «Бесплатный завтрак!».
// Правила туристов: Раиса ищет тень (и отнимает чужую), Аркадий идёт напролом и сворачивает, Слава прыгает через лежак.
const BeachLogic = (() => {
  const W5 = 5, H4 = 4, TURNS = 6, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // влево, вниз, вправо, вверх — [строка, столбец]
  const MAPS = [
    { who: ['raya', 'ark'], me: [10], start: [[4], [19]], shade: [[6, 12, 2, 13, 15], [11, 7, 1, 13, 17], [5, 12, 16, 3, 8]] },
    { who: ['raya', 'ark'], me: [15], start: [[4, 3], [9]], shade: [[11, 7, 2, 13, 5], [16, 12, 6, 3, 8], [10, 12, 7, 18, 1]] },
    { who: ['raya', 'ark', 'slava'], me: [10], start: [[4], [19], [2]], shade: [[6, 12, 16, 8, 14], [11, 7, 17, 13, 5], [15, 12, 1, 8, 13]] },
  ];
  const go = (i, d) => { const r = Math.floor(i / W5) + d[0], k = i % W5 + d[1]; return r < 0 || k < 0 || r >= H4 || k >= W5 ? -1 : r * W5 + k; }, dist = (a, b) => Math.abs(Math.floor(a / W5) - Math.floor(b / W5)) + Math.abs(a % W5 - b % W5);
  const copy = s => ({ ...s, own: s.own.slice(), nap: s.nap.slice(), riv: s.riv.map(q => ({ ...q })), log: [] });
  function create(level = 1, seed0 = 1) {
    const M = MAPS[level - 1], s = { lv: level, turn: 1, own: Array(20).fill(-1), nap: Array(20).fill(0), shade: M.shade[seed0 % 3], me: M.me[0], food: 2, sloth: 2, riv: M.who.map((id, k) => ({ id, pos: M.start[k][0], dir: 0, off: 0 })), over: false, log: [] };
    for (const i of M.me) s.own[i] = 0; M.start.forEach((l, k) => l.forEach(i => { s.own[i] = k + 1; })); return s;
  }
  const value = (s, i) => s.shade.includes(i) ? 2 : 1, tiles = (s, p) => s.own.map((o, i) => i).filter(i => s.own[i] === p), score = (s, p) => tiles(s, p).reduce((v, i) => v + value(s, i), 0), best = s => Math.max(...s.riv.map((_, k) => score(s, k + 1)));
  const foodOk = s => s.food > 0 && (s.lv > 1 || s.turn > 1), napOk = s => s.sloth > 0 && (s.lv > 1 || s.turn > 2); // на первом уровне новое приходит по одному
  function legal(s) {
    const o = [], mine = tiles(s, 0), F = s.own.map((q, i) => i).filter(i => s.own[i] < 0 && (!mine.length || mine.some(j => dist(i, j) === 1))); for (const i of F) o.push({ t: 'take', i });
    if (napOk(s)) for (const i of mine) if (!s.nap[i]) o.push({ t: 'nap', i }); if (foodOk(s)) s.riv.forEach((q, k) => { if (!q.off) o.push({ t: 'food', i: q.pos, k }); }); return o;
  }
  const nearest = (T, i) => T.sort((x, y) => dist(x, i) - dist(y, i))[0];
  function act(s, a) {
    const n = copy(s); if (!a) return n; if (a.t === 'take') { n.own[a.i] = 0; n.me = a.i; } else if (a.t === 'nap') { n.nap[a.i] = 1; n.sloth--; }
    else { const q = n.riv[a.k], p = a.k + 1; n.food--; q.off = 1; q.why = 'food'; if (tiles(n, p).length > 1) { n.own[q.pos] = -1; n.freed = q.pos; q.pos = nearest(tiles(n, p), a.i); } } return n;
  }
  // Передышки: Раиса мажется кремом, Аркадий делает зарядку (ходы, когда турист стоит)
  const REST = [{ raya: [2, 5], ark: [3, 6] }, { raya: [2, 5], ark: [3, 6] }, { raya: [3, 5], ark: [2, 4], slava: [3, 6] }];
  // Куда собрался турист k. Лежаки под ленивцем туристы обходят
  function plan(s, k) {
    const q = s.riv[k], p = k + 1, can = i => i >= 0 && (s.own[i] < 0 || s.own[i] === 0 && !s.nap[i]), mk = i => ({ i, steal: s.own[i] === 0 }); if (q.off || (REST[s.lv - 1][q.id] || []).includes(s.turn)) return null;
    const mine = tiles(s, p), near = s.own.map((o, i) => i).filter(i => can(i) && mine.some(j => dist(i, j) === 1)), any = () => { const f = near.filter(i => s.own[i] < 0).sort((a, b) => value(s, b) - value(s, a) || dist(a, q.pos) - dist(b, q.pos) || a - b)[0]; return f === undefined ? null : mk(f); };
    if (q.id === 'raya') { const w = i => value(s, i) * 2 - (s.own[i] === 0 ? 1.5 : 0), L = near.filter(i => s.own[i] < 0 || value(s, i) > 1).sort((a, b) => w(b) - w(a) || dist(a, q.pos) - dist(b, q.pos) || a - b); return L.length ? mk(L[0]) : null; }
    if (q.id === 'ark') { for (const t of [0, 3, 1, 2]) { const dir = (q.dir + t) % 4, i = go(q.pos, DIR[dir]); if (can(i)) return { ...mk(i), dir }; } return any(); }
    const J = DIR.map(d => { const m = go(q.pos, d); return m < 0 ? -1 : go(m, d); }).filter(i => i >= 0 && s.own[i] < 0).sort((a, b) => value(s, b) - value(s, a) || a - b); return J.length ? mk(J[0]) : any();
  }
  // Турист k делает то, что показывала стрелка pl
  function rival(s, k, pl) {
    const n = copy(s), q = n.riv[k]; if (q.off) { q.off--; n.log = [q.why === 'nap' ? 'snore' : 'eat']; return n; } if (!pl) { n.log = ['rest']; return n; } const o = n.own[pl.i];
    if (o === 0 && n.nap[pl.i]) { q.off = 1; q.why = 'nap'; n.log = ['nap']; return n; } if (o > 0 || o === 0 && !pl.steal) { n.log = ['busy']; return n; }
    n.log = [o === 0 ? 'steal' : 'take']; n.own[pl.i] = k + 1; q.pos = pl.i; if (pl.dir !== undefined) q.dir = pl.dir; if (o === 0 && n.me === pl.i) { const T = tiles(n, 0); if (T.length) n.me = nearest(T, pl.i); } return n;
  }
  function next(s) { const n = copy(s); n.freed = undefined; if (n.turn >= TURNS) n.over = true; else n.turn++; return n; }
  const plans = s => s.riv.map((_, k) => plan(s, k)), round = (s, a) => { const P = plans(s); let n = act(s, a); P.forEach((pl, k) => { n = rival(n, k, pl); }); return next(n); };
  const stars = s => { const d = score(s, 0) - best(s); return d >= 3 ? 3 : d > 0 ? 2 : tiles(s, 0).length > 2 && d >= (s.lv > 1 ? -4 : -6) ? 1 : 0; };
  return { TURNS, create, legal, act, plan, plans, rival, next, round, score, best, value, stars, tiles, dist };
})();
(() => {
  const L = BeachLogic, A = Mini2.night.lab, { RAMP, tone, ball, cyl, lay, limb, memo, put, rect, frameBox, shade, slothLie } = A; // кисти общие с «Подними прод»
  const X0 = 60, Y0 = 72, CW = 72, CH = 40, px = i => X0 + i % 5 * CW + CW / 2, py = i => Y0 + Math.floor(i / 5) * CH + 33;
  const SIDE = [['#3c9ce8', '#1c5ca0', '#b8e4ff'], ['#e8485c', '#9c1c38', '#ffc4c8'], ['#f0a020', '#a05c0c', '#ffe8a0'], ['#a05cd8', '#5c2c90', '#e4c8ff']]; // цвет полотенец: Никита и туристы
  const WHO3 = { raya: { n: 'Раиса Львовна', d: 'ищет тень, отнимет и твою' }, ark: { n: 'Аркадий', d: 'идёт напролом, не глядя' }, slava: { n: 'Слава', d: 'прыгает через лежак' } };
  const SAY = {
    raya: { take: ['Мы на минутку! На две недели!', 'Это сестре! Она в мае будет!', 'Нас девять!'], steal: ['Полотенце упало само!', 'Вам тень вредна!'], busy: ['Тут была моя панама!'], nap: ['Ой, какой тёпленький...'], food: ['Блинчики?!'], rest: ['Лежу за двоих!'] },
    ark: { take: ['Я тут с пяти утра лежу!', 'По расписанию!', 'Будильник, спасибо!'], steal: ['Тут не подписано!'], busy: ['Не по расписанию!'], nap: ['Пять минуточек...'], food: ['Каша по расписанию!'], rest: ['Делаю зарядку!'] },
    slava: { take: ['Оп!', 'Матрас, вперёд!'], steal: ['Оп!'], busy: ['Не допрыгнул!'], nap: ['Мягко. Останусь'], food: ['Чур, мне два!'], rest: ['Сдуваю матрас!'] },
    nik: { take: ['Полотенце легло. Везёт ему!', 'Моё! Я первый!', 'Кто встаёт в шесть?!'], fold: ['Он меня ест!'], nap: ['Ложись. Ты умеешь'], food: ['Бесплатный завтрак!'], lost: ['Э! Там же я!'] },
  };

  // ---------- Картинки ----------
  // Лежак 84×50, изголовье слева; p — чьё полотенце (-1 нет)
  const A_bed = memo(p => spr(84, 50, g => {
    lay(g, q => { for (const [x, y] of [[14, 38], [66, 38], [20, 44], [72, 44]]) q.r(x, y - 8, 3, 9, RAMP.wood[1]); q.poly([[8, 26], [66, 26], [78, 40], [18, 40]], RAMP.wood[3]); for (let i = 0; i < 9; i++) q.l(18 + i * 6, 26, 28 + i * 6, 39, RAMP.wood[i & 1 ? 4 : 2], 2); q.r(18, 40, 60, 3, RAMP.wood[2]); q.r(18, 40, 60, 1, RAMP.wood[5]); });
    lay(g, q => { q.poly([[4, 12], [16, 10], [32, 27], [24, 39], [16, 28]], RAMP.wood[3]); for (let i = 0; i < 4; i++) q.l(7 + i * 3, 13 - i * .5, 21 + i * 3, 33 - i * 2, RAMP.wood[i & 1 ? 2 : 4], 2); });
    if (p < 0) return; const [B, D, W] = SIDE[p]; lay(g, q => { q.poly([[8, 9], [20, 8], [34, 26], [64, 26], [75, 39], [77, 45], [62, 45], [26, 41], [18, 27]], B); });
    for (let y = 6; y < 47; y++) for (let x = 4; x < 80; x++) { if (g.get(x, y) !== B) continue; const u = x - (y - 26) * .8, m = (((Math.round(u) % 12) + 12) % 12) - 6, b = y % 9 - 4; let q = null; if (p === 0) { if ((u + 210) % 14 < 3) q = W; } else if (p === 1) { if (m * m + b * b < 3) q = '#ffe060'; else if (m * m + b * b < 10 && (Math.abs(m) < 2 || Math.abs(b) < 2)) q = '#ffffff'; } else if (p === 2) { if ((Math.floor(u / 6) + Math.floor(y / 5)) & 1) q = W; } else if ((y + Math.round(Math.sin(u * .5) * 2)) % 7 < 2) q = W; if (y > 41) q = D; if (q) g.p(x, y, q); }
    if (p === 0) { ball(g, 50, 33, 6, 4.6, RAMP.cream, .15); g.r(46, 32, 2, 2, '#24386f').r(52, 32, 2, 2, '#24386f').r(49, 34, 2, 1, '#24386f'); }
  }));
  const A_umb = memo(() => spr(76, 58, g => {
    lay(g, q => { q.r(36, 14, 3, 42, RAMP.cream[1]); q.r(36, 14, 1, 42, '#ffffff'); }); lay(g, q => { for (let y = 0; y < 22; y++) for (let x = -32; x <= 32; x++) { const v = (22 - y) / 22, w = 32 * Math.sqrt(Math.max(0, 1 - v * v)); if (Math.abs(x) > w) continue; const s = Math.floor((x / Math.max(1, w) + 1) * 3.99); q.p(37 + x, 4 + y, tone(s & 1 ? RAMP.cream : RAMP.amber, .86 - (x + 20) / 110 - y / 90, x + 40, y)); } for (let i = 0; i < 8; i++) q.e(9 + i * 8, 26, 4, 3, i & 1 ? '#fff8ea' : '#f8b83c', i & 1 ? '#c4b4a0' : '#d07c20'); }); lay(g, q => ball(q, 37, 3, 2.5, 2.5, RAMP.red, .2));
  }));
  const A_sloth = memo(f => spr(60, 34, g => slothLie(g, 4, 6, f, 0)));
  const A_food = memo(() => spr(26, 24, g => { lay(g, q => { q.e(12, 18, 11, 4, '#ffffff', '#c4ccdc'); }); lay(g, q => { ball(q, 11, 12, 8, 5.5, RAMP.amber, .08); q.l(6, 9, 8, 15, RAMP.amber[1]).l(11, 7, 12, 16, RAMP.amber[1]).l(16, 9, 15, 15, RAMP.amber[1]); }); lay(g, q => ball(q, 19, 14, 3, 3, RAMP.red, .15)); }));
  const A_gull = memo(f => spr(34, 26, g => { lay(g, q => { ball(q, 17, 15, 10, 6, RAMP.cream, .15); q.poly([[22, 12], [33, 10], [31, 15], [24, 18]], '#8a94a8'); if (f) q.poly([[14, 13], [20, 1], [25, 13]], '#c8d0e2'); else q.poly([[12, 13], [28, 12], [22, 18]], '#b0b8cc'); }); lay(g, q => ball(q, 8, 9, 5, 5, RAMP.cream, .2)); lay(g, q => { q.r(0, 9, 5, f ? 2 : 3, '#f8a020'); if (f) q.r(1, 12, 4, 2, '#d07c20'); }); g.r(6, 7, 2, 3, INK); g.r(15, 21, 1, 4, '#f8a020').r(20, 21, 1, 4, '#f8a020'); }));
  const A_crab = memo(f => spr(56, 34, g => { lay(g, q => { q.poly([[6, 22], [50, 22], [54, 31], [2, 31]], '#74cc48'); for (let i = 0; i < 6; i++) q.poly([[8 + i * 8, 22], [11 + i * 8, 22], [10 + i * 9, 31], [6 + i * 9, 31]], '#d0f88c'); }); lay(g, q => { for (const d of [-1, 1]) { for (let i = 0; i < 3; i++) q.l(28 + d * 9, 20, 28 + d * (15 + i * 2), 19 + i * 4, RAMP.red[2], 2); limb(q, [[28 + d * 10, 17], [28 + d * 17, 12 - f * 2]], RAMP.red, 1.6); ball(q, 28 + d * 18, 9 - f * 2, 4.4, 4, RAMP.red, .1); } }); lay(g, q => ball(q, 28, 19, 12, 7, RAMP.red, .08)); for (const x of [23, 31]) { lay(g, q => { q.r(x, 9, 2, 5, RAMP.red[2]); q.e(x + 1, 8, 2.6, 2.8, '#ffffff'); }); g.r(x, 7, 2, 3, INK); } g.r(25, 20, 7, 1, INK); }));
  // Окно с абуэлой 104×84: ставни нараспашку, пучок, халат, скалка поперёк подоконника
  const A_win = memo(() => spr(108, 84, g => {
    lay(g, q => { q.r(24, 4, 60, 70, RAMP.cream[2]); q.r(24, 4, 60, 2, '#ffffff'); }); g.r(29, 9, 50, 62, '#4a2a4a').r(29, 9, 50, 3, '#2e1830'); for (const x of [2, 86]) lay(g, q => { q.r(x, 6, 20, 66, RAMP.green[2]); for (let y = 10; y < 68; y += 5) q.r(x + 3, y, 14, 3, RAMP.green[1]).r(x + 3, y, 14, 1, RAMP.green[4]); });
    lay(g, q => { ball(q, 54, 66, 21, 15, RAMP.pink); for (let i = 0; i < 9; i++) q.r(38 + i * 4, 58 + i * 5 % 11, 2, 2, '#ffffff'); }); lay(g, q => { ball(q, 54, 13, 7, 6, RAMP.felt, .3); ball(q, 54, 30, 17, 16, RAMP.felt, .3); }); lay(g, q => ball(q, 54, 35, 13, 14, RAMP.skin, .06));
    for (const x of [44, 56]) { g.r(x, 30, 9, 8, INK).r(x + 1, 31, 7, 6, '#d8f4ff').r(x + 3, 32, 3, 4, INK); } g.r(53, 33, 3, 1, INK).l(43, 26, 51, 29, '#8a94a8', 2).l(65, 26, 57, 29, '#8a94a8', 2); lay(g, q => q.e(54, 45, 6, 4.5, '#7a1c2c')); g.r(50, 42, 8, 2, '#ffffff'); lay(g, q => { q.r(18, 70, 72, 6, RAMP.wood[4]); q.r(18, 70, 72, 1, RAMP.wood[5] || '#fff0c0'); }); lay(g, q => { limb(q, [[70, 60], [80, 52], [82, 42]], RAMP.pink, 3); ball(q, 82, 38, 4, 4, RAMP.skin, .1); q.l(76, 40, 98, 28, RAMP.wood[4], 5); });
  }));
  // Туристы 56×68, опора (28,64). f: 0 стоит, 1 шаг, 2 руки вверх
  const face = (g, x, y, sh) => { lay(g, q => ball(q, x, y, 9, 9, RAMP.skin, .06)); if (sh) g.r(x - 6, y - 3, 6, 5, INK).r(x + 2, y - 3, 6, 5, INK).r(x - 7, y - 3, 16, 1, INK).r(x - 5, y - 2, 2, 1, '#8ad0ff').r(x + 3, y - 2, 2, 1, '#8ad0ff'); else for (const d of [-4, 3]) g.r(x + d, y - 3, 4, 5, '#ffffff').r(x + d + 1, y - 2, 2, 3, INK); g.r(x - 1, y + 2, 4, 2, RAMP.skin[1]); };
  const A_man = memo((id, f) => spr(56, 68, g => {
    const k = f === 1 ? 3 : 0, up = f === 2, leg = (x, d, b) => lay(g, q => { limb(q, [[x, 48], [x + d, 60]], RAMP.skin, 2.6); q.r(x + d - 3, 61, 8, 3, b); }), arm = (P, R) => lay(g, q => { limb(q, P, R, 2.4); ball(q, ...P[P.length - 1], 3, 3, RAMP.skin, .1); });
    if (id === 'raya') { leg(23, -k, '#ff8cb8'); leg(33, k, '#ff8cb8'); arm(up ? [[17, 34], [10, 26], [8, 18]] : [[17, 34], [11, 41], [14, 47]], RAMP.skin); lay(g, q => { q.poly([[18, 30], [38, 30], [43, 54], [13, 54]], '#fff8ea'); for (let y = 30; y < 54; y++) for (let x = 12; x < 45; x++) if (q.get(x, y)) q.p(x, y, tone(RAMP.teal, .7 - (x - 14) / 60, x, y)); for (const [x, y] of [[20, 35], [31, 33], [25, 42], [37, 44], [18, 49], [31, 50]]) { q.r(x - 1, y, 5, 2, '#ffd84a').r(x, y - 1, 3, 4, '#ffd84a').r(x + 1, y, 1, 2, '#e8485c'); } });
      face(g, 28, 21, 1); g.r(25, 26, 7, 2, '#c8323a'); lay(g, q => { ball(q, 28, 12, 20, 5, RAMP.amber, .1); ball(q, 28, 8, 9.5, 6.5, RAMP.amber, .12); q.r(19, 10, 19, 3, '#c8323a'); }); lay(g, q => { for (let i = 0; i < 4; i++) { q.r(36, 33 + i * 4, 15, 4, ['#e8485c', '#ffffff', '#ff8cb8', '#e8485c'][i]); q.r(36, 33 + i * 4, 15, 1, '#ffd4dc'); } }); arm(up ? [[38, 33], [46, 25], [48, 16]] : [[38, 34], [44, 48], [49, 49]], RAMP.skin); }
    else if (id === 'ark') { leg(24, -k, '#5c3018'); leg(33, k, '#5c3018'); for (const [x, d] of [[24, -k], [33, k]]) lay(g, q => { q.r(x + d - 2, 54, 6, 7, '#ffffff'); q.r(x + d - 2, 55, 6, 1, '#c8323a'); }); lay(g, q => { ball(q, 28, 37, 10, 11, RAMP.cream); for (let y = 26; y < 49; y += 4) for (let x = 16; x < 41; x++) if (q.get(x, y)) q.p(x, y, '#3c62ac').p(x, y + 1, '#3c62ac'); }); lay(g, q => { cyl(q, 18, 41, 21, 10, RAMP.wood, .05); q.r(18, 41, 21, 2, RAMP.wood[1]); q.r(27, 41, 4, 2, '#ffd84a'); });
      face(g, 28, 19); lay(g, q => { ball(q, 24, 24, 5.5, 2.6, RAMP.felt, .42); ball(q, 33, 24, 5.5, 2.6, RAMP.felt, .42); }); lay(g, q => { ball(q, 28, 11, 13, 3.4, RAMP.cream, .05); ball(q, 28, 7, 8.5, 5.5, RAMP.cream, .05); q.r(20, 9, 17, 2, '#3c62ac'); }); arm(up ? [[18, 31], [11, 24], [9, 15]] : [[18, 32], [12, 39], [15, 45]], RAMP.cream); const y = up ? 12 : 38; arm(up ? [[38, 31], [44, 24], [45, 18]] : [[38, 32], [42, 40], [44, 42]], RAMP.cream); lay(g, q => { q.r(41, y - 6, 3, 3, RAMP.red[2]).r(49, y - 6, 3, 3, RAMP.red[2]); ball(q, 46, y, 6, 6, RAMP.red); }); g.e(46, y, 4, 4, '#ffffff'); g.l(46, y, 46, y - 3, INK).l(46, y, 48, y + 1, INK); }
    else { leg(23, -k, '#38943c'); leg(33, k, '#38943c'); g.r(16, 62, 9, 2, '#74cc48').r(30, 62, 11, 2, '#74cc48'); lay(g, q => { ball(q, 28, 35, 9, 11, RAMP.skin); q.r(19, 41, 19, 9, '#a05cd8'); q.r(19, 41, 19, 2, '#e4c8ff'); }); arm(up ? [[19, 30], [12, 23], [10, 14]] : [[19, 31], [13, 38], [17, 44]], RAMP.skin); face(g, 28, 18); g.l(25, 23, 31, 23, INK).p(32, 22, INK); lay(g, q => { ball(q, 27, 9, 10, 5, RAMP.wood, .1); }); lay(g, q => { q.r(19, 10, 19, 5, '#38943c'); q.r(21, 11, 6, 3, '#c0fff0').r(30, 11, 6, 3, '#c0fff0'); }); lay(g, q => { for (let i = 0; i < 4; i++) cyl(q, 38 + i * 4, up ? 12 : 26, 4, 30, i & 1 ? RAMP.pink : RAMP.cream, .05); }); arm(up ? [[37, 30], [42, 26], [45, 28]] : [[37, 31], [41, 38], [45, 40]], RAMP.skin); }
  }));
  const A_nik = memo(f => { const k = mkCanvas(64, 64); k.getContext('2d').drawImage(heroSheet('s', 8), f % 4 * 64, (f >> 2) * 64, 64, 64, 0, 0, 64, 64); return k; });
  const A_sand = memo(() => { const k = mkCanvas(VW, VH - 58), x = k.getContext('2d'), im = x.createImageData(VW, VH - 58); for (let j = 0; j < VH - 58; j++) for (let i = 0; i < VW; i++) { const n = Math.sin(i * .035 + j * .12) + Math.sin(i * .013 - j * .07 + 2), b = BAYER[(j & 3) * 4 + (i & 3)], wet = clamp(1 - (j - 6 - Math.sin(i * .05) * 2) / 7, 0, 1), v = Math.floor((.5 + n * .14 + b * .5) * 3) / 3, r = rnd(i * 3.1 + j * 57), q = r > .994 ? -40 : r < .006 ? 22 : 0; im.data.set([232 + v * 14 - wet * 62 + q, 194 + v * 14 - wet * 60 + q, 134 + v * 12 - wet * 34 + q, 255], (j * VW + i) * 4); } x.putImageData(im, 0, 0); return k; });
  if (!PORTRAIT.tourist) PORTRAIT.tourist = (x, y) => c.drawImage(A_man('raya', 0), 8, 0, 40, 40, x, y, 48, 48);

  // ---------- Партия ----------
  let s = null, U = null, K = null, told = false; const S = (n, ...a) => { const f = Sound.sfx[n]; if (f) f(...a); };
  // Одно облачко за раз: новое гасит старое, ответ (after) ждёт своей очереди
  const say3 = (who, l, t = 100, after) => { const b = { who, s: Array.isArray(l) ? pick(l) : l, t }; if (after) U.bub.push(b); else U.bub = [b]; };
  function start(lv) {
    s = L.create(clamp(lv | 0 || 1, 1, 3), ri(0, 2)); K = miniKit(); U = { t: 0, mode: 'me', mt: 0, cur: L.legal(s)[0].i, rep: 0, plans: [], bub: [], pop: Array(20).fill(0), men: s.riv.map(q => ({ x: px(q.pos), y: py(q.pos), tx: px(q.pos), ty: py(q.pos), hop: 0 })), nik: { x: px(s.me), y: py(s.me), hop: 0, up: 0, sad: 0, fold: 0 }, idle: 0, lazy: 0, bar: [1, 1, 1, 1], fin: null, drag: null, no: 0, gull: 0 };
    for (const q of s.riv) for (const f of [0, 1, 2]) A_man(q.id, f); for (let p = -1; p <= s.riv.length; p++) A_bed(p); for (const f of [0, 1]) { A_sloth(f); A_gull(f); } A_umb(); A_food(); A_sand(); A_win(); // рисуем заранее, чтобы не дёргалось в партии
    Mini2.beach.dbg = { get s() { return s; }, get U() { return U; } }; turn(); if (s.lv === 1 && !told && !MiniDemo.on) { told = true; say([['tourist', 'Тут занято. С прошлого лета.'], ['nik', 'Так вас же тут не было!'], ['tourist', 'Полотенце было.']]); }
  }
  const mode = m => { U.mode = m; U.mt = 0; }, actAt = i => U.legal.find(a => a.i === i) || null;
  function turn() {
    mode('me'); U.plans = L.plans(s); U.legal = L.legal(s); U.tip = s.lv > 1 ? null : { 1: 'Кидай полотенце! Лежак в тени: 2 очка', 2: 'Завтрак: выбери туриста, и он убежит', 3: 'Ленивец: на свой лежак, никто не отнимет', 4: 'Стрелка: куда пойдёт турист. Успей первым!' }[s.turn] || null;
    if (s.turn === L.TURNS) K.banner('ПОСЛЕДНИЙ ХОД!', '#ff9a5a', 90); S('tick');
  }
  function doAct(i) {
    const a = actAt(i); if (!a) { U.no = 12; S('bad'); K.pop(s.own[i] > 0 ? 'Чужой!' : s.own[i] === 0 ? 'Уже твой' : 'Далеко!', px(i), py(i) - 30, '#ff9a8a'); return false; }
    U.lazy = 0; play(a); return true;
  }
  function play(a) {
    U.a = a; mode('act'); const N = U.nik; if (!a) return; if (a.t === 'take') { N.hop = 16; N.x0 = N.x; N.y0 = N.y; S('jump'); } else S(a.t === 'nap' ? 'sloth' : 'cheer'); if (a.t === 'food') { N.up = 60; say3('nik', SAY.nik.food, 60); }
  }
  function land() { // действие Никиты сработало
    const a = U.a; if (!a) return; const was = s; s = L.act(s, a); const x = px(a.i), y = py(a.i); U.pop[a.i] = 16;
    if (a.t === 'take') { const v = L.value(s, a.i), first = U.plans.some(p => p && p.i === a.i && !p.steal); K.pop('+' + v, x, y - 34, v > 1 ? '#ffe060' : '#b8ffb0', v > 1); K.burst(x, y - 12, v > 1 ? 20 : 10, v > 1 ? ['#ffe060', '#ffffff', '#3c9ce8'] : ['#f8e0a8', '#3c9ce8'], 1.8); S('land'); if (v > 1) S('power'); else S('pick', 4); if (first) K.pop('Успел!', x, y - 48, '#8cffb0'); else if (s.turn === 1) say3('nik', SAY.nik.take[0]); else if (rng() < .25) { U.nik.fold = 60; S('tape'); say3('nik', SAY.nik.fold); } else if (rng() < .4) say3('nik', SAY.nik.take); } // лежак складывается вместе с Никитой: просто шутка, лежак остаётся
    if (a.t === 'nap') { K.burst(x, y - 14, 12, ['#a4d4f8', '#ffffff']); K.shake(3); S('land'); say3('nik', SAY.nik.nap); }
    if (a.t === 'food') { const q = was.riv[a.k]; U.men[a.k].run = 1; say3(q.id, SAY[q.id].food); S('dash'); if (s.freed !== undefined) { K.burst(x, y - 12, 14, [SIDE[a.k + 1][0], '#ffffff']); K.pop('Свободно!', x, y - 30, '#ffe060'); } }
  }
  function leap(m, x, y, hy, then) { m.x0 = m.x; m.y0 = m.y; m.tx = x; m.ty = y; m.hop = 18; m.hy = hy; m.next = then || null; }
  function rivalGo(k) { // ход туриста k по стрелке
    const q = s.riv[k], m = U.men[k], pl = U.plans[k], was = s; s = L.rival(s, k, pl); const r = U.r = s.log[0]; if (r === 'eat' || r === 'snore') return; if (r === 'rest') { say3(q.id, SAY[q.id].rest); return; }
    const x = px(pl.i), y = py(pl.i); leap(m, x, y, q.id === 'slava' ? 34 : 14, () => {
      if (r === 'take' || r === 'steal') { const v = L.value(s, pl.i), N = U.nik; U.pop[pl.i] = 16; K.burst(x, y - 12, 10, [SIDE[k + 1][0], '#f8e0a8']); K.pop('+' + v, x, y - 32, SIDE[k + 1][2]); S('stomp'); if (r === 'steal') { K.shake(6); S('bad'); K.pop('ОТНЯЛИ!', x, y - 46, '#ff7a6a'); say3('nik', SAY.nik.lost, 70); N.sad = 60; if (was.me === pl.i) { N.hop = 16; N.x0 = N.x; N.y0 = N.y; } } if (r === 'steal' || rng() < .55) say3(q.id, SAY[q.id][r], 100, r === 'steal'); }
      else if (r === 'busy') { U.gull = 70; S('boing'); say3(q.id, SAY[q.id].busy); leap(m, px(q.pos), py(q.pos), 10); } else { K.pop('УСНУЛ!', x, y - 44, '#a4d4f8'); S('sloth'); say3(q.id, SAY[q.id].nap); }
    });
  }
  function finish() { const me = L.score(s, 0), b = L.best(s), st = L.stars(s), win = me > b; mode('fin'); U.fin = { me, b, st, win }; U.tip = null; U.bub = []; const busy = i => s.nap[i] * 2 + (s.riv.some((q, k) => Math.abs(U.men[k].x - px(i)) + Math.abs(U.men[k].y - py(i)) < 30) ? 4 : 0), sh = L.tiles(s, 0).sort((p, q) => busy(p) - busy(q) || L.value(s, q) - L.value(s, p))[0]; U.fin.bed = sh === undefined ? s.me : sh; K.banner(win ? 'ПЛЯЖ ТВОЙ!' : me === b ? 'НИЧЬЯ' : 'ПЛЯЖ НЕ ТВОЙ', win ? '#a8e85c' : '#ff9a5a', 90); S(win ? 'cheer' : 'boo'); if (win) { K.burst(240, 110, 40, ['#ffd84a', '#3c9ce8', '#ff8cb8', '#ffffff'], 3); U.nik.up = 60; } }
  function end() { const { st, win, me, b } = U.fin; K.done(); Mini2.beach.stats = { me, b, st, sec: Math.round(U.t / 60) }; Mini2.beach.over = { stars: st, reward: { rub: st ? 30 + st * 40 + s.lv * 20 : 15, ...(st > 1 ? { charge: { flasks: st - 1 } } : {}) }, note: win ? 'Никита лежал целую секунду' : st ? 'Почти! Лежак в тени идёт за два' : 'Бери лежаки в тени: они идут за два' }; }

  function step() {
    U.t++; U.mt++; K.step(); if (U.no) U.no--; if (U.gull) U.gull--; for (let i = 0; i < 20; i++) if (U.pop[i]) U.pop[i]--; if (U.bub[0] && --U.bub[0].t <= 0) U.bub.shift(); [0, ...s.riv.map((_, k) => k + 1)].forEach(p => { U.bar[p] += (L.score(s, p) - U.bar[p]) * .15; });
    const N = U.nik; for (const k of ['up', 'sad', 'fold']) if (N[k]) N[k]--; if (N.hop) { const to = U.mode === 'fin' ? [N.tx, N.ty] : [px(U.mode === 'act' && U.a ? U.a.i : s.me), py(U.mode === 'act' && U.a ? U.a.i : s.me)], k = 1 - --N.hop / 16; N.x = lerp(N.x0, to[0], k); N.y = lerp(N.y0, to[1], k); }
    for (const m of U.men) { if (m.run) { m.run++; m.x = Math.min(520, m.x + 4); } if (m.hop) { const q = 1 - --m.hop / 18; m.x = lerp(m.x0, m.tx, q); m.y = lerp(m.y0, m.ty, q); if (!m.hop && m.next) { const f = m.next; m.next = null; f(); } } }
    if (U.mode === 'me') control();
    else if (U.mode === 'act') { if (U.mt === 17) land(); if (U.mt > (U.a ? U.a.t === 'food' ? 74 : 56 : 8)) { U.ri = 0; mode('riv'); } }
    else if (U.mode === 'riv') { if (U.ri >= s.riv.length) { s = L.next(s); if (s.over) return finish(); back(); return turn(); } if (U.mt === 1) rivalGo(U.ri); const w = U.r === 'eat' || U.r === 'snore' ? 14 : U.r === 'busy' || U.r === 'steal' || U.r === 'nap' ? 84 : 62; if (U.mt >= w) { U.ri++; U.mt = 0; } }
    else { // победил и наконец лёг — ровно в эту секунду распахивается окно; проиграл — и на песке занято
      const w = U.fin.win; if (U.mt === 70) { N.hop = 16; N.x0 = N.x; N.y0 = N.y; N.tx = w ? px(U.fin.bed) : 30; N.ty = w ? py(U.fin.bed) : 230; S('jump'); } if (U.mt === 87) { N.lie = 1; S('land'); if (w) S('sloth'); }
      if (U.mt === 147) { if (w) { U.fin.win2 = U.t; K.ban = null; K.shake(12); S('slam'); S('rumble'); N.lie = 0; N.sad = 200; for (let i = 0; i < 20; i++) U.pop[i] = 16; } else { U.fin.crab = 1; S('blip'); say3('crab', 'Занято.', 170); N.lie = 0; N.sad = 200; } } if (U.mt > 330 || U.mt > 165 && anyOk()) end(); }
  }
  // Туристы возвращаются с завтрака и просыпаются
  function back() { s.riv.forEach((q, k) => { const m = U.men[k]; if (q.off) return; if (m.run) { m.run = 0; m.x = 500; m.y = py(q.pos); } if (Math.abs(m.x - px(q.pos)) + Math.abs(m.y - py(q.pos)) > 2) leap(m, px(q.pos), py(q.pos), 10); }); }
  function control() {
    const dx = (held.r || hit.r ? 1 : 0) - (held.l || hit.l ? 1 : 0), dy = (held.d || hit.d ? 1 : 0) - (held.u || hit.u ? 1 : 0); let mv = 0; if (!dx && !dy) U.rep = 0; else if (hit.l || hit.r || hit.u || hit.d) { mv = 1; U.rep = 18; } else if (--U.rep <= 0) { mv = 1; U.rep = 8; }
    U.idle = dx || dy || anyOk() || U.drag ? 0 : U.idle + 1; if (mv) { const i = clamp(Math.floor(U.cur / 5) + dy, 0, 3) * 5 + clamp(U.cur % 5 + dx, 0, 4); if (i !== U.cur) { U.cur = i; S('tick'); } }
    if (hit.b || hit.c) { const l = [...new Set(U.legal.map(a => a.i))]; U.cur = l[(l.indexOf(U.cur) + 1) % l.length]; S('menu'); } else if (U.mt > 6 && (hit.a || hit.ok) && doAct(U.cur)) return;
    // Долго думает — засыпает стоя, и ход пропадает
    const lim = U.lazy ? 480 : 1800; if (U.idle === lim - 260) say3('nik', 'Глаза... закрываются...', 240); if (U.idle < 5) U.nik.doze = 0; if (U.idle >= lim) { U.idle = 0; U.lazy = 1; U.nik.doze = 1; K.pop('Задремал: ход мимо!', U.nik.x, U.nik.y - 50, '#a4d4f8'); S('sloth'); play(null); }
  }
  const cell = (x, y) => { const k = Math.floor((x - X0) / CW), r = Math.floor((y - Y0 + 2) / CH); return k < 0 || k > 4 || r < 0 || r > 3 ? -1 : r * 5 + k; };
  function touch(x, y, id, ph) { if (!U) return; if (U.mode === 'fin') { if (ph === 'down') hit.ok = 1; return; } if (U.mode !== 'me') { U.drag = null; return; } const i = cell(x, y); U.idle = 0; if (ph === 'down') { if (i >= 0) { U.cur = i; U.drag = { id }; } } else if (U.drag && U.drag.id === id) { if (ph === 'move') { if (i >= 0) U.cur = i; } else { U.drag = null; if (i >= 0) doAct(i); } } }

  // ---------- Рисование ----------
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };
  function drawSea() {
    const k = clamp((s.turn - 1 + (U.mode === 'fin' ? 1 : 0)) / 6, 0, 1), t = U.t; for (let i = 0; i < 5; i++) rect(0, 24 + i * 4, VW, 4, mix(['#5a4a9a', '#8a5aa8', '#d87a9a', '#ffa880', '#ffd090'][i], ['#4aa8f0', '#6abcf4', '#8accf8', '#aadcfa', '#ccecfc'][i], k)); const sy = 46 - k * 14, sx = 330; c.fillStyle = '#fff0b0'; ell(sx, sy, 8, 8); c.globalAlpha = .25; ell(sx, sy, 12 + Math.sin(t * .05), 12); c.globalAlpha = 1;
    rect(0, 44, VW, 18, mix('#4a5aa8', '#2a9ad0', k)); rect(0, 44, VW, 1, mix('#ffd0a0', '#d8f4ff', k)); for (let i = 0; i < 46; i++) rect(Math.round((i * 61 + Math.sin(t * .02 + i) * 6) % VW), 46 + i * 7 % 14, 5 + i % 4, 1, i % 3 ? 'rgba(255,255,255,.35)' : '#ffd8b0'); for (let i = 0; i < 9; i++) if ((t + i * 13) % 60 < 40) rect(sx - 9 + (i * 7) % 18, 45 + i * 2, 6, 1, '#fff0b0');
    { const w = (t * .12) % 560 - 40; rect(w, 41, 18, 4, '#fff8ea'); rect(w + 3, 38, 9, 3, '#e8485c'); rect(w + 13, 34, 1, 7, INK); }
    c.drawImage(A_sand(), 0, 58); const sea = mix('#4a6ab0', '#3aacd8', k); for (let x = 0; x < VW; x += 4) { const y = Math.round(60 + Math.sin(x * .05 + t * .02) * 2 + Math.sin(t * .03) * 1.5); rect(x, 58, 4, Math.max(0, y - 58), sea); rect(x, y, 4, 2, '#ffffff'); }
  }
  function arrow(x0, y0, x1, y1, col, t) { const D = Math.hypot(x1 - x0, y1 - y0) || 1, u = (x1 - x0) / D, v = (y1 - y0) / D, e = D - 12; for (const q of [0, 1]) { for (let d = 14; d < e; d += 1.5) { if (((d - t * .5) % 10 + 10) % 10 > 6.5) continue; const w = q ? 4 : 7; rect(Math.round(x0 + u * d - w / 2), Math.round(y0 + v * d - w / 2), w, w, q ? col : INK); } for (let k = 0; k < 11; k++) for (let i = -k * .8; i <= k * .8; i++) { const d = e + 8 - k, w = q ? 2 : 5; rect(Math.round(x0 + u * d - v * i - w / 2), Math.round(y0 + v * d + u * i - w / 2), w, w, q ? col : INK); } } }
  const zz = (x, y, t) => { for (let n = 0; n < 2; n++) { const k = (t + n * 26) % 52; put(A.zz(), x + k * .25, y - k * .45, 5, 5, { k: k < 26 ? .5 : .75 }); } };
  function drawCell(i) {
    const x = px(i), y = py(i), o = s.own[i], a = U.mode === 'me' ? actAt(i) : null, p = .5 + Math.sin(U.t * .12) * .5, k = U.pop[i], dy = k ? -Math.abs(Math.sin(k * .2)) * 6 : 0, thr = U.mode === 'me' && U.plans.find(q => q && q.i === i);
    if (s.shade.includes(i)) { c.fillStyle = 'rgba(70,40,90,.26)'; ell(x + 2, y - 7, 33, 15); } shade(x, y - 1, 54); if (o >= 0) { c.globalAlpha = .32; rect(x - 35, y - 32, 70, 38, SIDE[o][0]); c.globalAlpha = 1; } if (thr && thr.steal && U.t & 16) { c.globalAlpha = .4; rect(x - 35, y - 32, 70, 38, '#ff3a3a'); c.globalAlpha = 1; }
    if (!(U.nik.fold && s.me === i)) put(A_bed(o), x, y + dy, 42, 44, { k: .75 }); if (a && a.t === 'take') { frameBox(x - 34, y - 31, 68, 36, `rgba(20,90,50,${.4 + p * .5})`); frameBox(x - 33, y - 30, 66, 34, `rgba(120,255,150,${.55 + p * .45})`); }
    if (s.nap[i]) { put(A_sloth((U.t + i * 9) >> 5 & 1), x + 1, y - 9 + dy, 28, 28, { k: .75 }); zz(x - 12, y - 26, U.t + i * 17); }
  }
  const umb = i => put(A_umb(), px(i) - 12, py(i) - 7, 37, 56, { k: .75, rot: Math.sin(U.t * .02 + i) * .02 });
  function man(k) {
    const q = s.riv[k], m = U.men[k], y = m.y - 2 - (m.hop ? Math.sin((1 - m.hop / 18) * 3.14) * m.hy : 0), run = m.run, walk = run || m.hop; if (m.x > 505) return; shade(m.x + 14, m.y - 1, 22); const im = A_man(q.id, run ? 2 : walk ? U.t >> 2 & 1 : 0);
    if (q.off && q.why === 'nap' && !m.hop) { put(im, m.x + 12, y - 8, 28, 40, { k: .75, rot: -1.4 }); zz(m.x + 6, y - 24, U.t); return; } put(im, m.x + 14, y - (run ? Math.abs(Math.sin(run * .4)) * 5 : 0), 28, 64, { k: .75, sy: walk ? 0 : 1 + Math.sin(U.t * .08 + k) * .014, rot: run ? .12 : 0 });
    const a = U.mode === 'me' && actAt(q.pos); if (a && a.t === 'food') { const b = Math.sin(U.t * .1 + k) * 2, X = clamp(m.x + 26, 0, 452); rect(X, y - 52 + b, 22, 19, INK); rect(X + 1, y - 51 + b, 20, 17, U.cur === q.pos ? '#ffd84a' : '#fff4dc'); put(A_food(), X + 11, y - 43 + b, 13, 12, { k: .75 }); }
  }
  function nik() {
    const N = U.nik, h = N.hop ? Math.sin((1 - N.hop / 16) * 3.14) * 20 : 0; if (N.lie) { drawHeroFrame(116, N.x + 4, N.y - (U.fin.win ? 8 : 0), 1); zz(N.x - 12, N.y - 30, U.t); return; }
    if (N.fold) { const w = 1 - Math.min(1, (60 - N.fold) / 6, N.fold / 8) * .5; put(A_nik(11), N.x, N.y - 6, 30, 63, { k: .75, sx: w }); put(A_bed(0), N.x - 9, N.y, 42, 44, { k: .75, rot: -.9 * (1 - w) * 2, sx: w }); put(A_bed(0), N.x + 11, N.y, 42, 44, { k: .75, rot: .9 * (1 - w) * 2, sx: w, face: -1 }); return; }
    const f = N.sad || N.doze ? 11 : N.hop ? 9 : N.up ? 8 : U.t % 170 < 8 ? 1 : 0; shade(N.x + 14, N.y - 1, 22); put(A_nik(f), N.x + 14, N.y - 2 - h, 30, 63, { k: .75 }); if (N.doze) zz(N.x + 20, N.y - 42, U.t);
  }
  function cursor() {
    const i = U.cur, x = px(i), y = py(i), a = actAt(i), q = 1 + (U.t >> 4 & 1), col = a ? { take: '#ffe060', nap: '#a4d4f8', food: '#ffb050' }[a.t] : '#ff8a7a', d = U.no ? (U.no & 2) - 1 : 0; for (const w of [1, 0]) { c.fillStyle = w ? INK : col; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = x + d + u * (34 + q), Y = y - 13 + v * (18 + q); c.fillRect(X - (u > 0 ? 9 : 0) - w, Y - (v > 0 ? 2 : 0) - w, 10 + w * 2, 3 + w * 2); c.fillRect(X - (u > 0 ? 2 : 0) - w, Y - (v > 0 ? 9 : 0) - w, 3 + w * 2, 10 + w * 2); } }
    if (a && a.t === 'take') { c.globalAlpha = .55; put(A_bed(0), x, y, 42, 44, { k: .75 }); c.globalAlpha = 1; } else if (a && a.t === 'nap') { c.globalAlpha = .55 + Math.sin(U.t * .12) * .2; put(A_sloth(0), x + 1, y - 9, 28, 28, { k: .75 }); c.globalAlpha = 1; }
  }
  function drawTop() { // счёт одной полосой: чей кусок длиннее, тот и загорает
    rect(0, 0, VW, 24, '#2a1c30'); rect(0, 23, VW, 1, '#f8b83c'); const P = [0, ...s.riv.map((_, k) => k + 1)], sum = P.reduce((v, p) => v + U.bar[p], 0) || 1, x0 = 8, w = 330, lead = Math.max(...P.map(p => L.score(s, p))); let x = x0; rect(x0 - 1, 4, w + 2, 16, INK);
    P.forEach((p, n) => { const q = n === P.length - 1 ? x0 + w - x : w * U.bar[p] / sum, v = L.score(s, p); rect(x, 5, q, 14, SIDE[p][0]); rect(x, 5, q, 3, SIDE[p][2]); rect(x, 17, q, 2, SIDE[p][1]); if (n) rect(x - 1, 5, 2, 14, INK); const full = tr(p ? WHO3[s.riv[p - 1].id].n.split(' ')[0] : 'Ты') + ' ' + v, short = String(v), str = full.length * 8 + 22 < q ? full : short; if (q > 12) text(c, str, x + q / 2 + (v === lead && q > 34 ? 6 : 0), 8, '#ffffff', { align: 'center', line: SIDE[p][1] }); if (v === lead && q > 34) text(c, '★', x + q / 2 - str.length * 4 - 6, 8, '#ffe060', { line: INK }); x += q; });
    text(c, 'Ход', 348, 8, '#d8c8e0'); const X = 354 + tr('Ход').length * 8; for (let i = 1; i <= L.TURNS; i++) { const z = X + (i - 1) * 13, on = i === s.turn; rect(z, 5, 12, 13, INK); rect(z + 1, 6, 10, 11, i < s.turn || U.mode === 'fin' ? '#6a5a70' : on ? '#ffd84a' : '#4a3a54'); if (on) text(c, String(i), z + 2, 8, '#2a1c30'); }
  }
  function count(x, y, im, ax, ay, k, n, on, lit) { rect(x, y, 50, 34, INK); rect(x + 1, y + 1, 48, 32, lit ? '#ffd84a' : '#fff4dc'); c.globalAlpha = on && n ? 1 : .35; put(im, x + 18, y + 15, ax, ay, { k }); c.globalAlpha = 1; text(c, on ? '×' + n : '?', x + 47, y + 23, on && n ? '#2a1c30' : '#a89880', { align: 'right' }); }
  function caption() {
    const i = U.cur, q = actAt(i), k = s.riv.findIndex((r, n) => r.pos === i && !U.men[n].run), m = U.mode; if (m === 'fin') return [U.fin.win ? 'Лежаков много. Спина одна' : 'Завтра встанем в пять', tr('Ты ') + U.fin.me + tr(', лучший турист ') + U.fin.b];
    if (m === 'act') return ['Никита', U.a ? { take: 'кидает полотенце', nap: 'зовёт ленивца', food: 'кричит про завтрак' }[U.a.t] : 'спит стоя']; if (m === 'riv') { const w = WHO3[s.riv[Math.min(U.ri, s.riv.length - 1)].id]; return [w.n, w.d]; }
    if (k >= 0) return [WHO3[s.riv[k].id].n, q ? 'Завтрак: пропустит ход и потеряет лежак' : WHO3[s.riv[k].id].d, SIDE[k + 1][2]]; if (q) return q.t === 'take' ? ['Занять лежак', L.value(s, i) > 1 ? 'В тени: 2 очка' : 'На солнце: 1 очко'] : ['Уложить ленивца', 'Не отнимут, а вор сам уснёт'];
    return s.own[i] === 0 ? ['Твой лежак', s.nap[i] ? 'Под охраной ленивца' : 'Полотенце лежит. Ты стоишь', '#c8b8d0'] : s.own[i] > 0 ? ['Чужой лежак', 'Хозяин где-то рядом', '#c8b8d0'] : ['Далеко', 'Бери рядом со своими', '#c8b8d0'];
  }
  function draw() {
    if (!s) return; rect(0, 0, VW, VH, INK); c.save(); c.translate(K.off(), 0); drawSea(); const st = s.lv > 1 || s.turn > 1, st2 = s.lv > 1 || s.turn > 2, bl = U.mode === 'me' && s.lv === 1 && U.t & 16; count(4, 100, A_food(), 13, 12, 1, s.food, st, s.turn === 2 && bl); count(4, 140, A_sloth(0), 28, 17, .5, s.sloth, st2, s.turn === 3 && bl);
    { const x = 451, y = 118, m = 360 + (s.turn - 1) * 30 + (U.mode === 'fin' ? 30 : 0), g = U.gull; rect(x - 2, y, 4, 60, INK); rect(x - 1, y, 2, 60, '#8a5026'); rect(x - 22, y - 4, 44, 22, INK); rect(x - 21, y - 3, 42, 20, '#fff8ea'); text(c, Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'), x, y + 3, '#c8323a', { align: 'center' }); put(A_gull(g ? U.t >> 3 & 1 : 0), x, y - 3 - (g ? Math.abs(Math.sin(g * .3)) * 4 : 0), 17, 25, { k: .75 }); }
    for (let r = 0; r < 4; r++) { for (let k = 0; k < 5; k++) if (s.shade.includes(r * 5 + k)) umb(r * 5 + k); for (let k = 0; k < 5; k++) drawCell(r * 5 + k); } if (U.mode === 'me') cursor();
    if (U.fin && U.fin.crab) put(A_crab(U.t >> 4 & 1), 88, 236, 28, 31, { k: .75 }); const M = [[U.nik.y, nik], ...U.men.map((m, k) => [m.y + .1, () => man(k)])].sort((a, b) => a[0] - b[0]); for (const q of M) q[1]();
    for (const i of s.shade) { const x = px(i) + 21, y = py(i) - 3; text(c, '×2', x, y, '#ffe060', { line: INK, align: 'center' }); }
    if (U.mode === 'me') U.plans.forEach((p, k) => { if (!p) return; const m = U.men[k]; if (m.hop || m.run) return; arrow(m.x + 2, m.y - 14, px(p.i), py(p.i) - 14, p.steal ? '#ff4a3a' : SIDE[k + 1][0], U.t); if (p.steal) text(c, '!', px(p.i) - 8, py(p.i) - 46 + Math.sin(U.t * .2) * 2, '#ff4a3a', { scale: 2, line: INK }); });
    K.drawParts(); if (U.gull) K.bub('ЗАНЯТО!', 440, 92, '#c8323a'); for (const b of U.bub.slice(0, 1)) { const k = s.riv.findIndex(q => q.id === b.who), m = b.who === 'crab' ? { x: 80, y: 250 } : k < 0 ? U.nik : U.men[k]; K.bub(b.s, clamp(m.x + 14, 12, 468), Math.max(40, m.y - 50)); } K.drawPops(); if (U.fin && U.fin.win2) { const k = Math.min(1, (U.t - U.fin.win2) / 8), q = 1 + Math.sin(k * 3.14) * .15; rect(0, 24, VW, 214, 'rgba(20,10,40,.35)'); put(A_win(), 240, 196, 54, 84, { k: 1.5, sx: k * q, sy: q }); if (k === 1) { const S2 = 'ТИХИЙ ЧАС ОКОНЧЕН!', w = tr(S2).length * 16 + 18, j = U.t - U.fin.win2 < 40 ? (U.t & 2) - 1 : 0; rect(240 - w / 2 + j, 34, w, 27, INK); rect(242 - w / 2 + j, 36, w - 4, 23, '#fff4dc'); text(c, S2, 240 + j, 40, '#c8323a', { align: 'center', scale: 2 }); } } c.restore(); drawTop();
    rect(0, 238, VW, 32, '#2a1c30'); rect(0, 238, VW, 1, '#f8b83c'); const [a, b, col] = caption(); text(c, a, 8, 244, col || '#ffd84a', { shadow: INK }); text(c, b, 8, 257, '#fff4dc', { shadow: INK }); if (U.mode === 'me' && !TOUCH) { const q = !!actAt(U.cur); K.key('a', q ? 'сделать' : 'нельзя', 472, 241, { align: 'right', hot: q, on: held.a }); }
    if (U.tip && U.mode === 'me' && !K.ban) { const w = tr(U.tip).length * 8 + 14; rect(240 - w / 2, 26, w, 15, INK); rect(241 - w / 2, 27, w - 2, 13, '#ffe9a8'); text(c, U.tip, 240, 30, '#2a1c30', { align: 'center' }); }
  }

  Mini2.beach = { prize: 'Награда: рубли, от 2★ фляжки в бой', name: 'ЗАЙМИ ЛЕЖАК', get music() { return Sound.SONGS.m_beach ? 'm_beach' : 'm_turf'; }, bg: '#c86a4a', over: null, dbg: null,
    rules: ['Кидай полотенце. Чьих лежаков больше, того и пляж. 6 ходов. Лежак в тени идёт за два!', TOUCH ? 'Тап по лежаку: одно действие за ход.' : 'Стрелки: лежак. {a}: действие. Одно за ход.'], start, step, draw, touch, act: i => doAct(i) };
})();
addTR(`ЗАЙМИ ЛЕЖАК|GRAB A LOUNGER|PILLA TUMBONA
Награда: рубли, от 2★ фляжки в бой|Reward: roubles, from 2★ flasks too|Premio: rublos, con 2★ también petacas
Кидай полотенце. Чьих лежаков больше, того и пляж. 6 ходов. Лежак в тени идёт за два!|Throw your towel. Most loungers wins the beach. 6 turns. One in the shade counts as two!|Lanza la toalla. Quien tenga más tumbonas gana la playa. 6 turnos. ¡A la sombra valen doble!
Стрелки: лежак. {a}: действие. Одно за ход.|Arrows: lounger. {a}: act. One a turn.|Flechas: tumbona. {a}: actuar. Una por turno.
Тап по лежаку: одно действие за ход.|Tap a lounger: one action per turn.|Toca una tumbona: una acción por turno.
Тут занято. С прошлого лета.|It's taken. Since last summer.|Está ocupado. Desde el verano pasado.
Так вас же тут не было!|But you weren't even here!|¡Pero si no estabais!
Полотенце было.|The towel was.|La toalla sí.
Полотенце легло. Везёт ему!|The towel gets to lie down. Lucky!|La toalla se tumba. ¡Qué suerte!
Мы на минутку! На две недели!|Just a minute! Or two weeks!|¡Es un minuto! ¡O dos semanas!
Я тут с пяти утра лежу!|I've been lying here since 5 a.m.!|¡Llevo aquí desde las cinco!
Он меня ест!|It's eating me!|¡Me está comiendo!
ЗАНЯТО!|TAKEN!|¡OCUPADO!
Занято.|Taken.|Ocupado.
ТИХИЙ ЧАС ОКОНЧЕН!|SIESTA'S OVER!|¡SE ACABÓ LA SIESTA!
Раиса Львовна|Raisa|Raísa
Раиса|Raisa|Raísa
ищет тень, отнимет и твою|hunts for shade, even yours|busca sombra, hasta la tuya
Аркадий|Arkady|Arkadi
идёт напролом, не глядя|ploughs straight ahead|va recto sin mirar
Слава|Slava|Slava
прыгает через лежак|leaps over a lounger|salta una tumbona
Это сестре! Она в мае будет!|For my sister! She's due in May!|¡Es de mi hermana! ¡Llega en mayo!
Нас девять!|There are nine of us!|¡Somos nueve!
Полотенце упало само!|Your towel just fell off!|¡La toalla se cayó sola!
Вам тень вредна!|Shade is bad for you!|¡La sombra le sienta mal!
Тут была моя панама!|My hat was right there!|¡Ahí estaba mi sombrero!
Ой, какой тёпленький...|Ooh, so warm...|Ay, qué calentito...
Блинчики?!|Pancakes?!|¿¡Tortitas!?
Лежу за двоих!|Lying down for two!|¡Descanso por dos!
По расписанию!|Right on schedule!|¡Según el horario!
Будильник, спасибо!|Thank you, alarm clock!|¡Gracias, despertador!
Тут не подписано!|There's no name on it!|¡No pone su nombre!
Не по расписанию!|That's off schedule!|¡Fuera de horario!
Пять минуточек...|Five more minutes...|Cinco minutitos...
Каша по расписанию!|Porridge on schedule!|¡Avena a su hora!
Делаю зарядку!|Doing my exercises!|¡Hago gimnasia!
Оп!|Hop!|¡Hop!
Матрас, вперёд!|Airbed, charge!|¡Adelante, colchoneta!
Не допрыгнул!|Missed the jump!|¡No llegué!
Мягко. Останусь|Soft. I'm staying|Blandito. Me quedo
Чур, мне два!|Two for me!|¡Yo quiero dos!
Сдуваю матрас!|Deflating my airbed!|¡Desinflo la colchoneta!
Моё! Я первый!|Mine! I was first!|¡Mía! ¡Yo primero!
Кто встаёт в шесть?!|Who gets up at six?!|¿Quién madruga así?
Ложись. Ты умеешь|Lie down. You're a pro|Túmbate. Tú sabes
Бесплатный завтрак!|Free breakfast!|¡Desayuno gratis!
Э! Там же я!|Hey! That's me there!|¡Eh! ¡Ahí estoy yo!
Кидай полотенце! Лежак в тени: 2 очка|Throw a towel! Shaded lounger: 2 points|¡Lanza la toalla! A la sombra: 2 puntos
Завтрак: выбери туриста, и он убежит|Breakfast: pick a tourist, off they run|Desayuno: elige un turista y se irá
Ленивец: на свой лежак, никто не отнимет|Sloth: on your lounger, no one takes it|Perezoso: en la tuya, nadie la quita
Стрелка: куда пойдёт турист. Успей первым!|Arrow: a tourist's next move. Get there first!|Flecha: adónde va el turista. ¡Adelántate!
ПОСЛЕДНИЙ ХОД!|LAST TURN!|¡ÚLTIMO TURNO!
Чужой!|Not yours!|¡Es de otro!
Уже твой|Already yours|Ya es tuya
Далеко!|Too far!|¡Lejos!
Успел!|Got there first!|¡Llegaste!
Свободно!|Free!|¡Libre!
ОТНЯЛИ!|STOLEN!|¡TE LA QUITAN!
УСНУЛ!|FELL ASLEEP!|¡SE DURMIÓ!
ПЛЯЖ ТВОЙ!|THE BEACH IS YOURS!|¡LA PLAYA ES TUYA!
НИЧЬЯ|A DRAW|EMPATE
ПЛЯЖ НЕ ТВОЙ|NOT YOUR BEACH|LA PLAYA NO ES TUYA
Никита лежал целую секунду|Nikita lay down for one whole second|Nikita se tumbó un segundo entero
Почти! Лежак в тени идёт за два|Close! A shaded lounger counts as two|¡Casi! A la sombra valen doble
Бери лежаки в тени: они идут за два|Go for the shade: it counts as two|Busca la sombra: vale doble
Глаза... закрываются...|Eyes... closing...|Se me cierran... los ojos...
Задремал: ход мимо!|Dozed off: turn lost!|Se durmió: ¡turno perdido!
Ты|You|Tú
Ты |You |Tú 
, лучший турист |, best tourist |, mejor turista 
Ход|Turn|Turno
Лежаков много. Спина одна|Many loungers. Only one back|Muchas tumbonas. Una sola espalda
Завтра встанем в пять|Tomorrow we get up at five|Mañana, a las cinco
кидает полотенце|throws the towel|lanza la toalla
зовёт ленивца|calls a sloth|llama a un perezoso
кричит про завтрак|shouts about breakfast|grita que hay desayuno
спит стоя|sleeps standing up|duerme de pie
Завтрак: пропустит ход и потеряет лежак|Breakfast: skips a turn, loses a lounger|Desayuno: pierde turno y tumbona
Занять лежак|Take the lounger|Ocupar tumbona
Уложить ленивца|Lay down a sloth|Tumbar al perezoso
В тени: 2 очка|In the shade: 2 points|A la sombra: 2 puntos
На солнце: 1 очко|In the sun: 1 point|Al sol: 1 punto
Не отнимут, а вор сам уснёт|Can't be stolen: the thief falls asleep|Nadie la roba: el ladrón se duerme
Твой лежак|Your lounger|Tu tumbona
Чужой лежак|Someone's lounger|Tumbona ajena
Далеко|Too far|Lejos
Под охраной ленивца|Guarded by a sloth|La guarda un perezoso
Полотенце лежит. Ты стоишь|The towel lies. You stand|La toalla, tumbada. Tú, de pie
Хозяин где-то рядом|The owner is around|El dueño anda cerca
Бери рядом со своими|Pick one next to yours|Elige una junto a las tuyas
сделать|do it|hacer
нельзя|no|no`);
