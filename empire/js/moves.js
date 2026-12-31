// Семь приёмов Никиты на одной кнопке {a}. Что сделать, решает игра по ситуации, а КАК ЧАСТО — распорядитель ниже.
// Крючки: brawl.js — startMv (стиль серии), stepHero (pick, run, turn, fin), heroFrame2, drawHeroFrame, drawHero2, update (step, owns); enemies.js — drawFoe (drawPup).
//   h.skin — стиль серии p1/p2/p3: 'dance' или 'flick' (имена ударов прежние, поэтому шатание, цепочка и правила боссов работают как были)
//   h.ms — идущий приём { k, first, … }, h.mv при этом 'show'; h.lazy — «Не глядя»: сколько тиков уже дерётся с бутылкой
//   e.pup — врага ведёт приём (сидят, едут, знакомят): { h, s }. Приём оборвался — враг сам освобождается
const Moves = (() => {
  // ================= РАСПОРЯДИТЕЛЬ: все числа частоты здесь =================
  // Подходящая ситуация даёт не приём, а шанс. Не выпало — шанс растёт на grow, выпало — снова chance. Время в секундах драки (пока на экране враги).
  const GAP = 6, // пауза между любыми двумя приёмами
    LATE = 8, LATE_K = .15, // столько тишины — и шанс каждую секунду прибавляет ещё LATE_K: пустых полос нет
    NEAR = 2, // танец и приём не идут вплотную друг за другом
    ONE = .6, // одна ситуация — один бросок кубика, даже если по кнопке колотят
    RULE = {
      //       с какого уровня   своя пауза  шанс  прибавка  общая пауза, если не GAP
      dance: { at: 'yard',   own: 5,  chance: .25, grow: .25, gap: 0 }, // считается отдельно: это те же три удара
      back:  { at: 'bar',    own: 20, chance: .5,  grow: .25 },
      sit:   { at: 'market', own: 22, chance: .5,  grow: .25 },
      ride:  { at: 'office', own: 20, chance: .8,  grow: .2, gap: 3 },   // случай редкий, поэтому почти всегда
      intro: { at: 'cowork', own: 22, chance: .45, grow: .25 },
      shoe:  { at: 'torg',   own: 22, chance: .5,  grow: .25 },
      flick: { at: 'calle',  own: 110, chance: 1,  grow: 0, gap: 0 },    // заслужен серией из десяти ударов
    }, ORDER = Object.keys(RULE), STREAK = 10;
  const NAME = { dance: 'ТАНЦПОЛ', back: 'РЮКЗАКОМ НАЗАД', sit: 'ПРИСЯДУ', ride: 'ГРУЗЧИК, ПОЕХАЛИ!', intro: 'ЗНАКОМЬТЕСЬ!', shoe: 'ЛЕНЬ ИДТИ', flick: 'НЕ ГЛЯДЯ' };
  let D; const reset = () => { D = { clock: 0, any: -1e4, k: '', at: {}, miss: {}, roll: {}, n: {}, ph: {}, log: [] }; }; reset();
  const tips = () => { const s = save2.stat; if (!s.tips || typeof s.tips !== 'object') s.tips = {}; return s.tips; };
  // Открыт, когда дошли до его уровня; дальше навсегда
  function open(k) { if (save2.end) return true; const id = RULE[k].at, c = CHAPTERS.findIndex(C => C.nodes.some(n => n.id === id)), i = CHAPTERS[c].nodes.findIndex(n => n.id === id); return save2.ch > c + 1 || save2.ch === c + 1 && (!i || !!save2.done[CHAPTERS[c].nodes[i - 1].id]); }
  const newest = () => ORDER.filter(open).pop(), seen = k => !!tips()['mv_' + k];
  function chance(k) { const R = RULE[k]; return R.chance + R.grow * (D.miss[k] || 0) + (R.gap === 0 ? 0 : Math.max(0, (D.clock - Math.max(0, D.any)) / 60 - LATE) * LATE_K); }
  // l — что подходит прямо сейчас. Вернёт имя приёма или ''
  function ask(l) {
    const since = k => D.clock - (D.at[k] === undefined ? -1e4 : D.at[k]), gap = k => RULE[k].gap === undefined ? GAP : RULE[k].gap; l = l.filter(open);
    const nw = l.filter(k => !seen(k)).reverse().find(k => RULE[k].gap === 0 || D.clock - D.any > (k === newest() ? NEAR : gap(k)) * 60); if (nw) return nw; // ещё не показанный: при первом же случае, новинка главы раньше всех
    l = l.filter(k => since(k) >= RULE[k].own * 60 && D.clock - D.any >= (k === 'dance' ? NEAR : gap(k)) * 60 && (k === 'dance' || k === 'flick' || since('dance') >= NEAR * 60)); if (l.length > 1) l = l.filter(k => k !== D.k); l.sort((a, b) => since(b) - since(a)); // давно не показанный первым
    for (const k of l) { if (D.clock - (D.roll[k] === undefined ? -1e4 : D.roll[k]) < ONE * 60) continue; D.roll[k] = D.clock; if (rng() < chance(k)) return k; D.miss[k] = (D.miss[k] || 0) + 1; } return '';
  }
  // Приёмы сбивают с ног и дают передышку, поэтому с каждым открытым враги чуть крепче и бьют чаще: иначе драка становится легче
  const HP_K = .02, CD_K = .045, DMG_K = .03, sore = () => 1 + DMG_K * ORDER.filter(open).length, tough = () => 1 + HP_K * ORDER.filter(open).length, haste = () => 1 - CD_K * ORDER.filter(open).length;
  function took(k) { const first = !seen(k); D.at[k] = D.clock; D.miss[k] = 0; D.n[k] = (D.n[k] || 0) + 1; D.log.push([k, D.clock, W.stage.id]); if (RULE[k].gap !== 0) { D.any = D.clock; D.k = k; } if (!seen(k)) tips()['mv_' + k] = 1; if (first) banner(NAME[k], 100, '#8affb0'); return first; }

  // ================= РЕПЛИКИ =================
  const SAY = {
    dance: [L0('Диджей, погромче!|DJ, turn it up!|¡DJ, más volumen!'), L0('Колено, терпи!|Hang in there, knee!|¡Aguanta, rodilla!'), L0('Медляк не предлагать!|No slow songs, please!|¡Lentas no, por favor!'), L0('Это мой трек!|That\'s my track!|¡Este es mi tema!')],
    back: [L0('Поворачиваться лень|Too lazy to turn around|Qué pereza girarme'), L0('Кто сзади? Неважно|Who\'s behind me? Whatever|¿Quién hay detrás? Da igual'), L0('Осторожно, задний ход!|Careful, backing up!|¡Cuidado, marcha atrás!'), L0('Спине и так больно!|My back hurts as it is!|¡Ya me duele la espalda!')],
    whole: [L0('Целые!|Not a scratch!|¡Enteras!'), L0('Все на месте!|All here!|¡Están todas!'), L0('Фух. Пронесло|Phew. Lucky|Uf. Por poco'), L0('Одна треснула… А, нет!|One\'s cracked... Oh, no!|Una rajada... ¡Ah, no!')],
    sit: [L0('Ох, колено…|Ooh, my knee...|Ay, mi rodilla...'), L0('Я на минутку|Just for a minute|Un minutito solo'), L0('Спина просит перерыв|My back wants a break|Mi espalda pide un descanso'), L0('Кто ж так падает? Удобно!|Comfy way to fall!|¡Qué caída más cómoda!')],
    seat: [L0('Место занято?|Is this seat taken?|¿Está ocupado?'), L0('А мне можно?|Can I sit too?|¿Y yo puedo?'), L0('Я следующий!|I\'m next!|¡Yo voy después!'), L0('Встаньте с коллеги!|Get off my colleague!|¡Levántese de mi colega!')],
    lift: [L0('Не поднять…|Too heavy...|No puedo con él...')],
    ride: [L0('Тогда вези!|Then give me a ride!|¡Pues llévame tú!'), L0('До метро, пожалуйста!|To the station, please!|¡Al metro, por favor!'), L0('Поехали, я устал!|Drive on, I\'m tired!|¡Arranca, estoy cansado!'), L0('И без разговоров!|And no chatting!|¡Y sin charla!')],
    paid: [L0('Сдачи не надо!|Keep the change!|¡Quédese el cambio!'), L0('Пять звёзд!|Five stars!|¡Cinco estrellas!'), L0('Укачало…|I feel carsick...|Me he mareado...'), L0('Здесь остановите!|Stop right here!|¡Pare aquí!')],
    intro: [L0('Вы знакомы?|Have you two met?|¿Se conocen?'), L0('Сейчас познакомлю!|Let me introduce you!|¡Les presento!'), L0('Вам есть о чём поговорить!|You two should talk!|¡Tienen mucho en común!'), L0('Поближе, не стесняемся!|Closer, don\'t be shy!|¡Más cerca, sin vergüenza!')],
    met: [L0('Ну вот!|There you go!|¡Ya está!'), L0('Дружите!|Be friends!|¡Sean amigos!'), L0('Общий язык найден|They really clicked|Han congeniado'), L0('Обожаю знакомить!|I love introductions!|¡Me encanta presentar!')],
    far: [L0('Далеко…|So far...|Qué lejos...'), L0('Идти? Мне?|Walk? Me?|¿Andar? ¿Yo?'), L0('Отсюда достану|I can reach from here|Llego desde aquí'), L0('Колено против|My knee says no|Mi rodilla dice que no')],
    fits: [L0('Как раз!|Perfect fit!|¡Como un guante!'), L0('Сам пришёл!|It came back!|¡Ha vuelto solo!'), L0('Ещё тёплый|Still warm|Aún está calentito'), L0('И шнурки целы!|Laces intact!|¡Y con cordones!')],
    duck: [L0('Знаю я этот кроссовок!|I know that sneaker!|¡Conozco esa zapatilla!'), L0('Второй раз не выйдет!|Not twice!|¡Dos veces no!'), L0('Мимо! Опять мимо!|Missed! Missed again!|¡Ni me ha rozado!')],
    flick: [L0('Кто следующий?|Who\'s next?|¿Quién va ahora?'), L0('Разбудите, как закончим|Wake me when we\'re done|Despertadme al acabar'), L0('Я вас и так слышу|I can hear you anyway|Os oigo sin mirar'), L0('Не отвлекайте, я пью|Shh, I\'m drinking|Chis, estoy bebiendo')],
    spill: [L0('Пролил!|I spilled it!|¡La he derramado!'), L0('Она была полная!|It was full!|¡Estaba llena!'), L0('Ну кто так бьёт?!|Who hits like that?!|¿Quién pega así?!'), L0('Рубашка!|My shirt!|¡Mi camisa!')],
    dry: [L0('Кончилась…|All gone...|Se acabó...'), L0('Пусто. Ладно, смотрю|Empty. Fine, I\'ll look|Vacía. Vale, ya miro')],
  };
  const rd = s => Math.round(60 + 3.6 * tr(s).length); // секунда и 0,06 с на знак
  // Фразы идут по кругу, первая та, что на раскадровке. Вернёт, сколько кадров её читать
  function say(e, key) { const l = SAY[key], i = D.ph[key] = D.ph[key] === undefined ? 0 : (D.ph[key] + 1) % l.length, n = rd(l[i]); sayUp(e, l[i], n); return n; }
  const some = p => rng() < p;

  // ================= КАДРЫ =================
  const F = Object.fromEntries(MOVES_NAMES.map((n, i) => [n, 200 + i])), IM = { a: null, b: null }, cache = {};
  { const ld = (k, src) => { const q = new Image(); q.onload = () => { IM[k] = q; }; q.src = src; }; ld('a', MOVES_PNG); ld('b', MOVES_NOBAG_PNG); }
  function sheet(suit) {
    if (suit === 'nobag') return IM.b || IM.a; const sw = LOOKS.suit[suit]; if (!sw || !Object.keys(sw).length) return IM.a; if (cache[suit]) return cache[suit]; const k = mkCanvas(IM.a.width, IM.a.height), x = k.getContext('2d'); x.drawImage(IM.a, 0, 0);
    const d = x.getImageData(0, 0, k.width, k.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const q = sw[(a[i] << 16 | a[i + 1] << 8 | a[i + 2]).toString(16).padStart(6, '0')]; if (q !== undefined) { a[i] = q >> 16; a[i + 1] = q >> 8 & 255; a[i + 2] = q & 255; } } x.putImageData(d, 0, 0); return cache[suit] = k;
  }
  const cell = (f, suit) => { if (!IM.a) return false; const n = f - 200; c.drawImage(sheet(suit), n % 8 * 96, (n >> 3) * 80, 96, 80, -44, -78, 96, 80); return true; };
  const at = (l, t) => { let f = l[0][1]; for (const [a, q] of l) if (t >= a) f = q; return F[f]; };
  // Стили серии: замах, удар, возврат
  const SKIN = {
    dance: { p1: [[0, 'hip0'], [3, 'hip'], [9, 'hip1'], [13, 'hip0']], p2: [[0, 'elbow0'], [3, 'elbow'], [10, 'hip1']], p3: [[0, 'disco0'], [4, 'disco'], [11, 'disco1'], [15, 'disco']] },
    flick: { p1: [[0, 'flick1'], [3, 'flick'], [8, 'flick0']], p2: [[0, 'flick0'], [2, 'palm'], [9, 'flick0']], p3: [[0, 'flick1'], [3, 'heel'], [11, 'flick0']] },
  };
  const MVS = {
    dance: { p1: MV.p1, p2: MV.p2, p3: { ...MV.p3, box: [-42, 38], around: true } }, // пальцем в потолок: достаёт и того, кто сзади
    flick: { p1: { ...MV.p1, d: 11, a: [3, 5] }, p2: { ...MV.p2, d: 11, a: [3, 5] }, p3: { ...MV.p3, d: 14, a: [4, 6] } }, // быстрее, не сильнее
  };
  MV.show = { d: 1e9, a: [5, 5], fr: [[0, 0]] };
  const style = h => h.st === 'mv' && h.skin && SKIN[h.skin][h.mv] ? h.skin : '';
  const mv = h => { const s = style(h); return s ? MVS[s][h.mv] : MV[h.mv]; };
  function frame(h) {
    if (!IM.a) return 0; if (h.st === 'mv' && h.mv === 'show' && h.ms) return h.ms.f || 0; const s = style(h); if (s) return at(SKIN[s][h.mv], h.t); if (h.spill > 0 && (h.st === 'hurt' || h.st === 'walk' && !h.vx)) return F.spill;
    if (h.lazy && h.st === 'walk' && !h.hold && !h.carry && Math.abs(h.vx) + Math.abs(h.vz) <= .5) return F[h.lazy % 90 > 62 ? 'palm' : 'flick0']; return 0;
  }
  // Бутылка в руке: середина от подошв и поворот
  const HAND = { flick0: [-16, -31, 8], flick1: [-12, -32, 8], flick: [-10, -32, 8], palm: [9, -33, -118], heel: [5, -34, -118], spill: [-7, -40, -70], check: [24, -14, 6], checkok: [17, -37, 14] };
  function props(h, x, y, f) { const n = MOVES_NAMES[f - 200], p = HAND[n]; if (!p) return; const im = propImg('bottle'), bob = n === 'check' ? Math.round(Math.max(0, 6 - (h.ms ? h.ms.u || 0 : 0) * .6)) : 0; c.save(); c.translate(x + p[0] * h.face, y + p[1] + bob); c.scale(h.face, 1); c.rotate(p[2] * Math.PI / 180); const s = .8; c.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); c.restore(); }

  // ================= КОГДА =================
  const L = () => W.cam, bag = h => h.n > 0 || !W.flags.bag || W.flags.bag.on === 'hero', free = e => live(e) && !e.boss && !e.part && !e.fixed && !e.pup && !(W.trap && W.trap.used === e);
  const up = e => !['down', 'fall', 'getup', 'aim', 'ride', 'vanish', 'ko'].includes(e.st), swingy = e => ['wind', 'hit', 'ride', 'bogw', 'snap'].includes(e.st);
  const folk = e => free(e) && !!FOE[e.kind] && Grab.eyed(e), quiet = (h, r) => !W.ents.some(e => e.team === 'e' && live(e) && up(e) && !['dizzy', 'dance', 'grabbed'].includes(e.st) && Math.abs(e.x - h.x) < r && Math.abs(e.z - h.z) < 34) && !W.zones.some(z => z.team !== 'h' && z.dmg && Math.abs(z.x - h.x) < z.rx + 14);
  const can = h => !h.auto && !h.carry && !h.hold && !h.run && h.y <= 0 && live(h) && !W.les && !(W.opts.learn && !W.falls && W.ls < 5) && !W.boss && !W.bossId && !W.ended && !talk.length && !W.heroes.some(q => q !== h && q.ms);
  // Что подходит под нажатие. Замахнувшийся вплотную спереди важнее всего: обычный удар
  function fit(h, dx, dz) {
    const l = [], E = W.ents.filter(e => e.team === 'e' && live(e)), rel = e => (e.x - h.x) * h.face, c1 = {}, by = (a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x);
    if (E.some(e => swingy(e) && rel(e) > -4 && rel(e) < 62 && Math.abs(e.z - h.z) < 14)) return [l, c1];
    const big = E.filter(e => folk(e) && e.heavy && !e.rode && e.st === 'dizzy' && !e.y && Math.abs(e.x - h.x) < 46 && Math.abs(e.z - h.z) < 18).sort(by)[0]; if (big && E.some(e => e !== big && up(e))) { l.push('ride'); c1.ride = big; } if (h.chain && h.st !== 'walk') return [l, c1]; // посреди серии только верхом: она важнее
    const two = E.filter(e => folk(e) && Grab.can(e) && ['walk', 'hurt', 'dizzy'].includes(e.st) && !e.y && Math.abs(e.x - h.x) < 64 && Math.abs(e.z - h.z) < 22).sort(by).slice(0, 2); if (two.length === 2 && !h.chain && !two.some(e => e.st === 'dizzy' && dx)) { l.push('intro'); c1.intro = two; }
    const to = e => !dz && (!dx || (e.x - h.x) * dx > 0); // игрок уходит в другую сторону: не мешаем
    // Приём ещё ни разу не показан: ищем случай чуть дальше, чтобы новинка нашлась в своей главе
    const front = E.some(e => up(e) && rel(e) > -4 && rel(e) < 54 && Math.abs(e.z - h.z) < 18), rear = E.filter(e => free(e) && up(e) && !e.noStagger && rel(e) < -4 && rel(e) > (seen('back') ? -54 : -84) && Math.abs(e.z - h.z) < 16).sort(by)[0];
    if (rear && !front && (seen('back') ? !dx && !dz : !dx || dx * h.face > 0) && bag(h)) { l.push('back'); c1.back = rear; }
    if (h.chain) return [l, c1]; const under = W.items.some(i => !i.y && Math.abs(i.x - h.x) < 24 && Math.abs(i.z - h.z) < 12 && i.name !== 'coin'); if (under) return [l, c1]; // под ногами предмет: сначала он
    const lie = E.filter(e => folk(e) && e.st === 'down' && e.t < 30 && !e.y && Math.abs(e.x - h.x) < (seen('sit') ? 60 : 110) && Math.abs(e.z - h.z) < (seen('sit') ? 18 : 28) && to(e) && e.x > L() + 40 && e.x < L() + VW - 40).sort(by)[0]; if (lie && !E.some(e => e !== lie && up(e) && Math.abs(e.x - h.x) < (swingy(e) ? 96 : 34) && Math.abs(e.z - h.z) < 30)) { l.push('sit'); c1.sit = lie; }
    if (!E.some(e => Math.abs(e.x - h.x) < 84 && !['aim'].includes(e.st))) { const q = E.filter(e => folk(e) && ['walk', 'wind', 'hurt'].includes(e.st) && to(e) && !(e.inv > 0) && !e.y && Math.abs(e.x - h.x) < 280 && Math.abs(e.z - h.z) < 28 && e.x > L() + 16 && e.x < L() + VW - 16).sort((a, b) => (rel(b) > 0) - (rel(a) > 0) || by(a, b))[0]; if (q) { l.push('shoe'); c1.shoe = q; } }
    return [l, c1];
  }
  function pick(h, dx, dz) {
    if (!can(h)) return false; const [l, c1] = fit(h, dx, dz); if (!l.length) return false; const k = ask(l); if (!k) return false; const first = took(k); start(h, k, c1[k], first); return true;
  }
  const own = (h, e) => { e.pup = { h, s: h.ms }; e.tok = false; e.bub = null; e.vx = e.vz = e.vy = 0; };
  function start(h, k, e, first) {
    h.lazy = 0; startMv(h, 'show'); h.pull = 0; h.vx = h.vz = 0; h.hitAny = true; h.run = 0; h.chain = 0; h.chainT = 0; const S = h.ms = { k, first, u: 0, e, talk: first ? 3 : some(.75) ? 1 + (some(.5) ? 1 : 0) : 0 }; // talk: 1 — первая фраза, 2 — вторая, 3 — обе
    if (k === 'back') { own(h, e); S.w = first ? 22 : 7; if (S.talk & 1) S.read = say(h, 'back'); }
    if (k === 'sit') { own(h, e); h.face = Math.abs(e.x - h.x) > 12 ? Math.sign(e.x - h.x) : h.face; if (e.dying) e.t = Math.min(e.t, 12); S.w = first ? 34 : 18; if (S.talk & 1) say(h, 'sit'); }
    if (k === 'ride') { own(h, e); e.rode = 1; h.face = Math.sign(e.x - h.x) || h.face; S.w = e.tugged ? 6 : first ? 104 : 24; e.tugged = 1; if (!(S.w < 20) && (first || some(.3))) { say(h, 'lift'); S.w = 104; } }
    if (k === 'intro') { for (const q of e) own(h, q); e.sort((a, b) => a.x - b.x); S.w = first ? 78 : 22; if (S.talk & 1) say(h, 'intro'); Sound.sfx.pop(); }
    if (k === 'shoe') { h.face = Math.sign(e.x - h.x) || h.face; S.w = first ? 44 : 15; if (S.talk & 1) S.read = say(h, 'far'); }
  }
  function quit(h) { h.st = 'walk'; h.t = 0; h.ms = null; h.skin = null; h.pull = 0; }
  // Шуточную паузу прерывает любая кнопка. Дробь по {a}, начатая ещё до приёма, не в счёт, пока не показали главное (не дольше core тиков)
  function broke(h, H, K, core) {
    if (K.b || K.c) { h.buf = 0; return true; } if (h.t > 6 && (K.l || K.r || K.u || K.d) || h.t > core && (H.l || H.r || H.u || H.d)) return true;
    if (K.a) { if (h.t < core && W.t - (h.aP || -99) < 18) { h.buf = 0; return false; } return true; } return false;
  }

  // ================= ПРИЁМЫ =================
  const RUN = {
    // Рюкзаком назад: бьёт спиной, пугается за бутылки, проверяет
    back(h, S, H, K) {
      const t = h.t, w = S.w; h.vx = t > w + 4 ? h.vx * .8 : h.vx; if (t <= w + 5) h.inv = Math.max(h.inv, 1);
      if (t < w) { S.f = F[t < w - 4 ? 'back0' : 'back1']; const e = S.e; if (live(e) && e.pup) { e.st = 'walk'; e.t = 0; e.face = h.face; e.vx = clamp(h.x - h.face * 30 - e.x, -1.6, 1.6); e.vz = clamp(h.z - e.z, -1, 1); e.walk += Math.abs(e.vx); } return; } // подкрадывается на цыпочках
      if (t === w) { S.e.pup = null; h.vx = -h.face * 3.4; Sound.sfx.dash(); }
      if (t <= w + 5) { S.f = F.back; const f = h.face; h.face = -f; const got = strike(h, { box: [-4, 40], y: [0, 54], dz: 14, dmg: 12, kb: 4.6, up: 3, stop: 9, heavy: true, proj: 'push' }); h.face = f; if (h.st !== 'mv') return;
        if (got && !S.got) { S.got = 1; shout('ДЗЫНЬ!', h.x - f * 16, h.z, h.bub ? 88 : 62, 50); Sound.sfx.mvClink(); shake(5); for (const s of [0, 1]) fly('bottle', h.x - f * (10 + s * 7), h.z + 1, 40 + s * 5, -f * (.3 + s * .3), 2.6 + s * .5, 30); } return; }
      if (t < w + 13) { S.f = F.back; return; } if (!S.got) { quit(h); return; } // промах: никакой паузы
      if (t < w + 28) { S.f = F.back2; if (t > w + 18 && broke(h, H, K, w + 28)) quit(h); return; }
      if (!S.chk) { if (!quiet(h, 92)) { quit(h); return; } S.chk = 1; S.c0 = t; S.ok = S.first ? 104 : 66; if (S.read) S.ok = Math.max(S.ok, S.read - t + 6); }
      if (live(S.e) && S.e.st === 'down' && !S.e.pup) own(h, S.e); // сбитый лежит, пока Никита не пересчитает
      const u = S.u = t - S.c0; if (broke(h, H, K, S.c0 + 42) || !quiet(h, 64)) { if (u > 16 && u < S.ok && S.talk) say(h, 'whole'); quit(h); return; } // оторвали — буркнет на ходу h.vx = 0;
      if (u < 9) S.f = F.check0; else if (u < S.ok) { S.f = F[u % 40 < 26 ? 'check' : 'check1']; if (u === 14) { Sound.sfx.mvClink(1); fx(dots, h.x + h.face * 4, 66, h.z, S.ok - 18, { ms: S, h }); } }
      else { S.f = F.checkok; if (u === S.ok) { if (S.talk) say(h, 'whole'); Sound.sfx.pick(9); } if (u > S.ok + 46) quit(h); }
    },
    // Присяду: враг лежит, Никита отдыхает на нём
    sit(h, S, H, K) {
      const e = S.e, w = S.w, t = h.t; if (!live(e) && !e.dying || e.gone) { quit(h); return; } e.st = 'down'; h.vx = h.vz = 0; const D0 = S.first ? 128 : 62, u = S.u = t - w - 10;
      if (t > 4 && t < w + 10 + D0 && broke(h, H, K, w + 30)) { h.y = 0; quit(h); return; }
      if (t < w) { S.f = F.ache; h.x += clamp(e.x - h.face * 14 - h.x, -2.8, 2.8); h.z += clamp(e.z + .3 - h.z, -.8, .8); return; }
      if (u < 0) { S.f = F.sit0; h.x += (e.x + h.face * 3 - h.x) * .3; h.y = Math.sin((t - w) / 10 * Math.PI) * 9; h.vy = 0; return; }
      if (u === 0) { h.y = 0; Sound.sfx.mvSit(); puff(e.x, e.z, 0, 4); fx('ПФ!', e.x - h.face * 20, 22, e.z, 34, { txt: '#fff4dc' }); }
      if (u < D0) { S.f = F[u > 34 && u % 60 > 30 ? 'sit1' : 'sit']; if (u === 16) { heal(h, 5); W.fx[W.fx.length - 1].x -= h.face * 26; Sound.sfx.item(); } if (u === 26 || S.first && u === 34) guest(h, S); return; }
      const v = u - D0; if (v < 9) { S.f = F.stretch0; return; } S.f = F.stretch; if (v === 9) { Sound.sfx.mvKnee(); shout('ХРУСЬ', h.x, h.z, 62, 44); const g = S.g; if (g && live(g) && g.st === 'walk') { g.st = 'hurt'; g.t = 0; g.stun = 32; g.vx = (Math.sign(g.x - h.x) || 1) * 1.7; fx('!', g.x, g.ht + 14, g.z, 30, { txt: '#ffd84a' }); } }
      if (v > 26 || v > 12 && (K.a || K.b || K.c || H.l || H.r || H.u || H.d)) quit(h);
    },
    // Грузчик, поехали: не поднял — оседлал
    ride(h, S, H, K) {
      const e = S.e, t = h.t, w = S.w, top = e.ht - 29; if (!live(e) || !e.pup) { off(h); return; } h.inv = Math.max(h.inv, 2); e.inv = 2;
      if (t < w) { S.f = 110; S.hi = 24; e.st = 'dizzy'; e.t++; e.dizzy = e.t + 60; h.x += clamp(e.x - h.face * 26 - h.x, -2, 2); h.z += clamp(e.z + .3 - h.z, -1, 1); if (t % 22 === 12) { Sound.sfx.tick(); fx('drop', h.x - h.face * 4, 44, h.z + 1, 14, { vx: -h.face * 1.4, vy: 1 }); h.x += h.face * 2; } return; }
      S.hi = 0; const T = S.first ? 116 : 92, u = S.u = t - w - 12; if (u <= 0) {
        if (t === w) { S.hx = h.x; const n = s => W.ents.filter(q => q !== e && q.team === 'e' && live(q) && up(q) && (q.x - e.x) * s > 0).length; S.dir = n(1) === n(-1) ? (e.x < L() + VW / 2 ? 1 : -1) : n(1) > n(-1) ? 1 : -1; h.face = S.dir; e.face = S.dir; Sound.sfx.jump(); if (S.first || S.talk) say(h, 'ride'); }
        S.f = F.climb; const k = (t - w) / 12; e.st = 'walk'; e.vx = 0; h.x = S.hx + (e.x - S.dir * 13 - S.hx) * k; h.z = e.z + .3; h.y = top * k + Math.sin(k * Math.PI) * 10; h.vy = 0; return; }
      if (u < T) {
        const d = S.dir, sp = Math.min(3.5, 1 + u * .16); e.st = 'walk'; e.face = h.face = d; e.vx = d * sp; e.vz = ((H.d ? 1 : 0) - (H.u ? 1 : 0)) * 1.1; e.walk += sp * 1.5; h.x = e.x - d * 13; h.z = e.z + .3; h.y = top + (u >> 2 & 1); h.vx = e.vx; h.vz = e.vz; h.vy = 0; S.f = F[u % 34 > 20 ? 'ride1' : 'ride']; h.buf = 0;
        if (u % 9 === 1) Sound.sfx.mvTaxi(); if (u % 7 === 0) puff(e.x - d * 16, e.z, 0, 1); if (u % 16 === 8) shake(1.5);
        if ((e.x - L() - VW / 2) * d > VW / 2 - 40) { S.dir = -d; shake(4); Sound.sfx.clank(); }
        S.hit = S.hit || {}; for (const q of W.ents) if (q !== e && q.team === 'e' && live(q) && !q.y && up(q) && !(S.hit[q.id] > u) && Math.abs(q.x - e.x) < 24 + q.w * .5 && Math.abs(q.z - e.z) < 17 + (q.dz || 0)) { S.hit[q.id] = u + 40; if (hurt(q, { dmg: 11, src: h, dir: d, kb: 3.4, up: 4.4, stop: 4, heavy: true, type: 'body' })) { S.n = (S.n || 0) + 1; Sound.sfx.clank(); } if (h.st !== 'mv') return; }
        if (K.b) S.u0 = 1; if (!S.u0) return; }
      // приехали
      e.pup = null; e.inv = 0; e.armor = 0; hurt(e, { dmg: 12, src: h, dir: S.dir, kb: 2.4, up: 2.6, stop: 5, heavy: true, type: 'body' }); if (h.st !== 'mv') return; h.vy = 3.4; h.vx = -S.dir * 1.3; h.vz = 0; h.face = S.dir; S.k = 'paid'; h.t = 0; Sound.sfx.land(); Sound.sfx.slam(); shake(5);
    },
    paid(h, S, H, K) { S.f = F.ridebye; if (h.y > 0) { h.inv = Math.max(h.inv, 1); S.t0 = h.t; return; } const u = h.t - S.t0; if (u < 3) { h.vx = h.vz = 0; } if (u === 6 && (live(S.e) || S.e.dying)) { fly('coin', h.x + h.face * 24, h.z + .5, 18, clamp((S.e.x - h.x - h.face * 24) / 26, -2, 2), 2.6, 26); Sound.sfx.pick(8); if (S.first || S.talk & 2) say(h, 'paid'); } if (u > 40 || u > 6 && broke(h, H, K, 0)) quit(h); },
    // Знакомьтесь: обоих за шкирку и лбами
    intro(h, S, H, K) {
      const [a, b] = S.e, t = h.t, w = S.w; if (S.done) { S.f = F.present; h.vx = h.vz = 0; const u = h.t - S.done; if (u === 2 && (S.first || S.talk & 2)) say(h, 'met'); if (u > 34 || u > 3 && broke(h, H, K, 0)) quit(h); return; }
      if (![a, b].every(q => live(q) && q.pup)) { quit(h); return; } h.inv = Math.max(h.inv, 2); h.vx = h.vz = 0; for (const q of [a, b]) { q.inv = 2; q.st = 'grabbed'; q.vx = q.vz = q.vy = 0; q.z += (h.z - .2 - q.z) * .3; }
      const put = (r, y, k = .3) => { a.x += (h.x - r - a.x) * k; b.x += (h.x + r - b.x) * k; a.y = b.y = y; a.face = 1; b.face = -1; }; S.lo = L() + 44; h.x = clamp(h.x, S.lo, L() + VW - 44);
      if (t < w) { S.f = F.wide; S.pose = 'stand'; put(31, 0, .22); return; } const u = S.u = t - w;
      if (u < 7) { S.f = F.wide0; put(29, 0); if (u === 1) Sound.sfx.pop(); return; } if (u < 17) { S.f = F.lift; S.pose = 'hang'; S.hi = 34; // реплика поднимается над головами
        put(34, Math.min(15, (u - 6) * 2.2)); if (u === 8) Sound.sfx.throw(); return; }
      if (u < 21) { S.f = F.clap; S.pose = 'bump'; put(12, 15, .5); return; }
      if (u === 21) { put(12, 15, 1); shout('БУМ!', h.x, h.z, h.bub ? 124 : 88, 46); Sound.sfx.mvBonk(); shake(6); hitstop(9); fx('hit', h.x, 58, h.z + 1, 14, { big: true }); fx('star', h.x, 58, h.z + 1, 18); }
      if (u < 34) { S.f = F.clap; put(12, 15, 1); return; } if (u < 41) { S.f = F.present; S.pose = 'hang'; put(36, Math.max(0, 15 - (u - 33) * 3)); return; }
      const m = W.mods.dmg * (h.buff > 0 ? 2 : 1); for (const q of [a, b]) { q.pup = null; q.inv = 0; q.y = 0; q.st = 'hurt'; q.t = 0; hurt(q, { dmg: Math.min(6 * m, Math.max(1, q.hp - 1)) / m, src: h, dir: Math.sign(q.x - h.x) || 1, stop: 0, heavy: true, dizzy: [150, 130, 112][W.diff], type: 'body' }); if (live(q) && q.st === 'dizzy') { q.face = Math.sign(h.x - q.x) || 1; q.wob = 0; } } S.hi = 0; if (h.st === 'mv') S.done = h.t;
    },
    // Лень идти: кроссовок в лоб и обратно на ногу
    shoe(h, S, H, K) {
      const e = S.e, t = h.t, w = S.w; h.vx = h.vz = 0; if (t < w) { S.f = F.sigh; if (broke(h, H, K, w)) quit(h); return; } if (t < w + 6) { S.f = F.kick0; return; }
      if (t === w + 6) { if (!live(e)) { quit(h); return; } S.o = throwShoe(h, e); Sound.sfx.throw(); Sound.sfx.mvShoe(); } if (t < w + 20) { S.f = F.kick; if (t > w + 10 && broke(h, H, K, w + 20)) quit(h); return; }
      if (broke(h, H, K, w + 24)) { quit(h); return; } if (!S.o.back) { if (!S.on) { S.f = F[(t >> 3) & 1 ? 'hop' : 'hop1']; h.y = [0, 1, 2, 2, 1, 0, 0, 0][t & 7]; h.vy = 0; if ((t & 15) === 0) Sound.sfx.tick(); if (t > w + 130) quit(h); return; } } else if (!S.on) { S.on = t; h.y = 0; Sound.sfx.pop(); }
      S.f = F.shod; const u = t - S.on, r = Math.max(4, (S.read || 0) - S.on); if (u === r && S.talk & 2 && !S.o.duck) say(h, 'fits'); if (u > (S.first ? r + 40 : S.talk & 2 ? Math.min(r, 20) + 16 : 16)) quit(h);
    },
  };
  function off(h) { if (h.y > 0) { h.st = 'jump'; h.t = 0; h.vy = 1.5; h.ms = null; } else quit(h); }
  function run(h, H, K) { const S = h.ms; if (!S) { quit(h); return; } RUN[S.k](h, S, H, K); }

  // Кто-то из стоящих подходит спросить, занято ли
  function guest(h, S) { if (S.g) return; const g = W.ents.filter(e => folk(e) && !e.heavy && e.st === 'walk' && Math.abs(e.x - h.x) < 230 && e.x > L() + 10 && e.x < L() + VW - 10).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; if (!g) return; S.g = g; if (S.first || some(.7)) say(g, 'seat'); }
  const sitter = () => W.heroes.find(h => h.st === 'mv' && h.ms && h.ms.k === 'sit' && live(h));
  // Врага ведёт приём или он ждёт, пока Никита посидит. true — свой шаг враг не делает
  function owns(e) {
    if (e.team !== 'e') return false; const p = e.pup; if (p) { if (p.h.st === 'mv' && p.h.ms === p.s && !e.gone && (live(e) || e.dying)) return true; e.pup = null; if (e.y > 0) knock(e, -e.face, 1, 1); else if (!['down', 'dizzy', 'fall'].includes(e.st)) { e.st = 'hurt'; e.t = 0; e.stun = 14; } return false; }
    const h = !e.boss && !e.part && e.st === 'walk' && FOE[e.kind] && !W.boss && sitter(); if (!h || h.t < 6) return false; const g = h.ms.g === e, d = e.x - h.x; e.t++; if (e.inv > 0) e.inv--; e.tok = false; e.cd = Math.max(e.cd, 26); e.vz = 0; e.face = -Math.sign(d) || e.face; e.vx = g && Math.abs(d) > 62 ? -Math.sign(d) * Math.min(2, (Math.abs(d) - 60) * .1) : near(e.vx, 0, .2); e.walk += Math.abs(e.vx); return true;
  }

  // Кроссовок: туда по прямой, обратно дугой. Тот же враг второй раз пригибается
  const shoeArt = () => shoeArt.im = shoeArt.im || spr(15, 10, g => { g.r(0, 0, 15, 10, INK); g.r(1, 1, 7, 4, '#f4f4fa'); g.r(1, 5, 13, 2, '#f4f4fa'); g.r(3, 2, 3, 1, '#8f93ad'); g.r(8, 3, 3, 2, '#dfe2f0'); g.r(1, 7, 13, 2, '#8f93ad'); });
  function throwShoe(h, e) {
    const duck = !!e.shod; e.shod = 1; const o = { h, e, duck, ph: 0, x: h.x + h.face * 28, z: h.z, y: 20, t: 0, dir: h.face }; fx((x, y, k, f) => { if (o.back) return; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(o.dir, 1); c.rotate(Math.floor(f.t / 3) * Math.PI / 4); const im = shoeArt(); c.drawImage(im, -7, -5); c.restore(); }, o.x, o.y, o.z, 400); o.f = W.fx[W.fx.length - 1]; W.shoes = W.shoes || []; W.shoes.push(o); return o;
  }
  function stepShoe(o) {
    o.t++; const f = o.f, e = o.e; if (!o.ph) { const ty = (e.y || 0) + e.ht * .8, d = Math.abs(e.x - f.x), n = Math.max(1, d / 8.5); if (live(e)) { f.y += (ty - f.y) / n; f.z += (e.z - f.z) / n; } f.x += o.dir * 8.5; if (o.t % 3 === 0) fx('puff', f.x - o.dir * 10, f.y - 4, f.z - 1, 8);
      if (o.duck && live(e) && d < 60 && !(e.duck > W.t) && !['down', 'fall', 'grabbed'].includes(e.st)) { e.duck = W.t + 26; if (e.st === 'walk') { e.st = 'hurt'; e.t = 0; e.stun = 24; e.vx = 0; } } if (live(e) && (f.x - e.x) * o.dir > -e.w && !o.past) { if (o.duck || ['down', 'fall'].includes(e.st) || e.pup) { o.past = 1; if (o.duck && live(e)) { sayUp(e, SAY.duck[D.ph.duck = ((D.ph.duck === undefined ? -1 : D.ph.duck) + 1) % 3], 110); } }
        else { o.ph = 1; hurt(e, { dmg: 4, src: o.h, dir: o.dir, kb: 1.6, stun: 34, stop: 7, heavy: true, type: 'body' }); shout('ШЛЁП!', e.x, e.z, e.ht + 26, 46); Sound.sfx.mvSlap(); } } if (!o.ph && ((f.x - L() - VW / 2) * o.dir > VW / 2 - 6 || o.t > 60)) { o.ph = 1; Sound.sfx.land(); } if (o.ph) { o.t = 0; o.x0 = f.x; o.y0 = f.y; o.z0 = f.z; } return; }
    const k = Math.min(1, o.t / 30), h = o.h, tx = h.x + h.face * 27, ty = h.y + 17; f.x = o.x0 + (tx - o.x0) * k; f.z = o.z0 + (h.z + .5 - o.z0) * k; f.y = o.y0 + (ty - o.y0) * k + Math.sin(k * Math.PI) * 44; if (k >= 1) { o.back = 1; f.t = f.life; }
  }

  // ================= СТИЛЬ СЕРИИ =================
  const ahead = h => W.ents.some(e => e.team === 'e' && live(e) && up(e) && (e.x - h.x) * h.face > -6 && (e.x - h.x) * h.face < 44 && Math.abs(e.z - h.z) < 14);
  function onStart(h, name) { // зовёт startMv
    if (name !== 'show') h.ms = null; if (!['p1', 'p2', 'p3'].includes(name)) { h.skin = null; return; } if (h.auto) return;
    if (!h.lazy && W.combo >= STREAK && !W.les && !talk.length && ahead(h) && open('flick') && ask(['flick'])) { const first = took('flick'); h.lazy = 1; h.lazyN = 0; if (!first) shout('10 УДАРОВ', h.x, h.z, 74, 56, '#ff7ac0'); Sound.sfx.mvCork(); if (first || some(.7)) h.lazySay = 26; }
    if (h.lazy) { h.skin = 'flick'; return; }
    if (name === 'p1') { h.skin = null; if (!h.chain && !W.les && !(W.opts.learn && !W.falls && W.ls < 5) && ahead(h) && ask(['dance'])) { const first = took('dance'); h.skin = 'dance'; h.danceN = 0; if (first || some(.35)) say(h, 'dance'); if (first) hitstop(10); } }
    if (h.skin === 'dance') { const i = +name[1]; Sound.sfx.mvBeat(i); note(h, i & 1 ? 1 : -1); if (i !== 2) note(h, i & 1 ? -1 : 1); }
  }
  // Четвёртый удар выбирается сам: перед ним толпа — об пол, враг у стены — вверх, иначе с размаху. У боссов остаётся обычный: Илюша и двойник считают повторы
  function fin(h, H) {
    if (H.u) return 'upper'; if (H.d) return 'smash'; if (h.auto || !open('dance') || W.boss || W.bossId) return 'swing'; const l = W.ents.filter(e => e.team === 'e' && live(e) && !e.part && up(e) && (e.x - h.x) * h.face > -4 && (e.x - h.x) * h.face < 58 && Math.abs(e.z - h.z) < 22);
    if (l.length > 2) return 'smash'; return l.length && W.lock && (h.face > 0 ? L() + VW - 24 - h.x : h.x - L() - 24) < 62 ? 'upper' : 'swing';
  }
  // Приём не выпал, а враг за спиной и спереди пусто: просто разворачивается. {a} никогда не бьёт воздух, когда бить есть кого
  function turn(h, dx) { if (dx || h.chain || !live(h)) return; let b = null; for (const e of W.ents) if (e.team === 'e' && live(e) && up(e) && e.kind !== 'stall' && Math.abs(e.z - h.z) < 16) { const f = (e.x - h.x) * h.face; if (f > -4 && f < 60) return; if (f <= -4 && f > -46) b = e; } if (b) h.face = -h.face; }

  // ================= ШАГ И РИСОВАНИЕ =================
  // Новинка ещё не показана: случай чуть подстраиваем, чтобы она нашлась на своём уровне. Сбитый лежит дольше, свободный враг заходит за спину
  function lure() {
    const h = W.heroes.find(q => can(q) && q.st === 'walk'); if (!h) return;
    if (open('sit') && !seen('sit')) for (const e of W.ents) if (e.st === 'down' && e.team === 'e' && folk(e) && e.t >= 27 && e.t < 30 && (e.lure || 0) < 110 && Math.abs(e.x - h.x) < 130) { e.lure = (e.lure || 0) + 1; e.t = 26; }
    if (open('back') && !seen('back')) { const e = W.ents.find(q => q.team === 'e' && live(q) && folk(q) && q.st === 'walk' && !q.tok && !q.noStagger && !(FOE[q.kind].far) && (q.sneak || 0) < 300 && Math.abs(q.x - h.x) < 170); if (!e) return; e.sneak = (e.sneak || 0) + 1; const r = (e.x - h.x) * h.face, past = r < -20; if (!past && Math.abs(e.z - h.z) < 20) e.z = clamp(e.z + (e.z > h.z && h.z < 50 || h.z < 20 ? 1 : -1), 2, 68); else if (!past) e.x -= h.face * 1.3; else { e.z += clamp(h.z - e.z, -.9, .9); e.x += clamp(h.x - h.face * 32 - e.x, -1.2, 1.2); } }
  }
  function step() {
    if (foes().length && !talk.length) { D.clock++; lure(); } for (const h of W.heroes) {
      if (h.ms && !(h.st === 'mv' && h.mv === 'show')) h.ms = null; // приём оборвали
      if (h.spill > 0) h.spill--; if (!h.lazy) continue; h.lazy++; if (h.lazySay && --h.lazySay === 0) say(h, 'flick');
      if (!live(h) || ['hurt', 'fall', 'dizzy'].includes(h.st)) { h.lazy = 0; if (live(h)) { h.spill = 30; say(h, 'spill'); Sound.sfx.mvClink(1); for (let i = 0; i < 6; i++) fx('drop', h.x - h.face * 8, 42, h.z + 1, 18 + i * 2, { vx: (i - 2.5) * .7, vy: 1.6 - i * .5 }); } }
      else if (W.combo < 1 || h.hold || h.carry || h.ms || W.ended) h.lazy = 0; else if (h.lazy > 600) { h.lazy = 0; say(h, 'dry'); }
    }
    if (W.shoes) { for (const o of W.shoes) { if (!W.fx.includes(o.f)) o.back = 1; else stepShoe(o); } W.shoes = W.shoes.filter(o => !o.back); }
  }
  const key = (h, K) => { if (K.a) { h.aP = h.aT; h.aT = W.t; } };
  function shout(s, x, z, y, n, col = '#ffd84a') { fx((X, Y, k, f) => { const w = Type.width(c, tr(s), 2) / 2 + 4; text(c, s, clamp(X, w, VW - w), Math.max(74, Y - Math.min(8, f.t)), col, { align: 'center', scale: 2, line: INK }); }, x, y + DEPTH + 9, DEPTH + 9, n); W.fx[W.fx.length - 1].y += -z; }
  function dots(x, y, k, f) { if (f.h.ms !== f.ms) return; const n = 1 + Math.floor(f.t / 14) % 4; for (let i = 0; i < Math.min(3, n); i++) { c.fillStyle = INK; c.fillRect(Math.round(x) - 14 + i * 10, Math.round(y) - 1, 7, 7); c.fillStyle = '#fff4dc'; c.fillRect(Math.round(x) - 13 + i * 10, Math.round(y), 5, 5); } }
  function fly(name, x, z, y, vx, vy, n) { fx((X, Y, k, f) => { f.y += f.vy2; f.vy2 -= .2; const im = propImg(name, W.t >> 3 & 3); c.save(); c.translate(Math.round(X), Math.round(Y)); c.rotate(Math.floor(f.t / 4) * .8 * (vx < 0 ? -1 : 1)); c.drawImage(im, -im.width * .4, -im.height * .4, im.width * .8, im.height * .8); c.restore(); }, x, y, z, n, { vx, vy2: vy }); }
  function note(h, s) { fx((x, y, k) => { c.globalAlpha = Math.min(1, (1 - k) * 3); x = Math.round(x + Math.sin(k * 9) * 3); y = Math.round(y); for (const [o, col] of [[1, INK], [0, '#ff7ac0']]) { c.fillStyle = col; c.fillRect(x - o, y + 1 - o, 5 + 2 * o, 4 + 2 * o); c.fillRect(x + 4 - o, y - 9 - o, 2 + 2 * o, 11 + 2 * o); c.fillRect(x + 4 - o, y - 9 - o, 6 + 2 * o, 3 + 2 * o); } c.globalAlpha = 1; }, h.x + s * ri(24, 38), 58, h.z - 1, 44, { vx: s * .3, vy: .45 }); }
  // Кого держат за шкирку: стоит и озирается, висит, лбом в лоб
  function drawPup(e, x, y) {
    if (e.duck > W.t && !e.ducking) { e.ducking = 1; c.save(); c.translate(x, y); c.scale(1.06, .62); c.translate(-x, -y); e.draw(e, x, y); c.restore(); e.ducking = 0; return true; }
    const p = e.pup; if (!p || p.s.k !== 'intro') return false; const s = p.s, a = enemyArt(e.kind, e.variant), l = a[s.pose === 'stand' ? 'idle' : 'hurt'] || a.walk, im = l[(W.t >> 4) % l.length], r = s.pose === 'bump' ? .42 : s.pose === 'hang' ? Math.sin(W.t * .4) * .16 : 0; c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(r * e.face); c.scale(e.face, 1); c.drawImage(e.flash > 2 ? hitOf(im) : im, -a.ax, -a.ay); c.restore(); return true;
  }
  return { tough, haste, sore, RULE, ORDER, NAME, SAY, F, HAND, reset, open, newest, chance, ask, fit, can, pick, run, turn, fin, mv, onStart, frame, cell, props, step, owns, drawPup, key, start, on: h => h.st === 'mv' && h.mv === 'show', get log() { return D.log; }, get D() { return D; } };
})();
addTR(`ТАНЦПОЛ|DANCE FLOOR|PISTA DE BAILE
РЮКЗАКОМ НАЗАД|BACKPACK BASH|MOCHILAZO
ПРИСЯДУ|TAKE A SEAT|ME SIENTO
ГРУЗЧИК, ПОЕХАЛИ!|TAXI, LET'S GO!|¡TAXI, ARRANQUE!
ЗНАКОМЬТЕСЬ!|MEET EACH OTHER!|¡SE PRESENTAN!
ЛЕНЬ ИДТИ|TOO LAZY TO WALK|PEREZA DE ANDAR
НЕ ГЛЯДЯ|WITHOUT LOOKING|SIN MIRAR
10 УДАРОВ|10 HITS|10 GOLPES
ДЗЫНЬ!|CLINK!|¡CLINC!
ХРУСЬ|CRACK|CRAC
БУМ!|BONK!|¡BUM!
ШЛЁП!|SMACK!|¡PLAF!
ПФ!|OOF!|¡UF!`);
