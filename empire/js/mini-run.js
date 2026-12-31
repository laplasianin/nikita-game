// «Доставка любой ценой» (Mini2.run): бригада бежит вверх по дороге, выбирает ворота, отстреливается от толп, дерётся с боссом.
//
// МИР: x −100..100 поперёк дороги, y вдоль (S.D — где сейчас бригада, d = y − S.D — расстояние вперёд).
// ЭКРАН: рисуем в физических пикселях буфера 960×540 (setTransform 1), масштаб точки s = F / (F + d).
// ЕДИНИЦА УРОНА = один человек толпы. Огневая мощь в секунду: power(n, w, r). Лишний урон пули летит дальше, ничего не пропадает.
// ЗАХОД собран из отрезков (LV.seq → T.seq, сейчас идёт S.si): act — ряды ворот, mid — событие посередине, flag — флажок (отсюда можно начать заново),
//   rival — появляется соперник, duel — стенка на стенку с ним, fork — развилка с камнем, boss — босс. Отрезки сменяет nextSeg().
//   Противники и их приёмы — mini-run-boss.js, картинки — mini-run-bossart.js, счёт, таблица друзей и «ещё раз» — mini-run-league.js.
// ТРАССА строится в track(level): «эталонный игрок» m проходит её вместе с генератором, под его силы подгоняются толпы, цены ворот, соперник и боссы,
//   поэтому любой набор проходим, а бригада без оружия к середине захлёбывается. Все объекты живут в пулах, в кадре новых массивов нет.
// НОВОЕ В КАЖДОМ ЗАХОДЕ одно, с подсказкой в спокойный момент (tip): 1 серия золотых ворот; 2 соперник; 3 развилка; 4 зонт на воротах; 5 ворота-риск.
// ОРУЖИЕ: S.w — ступень силы 0..3 (TIER), S.gun — чем стреляем (WPN): у каждого своё поведение пули (stepShots) и любимая цель (LOVE).
(() => {
  const F = 260, HY = 76, CY = 436, PX = 3.3, ROAD = 104, NCREW = 150, NFOE = 250, NSHOT = 280, NPART = 320, NFLO = 26, NSLEEP = 90, NPUD = 10, NARC = 24, NH = 32;
  // red — цена красных ворот, ref — какую долю лучшего роста берёт эталон, trap — засады за большими числами, wall — толпы между рядами,
  // band — подтяжка отстающих (1 — догоняют полностью), atk и hp — удар и запас босса, rv — сколько секунд огня держится соперник, combo — с какого отрезка считается серия
  const LV = [null,
    { name: 'ГОРОД', sp: 2.1, gap: 690, band: .7, low: .7, red: 1.35, ref: .42, trap: .5, wall: .85, atk: .85, hp: 1.05, kinds: [0, 0, 1], guns: [1, 2, 3], song: 'b_gena', combo: 3,
      seq: [['act', 'first', '*', 'weapon', '*', 'weapon', '*'], ['mid', 'cross'], ['flag'], ['act', 'red', '*', 'weapon', 'knee', '*', '*', '*'], ['boss', 'pigeon']], deck: ['red', 'people', 'rate', 'mult', 'red'] },
    { name: 'ОФИС', title: 'БЕЗ ПРОПУСКА', line: 'Новое: два оружия. Бери одно', sp: 2.1, gap: 690, band: .7, low: .3, red: 1.35, ref: .72, trap: .85, wall: 1.12, atk: 1.45, hp: 1.2, rv: 7.5, kinds: [4, 4, 0], guns: [1, 2, 3, 4, 5], song: 'b_vadim',
      seq: [['act', 'first', 'choice', '*', '*', 'choice', '*'], ['mid', 'cooler'], ['flag'], ['rival'], ['act', '*', 'zero', '*', 'choice', '*', '*'], ['duel'], ['boss', 'printer']], deck: ['red', 'people', 'mult', 'bad', 'rate'] },
    { name: 'МУРОМ', sp: 2.2, gap: 690, band: .7, low: .5, red: 1.35, ref: .56, trap: .65, wall: .92, atk: 1, hp: 1, rv: 6.3, kinds: [7, 7, 2, 3], guns: [2, 3, 4, 6, 7], song: 'b_ivan',
      seq: [['act', 'first', 'barrel', 'choice', '*'], ['mid', 'matr'], ['flag'], ['rival'], ['act', 'barrel', '*'], ['fork', ['choice', 'mult', 'three'], ['people', 'red', 'rate']], ['act', 'barrel', 'choice'], ['duel'], ['boss', 'zmey']], deck: ['red', 'people', 'mult', 'three', 'rate'] },
    { name: 'БАРСЕЛОНА', sp: 2.2, gap: 700, band: .7, low: .36, red: 1.35, ref: .58, trap: .8, wall: 1.05, atk: 1.4, hp: 1.15, rv: 7.5, kinds: [5, 5, 1], guns: [1, 3, 5, 6, 7], song: 'b_kir',
      seq: [['act', 'first', 'flip', 'choice', 'slide', '*'], ['mid', 'crab'], ['flag'], ['act', 'umb', 'choice', '*', 'umb'], ['rival'], ['act', 'flip', 'choice', '*'], ['duel'], ['boss', 'gull']], deck: ['flip', 'slide', 'three', 'red', 'mult'] },
    { name: 'БАШНЯ', title: 'ЛИЧНО В РУКИ', line: 'Новое: в воротах друзья. Бери одного', sp: 2.2, gap: 700, band: .7, low: .4, red: 1.35, ref: .58, trap: .8, wall: 1.05, atk: 1.35, hp: 1.15, rv: 9, kinds: [6, 6, 4, 3], guns: [1, 2, 3, 4, 5, 6, 7], song: 'b_twin',
      seq: [['act', 'first', 'pal', 'choice', '*', 'zero'], ['mid', 'portrait'], ['flag'], ['act', 'risk', 'choice', '*', 'pal'], ['rival'], ['act', 'risk', '*', 'choice'], ['duel'], ['boss', 'lift']], deck: ['red', 'mult', 'three', 'people', 'bad'] }];
  const NLV = LV.length - 1, ALLK = ['red', 'people', 'mult', 'three', 'flip', 'slide', 'bad', 'rate', 'barrel', 'knee', 'zero', 'umb', 'risk'];
  // Что говорит Никита в начале захода
  const BN = [null, 'Доставка за пять минут! Кому, разберёмся по дороге!', 'Пропуск?! Мы не люди! Мы доставка!', 'Сороковой?! Оставим внизу и позвоним!', 'Адрес: море, третий лежак справа!', 'Мы без записи! Зато нас много!'];
  // Оружие: сила, пуль в залпе, пауза, скорость, дальность, разброс
  const TIER = [1, 1.65, 2.5, 3.3], WPN = [
    { name: 'ПРОБКИ', every: 7, v: 9, range: 340, spread: .1 },
    { name: 'СИФОН', every: 5, v: 11, range: 390, spread: .05 },
    { name: 'ОГНЕТУШИТЕЛЬ', every: 4, v: 7.5, range: 270, spread: .85 },
    { name: 'ПУШКА-АППАРАТ', every: 22, v: 8, range: 360, spread: .12 },
    { name: 'ГИТАРА', every: 16, v: 7.5, range: 320, spread: .3 }, // аккорд скачет по толпе цепочкой
    { name: 'ПОДНОС', every: 18, v: 9.5, range: 300, spread: .22 }, // летит туда и обратно
    { name: 'КИПЯТИЛЬНИК', every: 26, v: 6.5, range: 255, spread: .3 }, // лужа кипятка остаётся на дороге
    { name: 'РАССОЛ', every: 6, v: 12, range: 380, spread: .04 }]; // насквозь: ворота, толпа за ними, зонт
  const power = (n, w, r) => 4.6 * Math.sqrt(Math.max(0, n)) * TIER[w] * r;
  const LOVE = { gate: [1, 1.6, 1, 1, .9, .9, 1, .75], crowd: [1, 1, 1.35, 1, 1.5, 1.1, 1, .95], boss: [1, 1, 1, 1.5, 1, 1.1, .85, 1.05] }, LOVES = ['', 'ПО ЦИФРАМ', 'ПО ТОЛПЕ', 'ПО БОССУ', 'ПО ЦЕПОЧКЕ', 'ТУДА-СЮДА', 'ЛУЖЕЙ', 'НАСКВОЗЬ']; // во что бьёт сильнее или чем отличается
  const COIN = .055; // рублей за сбитого: счётчик на экране и есть награда, сверху только плата за рейс (pay)
  const PALS = { vadim: 'ЛЕЧИТ', kir: 'УСКОРЯЕТ', ivan: 'СКВОЗНЯК', ilia: 'ПРИКОЛ' };
  const shownOf = n => n <= 0 ? 0 : Math.min(NCREW, n <= 90 ? Math.ceil(n) : Math.round(90 + (n - 90) * .3));
  const S = {}; // всё состояние забега; создаётся заново в start
  const mixc = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * k).toString(16).padStart(2, '0')).join(''); };

  // ===== Фигурки: клетка 56×56, опора (28, 50), рисуются один раз и складываются в атласы по масштабам =====
  const CELL = 56, FX0 = 28, FY0 = 50, NSC = 20, SC0 = .2, SC1 = 1.2, scOf = i => SC0 + (SC1 - SC0) * i / (NSC - 1);
  let atlas = null; const ID = {};
  const LIFT = [[5, 0], [2, 2], [0, 5], [2, 2]], BOB = [0, 1, 0, 1];
  // Грузчик со спины: кепка, комбинезон, за плечом оружие бригады
  function loader(v, f, w, pose, rv) { // rv — чужая бригада: лиловые комбинезоны, оранжевые кепки
    const cap = rv ? '#ff8a1c' : ['#ffd23a', '#ff8a2a', '#ffffff'][v], capS = rv ? '#b8500c' : ['#d8921a', '#c4501a', '#b8c8e8'][v], sk = ['#f6bc90', '#d89060', '#f8cca4'][v], B = rv ? '#6a35a8' : '#2f7af0', BS = rv ? '#40186c' : '#1b4cb4', BL = rv ? '#a86ae8' : '#6cb0ff', T = rv ? '#ffb45a' : '#ffffff', TS = rv ? '#d87a1c' : '#c4d4f0';
    return g => {
      const [a, b] = pose ? [0, 0] : LIFT[f], y = pose ? 5 : -BOB[f], X = 28;
      if (pose) { g.r(X - 10, 46, 8, 4, '#6a4028'); g.r(X + 2, 46, 8, 4, '#6a4028'); } else { g.r(X - 5, 43 - a, 4, 5, BS); g.r(X + 1, 43 - b, 4, 5, BS); g.r(X - 6, 47 - a, 5, 3, '#6a4028'); g.r(X + 1, 47 - b, 5, 3, '#6a4028'); }
      const s = pose ? 0 : [2, 0, -2, 0][f]; g.l(X - 7, 35 + y, X - 9, 40 + y - s, T, 3); g.l(X + 7, 35 + y, X + 9, 40 + y + s, TS, 3); g.r(X - 11, 40 + y - s, 3, 3, sk); g.r(X + 8, 40 + y + s, 3, 3, sk);
      g.e(X - .5, 38 + y, 6.5, 6.5, B, BS, BL); g.r(X - 6, 33 + y, 12, 3, T); g.r(X - 4, 33 + y, 2, 6, B); g.r(X + 2, 33 + y, 2, 6, BS);
      g.e(X - .5, 26 + y, 6.5, 6, sk, '#c87a50'); g.r(X - 6, 27 + y, 11, 3, ['#5a3418', '#2a1c20', '#c88a3a'][v]);
      g.e(X - .5, 23.5 + y, 7, 5, cap, capS, '#fff6c0'); g.r(X - 7, 25 + y, 13, 2, capS);
      if (w === 0) { g.r(X + 7, 27 + y, 4, 9, '#2f9a50'); g.r(X + 8, 22 + y, 2, 5, '#57c878'); g.r(X + 8, 20 + y, 2, 2, '#e8c08a'); }
      if (w === 1) { g.r(X + 6, 26 + y, 6, 11, '#58d0f0'); g.r(X + 7, 26 + y, 1, 10, '#e8ffff'); g.r(X + 7, 21 + y, 4, 5, '#e8eef8'); g.r(X + 10, 20 + y, 4, 2, '#a8b4cc'); }
      if (w === 2) { g.r(X - 4, 30 + y, 8, 12, '#f0342c'); g.r(X - 3, 30 + y, 2, 11, '#ff8a78'); g.r(X + 3, 31 + y, 1, 11, '#a01820'); g.r(X - 2, 27 + y, 4, 3, '#2a2430'); g.l(X + 3, 29 + y, X + 11, 24 + y, '#2a2430', 2); }
      if (w === 3) { g.l(X + 3, 38 + y, X + 11, 20 + y, '#d87a34', 7); g.l(X + 2, 37 + y, X + 9, 20 + y, '#ffc07a', 2); g.e(X + 11, 19 + y, 4, 3, '#2a1c20'); g.r(X + 4, 31 + y, 7, 2, '#8a4418'); }
      if (w === 4) { g.l(X + 3, 30 + y, X + 13, 17 + y, '#7a4420', 3); g.r(X + 11, 14 + y, 5, 4, '#e8c08a'); g.e(X - 3, 36 + y, 6, 5, '#ff5a4a', '#b8281c', '#ffb0a0'); g.e(X + 2, 31 + y, 4.5, 4, '#ff5a4a', '#b8281c'); g.e(X - 1, 33 + y, 2, 2, '#3a1c10'); }
      if (w === 5) { g.e(X + 8, 27 + y, 8, 8, '#e4ecfa', '#98a4c4', '#ffffff'); g.e(X + 8, 27 + y, 5, 5, '#c0cce4'); }
      if (w === 6) { g.r(X + 7, 28 + y, 4, 10, '#2a2440'); for (let i = 0; i < 4; i++) g.r(X + 5, 14 + y + i * 4, 8, 2, i & 1 ? '#ffb02a' : '#ff5a2a'); g.r(X + 8, 13 + y, 2, 15, '#c8d0e4'); }
      if (w === 7) { g.r(X + 5, 25 + y, 9, 12, '#a8e07a'); g.r(X + 6, 26 + y, 2, 10, '#e8ffd0'); g.r(X + 9, 28 + y, 3, 7, '#3a9a40'); g.r(X + 5, 22 + y, 9, 3, '#e8304a'); }
    };
  }
  // Никита со спины: чёрные вихры, голубая рубаха, рюкзак и гитара поперёк
  function nik(f, up, red) {
    return g => {
      const [a, b] = LIFT[f], y = -BOB[f] - (up ? 2 : 0), X = 28, sk = '#f2a878', SH = red ? '#ff8a6a' : '#8fbcff', SS = red ? '#e0503c' : '#5f86d0';
      g.r(X - 6, 42 - a, 5, 6, sk); g.r(X + 1, 42 - b, 5, 6, '#d88858'); g.r(X - 7, 47 - a, 6, 3, '#ffffff'); g.r(X + 1, 47 - b, 6, 3, '#dfe6f8');
      g.r(X - 7, 36 + y, 14, 7, '#2a4a9c'); for (let i = 0; i < 7; i++) g.r(X - 7 + i * 2, 36 + y + (i % 2) * 3, 1, 3, '#7ab8ff');
      const s = [2, 0, -2, 0][f]; if (up) { g.l(X - 8, 27 + y, X - 13, 15 + y, sk, 4); g.l(X + 8, 27 + y, X + 13, 15 + y, sk, 4); } else { g.l(X - 8, 27 + y, X - 11, 34 + y - s, SH, 4); g.l(X + 8, 27 + y, X + 11, 34 + y + s, SS, 4); g.r(X - 13, 34 + y - s, 4, 4, sk); g.r(X + 10, 34 + y + s, 4, 4, sk); }
      g.e(X - .5, 30 + y, 8.5, 8, SH, SS, '#c8e0ff'); g.e(X - .5, 31 + y, 6, 6, '#3a3446', '#1e1a28', '#5a5270');
      g.l(X + 3, 28 + y, X + 14, 14 + y, '#7a4420', 3); g.r(X + 12, 11 + y, 5, 5, '#b8683a'); g.e(X - 5, 36 + y, 6.5, 5.5, '#ffb03a', '#c8701c', '#ffe08a'); g.e(X + 1, 30 + y, 5, 4.5, '#ffb03a', '#d88424', '#ffe08a'); g.e(X - 2, 33 + y, 2, 2, '#3a1c10');
      g.e(X - .5, 17 + y, 7.5, 7, sk, '#c87850'); g.e(X - .5, 15 + y, 8.5, 7, '#2a2230', '#14101a', '#5a4c6c'); g.p(X - 9, 11 + y, '#2a2230'); g.r(X - 5, 7 + y, 3, 3, '#2a2230'); g.r(X, 6 + y, 4, 3, '#2a2230'); g.r(X + 5, 8 + y, 3, 3, '#2a2230');
    };
  }
  // Враги лицом к нам: 0 курьер с коробом, 1 гопник, 2 похмельный в ушанке, 3 амбал. lie — уснул на дороге
  function foeSp(k, f, lie) {
    const C = [['#ff3b4e', '#b0162e', '#ff8a80'], ['#d43aa8', '#8a1a78', '#ff86d8'], ['#c0643a', '#7c3820', '#e89a68'], ['#e02a3a', '#8a1026', '#ff7060']][k], sk = k === 2 ? '#c8d890' : '#ffc49a', skS = k === 2 ? '#8aa060' : '#d88a60', X = 28;
    if (lie) return g => { g.e(X + 5, 46, 9, 4, C[0], C[1], C[2]); g.r(X + 13, 45, 5, 4, '#3a2430'); g.e(X - 7, 45, 6, 5, sk, skS); g.r(X - 13, 41, 6, 4, k === 2 ? '#8a7a70' : C[0]); g.r(X - 9, 45, 3, 1, INK); g.r(X - 5, 45, 3, 1, INK); g.r(X - 8, 48, 4, 1, '#a02838'); };
    return g => {
      const [a, b] = LIFT[f], y = -BOB[f], s = [2, 0, -2, 0][f];
      if (k === 3) {
        g.r(X - 8, 41 - a, 6, 6, '#3a3a6a'); g.r(X + 2, 41 - b, 6, 6, '#2a2a50'); g.r(X - 10, 46 - a, 8, 4, '#2a1c20'); g.r(X + 2, 46 - b, 8, 4, '#2a1c20');
        g.l(X - 12, 26 + y, X - 17, 36 + y - s, sk, 7); g.l(X + 12, 26 + y, X + 17, 36 + y + s, skS, 7); g.e(X - 17, 38 + y - s, 4, 4, sk); g.e(X + 17, 38 + y + s, 4, 4, skS);
        g.e(X - .5, 31 + y, 13, 11, '#fff0e0', '#d8b8b0'); g.r(X - 9, 31 + y, 18, 11, C[0]); g.r(X - 9, 24 + y, 3, 8, C[1]); g.r(X + 6, 24 + y, 3, 8, C[1]); g.r(X - 4, 34 + y, 8, 5, C[1]);
        g.e(X - .5, 15 + y, 8, 8, sk, skS); g.r(X - 8, 7 + y, 15, 4, '#5a3020'); g.l(X - 6, 12 + y, X - 2, 14 + y, INK, 2); g.l(X + 5, 12 + y, X + 1, 14 + y, INK, 2); g.r(X - 5, 14 + y, 3, 3, '#ffffff'); g.r(X + 2, 14 + y, 3, 3, '#ffffff'); g.p(X - 4, 15 + y, INK); g.p(X + 3, 15 + y, INK); g.r(X - 4, 19 + y, 8, 2, '#ffffff'); g.r(X - 4, 21 + y, 8, 1, '#7a1828'); return;
      }
      if (k === 0) { g.r(X - 11, 22 + y, 21, 17, '#ffcf3a'); g.r(X - 11, 22 + y, 21, 3, '#fff0a0'); g.r(X + 7, 25 + y, 3, 14, '#d08a1c'); }
      g.r(X - 5, 43 - a, 4, 5, k === 1 ? C[0] : '#33305c'); g.r(X + 1, 43 - b, 4, 5, k === 1 ? C[1] : '#24224a'); g.r(X - 6, 47 - a, 5, 3, k === 1 ? '#ffffff' : '#2a1c20'); g.r(X + 1, 47 - b, 5, 3, k === 1 ? '#e0e0f0' : '#2a1c20');
      if (k === 2) { g.l(X - 6, 34 + y, X - 12, 31 + y + s, C[0], 4); g.l(X + 6, 34 + y, X + 12, 31 + y - s, C[1], 4); g.r(X - 15, 29 + y + s, 4, 4, sk); g.r(X + 11, 29 + y - s, 4, 4, sk); } else { g.l(X - 7, 34 + y, X - 9, 39 + y - s, C[0], 4); g.l(X + 7, 34 + y, X + 9, 39 + y + s, C[1], 4); g.r(X - 11, 39 + y - s, 4, 3, sk); g.r(X + 8, 39 + y + s, 4, 3, sk); }
      g.e(X - .5, 37 + y, 6.5, 7, C[0], C[1], C[2]); if (k === 1) { g.r(X - 1, 32 + y, 1, 11, '#ffffff'); g.r(X - 6, 35 + y, 1, 6, '#ffffff'); g.r(X + 5, 35 + y, 1, 6, '#ffffff'); } if (k === 0) g.r(X - 3, 35 + y, 5, 4, '#ffffff'); if (k === 2) { g.r(X - 1, 32 + y, 2, 11, '#f0e0c0'); g.r(X + 2, 38 + y, 3, 3, '#5a9ad8'); }
      g.e(X - .5, 26 + y, 6.8, 6.2, sk, skS); g.r(X - 5, 25 + y, 4, 4, '#ffffff'); g.r(X + 1, 25 + y, 4, 4, '#ffffff'); g.r(X - 3, 26 + y, 2, 2, INK); g.r(X + 1, 26 + y, 2, 2, INK); if (k === 2) { g.r(X - 5, 25 + y, 4, 1, '#6a7a48'); g.r(X + 1, 25 + y, 4, 1, '#6a7a48'); g.r(X - 1, 28 + y, 2, 2, '#f04a4a'); } else { g.l(X - 6, 23 + y, X - 2, 25 + y, INK); g.l(X + 5, 23 + y, X + 1, 25 + y, INK); } g.r(X - 2, 30 + y, 4, 1, '#7a1828');
      if (k === 0) { g.e(X - .5, 21 + y, 7, 4, C[0], C[1], C[2]); g.r(X - 8, 23 + y, 15, 2, C[1]); g.r(X - 2, 19 + y, 3, 3, '#ffffff'); } if (k === 1) { g.e(X - .5, 21 + y, 8, 4, '#4a3a5c', '#2c2038', '#7a6890'); g.r(X - 8, 23 + y, 15, 1, '#2c2038'); }
      if (k === 2) { g.e(X - .5, 20 + y, 8, 5, '#9a8a80', '#6a5a54', '#c8b8a8'); g.r(X - 10, 21 + y, 4, 8, '#6a5a54'); g.r(X + 6, 21 + y, 4, 8, '#5a4a48'); }
    };
  }
  function buildFigures() {
    const list = [], put = (id, fn) => { ID[id] = list.length; list.push(spr(CELL, CELL, fn)); };
    for (let w = 0; w < WPN.length; w++) for (let v = 0; v < 3; v++) for (let f = 0; f < 4; f++) put('c' + w + v + f, loader(v, f, w)); for (let v = 0; v < 3; v++) for (let f = 0; f < 4; f++) put('r' + v + f, loader(v, f, v === 2 ? 0 : -1, 0, 1));
    for (let f = 0; f < 4; f++) { put('n' + f, nik(f)); put('u' + f, nik(f, 1)); put('m' + f, nik(f, 0, 1)); } for (let v = 0; v < 3; v++) put('t' + v, loader(v, 0, -1, 1));
    for (let k = 0; k < 11; k++) { const F = k < 4 ? foeSp : (k, f, lie) => (k > 7 ? RunBig : RunArt).foe(k, f, lie, LIFT, BOB); for (let f = 0; f < 4; f++) put('f' + k + f, F(k, f)); put('z' + k, F(k, 0, 1)); }
    const white = list.slice(ID.f00).map(k => { const q = mkCanvas(CELL, CELL), x = q.getContext('2d'); x.drawImage(k, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, CELL, CELL); return q; }), n = list.length; ID.white = n - ID.f00; // белые копии нужны только встречным
    atlas = []; for (let i = 0; i < NSC; i++) {
      const s = scOf(i), w = Math.ceil(CELL * s), q = mkCanvas(w * 16, w * Math.ceil((n + white.length) / 16)), x = q.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      list.concat(white).forEach((k, j) => { const X = (j % 16) * w, Y = (j >> 4) * w; if (j < n) { x.fillStyle = 'rgba(20,10,40,.3)'; x.beginPath(); x.ellipse(X + FX0 * s, Y + (FY0 - .5) * s, 11 * s, 4 * s, 0, 0, 7); x.fill(); } x.drawImage(k, X, Y, CELL * s, CELL * s); });
      atlas.push({ q, w, ax: FX0 * s, ay: FY0 * s });
    }
  }
  const fig = (id, x, y, s) => { const i = s <= SC0 ? 0 : s >= SC1 ? NSC - 1 : Math.round((s - SC0) / (SC1 - SC0) * (NSC - 1)), A = atlas[i], w = A.w; c.drawImage(A.q, (id & 15) * w, (id >> 4) * w, w, w, Math.round(x - A.ax), Math.round(y - A.ay), w, w); };

  // ===== Крупные цифры: гладкий шрифт игры (Russo One), с градиентом и обводкой, запечены в атлас вдвое крупнее =====
  const NCH = '0123456789+-×÷%!?', NUM = {}, GW = 44, GH = 44, STEP = 29; let numsOk = false;
  function buildNums() {
    numsOk = Type.ready; const Z = 2;
    for (const [st, a, b, ln] of [['w', '#ffffff', '#bfe2ff', '#122a6a'], ['r', '#fff4e0', '#ffc0a0', '#6a0a20'], ['y', '#fff8b0', '#ffb01e', '#5a2408'], ['g', '#f0ffd0', '#7ae850', '#0e4a28'], ['p', '#ffd0d8', '#ff4a5e', '#4a0618']]) {
      const q = mkCanvas(GW * Z * NCH.length, GH * Z), x = q.getContext('2d'); x.scale(Z, Z); x.font = '400 45px RussoN, "Arial Black", sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round'; const g = x.createLinearGradient(0, 6, 0, 38); g.addColorStop(.35, a); g.addColorStop(1, b);
      [...NCH].forEach((ch, n) => { const X = n * GW + GW / 2, k = Math.min(1, 36 / x.measureText(ch).width); x.save(); x.translate(X, 38); x.scale(k, 1); x.strokeStyle = ln; x.lineWidth = 8; x.strokeText(ch, 0, 0); x.restore(); x.save(); x.translate(X, 38); x.scale(k, 1); x.translate(0, -38); x.fillStyle = g; x.fillText(ch, 0, 38); x.restore(); });
      NUM[st] = q; const hq = mkCanvas(q.width >> 2, q.height >> 2), hx = hq.getContext('2d'); hx.imageSmoothingQuality = 'high'; hx.drawImage(q, 0, 0, hq.width, hq.height); NUM[st + 2] = hq;
    }
  }
  // h — высота цифры в физических пикселях; рисует по центру
  function num(str, x, y, h, st) {
    const k = h / 32, half = k < .5, q = NUM[half ? st + 2 : st], m = half ? .5 : 2, step = STEP * k; let X = x - str.length * step / 2 - (GW - STEP) / 2 * k; c.imageSmoothingEnabled = true;
    for (let i = 0; i < str.length; i++) { const j = NCH.indexOf(str[i]); if (j >= 0) c.drawImage(q, j * GW * m, 0, GW * m, GH * m, X, y - 22 * k, GW * k, GH * k); X += step; } c.imageSmoothingEnabled = false;
  }
  // Подпись на воротах: гладкий шрифт, вписан в ширину
  function word(str, x, y, w, sc, col) { const q = tr(str), w1 = Math.max(1, Type.width(c, q, 2) / 2); sc = Math.floor(Math.min(sc, w / w1) * 4) / 4; if (sc < 1.1) return; text(c, str, x, y - sc * 4, col, { align: 'center', scale: Math.min(2.99, sc), line: INK }); }

  // ===== Значки, предметы, фура =====
  const ICON = {}, PIC = {};
  function buildPics() {
    ICON.w0 = spr(40, 40, g => { g.l(12, 30, 26, 12, '#2f9a50', 10); g.l(11, 28, 23, 12, '#8af0a8', 2); g.l(26, 12, 31, 6, '#57c878', 5); g.l(31, 6, 34, 3, '#f0c890', 5); });
    ICON.w1 = spr(40, 40, g => { g.r(10, 14, 16, 22, '#48c8f0'); g.r(12, 15, 3, 20, '#e8ffff'); g.r(23, 14, 3, 22, '#2080b8'); g.r(13, 7, 10, 7, '#eef2fc'); g.r(20, 5, 14, 4, '#b0bcd4'); g.r(31, 8, 3, 6, '#b0bcd4'); g.r(9, 3, 4, 8, '#8a98b8'); });
    ICON.w2 = spr(40, 40, g => { g.r(11, 13, 16, 24, '#f8342c'); g.r(13, 14, 4, 22, '#ff9a88'); g.r(24, 13, 3, 24, '#a81420'); g.r(11, 23, 16, 6, '#fff4dc'); g.r(15, 7, 8, 6, '#3a3444'); g.l(22, 8, 33, 13, '#3a3444', 3); g.l(33, 13, 35, 21, '#3a3444', 4); g.r(12, 4, 10, 3, '#d8d8e8'); });
    ICON.w3 = spr(40, 40, g => { g.l(10, 27, 29, 11, '#e08038', 14); g.l(9, 23, 26, 9, '#ffd098', 3); g.e(31, 9, 7, 7, '#5a2c18', '#2a1410'); g.r(17, 16, 5, 5, '#8a4418'); g.e(13, 32, 6, 6, '#6a4028', '#3a2018', '#b07848'); g.e(13, 32, 2, 2, '#ffd84a'); });
    ICON.w4 = spr(40, 40, g => { g.l(17, 24, 32, 7, '#7a4420', 4); g.r(29, 3, 8, 7, '#e8c08a'); g.e(13, 28, 10, 9, '#ff5a4a', '#b8281c', '#ffb0a0'); g.e(19, 21, 7, 6, '#ff5a4a', '#b8281c', '#ffb0a0'); g.e(15, 25, 3, 3, '#3a1c10'); g.r(4, 6, 3, 10, '#ffe25a'); g.e(4, 16, 3, 2, '#ffe25a'); g.r(4, 6, 7, 3, '#ffe25a'); });
    ICON.w5 = spr(40, 40, g => { g.e(19.5, 20, 17, 13, '#e4ecfa', '#98a4c4', '#ffffff'); g.e(19.5, 20, 12, 8, '#c0cce4', '#a8b4d0'); g.l(5, 34, 14, 37, '#ffe25a', 3); g.poly([[13, 32], [22, 38], [12, 40]], '#ffe25a'); g.l(26, 3, 34, 6, '#ffe25a', 3); g.poly([[28, 0], [18, 2], [27, 8]], '#ffe25a'); });
    ICON.w6 = spr(40, 40, g => { g.r(16, 2, 9, 10, '#2a2440'); g.r(19, 11, 3, 18, '#c8d0e4'); for (let i = 0; i < 4; i++) g.r(11, 13 + i * 5, 19, 3, i & 1 ? '#ffb02a' : '#ff5a2a'); g.e(20, 35, 17, 4, '#5ac8ff', '#2a8ad0', '#d8f8ff'); for (const x of [9, 30]) g.r(x, 26, 2, 5, '#e8f4ff'); });
    ICON.w7 = spr(40, 40, g => { g.r(9, 10, 22, 27, '#a8e07a'); g.r(11, 12, 4, 23, '#e8ffd0'); g.r(27, 12, 4, 25, '#6ab04a'); g.e(19, 25, 4, 8, '#3a9a40', '#1e6a2a', '#8ae06a'); g.e(25, 29, 3, 6, '#3a9a40', '#1e6a2a'); g.r(8, 4, 24, 7, '#e8304a'); g.r(8, 4, 24, 2, '#ff9088'); });
    ICON.rate = spr(40, 40, g => { g.poly([[24, 2], [8, 22], [18, 22], [13, 38], [32, 15], [21, 15], [28, 2]], '#ffd42a'); g.poly([[24, 2], [12, 18], [17, 18], [26, 4]], '#fff8b8'); });
    ICON.man = spr(40, 40, g => { g.e(19.5, 12, 7, 7, '#ffcf9c', '#e09a68'); g.e(19.5, 8, 8, 5, '#ffd23a', '#d8921a', '#fff6c0'); g.e(19.5, 29, 10, 10, '#4a94ff', '#1b4cb4', '#9accff'); });
    ICON.coin = spr(40, 40, g => { g.e(19.5, 20, 14, 14, '#ffc62a', '#e08a12', '#fff4a0'); g.e(19.5, 20, 9, 9, '#ffdc5a', '#f0a81c'); g.r(16, 13, 3, 14, '#b06a0a'); g.r(16, 13, 8, 3, '#b06a0a'); g.r(22, 15, 3, 4, '#b06a0a'); g.r(14, 19, 10, 2, '#b06a0a'); g.r(14, 23, 8, 2, '#b06a0a'); });
    ICON.lock = spr(40, 40, g => { g.r(12, 6, 16, 14, '#c8d0e4'); g.r(16, 10, 8, 12, '#3a3a58'); g.r(8, 18, 24, 17, '#ffb42a'); g.r(8, 18, 24, 4, '#ffe89a'); g.r(8, 32, 24, 3, '#c06a14'); g.r(18, 24, 4, 6, '#5a2c10'); });
    ICON.bomb = spr(40, 40, g => { g.e(19, 23, 12, 13, '#7a4cd8', '#4a2098', '#c0a0ff'); g.r(15, 5, 9, 7, '#e8c08a'); g.r(12, 20, 14, 8, '#fff4dc'); g.e(19, 24, 3, 3, '#d43aa8'); });

    
    // Ящик и бочка: 88×84, опора по центру снизу
    PIC.crate = spr(88, 84, g => { g.r(6, 8, 76, 14, '#ffd08a'); g.r(6, 22, 76, 56, '#d88a3c'); for (let i = 0; i < 4; i++) { g.r(6, 34 + i * 14, 76, 2, '#a05c20'); } g.r(6, 22, 8, 56, '#f0a858'); g.r(74, 22, 8, 56, '#a8641f'); g.l(16, 26, 72, 74, '#f0a858', 6); g.l(72, 26, 16, 74, '#c07428', 6); g.r(6, 8, 76, 3, '#fff0c8'); }, '#3a1808');
    PIC.barrel = spr(88, 84, g => { g.e(43.5, 44, 33, 37, '#c8702c', '#8a441a', '#f0a05a'); g.r(12, 20, 64, 6, '#8898b8'); g.r(12, 20, 40, 2, '#d8e4f8'); g.r(10, 60, 68, 6, '#8898b8'); g.r(10, 60, 40, 2, '#d8e4f8'); g.e(43.5, 13, 25, 8, '#f0b070', '#c8803c', '#ffe0a8'); for (const x of [26, 43, 60]) g.r(x, 27, 2, 32, '#8a441a'); }, '#3a1808');
    PIC.page = spr(60, 60, g => { g.r(8, 4, 44, 52, '#ffffff'); g.r(8, 4, 44, 8, '#3a8cff'); for (let i = 0; i < 5; i++) g.r(14, 18 + i * 7, 32 - (i % 2) * 10, 3, '#8a94b8'); });
    PIC.tray = spr(44, 30, g => { g.e(21.5, 14.5, 19, 12, '#e4ecfa', '#98a4c4', '#ffffff'); g.e(21.5, 14.5, 13, 7, '#c0cce4'); });
    PIC.note = spr(30, 34, g => { g.r(9, 4, 4, 22, '#ffe25a'); g.r(9, 4, 15, 5, '#ffe25a'); g.r(21, 4, 4, 18, '#ffe25a'); g.e(8, 26, 6, 5, '#ffe25a', '#e09a1c', '#fff8b0'); g.e(20, 22, 6, 5, '#ffe25a', '#e09a1c', '#fff8b0'); });
    PIC.drip = spr(26, 30, g => { g.poly([[13, 1], [22, 17], [4, 17]], '#ff7a3a'); g.e(12.5, 19, 9, 8, '#ff7a3a', '#d8481c', '#ffe0a0'); });
    PIC.ball = spr(18, 18, g => g.e(8.5, 8.5, 7, 7, '#5a4a68', '#2a2036', '#b8a8d0'));
    const cv2 = (w, h, f) => { const q = mkCanvas(w, h); f(q.getContext('2d')); return q; };
    PIC.puff = cv2(32, 32, x => { x.fillStyle = 'rgba(190,210,240,.75)'; x.beginPath(); x.arc(16, 17, 13, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(14, 14, 11, 0, 7); x.fill(); });
    PIC.boom = cv2(128, 128, x => { for (const [r, q] of [[62, 'rgba(255,90,30,.55)'], [50, '#ff8a2a'], [38, '#ffd24a'], [22, '#fffbe0']]) { x.fillStyle = q; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, R = r * (i % 2 ? .8 : 1); x.lineTo(64 + Math.cos(a) * R, 64 + Math.sin(a) * R); } x.fill(); } });
    PIC.glow = cv2(64, 64, x => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(.4, 'rgba(255,214,90,.5)'); g.addColorStop(1, 'rgba(255,170,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    PIC.z = spr(14, 14, g => { g.r(2, 2, 9, 2, '#ffffff'); g.l(10, 3, 2, 10, '#ffffff', 2); g.r(2, 9, 9, 2, '#ffffff'); }, '#3a3a7a');
    PIC.star = spr(16, 16, g => { g.poly([[8, 0], [10, 6], [16, 6], [11, 10], [13, 16], [8, 12], [3, 16], [5, 10], [0, 6], [6, 6]], '#ffe25a'); }, '#a85a10');
    PIC.coin = [7, 5, 2, 5].map(r => spr(18, 18, g => { g.e(8.5, 8.5, r, 7, '#ffc62a', '#e08a12', '#fff4a0'); if (r > 3) g.r(8, 5, 2, 8, '#b06a0a'); }));
  }

  // ===== Город вокруг дороги =====
  const TH = [null,
    { sky: ['#2f8cf0', '#8fd8ff', '#fff2c8'], line: ['#8ab8e8', '#b4d4f0'], road: ['#6c6a90', '#64628a'], edge: '#ffffff', dash: '#ffe25a', curb: ['#ff4a4a', '#ffffff'], walk: ['#e8d8c8', '#dccab8'], gl: ['#58c84a', '#4cba40'], gr: ['#58c84a', '#4cba40'], haze: '#dff0f0' },
    RunArt.TH[2], RunArt.TH[3],
    { sky: ['#5a2aa8', '#ff5a9a', '#ffd07a'], line: ['#a83a90', '#d85a90'], road: ['#54488c', '#4c4084'], edge: '#ffe0f0', dash: '#6af0f0', curb: ['#ff5aa8', '#ffe8f4'], walk: ['#c890c0', '#bc84b6'], gl: ['#5a3a9a', '#523290'], gr: ['#1f8ad0', '#35a4e4'], haze: '#ffb898' }, RunArt.TH[5]];
  let bgs = null, props = []; const BGC = {};
  function buildBg(L) {
    if (BGC[L]) { [bgs, props] = BGC[L]; return; } const T = TH[L];
    bgs = [0, 1].map(k => {
      const q = mkCanvas(960, 540), x = q.getContext('2d'), g = x.createLinearGradient(0, 0, 0, HY); T.sky.forEach((s, i) => g.addColorStop(i / 2, s)); x.fillStyle = g; x.fillRect(0, 0, 960, HY + 2);
      if (L === 4) { x.fillStyle = '#fff0a0'; x.beginPath(); x.arc(690, HY - 6, 34, 0, 7); x.fill(); }
      if (L !== 2) for (let r = 0; r < 2; r++) { x.fillStyle = T.line[1 - r]; for (let i = 0; i < 60; i++) { const h = (14 + rnd(i * 3 + r * 91 + L * 7) * 40) * (r ? .6 : 1), X = i * 17 - 10; x.fillRect(X, HY - h, 15 + rnd(i) * 8, h + 2); if (!r && i % 5 === 0 && L !== 3) x.fillRect(X + 6, HY - h - 9, 3, 10); } } RunArt.far(L, x, HY);
      for (let y = HY; y < 540; y++) {
        const s = (y - HY + .5) / (CY - HY), hz = Math.pow(clamp(1 - s, 0, 1), 5) * .85, near2 = clamp((s - .55) * .35, 0, .3), col = a => mixc(mixc(a, T.haze, hz), '#1a1040', near2), R = ROAD * PX * s, put = (a, b, cl) => { x.fillStyle = cl; x.fillRect(480 + a, y, b - a, 1); };
        put(-480, 0, col(T.gl[k])); put(0, 480, col(T.gr[k])); const W = R + 46 * PX * s; put(-W, W, col(T.walk[k])); if (L === 4) { put(W - 7 * PX * s, W, col('#fff0f8')); }
        const C = R + 7 * PX * s; put(-C, C, col(T.curb[k])); put(-R, R, col(T.road[k]));
        // Лёгкий свет посередине дороги, по краям темнее
        for (let j = 0; j < 5; j++) { x.fillStyle = 'rgba(255,255,255,.022)'; const w = R * (.9 - j * .16); x.fillRect(480 - w, y, w * 2, 1); } x.fillStyle = 'rgba(20,10,60,.13)'; x.fillRect(480 - R, y, R * .07, 1); x.fillRect(480 + R * .93, y, R * .07, 1);
        put(-R * .95, -R * .925, col(T.edge)); put(R * .925, R * .95, col(T.edge)); if (k) { const w = Math.max(1, R * .014); for (const m of [-R / 3, R / 3]) put(m - w, m + w, col(T.dash)); }
      } return q;
    });
    buildProps(L); BGC[L] = [bgs, props];
  }
  // Дома, деревья, прилавки: рисуются один раз для левой стороны, для правой отражаются; уменьшенные копии — чтобы даль не рябила
  function buildProps(L) {
    const mk = (w, h, f) => { const q = mkCanvas(w, h), x = q.getContext('2d'); f((X, Y, W, H, cl) => { x.fillStyle = cl; x.fillRect(X, Y, W, H); }, x); return q; };
    const house = (a, sh, li, roof, win, h, shop) => mk(300, 460, (r, x) => { const y0 = 460 - h; r(0, y0, 210, h, a); r(0, y0, 210, 10, li); r(0, y0, 8, h, li); x.fillStyle = sh; x.beginPath(); x.moveTo(210, y0); x.lineTo(286, y0 + h * .1); x.lineTo(286, 460); x.lineTo(210, 460); x.fill(); r(-4, y0 - 12, 222, 16, roof); x.fillStyle = mixc(roof, '#1a1040', .3); x.beginPath(); x.moveTo(218, y0 - 12); x.lineTo(292, y0 + h * .1 - 8); x.lineTo(292, y0 + h * .1 + 6); x.lineTo(218, y0 + 4); x.fill();
      for (let j = 0; j < Math.floor((h - 90) / 58); j++) { for (let i = 0; i < 4; i++) { const X = 20 + i * 47, Y = y0 + 24 + j * 58, on = rnd(i * 7 + j * 13 + h) > .35; r(X - 3, Y - 3, 34, 42, li); r(X, Y, 28, 36, on ? win : '#3f5a90'); r(X, Y, 28, 8, on ? '#ffffff' : '#6a8ac0'); r(X + 13, Y, 3, 36, li); } for (let i = 0; i < 2; i++) r(226 + i * 28, y0 + 38 + j * 58 + i * 8, 14, 34, rnd(i + j * 5 + h) > .5 ? win : '#33406e'); }
      if (shop) { r(12, 392, 186, 68, '#3a2a50'); r(20, 400, 100, 60, '#bff4ff'); r(20, 400, 100, 12, '#ffffff'); r(134, 398, 50, 62, '#7a4a30'); r(172, 428, 6, 8, '#ffd84a'); for (let i = 0; i < 12; i++) { r(6 + i * 17, 372, 17, 24, i % 2 ? '#ffffff' : shop); r(6 + i * 17, 392, 17, 6, i % 2 ? '#d8d0e0' : mixc(shop, '#1a1040', .3)); } } });
    const tree = (a, b, li) => mk(170, 250, (r, x) => { r(74, 150, 22, 100, '#7a4a30'); r(74, 150, 7, 100, '#a86c44'); for (const [X, Y, R, cl] of [[85, 100, 74, b], [54, 116, 46, b], [118, 112, 46, b], [80, 84, 62, a], [50, 104, 36, a], [112, 98, 34, a], [66, 64, 32, li], [44, 92, 16, li]]) { x.fillStyle = cl; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); } });
    const lamp = cl => mk(130, 330, (r, x) => { r(40, 40, 10, 290, '#4a4470'); r(40, 40, 3, 290, '#8a84b8'); r(32, 312, 26, 18, '#3a3458'); r(40, 34, 62, 8, '#4a4470'); const g = x.createRadialGradient(96, 56, 4, 96, 56, 34); g.addColorStop(0, cl); g.addColorStop(1, 'rgba(255,230,140,0)'); x.fillStyle = g; x.fillRect(60, 20, 70, 72); r(84, 42, 26, 12, '#fff8d8'); });
    const boat = mk(260, 130, (r, x) => { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(6, 74); x.lineTo(254, 74); x.lineTo(224, 118); x.lineTo(36, 118); x.fill(); r(26, 104, 210, 14, '#ff4a6a'); r(70, 40, 120, 36, '#ffe8c8'); for (let i = 0; i < 4; i++) r(80 + i * 27, 48, 18, 16, '#ffd84a'); r(110, 8, 26, 34, '#ff7a3a'); r(110, 8, 26, 8, '#fff'); r(0, 118, 260, 6, 'rgba(255,255,255,.5)'); });
    const mkBill = v => mk(240, 240, (r, x) => { r(50, 120, 12, 120, '#5a5478'); r(178, 120, 12, 120, '#5a5478'); r(4, 8, 232, 120, '#3a2a5c'); r(12, 16, 216, 104, '#ffd23a'); r(12, 16, 216, 26, '#fff0a0'); x.imageSmoothingEnabled = false; if (v < 2) { x.drawImage(ART.bottle, 24, 22, 72, 96); x.drawImage(ART.sloth[0], v ? 66 : 118, 20, 96, 96); } else { x.save(); x.translate(72, 86); x.rotate(1.57); x.drawImage(ART.bottle, -30, -44, 60, 80); x.restore(); x.save(); x.translate(168, 72); x.rotate(1.57); x.drawImage(ART.sloth[0], -44, -44, 88, 88); x.restore(); } }), bill = mkBill(0); // щиты вдоль дороги, три по кругу: ленивец у бутылки, обнял её, оба лежат
    const sets = L > 1 ? RunArt.sets(L, { house, lamp, boat, bill }) :
      [[house('#ff8f6a', '#c4583e', '#ffc8a0', '#7a3a68', '#fff0a0', 400, '#e8417a'), 158, 1], [tree('#4cc84a', '#1f8a48', '#a8f068'), 134, 0], [house('#5ab8f0', '#2a78c0', '#b0e8ff', '#3a4a9a', '#fff0a0', 320, '#ff9a2a'), 158, 1], [lamp('#fff0a0'), 118, 0], [house('#ffd25a', '#d8902a', '#fff4b0', '#b04a3a', '#d0f8ff', 440, '#2fb878'), 158, 1], [bill, 150, 0]];
    if (L === 1) for (const v of [1, 2]) sets.push(...sets.slice(0, 5), [mkBill(v), 150, 0]);
    const cut = ([q, x, wide]) => [{ x, wide, m: [q, ...[.5, .25].map(k => { const h = mkCanvas(q.width * k, q.height * k), y = h.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(q, 0, 0, h.width, h.height); return h; })] }].map(p => ({ ...p, r: p.m.map(q => { const h = mkCanvas(q.width, q.height), y = h.getContext('2d'); y.scale(-1, 1); y.drawImage(q, -q.width, 0); return h; }) }))[0];
    props = sets.map(q => ({ ...cut(q), seq: q[3] && q[3].map(v => cut([v, q[1], q[2]])) })); // seq: вид меняется по дороге от начала к концу
  }
  function prop(p, side, d) {
    if (d < -70 || d > 2300) return; const s = F / (F + d), i = s > .5 ? 0 : s > .25 ? 1 : 2, q = (side < 0 ? p.m : p.r)[i], w = p.m[0].width * s * .92, h = p.m[0].height * s * .92, y = HY + (CY - HY) * s; let x = 480 + side * p.x * PX * s; if (p.wide) x += side * w * .28; if (x + w / 2 < 0 || x - w / 2 > 960) return;
    c.globalAlpha = d > 1500 ? (2300 - d) / 800 : 1; c.drawImage(q, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)); c.globalAlpha = 1;
  }

  // ===== Трасса =====
  // Ворота g: { t: 'add'|'mul'|'wpn'|'rate', v, x0, x1, hard (урона на единицу числа), cap, lock, flip, crowd }
  // Что станет с бригадой, если всю дорогу целиться в эти ворота и пройти их (грубая оценка для генератора)
  // Ещё бывает: gun (какое оружие в воротах), mask (бочка: сколько урона до сюрприза), t 'pal' (друг who), joke 'knee' | 'zero' (шуточные)
  const reach = { gate: 2.3, crowd: 1.1 };
  function applyGate(m, g, v) { if (g.t === 'add') m.n += v; else if (g.t === 'mul') m.n *= v || .5; else if (g.t === 'pal') m.r = Math.min(3, m.r * 1.18); else if (g.t === 'rate') m.r = clamp(m.r + v / 100, .5, 3); else if (g.t === 'wpn' && !(g.lock > 0)) { if (m.w < 3) m.w++; else m.r = Math.min(3, m.r + .2); } m.n = clamp(Math.floor(m.n), 0, 99999); }
  function foresee(m, g) {
    let D = power(m.n, m.w, m.r) * reach.gate; if (g.t === 'road') return { n: m.n, w: m.w, r: m.r }; if (g.mask) D = Math.max(0, D - g.mask); const q = { n: m.n, w: m.w, r: m.r }; let v = g.v, lock = g.lock;
    if (g.t === 'add' || g.t === 'rate') v = Math.min(g.cap, v + D / g.hard); else if (g.t === 'mul') { let e = D; while (e >= g.hard && v < g.cap) { e -= g.hard; v = upMul(v); } } else if (lock) lock = Math.max(0, lock - D);
    if (g.risk) v = D >= g.hard ? 2 : .5; if (g.umb && g.t === 'add') v = g.v + (v - g.v) * .7; if (g.flip) v = Math.max(v * .5, -g.v); applyGate(q, { t: g.t, lock }, v); if (g.crowd) q.n -= Math.max(0, g.crowd - power(q.n, q.w, q.r) * reach.crowd); return q;
  }
  const upMul = v => v === 0 ? 1 : v < .4 ? .5 : v < 1 ? 1 : v < 1.5 ? 1.5 : v < 2 ? 2 : 3, worth = q => q.n <= 0 ? -1 : Math.log(q.n + 2) + 1.5 * Math.log(TIER[q.w] * q.r);
  // track собирает весь заход: o.m — кто бежит (для бесконечной дороги), hk — во сколько раз злее, seq — отрезки. Возвращает { seq, m }.
  // act() — один отрезок рядов; y внутри него считаются от начала отрезка. X — общее для захода: номер ряда, колода, что уже встречалось.
  function track(L, bonus, o = {}) {
    const C = LV[L], src = o.seq || C.seq, out = []; let m = o.m ? { ...o.m } : { n: 5 + bonus, w: 0, r: 1 }, rv = null;
    const flat = src.reduce((n, q) => n + (q[0] === 'act' ? q.length - 1 : q[0] === 'fork' ? q[1].length : 0), 0), X = { i: 0, N: Math.max(4, flat), bag: [], last: '', badAt: -9, midAt: -9, used: {}, hk: o.hk || 1, L, C, o };
    const run = (M, list, V) => { const A = act(M, list, V); return A; }, P = () => power(m.n, m.w, m.r), tough = k => { m.n = Math.max(5, Math.round(m.n * k)); };
    for (const q of src) {
      const k = q[0]; if (k === 'act') { const A = run(m, q.slice(1), X); if (rv) rv.n = Math.round(rv.n + A.spare); m = A.m; out.push(A); }
      else if (k === 'fork') { const V = { ...X, bag: [], used: { ...X.used } }, A = run(m, q[1], X), B = run(m, q[2], V); m = worth(A.m) < worth(B.m) ? A.m : B.m; if (rv) rv.n = Math.round(rv.n + A.spare * .5); out.push({ k, A, B, m: { ...m } }); }
      else if (k === 'mid') { out.push({ k, id: q[1], P: P(), m: { ...m }, hk: X.hk }); tough(.9); }
      else if (k === 'rival') { rv = { n: Math.max(8, Math.round(m.n * .8)) }; out.push({ k, n: rv.n, P: P(), m: { ...m } }); }
      else if (k === 'duel') { out.push({ k, n: rv.n, P: P() * X.hk, sec: C.rv || 8, m: { ...m } }); tough(.88); rv = null; }
      else if (k === 'boss') out.push({ k, id: q[1], P: P(), m: { ...m }, hk: X.hk * (o.boss || 1) });
      else out.push({ k, m: { ...m } });
    }
    return { seq: out, m };
  }
  function act(m0, list, X) {
    const { L, C, o, hk } = X, plan = list, deck = o.deck || C.deck, out = { k: 'act', rows: [], walls: [], boxes: [], spare: 0 }, n0 = list.length, guns = C.guns, used = X.used; let m = { ...m0 }, y = 470, bag = X.bag;
    for (let j0 = 0; j0 < n0; j0++, y += C.gap, X.i++) { const i = X.i, N = X.N; let { last, badAt, midAt } = X;
      let kind = plan[j0]; if (kind === '*') { for (let k = 0; k < 9; k++) { if (!bag.length) bag.push(...deck); kind = bag.splice(ri(0, bag.length - 1), 1)[0]; if (kind !== last && !(kind === 'bad' && i - badAt < 4)) break; } } if (kind === 'bad' && i - badAt < 4) kind = 'people'; X.last = kind; if (kind === 'bad') X.badAt = i;
      const P = power(m.n, m.w, m.r), ramp = (.72 + .4 * i / N) * hk, K = P * reach.crowd * ramp, base = 4 + 1.9 * Math.pow(m.n, .6), up = base * 1.1, hard = P * reach.gate / up, A = () => Math.max(5, Math.round(base * (.8 + rng() * .45))), T = C.trap * ramp * (.8 + rng() * .4), g = [];
      const add = (v, crowd) => { const G = { t: 'add', v, hard: v > 0 ? hard * 1.7 : hard * C.red, cap: v > 0 ? Math.round(v * 1.45 + 2) : Math.round(-v * 1.35 + 4), crowd }; g.push(G); return G; }, mul = (v, crowd) => g.push({ t: 'mul', v, n0: m.n, hard: P * reach.gate * (v < 1 ? .3 + C.red * .45 : 1.15), cap: v < 1 ? 1.5 : v + (v < 2 ? .5 : m.n > 40 ? 0 : 1), crowd }), rate = (v, crowd) => g.push({ t: 'rate', v, hard: hard * (v > 0 ? 1.4 : C.red * 1.2), cap: v > 0 ? v + 15 : 25, crowd }), wpn = (lock, crowd, gun) => g.push({ t: 'wpn', v: 1, lock: Math.round(lock), crowd, gun });
      const a = A();
      if (kind === 'first') { add(8, 0); add(-6, 0); }
      else if (kind === 'weapon') { if (1) { add(a, K * .7); wpn(0, K * .8 + a * .35); } }
      else if (kind === 'choice') { const x = pick(guns), z = pick(guns.filter(k => k !== x)); wpn(0, K * .55, x); if (i > 1) add(Math.round(a * 1.3), K + a * T * 1.3); wpn(0, K * .55, z); }
      else if (kind === 'barrel') { const q = rng(); if (q < .3) mul(3, K * .3); else if (q < .6) add(Math.round(a * 2.4), K * .3); else if (q < .82) wpn(0, K * .3, pick(guns)); else { add(-1, 0); g[0].joke = 'knee'; g[0].cap = Math.round(a * .7); } g[0].mask = g[0].mask0 = Math.max(4, Math.round(P * reach.gate * .42)); add(Math.round(a * .85), K * .75); }
      else if (kind === 'pal') { let l = Object.keys(PALS).filter(k => !(o.pals || {})[k] && !used[k]); if (l.length < 2) l = Object.keys(PALS); for (let j = 0; j < 2; j++) { const who = l.splice(ri(0, l.length - 1), 1)[0]; used[who] = 1; g.push({ t: 'pal', v: 1, who, crowd: K * .5 }); } }
      else if (kind === 'knee') { add(Math.round(a * 1.6), K + a * T * 1.6); add(-1, 0); g[1].joke = 'knee'; g[1].cap = Math.round(a * .7); }
      else if (kind === 'zero') { mul(0, K * .4); g[0].joke = 'zero'; g[0].cap = 2; g[0].hard = P * reach.gate * .42; add(a, K * .8); }
      else if (kind === 'red') { add(a, K + a * T * 1.25); add(-Math.round(a * .95), K * .35); }
      else if (kind === 'people') { add(a, K * .8); add(Math.round(a * 1.7), K + a * T * 1.7); }
      else if (kind === 'rate') { add(Math.round(a * 1.2), K + a * T); rate(ri(3, 5) * 5, K * .7); }
      else if (kind === 'mult') { mul(m.n > 45 ? 1.5 : 2, K + m.n * (m.n > 45 ? .45 : .85) * T); add(Math.round(a * .9), K * .6); }
      else if (kind === 'bad') { if (rng() < .5) { mul(1 / 3, K * .2); add(-Math.round(m.n * .4 + 3), K * .5); } else { mul(.5, K * .5); rate(-20, K * .6); } for (const q of g) q.hard *= .6; } // обе створки плохие: зато растут быстрее
      else if (kind === 'flip') { const G = add(Math.round(a * 1.5), K * .8); G.flip = 62; G.neg0 = i < 3 ? .45 : 1; G.cap = Math.round(G.v * 1.3); add(Math.round(a * .55), K * .6); }
      else if (kind === 'slide') { add(Math.round(a * 1.3), K + a * T); if (rng() < .5) add(-a, K * .2); else mul(.5, 0); g.slide = 1; }
      else if (kind === 'umb') { add(Math.round(a * 1.5), K * .9 + a * T * .6); add(Math.round(a * .7), K * .5); for (const q of g) q.umb = 1; g.umb = 1; }
      else if (kind === 'risk') { mul(.5, K * .55); g[0].risk = 1; g[0].cap = 2; g[0].hard = P * reach.gate * .72; add(Math.round(a * .8), K * .75); }
      else if (kind === 'three') { add(Math.round(a * 1.5), K + a * 1.5 * T); if (rng() < .5) rate(20, K * .8); else add(-Math.round(a * 1.1), K * .15); add(Math.round(a * .6), K * .5); }
      for (let k = g.length - 1; k > 0; k--) { const j = ri(0, k), q = g[k]; g[k] = g[j]; g[j] = q; } const w = 200 / g.length; g.forEach((q, k) => { q.x0 = -100 + k * w; q.x1 = q.x0 + w; q.crowd = Math.round(q.crowd || 0); if (q.crowd < 3) q.crowd = 0; });
      // Проходимость: лучший выбор обязан оставлять бригаду на ногах; иначе толпы в этом ряду редеют
      let best = null; for (let tryN = 0; tryN < 8; tryN++) { best = null; for (const q of g) { const f = foresee(m, q); if (!best || worth(f) > worth(best)) best = f; } if (best.n >= Math.max(5 + i, m.n * .8)) break; for (const q of g) q.crowd = Math.round(q.crowd * .75); }
      { // кто стоит на месте, не должен выигрывать: выгодная створка встаёт напротив бригады не чаще раза в три ряда
        let b = 0; g.forEach((q, k) => { if (worth(foresee(m, q)) > worth(foresee(m, g[b]))) b = k; }); const mid = g.length >> 1;
        if (b === mid && i - midAt < 3) { const j = i & 1 && g.length > 2 ? mid + 1 : 0, A = g[b], Z = g[j]; [A.x0, A.x1, Z.x0, Z.x1] = [Z.x0, Z.x1, A.x0, A.x1]; g[b] = Z; g[j] = A; } else if (b === mid) X.midAt = i; }
      m = { n: Math.max(5 + i, Math.round(m.n + (best.n - m.n) * C.ref * (kind === 'risk' ? .5 : kind === 'mult' ? .8 : 1))), w: best.w, r: best.r }; out.rows.push({ y, g, P, n: m.n, slide: g.slide ? 1 : 0, umb: g.umb ? 1 : 0, ph: rng() * 6 }); { let b = 0, s2 = 0; for (const q of g) { const v = rvGain(q, m.n); if (v > b) { s2 = b; b = v; } else if (v > s2) s2 = v; } out.spare += Math.max(0, (b + s2) / 2); } // сопернику достаётся остаток
      const P2 = power(m.n, m.w, m.r); if (j0 < n0 - 1 && i > 0 && i % 2 === 0) { const n = Math.round(P2 * reach.crowd * C.wall * hk * (.85 + rng() * .3) + m.n * .07); out.walls.push({ y: y + C.gap * .62, n, P: P2, wide: rng() < .5 }); m.n = Math.max(5, Math.round(m.n * .95)); }
      else if (i > 0) { const bs = ['man', 'rate', 'coin', 'bomb', 'coin', 'man']; const k = ri(1, 2), sd = rng() < .5 ? -1 : 1; for (let j = 0; j < k; j++) out.boxes.push({ y: y + C.gap * (.56 + j * .1), x: sd * (j ? -1 : 1) * ri(34, 70), hp: Math.max(4, Math.round(P2 * (.55 + rng() * .5))), b: pick(bs), v: Math.max(3, Math.round(m.n * .14)) }); }
    }
    out.end = y - C.gap * .42; out.m = m; out.P = power(m.n, m.w, m.r); return out;
  }
  // Сколько людей получает соперник с ворот, которые ты не взял
  const rvGain = (g, n) => { const v = gv(g); return g.t === 'add' ? v : g.t === 'mul' ? g.risk ? 0 : n * (v - 1) * .5 : g.t === 'wpn' ? g.lock > 0 ? 0 : 3 + n * .08 : g.t === 'pal' ? 3 + n * .08 : g.t === 'rate' ? n * v * .004 : 0; };

  // ===== Пулы =====
  const pool = (n, f) => Array.from({ length: n }, f);
  const crew = pool(NCREW, () => ({ x: 0, y: 0, v: 0, ph: 0, born: 0 })), foes = pool(NFOE, () => ({ x: 0, y: 0, ox: 0, oy: 0, k: 0, w: 1, hp: 1, ph: 0, c: null, hurt: 0, slow: 0 })), shots = pool(NSHOT, () => ({ x: 0, y: 0, vx: 0, vy: 0, dmg: 0, life: 0, k: 0, gate: null, back: 0, bud: 0 })), puds = pool(NPUD, () => ({ x: 0, y: 0, t: 0, life: 0, dmg: 0 })), arcs = pool(NARC, () => ({ x0: 0, y0: 0, x1: 0, y1: 0, t: 0 })), parts = pool(NPART, () => ({ k: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, life: 0, s: 1, col: '' })), flo = pool(NFLO, () => ({ s: '', x: 0, y: 0, t: 99, life: 1, h: 20, st: 'w', d: 0 })), beds = pool(NSLEEP, () => ({ x: 0, y: 0, id: 0, t: 999, vx: 0, vy: 0 }));
  const SLOT = pool(NCREW, (_, i) => { const r = 3.7 * Math.sqrt(i), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const GC = 16, GR = 64, head = new Int16Array(GC * GR), nextF = new Int16Array(NFOE), rowHead = new Int16Array(300), rowNext = new Int16Array(NCREW + NFOE + NSLEEP + 64 + NH);
  const sOf = d => F / (F + d), X = (x, s) => 480 + x * PX * s, Y = s => HY + (CY - HY) * s;
  function part(k, x, y, vx, vy, g, life, s = 1, col = '') { const p = parts[S.pi = (S.pi + 1) % NPART]; p.k = k; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.g = g; p.t = 0; p.life = life; p.s = s; p.col = col; }
  function float(s, x, y, h, st, life = 50, delay = 0) { const f = flo[S.fi = (S.fi + 1) % NFLO]; f.s = s; f.x = x; f.y = y; f.h = h; f.st = st; f.t = -delay; f.life = life; }
  const vr = () => { S.vs = S.vs * 16807 % 2147483647; return S.vs / 2147483647; }; // случайность для красоты: логику не трогает
  const quake = n => { S.sh = Math.max(S.sh, n); };
  function snd(k, gap, ...a) { if (S.t - (S.snd[k] || -99) < gap) return; S.snd[k] = S.t; Sound.sfx[k](...a); }

  // Подтяжка: кто сильно обогнал эталон, встречает толпы погуще, кто отстал — чуть пореже. Числа над толпой честные: считаются в момент появления
  const band = P => { const k = power(S.n, S.w, S.r) / P; return k > 1 ? Math.min(8, Math.pow(k, LV[S.lv].band)) : S.inf ? Math.max(.85, Math.pow(k, .3)) : Math.max(.34, Math.pow(k, LV[S.lv].low)); };
  function crowd(x, y, n, o = {}) {
    if (n <= 0) return null; const C = LV[S.lv], big = C.kinds.includes(3) && n > 30, cap = Math.min(o.gate ? 64 : 90, NFOE - S.nf), shown = Math.ceil(Math.min(cap, n)), w = n / shown; if (shown <= 0) return null;
    const q = { x, y, act: false, chase: 1.1, n, wide: 1, ...o, R: 0 }; q.R = 4 * Math.sqrt(shown) * (q.wide > 1 ? 1.3 : 1) + 4; q.y += q.R; let left = n;
    for (let i = 0; i < shown && left > .01; i++) { if (S.nf >= NFOE) break; const e = foes[S.nf++], r = 4 * Math.sqrt(i + .5), a = i * 2.39996; e.k = q.k !== undefined ? q.k : big && i % 9 === 4 ? 3 : C.kinds[Math.floor(rng() * (C.kinds.includes(3) ? 3 : C.kinds.length))]; e.w = Math.min(left, e.k === 3 ? w * 4 : w); left -= e.w; e.hp = e.w; e.ox = Math.cos(a) * r * q.wide; e.oy = Math.sin(a) * r / (q.wide > 1 ? 1.5 : 1); e.x = clamp(q.x + e.ox, -100, 100); e.y = q.y + e.oy; e.ph = Math.floor(rng() * 16); e.c = q; e.hurt = e.slow = 0; }
    if (left > .01) foes[S.nf - 1].hp = foes[S.nf - 1].w += left; S.crowds.push(q); return q;
  }
  function bed(x, y, id, vx) { const b = beds[S.bi = (S.bi + 1) % NSLEEP]; b.x = x; b.y = y; b.id = id; b.t = 0; b.vx = vx; }
  function killFoe(i, coin) { const e = foes[i], d = e.y - S.D, s = sOf(d), x = X(e.x, s), y = Y(s); bed(e.x, e.y, ID['z' + e.k], (vr() - .5) * 1.4); part('puff', x, y - 12 * s, (vr() - .5) * 2, -1, 0, 14, .8 * s); if (coin) { S.coins += e.w * COIN; if (vr() < .3) part('coin', x, y - 16 * s, (vr() - .5) * 5, -5 - vr() * 3, .3, 40, .9); snd('pick', 5, Math.min(12, S.streak++ >> 2)); S.streakT = 40; } const l = foes[--S.nf]; foes[S.nf] = e; foes[i] = l; }
  function hitFoe(i, dmg) { const e = foes[i], u = Math.min(dmg, e.hp); e.hp -= dmg; e.hurt = 3; if (e.hp <= .001) killFoe(i, true); return dmg - u; }
  function lose(n, x, y) { const was = shownOf(S.n); S.n = Math.max(0, S.n - n); S.lossT = 18; S.lossSum += n; S.lostAt = S.D; const now = shownOf(S.n); for (let k = was; k > now && S.nc > 0; k--) { let j = 0, bd = 1e9; for (let i = S.nc > 1 ? 1 : 0; i < S.nc; i++) { const q = crew[i], d = (S.x + q.x - x) * (S.x + q.x - x) + (S.D + q.y - y) * (S.D + q.y - y); if (d < bd) { bd = d; j = i; } } const q = crew[j]; bed(S.x + q.x, S.D + q.y, ID['t' + q.v], (vr() - .5) * 1.6); S.nc--; if (j < S.nc) { const l = crew[S.nc]; crew[S.nc] = q; crew[j] = l; } } }
  function syncCrew() { const to = shownOf(S.n); while (S.nc < to) { const q = crew[S.nc], a = vr() * 6.28, sl = SLOT[S.nc]; q.x = sl[0] * 1.5 + Math.cos(a) * 26; q.y = sl[1] + 14 + Math.sin(a) * 10; q.v = Math.floor(vr() * 3); q.ph = Math.floor(vr() * 16); q.born = 16 + Math.floor(vr() * 10); S.nc++; } if (S.nc > to) S.nc = to; }

  // ===== Начало =====
  function start(L, opts) {
    mus = 'm_run'; if (!atlas) { buildFigures(); buildNums(); buildPics(); } if (!numsOk && Type.ready) buildNums(); L = clamp(L || 1, 1, NLV); buildBg(L); for (const k in S) delete S[k];
    const bonus = Math.min(6, ((opts && opts.friends) || []).length), inf = !!(opts && opts.endless), o = inf ? INF(0) : opts && opts.coop ? DUO : {}, seed0 = rngS, T = track(L, bonus, o);
    Object.assign(S, { past: null, told: {}, lv: L, t: 0, D: 0, sp: LV[L].sp, x: 0, px: 0, tx: 0, n: 5 + bonus, w: 0, gun: 0, r: 1, inf, leg: 0, legD: 0, demo: !!(opts && opts.demo), pal: {}, palT: 0, lull: 0, bub: null, bubQ: null, ban: null, banQ: null, tip: null, tipQ: null, p2: opts && opts.coop ? { x: 0, tx: 0, fire: 0 } : null, nc: 0, nf: 0, ns: 0, pi: 0, fi: 0, bi: 0, vs: 777 + L, sh: 0, snd: {}, coins: 0, paid: 0, low: 0, streak: 0, streakT: 0, lossT: 0, lossSum: 0, lostAt: -1, fire: 0, gunI: 0, crowds: [], boxes: [], rows: [], walls: [], plan: [], T, seq: T.seq.slice(), si: -1, seg: null, segD: 0, segEnd: 0, refN: 5, refP: 10, ri: 0, wi: 0, pli: 0, st: 'run', stT: 0, B: null, rv: null, flag: null, ck: null, fork: null, push: 0, combo: 0, comboT: 0, pts: 0, rankN: 0, passT: 0, tries: 0, menu: null, seed0, opt: o, bonus, old: 0, drag: null, dragX: 0, flash: 0, flashC: '', flashX: null, hop: 0, stars: 0, best: 5 });
    for (const p of puds) p.life = 0; for (const a of arcs) a.t = 0; BO.clearHaz(); if (!inf && !S.demo) S.old = RunLeague.best(L);
    head.fill(-1); for (const p of parts) p.life = 0; for (const f of flo) { f.t = 1; f.life = 0; } for (const b of beds) b.t = 999; for (const q of crew) q.born = 0; syncCrew(); for (let i = 0; i < S.nc; i++) { crew[i].x = SLOT[i][0]; crew[i].y = SLOT[i][1]; }
    nextSeg(); say2(LV[L].name, 90); if (!inf) talk1(BN[L], 210); Mini2.run.over = null;
  }
  const DUO = { hk: 1.15 }; // вдвоём встречных больше
  // Бесконечная дорога: пять рядов, через раз событие или соперник, босс вполсилы, потом следующая местность; с каждым кругом злее
  const INF = leg => ({ hk: .8 + leg * .05 + Math.max(0, leg - 5) * .14, boss: .42, deck: leg < 1 ? ['red', 'people', 'mult', 'rate'] : ALLK, seq: [['act', leg ? '*' : 'first', '*', leg < 4 ? 'choice' : 'barrel', leg % 2 ? '*' : 'pal', '*'], ...(leg % 3 === 1 ? [['mid', ['cooler', 'matr', 'crab', 'portrait'][Math.floor(leg / 3) % 4]]] : []), ...(leg % 3 === 2 ? [['rival'], ['act', '*', 'choice', '*'], ['duel']] : []), ['boss', LV[leg % NLV + 1].seq[LV[leg % NLV + 1].seq.length - 1][1]]] });
  function nextLeg() {
    tune('m_run'); S.leg++; S.lv = S.lv % NLV + 1; buildBg(S.lv); S.B = null; S.rv = null; S.T = track(S.lv, 0, { ...INF(S.leg), m: { n: Math.max(5, Math.pow(S.n, .4) * Math.pow(S.refN, .60)), w: S.w, r: S.r }, pals: S.pal }); Object.assign(S, { seq: S.T.seq.slice(), si: -1, legD: S.D, rows: [], walls: [], plan: [], ri: 0, wi: 0, pli: 0, boxes: [], sp: LV[S.lv].sp + Math.min(.5, S.leg * .05), flash: 16, flashX: null, flashC: '#ffffff' }); nextSeg(); say2(LV[S.lv].name, 100); Sound.sfx.charm();
  }
  // ===== Отрезки =====
  const NEWS = { 1: ['ЗОЛОТЫЕ ВОРОТА', 'Набей число до золота. Несколько подряд — серия'], 4: ['ЗОНТИК', 'Он закрывает число от пуль. Стреляй мимо него'], 5: ['ВОРОТА-РИСК', 'Набей шкалу до конца: удвоят. Не успел: поделят'] };
  function lay(A) { const D = S.D; for (const R of A.rows) { R.y += D; S.rows.push(R); } for (const w of A.walls) { w.y += D; S.walls.push(w); } for (const b of A.boxes) { b.y += D; S.plan.push(b); } S.segEnd = D + A.end; }
  // Музыка: у большого босса своя (LV.song), в остальное время m_run, её заводит MiniScene
  let mus = 'm_run'; const tune = n => { if (mus !== n) { mus = n; Sound.play(n, true); } };
  function nextSeg() {
    const q = S.seg = S.seq[++S.si]; if (!q) return; S.segD = S.D; S.segEnd = S.D + 100; if (q.m) S.refN = q.m.n; if (q.P) S.refP = q.P; S.push = 0;
    if (q.k === 'act') lay(q); else if (q.k === 'mid' || q.k === 'boss') { BO.begin(q.id, q.k === 'mid', q); if (q.k === 'boss') tune(LV[S.lv].song); }
    else if (q.k === 'flag') { S.flag = { y: S.D + 330, up: 0 }; S.segEnd = S.D + 620; if (NEWS[S.lv]) tip(...NEWS[S.lv]); }
    else if (q.k === 'rival') { S.rv = { n: Math.max(6, Math.round(q.n * band(q.P))), x: S.x > 0 ? -66 : 66, d: -120, st: 'side', t: 0, hit: 0, pop: 0, hard: 1, g: null, gd: 0, cyc: 0, sd: S.x > 0 ? -1 : 1, thr: 0, n0: 1 }; S.segEnd = S.D + 560; if (S.told.rv || S.lv > 2 && !S.inf) { say2('СОПЕРНИКИ!', 90, '#ffb45a'); talk1('Опять эти! Дорогу, мы быстрее!', 120); } else tip('СОПЕРНИКИ', 'Забирают ворота, которые ты не взял'); S.told.rv = 1; Sound.sfx.boo(); }
    else if (q.k === 'fork') { S.fork = null; S.rows.push({ y: S.D + 860, P: q.A.P, fork: q, ph: 0, slide: 0, g: [{ t: 'road', v: 0, x0: -100, x1: 0, crowd: 0 }, { t: 'road', v: 1, x0: 0, x1: 100, crowd: 0 }] }); S.segEnd = 1e12; tip('РАЗВИЛКА', 'Где опасно, там оружие и много людей'); }
    else if (q.k === 'duel') duelStart(q);
  }
  // Флажок: отсюда можно начать заново. Запоминаем бригаду, счёт и место; трасса после него строится та же (тот же seed)
  function saveFlag() { S.ck = { si: S.si, n: S.n, w: S.w, gun: S.gun, r: S.r, pal: { ...S.pal }, pts: S.pts, coins: S.coins, refN: S.refN, told: { ...S.told } }; say2('ФЛАЖОК!', 90, '#a8ff7a'); Sound.sfx.key(); Sound.sfx.cheer(.6); E.pts(30); }
  function retry(flag) {
    tune('m_run');
    const k = S.ck, L = S.lv, t = S.tries + 1, o = { ...MiniScene.opts }; if (!flag || !k) { rngS = S.seed0; start(L, o); S.tries = t; return; }
    rngS = S.seed0; start(L, o); Object.assign(S, { tries: t, ck: k, si: k.si, n: Math.max(k.n, Math.round(k.refN * .95)), w: k.w, gun: k.gun, r: k.r, pal: { ...k.pal }, pts: Math.max(0, k.pts - 100), coins: k.coins, told: { ...k.told }, rows: [], walls: [], plan: [], ri: 0, wi: 0, pli: 0, boxes: [], bub: null, tip: null, tipQ: null }); S.rankN = RunLeague.rank(L, score()); syncCrew(); nextSeg(); say2('С ФЛАЖКА!', 90, '#a8ff7a');
  }
  // ===== Соперник: бежит рядом, берёт оставшиеся ворота, потом стенка на стенку =====
  function rvTake(R) { const v = S.rv; let b = null, bv = -1; for (const g of R.g) if (!g.taken) { const q = rvGain(g, v.n); if (q > bv) { bv = q; b = g; } } v.g = b; v.gd = R.y; if (b) b.rv = 1; }
  function duelStart(q) { const v = S.rv; if (!v) { S.segEnd = S.D; return; } v.st = 'ahead'; v.t = 0; v.cyc = 0; v.n = Math.max(5, Math.round(v.n)); v.n0 = v.n; v.hard = Math.max(.2, q.P * band(q.P) * q.sec / Math.sqrt(Math.max(6, q.n) * Math.max(6, v.n))); S.segEnd = 1e12; say2('СТЕНКА НА СТЕНКУ!', 110, '#ffb45a', 92); talk1('У кого больше, тот и прав!', 150); Sound.sfx.rumble(); if (!S.told.duel) { S.told.duel = 1; tip('ЧЬЯ БРИГАДА БОЛЬШЕ', 'Сбей их число, пока не добежали!'); } }
  const RVR = v => 4 * Math.sqrt(Math.min(44, v.n)) + 8;
  function rvLose(v, k) { const was = Math.ceil(v.n); v.n = Math.max(0, v.n - k); v.hit = 4; if (Math.ceil(v.n) < was && vr() < .5) bed(v.x + (vr() - .5) * RVR(v), S.D + v.d, ID['z8'], (vr() - .5) * 2); }
  function duelWin(v) { v.st = 'gone'; v.t = 0; v.n = 0; BO.clearHaz(); const k = Math.max(3, Math.round(S.refN * .12)); S.n += k; syncCrew(); float('+' + k, X(S.x, 1), 300, 60, 'g', 60); E.pts(300); say2('ОНИ ТЕПЕРЬ ЗА НАС!', 110, '#a8ff7a', 92); talk1('Кто проиграл, тот несёт коробки!', 130); Sound.sfx.cheer(1.2); Sound.sfx.stomp(); quake(12); for (let i = 0; i < 9; i++) bed(v.x + (vr() - .5) * 60, S.D + v.d + (vr() - .5) * 30, ID['z8'], (vr() - .5) * 2); }
  function stepRival() {
    const v = S.rv; if (!v) return; v.t++; if (v.hit) v.hit--; if (v.pop) v.pop--;
    if (v.st === 'side') {
      const R = S.rows[S.ri], d = R && !R.fork ? R.y - S.D : 1e9; v.d = near(v.d, -14, 2); if (S.x > 14) v.sd = -1; else if (S.x < -14) v.sd = 1; let tx = v.sd * 68;
      if (v.g) { tx = (v.g.x0 + v.g.x1) / 2; if (v.gd - S.D < v.d) { const g = v.g, k = Math.round(rvGain(g, v.n)); v.g = null; if (k > 0) { v.n += k; v.pop = 16; float('+' + k, X(v.x, 1), 400, 44, 'y', 50); snd('item', 10); } } }
      else if (d < 260) { let b = null, bv = -1; for (const g of R.g) if (!(S.x >= g.x0 && S.x < g.x1)) { const q = rvGain(g, v.n); if (q > bv) { bv = q; b = g; } } if (b) tx = (b.x0 + b.x1) / 2; }
      v.x += clamp(tx - v.x, -3.4, 3.4);
      if (d > 330 && d < 1e8 && v.t - v.thr > 420 && S.seg.k === 'act') { v.thr = v.t; const h = BO.haz('spot', clamp(S.x, -78, 78), 10, { w: 25, warn: 62, act: 16, frac: .09, what: 'cone' }); if (h) { talk1('Эй! Конусами не кидаться!', 100); snd('throw', 5); } }
      return;
    }
    if (v.st === 'ahead') { v.d = near(v.d, 190, 3.4); v.x = near(v.x, 0, 1.6); if (v.d >= 190 && v.t > 90) { v.st = 'fight'; v.t = 0; } return; }
    if (v.st === 'fight') { v.x += clamp(Math.sin(v.t * .024) * 58 - v.x, -2, 2); if (v.t % 96 === 40) { const k = 1 + Math.min(2, v.cyc >> 1); v.cyc++; for (let i = 0; i < k; i++) BO.haz('spot', clamp(S.x + (i ? (i & 1 ? 1 : -1) * 56 : 0), -80, 80), 10, { w: 25, warn: 58 + i * 10, act: 16, frac: .1, what: 'cone' }); snd('throw', 5); } if (v.n <= 0) return duelWin(v); if (v.t > 60 * 11) { v.st = 'charge'; v.t = 0; BO.clearHaz(); say2('БЕГУТ НА НАС!', 80, '#ff8a80', 92); Sound.sfx.rumble(); } return; }
    if (v.st === 'charge') { v.x += clamp(S.x - v.x, -1.5, 1.5); if (v.t > 40) v.d -= 1.5; if (v.n <= 0) return duelWin(v); if (v.d < 3.7 * Math.sqrt(S.nc) + 12) { const k = Math.min(S.n, Math.ceil(v.n)); lose(k, S.x, S.D + 20); S.lossSum = 0; float('-' + k, X(S.x, 1), 330, 60, 'p', 60); quake(16); Sound.sfx.slam(); Sound.sfx.crash2(); if (S.n <= 0) { die(); return; } v.st = 'gone'; v.t = 0; v.n = 0; E.pts(100); say2('УСТОЯЛИ!', 90, '#ffe25a', 92); Sound.sfx.cheer(.8); for (let i = 0; i < 12; i++) bed(S.x + (vr() - .5) * 90, S.D + 30 + vr() * 20, ID['z8'], (vr() - .5) * 2); } return; }
    if (v.t > 110) { S.rv = null; if (S.seg.k === 'duel') nextSeg(); }
  }
  const metres = () => Math.floor(S.D / 10), score = () => Math.round(S.pts + 5 * S.n);
  const MID = { 1: 'Шестая минута. Значит, бесплатно?!', 2: 'Сказали, за углом. Угла нет!', 5: 'Портреты знакомые. Кто этот зануда?' }; // один раз в начале
  // Всё важное висит не меньше секунды и 0,06 с на знак. Новое не сбивает то, что ещё не успели прочесть: ждёт своей очереди
  const least = (...a) => a.reduce((n, s) => n + 3.6 * tr(s).length, 62);
  const talk1 = (s, n = 170, who) => { if (S.demo) return; const q = { s, t: 0, n: Math.max(n, least(s)), who }; if (S.bub && S.bub.t < least(S.bub.s)) { S.bub.n = Math.ceil(least(S.bub.s)); S.bubQ = q; } else S.bub = q; };
  const say2 = (s, n = 80, col = '#ffe25a', y = 46) => { const q = { s, t: 0, n: Math.max(n, least(s)), col, y }; if (S.ban && S.ban.t < least(S.ban.s)) { S.ban.n = Math.ceil(least(S.ban.s)); S.banQ = q; } else S.ban = q; };
  const tip = (a, b) => { if (S.demo) return; const q = { a, b, t: 0, n: Math.ceil(least(a, b)) + 40 }; if (S.tip) S.tipQ = q; else S.tip = q; };
  const E = { S, sOf, X, Y, vr, part, float, quake, snd, crowd, lose, syncCrew, say2, talk1, tip, num, word: (...a) => word(...a), pill: (...a) => pill(...a), fig, ID, ICON, PIC, LOVE, PX, band, R: () => 3.7 * Math.sqrt(S.nc) + 5, atk: () => LV[S.lv].atk * (S.inf ? Math.min(1.8, .8 + S.leg * .06) : 1), C: () => LV[S.lv], die: () => die(), onHurt() { S.hurtN = (S.hurtN || 0) + 1; },
    pts(k) { S.pts += k; }, bonus(k, s) { S.pts += k; if (s) say2(s, 60, '#a8ff7a', 92); }, minus(k) { S.lossSum = 0; float('-' + k, X(S.x, 1) + (S.x > 20 ? -110 : 110), 340, 48, 'p', 50); },
    pop(h, col) { const s = sOf(h.d), x = X(h.x, s), y = Y(s) - 50 * s; snd('pop', 3); for (let i = 0; i < 12; i++) part('bit', x, y, (vr() - .5) * 9, -1 - vr() * 5, .25, 26, 4 + vr() * 5, col); part('puff', x, y, 0, -1, 0, 18, 1.8 * s); },
    beaten(B) { S.flash = 14; S.flashX = null; S.flashC = '#ffffff'; if (B.mid) { E.pts(300); S.coins += 5; say2('ОТДЫХАЙ!', 90, '#a8ff7a', 92); return; } const quick = Math.max(0, Math.round((75 * 60 - B.t0) / 15)); E.pts(600 + (S.inf ? 0 : quick)); S.coins += 10; say2('ДОСТАВЛЕНО!', 150, '#a8ff7a'); for (const q of S.crowds) q.act = false; if (!S.inf) { S.st = 'win'; S.stT = 0; } } };
  const BO = RunBoss(E);

  // ===== Ход =====
  function takeGate(g, row) {
    if (g.t === 'road') { const q = S.seg; g.taken = 1; S.past = { R: row, t: 0 }; S.flashX = [X(g.x0, sOf(6)), X(g.x1, sOf(6))]; S.flash = 7; S.flashC = '#d0b0ff'; S.fork = g.v; S.seq.splice(S.si + 1, 0, g.v ? q.B : q.A); if (S.rv) { S.rv.n += Math.round(q.A.spare * .5); S.rv.pop = 16; } S.segEnd = S.D + 60; say2(g.v ? 'ТИХАЯ ДОРОГА' : 'ОПАСНАЯ ДОРОГА', 100, g.v ? '#a8ff7a' : '#ffb45a'); if (g.v === 0) E.pts(80); Sound.sfx.door(); return; }
    const s = sOf(6), gx = X((g.x0 + g.x1) / 2, s), x = gx, y = Y(s) - 80, was = S.n; g.taken = 1; S.past = { R: row, t: 0 }; S.flashX = [X(g.x0, s), X(g.x1, s)]; /* вспышка только на выбранной половине */ S.hop = 16; let txt = '', st = 'w', good = true; if (g.mask > 0) unmask(g, s);
    if (g.t === 'wpn') { if (g.lock > 0) { say2('ЗАКРЫТО!', 60, '#ff8a80'); Sound.sfx.clank(); good = false; } else if (S.w < 3 || g.gun) { const up = S.w < 3; if (up) S.w++; else S.r = Math.min(3, S.r + .2); S.gun = g.gun || S.w; S.fire = 0; say2(WPN[S.gun].name + '!', 90, '#8af0ff'); Sound.sfx.charm(); quake(5); S.flash = 8; S.flashC = '#a0f0ff'; } else { S.r = Math.min(3, S.r + .2); txt = '+20%'; st = 'y'; Sound.sfx.charm(); } }
    else if (g.t === 'pal') { S.pal[g.who] = 1; S.palT = 0; say2(PALNAME[g.who], 100, '#a8ff7a'); Sound.sfx.charm(); Sound.sfx.cheer(.7); S.flash = 9; S.flashC = '#a8ff7a'; }
    else { const v = gv(g); applyGate(S, g, v); good = g.t === 'mul' ? v >= 1 : v >= 0; if (g.risk) talk1(good ? 'Риск — дело благородное!' : 'Говорили же: риск!'); if (g.joke === 'knee' && !good) talk1('Ох! Колено!'); if (g.joke === 'zero') talk1(v === 0 ? 'Написано же было: не надо!' : v > 1 ? 'Был ноль! Стало двое! Экономика!' : 'Умножили на один. Старались же!'); txt = label(g, v); st = g.t === 'rate' ? (good ? 'y' : 'p') : good ? 'g' : 'p'; if (good) { Sound.sfx.charm(); Sound.sfx.pick(6); } else { Sound.sfx.bad(); quake(5); } S.flash = 7; S.flashC = good ? '#8ad0ff' : '#ff5a5a';
      // Серия: золотые ворота подряд. Каждая добавляет огня (до +20%) и очков; незолотые числа серию рвут, оружие и друзья её не трогают
      if (S.lv > 1 || S.inf || S.si >= LV[1].combo) { if (good && (g.max || g.v >= g.cap)) { S.combo++; S.comboT = 30; E.pts(20 * S.combo); if (S.combo > 1) say2(tr('СЕРИЯ ') + S.combo + '!', 70, '#ffd84a'); if (S.combo > 1) snd('pick', 1, Math.min(12, 4 + S.combo * 2)); } else S.combo = 0; } }
    if (good) E.pts(10);
    if (S.n < was) { const k = was - S.n; S.n = was; lose(k, S.x, S.D + 10); S.lossSum = 0; } else syncCrew(); S.best = Math.max(S.best, S.n);
    if (txt) { float(txt, x, y, 64, st, 62); if (S.n > was) for (let i = 0; i < 9; i++) float('+' + Math.max(1, Math.round((S.n - was) / 9)), x + (vr() - .5) * 260, y + 70 + vr() * 60, 20, 'w', 34, 4 + i * 3); }
    const c0 = good ? ['#8ad8ff', '#ffffff', '#3a8aff'] : ['#ff8a8a', '#ffd0c0', '#ff3a4a']; for (let i = 0; i < 34; i++) part('bit', X(g.x0 + (g.x1 - g.x0) * vr(), s), Y(s) - vr() * 170, (vr() - .5) * 9, -vr() * 6, .35, 34, 3 + vr() * 6, c0[i % 3]); if (good) for (let i = 0; i < 10; i++) part('star', x + (vr() - .5) * 180, y + 70, (vr() - .5) * 8, -3 - vr() * 5, .25, 36);
    const pay = g.crowdQ; if (pay) { pay.act = true; } if (S.n <= 0) die();
  }
  const PALNAME = { vadim: 'ВАДИМ С НАМИ!', kir: 'КИРЮШКА С НАМИ!', ivan: 'ИВАН С НАМИ!', ilia: 'ИЛЮША С НАМИ!' };
  function unmask(g, s) { g.mask = 0; g.pop = 16; const x = X((g.x0 + g.x1) / 2, s), y = Y(s) - 80 * s; quake(5); Sound.sfx.crash2(); Sound.sfx.key(); for (let i = 0; i < 22; i++) part('bit', x, y, (vr() - .5) * 13, -2 - vr() * 8, .4, 40, 4 + vr() * 7, ['#c8702c', '#f0a05a', '#8898b8'][i % 3]); for (let i = 0; i < 8; i++) part('star', x, y, (vr() - .5) * 9, -3 - vr() * 5, .25, 36); }
  const gv = g => g.flip ? (g.neg ? g.nv : g.v) : g.v;
  const label = (g, v) => g.t === 'add' ? (v < 0 ? '-' : '+') + Math.abs(Math.floor(v)) : g.t === 'rate' ? (v < 0 ? '-' : '+') + Math.abs(Math.floor(v)) + '%' : v === 0 ? '×0' : v < .4 ? '÷3' : v < 1 ? '÷2' : v === 1 ? '×1' : v === 1.5 ? '+50%' : '×' + v;
  function hitGate(g, dmg, x, s) {
    if (g.t === 'road' || g.t === 'pal') return; g.hit = 5; dmg *= LOVE.gate[S.gun]; if (g.mask > 0) { g.mask -= dmg; g.pop = Math.max(g.pop || 0, 3); if (g.mask <= 0) unmask(g, s); snd('tick', 6); return; }
    // Каждая прибавленная единица: цифра прыгает, звук выше; на пределе ворота золотые
    const grow = k => { g.pop = Math.min(12, (g.pop || 0) + 5); snd('pick', 4, Math.round(12 * clamp(k, 0, 1))); if (vr() < .35) float('+1', X(g.x0 + (g.x1 - g.x0) * (.25 + vr() * .5), s), Y(s) - 150 * s, Math.max(14, 30 * s), 'g', 22); }, full = () => { if (g.max) return; g.max = 1; g.pop = 18; Sound.sfx.key(); const X0 = X((g.x0 + g.x1) / 2, s), Y0 = Y(s) - 90 * s; for (let i = 0; i < 12; i++) part('star', X0, Y0, (vr() - .5) * 11, -2 - vr() * 6, .25, 34); };
    if (g.t === 'add' || g.t === 'rate') { if (g.v0 === undefined) g.v0 = g.v; const a = Math.floor(gv(g)); g.v = Math.min(g.cap, g.v + dmg / g.hard); if (g.flip) g.nv = Math.min(g.cap, g.nv + dmg / g.hard); const b = Math.floor(gv(g)); if (b !== a) { grow((g.v - g.v0) / Math.max(1, g.cap - g.v0)); if (a < 0 && b >= 0) { Sound.sfx.key(); g.pop = 18; g.turn = 14; quake(2); } } if (g.v >= g.cap) full(); }
    else if (g.risk) { g.en = Math.min(g.hard, (g.en || 0) + dmg); if (g.v < 1) { snd('pick', 6, Math.round(12 * g.en / g.hard)); if (g.en >= g.hard) { g.v = 2; g.turn = 14; Sound.sfx.key(); quake(4); full(); } } }
    else if (g.t === 'mul') { g.en = (g.en || 0) + dmg; if (g.v < g.cap) snd('pick', 6, Math.round(12 * Math.min(1, g.en / g.hard))); if (g.en >= g.hard && g.v < g.cap) { const was = g.v; g.en -= g.hard; g.v = upMul(g.v); g.pop = 18; if (was < 1 && g.v >= 1) g.turn = 14; Sound.sfx.key(); quake(3); if (g.v >= g.cap) full(); } }
    else if (g.lock > 0) { g.lock = Math.max(0, g.lock - dmg); g.pop = 3; if (!g.lock) { g.pop = 14; Sound.sfx.door(); quake(3); } }
    if (vr() < .5) part('bit', x, Y(s) - (20 + vr() * 60) * s, (vr() - .5) * 4, -2, .3, 14, 3, '#ffffff'); snd('tick', 6);
  }
  function openBox(b, s) {
    b.dead = 1; const x = X(b.x, s), y = Y(s) - 40 * s; quake(4); snd('crash2', 6); for (let i = 0; i < 16; i++) part('bit', x, y, (vr() - .5) * 10, -2 - vr() * 7, .4, 36, 4 + vr() * 6, ['#d88a3c', '#ffd08a', '#a05c20'][i % 3]); if (b.b === 'bread') { if (S.B) S.B.bread = b.x || .01; Sound.sfx.key(); return; }
    if (b.b === 'man') { S.n += b.v; syncCrew(); float('+' + b.v, x, y - 20, 40, 'g'); Sound.sfx.item(); } else if (b.b === 'rate') { S.r = Math.min(3, S.r + .1); float('+10%', x, y - 20, 36, 'y'); Sound.sfx.item(); }
    else if (b.b === 'coin') { S.coins += 5; float('+5', x, y - 20, 36, 'y'); Sound.sfx.item(); for (let i = 0; i < 16; i++) part('coin', x, y, (vr() - .5) * 9, -5 - vr() * 7, .35, 50); }
    else { say2('ВСЕМ СПАТЬ!', 60, '#d0b0ff'); boom(b.x, b.y, 130, power(S.n, S.w, S.r) * 1.6 + 12, 1); }
  }
  // Взрыв: каждый в радиусе получает dmg, но всего не больше dmg × 5
  function boom(x, y, R, dmg, big) { const s = sOf(y - S.D); part('boom', X(x, s), Y(s) - 12 * s, 0, 0, 0, big ? 22 : 14, R * PX * s / (big ? 110 : 60)); quake(big ? 12 : 4); snd(big ? 'stomp' : 'slam', 6); let sum = dmg * (big ? 60 : 5); for (let i = S.nf - 1; i >= 0 && sum > 0; i--) { const e = foes[i], a = e.x - x, b = e.y - y; if (a * a + b * b < R * R) { const h = Math.min(e.hp, dmg, sum); sum -= h; hitFoe(i, h); } } }
  const heavy = g => g > 2 && g < 7, SFX = ['pop', 'throw', 'throw', 'slam', 'strum', 'dash', 'fire', 'item'], GAPS = [9, 8, 8, 14, 18, 16, 24, 11]; // тяжёлое стреляет редко, по одному-три снаряда
  const fireK = () => 1 + .05 * Math.min(4, S.combo); // серия добавляет огня
  function shot(x, y, W, spread, dmg) { const b = shots[S.ns++]; b.x = x; b.y = y; b.vx = (rng() - .5) * spread; b.vy = W.v + S.sp; b.dmg = b.bud = dmg; b.life = Math.round(W.range / W.v); b.k = S.gun; b.gate = null; b.back = 0; }
  function shoot2() { // напарник (второй игрок): своя струя, треть силы бригады
    const q = S.p2, W = WPN[S.gun]; q.tx = clamp(q.tx + ((pads[1].held.r ? 1 : 0) - (pads[1].held.l ? 1 : 0)) * 3.4, -92, 92); q.x += clamp((q.tx - q.x) * .3, -5, 5); if (--q.fire > 0 || S.ns >= NSHOT) return; q.fire = Math.max(2, Math.round(W.every * 1.6)); shot(q.x, S.D + 3.7 * Math.sqrt(S.nc) + 30, W, W.spread, power(S.n, S.w, S.r) * .34 * q.fire / 60);
  }
  function shoot() {
    const W = WPN[S.gun]; if (S.n <= 0 || --S.fire > 0) return; const every = W.every / Math.sqrt(S.r); S.fire = Math.max(1, Math.round(every)); const vol = heavy(S.gun) ? 1 + (S.nc > 30) + (S.nc > 90) : Math.min(S.gun === 2 ? 4 : 7, 1 + Math.floor(S.nc / 9)), dmg = power(S.n, S.w, S.r) * fireK() * S.fire / 60 / vol;
    for (let i = 0; i < vol && S.ns < NSHOT; i++) { S.gunI = (S.gunI + 7) % Math.max(1, S.nc); const q = crew[S.gunI]; shot(S.x + q.x * .9, S.D + Math.max(q.y, 0) + 6, W, W.spread * 2, dmg); }
    snd(SFX[S.gun], GAPS[S.gun], ...(S.gun === 4 ? [] : [])); S.muz = 3;
  }
  // Гитара: аккорд перескакивает с одного на соседнего, пока есть сила. Весь путь ищем без новых массивов
  function chain(j, bud) { let cx = foes[j].x, cy = foes[j].y; for (let h = 0; h < 14 && bud > .02 && j >= 0; h++) { const e = foes[j], x = e.x, y = e.y, s = sOf(y - S.D); if (h) { const a = arcs[S.ai = ((S.ai || 0) + 1) % NARC], s0 = sOf(cy - S.D); a.x0 = X(cx, s0); a.y0 = Y(s0) - 16 * s0; a.x1 = X(x, s); a.y1 = Y(s) - 16 * s; a.t = 9; } cx = x; cy = y; bud = hitFoe(j, bud); j = -1; let bd = 36 * 36; for (let i = 0; i < S.nf; i++) { const q = foes[i], d = (q.x - cx) * (q.x - cx) + (q.y - cy) * (q.y - cy); if (q.hp > 0 && d < bd && d > .01) { bd = d; j = i; } } } }
  function puddle(x, y, dmg) { let p = puds[0]; for (const q of puds) if (q.t >= q.life) { p = q; break; } else if (q.t > p.t) p = q; p.x = clamp(x, -92, 92); p.y = y; p.t = 0; p.life = 130; p.dmg = dmg; const s = sOf(y - S.D); for (let i = 0; i < 6; i++) part('drop', X(x, s), Y(s) - 6, (vr() - .5) * 7, -2 - vr() * 3, .35, 18, 4, '#ffb05a'); }
  // Кипяток: кто стоит в луже, тот медленнее и слабеет
  function stepPuds() { for (const p of puds) if (p.t < p.life) { p.t++; if (p.t % 4) continue; let sum = p.dmg * 4 / p.life * 2.6; for (let i = S.nf - 1; i >= 0 && sum > 0; i--) { const e = foes[i], a = e.x - p.x, b = e.y - p.y; if (a * a + b * b < 28 * 28) { e.slow = 14; const h = Math.min(e.hp, sum); sum -= h; hitFoe(i, h); } } } }
  // Поднос долетел и повернул домой: сила восстанавливается на 60%
  function turn(b) { b.back = 1; b.vy = -7.5 + S.sp; b.vx = (S.x - b.x) / 34; b.bud = b.dmg * .6; b.life = 60; }
  const under = (R, x) => R.umb && Math.abs(x - R.ux) < 25;
  function stepShots() {
    for (let i = S.ns - 1; i >= 0; i--) {
      const b = shots[i], y0 = b.y; b.x += b.vx; b.y += b.vy; let dead = --b.life <= 0 || Math.abs(b.x) > 106; if (dead && b.k === 5 && !b.back) { turn(b); dead = false; } if (dead && b.k === 6) puddle(b.x, b.y, b.dmg); if (b.back && b.y < S.D + 8) dead = true; const s = sOf(b.y - S.D), lo = Math.min(y0, b.y), hi = Math.max(y0, b.y);
      if (!b.back) {
        for (let r = S.ri; !dead && r < S.rows.length && r < S.ri + 2; r++) { const R = S.rows[r]; if (R.umb && b.k !== 7 && R.y - 34 >= y0 - 9 && R.y - 34 <= b.y && under(R, b.x)) { R.uh = 5; snd('tick', 8); part('bit', X(b.x, s), Y(s) - 60 * s, (vr() - .5) * 6, -2, .3, 14, 4, '#ff9ac0'); if (b.k === 5) turn(b); else dead = true; break; } if (R.y < y0 - 9 || R.y > b.y || R.fork) continue; for (const g of R.g) if (b.x >= g.x0 && b.x < g.x1) { hitGate(g, b.dmg, X(b.x, s), s); if (b.k === 3) part('boom', X(b.x, s), Y(s) - 50 * s, 0, 0, 0, 10, .5 * s); if (b.k === 5) turn(b); else if (b.k !== 7) dead = true; break; } }
        if (!dead && !b.back) for (const q of S.boxes) if (!q.dead && b.gate !== q && Math.abs(b.x - q.x) < 15 && q.y >= y0 - 6 && q.y <= b.y + 4) { q.hp -= b.dmg * LOVE.boss[b.k]; q.hit = 4; b.gate = q; snd('tick', 6); if (b.k === 3) boom(b.x, b.y, 24, b.dmg * .3); if (q.hp <= 0) openBox(q, s); if (b.k === 5) turn(b); else if (b.k !== 7) dead = true; break; }
        if (!dead && !b.back && BO.hitHaz(b, y0, s)) { if (b.k === 5) turn(b); else dead = true; }
        if (!dead && !b.back && S.B && BO.hit(b, y0, s)) { if (b.k === 5) turn(b); else dead = true; }
        const v = S.rv; if (!dead && !b.back && v && (v.st === 'fight' || v.st === 'charge') && b.y >= S.D + v.d - 8 && y0 <= S.D + v.d + 20 && Math.abs(b.x - v.x) < RVR(v)) { rvLose(v, b.dmg * LOVE.boss[b.k] / v.hard); part('bit', X(b.x, s), Y(s) - (10 + vr() * 30) * s, (vr() - .5) * 6, -2, .3, 14, 4, '#ffd08a'); snd('tick', 5); if (b.k === 3) quake(3); if (b.k === 5) turn(b); else dead = true; }
      }
      if (!dead) { // толпа: клетки сетки вдоль пути пули
        const c0 = clamp(Math.floor((b.x + 112) / 14), 0, GC - 1), r0 = Math.floor((lo - S.D + 80) / 10), r1 = Math.floor((hi - S.D + 80) / 10), rad = b.k === 2 ? 8 : heavy(b.k) ? 7 : 5.5;
        for (let r = r0; r <= r1 && !dead; r++) if (r >= 0 && r < GR) for (let q = Math.max(0, c0 - 1); q <= Math.min(GC - 1, c0 + 1) && !dead; q++) for (let j = head[r * GC + q]; j >= 0; j = nextF[j]) {
          if (j >= S.nf) continue; const e = foes[j]; if (e.hp <= 0 || Math.abs(e.x - b.x) > (e.k === 3 ? rad + 3 : rad) || e.y < lo - 5 || e.y > hi + 5) continue;
          if (b.k === 3) { boom(e.x, e.y, 24, b.dmg * .3); dead = true; break; } if (b.k === 4) { chain(j, b.dmg * LOVE.crowd[4]); dead = true; break; } if (b.k === 6) { puddle(e.x, e.y - 6, b.dmg); dead = true; break; } if (b.k === 2) e.slow = 26; { const u = LOVE.crowd[b.k]; b.bud = hitFoe(j, b.bud * u) / u; } if (b.k === 1 || b.k === 7) part('drop', X(b.x, s), Y(s) - 14 * s, (vr() - .5) * 5, -2 - vr() * 2, .3, 12, 3, b.k === 7 ? '#a8f07a' : '#b0f4ff'); if (b.bud <= .02) { if (b.k === 5 && !b.back) turn(b); else dead = true; break; }
        }
      }
      if (dead) { const l = shots[--S.ns]; shots[S.ns] = b; shots[i] = l; }
    }
  }
  function stepFoes() {
    const R = 3.7 * Math.sqrt(S.nc) + 5; let touch = 0;
    for (const q of S.crowds) { if (q.sw && !q.act) q.x = Math.sin(S.t * q.sv + q.sp0) * q.sw; if (!q.act && !q.gate && q.y - S.D < 430) q.act = true; if (q.act) { q.y -= (q.sp || .62) * (S.pal.ivan ? .5 : 1) * (S.lull > 0 ? 0 : 1); const d = q.y - S.D; if (d > 0) q.x = near(q.x, S.x, q.chase * (q.wide > 1 ? .35 : 1)); } q.n = 0; q.top = -1e9; }
    for (let i = S.nf - 1; i >= 0; i--) {
      const e = foes[i], q = e.c; let d = e.y - S.D; if (d < -52) { const l = foes[--S.nf]; foes[S.nf] = e; foes[i] = l; continue; }
      if (e.hurt) e.hurt--; if (e.slow) e.slow--; const k = e.slow ? .5 : 1; if (q.sw && !q.act) e.x = clamp(q.x + e.ox, -112, 112);
      if (q.act && S.st !== 'win') { const rush = d < 85 && d > -8, tx = rush ? lerp(clamp(q.x + e.ox, -100, 100), S.x + e.ox * .5, clamp((85 - d) / 60, 0, 1)) : clamp(q.x + e.ox, -100, 100); e.x += clamp(tx - e.x, -1.7, 1.7) * k; if (e.slow) e.y += .3; const ty = q.y + e.oy; e.y += clamp(ty - e.y, -1.5, .1) * k; if (rush) e.y -= .5 * k; }
      d = e.y - S.D; const a = e.x - S.x; q.n += e.hp; if (e.y > q.top) { q.top = e.y; }
      if (S.n > 0 && S.st !== 'win' && a * a + d * d < R * R && touch < 7) { touch++; const w = e.hp, ex = e.x, ey = e.y, s = sOf(d); killFoe(i, false); lose(w, ex, ey); part('puff', X(ex, s), Y(s) - 16, (vr() - .5) * 5, -2, 0, 18, 1.2); snd('hurt', 14); quake(3); if (S.n <= 0) return die(); }
    }
    for (let i = S.crowds.length - 1; i >= 0; i--) if (S.crowds[i].n <= 0) { const q = S.crowds[i]; q.gone = 1; S.crowds[i] = S.crowds[S.crowds.length - 1]; S.crowds.pop(); }
    head.fill(-1); for (let i = 0; i < S.nf; i++) { const e = foes[i], r = Math.floor((e.y - S.D + 80) / 10), q = clamp(Math.floor((e.x + 112) / 14), 0, GC - 1); if (r < 0 || r >= GR) continue; nextF[i] = head[r * GC + q]; head[r * GC + q] = i; }
  }
  function stepRoad() {
    const D = S.D, C = LV[S.lv];
    for (let i = S.ri; i < S.rows.length && S.rows[i].y - D < 1500; i++) {
      const R = S.rows[i]; if (!R.on) { R.on = 1; const k = Math.max(1, band(R.P)); for (const g of R.g) g.hard *= k; for (const g of R.g) if (g.flip) g.nv = -Math.round(g.v * g.neg0); } if (!R.pop && R.y - D < 900) { R.pop = 1; for (const g of R.g) if (g.crowd) g.crowdQ = crowd((g.x0 + g.x1) / 2, R.y + 175, Math.round(g.crowd * band(R.P) + (g.t === 'mul' && g.v > 1 ? Math.max(0, S.n - g.n0) * (g.v - 1) * 1.1 : 0)), { gate: 1 }); }
      if (R.umb) { R.ux = 62 * Math.sin(S.t * .03 + R.ph); if (R.uh) R.uh--; }
      if (R.slide) { const q = 42 * Math.sin(S.t * .021 + R.ph); R.g[0].x1 = R.g[1].x0 = q; } for (const g of R.g) { if (g.hit) g.hit--; if (g.pop) g.pop--; if (g.turn) g.turn--; if (g.flip) { const p = (S.t + 20) % (g.flip * 2); const was = g.neg; g.neg = p >= g.flip; g.fk = 1 - (p % g.flip) / g.flip; if (was !== g.neg) g.pop = 10; } }
      if (i === S.ri && R.y - D < 8) { S.ri++; for (const g of R.g) if (S.x >= g.x0 && (S.x < g.x1 || g.x1 >= 99)) { takeGate(g, R); break; } R.out = 1; S.lastRow = R; if (S.rv && S.rv.st === 'side' && !R.fork) rvTake(R); }
    }
    while (S.wi < S.walls.length && S.walls[S.wi].y - D < 900) { const w = S.walls[S.wi++]; crowd(0, w.y, Math.round(w.n * band(w.P)), w.wide ? { wide: 2.1 } : { x: ri(-40, 40) }); }
    while (S.pli < S.plan.length && S.plan[S.pli].y - D < 1300) S.boxes.push({ ...S.plan[S.pli++] });
    for (let i = S.boxes.length - 1; i >= 0; i--) {
      const b = S.boxes[i]; if (b.b === 'bread') { b.y += S.sp * .55; if (b.fall) b.fall--; } if (b.hit) b.hit--; const d = b.y - D;
      if (!b.dead && S.n > 0 && d < 10 && d > -20 && Math.abs(b.x - S.x) < 15 + 3.7 * Math.sqrt(S.nc) * .75) { const k = Math.max(1, Math.min(Math.ceil(b.hp * .3), Math.ceil(S.n * .15))); b.dead = 1; lose(k, b.x, b.y); const s = sOf(d), x = X(b.x, s), y = Y(s) - 40; float('-' + k, x, y - 30, 40, 'p'); quake(9); snd('crash2', 4); for (let j = 0; j < 14; j++) part('bit', x, y, (vr() - .5) * 12, -2 - vr() * 8, .4, 34, 4 + vr() * 6, ['#ff4a4a', '#ffd08a', '#a05c20'][j % 3]); if (S.n <= 0) return die(); }
      if (b.dead || d < -70) { S.boxes[i] = S.boxes[S.boxes.length - 1]; S.boxes.pop(); }
    }
    if (!S.mid && !S.inf && !S.bub && MID[S.lv] && S.ri === 3) { S.mid = 1; talk1(MID[S.lv], 150); }
    if (S.flag) { const f = S.flag; if (!f.up && f.y - D < 6) { f.up = 1; if (!S.demo && !S.inf) saveFlag(); } if (f.up && f.up < 30) f.up++; if (f.y - D < -80) S.flag = null; }
    if (S.B) { const B = S.B; if (B.t0 === undefined) B.t0 = 0; if (B.st === 'fight') B.t0++; if (B.fin) { S.B = null; nextSeg(); } else if (S.inf && !B.mid && B.st === 'dead' && B.t > 100) nextLeg(); } else if (D > S.segEnd && S.seg) nextSeg();
  }
  function die() { if (S.st !== 'run') return; S.n = 0; S.st = 'lost'; S.stT = 0; S.nc = 0; S.push = 0; BO.clearHaz(); Sound.sfx.boo(); bed(S.x, S.D, ID.t0, 0); }
  const starN = () => RunLeague.stars(S.lv, score());
  // Плата за рейс и за каждую звезду падает в тот же счётчик у всех на глазах: сколько на экране, столько и в итоге
  function pay() { const k = S.paid++ ? 15 : 40 + Math.min(3, S.lv) * 20; S.coins += k; float('+' + k, 862, 124, 40, 'y', 44); snd('pick', 1, 6 + S.paid * 2); }
  function end(win, note) {
    if (Mini2.run.over) return; if (S.inf) { Mini2.run.over = { stars: clamp(S.leg, 1, 3), reward: {}, score: metres(), note: tr('Пробег: ') + metres() + tr(' м') }; return; } const st = win ? starN() : 0, charge = {}; while (win && S.paid <= st) pay(); if (st >= 2) charge.helpers = 1; if (st === 3) charge.weapon = S.gun !== 2 && S.w >= 2 ? 'siphon' : 'mop';
    S.stars = st; Mini2.run.over = { stars: st, reward: { rub: Math.round(S.coins), ...(st >= 2 ? { charge } : {}) }, note: note || wonNote() };
  }
  // Друзья бегут рядом и помогают каждый по-своему
  function stepPals() {
    const P = S.pal, t = ++S.palT, R = 3.7 * Math.sqrt(S.nc) + 16;
    if (P.vadim && t % 100 === 40) { const k = Math.max(1, Math.round(S.n * .022)); S.n += k; syncCrew(); float('+' + k, X(S.x - R, 1), 330, 30, 'g', 40); snd('item', 20); }
    if (P.kir && t % 170 === 90 && S.r < 3) { S.r = Math.min(3, S.r + .04); float('+4%', X(S.x + R, 1), 330, 28, 'y', 40); snd('pick', 10, 9); }
    if (P.ivan && t % 14 === 0) part('drop', vr() * 960, 200 + vr() * 200, 9 + vr() * 5, -.4, 0, 30, 4, '#e0f8ff');
    if (P.ilia && t % 300 === 120) { let q = null; for (const k of S.crowds) if (k.act && k.y - S.D > 30 && k.y - S.D < 460 && (!q || k.y < q.y)) q = k; if (q) { S.lull = 40; const s = sOf(q.y - S.D); boom(q.x, q.y, 60, power(S.n, S.w, S.r) * .1 + 2, 1); talk1(['Прикол хотите?', 'Заходит улитка в бар!', 'А вот ещё один!'][Math.floor(t / 300) % 3], 90, 'ilia'); } else S.palT -= 60; }
  }
  // Обогнал друга: его реплика с портретом, но не чаще раза в шесть секунд
  function passes() { if (S.inf || S.demo) return; if (S.passT) S.passT--; const r = RunLeague.rank(S.lv, score()); if (r > S.rankN && !S.passT && !S.bub) { S.rankN = r; S.passT = 360; const F = RunLeague.FR[r - 1]; talk1(F.pass, 120, F.who); snd('charm', 30); } }
  // После победы таблица друзей, после проигрыша выбор: с флажка, сначала или дальше по истории. Поражение дорогу не закрывает
  function toBoard() { if (S.demo) return end(true); while (S.paid <= starN()) pay(); S.st = 'board'; S.stT = 0; S.sc = score(); RunLeague.save(S.lv, S.sc); }
  function openMenu(note) { S.st = 'menu'; S.stT = 0; const nx = RunLeague.next(S.lv, score()); S.menu = { t: 0, sel: S.tries >= 2 && !S.ck ? 1 : 0, note, left: nx ? tr(RunLeague.FR[nx.i].to) + ': ' + nx.left : '', it: [...(S.ck ? [{ k: 'flag', s: 'С ФЛАЖКА', sub: 'минус 100 очков' }] : []), { k: 'again', s: 'СНАЧАЛА', sub: 'та же дорога, счёт с нуля' }, { k: 'go', s: 'ИДЁМ ДАЛЬШЕ', sub: 'история не остановится' }] }; if (S.tries >= 3) S.menu.sel = S.menu.it.length - 1; }
  function choose(i) { const q = S.menu.it[i]; for (const k in hit) hit[k] = 0; if (q.k === 'go') end(false, S.menu.note); else { Sound.sfx.charm(); retry(q.k === 'flag'); } }
  function stepMenu() { const M = S.menu, n = M.it.length; M.t++; if (hit.u || hit.l) { M.sel = (M.sel + n - 1) % n; Sound.sfx.menu(); } if (hit.d || hit.r) { M.sel = (M.sel + 1) % n; Sound.sfx.menu(); } if (M.t > 24 && (M.tap !== undefined || anyOk())) choose(M.tap !== undefined ? M.tap : M.sel); }
  function step() {
    if (S.st === 'menu') return stepMenu(); if (S.st === 'board') { S.t++; if (++S.stT > 40 && anyOk() && S.stT < 96) S.stT = 96; else if (S.stT > 112 && anyOk() || S.stT > 60 * 25) end(true); return; }
    S.t++; S.stT++; const run = S.st === 'run';
    if (run) { const dx = (held.r ? 1 : 0) - (held.l ? 1 : 0); if (dx) S.tx += dx * 2.9; }
    if (S.push && run) S.tx += S.push; S.lim = 97 - Math.min(40, 3.7 * Math.sqrt(S.nc) * .8); S.tx = clamp(S.tx, -S.lim, S.lim); S.x += clamp((S.tx - S.x) * .3, -4.2, 4.2);
    if (S.st === 'win') S.sp *= .975; else if (S.st === 'lost') S.sp *= .93; S.D += S.sp;
    for (let i = 0; i < S.nc; i++) { const q = crew[i], sl = SLOT[i], k = i ? .1 + (i % 7) * .012 : .3; q.x += (sl[0] - q.x) * k - (S.x - S.px) * (i ? .35 + (i % 5) * .05 : 0); q.y += (sl[1] + (i ? 0 : 3.7 * Math.sqrt(S.nc) + 7) - q.y) * k; if (q.born) q.born--; } S.px = S.x;
    if (S.hop) S.hop--; if (S.streakT && !--S.streakT) S.streak = 0; if (S.sh) S.sh = S.sh > .4 ? S.sh * .86 : 0; if (S.flash) S.flash--; if (S.past && ++S.past.t > 40) S.past = null; if (S.muz) S.muz--;
    if (S.lossT && !--S.lossT) { const k = Math.round(S.lossSum); if (k > 0 && S.n > 0) float('-' + k, X(S.x, 1) + (S.x > 20 ? -120 : 120), 350, 38, 'p', 46); S.lossSum = 0; }
    if (run) { shoot(); if (S.p2) shoot2(); stepPals(); } if (S.lull > 0) S.lull--; if (S.bub && ++S.bub.t > S.bub.n) { S.bub = S.bubQ; S.bubQ = null; } if (S.tip && ++S.tip.t > S.tip.n) { S.tip = S.tipQ; S.tipQ = null; } if (S.comboT) S.comboT--; stepPuds(); stepShots(); stepFoes(); if (S.st === 'run') stepRoad(); if (S.st === 'run' || S.B && S.st === 'win') BO.step(); if (S.st === 'run') { stepRival(); passes(); }
    for (const p of parts) if (p.t < p.life) { p.t++; if (p.k === 'coin' && p.t > 22) { const k = (p.t - 22) / Math.max(1, p.life - 22); p.x += (794 - p.x) * k * .35; p.y += (24 - p.y) * k * .35; } else { p.x += p.vx; p.y += p.vy; p.vy += p.g; } }
    for (const f of flo) if (f.t < f.life) { f.t++; if (f.t > 0) f.y -= f.t < 10 ? 2.6 : .8; } for (const b of beds) if (b.t < 200) { b.t++; if (b.t < 16) b.x += b.vx; if (b.t % 24 === 20 && b.t < 70 && vr() < .16) { const s = sOf(b.y - S.D); if (s < 1.25) part('z', X(b.x, s), Y(s) - 20 * s, .5, -1, 0, 34); } }
    if (S.ban && ++S.ban.t > S.ban.n) { S.ban = S.banQ; S.banQ = null; } if (!S.inf && S.lv === 1 && S.t === 100) say2('СТРЕЛЯЙ ПО КРАСНЫМ: ЧИСЛО РАСТЁТ', 180, '#ffffff'); if (S.p2 && S.t === 20 + (S.lv === 1 ? 280 : 80)) say2('НАПАРНИК, СТРЕЛЯЙ ПО ДРУГИМ ВОРОТАМ', 180, '#ff9a80');
    // Остальные правила по одному разу и тогда, когда то самое уже видно на дороге
    if (S.t > 280 && !S.ban && !S.tip && S.rows[S.ri] && S.rows[S.ri].y - S.D < 700 && S.rows[S.ri].y - S.D > 260) { const g = S.rows[S.ri].g, h = S.told; for (const [k, L, f, m, col] of HINTS) if (!h[k] && (S.lv === L || S.inf && L > 1) && g.some(f)) { h[k] = 1; say2(m, 140, col); break; } }
    { const R = S.rows[S.ri], P = S.lastRow, d = R ? R.y - S.D : 1e9; S.low = near(S.low, S.st === 'run' && (S.B && !S.B.nohp || S.rv && S.rv.st !== 'side' || d < 230 || P && S.D - P.y < 70 && !S.bub) ? 1 : 0, .09); }
    if (S.st === 'win' && S.stT >= 50 && (S.stT - 50) % 24 === 0 && S.paid <= starN()) pay();
    if (S.st === 'win') { if (S.stT % 6 === 0 && S.stT < 130) for (let i = 0; i < 5; i++) part('bit', vr() * 960, -10, (vr() - .5) * 3, 3 + vr() * 3, .04, 100, 8 + vr() * 7, ['#ff5a8a', '#ffe25a', '#5ad8ff', '#8af05a'][i % 4]); if (S.stT === 170) toBoard(); } if (S.st === 'lost' && S.stT > 74) { const note = S.w || S.ri < 4 ? FAILS[Math.floor(S.D) % 3] : NOGUN; if (S.inf || S.demo) end(false, note); else openMenu(note); }
  }

  // Итоги: победа у каждого места своя, проигрыш по очереди
  const WINS = [null, 'Доставили! Теперь бы узнать, кому.', 'Принтер сдался. Зажевал сам себя.', 'Змей уснул в три головы. Храпит хором.', 'Третий лежак справа. Там уже полотенце.', 'Лично в руки. Руки были заняты.'];
  const FAILS = ['Прилегли всей бригадой. Асфальт тёплый.', 'Доставка задерживается. Лет на пять.', 'Груз цел. Разбежались только грузчики.'];
  const wonNote = () => { const a = tr(WINS[S.lv]), q = tr('Дошли: ') + Math.ceil(S.n) + '. ' + a; return wrap(q, 34).length > 2 ? a : q; };
  const NOGUN = 'Одними пробками не взять. Бери ворота с оружием!';
  const HINTS = [['w', 1, q => q.t === 'wpn', 'ТУТ ОРУЖИЕ: ОНО БЬЁТ СИЛЬНЕЕ', '#8af0ff'], ['c', 1, q => q.crowd > 0, 'БОЛЬШОЕ ЧИСЛО СТЕРЕГУТ', '#ffffff'], ['g', 2, q => q.gun, 'ВЫБИРАЙ, ЧЕМ СТРЕЛЯТЬ', '#8af0ff'], ['m', 3, q => q.mask > 0, 'РАЗБЕЙ БОЧКУ: ТАМ СЮРПРИЗ', '#d0b0ff'], ['f', 4, q => q.flip, 'ЧИСЛО МИГАЕТ: ЛОВИ МОМЕНТ', '#ffe25a'], ['p', 5, q => q.t === 'pal', 'БЕРИ ДРУГА: ОН ПОБЕЖИТ РЯДОМ', '#a8ff7a']];
  // ===== Рисование =====
  // Какие ворота выбраны, видно до прохода (рамка и стрелка, соседние темнее) и после: выбранные вспыхивают, остальные сереют и падают
  let ga = 1; const picks = g => S.x >= g.x0 && (S.x < g.x1 || g.x1 >= 99);
  function edge(x0, x1, y0, y1, z, col) { c.fillStyle = col; c.fillRect(x0 - z, y0 - z, x1 - x0 + z * 2, z); c.fillRect(x0 - z, y1, x1 - x0 + z * 2, z); c.fillRect(x0 - z, y0, z, y1 - y0); c.fillRect(x1, y0, z, y1 - y0); }
  function drawAim(R, d) {
    const k = clamp((460 - d) / 160, 0, 1); if (k <= 0) return; const s = sOf(d), yb = Math.round(Y(s)), h = Math.round(177 * s);
    for (const g of R.g) if (!picks(g)) { const x0 = Math.round(X(g.x0, s)), x1 = Math.round(X(g.x1, s)); c.fillStyle = `rgba(18,10,36,${.5 * k})`; c.fillRect(x0, yb - h, x1 - x0, h); }
    for (const g of R.g) if (picks(g)) { const x0 = Math.round(X(g.x0, s)), x1 = Math.round(X(g.x1, s)), cx = (x0 + x1) / 2, z = Math.max(2, Math.round(7 * s)), a = Math.round((26 + Math.sin(S.t * .25) * 6) * s), w = Math.round(24 * s), y = yb - h - z - a; c.globalAlpha = k; edge(x0, x1, yb - h, yb, z + 2, INK); edge(x0, x1, yb - h, yb, z, '#ffe25a'); for (const [o, col] of [[3, INK], [0, '#ffe25a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(cx - w - o * 1.6, y - w - o); c.lineTo(cx + w + o * 1.6, y - w - o); c.lineTo(cx, y + o * 1.6); c.fill(); } c.globalAlpha = 1; }
  }
  function drawPast(q) {
    const s = sOf(8), yb = Math.round(Y(s)); for (const g of q.R.g) { const x0 = X(g.x0, s), x1 = X(g.x1, s), cx = (x0 + x1) / 2, h = Math.round(177 * s); c.save(); c.translate(cx, yb);
      if (g.taken) { const k = q.t / 40, z = 1 + .16 * Math.sin(Math.min(1, k * 2.2) * Math.PI / 2); ga = 1 - k * k; c.scale(z, z); c.translate(-cx, -yb); drawGate(g, 0, 8); c.globalAlpha = ga; edge(Math.round(x0), Math.round(x1), yb - h, yb, 9, '#ffe25a'); if (q.t < 9) { c.globalAlpha = .7 * (1 - q.t / 9); c.fillStyle = '#ffffff'; c.fillRect(x0, yb - h, x1 - x0, h); } }
      else if (q.t < 26) { const k = q.t / 26; ga = 1 - k * k; c.scale(1, 1 - k * k); c.translate(-cx, -yb); drawGate(g, 0, 8); c.globalAlpha = ga; c.fillStyle = g.rv ? 'rgba(226,120,20,.62)' : 'rgba(58,52,72,.78)'; c.fillRect(x0, yb - h, x1 - x0, h); }
      ga = 1; c.restore(); }
  }
  function drawGate(g, y, d) {
    const s = sOf(d); let x0 = Math.round(X(g.x0, s)), x1 = Math.round(X(g.x1, s)); const yb = Math.round(Y(s)), h = Math.round(168 * s), w = x1 - x0, pw = Math.max(2, Math.round(9 * s)), v = gv(g), bad = g.t === 'wpn' || g.t === 'pal' ? g.lock > 0 : g.t === 'mul' ? v < 1 : v < 0, C = g.t === 'road' ? g.v ? ['60,180,90', '#7ae08a', '#e8ffe0', '#1e7a3a'] : ['220,120,30', '#ffb04a', '#fff0d0', '#a04a10'] : g.mask > 0 ? ['140,70,230', '#b08aff', '#ecdcff', '#5a2aa8'] : g.t === 'pal' ? ['50,200,90', '#6ae88a', '#e0ffe0', '#1a7a3a'] : g.max && !bad ? ['255,180,30', '#ffd84a', '#fff8d0', '#b8701a'] : bad ? ['255,40,70', '#ff5a6e', '#ffc0c0', '#b0102e'] : g.t === 'wpn' || g.t === 'rate' ? ['30,190,230', '#4ae0ff', '#e0ffff', '#0a78b0'] : ['30,110,255', '#4a9cff', '#c8e8ff', '#1440b8'];
    c.globalAlpha = d > 1100 ? clamp((1500 - d) / 400, 0, 1) : ga; c.fillStyle = `rgba(${C[0]},.22)`; c.fillRect(x0, yb, w, Math.round(26 * s)); // отсвет на дороге
    for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(${C[0]},${.34 + i * .1})`; c.fillRect(x0 + pw, yb - h + Math.round(h * i / 4), w - pw * 2, Math.round(h * (i + 1) / 4) - Math.round(h * i / 4)); }
    if (d < 800) { const q = ((S.t * 2) % 140) / 140; c.fillStyle = 'rgba(255,255,255,.16)'; for (let j = 0; j < 6; j++) { const X0 = x0 + pw + (w - pw * 2) * ((q + j * .035) % 1); c.fillRect(Math.round(X0), yb - h + Math.round(h * (1 - (j + 1) / 6)), Math.round(10 * s), Math.ceil(h / 6)); } }
    if (g.turn) { c.fillStyle = `rgba(255,255,255,${g.turn * .05})`; c.fillRect(x0 + pw, yb - h, w - pw * 2, h); }
    if (g.hit) { c.fillStyle = `rgba(255,255,255,${g.hit * .05})`; c.fillRect(x0 + pw, yb - h, w - pw * 2, h); }
    for (const X0 of [x0, x1 - pw]) { c.fillStyle = C[3]; c.fillRect(X0, yb - h - pw, pw, h + pw); c.fillStyle = C[2]; c.fillRect(X0, yb - h - pw, Math.max(1, pw >> 1), h + pw); } c.fillStyle = C[3]; c.fillRect(x0, yb - h - pw, w, pw * 2); c.fillStyle = C[1]; c.fillRect(x0, yb - h - pw, w, pw); c.fillStyle = C[2]; c.fillRect(x0, yb - h - pw, w, Math.max(1, pw >> 2));
    const cx = (x0 + x1) / 2, pop = 1 + Math.min(18, g.pop || 0) * .026, jy = Math.min(18, g.pop || 0) * 1.1 * s, ic = (k, X0, Y0, z) => { c.imageSmoothingEnabled = true; c.drawImage(k, Math.round(X0 - z / 2), Math.round(Y0 - z / 2), Math.round(z), Math.round(z)); c.imageSmoothingEnabled = false; };
    if (g.mask > 0) { const z = 150 * s, j = g.hit ? (g.hit & 1 ? 3 : -3) * s : 0; c.imageSmoothingEnabled = true; c.drawImage(PIC.barrel, Math.round(cx - z / 2 + j), Math.round(yb - z * 1.02), Math.round(z), Math.round(z * .955)); c.imageSmoothingEnabled = false; num('?', cx + j, yb - z * .6 - jy, 70 * s * pop, 'y'); num('' + Math.ceil(g.mask), cx + j, yb - z * .16, Math.max(9, 40 * s), 'w'); }
    else if (g.t === 'road') { ic(g.v ? ICON.man : ICON['w' + (LV[S.lv].guns[0])], cx - (g.v ? 0 : 34 * s), yb - h * .62, 74 * s); if (!g.v) ic(ICON.man, cx + 38 * s, yb - h * .62, 74 * s); word(g.v ? 'ТИХО' : 'ОПАСНО', cx, yb - h * .86, w * .9, 3.2 * s, '#ffffff'); word(g.v ? 'НО МАЛО' : 'НО МНОГО', cx, yb - h * .2, w * .9, 3.2 * s, '#fff4dc'); }
    else if (g.t === 'pal') { ic(PIC.glow, cx, yb - h * .55, 220 * s); if (s > .2) drawFriend(g.who, { vadim: 2, kir: 2, ivan: 12, ilia: 3 }[g.who], cx, yb - h * .1, 1, .74 * s); word(PALS[g.who], cx, yb - h * .1, w * .92, 3 * s, '#d8ffb0'); }
    else if (g.t === 'wpn') { const up = S.w < 3 || g.gun, k = up ? ICON['w' + (g.gun || S.w + 1)] : ICON.rate; if (g.lock > 0) { ic(k, cx - 34 * s, yb - h * .66, 78 * s); ic(ICON.lock, cx + 40 * s, yb - h * .66, 62 * s); num('' + Math.ceil(g.lock), cx, yb - h * .24, Math.max(9, 44 * s * pop), 'r'); } else { const b = 1 + Math.sin(S.t * .15) * .06; ic(PIC.glow, cx, yb - h * .55, 210 * s); ic(k, cx, yb - h * .57, 112 * s * b); if (!up) num('+20%', cx, yb - h * .16, Math.max(8, 32 * s), 'y'); if (g.gun) word(LOVES[g.gun], cx, yb - h * .12, w * .92, 2.8 * s, '#e0ffff'); } }
    else { const str = label(g, v), hh = Math.min(76 * s, (w - pw * 2) / str.length * 1.02) * pop, jk = g.joke; if (!g.taken) /* у взятых ворот число уже летит вверх */ num(str, cx, yb - h * (jk ? .5 : .43) - jy, Math.max(8, hh), bad ? 'r' : g.t === 'rate' || g.max ? 'y' : 'w'); if (jk) word(jk === 'knee' ? v < 0 ? 'КОЛЕНО' : 'ПРОШЛО!' : v === 0 ? 'НЕ НАДО' : v < 2 ? 'НУ ТАКОЕ' : 'ВОТ ЭТО ДА', cx, yb - h * .2, w * .92, 3 * s, '#fff4dc'); if (!g.risk) ic(g.t === 'rate' ? ICON.rate : ICON.man, cx, yb - h * .8, 46 * s); if (g.t === 'mul' && !g.risk && g.en && g.v < g.cap) { c.fillStyle = INK; c.fillRect(x0 + pw * 2, yb - Math.round(18 * s), w - pw * 4, Math.max(2, Math.round(9 * s))); c.fillStyle = '#ffe25a'; c.fillRect(x0 + pw * 2 + 1, yb - Math.round(18 * s) + 1, Math.round((w - pw * 4 - 2) * Math.min(1, g.en / g.hard)), Math.max(1, Math.round(9 * s) - 2)); } }
    if (g.risk && !g.taken) { const u = Math.min(1, (g.en || 0) / g.hard), x2 = x0 + pw * 2, wb = w - pw * 4, hb = Math.max(4, Math.round(26 * s)), yy = yb - hb - Math.round(10 * s); c.fillStyle = INK; c.fillRect(x2, yy, wb, hb); c.fillStyle = u >= 1 ? '#8af05a' : '#ffb02a'; c.fillRect(x2 + 2, yy + 2, Math.round((wb - 4) * u), hb - 4); word(u >= 1 ? 'УСПЕЛ!' : 'РИСК ×2', cx, yb - h * .8, w * .94, 3.2 * s, u >= 1 ? '#a8ff7a' : '#ffe25a'); }
    if (g.flip) { c.fillStyle = INK; c.fillRect(x0 + pw, yb - h + pw, w - pw * 2, Math.max(3, Math.round(12 * s))); c.fillStyle = g.fk < .3 && S.t & 4 ? '#ffffff' : '#ffe25a'; c.fillRect(x0 + pw + 1, yb - h + pw + 1, Math.round((w - pw * 2 - 2) * g.fk), Math.max(1, Math.round(12 * s) - 2)); }
    c.globalAlpha = 1;
  }
  function drawBox(b) {
    const d = b.y - S.D, s = sOf(d), w = Math.round(88 * s * 1.05), h = Math.round(84 * s * 1.05), x = Math.round(X(b.x, s)), hop = b.fall ? b.fall * b.fall * .5 : 0, y = Math.round(Y(s) - hop); c.fillStyle = 'rgba(20,10,40,.3)'; c.fillRect(x - (w >> 1), Math.round(Y(s)) - Math.round(6 * s), w, Math.round(12 * s));
    c.drawImage(b.b === 'bread' ? RunBig.bit('bread') : b.b === 'coin' || b.b === 'bomb' ? PIC.barrel : PIC.crate, x - (w >> 1) + (b.hit ? (b.hit & 1 ? 2 : -2) : 0), y - h, w, h); if (b.b === 'bread') { num('' + Math.max(1, Math.ceil(b.hp)), x, y - h * .5, Math.max(12, 40 * s), 'w'); return; }
    c.imageSmoothingEnabled = true; const z = 52 * s, k = { man: ICON.man, rate: ICON.rate, coin: ICON.coin, bomb: ICON.bomb }[b.b], by = Math.sin(S.t * .1) * 4 * s; c.drawImage(PIC.glow, Math.round(x - z), Math.round(y - h - z * 1.55 + by), Math.round(z * 2), Math.round(z * 2)); c.drawImage(k, Math.round(x - z / 2), Math.round(y - h - z * 1.05 + by), Math.round(z), Math.round(z)); c.imageSmoothingEnabled = false; num('' + Math.max(1, Math.ceil(b.hp)), x, y - h * .45, Math.max(9, 34 * s), 'w');
  }
  function drawPals() {
    const R = 3.7 * Math.sqrt(S.nc) + 17; let i = 0; for (const k in PALS) if (S.pal[k]) { const sd = i & 1 ? 1 : -1, x = clamp(X(S.x + sd * (R + (i >> 1) * 20), 1), 40, 920), y = 452 - (i >> 1) * 26 - Math.abs(Math.sin((S.t + i * 9) * .2)) * 9; i++; c.fillStyle = 'rgba(20,10,40,.3)'; ell(Math.round(x), 454 - ((i - 1) >> 1) * 26, 26, 7); drawFriend(k, S.st === 'win' ? k === 'kir' ? 30 : 0 : k === 'ilia' && S.lull > 0 ? 3 : 4 + ((S.t >> 3) & 3), x, y, 1, .56); }
    if (S.p2 && S.st !== 'lost') { const d = 3.7 * Math.sqrt(S.nc) + 26, s = sOf(d), x = X(S.p2.x, s), y = Y(s); fig(ID.m0 + (S.t >> 2 & 3) * 3, x, y, 1.1); num('2', x, y - 66, 20, 'p'); }
  }
  // Чужая бригада: рядом бежит спиной к нам, в стенке — лицом
  function drawRival() {
    const v = S.rv, n = Math.min(44, Math.ceil(v.n)), face = v.st !== 'side', fr = S.t >> 2; if (v.st === 'gone') return; const R = 4 * Math.sqrt(n); for (const q of RSL) { if (q.i >= n) continue; const d = v.d + q.y * 1.08, s = sOf(d), x = X(v.x + q.x * 1.08, s), y = Y(s) - (v.pop ? Math.sin(v.pop / 16 * Math.PI) * 14 : 0); if (face) fig((v.hit > 2 ? ID.white : 0) + ID.f00 + 40 + (fr + q.i & 3), x, y, Math.pow(s, .86) * 1.1); else fig(ID['r' + (q.i % 3) + (fr + q.i & 3)], x, y, s); }
    const s = sOf(v.d + (face ? R : 0)), y = Y(s) + (face ? -62 * Math.pow(s, .8) - 16 : 30); pill('' + Math.ceil(v.n), clamp(X(v.x, s), 50, 910), Math.min(512, y), (face ? 44 : 28) * (v.pop ? 1.2 : 1) + (v.hit ? 2 : 0), '#e8761c', 'w');
  }
  const RSL = SLOT.slice(0, 44).map((q, i) => ({ x: q[0], y: q[1], i })).sort((a, b) => b.y - a.y);
  function drawFlag() { const f = S.flag, d = f.y - S.D, s = sOf(d), im = RunBig.bit('flag'), w = 110 * s, h = w * im.height / im.width; c.imageSmoothingEnabled = true; for (const sd of [-1, 1]) c.drawImage(im, Math.round(X(sd * 104, s) - w / 2), Math.round(Y(s) - h - (f.up ? 14 * Math.sin(Math.min(1, f.up / 12) * Math.PI) : 0)), Math.round(w), Math.round(h)); c.imageSmoothingEnabled = false; const y = Y(s), n = 10; for (let i = 0; i < n; i++) { c.fillStyle = i & 1 ? '#ffffff' : '#2a2440'; c.fillRect(Math.round(X(-100 + i * 20, s)), Math.round(y - 5 * s), Math.ceil(20 * PX * s), Math.max(2, Math.round(10 * s))); } }
  function drawUmb(R) { const d = R.y - 34 - S.D; if (d > 1200) return; const s = sOf(d), im = RunBig.bit('umb'), w = 50 * PX * s * 1.12, h = w * im.height / im.width, x = X(R.ux || 0, s) + (R.uh ? (R.uh & 1 ? 2 : -2) : 0); c.imageSmoothingEnabled = true; c.drawImage(im, Math.round(x - w / 2), Math.round(Y(s) - h), Math.round(w), Math.round(h)); c.imageSmoothingEnabled = false; }
  const pill = (str, x, y, h, col, st) => { const w = Math.round(str.length * h * .91 + h * .8), H = Math.round(h * 1.5); x = Math.round(x - w / 2); y = Math.round(y - H / 2); c.fillStyle = INK; c.fillRect(x - 2, y + 2, w + 4, H - 4); c.fillRect(x + 2, y - 2, w - 4, H + 4); c.fillStyle = col; c.fillRect(x, y + 3, w, H - 6); c.fillRect(x + 3, y, w - 6, H); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 3, y + 2, w - 6, 3); num(str, x + w / 2, y + H / 2 + 1, h, st); };
  function drawShots() {
    for (let i = 0; i < S.ns; i++) { const b = shots[i], d = b.y - S.D, s = sOf(d), x = Math.round(X(b.x, s)), y = Math.round(Y(s) - 18 * s); if (b.k === 0) { c.fillStyle = 'rgba(255,226,90,.55)'; c.fillRect(x - 1, y, 3, Math.ceil(26 * s)); c.fillStyle = '#fff6c8'; c.fillRect(x - Math.ceil(3 * s), y - Math.ceil(4 * s), Math.ceil(6 * s) + 1, Math.ceil(9 * s)); } else if (b.k === 1) { c.fillStyle = 'rgba(70,210,255,.7)'; c.fillRect(x - Math.ceil(3 * s), y, Math.ceil(6 * s), Math.ceil(44 * s)); c.fillStyle = '#f0ffff'; c.fillRect(x - 1, y - 2, Math.ceil(3 * s), Math.ceil(30 * s)); }
      else if (b.k === 2) { const z = Math.round((12 + (36 - b.life) * 1.1) * s); c.globalAlpha = Math.min(.9, b.life / 10); c.drawImage(PIC.puff, x - (z >> 1), y - (z >> 1), z, z); c.globalAlpha = 1; } else if (b.k === 4) { const z = Math.round(50 * s); c.drawImage(PIC.note, x - (z >> 1), y - z, z, z); } else if (b.k === 5) { const z = Math.round(46 * s), q = Math.abs(Math.cos(S.t * .35 + i)) * .7 + .3; c.fillStyle = 'rgba(220,235,255,.4)'; c.fillRect(x - 2, b.back ? y - Math.round(34 * s) : y, 4, Math.round(34 * s)); c.drawImage(PIC.tray, x - Math.round(z * q / 2), y - Math.round(z * .35), Math.round(z * q), Math.round(z * .7)); } else if (b.k === 6) { const z = Math.round(46 * s); c.drawImage(PIC.drip, x - (z >> 1), y - z, z, z); }
      else if (b.k === 7) { c.fillStyle = 'rgba(110,220,70,.75)'; c.fillRect(x - Math.ceil(3 * s), y, Math.ceil(7 * s), Math.ceil(56 * s)); c.fillStyle = '#f0ffd0'; c.fillRect(x - 1, y - 2, Math.ceil(3 * s), Math.ceil(40 * s)); } else { const z = Math.round(26 * s); c.fillStyle = 'rgba(255,170,60,.45)'; c.fillRect(x - (z >> 2), y, z >> 1, Math.round(50 * s)); c.fillStyle = '#ffe89a'; c.fillRect(x - (z >> 3), y, z >> 2, Math.round(30 * s)); c.drawImage(PIC.ball, x - (z >> 1), y - (z >> 1), z, z); } }
  }
  function draw() {
    if (!S.T) return; const D = S.D, sx = S.sh ? Math.round((vr() - .5) * S.sh * 2) : 0, sy = S.sh ? Math.round((vr() - .5) * S.sh * 1.6) : 0; c.setTransform(1, 0, 0, 1, sx, sy);
    // Дорога: полосы света и тени едут навстречу
    c.drawImage(bgs[0], 0, 0, 960, HY, 0, 0, 960, HY); const B = 46; { let k0 = Math.floor((D + 2600) / B), yTop = HY; for (let k = k0; k * B > D - 80; k--) { const s = sOf(Math.max(-75, k * B - D)), yb = Math.min(540, Math.round(Y(s))); if (yb > yTop) { c.drawImage(bgs[k & 1], 0, yTop, 960, yb - yTop, 0, yTop, 960, yb - yTop); yTop = yb; } } if (yTop < 540) c.drawImage(bgs[0], 0, yTop, 960, 540 - yTop, 0, yTop, 960, 540 - yTop); }
    c.imageSmoothingEnabled = true; const PG = 118, p0 = Math.floor((D - 60) / PG); for (let k = p0 + 19; k >= p0; k--) { const d = k * PG - D; for (const sd of [-1, 1]) { let i = (k * 5 + (sd > 0 ? 2 : 0) + (k >> 2)) % props.length; const water = S.lv === 4 && sd > 0; if (water) i = k % 4 === 0 ? 4 : k % 4 === 2 ? 5 : 1; else if (S.lv === 4 && i >= 4) i = 3; if (i < 0) i += props.length; const q = props[i]; prop(q.seq ? q.seq[clamp(Math.floor((k * PG - S.legD) / 9000 * q.seq.length), 0, q.seq.length - 1)] : q, sd, d); } } c.imageSmoothingEnabled = false;
    // Белая зебра перед воротами
    for (let i = Math.max(0, S.ri - 1); i < S.rows.length && i < S.ri + 3; i++) { const d = S.rows[i].y - D - 26; if (d > 1300 || d < -90) continue; const a = sOf(Math.max(-75, d)), b = sOf(d + 20), ya = Y(a), yb = Y(b); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); for (let k = -5; k < 5; k++) { const u = k * 20 + 4; c.moveTo(X(u, a), ya); c.lineTo(X(u + 12, a), ya); c.lineTo(X(u + 12, b), yb); c.lineTo(X(u, b), yb); } c.fill(); }
    // Лужи, полосы ударов и тени лежат на дороге под всеми
    for (const p of puds) if (p.t < p.life) { const d = p.y - D; if (d < -60 || d > 700) continue; const s = sOf(d), k = Math.min(1, p.t / 8, (p.life - p.t) / 20), r = 26 * PX * s * k; c.fillStyle = 'rgba(200,70,20,.5)'; ell(X(p.x, s), Y(s), r, r * .36); c.fillStyle = 'rgba(255,170,70,.75)'; ell(X(p.x, s), Y(s), r * .8, r * .28); c.fillStyle = '#fff0c0'; for (let i = 0; i < 3; i++) { const q = (S.t * .05 + i * .37 + p.x) % 1; ell(X(p.x, s) + (i - 1) * r * .45, Y(s) - Math.abs(q) * 14 * s, 5 * s, 4 * s); } }
    BO.ground();
    // Порядок по глубине: корзины по строкам экрана
    rowHead.fill(-1); const put = (id, y) => { const r = clamp(y >> 1, 0, 299); rowNext[id] = rowHead[r]; rowHead[r] = id; }, oF = NCREW, oB = NCREW + NFOE, oO = oB + NSLEEP;
    for (let i = 0; i < S.nc; i++) put(i, Y(sOf(crew[i].y))); for (let i = 0; i < S.nf; i++) { const d = foes[i].y - D; if (d < 1000 && d > -75) put(oF + i, Y(sOf(d))); } for (let i = 0; i < NSLEEP; i++) { const d = beds[i].y - D; if (beds[i].t < 200 && d > -70 && d < 1000) put(oB + i, Y(sOf(d))); }
    let nr = 0; for (let i = S.ri; i < S.rows.length && nr < 3; i++, nr++) { const d = S.rows[i].y - D; if (d < 1500 && d > -60) put(oO + nr, Y(sOf(d))); } for (let i = 0; i < S.boxes.length && i < 40; i++) { const d = S.boxes[i].y - D; if (d > -70) put(oO + 8 + i, Y(sOf(d))); } if (S.B && S.B.d > -70) put(oO + 60, Y(sOf(S.B.d))); if (S.flag) put(oO + 61, Y(sOf(S.flag.y - D))); if (S.rv && S.rv.st !== 'gone') put(oO + 63, Y(sOf(S.rv.d))); BO.items(put, oO + 64); if (S.past) put(oO + 7, Y(sOf(3.7 * Math.sqrt(S.nc) + 9)));
    const fr = S.t >> 2, hop = S.hop ? Math.sin(S.hop / 16 * Math.PI) * 16 : 0, party = S.st === 'win' && S.stT > 30;
    for (let r = 0; r < 300; r++) for (let id = rowHead[r]; id >= 0; id = rowNext[id]) {
      if (id < oF) { const q = crew[id], s = sOf(q.y), y = Y(s) - hop - (q.born ? Math.sin(Math.min(1, q.born / 16) * Math.PI) * 26 : 0) - (party ? Math.abs(Math.sin((S.t + q.ph * 5) * .16)) * 16 : 0), f = fr + q.ph & 3; if (id === 0) fig(ID[(party ? 'u' : 'n') + f], X(S.x + q.x, s), y, s * 1.16); else fig(ID.c000 + S.gun * 12 + q.v * 4 + f, X(S.x + q.x, s), y, s); }
      else if (id < oB) { const e = foes[id - oF], d = e.y - D, s = sOf(d), z = Math.pow(s, .86), i = ID.f00 + e.k * 5 + (fr + e.ph & 3); fig(e.hurt > 1 ? i + ID.white : i, X(e.x, s), Y(s) - (e.c.act ? 0 : Math.abs(Math.sin((S.t + e.ph * 9) * .12)) * 5 * s), z); }
      else if (id < oO) { const b = beds[id - oB], s = sOf(b.y - D), k = b.t < 16 ? Math.sin(b.t / 16 * Math.PI) * 30 * s : 0; if (b.t < 170 || b.t & 2) fig(b.id, X(b.x, s), Y(s) - k, Math.pow(s, .86)); }
      else if (id === oO + 7) drawPast(S.past); else if (id < oO + 8) { const R = S.rows[S.ri + id - oO]; for (const g of R.g) drawGate(g, R.y, R.y - D); if (id === oO) drawAim(R, R.y - D); if (R.umb) drawUmb(R); } else if (id === oO + 60) BO.drawActor(); else if (id === oO + 61) drawFlag(); else if (id === oO + 63) drawRival(); else if (id >= oO + 64) BO.drawItem(id - oO - 64); else drawBox(S.boxes[id - oO - 8]);
    }
    drawPals(); BO.over(); drawShots(); for (const a of arcs) if (a.t) { a.t--; c.strokeStyle = a.t > 5 ? '#ffffff' : '#ffe25a'; c.globalAlpha = a.t / 9; c.lineWidth = 4; const mx = (a.x0 + a.x1) / 2 + (vr() - .5) * 18, my = (a.y0 + a.y1) / 2 - 12; c.beginPath(); c.moveTo(a.x0, a.y0); c.lineTo(mx, my); c.lineTo(a.x1, a.y1); c.stroke(); c.globalAlpha = 1; } if (S.muz && S.nc) { const y = Y(sOf(3.7 * Math.sqrt(S.nc) * .8)) - 26; c.globalAlpha = .55; c.drawImage(PIC.glow, Math.round(X(S.x, 1) - 60), Math.round(y - 20), 120, 40); c.globalAlpha = 1; }
    for (const q of S.crowds) if (q.n > .4) { const d = q.y - D; if (d > 1000 || d < -40) continue; const s = sOf(Math.max(-20, q.top - D)); pill('' + Math.ceil(q.n), X(clamp(q.x, -80, 80), s), Y(s) - 48 * Math.pow(s, .8) - 12, Math.max(13, 34 * s), '#e0203e', 'w'); }
    for (const p of parts) if (p.t < p.life) { const k = p.t / p.life; if (p.k === 'bit' || p.k === 'drop') { c.fillStyle = p.col; const z = Math.max(1, Math.round(p.s * (1 - k * .6))); c.fillRect(Math.round(p.x), Math.round(p.y), z, z); } else if (p.k === 'puff') { const z = Math.round(28 * p.s * (.5 + k)); c.globalAlpha = 1 - k; c.drawImage(PIC.puff, Math.round(p.x - z / 2), Math.round(p.y - z / 2), z, z); c.globalAlpha = 1; } else if (p.k === 'boom') { const z = Math.round(128 * p.s * (.4 + .75 * Math.sqrt(k))); c.globalAlpha = Math.min(1, (1 - k) * 1.8); c.drawImage(PIC.boom, Math.round(p.x - z / 2), Math.round(p.y - z / 2), z, z); c.globalAlpha = 1; } else if (p.k === 'coin') c.drawImage(PIC.coin[(p.t >> 2) & 3], Math.round(p.x - 9), Math.round(p.y - 9)); else c.drawImage(p.k === 'z' ? PIC.z : PIC.star, Math.round(p.x - 8), Math.round(p.y - 8)); }
    if (S.nc) { const pulse = S.hop ? 1 + S.hop * .02 : S.lossT ? 1.08 : 1, R = 3.7 * Math.sqrt(S.nc), k = S.low * S.low * (3 - 2 * S.low), yy = lerp(Y(sOf(R + 9)) - 84 - hop, Math.min(S.bub ? 448 : 510, Y(sOf(-R * .8 - 8)) + 34), k); /* у ворот число бригады съезжает под ноги: не закрывает числа ворот и прибавку */ pill('' + Math.ceil(S.n), X(S.x, 1), yy, 34 * pulse, S.lossT ? '#e8506a' : '#2468e8', 'w'); }
    for (const f of flo) if (f.t > 0 && f.t < f.life) { const k = f.t / f.life; c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; num(f.s, f.x, f.y, f.h * (f.t < 7 ? .5 + f.t * .1 : 1.2 - Math.min(.2, (f.t - 7) * .03)), f.st); c.globalAlpha = 1; }
    c.setTransform(1, 0, 0, 1, 0, 0); if (S.flash) { c.globalAlpha = S.flash * .035; c.fillStyle = S.flashC; if (S.flashX) c.fillRect(S.flashX[0], 0, S.flashX[1] - S.flashX[0], 540); else c.fillRect(0, 0, 960, 540); c.globalAlpha = 1; } if (S.lossT) { c.fillStyle = `rgba(255,30,60,${S.lossT * .012})`; c.fillRect(0, 0, 26, 540); c.fillRect(934, 0, 26, 540); }
    hud();
  }
  function hud() {
    // Слева оружие, темп и серия, посередине путь по отрезкам или силы противника, справа очки, звёзды и кого догоняем
    if (S.st === 'board') { c.setTransform(2, 0, 0, 2, 0, 0); RunLeague.board(S.stT, S.lv, S.sc, S.old); return; } if (S.st === 'menu') { c.setTransform(2, 0, 0, 2, 0, 0); RunLeague.menu(S.menu, S.menu.note, S.menu.left); return; }
    const box = (x, y, w, h) => { c.fillStyle = 'rgba(20,14,48,.72)'; c.fillRect(x + 3, y, w - 6, h); c.fillRect(x, y + 3, w, h - 6); }, wn = tr(WPN[S.gun].name), nx = S.inf ? null : RunLeague.next(S.lv, score()), goal = S.inf ? '' : nx ? tr(RunLeague.FR[nx.i].to) + ' ' + nx.left : tr('ВСЕХ ОБОГНАЛ!'), gw = Math.max(150, Type.width(c, goal, 1.25) * 2 + 24); box(10, 8, 62 + wn.length * 16, 50); box(950 - gw, 8, gw, S.inf ? 32 : 80);
    c.imageSmoothingEnabled = true; c.drawImage(ICON['w' + S.gun], 14, 11, 44, 44); c.drawImage(ICON.rate, 62, 34, 20, 20); if (!S.inf) c.drawImage(ICON.coin, 958 - gw, 60, 22, 22); c.imageSmoothingEnabled = false;
    c.setTransform(2, 0, 0, 2, 0, 0); text(c, WPN[S.gun].name, 32, 7, '#ffffff', { shadow: INK }); text(c, Math.round(S.r * 100) + '%', 43, 18, '#ffe25a', { shadow: INK });
    if (S.combo > 1) { const z = S.comboT ? 1.3 + S.comboT * .02 : 1.3; text(c, tr('СЕРИЯ ') + S.combo, 8, 32, '#ffd84a', { scale: z, line: INK }); }
    if (S.inf) text(c, metres() + tr(' м'), 470, 8, '#ffffff', { align: 'right', shadow: INK }); else { const st = starN(), sc = score(); for (let i = 0; i < 3; i++) text(c, '★', 479 - gw / 2 + i * 10, 7, i < st ? '#ffe25a' : '#5a5480', { shadow: INK }); text(c, '' + sc, 470, 7, '#ffffff', { align: 'right', shadow: INK }); text(c, goal, 470, 18, nx ? '#ffc8dc' : '#a8ff7a', { align: 'right', scale: 1.25 }); text(c, '' + Math.round(S.coins), 470, 31, '#ffe25a', { align: 'right', shadow: INK }); }
    const B = S.B, V = S.rv; if (B && B.st !== 'come' && !B.nohp) { const F = BO.FOES[B.id]; bar(166, 16, 150, 9, B.hp / B.max, B.hp < B.max * .34 ? '#ff9a2a' : '#ff3a56'); if (!B.mid) for (const k of [.33, .66]) { c.fillStyle = '#fff4dc'; c.fillRect(166 + Math.round(150 * k), 16, 1, 9); } text(c, F.name, 241, 4, '#ffffff', { align: 'center', shadow: INK }); }
    else if (V && V.st !== 'side' && V.st !== 'gone') { const k = S.n / Math.max(1, S.n + V.n); bar(166, 16, 150, 9, k, '#3a8cff', '#e8761c'); text(c, tr('МЫ ') + Math.ceil(S.n), 164, 4, '#a8d0ff', { shadow: INK }); text(c, Math.ceil(V.n) + tr(' ОНИ'), 318, 4, '#ffc08a', { align: 'right', shadow: INK }); }
    else { const Q = S.seq, n = Q.length, w = 150 / n; for (let i = 0; i < n; i++) { const x = 166 + i * w, q = Q[i], k = i < S.si ? 1 : i > S.si ? 0 : q.k === 'act' ? (S.D - S.segD) / (S.segEnd - S.segD) : .5; c.fillStyle = INK; c.fillRect(x, 10, w - 1, 8); c.fillStyle = '#4a4480'; c.fillRect(x + 1, 11, w - 3, 6); c.fillStyle = q.k === 'boss' || q.k === 'mid' ? '#ff5a76' : q.k === 'duel' || q.k === 'rival' ? '#ffa04a' : '#5ad8ff'; if (k > 0) c.fillRect(x + 1, 11, (w - 3) * clamp(k, 0, 1), 6); if (q.k === 'flag') { c.fillStyle = '#ffffff'; c.fillRect(x + w / 2 - 1, 6, 1, 12); c.fillStyle = '#8af05a'; c.fillRect(x + w / 2, 6, 5, 4); } } if (!S.inf) { const id = Q[n - 1].id, im = bossIcon(id); c.imageSmoothingEnabled = true; const m = Math.max(im.width, im.height), z = 24; c.drawImage(im, 318, 2, im.width / m * z, im.height / m * z); if (id === 'lift') { const A = RunBig.get(id), q = z / m; c.drawImage(A.doorL, 318 + 44 * q, 2 + 80 * q, 136 * q, 224 * q); c.drawImage(A.doorR, 318 + 180 * q, 2 + 80 * q, 136 * q, 224 * q); } c.imageSmoothingEnabled = false; } }
    if (S.tip && (S.B || S.rv && S.rv.st !== 'side')) { // в бою подсказка стоит на обочине: противника и дорогу не закрывает
      const q = S.tip, a = Math.min(1, q.t / 8, (q.n - q.t) / 8), A = wrap(q.a, 13), l = wrap(q.b, 17), h = A.length * 15 + l.length * 14 + 14, w = Math.max(...A.map(k => Type.width(c, k, 1.6)), ...l.map(k => Type.width(c, k, 1.35))) + 14; c.globalAlpha = Math.max(0, a) * .94; c.fillStyle = '#1c1440'; c.fillRect(4, 44, w, h); c.fillStyle = '#ffd84a'; c.fillRect(4, 44, 3, h); c.globalAlpha = Math.max(0, a); A.forEach((k, i) => text(c, k, 12, 49 + i * 15, '#ffd84a', { scale: 1.6 })); l.forEach((k, i) => text(c, k, 12, 53 + A.length * 15 + i * 14, '#ffffff', { scale: 1.35 })); c.globalAlpha = 1; }
    else if (S.tip) { const q = S.tip, a = Math.min(1, q.t / 8, (q.n - q.t) / 8), L = tr(q.b).length, l = wrap(q.b, Math.ceil(L / Math.ceil(L / 34)) + 5), w = Math.max(Type.width(c, tr(q.a), 2.4), ...l.map(k => Type.width(c, k, 1.7))) + 28, h = 30 + l.length * 17, y = 34; c.globalAlpha = Math.max(0, a) * .92; c.fillStyle = '#1c1440'; c.fillRect(240 - w / 2, y, w, h); c.fillStyle = '#ffd84a'; c.fillRect(240 - w / 2, y, w, 2); c.fillRect(240 - w / 2, y + h - 2, w, 2); c.globalAlpha = Math.max(0, a); text(c, q.a, 240, y + 6, '#ffd84a', { align: 'center', scale: 2.4, line: INK }); l.forEach((k, i) => text(c, k, 240, y + 27 + i * 17, '#ffffff', { align: 'center', scale: 1.7 })); c.globalAlpha = 1; }
    if (S.ban) { const b = S.ban, s = tr(b.s), big = s.length > 18 ? 1.8 : b.y === 92 && (S.B || S.rv) && !(S.B && S.B.st === 'come') ? 2.1 : 3, w = Type.width(c, s, big), k = b.t < 8 ? (8 - b.t) * 6 : b.t > b.n - 8 ? (b.n - 8 - b.t) * 6 : 0; if (big < 2) { c.fillStyle = 'rgba(20,14,48,.78)'; c.fillRect(240 - w / 2 - 9, (tipUp() ? Math.max(b.y, 104) : b.y) - 4, w + 18, 22); } text(c, b.s, 240 + k, tipUp() ? Math.max(b.y, 104) : b.y, b.col, { align: 'center', scale: big, line: INK }); }
    if (S.bub) { // реплика внизу, под бригадой: числа на воротах не закрывает
      const b = S.bub, q = tr(b.s), one = Type.width(c, q, 1.6) < 380, l = one ? [q] : wrap(b.s, Math.ceil(q.length / 2) + 5), w = Math.max(...l.map(k => Type.width(c, k, 1.6))) + 48, h = l.length * 16 + 10, x = Math.round(240 - w / 2), y = 266 - h, a = Math.min(1, b.t / 8, (b.n - b.t) / 8), z = Math.min(34, h + 4) / 48; c.globalAlpha = Math.max(0, a); c.fillStyle = 'rgba(20,14,48,.86)'; c.fillRect(x, y, w, h); c.fillStyle = '#ffd84a'; c.fillRect(x, y, w, 1);
      c.save(); c.beginPath(); c.rect(x, y - 10, 38, h + 10); c.clip(); c.translate(x + 2, y + h - 48 * z); c.scale(z, z); (PORTRAIT[b.who || 'nik'] || PORTRAIT.nik)(0, 0, S.t); c.restore(); l.forEach((k, i) => text(c, k, x + 42, y + 6 + i * 16, '#fff4dc', { scale: 1.6 })); c.globalAlpha = 1; }
  }
  const tipUp = () => S.tip && !S.B && !(S.rv && S.rv.st !== 'side'); // подсказка наверху: баннер уступает ей место
  const bossIcon = id => { const A = RunBig.get(id); return A.head || A.idle1 || A.frame || A.sit0 || A.idle0; };
  // Палец: тянем бригаду, а не прыгаем под палец
  function touch(x, y, id, ph) { if (S.st === 'menu') { if (ph === 'down') { const i = RunLeague.hitMenu(S.menu, x, y); if (i >= 0) { S.menu.sel = i; if (S.menu.t > 24) S.menu.tap = i; } } return; } if (S.st === 'board') { if (ph === 'down') hit.ok = 1; return; } if (ph === 'down') { S.drag = id; S.dragX = x; } else if (S.drag === id) { if (ph === 'move') { S.tx = clamp(S.tx + (x - S.dragX) * .78, -S.lim, S.lim); S.dragX = x; } else S.drag = null; } }

  Mini2.run = { max: NLV, prize: 'Награда: рубли, 2★ подмога в бой, 3★ ещё и оружие', name: 'ДОСТАВКА ЛЮБОЙ ЦЕНОЙ', rules1: ['{l} {r} или палец: веди бригаду в ворота. Огонь идёт сам.', 'Бери оружие! А большое число часто стерегут.'], rules: ['{l} {r} или палец: веди бригаду в нужные ворота. Огонь идёт сам.', 'Стреляй по воротам, и число растёт. Но толпу тогда никто не держит!', 'Большое число часто стерегут. Оружие и темп тоже решают.'], music: 'm_run', bg: '#1c3a7a', over: null, start, step, draw, touch, S, foes, crew, power, track, foresee, gv, spawn: crowd, LV, TIER, WPN, reach, LOVE, metres, score, starN, BO, INF, nextSeg, puds, sync: syncCrew };
  addTR(`ДОСТАВКА ЛЮБОЙ ЦЕНОЙ|ANY-COST DELIVERY|ENTREGA SIN FRENO
{l} {r} или палец: веди бригаду в нужные ворота. Огонь идёт сам.|{l} {r} or drag: steer the crew into the right gate. They fire on their own.|{l} {r} o el dedo: lleva la cuadrilla a la puerta buena. Disparan solos.
Стреляй по воротам, и число растёт. Но толпу тогда никто не держит!|Shoot a gate and its number grows. But then nobody holds back the crowd!|Dispara a la puerta y su número crece. ¡Pero nadie frena a la multitud!
Большое число часто стерегут. Оружие и темп тоже решают.|Big numbers are often guarded. Weapons and fire rate matter too.|Los números grandes suelen tener guardia. Armas y cadencia también cuentan.
ГОРОД|CITY|CIUDAD
ОФИС|OFFICE|OFICINA
МУРОМ|MUROM|MÚROM
БАРСЕЛОНА|BARCELONA|BARCELONA
БАШНЯ|THE TOWER|LA TORRE
Шестая минута. Значит, бесплатно?!|Minute six. So it's free now?!|Minuto seis. ¿¡Entonces es gratis!?
Сказали, за углом. Угла нет!|They said round the corner. No corner!|Dijeron a la vuelta. ¡No hay vuelta!
Портреты знакомые. Кто этот зануда?|Familiar portraits. Who's this bore?|Me suenan los retratos. ¿Quién es ese pelma?
Доставка за пять минут! Кому, разберёмся по дороге!|Delivery in five minutes! To whom, we'll work out on the way!|¡Entrega en cinco minutos! ¡A quién, ya lo veremos!
Пропуск?! Мы не люди! Мы доставка!|A pass?! We're not people! We're delivery!|¿Pase? ¡No somos personas! ¡Somos reparto!
Сороковой?! Оставим внизу и позвоним!|Fortieth?! We'll leave it downstairs and ring!|¿¡El cuarenta!? ¡Lo dejamos abajo y llamamos!
БЕЗ ПРОПУСКА|NO PASS|SIN PASE
Новое: два оружия. Бери одно|New: two weapons. Take one|Nuevo: dos armas. Coge una
ЛИЧНО В РУКИ|BY HAND|EN MANO
Новое: в воротах друзья. Бери одного|New: friends in the gates. Take one|Nuevo: amigos en las puertas. Elige uno
Адрес: море, третий лежак справа!|Address: the sea, third lounger on the right!|Dirección: el mar, tercera tumbona a la derecha.
Мы без записи! Зато нас много!|No appointment! But lots of us!|¡Sin cita! ¡Pero somos muchos!
ПО ЦИФРАМ|VS NUMBERS|A NÚMEROS
ПО ТОЛПЕ|VS CROWDS|A MULTITUD
ПО БОССУ|VS BOSS|AL JEFE
ПО ЦЕПОЧКЕ|CHAINS|EN CADENA
ТУДА-СЮДА|THERE AND BACK|IDA Y VUELTA
ЛУЖЕЙ|PUDDLES|CHARCOS
НАСКВОЗЬ|GOES THROUGH|ATRAVIESA
ГИТАРА|GUITAR|GUITARRA
ГИТАРА!|GUITAR!|¡GUITARRA!
ПОДНОС|TRAY|BANDEJA
ПОДНОС!|TRAY!|¡BANDEJA!
КИПЯТИЛЬНИК|WATER HEATER|HERVIDOR
КИПЯТИЛЬНИК!|WATER HEATER!|¡HERVIDOR!
РАССОЛ|PICKLE JUICE|SALMUERA
РАССОЛ!|PICKLE JUICE!|¡SALMUERA!
ЗОЛОТЫЕ ВОРОТА|GOLDEN GATES|PUERTAS DE ORO
Набей число до золота. Несколько подряд — серия|Pump a number to gold. Several in a row make a streak|Sube el número hasta el oro. Varias seguidas: racha
СЕРИЯ |STREAK |RACHA 
ЗОНТИК|PARASOL|SOMBRILLA
Он закрывает число от пуль. Стреляй мимо него|It shields the number. Shoot past it|Tapa el número. Dispara por el lado
ВОРОТА-РИСК|RISK GATE|PUERTA DE RIESGO
Набей шкалу до конца: удвоят. Не успел: поделят|Fill the bar: doubled. Too slow: halved|Llena la barra: el doble. Si no, la mitad
РИСК ×2|RISK ×2|RIESGO ×2
УСПЕЛ!|DONE!|¡LISTO!
Риск — дело благородное!|Fortune favours the bold!|¡Quien no arriesga, no gana!
Говорили же: риск!|They did say: risk!|¡Ya avisaban: riesgo!
СОПЕРНИКИ|RIVALS|RIVALES
СОПЕРНИКИ!|RIVALS!|¡RIVALES!
Забирают ворота, которые ты не взял|They take the gates you leave|Se quedan las puertas que tú dejas
Опять эти! Дорогу, мы быстрее!|Them again! Make way, we're faster!|¡Otra vez esos! ¡Paso, somos más rápidos!
Эй! Конусами не кидаться!|Hey! No throwing cones!|¡Eh! ¡No tiréis conos!
СТЕНКА НА СТЕНКУ!|CREW AGAINST CREW!|¡CUADRILLA CONTRA CUADRILLA!
У кого больше, тот и прав!|Whoever has more is right!|¡Quien tiene más, tiene razón!
ЧЬЯ БРИГАДА БОЛЬШЕ|WHOSE CREW IS BIGGER|QUIÉN TIENE MÁS GENTE
Сбей их число, пока не добежали!|Shoot their number down before they reach you!|¡Baja su número antes de que lleguen!
ОНИ ТЕПЕРЬ ЗА НАС!|THEY'RE WITH US NOW!|¡AHORA VAN CON NOSOTROS!
Кто проиграл, тот несёт коробки!|Losers carry the boxes!|¡El que pierde, carga las cajas!
БЕГУТ НА НАС!|THEY'RE CHARGING!|¡VIENEN A POR NOSOTROS!
УСТОЯЛИ!|WE HELD!|¡AGUANTAMOS!
МЫ |US |TÚ 
 ОНИ| THEM| ELLOS
ФЛАЖОК!|CHECKPOINT!|¡BANDERA!
С ФЛАЖКА!|FROM THE FLAG!|¡DESDE LA BANDERA!
С ФЛАЖКА|FROM THE FLAG|DESDE LA BANDERA
минус 100 очков|minus 100 points|menos 100 puntos
СНАЧАЛА|FROM THE START|DESDE EL PRINCIPIO
та же дорога, счёт с нуля|same road, score from zero|mismo camino, puntos a cero
ИДЁМ ДАЛЬШЕ|MOVE ON|SEGUIMOS
история не остановится|the story won't stop|la historia no se para
РАЗВИЛКА|FORK IN THE ROAD|BIFURCACIÓN
Где опасно, там оружие и много людей|The dangerous way has weapons and more people|El camino peligroso tiene armas y más gente
ОПАСНАЯ ДОРОГА|DANGEROUS ROAD|CAMINO PELIGROSO
ТИХАЯ ДОРОГА|QUIET ROAD|CAMINO TRANQUILO
ОПАСНО|DANGER|PELIGRO
ТИХО|QUIET|CALMA
НО МАЛО|BUT LESS|PERO POCO
НО МНОГО|BUT MORE|PERO MUCHO
ОТДЫХАЙ!|TAKE A REST!|¡A DESCANSAR!
ЛЕЧИТ|HEALS|CURA
УСКОРЯЕТ|SPEEDS UP|ACELERA
СКВОЗНЯК|DRAUGHT|CORRIENTE
ПРИКОЛ|JOKE|CHISTE
ВАДИМ С НАМИ!|VADIM'S IN!|¡VIENE VADIM!
КИРЮШКА С НАМИ!|KIRYUSHKA'S IN!|¡VIENE KIRYUSHKA!
ИВАН С НАМИ!|IVAN'S IN!|¡VIENE IVÁN!
ИЛЮША С НАМИ!|ILYUSHA'S IN!|¡VIENE ILIUSHA!
КОЛЕНО|KNEE|RODILLA
ПРОШЛО!|ALL BETTER!|¡CURADA!
НЕ НАДО|BETTER NOT|MEJOR NO
НУ ТАКОЕ|MEH|BUENO...
ВОТ ЭТО ДА|OH YES|ESO SÍ
Ох! Колено!|Ow! My knee!|¡Ay! ¡La rodilla!
Написано же было: не надо!|It did say: better not!|¡Lo ponía: mejor no!
Был ноль! Стало двое! Экономика!|It was zero! Now it's two! Economics!|¡Era cero! ¡Ahora son dos! ¡Economía!
Умножили на один. Старались же!|Times one. Well, we tried!|Por uno. ¡Al menos lo intentamos!
Заходит улитка в бар!|A snail walks into a bar!|¡Entra un caracol en un bar!
А вот ещё один!|Here's another one!|¡Pues otro más!
ВЫБИРАЙ, ЧЕМ СТРЕЛЯТЬ|CHOOSE WHAT TO SHOOT WITH|ELIGE CON QUÉ DISPARAR
РАЗБЕЙ БОЧКУ: ТАМ СЮРПРИЗ|SMASH THE BARREL: SURPRISE INSIDE|ROMPE EL BARRIL: HAY SORPRESA
ЧИСЛО МИГАЕТ: ЛОВИ МОМЕНТ|THE NUMBER FLIPS: PICK YOUR MOMENT|EL NÚMERO CAMBIA: ELIGE EL MOMENTO
БЕРИ ДРУГА: ОН ПОБЕЖИТ РЯДОМ|TAKE A FRIEND: HE'LL RUN WITH YOU|ELIGE UN AMIGO: CORRERÁ CONTIGO
НАПАРНИК, СТРЕЛЯЙ ПО ДРУГИМ ВОРОТАМ|PARTNER, SHOOT THE OTHER GATE|COMPAÑERO, DISPARA A LA OTRA PUERTA
Пробег: |Distance: |Recorrido: 
 м| m| m
ПРОБКИ|CORKS|CORCHOS
СИФОН|SIPHON|SIFÓN
СИФОН!|SIPHON!|¡SIFÓN!
ОГНЕТУШИТЕЛЬ|EXTINGUISHER|EXTINTOR
ОГНЕТУШИТЕЛЬ!|EXTINGUISHER!|¡EXTINTOR!
ПУШКА-АППАРАТ|STILL CANNON|CAÑÓN ALAMBIQUE
ПУШКА-АППАРАТ!|STILL CANNON!|¡CAÑÓN ALAMBIQUE!
ЗАКРЫТО!|LOCKED!|¡CERRADO!
ВСЕМ СПАТЬ!|NIGHTY NIGHT!|¡A DORMIR!
ДОСТАВЛЕНО!|DELIVERED!|¡ENTREGADO!
ТУТ ОРУЖИЕ: ОНО БЬЁТ СИЛЬНЕЕ|WEAPON HERE: IT HITS HARDER|AQUÍ HAY UN ARMA: PEGA MÁS FUERTE
БОЛЬШОЕ ЧИСЛО СТЕРЕГУТ|BIG NUMBERS ARE GUARDED|LOS NÚMEROS GRANDES TIENEN GUARDIA
СТРЕЛЯЙ ПО КРАСНЫМ: ЧИСЛО РАСТЁТ|SHOOT THE RED GATES: THE NUMBER GROWS|DISPARA A LAS ROJAS: EL NÚMERO CRECE
Одними пробками не взять. Бери ворота с оружием!|Corks alone won't do it. Take a weapon gate!|Con corchos no basta. ¡Coge una puerta con arma!
Дошли: |Made it: |Llegaron: 
Доставили! Теперь бы узнать, кому.|Delivered! Now, to find out to whom.|¡Entregado! Falta saber a quién.
Принтер сдался. Зажевал сам себя.|The printer gave up. It jammed itself.|La impresora se rindió. Se atascó sola.
Змей уснул в три головы. Храпит хором.|The dragon fell asleep. All three heads snore.|El dragón se durmió. Roncan las tres cabezas.
Третий лежак справа. Там уже полотенце.|Third lounger on the right. There's a towel on it.|Tercera tumbona. Ya tiene toalla.
Лично в руки. Руки были заняты.|Into his own hands. They were full.|En mano. Las tenía ocupadas.
Прилегли всей бригадой. Асфальт тёплый.|The whole crew lay down. The road is warm.|Nos tumbamos todos. El asfalto está calentito.
Доставка задерживается. Лет на пять.|The delivery is delayed. By about five years.|La entrega se retrasa. Unos cinco años.
Груз цел. Разбежались только грузчики.|The cargo is fine. Only the crew ran off.|La carga está bien. Solo huyó la cuadrilla.`);
})();

addTR(`{l} {r} или палец: веди бригаду в ворота. Огонь идёт сам.|{l} {r} or drag: steer the crew through a gate. They fire on their own.|{l} {r} o el dedo: lleva la cuadrilla a una puerta. Disparan solos.
Бери оружие! А большое число часто стерегут.|Grab weapons! Big numbers are often guarded.|¡Coge armas! Los números grandes suelen tener guardia.`);
