// Нестандартные этапы: RIDES.cart (спуск на тележке), RIDES.lift (грузовой лифт), RIDES.conveyor (конвейер с прессами).
// Каждый — описание уровня для Brawl.enter(RIDES.cart, opts). Всё своё состояние живёт в W.ride: Brawl.reset стирает W целиком,
// поэтому рестарт чистый, а on(W) каждой арены заново собирает участок и после «Начать заново», и после поражения (чекпойнт).
const RIDES = (() => {
  const memo = f => { const m = {}; return (...a) => m[a] || (m[a] = f(...a)); };
  const put = (im, x, y, foot) => c.drawImage(im, Math.round(x - im.width / 2), Math.round(foot ? y - im.height + 1 : y - im.height / 2));
  const hasBg = typeof drawBg === 'function', bg = (id, cam, t, o) => { if (hasBg) drawBg(id, cam, t, o || {}); else { c.fillStyle = '#2a2438'; c.fillRect(0, 0, VW, FLOOR); c.fillStyle = '#4a4458'; c.fillRect(0, FLOOR, VW, 92); } };
  const stripes = (x, y, w, h, a, b, s) => { c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b; for (let j = 0; j < h; j += s * 2) c.fillRect(x, y + j, w, Math.min(s, h - j)); };
  // Арены движок помечает a.used и правит a.hold прямо в описании уровня — возвращаем как было
  const freshArenas = W => { for (const a of W.stage.arenas) { a.used = false; a.hold = !!a.hold0; } };
  const pop = (s, x, z, col = '#ffd84a', y = 62, n = 50) => fx(s, x, y, z, n, { txt: col });
  const shiver = n => (W.t * 7) % n; // дрожь для рисования: не трогает игровую случайность

  // ================= ТЕЛЕЖКА =================
  const CART = 190, FEET = 25, MAXB = 12, SEC = [27, 34, 33], V0 = [3.3, 4.3, 5.1], V1 = [4.3, 5.1, 6.2];
  const A = { // спрайты дороги
    pit: memo(() => spr(66, 28, g => { g.e(33, 14, 31, 12, '#4a4656').e(33, 14, 27, 10, '#241c2c').e(35, 16, 22, 7, '#0e0a14'); for (let i = 0; i < 12; i++) { const a = i * .55; g.r(33 + Math.cos(a) * 28, 14 + Math.sin(a) * 10, 4, 2, i & 1 ? '#8a8494' : '#6c6676'); } g.r(20, 15, 5, 1, '#5a5068').r(38, 18, 7, 1, '#3c3448'); })),
    cone: memo(() => spr(14, 18, g => { g.poly([[7, 1], [11, 14], [3, 14]], '#ff7a2a').r(5, 6, 4, 2, '#fff4dc').r(4, 10, 6, 2, '#fff4dc').r(1, 14, 12, 3, '#c84a1a'); })),
    box: memo(n => spr(28, 24, g => { g.r(2, 5, 24, 17, '#c89a62').r(2, 5, 24, 2, '#e8c088').r(20, 7, 6, 15, '#a87c48').r(12, 5, 4, 17, '#e8d8a8').r(2, 2, 24, 3, '#b0844c'); if (n % 2) g.r(5, 12, 5, 6, '#d8483c').r(6, 13, 3, 1, '#fff4dc'); else g.l(5, 17, 5, 11, '#6a4424').l(3, 13, 5, 11, '#6a4424').l(7, 13, 5, 11, '#6a4424'); })),
    puddle: memo(() => spr(78, 26, g => { g.e(39, 13, 37, 11, '#3a6a9c').e(35, 12, 30, 8, '#5a9cd0').e(26, 9, 12, 3, '#b4e0f4').r(48, 15, 12, 1, '#b4e0f4').r(18, 17, 8, 1, '#8cc4e4'); }, '#24406c')),
    ramp: memo((L, H, D, S) => spr(L + S + 4, H + D + 4, g => { // трамплин из досок: длина, высота, глубина, скос
      const b = H + D + 1, X = 1; g.poly([[X, b], [X + L, b - H], [X + L + S, b - H - D], [X + S, b - D]], '#d8a05c'); for (let i = 1; i < 7; i++) { const k = i / 7; g.l(X + L * k, b - H * k, X + L * k + S, b - H * k - D, '#b07c40'); }
      for (const k of [.25, .55]) for (let i = 0; i <= 10; i++) { const u = i / 10, q = k + .12 - Math.abs(u - .5) * .22; g.r(X + L * q + S * u, b - H * q - D * u, 5, 2, '#ffe45a'); }
      g.poly([[X, b], [X + L, b], [X + L, b - H]], '#8a5a34'); for (let x = 8; x < L; x += 10) g.r(X + x, b - H * x / L, 2, H * x / L, '#6a4226'); g.poly([[X + L, b], [X + L + S, b - D], [X + L + S, b - H - D], [X + L, b - H]], '#5c3820'); g.l(X, b, X + L, b - H, '#f4cc88'); })),
    tub: memo(() => spr(62, 20, g => { g.poly([[1, 3], [61, 3], [53, 17], [9, 17]], '#8494ac').r(1, 2, 60, 3, '#c4d0e0').r(1, 5, 58, 1, '#50607c'); for (let x = 12; x < 54; x += 7) g.r(x, 7, 2, 9, '#64748c').r(x + 2, 7, 1, 9, '#a8b8cc'); g.r(9, 17, 44, 1, '#404c64'); })),
    bag: memo(() => spr(24, 34, g => { g.l(20, 2, 14, 12, '#8c94a4', 2).r(3, 10, 15, 18, '#c8385c').r(3, 10, 15, 2, '#f07890').r(14, 12, 4, 16, '#8c2444').r(6, 15, 3, 3, '#ffe45a').r(9, 21, 3, 3, '#ffe45a').e(6, 30, 3, 3, '#2c2a38').e(15, 30, 3, 3, '#2c2a38').r(5, 7, 3, 4, '#5cac4c').r(9, 5, 3, 6, '#78c458'); })),
    sign: memo(k => spr(26, 24, g => { // знаки-предупреждения у правого края
      if (k === 'ramp' || k === 'mega') { g.r(2, 2, 22, 20, '#2c9c5c').r(2, 2, 22, 2, '#7ce0a0').poly([[6, 18], [19, 18], [19, 7]], '#fff4dc'); return; } g.poly([[13, 1], [25, 22], [1, 22]], '#e83a40').poly([[13, 6], [21, 20], [5, 20]], '#fff4dc');
      if (k === 'pit') g.e(13, 17, 5, 2, INK).r(12, 9, 2, 4, INK); else if (k === 'box') g.r(9, 13, 8, 6, '#a8743c').r(12, 13, 2, 6, '#e8d8a8'); else if (k === 'puddle') g.poly([[13, 9], [17, 16], [9, 16]], '#3a7ad0').e(13, 16, 4, 3, '#3a7ad0'); else if (k === 'gran') g.e(13, 11, 2, 2, '#c8385c').r(11, 13, 5, 6, '#c8385c'); else g.r(6, 17, 14, 3, '#e83a40').r(9, 17, 3, 3, '#ffffff').r(15, 17, 3, 3, '#ffffff').poly([[13, 8], [17, 13], [9, 13]], INK).r(12, 12, 2, 4, INK); })),
    cloth: memo(n => spr(16, 34, g => { const [a, b] = [['#f4f4fa', '#c4c8dc'], ['#7cc0e8', '#4c88b8'], ['#f4b0c4', '#c87890'], ['#ffe07a', '#c8a03c']][n % 4]; if (n % 3 === 1) { g.r(3, 1, 10, 12, a).r(3, 12, 4, 18, a).r(9, 12, 4, 18, a).r(6, 14, 1, 16, b).r(12, 2, 1, 28, b); g.r(5, 5, 2, 2, '#e8417a').r(9, 8, 2, 2, '#e8417a'); } else g.r(1, 1, 14, 30, a).r(11, 1, 3, 30, b).r(4, 6, 1, 22, b); })),
    island: memo(() => spr(64, 30, g => { g.r(1, 14, 62, 15, '#a8a0a8').r(1, 14, 62, 2, '#e0d8d0').r(1, 24, 62, 5, '#6c6476'); for (let x = 4; x < 60; x += 16) g.r(x, 24, 8, 5, '#d8483c'); for (let i = 0; i < 9; i++) g.e(5 + i * 7, 10 - (i % 3), 5, 5, '#5c9c54', '#3a6c44', '#8cc46c'); for (const x of [12, 34, 52]) g.r(x, 4, 3, 3, '#ff8fb0'); })),
    // тележка с уцелевшими бутылками: разбитые стираем с готового спрайта
    cart: memo((n, f) => { const s = Prop.get('cart', f), k = mkCanvas(s.width, s.height), x = k.getContext('2d'); x.drawImage(s, 0, 0); for (let i = n; i < 6; i++) x.clearRect(8 + i * 8, 0, i > 4 ? 16 : 8, 17); return k; }),
  };
  const riders = () => W.heroes.filter(h => live(h) && h.fixed), vel = (ai, k) => lerp(V0[ai], V1[ai], clamp(k, 0, 1)) * [.86, 1, 1.12][W.diff];
  const COL = { pit: [26, 11, 6], box: [16, 9, 34], puddle: [34, 11, 5], gran: [15, 10, 60], bar: [4, 99, 21], ramp: [22, 13, 8], glass: [9, 17, 60] }; // полуразмеры x, z и высота, ниже которой задевает
  const JOIN = { scoot: ['Я вам звонил! Три раза!', 'Вас не было дома!', 'Я по навигатору!', 'Распишитесь на ходу!'], gop: ['Тут не занято?', 'А чего так медленно?', 'Передайте за проезд!', 'Уступите место!', 'До метро подкинешь?'] };
  const WIPE = { scoot: ['Маршрут перестроен!', 'Оставлю у двери!', 'Одна звезда!'], gop: ['Мои семки!', 'Корыто мамино!', 'Мне тут как раз выходить!'] };

  // Трасса участка: события с расстоянием, на котором тележка с ними поравняется. go(с) — пауза в секундах
  function track(ai, br) {
    const T = [], L = SEC[ai] * 60 * (vel(ai, 0) + vel(ai, 1)) / 2; let d = 0; const v = () => vel(ai, d / L), go = s => { d += s * 57 * v(); }, p = (k, z, o) => { T.push({ k, z, at: d, ...o }); };
    const coins = (z, n, y = 14) => { for (let i = 0; i < n; i++) T.push({ k: 'coin', z, at: d + i * 26, y }); }, foes = (kind, side, z = 35) => p('foe', z, { kind, side });
    const side = (k, sec, o) => T.push({ k, z: -5, at: d + sec * 57 * v(), ...o }), glass = () => p('glass', 41); // side — обочина: на ходу не мешает
    const ramp = z => { p('ramp', z); side('judges', 1.75); const q = v(); for (let i = 1; i < 8; i++) { const t = i * 7; T.push({ k: 'coin', z, at: d + 26 + q * t, y: 16 + 8 * t - .16 * t * t }); } }, any = () => [12, 35, 58][ri(0, 2)];
    if (ai === 0) {
      go(2.2); p('tip', 0, { s: TOUCH ? 'СТИК: ВВЕРХ И ВНИЗ' : 'ВВЕРХ И ВНИЗ: ОБЪЕЗЖАЙ' }); go(1.6); p('box', 35); go(.5); coins(12, 6); coins(58, 6); go(1.7); p('pit', 58); p('pit', 35); side('aunt', .7); side('sloth', 1.9, { s: 'Идите, я догоню.' });
      go(1.4); foes('scoot', -1); p('tip', 0, { s: '{a}: БИТЬ ГИТАРОЙ' }); go(2.6); p('tip', 0, { s: '{b}: ПРЫГАТЬ!' }); go(1.4); p('bar', 35); go(1.5); coins(35, 7); go(1.2); glass(); go(1.5); foes('gop', 1, 20); side('cam', .8); go(1.8); p('gran', 35, { dir: 1 }); p('puddle', 58); go(1.7);
      p('tip', 0, { s: 'ТРАМПЛИН! {a} В ПОЛЁТЕ: ТРЮК' }); go(.9); ramp(35); go(2.4); foes('scoot', -1, 55); foes('gop', 1, 15); go(2); p('box', 14); p('box', 58); p('lunch', 35); go(.5); p('bottle', 35);
    } else if (ai === 1) {
      go(1.2); foes('scoot', -1); go(1.2); p('pit', 35); go(1.5); p('tip', 0, { s: 'РАЗВИЛКА! ВЫБИРАЙ' }); p('forkSign', 35); go(1.6); p('fork', 35, { len: 2.6 * 60 * v() }); go(.4); coins(12, 7); coins(58, 7); go(2.2); side('sloth', .6, { s: 'Я не спешу.' }); p('tunnel', 0, { len: 1000, to: 'branch' }); go(2.7);
      if (br === 0) { // рынок: ящики, бабки, огурцы
        coins(35, 5); go(.7); p('box', 12); p('box', 35); go(1.2); p('gran', 50, { dir: -1 }); go(1.3); p('pickle', 0, { n: 3 }); foes('scoot', 1); go(1.9); p('box', 58); p('box', 35); go(1.1); p('gran', 20, { dir: 1 }); p('flask', 58); go(.7); p('bottle', 14); go(.7); foes('scoot', -1); foes('gop', 1); go(1.3); glass(); go(1.6); p('pickle', 0, { n: 3 }); go(1.6); ramp(any()); go(2.2); foes('scoot', -1); side('cam', .4); go(1.3); p('box', 12); p('gran', 50, { dir: -1 }); go(1.5); p('bar', 35); go(1.3); coins(35, 6);
      } else { // дворы: ямы, бельё, трамплины
        ramp(35); go(1.9); foes('gop', -1); go(1); p('pit', 14); p('pit', 58); go(1.2); p('rope', 35); go(.6); p('bottle', 12); go(.6); p('pit', 35); go(1.1); foes('gop', 1); p('puddle', 58); go(1.4); p('bar', 35); go(1.3); glass(); p('flask', 12); go(1.6); foes('scoot', -1); foes('gop', 1); side('cam', .3); go(1.3); p('rope', 35); go(.9); p('gran', 35, { dir: 1 }); go(1.5); ramp(58); go(2.2); p('bar', 35); go(1.3); coins(35, 6);
      }
    } else {
      go(.4); p('tunnel', 0, { len: 900, to: 'road' }); go(2.6); foes('scoot', 1); p('box', 35); go(1.7); p('barrel', 0); go(2.4); p('pit', 12); go(1.5); p('bar', 35); go(1.7); p('box', 58); p('box', 35); go(1.3); foes('scoot', -1); go(1.5); p('gran', 35, { dir: -1 }); go(1.6); p('lunch', 14); p('pit', 50); go(.8); p('bottle', 35); go(.8); ramp(35); go(2.4); foes('gop', 1); side('sloth', .5, { s: 'Вы опять сзади?' }); go(1.6); glass(); go(1.7); p('pit', 35); p('pit', 58); foes('scoot', -1); go(1.5); p('bar', 35); go(1.4); coins(35, 8); go(1.3);
      p('tip', 0, { s: 'МОСТА НЕТ! ДЕРЖИСЬ!', nik: 'Где мост?!' }); go(1.3); p('mega', 35); T.push({ k: 'lunch2', z: -5, at: d + 310 }); T.push({ k: 'gap', z: 35, at: d + 66, len: 190 }); const q = v(); for (let i = 1; i < 11; i++) { const t = i * 5; T.push({ k: 'coin', z: 35, at: d + q * t - 24, y: 40 + 8.6 * t - .16 * t * t }); } go(2.8);
    }
    T.len = Math.max(L * .6, d + v() * 40); T.sort((a, b) => a.at - b.at); return T;
  }
  function cartOn(W, ai) {
    const F = W.flags; F.bot = Math.max(F.bot === undefined ? MAXB : F.bot, W.arenaFalls ? 5 : 0);
    W.ride = { ai, s: 0, cam: F.cam || 0, v: 2, x: CART, cz: 35, vz: 0, cy: 0, vy: 0, bot: F.bot, list: track(ai, F.br || 0), i: 0, obs: [], inv: 60, bg: ai === 2 ? F.bg || 'road' : 'road', skid: 0, tricks: 0, ghost: 0, sq: 0, tip: null, barrel: null, lost: [], near: 0 };
    W.ents = W.ents.filter(e => e.team === 'h'); W.shots = [];
    for (const h of W.heroes) Object.assign(h, { fixed: true, noStagger: true, noShadow: true, carry: null, hold: null, st: 'walk', atk: null, combo: 0, y: FEET, draw: drawRider, face: h.n ? -1 : 1, was: {}, onHit: riderHit });
    place(); banner(['ДОВЕЗИ БУТЫЛКИ!', 'ТРЕТЬ ПУТИ! ВСЕ КОЛЁСА ТУТ', 'ТОРМОЗОВ НЕТ!'][ai], 80);
  }
  function riderHit(m) { const R = W.ride; if (W.ended || (R.inv > 0 && !m.force)) return false; if (!m.force) { R.inv = 48; if (rng() < .5) lose(1); R.v *= .85; } }
  function lose(n) { const R = W.ride, was = R.bot; for (let i = 0; i < n && R.bot > 0; i++) { R.bot--; R.lost.push({ x: R.x - 6 + i * 8, z: R.cz, y: 40 + R.cy, vx: -1.5 - rng(), vy: 3.6 + rng(), t: 0 }); } if (was > R.bot) pop('-' + (was - R.bot), R.x, R.cz, '#a8e8c0', 84); }
  function crash(txt, dmg, n = 1) {
    const R = W.ride; if (R.inv > 0 || W.ended || !riders().length) return false; if (W.soloT > 0) { pop('ДРРЫНЬ!', R.x + 30, R.cz, '#ff7ac0'); return false; }
    R.inv = 75; lose(n); R.v *= .6; R.sq = 10; shake(7); Sound.sfx.slam(); Sound.sfx.crash2(); if (txt) pop(txt, R.x + 24, R.cz, '#ff7a5a', 80);
    for (const h of riders()) { h.inv = 0; hurt(h, { dmg: dmg * .72 * (W.heroes.length > 1 ? .8 : 1), dir: -1, stop: 7, heavy: true, type: 'zone', force: true, kb: 2.4 }); if (live(h)) h.inv = 60; } return true;
  }
  function reward(n, s, col) { const R = W.ride; W.coins += Math.round(n * W.mods.coin); if (s) pop(s, R.x + 10, R.cz, col || '#ffd84a', 88 + (R.near++ % 4) * 11); }
  function place() { const R = W.ride, two = W.heroes.length > 1; for (const h of W.heroes) if (h.fixed && h.st !== 'fall' && h.st !== 'down') { h.x = R.x + (two ? (h.n ? -17 : 11) : -1); h.z = R.cz - (h.n ? .4 : .2); h.y = R.cy + FEET; h.vx = h.vz = h.vy = 0; } }
  const padOf = h => h.auto || pads[h.n] || pads[0], press1 = (h, H, K, k) => { const was = h.was[k]; h.was[k] = H[k]; return K[k] || (H[k] && !was); }; // в замедлении движок теряет нажатия — ловим и по удержанию

  function cartStep(W) {
    const R = W.ride, F = W.flags; if (!R) return; const rd = riders(), drv = rd[0], T = R.list, goal = !drv || W.ended ? 0 : vel(R.ai, R.s / T.len) * (R.cling ? .84 : 1);
    R.v = near(R.v, goal, W.ended ? .06 : drv ? .035 : .12); R.s += R.v; R.cam += R.v; F.cam = R.cam; for (const k of ['inv', 'sq', 'ghost', 'skid']) if (R[k] > 0) R[k]--; if (R.tip && --R.tip.n <= 0) R.tip = null; if (R.photo && --R.photo.n <= 0) R.photo = null;
    // руль и прыжок
    if (W.ended && W.endT === 60 && !R.bot && rd[0]) sayUp(rd[0], 'Зато легко ехалось.', 130);
    if (drv && !W.ended) {
      const P = padOf(drv), dz = (P.held.d ? 1 : 0) - (P.held.u ? 1 : 0); R.vz = near(R.vz, dz * 2.05, R.cy > 0 ? .08 : R.skid ? .045 : .24); if (R.skid && R.skid % 8 === 0) splash(R.x - 20, R.cz); if (R.push) { R.vz += R.push; R.push = 0; }
    } else R.vz = near(R.vz, 0, .2);
    const isl = R.obs.find(o => o.k === 'fork' && o.on && o.at + o.len > R.s - 40); R.cz = clamp(R.cz + R.vz, 4, 66); if (isl) R.cz = isl.br ? Math.max(R.cz, 50) : Math.min(R.cz, 20); if (R.cz === 4 || R.cz === 66) R.vz = 0;
    if (R.cy > 0 || R.vy > 0) { R.cy += R.vy; R.vy -= .32; if (R.big && Math.abs(R.vy) < .17) slowmo(R.big > 1 ? 70 : 34); if (R.cy <= 0) land(); }
    if (W.t % 7 === 0 && R.cy <= 0 && R.v > 3) puff(R.x - 34, R.cz + 3, 0, 1); if (W.t % 24 === 0 && R.cy <= 0 && R.v > 1) Sound.sfx.tick();
    // события трассы появляются заранее, чтобы успели загореться знаки
    while (R.list[R.i] && R.list[R.i].at - R.s < VW - CART + 70 * R.v + 120) R.obs.push({ ...R.list[R.i++], t: 0, v: ri(0, 2) });
    R.cling = 0; for (const o of R.obs.slice()) stepOb(o, R, F); R.obs = R.obs.filter(o => !o.gone && o.at + (o.len || 0) - R.s > -CART - 120);
    for (const b of R.lost) { b.t++; b.x += b.vx - R.v * .5; b.y += b.vy; b.vy -= .3; if (b.y <= 0 && !b.d) { b.d = 1; fx('smash', b.x, 4, b.z, 14, { name: 'bottle' }); Sound.sfx.crash2(); } } R.lost = R.lost.filter(b => !b.d);
    if (R.barrel) stepBarrel(R); place();
    for (const h of W.heroes) { if (!live(h) && h.fixed) { h.fixed = false; h.noShadow = false; h.vx = -2.2; } if (!live(h) && h.st === 'down' && R.v > .3) h.x = Math.max(24, h.x - R.v * .5); }
    if (!W.ended && W.lock && W.lock.hold && R.s >= R.list.len && drv) { R.barrel = null; for (const e of W.ents) if (e.team === 'e') wipe(e, 0); W.lock.hold = false; F.bg = R.bg; F.bot = R.bot; if (R.ai === 2) { F.paid = R.bot * 8; W.coins += F.paid; } }
  }
  const splash = (x, z) => { for (let i = 0; i < 4; i++) fx('drop', x + rng() * 30, 4 + rng() * 8, z, 12, { vx: -3, vy: 1 }); };
  function land() {
    const R = W.ride, big = R.big; R.cy = 0; R.vy = 0; R.big = 0; R.sq = 8; Sound.sfx.land(); puff(R.x, R.cz, 0, big ? 8 : 4); if (!big) return; shake(big > 1 ? 10 : 6); Sound.sfx.stomp(); fx('ring', R.x, 0, R.cz, 18);
    for (const e of W.ents) if (e.team === 'e' && live(e) && Math.abs(e.x - R.x) < 110) wipe(e, 1); R.lastTr = R.tricks; if (R.tricks) reward(R.tricks * 4, R.tricks > 2 ? 'ВИРТУОЗ!' : 'ЧИСТО СЕЛ!', '#ff7ac0'); R.tricks = 0; if (big > 1) { banner('ДОЛЕТЕЛИ!', 70, '#a8e85c'); Sound.sfx.cheer(); R.barrel = null; }
  }
  const obX = (o, R) => CART + o.at - Math.floor(R.s), shear = z => (z - 35) * .4;
  function stepOb(o, R, F) {
    o.t++; const x = obX(o, R), dx = o.at - R.s; if (o.k === 'gran' && !o.hit) o.zz = clamp(o.z - o.dir * dx / Math.max(2, R.v) * .32, 0, 70);
    switch (o.k) {
      case 'tip': if (dx <= 60) { R.tip = { s: o.s, n: 110 }; o.gone = true; } return;
      case 'foe': if (dx <= 0) { o.gone = true; if (!W.mercy || rng() < .6) chaser(o.kind, o.side, o.z); } return;
      case 'pickle': if (dx > 0) { o.t = 25; return; } if (o.t % 26 === 0) { const z = o.n % 2 ? R.cz : clamp(R.cz + ri(-24, 24), 6, 64); shot({ x: VW + 24, z, y: 44, vx: -3.7 - R.v * .22, dmg: 8, name: 'pickle', spin: 1, r: 10, team: 'e', step: s => { if (s.back && !s.told) { s.told = 1; reward(5, 'СОЛЁНЫЙ УДАР!', '#a8e85c'); } } }); Sound.sfx.throw(); if (--o.n <= 0) o.gone = true; } return;
      case 'barrel': if (dx <= 0) { o.gone = true; R.barrel = { x: -70, z: R.cz, st: 'follow', t: 0, a: 0 }; banner('ОГУРЕЧНАЯ БОЧКА!', 90, '#ff7a5a'); Sound.sfx.rumble(); shake(6); } return;
      case 'judges': if (o.n === undefined && dx < 150) { o.n = R.big ? R.tricks : R.lastTr || 0; Sound.sfx.pick(o.n * 3); } return;
      case 'cam': if (dx <= 0 && !o.hit) { o.hit = 1; flash('#ffffff', 8); Sound.sfx.key(); R.photo = { n: 170, v: Math.round(R.v * 14), f: R.cy > 10 ? 118 : 11 }; } return;
      case 'glass': if (o.slip && !o.hit && --o.slip === 0) { o.hit = 1; shatter(o, x); o.say = glassSay(); } break; // грузчики расслабились и уронили сами
      case 'fork': if (!o.on && dx <= 40) { o.on = 1; o.br = F.br = R.cz < 35 ? 0 : 1; R.list = track(1, o.br); pop(o.br ? 'ЧЕРЕЗ ДВОРЫ!' : 'ЧЕРЕЗ РЫНОК!', R.x, R.cz, '#fff4dc', 90, 80); Sound.sfx.flip(); } return; // начало трассы у веток общее, поэтому R.i остаётся верным
      case 'tunnel': if (!o.sw && x < -10) { o.sw = 1; R.bg = o.to === 'road' ? 'road' : F.br ? 'yard' : 'market'; Sound.sfx.door(); } return;
      case 'mega': if (dx < 30 && !o.hit && riders().length) { o.hit = 1; R.big = 2; R.vy = 8.6; R.cy = 22; R.cz = clamp(R.cz, 8, 62); Sound.sfx.boing(); Sound.sfx.cheer(); flash('#fff4dc', 6); W.ban = null; R.tip = null; } return;
      case 'coin': case 'lunch': case 'flask': case 'bottle': if (Math.abs(dx) < 26 && Math.abs(o.z - R.cz) < 13 && Math.abs((o.y || 14) - R.cy - 20) < 34 && riders().length) { o.gone = true; if (o.k === 'coin') { W.coins += Math.round(5 * W.mods.coin); Sound.sfx.pick(W.coins / 5 % 8); } else { Sound.sfx.item(); if (o.k === 'bottle') { R.bot = Math.min(MAXB, R.bot + 2); pop('+2', R.x, R.cz, '#a8e8c0', 84); } else if (o.k === 'lunch') for (const h of riders()) heal(h, 35); else riders()[0].flasks = Math.min(5, riders()[0].flasks + 1); } } return;
      case 'rope': if (!o.hit && Math.abs(dx) < 14 && R.cy > 12) { o.hit = 1; R.ghost = 230; Sound.sfx.charm(); pop('У-У-У-У!', R.x, R.cz, '#ffffff', 90, 70); for (const e of W.ents) if (e.team === 'e' && live(e)) { sayUp(e, 'ПРИВИДЕНИЕ!', 60); e.mode = 'flee'; e.t = 0; } } return;
    }
    const q = COL[o.k]; if (!q || o.hit) return; const z = o.zz === undefined ? o.z : o.zz, ddx = dx + (o.k === 'bar' ? shear(R.cz) : 0), inX = Math.abs(ddx) < 24 + q[0] * .8, dz = Math.abs(z - R.cz), inZ = dz < 6 + q[1], alive = riders().length > 0;
    // погоня тоже собирает препятствия
    if (o.k !== 'ramp') for (const e of W.ents) if (e.team === 'e' && live(e) && e.mode !== 'cling' && e.y < 6 && !(o.sm && o.sm.has(e.id)) && Math.abs(x + (o.k === 'bar' ? shear(e.z) : 0) - e.x) < 10 + q[0] * .6 && Math.abs(z - e.z) < q[1] + 1) { (o.sm = o.sm || new Set()).add(e.id); if (o.k === 'bar' && e.hop) { e.y = .1; e.vy = 4.6; continue; } wipe(e, 1); reward(5, 'САМ НАЕХАЛ!'); if (o.k === 'box') breakBox(o); if (o.k === 'glass') { o.hit = 1; shatter(o, x); o.say = glassSay(); return; } }
    if (!inX || !alive || o.gone) return;
    if (inZ && R.cy < q[2]) {
      if (o.k === 'ramp') { if (dx < 14) { o.hit = 1; R.big = 1; R.vy = 8; R.cy = Math.max(R.cy, 8); R.tricks = 0; Sound.sfx.boing(); pop('ЙУ-ХУ-У!', R.x, R.cz, '#ffd84a', 90); } return; }
      o.hit = 1; if (o.k === 'puddle') { R.skid = 70; Sound.sfx.dash(); splash(R.x, R.cz); pop('ЗАНОС!', R.x, R.cz, '#7cc0e8', 84); } else if (o.k === 'pit') { if (crash('ЯМА!', 18)) { R.vy = 3; R.cy = .1; } } else if (o.k === 'box') { crash('ХРЯСЬ!', 15); breakBox(o); } else if (o.k === 'glass') { crash('', 8); shatter(o, x); o.say = glassSay(); } else if (o.k === 'bar') { crash('БАМ!', 20, 2); o.br = 1; Sound.sfx.clank(); } else { crash('', 18); o.say = 'Я на пенсии, мне можно!'; Sound.sfx.clank(); R.vz = R.cz < z ? -2.4 : 2.4; }
    } else if (!o.nm && dx < -4 && R.inv <= 0 && ((inZ && R.cy >= q[2]) || (dz < 11 + q[1] && o.k !== 'ramp' && o.k !== 'puddle'))) { o.nm = 1; reward(2, pick(['ВПРИТЫК!', 'ОП-ПА!', 'ФУ-УХ!']), '#c4f4ff'); if (o.k === 'gran') o.say = 'А поздороваться?!'; if (o.k === 'glass') { o.say = 'Фух! Целое!'; o.slip = 24; } for (const h of riders()) h.courage = Math.min(100, h.courage + 4); }
  }
  const glassSay = () => ['Третье за день!', 'Четвёртое!', 'Пятое. Ухожу.'][W.flags.glassN = (W.flags.glassN === undefined ? 0 : W.flags.glassN + 1)] || ''; // дальше молчат
  function shatter(o, x) { Sound.sfx.crystal(); Sound.sfx.crash2(); shake(4); pop('ВДРЕБЕЗГИ!', x, o.z, '#c4f4ff', 70); for (let i = 0; i < 18; i++) fx(shard, x + rng() * 20 - 10, 10 + rng() * 40, 26 + rng() * 30, 26, { vx: rng() * 3 - 2.5, vy: rng() * 2.4 - 1 }); }
  function shard(x, y, k, f) { c.fillStyle = f.t & 2 ? '#ffffff' : '#a8e0f4'; c.fillRect(Math.round(x), Math.round(y + k * k * 30), 3, 3); }
  function breakBox(o) { o.hit = 1; o.gone = true; const x = obX(o, W.ride); for (let i = 0; i < 4; i++) fx('smash', x - 14 + i * 10, 8 + i * 7, o.z, 18, { vx: 1.5 + i * .4 }); }
  // Преследователи: движением занимаемся сами (fixed), урон идёт через общий hurt()
  function chaser(kind, side, z) {
    if (foes().length >= (W.heroes.length > 1 ? 4 : 3)) return; const e = addEnt({ kind: 'chaser', ck: kind, variant: ri(0, 2), x: side < 0 ? -50 : VW + 50, z, hp: Math.round((kind === 'scoot' ? 22 : 26) * [.8, 1, 1.2][W.diff]), w: 13, ht: 46, side, mode: 'come', cd: 50, fixed: true, coins: 2, hop: rng() < .5, step: stepChaser, draw: drawChaser, face: side < 0 ? 1 : -1, onSolo: q => wipe(q, 1), onDead: q => { wipe(q, 1); return false; } });
    if (rng() < .7) sayUp(e, pick(JOIN[kind]), 90); Sound.sfx.dash();
  }
  function wipe(e, pay) { if (e.gone || e.st === 'fall') return; e.hp = 0; e.st = 'fall'; e.t = 0; e.vx = -1.2; e.vy = 4; e.y = Math.max(.1, e.y); e.mode = 'out'; if (!pay) return; W.kos++; Sound.sfx.pop(); sayUp(e, pick(WIPE[e.ck]), 70); const R = W.ride; for (let i = 0; i < e.coins; i++) R.obs.push({ k: 'coin', z: clamp(R.cz + ri(-6, 6), 6, 64), at: R.s + 190 + i * 26, y: 14, t: 0 }); }
  function stepChaser(e) {
    const R = W.ride, h = riders()[0]; e.t++; if (e.cd > 0) e.cd--; e.face = e.mode === 'flee' ? -1 : e.x < R.x ? 1 : -1;
    if (e.st === 'fall') { e.x += e.vx - R.v * .55; e.y += e.vy; e.vy -= .34; if (e.y <= 0) { e.y = 0; if (e.t < 60) { e.vy = 2.6; puff(e.x, e.z, 0, 3); Sound.sfx.land(); } } if (e.x < -70 || e.t > 160) e.gone = true; return; }
    if ((e.y > 0 || e.vy > 0) && e.mode !== 'cling') { e.y += e.vy; e.vy -= .32; if (e.y <= 0) { e.y = 0; e.vy = 0; } }
    if (e.st === 'dance') { wipe(e, 1); return; } if (e.st === 'dizzy') e.st = 'hurt';
    if (e.st === 'hurt') { e.x += e.vx * 1.4; e.vx *= .9; if (e.t > (e.stun || 16)) { e.st = 'walk'; e.mode = 'come'; e.cd = 24; } return; }
    const sx = e.side < 0 ? R.x - 74 : R.x + 78, spd = [.8, 1, 1.2][W.diff], busy = W.ents.some(q => q !== e && q.team === 'e' && live(q) && q.side === e.side && q.mode !== 'come'), px = busy ? e.side * 44 : 0;
    switch (e.mode) {
      case 'come': e.x += clamp((sx + px - e.x) * .06, -4.2, 4.2); e.z = near(e.z, clamp(R.cz, 5, 65), .85 * spd); if (h && e.cd <= 0 && !busy && Math.abs(e.x - sx) < 14 && Math.abs(e.z - R.cz) < 12 && R.cy < 5) { e.mode = 'wind'; e.t = 0; Sound.sfx.key(); } break;
      case 'wind': e.x += e.side * .25; e.z = near(e.z, R.cz, .5); if (e.t > [48, 38, 32][W.diff]) { e.mode = 'lunge'; e.t = 0; Sound.sfx.throw(); } break;
      case 'lunge': e.x -= e.side * 5; if (Math.abs(e.x - R.x) < 46 && Math.abs(e.z - R.cz) < 14 && R.cy < 18 && h) { hurt(h, { dmg: e.ck === 'scoot' ? 9 : 11, dir: -e.side, stop: 4, type: 'melee' }); if (e.ck === 'gop') { R.push = (R.cz > e.z ? 1 : R.cz < e.z ? -1 : rng() < .5 ? 1 : -1) * 2.6; pop('ТАРАН!', R.x, R.cz, '#ff7a5a', 84); } e.mode = 'cling'; e.t = 0; } else if (Math.abs(e.x - R.x) < 8 || e.t > 24) { e.mode = 'come'; e.t = 0; e.cd = 60; } break;
      case 'cling': R.cling = 1; e.x = near(e.x, R.x + e.side * 40, 5); e.z = R.cz + .5; e.y = R.cy; if (e.t % [150, 120, 90][W.diff] === 0 && h) { if (R.bot) { lose(1); pop('ЦАП!', e.x, e.z, '#ff7a5a', 74); Sound.sfx.item(); } else hurt(h, { dmg: 4, dir: -e.side, stop: 2 }); } break;
      case 'flee': e.x += e.side < 0 ? -2.6 : -4; if (e.x < -60) { e.gone = true; W.kos++; } break;
    }
  }
  function stepBarrel(R) { // катится сзади, краснеет линия — и бросок вперёд; кончается в реке
    const b = R.barrel; b.t++; b.a += .16; if (b.st === 'gap') { b.y -= b.t * .5; if (b.t > 40) R.barrel = null; return; }
    const g = R.obs.find(o => o.k === 'gap'); if (g && obX(g, R) < b.x + 10) { b.st = 'gap'; b.t = 0; b.y = 0; pop('ПЛЮХ!', Math.max(40, b.x), 40, '#7cc0e8', 60, 80); for (let i = 0; i < 14; i++) fx('drop', b.x + rng() * 40, 10, 30 + rng() * 30, 34, { vx: rng() * 3 - 2, vy: 2 + rng() * 3 }); return; }
    if (b.st === 'follow') { b.x = near(b.x, 16, 1.4); b.z = near(b.z, R.cz, .75); if (b.t > [170, 130, 105][W.diff] && b.x > 10 && !(g && g.at - R.s < 420)) { b.st = 'aim'; b.t = 0; Sound.sfx.rumble(); } } else if (b.st === 'aim') { b.x = near(b.x, 2, .5); if (b.t % 16 === 1) Sound.sfx.key(); if (b.t > [66, 54, 46][W.diff]) { b.st = 'charge'; b.t = 0; Sound.sfx.dash(); } }
    else if (b.st === 'charge') { b.x += 7.5; if (b.x > R.x + 60) { b.st = 'back'; b.t = 0; } } else { b.x = near(b.x, 16, 3.4); if (b.x <= 16) { b.st = 'follow'; b.t = 0; } }
    if (b.st === 'charge') { if (W.t % 3 === 0) puff(b.x - 20, b.z, 0, 1); if (Math.abs(b.x - R.x) < 54 && Math.abs(b.z - R.cz) < 17 && R.cy < 36) crash('БУЛТЫХ!', 24, 2); }
    for (const e of W.ents) if (e.team === 'e' && live(e) && e.mode !== 'cling' && Math.abs(e.x - b.x) < 38 && Math.abs(e.z - b.z) < 18) { wipe(e, 1); reward(5, 'ЗАСОЛИЛИ!', '#a8e85c'); }
  }
  // Удары с тележки. Направление: зажатая сторона или ближайшая цель; второй игрок прикрывает тыл
  function cartHero(h, H, K) {
    const R = W.ride; if (!R) return; if (h.st === 'getup' && live(h)) h.st = 'walk'; if (!live(h) || h.st === 'fall' || h.st === 'down' || h.st === 'ko') return; if (!h.fixed) Object.assign(h, { fixed: true, noShadow: true }); if (W.ended) return true; if (h.st === 'solo') return;
    h.st = 'walk'; const a = press1(h, H, K, 'a') || h.buf > 0, b = press1(h, H, K, 'b'), f3 = press1(h, H, K, 'c'); if (b && R.cy <= 0) { R.vy = 5.4; R.cy = .1; Sound.sfx.jump(); }
    if (f3 && !h.dr && !h.atk) { if (h.courage >= 100 && !H.d) { solo(h); return; } if (h.flasks > 0 && h.hp < h.max) { h.flasks--; h.dr = 1; Sound.sfx.drink(); } else Sound.sfx.dead(); }
    if (h.dr && ++h.dr > 34) h.dr = 0; if (h.dr === 22) heal(h, Math.round(W.mods.heal)); if (h.cT > 0) h.cT--; else h.combo = 0;
    if (h.trT > 0) { h.trT--; return true; } if (a && R.big && R.cy > 14) { h.trT = 14; h.buf = 0; R.tricks++; h.trick = (h.trick || 0) + 1; if (h.trick === 2) sayUp(h, 'Меня укачивает!', 80); h.courage = Math.min(100, h.courage + 5); Sound.sfx.strum(true, R.tricks * 3); pop(['СОЛЬНИК!', 'ПРИСЕЛ!', 'БОЧКА!', 'НА ЗУБАХ!'][h.trick % 4], R.x + (R.tricks % 2 ? 84 : -76), R.cz, '#ff7ac0', Math.min(130, R.cy + 40)); return true; }
    if (a && !h.dr && (!h.atk || h.atk.t > 11)) {
      h.buf = 0; let f = h.face, best = 120; for (const e of W.ents) if (e.team === 'e' && live(e)) { const d = Math.abs(e.x - h.x) + Math.abs(e.z - h.z); if (d < best) { best = d; f = e.x < h.x ? -1 : 1; } } for (const s of W.shots) if (s.team === 'e' && Math.abs(s.x - h.x) < 110 && Math.abs(s.z - h.z) < 14) f = Math.sign(s.x - h.x) || 1; if (best > 90 && R.obs.some(o => o.k === 'box' && !o.hit && o.at - R.s > 0 && o.at - R.s < 120 && Math.abs(o.z - R.cz) < 18)) f = 1;
      h.face = h.n ? -1 : H.l ? -1 : H.r ? 1 : f; const n = h.combo = (h.combo || 0) % 3 + 1; h.atk = { t: 0, n }; h.seen = {}; h.cT = 40; Sound.sfx.throw();
    } else if (!h.atk && !h.n) h.face = 1;
    if (h.atk) {
      const q = h.atk, k = q.n === 3; q.t++; if (q.t >= 5 && q.t <= 10) { if (strike(h, { box: [-10, 66], y: [-30, 46], dz: 17, dmg: k ? 20 : 12, kb: 2.4, stun: 22, stop: k ? 8 : 4, heavy: true })) h.cT = 50;
        for (const o of R.obs) if (o.k === 'box' && !o.hit && Math.abs(o.z - R.cz) < 20) { const d = (obX(o, R) - h.x) * h.face; if (d > -10 && d < 74) { breakBox(o); reward(5, 'РАСПАКОВКА!'); hitstop(3); Sound.sfx.crash2(); } } for (const o of R.obs) if (o.k === 'glass' && !o.hit && Math.abs(o.z - R.cz) < 24) { const d = (obX(o, R) - h.x) * h.face; if (d > -10 && d < 70) { o.hit = 1; shatter(o, obX(o, R)); o.say = glassSay(); hitstop(3); } } } if (q.t > 19) h.atk = null;
    } return true;
  }
  // --- Рисование спуска ---
  const xform = (R, f) => { c.save(); c.translate(R.x, Math.round(FLOOR + R.cz - R.cy)); c.rotate(clamp(R.cy > 2 ? -R.vy * .045 : 0, -.32, .32) + (R.skid ? Math.sin(R.skid * .35) * .09 : 0)); if (R.sq) c.scale(1 + R.sq * .01, 1 - R.sq * .014); f(); c.restore(); };
  function drawRider(h, x, y) {
    const R = W.ride; if (!h.fixed || !R) return drawHero2(h, x, y); let f = 0; const q = h.atk;
    if (W.ended) f = R.bot ? 120 : W.endT < 60 ? 11 : 0; else if (h.st === 'solo') f = h.t < 34 ? 118 : 119; else if (h.trT > 0) f = [118, 119, 123, 106][h.trick % 4]; else if (h.dr) f = 3; else if (R.inv > 45 && R.s > 60) f = 11; else if (q) f = q.t < 4 ? 103 : q.n === 1 ? 104 : q.n === 2 ? 105 : 106; else if (R.cy > 10) f = R.vy > 0 ? 9 : 10; else if (Math.abs(R.vz) > 1) f = 122;
    const bob = R.cy <= 0 && R.v > 1 ? (W.t >> 3) & 1 : 0, X = Math.round(h.x - R.x); xform(R, () => { drawHeroFrame(f, X, -FEET - bob, h.trT > 7 ? -h.face : h.face, h.n ? 'rock' : 'none'); if (R.ghost && !(R.ghost < 50 && (R.ghost >> 2) & 1)) { c.drawImage(Prop.get('blanket'), X - 19, -FEET - 48 - bob, 38, 34); for (const q of [1, 10]) { c.fillStyle = '#ffffff'; c.fillRect(X + q, -FEET - 38 - bob, 7, 8); c.fillStyle = INK; c.fillRect(X + q + 3, -FEET - 36 - bob, 3, 4); } } });
  }
  function drawChaser(e, x, y) {
    const a = enemyArt(e.ck, e.variant), gop = e.ck === 'gop', w = e.flash > 2, wob = Math.round(Math.sin(W.t * .5 + e.id) * .8); let l = gop ? a.extra.squat : a.walk, i = gop ? e.t >> 4 : e.t >> 2;
    if (e.st === 'fall') l = a.fall; else if (e.st === 'hurt') l = a.hurt; else if (e.mode === 'wind') { l = a.wind; i = e.t >> 4; } else if (e.mode === 'lunge' || e.mode === 'cling') { l = a.hit; i = e.mode === 'cling' ? e.t >> 4 : 1; } const im = l[i % l.length];
    if (e.st === 'fall') { c.save(); c.translate(x, y - 22); c.rotate(-Math.floor(e.t / 3) * .36); c.drawImage(im, -a.ax, -a.ay + 22); c.restore(); if (gop) { c.save(); c.translate(x + 28, y - 8); c.rotate(Math.floor(e.t / 3) * .5); c.drawImage(A.tub(), -31, -10); c.restore(); } return; }
    drawSpr(im, x, y + wob - (gop ? 5 : 0), a.ax, a.ay, e.face, w); if (gop) { c.drawImage(A.tub(), x - 31, y - 17 + wob); if (e.y <= 0 && W.t % 3 === 0) { c.fillStyle = '#ffd84a'; c.fillRect(x - 26 - shiver(12), y - 2, 3, 1); } }
    if (e.mode === 'wind' && (e.t >> 2) & 1) text(c, '!', x, y - 74, '#ff3a4a', { align: 'center', scale: 2, line: INK }); if (e.hp < e.max && e.hp > 0) bar(x - 12, y - 56, 24, 2, e.hp / e.max, '#ff5a4a');
  }
  function drawTunnel(o, x) { // арка под домом: за ней меняется улица
    const l = Math.max(0, x), r = Math.min(VW, x + o.len); if (r <= l) return; const R = (a, b, w, h, q) => { c.fillStyle = q; c.fillRect(a, b, w, h); }; c.save(); c.beginPath(); c.rect(l, 0, r - l, VH); c.clip(); R(l, 0, r - l, FLOOR, '#1c1826'); const i0 = Math.max(0, Math.floor((l - x) / 24) - 1);
    c.fillStyle = '#262032'; for (let j = 0; j < 15; j++) for (let i = x + i0 * 24 - (j & 1) * 12; i < r; i += 24) c.fillRect(i, 28 + j * 10, 22, 8); R(l, 0, r - l, 26, '#121018'); R(l, 24, r - l, 3, '#3a3444'); R(l, FLOOR, r - l, 92, '#2e2a38'); R(l, 248, r - l, 22, '#201c28'); for (let i = x + 20; i < r; i += 96) R(i, 212, 46, 3, '#6c6458');
    for (let i = x + 60; i < r; i += 150) { c.fillStyle = 'rgba(255,200,110,.10)'; c.beginPath(); c.moveTo(i, 40); c.lineTo(i + 60, 250); c.lineTo(i - 60, 250); c.fill(); R(i - 8, 36, 16, 5, '#ffe0a0'); } text(c, 'ЗДЕСЬ БЫЛ НИКИТА', x + 330, 110, '#e8417a', { scale: 2 }); text(c, 'СБАВЬ ЗВУК', x + 680, 90, '#5fe0e8', { scale: 2 }); R(x, 0, 12, FLOOR, '#4a4254'); R(x + o.len - 12, 0, 12, FLOOR, '#4a4254'); c.restore();
  }
  function drawGap(o, x) { // река вместо моста
    if (x > VW) return; const R = (a, b, w, h, q) => { c.fillStyle = q; c.fillRect(a, b, w, h); }; R(x, 150, o.len, 120, '#141c34'); R(x, 222, o.len, 48, '#2c4c84'); for (let i = 0; i < 14; i++) R(x + (i * 47 + W.t) % (o.len - 20), 226 + (i * 13) % 42, 14, 1, '#7cb4e0');
    for (const q of [x - 6, x + o.len - 6]) { R(q, 176, 12, 94, '#6c6476'); R(q, 176, 12, 3, '#8c8494'); } for (let i = 0; i < 5; i++) { R(x + 6, 184 + i * 17, 8 + (i * 7) % 14, 5, '#4a4458'); R(x + o.len - 20 - (i * 5) % 12, 190 + i * 16, 14 + (i * 5) % 12, 5, '#4a4458'); }
  }
  function cartBack(W) {
    const R = W.ride; if (!R) return bg('road', 0, W.t); bg(R.bg, Math.floor(R.cam), W.t); for (const o of R.obs) { const x = Math.round(obX(o, R)), y = FLOOR + o.z; if (o.k === 'tunnel') drawTunnel(o, x); else if (o.k === 'gap') drawGap(o, x); }
    for (const o of R.obs) { const x = obX(o, R); if (x < VW + 60) { if (o.k === 'pit') put(A.pit(), x, FLOOR + o.z); else if (o.k === 'puddle') put(A.puddle(), x, FLOOR + o.z); } }
    if (R.v > 4.6) { c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < Math.min(12, (R.v - 4.2) * 6); i++) c.fillRect(VW - (W.t * (13 + i % 5) + i * 137) % 620, 30 + (i * 53) % 215, 26 + i * 4, 1); }
    const b = R.barrel; if (b && b.st === 'aim') { c.globalAlpha = .25 + .2 * Math.sin(b.t * .5); c.fillStyle = '#ff3a4a'; c.fillRect(0, FLOOR + b.z - 13, VW, 26); c.globalAlpha = 1; for (let i = 0; i < 5; i++) text(c, '→', 70 + i * 70 + (b.t * 3) % 70, FLOOR + b.z - 4, '#ffd84a', { line: INK }); }
    if (riders().length) { c.globalAlpha = .4; c.fillStyle = INK; ell(R.x, FLOOR + R.cz, Math.max(16, 36 - R.cy * .14), 7); c.globalAlpha = 1; }
  }
  function drawBar(z, X, o) { // шлагбаум лежит вдоль глубины: рисуем ломтиками, чтобы тележка проезжала сквозь порядок слоёв
    const y = FLOOR + z, R = (a, b, w, h, q) => { c.fillStyle = q; c.fillRect(Math.round(a), Math.round(b), w, h); }; if (z === -4 || z === 72) { R(X - 5, y - 34, 10, 34, INK); R(X - 4, y - 33, 8, 32, '#d8483c'); R(X - 2, y - 38, 5, 5, (W.t >> 3) & 1 ? '#ffe45a' : '#7a2a20'); return; }
    R(X - 3, y, 6, 4, 'rgba(12,10,16,.3)'); if (o.br && Math.abs(z - 35) < 18) return; const k = o.br ? 8 : 0; R(X - 4, y - 26 + k, 8, 9, INK); R(X - 3, y - 26 + k, 6, 5, ((z + 4) >> 3) & 1 ? '#e83a40' : '#fff4dc'); R(X - 3, y - 21 + k, 6, 3, 'rgba(0,0,0,.25)');
  }
  function drawRope(i, X, o) { const y = FLOOR + i * 14, R = (a, b, w, h, q) => { c.fillStyle = q; c.fillRect(Math.round(a), Math.round(b), w, h); }; if (i === 0 || i === 5) { R(X - 3, y - 92, 6, 92, INK); R(X - 2, y - 91, 4, 90, '#8a6a4a'); } if (i < 5) for (let q = 0; q < 14; q += 2) R(X + q * .4, y - 88 + q, 2, 2, '#d8d0c0'); if (i && i < 5 && !(o.hit && i === 3)) c.drawImage(A.cloth(i), Math.round(X - 8), y - 87 + Math.round(Math.sin(W.t * .1 + i) * 1.5)); }
  function cartSprites(W) {
    const R = W.ride, L = []; if (!R) { // завязка: сидит в тележке, на третьей реплике показывает оторванный рычаг
      const h = W.heroes[0], last = talk.length === 1; L.push({ x: h.x + 78, z: h.z - 4, y: 0, draw(x, y) { const im = ART.sloth[(frame >> 5) & 1]; shadowAt(h.x + 78, h.z - 4, 13); shadowAt(h.x, h.z, 30); c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height)); } });
      L.push({ x: h.x, z: h.z + .3, y: 0, draw(x, y) { c.drawImage(A.cart(6, 0), Math.round(x) - 32, Math.round(y) - 36); if (!last) return; const X = Math.round(x) + 22, Y = Math.round(y) - 80 + ((frame >> 3) & 1); c.fillStyle = INK; c.fillRect(X - 1, Y - 1, 7, 28); c.fillRect(X - 3, Y - 7, 11, 10); c.fillStyle = '#c0c8d4'; c.fillRect(X + 1, Y, 3, 26); c.fillStyle = '#e83a40'; c.fillRect(X - 1, Y - 5, 7, 7); } }); return L; } const add = (z, x, draw) => L.push({ z, x, y: 0, draw });
    for (const o of R.obs) {
      const x = obX(o, R), Y = o.y || 0; if (o.k === 'fork') { for (let i = 0; i < o.len; i += 62) if (x + i > -70 && x + i < VW + 10) add(37, x + i, q => c.drawImage(A.island(), Math.round(q), FLOOR + 14)); continue; } if (x > VW + 110 || x < -140) continue;
      switch (o.k) {
        case 'coin': add(o.z, x, (X, y) => propAt('coin', X, y - Y, (W.t >> 3) & 3)); break;
        case 'lunch': case 'flask': case 'bottle': add(o.z, x, (X, y) => { shadowAt(X, o.z, 10); propAt(o.k, X, y - 8 + Math.sin(W.t * .12) * 3, 0, 1); }); break;
        case 'box': add(o.z, x, (X, y) => { shadowAt(X, o.z, 24); c.drawImage(A.box(1), X - 26, y - 26); c.drawImage(A.box(0), X, y - 25); c.drawImage(A.box(3), X - 14, y - 44); }); break;
        case 'pit': add(o.z + 12, x, (X, y) => c.drawImage(A.cone(), X - 42, y - 22)); break;
        case 'ramp': add(o.z - 4, x, (X, y) => { const im = A.ramp(58, 22, 26, 9); c.drawImage(im, X - 24, y + 17 - im.height); }); break;
        case 'mega': add(-1, x, X => { const im = A.ramp(104, 40, 74, 22); c.drawImage(im, X - 50, FLOOR + 74 - im.height); }); break;
        case 'gran': { const z = o.zz === undefined ? o.z : o.zz; add(z, x, X => { const y = FLOOR + z, a = enemyArt('tray', o.v), im = o.hit ? a.extra.guard[0] : a.walk[(o.t >> 3) & 3]; shadowAt(X, z, 14); drawSpr(im, X, y, a.ax, a.ay, -1); c.drawImage(A.bag(), X + 14, Math.round(y - 33)); if (o.say) bubble(X, y - 52, o.say); }); break; }
        case 'aunt': add(-4, x, X => { const y = 118, a = enemyArt('tray', 0); c.save(); c.beginPath(); c.rect(X - 40, 0, 80, y - 6); c.clip(); drawSpr(a.idle[(W.t >> 4) & 1], X, y + 12, a.ax, a.ay, -1); c.restore(); c.fillStyle = INK; c.fillRect(X - 34, y - 14, 68, 24); c.fillStyle = '#c8643c'; c.fillRect(X - 32, y - 12, 64, 20); c.fillStyle = '#f0a060'; c.fillRect(X - 32, y - 12, 64, 3); c.fillStyle = '#8a3c24'; for (let i = 0; i < 7; i++) c.fillRect(X - 28 + i * 9, y - 7, 3, 14); if (X < VW - 20 && X > 40) bubble(X, y - 42, 'Шапку надень!'); }); break;
        case 'lunch2': add(-4, x, X => { const a = enemyArt('loader', 1), y = FLOOR + 6; c.save(); c.beginPath(); c.rect(X - 40, y - 90, 80, 78); c.clip(); drawSpr(a.idle[(W.t >> 5) % a.idle.length], X, y, a.ax, a.ay, X > 200 ? -1 : 1); c.restore(); c.fillStyle = INK; c.fillRect(X - 26, y - 14, 52, 16); c.fillStyle = '#e8a03c'; c.fillRect(X - 24, y - 12, 48, 12); c.fillStyle = '#2a2430'; for (let i = 0; i < 4; i++) c.fillRect(X - 22 + i * 12, y - 12, 6, 12); propAt('lunch', X + 14, y - 14, 0); if (X < VW - 30) bubble(X, y - 60, 'Обед у нас!'); }); break;
        case 'sloth': add(-3, x, X => slothAt(X, o.s)); break;
        case 'judges': for (let i = 0; i < 3; i++) add(-4, x + i * 38, X => { const a = enemyArt('tray', i), y = FLOOR - 3; shadowAt(X, -3, 12); drawSpr(o.n >= 2 ? a.dance[(W.t >> 3) & 1] : a.idle[(W.t >> 4) & 1], X, y, a.ax, a.ay, -1); if (o.n === undefined) return; const m = SCORE[Math.min(3, o.n)][i], up = 70 + (o.n > 1 ? (W.t >> 3) & 1 : 0); c.fillStyle = INK; c.fillRect(X - 1, y - up + 14, 3, 16); c.fillRect(X - 13, y - up - 4, 26, 20); c.fillStyle = '#fff4dc'; c.fillRect(X - 11, y - up - 2, 22, 16); text(c, m, X, y - up + 2, '#d0386a', { align: 'center' }); }); break;
        case 'cam': add(-3, x, X => { const y = FLOOR; c.fillStyle = INK; c.fillRect(X - 3, y - 74, 6, 74); c.fillStyle = '#8c94a4'; c.fillRect(X - 2, y - 73, 4, 72); c.fillStyle = INK; c.fillRect(X - 17, y - 94, 34, 22); c.fillStyle = '#d8d0c0'; c.fillRect(X - 15, y - 92, 30, 18); c.fillStyle = INK; c.fillRect(X - 13, y - 90, 14, 14); c.fillStyle = o.hit ? '#5a5068' : (W.t >> 2) & 1 ? '#ffffff' : '#ff5a4a'; c.fillRect(X - 10, y - 87, 8, 8); c.fillStyle = '#ff5a4a'; c.fillRect(X + 6, y - 88, 5, 5); }); break;
        case 'glass': { const sad = o.hit; for (const [z, v, f] of [[24, 0, 1], [58, 2, 1]]) add(z, x + shear(z), X => { const b = enemyArt('loader', v), y = FLOOR + z; shadowAt(X, z, 16); drawSpr(sad ? b.hurt[0] : b.idle[(W.t >> 4) % b.idle.length], X, y, b.ax, b.ay, -f); if (z === 24 && o.say) bubble(X + 10, y - 66, o.say); }); if (!o.hit) add(41, x, X => { const x0 = X + shear(26) - 30, x1 = X + shear(56) + 2, y0 = FLOOR + 26, y1 = FLOOR + 56; c.fillStyle = 'rgba(176,232,250,.62)'; c.beginPath(); c.moveTo(x0, y0 - 62); c.lineTo(x1, y1 - 62); c.lineTo(x1, y1 - 12); c.lineTo(x0, y0 - 12); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.moveTo(x0 + 3, y0 - 40); c.lineTo(x1 - 3, y1 - 50); c.moveTo(x0 + 3, y0 - 32); c.lineTo(x1 - 3, y1 - 42); c.stroke(); }); break; }
        case 'bar': for (let z = -4; z <= 72; z += 4) add(z, x + shear(z), X => drawBar(z, X, o)); break;
        case 'rope': for (let i = 0; i < 6; i++) add(i * 14, x + shear(i * 14), X => drawRope(i, X, o)); break;
        case 'forkSign': add(-2, x, X => { c.fillStyle = INK; c.fillRect(X - 3, 100, 6, 80); c.fillStyle = '#8c94a4'; c.fillRect(X - 2, 100, 4, 78); for (const [s, y, q] of [['↑ РЫНОК', 88, '#2c7c5c'], ['↓ ДВОРЫ', 108, '#2c5c9c']]) { c.fillStyle = INK; c.fillRect(X - 42, y, 84, 18); c.fillStyle = q; c.fillRect(X - 40, y + 2, 80, 14); text(c, s, X, y + 5, '#ffffff', { align: 'center' }); } });
      }
    }
    if (W.ended && W.endT > 24) { add(-3, 356, X => slothAt(X, scene === Brawl && talk.length || !R.bot ? '' : 'Долго вы.')); if (!talk.length) R.wh = 0; else if (talk[0].who === 'sloth') R.wh = Math.min(150, (R.wh || 0) + 1); if (R.wh) add(69, 0, () => wheelIn(R.wh)); }
    if (riders().length || R.v > .4) add(R.cz + .3, R.x, () => { xform(R, () => c.drawImage(A.cart(Math.ceil(R.bot / 2), Math.floor(R.cam / 9) & 1), -32, -41)); });
    for (const b of R.lost) add(b.z + 1, b.x, X => { c.save(); c.translate(Math.round(X), Math.round(FLOOR + b.z - b.y)); c.rotate(Math.floor(b.t / 3) * .8); put(Prop.get('bottle'), 0, 0); c.restore(); });
    const b = R.barrel; if (b) add(b.st === 'gap' ? -3 : b.z, b.x, X => { const y = FLOOR + b.z - (b.y || 0); if (b.st !== 'gap') { c.globalAlpha = .4; c.fillStyle = INK; ell(X, y, 38, 9); c.globalAlpha = 1; } c.drawImage(Prop.get('bigBarrel', Math.floor(b.a / .785)), Math.round(X - 39), Math.round(y - 75 - Math.abs(Math.sin(b.a * 2)) * 3)); if (b.st !== 'gap') for (let i = 0; i < 2; i++) propAt('pickle', X - 20 + i * 38, y - 72 - Math.abs(Math.sin(W.t * .2 + i)) * 12); });
    return L;
  }
  // Колесо прикатывается само, встаёт рядом и падает
  function wheelIn(t) { const x = Math.min(250, -20 + t * 3), f = clamp((t - 104) / 10, 0, 1), y = FLOOR + 64; c.fillStyle = 'rgba(0,0,0,.35)'; ell(x, y, 15, 4); c.save(); c.translate(x, y - 14 * (1 - f) - 3); c.scale(1, 1 - f * .7); c.rotate(x * .07); c.fillStyle = INK; ell(0, 0, 15, 15); c.fillStyle = '#5a5468'; ell(0, 0, 12, 12); c.fillStyle = '#c89858'; ell(0, 0, 9, 9); c.fillStyle = '#6a4424'; c.fillRect(-9, -1, 18, 3); c.fillRect(-1, -9, 3, 18); c.restore(); if (t === 114) Sound.sfx.clank(); }
  const SCORE = [['2', '1', '?'], ['6', '7', '3'], ['9', '9', '8'], ['10', '10', '9']]; // бабушки судят трюки
  // Ленивец никуда не торопится и каждый раз оказывается впереди
  function slothAt(X, s) { const im = ART.sloth[(W.t >> 5) & 1]; shadowAt(X, -2, 13); c.drawImage(im, Math.round(X - im.width / 2), FLOOR - 1 - im.height); if (s && X > 60 && X < VW - 10) bubble(X, FLOOR - im.height - 6, s); }
  function drawPhoto(q) { const k = clamp((170 - q.n) / 8, 0, 1), o = clamp(q.n / 8, 0, 1), y = Math.round(58 - (1 - k) * 90 - (1 - o) * 150); c.fillStyle = INK; c.fillRect(381, y - 1, 84, 78); c.fillStyle = '#fff4dc'; c.fillRect(382, y, 82, 76); c.fillStyle = '#7cb0d8'; c.fillRect(387, y + 5, 72, 48); c.save(); c.beginPath(); c.rect(387, y + 5, 72, 48); c.clip(); c.translate(422, y + 66); c.scale(1.2, 1.2); drawHeroFrame(q.f, 0, 0, 1, 'none'); c.restore(); text(c, q.v + ' КМ/Ч', 423, y + 57, '#d0386a', { align: 'center' }); text(c, 'УЛЫБОЧКУ!', 423, y + 67, '#2a1c30', { align: 'center' }); }
  function cartFront(W) { // знаки у правого края: что и на какой линии приближается
    const R = W.ride; if (!R) return; for (const o of R.obs) { if (!COL[o.k] && o.k !== 'mega') continue; const x = obX(o, R); if (x < VW - 8 || x > VW + R.v * 62 || (W.t >> 2) % 4 === 3) continue; const z = o.k === 'bar' || o.k === 'mega' ? 35 : o.zz === undefined ? o.z : o.zz; c.drawImage(A.sign(o.k), VW - 29, Math.round(FLOOR + z - 26)); }
    if (R.obs.some(o => o.k === 'pickle' && o.at - R.s < 50 * R.v) && (W.t >> 2) & 1) { propAt('pickle', VW - 18, FLOOR + R.cz - 44); text(c, '!', VW - 40, FLOOR + R.cz - 52, '#ff3a4a', { scale: 2, line: INK }); }
  }
  function cartHud(W) {
    const R = W.ride; if (!R) return; c.fillStyle = 'rgba(12,10,16,.62)'; c.fillRect(145, 2, 156, 31); const x = 150, w = 146, k = (R.ai + clamp(R.s / R.list.len, 0, 1)) / 3; bar(x, 8, w, 4, k, '#ffd84a'); for (let i = 1; i < 3; i++) { c.fillStyle = i <= R.ai ? '#a8e85c' : '#fff4dc'; c.fillRect(x + w * i / 3 - 1, 5, 2, 10); } c.fillStyle = '#e8417a'; c.fillRect(Math.round(x + w * k) - 3, 5, 6, 9); c.fillStyle = '#fff4dc'; c.fillRect(Math.round(x + w * k) - 1, 7, 2, 3);
    c.drawImage(Prop.get('bottle'), x, 17, 9, 15); text(c, 'x' + R.bot, x + 12, 21, R.bot > 6 ? '#a8e8c0' : R.bot > 2 ? '#ffb02a' : '#ff5a4a', { shadow: INK }); text(c, Math.round(R.v * 14) + ' КМ/Ч', x + w, 21, '#fff4dc', { align: 'right', shadow: INK });
    if (R.photo) drawPhoto(R.photo); if (R.tip) { const s = hintKeys(R.tip.s); text(c, s, 240, 44, (W.t >> 3) & 1 ? '#ffffff' : '#ffd84a', { align: 'center', scale: s.length < 29 ? 2 : 1, line: INK }); }
    if (R.big > 1) text(c, 'ПОЛЁТ!', 240, 150, (W.t >> 2) & 1 ? '#ffd84a' : '#ff7ac0', { align: 'center', scale: 3, line: INK, wave: W.t * .2 });
    if (W.ended && (R.bot ? W.winN > 78 : W.endT > 100)) { const s = tr('ДОВЕЗЕНО БУТЫЛОК: ') + R.bot + '/' + MAXB, sc = 1.8, w = Math.round(Type.width(c, s, sc)) + 28; panel(Math.round(240 - w / 2), 52, w, W.flags.paid ? 44 : 28, '#fff4dc'); text(c, s, 240, 60, R.bot ? '#2a7a4a' : '#d0263e', { align: 'center', scale: sc }); if (W.flags.paid) { const p = '+' + W.flags.paid; text(c, p, 234, 80, '#2a1c30', { align: 'center', scale: 1.5 }); propAt('coin', 254, 86, 0); } }
  }
  const cart = {
    // rate: звёзды за довезённые бутылки
    id: 'cart', bg: 'road', noBg: true, noAssist: true, music: 'm_run', len: 480, combo: 8, par: 90, rate: W => W.ride && W.ride.bot >= 8 ? 3 : W.ride && W.ride.bot >= 4 ? 2 : 1, endN: 230, winText: W => W.ride && !W.ride.bot || W.winN > 78 ? '' : 'ДОЕХАЛИ!',
    arenas: [0, 1, 2].map(i => ({ x: 0, hold0: true, rest: true, waves: [], on: W => { W.lock.hold = true; cartOn(W, i); } })),
    intro: [['nik', 'Наконец-то я сижу.'], ['sloth', 'Хозяин, а где тормоз?'], ['nik', 'Вот.']], outro: [['nik', 'Доехали. А где колесо?'], ['sloth', 'Оно ещё едет.']],
    init(W) { freshArenas(W); for (const h of W.heroes) h.y = 22; if (hasBg) for (const b of ['market', 'yard', 'road']) drawBg(b, 0, 0, {}); }, step: cartStep, heroStep: cartHero, drawBack: cartBack, sprites: cartSprites, drawFront: cartFront, hud: cartHud,
  };

  // ================= ЛИФТ =================
  const EL = 70, ER = 410, KG = { bum: 70, gop: 75, tray: 95, taster: 65, loader: 160, auditor: 70, lawyer: 72 }, limit = () => 330 + (W.heroes.length - 1) * 85;
  const LA = {
    cooler: memo(() => spr(28, 46, g => { g.r(7, 1, 14, 17, '#5cb4ec').r(9, 2, 3, 14, '#c4ecff').r(17, 3, 3, 14, '#3484c4').r(8, 6, 12, 1, '#a4dcfc').r(4, 18, 20, 26, '#eceef6').r(4, 18, 20, 2, '#ffffff').r(19, 20, 5, 24, '#a8acc4').r(8, 24, 4, 3, '#e43a40').r(14, 24, 4, 3, '#4488dc').r(7, 29, 12, 6, '#50546c').r(7, 38, 11, 4, '#c8ccdc'); })),
    panel: memo(f => spr(34, 50, g => { g.r(14, 28, 6, 20, '#50546c').r(8, 45, 18, 4, '#30344c').r(2, 2, 30, 28, f === 2 ? '#c84a3c' : '#c89838').r(2, 2, 30, 2, '#f8e090').r(5, 6, 24, 9, '#14202c'); if (f === 2) g.l(8, 8, 14, 13, '#ff5a4a', 2).l(14, 8, 8, 13, '#ff5a4a', 2).r(18, 9, 9, 2, '#ff5a4a'); else g.l(9, 13, 13, 8, '#58f098', 2).l(13, 8, 17, 13, '#58f098', 2); g.e(10, 22, 4, 4, f === 2 ? '#ff3a4a' : '#7c2a20', null, '#ffb0a0').e(22, 22, 4, 4, f === 2 ? '#1c5c34' : '#58d868', null, '#d0ffd0'); })),
  };
  function dropThing(x, z, kind) { // метка на полу, потом ящик или кулер; бьёт и своих, и чужих
    zone({ x, z, rx: 21, rz: 10, warn: [80, 62, 52][W.diff], act: 4, dmg: 13, up: 3, kb: 1.8, team: 'all', falling: kind, onFire() { shake(5); Sound.sfx.slam(); puff(x, z, 0, 6); if (kind === 'cooler') { W.ride.wet.push({ x, z, t: 0 }); for (let i = 0; i < 12; i++) fx('drop', x + rng() * 30 - 15, 10 + rng() * 20, z, 24, { vx: rng() * 5 - 2.5, vy: 1 + rng() * 2 }); pop('БУЛЬК!', x, z, '#7cc0e8', 40); } else { fx('smash', x, 10, z, 18, { name: 'crate' }); if (rng() < .5) item(rng() < .3 ? 'pickle' : 'bottle', x, z, 12); } } });
  }
  function overEdge(e) { // выбросили с платформы: враг выбывает сразу, но подаёт голос
    const R = W.ride, L = e.x < 240; e.gone = true; e.hp = 0; for (const h of W.heroes) if (h.hold === e) h.hold = null; W.kos++; R.thrown++; R.fall.push({ e, x: L ? 42 : 438, z: e.z, y: Math.max(e.y, 4), vy: Math.max(1.5, e.vy), t: 0, s: outSay(R) }); fx('-' + (KG[e.kind] || 70) + ' КГ', L ? 104 : 376, 70, e.z, 60, { txt: '#a8e85c' }); R.stairs.push({ k: e.kind, v: e.variant, t: 300 + ri(0, 200) });
    for (let i = 0; i < Math.max(2, e.coins); i++) { const it = item('coin', (L ? EL + 16 : ER - 16) + (L ? i : -i) * 12, clamp(e.z + ri(-6, 6), 3, 67), 14); it.vy = 3 + rng() * 2; } W.combo++; W.comboT = 100; W.maxCombo = Math.max(W.maxCombo, W.combo); Sound.sfx.sloth(); if (!foes().length && !W.pending()) slowmo(20);
  }
  function jam() {
    const R = W.ride; R.jam = 1; R.jt = 0; shake(9); Sound.sfx.clank(); Sound.sfx.rumble(); banner('ЛИФТ ВСТАЛ! БЕЙ ПО ПУЛЬТУ!', 110, '#ff7a5a');
    R.panel = addEnt({ kind: 'panel', part: true, fixed: true, noStagger: true, heavy: true, noShadow: true, x: 240, z: 7, dz: 7, w: 15, ht: 44, hp: 34, step() {}, draw() {}, onSolo: e => hurt(e, { dmg: 34, src: W.heroes[0], stop: 0 }), onHit() { R.ph = 8; Sound.sfx.clank(); }, onDead(e) { e.gone = true; unjam(); return false; } }); W.botTarget = () => live(R.panel) ? R.panel : null;
  }
  function unjam() { // рывок вверх: все враги на полу теряют равновесие — лучший момент хватать и бросать
    const R = W.ride; R.jam = 0; R.panel = null; W.botTarget = null; R.boost = 90; shake(10); Sound.sfx.power(); banner('ПОЕХАЛИ!', 60, '#a8e85c'); for (const e of W.ents) if (e.team === 'e' && live(e) && e.y <= 0 && ['walk', 'wind', 'hit', 'hurt'].includes(e.st)) { e.st = 'dizzy'; e.t = 0; e.dizzy = 100; e.vx = e.vz = 0; e.y = .1; e.vy = 2.6; e.tok = false; } for (const h of W.heroes) if (live(h) && h.y <= 0 && h.st === 'walk' && !h.hold) { h.y = .1; h.vy = 2; h.st = 'jump'; }
  }
  function liftOn(W, i) { const F = W.flags, old = W.ride; W.ride = { sc: old ? old.sc : null, i, T: F.T || 0, v: 1, jam: 0, jt: 0, boost: 0, fall: [], stairs: [], wet: [], thrown: F.thrown || 0, at: 200, jams: [[], [300], [500]][i], t: 0, kg: 0, ph: 0, over: 0 }; W.ride.jams = W.ride.jams.slice(); W.botTarget = null; banner(['ЛИШНИХ — ЗА КРАЙ!', 'ОСТОРОЖНО, СВЕРХУ!', 'ПОСЛЕДНИЕ ЭТАЖИ!'][i], 100); }
  function liftStep(W) {
    const R = W.ride; if (!R) return; const F = W.flags; R.t++; if (R.ph > 0) R.ph--; if (R.boost > 0) R.boost--;
    const fs = foes(); R.kg = 85 * W.heroes.length + fs.reduce((s, e) => s + (e.y < 30 ? KG[e.kind] || 70 : 0), 0); const over = R.kg > limit() && !R.jam; if (over && !R.over) { Sound.sfx.bad(); if (!F.overT || W.t > F.overT) { F.overT = W.t + 700; banner('ПЕРЕГРУЗ! ВЫКИНЬ ОДНОГО', 90, '#ff7a5a'); } } R.over = over ? 1 : 0; if (over && R.t % 50 === 0) Sound.sfx.key();
    const sf = R.sc ? R.T * 1.5 - R.sc.m * 180 + 178 : 0, slow = R.sc && sf > 104 && sf < 158; R.v = near(R.v, R.jam || over || W.ended ? 0 : R.boost ? 2.6 : slow ? .26 : 1.5, .08); // у открытой двери лифт притормаживает, драка идёт как шла
    R.T += R.v; F.T = R.T; F.thrown = R.thrown; if (R.jam) { if (++R.jt % 40 === 0) { shake(2); Sound.sfx.key(); fx('▼', 240, 84, 9, 36, { txt: '#ffd84a' }); } if (R.jt % 360 === 0) banner('БЕЙ ПО ПУЛЬТУ!', 100, '#ff7a5a'); if (R.jt > 1200) { if (R.panel) R.panel.gone = true; unjam(); if (W.heroes[0]) sayUp(W.heroes[0], 'Я ничего не трогал!', 110); } }
    if (R.jams.length && R.t > R.jams[0] && fs.length && W.lock) { R.jams.shift(); jam(); } if (W.lock) W.lock.hold = !!R.jam;
    // сверху сыплется, чаще — пока стоим
    if (R.i && W.lock && fs.length && --R.at <= 0) { R.at = Math.round((R.jam || over ? 95 : 190) * [1.5, 1, .8][W.diff]); const h = hero(ri(90, 390), 35), aim = rng() < .55; dropThing(clamp(aim ? h.x + ri(-14, 14) : ri(96, 384), 92, 388), clamp(aim ? h.z + ri(-8, 8) : ri(8, 62), 8, 62), pick(['crate', 'cooler'])); }
    for (const q of R.wet) q.t++; R.wet = R.wet.filter(q => q.t < 420);
    for (const e of W.ents) if (e.team === 'e' && !e.part && !e.gone) {
      if ((e.x < 0 || e.x > VW) && !e.lifted) { e.lifted = 1; const L = e.x < 0; Object.assign(e, { x: L ? ri(92, 124) : ri(356, 388), y: 175 + ri(0, 40), vy: 0, vx: 0, st: 'drop', inv: 0, tok: false }); Sound.sfx.throw(); continue; } // новенький спрыгивает сверху на край
      if (e.st === 'drop') { if (e.y <= 0) { e.st = 'walk'; e.t = 0; Sound.sfx.land(); puff(e.x, e.z, 0, 4); shake(e.kind === 'loader' ? 6 : 2); } continue; }
      if ((e.x < EL - 4 || e.x > ER + 4) && (['fall', 'down', 'hurt'].includes(e.st) || e.dying)) { overEdge(e); continue; } if (!['fall', 'down', 'hurt', 'grabbed'].includes(e.st)) e.x = clamp(e.x, EL + 10, ER - 10);
      if (e.y <= 0 && ['walk', 'hit'].includes(e.st) && Math.abs(e.vx) > .5) for (const q of R.wet) if (!q.done && q.t > 10 && Math.abs(q.x - e.x) < 16 && Math.abs(q.z - e.z) < 8) { q.done = 1; q.t = Math.max(q.t, 380); knock(e, Math.sign(e.vx) || 1, 3.4, 2.6); pop('ОЙ!', e.x, e.z, '#7cc0e8'); Sound.sfx.boing(); }
    }
    for (const it of W.items) it.x = clamp(it.x, EL + 8, ER - 8); for (const f of R.fall) { f.t++; f.y += f.vy; f.vy -= .22; } R.fall = R.fall.filter(f => f.t < 110);
    // двери: в каждой своя сценка; выброшенные честно поднимаются пешком и мелькают вместо каждой четвёртой
    for (const q of R.stairs) q.t--; const m = Math.floor((R.T * 1.5 + 134) / 180); if (!R.sc || R.sc.m !== m) { const j = m % 4 !== 2 || m < 9 ? -1 : R.stairs.findIndex(q => q.t <= 0), w = j < 0 ? null : R.stairs.splice(j, 1)[0]; F.show = F.show || 0; let q; if (w) q = { s: pick(['Фух... Какой этаж?', 'Почти дошёл!']), wall: '#5a5470', draw: P => P(w.k, w.v, 'walk', (W.t >> 3) & 3, 0) }; else if (R.i === 2 && !F.ivan && R.t > 240) { F.ivan = 1; q = IVAN; } else q = SHOW[m ? F.show++ % SHOW.length : 0]; R.sc = { m, q, t: 0 }; }
    if (R.T * 1.5 - R.sc.m * 180 + 178 > 76 && R.sc.m) { if (R.sc.t++ === 0) Sound.sfx.door(); const q = R.sc.q, t = R.sc.t; if (q.calm && t === 30) R.calm = 150; if (q.hop && [40, 64, 88, 112].includes(t)) { for (const e of [...foes(), ...W.heroes]) if (live(e) && !e.y && !e.fixed && ['walk', 'idle'].includes(e.st)) { e.y = .1; e.vy = 3.1; if (e.team === 'h') { e.st = 'jump'; e.t = 0; } } Sound.sfx.jump(); } }
    if (R.calm > 0) { R.calm--; const st = foes().filter(e => e.y <= 0 && ['walk', 'idle', 'wind'].includes(e.st)); for (const e of st) { e.st = 'walk'; e.t = 0; e.vx = e.vz = 0; e.tok = false; e.face = e.x < 240 ? 1 : -1; } if (R.calm < 110 && !R.said && st[0]) { R.said = 1; sayUp(st[0], '...Погода сегодня.', 90); } }
  }
  // ---- Сценки за дверями. draw(P, x, y, t): P(вид, вариант, поза, кадр, сдвиг, лицо) ставит человека на пол, x, y — середина порога
  const box = (x, y, w, h, q, e = INK) => { c.fillStyle = e; c.fillRect(Math.round(x), Math.round(y), w, h); c.fillStyle = q; c.fillRect(Math.round(x) + 1, Math.round(y) + 1, w - 2, h - 2); };
  const table = (x, y, w, q = '#8a5a34') => { box(x - w / 2, y - 20, w, 6, q); box(x - w / 2 + 4, y - 15, 4, 15, q); box(x + w / 2 - 8, y - 15, 4, 15, q); };
  const beard = (x, y, f) => { for (let i = 0; i < 5; i++) { c.fillStyle = i & 1 ? '#d8d8e4' : '#f4f4fa'; c.fillRect(Math.round(x + f * 3 - 6 + i), y - 27 + i * 5, 12 - i * 2, 6); } };
  const web = (x, y) => { c.fillStyle = 'rgba(240,240,255,.55)'; for (let i = 0; i < 5; i++) { c.fillRect(x, y + i * 5, 22 - i * 5, 1); c.fillRect(x + i * 5, y, 1, 22 - i * 5); } };
  const ficus = (x, y) => { box(x - 7, y - 12, 14, 12, '#c8643c'); for (const [a, b] of [[-9, -20], [0, -26], [9, -20], [-5, -30], [5, -31]]) { c.fillStyle = '#2c5c3c'; ell(x + a, y + b, 7, 5); c.fillStyle = '#5cac4c'; ell(x + a - 1, y + b - 1, 5, 3); } };
  const outSay = R => { const s = OUT[(R.i * 2 + R.thrown) % OUT.length], n = R.said = R.said || {}; n[s] = (n[s] || 0) + 1; return n[s] > 2 ? '' : s; }; // дважды смешно, дальше летят молча
  const OUT = ['Мне ниже!', 'Ладно, я по лестнице.', 'О, бухгалтерия.', 'Я тут работал! Только не сюда!'];
  const SHOW = [
    { wall: '#5a5470', s: 'Подождите!', bx: -10, late: 1, draw(P, x, y, t) { P('lawyer', 1, 'walk', t < 0 ? 0 : W.t >> 2, clamp(-90 + t * 1.6, -90, -6), 1); } },
    { calm: 1, wall: '#5a6a70', draw(P, x, y, t) { const st = t > 46 && t < 190; put(LA.cooler(), x + 2, y, 1); P('lawyer', 1, 'idle', st ? 0 : W.t >> 4, -36, st ? 1 : -1); P('auditor', 1, 'idle', st ? 0 : W.t >> 4, -58, 1); P('gop', 2, 'idle', st ? 0 : W.t >> 4, 42, -1); if (!st) text(c, ['.', '..', '...'][(W.t >> 4) % 3], x - 46, y - 66, '#ffffff', { align: 'center', scale: 2 }); else if (t < 100) text(c, '!', x - 46, y - 74, '#ffd84a', { align: 'center', scale: 2, line: INK }); } },
    { wall: '#5a5470', s: 'Подо... ждите...', bx: -10, late: 1, draw(P, x, y, t) { P('lawyer', 1, 'walk', t < 0 ? 0 : W.t >> 2, clamp(-90 + t * 1.6, -90, -6), 1); } },
    { wall: '#4a7078', s: 'Куда по помытому?!', bx: 30, hop: 1, draw(P, x, y) { P('tray', 1, 'idle', W.t >> 4, 34, -1); c.save(); c.translate(x + 10, y - 2); c.rotate(-.5 + Math.sin(W.t * .12) * .2); propAt('mop', 0, 0, 0); c.restore(); c.fillStyle = 'rgba(200,240,255,.45)'; ell(x - 24, y - 3, 26, 4); ell(x - 40, y - 8, 12, 2); } },
    { sign: 'ПЛАНЁРКА: ДЕНЬ 6', wall: '#4a5a78', s: 'Заберите меня!', bx: -40, draw(P, x, y) { P('lawyer', 1, 'idle', W.t >> 5, -40, 1); beard(x - 40, y, 1); P('auditor', 0, 'idle', W.t >> 5, 46, -1); beard(x + 46, y, -1); P('auditor', 1, 'idle', W.t >> 5, 14, -1); beard(x + 14, y, -1); table(x + 4, y, 76); } },
    { sign: 'СОБЕСЕДОВАНИЕ', wall: '#6a5a78', s: 'Кем вы видите себя через пять этажей?', bx: -38, draw(P, x, y) { P('auditor', 0, 'idle', W.t >> 5, -46, 1); table(x - 22, y, 30); P('gop', 0, 'squat', W.t >> 5, 42, -1); } },
    { sign: '2009', wall: '#5c6a5a', s: 'Вверх? Не, я подожду вниз.', bx: -34, draw(P, x, y) { web(x - 66, y - 112); P('bum', 0, 'idle', W.t >> 5, -34, 1); beard(x - 34, y, 1); } },
    { wall: '#5a5470', s: 'Я же говорил: по лестнице быстрее.', bx: -14, draw(P, x, y) { box(x - 34, y - 44, 5, 44, '#8a5a34'); box(x - 34, y - 20, 30, 6, '#8a5a34'); box(x - 8, y - 14, 4, 14, '#8a5a34'); c.save(); c.beginPath(); c.rect(x - 60, y - 90, 120, 78); c.clip(); P('lawyer', 1, 'idle', 0, -16, 1); c.restore(); box(x - 22, y - 14, 22, 6, '#2c3444'); box(x - 4, y - 14, 6, 14, '#2c3444'); propAt('cup', x + 6, y - 26, 0); if (W.t % 40 < 26) { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 6 + ((W.t >> 3) & 1), y - 44 - (W.t % 40 >> 2), 2, 4); } } },
    { sign: 'БУХГАЛТЕРИЯ', wall: '#5a7a58', s: 'Ме-е. Отчёт пресный.', bx: -20, draw(P, x, y) { const im = ART.goat.walk[(W.t >> 4) & 1]; c.drawImage(im, x - 30 - (im.width >> 1), y - im.height + 1); table(x + 36, y, 48); for (let i = 0; i < 5; i++) box(x + 22 + (i & 1) * 3, y - 24 - i * 3, 24, 4, '#fff4dc'); for (let i = 0; i < 3; i++) box(x - 8 + i * 6, y - 26 + ((W.t >> 3) + i * 5) % 22, 4, 4, '#fff4dc'); } },
    { sign: 'СОТРУДНИК ГОДА', wall: '#785a4a', s: 'Речь! Речь!', bx: -44, draw(P, x, y) { box(x + 18, y - 14, 40, 14, '#ffd84a'); ficus(x + 38, y - 14); c.fillStyle = '#d0386a'; c.fillRect(x + 36, y - 26, 5, 6); c.fillStyle = '#ffd84a'; c.fillRect(x + 35, y - 21, 7, 6); P('lawyer', 0, 'dance', W.t >> 4, -46, 1); P('bum', 1, 'dance', (W.t >> 4) + 1, -14, 1); } },
    { wall: '#6a6048', s: 'Но как-то же он сюда вошёл!', bx: 46, draw(P, x, y) { const j = (W.t >> 4) & 1; P('loader', 0, 'idle', 0, -48 + j, 1); c.save(); c.translate(x - 2 + j, y - 34); c.rotate(-1.1); box(-34, -12, 68, 22, '#b83a4a'); box(-34, -24, 68, 14, '#d8586a'); box(-38, -16, 10, 28, '#8a2434'); box(28, -16, 10, 28, '#8a2434'); c.restore(); P('loader', 2, 'idle', 0, 48 + j, -1); } },
    { wall: '#4a4a68', s: 'Я нажал. Вчера.', bx: -30, draw(P, x, y) { const im = ART.sloth[(W.t >> 6) & 1]; c.drawImage(im, x - 34 - (im.width >> 1), y - im.height + 1); box(x + 34, y - 44, 14, 20, '#a8b0c0'); box(x + 38, y - 38, 6, 6, (W.t >> 4) & 1 ? '#ffb040' : '#8a5a20'); } },
    { sign: 'КОРПОРАТИВ', wall: '#3a2050', draw(P, x, y, t) { const b = Math.floor(Sound.beat() * 2); for (let i = 0; i < 4; i++) { c.fillStyle = ['#ff5aa8', '#ffd84a', '#5fe0e8', '#a8e85c'][(i + b) & 3]; c.globalAlpha = .35; ell(x - 48 + i * 32, y - 4, 16, 5); ell(x - 48 + i * 32, y - 70, 12, 12); c.globalAlpha = 1; } P('lawyer', 0, 'dance', b, -46); P('auditor', 1, 'dance', b + 1, 0); P('tray', 1, 'dance', b, 44, -1); } },
    { sign: 'ТИХИЙ ЧАС', wall: '#2c3058', s: 'Тс-с! Люди работают!', bx: 46, draw(P, x, y) { P('lawyer', 0, 'down', 0, -50); P('bum', 2, 'down', 0, -22); P('auditor', 1, 'down', 0, 8); P('tray', 2, 'idle', W.t >> 5, 46, -1); for (let i = 0; i < 3; i++) propAt('sleepZ', x - 48 + i * 28, y - 20 - ((W.t >> 1) + i * 8) % 24, 0); } },
    { sign: 'ВЫХОД', wall: '#8a4a3a', draw(P, x, y) { for (let j = 0; j < 12; j++) for (let i = -1; i < 8; i++) { c.fillStyle = (i * 3 + j) % 5 ? '#a85a44' : '#b86a50'; c.fillRect(x - 68 + i * 19 + (j & 1) * 9, y - 100 + j * 9, 17, 7); } text(c, 'ЗДЕСЬ БЫЛ', x, y - 62, '#fff4dc', { align: 'center' }); text(c, 'ВЫХОД', x, y - 50, '#fff4dc', { align: 'center' }); } },
    { sign: '2009', wall: '#5c6a5a', s: 'Передумал! Мне вверх!', bx: -30, draw(P, x, y) { web(x - 66, y - 112); web(x + 40, y - 112); P('bum', 0, 'walk', W.t >> 2, -32, 1); beard(x - 32, y, 1); } },
    { sign: 'УЧЕБНАЯ ТРЕВОГА', wall: '#6a4a3a', s: 'Огонь прямо как настоящий!', bx: 44, draw(P, x, y) { for (let i = 0; i < 3; i++) { const im = ART.fire[((W.t >> 3) + i) % 3]; c.drawImage(im, x - 66 + i * 24, y - im.height + 1); } P('bum', 1, 'beg', W.t >> 5, 44, -1); propAt('cup', x + 26, y - 24, 0); } },
    { sign: 'КОРПОРАТИВ', wall: '#2a1a3a', draw(P, x, y) { P('auditor', 1, 'down', 0, -44); P('tray', 1, 'down', 0, -8); put(LA.cooler(), x + 54, y, 1); P('lawyer', 0, 'dance', W.t >> 5, 30, 1); propAt('sleepZ', x - 40, y - 20 - (W.t >> 1) % 20, 0); } },
    { wall: '#3a3444', s: 'Шорты? В офисе?!', bx: -30, draw(P, x, y) { drawHeroFrame(0, x - 32, y + 1, 1, 'pants'); P('lawyer', 0, 'idle', W.t >> 5, 44, -1); } },
  ];
  const IVAN = { sign: 'ЗАКАЗЧИК', wall: '#a86a78', s: 'Вы ко мне? Меня нет.', bx: -14, by: 76, draw(P, x, y) { drawFriend('ivan', (W.t >> 5) & 1, x - 32, y, 1); propAt('windowClosed', x + 40, y - 56, 0); } };
  const fence = memo(() => { const g = mkCanvas(136, 52), q = g.getContext('2d'), Q = (x, y, w, h, s) => { q.fillStyle = s; q.fillRect(x - 172, y, w, h); }; for (let y = 9; y < 41; y++) for (let x = 172; x < 308; x++) if (!((x + y) % 8) || !((x - y) % 8)) Q(x, y, 1, 1, '#38343f'); for (const y of [4, 22]) { Q(172, y, 136, 5, INK); Q(172, y + 1, 136, 3, '#c89838'); Q(172, y + 1, 136, 1, '#f0d078'); } for (let x = 6; x < 480; x += 58) if (x > 160 && x < 308) { Q(x, 0, 7, 52, INK); Q(x + 1, 1, 5, 51, '#a87c34'); Q(x + 1, 1, 1, 51, '#f0d078'); } Q(172, 41, 136, 1, INK); Q(172, 42, 136, 10, '#3c3a48'); Q(172, 42, 136, 1, '#8c8898'); return g; });
  function drawShow(R) {
    const q = R.sc; if (!q || !q.t) return; const y = Math.floor(R.T) * 1.5 - q.m * 180 + 178, k = clamp(q.t / 22, 0, 1), hw = Math.round(68 * k), Y = Math.round(y) - 6, top = Y - 116, S = q.q; if (top > 178) return;
    c.save(); c.beginPath(); c.rect(240 - hw, 0, hw * 2, 178); c.clip(); c.beginPath(); c.rect(172, top, 136, 122); c.clip();
    c.fillStyle = S.wall; c.fillRect(172, top, 136, 116); c.fillStyle = 'rgba(255,236,190,.16)'; ell(240, top + 34, 60, 34); ell(240, top + 30, 34, 20); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(172, top, 136, 5); c.fillRect(172, Y - 18, 136, 2); c.fillStyle = 'rgba(20,12,24,.42)'; c.fillRect(172, Y - 16, 136, 24);
    if (S.sign) { const w = tr(S.sign).length * 8 + 8, sy = top + 12; box(240 - w / 2, sy, w, 14, '#fff4dc'); text(c, S.sign, 240, sy + 3, '#d0386a', { align: 'center' }); }
    const P = (kind, v, pose, i, dx, f = 1) => { const a = enemyArt(kind, v), l = [].concat(a[pose] || a.extra[pose] || a.idle); drawSpr(l[Math.floor(i) % l.length], 240 + dx, Y, a.ax, a.ay, f); }; S.draw(P, 240, Y, q.t); c.restore();
    c.fillStyle = '#ffe8a0'; if (k < 1) { c.fillRect(240 - hw - 2, Math.max(0, top), 2, Math.min(178, Y + 6) - Math.max(0, top)); c.fillRect(240 + hw, Math.max(0, top), 2, Math.min(178, Y + 6) - Math.max(0, top)); }
    if (Y > 120) c.drawImage(fence(), 172, 126); if (S.s && q.t > 26 && Y < 176) bubble(240 + (S.bx || 0), Y - (S.by || 52), S.s);
  }
  const past = (h, out) => (h.x - (out < 0 ? EL : ER)) * out;
  function liftHero(h, H) {
    if (!W.ride || W.ended) return; if (h.st === 'over') { h.y -= Math.min(9, h.t * .35); if (h.t > 46) { const L = h.x < 240; h.hp = Math.max(1, h.hp - 10); W.taken += 10; pop('-10', L ? 112 : 368, h.z, '#ff5a4a', 40); Object.assign(h, { fixed: false, noShadow: false, x: L ? 112 : 368, y: 120, vx: 0, vy: 0, st: 'jump', t: 0, inv: 90, face: L ? 1 : -1, bal: 0 }); sayUp(h, pick(['Я просто проверил', 'Там сквозит', 'Не мой этаж']), 80); } return true; }
    const out = h.x < EL + 2 ? -1 : h.x > ER - 2 ? 1 : 0; if (!out || !live(h)) { if (h.bal && h.st === 'script') h.st = 'walk'; h.bal = 0; if (!live(h)) h.x = clamp(h.x, EL + 14, ER - 14); return; }
    if (h.y > 0 && (h.st === 'jump' || h.st === 'mv')) return past(h, out) > 26 ? tumble(h, out) : undefined; if (['fall', 'down', 'ko'].includes(h.st)) return past(h, out) > 6 ? tumble(h, out) : undefined;
    if (!['walk', 'script', 'land'].includes(h.st)) { h.vx = near(h.vx, 0, .5); return; } if (h.hold) release2(h); if (!h.bal) { Sound.sfx.boing(); pop('!', h.x, h.z, '#ff3a4a', 60, 26); }
    h.bal = (h.bal || 0) + 1; h.st = 'script'; h.pose = (h.bal >> 3) & 1 ? 9 : 11; h.run = 0; h.vz = 0; const dir = (H.r ? 1 : 0) - (H.l ? 1 : 0); h.vx = dir === -out ? -out * 1.7 : out * (dir === out ? .5 : .12); if (h.bal > 52 || past(h, out) > 9) return tumble(h, out); return true;
  }
  function tumble(h, out) { if (h.hold) release2(h); Object.assign(h, { st: 'over', t: 0, fixed: true, noShadow: true, x: out < 0 ? 42 : 438, vx: 0, vy: 0, carry: null }); Sound.sfx.sloth(); pop('А-А-А-А!', out < 0 ? 60 : 420, h.z, '#ffffff', 60); return true; }
  function overDraw(h, x, y) { if (h.st !== 'over') return drawHero2(h, x, y); c.save(); c.translate(x, y - 24); c.rotate(h.t * .05 * (x < 240 ? -1 : 1)); drawHeroFrame(115, 0, 24, h.face, h.n ? 'rock' : 'none'); c.restore(); }
  function liftBack(W) {
    const R = W.ride, T = R ? R.T : 0; bg('lift', 0, T); { const S = Math.floor(T) * 1.5, n = Math.floor(S / 180); c.save(); c.beginPath(); c.rect(0, 0, VW, 126); c.clip(); for (let j = 0; j < 2; j++) { const y = Math.floor(S % 180) + 39 - j * 180; c.fillStyle = INK; c.fillRect(196, y - 9, 88, 18); c.fillStyle = '#a89888'; c.fillRect(197, y - 8, 86, 16); c.fillStyle = '#20242c'; c.fillRect(198, y - 7, 84, 14); text(c, tr('ЭТАЖ ') + (n + j + 1), 240, y - 4, '#ffb040', { align: 'center' }); } c.restore(); }
    if (R) drawShow(R);
    // по бокам платформы пола нет: дорисовываем там ту же шахту, сдвинув фон вниз ровно на его прокрутку
    if (hasBg) for (const [x, w] of [[0, EL], [ER, VW - ER]]) for (const [y, h, s] of [[108, 54, 54], [162, 108, 162]]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(0, s); drawBg('lift', 0, T - s / 1.5, {}); c.restore(); }
    for (const [x, w, L] of [[0, EL, 1], [ER, VW - ER, 0]]) { c.fillStyle = 'rgba(8,6,16,.13)'; for (let i = 0; i < 6; i++) c.fillRect(x, 120 + i * 25, w, 150); const e = L ? EL - 6 : ER; c.fillStyle = INK; c.fillRect(e, 126, 6, 144); stripes(e + 1, 178, 4, 92, '#ffcf3a', '#28242e', 6); c.fillStyle = '#a87c34'; c.fillRect(e + 1, 126, 4, 52); }
    if (!R) return; for (const q of R.wet) { c.globalAlpha = q.t > 380 ? (420 - q.t) / 40 * .7 : .7; c.fillStyle = '#4488c4'; ell(q.x, FLOOR + q.z, 20, 7); c.fillStyle = '#b4e4fc'; c.fillRect(q.x - 10, FLOOR + q.z - 3, 9, 1); c.globalAlpha = 1; }
    if (R.jam || R.over) { c.fillStyle = `rgba(255,40,40,${.08 + .07 * Math.sin(W.t * .15)})`; c.fillRect(0, 0, VW, VH); } if ((R.i === 0 && !R.thrown || R.over) && (W.t >> 4) & 1) { text(c, '←', 86, 206, '#ffd84a', { scale: 2, line: INK }); text(c, '→', 378, 206, '#ffd84a', { scale: 2, line: INK }); }
  }
  function liftSprites(W) {
    const R = W.ride, L = []; if (!R) { L.push({ x: 128, z: 30, y: 0, draw(x, y) { const k = Math.min(9, 7 + Math.floor((W.introT = (W.introT || 0) + 1) / 70)); for (let i = 0; i < k; i++) propAt('lunch', x + Math.round(Math.sin(i * 1.7 + W.introT * .03) * i * .4), y - i * 15, 0); } }); return L; } L.push({ x: 240, z: 6, y: 0, draw(x, y) { put(LA.panel(R.jam ? 1 + ((W.t >> 3) & 1) : 1), x + (R.ph ? (R.ph & 2) - 1 : 0), y, 1); if (R.jam && R.panel) { bar(x - 14, y - 56, 28, 3, R.panel.hp / R.panel.max, '#ffd84a'); text(c, '↓', x, y - 76 + Math.sin(W.t * .2) * 3, '#ffd84a', { align: 'center', scale: 2, line: INK }); } } });
    for (const z of W.zones) if (z.falling && z.t <= z.warn && (z.warn - z.t) * 7 < 280) L.push({ x: z.x, z: z.z + 1, y: 0, draw(x, y) { put(z.falling === 'cooler' ? LA.cooler() : Prop.get('crate'), x + (z.t & 2 ? 1 : 0), y - (z.warn - z.t) * 7, 1); } });
    // вес над головами: пока новичок не разобрался и при каждом перегрузе; только самый тяжёлый (со стрелкой) и ближний
    const fs = foes().filter(e => e.st !== 'grabbed' && e.y < 40), big = fs.slice().sort((a, q) => (KG[q.kind] || 70) - (KG[a.kind] || 70))[0]; if ((R.over || R.i === 0 && !R.thrown) && big) { const h = W.heroes.find(live) || W.heroes[0], top = e => FLOOR + e.z - e.y - e.ht - 20, by = q => Math.abs(q.x - h.x) + Math.abs(q.z - h.z), nr = fs.filter(e => e !== big).sort((a, q) => by(a) - by(q))[0], Y = [top(big), nr ? top(nr) : 0]; if (nr && Math.abs(nr.x - big.x) < 58 && Math.abs(Y[0] - Y[1]) < 10) Y[0] = Y[1] - 10;
      [big, nr].forEach((e, i) => e && L.push({ x: e.x, z: 71, y: 0, draw(x) { const y = Y[i], hot = R.over && e === big; if (hot) text(c, '↓', x, y - 18 + Math.sin(W.t * .2) * 3, '#ffd84a', { align: 'center', scale: 2, line: INK }); text(c, (KG[e.kind] || 70) + tr(' КГ'), x, y, hot ? (W.t >> 2) & 1 ? '#ffffff' : '#ffd84a' : '#e8e0d0', { align: 'center', line: INK }); } })); }
    for (const f of R.fall) L.push({ x: f.x, z: f.z, y: f.y, draw(x, y) { const e = f.e, a = enemyArt(e.kind, e.variant); c.save(); c.translate(Math.round(x), Math.round(y) - 24); c.rotate(Math.floor(f.t / 3) * .21 * (f.x < 240 ? -1 : 1)); c.drawImage(a.fall[0], -a.ax, 24 - a.ay); c.restore(); if (f.s && f.t < 70) bubble(x, clamp(y - 40, 60, 236), f.s); } });
    return L;
  }
  function liftHud(W) { // одни весы: полоса, засечка предела, килограммы
    const R = W.ride; if (!R) return; const x = 146, w = 158, L = limit(), hot = R.over && (W.t >> 2) & 1; c.fillStyle = INK; c.fillRect(x, 4, w, 30); c.fillStyle = R.over ? '#5a1a24' : '#20242c'; c.fillRect(x + 1, 5, w - 2, 28); text(c, tr('ЭТАЖ ') + (Math.floor((R.T * 1.5 + 90) / 180) + 1), x + 5, 8, '#ffb040'); text(c, R.kg + '/' + L, x + w - 5, 8, hot ? '#ffffff' : R.over ? '#ff7a5a' : '#d8d0c0', { align: 'right' }); bar(x + 5, 21, w - 10, 7, R.kg / (L * 1.4), hot ? '#ffffff' : R.over ? '#ff3a4a' : R.kg > L * .75 ? '#ffb02a' : '#58d868'); c.fillStyle = INK; c.fillRect(x + 4 + Math.round((w - 10) / 1.4), 18, 4, 13); c.fillStyle = '#ffd84a'; c.fillRect(x + 5 + Math.round((w - 10) / 1.4), 18, 2, 13);
  }
  const liftHeroes = W => W.heroes.forEach((h, i) => { h.x = 170 - i * 26; h.draw = overDraw; });
  const lift = {
    id: 'lift', bg: 'lift', noBg: true, openEdge: true, hpK: 1.2, music: 'e_office', len: 480, par: 150, winText: 'ПРИЕХАЛИ!',
    arenas: [
      { x: 0, rest: true, on: W => liftOn(W, 0), waves: [[['bum', 0, -1, 20], ['gop', 0, 1, 45, 30]], [['gop', 1, 1, 30], ['bum', 2, -1, 50, 20], ['gop', 2, -1, 15, 60]], [['tray', 0, 1, 40], ['bum', 1, -1, 20, 30], ['gop', 0, -1, 58, 60]]], items: [['bottle', 200, 40]] },
      { x: 0, rest: true, on: W => liftOn(W, 1), waves: [[['auditor', 0, 1, 20], ['gop', 0, -1, 45, 20]], [['taster', 0, 1, 50], ['bum', 1, -1, 20, 20], ['gop', 1, 1, 30, 60]], [['lawyer', 0, -1, 35], ['gop', 2, 1, 50, 40]], [['tray', 1, -1, 25], ['taster', 1, 1, 50, 20], ['gop', 0, 1, 12, 50]]], items: [['pickle', 330, 55]] },
      { x: 0, on: W => liftOn(W, 2), waves: [[['loader', 0, 1, 35], ['bum', 0, -1, 20, 40]], [['lawyer', 1, 1, 20], ['auditor', 1, -1, 50, 40], ['gop', 1, 1, 60, 90]], [['bum', 0, -1, 10], ['bum', 1, 1, 25, 15], ['bum', 2, -1, 45, 30], ['gop', 2, 1, 60, 45], ['loader', 1, 1, 35, 110]]], items: [['lunch', 150, 60]] }],
    intro: [['me', 'Лифт: «Перегруз».'], ['nik', 'Это не я! Это обеды!']], outro: [['nik', 'Приехали. Кто выходит? …Понятно.']],
    init(W) { freshArenas(W); liftHeroes(W); }, onRetry: liftHeroes, step: liftStep, heroStep: liftHero, drawBack: liftBack, sprites: liftSprites, hud: liftHud,
  };

  // ================= КОНВЕЙЕР =================
  const CA = {
    gift: memo((w, h, n) => spr(w + 2, h + 14, g => { const y = 13, [a, li, dk] = [['#c89a62', '#e8c088', '#a87c48'], ['#7cb0e0', '#b4d8f8', '#5080b4'], ['#e8a0c0', '#ffd0e4', '#b8708c']][n % 3], r = n % 3 === 0 ? '#e8417a' : '#ffd84a'; g.r(1, y, w, h, a).r(1, y, w, 3, li).r(w - 4, y + 3, 5, h - 3, dk).r(w / 2 - 2, y, 5, h, r).r(1, y + h / 2 - 1, w, 4, r); const m = w / 2; g.e(m - 6, 8, 6, 4, r, null, '#ffffff').e(m + 7, 8, 6, 4, r, null, '#ffffff').r(m - 1, 7, 4, 6, r).e(m - 6, 8, 2, 1, dk).e(m + 7, 8, 2, 1, dk); })),
    desk: memo(k => spr(46, 62, g => { g.r(4, 30, 38, 30, '#4c6864').r(4, 30, 38, 2, '#90b8a4').r(36, 32, 6, 28, '#30484a').r(8, 38, 24, 16, '#3a5450').poly([[2, 31], [44, 31], [40, 18], [6, 18]], '#789890').r(6, 18, 34, 2, '#b8d8c8').r(12, 2, 24, 16, '#28343a').r(14, 4, 20, 12, k > 1 ? '#5c1818' : '#143c2c'); for (let i = 0; i < 6; i++) { const q = 2 + (i * 5 + k * 3) % 9; g.r(15 + i * 3, 15 - q, 2, q, k > 1 ? '#ff7a4a' : '#58f098'); } g.e(12, 25, 3, 3, '#ff4a4a').e(21, 25, 3, 3, '#ffd84a').e(30, 25, 3, 3, '#58d868').r(35, 21, 3, 8, '#e8e0d0'); if (k > 0) g.l(8, 34, 18, 44, INK).l(18, 44, 14, 52, INK).l(18, 44, 26, 48, INK); if (k > 1) g.l(20, 3, 26, 10, '#fff4dc').l(26, 10, 22, 16, '#fff4dc').r(28, 38, 8, 6, INK); })),
    shade: memo(() => spr(60, 30, g => { for (let y = 0; y < 30; y++) for (let x = 0; x < 60; x++) if (x < 3 || x > 56 || y < 3 || y > 26) g.p(x, y, ((x + y) >> 2) & 1 ? '#ffcf3a' : '#28242e'); }, null)),
  };
  const PRX = 26, PRZ = 12, UP = 74, POS = [[150, 24], [330, 48], [240, 36]]; // след пресса, высота подвеса, места
  function convOn(W, i) {
    const x0 = W.lock.x, old = W.ride, R = W.ride = { i, x0, v: old ? old.v : .6, dir: 1, rate: [.45, .7, .65][i], sw: 0, swT: [0, 560, 620][i], pr: [], box: old ? old.box : [], t: 0, feed: 60, panel: null, done: 0 };
    for (let n = 0; n <= i; n++) { const [x, z] = POS[n]; R.pr.push({ n, x: x0 + x, z, tx: x0 + x, tz: z, y: UP, st: 'move', b: null, t: 0 }); } banner(['ЗАМАНИ ИХ ПОД ПРЕСС!', 'ДВА ПРЕССА! НЕ ЗЕВАЙ', 'РАЗБЕЙ ПУЛЬТ!'][i], 110); W.botTarget = null; if (i < 2) return;
    R.panel = addEnt({ kind: 'desk', part: true, fixed: true, noStagger: true, heavy: true, x: x0 + 436, z: 34, dz: 12, w: 18, ht: 56, hp: Math.round(330 * [.7, 1, 1.2][W.diff]), face: -1, step() {}, draw(e, x, y) { put(CA.desk(e.hp < e.max * .35 ? 2 : e.hp < e.max * .7 ? 1 : 0), x + (e.flash ? 1 : 0), y, 1); }, onSolo: e => hurt(e, { dmg: 22, src: W.heroes[0], stop: 0 }), onHit() { Sound.sfx.clank(); }, onDead(e) { e.gone = true; boom(); return false; } }); W.lock.hold = true;
    W.botTarget = h => !live(R.panel) || foes().some(e => Math.abs(e.x - h.x) < 60 && Math.abs(e.z - h.z) < 24 && e.st !== 'down') ? null : R.panel;
  }
  function boom() {
    const R = W.ride; R.done = 1; R.panel = null; W.botTarget = null; W.queue = []; W.spawnQ = []; shake(14); slowmo(40); flash('#fff4dc', 12); Sound.sfx.slam(); Sound.sfx.power(); banner('КОНВЕЙЕР СЛОМАЛСЯ ОТ СЧАСТЬЯ', 120, '#a8e85c');
    for (let i = 0; i < 16; i++) fx('smash', R.x0 + 420 + rng() * 40, 10 + rng() * 60, 20 + rng() * 40, 30, { vx: rng() * 4 - 3, vy: 1 + rng() * 2 }); for (const h of W.heroes) if (h.hold) release2(h); for (const e of foes()) { e.hp = 0; e.inv = 0; knock(e, -1, 3, 5); e.dying = true; } W.lock.hold = false;
  }
  function pack(e) { // пресс упаковал врага: ящик с бантиком уезжает по ленте
    const big = e.kind === 'loader'; e.gone = true; e.hp = 0; for (const h of W.heroes) { if (h.hold === e) h.hold = null; h.courage = Math.min(100, h.courage + 8); } W.kos++; W.ride.box.push({ x: e.x, z: e.z, y: 0, vy: 3, t: 0, w: big ? 44 : 30, h: big ? 36 : 26, n: ri(0, 2), s: pick(['Э! Выпустите!', 'Тут темно!', 'Кому подарок?', 'Мне в Барселону! А, я тут.', 'Не кантовать!', 'А чек положили?', 'Дует снизу!']) }); pop(pick(['УПАКОВАНО!', 'С БАНТИКОМ!', 'ПОДАРОК!']), e.x, e.z, '#ff7ac0', 70); W.combo += 2; W.comboT = 120; W.maxCombo = Math.max(W.maxCombo, W.combo); Sound.sfx.item();
    for (let i = 0; i < e.coins; i++) { const it = item('coin', e.x + ri(-14, 14), clamp(e.z + ri(-8, 8), 3, 67), 16); it.vy = 3 + rng() * 2; } if (!foes().length && !W.pending() && !W.ride.panel) slowmo(20);
  }
  const PA = ['Кто моргнул в третьем цехе?!', 'Смена окончена! Начинается смена!'];
  function convStep(W) {
    const R = W.ride; if (!R) return; R.t++; const act = !!W.lock && !W.ended;
    if (!act) { R.dir = 1; R.sw = 0; for (const p of R.pr) p.st = 'up'; } // между цехами лента везёт вперёд, прессы отдыхают
    if (act && R.swT) { if (R.sw > 0) { if (--R.sw === 0) { R.dir = -R.dir; Sound.sfx.flip(); shake(3); } else if (R.sw % 20 === 0) Sound.sfx.key(); } else if (R.t % R.swT === R.swT - 80) { R.sw = 80; banner('РЕВЕРС!', 60, '#ffd84a'); } }
    R.v = near(R.v, R.done || W.ended || (R.sw > 0 && R.sw < 26) ? 0 : R.dir * R.rate * [.8, 1, 1.15][W.diff] * (W.lock ? foes().length ? 1 : .5 : 1.5), .035);
    for (const e of W.ents) if (!e.gone && !e.fixed && e.y <= 0 && !['grabbed', 'ride', 'aim', 'ko'].includes(e.st)) e.x += R.v;
    // кого увезло за край, приезжает с другого: иначе бой уходит за экран
    if (act && Math.abs(R.v) > .1) for (const e of foes()) { const d = e.x - W.cam; if (d > 40 && d < VW - 40) e.on = 1; e.far = !e.on && (R.v > 0 ? d > VW + 4 : d < -4) ? (e.far || 0) + 1 : 0; /* медленный шёл против ленты и так и не вошёл: стоял бы за экраном вечно */ if ((e.on || e.far > 420) && e.y <= 0 && (R.v > 0 ? d > VW + 4 : d < -4) && !['grabbed', 'ride', 'aim'].includes(e.st)) { e.x = W.cam + (R.v > 0 ? -22 : VW + 22); e.on = e.far = 0; e.vx = 0; if (rng() < .6) sayUp(e, pick(['Второй круг!', 'Чемодан не видели?', 'Я тут уже был!']), 100); } } for (const it of W.items) if (it.y <= 0) it.x += R.v * .9;
    if (act) W.items = W.items.filter(it => { if (it.name === 'coin') it.x = clamp(it.x, W.cam + 14, W.cam + VW - 14); return it.x > W.cam - 40 && it.x < W.cam + VW + 40; });
    for (const b of R.box) { b.t++; if (b.y > 0 || b.vy > 0) { b.y += b.vy; b.vy -= .3; if (b.y <= 0) { b.y = 0; b.vy = 0; } } b.x += R.v + Math.sign(R.v || 1) * Math.min(1.6, b.t * .012); if (b.x < W.cam - 30 || b.x > W.cam + VW + 30) { b.out = 1; W.coins += Math.round(5 * W.mods.coin); W.flags.ship = (W.flags.ship || 0) + 1; Sound.sfx.pick(W.flags.ship % 8); } } R.box = R.box.filter(b => !b.out);
    if (act && !R.done && --R.feed <= 0) { R.feed = [260, 190, 230][R.i]; if (W.items.filter(i => i.name !== 'coin').length < 5) { const r = rng(); item(r < .62 ? 'bottle' : r < .82 ? 'crate' : r < .93 ? 'pickle' : 'flask', R.v > 0 ? W.cam - 18 : W.cam + VW + 18, ri(8, 62)); } }
    if (R.panel && act && !W.queue.length && !(W.spawnQ && W.spawnQ.length) && foes().length < 2 && R.t > 200) { const K = ['bum', 'gop', 'gop', 'taster', 'tray']; W.queue.push([[pick(K), ri(0, 2), rng() < .5 ? 1 : -1, ri(8, 60)], [pick(K), ri(0, 2), rng() < .7 ? -1 : 1, ri(8, 60), 50]]); }
    // Никита жалуется, пока не увидит пресс; громкоговоритель торопит
    if (act && R.i === 1 && R.t === 150) { const e = foes()[0]; if (e) sayUp(e, 'Я не сплю! Я моргаю медленно!', 120); }
    if (act && R.i === 0) { const h = W.heroes[0]; if (R.t === 130) sayUp(h, 'Я стою, а оно едет! Наконец-то!', 120); if (R.t === 270) sayUp(h, 'А куда едет?!', 90); } if (act && R.t % 900 === (R.i ? 200 : 520)) R.pa = { s: PA[(R.i + Math.floor(R.t / 900)) % PA.length], n: 150 }; if (R.pa && --R.pa.n <= 0) R.pa = null;
    const B = Sound.beat(); for (const p of R.pr) stepPress(p, R, B, act && !R.done);
  }
  // Пресс: едет по рельсу → замирает над меткой, щёлкает по долям → бьёт ровно в долю → поднимается
  // Один раз во втором цехе пресс пакует самого Никиту: три секунды бегает в подарочной коробке и сбивает врагов. Урона нет
  const canBox = h => live(h) && h.y <= 0 && ['walk', 'mv', 'hurt'].includes(h.st) && !h.hold;
  function boxHero(h) { W.flags.nikBox = 1; h.st = 'script'; h.t = 0; h.pose = undefined; h.box = 200; h.vx = h.vz = 0; h.buf = 0; h.chain = 0; hitstop(6); pop('УПАКОВАНО!', h.x, h.z, '#ff7ac0', 70); Sound.sfx.item(); sayUp(h, 'Я не подарок! Спросите кого угодно!', 120); }
  function convHero(h, H) {
    if (!(h.box > 0)) return false; if (W.ended) { h.box = 0; return false; } h.box--; h.st = 'script'; const dx = (H.r ? 1 : 0) - (H.l ? 1 : 0), dz = (H.d ? 1 : 0) - (H.u ? 1 : 0); h.vx = near(h.vx, dx * 2.9, .4); h.vz = near(h.vz, dz * 1.6, .3); if (dx) h.face = dx; h.walk += Math.abs(h.vx) + Math.abs(h.vz);
    for (const e of foes()) if (!e.part && !e.boss && !(e.bump > W.t) && e.st !== 'down' && e.y < 20 && Math.abs(e.x - h.x) < 24 + e.w * .4 && Math.abs(e.z - h.z) < 12) { e.bump = W.t + 40; hurt(e, { dmg: 8, src: h, dir: Math.sign(e.x - h.x) || h.face, kb: 3, up: 3.2, stop: 4, heavy: true, type: 'zone' }); }
    if (h.box === 0) { h.st = 'jump'; h.t = 0; h.y = .1; h.vy = 4.6; h.inv = 40; Sound.sfx.slam(); shake(4); for (let i = 0; i < 8; i++) fx('smash', h.x + ri(-14, 14), 12, h.z + 1, 24, { vx: rng() * 4 - 2, vy: 1 + rng() * 2 }); sayUp(h, 'Чек оставьте себе!', 90); }
    return true;
  }
  function stepPress(p, R, B, act) {
    p.t++; if (act && R.i === 1 && R.t > 420 && !W.flags.nikBox && !p.nik && !p.n && ['up', 'move'].includes(p.st) && canBox(W.heroes[0])) p.nik = 1; if (W.flags.nikBox) p.nik = 0;
    if (p.nik && (p.st === 'move' || p.st === 'lock' && p.b - B > .5)) { const h = W.heroes[0]; if (live(h)) { p.tx = h.x; p.tz = clamp(h.z, 8, 62); p.x = near(p.x, p.tx, 3.4); p.z = near(p.z, p.tz, 1.8); if (p.st === 'move' && p.t > 40 && Math.abs(p.x - h.x) < 8) { p.tx = p.x; p.tz = p.z; } } } if (p.st === 'up') { p.y = near(p.y, UP, 2.4); if (!act || p.y < UP) return; p.st = 'move'; p.t = 0; const h = hero(R.x0 + 240, 35), fs = foes(), q0 = rng(), a = q0 < (R.i ? .55 : .85) && fs.length ? pick(fs) : q0 < .82 ? h : null; p.tx = clamp(a ? a.x + R.v * 60 + ri(-16, 16) : R.x0 + ri(60, 400), R.x0 + 44, R.x0 + (R.panel ? 390 : 440)); p.tz = clamp(a ? a.z + ri(-6, 6) : ri(12, 58), 12, 60); for (const q of R.pr) if (q !== p && Math.abs(q.tx - p.tx) < 60) p.tx = R.x0 + 60 + (p.tx - R.x0 + 130) % 320; return; }
    if (!act) return; if (p.st === 'move') { p.x = near(p.x, p.tx, 2.6); p.z = near(p.z, p.tz, 1.2); if (p.x === p.tx && p.z === p.tz && p.t > 40) { p.st = 'lock'; p.t = 0; p.b = Math.ceil((B + 2.6) / 4) * 4 + (p.n === 1 ? 2 : 0); p.lb = Math.floor(B); } return; } // p.b — доля удара: первый и третий пресс бьют на «раз», второй на «три»
    if (p.st === 'lock') { if (p.b - B > 9) p.b = Math.ceil(B + 3); const f = Math.floor(B); if (f !== p.lb) { p.lb = f; if (p.b - B < 3.1) Sound.sfx.tick(); } p.y = UP + clamp(3 - (p.b - B), 0, 3) * 4; if (B >= p.b - .1) { if (p.t > 44) { p.st = 'slam'; p.t = 0; } else p.b += 4; } return; }
    p.y = Math.max(0, p.y - 24); if (p.y === 0 && !p.hit) {
      p.hit = 1; p.t = 0; shake(6); Sound.sfx.stomp(); Sound.sfx.clank(); puff(p.x, p.z + 6, 0, 8); fx('ring', p.x, 0, p.z, 16);
      for (const e of W.ents.slice()) if (live(e) && !e.part && !e.boss && Math.abs(e.x - p.x) < PRX + e.w * .3 && Math.abs(e.z - p.z) < PRZ + 3 && e.y < 40 && e.st !== 'aim') {
        if (e.team === 'h') { if (e.box > 0) continue; if (R.i === 1 && !W.flags.nikBox && canBox(e)) { boxHero(e); continue; } if (e.inv <= 0 && e.st !== 'solo' && hurt(e, { dmg: 16, dir: Math.sign(e.x - p.x) || 1, stop: 8, heavy: true, type: 'zone', stun: 34, kb: .2 })) { e.flat = 46; e.inv = 50; pop('БЛИН!', e.x, e.z, '#ffd84a'); } }
        else if (e.kind === 'loader' && e.hp > e.max * .55) { e.inv = 0; hurt(e, { dmg: 34, src: W.heroes[0], dir: 1, dizzy: 90, stop: 8, heavy: true, type: 'zone' }); } else { hitstop(6); pack(e); } } }
    if (p.hit && p.t > 16) { p.hit = 0; p.st = 'up'; p.t = 0; }
  }
  function convBack(W) { // стрелки на ленте нарисованы вправо: для обратного хода зеркалим полосу пола
    const R = W.ride, cam = Math.round(W.cam), v = R ? R.v : .6, belt = { belt: Math.abs(v) }; bg('conveyor', cam, W.t, belt); if (hasBg && v < -.02) { c.save(); c.beginPath(); c.rect(0, FLOOR + 5, VW, 64); c.clip(); c.translate(VW, 0); c.scale(-1, 1); drawBg('conveyor', -cam - VW, W.t, belt); c.restore(); }
    c.fillStyle = INK; c.fillRect(0, 20, VW, 8); c.fillStyle = '#6c8480'; c.fillRect(0, 21, VW, 5); c.fillStyle = '#a8c0b8'; c.fillRect(0, 21, VW, 1); if (!R) return;
    const m = R.sw > 0 && (R.sw >> 3) & 1; if (R.swT) for (const x of [90, 240, 390]) { c.fillStyle = INK; c.fillRect(x - 15, 134, 30, 15); c.fillStyle = m ? '#ffcf3a' : '#1c2c32'; c.fillRect(x - 13, 136, 26, 11); text(c, (R.sw > 0 ? -R.dir : R.dir) > 0 ? '→' : '←', x, 138, m ? INK : '#58f098', { align: 'center' }); }
    convWall(W, R, cam); for (const p of R.pr) { const x = Math.round(p.x - cam), y = FLOOR + p.z, on = p.st === 'lock' || p.st === 'slam', k = p.st === 'slam' ? 1 : on ? clamp(1 - (p.b - Sound.beat()) / 4, 0, 1) : 0; c.fillStyle = INK; c.globalAlpha = on ? .25 + .45 * k : .2; ell(x, y, PRX * (.5 + .5 * k), PRZ * (.5 + .5 * k)); if (!R.i && !W.flags.ship && !R.box.length && on) { c.globalAlpha = 1; text(c, 'ИХ СЮДА', x, y + 17, (W.t >> 3) & 1 ? '#ffffff' : '#ffd84a', { align: 'center', line: INK }); } if (on) { c.globalAlpha = Math.floor(Sound.beat() * 2) & 1 ? .95 : .55; put(CA.shade(), x, y); } c.globalAlpha = 1; }
  }
  function drawPress(p, x) {
    x = Math.round(x); const y = Math.round(FLOOR + p.z + 8 - p.y), h = Math.max(0, y - 84), R = (a, b, w, q, s) => { c.fillStyle = s; c.fillRect(a, b, w, q); }; R(x - 6, 26, 12, h, INK); R(x - 5, 26, 10, h, '#6c7494'); R(x - 3, 26, 2, h, '#cad2e2'); R(x - 14, 16, 28, 14, INK); R(x - 13, 17, 26, 12, '#c89838'); c.drawImage(Prop.get('press'), x - 26, y - 62, 52, 63);
    if (p.st === 'lock') { const n = Math.max(0, Math.ceil(p.b - Sound.beat())); for (let i = 0; i < 3; i++) { R(x - 13 + i * 9, y - 58, 8, 8, INK); R(x - 12 + i * 9, y - 57, 6, 6, 3 - n >= i ? '#ff3a4a' : '#5a2424'); } }
  }
  // Стена цеха: вывески едут вместе с залом
  function plate(x, y, l, q = '#ffd860') { const w = Math.max(...l.map(t => tr(t).length)) * 8 + 12; if (x > VW + w || x < -w) return; box(x - w / 2, y, w, l.length * 11 + 7, '#28242e', '#c89838'); l.forEach((t, i) => text(c, t, x, y + 5 + i * 11, q, { align: 'center' })); }
  function convWall(W, R, cam) {
    plate(325 - cam, 44, ['СОСТАВ: ДА']); plate(700 - cam, 44, ['ДНЕЙ БЕЗ СНА: 1096'], '#ff7a5a'); { const x = 1050 - cam; if (x > -60 && x < VW + 60) { c.strokeStyle = '#e8e0c8'; c.lineWidth = 2; c.strokeRect(x - 20, 84, 40, 66); c.beginPath(); c.arc(x + 12, 118, 3, 0, 7); c.stroke(); plate(x, 48, ['КОМНАТА ОТДЫХА', '(НАРИСОВАНА)'], '#e8e0c8'); } }
  }
  const convFront = W => { const R = W.ride; if (R && R.pa && !W.ban) plate(240 + (R.pa.n > 130 ? R.pa.n % 3 - 1 : 0), 40, [R.pa.s], '#ff9a6a'); }, convKeep = W => { const R = W.ride; if (!R || !R.pa || W.ban) return []; const w = tr(R.pa.s).length * 8 + 16; return [[240 - w / 2, 38, w, 22]]; };
  function convSprites(W) {
    const R = W.ride, L = []; if (!R) return L; for (const p of R.pr) L.push({ x: p.x, z: p.z + 2, y: 0, draw: x => drawPress(p, x) });
    if (typeof drawFriend === 'function') L.push({ x: 1395, z: -2, y: 0, draw(x, y) { drawFriend('kir', (W.t >> 4) & 1, x, y, -1); for (let i = 0; i < 3; i++) propAt('energyCan', x - 34 - i * 12, y - 2, 0); if (x > 40 && x < VW - 40 && !(W.ride && W.ride.pa) && W.t % 420 < 170) bubble(x, y - 66, 'Банка. Банка. Банка. Лучший день!'); } });
    for (const b of R.box) L.push({ x: b.x, z: b.z, y: b.y, draw(x, y) { shadowAt(b.x, b.z, b.w * .55); put(CA.gift(b.w, b.h, b.n), x + (b.t % 50 < 12 ? (b.t & 2) - 1 : 0), y, 1); if (b.t > 14 && b.t < 100) bubble(x, y - b.h - 16, b.s); } });
    return L;
  }
  function convHud(W) { const R = W.ride; if (!R) return; c.fillStyle = 'rgba(12,10,16,.7)'; c.fillRect(166, 2, 132, 30); c.drawImage(CA.gift(30, 26, 0), 170, 4, 20, 25); text(c, tr('ОТГРУЖЕНО ') + (W.flags.ship || 0), 196, 14, '#ff9ac0', { shadow: INK }); const p = R.panel; if (p && p.hp > 0) { text(c, 'ПУЛЬТ УПРАВЛЕНИЯ', 122, 240, '#fff4dc', { line: INK }); bar(122, 250, 236, 7, p.hp / p.max, '#ffb02a'); } }
  // Никита в коробке: снизу ноги, сбоку прорези для глаз
  function boxDraw(h, x, y) { const mv = Math.abs(h.vx) + Math.abs(h.vz) > .4, b = mv ? (Math.floor(h.walk / 9) & 1) * 2 : 0; c.save(); c.beginPath(); c.rect(x - 24, y - 13, 48, 16); c.clip(); drawHeroFrame(mv ? 4 + (Math.floor(h.walk / 11) & 3) : 0, x, y, h.face, h.n ? 'p2' : 'none'); c.restore(); put(CA.gift(40, 32, 1), x + (h.box < 40 ? (h.box & 2) - 1 : 0), y - 9 - b, 1); c.fillStyle = INK; c.fillRect(x + h.face * 8 - 10, y - 36 - b, 20, 8); if (h.box % 70 > 5) { c.fillStyle = '#ffffff'; for (const d of [-8, 2]) c.fillRect(x + h.face * 8 + d, y - 35 - b, 6, 6); c.fillStyle = INK; for (const d of [-8, 2]) c.fillRect(x + h.face * 8 + d + (h.face > 0 ? 3 : 0), y - 33 - b, 3, 3); } }
  // герой под прессом на секунду становится плоским
  function flatDraw(h, x, y) { if (h.box > 0) return boxDraw(h, x, y); if (h.flat > 0) { if (h.flatT !== W.t) { h.flatT = W.t; h.flat--; } const k = h.flat > 14 ? .3 : 1 - h.flat / 20; c.save(); c.translate(x, y); c.scale(1.5 - k * .5, k); drawHero2(h, 0, 0); c.restore(); } else drawHero2(h, x, y); }
  const convHeroes = W => { for (const h of W.heroes) { h.draw = flatDraw; h.onHit = () => h.box > 0 ? false : undefined; } if (W.ride) W.ride.box = []; };
  const conveyor = {
    id: 'conveyor', bg: 'conveyor', noBg: true, music: 'e_city', hpK: 1.25, len: 1440, par: 150, winText: 'УПАКОВАНО!',
    arenas: [
      { x: 0, rest: true, on: W => convOn(W, 0), waves: [[['bum', 0, 1, 24], ['gop', 0, 1, 44, 30]], [['gop', 1, 1, 24], ['bum', 2, 1, 50, 20], ['taster', 0, -1, 36, 60]], [['gop', 2, -1, 14], ['bum', 1, 1, 34, 15], ['gop', 0, 1, 56, 40]]], items: [['bottle', 260, 40]] },
      { x: 480, rest: true, on: W => convOn(W, 1), waves: [[['gop', 0, 1, 20], ['tray', 0, 1, 45, 20]], [['scoot', 0, 1, 30], ['bum', 0, -1, 20, 20], ['gop', 2, 1, 55, 50]], [['loader', 0, 1, 35], ['gop', 1, -1, 20, 40]], [['lawyer', 0, -1, 30], ['tray', 1, 1, 50, 30], ['bum', 1, 1, 12, 60]]], items: [['siphon', 240, 20]] },
      { x: 960, hold0: true, on: W => convOn(W, 2), waves: [[['gop', 0, -1, 20], ['bum', 1, -1, 48, 20]], [['auditor', 0, -1, 30], ['gop', 2, 1, 55, 40]]], items: [['mop', 200, 50], ['lunch', 90, 14]] }],
    intro: [['nik', 'Мне обещали клуб! Море, танцы! А это завод!'], ['me', 'Табличка: «Пресс пакует ВСЁ. Не стойте в тени».'], ['nik', 'Меня нельзя! У меня поясница хрупкая!']], outro: [['nik', 'Сходил в клуб. Накачал пресс.']],
    init(W) { freshArenas(W); convHeroes(W); }, onRetry: convHeroes, step: convStep, heroStep: convHero, drawBack: convBack, sprites: convSprites, drawFront: convFront, keep: convKeep, hud: convHud,
  };
  return { cart, lift, conveyor };
})();
addTR(`ВВЕРХ И ВНИЗ: ОБЪЕЗЖАЙ|UP AND DOWN: STEER|ARRIBA Y ABAJO: ESQUIVA
СТИК: ВВЕРХ И ВНИЗ|STICK: UP AND DOWN|STICK: ARRIBA Y ABAJO
{a}: БИТЬ ГИТАРОЙ|{a}: SWING GUITAR|{a}: GUITARRAZO
{b}: ПРЫГАТЬ!|{b}: JUMP!|{b}: ¡SALTA!
ТРАМПЛИН! {a} В ПОЛЁТЕ: ТРЮК|RAMP! {a} IN THE AIR: TRICK|¡RAMPA! {a} EN EL AIRE: TRUCO
РАЗВИЛКА! ВЫБИРАЙ|A FORK! CHOOSE|¡BIFURCACIÓN! ELIGE
МОСТА НЕТ! ДЕРЖИСЬ!|NO BRIDGE! HOLD ON!|¡NO HAY PUENTE!
↑ РЫНОК|↑ MARKET|↑ MERCADO
↓ ДВОРЫ|↓ YARDS|↓ PATIOS
ЧЕРЕЗ ДВОРЫ!|THROUGH THE YARDS!|¡POR LOS PATIOS!
ЧЕРЕЗ РЫНОК!|THROUGH THE MARKET!|¡POR EL MERCADO!
ЗДЕСЬ БЫЛ НИКИТА|NIKITA WAS HERE|NIKITA ESTUVO AQUÍ
СБАВЬ ЗВУК|TURN IT DOWN|BAJA EL RUIDO
ОГУРЕЧНАЯ БОЧКА!|PICKLE BARREL!|¡BARRIL DE PEPINILLOS!
ПОЛЁТ!|FLIGHT!|¡A VOLAR!
ДОЛЕТЕЛИ!|WE MADE IT!|¡LLEGAMOS!
ВИРТУОЗ!|VIRTUOSO!|¡VIRTUOSO!
ЧИСТО СЕЛ!|CLEAN LANDING!|¡BUEN ATERRIZAJE!
СОЛЬНИК!|SOLO SHOW!|¡RECITAL!
ПРИСЕЛ!|SAT DOWN!|¡SENTADO!
БОЧКА!|BARREL ROLL!|¡TONEL!
НА ЗУБАХ!|WITH TEETH!|¡CON LOS DIENTES!
СОЛЁНЫЙ УДАР!|SALTY SHOT!|¡GOLPE SALADO!
САМ НАЕХАЛ!|OWN GOAL!|¡ÉL SOLITO!
ЗАСОЛИЛИ!|PICKLED!|¡EN SALMUERA!
РАСПАКОВКА!|UNBOXING!|¡DESEMPAQUETADO!
ДРРЫНЬ!|TWAAANG!|¡DRRRIN!
ЙУ-ХУ-У!|WOO-HOO!|¡YUJUUU!
У-У-У-У!|OOOOOH!|¡UUUUH!
ПРИВИДЕНИЕ!|A GHOST!|¡UN FANTASMA!
ЗАНОС!|SKID!|¡DERRAPE!
ЯМА!|POTHOLE!|¡BACHE!
ХРЯСЬ!|CRUNCH!|¡CRAC!
БАМ!|BAM!|¡PUM!
БУЛТЫХ!|KER-SPLASH!|¡CATAPLÁN!
ПЛЮХ!|SPLASH!|¡CHOF!
ТАРАН!|RAMMED!|¡EMBESTIDA!
ЦАП!|YOINK!|¡ZAS!
ВПРИТЫК!|SO CLOSE!|¡POR POCO!
ОП-ПА!|HOPLA!|¡OPA!
ФУ-УХ!|PHEW!|¡UFFF!
 КМ/Ч| KM/H| KM/H
Зато легко ехалось.|At least it was a light ride.|Al menos iba ligero.
ДОВЕЗЕНО БУТЫЛОК: |BOTTLES DELIVERED: |BOTELLAS ENTREGADAS: 
Я на пенсии, мне можно!|I'm retired, I'm allowed!|¡Soy jubilada, puedo!
А поздороваться?!|Not even a hello?!|¿¡Y el saludo!?
Я вам звонил! Три раза!|I rang you! Three times!|¡Le llamé tres veces!
Вас не было дома!|You weren't home!|¡No estaba en casa!
Я по навигатору!|The GPS sent me!|¡Me manda el GPS!
Распишитесь!|Sign here!|¡Firme aquí!
Тут не занято?|Is this seat taken?|¿Está libre?
А чего так медленно?|Can't it go any faster?|¿Y por qué tan lento?
Передайте за проезд!|Pass my fare to the driver!|¡Pásele esto al chófer!
Уступите место!|Give up your seat!|¡Ceda el asiento!
Маршрут перестроен!|Rerouting!|¡Recalculando ruta!
Оставлю у двери!|I'll leave it at the door!|¡Se lo dejo en la puerta!
Одна звезда!|One star!|¡Una estrella!
Мои семки!|My seeds!|¡Mis pipas!
Корыто мамино!|That's my mum's tub!|¡El barreño es de mi madre!
Мама!|Mummy!|¡Mamá!
ЛИФТ ВСТАЛ! БЕЙ ПО ПУЛЬТУ!|STUCK! HIT THE PANEL!|¡PARADO! ¡DALE AL PANEL!
ПОЕХАЛИ!|OFF WE GO!|¡EN MARCHA!
Я ПЕШКОМ!|I'LL WALK!|¡VOY A PIE!
Я ПО ЛЕСТНИЦЕ!|TAKING THE STAIRS!|¡POR LA ESCALERA!
МНЕ НИЖЕ!|MY FLOOR'S LOWER!|¡YO BAJO!
Подождите!|Wait for me!|¡Esperen!
Фух... Какой этаж?|Phew... Which floor?|Uf... ¿Qué piso es?
Почти дошёл!|Almost there!|¡Casi llego!
Я просто проверил|Just checking|Solo miraba
Там сквозит|Draughty down there|Hay corriente ahí
Не мой этаж|Not my floor|No es mi piso
А-А-А-А!|AAAAAH!|¡AAAAAH!
БУЛЬК!|GLUG!|¡GLUP!
ОЙ!|OOPS!|¡AY!
ЭТАЖ |FLOOR |PISO 
 КГ| KG| KG
РАЗБЕЙ ПУЛЬТ!|SMASH THE CONSOLE!|¡ROMPE LA CONSOLA!
РЕВЕРС!|REVERSE!|¡REVERSA!
КОНВЕЙЕР СЛОМАЛСЯ ОТ СЧАСТЬЯ|CONVEYOR DIED OF JOY|LA CINTA MURIÓ DE ALEGRÍA
УПАКОВАНО!|PACKED!|¡EMPAQUETADO!
С БАНТИКОМ!|WITH A BOW!|¡CON LACITO!
ПОДАРОК!|A GIFT!|¡UN REGALO!
БЛИН!|PANCAKE!|¡TORTILLA!
Э! Выпустите!|Hey! Let me out!|¡Eh! ¡Sáquenme!
Тут темно!|It's dark in here!|¡Está oscuro!
Кому подарок?|Who am I for?|¿Para quién soy?
ОТГРУЖЕНО |SHIPPED |ENVIADOS 
ПУЛЬТ УПРАВЛЕНИЯ|CONTROL CONSOLE|PANEL DE CONTROL
ДОЕХАЛИ!|WE MADE IT!|¡LLEGAMOS!
ДОВЕЗИ БУТЫЛКИ!|DELIVER THE BOTTLES!|¡ENTREGA LAS BOTELLAS!
ТРЕТЬ ПУТИ! ВСЕ КОЛЁСА ТУТ|A THIRD! ALL WHEELS HERE|¡UN TERCIO! AÚN 4 RUEDAS
ТОРМОЗОВ НЕТ!|NO BRAKES!|¡SIN FRENOS!
Я не спешу.|I'm in no hurry.|No tengo prisa.
Вы опять сзади?|Behind me again?|¿Otra vez detrás?
Долго вы.|Took you a while.|Habéis tardado.
ВДРЕБЕЗГИ!|SMASHED!|¡HECHO AÑICOS!
Третье за день!|Third one today!|¡Ya van tres hoy!
Четвёртое!|Number four!|¡El cuarto!
Пятое. Ухожу.|Five. I quit.|El quinto. Me voy.
Фух! Целое!|Phew! Still whole!|¡Uf! ¡Entero!
УЛЫБОЧКУ!|SMILE!|¡SONRÍE!
ПРИЕХАЛИ!|WE'RE HERE!|¡LLEGAMOS!
ЛИШНИХ — ЗА КРАЙ!|TOSS THEM OFF THE EDGE!|¡TÍRALOS POR EL BORDE!
ОСТОРОЖНО, СВЕРХУ!|WATCH ABOVE!|¡OJO ARRIBA!
ПОСЛЕДНИЕ ЭТАЖИ!|LAST FLOORS!|¡ÚLTIMOS PISOS!
ПЕРЕГРУЗ! ВЫКИНЬ ОДНОГО|OVERLOAD! TOSS ONE OFF|¡SOBRECARGA! TIRA A UNO
Вверх? Не, я подожду вниз.|Going up? Nah, I'll wait for down.|¿Sube? No, espero uno que baje.
СОБЕСЕДОВАНИЕ|JOB INTERVIEW|ENTREVISTA
Кем вы видите себя через пять этажей?|Where do you see yourself in five floors?|¿Dónde se ve dentro de cinco pisos?
КОРПОРАТИВ|OFFICE PARTY|FIESTA
СОТРУДНИК ГОДА|STAFF OF THE YEAR|EMPLEADO DEL AÑO
Речь! Речь!|Speech! Speech!|¡Que hable!
Но как-то же он сюда вошёл!|But it got in here somehow!|¡Pero por algún sitio entró!
БУХГАЛТЕРИЯ|ACCOUNTING|CONTABILIDAD
Ме-е. Отчёт пресный.|Baa. This report is bland.|Bee. Informe soso.
Я нажал. Вчера.|I pressed it. Yesterday.|Pulsé. Ayer.
ТИХИЙ ЧАС|QUIET HOUR|HORA TRANQUILA
Тс-с! Люди работают!|Shh! People are working!|¡Chis! ¡Están trabajando!
Передумал! Мне вверх!|Changed my mind! Going up!|¡Cambié de idea! ¡Subo!
ВЫХОД|EXIT|SALIDA
ЗДЕСЬ БЫЛ|HERE WAS AN|AQUÍ HUBO
УЧЕБНАЯ ТРЕВОГА|FIRE DRILL|SIMULACRO
Огонь прямо как настоящий!|The fire looks so real!|¡El fuego parece de verdad!
Шорты? В офисе?!|Shorts? In the office?!|¿Pantalón corto? ¡¿Aquí?!
ЗАКАЗЧИК|THE CLIENT|EL CLIENTE
Вы ко мне? Меня нет.|Looking for me? I'm not in.|¿Me buscan? No estoy.
Мне обещали клуб! Море, танцы! А это завод!|They promised a club! Sea, dancing! This is a factory!|¡Me prometieron un club! ¡Mar, baile! ¡Es una fábrica!
Табличка: «Пресс пакует ВСЁ. Не стойте в тени».|Sign: "The press packs EVERYTHING. Stay out of the shadow."|Cartel: «La prensa empaqueta TODO. No se quede en la sombra».
Меня нельзя! У меня поясница хрупкая!|Not me! My lower back is fragile!|¡A mí no! ¡Tengo la espalda frágil!
Сходил в клуб. Накачал пресс.|Went clubbing. Got pressed.|Fui a bailar y salí planchado.
ЗАМАНИ ИХ ПОД ПРЕСС!|LURE THEM UNDER THE PRESS!|¡LLÉVALOS BAJO LA PRENSA!
ДВА ПРЕССА! НЕ ЗЕВАЙ|TWO PRESSES! LOOK SHARP|¡DOS PRENSAS! ¡ATENTO!
ИХ СЮДА|THEM HERE|AQUÍ
Мне в Барселону! А, я тут.|Ship me to Barcelona! Oh, I'm here.|¡A Barcelona! Ah, ya estoy.
А чек положили?|Is the receipt in here?|¿Pusieron el recibo?
Дует снизу!|There's a draught!|¡Entra aire!
Наконец-то я сижу.|Finally, I'm sitting down.|Por fin, sentado.
Хозяин, а где тормоз?|Boss, where's the brake?|Jefe, ¿y el freno?
Вот.|Here.|Aquí.
Доехали. А где колесо?|We made it. Where's the wheel?|Hemos llegado. ¿Y la rueda?
Оно ещё едет.|Still on its way.|Aún está de camino.
Идите, я догоню.|Go on, I'll catch up.|Id, ya os alcanzo.
Шапку надень!|Put your hat on!|¡Ponte el gorro!
Распишитесь на ходу!|Sign here! Keep driving!|¡Firme aquí! ¡Sin parar!
Одна звезда!|One star!|¡Una estrella!
До метро подкинешь?|Drop me at the station?|¿Me dejas en el metro?
Мне тут как раз выходить!|This is my stop anyway!|¡Justo me bajaba aquí!
Где мост?!|Where's the bridge?!|¿¡Y el puente!?
Обед у нас!|We're at lunch!|¡Estamos comiendo!
Меня укачивает!|I'm getting carsick!|¡Me mareo!
Лифт: «Перегруз».|Lift: "Overloaded."|Ascensor: «Exceso de peso».
Это не я! Это обеды!|It's not me! It's the lunches!|¡No soy yo! ¡Es la comida!
Подождите!|Hold the lift!|¡Esperen!
...Погода сегодня.|...Weather we're having.|...Vaya tiempo, ¿eh?
Подо... ждите...|Hold... the...|Espe... ren...
Куда по помытому?!|I just mopped that!|¡Que está fregado!
ПЛАНЁРКА: ДЕНЬ 6|MEETING: DAY 6|REUNIÓN: DÍA 6
Заберите меня!|Take me with you!|¡Sáquenme de aquí!
Я же говорил: по лестнице быстрее.|Told you the stairs are faster.|Ya lo decía yo: por la escalera, antes.
Приехали. Кто выходит? …Понятно.|We're here. Anyone getting out? ...I see.|Llegamos. ¿Quién baja? ...Entendido.
Мне ниже!|I wanted a lower floor!|¡Yo iba más abajo!
О, бухгалтерия.|Oh, Accounts.|Anda, contabilidad.
Я тут работал! Только не сюда!|I used to work here! Not here!|¡Yo trabajaba aquí! ¡Aquí no!
Ладно, я по лестнице.|Fine, I'll take the stairs.|Vale, voy por la escalera.
СОСТАВ: ДА|INGREDIENTS: YES|INGREDIENTES: SÍ
ДНЕЙ БЕЗ СНА: 1096|DAYS WITHOUT SLEEP: 1096|DÍAS SIN DORMIR: 1096
КОМНАТА ОТДЫХА|BREAK ROOM|SALA DE DESCANSO
(НАРИСОВАНА)|(PAINTED ON)|(PINTADA)
Я стою, а оно едет! Наконец-то!|I stand, it moves! At last!|¡Yo quieto y esto anda! ¡Por fin!
А куда едет?!|Wait, moves where?!|Un momento, ¿adónde va?
Кто моргнул в третьем цехе?!|Who blinked in shop three?!|¿¡Quién ha parpadeado en la nave tres!?
Смена окончена! Начинается смена!|Shift's over! Shift starts now!|¡Fin del turno! ¡Empieza el turno!
Я не сплю! Я моргаю медленно!|I'm not asleep! It's a slow blink!|¡No duermo! ¡Parpadeo despacio!
Банка. Банка. Банка. Лучший день!|Can. Can. Can. Best day ever!|Lata. Lata. Lata. ¡El mejor día!
Второй круг!|Second lap!|¡Segunda vuelta!
Чемодан не видели?|Seen my suitcase?|¿Han visto mi maleta?
Я тут уже был!|I've been here before!|¡Yo ya pasé por aquí!`);

addTR(`Я не подарок! Спросите кого угодно!|I'm no gift! Ask anyone!|¡Yo no soy un regalo! ¡Pregunten!
Чек оставьте себе!|Keep the receipt!|¡Quédense el tique!
БЕЙ ПО ПУЛЬТУ!|HIT THE PANEL!|¡DALE AL PANEL!
Я ничего не трогал!|I didn't touch anything!|¡Yo no he tocado nada!`);
