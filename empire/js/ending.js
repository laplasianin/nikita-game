// Финал: открытие бара «У Никиты», признание Горы Аркадьевны, титры, открытка.
// goto(Ending2, onDone). {ok} пролистывает: сцена → титры → последняя карточка → onDone(). Рисовалка компании общая с боссом (Boss.twin.actor).
const Ending2 = (() => {
  let S = null; const actor = (...a) => Boss.twin.actor(...a), bt = () => Math.floor(Sound.beat()), clearHits = () => { for (const p of pads) for (const k in p.hit) p.hit[k] = 0; };
  // --- Действующие лица на вершине: [кто, x, z, масштаб, взгляд] ---
  const CREW = [['ilia', 48, 4, .9, 1], ['vadim', 108, 10, .9, 1], ['kir', 150, 6, .9, 1], ['ivan', 190, 12, .9, 1], ['dush', 352, 14, 1.2, -1], ['boris', 392, 34, 1.2, -1], ['count', 304, 30, 1, -1], ['bod', 440, 2, .5, -1], ['sloth', 120, 60, 1, 1], ['pink', 156, 64, 1, 1], ['sloth', 330, 62, 1, -1], ['nik', 244, 40, 1, 1]];
  const who = k => S.cast.find(a => a.k === k), all = m => { for (const a of S.cast) a.m = m; };
  const play = (k, m) => k === 'count' && m === 'dance' ? 'play' : m; // после концерта двойник пляшет с гитарой
  const go = (a, x, z, m = 'dance') => { a.tx = x; a.tz = z; a.end = m; a.m = 'walk'; a.f = x < a.x ? -1 : 1; };
  // Где кто спит: у друзей кадр 15 — кресло, диван, чемодан, табурет
  const BED = { ilia: [46, 10], vadim: [100, 18], kir: [156, 10], ivan: [226, 14], nik: [236, 52], boris: [404, 46], dush: [356, 40], count: [300, 60] };
  // Очередь на открытии: сразу за Геннадием Никита, за ним все остальные
  const QUEUE = { nik: [318, 44], count: [356, 40], ilia: [396, 20], vadim: [440, 26], kir: [486, 20], ivan: [530, 26], boris: [574, 44], dush: [612, 40], sloth: [644, 60], pink: [672, 64], bod: [760, 2] };
  // --- Сценарий: { n кадров, on() при входе, say реплики сразу после on, tick(t); open — бар открывают, cup — у всех в руках компот, fly — летит комар } ---
  const SCRIPT = [
    { n: 150, open: 1, on() { S.cam = 0; S.sign = 0; S.plate = 0; Sound.play('e_final'); let i = 0; for (const a of S.cast) { const q = QUEUE[a.k]; [a.hx, a.hz] = [a.x, a.z]; if (a.k === 'sloth' && i++) { a.x = 700; a.z = 58; } else [a.x, a.z] = q; a.f0 = a.f; a.f = -1; a.m = 'idle'; } }, tick(t) { S.sign = t < 20 ? 0 : 1 - Math.abs(Math.cos(clamp((t - 20) / 60, 0, 1) * Math.PI * 1.5)) * (1 - clamp((t - 20) / 60, 0, 1)); if (t === 40) { Sound.sfx.slam(); S.shake = 4; } if (t === 96) { S.plate = 1; Sound.sfx.stomp(); S.shake = 2; } if (t === 104) Sound.sfx.cheer(.7); } },
    { n: 10, open: 1, say: [['gena', L0('Рюкзак есть?|Got a backpack?|¿Lleva mochila?')], ['nik', L0('Есть!|I do!|¡Llevo!')], ['gena', L0('Проходите. Без рюкзака не пускаем.|In you go. No backpack, no entry.|Adelante. Sin mochila no se entra.')]] },
    { n: 170, open: 1, on() { Sound.sfx.cheer(1); S.enter = 1; for (const a of S.cast) { a.sp = 3.4; go(a, a.x - 300, a.z, 'dance'); } }, tick(t) { if (t === 60) S.er = 1; if (S.er && t < 100 && t % 7 === 0) Sound.sfx.tick(); if (t === 100) Sound.sfx.jump(); if (t === 124) { S.er = 2; S.shake = 2; Sound.sfx.pop(); Sound.sfx.cheer(.7); } if (t > 144) S.wipe = (t - 144) / 26; } },
    { n: 330, cup: 1, on() { S.er = 2; for (const a of S.cast) { a.tx = undefined; a.sp = undefined; a.x = a.hx; a.z = a.hz; a.f = a.f0; a.f0 = undefined; } S.wipe = 0; S.cam = 470; S.title = 'БАР «У НИКИТЫ». УТРО. ВСЕ СПЯТ'; all('idle'); for (const a of S.cast) if (BED[a.k]) { [a.hx, a.hz] = [a.x, a.z]; [a.x, a.z] = BED[a.k]; } S.zz = 1; Sound.play('hush', true); }, tick(t) { S.cam = Math.round(470 * (1 - clamp((t - 10) / 120, 0, 1) ** .7)); if (t % 70 === 30) Sound.sfx.sloth(); } },
    { n: 130, cup: 1, on() { S.title = ''; S.goraT = 1; Sound.sfx.rumble(); }, tick(t) { if (t < 60) S.shake = 2; if (t === 50) { S.zz = 0; Sound.sfx.boing && Sound.sfx.boing(); for (const a of S.cast) if (a.hx !== undefined) { const f = a.f; go(a, a.hx, a.hz, 'idle'); a.sp = 2.4; a.f0 = f; } } if (t === 125) for (const a of S.cast) if (a.f0) a.f = a.f0; } },
    { n: 10, cup: 1, say: [['gora', L0('Никитушка. Ты этикетки читал?|Nikita, dear. Did you read the labels?|Nikitushka. ¿Leíste las etiquetas?')], ['nik', L0('Читал! «Компот»! Отличная конспирация!|I did! "Compote"! Brilliant cover!|¡Sí! ¡«Compota»! ¡Qué buena tapadera!')], ['gora', L0('Никитушка. Это компот.|Nikita, dear. It\'s compote.|Nikitushka. Es compota.')]] },
    { n: 180, cup: 1, on() { Sound.stop && Sound.stop(); S.look = 1; for (const a of S.cast) if (a.k !== 'nik') a.f = a.x < 244 ? -1 : 1; }, tick(t) { if (t === 60 || t === 120) Sound.sfx.tick(); if (t === 100) who('nik').f = -1; if (t === 140) who('nik').f = 1; } },
    { n: 10, cup: 1, on() { S.look = 0; }, say: [['vadim', L0('Мы знали.|We knew.|Lo sabíamos.')], ['kir', L0('Я посчитал. Сорок бутылок, ноль градусов.|I did the maths. Forty bottles, zero per cent.|Hice cuentas. Cuarenta botellas, cero grados.')], ['ivan', L0('Я не знал. Хотя знал.|I didn\'t know. Well, I did.|Yo no lo sabía. Aunque sí.')], ['sloth', L0('Я говорил. Ещё в гараже начал.|I was telling you. I started back in the garage.|Lo estaba diciendo. Empecé en el garaje.')], ['nik', L0('ЧАВООООО УДУМАЛИ!|YOU WHAAAAAT?! ALL OF YOU?!|¡¿PEEEEERO QUÉ DECÍS?!')]] },
    { n: 90, cup: 1, on() { Sound.sfx.awkward && Sound.sfx.awkward(); } },
    { n: 10, say: [['boris', L0('Погодите. Это я ипотеку ТРЕЗВЫМ брал?!|Hang on. I took out that mortgage SOBER?!|Un momento. ¿¡Firmé la hipoteca SOBRIO!?')]] },
    { n: 110, on() { Sound.play('e_final', true); Sound.sfx.cheer(); for (const a of S.cast) if (!['nik', 'ilia'].includes(a.k)) a.m = 'dance'; } },
    { n: 10, on() { all('idle'); }, say: [['gora', L0('Илюша, а ты к нам? Насовсем.|Ilyusha, what about you? For good?|Iliusha, ¿y tú? ¿Para siempre?')]] },
    { n: 80, on() { S.focus = 'ilia'; who('ilia').f = 1; }, tick(t) { if (t === 40) who('ilia').f = -1; } },
    { n: 10, on() { S.focus = ''; }, say: [['ilia', L0('В марте не могу...|March is no good for me...|En marzo no puedo...')], ['vadim', ZAIM]] },
    { n: 120, on() { S.title = 'ОБЕД. ПО ОДНОМУ. ТО ЕСТЬ ПО ДВА'; for (const a of S.cast) if (a.k !== 'nik') a.m = 'dance'; Sound.play('e_final', true); }, tick(t) { if (t === 100) S.title = ''; } },
    { n: 10, on() { all('idle'); }, say: [['nik', L0('Хорошо. Даже пожаловаться не на что.|This is nice. I\'ve got nothing to complain about.|Qué bien. No tengo de qué quejarme.')]] },
    { n: 170, fly: 1, zoom: 1, on() { Sound.play('hush', true); S.mosq = 1; for (const a of S.cast) if (a.k !== 'nik') a.f = a.x < 244 ? 1 : -1; }, tick(t) { if (t < 110 && t % 6 === 0) Sound.sfx.tick(); if (t === 20) who('nik').m = 2; if (t === 112) { who('nik').m = 11; Sound.sfx.pop(); } if (t === 150) who('nik').m = 1; } },
    { n: 10, zoom: 1, say: [['nik', L0('Фух.|Phew.|Uf.')]] },
    { n: 110, on() { Sound.play('e_final', true); Sound.sfx.win(); Sound.sfx.cheer(); all('dance'); }, tick(t) { if (t > 84) S.wipe = (t - 84) / 26; } },
  ];
  const stars = () => Object.values(save2.stars || {}).reduce((s, v) => s + (typeof v === 'number' ? v : 0), 0);
  // --- Титры: [текст, цвет, масштаб, отступ после] ---
  const CRED = [L0('Никита: вокал, гитара, колено|Nikita: vocals, guitar, knee|Nikita: voz, guitarra y rodilla'), L0('Никита-в-брюках: он же, но терпел|Nikita-in-Trousers: same man, in denial|Nikita-con-Pantalones: el mismo, aguantando'), L0('Илюша: запах, террасы, шутки (к сожалению, свои)|Ilyusha: scent, terraces, jokes (sadly his own)|Iliusha: olor, terrazas y chistes (suyos, por desgracia)'), L0('Кирюшка: посчитал эти титры. Маловато|Kiryushka: counted these credits. Not enough|Kiryushka: contó estos créditos. Son pocos'), L0('Иван-Не-Иван: согласился сниматься. Отказался. Снялся|Ivan-Not-Ivan: said yes. Said no. Is in it|Iván-No-Iván: dijo que sí. Que no. Y sale'), L0('Дядя Вадим: кормил съёмочную группу. Группа не просила|Uncle Vadim: fed the crew. The crew hadn\'t asked|Tío Vadim: dio de comer al equipo. Nadie lo pidió'), L0('Эдуард Бодряк: тс-с-с|Eduard Bodryak: shhh|Eduard Bodryak: chis'), L0('Геннадий: не пустил никого, включая оператора|Gennady: let nobody in, including the cameraman|Guennadi: no dejó pasar a nadie, ni al cámara'), L0('Козёл Борис: сдавал съёмочную площадку|Boris the Goat: rented us the set|Boris el Chivo: nos alquiló el plató'), L0('Ленивцы: ещё идут на съёмки|Sloths: still on their way to the set|Perezosos: aún van de camino al rodaje'), L0('Гора Аркадьевна: компот. Просто компот|Mount Arkadyevna: compote. Just compote|Montaña Arkádievna: compota. Solo compota'), L0('Гуси: трюки без дублёров и без спроса|Geese: own stunts, no permission|Gansos: sin dobles y sin permiso'), L0('Лось: прописан|Elk: legal resident|Alce: empadronado'), L0('Чемодан: остался в Барселоне|Suitcase: stayed in Barcelona|La maleta: se quedó en Barcelona'), L0('Шестой этаж вернули. Топят седьмым|The sixth floor is back. They\'re burning the seventh|El sexto ha vuelto. Ahora queman el séptimo'), L0('Прод перезагрузили. Помогло|The server was restarted. It worked|Reiniciaron el servidor. Funcionó'), L0('Окон закрыто: 214. Открыто обратно: 214|Windows closed: 214. Reopened: 214|Ventanas cerradas: 214. Reabiertas: 214')];
  function lines() {
    const G = '#ffd84a', P = '#ff9ac0', w = '#fff4dc', l = [['ПРОБКОВЫЙ СБОР', G, 3, 40]], long = (s, col, g) => { const r = wrap(tr(s), 52); r.forEach((q, i) => l.push([q, i || !q.includes(':') ? w : col, 1, i < r.length - 1 ? 4 : g])); };
    for (const s of CRED) long(s, P, 20); l[l.length - 1][3] = 40; l.push(['ВАША СМЕНА', G, 2, 14]); for (const s of ['Падений: ' + Math.floor(save2.falls), 'Рублей в кассе: ' + Math.floor(save2.rub), 'Звёзд собрано: ' + stars()]) l.push([s, w, 1, 12]);
    long(save2.falls === 0 ? L0('Ни разу не упал. Колено не верит|Never fell once. The knee doesn\'t buy it|Ni una caída. La rodilla no se lo cree') : save2.falls < 12 ? L0('Падал красиво, вставал с жалобами|Fell with style, got up with complaints|Caía con estilo, se levantaba con quejas') : L0('Пол просил передать: уже скучает|The floor says it misses you|El suelo dice que te echa de menos'), P, 40); l.push(['СПАСИБО ЗА ИГРУ!', G, 2, 10]); return l;
  }
  const PARADE = ['nik', 'ilia', 'vadim', 'pink', 'kir', 'ivan', 'bod', 'boris', 'dush', 'step', 'count', 'dj'], WIDE = { ilia: .9, bod: .5, dj: .6, bel: .7, step: .6, vadim: .9, kir: .9, ivan: .9 };
  const mode = m => { S.mode = m; S.t = 0; clearHits(); };
  function toCredits() { S.wipe = 0; S.rows = lines(); S.y = 190; S.h = S.rows.reduce((s, r) => s + r[2] * 8 + r[3], 0); mode('credits'); }
  const cast = l => l.map(([k, x, z, s, f], i) => ({ k, x, z, s, f, m: 'dance', t: i * 17 }));
  function sleeper(a, x, y) {
    const br = Math.sin((a.t + a.x) / 26) * .6; if (friendSheet(a.k)) { c.globalAlpha = .3; c.fillStyle = INK; ell(x, y, 26 * a.s, 4); c.globalAlpha = 1; drawFriend(a.k, 15, x, y + br, a.f, a.s * .66); return; }
    if (a.k === 'bod') { actor(a.k, x, y, a.f, 0, 'idle', a.s); c.fillStyle = '#0c1420'; c.fillRect(x - 16, y - 65, 31, 27); if ((S.f >> 5) & 1) { c.fillStyle = '#3a5a8a'; c.fillRect(x - 11, y - 53, 8, 2); c.fillRect(x + 3, y - 53, 8, 2); } return; }
    if (a.k === 'boris') { c.save(); c.beginPath(); c.rect(x - 60, y - 90, 120, 90); c.clip(); actor(a.k, x, y + 12 + br, a.f, 0, 'idle', a.s); c.restore(); return; }
    c.globalAlpha = .3; c.fillStyle = INK; ell(x, y, 26 * a.s, 4); c.globalAlpha = 1; c.save(); c.translate(x + 24 * a.s, y - 9 * a.s + br); c.rotate(-Math.PI / 2); if (a.k === 'nik') drawHeroFrame(1, 0, 0, 1); else actor(a.k, 0, 0, 1, 0, 'idle', a.s); c.restore();
  }
  const SIGN = L0('БАР У НИКИТЫ|NIKITA\'S BAR|BAR NIKITA'), wide = q => Type.width(c, q, 2);
  // Место буквы «Р» на вывеске: [начало надписи, начало буквы, её середина, конец, вся надпись, номер буквы]
  function gap(x) { const s = tr(SIGN), i = s.search(/[РR]/), x0 = x - wide(s) / 2, a = x0 + wide(s.slice(0, i)), b = x0 + wide(s.slice(0, i + 1)); return [x0, a, (a + b) / 2, b, s, i]; }
  // Сама буква; x, y — её низ. legs: 0 — на вывеске, 1 — бежит, 2 — летит (с ногами и в тёмных очках)
  function er(x, y, k, legs, t) {
    const [, a, , b, s, i] = gap(0), w = (b - a) / 2; c.save(); c.translate(x, y); c.scale(k, k);
    if (legs) for (const q of [-1, 1]) { const u = legs === 2 ? q * 3 : Math.sin(t * .5) * q * 4, up = legs === 2 ? 2 : Math.max(0, Math.cos(t * .5) * q * 2); c.fillStyle = INK; c.fillRect(q * 2 - 1 + u * .5, -1, 2, 7 - up); c.fillRect(q * 2 - 3 + u, 5 - up, 6, 3); c.fillStyle = '#e43a40'; c.fillRect(q * 2 - 2 + u, 5 - up, 4, 2); }
    text(c, s[i], -w, -14, '#fff0b8', legs ? { scale: 2, line: INK } : { scale: 2 }); if (legs) { c.fillStyle = INK; c.fillRect(-w - 1, -12, w * 2 + 1, 1.5); c.fillRect(-w, -12, w - .5, 5); c.fillRect(.5, -12, w - .5, 5); c.fillStyle = '#7ad0f0'; c.fillRect(-w + 1.5, -11, 2, 1.5); c.fillRect(2, -11, 2, 1.5); } c.restore();
  }
  function letter(ox) { // «Р» вернулась из отпуска: бежит последней, прыгает на своё место, чемодан остаётся внизу
    const t = S.t, G = 236, q = clamp((t - 100) / 24, 0, 1), rx = 496 - (Math.min(t, 100) - 60) * 6.6, bag = (x, y) => { c.fillStyle = INK; c.fillRect(x + 3, y - 31, 2, 12); c.fillRect(x + 13, y - 31, 2, 12); c.fillRect(x + 3, y - 32, 12, 2); c.fillRect(x - 1, y - 21, 20, 19); c.fillRect(x + 1, y - 3, 4, 4); c.fillRect(x + 13, y - 3, 4, 4); c.fillStyle = '#f0b830'; c.fillRect(x, y - 20, 18, 17); c.fillStyle = '#ffe090'; c.fillRect(x, y - 20, 18, 2); c.fillStyle = '#e8417a'; c.fillRect(x + 4, y - 14, 6, 5); c.fillStyle = '#5a9ad8'; c.fillRect(x + 10, y - 9, 5, 4); };
    c.globalAlpha = .3; c.fillStyle = INK; ell(rx + (q ? 23 : 12), G, q ? 14 : 26, 4); c.globalAlpha = 1; bag(Math.round(rx + 14), G); if (S.er === 2) return;
    if (!q) er(rx, G - 14 - Math.abs(Math.sin(t * .5)) * 3, 1.8, 1, t); else er(lerp(rx, gap(118 - ox)[2], q), lerp(G - 14, 84, q) - Math.sin(q * Math.PI) * 46, lerp(1.8, 1, q), 2, t);
  }
  // Никита сидит на полу: верх от крупной позы с закрытыми глазами, ноги вытянуты
  function sit(x, y, s) {
    const br = Math.sin(S.f * .06) * .3; c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = .3; c.fillStyle = INK; ell(7, 0, 22, 3); c.globalAlpha = 1;
    const leg = (dy, dx) => { for (const [w, col] of [[6.4, INK], [4.6, '#f4a478']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(6, -4 + dy); c.lineTo(22 + dx, -3.4 + dy); c.stroke(); } c.save(); c.translate(25.4 + dx, 3.2 + dy); c.rotate(-Math.PI / 2); c.beginPath(); c.rect(3.2, -4.6, 11.6, 6); c.clip(); drawHeroFrame(1, 0, 0, 1); c.restore(); /* кроссовок той же позы, носком вверх */ };
    leg(-2.4, 2); c.save(); c.beginPath(); c.rect(-40, -70, 80, 70); c.clip(); c.translate(0, 6.8 + br); drawHeroFrame(1, 0, 0, 1); c.restore(); leg(0, 0);
    for (const [w, col] of [[8.4, INK], [6.6, '#1e2858']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(4, -4.4); c.lineTo(11, -4.2); c.stroke(); } c.fillStyle = '#6c9ce0'; for (const [a, b] of [[4, -6], [10, -4]]) { c.fillRect(a, b - 1, 1, 3); c.fillRect(a - 1, b, 3, 1); } c.restore();
  }
  function mosquito(n) { // прилетает кругами и садится на нос
    const t = SCRIPT[S.i].fly ? Math.min(S.t, 112) : 112, k = 1 - (1 - t / 112) ** 3, g = 1 - t / 112, x = lerp(500, n.x - S.cam + 12, k) + Math.sin(t * .15) * 20 * g, y = lerp(60, FLOOR + n.z - 32, k) + Math.cos(t * .21) * 16 * g, R = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    R(0, -2, 7, 2, INK); R(5, -1.5, 3.5, 1.5, INK); R(-1.5, -3, 3, 3, INK); R(-1.5, -.5, .7, 2.5, INK); for (const q of [1, 3, 5]) R(q, 0, .7, 2, INK); R(3, -1.7, 1, 1.3, '#d0486a'); R(5.5, -1.3, 1, 1, '#d0486a'); R(-1, -2.4, 1, 1, '#ffffff'); if (t < 112 && S.f & 2) R(1, -4, 6, 2, '#e8f4ff'); else { R(1, -6, 2.5, 4, '#e8f4ff'); R(4, -5.5, 2.5, 3.5, '#c8dcf0'); }
    if (t < 112) text(c, 'з-з-з', x + 11, y - 12, '#fff4dc', { scale: 1.05, line: INK });
  }
  function bar(ox) { // стойка с вывеской на крыше
    const x = 118 - ox; if (x > 640 || x < -260) return; c.fillStyle = INK; c.fillRect(x - 104, 58, 6, 122); c.fillRect(x + 98, 58, 6, 122); c.fillStyle = '#a06c40'; c.fillRect(x - 103, 58, 3, 120); c.fillRect(x + 99, 58, 3, 120);
    { const y = Math.round((1 - S.sign) * -110); c.fillStyle = INK; for (const q of [-60, 58]) c.fillRect(x + q, 0, 2, 64 + y); c.fillRect(x - 96, 62 + y, 192, 32); c.fillStyle = '#7a2c3c'; c.fillRect(x - 94, 64 + y, 188, 28); c.fillStyle = '#ffd84a'; c.fillRect(x - 94, 64 + y, 188, 2); c.fillRect(x - 94, 90 + y, 188, 2); const [x0, a, m, b, s, i] = gap(x); text(c, s.slice(0, i), x0, 70 + y, '#fff0b8', { scale: 2 }); text(c, s.slice(i + 1), b, 70 + y, '#fff0b8', { scale: 2 }); if (S.er === 2) er(m, 84 + y, SCRIPT[S.i].open ? 1 + Math.max(0, 140 - S.t) / 16 * .7 : 1, 0, 0); else { c.fillStyle = '#ffd84a'; c.fillRect(a, 82 + y, b - a - 1, 2); } }
    for (let i = 0; i < 12; i++) { const lx = x - 98 + i * 18, ly = 98 + Math.sin(i / 11 * Math.PI) * 9; c.fillStyle = INK; c.fillRect(lx - 9, ly - 3, 18, 1); c.fillStyle = (i + (S.f >> 4)) % 3 ? '#ffe08a' : '#ff8a9a'; c.fillRect(lx - 2, ly - 2, 4, 5); }
    c.fillStyle = INK; c.fillRect(x - 96, 136, 192, 46); c.fillStyle = '#8c5430'; c.fillRect(x - 94, 142, 188, 38); c.fillStyle = '#5c3420'; for (let i = 0; i < 5; i++) c.fillRect(x - 88 + i * 37, 147, 28, 28); c.fillStyle = '#d89850'; c.fillRect(x - 94, 137, 188, 5);
    for (let i = 0; i < 9; i++) { const bx = x - 82 + i * 20, col = ['#d0486a', '#6ab85a', '#ffb04a', '#5a9ad8'][i % 4]; c.fillStyle = INK; c.fillRect(bx - 1, 121, 10, 16); c.fillRect(bx + 2, 115, 4, 7); c.fillStyle = col; c.fillRect(bx, 122, 8, 14); c.fillStyle = '#fff4dc'; c.fillRect(bx, 127, 8, 5); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(bx + 1, 122, 1, 14); }
    if (S.plate) { const s = tr('С РЮКЗАКАМИ МОЖНО'), w = s.length * 8 + 14; c.fillStyle = INK; c.fillRect(x - (w >> 1) - 2, 150, w + 4, 22); c.fillStyle = '#ffd84a'; c.fillRect(x - (w >> 1), 152, w, 18); c.fillStyle = '#fff4dc'; c.fillRect(x - (w >> 1), 152, w, 2); text(c, s, x, 157, '#2a1c30', { align: 'center' }); }
  }
  // Геннадий на входе: пропускает только с рюкзаком
  function gena() { const a = enemyArt('gena', 0), d = talk[0], im = S.enter ? a.idle[0] : d && d.who === 'gena' && a.talk ? a.talk[(frame >> 3) % a.talk.length] : a.idle[(frame >> 5) % a.idle.length], x = 262; c.globalAlpha = .3; c.fillStyle = INK; ell(x, FLOOR + 10, 30, 5); c.globalAlpha = 1; drawSpr(im, x, FLOOR + 10, a.ax, a.ay, 1, false); }
  function drawCast(ox) {
    for (const a of S.cast.slice().sort((p, q) => p.z - q.z)) {
      const x = a.x - ox, y = FLOOR + a.z; if (x < -130 || x > 610) continue;
      if (a.m === 'nap') { actor(a.k, x, y - [24, 24, 38][a.i], a.f, 0, 'idle', a.s); if (a.i === 2) propAt('sleepZ', x + 14 + Math.sin(S.f * .05) * 4, y - 72 - (S.f >> 1) % 22); continue; }
      if (S.zz && S.mode === 'live') { sleeper(a, x, y); continue; }
      c.globalAlpha = .3; c.fillStyle = INK; ell(x, y, ({ ilia: 20, step: 40, vadim: 20, kir: 20, ivan: 20 }[a.k] || 14) * a.s, 4); c.globalAlpha = 1; const fr = S.mode === 'live' && a.m === 'idle' && friendSheet(a.k) ? { ilia: 2, vadim: 0, kir: 2, ivan: 2 }[a.k] : undefined; if (fr !== undefined) drawFriend(a.k, fr, x, y, a.f, a.s * .66); else actor(a.k, x, y, a.f, a.t, play(a.k, a.m), a.s * (friendSheet(a.k) ? 1.32 : 1));
      if (S.mode === 'live' && SCRIPT[S.i].cup && a.m === 'idle' && ['ilia', 'vadim', 'kir', 'ivan', 'nik', 'count'].includes(a.k)) { const up = S.look ? 12 : 0, big = friendSheet(a.k), mx = Math.round(x + a.f * (big ? 12 : 13)), my = Math.round(y - (big ? 27 : 20) - up); c.fillStyle = INK; c.fillRect(mx - 5, my - 6, 11, 13); c.fillRect(mx + 5 * a.f, my - 3, 4 * a.f, 7); c.fillStyle = '#d0486a'; c.fillRect(mx - 4, my - 3, 9, 9); c.fillStyle = '#ffe8f0'; c.fillRect(mx - 4, my - 5, 9, 2); }
    }
  }
  return {
    id: 'ending2', pausable: true, music: 'e_final', help: '{a}: быстрее, {ok}: пропустить',
    enter(onDone) { Boss.twin.props(); if (typeof drawBg === 'function' && drawBg.warm) drawBg.warm('garage'); S = { onDone, mode: 'live', i: -1, t: 0, f: 0, cam: 470, cast: cast(CREW), goraY: 0, goraT: 0, shake: 0, title: '', zz: 0, look: 0, sign: 1, plate: 1, enter: 0, er: 0, z: 1, mosq: 0, focus: '', wipe: 0, done: false }; this.next(); },
    next() { const q = SCRIPT[++S.i]; S.t = 0; if (q.on) q.on(); if (q.say) say(q.say); },
    quit() { if (S.done) return; S.done = true; if (S.onDone) S.onDone(); else if (typeof Title2 !== 'undefined') goto(Title2); },
    update() {
      S.f++; S.t++; if (S.shake > 0) S.shake -= .4; if (S.mode === 'live') S.z = near(S.z, SCRIPT[S.i].zoom ? 3 : 1, .05); S.goraY += (S.goraT - S.goraY) * .05;
      for (const a of S.cast) { a.t++; if (a.tx !== undefined) { a.x = near(a.x, a.tx, a.sp || 1.8); a.z = near(a.z, a.tz, .8); if (a.x === a.tx && a.z === a.tz) { a.tx = undefined; a.m = a.end; } } }
      let skip = hit.ok && S.f > 20; if (skip && S.mode !== 'credits') { const again = S.ask > S.f; S.ask = S.f + 120; skip = again; }
      if (S.mode === 'live') { if (skip) return toCredits(); const q = SCRIPT[S.i]; if (q.tick) q.tick(S.t); if (S.t >= q.n) { if (S.i + 1 < SCRIPT.length) this.next(); else toCredits(); } }
      else if (S.mode === 'credits') { S.y -= held.a ? 2.4 : .55; if (skip || S.y < -S.h - 10) { mode('post'); Sound.sfx.paper ? Sound.sfx.paper() : Sound.sfx.item(); } }
      else if (S.mode === 'post') { if (S.t > 40 && anyOk() || S.t > 520) { mode('card'); Sound.sfx.win(); } }
      else { if (S.t === 70) Sound.sfx.stomp(); if (S.t > 40 && anyOk()) this.quit(); }
    },
    draw() {
      const m = S.mode; c.save(); if (S.shake > 0) c.translate(Math.round(Math.sin(S.f * 2.3) * S.shake), Math.round(Math.cos(S.f * 2.9) * S.shake * .6));
      if (m === 'live') this.roof(); else if (m === 'credits') drawBg('garage', 0, S.f, {}); c.restore();
      if (S.ask > S.f && m === 'live') text(c, hintKeys('{ok} ещё раз: пропустить финал'), 240, 256, '#fff4dc', { align: 'center', line: INK });
if (m === 'credits') this.credits(); else if (m === 'post') this.post(); else if (m === 'card') this.card();
      if (S.wipe > 0) { c.fillStyle = INK; c.globalAlpha = Math.min(1, S.wipe); c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
    },
    // Наезд на Никиту, когда летит комар: ноги у нижнего края, лицо под окном реплики
    roof() {
      const u = clamp((S.z - 1) / 2, 0, 1), k = u * u * (3 - 2 * u), z = 1 + 2 * k; if (k > 0) { const n = who('nik'), px = n.x - S.cam + 4, py = FLOOR + n.z - 26; c.save(); c.translate(lerp(px, 240, k), lerp(py, 160, k)); c.scale(z, z); c.translate(-px, -py); this.scene(); c.restore(); } else this.scene();
      if (S.title && S.t < 306) { const k = clamp(S.t / 14, 0, 1); c.fillStyle = INK; c.fillRect(0, 28, Math.round(480 * k), 24); if (k === 1) text(c, S.title, 240, 36, '#ffd84a', { align: 'center' }); }
    },
    scene() {
      drawBg('roof', S.cam, S.f, {}); const g = S.goraY, d = talk[0], sp = d && d.who === 'gora' && d.n < tr(d.s).length;
      if (g > .01) { const l = sp ? ART.gora.sing : ART.gora.listen, im = l[(frame >> 3) % l.length]; c.save(); c.beginPath(); c.rect(0, -10, VW, 156); c.clip(); c.drawImage(im, 216, Math.round(146 - g * 166)); c.restore(); }
      bar(S.cam); if (SCRIPT[S.i].open) gena(); drawCast(S.cam); if (S.zz) S.cast.forEach((a, i) => propAt('sleepZ', a.x - S.cam + 12 + Math.sin(S.f * .05 + i) * 4, FLOOR + a.z - 62 * a.s - (S.f + i * 13 >> 1) % 22)); if (S.look) S.cast.forEach((a, i) => { if (a.k !== 'nik' && (S.f + i * 31) % 120 < 46) text(c, '...', a.x - S.cam, FLOOR + a.z - 78 * a.s, '#fff4dc', { align: 'center', line: INK }); });
      if (S.er && SCRIPT[S.i].open) letter(S.cam); if (S.mosq && S.z > 1) mosquito(who('nik'));
    },
    credits() {
      c.fillStyle = 'rgba(16,8,26,.78)'; c.fillRect(0, 0, VW, VH); const L = PARADE.length * 100;
      c.fillStyle = '#3a2450'; c.fillRect(0, 238, VW, 32); c.fillStyle = '#ffd84a'; c.fillRect(0, 238, VW, 1); for (let i = 0; i < 17; i++) { c.fillStyle = (i + bt()) % 3 ? '#54347a' : '#e8417a'; c.fillRect(Math.round(((i * 30 - S.f * .5) % 510 + 510) % 510 - 30), 260, 26, 6); }
      PARADE.forEach((k, i) => { const x = ((i * 100 - S.f * .6) % L + L) % L - 120; if (x < 600) actor(k, x, 256, 1, S.f + i * 9, play(k, 'dance'), WIDE[k] || 1.3); }); actor('sloth', 500 - S.t * .15, 266, -1, S.t, 'idle', 1.5); // ленивец ещё идёт на съёмки, его все обгоняют
      c.save(); c.beginPath(); c.rect(0, 0, VW, 168); c.clip(); let y = S.y; for (const [s, col, sc, gap] of S.rows) { if (y > -30 && y < 176) text(c, s, 240, y, col, { align: 'center', scale: tr(s).length * 8 * sc > 470 ? sc - 1 || 1 : sc, line: INK }); y += sc * 8 + gap; } c.restore();
      if (S.t < 260) text(c, hintKeys('{a}: быстрее, {ok}: пропустить'), 474, 5, '#b8a8c8', { align: 'right' });
    },
    // Двойник в полосатом шезлонге: сидит на одном, больное колено лежит на втором
    lounge(x, y, t) {
      const L = (w, col, ...p) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(x + p[0], y + p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(x + p[i], y + p[i + 1]); c.stroke(); }, two = (w, col, ...p) => { L(w + 4, INK, ...p); L(w, col, ...p); }, R = (X, Y, w, h, col) => { c.fillStyle = col; c.fillRect(x + X, y + Y, w, h); }; c.lineCap = c.lineJoin = 'round';
      c.globalAlpha = .3; c.fillStyle = INK; ell(x + 34, y - 2, 104, 6); c.globalAlpha = 1;
      const stripe = (x0, y0, x1, y1, w) => { two(w, '#fff4dc', x0, y0, x1, y1); const n = 6; for (let i = 0; i < n; i++) { const q = (i + .25) / n, r = (i + .6) / n; c.lineCap = 'butt'; L(w, '#d6322c', lerp(x0, x1, q), lerp(y0, y1, q), lerp(x0, x1, r), lerp(y0, y1, r)); } c.lineCap = 'round'; };
      two(4, '#a86a38', -46, -4, -8, -36); two(4, '#a86a38', 26, -4, -26, -36); stripe(-56, -108, -20, -34, 12); stripe(-18, -32, 34, -30, 10); // спинка и сиденье
      two(4, '#a86a38', 78, -4, 104, -32); two(4, '#a86a38', 112, -4, 84, -32); stripe(74, -34, 122, -34, 9); // второй шезлонг
      const br = Math.sin(t * .05) * .8; c.save(); c.beginPath(); c.rect(x - 120, y - 200, 260, 158); c.clip(); c.translate(x - 7, y - 10 + br); c.rotate(-.14); c.scale(2.5, 2.5); drawHeroFrame(1, 0, 0, 1, 'snow'); c.restore();
      two(19, '#2f4a86', -6, -46, 30, -48); L(4, '#5a78b8', -4, -52, 28, -54); two(12, '#f4a478', 34, -48, 62, -52, 104, -44); L(3, '#ffc8a4', 38, -52, 62, -56, 98, -49); two(9, '#f4f0ea', 98, -45, 108, -44); two(11, '#ffffff', 112, -46, 114, -60); R(107, -46, 12, 3, '#d6322c'); // нога на втором
      two(12, '#f4a478', 34, -46, 46, -26, 42, -12); two(9, '#ffffff', 42, -6, 54, -5); // вторая на песке
      R(56, -61, 14, 11, '#ffffff'); R(61, -60, 4, 9, '#e43a40'); R(58, -58, 10, 4, '#e43a40'); // пластырь на колене
    },
    post() { // открытка после титров: пляж, двойник отдыхает, колено отдельно
      const t = S.t; c.fillStyle = '#241430'; c.fillRect(0, 0, VW, VH); c.save(); const k = 1 - (1 - clamp(t / 20, 0, 1)) ** 3; c.translate(240, 128 + (1 - k) * 220); c.rotate((1 - k) * .3 - .02); c.fillStyle = INK; c.fillRect(-171, -109, 342, 212); c.fillStyle = '#fff4dc'; c.fillRect(-169, -107, 338, 208);
      c.save(); c.beginPath(); c.rect(-161, -99, 322, 140); c.clip(); c.translate(-240, -136); drawBg('playa', 402, S.f, {}); c.restore(); c.save(); c.beginPath(); c.rect(-161, -99, 322, 140); c.clip(); this.lounge(-46, 38, t); c.restore();
      c.fillStyle = INK; c.fillRect(124, -92, 30, 34); c.fillStyle = '#fff4dc'; c.fillRect(125, -91, 28, 32); c.fillStyle = '#e8707a'; c.fillRect(127, -89, 24, 28); c.drawImage(ART.sloth[0], 0, 0, 28, 20, 126, -86, 26, 19); c.restore();
      if (t > 50) { const s = L0('Сижу на террасе. Колено на второй. Вы когда в Барселону?|I\'m on the terrace. My knee\'s on the other one. When are you coming?|Estoy en la terraza. La rodilla, en la otra. ¿Cuándo venís?'), l = wrap(tr(s), 38); l.forEach((q, i) => text(c, q, 240, 180 + i * 13, '#2a1c30', { align: 'center' })); if (t > 110) text(c, L0('Ты. Через двадцать лет|You. In twenty years|Tú. Dentro de veinte años'), 396, 209, '#c86a4a', { align: 'right' }); }
    },
    card() {
      const t = S.t; c.fillStyle = '#1a0e28'; c.fillRect(0, 0, VW, VH); for (let i = 0; i < 46; i++) { c.fillStyle = (i + (S.f >> 4)) % 7 ? '#4a3468' : '#fff4dc'; c.fillRect(i * 97 % 480, i * 61 % 170, 2, 2); } c.fillStyle = '#3a2450'; c.fillRect(0, 214, VW, 56); c.fillStyle = '#ffd84a'; c.fillRect(0, 214, VW, 2);
      const q = clamp(t / 12, 0, 1), r = clamp((t - 34) / 12, 0, 1); text(c, 'КОНЕЦ. МОЖНО ПОТУСИТЬ!', 240 - (1 - q) * 440, 54, '#ffd84a', { align: 'center', scale: 2, line: INK, wave: t * .06 }); 
      [['ilia', 56, .9], ['vadim', 118, .9], ['kir', 162, .9], ['count', 296, 1.3], ['ivan', 342, .9], ['boris', 384, 1.2], ['bod', 436, .44], ...(t < 70 ? [['nik', 236, 1.5]] : [])].forEach(([k, x, s], i) => actor(k, x, 236, 1, S.f + i * 5, play(k, 'dance'), s)); if (t >= 70) sit(234, 238, 1.5); if (t >= 70 && t < 86) for (let i = 0; i < 6; i++) { const q = i - 2.5; c.globalAlpha = 1 - (t - 70) / 16; c.fillStyle = '#e8dcf0'; ell(236 + q * (8 + (t - 70) * .8), 234 - (t - 70) * .3, 5, 4); } c.globalAlpha = 1; actor('sloth', 190, 254, 1, S.f, 'dance', 1); actor('pink', 290, 254, 1, S.f, 'dance', 1); if (t > 60 && t & 32) text(c, hintKeys('{ok}: в меню. Открыт «Сухой закон»!'), 240, 258, '#fff4dc', { align: 'center', line: INK });
    },
    state() { return S ? { end: S.mode, i: S.i, done: S.done } : {}; },
  };
})();
addTR(`{a}: быстрее, {ok}: пропустить|{a}: faster, {ok}: skip|{a}: más rápido, {ok}: saltar
{ok}: в меню. Открыт «Сухой закон»!|{ok}: to menu. Prohibition unlocked!|{ok}: al menú. ¡Ley seca abierta!
{ok} ещё раз: пропустить финал|{ok} again: skip the ending|{ok} otra vez: saltar el final
ПРОБКОВЫЙ СБОР|CORKAGE FEE|EL DESCORCHE
ВАША СМЕНА|YOUR SHIFT|TU TURNO
Падений: |Falls: |Caídas: 
Рублей в кассе: |Roubles in the till: |Rublos en caja: 
Звёзд собрано: |Stars collected: |Estrellas: 
СПАСИБО ЗА ИГРУ!|THANKS FOR PLAYING!|¡GRACIAS POR JUGAR!
БАР «У НИКИТЫ». УТРО. ВСЕ СПЯТ|NIKITA'S BAR. MORNING. ALL ASLEEP|BAR DE NIKITA. MAÑANA. TODOS DUERMEN
ОБЕД. ПО ОДНОМУ. ТО ЕСТЬ ПО ДВА|LUNCH. ONE EACH. MEANING TWO|COMIDA. UNO POR CABEZA. O SEA, DOS
КОНЕЦ. МОЖНО ПОТУСИТЬ!|THE END. TIME TO PARTY!|FIN. ¡AHORA, DE FIESTA!
С РЮКЗАКАМИ МОЖНО|BACKPACKS WELCOME|MOCHILAS BIENVENIDAS
з-з-з|zzz|zzz
НИКИТА|NIKITA|NIKITA`);

// Мостик от победы над двойником к концерту: откуда взялась гитара и почему все запели
const Bridge2 = (() => {
  let S = null; const lines = [['twin', L0('Всё. Мне пора на совещание. Где мои брюки?|Right. I\'m due in a meeting. Where are my trousers?|Bueno. Tengo una reunión. ¿Y mis pantalones?')], ['nik', L0('Какие брюки?! Держи гитару!|What trousers?! Take the guitar!|¿¡Qué pantalones!? ¡Toma la guitarra!')], ['twin', L0('Я двадцать лет не играл. Из-за колена.|I haven\'t played in twenty years. Because of the knee.|Llevo veinte años sin tocar. Por la rodilla.')], ['nik', L0('Играют же РУКАМИ!|You play with your HANDS!|¡Pero si se toca con las MANOS!')], ['twin', L0('…Двадцать лет. И никто не сказал.|...Twenty years. And nobody told me.|...Veinte años. Y nadie me lo dijo.')], ['nik', L0('Раз, два… ой, спина… четыре!|One, two... ow, my back... four!|Un, dos... ay, la espalda... ¡cuatro!')]];
  // Немая пауза: двойник смотрит на одну руку, на колено, на другую руку. Ноги от обычной позы, верх от позы с поднятыми руками
  function look() {
    if (S.p > 28 && S.p < 50) return drawHeroFrame(8, 0, 0, 1, 'snow'); const f = S.p < 50 ? 1 : -1;
    c.save(); c.beginPath(); c.rect(-3.6, -10.3, 40, 20); c.rect(-40, -9, 80, 20); c.clip(); drawHeroFrame(0, 0, 0, 1, 'snow'); c.restore(); c.save(); c.translate(f < 0 ? 10 : 0, 0); c.scale(f, 1); c.beginPath(); [[-60, -90], [60, -90], [60, -14.8], [12.5, -14.8], [10.5, -10.3], [-3, -10.3], [-7.5, -11.6], [-60, -11.6]].forEach(q => c.lineTo(...q)); c.clip(); c.translate(-2, 4); c.rotate(.06); drawHeroFrame(10, 0, 0, 1, 'snow'); c.restore();
  }
  return {
    id: 'bridge2', music: null, pausable: true, enter(next) { Boss.twin.props(); Boss.twin.T.shorts = true; /* портрет тоже в шортах */ S = { next, t: 0, end: 0, p: 0, b: 0 }; Sound.play('hush', true); }, tap() { hit.ok = 1; },
    update() { S.t++; if (hit.esc) S.end = 99; if (S.t === 50) say(lines.slice(0, 4), () => { if (S.left > 1) S.end = 1; /* Esc: пропустили разговор целиком */ else S.p = 1; }); if (S.p && ++S.p > 74) { S.p = 0; S.b = 1; say(lines.slice(4), () => { S.end = 1; Sound.sfx.cheer(); }); } if (S.end && ++S.end > 70) { const f = S.next; S.next = null; if (f) f(); } },
    draw() {
      drawBg('roof', 0, S.t, {}); const n = S.left = talk.length, k = S.end ? 9 : S.p ? 3 : n ? (S.b ? 6 : 4) - n : 0, play = k >= 5, one = clamp(S.t / 40, 0, 1); let i = 0; for (const [w, x, s] of [['vadim', 40, .8], ['ilia', 92, .8], ['ivan', 388, .8], ['kir', 440, .8]]) { drawFriend(w, play ? [w === 'kir' ? 30 : 0, 1][(frame >> 3) + i & 1] : S.p ? w === 'vadim' ? 12 : 5 : { vadim: 0, ilia: k === 4 ? 13 : 2, ivan: k === 2 ? 12 : 2, kir: 2 }[w], x, 206, x < 240 ? 1 : -1, s); i++; }
      const shade = x => { c.globalAlpha = .3; c.fillStyle = INK; ell(x, 246, 30, 5); c.globalAlpha = 1; }; shade(180); shade(300);
      Boss.twin.actor('nik', 180, 246, 1, S.t, play ? 'dance' : 'idle', 2.1); c.save(); c.translate(lerp(360, 300, one), 246 - (play ? Math.abs(Math.sin(S.t / 7)) * 7 : 0)); c.scale(-2.1, 2.1); if (S.p) look(); else Boss.twin.actor('count', 0, 0, 1, S.t, play ? 'play' : 'idle', 1); c.restore();
      if (S.p) NikBig.guitar && NikBig.guitar(238, 214, 1.8, -.2, 1); else if (k >= 1 && !play && typeof NikBig !== 'undefined' && NikBig.guitar) { if (k === 1) NikBig.guitar(238, 212, 1.8, -.25 + Math.sin(frame / 9) * .05, 1); else NikBig.guitar(296, 214, 1.8, 1.1, -1); }    },
  };
})();
