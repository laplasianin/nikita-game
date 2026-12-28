// Игра: ввод, герой, сцены, рендер.
const VW = 480, VH = 270, cv = document.getElementById('game'), sc = cv.getContext('2d'), buf = mkCanvas(VW, VH), c = buf.getContext('2d'), dark = mkCanvas(VW, VH), dc = dark.getContext('2d'), tmp = mkCanvas(VW, VH), tc = tmp.getContext('2d');
cv.width = VW; cv.height = VH; sc.imageSmoothingEnabled = c.imageSmoothingEnabled = false;
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'up', KeyW: 'up', Space: 'j', KeyZ: 'j', KeyX: 'x', KeyJ: 'x', KeyC: 'c', KeyK: 'c', Enter: 'ok', Escape: 'esc', KeyP: 'esc', KeyM: 'm', ShiftLeft: 'h', ShiftRight: 'h', KeyV: 'h', KeyL: 'h' };
const held = {}, hit = {}, padWas = {};
function press(k) { if (!held[k]) hit[k] = 1; held[k] = 1; Sound.init(); }
const release = k => { held[k] = 0; };
addEventListener('keydown', e => { const k = KEYS[e.code]; if (e.ctrlKey || e.metaKey || e.altKey) return; if (scene && scene.lane && !fadeTo && scene.lane(e.code, 1, e.repeat)) { e.preventDefault(); return Sound.init(); } // на концерте клавиши дорожек важнее обычных: P — нота, а не пауза
  if (!k) { if (scene === Title && !Title.woke && e.key.length === 1) { Title.woke = true; Sound.init(); } return; } e.preventDefault(); if (!e.repeat) press(k); });
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) release(k); if (scene && scene.lane) scene.lane(e.code, 0); });
addEventListener('blur', () => { for (const k in held) held[k] = 0; if (scene === Mini || scene === Gig) scene.pause(true); if (scene === Play && !Play.paused && !Play.shop && !Play.done && !G.cut && !G.w.gift && !fadeTo) Play.pause(true); });
document.addEventListener('visibilitychange', () => Sound.pause(document.hidden || (scene === Play && !!Play.paused) || ((scene === Mini || scene === Gig) && scene.paused)));
for (const n of ['pointerup', 'touchend']) addEventListener(n, () => Sound.init()); // iOS разрешает звук только на отпускании
const TOUCH = matchMedia('(pointer:coarse)').matches, TAP = { ru: 'ТАП: ', en: 'TAP: ', es: 'TOCA: ' };
const keys = src => { const s = tr(src); return TOUCH ? s.replace(/ПРОБЕЛ|SPACE|ESPACIO/, '[↑]').replace(/\[X\]/g, '[♪]').replace('[Shift]', '[»]').replace('[Esc]', '[II]').replace(/^X /, '♪ ').replace(/ENTER (в меню|menu|menú)/, '[II] $1').replace('ENTER ', TAP[lang]).replace('ESC ', '[II] ') : s.replace('[Esc]', 'ESC'); };
for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(k); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => release(k)); }
cv.addEventListener('pointerdown', e => { // тап по пункту меню выбирает его, в катсцене листает реплики
  Sound.init(); if (!scene) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * VW, y = (e.clientY - b.top) / b.height * VH;
  if (scene.touch && !fadeTo && scene.touch(x, y, e.pointerId, 1)) return;
  if (scene === Title && y < 22 && x > 350) { setLang(LANGS[clamp(Math.floor((x - 354) / 40), 0, 2)]); Title.woke = true; Sound.sfx.menu(); } else if (scene === Title && !Title.woke) Title.woke = true; else if (scene === Title) { const i = Title.at(x, y); if (i >= 0) { Title.sel = i; hit.ok = 1; } }
  else if (scene.tap) scene.tap(x, y); else if (scene === Party) hit.x = 1; else hit.ok = 1;
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (scene && scene.touch) scene.touch(0, 0, e.pointerId, 0); });
function pad() { const g = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean); if (!g) return; const b = i => g.buttons[i] && g.buttons[i].pressed; const m = { l: b(14) || g.axes[0] < -.4, r: b(15) || g.axes[0] > .4, up: b(12), d: b(13) || g.axes[1] > .6, j: b(0), x: b(2) || b(1), c: b(3), h: b(5) || b(7), esc: b(9) }; for (const k in m) { if (m[k] && !padWas[k]) press(k); if (!m[k] && padWas[k]) release(k); padWas[k] = m[k]; } }

const SAVE = 'nikita-tishe-gory-2', fresh0 = () => ({ v: 2, done: {}, sloths: {}, guests: {}, times: {}, meat: {}, picks: 0, ab: {}, buy: {}, hat: 'none', hats: { none: 1 }, falls: 0, at: 'm1', end: 0, seen: {}, mini: {} });
let save = fresh0();
try {
  const cur = localStorage.getItem(SAVE), old = localStorage.getItem('nikita-tishe-gory');
  if (cur) save = Object.assign(save, JSON.parse(cur));
  else if (old) { const o = JSON.parse(old), id = { 0: 'm1', 1: 'c1', 2: 'i1' }; for (const k in id) { if (o.sloths && o.sloths[k]) save.sloths[id[k]] = o.sloths[k]; if (o.guests && o.guests[k]) save.guests[id[k]] = o.guests[k]; if (o.times && o.times[k]) save.times[id[k]] = o.times[k]; } if (o.sloths && o.sloths[3]) save.sloths.gora = [0]; if (o.lvl > 0) { save.done.m1 = 1; save.seen.old = 1; } save.falls = o.falls || 0; } // прогресс из первой версии игры
} catch (e) { /* хранилище недоступно — играем без сохранений */ }
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { /* не страшно */ } };
const ACTION = ['m1', 'm2', 'c1', 'c2', 'i1', 'i2', 'd1', 'n1'], SLOTHS = ACTION.length * 5 + 1;
const countSloths = () => Object.values(save.sloths).reduce((a, b) => a + b.length, 0);
const shortsK = () => { const n = countNow(); return n ? Math.max(1, Math.floor(n / SLOTHS * 8)) : 0; }; // узор на шортах: 0..8
const plural = (n, a, b, d) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : d;

let scene, frame = 0, fade = 0, fadeTo = null;
function goto(s, ...a) { if (fadeTo) return; fadeTo = () => { scene = s; s.enter && s.enter(...a); }; fade = 0; }
const anyOk = () => hit.ok || hit.j || hit.x;

const G = { p: null, w: null, hp: 3, flasks: 0, stat: {}, dlg: [], cut: false };
const NAMES = { nik: 'Никита', dush: 'Инспектор Валерий', dj: 'Диджей Нетопырь', step: 'Степаныч', bel: 'Белочка', boris: 'Козёл Борис', ded: 'Дед Мороз Иваныч', gora: 'Гора Аркадьевна', sloth: 'Ленивец' };
G.say = (who, text, cut) => G.dlg.push({ who, text: tr(text), n: 0, t: 0, cut });
G.scene = (lines, then) => { G.cut = true; G.dlg = lines.map(([who, text]) => ({ who, text: tr(text), n: 0, t: 0, cut: true })); G.after = then; };
function stepDlg() {
  const d = G.dlg[0]; if (!d) return; d.t++; if (d.n < d.text.length) { if (d.t % 2 === 0) { d.n++; if (d.n % 3 === 0) Sound.sfx.blip(); } }
  if (d.cut) { if (anyOk()) { hit.j = hit.x = hit.ok = 0; if (d.n < d.text.length) d.n = d.text.length; else G.dlg.shift(); } } else if (d.t > d.text.length * 2 + 130) G.dlg.shift();
  if (!G.dlg.length && G.cut) { G.cut = false; const f = G.after; G.after = null; f && f(); }
}
function portrait(who, x, y) {
  c.fillStyle = { nik: '#5aa06e', dush: '#4a6a9c', dj: '#3a2050', step: '#5a7ab8', bel: '#5a2a8c', boris: '#7a9a50', ded: '#a84a4a', gora: '#3a2a5c', sloth: '#e8a0c0' }[who]; c.fillRect(x, y, 48, 48);
  c.save(); c.beginPath(); c.rect(x, y, 48, 48); c.clip();
  if (who === 'nik') { const k = shortsK(), f = G.dlg[0] && /\?/.test(G.dlg[0].text) ? 2 : G.w && G.w.drunk ? 3 : 0; c.drawImage(heroSheet('b', k), (f % 4) * 96 + 22, (f >> 2) * 96 + 27, 48, 48, x + 1, y + 2, 48, 48); }
  else if (who === 'dush') c.drawImage(ART.dush.idle[0], 6, 0, 32, 32, x, y, 48, 48); else if (who === 'dj') c.drawImage(ART.dj[0][1], 50, 8, 70, 70, x, y, 48, 48); else if (who === 'step') c.drawImage(ART.stepan[0][0], 28, 2, 76, 76, x, y, 48, 48); else if (who === 'bel') c.drawImage(ART.belka[0][(frame >> 4) & 1], 40, 0, 66, 66, x, y, 48, 48); else if (who === 'boris') c.drawImage(ART.goat.walk[0], 18, 0, 26, 26, x, y, 48, 48); else if (who === 'ded') c.drawImage(ART.yeti.idle[0], 12, 0, 40, 40, x, y, 48, 48); else if (who === 'gora') c.drawImage(ART.gora[Play.boss && Play.boss.st === 'won' ? 'sing' : 'angry'][(frame >> 3) & 1], 62, 48, 126, 126, x, y, 48, 48); else c.drawImage(ART.sloth[(frame >> 4) & 1], x - 4, y - 2, 56, 56);
  c.restore();
}
function drawDlg() {
  const d = G.dlg[0]; if (!d) return; const y = 206; c.fillStyle = INK; c.fillRect(20, y, 440, 58); c.fillStyle = '#fff4dc'; c.fillRect(22, y + 2, 436, 54); c.fillStyle = INK; c.fillRect(24, y + 4, 52, 50); portrait(d.who, 26, y + 5);
  text(c, NAMES[d.who], 84, y + 8, '#d0386a'); wrap(d.text, 45).forEach((l, i, all) => { const from = all.slice(0, i).join(' ').length + (i ? 1 : 0); text(c, l.slice(0, Math.max(0, d.n - from)), 84, y + 22 + i * 11, '#2a1c30'); });
  if (d.cut && d.n >= d.text.length && frame & 16) text(c, '→', 446, y + 44, '#d0386a');
}
const countNow = () => countSloths() + (Play.fresh ? Play.fresh.length : 0);

// --- Действия героя ---
G.maxHp = () => 3 + Math.floor(Object.keys(save.meat).length / 2) + (save.buy.heart ? 1 : 0) + (miniStars() >= MINI_HEART ? 1 : 0);
G.maxFlask = () => 3 + (save.buy.flask || 0);
G.addFlask = () => { if (G.flasks >= G.maxFlask()) return false; G.flasks++; return true; };
G.heal = () => { if (G.hp >= G.maxHp()) return false; G.hp++; float(G.w, G.p.x, G.p.y - 56, 'Рассольчик!', '#a8e85c'); return true; };
G.gain = (n, x, y, chain) => { save.picks += n; if (chain) { G.chain = G.w.t - G.chainT < 40 ? G.chain + 1 : 0; G.chainT = G.w.t; Sound.sfx.pick(G.chain); burst(G.w, x, y, 4, ['#ffd84a', '#ffffff'], 1.4); } else float(G.w, x + 14, y - 26, '+' + n, '#ffd84a', 40); };
G.gotSloth = e => { const w = G.w; if (!(save.sloths[w.lid] || []).includes(e.id)) Play.fresh.push(e.id); Play.got.add(e.id); Sound.sfx.sloth(); burst(w, e.x, e.y - 12, 20, ['#8fc4f0', '#ffffff', '#ffd84a'], 2.6); float(w, e.x, e.y - 40, ['Ну ма-а-ам!', 'Нашёл...', 'Я ещё спал!', 'Ладно, иду', 'Не толкайся!'][e.id % 5], '#c4e4fb', 90); };
G.gotMeat = e => { const w = G.w; Sound.sfx.power(); burst(w, e.x, e.y - 10, 26, ['#e8504a', '#ffc090', '#ffd84a'], 3); if (save.meat[w.lid]) { G.gain(15, e.x, e.y); return; } const was = G.maxHp(); save.meat[w.lid] = 1; store(); if (G.maxHp() > was) { G.hp = G.maxHp(); G.say('nik', 'Два шампура съел: сердце стало больше!'); } else G.say('nik', 'Секретный шашлык! Ещё один такой, и прибавится сердце.'); };
G.power = k => { save.ab[k] = 1; store(); Sound.sfx.power(); G.w.gift = { k, t: 0 }; };
G.hurt = fromX => { const p = G.p; if (p.inv || G.cut || p.ride || p.dead || Play.done) return; G.hp--; p.inv = 100; p.hurt = 26; p.slam = p.dash = 0; G.combo = 0; p.vy = -4; p.ground = false; p.vx = Math.sign(p.x - fromX || 1) * 2.6; Sound.sfx.hurt(); G.w.shake = 8; if (G.hp <= 0) G.die(); };
G.die = () => { const p = G.p; if (save.buy.brine) { save.buy.brine--; store(); G.hp = 2; p.inv = 160; Sound.sfx.power(); float(G.w, p.x, p.y - 60, 'Рассол про запас спас!', '#a8e85c', 120); burst(G.w, p.x, mid(p), 40, ['#a8e85c', '#ffffff'], 4); return; } p.dead = 90; save.falls++; store(); G.w.floats = []; };
G.respawn = full => {
  const w = G.w, p = G.p, at = full ? w.spawn : p.safe || w.spawn; Object.assign(p, newBody(at.x, at.y), { inv: 90, dead: 0, hurt: 0, safe: at, strum: 0, drink: 0, camSnap: 1, over: 0, charge: 0, grav: 1 }); w.shots = []; w.bolts = []; w.ava = 0; if (w.flood && w.flood.on) { if (w.spawn.y < w.flood.trigger) w.flood.on = 0; else w.flood.y = w.spawn.y + 150; }
  if (full) { G.hp = G.maxHp(); G.flasks = Math.max(1, G.flasks); w.drunk = 0; for (const e of w.ents) { if (e.type === 'ridegoat') e.used = 0; if (e.type === 'rock') e.hit = 0; if (e.type === 'imp' && !e.charm) { e.x = e.hx; e.y = e.hy; } } const b = Play.boss; if (b) { b.hp = Math.ceil(b.max * [1, 2 / 3, 1 / 3][third(b) - 1]); BOSS[w.lid].retry(b, w); } }
};
G.strum = () => {
  const p = G.p, w = G.w; if (p.cd > 0 || p.dead || p.drink) return; p.cd = 13; p.strum = 24; p.sn = (p.sn || 0) + 1; const y = mid(p);
  const err = Math.abs(w.beat - Math.round(w.beat)) * 60 / Sound.bpm, ok = err < .11; Sound.sfx.strum(ok, p.sn); w.light = 1; G.stat.strums++;
  if (ok) { G.combo++; G.stat.best = Math.max(G.stat.best, G.combo); float(w, p.x, y - 41, G.combo > 1 ? 'В точку! ×' + G.combo : 'В точку!', '#ffd84a', 40); if (G.combo % 8 === 0) { float(w, p.x, y - 57, ['Дворовый виртуоз!', 'Соседи плачут!', 'Легенда подъезда!'][(G.combo / 8 - 1) % 3], '#ff9ac0', 90); if (G.hp < G.maxHp() && !Play.boss) G.hp++; Sound.sfx.win(); burst(w, p.x, y - 13, 30, ['#ffd84a', '#ff6fa0', '#5fe0e8'], 3.5); } } else G.combo = 0;
  w.rings.push({ x: p.x, y: y - 3, r: 6, max: ((ok ? 98 : 62) + (w.drunk > 0 ? 18 : 0)) * (save.buy.strings ? 1.25 : 1), ok, seen: new Set() }); for (let i = 0; i < 3; i++) note(w, p.x + p.face * 12, y - 9); if (Play.boss) BOSS[w.lid].strum(Play.boss, w, G, ok);
};
G.solo = () => { const p = G.p, w = G.w; p.cd = 16; p.strum = 26; p.sn = (p.sn || 0) + 1; Sound.sfx.solo(); w.shake = 3; w.bolts.push({ x: p.x + p.face * 14, y: mid(p) - 1, vx: p.face * 6.5, t: 0, seen: new Set() }); };
G.drink = () => { const p = G.p, w = G.w; if (p.drink || p.dead || p.ride || p.strum > 14) return; if (!G.flasks) { float(w, p.x, p.y - 56, 'Пусто...', '#c6cadd', 50); return; } G.flasks--; p.drink = 34; Sound.sfx.drink(); G.stat.drinks++; };
function gulp() { const p = G.p, w = G.w, had = w.drunk; w.drunk = Math.min(1200, w.drunk + 600); if (had > 320) { p.over = 260; float(w, p.x, p.y - 60, 'Перебор!', '#ff7aa8', 90); } else float(w, p.x, p.y - 60, ['Хорошо пошёл!', 'Травы, витамины...', 'Горы стали ближе'][G.stat.drinks % 3], '#a8e85c', 90); burst(w, p.x, p.y - 34, 12, ['#a8e85c', '#ffd84a']); }
G.startRide = () => { const p = G.p, w = G.w; p.ride = true; p.over = 0; p.flip = false; p.slam = p.dash = 0; w.ava = 165; w.shake = 30; Sound.sfx.rumble(); G.dlg = []; G.say('nik', 'Я его еле тронул! ПОГНАЛИ, РОГАТЫЙ!'); };
G.endRide = () => { G.p.ride = false; G.w.ava = 0; G.w.shake = 16; Sound.sfx.stomp(); burst(G.w, G.p.x - 60, G.p.y - 30, 40, ['#ffffff', '#bfe4fc'], 4); if (!G.w.guestGoat) G.w.ents.push({ type: 'goat', x: G.p.x - 20, y: G.p.y, hx: G.p.x, hy: G.p.y, t: 0, charm: 1, dir: 1 }); G.w.guestGoat = 1; };
G.finish = () => { const w = G.w; G.p.vx = 0; Play.done = 1; Sound.sfx.win(); burst(w, G.p.x, G.p.y - 40, 50, ['#ffd84a', '#ff6fa0', '#5fe0e8', '#ffffff'], 4); };
G.bossWon = () => {
  const id = G.w.lid, B = BOSS[id]; G.w.drunk = 0; if (Play.rush >= 0) { G.scene([['nik', ['Следующий номер программы!', 'Не расходимся!', 'Ещё песню? Легко!', 'Последняя. Самая громкая.', 'СПАСИБО! ВЫ ЛУЧШИЕ!'][Play.rush]]], () => { Play.nextRush(); }); return; }
  G.scene(B.win, () => { const first = !save.done[id]; save.done[id] = 1; Play.saveTime(id); if (first) save.picks += B.pay; if (id === 'gora') { save.sloths.gora = [0]; save.end = 1; } store(); if (first && B.power) { G.power(B.power); G.w.gift.then = () => afterLevel(id); } else id === 'gora' ? goto(Party) : afterLevel(id); });
};

// --- Рисование мира ---
const lights = {};
function light(r) { r = Math.max(8, Math.round(r / 6) * 6); if (lights[r]) return lights[r]; const k = mkCanvas(r * 2, r * 2), x = k.getContext('2d'), im = x.createImageData(r * 2, r * 2); for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const d = Math.hypot(i - r, j - r) / r; if (d < 1 && (1 - d) / .45 > BAYER[(j & 3) * 4 + (i & 3)]) im.data[(j * r * 2 + i) * 4 + 3] = 255; } x.putImageData(im, 0, 0); return lights[r] = k; }
function drawBack(name, camx, camy, t) { const b = backdrop(name); c.drawImage(b.sky, 0, 0); for (const l of b.layers) { const W = l.c.width; let x = -((camx * l.f + t * l.drift) % W + W) % W; for (; x < VW; x += W) c.drawImage(l.c, Math.round(x), Math.round(l.y + camy * l.f * .25)); } }
function remask(w) { // маски соседей для тайлов
  w.mask = new Uint8Array(w.W * w.H); const S = (x, y) => x < 0 || x >= w.W || y >= w.H || (y >= 0 && w.g[y * w.W + x] === SOLID) || y < 0;
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (w.g[y * w.W + x] === SOLID) w.mask[y * w.W + x] = (S(x, y - 1) ? 1 : 0) | (S(x + 1, y) ? 2 : 0) | (S(x, y + 1) ? 4 : 0) | (S(x - 1, y) ? 8 : 0);
}
function prepare(w) {
  remask(w); w.decor = []; if (w.rooms) return; const busy = x => w.ents.some(e => ['tent', 'sign', 'fire', 'exit'].includes(e.type) && Math.abs(e.x - x) < 44);
  for (let x = 2; x < w.W - 2; x++) { const flat = w.ref[x - 1] === w.ref[x] && w.ref[x + 1] === w.ref[x] && [x - 1, x, x + 1].every(q => w.g[(w.ref[q] / T) * w.W + q] === SOLID); if (!flat || busy(x * T + 8) || w.g[(w.ref[x] / T - 1) * w.W + x]) continue; const r = rnd(x * 7 + w.W * 9); if (w.theme === 'meadow') { if (r < .16) w.decor.push([ART.pine[r < .08 ? 0 : 1], x * T + 8, w.ref[x] + 2]); else if (r < .5) w.decor.push([ART.flower[Math.floor(r * 90) % 3], x * T + 8, w.ref[x] + 2]); else if (r > .95) w.decor.push([ART.bush, x * T + 8, w.ref[x] + 3]); } else if (w.theme === 'forest') { if (r < .3) w.decor.push([ART.flower[Math.floor(r * 90) % 3], x * T + 8, w.ref[x] + 2]); else if (r > .9) w.decor.push([ART.bush, x * T + 8, w.ref[x] + 3]); } else if (w.theme === 'ice' && r < .07) w.decor.push([ART.pine[2], x * T + 8, w.ref[x] + 2]); else if (w.theme === 'cave' && r < .06) w.ents.push({ type: 'mush', x: x * T + 8, y: w.ref[x], t: 0 }); }
}
function drawTiles(w, cam) {
  const ts = ART.tiles[w.theme], x0 = Math.floor(cam.x / T), y0 = Math.floor(cam.y / T), ph = beatPhase(w), left = 4 - w.beat % 4;
  for (let y = y0; y <= y0 + 17; y++) for (let x = x0; x <= x0 + 30; x++) {
    if (y < 0 || y >= w.H || x < 0 || x >= w.W) continue; const k = y * w.W + x, t = w.g[k]; if (!t) continue; const sx = x * T - cam.x, sy = y * T - cam.y;
    if (t === SOLID) c.drawImage(ts[w.mask[k]][Math.floor(rnd(k) * 4)], sx, sy);
    else if (t === PLAT) { const l = w.g[k - 1] === PLAT, r = w.g[k + 1] === PLAT; c.drawImage(ts.plat[!l ? 0 : !r ? 2 : 1], sx, sy); }
    else if (t === SPIKE) { const up = w.g[k - w.W] === SOLID && w.g[k + w.W] !== SOLID; if (up) { c.save(); c.translate(sx, sy + 15); c.scale(1, -1); c.drawImage(ART.spikes[w.theme], 0, 0); c.restore(); } else c.drawImage(ART.spikes[w.theme], sx, sy + 1); }
    else if (t === CRUMB) { const q = w.crumb[k] || 0; if (q <= 34) c.drawImage(ART.crumb[q ? 1 : 0], sx + (q ? (frame & 2) - 1 : 0), sy); else if (q > 190 && frame & 4) { c.globalAlpha = .4; c.drawImage(ART.crumb[0], sx, sy); c.globalAlpha = 1; } }
    else if (t === CRACK) c.drawImage(ART.crack, sx, sy); else if (t === DOOR) c.drawImage(ART.door, sx, sy); else if (t === GATE) c.drawImage(ART.gateT, sx, sy);
    else if (t === SW_A || t === SW_B) { const i = t === SW_A ? 0 : 1; if (i === w.sw) c.drawImage(ART.swb[i], sx, sy); else { c.strokeStyle = i ? '#3a8ae0' : '#e84a4a'; c.globalAlpha = .5; c.strokeRect(sx + 2.5, sy + 2.5, 11, 11); c.globalAlpha = 1; } }
    else if (t === HALLU) {
      if (w.id[k] % 2 === 0) { if (w.drunk > 0) { if (w.drunk > 130 || frame & 4) c.drawImage(ART.hallu[(Math.floor(w.beat) + x) & 1], sx, sy - 4 + Math.round(Math.sin(w.t / 14 + x)) ); } else { c.fillStyle = '#ff9ac8'; c.globalAlpha = .35 + .25 * Math.sin(w.t / 20 + x); for (let i = 0; i < 32; i += 6) { c.fillRect(sx + i, sy, 3, 1); c.fillRect(sx + i, sy + 9, 3, 1); } text(c, '?', sx + 12, sy + 1, '#ff9ac8'); c.globalAlpha = 1; } }
    } else if (t === BRIDGE) { const v = w.bridge[w.id[k]] || 0; if (v > 0 && (v > 90 || frame & 4)) c.drawImage(ART.bridge, sx, sy); else { c.fillStyle = '#48d8c0'; c.fillRect(sx + 6, sy + 3, 2, 1); } }
    else { const me = t === BEAT_A ? 0 : 1, on = ph === me; if (on && (left > 1 || frame & 4)) c.drawImage(ART.beat[me], sx, sy); else { c.strokeStyle = me ? '#4ac8f0' : '#ff5f8f'; c.globalAlpha = left < 1 && !on ? .95 : .45; c.strokeRect(sx + 1.5, sy + 1.5, 13, 13); c.globalAlpha = 1; } }
  }
}
function drawHeroAt(ctx, key, f, x, y, flip, k, v) { // v — вверх ногами
  const h = HERO[key], C = h.cell, hx = key === 's' ? 30 : 44; ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(flip ? -1 : 1, v ? -1 : 1); ctx.drawImage(heroSheet(key, k), (f % 4) * C, (f >> 2) * C, C, C, -hx, -C + 1, C, C);
  if (save.hat !== 'none' && HATS[save.hat]) { const i = hatImg(save.hat, key), q = key === 's' ? 1 : 1.46; ctx.drawImage(i, Math.round(-i.width / 2 + q), Math.round(-C + 1 + hatAnchors(key)[f] + HATS[save.hat][3] * q - i.height)); } ctx.restore();
}
function heroFrame(p) {
  if (p.dead || p.hurt) return 11; if (p.drink) return 3; if (p.dash) return 4; if (p.slam) return 8; if (p.ride) return p.strum ? 12 + p.sn % 4 : p.ground ? 8 : 9; if (p.strum) return 12 + p.sn % 4;
  if (p.slide) return 9; if (!p.ground) return p.vy < 0 ? 9 : 10; if (p.land) return 8; if (Math.abs(p.vx) > .4) return 4 + (Math.floor(p.walk) & 3); if (p.idle > 420) return 2; return frame % 170 < 8 ? 1 : 0;
}
function bubble(x, y, s) { const l = wrap(s, 26), W = Math.max(...l.map(q => q.length)) * 8 + 12, H = l.length * 11 + 9; x = clamp(Math.round(x - W / 2), 4, VW - W - 4); y = Math.max(34, Math.round(y - H)); c.fillStyle = INK; c.fillRect(x - 1, y - 1, W + 2, H + 2); c.fillStyle = '#ffe9b8'; c.fillRect(x, y, W, H); c.fillStyle = '#c08a4c'; c.fillRect(x, y + H - 2, W, 2); l.forEach((q, i) => text(c, q, x + 6, y + 5 + i * 11, '#4a2c1c')); }
// «Двоится в глазах»: волна по строкам, призрак и цветовой налёт
function drunkFx(k, t) { if (k < .02) return; tc.drawImage(buf, 0, 0); for (let y = 0; y < VH; y += 2) { const d = Math.round(Math.sin(y * .035 + t * .045) * 4 * k + Math.sin(y * .011 - t * .03) * 4 * k); c.drawImage(tmp, 0, y, VW, 2, d, y, VW, 2); if (d > 0) c.drawImage(tmp, 0, y, 1, 2, 0, y, d, 2); else if (d < 0) c.drawImage(tmp, VW - 1, y, 1, 2, VW + d, y, -d, 2); } c.globalAlpha = .22 * k; c.drawImage(tmp, Math.round(Math.sin(t * .04) * 9 * k), Math.round(Math.cos(t * .031) * 4 * k)); c.globalAlpha = .16 * k; c.globalCompositeOperation = 'overlay'; c.fillStyle = `hsl(${Math.floor(t / 6) * 10 % 360},90%,60%)`; c.fillRect(0, 0, VW, VH); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }

function stepFx(w) {
  for (const q of w.parts) { q.t++; q.x += q.vx + (q.note ? Math.sin(q.t / 7) * .5 : 0); q.y += q.vy; q.vy += q.g; } w.parts = w.parts.filter(q => q.t < q.life); if (w.parts.length > 400) w.parts.splice(0, w.parts.length - 400);
  for (const f of w.floats) { f.t++; if (f.t < 24) f.y -= .6; } w.floats = w.floats.filter(f => f.t < f.life); w.light = Math.max(0, w.light - .02); if (w.shake > 0) w.shake--;
}
function drawFx(w, cam) { for (const q of w.parts) { if (q.note) text(c, '♪', q.x - cam.x, q.y - cam.y, q.c, { line: INK }); else { c.fillStyle = q.c; c.fillRect(Math.round(q.x - cam.x), Math.round(q.y - cam.y), q.s, q.s); } } for (const r of w.rings) { ring(c, r.x - cam.x, r.y - cam.y, r.r, r.ok ? '#ffd84a' : '#ffffff', r.ok ? 3 : 2); if (r.r > 20) ring(c, r.x - cam.x, r.y - cam.y, r.r - 9, r.ok ? '#ff6fa0' : '#8accee', 1); } }
function drawFloats(w, cam) { for (const f of w.floats) text(c, f.s, clamp(f.x - cam.x, f.s.length * 4 + 4, VW - f.s.length * 4 - 4), f.y - cam.y, f.col, { line: INK, align: 'center' }); }

// --- Сцена: игра ---
const RUSH = ['valera', 'dj', 'stepan', 'belka', 'gora'], ROOM_W = 480, ROOM_H = 272;
const BACK_ENTS = ['gondola', 'tent', 'mush', 'stall', 'npc', 'busk'], HARD = { wave: 1, barrel: 1, bigsnow: 1, icicle: 1 };
const Play = {
  boss: null, fresh: [], got: new Set(), time: 0, rush: -1,
  enter(id, rush = -1) {
    const w = makeWorld(id), camp = id === 'camp'; prepare(w); Busk.place(w); G.w = w; G.p = Object.assign(newBody(w.spawn.x, w.spawn.y), { safe: w.spawn, inv: 0, cd: 0, walk: 0, idle: 0, charge: 0 });
    if (rush < 1) { G.hp = G.maxHp(); G.flasks = id === 'm1' ? 0 : 1 + (save.buy.flask || 0); } else G.hp = Math.min(G.maxHp(), G.hp + 1); G.combo = 0; G.chain = 0; G.chainT = -99; G.dlg = []; G.cut = false; G.stat = { boings: 0, strums: 0, drinks: 0, best: 0 };
    this.rush = rush; this.fresh = []; this.got = new Set(); this.time = 0; this.done = 0; this.paused = false; this.boss = null; this.shop = null; this.pre = 0; this.card = w.arena || camp ? 0 : 150; this.fx = 0; G.p.camSnap = 1; this.cam = { x: 0, y: w.spawn.y - 196 }; this.camera(); w.cam0 = this.cam.y; if (!camp) save.at = id; Sound.play(w.song); Sound.setDrunk(0); w.beat = Sound.beat();
    if (w.arena) { const B = BOSS[id], go = () => { save.seen[id] = 1; store(); this.boss = B.start(w); this.boss.hp = this.boss.max = B.max; this.card = 110; }; if (rush >= 0) go(); else G.scene(save.seen[id] ? [B.intro.find(q => q[0] !== 'nik')] : B.intro, go); }
  },
  nextRush() { const n = this.rush + 1; if (n < RUSH.length) goto(Play, RUSH[n], n); else { save.seen.concert = 1; store(); goto(Party); } },
  pause(v) { this.paused = v; this.sel = 0; Sound.pause(v); },
  menu() { return ['Дальше', G.w.lid === 'camp' ? 'К началу лагеря' : G.w.arena ? 'Начать бой заново' : 'К костру', this.rush >= 0 ? 'Уйти со сцены' : 'На карту', 'Звук: ' + (Sound.muted ? 'выкл' : 'вкл'), 'Язык: ' + LANG_N[lang]]; },
  tap(x, y) { if (this.paused) { const i = Math.floor((y - 99) / 18); if (i >= 0 && i < 5) { this.sel = i; hit.ok = 1; } } else if (this.shop) { const i = Math.floor((y - 58) / 17); if (x < 330 && i >= 0 && i < Shop.items().length) { if (this.shop.sel === i) hit.ok = 1; else { this.shop.sel = i; this.shop.msg = ''; Sound.sfx.menu(); } } else if (y > 235 || y < 30) hit.esc = 1; } else if (G.cut || G.w.gift) hit.ok = 1; },
  update() {
    const w = G.w, p = G.p, ab = w.ab;
    if (this.paused) { if (hit.esc) return this.pause(false); if (hit.up || hit.d) { this.sel = (this.sel + (hit.d ? 1 : 4)) % 5; Sound.sfx.menu(); } if (anyOk()) { const s = this.sel; if (s === 3) { Sound.mute(); return; } if (s === 4) { nextLang(); return; } this.pause(false); hit.j = hit.x = 0; if (s === 1) { if (this.boss) this.boss.hp = this.boss.max; G.respawn(true); } if (s === 2) { if (this.rush < 0 && !G.w.arena && G.w.lid !== 'camp') this.keep(); store(); goto(this.rush >= 0 ? Title : Map_); } } return; }
    if (this.shop) return Shop.update(this);
    if (w.gift) { const g = w.gift; stepFx(w); if (++g.t > 70 && anyOk()) { hit.j = hit.x = hit.ok = 0; w.gift = null; g.then && g.then(); } return; }
    if (hit.esc && !G.cut && !this.done) return this.pause(true);
    w.t++; w.beat = Sound.beat(); stepFx(w); if (this.card) this.card--; for (const m of w.movers) moveMover(m, w.t);
    for (const id in w.bridge) if (w.bridge[id] > 0) w.bridge[id]--; for (const k in w.crumb) if (++w.crumb[k] > 230) delete w.crumb[k]; stepDlg();
    if (G.cut) { stepBody(p, {}, w); this.camera(); return; }
    this.time++; if (this.done) { p.strum = 20; p.vx = 0; if (this.done % 24 === 1) { p.sn = (p.sn || 0) + 1; Sound.sfx.strum(true, p.sn); burst(w, p.x, p.y - 50, 12, ['#ffd84a', '#ff6fa0', '#5fe0e8'], 3); } if (++this.done > 130) this.complete(); return this.camera(); }
    if (p.dead) { p.vy += .3; p.y += p.vy * p.grav; if (--p.dead === 0) G.respawn(true); return; }
    // ввод
    const bu = w.ents.find(e => e.type === 'busk' && e.show > .5); if (bu && p.ground && !(p.hurt > 8) && (TOUCH ? hit.x : hit.up)) { hit.up = hit.x = 0; return Busk.go(bu); }
    const npc = w.ents.find(e => e.type === 'npc' && e.show > .5); if (npc && (hit.up || hit.x || hit.ok)) { hit.up = hit.x = hit.ok = 0; npc.talk(npc); return; }
    p.flip = p.over > 0; if (p.over) { p.over--; if (p.over % 65 === 30) { Sound.sfx.hic(); float(w, p.x, p.y - 56, 'Ик!', '#ffb0d0', 40); if (p.ground) { p.vy = -3.4; p.ground = false; } } }
    const lock = p.hurt > 8 || p.drink; const inp = lock ? {} : { l: held.l, r: held.r, d: held.d, dp: hit.d, hp: hit.h, j: held.j || held.up, jp: hit.j || hit.up };
    if (hit.x) G.strum(); if (hit.c) G.drink(); if (p.drink && --p.drink === 0) gulp();
    if (ab.solo && !lock) { if (held.x) { p.charge++; if (p.charge === 34) Sound.sfx.item(); if (p.charge > 34 && w.t % 5 === 0) w.parts.push({ x: p.x + (Math.random() - .5) * 26, y: mid(p) + (Math.random() - .5) * 26, vx: 0, vy: -.5, g: 0, c: '#ffd84a', t: 0, life: 16, s: 2 }); } else { if (p.charge > 34) G.solo(); p.charge = 0; } }
    for (const k of ['cd', 'strum', 'inv', 'hurt', 'land']) if (p[k] > 0) p[k]--;
    if (w.drunk > 0 && --w.drunk === 0) { float(w, p.x, p.y - 56, 'Трезвею...', '#c6cadd'); } Sound.setDrunk(w.drunk > 600 ? 1.6 : w.drunk > 0 ? 1 : 0);
    stepBody(p, inp, w); p.walk += Math.abs(p.vx) * .075; p.idle = p.vx || !p.ground || p.strum ? 0 : p.idle + 1; this.events(p, w);
    const cx = clamp(Math.floor(p.x / T), 0, w.W - 1), cy = Math.floor((p.y - 2 * p.grav) / T); if (cellAt(w, cx, cy) === SPIKE) { if (p.ride) { p.vy = -4; } else if (!p.inv) { G.hurt(p.x - p.face); p.vy = -5; } }
    if (p.cellK >= 0 && w.g[p.cellK] === CRUMB && !w.crumb[p.cellK]) { w.crumb[p.cellK] = 1; Sound.sfx.blip(); }
    if (p.ground && p.grav > 0 && !p.mover && !p.inv && [-1, 0, 1].every(i => cellAt(w, cx + i, cy + 1) === SOLID) && [-1, 0, 1].every(i => cellAt(w, cx + i, cy) !== SPIKE)) p.safe = { x: p.x, y: p.y };
    if (w.keys > 0) { const k = findTile(w, p.x, mid(p), DOOR, 1); if (k >= 0) { w.keys--; dissolve(w, k, ['#ffd84a', '#8a5a34']); Sound.sfx.door(); w.shake = 6; } }
    if (p.y > w.kill[cx] || (p.grav < 0 && p.y < w.killTop[cx])) { Sound.sfx.hurt(); if (p.ride) { save.falls++; store(); G.say('nik', 'Прыгать надо было. Козёл обиделся.'); G.respawn(true); } else { G.hp--; if (G.hp <= 0) G.die(); if (!p.dead) G.respawn(false); } }
    // лавина
    if (p.ride) { w.ava = Math.min(170, w.ava + .12) - (p.wall ? 2.5 : 0); if (w.t % 5 === 0) burst(w, p.x - w.ava + 10, p.y - Math.random() * 60, 2, ['#ffffff', '#bfe4fc'], 2); if (w.t % 40 === 0) w.shake = 3; if (w.ava < 24) { Sound.sfx.stomp(); save.falls++; store(); G.respawn(true); G.say('nik', 'Снег. Везде. Даже в шортах. Ещё раз!'); } }
    // поднимающееся вино
    const f = w.flood; if (f) { if (!f.on && p.y > f.trigger) { f.on = 1; f.y = w.H * T + 130; Sound.sfx.rumble(); w.shake = 20; } if (f.on) { f.y = Math.max(10 * T, Math.min(f.y - f.speed, p.y + 300)); if (w.t % 9 === 0) w.parts.push({ x: this.cam.x + Math.random() * VW, y: f.y + 4, vx: 0, vy: -1, g: .05, c: f.col[2], t: 0, life: 26, s: 2 }); if (p.y > f.y + 14) { burst(w, p.x, f.y, 26, f.col, 3); Sound.sfx.drink(); save.falls++; store(); p.dead = 90; G.say('nik', 'Утонуть в вине... Мечта, но не сегодня.'); } } }
    for (const e of w.ents) if ((Math.abs(e.x - p.x) < 420 && (!w.rooms || Math.abs(e.y - p.y) < 420)) || e.type === 'gondola' || e.gone) stepEnt(e, w, G);
    this.sounds(w, p); this.shots(w, p); if (this.boss) BOSS[w.lid].step(this.boss, w, G); this.camera();
  },
  events(p, w) {
    const feet = (n, cols, s) => burst(w, p.x, p.y, n, cols, s);
    switch (p.ev) {
      case 'jump': Sound.sfx.jump(); feet(4, ['#ffffff'], 1); break; case 'land': p.land = 5; Sound.sfx.land(); feet(5, ['#ffffff', '#d8d0c0'], 1); break;
      case 'djump': Sound.sfx.jump(); feet(10, ['#c89aff', '#ffffff'], 1.8); break; case 'wjump': Sound.sfx.clank(); burst(w, p.x + p.wdir * 6, mid(p), 6, ['#ffffff', '#bfe4fc'], 1.6); break; case 'dash': Sound.sfx.dash(); break;
      case 'slam': { Sound.sfx.slam(); w.shake = 9; p.land = 8; feet(16, ['#ffffff', '#d8b48c'], 2.8); const r = Math.floor((p.y + 2) / T); if (p.grav > 0) for (const x of [-5, 5]) { const k = r * w.W + Math.floor((p.x + x) / T); if (w.g[k] === CRACK) { dissolve(w, k, ['#c89a6c', '#8a5a3c']); Sound.sfx.door(); } } for (const e of w.ents) if (FOE[e.type] && !e.charm && !['bat', 'imp'].includes(e.type) && Math.abs(e.x - p.x) < 54 && Math.abs(e.y - p.y) < 20) charm(e, w, 1); break; }
    }
  },
  sounds(w, p) { // волны струн и молнии соло
    for (const r of w.rings) {
      r.r += (r.max - 6) / 9; for (const e of w.ents) { if (r.seen.has(e)) continue; const f = FOE[e.type], ey = f ? e.y - f.h / 2 : e.y - 12; if (Math.hypot(e.x - r.x, ey - r.y) > r.r + (f ? f.w / 2 : 14)) continue; r.seen.add(e); if (f) { if (!e.charm && hears(e, w, r.x)) charm(e, w, r.ok ? 2 : 1); } else if (!e.far) ringHit(e, w, G, r.ok); }
      for (const s of w.shots) if (!s.hard && !s.back && Math.hypot(s.x - r.x, s.y - r.y) < r.r + 8) { if (s.k === 'vinyl') { s.back = r.ok ? 2 : 1; s.t = 0; Sound.sfx.clank(); float(w, s.x, s.y - 16, 'Возврат!', '#ffd84a', 40); } else { s.dead = 1; Sound.sfx.pop(); burst(w, s.x, s.y, 10, s.k === 'paper' ? ['#ffffff', '#e03030', '#ffd84a'] : ['#ffffff', '#bfe4fc']); } }
    } w.rings = w.rings.filter(r => r.r < r.max);
    for (const b of w.bolts) {
      b.t++; b.x += b.vx; note(w, b.x, b.y + (Math.random() - .5) * 8, '#ffd84a'); for (const e of w.ents) { if (b.seen.has(e)) continue; const f = FOE[e.type]; if (Math.abs(e.x - b.x) > (f ? f.w / 2 + 6 : 14) || Math.abs(e.y - (f ? f.h / 2 : 12) - b.y) > (f ? f.h / 2 + 8 : 24)) continue; b.seen.add(e); if (f) { if (!e.charm && hears(e, w, b.x - b.vx * 3)) charm(e, w, 2); } else ringHit(e, w, G, true); }
      for (const s of w.shots) if (!s.hard && Math.hypot(s.x - b.x, s.y - b.y) < 16) { if (s.k === 'vinyl') s.back = s.back || 1; else s.dead = 1; } if (b.t > 60 || cellAt(w, Math.floor(b.x / T), Math.floor(b.y / T)) === SOLID) b.dead = 1;
      const B = this.boss; if (B && !b.done) { const t = B.cl ? B.cl.filter(q => !q.dead && Math.abs(q.x - b.x) < 22 && Math.abs((q.up ? w.ref[0] - 136 : w.ref[0] - 40) - b.y) < 60)[0] : Math.abs((B.x ?? 240) - b.x) < 34 ? B : null; if (t) { b.done = b.dead = 1; BOSS[w.lid].strum(B, w, { ...G, p: { x: b.x, y: b.y + 17, grav: 1 } }, true); } }
    } w.bolts = w.bolts.filter(b => !b.dead);
  },
  shots(w, p) {
    const solid = (x, y) => cellAt(w, Math.floor(x / T), Math.floor(y / T));
    for (const s of w.shots) {
      s.t++; s.x += s.vx; s.y += s.vy + (s.k === 'paper' && !s.vy ? Math.sin(s.t / 9) * .7 : 0); if (s.g) s.vy += s.g;
      if (s.k === 'barrel' || s.k === 'bigsnow') { s.vy += .22; const fl = solid(s.x, s.y + 13); if (s.vy > 0 && (fl === SOLID || fl === PLAT)) { s.y = Math.floor((s.y + 13) / T) * T - 13; s.vy = s.k === 'bigsnow' ? -4.6 : 0; } }
      const end = solid(s.x + (s.k === 'barrel' ? Math.sign(s.vx) * 10 : 0), s.y - (s.k === 'wave' ? 6 : 0)) === SOLID; if (s.t > (s.k === 'barrel' ? 420 : 280) || end) { s.dead = 1; burst(w, s.x, s.y, s.hard ? 12 : 5, s.k === 'barrel' ? ['#a4683c', '#6a4028'] : ['#ffffff', '#d0e4f0']); continue; }
      const big = s.k === 'bigsnow' || s.k === 'barrel', ty = s.k === 'wave' ? s.y - 8 : s.y; if (!s.back && Math.abs(s.x - p.x) < (big ? 18 : 13) && ty > top_(p) - (big ? 8 : 4) && ty < bot_(p) + (big ? 8 : 2) && !p.dash) { if (!p.inv && !s.hard) s.dead = 1; G.hurt(s.x); }
    } w.shots = w.shots.filter(s => !s.dead);
  },
  camera() {
    const w = G.w, p = G.p, m = this.cam; if (w.arena) { m.x = 0; m.y = w.ref[0] - 226; return; }
    if (w.rooms) { const rx = clamp(Math.floor(p.x / ROOM_W), 0, w.W / 30 - 1) * ROOM_W, ry = w.tower ? clamp(p.y - 165, 0, w.H * T - VH) : clamp(Math.floor((p.y - 6) / ROOM_H), 0, w.H / 17 - 1) * ROOM_H + 1; if (p.camSnap) { p.camSnap = 0; m.x = rx; m.y = ry; } m.x = Math.abs(m.x - rx) < 1 ? rx : lerp(m.x, rx, .16); m.y = Math.abs(m.y - ry) < 1 ? ry : lerp(m.y, ry, w.tower ? .1 : .16); return; }
    const tx = clamp(p.ride ? p.x - 215 : p.x - VW / 2 + p.face * 34, 0, w.W * T - VW), cx = clamp(Math.floor(p.x / T), 0, w.W - 1); if (p.ground || p.camSnap) m.gy = p.y; else if (p.camY) m.gy = p.camY; p.camY = 0; let ty = (m.gy ?? p.y) - 188;
    if (w.killTop[0] > -1e8 && !w.tall[cx] && p.y < w.ref[cx] + 8) ty = w.ref[cx] - 212; else { if (p.y - ty < 100) ty = p.y - 100; if (p.y - ty > 200) ty = p.y - 200; ty = Math.min(ty, w.ref[cx] - 150); }
    if (p.camSnap) { p.camSnap = 0; m.x = tx; m.y = ty; } m.x = lerp(m.x, tx, p.ride ? .2 : .075); m.y = lerp(m.y, ty, .11); m.x = clamp(m.x, 0, w.W * T - VW);
  },
  saveTime(id) { save.times[id] = Math.min(save.times[id] || 1e9, this.time); },
  keep() { const n = G.w.lid; if (this.got.size) save.sloths[n] = [...new Set([...(save.sloths[n] || []), ...this.got])]; this.fresh = []; store(); },
  complete() {
    const w = G.w, id = w.lid; if (id === 'camp') return goto(Map_); this.keep(); const g = {}; for (const e of w.ents) if (e.charm && FOE[e.type]) g[e.type] = (g[e.type] || 0) + 1; const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0); if (sum(g) >= sum(save.guests[id])) save.guests[id] = g; this.saveTime(id); const first = !save.done[id]; save.done[id] = 1; store();
    goto(Tally, { id, first, got: (save.sloths[id] || []).length, total: w.slothTotal, guests: sum(g), time: this.time, best: G.stat.best, meat: !!save.meat[id], hasMeat: w.ents.some(e => e.type === 'meat') });
  },
  draw() {
    const w = G.w, p = G.p, sh = () => w.shake ? (Math.random() - .5) * w.shake * .5 : 0, cam = { x: Math.round(this.cam.x + sh()), y: Math.round(this.cam.y + sh()) }, B = BOSS[w.lid];
    drawBack(w.theme, cam.x, w.arena || w.rooms ? 0 : -(cam.y - w.cam0), w.t); if (this.boss) B.back(c, this.boss, w); else if (w.lid === 'gora' && G.cut && G.dlg.length < 5) { this.pre++; c.drawImage(ART.gora.angry[G.dlg[0] && G.dlg[0].who === 'gora' ? 1 + ((frame >> 3) & 1) : 0], 115, Math.round(Math.max(22, 160 - this.pre * 3))); }
    const vis = e => Math.abs(e.x - cam.x - VW / 2) < VW / 2 + 70 && Math.abs(e.y - cam.y - VH / 2) < VH / 2 + 110; c.save(); c.translate(-cam.x, -cam.y); for (const [i, x, y] of w.decor) if (x > cam.x - 40 && x < cam.x + VW + 40) img(c, i, x, y); for (const e of w.ents) if (BACK_ENTS.includes(e.type) && (vis(e) || (e.type === 'gondola' && Math.abs(e.x - cam.x - 240) < 480))) drawEnt(c, e, w); c.restore();
    drawTiles(w, cam);
    c.save(); c.translate(-cam.x, -cam.y); for (const e of w.ents) if (!BACK_ENTS.includes(e.type) && vis(e)) drawEnt(c, e, w);
    if (this.boss) B.front(c, this.boss, w); this.drawShots(w);
    // герой
    if (!(p.inv && p.inv & 4) || p.hurt || p.dead) { const k = shortsK(), up = p.ride ? 15 : 0, v = p.grav < 0, f = heroFrame(p); if (p.ride) img(c, ART.goat.mad[(w.t >> 2) & 1], p.x, p.y + 1); if (p.dash) for (const i of [3, 2, 1]) { c.globalAlpha = .5 - i * .13; drawHeroAt(c, 's', 4, p.x - p.face * i * 11, p.y, p.face < 0, k, v); } c.globalAlpha = 1; drawHeroAt(c, 's', f, p.x, p.y - up + (p.ride ? (w.t >> 2) & 1 : 0), p.face < 0, k, v); if (w.drunk > 0) for (let i = 0; i < 3; i++) { const a = w.t / 12 + i * 2.1; c.fillStyle = ['#ffd84a', '#ff9ac8', '#a8e85c'][i]; c.fillRect(Math.round(p.x + 2 + Math.cos(a) * 15), Math.round(p.y - (up + 47) * p.grav + Math.sin(a) * 4), 2, 2); } }
    c.restore(); for (const b of w.bolts) for (let i = 0; i < 6; i++) { c.fillStyle = i & 1 ? '#fff4a8' : '#ffd84a'; c.fillRect(Math.round(b.x - cam.x - Math.sign(b.vx) * i * 5) - 3, Math.round(b.y - cam.y + ((i + b.t) & 1 ? 3 : -3)) - 1, 6, 3); } drawFx(w, cam);
    if (p.ride) { const fx = Math.round(p.x - w.ava - cam.x); for (let i = 0; i < 12; i++) { const y = 262 - i * 21, x = fx - 30 + Math.sin(w.t / 6 + i * 1.9) * 12 - i * 4; for (const [r, col] of [[34, '#9ab8ec'], [30, '#d8e8ff'], [22, '#ffffff']]) { c.fillStyle = col; c.beginPath(); c.arc(Math.round(x), Math.round(y - (34 - r) * .4), r, 0, 7); c.fill(); } c.fillRect(0, y - 20, Math.max(0, x), 44); } }
    if (w.theme === 'cave' || (w.theme === 'cellar' && !w.arena)) this.darkness(w, p, cam, vis);
    if (w.flood && w.flood.on) { const f = w.flood, y = Math.round(f.y - cam.y); if (y < VH) { c.globalAlpha = .82; c.fillStyle = f.col[1]; c.fillRect(0, Math.max(0, y + 6), VW, VH); c.fillStyle = f.col[0]; for (let x = 0; x < VW; x += 4) { const q = Math.round(Math.sin((x + cam.x) / 18 + w.t / 14) * 3); c.fillRect(x, y + q, 4, 14); c.fillStyle = f.col[2]; c.fillRect(x, y + q, 4, 2); c.fillStyle = f.col[0]; } c.globalAlpha = 1; } }
    if (w.theme === 'ice' || w.theme === 'night') { const z = w.zones.find(q => q.kind === 'wind' && p.x > q.x0 - 60 && p.x < q.x1 + 60), g = z && gust(w, z); w.wx = (w.wx || 0) + (g ? 6 * z.dir : .5); c.fillStyle = '#ffffff'; for (let i = 0; i < 60; i++) { const s = .5 + rnd(i) * .8, x = ((rnd(i + 9) * VW + w.wx * s - cam.x * s * .6) % VW + VW) % VW, y = ((rnd(i + 70) * VH + w.t * s * .9 - cam.y * .5) % VH + VH) % VH; c.fillRect(Math.round(x), Math.round(y), g ? 9 : s > 1 ? 2 : 1, g ? 1 : s > 1 ? 2 : 1); } }
    this.fx = lerp(this.fx || 0, w.drunk > 0 ? Math.min(1.5, .55 + w.drunk / 900) : 0, .05); drunkFx(this.fx, frame);
    drawFloats(w, cam); for (const e of w.ents) if (e.show > .5) { if (e.type === 'sign') bubble(e.x - cam.x, e.y - cam.y - 46, keys(e.text)); else if (e.type === 'npc' && !G.cut && !this.shop) bubble(e.x - cam.x, e.y - cam.y - (e.tall || 60), tr(e.name) + (TOUCH ? ' [♪]' : ' [↑]')); else if (e.type === 'busk' && !G.cut) bubble(e.x - cam.x, e.y - cam.y - 56, tr(Busk.seen(w.lid) ? 'Сыграть ещё раз' : 'Сыграть для местных') + (TOUCH ? ' [♪]' : ' [↑]')); }
    this.hud();
    if (p.dead) { const k = clamp((90 - p.dead) / 40, 0, 1); c.fillStyle = INK; for (let y = 0; y < VH; y += 6) c.fillRect(0, y, VW, Math.ceil(6 * k)); if (k === 1) { text(c, 'Похмелье №' + save.falls, 240, 120, '#ffd84a', { align: 'center', scale: 2 }); text(c, 'Аркадий, принеси рассольчику...', 240, 146, '#c6cadd', { align: 'center' }); } }
    if (this.card) { const n = w.arena ? 110 : 150, k = clamp(Math.min(this.card / 20, (n - this.card) / 12), 0, 1), y = Math.round(lerp(-60, 84, k)); c.fillStyle = INK; c.fillRect(0, y, VW, 52); c.fillStyle = w.arena ? '#ff5a8a' : '#ffd84a'; c.fillRect(0, y + 2, VW, 1); c.fillRect(0, y + 49, VW, 1); text(c, w.title, 240, y + 10, '#ffffff', { align: 'center', scale: 2 }); text(c, w.arena && B.sub ? B.sub : w.time, 240, y + 34, '#ffd84a', { align: 'center' }); }
    drawDlg(); if (this.shop) Shop.draw(this.shop); if (w.gift) this.drawGift(w.gift);
    if (this.paused) { c.fillStyle = 'rgba(12,10,16,.86)'; c.fillRect(0, 0, VW, VH); text(c, 'Перекур', 240, 40, '#ffd84a', { align: 'center', scale: 3 }); text(c, w.title, 240, 78, '#ff9ac0', { align: 'center' }); this.menu().forEach((s, i) => text(c, (i === this.sel ? '→ ' : '') + s, 240, 104 + i * 18, i === this.sel ? '#ffffff' : '#8f93ad', { align: 'center' })); const ab = Object.keys(POWERS).filter(k => save.ab[k]); text(c, keys('← → идти  ПРОБЕЛ прыжок  [X] струны  [C] глоток'), 240, 204, '#8accee', { align: 'center' }); ab.forEach((k, i) => c.drawImage(ART.abil[k], Math.round(240 - ab.length * 13 + i * 26), 216)); if (ab.length) text(c, keys([save.ab.slam && '↓ в прыжке удар', save.ab.dash && '[Shift] рывок', save.ab.solo && 'держать [X] соло'].filter(Boolean).join('  ')), 240, 248, '#8accee', { align: 'center' }); }
  },
  drawShots(w) {
    for (const s of w.shots) {
      if (s.k === 'wave') { for (let i = 0; i < 5; i++) { const h = [6, 12, 17, 12, 6][i] + (w.t + i & 2); c.fillStyle = i & 1 ? '#ffffff' : '#bfe4fc'; c.fillRect(Math.round(s.x) - 12 + i * 5, Math.round(s.y) - h, 5, h); } continue; }
      if (s.k === 'bigsnow') { img(c, ART.snowball, s.x, s.y + 14, false, 2, 2); continue; } const i = { paper: ART.paper[(s.t >> 3) & 1], snow: ART.snowball, vinyl: ART.vinyl[(s.t >> 2) & 1], acorn: ART.acorn, barrel: ART.barrel[(s.t >> 3) & 1], icicle: ART.icicle }[s.k]; img(c, i, s.x, s.y + i.height / 2);
    }
  },
  darkness(w, p, cam, vis) {
    dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, VW, VH); dc.fillStyle = w.theme === 'cave' ? 'rgba(10,6,28,.76)' : 'rgba(24,6,18,.5)'; dc.fillRect(0, 0, VW, VH); dc.globalCompositeOperation = 'destination-out'; const L = (x, y, r) => { const l = light(r); dc.drawImage(l, Math.round(x - cam.x - l.width / 2), Math.round(y - cam.y - l.width / 2)); };
    L(p.x, p.y - 22, 84 + w.light * 110 + (w.beat % 1 < .2 ? 6 : 0)); const R = { mush: 42, sloth: 36, exit: 70, bottle: 30, pickle: 30, meat: 44, pick: 14, spring: 30, saw: 30, barrels: 40, chest: 44 };
    for (const e of w.ents) if (vis(e)) { if (e.type === 'crystal') L(e.x, e.y - 16, w.bridge[e.id] > 0 ? 90 : 36); else if (e.type === 'fire') L(e.x, e.y - 14, e.lit ? 96 : 24); else if (e.charm) L(e.x, e.y - 12, 42); else if (R[e.type] && !e.got && !e.gone) L(e.x, e.y - 14, R[e.type]); } for (const i of w.shots) L(i.x, i.y, 30);
    const x0 = Math.floor(cam.x / T); for (let y = Math.floor(cam.y / T); y < cam.y / T + 17; y++) for (let x = x0; x < x0 + 31; x++) if (y >= 0 && y < w.H && x < w.W && w.g[y * w.W + x] > SPIKE && x % 2 === 0) L(x * T + 8, y * T + 8, 24);
    c.drawImage(dark, 0, 0); c.fillStyle = '#ffe25a'; for (const e of w.ents) if (e.type === 'bat' && !e.charm && vis(e)) { c.fillRect(Math.round(e.x - cam.x) - 3, Math.round(e.y - cam.y) - 9, 2, 2); c.fillRect(Math.round(e.x - cam.x) + 3, Math.round(e.y - cam.y) - 9, 2, 2); }
  },
  drawGift(g) { const k = clamp(g.t / 16, 0, 1), [name, how] = POWERS[g.k], y = Math.round(135 - 62 * k); c.fillStyle = 'rgba(12,10,16,.72)'; c.fillRect(0, 0, VW, VH); c.fillStyle = INK; c.fillRect(40, y, 400, Math.round(124 * k)); c.fillStyle = '#ffd84a'; c.fillRect(40, y + 2, 400, 1); c.fillRect(40, y + Math.round(124 * k) - 3, 400, 1); if (k < 1) return; for (let i = 0; i < 12; i++) { const a = g.t / 40 + i * .5236; c.fillStyle = i & 1 ? '#ffd84a' : '#ff6fa0'; c.fillRect(Math.round(240 + Math.cos(a) * 26) - 1, Math.round(y + 34 + Math.sin(a) * 26) - 1, 3, 3); } img(c, ART.abil[g.k], 240, y + 34 + ART.abil[g.k].height / 2); text(c, name, 240, y + 66, '#ffffff', { align: 'center', scale: 2 }); wrap(keys(how), 46).forEach((l, i) => text(c, l, 240, y + 90 + i * 11, '#ffd84a', { align: 'center' })); if (g.t > 70 && frame & 16) text(c, '→', 424, y + 108, '#ffffff'); },
  hud() {
    const w = G.w, p = G.p; for (let i = 0; i < G.maxHp(); i++) c.drawImage(ART.heart[i < G.hp ? 0 : 1], 8 + i * 15, 8); for (let i = 0; i < G.flasks; i++) c.drawImage(ART.bottle, 6 + i * 16, 22);
    let y = 11; if (w.slothTotal) { c.drawImage(ART.sloth[0], 408, 0, 28, 28); text(c, new Set([...(save.sloths[w.lid] || []), ...this.got]).size + '/' + w.slothTotal, 438, y, '#ffffff', { line: INK }); y += 18; } c.drawImage(ART.pick[0], 420, y - 4); text(c, String(save.picks), 438, y, '#ffd84a', { line: INK }); for (let i = 0; i < w.keys; i++) c.drawImage(ART.key, 420 + i * 16, y + 14);
    const b = this.boss; if (b && b.st !== 'won') { const n = b.max, W = 200; c.fillStyle = INK; c.fillRect(139, 21, W + 2, 9); for (const [k, col] of [[1, '#4a2040'], [b.hp / n, b.mt ? '#ffffff' : '#ff4a7a']]) { c.fillStyle = col; c.fillRect(140, 22, Math.round(W * k), 7); } c.fillStyle = INK; c.fillRect(140 + Math.round(W / 3), 22, 1, 7); c.fillRect(140 + Math.round(W * 2 / 3), 22, 1, 7); text(c, LEVELS[w.lid].name, 240, 9, '#ffffff', { align: 'center', line: INK }); const h = BOSS[w.lid].hint(b, w); if (h && frame % 30 < 22) text(c, h, 240, 36, '#ffd84a', { align: 'center', line: INK }); }
    if (w.drunk > 0) { const y = 50; c.fillStyle = INK; c.fillRect(8, y, 66, 7); c.fillStyle = p.over ? '#ff5a8a' : '#a8e85c'; c.fillRect(9, y + 1, Math.round(64 * w.drunk / 1200), 5); text(c, (w.drunk / 400).toFixed(1).replace('.', ',') + ' пром', 78, y, '#ffffff', { line: INK }); }
    if (w.lid === 'camp') return;
    // метроном: чёрточки сходятся к ноте ровно на долю
    const f = 1 - w.beat % 1, on = f > .86 || f < .16, x = 240, my = G.dlg.length ? 192 : 252; c.fillStyle = INK; c.fillRect(x - 9, my - 9, 18, 18); c.fillStyle = on ? '#ffd84a' : '#4a4060'; c.fillRect(x - 8, my - 8, 16, 16); text(c, '♪', x - 3, my - 4, on ? INK : '#ffffff'); c.fillStyle = on ? '#ffd84a' : '#ffffff'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = Math.round(14 + (i + f) * 18); c.globalAlpha = 1 - q / 80; c.fillRect(x + s * q - 1, my - 6, 2, 12); } c.globalAlpha = 1;
  },
};
// --- Лавка Козла Бориса ---
const Shop = {
  items() { const b = save.buy, L = [['heart', 'Запасное сердце', 'Плюс одно сердце навсегда', 70, b.heart ? 0 : 1], ['flask', 'Рюкзак под бальзам', 'Плюс одна бутылка', 40 + 40 * (b.flask || 0), (b.flask || 0) < 2 ? 1 : 0], ['strings', 'Струны «Соседские»', 'Слышно на четверть дальше', 90, b.strings ? 0 : 1], ['brine', 'Рассол про запас', 'Спасёт от удара или ямы. Есть: ' + (b.brine || 0) + '/3', 25, (b.brine || 0) < 3 ? 1 : 0]]; for (const k in HATS) if (k !== 'none') L.push(['hat:' + k, HATS[k][0], save.hats[k] ? (save.hat === k ? 'Надето. Нажми, чтобы снять' : 'Твоё. Нажми, чтобы надеть') : 'Чисто для красоты', save.hats[k] ? 0 : HATS[k][1], 1]); return L; },
  update(P) {
    const L = this.items(), s = P.shop; frame & 0; if (hit.esc || hit.c || hit.l) { P.shop = null; store(); return; } if (hit.up || hit.d) { s.sel = (s.sel + (hit.d ? 1 : L.length - 1)) % L.length; Sound.sfx.menu(); s.msg = ''; }
    if (anyOk()) { const [id, name, , cost, can] = L[s.sel]; if (!can) { s.msg = 'Больше не продам. Самому надо.'; Sound.sfx.bad(); } else if (save.picks < cost) { s.msg = 'Не хватает: ' + (cost - save.picks) + '. Медиаторы на деревьях не растут!'; Sound.sfx.bad(); } else { save.picks -= cost; if (id.startsWith('hat:')) { const h = id.slice(4); if (!save.hats[h]) { save.hats[h] = 1; save.hat = h; } else save.hat = save.hat === h ? 'none' : h; } else save.buy[id] = (save.buy[id] || 0) + 1; G.hp = G.maxHp(); s.msg = cost ? 'Бе-е-ерите, не пожалеете!' : 'Вам идёт. Мне бы не пошло, рога.'; Sound.sfx.item(); store(); } }
  },
  draw(s) {
    const L = this.items(); c.fillStyle = 'rgba(12,10,16,.7)'; c.fillRect(0, 0, VW, VH); c.fillStyle = INK; c.fillRect(20, 22, 440, 226); c.fillStyle = '#fff4dc'; c.fillRect(22, 24, 436, 222); c.fillStyle = '#7a9a50'; c.fillRect(22, 24, 436, 24); text(c, 'Лавка «У Бориса»', 34, 32, '#ffffff'); c.drawImage(ART.pick[0], 400, 28); text(c, String(save.picks), 418, 32, '#ffffff');
    L.forEach(([id, name, , cost, can], i) => { const y = 58 + i * 17, on = i === s.sel; if (on) { c.fillStyle = '#ffd84a'; c.fillRect(28, y - 1, 300, 15); } text(c, name, 36, y + 3, can ? '#4a2c1c' : '#b8a890'); text(c, !can ? 'есть' : id.startsWith('hat:') && save.hats[id.slice(4)] ? (save.hat === id.slice(4) ? 'надето' : 'своё') : String(cost), 320, y + 3, can && save.picks >= cost ? '#2f7a46' : '#c05a4a', { align: 'right' }); });
    c.fillStyle = '#8accee'; c.fillRect(340, 58, 108, 118); const h = save.hat, q = L[s.sel][0]; if (q.startsWith('hat:')) save.hat = q.slice(4); drawHeroAt(c, 'b', 12 + ((frame >> 4) & 3), 388, 172, false, shortsK()); save.hat = h;
    text(c, L[s.sel][2], 34, 218, '#4a2c1c'); text(c, s.msg || keys('ENTER взять   ESC уйти').replace('[II] ', '[II] '), 34, 232, '#d0386a');
  },
};
// --- Привал: лагерь, где живут все, кого перетянул на свою сторону ---
const CHAT = {
  ded: () => { const n = ORDER.find(k => k !== 'camp' && !save.done[k]); return [['ded', { m1: 'Иди в предгорье. Козлы там нервные, но музыкальные.', m2: 'В роще стоят песенные врата. Три раза В ТАКТ, и не торопись.', valera: 'Инспектор ездит только прямо. Пусть сам найдёт стену.', c1: 'В пещере темно. Ударь по струнам: светлее станет.', c2: 'В погребе шумит вино. Поднимается быстро, а ты поднимайся быстрее.', dj: 'Нетопырь кидает пластинки. Возврат без чека: бей по струнам.', i1: 'На леднике не стой под сосульками. Я стоял. Теперь вот седой.', i2: 'В санатории ищи шкаф с медиатором-молнией. Под холлом.', stepan: 'Степаныч не слышит из-за наушников. Прыгни ему на голову. По-дружески.', d1: 'Если небо внизу, ты всё делаешь правильно.', belka: 'Настоящая белка не мигает. Глотни бальзама, сразу видно станет.', n1: 'Последний подъём. Там нужно всё, чему научился.', gora: 'Аркадьевна строгая, но слух у неё идеальный.' }[n] || 'Все в сборе. Можно и помолчать. Шучу! Играй!']]; },
  boris: () => [['boris', ['Шапки, струны, рассол! Всё горное, всё честное!', 'Медиаторы принимаю любые. Только не жёваные. Жую сам.'][frame & 1]]],
  valera: () => [['dush', ['Составил график вечеринок. Ежедневно, с 22:00 до упора. Печать стоит.', 'Песни у костра разрешены. Я проверил. Дважды. Под гитару.'][frame & 1]]],
  dj: () => [['dj', ['Засэмплил твой ля минор, бро. Летучие мыши плачут.', 'Минимал я не бросил. Просто добавил в него аккорды. Все три.'][frame & 1]]],
  stepan: () => [['step', ['Наушники отдал внуку. Мне теперь всё интересно: вода капает! Снег скрипит!', 'Шашлык видел? Я его по тайникам заначил. Где пол треснул, там и ищи.'][frame & 1]]],
  belka: () => [['bel', ['Не бойся, я тут по приглашению. Орешек?', 'Пей меньше бальзама. Мне и так есть куда ходить.'][frame & 1]]],
};
const JUKE = ['map', 'title', 'meadow', 'forest', 'cave', 'cellar', 'ice', 'sanat', 'dream', 'summit', 'boss', 'boss2', 'boss3', 'belka', 'party', 'rock'], JUKE_N = ['Привал', 'Утро', 'Предгорье', 'Тихая роща', 'Пещера', 'Погреб', 'Ледник', 'Санаторий', 'Похмелье', 'Последний подъём', 'Регламент', 'Минимал', 'Наушники', 'Орешки', 'Вечеринка', 'Козлиный рок'];
LEVELS.camp = { name: 'Привал', make() {
  const L = new Lvl('meadow', 'map', 'Привал', ''); L.go(74).e('spawn', 4).e('tent', 9).e('fire', 13);
  const N = (dx, name, draw, talk, tall) => L.e('npc', dx, 0, { name, draw, talk, tall }), chat = k => () => G.scene(CHAT[k]()), dance = (a, dy = 0) => (c2, e, w) => img(c2, a[Math.floor(w.beat) & 1], e.x, e.y + 1 + dy);
  N(17, 'Дед Мороз Иваныч', (c2, e, w) => img(c2, ART.yeti.idle[(e.t >> 5) & 1], e.x, e.y + 1), chat('ded'), 66);
  L.e('stall', 24); N(24, 'Козёл Борис', (c2, e, w) => img(c2, ART.goat.walk[(e.t >> 5) & 1], e.x + 6, e.y + 1), () => G.scene(CHAT.boris(), () => { Play.shop = { sel: 0, msg: '' }; }), 66);
  N(30, 'Музыка', (c2, e, w) => { img(c2, ART.amp[w.beat % 1 < .3 ? 1 : 0], e.x, e.y + 1); img(c2, ART.amp[w.beat % 1 < .3 ? 1 : 0], e.x, e.y - 34); }, e => { e.i = ((e.i || 0) + 1) % JUKE.length; Sound.play(JUKE[e.i]); float(G.w, e.x, e.y - 84, '♪ ' + JUKE_N[e.i], '#ffd84a', 120); }, 76);
  N(1, 'Афиша: рок-турне', (c2, e, w) => { const y = e.y - 44; c2.fillStyle = INK; c2.fillRect(e.x - 17, y, 34, 45); c2.fillStyle = '#e8417a'; c2.fillRect(e.x - 15, y + 2, 30, 34); c2.fillStyle = '#ffd84a'; text(c2, '♪', e.x, y + 6 - (w.beat % 1 < .25 ? 1 : 0), '#ffd84a', { align: 'center', scale: 2 }); text(c2, 'РОК', e.x, y + 25, '#ffffff', { align: 'center' }); c2.fillStyle = '#6e4427'; c2.fillRect(e.x - 12, y + 38, 4, 7); c2.fillRect(e.x + 8, y + 38, 4, 7); }, () => goto(Club, 'camp'), 72);
  if (save.done.valera) N(37, 'Валерий', dance(ART.valera[2]), chat('valera'), 98); if (save.done.dj) N(45, 'Нетопырь', dance(ART.dj[2], -14), chat('dj'), 126); if (save.done.stepan) N(54, 'Степаныч', dance(ART.stepan[4]), chat('stepan'), 124); if (save.done.belka) N(62, 'Белочка', dance(ART.belka[3]), chat('belka'), 108);
  if (save.end) N(68, 'Концерт по заявкам: все боссы подряд', (c2, e) => img(c2, ART.sign, e.x, e.y + 1), () => goto(Play, RUSH[0], 0), 46);
  L.sign(6, 'Направо все свои. На карту: [Esc] или усилитель в конце').e('exit', 71); const n = countSloths(); for (let i = 0; i < n; i++) L.e('camper', 2 + (i * 1.72) % 70, 0, { i }); return L.build(false);
} };
// --- Карта мира ---
const NODES = { camp: [44, 196], m1: [92, 206], m2: [144, 198], valera: [196, 206], c1: [252, 200], c2: [308, 206], dj: [364, 194], i1: [404, 164], i2: [352, 150], stepan: [296, 158], d1: [240, 146], belka: [184, 132], n1: [216, 98], gora: [254, 62] }, ORDER = Object.keys(NODES);
Object.assign(NODES, { jam: [118, 186], fall: [224, 186], rock: [336, 184], bar: [377, 160], hush: [196, 110] }); const PATH = ORDER.flatMap(k => MINI_AFTER[k] ? [k, MINI_AFTER[k]] : [k]); // мини-уровни стоят на тропе, но путь не закрывают
const Map_ = {
  open(k) { if (MINIS[k]) return !!save.done[MINIS[k].after]; const i = ORDER.indexOf(k); return i < 2 || !!save.done[ORDER[i - 1]]; },
  seen(k) { return MINIS[k] ? save.mini[k] !== undefined : !!save.done[k]; },
  enter() { Sound.play('map'); Sound.setDrunk(0); Play.fresh = []; Play.boss = null; G.dlg = []; G.cut = false; this.i = Math.max(0, PATH.indexOf(save.at)); const nx = PATH[this.i + 1]; [this.x, this.y] = NODES[PATH[this.i]]; this.to = this.i; this.t = 0; this.news = nx && this.seen(PATH[this.i]) && this.open(nx) && !this.seen(nx) ? 90 : 0; this.pic = this.pic || this.paint(); store(); },
  paint() { // гора рисуется один раз
    const k = mkCanvas(VW, VH), x = k.getContext('2d'), P = (X, Y, W, H, col) => { x.fillStyle = col; x.fillRect(X, Y, W, H); }; x.drawImage(backdrop('dawn').sky, 0, 0);
    const peak = X => 262 - 226 * Math.pow(Math.max(0, 1 - Math.abs(X - 256) / 300), 1.25) - (rnd(X >> 3) * 4 + rnd((X >> 5) + 50) * 7) * (Math.abs(X - 256) > 40 ? 1 : .3);
    for (let X = 0; X < VW; X += 2) { const y0 = Math.round(peak(X) / 2) * 2; for (let Y = y0; Y < VH; Y += 2) { const d = BAYER[((Y >> 1) & 3) * 4 + ((X >> 1) & 3)], n = rnd((X >> 4) * 31 + (Y >> 3) * 7) * 26, h = Y + n + d * 14, lit = (X + (rnd(Y >> 4) * 40 | 0)) % 74 < 34; let col = h < 112 ? (lit ? '#eaf4ff' : '#b4c8ec') : h < 178 ? (lit ? '#8a86b4' : '#6a6496') : (lit ? '#5aa06e' : '#3f8460'); if (Y < y0 + 3) col = h < 178 ? '#ffffff' : '#a8d880'; P(X, Y, 2, 2, col); } }
    for (let i = 0; i < 46; i++) { const X = rnd(i + 300) * VW, Y = 216 + rnd(i + 400) * 30; if (!PATH.some(q => Math.hypot(NODES[q][0] - X, NODES[q][1] - Y) < 26)) x.drawImage(ART.bush, X, Y, 16, 10); } return k;
  },
  tap(x, y) { const dst = k => Math.hypot(NODES[k][0] - x, NODES[k][1] - 4 - y); let j = 0; PATH.forEach((k, i) => { if (dst(k) < dst(PATH[j])) j = i; }); if (dst(PATH[j]) > 20) { if (y > 226) hit.ok = 1; return; } if (j === this.i && this.to === this.i) hit.ok = 1; else if (this.open(PATH[j])) this.to = j; else Sound.sfx.bad(); },
  update() {
    this.t++; if (this.news) this.news--; const go = Math.sign(this.to - this.i);
    if (go) { const [a, b] = NODES[PATH[this.i + go]], d = Math.hypot(a - this.x, b - this.y); if (d < 3) { this.x = a; this.y = b; this.i += go; Sound.sfx.blip(); } else { this.x += (a - this.x) / d * 2.8; this.y += (b - this.y) / d * 2.8; this.dir = a < this.x; } return; }
    const D = hit.l ? [-1, 0] : hit.r ? [1, 0] : hit.up ? [0, -1] : hit.d ? [0, 1] : null; if (D) { let best = 0, bs = .25; for (const s of [1, -1]) { const k = PATH[this.i + s]; if (!k) continue; const [a, b] = NODES[k], l = Math.hypot(a - this.x, b - this.y), q = ((a - this.x) * D[0] + (b - this.y) * D[1]) / l; if (q > bs) { bs = q; best = s; } } if (best && this.open(PATH[this.i + best])) this.to = this.i + best; else if (best) { Sound.sfx.bad(); this.shut = 40; } }
    if (this.shut) this.shut--; if (hit.esc) return goto(Title); if (hit.ok || hit.j || hit.x) { Sound.sfx.fire(); const k = PATH[this.i]; save.at = k; if (MINIS[k]) goto(Mini, k); else goto(Play, k); }
  },
  draw() {
    c.drawImage(this.pic, 0, 0); const b = Sound.beat();
    for (let i = 1; i < PATH.length; i++) { const [a, d] = NODES[PATH[i - 1]], [e, f] = NODES[PATH[i]], on = this.open(PATH[i]), n = Math.round(Math.hypot(e - a, f - d) / 7); for (let q = 1; q < n; q++) { const X = Math.round(lerp(a, e, q / n)), Y = Math.round(lerp(d, f, q / n)); c.fillStyle = INK; c.fillRect(X - 2, Y - 1, 5, 4); c.fillStyle = on ? '#ffd84a' : '#5a5470'; c.fillRect(X - 1, Y, 3, 2); } }
    PATH.forEach((k, i) => { const [x, y] = NODES[k], on = this.open(k); if (MINIS[k]) { const n = save.mini[k] || 0, fresh = on && !this.seen(k), r = 6 + (fresh && b % 1 < .25 ? 1 : 0); for (const [q, cc] of [[r + 2, INK], [r, !on ? '#5a5470' : fresh ? '#ff9ac8' : '#5fe0e8']]) { c.fillStyle = cc; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } text(c, on ? '♪' : '×', x - 3, y - 3, INK); if (on) for (let q = 0; q < 3; q++) { c.fillStyle = INK; c.fillRect(x - 8 + q * 5, y + 9, 5, 4); c.fillStyle = q < n ? '#ffd84a' : '#3a3450'; c.fillRect(x - 7 + q * 5, y + 10, 3, 2); } return; } const L = LEVELS[k], done = save.done[k], hot = on && !done && k !== 'camp', r = hot ? 9 + (b % 1 < .25 ? 1 : 0) : 8; if (k === 'camp') { img(c, ART.fire[1 + ((frame >> 3) & 1)], x, y + 6); return; } const col = !on ? '#5a5470' : L.boss ? (done ? '#c89aff' : '#ff4a7a') : done ? '#a8e85c' : '#ffd84a'; for (const [q, cc] of [[r + 2, INK], [r, col]]) { c.fillStyle = cc; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } text(c, !on ? '×' : done ? '★' : L.boss ? '!' : String(ACTION.indexOf(k) + 1), x - 3, y - 3, INK); if (ACTION.includes(k) && on) { const n = (save.sloths[k] || []).length; for (let q = 0; q < 5; q++) { c.fillStyle = INK; c.fillRect(x - 10 + q * 4, y + 12, 4, 4); c.fillStyle = q < n ? '#8fc4f0' : '#3a3450'; c.fillRect(x - 9 + q * 4, y + 13, 2, 2); } if (save.meat[k]) { c.fillStyle = '#e8504a'; c.fillRect(x + 11, y + 12, 4, 4); } } });
    const go = this.to !== this.i; drawHeroAt(c, 's', go ? 4 + ((this.t >> 2) & 3) : frame % 170 < 8 ? 1 : 0, this.x, this.y - 4, this.dir, shortsK());
    const k = PATH[this.i], L = LEVELS[k] || MINIS[k]; c.fillStyle = INK; c.fillRect(0, 228, VW, 42); c.fillStyle = '#ffd84a'; c.fillRect(0, 230, VW, 1); text(c, L.name, 14, 238, '#ffffff'); const tm = save.times[k], info = save.seen.old && !save.done.m2 && this.t < 420 ? 'Гора подросла! Старые ленивцы с тобой' : this.shut ? 'Сначала пройди этот участок!' : MINIS[k] ? 'Мини-уровень. Звёзды: ' + (save.mini[k] || 0) + '/3' : k === 'camp' ? 'Лавка, друзья и музыка' : L.boss ? (save.done[k] ? 'Теперь свой. Можно сыграть ещё раз' : 'Босс. Просто так не пропустит') : 'Ленивцы ' + (save.sloths[k] || []).length + '/5' + (save.meat[k] ? '  Шашлык съеден' : save.done[k] ? '  Шашлык где-то спрятан' : ''); text(c, info, 14, 252, this.shut ? '#ff9a9a' : '#c6cadd'); if (tm) text(c, Math.floor(tm / 3600) + ':' + String(Math.floor(tm / 60) % 60).padStart(2, '0'), 466, 252, '#8accee', { align: 'right' }); text(c, keys('ENTER войти').replace('ТАП: ', 'ТАП: '), 466, 238, '#ffd84a', { align: 'right' });
    c.drawImage(ART.pick[0], 8, 8); text(c, String(save.picks), 26, 12, '#ffd84a', { line: INK }); c.drawImage(ART.sloth[0], 404, 0, 28, 28); text(c, countSloths() + '/' + SLOTHS, 434, 11, '#ffffff', { line: INK });
    if (this.news && !go) { const [x, y] = NODES[PATH[this.i + 1]]; ring(c, x, y, 10 + (90 - this.news) % 30, '#ffd84a', 2); }
  },
};
// --- Заставка ---
// Номер выпуска: виден на заставке. Менять вместе с ?v= в index.html
const VERSION = 'v10  27.12.2026';
const Title = {
  woke: !!window.__manual, // браузер разрешает звук только после нажатия: первое будит музыку, второе уже выбирает пункт
  layout() { const row = this.items; let x = 240 - row.reduce((a, q) => a + tr(q).length * 8 + 20, -20) / 2; return row.map(q => { const o = { q, x, y: 124, w: tr(q).length * 8 }; x += o.w + 20; return o; }); },
  at(x, y) { return this.layout().findIndex(o => x > o.x - 10 && x < o.x + o.w + 10 && y > o.y - 8 && y < o.y + 15); },
  enter() { Sound.play('title'); Sound.setDrunk(0); this.sel = 0; this.wipe = 0; G.dlg = []; G.cut = false; Play.fresh = []; Play.boss = null; const old = Object.keys(save.done).length || save.picks || countSloths(); this.items = old ? ['Продолжить', 'Начать заново'] : ['В горы!']; if (save.end) this.items.push('Вечеринка'); this.items.push('Рок-гараж'); },
  update() {
    if (hit.h) { nextLang(); Sound.sfx.menu(); } if (!this.woke) { this.woke = Object.values(hit).some(Boolean); return; } const n = this.items.length; if (this.wipe && (hit.l || hit.r || hit.up || hit.d)) { this.wipe = 0; this.items = this.items.map(q => q === 'Точно стереть?' ? 'Начать заново' : q); } if (hit.l || hit.up) { this.sel = (this.sel + n - 1) % n; Sound.sfx.menu(); } if (hit.r || hit.d) { this.sel = (this.sel + 1) % n; Sound.sfx.menu(); }
    if (anyOk()) { Sound.sfx.fire(); const s = this.items[this.sel]; if (s === 'Продолжить') goto(Map_); else if (s === 'Вечеринка') goto(Party); else if (s === 'Рок-гараж') goto(Club, null); else if (s === 'Начать заново') { this.wipe = 1; this.items[this.sel] = 'Точно стереть?'; } else { save = fresh0(); store(); goto(Intro); } }
  },
  draw() {
    const b = Sound.beat(), hop = i => Math.round(Math.abs(Math.sin((b + i * .5) * Math.PI)) * 5); drawBack('dawn', frame * .25, 0, frame);
    const ts = ART.tiles.meadow; for (let x = 0; x < 30; x++) { c.drawImage(ts[14][x % 4], x * 16, 232); c.drawImage(ts[15][(x * 3) % 4], x * 16, 248); c.drawImage(ts[15][(x * 7) % 4], x * 16, 264); }
    img(c, ART.pine[1], 30, 235); img(c, ART.pine[0], 452, 235); img(c, ART.pine[1], 410, 235); img(c, ART.tent, 90, 234); img(c, ART.fire[1 + ((frame >> 3) & 1)], 292, 234);
    img(c, ART.goat.dance[Math.floor(b) & 1], 350, 233 - hop(0)); for (const [i, x] of [[0, 150], [1, 176], [2, 392]]) img(c, ART.sloth[Math.floor(b + i) & 1], x, 232 - hop(i));
    drawHeroAt(c, 'b', 12 + Math.floor(b * 2) % 4, 232, 234, false, shortsK()); if (frame % 26 === 0) this.ns = [...(this.ns || []).slice(-6), { x: 268, y: 176, t: 0, c: ['#ffd84a', '#ff6fa0', '#5fe0e8'][frame % 3] }]; for (const n of this.ns || []) { n.t++; if (n.t < 80) text(c, '♪', n.x + n.t * .5 + Math.sin(n.t / 8) * 5, n.y - n.t * .7, n.c, { line: INK }); }
    const s = tr('НИКИТА'); [...s].forEach((ch, i) => { const x = 96 + i * 48, y = 26 + Math.round(Math.sin(frame / 22 + i * .7) * 3); text(c, ch, x, y, '#ffd84a', { scale: 6, line: INK }); text(c, ch, x, y - 2, '#fff4c0', { scale: 6 }); text(c, ch, x, y + 2, '#ffb02a', { scale: 6 }); });
    LANGS.forEach((l, i) => { const on = l === lang, x = 354 + i * 40; c.fillStyle = INK; c.fillRect(x, 2, 38, 15); c.fillStyle = on ? '#e8417a' : '#4a3a78'; c.fillRect(x + 1, 3, 36, 13); text(c, LANG_N[l], x + 19, 6, on ? '#ffffff' : '#c6b8e8', { align: 'center' }); }); text(c, 'ТИШЕ, ГОРЫ!', 240, 88, '#ffffff', { align: 'center', scale: 2, line: INK });
    text(c, VERSION, 6, 6, '#ffe9b8', { line: INK });
    if (!this.woke) { if (frame % 60 < 42) text(c, TOUCH ? 'Коснись экрана' : 'Нажми любую клавишу', 240, 124, '#ffffff', { align: 'center', line: INK }); } else this.layout().forEach(({ q, x, y, w }, i) => { const on = i === this.sel; if (on) { c.fillStyle = INK; c.fillRect(Math.round(x) - 7, y - 5, w + 14, 18); c.fillStyle = '#e8417a'; c.fillRect(Math.round(x) - 6, y - 4, w + 12, 16); } text(c, q, x, y, '#ffffff', on ? {} : { line: INK }); });
    if (this.woke) text(c, TOUCH ? 'Выбери пункт меню' : 'ENTER играть   ← → выбор   M звук   L язык', 240, 246, '#ffe9b8', { align: 'center', line: INK }); text(c, '18+  Трюки выполнял профессионал в шортах', 240, 259, '#e8c890', { align: 'center', line: INK });
  },
};
// --- Пролог: записка от ленивцев ---
const Intro = {
  enter() { Sound.play('title'); this.t = 0; G.w = null; G.scene([['nik', 'Доброе утро, горы. Что-то... сквозит.'], ['nik', 'Стоп. А где ленивцы?! На шортах были ЛЕНИВЦЫ!'], ['sloth', '«Мы на вершине. Тусим. Тебя не будили: ты храпел в ля миноре. Целуем, твои шорты»'], ['nik', 'Без меня?! Гитара есть. Бальзам есть. Погнали!']], () => goto(Play, 'm1')); },
  update() { this.t++; if (hit.esc) { G.dlg = []; G.cut = false; G.after = null; goto(Play, 'm1'); return; } stepDlg(); },
  draw() {
    const n = 4 - G.dlg.length; drawBack('meadow', 300, 0, frame); const ts = ART.tiles.meadow; for (let x = 0; x < 30; x++) for (let y = 0; y < 7; y++) c.drawImage(ts[y ? 15 : 14][(x * 3 + y) % 4], x * 16, 176 + y * 16);
    img(c, ART.pine[0], 60, 178); img(c, ART.tent, 130, 178); img(c, ART.bush, 380, 180); img(c, ART.fire[0], 320, 178); drawHeroAt(c, 'b', [n === 0 && frame % 120 < 60 ? 1 : 0, 2, 2, 3, 12][clamp(n, 0, 4)], 230, 178, false, 0);
    if (n === 1) { const y = 148 + Math.round(Math.sin(frame / 8) * 2); text(c, '→', 176, y, '#ffd84a', { scale: 2, line: INK }); text(c, 'пусто!', 124, y - 14, '#ffffff', { line: INK }); }
    if (n === 2) { c.fillStyle = INK; c.fillRect(296, 40, 118, 74); c.fillStyle = '#fff4dc'; c.fillRect(298, 42, 114, 70); text(c, 'Мы на', 312, 52, '#24386f'); text(c, 'вершине', 312, 64, '#24386f'); text(c, '♥', 312, 80, '#e8417a', { scale: 2 }); img(c, ART.sloth[(frame >> 4) & 1], 380, 112); }
    drawDlg(); text(c, keys('ESC пропустить'), 472, 6, '#ffffff', { align: 'right', line: INK });
  },
};
// --- Итоги уровня ---
const Tally = {
  enter(r) { this.r = r; this.t = 0; this.theme = LEVELS[r.id].make().theme; Sound.play('title'); Sound.setDrunk(0); },
  update() { this.t++; if (this.t > 40 && this.t < 160 && this.t % 24 === 0) Sound.sfx.item(); if (this.t > 60 && anyOk()) afterLevel(this.r.id); },
  draw() {
    const r = this.r, b = Sound.beat(), m = Math.floor(r.time / 3600), s = Math.floor(r.time / 60) % 60; drawBack(this.theme, frame, 0, frame); c.fillStyle = INK; c.fillRect(150, 28, 306, 200); c.fillStyle = '#fff4dc'; c.fillRect(152, 30, 302, 196); c.fillStyle = '#e8417a'; c.fillRect(152, 30, 302, 26); text(c, LEVELS[r.id].name, 303, 39, '#ffffff', { align: 'center' });
    const rows = [['Ленивцы на шортах', r.got + '/' + r.total], ['Пришли в пляс', r.guests], ['Лучшая серия в такт', r.best], ['Секретный шашлык', !r.hasMeat ? 'не водится' : r.meat ? 'съеден' : 'не найден'], ['Время', m + ':' + String(s).padStart(2, '0')]]; rows.forEach(([a, q], i) => { if (this.t > 24 * (i + 1)) { text(c, a, 166, 72 + i * 20, '#4a2c1c'); text(c, String(q), 440, 72 + i * 20, '#d0386a', { align: 'right' }); } });
    if (this.t > 150) { text(c, r.got === r.total ? 'Весь выводок в сборе!' : 'Кто-то ещё висит на ветке...', 303, 180, '#2f7a46', { align: 'center' }); if (frame & 16) text(c, keys('ENTER дальше'), 303, 206, '#4a2c1c', { align: 'center' }); }
    drawHeroAt(c, 'b', 12 + Math.floor(b * 2) % 4, 74, 228, false, shortsK());
  },
};
// --- Вечеринка на вершине ---
const Party = {
  enter() {
    Sound.play('party'); Sound.setDrunk(0); this.t = 0; const w = this.w = { parts: [], floats: [], rings: [], light: 0, shake: 0 }; const g = {}; for (const k in save.guests) for (const q in save.guests[k]) g[q] = (g[q] || 0) + save.guests[k][q]; this.total = Object.values(g).reduce((a, b) => a + b, 0) + RUSH.length;
    this.list = []; const row = [[20, 216], [462, 216], [52, 218], [432, 218], [84, 216], [400, 216], [114, 218], [368, 218], [36, 240], [446, 240], [70, 242], [412, 242], [102, 240], [380, 240], [134, 242], [348, 242]], kinds = Object.keys(g).filter(k => k !== 'bat' && k !== 'imp'); let i = 0; for (let n = 0; n < 4; n++) for (const k of kinds) if (g[k] > n && i < row.length && !(k === 'yeti' && n > 1)) { const [x, y] = row[i++]; this.list.push({ k, x, y, ph: rnd(i + x) }); } this.list.sort((a, b) => a.y - b.y);
    for (const k of ['bat', 'imp']) for (let n = 0; n < Math.min(4, g[k] || 0); n++) this.list.push({ k, air: 1, x: (k === 'bat' ? 34 : 76) + n * 108, y: 66 + (n % 2) * 18, ph: rnd(n) }); const ns = countSloths(); for (let n = 0; n < ns; n++) this.list.push({ k: 'sloth', x: 10 + n * 460 / Math.max(1, ns - 1), y: 264 + (n & 1) * 4, ph: rnd(n + 9) });
    this.p = { sn: 0, strum: 0 };
  },
  update() { this.t++; const w = this.w; stepFx(w); for (const r of w.rings) r.r += 10; w.rings = w.rings.filter(r => r.r < r.max); if (this.p.strum) this.p.strum--; if (hit.x || hit.j) { const b = Sound.beat(), ok = Math.abs(b - Math.round(b)) < .22; this.p.sn++; this.p.strum = 20; Sound.sfx.strum(ok, this.p.sn); w.rings.push({ x: 214, y: 200, r: 6, max: ok ? 190 : 90, ok }); if (ok) { const x = 40 + Math.random() * 400, y = 30 + Math.random() * 60; burst(w, x, y, 46, [['#ffd84a', '#fff4a8'], ['#ff6fa0', '#ffffff'], ['#5fe0e8', '#a8e85c']][this.p.sn % 3], 3.4, .05); Sound.sfx.pop(); } } if (this.t > 60 && (hit.ok || hit.esc)) goto(Object.keys(save.done).length ? Map_ : Title); if (this.t % 90 === 0) burst(w, 40 + Math.random() * 400, 30 + Math.random() * 50, 30, ['#ffd84a', '#ff6fa0', '#5fe0e8'], 3, .05); },
  draw() {
    const w = this.w, b = Sound.beat(), hop = q => Math.round(Math.abs(Math.sin((b + (q > .5 ? .5 : 0)) * Math.PI)) * 5), z = { x: 0, y: 0 }; drawBack('dawn', frame * .2, 0, frame); c.drawImage(ART.gora.sing[[0, 1, 2, 1][Math.floor(b * 2) % 4]], 138, 28 + (b % 1 < .25 ? 3 : 0)); const ts = ART.tiles.ice; for (let x = 0; x < 30; x++) for (let y = 0; y < 4; y++) c.drawImage(ts[y ? 15 : 14][(x * 3 + y) % 4], x * 16, 212 + y * 16);
    for (const q of this.list) if (q.air) img(c, ART[q.k].dance[Math.floor(b + q.ph) & 1], q.x, q.y + hop(q.ph)); const f2 = Math.floor(b) & 1; img(c, ART.dj[2][f2], 78, 168 + hop(.2)); img(c, ART.stepan[4][f2], 424, 216 - hop(.1)); img(c, ART.belka[3][f2], 346, 216 - hop(.7), true); img(c, ART.valera[2][f2], 104, 216 - hop(.9)); for (const q of this.list) if (!q.air && q.k !== 'sloth') img(c, ART[q.k].dance[Math.floor(b + q.ph * 2) & 1], q.x, q.y - hop(q.ph), q.x > 240);
    img(c, ART.amp[b % 1 < .3 ? 1 : 0], 166, 244); img(c, ART.amp[b % 1 < .3 ? 1 : 0], 296, 244); img(c, ART.fire[1 + ((frame >> 3) & 1)], 262, 244); drawHeroAt(c, 'b', 12 + (this.p.strum ? this.p.sn % 4 : Math.floor(b * 2) % 4), 218, 246, false, shortsK()); for (const q of this.list) if (q.k === 'sloth') img(c, ART.sloth[Math.floor(b + q.ph * 2) & 1], q.x, q.y - hop(q.ph)); drawFx(w, z);
    const n = countSloths(), min = Math.floor(Object.values(save.times || {}).reduce((a, b) => a + b, 0) / 3600), rank = n >= SLOTHS ? 'Легенда двора и гор' : n >= 28 ? 'Народный артист перевала' : n >= 14 ? 'Душа палаточного лагеря' : 'Пришёл в пустых шортах, но весёлый';
    const L = [['ТИХИЙ ЧАС ОТМЕНЁН!', '#ffd84a', 2], [`Ленивцев вернулось: ${n}/${SLOTHS}`, '#ffffff', 1], [`${this.total} ${plural(this.total, 'гость', 'гостя', 'гостей')} на вечеринке. Похмелий: ${save.falls}. Минут в пути: ${min}`, '#ffffff', 1], [rank, '#ff9ac8', 1], [keys('X играть с Аркадьевной дуэтом. ENTER в меню'), '#c4e4fb', 1]]; const i = Math.floor(this.t / 230) % L.length, y = 9; const [s, col, k] = L[this.t < 230 ? 0 : i]; text(c, s, 240, y, col, { align: 'center', scale: k, line: INK });
  },
};

// --- Главный цикл ---
function fit() { const d = window.devicePixelRatio || 1, W = innerWidth * d, H = innerHeight * d; let s = Math.min((TOUCH && innerWidth > innerHeight ? W - 296 * d : W) / VW, H / VH); if (Math.floor(s) / s > .87) s = Math.floor(s); cv.style.width = VW * s / d + 'px'; cv.style.height = VH * s / d + 'px'; }
addEventListener('resize', fit); fit();
function tick() { frame++; pad(); if (hit.m) Sound.mute(); if (fadeTo) { fade += 1 / 14; if (fade >= 1) { fadeTo(); fadeTo = null; } } else { fade = Math.max(0, fade - 1 / 14); scene.update(); } for (const k in hit) hit[k] = 0; }
function render() {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; scene.draw(); sc.drawImage(buf, 0, 0);
  if (fade > 0) { sc.fillStyle = INK; for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++) { const k = clamp(fade * 2 - (x + y) / 46, 0, 1), q = Math.round(16 * k); if (q) sc.fillRect(x * 16 + 8 - q / 2, y * 16 + 8 - q / 2, q, q); } }
}
let lastT = 0, acc = 0;
function loop(t) { acc += Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; while (acc >= DT) { tick(); acc -= DT; } render(); requestAnimationFrame(loop); }
loadHero(() => { scene = Title; Title.enter(); if (!window.__manual) requestAnimationFrame(loop); window.__ready = true; });
