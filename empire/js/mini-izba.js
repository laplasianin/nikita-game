// «Сорок этажей» (Mini2.izba): Никита прыжками лезет по фасаду деревянной избы в сорок этажей к Илье Муромцу.
//
// МИР: x 0..480 как на экране, y — высота подошв над землёй в пикселях, этаж n стоит на высоте n * FH. Экранный Y = GY − (y − cam).
// ПЛАТФОРМЫ односторонние: снизу пролетаешь насквозь, сверху встаёшь. Виды: b балка, n резной балкон, r верёвка (пружинит), w шаткая, m люлька (ездит), L корзина.
// ПРЫЖОК всегда полной высоты: короткий тап на телефоне тоже достаёт до этажа. Запас после края COY, буфер нажатия BUF, запас по краю платформы EDGE и по высоте SNAP. seek() заранее считает, куда герой попадёт.
// Промахнулся больше чем на два этажа — ловят друзья и подбрасывают обратно; проиграть нельзя, на совсем долгой игре приезжает лифт.
(() => {
  const FH = 56, GY = 236, TOP = 40, X0 = 90, X1 = 390, GU = .3, GD = .42, JV = 6.62, VX = 2.35, COY = 10, BUF = 9, EDGE = 8, SNAP = 6;
  // Этаж: [x, ширина, вид]; первая платформа — основной путь, по нему же лежат бублики
  const PLAN = [null,
    [[170, 110, 'b']], [[290, 92, 'b']], [[182, 76, 'b']], [[92, 72, 'n']], [[196, 84, 'r']], [[318, 66, 'b']], [[236, 150, 'n']], [[140, 60, 'b'], [336, 52, 'b']], [[236, 60, 'b']], [[318, 72, 'n']],
    [[206, 70, 'b']], [[92, 70, 'b']], [[200, 62, 'm']], [[300, 72, 'b']], [[190, 90, 'n']], [[92, 84, 'r']], [[202, 60, 'b']], [[236, 150, 'n']], [[166, 60, 'm']], [[218, 84, 'n']],
    [[120, 56, 'b']], [[208, 56, 'b']], [[108, 60, 'b']], [[136, 150, 'n']], [[250, 138, 'b']], [[120, 84, 'n']], [[242, 146, 'b']], [[112, 84, 'r']], [[236, 60, 'b']], [[116, 150, 'b']],
    [[286, 104, 'n']], [[206, 62, 'm']], [[92, 92, 'b']], [[206, 112, 'n']], [[326, 62, 'r']], [[190, 90, 'n']], [[232, 64, 'm']], [[122, 84, 'w'], [328, 56, 'w']], [[226, 90, 'n']], [[84, 312, 'top']]];
  const SAM = [[15, 282], [17, 158], [35, 262]], SAM2 = [[10, 306], [37, 214]], COCK = [18, 25, 27, 30], COCK2 = [7];
  const LV = [{ warn: 54, pour: 42, rest: 96, cw: 46, cv: 2.3, nar: 0, hold: 96, s3: 85, s2: 135 }, { warn: 44, pour: 48, rest: 78, cw: 38, cv: 2.7, nar: 10, hold: 78, s3: 80, s2: 125 }, { warn: 36, pour: 54, rest: 62, cw: 32, cv: 3.1, nar: 18, hold: 64, s3: 75, s2: 115 }];
  const LATE = 210; // секунд до «обед кончился»: лифт довозит сам
  // Сценки: этаж, центр окна, вид, реплики по очереди. Надпись лежит на стене этого же этажа, платформ не закрывает.
  // Испорченный телефон (4, 12, 21, 33, 34) слышен задом наперёд: порядок этажей не менять
  const SCN = [
    [3, 134, 'peck', ['Сосед! Девять вечера! Хватит долбить!']], [4, 344, 'hay', ['Спасайтесь! Лось влез!']], [5, 134, 'heat', ['Чем топите?', 'Шестым этажом.']], [7, 134, 'seven', ['Мы вроде вчера выше жили…']],
    [9, 134, 'nail', ['Построено без единого гвоздя!', 'Вот и держи теперь картину!']], [11, 344, 'bear', ['Ноги вытирайте, пожалуйста.']], [12, 344, 'tel', ['Передай вниз: лось влез!']], [14, 134, 'fix', ['Печь не греет!', 'Из избы выйти и зайти пробовали?']],
    [16, 344, 'loan', ['Ещё триста лет, и изба наша!']], [18, 134, 'fire', ['Пожарная лестница есть?', 'Есть! Деревянная!']], [21, 134, 'tel', ['Передай вниз: лось здесь!']], [23, 134, 'snake', ['Сколько человек прописано?', 'Трое!', 'Я у них в гостях.']],
    [25, 134, 'boris', ['Ме-е. Я тут сдаю. Ты меня не видел.']], [27, 134, 'stove', ['Тут Илья тридцать три года лежал!']], [29, 344, 'trash', ['Вынеси мусор!', 'Я же в прошлом году ходил!']], [31, 134, 'count', ['Раз. Два. Много. Сошлось!']],
    [33, 344, 'tel', ['Спроси внизу: соль есть?']], [34, 134, 'elk', ['Чего орёте? Я тут прописан.']], [36, 344, 'cloud', ['Кыш! Кыш, кучевое!']], [38, 344, 'stork', ['Летай ниже! Тут живут!']]];
  const SCN2 = [[8, 134, 'kid', ['Мам, береста опять не ловит!']], [17, 344, 'gusli', ['Гусли после одиннадцати?!']], [32, 134, 'view', ['А что там внизу? — Не знаю, не был.']]]; // со второго раза
  const SIGN = [[10, 160, 'МЕДВЕДЬ С 11-ГО НЕ КУСАЕТСЯ. ОН ОБНИМАЕТСЯ'], [13, 160, 'ГОРЯЧЕЙ ВОДЫ НЕ БУДЕТ. И НЕ БЫЛО.'], [20, 156, '20 ЭТАЖ. МОЖНО ПОПЛАКАТЬ'], [39, 192, '39: СДАЁТСЯ. ОСТОРОЖНО, СВЕРХУ ШУТЯТ', 28]];
  const NIK = { 8: 'Колено осталось на третьем!', 15: 'Это лестница скрипит? Или я?', 27: 'Дайте мне хотя бы тридцать!', 30: 'Вижу Барселону! А, нет. Бельё.', 37: 'Кто строит вверх?! Стройте вбок!' };
  const FLY = ['О, опять он!', 'Заходи! А, ну в другой раз.', 'Соли захвати!'];
  const CATCH = [['kir', 'Поймал! Ещё подход!'], ['ivan', 'Наверх — это туда.'], ['kir', 'Норма: сорок этажей!'], ['ivan', 'Ты потяжелел. Или я устал.']];
  const NOTE = ['', 'ДОПОЛЗ. МЕДВЕДЬ ПОМОГ', 'ЖИЛЬЦЫ ЗАПОМНИЛИ', 'ВАМ ТУТ КВАРТИРУ ПРЕДЛАГАЮТ'];

  let g = null, K = null, A = null, cam = 0;
  const sy = y => Math.round(GY - (y - cam)), on = (p, x, m = EDGE) => x >= p.x - m && x <= p.x + p.w + m, solid = p => !p.gone;

  // ================= Картинки =================
  const SK = '#f0b48a', SS = '#c47c54';
  // Поясной портрет в окне 30×28: ker платок, hat шапка, b борода, soot сажа, m кадр рта
  const bust = o => spr(32, 30, q => {
    const s = o.shirt || '#f0e4cc', f = o.soot ? '#3a3038' : SK, fs = o.soot ? '#241c24' : SS;
    q.e(16, 30, 13, 8, s, o.sh || '#c4b090'); q.r(14, 23, 5, 7, o.trim || '#d03a3a'); q.r(16, 24, 1, 5, '#ffe28a');
    if (o.ker) { q.e(16, 12, 9, 9.5, o.ker, o.kd); q.poly([[11, 20], [21, 20], [18, 26], [14, 26]], o.ker); }
    q.e(16, 13, 6.5, 7, f, fs);
    if (o.b) { q.e(16, o.long ? 24 : 22, 6.5, o.long ? 7 : 5, o.b, o.bd); q.r(10, 9, 2, 9, o.b); q.r(21, 9, 2, 9, o.b); q.r(13, 17, 7, 2, o.b); }
    if (o.ker) { q.r(9, 6, 15, 3, o.ker); for (const x of [10, 14, 18, 22]) q.p(x, 5, '#ffffff'); } else if (o.hat) { q.poly([[8, 8], [13, 0], [18, 0], [25, 8]], o.hat); q.r(8, 7, 17, 3, o.fur || '#8a6a4a'); } else { q.e(16, 7, 7.5, 4, o.b || '#8a5a30', o.bd); q.r(10, 8, 13, 2, o.b || '#8a5a30'); }
    q.r(12, 12, 3, 3, '#ffffff'); q.r(18, 12, 3, 3, '#ffffff'); q.r(13, 13, 2, 2, INK); q.r(19, 13, 2, 2, INK); q.r(16, 14, 2, 3, o.soot ? '#4a3e48' : '#e0906a');
    if (o.m) q.r(14, 18, 5, 3, '#6a1a20'); else q.r(14, 19, 5, 1, '#8a3a2a');
  });
  const two = o => [bust(o), bust({ ...o, m: 1 })];
  // Древний муромлянин в рост: тянет верёвку (0, 1) или обедает (2, 3)
  const man = (o, f) => spr(48, 46, q => {
    const sit = f > 1, y = sit ? 8 : 0, d = f === 1 ? -4 : f === 0 ? 1 : 0, S = '#f0e4cc', D = '#c4b090';
    if (sit) { q.l(20, 38, 32, 38, o.leg, 6); q.l(32, 38, 32, 43, '#d8b070', 4); q.r(31, 41, 7, 3, '#d8b070'); } else { q.l(21, 32, 15 - d, 41, o.leg, 5); q.l(24, 32, 30, 41, o.leg, 5); q.r(11 - d, 40, 8, 4, '#d8b070'); q.r(28, 40, 8, 4, '#d8b070'); }
    q.poly([[15 + d, 18 + y], [28 + d, 18 + y], [30, 35 + y * .5], [14, 35 + y * .5]], S); q.poly([[15 + d, 18 + y], [18 + d, 18 + y], [18, 35 + y * .5], [14, 35 + y * .5]], D); q.r(14, 32 + (sit ? 3 : 0), 16, 3, o.belt); q.r(22 + d, 18 + y, 3, 9, o.belt);
    q.e(23 + d, 11 + y, 6.5, 7, SK, SS); q.e(24 + d, 18 + y, 6.5, 6, o.b, o.bd); q.r(16 + d, 7 + y, 3, 9, o.b); q.poly([[15 + d, 6 + y], [20 + d, -1 + y], [25 + d, -1 + y], [31 + d, 6 + y]], o.hat); q.r(15 + d, 5 + y, 16, 3, '#6a4a34'); q.r(25 + d, 10 + y, 2, 3, INK); q.r(29 + d, 11 + y, 3, 3, SK);
    if (!sit) { q.l(20 + d, 21, 36 + d * 2, 21, S, 4); q.r(36 + d * 2, 19, 4, 4, SK); q.l(24 + d, 25, 41 + d * 2, 23, S, 4); q.r(41 + d * 2, 21, 4, 4, SK); } else { const u = f === 3; q.l(24, 29, 34, u ? 22 : 33, S, 4); q.r(33, u ? 18 : 32, 4, 4, SK); if (u) { q.r(29, 17, 6, 3, '#d8a050'); } else { q.e(38, 34, 6, 4, '#a86a34', '#7a4420'); q.r(33, 31, 11, 2, '#f0e4a0'); } }
  });
  const cockS = f => spr(34, 30, q => { // петух: 0,1 стоит, 2 надулся, 3,4 бежит
    const run = f > 2, p = f === 2, h = run ? 5 : f === 1 ? 1 : 0; q.l(13, 23, run ? (f === 3 ? 8 : 16) : 12, 28, '#e8a030', 2); q.l(18, 23, run ? (f === 3 ? 22 : 14) : 19, 28, '#c87820', 2);
    q.l(8, 17, 3, 6 + h, '#1c6a6a', 4); q.l(8, 18, 1, 11 + h, '#2a9a8a', 3); q.l(9, 16, 7, 4 + h, '#5a2a8a', 3); q.e(15, 18, p ? 9 : 7.5, p ? 8 : 6, '#c8542a', '#8a3018', '#f0803a'); q.e(13, 18, 5, 4, '#f0a03a', '#c86a20');
    q.l(20, 16, 23, 9 + h, '#f0a03a', p ? 8 : 6); q.e(23, 8 + h, 4.5, 4.5, '#f0a03a', '#d87a28'); q.r(20, 2 + h, 3, 3, '#e8303a'); q.r(23, 1 + h, 3, 4, '#e8303a'); q.r(26, 3 + h, 2, 2, '#e8303a'); q.poly([[27, 7 + h], [33, 9 + h], [27, 11 + h]], '#ffd84a'); q.r(25, 12 + h, 3, 4, '#e8303a'); q.r(24, 7 + h, 2, 2, p || run ? '#ffffff' : INK); if (p || run) q.p(25, 7 + h, INK);
  });
  const PAL = [['#3c78b8', '#8cc4ec', '#ffffff'], ['#2e8a62', '#86d49a', '#fff4d0'], ['#c04a3a', '#f09a6a', '#fff0d0'], ['#7a54a8', '#c4a0e4', '#fff4ec']];
  // Окно с резным наличником; iw×ih — проём, open — пустой проём под сценку
  const win = (pl, iw, ih, open) => { const w = iw + 24, h = ih + 22; return spr(w, h, q => {
    const [d, l, t] = pl, cx = w / 2, x = 12, y = 14; q.poly([[4, 13], [cx - 9, 6], [cx, 0], [cx + 9, 6], [w - 4, 13]], d); q.poly([[10, 12], [cx - 6, 7], [cx, 3], [cx + 6, 7], [w - 10, 12]], t); q.e(cx - .5, 11, 5, 5, l); q.e(cx - .5, 11, 2.5, 2.5, '#ffd84a');
    q.r(x - 4, y - 2, iw + 8, ih + 5, t); q.r(x - 2, y - 1, iw + 4, ih + 2, d); for (let i = y; i < y + ih; i += 6) for (const u of [x - 4, x + iw + 2]) { q.r(u, i, 2, 3, d); }
    for (const s of [0, 1]) { const u = s ? w - 8 : 1; q.r(u, y, 7, ih, l); q.r(u, y, 7, 1, t); q.r(u + 1, y + 3, 5, (ih >> 1) - 4, d); q.r(u + 1, y + (ih >> 1) + 1, 5, (ih >> 1) - 4, d); q.p(u + 3, y + (ih >> 2) + 1, t); q.p(u + 3, y + (ih >> 2) * 3, t); }
    q.r(x, y, iw, ih, open ? '#3a2220' : '#f8c860'); if (open) { q.r(x, y, iw, 3, '#241418'); q.r(x, y + ih - 7, iw, 7, '#5a3426'); } else { q.r(x, y, iw, 5, '#ffe8a0'); q.r(x, y + ih - 5, iw, 5, '#e09a40'); for (const u of [0, 1]) for (let i = 0; i < 6; i++) q.r(u ? x + iw - 6 + i : x, y + i * 2, u ? 6 - i : 6 - i, 2, '#fff4e4'); q.r(cx - 1, y, 2, ih, t); q.r(x, y + 9, iw, 2, t); }
    q.r(5, h - 8, w - 10, 3, t); for (let i = 7; i < w - 8; i += 5) { q.r(i, h - 5, 4, 2, l); q.r(i + 1, h - 3, 2, 2, d); }
  }); };
  function platArt(w, k) {
    if (k === 'n') return spr(w + 12, 26, q => { q.r(2, 2, w + 8, 7, '#e8b868'); q.r(2, 2, w + 8, 2, '#fff0b8'); q.r(2, 7, w + 8, 2, '#a86a34'); for (let x = 4; x < w + 6; x += 8) { q.r(x, 9, 7, 3, '#fff8e8'); q.r(x + 1, 12, 5, 2, '#fff8e8'); q.r(x + 2, 14, 3, 2, '#f0d8c0'); q.p(x + 3, 11, '#d03a3a'); q.p(x + 3, 13, '#d03a3a'); } for (const x of [8, w - 2]) { q.poly([[x, 9], [x + 6, 9], [x + 4, 23], [x + 2, 23]], '#c88a48'); q.r(x + 1, 9, 2, 10, '#f0c078'); } });
    return spr(w + 12, 16, q => { q.r(4, 2, w + 4, 11, '#d08c44'); q.r(4, 2, w + 4, 3, '#ffe09a'); q.r(4, 5, w + 4, 1, '#eeb060'); q.r(4, 10, w + 4, 3, '#8c5428'); for (let i = 0; i < w / 14; i++) { const x = 12 + rnd(i + w) * (w - 16); q.r(x, 7, 4 + rnd(i) * 7, 1, '#a8682e'); } for (const x of [5, w + 6]) { q.e(x, 7, 4.5, 5.5, '#ffdc94', '#d8a058'); q.e(x, 7, 2.5, 3, '#c88a48'); q.p(x, 7, '#7a4420'); } });
  }
  const cloudS = (w, h, n) => spr(w, h, q => { const N = 5 + (n & 1); for (let i = 0; i < N; i++) { const u = (i + .5) / N, r = h * (.2 + .27 * Math.sin(u * Math.PI) * (.7 + rnd(n * 9 + i) * .3)); q.e(w * .14 + u * w * .72, h - r - 3, r * 1.25, r, '#ffffff', '#d4dcf4'); } q.e(w / 2, h - 6, w * .42, 3.4, '#c8d2f0'); }, null);
  function wash(n, k) { // бельё: рубаха, порты в горошек, онучи
    return spr(26, 24, q => { const c0 = ['#f4f0e4', '#e85a4a', '#5a9ad8', '#ffd860'][n], d = ['#c8c0b0', '#a83430', '#3a6aa8', '#d0a030'][n], s = k ? 2 : 0; if (n % 2) { q.poly([[6, 2], [20, 2], [21 + s, 20], [14 + s, 20], [13, 10], [11 + s, 20], [4 + s, 20]], c0); for (const [x, y] of [[8, 5], [14, 6], [18, 10], [8, 13], [17, 16]]) q.r(x, y, 2, 2, '#ffffff'); } else { q.poly([[8, 2], [18, 2], [24, 8], [21, 12], [18, 9], [18 + s, 22], [8 + s, 22], [8, 9], [5, 12], [2, 8]], c0); q.r(12, 2, 3, 8, '#d03a3a'); q.r(8 + s, 19, 10, 2, d); } });
  }
  function build() {
    const T = {}, pic = (w, h, f) => spr(w, h, f); // стена: четыре оттенка, чем выше, тем свежее брёвна
    T.wall = [['#74503a', '#8e6748', '#573728', '#38221a'], ['#85583a', '#a3744a', '#64402a', '#40261a'], ['#96683e', '#b68650', '#734a2c', '#4a2c1c'], ['#a87a48', '#c89a5e', '#825634', '#553420']].map((P, n) => spr(324, FH, q => {
      for (let i = 0; i < 7; i++) { const y = i * 8; q.r(3, y, 318, 8, P[3]); q.r(12, y, 300, 8, P[0]); q.r(12, y + 1, 300, 2, P[1]); q.r(12, y + 5, 300, 2, P[2]); q.r(12, y + 7, 300, 1, P[3]); for (let j = 0; j < 16; j++) { const x = 14 + rnd(n * 91 + i * 17 + j) * 280; q.r(x, y + 3 + (j & 1), 5 + rnd(j + i) * 14, 1, j % 3 ? P[2] : P[1]); } if (rnd(i + n * 5) > .4) { const x = 40 + rnd(i * 7 + n) * 230; q.e(x, y + 4, 3, 2, P[2], P[3]); q.p(x, y + 4, P[3]); } if (n < 2) for (let j = 0; j < 5 - n * 2; j++) q.r(14 + rnd(i * 31 + j + n) * 280, y + 7, 6, 1, '#5a7a3a');
        for (const x of [i & 1 ? 9 : 6, i & 1 ? 314 : 317]) { q.e(x, y + 3.5, 4.5, 4, P[1], P[0]); q.e(x, y + 3.5, 2.2, 2, P[0]); q.p(x, y + 3, P[3]); q.r(x - 4, y + 7, 9, 1, P[3]); } }
    }, null));
    T.win = PAL.map(p => win(p, 20, 22)); T.open = PAL.map(p => win(p, 36, 27, 1)); T.wide = win(PAL[2], 66, 27, 1);
    T.plat = {}; for (const f of PLAN) if (f) for (const [, w, k] of f) if (k !== 'r' && k !== 'top') for (const n of [0, 10, 18]) T.plat[k + (w - n)] = platArt(w - n, k === 'n' ? 'n' : 'b');
    T.wash = [0, 1, 2, 3].map(n => [wash(n, 0), wash(n, 1)]);
    T.gran = two({ ker: '#d8404a', kd: '#982838' }); T.gran2 = two({ ker: '#3c8ac0', kd: '#265c88', shirt: '#e0a0b0' }); T.lady = two({ ker: '#7a54a8', kd: '#54347a', shirt: '#8ab87a' }); T.wife = two({ ker: '#e8a03a', kd: '#b06a20', shirt: '#c8e0a8' });
    T.old = two({ b: '#d8d0c8', bd: '#a8a0a0', long: 1 }); T.red = two({ b: '#c86a2a', bd: '#8a4418', shirt: '#e8d0a0' }); T.brown = two({ b: '#8a5a30', bd: '#5c3a1e', hat: '#c04a3a' }); T.dark = two({ b: '#3a2a24', bd: '#241814', hat: '#8a6a3a', shirt: '#a8c8e0' }); T.blond = two({ b: '#d8a048', bd: '#a06c24', shirt: '#e0c0c0' });
    T.door2 = two({ b: '#d8d0c8', bd: '#a8a0a0', hat: '#24386f', fur: '#ffd84a', shirt: '#3a5a9a', sh: '#24386f', trim: '#ffd84a' }); T.fire = two({ b: '#5a3a24', bd: '#3a2418', hat: '#e8b030', fur: '#fff0a0', shirt: '#c83a30', sh: '#8a2420' });
    T.kid = [0, 1].map(m => pic(32, 30, q => { q.e(16, 30, 9, 7, '#5a9ad8', '#3a6aa8'); q.e(16, 17, 6.5, 6.5, SK, SS); q.e(16, 12, 7.5, 4.5, '#e8b850', '#b88428'); q.r(13, 16, 2, 3, INK); q.r(18, 16, 2, 3, INK); q.r(14, 21, 4, m ? 2 : 1, '#8a3a2a'); }));
    T.bear = [0, 1].map(m => pic(38, 32, q => { for (const x of [9, 28]) { q.e(x, 6, 4.5, 4.5, '#8a5430', '#5c341c'); q.e(x, 6, 2, 2, '#d89a6a'); } q.e(19, 30, 15, 9, '#8a5430', '#5c341c'); q.r(11, 23, 16, 9, '#fff4ec'); q.r(11, 23, 16, 2, '#e85a7a'); q.r(14, 27, 3, 3, '#e85a7a'); q.r(21, 27, 3, 3, '#e85a7a'); q.e(19, 13, 11, 10, '#a0683c', '#704424', '#c08850'); q.e(19, 17, 5.5, 4.5, '#e8c098', '#c89a70'); q.e(19, 14.5, 2.2, 1.6, INK); q.r(12, 10, 2, 3, INK); q.r(24, 10, 2, 3, INK); q.r(17, 18, 5, m ? 3 : 1, '#6a2a20'); }));
    T.head3 = [0, 1].map(m => pic(24, 40, q => { q.l(9, 39, 11, 14, '#3f9a4c', 7); q.l(7, 39, 9, 16, '#2a6e3a', 2); for (let y = 18; y < 38; y += 4) q.r(10, y, 4, 2, '#b8e070'); q.e(12, 10, 7, 6.5, '#54b85c', '#2f7e40', '#8ee07a'); q.r(14, 10, 9, m ? 3 : 5, '#54b85c'); if (m) { q.r(14, 13, 8, 2, '#7a1f2a'); q.r(14, 15, 7, 2, '#3f9a4c'); q.p(20, 13, '#ffffff'); } q.p(21, 11, INK); q.r(12, 7, 4, 4, '#fff4a0'); q.r(14, 8, 2, 3, INK); q.l(6, 5, 3, 1, '#ffd84a', 2); q.l(10, 4, 9, 0, '#ffd84a', 2); }));
    T.elk = [0, 1].map(m => pic(74, 48, q => { for (const s of [-1, 1]) { const X = x => 37 + s * x; q.l(X(5), 17, X(15), 12, '#c89a5c', 4); q.l(X(14), 13, X(29), 9, '#d8ac6c', 6); for (const [a, b] of [[14, 2], [21, 1], [28, 0], [33, 4]]) q.l(X(a - 1), 11, X(a), b, '#e8c488', 3); q.l(X(7), 20, X(14), 22, '#6a4430', 4); } q.e(37, 23, 7.5, 9, '#7a5038', '#54321f', '#946448'); q.e(37, 36, 7, 7.5, '#94684a', '#6c4630'); q.e(37, 46, 9, 5, '#7a5038'); q.r(31, 21, 3, 4, '#ffffff'); q.r(40, 21, 3, 4, '#ffffff'); q.r(32, 22, 2, 3, INK); q.r(40, 22, 2, 3, INK); q.r(33, 35, 2, 2, INK); q.r(39, 35, 2, 2, INK); q.r(33, 40, 8, m ? 3 : 1, '#3a1c14'); }));
    T.stork = [0, 1].map(f => pic(56, 34, q => { q.e(28, 18, 11, 4.5, '#ffffff', '#c8d0e4'); q.l(38, 17, 47, 11, '#ffffff', 3); q.e(48, 10, 3, 2.6, '#ffffff'); q.r(46, 7, 4, 2, '#e8303a'); q.l(50, 11, 55, 12, '#f0803a', 2); q.p(49, 10, INK); q.l(18, 19, 4, 22, '#f0803a'); q.poly(f ? [[22, 18], [34, 18], [26, 31], [15, 32]] : [[22, 17], [34, 17], [24, 2], [13, 1]], '#f4f6ff'); q.l(f ? 15 : 13, f ? 32 : 1, f ? 25 : 23, f ? 31 : 2, '#2a2a3a', 3); }));
    T.leap = ['#e85a4a', '#5a9ad8', '#e8b040'].map((col, i) => pic(22, 24, q => { q.e(10, 6, 4, 4, SK, SS); q.r(6, 2, 8, 3, i ? '#8a5a30' : '#d8404a'); q.r(6, 10, 8, 7, col); q.l(6, 11, 2, 6, SK, 2); q.l(13, 11, 18, 7, SK, 2); q.l(7, 17, 4, 21, '#5a5a7a', 3); q.l(12, 17, 15, 21, '#5a5a7a', 3); q.e(18, 6, 3.5, 3.5, '#fff0d0', '#d03a3a'); }));
    T.hay = pic(66, 34, q => { q.e(32, 32, 30, 26, '#e8b840', '#b8842a', '#ffe07a'); for (let i = 0; i < 40; i++) { const x = 6 + rnd(i) * 50, y = 14 + rnd(i + 50) * 18; if (q.get(Math.round(x), Math.round(y))) q.l(x, y, x + 4, y + 3, i & 1 ? '#fff0a0' : '#a87420'); } });
    T.oven = pic(62, 40, q => { q.r(4, 14, 54, 25, '#fff8ea'); q.r(52, 14, 6, 25, '#e0ceb4'); q.r(2, 11, 58, 4, '#fff8ea'); q.r(2, 14, 58, 1, '#c8b090'); q.r(40, 0, 13, 12, '#fff8ea'); q.r(38, 0, 17, 3, '#c04a3a'); q.e(20, 31, 10, 9, '#6a4a3c'); q.r(12, 31, 17, 8, '#1c1014'); q.e(20, 32, 8, 7, '#1c1014'); q.poly([[15, 38], [20, 29], [25, 38]], '#e86a2a'); q.poly([[18, 38], [20, 33], [23, 38]], '#ffd84a'); q.r(4, 7, 32, 5, '#c8545a'); for (let i = 0; i < 4; i++) q.r(6 + i * 8, 7, 4, 5, ['#f0b040', '#4a9a6a'][i % 2]); q.e(10, 6, 6, 3, '#ffffff', '#d0d4e8'); for (let i = 0; i < 2; i++) { q.r(36 + i * 8, 20, 6, 6, '#3c78b8'); q.r(38 + i * 8, 22, 2, 2, '#ffffff'); } });
    T.fir = pic(30, 52, q => { for (const [y, w] of [[2, 6], [10, 9], [18, 12]]) q.poly([[15, y], [15 + w, y + 16], [15 - w, y + 16]], '#2e8a52'); for (let i = 0; i < 9; i++) q.r(6 + rnd(i) * 17, 12 + rnd(i + 4) * 19, 3, 1, '#7cd08a'); q.r(13, 34, 4, 5, '#7a4a28'); q.poly([[5, 38], [25, 38], [22, 50], [8, 50]], '#c87838'); q.r(5, 38, 20, 3, '#f0b068'); });
    T.lounge = pic(76, 34, q => { q.l(6, 6, 24, 23, '#a86a34', 3); q.l(22, 24, 70, 24, '#a86a34', 3); q.l(28, 25, 22, 32, '#7a4a20', 3); q.l(64, 25, 68, 32, '#7a4a20', 3); q.l(12, 14, 8, 32, '#7a4a20', 3); for (let i = 0; i < 3; i++) q.e(10 + i * 6, 6 + i * 6, 5, 3.4, '#f0cc80', '#c08c40'); for (let i = 0; i < 6; i++) { q.e(28 + i * 8, 21, 5, 3.4, '#f0cc80', '#c08c40'); q.r(27 + i * 8, 20, 3, 1, '#8a5a24'); q.r(25 + i * 8, 22, 3, 1, '#8a5a24'); } });
    T.men = [{ leg: '#5a6a8a', belt: '#d03a3a', b: '#c8803a', bd: '#8a5224', hat: '#b0503a' }, { leg: '#6a5a44', belt: '#3a7ab8', b: '#d8d0c8', bd: '#a09890', hat: '#4a7a5a' }].map(o => [0, 1, 2, 3].map(f => man(o, f)));
    T.cock = [0, 1, 2, 3, 4].map(cockS);
    T.sam = spr(26, 26, q => { q.r(8, 21, 10, 3, '#a86a1c'); q.e(13, 14, 8, 8, '#f0b030', '#b06c18', '#fff0a0'); q.r(8, 4, 10, 3, '#d89020'); q.r(11, 1, 4, 3, '#b06c18'); q.r(2, 10, 4, 6, '#b06c18'); q.r(20, 14, 5, 3, '#d89020'); q.r(23, 16, 2, 3, '#b06c18'); q.r(9, 9, 2, 6, '#ffffff'); });
    T.bask = spr(56, 34, q => { q.r(3, 8, 50, 23, '#b8823c'); for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { q.r(4 + x * 6 + (y & 1) * 3, 10 + y * 5, 5, 3, '#e8b860'); q.r(4 + x * 6 + (y & 1) * 3, 13 + y * 5, 5, 1, '#8a5a24'); } q.r(1, 6, 54, 4, '#f4d088'); q.r(1, 9, 54, 1, '#8a5a24'); q.r(5, 29, 46, 3, '#7a4a1c'); });
    T.bub = spr(15, 13, q => { q.e(7, 6, 6, 5, '#e8a040', '#b86a20', '#ffd888'); q.e(7, 6, 2, 1.6, '#6a3410'); q.p(4, 3, '#ffffff'); q.p(9, 3, '#ffffff'); q.p(11, 6, '#ffffff'); }); { const x = T.bub.getContext('2d'); x.clearRect(6, 5, 3, 2); }
    T.peck = [0, 1].map(f => spr(24, 26, q => { const d = f ? -4 : 0; q.e(14, 16, 4.5, 7, '#2a2a34', '#14141c'); q.r(16, 13, 2, 6, '#ffffff'); q.l(16, 21, 19, 25, '#14141c', 3); q.r(12, 20, 5, 3, '#e8303a'); q.e(12 + d, 7, 4, 4, '#ffffff', '#c8c8d4'); q.r(9 + d, 2, 8, 3, '#e8303a'); q.p(11 + d, 7, INK); q.r(4 + d, 7, 5, 2, '#a8a8b4'); }));
    T.bird = [0, 1].map(f => spr(18, 10, q => { q.l(1, f ? 7 : 1, 8, 5, '#ffffff', 2); q.l(8, 5, 16, f ? 7 : 1, '#ffffff', 2); q.r(7, 4, 5, 2, '#d0d8f0'); q.r(12, 4, 2, 1, '#f0a040'); }, null));
    T.horse = spr(40, 44, q => { q.poly([[8, 42], [10, 20], [18, 8], [26, 6], [37, 16], [35, 21], [25, 19], [24, 42]], '#e8b060'); q.poly([[8, 42], [10, 20], [18, 8], [20, 10], [14, 22], [13, 42]], '#b87838'); q.poly([[17, 9], [19, 1], [23, 7]], '#e8b060'); q.r(26, 11, 2, 2, INK); q.e(18, 32, 4, 4, '#fff4d0'); q.e(18, 32, 1.6, 1.6, '#d03a3a'); });
    T.cloud1 = [cloudS(92, 34, 1), cloudS(66, 26, 2), cloudS(120, 40, 3)];
    // Небо 480×560: снизу утро, сверху густая синь; переходы сеткой Байера
    { const S = ['#2c2c74', '#34489c', '#3f6cc0', '#4f93d8', '#6fb8e8', '#9cd8ee', '#cdeee6', '#fbeec4'], w = mkCanvas(480, 560), x = w.getContext('2d'); for (let y = 0; y < 560; y++) { const u = y / 560 * (S.length - 1), i = Math.min(S.length - 2, Math.floor(u)), f = u - i; x.fillStyle = S[i]; x.fillRect(0, y, 480, 1); x.fillStyle = S[i + 1]; for (let q = 0; q < 4; q++) if (f > BAYER[(y & 3) * 4 + q]) for (let X = q; X < 480; X += 4) x.fillRect(X, y, 1, 1); } for (let i = 0; i < 60; i++) { x.fillStyle = i % 4 ? '#c8d4ff' : '#ffffff'; x.fillRect(rnd(i) * 480 | 0, rnd(i + 70) * 110 | 0, 1 + (i % 9 === 0), 1 + (i % 9 === 0)); } T.sky = w; }
    // Горизонт: дымка, холмы и далёкие золотые луковки
    T.far = spr(480, 120, q => {
      for (let y = 0; y < 60; y++) for (let x = 0; x < 480; x++) if (y / 74 > BAYER[(y & 3) * 4 + (x & 3)]) q.p(x, y, '#ffe6b8');
      for (let x = 0; x < 480; x++) { const h = 56 + Math.sin(x * .021) * 7 + Math.sin(x * .053 + 2) * 3; q.r(x, h, 1, 120 - h, '#9ec4c4'); const h2 = 72 + Math.sin(x * .03 + 1) * 5; q.r(x, h2, 1, 120 - h2, '#7cb0a0'); }
      const dome = (x, y, r, b) => { q.r(x - r + 1, y, r * 2 - 1, b, '#fffaf0'); q.r(x + r - 2, y, 2, b, '#d4d4e0'); q.r(x - r + 1, y, r * 2 - 1, 1, '#d8a850'); q.r(x - 1, y + 4, 2, 5, '#6a7a94'); q.e(x, y - r * .8, r, r * .95, '#ffc83a', '#d08a1c', '#fff4a0'); q.r(x, y - r * 2.3, 1, r, '#ffd860'); q.r(x, y - r * 2.3 - 5, 1, 6, '#ffe890'); q.r(x - 1, y - r * 2.3 - 3, 3, 1, '#ffe890'); };
      dome(34, 52, 5, 24); dome(48, 42, 7, 34); dome(62, 52, 5, 24); q.r(26, 62, 46, 14, '#fffaf0'); q.r(26, 62, 46, 2, '#8ab09c'); dome(420, 50, 5, 26); dome(436, 40, 7, 36); dome(451, 50, 5, 26); dome(466, 56, 4, 20); q.r(412, 62, 58, 14, '#fffaf0'); q.r(412, 62, 58, 2, '#8ab09c');
      for (let i = 0; i < 70; i++) { const x = rnd(i) * 480, y = 76 + rnd(i + 9) * 6; q.e(x, y, 5, 4, '#5c9a84', '#4a8474'); }
    }, null);
    // Ока с лодкой, поля
    T.river = spr(480, 150, q => {
      for (let x = 0; x < 480; x++) { const h = 8 + Math.sin(x * .026 + 2) * 4; q.r(x, h, 1, 150 - h, '#8cc070'); } for (let i = 0; i < 12; i++) { const x = i * 42 - 10, y = 14 + rnd(i) * 10; q.poly([[x, y], [x + 34, y - 3], [x + 44, y + 9], [x + 6, y + 13]], ['#e8d070', '#a8d080', '#78b060'][i % 3]); }
      for (let y = 26; y < 84; y++) { const k = (y - 26) / 58, a = -20 + Math.sin(k * 5) * 40, w = 520; void w; q.r(0, y, 480, 1, k < .1 || k > .94 ? '#e8d8a0' : BAYER[(y & 3) * 4] > k ? '#7ccaf0' : '#58aee0'); if (y % 5 === 0) for (let i = 0; i < 16; i++) q.r((rnd(i + y) * 480 + a), y, 5 + rnd(i) * 9, 1, '#d8f4ff'); }
      for (const [x, s] of [[36, 1], [330, -1]]) { q.poly([[x - 14, 52], [x + 14, 52], [x + 9, 59], [x - 9, 59]], '#8a4a2a'); q.r(x, 32, 2, 20, '#5a3420'); q.poly([[x + (s > 0 ? 2 : 0), 33], [x + 14 * s, 47], [x + (s > 0 ? 2 : 0), 49]], '#fff4e0'); q.r(x - 14, 60, 28, 1, '#d8f4ff'); }
      q.r(0, 84, 480, 66, '#6cac54'); for (let i = 0; i < 90; i++) { const x = rnd(i + 3) * 480, y = 86 + rnd(i + 40) * 20; q.e(x, y, 7, 6, '#3f8a4c', '#2e6c40', '#62ac5a'); }
    }, null);
    // Деревня и огороды у подножия
    T.village = spr(480, 130, q => {
      q.r(0, 40, 480, 90, '#7cb850'); const iz = (x, y, a, r) => { q.r(x, y, 34, 18, a); for (let i = 0; i < 4; i++) q.r(x, y + 3 + i * 4, 34, 1, '#6a4028'); q.poly([[x - 5, y + 1], [x + 17, y - 15], [x + 39, y + 1]], r); q.l(x - 5, y, x + 17, y - 15, '#fff0d0'); q.r(x + 12, y + 5, 9, 8, '#ffe28a'); q.r(x + 16, y + 5, 1, 8, '#ffffff'); q.r(x + 25, y - 16, 5, 9, '#c8b8a8'); };
      iz(4, 34, '#b0743c', '#8a4a34'); iz(48, 42, '#a86a38', '#4a7a6a'); iz(404, 40, '#b0743c', '#4a6a8a'); iz(444, 34, '#a86a38', '#8a4a34');
      for (let i = 0; i < 40; i++) { const x = rnd(i) * 100 + (i & 1 ? 380 : 0), y = 74 + (i % 5) * 9; q.r(x, y + 3, 9, 2, '#6a4a2c'); q.e(x + 4, y, 4, 3, i % 3 ? '#a8e070' : '#e07aa0', '#5a9a3c', '#d8f8a8'); }
      for (let x = 0; x < 480; x += 7) { q.r(x, 62, 5, 11, '#d8b078'); q.p(x + 2, 61, '#d8b078'); q.r(x, 72, 5, 1, '#8a6a44'); } q.r(0, 65, 480, 1, '#a8804c');
    }, null);
    T.deck = spr(480, 110, q => { for (let i = 0; i < 26; i++) q.e(i * 20 - 6, 22 + rnd(i) * 12, 20, 14 + rnd(i + 5) * 6, '#fff6ee', '#e4d8f0', '#ffffff'); q.r(0, 34, 480, 56, '#f0e6f6'); for (let i = 0; i < 30; i++) q.e(rnd(i) * 480, 48 + rnd(i + 8) * 22, 22, 8, '#ffffff', '#e0d6f0'); q.r(0, 78, 480, 12, '#e4daf2'); for (let i = 0; i < 26; i++) q.e(i * 20 - 4, 86 + rnd(i) * 10, 17, 12, '#e4daf2'); }, null);
    T.ground = spr(480, 40, q => { q.r(0, 0, 480, 40, '#5a9a40'); q.r(0, 0, 480, 3, '#a8e060'); q.r(0, 3, 480, 2, '#7cc04c'); q.poly([[190, 3], [290, 3], [340, 40], [140, 40]], '#d8b078'); q.poly([[196, 3], [284, 3], [290, 8], [190, 8]], '#f0d098'); for (let i = 0; i < 80; i++) { const x = rnd(i) * 480, y = 6 + rnd(i + 90) * 30; if (x > 140 && x < 340) q.r(x, y, 3, 1, '#b08a58'); else { q.l(x, y, x + 1, y - 3, '#3c7a30'); q.p(x + 3, y - 2, i % 5 ? '#7cc04c' : '#ffe860'); } } }, null);
    T.door = spr(60, 62, q => { q.r(4, 12, 52, 50, '#fff0d0'); q.r(8, 16, 44, 46, '#c04a3a'); q.r(11, 19, 38, 43, '#8a5a34'); q.r(29, 19, 2, 43, '#5a3420'); for (const x of [15, 34]) { q.r(x, 23, 11, 15, '#a8743c'); q.r(x, 42, 11, 17, '#a8743c'); q.e(x + 5, 30, 3, 4, '#ffd84a'); } q.r(26, 41, 2, 3, '#ffd84a'); q.r(32, 41, 2, 3, '#ffd84a'); q.poly([[0, 15], [30, 1], [60, 15]], '#3c78b8'); q.r(0, 13, 60, 3, '#fff8e8'); });
    return T;
  }

  // ================= Логика =================
  const mk = (f, [x, w, k], i, L) => { const n = k === 'r' || k === 'top' || k === 'w' || k === 'm' ? 0 : L.nar; return { f, i, x: x + n / 2, w: w - n, k, y: f * FH, x0: x + n / 2, sag: 0, use: 0, t: 0, gone: 0 }; };
  function start(level) {
    A = A || build(); K = miniKit(); const lv = clamp(level, 1, 3), L = LV[lv - 1], P = [{ f: 0, i: 0, x: -60, w: 600, k: 'gnd', y: 0, x0: 0, sag: 0, use: 0, t: 0 }];
    PLAN.forEach((f, n) => f && f.forEach((q, i) => P.push(mk(n, q, i, L)))); const B = { f: 20, i: 9, x: 318, w: 46, k: 'L', y: 20 * FH, x0: 318, sag: 0, use: 0, t: 0, st: 'wait' }; P.push(B);
    g = { L, lv, P, bask: B, t: 0, clock: 0, falls: 0, st: 'play', best: 0, bub: [], got: 0, seen: {}, said: {}, cry: 0, say: null, hint: null, late: 0, end: 0, hop: 0, mile: 0, hits: {},
      h: { x: 240, y: 0, vx: 0, vy: 0, on: P[0], last: P[0], top: 0, face: 1, coy: 0, buf: 0, stun: 0, safe: 0, sq: 0, sagT: 0, st: 'free', walk: 0, idle: 0 },
      sam: [...SAM, ...(lv > 1 ? SAM2 : [])].map(([f, x], i) => ({ f, x, t: i * 40, st: 'rest' })), cock: [...COCK, ...(lv > 1 ? COCK2 : [])].map(f => { const p = P.find(q => q.f === f && q.k !== 'r'); return { p, x: p.x + p.w * .7, y: p.y, st: 'idle', t: 0, face: -1, vy: 0 }; }) };
    cam = 0; spots = {}; const main = n => P.find(p => p.f === n && p.i === 0); // бублики по дуге прыжка и столбиком над верёвкой
    for (let n = 1; n < 39; n++) { const a = main(n), b = main(n + 1); if (!a || !b || n > 19 && n < 24) continue; if (a.k === 'r') { for (let i = 0; i < 3; i++) g.bub.push({ x: lerp(a.x + a.w / 2, main(n + 2).x + main(n + 2).w / 2, i * .28), y: a.y + 62 + i * 26 }); } else if (n % 2 === 0 && n !== 12 && n !== 38) { const l = a.x > b.x + b.w ? (a.x + b.x + b.w) / 2 : b.x > a.x + a.w ? (b.x + a.x + a.w) / 2 : (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2; g.bub.push({ x: l, y: a.y + 74 }); } }
    for (const p of P) if (p.i === 1 && p.k === 'b') g.bub.push({ x: p.x + p.w / 2, y: p.y + 18 }); g.bubN = g.bub.length;
    say2('nik', 'Сорок этажей! Деревянных! А лифт где?!', 150); g.scn = {}; for (const q of [...SCN, ...(lv > 1 ? SCN2 : [])]) g.scn[q[0]] = q;
  }
  const mx = (p, t) => p.x0 + Math.sin(t * .022 + p.f) * 46;
  const nikTalks = () => !!(g.say && g.say.who === 'nik' && g.st === 'play');
  const say2 = (who, s, n = 90) => { g.say = { who, s, n, t: 0 }; };
  // Куда приземлится герой: j — прыгнет ли сейчас, d — зажатое направление. Та же физика, что в step()
  function seek(h, d, j, path) {
    let { x, y, vx, vy } = h; if (j) vy = JV; for (let i = 0; i < 90; i++) {
      vx = near(vx, d * VX, d ? .3 : .12); x = clamp(x + vx, 62, 418); const py = y; y += vy; vy -= vy > 0 ? GU : GD; if (path && i % 5 === 4) path.push(x, y); if (vy <= 0) for (const p of g.P) if (solid(p) && y <= p.y && py >= p.y - SNAP && on(p.k === 'm' ? { x: mx(p, g.t + i), w: p.w } : p, x)) return p; if (y < h.y - FH * 3) return null;
    } return null;
  }
  const jump = (h, v = JV) => { h.vy = v; h.on = null; h.coy = h.buf = 0; h.sq = -8; g.hop++; };
  function land(p) {
    const h = g.h, v = h.vy; h.y = p.y; h.on = p; h.vy = 0; h.sq = Math.min(9, 3 + Math.abs(v)); h.coy = COY; if (p.f >= 0 && p.k !== 'L') { h.last = p; } p.use = 1;
    if (p.k === 'r') { h.sagT = 9; h.vx *= .5; Sound.sfx.boing(); return; } Sound.sfx.land(); for (let i = 0; i < 6; i++) K.part(h.x + (i - 2.5) * 4, p.y, (i - 2.5) * .35, .5 + rng() * .5, '#ffe8c0', { life: 18, g: -.03, w2: 1 });
    if (p.f === 20 && !g.cry && p.k !== 'L') { g.cry = 1; g.st = 'cry'; g.ct = 0; h.vx = 0; }
    if (NIK[p.f] && !g.said[p.f]) { g.said[p.f] = 1; say2('nik', NIK[p.f], 130); }
    if (p.f > g.best) { g.best = p.f; if (p.f % 10 === 0 && p.f < TOP) { K.banner(p.f + tr(' ЭТАЖ!'), '#ffd84a', 80); Sound.sfx.item(); } } if (p.k === 'top') { g.st = 'end'; g.end = 0; Sound.sfx.cheer(); h.vx = 0; }
  }
  function hurt(dx, line) { const h = g.h; if (h.safe > 0 || h.stun > 0) return; h.stun = 20; h.safe = 80; h.on = null; h.coy = 0; h.sagT = 0; h.vx = dx; h.vy = 2.8; Sound.sfx.hurt(); K.shake(4); g.stop = 5; if (!g.hits[line[0]]) { g.hits[line[0]] = 1; say2('nik', line[0], 100); } else K.pop(line[1], h.x, sy(h.y) - 56, '#ff9a6a'); }
  function drop() { // не попал: летим к друзьям
    const h = g.h; g.falls++; g.st = 'fall'; g.f = { t: 0, a: clamp(Math.round(cam / 26), 26, 44), cam, back: mainAt(Math.max(0, h.last.f - 2)), x: clamp(h.x, 110, 370), fly: FLY[(g.falls - 1) % 3], said: CATCH[(g.falls - 1) % 4] }; Sound.sfx.tape(); h.on = null; g.ease = Math.min(3, g.falls);
  }
  const mainAt = f => { while (f > 20 && f < 24) f--; return f <= 0 ? g.P[0] : g.P.find(p => p.f === f && p.i === 0); };
  function fallStep() {
    const f = g.f, h = g.h; f.t++; const t = f.t - f.a;
    if (t <= 0) { const k = f.t / f.a; cam = f.cam * (1 - k * k); h.y = cam + lerp(h.y - cam > 200 ? 90 : 80, 34, k); h.x = lerp(h.x, f.x, .2); return; }
    if (t === 1) { cam = 0; Sound.sfx.boing(); K.shake(5); } if (t < 46) { h.y = 26 - Math.sin(Math.min(1, t / 14) * Math.PI) * 14 * (t < 14 ? 1 : 0) + Math.sin(t * .5) * 2 * (t > 14 ? 1 : 0); h.x = f.x; if (t === 38) Sound.sfx.jump(); return; }
    if (t === 46) { Sound.sfx.boing(); K.burst(f.x, sy(20), 14, ['#fff4dc', '#ffd84a'], 2); }
    const to = Math.max(0, f.back.y - 62), k = Math.min(1, (t - 46) / 34); cam = to * (1 - Math.pow(1 - k, 2.2)); h.y = lerp(26, f.back.y + 26, k) + Math.sin(k * Math.PI) * 60; h.x = lerp(f.x, f.back.f ? f.back.x + f.back.w / 2 : 240, k);
    if (k === 1) { g.st = 'play'; h.st = 'free'; h.sagT = 0; h.vx = 0; h.vy = -1; h.stun = 0; h.safe = 90; h.last = f.back; }
  }
  function baskStep() {
    const b = g.bask, h = g.h, me = h.on === b; b.t++; const jerk = (from, k) => { b.y = from + FH * (k < 1 ? 1 - Math.pow(1 - k, 3) : 1); };
    if (b.st === 'wait') { if (!me) b.t = 0; else if (b.t === 2) g.lift = { who: 'men', s: 'И — раз!', t: 0, n: 100 }; else if (b.t > 24) { b.st = 'pull'; b.t = 0; b.n = 0; } }
    else if (b.st === 'pull') { const u = b.t % 44; if (u === 1) { b.from = b.y; Sound.sfx.clank(); K.shake(2); } if (u && u <= 22) jerk(b.from, u / 22); if (u === 22) { b.y = b.from + FH; if (++b.n > 2) { b.st = 'lunch'; b.t = 0; Sound.sfx.item(); g.lift = { who: 'men', s: 'Обед!', t: 0, n: 170 }; } } }
    else if (b.st === 'lunch') { if (h.on && !me && h.on.f <= 20 && b.t > 60) { b.st = 'down'; } } else if (b.st === 'down') { b.y = Math.max(20 * FH, b.y - 5); if (b.y === 20 * FH) { b.st = 'wait'; b.t = 0; } }
    if (me) h.y = b.y;
  }
  function samStep() {
    const h = g.h, L = g.L, sl = 1 + (g.ease || 0) * .15; for (const s of g.sam) { s.t++; const vis = Math.abs(s.f * FH - cam - 110) < 210; if (!vis) { s.st = 'rest'; s.t = Math.min(s.t, L.rest >> 1); continue; }
      if (s.st === 'rest' && s.t > L.rest * sl) { s.st = 'warn'; s.t = 0; Sound.sfx.tick(); } else if (s.st === 'warn' && s.t > L.warn * sl) { s.st = 'pour'; s.t = 0; Sound.sfx.drink(); } else if (s.st === 'pour') { if (s.t > L.pour) { s.st = 'rest'; s.t = 0; } const y1 = s.f * FH + 8, y0 = Math.max(y1 - s.t * 9, (s.f - 2) * FH); s.y0 = y0; if (s.t % 3 === 0) K.part(s.x + (rng() - .5) * 14, y0, (rng() - .5) * 1.6, 1, '#d8f4ff', { life: 20, wy: 1 }); if (h.y < y1 && h.y + 38 > y0 && Math.abs(h.x - s.x) < 13) hurt(h.x < s.x ? -2.2 : 2.2, ['А писали: не будет!', 'КИПЯТОК!']); } }
  }
  function cockStep() {
    const h = g.h, L = g.L; for (const q of g.cock) { q.t++; const p = q.p, me = h.on === p;
      if (q.st === 'idle') { if (q.t % 90 < 40) q.x = clamp(q.x + q.face * .4, p.x + 14, p.x + p.w - 14); if (q.t % 90 === 0) q.face *= -1; if (me) { q.st = 'warn'; q.t = 0; q.face = Math.sign(h.x - q.x) || 1; Sound.sfx.sloth(); } }
      else if (q.st === 'warn') { q.face = Math.sign(h.x - q.x) || q.face; if (q.t > L.cw * (1 + (g.ease || 0) * .15)) { q.st = 'run'; q.t = 0; } } else if (q.st === 'run') { q.x += q.face * L.cv; if (q.x < p.x + 8 || q.x > p.x + p.w - 8) { q.x = clamp(q.x, p.x + 8, p.x + p.w - 8); q.st = 'tired'; q.t = 0; } } else if (q.st === 'tired') { if (q.t > 80) { q.st = me ? 'warn' : 'idle'; q.t = 0; } } else if (q.st === 'off') { q.x += q.face * 2.6; q.vy -= .12; q.y += q.vy; if (q.t > 260 && !me) { q.st = 'idle'; q.x = p.x + p.w / 2; q.y = p.y; q.t = 0; } continue; }
      if (Math.abs(h.x - q.x) < 17 && h.safe < 60 && h.y >= q.y && h.y < q.y + 24) { if (h.vy < -.6 && h.y > q.y + 6 && !h.on) { q.st = 'off'; q.t = 0; q.vy = 3; q.face = h.x > q.x ? -1 : 1; jump(h, 8.6); Sound.sfx.boing(); K.pop('КУДАХ!', q.x, sy(q.y) - 40, '#ffd84a'); K.burst(q.x, sy(q.y) - 14, 12, ['#f0a03a', '#c8542a', '#ffffff'], 2); g.stop = 4; } else if (q.st === 'run' && h.y < q.y + 12) hurt(q.face * 3, ['Меня петух выселил!', 'КО-КО!']); }
    }
  }
  function step() {
    g.t++; K.step(); for (const p of K.parts) if (p.wy) { p.wy = 0; } if (g.say && ++g.say.t > g.say.n) g.say = null; if (g.lift && ++g.lift.t > g.lift.n) g.lift = null; if (g.stop > 0) { g.stop--; return; }
    if (g.st === 'end') return endStep(); if (g.st === 'cry') return cryStep(); if (g.t > 1 && (g.hop || g.moved)) g.clock++; if (g.t === 152) g.lift = { who: 'door', s: 'Лифт ещё не изобрели.', t: 0, n: 150 };
    if (g.st === 'fall') { fallStep(); return; } if (g.st === 'late') return lateStep();
    const h = g.h, d = (held.r ? 1 : 0) - (held.l ? 1 : 0), jp = hit.b || hit.a || hit.u && !TOUCH; if (d) g.moved = 1;
    if (g.clock > LATE * 60 && h.on) { g.st = 'late'; g.lt = 0; return; }
    if (h.safe > 0) h.safe--; if (jp) h.buf = BUF; else if (h.buf > 0) h.buf--; if (h.stun > 0) h.stun--; const ctl = h.stun <= 0;
    for (const p of g.P) { if (p.sag > 0) p.sag -= .5; if (p.k === 'm') { const nx = mx(p, g.t); if (h.on === p) h.x += nx - p.x; p.x = nx; } if (p.k !== 'w') continue; // шаткий этаж: качается, стоит недолго, потом отдыхает и возвращается
      if (p.gone) { if (--p.gone === 0) { p.t = 0; p.y = p.f * FH; } else p.fy = (p.fy || 0) + 5; continue; } const nx = p.x0 + Math.sin(g.t * .03 + p.i * 3) * 12, q = nx - p.x; p.x = nx; if (h.on === p) { h.x += q; if (++p.t === 24) Sound.sfx.clank(); if (p.t > g.L.hold * (1 + (g.ease || 0) * .2)) { p.gone = 100; p.fy = 0; h.on = null; Sound.sfx.slam(); K.shake(5); K.pop('ОЙ!', p.x + p.w / 2, sy(p.y) - 10, '#ffd84a'); } } else if (p.t > 0) p.t--; }
    if (ctl) { h.vx = near(h.vx, d * VX, h.on ? (d ? .42 : .5) : d ? (h.vx * d < 0 ? .5 : .3) : .12); if (d) h.face = d; } if (d && h.on) h.walk += Math.abs(h.vx);
    h.x = clamp(h.x + h.vx, 62, 418);
    if (h.sagT > 0) { h.on.sag = Math.min(10, h.on.sag + 2.4); h.y = h.on.y - h.on.sag; const hot = jp || h.buf; if (hot) h.boost = 1; if (!--h.sagT) { const b = h.boost; h.boost = 0; h.y = h.on.y; jump(h, b ? 9.9 : 9.1); Sound.sfx.jump(); if (b) K.pop('ЭХ!', h.x, sy(h.y) - 52, '#a8e85c'); } }
    else {
      if (h.on) { if (!on(h.on, h.x, EDGE + 1)) { h.on = null; h.vy = 0; } else { h.coy = COY; h.y = h.on.y; h.vy = 0; } } else if (h.coy > 0) h.coy--;
      if (ctl && h.buf > 0 && (h.on || h.coy > 0)) { jump(h); Sound.sfx.jump(); for (let i = 0; i < 4; i++) K.part(h.x, 0, 0, 0, '#ffe8c0', { life: 1 }); }
      if (!h.on) {
        const py = h.y; h.y += h.vy; h.vy = Math.max(-7.5, h.vy - (h.vy > 0 ? GU : GD)); const m = EDGE + (g.ease || 0) * 2;
        if (h.vy <= 0) { let to = null; for (const p of g.P) if (solid(p) && h.y <= p.y && py >= p.y - SNAP && on(p, h.x, m) && (!to || p.y > to.y)) to = p; if (to) land(to); }
        if (!h.on && h.y < h.last.y - FH * 2.35 && h.last.f > 2) return drop(); if (h.y < 0) { h.y = 0; land(g.P[0]); }
      }
    }
    if (g.st !== 'play') return; baskStep(); samStep(); cockStep();
    for (const b of g.bub) if (!b.off && Math.abs(b.x - h.x) < 17 && b.y > h.y - 8 && b.y < h.y + 50) { b.off = 1; g.got++; Sound.sfx.pick(g.got % 12); K.burst(b.x, sy(b.y), 8, ['#ffd888', '#e8a040', '#ffffff'], 1.4); }
    if (h.sq > 0) h.sq = Math.max(0, h.sq - 1); else if (h.sq < 0) h.sq++; h.idle = d || !h.on ? 0 : h.idle + 1;
    // Куда попадёшь: на земле — если прыгнуть сейчас, в воздухе — по факту
    g.path = h.on && h.sagT <= 0 ? [] : null; g.aim = h.sagT > 0 ? null : seek(h, d, !!h.on, g.path);
    const base = Math.max(h.on ? h.y : Math.min(h.last.y, h.y + 40), h.y - 84), to = Math.max(0, base - 58); cam += (to - cam) * (h.y < cam + 30 ? .2 : .085);
    for (const f in g.scn) if (h.y > (f - (f === '29' ? 3.6 : 2.6)) * FH && !g.seen[f]) g.seen[f] = g.t;
    if (nikTalks()) for (const f in g.seen) g.seen[f]++; // пока говорит Никита, окна молчат и ждут своей очереди
  }
  function cryStep() { // двадцатый этаж: можно поплакать, часы стоят
    const h = g.h, t = ++g.ct; h.on = g.P.find(p => p.f === 20 && p.i === 0); h.y = h.on.y; if (t < 24) h.x = lerp(h.x, 250, .15); cam += (h.y - 58 - cam) * .085; if (t > 24 && t < 122 && t % 7 === 0) for (const s of [-1, 1]) K.part(h.x + s * 5, sy(h.y) - 30, s * (.8 + rng() * .6), -1.4, '#8ad8ff', { life: 34 }); if (t === 30 || t === 76) Sound.sfx.hic();
    if (t === 122) { Sound.sfx.item(); say2('nik', 'Спасибо. Полегчало.', 100); } if (t > 134 || t > 30 && (hit.a || hit.b)) { g.st = 'play'; h.buf = 0; h.safe = 40; h.last = h.on; }
  }
  function lateStep() { // обед кончился: корзина довозит до крыши
    const h = g.h; if (!g.lt) { g.lx = h.x; say2('men', 'Обед кончился! Садись!', 130); Sound.sfx.item(); } g.lt++; g.bask.st = 'late'; g.bask.x = near(g.bask.x, h.x - 23, 6); if (g.lt < 50) { g.bask.y = lerp(h.y - 160, h.y, g.lt / 50); return; } h.y += Math.min(9, 1 + (g.lt - 50) * .08); g.bask.y = h.y; cam = Math.max(0, h.y - 80); if (h.y >= TOP * FH) { h.y = TOP * FH; g.latePass = 1; land(g.P.find(p => p.k === 'top')); g.bask.x = 430; }
  }
  function endStep() { // терраса: записка, пауза, «дзынь», лифт вниз
    const h = g.h, t = ++g.end, go = to => { if (Math.abs(h.x - to) > 2) { h.vx = Math.sign(to - h.x) * 2.2; h.x += h.vx; h.face = Math.sign(h.vx); h.walk += 2.2; } else h.vx = 0; }; if (t < 640) cam += (TOP * FH - 50 - cam) * .08;
    if (t < 90) go(176); else if (t < 440) h.vx = 0; if (t > 90 && t < 230) h.face = 1; if (t === 96) Sound.sfx.item(); if (t === 262) h.face = -1; if (t === 330) { Sound.sfx.crystal(); } if (t === 352) h.face = 1; if (t === 356) g.lift = { who: 'end', s: 'О! Изобрели. Пока вы шли.', t: 0, n: 130 };
    if (t >= 440 && t < 540) go(352); if (t === 545) { Sound.sfx.clank(); K.shake(3); } if (t === 575) { Sound.sfx.slam(); Sound.sfx.tape(); K.shake(7); K.burst(352, 60, 16, ['#e8d0a0', '#ffffff'], 2); say2('nik', 'Всё равно быстрее!', 120); } if (t > 575) { g.dropY = Math.pow(t - 575, 2) * .22; h.vx = 0; }
    if (t > 690 || t > 110 && (hit.a || hit.b || hit.ok)) finish();
  }
  // Три звезды: быстро, почти без падений и с бубликами. Бублики уводят с короткой дороги, в этом и выбор
  const rate = s => { const L = g.L, need = g.bubN - Math.round(g.bub.filter(b => !b.off && b.y > g.h.y).length); return g.latePass || s > L.s2 || g.falls > 6 ? 1 : s <= L.s3 && g.falls <= 1 && g.got >= Math.round(need * .75) ? 3 : 2; };
  function finish() {
    const s = Math.round(g.clock / 60), L = g.L, st = rate(s);
    Mini2.izba.over = { stars: st, note: (st === 2 ? '' : tr(NOTE[st]) + '. ') + tr('Время') + ': ' + clk(s) + '. ' + tr('Бубликов') + ': ' + g.got + '/' + g.bubN + (st === 2 ? '. ' + tr('3★ за бублики') : ''), reward: { rub: 30 + st * 30 + g.got * 2, ...(st > 1 ? { charge: { flasks: st - 1 } } : {}) } };
  }
  const clk = s => (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0');

  // ================= Рисование =================
  const img = (i, x, y) => c.drawImage(i, Math.round(x), Math.round(y)), box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  function backdrop() {
    c.drawImage(A.sky, 0, Math.round(-290 + Math.min(1, cam / 2150) * 290)); const t = g.t, k = cam / 2150;
    c.fillStyle = '#fff4b0'; c.beginPath(); const sx = 438, sY = 66 + k * 40; for (const [r, col] of [[17, '#fff0a0'], [13, '#fffbe0']]) { c.fillStyle = col; for (let y = -r; y <= r; y += 2) { const w = Math.round(Math.sqrt(r * r - y * y) / 2) * 2; c.fillRect(sx - w, Math.round(sY + y), w * 2, 2); } }
    img(A.far, 0, 96 + cam * .046); const ry = 172 + cam * .1; if (ry < 270) img(A.river, 0, ry);
    for (let i = 0; i < 16; i++) { const a = 330 + i * 118, im = A.cloud1[i % 3], sp = .1 + (i % 3) * .06, y = 200 - (a * .62 - cam * .55), x = ((i * 197 + t * sp) % 620) - 130; if (y > -40 && y < 270) img(im, x, y); }
    if (cam > 1000) { const u = Math.min(1, (cam - 1000) / 700); img(A.deck, 0, -100 + u * 318 + Math.max(0, cam - 1700) * .03); }
    const vy = 158 + cam * .5; if (vy < 270) img(A.village, 0, vy);
    // Птицы косяком на верхних этажах
    if (cam > 1400) for (let i = 0; i < 9; i++) { const x = ((t * .9 + i * 15 + 60) % 700) - 100, y = 60 + Math.abs(i - 4) * 7 + (1980 - cam) * -.12 + Math.sin(t * .03) * 4; img(A.bird[(t + i * 5 >> 3) & 1], x, y); }
  }
  // Окно со сценкой: y — экранная высота пола этажа
  const bark = (s, x, y, n = 16) => { const ls = wrap(s, n), w = Math.max(...ls.map(l => l.length)) * 8 + 12, h = ls.length * 10 + 8, X = Math.round(x - w / 2), Y = y - 7 - h; box(X - 1, Y - 1, w + 2, h + 2, INK); box(X, Y, w, h, '#f4ead0'); for (let i = 0; i < 9; i++) box(X + 3 + rnd(i) * (w - 16), Y + 2 + rnd(i + 5) * (h - 6), 9, 1, '#cfc0a0'); box(X, Y + h - 2, w, 2, '#c8b48c'); box(x - 2, Y - 2, 4, 4, '#6a6a7a'); ls.forEach((l, i) => text(c, l, x, Y + 4 + i * 10, '#5a2a1c', { align: 'center' })); };
  const DUR = 84;
  function scene2(q, y) {
    const [f, x, id, L] = q, t = g.t, seen = g.seen[f], age = seen ? t - seen : 0, n = L.length, i0 = age ? Math.floor(age / DUR) % (n + 1) : -1, li = n < 2 ? 0 : Math.min(i0, n - 1), talkN = age && age % DUR < 60 && (t >> 3) & 1 ? 1 : 0, by = y - 39, wideW = ['heat', 'nail', 'fix', 'loan', 'fire', 'snake', 'stove', 'trash', 'view', 'gusli'].includes(id), wy = y - 49;
    const B = (a, dx, me = 0, dy = 0) => c.drawImage(A[a][li === me ? talkN : 0], 0, 0, 32, 26 - dy, Math.round(x + dx - 16), Math.round(by + 1 + dy), 32, 26 - dy), arm = (x0, y0, x1, y1, col = '#f0e4cc') => { const N = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2); for (const [w, k] of [[6, INK], [4, col]]) for (let i = 0; i <= N; i++) box(lerp(x0, x1, i / N) - w / 2, lerp(y0, y1, i / N) - w / 2, w, w, k); box(x1 - 2, y1 - 2, 4, 4, SK); }, puff = (px, py, n, col, sp = .5) => { for (let i = 0; i < n; i++) { const u = (t * sp + i * 60 / n) % 60, r = 3 + u / 9; c.globalAlpha = .8 - u / 85; box(px + Math.sin(u * .1 + i) * 5 - r, py - u * .6, r * 2, r * 1.7, i & 1 ? col : '#8a8490'); } c.globalAlpha = 1; };
    img(wideW ? A.wide : A.open[f % 4], x - (wideW ? 45 : 30), wy);
    if (id === 'peck') { B('gran2', 0); const k = t % 70 < 40 ? (t >> 1) & 1 : 0; img(A.peck[k], 384, y - 60); if (k && t % 4 === 0) K.part(386, y - 50, -1 - rng(), -.6, '#ffe0a0', { life: 14 }); box(360, y - 18, 26, 12, INK); box(361, y - 17, 24, 10, '#d0483a'); box(361, y - 13, 24, 1, '#8a2a20'); box(368, y - 22, 10, 4, INK); box(371, y - 14, 4, 3, '#ffd84a'); box(382, y - 24, 2, 8, '#c8d0e0'); }
    else if (id === 'hay') { B('gran', 0); for (let i = 0; i < 3; i++) { const u = (t + i * 46) % 138; if (u < 92) { const k = u / 92, px = lerp(x + 10, 428, k), py = lerp(y - 26, sy(0) - 18, k * k) - Math.sin(Math.min(1, k * 2.4) * Math.PI) * 18; c.save(); c.translate(Math.round(px), Math.round(py)); c.rotate(k * 5); c.drawImage(A.leap[i], -11, -12); c.restore(); } } }
    else if (id === 'heat') { box(x + 4, y - 34, 28, 26, '#fff8ea'); box(x + 8, y - 24, 20, 16, INK); for (let i = 0; i < 4; i++) box(x + 10 + i * 4, y - 9 - 5 - Math.abs(Math.sin(t * .2 + i)) * 8, 4, 12, i & 1 ? '#ffd84a' : '#e86a2a'); B('red', -16, 1); const u = Math.sin(t * .22) * 7; box(x - 8 + u, y - 17, 26, 6, INK); box(x - 7 + u, y - 16, 24, 3, '#d0d8e8'); if (t % 6 === 0) K.part(x + 14, y - 12, rng() - .5, .4, '#ffe0a0', { life: 26 }); puff(x + 44, y - 50, 4, '#5a5460'); }
    else if (id === 'seven') { c.save(); c.translate(x, by + 22 + Math.sin(t * .05) * 2); c.rotate(.5); c.drawImage(A.dark[talkN], -16, -16); c.restore(); arm(x - 18, y - 13, x - 8, y - 10); }
    else if (id === 'nail') { B('old', -18, 0); B('wife', 20, 1); box(x - 14, y - 34, 26, 20, INK); box(x - 13, y - 33, 24, 18, '#ffd84a'); box(x - 11, y - 31, 20, 14, '#6fb8e8'); box(x - 11, y - 22, 20, 5, '#5a9a40'); box(x - 4, y - 27, 7, 6, '#b0743c'); box(x + 4, y - 30, 3, 3, '#fff4a0'); box(x - 17, y - 25, 5, 5, SK); box(x + 9, y - 19, 5, 5, SK); }
    else if (id === 'bear') { c.drawImage(A.bear[talkN], 0, 0, 38, 27, x - 19, y - 39, 38, 27); const u = Math.sin(t * .15) * 4; box(x + 16 + u, y - 40, 3, 26, INK); box(x + 17 + u, y - 39, 1, 24, '#d8a050'); box(x + 12 + u * 1.4, y - 16, 11, 10, INK); box(x + 13 + u * 1.4, y - 15, 9, 8, '#ffe07a'); for (let i = 0; i < 4; i++) box(x + 14 + i * 2 + u * 1.4, y - 12, 1, 5, '#c08c30'); }
    else if (id === 'tel') { B(f === 12 ? 'blond' : f === 21 ? 'dark' : 'wife', 0, 0, 3); const m = t >> 3 & 1; arm(x - 14, y - 14, x - 7, y - 17); arm(x + 14, y - 14, x + 7, y - 17); if (age && t % 60 < 40) for (let i = 0; i < 3; i++) { box(x - 5 - i * 3, y - 3 + i * 6 + m, 10 + i * 6, 2, i & 1 ? '#ffffff' : '#ffd84a'); } }
    else if (id === 'fix') { box(x - 32, y - 28, 26, 20, '#fff8ea'); box(x - 27, y - 20, 16, 12, INK); puff(x - 18, y - 22, 6, '#3a343c'); B('gran', -4, 0, 4); B('brown', 20, 1); arm(x + 30, y - 16, x + 27, y - 27, '#e8d0a0'); box(x + 26, y - 32, 2, 4, SK); }
    else if (id === 'loan') { B('blond', -16); B('wife', 15); arm(x + 6, y - 12, x - 4, y - 14, '#c8e0a8'); const u = Math.sin(t * .1) * 2; for (const [a, b] of [[0, 0], [-2, -2], [2, -2]]) box(x - 1 + a, y - 38 + b + u, 3, 3, '#ff6a7a'); }
    else if (id === 'fire') { B('fire', -18, 0); B('old', 19, 1); box(x - 6, y - 19, 13, 11, INK); box(x - 5, y - 18, 11, 9, '#8aa8c8'); box(x - 5, y - 18, 11, 2, '#6cc4f0'); arm(x + 30, y - 14, x + 32, y - 25); box(x + 31, y - 35, 2, 9, '#d8a050'); const k = t >> 2 & 1; box(x + 29, y - 42 - k, 6, 8, '#e86a2a'); box(x + 31, y - 40 - k, 3, 6, '#ffe07a'); }
    else if (id === 'snake') { for (let i = 0; i < 3; i++) { const m = li === i + 1, sw = Math.sin(t * .05 + i * 2) * 2; c.drawImage(A.head3[m ? talkN : 0], 0, 0, 24, 32 + (m ? 3 : 0), x - 34 + i * 17 + sw, y - 40 - (m ? 3 : 0), 24, 32 + (m ? 3 : 0)); } B('lady', 27, 0, 5); }
    else if (id === 'boris') { const near2 = g.h.last.f > 22, u = near2 ? 0 : Math.sin(t * .08) * .25; c.drawImage(ART.goat.walk[0], 16, 0, 28, 28, x - 18, y - 37, 28, 28); c.save(); c.translate(x + 14, y - 22); c.rotate(.3 + u); box(-6, -5, 11, 9, INK); box(-5, -4, 9, 7, '#4a9ab8'); box(5, -3, 8, 2, '#4a9ab8'); c.restore(); for (let i = 0; i < 3; i++) { box(x + 18 + i * 5, y - 15 - (i & 1) * 2, 3, 8, '#4a9a4a'); box(x + 17 + i * 5, y - 18 - (i & 1) * 2, 5, 4, '#ff6a7a'); } box(x + 16, y - 9, 18, 5, '#a8543a'); if (!near2 && t % 5 === 0) K.part(x + 26, y - 22, .4, .6, '#8ad8ff', { life: 14 }); if (near2) text(c, '!', x - 22, y - 48, '#ffd84a', { line: INK }); }
    else if (id === 'stove') { img(A.oven, x - 32, y - 47); for (const d of [-36, 0, 35]) { box(x + d - 2, y - 20, 4, 15, INK); box(x + d - 1, y - 19, 2, 13, '#ffd84a'); } for (let i = -34; i < 34; i += 2) box(x + i, y - 17 + Math.abs(Math.sin((i + 34) / 35 * Math.PI)) * 5, 2, 2, '#e8303a'); B('lady', 58, 0); }
    else if (id === 'trash') { const j = li === 1 ? (t >> 1 & 1) : 0; B('wife', -18, 0); B('red', 19 + j, 1); arm(x - 8, y - 14, x + 1, y - 22, '#c8e0a8'); box(x - 5, y - 24, 13, 12, INK); box(x - 4, y - 23, 11, 10, '#8a94a8'); box(x - 3, y - 27, 4, 4, '#a8e070'); box(x + 2, y - 26, 5, 3, '#ffd8a0'); }
    else if (id === 'count') { B('old', 0); const n2 = Math.min(23, age / 9 | 0); for (let i = 0; i < 23; i++) if (i < n2) { box(172 + (i % 12) * 7, y - 17 + (i / 12 | 0) * 7, 2, 5, '#2c1810'); if (i % 5 === 4) for (let k = 0; k < 6; k++) box(172 + (i % 12) * 7 - 24 + k * 5, y - 14 + (i / 12 | 0) * 7 - k * .5, 5, 1, '#2c1810'); } arm(x + 14, y - 14, x + 28 + (t >> 3 & 1) * 2, y - 16); }
    else if (id === 'elk') { const j = Math.sin(t * .05) * 1.5; img(A.elk[talkN], x - 37, y - 56 + j); box(x - 20, y - 11, 40, 4, '#5a3426'); for (const d of [-14, 9]) { box(x + d - 1, y - 15, 8, 9, INK); box(x + d, y - 14, 6, 7, '#54321f'); } }
    else if (id === 'cloud') { const u = Math.sin(t * .04) * 5; B('gran', 8); img(A.cloud1[1], x - 62 + u, y - 40); const w = Math.sin(t * .3) * 6; box(x - 10 + w, y - 34, 24, 3, INK); box(x - 9 + w, y - 33, 22, 1, '#d8a050'); box(x - 18 + w, y - 38, 10, 11, INK); box(x - 17 + w, y - 37, 8, 9, '#ffe07a'); }
    else if (id === 'stork') { B('gran2', 0); const px = (t * 1.3 % 620) - 70; img(A.stork[t >> 4 & 1], px, y - 58 + Math.sin(t * .05) * 4); for (let i = 0; i < 26; i++) box(px + 26, y - 38 + i * 1.4, 1, 2, '#e8d0a0'); for (let i = -20; i < 24; i += 2) box(px + 26 + i, y - 2 + Math.cos(i * .08) * 2, 2, 1, '#e8d0a0'); img(A.wash[1][t >> 4 & 1], px + 2, y - 2); img(A.wash[0][t >> 4 & 1], px + 26, y - 2); }
    else if (id === 'kid') { B('kid', 0); const u = Math.sin(t * .07) * 7; arm(x + 8, y - 14, x + 15 + u * .4, y - 34, '#5a9ad8'); box(x + 9 + u * .4, y - 48, 13, 13, INK); box(x + 10 + u * .4, y - 47, 11, 11, '#f4ead0'); box(x + 12 + u * .4, y - 44, 7, 1, '#8a5a3a'); box(x + 12 + u * .4, y - 41, 5, 1, '#8a5a3a'); }
    else if (id === 'gusli') { B('blond', -16, 9); B('gran', 20, 0); box(x - 32, y - 20, 34, 11, INK); box(x - 31, y - 19, 32, 9, '#d89a50'); for (let i = 0; i < 4; i++) box(x - 29, y - 18 + i * 2, 28, 1, '#fff4c0'); arm(x - 26, y - 12, x - 18 + Math.sin(t * .3) * 6, y - 17); for (let i = 0; i < 2; i++) { const u = (t + i * 30) % 60; text(c, '♪', x - 34 + i * 9, y - 36 - u * .3, '#ffd84a', { line: INK }); } }
    else if (id === 'view') { B('old', -16, 0, 2); B('dark', 16, 0, 2); }
    if (!seen) return; if (id === 'hay' && t % 138 > 92 && t % 46 < 14) K.part(428 + rng() * 30 - 15, sy(0) - 14, rng() - .5, -1.6, '#ffe07a', { life: 22 });
    if (!age || nikTalks()) return; const ls = wrap(L[li], id === 'stove' ? 18 : 22).slice(0, 4), w = Math.max(...ls.map(l => l.length)) * 8 + 10, hh = ls.length * 10 + 6, off = id === 'stove' ? 76 : id === 'elk' ? 42 : wideW ? 50 : 36, [X, Y, left] = place(f, x, off, w, hh, id === 'count' ? y - 21 - hh : y - 28 - (hh >> 1)); bubs.push([ls, X, Y, w, hh, Math.min(1, (age % DUR + (li === n - 1 && i0 > li ? 9 : 0) + (n < 2 ? age : 0)) / 8), left]);
  }
  // Место облачка у окна: слева или справа, чуть выше или ниже. Берём то, где его не закроют герой, петух, соседнее облачко и бревно; меняем не чаще раза в полсекунды
  let spots = {}, taken = [], bubs = []; // bubs рисуем после стен и брёвен, под героем
  function place(f, x, off, w, hh, Y0) {
    const h = g.h, hy = sy(h.y), over = (X, Y, a, b, p, q) => Math.max(0, Math.min(X + w, p) - Math.max(X, a)) * Math.max(0, Math.min(Y + hh, q) - Math.max(Y, b)), list = [];
    for (const left of x > 240 ? [true, false] : [false, true]) for (const dy of [0, -12, 12, -28, 24]) { const X = left ? x - off - w : x + off; if (X < 4 || X + w > 476) continue; const Y = Y0 + dy; let k = (left === x > 240 ? 0 : 60) + Math.abs(dy) * 2 + over(X, Y, h.x - 20, hy - 56, h.x + 20, hy + 6) * 5 + over(X, Y, 0, -90, 480, 16) * 2; for (const q of g.cock) k += over(X, Y, q.x - 16, sy(q.y) - 46, q.x + 16, sy(q.y)) * 3; for (const q of taken) k += over(X, Y, ...q) * 4; for (const p of g.P) if (p.k !== 'gnd' && p.k !== 'top' && !p.gone) k += over(X, Y, p.x, sy(p.y) - 4, p.x + p.w, sy(p.y) + 14) * 3; list.push({ id: left + ':' + dy, X, Y, left, k }); }
    if (!list.length) { const left = x > 240; return [left ? x - off - w : x + off, Y0, left]; }
    const best = list.reduce((a, b) => b.k < a.k ? b : a), was = spots[f], cur = was && list.find(q => q.id === was.id), r = cur && (cur.k <= best.k + 120 || g.t - was.t < 30 && g.t >= was.t) ? cur : best; if (!cur || r !== cur) spots[f] = { id: r.id, t: g.t }; taken.push([r.X, r.Y, r.X + w, r.Y + hh]); return [r.X, r.Y, r.left];
  }
  function bubW(ls, X, Y, w, h, k, left) { if (k < 1) { box(X + w * (1 - k) / 2, Y + h * (1 - k) / 2, w * k, h * k, '#fff4dc'); return; } box(X - 1, Y - 1, w + 2, h + 2, INK); box(X, Y, w, h, '#fff4dc'); box(X, Y + h - 2, w, 2, '#e0c8a0'); const q = left ? X + w : X - 5; box(q, Y + (h >> 1) - 3, 5, 6, INK); box(left ? q - 1 : q + 1, Y + (h >> 1) - 2, 5, 4, '#fff4dc'); ls.forEach((l, i) => text(c, l, X + 5, Y + 4 + i * 10, '#2a1c30')); }
  // Облачко над героем и прочими
  function under(s, x, y) { const ls = wrap(s, 24), w = Math.max(...ls.map(l => l.length)) * 8 + 10, h = ls.length * 10 + 6, X = clamp(Math.round(x - w / 2), 4, VW - w - 4), Y = Math.min(268 - h, Math.round(y)), q = clamp(Math.round(x), X + 6, X + w - 8); box(X - 1, Y - 1, w + 2, h + 2, INK); box(q - 3, Y - 5, 6, 5, INK); box(X, Y, w, h, '#fff4dc'); box(q - 2, Y - 4, 4, 5, '#fff4dc'); ls.forEach((l, i) => text(c, l, X + 5, Y + 4 + i * 10, '#2a1c30')); }
  function tip(s, x, y, u = 1) { const ls = wrap(s, 24), w = Math.max(...ls.map(l => l.length)) * 8 + 10, h = ls.length * 10 + 6, X = clamp(Math.round(x - w / 2), 4, VW - w - 4), Y = Math.max(20, Math.round(y - h)); if (u < 5) return; box(X - 1, Y - 1, w + 2, h + 2, INK); box(clamp(Math.round(x) - 3, X + 2, X + w - 8), Y + h, 6, 4, INK); box(X, Y, w, h, '#fff4dc'); box(clamp(Math.round(x) - 2, X + 3, X + w - 7), Y + h - 1, 4, 4, '#fff4dc'); ls.forEach((l, i) => text(c, l, X + 5, Y + 4 + i * 10, '#2a1c30')); }
  function facade() { const t = g.t; taken = []; bubs = [];
    const f0 = Math.max(0, Math.floor((cam - 40) / FH)), f1 = Math.min(TOP - 1, Math.ceil((cam + GY) / FH));
    for (let f = f0; f <= f1; f++) {
      const y = sy(f * FH), n = Math.min(3, f / 10 | 0); img(A.wall[n], 78, y - FH); box(90, y - FH, 300, 3, 'rgba(20,8,16,.28)'); if (f % 10 === 0 && f) { box(86, y - 3, 308, 6, INK); box(87, y - 2, 306, 4, '#fff0d0'); for (let x = 90; x < 390; x += 8) box(x, y - 1, 4, 2, '#d0483a'); }
      const q = g.scn[f], sg = SIGN.find(z => z[0] === f), sm = g.sam.find(s => s.f === f), used = []; if (sm) samWin(sm, y); if (q) scene2(q, y); if (f === 6) hole(y); if (sg) bark(sg[2], sg[1], y, sg[3]); if (f === 20) { box(230, y - 14, 58, 5, INK); box(231, y - 13, 56, 3, '#f0c078'); for (const x of [236, 278]) { box(x, y - 9, 5, 9, INK); box(x + 1, y - 9, 3, 8, '#a86a34'); } }
      if (f && !q) for (const x of [126, 240, 354]) { if (sm && Math.abs(sm.x - x) < 58 || sg && x < (sg[3] ? 300 : 250) || f === 6 && x < 300 || f === 20 || rnd(f * 3 + x) < .22) continue; used.push(x); img(A.win[(f + x) % 4], x - 22, y - 46); if (rnd(f + x * 2) > .55) { box(x - 9, y - 12, 18, 5, '#a8543a'); for (let i = 0; i < 4; i++) { box(x - 8 + i * 5, y - 17 - (i & 1) * 2, 3, 5, '#4a9a4a'); box(x - 8 + i * 5, y - 19 - (i & 1) * 2, 4, 4, i & 1 ? '#ff6a7a' : '#ffb0c0'); } } }
      if (f && f !== 6) { box(92, y - 13, f > 9 ? 21 : 13, 12, INK); box(93, y - 12, f > 9 ? 19 : 11, 10, '#3c5a9a'); text(c, '' + f, 95, y - 11, '#ffffff'); }
      if (!f) { img(A.door, 210, y - 62); bark('СДАНА В 1147 ГОДУ. НЕДОДЕЛКИ УСТРАНЯЮТСЯ', 144, y - 2); if (g.st === 'end') return; img(A.win[2], 338, y - 48); c.drawImage(A.door2[g.lift && g.lift.who === 'door' ? t >> 3 & 1 : 0], 286, y - 36); box(288, y - 9, 30, 9, INK); box(289, y - 8, 28, 7, '#c88a48'); box(289, y - 8, 28, 2, '#ffe09a'); }
    }
    if (f1 >= TOP - 1) roof();
  }
  function hole(y) { // шестым этажом топит пятый: в стене выпил
    box(150, y - 46, 118, 40, '#241418'); for (let i = 0; i < 5; i++) { const y0 = y - 46 + i * 8; box(150 - rnd(i) * 14, y0, 16 + rnd(i) * 10, 7, '#a3744a'); box(258 - rnd(i + 5) * 12, y0, 26, 7, '#a3744a'); box(164 + rnd(i) * -4, y0 + 1, 3, 5, '#ffdc94'); box(256 - rnd(i + 5) * 12, y0 + 1, 3, 5, '#ffdc94'); } box(196, y - 20, 34, 3, '#6a4a34'); box(200, y - 17, 3, 11, '#6a4a34'); box(222, y - 17, 3, 11, '#6a4a34');
  }
  function samWin(s, y) {
    const w = s.st === 'warn', p = s.st === 'pour', t = g.t; img(A.open[2], s.x - 30, y - 49); if (s.st !== 'rest') { c.drawImage(A.gran2[1], 0, 0, 32, 26, s.x - 16, y - 38, 32, 26); const r = p ? .9 : Math.min(.5, s.t * .012), j = w && s.t & 2 ? 1 : 0; c.save(); c.translate(s.x + j, y - 20); c.rotate(r); c.drawImage(A.sam, -13, -14); c.restore(); if (t % 6 === 0) K.part(s.x + (rng() - .5) * 10, y - 34, 0, -.7, '#ffffff', { life: 24, g: -.01, a: .8, s: 3 }); } else c.drawImage(A.sam, s.x - 13, y - 36);
    if (w) { const n = s.t & 8; box(s.x - 1, y - 8, 2, 104, n ? 'rgba(255,90,70,.75)' : 'rgba(255,220,120,.55)'); for (let i = 0; i < 3; i++) box(s.x - 2, y - 6 + (s.t * 3 + i * 34) % 100, 4, 5, '#c8f0ff'); }
  }
  function stream() { for (const s of g.sam) if (s.st === 'pour' && s.y0 !== undefined) { const a = sy(s.f * FH + 10), b = sy(s.y0), t = g.t, w = g.L.pour - s.t < 8 ? 6 : 16; box(s.x - w / 2 - 1, a, w + 2, b - a, '#2a6aa8'); box(s.x - w / 2, a, w, b - a, '#6cc4f0'); box(s.x - w / 2 + 2, a, 3, b - a, '#d8f8ff'); for (let i = 0; i < 6; i++) box(s.x - 2 + (i % 3) * 3, a + (t * 7 + i * 23) % Math.max(1, b - a - 6), 2, 7, '#ffffff'); for (let i = 0; i < 5; i++) { const u = (t * 2 + i * 9) % 24; box(s.x - 12 + i * 5, b - 2 - u * .5, 4, 3, i & 1 ? '#ffffff' : '#a8e4ff'); } } }
  function roof() { // чердак без стен: печь, конёк, записка
    const y = sy(TOP * FH); for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const x = 240 + s * (182 - i * 2), Y = y + 6 - i * 1.8; box(x - (s > 0 ? 2 : 0), Y - 2, 3, 15, INK); box(x - (s > 0 ? 2 : 0), Y - 1, 3, 4, '#fff0c0'); box(x - (s > 0 ? 2 : 0), Y + 3, 3, 6, '#d89a50'); box(x - (s > 0 ? 2 : 0), Y + 9, 3, 3, '#8c5428'); if (i % 6 < 3) box(x, Y + 13, 3, 5, '#fff8e8'); }
    img(A.horse, 222, y - 196); box(78, y - 1, 324, 12, INK); box(79, y, 322, 10, '#d08c44'); box(79, y, 322, 3, '#ffe09a'); for (let x = 82; x < 398; x += 10) { box(x, y + 10, 8, 5, '#fff8e8'); box(x + 2, y + 15, 4, 3, '#f0d8c0'); box(x + 3, y + 12, 2, 2, '#d03a3a'); }
    for (let i = 0; i < 9; i++) box(84 + i * 35, y + 3, 2, 7, '#8c5428'); img(A.fir, 262, y - 51); img(A.lounge, 188, y - 33); box(222, y - 34, 18, 12, INK); box(223, y - 33, 16, 10, '#fffaf0'); box(225, y - 31, 10, 1, '#8a5a3a'); box(225, y - 28, 12, 1, '#8a5a3a');
  }
  function plats() {
    const aim = g.st === 'play' ? g.aim : null; for (const p of g.P) {
      const y = sy(p.y) + (p.gone ? p.fy : 0); if (y < -30 || y > 310 || p.k === 'gnd' || p.k === 'top' || p.k === 'L') continue; const hot = aim === p && p !== g.h.on;
      if (p.k === 'r') { const x0 = p.x - 4, x1 = p.x + p.w + 4, s = p.sag, mx = g.h.on === p ? g.h.x : p.x + p.w / 2; for (const x of [x0, x1]) { box(x - 3, y - 8, 6, 26, INK); box(x - 2, y - 7, 4, 24, '#c88a48'); box(x - 2, y - 7, 1, 24, '#ffe09a'); } c.lineWidth = 1; const at = x => x < mx ? s * (x - x0) / (mx - x0) : s * (x1 - x) / (x1 - mx); for (let x = x0; x < x1; x += 2) { const q = Math.round(y + at(x) + Math.sin((x - x0) / (x1 - x0) * Math.PI) * 2); box(x, q - 1, 2, 4, INK); box(x, q, 2, 2, hot ? '#ffffff' : '#ffe8b0'); } const n = Math.floor(p.w / 27); for (let i = 0; i < n; i++) { const x = p.x + 4 + i * (p.w - 24) / (n - 1 || 1) - 2; img(A.wash[(i + p.f) % 4][g.t + i * 9 >> 4 & 1], x, y + at(x + 12) + 1); } }
      else { const im = A.plat[(p.k === 'n' ? 'n' : p.k) + p.w]; box(p.x, y + 11, p.w, 5, 'rgba(16,6,14,.35)'); const sh = p.k === 'w' && (p.t > 24 || p.gone) ? (g.t & 2 ? 1 : -1) : 0; img(im, p.x - 6 + sh, y - 2 + (g.h.on === p && g.h.sq > 5 ? 1 : 0)); if (p.k === 'w') { for (const x of [p.x + 14, p.x + p.w - 14]) { box(x - 1 + sh, y - 26, 2, 25, '#e8d8a8'); box(x - 3 + sh, y - 4, 6, 4, '#d8b870'); } if (p.t > 24 && !p.gone && g.t % 4 === 0) K.part(p.x + rng() * p.w, y + 14, 0, .4, '#ffe0a0', { life: 24 }); } }
      if (hot) { const u = (g.t >> 3) & 1; box(p.x + 1, y - 1, p.w - 2, 2, u ? '#ffffff' : '#a8ff6a'); }
    }
  }
  function lift() {
    const b = g.bask, y = sy(b.y), T = g.st === 'end' ? -20 : sy(24 * FH) - 36; if (g.st === 'late' || y < 320 && y > -60) { const cx = Math.round(b.x + b.w / 2); box(cx - 1, g.st === 'late' ? -10 : T, 3, y - 28 - (g.st === 'late' ? -10 : T), INK); box(cx, g.st === 'late' ? -10 : T, 1, y - 28 - (g.st === 'late' ? -10 : T), '#e8d0a0'); for (const s of [-1, 1]) for (let i = 0; i < 28; i++) box(cx + s * i * .85, y - 28 + i, 2, 2, '#e8d0a0'); }
    // Блок на стене и двое муромлян на 24-м
    const m = sy(24 * FH); if (m > -10 && m < 330) { const wk = b.st === 'pull' && b.t % 44 < 24, lunch = b.st === 'lunch' && b.t > 10; box(296, m - 41, 52, 6, INK); box(297, m - 40, 50, 4, '#c88a48'); box(337, m - 43, 9, 10, INK); box(338, m - 42, 7, 8, '#8a94a8'); if (!lunch) { for (let i = 0; i < 100; i += 2) box(240 + i, Math.round(m - 24 - i * .12 + (wk ? 0 : Math.sin(i * .03) * 5)), 2, 2, '#e8d0a0'); } A.men.forEach((q, i) => img(q[lunch ? 2 + (g.t + i * 20 >> 4 & 1) : wk ? (b.t >> 3 & 1) : 0], 146 + i * 42, m - 45)); if (g.lift && g.lift.who === 'men') tip(g.lift.s, 200, m - 48, 9); }
    if (g.lift && g.lift.who === 'door') tip(g.lift.s, 302, sy(0) - 40, g.lift.t + 3);
  }
  const baskFront = () => { const b = g.bask, y = sy(b.y); if (y < 320 && y > -40) img(A.bask, b.x - 5, y - 17); };
  function friends() { // внизу держат покрывало
    const y = sy(0); if (y > 350) return; const f = g.st === 'fall' ? g.f : null, x = f ? f.x : 240, t = f ? f.t - f.a : 0; if (!f) { drawFriend('kir', (g.t >> 5) & 1, 40, y + 16, 1); drawFriend('ivan', g.t % 300 < 220 ? 0 : 2, 442, y + 16, -1); return; }
    const s = t > 0 && t < 46 ? 12 - Math.min(10, t * .2) : 0; const up = t > 40 && t < 60; drawFriend('kir', up ? 1 : 0, x - 58, y + 16, 1); drawFriend('ivan', up ? 1 : 0, x + 58, y + 16, -1); for (let i = 0; i < 88; i += 2) { const u = i / 87, Y = y - 14 + Math.sin(u * Math.PI) * (up ? -8 : s + 3); box(x - 44 + i, Y - 1, 2, 8, INK); box(x - 44 + i, Y, 2, 6, i % 16 < 8 ? '#ffffff' : '#e8504a'); }
  }
  function hero() {
    const h = g.h; let fr, x = h.x, y = sy(h.y) + 2 + (g.dropY || 0) - (g.st === 'cry' && g.ct > 22 && g.ct < 124 ? 12 : 0); if (h.safe > 0 && g.st === 'play' && !h.stun && h.safe & 4) return; if (g.st === 'fall') { const t = g.f.t - g.f.a; if (t <= 0 || t >= 46) { c.save(); c.translate(Math.round(x), y - 22); c.rotate(g.f.t * (t <= 0 ? .2 : -.24)); drawHeroFrame(t <= 0 ? 10 : 9, 0, 22, 1); c.restore(); if (t <= 0) for (let i = 0; i < 9; i++) box(x - 30 + rnd(i + g.t) * 60, y - 90 + rnd(i + 40 + g.t) * 60, 2, 20, 'rgba(255,255,255,.7)'); } else drawHeroFrame(11, x, y, h.face); return; }
    if (h.stun > 0) fr = 11; else if (g.st === 'cry') fr = g.ct < 22 ? 5 : g.ct < 124 ? 123 : 0; else if (g.st === 'end') fr = Math.abs(h.vx) > .5 ? 4 + (Math.floor(h.walk / 11) & 3) : g.end > 260 && g.end < 340 ? 2 : g.dropY ? 9 : 0; else if (h.sagT > 0) fr = 8; else if (!h.on) fr = h.vy > -1 ? 9 : 10; else if (Math.abs(h.vx) > .5) fr = 4 + (Math.floor(h.walk / 11) & 3); else fr = h.idle > 240 ? 2 : g.t % 170 < 8 ? 1 : 0;
    const k = h.sq / 9, sx = 1 + k * .14, sY = 1 - k * .16; c.save(); c.translate(Math.round(x), y); c.scale(sx, sY); drawHeroFrame(fr, 0, 0, h.face); c.restore();
  }
  function cocks() { for (const q of g.cock) { const y = sy(q.y); if (y < -30 || y > 320) continue; const fr = q.st === 'warn' ? 2 : q.st === 'run' || q.st === 'off' ? 3 + (g.t >> 2 & 1) : g.t + q.p.f * 7 >> 4 & 1, j = q.st === 'warn' ? (g.t & 2 ? 1 : -1) : 0; c.save(); c.translate(Math.round(q.x) + j, y); c.scale(q.face, 1); c.drawImage(A.cock[fr], -16, -28); c.restore(); if (q.st === 'warn') { text(c, '!', q.x, y - 42 - (g.t >> 2 & 1), '#ff5a4a', { align: 'center', line: '#ffffff' }); } if (q.st === 'tired') text(c, '…', q.x, y - 38, '#ffffff', { align: 'center', line: INK }); } }
  function draw() {
    const h = g.h; c.save(); c.translate(K.off(), 0); backdrop(); const gy = sy(0); if (gy < 280) img(A.ground, 0, gy); facade(); plats(); lift();
    for (const b of g.bub) if (!b.off) { const y = sy(b.y) + Math.round(Math.sin(g.t * .07 + b.x) * 2); if (y > -10 && y < 280) img(A.bub, b.x - 7, y - 6); }
    if (g.path && g.st === 'play') for (let i = 0; i < g.path.length; i += 2) { const a = g.path[i + 1]; box(g.path[i] - 1, sy(a) - 1, 3, 3, INK); box(g.path[i], sy(a), 2, 2, g.aim && g.aim !== h.on ? '#a8ff6a' : '#ffffff'); if (a < h.y - 4) break; }
    for (const q of bubs) bubW(...q);
    friends(); if (sy(0) < 290) img(A.hay, 412, sy(0) - 14); cocks(); if (g.st === 'end') liftBox(0); hero(); if (g.st === 'end') liftBox(1); if (g.st !== 'end') baskFront(); stream(); K.drawParts();
    if (g.st === 'end') endDraw(); if (g.st === 'fall') { const t = g.f.t - g.f.a; if (t < 6) { const X = g.f.x > 240 ? 130 : 350; c.save(); c.translate(X, 118); c.drawImage(A.open[0], -30, -30); c.drawImage(A.gran[g.t >> 3 & 1], 0, 0, 32, 26, -16, -19, 32, 26); c.restore(); tip(g.f.fly, X, 84, 9); } else if (t < 80) { const q = g.f.said, x = g.f.x + (q[0] === 'kir' ? -58 : 58); tip(q[1], x, t < 46 ? sy(0) - 72 : 214, 9); } }
    if (g.say && g.st === 'play' && g.say.who === 'nik' && g.h.last.f > 1) { if (g.say.t > 3) under(g.say.s, h.x, sy(h.on ? h.y : Math.min(h.y, h.last.y)) + 22); } else if (g.say && g.st !== 'fall') tip(g.say.s, g.say.who === 'men' ? g.bask.x + 23 : h.x, g.say.who === 'men' ? sy(g.bask.y) - 60 : Math.min(230, sy(h.y) - 50 + (g.dropY || 0)), g.say.t + 3);
    if (g.t < 420 && h.last.f < 2 && g.st === 'play' && !g.hop) K.key('b', 'ПРЫЖОК', 240, 246, { align: 'center', hot: 1, on: held.b });
    K.drawPops(); c.restore(); hud();
  }
  // Изобретённый лифт: деревянная кабина с вахтёром; fr — передняя стенка поверх героя
  function liftBox(fr) {
    const t = g.end; if (t < 300) return; const u = Math.min(1, (t - 300) / 30), y = sy(TOP * FH) + 80 - Math.round(80 * u * (2 - u)) + (g.dropY || 0), x = 322; if (y > 420) return;
    if (!fr) { if (!g.dropY) { box(x + 31, -10, 3, y - 58, INK); box(x + 32, -10, 1, y - 58, '#e8d0a0'); } else box(x + 32, -10, 1, 50, '#e8d0a0'); box(x, y - 70, 66, 72, INK); box(x + 2, y - 68, 62, 68, '#5a3426'); for (let i = 0; i < 6; i++) box(x + 4 + i * 10, y - 62, 8, 60, '#74463a'); c.drawImage(A.door2[g.lift && t >> 3 & 1 ? 1 : 0], x + 30, y - 40); box(x + 33, y - 13, 26, 13, '#24386f'); }
    else { box(x - 2, y - 74, 70, 10, INK); box(x - 1, y - 73, 68, 8, '#d08c44'); box(x - 1, y - 73, 68, 2, '#ffe09a'); for (let i = 0; i < 8; i++) box(x + 1 + i * 8, y - 65, 6, 4, '#fff8e8'); for (const X of [x - 2, x + 62]) { box(X, y - 66, 6, 68, INK); box(X + 1, y - 66, 4, 67, '#e8a850'); } if (t > 540) { box(x + 4, y - 14, 58, 3, '#e8a850'); box(x + 4, y - 11, 58, 1, INK); } box(x - 2, y - 1, 70, 5, INK); box(x - 1, y, 68, 3, '#d08c44'); }
  }
  function endDraw() {
    const t = g.end; if (g.lift && g.lift.who === 'end') tip(g.lift.s, 366, sy(TOP * FH) - 78, g.lift.t + 3);
    if (t > 96 && t < 262) { const k = Math.min(1, (t - 96) / 12, (262 - t) / 10), ls = wrap('«Спустился вас встречать. Вы где?»', 26), w = Math.round(236 * k), hh = Math.round((ls.length * 14 + 24) * k), X = 240 - (w >> 1), Y = 66 - (hh >> 1); box(X - 2, Y - 2, w + 4, hh + 4, INK); box(X, Y, w, hh, '#f4ead0'); if (k === 1) { for (let i = 0; i < 14; i++) box(X + 6 + rnd(i) * 206, Y + 4 + rnd(i + 7) * (hh - 8), 12, 1, '#dccfae'); ls.forEach((l, i) => text(c, l, 240, Y + 14 + i * 14, '#5a2a1c', { align: 'center' })); box(238, Y - 4, 5, 5, '#d03a3a'); } }
  }
  function hud() {
    const s = Math.floor(g.clock / 60), L = g.L, f = Math.max(0, Math.min(TOP, Math.round(g.h.last.f))), st = rate(s); box(0, 0, 480, 16, 'rgba(12,10,16,.72)'); text(c, tr('ЭТАЖ') + ' ' + f + '/40', 6, 4, '#fff4dc'); box(112, 6, 122, 5, '#3a2a3a'); box(112, 6, Math.round(122 * f / TOP), 5, '#a8e85c'); img(A.bub, 246, 2); text(c, '' + g.got, 264, 4, '#ffd888'); starRow(330, 4, st); text(c, clk(s), 474, 4, st === 3 ? '#a8e85c' : st === 2 ? '#ffd84a' : '#fff4dc', { align: 'right' });
  }
  // Палец по картинке тоже прыгает: стик слева ведёт, правая рука свободна
  const touch = (x, y, id, ph) => { if (ph === 'down') { hit.b = 1; held.b = 1; } else if (ph === 'up') held.b = 0; };
  Mini2.izba = { name: 'СОРОК ЭТАЖЕЙ', prize: 'Награда: рубли и фляжки в следующий бой', rules1: ['{l} {r} беги, {b} прыгай.', 'Илья Муромец живёт на сороковом этаже.'], rules: ['{l} {r} беги, {b} прыгай.', 'Упал: друзья поймают и подбросят.'], get music() { return Sound.SONGS.m_izba ? 'm_izba' : 'm_run'; }, bg: '#5a3426', over: null, start, step, draw, touch, seek, words: [...[...SCN, ...SCN2].flatMap(q => q[3]), ...SIGN.map(q => q[2]), ...Object.values(NIK), ...FLY, ...CATCH.map(q => q[1]), ...NOTE.slice(1)], fits: [...[...SCN, ...SCN2].flatMap(q => q[3].map(l => [l, q[2] === 'stove' ? 18 : 22, 4])), ...SIGN.map(q => [q[2], q[3] || 16, q[3] ? 2 : 4])], get g() { return g; }, FH, TOP, get cam() { return cam; }, set cam(v) { cam = v; } };
})();
addTR(`СОРОК ЭТАЖЕЙ|FORTY FLOORS|CUARENTA PISOS
{l} {r} беги, {b} прыгай.|{l} {r} run, {b} jump.|{l} {r} corre, {b} salta.
Илья Муромец живёт на сороковом этаже.|Ilya Muromets lives on the fortieth floor.|Iliá Múromets vive en el piso cuarenta.
Упал: друзья поймают и подбросят.|If you fall, friends catch you and toss you back.|Si caes, tus amigos te atrapan y te lanzan.
ГОРЯЧЕЙ ВОДЫ НЕ БУДЕТ. И НЕ БЫЛО.|NO HOT WATER. THERE NEVER WAS.|NO HABRÁ AGUA CALIENTE. NI HUBO.
ЭТАЖ|FLOOR|PISO
 ЭТАЖ!|TH FLOOR!|.º PISO
ПРЫЖОК|JUMP|SALTA
И — раз!|And — heave!|¡Y — tira!
Обед!|Lunch!|¡A comer!
Обед кончился! Садись!|Lunch is over! Hop in!|¡Se acabó la comida! ¡Sube!
А писали: не будет!|The sign said no hot water!|¡Decían que no habría!
КИПЯТОК!|HOT!|¡QUEMA!
Меня петух выселил!|Evicted by a rooster!|¡Me ha echado un gallo!
КО-КО!|CLUCK!|¡COCOCÓ!
КУДАХ!|SQUAWK!|¡QUIQUIRÍ!
ЭХ!|WHEE!|¡EPA!
ОЙ!|OOPS!|¡UY!
Поймал! Ещё подход!|Got him! One more set!|¡Lo tengo! ¡Otra serie!
Наверх — это туда.|Up is that way.|Arriba es por allí.
Норма: сорок этажей!|Target: forty floors!|¡Objetivo: cuarenta pisos!
Ты потяжелел. Или я устал.|You got heavier. Or I got tired.|Pesas más. O estoy cansado.
Падений|Falls|Caídas
СДАНА В 1147 ГОДУ. НЕДОДЕЛКИ УСТРАНЯЮТСЯ|BUILT IN 1147. SNAGS BEING FIXED|ENTREGADA EN 1147. REMATES EN CURSO
20 ЭТАЖ. МОЖНО ПОПЛАКАТЬ|FLOOR 20. CRYING PERMITTED|PISO 20. SE PERMITE LLORAR
МЕДВЕДЬ С 11-ГО НЕ КУСАЕТСЯ. ОН ОБНИМАЕТСЯ|THE BEAR ON 11 DOESN'T BITE. HE HUGS|EL OSO DEL 11 NO MUERDE. ABRAZA
39: СДАЁТСЯ. ОСТОРОЖНО, СВЕРХУ ШУТЯТ|39: TO LET. BEWARE: JOKES UPSTAIRS|39: SE ALQUILA. OJO: ARRIBA CUENTAN CHISTES
Сорок этажей! Деревянных! А лифт где?!|Forty floors! Wooden ones! Where's the lift?!|¡Cuarenta pisos! ¡De madera! ¿Y el ascensor?
Лифт ещё не изобрели.|Lift's not been invented yet.|El ascensor aún no se ha inventado.
Сосед! Девять вечера! Хватит долбить!|Neighbour! It's nine! Stop drilling!|¡Vecino! ¡Son las nueve! ¡Deje el taladro!
Спасайтесь! Лось влез!|Run! A goat ate a bear!|¡Huid! ¡Se acaba el sol!
Чем топите?|What are you burning?|¿Con qué calentáis?
Шестым этажом.|The sixth floor.|Con el sexto piso.
Мы вроде вчера выше жили…|Weren't we higher up yesterday?|¿Ayer no vivíamos más arriba?
Построено без единого гвоздя!|Built without a single nail!|¡Construido sin un solo clavo!
Вот и держи теперь картину!|So keep holding that picture!|¡Pues sigue sujetando el cuadro!
Ноги вытирайте, пожалуйста.|Wipe your feet, please.|Límpiese los pies, por favor.
Передай вниз: лось влез!|Pass it down: a goat ate a bear!|¡Pásalo: se va el sol!
Печь не греет!|The stove won't work!|¡El horno no calienta!
Из избы выйти и зайти пробовали?|Tried leaving the house and coming back?|¿Ha probado a salir y volver a entrar?
Ещё триста лет, и изба наша!|Just 300 more years and it's ours!|¡En 300 años la casa es nuestra!
Пожарная лестница есть?|Got a fire escape?|¿Hay escalera de incendios?
Есть! Деревянная!|Sure! A wooden one!|¡Sí! ¡De madera!
Спасибо. Полегчало.|Thank you. I needed that.|Gracias. Lo necesitaba.
Передай вниз: лось здесь!|Pass it down: a goat hates a bear!|¡Pásalo: ¿queda sol?!
Сколько человек прописано?|How many people live here?|¿Cuántos viven aquí?
Трое!|Three!|¡Tres!
Я у них в гостях.|I'm just visiting.|Yo estoy de visita.
Ме-е. Я тут сдаю. Ты меня не видел.|Baa. I'm the landlord. You saw nothing.|Bee. Soy el casero. Tú no me has visto.
Тут Илья тридцать три года лежал!|Ilya lay here for 33 years!|¡Aquí Iliá pasó 33 años tumbado!
Дайте мне хотя бы тридцать!|Give me at least thirty!|¡Dadme al menos treinta!
Вынеси мусор!|Take the bin out!|¡Baja la basura!
Я же в прошлом году ходил!|I did it last year!|¡Si ya bajé el año pasado!
Раз. Два. Много. Сошлось!|One. Two. Many. It adds up!|Uno. Dos. Muchos. ¡Cuadra!
Много — это сколько?!|How many is many?!|¿¡Cuántos son muchos!?
Спроси внизу: соль есть?|Ask them: got oats to spare?|Pregunta abajo: ¿queda sal?
Чего орёте? Я тут прописан.|What goat? It's just me up here.|¿Qué sol? Aquí solo hay un alce.
Кыш! Кыш, кучевое!|Shoo! Shoo, cumulus!|¡Fuera! ¡Fuera, cúmulo!
Летай ниже! Тут живут!|Fly lower! People live here!|¡Vuela más bajo! ¡Aquí vive gente!
Мам, береста опять не ловит!|Mum, no signal on my birch bark!|¡Mamá, la corteza no tiene cobertura!
Гусли после одиннадцати?!|Harps after eleven?!|¿¡Arpa después de las once!?
Тридцать три года без подтягиваний?!|33 years without pull-ups?!|¿¡33 años sin dominadas!?
А что там внизу? — Не знаю, не был.|What's down there? — No idea, never been.|¿Qué hay abajo? —Ni idea, no he bajado.
Колено осталось на третьем!|My knee stayed on the third floor!|¡La rodilla se quedó en el tercero!
Это лестница скрипит? Или я?|Is that the stairs creaking? Or me?|¿Cruje la escalera? ¿O soy yo?
Вижу Барселону! А, нет. Бельё.|I can see Barcelona! Oh. Laundry.|¡Veo Barcelona! Ah, no. Ropa tendida.
Кто строит вверх?! Стройте вбок!|Who builds upwards?! Build sideways!|¿¡Quién construye hacia arriba!?
О, опять он!|Oh, him again!|¡Anda, otra vez él!
Заходи! А, ну в другой раз.|Come in! Oh. Next time, then.|¡Pasa! Ah. Otro día, pues.
Соли захвати!|Bring some oats back!|¡Trae sal!
«Спустился вас встречать. Вы где?»|"Went down to meet you. Where are you?"|«He bajado a recibiros. ¿Dónde estáis?»
О! Изобрели. Пока вы шли.|Oh! They invented it. While you were climbing.|¡Anda! Lo han inventado. Mientras subía.
Всё равно быстрее!|Still faster!|¡Aun así es más rápido!
ДОПОЛЗ. МЕДВЕДЬ ПОМОГ|CRAWLED UP. THE BEAR HELPED|LLEGÓ A RASTRAS. AYUDÓ EL OSO
ЖИЛЬЦЫ ЗАПОМНИЛИ|THE RESIDENTS REMEMBER YOU|LOS VECINOS TE RECUERDAN
ВАМ ТУТ КВАРТИРУ ПРЕДЛАГАЮТ|THEY'RE OFFERING YOU A FLAT|TE OFRECEN UN PISO`);

addTR(`Бубликов|Bagels|Rosquillas
3★ за бублики|3★ for bagels|3★ por rosquillas`);
