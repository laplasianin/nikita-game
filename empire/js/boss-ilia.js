// Босс «Илюша»: живёт в Барселоне и зовёт всех туда. Три места: улица Мурома, вокзал, перрон.
//
// S — всё состояние боя, создаётся заново в start(). Ход Илюши — e.st:
//   idle → chase → wind → act → rest       простой удар
//   sun → burn → dizzy | rest              «А у нас плюс двадцать пять!»: солнце жарит всех, кто не под зонтом
//   near → spray → puff → cloud            «Дай запястье»: три Илюши, тень только у настоящего
//   mid → call → pull → hug                «А вы когда в Барселону?»: тянет всех, сбивается ударом в прыжке
//   ask → laugh                            «Прикол хотите?»: бой замирает, стендап (S.show), потом хохочет и открыт
//   bag                                    «РУЧНАЯ КЛАДЬ», раз за бой на вокзале: надул чемодан и катается верхом (S.title, S.ride, S.wreck)
//   S.show — идёт стендап. Пока он есть, стоит всё: бойцы, снаряды, зоны, поезд, счётчики приёмов (BossStage.ilia.step вернул true)
//   dizzy, flinch, smug, out, fin          оглушён, сбит, все лежат, переезд, развязка
// Наружу: Boss.ilia (S — для ботов), BossStage.ilia, фоны vokzal и perron.
{
  const THR = [2 / 3, 1 / 3], D3 = a => a[W.diff], L = () => W.cam, lim = (x, m = 40) => clamp(x, L() + m, L() + VW - m);
  const im2 = new Image(); if (typeof ILIA2_PNG !== 'undefined') im2.src = ILIA2_PNG;
  const sheet = () => friendSheet('ilia'), sheet2 = () => im2.complete && im2.naturalWidth ? im2 : null, WAS = [10, 10, 11, 1, 10, 11, 15, 13, 14, 14, 14, 14, 14, 13, 12, 14]; // WAS: чем заменить кадры 16–31, пока второй лист не загрузился
  // Кадры 0–15 — art-ilia.js, 16–31 — art-ilia2.js. Опора в подошвах, сдвиг кадра из ILIA_DX и ILIA2_DX
  function il(f, x, y, face = 1, sc = .5, o = {}) {
    if (f > 15 && !sheet2()) f = WAS[f - 16]; const im = f > 15 ? sheet2() : sheet(), dx = f > 15 ? ILIA2_DX[f - 16] : ILIA_DX[f]; f &= 15; if (!im) { c.fillStyle = '#22202a'; c.fillRect(Math.round(x) - 14, Math.round(y) - 74, 28, 74); return; }
    c.save(); c.translate(Math.round(x), Math.round(y)); if (o.a !== undefined) c.globalAlpha = o.a; c.scale(face * sc, sc); c.drawImage(o.white ? hitOf(im) : im, f % 4 * 192, (f >> 2) * 192, 192, 192, -96 + dx, -182, 192, 192); c.restore();
  }
  // Упал и встал: летит a кадров, лежит b, поднимается g, потом шатается. Отдаёт [кадр, сдвиг по y]
  const tumble = (t, a, b, g) => { if (t < a) { const k = t / a; return [24, Math.round(k * 9 - Math.sin(k * Math.PI) * 10)]; } t -= a; if (t < b) return [25, t > 2 && t < 8 ? -2 : 0]; return [t < b + g ? 26 : (t - b - g) % 48 < 28 ? 27 : 14, 0]; };
  // Прыжок на месте: k от 0 до 1; ha — хохот, два кадра по очереди с подскоком
  const hop = (k, h = 24) => Math.round(8 - Math.sin(k * Math.PI) * h), ha = (t, h = 3) => [Math.floor(t * .19 / Math.PI) & 1 ? 13 : 23, -Math.round(Math.abs(Math.sin(t * .19)) * h)];

  // --- Тексты ---
  // Прикол: завязка, развязка, кто не выдержал и что сказал. Идут по порядку, пока не кончатся; место помнит save2.stat.ilJoke
  const JOKES = [
    ['Почему Барселона?', 'Там в названии бар!', 'nik', L0('Погоди. Там правда бар?|Hold on. Is there really a bar?|Espera. ¿De verdad hay un bar?')],
    [L0('Чем душатся рыбы?|What do fish wear on a date?|¿Qué perfume usan los peces?'), L0('Туалетной водой!|Cod-logne!|¡Agua de colonia!'), 'nik', 'Я не понял, но обиделся!'],
    ['Что делает море, когда я ухожу?', 'Волнуется!', 'ivan', 'Смешно. Нет. Подождите… Нет.'],
    [L0('Чем вы отличаетесь от чайки?|How are you different from a seagull?|¿En qué os diferenciáis de una gaviota?'), L0('Чайка уже в Барселоне!|The seagull\'s already in Barcelona!|¡La gaviota ya está en Barcelona!'), 'goose', 'ГА-ГА-ГА!'],
    [L0('Сколько террас нужно человеку?|How many terraces does a man need?|¿Cuántas terrazas necesita un hombre?'), L0('Две! С одной видно другую!|Two! One to look at the other!|¡Dos! ¡Una para mirar la otra!'), 'kir', 'Шутка одна. Смеётся один. Сходится.'],
    ['Почему у меня два флакона?', 'Один мне. А второй тоже мне!', 'nik', L0('А мне?!|What about me?!|¿¡Y a mí!?')],
    ['Чем пахнет код в пятницу?', 'Понедельником!', 'kir', 'Это был мой код.'],
    [L0('Почему мой чемодан грустит?|Why is my suitcase so sad?|¿Por qué está triste mi maleta?'), L0('Тяжёлая жизнь. Двадцать три кило!|It\'s got a lot on. Twenty-three kilos!|Lleva mucho encima. ¡Veintitrés kilos!'), 'foe', 'Извините, можно я домой?'],
    ['Почему программист не едет в Барселону?', 'Нет, правда, почему?!', 'kir', L0('Потому что прод лежит.|Because the server\'s down.|Porque el servidor está tirado.')],
    ['Тук-тук! Кто там?', 'Никто! Все в Барселоне!', 'nik', L0('А я тогда где?!|Then where am I?!|¿¡Y yo dónde estoy!?')],
  ], SHOWS = [1, 2, 3]; // столько стендапов может пройти к концу каждой фазы; дальше просто хохочет
  const OUCH = ['Вылилось! Дышите!', L0('Ай! Напишу тебе открытку!|Ow! You\'re getting a postcard!|¡Ay! ¡Te mandaré una postal!'), 'Ай! Я же любя!', L0('В Барселоне не бьют!|Nobody hits in Barcelona!|¡En Barcelona no se pega!')], ME = ['Я настоящий!', 'Нет, я настоящий!', L0('А я из Мадрида!|I\'m from Madrid!|¡Yo soy de Madrid!')]; // в драке только короткие выкрики, до четырёх слов
  const WRIST = [L0('Дай запястье!|Give me your wrist!|¡Dame la muñeca!'), 'Второе тоже давай!', L0('Неделю не мойся!|Don\'t wash for a week!|¡No te laves en una semana!')];
  const WHEN = ['А вы когда в Барселону?', L0('А в марте? А сейчас?|How about March? Now?|¿Y en marzo? ¿Y ahora?'), L0('Шторы я уже выбрал!|I\'ve picked your curtains!|¡Ya elegí las cortinas!'), L0('Идите сюда! Тут теплее!|Come here! It\'s warmer!|¡Venid! ¡Aquí hace calor!')], GONE = ['Извините, у меня паспорта нет!', 'А Муром на кого?!', 'А семки там есть?'];
  const SPEAK = [L0('Поезда в Барселону нет.|There is no train to Barcelona.|No hay tren a Barcelona.'), L0('Нет. Хватит звонить.|No. Stop calling.|Que no. No llame más.'), L0('Ладно. Подаём. Только не звоните.|Fine. It\'s coming. Just stop calling.|Vale. Ya sale. Pero no llame más.'), L0('Проехал мимо. Вы опять звонили.|It didn\'t stop. You called again.|Ha pasado de largo. Ha vuelto a llamar.')];
  // Хвастается погодой → ответ Никиты из-под зонта
  const BRAG = [['А у нас плюс двадцать пять!', 'А у нас зонт!'], [L0('А у нас уже купаются!|We\'re already swimming!|¡Allí ya nos bañamos!'), L0('А у нас моются!|We just take baths!|¡Aquí nos duchamos!')], [L0('А у нас уже в шортах ходят!|We\'re already wearing shorts!|¡Allí ya van en shorts!'), L0('Я и тут хожу!|So am I! Right here!|¡Y yo aquí también!')]];
  const SOFT = ['Ой. Пустите под зонт!', L0('Ой. Крем забыл!|Oops. Forgot my sun cream!|Uy. ¡Olvidé la crema!')];
  const rd = (...a) => 60 + Math.ceil(a.reduce((n, s) => n + 3.6 * hintKeys(s).length, 0)); // кадров на чтение: секунда и ещё 0,06 с на знак
  const cyc = (k, a) => a[(W.flags[k] = (W.flags[k] === undefined ? -1 : W.flags[k]) + 1) % a.length]; // по кругу, без повтора подряд; переживает поражение
  const SEQ = [['spray', 'punch', 'joke', 'punch'], ['bcn', 'joke', 'sun', 'spray', 'punch'], ['sun', 'bcn', 'joke', 'bcn+', 'spray', 'punch', 'joke']];
  const PLACE = ['МУРОМ', 'ВОКЗАЛ', 'ПЕРРОН'];

  // --- Рисунки: чемодан, клуб парфюма, поезд ---
  let suit = null, puffs = null, goose = null, fly = null, f0 = -1, train = null, trunk = null, palm = null;
  const drawn = (w, h, f) => { const k = mkCanvas(w, h), x = k.getContext('2d'); f((X, Y, w2, h2, q) => { x.fillStyle = q; x.fillRect(Math.round(X), Math.round(Y), Math.round(w2), Math.round(h2)); }, x); return k; };
  function art() {
    if (!suit) {
      suit = ['#f0b028', '#d85a5a', '#4a9ab0'].map((col, i) => drawn(34, 34, R => { const dk = ['#b87814', '#983a48', '#2c6478'][i], li = ['#ffe07a', '#ffa090', '#90d8e0'][i]; R(10, 0, 14, 9, INK); R(12, 2, 10, 7, '#8a8a98'); R(14, 4, 6, 5, INK); R(1, 7, 32, 23, INK); R(2, 8, 30, 21, col); R(2, 8, 30, 2, li); R(2, 26, 30, 3, dk); for (let q = 7; q < 30; q += 6) { R(q, 10, 1, 16, dk); R(q + 1, 10, 1, 16, li); } R(13, 13, 9, 8, INK); R(14, 14, 7, 6, '#fff4dc'); R(15, 16, 5, 1, '#e8417a'); R(15, 18, 3, 1, '#e8417a'); for (const q of [4, 25]) { R(q, 29, 6, 5, INK); R(q + 1, 30, 4, 3, '#5a5a68'); } }));
      goose = [0, 1].map(o => spr(34, 38, g => { g.e(13, 26, 11, 7, '#f4f0e8', '#c8c4cc', '#ffffff'); g.poly([[1, 20], [7, 22], [5, 27]], '#e0dce0'); g.e(12, 25, 7, 4, '#dcd8e0'); g.l(20, 23, 23, 10, '#f4f0e8', 4); g.e(24, 8, 4.4, 4, '#f4f0e8', null, '#ffffff'); g.r(25, 6, 2, 2, INK); if (o) g.poly([[27, 6], [33, 3], [28, 8]], '#ff9a2a').poly([[27, 9], [33, 12], [27, 11]], '#e07a1a'); else g.poly([[27, 7], [33, 9], [27, 11]], '#ff9a2a'); for (const x of [11, 16]) g.r(x, 32, 2, 4, '#ff9a2a').r(x, 35, 4, 1, '#ff9a2a'); }));
      fly = [0, 1].map(o => spr(34, 26, g => { g.poly([[1, 11], [8, 12], [6, 16]], '#c8c4cc'); g.e(13, 14, 8, 3.6, '#f4f0e8', '#c8c4cc', '#ffffff'); g.l(19, 13, 27, 11, '#f4f0e8', 3); g.e(28, 10.5, 2.6, 2.4, '#f4f0e8'); g.r(28, 9, 1, 1, INK); g.poly([[30, 10], [33, 11], [30, 12]], '#ff9a2a'); if (o) g.poly([[10, 13], [17, 13], [9, 1], [5, 2]], '#dcd8e0', '#ffffff'); else g.poly([[10, 14], [17, 14], [8, 24], [5, 23]], '#c8c4cc', '#dcd8e0'); }));
      puffs = ['#ffb0dc', '#e88ad0', '#c8a0ff'].map((col, n) => drawn(96, 60, R => { const b = [[24, 36, 17], [46, 26, 21], [70, 34, 18], [40, 42, 15], [60, 44, 13]]; for (let y = 0; y < 60; y += 2) for (let x = 0; x < 96; x += 2) { let k = 0; for (const [X, Y, r] of b) k = Math.max(k, 1.25 - Math.hypot(x - X, y - Y) / r); if (k > BAYER[(y / 2 & 3) * 4 + (x / 2 & 3)] * .9 + .1) R(x, y, 2, 2, k > .8 && (x + y + n * 6) % 12 < 4 ? '#ffe7fd' : col); } }));
    }
    if (!train) { // паровоз скорого, вагон с надписью (её пишет drawTrain) и хвост; в окнах спят, машут, а в одном гусь
      train = WAG.map(([w, eng, seats]) => drawn(w + 2, 118, R => {
        const nose = q => eng ? Math.max(0, Math.round((64 - q) * .55)) : 0; for (let y = 6; y < 100; y++) { const a = nose(y); R(a, y, w - 2 - a, 1, y < 8 || y > 97 ? INK : y < 13 ? '#c8ccd8' : y < 48 ? '#e8e4d8' : y < 51 ? '#ffd84a' : y < 90 ? '#b8344a' : '#7a2438'); R(a, y, 2, 1, INK); } R(w - 4, 6, 2, 94, INK); R(w - 2, 80, 4, 8, INK);
        if (eng) { for (let y = 18; y < 46; y++) R(nose(y) + 4, y, 30, 1, y < 20 || y > 43 ? INK : '#8ae0f0'); R(34, 28, 12, 12, '#f0b890'); R(33, 23, 14, 6, '#2c4a78'); R(30, 28, 8, 2, '#1c2c50'); R(32, 40, 16, 5, '#2c4a78'); R(3, 66, 12, 12, INK); R(4, 67, 10, 10, '#fff0a0'); R(6, 69, 6, 6, '#ffffff'); R(0, 90, 10, 8, '#5a5a68'); } // кабина: машинист в фуражке, фара
        seats.forEach(([X, k], i) => { R(X, 15, 28, 32, INK); R(X + 1, 16, 26, 30, k === 'zz' ? '#3a5a78' : '#5ab0c8'); R(X + 1, 16, 26, 7, k === 'zz' ? '#4a6a88' : '#a8e8f0'); const cl = ['#5a3a58', '#3a6a48', '#6a4438', '#3a4a78'][i % 4], hr = ['#3a2420', '#8a5a34', '#2a2030', '#b8b0b8'][(i + w) % 4];
          if (k === 'zz') { R(X + 5, 35, 17, 11, cl); R(X + 13, 26, 11, 10, '#e0a888'); R(X + 14, 23, 11, 5, hr); R(X + 15, 31, 3, 1, INK); R(X + 20, 31, 3, 1, INK); } else if (k === 'hi') { R(X + 5, 35, 15, 11, cl); R(X + 7, 24, 11, 12, '#f0b890'); R(X + 7, 22, 11, 4, hr); R(X + 9, 28, 2, 2, INK); R(X + 14, 28, 2, 2, INK); R(X + 10, 32, 5, 2, '#a83a3a'); } else if (k === 'go') { R(X + 6, 36, 15, 10, '#f4f0e8'); R(X + 14, 24, 5, 14, '#f4f0e8'); R(X + 13, 21, 9, 7, '#f4f0e8'); R(X + 18, 23, 2, 2, INK); R(X + 22, 24, 5, 3, '#ff9a2a'); } });
        R(8, 100, w - 14, 6, '#3a3444'); for (const q of [24, 58, w - 78, w - 44]) { R(q, 100, 18, 16, INK); R(q + 3, 103, 12, 10, '#8a8698'); R(q + 7, 107, 4, 3, INK); }
      }));
      trunk = drawn(372, 236, (R, x) => { // чемодан ростом с избу: выдвижная ручка, рёбра, уголки, колёса, наклейки
        R(118, 0, 136, 12, INK); R(121, 3, 130, 6, '#5a5a68'); for (const q of [128, 232]) { R(q, 8, 12, 26, INK); R(q + 3, 8, 6, 26, '#c8c8d4'); }
        for (const [d, k] of [[0, INK], [3, '#f0b028']]) for (let y = d; y < 192 - d; y++) { const q = Math.min(y - d, 191 - d - y), a = q < 14 ? 14 - Math.round(Math.sqrt(196 - (14 - q) ** 2)) : 0; R(d + a, 30 + y, 372 - 2 * (d + a), 1, k); }
        R(16, 34, 340, 5, '#ffe07a'); R(16, 206, 340, 10, '#b87814'); for (let i = 26; i < 350; i += 40) { R(i, 42, 5, 160, '#c88a1c'); R(i + 5, 42, 4, 160, '#ffe07a'); } R(3, 122, 366, 3, '#8a5a10'); R(3, 125, 366, 1, '#ffe07a');
        for (const [X, Y] of [[3, 33], [343, 33], [3, 193], [343, 193]]) { R(X, Y, 26, 26, '#8a5a34'); R(X + 3, Y + 3, 20, 20, '#a8744c'); R(X + 11, Y + 11, 4, 4, '#ffe07a'); } for (const X of [34, 90, 256, 312]) { R(X, 218, 28, 18, INK); R(X + 5, 221, 18, 12, '#7a7a8a'); R(X + 11, 225, 6, 4, '#c8c8d4'); }
        R(36, 176, 44, 26, INK); R(37, 177, 42, 24, '#58a8d8'); R(37, 193, 42, 8, '#ffe0a0'); R(64, 180, 8, 8, '#fff0a0'); R(48, 183, 3, 14, '#8a5a34'); R(42, 181, 15, 3, '#3a8a4a'); R(296, 176, 40, 26, INK); R(297, 177, 38, 24, '#ffb0dc'); R(306, 183, 8, 6, '#d0386a'); R(318, 183, 8, 6, '#d0386a'); R(308, 188, 16, 4, '#d0386a'); R(312, 192, 8, 4, '#d0386a'); });
      palm = spr(26, 36, g => { g.poly([[2, 35], [9, 35], [17, 17], [9, 14]], '#e8a07a').r(7, 8, 14, 10, '#f4b48c'); for (let i = 0; i < 4; i++) g.r(8 + i * 3, 2 + (i === 0 || i === 3 ? 1 : 0), 2, 8, '#ffc8a4').r(10 + i * 3, 5, 1, 6, '#c87858'); g.r(5, 11, 4, 3, '#ffc8a4'); });
    }
  }
  const WAG = [[222, 1, [[64, 'hi'], [106, 'zz'], [148, 'go'], [186, 'hi']]], [330, 0, [[18, 'hi'], [58, 'zz'], [98, 'hi'], [204, 'hi'], [244, 'zz'], [284, 'hi']]], [258, 0, [[22, 'zz'], [66, 'hi'], [110, 'zz'], [154, 'hi'], [198, 'zz']]]], RIDE = [L0('БЕЗ ОСТАНОВОК|NON-STOP|SIN PARADAS'), L0('ОПЯТЬ БЕЗ ОСТАНОВОК|STILL NON-STOP|OTRA VEZ SIN PARADAS'), L0('ПОМАШИТЕ НАМ|WAVE TO US|SALUDADNOS')], STAY = L0('ЛАДНО. СТОИМ.|FINE. WE\'LL WAIT.|VALE. ESPERAMOS.');
  // Поезд целиком: x — нос, катится влево. Надпись на втором вагоне, её середина в x + LAB
  const LAB = 222 + 164;
  function drawTrain(x, s) {
    let X = Math.round(x); const X1 = X + 222; WAG.forEach(([w, , seats], i) => { if (X < VW + 10 && X > -w) { c.drawImage(train[i], X, 60); for (const [q, k] of seats) if (k === 'hi') { const u = ((W.t >> 3) + q) & 1; c.fillStyle = INK; c.fillRect(X + q + 19, 80 + (u ? 0 : 3), 6, 18); c.fillStyle = '#f0b890'; c.fillRect(X + q + 20 + (u ? 1 : 0), 81 + (u ? 0 : 3), 4, 16); } else if (k === 'zz') text(c, 'z', X + q + 5, 78 - ((W.t >> 4) + q & 3), '#ffffff'); } X += w; });
    if (X1 < VW && X1 > -330) { text(c, 'МУРОМ — БАРСЕЛОНА', X1 + 164, 114, '#fff4dc', { align: 'center', scale: 2, line: '#5a1428' }); text(c, s, X1 + 164, 132, '#ffd84a', { align: 'center', scale: 2, line: '#5a1428' }); }
  }
  // Где сейчас надпись: [x, ширина]. Для проверки и чтобы реплики её не закрывали
  const label = () => { const w = Math.max(Type.width(c, tr('МУРОМ — БАРСЕЛОНА'), 2), Type.width(c, tr(S.train.s), 2)); return [S.train.x + LAB - w / 2, w]; };

  // --- Состояние ---
  let S = null, e = null; const CARD = 330; // карточка перед боем: 5,5 секунды, кнопка пролистывает
  const set = st => { e.st = st; e.t = 0; e.vx = e.vz = 0; }, face = h => { e.face = Math.sign(h.x - e.x) || e.face; }, tgt = () => hero(e.x, e.z);
  const SOCKS = L0('Это мои носки?!|Are those my socks?!|¿¡Esos calcetines son míos!?');
  const BAGS = ['НИКИТА', 'КИРЮШКА', 'ИВАН?'];
  const say2 = (s, n = 0) => { n = Math.max(n, rd(s)); sayUp(e, s, n); S.sayT = n + 90; }, alert = () => fx('!', e.x, 94, e.z, 26, { txt: '#ff3a4a' }), hint = (k, s, n = 210) => { const f = W.flags, o = S.hint; f['il' + k] = (f['il' + k] || 0) + 1; if (f['il' + k] > 2) return; if (o && o.k !== k && o.m - o.n < 90) f['il' + o.k]--; /* прежнюю не успели прочесть: покажем ещё раз */ n = Math.max(n, rd(s)); S.hint = { s, n, m: n, k }; };
  const rest = n => { set('rest'); e.restT = Math.round(n * D3([1.45, 1, .8])); }, dizzy = (n, mul, fall) => { set('dizzy'); S.fall = fall; /* [полёт, лежит, встаёт] или ничего: просто шатается */ e.dizzy = Math.round(n * D3([1.3, 1, .85])); S.mul = mul; S.poise = 0; };
  const free = h => live(h) && !['fall', 'down', 'getup', 'ko', 'solo', 'script', 'grabbed'].includes(h.st);

  function start(w, from = 0) {
    from = clamp(from | 0, 0, 2); art(); for (const q of [sheet(), sheet2()]) if (q) hitOf(q); drawBg.warm('vokzal'); drawBg.warm('perron'); W.items = W.items.filter(i => i.name === 'coin'); W.flags.iliaWon = 0;
    const hp = Math.round(D3([1200, 1900, 2050]) * (W.heroes.length > 1 ? 1.6 : 1));
    S = { ph: from, i: 0, cd: 50, mul: 1, poise: 0, sayT: 0, cloud: null, show: null, sun: null, hint: null, peek: null, gopT: from === 0 ? 260 : 700, suitT: 200, trainT: 380, train: null, tz: null, tr: null, fin: 0, card: 0, hugs: 0, lost: 0 };
    e = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, x: L() + 360, z: 36, hp, w: 14, ht: 76, dz: 3, face: -1, step: stepIl, draw: drawIl, walk: 0, st: 'idle', onHit, onSolo,
      onDead: q => { q.hp = 1; if (S.ph === 2 && !S.tr && !S.fin) iliaFinale(); return false; } });
    setPhase(from); if (from) { e.hp = Math.round(hp * THR[from - 1]); S.gopT = 700; }
    if (!from && !W.flags.iliaCard) { W.flags.iliaCard = 1; S.card = CARD; } W.botTarget = bot;
  }
  function setPhase(n) {
    S.ph = Boss.ilia.phase = n; S.i = 0; S.wreck = null; W.items = W.items.filter(i => i.name === 'coin');
    for (const [a, x, z] of [[['bottle', 90, 58], ['crate', 250, 62], ['bottle', 420, 14]], [['bottle', 70, 60], ['pickle', 230, 60], ['crate', 410, 56]], [['bottle', 60, 62], ['lunch', 240, 62], ['bottle', 420, 60]]][n]) item(a, L() + x, z, 60);
  }

  // --- Попадания ---
  function onSolo(q) { if (S.cloud) found(); S.solo = 1; hurt(q, { dmg: 30 * (W.mods.solo > 1 ? 1.5 : 1), src: W.heroes.find(live) || W.heroes[0], dir: 1, stop: 0, heavy: true, type: 'solo' }); S.solo = 0; if (e.st === 'pull' || e.st === 'call') knockOff(); }
  function knockOff() { hitstop(8); shake(6); Sound.sfx.boing(); fx('СБИЛ!', e.x, 104, e.z, rd('СБИЛ!'), { txt: '#ffd84a' }); say2('Ай! Я же любя!'); dizzy(130, 1.35, [16, 28, 20]); }
  function onHit(h, q) {
    if (S.tr || S.fin || S.card || S.title) return false; if (S.ride) return rideHit(h); if (!['dizzy', 'flinch'].includes(e.st)) S.flip = -(h.dir || (h.src && h.src.x > q.x ? -1 : 1)); /* падает от удара, лицом к тому, кто бил */ const s = h.shot, thrown = h.type === 'body' || s && ['bottle', 'crate', 'barrel', 'lunchbox', 'suit'].includes(s.name);
    if (S.cloud) { if (S.cloud.t < 50) return false; found(); }
    if (S.solo) return; stale(h, q);
    if (e.st === 'pull' || e.st === 'call') { if (thrown || h.src && h.src.team === 'h' && h.src.y > 5 && h.type === 'melee') { h.dmg += 10; knockOff(); return; } h.dmg *= .6; return; }
    if (e.st === 'laugh') { h.dmg *= 1.7; if (W.t % 3 === 0) fx('x1.7', e.x + 20, 88, e.z, 24, { txt: '#ffd84a' }); return; }
    if (e.st === 'dizzy') { h.dmg *= S.mul; return; }
    if (s && s.name === 'suit') { h.dmg = 26; if (!(e.bub && e.bub.n > 24)) say2('Вылилось! Дышите!', 90); /* начатую шутку чемодан не перебивает */ set('flinch'); S.fall = [12, 22, 16]; e.stunT = 60; shake(5); return; }
    if (thrown) { h.dmg += 8; if (['idle', 'chase', 'wind', 'rest', 'near', 'mid'].includes(e.st)) { set('flinch'); S.fall = [10, 18, 12]; e.stunT = 46; } }
    else if (['idle', 'chase', 'wind', 'rest', 'near', 'mid'].includes(e.st)) { S.poise += h.dmg; if (S.poise > D3([32, 44, 58])) { S.poise = 0; set('flinch'); S.fall = null; e.stunT = 30; e.vx = (h.dir || 1) * 2.4; } }
    if (S.sayT <= 0 && !e.bub && !W.radio && ['idle', 'rest', 'flinch'].includes(e.st) && rng() < .3) { say2(cyc('ilOuch', OUCH)); S.sayT = 600; }
  }

  // --- «Дай запястье»: облако и три Илюши ---
  function openCloud() {
    const h = tgt(), x = clamp((h.x + e.x) / 2, L() + 130, L() + 350), a0 = rng() * 6.28, dir = rng() < .5 ? -1 : 1; e.bub = null;
    S.cloud = { t: 0, x, z: 36, a: a0, dir, me: e, copies: [], T: D3([340, 290, 240]), atk: 0, pick: ri(0, 2) }; set('cloud'); e.slot = 0; e.x0 = e.x; e.z0 = e.z;
    for (let i = 1; i < 3; i++) S.cloud.copies.push(addEnt({ kind: 'mirage', boss: true, part: true, heavy: true, noStagger: true, noShadow: true, x: e.x, z: e.z, x0: e.x, z0: e.z, hp: 1, w: 14, ht: 76, dz: 3, face: e.face, slot: i, st: 'mirage', walk: 0, step: q => { q.t++; if (q.inv > 0) q.inv--; }, draw: drawIl, onSolo: q => popCopy(q), onHit: (h2, q) => { if (!S.cloud || S.cloud.t < 50) return false; popCopy(q, h2.src); return false; } }));
    hint('shadow', 'ТЕНЬ ТОЛЬКО У НАСТОЯЩЕГО', 260); Sound.sfx.charm(); flash('#ffc0e8', 10);
  }
  function popCopy(q, h) { if (q.gone) return; q.gone = true; Sound.sfx.pop(); for (let i = 0; i < 7; i++) fx(drift, q.x + ri(-16, 16), 20 + ri(0, 44), q.z + 1, 34, { vy: .5, n: i }); fx('ЭТО ЗАПАХ!', q.x, 92, q.z, rd('ЭТО ЗАПАХ!'), { txt: '#ffb0dc' }); if (h && h.team === 'h') { h.tipsyT = 110; h.slowT = Math.max(h.slowT, 50); } }
  const drift = (x, y, k, f) => { c.globalAlpha = (1 - k) * .8; const im = puffs[f.n % 3]; c.drawImage(im, Math.round(x - 20 - k * 8), Math.round(y - 12), 40 + k * 16, 25 + k * 10); c.globalAlpha = 1; };
  function endCloud() { for (const q of S.cloud.copies) if (!q.gone) { q.gone = true; for (let i = 0; i < 4; i++) fx(drift, q.x + ri(-14, 14), 20 + ri(0, 40), q.z + 1, 34, { vy: .5, n: i }); } S.cloud = null; }
  function found() { endCloud(); hitstop(8); shake(5); Sound.sfx.cheer(); fx('НАШЁЛ!', e.x, 104, e.z, rd('НАШЁЛ!'), { txt: '#a8e85c' }); dizzy(120, 1.35, [14, 26, 20]); S.hint = null; }
  function stepCloud() {
    const C = S.cloud, all = [e, ...C.copies.filter(q => !q.gone)], h = tgt(); C.t++; const k = clamp(C.t / 50, 0, 1), sp = D3([.009, .013, .017]) + S.ph * .002;
    if (!C.atk) { C.a += sp * C.dir * (C.t < 50 ? 3 : 1); for (const q of all) { const a = C.a + q.slot * 2.094, X = lerp(q.x0, C.x + Math.cos(a) * 84, k), Z = lerp(q.z0, C.z + Math.sin(a) * 17, k); q.walk += Math.abs(X - q.x) + Math.abs(Z - q.z); q.x = X; q.z = Z; q.face = Math.sign(h.x - q.x) || 1; } }
    if (C.t < 50) e.inv = 2; const m = (C.t - 90) / 60; if (m >= 0 && m < 3 && m % 1 === 0) { const l = [C.copies[0], e, C.copies[1]][m]; if (!l.gone) sayUp(l, ME[m], 56); }
    if (C.t > C.T && !C.atk) { C.atk = 1; for (const q of all) { q.at = 0; q.face = Math.sign(h.x - q.x) || 1; } alert(); Sound.sfx.tick(); }
    if (C.atk) { C.atk++; const w = D3([56, 46, 38]); if (C.atk === w) { Sound.sfx.throw(); e.seen = {}; } for (const q of all) { q.at = C.atk; if (C.atk >= w && C.atk < w + 12) q.x = lim(q.x + q.face * 4.2, 24); } if (C.atk >= w && C.atk < w + 10) strike(e, { box: [0, 44], y: [10, 60], dz: 8, dmg: 10, kb: 2.4, up: 2.6, stop: 6, heavy: true }); if (C.atk > w + 26) { endCloud(); rest(50); } }
  }

  // --- «А у нас плюс двадцать пять!»: солнце печёт всех, кто не под зонтом ---
  // Число на солнце растёт и само служит отсчётом. S.sun.t идёт только вместе с боем: замер бой — замерло и солнце
  const BURN = 64, shadeW = () => W.diff === 0 || W.arenaFalls ? 48 : 40, shaded = q => !!S.sun && Math.abs(q.x - S.sun.x) < shadeW() && Math.abs(q.z - S.sun.z) < 19;
  function umbrella(n) { // зонт падает в стороне от героя и подальше от Илюши
    const l = W.heroes.filter(live), hx = l.reduce((s, h) => s + h.x, 0) / l.length, far = [-1, 1].map(s => clamp(hx + s * 116, L() + 74, L() + 406)).sort((a, b) => (Math.abs(b - hx) > 70) - (Math.abs(a - hx) > 70) || Math.abs(b - e.x) - Math.abs(a - e.x))[0];
    S.sun = { n, t: 0, T: (n ? D3([170, 144, 126]) : D3([210, 176, 160])) + (W.arenaFalls ? 30 : 0), x: far, z: 44, px: S.sun ? S.sun.x : null, k: n ? 1 : 0, ok: 0, out: 0 }; Sound.sfx.throw();
  }
  function sunUp() {
    if (e.bub || S.ph === 2 && (S.train || S.tz || W.zones.length)) { S.i--; S.cd = 20; set('idle'); return; } // сначала пройдёт поезд и дочитается прошлая реплика
    S.trainT = Math.max(S.trainT, 600); S.chain = false; set('sun'); S.brag = cyc('ilSun', BRAG); umbrella(0); say2(S.brag[0], 160); hint('sun', TOUCH ? 'ЖАРА! БЕГИ ПОД ЗОНТ' : 'ЖАРА! ПОД ЗОНТ: ДВАЖДЫ В СТОРОНУ', 240); Sound.sfx.crystal();
  }
  function stepSun() {
    const U = S.sun; if (!U) return; if (U.out) { if (++U.out > 100) S.sun = null; return; } U.t++; U.k = Math.min(1, U.k + .03); if (U.t === 20) { Sound.sfx.land(); puff(U.x, U.z, 0, 4); }
    if (U.t < U.T) { if (U.t % 22 === 0) Sound.sfx.pick(Math.round(U.t / U.T * 12)); return; } if (U.t > U.T) return;
    set('burn'); shake(5); Sound.sfx.fire(); flash('#fff0a0', 14); e.bub = null;
    for (const h of W.heroes) { if (!live(h)) continue; if (shaded(h)) { U.ok = 1; fx('УФ!', h.x, 62, h.z, 50, { txt: '#8ae0ff' }); if (!U.n) sayUp(h, S.brag[1], 90); } else if (hurt(h, { dmg: 12, src: e, dir: h.face * -1, kb: .4, stun: 30, stop: 5, type: 'zone' })) { fx('ЖАРКО!', h.x, 62, h.z, 50, { txt: '#ff9a2a' }); if (live(h)) sayUp(h, U.n ? 'Всё. Я шашлык!' : 'Это точно двадцать пять?!', 100); } }
    for (const q of W.ents) if (q.team === 'e' && !q.boss && live(q) && !q.y && !shaded(q)) { q.st = 'dizzy'; q.t = 0; q.dizzy = 130; q.tok = false; }
  }
  function burnt() { // третья фаза: сразу второй заход, зонт в другом месте
    const U = S.sun; if (!U) return rest(30); if (S.ph === 2 && !U.n) { umbrella(1); set('sun'); say2('А завтра тридцать!', 130); return; } U.out = U.ok ? 1 : 60; // зонт стоит, пока Илюша под него просится
    if (U.ok) { Sound.sfx.boing(); say2(cyc('ilSoft', SOFT), 120); dizzy(130, 1.35); } else { say2('Вот! Загорели!', 100); rest(70); }
  }

  // --- «Прикол хотите?»: бой замирает, Илюша у микрофона ---
  // in свет гаснет → fake (раз за бой: хохочет, не рассказав) → set завязка → punch развязка → hush сверчки, все закрыли лицо → react жалоба → out свет.
  // Каждый шаг стоит не меньше времени чтения. Кнопка листает, но только когда шутка уже напечатана и не дробью, как в драке; слышанную листает сразу.
  const FAKE = ['Ха-ха-ха! Ой, не могу!', 'А, я же ещё не рассказал!'];
  function startShow() {
    const n = save2.stat.ilJoke | 0, first = !W.flags.ilShow; save2.stat.ilJoke = n + 1; W.flags.ilShow = (W.flags.ilShow || 0) + 1; e.bub = null; e.vx = e.vz = 0; S.hint = null;
    S.show = { j: JOKES[n % JOKES.length], seen: n >= JOKES.length, first, fake: S.ph === 2 && !W.flags.ilFake, st: 'in', t: 0, all: 0, n: 0, lp: -99 }; if (S.show.fake) W.flags.ilFake = 1; Sound.sfx.clank();
  }
  const lineOf = q => ({ fake: FAKE[q.i | 0], set: q.j[0], punch: q.j[1], react: q.j[3] })[q.st];
  const holdOf = q => q.st === 'in' ? (q.first ? 70 : 34) : q.st === 'hush' ? (q.first ? 130 : 70) : q.st === 'out' ? 34 : rd(lineOf(q)) + (q.st === 'set' ? 30 : 0);
  function stepShow() {
    const q = S.show, s = lineOf(q), len = s ? tr(s).length : 0; q.t++; q.all++; if (W.radio) W.radio.n++; if (W.ban) W.ban.n++; // чужие надписи ждут вместе с боем
    if (s && q.n < len) { q.n = Math.min(len, q.n + (q.st === 'punch' ? 1.2 : .8)); if (q.n >= len) q.full = q.t; if (q.t % 5 === 0) Sound.sfx.blip(); } else if (!s) q.full = 0;
    if (q.st === 'in' && q.first && (q.t === 40 || q.t === 52)) Sound.sfx.land(); if (q.st === 'hush' && q.t === 10 && Sound.sfx.awkward) Sound.sfx.awkward(); if (q.st === 'fake' && !q.i && q.t % 26 === 1) Sound.sfx.boing();
    let go = q.t >= holdOf(q); const ok = pads.some(p => p.hit.a || p.hit.b || p.hit.ok);
    if (ok) { const mash = q.all - q.lp < 24; q.lp = q.all; const done = !s || q.n >= len; if (q.seen && s && !done) { q.n = len; q.full = q.t; } else if (q.st !== 'out' && done && q.t - q.full > (q.seen ? 4 : 30) && !(mash && !q.seen)) go = true; }
    if (!go) return; if (q.st === 'fake' && !q.i) { q.i = 1; q.t = q.n = 0; return; }
    q.st = { in: q.fake ? 'fake' : 'set', fake: 'set', set: 'punch', punch: 'hush', hush: 'react', react: 'out' }[q.st]; q.t = q.n = 0;
    if (q.st === 'punch') { Sound.sfx.land(); Sound.sfx.clank(); } if (q.st === 'react') (q.j[2] === 'goose' ? Sound.sfx.boo : Sound.sfx.pop)(); if (q.st === 'out') { (Sound.sfx.ha || Sound.sfx.boing)(); flash('#fff4dc', 10); } if (!q.st) endShow();
  }
  // Свет включился: Илюша хохочет и открыт, шпана ещё в себя не пришла, а героев почти секунду никто не тронет
  function endShow() {
    S.show = null; for (const p of pads) for (const k in p.hit) p.hit[k] = 0; set('laugh'); hint('laugh', 'ХОХОЧЕТ. БЕЙ!', 130); for (const h of W.heroes) if (live(h)) { h.inv = Math.max(h.inv, 50); h.buf = 0; }
    for (const q of foes()) if (!q.boss && !q.y && ['walk', 'aim', 'wind', 'rest'].includes(q.st)) { q.st = 'dizzy'; q.t = 0; q.dizzy = 150; q.tok = false; }
  }

  // --- Ход Илюши ---
  const walkTo = (x, z, sp) => { const dx = x - e.x, dz = z - e.z; e.vx = near(e.vx, clamp(dx * .1, -sp, sp), .3); e.vz = near(e.vz, clamp(dz * .1, -sp * .7, sp * .7), .2); e.walk += Math.abs(e.vx) + Math.abs(e.vz); return Math.abs(dx) < 6 && Math.abs(dz) < 5; };
  const windT = () => D3([48, 38, 32]), armed = () => S.ph === 1; // на вокзале тот же удар он бьёт чемоданом
  const toss = (x, y, k, f) => { c.save(); c.globalAlpha = clamp((1 - k) * 3, 0, 1); c.translate(Math.round(x + f.d * k * 74), Math.round(y - Math.sin(k * Math.PI) * 34 + k * 12)); c.rotate(Math.floor(k * 9) * .785 * f.d); c.drawImage(suit[0], -17, -17); c.restore(); };
  function next() {
    if (rideDue()) { if (calm()) return rideOn(); S.cd = 8; return rest(16); } // большой приём ждёт, пока всё стихнет
    const q = SEQ[S.ph], m = q[S.i++ % q.length]; S.chain = m.endsWith('+'); let n = m.replace('+', ''); if (n !== 'punch' && e.bub && e.bub.n > 24 || n === 'joke' && (S.tz || S.train || W.radio) || n === 'sun' && (S.tz || S.train)) { S.i--; S.chain = false; S.mute = (S.mute || 0) + 1; if (S.mute % 3) return rest(46); n = 'punch'; } // сначала дочитают то, что уже сказано: приём со словами подождёт, пока Илюша отдышится или молча стукнет
    if (n === 'punch') set('chase'); else if (n === 'sun') sunUp(); else if (n === 'spray') { set('near'); say2(cyc('ilWr', WRIST)); } else if (n === 'bcn') { set('mid'); hint('pull', TOUCH ? 'БЕГИ ОТ НЕГО! ИЛИ ПРЫГНИ И БЕЙ' : 'БЕГИ: ДВАЖДЫ В СТОРОНУ. ИЛИ ПРЫГНИ И БЕЙ', 190); }
    else if ((W.flags.ilShow || 0) < SHOWS[S.ph]) { set('ask'); sayUp(e, 'Прикол хотите?', 90); } else { set('laugh'); say2(L0('Ой, опять вспомнил!|Oh, I remembered it again!|¡Ay, que me acuerdo otra vez!')); }
  }
  const done = n => { if (S.chain) { S.chain = false; rest(24); e.restT = 30; S.cd = 1; } else rest(n); };
  function stepIl() {
    if (S.tr || S.fin || S.card) return; e.t++; if (e.inv > 0) e.inv--; if (S.ride) return stepRide(); if (W.t % 60 === 0) S.poise = Math.max(0, S.poise - 8);
    const h = tgt(), dx = h.x - e.x, dz = h.z - e.z, ad = Math.abs(dx);
    if (!live(h)) { if (e.st !== 'smug') { if (S.cloud) endCloud(); set('smug'); e.y = 0; S.sun = null; say2('Полежи! На пляже так и делают!', 95); } return; } if (e.st === 'smug') set('idle');
    switch (e.st) {
      case 'idle': { face(h); walkTo(lim(h.x - Math.sign(dx || 1) * 92), clamp(h.z + Math.sin(W.t * .03) * 12, 20, 60), .9); if (--S.cd <= 0) { S.cd = D3([52, 30, 18]); next(); } break; }
      case 'chase': face(h); if ((walkTo(h.x - Math.sign(dx || 1) * 38, h.z, 1.6 + S.ph * .2 + W.diff * .15) || ad < 46 && ad > 12 && Math.abs(dz) < 6) && h.y < 30 && !['down', 'getup'].includes(h.st)) { set('wind'); alert(); Sound.sfx.tick(); } else if (e.t > 200) set('idle'); break;
      case 'wind': if (e.t < windT() - 12) face(h); if (e.t >= windT()) { set('act'); e.seen = {}; e.vx = e.face * 3; Sound.sfx.throw(); } break;
      case 'act': e.vx = near(e.vx, 0, .2); if (e.t <= 7) strike(e, { box: [0, 50], y: [8, 58], dz: 8, dmg: 10, kb: 2, up: 2.4, stop: 6 }); if (armed() && e.t === 16) fx(toss, e.x + e.face * 30, 22, e.z - 5, 34, { d: -e.face }); if (e.t > 24) done(52); break;
      case 'rest': face(h); if (e.t > e.restT) set('idle'); break;
      case 'flinch': e.vx = near(e.vx, 0, .14); if (e.t > e.stunT) { set('idle'); S.cd = Math.min(S.cd, 14); } break;
      case 'dizzy': if (S.fly) { e.x -= S.wreck.s * 2.4; if (e.t >= 34) { S.fly = 0; Sound.sfx.stomp(); shake(7); puff(e.x, e.z, 0, 7); } } if (e.t > e.dizzy) { set('idle'); S.cd = 14; } break;
      // запястье
      case 'near': face(h); if (walkTo(lim(h.x - Math.sign(dx || 1) * 82), clamp(h.z, 16, 58), 2) || e.t > 100) { set('spray'); face(h); alert(); } break;
      case 'spray': if (e.t < 16) face(h); if (e.t >= D3([66, 52, 42])) { set('puff'); Sound.sfx.throw(); Sound.sfx.charm(); e.seen = {}; } break;
      case 'puff': if (e.t < 26) for (let i = 0; i < 2; i++) fx(drift, e.x + e.face * (30 + e.t * 3 + ri(0, 20)), 56 - e.t * .6 + ri(-8, 8), e.z + 1, 30, { vx: e.face * 1.6, n: i + e.t }); if (e.t > 2 && e.t < 16) for (const q of W.heroes) if (free(q) && !e.seen[q.id] && (q.x - e.x) * e.face > 0 && (q.x - e.x) * e.face < 122 && Math.abs(q.z - e.z) < 16 && q.y < 44) { e.seen[q.id] = 1; if (hurt(q, { dmg: 6, src: e, dir: e.face, kb: 1, stun: 26, stop: 4, type: 'zone' })) { q.tipsyT = 150; } } if (e.t === 22 && !W.flags.ilNose) say2('Ой. Это был концентрат.'); if (e.t > (W.flags.ilNose ? 40 : 160)) { if (!W.flags.ilNose) { W.flags.ilNose = 1; sayUp(tgt(), 'Я глазами нюхаю!', rd('Я глазами нюхаю!')); } openCloud(); } break;
      case 'cloud': break;
      // солнце: зажглось и печёт; потом Илюша сам бежит к зонту
      case 'sun': face(h); break;
      case 'burn': { let run = false; if (S.sun && S.sun.ok && (S.ph < 2 || S.sun.n)) { if (e.t > 14) run = !walkTo(lim(S.sun.x + (Math.sign(e.x - S.sun.x) || 1) * 52), S.sun.z, S.sun.n ? 4.8 : 3.6); } else face(h); if (e.t > (run ? BURN + 45 : BURN)) burnt(); break; }
      // Барселона
      case 'mid': face(h); if (walkTo(clamp(e.x, L() + 130, L() + 350), clamp(e.z, 24, 50), 2.2) || e.t > 90) { set('call'); alert(); say2(cyc('ilWh', WHEN)); } break;
      case 'call': face(h); if (e.t >= D3([66, 52, 42])) { set('pull'); Sound.sfx.rumble(); } break;
      case 'pull': if (e.t % 12 === 0) Sound.sfx.dash(); if (e.t >= 95) hug(); break;
      case 'hug': if (e.t > 46) done(S.caught ? 40 : 100); break;
      // прикол
      case 'ask': face(h); if (e.t >= 26 && !W.ban && !W.slow && !(W.as && W.as.id)) startShow(); break;
      case 'laugh': if (e.t % 26 === 1) { Sound.sfx.boing(); fx('ХА', e.x + ri(-20, 20), 88, e.z, 40, { txt: '#fff4dc' }); }
        if (e.t > D3([210, 180, 160])) { set('rest'); e.restT = 20; } break;
    }
    if (!S.cloud) e.x = clamp(e.x, L() + 34, L() + 446);
  }
  // Тянет всех: героев, своих, мелочь на полу
  function pullAll() { const v = D3([1.15, 1.45, 1.7]), go = (q, k) => { const d = e.x - q.x; if (Math.abs(d) > 18) q.x += Math.sign(d) * v * k; q.z += clamp((e.z - q.z) * .02, -.5, .5) * k; }; for (const q of W.ents) if (q !== e && live(q) && !q.boss && (q.team === 'e' ? !q.y : free(q) && q.st !== 'mv' || q.st === 'mv' && MV[q.mv].air)) go(q, q.team === 'e' ? 1.2 : q.y > 0 ? .5 : 1); for (const i of W.items) if (i.name === 'coin') go(i, 1.6); }
  function hug() {
    let n = 0; set('hug'); shake(6); Sound.sfx.slam(); fx('ring', e.x, 0, e.z, 18);
    for (const q of W.heroes) if (live(q) && Math.abs(q.x - e.x) < 48 && Math.abs(q.z - e.z) < 22 && q.y < 40 && hurt(q, { dmg: 12, src: e, dir: Math.sign(q.x - e.x) || 1, kb: 3.4, up: 4, stop: 10, heavy: true, type: 'zone' })) n++;
    S.caught = n; /* поймал — хохочет, промахнулся — лупит кулаками в пол */ for (const q of W.ents) if (q.team === 'e' && !q.boss && live(q) && !q.y && q.st !== 'grabbed' && Math.abs(q.x - e.x) < 54) { { const g = cyc('ilGo', GONE); sayUp(q, g, rd(g)); } q.tok = false; knock(q, Math.sign(q.x - e.x) || 1, 4.5, 5); } // гопник выскакивает из объятий цел: свои своих не ранят
    S.hint = null;
  }

  // --- Общий шаг ---
  function step() {
    if (S.sayT > 0) S.sayT--; if (S.hint && --S.hint.n <= 0) S.hint = null;
    if (S.fin) return stepFin(); if (S.tr) return stepTr();
    if (S.wreck) stepWreck(); if (S.ph === 1 && (!S.rode || S.ride || S.wreck && S.wreck.t < 200)) e.hp = Math.max(e.hp, Math.ceil(e.max * THR[1]) + 1); // часть не кончится, пока не покатался и не дочитали реплику
    if (S.ph < 2 && e.hp <= e.max * THR[S.ph]) { e.hp = Math.round(e.max * THR[S.ph]); return beginTr(); }
    if (S.cloud) stepCloud(); stepSun(); if (S.fin || S.tr) return; if (e.st === 'pull') pullAll(); if (S.ride) return;
    if (!W.heroes.some(live)) return;
    if (!S.cloud && !rideDue() && --S.gopT <= 0) { S.gopT = D3([1100, 800, 600]); if (foes().filter(q => !q.boss).length < 1) for (let i = 0; i < (S.ph || W.diff === 0 ? 1 : 2); i++) { const s = e.x > L() + 240 ? -1 : 1; foe('gop', i + S.ph, L() + (s > 0 ? 504 : -24), 22 + i * 28, { bark: 0, coins: 1 }); } }
    if (W.mercy && W.t % 700 === 0 && !W.items.some(i => i.name === 'pickle')) item('pickle', L() + ri(80, 400), ri(24, 60), 90);
    if (S.ph === 1 && !S.cloud && !rideDue() && !(S.wreck && S.wreck.t < 260) && !['call', 'pull', 'hug', 'sun', 'burn'].includes(e.st) && --S.suitT <= 0) suitcase(); if (S.ph === 2) stepTrain(); if (S.ph && !S.sun && !rideDue() && !(S.wreck && S.wreck.t < 200)) speaker();
  }
  // Громкая связь: отказала, отказала ещё раз через 12 секунд, сдалась на перроне, и тут же поезд, а он проехал мимо. После поражения не повторяет.
  // Ждёт, пока Илюша договорит; только объявление поезда опаздывать не может
  function speaker() {
    const f = W.flags, n = f.ilSpk || 0, t = S.spk = (S.spk || 0) + 1; if (!(S.ph === 1 ? !e.bub && (n === 0 && t > 20 || n === 1 && t > 750) : n < 3 ? S.trainT < (e.bub ? 60 : 130) : n === 3 && S.train && S.train.out > 30)) return;
    f.ilSpk = S.ph === 1 ? n + 1 : Math.max(3, n + 1); off('speaker', SPEAK[f.ilSpk - 1], rd(SPEAK[f.ilSpk - 1])); Sound.sfx.item();
  }
  // Вокзал: чемоданы едут по линиям, их можно отбить обратно
  function suitcase() {
    S.suitT = D3([330, 250, 190]); const h = hero(), dir = h.x > L() + 240 ? 1 : -1, z = clamp(h.z, 8, 64), w = D3([66, 54, 44]), n = S.bag = ((S.bag === undefined ? -1 : S.bag) + 1) % 3; if (!W.flags.ilSock) { W.flags.ilSock = 1; sayUp(h, SOCKS, rd(SOCKS)); } hint('suit', 'ЧЕМОДАН! ОТБЕЙ ЕГО, {a}', 160); Sound.sfx.tick();
    zone({ x: L() + 240, z, rx: 250, rz: 9, rect: 1, warn: w, act: 1, dmg: 0, dir, draw: laneDraw, onFire: () => { Sound.sfx.dash(); shot({ x: L() + (dir > 0 ? -30 : 510), z, y: 14, vx: dir * D3([2.6, 3.2, 3.8]), dmg: 10, r: 13, name: 'suit', n, up: 2.8, kb: 2.4, life: 400, reflect: true, draw: drawSuit, onReflect: s => { s.name = 'suit'; s.vx = Math.sign(e.x - s.x) * 5.4 || s.vx; const T = Math.max(8, Math.abs(e.x - s.x) / 5.4); s.vz = clamp((e.z - s.z) / T, -2.4, 2.4); s.life = 200; fx('ОТПРАВЛЕНО!', s.x, 50, s.z, rd('ОТПРАВЛЕНО!'), { txt: '#ffd84a' }); } }); } });
  }
  // Перрон: скорый влетает у дальнего края, у надписи притормаживает, все машут, и уходит, не остановившись.
  // Опасен край только рядом с поездом и только пока поезд летит (T.hot): зона растёт вместе с ним и гаснет, когда он затормозил
  function stepTrain() {
    S.trainT--; const T = S.train, Z = S.tz; if (Z && !T) { const t = Z.t; if (t === 8 || t === 22 || t === 34) Sound.sfx.bad(); } // гудок: два коротких, длинный
    if (T) {
      T.t++; if (T.out || T.slow >= T.n) { if (!T.out) { Sound.sfx.bad(); Sound.sfx.rumble(); } T.out = (T.out || 0) + 1; T.v += .22; } else { T.v = clamp((T.x + 75) * .09 + .45, .45, 11); if (T.v < 1) T.slow++; } T.x -= T.v;
      if (T.hot && T.v < 4) { T.hot = 0; Z.dead = true; S.tz = null; Sound.sfx.tape(); } if (T.hot) { const n = Math.max(0, T.x); Z.x = L() + (n + 520) / 2; Z.rx = (520 - n) / 2; if (T.t % 5 === 0) { shake(2); puff(L() + ri(Math.round(n), 470), 6, 2, 1); } }
      if (T.hot && e.z < 17 && !T.hit && T.x < e.x - L() && !S.cloud) { T.hit = 1; hurt(e, { dmg: 36, src: W.heroes[0], dir: 1, stop: 8, heavy: true, type: 'zone' }); if (!S.fin) { dizzy(100, 1.35, [20, 26, 18]); S.flip = 1; /* поезд сносит влево */ e.z = 24; } } if (T.x < -812) S.train = null; return;
    }
    if (S.trainT > 0 || Z) return; const w = D3([110, 90, 76]), k = S.rides = (S.rides === undefined ? 0 : S.rides + 1); S.trainT = D3([760, 620, 520]) + 138; hint('train', L0('ПОЕЗД! ОТ КРАЯ!|TRAIN! MIND THE EDGE!|¡TREN! ¡LEJOS DEL BORDE!'), 130); Sound.sfx.rumble();
    S.tz = zone({ x: L() + 240, z: 6, rx: 262, rz: 9, rect: 1, warn: w, act: 200, dmg: 12, up: 3.2, h: 200, draw: edgeDraw, onHit: q => { q.vz = 3; }, onFire: () => { S.train = { x: 486, v: 11, t: 0, slow: 0, n: Math.max(k ? 0 : 190, rd('МУРОМ — БАРСЕЛОНА', RIDE[k % 3]) - 44), hot: 1, s: RIDE[k % 3] }; Sound.sfx.stomp(); } });
  }
  function clean() { W.zones = []; W.waves = []; W.shots = []; S.sun = null; S.hint = null; S.peek = null; S.train = S.tz = null; if (S.cloud) endCloud(); for (const h of W.heroes) { if (h.hold) release2(h); h.tipsyT = 0; } for (const q of W.ents) if (q.team === 'e' && !q.boss && live(q)) { q.gone = true; puff(q.x, q.z, 10, 4); } }

  // --- «РУЧНАЯ КЛАДЬ»: надул чемодан до потолка и катается верхом туда и обратно ---
  // S.title — название, мир стоит. S.ride.st: set ставит чемодан → pump качает → hop запрыгнул → aim полоса видна, колёса буксуют → go проезд; aim и go трижды.
  // Правило одно: уйди с полосы по глубине. Третий проезд кончается в стене; удар сзади или сбоку на развороте — врезается сразу. S.wreck — что осталось до конца вокзала
  const BW = 75, BH = 122, LANE = 13, TITLE = 90, stopX = s => L() + 240 + s * 136, wallX = s => L() + 240 + s * 152, aimT = () => D3([104, 78, 64]);
  const rideDue = () => S.ph === 1 && !S.rode && e.hp <= e.max * .56;
  const calm = () => !S.show && !S.sun && !S.cloud && !W.radio && !W.ban && !W.slow && !(W.soloT > 0) && !(W.as && W.as.id) && !W.les && !W.zones.length && !(e.bub && e.bub.n > 6) && W.heroes.every(h => !live(h) || !['solo', 'script', 'fall', 'down', 'getup', 'ko'].includes(h.st) && !(h.bub && h.bub.n > 20));
  const big = on => { e.w = on ? 62 : 14; e.ht = on ? 150 : 76; e.dz = on ? 14 : 3; e.noShadow = !!on; };
  function rideOn() {
    clean(); rideArt(); const s = e.x > L() + 240 ? 1 : -1; set('bag'); e.y = 0; e.bub = null; e.face = -s; S.rode = 1; S.title = TITLE; S.poise = 0; S.chain = false;
    S.ride = { st: 'set', t: 0, n: 0, s, d: -s, X: stopX(s), k: .24, i: 0, w: 0, v: 0, sq: 0, Z: null }; S.gate = 0; shake(10); Sound.sfx.gong(); Sound.sfx.slam();
  }
  function stepRide() {
    const R = S.ride, to = st => { R.st = st; R.t = 0; }; R.t++; e.vx = e.vz = 0; W.tip = null; S.gate = Math.min(1, S.gate + .045); if (S.gate > .95 && !R.shut) { R.shut = 1; Sound.sfx.clank(); shake(4); } if (R.sq > 0) R.sq--;
    if (R.st === 'set') { const dx = L() + 240 + R.s * 34 - e.x; e.z += clamp(36 - e.z, -1.2, 1.2); if (Math.abs(dx) > 3 && R.t < 90) { e.x += clamp(dx, -3, 3); e.walk += 3; e.face = Math.sign(dx); } else if (Math.abs(e.z - 36) < 2) { e.face = R.s; R.x0 = e.x; to('pump'); Sound.sfx.throw(); } }
    else if (R.st === 'pump') { // шесть качков, на шестом упёрся в потолок
      if (R.t >= 22 && (R.t - 22) % 17 === 0 && R.i < 6) { R.i++; (R.i % 2 ? Sound.sfx.tape : Sound.sfx.boing)(); puff(e.x + R.s * 8, 38, 0, 2); if (R.i === 1) say2('Это ручная кладь!'); }
      const k = .24 + R.i / 6 * 1.2; R.k = near(R.k, k, .035); if (R.i === 6 && R.k >= k && !R.top) { R.top = R.t; hint('bag', 'УЙДИ С ДОРОГИ ЧЕМОДАНА!', 66 + aimT()); Sound.sfx.stomp(); shake(9); for (let j = 0; j < 9; j++) fx('puff', R.X + (j - 4) * 14, 176, 36, 40, { vy: -1.4, vx: (j - 4) * .2 }); }
      if (R.top && R.t > R.top + 26) { to('hop'); Sound.sfx.jump(); }
    } else if (R.st === 'hop') { R.k = near(R.k, 1, .03); e.x = lerp(R.x0, R.X, Math.min(1, R.t / 30)); if (R.t >= 30) { e.x = R.X; e.face = R.d; big(true); R.sq = 16; Sound.sfx.boing(); shake(4); to('aim'); } }
    else if (R.st === 'aim') {
      const w = aimT(); if (R.t === 1) { const l = W.heroes.filter(live), h = l[R.n % Math.max(1, l.length)] || W.heroes[0]; R.z0 = e.z; R.z1 = clamp(h.z, 16, 54); R.Z = zone({ x: L() + 240, z: R.z1, rx: 250, rz: LANE, rect: 1, warn: w + 2, act: 400, dmg: 12, kb: 3.4, up: 4, h: 200, draw: rideLane, onHit: () => { R.hit = 1; } }); if (R.hit) { R.hit = 0; hint('bag', 'УЙДИ С ДОРОГИ ЧЕМОДАНА!'); } /* сбил — напомним */ Sound.sfx.bad(); }
      const k = Math.min(1, R.t / 26); e.z = lerp(R.z0, R.z1, k * k * (3 - 2 * k)); if (R.t > w - 46) { R.w += .55 * R.d; if (R.t % 4 === 0) puff(e.x - R.d * 64, e.z + 2, 0, 2); if (R.t % 16 === 0) Sound.sfx.dash(); }
      if (R.t >= w) { R.v = .6; R.Z.t = R.Z.warn; R.Z.x = e.x; R.Z.rx = BW - 8; to('go'); Sound.sfx.rumble(); }
    } else { // проезд: перед остановкой тормозит, в последний раз тормозов нет
      const last = R.n === 2, rem = ((last ? wallX : stopX)(R.d) - e.x) * R.d; R.v = Math.min(D3([3.7, 4.5, 5.3]) + R.n * .7, R.v + .17, last ? 99 : Math.sqrt(.44 * Math.max(0, rem)) + .3); e.x += R.v * R.d; R.w += R.v * .1 * R.d; R.Z.x = e.x; if (R.v < 1.5 && R.t > 20) R.Z.dead = true; if (R.t % 5 === 0) puff(e.x - R.d * 66, e.z + 2, 0, 1); if (R.t % 14 === 0) shake(2);
      if (last && rem <= R.v) crash(R.d); else if (!last && rem < 2) { R.Z.dead = true; R.n++; R.d = -R.d; e.face = R.d; R.sq = 16; Sound.sfx.tape(); to('aim'); }
    }
  }
  // Бьют по чемодану. Считается только разворот и только не в лоб
  function rideHit(h) {
    const R = S.ride, q = h.src, turn = R.st === 'aim' && R.n > 0; if (turn && !(q && h.type === 'melee' ? (q.x - e.x) * R.d > 0 && Math.abs(q.z - e.z) < LANE - 2 : h.dir === -R.d)) { h.dmg = Math.max(h.dmg, 20); Sound.sfx.cheer(); crash(-R.d); return; }
    if (!(R.ding > W.t)) { R.ding = W.t + 40; Sound.sfx.clank(); R.sq = 8; if (turn) fx('СБОКУ!', e.x + R.d * 50, 60, e.z + 20, rd('СБОКУ!'), { txt: '#ffd84a' }); } return false;
  }
  function crash(s) {
    e.x = wallX(s); const X = e.x, z = e.z; W.zones = []; S.ride = null; S.hint = null; big(false); const J = []; for (let i = 0; i < 17; i++) J.push({ k: i % 6, x0: X + ri(-40, 40), x: clamp(X - s * ri(-50, 250), L() + 36, L() + 444), z0: z, z: ri(4, 66), h: ri(50, 130), d: i * 2, T: ri(34, 56), r: ri(-2, 2) * .35 });
    S.wreck = { t: 0, s, z, junk: J, hat: null }; S.fly = 1; dizzy(260, 1.3, [34, 50, 34]); S.flip = s; e.inv = 34; e.face = s; hitstop(16); shake(14); flash('#fff4dc', 12); Sound.sfx.slam(); Sound.sfx.crash2(); Sound.sfx.pop(); fx('ring', X, 0, z, 20);
    for (const i of [0, 1]) fx(half, X, 60, z + 2, 46, { i, vx: (i ? 1.6 : -1.6) - s * 1.5, s }); puff(X, z, 40, 9); puff(X, z, 0, 9); 
  }
  function boom() { const w = S && S.wreck; if (!w || w.t > 84 || S.ph !== 1) return; const q = clamp(w.t / 6, 0, 1), m = Type.width(c, tr('БАБАХ!'), 4) / 2 + 10; if (w.t < 72 || w.t & 2) text(c, 'БАБАХ!', w.s > 0 ? VW - m - 20 : m + 20, 44 + Math.round((1 - q) * 30), '#ffd84a', { align: 'center', scale: 4, line: '#8a1430' }); }
  function stepWreck() {
    const w = S.wreck; w.t++; if (w.t < 60 && w.t % 9 === 0) Sound.sfx.land(); if (w.t === 40) { const l = W.heroes.filter(h => live(h) && !['fall', 'down', 'ko'].includes(h.st)).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0]; w.hat = { q: l && rng() < .7 ? l : e, n: 170 }; Sound.sfx.pop(); }
    if (w.hat && --w.hat.n <= 0) w.hat = null; if (w.t === 62) say2('Она в размер была!', 140);
  }

  // Рисунки приёма: большой чемодан в двойном размере, колесо, всадник без маленького чемодана, вещи, рольставня
  let bag = null;
  function rideArt() {
    if (bag && (bag.rider || !sheet2())) return; bag = { rider: null };
    const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }, gr = (x, a, b, q, w, st) => { const g = x.createLinearGradient(a, b, q, w); st.forEach((v, i) => g.addColorStop(i / (st.length - 1), v)); return g; };
    bag.body = drawn(300, 226, (P, x) => {
      rr(x, 0, 0, 300, 226, 40); x.fillStyle = INK; x.fill(); x.save(); rr(x, 5, 5, 290, 216, 36); x.clip(); x.fillStyle = gr(x, 0, 0, 0, 226, ['#ffd84a', '#f5b81a', '#eaa50e', '#cf860a']); x.fillRect(0, 0, 300, 226);
      for (let y = 20; y < 212; y += 24) { rr(x, 20, y, 260, 17, 8); x.fillStyle = '#b8780c'; x.fill(); rr(x, 20, y, 260, 13, 6); x.fillStyle = gr(x, 0, y, 0, y + 13, ['#fff0a0', '#ffd23a', '#f0ae16']); x.fill(); }
      x.fillStyle = gr(x, 0, 0, 300, 0, ['rgba(90,40,0,.5)', 'rgba(90,40,0,0)', 'rgba(90,40,0,0)', 'rgba(90,40,0,0)', 'rgba(90,40,0,0)', 'rgba(90,40,0,0)', 'rgba(90,40,0,.5)']); x.fillRect(0, 0, 300, 226); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(46, 0); x.lineTo(84, 0); x.lineTo(24, 226); x.lineTo(-14, 226); x.fill();
      P(0, 110, 300, 7, '#6a4208'); P(0, 112, 300, 2, '#ffe88a'); for (const X of [88, 196]) { P(X, 102, 18, 24, INK); P(X + 2, 104, 14, 20, '#c8c8d4'); P(X + 2, 104, 14, 4, '#ffffff'); P(X + 7, 112, 4, 7, INK); }
      for (const [X, Y, a] of [[5, 5, 0], [295, 5, 1], [295, 221, 2], [5, 221, 3]]) { x.save(); x.translate(X, Y); x.rotate(a * Math.PI / 2); x.fillStyle = INK; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 45, 0, Math.PI / 2); x.fill(); x.fillStyle = '#8a5a34'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 41, 0, Math.PI / 2); x.fill(); x.strokeStyle = '#c08a58'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 36, .15, 1.42); x.stroke(); P(20, 20, 6, 6, '#ffe07a'); x.restore(); }
      x.restore();
      const st = (X, Y, a, f) => { x.save(); x.translate(X, Y); x.rotate(a); f(); x.restore(); };
      st(66, 160, -.14, () => { P(-36, -25, 72, 50, INK); P(-34, -23, 68, 46, '#fff4dc'); P(-31, -20, 62, 40, '#58b8e0'); x.fillStyle = '#fff0a0'; x.beginPath(); x.arc(14, -6, 9, 0, 7); x.fill(); P(-31, 5, 62, 6, '#2c78b0'); P(-31, 11, 62, 9, '#ffe0a0'); P(-16, -10, 4, 26, '#8a5a34'); for (const [a, b, w] of [[-28, -12, 14], [-14, -14, 14], [-23, -17, 18]]) P(a, b, w, 4, '#3a9a4a'); }); // море, солнце, пальма
      st(236, 62, .16, () => { x.fillStyle = INK; x.beginPath(); x.arc(0, 0, 32, 0, 7); x.fill(); x.fillStyle = '#ff9ac8'; x.beginPath(); x.arc(0, 0, 29, 0, 7); x.fill(); x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 25, 0, 7); x.stroke(); P(-11, -6, 22, 22, INK); P(-9, -4, 18, 18, '#8ae0f0'); P(-9, 4, 18, 10, '#e8509a'); P(-6, -14, 12, 9, INK); P(-4, -13, 8, 6, '#ffd84a'); }); // духи
      st(232, 166, -.1, () => { P(-28, -24, 56, 48, INK); P(-26, -22, 52, 44, '#a8e0c8'); P(-26, 12, 52, 10, '#5ab08a'); x.imageSmoothingEnabled = false; x.drawImage(goose[0], -17, -20); }); // гусь
    });
    bag.wheel = drawn(44, 44, (P, x) => { const o = (r, q) => { x.fillStyle = q; x.beginPath(); x.arc(22, 22, r, 0, 7); x.fill(); }; o(22, INK); o(18, '#4a4a58'); o(13, '#c8c8d4'); x.fillStyle = '#6a6a7a'; for (let i = 0; i < 4; i++) { x.save(); x.translate(22, 22); x.rotate(i * Math.PI / 2); x.fillRect(-2, 3, 4, 11); x.restore(); } o(5, INK); o(3, '#ffd84a'); });
    if (sheet2()) bag.rider = drawn(192, 192, (P, x) => { x.drawImage(sheet2(), 384, 192, 192, 192, 0, 0, 192, 192); x.fillStyle = '#383a46'; for (const y of [148, 167]) { x.beginPath(); x.arc(132, y, 5.4, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.beginPath(); [[65, 140], [80, 139], [86, 145], [110, 145], [114, 139], [124, 139], [129, 144], [129, 176], [134, 184], [54, 184], [55, 172], [60, 160], [62, 146]].forEach(([X, Y], i) => i ? x.lineTo(X, Y) : x.moveTo(X, Y)); x.fill(); });
    const sh = (a, b, d) => drawn(28, 22, P => { P(4, 0, 20, 5, INK); for (let y = 4; y < 22; y++) { const f = Math.round((y - 4) * .22), g = y < 14 ? 0 : 1 + (y - 14 >> 2); P(4 - f, y, 10 + f - g, 1, INK); P(14 + g, y, 10 + f - g, 1, INK); if (y > 20) continue; P(5 - f, y, 8 + f - g + (g ? 0 : 1), 1, y > 18 ? d : a); P(14 + g + (g ? 1 : 0), y, 8 + f - g + (g ? 0 : 1), 1, y > 18 ? d : a); } P(5, 1, 18, 3, d); P(12, 3, 1, 5, '#ffffff'); P(15, 3, 1, 4, '#ffffff'); for (const [X, Y] of [[6, 8], [9, 14], [18, 9], [21, 15], [4, 16]]) { P(X, Y, 3, 1, b); P(X + 1, Y - 1, 1, 3, b); } }), fl = a => drawn(18, 9, P => { P(1, 2, 16, 7, INK); P(0, 4, 18, 4, INK); P(2, 3, 14, 4, a); P(2, 6, 14, 1, '#ffffff'); P(8, 0, 6, 4, INK); P(9, 1, 4, 3, '#ffd84a'); }), sw = (a, b) => drawn(20, 12, P => { P(0, 0, 20, 5, INK); P(3, 5, 14, 3, INK); P(6, 8, 8, 4, INK); P(1, 1, 18, 3, a); P(4, 4, 12, 3, a); P(7, 7, 6, 4, a); for (const [X, Y] of [[4, 2], [9, 5], [14, 2]]) P(X, Y, 2, 2, b); });
    bag.wear = [sh('#e8417a', '#ffd84a', '#ff9ab8'), fl('#38b0a0'), sw('#3a78d0', '#ffffff'), sh('#2ca08a', '#fff4dc', '#7ae0c0'), sw('#f08a2a', '#fff4dc'), sh('#4a6ad0', '#8ae0ff', '#90a8ff')];
    bag.gate = [0, 1].map(bad => drawn(28, 250, (P, x) => { for (let i = 0; i < 28; i++) { const a = 30 - i * 30 / 27, b = 178 + i * 70 / 27; P(i, a, 1, b - a, INK); for (let n = 0; n < 15; n++) { const y = lerp(a, b, n / 15), h = (b - a) / 15; P(i, y + 1, 1, h - 1, n === 14 ? (i >> 2) + 1 & 1 ? '#ffd84a' : INK : '#7a8296'); if (n < 14) { P(i, y + 1, 1, 2, '#b8c0d0'); P(i, y + h - 2, 1, 2, '#4e566a'); } } } P(0, 30, 2, 148, INK); P(2, 30, 1, 148, '#d0d8e4');
      if (bad) { const H = [[0, 92], [9, 78], [14, 88], [23, 66], [28, 74], [28, 224], [20, 214], [13, 226], [7, 204], [0, 196], [5, 170], [1, 146], [6, 120]], path = () => { x.beginPath(); H.forEach(([X, Y], i) => i ? x.lineTo(X, Y) : x.moveTo(X, Y)); x.closePath(); }; path(); x.fillStyle = '#18121e'; x.fill(); x.strokeStyle = '#e8eef8'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#2c4a78'; x.fillRect(10, 100, 18, 60); x.fillStyle = '#fff0a0'; x.fillRect(18, 112, 3, 3); path(); x.strokeStyle = INK; x.lineWidth = 1; x.stroke(); } }));
  }
  function half(x, y, k, f) { c.save(); c.globalAlpha = clamp((1 - k) * 2.5, 0, 1); c.translate(Math.round(x), Math.round(y - Math.sin(k * 2.6) * 60 + k * k * 70)); c.rotate((f.i ? 1 : -1) * k * 4); c.drawImage(bag.body, f.i * 150, 0, 150, 226, -37, -56, 75, 113); c.restore(); }
  // Чемодан: x, y — середина снизу; kx, ky — растяжение; w — поворот колёс; d — куда едет (ручка сзади)
  function bigBag(x, y, kx, ky, w, d) {
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(kx, ky); for (const [q, a, b] of [[INK, 0, 0], ['#c8c8d4', 1, 2]]) { c.fillStyle = q; for (const X of [44, 64]) c.fillRect(-d * X - 3 + a, -BH - 22 + a, 6 - b, 34); c.fillRect(-d * 54 - 15 + a, -BH - 26 + a, 30 - b, 7 - b); } c.drawImage(bag.body, -BW, -BH, BW * 2, 113); c.restore();
    for (const X of [-54, -20, 20, 54]) { c.save(); c.translate(Math.round(x + X * kx), Math.round(y - 10 * Math.min(1, ky))); c.rotate(w); const r = 11 * Math.min(1, kx); c.drawImage(bag.wheel, -r, -r, r * 2, r * 2); c.restore(); }
  }
  function drawRide(q, x, y) {
    const R = S.ride, gx = R.X - L(), gy = FLOOR + 36, wk = 4 + (Math.floor(q.walk / 13) & 3), sq = R.sq > 0 ? Math.sin(R.sq * .8) * R.sq * .008 : 0;
    if (R.st === 'set') { c.drawImage(suit[0], Math.round(x - q.face * 26 - 17), Math.round(y - 33)); il(S.title > 0 || !R.t ? 29 : wk, x, y, q.face); return; }
    if (R.st === 'pump' || R.st === 'hop') {
      if (R.st === 'pump' && R.t < 14) { const k = R.t / 14; c.drawImage(suit[0], Math.round(lerp(x - 9, gx - 17, k)), Math.round(lerp(y, gy, k) - 33 - Math.sin(k * Math.PI) * 26)); il(R.t < 5 ? 20 : 21, x, y, q.face); return; }
      c.globalAlpha = .34; c.fillStyle = INK; ell(gx, gy, 78 * R.k, 14 * Math.min(1, R.k)); c.globalAlpha = 1; const j = R.st === 'pump' && R.i && !R.top ? Math.sin(R.t * .9) * .03 : 0; bigBag(gx + (R.top && R.st === 'pump' ? (R.t & 2) - 1 : 0), gy, R.k * (1 + j) * (R.top && R.st === 'pump' ? 1.05 : 1), R.k * (1 - j), 0, R.d);
      if (R.st === 'hop') { const k = R.t / 30; il(30, x, y + 15 - k * (BH - 6) - Math.sin(k * Math.PI) * 26, q.face); return; }
      const n = (R.t - 22) % 17, dn = R.t >= 22 && !R.top && n < 9, px = Math.round(x + q.face * 1), py = Math.round(y); c.fillStyle = INK; for (let i = 0; i < 20; i++) { const k = i / 19; c.fillRect(Math.round(lerp(px, gx - R.s * 70 * R.k, k)), Math.round(py + 1 + Math.sin(k * 9.4) * 3), 4, 3); } // шланг
      il(R.top ? 3 : dn ? 31 : 19, x, y, q.face); if (!R.top) { c.fillStyle = INK; c.fillRect(px - 6, py - 14, 12, 16); c.fillStyle = '#d8303a'; c.fillRect(px - 4, py - 13, 8, 13); c.fillStyle = '#ff8a7a'; c.fillRect(px - 3, py - 13, 2, 13); if (!dn) { c.fillStyle = INK; c.fillRect(px - 2, py - 26, 4, 12); c.fillRect(px - 9, py - 29, 18, 5); } } return; // насос
    }
    const turn = R.st === 'aim' && R.n > 0 && R.t < 18 ? Math.abs(Math.cos(R.t / 18 * Math.PI)) * .5 + .5 : 1, go = R.st === 'go', rev = R.st === 'aim' && R.t > aimT() - 46, bob = go ? Math.round(Math.abs(Math.sin(R.t * .24)) * 4) : rev ? (R.t >> 1) & 1 : Math.round(Math.sin(R.t * .15) + 1);
    c.globalAlpha = .4; c.fillStyle = INK; ell(x, y, 80, 13); c.globalAlpha = W.heroes.some(h => live(h) && h.z < q.z && Math.abs(h.x - q.x) < 88) ? .5 : 1; const X = x + (rev ? (R.t & 2) - 1 : 0); bigBag(X, y, turn * (1 + sq), 1 - sq, R.w, R.d);
    const Y = y - Math.round(BH * (1 - sq)) + 21 - bob, f = R.st === 'aim' && R.n > 0 && R.t < 9 ? -R.d : R.d; if (bag.rider) { c.save(); c.translate(X, Y); c.rotate((go ? Math.sin(R.t * .2) * .09 : 0) - (go ? .06 : 0) * R.d); c.scale(f * .5, .5); c.drawImage(bag.rider, -96, -182); c.restore(); } else il(22, X, Y, f); c.globalAlpha = 1;
    if (go) { c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 7; i++) c.fillRect(Math.round(x - R.d * (92 + (i * 23 + R.t * 9) % 60) - 13), Math.round(y - 14 - i * 16), 26, 1); }
  }
  function rideLane(z, x, y) {
    const R = S.ride; if (!R) return; const on = R.st === 'go', ex = e.x - L(), a = on ? (R.d > 0 ? ex : 0) : 0, b = on ? (R.d > 0 ? VW : ex) : VW, k = clamp(z.t / z.warn, 0, 1), h = LANE + 2; if (b <= a) return; c.globalAlpha = on ? .45 : .24 + .12 * Math.sin(z.t * .3); c.fillStyle = '#ff3a4a'; c.fillRect(a, y - h, b - a, h * 2); c.globalAlpha = .9; c.fillRect(a, y - h, b - a, 1); c.fillRect(a, y + h - 1, b - a, 1); if (!on) { c.globalAlpha = .35; c.fillRect(R.d > 0 ? 0 : VW * (1 - k), y - h, VW * k, h * 2); }
    c.globalAlpha = .85; c.fillStyle = '#ffd84a'; for (let i = 0; i < 8; i++) { const X = Math.round(((i * 62 + R.d * W.t * 2.4) % 496 + 496) % 496 - 8); if (X < a || X > b) continue; for (let j = 0; j < 8; j++) c.fillRect(X + R.d * j, y - 8 + j, 4, 1), c.fillRect(X + R.d * j, y + 8 - j, 4, 1); } c.globalAlpha = 1;
  }
  const rag = (j, x, y, r) => { const im = bag.wear[j]; c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(r); c.drawImage(im, -im.width * .42, -im.height * .42, im.width * .84, im.height * .84); c.restore(); };
  // Вокзал: рольставни по краям на время катания; потом дыра, трещины, шорты на табло и вещи на полу
  function hall() {
    const w = S.wreck, g = S.ride ? S.gate : w ? clamp(1 - (w.t - 20) / 40, 0, 1) : 0; if (!bag) return;
    for (const s of [-1, 1]) { const bad = w && w.s === s, k = bad ? 1 : g; if (k <= 0) continue; c.save(); c.translate(s > 0 ? 452 : 28, Math.round((k - 1) * 250)); c.scale(s, 1); c.drawImage(bag.gate[bad ? 1 : 0], 0, 0); c.restore(); }
    if (!w) return; const X = w.s > 0 ? 452 : 28; for (const l of [[[0, 96], [-14, 88], [-20, 74], [-36, 68]], [[0, 118], [-18, 122], [-30, 114], [-44, 120]], [[0, 140], [-12, 150], [-28, 148]], [[-14, 88], [-28, 92]], [[-30, 114], [-36, 102]]]) for (const [q, o] of [['#fff0c8', 1], [INK, 0]]) { c.strokeStyle = q; c.lineWidth = q === INK ? 2 : 1; c.beginPath(); l.forEach(([a, b], i) => i ? c.lineTo(X + w.s * a, b + o) : c.moveTo(X + w.s * a, b + o)); c.stroke(); }
    if (w.t > 46) { const k = Math.min(1, (w.t - 46) / 10); rag(0, 312, lerp(-10, 62, k), .3 + (w.t < 90 ? Math.sin(w.t * .4) * .25 * (1 - (w.t - 46) / 44) : 0)); }
  }
  const junkAt = (j, t) => { const k = clamp((t - j.d) / j.T, 0, 1); return [lerp(j.x0, j.x, k) - L(), FLOOR + lerp(j.z0, j.z, k) - Math.sin(k * Math.PI) * j.h - (1 - k) * 50, k]; };
  function junk(air) { const w = S.wreck; if (!w || S.ph !== 1) return; for (const j of w.junk) { if (w.t < j.d) continue; const [x, y, k] = junkAt(j, w.t); if (k < 1 === air) rag(j.k, x, y, j.r + (1 - k) * 9); } if (!air && w.t > 30) { c.drawImage(bag.wheel, Math.round(w.s > 0 ? 412 : 46), FLOOR + 50, 22, 12); } if (air && w.hat) hat(w.hat); }
  function hat(H) { // шорты на голове: у Илюши голова в каждом кадре на своём месте
    const q = H.q; if (!live(q) || q !== e && ['fall', 'down', 'getup', 'ko'].includes(q.st) || q === e && !['dizzy', 'idle', 'rest'].includes(e.st)) return; let x = q.x - L(), y = FLOOR + q.z - q.y; if (q === e) { const P = e.st === 'dizzy' ? { 25: [-46, 14], 26: [-17, 50], 27: [-10, 67], 14: [-6, 66] }[tumble(e.t, ...S.fall)[0]] : [0, 68]; if (!P) return; const f = e.st === 'dizzy' ? S.flip : e.face; x += P[0] * f; y -= P[1]; } else y -= 43; const k = clamp((170 - H.n) / 10, 0, 1); c.globalAlpha = clamp(H.n / 12, 0, 1); rag(3, x, y - (1 - k) * 60, Math.sin(W.t * .12) * .08); c.globalAlpha = 1;
  }
  function titleDraw() {
    const t = TITLE - S.title, k = clamp(t / 9, 0, 1), o = clamp(S.title / 9, 0, 1), h = Math.round(46 * Math.min(k, o)); c.fillStyle = INK; c.fillRect(-9, 134 - h, 498, h * 2); c.fillStyle = '#f5b81a'; c.fillRect(-9, 137 - h, 498, Math.max(0, h * 2 - 6)); c.save(); c.beginPath(); c.rect(-9, 137 - h, 498, Math.max(0, h * 2 - 6)); c.clip(); for (let i = -1; i < 14; i++) { c.fillStyle = i & 1 ? '#ffd84a' : '#eaa50e'; const X = i * 40 + t * 1.5 % 80; c.beginPath(); c.moveTo(X, 180); c.lineTo(X + 40, 180); c.lineTo(X + 66, 88); c.lineTo(X + 26, 88); c.fill(); }
    let sc = 6; const s = 'РУЧНАЯ КЛАДЬ'; while (sc > 2 && Type.width(c, tr(s), sc) > 440) sc -= .5; text(c, s, 240 + Math.round((1 - k) * 420) + (t > 9 && t < 18 ? (t & 2) * 2 - 2 : 0), Math.round(134 - sc * 4), '#ffffff', { align: 'center', scale: sc, line: '#8a1430' }); c.restore();
  }

  // --- Переезд: Илюша убегает и прикатывает чемодан ростом с избу. Слева от чемодана ещё старое место, справа уже новое ---
  // IN — чемодан въезжает, SWAP — встал и закрыл бойцов, меняем фазу; пока стоит, на нём читают бирку; OUT — толкнул дальше
  const IN = 96, SWAP = 140, OUT = 330, REST = 40, TRUNK = [
    ['Ваши вещи я уже собрал!', 'ХРУПКОЕ: ДУХИ', 'Не бросать. Не нюхать.'],
    [L0('Тут точно ваша одежда!|These are definitely your clothes!|¡Esta sí es vuestra ropa!'), L0('ОДЕЖДА|CLOTHES|ROPA'), L0('Прикол! Тут тоже духи.|Joke! It\'s perfume too.|¡Es broma! También es perfume.')]];
  const TERR = 'Ладно! Одну террасу отдам!'; // на перроне: начинает ещё за чемоданом
  function beginTr() { clean(); S.fly = 0; set('out'); e.y = 0; S.mul = 1; S.tr = { t: -35, p: S.ph }; Boss.ilia.phase = S.ph + 1; slowmo(20); shake(8); hitstop(8); Sound.sfx.slam(); W.ban = null; say2(S.ph ? 'В смысле, вам и здесь нравится?!' : 'Осторожно! На мне сегодня дорогое!'); }
  function stepTr() {
    const t = ++S.tr.t, X = trunkX(t); e.t++; e.inv = 3; e.vx = e.vz = 0; const m = clamp((t - 30) * 2, 0, 96);
    for (const h of W.heroes) { h.inv = Math.max(h.inv, 2); if (t < SWAP) h.x = clamp(h.x, L() + m, L() + VW - m); }
    if (t > 24 && t < IN) { e.face = 1; e.x = Math.min(L() + 560, e.x + 5); e.walk += 5; }
    if (t === IN) { Sound.sfx.rumble(); Sound.sfx.dash(); } if (t > IN && t < IN + 36 && t % 8 === 0) shake(3); if (t === SWAP - 4) { Sound.sfx.stomp(); shake(5); } if (t === OUT) { Sound.sfx.throw(); Sound.sfx.rumble(); }
    if (t === SWAP) { setPhase(S.ph + 1); e.x = L() + X + 396; e.z = 44; e.face = -1; e.bub = null; W.heroes.forEach((h, i) => { if (live(h)) { h.x = L() + 110 - i * 30; h.z = 38 + i * 12; h.y = 0; h.vx = h.vz = h.vy = 0; h.st = 'walk'; h.t = 0; h.face = 1; heal(h, D3([45, 35, 25])); } }); }
    if (t > SWAP && t < OUT + 30) for (const h of W.heroes) h.x = clamp(h.x, L() + 80, L() + 380); // за чемоданом
    if (t === OUT + 36) { banner(PLACE[S.ph], 90, '#ffd84a', 96); Sound.sfx.cheer(); } if (t === OUT && S.ph === 2) say2(TERR);
    if (t > OUT + 12) { const d = L() + 356 - e.x; if (Math.abs(d) > 1) { e.x += Math.max(d, -2); e.walk += 3; e.stroll = 1; } else e.stroll = 0; e.z += clamp(36 - e.z, -.4, .4); } // толкнул и подошёл на своё место
    if (t > OUT + 66) { S.tr = null; e.inv = 0; set('idle'); S.cd = 16; S.suitT = 200; S.trainT = 420; S.gopT = 760; }
  }
  const trunkX = t => t < IN ? 520 : t < SWAP - 4 ? REST + 480 * (1 - (t - IN) / (SWAP - 4 - IN)) ** 2 : t < OUT ? REST : REST - ((t - OUT) / 40) ** 2 * 430;

  // --- Развязка ---
  function iliaFinale() { const tx = S.train && S.train.x > -300 ? S.train.x : 490; clean(); S.finX = tx; S.fin = 1; W.slow = 0; e.hp = 1; set('fin'); e.y = 0; e.inv = 9999; W.ban = null; W.items = W.items.filter(i => i.name === 'coin'); W.botTarget = null; W.heroes.forEach((h, i) => { if (!live(h)) return; h.hold = null; h.carry = null; h.st = 'script'; h.t = 0; h.pose = 0; h.vx = h.vz = h.vy = 0; h.y = 0; h.inv = 0; h.bub = null; h.tx = L() + 200 - i * 34; h.tz = 40 + i * 12; h.face = 1; }); e.face = -1; e.bub = null; slowmo(30); hitstop(14); flash('#ffffff', 14); shake(10); Sound.sfx.slam(); }
  const TICK = 640; // билеты на экране 5,7 секунды: на них пять надписей
  // Сел на чемодан → разговор → две секунды тишины → «Поехали» → билеты крупно
  function stepFin() {
    const t = ++S.fin; W.tip = null; e.t++; e.face = -1; if (S.peek) S.peek.t++;
    for (const h of W.heroes) if (live(h) && h.st === 'script') { const dx = h.tx - h.x, dz = h.tz - h.z; if (t > 30 && Math.abs(dx) + Math.abs(dz) > 3) { h.x += clamp(dx, -2, 2); h.z += clamp(dz, -1.2, 1.2); h.walk += 2; h.pose = 4 + (Math.floor(h.walk / 11) & 3); h.face = Math.sign(dx) || 1; } else { h.pose = 0; h.face = t > 220 && t < 290 ? -1 : 1; } }
    if (t === 132) for (let i = 0; i < 8; i++) fx(drift, e.x + ri(-16, 16), 14 + ri(0, 50), e.z + 1, 24, /* переоделся в облаке духов; к разговору на 160 оно должно растаять */ { vy: .5, n: i }); if (t > 42 && t < 110) { const x0 = e.x; e.x = near(e.x, L() + 320, 2.9); e.walk += Math.abs(e.x - x0); e.z = near(e.z, 34, 1); if (t === 109) e.x = L() + 320; }
    if (t === 112) { Sound.sfx.stomp(); shake(5); puff(e.x, e.z, 0, 6); }
    if (t === 160) say([['ilia', 'Так, билеты я уже взял. Вы когда можете?'], ['nik', 'ЧАВООООО УДУМАЛ!'], ['kir', 'Билетов два. Нас четверо.'], ['ilia', 'Это мне и флакону. А вы ручная кладь!'], ['kir', 'Стойте. А прод?'], ['ilia', 'А перезагрузить пробовали?']]);
    if (t === 215) S.peek = { who: 'goose', s: 'ГА', t: 0, side: 1 }; if (t === 282) S.peek = null; if (t === 290) say([['kir', '…Поехали в Барселону.']]);
    if (t === 296) { Sound.sfx.win(); flash('#fff4dc', 10); }
    if (t > 400 && t < TICK - 6 && pads.some(p => p.hit.a || p.hit.ok)) S.fin = TICK - 6;
    if (t >= TICK) { W.flags.iliaWon = 1; for (const q of W.ents) if (q.team === 'e') q.gone = true; for (const h of W.heroes) if (live(h)) { h.st = 'walk'; h.pose = undefined; h.face = 1; } W.boss = null; }
  }

  // --- Подсказки боту ---
  function bot(h) {
    const P = (x, z) => ({ x, z, w: 10, st: 'pt' }); if (!S || S.tr || S.fin) return null;
    if (S.cloud) { const C = S.cloud; if (C.t < 90) return P(C.x, C.z); const q = [e, ...C.copies][C.pick]; return q && !q.gone ? q : e; }
    if (S.sun && !S.sun.out) return P(S.sun.x, S.sun.z);
    if (S.ride) { const R = S.ride, z = R.z1 === undefined ? 36 : R.z1; if (R.st === 'aim' && R.n > 0 && W.diff === 2 && R.t < aimT() - 30) return P(e.x - R.d * 34, clamp(z + (h.z > z ? 19 : -19), 2, 68)); return P(h.x, R.st === 'aim' || R.st === 'go' ? z > 35 ? z - 30 : z + 30 : 36); }
    if (e.st === 'pull' || e.st === 'call') return P(h.x + (h.x > e.x ? 1 : -1) * 120, h.z); if (S.ph === 2 && h.z < 20 && W.zones.length) return P(h.x, 44); return null;
  }

  // --- Рисование ---
  function drawIl(q, x, y) {
    if (S.card || S.tr && S.tr.t >= IN && S.tr.t < OUT) return; if (S.ride) return drawRide(q, x, y); const w = q.flash > 2, wk = 4 + (Math.floor(q.walk / 13) & 3), mv = Math.abs(q.vx) + Math.abs(q.vz) > .3; let f = 0, o = { white: w }, F = q.face; const put = ([n, dy]) => { f = n; y += dy; };
    if (S.cloud) { const A = S.cloud.atk; const w2 = D3([56, 46, 38]); f = A ? (A < w2 - 7 ? 16 : A < w2 ? 17 : A < w2 + 16 ? 18 : 19) : wk; if (q.part && W.diff === 0 && !A) o.a = .8; il(f, x, y, q.face, .5, o); return; }
    switch (q.st) {
      case 'idle': case 'near': case 'mid': f = mv ? wk : (W.t >> 5) & 1; break; case 'chase': f = wk; break; case 'wind': f = armed() ? 20 : q.t < windT() - 7 ? 16 : 17; if (q.t > windT() - 12) x += (q.t & 2) - 1; break; case 'act': f = q.t < 16 ? (armed() ? 21 : 18) : 19; break; case 'rest': f = (W.t >> 4) & 1; break;
      case 'out': { const t = S.tr ? S.tr.t : -99; if (t <= 24) { f = t < -22 ? 14 : t < -1 ? 28 : 29; if (t > 0 && S.tr.p === 1) c.drawImage(suit[0], Math.round(x - 17 - (25 - t) * 7), Math.round(y - 33 - (t >> 2 & 1))); if (f > 14) x += (W.t >> 1 & 1) * 2 - 1; } // получил, побагровел, заорал
        else if (t < SWAP && S.tr.p === 1) { const k = (t - 24) / 14; if (k < 1) { c.drawImage(suit[0], Math.round(x - 17), Math.round(y - 33)); f = 30; y += hop(k, 26); } else { f = 22; y -= (t >> 2) & 1; c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) c.fillRect(Math.round(x - 40 - i * 8 - (t * 3 + i * 5) % 9), Math.round(y - 6 - i * 13), 14, 1); } } // с вокзала уезжает на чемодане
        else f = t < SWAP || e.stroll ? wk : t < OUT + 13 ? 18 : 1; break; }
      case 'flinch': F = S.flip || F; if (S.fall) put(tumble(q.t, ...S.fall)); else f = q.t < 12 ? 14 : 27; break;
      case 'dizzy': { const T = S.fall, n = T ? T[0] + T[1] + T[2] : 0; F = T && S.flip || F; put(T ? tumble(q.t, ...T) : [q.t % 48 < 28 ? 27 : 14, 0]); if (S.fly) y -= Math.round(100 * (1 - (q.t / 34) ** 2)); if (q.t >= n) x += Math.round(Math.sin(W.t * .15) * 3); break; } case 'spray': f = 8; if (q.t > 24) x += (q.t >> 2) & 1; break; case 'puff': f = q.t < 34 ? 9 : q.t < 70 || q.t % 48 < 24 ? 14 : 27; break;
      case 'sun': f = 3; y -= (W.t >> 4) & 1; break; case 'burn': f = !S.sun || !S.sun.ok || S.ph === 2 && !S.sun.n ? 3 : q.t < 15 ? 28 : wk; break; case 'call': f = (q.t >> 3) % 3 ? 2 : 0; break; case 'pull': if (q.t < 80) { f = 3; y -= (W.t >> 3) & 1; } else { f = 30; y += hop((q.t - 80) / 15, 20); } break; case 'hug': if (S.caught) q.t < 30 ? put(ha(q.t)) : f = 14; else { f = q.t < 30 ? 31 : 28; if (q.t < 30) y -= q.t % 10 > 6 ? 1 : 0; } break; case 'ask': f = 12; break; case 'laugh': put(ha(q.t, 4)); break; case 'smug': f = (W.t >> 6) & 1 ? 3 : 12; break;
      case 'fin': { const t = S.fin, here = Math.abs(q.x - L() - 320) <= 3; if (t < 43) { F = S.flip || F; put(tumble(t, 14, 17, 12)); } else if (t < 112) { if (!here) f = wk; else if (t < 98) f = 12; else { f = 30; y += hop((t - 98) / 14, 28); } } else { f = t < 138 ? 22 : 15; if (f === 22 && t < 120) y -= t & 2 ? 1 : 0; } break; }
    }
    if (q.st === 'laugh' || q.st === 'dizzy') { c.globalAlpha = .3 + .2 * Math.sin(W.t * .3); c.fillStyle = '#ffd84a'; ell(x, y, 28, 7); c.globalAlpha = 1; }
    il(f, x, y, F, .5, o);
  }
  function drawSuit(s, x, y) { x = Math.round(x); y = Math.round(y); c.save(); c.translate(x, y); if (s.back) c.rotate(Math.floor(s.t / 3) * .785 * Math.sign(s.vx)); else c.translate(0, (s.t >> 2) & 1 ? -1 : 0); c.drawImage(suit[s.n || 0], -17, s.back ? -17 : -20); c.restore(); if (!s.back) text(c, BAGS[s.n || 0], x, y - 32, '#fff4dc', { align: 'center', line: INK }); if (!s.back) for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x - Math.sign(s.vx) * (22 + i * 7 + (s.t & 3)), y - 12 + i * 8, 9, 1); } }
  function laneDraw(z, x, y, k) { if (z.t > z.warn) return; c.globalAlpha = .26 + .12 * Math.sin(z.t * .35); c.fillStyle = '#ff3a4a'; c.fillRect(0, Math.round(y - 8), VW, 16); c.globalAlpha = .8; const w = Math.round(VW * k), X = z.dir > 0 ? 0 : VW - w; c.fillRect(X, Math.round(y - 8), w, 1); c.fillRect(X, Math.round(y + 7), w, 1); c.globalAlpha = 1; const bx = z.dir > 0 ? 18 : VW - 18; if ((z.t >> 2) & 1) text(c, '!', bx, y - 34, '#ff3a4a', { align: 'center', scale: 2, line: INK }); }
  function edgeDraw(z, x, y, k) {
    if (z.t <= z.warn) { c.globalAlpha = .3 + .2 * Math.sin(z.t * .3); c.fillStyle = '#ff3a4a'; c.fillRect(0, FLOOR, VW, 17); c.globalAlpha = .9; c.fillStyle = '#ffd84a'; const w = Math.round(VW * k); c.fillRect(VW - w, FLOOR + 16, w, 2); c.globalAlpha = 1; return; }
    const n = clamp(Math.round(z.x - z.rx - L()), 0, VW); c.globalAlpha = .4; c.fillStyle = '#ff3a4a'; c.fillRect(n, FLOOR, VW - n, 17); c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 12; i++) { const X = (i * 97 + 4000 - z.t * 17) % 560 - 60; if (X >= n) c.fillRect(X, FLOOR + 1 + (i * 5) % 15, 46, 1); } // красное ровно там, где поезд
  }
  function cone() { const k = e.t / D3([66, 52, 42]), y = Math.round(FLOOR + e.z); for (let i = 0; i < 122; i += 2) { const h = 3 + i * .1; c.globalAlpha = i / 122 < k ? .5 : .22; c.fillStyle = '#ff5ab0'; c.fillRect(Math.round(e.x - L() + e.face * i) - 1, Math.round(y - h), 2, Math.round(h * 2)); } c.globalAlpha = 1; }
  function haze(front) { const C = S.cloud, k = clamp(C.t / 40, 0, 1); for (let i = 0; i < (front ? 5 : 11); i++) { const a = i * 2.4 + C.t * .006, r = front ? 1 : .8, x = C.x - L() + Math.cos(a) * 130 * r + Math.sin(C.t * .02 + i) * 8, y = FLOOR + C.z + Math.sin(a * 1.7) * 24 + (front ? 18 : -26); c.globalAlpha = (front ? .3 : .42) * k; const s = 1.1 + (i % 3) * .3; c.drawImage(puffs[i % 3], Math.round(x - 48 * s), Math.round(y - 30 * s), Math.round(96 * s), Math.round(60 * s)); } c.globalAlpha = 1; }
  // Тень настоящего: поверх дымки, чтобы её было видно
  function trueShadow() { c.globalAlpha = .7 + (W.diff === 0 ? .2 * Math.sin(W.t * .2) : 0); c.fillStyle = INK; ell(e.x - L(), FLOOR + e.z, 28, 8); c.globalAlpha = 1; }
  function arrows() { const on = e.st === 'pull', y0 = FLOOR + e.z, ex = e.x - L(); c.globalAlpha = on ? .3 : .16; c.fillStyle = '#ffb02a'; ell(ex, y0, 48, 20); if (on) { c.globalAlpha = .5; c.fillStyle = '#ff3a4a'; ell(ex, y0, 48 * e.t / 95, 20 * e.t / 95); } c.globalAlpha = on ? .9 : .45; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (const z of [12, 36, 58]) { const d = 330 - ((i * 55 + W.t * (on ? 3.2 : 1.2) + z) % 330), x = Math.round(ex + s * d); if (d < 52 || x < -8 || x > 488) continue; c.fillStyle = '#e8417a'; for (let j = 0; j < 6; j++) c.fillRect(x + s * j, FLOOR + z - j, 3, 1 + j * 2); } c.globalAlpha = 1; }
  // Солнце с градусами, зонт и пятно тени. Место зонта в прыжке: первый раз с неба, второй — с прежнего места
  const SX = () => [90, 240, 390].map(x => [Math.min(Math.abs(x - S.sun.x + L()), Math.abs(x - e.x + L())), x]).sort((a, b) => b[0] - a[0])[0][1]; // подальше от зонта и от реплики
  function sunBack() {
    const U = S.sun, k = U.out ? clamp(1 - (U.out - (U.ok ? 0 : 60)) / 34, 0, 1) : U.k, hot = U.t >= U.T && !U.out, p = clamp(U.t / U.T, 0, 1); c.globalAlpha = (.1 + .16 * (U.n ? 1 : p)) * k; c.fillStyle = '#ff9a1a'; c.fillRect(-9, -9, 498, 290); c.globalAlpha = 1;
    U.sx = U.sx === undefined ? SX() : U.sx; const x = U.sx, y = Math.round(lerp(-60, 88, k)), r = 32 + (hot ? 7 : p * 5) + (U.t >> 3 & 1); for (let i = 0; i < 12; i++) { const a = i * .5236 + U.t * .012, d = r + 7 + (i & 1) * 5; for (const [q, col] of [[5, INK], [4, i & 1 ? '#ffb02a' : '#ffd84a']]) for (let j = 0; j < 9; j += 2) { c.fillStyle = col; const w = q - j * .35; c.fillRect(Math.round(x + Math.cos(a) * (d + j) - w), Math.round(y + Math.sin(a) * (d + j) - w), Math.round(w * 2), Math.round(w * 2)); } }
    c.fillStyle = INK; ell(x, y, r + 2, r + 2); c.fillStyle = '#ff9a1a'; ell(x, y, r, r); c.fillStyle = hot ? '#fff4c0' : '#ffd84a'; ell(x, y, r - 3, r - 3);
    text(c, '+' + (U.n ? 25 + Math.floor(p * 5) : 5 + Math.floor(p * 20)), x, y - 10, p > .7 && (hot || U.t >> 2 & 1) ? '#d8202a' : '#5a2410', { align: 'center', scale: 3 });
    if (U.out > 66) return; const X = Math.round(U.x - L()), Y = FLOOR + U.z, w = shadeW() + 4, inn = !U.out && W.heroes.some(h => live(h) && shaded(h)); c.globalAlpha = U.out ? 0 : inn ? 1 : .5 + .4 * Math.sin(U.t * .25); c.fillStyle = '#a8ff6a'; ell(X, Y, w + 3, 22); c.globalAlpha = 1; c.fillStyle = '#2a5a7a'; ell(X, Y, w, 19);
  }
  let umb = null;
  function umbDraw(x, y) {
    const U = S.sun, d = clamp(U.t / 20, 0, 1); let dy = 0; if (U.out) dy = -((Math.max(0, U.out - 66) / 34) ** 2) * 260; else if (U.n && U.px !== null) { x = Math.round(lerp(U.px - L(), x, d)); dy = -Math.sin(d * Math.PI) * 60; } else dy = -(1 - d * d) * 240;
    umb = umb || drawn(108, 100, (R, g) => { R(52, 20, 5, 78, INK); R(53, 20, 3, 77, '#e8d0a0'); R(53, 20, 1, 77, '#fff4dc'); for (let X = 0; X < 104; X++) { const u = (X - 51.5) / 52, t = Math.round(34 - Math.sqrt(1 - u * u) * 28), b = 34 + Math.round(Math.abs(Math.sin((X + 4) * Math.PI / 26)) * 5); R(X + 2, t - 2, 1, b - t + 4, INK); const s = Math.floor((X + 4 + u * 6) / 15) & 1; R(X + 2, t, 1, b - t, s ? '#fff4dc' : '#e8417a'); R(X + 2, t, 1, 3, s ? '#ffffff' : '#ff8aa8'); R(X + 2, b - 4, 1, 4, s ? '#d8c4b0' : '#a82c5a'); } R(51, 0, 7, 7, INK); R(52, 1, 5, 5, '#ffd84a'); }); c.drawImage(umb, Math.round(x - 54), Math.round(y - 98 + dy));
  }
  function sunFront() {
    const U = S.sun, X = Math.round(U.x - L()), Y = FLOOR + U.z, w = shadeW() + 4; if (U.out) return; const h = U.t - U.T;
    if (h >= 0) { c.globalAlpha = .5 * clamp(1 - h / BURN, 0, 1); c.fillStyle = '#ffe25a'; const top = Y - 70; c.fillRect(-9, -9, 498, top + 9); c.fillRect(-9, top, X - w + 9, 290 - top); c.fillRect(X + w, top, 498 - X - w, 290 - top); c.fillRect(X - w, Y + 21, w * 2, 290 - Y); c.globalAlpha = 1; return; }
    if (U.t < 16) return; const inn = W.heroes.some(q => live(q) && shaded(q)); const s = inn ? 'ПРОХЛАДНО' : 'СЮДА!', m = Type.width(c, tr(s), 2) / 2 + 6; text(c, s, clamp(X, m, VW - m), Y - 124 + (inn ? 0 : Math.round(Math.sin(U.t * .2) * 3)), inn ? '#8ae0ff' : '#a8ff6a', { align: 'center', scale: 2, line: INK }); if (!inn) for (let i = 0, y = Y - 106 + Math.round(Math.sin(U.t * .2) * 3); i < 6; i++) { c.fillStyle = INK; c.fillRect(X - 7 + i, y + i, 14 - i * 2, 3); c.fillStyle = '#a8ff6a'; c.fillRect(X - 6 + i, y + i, 12 - i * 2, 1); }
  }
  function peekDraw() { const p = S.peek, k = Math.min(1, p.t / 14, (170 - p.t) / 14), x = p.side < 0 ? -24 + k * 50 : 504 - k * 50; const im = goose[(p.t >> 3) & 1 && p.t < 80 ? 1 : 0]; c.save(); c.translate(Math.round(x), FLOOR + 8); c.scale(-p.side, 1); c.drawImage(im, -16, -36); c.restore(); }
  function drawBack() {
    if (!S || S.card) return; junk(false); if (S.sun) sunBack(); if (S.peek && S.peek.t > 0) peekDraw(); if (S.cloud) { haze(false); if (S.cloud.t > 34) trueShadow(); } if (e.st === 'spray') cone(); if (e.st === 'call' || e.st === 'pull') arrows();
    if (e.st === 'wind') { const k = e.t / windT(), y = Math.round(FLOOR + e.z), x = e.x - L(), q = 62; c.fillStyle = '#ff3a4a'; c.globalAlpha = .25; c.fillRect(Math.round(e.face > 0 ? x : x - q), y - 7, q, 14); c.globalAlpha = .5; c.fillRect(Math.round(e.face > 0 ? x : x - q * k), y - 7, Math.round(q * k), 14); c.globalAlpha = 1; }
    if (S.fin > 40 && S.fin < 112) { const k = (S.fin - 40) / 72; c.drawImage(suit[0], Math.round(lerp(520, e.x - L() - 17, Math.min(1, k * 1.1))), Math.round(FLOOR + e.z - 34)); }
  }
  function drawFront() {
    if (!S || S.card) return; junk(true); if (S.cloud) haze(true); if (S.sun) sunFront();
    for (const h of W.heroes) if (h.tipsyT > 0 && live(h)) for (let i = 0; i < 4; i++) { const a = W.t * .1 + i * 1.57; c.fillStyle = i & 1 ? '#ffb0dc' : '#c8a0ff'; c.fillRect(Math.round(h.x - L() + Math.cos(a) * 14), Math.round(FLOOR + h.z - h.y - 50 + Math.sin(a) * 4), 3, 3); }
    const p = S.peek; if (p && p.t > 14 && p.t < 156) bubble(p.side < 0 ? 40 : 440, FLOOR - 34, p.s);
  }
  // Перрон: за бойцами поезд, перед ним столбы и табло
  function posts() { for (const x of [22, 446]) { c.fillStyle = INK; c.fillRect(x, 30, 12, 150); c.fillStyle = '#4a7a70'; c.fillRect(x + 1, 30, 10, 149); c.fillStyle = '#8ab8a0'; c.fillRect(x + 2, 30, 2, 149); c.fillStyle = INK; c.fillRect(x - 3, 168, 18, 12); c.fillStyle = '#2c4a48'; c.fillRect(x - 2, 169, 16, 10); } }
  const BRD = [L0('ПОЕЗД В БАРСЕЛОНУ|TRAIN TO BARCELONA|TREN A BARCELONA'), L0('ПОЕЗДОВ НЕТ|NO TRAINS|NO HAY TRENES'), L0('ОТОЙДИТЕ ОТ КРАЯ|MIND THE EDGE|ALÉJENSE DEL BORDE'), L0('ПРОЕЗЖАЕТ МИМО|PASSING THROUGH|PASA DE LARGO'), L0('УЖЕ УЕХАЛ|ALREADY GONE|YA SE FUE'), L0('ЖДЁТ ВАС|WAITING FOR YOU|OS ESPERA')];
  function boardDraw() { const n = S.fin || W.flags.iliaWon ? 5 : S.train ? 3 : S.tz ? 2 : S.rides === undefined ? 1 : 4, w = 166, x = 240 - w / 2; c.fillStyle = INK; c.fillRect(x + 20, 50, 2, 10); c.fillRect(x + w - 22, 50, 2, 10); c.fillRect(x - 1, 58, w + 2, 28); c.fillStyle = '#1c202c'; c.fillRect(x + 1, 60, w - 2, 24); text(c, BRD[0], 240, 63, '#ffb84a', { align: 'center' }); if (n !== 2 || (W.t >> 3) & 1) text(c, BRD[n], 240, 74, n === 2 ? '#ff6a5a' : '#a8e85c', { align: 'center' }); }
  function stageBack() {
    if (S && S.ph === 1) return hall(); if (!S || S.ph !== 2 || !train) return; const Z = S.tz; if (Z && !S.train) { const k = Z.t / Z.warn, w = Math.round(330 * k); c.fillStyle = '#fff0a0'; for (let i = 0; i < 5; i++) { c.globalAlpha = .1 + .06 * k; c.fillRect(480 - w + i * w / 6, 138 - i * 5, w - i * w / 6, 10 + i * 10); } c.globalAlpha = 1; } // свет фары на путях
    if (S.train) drawTrain(S.train.x, S.train.s); else if (S.fin || W.flags.iliaWon) drawTrain(W.flags.iliaWon || S.fin > 120 ? -122 : lerp(S.finX, -122, clamp(S.fin / 120, 0, 1)), STAY);
    posts(); boardDraw();
  }
  const bgOf = p => p === 1 ? 'vokzal' : p === 2 ? 'perron' : BG_IDS.includes('murom') ? 'murom' : 'yard';
  function wipe() {
    const t = S.tr ? S.tr.t : 0; if (t < IN || t > OUT + 42) return; const X = Math.round(trunkX(t)), mid = clamp(X + 186, 0, VW), was = t < SWAP, P = TRUNK[S.tr.p], id = S.tr.p + (was ? 1 : 0);
    c.save(); c.beginPath(); if (was) c.rect(mid, 0, VW - mid, VH); else c.rect(0, 0, mid, VH); c.clip(); drawBg(bgOf(id), W.cam, W.t, {}); if (id === 2) posts(); c.restore();
    c.globalAlpha = .35; c.fillStyle = INK; ell(X + 186, 256, 190, 8); c.globalAlpha = 1; c.drawImage(trunk, X, 22 - (t < SWAP - 4 || t > OUT ? (t >> 2) & 1 : 0));
    c.fillStyle = INK; c.fillRect(X + 34, 88, 304, 80); c.fillStyle = '#fff4dc'; c.fillRect(X + 37, 91, 298, 74); c.fillStyle = '#d0386a'; c.fillRect(X + 37, 91, 298, 5); const sc = Type.width(c, tr(P[1]), 3) > 284 ? 2 : 3; text(c, P[1], X + 186, sc > 2 ? 102 : 106, '#d0386a', { align: 'center', scale: sc }); text(c, P[2], X + 186, 139, '#2a1c30', { align: 'center', scale: Type.width(c, tr(P[2]), 2) > 284 ? 1.5 : 2 });
    if (t < OUT) { const go = t < SWAP - 4; il(go ? 11 : t < OUT - 24 ? 1 : t < OUT - 7 ? 16 : 17, X + 396, FLOOR + 44 - (go ? (t >> 2) & 1 : 0), -1, .5); } BUBS.length = 0; if (t > IN + 14 && t < IN + 14 + rd(P[0])) bubble(X + 384, 84, P[0]); else if (S.tr.p === 1 && t > 256 && t < OUT) bubble(X + 384, 84, TERR);
  }
  function sunset(t) { ['#764e95', '#b36696', '#f18a89', '#ffb184'].forEach((q, i) => { c.fillStyle = q; c.fillRect(0, i * 42, 480, 42); }); c.fillStyle = '#ffe29b'; ell(300, 96, 40, 40); c.fillStyle = '#46779a'; c.fillRect(0, 150, 480, 120); c.fillStyle = '#83bdbc'; for (let i = 0; i < 40; i++) c.fillRect((i * 53 + Math.floor(t / 8)) % 480, 154 + i * 7 % 60, 13, 1); c.fillStyle = '#493763'; for (let i = 0; i < 9; i++) c.fillRect(i * 27, 128 - i * i % 26, 27, 80); c.fillStyle = '#ffbb89'; for (let i = 0; i < 9; i++) for (let n = 0; n < 3; n++) c.fillRect(6 + i * 27 + n * 7, 136 - i * i % 26, 3, 5); }
  function card() {
    const t = CARD - S.card, k = clamp(t / 14, 0, 1), q = clamp(S.card / 12, 0, 1); c.save(); c.translate(Math.round((1 - q) * -480), 0); sunset(t); c.fillStyle = '#ffd84a'; c.fillRect(0, 176, Math.round(480 * k), 66); c.fillStyle = INK; c.fillRect(0, 180, Math.round(480 * k), 58);
    const [hf, hy] = ha(t - 118, 6), f = t < 46 ? 12 : t < 72 ? 8 : t < 118 ? 9 : hf, x = Math.round(lerp(600, 364, k)); il(f, x, 200 + (t < 118 ? 0 : hy), -1, 1); if (f === 9) for (let i = 0; i < 80; i++) { const a = (t - 72) * 5 - i * 1.6; if (a < 0 || a > 180) continue; c.fillStyle = ['#ffb0dc', '#ffe7fd', '#f583cc'][i % 3]; c.fillRect(Math.round(x - 52 - a * 1.4), Math.round(80 + Math.sin(i * 17) * (4 + a * .2)), 2 + i % 3, 2); }
    if (t > 12) text(c, 'ИЛЮША', 24 + Math.round((1 - clamp((t - 12) / 8, 0, 1)) * -300), 186, '#ffd84a', { scale: 4, line: '#d0386a' }); if (t > 34) text(c, 'Живёт в Барселоне. Не понимает, почему вы нет.', 24, 226, '#ffb0dc'); if (t > 80) text(c, 'ПАХНЕТ ДОРОГО', 24, 50, '#fff4dc', { scale: 2, line: INK }); if (t > 118) text(c, 'ШУТИТ БЕСПЛАТНО', 24, 78, '#ffd84a', { scale: 2, line: INK }); c.restore();
  }
  function tickets() {
    const t = S.fin - 296; if (t < 0) return; const k = clamp(t / 12, 0, 1); drawShade(.72); for (const [i, dy] of [[0, 52], [1, 142]]) { const x = Math.round(lerp(i ? 520 : -400, 70 + i * 30, k)), y = dy; c.fillStyle = INK; c.fillRect(x - 2, y - 2, 314, 78); c.fillStyle = i ? '#ffd9a8' : '#fff4dc'; c.fillRect(x, y, 310, 74); c.fillStyle = '#d0386a'; c.fillRect(x, y, 310, 14); text(c, 'БИЛЕТ', x + 8, y + 3, '#ffffff'); text(c, 'В ОДИН КОНЕЦ', x + 302, y + 3, '#ffd84a', { align: 'right' }); text(c, 'МУРОМ → БАРСЕЛОНА', x + 155, y + 24, '#2a1c30', { align: 'center', scale: 2 }); text(c, i ? 'Обратно: зачем?' : 'Место: у окна, рядом с Илюшей', x + 8, y + 52, '#6a4a60'); c.fillStyle = INK; for (let q = 0; q < 18; q++) if ((q * 7 + i) % 3) c.fillRect(x + 262 + q * 2, y + 46, 1 + (q & 1), 20); }
  }
  // Стендап: темнота, прожектор, микрофон. Слева крупно шутка и зрители
  const lines = (s, sc, w) => { const o = []; let l = ''; for (const q of tr(s).split(' ')) { const u = l ? l + ' ' + q : q; if (l && Type.width(c, u, sc) > w) { o.push(l); l = q; } else l = u; } return [...o, l]; };
  function typed(s, n, x, y, col) { let k = Math.floor(n); for (const l of lines(s, 2, 292)) { if (k > 0) text(c, l.slice(0, k), x, y, col, { scale: 2, line: INK }); k -= l.length + 1; y += 21; } return y; }
  function showDraw() {
    const q = S.show, st = q.st, a = st === 'in' ? clamp(q.t / 24, 0, 1) : st === 'out' ? 1 - q.t / 34 : 1, sad = st === 'react' || st === 'hush' && q.t > 24, hah = st === 'out' || st === 'fake' && !q.i; drawShade(.93 * a); c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(255,240,190,.13)'; for (const d of [0, 14]) { c.beginPath(); c.moveTo(372 + d / 3, 0); c.lineTo(392 - d / 3, 0); c.lineTo(462 - d, 240); c.lineTo(302 + d, 240); c.fill(); } c.fillStyle = 'rgba(255,240,190,.35)'; ell(382, 240, 80, 13);
    const [hf, hy] = ha(q.t, 5); il(hah ? hf : st === 'fake' ? 14 : st === 'punch' ? 3 : st === 'hush' ? (q.t < 60 ? 3 : 5) : st === 'react' ? 5 : (q.t >> 5) & 1 ? 2 : 12, 386, 242 + (hah ? hy : 0), -1, 1);
    c.fillStyle = INK; c.fillRect(342, 122, 5, 118); c.fillRect(330, 236, 29, 6); c.fillStyle = '#8a8a98'; c.fillRect(343, 124, 3, 113); c.fillRect(332, 237, 25, 3); c.fillStyle = INK; c.fillRect(339, 106, 13, 18); c.fillStyle = '#5a5a68'; c.fillRect(341, 108, 9, 14); c.fillStyle = '#c8c8d4'; c.fillRect(342, 109, 3, 11);
    const w = q.j[2] === 'nik' ? 'foe' : q.j[2], hands = (x, y, s) => { if (sad) { c.save(); c.translate(x, y); c.scale(s, s); c.drawImage(palm, -14, -10); c.restore(); } };
    W.heroes.forEach((h, i) => { if (!live(h)) return; const x = 62 - i * 34, s = 1.7; c.save(); c.translate(x, 246 + i * 6); c.scale(s, s); drawHeroFrame(0, 0, 0, 1, h.suit || (i ? 'p2' : 'none')); c.restore(); hands(x + 11, 246 + i * 6 - 52, 1.5); });
    if (w === 'goose') { c.save(); c.translate(160, 246); c.scale(1.6, 1.6); c.drawImage(goose[st === 'react' && (q.t >> 3) & 1 ? 1 : 0], -16, -36); c.restore(); } else if (w === 'foe') { const g = enemyArt('gop', 0); c.save(); c.translate(158, 246); c.scale(1.6, 1.6); drawSpr(g.idle[(q.all >> 5) % g.idle.length], 0, 0, g.ax, g.ay, 1, false); c.restore(); hands(170, 192, 1.4); } else { drawFriend(w, 7, 160, 246, 1, .54); hands(166, 182, 1.1); }
    text(c, 'Прикол хотите?', 18, 32, '#ffb0dc'); let y = 45; if (st === 'fake') typed(FAKE[q.i | 0], q.n, 18, y, '#fff4dc'); else if (st !== 'in') { y = typed(q.j[0], st === 'set' ? q.n : 999, 18, y, '#fff4dc'); if (st !== 'set') typed(q.j[1], st === 'punch' ? q.n : 999, 18, y + 6, '#ffd84a'); }
    BUBS.length = 0; if (st === 'react') bubble(q.j[2] === 'nik' ? 74 : 164, w === 'goose' && q.j[2] === w ? 184 : 166, q.j[3]); if (st !== 'in' && st !== 'out' && q.t - (q.full || 0) > 30 && (!lineOf(q) || q.n >= tr(lineOf(q)).length) && (q.all >> 4) & 1) text(c, hintKeys(L0('{a}: дальше|{a}: next|{a}: seguir')), 474, 258, '#c8b8d8', { align: 'right' });
    c.restore();
  }
  function hud() {
    if (!S || W.ended && !S.fin) return; if (S.card > 0) return card();
    if (S.hint && !S.tr && !S.fin && !W.tip) { const s = hintKeys(S.hint.s), w = s.length * 8 + 16, on = S.hint.m - S.hint.n < 20 && (S.hint.n >> 2) & 1; c.fillStyle = INK; c.fillRect(240 - w / 2 - 2, 38, w + 4, 18); c.fillStyle = on ? '#ffffff' : '#ffd84a'; c.fillRect(240 - w / 2, 40, w, 14); text(c, s, 240, 43, '#2a1c30', { align: 'center' }); }
    if (S.title > 0) titleDraw(); wipe(); if (S.fin && !W.flags.iliaWon) tickets(); if (S.show) showDraw();
  }

  Boss.ilia = { name: 'Илюша', col: '#ff8ac0', phases: 3, phase: 0, start, step, drawBack, drawFront, sprites: () => S && S.sun && !S.card ? [{ x: S.sun.x, z: S.sun.z - 9, y: 0, draw: (x, y) => umbDraw(x, y + 9) }] : [], get S() { return S; }, get e() { return e; }, il, drawTop: boom, get hideBar() { return !!(S && (S.card || S.fin || S.tr && S.tr.t >= IN)); }, hpK: () => e ? e.hp / e.max : 0 };
  BossStage.ilia = {
    id: 'ilia', bg: () => bgOf(S ? S.ph : 0), get music() { return Sound.SONGS.e_murom ? 'e_murom' : 'e_garage'; }, get bossMusic() { return Sound.SONGS.b_ilia ? 'b_ilia' : 'b_ivan'; }, len: 480, par: 170, combo: 18, arenas: [{ x: 0, boss: 'ilia' }],
    introWait: 120, get noAssist() { return !!(S && (S.ride || S.wreck && S.wreck.t < 120)); }, init() { f0 = -1; S = null; e = null; art(); }, hud, keep: () => S && S.train && S.train.x < 60 && S.train.x > -500 ? [[label()[0], 112, label()[1], 38]] : [], drawBack: stageBack,
    step() { if (S && S.ride && W.boss === Boss.ilia) { W.heroes.forEach((h, i) => { const p = pads[i]; if (p && p.hit.c && h.courage >= 100 && !p.held.d) p.hit.c = 0; }); if (S.title > 0) { S.title--; return true; } } // соло подождёт, фляжка на ↓ работает
      if (S && S.show && W.boss === Boss.ilia) { stepShow(); return true; } if (S && S.card > 0 && W.boss === Boss.ilia) { S.card--; if (S.card < CARD - 40 && S.card > 12 && pads.some(p => p.hit.a || p.hit.b || p.hit.ok)) S.card = 12; if (S.card === CARD - 14) Sound.sfx.slam(); if (S.card === CARD - 72) Sound.sfx.throw(); return true; } return false; },
    drawFront() { if (S || !puffs) return; // запах пошёл — гуси клином на юг
      if (f0 < 0) f0 = frame; const ft = frame - f0; for (let i = 0; i < 5; i++) { const k = i - 2, x = Math.round(-30 + ft * 1.6 - Math.abs(k) * 27), y = Math.round(88 + k * 7 + Math.sin(ft * .1 + i) * 2); if (x > -36 && x < 490) c.drawImage(fly[(ft >> 3) + i & 1], x, y); }
      if (ft < 120) for (let i = 0; i < 7; i++) { const x = 500 + i * 34 - ft * (6 + i % 3); c.globalAlpha = .34 * clamp((120 - ft) / 40, 0, 1); c.drawImage(puffs[i % 3], Math.round(x), Math.round(108 + i * 37 % 50), 120, 74); c.globalAlpha = 1; } }, // запах проносится один раз
    sprites() { // до боя и в развязке рядом стоят друзья
      const won = W.flags.iliaWon, fr = !S || won ? 1 : S.fin > 30 ? clamp((S.fin - 30) / 60, 0, 1) : 0, o = []; if (!S || won) o.push({ x: W.cam + (S ? 320 : 372), z: 34, y: 0, draw: (x, y) => il(S ? 15 : talk.length && talk[0].who === 'ilia' ? ((frame >> 5) & 1 ? 3 : 12) : 5, x, y, -1) });
      if (fr) for (const [k, x, z] of [['kir', 150, 12], ['ivan', 104, 6]]) o.push({ x: W.cam + lerp(-60, x, fr), z, y: 0, draw: (X, y) => drawFriend(k, fr < 1 ? 4 + ((W.t >> 3) & 3) : 0, X, y, 1) }); return o;
    },
    intro: [['ilia', 'Ну наконец-то! Что вы там всё сидите?'], ['nik', 'Сидим?! Я сорок этажей вверх шёл!'], ['ilia', 'А вот в Барселоне у меня второй этаж! И две террасы!'], ['kir', 'Нам нужна сила Мурома. У нас прод лежит.'], ['ilia', 'В Барселоне тоже все лежат! На пляже!']],
  };

  // --- Фоны ---
  const { floor, cloud, tree, sign, plant } = drawBg.kit;
  // Изба-высотка: сруб, наличники, крыша с коньком; окна горят вразнобой
  function izba(g, x, base, w, n, fh, cs, o = {}) {
    const [a, li, dk] = cs, top = base - n * fh; for (let i = 0; i < n; i++) { const y = top + i * fh; g.r(x, y, w, fh, a).r(x, y, w, 1, li).r(x, y + fh - 1, w, 1, dk).r(x, y + (fh >> 1), w, 1, dk); for (const s of [x - 2, x + w - 1]) g.r(s, y + 1, 3, fh - 2, li).r(s, y + fh - 2, 3, 1, dk); const m = Math.max(2, Math.floor(w / 13)); for (let k = 0; k < m; k++) { const X = Math.round(x + (k + .5) * w / m - 3), on = rnd(i * 7 + k * 3 + x) > .45; g.r(X - 1, y + 1, 8, fh - 3, o.fr || '#fff4dc').r(X, y + 2, 6, fh - 5, on ? '#ffd870' : '#4a5a78').r(X + 2, y + 2, 1, fh - 5, o.fr || '#fff4dc'); if (fh > 9) g.r(X, y, 6, 1, '#d8584a'); } }
    const r = Math.round(w * .5); for (let q = 0; q <= r; q++) { g.r(x + w / 2 - q - 3, top - r + q, q * 2 + 6, 1, q % 3 ? '#a84a3c' : '#803430'); } g.r(x + w / 2 - 1, top - r - 6, 2, 7, li).r(x + w / 2 - 4, top - r - 6, 5, 2, li); g.r(x + w / 2 - 3, top - r + 8, 6, 5, '#ffd870');
  }
  drawBg.add('vokzal', S2 => {
    S2.lay(0, 0, 178, g => {
      g.gr(0, 0, 480, 178, ['#c8a878', '#ecd8a8', '#e0c490']); for (let x = 0; x < 480; x += 60) g.di(x, 34, 60, 96, '#d8bc88', (u, v) => u < .5 ? .25 * v : 0);
      for (const [x, w] of [[20, 104], [356, 104]]) { // окна: город и избы-высотки
        g.r(x - 6, 52, w + 12, 82, INK).e(x + w / 2, 54, w / 2 + 6, 22, INK).r(x - 5, 52, w + 10, 81, '#8a5a3c').e(x + w / 2, 54, w / 2 + 5, 21, '#a8744c'); const I = (X, Y) => Y >= 54 ? 1 : ((X - x - w / 2) / (w / 2)) ** 2 + ((Y - 54) / 17) ** 2 < 1; const q = g.d.slice();
        g.gr(x, 36, w, 94, ['#58a8d8', '#98d0e8', '#e0f0e0']); cloud(g, x, 1, 60, 70, ['#ffffff', '#c8e0ec']); izba(g, x + 12, 130, 26, 12, 7, ['#b0703c', '#d89858', '#7c4a30']); izba(g, x + 58, 130, 32, 8, 8, ['#a0603c', '#c88850', '#6c4030']); g.r(x, 118, w, 12, '#6aa85a').r(x, 118, w, 1, '#a0d078');
        for (let Y = 30; Y < 134; Y++) for (let X = x - 8; X < x + w + 8; X++) if (!(X >= x && X < x + w && Y < 130 && I(X, Y))) g.d[Y * g.w + X] = q[Y * g.w + X]; for (const X of [x + (w >> 1) - 1]) g.r(X, 38, 3, 92, '#8a5a3c').r(X, 38, 1, 92, '#c8905c'); g.r(x, 84, w, 3, '#8a5a3c').r(x, 84, w, 1, '#c8905c').bx(x - 10, 130, w + 20, 6, '#b8845c', '#e8b888', '#7a5038');
      }
      g.r(0, 136, 480, 42, '#3c6a60').r(0, 135, 480, 3, INK).r(0, 136, 480, 2, '#d8a848'); for (let x = 0; x < 480; x += 16) for (let y = 140; y < 176; y += 12) g.r(x, y, 15, 11, (x / 16 + y / 12) & 1 ? '#467a6c' : '#3c6a60').r(x, y, 15, 1, '#68a08a'); g.r(0, 174, 480, 4, '#28443e');
      for (const x of [138, 332]) g.r(x, 30, 12, 148, INK).r(x + 1, 30, 10, 148, '#d8b880').r(x + 2, 30, 2, 148, '#fff0c8').r(x + 8, 30, 3, 148, '#a88458').bx(x - 3, 30, 18, 8, '#e8c890', '#fff4d8', '#a88458').bx(x - 3, 168, 18, 10, '#c8a068', '#f0d0a0', '#886040');
      g.r(0, 0, 480, 30, '#8a5a40').r(0, 27, 480, 3, '#d8a848').r(0, 30, 480, 1, INK);
      g.bx(158, 58, 166, 62, '#14161e', '#3c4050', '#08080c').r(161, 61, 160, 56, '#1c202c'); for (const x of [180, 300]) g.r(x, 40, 2, 18, INK); // табло
      g.bx(166, 128, 150, 50, '#7a4c38', '#b07850', '#4c3028').bx(214, 132, 54, 30, '#ffe0a0', '#fff4d0', '#d8a860').r(220, 138, 42, 24, '#4a3a44').r(214, 160, 54, 4, '#d8a068'); g.r(222, 140, 38, 20, '#6a4c50').r(226, 148, 30, 3, '#8a6468'); // касса
      g.bx(20, 150, 100, 7, '#b87848', '#e8a868', '#7c4c34').bx(20, 160, 100, 6, '#a86a40', '#d89858', '#6c4030'); for (const x of [26, 108]) g.r(x, 157, 5, 21, INK).r(x + 1, 157, 3, 21, '#4a4450'); plant(g, 378, 178, 34); plant(g, 450, 178, 30);
      g.e(240, 46, 9, 9, INK).e(240, 46, 8, 8, '#fff4dc').l(240, 46, 240, 40, INK).l(240, 46, 244, 48, INK);
    }, k => { sign(k, 'КАССА', 241, 120, { bg: '#a83c40' }); for (let i = 0; i < 4; i++) { const y = 65 + i * 13; text(k, '12:0' + i, 164, y, '#ffd84a'); text(k, 'БАРСЕЛОНА', 210, y, '#ffb84a'); text(k, String(i + 1), 318, y, '#a8e85c', { align: 'right' }); } k.fillStyle = '#fff4dc'; const s = tr('УЕХАЛА В БАРСЕЛОНУ'), w = s.length * 8 + 6; k.fillRect(241 - w / 2, 145, w, 12); text(k, s, 241, 147, '#a82c40', { align: 'center' }); }, { w: 480 });
    S2.live((cam, t) => { const r = (t >> 5) % 5; if (r < 4) { c.fillStyle = 'rgba(255,216,74,.18)'; c.fillRect(161, 62 + r * 13, 160, 13); } });
    floor(S2, { c: ['#b8a088', '#ccb498', '#dcc8a8'], ln: '#a89078', rows: [10, 24, 42], sp: 40, sl: 30, curb: ['#d8b888', '#a07c58', '#6c5040', '#fff0c8'], mark: g => { for (const x of [70, 408, 550, 888]) g.poly([[x - 40, 0], [x + 46, 0], [x + 84, 54], [x - 20, 54]], '#f0dcb0'); } });
  });
  drawBg.add('perron', S2 => {
    S2.lay(0, 0, 178, g => {
      g.gr(0, 0, 480, 150, ['#4a4a88', '#8a5a98', '#d87890', '#f8a880', '#ffd898']); g.e(250, 112, 20, 20, '#ffe8a8').e(250, 112, 16, 16, '#fff8d8'); cloud(g, 8, 6, 44, 88, ['#ffb8a0', '#c87898']);
      for (let x = 0; x < 480; x++) { const h = 18 + Math.sin(x * .013) * 8 + Math.sin(x * .05) * 3; g.r(x, 150 - h, 1, h, '#8a5a80').r(x, 150 - h, 1, 1, '#c88890'); }
      izba(g, 62, 150, 34, 13, 7, ['#7c4a48', '#a86a54', '#54343c'], { fr: '#d8a890' }); izba(g, 128, 150, 28, 9, 7, ['#6c4048', '#985c50', '#4a2e3a'], { fr: '#d8a890' }); izba(g, 344, 150, 38, 12, 8, ['#7c4a48', '#a86a54', '#54343c'], { fr: '#d8a890' }); izba(g, 404, 150, 26, 8, 7, ['#6c4048', '#985c50', '#4a2e3a'], { fr: '#d8a890' });
      for (let i = 0; i < 12; i++) tree(g, 8 + i * 42 + rnd(i) * 16, 152, 14 + rnd(i + 4) * 8, 9 + rnd(i + 8) * 4, ['#6a7a58', '#46604e', '#304640']);
      for (let x = 0; x < 480; x += 8) g.r(x, 138, 6, 14, INK).r(x + 1, 139, 4, 13, x % 24 ? '#5a4650' : '#6a525a').p(x + 2, 137, INK).p(x + 3, 137, INK); g.r(0, 143, 480, 1, '#7a5e64');
      g.r(0, 152, 480, 26, '#5a4c54'); for (let i = 0; i < 260; i++) g.r(rnd(i) * 480, 153 + rnd(i + 300) * 22, 2, 1, i & 1 ? '#786870' : '#40343e'); for (let x = -4; x < 480; x += 14) g.r(x, 157, 9, 14, '#40302c').r(x, 157, 9, 1, '#6a5048'); for (const y of [159, 168]) g.r(0, y, 480, 3, INK).r(0, y, 480, 1, '#e0c8c0').r(0, y + 1, 480, 1, '#8a7880'); g.r(0, 174, 480, 4, INK);
      g.r(0, 0, 480, 26, '#3c5a58').r(0, 24, 480, 4, INK).r(0, 25, 480, 2, '#8ab8a0'); for (let x = 0; x < 480; x += 20) g.r(x, 28, 12, 5, INK).r(x + 1, 28, 10, 4, '#4a7a70');
    }, k => { sign(k, 'МУРОМ', 240, 44, { bg: '#2c5a78', c: '#ffffff', fr: '#fff4dc' }); }, { w: 480 });
    floor(S2, { c: ['#746c7c', '#847c88', '#948a90'], ln: '#6a6272', rows: [32, 50], sp: 48, sl: 26, curb: ['#a89ca0', '#645a68', '#443c4c', '#d8ccc8'], over: g => { g.r(0, 0, 960, 3, '#d8d0d0').r(0, 14, 960, 5, '#e8b83a').r(0, 14, 960, 1, '#fff0a0'); for (let x = 0; x < 960; x += 6) g.r(x, 16, 3, 1, '#a87c20'); } });
    S2.live((cam, t) => { for (const x of [110, 370]) { c.fillStyle = INK; c.fillRect(x, 28, 2, 10); c.fillRect(x - 7, 38, 16, 4); c.fillStyle = '#fff0b0'; c.fillRect(x - 5, 42, 12, 2); c.globalAlpha = .10 + .02 * Math.sin(t * .1 + x); for (let i = 0; i < 9; i++) c.fillRect(x - 6 - i * 4, 44 + i * 14, 14 + i * 8, 14); c.globalAlpha = 1; } });
  });
}
addTR(`ИЛЮША|ILYUSHA|ILIUSHA
РУЧНАЯ КЛАДЬ|HAND LUGGAGE|EQUIPAJE DE MANO
УЙДИ С ДОРОГИ ЧЕМОДАНА!|GET OUT OF THE SUITCASE'S WAY!|¡APÁRTATE DE LA MALETA!
СБОКУ!|FROM THE SIDE!|¡DE LADO!
БАБАХ!|KABOOM!|¡PATAPUM!
Она в размер была!|But it was the right size!|¡Pero si era de la medida!
Живёт в Барселоне. Не понимает, почему вы нет.|Lives in Barcelona. Can't see why you don't.|Vive en Barcelona. No entiende por qué tú no.
ПАХНЕТ ДОРОГО|SMELLS PRICEY|HUELE A CARO
ШУТИТ БЕСПЛАТНО|JOKES FOR FREE|BROMEA GRATIS
Почему Барселона?|Why Barcelona?|¿Por qué Barcelona?
Там в названии бар!|It's got a BAR in it!|¡Porque empieza por BAR!
Почему у меня два флакона?|Why do I carry two bottles?|¿Por qué llevo dos frascos?
Один мне. А второй тоже мне!|One's for me. And so is the other!|Uno para mí. ¡Y el otro también!
Что делает море, когда я ухожу?|What does the sea do when I leave?|¿Qué me dice el mar cuando llego?
Волнуется!|It waves!|¡Ola!
Чем пахнет код в пятницу?|What does Friday code smell like?|¿A qué huele el código un viernes?
Понедельником!|Monday!|¡A lunes!
Тук-тук! Кто там?|Knock knock! Who's there?|¡Toc, toc! ¿Quién es?
Никто! Все в Барселоне!|Nobody! They're all in Barcelona!|¡Nadie! ¡Están todos en Barcelona!
Почему программист не едет в Барселону?|Why won't the programmer move to Barcelona?|¿Por qué el programador no va a Barcelona?
Нет, правда, почему?!|No, seriously, why?!|No, en serio, ¿por qué?
Ха-ха-ха! Ой, не могу!|Ha ha ha! Oh, I can't!|¡Ja, ja, ja! ¡No puedo!
А, я же ещё не рассказал!|Wait, I haven't told it yet!|Ah, ¡que aún no lo he contado!
ГА-ГА-ГА!|HONK HONK HONK!|¡HONC, HONC, HONC!
ГА|HONK|HONC
Шутка одна. Смеётся один. Сходится.|One joke. One laugh. It adds up.|Un chiste. Una risa. Cuadra.
Это был мой код.|That was my code.|Era mi código.
Я не понял, но обиделся!|I didn't get it, but I'm offended!|¡No lo pillo, pero me ofende!
Извините, можно я домой?|Pardon me, may I go home?|Disculpe, ¿puedo irme a casa?
Смешно. Нет. Подождите… Нет.|Funny. No. Hold on… No.|Tiene gracia. No. Esperad… No.
Вылилось! Дышите!|Spilt! Inhale!|¡Vertido! ¡Oled!
Ай! Я же любя!|Ow! I do it out of love!|¡Ay! ¡Si es con cariño!
Осторожно! На мне сегодня дорогое!|Careful! I'm wearing the pricey one!|¡Cuidado! ¡Hoy llevo el caro!
Второе тоже давай!|Now the other one!|¡Ahora la otra!
Ой. Это был концентрат.|Oops. That was the concentrate.|Uy. Era el concentrado.
Я глазами нюхаю!|I can smell it with my eyes!|¡Lo huelo con los ojos!
Я настоящий!|I'm the real one!|¡El real soy yo!
Нет, я настоящий!|No, I'm the real one!|¡No, soy yo!
А вы когда в Барселону?|So when are you coming to Barcelona?|¿Y vosotros cuándo a Barcelona?
Извините, у меня паспорта нет!|Pardon me, I've no passport!|¡Disculpe, no tengo pasaporte!
А Муром на кого?!|Who'll look after Murom?!|¿¡Y a Múrom quién la cuida!?
А семки там есть?|Do they have sunflower seeds there?|¿Y allí hay pipas?
НИКИТА|NIKITA|NIKITA
КИРЮШКА|KIRYUSHKA|KIRYUSHKA
ИВАН?|IVAN?|¿IVÁN?
Полежи! На пляже так и делают!|Lie down! That's what beaches are for!|¡Túmbate! ¡Como en la playa!
МУРОМ|MUROM|MÚROM
ВОКЗАЛ|THE STATION|LA ESTACIÓN
ПЕРРОН|THE PLATFORM|EL ANDÉN
МУРОМ — БАРСЕЛОНА|MUROM — BARCELONA|MÚROM — BARCELONA
СБИЛ!|KNOCKED OFF!|¡DERRIBADO!
ТЕНЬ ТОЛЬКО У НАСТОЯЩЕГО|ONLY THE REAL ONE HAS A SHADOW|SOLO EL REAL TIENE SOMBRA
ЭТО ЗАПАХ!|JUST A SMELL!|¡ES SOLO OLOR!
НАШЁЛ!|FOUND HIM!|¡ES ÉL!
ЖАРА! ПОД ЗОНТ: ДВАЖДЫ В СТОРОНУ|HOT! TO THE UMBRELLA: DOUBLE-TAP|¡CALOR! A LA SOMBRILLA: DOS TOQUES
ЖАРА! БЕГИ ПОД ЗОНТ|HOT! RUN TO THE UMBRELLA|¡CALOR! CORRE A LA SOMBRILLA
СЮДА!|OVER HERE!|¡AQUÍ!
ПРОХЛАДНО|NICE AND COOL|FRESQUITO
УФ!|PHEW!|¡UF!
ЖАРКО!|HOT!|¡QUEMA!
ЧЕМОДАН! ОТБЕЙ ЕГО, {a}|SUITCASE! BAT IT BACK, {a}|¡MALETA! DEVUÉLVELA, {a}
Прикол хотите?|Wanna hear a joke?|¿Queréis un chiste?
БЕГИ ОТ НЕГО! ИЛИ ПРЫГНИ И БЕЙ|RUN AWAY! OR JUMP AND HIT|¡CORRE! O SALTA Y PEGA
БЕГИ: ДВАЖДЫ В СТОРОНУ. ИЛИ ПРЫГНИ И БЕЙ|RUN: DOUBLE-TAP AWAY. OR JUMP AND HIT|CORRE: DOS TOQUES. O SALTA Y PEGA
ХА|HA|JA
ХОХОЧЕТ. БЕЙ!|HE'S LAUGHING. HIT HIM!|SE RÍE. ¡PEGA!
ОТПРАВЛЕНО!|DISPATCHED!|¡ENVIADA!
ХРУПКОЕ: ДУХИ|FRAGILE: PERFUME|FRÁGIL: PERFUME
Не бросать. Не нюхать.|Do not drop. Do not sniff.|No tirar. No oler.
БИЛЕТ|TICKET|BILLETE
В ОДИН КОНЕЦ|ONE WAY|SOLO IDA
МУРОМ → БАРСЕЛОНА|MUROM → BARCELONA|MÚROM → BARCELONA
Место: у окна, рядом с Илюшей|Seat: window, next to Ilyusha|Asiento: ventana, con Iliusha
Обратно: зачем?|Return: what for?|Vuelta: ¿para qué?
КАССА|TICKETS|TAQUILLA
БАРСЕЛОНА|BARCELONA|BARCELONA
УЕХАЛА В БАРСЕЛОНУ|GONE TO BARCELONA|ME FUI A BARCELONA
А у нас плюс двадцать пять!|It's twenty-five in Barcelona!|¡En Barcelona, veinticinco grados!
А у нас зонт!|Well, we've got an umbrella!|¡Y aquí hay sombrilla!
Это точно двадцать пять?!|You call this twenty-five?!|¿¡Seguro que son veinticinco!?
А завтра тридцать!|And thirty tomorrow!|¡Y mañana treinta!
Всё. Я шашлык!|That's it. I'm a kebab!|Ya está. ¡Soy un pincho!
Ой. Пустите под зонт!|Oops. Let me under there!|Uy. ¡Dejadme sitio a la sombra!
Вот! Загорели!|There! Nice tan!|¡Hala! ¡Qué moreno!
Ваши вещи я уже собрал!|I've already packed for you!|¡Ya os he hecho las maletas!
В смысле, вам и здесь нравится?!|What do you mean, you like it HERE?!|¿¡Cómo que os gusta esto!?
Ладно! Одну террасу отдам!|Fine! You can have one terrace!|¡Vale! ¡Os doy una terraza!
Ну наконец-то! Что вы там всё сидите?|Finally! Why are you all still sitting around?|¡Por fin! ¿Qué hacéis ahí sentados?
Сидим?! Я сорок этажей вверх шёл!|Sitting?! I just climbed forty floors!|¿¡Sentados!? ¡He subido cuarenta pisos!
А вот в Барселоне у меня второй этаж! И две террасы!|Now in Barcelona I'm on the second floor! With two terraces!|¡Pues en Barcelona vivo en un segundo piso! ¡Con dos terrazas!
Нам нужна сила Мурома. У нас прод лежит.|We need the power of Murom. Our server's down.|Necesitamos la fuerza de Múrom. El servidor está tirado.
В Барселоне тоже все лежат! На пляже!|In Barcelona everyone's down! Down at the beach!|¡En Barcelona también están todos tirados! ¡En la playa!
Так, билеты я уже взял. Вы когда можете?|Right, I've bought the tickets. When are you free?|Bueno, ya tengo los billetes. ¿Cuándo podéis?
ЧАВООООО УДУМАЛ!|YOU WHAAAAAT?!|¡¿PEEEEERO QUÉ DICES?!
Билетов два. Нас четверо.|Two tickets. Four of us.|Dos billetes. Somos cuatro.
Это мне и флакону. А вы ручная кладь!|They're for me and my perfume. You're hand luggage!|Son para mí y el frasco. ¡Vosotros sois equipaje de mano!
Стойте. А прод?|Wait. What about the server?|Esperad. ¿Y el servidor?
А перезагрузить пробовали?|Have you tried turning it off and on?|¿Habéis probado a reiniciarlo?
…Поехали в Барселону.|…Let's go to Barcelona.|…Vámonos a Barcelona.`);
