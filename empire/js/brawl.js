// Движок драки: пояс глубины, попадания, герой, предметы, снаряды, опасные зоны, арены.
//
// МИР W. Координаты: x вдоль уровня, z глубина 0..70, y высота над полом. На экране: (x - W.cam, 178 + z - y).
//   W.ents — все бойцы (герои тоже), W.heroes, W.items, W.shots, W.zones, W.waves, W.fx; W.t — кадры боя; W.mods — улучшения героя; W.diff 0..2
// БОЕЦ: { kind, team:'h'|'e', x,z,y, vx,vz,vy, hp,max, face:1|-1, st, t, w (полуширина), ht (рост), dz (доп. глубина), inv, flash,
//   armor (не шатается от лёгких ударов), block (щит спереди), heavy (нельзя схватить), step(e), draw(e,x,y), onHit(h,e)->false|undefined, onDead(e), solid }
//   Свой step/draw есть у боссов; у рядовых врагов всё в enemies.js. Состояния общие: walk wind hit hurt dizzy fall down getup dance grabbed ko.
// УДАР h: { dmg, kb (отброс), up (подброс; есть up — падает), stun, stop (хитстоп), heavy (пробивает щит и броню), src, dir, type }
// ВЫЗОВЫ для уровней и боссов:
//   addEnt(o), foe(kind, variant, x, z), item(name, x, z, y), shot({x,z,y,vx,vz,vy,g,team,dmg,draw(s,x,y),reflect,onLand,onHit,life,r}),
//   zone({x,z,rx,rz,warn,act,dmg,up,kb,team,draw(z,x,y,k),onHit,onFire,col}) — предупреждение на полу, потом удар;
//   wave({x,vx,z0,z1,h,dmg,life,draw}) — вал по полу, через него прыгают; fx(name|fn, x, y, z, life), puff(x,z,y,n), sayUp(e, 'фраза', кадры) — облачко над бойцом
//   shake(px), hitstop(n), slowmo(n), flash(col,n), banner('ТЕКСТ', n), hero() — ближайший живой герой к точке, hurt(e, h), heal(e, n), screenX(x)
//   Время события в кадрах (60 в секунду). Случайность только rng().
const FLOOR = 178, DEPTH = 70, GRAV = .36;
const W = {};
const mods0 = () => ({ dmg: 1, hp: 100, heal: 40, flasks: 2, courage: 1, coin: 1, perks: {}, helpers: 0, weapon: null, extraHit: 0 });
const screenX = x => x - W.cam, live = e => e && e.hp > 0 && !e.gone;

function addEnt(o) { const e = Object.assign({ team: 'e', x: 0, z: 35, y: 0, vx: 0, vz: 0, vy: 0, hp: 30, max: 0, face: -1, st: 'walk', t: 0, w: 10, ht: 44, dz: 0, inv: 0, flash: 0, cd: 60, seen: {}, id: ++W.ids }, o); e.max = e.max || e.hp; W.ents.push(e); return e; }
function item(name, x, z, y = 0) { const it = { name, x, z, y, vy: y ? 2 : 0, t: 0, uses: { mop: 9, siphon: 7 }[name] || 1 }; W.items.push(it); return it; }
function shot(o) { const s = Object.assign({ vx: 0, vz: 0, vy: 0, g: 0, y: 24, team: 'e', dmg: 8, r: 9, t: 0, life: 240, reflect: true, kb: 1.6 }, o); W.shots.push(s); return s; }
function zone(o) { const z = Object.assign({ rx: 26, rz: 12, warn: 42, act: 6, dmg: 12, t: 0, team: 'e', kb: 2, up: 3, done: new Set() }, o); W.zones.push(z); return z; }
function wave(o) { const w = Object.assign({ vx: -2.4, z0: 0, z1: DEPTH, h: 16, dmg: 10, life: 260, t: 0, done: new Set() }, o); W.waves.push(w); return w; }
function fx(k, x, y, z, life = 16, o = {}) {
  if (o.txt && typeof k === 'string') { // та же надпись рядом заменяется, чужая не перекрывается: новая встаёт выше
    const s = tr(k), up = q => q.y - q.z + q.t * .4, by = q => q.txt && typeof q.k === 'string' && q.t < 26 && Math.abs(q.x - x) < (tr(q.k).length + s.length) * 4 + 6; W.fx = W.fx.filter(q => !(by(q) && q.k === k && Math.abs(q.x - x) < 60));
    for (let i = 0; i < 4; i++) { const q = W.fx.find(q => by(q) && Math.abs(up(q) - (y - z)) < 10); if (!q) break; y = up(q) + z + 11; }
  }
  if (W.fx.length < 220) W.fx.push({ k, x, y, z, t: 0, life, ...o });
}
function puff(x, z, y = 0, n = 4) { for (let i = 0; i < n; i++) fx('puff', x + (i - n / 2) * 6, y + 2, z, 14 + i * 2, { vx: (i - n / 2) * .5, vy: .3 }); }
const shake = n => { W.shake = Math.max(W.shake, n); }, hitstop = n => { W.stop = Math.max(W.stop, n); }, slowmo = n => { W.slow = Math.max(W.slow, n); }, flash = (col, n = 6, a = .4) => { W.fl = { col, n, m: n, a }; }, // Крупные надписи идут по очереди: новая ждёт, пока прежнюю успеют прочесть (не дольше 0,8 с). «СОЛО!» и та же надпись — сразу
  banner = (s, n = 90, col = '#ffd84a', y, x = 240) => { const b = { s, n, m: n, col, y, x }, o = W.ban; if (!o) W.banQ = []; if (!o || o.s === s || s === 'СОЛО!') { W.ban = b; return; } W.banQ = [...(W.banQ || []).filter(q => q.s !== s), b].slice(-2); o.n = Math.min(o.n, Math.max(1, 48 - (o.m - o.n))); };
// Кто главнее в разговоре: босс и друзья, потом герой, потом прохожие. Толпа молчит, пока говорит кто-то из главных или уже звучат две реплики
const voiceOf = e => e.boss || e.ally || e.kind === 'ally' ? 4 : e.team === 'h' ? 3 : 1;
function sayUp(e, s, n = 120) { if (voiceOf(e) === 1) { const l = W.ents.filter(q => q !== e && q.bub && !q.gone && Math.abs(q.x - W.cam - VW / 2) < VW / 2); if (l.length > 1 || l.some(q => voiceOf(q) === 4) || W.as && W.as.id) return; } e.bub = { s, n: Math.max(n, 30 + 4 * tr(s).length) }; /* успеть прочесть */ }
function hero(x, z) { let b = null, bd = 1e9; for (const h of W.heroes) if (live(h)) { const d = x === undefined ? 0 : Math.abs(h.x - x) + Math.abs(h.z - (z === undefined ? h.z : z)) * 1.5; if (d < bd) { bd = d; b = h; } } return b || W.heroes[0]; }
const foes = () => W.ents.filter(e => e.team === 'e' && live(e) && !e.part);
function heal(e, n) { e.hp = Math.min(e.max, e.hp + n); fx('+' + n, e.x, e.y + 56, e.z, 50, { txt: '#a8e85c' }); }

// --- Урон ---
// Третий одинаковый сильный удар подряд босс уже выучил: вполсилы, пока не сменишь приём
const FINISH = ['swing', 'upper', 'smash', 'tackle', 'air', 'slam'];
function stale(h, e) {
  if (h.type !== 'melee' || !h.src || !FINISH.includes(h.src.mv)) return; const m = h.src.mv; if (e.finMv === m) e.finN++; else { if (e.finN >= 3) { h.dmg *= 1.5; fx('СВЕЖО!', e.x, 112, e.z, 50, { txt: '#8affb0' }); } e.finMv = m; e.finN = 1; }
  if (e.finN < 3) return; h.dmg *= .4; fx((e.oldN = (e.oldN || 0) + 1) < 4 ? 'ЭТО УЖЕ БЫЛО!' : '...', e.x, 112, e.z, 50, { txt: '#fff4dc' }); Sound.sfx.bad(); if (!W.tip && (W.flags.staleN = (W.flags.staleN || 0) + 1) < 3) W.tip = { s: 'Меняй удар: {a} вместе с {u} или {d}, или в прыжке', n: 240 };
}
addTR(`ЭТО УЖЕ БЫЛО!|SEEN IT!|¡YA LO VI!
СВЕЖО!|FRESH!|¡QUÉ FRESCO!
Меняй удар: {a} вместе с {u} или {d}, или в прыжке|Switch it up: {a} with {u} or {d}, or in the air|Cambia de golpe: {a} con {u} o {d}, o en el aire`);
function hurt(e, h) {
  if (W.ended && e.team === 'h') return false; // победа уже засчитана
  if (e.gone || e.inv > 0 || e.st === 'ko' || (e.st === 'down' && !h.low)) return false;
  const src = h.src, dir = h.dir || (src && src.x > e.x ? -1 : 1), hs = src && src.team === 'h' ? src : null;
  if (W.les && W.les.e === e && !W.les.done) return e.flash = 4, Grab.poke(); // урок броска: этот стоит и ждёт
  if (e.onHit && e.onHit(h, e) === false) return false;
  if (e.block && !h.heavy && !['hurt', 'dance', 'dizzy'].includes(e.st) && !(e.open > W.t) && dir === -e.face) { Sound.sfx.clank(); fx('spark', e.x + e.face * 14, e.y + 28, e.z + 1, 8); hitstop(3); if (src && h.type === 'melee') src.vx = -dir * 1.6; e.blk = 10; return 'block'; }
  let d = h.dmg * (e.st === 'dance' ? 1.6 : 1); if (hs) { if ((e.boss || e.part) && W.arenaFalls >= 3) d *= Math.min(3, 1 + .3 * (W.arenaFalls - 2)); d *= W.mods.dmg * (hs.buff > 0 ? 2 : 1); if (W.mods.perks.minimal && Math.abs(Sound.beat() - Math.round(Sound.beat())) < .16) { d *= 1.8; fx('В ТАКТ', e.x, e.y + 62, e.z, 30, { txt: '#8affd8' }); } } else if (e.team === 'h') d *= [.55, 1, 1.35][W.diff] * (W.boss ? 1 : Moves.sore()) * (W.stage.press && W.diff ? 1.3 : 1) * (W.arenaFalls >= 3 ? Math.max(.4, 1 - .12 * (W.arenaFalls - 2)) : 1) * (W.mods.perks.stone ? .6 : 1);
  d = Math.max(1, Math.round(d)); const wob = !!hs && Grab.count(e, h); if (wob && d >= e.hp) d = e.hp - 1; /* третий удар не валит, а шатает: правило всегда одно */ if (hs && d >= e.hp && !e.up1 && W.opts.learn && Grab.spare(e)) { d = Math.max(0, e.hp - 1); e.up1 = 1; e.dizzyAfter = 170; if (!h.up) h.up = 2.6; } e.hp -= d; if (!(e.flashAt > W.t)) { e.flash = 4; e.flashAt = W.t + 10; } /* серия ударов не превращает врага в белую кляксу */ hitstop(h.stop === undefined ? 4 : h.stop); W.zoomHit = 3;
  fx('hit', e.x - dir * (e.boss ? Math.max(4, e.w - 6) : 4), e.y + Math.min(e.ht * .62, 30 + (h.hy || 0)), e.z + 1, 10, { big: h.heavy });
  if (hs) { W.combo++; W.comboT = 100; W.maxCombo = Math.max(W.maxCombo, W.combo); if (hs.st !== 'solo') hs.courage = Math.min(100, hs.courage + d * .55 * W.mods.courage); /* соло само себя не заряжает */ Sound.sfx.hitFoe(h.heavy, W.combo); }
  if (e.team === 'h') { if (src && src.kind) W.by[src.kind] = (W.by[src.kind] || 0) + d; Sound.sfx.hurt(); W.combo = 0; W.taken += d; e.drop = true; if (h.stop === undefined || h.stop > 5) shake(3); }
  if (e.tok) { e.tok = false; }
  if (e.hold) release2(e);
  if (e.hp <= 0) { e.hp = 0; if (e.onDead && e.onDead(e, h) === false) return true; if (e.team === 'h' && W.mods.perks.rassol && !e.saved) { e.saved = true; e.hp = Math.round(e.max * .4); banner('РАССОЛ ПРО ЗАПАС!', 70, '#a8e85c'); } else { if (e.team === 'e' && e.id % 3 === 0) barkOf(e, 'ko'); knock(e, dir, Math.max(2.4, h.kb || 0), Math.max(3.6, h.up || 0), h.proj === 'bowl' && h.proj); e.dying = true; return true; } }
  if (e.team === 'e' && e.hp > 0 && (e.id + W.combo) % 5 === 0) barkOf(e, 'hit');
  if (e.armor > 0 && !h.heavy) { e.armor -= d; if (e.armor <= 0) { e.st = 'dizzy'; e.t = 0; e.dizzy = 80; Sound.sfx.boing(); } return true; }
  if (e.noStagger) return true;
  if (h.up) knock(e, dir, h.kb || 2, h.up, h.proj); else if (h.dizzy) { e.st = 'dizzy'; e.t = 0; e.dizzy = h.dizzy; e.vx = 0; } else if (wob) Grab.wobble(e, dir); else if (e.st === 'dizzy' && Grab.can(e)) e.vx = dir * .5; /* шатание лёгким ударом не сбить */ else { e.st = 'hurt'; e.t = 0; e.stun = h.stun || 16; e.vx = dir * (h.kb || 1); e.face = -dir; }
  return true;
}
function knock(e, dir, kb, up, proj) { e.st = 'fall'; e.t = 0; e.vx = dir * kb; e.vy = up; e.y = Math.max(e.y, .1); e.bounced = 0; e.proj = proj ? new Set([e.id]) : null; e.projK = proj || null; if (e.team !== 'h' || kb > 1) e.face = -dir; }
// Враги друг друга не ранят. shove — тело, отлетевшее от обычного удара, задело соседа: тот оступился, здоровье цело.
// aside — бегущий (e) своих не топчет: кто на дороге, отступает в сторону
function shove(q, dir) { if (W.les || !live(q) || q.boss || q.part || q.heavy || q.noStagger || q.armor > 0 || q.y > 0 || !['walk', 'wind', 'hit'].includes(q.st)) return false; q.st = 'hurt'; q.t = 0; q.stun = 16; q.vx = dir * 1.6; q.tok = false; puff(q.x, q.z, 0, 2); Sound.sfx.land(); return true; }
function aside(e, reach = 64) { const d = Math.sign(e.vx) || e.face; for (const q of foes()) if (q !== e && !q.boss && !q.noStagger && q.st === 'walk' && !q.y && (q.x - e.x) * d > -12 && (q.x - e.x) * d < reach && Math.abs(q.z - e.z) < 14) { const s = e.z < 16 ? 1 : e.z > DEPTH - 16 ? -1 : Math.sign(q.z - e.z) || (q.id & 1 ? 1 : -1); q.vz = s * 1.7; } }
function release2(h) { const g = h.hold; h.hold = null; if (g && g.st === 'grabbed') { g.st = 'hurt'; g.t = 0; g.stun = 14; } }
// Попадание области удара по целям другой команды. box: [ближний x, дальний x] вперёд от бойца, y: [низ, верх]
function strike(e, m) {
  const team = e.team; let any = false;
  for (const q of W.ents) {
    if (q.team === team || e.seen[q.id] || q.gone || q.hp <= 0) continue; const f = (q.x - e.x) * e.face, w = q.w;
    if (f + w < m.box[0] || f - w > m.box[1] || Math.abs(q.z - e.z) > (m.dz || 9) + q.dz) continue; if (q.y > e.y + m.y[1] || q.y + q.ht < e.y + m.y[0]) continue;
    e.seen[q.id] = 1; const r = hurt(q, { ...m, src: e, dir: m.around ? Math.sign(q.x - e.x) || e.face : e.face, type: 'melee' }); if (r === 'block') e.blocked = true; else if (r) any = true;
  }
  if (team === 'h') for (const s of W.shots) if (s.team !== 'h' && s.reflect && Math.abs(s.z - e.z) < 14 && (s.x - e.x) * e.face > -8 && (s.x - e.x) * e.face < m.box[1] + 12 && s.y < e.y + 60 && s.y > e.y - 6) {
    s.team = 'h'; s.vx = e.face * Math.max(4.4, Math.abs(s.vx) * 1.5); s.vy = s.g ? 1.6 : 0; s.vz = 0; s.dmg = Math.max(12, s.dmg * 1.4); s.t = 0; s.back = true; s.src = e; Sound.sfx.clank(); hitstop(4); fx('hit', s.x, s.y, s.z + 1, 10); any = true; if (s.onReflect) s.onReflect(s);
  }
  return any;
}

// --- Герой ---
// d длительность, a [с, по] активные кадры, fr кадры анимации [[с какого тика, кадр]], кадры 100+ — новый лист
const MV = {
  p1: { d: 15, a: [4, 7], box: [2, 34], y: [8, 48], dmg: 5, kb: .9, stun: 20, stop: 3, fr: [[0, 100]] },
  p2: { d: 15, a: [4, 7], box: [2, 36], y: [8, 48], dmg: 5, kb: .9, stun: 20, stop: 3, fr: [[0, 101]] },
  p3: { d: 18, a: [5, 8], box: [2, 36], y: [4, 44], dmg: 7, kb: 1.1, stun: 24, stop: 4, fr: [[0, 102]] },
  swing: { d: 28, a: [9, 13], box: [-6, 52], y: [2, 54], dz: 13, dmg: 13, kb: 4.6, up: 2.8, stop: 9, heavy: true, proj: 'boss', fr: [[0, 103], [9, 104]], lunge: 2 },
  upper: { d: 28, a: [8, 13], box: [0, 40], y: [0, 74], dz: 12, dmg: 11, kb: 1, up: 6.4, stop: 9, heavy: true, fr: [[0, 103], [8, 106]] },
  smash: { d: 32, a: [12, 16], box: [-4, 48], y: [0, 40], dz: 20, dmg: 9, kb: .4, dizzy: 84, stop: 10, heavy: true, low: true, fr: [[0, 103], [11, 105]], boom: 12 },
  tackle: { d: 26, a: [2, 20], box: [0, 26], y: [0, 44], dz: 12, dmg: 10, kb: 3.8, up: 3, stop: 6, heavy: true, proj: 'push', fr: [[0, 109]], keep: true },
  air: { d: 40, a: [3, 30], box: [0, 32], y: [-6, 34], dz: 11, dmg: 9, kb: 3, up: 2.6, stop: 6, heavy: true, fr: [[0, 107]], air: true },
  slam: { d: 60, a: [99, 99], box: [0, 0], y: [0, 0], dmg: 0, fr: [[0, 108]], air: true },
  mop: { d: 24, a: [7, 11], box: [4, 72], y: [6, 46], dz: 12, dmg: 10, kb: 2.4, up: 2.2, stop: 5, heavy: true, fr: [[0, 103], [6, 121]] },
  head: { d: 18, a: [6, 7], fr: [[0, 110], [5, 111]] }, toss: { d: 99, a: [5, 5], fr: [[0, 110]] }, tug: { d: 99, a: [5, 5], fr: [[0, 110]] }, lob: { d: 18, a: [5, 5], fr: [[0, 112]] },
  siphon: { d: 22, a: [6, 16], box: [10, 96], y: [10, 44], dz: 12, dmg: 5, kb: 3.4, stun: 22, stop: 2, heavy: true, fr: [[0, 121]] },
};
function mkHero(n, x, z) { const m = W.mods.hp; return addEnt({ kind: 'hero', team: 'h', n, x, z, face: 1, hp: m, max: m, w: 9, ht: 44, st: 'walk', courage: 0, flasks: W.mods.flasks, buf: 0, run: 0, chain: 0, tap: { k: '', t: 0 }, step: stepHero, draw: drawHero2, walk: 0, buff: 0, stone: 0, slowT: 0, stamina: 0 }); }
function startMv(h, name) { h.st = 'mv'; h.mv = name; h.t = 0; h.seen = {}; h.hitAny = false; h.blocked = false; h.buf = 0; const m = MV[name]; if (!m.keep && !m.air) h.vx = m.lunge ? h.face * m.lunge : 0; if (!m.air && !m.keep) h.vz = 0; if (!['head', 'toss', 'tug', 'lob'].includes(name)) { // лёгкое притягивание по глубине: удар не должен идти мимо из-за пары пикселей
    let b = null, bd = 60; for (const e of W.ents) if (e.team === 'e' && live(e) && e.st !== 'down') { const f = (e.x - h.x) * h.face, dz = Math.abs(e.z - h.z); if (f > -10 && f < 58 && dz < 18 && f + dz < bd) { bd = f + dz; b = e; } } if (b) h.pull = clamp(b.z - h.z, -7, 7) / 5; else h.pull = 0; } if (MV[name].box) Sound.sfx.throw(); Moves.onStart(h, name); }
function takeItem(h) { let b = null; for (const it of W.items) if (['bottle', 'crate', 'barrel', 'mop', 'siphon', 'lunchbox'].includes(it.name) && !it.y && Math.abs(it.x - h.x) < 24 && Math.abs(it.z - h.z) < 12) b = it; if (!b) return false; W.items.splice(W.items.indexOf(b), 1); h.carry = b; h.st = 'walk'; Sound.sfx.item(); return true; }
function lob(h) { const it = h.carry; h.carry = null; const big = it.name === 'crate' || it.name === 'barrel'; shot({ x: h.x + h.face * 14, z: h.z, y: big ? 40 : 34, vx: h.face * (big ? 4.4 : 5.4), vy: big ? 1.2 : .8, g: big ? .16 : .1, team: 'h', src: h, dmg: { bottle: 14, crate: 18, barrel: 22, lunchbox: 14 }[it.name] || 10, kb: 3.6, up: 3, name: it.name, heavy: true, r: big ? 14 : 9, spin: 1, pierce: it.name === 'barrel' ? 3 : 0 }); h.thrown = { n: it.name, t: W.t }; { const s = W.shots[W.shots.length - 1]; s.from = HoldArt.from(h, s, it.name); } Sound.sfx.throw(); }
const KILL_TIP = { tray: 'Поднос: {b} и {a} в воздухе или добей серию', scoot: 'Курьер: уйди с красной линии или прыгни', loader: 'Грузчика не поднять: бей серией', taster: 'Дегустатор: отбей бутылку, {a}', auditor: 'Ревизор: его первым, до свистка', lawyer: 'Юрист: исчез — отойди и бей' };
function solo(h) { h.courage = 0; h.st = 'solo'; h.t = 0; h.inv = 110; h.vx = h.vz = 0; W.soloT = 80; banner('СОЛО!', 60, '#ff7ac0'); const s = save2.stat; if (!s.tips || typeof s.tips !== 'object') s.tips = {}; s.tips.solo = 1; if (W.tip && W.tip.k === 'solo') W.tip = null; }
// Что сделает кнопка C: при полном кураже соло, но если здоровья мало и есть фляжка, сначала лечение. «Вниз» меняет выбор
function cAct(h, down) { const full = h.courage >= 100, can = h.flasks > 0 && h.hp < h.max; if (!full) return 'drink'; const first = can && h.hp < h.max * .25 ? 'drink' : 'solo'; return down ? (first === 'solo' ? 'drink' : 'solo') : first; }
function drink(h) { if (h.flasks <= 0 || h.hp >= h.max) { Sound.sfx.dead(); return; } h.flasks--; h.st = 'drink'; h.t = 0; h.vx = h.vz = 0; Sound.sfx.drink(); }
function stepHero(h) {
  let H = (h.auto || pads[h.n] || pads[0]).held; const p = pads[h.n] || pads[0], K = h.auto ? h.auto.hit : p.hit; h.t++; if (h.inv > 0) h.inv--; if (h.buff > 0) h.buff--; if (h.stone > 0) h.stone--; if (h.slowT > 0) h.slowT--; if (h.buf > 0) h.buf--; if (h.chainT > 0) h.chainT--; else h.chain = 0;
  if (h.tipsyT > 0) h.tipsyT--; // головокружение (облако парфюма): читают боссы, управление не меняется

  if (K.a) h.buf = 9; Moves.key(h, K); h.bb = K.b ? 16 : Math.max(0, (h.bb || 0) - 1); h.bc = K.c ? 16 : Math.max(0, (h.bc || 0) - 1); if (W.stage.heroStep && W.stage.heroStep(h, H, K) === true) return;
  const dx = (H.r ? 1 : 0) - (H.l ? 1 : 0), dz = (H.d ? 1 : 0) - (H.u ? 1 : 0), sl = (h.slowT > 0 ? .55 : 1) * (W.mods.perks.stone ? .86 : 1) * (h.fast > 0 ? 1.3 : 1); if (h.fast > 0) h.fast--;
  h.tap.t++; for (const k of ['l', 'r']) if (K[k]) { if (h.tap.k === k && h.tap.t < 15 && h.y <= 0) { h.run = 1; puff(h.x, h.z, 0, 3); Sound.sfx.dash(); } h.tap = { k, t: 0 }; } if (!dx) h.run = 0;
  if (dx) { h.dxL = dx; h.dxT = W.t; } const side = dx || (W.t - (h.dxT || -99) < 8 ? h.dxL : 0); // сторона для броска: отпустил чуть раньше удара — тоже считается
  const stop = () => { h.vx = near(h.vx, 0, .3); h.vz = near(h.vz, 0, .3); };
  switch (h.st) {
    case 'walk': {
      if (h.hold) { // держит врага
        Grab.holding(h, dx, H); break;
      }
      const sp = (h.run ? 3.1 : 1.75) * sl * (h.carry && h.carry.name === 'crate' || h.carry && h.carry.name === 'barrel' ? .75 : 1); h.vx = near(h.vx, dx * sp, .35); h.vz = near(h.vz, dz * 1.2 * sl, .25); if (dx) h.face = dx; h.walk += Math.abs(h.vx) + Math.abs(h.vz) * .8;
      if (h.bb) { h.bb = 0; h.vy = 5.7; h.y = .1; h.st = 'jump'; h.t = 0; Sound.sfx.jump(); break; }
      if (h.bc) { h.bc = 0; if (cAct(h, H.d) === 'solo') solo(h); else drink(h); break; }
      if (h.buf && Grab.quick(h, side)) break;
      if (h.buf && Moves.pick(h, dx, dz)) break; // приём по ситуации (moves.js)
      if (h.buf && !h.chain && Grab.tug(h, dx)) break;
      if (h.buf) { h.buf = 0; if (h.carry) { const n = h.carry.name; if (n === 'mop') { startMv(h, 'mop'); break; } if (n === 'siphon') { startMv(h, 'siphon'); break; } startMv(h, 'lob'); break; }
        if (h.run) { startMv(h, W.mods.perks.taran ? 'tackle' : 'tackle'); h.vx = h.face * (W.mods.perks.taran ? 5.4 : 4.1); if (W.mods.perks.taran) h.inv = Math.max(h.inv, 22); break; }
        const under = W.items.some(i => !i.y && Math.abs(i.x - h.x) < 16 && Math.abs(i.z - h.z) < 12 && i.name !== 'coin'), closeFoe = W.ents.some(e => e.team === 'e' && live(e) && e.kind !== 'stall' && !(under && !h.chain && (e.part || e.boss)) && Math.abs(e.x - h.x) < (under && !h.chain ? 24 : 44) && Math.abs(e.z - h.z) < 16 && e.st !== 'down'); if (!closeFoe && takeItem(h)) break;
        Moves.turn(h, dx); startMv(h, h.chain >= 3 ? Moves.fin(h, H) : ['p1', 'p2', 'p3'][h.chain]); break; }
      if (dx && !h.carry && !h.run) { const g = Grab.near(h, dx, 24); if (g && (g.x - h.x) * dx > 0) Grab.take(h, g); else Grab.tug(h, dx); } // подошёл вплотную к шатающемуся: взял за шкирку
      break;
    }
    case 'jump': h.vx = near(h.vx, dx * (h.run ? 3.1 : 1.9) * sl, .14); h.vz = near(h.vz, dz * .9, .14); if (h.buf && !h.carry) { startMv(h, H.d ? 'slam' : 'air'); if (H.d) { h.vy = Math.max(h.vy, 1.5); } } else if (h.buf && h.carry && !['mop', 'siphon'].includes(h.carry.name)) { h.buf = 0; lob(h); } break;
    case 'mv': {
      if (h.mv === 'show') { Moves.run(h, H, K); break; }
      if (side && h.t < 9 && !h.hitAny && ['p1', 'p2', 'p3', 'swing'].includes(h.mv) && Grab.quick(h, side)) break; // сторону нажали чуть позже удара
      const m = Moves.mv(h); if (h.pull && h.t < 6) h.z += h.pull; if (!m.keep && !m.air) stop(); if (m.keep && h.t > 16) stop();
      if (h.mv === 'head') { if (h.t === 6 && h.hold) { const g = h.hold; h.heads++; const last = h.heads >= 3; if (last) h.hold = null; hurt(g, { dmg: 7 * (1 + W.mods.extraHit), src: h, dir: h.face, kb: last ? 3 : 0, up: last ? 3 : 0, stun: 40, stop: 6, heavy: true }); if (!last && live(g)) { g.st = 'grabbed'; g.vx = 0; h.hold = g; } } }
      else if (h.mv === 'toss') { Grab.tossStep(h); break; } else if (h.mv === 'tug') { Grab.tugStep(h); break; }
      else if (h.mv === 'lob') { if (h.t === 5 && h.carry) lob(h); }
      else if (h.t >= m.a[0] && h.t <= m.a[1]) { if (h.t === m.a[0] && m.boom) { shake(5); puff(h.x + h.face * 24, h.z, 0, 6); Sound.sfx.slam(); fx('ring', h.x + h.face * 24, 0, h.z, 16); } const got = strike(h, h.mv === 'swing' && W.mods.perks.lya ? { ...m, box: [-46, 58], dz: 26, around: true } : m); if (h.st === 'script') break; /* этим ударом босс побеждён, началась сцена */ if (got && !h.hitAny) { h.hitAny = true; if (h.mv === 'mop' || h.mv === 'siphon') { if (--h.carry.uses <= 0) { fx('star', h.x, 40, h.z, 20); h.carry = null; Sound.sfx.pop(); } } } }
      if (h.mv === 'siphon' && h.t >= 6 && h.t < 16 && h.t % 2 === 0) for (let i = 0; i < 3; i++) fx('drop', h.x + h.face * (20 + i * 20 + rng() * 20), h.y + 26 + rng() * 6, h.z, 10, { vx: h.face * 3 });
      if (m.air) { h.vx = near(h.vx, dx * 2, .06); if (h.y <= 0) { h.st = 'walk'; h.t = 0; h.vx *= .3; if (h.mv === 'slam') { shake(6); hitstop(4); Sound.sfx.stomp(); puff(h.x, h.z, 0, 8); fx('ring', h.x, 0, h.z, 18); h.seen = {}; const f = h.face; for (const s of [1, -1]) { h.face = s; strike(h, { box: [0, 46], y: [0, 30], dz: 24, dmg: 14, kb: 2.4, up: 3.4, stop: 8, heavy: true, low: true }); } h.face = f; if (h.st !== 'script') h.st = 'land'; } } else if (h.mv === 'slam' && h.t > 8) h.vy = -7.5; break; }
      if (['p1', 'p2', 'p3', 'swing', 'upper', 'smash'].includes(h.mv) && h.t > m.a[1] && (h.bb || h.bc)) { h.st = 'walk'; h.t = 0; h.pull = 0; break; }
      const cont = (h.hitAny || h.blocked) && ['p1', 'p2', 'p3'].includes(h.mv); if (cont && h.t > m.a[1]) { h.chain = Math.max(h.chain, { p1: 1, p2: 2, p3: 3 }[h.mv]); h.chainT = 26; if (h.buf) { if (!(h.chain >= 3 && (H.u || H.d)) && Grab.quick(h, side)) break; if (dx) h.face = dx; if (Moves.pick(h, dx, dz)) break; startMv(h, h.chain >= 3 ? Moves.fin(h, H) : ['p1', 'p2', 'p3'][h.chain]); if (h.mv === 'swing' || h.mv === 'upper' || h.mv === 'smash') { h.chain = 0; h.chainT = 0; } break; } }
      if (h.t >= m.d) { const was = h.mv; h.st = 'walk'; h.t = 0; if (!h.hitAny && was === 'p1' && h.buf) startMv(h, 'p2'); } break;
    }
    case 'land': stop(); if (h.t > 12) { h.st = 'walk'; h.t = 0; } break;
    case 'drink': if (h.t === 26) { heal(h, Math.round(W.mods.heal)); W.drinks = (W.drinks || 0) + 1; if (W.drinks % 4 === 0) { banner('ПЕРЕБОР! ПРИШЛА БЕЛОЧКА', 110, '#c88aff'); Sound.sfx.hic(); W.flags.squirrel = W.t; } } if (h.t > 36) { h.st = 'walk'; h.t = 0; } break;
    case 'solo': if (h.t % 9 === 1) { Sound.sfx.strum(true, h.t); shake(3); } if (h.t === 34) { flash('#ffd0f0', 10, .32); for (const e of W.ents) if (e.team === 'e' && live(e)) { if (e.onSolo) e.onSolo(e); else { hurt(e, { dmg: 14 * (W.mods.solo || 1), src: h, dir: Math.sign(e.x - h.x) || 1, stop: 0, heavy: true, stun: 10 }); if (live(e) && !e.boss && e.x > W.cam - 6 && e.x < W.cam + VW + 6) { e.st = 'dance'; e.t = 0; e.dance = 190; e.y = 0; e.vx = e.vz = 0; } } } const D = foes().filter(e => e.st === 'dance'); if (D.length > 1) D[D.length - 1].enc = 1; } if (h.t > 70) { h.st = 'walk'; h.t = 0; } break;
    case 'hurt': stop(); if (h.bc && h.t > 3 && cAct(h, H.d) === 'solo') { h.bc = 0; solo(h); break; } if (h.t > (h.stun || 16)) { h.st = 'walk'; h.t = 0; h.inv = Math.max(h.inv, 16); } break;
    case 'dizzy': stop(); if (K.a || K.b || K.l || K.r) h.dizzy -= 8; if (h.t > h.dizzy) { h.st = 'walk'; h.t = 0; h.inv = 30; } break;
    case 'fall': case 'down': case 'getup': fallStep(h); break;
    default: if (h.st !== 'script') { h.st = 'walk'; h.t = 0; }
  }
  if (h.drop) { h.drop = false; if (h.carry) { const it = h.carry; h.carry = null; it.x = h.x; it.z = h.z; it.y = 20; it.vy = 2; W.items.push(it); } }
  if (live(h)) for (let i = W.items.length - 1; i >= 0; i--) { const it = W.items[i]; if (Math.abs(it.x - h.x) > 15 || Math.abs(it.z - h.z) > 11 || h.y > 26 || it.t < 14) continue; if (it.name === 'coin') { W.coins += Math.round(5 * W.mods.coin); Sound.sfx.pick(W.coins / 5 % 8); } else if (it.name === 'pickle') { if (h.hp >= h.max) continue; heal(h, 25); Sound.sfx.item(); } else if (it.name === 'lunch') { if (h.hp >= h.max) continue; heal(h, 60); Sound.sfx.item(); } else if (it.name === 'flask') { if (h.flasks >= 5) continue; h.flasks++; Sound.sfx.item(); } else if (it.onTake) { if (it.onTake(h, it) === false) continue; } else continue; W.items.splice(i, 1); }
}
// Полёт, падение, подъём — общие для всех
function fallStep(e) {
  if (e.st === 'fall') {
    const bowl = e.projK === 'bowl'; if (e.proj && bowl) Grab.crates(e);
    if (e.proj) for (const q of W.ents) if (!e.proj) break; else if (e.projK !== 'boss' && q.team === e.team && !e.proj.has(q.id) && live(q) && !q.boss && q.st !== 'down' && Math.abs(q.x - e.x) < (bowl ? 24 : 18) && Math.abs(q.z - e.z) < (bowl ? 20 : 13) && Math.abs(q.y - e.y) < 40) { e.proj.add(q.id); if (e.projK === 'push') { shove(q, Math.sign(e.vx) || 1); continue; } const got = hurt(q, { dmg: bowl ? (q.part ? 24 : 10) * (1 + W.mods.extraHit) : 9, src: W.heroes[0], dir: Math.sign(e.vx) || 1, kb: bowl ? 3.4 : 2.6, up: bowl ? 4.2 : 2.8, stop: bowl ? 6 : 4, heavy: true }); if (got) Grab.bowled(e, q); }
      else if (q.boss && q.team === e.team && !e.proj.has(q.id) && Math.abs(q.x - e.x) < q.w + 10 && Math.abs(q.z - e.z) < 16 + q.dz) { e.proj.add(q.id); hurt(q, { dmg: 12, src: W.heroes[0], dir: Math.sign(e.vx) || 1, stop: 6, heavy: true, type: 'body' }); e.vx *= -.4; }
    const L = W.cam + 26, R = W.cam + VW - 26; if (W.lock && !W.stage.openEdge && ((e.x < L && e.vx < 0) || (e.x > R && e.vx > 0)) && e.team === 'e') { e.vx *= -.6; Sound.sfx.land(); }
    if (e.y <= 0) { if (!e.bounced && e.vyWas < -2) { e.bounced = 1; e.vy = 1.9; e.y = .1; e.vx *= .55; Sound.sfx.land(); puff(e.x, e.z, 0, 3); } else { e.st = 'down'; e.t = 0; e.vx *= .3; e.proj = null; Sound.sfx.land(); } }
  } else if (e.st === 'down') { e.vx = near(e.vx, 0, .2); e.vz = 0; if (e.dying) { if (e.t === 1) koFx(e); if (e.t > (e.team === 'h' ? 60 : 46)) { e.st = 'ko'; e.t = 0; if (e.team === 'e') e.gone = true; } } else if (e.t > (e.team === 'h' ? 22 : 34)) { e.st = 'getup'; e.t = 0; } }
  else if (e.st === 'getup') { e.vx = 0; if (e.t > 14) { e.t = 0; e.inv = e.team === 'h' ? 45 : 14; if (e.dizzyAfter) { e.st = 'dizzy'; e.dizzy = e.dizzyAfter; e.dizzyAfter = 0; } else e.st = 'walk'; } }
}
function koFx(e) { if (e.team !== 'e') return; W.kos++; const n = e.coins === undefined ? 2 : e.coins; for (let i = 0; i < n; i++) { const it = item('coin', clamp(e.x + (i - n / 2) * 9, W.cam + 14, W.cam + VW - 14), clamp(e.z + rng() * 8 - 4, 2, DEPTH - 2), 12); it.vy = 3 + rng() * 2; } if (e.loot) item(e.loot, e.x, e.z, 10).vy = 3; if (!foes().length && W.lock && !W.pending()) { slowmo(24); } }

// --- Общая физика и шаг мира ---
function moveBody(e) {
  if (e.fixed) return; e.vyWas = e.vy; e.x += e.vx; e.z += e.vz; if (e.y > 0 || e.vy > 0) { e.y += e.vy; e.vy -= GRAV; if (e.y <= 0) { e.y = 0; if (e.st === 'jump') { e.st = 'walk'; e.t = 0; Sound.sfx.land(); puff(e.x, e.z, 0, 2); e.vy = 0; } else if (e.st !== 'fall' && !(e.st === 'mv')) e.vy = 0; } }
  if (e.y < 0) e.y = 0; if (!e.free) e.z = clamp(e.z, 0, DEPTH);
  if (e.team === 'e' && W.lock && !W.stage.openEdge && !e.boss && !e.part && e.st !== 'aim' && e.st !== 'ride') { const L = W.cam + 24, R = W.cam + VW - 24; if (e.x > L && e.x < R) e.inside = true; else if (e.inside) e.x = clamp(e.x, L, R); }
  if (e.team === 'h') { const L = Math.max(W.minX + (W.lock ? 8 : 0), W.cam + (W.lock ? 20 : 10)), R = W.lock ? W.cam + VW - 24 : Math.min(W.stage.len - 12, W.cam + VW - 12); e.x = clamp(e.x, L, R); }
}
const Brawl = {
  id: 'brawl', pausable: true, W, help: '{a} бить, {b} прыгать, {c} фляжка или соло. Три удара — враг шатается: {a} и сторона, бросок. Два раза в сторону: бег.',
  music() { return W.boss && W.stage.bossMusic ? W.stage.bossMusic : W.stage.music || 'e_garage'; },
  // opts: { mods, onEnd({win,stars,coins,maxCombo,falls,taken}), diff, coop }
  enter(stage, opts = {}) { this.args = [stage, opts]; if (typeof enemyArt === 'function') for (const a of stage.arenas || []) for (const w of a.waves || []) for (const q of w) enemyArt(q[0], q[1] || 0); // спрайты заранее, пока экран закрыт
    if (typeof enemyArt === 'function') { for (const k of ART_EARLY[stage.id] || []) for (const v of [0, 1, 2]) enemyArt(k, v); if ((opts.friends || []).includes('gena')) enemyArt('gena', 0); }
    seed(opts.seed || 777 + stage.id.length * 31); this.reset(stage, opts); this.arena(0, true); if (stage.intro && !opts.retry && !(opts.quick)) { if (stage.introWait) { W.sayQ = stage.intro; W.sayN = stage.introWait; } else say(stage.intro); } },
  reset(stage, opts) {
    for (const k in W) delete W[k]; const st = Object.assign({ len: 1440, arenas: [] }, stage);
    Object.assign(W, { by: {}, tip: null, kept: [{}, {}], beatA: [], beatOf: [], used: new Set(), ids: 0, stage: st, opts, mods: Object.assign(mods0(), opts.mods || {}), diff: opts.diff === undefined ? save2.diff : opts.diff, ents: [], heroes: [], items: [], shots: [], zones: [], waves: [], fx: [], cam: 0, minX: 0, t: 0, stop: 0, slow: 0, shake: 0, fl: null, ban: null, combo: 0, comboT: 0, maxCombo: 0, coins: 0, kos: 0, taken: 0, falls: 0, arenaFalls: 0, ai: 0, lock: null, queue: [], pending: () => W.queue.length > 0, goT: 0, soloT: 0, soloEnd: 0, banQ: [], winN: 0, endX: 0, flags: {}, over: 0, boss: null });
    W.heroes.push(mkHero(0, 60, 34)); if (opts.coop) { W.heroes.push(mkHero(1, 40, 50)); } if (W.mods.weapon) W.heroes[0].carry = { name: W.mods.weapon, uses: { mop: 14, siphon: 12 }[W.mods.weapon] || 1, t: 0 };
    if (st.init) st.init(W);
  },
  restart() { const o = this.args[1]; if (o.onRestart) o.onRestart(W); goto(Brawl, this.args[0], { ...this.args[1], retry: true }); }, quit() { const o = this.args[1]; if (W.ended === 1 && o.onEnd) { o.onEnd(this.result()); return; } if (o.onQuit) o.onQuit(); else if (o.onEnd) o.onEnd({ win: false, quit: true, stars: 0, coins: W.coins, maxCombo: W.maxCombo, falls: W.falls, taken: W.taken }); },
  // Арена i: снимок для чекпойнта, предметы, очередь волн
  arena(i, first) { W.ai = i; const a = W.stage.arenas[i]; W.lock = null; W.queue = []; W.cp = { hp: W.heroes.map(h => h.hp), coins: W.coins, courage: W.heroes.map(h => h.courage) }; if (first) W.arenaFalls = 0; if (!a) { W.goT = 1; return; } W.goT = i ? 1 : 0; if (a.items && !W.used.has(i)) for (const [n, x, z] of a.items) item(n, a.x + x, z); },
  startArena(a) { W.lock = a; W.goT = 0; W.minX = a.x; W.cp = { hp: W.heroes.map(h => h.hp), coins: W.coins, courage: W.heroes.map(h => h.courage) }; W.waveN = 0; W.queue = (a.waves || []).slice(); if (W.stage.press && W.diff && !W.falls && W.queue.length > 1) W.queue.push([...W.queue[0], ...W.queue[W.queue.length - 1]].slice(0, 5)); /* поздние главы: последним приходит сборное подкрепление */ if (a.on) a.on(W); if (a.boss) this.startBoss(a.boss); if (a.say && !W.flags['say' + W.ai]) { W.flags['say' + W.ai] = 1; if (W.ban) { W.ban.n = Math.min(W.ban.n, 90); W.sayQ = a.say; } else say(a.say); } this.nextWave(); },
  startBoss(id) { const B = Boss[id]; W.boss = B; W.bossId = id; B.start(W, W.bossFrom || 0); W.bossCard = B.sub && !W.bossFrom && !W.falls ? 120 : 0; if (W.stage.bossMusic) Sound.play(W.stage.bossMusic, true); },
  nextWave() { const w = W.queue.shift(); if (!w) return; const less = W.mercy ? 1 : 0, none = W.waveN++ > 0 && !foes().length; w.slice(0, Math.max(1, w.length - less)).forEach(([kind, v = 0, side = 1, z = 35, delay = 0, o], i) => { if (none && !i) delay = 0; /* пустая арена не ждёт */ W.spawnQ = W.spawnQ || []; W.spawnQ.push({ kind, v, side, z, t: delay, o }); }); },
  // Все герои лежат: заново с начала арены
  retry() {
    if (W.stage.onDeath && W.stage.onDeath(W) === true) return;
    W.falls++; W.arenaFalls++; save2.falls++; W.bossFrom = W.boss ? Math.max(W.bossFrom || 0, W.boss.phase || 0) : 0; W.flags.tipsy = 0; const a = W.lock || W.stage.arenas[W.ai]; if (W.arenaFalls >= 3 && !W.mercy) { W.mercy = true; banner('ОПОХМЕЛ: СИЛ БОЛЬШЕ, ВРАГОВ МЕНЬШЕ', 130, '#a8e85c'); } else banner('ВСТАЮ, ВСТАЮ...', 90); { const l = [...(LOSE[W.stage.id] || []), ...LOSE.any], q = l[(W.falls - 1) % l.length]; off(q[0], q[1], 210); }
    W.ents = []; W.shots = []; W.zones = []; W.waves = []; W.fx = []; W.spawnQ = []; W.boss = null; W.over = 0; W.combo = 0; W.coins = W.cp.coins; W.heroes = W.heroes.map((h, i) => { const n = mkHero(h.n, W.cam + 70 - i * 20, 34 + i * 14); if (W.mercy) { n.max = Math.round(W.mods.hp * 1.5); n.hp = n.max; } n.flasks = W.mods.flasks === 0 ? 0 : Math.max(1, h.flasks); n.saved = h.saved; n.courage = W.cp.courage[i] || 0; n.inv = 90; if (!W.stage.boss && !W.bossId && !W.stage.heroStep) { n.st = 'down'; n.t = 4; } return n; }); if (W.stage.onRetry) W.stage.onRetry(W); const worst = Object.keys(W.by).sort((a, b) => W.by[b] - W.by[a])[0]; if (KILL_TIP[worst]) W.tip = { s: KILL_TIP[worst], n: 330 }; W.by = {};
    if (a && W.lock) { this.startArena(a); if (a.items) { W.items = W.items.filter(it => it.x < a.x || it.x > a.x + VW); for (const [n, x, z] of a.items) item(n, a.x + x, z); } } fade = 1; fadeTo = null;
  },
  clear() { const a = W.lock; W.lock = null; W.boss = null; W.arenaFalls = 0; W.mercy = false; W.used.add(W.ai); W.arenasDone = (W.arenasDone || 0) + 1; for (const h of W.heroes) { if (!live(h)) { h.gone = false; h.dying = false; h.st = 'getup'; h.t = 0; h.y = 0; h.hp = Math.round(h.max * .5); } } if (W.ai + 1 >= W.stage.arenas.length) { this.finish(); return; } Sound.sfx.win(); W.items = W.items.filter(it => it.x > W.cam - 240); if (a.rest || W.mods.perks.obed) for (const h of W.heroes) if (live(h) && h.hp < h.max) heal(h, a.rest ? 50 : 20); this.arena(W.ai + 1); },
  finish() { if (W.ended) return; W.ended = 1; W.endT = 0; W.winN = 0; W.banQ = []; W.endX = W.ban ? W.ban.n = Math.min(W.ban.n, 60) : 0; for (const h of W.heroes) if (live(h)) { h.st = 'script'; h.pose = 120; h.vx = h.vz = 0; h.hold = null; h.carry = null; } },
  result() { const par = W.stage.par || 90 + 40 * W.stage.arenas.length, s = W.stage.rate ? W.stage.rate(W) : 1 + (W.falls === 0 ? 1 : 0) + (W.falls === 0 && (W.maxCombo >= (W.stage.combo || 25) || W.taken < (W.stage.clean || 110)) ? 1 : 0); return { win: true, stars: s, coins: W.coins, maxCombo: W.maxCombo, falls: W.falls, taken: Math.round(W.taken), time: Math.round(W.t / 60), par }; },
  update() {
    if (W.shake > 0) W.shake -= .5; if (W.fl && --W.fl.n <= 0) W.fl = null; if (W.ban && --W.ban.n <= 0) W.ban = (W.banQ || []).shift() || null; if (W.radio && --W.radio.n <= 0) W.radio = null;
    const keep = () => pads.forEach((p, n) => { for (const k in p.hit) if (p.hit[k]) { W.kept[n][k] = 1; if (k === 'a') W.beatA[n] = Sound.beat(); } }); // нажатия во время паузы удара и замедления не теряются
    if (W.stop > 0) { W.stop--; for (const e of W.ents) if (e.flash > 0) e.flash--; keep(); return; } if (W.slow > 0) { W.slow--; if (W.slow % 3) { keep(); return; } } pads.forEach((p, n) => { W.beatOf[n] = W.kept[n].a ? W.beatA[n] : undefined; for (const k in W.kept[n]) p.hit[k] = 1; W.kept[n] = {}; });
    if (W.t === 40 && W.opts.bonus && !W.falls) W.tip = { s: W.opts.bonus, n: 260 };
    if (W.bossCard > 0) { W.bossCard--; if (W.bossCard < 90 && W.bossCard > 12 && pads.some(p => p.hit.a || p.hit.b || p.hit.ok)) W.bossCard = 12; return; }
    if (W.sayQ) { if (W.sayN > 0) W.sayN--; else if (!W.ban) { const s = W.sayQ; W.sayQ = null; say(s); } return; } // сначала дочитать надпись («Этаж 12»), потом разговор
    W.t++; if (W.comboT > 0 && --W.comboT === 0) W.combo = 0; const st = W.stage;
    if (st.step && st.step(W) === true) return; if (W.soloT > 0) { W.soloT--; W.soloEnd = W.t + 45; }
    // появление врагов
    if (W.opts.learn && !W.falls) { this.learn(); Grab.lesson(); } else W.les = null; if (W.spawnQ && W.spawnQ.length && !(W.opts.learn && !W.falls && W.ls < 2)) { for (let i = W.spawnQ.length - 1; i >= 0; i--) { const q = W.spawnQ[i]; if (q.t-- <= 0 && foes().length < 7) { W.spawnQ.splice(i, 1); const e = foe(q.kind, q.v, q.side > 0 ? W.cam + VW + 22 : W.cam - 22, q.z); e.face = -q.side; if (q.o) Object.assign(e, q.o); } } }
    if (typeof stepFoes === 'function') stepFoes(W);
    const frozen = W.soloT > 0; for (const e of W.ents.slice()) { if (frozen && e.team === 'e' && e.flash > 0) e.flash--; if (e.gone || (frozen && e.team === 'e') || ((W.flags.foeSlow > W.t || W.flags.wet > W.t) && e.team === 'e' && !e.boss && W.t & 1)) continue; if (W.calm > W.t && e.team === 'e' && !e.boss && !e.part && e.st === 'walk') { e.cd = Math.max(e.cd, 14); e.tok = false; } /* перемирие: не бьют, но ходят; стоит только тот, кто говорит */ if (W.calm > W.t && e.bub && e.team === 'e' && !e.boss && !e.part && e.st === 'walk') { const q = hero(), d = e.x - q.x; if (Math.abs(d) < 130 && e.x > W.cam + 24 && e.x < W.cam + VW - 24) { e.face = d > 0 ? -1 : 1; e.vx = e.vz = 0; if (e.bub && --e.bub.n <= 0) e.bub = null; if (e.flash > 0) e.flash--; continue; } } if (e.flash > 0) e.flash--; if (e.bub && --e.bub.n <= 0) e.bub = null; if (e.hp > 0 || e.st !== 'ko') { if (!(W.les && Grab.wait(e)) && !Moves.owns(e)) e.step(e); moveBody(e); } }
    if (W.boss && W.boss.step && !frozen) W.boss.step(W);
    this.stepShots(); this.stepZones();
    for (const it of W.items) { it.t++; if (it.y > 0 || it.vy > 0) { it.y += it.vy; it.vy -= .3; if (it.y <= 0) { it.y = 0; it.vy = it.vy < -2 ? -it.vy * .4 : 0; } } }
    for (const f of W.fx) { f.t++; f.x += f.vx || 0; f.y += f.vy || 0; } W.fx = W.fx.filter(f => f.t < f.life); W.ents = W.ents.filter(e => !e.gone || e.team === 'h');
    Moves.step(); this.tips(); whine(); if (typeof Assist !== 'undefined') Assist.step(W);
    // арены и камера
    const alive = W.heroes.filter(live), a = st.arenas[W.ai];
    if (!alive.length) { if (++W.over > 112) { this.retry(); return; } if (W.over === 48) for (const e of foes()) if (!e.boss && e.st === 'dance') { e.t = 0; e.dance = -1; e.face = Math.sign(W.heroes[0].x - e.x) || e.face; } if (W.over === 62) { Sound.sfx.land(); Sound.sfx.sloth(); } } else { W.over = 0; const tx = alive.reduce((s, h) => s + h.x + h.face * 14, 0) / alive.length - VW * .42; let to = clamp(tx, W.minX, st.len - VW); if (W.lock) to = W.lock.x; else if (a) to = Math.min(to, a.x); if (!st.freeCam) W.cam = Math.abs(to - W.cam) < .6 ? to : W.cam + clamp((to - W.cam) * .12, -5, 5); if (!W.lock) W.minX = Math.max(W.minX, W.cam - 60); }
    if (!W.lock && a && !W.ended && W.cam >= a.x - 1) this.startArena(a);
    if (W.mods.perks.face && W.lock && !W.lock.seen1 && !W.boss) { const e = foes().find(q => q.st === 'walk' && !q.armor && Math.abs(q.x - W.cam - VW / 2) < VW / 2 - 60); if (e) { W.lock.seen1 = 1; ponder(e, 100); sayUp(e, 'Где-то я вас видел…', 100); } }
    if (W.lock && !(W.spawnQ && W.spawnQ.length)) { const n = foes().length; if (W.queue.length && n <= (W.lock.at === undefined ? (W.stage.press && W.diff && !W.arenaFalls ? 2 : 1) : W.lock.at)) this.nextWave(); else if (!W.queue.length && !n && !W.boss && !W.lock.hold && !W.ents.some(e => e.team === 'e' && !e.gone && !e.part)) this.clear(); }
    if (W.ended) { W.endT++; if (W.endT > 8) this.sweep(); if (W.endT === 20) Sound.sfx.win(); if (!st.boss && !W.bossId && !st.heroStep) for (const h of W.heroes) if (live(h) && h.st === 'script') { if (W.endT === 66) { h.pose = 11; Sound.sfx.tick(); Sound.sfx.clank(); } if (W.endT === 84) h.pose = 117; if (W.endT === 98) h.pose = 123; } if (W.endT > 20 && !W.ban) W.winN++; if (W.endT === (st.endN || (st.endNote ? 210 : 130)) + W.endX) { const go = () => { const f = this.args[1].onEnd; if (f) f(this.result()); }; if (st.outro) say(st.outro, go); else go(); } }
  },
  // Победа: оставшиеся на экране рубли сами слетаются к герою
  sweep() {
    const h = W.heroes.find(live) || W.heroes[0], k = Math.min(1, .06 + (W.endT - 8) * .012);
    for (const it of W.items) if (it.name === 'coin' && it.x > W.cam - 30 && it.x < W.cam + VW + 30) { it.x += (h.x - it.x) * k; it.z += (h.z - it.z) * k; it.y = Math.max(it.y, 10); it.vy = .3; if (Math.abs(it.x - h.x) < 16 || W.endT > 70) { it.got = 1; W.coins += Math.round(5 * W.mods.coin); if (W.t % 2 === 0) Sound.sfx.pick(W.coins / 5 % 8); } }
    W.items = W.items.filter(it => !it.got);
  },
  stepShots() {
    for (const s of W.shots) {
      s.t++; s.x += s.vx; s.z += s.vz; s.y += s.vy; s.vy -= s.g; if (s.step) s.step(s);
      if (s.y <= 0 && s.g) { s.y = 0; s.dead = true; if (s.onLand) s.onLand(s); else { fx('smash', s.x, 4, s.z, 14, { name: s.name }); Sound.sfx.crash2(); } }
      for (const e of W.ents) if (!s.dead && e.team !== s.team && live(e) && !(s.done && s.done.has(e.id)) && Math.abs(e.x - s.x) < s.r + e.w && Math.abs(e.z - s.z) < 11 + e.dz && s.y > e.y - 6 && s.y < e.y + e.ht + 4) {
        if (e.reflects && s.team === 'h' && e.st !== 'hurt') { s.team = 'e'; s.vx = -s.vx; s.dmg *= .6; Sound.sfx.clank(); continue; }
        if (s.onHit && s.onHit(s, e) === false) { continue; } const r = hurt(e, { dmg: s.dmg, src: s.src || null, dir: Math.sign(s.vx) || 1, kb: s.kb, up: s.up, stun: s.stun, stop: 5, heavy: s.heavy || s.back, type: 'shot', shot: s }); if (!r) continue;
        s.done = s.done || new Set(); s.done.add(e.id); if (s.pierce > 0) s.pierce--; else { s.dead = true; fx('smash', s.x, s.y, s.z, 14, { name: s.name }); Sound.sfx.crash2(); }
      }
      if (s.t > s.life || s.x < W.cam - 90 || s.x > W.cam + VW + 90) s.dead = true;
    } W.shots = W.shots.filter(s => !s.dead);
  },
  stepZones() {
    for (const z of W.zones) { z.t++; if (z.follow) { z.x = z.follow.x; z.z = z.follow.z; } if (z.t === z.warn && z.onFire) z.onFire(z); if (z.t > z.warn && z.t <= z.warn + z.act) for (const e of W.ents) { if ((z.team === 'e' ? e.team !== 'h' : z.team === 'h' ? e.team !== 'e' : false) || z.done.has(e.id) || !live(e) || e.y > (z.h || 30)) continue; const u = (e.x - z.x) / (z.rx + e.w * .5), v = (e.z - z.z) / (z.rz + 2 + e.dz); if (u * u + v * v > 1 && !(z.rect && Math.abs(u) < 1 && Math.abs(v) < 1)) continue; z.done.add(e.id); if (z.onHit && z.onHit(e, z) === false) continue; if (z.dmg) hurt(e, { dmg: z.dmg, dir: Math.sign(e.x - z.x) || 1, kb: z.kb, up: z.up, stop: 5, heavy: true, type: 'zone' }); } }
    W.zones = W.zones.filter(z => z.t < z.warn + z.act + (z.after || 0) && !z.dead);
    for (const w of W.waves) { w.t++; w.x += w.vx; for (const e of W.ents) if (e.team === 'h' && live(e) && !w.done.has(e.id) && e.y < w.h && Math.abs(e.x - w.x) < 12 && e.z >= w.z0 - 3 && e.z <= w.z1 + 3) { w.done.add(e.id); hurt(e, { dmg: w.dmg, dir: Math.sign(w.vx), kb: 2.4, up: 3, stop: 5, type: 'wave' }); } } W.waves = W.waves.filter(w => w.t < w.life && !w.dead && w.x > W.cam - 80 && w.x < W.cam + VW + 80);
  },
  // --- Рисование ---
  draw() {
    const sh = W.shake > 0 ? [Math.round(Math.sin(W.t * 2.1 + W.shake * 5) * W.shake), Math.round(Math.cos(W.t * 2.7 + W.shake * 3) * W.shake * .6)] : [0, 0], st = W.stage, cam = Math.round(W.cam); c.save(); c.translate(sh[0], sh[1]); BUBQ.length = 0; BUBQ.on = 1; BUBQ.m = c.getTransform();
    const opt = typeof st.bgOpt === 'function' ? st.bgOpt(W) : st.bgOpt || {}; if (typeof drawBg === 'function' && !st.noBg) drawBg(typeof st.bg === 'function' ? st.bg(W) : st.bg, cam, W.t, opt); else { c.fillStyle = '#2a2438'; c.fillRect(-9, -9, 498, 200); c.fillStyle = '#4a4458'; c.fillRect(-9, FLOOR, 498, 100); } if (st.drawBack) st.drawBack(W);
    if (W.boss && W.boss.drawBack) W.boss.drawBack(W);
    if (typeof Assist !== 'undefined') Assist.drawBack(W);
    for (const z of W.zones) this.drawZone(z);
    Grab.floor();
    const late = [], list = []; for (const e of W.ents) if (!e.gone && !(e.st === 'ko' && e.team === 'e')) { list.push([e.z + (e.lift || 0), e, 0]); if (!e.noShadow && !W.flags.noShadow) shadowAt(e.x, e.z, e.w * (1.6 - Math.min(.8, e.y / 90))); } for (const it of W.items) { list.push([it.z - .5, it, 1]); if (!W.flags.noShadow) shadowAt(it.x, it.z, 9); } for (const s of W.shots) { list.push([s.z, s, 2]); if (!s.noShadow && !W.flags.noShadow) shadowAt(s.x, s.z, s.r); } for (const w of W.waves) list.push([w.z1, w, 3]); for (const f of W.fx) list.push([f.z + 2, f, 4]); if (st.sprites) for (const q of st.sprites(W)) list.push([q.z, q, 5]); if (W.boss && W.boss.sprites) for (const q of W.boss.sprites(W)) list.push([q.z, q, 5]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, o, k] of list) { const x = o.x - cam, y = FLOOR + o.z - (o.y || 0); if (k === 0) this.drawEnt(o, x, y); else if (k === 1) this.drawItem(o, x, y); else if (k === 2) this.drawShot(o, x, y); else if (k === 3) this.drawWave(o, x); else if (k === 4) { if (o.txt && typeof o.k !== 'function') late.push([o, x, y]); else this.drawFx(o, x, y); } else o.draw(x, y, o); }
    // пока идёт разговор перед боем, босс стоит напротив, а не за кадром
    if (talk.length && !W.boss && !W.ended && W.t < 60 && STAND[W.stage.id] && Boss.twin) { const [k, sc] = STAND[W.stage.id]; shadowAt(W.cam + 350, 34, 22); Boss.twin.actor(k, 350, FLOOR + 34, -1, frame, talk[0].who === W.stage.id ? 'talk' : 'idle', sc); }
    if (W.boss && W.boss.drawFront) W.boss.drawFront(W); if (W.bossCard > 0 && W.boss) { const t = 120 - W.bossCard, k = clamp(Math.min(t, W.bossCard) / 12, 0, 1); c.fillStyle = INK; c.fillRect(0, 132 - 26 * k, VW, 52 * k); c.fillStyle = W.boss.col || '#d0486a'; c.fillRect(0, 134 - 26 * k, VW, 48 * k); if (k === 1) { text(c, W.boss.name, 240, 112, '#ffd84a', { align: 'center', scale: 2, line: INK }); text(c, W.boss.sub, 240, 138, '#fff4dc', { align: 'center', line: INK }); } } if (st.drawFront) st.drawFront(W); for (const [o, x, y] of late) this.drawFx(o, x, y); if (!talk.length) Grab.over(); for (const e of W.ents) if (e.bub && !e.gone) bubble(e.x - cam, FLOOR + e.z - e.y - e.ht - 8 - (e.carry ? HoldArt.lift(e) : 0) - (e.ms && e.ms.hi || 0), e.bub.s, voiceOf(e)); if (typeof Assist !== 'undefined') Assist.draw(W); if (!talk.length) Skit.draw(); BUBQ.on = 0; this.bubbles(); if (W.boss && W.boss.drawTop) W.boss.drawTop(W);
    c.restore(); if (W.fl) { c.globalAlpha = W.fl.n / W.fl.m * W.fl.a; c.fillStyle = W.fl.col; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; } this.hud();
  },
  // Не больше двух выносок, и ни одна не лезет на другую, на крупную надпись, подсказку и плашку подмоги
  bubbles() {
    BUBS.length = 0; const T = this.big(), a = W.as && W.as.id; if (W.ban && W.ban.s === 'СОЛО!') return; if (T) { const w = Type.width(c, tr(T.s), T.sc); BUBS.push([240 + (W.ban ? W.ban.x - 240 : 0) - w / 2 - 4, T.y - 4, w + 8, 8 * T.sc + 8]); } if (a) BUBS.push([0, 56, 238, 58]); if (W.tip) BUBS.push([4, W.bossId === 'kir' ? 51 : 36, wrap(hintKeys(tr(W.tip.s)), 56).reduce((m, l) => Math.max(m, l.length), 0) * 8 + 16, 26]); for (const o of [W.boss, W.stage]) if (o && o.keep) BUBS.push(...o.keep(W));
    const top = Math.max(0, ...BUBQ.map(q => q.pr)), l = BUBQ.filter(q => top < 4 && !a || q.pr > 1).map(q => (q.old = BUBON.includes(q.s) ? 1 : 0, q)).sort((p, q) => q.pr - p.pr || q.old - p.old), on = []; for (const q of l) if (on.length < 2 && putBubble(q.x, q.y, q.s)) on.push(q.s); BUBON = on;
  },
  // Крупная надпись этого кадра: объявление, потом слово победы (stage.winText), потом итог уровня (stage.endNote() -> [текст, цвет])
  big() {
    const st = W.stage, B = W.boss, bs = B && B.hpK && !B.hideBar, b = W.ban, up = typeof Assist !== 'undefined' && W.as && W.as.id, fit = (s, sc) => { while (sc > 1 && Type.width(c, tr(s), sc) > 460) sc--; return sc; };
    if (talk.length) return null; // разговор идёт без крупных надписей
    if (b && b.s === 'СОЛО!') { const h = W.heroes.find(q => q.st === 'solo') || W.heroes[0], w = Type.width(c, tr(b.s), 1.5) / 2 + 8; return { s: b.s, dx: clamp(h.x - W.cam, w, VW - w) - 240, y: clamp(FLOOR + h.z - h.y - h.ht - 30, 40, 200), col: b.col, sc: 1.5 }; }
    if (b) { const L = tr(b.s).length, big = L < 15 ? 3 : L < 28 ? 2 : 1, sc = fit(b.s, bs ? Math.min(2, big) : big), k = Math.min(1, (b.m - b.n) / 8); return { s: b.s, dx: b.x - 240 + (1 - k) * 300, y: up ? 122 : b.y || (bs ? 62 : 84), col: b.col, sc }; }
    if (!W.ended || !(W.winN > 0)) return null; const win = typeof st.winText === 'function' ? st.winText(W) : st.winText, note = W.winN > 78 && st.endNote && st.endNote(W); if (note) return { s: note[0], dx: 0, y: up ? 122 : 84, col: note[1], sc: fit(note[0], 2) };
    return win === '' || W.winN > 90 ? null : { s: win || 'ВСЕ ЛЕГЛИ!', dx: 0, y: up ? 122 : 84, col: '#ffd84a', sc: 2, wave: W.endT * .1 };
  },
  drawEnt(e, x, y) { if (x < -140 || x > VW + 140) return; if (e.inv > 0 && e.team === 'h' && e.st !== 'solo' && !(e.st === 'mv' && (e.mv === 'toss' || e.mv === 'show')) && e.st !== 'getup' && e.st !== 'down' && (W.t >> 2) & 1) return; if (e.dying && e.team === 'e' && e.st === 'down' && e.t > 20 && (W.t >> 2) & 1) return; e.draw(e, Math.round(x), Math.round(y)); if (e.team === 'h' && W.over > 50) propAt('blanket', x + e.face * 9, y - 8 - Math.max(0, 62 - W.over) * 5); if (e.st === 'dance' && W.t - (e.fed || -999) < 200) propAt('lunchbox', x + e.face * 13, y - 26 - (W.t >> 3 & 1)); if (e.team === 'e' && !e.boss && W.flags.foeSlow > W.t && e.st === 'walk' && (W.t + e.id * 31) % 90 < 50) propAt('sleepZ', x + 8, y - e.ht - 4 - (W.t + e.id * 31) % 90 / 5, 0); if (e.st === 'dizzy' && e.dbt > W.t) text(c, '?', x, y - e.ht - 12 + (W.t >> 4 & 1), '#ffb8c8', { align: 'center', scale: 2, line: INK }); else if (e.st === 'dizzy' && !(Grab.eyed(e) && e.team === 'e' && !(W.trap && W.trap.used === e))) for (let i = 0; i < 3; i++) { const a = W.t * .12 + i * 2.1; propAt('star', x + Math.cos(a) * 13, y - e.ht - 2 + Math.sin(a) * 4, i); } if (e.dying && e.st === 'down') propAt('sleepZ', x + 8, y - 22 - (e.t >> 1) % 14, 0); },
  drawItem(o, x, y) { const f = o.name === 'coin' ? (W.t >> 3) & 3 : 0; const b = o.name === 'coin' || o.y > 0 ? 0 : 0; propAt(o.name, x, y - b, f, true); if (['bottle', 'crate', 'barrel', 'mop', 'siphon', 'lunchbox'].includes(o.name)) { const h = W.heroes[0]; if (h && Math.abs(h.x - o.x) < 24 && Math.abs(h.z - o.z) < 12 && !h.carry) text(c, '▼', x, y - 34 + Math.sin(W.t * .15) * 2, '#ffd84a', { align: 'center', shadow: INK }); } },
  drawShot(s, x, y) { if (s.from && s.t < s.from[2]) { const k = (1 - s.t / s.from[2]) ** 2; x += s.from[0] * k; y += s.from[1] * k; } if (s.draw) return s.draw(s, x, y); c.save(); c.translate(Math.round(x), Math.round(y)); if (s.spin) c.rotate(Math.floor(s.t / 3) * Math.PI / 4 * Math.sign(s.vx || 1)); const im = propImg(s.name || 'bottle', s.t >> 3); c.drawImage(im, -Math.round(im.width / 2), -Math.round(im.height / 2)); c.restore(); },
  drawWave(w, x) { if (w.draw) return w.draw(w, x); for (let z = w.z0; z <= w.z1; z += 6) { c.fillStyle = z % 12 ? '#ffe9b8' : '#ffb84a'; const h = 6 + ((W.t + z) % 9); c.fillRect(Math.round(x - 5 + Math.sin(z + W.t * .3) * 2), FLOOR + z - h, 9, h); } },
  drawZone(z) { const x = Math.round(z.x - W.cam), y = FLOOR + z.z, k = z.t / z.warn; if (z.draw) return z.draw(z, x, y, k); if (z.t > z.warn) { c.fillStyle = z.col || '#fff4dc'; c.globalAlpha = .7; ell(x, y, z.rx, z.rz); c.globalAlpha = 1; return; } c.globalAlpha = .28 + .22 * Math.sin(z.t * .4); c.fillStyle = z.col || '#ff3a4a'; ell(x, y, z.rx, z.rz); c.globalAlpha = .55; ell(x, y, z.rx * k, z.rz * k); c.globalAlpha = 1; if (z.prop && z.warn - z.t < 22) { const im = propImg(z.prop); c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height - (z.warn - z.t) * 9)); } },
  drawFx(f, x, y) {
    const k = f.t / f.life; if (typeof f.k === 'function') return f.k(x, y, k, f); if (f.txt) { const w = tr(f.k).length * 4 + 3; text(c, f.k, x > -20 && x < VW + 20 ? clamp(x, w, VW - w) : x, y - f.t * .4, f.txt, { align: 'center', line: INK }); return; } // у края экрана надпись не обрезается
    if (f.k === 'hit' || f.k === 'spark') { const im = propImg('hitSpark', Math.min(3, Math.floor(k * 4))), s = f.big ? 1.5 : f.k === 'spark' ? .7 : 1; c.drawImage(im, Math.round(x - im.width * s / 2), Math.round(y - im.height * s / 2), im.width * s, im.height * s); } else if (f.k === 'puff') { const im = propImg('dust', Math.min(3, Math.floor(k * 4))); c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height)); } else if (f.k === 'ring') { const im = propImg('ringWave', Math.min(3, Math.floor(k * 4))); c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); } else if (f.k === 'drop') { c.fillStyle = f.t & 1 ? '#c4f4ff' : '#5ac8e8'; c.fillRect(Math.round(x), Math.round(y), 3, 2); } else if (f.k === 'smash') { for (let i = 0; i < 7; i++) { const a = i * 2.4; c.fillStyle = f.name === 'bottle' ? (i & 1 ? '#a8e8c0' : '#3a8a5c') : i & 1 ? '#e8c088' : '#8a5a34'; c.fillRect(Math.round(x + Math.cos(a) * f.t * 1.5), Math.round(y - 8 - Math.sin(a) * f.t + f.t * f.t * .09), 3, 3); } } else propAt(f.k, x, y, f.t >> 2);
  },
  hud() {
    W.heroes.forEach((h, i) => { const x = i ? 308 : 6; c.fillStyle = 'rgba(18,10,28,.62)'; const down = (keyName('d', h.n) === '↓' ? '↓' : keyName('d', h.n) + '+'), cName = keyName('c', h.n), soloS = (cAct(h) === 'solo' ? '' : down) + cName + '!', drinkS = (cAct(h) === 'drink' ? '' : down) + cName; c.fillRect(x + 26, 3, Math.max(112 + (h.courage >= 100 ? 16 : 0), h.courage >= 100 ? 82 + soloS.length * 8 : 0, h.flasks > 0 && h.hp < h.max * .5 ? 8 + h.flasks * 10 + drinkS.length * 8 : 0), h.flasks > 0 || h.courage >= 100 ? 31 : 21); c.fillStyle = INK; c.fillRect(x, 4, 26, 26); const two = W.heroes.length > 1; c.fillStyle = i ? '#3a6ea8' : '#5aa06e'; c.fillRect(x + 1, 5, 24, 24); c.save(); c.beginPath(); c.rect(x + 1, 5, 24, 24); c.clip(); c.translate(x + 13, two ? 40 : 49); if (two) c.scale(.8, .8); /* вдвоём в кадр входит майка: по ней и различают */ drawHeroFrame(h.st === 'hurt' || h.hp < h.max * .25 ? 11 : 0, 0, 0, 1, h.n ? 'p2' : 'none'); c.restore();
      const low = h.hp < h.max * .25 && (W.t >> 3) & 1; bar(x + 30, 6, 104, 7, h.hp / h.max, low ? '#ffffff' : h.hp < h.max * .25 ? '#ff3a4a' : h.hp < h.max * .5 ? '#ffb02a' : '#6adf5a'); const full = h.courage >= 100; bar(x + 30, 17, 72, 4, h.courage / 100, full && (W.t >> 2) & 1 ? '#fff4dc' : '#ff5aa8'); if (full) text(c, soloS, x + 106, 15, '#ff7ac0', { shadow: INK }); if (h.flasks > 0 && h.hp < h.max * .5) text(c, drinkS, x + 32 + h.flasks * 10, 25, (W.t >> 4) & 1 ? '#ffffff' : '#ffb02a', { shadow: INK }); for (let j = 0; j < h.flasks; j++) { const im = propImg('flask'); c.drawImage(im, x + 30 + j * 10, 23, 8, 10); } });
    if (W.coins !== W.coinSeen) { W.coinSeen = W.coins; W.coinT = W.t; } if (W.coins && W.t - (W.coinT || 0) < 150) { const im = propImg('coin', 0); c.drawImage(im, 460 - String(W.coins).length * 8, W.heroes[1] ? 25 : 6, 9, 9); text(c, String(W.coins), 474, W.heroes[1] ? 26 : 7, '#ffd84a', { align: 'right', shadow: INK }); }
    if (W.combo > 2) { const y = W.heroes[1] ? 38 : 18, hot = W.combo > 19 ? '#ff7ac0' : W.combo > 9 ? '#ffd84a' : '#ffffff', w = tr(W.combo > 19 ? 'ОГОНЬ!' : W.combo > 9 ? 'МОЩНО!' : 'УДАРОВ'), k = Math.max(w.length * 8, String(W.combo).length * 16) + 10; c.fillStyle = 'rgba(18,10,28,.82)'; c.fillRect(474 - k, y, k, 30); c.fillStyle = hot; c.fillRect(474 - k, y + 29, Math.round(k * Math.min(1, W.comboT / 100)), 1); text(c, W.combo + '', 469, y + 3 - (W.comboT > 94 ? 1 : 0), hot, { align: 'right', scale: 2 }); text(c, w, 469, y + 20, '#ffffff', { align: 'right' }); }
    const B = W.boss; if (B && B.hpK && !B.hideBar) { const k = B.hpK(), w = 236, x = 122, y = 250; text(c, B.name, x, y - 10, '#fff4dc', { line: INK }); bar(x, y, w, 7, k, B.col || '#ff3a5a'); const n = B.phases || 3; for (let i = 1; i < n; i++) { c.fillStyle = INK; c.fillRect(x + Math.round(w * i / n), y, 1, 7); } }
    if (W.goT > 0 && !W.ended) { W.goT++; if ((frame >> 4) & 1) { text(c, 'ВПЕРЁД!', 440, 110, '#ffd84a', { align: 'right', scale: 2, line: INK }); text(c, '→', 446, 110, '#ffd84a', { scale: 2, line: INK }); } }
    this.drawLearn(); if (W.tip) { const l = wrap(hintKeys(tr(W.tip.s)), 56), w = Math.max(...l.map(q => q.length)) * 8 + 12, h = l.length * 11 + 4, ty = W.bossId === 'kir' ? 52 : 37; /* у Кирюшки сверху табло нормы */ c.fillStyle = INK; c.fillRect(5, ty, w + 2, h + 2); c.fillStyle = '#fff4dc'; c.fillRect(6, ty + 1, w, h); l.forEach((s, i) => text(c, s, 12, ty + 5 + i * 11, '#2a1c30')); }
    const T = this.big(); if (T) text(c, T.s, 240 + T.dx, T.y, T.col, { align: 'center', scale: T.sc, line: INK, wave: T.wave });
    if (W.stage.hud) W.stage.hud(W); if (B && B.hud) B.hud(W);
  },
  // Первая драка в игре: ходить → бить → серия из четырёх → бросок (grab.js). Враги ждут, пока игрок не попробует
  learn() {
    if (W.ls === undefined) { W.ls = 0; W.ln = 0; W.lt = 0; } if (W.ls > 4 || W.ls === 3) return; const h = W.heroes[0], H = pads[0].held; W.lt++;
    if (W.ls === 0 && (H.l || H.r || H.u || H.d)) W.ln++; if (W.ls === 1 && h.st === 'mv' && h.t === 1) W.ln++; if (W.ls === 2 && W.maxCombo >= 4) W.ln++;
    if (W.ln >= [45, 3, 1, 1, 1][W.ls] || W.lt > [600, 600, 1500, 0, 160][W.ls]) { W.ls++; W.ln = 0; W.lt = 0; Sound.sfx.pick(W.ls * 2); }
  },
  drawLearn() {
    if (!W.opts.learn || W.falls || W.ls === undefined || W.ls > 4 || talk.length) return; const L = W.les; if (W.ls === 3 && !L && (!W.lock || !foes().length)) return; const s = [TOUCH ? 'Стик слева: ходить' : '{moves}: ходить', '{a}: бить. Попробуй!', '{a} четыре раза подряд: враг улетит', !L ? '{a} три раза: враг зашатается' : W.heroes.some(h => h.hold) ? 'Держишь! Теперь {a} и сторона' : 'Шатается! {a} и сторона: бросай', 'Вот это бросок! Кидай в толпу'][W.ls], q = hintKeys(s), w = q.length * 8 + 24; c.fillStyle = INK; c.fillRect(240 - w / 2 - 2, 46, w + 4, 24); c.fillStyle = W.ls === 4 ? '#a8e85c' : '#ffd84a'; c.fillRect(240 - w / 2, 48, w, 20); text(c, q, 240, 54, '#2a1c30', { align: 'center' });
  },
  // Разовые подсказки: появляются в нужный момент и только пока игрок этого ни разу не сделал
  tips() {
    const h = W.heroes[0]; if (!h || !live(h) || talk.length) return; const s = save2.stat; if (!s.tips || typeof s.tips !== 'object') s.tips = {}; if (h.st === 'solo') s.tips.solo = 1; if (h.st === 'drink') s.tips.drink = 1;
    if (W.tip && --W.tip.n <= 0) W.tip = null; if (W.tip) return; const show = (k, t) => { if (s.tips[k] || W.flags['tip' + k]) return false; W.flags['tip' + k] = 1; W.tip = { s: t, n: 300, k }; return true; };
    if (h.hp < h.max * .5 && h.flasks > 0 && cAct(h) === 'drink' && show('drink', '{c}: выпить фляжку, +здоровье')) return; if (h.courage >= 100 && cAct(h) === 'solo' && show('solo', '{c}: СОЛО! Бьёт всех сразу')) return;
  },
  state() { return { stage: W.stage && W.stage.id, ai: W.ai, lock: !!W.lock, hp: W.heroes ? W.heroes.map(h => Math.round(h.hp)) : [], enemies: W.ents ? foes().length : 0, coins: W.coins, falls: W.falls, boss: W.boss ? W.bossId : null, phase: W.boss ? W.boss.phase : undefined, bossHp: W.boss && W.boss.hpK ? W.boss.hpK() : undefined, t: W.t, ended: !!W.ended }; },
};
// --- Жалобы Никиты: редкие, по делу, без повтора, пока не прозвучали все на эту тему ---
const LOSE = { any: [['nik', L2('Я не упал! Я присел. Всем телом.|I didn\'t fall! I sat down. With my whole body.|¡No me he caído! Me he sentado. Entero.')], ['sloth', L2('Хорошо лежите. Лапу подверните.|Good form. Tuck your paw in.|Buena postura. Meta la pata.')], ['neigh', L2('А была бы шапка…|If only you\'d worn a hat...|Si hubieras llevado gorro...')]], garage: [['bum', L2('Всё, место в очереди сгорело.|That\'s it, you lost your place.|Ya está, has perdido el turno.')]], yard: [['boris', L2('Ме-е. Не лежи на траве. Я её ем.|Baa. Get off the grass. I\'m eating it.|Bee. Quita de la hierba. Me la como.')]], market: [['trader', L2('Полежал на товаре? Оплати!|You lay on it, you bought it!|¿Te tumbas en el género? ¡Se paga!')]], office: [['law', L2('Лежать тут можно. Подпишите.|You may lie here. Sign for it.|Puede tumbarse. Firme aquí.')]], cowork: [['startup', L2('Падай быстро, падай чаще!|Fail fast, fail often!|¡Cáete rápido, cáete mucho!')]], bar: [['cloak', L2('Без петельки не приму.|No loop, no hanger.|Sin colgador no lo cojo.')]], gena: [['gena', L2('Поспал? Вот и умница.|Had your nap? Good boy.|¿Ya hemos dormido? Muy bien.')]], cart: [['sloth', L2('Зато колесо доехало.|The wheel made it, though.|La rueda sí ha llegado.')]], vadim: [['vadim', L2('Устал? Это от голода!|Tired? That\'s hunger!|¿Cansado? ¡Eso es hambre!')]], lift: [['lift', L2('Вес в норме.|Weight now acceptable.|Peso correcto.')]], ivan: [['ivan', L2('Вот! Продуло! Я предупреждал!|See! The draught got you! I warned you!|¿Lo ve? ¡La corriente! ¡Se lo advertí!')]], kir: [['kir', L2('Лежишь десять секунд. Маловато.|Ten seconds on the floor. Not enough.|Diez segundos tumbado. Poco.')]], ilia: [['ilia', L2('Полежи! На пляже так и делают!|Lie down! That\'s what beaches are for!|¡Túmbate! ¡Como en la playa!')]] };
const WHINE = {
  hurt: [L2('По колену-то зачем?!|Why the knee?!|¿¡Por qué en la rodilla!?'), L2('Я же на этом боку сплю!|That\'s the side I sleep on!|¡Que duermo de ese lado!')],
  down: [L2('Минуту. Потом герой.|One minute. Then I\'ll be a hero.|Un minuto. Luego, héroe.'), L2('Раз уж упал, полежу.|I\'m down here now. Might as well stay.|Ya que he caído, me quedo un rato.')],
  getup: [L2('Пол холодный! Кто так кладёт?!|Cold floor! Who lays floors like that?!|¡Qué suelo más frío! ¿Quién lo puso?'), L2('Встал! Зачем, непонятно!|I\'m up! No idea why!|¡En pie! ¡No sé para qué!')],
  crowd: [L2('В очередь! Я на всех не нажалуюсь!|One at a time! I can\'t moan at all of you!|¡De uno en uno! ¡No me da para quejarme de todos!'), L2('Вас много, а колено одно!|There\'s lots of you and one knee!|¡Sois muchos y rodilla hay una!')],
  miss: [L2('Он двигается! Так нечестно!|He\'s moving! That\'s cheating!|¡Se mueve! ¡Así no vale!'), L2('Стой ровно! Кому говорят!|Stand still! I\'m talking to you!|¡Quieto! ¡Que te estoy hablando!')],
  low: [L2('Всё. Гитару никому не отдавать.|That\'s it. Nobody gets the guitar.|Se acabó. La guitarra no se la deis a nadie.'), L2('Мне бы сейчас шапку…|I could use that hat now...|Ahora sí me vendría bien el gorro...')],
  carry: [L2('Почему всегда я ношу?!|Why am I always the one carrying?!|¿Por qué siempre cargo yo?'), L2('Грузчикам за это платят!|Movers get paid for this!|¡A los de la mudanza les pagan!')],
  toss: [L2('Тяжёлый! Карманы выложи!|You\'re heavy! Empty your pockets!|¡Cómo pesas! ¡Vacía los bolsillos!'), L2('Лети! Хоть кто-то отдохнёт!|Off you go! At least one of us gets a rest!|¡Vuela! ¡Que descanse alguien!')],
  combo: [L2('Рука отваливается! Ловите!|My arm\'s coming off! Catch!|¡Se me cae el brazo! ¡Cogedlo!'), L2('Кулак стёрся! А он был новый!|My fist\'s worn out! It was new!|¡Se me gastó el puño! ¡Era nuevo!')],
  solo: [L2('Терпите! Я же терплю!|Put up with it! I do!|¡Aguantad! ¡Yo también aguanto!'), L2('Соседи! Это не я!|Neighbours! It wasn\'t me!|¡Vecinos! ¡No he sido yo!')],
  dry: [L2('Кто всё выпил?! …А, я.|Who drank it all?! ...Oh. Me.|¿Quién se lo ha bebido? ...Ah. Yo.')],
  eat: [L2('Остыло. Доедаю из принципа.|It\'s cold. I\'m finishing it on principle.|Está frío. Me lo acabo por principios.')],
  idle: [L2('Стою. Тоже, между прочим, тяжело.|Standing. That\'s hard work too, you know.|Estoy de pie. Que también cansa, ¿eh?'), L2('Хоть бы стул кто принёс.|Somebody could bring a chair.|Ya podía alguien traer una silla.')],
  wave: [L2('Ещё?! Я этих не заказывал!|More?! I didn\'t order these!|¿Más? ¡Yo estos no los he pedido!'), L2('Закройте дверь! Они же лезут!|Shut the door! They keep coming in!|¡Cerrad la puerta! ¡Que se cuelan!')],
};
function L2(s) { addTR(s); return s.split('|')[0]; }
const whineI = {}; // фразы идут по кругу через все бои, а не с первой в каждом
function whine() {
  const h = W.heroes[0]; if (!h || W.ended || W.opts.learn && (W.ls < 3 || W.les)) return; const w = W.whine = W.whine || { at: 600, st: '', n: 0, idle: 0, miss: 0, used: {} }; let k = '';
  if (h.st !== w.st) { if (h.st === 'hurt') k = 'hurt'; else if (h.st === 'down') k = 'down'; else if (h.st === 'getup') k = 'getup'; else if (h.st === 'solo') k = 'solo'; if (w.st === 'mv' && h.st === 'walk' && !h.hitAny && foes().length) { if (++w.miss > 3) { k = 'miss'; w.miss = 0; } } w.st = h.st; }
  w.idle = h.st === 'walk' && !h.vx && !h.vz ? w.idle + 1 : 0; if (w.idle === 360) k = 'idle'; if (h.carry && !w.carry) k = 'carry'; w.carry = !!h.carry; if (W.combo === 10 && w.combo !== 10) k = 'combo'; w.combo = W.combo; const low = live(h) && h.hp < h.max * .25; if (low && !w.low) k = 'low'; w.low = low; if (!h.flasks && w.fl) k = 'dry'; if (h.st === 'mv' && h.mv === 'toss' && h.t === 8) k = 'toss'; w.fl = h.flasks;
  if (W.t % 60 === 0 && foes().filter(e => Math.abs(e.x - h.x) < 80).length > 3) k = 'crowd'; if (W.queue && w.q > W.queue.length && W.waveN !== 0 && foes().length) k = 'wave'; w.q = W.queue ? W.queue.length : 0;
  if (!k || W.t < w.at || W.boss || W.ents.some(e => e.bub)) return; const l = WHINE[k], i = (w.used[k] || 0); if (i >= l.length || (++w.n % 2 && !['low', 'dry', 'idle'].includes(k))) return; w.used[k] = i + 1; w.at = W.t + 900; const g = whineI[k] = whineI[k] === undefined ? 0 : whineI[k] + 1; sayUp(h, l[g % l.length], 130);
}
const Boss = {}, BossStage = {}; // BossStage[id] — уровень босса: { id, bg, bossMusic, len: 480, arenas: [{ x: 0, boss: id }], intro, outro }
// Boss[id] = { name, col, phases, phase, start(W), step(W), hpK() -> 0..1, [drawBack, drawFront, sprites(W) -> [{x,z,y,draw(x,y)}], hud] }. Сам босс — бойцы через addEnt({boss:true}); победа: W.boss = null и бойцы gone (арена закроется сама)
const ell = (x, y, rx, ry) => { for (let j = -Math.round(ry); j <= ry; j += 2) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - j * j / (ry * ry || 1)))); c.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 2); } };
function shadowAt(x, z, w) { w = Math.min(w, 46); x = Math.round(x - W.cam); if (x < -40 || x > VW + 40) return; c.globalAlpha = .34; c.fillStyle = INK; ell(x, FLOOR + z, w, w * .28 + 1); c.globalAlpha = 1; }
const blank = mkCanvas(8, 8); function propImg(n, f = 0) { if (n === 'lunchbox' && typeof VadimArt !== 'undefined') return VadimArt.box; return typeof Prop !== 'undefined' ? Prop.get(n, f) || blank : blank; }
function propAt(n, x, y, f = 0, foot) { const im = propImg(n, f); c.drawImage(im, Math.round(x - im.width / 2), Math.round(foot ? y - im.height + 1 : y - im.height / 2)); }
const STAND = { vadim: ['vadim', 1], ivan: ['ivan', 1], twin: ['twin', 1] };
const BUBS = []; // выноски этого кадра: новая встаёт над старой, а не поверх
// Кто выходит не из волн арены (погоня, свита босса, окна лифта): рисуем заранее, иначе кадр посреди драки стоит 20–60 мс. Проверка: tests/perf.cjs
const ART_EARLY = { oka: ['murom', 'ryazh2'], torg: ['murom', 'ryazh2'], lift: ['loader', 'tray'], cart: ['gop', 'tray', 'scoot', 'loader'], conveyor: ['tray', 'taster'], gena: ['guard'], ilia: ['gop'], ivan: ['auditor', 'lawyer', 'bum'], kir: ['gop', 'auditor', 'bum'] };
const BUBQ = []; let BUBON = []; // заявки на выноски этого кадра; что было видно в прошлом
// Выноска. Внутри драки только заявка (pr: 4 босс и друзья, 3 герой, 2 голоса сцены, 1 толпа), рисует Brawl.bubbles(); в мини-играх рисуется сразу
function bubble(x, y, s, pr = 2) { if (BUBQ.on) { const m = c.getTransform(), k = BUBQ.m || { e: 0, f: 0 }; BUBQ.push({ x: x + (m.e - k.e) / 2, y: y + (m.f - k.f) / 2, s, pr }); return; } putBubble(x, y, s); }
function putBubble(x, y, s) {
  const l = wrap(s, 24), w = Math.max(...l.map(q => q.length)) * 8 + 10, h = l.length * 10 + 7; x = clamp(Math.round(x - w / 2), 4, VW - w - 4); y = Math.max(34, Math.round(y - h)); if (W && W.combo > 2 && x + w > 400 && y < 64) x = 396 - w;
  // свободное место: над помехой, под ней, сбоку. Нет места — промолчим
  const bad = (X, Y) => X < 3 || X + w > VW - 3 || Y < 30 || Y + h > 236 ? 1 : BUBS.find(b => X < b[0] + b[2] + 2 && b[0] < X + w + 2 && Y < b[1] + b[3] + 2 && b[1] < Y + h + 2); let p = [x, y];
  if (bad(x, y)) { const o = []; for (const b of BUBS) o.push([x, b[1] - h - 4], [x, b[1] + b[3] + 4], [b[0] - w - 4, y], [b[0] + b[2] + 4, y]); p = o.filter(q => !bad(...q)).sort((a, b) => Math.abs(a[0] - x) + Math.abs(a[1] - y) - Math.abs(b[0] - x) - Math.abs(b[1] - y))[0]; if (!p) return false; }
  [x, y] = p; BUBS.push([x, y, w, h]); c.fillStyle = 'rgba(18,10,28,.4)'; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = '#fff4dc'; c.fillRect(x, y, w, h); l.forEach((q, i) => text(c, q, x + 5, y + 4 + i * 10, '#2a1c30')); return true;
}

// --- Рисование героя: кадры 0–15 — исходный лист, 100+ — боевые позы (hero2-sprites.js) ---
LOOKS.suit.p2 = { a3c2f0: 0xff8a6a, '84a3dc': 0xe0503c, '5f7dbb': 0xa82c34, '24386f': 0x2a5a4a, '16244f': 0x1a3a34 }; // второй игрок: красная рубашка
const H2 = { im: null, pants: null, cache: {} };
{ const ld = (k, src) => { const im = new Image(); im.onload = () => { H2[k] = im; }; im.src = src; }; if (typeof HERO2_PNG !== 'undefined') ld('im', HERO2_PNG); if (typeof HERO2_PANTS_PNG !== 'undefined') ld('pants', HERO2_PANTS_PNG); }
const H2_FALL = { 100: 6, 101: 4, 102: 4, 103: 9, 104: 12, 105: 8, 106: 9, 107: 9, 108: 10, 109: 4, 110: 0, 111: 8, 112: 6, 113: 0, 114: 4, 115: 10, 116: 11, 117: 8, 118: 14, 119: 12, 120: 9, 121: 6, 122: 11, 123: 1 };
function h2Sheet(suit) { if (suit === 'none') return H2.im; if (H2.cache[suit]) return H2.cache[suit]; const sw = LOOKS.suit[suit] || {}, k = mkCanvas(H2.im.width, H2.im.height), x = k.getContext('2d'); x.drawImage(H2.im, 0, 0); const d = x.getImageData(0, 0, k.width, k.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const q = sw[(a[i] << 16 | a[i + 1] << 8 | a[i + 2]).toString(16).padStart(6, '0')]; if (q) { a[i] = q >> 16; a[i + 1] = q >> 8 & 255; a[i + 2] = q & 255; } } x.putImageData(d, 0, 0); return H2.cache[suit] = k; }
// suit: none | rock | … | pants (двойник)
function drawHeroFrame(f, x, y, face, suit = 'none') {
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(face < 0 ? -1 : 1, 1);
  if (f >= 200) { Moves.cell(f, suit); c.restore(); return; }
  if (typeof NikBig !== 'undefined') { const m = c.getTransform(); if (Math.hypot(m.a, m.b) / (c.canvas.width / VW) > 1.25 && NikBig.pose(f, suit)) { c.restore(); return; } } // увеличенный Никита берётся из подробного листа
  if (suit === 'pants' && H2.pants) { const n = f >= 100 ? f - 84 : f; c.drawImage(H2.pants, (n % 6) * 96, Math.floor(n / 6) * 80, 96, 80, -44, -78, 96, 80); }
  else if (f >= 100 && H2.im) { const n = f - 100; c.drawImage(h2Sheet(suit === 'pants' ? 'rock' : suit), (n % 6) * 96, Math.floor(n / 6) * 80, 96, 80, -44, -78, 96, 80); }
  else { if (f >= 100) f = H2_FALL[f]; const o = LOOK.suit; LOOK.suit = suit === 'pants' ? 'rock' : suit; c.drawImage(heroSheet('s', 8), (f % 4) * 64, (f >> 2) * 64, 64, 64, -30, -63, 64, 64); LOOK.suit = o; } c.restore();
}
function heroFrame2(h) {
  if (h.pose !== undefined && h.st === 'script') return h.pose; const q0 = Moves.frame(h); if (q0) return q0; const m = h.st === 'mv' && MV[h.mv]; if (m) { if (h.mv === 'toss') return h.hold ? 110 : 112; let f = m.fr[0][1]; for (const [t, q] of m.fr) if (h.t >= t) f = q; return f; }
  if (h.st === 'hurt' || h.st === 'dizzy') return 11; if (h.st === 'fall') return 115; if (h.st === 'down' || h.st === 'ko') return 116; if (h.st === 'getup') return 117; if (h.st === 'drink') return 3; if (h.st === 'solo') return h.t < 34 ? 118 : 119; if (h.st === 'land') return 105;
  const over = h.carry && !['mop', 'siphon', 'bottle'].includes(h.carry.name), mov = Math.abs(h.vx) + Math.abs(h.vz) > .5; if (h.hold) return 110; if (over) return mov && (Math.floor(h.walk / 10) & 1) ? 114 : 113; if (h.st === 'jump') return h.vy > 0 ? 9 : 10; if (mov) return 4 + (Math.floor(h.walk / 11) & 3); return W.t % 170 < 8 ? 1 : 0;
}
function drawHero2(h, x, y) { // с предметом в руках героя целиком рисует HoldArt (art-hold.js), без предмета — листы героя
  const f = heroFrame2(h), suit = h.suit || (h.n ? 'p2' : 'none'), p = HoldArt.pose(h), body = (X, flash) => p ? HoldArt.draw(p, h, X, y, suit, flash) : drawHeroFrame(f, X, y, h.face, suit);
  if (h.carry && !p) HoldArt.floor(h, x, y); if (h.stone > 0) c.filter = 'grayscale(1)'; body(x); c.filter = 'none'; if (h.flash > 2 && h.st === 'hurt') { c.globalAlpha = .5; body(x + 1, true); c.globalAlpha = 1; }
  if (f >= 200) Moves.props(h, x, y, f);
}
{ // звуки удара, которых нет в первой игре: собраны из готовых
  const S = Sound.sfx; S.hitFoe = (heavy, n) => { S.pop(); if (heavy) S.slam(); else S.land(); S.pick(Math.min(12, n)); }; S.crash2 = () => { S.pop(); S.clank(); };
}
addTR(`В ТАКТ|ON BEAT|A TIEMPO
ПЕРЕБОР! ПРИШЛА БЕЛОЧКА|TOO MUCH! NOW YOU SEE SQUIRRELS|¡DEMASIADO! YA VES ARDILLAS
{a} бить, {b} прыгать, {c} фляжка или соло. Три удара — враг шатается: {a} и сторона, бросок. Два раза в сторону: бег.|{a} hit, {b} jump, {c} flask or solo. Three hits make a foe wobble: {a} + direction throws him. Double-tap to run.|{a} golpe, {b} salto, {c} petaca o solo. Tres golpes y se tambalea: {a} y dirección, lo lanzas. Dos toques: correr.
СОЛО!|SOLO!|¡SOLO!
РАССОЛ ПРО ЗАПАС!|SPARE BRINE!|¡SALMUERA DE RESERVA!
ОПОХМЕЛ: СИЛ БОЛЬШЕ, ВРАГОВ МЕНЬШЕ|PICK-ME-UP: MORE HEALTH, FEWER FOES|REMEDIO: MÁS VIDA, MENOS RIVALES
ВСТАЮ, ВСТАЮ...|FINE, I'M GETTING UP...|YA VOY, YA VOY...
ЕЩЁ РАЗ!|ONCE MORE!|¡OTRA VEZ!
ПОДЪЁМ!|GET UP!|¡ARRIBA!
НИКИТА, НЕ СПИ!|NIKITA, WAKE UP!|¡NIKITA, DESPIERTA!
ВПЕРЁД!|GO!|¡VAMOS!
ОГОНЬ!|ON FIRE!|¡FUEGO!
МОЩНО!|MIGHTY!|¡POTENTE!
УДАРОВ|HITS|GOLPES
ВСЕ ЛЕГЛИ!|LIGHTS OUT!|¡TODOS AL SUELO!`);

addTR(`{moves}: ходить|{moves}: walk|{moves}: andar
Стик слева: ходить|Left stick: walk|Stick izquierdo: andar
{a}: бить. Попробуй!|{a}: hit. Try it!|{a}: golpear. ¡Prueba!
{a} четыре раза подряд: враг улетит|{a} four times in a row: the foe goes flying|{a} cuatro veces seguidas: el rival sale volando
{c}: выпить фляжку, +здоровье|{c}: drink a flask, +health|{c}: beber petaca, +vida
{c}: СОЛО! Бьёт всех сразу|{c}: SOLO! Hits everyone at once|{c}: ¡SOLO! Golpea a todos
Поднос: {b} и {a} в воздухе или добей серию|Tray: {b} then {a} in the air, or finish the combo|Bandeja: {b} y {a} en el aire, o acaba la serie
Курьер: уйди с красной линии или прыгни|Courier: leave the red lane or jump|Repartidor: sal de la línea roja o salta
Грузчика не поднять: бей серией|Movers are too heavy to lift: use combos|Al mozo no se le levanta: haz series
Дегустатор: отбей бутылку, {a}|Taster: bat the bottle back, {a}|Catador: devuelve la botella, {a}
Ревизор: его первым, до свистка|Inspector: drop them first, before the whistle|Inspector: a por él, antes del silbato
Юрист: исчез — отойди и бей|Lawyer: gone? Step away and hit|Abogado: ¿desapareció? Aléjate y pega`);
