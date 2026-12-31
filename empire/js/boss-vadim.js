// Босс «Дядя Вадим»: продаёт обеды в ланчбоксах и не слышит отказов.
// Фаза 0 — погоня за фургоном, фаза 1 — «ПОДПИСКА», фаза 2 — шагающий «КОМПЛЕКСНЫЙ ОБЕД», финал — купить один обед.
// Главная механика: коробка не бьёт, а «всучивается» (sell): руки заняты, пока не швырнёшь обратно. Стопку можно копить: бросок сильнее.
{
  let S = null; // всё состояние попытки; создаётся заново в start()
  const hard = (a, b, d) => [a, b, d][W.diff], wn = n => Math.max(32, Math.round(n * hard(1.3, 1, .86))); // предупреждение не короче 32 кадров
  const alive = () => W.heroes.filter(live), bosses = () => W.ents.filter(e => e.boss), mobs = () => W.ents.filter(e => e.team === 'e' && !e.boss && live(e));
  const go = (a, o) => { S.act = a; S.t = 0; Object.assign(S, o); }, pop = (s, x, y, z, col = '#ffd84a', n = 50) => { const q = tr(s).length * 4 + 4; fx(s, clamp(x, W.cam + q, W.cam + VW - q), y, z, n, { txt: col }); };
  // Реплики фургона и ланчбокса рисуем сами, чтобы облачко не закрывало Вадима
  const amp = () => W.mods.solo > 1 ? 1.5 : 1; // «Усилитель»
  const speak = (e, s, n = 120) => { if (e === S.v || e === S.s) sayUp(e, s, n); else S.say = { s, n: Math.max(n, 30 + 4 * tr(s).length) }; };
  const lunch = x => { const i = item('lunch', x, 40, 60); i.vy = 3; pop('КОМПЛИМЕНТ ОТ ЗАВЕДЕНИЯ!', x, 80, 60, '#a8e85c', 80); };

  // --- Спрайты Вадима: листы 4×4, клетка 192, масштаб 0.5. Кадры 0–15 из art-vadim.js, опора (96,182); 16–35 из art-vadim2.js, опора у каждого своя (AT) ---
  // 16 замах, 17 разгон, 18 удар, 19 возврат, 20 жонглирует, 21 теряет равновесие, 22 протягивает обед, 23 обнял стопку, 24 летит назад, 25 лежит, 26 встаёт, 27 шатается, 28 злится, 29 кричит вверх, 30 прыжок, 31 кулаками в пол, 32–35 удар 16–19 с поварёшкой
  const FR = [], AT = []; let sheet = null, loaded = 0;
  if (typeof VADIM_PNG !== 'undefined') { const im = new Image(); im.onload = () => { for (let i = 0; i < 16; i++) { const k = mkCanvas(192, 192); k.getContext('2d').drawImage(im, -(i % 4) * 192, -(i >> 2) * 192); FR[i] = k; } sheet = im; loaded++; }; im.src = VADIM_PNG; }
  if (typeof VADIM2 !== 'undefined') { const im = new Image(); im.onload = () => { for (let i = 0; i < 20; i++) { const k = mkCanvas(192, 192); k.getContext('2d').drawImage(im, -(i % 4) * 192, -(i >> 2) * 192); FR[16 + i] = k; AT[16 + i] = VADIM2.at[i]; } loaded++; }; im.src = VADIM2.png; }
  const hop = (k, h) => k > 0 && k < 1 ? Math.sin(k * Math.PI) * h : 0; // дуга прыжка только для картинки
  function vad(f, x, y, face, o = {}) {
    if (!FR[f]) { c.fillStyle = '#3a9152'; c.fillRect(x - 12, y - 74, 24, 74); c.fillStyle = '#f2b48c'; c.fillRect(x - 9, y - 74, 18, 18); return; } // заглушка, пока лист не загрузился
    const s = .5 * (o.s || 1); c.save(); c.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); c.scale(face * s * (o.sx || 1), s * (o.sy || 1)); if (o.rot) c.rotate(o.rot); const a = AT[f]; c.drawImage(o.white ? whiteOf(FR[f]) : FR[f], a ? -a[0] : -96, a ? -a[1] : -182); c.restore();
  }
  const has = typeof VadimArt !== 'undefined', art = (n, f) => has ? VadimArt[n](f) : blank, boxImg = () => propImg('lunchbox');
  const pic = (im, x, y, k = 1, flip) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(flip ? -k : k, k); c.drawImage(im, -Math.round(im.width / 2), -Math.round(im.height / 2)); c.restore(); };
  PORTRAIT.vadim = (x, y, t) => { if (sheet) c.drawImage(FR[t % 150 < 40 ? 2 : 0], 50, 24, 96, 96, x, y + ((t >> 4) & 1), 48, 48); };

  // Прогрев: всё, что иначе создавалось бы посреди боя (первый вызов — под затемнением, из init уровня)
  let warmed = 0; function warm() {
    if (warmed & 1 && (warmed & 2 || loaded < 2)) return; if (loaded > 1) { FR.forEach(whiteOf); warmed |= 2; } if (warmed & 1) return; warmed |= 1;
    if (has) { for (const n of ['van', 'soup', 'cutlet', 'compote']) for (const f of [0, 1]) art(n, f); for (let i = 0; i < 6; i++) whiteOf(art('lunchbox', i)); whiteOf(art('van', 0)); whiteOf(art('van', 1)); boxImg(); whiteOf(bigBox(0)); whiteOf(bigBox(1)); }
    if (typeof enemyArt === 'function') for (const [k, n] of [['tray', 2], ['scoot', 3]]) for (let v = 0; v < n; v++) { const a = enemyArt(k, v); for (const q of [...a.hurt, ...a.fall, ...a.down]) hitOf(q); }
    if (typeof Prop !== 'undefined') for (const n of ['lunch', 'coin', 'flask', 'hitSpark', 'dust', 'ringWave', 'star', 'sleepZ']) for (let f = 0; f < (Prop.frames(n) || 1); f++) Prop.get(n, f);
  }

  const LINES = [
    ['Свеженькое, вчерашнее!', 'На диете? Два салата!', 'Догоняйте, остывает!', 'Не голодны? Это пройдёт!', 'Она на вас смотрит! Котлета!', 'Бегаете? Значит, голодный!'],
    ['Да? Нет? Записал «да»!', 'Отписаться? Такой кнопки нет!', 'Первый день бесплатно! Был вчера!', 'Это вы ещё второе не видели!', '«Нет» — это без хлеба?', '«Хватит»? Хватит на всех!'],
    ['Первое, второе и пути назад нет!', 'Поешьте, потом добьёте!', 'Без супа никто не уйдёт!', 'За маму! За папу! За заимочку!', 'Кто не доел, тому добавка!'],
  ];
  const chat = who => { if (--S.chat <= 0 && !who.bub && !S.say) { const L = LINES[Boss.vadim.phase]; S.li = (S.li + 1) % L.length; speak(who, L[S.li], 130); S.chat = 300 + ri(0, 120); } };

  // Коронная фраза — сигнал: сейчас полетят коробки. Звучит перед каждым вторым веером, ещё в паузе до него, поэтому сам замах не длиннее обычного
  const cue = who => { S.cued = 1; speak(who, ZAIM, 130); S.chat = Math.max(S.chat, 200); Sound.sfx.key(); if (Boss.vadim.phase === 1 && !W.flags.vadAgain) { W.flags.vadAgain = 1; S.re = { s: 'Опять заимочка?!', n: 150 }; } }, due = () => !S.cued && S.fanN % 2 === 0, cueEnd = () => { const was = S.cued; S.cued = 0; S.fanN++; return was; };

  // --- Навязчивая продажа ---
  const canSell = h => live(h) && h.inv <= 0 && !['fall', 'down', 'getup', 'ko', 'solo', 'script'].includes(h.st);
  function sell(h, dir) {
    if (!canSell(h)) return false; if (h.hold) release2(h);
    if (h.carry && h.carry.name === 'lunchbox') h.carry.n = Math.min(4, (h.carry.n || 1) + 1); else { if (h.carry) { const it = h.carry; it.x = h.x; it.z = h.z; it.y = 20; it.vy = 2; W.items.push(it); } h.carry = { name: 'lunchbox', uses: 1, t: 0, n: 1, x: h.x, z: h.z, y: 0, vy: 0 }; }
    const n = h.carry.n, d = Math.round(hard(1, 3, 4) + n); h.hp = Math.max(1, h.hp - d); h.flash = 4; W.taken += d; h.st = 'hurt'; h.t = 0; h.stun = 12; h.vx = dir * 1.6; h.y = 0; h.vy = 0; h.lastN = n;
    S.N++; S.bump = 14; Sound.sfx.boing(); Sound.sfx.item(); hitstop(7); shake(2); pop(n > 1 ? 'ЕЩЁ ОДИН! ×' + n : 'ВСУЧИЛИ!', h.x, 86, h.z, '#ff9a4a', 60); return true;
  }
  const spin = (s, x, y) => { const im = boxImg(), a = Math.floor(s.t / 3) * Math.PI / 4 * Math.sign(s.vx || 1); c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(a); for (let i = 0; i < (s.n || 1); i++) c.drawImage(im, -9, -7 - i * 12 + ((s.n || 1) - 1) * 6); c.restore(); if (s.team === 'h') { c.fillStyle = '#ffe27a'; for (let i = 1; i < 4; i++) c.fillRect(Math.round(x - s.vx * i * 2), Math.round(y + (i & 1 ? 4 : -3)), 6 - i, 1); } };
  const onBox = (s, e) => { if (e.team !== 'h') return; if (sell(e, Math.sign(s.vx) || -1)) { s.dead = true; } return false; };
  const onBack = s => { pop('ВОЗВРАТ!', s.x, s.y + 22, s.z, '#a8e85c'); s.g = 0; s.vy = 0; s.vx = Math.sign(s.vx) * 5.6; s.step = null; shake(3); };
  // Коробка вылетает из (x,y,z) и за 20 кадров выравнивается на линию lane
  function boxTo(x, y, z, lane, vx, slope = 0) { shot({ x, y, z, vx, vz: (lane - z) / 20, vy: (22 - y) / 20, g: 0, dmg: 8, r: 8, life: 260, name: 'lunchbox', draw: spin, onHit: onBox, onReflect: onBack, step(s) { if (s.t === 20) { s.vy = 0; s.vz = slope; } if (s.t > 20 && (s.z < 1 || s.z > DEPTH - 1)) s.vz = 0; } }); Sound.sfx.throw(); }
  // Коробка навесом в точку: пустой асфальт — коробка остаётся лежать, её можно поднять и швырнуть
  function lobTo(x, y, z, tx, tz, T, keep) { zone({ x: tx, z: tz, rx: 17, rz: 8, warn: T, act: 1, dmg: 0, col: '#ff9a3a' }); shot({ x, y, z, vx: (tx - x) / T, vz: (tz - z) / T, vy: .2 * T / 2 - y / T, g: .2, dmg: 8, r: 8, name: 'lunchbox', draw: spin, onHit: onBox, onReflect: onBack, onLand(s) { if (keep) { item('lunchbox', s.x, s.z); Sound.sfx.land(); } else { fx('smash', s.x, 4, s.z, 14, { name: 'lunchbox' }); Sound.sfx.crash2(); } } }); }
  const lane = (z, warn, two) => { S.lanes.push({ z, t: 0, warn, two }); };

  // --- Герой: бег на месте в погоне и стопка коробок ---
  function drawH(h, x, y) {
    if (S && S.sp > 1 && h.st === 'walk' && !h.hold) { const v = h.vx, k = h.walk; h.vx = 2; h.walk = S.scroll * .55 + h.n * 9; drawHero2(h, x, y); h.vx = v; h.walk = k; } else drawHero2(h, x, y);
    if (h.carry && h.carry.n > 1 && h.heldAt) for (let i = 1; i < h.carry.n; i++) c.drawImage(boxImg(), Math.round(h.heldAt[0] - 9 + Math.sin(W.t * .2 + i) * i * .8), Math.round(h.heldAt[1] - 7) - i * 12); // стопка коробок стоит на той, что в руках
  }
  function heroes() {
    const fl = W.items.filter(i => i.name === 'lunchbox'); if (fl.length > 4) W.items.splice(W.items.indexOf(fl[0]), 1); // на полу не больше четырёх коробок
    for (const h of W.heroes) { if (h.draw !== drawH) h.draw = drawH; if (h.carry && h.carry.name === 'lunchbox') { h.lastN = h.carry.n || 1; if (h.lastN > 2) h.slowT = 2; } }
    for (const s of W.shots) if (s.team === 'h' && s.name === 'lunchbox' && !s.back && !s.tag) { s.tag = 1; s.n = (s.src && s.src.lastN) || 1; s.dmg *= 1 + .8 * (s.n - 1); s.r += 3 * (s.n - 1); s.draw = spin; s.vx = Math.sign(s.vx) * 6; s.g = .07; if (s.src) s.src.lastN = 1; if (s.n > 1) pop('ОПТОМ!', s.x, 70, s.z, '#a8e85c'); }
  }
  const sleepAll = () => { W.zones = []; W.waves = []; W.shots = W.shots.filter(s => s.team === 'h'); S.lanes = []; for (const e of mobs()) { e.hp = 0; e.dying = true; if (e.st === 'aim') e.gone = true; else if (e.st !== 'fall' && e.st !== 'down') knock(e, 1, 2.5, 3.4); } W.spawnQ = []; };
  const bigShadow = (x, y, w, h) => { c.globalAlpha = .3; c.fillStyle = INK; ell(x, y, w, h); c.globalAlpha = 1; };
  const wall = (edge, zMax = 99) => { for (const h of W.heroes) if (live(h) && h.z < zMax && h.x > edge) { h.x = Math.max(W.cam + 12, h.x > edge + 8 ? h.x - 7 : edge); if (h.vx > 0) h.vx = 0; } };
  const steam = (x, y, z, n = 1) => { for (let i = 0; i < n; i++) fx('puff', x + ri(-6, 6), y + ri(0, 8), z, 24 + ri(0, 10), { vx: rng() - .5, vy: .8 }); };

  // ================= ФАЗА 1: ПОГОНЯ =================
  const volley = () => S.t < S.warn * .42 ? (S.za ? 22 : 23) : S.t < S.warn ? 20 : 9; // залп: показал обед или стопку, жонглирует, бросил
  const SEQ0 = ['one', 'lob', 'fan', 'back', 'help', 'one', 'fan', 'lob', 'back', 'one', 'help'];
  function mkVan() {
    return addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, fixed: true, noShadow: true, x: W.cam - 130, z: 24, w: 80, ht: 96, dz: 44, hp: Math.round(hard(100, 122, 165)), inv: 9999, fr: 0, step(e) { e.t++; }, draw: drawVan,
      onHit(h, e) { if (h.type === 'melee') { h.dmg *= S.act === 'stall' ? .75 : .3; if (S.act !== 'stall' && !(e.t % 3)) pop('НЕ ПРИСЛОНЯТЬСЯ!', e.x - 60, 60, 60, '#c2cace', 34); } else if (h.shot && h.shot.name === 'lunchbox') { h.dmg = Math.max(h.dmg, 13); shake(5); pop('ОБРАТКА!', h.shot.x, 80, 60, '#a8e85c'); } },
      onSolo(e) { hurt(e, { dmg: 16 * amp(), src: W.heroes[0], type: 'solo', stop: 0, heavy: true }); },
      onDead(e) { e.hp = 1; e.inv = 9999; sleepAll(); hitstop(14); slowmo(40); flash('#fff4dc', 12); shake(10); Sound.sfx.slam(); S.say = null; go('brake'); return false; } });
  }
  function drawVan(e, x, y) {
    const hid = S.act !== 'back' && W.heroes.some(h => live(h) && h.z < e.z && Math.abs(h.x - e.x) < 92); c.globalAlpha = S.vanA = near(S.vanA === undefined ? 1 : S.vanA, hid ? .5 : 1, .06); try { drawVan1(e, x, y); } finally { c.globalAlpha = 1; }
  }
  function drawVan1(e, x, y) {
    const dx = S.act === 'back' && S.t < S.warn ? Math.round(Math.sin(W.t * 1.4) * 1.5) : 0, f = S.sp > .5 || S.act === 'stall' ? (W.t >> 2) & 1 : 0, im = art('van', f), X = x - 95 + dx, Y = y - 110;
    bigShadow(x, y - 1, 92, 9); c.drawImage(im, X, Y); if (S.noVad) return;
    c.save(); c.beginPath(); c.rect(X + 40, Y - 30, 120, 104 + f); c.clip(); vad(e.fr, X + 104, Y + 107 + f, -1); c.restore(); // высунулся из прилавка
    c.fillStyle = '#ffe27a'; c.fillRect(X + 71, Y + 74 + f, 66, 1); if (e.flash > 1) { c.globalAlpha = .4; c.drawImage(whiteOf(im), X, Y); c.globalAlpha = 1; }
  }
  function phase0() {
    const v = S.van, L = W.cam, h = hero(v.x, 35), hx = L + 388;
    S.scroll += S.sp; for (const it of W.items) it.x -= S.sp; for (const f of W.fx) f.x -= S.sp * .8; for (const q of W.heroes) if (q.st === 'down') q.x -= S.sp * .4; W.items = W.items.filter(i => i.x > L - 30);
    if (S.sp > 1 && W.t % 6 === 0) fx('puff', v.x - 60 - ri(0, 6), 1, v.z + 2, 16, { vx: -2 }); if (S.sp > 1 && W.t % 9 === 0) for (const q of alive()) if (q.y <= 0) fx('puff', q.x - 8, 1, q.z, 12, { vx: -1 });
    if (!['ride', 'brake', 'plate'].includes(S.act)) wall(v.x - 88, 47);
    switch (S.act) {
      case 'ride': { const k = Math.min(1, S.t / 80); S.sp = Math.min(3.4, S.sp + .06); v.x = L - 130 + 518 * (1 - (1 - k) ** 2); v.fr = S.t < 58 ? 3 : 22; if (S.t === 8) { Sound.sfx.dash(); speak(v, 'Обеды! Почти горячие! Почти даром!', 130); } if (S.t % 14 === 0 && S.t < 60) Sound.sfx.blip(); if (S.t > 110) { v.inv = 0; go('idle', { wait: 20 }); if (!W.flags.vadHint) { W.flags.vadHint = 1; banner('ШВЫРЯЙ КОРОБКИ В ФУРГОН!', 110); } } break; }
      case 'idle': if (S.t === 2 && SEQ0[S.i % SEQ0.length] === 'fan' && due()) cue(v); v.fr = S.cued ? 22 : (W.t >> 5) & 1 ? 0 : 3; v.x = hx + Math.sin(W.t * .03) * 9; if (S.t > S.wait && alive().length) { let a = SEQ0[S.i++ % SEQ0.length]; if (a === 'help' && mobs().length) a = 'one'; go(a, { cnt: 0, warn: wn(a === 'back' ? 64 : 48) }); } break;
      case 'one': { // прицельные броски по линии героя
        v.fr = S.t < S.warn ? 8 : 9; if (S.t === 1) lane(clamp(h.z, 5, 65), S.warn); if (S.t === S.warn) boxTo(v.x + 6, 62, v.z + 4, S.lanes.length ? S.lanes[S.lanes.length - 1].z : h.z, -hard(2.9, 3.6, 4.3)); if (S.t > S.warn + 16) { if (++S.cnt < hard(1, 2, 3)) { S.t = 0; S.warn = wn(38); } else go('idle', { wait: 34 }); } break; }
      case 'fan': // веер по трём линиям, одна щель свободна
        if (S.t === 1) S.za = S.cued; v.fr = volley(); if (S.t === 1) { S.set = [8, 25, 42, 60]; S.set.splice(ri(0, 3), 1); S.set.forEach(z => lane(z, S.warn)); if (!cueEnd()) speak(v, 'Вы один? Тогда семейный набор!', 90); } if (S.t >= S.warn && (S.t - S.warn) % 7 === 0 && S.set.length) boxTo(v.x + 6, 62, v.z + 4, S.set.shift(), -hard(2.7, 3.3, 3.9)); if (S.t > S.warn + 44) go('idle', { wait: 40 }); break;
      case 'lob': { const n = hard(3, 4, 6); v.fr = S.t < 14 ? 20 : S.t < n * 16 ? (S.t % 16 < 9 ? 8 : 9) : S.t < n * 16 + 10 ? 9 : 23; if (S.t > 14 && (S.t - 15) % 16 === 0 && S.cnt < n) { const q = pick(alive().length ? alive() : W.heroes), a = S.cnt++; lobTo(v.x + 6, 66, v.z, clamp(q.x + (a ? ri(-80, 80) : 0), L + 24, L + 270), clamp(q.z + (a ? ri(-26, 26) : 0), 4, 66), wn(58), a % 2 === 0); } if (S.t > 20 + n * 16 + 40) go('idle', { wait: 30 }); break; }
      case 'help': if (S.t === 1) speak(v, 'Стажёр! Клиент недоедает!', 110); v.fr = 3; if (S.t === 34) { const k = ['bum', 'scoot', 'tray'][S.helpN++ % 3]; for (let i = 0; i < hard(1, 1, 2); i++) { const e = foe(k, i, v.x - 84, 40 + i * 14, k !== 'scoot' ? { vx: -2.5, vy: 4.6, y: 14, inside: true } : { ride: 2 }); if (k !== 'scoot') { e.cd = 60; puff(e.x, e.z, 10, 5); } } Sound.sfx.door(); } if (S.t > 70) go('idle', { wait: 60 }); break;
      case 'back': // задним ходом через пол-экрана; спастись — ближняя кромка или левый край
        v.fr = 3; if (S.t === 1) { banner('ЗАДНИЙ ХОД!', S.warn, '#ff7a5a'); zone({ x: L + 196, z: 20, rx: 108, rz: 25, rect: true, warn: S.warn, act: 16, dmg: 12, kb: 3.6, up: 3.6, h: 90, draw: hatch }); } if (S.t < S.warn && S.t % 14 === 1) Sound.sfx.tick(); if (S.t < S.warn) v.x = near(v.x, hx + 14, .6);
        else { v.x = near(v.x, L + 190, 13); if (S.t % 2) puff(v.x + 90, v.z, 0, 2); if (v.x <= L + 191) { shake(8); hitstop(5); Sound.sfx.crash2(); Sound.sfx.stomp(); steam(v.x + 70, 40, 40, 6); go('stall', { warn: hard(170, 140, 110) }); speak(v, 'Заглохла! Переела, бедная!', 110); } } break;
      case 'stall': S.sp = near(S.sp, 0, .12); v.fr = S.t < 40 ? 27 : 12; if (S.t % 8 === 0) steam(v.x + 82, 40, 50); if (S.t === 4) pop('БЕЙ ФУРГОН!', v.x - 60, 120, 60, '#ffd84a', 90); if (S.t > S.warn) { S.sp = near(S.sp, 3.4, .5); v.x = near(v.x, hx, 5); if (S.t === S.warn + 2) Sound.sfx.dash(); if (v.x >= hx - 1) go('idle', { wait: 24 }); } break;
      case 'brake': // колесо отлетело, приехали
        S.sp = near(S.sp, 0, .05); v.fr = S.t < 36 ? 21 : S.t < 70 ? 28 : S.t < 112 ? 29 : 28; v.x = near(v.x, L + 392, 3); if (S.t % 5 === 0) steam(v.x + ri(-70, 80), ri(10, 90), 60, 1); if (S.t < 60 && S.t % 10 === 0) { shake(5); Sound.sfx.clank(); } if (S.t === 70) { Sound.sfx.rumble(); speak(v, 'Конечная! Обеды дальше пешком!', 120); }
        if (S.t > 150) phaseStart1(); break;
    }
  }
  function hatch(z, x, y, k) { // полосатая зона «машина сдаёт назад»
    if (z.t > z.warn) return; c.save(); c.beginPath(); c.rect(x - z.rx, y - z.rz, z.rx * 2, z.rz * 2); c.clip(); c.globalAlpha = .3 + .25 * ((z.t >> 3) & 1); c.fillStyle = '#ff3a4a'; c.fillRect(x - z.rx, y - z.rz, z.rx * 2, z.rz * 2); c.globalAlpha = .6; c.fillStyle = '#ffd84a'; for (let i = -2; i < 16; i++) { c.beginPath(); const X = x + z.rx - i * 24 - (z.t % 24); c.moveTo(X, y - 25); c.lineTo(X + 9, y - 25); c.lineTo(X - 11, y); c.lineTo(X + 9, y + 25); c.lineTo(X, y + 25); c.lineTo(X - 20, y); c.fill(); } c.globalAlpha = 1; c.restore();
  }

  // ================= ФАЗА 2: ПОДПИСКА =================
  function phaseStart1(quick) {
    const B = Boss.vadim; B.phase = 1; if (S.van) S.van.gone = true; S.van = null; S.noVad = true; S.sp = 0; S.N = 1 + Math.min(3, S.N); S.i = 0; S.att = 0; S.cued = 0; S.fanN = 1; S.cour = 200; W.items = W.items.filter(i => i.name !== 'lunchbox');
    S.v = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, free: true, x: W.cam + 392, z: 30, y: 60, vy: 5, w: 15, ht: 70, dz: 5, lift: -7, face: -1, hp: Math.round(hard(210, 340, 320)), inv: 9999, fr: 30, step(e) { e.t++; }, draw: drawVad, onHit: vadHit,
      onSolo(e) { if (S.T) { if (S.T.st === 'play') { S.T.dir = S.T.dir || 1; S.T.pop = 1; } return; } if (S.act === 'towW') return; hurt(e, { dmg: 20 * amp(), src: W.heroes[0], type: 'solo', stop: 0, heavy: true }); if (live(e) && S.act !== 'morph') { go('sale', { dur: 150 }); sayUp(e, 'Музыка! Под неё лучше берут!', 110); } },
      onDead(e, k) { if (!S.tow && k.dmg < 500) { e.hp = Math.round(e.max * .2); return false; } /* большой приём ещё впереди; тесты и просмотр бьют сразу насмерть */ e.hp = 1; e.inv = 9999; sleepAll(); hitstop(14); slowmo(40); shake(9); flash('#fff4dc', 10); Sound.sfx.slam(); for (const q of W.heroes) if (q.carry && q.carry.name === 'lunchbox') q.carry = null; go('morph'); return false; } });
    if (quick) { Object.assign(S.v, { x: W.cam + 350, z: 35, y: 0, vy: 0, inv: 0, fr: 0 }); S.N = 2; return go('walk', { dur: 80 }); }
    go('hop'); S.gift = 60; banner('ВЫ ОФОРМИЛИ ПОДПИСКУ!', 120, '#ff9a4a', 32); Sound.sfx.cheer(); shake(4);
  }
  const OPEN = () => S.act === 'sale' || S.act === 'stun';
  function vadHit(h, e) {
    if (h.shot && h.shot.name === 'lunchbox') { if (S.N > 1) S.N--; S.bump = 14; pop('ВОЗВРАТ ТОВАРА! -1', e.x, 100, 60, '#a8e85c', 60); h.dmg = Math.max(h.dmg, 14); if (!OPEN()) { e.face = -Math.sign(h.shot.vx) || e.face; go('stun', { dur: 70, wall: 0 }); sayUp(e, 'Как это «возврат»?!', 80); for (const z of W.zones) if (z.own) z.dead = true; S.lanes = []; } return; }
    if (h.type === 'solo') return; if (OPEN()) S.ouch = W.t + 8; h.dmg *= OPEN() ? 1.25 : .45;
  }
  function drawVad(e, x, y) {
    if (S.hideV) return; const o = {}; if (S.act === 'ramW') { o.rot = -.06; x += (W.t >> 1) & 1 ? 1 : -1; } if (S.act === 'ladle' && S.t < S.warn && S.t > 8) x += (W.t >> 1) & 1 ? .5 : -.5; if (S.T) o.rot = S.T.rot; else if (e.fr === 27 || e.fr === 21) o.rot = Math.sin(W.t * .16) * .05; if (e.fr === 24) y -= hop(S.t / 12, 9); if (OPEN()) o.sy = 1 + Math.sin(W.t * .2) * .015; if (S.act === 'ram') { o.rot = .1; for (let i = 1; i < 4; i++) { c.globalAlpha = .32 - i * .08; vad(11, x - e.face * i * 13, y, e.face); } c.globalAlpha = 1; }
    vad(e.fr, x, y, e.face, o); if (e.flash > 1 && FR.length) { c.globalAlpha = .45; vad(e.fr, x, y, e.face, { ...o, white: 1 }); c.globalAlpha = 1; }
    if (S.act === 'ladle' && S.t >= S.warn && S.t < S.warn + 9) { c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.globalAlpha = .8; c.beginPath(); c.arc(x + e.face * 8, y - 34, 42, e.face > 0 ? -1.4 : Math.PI - .9, e.face > 0 ? .9 : Math.PI + 1.4); c.stroke(); c.globalAlpha = 1; }
    if (S.act === 'sale') { const b = (W.t >> 3) & 1; c.fillStyle = INK; c.fillRect(x - 26, y - 104 + b, 52, 18); c.fillStyle = b ? '#ff3a5a' : '#d0263e'; c.fillRect(x - 25, y - 103 + b, 50, 16); text(c, '-50%', x, y - 99 + b, '#ffe27a', { align: 'center' }); }
  }
  // Курьер подписки: «!» на линии, потом проезд; коробка вручается силой, но самого курьера можно сбить
  function courier() {
    foe('scoot', S.N % 3, W.cam, 35, { hp: 1, coins: 1, bark: 0, cour: true, spd: Math.min(5.4, hard(2.6, 3.2, 3.8) + S.N * .17), aimT: Math.max(34, wn(62) - S.N * 3), onDead(e) { if (!e.sold) { const it = item('lunchbox', e.x, e.z, 14); it.vy = 3; } }, draw(e, x, y) { drawFoe(e, x, y); if (e.st === 'ride' && !e.sold) c.drawImage(boxImg(), x + e.face * 12 - 9, y - 38 + ((W.t >> 2) & 1)); },
      step(e) {
        e.t++; const h = hero(e.x, e.z);
        if (e.st === 'aim') { e.noShadow = true; e.inv = 2; if (e.t === 1) { const s = rng() < .5 ? -1 : 1; e.x = s > 0 ? W.cam + VW + 40 : W.cam - 40; e.face = -s; e.z = clamp(h.z + (S.dub ? ri(-26, 26) : ri(-4, 4)), 4, 66); S.dub = !S.dub; } if (e.t > e.aimT) { e.st = 'ride'; e.t = 0; e.inv = 0; e.noShadow = false; Sound.sfx.dash(); } }
        else if (e.st === 'ride') { e.vx = e.face * e.spd; e.vz = 0; if (e.t % 5 === 0) puff(e.x - e.face * 14, e.z, 0, 1); if (!e.sold) for (const q of W.heroes) if (!e.sold && Math.abs(q.x - e.x) < 17 && Math.abs(q.z - e.z) < 9 && q.y < 26 && sell(q, e.face)) { e.sold = true; sayUp(e, 'Распишитесь!', 60); } if ((e.x - W.cam - 240) * e.face > 280) e.gone = true; }
        else fallStep(e);
      } });
  }
  // После башни: лежит под дождём коробок, приподнялся, пауза, последняя коробка по кепке, снова лёг и только потом встал
  const flopped = () => S.act === 'stun' && S.wall === 2, flopFr = () => { if (S.t === 112) { Sound.sfx.clank(); Sound.sfx.boing(); shake(3); fx('star', S.v.x, 60, S.v.z, 30, { vy: .6 }); } return S.t < 78 ? 25 : S.t < 112 ? 26 : S.t < 142 ? 25 : S.t < 162 ? 26 : 27; };
  function phase1() {
    if (S.gift > 0 && --S.gift === 0) lunch(W.cam + 150); // «комплимент» — после надписи, а не под ней
    const e = S.v, L = W.cam, h = hero(e.x, e.z), dx = h.x - e.x, dz = h.z - e.z, any = alive().length, turn = () => { if (Math.abs(dx) > 4) e.face = Math.sign(dx); }, half = e.hp < e.max * .5;
    if (!['hop', 'morph', 'towW', 'tow'].includes(S.act) && !flopped() && any && --S.cour <= 0 && mobs().length < (half ? 3 : 2)) { courier(); if (half && S.N > 3) courier(); S.cour = Math.max(130, hard(400, 310, 240) - S.N * 16); }
    if (half && !S.fam && S.act !== 'morph' && !towAct() && !flopped()) { S.fam = 1; banner('СЕМЕЙНЫЙ ТАРИФ!', 90, '#ff9a4a'); S.N += 1; S.bump = 14; Sound.sfx.cheer(); }
    if (S.act !== 'ram' && S.act !== 'morph' && S.act !== 'hop') { e.x = clamp(e.x, L + 26, L + VW - 26); e.z = clamp(e.z, 3, 67); } e.vx = e.vz = 0; e.ht = S.act === 'sale' ? 98 : 70; // облачко выше ценника
    if (S.act === 'walk' && towReady(e)) towStart(); if (towAct()) return towStep(e);
    switch (S.act) {
      case 'hop': if (S.t < 34) e.vx = -2.4; if (e.y <= 0 && S.t > 10 && !S.landed) { S.landed = S.t; shake(7); Sound.sfx.stomp(); puff(e.x, e.z, 0, 8); fx('ring', e.x, 0, e.z, 18); sayUp(e, '«Чаво» есть! С мясом и с капустой!', 130); } e.fr = !S.landed ? 30 : S.t - S.landed < 20 ? 31 : 22; if (S.t > 110) { e.inv = 0; go('walk', { dur: 40 }); } break;
      case 'walk': { if (S.t === 1 && (S.next || 'fan') === 'fan' && S.att < 3 && due()) cue(e); turn(); const near1 = S.next === 'ladle' ? 40 : S.next === 'ram' ? 150 : 120; let tx = h.x - Math.sign(dx || 1) * near1; if (tx < L + 30 || tx > L + 450) tx = h.x + Math.sign(dx || 1) * near1; const sp = hard(1, 1.35, 1.7) * (S.next === 'ladle' ? 1.35 : 1); const vx = clamp((tx - e.x) * .1, -sp, sp), vz = clamp(dz * .1, -sp * .7, sp * .7); e.vx = vx; e.vz = vz; S.wk = (S.wk || 0) + Math.abs(vx) + Math.abs(vz); const mv = Math.abs(vx) + Math.abs(vz) > .3; S.still = mv ? 0 : (S.still || 0) + 1; e.fr = mv ? 4 + (Math.floor(S.wk / 11) & 3) : S.still < 7 ? 0 : S.cued ? 22 : (S.next || 'fan') === 'fan' && S.att < 3 ? 23 : (W.t >> 5) & 1;
        if (S.t > S.dur && any) { if (S.att >= 3) { S.att = 0; go('sale', { dur: hard(170, 140, 115) }); if (!e.bub) sayUp(e, 'Стойте! Это же со скидкой!', 120); Sound.sfx.crystal(); break; } const a = S.next || 'fan'; if (a === 'ladle' && Math.abs(dx) > 62 && S.t < S.dur + 110) break; S.att++; S.next = { fan: 'ram', ram: 'ladle', ladle: 'fan' }[a]; turn(); go(a === 'ram' ? 'ramW' : a, { warn: wn({ fan: 46, ram: 54, ladle: 36 }[a]) }); } break; }
      case 'fan': turn(); if (S.t === 1) S.za = S.cued; e.fr = volley(); if (S.t === 1) { cueEnd(); fx('!', e.x, 92, e.z, 30, { txt: '#ff3a4a' }); lane(clamp(h.z, 5, 65), S.warn, e.face); S.lz = clamp(h.z, 5, 65); } if (S.t === S.warn) { const n = half ? 5 : 3, v = hard(2.8, 3.4, 4); for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; boxTo(e.x + e.face * 18, 54, e.z, clamp(S.lz + k * 7, 3, 67), e.face * v, k * .32); } } if (S.t > S.warn + 30) go('walk', { dur: hard(90, 60, 40) }); break;
      case 'ladle': e.fr = S.t < S.warn - 6 ? 32 : S.t < S.warn ? 33 : S.t < S.warn + 12 ? 34 : 35; if (S.t === 1) { S.z0 = zone({ x: e.x + e.face * 30, z: e.z, rx: 36, rz: 14, warn: S.warn, act: 6, dmg: 10, kb: 3.4, up: 3, own: 1, h: 40, onHit(q) { pop('ПРОБА СНЯТА!', q.x, 84, q.z, '#ff9a4a'); } }); if (!e.bub) sayUp(e, 'Снимем пробу!', 60); } if (S.t === S.warn) { Sound.sfx.throw(); Sound.sfx.clank(); shake(3); } if (S.t > S.warn + 26) go('walk', { dur: hard(80, 55, 35) }); break;
      case 'ramW': e.fr = 10; if (S.t < S.warn - 32) { turn(); e.vz = clamp(dz * .12, -1.4, 1.4); } if (S.t === 1) { banner('ТАРАН С ДОСТАВКОЙ!', S.warn, '#ff7a5a'); Sound.sfx.rumble(); } if (S.t % 9 === 0) puff(e.x - e.face * 12, e.z, 0, 2); if (S.t >= S.warn) { go('ram'); e.seen = {}; Sound.sfx.dash(); if (!e.bub) sayUp(e, 'Посторонись, горячее!', 60); } break;
      case 'ram': { e.fr = 11; e.vx = e.face * hard(4.6, 5.6, 6.4); if (S.t % 3 === 0) puff(e.x - e.face * 16, e.z, 0, 2); strike(e, { box: [-6, 30], y: [0, 50], dz: 10, dmg: 12, kb: 4.6, up: 3.8, stop: 9 }); const X = e.x - L; if ((e.face < 0 && X < 34) || (e.face > 0 && X > 446)) { e.vx = 0; e.x = clamp(e.x, L + 34, L + 446); shake(9); hitstop(8); Sound.sfx.stomp(); Sound.sfx.boing(); for (let i = 0; i < 3; i++) lobTo(e.x, 60, e.z, clamp(e.x - e.face * (60 + i * 46), L + 20, L + 460), clamp(e.z + ri(-24, 24), 4, 66), wn(50), i === 0); go('stun', { dur: hard(150, 115, 90), wall: 1 }); sayUp(e, 'Ох! Помялась упаковка...', 90); } break; }
      case 'sale': e.fr = W.t < S.ouch ? 14 : S.t % 96 < 54 ? 22 : 20; e.vz = 0; if (S.t % 12 === 0) fx('star', e.x + ri(-24, 24), 70 + ri(0, 20), e.z, 24, { vy: .4 }); if (S.t === 2) pop('БЕЙ!', e.x + e.face * 46, 62, 60, '#ffd84a', 70); if (S.t > S.dur) { if (!e.bub && !due()) sayUp(e, 'Не берёте? Значит, берёте!', 80); go('walk', { dur: 34 }); } break;
      case 'stun': e.fr = S.wall === 2 ? flopFr() : S.wall ? S.t < 26 ? 21 : S.t < 44 ? 26 : 27 : S.t < 12 ? 24 : S.t < 28 ? 25 : S.t < 44 ? 26 : 27; /* звёзды нарисованы на кадре 27, поэтому e.st не 'dizzy' */ if (S.wall === 2 && S.t === 162) towSay(e, 'Весь набор разобрали!'); if (S.t > S.dur) { S.wall = 0; go('walk', { dur: 30 }); } break;
      case 'morph': { // прыгает в фургон, фургон раскладывается
        const k = clamp((S.t - 40) / 40, 0, 1); if (S.t === 1) { e.bub = null; S.x0 = e.x; S.z00 = e.z; } e.fr = S.t < 21 ? 28 : S.t < 40 ? 29 : 30; e.free = e.fixed = true; e.face = 1; if (S.t >= 40) { e.x = lerp(S.x0, L + 400, k); e.z = lerp(S.z00, 6, k); e.y = Math.sin(k * Math.PI) * 60 + k * 40; } if (S.t === 40) { Sound.sfx.boing(); sayUp(e, 'Ах так? Тогда КОМПЛЕКСНЫЙ!', 80); } if (S.t === 81) { e.noShadow = true; S.hideV = 1; Sound.sfx.door(); shake(6); }
        if (S.t > 80 && S.t < 190) { if (S.t % 8 === 0) { shake(3 + (S.t - 80) / 16); Sound.sfx.clank(); steam(L + 330 + ri(0, 130), ri(0, 90), 40, 2); } } if (S.t === 190) { flash('#ffffff', 22); shake(16); hitstop(10); Sound.sfx.slam(); Sound.sfx.rumble(); e.gone = true; phaseStart2(); } break; }
    }
    if (OPEN() && !flopped() || S.act === 'walk') chat(e);
  }

  // ================= БОЛЬШОЙ ПРИЁМ: СЕМЕЙНЫЙ НАБОР =================
  // Один раз за вторую фазу. Башня из шести ланчбоксов (S.T): n — сколько осталось, hp — сколько выдержит нижняя, fall — сколько осталось осесть, st — grow | play | warn | jump | slam | flop.
  // Правило одно: выбивай нижнюю. Выбил все — Вадим падает (окно stun, wall: 2). Не успел — прыгает сам, кольцо по полу (S.ring).
  const TOW = 6, TH = 20, TIME = () => hard(840, 690, 600), towAct = () => S.act === 'towW' || S.act === 'tow';
  const towBox = []; function bigBox(k) { // большой ланчбокс 58×24; k = 1 — помятый
    if (towBox[k]) return towBox[k]; const CR = ['#ffffff', '#f8ecd0', '#e4d3b0', '#bda27c'], OR = ['#ffd68a', '#fbab48', '#e8842a', '#b85a18'];
    return towBox[k] = spr(58, 24, g => {
      const d = (p, q, x, y) => { const v = clamp(q, 0, .999) * (p.length - 1), i = Math.floor(v); return p[v - i > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i]; };
      for (let y = 1; y < 22; y++) { const lid = y < 9, m = y < 3 ? 3 - y : y > 19 ? y - 18 : lid ? 0 : 1; for (let x = 2 + m; x < 56 - m; x++) g.p(x, y, y === 9 ? '#7a3410' : lid ? d(CR, (y - 1) / 9 + (x > 50 ? .25 : 0), x, y) : d(OR, .1 + (y - 10) / 14 + (x > 50 ? .25 : x < 6 ? -.1 : 0), x, y)); }
      g.r(5, 11, 1, 7, '#ffe8b8'); g.r(6, 3, 30, 1, '#ffffff'); for (const x of [11, 42]) { g.r(x, 6, 5, 8, INK); g.r(x + 1, 7, 3, 6, '#c2cace'); g.r(x + 1, 7, 3, 1, '#ffffff'); g.r(x + 1, 10, 3, 1, '#565e68'); }
      for (let i = 0; i < 5; i++) g.r(28 - i, 10 + i, 3 + i * 2, 1, i > 3 ? '#ffffff' : '#d0452e'); g.r(25, 15, 9, 5, '#cf8f4e'); g.r(25, 17, 9, 1, '#a4683a'); g.r(28, 15, 3, 3, '#ffe27a'); // избушка
      if (k) { g.l(20, 1, 24, 6, INK); g.l(24, 6, 19, 11, INK); g.l(19, 11, 23, 17, INK); g.l(23, 17, 20, 21, INK); g.l(46, 10, 49, 15, INK); g.l(49, 15, 46, 20, INK); g.r(36, 1, 5, 2, '#bda27c'); }
    });
  }
  const swayX = i => { const T = S.T; return Math.sin(S.t * .055 + i * .3) * T.amp * i / TOW + (T.kick > 0 ? Math.sin(T.kick * .9) * T.kick * .16 * (i + 1) / 3 : 0); };
  const topY = () => { const T = S.T; return (T.st === 'grow' ? T.rise : T.n) * TH + T.fall; };
  // Вылетевшая коробка: летит, один раз подпрыгивает и разваливается
  const flyBox = (x, y, z, vx, vy, o = {}) => S.fly.push({ x, y, z, vx, vy, a: 0, va: vx * .05 || .1, big: 1, ...o });
  function stepFly() {
    for (const f of S.fly) { if (f.wait > 0) { f.wait--; continue; } f.x += f.vx; f.y += f.vy; f.vy -= .22; f.a += f.va; if (f.cap && f.y < 46) { f.cap = 0; f.vy = 2.6; f.vx = 2.2; f.va = .3; } /* отскочила от кепки */ if (f.y > 0 || f.vy > 0) continue; f.y = 0; if (f.big && !f.b) { f.b = 1; f.vy = 2; f.vx *= .6; f.va *= .6; puff(f.x, f.z, 0, 3); Sound.sfx.land(); } else { f.end = 1; fx('smash', f.x, 4, f.z, 14, { name: 'lunchbox' }); if (f.big) { Sound.sfx.crash2(); shake(2); } else Sound.sfx.land(); } } S.fly = S.fly.filter(f => !f.end);
    const r = S.ring; if (!r) return; r.r += r.v; for (const h of alive()) { const d = Math.hypot(h.x - r.x, (h.z - r.z) * 2.4); if (!r.hit.has(h.id) && Math.abs(d - r.r) < 8 && h.y < 12) { r.hit.add(h.id); hurt(h, { dmg: 11, src: S.v, dir: Math.sign(h.x - r.x) || 1, kb: 3.2, up: 3, stop: 6, heavy: true, type: 'zone' }); } } if (r.r > r.max) S.ring = null;
  }
  // Следы до конца боя: только картинка на полу
  const mess = x => { const L = W.cam, X = clamp(x, L + 130, L + 350); S.mess = [['box', X - 98, 7, -.12], ['box', X + 92, 5, .16], ['tag', X + 34, 9, .2], ['cut', X - 60, 12, 0], ['cut', X - 44, 5, 1], ['cut', X + 58, 13, 0], ['cut', X + 124, 12, 1], ['cut', X - 122, 14, 0]]; };
  function drawMess() {
    for (const [k, x, z, r] of S.mess) { const X = x - W.cam, Y = FLOOR + z; if (k === 'cut') { pic(art('cutlet', r), X, Y - 4, 1.3); continue; } bigShadow(X, Y, k === 'tag' ? 26 : 32, 4); c.save(); c.translate(X, Y);
      if (k === 'tag') { c.rotate(r); c.fillStyle = INK; c.fillRect(-26, -13, 52, 16); c.fillStyle = '#b8283c'; c.fillRect(-25, -12, 50, 14); text(c, '-50%', 0, -9, '#ffe27a', { align: 'center' }); }
      else { const im = bigBox(1); c.save(); c.rotate(r); c.drawImage(im, 0, 9, 58, 15, -29, -13, 58, 15); c.restore(); c.save(); c.translate(r < 0 ? -26 : 26, -2); c.rotate(r < 0 ? -.75 : .75); c.drawImage(im, 0, 0, 58, 10, r < 0 ? -10 : -48, -10, 58, 10); c.restore(); pic(art('cutlet', 0), 2, -13, 1.2); }
      c.restore(); }
  }
  function towStart() { S.tow = 1; sleepAll(); S.cued = 0; go('towW', { T: null, tx: clamp(S.v.x, W.cam + 180, W.cam + 330) }); }
  const towReady = e => !S.tow && e.hp < e.max * .68 && S.t > 6 && alive().length && (!S.cued || e.hp < e.max * .45) && !(W.as && W.as.id) && !(W.soloT > 0) && !talk.length && !S.ring;
  function mkTow(e) {
    const T = S.T = { st: 'grow', n: TOW, hp: 2, rise: 0, fall: 0, vf: 0, amp: 2.5, kick: 0, ouch: 0, time: 0, drop: 24, x: S.tx, z: 32, ttl: 0, said: 0 };
    T.ent = addEnt({ kind: 'boss', part: true, heavy: true, noStagger: true, fixed: true, noShadow: true, x: T.x, z: T.z, w: 25, ht: 54, dz: 5, hp: 9999, inv: 9999, step(q) { q.t++; if (q.inv > 0 && q.inv < 99) q.inv--; }, onSolo() {}, draw: drawTow, onHit(h, q) {
      if (T.st !== 'play') return false; const box = h.shot && h.shot.name === 'lunchbox', big = box || h.heavy || h.type === 'body'; h.dmg = 1; q.hp = 9999; h.stop = big ? 6 : 4; T.hp -= big ? 2 : 1; T.kick = 10; T.dir = h.dir || (h.src && h.src.x > T.x ? -1 : 1);
      if (T.hp <= 0) T.pop = 1; else { Sound.sfx.clank(); fx('spark', T.x - T.dir * 26, 14, T.z + 1, 8); } } });
    e.fixed = true; e.noShadow = true; e.inv = 9999;
  }
  function popBox() { // нижняя вылетает вбок, башня оседает на этаж
    const T = S.T; T.pop = 0; T.n--; T.hp = 2; T.fall += TH; T.vf = 0; T.kick = 16; T.amp += 2.2; T.ouch = 46; T.ent.inv = 34; flyBox(T.x + T.dir * 20, 8, T.z + 2, T.dir * 4.6, 2.6); Sound.sfx.pop(); Sound.sfx.boing(); shake(5); fx('ring', T.x, 4, T.z, 14); puff(T.x, T.z, 4, 5);
    if (W.ban && W.ban.s === HINT) W.ban.n = Math.min(W.ban.n, 12); if (T.n > 0) pop(T.n % 2 ? 'ОХ!' : 'ОЙ!', T.x + T.dir * -46, topY() + 20, T.z, '#ffe27a', 60);
  }
  const HINT = 'ВЫБИВАЙ КОРОБКИ СНИЗУ!';
  const towEnd = () => { S.T.ent.gone = true; S.T = null; S.v.noShadow = false; S.v.fixed = false; S.v.y = 0; mess(S.tx); };
  function towStep(e) {
    if (W.as) W.as.t0 = W.t; // подмога подождёт
    if (S.act === 'towW') { // отходит на место и кричит
      const d = S.tx - e.x; if (S.t < 100 && Math.abs(d) > 3) { e.vx = clamp(d * .2, -3, 3); e.vz = clamp((32 - e.z) * .1, -1, 1); e.face = Math.sign(d); S.wk = (S.wk || 0) + Math.abs(e.vx); e.fr = 4 + (Math.floor(S.wk / 11) & 3); S.cry = 0; return; }
      e.x = S.tx; e.z = 32; S.cry = (S.cry || 0) + 1; if (S.cry === 1) { e.face = Math.sign(hero(e.x, e.z).x - e.x) || 1; e.inv = 9999; towSay(e, ZAIM); Sound.sfx.key(); } e.fr = S.cry < 16 ? 22 : 29; if (S.cry > 80) { go('tow'); mkTow(e); } return;
    }
    const T = S.T, h = hero(T.x, T.z); T.ent.x = T.x; if (T.kick > 0) T.kick--; if (T.ouch > 0) T.ouch--; if (T.ttl > 0) T.ttl--; if (T.fall > 0) { T.vf += .5; T.fall = Math.max(0, T.fall - T.vf); if (!T.fall) { shake(4); Sound.sfx.stomp(); puff(T.x, T.z, 0, 6); } }
    e.z = T.z; const up = () => { e.x = T.x + swayX(T.n); e.y = topY(); }; T.rot = Math.sin(S.t * .11) * (.03 + (TOW - T.n) * .014 + (T.ouch > 0 ? .12 : 0));
    switch (T.st) {
      case 'grow': { const u = S.t / 15, i = Math.floor(u), k = u - i; T.rise = Math.min(TOW, i + Math.min(1, k * 1.8)); if (S.t % 15 === 1 && i < TOW) { Sound.sfx.rumble(); Sound.sfx.stomp(); shake(4 + i); puff(T.x, T.z, 0, 7); } e.fr = S.t < 12 ? 30 : 21; up();
        if (i >= TOW) { T.st = 'play'; T.rise = TOW; T.time = 0; T.ttl = 92; hitstop(20); shake(12); Sound.sfx.slam(); Sound.sfx.cheer(); } break; }
      case 'play': { up(); T.time++; if (T.time === 92) T.ent.inv = 0; if (T.time === 92) banner(HINT, 200, '#a8e85c', 100);
        if (T.pop) { popBox(); if (T.n < 1) { T.st = 'flop'; S.t = 0; T.y0 = T.fall; T.ent.inv = 9999; e.face = -T.dir; banner('РАСПРОДАНО!', 90, '#a8e85c'); Sound.sfx.cheer(); hitstop(12); break; } }
        const left = TIME() - T.time, q = T.time % 170; e.fr = T.ouch > 0 ? 21 : left < 80 ? 28 : T.talk > 0 ? 22 : q < 112 ? 20 : 21; if (T.talk > 0) T.talk--; if (T.ouch <= 0 && Math.abs(h.x - T.x) > 30) e.face = Math.sign(h.x - T.x);
        if ((T.time === 130 || T.time === 390 && T.n > 2) && left > 140) { T.talk = 70; towSay(e, T.said++ ? 'С верхнего этажа — скидка!' : 'Чем выше, тем горячее!'); }
        if (T.time > 95 && left > 90 && --T.drop <= 0) { T.drop = hard(105, 82, 66); const p = pick(alive().length ? alive() : W.heroes), a = T.lead = !T.lead; dropTo(e.x, topY() + 30, T.z, clamp(p.x + (a ? 0 : ri(-60, 60)), W.cam + 24, W.cam + VW - 24), clamp(p.z + (a ? 0 : ri(-20, 20)), 4, 66), hard(90, 70, 60)); }
        if (left <= 0) { T.st = 'warn'; S.t = 0; T.ent.inv = 9999; T.warn = hard(104, 80, 66); towSay(e, 'Не берёте? Спускаюсь сам!'); Sound.sfx.key(); } break; }
      case 'warn': up(); e.fr = S.t < T.warn - 30 ? 29 : 28; if (S.t % 16 === 1) Sound.sfx.tick(); if (S.t >= T.warn) { T.st = 'jump'; S.t = 0; T.y0 = e.y; Sound.sfx.boing(); } break;
      case 'jump': { const k = S.t / 34; e.fr = 30; e.x = lerp(e.x, T.x, .2); e.y = Math.max(0, T.y0 + 46 * Math.sin(Math.min(1, k * 2) * Math.PI / 2) - (k > .5 ? (T.y0 + 46) * ((k - .5) * 2) ** 2 : 0)); if (k > .62 && !T.boom) { T.boom = 1; for (let i = 0; i < T.n; i++) flyBox(T.x + (i & 1 ? 14 : -14), 10 + i * TH, T.z + i - 3, (i & 1 ? 1 : -1) * (2.4 + i * .5), 1.5 + i * .4); T.n = 0; Sound.sfx.crash2(); }
        if (k >= 1) { T.st = 'slam'; S.t = 0; e.y = 0; T.n = 0; shake(14); hitstop(9); Sound.sfx.slam(); Sound.sfx.stomp(); puff(T.x, T.z, 0, 12); S.ring = { x: T.x, z: T.z, r: 6, v: hard(2.1, 2.6, 3), max: RING, hit: new Set() }; } break; }
      case 'slam': e.fr = S.t < 40 ? 31 : 19; if (S.t > 64) { e.inv = 0; towEnd(); go('walk', { dur: 40 }); } break;
      case 'flop': { const k = S.t / 40; e.fr = 24; e.x = T.x; e.y = Math.max(0, (T.y0 || 0) * (1 - k) + Math.sin(k * Math.PI) * 58); T.rot = 0; if (k >= 1) { towEnd(); e.inv = 0; shake(10); Sound.sfx.stomp(); Sound.sfx.land(); puff(e.x, e.z, 0, 10); for (let i = 0; i < 11; i++) flyBox(e.x + ri(-70, 70), 190, e.z + ri(-14, 14), 0, -1, { wait: 4 + i * 5, big: 0, va: (rng() - .5) * .3 }); flyBox(e.x, 190, e.z + 1, 0, -1, { wait: 79, big: 0, va: .1, cap: 1 }); go('stun', { dur: hard(400, 350, 290), wall: 2 }); } break; }
    }
  }
  const RING = 150, slow = s => 62 + Math.ceil(3.6 * tr(s).length), towSay = (e, s) => sayUp(e, s, slow(s)); // успеть прочесть на любом языке
  // Обед сверху: тень и круг на полу видны всё время полёта, упавший остаётся лежать
  function dropTo(x, y, z, tx, tz, T) { zone({ x: tx, z: tz, rx: 17, rz: 8, warn: T, act: 1, dmg: 0, col: '#ff9a3a' }); shot({ x, y, z, vx: (tx - x) / T, vz: (tz - z) / T, vy: .09 * T / 2 - y / T, g: .09, dmg: 8, r: 8, life: 200, name: 'lunchbox', draw: spin, onHit: onBox, onReflect: onBack, onLand(s) { item('lunchbox', s.x, s.z); Sound.sfx.land(); puff(s.x, s.z, 0, 2); } }); Sound.sfx.throw(); }
  function drawTow(q, x, y) {
    const T = S.T; if (!T || T.st === 'slam' || T.st === 'flop') return; bigShadow(x, y, 36, 9); const hid = W.heroes.some(h => live(h) && h.z < T.z && Math.abs(h.x - T.x) < 34); T.a = near(T.a === undefined ? 1 : T.a, hid ? .55 : 1, .06); c.save(); c.globalAlpha = T.a; c.beginPath(); c.rect(-30, -40, 540, y + 42); c.clip();
    for (let i = 0; i < T.n; i++) { const Y = T.st === 'grow' ? (T.rise - TOW + i) * TH : i * TH + T.fall; if (Y < -TH) continue; const X = x + swayX(i), im = bigBox(i === 0 && T.hp < 2 ? 1 : 0); c.save(); c.translate(X, y - Y - 11); c.rotate(clamp((swayX(i + 1) - swayX(i)) * .03, -.12, .12)); c.drawImage(im, -29, -12); if (i === 0 && T.ent.flash > 1) { c.globalAlpha = .5; c.drawImage(whiteOf(im), -29, -12); } c.restore(); }
    c.restore(); if (T.st === 'play' && T.time > 92 && T.n === TOW) { const j = Math.round(Math.sin(W.t * .2) * 3); text(c, '→', x - 48 + j, y - 15, '#a8e85c', { align: 'center', scale: 2, line: INK }); c.save(); c.translate(x + 48 - j, 0); c.scale(-1, 1); text(c, '→', 0, y - 15, '#a8e85c', { align: 'center', scale: 2, line: INK }); c.restore(); }
  }
  function drawRing() { // где прыгнет и докуда дойдёт волна — видно заранее; потом само кольцо
    const T = S.T; if (T && (T.st === 'warn' || T.st === 'jump')) { const k = T.st === 'jump' ? 1 : S.t / T.warn, x = T.x - W.cam, y = FLOOR + T.z; c.save(); c.beginPath(); c.rect(-20, FLOOR, 520, DEPTH + 2); c.clip(); c.globalAlpha = .2 + .1 * ((W.t >> 3) & 1); c.fillStyle = '#ff3a4a'; ell(x, y, RING, RING / 2.4); c.globalAlpha = .4; ell(x, y, RING * k, RING / 2.4 * k); c.globalAlpha = 1; c.strokeStyle = '#ffe27a'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const u = (W.t / 50 + i / 3) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(x, y, RING * u, RING / 2.4 * u, 0, 0, 7); c.stroke(); } c.restore(); }
    const r = S.ring; if (r) { const x = r.x - W.cam, y = FLOOR + r.z; c.save(); c.beginPath(); c.rect(-20, FLOOR - 16, 520, DEPTH + 18); c.clip(); for (const [d, w, col, dy] of [[0, 9, '#b85a18', 0], [0, 6, '#ffb060', -4], [0, 3, '#ffffff', -7]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y + dy, r.r + d, (r.r + d) / 2.4, 0, 0, 7); c.stroke(); } c.restore(); }
  }
  function towTitle() { // название приёма на весь экран
    const T = S.T, t = 92 - T.ttl, i = clamp(t / 8, 0, 1), o = clamp((T.ttl) / 10, 0, 1), w = tr('СЕМЕЙНЫЙ НАБОР').split(' '); c.globalAlpha = .55 * Math.min(i, o); c.fillStyle = '#143a20'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; w.forEach((s, k) => { const sc = Math.min(6, 6 * 420 / Type.width(c, s, 6)); text(c, s, 240 + (k ? 1 : -1) * ((1 - i) + (1 - o)) * 460, 92 + k * 62, k ? '#ffd84a' : '#ffffff', { align: 'center', scale: sc, line: INK }); });
  }

  // ================= ФАЗА 3: КОМПЛЕКСНЫЙ ОБЕД =================
  const DISH = { soup: 0, cutlet: 1, compote: 2, open: 3 };
  function phaseStart2(quick) {
    Boss.vadim.phase = 2; S.i = 0; S.cued = 0; S.fanN = 1; S.van = null; S.lanes = [];
    S.b = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, fixed: true, noShadow: true, x: W.cam + 386, z: 30, w: 58, ht: 118, dz: 40, lift: -40, face: -1, hp: Math.round(hard(170, 225, 200)), inv: 9999, fr: 5, hitT: 0, step(e) { e.t++; if (e.hitT > 0) e.hitT--; }, draw: drawBox, onHit: boxHit,
      onSolo(e) { hurt(e, { dmg: 22 * amp(), src: W.heroes[0], type: 'solo', stop: 0, heavy: true }); if (live(e) && DISH[S.act] === undefined && S.act !== 'rise') go('open', { dur: 150 }); },
      onDead(e) { e.inv = 9999; S.say = null; sleepAll(); W.shots = []; hitstop(20); slowmo(70); flash('#ffffff', 20); shake(14); Sound.sfx.slam(); Boss.vadim.hideBar = true; go('fin'); return false; } });
    if (!S.mess.length) mess(W.cam + 240); if (quick) { S.b.inv = 0; S.b.fr = 0; return go('idle', { wait: 70 }); }
    go('rise'); lunch(W.cam + 130); banner('КОМПЛЕКСНЫЙ ОБЕД!', 58, '#ff9a4a');
  }
  function boxHit(h, e) {
    if (h.type === 'solo') { e.hitT = 16; return; } const open = S.act === 'open';
    if (h.shot) { if (h.shot.name === 'lunchbox' && open) { h.dmg *= 2.2; pop('САМ ЕШЬ!', e.x - 40, 130, 70, '#a8e85c', 70); shake(8); Sound.sfx.boing(); } else if (h.shot.cut) { h.dmg = 11; pop('В ОТВЕТКУ!', e.x - 50, 110, 70, '#a8e85c'); shake(4); } e.hitT = 14; return; }
    if (!open) { h.dmg *= .2; h.stop = 2; if (rng() < .25) pop('ЗАКРЫТО!', e.x - 60, 70, 70, '#c2cace', 30); Sound.sfx.clank(); } else e.hitT = 10;
  }
  // Ланчбокс смотрит влево, а вывеску возвращаем читаемой
  function boxBody(im, x, y, sy, bob) { c.save(); c.translate(x, y); c.scale(-(1 + (1 - sy) * .35), sy); c.drawImage(im, -85, -150); if (has) { c.scale(-1, 1); c.drawImage(im, 42, 80 + bob, 89, 16, -46, bob - 70, 89, 16); } c.restore(); }
  function drawBox(e, x, y) {
    const im = art('lunchbox', e.hitT > 0 ? 5 : e.fr), jx = S.act === 'fin' && S.t < 90 ? ((W.t & 2) - 1) * 2 : 0, sy = e.sq || 1; bigShadow(x, y - 2, 74, 9); boxBody(im, x + jx, y, sy, e.hitT > 0 ? 1 : [0, 2, 0, 2, 4, 1][e.fr]); if (e.flash > 1) { c.save(); c.translate(x + jx, y); c.scale(-1, sy); c.globalAlpha = .28; c.drawImage(whiteOf(im), -85, -150); c.restore(); }
    if (S.act !== 'fin' || S.t < 90) { const bob = [0, 2, 0, 2, -6, -1][e.fr] || 0; const f = S.act === 'open' || S.act === 'fin' ? e.hitT > 0 ? 27 : 21 : S.lid ? S.lid : S.act === 'rise' ? S.t < 60 ? 28 : 29 : S.hornT > 0 ? 3 : S.cued && S.act === 'idle' ? 22 : S.act === 'toss' ? (S.t < S.warn * .5 ? 23 : S.t < S.warn ? 8 : 9) : S.act === 'cutlet' ? 20 : (W.t >> 5) & 1 ? 0 : 3; vad(f, x + 14 + jx, y - 101 + bob - (f === 30 ? S.lidY : 0), -1, f === 21 || f === 27 ? { rot: Math.sin(W.t * .16) * .07 } : {}); } // Вадим на крышке, с рупором
    if (S.act === 'open' && S.t < 130) { const j = Math.sin(W.t * .25) * 3; text(c, '▼', x - 62, y - 128 + j, '#ffd84a', { align: 'center', scale: 2, line: INK }); }
  }
  const mouth = () => ({ x: S.b.x - 48, y: 80, z: S.b.z + 1 });
  const serve = (s, col) => { banner(s, 70, col); S.hornT = 60; Sound.sfx.cheer(); };
  const soupWave = vx => { Sound.sfx.rumble(); shake(5); wave({ x: S.b.x - 60, vx, z0: 0, z1: DEPTH, h: 15, dmg: 8, draw(w, x) { c.fillStyle = '#b83416'; c.fillRect(Math.round(x - 14), FLOOR, 36, 72); c.fillStyle = '#ff9a4a'; for (let i = 0; i < 12; i++) c.fillRect(Math.round(x + 22 + (i * 7 + w.t) % 22), FLOOR + i * 6, 10, 2); for (let z = 2; z <= 72; z += 10) { const im = art('soup', ((w.t >> 3) + z / 10) & 1); c.save(); c.translate(Math.round(x + Math.sin(z * .2 + w.t * .15) * 3), FLOOR + z); c.scale(-1.15, 1); c.drawImage(im, -20, -26); c.restore(); } } }); };
  function cutletAt(tx, tz, T) { const m = mouth(); zone({ x: tx, z: tz, rx: 20, rz: 9, warn: T, act: 1, dmg: 0 }); Sound.sfx.pop(); shot({ x: m.x, y: m.y, z: m.z, vx: (tx - m.x) / T, vz: (tz - m.z) / T, vy: .2 * T / 2 - m.y / T, g: .2, dmg: 6, kb: 2, up: 2.4, r: 11, cut: 1, draw(s, x, y) { const im = art('cutlet', (s.t >> 2) & 1); pic(im, x, y, 2, s.vx > 0); }, onReflect(s) { s.g = .05; s.vy = 1.8; s.vx = Math.sign(s.vx) * 6; }, onLand(s) { puff(s.x, s.z, 0, 4); fx('smash', s.x, 4, s.z, 14); shake(2); Sound.sfx.land(); } }); }
  function jet(z, warn, act, drift) {
    const w = S.b.x - 40 - W.cam; const q = zone({ x: W.cam + w / 2 - 20, z, rx: w / 2 + 20, rz: 7, rect: true, warn, act, dmg: 10, kb: 3, up: 3, h: 34, drift, draw(q, x, y, k) {
      const r = x + q.rx; if (q.t <= q.warn) { c.globalAlpha = .3 + .25 * ((q.t >> 2) & 1); c.fillStyle = '#ff4a7a'; c.fillRect(x - q.rx, y - 9, q.rx * 2, 18); c.globalAlpha = .9; c.fillStyle = '#ffd0dc'; c.fillRect(Math.round(r - q.rx * 2 * k), y - 9, Math.round(q.rx * 2 * k), 2); c.fillRect(Math.round(r - q.rx * 2 * k), y + 7, Math.round(q.rx * 2 * k), 2); c.globalAlpha = 1; for (let i = 1; i < 6; i++) text(c, '←', r - i * 66 - (q.t % 22), y - 4, '#ffffff', { shadow: INK }); if ((q.t >> 3) & 1) text(c, '!', 16, y - 26, '#ff3a4a', { scale: 2, line: INK, align: 'center' }); }
    }, onFire(q) { Sound.sfx.fire(); shake(6); S.jets.push(q); } }); q.own = 1;
  }
  function phase2() {
    const e = S.b, L = W.cam, h = hero(e.x, 35), half = e.hp < e.max * .5, any = alive().length; S.lid = 0; if (S.hornT > 0) S.hornT--; if (S.act !== 'fin') wall(e.x - 62);
    for (const z of W.zones) if (z.drift && z.t > z.warn) z.z = clamp(z.z + z.drift, 4, 66); S.jets = S.jets.filter(q => q.t < q.warn + q.act && !q.dead);
    const walk = (tx, sp) => { const d = near(e.x, tx, sp) - e.x; e.x += d; if (d) { S.wk = (S.wk || 0) + 1; e.fr = Math.floor(S.wk / 9) & 3; if (S.wk % 18 === 0) { shake(2.5); Sound.sfx.land(); puff(e.x - 40, 40, 0, 2); } } else e.fr = 0; };
    // Меню по кругу: первое, второе, третье — и пасть открыта. На второй половине блюда подают вместе
    const M = half ? ['soup', 'cutlet', 'toss', 'compote', 'open'] : ['soup', 'toss', 'cutlet', 'compote', 'open'], next = () => { const a = M[S.i++ % M.length]; go(a, { cnt: 0, warn: wn(a === 'compote' ? 50 : 48), dur: hard(230, 190, 150) }); };
    switch (S.act) {
      case 'rise': e.fr = S.t < 40 ? 5 : 4; if (S.t === 40) { Sound.sfx.fire(); shake(10); } if (S.t === 60) { S.roar = 90; S.hornT = 90; Sound.sfx.slam(); Sound.sfx.key(); if (!W.flags.vadGrew) { W.flags.vadGrew = 1; S.re = { s: 'Она ВЫРОСЛА?!', n: 50 }; } } if (S.t > 40 && S.t < 80 && S.t % 4 === 0) steam(e.x - 60, 70, 60, 2); if (S.t > 130) { e.inv = 0; go('idle', { wait: 20 }); } break;
      case 'idle': if (S.t === 2 && M[S.i % M.length] === 'toss' && due()) cue(e); walk(L + (S.i % 2 ? 372 : 392), .7); if (S.t > S.wait && any) next(); break;
      case 'soup': { const n = half ? hard(2, 3, 3) : hard(1, 2, 3), gap = hard(76, 62, 58); e.fr = S.t < S.warn ? (S.t >> 3) & 1 : 4; if (S.t === 1) { serve('ПЕРВОЕ: СУП! ПРЫГАЙ!', '#ff9a4a'); } if (S.t < S.warn && S.t % 6 === 0) fx('drop', e.x - 60 + ri(-8, 8), 70, 70, 18, { vy: -2 }); if (S.t >= S.warn && (S.t - S.warn) % gap === 0 && S.cnt < n) { S.cnt++; soupWave(-hard(2.6, 3.1, 3.6)); if (half && S.cnt === 2) for (let i = 0; i < 2; i++) cutletAt(clamp(h.x + ri(-70, 70), L + 20, L + 290), ri(6, 64), wn(60)); } { const u = S.t - S.warn, q = u < 0 ? -u : gap - u % gap; if (u >= 0 && u < n * gap && u % gap < 16) S.lid = 31; else if (q <= 14 && S.cnt < n) { S.lid = 30; S.lidY = hop(1 - q / 14, 10); } } /* волна поднимается от удара кулаками по крышке */ if (S.t > S.warn + n * gap + 40) go('idle', { wait: 24 }); break; }
      case 'cutlet': { const n = half ? hard(6, 9, 10) : hard(4, 6, 7); e.fr = (S.t >> 2) % 3 ? 0 : 4; if (S.t === 1) serve('КОТЛЕТЫ! ОТБИВАЙ!', '#e8c088'); if (S.t > S.warn && (S.t - S.warn) % 13 === 0 && S.cnt < n) { const q = pick(any ? alive() : W.heroes), a = S.cnt++; cutletAt(clamp(q.x + (a % 3 ? ri(-90, 90) : 0), L + 20, L + 300), clamp(q.z + (a % 3 ? ri(-30, 30) : 0), 4, 66), wn(56)); } if (S.t > S.warn + n * 13 + 60) go('idle', { wait: 30 }); break; }
      case 'compote': { const n = hard(1, 2, 2) + (half ? 1 : 0); e.fr = S.jets.length ? 4 : (S.t >> 3) & 1; if (S.t === 1) serve('ТРЕТЬЕ: КИСЕЛЬ! С ЛИНИИ!', '#ff7a9a'); if (S.t >= 24 && (S.t - 24) % 84 === 0 && S.cnt < n) { S.cnt++; const z = clamp(h.z, 6, 64); jet(z, S.warn, 34, half ? (z > 35 ? -.35 : .35) : 0); if (W.diff === 2 && half && S.cnt === 2) jet(z > 35 ? z - 34 : z + 34, S.warn, 34, 0); } if (S.t > 24 + n * 84 + 40) go('idle', { wait: 16 }); break; }
      case 'toss': e.fr = 0; if (S.t === 1) { lane(clamp(h.z, 5, 65), S.warn); S.lz = clamp(h.z, 5, 65); if (!cueEnd()) speak(e, 'Это вам с собой!', 80); } if (S.t === S.warn) { boxTo(e.x - 20, 150, e.z, S.lz, -hard(2.8, 3.3, 3.8)); lobTo(e.x - 20, 150, e.z, L + ri(120, 250), ri(12, 60), wn(66), true); } if (S.t > S.warn + 40) go('idle', { wait: 20 }); break;
      case 'open': if (S.t === 1) { banner('ПАСТЬ ОТКРЫТА! БЕЙ!', 80, '#a8e85c'); speak(e, 'Скажите «А-а-а»! Нет, это я скажу!', 110); Sound.sfx.boing(); } e.fr = 4; if (S.t % 10 === 0) steam(e.x - 40, 80, 60); if (S.t === S.dur - 40) { S.b.fr = 5; zone({ x: e.x - 70, z: 35, rx: 46, rz: 38, rect: true, warn: 40, act: 5, dmg: 9, kb: 4.4, up: 3.2, h: 60, own: 1, onFire() { pop('АМ!', e.x - 80, 80, 70, '#ff7a5a'); shake(9); hitstop(4); Sound.sfx.slam(); } }); } if (S.t > S.dur + 6) go('idle', { wait: 40 }); break;
      case 'fin': fin(); break;
    }
    if (S.act === 'idle' || S.act === 'cutlet') chat(e);
  }

  // ================= ФИНАЛ: КУПИТЬ ОДИН ОБЕД =================
  const DEAF = ['Громче! Суп шумит!', 'Что-что? Со сметаной?', 'Не расслышал! Завернуть?', '«Нет, спасибо»? С гарниром?'];
  function fin() {
    const e = S.b, L = W.cam, t = S.t; // e — развалившийся ланчбокс, S.s — грустный Вадим
    for (const [i, h] of W.heroes.entries()) if (live(h)) { h.st = 'script'; h.y = 0; h.vx = h.vy = h.vz = 0; h.inv = 0; h.hold = null; const tx = L + 176 - i * 40, tz = 42 + i * 14, m = Math.abs(h.x - tx) + Math.abs(h.z - tz) > 3; if (!S.buy) h.carry = null; if (t > 60 && m) { h.x = near(h.x, tx, 1.8); h.z = near(h.z, tz, 1.2); h.face = Math.sign(tx - h.x) || 1; h.pose = 4 + ((t >> 3) & 3); } else { if (t > 60) h.face = 1; h.pose = S.buy && i === S.who && S.bt > 40 ? (S.bt > 90 ? 120 : 113) : 0; } if (S.buy && S.bt > 90) h.carry = null; }
    if (t === 1) { Sound.play('hush', true); S.bt = 0; } e.fr = 5; if (t < 90 && t % 7 === 0) { shake(6); steam(e.x + ri(-70, 70), ri(10, 110), 60, 2); fx('hit', e.x + ri(-60, 60), ri(20, 110), 72, 10, { big: 1 }); Sound.sfx.crash2(); }
    if (t >= 90) e.sq = Math.max(.34, 1 - (t - 90) / 30); if (t === 118) { shake(12); Sound.sfx.stomp(); puff(e.x, 50, 0, 12); }
    if (t === 90) { S.s = addEnt({ kind: 'boss', boss: true, fixed: true, x: e.x, z: 44, y: 100, w: 15, ht: 70, face: -1, hp: 1, inv: 9999, fr: 24, step() {}, draw: drawSad }); }
    const v = S.s; if (!v) return;
    if (t > 90 && t < 140) { const k = (t - 90) / 50; v.x = lerp(e.x, L + 268, k); v.y = Math.max(0, 100 * (1 - k * k)) + Math.sin(k * 3.14) * 24; } if (t === 140) { v.y = 0; shake(5); Sound.sfx.land(); puff(v.x, 44, 0, 6); v.fr = 25; } if (t === 158) v.fr = 26; if (t === 176) v.fr = 12; if (t === 178) { speak(v, 'Никто... не хочет... обедов с душой...', 150); Sound.sfx.dead(); }
    if (S.buy) return bought(v);
    if (t > 290) { S.ask = 1; for (const h of W.heroes) { const K = (h.auto || pads[h.n]).hit; if (!live(h)) continue; if (K.a || K.ok || (t > 1500)) { S.buy = 1; S.who = W.heroes.indexOf(h); S.bt = 0; S.ask = 0; v.bub = null; W.coins = Math.max(0, W.coins - 1); banner('-1 РУБЛЬ', 70, '#ffd84a'); Sound.sfx.clank(); break; } if (K.b || K.c) { speak(v, DEAF[S.deaf++ % DEAF.length], 90); Sound.sfx.boing(); } } }
  }
  function bought(v) {
    const t = ++S.bt, h = W.heroes[S.who], L = W.cam; if (t === 30) { v.fr = 22; Sound.sfx.crystal(); speak(v, 'ПОКУПАТЕЛЬ! Живой!', 120); } if (t === 40) h.carry = { name: 'lunchbox', uses: 1, n: 1, t: 0 };
    if (t === 60) { Sound.play('e_final', true); Sound.sfx.cheer(); banner('ОДИН ОБЕД. С ДУШОЙ.', 110, '#a8e85c'); flash('#ffe27a', 14); } if (t === 95) heal(h, 60);
    if (t > 60) { v.y = Math.abs(Math.sin(t * .11)) * 13; v.fr = v.y > 4 ? 30 : 22; if (t % 13 === 0 && t < 270) salute(L + ri(40, 440), ri(110, 170)); } if (t === 170) { speak(v, 'Сдача! И второй в подарок!', 100); W.coins += 40; pop('+40', h.x, 76, h.z); Sound.sfx.pick(7); }
    if (t > 300) { W.flags.vadWon = { x: v.x, bx: S.b.x }; for (const e of bosses()) e.gone = true; W.shots = []; W.zones = []; for (const q of W.heroes) { q.carry = null; if (q.st === 'script') q.st = 'walk'; } W.boss = null; }
  }
  function salute(x, y) { // ланчбокс взлетает и рассыпается обедами
    fx((X, Y, k, f) => { if (k < .4) { const q = k / .4; pic(boxImg(), X, 200 - (200 - (FLOOR + 60 - y)) * (1 - (1 - q) ** 2), 1); return; } const q = (k - .4) / .6, oy = FLOOR + 60 - y; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + f.a, r = 52 * (1 - (1 - q) ** 2), px = X + Math.cos(a) * r, py = oy + Math.sin(a) * r * .8 + q * q * 22; if (q > .75 && (f.t & 1)) continue; if (i % 3 === 0) pic(boxImg(), px, py); else if (i % 3 === 1) pic(art('cutlet', (f.t >> 2) & 1), px, py); else { c.fillStyle = ['#ff7a9a', '#ffe27a', '#a8e85c', '#9adcec'][(i + (f.t >> 2)) & 3]; c.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4); } } if (q < .12) { c.fillStyle = '#ffffff'; c.globalAlpha = .7; ell(X, oy, 20, 20); c.globalAlpha = 1; } }, x, 0, 60, 74, { a: rng() * 6 }); Sound.sfx.pop();
  }
  function drawSad(e, x, y) {
    vad(e.fr, x, y, e.fr > 23 && e.fr < 27 ? 1 : -1); if (S.buy || S.t < 176) return; const k = clamp((S.t - 176) / 30, 0, 1); // с крышки падает спиной вперёд
    c.globalAlpha = k; for (const [a, b, r] of [[-14, 0, 9], [0, -4, 12], [14, 0, 9]]) { c.fillStyle = '#5c6480'; ell(x + a, y - 98 + b, r + 1, r * .7 + 1); } for (const [a, b, r] of [[-14, -1, 8], [0, -6, 10], [14, -1, 8]]) { c.fillStyle = '#8c94b0'; ell(x + a, y - 98 + b, r, r * .6); } c.fillStyle = '#9adcec'; for (let i = 0; i < 9; i++) c.fillRect(x - 20 + i * 5, y - 90 + (W.t * 2 + i * 17) % 84, 1, 4); c.globalAlpha = 1; // личная тучка
  }

  // ================= СБОРКА =================
  Boss.vadim = {
    name: 'ДЯДЯ ВАДИМ', col: '#ff9a3a', phases: 3, phase: 0, hideBar: true,
    // from — фаза, до которой дошли в прошлой попытке: после поражения сразу её начало, без таблички и выезда
    start(w, from = 0) {
      warm();      for (const h of W.heroes) { h.draw = drawH; h.lastN = 1; } W.items = W.items.filter(i => i.name !== 'lunchbox' && i.name !== 'lunch'); this.phase = from; this.hideBar = true; const again = !!W.flags.vadSeen; W.flags.vadSeen = 1;
      S = { act: 'plate', t: 0, i: 0, li: ri(0, 4), chat: 260, scroll: S ? S.scroll : 0, sp: again ? 2 : 0, N: 0, bump: 0, lanes: [], jets: [], helpN: 0, cour: 200, deaf: 0, hornT: 0, plate: again ? 0 : 170, tow: 0, T: null, ring: null, fly: [], mess: [], ask: 0, buy: 0, cued: 0, fanN: 0, re: null, roar: 0 };
if (from === 1) phaseStart1(true); else if (from === 2) phaseStart2(true); else { S.van = mkVan(); if (again) { S.van.x = W.cam + 388; S.van.inv = 0; S.sp = 3.4; go('idle', { wait: 60 }); } } if (again) this.hideBar = false;
      W.botTarget = h => { // подсказка ботам: где стоять и куда бить
        const m = mobs().filter(q => q.st !== 'aim' && q.st !== 'ride' && q.st !== 'down').sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], at = (x, z = h.z) => ({ x, z, w: 10, st: '' });
        if (S.ask) return at(h.x + 28); if (S.T && S.T.st === 'play' && h.carry && h.carry.name === 'lunchbox') return S.T.ent; if (S.act === 'fin' || S.act === 'plate') return at(h.x + 60); if (h.carry && h.carry.name === 'lunchbox') { const b = bosses()[0]; if (b && Math.abs(b.x - h.x) < 230 && b.inv <= 0) return Boss.vadim.phase === 1 ? at(h.x + Math.sign(b.x - h.x) * 28, b.z) : at(h.x + 28); }
        if (m && Math.abs(m.x - h.x) < 120) return m; const it = W.items.find(i => i.name === 'lunchbox' && Math.abs(i.x - h.x) < 130); if (it && !h.carry && S.act !== 'stall' && !OPEN() && S.act !== 'open') return at(it.x + (it.x > h.x ? 12 : -12), it.z);
        if (Boss.vadim.phase === 0) return S.act === 'stall' ? at(S.van.x - 62, 50) : at(W.cam + 190); if (S.T) return S.T.st === 'warn' || S.T.st === 'jump' ? { x: S.T.x + (h.x > S.T.x ? 1 : -1) * 190, z: h.z, w: 10, st: '' } : S.T.ent; if (Boss.vadim.phase === 1) return S.v; return S.act === 'open' && S.t < S.dur - 44 || S.act === 'idle' ? at(S.b.x - 34) : at(W.cam + 200);
      };
    },
    hpK() { const e = this.phase === 0 ? S.van : this.phase === 1 ? S.v : S.b; return e ? (2 - this.phase + ((S.act === 'brake' || S.act === 'morph') ? 0 : e.hp / e.max)) / 3 : 0; },
    step() {
      S.t++; if (S.say && --S.say.n <= 0) S.say = null; if (S.bump > 0) S.bump--; if (S.roar > 0) S.roar--; if (S.re && --S.re.n <= 0) { const h = alive()[0]; if (h && S.act !== 'fin' && S.act !== 'morph') sayUp(h, S.re.s, 90); S.re = null; } heroes(); stepFly(); for (const l of S.lanes) l.t++; S.lanes = S.lanes.filter(l => l.t < l.warn);
      if (S.act === 'plate') { S.sp = near(S.sp, 3.4, .03); S.scroll += S.sp; if (S.t === 2 && S.plate) { Sound.sfx.slam(); } if (S.t === 40 && S.plate) Sound.sfx.cheer(); if (S.plate && S.t > 40 && alive().some(h => pads[h.n].hit.a)) S.plate = Math.min(S.plate, S.t + 12); if (S.t > S.plate) { this.hideBar = false; go('ride'); } return; }
      if (this.phase === 0) { phase0(); if (this.phase === 0 && S.act === 'idle') chat(S.van); } else if (this.phase === 1) phase1(); else phase2();
    },
    drawBack() {
      if (S.mess.length) drawMess(); drawRing();
      if (this.phase === 1 && !(S.act === 'morph' && S.t >= 190)) { const j = S.act === 'morph' && S.t > 80 ? S.t - 80 : 0, sq = 1 + Math.sin(W.t * .9) * j * .0022, im = art('van', 0); bigShadow(398, FLOOR + 5, 92, 9); c.save(); c.translate(398 + (j ? ((W.t & 2) - 1) * j / 40 : 0), FLOOR + 6); c.scale(2 - sq, sq); c.drawImage(im, -95, -110); c.restore(); if (!j && W.t % 26 === 0) steam(W.cam + 470, 40, 2); if (j) { c.globalAlpha = Math.min(.7, j / 150); c.drawImage(whiteOf(im), 303, FLOOR - 104); c.globalAlpha = 1; } }
      for (const l of S.lanes) { const k = l.t / l.warn, y = Math.round(FLOOR + l.z), x0 = l.two > 0 ? S.v.x - W.cam : 0, x1 = l.two < 0 ? S.v.x - W.cam : this.phase === 0 && S.van ? S.van.x - W.cam - 84 : VW - (this.phase === 2 ? 150 : 0), w = Math.max(0, x1 - x0); c.globalAlpha = .22 + .2 * ((l.t >> 3) & 1); c.fillStyle = '#ff8a2a'; c.fillRect(Math.round(x0), y - 6, Math.round(w), 12); c.globalAlpha = .9; c.fillStyle = '#ffe27a'; const q = Math.round(w * k); c.fillRect(Math.round(l.two > 0 ? x0 : x1 - q), y - 1, q, 2); c.globalAlpha = 1; }
    },
    drawFront() {
      if (S.say) { const e = S.b || S.van; if (e) bubble(e.x - W.cam - (S.b ? 150 : 60), 80, S.say.s, 4); }
      for (const q of S.jets) { const y = FLOOR + q.z, r = S.b.x - W.cam - 46, f = (W.t >> 2) & 1, im = art('compote', f), my = FLOOR + S.b.z - 78; for (let i = 0; i < 9; i++) { const k = i / 8, X = r - k * 26, Y = lerp(my, y - 20, k * k); c.fillStyle = i & 1 ? '#ff7a9a' : '#d83a5c'; ell(X, Y, 8, 8); c.fillStyle = '#ffd0dc'; c.fillRect(Math.round(X - 5), Math.round(Y - 5), 4, 3); } for (let X = r - 62; X > -50; X -= 38) { c.save(); c.translate(X + 24, Math.round(y - 20 + Math.sin(X * .05 + W.t * .5) * 2)); c.scale(-1.1, 2); c.drawImage(im, -24, -8); c.restore(); } if (W.t % 3 === 0) fx('drop', W.cam + ri(0, r), 24, q.z + 2, 14, { vy: 1 }); }
      if (S.act === 'fin') { const k = clamp((S.t - 140) / 40, 0, 1) * (S.buy ? clamp(1 - (S.bt - 30) / 30, 0, 1) : 1); if (k > 0 && S.s) { c.globalAlpha = .5 * k; c.fillStyle = '#10142c'; const x = Math.round(S.s.x - W.cam), hx = Math.round(W.heroes[0].x - W.cam); c.fillRect(-20, -20, hx - 34 + 20, 320); c.fillRect(x + 38, -20, 520 - x, 320); c.fillRect(hx - 34, -20, x + 72 - hx, 130); c.globalAlpha = 1; } }
    },
    keep: () => S && S.roar ? [[4, 36, 316, 74]] : S && S.T ? [[S.T.x - W.cam - 36, 0, 72, 226]] : [], shout,
    sprites: () => S ? S.fly.filter(f => !(f.wait > 0)).map(f => ({ x: f.x, y: f.y, z: f.z, draw(x, y) { const im = f.big ? bigBox(1) : boxImg(); c.save(); c.translate(x, y - im.height / 2); c.rotate(f.a); c.drawImage(im, -im.width / 2, -im.height / 2); c.restore(); } })) : [],
    hud() {
      if (S.roar) roar();
      if (S.plate && S.act === 'plate') return plate();
      if (S.T && S.T.ttl > 0) towTitle();
      if (this.phase === 1 && S.act !== 'morph' && !towAct()) { const s = 'ПОДПИСКА: ' + S.N, w = tr(s).length * 8 + 16, up = S.bump > 0 ? Math.round(Math.sin(S.bump / 14 * 3.14) * 4) : 0, x = 240 - w / 2; panel(Math.round(x - up), 5 - up, w + up * 2, 20 + up * 2, S.bump ? '#ffe27a' : '#fff4dc'); text(c, s, 240, 11, S.N > 6 ? '#d0263e' : '#2a1c30', { align: 'center' }); }
      if (this.phase === 2 && S.act !== 'fin' && S.act !== 'rise') { const cur = DISH[S.act], im = [art('soup', 0), art('cutlet', 0), art('compote', 0), boxImg()]; for (let i = 0; i < 4; i++) { const x = (W.heroes[1] ? 156 : 170) + i * 36, on = cur === i; c.fillStyle = on && (W.t >> 3) & 1 ? '#ffffff' : INK; c.fillRect(x - 1, 3, 34, 24); c.fillStyle = on ? ['#ffb060', '#d8a868', '#ff9ab0', '#a8e85c'][i] : '#4a4458'; c.fillRect(x, 4, 32, 22); c.globalAlpha = on ? 1 : .55; const q = im[i], k = i === 1 ? 1.5 : i === 3 ? 1 : i === 2 ? .6 : .7; c.drawImage(q, x + 16 - q.width * k / 2, 15 - q.height * k / 2, q.width * k, q.height * k); c.globalAlpha = 1; } }
      if (S.ask) { const a = hintKeys('{a}: купить один обед'), b = hintKeys('{b}: отказаться'), w = Math.max(a.length, b.length) * 8 + 28; panel(Math.round(240 - w / 2), 44, w, 38, (W.t >> 4) & 1 ? '#ffe27a' : '#fff4dc'); text(c, a, 240, 51, '#d0386a', { align: 'center' }); text(c, b, 240, 66, '#7a6450', { align: 'center' }); }
      if (S.buy && S.bt < 30) { const h = W.heroes[S.who], k = S.bt / 30; propAt('coin', lerp(h.x, S.s.x, k) - W.cam, FLOOR + 10 - Math.sin(k * 3.14) * 50, W.t >> 2); }
    },
  };
  // Коронная фраза крупно: слово «заимочка» жёлтым. n — сколько букв уже видно
  function phrase(s, X, y, max, n, dx = 0, dy = 0) {
    const ls = wrap(s, 21), sc = Math.min(3.4, ...ls.map(l => 3 * max / Type.width(c, l, 3))), h = Math.round(sc * 10); let from = 0;
    ls.forEach((l, i) => { const x0 = X - Type.width(c, l, sc) / 2, m = l.match(/заимочка|lunchkin|manduquita/i); for (let k = 0; k < l.length && from + k < n; k++) text(c, l[k], x0 + Type.width(c, l.slice(0, k), sc) + dx, y + i * h + Math.round(Math.sin(frame / 5 + k * .7) * 2) + dy, m && k >= m.index && k < m.index + m[0].length ? '#ffd84a' : '#ffffff', { scale: sc, line: INK }); from += l.length + 1; });
  }
  // В разговоре — на весь экран: Вадим протягивает коробку, из коробки пар и котлеты
  function shout(d, s) {
    const t = d.t || 0, n = Math.floor(d.n), q = n >= s.length ? 0 : 1, dx = Math.round(Math.sin(frame * 2.7) * q), dy = Math.round(Math.cos(frame * 3.1) * q), i = Math.min(1, t / 12), bx = 262, by = 186; c.fillStyle = '#2a6a34'; c.fillRect(0, 0, VW, VH);
    for (let k = 1; k < 16; k += 2) { const a = k / 16 * 6.283 + t * .01; c.fillStyle = '#4a9a48'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * 460, by + Math.sin(a) * 460); c.lineTo(bx + Math.cos(a + .39) * 460, by + Math.sin(a + .39) * 460); c.fill(); }
    c.fillStyle = '#ffe27a'; c.globalAlpha = .35 + Math.sin(t * .12) * .08; ell(bx, by, 74, 58); c.globalAlpha = 1;
    vad(22, 196 - (1 - i) ** 2 * 300, 318 + Math.round(Math.sin(t * .1) * 2), 1, { s: 3 });
    if (i === 1) for (let k = 0; k < 6; k++) { const u = (t * .014 + k / 6) % 1, X = bx + 30 + (k - 2.5) * 22 + Math.sin(t * .05 + k * 2) * 5, Y = by - 34 - u * 62; c.globalAlpha = Math.min(1, u * 5) * (k & 1 ? Math.min(1, (1 - u) * 4) : 1 - u); if (k & 1) pic(art('cutlet', 0), X, Y, 2); else { c.fillStyle = '#ffffff'; ell(X, Y, 6 + u * 6, 5 + u * 5); } } c.globalAlpha = 1;
    phrase(s, 240, 14, 440, n, dx, dy);
  }
  // В бою — над полем, пока гигантский ланчбокс встаёт на ноги
  function roar() { const t = 90 - S.roar; phrase('У МЕНЯ ДЛЯ ВАС ЗАИМОЧКА ЕСТЬ!', 162 - Math.max(0, 8 - t) * 40, 42, 300, 99, t < 14 ? Math.round(Math.sin(t * 2.7) * 3) : 0); }
  // Табличка имени на весь экран
  function plate() {
    const t = S.t, i = Math.min(1, t / 14), o = clamp((t - S.plate + 14) / 14, 0, 1), sh = Math.round((1 - i) * -480 + o * 480); c.save(); c.translate(sh, 0); c.fillStyle = '#e8842a'; c.fillRect(-480, 0, 1440, VH);
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283 + t * .006; if (k & 1) continue; c.fillStyle = '#fbab48'; c.beginPath(); c.moveTo(120, 170); c.lineTo(120 + Math.cos(a) * 520, 170 + Math.sin(a) * 520); c.lineTo(120 + Math.cos(a + .24) * 520, 170 + Math.sin(a + .24) * 520); c.fill(); } // лучи
    for (let k = 0; k < 9; k++) pic(boxImg(), ((k * 61 + t * 1.6) % 540) - 30, 232 + Math.round(Math.abs(Math.sin(t * .1 + k)) * -9), 1.5);
    for (let k = 0; k < 12; k++) { c.fillStyle = k & 1 ? '#fff4dc' : '#d0452e'; c.fillRect(k * 40, 0, 40, 18); ell(k * 40 + 20, 18, 19, 7); } // маркиза
    vad(t < 44 ? 23 : 22, 108 - (1 - Math.min(1, t / 26)) * 200, 246, 1, { s: 2.4, sy: 1 + Math.sin(t * .1) * .008 }); const z = Math.max(0, 1 - Math.max(0, t - 18) / 8);
    if (t > 18) { const nm = tr('ДЯДЯ ВАДИМ').split(' '); nm.forEach((s, k) => text(c, s, 330 + z * 260, 58 + k * 44, k ? '#ffe27a' : '#ffffff', { align: 'center', scale: 5, line: INK })); }
    if (t > 44) { const s = tr('ЗАИМОЧКА: ОБЕДЫ С ДУШОЙ'), j = s.indexOf(':') + 1, a = [s.slice(0, j - 1), s.slice(j).trim()]; c.fillStyle = INK; c.fillRect(216, 152, 232, 44); c.fillStyle = '#22623c'; c.fillRect(218, 154, 228, 40); text(c, a[0], 332, 159, '#fff3c8', { align: 'center', scale: 2 }); text(c, a[1], 332, 180, '#ffd84a', { align: 'center' }); }
    c.restore();
  }

  BossStage.vadim = {
    id: 'vadim', bg: 'market', noBg: true, music: 'e_market', bossMusic: 'b_vadim', len: 480, par: 170, arenas: [{ x: 0, boss: 'vadim' }], init() { S = null; warm(); },
    drawBack() { const s = S ? S.scroll : 0; if (typeof drawBg === 'function') drawBg('market', Math.round(W.cam + s), W.t, {}); else { c.fillStyle = '#98cce0'; c.fillRect(0, 0, VW, FLOOR); c.fillStyle = '#a89888'; c.fillRect(0, FLOOR, VW, 100); }
      if (S && Boss.vadim.phase === 2 && W.boss) { const k = S.act === 'rise' ? Math.min(1, S.t / 60) : S.act === 'fin' ? clamp(1 - S.t / 120, 0, 1) : 1; c.globalAlpha = .34 * k; c.fillStyle = '#c8301e'; c.fillRect(-20, -20, 520, 198); // закат и скатерть в клетку: стол накрыт
        const X = VW + 20 - 520 * k; c.globalAlpha = .5; c.fillStyle = '#f4ecdc'; c.fillRect(X, FLOOR + 1, 520, 70); c.fillStyle = '#4a7ab8'; c.globalAlpha = .3; for (let x = 0; x < 520; x += 32) if (x > X - 20) c.fillRect(x, FLOOR + 1, 16, 70); for (let z = 0; z < 70; z += 20) c.fillRect(X, FLOOR + 1 + z, 520, 10); c.globalAlpha = .8; c.fillStyle = '#ffffff'; c.fillRect(X, FLOOR, 520, 2); c.fillRect(X, FLOOR + 70, 520, 2); c.globalAlpha = 1; } },
    sprites() { const q = W.flags.vadWon; return q ? [{ x: q.bx, y: 0, z: 30, draw(x, y) { const im = art('lunchbox', 5); boxBody(im, x, y, .34, 1); } }, { x: q.x, y: 0, z: 44, draw(x, y) { vad((W.t >> 6) & 1 ? 23 : 22, x, y, -1); } }] : []; },
    intro: [['vadim', L0('Молодой человек! Вы обедали?|Young man! Have you had lunch?|¡Joven! ¿Ha comido?')], ['nik', L0('Обедал, спасибо.|I have, thank you.|Sí, gracias.')], ['vadim', ZAIM], ['nik', L0('Какая ещё заимочка?! Я в долг не беру!|What\'s a lunchkin?! Does it bite?!|¡¿Qué manduquita?! ¡¿Muerde?!')], ['vadim', L0('Заимочка — это обед! С котлетой!|A lunchkin is lunch! With a meatball!|¡La manduquita es comida! ¡Con albóndiga!')], ['nik', L0('Да обедал я! ОБЕДАЛ!|I\'ve had lunch! I HAVE!|¡Que ya he comido! ¡YA!')], ['vadim', L0('Не надо? Значит, два! Я вас уже оформил. На пять лет.|No? Then two! You\'re already signed up. For five years.|¿No? ¡Pues dos! Ya le he apuntado. Cinco años.')], ['nik', L0('ЧАВООООО УДУМАЛ!|YOU WHAAAAAT?!|¡¿PEEEEERO QUÉ DICES?!')]],
    outro: [['nik', L0('А вкусно, кстати.|It\'s good, actually.|Pues está rico.')], ['vadim', L0('Правда? Я сам не пробовал.|Really? I\'ve never tried it.|¿De verdad? Yo no lo he probado nunca.')], ['nik', ZAIM], ['vadim', 'Обедал, спасибо.'], ['nik', L0('Мне в бар нужен повар. Один.|I need a cook for my bar. One.|Necesito un cocinero para el bar. Uno.')], ['vadim', L0('Один? Значит, два!|One? Then two!|¿Uno? ¡Pues dos!')]],
  };
}
addTR(`КОМПЛИМЕНТ ОТ ЗАВЕДЕНИЯ!|ON THE HOUSE!|¡INVITA LA CASA!
Свеженькое, вчерашнее!|Nice and fresh! Yesterday's!|¡Fresquito, de ayer!
На диете? Два салата!|On a diet? Two salads!|¿A dieta? ¡Dos ensaladas!
Да? Нет? Записал «да»!|Yes? No? I'll put "yes"!|¿Sí? ¿No? ¡Apunto «sí»!
Громче! Суп шумит!|Louder! The soup's noisy!|¡Más alto! ¡La sopa hace ruido!
Догоняйте, остывает!|Hurry, it's cooling!|¡Corra, que se enfría!
Не голодны? Это пройдёт!|Not hungry? You'll get over it!|¿Sin hambre? ¡Eso se pasa!
Она на вас смотрит! Котлета!|She's looking at you! The meatball!|¡Le está mirando! ¡La albóndiga!
Бегаете? Значит, голодный!|Running? Must be hungry!|¿Corre? ¡Tiene hambre!
«Чаво» есть! С мясом и с капустой!|"Whaaaaat"? We have that! Beef or cabbage!|¿«Peeeeero»? ¡Hay! ¡De carne y de col!
Отписаться? Такой кнопки нет!|Unsubscribe? No such button!|¿Darse de baja? ¡No hay botón!
Первый день бесплатно! Был вчера!|First day free! It was yesterday!|¡El primer día es gratis! ¡Fue ayer!
Это вы ещё второе не видели!|You haven't seen the main course!|¡Si aún no ha visto el segundo!
«Нет» — это без хлеба?|"No" as in "no bread"?|¿«No» quiere decir sin pan?
«Хватит»? Хватит на всех!|"Enough"? There's enough for everyone!|¿«Basta»? ¡Hay pasta para todos!
Первое, второе и пути назад нет!|Soup, main and no way out!|¡Primero, segundo y sin salida!
Поешьте, потом добьёте!|Eat first, finish me later!|¡Coma y luego me remata!
Без супа никто не уйдёт!|Nobody leaves without soup!|¡Sin sopa no se va nadie!
За маму! За папу! За заимочку!|One for mum! One for dad! One for the lunchkin!|¡Por mamá! ¡Por papá! ¡Por la manduquita!
У МЕНЯ ДЛЯ ВАС ЗАИМОЧКА ЕСТЬ!|I'VE GOT A LUNCHKIN FOR YOU!|¡TENGO UNA MANDUQUITA PARA USTED!
Опять заимочка?!|Another lunchkin?!|¡¿Otra manduquita?!
Она ВЫРОСЛА?!|Has it GROWN?!|¡¿Ha CRECIDO?!
Кто не доел, тому добавка!|Leftovers? Second helping!|¿Sobró? ¡Pues repite!
ЕЩЁ ОДИН! ×|ONE MORE! ×|¡OTRO MÁS! ×
ВСУЧИЛИ!|SOLD TO YOU!|¡TE LO ENCAJÓ!
ВОЗВРАТ!|RETURNED!|¡DEVUELTO!
ОПТОМ!|WHOLESALE!|¡AL POR MAYOR!
НЕ ПРИСЛОНЯТЬСЯ!|DO NOT LEAN!|¡NO APOYARSE!
ОБРАТКА!|RIGHT BACK!|¡DE VUELTA!
Обеды! Почти горячие! Почти даром!|Lunches! Nearly hot! Nearly free!|¡Comida! ¡Casi caliente! ¡Casi gratis!
ШВЫРЯЙ КОРОБКИ В ФУРГОН!|HURL BOXES AT THE VAN!|¡CAJAS CONTRA EL FURGÓN!
Вы один? Тогда семейный набор!|On your own? Then the family pack!|¿Viene solo? ¡Pues pack familiar!
Стажёр! Клиент недоедает!|Trainee! The customer isn't eating!|¡Becario! ¡El cliente no come!
ЗАДНИЙ ХОД!|REVERSING!|¡MARCHA ATRÁS!
Заглохла! Переела, бедная!|Stalled! Poor thing, she overate!|¡Se caló! ¡Ha comido demasiado!
БЕЙ ФУРГОН!|HIT THE VAN!|¡DALE AL FURGÓN!
Конечная! Обеды дальше пешком!|Last stop! Lunches continue on foot!|¡Última parada! ¡La comida sigue a pie!
ВЫ ОФОРМИЛИ ПОДПИСКУ!|YOU ARE SUBSCRIBED!|¡YA ESTÁ SUSCRITO!
Музыка! Под неё лучше берут!|Music! Sells even better!|¡Música! ¡Así se vende más!
ВОЗВРАТ ТОВАРА! -1|REFUND! -1|¡DEVOLUCIÓN! -1
Как это «возврат»?!|What do you mean, "refund"?!|¿Cómo que «devolución»?
Распишитесь!|Sign here!|¡Firme aquí!
СЕМЕЙНЫЙ ТАРИФ!|FAMILY PLAN!|¡TARIFA FAMILIAR!
Стойте! Это же со скидкой!|Wait! It's on discount!|¡Espere! ¡Está de oferta!
ПРОБА СНЯТА!|TASTE-TESTED!|¡PROBADO!
Снимем пробу!|Let's have a taste!|¡Vamos a probar!
ТАРАН С ДОСТАВКОЙ!|DELIVERY RAM!|¡EMBESTIDA A DOMICILIO!
Посторонись, горячее!|Step aside, it's hot!|¡Paso, que quema!
Ох! Помялась упаковка...|Ow! Dented the packaging...|¡Ay! Se abolló el envase...
БЕЙ!|HIT!|¡DALE!
Не берёте? Значит, берёте!|Not buying? So you are!|¿No compra? ¡O sea, compra!
Ах так? Тогда КОМПЛЕКСНЫЙ!|Oh yeah? Then the FULL SET!|¿Ah, sí? ¡Pues MENÚ COMPLETO!
КОМПЛЕКСНЫЙ ОБЕД!|THE SET LUNCH!|¡MENÚ DEL DÍA!
САМ ЕШЬ!|EAT IT YOURSELF!|¡CÓMETELO TÚ!
В ОТВЕТКУ!|RETURN SERVE!|¡AL REMITENTE!
ЗАКРЫТО!|CLOSED!|¡CERRADO!
ПЕРВОЕ: СУП! ПРЫГАЙ!|FIRST: SOUP! JUMP!|PRIMERO: ¡SOPA! ¡SALTA!
КОТЛЕТЫ! ОТБИВАЙ!|CUTLETS! HIT THEM!|¡CROQUETAS! ¡DALES!
ТРЕТЬЕ: КИСЕЛЬ! С ЛИНИИ!|THIRD: JELLY! DODGE!|POSTRE: ¡JALEA! ¡QUITA!
Это вам с собой!|One to go for you!|¡Este para llevar!
ПАСТЬ ОТКРЫТА! БЕЙ!|MOUTH OPEN! HIT IT!|¡BOCA ABIERTA! ¡DALE!
Скажите «А-а-а»! Нет, это я скажу!|Say "Aaah"! No, I'll say it!|¡Diga «Aaa»! No, ¡lo digo yo!
АМ!|CHOMP!|¡ÑAM!
Что-что? Со сметаной?|Pardon? With sour cream?|¿Cómo? ¿Con nata agria?
Не расслышал! Завернуть?|Didn't catch that! Wrap it?|¡No le oí! ¿Se lo envuelvo?
«Нет, спасибо»? С гарниром?|"No, thanks"? With a side dish?|¿«No, gracias»? ¿Con guarnición?
Никто... не хочет... обедов с душой...|Nobody... wants... lunches with soul...|Nadie... quiere... almuerzos con alma...
-1 РУБЛЬ|-1 ROUBLE|-1 RUBLO
ПОКУПАТЕЛЬ! Живой!|A CUSTOMER! A live one!|¡UN CLIENTE! ¡Vivo!
ОДИН ОБЕД. С ДУШОЙ.|ONE LUNCH. WITH SOUL.|UN ALMUERZO. CON ALMA.
Сдача! И второй в подарок!|Your change! And one on the house!|¡Su cambio! ¡Y otro de regalo!
СЕМЕЙНЫЙ НАБОР|FAMILY PACK|PACK FAMILIAR
ВЫБИВАЙ КОРОБКИ СНИЗУ!|KNOCK OUT THE BOTTOM BOXES!|¡DALE A LAS CAJAS DE ABAJO!
Чем выше, тем горячее!|The higher, the hotter!|¡Cuanto más alto, más caliente!
С верхнего этажа — скидка!|Top floor discount!|¡Descuento en el último piso!
Не берёте? Спускаюсь сам!|Not buying? I'm coming down!|¿No compra? ¡Pues bajo yo!
РАСПРОДАНО!|SOLD OUT!|¡AGOTADO!
Весь набор разобрали!|The whole pack is gone!|¡Se han llevado todo el pack!
ОХ!|OOF!|¡UF!
ОЙ!|OOPS!|¡UY!
ДЯДЯ ВАДИМ|UNCLE VADIM|TÍO VADIM
ПОДПИСКА: |SUBSCRIPTION: |SUSCRIPCIÓN: 
{a}: купить один обед|{a}: buy one lunch|{a}: comprar un almuerzo
{b}: отказаться|{b}: refuse|{b}: negarse
ЗАИМОЧКА: ОБЕДЫ С ДУШОЙ|LUNCHKIN: LUNCHES WITH SOUL|MANDUQUITA: COMIDA CON ALMA`);
