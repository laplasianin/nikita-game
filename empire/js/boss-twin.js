// Финальный босс «Никита-в-брюках», гендиректор из будущего.
// Режимы T.mode: card (табличка) → duel (зеркало) → toMeet → meet (совещание) → toFall → fall (падение) → toRoof → solo (вся артель) → dress (дым и шорты) → end.
// Всё состояние попытки лежит в T и заново собирается в start(): после поражения героя хвостов не остаётся.
// Boss.twin.cast и Boss.twin.actor(...) — рисовалка всей компании, ею пользуется и финал (ending.js).
(() => {
  const T = {}, SX = 240, PLH = 26, PLW = 36, LANES = [11, 35, 59], K = () => [1.35, 1, .85][W.diff], fr = n => Math.max(30, Math.round(n * K())), dist = (a, b) => Math.hypot(a.x - b.x, (a.z - b.z) * 1.4);
  const beat = () => Sound.beat(), bt = () => Math.floor(beat());

  // ================= КОМПАНИЯ =================
  const own = {}, SRC = { ivan: () => typeof IVAN_PNG !== 'undefined' && IVAN_PNG, kir: () => typeof KIR_PNG !== 'undefined' && KIR_PNG, vadim: () => typeof VADIM_PNG !== 'undefined' && VADIM_PNG };
  const sheet = k => { if (typeof friendSheet === 'function') return friendSheet(k); if (!own[k]) { const s = SRC[k](); if (!s) return null; own[k] = new Image(); own[k].src = s; } return own[k].complete && own[k].naturalWidth ? own[k] : null; };
  const blit = (im, x, y, ax, ay, face, s = 1) => { if (!im) return; c.save(); c.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); c.scale(face * s, s); c.drawImage(im, -ax, -ay); c.restore(); };
  const big = (k, f, x, y, face, s = 1) => { if (k === 'kir' && f > 15) { k = 'kir2'; f -= 16; } const im = sheet(k); if (!im) return; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(face * s * .5, s * .5); c.drawImage(im, f % 4 * 192, (f >> 2) * 192, 192, 192, -96, -182, 192, 192); c.restore(); };
  // Рисовалки: (x, y подошв, взгляд, t, режим idle|walk|hit|dance, масштаб)
  const CAST = {
    ilia(x, y, f, t, m, s) { if (m === 'dance' && (bt() & 3) === 3 && Boss.ilia) return Boss.ilia.il(23, x, y, f, s * .5); big('ilia', m === 'walk' ? 4 + ((t >> 3) & 3) : m === 'hit' ? (t < 12 ? 8 : 9) : m === 'dance' ? [2, 13, 3, 13][bt() & 3] : t % 220 < 60 ? 2 : (t >> 5) & 1, x, y, f, s); },
    vadim(x, y, f, t, m, s) { big('vadim', m === 'walk' ? 4 + ((t >> 3) & 3) : m === 'hit' ? (t < 12 ? 8 : 9) : m === 'dance' ? [2, 1, 13, 1][bt() & 3] : (t >> 5) & 1, x, y, f, s); },
    kir(x, y, f, t, m, s) { big('kir', m === 'walk' ? 4 + ((t >> 3) & 3) : m === 'hit' ? (t < 8 ? 8 : t < 34 ? 11 : 10) : m === 'dance' ? [0, 30, 3, 30][bt() & 3] : (t >> 5) & 1, x, y, f, s); },
    ivan(x, y, f, t, m, s) { big('ivan', m === 'walk' ? 4 + ((t >> 3) & 3) : m === 'hit' ? (t < 12 ? 12 : 13) : m === 'dance' ? [0, 2, 1, 2][bt() & 3] : t % 200 < 60 ? 2 : (t >> 5) & 1, x, y, f, s); },
    bod(x, y, f, t, m, s) { if (typeof Bodryak !== 'undefined') blit(Bodryak.robot(0, m === 'dance' ? bt() & 1 : (t >> 4) & 1, m === 'hit' ? 'hit' : 'idle'), x, y, Bodryak.ax, Bodryak.ay, 1, s); },
    boris(x, y, f, t, m, s) { const a = ART.goat, l = m === 'dance' ? a.dance : m === 'hit' ? a.mad : a.walk, i = m === 'dance' ? bt() : m === 'idle' ? 0 : t >> 2, im = l[i % l.length]; blit(im, x, y, im.width / 2, im.height - 1, f, s); },
    dush(x, y, f, t, m, s) { const a = ART.dush, l = m === 'dance' ? a.dance : m === 'hit' ? a.attack : a.idle, im = l[(m === 'dance' ? bt() : t >> 4) % l.length]; blit(im, x, y + (m === 'walk' ? -((t >> 2) & 1) : 0), im.width / 2, im.height - 1, f, s); },
    dj(x, y, f, t, m, s) { const im = ART.dj[0][[0, 1, 2, 1][(t >> 3) & 3]]; blit(im, x, y - 30 + Math.sin(t * .07) * 5, im.width / 2, im.height, f, s); },
    sloth(x, y, f, t, m, s) { blit(ART.sloth[(m === 'dance' ? bt() : t >> 5) & 1], x, y, 14, 27, f, s); },
    pink(x, y, f, t, m, s) { blit(ART.slothPink[(m === 'dance' ? bt() : t >> 5) & 1], x, y, 14, 27, f, s); },
    step(x, y, f, t, m, s) { const im = ART.stepan[m === 'dance' ? 4 : 0][(m === 'dance' ? bt() : t >> 5) & 1]; blit(im, x, y, im.width / 2, im.height - 1, f, s); },
    bel(x, y, f, t, m, s) { const im = ART.belka[m === 'dance' ? 1 : 0][(m === 'dance' ? bt() : t >> 4) & 1]; blit(im, x, y, im.width / 2, im.height - 1, f, s); },
    nik(x, y, f, t, m, s, suit = 'none') { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(s, s); drawHeroFrame(m === 'walk' ? 4 + ((t >> 3) & 3) : m === 'dance' ? 12 + (bt() & 3) : m === 'hit' ? (t < 26 ? 118 : 119) : typeof m === 'number' ? m : t % 170 < 8 ? 1 : 0, 0, 0, f, suit); c.restore(); },
    twin(x, y, f, t, m, s) { CAST.nik(x, y, f, t, m === 'talk' ? 'idle' : m, s, 'pants'); },
    // Двойник в шортах: белая рубашка и галстук на память. dance — радуется без гитары, play — играет
    count(x, y, f, t, m, s) { const up = m === 'dance' && bt() & 1; if (up) y -= 3 * s; CAST.nik(x, y, f, t, m === 'dance' ? up ? 122 : 0 : m === 'play' ? 12 + (bt() + 2 & 3) : m, s, 'snow'); if (!up && m !== 'play' && typeof m !== 'number') { c.fillStyle = '#d6322c'; c.fillRect(Math.round(x + f * 3 * s - s), Math.round(y - 25 * s), 2 * s, 8 * s); } },
  };
  const actor = (k, x, y, face = 1, t = 0, mode = 'idle', s = 1) => CAST[k](x, y, face, t, mode, s);

  // ================= РЕКВИЗИТ (рисуется один раз) =================
  let P = null;
  const props = () => {
    if (P) return P; P = {};
    P.desk = spr(100, 46, g => { g.r(1, 8, 98, 8, '#8c5038'); g.r(1, 8, 98, 2, '#c88458'); g.r(5, 16, 90, 29, '#5c3028'); g.r(5, 16, 90, 2, '#3a1c1c'); for (const x of [10, 38, 66]) { g.r(x, 21, 24, 20, '#743c30'); g.r(x, 21, 24, 1, '#a05c44'); g.r(x, 40, 24, 1, '#3a1c1c'); } g.r(43, 26, 14, 10, '#d0a048'); g.r(43, 26, 14, 1, '#f8dc90'); g.r(48, 28, 4, 6, '#5c3028'); g.r(14, 3, 20, 5, '#f4f0e4'); g.r(16, 1, 20, 5, '#ffffff'); g.r(18, 3, 12, 1, '#8890a8'); g.l(80, 8, 74, 1, '#484e6a', 2); g.e(73, 2, 2, 2, '#e43a40'); });
    P.plat = spr(76, 24, g => { g.poly([[12, 1], [75, 1], [64, 15], [1, 15]], '#f4f6ff'); g.poly([[12, 1], [75, 1], [73, 4], [10, 4]], '#2c58a8'); for (let i = 0; i < 5; i++) g.r(16 + i * 10 - (i > 2 ? 1 : 0), 12 - i * 1.6, 6, 2 + i * 1.6, ['#7cbcf8', '#4488dc', '#ffb830', '#4488dc', '#48b428'][i]); g.r(1, 15, 64, 4, '#9aa4be'); g.r(1, 15, 64, 1, '#ffffff'); g.poly([[65, 15], [75, 1], [75, 5], [65, 19]], '#6c7494'); for (const x of [14, 50]) { g.r(x, 19, 4, 2, '#484e6a'); g.r(x - 5, 21, 14, 1, '#cad2e2'); } });
    P.folder = spr(24, 20, g => { g.r(1, 4, 21, 15, '#d09030'); g.r(2, 1, 9, 4, '#d09030'); g.r(4, 3, 17, 5, '#ffffff'); g.r(1, 7, 22, 12, '#f0b848'); g.r(1, 7, 22, 1, '#ffe090'); g.r(8, 11, 9, 4, '#c04038'); });
    P.sheet = spr(14, 16, g => { g.r(1, 1, 12, 14, '#ffffff'); g.r(3, 4, 8, 1, '#8890a8'); g.r(3, 7, 6, 1, '#8890a8'); g.r(3, 10, 7, 1, '#8890a8'); g.r(8, 11, 4, 3, '#e43a40'); });
    P.slab = spr(74, 22, g => { g.poly([[2, 4], [70, 1], [73, 15], [50, 20], [30, 17], [5, 20]], '#8c7c94'); g.poly([[2, 4], [70, 1], [70, 5], [3, 8]], '#c8bcc8'); g.l(20, 6, 28, 16, '#5c5474'); g.l(48, 4, 44, 17, '#5c5474'); g.r(8, 18, 1, 3, '#d0a048'); });
    P.column = spr(30, 66, g => { g.r(3, 8, 24, 50, '#c8bcb0'); g.r(6, 8, 5, 50, '#e8dccc'); g.r(14, 8, 1, 50, '#9c90a0'); g.r(19, 8, 8, 50, '#9c90a0'); g.r(1, 2, 28, 8, '#d0a048'); g.r(1, 2, 28, 2, '#f8dc90'); g.poly([[3, 56], [10, 64], [15, 57], [22, 65], [26, 56]], '#c8bcb0'); });
    // портрет директора, директор за трибуной (0 дремлет, 1 голосует), ленивец на подушке
    const mk = (w, h, fn) => { const k = mkCanvas(w, h); fn(k.getContext('2d')); return k; };
    P.portrait = mk(44, 50, x => { x.drawImage(spr(44, 50, g => { g.r(1, 1, 42, 48, '#d0a048'); g.r(1, 1, 42, 2, '#f8dc90'); g.r(5, 6, 34, 38, '#7c4454'); g.r(10, 32, 24, 12, '#2c2838'); }), 0, 0); x.drawImage(ART.sloth[0], 8, 12); });
    P.dir = [0, 1].map(v => mk(46, 66, x => {
      if (v) x.drawImage(spr(46, 66, g => { g.l(33, 34, 39, 14, '#2c2838', 6); g.e(39, 11, 4, 4, '#8fc4f0', '#5a8fd6'); }), 0, 0);
      x.save(); x.beginPath(); x.rect(0, 8, 46, 22); x.clip(); x.drawImage(ART.sloth[v], 0, 0, 28, 20, 5, 9 + (v ? 0 : 2), 36, 26); x.restore();
      x.drawImage(spr(46, 66, g => { g.poly([[8, 34], [15, 29], [31, 29], [38, 34], [38, 48], [8, 48]], '#2c2838'); g.poly([[18, 29], [28, 29], [23, 38]], '#ffffff'); g.r(22, 31, 3, 9, '#c04038'); g.r(3, 44, 40, 5, '#a06c50'); g.r(3, 44, 40, 1, '#d89c70'); g.r(6, 49, 34, 16, '#6c4438'); g.r(9, 52, 28, 9, '#543430'); g.r(19, 53, 8, 7, '#d0a048'); }), 0, 0); }));
    P.nap = mk(52, 40, x => { x.drawImage(spr(52, 40, g => { g.e(26, 30, 24, 8, '#f4f0fa', '#c0b4d8', '#ffffff'); g.r(3, 28, 3, 3, '#ff8fc0'); g.r(46, 28, 3, 3, '#ff8fc0'); }), 0, 0); x.drawImage(ART.sloth[0], 12, 3); });
    for (const k in SRC) sheet(k); if (typeof drawBg === 'function' && drawBg.warm) { drawBg.warm('tower'); drawBg.warm('roof'); } if (typeof Prop !== 'undefined') for (let i = 0; i < 4; i++) Prop.get('sawChart', i); return P;
  };

  // ================= ОБЩЕЕ =================
  const set = (e, st, o) => { e.st = st; e.t = 0; Object.assign(e, o); };
  const heroes = () => W.heroes.filter(live);
  const free = () => { T.vic = null; for (const h of W.heroes) { if (h.hold) h.hold = null; h.on = null; if (h.st === 'script') { h.st = 'walk'; h.t = 0; } } };
  const wipe = () => { for (const s of W.shots) s.dead = true; for (const z of W.zones) z.dead = true; for (const w of W.waves) w.dead = true; T.warn = []; T.vote = null; };
  const line = (e, s, n = 130) => sayUp(e, s, n);
  const mode = m => { T.mode = m; T.t = 0; };
  const popup = (s, x, y, z, col = '#ffd84a', n = 55) => fx(s, x, y, z, n, { txt: col });

  // ================= ФАЗА 1: ЗЕРКАЛО =================
  // R — откуда бьёт, wind — замах (не короче 30 кадров), pose — поза замаха, box/dz — что показать на полу, step(e, t) -> true, когда приём кончился
  const hitAt = (e, t, from, m) => { if (t === from) { e.seen = {}; Sound.sfx.throw(); } if (t >= from && t < from + 4) strike(e, { y: [0, 52], dz: 10, stop: 5, stun: 18, kb: 1, ...m }); };
  const MOVE = {
    combo: { R: 38, wind: 34, pose: 122, box: [0, 44], step(e, t) { e.pose = t < 14 ? 100 : t < 28 ? 101 : t < 42 ? 102 : t < 54 ? 103 : 104; if (t === 1 || t === 14 || t === 28) e.vx = e.face * 1.8; if (t === 54) e.vx = e.face * 2.6; hitAt(e, t, 2, { box: [0, 38], dmg: 4 }); hitAt(e, t, 16, { box: [0, 38], dmg: 4 }); hitAt(e, t, 30, { box: [0, 40], dmg: 5 }); hitAt(e, t, 54, { box: [-4, 50], dmg: 9, kb: 3.6, up: 2.8, dz: 12 }); return t > 72; } },
    swing: { R: 46, wind: 38, pose: 103, box: [-6, 60], step(e, t) { e.pose = 104; if (t === 1) e.vx = e.face * 3.4; hitAt(e, t, 2, { box: [-6, 56], dmg: 13, kb: 4.4, up: 3, dz: 13, stop: 8 }); return t > 26; } },
    upper: { R: 40, wind: 34, pose: 8, box: [-8, 46], step(e, t) { // стоит в засаде и ждёт прыжка
      if (!e.fired) { const h = hero(e.x, e.z); e.pose = 8; e.vx = near(e.vx, clamp((h.x - e.x) * .05, -1, 1), .2); if (h.y > 14 && Math.abs(h.x - e.x) < 80 || t > 34) { e.fired = t; e.face = Math.sign(h.x - e.x) || e.face; e.vx = clamp((h.x - e.x) * .08, -4, 4); } return false; }
      const q = t - e.fired; e.pose = 106; hitAt(e, q, 1, { box: [-10, 44], y: [0, 96], dmg: 12, kb: 1.6, up: 6, dz: 14, stop: 8 }); return q > 30; } },
    tackle: { R: 130, wind: 36, pose: 8, box: [0, 170], step(e, t) { e.pose = 109; if (t === 1) { e.seen = {}; Sound.sfx.dash(); } e.vx = e.face * 5; if (t % 4 === 0) puff(e.x - e.face * 12, e.z, 0, 1); if (t < 32) strike(e, { box: [-6, 24], y: [0, 40], dz: 11, dmg: 12, kb: 3.6, up: 3, stop: 6 }); if (e.x < 26 || e.x > 454) { set(e, 'dizzy', { dizzy: 95, vx: -e.face * 1.6, heavy: false }); shake(5); Sound.sfx.clank(); popup('БОНК!', e.x, 60, e.z); return false; } return t > 32; } },
    grab: { R: 60, wind: 36, pose: 110, box: [0, 84], step(e, t) { e.pose = 110; e.vx = e.face * 3.6; const h = hero(e.x, e.z), f = (h.x - e.x) * e.face; if (live(h) && f > -8 && f < 26 && Math.abs(h.z - e.z) < 13 && h.y < 8 && h.inv <= 0 && !['fall', 'down', 'getup', 'solo', 'ko'].includes(h.st)) { if (h.hold) { h.hold = null; } h.st = 'script'; h.pose = 11; h.vx = h.vz = 0; h.face = -e.face; T.vic = h; T.mash = 0; Sound.sfx.pop(); set(e, 'held', { vx: 0 }); line(e, 'Обнимемся по-деловому!', 60); return false; } return t > 24; } },
    slam: { R: 150, wind: 32, pose: 8, step(e, t) { if (t === 1) { const h = hero(e.x, e.z), tx = clamp(h.x + h.vx * 14, 30, 450), tz = clamp(h.z, 6, 64); e.vx = (tx - e.x) / 46; e.vz = (tz - e.z) / 46; e.vy = GRAV * 23; e.y = .1; zone({ x: tx, z: tz, rx: 40, rz: 17, warn: 46, act: 5, dmg: 14, kb: 2.6, up: 3.4 }); Sound.sfx.jump(); } e.pose = t < 24 ? 9 : 108; if (t > 40 && e.y <= 0 && !e.fired) { e.fired = 1; e.vx = e.vz = 0; e.pose = 105; shake(6); Sound.sfx.stomp(); puff(e.x, e.z, 0, 8); fx('ring', e.x, 0, e.z, 18); } if (e.fired) e.pose = 105; return t > 66; } },
    guard: { R: 400, wind: 0, pose: 122, step(e, t) { const h = hero(e.x, e.z); e.block = true; e.pose = 122; e.face = Math.sign(h.x - e.x) || e.face; e.vx = near(e.vx, 0, .2); if (t > 70) { e.block = false; return true; } return false; } },
    drink: { R: 400, wind: 0, pose: 3, step(e, t) { e.pose = 3; e.vx = e.vz = 0; if (t === 1) { line(e, 'Спасибо, моё любимое!', 110); T.drinks++; T.drinkT = W.t; } if (t === 30 || t === 60) Sound.sfx.drink(); if (t === 92) { heal(e, Math.round(e.max * .09)); return true; } return false; } },
    // раз в десять секунд показывает «улучшенный» приём Никиты: долго готовится, а кончается всегда конфузом
    opt: { R: 400, wind: 0, pose: 2, step(e, t) {
      const k = e.opt, h = hero(e.x, e.z), end = (s, n = 150) => { popup(s, e.x, Math.min(70, e.y + 60), e.z); Sound.sfx.boing(); set(e, 'dizzy', { dizzy: n, vx: 0, vz: 0, heavy: false }); return false; };
      if (t === 1) { line(e, inTurn(OPT), 56); Sound.sfx.power(); } if (t < 58) { e.vx = near(e.vx, 0, .3); e.vz = near(e.vz, 0, .3); e.pose = t < 34 ? 2 : k === 'swing' ? 103 : 8; e.face = Math.sign(h.x - e.x) || e.face; return false; }
      const q = t - 58; if (q === 0) { e.seen = {}; e.dir = e.face; Sound.sfx.dash(); popup(OPTN[k], e.x, 72, e.z, '#7cbcf8', 60); if (k === 'upper') { e.vy = 11; e.y = .1; } }
      if (k === 'upper') { e.pose = e.vy > 0 ? 106 : 115; if (q < 8) strike(e, { box: [-10, 34], y: [0, 70], dz: 12, dmg: 6, kb: 1.4, up: 4, stop: 6 }); if (q > 8 && e.y <= 0) { shake(8); Sound.sfx.slam(); puff(e.x, e.z, 0, 8); return end('УШЁЛ НА ПОВЫШЕНИЕ'); } return false; }
      if (k === 'smash' || k === 'slam') { if (q === 1) { e.pose = 105; strike(e, { box: [-20, 50], y: [0, 30], dz: 16, dmg: 6, kb: 1.6, up: 3, stop: 6 }); shake(9); Sound.sfx.stomp(); fx('ring', e.x + e.dir * 24, 0, e.z, 18); puff(e.x + e.dir * 24, e.z, 0, 6); } e.pose = 105; e.jx = q > 16 ? (q >> 1 & 1) * 2 - 1 : 0; if (q === 46) { e.jx = 0; return end('ГИТАРА ЗАСТРЯЛА', 160); } return false; }
      if (k === 'air') { e.pose = 107; if (e.y <= 0) { if (q > 90) return end('ВСЁ МИМО'); e.y = .1; e.vy = 5.4; e.seen = {}; Sound.sfx.jump(); } e.vx = e.dir * 2.6; if (e.x < 40 && e.dir < 0 || e.x > 440 && e.dir > 0) e.dir = e.face = -e.dir; strike(e, { box: [-4, 24], y: [-4, 30], dz: 9, dmg: 5, kb: 2, up: 2.6, stop: 5 }); return false; }
      e.pose = k === 'tackle' ? 109 : 104; e.vx = e.dir * (k === 'tackle' ? 7.4 : 3.2); if (k !== 'tackle') { e.face = (q >> 2) & 1 ? e.dir : -e.dir; if (q % 10 === 0) Sound.sfx.throw(); } if (q % 4 === 0) puff(e.x - e.dir * 12, e.z, 0, 1); strike(e, { box: k === 'tackle' ? [-6, 24] : [-34, 46], y: [0, 48], dz: 10, dmg: 6, kb: 3, up: 3, stop: 6, around: k !== 'tackle' });
      if (e.x < 26 && e.dir < 0 || e.x > 454 && e.dir > 0 || k === 'swing' && q > 66) { if (k === 'tackle') { shake(7); Sound.sfx.clank(); } return end(k === 'tackle' ? 'БОНК!' : 'УКАЧАЛО', 160); } return false; } },
    // раз за бой он пробует «Соло», но суперудар завис на согласовании
    veto: { R: 400, wind: 0, pose: 118, step(e, t) { e.vx = e.vz = 0; e.pose = t < 60 ? 118 : 11; if (t === 1) { line(e, 'СОЛО!', 50); Sound.sfx.solo(); } if (t === 60) { T.stamp = 50; shake(6); Sound.sfx.slam(); popup('НЕ СОГЛАСОВАНО!', e.x, 122, e.z, '#ff5a4a', 80); e.bub = null; set(e, 'dizzy', { dizzy: 130, heavy: false }); } return false; } },
  };
  const OPT = [L0('Этот удар я оптимизировал!|I\'ve optimised that move!|¡Ese golpe lo he optimizado!'), L0('Твой приём. Версия два!|Your move. Version two!|Tu golpe. ¡Versión dos!'), L0('То же самое, но в брюках!|The same thing, but in trousers!|¡Lo mismo, pero con pantalón!'), L0('Учись, как надо. По слайдам!|Watch and learn. I have slides!|Mira y aprende. ¡Traigo diapositivas!')], OPTN = { swing: 'РАЗМАХ 2.0', upper: 'ВЗЛЁТ 2.0', smash: 'УДАР 2.0', slam: 'УДАР 2.0', tackle: 'РАЗБЕГ 2.0', air: 'ПРЫЖОК 2.0' };
  const heard = new Map(), inTurn = a => { const i = (heard.has(a) ? heard.get(a) + 1 : 0) % a.length; heard.set(a, i); return a[i]; }; // по кругу, без повтора подряд
  const EDIT = ['Мелкие правки!', L0('Шрифт не тот! Переделать!|Wrong font! Redo it!|¡Esa letra no! ¡Rehacer!'), L0('Верни как было! Но лучше!|Put it back! But better!|¡Como estaba! ¡Pero mejor!'), L0('Финал! Финал два! Точно финал!|Final! Final two! Final final!|¡Final! ¡Final dos! ¡Final de verdad!')], DROP = ['Приземлимся в четверг!', 'Это не падение! Это быстрый спуск!', L0('Кто согласовал дыру в полу?!|Who approved a hole in the floor?!|¿¡Quién aprobó un agujero en el suelo!?'), L0('Брюки не раскроются!|These trousers aren\'t a parachute!|¡El pantalón no hace de paracaídas!')];
  const SAYJ = ['Не мни! Там стрелки!', 'Прыгай, прыгай. Подожду внизу.', L0('Зачем прыгать? Есть лифт.|Why jump? There\'s a lift.|¿Para qué saltar? Hay ascensor.')], SAYS = ['Стоишь? Дай обниму!', L0('Удели мне минуту! Лицом!|Got a minute? Bring your face!|¿Tienes un minuto? ¡Trae la cara!')], SAYF = ['Ай! То есть: принято к сведению!', 'Этот удар я репетировал. На планёрке.', 'Шорты не масштабируются!', 'Я не жалуюсь! Я информирую!'];
  function choose(e, h) {
    const d = dist(e, h), S = T.S, l = [], add = (n, w) => { if (w > 0 && n !== T.last) l.push([n, w]); }, k = e.hp / e.max;
    if (k < .5 && !T.veto) { T.veto = true; return 'veto'; } if (T.optAt === undefined) T.optAt = W.t + 160; if (T.hmv && W.t > T.optAt) { T.optAt = W.t + 600; e.opt = T.hmv; T.hmv = null; return 'opt'; }
    add('combo', d < 130 ? 3 : 1.4); add('swing', 2); add('tackle', d > 90 ? 3 : .8); add('grab', S.still > .55 ? 7 : 1); add('upper', S.jump > 1.7 ? 7 : .3); add('slam', d > 80 ? 2.2 : 1); add('guard', S.hit > 5 ? 2 : 0); add('drink', k < .8 && d > 100 && T.drinks < 3 && W.t - T.drinkT > 500 ? 5 : 0);
    let r = rng() * l.reduce((s, q) => s + q[1], 0); for (const [n, w] of l) if ((r -= w) <= 0) { T.last = n; break; }
    if (T.last === 'upper' && S.jump > 1.7) line(e, inTurn(SAYJ), 100); else if (T.last === 'grab' && S.still > .55) line(e, inTurn(SAYS), 100); else if (rng() < .22) line(e, inTurn(SAYF), 120); return T.last;
  }
  const rest = e => { const n = Math.round((e.hp < e.max * .5 ? 34 : 52) * [1.5, 1, .7][W.diff]); set(e, 'idle', { cd: n, block: false, heavy: true, fired: 0 }); };
  function duel(e) {
    const h = hero(e.x, e.z), dx = h.x - e.x, dz = h.z - e.z; if (e.cd > 0) e.cd--;
    switch (e.st) {
      case 'idle': { // кружит на средней дистанции, лицом к герою
        e.face = Math.sign(dx) || e.face; const tx = h.x - Math.sign(dx || 1) * 84, tz = clamp(h.z + Math.sin(W.t * .02) * 20, 4, 66); e.vx = near(e.vx, clamp((tx - e.x) * .06, -1.5, 1.5), .14); e.vz = near(e.vz, clamp((tz - e.z) * .06, -.9, .9), .1);
        if (e.cd <= 0 && live(h)) { e.mv = choose(e, h); set(e, 'go', { fired: 0 }); } break; }
      case 'go': { const M = MOVE[e.mv]; e.face = Math.sign(dx) || e.face; const R = M.R, ax = Math.abs(dx), wx = ax > R ? Math.sign(dx) : ax < R - 26 && R < 200 && R > 100 ? -Math.sign(dx) : 0; e.vx = near(e.vx, wx * 2.3, .22); e.vz = near(e.vz, R > 300 ? 0 : clamp(dz * .1, -1.4, 1.4), .2); if (R > 300 || (!wx && Math.abs(dz) < 7) || e.t > 80) { set(e, M.wind ? 'wind' : 'act'); if (M.wind) popup('!', e.x, e.ht + 14, e.z, '#ff3a4a', 26); } break; }
      case 'wind': { const M = MOVE[e.mv]; e.pose = M.pose; e.vx = near(e.vx, 0, .3); e.vz = near(e.vz, 0, .3); if (e.t < 12) e.face = Math.sign(dx) || e.face; if (e.t >= fr(M.wind)) set(e, 'act', { seen: {} }); break; }
      case 'act': if (e.mv !== 'tackle' && e.mv !== 'grab' && e.mv !== 'slam') { e.vx = near(e.vx, 0, .16); e.vz = near(e.vz, 0, .2); } if (MOVE[e.mv].step(e, e.t) && e.st === 'act') set(e, 'rec', { vx: 0, vz: 0, block: false }); break;
      case 'rec': e.pose = 117; e.vx = near(e.vx, 0, .3); if (e.t > Math.round(40 * K())) rest(e); break;
      case 'held': { const v = T.vic; e.pose = e.t & 8 ? 111 : 110; if (!v || !live(v)) { T.vic = null; rest(e); break; } v.x = clamp(e.x + e.face * 36, 14, 466); v.z = e.z - .2; v.y = 0; v.st = 'script'; v.pose = 11;
        if (T.mash >= [3, 5, 6][W.diff]) { T.vic = null; v.st = 'walk'; v.t = 0; v.inv = 30; popup('ВЫРВАЛСЯ!', v.x, 64, v.z, '#a8e85c'); Sound.sfx.boing(); set(e, 'dizzy', { dizzy: 80, vx: -e.face * 2, heavy: false }); } else if (e.t > 44) { T.vic = null; v.st = 'walk'; v.inv = 0; e.pose = 112; hurt(v, { dmg: 13, src: e, dir: e.face, kb: 5, up: 4, stop: 8, heavy: true }); set(e, 'rec', { pose: 112 }); } break; }
      case 'stag': e.pose = 11; e.vx = near(e.vx, 0, .12); if (e.t > 13) { set(e, 'idle', { cd: Math.min(e.cd, 10) }); } break;
      case 'hurt': set(e, 'stag'); break; // отпустили из захвата
      case 'dizzy': e.pose = 11; e.vx = near(e.vx, 0, .1); e.vz = 0; if (e.t > e.dizzy) rest(e); break;
      case 'grabbed': e.pose = 11; e.vx = e.vz = 0; if (!W.heroes.some(q => q.hold === e)) set(e, 'stag', { heavy: true }); break;
      case 'thrown': e.pose = 115; if (e.y <= 0 && e.t > 2) { set(e, 'lie', { vx: e.vx * .4 }); shake(4); Sound.sfx.land(); puff(e.x, e.z, 0, 4); } break;
      case 'lie': e.pose = 116; e.inv = 2; e.vx = near(e.vx, 0, .2); if (e.t > 34) set(e, 'rise'); break;
      case 'rise': e.pose = 117; e.inv = 12; if (e.t > 16) { rest(e); e.cd = Math.min(e.cd, 6); T.combo = 0; } break;
      default: e.vx = near(e.vx, 0, .2); e.vz = near(e.vz, 0, .2);
    }
  }
  function duelHit(h, e) {
    stale(h, e);
    if (e.st === 'drink' || (e.st === 'act' && e.mv === 'drink')) { popup('ФЛЯЖКА ВЫПАЛА!', e.x, 70, e.z, '#a8e85c'); item('flask', clamp(e.x, 30, 450), clamp(e.z + 8, 4, 66), 20).vy = 4; line(e, 'Эй! Это корпоративное!', 90); set(e, 'thrown', { vx: h.dir * 2, vy: 3, y: .1 }); return; }
    if (e.st === 'act' && e.mv === 'veto') return; // ждём печать
    if (e.st === 'grabbed') { if (h.up) set(e, 'thrown', { heavy: true, vx: h.dir * h.kb, vy: Math.min(6.4, h.up), y: .1, face: -h.dir }); return; }
    if (e.st === 'act' || e.st === 'held' || (e.st === 'wind' && (!h.heavy || e.t > 16))) return; // замахнулся: лёгким не сбить, тяжёлым — только в начале
    if (!h.up && !h.dizzy && e.st !== 'dizzy') { T.combo = W.t - T.comboT < 60 ? T.combo + 1 : 1; T.comboT = W.t; if (T.combo > 3) { T.combo = 0; e.mv = pick(['swing', 'combo', 'grab']); T.last = e.mv; set(e, 'wind', { fired: 0, vx: 0 }); popup('!', e.x, e.ht + 14, e.z, '#ff3a4a', 26); return; } }
    e.block = false; if (h.dizzy) set(e, 'dizzy', { dizzy: h.dizzy, vx: 0, heavy: false }); else if (h.up) set(e, 'thrown', { heavy: true, vx: h.dir * (h.kb || 2), vy: h.up, y: Math.max(e.y, .1), face: -h.dir }); else if (e.st !== 'dizzy' && e.st !== 'thrown') set(e, 'stag', { vx: h.dir * (h.kb || 1), face: -h.dir });
  }

  // ================= ФАЗА 2: СОВЕЩАНИЕ =================
  const KPI = ['КОЛЕНО: ОТДАНО НА ПОДРЯД', L0('СЕКРЕТ УСПЕХА: ЧИТАТЬ ЭТИКЕТКИ|KEY TO SUCCESS: READ THE LABELS|CLAVE DEL ÉXITO: LEER ETIQUETAS'), 'РАДОСТЬ: ТОЛЬКО ПО ЗАПИСИ', 'ГРАФИК ПАДАЕТ: ПЛОХО ПОВЕСИЛИ', 'ШОРТЫ: УДЛИНЕНЫ ДО БРЮК', 'СЛЕДУЮЩИЙ СЛАЙД: ПРЕДЫДУЩИЙ', 'ЗЕВКИ: ПЛЮС 300%'], KSAY = ['Кто за? Кто спит? Единогласно!', 'Вопрос на пять минут! До вечера!', 'Спина у меня... в порядке!', L0('Кто против? Не успели. Принято!|Against? Too slow. Approved!|¿En contra? Tarde. ¡Aprobado!')];
  const DIRS = [[96, 4], [240, 4], [344, 4]];
  const shields = () => W.ents.filter(q => q.kind === 'slide' && !q.gone);
  function addShields() {
    const hp = Math.round(112 * [.75, 1, 1.15][W.diff] * T.co); T.smax = hp * 3;
    for (let i = 0; i < 3; i++) addEnt({ kind: 'slide', boss: true, heavy: true, noStagger: true, fixed: true, hp, w: 22, ht: 50, dz: 4, x: 540, z: LANES[i], tx: [330, 312, 330][i], lane: i, i, face: -1, noShadow: false,
      step(s) { s.x = near(s.x, s.tx + (s.push || 0), 5); s.push = near(s.push || 0, 0, .8); s.z = near(s.z, LANES[s.lane], .5); if (s.flash > 0 && s.t !== W.t) s.t = W.t; },
      onHit(h, s) { if (T.mode !== 'meet') return false; s.push = (h.dir || 1) * 6; if (h.type === 'shot') h.dmg *= 1.5; }, onDead: s => { breakSlide(s); return false; },
      draw(s, x, y) { const im = propImg('slide'), j = s.flash > 2 ? 1 : 0, k = s.hp / s.max; if (W.heroes.some(h => live(h) && h.z < s.z && Math.abs(h.x - s.x) < 44)) c.globalAlpha = .45; c.fillStyle = INK; c.fillRect(x - 24, y - 8, 4, 9); c.fillRect(x + 20, y - 8, 4, 9); c.drawImage(s.flash > 2 ? hitOf(im) : im, x - 35 + j * 2, y - 54); c.fillStyle = '#2c58a8'; c.fillRect(x - 30 + j * 2, y - 50, 44, 7); text(c, ['РОСТ', 'ПЛАН', 'СОН'][s.i], x - 28, y - 50, '#ffffff'); c.fillStyle = '#28324c'; if (k < .75) crack(x - 20, y - 14, 1); if (k < .5) crack(x + 6, y - 42, -1); if (k < .25) crack(x + 24, y - 20, 1); c.globalAlpha = 1; bar(x - 18, y - 62, 36, 3, k, '#7cbcf8'); } });
  }
  const crack = (x, y, d) => { for (let i = 0; i < 12; i++) c.fillRect(Math.round(x + i * d * 1.3), Math.round(y - i + (i % 3) * 3), 2, 2); };
  const shard = (x, y, k, f) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, q = f.t; c.fillStyle = ['#f4f6ff', '#2c58a8', '#ffb830', '#48b428'][i & 3]; c.fillRect(Math.round(x + Math.cos(a) * q * (1.2 + i % 3)), Math.round(y - 26 - Math.sin(a) * q * 1.8 + q * q * .1), 5 - (i & 1) * 2, 4); } };
  function breakSlide(s) {
    s.gone = true; T.broken++; fx(shard, s.x, 0, s.z, 34); shake(8); flash('#ffffff', 5); hitstop(8); Sound.sfx.slam(); Sound.sfx.crystal(); popup('МИНУС СЛАЙД!', s.x, 70, s.z);
    if (T.broken < 3) { line(T.e, ['Это был рабочий вариант!', 'Кто трогал мастер-слайд?!'][T.broken - 1], 140); T.next = Math.max(T.next, 60); if (T.broken === 1) item('lunch', s.x - 30, 40, 30); } else toFall();
  }
  function toMeet(e) { wipe(); free(); mode('toMeet'); e.hp = 1; e.inv = 9999; set(e, 'thrown', { vx: 2.6, vy: 4.4, y: Math.max(e.y, .1), heavy: true, block: false }); slowmo(30); flash('#fff4dc', 10); shake(8); Sound.sfx.slam(); W.combo = 0; }
  function stepToMeet(e) {
    const t = T.t; if (t < 50) { duel(e); e.inv = 9999; return; } if (t === 50) { set(e, 'script', { pose: 2, vx: 0, vz: 0 }); line(e, 'Так. Это надо вынести на совещание.', 110); }
    if (t > 90 && t < 160) { e.face = 1; e.vx = clamp((424 - e.x) * .08, -4, 4); e.vz = clamp((34 - e.z) * .08, -2, 2); e.pose = Math.abs(e.vx) > .4 ? 4 + ((t >> 2) & 3) : 0; } if (t === 160) { e.vx = e.vz = 0; e.x = 424; e.z = 34; e.face = -1; e.pose = 20 + 100; T.deskY = 200; }
    if (T.deskY > 0) { T.deskY = Math.max(0, T.deskY - 11); if (!T.deskY) { shake(8); Sound.sfx.stomp(); puff(410, 40, 0, 8); } } if (t === 185) { banner('ДАВАЙТЕ СИНХРОНИЗИРУЕМСЯ', 110, '#7cbcf8'); Sound.sfx.boing(); }
    if (t > 185) T.scr = Math.min(1, T.scr + .025); if (t === 205) addShields(); if (t === 262) enterMeet(e, 40);
  }
  // Начало фазы 2: сюда приходят и по сюжету, и с чекпойнта (стол, экран и щиты уже на местах)
  function enterMeet(e, next) {
    this_.phase = 1; T.deskY = 0; T.scr = 1; T.next = next; if (!shields().length) { addShields(); for (const s of shields()) s.x = s.tx; } T.plats = [{ x: -60, z: 23, y: PLH, vx: .7, a: 60, b: 230 }, { x: 560, z: 49, y: PLH, vx: -.7, a: 70, b: 240 }];
    Object.assign(e, { part: true, hp: 1, inv: 9999, x: 424, z: 34, y: 0, vx: 0, vz: 0, face: -1 }); set(e, 'script', { pose: 0 }); mode('meet');
  }
  // Полоса пилы: пунктир и стрелка у края, потом сам график
  const saw = (lane, side, n) => T.warn.push({ k: 'saw', z: LANES[lane], side, t: 0, n });
  function fireSaw(w) { Sound.sfx.dash(); shot({ x: w.side > 0 ? VW + 24 : -24, z: w.z, y: 13, vx: -w.side * 3 * [.8, 1, 1.15][W.diff], dmg: 9, r: 11, kb: 2.2, up: 2.8, life: 420, pierce: 6, name: 'sawChart', step(s) { if (s.t % 9 === 0) fx('spark', s.x, 2, s.z, 6); }, draw(s, x, y) { const im = propImg('sawChart', (s.t >> 1) & 3); c.drawImage(im, Math.round(x - 14), Math.round(y - 14)); }, onReflect(s) { popup('ГРАФИК РАЗВЕРНУЛСЯ!', s.x, 60, s.z, '#a8e85c'); s.vx *= 1.2; s.dmg = 18; } }); }
  const folder = (x, z, warn) => zone({ x, z, rx: 19, rz: 9, warn, act: 5, h: 70, dmg: 9, kb: 1.4, up: 2.4, onFire(q) { Sound.sfx.slam(); shake(3); puff(q.x, q.z, 0, 4); }, draw(q, x, y, k) { if (k <= 1) { c.globalAlpha = .3 + .15 * Math.sin(q.t * .4); c.fillStyle = '#ff3a4a'; ell(x, y, q.rx, q.rz); c.globalAlpha = .6; ell(x, y, q.rx * k, q.rz * k); c.globalAlpha = 1; } const u = Math.min(1, k); c.drawImage(P.folder, x - 12, Math.round(y - 16 - (1 - u * u) * 230)); } });
  // «Правки»: слайд-стена проносится по линиям; спастись можно на свободной линии, на платформе или в прыжке
  const sweep = lane => zone({ x: 190, z: LANES[lane], rx: 236, rz: 10, rect: true, h: 18, warn: Math.max(56, fr(62)), act: 14, dmg: 11, kb: 3.4, up: 3, onFire() { Sound.sfx.dash(); shake(4); }, draw(q, x, y, k) {
    if (k <= 1) { c.globalAlpha = .2 + .1 * Math.sin(q.t * .3); c.fillStyle = '#ff3a4a'; c.fillRect(0, y - 11, 424, 22); c.globalAlpha = .4; c.fillRect(Math.round(424 * (1 - k)), y - 11, Math.round(424 * k), 22); c.globalAlpha = 1; if (q.t & 8) for (let i = 0; i < 4; i++) text(c, '←', 60 + i * 96, y - 4, '#ffffff', { shadow: INK }); return; }
    const u = (q.t - q.warn) / q.act; for (let i = 0; i < 4; i++) { c.globalAlpha = 1 - i * .24; c.drawImage(propImg('slide'), Math.round(424 - u * 520 + i * 26) - 35, y - 46); } c.globalAlpha = 1; } });
  function meet(e) {
    const t = T.t; e.x = 424; e.z = 34; e.face = -1; e.pose = T.vote && T.vote.t < 90 ? 120 : (t >> 5) & 1 ? 2 : 0;
    for (const p of T.plats) { p.x += p.vx; if (p.x > p.b && p.vx > 0 || p.x < p.a && p.vx < 0) p.vx = -p.vx; }
    for (const w of T.warn) if (++w.t >= w.n) { w.dead = true; if (w.k === 'saw') fireSaw(w); } T.warn = T.warn.filter(w => !w.dead);
    if (t % 460 === 459) { for (const s of shields()) s.lane = (s.lane + 1) % 3; popup('СЛЕДУЮЩИЙ СЛАЙД!', 396, 84, 30, '#7cbcf8'); Sound.sfx.flip(); }
    if (t % 330 === 60 && !W.items.some(q => q.name === 'crate' || q.name === 'bottle')) { item(rng() < .5 ? 'crate' : 'bottle', ri(80, 230), ri(12, 60), 150); }
    const v = T.vote; if (v) { v.t++; if (v.t === 24 || v.t === 38 || v.t === 52) { v.n++; Sound.sfx.item(); } if (v.t >= 60 && (v.t - 60) % 26 === 0 && v.shot < v.n) { v.shot++; const h = pick(heroes().length ? heroes() : W.heroes); folder(clamp(h.x, 20, 380), clamp(h.z, 4, 66), fr(52)); for (let i = 0; i < [0, 1, 2][W.diff] + (T.broken > 1 ? 1 : 0); i++) folder(ri(30, 280), ri(6, 64), fr(52) + 6 + i * 6); } if (v.t > 150) T.vote = null; }
    if (--T.next > 0) return; const a = T.seq[T.si++ % T.seq.length], b = T.broken; T.next = Math.round([128, 106, 90][b] * [1.3, 1, .85][W.diff]);
    if (a === 'saw') { const n = Math.min(W.diff ? 3 : 2, 1 + b), l = [0, 1, 2].sort(() => rng() - .5); for (let i = 0; i < n; i++) saw(l[i], b && i === 1 ? -1 : 1, fr(48) + i * 20); }
    else if (a === 'vote') { T.vote = { t: 0, n: 0, shot: 0 }; T.kpi = (T.kpi + 1) % KPI.length; line(e, inTurn(KSAY), 110); }
    else { const f = ri(0, 2); for (let i = 0; i < 3; i++) if (i !== f && (W.diff || i !== (f + 1) % 3)) sweep(i); line(e, inTurn(EDIT), 80); }
  }
  // Герой на летающих слайдах: true — шаг героя уже сделан здесь
  function meetHero(h, k) {
    for (const s of shields()) if (Math.abs(s.z - h.z) < 12 && h.y < 44 && h.x > s.x - 28 && h.x < s.x + 14) h.x = s.x - 28; h.x = Math.min(h.x, 366); const on = h.on;
    if (on) { if (h.st === 'fall' || h.st === 'ko' || Math.abs(h.x - on.x) > PLW + 4 || Math.abs(h.z - on.z) > 14) { h.on = null; if (h.st === 'walk') { h.st = 'jump'; h.t = 0; } } else { h.y = on.y; h.vy = 0; h.x += on.vx; if (h.st === 'jump') h.st = 'walk'; if (k.b && h.st === 'walk' && !h.hold) { h.on = null; h.st = 'jump'; h.t = 0; h.vy = 5.7; Sound.sfx.jump(); return true; } } }
    else if (h.vy < 0 && (h.st === 'jump' || h.st === 'mv' && h.mv === 'air')) for (const p of T.plats) if (Math.abs(h.x - p.x) < PLW && Math.abs(h.z - p.z) < 14 && h.y <= p.y + 1 && h.y > p.y - 9) { h.on = p; h.y = p.y; h.vy = 0; h.st = 'walk'; h.t = 0; Sound.sfx.land(); }
    return false;
  }

  // ================= ФАЗА 3: ПАДЕНИЕ =================
  function toFall() { wipe(); mode('toFall'); T.e.part = false; T.e.inv = 9999; slowmo(26); shake(10); Sound.sfx.rumble(); line(T.e, 'Этого не было в презентации...', 120); for (const h of heroes()) h.inv = 0; }
  function stepToFall(e) {
    const t = T.t; e.pose = t < 90 ? 11 : 10; if (t % 6 === 0) shake(3 + t / 30); if (t % 12 === 0) puff(ri(20, 460), ri(4, 66), 0, 3); if (t === 60) { banner('БАШНЯ НЕ СОГЛАСОВАНА!', 80, '#ff7a5a'); Sound.sfx.stomp(); } T.crack = Math.min(1, t / 100);
    if (t === 112) { flash('#ffffff', 8); Sound.sfx.slam(); Sound.sfx.rumble(); enterFall(e); }
  }
  // Начало фазы 3; again — с чекпойнта: этажи уже летят, пол не показываем
  function enterFall(e, again) {
    free(); this_.phase = 2; W.stage.noAssist = true; W.items = []; T.d = again ? 470 : 0; T.v = again ? 10 : .5; T.floor = 404; T.d0 = 0; T.say = null; W.flags.noShadow = true; T.next = 60; T.again = again; const hp = Math.round(300 * [.75, 1, 1.15][W.diff] * T.co);
    Object.assign(e, { hp, max: hp, inv: 70, part: false, fixed: true, noShadow: true, vx: 0, vz: 0, z: 35, chain: 0 }); set(e, 'hover', { cd: 110 }); for (const h of W.heroes) Object.assign(h, { fixed: true, noShadow: true, vx: 0, vz: 0, carry: null, tum: 0, atk: 0, dash: 0, dcd: 0, chain: 0 }); mode('fall');
  }
  const NOTF = 75; // столько кадров держим «404: не найден», потом счёт пошёл
  const flyTo = (e, x, y, sp, k = .08) => { e.vx = near(e.vx, clamp((x - e.x) * k, -sp, sp), .4); e.vy = near(e.vy, clamp((y - e.y) * k, -sp, sp), .4); };
  function debris(x, kind) { T.warn.push({ k: 'deb', x, kind, t: 0, n: fr(42) }); }
  function fireDeb(w) { const S = { slab: [P.slab, 30, 14], column: [P.column, 13, 40], portrait: [P.portrait, 19, 30], slide: [propImg('slide'), 28, 30], desk: [P.desk, 36, 24] }[w.kind], im = S[0]; Sound.sfx.throw(); shot({ x: w.x, z: 35, y: -80, vy: 5.2 + T.v * .06, r: S[1], reflect: false, dmg: 9, kb: 2, up: 2.4, pierce: 9, life: 80, noShadow: true, draw(s, x, y) { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(Math.round(Math.sin(s.t * .06 + s.x) * 3) * .12); c.drawImage(im, -im.width >> 1, -im.height >> 1); c.restore(); } }); }
  function stepFall() {
    const t = T.t, e = T.e; T.v = Math.min(15 + (1 - e.hp / e.max) * 7, T.v + .22); T.d += T.v; if (t <= NOTF) T.d0 = T.d; T.floor = Math.max(-9, 404 - Math.floor((T.d - T.d0) / 60)); if (T.say && --T.say.n <= 0) T.say = null; if (t === NOTF + 6 && !T.again) banner('ПАДЕНИЕ', 70, '#ffd84a'); if (t % 150 === 1) Sound.sfx.rumble();
    for (const w of T.warn) if (++w.t >= w.n) { w.dead = true; fireDeb(w); } T.warn = T.warn.filter(w => !w.dead);
    if (t > 130 && --T.next <= 0) { const h = pick(heroes().length ? heroes() : W.heroes), kd = ['slab', 'column', 'portrait', 'slide', 'desk'], low = e.hp < e.max * .5; T.next = Math.round((low ? 74 : 92) * [1.4, 1, .8][W.diff]); T.debN++;
      if (T.debN % 5 === 0) { const g = ri(0, 4); for (let i = 0; i < 5; i++) if (Math.abs(i - g) > (W.diff ? 0 : 1)) debris(50 + i * 95, i & 1 ? 'portrait' : 'slab'); } else debris(clamp(h.x + (T.debN % 2 ? 0 : ri(-120, 120)), 30, 450), pick(kd)); }
    if (t % 420 === 300 && heroes().some(h => h.hp < h.max * .7)) shot({ x: ri(90, 390), z: 35, y: -60, vy: 1.5, r: 18, reflect: false, dmg: 0, life: 230, noShadow: true, draw(s, x, y) { c.drawImage(P.nap, Math.round(x - 26), Math.round(y - 20 + Math.sin(s.t * .1) * 3)); propAt('pickle', x + 14, y - 20); }, onHit(s, h) { heal(h, 25); Sound.sfx.item(); s.dead = true; popup('СПИ СПОКОЙНО!', s.x, s.y + 40, 35, '#a8e85c'); return false; } });
  }
  function air(e) {
    const h = hero(e.x), dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy); if (e.cd > 0) e.cd--; if (W.t - (e.lastHit || 0) > 70) e.chain = 0; const bob = Math.sin(W.t * .07) * 12;
    switch (e.st) {
      case 'hover': e.pose = (W.t >> 3) & 1 ? 10 : 9; e.face = Math.sign(dx) || 1; if (!e.side || W.t % 260 === 0) e.side = h.x < SX ? 1 : -1; flyTo(e, clamp(h.x + e.side * 128, 40, 440), clamp(70 + bob * 2 + dy * .4, 0, 130), 2.5); if (e.cd <= 0 && T.t > 100) { e.mv = d < 78 ? 'spin' : pick(T.lastAir === 'dash' ? ['papers', 'papers', 'dash'] : ['dash', 'dash', 'papers']); T.lastAir = e.mv; set(e, 'wind'); popup('!', e.x, e.y + 60, 35, '#ff3a4a', 26); if (rng() < .4) { const s = inTurn(DROP); T.say = { s, n: 60 + 3 * tr(s).length }; } } break;
      case 'wind': e.vx *= .85; e.vy *= .85; e.pose = { dash: 8, papers: 103, spin: 103 }[e.mv]; if (e.mv === 'dash') { if (e.t < fr(44) - 16) { const q = Math.max(1, d); e.ax = dx / q; e.ay = dy / q; e.face = Math.sign(dx) || 1; } } else e.face = Math.sign(dx) || 1; if (e.t >= fr({ dash: 44, papers: 36, spin: 32 }[e.mv])) { set(e, 'act', { seen: {} }); Sound.sfx.dash(); } break;
      case 'act': if (e.mv === 'dash') { e.pose = 109; e.vx = e.ax * 8.4; e.vy = e.ay * 8.4; strike(e, { box: [-20, 24], y: [-14, 46], dz: 30, dmg: 12, kb: 3, up: 3, stop: 6 }); if (e.t % 3 === 0) fx('dust', e.x, e.y + 20, 34, 10); if (e.t > 34 || e.x < 24 || e.x > 456 || e.y < -20 || e.y > 146) set(e, 'open', { vx: -e.ax * 2, vy: -e.ay * 2 }); }
        else if (e.mv === 'papers') { e.pose = 112; if (e.t === 2) { const n = W.diff + (e.hp < e.max * .5 ? 3 : 2), a = Math.atan2(dy, dx); for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .3; shot({ x: e.x + e.face * 14, z: 35, y: e.y + 24, vx: Math.cos(q) * 3.4, vy: Math.sin(q) * 3.4, dmg: 7, r: 8, kb: 1.4, up: 1.6, life: 160, noShadow: true, draw(s, x, y) { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate((s.t >> 2) * .78); c.drawImage(P.sheet, -7, -8); c.restore(); } }); } } if (e.t > 24) set(e, 'open', { short: 1 }); }
        else { e.pose = 104; e.face = (e.t >> 2) & 1 ? 1 : -1; if (e.t < 16) strike(e, { box: [-52, 52], y: [-24, 62], dz: 30, dmg: 11, kb: 3.4, up: 3, stop: 6, around: true }); if (e.t > 18) set(e, 'open', { short: 1 }); } break;
      case 'open': e.pose = (W.t >> 2) & 1 ? 10 : 11; flyTo(e, clamp(e.x, 70, 410), clamp(e.y, 20, 120), 1.4); if (e.t > (e.short ? 46 : 84) * K()) { e.short = 0; set(e, 'hover', { cd: Math.round((e.hp < e.max * .5 ? 26 : 46) * K()) }); } break;
      case 'stag': e.pose = 11; e.vx *= .9; e.vy *= .9; if (e.t > 16) set(e, 'hover', { cd: Math.min(e.cd, 24) }); break;
      case 'away': e.pose = 115; e.inv = 3; flyTo(e, h.x < SX ? 420 : 60, 80, 7, .14); if (e.t > 34) set(e, 'hover', { cd: 20 }); break;
      default: set(e, 'hover', { cd: 30 });
    } e.x = clamp(e.x + e.vx, 22, 458); e.y = clamp(e.y + e.vy, -22, 148);
  }
  function fallHit(h, e) { if (T.t < 70) return false; e.lastHit = W.t; e.chain = (e.chain || 0) + (h.type === 'shot' ? 0 : 1); if (e.st === 'act' && e.mv !== 'papers') return; if (e.chain >= 6) { e.chain = 0; set(e, 'away', { vx: h.dir * 6, vy: 3 }); if ((T.flew = (T.flew || 0) + 1) < 4) popup('УЛЕТЕЛ!', e.x, e.y + 60, 35); return; } if (e.st === 'wind' && !h.heavy) return; if (e.st !== 'open') set(e, 'stag'); e.vx = h.dir * 2.2; }
  // Полёт героя: стик ведёт, удар сам подтягивает к двойнику, прыжок — рывок с неуязвимостью
  function fallHero(h, H, k) {
    const e = T.e, dx = (H.r ? 1 : 0) - (H.l ? 1 : 0), dy = (H.u ? 1 : 0) - (H.d ? 1 : 0); if (!live(h)) { h.y -= 2; h.pose = 115; if (h.st === 'fall' || h.st === 'down') h.st = 'script'; return true; }
    const move = () => { h.x = clamp(h.x + h.vx, 18, 462); h.y = clamp(h.y + h.vy, -26, 146); h.z = 35; }; h.on = null; if (h.dcd > 0) h.dcd--;
    if (T.t < 40) { h.st = 'script'; h.pose = 10; h.vx = h.vy = 0; h.x += (110 + h.n * 40 - h.x) * .06; h.y += (74 - h.y) * .07; h.z += (35 - h.z) * .1; h.inv = 2; return true; }
    if (h.st === 'solo' || h.st === 'drink') { h.vx *= .9; h.vy *= .9; move(); h.vy = 0; return false; }
    if (h.st === 'fall' || h.st === 'hurt' || h.st === 'dizzy') { h.tum = h.st === 'fall' ? 26 : 14; h.vx = clamp(h.vx, -4, 4); h.vy = clamp(h.vy, -3, 3); h.inv = h.tum + 26; h.atk = 0; } h.st = 'script';
    if (h.tum > 0) { h.tum--; h.pose = 115; h.vx *= .94; h.vy *= .94; move(); return true; }
    if (k.c) { if (h.courage >= 100 && !H.d) solo(h); else drink(h); if (h.st !== 'script') return true; }
    if (k.b && !h.dcd && !h.atk) { const q = dx || dy ? Math.hypot(dx, dy) : 1; h.dash = 13; h.dcd = 34; h.vx = (dx || dy ? dx : h.face) / q * 7; h.vy = dy / q * 7; h.inv = Math.max(h.inv, 14); Sound.sfx.dash(); }
    if (h.dash > 0) { h.dash--; h.pose = 109; if (h.vx) h.face = Math.sign(h.vx); if (h.dash % 3 === 0) fx('dust', h.x, h.y + 20, 34, 10); move(); return true; }
    const ex = e.x - h.x, ey = e.y - h.y, ed = Math.hypot(ex, ey); h.face = Math.abs(ex) > 6 ? Math.sign(ex) : h.face;
    if (h.buf && !(h.atk > 6)) { h.buf = 0; h.atk = 15; h.seen = {}; h.chain = h.chainT > 0 ? (h.chain + 1) % 4 : 0; h.chainT = 40; Sound.sfx.throw(); if (ed < 100 && live(e)) { h.vx = clamp(ex * .11, -6, 6); h.vy = clamp(ey * .13, -5, 5); } }
    if (h.atk > 0) { h.atk--; const f = h.chain === 3; h.pose = [107, 101, 107, 104][h.chain]; if (h.atk > 3 && h.atk < 13) strike(h, { box: [-10, f ? 52 : 40], y: [-22, 58], dz: 30, dmg: f ? 13 : 7, kb: 2, stun: 14, stop: f ? 8 : 4, heavy: f }); h.vx *= .9; h.vy *= .9; }
    else { h.vx = near(h.vx, dx * 3.2, .34); h.vy = near(h.vy, dy * 2.9, .32); h.pose = dx || dy ? 9 : (W.t >> 3) & 1 ? 10 : 9; } move(); return true;
  }

  // ================= КРЫША: СОЛО ВСЕЙ АРТЕЛИ =================
  function toRoof(e) { wipe(); mode('toRoof'); this_.hideBar = true; e.hp = 1; e.inv = 99999; set(e, 'script', { pose: 115, vx: 0, vy: 0 }); slowmo(40); flash('#ffffff', 14); shake(12); hitstop(12); Sound.sfx.slam(); Sound.sfx.power(); for (const h of W.heroes) { h.dash = h.tum = h.atk = 0; } W.combo = 0; }
  function stepToRoof(e) {
    const t = T.t; if (t < 90) { T.v = Math.max(3, T.v * .985); T.d += T.v; T.floor = Math.max(1, Math.round(T.floor * .93)); e.x += (330 - e.x) * .05; e.y += (30 - e.y) * .05; e.pose = (t >> 3) & 1 ? 115 : 10; if (t === 30) line(e, 'Колено! КОЛЕНО!', 60); return; }
    if (t === 90) { T.roof = true; W.flags.noShadow = false; flash('#ffffff', 26); Sound.sfx.stomp(); Sound.play('e_final', true); T.e.fixed = false; Object.assign(e, { x: 372, z: 34, y: 150, vy: 0, noShadow: false, face: -1, pose: 115 }); W.heroes.forEach((h, i) => { if (!live(h)) { h.hp = Math.round(h.max * .5); h.dying = false; h.gone = false; } Object.assign(h, { fixed: false, noShadow: false, st: 'script', pose: 10, x: 92 - i * 36, z: 46 + i * 12, y: 170, vx: 0, vy: 0, vz: 0, face: 1, inv: 0 }); }); banner('КРЫША ПРИЕХАЛА!', 110, '#ffd84a'); }
    if (e.y <= 0 && !T.landed) { T.landed = 1; e.pose = 116; shake(9); Sound.sfx.stomp(); puff(e.x, e.z, 0, 8); } if (t === 175) e.pose = 117; if (t === 195) { e.pose = 122; }
    if (t === 200) say([['twin', 'Колено! КОЛЕНО! Оно не прошло!'], ['nik', 'Вот! Вот теперь это я!']], () => { mode('solo'); T.f = { i: 0, st: 'in', t: 0, ok: 0 }; joinIn(); });
  }
  // at — кадр попадания; spot — место в хоре [x, z, масштаб]
  const ACTS = [
    { k: 'ilia', l: L0('Дай запястье! Оба!|Give me your wrist! Both!|¡Dame la muñeca! ¡Las dos!'), n: 'ИЛЮША', a: 'ОБЛАКО ПАРФЮМА', x: 128, s: .9, at: 16, spot: [58, 2, .9], draw(t, a, e) { for (let i = 0; i < 14; i++) { const q = (t - i * 2) / 18; if (q > 0 && q < 1.4) { const k = Math.min(1, q); c.globalAlpha = .55 * (1.4 - q); c.fillStyle = ['#e8a0ff', '#ffc8f0', '#b890ff'][i % 3]; ell(lerp(a.x + 14, e.x, k) + Math.sin(i * 5) * 10, lerp(a.y - 40, e.y - 26, k) + Math.cos(i * 7) * 10, 8 + k * 14, 6 + k * 10); } } c.globalAlpha = 1; } },
    { k: 'vadim', l: ZAIM, n: 'ДЯДЯ ВАДИМ', a: 'КОМПЛЕКСНЫЙ ОБЕД', x: 176, s: 1, at: 28, spot: [128, 3, .8], draw(t, a, e) { const q = (t - 12) / 16; if (q > 0 && q < 1) { const im = propImg('lunch'); c.save(); c.translate(Math.round(lerp(a.x + 20, e.x, q)), Math.round(lerp(a.y - 50, e.y - 44, q) - Math.sin(q * 3.14) * 60)); c.rotate(t * .4); c.drawImage(im, -28, -20, 56, 40); c.restore(); } if (q >= 1) for (let i = 0; i < 16; i++) { const u = t - 28, g = i * 2.4; c.fillStyle = ['#ffb84a', '#e8504a', '#98d050'][i % 3]; c.fillRect(Math.round(e.x + Math.cos(g) * u * 2), Math.round(e.y - 40 - Math.sin(g) * u * 1.6 + u * u * .12), 4, 4); } } },
    { k: 'kir', l: L0('Раз! Нет, грязно. Раз!|One! No, sloppy. One!|¡Uno! No, feo. ¡Uno!'), n: 'КИРЮШКА', a: 'УДАР ЗА ПУСТЫЕ СТРОКИ', x: 170, s: 1, at: 18, spot: [172, 3, .8], dash: 130, draw(t, a, e) { if (t > 18) text(c, 'ЗАСЧИТАНО!', e.x, e.y - 74 - (t - 18) * .5, '#a8e85c', { align: 'center', line: INK }); } },
    { k: 'ivan', l: L0('Я против! Или за! АПЧХИ!|I object! Or not! ACHOO!|¡Me opongo! ¡O no! ¡ACHÍS!'), n: 'ИВАН-НЕ-ИВАН', a: 'АПЧХИ! ИЛИ НЕТ', x: 176, s: 1, at: 16, spot: [214, 3, .8], draw(t, a, e) { if (t < 12) return; for (let i = 0; i < 26; i++) { const q = ((t * .06 + i * .137) % 1), y = a.y - 58 + (i * 37 % 60 - 30) * (.3 + q); c.fillStyle = i % 3 ? '#e8f8ff' : '#a8d8f0'; c.fillRect(Math.round(a.x + 24 + q * 240), Math.round(y), 22, 2); if (i % 6 === 0) c.drawImage(P.sheet, Math.round(a.x + 24 + q * 250), Math.round(y + Math.sin(t * .2 + i) * 10)); } text(c, 'АПЧХИ!', a.x + 90, a.y - 104, '#ffffff', { align: 'center', scale: 2, line: INK, wave: t * .5 }); } },
    { k: 'bod', l: L0('Хр-р-р... БОДРЕЕ!.. Хр-р...|Zzz... WAKE UP!.. Zzz...|Zzz... ¡DESPERTAD!.. Zzz...'), n: 'ЭДУАРД БОДРЯК', a: 'ЛУЧ БОДРОСТИ', x: 120, s: .9, at: 12, spot: [448, 2, .56], draw(t, a, e) { if (t < 10 || t > 46 || typeof Bodryak === 'undefined') return; const y = Math.round(a.y - 92), h = 16 + (t & 2) * 4; for (let x = a.x + 20; x < e.x - 4; x += 32) c.drawImage(Bodryak.laser, Math.round(x), Math.round(lerp(y, e.y - 26, (x - a.x) / (e.x - a.x)) - h), 33, h * 2); } },
    { k: 'boris', l: L0('Ме-е! За аренду!|Baa! That\'s for the rent!|¡Bee! ¡Por el alquiler!'), n: 'КОЗЁЛ БОРИС', a: 'РОГАМИ ПО РЕГЛАМЕНТУ', x: 150, s: 1.5, at: 22, spot: [256, 5, 1], dash: 330, draw() {} },
    { k: 'nik', l: L0('И от колена!|And this one\'s from my knee!|¡Y esta, de parte de mi rodilla!'), n: 'НИКИТА', a: 'ПОСЛЕДНИЙ АККОРД', x: 150, s: 1, at: 34, draw(t, a) { if (t < 20) return; for (let i = 0; i < 18; i++) { const g = i * .8 + t * .02, r = (t - 20) * 7 % 300; c.drawImage(propImg(i & 1 ? 'noteA' : 'noteB'), Math.round(a.x + 10 + Math.cos(g) * (r + i * 9)), Math.round(a.y - 40 - Math.sin(g) * (r + i * 9) * .6)); } } },
  ];
  function joinIn() { const A = ACTS[T.f.i]; T.f.st = 'in'; T.f.t = 0; Sound.sfx.cheer(.7); if (A.k !== 'nik') T.al.push({ k: A.k, x: -130, tx: A.x, z: 40, s: A.s, ts: A.s, off: 0, m: 'walk', t: 0 }); }
  function stepSolo(e) {
    const f = T.f, A = ACTS[f.i], a = T.al.find(q => q.k === A.k), h = W.heroes[0]; f.t++; for (const q of T.al) { q.t++; q.x += (q.tx - q.x) * .13; q.s += (q.ts - q.s) * .13; if (q.tz !== undefined) q.z += (q.tz - q.z) * .13; }
    if (f.st === 'in') { T.zt = 1; if (A.k === 'nik') { h.x += (150 - h.x) * .14; h.z += (44 - h.z) * .1; h.pose = f.t < 24 ? 4 + ((f.t >> 2) & 3) : 118; } if (f.t > 26) { f.st = 'wait'; f.t = 0; if (a) a.m = 'idle'; } }
    else if (f.st === 'wait') { T.zt = 1.12; if (f.t > 4 && pads.some(p => p.hit.a || p.hit.ok) || f.t > 170) { const b = beat(), off = Math.abs(b - Math.round(b)), good = f.t <= 170 && off < .24; f.st = 'hit'; f.t = 0; f.good = good; if (good) f.ok++; Sound.sfx.strum(good, f.i); if (a) { a.m = 'hit'; a.t = 0; } if (A.k === 'nik') { Sound.sfx.power(); h.pose = 118; } } }
    else { T.zt = A.k === 'nik' ? 1.3 : 1.2; const t = f.t; if (a && A.dash) a.off = t < 4 ? 0 : t < A.at ? (t - 4) / (A.at - 4) * A.dash : A.k === 'boris' ? A.dash : Math.max(0, A.dash - (t - A.at) * 5);
      if (t === A.at) { const last = A.k === 'nik'; shake(last ? 14 : 8); flash(last ? '#fff0a0' : WHO[A.k][1], last ? 24 : 7); Sound.sfx.slam(); Sound.sfx.hitFoe(true, f.i); fx('hit', e.x, 26, e.z + 2, 12, { big: 1 }); e.pose = last ? 115 : 11; e.vy = last ? 8 : A.k === 'boris' ? 5 : 2.2; e.y = .1; e.vx = last ? .5 : 0; if (last) { slowmo(36); h.pose = 119; } } if (t > A.at && t < A.at + 26 && A.k !== 'nik') e.jx = Math.sin(t * 1.7) * 3; else e.jx = 0;
      if (A.k === 'nik' && e.y <= 0 && t > A.at + 4) { if (e.pose === 115) { shake(8); Sound.sfx.stomp(); puff(e.x, e.z, 0, 8); } e.pose = 116; e.vx = 0; }
      if (t > (A.k === 'nik' ? 130 : 62)) { e.x = clamp(e.x, 340, 400); if (a) { const [x, z, s] = A.spot; if (a.off) { a.x += a.off; a.off = 0; } Object.assign(a, { tx: x, tz: z, ts: s, m: 'dance' }); } if (++f.i < ACTS.length) joinIn(); else { f.i--; mode('dress'); T.zt = 1; e.pose = 117; } } }
  }
  function stepDress(e) {
    const t = T.t, h = W.heroes[0]; if (h.pose !== 0 && t === 30) h.pose = 0; for (const q of T.al) { q.t++; q.x += (q.tx - q.x) * .13; q.s += (q.ts - q.s) * .13; if (q.tz !== undefined) q.z += (q.tz - q.z) * .13; }
    if (t === 50) { e.pose = 0; e.face = -1; say([['twin', L0('Колено ноет. Спина. И брюки жмут. Двадцать лет жмут!|My knee aches. My back. And these trousers pinch. For twenty years!|Me duele la rodilla. La espalda. Y aprietan los pantalones. ¡Veinte años!')], ['nik', L0('Полегчало?|Feel better?|¿Mejor?')], ['twin', L0('Полегчало.|Much better.|Mucho mejor.')]]); }
    if (t > 60 && t < 104) { if (t % 3 === 0) fx('dust', e.x + ri(-16, 16), ri(4, 46), e.z + 4, 26, {}); if (t === 62) Sound.sfx.fire(); if (t % 4 === 0) puff(e.x, e.z + 3, ri(0, 30), 5); } if (t === 84) { T.shorts = true; e.pose = 0; Sound.sfx.pop(); Sound.sfx.charm(); }
    if (t === 112) Sound.sfx.win(); if (t === 134) say([['me', L0('Колено: «Наконец-то свет!»|The knee: "Daylight, at last!"|La rodilla: «¡Por fin, luz!»')]]);
    if (t === 144) { mode('end'); W.ban = null; e.gone = true; W.boss = null; }
  }

  // ================= БОСС =================
  const this_ = Boss.twin = {
    name: 'Никита-в-брюках', col: '#c04038', phases: 3, phase: 0, cast: CAST, actor, big, sheet, props, T,
    // from — фаза, до которой игрок уже дошёл: после поражения бой начинается сразу с неё
    start(W, from = 0) {
      const again = W.falls > 0 || from > 0; for (const k in T) delete T[k]; props(); this.phase = 0; this.hideBar = false; W.stage.noAssist = false; W.flags.noShadow = false;
      Object.assign(T, { mode: again ? 'duel' : 'card', t: 0, S: { jump: 0, still: 0, hit: 0 }, drinks: 0, drinkT: -400, warn: [], broken: 0, plats: [], seq: ['saw', 'vote', 'sweep'], si: 0, next: 60, kpi: 0, scr: 0, deskY: 200, d: 0, v: 0, floor: 404, crack: 0, al: [], z: 1, zt: 1, debN: 0, combo: 0, comboT: 0, co: W.heroes.length > 1 ? 1.4 : 1 });
      const hp = Math.round(400 * [.75, 1, 1.15][W.diff] * T.co);
      T.e = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, team: 'e', hp, w: 11, ht: 46, dz: 2, x: 360, z: 36, face: -1, st: 'idle', cd: again ? 90 : 50, pose: 0, walk: 0,
        step(e) { e.t++; if (e.inv > 0 && e.inv < 9000) e.inv--; const m = T.mode; if (m === 'duel') duel(e); else if (m === 'meet') meet(e); else if (m === 'fall') air(e); e.walk += Math.abs(e.vx) + Math.abs(e.vz); if (m === 'duel' || m === 'toMeet') e.x = clamp(e.x, 22, 458); },
        onHit(h, e) { const m = T.mode; if (m === 'duel') return duelHit(h, e); if (m === 'fall') return fallHit(h, e); if (m === 'meet' && W.t - (T.nag || -99) > 70) { T.nag = W.t; popup('СНАЧАЛА СЛАЙДЫ!', e.x - 30, 70, e.z, '#ff7a5a'); } return false; },
        onDead(e) { if (T.mode === 'duel') toMeet(e); else if (T.mode === 'fall') toRoof(e); else e.hp = 1; return false; },
        draw: drawTwin });
      if (from === 1) enterMeet(T.e, 80); else if (from >= 2) enterFall(T.e, true);
      W.botTarget = h => { if (T.mode !== 'meet') return null; let b = null, bd = 1e9; for (const s of shields()) { const d = Math.abs(s.z - h.z) + s.hp * .4; if (d < bd) { bd = d; b = s; } } return b; };
    },
    step() { T.t++; const e = T.e, m = T.mode; if (T.stamp > 0 && --T.stamp === 0 && m === 'duel') line(e, 'Как это не согласовано?!', 100); T.z += (T.zt - T.z) * .12; if (m === 'card') { if (T.t > 210 || T.t > 40 && pads.some(p => p.hit.a || p.hit.ok)) { mode('duel'); banner('ЗЕРКАЛО', 70); } } else if (m === 'toMeet') stepToMeet(e); else if (m === 'toFall') stepToFall(e); else if (m === 'fall') stepFall(); else if (m === 'toRoof') stepToRoof(e); else if (m === 'solo') stepSolo(e); else if (m === 'dress') stepDress(e); },
    hpK() { const e = T.e, m = T.mode; if (m === 'card' || m === 'duel') return 2 / 3 + e.hp / e.max / 3; if (m === 'toMeet') return 2 / 3; if (m === 'meet') return 1 / 3 + shields().reduce((s, q) => s + q.hp, 0) / T.smax / 3; if (m === 'toFall') return 1 / 3; return m === 'fall' ? e.hp / e.max / 3 : 0; },
    hud() {
      if (T.mode === 'card') return card(T.t); if (T.mode === 'fall') { const s = T.t <= NOTF ? tr('ЭТАЖ 404: НЕ НАЙДЕН') : tr('ЭТАЖ ') + T.floor, w = Math.max(88, s.length * 8 + 16); panel(240 - (w >> 1), 4, w, 17, '#2c3454', '#d0a048'); text(c, s, 240, 9, '#f8dc90', { align: 'center' }); if (T.t < 290 && T.t > 90) hint('{a} бить, {b} рывок, лети к нему!'); }
      if (T.mode === 'meet' && T.t < 200) hint('Разбей слайды!');
      if (T.vic) { const n = W.t >> 3 & 1; text(c, hintKeys('ЖМИ {a}, ВЫРЫВАЙСЯ!'), 240, 104 + n, '#ffd84a', { align: 'center', line: INK }); }
      if (T.mode === 'solo') { soloHud(); const A = ACTS[T.f.i], h0 = W.heroes[0], a = A.k === 'nik' ? { x: h0.x, z: h0.z, s: 1 } : T.al.find(q => q.k === A.k); if (a && T.f.st === 'hit' && T.f.t < 60) bubble(Math.max(96, a.x + (a.off || 0) * .3), FLOOR + a.z - 84 * Math.min(1.1, a.s), A.l); }
    },
  };
  const hint = s => { s = hintKeys(s); const w = s.length * 8 + 14; panel(240 - (w >> 1), 218, w, 17, '#2c3454', '#d0a048'); text(c, s, 240, 223, '#fff4dc', { align: 'center' }); };
  function drawTwin(e, x, y) {
    if (T.mode === 'end') return; let p = e.pose || 0; if ((e.st === 'idle' || e.st === 'go') && T.mode === 'duel') p = Math.abs(e.vx) + Math.abs(e.vz) > .4 ? 4 + (Math.floor(e.walk / 11) & 3) : 0; x += Math.round(e.jx || 0); if (T.shorts) return CAST.count(x, y, e.face, T.t, 'idle', 1);
    if (T.mode === 'meet' || T.mode === 'toMeet' && T.t > 170 || T.mode === 'toFall') y -= 20; if (e.st === 'wind') x += (W.t >> 1) & 1; drawHeroFrame(p, x, y, e.face, 'pants'); if (e.flash > 1 || e.st === 'wind' && (W.t >> 2) & 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = e.flash > 1 ? .8 : .35; drawHeroFrame(p, x, y, e.face, 'pants'); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    if (T.stamp > 0) { const q = Math.min(1, (50 - T.stamp) / 8); c.drawImage(ART.stamp, x - 33, Math.round(y - 100 - (1 - q) * 60 - (T.stamp < 20 ? (20 - T.stamp) * 6 : 0))); }
  }
  // В полёте реплика сбоку от двойника, с той стороны, где нет героя: лица не закрывает
  function sideSay(e, s) {
    const l = wrap(tr(s), 15), w = Math.max(...l.map(q => q.length)) * 8 + 10, h = l.length * 10 + 7, y0 = FLOOR + e.z - e.y - 34, hx = W.heroes[0].x; let d = hx < e.x ? 1 : -1; if (d > 0 ? e.x + 20 + w > VW - 4 : e.x - 20 - w < 4) d = -d;
    const x = Math.round(d > 0 ? e.x + 20 : e.x - 20 - w), y = Math.round(clamp(y0 - h / 2, 26, 240 - h)), up = d > 0 === hx > e.x && Math.abs(hx - e.x) < w + 40 ? -34 : 0, Y = Math.max(26, y + up); c.fillStyle = INK; c.fillRect(x - 1, Y - 1, w + 2, h + 2); c.fillRect(d > 0 ? x - 6 : x + w, Y + h - 9, 6, 6); c.fillStyle = '#fff4dc'; c.fillRect(x, Y, w, h); c.fillRect(d > 0 ? x - 4 : x + w - 1, Y + h - 8, 5, 4); l.forEach((q, i) => text(c, q, x + 5, Y + 4 + i * 10, '#2a1c30'));
  }
  // Табличка на весь экран: два Никиты лицом друг к другу
  function card(t) {
    const k = clamp(t / 16, 0, 1), o = clamp((t - 190) / 20, 0, 1), sl = (1 - k) * 480 - o * 520; c.fillStyle = '#180c18'; c.globalAlpha = 1 - o; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; c.save(); c.translate(Math.round(sl), 0);
    c.fillStyle = '#5a2a34'; c.beginPath(); c.moveTo(190, 0); c.lineTo(520, 0); c.lineTo(520, 270); c.lineTo(270, 270); c.fill(); c.fillStyle = '#3a6a58'; c.beginPath(); c.moveTo(-40, 0); c.lineTo(184, 0); c.lineTo(264, 270); c.lineTo(-40, 270); c.fill();
    for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,.06)'; const x = (i * 60 + t * 2) % 720 - 120; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22, 0); c.lineTo(x + 102, 270); c.lineTo(x + 80, 270); c.fill(); } c.restore();
    c.save(); c.translate(Math.round(108 - (1 - k) * 260 - o * 300), 232); c.scale(3, 3); drawHeroFrame(t > 90 ? 122 : 0, 0, 0, 1); c.restore(); c.save(); c.translate(Math.round(372 + (1 - k) * 260 + o * 300), 232); c.scale(3, 3); drawHeroFrame(t > 90 ? 122 : 0, 0, 0, -1, 'pants'); c.restore();
    c.fillStyle = INK; c.fillRect(0, 22, VW, 62); c.fillStyle = '#d0a048'; c.fillRect(0, 24, VW, 2); c.fillRect(0, 80, VW, 2); const s = 'НИКИТА-В-БРЮКАХ', q = clamp((t - 14) / 10, 0, 1); if (q > 0) { text(c, s, 240 + (1 - q) * 300, 34, '#ffd84a', { align: 'center', scale: tr(s).length > 19 ? 2 : 3, line: '#8c2434' }); text(c, 'ГЕНЕРАЛЬНЫЙ ДИРЕКТОР ИЗ БУДУЩЕГО', 240 - (1 - q) * 300, 65, '#fff4dc', { align: 'center' }); }
    if (t > 90) text(c, 'НИКИТА ПРОТИВ НИКИТЫ', 240, 246, '#ffffff', { align: 'center', scale: 2, line: INK });
  }
  function soloHud() {
    const f = T.f, A = ACTS[f.i], q = f.st === 'in' ? clamp(f.t / 12, 0, 1) : 1, o = f.st === 'hit' ? clamp((f.t - 44) / 14, 0, 1) : 0, x = (1 - q) * -480 + o * 500; c.save(); c.translate(Math.round(x), 0); c.fillStyle = INK; c.beginPath(); c.moveTo(0, 38); c.lineTo(480, 30); c.lineTo(480, 82); c.lineTo(0, 90); c.fill(); c.fillStyle = WHO[A.k][1]; c.beginPath(); c.moveTo(0, 41); c.lineTo(480, 33); c.lineTo(480, 79); c.lineTo(0, 87); c.fill(); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect((i * 70 + W.t * 6) % 560 - 60, 44 + i * 4 % 34, 46, 2); }
    text(c, A.n, 240, 42, '#ffffff', { align: 'center', scale: 3, line: INK }); text(c, A.a, 240, 71, '#ffe890', { align: 'center', shadow: INK }); c.restore();
    for (let i = 0; i < ACTS.length; i++) { c.fillStyle = INK; c.fillRect(178 + i * 14, 254, 11, 9); c.fillStyle = i < f.i ? '#a8e85c' : i === f.i ? '#ffd84a' : '#5a5068'; c.fillRect(179 + i * 14, 255, 9, 7); }
    if (f.st === 'hit' && f.t < 40) text(c, f.good ? 'В ТАКТ!' : 'ЕСТЬ!', 240, 226 - Math.min(8, f.t), f.good ? '#a8e85c' : '#fff4dc', { align: 'center', scale: 2, line: INK });
    if (f.st === 'wait') { const b = beat(), u = b - Math.floor(b), r = Math.round(15 + (1 - u) * 16), y = 222, n = hintKeys('{a}'); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(240, y, r, 0, 7); c.stroke(); c.strokeStyle = u > .76 || u < .24 ? '#a8e85c' : '#ffd84a'; c.lineWidth = 2; c.beginPath(); c.arc(240, y, r, 0, 7); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(240, y, 14, 0, 7); c.fill(); c.fillStyle = '#e8417a'; c.beginPath(); c.arc(240, y, 12, 0, 7); c.fill(); text(c, TOUCH || n.length > 2 ? '♪' : n, 240, y - 4, '#ffffff', { align: 'center' }); if (!TOUCH && n.length > 2) text(c, n, 188, y - 4, '#ffd84a', { align: 'right', line: INK }); text(c, 'ЖМИ В ТАКТ!', 292, y - 4, '#ffffff', { line: INK }); }
  }

  // ================= УРОВЕНЬ =================
  // Падение: этажи бегут бесконечно. Каждые семь этажей узор сдвигается на 959 точек из 960, этим и пользуемся
  function drawTower() {
    if (T.roof) return drawBg('roof', 0, W.t, {}); if (T.mode !== 'fall' && T.mode !== 'toRoof') return drawBg('tower', 0, W.t, {}); const d = T.d, n = d < 470 ? 0 : Math.floor((d - 470) / 1400), off = d < 470 ? d : 470 + (d - 470) % 1400; drawBg('tower', -n, W.t, { fall: off / 2470 });
    const f = clamp(T.v / 14, 0, 1); for (let i = 0; i < 40; i++) { const h = 60 + (i * 53 % 110), y = ((i * 97 - d * (1.5 + i % 4 * .3)) % 480 + 480) % 480 - 180; c.globalAlpha = f * (.2 + i % 3 * .13); c.fillStyle = i % 4 ? '#ffffff' : '#f8dc90'; c.fillRect(i * 83 % 480, Math.round(y), 1 + (i % 3 === 0 ? 1 : 0), h); } c.globalAlpha = 1; for (let i = 0; i < 14; i++) { const y = ((i * 71 + d * (.5 + i % 3 * .22)) % 330 + 330) % 330 - 30, k = 3 + i % 4 * 2; c.fillStyle = ['#c8bcb0', '#8c7c94', '#d0a048'][i % 3]; c.fillRect(Math.round(i * 137 % 480 + Math.sin(d * .004 + i) * 10), Math.round(270 - y), k, k); }
  }
  const HOST = () => T.mode === 'toMeet' || T.mode === 'meet' || T.mode === 'toFall' || (T.mode === 'fall' && !T.again && T.d < 420);
  BossStage.twin = {
    init() { for (const k in T) delete T[k]; }, // хвост прошлого финала
    id: 'twin', bg: 'tower', noBg: true, music: 'e_tower', bossMusic: 'b_twin', len: 480, par: 180, arenas: [{ x: 0, boss: 'twin' }],
    intro: [['nik', L0('Ты кто?!|Who are you?!|¿¡Tú quién eres!?')], ['twin', L0('Я — это ты. Через двадцать лет.|I\'m you. Twenty years from now.|Soy tú. Dentro de veinte años.')], ['nik', L0('А колено?!|What about the knee?!|¿¡Y la rodilla!?')], ['twin', L0('Прошло.|It healed.|Se curó.')], ['nik', L0('Тогда ты не я!|Then you\'re not me!|¡Entonces no eres yo!')], ['twin', L0('Я больше не жалуюсь. Я даю обратную связь.|I don\'t complain any more. I give feedback.|Ya no me quejo. Doy feedback.')], ['nik', L0('ЧАВООООО УДУМАЛ!|YOU WHAAAAAT?!|¡¿PEEEEERO QUÉ DICES?!')], ['twin', L0('Не «удумал», а «инициировал».|Not "an idea". "An initiative".|Yo no «digo». Yo «comunico».')]],
    outro: [['ilia', L0('А вы, в шортах, когда в Барселону? В марте?|You in the shorts! When\'s Barcelona? March?|Usted, el de los shorts, ¿cuándo viene? ¿En marzo?')], ['twin', L0('Завтра.|Tomorrow.|Mañana.')], ['ilia', '...'], ['ivan', L0('Он упал. Кто-нибудь, откройте окно! Или нет!|He\'s fainted. Somebody open a window! Or don\'t!|Se ha desmayado. ¡Que alguien abra una ventana! ¡O no!')]],
    heroStep(h, H, k) {
      const m = T.mode; if (!m) return false; if (m === 'fall') return fallHero(h, H, k);
      if (m === 'toRoof' && !T.roof) { h.st = 'script'; h.pose = (W.t >> 3) & 1 ? 10 : 9; h.x += (130 + h.n * 30 - h.x) * .05; h.y += (70 - h.y) * .05; return true; }
      if (m === 'toRoof' || m === 'solo' || m === 'dress' || m === 'end') { h.st = 'script'; h.vx = h.vz = 0; h.inv = 0; if (m === 'toRoof') h.pose = h.y > 0 ? 10 : T.t < 170 ? 105 : 0; if (h.pose === undefined || h.n) h.pose = m === 'toRoof' ? h.pose : 12 + (bt() & 3); return true; }
      if (!live(h)) return false; if (m === 'card') { h.vx = h.vz = 0; return true; }
      if (T.vic === h) { for (const q of ['a', 'b', 'l', 'r']) if (k[q]) { T.mash++; Sound.sfx.tick(); } h.buf = 0; return true; }
      if (m === 'duel') { if (h.st === 'mv' && OPTN[h.mv]) T.hmv = h.mv; const S = T.S; S.jump = S.jump * .996 + (k.b ? 1 : 0); S.hit = S.hit * .985 + (k.a ? 1 : 0); S.still = clamp(S.still + (H.l || H.r || H.u || H.d || h.st !== 'walk' ? -.012 : .01), 0, 1); }
      if (m === 'meet') return meetHero(h, k); if (h.on) h.on = null; return false;
    },
    sprites() {
      const l = [], up = T.mode === 'fall' ? T.d : 0; if (!T.mode) return l;
      if (HOST()) { if (T.deskY < 200) l.push({ x: 414, z: 44, y: T.deskY + up, draw: (x, y) => c.drawImage(P.desk, x - 50, Math.round(y - 45)) });
        if (T.scr > 0) DIRS.forEach(([x, z], i) => { const v = T.vote && T.vote.n > i, h = (1 - T.scr) * 70; l.push({ x, z: z - 4, y: up - h, draw: (sx, y) => { c.save(); c.beginPath(); c.rect(sx - 24, y - 80 - h, 48, 80); c.clip(); c.drawImage(P.dir[v ? 1 : 0], sx - 23, Math.round(y - 64)); c.restore(); if (v) { const w = tr('ЗА').length * 8 + 8; c.fillStyle = INK; c.fillRect(sx + 16 - w / 2, y - 82, w, 14); c.fillStyle = '#48b428'; c.fillRect(sx + 17 - w / 2, y - 81, w - 2, 12); text(c, 'ЗА', sx + 16, y - 79, '#ffffff', { align: 'center' }); } } }); });
        for (const p of T.plats) { l.push({ x: p.x, z: p.z - 12, y: p.y + up, draw: (x, y) => c.drawImage(P.plat, Math.round(x - 38), Math.round(y + 3)) }); } }
      const fa = faint(); for (const a of T.al) { if (a.k === 'ilia' && fa >= 0) { l.push({ x: a.x, z: a.z + 8, y: 0, draw: (x, y) => faintDraw(x, y, fa) }); continue; } l.push({ x: a.x + a.off, z: a.z, y: 0, draw: (x, y) => { if (a.k !== 'dj') shadowAt(a.x + a.off + W.cam, a.z, { bod: 74, boris: 18, dush: 14 }[a.k] * a.s || 20 * a.s); actor(a.k, x, y, 1, a.t, a.m, a.s); } }); }
      if (T.mode === 'end') l.push({ x: T.e.x, z: T.e.z, y: 0, draw: (x, y) => { shadowAt(T.e.x, T.e.z, 16); actor('count', x, y, -1, W.t, 'dance'); } }); return l;
    },
    drawBack() {
      if (!T.mode) return drawBg('tower', 0, W.t, {}); const fa = faint() - 34; if (fa >= 0 && fa < 9) c.translate(0, fa & 1 ? -3 : 2); if (T.z > 1.004) { c.translate(260, 200); c.scale(T.z, T.z); c.translate(-260, -200); } drawTower(); const up = T.mode === 'fall' ? T.d : 0;
      if (T.mode === 'solo' && T.f.st === 'hit' && ACTS[T.f.i].k === 'nik' && T.f.t > 30) { const h = W.heroes[0], q = T.f.t; c.save(); c.beginPath(); c.rect(-60, -60, 600, 238); c.clip(); c.translate(h.x + 10, FLOOR + h.z - 40); c.globalAlpha = .45 * Math.min(1, (q - 30) / 10) * clamp((130 - q) / 30, 0, 1); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + q * .012; c.fillStyle = i & 1 ? '#ffd84a' : '#ff7ac0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 600, Math.sin(a) * 600); c.lineTo(Math.cos(a + .2) * 600, Math.sin(a + .2) * 600); c.fill(); } c.restore(); }
      if (T.mode === 'end' || T.roof) return; if (HOST() && T.scr > 0) screen(166, Math.round(-84 + T.scr * 118 - up));
      for (const p of HOST() ? T.plats : []) if (!up) { c.globalAlpha = .25; c.fillStyle = INK; ell(p.x, FLOOR + p.z, 32, 6); c.globalAlpha = 1; }
      if (T.crack > 0 && (T.mode === 'toFall' || HOST()) && up < 300) { c.fillStyle = INK; for (let i = 0; i < 9; i++) { let x = SX + (i - 4) * 10, y = 214 - up; const a = i * .7 + .2, n = Math.floor(T.crack * 34); for (let j = 0; j < n; j++) { x += Math.cos(a) * 7 + (rnd(i * 40 + j) - .5) * 6; y += Math.sin(a) * 2.6 + (rnd(i * 70 + j) - .5) * 3; if (y > 180 - up && y < 250 - up) c.fillRect(Math.round(x), Math.round(y), 7, 2 + (j < 8 ? 2 : 0)); } } }
      const e = T.e; if (T.mode === 'duel' && e.st === 'wind') tele(e); for (const w of T.warn) if (w.k === 'saw') { const y = FLOOR + w.z; c.globalAlpha = .5; c.fillStyle = '#ff3a4a'; for (let i = 0; i < 26; i++) c.fillRect(((i * 20 - w.side * w.t * 2) % 520 + 520) % 520 - 20, y - 1, 12, 3); c.globalAlpha = 1; if ((w.t >> 2) & 1) text(c, '!', w.side > 0 ? 466 : 14, y - 26, '#ff3a4a', { align: 'center', scale: 2, line: INK }); }
      if (T.mode === 'fall' && e.st === 'wind' && e.mv === 'dash') { const y0 = FLOOR + 35 - e.y - 22; for (let i = 1; i < 30; i++) { c.fillStyle = i % 2 ? '#ff3a4a' : '#ffd84a'; c.globalAlpha = .8 * Math.min(1, e.t / 12); c.fillRect(Math.round(e.x + e.ax * i * 14) - 2, Math.round(y0 - e.ay * i * 14) - 2, 5, 5); } c.globalAlpha = 1; }
      if (T.mode === 'fall' && e.st === 'wind' && e.mv === 'spin') { c.globalAlpha = .3; c.fillStyle = '#ff3a4a'; ell(e.x, FLOOR + 35 - e.y - 22, 58, 46); c.globalAlpha = 1; }
    },
    drawFront() {
      if (T.mode === 'dress' && T.shorts && talk[0] && talk[0].who === 'me') kneeCam();
      if (T.mode === 'fall' && T.say) sideSay(T.e, T.say.s);
      if (T.mode === 'solo' && T.f.st === 'hit') { const A = ACTS[T.f.i], a = T.al.find(q => q.k === A.k), h = W.heroes[0], p = a ? { x: a.x + a.off, y: FLOOR + a.z } : { x: h.x, y: FLOOR + h.z }; A.draw(T.f.t, p, { x: T.e.x, y: FLOOR + T.e.z - T.e.y }); }
      if (T.mode !== 'fall' && T.mode !== 'toRoof' || T.roof) return; for (const w of T.warn) { const k = w.t / w.n; c.globalAlpha = .12 + .16 * k; c.fillStyle = '#ff3a4a'; c.fillRect(Math.round(w.x - 24), 60, 48, 210); c.globalAlpha = 1; if ((w.t >> 2) & 1) { text(c, '↑', w.x, 246, '#ff3a4a', { align: 'center', scale: 2, line: INK }); } }
      const d = T.d * 2.6, f = clamp(T.v / 12, 0, 1); c.globalAlpha = .75 * f; c.fillStyle = '#140e1e'; for (let i = 0; i < 3; i++) { const y = Math.round(((i * 230 - d) % 690 + 690) % 690 - 200); c.fillRect(-8, y, 18, 150); c.fillRect(470, (y + 330) % 690 - 100, 18, 150); } c.globalAlpha = 1;
    },
    onRetry() { this.noAssist = false; },
  };
  // Обморок Илюши после «Завтра.»: в разговоре W.t стоит, поэтому падение считает frame. 0–20 руки вверх, 20–34 падает, дальше лежит
  function faint() { if (!T.faint && T.mode === 'end' && talk[0] && (talk[0].s === '...' || talk[0].who === 'ivan')) T.faint = frame; return T.faint ? frame - T.faint : -1; }
  function faintDraw(x, y, n) {
    const q = clamp((n - 20) / 14, 0, 1) ** 2; shadowAt(lerp(x, 66, q) + W.cam, 12, lerp(20, 78, q)); Boss.ilia.il(n < 20 ? 14 : n < 34 ? 24 : 25, lerp(x, 66, q), y + (n < 20 ? 0 : n < 34 ? q * 16 : 8), 1, .45);
    const d = n - 34; if (d >= 0 && !T.lies) { T.lies = 1; Sound.sfx.stomp(); } if (d >= 0 && d < 24) { c.globalAlpha = 1 - d / 24; c.fillStyle = '#fff4dc'; for (let i = 0; i < 10; i++) ell(66 + (i < 5 ? -1 : 1) * (40 + i % 5 * 4 + d * (.5 + i % 5 * .2)), y + 10 - i * 7 % 13 - d * (.2 + i % 3 * .2), 6 - d * .2, 5 - d * .16); c.globalAlpha = 1; }
  }
  // «Наконец-то свет!»: колено крупно. Жмурится, потом открывает глаза по одному
  function kneeCam() {
    if (!T.kneeF) T.kneeF = frame; const n = frame - T.kneeF, X = 292, Y = 124, s = Math.min(1, (n + 1) / 8), arc = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    c.fillStyle = INK; c.beginPath(); c.moveTo(X + 30, Y + 42); c.lineTo(X + 44, Y + 27); c.lineTo(T.e.x - 4, FLOOR + T.e.z - 5); c.fill(); c.save(); c.translate(X, Y); c.scale(s, s); arc(0, 0, 54, INK); arc(0, 0, 52, '#fff4dc'); c.beginPath(); c.arc(0, 0, 49, 0, 7); c.clip(); R(-50, -50, 100, 100, '#8ad0f0');
    c.fillStyle = '#ffe9a0'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + n * .008; c.beginPath(); c.moveTo(34, -36); c.lineTo(34 + Math.cos(a) * 130, -36 + Math.sin(a) * 130); c.lineTo(34 + Math.cos(a + .26) * 130, -36 + Math.sin(a + .26) * 130); c.fill(); } arc(34, -36, 17, '#ffd84a'); arc(34, -36, 13, '#fff4b0');
    c.lineCap = 'round'; for (const [g, k] of [[5, INK], [0, '#f4a478']]) { c.strokeStyle = c.fillStyle = k; c.lineWidth = 34 + g; c.beginPath(); c.moveTo(-10, -60); c.lineTo(-8, 0); c.stroke(); c.lineWidth = 26 + g; c.beginPath(); c.moveTo(-8, 10); c.lineTo(-4, 64); c.stroke(); c.beginPath(); c.ellipse(-8, 4, 27 + g / 2, 25 + g / 2, 0, 0, 7); c.fill(); } c.fillStyle = '#ffc8a4'; c.beginPath(); c.ellipse(-2, -4, 18, 14, 0, 0, 7); c.fill();
    R(-38, -52, 56, 21, INK); R(-36, -52, 52, 19, '#2f4a86'); R(-36, -37, 52, 3, '#5a78b8'); for (const x of [-28, -11, 6]) { R(x, -47, 6, 2, '#ffffff'); R(x + 2, -49, 2, 6, '#ffffff'); }
    c.save(); c.translate(-18, -15); c.rotate(-.18); R(-13, -8, 26, 16, INK); R(-12, -7, 24, 14, '#ffffff'); R(-2, -6, 4, 12, '#e43a40'); R(-6, -2, 12, 4, '#e43a40'); c.restore();
    c.strokeStyle = INK; c.lineWidth = 3; for (const [d, x, at] of [[-1, -18, 60], [1, 5, 40]]) if (n < at) { c.beginPath(); c.moveTo(x + d * 5, 2); c.lineTo(x - d * 4, 6); c.lineTo(x + d * 5, 10); c.stroke(); } else { R(x - 5, 0, 10, 12, INK); R(x - 4, 1, 8, 10, '#ffffff'); R(x - 1, 4, 5, 6, INK); R(x + 2, 4, 2, 2, '#ffffff'); }
    c.beginPath(); if (n < 60) { c.moveTo(-12, 20); c.lineTo(-8, 17); c.lineTo(-4, 20); c.lineTo(0, 17); c.stroke(); } else { c.fillStyle = INK; c.arc(-6, 16, 8, 0, Math.PI); c.fill(); R(-10, 20, 8, 2, '#e8506a'); } c.restore(); c.lineCap = 'butt';
  }
  function tele(e) { const M = MOVE[e.mv]; if (!M.box) return; const k = e.t / fr(M.wind), y = Math.round(FLOOR + e.z), a = e.x + e.face * M.box[0], w = (M.box[1] - M.box[0]) * e.face; c.fillStyle = '#ff3a4a'; c.globalAlpha = .22 + .1 * Math.sin(e.t * .5); c.fillRect(Math.round(Math.min(a, a + w)), y - 11, Math.abs(w), 22); c.globalAlpha = .4; const q = w * k; c.fillRect(Math.round(Math.min(a, a + q)), y - 11, Math.round(Math.abs(q)), 22); c.globalAlpha = 1; }
  // Экран для презентаций на дальней стене
  function screen(x, y) { c.fillStyle = INK; c.fillRect(x - 3, y - 3, 154, 78); c.fillStyle = '#9aa4be'; c.fillRect(x - 2, y - 2, 152, 76); c.fillStyle = '#eef2ff'; c.fillRect(x, y, 148, 72); c.fillStyle = '#2c58a8'; c.fillRect(x, y, 148, 13); text(c, 'СЛАЙД ' + (T.kpi + 1) + '/148', x + 5, y + 3, '#ffffff'); wrap(KPI[T.kpi], 17).slice(0, 3).forEach((l, i) => text(c, l, x + 74, y + 21 + i * 11, '#28324c', { align: 'center' })); for (let i = 0; i < 9; i++) { const h = 4 + ((i * 7 + T.kpi * 5) % 14); c.fillStyle = i % 3 ? '#4488dc' : '#ffb830'; c.fillRect(x + 12 + i * 14, y + 70 - h, 9, h); } }

  // ================= ПОРТРЕТЫ И ПЕРЕВОД =================
  const face = suit => (x, y, t) => { c.save(); c.translate(x + 22, y + 92); c.scale(2, 2); drawHeroFrame(t % 150 < 8 ? 1 : 0, 0, 0, 1, suit()); c.restore(); };
  PORTRAIT.twin = face(() => T.shorts ? 'snow' : 'pants'); PORTRAIT.nik = face(() => 'none');
  addTR(`ОБЛАКО ПАРФЮМА|PERFUME CLOUD|NUBE DE PERFUME
НИКИТА-В-БРЮКАХ|NIKITA-IN-TROUSERS|NIKITA-CON-PANTALONES
ГЕНЕРАЛЬНЫЙ ДИРЕКТОР ИЗ БУДУЩЕГО|CHIEF EXECUTIVE FROM THE FUTURE|DIRECTOR GENERAL DEL FUTURO
НИКИТА ПРОТИВ НИКИТЫ|NIKITA VERSUS NIKITA|NIKITA CONTRA NIKITA
ЗЕРКАЛО|THE MIRROR|EL ESPEJO
БОНК!|BONK!|¡BONK!
ВЫРВАЛСЯ!|BROKE FREE!|¡LIBRE!
ФЛЯЖКА ВЫПАЛА!|FLASK DROPPED!|¡CAYÓ LA PETACA!
НЕ СОГЛАСОВАНО!|NOT APPROVED!|¡NO AUTORIZADO!
Обнимемся по-деловому!|A business hug!|¡Un abrazo de negocios!
Спасибо, моё любимое!|Thanks, my favourite!|¡Gracias, mi favorito!
Эй! Это корпоративное!|Hey! Company property!|¡Eh! ¡Es de la empresa!
Как это не согласовано?!|Not approved?! How?!|¿¡Cómo que no!?
Не мни! Там стрелки!|Mind the crease!|¡Cuidado con la raya!
Прыгай, прыгай. Подожду внизу.|Jump away. I'll wait below.|Salta, salta. Espero abajo.
Стоишь? Дай обниму!|Standing still? Hug time!|¿Quieto? ¡Un abrazo!
Ай! То есть: принято к сведению!|Ow! I mean: noted!|¡Ay! Digo: ¡tomo nota!
Этот удар я репетировал. На планёрке.|I rehearsed that punch. In a meeting.|Ese golpe lo ensayé. En una reunión.
Шорты не масштабируются!|Shorts don't scale!|¡Los shorts no escalan!
Я не жалуюсь! Я информирую!|I'm not complaining! I'm informing!|¡No me quejo! ¡Informo!
Так. Это надо вынести на совещание.|Right. This calls for a meeting.|Bien. Esto merece una reunión.
ДАВАЙТЕ СИНХРОНИЗИРУЕМСЯ|LET'S SYNC UP|VAMOS A SINCRONIZARNOS
Разбей слайды!|Smash the slides!|¡Rompe las diapositivas!
РОСТ|GROW|ALZA
ПЛАН|PLAN|PLAN
СОН|NAP|ZZZ
МИНУС СЛАЙД!|SLIDE DOWN!|¡UNA MENOS!
Это был рабочий вариант!|That was a working draft!|¡Era un borrador!
Кто трогал мастер-слайд?!|Who touched the master slide?!|¿¡Quién tocó la plantilla!?
ГРАФИК РАЗВЕРНУЛСЯ!|TREND REVERSED!|¡TENDENCIA INVERTIDA!
СЛЕДУЮЩИЙ СЛАЙД!|NEXT SLIDE!|¡SIGUIENTE!
СНАЧАЛА СЛАЙДЫ!|SLIDES FIRST!|¡PRIMERO LAS LÁMINAS!
Мелкие правки!|Minor edits!|¡Pequeños retoques!
Кто за? Кто спит? Единогласно!|In favour? Asleep? Unanimous!|¿A favor? ¿Dormidos? ¡Unanimidad!
Вопрос на пять минут! До вечера!|A five-minute chat! Till evening!|¡Cinco minutos! ¡Hasta la noche!
Спина у меня... в порядке!|My back is... perfectly fine!|¡Mi espalda está... bien!
ЗА|AYE|SÍ
СЛАЙД |SLIDE |LÁMINA 
КОЛЕНО: ОТДАНО НА ПОДРЯД|KNEE: OUTSOURCED|RODILLA: SUBCONTRATADA
РАДОСТЬ: ТОЛЬКО ПО ЗАПИСИ|JOY: BY APPOINTMENT ONLY|ALEGRÍA: SOLO CON CITA PREVIA
ГРАФИК ПАДАЕТ: ПЛОХО ПОВЕСИЛИ|CHART IS FALLING: CHEAP TAPE|EL GRÁFICO CAE: MALA CHINCHETA
ШОРТЫ: УДЛИНЕНЫ ДО БРЮК|SHORTS: EXTENDED INTO TROUSERS|SHORTS: AMPLIADOS A PANTALÓN
СЛЕДУЮЩИЙ СЛАЙД: ПРЕДЫДУЩИЙ|NEXT SLIDE: THE PREVIOUS ONE|SIGUIENTE: LA ANTERIOR
ЗЕВКИ: ПЛЮС 300%|YAWNS: UP 300%|BOSTEZOS: MÁS 300%
Этого не было в презентации...|This wasn't in the deck...|Esto no estaba en la lámina...
БАШНЯ НЕ СОГЛАСОВАНА!|TOWER NOT APPROVED!|¡TORRE NO AUTORIZADA!
ПАДЕНИЕ|FREE FALL|CAÍDA LIBRE
ЭТАЖ |FLOOR |PISO 
ЭТАЖ 404: НЕ НАЙДЕН|FLOOR 404: NOT FOUND|PISO 404: NO ENCONTRADO
{a} бить, {b} рывок, лети к нему!|{a} hit, {b} dash, fly at him!|{a} golpe, {b} impulso, ¡vuela!
ЖМИ {a}, ВЫРЫВАЙСЯ!|MASH {a}, BREAK FREE!|¡PULSA {a}, SUÉLTATE!
Это не падение! Это быстрый спуск!|Not falling! Descending fast!|¡No es caer! ¡Es bajar rápido!
Приземлимся в четверг!|Landing on Thursday!|¡Aterrizamos el jueves!
СПИ СПОКОЙНО!|SLEEP TIGHT!|¡DULCES SUEÑOS!
УЛЕТЕЛ!|AWAY HE GOES!|¡SALIÓ VOLANDO!
Колено! КОЛЕНО!|My knee! MY KNEE!|¡La rodilla! ¡¡LA RODILLA!!
КРЫША ПРИЕХАЛА!|THE ROOF HAS ARRIVED!|¡LLEGÓ LA AZOTEA!
Колено! КОЛЕНО! Оно не прошло!|My knee! MY KNEE! It never healed!|¡La rodilla! ¡¡LA RODILLA!! ¡No se curó!
Вот! Вот теперь это я!|There! NOW that's me!|¡Eso! ¡Ahora sí que soy yo!
ИЛЮША|ILYUSHA|ILIUSHA
ДЯДЯ ВАДИМ|UNCLE VADIM|TÍO VADIM
КИРЮШКА|KIRYUSHKA|KIRYUSHKA
ИВАН-НЕ-ИВАН|IVAN-NOT-IVAN|IVÁN-NO-IVÁN
ЭДУАРД БОДРЯК|EDUARD BODRYAK|EDUARD BODRYAK
КОЗЁЛ БОРИС|BORIS THE GOAT|BORIS EL CHIVO
НИКИТА|NIKITA|NIKITA
ЗАЛП ПРОБКАМИ|CORK BARRAGE|SALVA DE CORCHOS
КОМПЛЕКСНЫЙ ОБЕД|THREE-COURSE LUNCH|MENÚ COMPLETO
УДАР ЗА ПУСТЫЕ СТРОКИ|KICK FOR EMPTY LINES|PATADA POR LÍNEAS VACÍAS
АПЧХИ! ИЛИ НЕТ|ACHOO! OR NOT|¡ACHÍS! O NO
ЛУЧ БОДРОСТИ|PEP BEAM|RAYO DE ENERGÍA
РОГАМИ ПО РЕГЛАМЕНТУ|HORNS, AS PER POLICY|CUERNOS SEGÚN REGLAMENTO
ПОСЛЕДНИЙ АККОРД|THE FINAL CHORD|EL ACORDE FINAL
ЗАСЧИТАНО!|COUNTED!|¡CUENTA!
АПЧХИ!|ACHOO!|¡ACHÍS!
В ТАКТ!|ON THE BEAT!|¡A RITMO!
ЕСТЬ!|HIT!|¡VA!
РАЗМАХ 2.0|SWING 2.0|GIRO 2.0
ВЗЛЁТ 2.0|LIFT-OFF 2.0|DESPEGUE 2.0
УДАР 2.0|SMASH 2.0|MAZAZO 2.0
РАЗБЕГ 2.0|CHARGE 2.0|CARRERA 2.0
ПРЫЖОК 2.0|JUMP 2.0|SALTO 2.0
УШЁЛ НА ПОВЫШЕНИЕ|MOVED UP. CAME DOWN|ASCENDIDO Y CAÍDO
ГИТАРА ЗАСТРЯЛА|THE GUITAR IS STUCK|SE ATASCÓ LA GUITARRA
ВСЁ МИМО|MISSED EVERYTHING|NI UNA
УКАЧАЛО|MOTION SICK|MAREADO
ЖМИ В ТАКТ!|ON THE BEAT!|¡AL RITMO!`);
})();
