// Концерт: ноты, аккорды, длинные ноты, публика, соло, итоги и репетиция. Один движок для турне, «Козлиного рока» и выступлений на привалах.
const LANE_KEYS = { KeyQ: 0, KeyS: 1, KeyL: 2, KeyP: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }, KEY_CH = ['Q', 'S', 'L', 'P'];
// win — окно попадания, top — «Идеально» (секунды); gap — самое короткое расстояние между твоими нотами; hit/miss — что чувствует публика
const LEVEL = [
  { n: 'Полегче', win: .17, top: .07, gap: .6, hit: 1.6, miss: 3, stray: 0, floor: 12 },
  { n: 'Нормально', win: .14, top: .055, gap: .34, hit: 1.15, miss: 5, stray: .8, floor: 0 },
  { n: 'Все ноты', win: .12, top: .045, gap: .19, hit: .85, miss: 5.5, stray: 1.2, floor: 0 },
];
const GOALS = [50, 75, 92];
// Дорожки честные: одна и та же нота всегда на одной клавише, и чем выше звук, тем правее. Границы подбираем так, чтобы соседние ноты чаще попадали на разные клавиши.
const laneMaps = {};
function laneMap(k) {
  if (laneMaps[k]) return laneMaps[k]; const seq = Sound.SONGS[k].bars.flat().filter(e => e.n).map(e => e.n), u = [...new Set(seq)].sort((a, b) => a - b), cnt = {}; for (const n of seq) cnt[n] = (cnt[n] || 0) + 1;
  let best = -1e9, cut = [1, 2, 3]; const pairs = {}; for (let i = 1; i < seq.length; i++) if (seq[i] !== seq[i - 1]) { const a = Math.min(seq[i], seq[i - 1]), b = Math.max(seq[i], seq[i - 1]); pairs[a + ',' + b] = (pairs[a + ',' + b] || 0) + 1; } const P = Object.entries(pairs).map(([q, n]) => [...q.split(',').map(x => u.indexOf(+x)), n]);
  for (let a = 1; a < u.length - 2; a++) for (let b = a + 1; b < u.length - 1; b++) for (let d = b + 1; d < u.length; d++) { const L = i => i < a ? 0 : i < b ? 1 : i < d ? 2 : 3, w = [0, 0, 0, 0]; let s = 0; u.forEach((n, i) => { w[L(i)] += cnt[n]; }); for (const [i, j, n] of P) if (L(i) !== L(j)) s += n; s -= (Math.max(...w) - Math.min(...w)) * .45; if (s > best) { best = s; cut = [a, b, d]; } }
  const m = {}; u.forEach((n, i) => { m[n] = i < cut[0] ? 0 : i < cut[1] ? 1 : i < cut[2] ? 2 : 3; }); return laneMaps[k] = m;
}
// Партия: на низкой сложности остаются опорные ноты, остальное доигрывает группа (e.auto)
function chart(key, d, map, from = 0, to = 1e9) {
  const S = Sound.SONGS[key], D = LEVEL[d], st = 15 / S.bpm, all = []; S.bars.forEach((bar, i) => { for (const e of bar) { e.auto = i < from || i >= to; if (e.n && !e.auto) all.push({ e, bar: i, t: (i * 16 + e.t) * st, w: (e.t % 16 === 0 ? 4 : e.t % 8 === 0 ? 3 : e.t % 4 === 0 ? 2 : 1) + (e.ch ? .5 : 0) + Math.min(e.l, 8) / 20 }); } });
  const isHold = q => q.e.l >= 6 && q.e.l * st >= .6, ok = [], end = q => q.t + (isHold(q) ? q.e.l * st * (d ? .8 : .7) : 0);
  for (const q of [...all].sort((a, b) => b.w - a.w || a.t - b.t)) if (ok.every(o => q.t < o.t ? o.t - end(q) >= D.gap * (isHold(q) ? .3 : 1) - .001 && o.t - q.t >= D.gap - .001 : q.t - end(o) >= D.gap * (isHold(o) ? .3 : 1) - .001 && q.t - o.t >= D.gap - .001)) ok.push(q); else q.e.auto = true;
  return ok.sort((a, b) => a.t - b.t).map(q => { const lane = map[q.e.n], hold = isHold(q), b = q.bar * 4 + q.e.t / 4; return { b, end: hold ? b + q.e.l / 4 * (d ? .84 : .74) : b, hold, lane, lane2: q.e.ch && d > 0 ? (lane + 2) % 4 : -1, n: q.e.n, len: q.e.l * st, bar: q.bar, st: 0, tail: 0, p: {} }; });
}

const Gig = {
  // o: { k, d, title, back, venue, mode: tour | mini | busk | reh, from, to, done(res), leave(), look }
  open(o) { goto({ enter: () => { scene = Gig; Gig.start(o); } }); },
  start(o) {
    this.o = o; this.D = LEVEL[o.d]; this.reh = o.mode === 'reh'; if (this.reh) { this.rate = this.rate0 || .6; this.pass = 0; this.clean = 0; } this.TW = TOUCH ? 60 : 40; this.X0 = 240 - this.TW * 2; this.begin();
  },
  begin() {
    const o = this.o; for (const q of this.notes || []) if (q.v) q.v.stop(); const cut = o.from !== undefined; this.key = cut ? Sound.cut(o.k, o.from, o.to, this.reh ? this.rate : 1) : o.k; const S = Sound.SONGS[this.key]; this.S = S; this.bpm = S.bpm;
    this.notes = chart(this.key, o.d, laneMap(o.k), cut ? 1 : 0); this.px = clamp(6600 / this.bpm, 46, 92);
    Object.assign(this, { st: 'play', t: 0, paused: false, sel: 0, score: 0, combo: 0, max: 0, crowd: 55, en: 0, solo: -1, offs: [], cnt: { top: 0, early: 0, late: 0, miss: 0, stray: 0 }, jd: null, dn: [0, 0, 0, 0], fl: [-99, -99, -99, -99], heat: 0, str: 0, sn: 0, roar: 0, fire: 0, was: {}, tier: 1 });
    this.w = { parts: [], floats: [], rings: [], light: 0, shake: 0 }; this.end = S.bars.length * 4; this.sum = this.notes.reduce((a, n) => a + 1 + (n.hold ? .5 : 0), 0); Sound.layer(9); Sound.setDrunk(0); Sound.play(this.key, true);
  },
  mult() { return Math.min(4, 1 + Math.floor(this.combo / 10)) * (this.solo > 0 ? 2 : 1); },
  // Точность: все сыгранные ноты и хвосты против того, что было в партии; лишние удары немного портят
  acc(all) { let a = 0, m = 0; for (const n of this.notes) { if (n.st === 0 && !all) continue; m += 1 + (n.hold ? .5 : 0); if (n.st === 1) a += n.q + (n.hold ? .5 * n.tail : 0); } return m ? clamp(Math.round((a - this.cnt.stray * (this.o.d ? .2 : .1)) / m * 100), 0, 100) : 0; },
  // --- ввод ---
  lane(code, on, rep) { if (this.st !== 'play' || this.paused) return false; if (code === 'Space') { if (on && !rep) this.boost(); return true; } const l = LANE_KEYS[code]; if (l === undefined) return false; if (!rep) (on ? this.down(l) : this.up(l)); return true; },
  touch(x, y, id, on) {
    this.pt = this.pt || {}; if (!on) { if (this.pt[id] !== undefined) this.up(this.pt[id]); delete this.pt[id]; return true; } if (this.paused || this.st !== 'play') return false; if (y < 24 && x > 420) { this.pause(true); return true; }
    if (x < this.X0 - 6) { this.boost(); return true; } const l = clamp(Math.floor((x - this.X0) / this.TW), 0, 3); this.pt[id] = l; this.down(l); return true;
  },
  down(l) {
    const b = Sound.beat(), win = this.D.win * this.bpm / 60; this.dn[l] = 1; this.fl[l] = frame; let q = null; for (const n of this.notes) { if (n.b - b > win) break; if (n.st || n.p[l] !== undefined || (n.lane !== l && n.lane2 !== l) || Math.abs(n.b - b) > win) continue; if (!q || Math.abs(n.b - b) < Math.abs(q.b - b)) q = n; }
    this.str = 14; this.sn++; if (q) { q.p[l] = b; if (q.lane2 < 0 || (q.p[q.lane] !== undefined && q.p[q.lane2] !== undefined)) this.strike(q, q.lane2 < 0 ? b : (q.p[q.lane] + q.p[q.lane2]) / 2, b); return; }
    Sound.sfx.dead(); if (this.notes.some(n => !n.st && Math.abs(n.b - b) < win * 1.6)) { this.cnt.stray++; if (this.o.d) { this.combo = 0; this.crowd -= this.D.stray; this.say('Лишняя!', '#a8a4c0'); } }
  },
  up(l) { this.dn[l] = 0; const b = Sound.beat(); for (const n of this.notes) if (n.on && (n.lane === l || n.lane2 === l)) this.release(n, b); },
  release(n, b) { n.on = 0; if (n.v) n.v.stop(); n.v = null; n.tail = clamp((b - n.b) / (n.end - n.b), 0, 1); if (n.tail > .88) n.tail = 1; else if (n.tail < .7) this.say('Отпущено рано', '#c6b8e8'); },
  strike(n, at, b) {
    const D = this.D, ms = (at - n.b) * 60 / this.bpm, top = Math.abs(ms) <= D.top; n.st = 1; n.q = top ? 1 : .65; n.at = frame; this.offs.push(ms); this.cnt[top ? 'top' : ms < 0 ? 'early' : 'late']++; this.combo++; this.max = Math.max(this.max, this.combo); this.say(top ? 'Идеально!' : ms < 0 ? 'Рано' : 'Поздно', top ? '#ffd84a' : ms < 0 ? '#5fe0e8' : '#ff9ac8');
    this.score += (top ? 100 : 60) * (n.lane2 >= 0 ? 2 : 1) * this.mult(); this.crowd += D.hit * (top ? 1.25 : .8) * (this.solo > 0 ? 1.8 : 1); if (this.solo <= 0) { const was = this.en; this.en = Math.min(100, this.en + (top ? 1 : .5) * (n.lane2 >= 0 ? 1.6 : 1) * (this.combo > 20 ? 1.4 : 1) * this.gain()); if (was < 100 && this.en >= 100) { Sound.sfx.key(); float(this.w, 240, 96, TOUCH ? 'СОЛО: коснись слева' : 'СОЛО: жми ПРОБЕЛ', '#ffd84a', 110); } }
    const how = n.lane2 >= 0 ? 'two' : n.hold ? 'hold' : ''; if (how && (TOUR.seen[how] || 0) < 4) { TOUR.seen[how] = (TOUR.seen[how] || 0) + 1; TOUR.save(); }
    n.v = Sound.guitar(n.n, n.hold ? 0 : n.len, { chord: n.lane2 >= 0, boost: this.solo > 0 }); n.on = n.hold ? 1 : 0; for (const l of [n.lane, n.lane2]) if (l >= 0) burst(this.w, this.lx(l), 212, top ? 12 : 6, [LANE_COL[l], '#ffffff'], top ? 2.8 : 1.7); if (n.lane2 >= 0) this.w.shake = Math.max(this.w.shake, top ? 4 : 2);
    if ([25, 50, 100, 150].includes(this.combo)) { float(this.w, 240, 70, 'Серия ' + this.combo + '!', '#a8e85c', 80); Sound.sfx.cheer(.6); }
  },
  gain() { return 100 / clamp(this.notes.length * .34, 14, 62); }, // энергии хватает на два-три соло за песню
  say(s, col) { this.jd = { s, col, t: 0 }; },
  miss(n) { n.st = 2; this.cnt.miss++; if (this.combo > 14) { this.say('Серия сорвана', '#ff9a9a'); } else this.say('Мимо', '#ff6a6a'); this.combo = 0; this.crowd -= this.D.miss * (this.solo > 0 ? .4 : 1) * clamp(70 / this.notes.length + .45, .7, 1.6); },
  boost() { if (this.solo > 0 || this.en < 100 || this.st !== 'play') return; this.solo = 16; this.soloAt = Sound.beat(); this.crowd += 10; this.w.shake = 8; this.solos = (this.solos || 0) + 1; Sound.sfx.fire(); Sound.sfx.cheer(1); float(this.w, 240, 80, 'СОЛО! Очки ×2', '#ff6fa0', 100); },
  pause(on) { if (this.st !== 'play' || this.paused === on) return; if (on) for (const n of this.notes) if (n.on) this.release(n, Sound.beat()); this.paused = on; this.sel = 0; this.dn = [0, 0, 0, 0]; this.pt = {}; Sound.pause(on); },
  lx(l) { return this.X0 + this.TW * (l + .5); },
  // --- ход концерта ---
  update() {
    for (const [k, l] of [['l', 0], ['d', 1], ['up', 2], ['r', 3]]) { if (this.st === 'play' && !this.paused && !!held[k] !== !!this.was[k]) (held[k] ? this.down(l) : this.up(l)); this.was[k] = held[k]; } // геймпад и кнопки на экране
    if (this.paused) { const n = this.menu().length; if (hit.up || hit.d) { this.sel = (this.sel + (hit.d ? 1 : n - 1)) % n; Sound.sfx.menu(); } if (hit.esc) return this.pause(false); if (anyOk()) { hit.ok = hit.j = hit.x = 0; const s = this.sel; this.pause(false); if (s === 1) this.begin(); if (s === 2) this.quit(); } return; }
    this.t++; stepFx(this.w); if (this.jd) this.jd.t++; if (this.str) this.str--;
    if (this.st === 'fail') { this.crowd = Math.max(0, this.crowd); if (this.t > 110) this.finish(true); return; } if (this.st === 'end') return this.result();
    if (hit.esc) return this.pause(true); if (hit.j || hit.x || hit.ok) this.boost();
    const b = Sound.beat(), win = this.D.win * this.bpm / 60; for (const n of this.notes) { if (n.b - b > win) break; if (!n.st && b - n.b > win) this.miss(n); if (n.on) { this.score += this.mult(); if (frame % 6 === 0) this.w.parts.push({ x: this.lx(n.lane) + (Math.random() - .5) * 16, y: 210, vx: (Math.random() - .5), vy: -1.4, g: 0, c: LANE_COL[n.lane], t: 0, life: 18, s: 2 }); if (b >= n.end) this.release(n, n.end); } }
    if (this.solo > 0) { this.solo = 16 - (b - this.soloAt); this.en = Math.max(0, this.solo / 16 * 100); if (this.solo <= 0) { this.en = 0; this.say('Соло отыграно', '#ffd84a'); } }
    this.crowd = clamp(this.crowd, this.reh || this.o.mode === 'busk' || this.o.mode === 'mini' ? 12 : this.D.floor, 100); this.heat = lerp(this.heat, this.crowd / 100, .04); const tier = this.crowd > 78 ? 2 : this.crowd > 34 ? 1 : 0; if (tier !== this.tier) { if (tier > this.tier) { Sound.sfx.cheer(tier / 2); if (tier === 2) float(this.w, 240, 54, 'ЗАЛ РЕВЁТ!', '#ffd84a', 90); } else if (tier === 0) { Sound.sfx.boo(); float(this.w, 240, 54, 'Публика расходится...', '#ff9a9a', 100); } this.tier = tier; } if (tier === 2 && frame % 300 === 0) Sound.sfx.cheer(.5);
    if (this.o.mode === 'mini') Sound.layer(this.combo >= 25 ? 9 : this.combo >= 10 ? 2 : 1); if (this.crowd <= 0 && !this.reh) { this.st = 'fail'; this.t = 0; this.at = b / this.end; for (const n of this.notes) if (n.on) this.release(n, b); Sound.sfx.tape(); Sound.sfx.boo(); Sound.play('g_off', true); return; }
    if (this.reh ? b > this.end + .2 : b > this.end + 1.5) this.finish(false);
  },
  finish(fail) {
    const acc = this.acc(true), o = this.o, res = { acc, fail, score: this.score, max: this.max, cnt: this.cnt, stars: fail ? 0 : GOALS.filter(q => acc >= q).length, part: fail ? Math.round(this.at * 100) : 100, all: this.notes.length }; Sound.layer(9); for (const n of this.notes) if (n.on) this.release(n, Sound.beat());
    if (this.reh) { // чисто сыграл — следующий круг быстрее
      this.pass++; const up = acc >= 80, r = this.rate; this.last = acc; if (up && r >= 1) { this.clean++; } this.rate = up ? Math.min(1, +(r + .2).toFixed(2)) : acc < 45 ? Math.max(.5, +(r - .1).toFixed(2)) : r; const msg = up && r >= 1 ? 'Готово! Можно на сцену' : up ? 'Чисто! Теперь быстрее' : acc < 45 ? 'Помедленнее...' : 'Ещё круг'; this.begin(); float(this.w, 240, 70, msg, up ? '#a8e85c' : '#ffd84a', 120); if (up) Sound.sfx.item(); return;
    }
    if (o.mode === 'mini' || o.mode === 'busk') return o.done(res); this.res = this.report(res); this.st = 'end'; this.t = 0; this.sel = 0; o.done && o.done(this.res); Sound.play('title'); if (fail) Sound.sfx.bad(); else { Sound.sfx.win(); Sound.sfx.cheer(1); }
  },
  // Итоги: где чаще всего ошибался и в какую сторону торопился
  report(r) {
    const secs = this.S.secs || [{ n: 'Песня', from: 0, to: this.S.bars.length }], val = ns => { let a = 0, m = 0; for (const n of ns) { m += 1 + (n.hold ? .5 : 0); if (n.st === 1) a += n.q + (n.hold ? .5 * n.tail : 0); } return m ? a / m : 1; };
    r.secs = secs.map(s => { const ns = this.notes.filter(n => n.bar >= s.from && n.bar < s.to); return { ...s, v: val(ns), played: ns.some(n => n.st) }; }); let worst = null; for (const s of secs) for (let f = s.from; f < s.to; f += 4) { const ns = this.notes.filter(n => n.bar >= f && n.bar < Math.min(s.to, f + 4) && n.st), v = val(ns); if (ns.length > 2 && (!worst || v < worst.v)) worst = { n: s.n, from: f, to: Math.min(s.to, f + 4), a: f - s.from + 1, z: Math.min(s.to, f + 4) - s.from, v, no: secs.filter(q => q.n === s.n && q.from <= s.from).length, many: secs.filter(q => q.n === s.n).length > 1 }; }
    r.worst = worst && worst.v < .97 ? worst : null; const o = [...this.offs].sort((a, b) => a - b); r.bias = o.length > 9 ? Math.round(o[o.length >> 1] * 1000) : 0; return r;
  },
  buttons() { const L = ['Дальше', 'Сыграть сначала']; if (this.res.worst) L.push('Разучить это место'); if (Math.abs(this.res.bias) >= 35) L.push('Настроить звук'); return L; },
  result() {
    const L = this.buttons(); if (this.t < 40) return; if (hit.up || hit.d) { this.sel = (this.sel + (hit.d ? 1 : L.length - 1)) % L.length; Sound.sfx.menu(); } if (hit.esc) return this.quit(); if (!anyOk()) return; Sound.sfx.fire(); const s = L[this.sel], o = this.o, w = this.res.worst;
    if (s === 'Дальше') this.quit(); else if (s === 'Сыграть сначала') this.begin(); else if (s === 'Настроить звук') goto(Lag, { enter: () => { scene = Club; Club.enter(); } }); else { this.rate0 = .6; Gig.open({ ...o, mode: 'reh', from: w.from, to: w.to, place: w }); }
  },
  menu() { return ['Дальше', this.reh ? 'Круг сначала' : 'Сыграть сначала', this.o.mode === 'busk' ? 'Вернуться в поход' : this.o.mode === 'mini' ? 'На карту' : 'К песням']; },
  quit() { for (const n of this.notes) if (n.v) n.v.stop(); Sound.layer(9); this.rate0 = 0; this.o.leave(this.res); },
  tap(x, y) { if (this.paused) { const i = Math.floor((y - 117) / 20); if (i >= 0 && i < 3) { this.sel = i; hit.ok = 1; } } else if (this.st === 'end') { const i = Math.floor((y - 178) / 15); if (x > 250 && i >= 0 && i < this.buttons().length) { this.sel = i; hit.ok = 1; } } },
  // --- картинка ---
  draw() {
    if (this.st === 'end') return this.drawEnd(); const b = Sound.beat(), w = this.w, S = this.solo > 0, X0 = this.X0, TW = this.TW, W = TW * 4, Y = 212, h = this.heat, z = { x: 0, y: 0 }, sh = () => Math.round((Math.random() - .5) * w.shake * .5);
    c.save(); if (w.shake) c.translate(sh(), sh()); drawStage(this.o.venue, this.o.back, b, h);
    for (let i = 0; i < (S ? 6 : 4); i++) { const x = S ? 30 + i * 84 : [40, 130, 350, 440][i], on = (Math.floor(b) + i) % 2, a = Math.sin(b * (S ? 1.6 : .8) + i) * 60; c.globalAlpha = (.07 + h * .2 + (S ? .12 : 0)) * (on ? 1 : .45); c.fillStyle = S ? ['#ffd84a', '#ff6fa0', '#ffffff'][i % 3] : LANE_COL[(i + Math.floor(b / 4)) & 3]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + a - 40, 200); c.lineTo(x + a + 40, 200); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = INK; c.fillRect(0, 196, VW, 74); c.fillStyle = S ? '#a8486c' : '#5a3a6c'; c.fillRect(0, 198, VW, 8); const amp = ART.amp[b % 1 < .3 ? 1 : 0]; img(c, amp, 22, 198); img(c, amp, 458, 198); if (S) for (const x of [14, 52, 100, 380, 428, 466]) this.flame(x, 198, b);
    drawHeroAt(c, 'b', this.str ? 12 + this.sn % 4 : S ? 12 + Math.floor(b * 2) % 4 : 12, TOUCH ? 72 : 88, 199, false, shortsK()); [['goat', 378], ['ezh', 408], ['bat', 434]].forEach(([k, x], i) => img(c, danceOf(k, this.crowd < 20 ? 0 : b * 2), x, 198 - (this.crowd < 20 ? 0 : hopY(b, i * .3)) - (k === 'bat' ? 20 : 0), true));
    this.audience(b, h);
    // гриф
    c.fillStyle = S ? 'rgba(60,14,40,.84)' : 'rgba(12,10,16,.82)'; c.fillRect(X0 - 2, 0, W + 4, 234); c.fillStyle = S ? '#ffd84a' : '#5a5470'; c.fillRect(X0 - 3, 0, 1, 234); c.fillRect(X0 + W + 2, 0, 1, 234);
    for (let k = Math.ceil(b); k < b + 5; k++) { c.fillStyle = k % 4 ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.28)'; c.fillRect(X0, Math.round(Y - (k - b) * this.px), W, 1); }
    for (let i = 0; i < 4; i++) { const x = this.lx(i), f = frame - this.fl[i], on = this.dn[i]; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x - 1, 0, 2, Y); if (on || f < 8) { c.globalAlpha = on ? .2 : .26 - f * .03; c.fillStyle = LANE_COL[i]; c.fillRect(x - TW / 2 + 1, 0, TW - 2, Y); c.globalAlpha = 1; } arrowBox(x, Y + (on ? 2 : 0), i, { ghost: 1, ch: TOUCH ? LANE_CH : KEY_CH }); }
    for (const n of this.notes) this.drawNote(n, b, Y);
    const sec = this.S.secs && this.S.secs.find(s => b / 4 >= s.from - 1 && b / 4 < s.from), rest = this.notes.find(n => n.st === 0); if (sec && !this.reh) text(c, sec.n, 240, 40, sec.n === 'Соло' ? '#ff6fa0' : '#ffffff', { align: 'center', line: INK });
    if (rest && rest === this.notes[0] && rest.b - b > .5) text(c, rest.b - b > 4.4 ? 'Приготовься...' : String(Math.ceil(rest.b - b - .4)), 240, 96, '#ffd84a', { align: 'center', line: INK, scale: rest.b - b > 4.4 ? 1 : 3 });
    if (this.jd && this.jd.t < 34) { const y = 176 - Math.min(8, this.jd.t); c.globalAlpha = this.jd.t > 24 ? (34 - this.jd.t) / 10 : 1; text(c, this.jd.s, 240, y, this.jd.col, { align: 'center', line: INK }); c.globalAlpha = 1; }
    drawFx(w, z); drawFloats(w, z); this.hud(b, S); c.restore();
    if (this.st === 'fail') { c.fillStyle = 'rgba(12,10,16,' + Math.min(.7, this.t / 90) + ')'; c.fillRect(0, 0, VW, VH); text(c, 'КОНЦЕРТ СОРВАН', 240, 110, '#ff6a6a', { align: 'center', scale: 2, line: INK }); }
    if (this.paused) { c.fillStyle = 'rgba(12,10,16,.86)'; c.fillRect(0, 0, VW, VH); text(c, 'Перекур', 240, 48, '#ffd84a', { align: 'center', scale: 3 }); text(c, this.o.title, 240, 88, '#ff9ac0', { align: 'center' }); this.menu().forEach((s, i) => text(c, (i === this.sel ? '→ ' : '') + tr(s), 240, 122 + i * 20, i === this.sel ? '#ffffff' : '#a8a4c0', { align: 'center' })); }
  },
  drawNote(n, b, Y) {
    const y = Y - (n.b - b) * this.px, ye = Y - (n.end - b) * this.px; if (ye > 240 || y < -14 && ye < -14) return; const dim = n.st === 2 || (n.st === 1 && !n.on); if (n.st === 1 && !n.on && (!n.hold || n.tail >= 1)) return; const two = n.lane2 >= 0, L = two ? [n.lane, n.lane2] : [n.lane];
    if (n.hold) for (const l of L) { const x = this.lx(l), y0 = Math.round(Math.max(-2, ye)), y1 = Math.round(n.on ? Y : Math.min(y, 234)); if (y1 <= y0) continue; c.fillStyle = INK; c.fillRect(x - 6, y0, 12, y1 - y0); c.fillStyle = dim ? '#4a4468' : LANE_COL[l]; c.globalAlpha = n.on ? .75 + Math.sin(frame / 3) * .25 : .75; c.fillRect(x - 4, y0 + 1, 8, y1 - y0 - 1); c.globalAlpha = 1; if (!dim) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x - 4, y0 + 1, 2, y1 - y0 - 1); } }
    if (n.on || n.st === 1 || y > 236) return; if (two) { const a = this.lx(Math.min(...L)), z = this.lx(Math.max(...L)); c.fillStyle = INK; c.fillRect(a, Math.round(y) - 3, z - a, 6); c.fillStyle = dim ? '#6a6480' : '#ffffff'; c.fillRect(a, Math.round(y) - 2, z - a, 4); }
    const how = two ? 'two' : n.hold ? 'hold' : ''; if (how && !dim && y > 30 && (TOUR.seen[how] || 0) < 4) text(c, two ? 'Вместе!' : 'Держи!', two ? (this.lx(L[0]) + this.lx(L[1])) / 2 : this.lx(n.lane), y + 13, '#ffffff', { align: 'center', line: INK });
    for (const l of L) arrowBox(this.lx(l), y, l, { dim: dim || n.p[l] !== undefined, ch: TOUCH ? LANE_CH : KEY_CH });
  },
  flame(x, y, b) { for (let i = 0; i < 9; i++) { const k = (frame / 14 + i / 9 + x * .13) % 1, s = Math.round((1 - k) * 9), hh = 46 + (b % 1 < .3 ? 16 : 0); c.fillStyle = k < .3 ? '#fff4a8' : k < .6 ? '#ffb830' : '#f4602a'; c.fillRect(Math.round(x + Math.sin(k * 9 + i) * 4 - s / 2), Math.round(y - k * hh - s / 2), s, s); } },
  audience(b, h) {
    const V = VENUE[this.o.venue], N = V ? V.crowd : 14, K = ['goat', 'babka', 'dush', 'ezh', 'sloth', 'muh']; this.aw = this.aw || []; for (let r = N > 17 ? 1 : 0; r >= 0; r--) for (let i = r * 17; i < Math.min(N, r * 17 + 17); i++) { // уходят с дальних мест: чем ниже настроение, тем больше пустых
      const here = rnd(i * 7 + 1) < .22 + h * 1.15 || this.crowd > 70, a = this.aw[i] = clamp((this.aw[i] ?? 1) + (here ? .02 : -.02), 0, 1); if (a <= 0) continue; const n = Math.min(17, N - r * 17), x0 = 240 + (i % 17 - (n - 1) / 2) * (n > 12 ? 29 : 36), side = x0 < 240 ? -1 : 1, up = h > .3 ? Math.round(hopY(b, rnd(i)) * (.3 + h * 2)) : 0; img(c, danceOf(K[(i * 5 + r) % 6], h > .25 ? b + i : 0), x0 + side * (1 - a) * 260 + (r ? 14 : 0), 286 - r * 16 - up, a < 1 ? side > 0 : i & 1);
    }
    if (h > .75 && frame % 8 === 0) this.w.parts.push({ x: Math.random() * VW, y: 262, vx: (Math.random() - .5) * .8, vy: -1.6 - Math.random(), g: 0, note: 1, c: LANE_COL[frame / 8 & 3], t: 0, life: 50 });
  },
  hud(b, S) {
    const X0 = this.X0, X1 = X0 + this.TW * 4, bar = (x, v, col, lab, blink) => { c.fillStyle = INK; c.fillRect(x, 66, 10, 126); c.fillStyle = '#3a3450'; c.fillRect(x + 1, 67, 8, 124); const q = Math.round(124 * clamp(v, 0, 1)); c.fillStyle = blink && frame & 8 ? '#ffffff' : col; c.fillRect(x + 1, 191 - q, 8, q); text(c, lab, x + 5, 54, '#ffffff', { align: 'center', line: INK }); };
    c.fillStyle = INK; c.fillRect(0, 0, VW, 3); c.fillStyle = '#ffd84a'; c.fillRect(0, 0, Math.round(VW * clamp(b / this.end, 0, 1)), 2); if (this.S.secs && !this.reh) for (const s of this.S.secs) { c.fillStyle = '#ffffff'; c.fillRect(Math.round(VW * s.from * 4 / this.end), 0, 1, 3); }
    if (this.reh) { text(c, 'Репетиция', 8, 9, '#5fe0e8', { line: INK }); text(c, 'Темп: ' + Math.round(this.rate * 100) + '%', 8, 22, '#ffffff', { line: INK }); if (this.pass) text(c, 'Прошлый круг: ' + this.last + '%', 8, 35, this.last >= 80 ? '#a8e85c' : '#ffd84a', { line: INK }); text(c, keys('ESC хватит'), 472, 9, '#ffe9b8', { align: 'right', line: INK }); return; }
    text(c, String(this.score), 8, 9, '#ffffff', { line: INK, scale: 2 }); const m = this.mult(); if (m > 1) text(c, '×' + m, 8, 30, S ? '#ff6fa0' : '#ffd84a', { line: INK, scale: 2 }); if (this.combo > 4) text(c, 'Серия ' + this.combo, 8, 50, '#a8e85c', { line: INK });
    const a = this.acc(false); text(c, a + '%', TOUCH ? 412 : 472, 9, '#ffd84a', { align: 'right', line: INK }); if (TOUCH) text(c, 'II', 448, 8, '#ffffff', { line: INK, scale: 1 }); for (let i = 0; i < 3; i++) text(c, '★', 440 + i * 12, 22, a >= GOALS[i] ? '#ffd84a' : '#5a5470', { line: INK });
    bar(X0 - 16, this.en / 100, S ? '#ff6fa0' : this.en >= 100 ? '#ffd84a' : '#5fe0e8', '♪', this.en >= 100 && !S); bar(X1 + 6, this.crowd / 100, this.crowd > 78 ? '#a8e85c' : this.crowd > 34 ? '#ffd84a' : '#ff5f5f', '♥', this.crowd < 20 && this.o.d > 0);
  },
  drawEnd() {
    const r = this.res, t = this.t, o = this.o; drawStage(o.venue, o.back, Sound.beat(), .4); c.fillStyle = 'rgba(12,10,16,.45)'; c.fillRect(0, 0, VW, VH); c.fillStyle = INK; c.fillRect(20, 12, 440, 248); c.fillStyle = '#fff4dc'; c.fillRect(22, 14, 436, 244); c.fillStyle = r.fail ? '#7a4a5c' : '#e8417a'; c.fillRect(22, 14, 436, 26); text(c, o.title, 240, 23, '#ffffff', { align: 'center' });
    if (r.fail) { text(c, 'Концерт сорван', 240, 52, '#d0386a', { align: 'center', scale: 2 }); text(c, 'Сыграно: ' + r.part + '%. Публика ещё вернётся!', 240, 76, '#4a2c1c', { align: 'center' }); } else { for (let i = 0; i < 3; i++) { const on = i < r.stars && t > 10 + i * 12; text(c, '★', 190 + i * 50, 46 - (on ? Math.max(0, 8 - (t - 10 - i * 12)) : 0), on ? '#ffd84a' : '#c8b8a4', { scale: 4, line: INK, align: 'center' }); } }
    const L = [['Очки', r.score], ['Точность', r.acc + '%'], ['Лучшая серия', r.max]], R = [['Идеально', r.cnt.top, '#a86a1c'], ['Рано', r.cnt.early, '#1c7a90'], ['Поздно', r.cnt.late, '#b03a78'], ['Мимо', r.cnt.miss, '#c03a3a']]; L.forEach(([a, q], i) => { text(c, a, 34, 92 + i * 13, '#4a2c1c'); text(c, String(q), 232, 92 + i * 13, '#d0386a', { align: 'right' }); }); R.forEach(([a, q, col], i) => { text(c, a, 260, 88 + i * 12, col); text(c, String(q), 446, 88 + i * 12, col, { align: 'right' }); });
    if (r.best) text(c, 'Новый рекорд!', 34, 131, '#2f7a46'); const n = r.secs.length, wd = 412 / n; r.secs.forEach((s, i) => { const x = 34 + i * wd, hh = Math.round(24 * s.v), bad = r.worst && r.worst.from >= s.from && r.worst.from < s.to; c.fillStyle = '#e4d4b8'; c.fillRect(Math.round(x), 142, Math.round(wd) - 3, 24); if (s.played) { c.fillStyle = s.v > .9 ? '#5aa84a' : s.v > .7 ? '#e0a83a' : '#d8504a'; c.fillRect(Math.round(x), 166 - hh, Math.round(wd) - 3, hh); } if (bad) { c.strokeStyle = '#4a2c1c'; c.strokeRect(Math.round(x) - .5, 141.5, Math.round(wd) - 2, 25); } text(c, tr(s.n).slice(0, 1), x + wd / 2 - 1, 151, '#4a2c1c', { align: 'center' }); });
    const w = r.worst; if (w) { const s = tr('Чаще всего мимо: ') + tr(w.n) + (w.many ? ' ' + w.no : '') + ', ' + tr('такты ') + w.a + '-' + w.z; wrap(s, 25).forEach((l, i) => text(c, l, 34, 178 + i * 11, '#4a2c1c')); } else if (!r.fail) text(c, 'Ни одного слабого места!', 34, 178, '#2f7a46');
    if (Math.abs(r.bias) >= 35) wrap(tr(r.bias < 0 ? 'Торопишься на ' : 'Опаздываешь на ') + Math.abs(r.bias) + tr(' мс'), 25).forEach((l, i) => text(c, l, 34, 216 + i * 11, '#b03a78')); this.buttons().forEach((s, i) => { const y = 180 + i * 15, on = i === this.sel; if (on) { c.fillStyle = '#e8417a'; c.fillRect(256, y - 3, 194, 14); } text(c, s, 262, y, on ? '#ffffff' : '#4a2c1c'); }); if (frame & 16) text(c, keys('ENTER выбрать'), 262, 246, '#2f7a46');
    if (r.news && t > 60) text(c, r.news, 34, 246, '#a86a1c');
  },
};
Sound.add('g_off', { bpm: 60, style: 'none', drums: ['................'], ch: 'Am', mel: ['r.16'] });

// Настройка задержки: стучи в такт, игра запомнит, насколько звук опаздывает (Bluetooth-наушники, телевизор)
Sound.add('g_tick', { bpm: 100, style: 'none', drums: ['K...h...S...h...'], ch: 'Am', mel: ['A5.4 E5.4 E5.4 E5.4'] });
const Lag = {
  enter(back) { this.back = back; this.was = Sound.lag; this.hits = []; this.t = 0; this.done = 0; Sound.layer(9); Sound.setDrunk(0); Sound.play('g_tick', true); },
  lane(code, on, rep) { if (code === 'Space' || (LANE_KEYS[code] !== undefined && !code.startsWith('Arrow'))) { if (on && !rep) this.beat(); return true; } return false; },
  touch(x, y, id, on) { if (on && y < 200) { this.beat(); return true; } return false; }, tap(x, y) { if (x < 120) this.move(-1); else if (x > 360) this.move(1); else hit.ok = 1; },
  // d — опоздание удара в секундах относительно того, что игра считает долей сейчас
  beat() { const b = Sound.beat(), d = (b - Math.round(b)) * 60 / 100; this.fl = frame; this.hits.push(Sound.lag + d); if (this.hits.length > 16) this.hits.shift(); this.d = d; if (this.hits.length >= 8) { const s = [...this.hits].slice(-12).sort((a, b) => a - b), m = s[s.length >> 1], sp = s[Math.floor(s.length * .8)] - s[Math.floor(s.length * .2)]; if (sp < .11) { Sound.lag = clamp(Math.round(m * 100) / 100, -.15, .5); this.done = 1; } } },
  move(i) { Sound.lag = clamp(Math.round((Sound.lag + i * .01) * 100) / 100, -.15, .5); this.hits = []; Sound.sfx.menu(); },
  update() { this.t++; if (hit.l) this.move(-1); if (hit.r) this.move(1); if (hit.j || hit.x) this.beat(); if (hit.esc) { Sound.lag = this.was; return goto(this.back); } if (hit.ok && this.t > 15) { TOUR.lag = Sound.lag; TOUR.save(); Sound.sfx.item(); goto(this.back); } },
  draw() {
    const b = Sound.beat(), f = b % 1; drawStage(0, null, b, .4); c.fillStyle = 'rgba(12,10,16,.7)'; c.fillRect(0, 0, VW, VH); text(c, 'Настройка звука', 240, 18, '#ffd84a', { align: 'center', scale: 2, line: INK }); wrap(TOUCH ? 'Коснись экрана на каждый удар барабана, раз десять. Слушай, а не смотри' : 'Жми ПРОБЕЛ на каждый удар барабана, раз десять. Слушай, а не смотри', 50).forEach((l, i) => text(c, l, 240, 46 + i * 12, '#ffffff', { align: 'center' }));
    const hot = frame - (this.fl ?? -99) < 6; c.fillStyle = hot ? '#ffd84a' : f < .15 ? '#e8417a' : '#4a3a78'; c.fillRect(222, 82, 36, 36); text(c, '♪', 240, 92, '#ffffff', { align: 'center', scale: 2 }); c.fillStyle = '#5a5470'; c.fillRect(120, 144, 240, 2); c.fillStyle = '#ffffff'; c.fillRect(239, 136, 2, 18); for (const q of this.hits) { c.fillStyle = '#5fe0e8'; c.fillRect(Math.round(240 + clamp((q - Sound.lag) * 400, -118, 118)) - 1, 140, 3, 10); }
    text(c, 'Задержка: ' + Math.round(Sound.lag * 1000) + tr(' мс'), 240, 164, this.done ? '#a8e85c' : '#ffffff', { align: 'center' }); text(c, this.done ? 'Готово! Можно сохранять' : 'Ударов: ' + Math.min(8, this.hits.length) + '/8', 240, 178, this.done ? '#a8e85c' : '#c6b8e8', { align: 'center' });
    if (TOUCH) { text(c, '- 10', 60, 222, '#ffffff', { align: 'center', scale: 2, line: INK }); text(c, '+ 10', 420, 222, '#ffffff', { align: 'center', scale: 2, line: INK }); text(c, 'Сохранить', 240, 226, '#a8e85c', { align: 'center', line: INK }); } else text(c, '← → вручную   ENTER сохранить   ESC отмена', 240, 226, '#ffe9b8', { align: 'center' }); text(c, 'Если всё и так в такт, ничего не меняй', 240, 246, '#8a84a8', { align: 'center' });
  },
};
