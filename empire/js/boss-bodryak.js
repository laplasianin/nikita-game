// Босс 5: Эдуард Бодряк, король энергетиков в роботе-банке. Механика: ритм. Всё происходит по долям Sound.beat().
// Вместо здоровья БОДРОСТЬ: сбивается ударами; нажал удар рядом с долей (win) — «В ТАКТ!» и вдвое больше, мимо — две трети.
// Урок в начале (mode fight, S.les): босс не нападает, пока игрок трижды не нажмёт в такт или не пройдёт 28 долей. Показ один: клавиша над головой (drawKey), круг сжимается к ней на долю. Играть можно без звука.
// Фаза 1: лазеры по линиям (за два удара), колонки толкают волнами. Фаза 2: плитки шахматкой, Эдуард скачет сам и мечет банки.
// Фаза 3: то бешено ускоряется, то зевает. Добивание: колыбельная из 8 нот (нужно 5), с каждой гаснут окна города.
{
  const BX = 240, BZ = 3, LANES = [7, 21, 35, 49, 63], TW = 60, TH = 70 / 3;
  const D3 = (a, b, q) => [a, b, q][W.diff], win = () => D3(.3, .26, .21); // сколько доли прощаем
  const art = typeof Bodryak !== 'undefined' ? Bodryak : null, white = im => typeof whiteOf === 'function' ? whiteOf(im) : im;
  let S = { mode: 'off' }, B;
  { // быстрые версии темы и колыбельная (своя мелодия)
    const b = Sound.SONGS.b_bodryak || Sound.SONGS.boss2; Sound.SONGS.b_bodryak2 = { ...b, bpm: Math.round(b.bpm * 1.08) }; Sound.SONGS.b_bodryak3 = { ...b, bpm: Math.round(b.bpm * 1.16) };
    Sound.add('b_lullaby', { bpm: 84, style: 'arp', drums: ['................'], ch: 'C Am F G C Am F C', mel: ['E5.6 G5.2 E5.8', 'C5.6 E5.2 A4.8', 'F5.4 E5.4 D5.4 C5.4', 'D5.12 r.4', 'E5.6 G5.2 C6.8', 'A5.6 G5.2 E5.8', 'F5.4 D5.4 E5.4 D5.4', 'C5.16'] });
  }
  const LUL = [76, 79, 76, 72, 74, 77, 74, 72]; // ноты, которые играет герой
  const fpb = () => 3600 / Sound.bpm, off = b => { const f = b - Math.floor(b); return f > .5 ? f - 1 : f; };
  const say1 = (s, n = 110) => { S.talk = { s, n }; Sound.sfx.boing(); };
  const total = () => S.body.hp / S.body.max;

  // --- Урон: такт решает ---
  const judge = h => !!h && h.bOff !== undefined && Math.abs(h.bOff) <= win();
  function groove(ok, h, x, y, z) {
    W.fx = W.fx.filter(q => !q.beat); // на экране одно слово про такт: новое сменяет прежнее
    if (ok) { S.good++; S.streak++; S.pulse = 1; Sound.sfx.pick(Math.min(12, S.streak)); fx(S.streak > 3 ? 'В ТАКТ! ×' + S.streak : 'В ТАКТ!', x, y, z, 34, { beat: 1, txt: S.streak > 7 ? '#ff7ac0' : '#bcf02c' }); fx(drawBurst, x, y - 14, z - 1, 14); if (h && S.streak % 4 === 0) h.courage = Math.min(100, h.courage + 8); if (S.streak === 8) { banner('КАЧАЕТ!', 60, '#bcf02c'); Sound.sfx.cheer(); } }
    else { S.bad++; S.streak = 0; if (S.bad % 3 === 1) fx(late(h) ? 'ПОЗДНО' : 'РАНО', x, y, z, 34, { beat: 1, txt: '#ffb0a0' }); }
    if (!S.les) S.help = ok ? Math.max(0, S.help - 1) : Math.min(10, S.help + 1); // сбивается — большая клавиша возвращается
  }
  const late = h => !!h && h.bOff > 0;
  function drawBurst(x, y, k) { c.globalAlpha = 1 - k; c.fillStyle = '#bcf02c'; for (let i = 0; i < 10; i++) { const a = i * .628, r = 8 + k * 26; c.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 4, 4); } c.globalAlpha = 1; }
  function takeHit(h, e, man) {
    if (S.mode !== 'fight') return false; if (S.phase === 1 && !man) { if (h.type === 'melee') { Sound.sfx.clank(); S.emptyT = 50; if (S.empty++ % 6 === 0) say1('Я СНАРУЖИ!', 90); } return false; }
    const s = h.shot, src = h.src && h.src.team === 'h' ? h.src : hero(), ok = s && s.ok !== undefined ? s.ok : judge(src); h.dmg *= (ok ? 2 : .66) * (1 + Math.min(.75, W.falls * .15)); /* поблажка после поражений: кто не слышит ритм, тоже дойдёт */ h.stop = ok ? 3 : 1; if (s) { h.dmg *= 1.2; S.hurtT = 24; }
    if (S.tired) h.dmg *= 1.5; if (man && e.stun > 0) h.dmg *= 1.6; const x = man ? e.x : clamp(src ? src.x + src.face * 20 : BX, BX - 60, BX + 60); groove(ok, src, x, man ? 66 : 62, man ? e.z + 2 : 40); S.kick = ok ? 8 : 3; if (ok) { shake(3); S.hurtT = Math.max(S.hurtT, 12); }
    if (man) { if (e.stun <= 0 && !(e.fresh > 0)) e.sore = (e.sore || 0) + Math.max(8, Math.min(20, h.dmg)); if (e.sore > 60 && e.stun <= 0) { e.sore = 0; e.stun = 90; e.fresh = 420; e.aim = false; e.hop = 1; e.y = 0; e.vy = 0; Sound.sfx.boing(); sayUp(e, 'УКАЧАЛО...', 90); } } else fx('hit', x, 34, 50, 10, { big: ok });
  }

  // --- Опасности по долям ---
  // Зона, привязанная к доле: сработает ровно на fire, даже если были хитстопы
  function beatZone(o, fire) { const z = zone({ warn: 400, act: 6, kb: 1.6, up: 2.4, ...o }); z.fire = fire; z.b0 = S.b; sync(z); return z; }
  function sync(z) { if (z.t < z.warn && z.fire !== undefined) { const left = Math.round((z.fire - S.b) * fpb()); if (S.b > z.fire + 1) z.dead = true; else z.t = left > 0 ? z.warn - left - 1 : z.warn - 1; } }
  const prog = z => clamp((S.b - z.b0) / (z.fire - z.b0), 0, 1);
  function laser(i, fire) { beatZone({ x: 240, z: LANES[i], rx: 250, rz: 4, rect: true, dmg: 9, h: 22, laser: i, draw: drawLaser, onFire() { if (S.lz !== Math.floor(fire)) { S.lz = Math.floor(fire); Sound.sfx.fire(); shake(4); } } }, fire); }
  function drawLaser(z, x, y) {
    const k = prog(z); if (z.t >= z.warn) { const q = 1 - (z.t - z.warn) / z.act; c.globalAlpha = .35; c.fillStyle = '#ff48d0'; c.fillRect(0, y - 26, VW, 30); c.globalAlpha = 1; const im = art && art.laser; for (let i = 0; i < 31; i++) if (im) c.drawImage(im, i * 16 - (W.t * 7) % 16, Math.round(y - 12 - 7 * q), 16, Math.max(4, Math.round(14 * q))); else { c.fillStyle = '#ff70d8'; c.fillRect(i * 16, y - 14, 16, 8); } return; }
    const bl = Math.floor(S.b * 2) & 1; c.globalAlpha = .2 + .25 * k; c.fillStyle = '#ff2a9a'; c.fillRect(0, y - 6, VW, 12); c.globalAlpha = .85; c.fillStyle = bl ? '#ffffff' : '#ff70d8'; for (let q = (W.t * 2) % 16 - 16; q < VW; q += 16) c.fillRect(q, y - 1, 8, 2); const w = 240 * k; c.globalAlpha = .5; c.fillStyle = '#ff48d0'; c.fillRect(0, y - 6, w, 12); c.fillRect(VW - w, y - 6, w, 12); c.globalAlpha = 1; for (const sx of [0, VW - 10]) { c.fillStyle = INK; c.fillRect(sx, y - 18, 10, 14); c.fillStyle = bl ? '#ffffff' : '#ff48d0'; c.fillRect(sx + 2, y - 15, 6, 7); }
  }
  function lasers(n) { const free = ri(0, 4), L = [0, 1, 2, 3, 4].filter(i => i !== free).sort(() => rng() - .5).slice(0, n), hz = hero().z, me = LANES.reduce((b, z, i) => Math.abs(z - hz) < Math.abs(LANES[b] - hz) ? i : b, 0); if (me !== free && !L.includes(me)) L[0] = me; for (const i of L) laser(i, S.n + 2); }
  // Колонки по краям: качают два удара, потом толкают валом
  function pump(side, delay = 2) { S.pumps.push({ side, fire: S.n + delay }); }
  function stepPumps() { for (const p of S.pumps) if (S.b >= p.fire && !p.done) { p.done = true; Sound.sfx.stomp(); shake(4); const v = D3(2.6, 3, 3.5); wave({ x: p.side < 0 ? 34 : 446, vx: p.side < 0 ? v : -v, h: 18, dmg: 7, life: 190, draw: drawSound }); } S.pumps = S.pumps.filter(p => S.b < p.fire + 1); }
  function drawSound(w, x) { const d = Math.sign(w.vx); for (let j = 0; j < 3; j++) { c.globalAlpha = 1 - j * .3; c.fillStyle = ['#f4ffd8', '#bcf02c', '#54249a'][j]; for (let z = 0; z <= DEPTH; z += 4) { const u = (z - 35) / 35, h = 17 - j * 3 + ((w.t + z) & 4); c.fillRect(Math.round(x - d * (j * 9 + u * u * 16)) - 2, FLOOR + z - h, 5, h); } } c.globalAlpha = 1; }
  // Плитки: клетка (i + j) чётная или нечётная
  const tileOf = (x, z) => (clamp(Math.floor(x / TW), 0, 7) + clamp(Math.floor(z / TH), 0, 2)) & 1;
  function tiles(par, warn = 3) { S.tl = { par, b0: S.n, fire: S.n + warn, hit: false }; }
  function stepTiles() { const t = S.tl; if (!t) return; if (!t.hit && S.b >= t.fire) { t.hit = true; Sound.sfx.slam(); shake(4); } if (t.hit && S.b < t.fire + .3) for (const h of W.heroes) if (live(h) && h.y < 14 && tileOf(h.x, h.z) === t.par) hurt(h, { dmg: 7, dir: h.x < BX ? -1 : 1, kb: .8, up: 3.4, stop: 4, type: 'zone' }); if (S.b > t.fire + .5) S.tl = null; }
  function can(x, y, z, vx, vz, o = {}) { shot({ x, z, y, vx, vz, dmg: 5, stun: 14, r: 9, can: true, name: 'can', onReflect(s) { s.ok = judge(s.src); s.vz = 0; const m = S.man; if (m && !m.gone && S.phase === 1) { const n = Math.max(14, Math.abs(m.x - s.x) / 6); s.vx = (m.x - s.x) / n; s.vz = (m.z - s.z) / n; s.y = Math.max(s.y, m.y + 20); } }, draw: drawCan, ...o }); Sound.sfx.throw(); }
  function drawCan(s, x, y) { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate((s.t >> 2) * Math.PI / 4 * Math.sign(s.vx || 1)); c.fillStyle = INK; c.fillRect(-6, -9, 12, 18); c.fillStyle = s.back ? '#ffe870' : '#8ccc18'; c.fillRect(-5, -8, 10, 16); c.fillStyle = '#e6ff70'; c.fillRect(-4, -8, 2, 16); c.fillStyle = '#7e3cd0'; c.fillRect(-5, -2, 10, 5); c.fillStyle = '#ffffff'; c.fillRect(0, -1, 2, 3); c.fillStyle = '#cad2e2'; c.fillRect(-5, -8, 10, 2); c.restore(); }

  // --- Сам Эдуард: скачет по долям ---
  function mkMan() { return S.man = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, team: 'e', hp: 5000, w: 13, ht: 50, dz: 4, x: BX, z: 20, y: 40, vy: 3, air: true, f: 1, stun: 0, fresh: 0, hop: 1, step: stepMan, draw: drawMan, onHit(h, e) { return takeHit(h, e, true); }, onDead: () => false, onSolo(e) { e.stun = 130; e.fresh = 420; e.aim = false; e.hop = 1; S.body.hp = Math.max(1, S.body.hp - 26); S.hurtT = 40; }, st: 'fly' }); }
  function stepMan(e) {
    const d = 5000 - e.hp; if (d > 0) { S.body.hp = Math.max(1, S.body.hp - d); e.hp = 5000; } if (e.sore > 0) e.sore -= .06; if (e.stun > 0) e.stun--; else if (e.fresh > 0) e.fresh--; const h = hero(e.x, e.z); if (e.y <= 0) { e.vx = e.vz = 0; if (e.air) { e.air = false; puff(e.x, e.z, 0, 3); Sound.sfx.land(); } } e.x = clamp(e.x, 26, 454); if (!e.air && Math.abs(h.x - e.x) > 4) e.face = Math.sign(h.x - e.x); e.f = e.stun > 0 ? 3 : e.y > 0 ? 1 : e.aim ? 2 : 0;
  }
  const heard = new Map(), inTurn = a => { const i = (heard.has(a) ? heard.get(a) + 1 : 0) % a.length; heard.set(a, i); return a[i]; }; // по кругу, без повтора подряд
  const CRY0 = [L0('МОРГАТЬ БУДУ В ОТПУСКЕ!|I\'LL BLINK ON HOLIDAY!|¡PARPADEO EN VACACIONES!'), L0('КАКОЙ СЕЙЧАС МЕСЯЦ?!|WHAT MONTH IS IT?!|¿¡EN QUÉ MES ESTAMOS!?'), L0('ПОДУШКИ НЕТ! ЭТО МИФ!|PILLOWS ARE A MYTH!|¡LA ALMOHADA ES UN MITO!'), L0('Я СПАЛ! РАЗ!|I SLEPT! ONCE!|¡YO DORMÍ! ¡UNA VEZ!')];
  const CRY1 = [L0('ЕЩЁ БАНОЧКУ?|ANOTHER CAN?|¿OTRA LATITA?'), L0('Я ВИЖУ ВРЕМЯ! ОНО ЗЕЛЁНОЕ!|I CAN SEE TIME! IT\'S GREEN!|¡VEO EL TIEMPO! ¡ES VERDE!'), L0('НЕ МОРГАЙ!|DON\'T BLINK!|¡NO PARPADEES!'), L0('КТО ВЫКЛЮЧИЛ ВТОРНИК?!|WHO SWITCHED OFF TUESDAY?!|¿¡QUIÉN APAGÓ EL MARTES!?')], CRY2 = ['СТО ТЫСЯЧ ОВЕЦ! НИ В ОДНОМ ГЛАЗУ!', 'Я МОРГНУЛ?! ЧТО Я ПРОПУСТИЛ?!', 'ЕЩЁ БАНКУ! ДВЕ!'];
  function hopMan() { // раз в долю: прыжок, бросок банки или передышка
    const e = S.man; if (!e || e.stun > 0 || e.y > 0) return; const h = hero(e.x, e.z), k = e.hop++ % 8; // свой счёт: оглушение и хитстопы не съедают броски
    if (k === 3 || k === 7) { e.aim = true; if (rng() < .5) sayUp(e, inTurn(CRY1), 70); zoneLine(e, h); return; }
    if (k === 4 || k === 0) { if (!e.aim) return; e.aim = false; const T = 46; for (let i = 0; i < D3(1, 2, 3); i++) { const tz = clamp(h.z + (i ? (i & 1 ? 20 : -20) : 0), 4, 66); can(e.x + e.face * 14, 26, e.z, clamp((h.x - e.x) / T, -5, 5) || e.face * 3, (tz - e.z) / T); } return; }
    e.aim = false; if (k === 5) return; // отдышался: лучший момент подойти
    const T = fpb() * .8, ok = [[90, 0], [-90, 0], [60, 24], [-60, -24], [120, -20], [-120, 20]].map(([x, z]) => [clamp(h.x + x + ri(-14, 14), 34, 446), clamp(h.z + z, 8, 62)]), [tx, tz] = pick(ok); e.vx = clamp((tx - e.x) / T, -5.4, 5.4); e.vz = clamp((tz - e.z) / T, -2, 2); e.vy = GRAV * T / 2; e.y = .1; e.air = true; Sound.sfx.jump(); S.ghost.push({ x: e.x, z: e.z, face: e.face, t: 14 });
  }
  function zoneLine(e, h) { fx('!', e.x, 72, e.z + 2, 26, { txt: '#ff3a4a' }); const a = [e.x, e.z], b = [h.x, h.z]; fx(() => { c.globalAlpha = .7; c.fillStyle = '#bcf02c'; for (let i = 0; i < 12; i++) { const q = ((i + W.t * .15) % 12) / 12; c.fillRect(Math.round(lerp(a[0], b[0], q)) - 1, Math.round(FLOOR + lerp(a[1], b[1], q)) - 1, 4, 3); } c.globalAlpha = 1; }, 0, 0, 0, Math.round(fpb())); }
  function drawMan(e, x, y) { if (!art) { c.fillStyle = '#8ccc18'; c.fillRect(x - 12, y - 50, 24, 50); return; } const im = art.man(e.f), j = e.stun > 0 ? Math.round(Math.sin(W.t * .15) * 2) : e.y > 0 ? 0 : W.t & 2 ? 1 : 0; drawSpr(im, x + j, y, 21, 57, e.face, e.flash > 2); if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = W.t * .1 + i * 2.1; propAt('star', x + Math.cos(a) * 15, y - 60 + Math.sin(a) * 4, i); } }

  // --- Партитура: что происходит на каждой доле ---
  function onBeat(n) {
    S.n = n; S.pump = 1; if (S.mode !== 'fight') return; if (S.les) { if (++S.les.n > 28) endLesson(); return; } const q = S.q++;
    if (S.phase === 0) { const k = q % 16; if (q < 4) return; if (k === 0 || k === 8) lasers(D3(1, 2, 3)); else if (k === 4) pump(q & 16 ? 1 : -1); else if (k === 5 && W.diff) pump(q & 16 ? -1 : 1, 3); else if (k === 11 && q > 16) lasers(D3(1, 2, 3)); else if (k === 13 && q > 16) { pump(-1); if (W.diff === 2) pump(1); } if (k === 2 && rng() < .6) say1(inTurn(CRY0)); }
    else if (S.phase === 1) { hopMan(); const g = D3(8, 6, 5); if (q > 4 && q % g === 0) tiles((q / g) & 1, D3(4, 3, 3)); }
    else { // 12 долей бешенства, 8 долей зевоты
      const k = q % 20; if (k === 0) { S.tired = 0; say1(inTurn(CRY2)); banner('ФОРСАЖ!', 50, '#ff48d0'); }
      if (k < 12) { if (k % 4 === 1) lasers(D3(1, 2, 3)); if (k === 3 || k === 9) pump(rng() < .5 ? -1 : 1); if (k === 6 && W.diff) tiles(q & 1, 3); if (k === 9) for (const d of [-1, 1]) if (d < 0 || W.diff) fx('!', BX + d * 70, 90, 60, 30, { txt: '#ff3a4a' }); if (k === 11) { const h = hero(); for (const d of [-1, 1]) if (d < 0 || W.diff) can(BX + d * 70, 26, 20, clamp((h.x - BX - d * 70) / 50, -4, 4) || d, (h.z - 20) / 50); } }
      if (k === 12) { S.tired = 1; say1('УА-А-А-АХ...', 160); Sound.sfx.tape(); banner('ЗЕВАЕТ! БЕЙ!', 70, '#bcf02c'); } if (S.tired && k % 3 === 1) yawn();
    }
  }
  function endLesson() { const g = S.les.got; S.les = null; S.q = 0; S.help = 4; banner(g >= 3 ? 'ЕСТЬ РИТМ!' : 'ЛАДНО, БЕЙ КАК УМЕЕШЬ!', 80, '#bcf02c'); Sound.sfx.cheer(); say1('ДОБРОЕ ВЧЕРА!'); }
  // Нажатия урока считаются и мимо босса: учим такту, а не дистанции
  function lesson() { const L = S.les, o = off(S.b); if (L.cd > 0) L.cd--; if (L.n < 1) return; for (const p of pads) if (p.hit.a && !L.cd) { L.cd = 8; const h = W.heroes[p === pads[0] ? 0 : 1] || W.heroes[0]; if (Math.abs(o) <= win()) { L.got++; L.word = 'В ТАКТ!'; L.col = '#bcf02c'; Sound.sfx.pick(L.got * 3); fx(drawBurst, h.x, 60, h.z, 14); if (L.got >= 3) { L.n = Math.max(L.n, 27); } } else { L.word = o > 0 ? 'ПОЗДНО' : 'РАНО'; L.col = '#ffb0a0'; } L.wt = 40; } if (L.wt > 0) L.wt--; }
  function yawn() { for (let i = 0; i < 6; i++) fx(drawZ, BX - 10 + i * 4, 100, 60, 70 + i * 6, { vx: (i - 2.5) * .5, vy: .5, s: 1 + (i % 3) }); }
  function drawZ(x, y, k, f) { c.globalAlpha = 1 - k; text(c, 'Z', x + Math.sin(k * 9) * 4, y, '#c8e8ff', { scale: f.s, line: '#3a2070' }); c.globalAlpha = 1; }

  // --- Фазы ---
  const THR = [.66, .32, 0], SONG = ['b_bodryak', 'b_bodryak2', 'b_bodryak3'];
  function song(n) { Sound.play(n, true); S.song = n; S.n = -1; S.b = 0; }
  const clearHaz = () => { W.zones = []; W.waves = []; W.shots = W.shots.filter(s => s.team === 'h' && !s.can); S.pumps = []; S.tl = null; };
  function nextPhase() { clearHaz(); S.body.hp = Math.round(S.body.max * THR[S.phase]); S.mode = 'trans'; S.t = 0; S.tired = 0; S.hurtT = 60; S.body.inv = 999; hitstop(10); slowmo(24); shake(10); flash('#e6ff70', 10); Sound.sfx.stomp(); if (S.man) { S.man.gone = true; S.man = null; } item(S.phase || W.diff < 2 ? 'lunch' : 'pickle', S.phase ? 100 : 380, 46, 60).vy = 2; }
  function stepTrans() {
    const p = S.phase + 1; if (S.t === 36) { say1(p === 1 ? 'Я ВИЖУ ЗВУК! ТЫ ФАЛЬШИВИШЬ!' : 'ЭТО НЕ ЗЕВОК! ЭТО ВДОХ!'); } if (S.t > 40 && S.t < 80 && S.t % 5 === 0) shake(3);
    if (S.t === 80) { S.phase = B.phase = p; flash(p === 1 ? '#ff48d0' : '#7e3cd0', 14); Sound.sfx.fire(); banner(p === 1 ? 'ГИПЕРБОДРОСТЬ!' : 'ПОСЛЕДНЯЯ БАНКА!', 90, '#bcf02c'); song(SONG[p]); if (p === 1) mkMan(); }
    if (S.t > 120 && S.phase === B.phase && S.song === SONG[S.phase]) { S.mode = 'fight'; S.body.inv = 0; S.q = 0; }
  }
  // Колыбельная: доли вступления, потом 8 нот; промахи не страшны, просто ещё раз
  function lull(first) { clearHaz(); S.mode = 'lull'; S.t = 0; S.notes = LUL.map(() => 0); S.at = 0; S.ntry = first ? 0 : S.ntry + 1; S.tired = 1; S.lullN = 6; song('b_lullaby'); for (const h of W.heroes) if (live(h)) { h.st = 'script'; h.pose = 119; h.vx = h.vz = h.vy = 0; h.y = 0; h.hold = null; h.carry = null; h.inv = 0; } if (first) { hitstop(12); flash('#c8e8ff', 16); banner('КОЛЫБЕЛЬНАЯ', 100, '#c8e8ff'); say1('ТОЛЬКО НЕ КОЛЫБЕЛЬНУЮ!.. МАМ?', 170); } else banner('ПОЧТИ УСНУЛ. ЕЩЁ РАЗ!', 90, '#c8e8ff'); }
  function stepLull() {
    for (const h of W.heroes) if (live(h)) { h.st = 'script'; h.x = lerp(h.x, 240 + (h.n ? 40 : 0) - (coop ? 20 : 0), .08); h.z = lerp(h.z, 24, .08); h.face = 1; h.pose = S.strum > 0 ? 118 : 119; } if (S.strum > 0) S.strum--;
    const b = S.b - S.lullN; for (const p of pads) if (p.hit.a) { const i = Math.round(b); if (i >= 0 && i < 8 && !S.notes[i]) { if (Math.abs(b - i) <= .32) { S.notes[i] = 1; S.strum = 14; S.pulse = 1; const got = S.notes.filter(x => x === 1).length; S.sleepTo = Math.max(S.sleepTo, got / 9); Sound.guitar(LUL[i], .5); fx('♪', 240 + ri(-20, 20), 70, 60, 50, { txt: '#ffe870', vy: .4 }); fx(drawBurst, 240, 40, 47, 16); yawn(); } else S.strum = 6; } }
    while (b > S.at + .4 && S.at < 8) { if (!S.notes[S.at]) S.notes[S.at] = -1; S.at++; }
    if (b > 8.2) { const got = S.notes.filter(x => x === 1).length; if (got >= 5) sleepNow(); else lull(false); }
  }
  function sleepNow() { S.mode = 'sleep'; S.t = 0; S.sleepTo = 1; S.talk = null; Sound.sfx.charm(); for (const h of W.heroes) if (live(h)) h.pose = 0; }
  function stepSleep() { const t = S.t; if (t % 26 === 0) yawn(); if (t === 40) Sound.sfx.crystal(); if (t === 150) { Sound.sfx.charm(); for (const h of W.heroes) if (live(h)) h.pose = 120; for (let i = 0; i < 12; i++) item('coin', 60 + i * 32, 14 + (i * 23) % 50, 50 + i * 4).vy = 3; } if (t > 185) for (const i of W.items) if (i.name === 'coin') { const h = hero(i.x, i.z); i.x = lerp(i.x, h.x, .12); i.z = lerp(i.z, h.z, .12); } if (t > 260) { S.mode = 'done'; for (const e of W.ents) if (e.boss) e.gone = true; W.boss = null; } }

  // --- Босс ---
  B = Boss.bodryak = {
    name: 'БОДРОСТЬ ЭДУАРДА', col: '#9ce01c', phases: 3, phase: 0, hpK: () => S.body ? (S.mode === 'lull' || S.mode === 'sleep' ? 0 : total()) : 1, get hideBar() { return S.mode === 'intro' || S.mode === 'lull' || S.mode === 'sleep'; },
    // from — фаза, до которой уже дошли: после поражения без вступления, сразу в бой
    start(_, from = 0) {
      W.items = W.items.filter(i => i.name === 'coin'); const again = W.falls > 0 || from > 0; this.phase = from; for (const h of W.heroes) { h.draw = drawHero2; h.bOff = undefined; h.face = 1; if (!again) { h.st = 'script'; h.pose = 0; } }
      S = { mode: again ? 'fight' : 'intro', t: 0, phase: from, song: SONG[from], b: 0, n: -1, q: 0, hurtT: 0, kick: 0, pulse: 0, pump: 0, good: 0, bad: 0, streak: 0, tired: 0, empty: 0, pumps: [], tl: null, man: null, ghost: [], sleep: 0, sleepTo: 0, talk: null, lz: -9, notes: [], strum: 0, sync: true, help: 6, les: null };
      S.body = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, fixed: true, noShadow: true, team: 'e', hp: D3(800, 1100, 1250), w: 66, ht: 150, x: BX, z: 4, dz: 20, inv: again ? 0 : 999, step() {}, draw: drawRobot, onHit: (h, e) => takeHit(h, e, false), onDead(e) { e.hp = 1; return false; }, onSolo(e) { if (S.mode !== 'fight') return; if (S.phase !== 1) { e.hp = Math.max(1, e.hp - 34); e.flash = 6; } S.hurtT = 50; S.streak += 4; } });
      if (from) S.body.hp = Math.round(S.body.max * THR[from - 1]); if (from === 1) mkMan(); if (again) say1(L0('Я НЕ СПАЛ! Я ТЕБЯ ЖДАЛ!|I WASN\'T ASLEEP! I WAS WAITING!|¡NO DORMÍA! ¡TE ESPERABA!')); W.botTarget = botTarget;
    },
    step() {
      if (S.sync) { S.sync = false; if (S.phase) song(SONG[S.phase]); } // движок включает тему после start, поэтому быструю версию ставим здесь
      S.t++; const b = Sound.beat(); if (b < S.b - .5) S.n = Math.floor(b) - 1; S.b = b; const n = Math.floor(b); if (n > S.n) onBeat(n);
      if (S.hurtT > 0) S.hurtT--; if (S.kick > 0) S.kick -= .8; S.pulse *= .9; S.pump *= .88; if (S.talk && --S.talk.n <= 0) S.talk = null; S.sleep = near(S.sleep, S.sleepTo, .008); for (const g of S.ghost) g.t--; S.ghost = S.ghost.filter(g => g.t > 0);
      if (S.mode === 'intro') { const L = 250; if (S.t > 14 && pads.some(p => p.hit.a || p.hit.b || p.hit.ok)) S.t = Math.max(S.t, L - 6); if (art && S.t < 60 && S.t % 2) { const i = S.t >> 1; if (i < 24) art.robot(Math.floor(i / 8), i & 1, art.MOODS[(i >> 1) & 3]); } if (S.t === 100) { shake(12); Sound.sfx.stomp(); flash('#bcf02c', 12); } if (S.t >= L) { S.mode = 'fight'; S.q = 0; S.body.inv = 0; for (const h of W.heroes) if (h.st === 'script') { h.st = 'walk'; h.t = 0; } S.les = { n: 0, got: 0, cd: 0, wt: 0, word: '', col: '' }; } return; }
      if (S.mode === 'trans') return stepTrans(); if (S.mode === 'lull') return stepLull(); if (S.mode === 'sleep') return stepSleep(); if (S.mode === 'done') return;
      if (S.les) { lesson(); S.body.hp = Math.max(S.body.hp, S.body.max * .8); } for (const z of W.zones) sync(z); stepPumps(); stepTiles(); for (const s of W.shots) if (s.team === 'h' && s.ok === undefined) s.ok = judge(s.src);
      if (S.body.hp <= S.body.max * THR[S.phase] || S.body.hp <= 1) return S.phase === 2 ? lull(true) : nextPhase();
    },
    drawBack() {
      const b = Sound.beat(), f = b - Math.floor(b), hot = Math.abs(off(b)) <= win(), lul = S.mode === 'lull';
      if (S.mode === 'fight' || S.mode === 'trans') { c.globalAlpha = .1 * (1 - f); c.fillStyle = ['#bcf02c', '#ff48d0', '#7e3cd0'][S.phase]; c.fillRect(-9, FLOOR, 498, 100); c.globalAlpha = 1; }
      if (S.mode === 'fight' && (S.phase === 1 || S.tl)) drawTiles(f);
      if (S.mode === 'fight' || S.mode === 'trans') { // под героем метка доли, когда большая клавиша уже не нужна
        for (const h of W.heroes) if (live(h) && !bigKey()) ring(h.x, FLOOR + h.z, 13 + (1 - f) * 17, 2, hot ? '#ffffff' : '#bcf02c', .3 + f * .6); }
      if (S.mode !== 'intro' && S.mode !== 'sleep' && !lul && art) for (const s of [-1, 1]) { const p = S.pumps.find(q => q.side === s), k = p ? 1 + .16 * Math.abs(Math.sin(b * Math.PI * 2)) : 1 + .04 * (1 - f), im = art.speaker(p ? Math.floor(b * 4) & 1 : f < .3 ? 1 : 0), x = s < 0 ? 22 : 458; for (let j = 0; j < 2; j++) c.drawImage(im, Math.round(x - 21 * k), Math.round(FLOOR + 6 - j * 42 - 44 * k), Math.round(42 * k), Math.round(44 * k)); if (p) for (let i = 0; i < 4; i++) if ((Math.floor(b * 4) + 4 - i) % 4 === 0 || p.fire - b < .5) text(c, s < 0 ? '→' : '←', x - s * (34 + i * 20), FLOOR + 30, '#ff3a4a', { align: 'center', scale: 2, line: INK }); }
    },
    sprites() { return S.ghost.map(g => ({ x: g.x, z: g.z, y: 0, draw(x, y) { if (!art) return; c.globalAlpha = g.t / 28; drawSpr(art.man(1), x, y - 6, 21, 57, g.face); c.globalAlpha = 1; } })); },
    drawFront() { if (bigKey() && !(W.ban && W.ban.n > 0 && !S.les)) for (const h of W.heroes) if (live(h)) drawKey(h); if (S.talk && S.mode !== 'intro') bubble(S.phase === 1 && S.man ? S.man.x : BX + 96, 78, S.talk.s, 4); if (S.mode === 'lull') drawLull(); if (S.mode === 'sleep') { c.globalAlpha = .35 * clamp(S.t / 60, 0, 1); c.fillStyle = '#0c1030'; c.fillRect(-9, -9, 498, 290); c.globalAlpha = clamp((S.t - 30) / 40, 0, 1); text(c, 'ТШШШ...', 240, 196, '#c8e8ff', { align: 'center', scale: 4, line: '#1a1440', wave: S.t * .05 }); c.globalAlpha = 1; } if (S.mode === 'intro') drawIntro(); },
    hud() {
      if (S.mode === 'fight') { const b = Sound.beat(), hot = Math.abs(off(b)) <= win(); for (let i = 0; i < 4; i++) { const on = (Math.floor(b + win()) & 3) === i; c.fillStyle = INK; c.fillRect(366 + i * 13, 247, 11, 11); c.fillStyle = on ? hot ? '#ffffff' : '#bcf02c' : '#3a2a5a'; c.fillRect(367 + i * 13, 248, 9, 9); } if (S.streak > 2) text(c, '×' + S.streak, 422, 249, '#bcf02c', { shadow: INK }); }
      if (W.ban && W.ban.n > 0) return; let s = ''; if (S.mode === 'fight') { if (S.les) { drawLesson(); return; } if (S.phase === 0 && S.good < 5) s = 'В ТАКТ БЬЁШЬ СИЛЬНЕЕ'; else if (S.phase === 1 && S.q < 24) s = 'ЛОВИ ЭДУАРДА! БАНКИ ОТБИВАЙ: {a}'; } if (s) text(c, hintKeys(s), 240, 222, '#ffe870', { align: 'center', scale: 1.4, line: INK });
    },
  };
  const ring = (x, y, r, w, col, a) => { c.globalAlpha = clamp(a, 0, 1); c.fillStyle = col; const n = Math.max(20, Math.round(r * 1.1)); for (let i = 0; i < n; i++) { const q = i / n * 6.283; c.fillRect(Math.round(x + Math.cos(q) * r - w / 2), Math.round(y + Math.sin(q) * r * .32 - w / 2), w + 1, w); } c.globalAlpha = 1; };
  const bigKey = () => S.mode === 'fight' && !S.tired && (!!S.les || S.help > 2);
  // Клавиша над головой: круг сжимается к ней, на долю она вспыхивает и подпрыгивает
  function drawKey(h) {
    const b = Sound.beat(), f = b - Math.floor(b), hot = Math.abs(off(b)) <= win(), k = TOUCH ? '♪' : keyName('a', h.n), kz = k.length < 3 ? 2 : 1.5, hw = Math.max(11, Math.ceil(Type.width(c, k, kz) / 2) + 4), x = Math.round(clamp(h.x, 40, 440)), y = Math.round(Math.max(70, FLOOR + h.z - h.y - 78)), up = hot ? 3 : 0;
    c.save(); c.lineWidth = 5; c.strokeStyle = INK; const R = 17 + (1 - f) * 26; if (!hot) { c.globalAlpha = .35 + f * .65; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#bcf02c'; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = INK; c.fillRect(x - hw - 2 - up, y - 13 - up, hw * 2 + 4 + up * 2, 28 + up * 2); c.fillStyle = hot ? '#e6ff70' : '#5a4a7a'; c.fillRect(x - hw - up, y - 11 - up, hw * 2 + up * 2, 20 + up * 2); c.fillStyle = hot ? '#8cb81c' : '#3a2e58'; c.fillRect(x - hw - up, y + 9 + up, hw * 2 + up * 2, 4); c.restore(); text(c, k, x, y - (kz < 2 ? 6 : 9), hot ? '#1c1030' : '#c8b8e8', { align: 'center', scale: kz }); if (hot) text(c, 'ЖМИ!', x > 400 && hw > 11 ? x - hw - 48 : x + hw + 11, y - 7, '#ffffff', { scale: 1.6, line: INK });
  }
  function drawLesson() {
    const L = S.les, s = hintKeys('КРУГ СЖАЛСЯ — ЖМИ {a}'), w = Math.max(Type.width(c, tr('БЕЙ ПОД МУЗЫКУ'), 2), Type.width(c, s, 1.4)) + 30; c.fillStyle = INK; c.fillRect(240 - w / 2 - 2, 6, w + 4, 60); c.fillStyle = '#fff4dc'; c.fillRect(240 - w / 2, 8, w, 56); text(c, 'БЕЙ ПОД МУЗЫКУ', 240, 14, '#7a2ac0', { align: 'center', scale: 2 }); text(c, s, 240, 33, '#2a1c30', { align: 'center', scale: 1.4 });
    for (let i = 0; i < 3; i++) { c.fillStyle = INK; c.fillRect(215 + i * 18, 49, 13, 12); c.fillStyle = i < L.got ? '#6ac84a' : '#d8ccb8'; c.fillRect(216 + i * 18, 50, 11, 10); } if (L.wt > 0) { const h = W.heroes[0]; text(c, L.word, clamp(h.x, 60, 420), FLOOR + h.z + 8, L.col, { align: 'center', scale: 1.8, line: INK }); }
  }
  function drawTiles(f) {
    const t = S.tl, k = t ? clamp((S.b - t.b0) / (t.fire - t.b0), 0, 1) : 0; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const p = (i + j) & 1, x = i * TW, y = Math.round(FLOOR + j * TH), h = Math.round(FLOOR + (j + 1) * TH) - y; let col = p ? '#5a2a9a' : '#2a4a8a', a = .22 + .14 * (1 - f);
      if (t) { if (p === t.par) { if (t.hit) { col = '#ffffff'; a = .85; } else { col = '#ff2a5a'; a = .22 + .5 * k * (.6 + .4 * Math.cos(f * 6.28)); } } else { col = '#3ae07a'; a = .3 + .12 * (1 - f); } } c.globalAlpha = a; c.fillStyle = col; c.fillRect(x + 1, y + 1, TW - 2, h - 2); c.globalAlpha = Math.min(1, a + .3); c.fillRect(x + 1, y + 1, TW - 2, 1); c.fillRect(x + 1, y + 1, 1, h - 2);
      if (t && p === t.par) { if (t.hit) { c.globalAlpha = .8; c.fillStyle = '#ff48d0'; for (let q = 0; q < 4; q++) c.fillRect(x + 6 + q * 14, y - 12 + ((W.t * 5 + q * 7) % 12), 3, 14); } else { c.globalAlpha = .5 + .5 * k; c.fillStyle = '#ffd0d8'; for (let q = -3; q <= 3; q++) { c.fillRect(x + 29 + q * 2, y + (h >> 1) + q, 3, 1); c.fillRect(x + 29 - q * 2, y + (h >> 1) + q, 3, 1); } } } } c.globalAlpha = 1;
  }
  function drawRobot(e) {
    const b = Sound.beat(), f = b - Math.floor(b), sl = S.mode === 'sleep' || S.mode === 'done', lul = S.mode === 'lull', tired = S.tired || lul, rise = S.mode === 'intro' ? Math.max(0, 1 - S.t / 100) * 190 : 0;
    if (!art) { c.fillStyle = '#8ccc18'; c.fillRect(BX - 40, 40, 80, 140); return; } const md = sl ? 'sleep' : S.hurtT > 0 && !tired ? 'hurt' : S.pumps.length ? 'hit' : 'idle', fr2 = tired || sl ? (W.t >> 5) & 1 : Math.floor(b * (S.phase ? 2 : 1)) & 1, sp = tired || sl ? 2 : S.mode === 'fight' && S.phase === 2 ? 1 : S.phase; const im = art.robot(sp, fr2, md);
    const sq = sl || tired ? Math.sin(W.t * .04) * .012 : (1 - f) * .035, x = BX + Math.round(S.kick > 0 ? Math.sin(W.t * 2.2) * S.kick * .4 : 0), y = FLOOR + BZ; c.globalAlpha = .45; c.fillStyle = INK; ell(BX, y, 74, 7); c.globalAlpha = 1; c.save(); if (rise) { c.beginPath(); c.rect(-9, -9, 498, y + 9); c.clip(); } c.translate(x, y + Math.round(rise)); c.rotate(sl ? .02 * Math.sin(W.t * .03) : 0); c.scale(1 + sq, 1 - sq); c.drawImage(im, -98, -177); if (e.flash > 1) { c.globalAlpha = .4; c.drawImage(white(im), -98, -177); c.globalAlpha = 1; }
    const P = art.points(sp, fr2, md), q = art.screen; if (lul) { const h = Math.round(32 * clamp(.25 + S.sleepTo * 1.1, 0, 1)); c.drawImage(art.eyelid, 0, 32 - h, 59, h, q.x - 98, q.y + P.dy - 177, 59, h); }
    if (S.phase === 1 && S.mode === 'fight') { c.fillStyle = '#0c0a18'; c.fillRect(q.x - 96, q.y + P.dy - 175, 54, 28); if (S.emptyT > 0) S.emptyT--; text(c, 'ПУСТО', q.x - 69, q.y + P.dy - 165, S.emptyT > 0 ? '#ffffff' : (W.t >> 4) & 1 ? '#ff48d0' : '#7a2a6a', { align: 'center' }); } c.restore();
  }
  // Колыбельная: дорожка нот, круг-мишень; нота доезжает до круга ровно на доле
  function drawLull() {
    const b = S.b - S.lullN, y = 222, x0 = 96; c.globalAlpha = .82; c.fillStyle = '#141038'; c.fillRect(-9, y - 18, 498, 64); c.globalAlpha = 1; c.fillStyle = '#4a68c8'; c.fillRect(-9, y - 20, 498, 2); c.fillRect(-9, y + 19, 498, 2); c.fillStyle = '#2c3a80'; for (let i = -2; i <= 2; i++) c.fillRect(-9, y + i * 7, 498, 1);
    const hot = b > -.4 && b < 7.4 && Math.abs(off(b)) < .32; for (const [r, col] of [[17 + S.pulse * 6, hot ? '#ffe870' : '#c8e8ff'], [13 + S.pulse * 4, '#141038']]) { c.fillStyle = col; ell(x0, y, r, r); } text(c, keyName('a').length < 3 ? keyName('a') : '♪', x0, y - 4, hot ? '#ffe870' : '#c8e8ff', { align: 'center' });
    S.notes.forEach((q, i) => { const x = x0 + (i - b) * 58, ny = y + [0, -7, 0, 7, 3, -4, 3, 7][i]; if (x > 500 || x < -20 || q === 1) return; c.globalAlpha = q < 0 ? .35 : 1; c.fillStyle = INK; ell(x, ny, 11, 11); c.fillStyle = q < 0 ? '#5a5a7a' : '#ffe870'; ell(x, ny, 9, 9); text(c, '♪', x, ny - 4, INK, { align: 'center' }); c.globalAlpha = 1; });
    S.notes.forEach((q, i) => { c.fillStyle = INK; c.fillRect(184 + i * 14, y + 26, 11, 11); c.fillStyle = q === 1 ? '#ffe870' : q < 0 ? '#5a5a7a' : '#2c3a80'; c.fillRect(185 + i * 14, y + 27, 9, 9); }); if (b < -.5) { const s = hintKeys('НОТА В КРУГЕ: ЖМИ {a}'), w = s.length * 8 + 16; c.fillStyle = '#141038'; c.fillRect(240 - w / 2, y - 37, w, 16); text(c, s, 240, y - 33, '#ffe870', { align: 'center' }); } text(c, 'ХВАТИТ ПЯТИ', 304, y + 28, '#c8e8ff');
  }
  function drawIntro() {
    const t = S.t, b = Sound.beat(), f = b - Math.floor(b); if (t < 100) { drawShade(.62); c.globalAlpha = .18; for (const [x, d] of [[60, 1], [420, -1]]) { c.fillStyle = d > 0 ? '#bcf02c' : '#ff48d0'; const a = Math.sin(t * .05 * d) * 60; for (let y = 0; y < 180; y += 3) c.fillRect(Math.round(lerp(x, 240 + a, y / 180) - 4 - y * .16), y, Math.round(8 + y * .32), 3); } c.globalAlpha = 1; if (art && t < 34) { const k = t / 34; drawSpr(art.man(1), lerp(300, 240, k), FLOOR + 14 - Math.sin(k * 2.6) * 150, 21, 57, -1); } if (t > 30) text(c, 'НЕ СПАТЬ! НЕ СПАТЬ!', 240, 214, f < .5 ? '#ffffff' : '#ff48d0', { align: 'center', scale: 2, line: INK }); return; }
    const o = clamp((t - 236) / 14, 0, 1), y = Math.round(84 - o * 220); c.fillStyle = INK; c.fillRect(-9, y - 5, 498, 104); c.fillStyle = '#54249a'; c.fillRect(-9, y, 498, 94); for (let i = 0; i < 26; i++) { const h = 10 + Math.round(Math.abs(Math.sin(i * 1.7 + Math.floor(b * 2))) * 40 * (1 - f * .6)); c.fillStyle = i & 1 ? '#6a34b8' : '#7e3cd0'; c.fillRect(i * 19 - 4, y + 94 - h, 15, h); } c.fillStyle = '#bcf02c'; c.fillRect(-9, y, 498, 4); c.fillRect(-9, y + 90, 498, 4);
    text(c, 'ЭДУАРД', 240, y + 11, '#ffffff', { align: 'center', scale: 2, line: INK }); const s = tr('БОДРЯК'), n = Math.min(s.length, Math.floor((t - 100) / 9)), sz = s.length > 6 ? 6 : 7, X = 240 - s.length * 4 * sz; for (let i = 0; i <= n && i < s.length; i++) { const k = clamp((t - 100 - i * 9) / 7, 0, 1), z = sz + Math.round((1 - k) * 6), up = f < .25 && i === (Math.floor(b) % s.length) ? 4 : 0; text(c, s[i], X + i * 8 * sz + (sz - z) * 4, y + 32 + (sz - z) * 4 - up, i & 1 ? '#e6ff70' : '#bcf02c', { scale: z, line: INK }); }
    if (t > 170) { c.fillStyle = INK; c.fillRect(-9, y + 99, 498, 16); text(c, 'КОРОЛЬ ЭНЕРГЕТИКОВ. ТРЕТИЙ ГОД НЕ СПИТ', 240, y + 103, '#ffe870', { align: 'center' }); }
  }

  // Подсказки боту: сойти с линии лазера и с красных плиток, найти Эдуарда, сыграть колыбельную
  function botTarget(h) {
    const at = (x, z, w = 10, st = 'walk') => ({ x, z, w, st }); if (S.mode === 'lull') { const b = S.b - S.lullN, i = Math.round(b); if (i >= 0 && i < 8 && !S.notes[i] && Math.abs(b - i) < .06 && i !== 6) pads[h.n].hit.a = 1; return at(h.x, h.z, 0, 'down'); } if (S.mode === 'intro' || S.mode === 'sleep') return at(h.x, h.z, 0, 'down');
    const L = W.zones.filter(z => z.laser !== undefined && z.fire - S.b < 1.4); if (L.some(z => Math.abs(z.z - h.z) < 10)) { const ok = LANES.filter((_, i) => !L.some(z => z.laser === i)).sort((a, b) => Math.abs(a - h.z) - Math.abs(b - h.z)); if (ok.length) return at(h.x, ok[0], 0, 'down'); }
    const t = S.tl; if (t && tileOf(h.x, h.z) === t.par && S.b > t.fire - 1.6) { const i = clamp(Math.floor(h.x / TW), 0, 7), cx = i * TW + 30, d = h.x < cx && i > 0 || i === 7 ? -1 : 1; return at(cx + d * TW, (Math.floor(clamp(h.z, 0, 69) / TH) + .5) * TH, -30, 'down'); }
    if (S.phase === 1 && S.man) return S.man; return at(clamp(h.x + (h.x < BX ? 24 : -24), BX - 50, BX + 50), Math.min(h.z, 24));
  }

  BossStage.bodryak = {
    id: 'bodryak', bg: 'club', music: 'e_city', bossMusic: 'b_bodryak', len: 480, par: 180, arenas: [{ x: 0, boss: 'bodryak' }], bgOpt: () => ({ beat: Sound.beat(), sleep: S.sleep || 0 }), init() { S = { mode: 'off', sleep: 0 }; },
    // Запоминаем, насколько нажатие удара отстоит от доли. Нажатие во время хитстопа видно по полному буферу
    heroStep(h, H, K) { if (h.hp <= 0) { fallStep(h); return true; } if (K.a || h.buf > 9) h.bOff = off(W.beatOf[h.n] === undefined ? Sound.beat() : W.beatOf[h.n]); },
    drawBack() { if (W.boss || !art) return; if (S.mode === 'off') { const f = Sound.beat() % 1; for (const x of [22, 458]) for (let j = 0; j < 2; j++) c.drawImage(art.speaker(f < .3 ? 1 : 0), x - 21, FLOOR - 38 - j * 42); shadowAt(300, 14, 16); drawSpr(art.man(f < .5 ? 2 : 0), 300, FLOOR + 14 - (f < .3 ? 2 : 0), 21, 57, -1); return; } if (S.mode === 'done') c.drawImage(art.robot(2, (W.t >> 5) & 1, 'sleep'), BX - 98, FLOOR + BZ - 177); },
    intro: [['bod', L0('КТО ЗДЕСЬ СПИТ?!|WHO\'S SLEEPING HERE?!|¿¡QUIÉN DUERME AQUÍ!?')], ['nik', L0('Никто! Из-за вас!|Nobody! Because of you!|¡Nadie! ¡Por su culpa!')], ['bod', L0('СПАСИБО! Я сам третий год не сплю! Глаз почти не дёргается!|THANK YOU! Three years awake! My eye hardly twitches!|¡GRACIAS! ¡Tres años sin dormir! ¡El ojo casi no me tiembla!')], ['nik', L0('Дёргается. На слабую долю.|It twitches. On the off-beat.|Tiembla. A contratiempo.')], ['ilia', L0('Эдуард, а вы когда в Барселону?|Eduard, when are you coming to Barcelona?|Eduard, ¿y usted cuándo viene a Barcelona?')], ['bod', L0('А Я ГДЕ?!|WHERE AM I?!|¿¡Y DÓNDE ESTOY!?')]],
    outro: [['bod', L0('Мам... ещё пять минуточек...|Mum... five more minutes...|Mamá... cinco minutitos más...')], ['nik', L0('Эдуард, вы спали. Четыре минуты.|Eduard, you slept. Four minutes.|Eduard, ha dormido. Cuatro minutos.')], ['bod', L0('То-то я такой свежий! А в ваш бар меня с рюкзаком не пустили.|No wonder I feel so fresh! By the way, your bar wouldn\'t let me in with a backpack.|¡Con razón estoy tan fresco! Por cierto, en su bar no me dejaron entrar con mochila.')], ['nik', L0('Какой бар? Я ещё не открыл!|What bar? I haven\'t opened it yet!|¿Qué bar? ¡Si aún no lo he abierto!')], ['bod', L0('Так вы сами и не пустили. Вы ещё в брюках были.|You stopped me yourself. You were wearing trousers.|Si no me dejó usted mismo. Llevaba pantalones.')], ['nik', L0('Я?! В БРЮКАХ?!|ME?! IN TROUSERS?!|¿¡YO!? ¿¡CON PANTALONES!?')]],
  };
  PORTRAIT.bod = (x, y, t) => { if (!art) return; const f = W.stage && W.stage.id === 'bodryak' && S.mode !== 'done' && (t >> 4) & 1 ? 2 : 0; c.drawImage(art.man(f), f ? 13 : 6, f ? 2 : 0, 30, 30, x - 4, y, 56, 56); };
}
addTR(`БОДРОСТЬ ЭДУАРДА|EDUARD'S PEP|ENERGÍA DE EDUARD
ЭДУАРД|EDUARD|EDUARD
БОДРЯК|BODRYAK|BODRYAK
КОРОЛЬ ЭНЕРГЕТИКОВ. ТРЕТИЙ ГОД НЕ СПИТ|ENERGY DRINK KING. AWAKE FOR THREE YEARS|REY DE LAS ENERGÉTICAS. TRES AÑOS SIN DORMIR
НЕ СПАТЬ! НЕ СПАТЬ!|STAY AWAKE! AWAKE!|¡NADA DE DORMIR!
В ТАКТ!|ON BEAT!|¡A RITMO!
РАНО|TOO SOON|PRONTO
ПОЗДНО|TOO LATE|TARDE
ЖМИ!|NOW!|¡YA!
БЕЙ ПОД МУЗЫКУ|HIT TO THE MUSIC|PEGA CON LA MÚSICA
КРУГ СЖАЛСЯ — ЖМИ {a}|CIRCLE CLOSES — PRESS {a}|SE CIERRA EL CÍRCULO — PULSA {a}
ЕСТЬ РИТМ!|YOU GOT RHYTHM!|¡TIENES RITMO!
ЛАДНО, БЕЙ КАК УМЕЕШЬ!|FINE, HIT YOUR OWN WAY!|¡VALE, PEGA COMO SEPAS!
КАЧАЕТ!|GROOVY!|¡QUÉ RITMO!
Я СНАРУЖИ!|I'M OUT HERE!|¡ESTOY AQUÍ FUERA!
ПУСТО|EMPTY|VACÍO
УКАЧАЛО...|SO DROWSY...|QUÉ SUEÑITO...
ДОБРОЕ ВЧЕРА!|GOOD YESTERDAY!|¡BUENOS AYERES!
КАКОЙ СЕЙЧАС МЕСЯЦ?!|WHAT MONTH IS IT?!|¿¡EN QUÉ MES ESTAMOS!?
ЕЩЁ БАНОЧКУ?|ANOTHER CAN?|¿OTRA LATITA?
НЕ МОРГАЙ!|DON'T BLINK!|¡NO PARPADEES!
БОДРЕЕ! ЕЩЁ БОДРЕЕ!|PERKIER! EVEN PERKIER!|¡MÁS ENERGÍA! ¡MÁS!
СТО ТЫСЯЧ ОВЕЦ! НИ В ОДНОМ ГЛАЗУ!|100,000 SHEEP! STILL AWAKE!|¡CIEN MIL OVEJAS! ¡Y NADA!
Я МОРГНУЛ?! ЧТО Я ПРОПУСТИЛ?!|DID I BLINK?! WHAT DID I MISS?!|¿¡PARPADEÉ!? ¿¡QUÉ ME PERDÍ!?
ЕЩЁ БАНКУ! ДВЕ!|ONE MORE CAN! TWO!|¡OTRA LATA! ¡DOS!
ФОРСАЖ!|OVERDRIVE!|¡A TOPE!
УА-А-А-АХ...|YA-A-A-AWN...|UA-A-A-AH...
ЗЕВАЕТ! БЕЙ!|HE'S YAWNING! HIT!|¡BOSTEZA! ¡DALE!
Я ВИЖУ ЗВУК! ТЫ ФАЛЬШИВИШЬ!|I CAN SEE SOUND! YOU'RE OFF KEY!|¡VEO EL SONIDO! ¡DESAFINAS!
ЭТО НЕ ЗЕВОК! ЭТО ВДОХ!|NOT A YAWN! A BIG BREATH!|¡NO BOSTEZO! ¡RESPIRO!
ГИПЕРБОДРОСТЬ!|HYPER PEP!|¡HIPERENERGÍA!
ПОСЛЕДНЯЯ БАНКА!|THE LAST CAN!|¡LA ÚLTIMA LATA!
КОЛЫБЕЛЬНАЯ|LULLABY|CANCIÓN DE CUNA
ТОЛЬКО НЕ КОЛЫБЕЛЬНУЮ!.. МАМ?|NOT THE LULLABY!.. MUM?|¡LA NANA NO!.. ¿MAMÁ?
ПОЧТИ УСНУЛ. ЕЩЁ РАЗ!|NEARLY ASLEEP. AGAIN!|CASI DORMIDO. ¡OTRA VEZ!
ТШШШ...|SHHH...|SHHH...
В ТАКТ БЬЁШЬ СИЛЬНЕЕ|ON BEAT HITS HARDER|A RITMO PEGAS MÁS
ЛОВИ ЭДУАРДА! БАНКИ ОТБИВАЙ: {a}|CATCH EDUARD! BAT THE CANS BACK: {a}|¡ATRAPA A EDUARD! DEVUELVE LATAS: {a}
НОТА В КРУГЕ: ЖМИ {a}|NOTE IN THE CIRCLE: PRESS {a}|NOTA EN EL CÍRCULO: PULSA {a}
ХВАТИТ ПЯТИ|FIVE WILL DO|BASTAN CINCO`);
