// Глава «Муром»: STAGES.torg (торговый ряд) и STAGES.oka (берег Оки). Весь уровень рядом Кирюшка и Иван (allies.js). Реплики: script-5-7.md, разделы 2, 3 и 19.
// Выходки арен: корзина сверху, экскурсия, ведро с сорокового этажа | рыбак и лодка, камень на распутье, гуси.
// Свои враги: vezh вежливый, eksk экскурсовод, byl былинный (разбег по полосе, потом устал), kalach калачница, ryazh ряженый в картонных латах.
{
  // --- Рисунок ---
  const flag = (f, h, a, col) => f.obj(h[0], h[1], a, 26, 40, 5, 34, s => { s.r(4, 2, 2, 36, '#c8a070'); s.r(6, 3, 16, 11, col); s.r(6, 12, 16, 2, '#a83038'); s.r(9, 6, 8, 2, '#fff6e4'); s.r(9, 9, 5, 1, '#fff6e4'); s.r(4, 1, 2, 2, '#ffe08a'); });
  const bark = (f, h, a) => f.obj(h[0], h[1], a, 24, 18, 4, 9, s => { s.r(2, 2, 19, 13, '#f0e0c0'); s.r(2, 2, 19, 1, '#fff6e4'); s.r(2, 14, 19, 1, '#b89068'); s.r(1, 1, 2, 15, '#d8b888'); s.r(20, 1, 2, 15, '#d8b888'); for (let i = 0; i < 4; i++) s.r(5, 4 + i * 3, 12 - i % 2 * 3, 1, '#8a5a40'); });
  const suit = (T, SK, a, b, line) => ({ skin: SK, coat: T(a), line, stripe: line, legStripe: line, legs: T(b), shoe: T('#e8e8f4'), sole: '#8a90b0' });
  enemyArt.add('vezh', (K, { T, SK, SK2, face, trap }) => ({ ...K.gop, items() {},
    vars: [{ ...suit(T, SK, '#34589c', '#34589c', '#f4f6ff'), hair: '#5a3420', tie: '#e04848' }, { ...suit(T, SK2, '#8c3c58', '#3c3c54', '#ffe8c0'), hair: '#1c1820', tie: '#f0c040' }, { ...suit(T, SK, '#3c8470', '#3c8470', '#f4f6ff'), hair: '#c88a40', tie: '#5a48a0' }],
    body(o, V, P, n) { const c = V.coat; trap(o, -n, 7, 1, 6, c, 1); o.poly([[-2, -n], [6, -n], [2, -n + 8]], '#fff6e4'); o.r(-6, 0, 13, 2, c[1]).r(-7, -n + 6, 6, 1, V.line).r(-7, -n + 8, 7, 1, V.line); o.poly([[-2, -n], [2, -n + 2], [-2, -n + 4]], V.tie).poly([[7, -n], [2, -n + 2], [7, -n + 4]], V.tie).r(1, -n + 1, 2, 2, INK); },
    head(o, V, ex) { o.r(-8, -5, 4, 7, V.hair); face(o, { skin: V.skin, brow: V.hair, glasses: '#3a3448' }, ex); o.r(-8, -6, 4, 6, V.hair).e(-1, -9, 9, 4, V.hair).r(-3, -9, 11, 3, V.hair).l(2, -12, 5, -7, V.skin[1]); },
    over: { ...K.gop.over, idle: [{ hA: [2, 9], hB: [7, 9] }, { hA: [2, 9], hB: [7, 9] }], hurt: [{}], fall: [{}], down: [{}], dance: [{}, {}] } }));
  enemyArt.add('eksk', (K, { T, SK, SK2, face, trap }) => ({ ...K.gop, items(f, st) { if (st === 1 && f.P.fl !== null) flag(f, f.B, f.P.fl || 0, f.V.flag); },
    vars: [{ ...suit(T, SK, '#d87830', '#4c5474', '#fff6e4'), cap: T('#f0e4c0'), hair: '#5a3420', flag: '#e84848' }, { ...suit(T, SK2, '#3c94b8', '#54485c', '#fff6e4'), cap: T('#f4c848'), hair: '#1c1820', flag: '#38a068' }, { ...suit(T, SK, '#7c9c3c', '#4c5474', '#fff6e4'), cap: T('#e8a0a8'), hair: '#c88a40', flag: '#5868d0' }],
    body(o, V, P, n) { const c = V.coat; trap(o, -n, 7, 1, 6, c, 1); o.r(-6, 0, 13, 2, c[1]).r(-7, -n + 6, 15, 1, V.line); o.l(-3, -n, 2, -n + 7, '#e84848').l(6, -n, 3, -n + 7, '#e84848').r(-1, -n + 7, 7, 6, INK).r(0, -n + 8, 5, 4, '#fff6e4').r(1, -n + 9, 2, 2, '#e8a078'); },
    head(o, V, ex) { const h = V.cap; o.r(-8, -4, 4, 6, V.hair); face(o, { skin: V.skin, brow: V.hair, thick: 1 }, ex); o.r(-8, -5, 3, 5, V.hair); o.e(-1, -10, 8, 5, h[0], h[1], h[2]).r(-13, -8, 26, 2, h[0]).r(-12, -6, 24, 1, h[1]).r(-8, -9, 15, 2, '#c84848'); },
    over: { idle: [{ hA: [-6, 12], hB: [11, 3] }, { hA: [-6, 12], hB: [11, 2] }], walk: [0, 1, 2, 3].map(i => ({ hB: [11, 3 + (i & 1)], fl: 8 })), wind: [{ hB: [2, -13], fl: -30 }, { hB: [-3, -14], fl: -50 }], hit: [{ hB: [18, 4], fl: 80, hA: [-8, 8] }, { hB: [17, 6], fl: 95, hA: [-8, 8] }], hurt: [{ fl: 40 }], fall: [{ fl: null }], down: [{ fl: null }], dance: [{ fl: -20 }, { fl: 25 }] },
    extra: { point: [{ fA: [-5, 0], fB: [4, 0], hA: [-17, 1], hB: [8, -13], fl: -8, oA: 1, ex: 'yell', eA: -1 }, { fA: [-5, 0], fB: [4, 0], hA: [-18, 0], hB: [8, -14], fl: 10, oA: 1, ex: 'smile', eA: -1 }] } }));
  enemyArt.add('byl', (K, { T, SK, SK2, face, trap }) => ({ ...K.gop,
    vars: [{ ...suit(T, SK, '#b83844', '#34344c', '#ffe08a'), beard: T('#8a5230'), cape: T('#3c5cb0') }, { ...suit(T, SK2, '#2c6c9c', '#2c6c9c', '#ffe08a'), beard: T('#3a2c34'), cape: T('#c84a38') }, { ...suit(T, SK, '#4c8048', '#4c4058', '#ffe08a'), beard: T('#d89848'), cape: T('#8c3c90') }],
    items(f, st) { if (st === 0 && f.P.cape !== null) { const [x, y] = f.nk, q = f.P.cape || 0, k = f.V.cape; f.layer(L => { L.poly([[x - 6, y], [x + 3, y], [x - 4 - q * .4, y + 26], [x - 17 - q, y + 22 - q * .5]], k[0]); L.poly([[x - 6, y], [x - 3, y], [x - 12 - q, y + 23 - q * .4], [x - 17 - q, y + 22 - q * .5]], k[1]); }); } },
    body(o, V, P, n) { const c = V.coat; trap(o, -n, 7, 1, 6, c, 1); o.r(2, -n + 2, 1, n - 1, V.line).r(-6, 0, 13, 2, c[1]).r(-7, -n + 6, 15, 1, V.line).r(-7, -n + 8, 15, 1, V.line).e(5, -n + 1, 2, 2, '#ffd040', '#b87828'); },
    head(o, V, ex) { const b = V.beard; face(o, { skin: V.skin, brow: b[1], thick: 1, under(o) { o.e(1, 9, 8.4, 6, b[0], b[1], b[2]).r(-7, 2, 3, 7, b[0]); o.r(-3, 3, 11, 1, V.skin[0]); } }, ex); // шлем из сувенирной лавки
      const M = ['#b8c4dc', '#7c88ac', '#f4f8ff']; o.r(-10, -3, 4, 9, M[1]).e(-1, -8, 10, 5.4, M[0], M[1], M[2]).r(-11, -7, 21, 3, '#e8b040').r(-11, -5, 21, 1, '#a86c28').poly([[-8, -11], [6, -11], [-1, -22]], M[0]).l(-1, -20, 5, -11, M[1], 2).l(-3, -17, -6, -12, M[2]).r(-2, -24, 2, 4, '#e8b040').r(8, -5, 2, 6, M[1]); },
    over: { ...K.gop.over, idle: [{ hA: [-7, 7], hB: [10, 7], eA: -1 }, { hA: [-7, 7], hB: [10, 7], eA: -1 }], walk: [0, 1, 2, 3].map(i => ({ cape: 5 + (i & 1) * 3, lean: 7 })), hurt: [{ cape: 6 }], fall: [{ cape: null }], down: [{ cape: null }], dance: [{ cape: 8 }, { cape: -2 }] } }));
  enemyArt.add('kalach', (K, { T, SK, SK2 }) => ({ ...K.tray, vars: K.tray.vars.map((v, i) => ({ ...v, skin: i ? SK2 : SK, coat: T(['#c83c44', '#3c78b0', '#d88830'][i]), apron: T('#fff0dc'), scarf: T(['#f0e4d0', '#e8c050', '#c84858'][i]), sleeve: T('#fff0dc'), dot: '#e04848' })),
    head(o, V, ex, P) { K.tray.head(o, V, ex, P); const k = ['#d83c48', '#ffe08a', '#3c88c0']; for (let x = -11; x <= 9; x++) { const h = Math.round(Math.sqrt(1 - ((x + 1) / 11) ** 2) * 13); if (h > 0) o.r(x, -8 - h, 1, h, k[0]).p(x, -8 - h, k[1]).p(x, -9, k[1]); } for (const [x, y] of [[-6, -13], [-1, -16], [4, -13], [-1, -12]]) o.r(x, y, 2, 2, x === -1 ? k[1] : k[2]); } }));
  const CARD = ['#d8a868', '#a87844', '#f4cc90', '#6a4630'];
  enemyArt.add('ryazh', (K, { trap }) => ({ ...K.loader,
    body(o, V, P, n) { K.loader.body(o, V, P, n); trap(o, -n + 2, 13, 1, 13, CARD, 2); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) o.r(-11 + i * 4 + (j & 1) * 2, -n + 6 + j * 4, 3, 1, CARD[3]).p(-12 + i * 4 + (j & 1) * 2, -n + 5 + j * 4, CARD[3]); o.r(-13, -5, 27, 3, '#e8e0d0').r(-13, -3, 27, 1, '#b8a890').r(3, -n + 4, 9, 6, '#fff6e4').r(4, -n + 6, 6, 1, '#d04848').r(4, -n + 8, 4, 1, '#d04848'); },
    head(o, V, ex, P) { K.loader.head(o, V, ex, P); o.r(-9, -8, 19, 4, CARD[0]).r(-9, -5, 19, 1, CARD[1]).poly([[-9, -8], [9, -8], [0, -21]], CARD[0]).l(1, -19, 8, -8, CARD[1], 2).l(-1, -18, -7, -9, CARD[2]).r(-1, -24, 2, 4, '#d04848').r(-3, -13, 6, 2, '#e8e0d0'); } }));
  enemyArt.add('ryazh2', K => K.loader);
  // Древний муромлянин: рубаха с вышивкой, борода, береста
  enemyArt.add('murom', (K, { T, SK, SK2, face, trap }) => ({ dim: { ...K.gop.dim }, mood: 'calm',
    vars: [{ skin: SK, coat: T('#f4ead8'), hair: '#d8d4dc', beard: T('#dcd8e0'), legs: T('#7a6a88'), shoe: T('#c8a060'), hat: T('#8a5a40'), trim: '#d84048' }, { skin: SK2, coat: T('#e8d4a8'), hair: '#8a5230', beard: T('#a86838'), legs: T('#54688c'), shoe: T('#c8a060'), hat: null, trim: '#3c68b0' }, { skin: SK, coat: T('#d8e4e8'), hair: '#5a4650', beard: T('#6c5660'), legs: T('#8a6048'), shoe: T('#c8a060'), hat: T('#b84848'), trim: '#c83c44' }],
    body(o, V, P, n) { const c = V.coat; trap(o, -n, 7, 6, 9, c, 1); o.r(-9, 4, 19, 2, V.trim).r(-7, -2, 15, 2, V.trim).r(3, -n, 2, 8, V.trim); for (let i = 0; i < 6; i++) o.p(-8 + i * 3, 5, '#fff6e4'); o.r(6, -1, 1, 6, V.trim); },
    head(o, V, ex) { const b = V.beard; o.r(-8, -6, 4, 9, V.hair); face(o, { skin: V.skin, brow: b[1], thick: 1, under(o) { o.e(1, 11, 7.6, 9, b[0], b[1], b[2]).r(-7, 2, 3, 7, b[0]); o.r(-3, 3, 11, 1, V.skin[0]); } }, ex); o.e(-1, -8, 9.4, 4, V.hair).r(-9, -7, 4, 8, V.hair); if (V.hat) o.e(-1, -10, 8.4, 5, V.hat[0], V.hat[1], V.hat[2]).r(-10, -8, 19, 3, '#e8dcc8').r(-10, -6, 19, 1, '#b8a48c'); else o.r(-9, -7, 18, 1, '#c84848'); },
    items(f, st) { if (st === 3 && f.P.bk !== null) bark(f, [f.nk[0] + 7, f.nk[1] + 10 + (f.P.bk || 0)], f.P.ba || 0); },
    over: { idle: [{ hA: [4, 10], hB: [17, 10], hd: [1, 1] }, { hA: [4, 10], hB: [17, 10], hd: [1, 1] }], ...Object.fromEntries(['walk', 'wind', 'hit', 'hurt', 'fall', 'down', 'dance'].map(k => [k, [{ bk: null }, { bk: null }, { bk: null }, { bk: null }]])) },
    extra: { shock: [{ fA: [-5, 0], fB: [4, 0], hA: [2, 7], hB: [16, 6], bk: -4, ba: -14, ex: 'o', hd: [0, -1] }], sit: [{ squat: 1, ll: 7, fA: [-7, 0], fB: [6, 0], x: -2, y: 5, lean: 6, hA: [8, 7], hB: [11, 6], bk: null }], situp: [{ squat: 1, ll: 7, fA: [-7, 0], fB: [6, 0], x: -2, y: 5, lean: -8, hA: [8, -6], hB: [12, -8], bk: null, ex: 'yell' }] } }));

  // --- Поведение ---
  Object.assign(FOE, {
    vezh: { hp: 27, sp: 1.25, reach: 30, cd: 80, w: 9, ht: 44, coins: 2, flank: true, atk: { wind: 26, act: [0, 5], d: 22, box: [0, 36], dmg: 7, kb: 1.4, stun: 18, lunge: 1.6 } },
    eksk: { hp: 38, sp: 1.15, reach: 34, cd: 105, w: 9, ht: 48, coins: 4, atk: { wind: 30, act: [0, 5], d: 26, box: [0, 46], dmg: 9, kb: 2.4, up: 2.2, lunge: 1.2 } },
    byl: { hp: 36, sp: 1.2, reach: 32, cd: 95, w: 10, ht: 50, coins: 3, atk: { wind: 28, act: [0, 5], d: 24, box: [0, 38], dmg: 9, kb: 2, up: 2.2, lunge: 1.8 } },
    kalach: { ...FOE.tray, hp: 24 }, ryazh: { ...FOE.loader, hp: 62, armor: 28 }, ryazh2: { ...FOE.loader, hp: 62, armor: 0 },
  });
  // Крики: say сам по себе, hit задели, ko упал. Показывает их barkOf
  const CRY = {
    vezh: { say: [L0('Вам не больно? А так?|Does it hurt? How about now?|¿Le duele? ¿Y así?'), L0('После вас! На!|After you! Take that!|¡Usted primero! ¡Toma!'), L0('Разрешите ударить? Спасибо!|May I hit you? Thank you!|¿Me permite pegarle? ¡Gracias!'), L0('Простите, кулак сорвался!|So sorry, my fist slipped!|¡Perdón, se me fue el puño!')], hit: [L0('Спасибо! Очень сильно!|Thank you! Very strong!|¡Gracias! ¡Muy fuerte!'), L0('Ай! Прошу прощения за «ай»!|Ow! Do forgive the "ow"!|¡Ay! ¡Disculpe usted el «ay»!'), L0('Ой! Поклон вашей маме!|Oof! My regards to your mother!|¡Uf! ¡Recuerdos a su madre!'), L0('Благодарю, мне хватит!|Thank you, I\'m quite full!|¡Gracias, ya estoy servido!')], ko: [L0('Не провожайте…|I\'ll see myself out…|No me acompañe…'), L0('Был рад… знакомству…|Lovely… to meet you…|Un placer… conocerle…'), L0('Всего… вам… доброго…|Do have… a nice… day…|Que tenga… un buen… día…')] },
    eksk: { say: [L0('Слева Ока. Справа я!|River on the left. Me on the right!|¡A la izquierda, el río! ¡A la derecha, yo!'), L0('Кулак! Десятый век! Подлинник!|A fist! Tenth century! Original!|¡Un puño! ¡Siglo diez! ¡Original!'), L0('Вход бесплатный! Выход платный!|Entry\'s free! Exit isn\'t!|¡Entrar es gratis! ¡Salir no!'), L0('Группа, не отстаём от драки!|Group, keep up with the fight!|¡Grupo, no se pierdan la pelea!')], hit: [L0('Экспонаты не трогать!|Don\'t touch the exhibits!|¡No toquen las piezas!'), L0('Руками не трогать! И ногами!|No hands! And no feet!|¡Sin manos! ¡Y sin pies!'), L0('Осторожно! Я памятник!|Careful! I\'m a listed building!|¡Cuidado! ¡Soy patrimonio!')], ko: [L0('Музей закрыт…|Museum\'s closed…|El museo cierra…'), L0('А здесь… у нас… пол…|And here… we have… the floor…|Y aquí… tenemos… el suelo…')] },
    byl: { say: [L0('Гой еси! А мелочь еси?|Hail! Got change?|¡Salud! ¿Y suelto?'), L0('Долго ли, коротко ли, а отдай!|Long story short: hand it over!|¡Érase una vez que me lo das!'), L0('Жили-были! Теперь плати!|Once upon a time! Now pay up!|¡Había una vez! ¡Ahora paga!')], hit: [L0('Ой! В сказке не так было!|Ow! That\'s not how the tale goes!|¡Ay! ¡En el cuento no era así!'), L0('Ой ты гой! Ой-ой-ой!|Hail and well— ow, ow, ow!|¡Oh, noble…! ¡Ay, ay, ay!')], ko: [L0('Тут и сказочке…|The end…|Y colorín colorado…'), L0('И я там был… и мне хватило…|And I was there… I\'ve had enough…|Y yo estuve allí… y tuve bastante…')] },
    kalach: { say: [L0('Калач вчерашний! Зато какой был!|Yesterday\'s bread! It was great then!|¡Pan de ayer! ¡Ayer estaba buenísimo!'), L0('Дырка бесплатно!|The hole is free!|¡El agujero es gratis!'), L0('Не хочешь калач? Дам леща!|No bread? Try a knuckle sandwich!|¿No quieres pan? ¡Toma torta!')], hit: [L0('Мятые не меняю!|You squash it, you buy it!|¡Si lo aplasta, lo paga!'), L0('А калачи-то за что?!|What did the bread ever do?!|¿¡Y el pan qué culpa tiene!?')], ko: [L0('Ушла на перерыв…|Gone on break…|Me voy al descanso…'), L0('Касса… не работает…|This till… is closed…|Caja… cerrada…')] },
    ryazh: { say: [L0('Фото сто рублей! С ударом двести!|Photo: 100! With a punch: 200!|¡Foto, cien! ¡Con puñetazo, doscientos!'), L0('Сейчас рыцарь! По выходным заяц!|Knight today! Bunny on weekends!|¡Hoy caballero! ¡El finde, conejo!'), L0('У меня смена до шести!|My shift ends at six!|¡Mi turno acaba a las seis!')], hit: [L0('Осторожно! Картон!|Careful! It\'s cardboard!|¡Cuidado! ¡Es cartón!'), L0('Не гни! Мне это сдавать!|Don\'t bend it! It\'s a rental!|¡No lo dobles! ¡Es alquilado!')], ko: [L0('За латы залог внесён…|I left a deposit on this armour…|Dejé fianza por la armadura…'), L0('Скажите детям… я победил…|Tell the kids… I won…|Decid a los niños… que gané…')] },
  }; CRY.ryazh2 = CRY.ryazh; Object.assign(BARK, CRY);
  const heard = new Map(), inTurn = a => { const i = (heard.has(a) ? heard.get(a) + 1 : 0) % a.length; heard.set(a, i); return a[i]; }; // по кругу, без повтора подряд
  const TOLD = [L0('Скоро сказка сказывается! На!|Once upon a time! Take that!|¡Érase una vez! ¡Toma!'), L0('Конь в ремонте! Я сам!|Horse is at the garage! I\'ll run!|¡El caballo está en el taller! ¡Voy yo!'), L0('Тыгыдык! Тыгыдык!|Clip-clop! Clip-clop!|¡Tacatá! ¡Tacatá!'), L0('Три года разбегался! Лови!|Three years\' run-up! Catch!|¡Tres años cogiendo carrera! ¡Va!'), L0('Разойдись! Былина идёт!|Make way! Legend coming through!|¡Paso! ¡Que pasa la leyenda!')];
  Object.assign(KILL_TIP, { byl: L('Былинный: сойди с полосы, он устанет|Epic One: leave his lane, he gets tired|Legendario: sal de su carril y se cansará'), ryazh: L('Ряженый: латы картонные, боятся воды|Fake knight: cardboard fears water|Caballero: su cartón teme el agua'), kalach: KILL_TIP.tray });
  // Одна выноска врага за раз
  const chat = (e, s, n = 80) => { if (W.t < (W.flags.chat || 0)) return false; W.flags.chat = W.t + n + 60; sayUp(e, Array.isArray(s) ? pick(s) : s, n); return true; };
  const nik = (key, s) => { if (W.flags['nik' + key]) return; W.flags['nik' + key] = 1; const h = W.heroes.find(live); if (h) sayUp(h, s, 130); };
  const breakArmor = (e, s) => { e.kind = 'ryazh2'; e.armor = 0; e.st = 'dizzy'; e.t = 0; e.dizzy = 110; e.y = 0; e.tok = false; Sound.sfx.crash2(); shake(5); for (let i = 0; i < 5; i++) fx('smash', e.x - 16 + i * 8, 20 + i * 6, e.z + 1, 20, { name: 'crate' }); if (s) fx(s, e.x, 84, e.z, 70, { txt: '#ffd84a' }); };

  function stepByl(e) {
    if (e.st === 'bogw') { e.t++; e.vx = e.vz = 0; if (e.t === 1) { Sound.sfx.boing(); if (W.t > (W.flags.told || 0) && !W.ents.some(q => q.bub)) { W.flags.told = W.t + 400; sayUp(e, inTurn(TOLD), 80); } } if (e.t > 14 && e.t % 6 === 0) puff(e.x - e.face * 8, e.z, 0, 1); if (e.t >= Math.round(54 * [1.25, 1, .85][W.diff])) { e.st = 'bog'; e.t = 0; e.seen = {}; Sound.sfx.dash(); } return; }
    if (e.st === 'bog') {
      e.t++; e.vx = e.face * 4; e.vz = 0; e.walk += 4; strike(e, { box: [-6, 22], y: [0, 34], dz: 8, dmg: 10, kb: 3, up: 3, stop: 6 }); if (e.t % 4 === 0) puff(e.x - e.face * 12, e.z, 0, 1);
      aside(e, 90); // свои расступаются
      if (e.t > 100 || (e.face < 0 ? e.x < W.cam + 30 : e.x > W.cam + VW - 30)) { e.st = 'dizzy'; e.t = 0; e.dizzy = 120; e.vx = 0; e.tok = false; e.cd = 120; Sound.sfx.slam(); shake(3); fx('БУМ!', e.x, e.ht + 18, e.z, 50, { txt: '#ffd84a' }); puff(e.x, e.z, 0, 5); } return;
    }
    const was = e.st; stepFoe(e); if (was === 'walk' && e.st === 'wind' && (!e.told || rng() < .5)) { e.told = 1; e.st = 'bogw'; e.t = 0; W.flags.bogs = (W.flags.bogs || 0) + 1; }
  }
  const DRAW_AS = { bogw: 'wind', bog: 'walk', lift: 'walk', tour: 'walk' };
  function drawMur(e, x, y) {
    if (e.st === 'bogw' && (W.t >> 2) & 1) { c.fillStyle = 'rgba(255,70,40,.5)'; c.fillRect(e.face > 0 ? x : 0, y - 7, e.face > 0 ? VW - x : x, 14); text(c, e.face > 0 ? '→' : '!', clamp(x + e.face * 40, 8, VW - 16), y - 4, '#fff4dc', { shadow: INK }); }
    if (e.st === 'guide') { const a = enemyArt(e.kind, e.variant); drawSpr(a.extra.point[(e.t >> 4) & 1], x, y, a.ax, a.ay, e.face, e.flash > 2); bar(x - 12, y - e.ht - 9, 24, 2, e.hp / e.max, '#ff5a4a'); return; }
    const s = e.st, as = DRAW_AS[s]; if (as) e.st = as; const tip = W.flags.quiet > W.t && s === 'walk' && (W.t >> 3) & 1 ? 2 : 0; drawFoe(e, x, y - tip); e.st = s;
  }
  const hush = no => { if (!no && !W.ents.some(q => q.bub)) return; W.barkAt = Math.max(W.barkAt || 0, W.t + 2); for (const e of W.ents) if (e.bark > 0 && e.bark < 3) e.bark = 40; }; // кто-то уже говорит: остальные ждут
  function manners() {
    hush(W.flags.quiet > W.t || W.flags.fishSay && W.t - W.flags.fishSay.t < W.flags.fishSay.n);
    for (const e of W.ents) {
      if (e.team !== 'e' || !CRY[e.kind]) continue; if (!e.mur) { e.mur = 1; e.draw = drawMur; if (e.kind === 'byl') e.step = stepByl; }
      if (e.st === 'tour' && e.t > (e.tourN || 110)) { e.st = 'walk'; e.t = 0; e.cd = Math.max(e.cd, 30); }
      if (e.kind === 'ryazh' && !(e.armor > 0)) breakArmor(e, 'КАРТОН!');
    }
    if (W.by && W.by.vezh) nik('polite', L('Меня грабят на «вы»!|I\'m being mugged so politely!|¡Me atracan de usted!')); if (Allies.all().some(a => a.rest && a.t > 60)) nik('lazy', L('Друзья, а вы бить пробовали?!|Friends! Have you tried hitting?!|¡Amigos! ¿¡Y si pegáis!?'));
  }
  const freeze = (list, n, f) => { for (const e of list) if (['walk', 'wind'].includes(e.st) && !e.y) { e.st = 'tour'; e.t = 0; e.tourN = n; if (f) e.face = f; e.vx = e.vz = 0; e.tok = false; } };

  // --- Корзина на верёвке: волна спускается с сорокового этажа ---
  function basketStep(bx, z) {
    const f = W.flags, L0 = W.ents.filter(e => e.lift0 && live(e)); if (L0.length && !f.lift) { f.lift = { y: 200, x: W.lock.x + bx, z, up: 0 }; Sound.sfx.tape(); }
    const q = f.lift; if (!q) return; if (q.up) { q.y += 2.4; if (q.y > 230) f.lift = null; return; }
    q.y = Math.max(0, q.y - 1.5); if (q.y > 20 && W.t % 26 === 0) Sound.sfx.tick();
    L0.forEach((e, i) => { if (!e.inLift) { e.inLift = 1; e.st = 'lift'; e.t = 0; e.fixed = true; e.vx = e.vz = 0; e.tok = false; } e.x = q.x + (i ? 11 : -11); e.z = z; e.y = q.y + 3; e.face = -1; e.inv = 2; });
    if (q.y <= 0) { for (const e of L0) { e.lift0 = 0; e.fixed = false; e.y = 0; e.inv = 0; e.st = 'walk'; e.t = 0; e.cd = 50; e.vx = -1; } q.up = 1; puff(q.x, z, 0, 6); Sound.sfx.land(); shake(2); }
  }
  const basketSpr = () => { const q = W.flags.lift; if (!q) return []; const front = (x, y) => { c.fillStyle = INK; c.fillRect(x - 27, y - 17, 54, 19); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { c.fillStyle = (i + j) & 1 ? '#d8a860' : '#b07c40'; c.fillRect(x - 26 + i * 6 - (i === 8 ? 2 : 0), y - 16 + j * 4, 6, 4); } c.fillStyle = '#f4cc90'; c.fillRect(x - 28, y - 19, 56, 4); c.fillStyle = INK; c.fillRect(x - 28, y - 15, 56, 1); }, back = (x, y) => { c.fillStyle = INK; for (const s of [-1, 1]) for (let i = 0; i < 52; i++) c.fillRect(Math.round(x + s * (26 - i * .5)), y - 18 - i, 2, 1); c.fillStyle = '#e8dcc0'; c.fillRect(x - 1, -10, 2, Math.max(0, y - 58)); c.fillStyle = '#6a4630'; c.fillRect(x - 26, y - 20, 52, 6); };
    return [{ x: q.x, z: q.z - .2, y: q.y, draw: (x, y) => back(Math.round(x), Math.round(y)) }, { x: q.x, z: q.z + .2, y: q.y, draw: (x, y) => front(Math.round(x), Math.round(y)) }]; };

  // --- Экскурсия: гид машет флажком, и вся группа послушно смотрит налево ---
  const LEFT = L('Посмотрите налево!|Look to your left!|¡Miren a la izquierda!'), NICE = L('А слева правда красиво!|It IS nice on the left!|¡Pues la izquierda es bonita!');
  function tourStep() {
    const f = W.flags, g = foes().find(e => e.kind === 'eksk'), rest = foes().filter(e => e.kind !== 'eksk'); f.tourT = (f.tourT || 0) + 1;
    if (!f.ivLook) { f.ivLook = 1; Allies.look(-1, { ivan: 300 }); freeze(rest, 70, -1); } if (f.tourT === 170 && f.ivLook === 1) { f.ivLook = 2; Allies.say('ivan', NICE, 130); }
    if (g) f.hadGuide = 1; else if (f.hadGuide) { f.hadGuide = 0; for (const e of rest) if (!['fall', 'down', 'grabbed', 'getup'].includes(e.st) && !e.y && !e.armor) { ponder(e, 110); } if (rest.length) Sound.sfx.boo(); } // гида уложили: группа потерялась
    if (!g) return;
    if (g.st === 'guide') { g.vx = g.vz = 0; if (g.t === 24) { freeze(rest, 110, -1); rest.slice(0, 3).forEach((e, i) => fx(['О-О-О!', 'А-А-А!', 'КРАСОТА!'][i], e.x, e.ht + 18 + i * 9, e.z, 60, { txt: '#8ae0ff' })); Allies.look(-1); Sound.sfx.cheer(.6); } if (g.t >= 96) { f.chat = 0; chat(g, CRY.eksk.say[0], 90); g.st = 'walk'; g.t = 0; g.cd = 0; } return; }
    if (f.tourT > 330 && g.st === 'walk' && rest.some(e => e.st === 'walk') && Math.abs(g.x - W.cam - VW / 2) < 200) { f.tourT = 0; f.ivLook = 2; g.st = 'guide'; g.t = 0; g.tok = false; g.vx = g.vz = 0; sayUp(g, LEFT, 90); f.chat = W.t + 90; }
  }

  // --- Ведро с сорокового этажа: летит долго, все успевают посмотреть наверх ---
  const SORRY = [L('ОПЯТЬ Я-А-А!|ME AGAI-I-IN!|¡OTRA VEZ YO-O-O!'), L('ИЗВИНИ-И-ИТЕ!|SO-O-ORRY!|¡PERDÓ-Ó-ÓN!')];
  function bucketStep(every) {
    const f = W.flags; if (!foes().length || W.t % every !== every - 1 || f.bucket) return; const h = hero(), x = clamp(h.x + (rng() - .5) * 60, W.cam + 50, W.cam + VW - 50), z = clamp(h.z + (rng() - .5) * 16, 8, DEPTH - 8), warn = 96;
    f.shoutN = (f.shoutN || 0) + 1; f.shout = { x, t: W.t, n: 80, s: f.shoutN < 3 ? 'ПОБЕРЕГИ-И-ИСЬ!' : SORRY[f.shoutN - 3 & 1] }; Sound.sfx.boing();
    f.bucket = zone({ x, z, rx: 34, rz: 14, warn, act: 5, after: 60, h: 90, dmg: 6, team: 'any', draw(q, X, Y) { const k = Math.min(1, q.t / q.warn); if (q.t <= q.warn) { c.globalAlpha = .3 + .15 * Math.sin(q.t * .3); c.fillStyle = '#3c90e0'; ell(X, Y, q.rx, q.rz); c.globalAlpha = .45; ell(X, Y, q.rx * k, q.rz * k); c.globalAlpha = 1; } else { c.globalAlpha = clamp(1 - (q.t - q.warn) / 64, 0, .6); c.fillStyle = '#7cc8f0'; ell(X, Y, q.rx + 6, q.rz + 2); c.globalAlpha = 1; } },
      onFire(q) { f.bucket = null; shake(5); Sound.sfx.slam(); Sound.sfx.drink(); fx('ring', q.x, 0, q.z, 18); for (let i = 0; i < 22; i++) fx('drop', q.x + (rng() - .5) * 40, 6 + rng() * 26, q.z, 26, { vx: (rng() - .5) * 4, vy: 1 + rng() * 2 }); },
      onHit(e) { if (e.kind === 'ally' || e.part) return false; fx('ХОЛОДНАЯ!', e.x, e.ht + 16, e.z, 60, { txt: '#8ae0ff' }); if (e.team === 'h') { hurt(e, { dmg: 6, dir: 1, kb: .5, stun: 24, stop: 4, type: 'water' }); return false; } if (e.kind === 'ryazh') { breakArmor(e, 'КАРТОН РАЗМОК!'); return false; } if (['fall', 'down', 'getup', 'grabbed'].includes(e.st)) return false; e.st = 'dizzy'; e.t = 0; e.dizzy = 120; e.y = 0; e.tok = false; e.vx = e.vz = 0; return false; } });
  }
  const bucketSpr = () => { const q = W.flags.bucket; if (!q || q.t < q.warn - 46) return []; return [{ x: q.x, z: q.z + .5, y: (q.warn - q.t) * 5.2, draw: (x, Y) => { x = Math.round(x); Y = Math.round(Y); c.fillStyle = '#7cc8f0'; for (let i = 0; i < 5; i++) c.fillRect(x - 8 + i * 4, Y - 34 - (i * 7 + W.t * 3) % 16, 3, 12); c.fillStyle = INK; c.fillRect(x - 10, Y - 20, 20, 18); c.fillStyle = '#b07c4c'; c.fillRect(x - 9, Y - 19, 18, 16); c.fillStyle = '#d09c64'; c.fillRect(x - 9, Y - 19, 3, 16); c.fillStyle = '#8a9098'; c.fillRect(x - 9, Y - 15, 18, 2); c.fillRect(x - 9, Y - 7, 18, 2); } }]; };

  // --- Рыбак: сидит спиной к драке. «Тише вы!» — и все дерутся на цыпочках, пока кто-нибудь не чихнёт ---
  for (const k in Sound.sfx) { const f = Sound.sfx[k]; Sound.sfx[k] = (...a) => { if (scene === Brawl && W.flags && W.flags.quiet > W.t && !talk.length && !paused) { if (k !== 'tick' && W.t % 3 === 0) f0(); return; } f(...a); }; } const f0 = () => { const q = W.flags.quiet; W.flags.quiet = 0; Sound.sfx.tick(); W.flags.quiet = q; };
  const FX = 246, FZ = 36;
  function fisherStep() {
    const f = W.flags, q = f.fish = f.fish || { t: 0 }; if (!foes().length && q.t < 210) return; q.t++;
    if (q.t === 200) { f.fishSay = { s: L('Тише вы! Клюёт!|Quiet! I\'ve got a bite!|¡Silencio! ¡Que pican!'), t: W.t, n: 110 }; f.chat = W.t + 110; Sound.sfx.boing(); }
    if (q.t === 214) { f.quiet = W.t + 250; f.foeSlow = W.t + 250; } if (q.t === 300) { const e = foes().find(e => e.kind === 'vezh') || foes()[0]; f.chat = 0; if (e) chat(e, L('(шёпотом) Извините. На!|(whispers) Sorry. Take that!|(susurra) Perdón. ¡Toma!'), 90); } if (q.t === 384) { const h = W.heroes.find(live); if (h) sayUp(h, L('(шёпотом) Ай.|(whispers) Ow.|(susurra) Ay.'), 70); }
    if (q.t === 464) { f.quiet = f.foeSlow = 0; const a = Allies.get('ivan'); if (a && !a.rest) { a.st = 'sneeze'; a.t = 0; fx('АПЧХИ!', a.x + a.face * 16, 80, a.z, 60, { txt: '#8ae0ff' }); } shake(6); Sound.sfx.slam(); for (const e of foes()) if (e.st === 'walk') { e.st = 'dizzy'; e.t = 0; e.dizzy = 60; e.vx = e.vz = 0; e.tok = false; } }
    if (q.t === 530) { f.fishSay = { s: L('Правый! Дождался!|A right one! At last!|¡El derecho! ¡Por fin!'), t: W.t, n: 170 }; f.chat = W.t + 170; Sound.sfx.win(); }
  }
  const lapot = (x, y) => { c.fillStyle = INK; c.fillRect(x - 9, y - 7, 19, 9); c.fillRect(x - 9, y - 11, 9, 6); for (let i = 0; i < 4; i++) { c.fillStyle = i & 1 ? '#e8c070' : '#c09048'; c.fillRect(x - 8 + i * 4, y - 6, 4, 7); } c.fillStyle = '#e8c070'; c.fillRect(x - 8, y - 10, 7, 4); c.fillStyle = INK; c.fillRect(x - 6, y - 8, 4, 2); };
  const fisherSpr = () => { if (FX - W.cam < -80) return []; const q = W.flags.fish || { t: 0 }, got = q.t >= 530, bite = q.t >= 200 && !got, a = enemyArt('murom', 0); return [{ x: FX, z: FZ, draw: (x, y) => { shadowAt(FX, FZ, 14); x = Math.round(x); const im = a.extra[got ? 'situp' : 'sit'][0], tw = bite ? Math.round(Math.sin(W.t * .5) * 3) : 0; drawSpr(im, x, y, a.ax, a.ay, -1, false); c.strokeStyle = '#8a5a34'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 10, y - 18); c.lineTo(x - 54, y - 62 + tw); c.stroke(); c.strokeStyle = '#f0f0f0'; c.lineWidth = .5; c.beginPath(); c.moveTo(x - 54, y - 62 + tw); if (got) c.lineTo(x - 26, y - 44); else c.lineTo(x - 66, FLOOR - 16); c.stroke(); if (got) lapot(x - 26, y - 34); else { const by = FLOOR - 17 + (bite ? Math.abs(tw) : Math.sin(W.t / 20)); c.fillStyle = INK; c.fillRect(x - 69, by - 3, 6, 7); c.fillStyle = '#e84848'; c.fillRect(x - 68, by - 2, 4, 3); c.fillStyle = '#fff'; c.fillRect(x - 68, by + 1, 4, 2); } } }]; };
  // Лодка без вёсел: сбил туда гопника — уплыл
  const boat = (x, y, l, t) => { const T = W.trap, sail = l.length >= 2 ? Math.max(0, l[1].t - 40) * .7 : 0, b = Math.round(Math.sin(t / 26) * 1.5); x = Math.round(x + sail); y = FLOOR - 8 - Math.min(18, Math.round(sail * .2)) + b; if (x > VW + 90) return; l.forEach((q, i) => { const a = enemyArt(q.kind, q.v), im = a.idle[(q.t >> 4) & 1]; c.save(); c.beginPath(); c.rect(x - 60, y - 90, 120, 78); c.clip(); drawSpr(im, x - 18 + i * 34, y + 8, a.ax, a.ay, i ? -1 : 1, false); c.restore(); }); for (let j = 0; j < 17; j++) { const q = 50 - Math.pow(j / 16, 2) * 12; c.fillStyle = INK; c.fillRect(x - q - 1, y - 14 + j, q * 2 + 2, 1); c.fillStyle = j < 3 ? '#f09078' : j % 6 === 5 ? '#5c2834' : j > 11 ? '#8c3c40' : '#c85a48'; c.fillRect(x - q, y - 14 + j, q * 2, 1); } c.fillStyle = '#cfe6f4'; for (let i = 0; i < 4; i++) c.fillRect(x - 46 + i * 26 + (t >> 4 & 3), y + 3, 12, 1); void T; };

  // --- Гуси: идут по половине дороги, никуда не спешат, щиплют всех ---
  const gooseArt = (() => { const G = []; return f => G[f] = G[f] || spr(36, 32, g => { const w = '#fffaf0', s = '#c4ccdc', o = '#f08830', d = '#c86020'; g.l(14, 23, 12 + (f & 1 ? 4 : -2), 29, o, 2).l(18, 23, 19 + (f & 1 ? -3 : 4), 29, d, 2).r(11 + (f & 1 ? 4 : -2), 29, 5, 1, o).r(18 + (f & 1 ? -3 : 4), 29, 5, 1, d); g.e(15, 18, 10, 6.4, w, s).poly([[3, 12], [9, 14], [7, 20]], w); if (f === 2) g.poly([[9, 15], [19, 15], [7, 3], [4, 6]], s).poly([[10, 15], [17, 15], [9, 4]], w); else g.e(13, 17, 6, 3.4, s, '#a4b0c8'); g.l(23, 16, 25, 7 + (f === 2 ? 2 : 0), w, 4).l(25, 16, 27, 8 + (f === 2 ? 2 : 0), s, 1); const y = f === 2 ? 8 : 6; g.e(26, y, 3.4, 3, w).r(29, y - 1, 5, 2, o).r(29, y + 1, 4, 1, f === 2 ? d : o).r(27, y - 1, 1, 2, INK); }); })();
  function geeseStep(every, first) {
    const f = W.flags, G = f.geese;
    if (!G) { if (f.gT === undefined) f.gT = every - first; if (foes().length && ++f.gT >= every) { f.gT = 0; const h = hero(), top = h.z < 35, s = rng() < .5 ? 1 : -1; f.geese = { t: 0, s, z0: top ? 2 : 38, l: Array.from({ length: 7 }, (_, i) => ({ x: s > 0 ? W.cam - 30 - i * 25 : W.cam + VW + 30 + i * 25, z: (top ? 5 : 41) + [12, 3, 22, 9, 26, 1, 17][i], y: 0, fly: 0 })) }; Sound.sfx.boing(); } return; }
    G.t++; if (G.t % 34 === 0) Sound.sfx.hic();
    if (G.t === 20) { const F = foes(); freeze(F, 130, -G.s); const e = F.find(e => e.kind === 'eksk') || F.find(e => e.kind === 'vezh'); f.chat = 0; if (e) chat(e, e.kind === 'eksk' ? L('Кепки снять! Гуси идут!|Caps off! Geese coming!|¡Fuera gorras! ¡Los gansos!') : L('Проходите, пожалуйста!|After you, please!|¡Pasen, por favor!'), 110); }
    if (G.t < 60) return; let on = 0;
    for (const q of G.l) {
      if (q.fly) { q.y += 3; q.x += q.fly * 4; if (q.y < 200) on++; continue; } q.x += G.s * 1.6; q.cd = Math.max(0, (q.cd || 0) - 1); if (G.s > 0 ? q.x < W.cam + VW + 40 : q.x > W.cam - 40) on++; else continue;
      for (const h of W.heroes) if (live(h) && h.st === 'mv' && h.t > 4 && h.t < 16 && Math.abs(q.z - h.z) < 12 && (q.x - h.x) * h.face > 0 && (q.x - h.x) * h.face < 42 && h.y < 20) { q.fly = h.face; Sound.sfx.pop(); for (let i = 0; i < 4; i++) fx('puff', q.x + i * 4, 14, q.z, 18, { vy: .4 }); if (rng() < .5) fx('ГА!', q.x, 34, q.z, 40, { txt: '#fff6e4' }); }
      if (!q.fly && !q.cd) for (const e of W.ents) if (live(e) && !e.part && !e.boss && e.y < 12 && Math.abs(e.x - q.x) < 13 + e.w * .3 && Math.abs(e.z - q.z) < 7 && !['fall', 'down', 'getup', 'grabbed', 'ko', 'lift'].includes(e.st) && !(e.bitT > W.t)) {
        q.cd = 40; e.bitT = W.t + 70; const d = Math.sign(e.x - q.x) || G.s; if (e.team === 'h') { if (e.kind !== 'ally') { f.bites = (f.bites || 0) + 1; if (f.bites < 3) nik('goose' + f.bites, f.bites < 2 ? L('Ущипнул! За больное!|It pinched me! In the sore bit!|¡Me picó! ¡Donde duele!') : L('Опять туда же! Он запомнил!|Same spot again! It remembered!|¡Otra vez ahí! ¡Se acuerda!')); hurt(e, { dmg: 5, dir: d, kb: 2.2, stun: 16, stop: 3, type: 'goose' }); } else hurt(e, { dmg: 1, dir: d, type: 'goose' }); } else { fx('ЩИП!', e.x, e.ht + 14, e.z, 40, { txt: '#fff6e4' }); if (e.hp > 6) hurt(e, { dmg: 3, dir: d, kb: 2, stun: 30, stop: 0, type: 'goose' }); if (live(e) && !e.armor && !e.y) { e.st = 'dizzy'; e.t = 0; e.dizzy = 70; e.tok = false; e.vx = d * 1.5; } } }
    }
    if (!on) f.geese = null;
  }
  const geeseSpr = () => { const G = W.flags.geese; return G && G.t >= 60 ? G.l.map((q, i) => ({ x: q.x, z: q.z, y: q.y, draw: (x, y) => { if (x < -30 || x > VW + 30) return; const im = gooseArt(q.fly || q.cd > 26 ? 2 : (W.t + i * 5 >> 3) & 1); if (!q.fly) shadowAt(q.x, q.z, 9); drawSpr(im, x, y, im.width >> 1, im.height - 1, q.fly || G.s, false); } })) : []; };
  const geeseBack = () => { const G = W.flags.geese; if (!G || G.t > 74 || !((G.t >> 3) & 1)) return; c.fillStyle = 'rgba(255,250,240,.38)'; c.fillRect(0, FLOOR + G.z0 - 2, VW, 34); text(c, 'ГА-ГА-ГА!', G.s > 0 ? 10 : VW - 10, FLOOR + G.z0 + 10, '#fff4dc', { align: G.s > 0 ? 'left' : 'right', shadow: INK }); text(c, G.s > 0 ? '→' : '!', 240, FLOOR + G.z0 + 10, '#fff4dc', { shadow: INK }); };

  // --- Древние муромляне: стоят у забора, читают бересту, комментируют ---
  const folk = list => ({
    step() { const f = W.flags, q = f.folk = f.folk || { t: 330, i: 0, on: null, n: 0 }; if (q.n > 0) { q.n--; return; } if (--q.t > 0 || f.quiet > W.t || f.bucket || f.geese || W.soloT > 0 || W.t < (f.chat || 0) || W.ents.some(e => e.bub)) return; q.t = 640; W.barkAt = W.t + 170; const see = list.filter(m => m.x > W.cam + 40 && m.x < W.cam + VW - 40); if (!see.length) return; const m = see[q.i++ % see.length], k = m.n = ((m.n === undefined ? -1 : m.n) + 1) % m.s.length; q.on = m; q.s = m.s[k]; q.n = 170; },
    draw() { const f = W.flags.folk, cam = Math.round(W.cam); for (const m of list) { const x = m.x - cam; if (x < -40 || x > VW + 40) continue; const a = enemyArt('murom', m.v), scare = W.flags.geese && W.flags.geese.t < 90 || W.flags.shout && W.t - W.flags.shout.t < 90, im = W.soloT > 0 ? a.dance[Math.floor(Sound.beat() * 2) & 1] : scare ? a.extra.shock[0] : a.idle[(W.t + m.x >> 5) & 1]; shadowAt(m.x, 1, 9); drawSpr(im, x, FLOOR + 2, a.ax, a.ay, m.f || 1, false); } if (f && f.on && f.n > 0) bubble(f.on.x - cam, FLOOR - 58, f.s); },
  });
  const FT = folk([
    { x: 244, v: 0, f: -1, s: [L('Пишут: сорок этажей, а печь одна.|It says: forty floors, one stove.|Dice: cuarenta pisos, una estufa.'), L('Домофон сломан. Кричите сами.|Intercom\'s broken. Just shout.|El portero no va. Grite usted.')] },
    { x: 668, v: 1, f: 1, s: [L('Опять спам. Продают коня.|Spam again. Horse for sale.|Otra vez spam. Venden un caballo.'), L('Вторая страница ещё на берёзе.|Page two is still on the birch.|La página dos sigue en el abedul.')] },
    { x: 1132, v: 2, f: 1, s: [L('Это с сорокового. Летело с обеда.|That\'s from the 40th. Dropped at noon.|Es del 40. Cae desde mediodía.'), L('Сосед с сорокового вышел за хлебом. Весной.|The man from the 40th popped out for bread. In spring.|El vecino del 40 bajó a por pan. En primavera.')] }]);
  const FO = folk([
    { x: 60, v: 2, f: 1, s: [L('Он тут с девятого века сидит.|He\'s sat there since the ninth century.|Lleva ahí desde el siglo nueve.'), L('Клевало один раз. При Рюрике.|He had one bite. A few kings ago.|Una vez picó. Hace varios reyes.')] },
    { x: 560, v: 1, f: 1, s: [L('Прямо не ходите. Там я живу.|Don\'t go straight. I live there.|Recto no. Ahí vivo yo.'), L('Камень врёт. Зато красиво стоит.|The stone lies. Stands nicely, though.|La piedra miente. Pero qué porte.')] },
    { x: 1300, v: 0, f: -1, s: [L('Гуси тут прописаны. Вы нет.|The geese are residents. You\'re not.|Los gansos son vecinos. Usted no.'), L('Мост обещали. Князь сменился.|They promised a bridge. New prince now.|Prometieron un puente. Cambió el príncipe.')] }]);

  // --- Камень на распутье ---
  let stoneK = null, stoneL = ''; const STONE = ['НАЛЕВО: ГОПНИКИ', 'НАПРАВО: ГОПНИКИ', 'ПРЯМО: РЕМОНТ,', 'СДАДУТ В 1147 ГОДУ'];
  addTR(`НАЛЕВО: ГОПНИКИ|LEFT: THUGS|IZQUIERDA: MATONES
НАПРАВО: ГОПНИКИ|RIGHT: THUGS|DERECHA: MATONES
ПРЯМО: РЕМОНТ,|AHEAD: ROADWORKS|RECTO: OBRAS
СДАДУТ В 1147 ГОДУ|UNTIL 1147|HASTA 1147`);
  function stone(x, y) {
    if (stoneL !== lang) { stoneL = lang; const im = spr(190, 96, g => { for (let j = 0; j < 92; j++) { const k = j / 92, w = 88 * Math.min(1, Math.pow(Math.sin(Math.min(1, k * 1.6 + .1) * Math.PI / 2), .55)); for (let i = -Math.round(w - rnd(j >> 2) * 3); i <= w - rnd((j >> 2) + 9) * 3; i++) { const q = i / w * .8 + k * .5 + (rnd((i >> 2) * 3.1 + (j >> 1) * 7.7) - .5) * .3; g.p(95 + i, 3 + j, q > .72 ? '#6c7088' : q > .3 ? '#8c92a8' : q < -.45 ? '#c0c8d8' : '#a6aec0'); } } for (let i = 0; i < 26; i++) g.e(14 + rnd(i) * 162, 84 + rnd(i + 5) * 10, 7, 3.4, '#6ca04c', '#4c7c44', '#a0cc60'); for (let i = 0; i < 9; i++) g.e(48 + i * 9 + rnd(i) * 5, 6 + Math.abs(i - 4) * 1.4, 6, 3, '#7cb048', '#4c7c44', '#b8d868'); }); stoneK = mkCanvas(im.width, im.height); const k = stoneK.getContext('2d'); k.drawImage(im, 0, 0); STONE.forEach((s, i) => { text(k, s, im.width / 2 + 1, 26 + i * 14, '#d8e0ec', { align: 'center' }); text(k, s, im.width / 2, 25 + i * 14, '#2c2c44', { align: 'center' }); }); }
    c.drawImage(stoneK, Math.round(x - stoneK.width / 2), Math.round(y - stoneK.height)); }
  const SX = 760; // камень на второй арене
  // Две волны Никита держит один, Иван тем временем выбирает дорогу; на третьей оба возвращаются с погоней
  function cross() {
    const f = W.flags; if (!W.lock || W.ai !== 1) { f.cross = null; return false; } const n = W.waveN, k = f.cross = f.cross || { n: 0, w: 0 }; if (k.n !== n) { k.n = n; k.t = 0; } k.t++; if (n < 3) k.w++;
    Allies.keep(n < 3 ? [] : ['kir', 'ivan'], { side: { kir: 1, ivan: -1 } });
    if (n === 3) { const a = Allies.get('kir'), v = Allies.get('ivan'); if (v) v.hat = 1; if (a && k.t < 90) for (const e of foes()) if (!e.tgt) e.tgt = a; if (k.t === 2) Sound.sfx.cheer();
      if (k.t === 64 && !f.crossSaid) { f.crossSaid = 1; say([['kir', L('Справа было двенадцать. Попросил ещё троих, для ровного счёта.|Twelve on the right. I asked for three more, to round it up.|A la derecha había doce. Pedí tres más, para redondear.')], ['ivan', L('Меня спросили, с какого я района. Я сказал: не уверен.|They asked which side I\'m on. I said I wasn\'t sure.|Me preguntaron de qué barrio soy. Dije que no estaba seguro.')], ['ivan', L('Они до сих пор думают.|They\'re still thinking about it.|Todavía lo están pensando.')]]); } }
    return true;
  }
  function crossBack() { const x = SX - W.cam; if (x > -110 && x < VW + 110) stone(x, FLOOR + 3); const k = W.flags.cross; if (!k || k.n > 2 || k.n < 1) return; // Иван на заднем плане: налево, направо, опять налево
    const T = 420, q = k.w % (T * 2), go = q < T ? q / T : 2 - q / T, dir = q < T ? -1 : 1, stop = k.w % T > T - 90; const X = 470 - go * 460; if (k.w < 70) return; c.globalAlpha = 1; drawFriend('ivan', stop ? 2 : 4 + ((k.w >> 3) & 3), X, FLOOR + 1, dir, .4); if (stop) text(c, '?', X, FLOOR - 74, '#ffb8c8', { align: 'center', line: INK }); }

  // --- Общая обёртка уровня ---
  const BOTH = ['kir', 'ivan'];
  const murom = o => fight({ noAssist: true, hpK: 1.15, ...o, init() { Allies.keep(BOTH); },
    step(W) { manners(); o.folk.step(); if (W.lock && o.tick) o.tick(W); if (!o.allies || !o.allies(W)) Allies.keep(BOTH); if (W.lock && W.t % 60 === 0) for (const h of W.heroes) if (h.hold && !W.flags.passTip) { W.flags.passTip = 1; W.tip = { s: L('{a} и сторона: брось его другу|{a} + direction: throw him to a friend|{a} y dirección: lánzaselo a un amigo'), n: 300 }; } },
    drawBack(W) { if (o.back) o.back(W); o.folk.draw(); geeseBack(); }, sprites: () => [...basketSpr(), ...bucketSpr(), ...geeseSpr(), ...(o.spr ? o.spr() : [])],
    drawFront(W) { const s = W.flags.shout, q = W.flags.fishSay; if (s && W.t - s.t < s.n) bubble(s.x - W.cam, 44, s.s); if (q && W.t - q.t < q.n) bubble(FX - W.cam, FLOOR + FZ - 66, q.s); if (o.front) o.front(W); },
    onRetry(W) { for (const k of ['lift', 'bucket', 'geese', 'shout', 'tourT', 'hadGuide', 'cross', 'chat', 'fish', 'fishSay', 'quiet', 'foeSlow', 'told']) W.flags[k] = 0; W.flags.gT = undefined; } });
  const face = (k, v, sx, sy, s) => (x, y) => { const a = enemyArt(k, v); c.drawImage(a.idle[0], a.ax + sx, a.ay + sy, s, s, x, y, 48, 48); };
  PORTRAIT.polite = face('vezh', 0, -15, -48, 32); PORTRAIT.tour = face('eksk', 0, -17, -50, 34); PORTRAIT.epic = face('byl', 0, -17, -60, 36); PORTRAIT.fisher = face('murom', 0, -14, -50, 34);
  const E = (k, v, side, z, d = 0, o) => [k, v, side, z, d, o], LIFT = { lift0: 1 }, music = () => Sound.SONGS.e_murom ? 'e_murom' : 'e_market';
  const MOSQ = L('Комар! Фух, отпустило.|A mosquito! Phew, I\'m back.|¡Un mosquito! Uf, ya se me pasa.');

  STAGES.torg = murom({ id: 'torg', press: 1, bg: 'murom', get music() { return music(); }, folk: FT, tick() { if (W.ai === 0) basketStep(410, 9); else if (W.ai === 1) tourStep(); else bucketStep(340); }, arenas: [
    { x: 0, at: 0, waves: [[E('vezh', 0, 1, 24), E('vezh', 1, 1, 48, 20)], [E('vezh', 2, 1, 9, 0, LIFT), E('vezh', 0, 1, 9, 0, LIFT), E('kalach', 0, -1, 44)]], items: [['bottle', 200, 46], ['crate', 330, 54]],
      say: [['polite', L('Извините, пожалуйста. Телефон, будьте добры.|Pardon me. Your phone, if you\'d be so kind.|Disculpe. Su móvil, si es tan amable.')], ['nik', L('Нету!|Haven\'t got one!|¡No tengo!')], ['polite', L('Ничего страшного! Но побить обязан.|No problem at all! But I do have to beat you up.|¡No pasa nada! Pero pegarle es obligatorio.')]] },
    { x: 440, at: 0, waves: [[E('eksk', 0, 1, 30), E('vezh', 1, 1, 18, 26), E('vezh', 2, 1, 50, 46)], [E('eksk', 1, -1, 34), E('vezh', 0, -1, 20, 24), E('vezh', 1, -1, 52, 40), E('kalach', 1, 1, 34)]], items: [['mop', 190, 54], ['pickle', 380, 24]], rest: true,
      say: [['tour', LEFT], ['tour', L('А теперь направо. Экскурсия платная.|And now to your right. The tour isn\'t free.|Y ahora a la derecha. La visita no es gratis.')]] },
    { x: 880, at: 0, waves: [[E('ryazh', 0, 1, 34), E('byl', 0, 1, 50, 40)], [E('byl', 1, 1, 24), E('vezh', 0, -1, 50, 30), E('kalach', 2, -1, 34)], [E('ryazh', 1, 1, 30), E('byl', 2, -1, 50, 30), E('eksk', 2, 1, 18, 70)]], items: [['barrel', 130, 52], ['flask', 60, 26], ['lunch', 410, 46]],
      chat: [[420, 'kir', '', () => Allies.say('kir', L('Сила Мурома! Где вы её берёте?|The power of Murom! Where d\'you get it?|¡La fuerza de Múrom! ¿Dónde se consigue?'), 120)], [200, 'foe', L('В ларьке! Но до девяти!|At the kiosk! But only till nine!|¡En el quiosco! ¡Pero hasta las nueve!')]],
      say: [['epic', L('Гой еси, молодцы! Куда путь держите? А деньги где держите?|Hail, brave travellers! Where are you heading? And where\'s your wallet?|¡Salud, viajeros! ¿Adónde lleváis el paso? ¿Y dónde lleváis el dinero?')], ['kir', L('Ищем Илью. Самого сильного.|We\'re looking for Ilya. The strongest one.|Buscamos a Iliá. El más fuerte.')], ['epic', L('Илюшу? Да, сильнее него тут никто не пах.|Ilyusha? Aye, no one here ever smelled stronger.|¿Iliusha? Sí, nadie ha olido aquí más fuerte.')]] }],
    front(W) { const d = talk[0]; if (!d || W.t > 5) return; const h = W.heroes[0]; if (d.who === 'kir') for (const a of Allies.all()) a.face = Math.sign(h.x - a.x) || 1; if (d.s === MOSQ) { const x = h.x - W.cam + 12 + Math.sin(frame / 5) * 3, y = FLOOR + h.z - 48 + Math.cos(frame / 7) * 2; c.fillStyle = INK; c.fillRect(x, y, 4, 2); c.fillRect(x + 4, y + 1, 3, 1); c.fillRect(x - 1, y + 2, 1, 2); c.fillRect(x + 3, y + 2, 1, 2); c.fillStyle = frame & 2 ? '#e8f4ff' : '#a8c8e0'; c.fillRect(x, y - 3, 3, 2); } },
    intro: [['nik', L('Красота какая. Даже пожаловаться не на что.|So pretty. I\'ve got nothing to complain about.|Qué bonito. No tengo de qué quejarme.')], ['kir', L('Ты здоров?|Are you ill?|¿Estás enfermo?')], ['nik', MOSQ]],
    outro: [['kir', L('Где он живёт?|Where does he live?|¿Dónde vive?')], ['epic', L('Террасу искал. У нас терраса одна. На сороковом.|He wanted a terrace. We\'ve only got one. Fortieth floor.|Quería terraza. Solo tenemos una. En el piso cuarenta.')], ['nik', L('На каком?!|On the WHAT?!|¿¡En qué piso!?')]] });

  STAGES.oka = murom({ id: 'oka', press: 1, bg: 'oka', get music() { return music(); }, folk: FO, allies: cross, back: crossBack, spr: fisherSpr, tick() { if (W.ai === 0) fisherStep(); else if (W.ai === 2) { geeseStep(700, 330); same(); } }, arenas: [
    { x: 0, at: 0, waves: [[E('kalach', 0, 1, 24), E('byl', 0, 1, 50, 30)], [E('vezh', 1, -1, 20, 0), E('eksk', 0, 1, 54, 20), E('kalach', 1, 1, 36)]], items: [['bottle', 130, 56], ['mop', 390, 50]],
      trap: { x: 382, z: 2, max: 2, top: 50, draw: boat, lines: [] } },
    { x: 520, at: 0, waves: [[E('byl', 1, 1, 24), E('vezh', 0, -1, 48, 40)], [E('vezh', 2, 1, 20, 30), E('kalach', 0, -1, 50)], [E('vezh', 0, 1, 24, 20), E('byl', 2, 1, 40, 36), E('vezh', 1, 1, 54, 54), E('eksk', 1, -1, 34, 80)]], items: [['barrel', 390, 40], ['flask', 60, 60], ['pickle', 120, 24]], rest: true,
      say: [['kir', L('Разделимся. Так в три раза быстрее.|Let\'s split up. It\'s three times faster.|Separémonos. Así es tres veces más rápido.')], ['ivan', L('Я налево. Или направо.|I\'ll go left. Or right.|Yo a la izquierda. O a la derecha.')], ['nik', L('А я?!|What about me?!|¿¡Y yo!?')], ['kir', L('А ты прямо. Там ремонт.|You go straight. It\'s roadworks.|Tú, recto. Hay obras.')]] },
    { x: 1040, at: 0, waves: [[E('kalach', 1, 1, 24), E('byl', 0, 1, 50, 30)], [E('ryazh', 2, 1, 34), E('byl', 0, -1, 20, 30), E('vezh', 0, 1, 54, 60)], [E('byl', 0, 1, 22), E('eksk', 0, -1, 48, 40), E('kalach', 0, 1, 40), E('vezh', 2, -1, 20, 110)]], items: [['barrel', 150, 28], ['siphon', 330, 56], ['lunch', 420, 30]] }],
    front(W) { if (!W.ended) return; const t = W.endT - 30; if (t === 1) Allies.look(1, { kir: 200, ivan: 200 }); if (t < 0) return; for (let i = 0; i < 9; i++) { c.globalAlpha = Math.min(.34, t / 200); c.fillStyle = i & 1 ? '#c8a0f0' : '#e0b8ff'; const x = VW - t * (4 + i * .3); for (let q = 0; q < VW; q += 12) if (q + x < VW) c.fillRect(Math.max(0, x + q), 96 + i * 15 + Math.sin(q / 34 + i + t / 14) * 7, 12, 9); } c.globalAlpha = 1; },
    intro: [['ivan', L('С реки дует. Закройте реку.|There\'s a draught from the river. Close the river.|Entra corriente del río. Cerrad el río.')]] });
  // Набережная: один и тот же былинный выходит трижды, и Кирюшка это замечает
  function same() { const f = W.flags, e = foes().find(q => q.kind === 'byl' && !q.same); if (!e || e.st !== 'walk' || e.x > W.cam + VW - 40 || e.x < W.cam + 40) return; e.same = 1; const n = f.sameN = (f.sameN || 0) + 1; if (n === 1) { f.chat = 0; chat(e, L('Не вели казнить, вели занять!|Spare my life! And some change!|¡Perdóneme la vida! ¡Y cinco euros!'), 120); } else if (n === 2) off('kir', L('Он один и тот же! Я его уже считал!|Same guy! I\'ve counted him already!|¡Es el mismo! ¡A este ya lo conté!'), 150); else if (n === 3) { f.chat = 0; chat(e, L('Это не я! Это брат! Тоже я!|It\'s not me! It\'s my brother! Also me!|¡No soy yo! ¡Es mi hermano! ¡O sea, yo!'), 130); } }
}
addTR(`КАРТОН!|CARDBOARD!|¡CARTÓN!
КАРТОН РАЗМОК!|SOGGY CARDBOARD!|¡CARTÓN MOJADO!
ХОЛОДНАЯ!|COLD!|¡FRÍA!
ПОБЕРЕГИ-И-ИСЬ!|LOOK OUT BELO-O-OW!|¡CUIDADO ABAJO-O-O!
ГА-ГА-ГА!|HONK-HONK!|¡HONC-HONC!
ГА!|HONK!|¡HONC!
ЩИП!|NIP!|¡PICO!
О-О-О!|OOOH!|¡OOOH!
А-А-А!|AAAH!|¡AAAH!
КРАСОТА!|LOVELY!|¡PRECIOSO!`);
