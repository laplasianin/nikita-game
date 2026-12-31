// «Верните бутылки!»: гости с бутылками бегут на автобус, Борис бодает Никиту, и тот летит за ними по головам. Один длинный полёт от гаража до остановки.
// Одна кнопка {a}: в воздухе — камнем вниз. Работает всегда, запаса нажатий нет. Чем выше падаешь, тем выше подлетаешь; мимо — шлёпнулся, потерял высоту и скорость.
// Кто под Никитой, на того показывает жёлтая стрелка; пока она горит, удар сам доводит до цели. Упал совсем — прибегает Борис и бодает снова. Проиграть нельзя.
// Порядок обучения: запуск → удар (первые два раза время ждёт) → диван → бельё → кактус → голуби → соседка (таблица EV, по одному, с подписью).
// Бутылки: 12 осталось в гараже, 24 возвращаем в полёте, 3 — в автобусе, сороковая в ленивце. Любое нажатие отвечает сразу: функция act().
(() => {
  const G = .115, HEAD = 40, NEED = 27, FLY = 24, HX = 130, ROOF = 82, LOW = 70, XE = [0, 21500, 22500, 23500]; // тяжесть, рост гостя, всего бутылок у гостей, из них в полёте, место Никиты на экране, крыша автобуса, ниже чего на взлёте удар ждёт, где остановка
  const ZONE = [0, 7, 15]; // с какого куска улицы (по 960) начинаются гаражи, дворы, высотки
  const EV = [['sofa', .15], ['line', .25], ['cactus', .35], ['pig', .45], ['neigh', .57], ['sofa', .66], ['line', .72], ['pig', .79], ['cactus', .85], ['sofa', .9]]; // что и на какой доле пути появляется
  const TAG = { sofa: 'ДИВАН: ПОДБРОСИТ ВЫШЕ', line: 'БЕЛЬЁ: КАК РОГАТКА', cactus: 'КАКТУС: ЛУЧШЕ НЕ НАДО', pig: 'ГОЛУБИ: ПОДВЕЗУТ', neigh: 'СОСЕДКА: ПОЙМАЕТ' };
  const SAID = { sofa: ['Не прыгай! Он в рассрочку!', 'Ещё одиннадцать платежей!', 'Всё. Забирай. Дарю.'], line: ['Кто в здравом уме сушит брюки?!', 'Опять брюки?!'], pig: ['Мне до бара, пожалуйста!', 'И снова здравствуйте!'], cactus: ['ООООХ! НЕ КОЛЕНО!', 'КТО ИХ ТУТ САЖАЕТ?!'], neigh: ['Летаете?! А за лифт кто платит?!'], rug: ['Я его только выбил!', 'Да что ж такое!'] };
  const OW = ['Я только понюхать!', 'Она сама упала!', 'Это моя! Была!', 'Пустая! Ик!', 'Я за закуской бежал!', 'Да она горькая!', 'Мне врач прописал!', 'Я домой нёс! Тебе!'];
  const KNEE = ['Сел. Мягко. На копчик.', 'Второе колено!', 'Я это место уже отбивал!', 'Третье колено!', 'Чьё это колено?!'], GOAT = ['Ме-е. Недолёт.', 'Ме-е. Я каску надел.', 'Ме-е. Рога уже тёплые.', 'Ме-е. Нагнись.'];
  const TIER = [[205, 'КОЛЕНО МОЛЧИТ!'], [260, 'ШОРТЫ ДЫМЯТСЯ!'], [312, 'НИКИТА, ХВАТИТ!']];
  // Финал: [кадров, кто, реплика, что происходит]
  const FIN = [[110, 'nik', 'Успел! Ох!'], [110, 'drv', 'Отправляемся!'], [105, '', '', 'go'], [140, 'drv', 'Конечная!', 'open'], [120, 'pass', 'Мы же метр проехали!'], [120, 'drv', 'Зато без пробок!'], [40, '', '']];
  let S = null, K = null, art = null; const near = (a, b, r) => Math.abs(a - b) < r;

  // ---------- картинки ----------
  function make() {
    if (art) return; const q = spr; art = {
      jar: q(12, 15, g => { g.r(5, 1, 3, 1, '#ffd84a').r(5, 2, 3, 3, '#4aa860').r(4, 5, 5, 1, '#4aa860').r(3, 6, 7, 8, '#3f9a56').r(3, 6, 2, 7, '#c8f0b0').r(5, 2, 1, 3, '#c8f0b0').r(3, 13, 7, 1, '#246a3c').r(4, 8, 6, 4, '#fff4dc').r(5, 9, 4, 1, '#c8283a'); }), // бутылка: заказчик просил бутылки, а не банки
      sofa: q(76, 30, g => { g.r(4, 2, 68, 16, '#c84a6a').r(4, 2, 68, 2, '#f08aa0').r(37, 4, 2, 12, '#8a2c4a').r(2, 14, 72, 10, '#e0647e').r(2, 14, 72, 2, '#ffa8b4').r(0, 8, 8, 16, '#a83a5a').r(68, 8, 8, 16, '#a83a5a').r(0, 8, 8, 2, '#f08aa0').r(68, 8, 8, 2, '#f08aa0').r(6, 24, 4, 5, '#6a4028').r(66, 24, 4, 5, '#6a4028'); for (let i = 0; i < 5; i++) g.r(12 + i * 12, 7, 2, 2, '#ffd8a0'); }),
      cactus: q(30, 50, g => { g.e(15, 19, 7, 17, '#4aa050', '#2c6c4c', '#88d060').l(8, 22, 3, 20, '#4aa050', 5).l(3, 20, 3, 13, '#4aa050', 5).l(22, 26, 27, 23, '#4aa050', 5).l(27, 23, 27, 15, '#4aa050', 5); for (let i = 0; i < 9; i++) g.r(10 + i * 5 % 11, 6 + i * 3, 1, 2, '#f4ffd0'); g.e(15, 3, 4, 3, '#ff7ab0', '#d0486a', '#ffc0d8').poly([[5, 34], [25, 34], [22, 49], [8, 49]], '#d8743c').r(4, 32, 22, 4, '#f09858'); }),
      pig: [0, 1].map(f => q(22, 18, g => { g.e(11, 10, 6, 4.6, '#8a94b4', '#5c6488', '#b8c0dc').e(17, 6, 3, 3, '#7a84a8').r(19, 6, 3, 1, '#f0a040').r(17, 5, 1, 1, '#1c1428').r(14, 9, 4, 1, '#58b090').poly([[2, 10], [7, 8], [6, 13]], '#5c6488'); g.poly(f ? [[6, 10], [14, 10], [6, 17]] : [[7, 9], [14, 9], [6, 0]], '#c8d0e8'); })),
      helm: q(20, 12, g => { g.e(10, 8, 8, 7, '#ffb02a', '#d8781a', '#ffe08a').r(0, 8, 20, 3, '#ffb02a').r(9, 1, 2, 7, '#ffe08a'); }),
      pants: q(20, 26, g => { g.poly([[2, 1], [18, 1], [19, 25], [12, 25], [10, 10], [8, 25], [1, 25]], '#4a6ab8').r(2, 1, 16, 3, '#7a9ae0'); }),
      sheet: q(28, 26, g => { g.r(1, 1, 26, 24, '#fff4dc').r(1, 20, 26, 3, '#7ab0e0').r(1, 1, 26, 2, '#ffffff'); }),
      neigh: q(36, 40, g => { g.r(8, 24, 22, 16, '#d86a8a').r(8, 24, 3, 16, '#a84468'); for (let i = 0; i < 4; i++) g.r(11 + i * 5, 28 + (i & 1) * 4, 2, 2, '#ffe0a0'); g.e(18, 15, 8, 9, '#f0b088', '#c88060', '#ffd0a8').e(18, 7, 10, 6, '#8a5a9a', '#5a3a6a', '#b88ac8'); for (const x of [10, 16, 22, 27]) g.e(x, 6, 3, 3, '#ff9ac0', '#d0607a'); g.r(12, 14, 3, 2, INK).r(19, 14, 3, 2, INK).r(13, 20, 6, 2, '#a83a4a'); }),
      // старая легковушка с сигнализацией
      car: q(92, 42, g => { g.poly([[22, 18], [32, 3], [62, 3], [74, 18]], '#58a8a0').poly([[27, 17], [35, 6], [46, 6], [46, 17]], '#c8f0f0').poly([[50, 17], [50, 6], [60, 6], [68, 17]], '#a0d8e0').r(32, 2, 30, 2, '#90d8c8').r(3, 17, 86, 16, '#3c8c8a').r(3, 17, 86, 3, '#78c8b8').r(3, 28, 86, 5, '#28686c').r(0, 29, 92, 4, '#c0c8d0').r(84, 20, 5, 6, '#ffe890').r(3, 20, 4, 6, '#e84a4a').r(48, 20, 1, 12, '#28686c').r(40, 22, 5, 2, '#c0c8d0'); for (const x of [20, 71]) g.e(x, 34, 7, 7, '#2a2430', '#14101c').e(x, 34, 3, 3, '#c0c8d0'); }),
      // ковёр на перекладине
      rug: q(72, 46, g => { g.r(4, 2, 64, 40, '#a8323c').r(4, 2, 64, 2, '#f08070').r(8, 6, 56, 32, '#e8b04a').r(11, 9, 50, 26, '#8a2440'); for (let i = 0; i < 4; i++) g.poly([[17 + i * 13, 12], [22 + i * 13, 22], [17 + i * 13, 32], [12 + i * 13, 22]], i & 1 ? '#4a8a9a' : '#e8b04a').r(16 + i * 13, 20, 3, 4, '#fff0c0'); for (let x = 5; x < 67; x += 4) g.r(x, 42, 2, 4, '#f8e8c0'); }),
      cloud: q(120, 38, g => { for (const [x, y, r] of [[24, 24, 12], [48, 18, 16], [76, 17, 15], [98, 25, 11]]) g.e(x, y, r * 1.4, r, '#f0b8c0', '#b880a8', '#ffe8e0'); g.r(8, 29, 104, 7, '#b880a8'); }, null),
      plane: q(120, 44, g => { g.e(62, 24, 52, 11, '#f4f0f8', '#a8a0c0', '#ffffff').poly([[8, 22], [2, 2], [14, 2], [30, 18]], '#e8486a').poly([[50, 27], [72, 27], [46, 43], [36, 43]], '#c0b8d0').r(100, 17, 9, 5, '#4a6a9a').r(20, 26, 84, 2, '#e8486a'); for (let i = 0; i < 6; i++) g.r(42 + i * 9, 18, 5, 6, '#ffe098'); }),
      bus: [0, 1].map(o => q(236, 84, g => { // стоит носом вправо; o — двери открыты
        g.r(4, 4, 226, 66, '#ffd05a').r(4, 4, 226, 4, '#fff0a8').r(4, 46, 226, 6, '#e8486a').r(4, 60, 226, 10, '#c8883a').r(4, 4, 4, 66, '#e0a83a'); for (let i = 0; i < 4; i++) g.r(14 + i * 38, 14, 31, 24, INK).r(15 + i * 38, 15, 29, 22, '#5a4a78').r(15 + i * 38, 15, 29, 2, '#8a7aa8');
        g.r(168, 12, 27, 58, INK); if (o) g.r(169, 13, 25, 56, '#3a2c50').r(169, 13, 4, 56, '#8ac0d0').r(190, 13, 4, 56, '#8ac0d0').r(173, 62, 17, 7, '#8a7a90'); else g.r(169, 13, 12, 56, '#8ac0d0').r(182, 13, 12, 56, '#8ac0d0').r(171, 16, 3, 40, '#d8f4ff').r(184, 16, 3, 40, '#d8f4ff');
        g.poly([[201, 12], [224, 12], [229, 40], [201, 40]], '#5a4a78').r(201, 12, 23, 2, '#8a7aa8').r(222, 54, 8, 7, '#fff4c0').r(4, 54, 5, 8, '#e84a4a').r(0, 66, 236, 5, '#5a5068'); for (const x of [46, 206]) g.e(x, 70, 13, 13, '#2a2430', '#14101c').e(x, 70, 6, 6, '#c0c8d0'); })),
      stop: q(60, 100, g => { g.r(6, 6, 48, 26, '#3a6ac0').r(6, 6, 48, 2, '#8ab0f0').r(8, 8, 44, 22, '#4a7ad8').r(28, 32, 4, 68, '#8a94a8').r(28, 32, 1, 68, '#d0d8e8'); }),
    };
    const L = drawBg.layers('yard').filter(l => typeof l !== 'function'); art.far = L.slice(1, 4); art.yard = L[4]; art.floor = L[5]; street();
  }
  // Улица за спиной: небо повыше, дворы с пятиэтажками, высотки
  function street() {
    const { G: Q, tree } = drawBg.kit, rn = n => rnd(n);
    { const g = new Q(480, 460); g.gr(0, 0, 480, 190, ['#0e0c2c', '#1c1848', '#2c2660', '#3c3470']).gr(0, 190, 480, 112, ['#3c3470', '#6a4688', '#b45c84', '#ec8a6c', '#fcc07c', '#ffe4a0']).r(0, 302, 480, 158, '#ffe4a0').e(300, 262, 22, 22, '#ffe098').e(300, 262, 18, 18, '#fff4c8'); for (let i = 0; i < 90; i++) g.r(rn(i) * 480, rn(i + 200) * 180, i % 6 ? 1 : 2, i % 6 ? 1 : 2, i % 4 ? '#8a80c0' : '#f0e8ff'); art.sky = g.canvas(); }
    const block = (g, base, x, w, n, fh, wall, li, dk, sd) => { // панельный дом: n этажей
      const h = n * fh + 16, y = base - h; g.r(x - 1, y - 5, w + 2, h + 5, INK).r(x, y - 4, w, 4, dk).r(x, y, w, h, wall).r(x, y, 3, h, li).r(x + w - 8, y, 8, h, dk);
      for (let f = 0; f < n; f++) { const Y = y + 6 + f * fh; g.r(x, Y + fh - 5, w, 1, dk); for (let i = 0, m = Math.floor((w - 16) / 30); i < m; i++) { const X = x + 12 + i * 30, r = rn(sd + f * 13 + i * 7), on = r > .68, bal = (i + 1) % 3 === 0; g.r(X - 1, Y, 20, 19, INK).r(X, Y + 1, 18, 17, on ? r > .85 ? '#ffd890' : '#f0a868' : '#46385e').r(X + 8, Y + 1, 2, 17, on ? '#fff0c8' : '#6a5a80'); if (on && r > .93) g.e(X + 5, Y + 11, 3, 3, '#5a3a50').r(X + 2, Y + 14, 7, 4, '#5a3a50'); if (bal) g.r(X - 4, Y + 12, 26, 13, INK).r(X - 3, Y + 13, 24, 11, ['#5a7a98', '#8a6a88', '#6a8a78'][Math.floor(r * 97) % 3]).r(X - 3, Y + 13, 24, 1, '#b8c0d0'); } }
      for (let i = 0; i < w / 130; i++) { const X = x + 34 + i * 130; g.r(X - 6, base - 34, 36, 4, dk).r(X, base - 30, 24, 30, INK).r(X + 1, base - 29, 22, 29, '#6a4a3a').r(X + 16, base - 16, 3, 3, '#e8c060'); } };
    const TC = ['#6a6a5c', '#46485a', '#30304a'], ex = (H, f) => { const g = new Q(960, H); f(g, H); const k = g.canvas(), q = k.getContext('2d'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(74,48,98,.42)'; q.fillRect(0, 0, 960, H); return { k, y: 178 - H }; }; // дымка: дома не спорят с Никитой
    art.z2 = ex(240, (g, B) => { block(g, B, 20, 300, 5, 38, '#84607a', '#a87c8a', '#64486a', 3); block(g, B, 400, 210, 5, 38, '#74627e', '#94809a', '#584a6a', 40); block(g, B, 690, 240, 5, 38, '#8a6a74', '#ae8a8a', '#684c62', 77); for (const [x, h] of [[352, 70], [376, 54], [648, 76], [668, 50], [945, 62]]) tree(g, x, B, h, 20, TC); for (const x of [470, 830]) g.r(x, B - 46, 3, 46, '#40344a').r(x + 40, B - 46, 3, 46, '#40344a').r(x, B - 46, 43, 3, '#c85a5a').r(x + 12, B - 44, 1, 32, '#40344a').r(x + 28, B - 44, 1, 32, '#40344a').r(x + 10, B - 12, 21, 3, '#e0b04a'); });
    art.z3 = ex(400, (g, B) => { block(g, B, 30, 180, 9, 36, '#6a5a80', '#8a7aa0', '#50446a', 11); block(g, B, 300, 240, 7, 36, '#7a5a78', '#9c7890', '#5c4464', 55); block(g, B, 640, 180, 9, 36, '#5f6284', '#8084a4', '#484a6c', 91); for (const [x, h] of [[232, 64], [262, 80], [570, 70], [604, 56], [850, 78], [890, 60], [930, 72]]) tree(g, x, B, h, 22, TC); });
  }

  // ---------- камера ----------
  const gs = () => 270 - 42 * S.z + S.cy, sx = x => (x - S.cam) * S.z, sy = h => gs() - h * S.z;
  const fit = h => clamp(230 / (h + 92), .54, 1); // такой масштаб, чтобы и вершина полёта, и земля были на экране

  // ---------- реплики ----------
  const KEEP = 85; // раньше реплику не перебить: её надо успеть прочесть
  const bub = (who, s, n = 130, o, force) => { if (MiniDemo.on || S.demo) return; const b = { who, s, n, t: 0, o }; if (S.bub && S.bub.t < Math.min(KEEP, S.bub.n)) { if (force) S.bq = b; return; } S.bub = b; S.bq = null; }; // важная реплика ждёт, пока дочитают прежнюю
  const line = (k, who, o) => { const a = SAID[k], i = Math.min(a.length - 1, S.said[k] = (S.said[k] === undefined ? -1 : S.said[k]) + 1); bub(who, a[i], 140, o, true); };
  const shout = (s, col = '#ffd84a', n = 100) => { S.big = { s, col, n, t: 0 }; };
  const go = m => { S.mode = m; S.mt = 0; };

  // ---------- начало ----------
  function start(lv, o = {}) {
    make(); K = miniKit(); M.over = null;
    S = { lv, demo: !!o.demo, t: 0, mode: 'open', mt: 0, end: XE[clamp(lv, 1, 3)], x: 340, h: 0, vx: 0, vy: 0, rot: 0, cam: 90, off: 250, z: 1, zt: 1, cy: 0, pow: 0, jars: 0, row: 0, best: 0, nh: 0, press: 0, miss: 0, butts: 0, gs: [], th: [], fj: [], gen: 900, n: 0, ev: EV.map(e => [...e]), met: {}, again: {}, said: {}, ow: ri(0, 7), knee: 0, trail: [], bub: null, big: null, lock: null, to: null, slam: 0, want: 0, stop: 0, carry: null, les: 0, idle: 0, acc: 0, kick: 0, bx: 40, tier: 0, lost: 0, fin: null };
    if (lv > 1 || S.demo) S.les = 4; for (let i = 0; i < 3; i++) S.gs.push(mkGuest(268, i)); S.gs.forEach((g, i) => { g.goal = 420 + i * 50; g.wait = i * 16; });
    if (S.demo) { S.gs.forEach(g => { g.x = g.goal; }); go('aim'); }
  }
  const mkGuest = (x, i = ri(0, 5)) => ({ x, k: i & 1 ? 'gop' : 'bum', v: i % 3, t: ri(0, 60), sp: 1 + S.lv * .08 + rng() * .2, jar: 1, st: 'run', ft: 0 });
  function talk1() { go('talk'); S.gs.forEach(g => { g.x = Math.max(g.x, g.goal); g.st = 'run'; }); say([['nik', 'Стойте! Бутылки верните!'], ['bum', 'Некогда! Автобус уходит!'], ['boris', 'Ме-е. Они быстрые. У тебя колено.'], ['nik', 'И что делать?!'], ['boris', 'Нагнись.']], () => { S.gs.forEach(g => { g.goal = 0; }); go('aim'); }); }

  // ---------- кто встретится по дороге ----------
  function spawn() {
    const u = x => x / S.end, tram = () => { const z = zoneAt(S.gen); return z === 0 ? 'car' : z === 1 ? S.n & 2 ? 'rug' : 'car' : S.n & 2 ? 'car' : 'rug'; };
    while (S.gen < S.x + 1300 && S.gen < S.end - 420) {
      const e = S.ev[0]; if (e && u(S.gen) > e[1] && S.les > 3) { S.ev.shift(); S.gen += 110; S.th.push({ k: e[0], x: S.gen, h: { line: 96, pig: 170, neigh: 176, sofa: 82, cactus: 34 }[e[0]], t: ri(0, 60), v: ri(0, 1), used: 0, u: e[1], first: !S.met[e[0]] && !S.th.some(o => o.k === e[0] && !o.used) }); S.gen += e[0] === 'neigh' ? 330 : 230; continue; } // сюрприз всегда один, вокруг пусто
      const left = FLY - S.jars - S.gs.reduce((a, g) => a + (g.jar && g.x > S.x - 40 ? 1 : 0), 0), i = S.n++ % 6;
      if (left <= 0 || S.les > 3 && i & 1) { const k = tram(); S.th.push({ k, x: S.gen, h: k === 'car' ? 38 : 58, t: 0, v: 0, used: 0 }); }
      else { const m = Math.min(left, S.les < 4 ? 1 : i === 4 && u(S.gen) > .45 ? 2 : 1); for (let j = 0; j < m; j++) { const g = mkGuest(S.gen + j * 30); if (j) g.sp = S.gs[S.gs.length - 1].sp; S.gs.push(g); } S.gen += (m - 1) * 30; }
      S.gen += (S.les < 4 ? 190 : 215) + rng() * 60 + S.lv * 12;
    }
    S.gs = S.gs.filter(g => g.x > S.x - 330); S.th = S.th.filter(o => { if (o.x > S.x - 480) return true; if (!o.used && o.k === 'cactus') meet(o); else if (!o.used && o.first && !S.met[o.k] && o.u < .85 && !(S.again[o.k] > 1)) { S.again[o.k] = (S.again[o.k] || 0) + 1; S.ev.unshift([o.k, 0]); } return false; }); // пролетел мимо нового — встретится ещё раз
  }
  const zoneAt = x => { const i = Math.floor(x / 960); return i >= ZONE[2] ? 2 : i >= ZONE[1] ? 1 : 0; };

  // ---------- полёт ----------
  const press1 = () => hit.a || hit.b || hit.ok || hit.d || hit.u;
  const puff = (n = 5) => K.burst(sx(S.x), sy(S.h + 14), n, ['#ffffff', '#ffe9a8'], 1.4);
  // Любое нажатие отвечает в тот же кадр: звук и движение
  function act() {
    const s = Sound.sfx; S.kick = 14; S.press++;
    if (S.mode === 'open') { s.menu(); if (S.mt > 25) talk1(); return; }
    if (S.mode === 'aim') { if (S.mt < 10) { s.tick(); return; } charge(); return; }
    if (S.mode === 'butt') { s.tick(); puff(3); bub('nik', 'Давай уже!', 60); return; }
    if (S.mode === 'sit') { s.throw(); S.call += 14; puff(4); bub('nik', 'БОРИС!', 70, null, S.bub && S.bub.s !== 'БОРИС!' && S.mt > 45); return; }
    if (S.mode === 'fin') { s.tick(); S.ft = Math.max(S.ft, FIN[S.fi][0] - 12); return; }
    if (S.mode !== 'fly') { s.tick(); return; }
    if (S.carry) { S.carry.go = 1; s.flip(); puff(6); return; }
    if (S.slam) { s.tick(); S.vy -= .8; puff(4); return; } // уже летит вниз: поднажал
    S.idle = 0; if (S.last && !S.stop && over()) { dive(); return; } if (S.last || S.stop > 0 || S.h < LOW && S.vy > 0) { S.want = 1; s.flip(); puff(4); return; } // только оттолкнулся: сгруппировался и сейчас упадёт
    dive();
  }
  const over = () => S.h > ROOF + 10 && (S.end - S.x) / ((S.h - ROOF) / 10.4) < 16; // автобус уже достаёт
  function dive() { const L = S.lock; S.want = 0; S.teach = 0; S.slam = 1; S.from = S.h; S.vy = -10; S.to = L ? L.g : null; S.lock = null; S.slow = 0; Sound.sfx.dash(); }
  const topOf = o => o.st ? HEAD : o.h, pace = o => o.st ? S.mode === 'fly' && o.st === 'run' ? o.sp : 0 : o.k === 'sofa' ? .8 : 0;
  const fallT = (h = HEAD) => Math.max(0, (S.h - h) / 10.2), aimX = () => S.x + S.vx * fallT();
  const early = () => clamp((S.h - 62) * .98, 4, 112) * (1.08 - S.lv * .08), late = () => clamp((S.h - 62) * .45, 3, 52), gap = o => o.x + pace(o) * fallT(topOf(o)) - S.x - S.vx * fallT(topOf(o));
  const good = o => o.st ? o.st === 'run' && o.jar : !o.used && (o.k === 'sofa' || o.k === 'car' || o.k === 'rug');
  function look() { // на кого показывает стрелка
    if (S.slam || S.carry || S.last || S.h < 56) { S.lock = null; return; } const L = S.lock, r = S.h < LOW && S.vy > 0;
    if (L) { const d = gap(L.g); if (!good(L.g) || d < -late() - 26) { if (good(L.g)) S.idle++; S.lock = null; } else { L.t++; return; } }
    if (r) return; let b = null, m = 1e9; for (const l of [S.gs, S.th]) for (const o of l) { if (!good(o)) continue; const d = gap(o); if (d < early() && d > -late() * .4 && Math.abs(d) < m) { m = Math.abs(d); b = o; } } if (b) S.lock = { g: b, t: 0 };
  }
  // Подскок до высоты top; тут же камера решает, насколько отъехать
  function hop(top, dx = 0) {
    top = Math.min(top, S.demo ? 118 : 330); S.vy = Math.sqrt(Math.max(.01, 2 * G * (top - S.h))); S.vx = clamp(S.vx + dx, 0, 6.6); S.slam = 0; S.top = top; S.zt = fit(Math.max(top, 120)); S.air = 0;
    if (!S.last && S.end - S.x < 760 && S.end - S.x > 30) { S.last = 1; const n = 70; S.vy = (270 - S.h + .5 * G * n * n) / n; S.vx = (S.end - S.x) / n; S.zt = fit(280); S.lock = null; } // последний прыжок: ровно над автобус
  }
  function tiers() { let n = 0; while (n < 3 && S.top >= TIER[n][0]) n++; if (n > S.tier) { shout(TIER[n - 1][1]); Sound.sfx.cheer(.7); } S.tier = Math.max(n, S.top < 150 ? 0 : S.tier); }
  function jar(n, x, h) { // бутылки летят в счётчик
    n = Math.min(n, (S.last ? NEED : FLY) - S.jars); if (n <= 0) return; for (let i = 0; i < n; i++) { S.jars++; S.fj.push({ x: clamp(sx(x), 0, 470), y: sy(h), t: -i * 7 }); } K.pop('+' + n, clamp(sx(x) + 20, 20, 460), clamp(sy(h) - 14, 50, 220), n > 1 ? '#ff9a5a' : '#ffd84a', 1); Sound.sfx.pick(Math.min(12, S.row));
    if (S.jars === FLY && !S.last) { shout('ОСТАЛСЯ АВТОБУС!', '#a8e85c', 140); Sound.sfx.cheer(); }
  }
  const spring = (drop, k = 1) => clamp((drop * .86 + 38 + Math.min(S.row, 8) * 4) * k, 114, Math.min(330, 150 + S.row * 22 + (k > 1 ? 60 : 0))); // чем выше падал, тем выше подлетит
  function land(o) { // удар сверху: гость, диван, машина, ковёр
    const hard = S.slam, drop = hard ? S.from : Math.min(S.top || 100, 160), top = topOf(o), s = Sound.sfx; S.h = top; S.nh++; S.miss = 0; S.idle = 0; S.lost = 0; S.row = hard ? S.row + 1 : Math.max(0, S.row - 1); S.best = Math.max(S.best, S.row); S.spin = hard ? 1.2 : .5;
    if (o.st) {
      const r = hard ? clamp((drop - 60) * .45, 6, 90) : 8; /* с высоты сбивает и соседей */ let n = 0; for (const g of S.gs) if (g.st === 'run' && (g === o || near(g.x, o.x, r))) { n += g.jar; g.jar = 0; g.st = 'fall'; g.ft = 0; g.vy = hard ? 4 + drop * .008 : 3; } jar(n, o.x, HEAD); if (S.nh % 3 === 1) bub('g', OW[S.ow++ % OW.length], 130, o);
    } else { o.used = 1; o.ut = 0; meet(o); if (o.k === 'sofa') { s.boing(); line('sofa', 't', o); } if (o.k === 'rug') { s.land(); K.burst(sx(o.x), sy(50), 26, ['#e8d8c0', '#c8b0a0', '#ffffff'], 2.4, { g: -.01, life: 50 }); if (S.nh % 2) line('rug', 't', o); } if (o.k === 'car') { o.alarm = 170; K.pop('УИУ! УИУ!', clamp(sx(o.x), 40, 440), sy(70), '#ff8a7a', 1); s.bad(); } }
    if (S.les < 4 && hard) { S.les++; if (S.les === 2) shout('ВОТ ТАК!', '#a8e85c', 80); }
    hop(hard ? spring(drop, o.k === 'sofa' ? 1.35 : 1) : Math.max(84, top + (S.top - top) * .62), 0); S.vx = hard ? lerp(S.vx, 3.9 + S.top / 330 * 2.7, .55) : Math.max(3, S.vx * .95); if (S.last) S.vx = (S.end - S.x) / 70; if (hard) tiers();
    S.stop = hard ? 6 : 2; K.shake(hard ? 4 + Math.min(4, drop * .015) : 2); K.burst(sx(S.x), sy(top), hard ? 18 : 8, ['#ffd84a', '#ffffff', '#ff9a5a'], hard ? 3 : 1.7); s[hard ? 'stomp' : 'jump']();
  }
  const meet = o => { S.met[o.k] = 1; };
  function ground() {
    const s = Sound.sfx, hard = S.slam; S.h = 0; S.miss++; S.row = 0; S.tier = 0; S.slam = 0; S.want = 0; K.burst(sx(S.x), sy(0), hard ? 16 : 8, ['#a08a88', '#c8a898', '#735a62'], hard ? 2.4 : 1.4); K.shake(hard ? 6 : 2); s[hard ? 'stomp' : 'land']();
    const top = S.last ? 90 : [0, 96, 66, 0][Math.min(3, S.miss)]; S.vx *= .8; if (hard && S.les > 0) { S.lost++; K.pop(S.lost < 3 ? 'МИМО! ЖДИ ЖЁЛТОГО' : 'МИМО!', HX + 60, sy(0) - 30, '#ffffff', 1); }
    if (!top || S.vx < 1.8) { sit(); return; } hop(top); S.stop = hard ? 5 : 0; S.spin = .6;
  }
  function sit() { go('sit'); S.vy = 0; S.call = 0; S.lock = null; S.zt = 1; S.lost = 0; bub('nik', KNEE[S.knee++ % KNEE.length], 110, null, true); }
  function touchThing(o) {
    const s = Sound.sfx; o.used = 1; o.ut = 0; meet(o); S.lock = null; if (o.k !== 'cactus') S.want = 0; S.miss = 0;
    if (o.k === 'line') { S.carry = { k: 'line', t: 0, o }; s.dash(); line('line', 'nik'); }
    if (o.k === 'pig') { S.carry = { k: 'pig', t: 0, o }; s.flip(); S.zt = fit(240); line('pig', 'nik'); }
    if (o.k === 'neigh') { S.carry = { k: 'neigh', t: 0, o }; s.bad(); S.zt = fit(210); line('neigh', 't', o); }
    if (o.k === 'cactus') { S.h = 40; hop(200); S.vx = 3; S.row = 0; s.hurt(); S.stop = 8; S.prick = 90; K.shake(6); K.burst(sx(o.x), sy(40), 18, ['#88d060', '#4aa050', '#ff7ab0'], 2.8); line('cactus', 'nik'); }
  }
  function carry() {
    const q = S.carry, t = ++q.t, o = q.o; S.rot *= .8;
    if (q.k === 'line') { S.x = lerp(S.x, o.x + Math.min(34, t * 1.4), .25); S.h = lerp(S.h, o.h - 26, .22); if (t > 44 || t > 18 && q.go) { S.carry = null; S.vx = 6; hop(190, .6); S.spin = 2; Sound.sfx.boing(); S.pants = 170; } }
    if (q.k === 'pig') { S.vx = lerp(S.vx, 4.6, .05); S.x += S.vx; S.h = lerp(S.h, 225, .02) + Math.sin(t * .25) * .5; o.x = S.x; o.h = S.h + 40; if (t % 12 === 0) Sound.sfx.tick(); if (t > 190 || t > 20 && q.go || S.end - S.x < 900) { S.carry = null; o.gone = 1; o.gt = 0; S.top = S.h; S.vy = .6; if (q.go) dive(); bub('nik', 'Спасибо, дальше сам!', 90); } }
    if (q.k === 'neigh') { S.x = lerp(S.x, o.x + 36, .2); S.h = lerp(S.h, o.h - 26, .2); if (t > 150 || t > 45 && q.go) { S.carry = null; S.vx = 6.2; hop(275); S.vx = Math.max(S.vx, 6); S.spin = 1.5; Sound.sfx.throw(); Sound.sfx.boing(); bub('nik', 'У меня колено!', 110, null, true); } }
  }
  function fly() {
    if (S.stop > 0) { S.stop--; return; } if (S.carry) { carry(); return; } S.air++;
    if (S.want && (S.last ? over() : S.h >= Math.min(LOW, Math.max(52, S.top * .8)) || S.vy <= 0)) dive();
    if (S.last && !S.slam) { S.x += S.vx; S.h += S.vy; S.vy -= G; S.rot += .1; if (S.vy <= .2) { S.vy = .2; S.vx = 0; S.h -= .2; S.x = lerp(S.x, S.end, .2); S.rot *= .9; S.hang = (S.hang || 0) + 1; if (S.hang > 260) dive(); } return; } // завис над автобусом и ждёт нажатия
    look(); S.vy -= S.slam ? .1 : G; S.h += S.vy;
    { const o = S.slam && (S.last ? { x: S.end } : S.to), k = o ? Math.max(1, (S.h - (S.last ? ROOF : topOf(o))) / 10.4) : 1; S.x += o ? clamp((o.x + (o.st || o.k ? pace(o) * k : 0) - S.x) / k, -7, 18) : S.vx; }
    if (S.slam) S.rot = lerp(S.rot, 0, .4); else if (S.vy > 0) S.rot += .07 + (S.spin || 1) * .05; else { const a = ((S.rot + 3.14) % 6.283 + 6.283) % 6.283 - 3.14; S.rot = lerp(a, .15, .1); }
    if (S.t % 2 === 0) { S.trail.push([S.x, S.h + 20]); if (S.trail.length > 18) S.trail.shift(); }
    if (S.last) { if (S.slam && S.h <= ROOF) crash(); return; }
    if (S.vy < 1.5) { for (const g of S.gs) if (g.st === 'run' && g.jar && S.h < HEAD + 3 && S.h > -14 && near(g.x, S.x, S.slam ? S.to === g ? 40 : 7 : 13)) { land(g); return; } for (const o of S.th) if (!o.used && good(o) && S.h < o.h + 3 && S.h > o.h - 42 && near(o.x, S.x, S.slam && S.to !== o ? 20 : 40)) { land(o); return; } }
    for (const o of S.th) if (!o.used && !S.demo) { const d = o.x - S.x; if (o.k === 'cactus' ? near(d, 0, 20) && S.h < 42 && S.vy < 1.5 : S.slam ? 0 : o.k === 'line' ? near(d, 0, 30) && S.h > 20 && S.h < (o.first ? 165 : 130) : o.k === 'pig' ? near(d, 0, 34) && near(S.h + 36, o.h, 34) && S.air > 8 : o.k === 'neigh' ? d < 26 && d > -40 && S.h > 40 && S.h < 320 : 0) { touchThing(o); return; } }
    if (S.x > S.end - 60) { hop(Math.max(S.h + 40, 150)); return; } // страховка: мимо остановки не пролетит
    if (S.h <= 0) ground();
  }

  // ---------- Борис ----------
  function charge() { S.bk = S.pow; S.bv = 2; go('butt'); Sound.sfx.flip(); if (S.pow > .82) shout('ВОТ ЭТО РОГА!', '#ffd84a', 80); }
  function butt() { // Борис добежал
    const s = Sound.sfx, n = S.butts++; S.h = 6; S.rot = 0; S.vx = 4.5 + Math.min(1, n * .25); S.miss = 0; S.idle = 0; hop(n ? Math.min(230, 175 + n * 12) : 160 + S.bk * 70); if (!S.last) S.vx = 4.5 + Math.min(1, n * .25); S.spin = 2; S.stop = 7; S.hop0 = 1; s.stomp(); s.boing(); K.shake(9); K.burst(sx(S.x) - 14, sy(18), 22, ['#ffd84a', '#ffffff', '#ff7a5a'], 3.2); go('fly');
    if (!n) { S.bub = S.bq = null; bub('nik', 'ЧАВООООО!', 100, null, true); } else bub('goat', GOAT[(n - 1) % GOAT.length], 130, null, true);
  }
  function boris() { // бежит следом по земле, чтобы всегда было видно, кто поможет
    const m = S.mode; S.bt = (S.bt || 0) + 1; if (S.bus) S.bx = Math.min(S.end - 128, Math.max(S.bx, S.cam - 60) + 2.4); else if (m === 'open') S.bx = Math.min(S.x - 66, S.cam - 40 + Math.max(0, S.mt - 60) * 3.2); else if (m === 'talk' || m === 'aim') { const to = S.x - 56 - (m === 'aim' ? S.pow * 170 : 0); S.bx = m === 'aim' ? to : lerp(S.bx, to, .1); }
    else if (m === 'butt') { S.bv += .55; S.bx += S.bv; if (S.bt % 3 === 0) K.part(sx(S.bx) - 18, sy(1), -1, -.6, '#c8a898', { life: 14, s: 3 }); if (S.bx > S.x - 30) butt(); }
    else if (m === 'fly') { if (S.mt < 50) return; S.bx = Math.max(S.bx + 3.2, lerp(S.bx, S.cam + 34 / S.z, .07)); if (S.bx > S.x - 40) S.bx = S.x - 40; }
    else if (m === 'sit') { const d = S.x - 30 - S.bx, w = 95 - S.call; if (S.mt > w || d > 90) S.bx += S.mt > w ? 7.5 : 3.4; if (S.mt > w && S.bx > S.x - 32) butt(); }
  }

  // ---------- автобус ----------
  function crash() { const s = Sound.sfx; S.h = ROOF; S.x = S.end; S.slam = 0; S.bub = S.bq = null; S.vx = S.vy = 0; S.rot = 0; S.zt = 1; go('fin'); S.fi = 0; S.ft = -70; S.bus = { sq: 22, dx: 0, open: 0 }; s.stomp(); s.slam(); s.clank(); K.shake(16); K.burst(sx(S.x), sy(ROOF), 40, ['#ffd84a', '#ffffff', '#ff9a5a', '#e8486a'], 4); let n = 3; for (const g of S.gs) if (g.jar && g.st === 'run' && near(g.x, S.end, 420)) { n++; g.jar = 0; g.st = 'fall'; g.ft = 0; g.vy = 5; } jar(Math.min(n, 5), S.end - 30, ROOF); /* кто стоял на остановке, тот тоже попадал */ shout(S.jars >= NEED ? 'ВСЕ БУТЫЛКИ!' : 'БА-БАХ!', S.jars >= NEED ? '#a8e85c' : '#ffd84a', 78); s.cheer(); }
  function fin() {
    const f = FIN[S.fi], b = S.bus; if (b.sq > 0) b.sq--; if (S.ft++ === 0) { if (f[2]) S.bub = { who: f[1], s: f[2], n: f[0] - 8, t: 0, big: f[3] === 'open' }; if (f[3] === 'open') { b.open = 1; Sound.sfx.item(); } else if (f[1]) Sound.sfx.blip(); if (f[3] === 'go') { Sound.sfx.rumble(); S.bub = null; } }
    if (f[3] === 'go') { if (S.ft < 56) { b.dx = S.ft * .5; if (S.ft % 5 === 0) K.part(sx(S.end - 120 + b.dx), sy(12), -1.2, -.5, '#8a7a90', { life: 40, s: 5, g: -.02 }); } else if (S.ft === 56) { Sound.sfx.clank(); K.shake(5); } b.shake = S.ft < 56 ? 1 : 0; } else { b.dx = S.fi > 2 ? 28 : b.dx; b.shake = 0; } S.x = S.end + b.dx; if (b.open) b.open++;
    if (S.ft > f[0]) { S.ft = 0; if (++S.fi >= FIN.length) { S.fi = FIN.length - 1; S.bub = null; go('talk'); const all = S.jars >= NEED; say(all ? [['nik', 'Тридцать девять! А сороковая где?!'], ['sloth', 'Ик.']] : [['nik', 'А остальные бутылки где?!'], ['boris', 'Ме-е. Остальное выпили.'], ['nik', 'Значит, понравилось!']], done); } }
  }
  function done() { if (M.over) return; K.done(); const n = S.jars, st = n >= 25 ? 3 : n >= 16 ? 2 : 1; M.over = { stars: st, reward: { rub: [0, 20, 35, 50][st], charge: st > 1 ? { flasks: st - 1 } : {} }, note: tr('Бутылок в гараже: ') + (12 + n) + tr(' из 40. ') + tr(n >= NEED ? 'Сороковая в ленивце.' : st > 1 ? 'Почти все. Спишем на усушку.' : 'Остальное сойдёт за рекламу.'), jars: n, time: Math.round(S.t / 60), best: S.best }; }

  // ---------- такт ----------
  function step() {
    S.t++; K.step(); for (const k of ['kick', 'pants', 'prick']) if (S[k] > 0) S[k]--; { const b = S.big; if (b) { if (S.bub && S.mode === 'fly') { if (b.t > 12 || (b.hold = (b.hold || 0) + 1) > 100) S.big = null; } else if (++b.t > b.n) S.big = null; } } /* крупная надпись ждёт, пока договорят */ if (S.bub && ++S.bub.t > S.bub.n) S.bub = null; if (S.bq && (!S.bub || S.bub.t >= KEEP)) { S.bub = S.bq; S.bq = null; }
    for (const j of S.fj) if (++j.t === 26) Sound.sfx.tick(); S.fj = S.fj.filter(j => j.t < 26);
    if (press1()) act(); if (S.mode === 'talk') { S.mt++; world(); return; }
    // Обучение: первые два раза время замирает и ждёт, следующие два — тянется
    let rate = 1; const L = S.lock, ripe = L && S.mode === 'fly' && !S.slam && S.vy < .8;
    if (ripe && S.les < 2 && S.skip !== 3) { S.teach = (S.teach || 0) + 1; if (S.teach > 480) { S.teach = 0; S.skip = (S.skip || 0) + 1; if (S.skip === 3) S.les = 4; S.lock.g.jar = 0; S.lock = null; } else { rate = 0; } } else S.teach = 0;
    S.slow = ripe && (S.les < 4 || S.idle > 3 || S.lost > 2) && !S.teach && S.lv === 1 && !S.demo ? 1 : 0; if (S.slow) rate = .4; S.acc += rate; if (S.acc < 1) return; S.acc -= 1; S.mt++; world();
  }
  function world() {
    const m = S.mode; if (m === 'open') { if (S.mt === 1) Sound.sfx.clank(); if (S.mt === 60) bub('g', 'На дорожку!', 90, S.gs[1]); if (S.mt > 165) talk1(); }
    else if (m === 'aim') { S.pow = .5 - Math.cos(S.mt * .042) * .5; if (S.mt > 720) charge(); } else if (m === 'fly') fly(); else if (m === 'sit') { S.vx *= .9; S.x += S.vx; S.rot = lerp(S.rot, 0, .3); } else if (m === 'fin') fin();
    boris();
    for (const g of S.gs) { g.t++; if (g.st === 'fall') { g.ft++; continue; } if (S.mode === 'open' || S.mode === 'talk') { if (S.mt > g.wait || S.mode === 'talk') g.x = Math.min(g.goal, g.x + 2); } else if (S.mode === 'fly' && g.x < S.x + 760) g.x = Math.min(g.x + g.sp, S.end - 150); }
    for (const o of S.th) { o.t++; if (o.used) o.ut++; if (o.gone) o.gt++; if (o.alarm > 0 && --o.alarm % 34 === 0 && near(o.x, S.x, 500)) Sound.sfx.tick(); if (o.k === 'sofa' && !o.used && S.mode === 'fly' && o.x < S.x + 700) o.x += .8; if (o.k === 'pig' && !o.used && o.x - S.x < 420) o.h = lerp(o.h, clamp(S.h + 36, 90, 300), .07); }
    if (S.mode !== 'fin' && S.mode !== 'talk' && S.mode !== 'open') spawn();
    if (S.top > 285 && !S.plane && S.mode === 'fly' && !S.last && zoneAt(S.x) > 0 && S.vy > 0 && S.h > 150) { S.plane = { x: S.x + 420, t: 0 }; } if (S.plane) { const p = S.plane; p.t++; p.x += 3.6; if (p.t === 34) bub('plane', 'Мужчина, тут занято!', 120, p, true); }
    // камера
    S.off = lerp(S.off, S.mode === 'fin' ? 190 : S.mode === 'fly' || S.mode === 'sit' ? S.last ? 200 : HX : 250, S.mode === 'fin' ? .06 : .035); S.z = lerp(S.z, S.zt, S.mode === 'fin' ? .06 : .055); S.cam = S.x - S.off / S.z; const over = 38 - (270 - 42 * S.z - (S.h + 48) * S.z); S.cy = lerp(S.cy, Math.max(0, over), .25);
  }
  function touch(x, y, id, ph) { if (ph === 'down') hit.a = 1; }

  // ---------- рисунок ----------
  const shade = (x, y, w, a = .3) => { c.globalAlpha = a; c.fillStyle = INK; ell(x, y, w, 3); c.globalAlpha = 1; };
  function strip(k, off, y, s, w = k.width) { const W = w * s; for (let x = -((off % w + w) % w) * s; x < VW; x += W) { const a = Math.round(x * 2) / 2, b = Math.round((x + W) * 2) / 2; c.drawImage(k, a, y, b - a, k.height * s); } }
  function back() {
    const z = S.z, g0 = gs(), hor = g0 - 50 * z, lift = clamp((1 - z) * 150 + S.cy * .4, 0, 90); c.drawImage(art.sky, 0, Math.round(hor - 378 + lift)); c.imageSmoothingEnabled = z < .985;
    art.far.forEach((l, i) => { const s = 1 - (1 - z) * [.15, .35, .6][i]; strip(l.k, S.cam * l.f + S.t * l.dr, hor - (178 - l.y) * s + lift * [.8, .3, 0][i], s); });
    const X0 = Math.floor(S.cam / 960), X1 = Math.floor((S.cam + VW / z) / 960); for (let i = X0; i <= X1; i++) { const a = Math.round(sx(i * 960) * 2) / 2, b = Math.round(sx((i + 1) * 960) * 2) / 2, l = i < ZONE[1] ? art.yard : i < ZONE[2] ? art.z2 : art.z3; c.drawImage(l.k, a, hor - (178 - l.y) * z, b - a, l.k.height * z); c.drawImage(art.floor.k, a, hor, b - a, 92 * z); }
    const bot = hor + 92 * z; if (bot < 270) { c.fillStyle = '#2a2030'; c.fillRect(0, bot - .5, VW, 271 - bot); }
  }
  function door() { // открытый гараж, откуда выбегают гости
    const x = 202 - S.cam; if (x < -110 || x > 500) return; const k = clamp(S.mt / 18, 0, 1), o = S.mode === 'open' ? k : 1; c.fillStyle = INK; c.fillRect(x - 2, -131, 82, 81); c.fillStyle = '#6a4430'; c.fillRect(x, -129, 78, 79); c.fillStyle = '#ffd890'; c.globalAlpha = .55; c.fillRect(x + 8, -122, 62, 72); c.globalAlpha = 1; for (let r = 0; r < 2; r++) { c.fillStyle = '#5a3424'; c.fillRect(x + 8, -94 + r * 26, 62, 3); for (let i = 0; i < 5; i++) if ((i + r) % 5 < 3) c.drawImage(art.jar, x + 10 + i * 12, -109 + r * 26); } c.fillStyle = '#9a7440'; c.fillRect(x, -129, 78, 79 - o * 68); c.fillStyle = '#6a4c34'; c.fillRect(x, -51 - o * 68, 78, 3);
  }
  function house(o, x) { // дом соседки: она на балконе
    const T = -o.h - 74; c.fillStyle = INK; c.fillRect(x - 58, T - 1, 116, -50 - T + 1); c.fillStyle = '#9c7e92'; c.fillRect(x - 57, T, 114, -50 - T); c.fillStyle = '#c0a0aa'; c.fillRect(x - 57, T, 114, 3); c.fillStyle = '#7c6482'; for (let y = T + 30; y < -50; y += 38) c.fillRect(x - 57, y, 114, 1);
    for (let j = 0; j < 5; j++) for (const wx of [-48, 26]) { const y = T + 8 + j * 38; if (y > -72) continue; c.fillStyle = INK; c.fillRect(x + wx - 1, y - 1, 22, 20); c.fillStyle = (j + (wx > 0) + o.v) % 3 ? '#4a3c60' : '#ffd890'; c.fillRect(x + wx, y, 20, 18); c.fillStyle = '#e8d8c8'; c.fillRect(x + wx + 9, y, 2, 18); }
    const by = -o.h + 8, on = S.carry && S.carry.o === o; c.fillStyle = '#3a2c48'; c.fillRect(x - 20, by - 42, 40, 42); c.drawImage(art.neigh, x - 18, by - 38 + (on ? S.t >> 2 & 1 : 0)); c.fillStyle = INK; c.fillRect(x - 27, by - 5, 54, 20); c.fillStyle = '#5a86a8'; c.fillRect(x - 26, by - 4, 52, 18); c.fillStyle = '#9ac0d0'; c.fillRect(x - 26, by - 4, 52, 2); for (let i = 0; i < 6; i++) { c.fillStyle = '#48708e'; c.fillRect(x - 20 + i * 8, by, 2, 13); }
    if (on) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(x + 8, by - 14); c.lineTo(S.x - S.cam - 6, -S.h - 30); c.stroke(); c.strokeStyle = '#f0b088'; c.lineWidth = 4; c.stroke(); }
  }
  function thing(o, x) {
    const y = 0, t = o.t; if (x < -130 || x > VW / S.z + 130) return;
    if (o.k === 'sofa') { const a = enemyArt('loader', o.v), ca = a.extra && a.extra.carry, im = (ca && ca[0] ? ca : a.walk)[(t >> 3) % (ca && ca[0] ? ca.length : a.walk.length)], sq = o.used && o.ut < 16 ? Math.sin(o.ut / 16 * 3.14) * 9 : 0; shade(x, y, 24); { const q = Math.round(sq * .3), k = a.ay - 64; c.drawImage(im, 0, k, a.w, a.h - k, x - a.ax, y - 64 + q, a.w, a.h - k); } c.save(); c.translate(x, y - 77 + sq + (t >> 3 & 1)); c.scale(1 + sq * .015, 1 - sq * .04); c.drawImage(art.sofa, -38, -14); c.restore(); }
    if (o.k === 'car') { const sq = o.used && o.ut < 18 ? Math.sin(o.ut / 18 * 3.14) * 8 : 0, on = o.alarm > 0 && t >> 3 & 1; shade(x, y, 44); c.drawImage(art.car, x - 46 + (o.alarm > 0 ? (t >> 1 & 1) : 0), -41 + sq, 92, 42 - sq); if (on) { c.fillStyle = 'rgba(255,216,74,.55)'; ell(x + 46, -16, 14, 10); c.fillStyle = 'rgba(255,90,74,.55)'; ell(x - 44, -16, 10, 8); } }
    if (o.k === 'rug') { const sq = o.used && o.ut < 22 ? Math.sin(o.ut / 22 * 3.14) * 14 : 0; shade(x, y, 40); for (const s of [-42, 39]) { c.fillStyle = INK; c.fillRect(x + s - 1, -62, 6, 62); c.fillStyle = '#7a8494'; c.fillRect(x + s, -61, 4, 61); } c.fillStyle = INK; c.fillRect(x - 43, -62, 88, 5); c.fillStyle = '#c0c8d0'; c.fillRect(x - 42, -61, 86, 3); c.drawImage(art.rug, x - 36, -62 + sq * .5, 72, 46 + sq); }
    if (o.k === 'cactus') { shade(x, y, 14); const q = o.used && o.ut < 24 ? Math.sin(o.ut * .9) * (24 - o.ut) * .012 : 0; c.save(); c.translate(x, y + 1); c.rotate(q); c.drawImage(art.cactus, -15, -49); c.restore(); }
    if (o.k === 'line') { const Y = y - o.h, on = S.carry && S.carry.o === o, sag = on ? 8 + S.carry.t * .7 : Math.sin(t * .05) * 1.5 + 4; for (const s of [-46, 44]) { c.fillStyle = INK; c.fillRect(x + s - 1, Y - 8, 5, o.h + 8); c.fillStyle = '#8a5a34'; c.fillRect(x + s, Y - 7, 3, o.h + 7); } c.strokeStyle = '#fff4dc'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 44, Y - 4); c.quadraticCurveTo(x, Y - 4 + sag * 2, x + 46, Y - 4); c.stroke(); const w = Math.round(Math.sin(t * .08)); c.drawImage(art.sheet, x - 38, Math.round(Y - 3 + sag * .5) + w); if (!o.used) c.drawImage(art.pants, x - 6, Math.round(Y - 3 + sag)); c.drawImage(art.sheet, x + 16, Math.round(Y - 3 + sag * .5) - w, 26, 24); }
    if (o.k === 'pig') { if (o.gt > 90) return; const h = o.h + (o.gone ? o.gt * 1.6 : 0); for (let i = 0; i < 5; i++) c.drawImage(art.pig[(t >> 2) + i & 1], Math.round(x - 34 + i * 13 + (o.gone ? (i - 2) * o.gt * .5 : 0)), Math.round(y - h - 8 - (i === 2 ? 6 : i & 1 ? 3 : 0) + Math.sin(t * .12 + i) * 2)); }
  }
  function guest(g, x) {
    if (x < -60 || x > VW / S.z + 60) return; const a = enemyArt(g.k, g.v), y = 0; if (g.st === 'fall') { const u = g.ft, h = Math.max(0, g.vy * u - .24 * u * u), im = u < 26 ? a.fall[0] : a.down[0]; shade(x, y, 16); c.drawImage(im, x - a.ax, y - a.ay - h); if (u > 20) for (let i = 0; i < 3; i++) { const q = S.t * .12 + i * 2.1; text(c, '*', x - 14 + Math.cos(q) * 12, y - 26 + Math.sin(q) * 4, '#ffd84a'); } return; }
    shade(x, y, 15); const wait = ['talk', 'aim', 'sit', 'butt'].includes(S.mode) || S.mode === 'open' && g.x >= g.goal || g.x >= S.end - 150;
    if (wait) { const hopY = (g.t >> 2) % 24 < 2 ? 2 : 0; c.save(); c.translate(x, y - hopY); c.scale(-1, 1); c.drawImage(a.idle[(g.t >> 4) % a.idle.length], -a.ax, -a.ay); c.restore(); if (g.jar) c.drawImage(art.jar, x - 18, y - 33 - hopY - (g.t >> 4 & 1)); return; } // оглянулся и дразнится бутылкой
    c.drawImage(a.walk[(g.t >> 3) % a.walk.length], x - a.ax, y - a.ay); if (g.jar) { const b = g.t >> 3 & 1; c.drawImage(art.jar, x + 5, y - 35 - b, 15, 19); }
  }
  function bus(x) {
    if (x < -300 || x > VW / S.z + 200) return; const b = S.bus || {}, sq = b.sq > 0 ? Math.sin(b.sq / 22 * 3.14) * 9 : 0, j = b.shake ? S.t & 1 : 0, X = Math.round(x - 118 + (b.dx || 0)); shade(x + (b.dx || 0), 0, 118); c.drawImage(art.stop, x - 190, -99); text(c, 'ДВОР', x - 160, -86, '#ffffff', { align: 'center', scale: 1.4 });
    c.drawImage(art.bus[b.open ? 1 : 0], X, -82 + sq + j, 236, 84 - sq); const n = b.open ? clamp(Math.floor((b.open - 20) / 26), 0, 4) : 0; for (let i = 0; i < 4; i++) { if (i >= 4 - n) continue; const a = enemyArt(i & 1 ? 'gop' : 'bum', i % 3), hp = b.sq > 0 ? 4 : (S.t + i * 9 >> 4) % 5 === 0 ? 1 : 0; c.save(); c.beginPath(); c.rect(X + 15 + i * 38, -67 + sq, 29, 22); c.clip(); c.drawImage(a.idle[0], X + 29 + i * 38 - a.ax, -a.ay - 18 - hp + sq); c.restore(); } // пассажиры в окнах
    c.fillStyle = '#ffd0a8'; c.fillRect(X + 208, -58 + sq, 10, 10); c.fillStyle = '#3a4a7a'; c.fillRect(X + 206, -62 + sq, 14, 5); c.fillRect(X + 205, -48 + sq, 14, 6); text(c, '40', X + 128, -34 + sq + j, '#2a1c30', { scale: 1.4 });
    for (let i = 0; i < n; i++) { const a = enemyArt(i & 1 ? 'gop' : 'bum', (3 - i) % 3), k = b.open - 20 - i * 26, q = X + 182 + Math.min(k * 1.1, 74 + (3 - i) * 0 - i * 26); shade(q, 4, 14); c.drawImage(a[k * 1.1 < 74 - i * 26 ? 'walk' : 'idle'][(S.t >> 3) % a.idle.length], q - a.ax, 4 - a.ay); }
  }
  function nik() {
    const x = S.x - S.cam, y = -S.h, f = S.mode; if (f === 'fly') { if (S.slam) for (let i = 0; i < 5; i++) { c.fillStyle = i & 1 ? '#ffffff' : '#ffd84a'; c.globalAlpha = .7; c.fillRect(x - 14 + i * 7, y - 84 - (i * 13 + S.t * 5) % 18, 2, 34); } const smoke = S.top > 258; S.trail.forEach(([a, b], i) => { c.globalAlpha = i / 34; c.fillStyle = smoke ? i & 1 ? '#ff9a3a' : '#e8e0f0' : '#ffffff'; const r = smoke ? 9 - i * .3 : 4; c.fillRect(Math.round(a - S.cam) - r / 2, Math.round(-b) - r / 2 - (smoke ? (18 - i) * .6 : 0), r, r); }); c.globalAlpha = 1; }
    if (f !== 'fin' && !S.last) shade(x, 0, clamp(17 - S.h * .03, 8, 17)); const kick = S.kick > 0 ? Math.sin(S.kick * 1.4) * 2 : 0;
    if (f === 'open') { const out = clamp((S.mt - 70) / 60, 0, 1); if (S.mt > 70) drawHeroFrame(out < 1 ? 4 + (S.t >> 3 & 3) : S.mt % 50 < 25 ? 11 : 0, 246 + (S.x - 246) * out - S.cam, y, 1); return; } if (f === 'talk') { drawHeroFrame(S.bus ? S.jars >= NEED ? 9 : 11 : 0, x, y, 1); return; } if (f === 'aim' || f === 'butt') { drawHeroFrame(8, x + kick, y - (S.t >> 4 & 1), 1); return; }
    if (f === 'fin') { drawHeroFrame(S.fi === 0 && S.ft < 0 ? 116 : S.fi === 0 ? 9 : S.fi === 2 ? 123 : S.fi > 2 && S.ft < 60 ? 2 : 123, x, y + (S.bus.sq > 0 ? Math.sin(S.bus.sq / 22 * 3.14) * 9 : 0), 1); return; } if (f === 'sit') { drawHeroFrame(S.call ? 9 : S.mt < 26 ? 116 : 11, x + kick, y, 1); return; }
    const by = S.carry && S.carry.k === 'pig' ? 10 : S.slam ? 8 : S.want ? 8 : S.prick > 40 ? 11 : S.vy > .5 ? 10 : 4, lay = by === 4; c.save(); c.translate(x, y - 23); c.rotate((lay ? S.rot + .75 : S.rot) + kick * .12); const k = 1.12; c.scale(k, k); drawHeroFrame(by, 0, 24, 1); if (S.pants > 0) { c.rotate(-.2); c.drawImage(art.pants, -9, -40); } c.restore();
  }
  function goat() {
    const m = S.mode, x = S.bx - S.cam; if (x < -40) return; const run = S.bus ? S.bx < S.end - 128 : m === 'fly' ? S.mt > 50 : m === 'sit' || m === 'open' && S.bx < S.x - 66, im = m === 'butt' || m === 'aim' ? ART.goat.mad[S.t >> (m === 'butt' ? 1 : 3) & 1] : m === 'fly' && S.mt <= 50 ? ART.goat.dance[S.t >> 3 & 1] : ART.goat.walk[run ? S.t >> 2 & 3 : 0]; shade(x, 0, 17); c.drawImage(im, Math.round(x - im.width / 2), -im.height + 1); if (S.butts > 1) c.drawImage(art.helm, Math.round(x + 4), -im.height + 3 - (run ? S.t >> 2 & 1 : 0));
  }
  // Куда упадёт, если нажать сейчас
  function mark() {
    if (S.mode !== 'fly' || S.slam || S.carry || S.h < 60) return; const L = S.last ? { x: S.end, h: ROOF } : S.lock && S.lock.g, x1 = S.last ? S.end - S.cam : aimX() - S.cam, y1 = L ? -(S.last ? ROOF : topOf(L)) : 0, x0 = S.x - S.cam, gx = L ? L.x - S.cam : x1, on = !!L; if (S.last && S.vy > .3) return;
    c.fillStyle = on ? '#ffd84a' : 'rgba(255,244,220,.55)'; const n = Math.ceil((S.h + y1) / 15); for (let i = 1; i < n; i++) { const k = (i + (S.t >> 2) % 4 / 4) / n, w = on ? 4 : 3; if (k < 1) c.fillRect(lerp(x0, gx, k) - w / 2, lerp(-S.h, y1, k) - w / 2, w, w); }
    const r = on ? 22 + (S.t >> 2 & 1) * 3 : 13; c.lineWidth = on ? 4 : 2; c.strokeStyle = INK; c.beginPath(); c.ellipse(gx, S.last ? -ROOF : 0, r + 2, 8, 0, 0, 7); c.stroke(); c.strokeStyle = on ? '#ffd84a' : '#fff4dc'; c.beginPath(); c.ellipse(gx, S.last ? -ROOF : 0, r, 7, 0, 0, 7); c.stroke();
  }
  function arrow() { // крупная стрелка над целью — на экране всегда одного размера
    const L = S.lock; if (S.mode !== 'fly' || S.slam || S.carry || !L && !(S.last && S.vy <= .3)) return; const x = sx(S.last ? S.end : L.g.x), y = Math.max(46, sy(S.last ? ROOF : topOf(L.g) + 12) - 24 + (S.t >> 2 & 1) * 3); text(c, '▼', x, y, '#ffd84a', { align: 'center', scale: 3, line: INK });
  }
  const plate = (s, x, y, k = 1.5, col = '#fff4dc', bg = 'rgba(28,20,40,.86)') => { const w = Type.width(c, tr(s), k) + 16, l = clamp(x - w / 2, 4, VW - w - 4); c.fillStyle = bg; c.fillRect(Math.round(l), y - 5, w, 10 + 8 * k); text(c, s, l + w / 2, y, col, { align: 'center', scale: k }); };
  function speech() {
    const b = S.bub; if (!b || S.teach) return; const k = b.big ? 2.6 : 1.55, w = Type.width(c, tr(b.s), k) + 14, h = 8 * k + 9; let x, y, side = 0, under = 0;
    if (b.who === 'nik') { x = sx(S.x); y = sy(S.h + 56); if (S.mode === 'fly') { side = 1; x += 26; y = clamp(sy(S.h + 34) + h / 2, 42 + h, 236); } } else if (b.who === 'goat') { x = Math.max(20, sx(S.bx)); y = sy(44); } else if (b.who === 'g' && S.mode !== 'open' || b.who === 't' && b.o.k !== 'neigh') { x = sx(b.o.x); y = 264; under = 1; } else if (b.who === 'g') { x = sx(b.o.x); y = sy(66); } else if (b.who === 'drv') { x = sx(S.end + 100); y = sy(74); } else if (b.who === 'pass') { x = sx(S.end + 110); y = sy(66); } else if (b.who === 'plane') { x = sx(b.o.x); y = 84; } else { x = sx(b.o.x); y = sy(b.o.h + 46); }
    y = clamp(y, 40 + h, 264); const T = under ? y - h - 9 : y + 9, U = under ? y - h : y, dy = under ? 1 : -1; const l = Math.round(b.who === 'drv' || b.who === 'pass' ? clamp(sx(S.end) + 34, 3, VW - w - 3) : side ? clamp(x + 6, 3, VW - w - 3) : clamp(x - w / 2, 3, VW - w - 3)), t = Math.round(y - h), p = clamp(x, l + 8, l + w - 8); c.fillStyle = INK; c.fillRect(l - 1, t - 1, w + 2, h + 2); c.beginPath(); if (side) { c.moveTo(l - 9, t + h / 2); c.lineTo(l, t + h / 2 - 6); c.lineTo(l, t + h / 2 + 6); } else { c.moveTo(p, T); c.lineTo(p - 6, U); c.lineTo(p + 6, U); } c.fill(); c.fillStyle = '#fff4dc'; c.fillRect(l, t, w, h); c.beginPath(); if (side) { c.moveTo(l - 6, t + h / 2); c.lineTo(l + 1, t + h / 2 - 4); c.lineTo(l + 1, t + h / 2 + 4); } else { c.moveTo(p, T + 3 * dy); c.lineTo(p - 4, U + dy); c.lineTo(p + 4, U + dy); } c.fill(); text(c, b.s, l + w / 2, t + 5, '#2a1c30', { align: 'center', scale: k });
  }
  function hud() {
    const bump = S.fj.some(j => j.t > 20) ? 1 : 0, all = S.jars >= NEED; c.fillStyle = INK; c.fillRect(6, 6, 104, 26); c.fillStyle = '#fff4dc'; c.fillRect(7, 7, 102, 24); c.drawImage(art.jar, 11, 11 - bump); text(c, 12 + S.jars + '/40', 29, 11 - bump, all ? '#3a8a3a' : '#2a1c30', { scale: 1.9 });
    const x0 = 132, x1 = 442, k = clamp(S.x / S.end, 0, 1), X = lerp(x0, x1, k); c.fillStyle = INK; c.fillRect(x0 - 2, 16, x1 - x0 + 4, 7); c.fillStyle = '#6a5a80'; c.fillRect(x0, 18, x1 - x0, 3); c.fillStyle = '#ffd84a'; c.fillRect(x0, 18, X - x0, 3); c.drawImage(art.bus[0], x1 - 6, 9, 42, 15); c.fillStyle = INK; ell(X, 19.5, 8, 8); c.save(); c.beginPath(); c.arc(X, 19.5, 7, 0, 7); c.fillStyle = '#8ad0a0'; c.fill(); c.clip(); drawHeroFrame(0, X - 1, 56, 1); c.restore(); // путь до автобуса
    const key = (s, on, hot) => { const w = Type.width(c, tr(s), 1.5); text(c, s, 474, 252, hot ? '#ffd84a' : '#fff4dc', { align: 'right', scale: 1.5, line: INK }); K.key('a', '', 470 - w, 250, { align: 'right', on, hot }); };
    if (S.mode === 'fly' && !S.teach) key('Вниз!', S.slam, !!S.lock && !S.slam); if (S.mode === 'sit') key('Зови Бориса!', 0, true);
  }
  function draw() {
    c.save(); c.translate(0, K.off()); back(); c.save(); c.translate(0, gs()); c.scale(S.z, S.z); const P = o => S.z > .985 ? Math.round(o.x - S.cam) : o.x - S.cam, W = VW / S.z;
    if (S.cam < 300) door(); for (let i = Math.floor((S.cam * .8 - 200) / 420), e = (S.cam * .8 + W) / 420; i <= e; i++) if (i > 5) c.drawImage(art.cloud, i * 420 + rnd(i * 7) * 160 - S.cam * .8, -300 - rnd(i * 3) * 70); if (S.plane && S.plane.t < 420) c.drawImage(art.plane, S.plane.x - S.cam, -388);
    for (const o of S.th) if (o.k === 'neigh') { const x = P(o); if (x > -70 && x < W + 70) house(o, x); } bus(S.end - S.cam); for (const o of S.th) if (o.k !== 'neigh') thing(o, P(o)); for (const g of S.gs) guest(g, P(g));
    if (S.mode === 'aim') { const cs = ['#ff4a4a', '#ff9a3a', '#ffd84a', '#6ac84a', '#5a86a8']; for (let i = 0; i < 17; i++) { c.fillStyle = INK; c.fillRect(S.x - 226 + i * 10 - S.cam, 5, 10, 9); c.fillStyle = cs[Math.min(4, Math.floor(i / 3.4))]; c.fillRect(S.x - 225 + i * 10 - S.cam, 6, 9, 7); } }
    mark(); goat(); nik(); c.restore(); c.imageSmoothingEnabled = false; K.drawParts();
    if (S.mode === 'fly' && S.vx > 5.2 && !S.stop) { c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 7; i++) c.fillRect(((i * 137 - S.t * 17) % 560 + 560) % 560 - 40, 46 + i * 31 % 190, 30 + i * 6, 1); }
    c.restore();
    for (const j of S.fj) if (j.t >= 0) { const q = j.t / 26, x = lerp(j.x, 18, q * q), y = lerp(j.y, 18, q) - Math.sin(q * 3.14) * 40; c.save(); c.translate(x, y); c.rotate(q * 9); c.drawImage(art.jar, -9, -11, 18, 22); c.restore(); }
    if (S.demo) { arrow(); return; }
    for (const o of S.th) if (o.first && !o.used && TAG[o.k] && !S.teach) { const x = sx(o.x); if (x > 60 && x < 520 && !(S.said[o.k] >= 0)) plate(TAG[o.k], clamp(x, 100, 380), clamp(sy({ sofa: 112, line: 126, cactus: 74, pig: o.h + 34, neigh: o.h - 44 }[o.k]) - 12, 44, 210), 1.4, '#ffd84a'); }
    if (S.teach) { drawShade(.5); c.save(); c.translate(0, gs()); c.scale(S.z, S.z); const g = S.lock.g, x = g.x - S.cam; g.st ? guest(g, x) : thing(g, x); mark(); nik(); c.restore(); } arrow(); speech(); K.drawPops(); if (S.mode !== 'open') hud();
    if (S.big && !S.teach && !(S.bub && S.mode === 'fly')) { const b = S.big, k = Math.min(1, b.t / 7, (b.n - b.t) / 10), q = Math.min(2.8, 440 / Type.width(c, tr(b.s), 1)); c.globalAlpha = clamp(k, 0, 1); text(c, b.s, 240, 52 - (1 - k) * 8, b.t & 8 && b.t < 40 ? '#ffffff' : b.col, { align: 'center', scale: q, line: INK }); c.globalAlpha = 1; }
    const press = (y, x = 240) => text(c, TOUCH ? 'КОСНИСЬ!' : hintKeys('ЖМИ: {a}!'), x, y, S.t >> 3 & 1 ? '#ffffff' : '#ffd84a', { align: 'center', scale: 4, line: INK });
    if (S.mode === 'aim') { press(56); plate('Чем дальше отойдёт Борис, тем выше полёт', 240, 102, 1.4); }
    if (S.teach) { press(56); plate('Гость под тобой: падай ему на голову!', 240, 102, 1.4); } else if (S.slow && S.lock) { press(50); } else if (S.last && S.hang > 4 && !S.slam && S.mode === 'fly') { press(56, 350); plate('На автобус!', 350, 102, 1.6); }
  }
  const M = Mini2.fly = { name: 'ВЕРНИТЕ БУТЫЛКИ!', rules: ['{a}: камнем вниз, на голову гостю', 'Чем выше падаешь, тем выше подлетаешь'], prize: 'Больше бутылок, больше фляжек', bg: '#3c3470', over: null, get music() { return Sound.SONGS.m_fly ? 'm_fly' : 'm_run'; }, start, step, draw, touch, info: () => S, launch: () => { S.pow = .1; charge(); S.bx = S.x - 60; }, aim: () => ({ x: aimX(), g: S.lock ? S.lock.g : null }), words: [...OW, ...KNEE, ...GOAT, ...Object.values(SAID).flat(), ...Object.values(TAG), ...TIER.map(t => t[1]), ...FIN.map(f => f[2]).filter(Boolean)], get help() { return this.rules[0]; } };
})();
addTR(`ВЕРНИТЕ БУТЫЛКИ!|GIVE BACK THE BOTTLES!|¡DEVOLVED LAS BOTELLAS!
{a}: камнем вниз, на голову гостю|{a}: drop onto a guest's head|{a}: cae en la cabeza de un invitado
Чем выше падаешь, тем выше подлетаешь|The higher you drop from, the higher you bounce|Cuanto más alto caes, más alto rebotas
Больше бутылок, больше фляжек|More bottles, more flasks|Más botellas, más petacas
Верни бутылки, пока не ушёл автобус|Get the bottles before the bus leaves|Recupera las botellas antes del autobús
вниз, на голову гостю|drop on a guest|cae sobre un invitado
Вниз!|Drop!|¡Abajo!
Зови Бориса!|Call Boris!|¡Llama a Boris!
Я только понюхать!|I only wanted a sniff!|¡Solo quería olerlo!
Она сама упала!|It fell by itself!|¡Se cayó solo!
Это моя! Была!|It's mine! It was!|¡Es mío! ¡Lo era!
Пустая! Ик!|It's empty! Hic!|¡Vacío! ¡Hip!
Я за закуской бежал!|I was off to get snacks!|¡Iba a por la tapa!
Да она горькая!|It's bitter anyway!|¡Si está amargo!
Мне врач прописал!|Doctor's orders!|¡Me lo recetó el médico!
Я домой нёс! Тебе!|I was taking it home! Yours!|¡Lo llevaba a casa! ¡A la tuya!
Сел. Мягко. На копчик.|Sat down. Softly. On my tailbone.|Me senté. Suave. Sobre el coxis.
Второе колено!|The other knee!|¡La otra rodilla!
Я это место уже отбивал!|I already bruised that spot!|¡Ese sitio ya lo tenía morado!
Третье колено!|My third knee!|¡La tercera rodilla!
Чьё это колено?!|Whose knee is this?!|¿¡De quién es esta rodilla!?
Не прыгай! Он в рассрочку!|Don't jump! I'm still paying for it!|¡No saltes! ¡Lo pago a plazos!
Ещё одиннадцать платежей!|Eleven more payments!|¡Me quedan once plazos!
Всё. Забирай. Дарю.|That's it. Take it. It's yours.|Ya está. Llévatelo. Te lo regalo.
Кто в здравом уме сушит брюки?!|Who in their right mind dries trousers?!|¿¡Quién en su juicio tiende pantalones!?
Опять брюки?!|Trousers again?!|¿¡Otra vez pantalones!?
Мне до бара, пожалуйста!|To the bar, please!|¡Al bar, por favor!
И снова здравствуйте!|Hello again!|¡Hola otra vez!
Спасибо, дальше сам!|Thanks, I'll take it from here!|¡Gracias, ya sigo yo!
ООООХ! НЕ КОЛЕНО!|OOOOH! NOT THE KNEE!|¡AYYY! ¡LA RODILLA NO!
КТО ИХ ТУТ САЖАЕТ?!|WHO PLANTS THESE HERE?!|¿¡QUIÉN PLANTA ESTO AQUÍ!?
Летаете?! А за лифт кто платит?!|Flying?! And who pays for the lift?!|¿¡Volando!? ¿¡Y quién paga el ascensor!?
У меня колено!|I've got a bad knee!|¡Tengo mal la rodilla!
Я его только выбил!|I only just beat the dust out!|¡Si acabo de sacudirla!
Да что ж такое!|Oh, come on!|¡Pero bueno!
Мужчина, тут занято!|Sir, this seat is taken!|¡Oiga, está ocupado!
ДИВАН: ПОДБРОСИТ ВЫШЕ|SOFA: EXTRA BOUNCE|SOFÁ: REBOTA MÁS
БЕЛЬЁ: КАК РОГАТКА|LAUNDRY: A SLINGSHOT|ROPA: UN TIRACHINAS
КАКТУС: ЛУЧШЕ НЕ НАДО|CACTUS: BETTER NOT|CACTUS: MEJOR NO
ГОЛУБИ: ПОДВЕЗУТ|PIGEONS: FREE RIDE|PALOMAS: TE LLEVAN
СОСЕДКА: ПОЙМАЕТ|NEIGHBOUR: SHE'LL CATCH YOU|VECINA: TE ATRAPA
Ме-е. Недолёт.|Baa. Too short.|Bee. Te quedaste corto.
Ме-е. Я каску надел.|Baa. I put a helmet on.|Bee. Me he puesto casco.
Ме-е. Рога уже тёплые.|Baa. The horns are warmed up.|Bee. Ya tengo los cuernos calientes.
Ме-е. Нагнись.|Baa. Bend over.|Bee. Agáchate.
КОЛЕНО МОЛЧИТ!|THE KNEE IS QUIET!|¡LA RODILLA CALLA!
ШОРТЫ ДЫМЯТСЯ!|SHORTS ON FIRE!|¡HUMEAN LOS SHORTS!
НИКИТА, ХВАТИТ!|NIKITA, ENOUGH!|¡NIKITA, YA BASTA!
УИУ! УИУ!|WEE-OO! WEE-OO!|¡NINO! ¡NINO!
ВОТ ТАК!|THAT'S IT!|¡ASÍ SE HACE!
ОСТАЛСЯ АВТОБУС!|ONLY THE BUS LEFT!|¡SOLO FALTA EL AUTOBÚS!
БА-БАХ!|KABOOM!|¡PATAPUM!
Давай уже!|Go on, then!|¡Venga ya!
БОРИС!|BORIS!|¡BORIS!
На дорожку!|One for the road!|¡Para el camino!
Стойте! Бутылки верните!|Stop! Give back the bottles!|¡Alto! ¡Devolved las botellas!
Некогда! Автобус уходит!|No time! The bus is leaving!|¡No hay tiempo! ¡Se va el autobús!
Ме-е. Они быстрые. У тебя колено.|Baa. They're fast. You have a knee.|Bee. Ellos son rápidos. Tú tienes rodilla.
И что делать?!|So what do I do?!|¿¡Y qué hago!?
Нагнись.|Bend over.|Agáchate.
ВСЕ БУТЫЛКИ!|ALL THE BOTTLES!|¡TODAS LAS BOTELLAS!
МИМО!|MISSED!|¡FALLO!
МИМО! ЖДИ ЖЁЛТОГО|MISSED! WAIT FOR YELLOW|¡FALLO! ESPERA EL AMARILLO
ВОТ ЭТО РОГА!|NOW THAT'S A BUTT!|¡VAYA CUERNOS!
ЧАВООООО!|WHAAAAAT!|¡PEEEEERO!
ЖМИ: {a}!|PRESS {a}!|¡PULSA {a}!
КОСНИСЬ!|TAP!|¡TOCA!
Чем дальше отойдёт Борис, тем выше полёт|The further back Boris goes, the higher you fly|Cuanto más se aleja Boris, más alto vuelas
Гость под тобой: падай ему на голову!|Guest below you: drop on his head!|Invitado debajo: ¡cae sobre su cabeza!
На автобус!|Onto the bus!|¡Al autobús!
ДВОР|YARD|PATIO
Успел! Ох!|Made it! Ouch!|¡Llegué! ¡Ay!
Отправляемся!|Departing!|¡Salimos!
Конечная!|Last stop!|¡Última parada!
Мы же метр проехали!|We only went a metre!|¡Si solo avanzamos un metro!
Зато без пробок!|No traffic, though!|¡Pero sin atascos!
Тридцать девять! А сороковая где?!|Thirty-nine! Where's the fortieth?!|¡Treinta y nueve! ¿¡Y el cuarenta!?
Ик.|Hic.|Hip.
А остальные бутылки где?!|Where are the other bottles?!|¿¡Y las demás botellas!?
Ме-е. Остальное выпили.|Baa. They drank the rest.|Bee. El resto se lo bebieron.
Значит, понравилось!|So they liked it!|¡Entonces les gustó!
Бутылок в гараже: |Bottles in the garage: |Botellas en el garaje: 
 из 40. | of 40. | de 40. 
Остальное сойдёт за рекламу.|Call the rest advertising.|El resto, publicidad.
Почти все. Спишем на усушку.|Nearly all. Call it shrinkage.|Casi todos. Será la merma.
Сороковая в ленивце.|The 40th is in the sloth.|El 40.º está en el perezoso.`);
