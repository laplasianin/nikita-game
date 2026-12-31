// Шатание, захват и бросок. Правило для игрока: три удара — и враг шатается; {a} и сторона — бросок, летящий сбивает остальных.
// Крючки в brawl.js: hurt (счёт ударов), stepHero (захват, бросок), fallStep (кегли, ящики), update (урок), draw; в enemies.js — drawFoe.
//   e.wob, e.wobT — сколько лёгких ударов героя получил враг и когда; st 'dizzy' — шатается. Тяжёлых, боссов, врагов в броне по счёту не шатает.
//   e.projK — чем летящее тело опасно: 'bowl' бросок (сбивает всех, бьёт ящики), true бросок вверх и передача друга (ранит, кого задел), 'push' рывок (соседа толкает, не ранит), 'boss' четвёртый удар (задевает только босса).
//   W.les — урок броска: { e, dir, t, n, done }. Остальные враги ждут в очереди за спиной у шатающегося. save2.stat.tips.toss — сколько раз бросал.
const Grab = (() => {
  const NEED = 3, KEEP = 240, WOB = [120, 108, 96], FLY = 7.2, REACH = 44;
  const tips = () => { const s = save2.stat; if (!s.tips || typeof s.tips !== 'object') s.tips = {}; return s.tips; }, thrown = () => +tips().toss || 0;
  const can = e => e.team === 'e' && !!FOE[e.kind] && !e.boss && !e.heavy && !e.part && !e.noStagger && !(e.armor > 0);
  // Счёт лёгких ударов героя по одному врагу: серия может прерваться, счёт держится четыре секунды
  function count(e, h) {
    if (h.type !== 'melee' || h.up || h.dizzy || !can(e) || ['dizzy', 'grabbed', 'fall'].includes(e.st)) return false;
    e.wob = (W.t - (e.wobT || 0) < KEEP ? e.wob || 0 : 0) + 1; e.wobT = W.t; if (e.wob < NEED) return false; e.wob = 0; return true;
  }
  function wobble(e, dir) { e.st = 'dizzy'; e.t = 0; e.dizzy = thrown() ? WOB[W.diff] : 170; e.vx = dir * .6; e.vz = 0; e.tok = false; e.face = -dir; e.bub = null; Sound.sfx.boing(); Sound.sfx.charm(); }
  // Кого можно взять: шатается, стоит на полу, на расстоянии руки. Сначала тот, что в сторону нажатия, потом тот, что за спиной
  function near(h, dir, reach = REACH) {
    if (W.les && W.les.t < 45) return null; let b = null, bd = 1e9;
    for (const e of W.ents) if (e.team === 'e' && live(e) && e.st === 'dizzy' && !e.heavy && !e.y && Math.abs(e.z - h.z) < 16) { const f = (e.x - h.x) * dir, d = Math.abs(f) + (f < 0 ? 40 : 0); if (Math.abs(f) < reach + e.w * .3 && d < bd) { bd = d; b = e; } } return b;
  }
  function take(h, g) { h.hold = g; g.st = 'grabbed'; g.t = 0; g.vx = g.vz = g.vy = 0; g.tok = false; g.bub = null; h.t = 0; h.heads = 0; h.run = 0; h.vx = h.vz = 0; h.chain = 0; h.chainT = 0; h.face = Math.sign(g.x - h.x) || h.face; Sound.sfx.pop(); }
  // Куда полетит: чуть доворачивает по глубине на ближайшего в той стороне. hit — кто на дорожке
  function aim(h, dir) {
    let t = null, bd = 1e9; const L = foes().filter(e => e !== h.hold && !['aim', 'ride', 'down'].includes(e.st) && (e.x - h.x) * dir > 30 && (e.x - h.x) * dir < 230);
    for (const e of L) { const dz = Math.abs(e.z - h.z), d = (e.x - h.x) * dir + dz * 2; if (dz < 36 && d < bd) { bd = d; t = e; } }
    const vz = t ? clamp((t.z - h.z) / (Math.abs(t.x - h.x) / FLY), -1.9, 1.9) : 0; return { vz, hit: L.filter(e => Math.abs(h.z + vz / FLY * (e.x - h.x) * dir - e.z) < 20) };
  }
  function toss(h, dir, up) { h.tossUp = !!up; h.tossDir = dir || h.face; h.turns = W.les && W.les.e === h.hold || !thrown() ? 2 : 1; h.tossAim = null; startMv(h, 'toss'); h.buf = 0; if (W.les && W.les.e === h.hold) W.les.done = 1; }
  // Одним нажатием: удар и сторона рядом с шатающимся
  function quick(h, dir) { const g = dir && !h.carry && near(h, dir); if (!g) return false; take(h, g); toss(h, dir); return true; }
  const place = (h, g, x, z, y) => { g.x = h.x + x; g.z = h.z + z; g.y = g.boss ? 0 : y; g.vx = g.vz = g.vy = 0; };
  // Держит на весу
  function holding(h, dx, H) {
    const g = h.hold, les = W.les && W.les.e === g; h.vx = near0(h.vx); h.vz = near0(h.vz); if (!live(g) || h.t > 150 && !les) { release2(h); return; }
    place(h, g, h.face * 21, .1, 9); g.face = -h.face; if (!h.buf) return;
    if (dx) toss(h, dx); else if (les) { h.buf = 0; poke(); } else if (H.u) toss(h, h.face, true); else startMv(h, 'head'); h.t0 = h.t;
  }
  const near0 = v => near2(v, .3), near2 = (v, k) => Math.abs(v) <= k ? 0 : v - Math.sign(v) * k;
  // Бросок: раскрутил, запустил. Пока крутит, его не сбить
  function tossStep(h) {
    const g = h.hold, spin = h.tossUp ? 8 : 6 + 16 * h.turns; h.vx = h.vz = 0;
    if (h.t < spin) {
      if (!g || !live(g)) { h.hold = null; h.st = 'walk'; h.t = 0; return; } h.inv = Math.max(h.inv, 2);
      const k = clamp((h.t - 6) / (spin - 6), 0, 1), a = k * h.turns * Math.PI * 2, s = h.tossDir; if (h.t % 8 === 7) Sound.sfx.throw(); if (h.t === 6) fx('ring', h.x, 0, h.z, 18);
      if (h.tossUp || h.t < 6) place(h, g, h.face * 21, .1, 9 + h.t * 2); else { const cx = Math.cos(a); place(h, g, s * cx * 27, Math.sin(a) * 7, 24); h.face = cx * s >= 0 ? 1 : -1; g.face = -h.face; } return;
    }
    if (h.t === spin && g) {
      const s = h.tossDir, up = h.tossUp, L = W.les && W.les.e === g ? W.les : null, boss = g.boss, a = aim(h, s), x2 = 1 + (W.mods.extraHit || 0); h.hold = null; h.face = s; h.inv = Math.max(h.inv, 14); g.inv = 0; g.x = h.x + s * 22; g.z = h.z; if (!boss) g.y = up ? 12 : 22; g.bowl = 0;
      if (L || W.ls === 3) { W.les = null; W.ls = 4; W.ln = W.lt = 0; }
      hurt(g, { dmg: (boss ? 9 : 12) * x2, src: h, dir: s, kb: up ? .6 : boss ? 5.6 : FLY, up: up ? 7 : boss ? 3.2 : 2.7, stop: 6, heavy: true, proj: up ? true : 'bowl' }); g.bub = null;
      if (!up && !boss && g.st === 'fall') { g.vz = a.vz; g.vy = 2.7; } if (W.mods.perks.hren) g.dizzyAfter = 120;
      tips().toss = thrown() + 1; W.throws = (W.throws || 0) + 1; Sound.sfx.throw(); Sound.sfx.dash(); shake(3); if (L) slowmo(30);
    }
    if (h.t >= spin + 16) { h.st = 'walk'; h.t = 0; }
  }
  function shout(s, q, col, n) { W.fx = W.fx.filter(f => !f.shout); fx((x, y, k, f) => { const w = Type.width(c, tr(s), 2) / 2 + 4; text(c, s, clamp(x, w, VW - w), Math.max(74, y - Math.min(10, f.t)), col, { align: 'center', scale: 2, line: INK }); }, q.x, q.ht + 30, DEPTH + 9, n, { shout: 1 }); W.fx[W.fx.length - 1].y += DEPTH + 9 - q.z; }
  // Летящий сбил ещё одного
  function bowled(e, q) {
    e.bowl = (e.bowl || 0) + 1; Sound.sfx.clank(); Sound.sfx.pick(e.bowl * 3); W.bowled = (W.bowled || 0) + 1; e.vx *= .94;
    if (e.bowl === 2) shout('КЕГЛИ!', q, '#ffd84a', 60); if (e.bowl === 3) { shout('СТРАЙК!', q, '#ff7ac0', 80); Sound.sfx.cheer(); shake(6); W.strikes = (W.strikes || 0) + 1; }
  }
  // и ящик по дороге
  function crates(e) {
    if (e.t % 3 === 0 && !e.bounced) fx('puff', e.x - Math.sign(e.vx) * 14, e.y + 4, e.z - 1, 14);
    for (const it of W.items) if (['crate', 'barrel'].includes(it.name) && !it.y && !it.broke && Math.abs(it.x - e.x) < 24 && Math.abs(it.z - e.z) < 20 && e.y < 40) { it.broke = 1; for (let i = 0; i < 3; i++) fx('smash', it.x - 10 + i * 10, 14, it.z + 1, 18, { name: 'crate' }); Sound.sfx.crash2(); shake(4); hitstop(4); }
    for (const it of W.items.filter(q => q.broke)) { W.items.splice(W.items.indexOf(it), 1); const low = W.heroes.some(h => live(h) && h.hp < h.max * .6); if (low) item('pickle', it.x, it.z, 18).vy = 3; for (let i = 0; i < 2; i++) item('coin', it.x + i * 10 - 5, it.z, 18).vy = 3 + i * .6; }
  }
  // Тяжёлый: потянул — не поднял. Один раз на каждого, дальше просто бьёшь
  function tug(h, dx) {
    if (!dx || h.run || h.carry) return false;
    for (const e of W.ents) if (e.team === 'e' && live(e) && e.heavy && !e.boss && !e.part && !e.tugged && FOE[e.kind] && e.st === 'dizzy' && Math.abs(e.z - h.z) < 14 && (e.x - h.x) * dx > 0 && Math.abs(e.x - h.x) < 34 + e.w * .4) { e.tugged = 1; e.dizzy += 44; h.tugE = e; h.vx = h.vz = 0; h.face = dx; startMv(h, 'tug'); h.buf = 0; Sound.sfx.pop(); return true; } return false;
  }
  function tugStep(h) { const e = h.tugE; h.vx = h.vz = 0; if (h.t === 10 || h.t === 20) { Sound.sfx.tick(); fx('drop', h.x - h.face * 4, 44, h.z + 1, 14, { vx: -h.face * 1.4, vy: 1 }); } if (h.t === 24) { Sound.sfx.boo(); if (e && live(e)) shout('НЕ ПОДНЯТЬ! БЕЙ!', { x: e.x, z: e.z, ht: e.ht + 4 }, '#ffd84a', 80); } if (h.t > 34) { h.st = 'walk'; h.t = 0; } }

  // --- Урок. Начинается, когда у героя зашатался первый враг и есть в кого бросать ---
  const others = e => foes().filter(q => q !== e && !q.boss && !['aim', 'ride'].includes(q.st) && q.x > W.cam - 60 && q.x < W.cam + VW + 60);
  const left = () => W.queue.length + (W.spawnQ || []).length, due = () => W.opts.learn && !W.falls && !W.les && (W.ls === 3 || W.ls === 2 && (W.lt > 420 || foes().length + left() < 3));
  // Пока урока не было, последних двоих не повалить насмерть (рывком, бутылкой): встанет и зашатается, иначе учить не на ком
  const spare = e => due() && can(e) && foes().length + left() < 3 && others(e).length > 0;
  function lesson() {
    const h = W.heroes[0], L = W.les;
    if (!L) { if (!live(h) || !due()) return; const e = foes().find(q => q.st === 'dizzy' && can(q) && !q.y && q.t < 20 && q.x > W.cam + 20 && q.x < W.cam + VW - 20 && (q.up1 || Math.abs(q.x - h.x) < 70 && Math.abs(q.z - h.z) < 24)); if (!e || !others(e).length || W.trap && W.trap.used === e) return;
      let dir = Math.sign(e.x - h.x) || h.face, go; const room = d => d > 0 ? W.cam + VW - 30 - e.x : e.x - W.cam - 30; if (room(dir) < 150 && room(-dir) > room(dir)) { dir = -dir; go = clamp(h.x + dir * 34, W.cam + 40, W.cam + VW - 40); } // за спиной стена: заплетаясь, перейдёт на другую сторону, чтобы было куда бросать
      W.ls = 3; W.les = { e, dir, go, t: 0, n: 0, at: W.heroes.map(q => q.x) }; e.dizzy = 9999; W.tip = null; for (const q of W.ents) { q.bub = null; if (q.team === 'e') q.tok = false; } for (const s of W.shots) if (s.team !== 'h') s.dead = true; hitstop(16); Sound.sfx.hic(); return; }
    L.t++; if (L.poke > 0) L.poke--; if (L.done) return; if (L.t < 45) { W.heroes.forEach((q, i) => { q.buf = 0; if (q.st === 'walk') { q.x = L.at[i]; if (!i) q.face = Math.sign(L.e.x - q.x) || q.face; } else L.at[i] = q.x; }); if (L.go !== undefined) L.e.x += clamp(L.go - L.e.x, -2.2, 2.2); } // пауза: рассмотреть, кто шатается for (const q of W.heroes) { q.chain = 0; q.chainT = 0; }
    const gone = !live(L.e) || !['dizzy', 'grabbed'].includes(L.e.st), dead = !W.heroes.some(live); if (L.t === 70) { const q = others(L.e).pop(); if (q) sayUp(q, 'Я за ним занимал!', 110); }
    if (gone || dead || L.t > 1200) { if (live(L.e) && L.e.st === 'dizzy') { L.e.t = 0; L.e.dizzy = 50; } W.les = null; W.lesN = (W.lesN || 0) + 1; W.lt = 0; if (W.lesN > 2) W.ls = 5; } // не вышло: ещё два случая, потом не мешаем
  }
  // Остальные ждут: встают в очередь за шатающимся
  function wait(e) {
    const L = W.les; if (!L || e.team !== 'e' || e === L.e || e.boss || e.part || !['walk', 'wind', 'hit', 'hurt', 'dance', 'vanish'].includes(e.st)) return false;
    e.t++; if (e.st !== 'walk') { e.st = 'walk'; e.t = 0; } e.inv = 0; e.tok = false; e.cd = Math.max(e.cd, 60); e.foot = true; const i = others(L.e).indexOf(e), h = W.heroes.find(q => q.hold === L.e) || L.e;
    const tx = clamp((L.go === undefined ? L.x0 === undefined ? (L.x0 = L.e.x) : L.x0 : L.go) + L.dir * (84 + i * 34), W.cam + 26, W.cam + VW - 26), tz = clamp(h.z + (i & 1 ? 9 : 0), 2, DEPTH - 2); e.vx = clamp((tx - e.x) * .1, -2.4, 2.4); e.vz = clamp((tz - e.z) * .1, -1.4, 1.4); if (Math.abs(e.vx) < .2) e.vx = 0; if (Math.abs(e.vz) < .2) e.vz = 0;
    e.walk += Math.abs(e.vx) + Math.abs(e.vz); e.face = e.vx ? Math.sign(e.vx) : -L.dir; return true;
  }
  function poke() { const L = W.les; if (L) { L.poke = 14; L.n++; Sound.sfx.boing(); } return true; } // удар без стороны: качнулся и ждёт

  // --- Рисование ---
  // Середина между глаз в спрайте: вправо и вверх от подошв
  const EYE = { bum: [4, 32], gop: [3, 32], tray: [6, 33], scoot: [5, 32], taster: [4, 33], loader: [8, 50], auditor: [4, 35], lawyer: [4, 36], guard: [8, 52], vezh: [3, 31], eksk: [5, 33], byl: [5, 31], kalach: [6, 33], ryazh: [8, 50], ryazh2: [8, 50], selfie: [4, 31], mapper: [4, 33], burnt: [4, 31], allin: [7, 50] };
  const pic = {}, eyes = () => pic.eyes = pic.eyes || spr(18, 11, g => { for (const [x, p] of [[4.5, 6], [12.5, 10]]) { g.e(x, 5, 4.6, 4.9, INK); g.e(x, 5, 3.6, 3.9, '#ffffff'); g.r(p, 5, 2, 3, INK); } });
  const bird = f => pic['b' + f] = pic['b' + f] || spr(13, 11, g => { g.e(6, 6, 4.5, 3.8, INK); g.e(6, 6, 3.5, 2.8, '#ffd84a'); g.r(10, 5, 3, 2, '#ff7a3a'); g.r(7, 4, 2, 2, INK); if (f) { g.r(2, 1, 4, 4, INK); g.r(3, 2, 2, 3, '#fff4dc'); } else { g.r(2, 7, 4, 3, INK); g.r(3, 7, 2, 2, '#fff4dc'); } });
  const sheet = (e, k) => { const a = enemyArt(e.kind, e.variant), X = a.extra || {}, f = e.foot && e.kind === 'scoot' && { walk: X.footWalk || X.foot, hurt: X.footHurt, fall: X.footFall }[k]; return [a, f ? [].concat(f) : a[k]]; };
  const life = (e, x, y) => { if (e.hp < e.max && e.hp > 0) bar(x - 12, y - e.ht - 9, 24, 2, e.hp / e.max, '#ff5a4a'); };
  // Качается от подошв, ноги заплетаются, глаза в кучку, вокруг головы звёзды и птички
  function drawWobble(e, x, y) {
    const E = EYE[e.kind]; if (!E || typeof enemyArt !== 'function' || W.trap && W.trap.used === e) return false; const t = e.t + e.id * 9, jolt = W.les && W.les.e === e && W.les.poke > 0 ? Math.sin(W.les.poke * .9) * .12 : 0, wake = e.dizzy - e.t < 22, wrap2 = e.passed > W.t - 160, k = wake ? .3 : wrap2 ? .4 : 1;
    const s = Math.sin(t * .1), rot = (s * .24 + Math.sin(t * .043) * .07) * k + jolt, dx = Math.sin(t * .1 - .7) * 5 * k, [a, l] = sheet(e, 'walk'), im = l[Math.abs(s) > .55 ? (s > 0 ? 0 : 2 % l.length) : 1 % l.length], hx = x + dx + Math.sin(rot) * e.ht, hy = y - Math.cos(rot) * e.ht;
    const orbit = back => { if (e.dbt > W.t) return; for (let i = 0; i < 4; i++) { const q = W.t * .09 + i * 1.571, d = Math.sin(q); if (d < 0 !== back) continue; const X = Math.round(hx + Math.cos(q) * 19), Y = Math.round(hy - 5 + d * 6); if (i & 1) { const b = bird((W.t >> 3) + i & 1); c.save(); c.translate(X, Y); if (d < 0) c.scale(-1, 1); c.scale(-1, 1); c.drawImage(b, -6, -5); c.restore(); } else { const p = propImg('star', i); c.drawImage(p, X - p.width * .7, Y - p.height * .7, p.width * 1.4, p.height * 1.4); } } };
    orbit(true); c.save(); c.translate(Math.round(x + dx), Math.round(y)); c.rotate(rot); c.scale(e.face, 1); c.drawImage(e.flash > 2 ? hitOf(im) : im, -a.ax, -a.ay); if (!wake) { const g = eyes(); c.drawImage(g, Math.round(E[0] - 8), Math.round(-E[1] - 5)); } c.restore(); orbit(false); if (!W.les) life(e, x, y); return true;
  }
  // В руках: висит и болтает ногами; в раскрутке летит боком
  function drawHeld(e, x, y) {
    const h = W.heroes.find(q => q.hold === e); if (!h || !EYE[e.kind] || typeof enemyArt !== 'function') return false; const sp = h.st === 'mv' && h.mv === 'toss' && h.t >= 6 && !h.tossUp, [a, l] = sheet(e, sp ? 'fall' : 'hurt'), im = l[0]; c.save();
    if (sp) { c.translate(Math.round(x), Math.round(y)); c.scale(e.face, 1); c.drawImage(im, -a.ax, -a.ay + 8); } else { const p = Math.round(e.ht * .74); c.translate(Math.round(x), Math.round(y - p)); c.rotate(Math.sin(W.t * .32) * .3); c.scale(e.face, 1); c.drawImage(e.flash > 2 ? hitOf(im) : im, -a.ax, -a.ay + p); } c.restore(); return true;
  }
  function drawFly(e, x, y) { if (e.projK !== 'bowl' || e.bounced || !EYE[e.kind]) return false; const [a, l] = sheet(e, 'fall'), im = l[0]; c.save(); c.translate(Math.round(x), Math.round(y - 12)); c.rotate(e.t * .42 * Math.sign(e.vx || 1)); c.scale(e.face, 1); c.drawImage(im, -a.ax, -a.ay + 14); c.restore(); return true; }
  // Дорожка полёта: видна, пока держит, а новичку и рядом с шатающимся. Кого заденет — под тем кольцо
  function lane() {
    if (talk.length || W.opts.learn && !W.falls && W.ls < 3) return null; // сначала учим бить
    for (const h of W.heroes) {
      if (!live(h)) continue; let dir = 0, from = h; const H = (pads[h.n] || pads[0]).held, L = W.les;
      if (h.hold) dir = h.st === 'mv' && h.mv === 'toss' ? h.tossUp ? 0 : h.tossDir : (H.r ? 1 : 0) - (H.l ? 1 : 0) || (L && L.e === h.hold ? L.dir : h.face); else if (h.st !== 'mv' || h.mv !== 'toss') { const e = L && !L.done ? L.t > 20 && L.e : thrown() < 3 && ['walk', 'mv'].includes(h.st) && h.y <= 0 && near(h, h.face); if (e) { dir = L ? L.dir : Math.sign(e.x - h.x) || h.face; from = { x: e.x, z: e.z, hold: e }; } }
      if (dir) return { h, dir, from, a: aim(from, dir) };
    } return null;
  }
  function floor() {
    const q = lane(); if (!q) return; const { dir, from, a } = q; for (const e of a.hit) { c.globalAlpha = .5 + .2 * Math.sin(W.t * .3); c.fillStyle = '#ffd84a'; ell(e.x - W.cam, FLOOR + e.z, e.w + 10, 8); c.globalAlpha = 1; c.fillStyle = 'rgba(42,28,48,.55)'; ell(e.x - W.cam, FLOOR + e.z, e.w + 5, 5); }
    for (let i = 0; i < 8; i++) { const d = 24 + i * 24 + (W.t % 24), x = Math.round(from.x + dir * d - W.cam), y = Math.round(FLOOR + clamp(from.z + a.vz / FLY * d, 0, DEPTH)); c.globalAlpha = Math.min(1, (216 - d) / 70, (d - 14) / 20) * .85; for (const [o, col] of [[1, INK], [0, '#ffd84a']]) { c.fillStyle = col; for (let j = -4; j <= 4; j++) c.fillRect(x - dir * Math.abs(j) * 2 - (dir < 0 ? 7 : 0) - o, y + j - o, 7 + o * 2, 1 + o * 2); } } c.globalAlpha = 1;
  }
  // Подсказка-клавиши над шатающимся: в уроке и до третьего броска
  function over() {
    const q = lane(); if (!q || q.h.st === 'mv' && q.h.mv === 'toss' || !W.les && thrown() >= 3) return; const e = q.from.hold || q.h.hold; if (!e || e.boss) return; const L = W.les, big = L ? 2 : 1, s = keyName('a', q.h.n), up = L && L.poke > 0 ? 3 : Math.round(Math.sin(W.t * .12) * 2), w1 = s.length * 8 * big + 8, h1 = 8 * big + 7, w = w1 + 14 * big + 8 * big + 10, x = clamp(Math.round(e.x - W.cam - w / 2), 4, VW - w - 4), y = Math.round(Math.max(72, FLOOR + e.z - e.ht - 26 - h1 + (q.h.hold ? -10 : 0) - up));
    const cap = (X, W1, t) => { c.fillStyle = INK; c.fillRect(X - 1, y - 1, W1 + 2, h1 + 4); c.fillStyle = '#c8b48a'; c.fillRect(X, y, W1, h1 + 2); c.fillStyle = '#fff4dc'; c.fillRect(X, y, W1, h1 - 1); text(c, t, X + W1 / 2, y + 3, '#2a1c30', { align: 'center', scale: big }); }, ar = q.dir > 0 ? '→' : '←';
    cap(x, w1, s); text(c, '+', x + w1 + 7 * big, y + 3, '#fff4dc', { align: 'center', scale: big, line: INK }); cap(x + w1 + 14 * big, 8 * big + 8, ar);
  }
  return { spare, can, count, wobble, near, take, toss, quick, holding, tossStep, tug, tugStep, bowled, crates, aim, lesson, wait, poke, drawWobble, drawHeld, drawFly, floor, over, eyed: e => !!EYE[e.kind], thrown };
})();
addTR(`КЕГЛИ!|SKITTLES!|¡BOLOS!
СТРАЙК!|STRIKE!|¡PLENO!
НЕ ПОДНЯТЬ! БЕЙ!|TOO HEAVY! HIT HIM!|¡CÓMO PESA! ¡PÉGALE!
Я за ним занимал!|I'm next after him!|¡Yo voy detrás de él!
{a} три раза: враг зашатается|{a} three times: he'll wobble|{a} tres veces: se tambaleará
Шатается! {a} и сторона: бросай|He's wobbling! {a} + direction: throw|¡Se tambalea! {a} y dirección: lánzalo
Держишь! Теперь {a} и сторона|Got him! Now {a} + direction|¡Lo tienes! Ahora {a} y dirección
Вот это бросок! Кидай в толпу|What a throw! Aim for the crowd|¡Vaya lanzamiento! Apunta al grupo`);
