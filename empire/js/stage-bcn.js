// Барселона: враги-туристы (selfie, mapper, burnt, allin), уровни STAGES.calle и STAGES.playa.
// Выходки арен: групповое фото, багаж с лестницы, тихий час, банан с волной, экскурсия. Всё состояние в W.bcn: Brawl.reset стирает его вместе с W.
{
  // ================= РИСУНКИ ТУРИСТОВ =================
  const shorts = (o, c, w = 7) => { o.r(-w, 0, w * 2 + 1, 5, c[0]).r(-w, 0, w * 2 + 1, 1, c[2]).r(w - 2, 1, 3, 4, c[1]).r(0, 2, 1, 3, c[3]); };
  const petals = (o, n, col) => { for (const [x, y] of [[-5, -n + 4], [2, -n + 7], [-4, -4], [5, -3], [-1, -1], [5, -n + 3]]) o.r(x - 1, y, 3, 1, col).r(x, y - 1, 1, 3, col).p(x, y, '#fff4b0'); };
  const specs = (o, col = INK, li = '#7ae0e8') => { o.r(-8, -3, 17, 1, col).r(-3, -3, 6, 5, col).r(5, -3, 5, 5, col).r(-2, -2, 2, 1, li).r(6, -2, 2, 1, li); };
  enemyArt.add('selfie', (K, { T, BASE, SK, SK2, face, trap }) => ({
    dim: { ...BASE, w: 136, ax: 50, h: 80, ay: 77, spine: 12 }, mood: 'smile',
    vars: [
      { skin: SK, coat: T('#2ca0b0'), fl: '#ffd860', hat: T('#f4ead0'), band: '#e85a48', sh: T('#e8c070'), legs: SK, shoe: T('#f4f4f8'), sole: '#8a5636', hair: '#7a4a28' },
      { skin: SK2, coat: T('#e8604c'), fl: '#fff0c0', hat: T('#8ac0a0'), band: '#f4ead0', sh: T('#4a6a9c'), legs: SK2, shoe: T('#f4f4f8'), sole: '#5a4a6a', hair: '#2a1c20', must: 1 },
      { skin: SK, coat: T('#8a58b8'), fl: '#ff9ac0', hat: T('#f8b8c8'), band: '#7a4a9c', sh: T('#f0f0e4'), legs: SK, shoe: T('#f8e070'), sole: '#c85a48', hair: '#e0a040', long: 1 }],
    body(o, V, P, n) { trap(o, -n, 7, 1, 7, V.coat, 1); petals(o, n, V.fl); o.poly([[-1, -n], [5, -n], [2, -n + 4]], V.skin[0]); shorts(o, V.sh); o.l(-5, -n + 1, 4, -5, '#4a3444').r(2, -6, 6, 5, '#2c2a3a').r(3, -5, 3, 3, '#8ac8e0').r(2, -6, 6, 1, '#6a6880'); },
    head(o, V, ex) {
      if (V.long) o.r(-10, -5, 5, 14, V.hair).e(-8, 9, 3, 3, V.hair); face(o, { skin: V.skin, brow: V.hair, noseC: T('#f8f4f0') }, ex); if (V.must) o.r(2, 4, 6, 2, V.hair); if (ex !== 'hurt' && ex !== 'dizzy') specs(o);
      const h = V.hat; o.e(-1, -9, 8.5, 5.5, h[0], h[1], h[2]).r(-9, -7, 17, 2, V.band).poly([[-10, -6], [9, -6], [13, -2], [-14, -2]], h[0]).r(-14, -3, 27, 1, h[1]).r(-9, -6, 14, 1, h[2]);
    },
    items(f, st) { const P = f.P, a = P.st; if (a === null || st !== (P.farTop ? 4 : 1)) return; f.obj(f.B[0], f.B[1], a === undefined ? -62 : a, 50, 16, 5, 8, s => { s.r(1, 7, 9, 3, '#e8486a').r(10, 8, 27, 1, '#d8dcec').r(10, 9, 27, 1, '#8088a8').r(37, 1, 8, 14, '#2c2a3a').r(38, 2, 5, 12, '#7ad8f0').r(38, 2, 5, 3, '#d8f8ff').r(44, 6, 1, 3, '#ffffff'); }); },
    over: {
      idle: [{ hA: [-4, 11], hB: [9, 4] }, { hA: [-4, 11], hB: [9, 3] }], walk: [{ hB: [10, 5], st: -55 }, { hB: [10, 4], st: -60 }, { hB: [10, 5], st: -55 }, { hB: [10, 4], st: -60 }],
      wind: [{ hA: [-9, 8], hB: [2, -3], st: -115, ex: 'cool' }, { hA: [-10, 7], hB: [-2, -5], st: -135, ex: 'cool' }], hit: [{ hA: [-9, 5], hB: [19, 2], st: -4, farTop: 1 }, { hA: [-9, 6], hB: [18, 4], st: 8, farTop: 1 }],
      hurt: [{ st: -80 }], fall: [{ st: -30 }], down: [{ st: null }], dance: [{ hB: [13, -10], st: -70 }, { hB: [14, -8], st: -50 }],
    },
    extra: { snap: [{ fA: [-7, 0], fB: [7, 0], hA: [-6, 9], hB: [15, -2], st: -14, lean: -8, ex: 'cool', farTop: 1 }] },
  }));
  enemyArt.add('mapper', (K, { T, SK, SK2, face, trap }, SK3 = T('#ffc8a4')) => ({
    dim: { ...K.tray.dim }, mood: 'calm',
    vars: [
      { skin: SK3, coat: T('#f0c850'), sh: T('#5a8a68'), hat: T('#f0d8a0'), band: '#3c8a9c', legs: SK3, shoe: T('#f4f4f8'), sole: '#8a5636', hair: '#c8c4d0', bag: '#e8486a' },
      { skin: SK2, coat: T('#58b0a0'), sh: T('#c8885c'), hat: T('#e8c080'), band: '#d84848', legs: SK2, shoe: T('#f4f4f8'), sole: '#5a4a6a', hair: '#4a2c28', bag: '#3c5a9c' },
      { skin: SK, coat: T('#f0889c'), sh: T('#e8e4f0'), hat: T('#f8ecd0'), band: '#8a58b8', legs: SK, shoe: T('#f4f4f8'), sole: '#c85a48', hair: '#d8a040', bag: '#38a078' }],
    body(o, V, P, n) { const c = V.coat; trap(o, -n, 10, 2, 12, c, 2.5); for (let y = -n + 5; y < 0; y += 4) o.r(-11, y, 22, 1, c[2]); shorts(o, V.sh, 11); o.r(-12, -2, 25, 2, INK).r(1, -4, 10, 6, V.bag).r(1, -4, 10, 1, '#ffffff').r(3, -1, 6, 1, INK); },
    head(o, V, ex) { o.e(-5, -1, 6, 8, V.hair); face(o, { skin: V.skin, rx: 9.2, brow: V.hair, glasses: '#4a3450' }, ex); const h = V.hat; o.e(-1, -10, 8, 6, h[0], h[1], h[2]).e(-1, -6, 15, 3.4, h[0], h[1], h[2]).r(-9, -9, 16, 2, V.band); for (let x = -13; x < 13; x += 4) o.p(x, -6, h[1]); },
    items(f, st) {
      const P = f.P; if (st !== 5 || P.tray === null) return; const t = P.tray || [0, 0, 0];
      f.obj(f.B[0] + 3 + t[0], f.B[1] + t[1], t[2], 30, 38, 12, 18, s => { s.r(1, 2, 24, 32, '#f4ecd0').r(2, 3, 9, 13, '#a8d090').r(14, 4, 9, 10, '#8cc8e0').r(3, 21, 8, 11, '#f0c890').r(15, 20, 8, 12, '#a8d090').l(2, 18, 23, 15, '#f0a040', 2).l(12, 3, 11, 33, '#f0a040', 2).l(3, 30, 22, 7, '#ffffff').r(8, 2, 1, 32, '#c8b898').r(16, 2, 1, 32, '#c8b898').e(17, 24, 2.6, 2.6, '#e83848').r(16, 26, 2, 4, '#e83848').p(17, 24, '#ffffff'); });
    },
    over: K.tray.over, extra: { look: [{ hA: [6, 5], hB: [15, 2], fA: [-7, 0], fB: [6, 0], tray: [0, -4, 180], ex: 'sad' }, { hA: [6, 5], hB: [15, 2], fA: [-7, 0], fB: [6, 0], tray: [0, -4, 165], ex: 'sad' }] },
  }));
  enemyArt.add('burnt', (K, { T, BASE, face, trap, POSES }) => {
    const RED = T('#f0604c'), RED2 = T('#e8505c'), PALE = '#ffd8bc';
    return {
      dim: { ...BASE, armR: 3 }, mood: 'sad',
      vars: [{ skin: RED, sh: T('#38a0c8'), dot: '#fff4dc', hair: '#e8b860', mark: 'tank' }, { skin: RED2, sh: T('#f0b830'), dot: '#c84a3c', hair: '#6a3a28', mark: 'cam' }, { skin: RED, sh: T('#58a868'), dot: '#ffe880', hair: '#3a2430', mark: 'hand' }].map(v => ({ ...v, coat: v.skin, legs: v.skin, bare: 1, shoe: T('#40b8b0'), sole: '#e8f0e0' })),
      body(o, V, P, n) { const c = V.skin; trap(o, -n, 7, 2, 7, c, 1.6); if (V.mark === 'tank') { trap(o, -n + 5, 5, 0, 6, [PALE, '#f0b8a0', '#fff0dc', c[3]], 1); o.l(-5, -n, -4, -n + 5, PALE, 2).l(4, -n, 4, -n + 5, PALE, 2); } else if (V.mark === 'cam') o.l(-6, -n + 1, 3, -5, PALE, 2).l(6, -n, 4, -5, PALE, 2).r(0, -6, 7, 5, PALE); else { o.r(-2, -n + 5, 6, 5, PALE); for (let i = 0; i < 4; i++) o.r(-2 + i * 2, -n + 2, 1, 3, PALE); o.r(4, -n + 7, 3, 1, PALE); } shorts(o, V.sh); for (const [x, y] of [[-5, 2], [-1, 3], [4, 2]]) o.p(x, y, V.dot).p(x + 1, y, V.dot); },
      head(o, V, ex) { face(o, { skin: V.skin, brow: V.hair, thick: 1, noseC: T('#ff8468'), under(q) { q.r(-4, -4, 8, 6, PALE).r(4, -4, 6, 6, PALE).r(-9, -3, 5, 1, PALE); } }, ex); o.e(-1, -9, 7.5, 3, V.hair).r(-8, -8, 4, 6, V.hair).r(2, -11, 3, 2, V.hair).r(-3, -12, 2, 2, V.hair); },
      over: { idle: [{ hA: [-13, 9], hB: [13, 8], oA: 1, oB: 1 }, { hA: [-13, 8], hB: [13, 7], oA: 1, oB: 1 }], walk: [0, 1, 2, 3].map(i => ({ hA: [-13, 8 - (i & 1)], hB: [14, 7 - (i & 1)], oA: 1, oB: 1, lean: 0 })), wind: [{ oA: 1 }, { oA: 1 }], hit: [{ oA: 1 }, { oA: 1 }] },
      extra: { run: POSES.walk.map((p, i) => ({ ...p, lean: 10, hA: [-9 + (i & 1) * 3, -15], hB: [8 - (i & 1) * 3, -16], eA: 1, eB: -1, oA: 1, oB: 1, ex: 'yell' })) },
    };
  });
  const allin = ring => (K, { T, SK, SK2, face, trap }, SK3 = T('#ffc8a4')) => ({
    dim: { ...K.loader.dim }, mood: 'smile',
    vars: [{ skin: SK, coat: T('#f0f0f0'), duck: T('#ffd23c'), sh: T('#e8604c'), hair: '#8a5a38' }, { skin: SK2, coat: T('#f0f0f0'), duck: T('#ff8ab8'), sh: T('#3c8ab0'), hair: '#2a1c20', beard: 1 }, { skin: SK3, coat: T('#f0f0f0'), duck: T('#68d0d8'), sh: T('#f0b040'), hair: '#d8a050' }].map(v => ({ ...v, legs: v.skin, bare: 1, shoe: T('#4a80c0'), sole: '#f0f0f0', cuff: '#ffd23c' })),
    body(o, V, P, n) {
      const S = V.skin, d = V.duck; trap(o, -n, 11, -n + 9, 16, S, 1); trap(o, -n + 9, 16, 3, 13, S, 3); o.r(-7, -n + 8, 5, 1, S[1]).r(4, -n + 8, 5, 1, S[1]).r(2, -5, 2, 2, S[1]); o.r(-14, -1, 28, 7, V.sh[0]).r(-14, -1, 28, 1, V.sh[2]).r(9, 0, 5, 6, V.sh[1]);
      if (ring) { o.e(1, -5, 20, 6.5, d[0], d[1], d[2]); for (const x of [-15, -5, 6, 15]) o.poly([[x - 2, -11 + Math.abs(x) * .16], [x + 2, -11 + Math.abs(x) * .16], [x + 3, 1 - Math.abs(x) * .16], [x - 1, 1 - Math.abs(x) * .16]], '#ffffff'); o.l(-14, -8, 14, -9, d[2]); o.e(19, -12, 6, 6, d[0], d[1], d[2]).e(26, -10, 3.4, 2, '#f08030').r(20, -14, 2, 2, INK); }
    },
    head(o, V, ex) { o.r(-5, 5, 11, 6, V.skin[1]); face(o, { skin: V.skin, rx: 8.4, ry: 9, brow: V.hair, thick: 1, stubble: V.beard ? '#6a4a40' : 0, noseC: T('#f08870') }, ex); if (ex !== 'hurt' && ex !== 'dizzy') specs(o, '#5a2a6a', '#ff9ac0'); o.e(-1, -8, 7.8, 3, V.hair).r(-8, -7, 4, 4, V.hair); },
    items(f, st) { if (st === 1 && f.P.cup) f.obj(f.B[0], f.B[1], 0, 14, 22, 6, 15, s => { s.poly([[1, 6], [12, 6], [7, 14], [6, 14]], '#ff9a5a').r(1, 5, 12, 1, '#ffffff').r(6, 14, 1, 5, '#e8f4ff').r(4, 19, 5, 1, '#e8f4ff').l(8, 6, 11, 0, '#8a5636').poly([[6, 2], [11, -1], [13, 4]], '#e8486a'); }); },
    over: { ...K.loader.over, idle: [{ fA: [-10, 0], fB: [8, 0], hA: [-22, 22], hB: [24, 12], cup: 1 }, { fA: [-10, 0], fB: [8, 0], hA: [-22, 22], hB: [24, 11], cup: 1 }], walk: K.loader.over.walk.map(p => ({ ...p, hB: [24, 13], cup: 1 })) },
  });
  enemyArt.add('allin', allin(1)); enemyArt.add('allin0', allin(0)); // allin0 — тот же, но круг сдулся

  // ================= ПОВЕДЕНИЕ =================
  Object.assign(FOE, {
    selfie: { hp: 28, sp: 1.15, reach: 54, cd: 85, w: 9, ht: 46, coins: 2, atk: { wind: 30, act: [0, 5], d: 24, box: [0, 62], dmg: 7, kb: 1.6, stun: 18 } },
    mapper: { hp: 40, sp: .85, reach: 32, cd: 100, w: 12, ht: 46, coins: 3, block: true, atk: { wind: 32, act: [0, 6], d: 30, box: [0, 42], dmg: 10, kb: 3, up: 2.4, lunge: 1.6 } },
    burnt: { hp: 44, sp: 1, reach: 28, cd: 90, w: 10, ht: 46, coins: 3, atk: { wind: 30, act: [0, 5], d: 24, box: [0, 32], dmg: 8, kb: 1.4, stun: 18 } },
    allin: { hp: 70, sp: .7, reach: 36, cd: 100, w: 16, ht: 60, coins: 5, armor: 24, heavy: true, atk: { wind: 38, act: [0, 7], d: 34, box: [0, 50], dmg: 14, kb: 4, up: 3.2, lunge: 2.4 } },
  });
  Object.assign(BARK, {
    selfie: { say: [L0('Подержите палку! Лицом!|Hold my stick! With your face!|¡Sujete el palo! ¡Con la cara!'), L0('Вы мне кадр портите! На!|You\'re ruining my shot! Take that!|¡Me estropea la foto! ¡Tome!'), L0('А теперь фото с кулаком!|Now one with my fist!|¡Ahora una con mi puño!')], hit: [L0('Стойте! Это мой плохой бок!|Wait! That\'s my bad side!|¡Espere! ¡Es mi lado malo!'), L0('Ай! Ещё раз, я не снимал!|Ow! Again, I wasn\'t filming!|¡Ay! ¡Otra vez, no grababa!')], ko: [L0('Удалите… этот кадр…|Delete… that one…|Borre… esa foto…'), L0('Напишу отзыв…|I\'m writing a review…|Pondré una reseña…')] },
    mapper: { say: [L0('Вас нет на карте!|You\'re not on the map!|¡Usted no sale en el mapa!'), L0('Где море?! Оно же большое!|Where\'s the sea?! It\'s huge!|¿Y el mar? ¡Si es enorme!'), L0('Третий раз этот фонарь!|That lamp post! Third time!|¡Otra vez esta farola! ¡Y van tres!')], hit: [L0('А по карте тут тихо!|The map said it\'s quiet here!|¡El mapa decía zona tranquila!')], ko: [L0('Вы прибыли… в пункт…|You have reached… your…|Ha llegado… a su…'), L0('Маршрут… перестроен…|Recalculating… route…|Recalculando… ruta…')] },
    burnt: { say: [L0('Облачно же было!|But it was cloudy!|¡Si estaba nublado!'), L0('Бью нежно! Мне самому больно!|I\'ll hit softly! It hurts me too!|¡Pego flojito! ¡Que me duele a mí!'), L0('Крем остался в номере!|I left the sunscreen in my room!|¡La crema se quedó en el hotel!')], ko: [L0('Хоть полежу… в тени…|Some shade… at last…|Por fin… sombra…')] },
    allin: { say: [L0('Всё включено! И кулак!|All inclusive! Fist included!|¡Todo incluido! ¡El puño también!'), L0('Я с завтрака не вставал!|I haven\'t got up since breakfast!|¡No me levanto desde el desayuno!'), L0('Круг не отдам! Он оплачен!|Hands off my ring! It\'s paid for!|¡El flotador no! ¡Está pagado!')], hit: [L0('Осторожно! Я после обеда!|Careful! I\'ve just had lunch!|¡Cuidado! ¡Acabo de comer!'), L0('Не в живот! Там шведский стол!|Not the belly! That\'s the whole buffet!|¡En la barriga no! ¡Ahí va el bufé!'), L0('Я пожалуюсь на ресепшен!|I\'ll complain to reception!|¡Me quejaré en recepción!')], ko: [L0('Разбудите… к ужину…|Wake me… for dinner…|Despiértenme… para cenar…'), L0('Выселяюсь…|Checking out…|Dejo la habitación…')] },
  });
  const heard = new Map(), inTurn = a => { const i = (heard.has(a) ? heard.get(a) + 1 : 0) % a.length; heard.set(a, i); return a[i]; }; // по кругу, без повтора подряд
  const hush = no => { if (!no && !W.ents.some(q => q.bub)) return; W.barkAt = Math.max(W.barkAt || 0, W.t + 2); for (const e of W.ents) if (e.bark > 0 && e.bark < 3) e.bark = 40; }; // кто-то уже говорит: остальные ждут
  const alone = e => !W.ents.some(q => q !== e && q.bub && Math.abs(q.x - e.x) < 200), cry = (e, l, n) => { if (alone(e)) sayUp(e, inTurn(l), n); }; // выноска, если рядом никто не говорит
  const SNAP = [L0('Улыбочку!|Smile!|¡Sonría!'), L0('Подбородок выше!|Chin up!|¡Barbilla arriba!'), L0('Замри! Свет уходит!|Freeze! I\'m losing the light!|¡Quieto! ¡Se va la luz!'), L0('Скажите «сы-ы-ыр»!|Say "chee-ee-eese"!|¡Diga «patata-a-a»!')];
  const MAPS = [L0('Она вверх ногами!|It\'s upside down!|¡Está al revés!'), L0('Это не карта! Это меню!|This isn\'t a map! It\'s a menu!|¡No es un mapa! ¡Es un menú!'), L0('Это вообще другой город!|This is a different city!|¡Pero si es otra ciudad!')];
  const BURN = [L0('ЖЖЁТ!|IT BURNS!|¡QUEMA!'), L0('ГДЕ ТУТ ХОЛОДИЛЬНИК?!|WHERE\'S THE FRIDGE?!|¿¡Y LA NEVERA!?'), L0('НЕ ТРОГАТЬ!|DON\'T TOUCH!|¡NO TOCAR!'), L0('КРЕМ! КРЕМ!|CREAM! CREAM!|¡CREMA! ¡CREMA!')];
  const SAND = [L0('Песок в шортах! Весь!|There\'s sand in my shorts! All of it!|¡Arena en los shorts! ¡Toda!'), L0('Солёная! Кто её солил?!|It\'s salty! Who salted it?!|¡Está salada! ¿¡Quién le echó sal!?'), L0('Рыба в кроссовке! Живая!|Fish in my trainer! A live one!|¡Un pez en la zapatilla! ¡Vivo!'), L0('Я только высох!|I\'d only just dried off!|¡Si me acababa de secar!'), L0('В ухо затекло! Море шумит!|Water in my ear! I hear the sea!|¡Agua en el oído! ¡Oigo el mar!')];
  const COOL = [L0('Ах, хорошо!|Ah, lovely!|¡Ah, qué gusto!'), L0('Ещё! И спину!|Again! Do my back!|¡Otra! ¡Y la espalda!'), L0('Пш-ш-ш-ш…|Tsss-ss-ss…|Chsss-ss-ss…'), L0('Море, не уходи!|Sea, come back!|¡Mar, no te vayas!')];
  const BAGS = [L0('Ко мне! По ноге!|I have! On my foot!|¡Yo! ¡En el pie!'), L0('Тут «хрупкое»! Я тоже!|It says "fragile"! So am I!|¡Pone «frágil»! ¡Yo también!'), L0('Чужой! Мой мягче!|Not mine! Mine\'s softer!|¡No es la mía! ¡La mía es blanda!'), L0('Кто возит кирпичи на море?!|Who takes bricks to the beach?!|¿¡Quién trae ladrillos a la playa!?')];
  const TROD = [L0('Меня затоптал культурный отдых!|Trampled by culture!|¡Me ha pisado la cultura!'), L0('Я не достопримечательность!|I\'m not a landmark!|¡No soy un monumento!'), L0('По мне ходят! Без билета!|They walked on me! No ticket!|¡Me pisan! ¡Y sin entrada!'), L0('Отдыхаю! Отдых на мне!|I\'m on holiday! It\'s on me! Literally!|¡Vacaciones! ¡Encima! ¡De mí!')];
  const TOUR = [L0('Не отстаём! Смотрим налево!|Keep up! Look to the left!|¡No se queden! ¡Miren a la izquierda!'), L0('Справа драка. Тринадцатый век!|On the right, a brawl. 13th century!|A la derecha, una pelea. ¡Siglo trece!'), L0('Этого в шортах не кормить!|Don\'t feed the one in shorts!|¡No den de comer al de los shorts!')], JOIN = [L0('О, экскурсия!|Oh, a tour!|¡Anda, una visita!'), L0('Я с ними! Всем пока!|I\'m with them! Bye, all!|¡Yo voy con ellos! ¡Adiós!')];
  Object.assign(KILL_TIP, { selfie: 'Селфи: уйди вбок с жёлтой полосы', mapper: 'Турист с картой: {b} и {a} в воздухе', burnt: 'Обгоревший: ударь и отойди, сам убежит', allin: 'Круг: бей серией, пока не сдуется' });
  const free = e => { e.st = 'walk'; e.t = 0; e.tok = false; e.cd = Math.round(FOE[e.kind].cd * [1.3, 1, .75][W.diff]); };
  const FREE_ST = ['walk', 'wind', 'hit', 'hurt', 'snap', 'look', 'panic'];
  const STEP = {
    // Селфи-палка: длинный тычок или вспышка полосой вперёд
    selfie(e) {
      if (e.st !== 'snap') { stepFoe(e); if (e.st === 'wind' && e.t === 0 && rng() < .45) { e.st = 'snap'; cry(e, SNAP, 50); } return; }
      e.t++; e.vx = e.vz = 0; if (e.inv > 0) e.inv--; if (e.t === 48) { Sound.sfx.crystal(); fx((x, y, k) => { c.globalAlpha = (1 - k) * .85; c.fillStyle = '#fffbe0'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + e.face * 104, y - 26); c.lineTo(x + e.face * 104, y + 40); c.fill(); c.globalAlpha = 1; }, e.x + e.face * 34, 40, e.z, 12);
        for (const h of W.heroes) if (live(h) && (h.x - e.x) * e.face > 0 && (h.x - e.x) * e.face < 118 && Math.abs(h.z - e.z) < 14) hurt(h, { dmg: 4, src: e, dizzy: 46, stop: 6 }); }
      if (e.t > 72) free(e);
    },
    // Карта закрывает спереди. После трёх ударов в карту турист замечает, что держит её вверх ногами
    mapper(e) { if (e.st === 'look') { e.t++; e.vx = e.vz = 0; e.open = W.t + 2; if (e.t > 90) free(e); return; } const b = e.blk; stepFoe(e); if (b === 10 && (e.maps = (e.maps || 0) + 1) % 3 === 0 && e.st !== 'fall' && e.st !== 'down') { e.st = 'look'; e.t = 0; e.tok = false; sayUp(e, inTurn(MAPS), 90); Sound.sfx.boing(); } },
    // Обгоревший после удара носится по арене: героя сбивает, свои расступаются
    burnt(e) {
      if (e.st !== 'panic') { const was = e.st; stepFoe(e); if (was === 'hurt' && e.st === 'walk') { e.st = 'panic'; e.t = 0; e.done = new Set([e.id]); e.face = e.x > W.cam + VW / 2 ? -1 : 1; cry(e, BURN, 70); Sound.sfx.hic(); } return; }
      e.t++; e.tok = false; e.vx = e.face * 3; e.vz = Math.sin(e.t * .2) * .5; if (e.x < W.cam + 34) e.face = 1; if (e.x > W.cam + VW - 34) e.face = -1; if (e.t % 5 === 0) puff(e.x - e.face * 10, e.z, 0, 1);
      aside(e); for (const q of W.ents) if (q.team === 'h' && live(q) && !q.part && !e.done.has(q.id) && q.st !== 'down' && q.y < 30 && Math.abs(q.x - e.x) < 18 && Math.abs(q.z - e.z) < 10) { e.done.add(q.id); hurt(q, { dmg: 6, src: e, dir: e.face, kb: 2.6, up: 3, stop: 4, heavy: true }); }
      if (e.t > 85) free(e);
    },
    allin(e) { const a = e.armor; stepFoe(e); if (e.st === 'dizzy' && e.t === 1) { fx('ПФ-Ф-Ф-Ф!', e.x, 74, e.z, 60, { txt: '#ffd84a' }); puff(e.x, e.z, 26, 7); Sound.sfx.tape(); } if (a <= 0 && e.armor > 0) sayUp(e, 'Надул обратно!', 70); },
  };
  const DRAW = {
    selfie(e, x, y) { if (e.st !== 'snap') return drawFoe(e, x, y); const a = enemyArt('selfie', e.variant); if (e.t < 48) { const w = Math.round(104 * e.t / 48); c.globalAlpha = .22 + .2 * ((W.t >> 2) & 1); c.fillStyle = '#ffd84a'; c.fillRect(e.face > 0 ? x + 14 : x - 118, y - 10, 104, 20); c.fillRect(e.face > 0 ? x + 14 : x - 14 - w, y - 10, w, 20); c.globalAlpha = 1; } drawSpr(a.extra.snap[0], x, y, a.ax, a.ay, e.face, e.flash > 2); },
    mapper(e, x, y) { if (e.st !== 'look') return drawFoe(e, x, y); const a = enemyArt('mapper', e.variant); drawSpr(a.extra.look[(W.t >> 4) & 1], x, y, a.ax, a.ay, e.face, e.flash > 2); },
    burnt(e, x, y) { if (e.st !== 'panic') return drawFoe(e, x, y); const a = enemyArt('burnt', e.variant); drawSpr(a.extra.run[(e.t >> 2) & 3], x, y, a.ax, a.ay, e.face, e.flash > 2); },
    allin(e, x, y) { if (e.armor > 0) return drawFoe(e, x, y); e.kind = 'allin0'; drawFoe(e, x, y); e.kind = 'allin'; },
  };
  // Обёртка вокруг хода врага: мирное начало сценки
  const STEPS = {}; for (const k in STEP) STEPS[k] = e => {
    if (W.bcn && W.bcn.calm && e.st === 'walk') { const i = foes().indexOf(e), x = W.cam + 300 + i * 52; e.t++; e.vx = Math.abs(x - e.x) > 4 ? Math.sign(x - e.x) * 1.4 : 0; e.vz = 0; e.face = e.vx > 0 ? 1 : -1; return; }
    STEP[k](e);
  };
  // Строка волны: вид, раскраска, сторона, глубина, задержка
  const F = (k, v, s, z, d = 0) => [k, v, s, z, d, { step: STEPS[k], draw: DRAW[k] }], tourist = (k, v, x, z, o) => foe(k, v, x, z, { step: STEPS[k], draw: DRAW[k], ...o });
  const gripe = (h, a) => { const G = W.bcn; if (W.t - (G.gr || -999) < 420 || !alone(h)) return; G.gr = W.t; sayUp(h, inTurn(a), 100); }; // Никита жалуется не чаще раза в семь секунд
  const H0 = () => W.heroes.find(live) || W.heroes[0], packed = () => W.lock && !W.queue.length && !(W.spawnQ && W.spawnQ.length); // последняя волна уже вся на арене
  // Голоса из декораций: [пауза, кто, строка]. Кто: 'nik' или точка [x, y] на экране арены
  function stepVoice() { const v = W.bcn.voice; if (!v) return; if (v.n > 0) { v.n--; return; } v.cur = null; const l = v.q[0]; if (!l) { W.bcn.voice = null; return; } if (v.w === undefined) v.w = l[0]; if (v.w-- > 0) return; v.w = undefined; v.q.shift(); v.n = 80 + Math.round(tr(l[2]).length * 1.4); if (l[1] === 'nik') sayUp(H0(), l[2], v.n); else v.cur = l; }
  const drawVoice = () => { const v = W.bcn && W.bcn.voice; if (v && v.cur) bubble(v.cur[1][0] - W.cam, v.cur[1][1], v.cur[2]); };

  // ================= ИЛЮША ГОРДИТСЯ =================
  const ilia = (f, x, y, face) => { const im = friendSheet('ilia'); if (!im) return; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(face * .5, .5); c.drawImage(im, f % 4 * 192, (f >> 2) * 192, 192, 192, -96 + ILIA_DX[f], -182, 192, 192); c.restore(); };
  const guide = (s, n = 130) => { const g = W.bcn.g; g.say = s; g.n = n; };
  function stepGuide(A) {
    const g = W.bcn.g; if (g.n > 0) g.n--; const a = W.stage.arenas[W.ai], to = a ? a.x + A[W.ai][0] : W.stage.len - 60, d = to - g.x; g.go = Math.abs(d) > 2; if (g.go) { g.x += clamp(d, -2.6, 2.6); g.face = Math.sign(d); g.w = (g.w || 0) + 1; } else g.face = H0().x < g.x ? -1 : 1;
    if (W.lock && !g.go && g.ai !== W.ai) { g.ai = W.ai; if (A[W.ai][1]) g.due = W.t + A[W.ai][2]; } if (g.due && W.t > g.due) { g.due = 0; guide(A[W.ai] ? A[W.ai][1] : '', 150); }
  }
  const guideSpr = () => { const g = W.bcn && W.bcn.g; return g ? [{ x: g.x, z: -3, draw: (x, y) => { if (x > -60 && x < VW + 60) ilia(W.bcn.nap && !W.bcn.nap.done && W.bcn.nap.t > NAP0 ? 15 : g.go ? 4 + ((g.w >> 3) & 3) : g.n > 0 ? 3 : (W.t >> 6) % 5 === 4 ? 2 : 5, x, y, g.face); } }] : []; };
  const guideBub = () => { const g = W.bcn && W.bcn.g; if (g && g.n > 0 && g.say && !g.go) bubble(g.x - W.cam, FLOOR - 86, g.say); };

  // ================= ТАМОЖНЯ (вступление) =================
  const officer = (() => { let k; return () => k || (k = spr(48, 60, g => {
    g.poly([[6, 60], [8, 42], [18, 37], [32, 37], [41, 43], [43, 60]], '#3a6a5a').poly([[20, 37], [31, 37], [26, 46]], '#e8f0f0').r(25, 39, 3, 12, '#26303c').r(10, 45, 6, 2, '#ffd84a').r(34, 45, 6, 2, '#ffd84a').r(33, 50, 4, 4, '#ffd84a');
    g.e(25, 25, 11, 12, '#e8a880', '#c88868', '#f8c8a0').e(37, 26, 2.4, 3, '#e8a880').e(14, 26, 2.4, 3, '#c88868').r(17, 22, 6, 2, '#4a3028').r(28, 22, 6, 2, '#4a3028').r(19, 25, 3, 2, '#ffffff').r(30, 25, 3, 2, '#ffffff').r(20, 25, 2, 2, INK).r(31, 25, 2, 2, INK).e(26, 29, 3, 2.4, '#d08868').r(18, 32, 16, 3, '#4a3028').r(17, 33, 3, 2, '#4a3028').r(32, 33, 3, 2, '#4a3028').r(23, 36, 6, 1, '#a85a4a');
    g.e(25, 11, 15, 6, '#2e5a4c', '#1e4038', '#4a8a74').r(12, 13, 26, 5, '#22443c').poly([[11, 18], [39, 18], [35, 21], [15, 21]], '#16201e').e(25, 12, 3, 3, '#ffd84a'); })); })();
  function drawCustoms() {
    const cu = 8 - talk.length; if (W.stage.id !== 'calle' || W.ended || W.t > 5 || cu < 1 || cu > 3) return; const t = frame, R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    R(0, 0, VW, VH, '#8ab0b8'); for (let i = 0; i < 9; i++) R(i * 60, 60, 2, 130, '#78a0a8'); R(0, 188, VW, 82, '#5a6a80'); R(0, 188, VW, 2, INK); for (let i = 0; i < 12; i++) R(i * 44 - 10, 196, 30, 70, '#647690');
    R(18, 206, 444, 26, INK); R(20, 208, 440, 9, '#2c2a3a'); for (let i = 0; i < 24; i++) R(20 + (i * 20 + (t >> 1)) % 438, 208, 2, 9, '#4c4a60'); R(20, 218, 440, 12, '#8a94a8'); for (const x of [40, 230, 420]) R(x, 230, 10, 34, '#4a5468');
    R(132, 84, 200, 126, INK); R(134, 86, 196, 122, '#c8d0dc'); R(134, 86, 196, 3, '#f4f8ff'); R(142, 94, 180, 100, INK); R(144, 96, 176, 96, '#0c2c3c'); for (let i = 0; i < 6; i++) R(144, 96 + i * 16, 176, 1, '#123c4c');
    // просвеченный рюкзак: сорок бутылок и ленивец, который машет
    c.fillStyle = '#e88a2a'; c.globalAlpha = .55; c.beginPath(); c.moveTo(160, 188); c.lineTo(160, 122); c.quadraticCurveTo(164, 102, 190, 102); c.lineTo(276, 102); c.quadraticCurveTo(302, 102, 306, 122); c.lineTo(306, 188); c.fill(); c.globalAlpha = 1; R(212, 97, 42, 4, '#e88a2a');
    for (let i = 0; i < 40; i++) { const x = 164 + i % 8 * 9 + (i % 8 > 3 ? 70 : 0), y = 110 + (i >> 3) * 15; R(x, y, 7, 12, '#38c890'); R(x + 1, y + 3, 5, 8, '#0c5a50'); R(x + 1, y, 5, 2, '#c8ffe0'); R(x + 1, y + 6, 5, 5, '#e8c050'); }
    c.save(); c.translate(235, 160); const S = '#a8f0ff', D = '#0c2c3c', arm = (...q) => { c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.stroke(); }, claw = (x, y, d) => { for (let i = -1; i < 2; i++) R(x + i * 3 - 1, d > 0 ? y : y - 7, 2, 7, '#ffffff'); }, a = Math.round(Math.sin(t * .16) * 7);
    c.globalAlpha = .3; c.fillStyle = S; c.beginPath(); c.ellipse(0, 4, 19, 23, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.strokeStyle = S; c.lineWidth = 3; arm(-9, -10, -20, 4, -17, 16); claw(-17, 17, 1); arm(9, -10, 21, -20, 20 + a, -38); claw(20 + a, -38, -1); arm(-6, 16, -14, 25); claw(-15, 24, 1); arm(6, 16, 14, 25); claw(15, 24, 1); c.lineWidth = 1;
    R(-1, -12, 3, 28, S); for (let i = 0; i < 4; i++) R(-10 + i, -8 + i * 6, 21 - i * 2, 2, S); c.fillStyle = S; c.beginPath(); c.ellipse(0, -28, 17, 13, 0, 0, 7); c.fill(); c.fillStyle = D; c.save(); c.translate(-8, -28); c.rotate(-.35); c.fillRect(-7, -2, 11, 5); c.restore(); c.save(); c.translate(8, -28); c.rotate(.35); c.fillRect(-4, -2, 11, 5); c.restore(); R(-7, -29, 2, 2, S); R(6, -29, 2, 2, S); R(-3, -26, 6, 3, D); R(-7, -21, 14, 1, D); R(-8, -22, 1, 1, D); R(7, -22, 1, 1, D); c.restore();
    R(144, 96 + (t % 96), 176, 2, 'rgba(160,255,240,.5)'); R(322, 200, 4, 4, t & 16 ? '#ff5a4a' : '#7a2a2a');
    c.save(); c.translate(66, 206); c.scale(1.5, 1.5); c.drawImage(officer(), -24, -60); c.restore(); if (cu > 1) { propAt('bottle', 112, 204, 0); }
    c.save(); c.translate(404, 262); c.scale(1.5, 1.5); drawHeroFrame(cu === 3 ? 122 : 0, 0, 0, -1); c.restore();
  }

  // ================= ГРУППОВОЕ ФОТО =================
  let snap = null;
  function stepPhoto() {
    const G = W.bcn; if (W.ai !== 0 || G.shot2) { G.calm = 0; } let p = G.photo; if (!p) { if (W.ai !== 0 || !W.lock) return; p = G.photo = { t: 0, i: 0 }; G.calm = 1; }
    p.t++; if (G.calm && foes().some(e => ['hurt', 'fall', 'down', 'dizzy', 'grabbed'].includes(e.st))) { p.hx = H0().x - W.cam; p.snap = 1; } // первый удар и есть «естественное» фото
    if (G.calm) { const A = foes()[0], B = foes()[1] || A, q = p.t - 70, L4 = [[0, 'Сфотографируйте нас!'], [85, 0], [120, 'Я моргнул!'], [195, 0], [230, 'А теперь естественно!']]; for (const [at, s] of L4) if (q === at && A) { if (s) sayUp(at === 120 ? B : A, s, 90); else { sayUp(H0(), 'Готово!', 46); flash('#ffffff', 10); Sound.sfx.crystal(); } } if (q > 330) G.calm = 0; }
    if (p.snap) { G.calm = 0; if (!p.at) { p.at = p.t; for (const e of foes()) e.bub = null; const A = foes().find(e => e.kind === 'selfie') || foes()[0]; if (A) sayUp(A, 'Вот! Теперь естественно!', 90); for (const e of foes()) if (e.st === 'walk') { e.st = 'dance'; e.t = 0; e.dance = 70; } } if (p.t === p.at + 2) { flash('#ffffff', 14); Sound.sfx.crystal(); } } else if (!G.calm && !p.gone) { if (foes().some(e => e.st === 'hurt' || e.st === 'fall')) { p.snap = 1; p.gone = 1; p.hx = H0().x - W.cam; } }
  }
  function takeSnap() { const p = W.bcn && W.bcn.photo; if (!p || p.snap !== 1) return; p.snap = 2; snap = snap || mkCanvas(100, 66); const x = snap.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(buf, clamp(p.hx * 2 - 150, 0, 560), 250, 400, 264, 0, 0, 100, 66); }
  function drawSnap() { const p = W.bcn && W.bcn.photo; if (!p || p.snap !== 2) return; const t = p.t - p.at; if (t < 10 || t > 96) return; const k = Math.min(1, (t - 10) / 10, (96 - t) / 10), s = tr(p.cap || 'Естественно!'); c.save(); c.translate(Math.round(540 - 104 * k), 96); c.rotate(.05); c.fillStyle = INK; c.fillRect(-41, -32, 82, 64); c.fillStyle = '#fffaf0'; c.fillRect(-40, -31, 80, 62); c.drawImage(snap, -37, -28, 74, 45); text(c, s, 0, 20, '#5a3a60', { align: 'center', scale: Math.min(1, 74 / (s.length * 8)) }); c.restore(); } // маленький и на секунду: бой важнее

  // ================= ОБЩЕЕ ФОТО (набережная) =================
  // Объявление, потом две секунды всё стоит. Нажал кнопку — «шевельнулся» и получил вспышкой. Двое врагов не выдержат точно
  const G0 = 90, HOLD = 150;
  function stepGroup() {
    const G = W.bcn; let g = G.grp; if (g && g.done) { if (G.photo) G.photo.t++; return false; }
    if (!g) { if (W.ai !== 1 || !W.lock || G.tour || !W.heroes.some(live)) return false; const l = foes().filter(e => e.inside); G.gt = l.length > 1 ? (G.gt || 0) + 1 : G.gt || 0; if (G.gt < 300 || l.length < 2 || W.heroes.some(h => live(h) && ['solo', 'fall', 'down'].includes(h.st))) return false; g = G.grp = { t: 0, bad: [], mv: new Map() }; banner('ОБЩЕЕ ФОТО!', 80, '#8ae0ff'); guide(L0('Улыбаемся! Все! И море тоже!|Smile, everyone! You too, sea!|¡Sonrían todos! ¡El mar también!'), 110); Sound.sfx.cheer(); }
    g.t++; const k = g.t - G0; if (k < 0) return false; if (k === 0) { g.bad = foes().filter(e => e.inside).sort((a, b) => a.id * 7 % 5 - b.id * 7 % 5).slice(0, 2); for (const e of W.ents) e.bub = null; W.ban = null; W.banQ = []; W.radio = null; G.g.n = 0; Sound.sfx.power(); }
    if (k < HOLD) { W.comboT = Math.max(W.comboT, 60); if (k % 50 === 0) Sound.sfx.tick(); if (k > 34) W.heroes.forEach((h, i) => { if (!live(h) || g.mv.has(h)) return; const p = pads[i]; if (['l', 'r', 'u', 'd', 'a', 'b', 'c'].some(q => p.held[q] || p.hit[q])) { g.mv.set(h, k); Sound.sfx.bad(); } }); return true; }
    g.done = 1; flash('#ffffff', 18, .8); Sound.sfx.crystal(); G.photo = { t: 0, at: 0, i: 0, snap: 1, hx: H0().x - W.cam, cap: g.mv.size ? 'Смазано' : 'Красавцы!' }; for (const e of g.bad) if (live(e)) hurt(e, { dmg: 14, dir: -e.face, dizzy: 120, stop: 2, heavy: true, type: 'zone' });
    for (const h of W.heroes) if (live(h)) { if (g.mv.has(h)) { h.inv = 0; hurt(h, { dmg: 7, dir: -h.face, stun: 22, kb: 1, stop: 2, type: 'zone' }); fx('ШЕВЕЛЬНУЛСЯ!', h.x, 64, h.z, 70, { txt: '#ff7a5a' }); } else { h.courage = Math.min(100, h.courage + 40); fx('НЕ МОРГНУЛ!', h.x, 64, h.z, 70, { txt: '#a8e85c' }); } } return false;
  }
  function drawGroup() {
    const g = W.bcn && W.bcn.grp, k = g ? g.t - G0 : -1; if (k < 0 || g.done || talk.length) return; const q = clamp(k / 10, 0, 1), m = Math.round(lerp(40, 14, q)); c.fillStyle = 'rgba(18,10,28,.35)'; c.fillRect(0, 0, VW, 26); c.fillRect(0, 226, VW, 44); c.fillStyle = '#ffffff';
    for (const [x, y, a, b] of [[m, m + 16, 1, 1], [VW - m, m + 16, -1, 1], [m, 224, 1, -1], [VW - m, 224, -1, -1]]) { c.fillRect(a > 0 ? x : x - 34, b > 0 ? y : y - 3, 34, 3); c.fillRect(a > 0 ? x : x - 3, b > 0 ? y : y - 24, 3, 24); } if ((k >> 4) & 1) { c.fillStyle = '#ff3a4a'; c.beginPath(); c.arc(VW - 34, 44, 5, 0, 7); c.fill(); }
    { const fw = Type.width(c, tr('ЗАМРИ!'), 3); text(c, 'ЗАМРИ!', 226, 40, '#ffd84a', { align: 'center', scale: 3, line: INK }); text(c, String(Math.max(1, 3 - Math.floor(k / 50))), 226 + fw / 2 + 20, 40, '#ffffff', { align: 'center', scale: 3, line: INK }); } text(c, 'Отпусти все кнопки', 240, 236, '#fff4dc', { align: 'center', scale: 1.5, line: INK });
    for (const [i, e] of g.bad.entries()) if (k > 50 + i * 40) { const x = e.x - W.cam, y = FLOOR + e.z - e.ht - 8; if (k < 96 + i * 60) bubble(x, y, i ? 'Нос чешется!' : 'Я моргнул!'); else if ((k >> 2) & 1) text(c, '!', x, y - 6, '#ff3a4a', { align: 'center', scale: 2, line: INK }); } for (const [h, t] of g.mv) if (k - t < 90) bubble(h.x - W.cam, FLOOR + h.z - h.y - h.ht - 8, L0('Это не я! Это колено!|Not me! That was my knee!|¡Yo no! ¡Ha sido la rodilla!'));
  }

  // ================= БАГАЖ С ЛЕСТНИЦЫ =================
  const COLS = [['#e8604c', '#ff9a80', '#a83c40'], ['#38a088', '#78d0b0', '#286c68'], ['#f0b030', '#ffdc78', '#b87828'], ['#a060c0', '#cc98e4', '#6c3c8c'], ['#3c70c8', '#7cacf0', '#28488c']];
  const bagImg = (() => { const m = {}; return i => m[i] || (m[i] = spr(30, 34, g => { const [a, li, dk] = COLS[i]; g.r(10, 1, 2, 7, '#8a90a8').r(18, 1, 2, 7, '#8a90a8').r(9, 1, 12, 2, '#c8d0e0').r(3, 8, 24, 21, a).r(3, 8, 24, 2, li).r(3, 8, 2, 21, li).r(24, 10, 3, 19, dk).r(3, 27, 24, 2, dk); for (const x of [9, 15, 20]) g.r(x, 11, 1, 15, dk); if (i === 4) { for (const [x, y] of [[7, 13], [12, 18], [18, 12], [22, 20], [7, 23], [17, 24]]) g.r(x, y, 2, 2, '#ffffff'); } else g.e(12, 17, 3.4, 3.4, '#fff4dc').r(17, 20, 6, 4, ['#ffe060', '#ff9ac0', '#60c8e0', '#ffe060'][i]); g.e(7, 30, 2.4, 2.4, '#2c2a3a').e(22, 30, 2.4, 2.4, '#2c2a3a'); })); })();
  drawBg.bcn.bag = bagImg; // чемодан Никиты (4) нужен и в погоне
  const drawBag = (i, x, y, s, t) => { const im = bagImg(i); c.save(); c.translate(Math.round(x), Math.round(y - 16 * s)); c.rotate(Math.floor(t / 4) * Math.PI / 4); c.drawImage(im, -16 * s, -17 * s, 32 * s, 34 * s); c.restore(); };
  const STX = 720, DOWN = 56, ROLL = 38;
  function stepBags() {
    const G = W.bcn; if (W.ai !== 1 || !W.lock) { G.bags = null; return; }
    if (!G.bags) { if (!foes().length) return; G.bw = (G.bw || 260) + 1; if (G.bw < 420) return; G.bw = 0; G.bn = (G.bn || 0) + 1; G.bags = { t: 0, l: [0, 1, 2].map(i => ({ t0: i * 30, i: (G.bn + i) % 4 })) }; Sound.sfx.rumble(); banner('БЕРЕГИСЬ! БАГАЖ!', 70, '#ffb84a'); }
    const B = G.bags; B.t++; if (B.t === 74 && G.bn === 1) guide('Не бойся! Это к кому-то приехали!', 150); for (const b of B.l) { const k = B.t - b.t0; if (k === 1) { b.sx = STX + (b.i % 3 - 1) * 22; b.tx = clamp(H0().x, W.cam + 40, W.cam + VW - 40); } if (k > 0 && k < DOWN && k % 11 === 0) Sound.sfx.land();
      if (k === DOWN) { Sound.sfx.slam(); shake(3); puff(b.sx, 2, 0, 5); shot({ x: b.sx, z: 0, y: 6, vx: (b.tx - b.sx) / ROLL, vz: 70 / ROLL, dmg: 8, r: 12, kb: 2.4, up: 2.6, life: 90, pierce: 9, name: 'crate', onHit(s, e) { if (e.team === 'h') gripe(e, BAGS); }, draw: (s, x, y) => drawBag(b.i, x, y + 6 - Math.abs(Math.sin(s.t * .28)) * 9, 1, s.t), step(s) { if (s.t % 6 === 0) puff(s.x, s.z, 0, 1); if (s.z > 96) s.dead = true; if (s.team === 'e') for (const e of foes()) if (!e.boss && !(s.hitF = s.hitF || new Set()).has(e.id) && e.st !== 'down' && Math.abs(e.x - s.x) < 13 + e.w && Math.abs(e.z - s.z) < 9 && e.y < 30) { s.hitF.add(e.id); hurt(e, { dmg: 11, dir: Math.sign(s.vx) || 1, kb: 2.6, up: 3.2, stop: 3, heavy: true, type: 'bag' }); } } }); } }
    if (B.t > 60 + DOWN + 60) G.bags = null;
  }
  function drawBags() {
    const B = W.bcn && W.bcn.bags; if (!B) return; for (const b of B.l) { const k = B.t - b.t0; if (k < 1 || k >= DOWN + ROLL) continue; const x0 = b.sx - W.cam, x1 = b.tx - W.cam;
      if (k < DOWN + 6) { c.globalAlpha = .26 + .2 * ((W.t >> 2) & 1); c.fillStyle = '#ff5a3a'; c.beginPath(); c.moveTo(x0 - 11, FLOOR); c.lineTo(x0 + 11, FLOOR); c.lineTo(x1 + 15, FLOOR + 70); c.lineTo(x1 - 15, FLOOR + 70); c.fill(); c.globalAlpha = 1; const q = (W.t % 24) / 24; text(c, '▼', lerp(x0, x1, q), FLOOR + 62 * q, '#fff4dc', { align: 'center', shadow: INK }); }
      if (k < DOWN) { const u = k / DOWN, st = Math.floor(u * 13), v = u * 13 - st; drawBag(b.i, lerp(STX + (b.sx - STX) * .5, b.sx, u) - W.cam, 77 + (st + v) * 8 - Math.sin(v * 3.14) * 9, .5 + .5 * u, k); } }
  }

  // ================= ТИХИЙ ЧАС =================
  const GX = 1200, GY = 88, NAP0 = 66, NAP1 = 372, NAPE = 420;
  const granny = (() => { const m = {}; return f => m[f] || (m[f] = spr(44, 52, g => {
    g.e(21, 42, 14, 12, '#5a4a8a', '#3c2c68', '#7a6ab0').e(21, 34, 11, 7, '#d86880', '#a04860', '#f098a8'); for (let i = 0; i < 6; i++) g.r(12 + i * 3, 38 + (i & 1), 2, 2, '#f8d0b8'); // шаль
    g.e(20, 18, 11, 12, '#d8d4e4', '#a8a0c0', '#ffffff').e(16, 5, 5.5, 5, '#d8d4e4', '#a8a0c0', '#ffffff').e(23, 20, 9, 10, '#f0b890', '#d08c70', '#ffd8b4').r(15, 11, 15, 3, '#d8d4e4'); // волосы, пучок, лицо
    for (const x of [18, 25]) g.r(x, 17, 6, 1, '#4a3450').r(x, 22, 6, 1, '#4a3450').r(x, 17, 1, 6, '#4a3450').r(x + 5, 17, 1, 6, '#4a3450').r(x + 1, 18, 4, 4, '#e0f0ff').r(x + 3, f === 1 ? 20 : 19, 2, 2, INK); g.e(30, 23, 2, 1.6, '#e89878').e(18, 26, 2, 1.4, '#f09080');
    if (f === 1) g.r(24, 26, 5, 1, '#8a3040').e(10, 40, 3, 3, '#f0b890').e(32, 40, 3, 3, '#f0b890'); // ждёт, поджав губы
    else { g.e(26, 27, 3.4, 3, '#8a3040').r(24, 25, 5, 1, '#ffffff'); if (f === 0) g.l(9, 42, 5, 30, '#5a4a8a', 5).e(5, 27, 3, 3, '#f0b890').l(33, 42, 38, 30, '#5a4a8a', 5).e(38, 27, 3, 3, '#f0b890'); // кричит
      else g.l(33, 42, 37, 28, '#5a4a8a', 5).e(37, 25, 3, 3, '#f0b890').e(37, 14, 6, 6, '#e8483c', '#a82c38', '#ff9080').e(37, 14, 4, 4, '#fff8e8').r(37, 11, 1, 4, INK).r(37, 14, 3, 1, INK).e(33, 7, 2.2, 2, '#f8c840').e(41, 7, 2.2, 2, '#f8c840'); } // будильник
  })); })();
  const slipper = (() => { let k; return () => k || (k = spr(16, 9, g => g.e(8, 5, 6.5, 3, '#d85a80', '#a03c60', '#ff98b0').e(4, 4, 2.6, 2, '#f8d0c0'))); })();
  function stepNap() {
    const G = W.bcn; let n = G.nap; if (!n) { if (W.ai !== 2 || !packed() || foes().length < 2 || !foes().every(e => e.inside) || !W.heroes.some(live)) { G.nw = 0; return false; } if ((G.nw = (G.nw || 0) + 1) < 130 || W.heroes.some(h => live(h) && ['solo', 'fall', 'down'].includes(h.st))) return false; n = G.nap = { t: 0, poke: 0, cb: W.combo, sv: W.ents.map(e => [e, e.draw]) }; for (const e of W.ents) e.bub = null; Sound.sfx.door(); }
    if (n.done) return false; n.t++; W.combo = n.cb; W.comboT = Math.max(W.comboT, 60); const t = n.t;
    if (t === 26) { Sound.sfx.slam(); shake(4); } if (t === NAP0 - 6) for (const q of n.sv) { const e = q[0]; e.draw = napDraw; q[2] = e.inv; e.inv = 0; } if (t >= NAP0 && t < NAP1) Sound.pause(true); // музыка встаёт на паузу и потом продолжит с той же ноты
    if (t > NAP0 + 20 && t < NAP1 - 60 && (hit.a || hit.b || hit.c) && !n.sl) { n.poke++; n.sl = 1; } if (n.sl && ++n.sl > 74) n.sl = 0;
    if (t === NAP1 - 100) for (const h of W.heroes) if (live(h)) h.hp = Math.min(h.max, h.hp + 20);
    if (t === NAP1) { Sound.pause(false); Sound.sfx.key(); shake(5); flash('#ffe8a0', 8); } if (t > NAP1 && t < NAPE - 10 && t % 6 === 0) { Sound.sfx.tick(); shake(3); }
    if (t >= NAPE) { for (const [e, d, v] of n.sv) { e.draw = d; e.inv = v; } n.done = 1; for (const h of W.heroes) if (live(h)) fx('+20', h.x, 60, h.z, 60, { txt: '#a8e85c' }); return false; }
    return true;
  }
  function napDraw(e, x) {
    const y = FLOOR + e.z, n = W.bcn.nap, k = n.t - NAP0 + 6; x = Math.round(x); const br = (W.t + e.id * 17) % 80 < 40 ? 0 : 1, z = k > 24 && n.t < NAP1;
    if (e.team === 'h') { const bonk = n.sl > 34 && n.sl < 58; drawHeroFrame(k < 8 ? 115 : n.t > NAP1 ? 11 : bonk ? 117 : 116, x, y - (k < 8 ? 8 - k : 0) - (bonk ? 0 : br), e.face, e.suit || (e.n ? 'p2' : 'none')); }
    else { if (!STEP[e.kind]) return; const h = H0(), hx = h.x - W.cam, dx = x - hx; if (Math.abs(dx) < 46 && Math.abs(e.z - h.z) < 18) { const d = hx > 400 ? -1 : hx < 80 ? 1 : Math.sign(dx) || 1; x = Math.round(lerp(x, hx + d * 46, clamp(Math.min(k / 12, (NAPE - n.t) / 12), 0, 1))); } const a = enemyArt(e.kind, e.variant), l = k < 8 ? a.fall : n.t > NAP1 ? a.hurt : a.down; drawSpr(l[0], x, y - (n.t < NAP1 ? br : 0), a.ax, a.ay, e.face, false); }
    if (z) for (let i = 0; i < 2; i++) { const q = ((W.t + e.id * 31 + i * 45) % 90) / 90; text(c, 'Z', x + 8 + q * 14, y - 22 - q * 26, q < .7 ? '#fff4dc' : '#a898c8', { scale: q > .4 ? 2 : 1, shadow: INK }); }
  }
  function drawNapBack() {
    const n = W.bcn && W.bcn.nap; if (!n || n.done || n.t < 6) return; const x = GX - W.cam, t = n.t, up = Math.round(clamp((t - 8) / 12, 0, 1) * 44 - clamp((t - NAPE + 12) / 10, 0, 1) * 44), f = t < NAP0 + 14 || t > 256 && t < 330 ? 0 : t < NAP1 - 4 ? 1 : 2;
    c.fillStyle = '#ffd890'; c.fillRect(x - 18, GY - 53, 36, 53); c.fillStyle = '#fff0c0'; c.fillRect(x - 18, GY - 53, 36, 3); c.save(); c.beginPath(); c.rect(x - 30, GY - 60, 64, 60); c.clip(); c.drawImage(granny(f), Math.round(x - 21), GY - up - 2 + (f === 2 ? (t >> 1) & 1 : 0)); c.restore();
    c.fillStyle = INK; c.fillRect(x - 48, GY - 20, 96, 2); for (let i = -48; i < 48; i += 4) c.fillRect(x + i, GY - 19, 1, 18); c.fillStyle = '#6a5a7a'; c.fillRect(x - 48, GY - 20, 96, 1);
  }
  function drawNapFront() {
    const n = W.bcn && W.bcn.nap; if (!n || n.done) return; const t = n.t, x = GX - W.cam, k = clamp((t - NAP0) / 30, 0, 1) - clamp((t - NAP1) / 6, 0, 1), h = H0(), say1 = (a, b) => t > a && t < b;
    if (k > 0) { c.globalAlpha = .38 * k; c.fillStyle = '#1c1048'; c.fillRect(-9, -9, VW + 18, GY - 52); c.fillRect(-9, GY - 61, x - 51, VH); c.fillRect(x + 60, GY - 61, VW, VH); c.fillRect(x - 60, GY + 4, 120, VH); c.globalAlpha = 1; }
    if (say1(20, NAP0 + 14)) text(c, 'ТИХИЙ ЧАС!', 240, 100, '#ffd84a', { align: 'center', scale: 3, line: INK }); if (say1(256, 336)) bubble(x, 36, 'Кто храпит в ля миноре?!'); if (t > NAP1) bubble(x, 36, 'Всё! Деритесь дальше!');
    if (say1(NAP0 + 20, NAP0 + 92) && !n.sl) bubble(h.x - W.cam, FLOOR + h.z - 34, 'Драка лёжа! Мечта!'); const e = n.sv.map(q => q[0]).find(q => q.team === 'e' && live(q)); if (e && say1(172, 246)) bubble(e.x - W.cam, FLOOR + e.z - 34, 'Подвинься.');
    if (n.sl) { const q = n.sl, hx = h.x - W.cam, hy = FLOOR + h.z - 14; if (q < 34) { const u = clamp((q - 8) / 26, 0, 1); if (u > 0) { c.save(); c.translate(lerp(x, hx, u), lerp(GY - 20, hy, u) - Math.sin(u * 3.14) * 30); c.rotate(q * .6); c.drawImage(slipper(), -8, -4); c.restore(); } } else if (q < 58) { propAt('star', hx + 6, hy - 14, q >> 2); bubble(hx, FLOOR + h.z - 48, 'Сплю! Сплю!'); } }
  }

  // ================= ИВАН ЗАКРЫВАЕТ ОКНА =================
  const WIN = [52, 150, 348, 452, 839, 916, 1100, 1303], shut = new Map();
  function drawIvan() {
    const T = W.t, vis = WIN.filter(x => x > W.cam + 20 && x < W.cam + VW - 20); if (!vis.length || W.bcn.nap && !W.bcn.nap.done) return; const n = Math.floor(T / 210), t = T % 210;
    vis.forEach((wx, i) => { const x = Math.round(wx - W.cam), k = n % vis.length; let q = 0; if (k === i) { q = clamp((t - 90) / 16, 0, 1); if (t > 14 && t < 106) { c.save(); c.beginPath(); c.rect(x - 12, 38, 24, 31); c.clip(); c.fillStyle = '#3c2c58'; c.fillRect(x - 12, 38, 24, 31); drawFriend('ivan', t > 80 ? 3 : 0, x, 110 + clamp(14 - (t - 14) * 2, 0, 14), 1, .42); c.restore(); } } else if ((n - 1 + vis.length) % vis.length === i && n) q = 1 - clamp((t - 100) / 14, 0, 1); // закрыл следующее, а это за спиной открыли
      if (q > 0) { const w = Math.round(12 * q); for (const d of [0, 1]) { const X = d ? x + 12 - w : x - 12; c.fillStyle = INK; c.fillRect(X, 38, w, 31); c.fillStyle = '#c8885a'; c.fillRect(X + 1, 39, Math.max(0, w - 2), 29); c.fillStyle = '#8a5636'; for (let y = 42; y < 67; y += 4) c.fillRect(X + 1, y, Math.max(0, w - 2), 1); } } });
  }

  // ================= БАНАН И ВОЛНА =================
  // n — сколько человек ещё держится: сзади пустеет первым
  const swim = (g, x, y, i) => { const s = ['#f08860', '#f6b48a', '#e09a6c'][i]; g.e(x, y, 6, 7, ['#e8486a', '#38a088', '#8a58b8'][i]).e(x + 1, y - 13, 5, 6, s).e(x, y - 17, 5.4, 3, ['#7a4a28', '#e0a040', '#f8b8c8'][i]).r(x + 3, y - 14, 2, 2, INK).r(x + 3, y - 10, 3, 2, '#6a1a24'); return s; };
  const banana = (() => { const K = []; return n => K[n] || (K[n] = spr(112, 44, g => { g.poly([[2, 26], [12, 32], [98, 32], [108, 22], [111, 24], [104, 38], [92, 42], [18, 42], [6, 36]], '#ffd030').poly([[12, 32], [98, 32], [96, 34], [14, 34]], '#fff0a0').poly([[10, 39], [102, 39], [92, 42], [18, 42]], '#c88a28').r(107, 20, 4, 5, '#7a5030').r(1, 24, 3, 4, '#7a5030'); for (let i = 3 - n; i < 3; i++) { const x = 24 + i * 29, s = swim(g, x, 26, i); g.l(x + 2, 22, x + 9, 27, s, 3); } })); })();
  const WAIT = L0('ПОДОЖДИ-И-ТЕ!|WAI-I-IT!|¡ESPERA-A-AD!');
  // Последний упавший: бежит за пустым бананом прямо по воде
  const runner = (() => { const K = []; return f => K[f] || (K[f] = spr(40, 46, g => { const s = '#f08860'; g.l(18, 30, f ? 27 : 12, 38, s, 4).l(18, 30, f ? 11 : 24, f ? 35 : 41, s, 4); swim(g, 18, 25, 0); g.l(20, 21, 31, f ? 14 : 18, s, 3).l(15, 21, 6, f ? 18 : 24, s, 3); })); })();
  function stepSea() {
    const G = W.bcn; if (W.ai !== 0 || !W.lock) { G.sea = null; return; } let s = G.sea; if (!s) { if (!foes().length) return; G.sw = (G.sw || 660) + 1; if (G.sw < 900) return; G.sw = 0; G.sn = (G.sn || 0) + 1; s = G.sea = { t: 0, hit: new Set() }; Sound.sfx.dash(); }
    s.t++; if (s.t === 40) { if (G.sn <= 2) banner('ВОЛНА! ПРЫГАЙ!', 74, '#8ae0ff', 44); Sound.sfx.rumble(); } if (s.t === 100) { Sound.sfx.stomp(); shake(5); if (G.sn === 1) G.voice = { q: [[10, [150, 96], 'Тысяча сто вторая… Эта уже была.']], n: 0 }; else if (G.sn === 3) G.voice = { q: [[10, [150, 96], L0('Сбился. Море, давай сначала.|Lost count. Sea, start again.|Me he perdido. Mar, desde el principio.')]], n: 0 }; } const f = (s.t - 104) * 2.6;
    if (f >= 0 && f < 78) for (const e of W.ents) if (live(e) && !e.boss && !s.hit.has(e.id) && e.y < 10 && e.st !== 'down' && Math.abs(e.z - f) < 5) { s.hit.add(e.id); if (e.team === 'h') hurt(e, { dmg: 7, dir: -e.face, kb: 1, up: 2.8, stop: 2, heavy: true, type: 'wave' }); else if (!e.part && !(e.inv > 0) && !['grabbed', 'fall', 'aim', 'ride'].includes(e.st)) { e.tok = false; knock(e, -e.face, 1, 2.8); } /* волна врагов роняет, но не ранит: нарочно их под неё не заманить */ if (e.team === 'h') gripe(e, SAND); else if (e.kind === 'burnt' && !s.ah && alone(e)) { s.ah = 1; sayUp(e, inTurn(COOL), 80); } }
    if (s.t === 122 && G.sn === 1) for (let i = 0; i < 2; i++) { const e = tourist(i ? 'burnt' : 'selfie', i + 1, W.cam + 190 + i * 90, 6, { y: 46 }); e.st = 'fall'; e.t = 0; e.vy = 3; e.vz = .8; e.vx = i ? .8 : -.8; e.inside = true; }
    if (s.t > 175) G.sea = null;
  }
  const NEAR = [[69, 81], [305, 317], [398, 480], [545, 557], [747, 759], [798, 952]]; // пальмы, киоск и клуб стоят ближе моря: банан идёт за ними
  function drawSeaBack() {
    const s = W.bcn && W.bcn.sea; if (!s) return; const t = s.t, x = -90 + t * 5.6, k = (W.bcn.sn - 1) % 4, rx = -120 + t * 4.4; if (x < VW + 10 || k === 3 && rx < VW + 20) { const y = 100 + Math.sin(t * .3) * 2; c.save(); c.beginPath(); let l = -9; for (const [a, b] of NEAR) { const p = a - W.cam, q = b - W.cam; if (q < -9 || p > VW + 9) continue; if (p > l) c.rect(l, 0, p - l, 128); l = q; } if (l < VW + 9) c.rect(l, 0, VW + 9 - l, 128); c.clip(); c.drawImage(banana(3 - k), Math.round(x), Math.round(y), 78, 31); c.fillStyle = '#e8fcff'; for (let i = 0; i < 14; i++) c.fillRect(Math.round(x - i * 5 + (t * i) % 4), Math.round(y + 27 - ((t * 3 + i * 7) % 10)), 4, 2); if (k === 3) { c.drawImage(runner((t >> 2) & 1), Math.round(rx - 14), 91, 28, 32); for (let i = 0; i < 6; i++) c.fillRect(Math.round(rx - 4 - i * 5), 119 - (t * 3 + i * 5) % 8, 3, 2); } c.restore(); if (k === 3) { if (t > 20 && t < 96) bubble(clamp(rx, 76, 404), 94, WAIT); } else if (t > 6 && t < 60) bubble(clamp(x + 40, 60, 420), 94, 'БА-НА-А-АН!'); }
    if (t > 40 && t < 104) { c.globalAlpha = .2 + .16 * ((W.t >> 2) & 1); c.fillStyle = '#58c8f0'; c.fillRect(0, FLOOR, VW, DEPTH); c.globalAlpha = 1; for (let i = 0; i < 6; i++) text(c, '▼', 40 + i * 80, FLOOR + 6 + ((t * 1.2 + i * 9) % 56), '#e8fcff', { align: 'center', shadow: INK }); }
    if (t > 92 && t < 112) { const h = Math.sin((t - 92) / 20 * 3.14) * 46; for (let i = 0; i < 60; i++) { const X = i * 8 + (t & 3), H = h * (.6 + .4 * Math.sin(i * 1.7)); c.fillStyle = i & 1 ? '#a8e8f8' : '#58b8d8'; c.fillRect(X, FLOOR - H, 8, H); c.fillStyle = '#fff'; c.fillRect(X, FLOOR - H, 8, 3); } }
  }
  const seaSpr = () => { const s = W.bcn && W.bcn.sea, f = s ? (s.t - 104) * 2.6 : -1; return f >= 0 && f < 92 ? [{ x: W.cam, z: f, draw: () => { const y = FLOOR + f; for (let i = 0; i < 61; i++) { const h = 9 + Math.sin(i * .9 + s.t * .4) * 3 + (i % 3), X = i * 8; c.fillStyle = '#2c88b0'; c.fillRect(X, y - h, 8, h + 2); c.fillStyle = '#78d8ec'; c.fillRect(X, y - h + 2, 8, 4); c.fillStyle = '#ffffff'; c.fillRect(X, y - h - 1, 8, 3); } c.globalAlpha = .35; c.fillStyle = '#58b8d8'; c.fillRect(0, y - 24, VW, 22); c.globalAlpha = 1; } }] : []; };

  // ================= ЭКСКУРСИЯ =================
  const umb = (() => { let k; return () => k || (k = spr(26, 30, g => { g.l(13, 8, 13, 28, '#7a5030', 1).poly([[1, 11], [6, 4], [13, 1], [20, 4], [25, 11]], '#ffd030').poly([[8, 11], [10, 3], [16, 3], [18, 11]], '#e8483c').r(13, 0, 1, 2, INK); })); })();
  function stepTour() {
    const G = W.bcn; if (W.ai !== 1 || !W.lock) { G.tour = null; return; } if (!G.promo && W.t > 0 && foes().length) { G.promo = 1; const P = [875, 74]; G.voice = { q: [[60, P, 'Вечеринка! Бесплатно! Почти!'], [6, 'nik', 'До утра?'], [6, P, 'До августа!']], n: 0 }; }
    let s = G.tour; if (!s) { if (!foes().length) return; G.tw = (G.tw || 260) + 1; if (G.tw < 620) return; G.tw = 0; const d = H0().x - W.cam > 240 ? 1 : -1; s = G.tour = { say: inTurn(TOUR), t: 0, d, z: clamp(H0().z, 8, 62), x: d > 0 ? W.cam - 50 : W.cam + VW + 50, hit: new Set(), l: [['mapper', 0], ['selfie', 0], ['burnt', 1], ['mapper', 2], ['selfie', 2], ['selfie', 1]] }; banner('ЭКСКУРСИЯ! В СТОРОНУ!', 70, '#ffd84a'); Sound.sfx.cheer(); }
    s.t++; if (s.t < 62) return; if (s.t === 62) Sound.sfx.boing(); s.x += s.d * 2.7; if (s.t % 7 === 0) { puff(s.x - s.d * 40, s.z, 0, 1); Sound.sfx.land(); } const tail = s.x - s.d * (s.l.length * 25 - 8);
    for (const e of W.ents) if (live(e) && !e.boss && !e.part && !s.hit.has(e.id) && e.y < 26 && e.st !== 'down' && Math.abs(e.z - s.z) < 10 && e.x - Math.min(s.x, tail) > -12 && e.x - Math.max(s.x, tail) < 12) { s.hit.add(e.id);
      if (e.team === 'e' && !e.heavy && !s.joined && e.st !== 'grabbed' && e.st !== 'fall') { s.joined = 1; s.l.push([e.kind, e.variant]); koFx(e); e.gone = true; e.tok = false; s.new = 90; s.bye = inTurn(JOIN); Sound.sfx.item(); continue; } // отвлёкся на экскурсию и ушёл с ней
      hurt(e, { dmg: e.team === 'h' ? 7 : 10, dir: s.d, kb: 2.6, up: 3, stop: 4, heavy: true, type: 'tour' }); if (e.team === 'h') gripe(e, TROD); }
    if (s.new > 0) s.new--; if ((tail - W.cam - VW / 2) * s.d > VW / 2 + 50) G.tour = null;
  }
  function drawTourBack() { const s = W.bcn && W.bcn.tour; if (!s || s.t > 70 || !((W.t >> 2) & 1)) return; c.fillStyle = 'rgba(255,90,60,.36)'; c.fillRect(0, FLOOR + s.z - 9, VW, 18); text(c, s.d > 0 ? '→→' : '←←', s.d > 0 ? 8 : 456, FLOOR + s.z - 4, '#fff4dc', { shadow: INK }); }
  const tourSpr = () => { const s = W.bcn && W.bcn.tour; if (!s || s.t < 60) return []; return s.l.map(([k, v], i) => ({ x: s.x - s.d * i * 25, z: s.z + (i & 1 ? 2 : -2), draw: (x, y) => { const a = enemyArt(k, v); drawSpr(a.walk[((s.t >> 3) + i) & 3], x, y, a.ax, a.ay, s.d, false); if (!i) { c.drawImage(umb(), Math.round(x - 13 + s.d * 14), y - 70 + ((s.t >> 3) & 1)); if (s.t < 190) bubble(x, y - 72, s.say); } if (i === s.l.length - 1 && s.new > 0) bubble(x, y - 52, s.bye); } })); };
  // Кирюшка у воды и Борис под зонтом: стоят у парапета, в драку не лезут
  const locals = () => [{ x: 150, z: -5, draw: (x, y) => { if (x < -60 || x > 540) return; drawFriend('kir', 15, x, y, 1, .42); } }, { x: 612, z: -5, draw: (x, y) => { if (x < -60 || x > 540) return; c.fillStyle = INK; c.fillRect(x + 3, y - 74, 4, 74); c.fillStyle = '#f0e8d8'; c.fillRect(x + 4, y - 74, 2, 73); for (let i = 0; i < 6; i++) { c.fillStyle = i & 1 ? '#fff4dc' : '#e8486a'; c.beginPath(); c.moveTo(x + 5, y - 90); c.lineTo(x - 31 + i * 12, y - 68); c.lineTo(x - 19 + i * 12, y - 68); c.fill(); } c.fillStyle = INK; c.fillRect(x - 32, y - 68, 74, 1); const g = ART.goat.walk[0]; c.drawImage(g, Math.round(x - g.width / 2), y - g.height + 1); c.fillStyle = INK; c.fillRect(x + g.width / 2 - 16, y - g.height + 13, 13, 5); c.fillStyle = '#8ae0ff'; c.fillRect(x + g.width / 2 - 14, y - g.height + 14, 3, 1); } }];

  // ================= УРОВНИ =================
  const make = (o, my) => { const s = fight(o), step = s.step, back = s.drawBack, spr0 = s.sprites, retry = s.onRetry; Object.defineProperty(s, 'music', { get: () => Sound.SONGS.e_bcn ? 'e_bcn' : 'e_market' }); return Object.assign(s, {
    init() { W.bcn = { g: { x: my.guide[0][0], face: -1, n: 0 } }; for (const k of ['selfie', 'mapper', 'burnt', 'allin', 'allin0']) for (let v = 0; v < 3; v++) enemyArt(k, v); if (my.init) my.init(); },
    step(W) { if (my.first && my.first() === true) return true; hush(); stepGuide(my.guide); stepVoice(); my.step(); return step(W); }, onRetry(W) { retry(W); Sound.pause(false); const G = W.bcn; W.bcn = { g: { ...G.g, n: 0 }, photo: G.photo && { ...G.photo, t: 9999 }, shot2: 1, promo: G.promo, grp: G.grp && G.grp.done ? G.grp : undefined }; },
    drawBack(W) { back(W); my.back(); }, sprites: W => [...spr0(W), ...guideSpr(), ...(my.sprites ? my.sprites() : [])], drawFront() { if (my.front) my.front(); if (!talk.length) { guideBub(); drawVoice(); } }, hud() { if (my.hud) my.hud(); } }); };
  // Финал улочек: чемодан Никиты трогается и катится под горку, пока говорят
  function drawMine() { if (W.ai < 3 && !W.ended) return; const G = W.bcn, x = 1372 - W.cam, k = talk.length ? (G.run = (G.run || 0) + 1) : 0, X = x + k * k * .012; if (X > VW + 40) return; const im = bagImg(4); c.save(); c.translate(Math.round(X), FLOOR + 14 - (k ? Math.abs(Math.sin(k * .2)) * 3 : 0)); c.rotate(k ? Math.sin(k * .2) * .08 : 0); c.drawImage(im, -16, -33); c.restore(); }
  STAGES.calle = make({ id: 'calle', press: 1, bg: 'calle', hpK: 1.21, combo: 22, clean: 120, arenas: [
    { x: 0, waves: [[F('selfie', 0, 1, 24), F('mapper', 0, 1, 50, 30)], [F('selfie', 1, -1, 30), F('selfie', 2, 1, 54, 10), F('mapper', 1, 1, 18, 40)], [F('burnt', 0, 1, 34), F('mapper', 2, -1, 52, 20), F('selfie', 0, 1, 16, 40)]], items: [['bottle', 90, 60], ['crate', 180, 16]] },
    { x: 480, waves: [[F('burnt', 0, 1, 34), F('selfie', 0, 1, 56, 40), F('selfie', 1, -1, 18, 60)], [F('burnt', 1, -1, 24), F('mapper', 2, 1, 50, 20), F('selfie', 2, 1, 20, 50)], [F('allin', 2, 1, 34), F('burnt', 2, 1, 56, 30), F('mapper', 0, -1, 20, 50)]], items: [['mop', 130, 44], ['pickle', 400, 56]] },
    { x: 960, waves: [[F('mapper', 1, 1, 34), F('selfie', 1, -1, 54, 20), F('selfie', 0, 1, 18, 40)], [F('allin', 0, 1, 34), F('burnt', 1, -1, 54, 40), F('selfie', 2, 1, 20, 60)], [F('allin', 1, 1, 26), F('burnt', 2, -1, 48, 20), F('mapper', 0, 1, 56, 50)]], items: [['barrel', 150, 30], ['flask', 420, 52], ['lunch', 60, 58]] }],
    intro: [['customs', L('Что в рюкзаке?|What\'s in the backpack?|¿Qué lleva en la mochila?')], ['customs', L('Компот.|Compote.|Compota.')], ['nik', L('(шёпотом) И этот наш!|(whispers) He\'s in on it too!|(susurra) ¡Este también es de los nuestros!')], ['ilia', L('Ну? А вы когда в Барселону?|So? When are you coming to Barcelona?|¿Y? ¿Cuándo venís a Barcelona?')], ['nik', L('Мы в Барселоне!|We\'re IN Barcelona!|¡Estamos en Barcelona!')], ['ilia', L('А насовсем?|And for good?|¿Y para siempre?')], ['ivan', L('Тут открыты все окна. Во всём городе.|All the windows here are open. In the whole city.|Aquí están abiertas todas las ventanas. En toda la ciudad.')]],
    outro: [['nik', L('Мой чемодан уехал! Без меня!|My suitcase left! Without me!|¡Mi maleta se va! ¡Sin mí!')], ['ilia', L('Видишь? Он уже тут живёт!|See? It already lives here!|¿Ves? ¡Ya vive aquí!')]] },
  { guide: [[388, L('Улицу я сам выбирал!|I picked this street myself!|¡Esta calle la elegí yo!'), 520], [380], [330, L('Балконы видишь? Горжусь!|See the balconies? So proud!|¿Ves los balcones? ¡Qué orgullo!'), 60]], first: stepNap, step() { stepPhoto(); stepBags(); }, back() { drawIvan(); drawNapBack(); drawBags(); drawMine(); }, front() { takeSnap(); drawNapFront(); }, hud() { drawSnap(); drawCustoms(); } });
  STAGES.playa = make({ id: 'playa', press: 1, bg: 'playa', hpK: 1.16, par: 170, combo: 22, clean: 120, arenas: [
    { x: 0, waves: [[F('burnt', 0, 1, 30), F('selfie', 0, 1, 54, 30), F('mapper', 0, -1, 18, 50)], [F('allin', 2, 1, 34), F('mapper', 1, -1, 20, 30), F('burnt', 1, 1, 56, 50)], [F('allin', 0, -1, 40), F('selfie', 2, 1, 16, 20), F('selfie', 1, 1, 56, 40)]], items: [['bottle', 200, 50], ['siphon', 340, 30], ['pickle', 70, 58]], rest: true },
    { x: 480, waves: [[F('mapper', 0, 1, 24), F('selfie', 2, -1, 50, 20), F('selfie', 0, 1, 40, 50)], [F('allin', 1, -1, 34), F('mapper', 2, 1, 18, 20), F('selfie', 1, 1, 56, 40)]], items: [['barrel', 170, 26], ['crate', 330, 54], ['lunch', 60, 40], ['flask', 430, 20]] }],
    intro: [['nik', L('Жарко. Море солёное. Солнце в глаза. Кошмар. Остаюсь.|Hot. Salty sea. Sun in my eyes. Horrible. I\'m staying.|Calor. Mar salado. El sol en los ojos. Qué horror. Me quedo.')], ['ilia', L('Он сказал! Все слышали?!|He said it! Did you all hear that?!|¡Lo ha dicho! ¿Lo habéis oído todos?')], ['nik', L('До обеда.|Until lunch.|Hasta la comida.')]],
    outro: [['abuela', L('Третий год так гремит. Горшки в такт падают.|Three years of this. My flowerpots fall on the beat.|Tres años así. Las macetas caen a compás.')], ['nik', L('А спать пробовали?|Have you tried sleeping?|¿Ha probado a dormir?')], ['abuela', L('Пробовала. Проснулась танцуя.|I did. I woke up dancing.|Sí. Me desperté bailando.')]] },
  { guide: [[350, L('Море! Полгода его уговаривал!|The sea! Took me half a year to persuade it!|¡El mar! ¡Medio año para convencerlo!'), 60], [270, L('Закат видишь? По моей заявке!|See the sunset? I put in a request!|¿Ves el atardecer? ¡Lo solicité yo!'), 420]], first: stepGroup, step() { stepSea(); if (!W.bcn.grp || W.bcn.grp.done) stepTour(); const G = W.bcn; if (!G.goat && !W.lock && W.ai === 1 && H0().x > 440) { G.goat = 1; G.voice = { q: [[0, [612, 104], 'Ме-е. Песок сдаю. Ты меня не видел.']], n: 0 }; } }, back() { drawSeaBack(); drawTourBack(); }, sprites: () => [...locals(), ...seaSpr(), ...tourSpr()], front() { takeSnap(); drawBoom(); drawGroup(); }, hud() { drawSnap(); } });
  // Финал набережной: бочка из клуба, с балконов падают горшки
  function drawBoom() { if (!W.ended || !talk.length) return; const t = frame % 48, x = 875 - W.cam; c.strokeStyle = '#ff9ac0'; c.lineWidth = 3; for (let i = 0; i < 2; i++) { c.globalAlpha = 1 - t / 48; c.beginPath(); c.arc(x, 130, 14 + t * 3 + i * 16, 0, 7); c.stroke(); } c.globalAlpha = 1; c.lineWidth = 1; for (let i = 0; i < 4; i++) { const q = (frame * 3 + i * 97) % 300, X = 60 + i * 110; if (q < 170) { c.fillStyle = INK; c.fillRect(X - 6, 60 + q, 13, 12); c.fillStyle = '#d8743c'; c.fillRect(X - 5, 61 + q, 11, 10); c.fillStyle = '#4aa050'; c.fillRect(X - 4, 54 + q, 9, 7); c.fillStyle = '#ff7ab0'; c.fillRect(X - 2, 52 + q, 4, 4); } } if (t === 0) Sound.sfx.stomp(); }

  PORTRAIT.customs = (x, y) => c.drawImage(officer(), 1, 2, 48, 46, x, y + 2, 48, 46); PORTRAIT.abuela = (x, y) => c.drawImage(granny(0), 6, 0, 32, 32, x, y, 48, 48); PORTRAIT.tourist = (x, y) => { const a = enemyArt('selfie', 0); c.drawImage(a.idle[0], a.ax - 14, a.ay - 52, 32, 32, x, y, 48, 48); };

  addTR(`СУВЕНИРЫ|SOUVENIRS|SOUVENIRS
ТАПКИ И ТАПАС|TAPAS & SLIPPERS|TAPAS Y CHANCLAS
ЛИМОНАД|LEMONADE|LIMONADA
Сфотографируйте нас!|Take our picture!|¡Háganos una foto!
Готово!|Done!|¡Ya está!
ОБЩЕЕ ФОТО!|GROUP PHOTO!|¡FOTO DE GRUPO!
ЗАМРИ!|FREEZE!|¡QUIETOS!
Отпусти все кнопки|Let go of every button|Suelta todos los botones
Нос чешется!|My nose itches!|¡Me pica la nariz!
Смазано|Blurry|Movida
Красавцы!|Gorgeous!|¡Guapos!
ШЕВЕЛЬНУЛСЯ!|YOU MOVED!|¡TE HAS MOVIDO!
НЕ МОРГНУЛ!|DIDN'T BLINK!|¡NI PESTAÑEÓ!
Я моргнул!|I blinked!|¡He parpadeado!
А теперь естественно!|Now make it look spontaneous!|¡Ahora que parezca espontánea!
Естественно!|Spontaneous!|¡Espontánea!
Вот! Теперь естественно!|There! NOW it's natural!|¡Eso! ¡Ahora sí es natural!
Не бойся! Это к кому-то приехали!|Relax! Someone's got visitors!|¡Tranquilo! ¡Alguien tiene visita!
Ко мне! По ноге!|I have! On my foot!|¡Yo! ¡En el pie!
ТИХИЙ ЧАС!|SIESTA TIME!|¡¡LA SIESTA!!
Драка лёжа! Мечта!|A lie-down fight! The dream!|¡Pelear tumbado! ¡Un sueño!
Подвинься.|Budge up.|Hazme sitio.
Кто храпит в ля миноре?!|Who's snoring in A minor?!|¿¡Quién ronca en la menor!?
Всё! Деритесь дальше!|Right! Carry on fighting!|¡Ya! ¡Seguid pegándoos!
Сплю! Сплю!|I'm asleep! Asleep!|¡Ya duermo! ¡Ya duermo!
Тысяча сто вторая… Эта уже была.|Wave 1102… I've had this one.|Ola 1102… Esta ya ha pasado.
Ме-е. Песок сдаю. Ты меня не видел.|Baa. Renting out sand. You saw nothing.|Bee. Alquilo arena. Tú no me has visto.
Вечеринка! Бесплатно! Почти!|Party! Free! Almost!|¡Fiesta! ¡Gratis! ¡Casi!
До утра?|Till morning?|¿Hasta la mañana?
До августа!|Till August!|¡Hasta agosto!
Где тут всё?|Where's everything?|¿Dónde está todo?
Вас нет на карте!|You're not on the map!|¡Usted no sale en el mapa!
Мы тут уже были! Или не мы!|We've been here! Or someone has!|¡Aquí ya estuvimos! ¡O no!
Один балл! Из пяти!|One star! Out of five!|¡Una estrella! ¡De cinco!
Напишу отзыв…|I'm writing a review…|Pondré una reseña…
Двадцать три кило! На!|Twenty-three kilos! Catch!|¡Veintitrés kilos! ¡Toma!
Всё включено! И кулак!|All inclusive! Fist included!|¡Todo incluido! ¡El puño también!
Это ручная кладь!|This IS hand luggage!|¡Es equipaje de mano!
Выселяюсь…|Checking out…|Dejo la habitación…
Я на отдыхе! Мне же хуже!|I'm on holiday! It's worse!|¡Estoy de vacaciones! ¡Es peor!
Песок в шортах! Весь!|There's sand in my shorts! All of it!|¡Arena en los shorts! ¡Toda!
Облачно же было!|But it was cloudy!|¡Si estaba nublado!
Селфи: уйди вбок с жёлтой полосы|Selfie: step off the yellow lane|Selfi: sal de la franja amarilla
Турист с картой: {b} и {a} в воздухе|Map tourist: {b} then {a} in the air|Turista del mapa: {b} y {a} en el aire
Обгоревший: ударь и отойди, сам убежит|Sunburnt: hit him and step aside|Quemado: golpea y apártate
Круг: бей серией, пока не сдуется|Swim ring: combo until it deflates|Flotador: serie hasta que se desinfle
Улыбочку!|Smile!|¡Sonría!
Она вверх ногами!|It's upside down!|¡Está al revés!
ЖЖЁТ!|IT BURNS!|¡QUEMA!
НЕ ТРОГАТЬ!|DON'T TOUCH!|¡NO TOCAR!
КРЕМ! КРЕМ!|LOTION! LOTION!|¡CREMA! ¡CREMA!
ПФ-Ф-Ф-Ф!|PSSSSHT!|¡PFFFFF!
Надул обратно!|Blown up again!|¡Inflado otra vez!
БЕРЕГИСЬ! БАГАЖ!|LOOK OUT! LUGGAGE!|¡OJO! ¡EQUIPAJE!
ВОЛНА! ПРЫГАЙ!|WAVE! JUMP!|¡OLA! ¡SALTA!
Ах, хорошо!|Ah, lovely!|¡Ah, qué gusto!
БА-НА-А-АН!|BA-NA-NAAA!|¡PLÁ-TA-NOOO!
ЭКСКУРСИЯ! В СТОРОНУ!|GUIDED TOUR! STEP ASIDE!|¡VISITA GUIADA! ¡APARTA!
Не отстаём! Смотрим налево!|Keep up! Look to the left!|¡No se queden! ¡Miren a la izquierda!
О, экскурсия!|Oh, a tour!|¡Anda, una visita!`);
}
