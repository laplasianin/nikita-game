// Уровень «Бар». Идея одна: у Никиты рюкзак, охрана его тянет. Ударил — сбил, схватили — жми удар, унесли — догони.
// Арена 1: рюкзак у охранника, отбери. Арена 2: по стойке летят кружки. Арена 3: музыкальный автомат ставит медляк, все танцуют.
(() => {
  const D3 = (a, b, q) => [a, b, q][W.diff], BAG = () => W.flags.bag, EXIT = 34;
  FOE.guard = { hp: 66, sp: .95, reach: 36, cd: 95, w: 14, ht: 58, coins: 4, atk: { wind: 32, act: [0, 6], d: 30, box: [0, 46], dmg: 9, kb: 3, up: 2.4, lunge: 2 } };
  KILL_TIP.guard = 'Охранник: руки в стороны — отойди или бей первым';
  addTR(`Осторожно, ступенька!|Mind the step!|¡Cuidado con el escalón!
Летим аккуратно!|Fly safely!|¡Vuele con cuidado!
Не толкаемся, всех вынесем!|No pushing, we'll throw everyone out!|¡Sin empujar, que echamos a todos!
Хорошего вам вечера!|Have a lovely evening!|¡Que pase buena noche!
Охранник: руки в стороны — отойди или бей первым|Bouncer: arms wide? Step away or hit first|Portero: ¿brazos abiertos? Aléjate o pega antes`);

  // --- Рюкзак ---
  // on: 'hero' на Никите | 'foe' несёт охранник | 'floor' лежит | 'air' возвращает ленивец
  const bag0 = () => ({ on: 'hero', e: null, x: 0, z: 0, y: 0, vy: 0, t: 0, cool: 150, n: 12, lost: 0 });
  const owner = () => W.heroes[0], suit = () => { const h = owner(); if (h && !W.opts.coop) h.suit = BAG() && BAG().on !== 'hero' ? BarArt.bare() : 'none'; };
  const dropBag = (x, z, y = 24, vx = 0) => { const b = BAG(); Object.assign(b, { on: 'floor', e: null, x: clamp(x, W.cam + 40, W.cam + VW - 40), z: clamp(z, 6, 64), y, vy: 3, vx, t: 0 }); Sound.sfx.clank(); };
  const takeBag = h => { const b = BAG(); b.on = 'hero'; b.e = null; b.cool = D3(420, 300, 240); Sound.sfx.item(); fx('МОЁ!', h.x, 62, h.z, 46, { txt: '#a8e85c' }); puff(h.x, h.z, 10, 3); };
  function stepBag(W) {
    const b = BAG(); if (!b) return; b.t++; if (b.cool > 0) b.cool--;
    if (b.on === 'foe') { const e = b.e; if (!live(e) || e.gone || e.st !== 'carry') { const x = e ? e.x : W.cam + 240, z = e ? e.z + 3 : 35; dropBag(x, z); hitstop(5); shake(3); if (W.lock) W.tip = null; } }
    else if (b.on === 'floor') { if (b.y > 0 || b.vy > 0) { b.y += b.vy; b.vy -= .32; if (b.y <= 0) { b.y = 0; if (b.vy < -2.2) { b.vy = 1.7; Sound.sfx.clank(); } else b.vy = 0; puff(b.x, b.z, 0, 2); } }
      if (b.t > 16) for (const h of W.heroes) if (live(h) && Math.abs(h.x - b.x) < 22 && Math.abs(h.z - b.z) < 14 && !['fall', 'down', 'ko', 'script'].includes(h.st)) { takeBag(h); break; }
      if (b.on === 'floor' && b.t > 700) giveBack('Хозяин, вы забыли.'); }
    else if (b.on === 'air') { const h = owner(); b.x = near(b.x, h.x + 18, 4); b.z = h.z + 1; if (b.t > 70) b.y = Math.max(0, b.y - 2.2); if (b.t > 70 && b.y <= 30) { takeBag(h); W.flags.sloth = { x: b.x, z: b.z, y: 40, t: 0, up: 1, hic: b.hic }; b.hic = 0; } }
    const s = W.flags.sloth; if (s) { s.t++; if (s.hic && s.t === 24) Sound.sfx.hic(); if (s.t > (s.hic ? 80 : 6)) { s.y += 3; if (s.y > 230) W.flags.sloth = null; } }
    if (W.lock && !foes().length && !W.pending() && !(W.spawnQ || []).length && b.on === 'floor' && b.t > 40 && W.boss == null) giveBack('Хозяин, вы забыли.');
    suit();
  }
  function giveBack(s) { const b = BAG(), h = owner(); Object.assign(b, { on: 'air', e: null, x: h.x + 50, z: h.z, y: 180, t: 0 }); W.flags.sloth = null; b.say = s; Sound.sfx.sloth(); }

  // Охранник: обычный враг плюс три своих состояния — reach (тянет руки), tug (тянут вдвоём), carry (уносит)
  const PEEK = ['Я одним глазком!', 'Там что-то звенит!', 'Дайте понести!'];
  const setSt = (e, s) => { e.st = s; e.t = 0; e.vx = e.vz = 0; };
  BarArt.stepGuard = e => {
    const b = BAG(), h = owner();
    if (e.st === 'reach') { e.t++; e.face = Math.sign(h.x - e.x) || e.face; const n = D3(62, 48, 38), dx = h.x - e.x, ad = Math.abs(dx); e.vx = ad > 30 ? Math.sign(dx) * .9 : 0; e.vz = clamp((h.z - e.z) * .06, -.6, .6);
      if (!b || b.on !== 'hero' || !live(h)) return setSt(e, 'walk'); if (e.t > n) { if (ad < 44 && Math.abs(h.z - e.z) < 12 && h.y < 12 && h.inv <= 0 && ['walk', 'mv', 'hurt', 'land'].includes(h.st)) { setSt(e, 'tug'); if (h.hold) release2(h); h.st = 'script'; h.pose = 122; h.t = 0; h.vx = h.vz = 0; h.face = -e.face; b.tug = { e, n: 0, need: D3(3, 4, 5), t: 0 }; e.x = h.x - e.face * 34; e.z = h.z - .5; for (const q of W.ents) q.bub = null; Sound.sfx.boing(); shake(2); } else { setSt(e, 'walk'); e.cd = 50; b.cool = 200; sayUp(e, 'Почти!', 60); } } return; }
    if (e.st === 'tug') { e.t++; e.vx = e.vz = 0; if (!b.tug || b.tug.e !== e) setSt(e, 'walk'); return; }
    if (e.st === 'carry') { e.t++; const s = e.exit || (e.exit = e.x - W.cam < VW / 2 ? -1 : 1); e.face = s; e.vx = s * (e.stroll ? .3 : D3(.8, 1.05, 1.3)); e.vz = Math.sin(e.t * .05) * .35; e.walk += Math.abs(e.vx); if (e.t % 14 === 0) puff(e.x - s * 12, e.z, 0, 1);
      if ((e.x - W.cam - VW / 2) * s > VW / 2 - EXIT) { b.n = Math.max(3, b.n - 3); b.lost++; e.exit = 0; setSt(e, 'walk'); e.cd = 60; b.e = null; b.hic = 1; giveBack('Хозяин, вы забыли.'); } return; }
    stepFoe(e);
    if (e.st !== 'walk' || !b || b.on !== 'hero' || b.cool > 0 || !live(h) || !W.lock || W.boss || W.flags.slow > 0 || !e.inside) return;
    if (Math.abs(h.x - e.x) < 80 && Math.abs(h.z - e.z) < 18 && ['walk', 'mv'].includes(h.st) && !W.ents.some(q => q !== e && ['reach', 'tug', 'carry'].includes(q.st))) { e.tok = false; setSt(e, 'reach'); b.cool = D3(480, 360, 280); sayUp(e, PEEK[(b.pk = b.pk === undefined ? 0 : b.pk + 1) % 3], 70); fx('!', e.x, e.ht + 14, e.z, 24, { txt: '#ff3a4a' }); }
  };
  const drawCarry = (e, x, y) => { const a = enemyArt('guard', e.variant); drawSpr(a.extra.carry[Math.floor(e.walk / 7) % 4], x, y, a.ax, a.ay, e.face, e.flash > 2); BarArt.drawBag(x + e.face * 17, y - 18 + (Math.floor(e.walk / 7) & 1), 0); };
  BarArt.drawGuard = (e, x, y) => {
    const a = enemyArt('guard', e.variant), X = a.extra; if (e.st === 'carry') drawCarry(e, x, y);
    else if (e.st === 'reach') drawSpr(X.reach[e.t >> 3 & 1], x, y, a.ax, a.ay, e.face, e.flash > 2);
    else if (e.st === 'tug') { const g = BAG().tug, k = g ? g.t : 0; drawSpr(X.tug[k >> 3 & 1], x, y, a.ax, a.ay, e.face, 0); BarArt.drawBag(x + e.face * (18 + Math.sin(k * .5) * 3), y - 14, 0, Math.sin(k * .5) * .25); }
    else return drawFoe(e, x, y);
    if (e.hp < e.max && e.hp > 0) bar(x - 12, y - e.ht - 9, 24, 2, e.hp / e.max, '#ff5a4a');
  };
  BarArt.guard = o => ({ step: BarArt.stepGuard, draw: BarArt.drawGuard, ...o });
  const gd = (v, side, z, delay = 0, o) => ['guard', v, side, z, delay, BarArt.guard(o)];

  // Перетягивание: каждое нажатие удара тянет к себе
  function stepTug(h, K) {
    const b = BAG(), g = b && b.tug; if (!g) return false; const e = g.e; g.t++; if (g.t === 8) sayUp(h, 'Там личное!', 60); if (g.t === 48) { h.bub = null; sayUp(e, 'Личное булькает!', 70); } h.st = 'script'; h.pose = 122; h.vx = h.vz = 0; h.inv = 0; h.onHit = () => h.st !== 'script' ? undefined : false; // пока держит рюкзак, не бьют и он не мигает
   
    if (!live(e) || e.st !== 'tug') { b.tug = null; h.st = 'walk'; h.t = 0; h.inv = 20; return true; }
    if (K.a || K.b || (K.l || K.r) && g.t % 2) { g.n++; Sound.sfx.pick(g.n * 2); shake(2); e.x += h.face * 2; h.x += h.face * -1; fx('spark', (h.x + e.x) / 2, 24, h.z + 2, 8); }
    if (g.n >= g.need) { b.tug = null; h.st = 'walk'; h.t = 0; h.inv = 40; b.cool = D3(520, 400, 300); hurt(e, { dmg: 6, src: h, dir: Math.sign(e.x - h.x) || 1, kb: 3.6, up: 3.4, stop: 9, heavy: true, proj: 'push' }); e.dizzyAfter = 70; shake(5); fx('НЕ ОТДАМ!', h.x, 64, h.z, 50, { txt: '#a8e85c' }); Sound.sfx.slam(); return true; }
    if (g.t > D3(150, 115, 95)) { b.tug = null; b.on = 'foe'; b.e = e; b.t = 0; setSt(e, 'carry'); e.exit = e.stroll = 0; W.flags.bagTaken = 1; h.st = 'hurt'; h.t = 0; h.stun = 26; h.vx = -h.face * 2; h.inv = 30; h.bub = null; sayUp(e, 'Верну! После смены!', 90); Sound.sfx.dash(); }
    return true;
  }

  // --- Кружки по стойке: летят у дальнего края, бьют всех, отбиваются ---
  const mug = spr(18, 16, g => { g.r(2, 3, 9, 12, '#f0b030'); g.r(2, 3, 2, 12, '#ffe080'); g.r(1, 1, 11, 4, '#ffffff'); g.r(12, 5, 3, 2, '#d8ecfa'); g.r(14, 6, 2, 6, '#d8ecfa'); g.r(12, 11, 3, 2, '#d8ecfa'); });
  const drawMug = (s, x, y) => { c.drawImage(mug, Math.round(x) - 9, Math.round(y) - 14 + (s.back ? 0 : 6)); if (!s.back) { c.fillStyle = 'rgba(255,240,180,.5)'; c.fillRect(Math.round(x - s.vx * 6), Math.round(y) + 4, 12, 1); } };
  const flyMug = (z, s) => shot({ x: s > 0 ? W.cam - 20 : W.cam + VW + 20, z, y: 20, vx: s * D3(3, 3.6, 4.2), team: 'any', dmg: 8, r: 8, up: 2.4, kb: 2, name: 'bottle', life: 260, draw: drawMug, onHit(q, e) { if (e.part || e.st === 'tug' || e.boss && q.team === 'any') return false; q.dmg = e.team === 'h' ? 7 : 16; q.pierce = e.team === 'h' ? 0 : 2; q.heavy = true; } });
  BarArt.mugs = (every, gate = () => foes().length) => W => {
    const m = W.flags.mugs; if (!W.lock) { W.flags.mugs = null; return; }
    if (!m) { if (W.t % every === every - 1 && gate()) { const s = rng() < .5 ? 1 : -1; W.flags.mugs = { t: 0, s, z: 8 }; W.flags.order = null; Sound.sfx.tick(); } return; }
    m.t++; if (m.t < 60 && m.t % 15 === 0) Sound.sfx.tick(); for (let i = 0; i < 3; i++) if (m.t === 62 + i * 20) { flyMug(m.z, m.s); Sound.sfx.throw(); } if (m.t > 150) W.flags.mugs = null;
  };
  BarArt.mugsBack = () => { const m = W.flags.mugs; if (!m || m.t > 104) return; if (m.t >> 2 & 1) { c.fillStyle = 'rgba(255,190,60,.42)'; c.fillRect(0, FLOOR + m.z - 8, VW, 16); } for (let i = 0; i < 3; i++) if (m.t < 62 + i * 20) c.drawImage(mug, m.s > 0 ? 6 + i * 15 : 456 - i * 15, FLOOR + m.z - 18 - (m.t >> 3 & 1)); };

  // --- Музыкальный автомат ---
  const juke = [0, 1, 2].map(f => { let k; return () => k = k || spr(54, 74, g => {
    const G = '#f0c040', A = f ? ['#ff5a9a', '#5ae0f0'][f - 1] : '#7a4a5a', B2 = f ? ['#5ae0f0', '#ffd84a'][f - 1] : '#4a5a6a';
    g.e(27, 24, 24, 22, '#8a3428', '#5a1e20', '#c8584a'); g.r(3, 24, 48, 44, '#8a3428'); g.r(45, 24, 6, 44, '#5a1e20'); g.r(3, 24, 2, 44, '#c8584a'); g.e(27, 25, 20, 18, A); g.r(7, 25, 40, 12, A); g.e(27, 26, 16, 14, B2); g.r(11, 26, 32, 11, B2); g.e(27, 27, 12, 10, '#2a1a2a'); g.r(15, 27, 24, 10, '#2a1a2a');
    g.e(27, 28, 8, 6, INK); g.e(27, 28, 7, 5, '#3a3444'); g.e(27, 28, 2, 2, G); g.l(38, 21, 31, 27, '#d8dce8'); g.r(8, 40, 38, 9, '#fff0c8'); for (let i = 0; i < 6; i++) g.r(10 + i * 6, 42, 4, 2, i & 1 ? '#d83a4a' : '#3a6a9a'), g.r(10 + i * 6, 45, 4, 2, '#a89878'); g.r(8, 51, 38, 15, '#3a2028'); for (let i = 0; i < 9; i++) g.r(10 + i * 4, 52, 2, 13, G); g.r(5, 68, 8, 4, '#3a2028'); g.r(41, 68, 8, 4, '#3a2028'); g.r(3, 38, 48, 1, G);
  }); });
  Sound.add('bar_slow', { bpm: 78, style: 'arp', drums: ['K.......S.......', 'K.......S...h...'], ch: 'F Dm Bb C F Dm Gm C', mel: ['A4.6 C5.2 F5.8', 'E5.6 D5.2 A4.8', 'Bb4.6 D5.2 G5.6 F5.2', 'E5.12 r.4', 'F5.6 E5.2 C5.8', 'D5.6 F5.2 A5.8', 'G5.4 F5.4 D5.4 Bb4.4', 'C5.16'] });
  function addJuke(W) { addEnt({ kind: 'juke', team: 'e', part: true, fixed: true, noStagger: true, heavy: true, st: 'stand', x: W.lock.x + 408, z: 6, w: 20, ht: 60, dz: 8, hp: 99, coins: 0, ready: 1, step(e) { e.t++; if (e.cool > 0) e.cool--; },
    onHit(h, e) { if (!e.ready) { if (h.src && h.src.team === 'h' && !(e.cool > 0)) { e.cool = 60; fx('НУЖНА МОНЕТА', e.x - 20, 74, e.z, 50, { txt: '#ffd84a' }); Sound.sfx.dead(); } return false; } if (!foes().length) return false; e.ready = 0; e.cool = 60; slowDance(e); return false; },
    draw(e, x, y) { const on = e.ready || W.flags.slow > 0, f = on ? 1 + (W.t >> 4 & 1) : 0; c.drawImage(juke[f](), x - 27 + (W.flags.slow > 0 ? Math.round(Math.sin(W.t * .2)) : 0), y - 73); if (e.ready && !(BAG() && BAG().tug) && W.t % 60 < 40 && foes().length) { text(c, 'УДАРЬ!', x, y - 88 + Math.sin(W.t * .12) * 2, '#ffd84a', { align: 'center', line: INK }); text(c, '▼', x, y - 80, '#ffd84a', { align: 'center', line: INK }); } } }); }
  function slowDance(e) { W.flags.slow = 330; hitstop(10); shake(5); flash('#ff9ad8', 10); banner('МЕДЛЯК! ТАНЦУЮТ ВСЕ', 110, '#ff9ad8'); Sound.play('bar_slow', true); const F = foes().filter(q => !q.boss); F.forEach((q, i) => { if (['fall', 'down', 'getup', 'grabbed'].includes(q.st)) return; q.st = 'dance'; q.t = 0; q.dance = 320; q.y = 0; q.vx = q.vz = 0; });  W.flags.pair = 0; if (BAG() && BAG().tug) { BAG().tug = null; owner().st = 'walk'; } }
  function stepSlow(W) { if (!(W.flags.slow > 0)) return; W.flags.slow--; const F = foes().filter(q => q.st === 'dance'); for (let i = 0; i + 1 < F.length; i += 2) { const a = F[i], b = F[i + 1], m = Math.sign(b.x - a.x) || 1; if (Math.abs(a.x - b.x) > 30) { a.x += m * .7; b.x -= m * .7; } a.z += clamp((b.z - a.z) * .04, -.5, .5); a.face = m; b.face = -m; } if (W.t % 20 === 0) for (const q of F) fx((x, y) => { c.fillStyle = '#ff6aa8'; x = Math.round(x); y = Math.round(y); c.fillRect(x - 3, y - 2, 3, 3); c.fillRect(x + 1, y - 2, 3, 3); c.fillRect(x - 2, y, 5, 2); c.fillRect(x - 1, y + 2, 3, 1); }, q.x, q.ht + 6, q.z, 34, { vy: .5 }); if (W.flags.slow === 270) { const g = F.find(q => q.kind === 'guard'); if (g) sayUp(g, 'Вы хорошо ведёте.', 90); } if (W.flags.slow === 170) { const g = F.find(q => q.kind === 'gop'); if (g) sayUp(g, 'Я в кружок ходил.', 90); }
    if (!foes().length) W.flags.slow = 0; if (W.flags.slow <= 0) { W.flags.slow = 0; Sound.play(W.boss ? W.stage.bossMusic : st.music, true); const g = foes().find(q => q.kind === 'guard' && q.st === 'dance'); if (g) sayUp(g, 'Спасибо за танец. На чём мы?', 110); } }

  // --- Гардеробщица: первого без петельки возвращает, второго вешает на крючок за шиворот ---
  const lady = [0, 1].map(f => { let k; return () => k = k || spr(44, 54, g => {
    g.r(8, 28, 28, 26, '#4a6a9a'); g.r(32, 28, 4, 26, '#34507a'); g.r(14, 28, 16, 26, '#6a8aba'); for (let i = 0; i < 3; i++) g.r(21, 32 + i * 7, 2, 2, '#f0c040'); g.l(9, 32, f ? 4 : 13, f ? 20 : 47, '#4a6a9a', 6); g.l(35, 32, f ? 40 : 30, f ? 18 : 47, '#34507a', 6); g.e(f ? 4 : 14, f ? 17 : 47, 3, 3, '#f0b48c'); g.e(f ? 40 : 29, f ? 15 : 47, 3, 3, '#f0b48c');
    g.r(18, 22, 8, 6, '#d8946c'); g.e(22, 15, 9, 10, '#f0b48c', '#d8946c', '#ffd4b0'); g.e(20, 7, 11, 6, '#8a8aa8', '#6a6a88', '#b8b8d0'); g.e(15, 2, 5, 4, '#8a8aa8', '#6a6a88'); g.r(11, 8, 4, 9, '#8a8aa8'); g.r(18, 12, 6, 5, '#e8f4ff'); g.r(26, 12, 5, 5, '#e8f4ff'); g.r(20, 14, 2, 2, INK); g.r(28, 14, 2, 2, INK); g.r(18, 11, 13, 1, '#c8483a'); g.r(24, 13, 2, 1, '#c8483a'); g.e(31, 17, 2, 2, '#f0b48c'); g.r(24, 21, f ? 5 : 6, f ? 3 : 1, '#a83a3a'); }); }), HOOK = 326;
  function stepLady(W) {
    const q = W.flags.lady = W.flags.lady || { n: 0, t: 0, s: null }; if (q.t > 0) q.t--; if (q.hung) q.hung.t++; if (q.hung && q.hung.t === 176) q.hung.s = 130; if (q.hung && q.hung.s > 0) q.hung.s--;
    if (W.ai !== 0 || !W.lock || q.t > 0) return; for (const e of foes()) if (e.st === 'fall' && e.vy < .5 && e.y < 46 && e.y > 2 && e.z < 34 && e.x > 146 && e.x < 316 && Math.abs(e.vx) > .4) { q.n++; if (q.n === 1) { q.t = 150; q.s = 'Без петельки не приму!'; e.vy = 4.4; e.vx = -Math.sign(e.vx) * 2.4; e.z = Math.max(e.z, 10); e.bounced = 0; Sound.sfx.boing(); shake(4); puff(e.x, 2, 40, 5); }
      else if (q.n === 2) { q.t = 170; q.s = 'Номерок не теряйте.'; e.hp = 0; koFx(e); e.gone = true; q.hung = { kind: e.kind, v: e.variant, t: 0, s: 0, x0: e.x, y0: e.y + 20 }; Sound.sfx.key(); hitstop(8); shake(5); fx('№12', e.x, 70, 4, 90, { txt: '#ffd84a' }); } return; }
  }
  function ladyBack() { const q = W.flags.lady || { t: 0 }, cam = Math.round(W.cam); if (cam > 360) return; const x = 246 - cam; c.drawImage(lady[q.t > 60 ? 1 : 0](), x - 22, 126 - 48 + (W.t >> 5 & 1)); c.fillStyle = '#a8683c'; c.fillRect(x - 24, 127, 48, 8); c.fillStyle = '#e0a060'; c.fillRect(x - 24, 127, 48, 1);
    const g = q.hung, hx = HOOK - cam; c.fillStyle = INK; c.fillRect(hx - 3, 78, 7, 4); c.fillStyle = '#f0c040'; c.fillRect(hx - 2, 79, 5, 2); c.fillRect(hx + 1, 81, 2, 5); if (g) { const a = enemyArt(g.kind, g.v), k = Math.min(1, g.t / 22); c.save(); c.translate(lerp(g.x0 - cam, hx, k), 82 - Math.sin(k * 3.14) * 26); c.rotate(Math.sin(g.t * .055) * (g.t < 200 ? .22 : .1)); const im = a.idle[0]; c.drawImage(im, -a.ax + 4, g.kind === 'guard' ? -30 : -22); c.restore(); if (g.s > 0) bubble(clamp(hx, 60, 420), 74, 'Снимите меня. Номер двенадцать.'); }
    if (q.t > 0 && q.s) bubble(x, 76, q.s); }
  // Бармен: одна реплика и один ответ за уровень
  function stepMan(W) { const b = W.flags.man = W.flags.man || { t: 0 }; if (b.t) { b.t++; if (b.t === 100) sayUp(W.heroes[0], 'Я не посуду! Я посудой!', 120); } else if (W.ai === 1 && W.lock && W.shots.some(q => q.back || q.team === 'h' || q.dead) && W.shots.length) b.t = 1; }
  const manBack = () => { const b = W.flags.man; if (b && b.t > 0 && b.t < 96) bubble(736 - W.cam, 74, 'Не бейте посуду!'); };

  // --- Уровень ---
  const mugs2 = BarArt.mugs(400);
  const st = STAGES.bar = fight({
    id: 'bar', bg: 'bar', music: Sound.SONGS.e_bar ? 'e_bar' : 'e_garage', hpK: .95, bgOpt: W => ({ slow: W.flags.slow > 0 }),
    init(W) { W.flags.bag = bag0(); W.flags.bag.on = 'foe'; BarArt.bare(); suit(); storyGuard(W); },
    arenas: [
      { x: 0, on(W) { if (W.flags.bagStart) return; W.flags.bagStart = 1; if (!W.ents.some(e => e.kind === 'guard')) storyGuard(W); }, waves: [[['gop', 0, 1, 22, 50]], [['gop', 1, -1, 50], gd(1, 1, 30, 40)], [['bum', 0, 1, 24], ['gop', 2, -1, 40, 20], gd(2, 1, 50, 50), ['bum', 2, 1, 60, 120]]], items: [['bottle', 200, 54], ['bottle', 390, 20]] },
      { x: 440, waves: [[gd(0, 1, 34), ['bum', 1, -1, 50, 20]], [['taster', 0, 1, 50], ['gop', 0, -1, 24, 10], ['gop', 1, 1, 34, 40]], [gd(1, 1, 24), gd(2, -1, 50, 40), ['gop', 2, 1, 60, 100]]], items: [['crate', 330, 50], ['pickle', 60, 60]], say: [['me', L('Кружки летят у самой стойки и бьют всех. Замани туда охрану!|Mugs fly along the bar and hit everyone. Lure the bouncers there!|Las jarras vuelan junto a la barra y pegan a todos. ¡Atrae a los porteros!')]] },
      { x: 880, rest: true, on: addJuke, waves: [[['gop', 0, 1, 20], ['gop', 2, -1, 40, 10], gd(1, 1, 54, 30)], [['bum', 1, 1, 30], gd(2, -1, 50, 20), ['bum', 0, -1, 20, 60]], [gd(0, -1, 24), gd(2, 1, 44, 20), ['taster', 2, 1, 60, 50]]], items: [['barrel', 150, 50], ['pickle', 80, 24]] }],
    intro: [
      ['guard', L('Чей рюкзачок?|Whose little backpack is this?|¿De quién es esta mochilita?')],
      ['nik', L('Не мой.|Not mine.|Mía no.')],
      ['guard', L('Ничей? Тогда открываем.|Nobody\'s? Then we open it.|¿De nadie? Pues la abrimos.')],
      ['nik', L('Мой!|Mine!|¡Mía!')],
      ['guard', L('Ваш? Тогда тем более.|Yours? Then we definitely open it.|¿Suya? Entonces, con más razón.')],
      ['nik', L('Э! Чаво удумал?! Поставь, где взял!|Hey! Whaaaaat?! Put that back!|¡Eh! ¿Peeeeero qué hace? ¡Déjela donde estaba!')]], // рюкзак у охранника, поэтому без крупного плана: там Никита с рюкзаком
    haz(W) { if (W.ai === 1) mugs2(W); }, step(W) { stepBag(W); stepSlow(W); stepLady(W); stepMan(W); },
  });
  function storyGuard(W) { const e = foe('guard', 0, W.cam + 300, 34, BarArt.guard({ st: 'carry', face: -1, cd: 60, bark: 0, inside: true, exit: 1, stroll: 1 })); W.flags.bag.on = 'foe'; W.flags.bag.e = e; return e; }
  const base = { step: st.step, back: st.drawBack, spr: st.sprites, retry: st.onRetry };
  st.step = W => {
    if (!W.flags.hint && W.t > 10) { W.flags.hint = 1; const g = W.ents.find(e => e.kind === 'guard'); if (g && !W.falls) sayUp(g, 'Коллега, закрывайте дверь. У нас «чаво».', 170); W.tip = { s: 'Отбери рюкзак: просто бей!', n: 260 }; } base.step(W);
  };
  st.heroStep = (h, H, K) => h.n === 0 && stepTug(h, K);
  st.drawBack = W => { ladyBack(); base.back(W); BarArt.mugsBack(); manBack(); };
  st.sprites = W => { const r = base.spr(W).slice(), b = BAG(); if (b && b.on === 'floor') r.push({ x: b.x, z: b.z, draw: (x, y) => { shadowAt(b.x, b.z, 10); BarArt.drawBag(x, y - b.y, 0); if (b.y <= 0 && W.t >> 3 & 1) text(c, '▼', x, y - 40, '#ffd84a', { align: 'center', line: INK }); } });
    if (b && b.on === 'air') r.push({ x: b.x, z: b.z + 2, draw: (x, y) => { slothRope(x, y - b.y - 24); BarArt.drawBag(x, y - b.y); if (b.y > 40 && b.t < 110) bubble(clamp(x + 10, 90, 390), Math.max(60, y - b.y - 40), b.say); } });
    const s = W.flags.sloth; if (s) r.push({ x: s.x, z: s.z + 2, draw: (x, y) => { slothRope(x, y - s.y - 24); if (s.hic && s.t > 24 && s.t < 90) bubble(clamp(x, 40, 440), y - s.y - 44, 'Ик.'); } }); return r; };
  function slothRope(x, y) { c.fillStyle = INK; c.fillRect(Math.round(x) - 1, 0, 3, Math.max(0, y - 20)); c.fillStyle = '#c8a878'; c.fillRect(Math.round(x), 0, 1, Math.max(0, y - 20)); c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(1, -1); c.drawImage(ART.sloth[W.t >> 5 & 1], -14, -8); c.restore(); }
  st.onRetry = W => { base.retry(W); const b = BAG(); W.flags.slow = 0; W.flags.mugs = W.flags.sloth = W.flags.lady = null; if (!b) return; b.tug = null; b.e = null; b.on = 'hero'; b.cool = 240; suit(); if (Sound.SONGS.bar_slow) Sound.play(st.music); };
  BarArt.addJuke = addJuke; BarArt.stepSlow = stepSlow;
  st.hud = W => {
    const b = BAG(); if (!b || W.ended) return; const g = b.tug, e = b.e;
    c.globalAlpha = .55; c.fillStyle = INK; c.fillRect(2, 52, 28 + ('' + b.n).length * 8, 24); c.globalAlpha = 1; c.drawImage(BarArt.bag(0), 5, 54, 18, 20); text(c, '×' + b.n, 25, 62, b.on === 'hero' ? '#fff4dc' : W.t >> 3 & 1 ? '#ff5a4a' : '#ffd84a', { shadow: INK });
    if (g) { const x = clamp((owner().x + g.e.x) / 2 - W.cam, 90, 390), y = FLOOR + owner().z - 132; text(c, hintKeys('ЖМИ {a}!'), x, y + (W.t >> 2 & 1), '#ffd84a', { align: 'center', scale: 2, line: INK }); bar(x - 40, y + 20, 80, 6, g.n / g.need, '#a8e85c'); bar(x - 40, y + 28, 80, 2, 1 - g.t / D3(150, 115, 95), '#ff5a4a'); }
    if (b.on === 'foe' && e && !e.bub && W.lock && W.t % 40 < 30) { const x = clamp(e.x - W.cam, 40, 440); text(c, W.flags.bagTaken ? 'ДОГОНЯЙ!' : 'ОТБЕРИ!', x, FLOOR + e.z - 84, '#ffd84a', { align: 'center', line: INK }); }
  };
  st.endNote = W => W.flags.saved === undefined ? null : [tr('БУТЫЛКИ ЦЕЛЫ: ') + W.flags.saved, '#a8e85c'];
  // Бутылки в рюкзаке превращаются в рубли: сберёг больше — получил больше
  { const f = Brawl.finish; Brawl.finish = function () { if (W.stage && W.stage.id === 'bar' && !W.ended && BAG()) { const n = BAG().n; W.coins += n * 3; W.flags.saved = n; BAG().on = 'hero'; suit(); } f.call(this); }; }
  addTR(`МОЁ!|MINE!|¡MÍA!
Хозяин, вы забыли.|Boss, you forgot this.|Jefe, se la dejaba.
Почти!|Almost!|¡Casi!
Я одним глазком!|Just a tiny peek!|¡Solo una miradita!
Там что-то звенит!|Something's clinking!|¡Ahí tintinea algo!
Дайте понести!|Let me carry it!|¡Deje que la lleve!
НЕ ОТДАМ!|NO WAY!|¡NI HABLAR!
Там личное!|It's personal!|¡Es personal!
Личное булькает!|Personal is gurgling!|¡Lo personal hace glu, glu!
Верну! После смены!|You'll get it back! After my shift!|¡Se la devuelvo! ¡Al acabar el turno!
Ик.|Hic.|Hip.
Коллега, закрывайте дверь. У нас «чаво».|Lock the door. We've got a "whaaaaat".|Cierra la puerta. Tenemos un «peeeeero».
Без петельки не приму!|No loop, no hanger!|¡Sin colgador no lo cojo!
Номерок не теряйте.|Don't lose the ticket.|No pierda el número.
Снимите меня. Номер двенадцать.|Get me down. Number twelve.|Bájenme. Soy el doce.
Не бейте посуду!|Stop hitting my glasses!|¡No me rompa los vasos!
Я не посуду! Я посудой!|I'm not hitting them! I'm hitting WITH them!|¡No rompo los vasos! ¡Rompo CON los vasos!
Вы хорошо ведёте.|You lead very well.|Lleva usted muy bien el paso.
Я в кружок ходил.|I took lessons.|Fui a clases.
Спасибо за танец. На чём мы?|Thank you for the dance. Where were we?|Gracias por el baile. ¿Por dónde íbamos?
НУЖНА МОНЕТА|INSERT COIN|FALTA MONEDA
УДАРЬ!|HIT IT!|¡DALE!
МЕДЛЯК! ТАНЦУЮТ ВСЕ|SLOW DANCE! EVERYONE!|¡LENTA! ¡A BAILAR TODOS!
Отбери рюкзак: просто бей!|Get the backpack back: just hit!|¡Recupera la mochila: pega!
ЖМИ {a}!|MASH {a}!|¡PULSA {a}!
ДОГОНЯЙ!|CATCH HIM!|¡PÍLLALO!
ОТБЕРИ!|TAKE IT!|¡QUÍTASELA!
БУТЫЛКИ ЦЕЛЫ: |BOTTLES SAVED: |BOTELLAS A SALVO: `);
})();
