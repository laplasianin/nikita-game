// Друзья в бою: Кирюшка и Иван дерутся рядом с Никитой весь уровень.
//   Allies.keep(['kir', 'ivan'], { side: { kir: -1 } }) — звать каждый кадр из step уровня и один раз из init. Кого нет в списке, уходит за край (side: в какую
//     сторону уйти или откуда вернуться); кто появился в списке, прибегает. После поражения бойцы заводятся заново сами.
//   Allies.say(id, 'фраза', кадры) — облачко над другом. Allies.get(id) — боец или null. Allies.look(face, { ivan: кадры }) — друзья засмотрелись. a.hat — кепка на Иване.
// Правила: в W.heroes их нет; здоровья не теряют (пять ударов — и друг садится на диван, подойди — встанет); бьют без src, поэтому комбо и кураж не растут;
//   с одного врага снимают не больше CAP его здоровья и никогда не добивают. Брошенного в них врага отбивают (Кирюшка) или кутают в шарф (Иван).
//   Соло рядом с обоими — «Сила Мурома»: сильнее и дольше.
// Счётчики W.al: dealt — урон друзей, pass — передачи, trio — тройные соло, rests — сколько раз садились.
const Allies = (() => {
  const CAP = .24, TIRED = 5, CNT = ['Раз!', 'Два!', 'Три! Норма!', 'Сверх нормы!'];
  const D = {
    kir: { dx: -54, dz: -17, cd: 62, dmg: 6, catch: CNT, rest: [L0('Отдых между подходами.|Rest between sets.|Descanso entre series.'), L0('Сижу. Это статика.|Sitting. It\'s an isometric.|Sentado. Es isométrico.'), L0('Диван тоже тренажёр.|A sofa is gym equipment too.|El sofá también es una máquina.')], up: [L0('Второй подход!|Second set!|¡Segunda serie!'), L0('Отдохнул. Осуждаю.|I rested. I disapprove.|He descansado. Me parece mal.')], ten: [L0('Десять. Засчитано.|Ten. Counted.|Diez. Vale.'), L0('Десять! Красивых три.|Ten! Three were pretty.|¡Diez! Bonitos, tres.'), L0('Десять. Спина круглая. Заново.|Ten. Bad posture. Start over.|Diez. Espalda torcida. Repite.')], down: [L0('Раз уж лёг, отжимайся!|While you\'re down: push-ups!|Ya que estás ahí, ¡flexiones!'), L0('Лежишь? Запишу как планку.|Lying down? I\'ll log it as a plank.|¿Tumbado? Lo apunto como plancha.'), L0('Ты упал. Засчитано.|You fell. I\'m counting that.|Te has caído. Te lo cuento.'), L0('Упал, отжался… Нет, только упал.|Down, up... No. Just down.|Abajo, arriba... No. Solo abajo.'), L0('Ниже! Грудью до пола!|Lower! Chest to the floor!|¡Más abajo! ¡Pecho al suelo!')] },
    ivan: { dx: 60, dz: -21, cd: 78, dmg: 6, catch: [L0('Это мне? Размер мой?|For me? Is it my size?|¿Para mí? ¿Es de mi talla?'), L0('Он замёрз. Укрою.|He\'s cold. I\'ll wrap him up.|Tiene frío. Lo tapo.'), L0('Тёплый. Можно оставить?|He\'s warm. Can we keep him?|Está calentito. ¿Me lo quedo?')], rest: [L0('Я постою. Нет, посижу.|I\'ll stand. No, I\'ll sit.|Me quedo de pie. No, sentado.'), L0('Тут не дует. Остаюсь.|No draught here. I\'m staying.|Aquí no hay corriente. Me quedo.')], up: [L0('Уже всё? Жаль.|Is it over? Pity.|¿Ya está? Qué pena.'), L0('Встал. Дует. Зря встал.|I\'m up. Draughty. Big mistake.|Ya estoy de pie. Hay corriente. Error.')], ten: [L0('Можно не махать? Дует.|Could you stop swinging? It\'s draughty.|¿Puedes no agitar tanto? Hace aire.'), L0('Красиво. Или больно?|Pretty. Or painful?|Bonito. ¿O duele?')], down: [L0('Вставай. Или лежи. Там не дует.|Get up. Or stay. No draught there.|Levanta. O no. Ahí no hay corriente.'), L0('По полу тянет. Подними ноги.|Cold floor. Lift your feet.|El suelo está frío. Sube los pies.'), L0('Удобно? Тогда я обдумаю.|Comfy? Then I\'ll think it over.|¿Cómodo? Entonces me lo pienso.'), L0('Лежи, лежи. Я окно закрою.|Stay there. I\'ll shut the window.|Quédate ahí. Cierro la ventana.')] },
  };
  const heard = new Map(), inTurn = a => { const i = (heard.has(a) ? heard.get(a) + 1 : 0) % a.length; heard.set(a, i); return a[i]; }; // по кругу, без повтора подряд
  const DOUBT = [L0('А может, не надо?|Maybe let\'s not?|¿Y si mejor no?'), L0('Давайте проголосуем? Я воздержусь.|Shall we vote? I\'ll abstain.|¿Votamos? Yo me abstengo.'), L0('Или помиримся?|Or shall we make up?|¿O hacemos las paces?'), L0('Вы точно враги? Или показалось?|Are you enemies? Or just look it?|¿Sois enemigos? ¿O lo parece?')];
  const S = () => W.al = W.al || { on: {}, away: {}, dealt: 0, pass: 0, trio: 0, rests: 0, quipT: -400, n: 0 };
  const get = id => { const a = W.al && W.al.on[id]; return a && W.ents.includes(a) ? a : null; };
  const all = () => !W.al ? [] : ['kir', 'ivan'].map(get).filter(Boolean), free = a => a && !a.leave && !a.rest;
  const say = (id, s, n = 120) => { const a = get(id); if (a) { for (const q of all()) if (q !== a) q.bub = null; sayUp(a, s, n); } return !!a; };
  // Реплика к случаю: один говорит, остальные молчат шесть секунд
  const quip = (id, list, force) => { const A = S(); if (!force && (W.t - A.quipT < 360 || all().some(a => a.bub))) return; if (say(id, Array.isArray(list) ? inTurn(list) : list, 130)) A.quipT = W.t; };
  const go = (a, st) => { a.st = st; a.t = 0; };

  function spawn(id, side) {
    const A = S(), h = hero() || { x: W.cam + 80, z: 35 }, d = D[id], was = A.away[id]; delete A.away[id];
    const a = addEnt({ kind: 'ally', who: id, team: 'h', fixed: true, noStagger: true, hp: 999, w: 10, ht: 70, face: 1, cd: 60, big: 300, hits: 0, hitCd: 0, walk: 0, n: 0,
      x: was ? (side || 1) > 0 ? W.cam + VW + 34 : W.cam - 34 : clamp(h.x + d.dx, W.cam + 26, W.cam + VW - 26), z: clamp(h.z + d.dz, 6, DEPTH - 4), step: stepAlly, draw: drawAlly, onHit });
    A.on[id] = a; return a;
  }
  // По другу попали: не больно, но обидно. Возвращаем false: движок не тронет ни здоровье, ни комбо
  function onHit(h, a) {
    if (a.hitCd > 0 || a.rest || a.leave || a.st === 'solo') return false; a.hitCd = 46; a.hits++; a.face = h.dir ? -h.dir : a.face; fx('hit', a.x, 40, a.z + 1, 10); Sound.sfx.land();
    if (a.hits >= TIRED) { S().rests++; a.hits = 0; a.rest = true; go(a, 'rest'); puff(a.x, a.z, 0, 8); Sound.sfx.boing(); quip(a.who, D[a.who].rest, true); for (const e of W.ents) if (e.tgt === a) e.tgt = null; } else go(a, 'ouch');
    return false;
  }
  // Удар друга. Потолок на каждого врага: дальше только толкает, добивает Никита
  function hit(a, e, kick) {
    const top = e.max * CAP, room = Math.min(top - (e.alD || 0), e.hp - Math.max(2, e.max * .15)), dir = Math.sign(e.x - a.x) || a.face; let r = true;
    if (e.boss) { if (room < 1) return; const was = e.hp; hurt(e, { dmg: Math.min(2, room), dir, stop: 0, type: 'ally' }); e.alD = (e.alD || 0) + was - e.hp; S().dealt += was - e.hp; return; }
    if (room >= 1) { const was = e.hp; r = hurt(e, { dmg: Math.min(D[a.who].dmg, Math.floor(room)), dir, stop: 0, kb: kick ? 2 : .9, stun: 20, type: 'ally' }); const d = Math.max(0, was - e.hp); e.alD = (e.alD || 0) + d; S().dealt += d; }
    else if (!e.armor && !e.block && e.st !== 'dizzy') { e.st = 'hurt'; e.t = 0; e.stun = 18; e.vx = dir * (kick ? 2 : .9); e.flash = 3; e.tok = false; fx('spark', e.x, e.y + 28, e.z + 1, 8); }
    if (r && r !== 'block') Sound.sfx.land();
    if (r && r !== 'block' && !e.fin && !e.armor && live(e) && !newcomer(e) && e.hp < e.max * .4) { e.fin = true; e.st = 'dizzy'; e.t = 0; e.dizzy = 120; e.y = 0; e.tok = false; fx('ДОБИВАЙ!', e.x, e.ht + 16, e.z, 80, { txt: '#ffd84a' }); }
  }
  // Кого бить: не того, кем занят игрок
  function target(a) {
    const T = foes().filter(e => !['aim', 'ride', 'grabbed', 'fall', 'down', 'getup', 'lift', 'vanish'].includes(e.st) && e.y < 4 && e.x > W.cam + 8 && e.x < W.cam + VW - 8), busy = new Set();
    for (const h of W.heroes) if (live(h)) { let b = null, bd = 90; for (const e of T) { const d = Math.abs(e.x - h.x) + Math.abs(e.z - h.z); if (d < bd) { bd = d; b = e; } } if (b) busy.add(b); }
    for (const q of all()) if (q !== a && q.aim) busy.add(q.aim);
    let b = null, bd = 1e9; for (const e of T) if (!busy.has(e) && !(e.fin && e.st === 'dizzy')) { const d = Math.abs(e.x - a.x) + Math.abs(e.z - a.z) * 1.4 + (e.tgt === a ? -80 : 0) + ((e.alD || 0) > e.max * CAP - 1 && e.hp > e.max * .4 ? 220 : 0); /* своё с него уже снял: только толкать незачем, если есть другие */ if (d < bd) { bd = d; b = e; } } return b;
  }
  function move(a, tx, tz, sp) {
    // не заслонять героя: держимся в стороне и дальше по глубине
    for (const h of W.heroes) if (live(h) && Math.abs(tx - h.x) < 42 && Math.abs(tz - h.z) < 15) { if (h.z > 20) tz = h.z - 17; else tx = h.x + (a.x < h.x ? -46 : 46); }
    for (const q of all()) if (q !== a && Math.abs(q.x - tx) < 34 && Math.abs(q.z - tz) < 10) tx += a.x < q.x ? -34 : 34;
    const dx = tx - a.x, dz = clamp(tz, 3, DEPTH - 3) - a.z; a.vx = near(a.vx, clamp(dx * .12, -sp, sp), .3); a.vz = near(a.vz, clamp(dz * .1, -1.3, 1.3), .2); if (Math.abs(a.vx) < .15) a.vx = 0; a.x += a.vx; a.z += a.vz; a.walk += Math.abs(a.vx) + Math.abs(a.vz) * .7; return Math.abs(dx) + Math.abs(dz);
  }
  function stepAlly(a) {
    const d = D[a.who], h = hero(a.x, a.z), A = S(); a.t++; for (const k of ['hitCd', 'cd', 'big']) if (a[k] > 0) a[k]--;
    a.lift = 0; for (const q of W.heroes) if (Math.abs(q.x - a.x) < 46 && a.z > q.z - 3) a.lift = Math.min(a.lift, q.z - 3 - a.z);
    if (a.leave) { a.rest = false; a.face = a.leave; a.vx = near(a.vx, a.leave * 3, .2); a.x += a.vx; a.walk += 2.4; if (a.x < W.cam - 40 || a.x > W.cam + VW + 40) { A.away[a.who] = 1; delete A.on[a.who]; W.ents.splice(W.ents.indexOf(a), 1); } return; }
    if (W.ended) { a.vx = a.vz = 0; a.rest = false; if (!['win', 'look'].includes(a.st)) go(a, 'win'); return; }
    switch (a.st) {
      case 'ouch': if (a.t > 18) go(a, 'walk'); return;
      case 'rest': if (a.t > 300 || (a.t > 50 && live(h) && Math.abs(h.x - a.x) < 40 && Math.abs(h.z - a.z) < 24)) { a.rest = false; go(a, 'walk'); puff(a.x, a.z, 0, 6); Sound.sfx.jump(); quip(a.who, d.up, true); } return;
      case 'solo': { const q = a.soloH; if (a.t < 26) { a.x += clamp(q.x + (a.who === 'kir' ? -48 : 48) - a.x, -5, 5); a.z += clamp(clamp(q.z - 6, 3, 66) - a.z, -2, 2); } a.face = 1; if (a.t > 74) go(a, 'walk'); return; }
      case 'sneeze': a.vx = a.vz = 0; if (a.t > 34) go(a, 'walk'); return;
      case 'look': a.vx = a.vz = 0; if (a.t > a.lookN) go(a, 'walk'); return;
      case 'catch': if (a.t > 26) go(a, 'walk'); return;
      case 'doubt': a.vx = 0; if (a.t === 18) { let n = 0; for (const e of foes()) if (!e.boss && n < 1 && !e.armor && !newcomer(e) && Math.abs(e.x - a.x) < 110 && ['walk', 'wind', 'hit', 'hurt'].includes(e.st)) { n++; ponder(e, 100); } if (n) Sound.sfx.charm(); } if (a.t > 50) go(a, 'walk'); return;
      case 'wind': a.vx = near(a.vx, 0, .3); if (a.t >= 17) { go(a, 'hit'); Sound.sfx.throw(); } return;
      case 'hit': if (a.t === 3) { const e = a.aim; if (e && live(e) && e.st !== 'grabbed' && e.y < 20 && Math.abs(e.x - a.x) < 58 + e.w && Math.abs(e.z - a.z) < 13) hit(a, e, a.kick); } if (a.t > 15) { if (a.who === 'kir' && !a.kick) { a.kick = true; go(a, 'wind'); a.t = 8; } else { a.cd = d.cd + ri(0, 30); a.kick = false; go(a, 'walk'); } } return;
      case 'win': go(a, 'walk'); return;
    }
    // ходьба: есть враг — к нему, нет — рядом с героем
    if (!a.aim || !live(a.aim) || a.aim.st === 'grabbed' || a.t % 40 === 0) a.aim = W.lock ? target(a) : null; const e = a.aim;
    if (e && Math.abs(e.x - h.x) < 340) {
      const s = Math.sign(a.x - e.x) || -1, wait = a.cd > 14; a.face = -s; const far = move(a, clamp(e.x + s * (wait ? 62 : 40 + e.w * .5), W.cam + 14, W.cam + VW - 14), e.z - 1, 2.1); a.face = Math.sign(e.x - a.x) || a.face;
      if (a.who === 'ivan' && a.big <= 0 && foes().length > 2 && Math.abs(e.x - a.x) < 90) { a.big = 840; go(a, 'doubt'); quip('ivan', DOUBT, true); return; }
      if (!wait && far < 12 && Math.abs(e.x - a.x) < 56 + e.w && ['walk', 'wind', 'hurt', 'dizzy', 'hit'].includes(e.st)) { a.cd = 40; go(a, 'wind'); a.vz = 0; }
    } else {
      const s = a.who === 'kir' ? -1 : W.lock ? 1 : -1, dx = d.dx * (s * d.dx > 0 ? 1 : -1) - (W.lock || a.who === 'kir' ? 0 : 36), run = Math.abs(h.x - a.x) > 130 || h.run; const far = move(a, clamp(h.x + dx, W.cam - (W.lock ? -26 : 30), W.cam + VW - 16), h.z + d.dz, run ? 3.4 : 2); if (far < 14) a.face = W.lock && foes().length ? Math.sign(h.x - a.x) || 1 : h.face; else if (Math.abs(a.vx) > .3) a.face = Math.sign(a.vx);
    }
  }
  // --- Передача: летящего врага ловит друг ---
  function passes() {
    for (const g of W.ents) {
      if (g.team !== 'e' || g.st !== 'fall' || !g.proj || g.dying || g.boss || !live(g) || g.passed > W.t) continue;
      for (const a of all()) {
        if (!free(a) || a.st === 'solo' || a.catchT > W.t) continue; const dx = a.x - g.x; if (dx * g.vx < 0 && Math.abs(dx) > 16) continue;
        if (g.t < 3 && Math.abs(g.vx) > 4 && Math.abs(dx) < 190 && Math.abs(a.z - g.z) < 34 && !g.homed) { g.homed = 1; g.vz = clamp((a.z - g.z) / Math.max(8, Math.abs(dx / g.vx)), -1.8, 1.8); if (Math.abs(dx) > 90) g.vy += .7; } // бросок в сторону друга долетает
        if (Math.abs(dx) < 26 && Math.abs(a.z - g.z) < 15 && Math.abs(g.vx) > 1.2) { take(a, g); break; }
      }
    }
  }
  function take(a, g) {
    const A = S(), h = W.heroes.find(live) || W.heroes[0], d = D[a.who]; A.pass++; a.catchT = W.t + 50; g.homed = 0; g.vz = 0; go(a, 'catch'); a.vx = 0;
    if (a.who === 'kir') { const o = foes().filter(e => e !== g && e.y < 10), l = o.filter(e => e.x < a.x).length, dir = o.length ? (l * 2 >= o.length ? -1 : 1) : Math.sign(h.x - a.x) || 1; a.face = dir; g.passed = W.t + 80; g.x = a.x + dir * 22; const t = o.filter(e => (e.x - a.x) * dir > 0).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; hurt(g, { dmg: 6, src: h, dir, kb: 6.4, up: 3.4, stop: 7, heavy: true, proj: true, type: 'pass' }); if (t && g.st === 'fall') g.vz = clamp((t.z - g.z) / Math.max(6, Math.abs(t.x - g.x) / 6.4), -2, 2); shake(4); quip('kir', CNT[Math.min(3, A.n++)], true); }
    else { a.face = -Math.sign(g.vx) || a.face; const s = a.face; g.st = 'dizzy'; g.t = 0; g.dizzy = 160; g.y = 0; g.vx = g.vy = 0; g.proj = null; g.x = a.x + s * 32; g.face = -s; g.passed = W.t + 60; hitstop(5); Sound.sfx.charm(); quip('ivan', d.catch, true); fx((x, y, k, f) => { if (!live(g) || g.st !== 'dizzy') { f.t = f.life; return; } scarf(g.x - W.cam, FLOOR + g.z - g.y, g); }, g.x, 0, g.z, 158); }
  }
  function scarf(x, y, g) { x = Math.round(x); y = Math.round(y - g.ht * .52); for (let i = 0; i < 3; i++) { const w = 22 + (i & 1) * 3; c.fillStyle = INK; c.fillRect(x - w / 2 - 1, y + i * 6 - 1, w + 2, 8); c.fillStyle = i & 1 ? '#ffe0e6' : '#f08aa0'; c.fillRect(x - w / 2, y + i * 6, w, 6); } c.fillStyle = INK; c.fillRect(x + 7, y + 15, 8, 13); c.fillStyle = '#f08aa0'; c.fillRect(x + 8, y + 16, 6, 8); c.fillStyle = '#ffe0e6'; c.fillRect(x + 8, y + 24, 6, 3); }
  // --- Соло рядом с обоими ---
  function trio() {
    for (const h of W.heroes) {
      if (h.st !== 'solo') { h.trio = 0; continue; } const L = all();
      if (h.t < 3 && !h.trio) { h.trio = 1; if (L.length === 2 && L.every(a => free(a) && Math.abs(a.x - h.x) < 130 && Math.abs(a.z - h.z) < 60)) { h.trio = 2; S().trio++; banner('СИЛА МУРОМА!', 80, '#ffd84a'); Sound.sfx.cheer(); for (const a of L) { a.soloH = h; go(a, 'solo'); } } }
      if (h.trio === 2 && h.t >= 35) { h.trio = 3; shake(8); flash('#ffe9a0', 12); const iv = get('ivan'); if (iv) fx('АПЧХИ!', iv.x + 10, 82, iv.z, 46, { txt: '#8ae0ff' }); for (const e of foes()) if (!e.onSolo && !e.boss) { hurt(e, { dmg: 5, src: h, dir: Math.sign(e.x - h.x) || 1, stop: 0, heavy: true, stun: 10, type: 'solo' }); if (live(e)) { e.st = 'dance'; e.t = 0; e.dance = 300; e.y = 0; e.vx = e.vz = 0; } } else if (e.boss) hurt(e, { dmg: 7, src: h, dir: 1, stop: 0, heavy: true, type: 'solo' }); }
    }
  }
  // --- Каждый кадр ---
  function keep(ids, o = {}) {
    const A = S(), side = o.side || {}; for (const id of ['kir', 'ivan']) { const a = get(id); if (!a && A.on[id]) delete A.on[id]; if (ids.includes(id)) { if (!a) spawn(id, side[id]); else a.leave = 0; } else if (a) a.leave = a.leave || side[id] || -1; else A.away[id] = 1; }
    const F = foes(); // не больше одного врага на друга, и никогда последний
    for (const e of F) if (e.tgt && e.tgt.kind === 'ally' && (!free(e.tgt) || !W.ents.includes(e.tgt) || F.length < 2 || (W.heroes.some(h => live(h) && Math.abs(h.x - e.x) < 40 && Math.abs(h.z - e.z) < 14)))) e.tgt = null;
    for (const a of all()) if (free(a) && a.aim && live(a.aim) && !a.aim.boss && F.length > 1 && !a.aim.tgt && !F.some(e => e.tgt === a)) a.aim.tgt = a;
    passes(); trio();
    if (W.combo < 10) A.ten = 0; else if (!A.ten) { A.ten = 1; const id = rng() < .6 ? 'kir' : 'ivan'; quip(id, D[id].ten); }
    const h0 = W.heroes[0]; if (h0 && h0.st === 'down' && h0.t === 6 && !h0.dying) { const id = rng() < .5 ? 'kir' : 'ivan'; quip(id, D[id].down); }
  }
  const look = (f, n = {}) => { for (const a of all()) if (free(a) && ['walk', 'wind', 'hit', 'win'].includes(a.st)) { go(a, 'look'); a.lookN = n[a.who] || 80; a.face = f; } };
  const SZ = .43; // чуть крупнее Никиты, но не заслоняют
  const HEAD = [[-4, 33], [3, 39], [-9, 32], [-16, 36], [-4, 30], [-4, 31], [-3, 32], [-2, 31], [-2, 33], [-16, 37], [-11, 31], [-34, 37], [-4, 33], [1, 43], [-34, 36], null, [-23, 34], [-3, 38], [7, 36], [-4, 33], [-1, 34], [-20, 30], [-17, 32], [-11, 33], [-45, 59], null, [-23, 66], [-10, 39], [8, 37], [-21, 39], [-5, 28], [2, 58]]; // 16–31 — второй лист Ивана
  function cap(x, y, face, f) { const p = HEAD[f]; if (!p) return; x = Math.round(x + face * p[0] * SZ); y = Math.round(y + (p[1] - 182) * SZ); const R = (dx, dy, w, h, k) => { c.fillStyle = k; c.fillRect(face > 0 ? x + dx : x - dx - w, y + dy, w, h); }; R(-13, 1, 26, 8, INK); R(-11, -3, 21, 5, INK); R(-12, 2, 24, 6, '#4a4a5c'); R(-10, -2, 19, 5, '#5e5e74'); R(9, 6, 11, 3, INK); R(9, 6, 10, 2, '#34344a'); R(-2, -4, 4, 2, INK); }
  function drawAlly(a, x, y) {
    const k = a.who === 'kir', mv = Math.abs(a.vx) + Math.abs(a.vz) > .35; let f = 0, dy = 0;
    if (a.leave || (a.st === 'walk' && mv)) f = 4 + (Math.floor(a.walk / 11) & 3); else if (a.st === 'walk') f = W.lock && foes().length ? (W.t >> 4) & 1 : k ? (W.t % 400 < 220 ? 2 : 0) : (W.t % 360 < 120 ? 2 : 0);
    else if (a.st === 'ouch') f = 14; else if (a.st === 'rest') f = a.t < 12 ? 24 : 15; else if (a.st === 'wind') f = k && a.kick ? 10 : a.t < 11 ? 16 : 17; else if (a.st === 'hit') f = k && a.kick ? 11 : a.t < 9 ? 18 : 19; else if (a.st === 'doubt') f = a.t < 28 ? 2 : 21; else if (a.st === 'look') f = 3; else if (a.st === 'sneeze') f = k ? 13 : a.t < 20 ? 23 : 27; else if (a.st === 'catch') f = k ? (a.t < 14 ? 11 : 10) : (a.t < 12 ? 3 : 2);
    else if (a.st === 'solo') f = k ? (a.t < 18 ? 4 + (a.t >> 2 & 3) : a.t < 34 ? 23 : 22) : a.t < 12 ? 2 : a.t < 34 ? 22 : a.t < 54 ? 23 : 27; else if (a.st === 'win') { f = k ? (a.t % 108 < 24 ? 30 : a.t % 108 < 54 ? 23 : 22) : a.t % 60 < 24 ? 30 : 2; }
    if (a.st === 'rest' && a.t > 11 && a.t < 20 && k) dy = a.t - 20; if (f === 23 && !k || f === 24 || f === 30) dy = Math.sin((f === 24 ? a.t / 12 : f === 30 ? a.t % (k ? 108 : 60) / 24 : (a.t - (a.st === 'solo' ? 34 : 0)) / 20) * Math.PI) * 7; drawFriend(a.who, f, x, y + 1 - dy, a.face || 1, SZ); if (a.hat) cap(x, y + 1 - dy, a.face || 1, f);
    if (a.st === 'rest') { c.fillStyle = INK; c.fillRect(x - 19, y - 77, 38, 5); c.fillStyle = k ? '#8ac0e8' : '#ffb8c8'; c.fillRect(x - 18, y - 76, Math.round(36 * Math.min(1, a.t / 300)), 3); }
  }
  return { keep, say, get, look, quip, all, clear() { for (const a of all()) W.ents.splice(W.ents.indexOf(a), 1); W.al = null; }, CAP };
})();
addTR(`Раз!|One!|¡Uno!
Два!|Two!|¡Dos!
Три! Норма!|Three! Quota!|¡Tres! ¡Cuota!
Сверх нормы!|Above quota!|¡Más de la cuota!
Отдых между подходами.|Rest between sets.|Descanso entre series.
Перерыв. Девяносто секунд.|Break. Ninety seconds.|Pausa. Noventa segundos.
Второй подход!|Second set!|¡Segunda serie!
Десять. Засчитано.|Ten. Counted.|Diez. Vale.
Десять. Можно чище.|Ten. Could be cleaner.|Diez. Se puede mejor.
Лежачие не в счёт.|Lying down does not count.|Tumbado no cuenta.
Ты упал. Засчитано.|You fell. I'm counting that.|Te has caído. Te lo cuento.
Это мне? Размер мой?|For me? Is it my size?|¿Para mí? ¿Es de mi talla?
Он замёрз. Укрою.|He's cold. I'll wrap him up.|Tiene frío. Lo tapo.
Я постою. Нет, посижу.|I'll stand. No, I'll sit.|Me quedo de pie. No, sentado.
Я в отпуске. Или нет.|I'm on holiday. Or not.|Estoy de vacaciones. O no.
Уже всё? Жаль.|Is it over? Pity.|¿Ya está? Qué pena.
Красиво. Или больно?|Pretty. Or painful?|Bonito. ¿O duele?
Вставай. Или лежи. Там не дует.|Get up. Or stay. No draught there.|Levanta. O no. Ahí no hay corriente.
ДОБИВАЙ!|FINISH HIM!|¡REMATA!
Или помиримся?|Or shall we make up?|¿O hacemos las paces?
СИЛА МУРОМА!|POWER OF MUROM!|¡FUERZA DE MÚROM!`);
