// Общий каркас мини-игр: карточка с правилами → игра → итог со звёздами и наградой.
// Mini2[id] = { name, rules: [2–4 короткие строки, {a} {b} подставят клавиши], music, bg(цвет карточки),
//   start(level, opts), step(), draw(), [touch(x,y,id,phase)], [key(code, repeat)], over: null | { stars 0..3, reward: { rub, charge: { flasks, helpers, weapon, startStock } }, note } }
// level 1..3 — сложность при повторных заходах; opts.stock — запас от боя (50/75/100/150), opts.friends — id побеждённых боссов.
const Mini2 = {};
const MiniScene = {
  id: 'mini', pausable: true, music() { return Mini2[this.mid].music; }, get help() { return this.st === 'card' ? '' : Mini2[this.mid].rules[0]; },
  enter(mid, level = 1, opts = {}) { this.mid = mid; this.lv = level; this.opts = opts; this.st = 'card'; this.t = 0; this.m = Mini2[mid]; this.m.over = null; seed(opts.seed || 100 + level * 7 + mid.length); MiniDemo.open(mid); },
  begin() { this.st = 'play'; this.t = 0; this.m.over = null; this.m.start(this.lv, this.opts); Sound.play(this.m.music, true); },
  restart() { goto(MiniScene, this.mid, this.lv, this.opts); }, quit() { const f = this.opts.onEnd; if (f && this.st === 'end' && this.res) { f({ ...this.res, toMap: true }); return; } if (f) f({ quit: true, stars: 0, reward: {} }); },
  update() { this.t++; if (this.st === 'card') { MiniDemo.step(); if (this.t > 12 && anyOk()) { for (const k in hit) hit[k] = 0; this.begin(); } } else if (this.st === 'play') { this.m.step(); if (this.m.over) { this.st = 'end'; this.t = 0; releaseAll(); this.res = this.m.over; if (this.opts.tune) this.res.reward = this.opts.tune(this.res.reward || {}); { const q = (this.res.reward || {}).charge; if (q && q.helpers && !(this.opts.friends || []).length) { delete q.helpers; q.flasks = (q.flasks || 0) + 1; } } // звать ещё некого: вместо подмоги фляжка
      if (this.opts.onResult) this.opts.onResult(this.res); /* награда записана сразу, даже если вкладку закроют на итоге */ Sound.sfx[this.res.stars ? 'win' : 'boo'](); } } else if (this.t > 50 && anyOk()) { const f = this.opts.onEnd; if (f && !fadeTo) f(this.res); } },
  touch(x, y, id, ph) { if (this.st !== 'play') { if (ph === 'down') hit.ok = 1; return true; } if (this.m.touch) { this.m.touch(x, y, id, ph); return true; } if (ph === 'down') hit.a = 1; return true; },
  key(code, rep) { return this.st === 'play' && this.m.key ? this.m.key(code, rep) : false; },
  draw() {
    const m = this.m; if (this.st === 'card') { MiniDemo.draw(this); return; }
    m.draw(); if (this.st === 'end') { const k = Math.min(1, this.t / 14), r = this.res, y = Math.round(270 - k * 214); drawShade(.5 * k); panel(90, y, 300, 158); text(c, r.title || (r.stars ? 'ГОТОВО!' : 'НЕ ВЫШЛО'), 240, y + 12, r.stars ? '#d0386a' : '#7a5a6a', { align: 'center', scale: 2 }); for (let i = 0; i < 3; i++) text(c, '★', 192 + i * 34, y + 36, this.t > 20 + i * 12 && i < r.stars ? '#ffb02a' : '#d8c8b0', { scale: 3, shadow: '#8a6a4a' }); rewardLines(this.opts.view ? this.opts.view(r.reward || {}) : r.reward).forEach((s, i) => text(c, s, 240, y + 72 + i * 13, '#2a1c30', { align: 'center' })); if (r.note) wrap(r.note, 34).slice(0, 2).forEach((l, i) => text(c, l, 240, y + 118 + i * 11, '#8a4a6a', { align: 'center' })); if (this.t > 50 && this.t & 16) text(c, hintKeys('{ok}: дальше'), 240, y + 143, '#8a6a4a', { align: 'center' }); }
  },
  state() { return { mini: this.mid, st: this.st, over: this.m && this.m.over }; },
};
const WEAPON_N = { mop: 'швабра', siphon: 'сифон', bottle: 'бутылка', crate: 'ящик' };
function rewardLines(w = {}) { const o = [], q = w.charge || {}; if (w.rub) o.push('Рубли: +' + w.rub); if (q.flasks) o.push('В бой: фляжки +' + q.flasks); if (q.helpers) o.push('В бой: подмога +' + q.helpers); if (q.weapon) o.push('На бой: ' + tr(WEAPON_N[q.weapon] || q.weapon)); return o; }
addTR(`Награда: рубли, 2★ подмога в бой, 3★ ещё и оружие|Reward: roubles, 2★ a helper, 3★ a weapon too|Premio: rublos, 2★ ayudante, 3★ también arma
Награда: рубли и фляжки в следующий бой|Reward: roubles and flasks for the next fight|Premio: rublos y petacas para el combate
Награда: рубли|Reward: roubles|Premio: rublos
ПЕРЕДЕЛ РАЙОНА|TURF WAR|GUERRA DE BARRIOS
12 ходов. Собери больше бутылок, чем соперник|12 turns. Hold more bottles than your rival|12 turnos. Ten más botellas que el rival
Уровень |Level |Nivel 
{ok}: начать|{ok}: start|{ok}: empezar
{ok}: дальше|{ok}: next|{ok}: seguir
ГОТОВО!|DONE!|¡LISTO!
НЕ ВЫШЛО|NO LUCK|NO SALIÓ
Рубли: +|Roubles: +|Rublos: +
В бой: фляжки +|For the fight: flasks +|Al combate: petacas +
В бой: подмога +|For the fight: helpers +|Al combate: ayudantes +
На бой: |For the fight: |Al combate: 
В ночную смену: запас +|For the night shift: stock +|Al turno de noche: reserva +
швабра|mop|fregona
сифон|siphon|sifón
бутылка|bottle|botella
ящик|crate|caja`);
