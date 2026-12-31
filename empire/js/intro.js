// Завязка: вечеринка → последний глоток → «это была последняя» → сорок бутылок в гараже → «Чавооооо удумал!» → девять этажей пешком → забыл гитару → в гараже кто-то есть → заголовок → первая драка. Любая кнопка торопит, Esc пропускает
const Intro2 = (() => {
  let S = null; const actor = (...a) => Boss.twin.actor(...a);
  const CREW = [['step', 66, 6, .8, 1], ['boris', 150, 30, 1.2, 1], ['dj', 408, 2, .7, -1], ['sloth', 196, 60, 1.1, 1], ['pink', 306, 60, 1.1, -1], ['nik', 246, 34, 1.4, 1]];
  const who = k => S.cast.find(a => a.k === k), all = m => { for (const a of S.cast) a.m = m; };
  const boom = n => { S.shake = n; };
  // Титры идут по музыке. CB — кадров в доле e_heroes (карточки, 120 ударов), BAR и HALF — такт и полтакта e_film (забег и название, 150). Забег 6 тактов, название 9.
  // S.t на карточках стоит на месте, с RUN начинается забег, на LOGO бьёт удар и появляется название, на SUB — подзаголовок, на LAST — последний удар; HUSH — вдох перед ударом
  const CB = 30, BAR = 96, HALF = BAR / 2, RUN = 10, LOGO = RUN + BAR * 6, SUB = BAR, LAST = BAR * 7 + 36, HUSH = LOGO - HALF;
  // Лестница: девятый этаж шагает, пятый хромает, первый ползёт согнувшись и сам доходит до ворот. w — кадров на спуск, дальше отдых. prog → [доля пути, фаза ног]
  const GATE = 120, prog = (q, t) => {
    const u = clamp(t / q.w, 0, 1); if (q.mode === 'go') return [u, u * 9];
    if (q.mode === 'knee') { const v = u * 11, f = v % 1; return [Math.min(1, (Math.floor(v) + (f < .4 ? f / .4 * .65 : .65 + (f - .4) / .6 * .35)) / 11), v]; }
    const v = u * 18, f = Math.min(1, v % 1 * 1.8); return [Math.min(1, (Math.floor(v) + f * f * (3 - 2 * f)) / 18), (Math.floor(v) + f) / 2]; };
  const stairs = (fl, mode, w, n, lines, mus) => ({ n, place: 'stairs', fl, mode, w, lines, mus, tick(t) { if (t < w && Math.floor(prog(this, t)[1] * 2) !== Math.floor(prog(this, t - 1)[1] * 2)) Sound.sfx.tick(); } });
  // Никита с гитарой за спиной, если поза без неё
  const nikG = (x, y, f, m, s, t = frame) => { const fr = typeof m === 'number' ? m : 0; if (m !== 'dance' && !(fr >= 12 && fr < 16)) NikBig.guitar(x - f * 6.4 * s, y - 21 * s, s, -.55, f); actor('nik', x, y, f, t, m, s); };
  // Приунывшие ленивцы: один сел, другой смотрит в пустую бутылку
  let sadIm = null; const sadSloth = k => { if (!sadIm) { const mkS = (pal, jar) => spr(28, 28, g => { const [b, s, li, face, eye] = pal, d = jar ? 0 : 3; if (jar) { g.l(9, 25, 8, 26, s, 3); g.l(18, 25, 19, 26, s, 3); } else { g.l(9, 25, 4, 26, s, 3); g.l(18, 25, 23, 26, s, 3); } g.e(13.5, 20 + d / 2, 7, 6, b, s); g.e(13.5, 21 + d / 2, 4, 4, li); if (!jar) { g.l(7, 19, 5, 24, b, 3); g.l(20, 19, 22, 24, b, 3); }
      g.e(13.5, 9 + d, 8, 7, b, s, li); g.e(13.5, 10 + d, 6, 4.6, face); g.l(8, 12 + d, 11, 10 + d, eye, 3); g.l(19, 12 + d, 16, 10 + d, eye, 3); if (jar) { g.p(10, 12, '#ffffff'); g.p(17, 12, '#ffffff'); } g.r(13, 10 + d, 2, 2, eye); g.l(11, 14 + d, 13, 13 + d, eye); g.l(14, 13 + d, 16, 14 + d, eye); g.l(12, 2 + d, 14, 4 + d, s);
      if (jar) { g.r(10, 17, 8, 9, '#2a1c30'); g.r(12, 12, 4, 6, '#2a1c30'); g.r(11, 18, 6, 7, '#bfe0c8'); g.r(13, 13, 2, 6, '#bfe0c8'); g.r(12, 19, 1, 5, '#ffffff'); g.l(6, 18, 9, 21, b, 3); g.l(21, 18, 18, 21, b, 3); } }); sadIm = { sloth: mkS(SLOTH_BLUE, 0), pink: mkS(SLOTH_PINK, 1) }; } return sadIm[k]; };
  // Гости в гараже: силуэт того же кадра, бутылка бальзама со светлым краем
  const SIL = new Map(), black = im => { if (!SIL.has(im)) { const q = mkCanvas(im.width, im.height), g = q.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#120a1c'; g.fillRect(0, 0, q.width, q.height); SIL.set(im, q); } return SIL.get(im); };
  const jar = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(.72, .72); c.fillStyle = INK; c.fillRect(-6, -6, 12, 16); c.fillRect(-3, -14, 6, 9); c.fillStyle = '#4aa860'; c.fillRect(-5, -5, 10, 14); c.fillRect(-2, -11, 4, 7); c.fillStyle = '#c8f0b0'; c.fillRect(-5, -4, 2, 12); c.fillStyle = '#ffd84a'; c.fillRect(-2, -13, 4, 2); c.fillStyle = '#fff4dc'; c.fillRect(-3, 0, 8, 5); c.restore(); };
  // Музыка сцены: mus(t) зовётся на входе (t = 0) и каждый кадр, by — раздел песни на каждую реплику разговора; [раздел, n] — сперва n кадров тишины. Разделы и разовые звуки описаны в music2.js («Заставка до карточек»)
  const roof = (sec, how) => { Sound.play('e_party'); Sound.mark(sec, how); }, sting = Sound.sting, song = n => Sound.play(n, true);
  const NOO = 230, BACK = 386; // у ворот без гитары: «Нееееет!» и кадр, с которого Никита ковыляет обратно (BACK + 6 = 56 шестнадцатых e_forgot по 7 кадров: шаги и музыка идут вместе; сдвинешь — пересчитай песню)
  const SCRIPT = [
    { n: 325, place: 'roof', mus(t) { if (!t) song('e_party'); if (t === 150) roof('toast'); }, on() { S.title = 'ВЕЧЕРИНКА. НЕДЕЛЯ ТРЕТЬЯ'; Sound.sfx.cheer(); }, tick(t) { if (t === 110) Sound.sfx.cheer(.6); if (t === 150) { who('nik').m = 0; S.bub = ['nik', 'Ну, на ход ноги!']; } if (t === 235) who('nik').m = 3; if (t === 300) { S.bub = null; Sound.sfx.cheer(.5); } } },
    { n: 445, place: 'drink', mus(t) { if (!t) roof('toast'); if (GLUG.includes(t)) sting('glug', GLUG.indexOf(t)); if (t === 170) roof('mute', 'cut'); if (t === 240) sting('drip'); if (t === 281) sting('plink'); if (t === 326) sting('empty'); }, on() { S.title = ''; S.bub = null; }, tick(t) { if (GLUG.includes(t)) Sound.sfx.drink(); if (t === 170) Sound.sfx.throw(); if (t === 200 || t === 214 || t === 228) Sound.sfx.key(); if (t === 280) { Sound.sfx.pop(); boom(2); } if (t === 325) Sound.sfx.bad(); if (t === 370) Sound.sfx.boing(); } },
    { n: 125, place: 'roof', mus(t) { if (!t) roof('deflate', 'cut'); }, on() { Sound.sfx.tape(); all('idle'); who('nik').m = 'cry'; S.pud = 0; who('pink').m = 'dance'; }, tick(t) { S.pud = Math.min(1, t / 110); if (t % 36 === 14) Sound.sfx.hic(); if (t === 78) who('pink').m = 'idle'; ['step', 'boris', 'dj', 'sloth', 'pink'].forEach((k, i) => { if (t === 26 + i * 13) { const a = who(k); a.f = a.x < 246 ? 1 : -1; a.hop = 10; Sound.sfx.tick(); } }); } },
    { n: 6, place: 'roof', by: ['sad', 'kut', 'debt', 'calm'], say: [['nik', L0('Всё пропало! Это была последняя бутылка!|It\'s all over! That was the last bottle!|¡Todo está perdido! ¡Era la última botella!')], ['step', L0('Мы протусили три недели… Нужно продолжать кутёж!|We\'ve partied for three weeks... The party must go on!|Tres semanas de fiesta... ¡La juerga debe continuar!')], ['boris', L0('Ме-е. Я трезвею. Я вспоминаю про ипотеку.|Baa. I\'m sobering up. I\'m remembering my mortgage.|Bee. Se me pasa. Me estoy acordando de la hipoteca.')], ['nik', L0('Спокойно! У меня в гараже ещё сорок бутылок!|Relax! I\'ve got forty more bottles in the garage!|¡Calma! ¡Tengo cuarenta botellas más en el garaje!')]] },
    { n: 350, place: 'roof', mus(t) { if (!t) roof('mute', 'cut'); }, on() { if (who('nik').m === 'cry') who('nik').m = 0; for (const a of S.cast) if (a.k !== 'nik') a.f = a.x < 246 ? 1 : -1; Sound.sfx.awkward && Sound.sfx.awkward(1); }, tick(t) { if (t === 95) S.bub = ['nik', 'Ну и чавойто вы на меня уставились?']; if (t === 175) who('nik').f = -1; if (t === 225) { who('nik').f = 1; Sound.sfx.awkward && Sound.sfx.awkward(); } if (t === 290) who('nik').m = 1; } },
    { n: 6, place: 'roof', by: [['down', 60], 'wave'], on() { S.bub = null; }, say: [['nik', L0('Нет! Я не пойду! Это же нужно спускаться вниз, а потом, что ещё хуже, — подниматься вверх!|No! I\'m not going! You have to walk all the way down, and then, even worse, back up!|¡No! ¡Yo no voy! ¡Hay que bajar hasta abajo y luego, lo que es peor, volver a subir!')], ['boris', L0('Иди давай! А мы тебе отсюда помашем!|Get going! We\'ll wave to you from here!|¡Venga, tira! ¡Nosotros te saludamos desde aquí!')]] },
    { n: 190, place: 'roof', mus(t) { if (!t) roof('taunt'); if (t === 150) { roof('mute', 'cut'); sting('huh'); } }, on() { for (const a of S.cast) if (a.k !== 'nik') a.m = 'dance'; who('nik').m = 2; Sound.sfx.cheer(.5); }, tick(t) { const a = who('nik'); if (t === 60) a.f = -1; if (t === 105) { a.f = 1; Sound.sfx.cheer(.3); } if (t === 150) { a.m = 10; a.hop = 12; Sound.sfx.boing(); } } },
    { n: 6, place: 'roof', by: ['chavo'], say: [['nik', L0('ЧАВООООО УДУМАЛИ!|YOU WHAAAAAT?! ALL OF YOU?!|¡¿PEEEEERO QUÉ DECÍS?!')]] },
    { n: 430, place: 'roof', exit: 1, mus(t) { if (!t) roof('bye', 'cut'); if (t === 338) roof('mute', 'cut'); if (t >= 366 && t < 401 && (t - 366) % 7 === 0) sting('look', (t - 366) / 7); if (t === 410) sting('what'); }, // уход с крыши: мимо гитары к двери, оглянулся, дверь хлопнула — и только теперь все смотрят на гитару
      on() { const a = who('nik'); a.x = 246; a.z = 34; a.f = 1; a.m = 0; S.bub = null; for (const b of S.cast) if (b.k !== 'nik') b.m = 'dance'; }, tick(t) {
        const a = who('nik'), d = who('dj'), u = clamp((t - 45) / 165, 0, 1); d.x = 408 + 42 * clamp((t - 100) / 40, 0, 1); if (t === 45) a.m = 'walk';
        if (t >= 45 && t <= 210) { a.x = 246 + 149 * u; a.z = 34 - 32 * u; a.ph = u * 6; if (t % 14 === 3) Sound.sfx.tick(); for (const b of S.cast) if (b !== a) b.f = b.x < a.x ? 1 : -1; } if (t === 211) { a.m = 0; Sound.sfx.key(); }
        if (t === 232) { a.f = -1; S.bub = ['nik', 'Машите, машите.']; Sound.sfx.cheer(.4); } if (t === 306) { S.bub = null; a.f = 1; a.m = 'walk'; } if (t > 306 && t <= 336) { a.ph = (t - 306) / 30; if (t === 320) Sound.sfx.tick(); }
        if (t === 338) { a.m = 'gone'; Sound.sfx.slam(); boom(3); for (const b of S.cast) if (b !== a) b.m = 'idle'; } ['step', 'boris', 'sloth', 'pink', 'dj'].forEach((k, i) => { if (t === 366 + i * 7) { const b = who(k); b.f = b.x < 292 ? 1 : -1; b.hop = 10; Sound.sfx.tick(); } }); } },
    { n: 130, place: 'stairs', fl: 9, mode: 'go', w: 220, pre: 1, mus(t) { if (!t) { roof('party', 'cut'); Sound.muffle(1500, .9); } if (t === 52) Sound.muffle(380, .9); }, lines: [], tick(t) { if (t === 52) { Sound.sfx.slam(); boom(3); } } }, // внутри: за спиной закат, дверь захлопнулась
    stairs(9, 'go', 220, 320, [[20, 'Лифт не работает.']], t => { if (!t) song('e_down9'); if (t === 20) sting('lift'); }),
    stairs(5, 'knee', 300, 340, [[20, 'Ооооох, моё колено!']], t => { if (!t) song('e_down5'); if (t === 20) sting('knee'); }),
    stairs(1, 'back', 380, 540, [[14, 'Оооох, и спину тоже прихватило!'], [260, ''], [330, 'А я почему должен?!']], t => { if (!t) song('e_down1'); if (t === 14) sting('back'); if (t === 330) sting('why'); }),
    { n: BACK + 110, place: 'stairs', fl: 0, mus(t) { if (!t) song('e_forgot'); if (t === 50) sting('fail'); if (t === NOO) sting('noo'); }, lines: [[50, 'Чёрт! Гитару забыл!'], [200, ''], [NOO, 'Нееееет! Без неё нельзя!'], [BACK + 34, '']], tick(t) { if (t === 50) Sound.sfx.boing(); if (t === NOO) { Sound.sfx.bad(); boom(3); } if (t > BACK && t % 14 === 0) Sound.sfx.tick(); } }, // сперва туш сдулся, через паузу дошло
    { n: 430, place: 'card', mus(t) { if (!t) song('e_after'); }, on() { S.card = 'ЕЩЁ ВОСЕМНАДЦАТЬ ЭТАЖЕЙ СПУСТЯ'; Sound.sfx.slam(); }, tick(t) { if (t > 24 && t % 16 === 0 || t >= 290 && t < 374 && t % 5 === 0) Sound.sfx.tick(); } },
    { n: 380, place: 'stairs', fl: 0, gtr: 1, lines: [[100, 'Больше никуда не пойду.'], [240, 'А кто там разговаривает?!']], mus(t) { if (!t) song('e_rest'); if (t < 90 && t % 26 === 12) sting('last', (t - 12) / 26); if (t === 100) sting('sit'); if (t === 148) Sound.mark('lazy', 'cut'); if (t === 228) Sound.mark('mute', 'cut'); if (t === 246) Sound.mark('sneak', 'cut'); }, tick(t) { if (t < 90 && t % 26 === 12) Sound.sfx.tick(); if (t === 228 || t === 246) Sound.sfx.clank(); if (t === 240) boom(2); } },
    { n: 590, place: 'door', mus(t) {
        if (!t) { Sound.play('e_rest'); Sound.mark('sneak'); } if (t === 34) Sound.mark('mute', 'cut'); if (t >= 38 && t <= 128 && (t - 38) % 18 === 0) sting('jerk', (t - 38) / 18); if (t === 132 || t === 361) Sound.mark('mute', 'cut'); if (t === 146 || t === 176) sting('sip', t > 150 ? 1 : 0);
        if (t === 205) { Sound.mark('gang', 'cut'); sting('light'); } if (t === 367) { Sound.mark('mine', 'cut'); sting('mine'); } if (t === 462 || t === 480 || t === 498) sting('jerk', (t - 462) / 18 + 6); if (t === 498) sting('swell', 1.6); }, // вся сцена стоит на доминанте, разрешает её первый удар карточек
      tick(t) { if (t > 20 && t < 130 && t % 18 === 2 || t === 462 || t === 480 || t === 498) { Sound.sfx.clank(); boom(2); } if (t === 146 || t === 176) Sound.sfx.drink(); if (t === 205) { Sound.sfx.key(); Sound.sfx.item(); } if (t === 232) Sound.sfx.cheer(.3); if (t === 361) Sound.sfx.guitar ? Sound.sfx.guitar() : Sound.sfx.dash(); } },
    { n: LOGO + BAR * 9 - 4, place: 'open', on() { S.b = S.q = S.go = S.b0 = S.run = S.off = S.hold = 0; Sound.play('e_heroes', true); }, tick(t) { if (t === RUN + BAR * 3 + 12) Sound.sfx.cheer(.4); if (t === LOGO) boom(9); if (t === LOGO + SUB) boom(6); if (t === LOGO + LAST) boom(7); } }, // удары звучат в самой музыке
    { n: 380, place: 'chapter', on() { Sound.play('hush', true); Sound.sfx.slam(); boom(3); }, tick(t) { if (t === 40) Sound.sfx.slam(); if (t > 88 && t < 150 && t % 6 === 0) Sound.sfx.key(); } },
  ];
  const GLUG = [40, 80, 120];
  // Титры: пять карточек, каждая стоит до нажатия; потом забег и название. Цвет, имя, подпись, позы по долям (по кругу): сначала представился, потом выходка
  const CASTS = [['nik', '#2a7ac0', '#1c5a98', 'НИКИТА', 'Главный герой. Охает, а иногда чавокает', [12, 13, 14, 15, 12, 13, 11, 11]], ['vadim', '#3a8a44', '#2a6a34', 'ДЯДЯ ВАДИМ', 'Ждёт вас с заимочкой', [0, 1, 0, 1, 2, 2, 3, 2]], ['ivan', '#c0607a', '#98445c', 'ИВАН-НЕ-ИВАН', 'Пока не решил, будет он в этой игре или не будет', [0, 2, 3, 2, 12, 12, 12, 13]], ['kir', '#3a5a8a', '#28406a', 'КИРЮШКА', 'Считает строчки кода', [2, 2, 3, 3, 12, 13, 12, 13]], ['ilia', '#d0683a', '#a84c28', 'ИЛЮША', 'Всех заколебёт своей Барселоной', [2, 13, 3, 3, 15, 15, 15, 15]]];
  // Звук выходки, один раз за карточку: q — кадр карточки
  const GAG = [q => { if (q === CB * 6) Sound.sfx.boing(); }, null, q => { if (q === CB * 7 && Sound.sfx.cough) Sound.sfx.cough(); }, q => { if (q > CB * 4 && q < CB * 8 && q % (CB * 2) === 0) Sound.sfx.tick(); }, q => { if (q === CB * 4) Sound.sfx.item(); }];
  // Карточка героя (S.b — номер, S.q — её кадр) ждёт нового нажатия и уходит в ближайшую долю: S.go — сколько кадров осталось, S.g0 — сколько было
  const cards = () => {
    S.q++; if (S.q === 6) boom(S.b ? 3 : 6); if (GAG[S.b]) GAG[S.b](S.q); const end = S.b === CASTS.length - 1; if (!S.go) { if (S.q > 20 && anyOk()) { S.g0 = S.go = Math.max(3, Math.round((1 - Sound.beat() % 1) * CB)); S.cut = 0; Sound.sfx.menu(); if (Sound.hero) Sound.hero(end ? 0 : S.b + 2); } return; }
    if (end && !S.cut && S.go <= 5 + Math.round((Sound.ahead ? Sound.ahead() : 0) * 60)) { S.cut = 1; Sound.play('e_film', true); } // play вступает через .08 с, да ещё задержка колонок: выходит ровно в долю
    if (--S.go) return; Sound.sfx.throw(); if (end) { S.t = RUN; S.run = 1; } else { S.b++; S.q = 0; S.b0 = Math.round(Sound.beat()); }
  };
  // Забег и название ведёт музыка: кадр сцены догоняет долю или ждёт её, поэтому удар и название совпадают и на медленной машине, и после раннего нажатия
  const film = q => {
    const w = RUN + (Sound.beat() + S.off) * BAR / 4, d = w - S.t; let k = d > 3 ? Math.floor(d) : d < -1 ? 0 : 1;
    if (S.t < LOGO) { if (w >= LOGO - .5) k = LOGO - S.t; else if (S.t + k >= LOGO) k = LOGO - 1 - S.t; } S.hold = w === S.w ? S.hold + 1 : 0; S.w = w; if (S.hold > 90) k = 1; // часы встали: идём сами
    while (k-- > 0 && S.t < q.n) q.tick(++S.t);
    if (S.t > RUN + 20 && S.t < HUSH && anyOk()) { S.t = LOGO - BAR / 4; S.off = 23; Sound.play('e_film2', true); return; } // торопят: сразу вдох, через долю удар
    if (S.t >= q.n || S.t > LOGO + SUB + 15 && anyOk()) Intro2.next();
  };
  // Подпись: самый крупный кегль, при котором она встаёт в две строки (мельче — в три): сперва по предложениям, иначе строки примерно поровну
  const FIT = {}, fitSub = s => {
    const id = Type.ready + s; if (FIT[id]) return FIT[id]; const put = (sc, max) => { const out = []; let l = ''; for (const w of s.split(' ')) { const n = l ? l + ' ' + w : w; if (l && Type.width(c, n, sc) > max) { out.push(l); l = w; } else l = n; } out.push(l); return out; }, wide = (ls, sc) => Math.max(...ls.map(l => Type.width(c, l, sc)));
    const P = s.replace(/\. /g, '.\n').split('\n'); if (P.length > 1) for (const sc of [2, 1.8, 1.6]) if (wide(P, sc) <= 222) return FIT[id] = { sc, ls: P };
    for (const [sc, n] of [[2, 2], [1.8, 2], [1.8, 3], [1.6, 3], [1.4, 4]]) { let ls = put(sc, 216); if ((ls.length > n || wide(ls, sc) > 216) && sc > 1.4) continue; for (let m = 208; m > 60; m -= 8) { const q = put(sc, m); if (q.length > ls.length || wide(q, sc) > m) break; ls = q; } return FIT[id] = { sc, ls }; }
  };
  // Длинная реплика встаёт в две строки, пузырь растёт вверх; предлог в конце строки не бросаем
  const halves = s => { if (s.length < 35) return [s]; let best = null, m = 1e9; for (let i = s.indexOf(' '); i > 0; i = s.indexOf(' ', i + 1)) { const v = Math.max(i, s.length - i - 1) + (/ (на|me)$/.test(s.slice(0, i)) ? 9 : 0); if (v < m) { m = v; best = [s.slice(0, i), s.slice(i + 1)]; } } return best || [s]; };
  const balloon = (x, y, s) => { const ls = halves(tr(s)), l = Math.max(...ls.map(q => q.length)) * 8 + 14, up = (ls.length - 1) * 12, bx = clamp(x - l / 2, 6, VW - l - 6); panel(bx, y - up, l, 20 + up); ls.forEach((q, i) => text(c, q, bx + (l - q.length * 8) / 2, y - up + 6 + i * 12, '#2a1c30')); };
  // Крик: колючий пузырь с крупными буквами, хвост к тому, кто кричит (tx, ty); t — сколько кадров кричат
  const yell = (x, y, s, tx, ty, t) => {
    s = tr(s); const w = Type.width(c, s, 2.4), rx = w / 2 + 26, ry = 27, R = rx * 1.06 + 5, X = clamp(x, R, VW - R), k = 1 + Math.max(0, 1 - t / 9) * .35, j = t < 50 ? 1.5 : .5; c.save(); c.translate(X + Math.sin(t * 2.3) * j, y + Math.cos(t * 2.9) * j); c.scale(k, k); c.lineJoin = 'round'; c.fillStyle = '#fff4dc'; c.strokeStyle = INK; c.lineWidth = 5;
    const p = new Path2D(), dx = clamp(tx - X, -rx * .8, rx * .8); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, r = i & 1 ? .86 : 1.06, cs = Math.cos(a), sn = Math.sin(a); p.lineTo(Math.sign(cs) * Math.sqrt(Math.abs(cs)) * rx * r, Math.sign(sn) * Math.sqrt(Math.abs(sn)) * ry * r); } p.closePath();
    const h = new Path2D(); h.moveTo(dx * .9 - 11, ry * .7); h.lineTo(tx - X, ty - y); h.lineTo(dx * .9 + 11, ry * .7); h.closePath(); c.stroke(h); c.stroke(p); c.fill(p); c.fill(h); text(c, s, 0, -9, '#d0386a', { align: 'center', scale: 2.4 }); c.restore(); };
  // слёзы двумя фонтанами, как в мультике
  const sob = (x, y) => { for (const pass of [0, 1]) for (let i = 0; i < 14; i++) { const d = i & 1 ? 1 : -1, q = ((frame + i * 5.2) % 36) / 36, X = x + d * ((d > 0 ? 16 : 10) + q * 24), Y = y - Math.sin(Math.min(1, q * 1.25) * Math.PI * .8) * 15 + q * q * 34; c.fillStyle = pass ? '#8fd0ff' : INK; ell(X, Y, pass ? 2 : 3, pass ? 2.5 : 3.5); } };
  const shade = (x, y, w) => { c.globalAlpha = .3; c.fillStyle = INK; ell(x, y, w, 4); c.globalAlpha = 1; };
  // Жизнь на площадке: коврик у каждой двери, на чётных велосипед и спящий кот, на нечётных объявление и окно, внизу почтовые ящики
  const box2 = (x, y, w, h, col) => { c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = col; c.fillRect(x, y, w, h); }, NOTES = { 9: 'ПОЧИНИМ ВЧЕРА', 5: 'ПРОДАМ КОЛЕНО' };
  const bike = (x, y) => { const L = (a, b, d, e, col, w = 2) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + a, y + b); c.lineTo(x + d, y + e); c.stroke(); }; for (const X of [0, 36]) for (const [w, col] of [[4, INK], [1.5, '#c8d0dc']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x + X, y - 11, 9, 0, 7); c.stroke(); } for (const [w, col] of [[5, INK], [2.5, '#e8505a']]) { L(0, -11, 11, -27, col, w); L(11, -27, 30, -27, col, w); L(30, -27, 16, -11, col, w); L(16, -11, 0, -11, col, w); L(16, -11, 11, -30, col, w); L(28, -33, 36, -11, col, w); } box2(x + 6, y - 33, 11, 3, '#3a2a3a'); box2(x + 24, y - 35, 9, 3, '#3a2a3a'); };
  let catIm = null; const cat = (x, y) => { // клубок: спина, хвост вокруг, голова на лапах
    if (!catIm) catIm = spr(40, 22, g => { g.e(23, 14, 13, 7, '#e8953a', '#c0702a', '#f8b860'); for (const X of [20, 25, 30]) g.l(X, 8, X + 1, 12, '#a85a24', 2); g.l(34, 17, 22, 20, '#c0702a', 4); g.l(22, 20, 17, 19, '#fff0d8', 3); g.poly([[4, 10], [5, 3], [10, 8]], '#e8953a'); g.poly([[12, 8], [16, 3], [17, 10]], '#e8953a'); g.e(10.5, 13, 7, 6, '#f0a850', '#d8853a'); g.r(6, 13, 3, 1, '#2a1c30'); g.r(12, 13, 3, 1, '#2a1c30'); g.r(10, 15, 2, 1, '#ff8a8a'); });
    const u = frame % 100 < 50 ? 0 : 1; c.drawImage(catIm, 0, 0, 40, 22, x - 20, y - 21 - u, 40, 22 + u); const z = frame % 90; c.globalAlpha = 1 - z / 90; text(c, 'z', x - 16 - z * .06, y - 30 - z * .15, '#e8f0dc'); c.globalAlpha = 1; };
  const landing = (k, y, r) => {
    box2(r ? 33 : 385, y - 3, 56, 3, ['#b8505a', '#5a8ab8', '#c89a4a'][k % 3]);
    if (!r) { bike(66, y); cat(160, y); return; }
    if (k === 1) { for (let i = 0; i < 6; i++) { const X = 298 + i % 3 * 22, Y = y - 70 + (i / 3 | 0) * 17; box2(X, Y, 20, 15, '#5a86a8'); c.fillStyle = INK; c.fillRect(X + 4, Y + 4, 12, 2); if (i === 4) { c.fillStyle = '#fff4dc'; c.fillRect(X + 3, Y - 5, 5, 10); c.fillRect(X + 9, Y - 8, 7, 13); c.fillStyle = '#e8505a'; c.fillRect(X + 10, Y - 6, 5, 2); } } return; }
    const n = NOTES[k]; if (n) { const ls = wrap(tr(n), 9), w = Math.max(...ls.map(l => l.length)) * 8 + 6; box2(Math.round(150 - w / 2), y - 70, w, ls.length * 10 + 5, '#fff4dc'); c.fillStyle = '#e8505a'; c.fillRect(149, y - 72, 3, 3); ls.forEach((l, i) => text(c, l, 150, y - 66 + i * 10, '#2a1c30', { align: 'center' })); }
    box2(418, y - 92, 40, 38, '#fff4dc'); c.fillStyle = '#241a4a'; c.fillRect(421, y - 89, 34, 32); c.fillStyle = '#ffe9a8'; ell(446, y - 80, 4, 4); c.fillRect(425, y - 84, 1, 1); c.fillRect(433, y - 72, 1, 1); c.fillStyle = '#fff4dc'; c.fillRect(437, y - 89, 2, 32);
  };
  const PLACE = {
    roof() {
      drawBg('roof', 470, frame, {}); const N = who('nik');
      if (N.m === 'cry' && SCRIPT[S.i].say && talk.length === 1) { N.m = 0; N.hop = 12; Sound.sfx.item(); } // «Спокойно!» — и слёз как не бывало
      const X = SCRIPT[S.i].exit, xt = S.t, ajar = X ? clamp((xt - 211) / 14, 0, 1) * (xt < 338 ? 1 : 0) : 0, w2 = Math.round(18 * ajar);
      if (w2) { c.fillStyle = '#1c2c30'; c.fillRect(395 - w2, 107, w2 * 2, 71); c.fillStyle = '#2f4f4a'; c.fillRect(395 - w2, 150, w2 * 2, 28); c.fillStyle = '#6c5a94'; c.fillRect(377, 107, 21 - w2, 71); c.fillRect(392 + w2, 107, 21 - w2, 71); c.fillStyle = INK; c.fillRect(397 - w2, 107, 1, 71); c.fillRect(392 + w2, 107, 1, 71); }
      if (S.pud) { const w = 16 + S.pud * 30, y = FLOOR + N.z + 1; c.fillStyle = '#5a8ad0'; ell(N.x, y, w, w * .2); c.fillStyle = '#8fd0ff'; ell(N.x, y - 1, w - 3, w * .2 - 2); c.fillStyle = '#e8f8ff'; ell(N.x - w * .4, y - 1, w * .18, 1); }
      for (const a of S.cast.slice().sort((p, q) => p.z - q.z)) { const y = FLOOR + a.z; if (a.m !== 'gone') shade(a.x, y, 15 * a.s); if (a.k === 'nik' && a.m !== 'dance') NikBig.guitar(292, FLOOR - 4, 1.3, .2); const h = a.hop > 0 ? Math.sin(a.hop-- / 12 * Math.PI) * 8 : 0; if (a.m === 'gone') continue; if (a.m === 'walk') { const e = clamp((xt - 312) / 24, 0, 1), z = a.s * (1 - e * .16); c.save(); if (e > 0) { c.beginPath(); c.rect(377, 107, 36, 74); c.clip(); } NikBig.walk(a.x, y - e * 3, a.f, z, 'go', a.ph, frame); if (e > 0) { c.globalAlpha = e * .9; c.fillStyle = '#1c2c30'; c.fillRect(377, 107, 36, 74); } c.restore(); } else if (a.m === 'idle' && (a.k === 'sloth' || a.k === 'pink')) { const im = sadSloth(a.k); c.save(); c.translate(Math.round(a.x), y - h); c.scale(a.s, a.s); c.drawImage(im, -14, -27); c.restore(); } else if (a.m === 'cry') { actor(a.k, a.x + (frame >> 2 & 1), y, a.f, frame + a.t, 11, a.s); sob(a.x + a.f * 4, y - 31 * a.s); } else actor(a.k, a.x, y - h, a.f, frame + a.t, a.m, a.s); }
      if (S.bub) { const a = who(S.bub[0]); balloon(a.x, FLOOR + a.z - 92, S.bub[1]); }
      if (S.i === 0 && S.t < 150) for (let i = 0; i < 4; i++) { const q = (frame * .6 + i * 40) % 150; propAt(i & 1 ? 'noteA' : 'noteB', 90 + i * 96 + Math.sin(frame * .05 + i) * 12, 190 - q); }
      if (X && xt > 418) { c.globalAlpha = Math.min(1, (xt - 418) / 12); c.fillStyle = '#120a1c'; c.fillRect(-10, -10, VW + 20, VH + 20); c.globalAlpha = 1; }
    },
    drink() { // крупно: Никита пьёт, бутылка пустеет на глазах; потом трясёт её вверх дном
      const t = S.t; c.fillStyle = '#3a1a4a'; c.fillRect(0, 0, VW, VH); c.fillStyle = '#4a2458'; for (let i = 0; i < 9; i++) c.fillRect(i * 60 - (frame >> 1) % 60, 0, 26, VH);
      const n = GLUG.filter(g => t >= g).length, last = GLUG[n - 1], k = n ? Math.min(1, (t - last) / 26) : 0, lvl = Math.max(0, .75 - .25 * (n ? n - 1 + k : 0)), gl = n && t < 160 && t - last < 24 ? Math.sin((t - last) / 24 * Math.PI) : 0;
      NikBig.draw(40, 6, t, lvl, gl); const [bx, by] = NikBig.tip;
      if (n && t < 156 && t - last < 32) text(c, 'ГЛЫК', 390, 84 + (n - 1) * 34 - (t - last) * .3, '#ffe08a', { align: 'center', scale: 3, line: INK });
      if (t > 240 && t < 284) { const y = t < 262 ? by + (t - 240) * .25 : Math.min(262, by + 6 + (t - 262) ** 2 * .3); c.fillStyle = INK; ell(bx, y, 6, 8); c.fillStyle = '#ffb84a'; ell(bx, y, 4, 6); }
      if (t >= 280 && t < 325) text(c, 'кап', 400, 214, '#ffd84a', { align: 'center', scale: 3, line: INK }); if (t >= 325) text(c, 'ПУСТО!', 384, 60 - (t >= 370 ? Math.round(Math.abs(Math.sin((t - 370) * .16)) * 14 * Math.max(0, 1 - (t - 370) / 60)) : 0), '#ff7a5a', { align: 'center', scale: 4, line: INK });
    },
    card() { c.fillStyle = '#120a1c'; c.fillRect(0, 0, VW, VH); const l = wrap(tr(S.card), 18); l.forEach((q, i) => text(c, q, 240, 124 - l.length * 14 + i * 30, '#fff4dc', { align: 'center', scale: 3 })); const t = S.t, back = t > 224, d = (back ? t - 224 : t - 16) * 2.6, x = back ? 502 - d : d - 22; if (t > 16) { if (back) NikBig.guitar(x + 9, 220, 1.4, -.55, -1); NikBig.walk(x, 250, back ? -1 : 1, 1.4, 'back', d / 30, t); }
      if (t >= 290 && t < 374) { const im = ART.goat.walk[(t >> 2) % ART.goat.walk.length]; c.save(); c.translate(Math.round(520 - (t - 290) * 6.5), 250); c.scale(-1.6, 1.6); c.drawImage(im, -Math.round(im.width / 2), -im.height); c.restore(); } /* Борис обгоняет не глядя */ }, // маленький Никита еле идёт: туда и обратно, уже с гитарой
    stairs() {
      const q = SCRIPT[S.i], rt = S.t, t = q.pre ? 0 : rt, H = 118, k0 = q.fl, [fr, ph] = k0 ? prog(q, t) : [0, 0], right = k0 > 1, dir = right ? 1 : -1, drop = Math.max(0, fr - .66) / .34, gate = k0 === 1 ? clamp((t - q.w - 14) / GATE, 0, 1) : 0, Y0 = k0 ? 168 - drop * H * .35 - gate * 38.7 : 88;
      c.fillStyle = '#4a5a5a'; c.fillRect(0, 0, VW, VH);
      for (let k = k0 + 1; k >= Math.min(k0 - 1, k0 === 1 ? -1 : 99); k--) {
        const y = Math.round((k0 ? Y0 : 206) + (k0 - k) * H), r = k & 1; if (y - H > VH) continue; if (k > 9) { c.fillStyle = '#2a2430'; c.fillRect(0, -10, VW, y + 10); c.fillStyle = INK; c.fillRect(0, y, VW, 9); continue; } // выше девятого только крыша
        c.fillStyle = k < 0 ? '#2a2430' : '#6a8078'; c.fillRect(0, y - H + 8, VW, H - 8); c.fillStyle = k < 0 ? '#2a2430' : '#3f6a62'; c.fillRect(0, y - 44, VW, 44); c.fillStyle = INK; c.fillRect(0, y, VW, 9); c.fillStyle = '#8a8a98'; c.fillRect(0, y + 1, VW, 3); if (k < 0) continue;
        if (!k) { c.fillStyle = INK; c.fillRect(250, y - 92, 170, 92); c.fillStyle = '#8a4a3a'; c.fillRect(254, y - 88, 162, 88); c.fillStyle = '#6a3428'; for (let j = 0; j < 6; j++) c.fillRect(254, y - 76 + j * 14, 162, 2); c.fillStyle = '#ffd84a'; c.fillRect(290, y - 80, 90, 15); text(c, 'ГАРАЖ', 335, y - 77, '#2a1c30', { align: 'center' }); if (q.gtr && t > 228) { c.fillStyle = '#ffe08a'; c.fillRect(254, y - 4, 162, 4); } continue; }
        c.fillStyle = INK; c.fillRect(214, y - 80, 52, 80); c.fillStyle = '#9aa0b0'; c.fillRect(216, y - 78, 23, 78); c.fillRect(241, y - 78, 23, 78); c.fillStyle = '#ffd84a'; c.fillRect(192, y - 56, 96, 14); text(c, 'НЕ РАБОТАЕТ', 240, y - 53, '#2a1c30', { align: 'center' });
        // Номер этажа у лифта, на той стороне, где Никиты в начале сцены нет
        text(c, lang === 'ru' ? k + ' ЭТАЖ' : tr('ЭТАЖ') + ' ' + k, r && k0 !== 1 ? 350 : 130, y - 98, '#e8f0dc', { align: 'center', scale: 2 }); landing(k, y, r); c.fillStyle = INK; c.fillRect(r ? 40 : 392, y - 66, 42, 66); c.fillStyle = ['#8a4a3a', '#3a5a8a', '#6a5a3a'][k % 3]; c.fillRect(r ? 42 : 394, y - 64, 38, 64); c.fillStyle = '#ffd84a'; c.fillRect(r ? 74 : 398, y - 32, 3, 3);
        if (k === 9) { box2(32, y - 84, 58, 13, '#ffd84a'); text(c, 'КРЫША', 61, y - 81, '#2a1c30', { align: 'center' }); if (q.pre && rt < 52) { ['#c878a8', '#f8a898', '#ffd8a0', '#fff0c0'].forEach((q, i) => { c.fillStyle = q; c.fillRect(42, y - 64 + i * 16, 38, 16); }); c.fillStyle = '#8a4a3a'; c.fillRect(34, y - 64, 8, 64); c.globalAlpha = .4; c.fillStyle = '#ffd8a0'; c.beginPath(); c.moveTo(42, y - 64); c.lineTo(80, y - 64); c.lineTo(200, y); c.lineTo(42, y); c.fill(); c.globalAlpha = 1; } }
      }
      const x0 = right ? 321 : 159; for (let j = 0; j < 10; j++) { const x = x0 + dir * j * 12 - (dir < 0 ? 12 : 0), Y = Math.round(Y0 + j * H / 10); c.fillStyle = INK; c.fillRect(x, Y, 12, 18); c.fillStyle = '#b8b8c4'; c.fillRect(x, Y + 1, 12, 3); c.fillStyle = '#6a6a78'; c.fillRect(x, Y + 4, 12, 12); }
      const rest = k0 > 1 && t >= q.w, away = !k0 && !q.gtr && t > BACK, x = k0 ? gate ? lerp(39, 190, gate) : lerp(right ? 90 : 390, right ? 441 : 39, fr) : away ? 190 - NikBig.hop((t - BACK) / 26) * 36.4 : q.gtr && t < 90 ? 64 + t * 1.4 : 190, y = k0 ? Y0 + drop * H : 206;
      // Ступни встают на проступи: tread — высота ступени под точкой X, st(n) — под ногой n-го шага (у хромого — n-го прыжка). Высота меняется только в воздухе или в конце шага
      const hop = q.mode === 'knee', tread = X => clamp(Math.floor((X - x0) * dir / 12), 0, 10) * H / 10, st = n => { const u = hop ? (n + .65) / 11 : n / 18; return hop && n >= 10 ? H : tread(lerp(right ? 90 : 390, right ? 441 : 39, u) + (hop ? 0 : dir * 9)); }, n = Math.floor(hop ? ph : ph * 2), v = hop ? ph % 1 / NikBig.HOP : (ph * 2 % 1 - .6) / .4, z = clamp(v, 0, 1);
      const yf = k0 && t < q.w ? Y0 + (hop ? lerp(st(n - 1), st(n), z) : lerp(st(n), st(n + 1), z * z * (3 - 2 * z))) - (q.pre && rt > 52 && rt < 68 ? Math.sin((rt - 52) / 16 * Math.PI) * 9 : 0) : y; shade(x, yf, 18);
      if (rest) NikBig.walk(x, y, dir, 2, 'rest', null, t - q.w); else if (k0 === 1 && t >= q.w) NikBig.walk(x, y, t > q.w + 12 ? 1 : -1, 2, 'back', gate > 0 && gate < 1 ? gate * 5 : null, t); else if (k0) NikBig.walk(x, yf, dir, 2, q.mode, q.pre ? null : ph, q.pre ? rt : t);
      else if (q.gtr && t < 228) { NikBig.guitar(x - 13, y - 42, 2, -.55, 1); NikBig.walk(x, y, 1, 2, t < 90 ? 'back' : 'rest', t < 90 ? t / 26 : null, t); } else if (q.gtr) nikG(x, y, 1, t < 280 ? 10 : t % 60 < 8 ? 1 : 2, 2); else if (away) NikBig.walk(x, y, -1, 2, 'knee', (t - BACK) / 26, t); else if (t < 50) NikBig.walk(x, y, 1, 2, 'back', null, t); else actor('nik', x, y, 1, frame, t < NOO ? 2 : t < NOO + 100 ? 10 : 11, 2);
      if (rest) for (let i = 0; i < 2; i++) { const u = (t - q.w + i * 17) % 34, X = x + (i ? 26 : -26) + (i ? u : -u) * .3, Y = y - 80 + u * u * .03; c.fillStyle = INK; ell(X, Y, 3.5, 4.5); c.fillStyle = '#8fd0ff'; ell(X, Y, 2.2, 3.2); }
      const g = q.lines.filter(l => t >= l[0]).pop(); if (g && g[1]) balloon(x, clamp(y - 124, 20, 220), g[1]);
      const cut = q.pre ? Math.max(0, 1 - rt / 14) : t < 8 && k0 !== 9 && (k0 || q.gtr) ? 1 - t / 8 : t > q.n - 8 && k0 !== 1 ? 1 - (q.n - t) / 8 : 0; if (cut > 0) { c.globalAlpha = cut; c.fillStyle = '#120a1c'; c.fillRect(-10, -10, VW + 20, VH + 20); c.globalAlpha = 1; }
    },
    door() { // дверь ползёт вверх рывками, внутри чужие с нашими бутылками
      const t = S.t, F = 212, up = t < 462 ? clamp(Math.floor((t - 20) / 18) / 6, 0, 1) : 1 - Math.min(3, Math.floor((t - 462) / 18) + 1) * .24, /* хозяин пришёл: чужие тихонько закрываются обратно */ X = 214, WD = 214, HT = 132; c.fillStyle = '#6a8078'; c.fillRect(0, 0, VW, F); c.fillStyle = '#3f6a62'; c.fillRect(0, F - 50, VW, 50); c.fillStyle = '#4e5a5a'; c.fillRect(0, F, VW, VH - F); c.fillStyle = INK; c.fillRect(0, F, VW, 3);
      c.fillStyle = INK; c.fillRect(X - 6, F - HT - 6, WD + 12, HT + 6); c.fillStyle = '#ffcf70'; c.fillRect(X, F - HT, WD, HT); c.fillStyle = '#ffe6a8'; c.fillRect(X, F - 34, WD, 34); c.save(); c.beginPath(); c.rect(X, F - HT, WD, HT); c.clip();
      c.fillStyle = '#c88a3a'; for (let q = 0; q < 2; q++) { c.fillRect(X, F - 112 + q * 34, WD, 4); for (let i = 0; i < 10; i++) { const bx = X + 9 + i * 21, by = F - 112 + q * 34; c.fillRect(bx, by - 14, 9, 14); c.fillRect(bx + 3, by - 20, 3, 7); } }
      const lit = t >= 205; if (lit) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X, F - HT, WD, HT); c.fillStyle = INK; c.fillRect(X + WD / 2 - 1, F - HT, 2, 10); c.fillStyle = '#fff6b0'; ell(X + WD / 2, F - HT + 14, 6, 6); }
      [['bum', 0, 262, 1], ['gop', 0, 326, -1], ['bum', 1, 390, -1]].forEach(([k, v, x, d], i) => { // сперва тени с белыми глазами, потом зажигается лампочка
        const a = enemyArt(k, v), im = a.idle[(t >> 4) + i & 1] || a.idle[0], sip = i === 2 && t > 136 && t < 205, j = t > 228 && t < 361 ? Math.round(Math.abs(Math.sin(t * .22 + i)) * -5) : 0; c.save(); c.translate(x, F - 2 + j); c.scale(d * 1.7, 1.7); if (sip) c.rotate(-.2); c.translate(-a.ax, -a.ay); c.drawImage(lit ? im : black(im), 0, 0);
        if (!lit) { c.fillStyle = '#ffffff'; const w = (t + i * 40) % 90 < 6 || sip ? 1 : 4; c.fillRect(43, 33 + (4 - w) / 2, 4, w); c.fillRect(50, 33 + (4 - w) / 2, 3, w); if (w > 1) { c.fillStyle = '#120a1c'; c.fillRect(45, 34, 2, 2); c.fillRect(51, 34, 2, 2); } }
        if (sip) jar(57, 36, -2.1); else jar(k === 'gop' ? 58 : 62, 45, 0); c.restore(); });
      const y = F - up * (HT - 12); c.fillStyle = '#8a4a3a'; c.fillRect(X, F - HT, WD, y - F + HT); c.fillStyle = '#6a3428'; for (let r = y - 12; r > F - HT; r -= 14) c.fillRect(X, r, WD, 2); c.fillStyle = INK; c.fillRect(X, y - 4, WD, 4); if (y > F - 60) { c.fillStyle = '#ffd84a'; c.fillRect(X + 62, y - 70, 90, 16); text(c, 'ГАРАЖ', X + 107, y - 66, '#2a1c30', { align: 'center' }); } c.restore();
      c.globalAlpha = .35 * up; c.fillStyle = '#ffe6a8'; c.beginPath(); c.moveTo(X, F + 3); c.lineTo(X + WD, F + 3); c.lineTo(X + WD + 20, VH); c.lineTo(X - 150, VH); c.fill(); c.globalAlpha = 1;
      shade(120, F + 26, 26); nikG(120, F + 26, 1, t < 60 ? 10 : t < 361 ? t > 205 && t < 225 ? 10 : t % 100 < 8 ? 1 : 2 : t < 462 ? 12 + (t >> 4 & 1) * 2 : 10, 2.6); for (const g of [146, 176]) if (t >= g && t < g + 26) text(c, 'ГЛЫК', 440, F - 108 - (t - g) * .4, '#ffe08a', { align: 'center', scale: 1.5, line: INK }); if (t > 225 && t < 355) balloon(322, F - HT - 34, 'О, хозяин! Будь как дома!'); if (t >= 367) balloon(120, F - 128, 'Это МОИ бутылки!');
      if (t > 578) { c.globalAlpha = (t - 578) / 12; c.fillStyle = '#ffffff'; c.fillRect(-10, -10, VW + 20, VH + 20); c.globalAlpha = 1; }
    },
    open() { // титры под музыку: карточка на героя, шесть тактов на забег, девять на название
      const t = S.t, q = S.run ? t - RUN : S.q;
      if (!S.run) { const b = S.b, [k, A, B, name, sub, ACT] = CASTS[b], d = b & 1 ? -1 : 1, bt = Math.max(0, Sound.beat() - S.b0), pose = ACT[Math.floor(bt) & 7], kin = 1 - clamp(q / 9, 0, 1), kout = S.go ? clamp(1 - (S.go - 1) / Math.min(9, S.g0), 0, 1) : 0, sl = (kin * -1 + kout) * d * 520; c.fillStyle = B; c.fillRect(0, 0, VW, VH); c.fillStyle = A; for (let i = -2; i < 9; i++) { const x = i * 84 + (q * 2.2 * d) % 84; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 42, 0); c.lineTo(x - 28, VH); c.lineTo(x - 70, VH); c.fill(); }
        const px = (d > 0 ? 126 : 354) + sl, z = 1 + Math.max(0, 1 - bt % 1 * 2.8) * .03; c.save(); c.translate(Math.round(px), 262); c.scale(z, z); if (k === 'nik') nikG(0, 0, 1, pose, 4.6); else drawFriend(k, pose, 0, 0, d, 1.25); c.restore();
        const ty = 88, tx = (d > 0 ? 356 : 124) - sl * .8, w = Math.min(230, Math.max(150, tr(name).length * 16 + 24)); c.fillStyle = INK; c.fillRect(Math.round(tx - w / 2 - 3), ty - 7, w + 6, 34); c.fillStyle = '#ffd84a'; c.fillRect(Math.round(tx - w / 2), ty - 4, w, 28); text(c, name, tx, ty + 2, '#2a1c30', { align: 'center', scale: tr(name).length * 16 > 224 ? 1.5 : 2 }); if (q > 16) { const { sc, ls } = fitSub(tr(sub)); ls.forEach((l, i) => text(c, l, tx, ty + 44 + i * Math.round(sc * 12), '#ffffff', { align: 'center', scale: sc, line: INK })); }
        if (q > 16) for (let i = 0; i < CASTS.length; i++) { const x = tx + (i - 2) * 14; c.fillStyle = INK; ell(x, 226, 6, 6); c.fillStyle = i === b ? '#ffd84a' : i < b ? '#ffffff' : A; ell(x, 226, 4, 4); } // который из пяти
        if (q > 60 && !S.go) { c.globalAlpha = Math.min(1, (q - 60) / 20) * (.8 + Math.sin(q * .08) * .2); text(c, TOUCH ? 'Коснись: дальше' : hintKeys('{ok}: дальше'), tx, 242, '#fff4dc', { align: 'center', scale: 1.5, line: INK }); c.globalAlpha = 1; }
      } else if (t < LOGO) { // забег: Никита с рюкзаком, за ним все
        c.fillStyle = '#3a1a5a'; c.fillRect(0, 0, VW, VH); for (let i = 0; i < 14; i++) { const y = 20 + i * 18, x = 520 - (q * (9 + i % 4 * 3) + i * 97) % 640; c.fillStyle = i & 1 ? '#e8417a' : '#ffb02a'; c.fillRect(x, y, 90, 3); } c.fillStyle = '#241038'; c.fillRect(0, 226, VW, 44);
        const mid = BAR * 3, late = q > mid, x0 = late ? 330 + Math.min(70, (q - mid) * .8) : 330 - Math.sin(q / mid * Math.PI) * 24, up = late ? Math.min(14, (q - mid) * .2) : 0; [['ilia', 210], ['kir', 158], ['ivan', 106], ['vadim', 52]].forEach(([k, x], i) => drawFriend(k, k === 'vadim' && q > mid + 12 && q < mid + 130 ? 3 : 4 + ((q >> 2) + i & 3), x + up + Math.sin(q * .08 + i) * 6, 240 - Math.abs(Math.sin(q * .25 + i)) * 6, 1, .72)); nikG(x0, 246, 1, 4 + (q >> 2 & 3), 2.9); if (q > 20 && !late) yell(x0 - 20, 52, 'ЗА МНОООООЙ!', x0 + 6, 104, q - 20); if (q > mid + 12) yell(140, 52, 'ДА СИСТЕМС ВПЕРЁД!', 62 + up, 112, q - mid - 12); // Вадим кричит в ладони, потом бежит со всеми
        if (t >= HUSH) { c.globalAlpha = clamp((t - HUSH + 2) / 8, 0, 1); c.fillStyle = '#120a1c'; c.fillRect(-10, -10, VW + 20, VH + 20); c.globalAlpha = 1; } // вдох: музыка замолчала, экран погас
      } else { // название
        const u = t - LOGO; c.fillStyle = '#e8417a'; c.fillRect(0, 0, VW, VH); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + u * .012; c.fillStyle = i & 1 ? '#ffb02a' : '#e8417a'; c.beginPath(); c.moveTo(240, 150); c.lineTo(240 + Math.cos(a) * 460, 150 + Math.sin(a) * 460); c.lineTo(240 + Math.cos(a + .53) * 460, 150 + Math.sin(a + .53) * 460); c.fill(); }
        const hop = i => -Math.abs(Math.sin((u + i * 7) * Math.PI / HALF)) * 7, rise = 1 - clamp((u - SUB) / 14, 0, 1); [['kir', 58, .74], ['vadim', 140, .74], ['ivan', 344, .74], ['ilia', 426, .74]].forEach(([k, x, s], i) => drawFriend(k, u > BAR * 3 ? [[2, 30], [2, 3], [12, 13], [3, 13]][i][Math.floor(u / HALF) & 1] : u > SUB + 15 ? [2, 13, 2, 3][(u >> 4) + i & 3] : 0, x, 258 + rise * 190 + hop(i), x < 240 ? 1 : -1, s)); actor('nik', 240, 264 + (u > SUB ? hop(9) : 0), 1, frame, 'dance', 2.7);
        if (u > SUB + HALF) for (let i = 0; i < 40; i++) { const v = u - SUB - HALF - i * 3; if (v < 0) continue; c.fillStyle = ['#ffe08a', '#8fd0ff', '#ffffff', '#a8e85c'][i & 3]; c.fillRect((i * 73) % 480 + Math.sin(v * .06 + i) * 10, (v * (1.4 + i % 3 * .3)) % 290 - 10, 5, v + i * 4 & 8 ? 5 : 2); }
        const k = 1 - clamp(u / 7, 0, 1); text(c, 'НИКИТА 2', 240, 24, '#ffd84a', { align: 'center', scale: 6 + k * 6, line: INK }); if (u >= SUB) text(c, 'ПРОБКОВЫЙ СБОР', 240, 84, '#ffffff', { align: 'center', scale: 3, line: INK }); if (u < 5 || u >= SUB && u < SUB + 4) { c.globalAlpha = .7; c.fillStyle = '#ffffff'; c.fillRect(-10, -10, VW + 20, VH + 20); c.globalAlpha = 1; }
      }
    },
    chapter() { // чёрная карточка: игра началась, вот цель
      const t = S.t; c.fillStyle = '#120a1c'; c.fillRect(-10, -10, VW + 20, VH + 20); text(c, 'ГЛАВА ПЕРВАЯ', 240, 62, '#c8b8d8', { align: 'center', scale: 2 }); if (t >= 40) text(c, 'ГАРАЖ', 240, 92, '#ffd84a', { align: 'center', scale: 6, line: '#5a2a34' });
      if (t > 88) { const s = tr('Цель: сорок бутылок и потусить'); text(c, s.slice(0, Math.floor((t - 88) / 1.7)), 240 - Type.width(c, s, 1.6) / 2, 166, '#fff4dc', { scale: 1.6 }); } if (t > 160 && t & 16) text(c, hintKeys('{ok}: начать'), 240, 220, '#a8e85c', { align: 'center' });
    },
  };
  const finish = () => { if (S.done) return; S.done = true; if (save2.done.garage) goto(City); else playNode(CHAPTERS[0].nodes[0], 1, 0); };
  return {
    id: 'intro', music: 'e_party',
    enter() { for (const b of ['roof', 'garage']) if (drawBg.warm) drawBg.warm(b); Boss.twin.props(); S = { i: -1, t: 0, cast: CREW.map(([k, x, z, s, f], i) => ({ k, x, z, s, f, m: 'dance', t: i * 17 })), title: '', card: '', bub: null, shake: 0, done: false }; this.next(); },
    next() { const q = SCRIPT[++S.i]; S.t = 0; S.said = false; S.shake = 0; S.by = ''; if (q.on) q.on(); if (q.mus) q.mus(0); if (q.say) say(q.say); },
    update() {
      if (S.done) return; if (hit.esc) return finish(); S.t++; S.shake = Math.max(0, S.shake - .4);
      const q = SCRIPT[S.i]; if (q.place === 'open') { S.t--; if (S.run) film(q); else { S.t = 1; cards(); } return; } if (q.tick) q.tick(S.t); if (q.mus) q.mus(S.t); if (S.t >= q.n || S.t > 30 && !q.say && anyOk()) { if (S.i + 1 < SCRIPT.length) this.next(); else finish(); }
    },
    tap() { hit.ok = 1; },
    draw() {
      const p = SCRIPT[S.i].place, by = SCRIPT[S.i].by, bi = by && talk.length ? by.length - talk.length : -1; if (bi >= 0) { const [sec, w = 0] = [].concat(by[bi]), m = (talk[0].t || 0) < w ? 'mute' : sec; if (m !== S.by) roof(S.by = m, 'cut'); } c.save(); if (S.shake > 0) c.translate(Math.round(Math.sin(frame * 2.3) * S.shake), Math.round(Math.cos(frame * 2.9) * S.shake * .6)); PLACE[p](); c.restore(); if (SCRIPT[S.i].mus) Sound.follow(S.t);
      if (S.title) { c.fillStyle = INK; c.fillRect(0, 20, Math.round(480 * clamp(S.t / 12, 0, 1)), 24); if (S.t > 12) text(c, S.title, 240, 28, '#ffd84a', { align: 'center' }); }
      if (p !== 'chapter' && !(p === 'open' && S.t >= LOGO) && !talk.length) text(c, p === 'open' ? hintKeys('{esc}: пропустить') : TOUCH ? 'Коснись: дальше' : hintKeys('{ok}: дальше   {esc}: пропустить'), 474, 4, '#e8dcf0', { align: 'right', shadow: INK });
    },
    state() { return S ? { i: S.i, n: SCRIPT.length, done: S.done, card: SCRIPT[S.i].place === 'open' && !S.run ? S.b : -1, logo: S.run ? S.t - LOGO : null } : {}; }, SCRIPT, jump(i) { talk.length = 0; S.i = i - 1; S.bub = null; S.title = ''; this.next(); },
  };
})();
WHO.bum = [L0('Мужик с района|Neighbourhood Guy|Un tío del barrio'), '#7a5a3a']; PORTRAIT.bum = (x, y) => { const a = enemyArt('bum', 0), im = a.idle[0]; c.save(); c.beginPath(); c.rect(x, y, 48, 48); c.clip(); c.drawImage(im, x + 24 - a.ax * 1.6, y - 30, im.width * 1.6, im.height * 1.6); c.restore(); };
addTR(`ВЕЧЕРИНКА. НЕДЕЛЯ ТРЕТЬЯ|THE PARTY. WEEK THREE|LA FIESTA. SEMANA TRES
Ну, на ход ноги!|Right, one for the road!|¡Venga, la del estribo!
Машите, машите.|Go on, wave.|Eso, saludad.
КРЫША|ROOF|AZOTEA
Ну и чавойто вы на меня уставились?|Whaaat are you all gawping at me for?|¿Peeero por qué me miráis todos así?
ГЛЫК|GLUG|GLUP
кап|drip|plop
ПУСТО!|EMPTY!|¡VACÍA!
ЭТАЖ|FLOOR|PISO
ЕЩЁ ВОСЕМНАДЦАТЬ ЭТАЖЕЙ СПУСТЯ|EIGHTEEN MORE FLOORS LATER|OTROS DIECIOCHO PISOS DESPUÉS
Больше никуда не пойду.|I'm not going anywhere again.|No pienso ir a ningún sitio más.
А кто там разговаривает?!|Who's that talking in there?!|¿¡Quién está hablando ahí!?
Ооооох, моё колено!|Ooooow, my knee!|¡Aaaay, mi rodilla!
Оооох, и спину тоже прихватило!|Oooow, now my back's gone too!|¡Aaay, y ahora la espalda también!
Лифт не работает.|The lift's not working.|El ascensor no funciona.
А я почему должен?!|So why am I?!|¿¡Y yo por qué!?
Чёрт! Гитару забыл!|Damn! Forgot the guitar!|¡Ostras! ¡La guitarra!
Нееееет! Без неё нельзя!|Nooooo! Not without my guitar!|¡Nooooo! ¡Sin ella no voy!
НЕ РАБОТАЕТ|NO LIFT|NO FUNCIONA
ГАРАЖ|GARAGE|GARAJE
О, хозяин! Будь как дома!|Oh, the owner! Make yourself at home!|¡Anda, el dueño! ¡Como en tu casa!
Это МОИ бутылки!|Those are MY bottles!|¡Son MIS botellas!
Главный герой. Охает, а иногда чавокает|The main hero. Groans, and sometimes goes "Whaaat"|El protagonista. Gime y a veces suelta un «¿Quéééé?»
Ждёт вас с заимочкой|Waiting for you with a lunchkin|Le espera con una manduquita
Пока не решил, будет он в этой игре или не будет|Hasn't decided yet if he's in this game or not|Aún no ha decidido si sale en este juego o no
Считает строчки кода|Counts lines of code|Cuenta líneas de código
Всех заколебёт своей Барселоной|Will drive everyone nuts with his Barcelona|Volverá locos a todos con su Barcelona
НИКИТА|NIKITA|NIKITA
ДЯДЯ ВАДИМ|UNCLE VADIM|TÍO VADIM
ИВАН-НЕ-ИВАН|IVAN-NOT-IVAN|IVÁN-NO-IVÁN
КИРЮШКА|KIRYUSHKA|KIRYUSHKA
ИЛЮША|ILYUSHA|ILIUSHA
ЗА МНОООООЙ!|FOLLOW MEEEEE!|¡SEGUIDMEEEEE!
ДА СИСТЕМС ВПЕРЁД!|DA SYSTEMS, CHARGE!|¡DA SYSTEMS, AL ATAQUE!
ГЛАВА ПЕРВАЯ|CHAPTER ONE|CAPÍTULO UNO
Цель: сорок бутылок и потусить|Goal: forty bottles and a party|Meta: cuarenta botellas y de fiesta
{ok}: начать|{ok}: start|{ok}: empezar
Коснись: дальше|Tap: next|Toca: seguir
{esc}: пропустить|{esc}: skip|{esc}: saltar
{ok}: дальше   {esc}: пропустить|{ok}: next   {esc}: skip|{ok}: seguir   {esc}: saltar
ПОЧИНИМ ВЧЕРА|FIXED BY YESTERDAY|LISTO PARA AYER
ПРОДАМ КОЛЕНО|KNEE FOR SALE|VENDO RODILLA`);
