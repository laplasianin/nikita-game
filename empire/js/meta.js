// Оболочка: заставка, карта пути, лавка, подарки друзей, итоги, открытки.
// --- Подарки друзей: побеждённый босс дарит один постоянный приём, включается сам ---
const GIFT = {
  gena: { perk: 'face', name: L('Строгий взгляд|Stern Look|Mirada severa'), d: L('Первый враг арены сразу теряется|The first foe of an arena freezes up|El primer rival de la zona se queda parado') },
  vadim: { perk: 'obed', name: L('Обед с собой|Packed Lunch|Comida para llevar'), d: L('Лечит после каждой арены|Heals after every arena|Cura tras cada zona') },
  ivan: { perk: 'regl', name: L('Очередь к кабинету|Office Queue|Cola en la oficina'), d: L('Враги нападают реже|Foes attack less often|Los rivales atacan menos') },
  kir: { perk: 'minimal', name: L('Счёт вслух|Counting Out Loud|Contar en voz alta'), d: L('Удар в такт музыке почти вдвое сильнее|Hits on the beat are nearly twice as strong|Golpear al compás casi duplica el daño') },
  ilia: { perk: 'taran', name: L('Чемодан на колёсиках|Suitcase on Wheels|Maleta con ruedas'), d: L('Рывок дальше, и в нём ты неуязвим|Dash goes further and makes you untouchable|Embestida más larga e invulnerable') },
  bodryak: { perk: 'tihiy', name: L('Маска для сна|Sleep Mask|Antifaz de dormir'), d: L('Враги рядом зевают и еле ходят|Nearby foes yawn and slow down|Los rivales cercanos bostezan') },
};
// --- Лавка: три полки по две вещи. fx(m) меняет mods боя ---
const TREE = [
  { id: 'hp1', b: 0, c: 120, ic: 'lunch', name: L('Сытный завтрак|Hearty Breakfast|Desayuno fuerte'), d: L('Здоровья больше на четверть|A quarter more health|Un cuarto más de salud'), fx: m => { m.hp += 25; } },
  { id: 'flask1', b: 0, c: 320, ic: 'flask', name: L('Глубокий карман|Deep Pocket|Bolsillo hondo'), d: L('Ещё одна фляжка, и лечит сильнее|One more flask, and it heals more|Una petaca más, y cura más'), fx: m => { m.flasks++; m.heal = 60; } },
  { id: 'dmg1', b: 1, c: 160, ic: 'noteB', name: L('Новые струны|New Strings|Cuerdas nuevas'), d: L('Бьёшь сильнее|You hit harder|Pegas más fuerte'), fx: m => { m.dmg += .18; } },
  { id: 'encore', b: 1, c: 400, ic: 'star', name: L('Бис!|Encore!|¡Bis!'), d: L('Соло копится в полтора раза быстрее|Solo charges 1.5 times faster|El solo carga 1,5 veces más rápido'), fx: m => { m.courage *= 1.5; } },
  { id: 'help1', b: 2, c: 200, ic: 'cart', name: L('Общий чат|Group Chat|Chat del grupo'), d: L('Друзья приходят на помощь чаще|Friends come to help more often|Los amigos ayudan más a menudo'), fx: m => { m.helpers++; } },
  { id: 'grab', b: 2, c: 360, ic: 'mop', name: L('Секция борьбы|Wrestling Club|Club de lucha'), d: L('Броски и удары в захвате вдвое сильнее|Throws and grab hits do double|Lanzar y agarrar, el doble'), fx: m => { m.extraHit = 1; } },
  { id: 'flask2', b: 0, c: 250, ch: 4, ic: 'flask', name: L('Внутренний карман|Inside Pocket|Bolsillo interior'), d: L('Третий карман, ещё одна фляжка|A third pocket, one more flask|Tercer bolsillo, otra petaca'), fx: m => { m.flasks++; } },
  { id: 'pants', b: 0, c: 700, ch: 5, ic: 'suit', name: L('Брюки|Trousers|Pantalones'), d: L('Не дают ничего. Никита их не наденет|They do nothing. Nikita won\'t wear them|No sirven de nada. Nikita no se los pondrá'), fx: () => {} },
  { id: 'amp', b: 1, c: 550, ch: 4, ic: 'noteB', name: L('Усилитель|Amplifier|Amplificador'), d: L('Соло бьёт вдвое сильнее. Соседи в курсе|Solo hits twice as hard. Neighbours know|El solo pega el doble. Los vecinos lo saben'), fx: m => { m.solo = 2; } },
  { id: 'help2', b: 2, c: 500, ch: 4, ic: 'cart', name: L('Голосовые|Voice Messages|Notas de voz'), d: L('Друзья бегут ещё чаще, лишь бы не слушать|Friends come running just to avoid them|Vienen corriendo con tal de no oírlas'), fx: m => { m.helpers++; } },
];
const pantsImg = () => pantsImg.k = pantsImg.k || spr(22, 26, g => { g.r(4, 3, 14, 4, '#2a3a6a'); g.r(4, 7, 6, 17, '#3a4e8c'); g.r(12, 7, 6, 17, '#3a4e8c'); g.r(8, 7, 6, 5, '#3a4e8c'); g.r(6, 8, 1, 15, '#6a82c8'); g.r(14, 8, 1, 15, '#6a82c8'); g.r(10, 4, 2, 2, '#ffd84a'); });
const treeOpen = t => { if (t.ch > save2.ch) return false; const l = TREE.filter(q => q.b === t.b), i = l.indexOf(t); return i === 0 || save2.tree.includes(l[i - 1].id); };
const CH_N = CHAPTERS.length, C_ = ch => CHAPTERS[ch - 1];
// Открытая глава считается по побитым боссам: первая, где босс ещё стоит
const chNow = s => { const i = CHAPTERS.findIndex(C => !s.boss[C.boss]); return i < 0 ? CH_N : i + 1; };
save2.ch = chNow(save2);
const dealsOpen = () => save2.ch >= 2 || save2.tree.length > 0;
function fightMods(plain) { const m = mods0(), q = plain ? {} : save2.charge || {}; for (const t of TREE) if (save2.tree.includes(t.id)) t.fx(m); for (const k in GIFT) if (save2.boss[k]) m.perks[GIFT[k].perk] = 1; m.flasks = Math.min(5, m.flasks + (+q.flasks || 0)); m.helpers += +q.helpers || 0; if (q.weapon) m.weapon = q.weapon; return m; }
const friendsNow = () => Object.keys(save2.boss).filter(k => save2.boss[k]);
const beep = () => Sound.sfx.menu();

// --- Заставка ---
const Title2 = {
  id: 'title', music: 'e_title', enter() { this.t = 0; this.sel = 0; this.ask = 0; if (coop) setCoop(false); this.two = this.two || false; },
  items() { if (this.ask) return [['no', 'Не надо'], ['wipe', 'Да, начать с нуля']]; const has = save2.at; return [...(has ? [['go', 'Продолжить']] : []), ['new', has ? 'Новая игра' : 'Играть'], ['diff', 'Сложность: ' + DIFFN[save2.diff]], ['two', this.two ? 'Игроков: двое' : 'Игроков: один'], ...(save2.ch > 2 || save2.end ? [['modes', 'Режимы']] : []), ['lang', 'Язык: ' + LANG_N[lang]], ['first', 'Первая игра']]; },
  start() { if (this.two) setCoop(true); if (!save2.at) { save2.at = 'garage'; store(); goto(Intro2); } else if (save2.at === 'finale') finale(); else goto(City); },
  act(k) { Sound.sfx.select ? Sound.sfx.select() : beep(); if (k === 'go') this.start(); else if (k === 'new') { if (save2.at) { this.ask = 1; this.sel = 0; } else this.start(); } else if (k === 'no') { this.ask = 0; this.sel = 0; } else if (k === 'wipe') { const o = save2; save2 = fresh(); save2.diff = o.diff; save2.end = o.end; save2.stat = { modes: (o.stat || {}).modes }; this.ask = 0; this.start(); } else if (k === 'diff') { save2.diff = (save2.diff + 1) % 3; store(); } else if (k === 'two') this.two = !this.two; else if (k === 'modes') { setCoop(!!this.two); goto(Modes); } else if (k === 'lang') nextLang(); else if (k === 'first') location.href = '../index.html'; },
  // Браузер не даёт звука до первого нажатия, поэтому первое нажатие будит заставку: музыка и меню появляются вместе
  woke: false, wake() { if (this.woke) return; this.woke = true; for (const k in hit) hit[k] = 0; Sound.init(); Sound.play('e_title', true); },
  update() { this.t++; if (!this.woke) { if (anyOk() || hit.l || hit.r || hit.u || hit.d || hit.c) this.wake(); return; } const it = this.items(); if (hit.u) { this.sel = (this.sel + it.length - 1) % it.length; beep(); } if (hit.d) { this.sel = (this.sel + 1) % it.length; beep(); } if (hit.ok || hit.a || hit.b) { Sound.play('e_title'); this.act(it[this.sel][0]); } },
  tap(x, y) { if (!this.woke) return this.wake(); Sound.play('e_title'); const it = this.items(), i = Math.floor((y - this.y0() + 2) / 15); if (x > 250 && it[i]) { this.sel = i; this.act(it[i][0]); } },
  y0() { return 128; },
  draw() { const t = this.t; drawBg('roof', 720 + Math.sin(t / 400) * 20, t); c.fillStyle = 'rgba(20,10,30,.25)'; c.fillRect(0, 0, VW, VH);
    const bob = Math.round(Math.sin(t / 30) * 2), T = tr('НИКИТА 2'), sc2 = 5; text(c, T, 243, 23 + bob, '#7a1a3a', { align: 'center', scale: sc2 }); text(c, T, 240, 20 + bob, '#ffd84a', { align: 'center', scale: sc2, line: INK }); const S2 = tr('ПРОБКОВЫЙ СБОР'); text(c, S2, 240, 70 + bob, '#ff7ac0', { align: 'center', scale: 2, line: INK }); 
    const cx = 120, cy = 244; if (friendSheet('kir')) { drawFriend('kir', (t >> 4) & 1, cx - 84, cy - 14, 1); drawFriend('ivan', t % 400 < 200 ? 0 : 2, cx + 48, cy - 26, -1); drawFriend('vadim', t % 300 < 220 ? 0 : 2, cx - 32, cy - 26, 1); drawFriend('ilia', t % 340 < 120 ? 2 : (t >> 5) & 1, cx + 106, cy - 14, -1); } const st = t % 360; c.save(); c.translate(cx + 4, cy + 8); c.scale(1.7, 1.7); drawHeroFrame(st < 60 ? 3 : st < 200 ? (t % 120 < 8 ? 1 : 0) : 12 + ((t >> 4) & 3), 0, 0, 1); c.restore(); for (let i = 0; i < 2; i++) c.drawImage(ART.sloth[((t >> 4) + i) & 1], 58 + i * 106, 218);
    if (!this.woke) { if (t % 60 < 42) text(c, TOUCH ? 'Коснись экрана' : 'Нажми любую клавишу', 360, 158, '#ffffff', { align: 'center', scale: 1.5, line: INK }); text(c, 'Драка с перерывом на жалобы', 12, 259, '#fff4dc', { shadow: INK }); text(c, 'v3.20', 470, 259, '#fff4dc', { align: 'right', shadow: INK }); return; }
    const it = this.items(), y0 = this.y0(); panel(262, y0 - 10, 206, it.length * 15 + 16); if (this.ask) text(c, 'Стереть прогресс?', 365, y0 - 26, '#ffd84a', { align: 'center', shadow: INK }); it.forEach(([, s], i) => { if (i === this.sel) { c.fillStyle = '#ffd84a'; c.fillRect(268, y0 - 3 + i * 15, 194, 13); } text(c, s, 365, y0 + i * 15, '#2a1c30', { align: 'center' }); }); if (this.two) text(c, '1: WASD + F G H   2: ←→ + J K L'.replace('←→', tr('стрелки')), 240, 259, '#fff4dc', { align: 'center', shadow: INK }); else text(c, 'Драка с перерывом на жалобы', 12, 259, '#fff4dc', { shadow: INK }), text(c, 'v3.20', 470, 259, '#fff4dc', { align: 'right', shadow: INK }); },
};
const DIFFN = ['Трезвый', 'Навеселе', 'В дрова'];
// Завязка: три живые картинки

// Любая буква или цифра тоже будит заставку
addEventListener('keydown', e => { if (scene === Title2 && !Title2.woke && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) Title2.wake(); });
addTR(`{ok}: перевернуть|{ok}: flip|{ok}: girar
Нажми любую клавишу|Press any key|Pulsa cualquier tecla
Коснись экрана|Tap the screen|Toca la pantalla`);

// --- Карта пути: фон главы, дорожка узлов, босс в конце. Следующий узел открывается, когда сыгран предыдущий ---
const ICON = { fight: 'bottle', ride: 'cart', run: 'crate', night: 'laptop', throw: 'crate', izba: 'slide', chase: 'cart', beach: 'sticker', gig: 'noteA' };
const SLOTH = {
  garage: L('Там пол холодный. Я проверял. Неделю.|The floor\'s cold. I checked. For a week.|El suelo está frío. Lo probé. Una semana.'),
  fly1: L('Я бы тоже полетел. Но потом вставать.|I\'d fly too. But then you have to get up.|Yo también volaría. Pero luego hay que levantarse.'),
  yard: L('Козёл всё бегает. Я устал на него смотреть.|That goat keeps running. I\'m tired from watching.|La cabra no para. Me canso de mirarla.'),
  throw1: L('Я поймаю. Если не усну. Усну.|I\'ll catch it. Unless I sleep. I\'ll sleep.|La cojo. Si no me duermo. Me dormiré.'),
  bar: L('Там удобный диван. Больше не знаю.|Comfy sofa. That\'s all I know.|Buen sofá. No sé más.'),
  gena: L('Он двенадцать часов стоит. Добровольно.|He\'s been standing twelve hours. By choice.|Lleva doce horas de pie. Queriendo.'),
  market: L('Ничего не ешьте. Я съел.|Don\'t eat anything. I did.|No coma nada. Yo comí.'),
  cart: L('Наконец-то спорт, где надо сидеть.|Finally, a sport you do sitting down.|Por fin un deporte que se hace sentado.'),
  vadim: L('Я сказал ему «нет». Теперь сплю на обедах.|I told him "no". Now I sleep on lunches.|Le dije que no. Ahora duermo sobre fiambreras.'),
  office: L('Все спят с открытыми глазами. Мастера.|They all sleep eyes open. Masters.|Duermen con los ojos abiertos. Maestros.'),
  lift: L('Едет сам. Уважаю.|It moves by itself. Respect.|Se mueve solo. Respeto.'),
  ivan: L('Просил разбудить. Передумал. Мы подружились.|Asked me to wake him. Then not. We\'re friends.|Quería que lo despertara. O no. Somos amigos.'),
  cowork: L('У них гамак на работе! Я подал резюме.|They have a hammock at work! I\'ve applied.|¡Tienen hamaca en el trabajo! Ya mandé el currículum.'),
  prod: L('Кто-то лежит, а его поднимают. Жестоко.|Someone\'s lying down and they lift him. Cruel.|Uno está tumbado y lo levantan. Qué crueldad.'),
  kir: L('Он подтягивается. Сам. Без пожара.|He does pull-ups. Willingly. No fire.|Hace dominadas. Porque quiere. Sin incendio.'),
  shut: L('Туда рано. И вообще, прилягте.|Too early for that. Lie down a bit.|Aún es pronto. Túmbese un rato.'),
  wait: L('Хозяин, вы тоже? Двигаюсь.|You too, boss? I\'ll scoot over.|¿Usted también, jefe? Le hago sitio.'),
  run1: L('Я буду руководить. Из коробки.|I\'ll be in charge. From inside the box.|Yo dirijo. Desde dentro de la caja.'),
  run2: L('Пропуск у меня есть. Просрочен ещё до моего рождения.|I have a pass. It expired before I was born.|Pase tengo. Caducó antes de que yo naciera.'),
  run3: L('Лично в руки? Тогда понесу я. К вечеру дойдём.|By hand? Then I\'ll carry it. We\'ll be there by evening.|¿En mano? Lo llevo yo. Llegamos esta noche.'),
  torg: L('Тут лапти. Только левые. Беру.|Shoes here. Left only. I\'ll take one.|Hay zapatos. Solo izquierdos. Me llevo uno.'),
  izba: L('Сорок этажей. Я подожду. Лет сорок.|Forty floors. I\'ll wait. Forty years.|Cuarenta pisos. Espero. Cuarenta años.'),
  oka: L('Река течёт. Лёжа. Умница.|The river runs. Lying down. Smart.|El río corre. Tumbado. Qué listo.'),
  ilia: L('Он меня обнял. Пахну до сих пор.|He hugged me. I still smell of it.|Me abrazó. Aún huelo.'),
  calle: L('Тут днём спят. Официально. Я плакал.|They nap at noon here. Officially. I cried.|Aquí se duerme a mediodía. Oficial. Lloré.'),
  chase: L('Чемодан убежал. Не осуждаю.|The suitcase ran off. I don\'t judge.|La maleta huyó. No juzgo.'),
  playa: L('Песок. Он лежит. Весь.|Sand. It lies there. All of it.|Arena. Tumbada. Toda.'),
  beach: L('Лежаки. Мой вид спорта.|Loungers. My kind of sport.|Tumbonas. Mi deporte.'),
  conveyor: L('Пол едет сам. Не будите.|The floor moves by itself. Don\'t wake me.|El suelo se mueve solo. No me despierte.'),
  bodryak: L('Не спит три года. Помогаю.|Three years without sleep. I\'ll help.|Tres años sin dormir. Le ayudo.'),
  tower: L('Сорок один этаж. Я внизу полежу.|Forty-one floors. I\'ll lie down here.|Cuarenta y un pisos. Me tumbo abajo.'),
  twin: L('Он как вы. Только застёгнут.|He\'s like you. But buttoned up.|Es como usted. Pero abrochado.'),
};
const City = {
  id: 'city', pausable: true, help: 'Иди по дорожке до босса. Проиграл мини-игру? Не беда, путь открыт.', music: 'e_map', quit() { goto(Title2); },
  enter(ch, node) {
    save2.ch = chNow(save2); this.t = 0; this.ch = clamp(ch || save2.ch, 1, Math.min(CH_N, save2.ch)); const C = C_(this.ch), n = C.nodes.findIndex(q => !save2.done[q.id]); this.sel = node !== undefined ? clamp(node, 0, C.nodes.length) : n < 0 ? C.nodes.length : n; this.hx = this.pos(this.sel)[0]; this.msg = null; save2.at = 'city';
    const s = save2.stat; if (!s.tips || typeof s.tips !== 'object') s.tips = {}; if (this.ch === save2.ch) for (const [k, on, l, f] of TIPS) if (!s.tips[k] && on()) { s.tips[k] = 1; say(l, f); break; } store();
  },
  last() { return C_(this.ch).nodes.length; },
  pos(i) { const n = this.last(); return [56 + i * (368 / n), 206 + (i & 1 ? 8 : -6)]; },
  open(i) { const C = C_(this.ch); return i === 0 || !!save2.boss[C.boss] || !!save2.done[C.nodes[i - 1].id]; },
  turn(d) { const n = this.ch + d; if (n < 1 || n > save2.ch) return false; this.ch = n; this.sel = d > 0 ? 0 : this.last(); this.hx = d > 0 ? -30 : VW + 30; beep(); return true; },
  update() {
    this.t++; if (this.sel !== this.was) { this.was = this.sel; this.st = 0; } this.st++; this.hx = near(this.hx, this.pos(this.sel)[0], 4); if (this.msg && --this.msg.n <= 0) this.msg = null;
    if (hit.r) { if (this.sel < this.last()) { this.sel++; beep(); } else this.turn(1); } if (hit.l) { if (this.sel > 0) { this.sel--; beep(); } else this.turn(-1); }
    if ((hit.d || hit.c) && dealsOpen()) { goto(Deals); return; } if (hit.ok || hit.a || hit.b) this.go();
  },
  go() { const C = C_(this.ch), i = this.sel; if (!this.open(i)) { Sound.sfx.dead(); this.msg = { s: 'Сначала предыдущая точка', n: 110 }; return; } playNode(i < this.last() ? C.nodes[i] : { id: C.boss, t: 'boss', name: WHO[bossWho(C.boss)][0] }, this.ch, i); },
  tap(x, y) { if (y > 236) { if (x < 160 && dealsOpen()) goto(Deals); else if (x > 300) this.go(); return; } if (x < 28 && this.turn(-1) || x > 452 && this.turn(1)) return; for (let i = 0; i <= this.last(); i++) { const [a, b] = this.pos(i); if (Math.abs(x - a) < 30 && Math.abs(y - b) < 38) { if (this.sel === i) this.go(); else { this.sel = i; beep(); } } } },
  draw() {
    const C = C_(this.ch), t = this.t, N = this.last(); drawBg(C.bg, C.cam + t * .12, t, {}); c.fillStyle = 'rgba(14,8,26,.34)'; c.fillRect(0, 0, VW, FLOOR); c.fillStyle = 'rgba(14,8,26,.5)'; c.fillRect(0, FLOOR, VW, VH);
    // дорожка: пунктир от узла к узлу, пройденное светится
    for (let i = 0; i < N; i++) { const [x0, y0] = this.pos(i), [x1, y1] = this.pos(i + 1), on = this.open(i + 1); for (let k = 0; k <= 12; k++) { const q = k / 12, x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q + 12; c.fillStyle = INK; c.fillRect(Math.round(x) - 3, Math.round(y) - 2, 7, 5); c.fillStyle = on ? '#ffd84a' : '#6a6080'; c.fillRect(Math.round(x) - 2, Math.round(y) - 1, 5, 3); } }
    for (let i = 0; i <= N; i++) {
      const [x, y] = this.pos(i), op = this.open(i), on = i === this.sel, boss = i === N, n = C.nodes[i], did = boss ? save2.boss[C.boss] : save2.done[n.id], r = (boss ? 22 : 16) + (on ? Math.round(1 + Math.sin(t / 9)) : 0), Y = y - (boss ? 6 : 0);
      c.fillStyle = on ? '#ffffff' : INK; c.fillRect(x - r - 2, Y - r - 2, r * 2 + 4, r * 2 + 4); c.fillStyle = INK; c.fillRect(x - r, Y - r, r * 2, r * 2); c.fillStyle = !op ? '#4a4460' : boss ? WHO[bossWho(C.boss)][1] : { mini: '#2e8ab0', ride: '#d88a2a' }[n.t] || '#c04a38'; c.fillRect(x - r + 1, Y - r + 1, r * 2 - 2, r * 2 - 2); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x - r + 1, Y - r + 1, r * 2 - 2, 3);
      if (boss) { const w = bossWho(C.boss); if (PORTRAIT[w]) { c.save(); c.beginPath(); c.rect(x - 20, Y - 20, 40, 40); c.clip(); PORTRAIT[w](Math.round(x - 24), Y - 23, t); c.restore(); if (!op) { c.fillStyle = 'rgba(20,12,36,.82)'; c.fillRect(x - 20, Y - 20, 40, 40); } } }
      else { const im = n.mini && typeof arcIcon === 'function' && arcIcon(n.mini) || propImg(n.id === 'lift' ? 'crate' : ICON[n.mini || n.t]), q = Math.min(1, 28 / im.width, 28 / im.height); c.globalAlpha = op ? 1 : .3; c.drawImage(im, Math.round(x - im.width * q / 2), Math.round(y - im.height * q / 2), im.width * q, im.height * q); c.globalAlpha = 1; if (did) starRow(x - 13, y + r + 4, save2.stars[n.id] || 0); }
      if (did) { c.fillStyle = INK; c.fillRect(x + r - 8, Y - r - 4, 13, 12); c.fillStyle = '#6ac84a'; c.fillRect(x + r - 7, Y - r - 3, 11, 10); c.fillStyle = '#ffffff'; for (const [a, b] of [[-5, 1], [-4, 2], [-3, 3], [-2, 2], [-1, 1], [0, 0], [1, -1]]) c.fillRect(x + r + a, Y - r + b, 2, 2); }
    }
    { const mv = Math.abs(this.hx - this.pos(this.sel)[0]) > 2, x = clamp(this.hx - (this.sel === N ? 42 : 32), 18, 462); shadowMap(x, 218); drawHeroFrame(mv ? 4 + (t >> 3) % 4 : (t >> 5) & 1, x, 216, 1); }
    // шапка: глава и маршрут
    c.fillStyle = 'rgba(18,10,28,.88)'; c.fillRect(0, 0, VW, 40); text(c, tr('Глава ') + this.ch, 10, 7, '#c8b8d8'); text(c, C.name, 10, 19, '#ffd84a', { scale: 2 });
    for (let i = 1; i <= CH_N; i++) { const x = 326 + i * 16, on = i === this.ch, dn = save2.boss[C_(i).boss]; c.fillStyle = INK; c.fillRect(x - 6, 22, 12, 12); c.fillStyle = dn ? '#6ac84a' : i === save2.ch ? '#ffd84a' : '#4a4060'; c.fillRect(x - 5, 23, 10, 10); if (on) { c.fillStyle = '#ffffff'; c.fillRect(x - 6, 36, 12, 2); } } if (dealsOpen()) { const s = String(save2.rub); text(c, s, 446, 7, '#ffe08a', { align: 'right' }); propAt('coin', 456, 10, 0); }
    if (this.ch > 1) text(c, '←', 4, 120, '#ffffff', { scale: 2, shadow: INK }); if (this.ch < save2.ch) text(c, '→', 460, 120, '#ffffff', { scale: 2, shadow: INK });
    // имя выбранной точки
    const n = C.nodes[this.sel], op = this.open(this.sel), nm = n ? n.name : op ? WHO[bossWho(C.boss)][0] : '???', w = Math.max(tr(nm).length * 16, 150, this.msg ? tr(this.msg.s).length * 8 : 0) + 30; panel(240 - w / 2, 58, w, 40); text(c, nm, 240, 64, '#2a1c30', { align: 'center', scale: 2 }); text(c, this.msg ? this.msg.s : n ? { fight: 'драка', ride: 'драка на ходу', mini: 'мини-игра' }[n.t] : 'босс', 240, 84, this.msg ? '#c8283a' : '#8a6a5a', { align: 'center' });
    { const op2 = this.open(this.sel), z = this.st > 1200 ? 'wait' : op2 ? n ? n.id : C.boss : 'shut', u = SLOTH[z]; if (u && this.st > 14) { const sx = this.st > 1200 ? 28 : 26; c.drawImage(ART.sloth[0], sx, 136); propAt('sleepZ', sx + 32, 136 - (t >> 2) % 14, 0); const l = wrap(tr(u), 34), w2 = Math.max(...l.map(k => k.length)) * 8 + 12, h2 = l.length * 11 + 8; c.fillStyle = INK; c.fillRect(63, 131, w2 + 2, h2 + 2); c.fillStyle = '#fff4dc'; c.fillRect(64, 132, w2, h2); l.forEach((k, i) => text(c, k, 70, 137 + i * 11, '#2a1c30')); } }
    const ln = n && n.t === 'mini' ? '' : chargeLine(tr('В бой: ')); if (ln) text(c, ln, 240, 104, '#a8e85c', { align: 'center', shadow: INK });
    c.fillStyle = 'rgba(18,10,28,.88)'; c.fillRect(0, 246, VW, 24); if (dealsOpen()) { const can = TREE.some(q => !save2.tree.includes(q.id) && treeOpen(q) && save2.rub >= q.c); text(c, (TOUCH ? '' : tr('ВНИЗ') + ': ') + tr('лавка') + (can ? ' !' : ''), 12, 254, can && t & 16 ? '#ffd84a' : '#fff4dc'); } text(c, hintKeys('{ok}: играть'), 468, 254, op ? '#a8e85c' : '#6a6080', { align: 'right' });
  },
  state() { return { sel: this.sel, c: this.ch }; },
};
// Подсказки ленивца: каждая один раз, когда новое действительно открылось
const TIPS = [
  ['deals', () => save2.ch >= 2 && !save2.tree.length && save2.rub >= 120, [['sloth', 'Купите что-нибудь. Рубли давят на лапу.']], () => goto(Deals)],
  ['runM', () => save2.ch === 6, [['sloth', 'В «Автоматах» новая дорога: Муром. Я проверил. Лёжа.']]], ['runB', () => save2.ch === 7, [['sloth', 'В «Автоматах» новая дорога: Барселона. Там ворота ездят. Я нет.']]],
  ['modes', () => save2.ch >= 3, [['sloth', 'В меню открылись «Режимы». Там дерутся без повода. Я бы лёг.']]],
];
const shadowMap = (x, y) => { c.globalAlpha = .35; c.fillStyle = INK; ell(x, y, 13, 3); c.globalAlpha = 1; };
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join()})`; };
const bossWho = id => id === 'bodryak' ? 'bod' : id;
// Что мини-игры дали следующему бою, одной короткой строкой
function chargeLine(pre) { const q = save2.charge || {}, o = []; if (q.flasks) o.push(tr('фляжки +') + q.flasks); if (q.helpers) o.push(tr('подмога')); if (q.weapon) o.push(tr(WEAPON_N[q.weapon] || q.weapon)); return o.length ? pre + o.join(', ') : ''; }
// Куда встать на карте после узла: на следующий несыгранный, иначе остаться
const afterNode = (ch, sel, ok) => ok && sel < C_(ch).nodes.length && (sel + 1 === C_(ch).nodes.length ? !save2.boss[C_(ch).boss] : !save2.done[C_(ch).nodes[sel + 1].id]) ? sel + 1 : sel;
// Запуск узла карты и приём итогов
function playNode(n, ch, sel) {
  const back = () => goto(City, ch, sel), end = r => { if (r.quit) { back(); return; } goto(Result2, n, r, ch, sel); };
  if (n.t === 'mini') { const first = !save2.done[n.id]; let paid = false; goto(MiniScene, n.mini, n.lv || 1, { stock: 75, friends: friendsNow(), coop, seed: 100 + (n.lv || 1) * 7 + (save2.done[n.id] || 0) * 131, onResult(r) { applyResult(save2, n, paid ? { ...r, reward: {} } : r); paid = true; store(); }, onEnd(r) { if (r.quit) { back(); return; } const s = afterNode(ch, sel, first); if (n.go && first && s > sel && !r.toMap) playNode(C_(ch).nodes[s] || { id: C_(ch).boss, t: 'boss', name: WHO[bossWho(C_(ch).boss)][0] }, ch, s); else goto(City, ch, s); } }); return; }
  const st = stageOf(n.id); if (!st) { City.msg = { s: 'Скоро откроется', n: 90 }; return; } goto(Brawl, st, { learn: n.id === 'garage' && !save2.done.garage, bonus: chargeLine(tr('Из мини-игры: ')), mods: fightMods(), friends: friendsNow(), diff: save2.diff, coop, onEnd: end, onQuit: back });
}
// После победы над двойником: мост → концерт → концовка. Перезагрузка посреди финала начинает его заново, а не теряет
function finale() {
  save2.at = 'finale'; store();
  const end = () => { save2.at = 'city'; store(); goto(Title2); }, fin = () => typeof Ending2 !== 'undefined' ? goto(Ending2, end) : end();
  const gig = () => { if (Mini2.gig) goto(MiniScene, 'gig', 1, { friends: friendsNow(), final: true, tune: w => ({ rub: w.rub }), onResult(r) { save2.rub += Math.round((r.reward || {}).rub || 0); store(); }, onEnd: fin }); else fin(); };
  if (typeof Bridge2 !== 'undefined') goto(Bridge2, gig); else gig();
}
// Чистая функция: применить итог к сохранению, вернуть список наград
function applyResult(s, n, r) {
  const win = n.t === 'mini' ? r.stars > 0 : !!r.win, rw = r.reward || {}, gain = { rub: 0 }; let first = false;
  if (n.t === 'mini') { gain.rub = Math.round(rw.rub || 0); if (rw.charge) for (const k of ['flasks', 'helpers', 'weapon']) if (rw.charge[k]) s.charge[k] = rw.charge[k]; }
  else { s.charge = {}; if (win) { gain.rub = Math.round((r.coins || 0) + r.stars * 20); if (n.t !== 'boss') s.best[n.id] = Math.max(+s.best[n.id] || 0, r.maxCombo || 0); } }
  if (win || n.t === 'mini') s.done[n.id] = (s.done[n.id] || 0) + 1; s.rub += gain.rub; if (win && n.t !== 'boss') s.stars[n.id] = Math.max(+s.stars[n.id] || 0, r.stars);
  if (win && n.t === 'boss') { first = !s.boss[n.id]; s.boss[n.id] = 1; if (n.id === 'twin') s.end = 1; } s.ch = chNow(s); return { win, gain, first };
}
// --- Итоги боя: победа, рубли, на что хватает ---
const Result2 = {
  id: 'result', music: null, enter(n, r, ch, sel) { this.n = n; this.r = r; this.ch = ch; this.sel = sel; this.t = 0; this.had = !!save2.done[n.id]; this.a = applyResult(save2, n, r); this.line = !this.a.win ? LOSEL[(save2.falls || 0) % LOSEL.length] : WON[n.id] && !this.had ? WON[n.id] : n.t === 'boss' || !r.stars ? WINL[(save2.winN = (save2.winN || 0) + 1) % WINL.length] : STARL[r.stars - 1]; store(); Sound.play('e_map'); },
  update() { this.t++; const i = (this.t - 15) / 14; if (this.n.t !== 'boss' && Number.isInteger(i) && i >= 0 && i < Math.min(3, this.r.stars || 0)) Sound.sfx.pick(i * 3); if (this.t > 40 && anyOk()) this.next(); }, tap() { hit.ok = 1; },
  next() { const { n, a } = this; if (n.t === 'boss' && a.win && n.id === 'twin') { finale(); return; } if (a.first) { goto(RankUp, this.ch); return; } const s = afterNode(this.ch, this.sel, a.win && !this.had), q = C_(this.ch).nodes[s]; if (q && q.auto && s > this.sel) { save2.at = 'city'; store(); playNode(q, this.ch, s); return; } /* сразу дальше, без карты */ goto(City, this.ch, s); },
  draw() {
    const t = this.t, { n, r, a } = this, C = C_(this.ch); if (n.id === 'twin' && a.win) drawBg('roof', 0, t, {}); else { const b = (stageOf(n.id) || {}).bg, own = typeof b === 'string' && b !== 'road'; drawBg(own ? b : C.bg, own ? 60 : C.cam, t, {}); } drawShade(.6); text(c, a.win ? n.t === 'boss' ? 'ПОБЕДА!' : 'ПРОШЛИ!' : 'В ДРУГОЙ РАЗ', 240, 26, '#ffd84a', { align: 'center', scale: 4, line: INK }); text(c, n.name, 240, 63, '#fff4dc', { align: 'center', scale: 1.7, line: INK });
    if (n.t !== 'boss') for (let i = 0; i < 3; i++) { const on = i < r.stars && t > 14 + i * 14; text(c, '★', 180 + i * 44, 84, on ? '#ffd84a' : '#4a3a5a', { scale: 4, line: INK }); } drawHeroFrame(a.win ? 120 : 5, 70, 226, 1);
    panel(124, 132, 316, 86); const k = clamp((t - 20) / 40, 0, 1); { const s = '+' + Math.round(a.gain.rub * k); text(c, s, 292, 142, '#d0386a', { align: 'center', scale: 2 }); propAt('coin', 292 + s.length * 8 + 12, 148, 0); } wrap(this.line, 28).slice(0, 3).forEach((l, i, q) => text(c, l, 282, (q.length > 2 ? 161 : 165) + i * 14, '#2a1c30', { align: 'center', scale: 1.4 }));
    const q = dealsOpen() && TREE.filter(o => !save2.tree.includes(o.id) && treeOpen(o) && o.c <= save2.rub)[0]; if (q) text(c, tr('Хватает на: ') + tr(q.name), 282, 204, '#3a7a4a', { align: 'center' }); if (t > 40 && t & 16) text(c, hintKeys('{ok}: дальше'), 240, 244, '#fff4dc', { align: 'center', shadow: INK });
  },
};
const STARL = [L('Одна?! Да я ради неё вспотел!|One?! I broke a sweat for that!|¿Una? ¡Con lo que he sudado!'), L('Две?! Покажите мне судью!|Two?! Show me the judge!|¿Dos? ¡Que salga el juez!'), L('Три звезды? А массаж где?|Three stars? Where\'s my massage?|¿Tres estrellas? ¿Y el masaje?')];
const LOSEL = [L('Не очень-то и хотелось! Пойду прилягу!|Didn\'t want to win anyway! I\'m off for a lie-down!|¡Tampoco quería ganar! ¡Me voy a tumbar!'), L('Ничья. Между мной и полом.|A draw. Between me and the floor.|Empate. Entre el suelo y yo.'), L('Дайте жалобную книгу. И подушку.|Bring me the complaints book. And a pillow.|Deme el libro de reclamaciones. Y una almohada.')], WINL = [L('Ещё раз победил. Уже привыкаю. Не нравится.|Won again. Getting used to it. Don\'t like it.|Otra victoria. Me acostumbro. No me gusta.'), L('Опять он! Мы уже как родственники!|Him again! We\'re practically family!|¡Otra vez él! ¡Ya somos como familia!'), L('А в прошлый раз что, не засчитали?!|What, last time didn\'t count?!|¿¡Es que la otra vez no valió!?')];
// Своя строка каждому уровню и боссу (первая победа); на повторах — общие
const WON = {
  garage: L('Отбил свой гараж. У своих же гостей!|Won my own garage back. From my own guests!|He recuperado mi garaje. ¡De mis propios invitados!'), yard: L('Двести метров до бара! Четыре передышки!|Two hundred metres to the bar! Four rest stops!|¡Doscientos metros hasta el bar! ¡Cuatro descansos!'),
  bar: L('Дошёл до бара! Потусить не дали.|Made it to the bar! They wouldn\'t let me party.|¡Llegué al bar! No me dejaron ir de fiesta.'), market: L('Обед не купил! Пробников наелся.|Didn\'t buy lunch! Filled up on samples.|¡No he comprado comida! Me llené de muestras.'),
  cart: L('Меня везли! Стоя. Но везли!|They gave me a ride! Standing. But a ride!|¡Me han llevado! De pie. ¡Pero me han llevado!'), office: L('Прошёл без очереди. Очередь лежит.|Skipped the queue. The queue is lying down.|Me he saltado la cola. La cola está en el suelo.'),
  lift: L('Лифт! Который едет! Я сейчас заплачу!|A lift! That works! I might cry!|¡Un ascensor! ¡Que funciona! ¡Voy a llorar!'), cowork: L('Меня взяли в команду. Я уволился. Отличная работа!|They hired me. I quit. Best job ever!|Me contrataron. Dimití. ¡El mejor trabajo!'),
  torg: L('Калачом отбил троих. И себе зуб!|Beat three men with a bread roll. And my own tooth!|Con un bollo tumbé a tres. ¡Y mi diente!'), oka: L('Красивая река! Видел её мельком, в полёте.|Lovely river! Caught a glimpse of it, mid-air.|¡Bonito río! Lo vi de pasada, volando.'),
  calle: L('Три раза заблудился! Бил одних и тех же!|Got lost three times! Kept hitting the same people!|¡Me perdí tres veces! ¡Pegaba a los mismos!'), playa: L('Отдохнул! Загорел! Местами это синяк.|Rested! Tanned! Some of it is bruises.|¡Descansado! ¡Moreno! Algunas partes son moratones.'),
  conveyor: L('Меня чуть не упаковали! С бантиком!|They nearly packed me! With a bow on!|¡Casi me empaquetan! ¡Con lacito!'), tower: L('Сорок первый! Вниз не пойду. Живу тут.|Forty-first! I\'m not walking down. I live here now.|¡Cuarenta y uno! Yo no bajo. Vivo aquí.'),
  gena: L('Пустили! Всего-то и надо было уронить охрану.|They let me in! All I had to do was drop the doorman.|¡Me dejan pasar! Solo había que tumbar al portero.'), vadim: L('Купил один обед! За рубль! Дали два.|Bought one lunch! For a rouble! Got two.|¡Compré una comida! ¡Por un rublo! Me dio dos.'),
  ivan: L('Он сдался. Передумал. Опять сдался.|He gave up. Changed his mind. Gave up again.|Se rindió. Cambió de idea. Se rindió otra vez.'), kir: L('Обогнал на один раз! Кирюшка насчитал половинку!|Beat him by one rep! Kiryushka counted half!|¡Le gané por una! ¡Kiryushka contó media!'),
  ilia: L('Победил! Пахну теперь до пятницы!|I won! I\'ll smell like this till Friday!|¡He ganado! ¡Oleré así hasta el viernes!'), bodryak: L('Все спят! А я так устал, что не могу!|Everyone\'s asleep! And I\'m too tired to sleep!|¡Todos duermen! ¡Y yo no puedo de lo cansado que estoy!'),
  twin: L('Победил себя. Теперь болит у обоих.|Beat myself. Now we both ache.|Me he vencido a mí mismo. Ahora nos duele a los dos.'),
};
// --- Новый друг, его подарок, открытка от Илюши и дорога ---
const JOIN = { gena: L0('На входе. Уже стоит.|At the door. Already there.|En la puerta. Ya está.'), vadim: L0('Звать не надо. Уже накрывает.|No need to call. Already serving lunch.|No hace falta llamar. Ya pone la mesa.'), ivan: L0('Сказал «да». Ждём второй вариант.|Said yes. Awaiting version two.|Dijo que sí. Esperamos otra versión.') };
const RankUp = {
  id: 'rank', enter(ch) { this.ch = ch; this.t = this.fl = this.ft = 0; const C = C_(ch), n = C_(ch + 1); this.pages = ['friend', ...(C.card ? ['card'] : []), ...(n && n.travel ? ['travel'] : [])]; this.i = 0; Sound.play('e_title', true); }, tap() { hit.ok = 1; },
  update() { this.t++; const p = this.pages[this.i]; if (this.t === 18 && p === 'friend') Sound.sfx.slam(); if (this.t === 1 && p === 'card') Sound.sfx.paper ? Sound.sfx.paper() : Sound.sfx.item(); const C = C_(this.ch), n = C_(this.ch + 1); if (p === 'card' && C.flip && this.t > 24 && (this.fl || 0) < C.flip) { if (this.ft > 0) this.ft--; else if (anyOk()) { this.fl = (this.fl || 0) + 1; this.ft = 20; this.t = 25; Sound.sfx.paper ? Sound.sfx.paper() : Sound.sfx.item(); } return; } if (p === 'card' && this.t === (C.flip ? 60 : 56) && C.note) say(C.note); if (p === 'travel' && this.t === 62 && n.road) say(n.road); if (this.t > (p === 'travel' ? 150 : 9999) || this.t > (p === 'card' ? 70 : 40) && anyOk()) { this.t = 0; if (++this.i >= this.pages.length) { this.i--; if (this.ch < CH_N && typeof ChapterOpen !== 'undefined') goto(ChapterOpen, this.ch + 1); else goto(City, Math.min(CH_N, this.ch + 1), 0); } } },
  draw() { this[this.pages[this.i]](this.t); },
  friend(t) {
    const C = C_(this.ch), w = bossWho(C.boss), G = GIFT[C.boss], [nm, col] = WHO[w]; c.fillStyle = col; c.fillRect(0, 0, VW, VH); for (let i = 0; i < 16; i++) if (i & 1) { const q = i / 16 * 6.283 + t / 260; c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(120, 140); c.lineTo(120 + Math.cos(q) * 560, 140 + Math.sin(q) * 560); c.lineTo(120 + Math.cos(q + .39) * 560, 140 + Math.sin(q + .39) * 560); c.fill(); }
    const k = clamp(t / 18, 0, 1), x = 120 - (1 - k) * 200; if (friendSheet(w)) drawFriend(w, C.pose || 1, x, 238, 1, 1.15); else if (typeof Faces !== 'undefined' && Faces.full(w, x, 238, 1.15)) ; else if (PORTRAIT[w]) { c.save(); c.translate(x - 72, 60); c.scale(3, 3); c.fillStyle = INK; c.fillRect(-1, -1, 50, 50); c.beginPath(); c.rect(0, 0, 48, 48); c.clip(); PORTRAIT[w](0, 0, t); c.restore(); }
    if (t < 18) return; text(c, 'ТЕПЕРЬ С НАМИ', 346, 28, '#fff4dc', { align: 'center', shadow: INK }); text(c, nm, Math.min(346, 474 - tr(nm).length * 8), 44, '#ffd84a', { align: 'center', scale: 2, line: INK }); if (G) { panel(220, 84, 250, 92); text(c, 'Подарок:', 345, 92, '#8a6a5a', { align: 'center' }); wrap(G.name, 28).forEach((l, i) => text(c, l, 345, 106 + i * 11, '#d0386a', { align: 'center' })); wrap(G.d, 28).slice(0, 3).forEach((l, i) => text(c, l, 345, 132 + i * 12, '#2a1c30', { align: 'center' })); } wrap(JOIN[w] || 'Позовёшь, прибежит. Не позовёшь, тоже.', 28).forEach((l, i) => text(c, l, 345, (G ? 190 : 110) + i * 12, '#fff4dc', { align: 'center', shadow: INK })); if (t > 40 && t & 16) text(c, hintKeys('{ok}: дальше'), 345, 246, '#fff4dc', { align: 'center', shadow: INK });
  },
  card(t) {
    drawBg('yard', 60, t, {}); drawShade(.55); const k = 1 - clamp(t / 16, 0, 1), C = C_(this.ch); c.save(); c.translate(240 + k * 320, 128 - k * 90); c.rotate(-.04 + k * .7); if (this.ft > 0) c.scale(Math.max(.04, Math.abs(this.ft / 10 - 1)), 1); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-196, -96, 400, 208); c.fillStyle = '#fff8e8'; c.fillRect(-200, -100, 400, 200); c.save(); c.beginPath(); c.rect(-192, -92, 176, 184); c.clip();
    for (let i = 0; i < 23; i++) { c.fillStyle = i < 14 ? mix('#5a3a8a', '#ff9a5a', i / 13) : mix('#ff9a6a', '#2a6a9a', (i - 14) / 8); c.fillRect(-192, -92 + i * 8, 176, 8); } c.fillStyle = '#ffe08a'; ell(-104, 14, 18, 18); c.fillStyle = 'rgba(255,224,138,.6)'; for (let i = 0; i < 7; i++) c.fillRect(-116 + Math.sin(t / 14 + i) * 4, 26 + i * 8, 24 - i, 2); c.fillStyle = '#e8c890'; c.fillRect(-192, 74, 176, 20); c.fillStyle = '#3a2838'; for (let i = 0; i < 12; i++) c.fillRect(-168 + i, 78 - i * 9, 5, 10); for (const [a, b] of [[-26, -4], [-20, -14], [0, -18], [18, -12], [24, 0]]) { c.lineWidth = 5; c.strokeStyle = '#2a5a3a'; c.beginPath(); c.moveTo(-154, -24); c.quadraticCurveTo(-154 + a * .6, -24 + b * 1.6, -154 + a * 1.3, -20 + b * .4 + 10); c.stroke(); } drawFriend('ilia', [2, 13, 12, 15][this.ch - 1] || 2, -66, 92, -1, .62); c.restore();
    c.fillStyle = '#d8c8b0'; c.fillRect(-6, -84, 2, 168); for (let i = 0; i < 3; i++) c.fillRect(8, 62 + i * 12, 176, 1); c.fillStyle = '#d0486a'; c.fillRect(150, -90, 38, 44); c.fillStyle = '#fff8e8'; c.fillRect(153, -87, 32, 38); c.drawImage(ART.sloth[(t >> 5) & 1], 154, -84, 30, 32); text(c, 'Привет!', 8, -84, '#c86a4a', { scale: 2 }); wrap(C.flip && this.fl ? C.backs[Math.min(this.fl, C.backs.length) - 1] : C.card, 22).slice(0, 8).forEach((l, i) => text(c, l, 8, -40 + i * 13, '#3a2838')); text(c, 'Илюша', 184, 82, '#c86a4a', { align: 'right' }); c.restore(); if (C.flip && (this.fl || 0) < C.flip) { if (t > 24) text(c, hintKeys('{ok}: перевернуть'), 240, 252, '#fff4dc', { align: 'center', shadow: INK }); } else if (t > 70 && t & 16) text(c, hintKeys('{ok}: дальше'), 240, 252, '#fff4dc', { align: 'center', shadow: INK });
  },
  // Самолёт: готовый спрайт, в иллюминаторах вся компания
  plane(x, y, f) {
    const W2 = 236, H2 = 104, im = this.pim || (this.pim = spr(W2, H2, g => {
      g.poly([[8, 4], [34, 4], [70, 44], [30, 48]], '#d8583e').poly([[8, 4], [14, 4], [44, 46], [30, 48]], '#f08a60'); // киль
      g.poly([[4, 46], [30, 40], [60, 34], [178, 34], [204, 40], [222, 50], [230, 60], [226, 67], [206, 74], [176, 78], [70, 78], [36, 68]], '#f4f0ff'); g.poly([[60, 34], [178, 34], [204, 40], [40, 40]], '#ffffff'); g.poly([[36, 68], [226, 67], [206, 74], [176, 78], [70, 78]], '#c0b8dc'); g.r(22, 64, 206, 4, '#d8583e');
      g.poly([[200, 42], [208, 42], [221, 51], [206, 52]], '#3a5a8a'); g.r(203, 44, 6, 3, '#9ad0f0'); // кабина
      g.poly([[2, 46], [22, 40], [40, 46], [10, 54]], '#a8a0c8'); // стабилизатор
    })); if (!this.wing) this.wing = spr(110, 46, g => { g.poly([[62, 2], [104, 2], [50, 40], [18, 44], [8, 40]], '#a8a0c8').poly([[62, 2], [74, 2], [18, 42], [8, 40]], '#d0c8e8'); g.r(44, 18, 32, 14, '#8880ac').r(44, 18, 32, 4, '#c0b8dc').r(74, 19, 4, 12, '#4a4468'); });
    x -= W2 >> 1; y -= 56; c.drawImage(im, x, y); ['boris', 'vadim', 'ivan', 'kir', 'nik', 'ilia'].forEach((w, i) => { const X = x + 52 + i * 24, Y = y + 41 - (i === 0 ? 0 : 0), S = 20; c.fillStyle = INK; c.fillRect(X - 2, Y, S + 4, S); c.fillRect(X, Y - 2, S, S + 4); c.fillStyle = '#ffe8b8'; c.fillRect(X, Y, S, S); if (PORTRAIT[w]) { c.save(); c.beginPath(); c.rect(X, Y, S, S); c.clip(); c.translate(X, Y + ((f >> 4) + i & 1)); c.scale(S / 48, S / 48); PORTRAIT[w](0, 0, f); c.restore(); } });
    c.drawImage(this.wing, x + 62, y + 60);
  },
  travel(t) {
    // Реплики останавливают t, поэтому дорогу за окном двигает frame. На «Муром.» поезд въезжает в ночь и остаётся в ней
    const n = C_(this.ch + 1), plane = n.travel === 'plane'; if (t < 62) { if (!fadeTo) this.rev = 0; } else if (!plane && t > 62 && !this.rev) { this.rev = frame; Sound.sfx.hurt(); Sound.sfx.dash(); } /* «Едем обратно»: тормоза, и дорога с поездом пошли назад */ if (plane || t < 62 && !talk.length && !fadeTo) this.dusk = 0; if (!plane && !this.dusk && talk.length && talk.length <= 3) this.dusk = frame; const nk = this.dusk ? clamp((frame - this.dusk) / 50, 0, 1) : 0, ru = this.rev ? frame - this.rev : 0, f = this.rev ? this.rev + (ru < 24 ? ru - ru * ru / 24 : (24 - ru) * 2) : frame, hx = (a, b) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), nk)).toString(16).padStart(2, '0')).join(''), x = plane ? t < 62 ? lerp(-150, 236, 1 - (1 - t / 62) ** 2) : 236 + Math.max(0, t - 74) ** 2 * .065 : t < 62 ? this.rev ? -400 : lerp(-290, 154, 1 - (1 - t / 62) ** 2) : 154 - Math.max(0, t - 74) ** 2 * .1, sky = plane ? ['#3a5ab8', '#ffc08a'] : [hx('#6ab0e8', '#141c48'), hx('#e8f0c8', '#5a4a88')]; for (let i = 0; i < 27; i++) { c.fillStyle = mix(sky[0], sky[1], i / 26); c.fillRect(0, i * 10, VW, 10); } if (nk > 0) { c.globalAlpha = nk; for (let i = 0; i < 40; i++) { c.fillStyle = (i + (f >> 4)) % 9 ? '#c8d0ff' : '#ffffff'; c.fillRect(i * 97 % 480, i * 53 % 150, 1 + (i % 7 === 0), 1 + (i % 7 === 0)); } c.fillStyle = '#fff4c8'; ell(402, 112, 15, 15); c.globalAlpha = 1; } c.globalAlpha = 1 - nk * .8; for (let i = 0; i < 9; i++) { const a = (i * 83 - f * (1 + i % 3 * .5)) % 600, X = a < -80 ? a + 600 : a, Y = 40 + i * 23; c.fillStyle = 'rgba(255,255,255,.75)'; ell(X, Y, 34, 8); ell(X + 12, Y - 7, 18, 9); } c.globalAlpha = 1;
    if (plane) this.plane(Math.round(x), Math.round(158 - Math.max(0, t - 74) * .5 + Math.sin(f / 16) * 4), f);
    else { // поезд: в окнах вся компания
      c.fillStyle = '#4a8a4a'; c.fillRect(0, 190, VW, 80); c.fillStyle = '#5a9a50'; for (let i = 0; i < 7; i++) { const a = (i * 90 - f * 1.4) % 630; ell(a < -70 ? a + 630 : a, 194, 60, 12); } for (let i = 0; i < 14; i++) { const a = (i * 47 - f * 3) % 620, X = a < -30 ? a + 620 : a, h = 34 + i % 3 * 9; for (let q = 0; q < 3; q++) { c.fillStyle = ['#2a5a34', '#347040', '#40864a'][q]; c.beginPath(); c.moveTo(X, 196 - h - q * 7); c.lineTo(X - 15 + q * 3, 198 - q * 11); c.lineTo(X + 15 - q * 3, 198 - q * 11); c.fill(); } }
      c.fillStyle = '#6a5a50'; c.fillRect(0, 236, VW, 12); c.fillStyle = INK; for (let i = 0; i < 30; i++) c.fillRect(i * 18 - f * 5 % 18, 240, 10, 5); c.fillRect(0, 236, VW, 3); if (nk > 0) { c.fillStyle = '#10143c'; for (let y = 110; y < VH; y += 10) { c.globalAlpha = .55 * nk * Math.min(1, (y - 100) / 90); c.fillRect(0, y, VW, 10); } c.globalAlpha = 1; } const F = ['nik', 'kir', 'ivan', 'sloth', 'vadim', 'boris'];
      for (let k = 0; k < 2; k++) { const X = Math.round(x + 184 - k * 196), Y = 168 + ((f >> 2) + k & 1); c.fillStyle = INK; c.fillRect(X - 94, Y - 6, 188, 66); c.fillStyle = k ? '#2f6a9a' : '#c84a3a'; c.fillRect(X - 92, Y - 4, 184, 62); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(X - 92, Y - 4, 184, 4); c.fillStyle = '#ffe0a0'; c.fillRect(X - 92, Y + 46, 184, 4); for (let i = 0; i < 3; i++) { const wx = X - 82 + i * 58, w = F[k * 3 + i]; c.fillStyle = INK; c.fillRect(wx - 1, Y + 3, 50, 40); c.fillStyle = '#ffe8b8'; c.fillRect(wx, Y + 4, 48, 38); if (PORTRAIT[w]) { c.save(); c.beginPath(); c.rect(wx, Y + 4, 48, 38); c.clip(); PORTRAIT[w](wx, Y + 4 + ((f >> 3) + i & 1), f); c.restore(); } } c.fillStyle = INK; for (const q of [-66, -40, 40, 66]) ell(X + q, Y + 62, 9, 9); c.fillStyle = '#8a8098'; for (const q of [-66, -40, 40, 66]) ell(X + q, Y + 62, 4, 4); }
    }
  },
};
// --- Лавка ---
const Deals = {
  id: 'deals', music: 'e_map', enter() { this.b = this.b || 0; this.t = 0; this.done = 0; const l = [0, 1, 2].map(b => this.next(b)); if (!l[this.b]) this.b = Math.max(0, l.findIndex(Boolean)); }, col(b) { return TREE.filter(q => q.b === b); }, next(b) { return this.col(b).find(q => !save2.tree.includes(q.id) && !(q.ch > save2.ch)); },
  act() { const q = this.next(this.b); if (!q || save2.rub < q.c) { Sound.sfx.dead(); return; } save2.rub -= q.c; save2.tree.push(q.id); this.done = 40; this.got = q; Sound.sfx.win(); store(); },
  update() { this.t++; if (this.done > 0) { this.done--; return; } if (hit.esc || hit.b || hit.c) { goto(City); return; } if (hit.l || hit.u) { this.b = (this.b + 2) % 3; beep(); } if (hit.r || hit.d) { this.b = (this.b + 1) % 3; beep(); } if (hit.ok || hit.a) this.act(); },
  at(b) { return 88 + b * 152; }, tap(x, y) { if (y > 236 || y < 26) { goto(City); return; } for (let b = 0; b < 3; b++) if (Math.abs(x - this.at(b)) < 72) { if (this.b === b) this.act(); else { this.b = b; beep(); } } },
  draw() {
    const COL = ['#d0485a', '#2a7a9a', '#4a8a3a']; drawBg('market', 300, this.t, {}); drawShade(.62); c.fillStyle = 'rgba(18,10,28,.88)'; c.fillRect(0, 0, VW, 28); text(c, 'ЛАВКА', 12, 7, '#ffd84a', { scale: 2 }); const m = String(save2.rub); text(c, m, 446, 7, '#ffe08a', { align: 'right', scale: 2 }); propAt('coin', 460, 14, 0);
    for (let b = 0; b < 3; b++) {
      const l = this.col(b), q = this.next(b), n = l.filter(o => save2.tree.includes(o.id)).length, x = this.at(b), on = b === this.b, y = on ? 42 : 48, just = this.done > 0 && on; c.fillStyle = on ? '#ffd84a' : INK; c.fillRect(x - 71, y - 2, 142, 176); c.fillStyle = '#fff4dc'; c.fillRect(x - 69, y, 138, 172); c.fillStyle = COL[b]; c.fillRect(x - 69, y, 138, 18); text(c, ['Здоровье', 'Удар', 'Друзья'][b], x, y + 5, '#ffffff', { align: 'center' });
      const o = just ? this.got : q; if (o) { const im = (o.id === 'pants' ? pantsImg() : propImg(o.ic, 0)), s = Math.min(2, 44 / im.width, 44 / im.height); c.drawImage(im, Math.round(x - im.width * s / 2), Math.round(y + 46 - im.height * s / 2), im.width * s, im.height * s); wrap(o.name, 16).slice(0, 2).forEach((t, i) => text(c, t, x, y + 76 + i * 10, '#d0386a', { align: 'center' })); wrap(o.d, 16).slice(0, 4).forEach((t, i) => text(c, t, x, y + 100 + i * 10, '#2a1c30', { align: 'center' })); if (just) text(c, 'КУПЛЕНО!', x, y + 146, '#3a7a4a', { align: 'center' }); else { const can = save2.rub >= o.c, w = String(o.c).length * 8 + 14; propAt('coin', x - w / 2 + 5, y + 149, 0); text(c, String(o.c), x - w / 2 + 14, y + 146, can ? '#3a7a4a' : '#b04a4a'); } } else { propAt('crate', x, y + 92); c.drawImage(ART.sloth[(this.t || 0) >> 5 & 1], Math.round(x - ART.sloth[0].width / 2), y + 78 - ART.sloth[0].height); wrap(l.every(o => save2.tree.includes(o.id)) ? 'Всё куплено. Сижу на пустом.' : 'Завоз после босса. Уже несу.', 16).forEach((t, i) => text(c, t, x, y + 114 + i * 11, '#3a7a4a', { align: 'center' })); }
      for (let i = 0; i < l.length; i++) { c.fillStyle = i < n ? COL[b] : '#d8c8b0'; c.fillRect(x - l.length * 6 + i * 12 + 2, y + 162, 8, 4); }
    }
    const q = this.next(this.b); text(c, !q || this.done > 0 ? '' : save2.rub >= q.c ? hintKeys('{a}: купить') : tr('Не хватает рублей: ') + (q.c - save2.rub), 240, 228, q && save2.rub >= q.c ? '#a8e85c' : '#ff9a8a', { align: 'center', shadow: INK }); text(c, hintKeys('{b}: на карту'), 240, 252, '#c8b8d8', { align: 'center' });
  },
};
addTR(`Иди по дорожке до босса. Проиграл мини-игру? Не беда, путь открыт.|Follow the path to the boss. Lost a mini-game? No matter, the way is open.|Sigue el camino hasta el jefe. ¿Perdiste un minijuego? No importa.
Сначала предыдущая точка|Previous stop first|Antes, el punto anterior
Купите что-нибудь. Рубли давят на лапу.|Buy something. The money's heavy.|Compre algo. El dinero pesa.
В меню открылись «Режимы». Там дерутся без повода. Я бы лёг.|"Modes" are open in the menu. People fight there for no reason. I'd lie down.|Hay «Modos» en el menú. Ahí se pelean sin motivo. Yo me tumbaría.
драка на ходу|brawl on the move|pelea en marcha
босс|boss|jefe
лавка|shop|tienda
ЛАВКА|SHOP|TIENDA
{ok}: играть|{ok}: play|{ok}: jugar
ПРОШЛИ!|WE MADE IT!|¡PASAMOS!
Хватает на: |Enough for: |Alcanza para: 
ТЕПЕРЬ С НАМИ|NOW WITH US|YA ES DE LOS NUESTROS
Подарок:|A gift:|Un regalo:
Позовёшь, прибежит. Не позовёшь, тоже.|Call, and they come running. Don't call, same thing.|Si llamas, viene corriendo. Si no llamas, también.
Привет!|Hi!|¡Hola!
Здоровье|Health|Salud
Удар|Punch|Golpe
Друзья|Friends|Amigos`);
addTR(`Глава |Chapter |Capítulo 
← → или палец: веди бригаду в те ворота, где число больше.|← → or finger: lead the crew through the gate with the bigger number.|← → o el dedo: lleva la cuadrilla a la puerta con el número mayor.
Огонь идёт сам.|They fire on their own.|Disparan solos.`);
addTR(`Глава |Chapter |Capítulo 
КУПЛЕНО!|BOUGHT!|¡COMPRADO!
Всё куплено|All bought|Todo comprado
{a}: купить|{a}: buy|{a}: comprar
Не хватает рублей: |Roubles short: |Faltan rublos: `);
addTR(`Из мини-игры: |From the mini-game: |Del minijuego: 
фляжки +|flasks +|petacas +
подмога|helper|ayudante`);
addTR(`НИКИТА 2|NIKITA 2|NIKITA 2
ПРОБКОВЫЙ СБОР|CORKAGE FEE|EL DESCORCHE
Драка с перерывом на жалобы|A brawl with breaks for complaining|Peleas con pausa para quejarse
Играть|Play|Jugar
Новая игра|New game|Nueva partida
Сложность: |Difficulty: |Dificultad: 
Трезвый|Sober|Sobrio
Навеселе|Tipsy|Achispado
В дрова|Hammered|Como una cuba
Игроков: двое|Players: two|Jugadores: dos
Игроков: один|Players: one|Jugadores: uno
Режимы|Modes|Modos
Первая игра|First game|Primer juego
Не надо|Never mind|Mejor no
Да, начать с нуля|Yes, start over|Sí, empezar de cero
Стереть прогресс?|Erase progress?|¿Borrar progreso?
стрелки|arrows|flechas
Скоро откроется|Opening soon|Abre pronto
Глава |Chapter |Capítulo 
драка|brawl|pelea
мини-игра|mini-game|minijuego
ВНИЗ|DOWN|ABAJO
ПОБЕДА!|VICTORY!|¡VICTORIA!
В ДРУГОЙ РАЗ|NEXT TIME|OTRA VEZ SERÁ
Рубли|Roubles|Rublos
Лучшее комбо|Best combo|Mejor combo
Падений|Falls|Caídas
Время|Time|Tiempo
Звезда: ни одного падения|Star: no falls at all|Estrella: sin caídas
Звезда: комбо подлиннее или меньше синяков|Star: longer combo or fewer bruises|Estrella: combo más largo o menos golpes
В бой: |For the fight: |Al combate: 
{b}: на карту|{b}: to the map|{b}: al mapa
Команда|Team|Equipo`);
for (const [k, v] of Object.entries({ gena: L('СМЕНА ОКОНЧЕНА!|SHIFT\'S OVER!|¡FIN DEL TURNO!'), vadim: L('ОБЕД ОПЛАЧЕН!|LUNCH PAID FOR!|¡COMIDA PAGADA!'), ivan: L('УТВЕРЖДЕНО! НАВЕРНОЕ|APPROVED! PROBABLY|¡APROBADO! SUPONGO'), kir: L('ЗАСЧИТАНО!|IT COUNTS!|¡CUENTA!'), ilia: L('БИЛЕТЫ КУПЛЕНЫ!|TICKETS BOOKED!|¡BILLETES COMPRADOS!'), bodryak: L('УСНУЛ!|ASLEEP!|¡DORMIDO!'), twin: L('ОБА НОЮТ!|BOTH MOANING!|¡SE QUEJAN DOS!') })) if (BossStage[k] && !BossStage[k].winText) BossStage[k].winText = v;

addTR(`Завоз после босса. Уже несу.|Restock after the boss. On my way.|Reponemos tras el jefe. Ya voy.
Всё куплено. Сижу на пустом.|All sold out. Sitting on nothing.|Todo vendido. Estoy sentado en nada.
В «Автоматах» новая дорога: Муром. Я проверил. Лёжа.|New road in the Arcade: Murom. I tested it. Lying down.|Nueva ruta en Recreativos: Múrom. La probé. Tumbado.
В «Автоматах» новая дорога: Барселона. Там ворота ездят. Я нет.|New road in the Arcade: Barcelona. The gates move. I don\'t.|Nueva ruta en Recreativos: Barcelona. Las puertas se mueven. Yo no.`);
