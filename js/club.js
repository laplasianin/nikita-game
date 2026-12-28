// Рок-гараж: турне, свободная игра, репетиция, гитары и костюмы. Прогресс хранится отдельно от похода и не стирается вместе с ним.
const VENUE = [
  { n: 'Гараж', songs: ['ode', 'sailor', 'volt'], bis: 'chizh', crowd: 6, back: 'forest', gift: 'bolt', d: 'Шесть зрителей, из них один ёж. С чего-то надо начинать.' },
  { n: 'Двор', songs: ['whiskey', 'three', 'smoke'], bis: 'bereza', crowd: 10, back: 'night', gift: 'twin', d: 'Соседи уже в окнах. Кто-то подпевает, кто-то ищет тапок.' },
  { n: 'Клуб', songs: ['rising', 'fog', 'anvil'], bis: 'fate', crowd: 16, back: 'cave', gift: 'anvil', d: 'Подвал, неон и один туалет на всех. Настоящий рок.' },
  { n: 'Фестиваль', songs: ['green', 'hotel', 'stair'], bis: 'turca', crowd: 24, back: 'dawn', gift: 'ice', d: 'Палатки, флаги и очередь за шашлыком. Борис доволен.' },
  { n: 'Стадион «Эльбрус»', songs: ['storm', 'crowd', 'king'], bis: 'bee', crowd: 34, back: 'ice', gift: 'gold', d: 'Самая высокая сцена страны. Дышать нечем, но все поют.' },
];
const GUITARS = { wood: ['Походная', 'Своя, родная. Пахнет костром'], bolt: ['Красная молния', 'Злая, с подтяжками'], twin: ['Морская волна', 'Поёт за двоих'], anvil: ['Наковальня', 'Низкая и тяжёлая'], ice: ['Хрустальная', 'Звенит, как ледник'], gold: ['Золотой Эльбрус', 'Две гитары в одной'] };
const SUITS = { none: ['Походный', 0], rock: ['Косуха', 6], glam: ['Глэм', 14], disco: ['Диско', 22], snow: ['Снежный', 32], star: ['Легенда', 42] };
// Сохранение турне: rec[песня + сложность] = { a точность, s очки, c серия }
const TOUR = (() => {
  const KEY = 'nikita-tour'; let q = {}; try { q = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* без сохранений */ }
  const T = { rec: q.rec || {}, gtr: q.gtr || 'wood', suit: q.suit || 'none', lag: q.lag || 0, d: q.d ?? 0, seen: q.seen || {}, save() { try { localStorage.setItem(KEY, JSON.stringify({ rec: T.rec, gtr: T.gtr, suit: T.suit, lag: T.lag, d: T.d, seen: T.seen })); } catch (e) { /* без сохранений */ } },
    acc: (k, d) => (T.rec[k + d] || {}).a || 0, starsAt: (k, d) => GOALS.filter(g => T.acc(k, d) >= g).length, stars: k => Math.max(T.starsAt(k, 0), T.starsAt(k, 1), T.starsAt(k, 2)), total: () => VENUE.reduce((a, v) => a + [...v.songs, v.bis].reduce((s, k) => s + T.stars(k), 0), 0),
    bis: i => VENUE[i].songs.filter(k => T.stars(k) > 0).length >= 2, open: i => i === 0 || T.stars(VENUE[i - 1].bis) > 0, hasG: g => g === 'wood' || VENUE.some(v => v.gift === g && T.stars(v.bis) > 0), hasS: s => T.total() >= SUITS[s][1],
    look() { if (!T.hasG(T.gtr)) T.gtr = 'wood'; if (!T.hasS(T.suit)) T.suit = 'none'; LOOK.gtr = T.gtr; LOOK.suit = T.suit; Sound.gtr = T.gtr; Sound.lag = T.lag; } };
  T.look(); return T;
})();
const venueOf = k => Math.max(0, VENUE.findIndex(v => v.songs.includes(k) || v.bis === k));

// --- Сцены турне ---
const stageCache = {};
function stagePic(i) {
  if (stageCache[i]) return stageCache[i]; const cn = mkCanvas(VW, 200), x = cn.getContext('2d'), r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  if (i === 0) { // гараж: кирпич, ворота, полка с банками, шины
    r(0, 0, VW, 200, '#4a3c4c'); for (let y = 0; y < 200; y += 10) for (let q = -1; q < 25; q++) r(q * 20 + (y / 10 & 1) * 10, y, 19, 9, rnd(q * 7 + y) < .2 ? '#6a4a50' : '#5c4450'); r(118, 26, 244, 174, INK); for (let y = 28; y < 200; y += 12) { r(120, y, 240, 11, '#7a7f9a'); r(120, y, 240, 2, '#a0a6c0'); } r(14, 70, 92, 5, '#6e4427'); [['#a8e85c', 20], ['#e8417a', 36], ['#ffd84a', 50], ['#5fe0e8', 68], ['#c08a4c', 84]].forEach(([q, a]) => { r(a, 56, 11, 14, INK); r(a + 1, 58, 9, 12, q); r(a + 1, 55, 9, 3, '#c6cadd'); }); r(380, 48, 80, 54, INK); r(382, 50, 76, 50, '#e8417a'); text(x, 'РОК', 420, 60, '#ffd84a', { align: 'center', scale: 2 }); text(x, 'жив', 420, 82, '#ffffff', { align: 'center' }); for (const [a, b] of [[8, 172], [30, 180], [446, 176]]) { x.fillStyle = INK; x.beginPath(); x.arc(a + 10, b + 8, 16, 0, 7); x.fill(); x.fillStyle = '#4a4458'; x.beginPath(); x.arc(a + 10, b + 8, 7, 0, 7); x.fill(); }
  } else if (i === 2) { // клуб: тёмный кирпич, неон, колонны
    r(0, 0, VW, 200, '#1c1430'); for (let y = 0; y < 200; y += 10) for (let q = -1; q < 25; q++) if (rnd(q * 3 + y * 5) < .5) r(q * 20 + (y / 10 & 1) * 10, y, 19, 9, '#261a40'); for (const a of [100, 366]) { r(a, 0, 16, 200, INK); r(a + 2, 0, 12, 200, '#3a2a5c'); r(a + 2, 0, 3, 200, '#5a4488'); }
  } else if (i === 3) { // фестиваль: ферма, баннеры
    for (const a of [6, 462]) for (let y = 14; y < 200; y += 12) { r(a, y, 2, 12, '#3a3644'); r(a + 10, y, 2, 12, '#3a3644'); x.strokeStyle = '#5a5470'; x.beginPath(); x.moveTo(a + 1, y); x.lineTo(a + 11, y + 12); x.stroke(); } r(4, 10, 472, 12, INK); r(5, 11, 470, 10, '#5a5470'); for (let a = 8; a < 470; a += 12) { r(a, 12, 1, 8, '#2a2632'); } ['#e8417a', '#ffd84a', '#5fe0e8', '#a8e85c'].forEach((q, n) => { const a = [22, 64, 384, 426][n]; r(a, 22, 30, 84, INK); r(a + 1, 22, 28, 82, q); text(x, '♪', a + 15, 52, '#ffffff', { align: 'center', scale: 2 }); });
  } else if (i === 4) { // стадион: трибуны и мачты
    for (let s = 0; s < 7; s++) { r(0, 96 + s * 14, VW, 14, s & 1 ? '#2a2850' : '#343264'); r(0, 96 + s * 14, VW, 1, '#5a5898'); } for (const a of [24, 440]) { r(a, 20, 6, 80, '#3a3868'); r(a - 14, 6, 34, 20, INK); for (let n = 0; n < 6; n++) r(a - 11 + n % 3 * 10, 9 + (n > 2 ? 8 : 0), 7, 6, '#fff8d0'); }
  }
  return stageCache[i] = cn;
}
function drawStage(i, back, b, h) {
  c.fillStyle = '#161020'; c.fillRect(0, 196, VW, 74);
  if (i === undefined || i === null || i < 0) return drawBack(back || 'cave', 60 + frame * .1, 0, frame); if (i === 1 || i === 3 || i === 4) drawBack(VENUE[i].back, 60 + frame * .1, 0, frame); if (i !== 1) c.drawImage(stagePic(i), 0, 0);
  if (i === 0) { const a = Math.sin(frame / 40) * 6, x = 70 + a; c.fillStyle = INK; c.fillRect(70, 0, 1, 28); c.globalAlpha = .16; c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x, 34, 40, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = '#fff4a8'; c.fillRect(Math.round(x) - 3, 28, 7, 8); }
  if (i === 1) for (const [x0, w, y0] of [[-6, 108, 44], [376, 110, 30], [150, 180, 84]]) { c.fillStyle = INK; c.fillRect(x0 - 1, y0 - 1, w + 2, 170); c.fillStyle = '#3c3a62'; c.fillRect(x0, y0, w, 168); for (let y = y0 + 8, q = 0; y < 190; y += 18) for (let x = x0 + 8; x < x0 + w - 8; x += 17, q++) { const on = rnd(q * 3 + x0) < .15 + h * .8; c.fillStyle = on ? ['#ffd84a', '#ffb86a', '#fff4a8'][q % 3] : '#24223e'; c.fillRect(x, y, 10, 11); c.fillStyle = INK; c.fillRect(x + 4, y, 1, 11); if (on && rnd(q + x0) < .5) c.fillRect(x + 6, y + 5 - (Math.floor(b + q) & 1), 3, 6); } }
  if (i === 2) { const on = b % 1 < .5; text(c, 'КЛУБ', 50, 84, on ? '#ff6fa0' : '#a83a78', { align: 'center', scale: 2, line: '#4a1438' }); text(c, '«Подвал»', 424, 84, on ? '#3a9ab0' : '#5fe0e8', { align: 'center', line: '#143c4c' }); for (let q = 0; q < 26; q++) { const a = q * 2.4 + frame / 90, x = 240 + Math.cos(a) * (60 + q * 9), y = 90 + Math.sin(a * 1.3) * 80; c.globalAlpha = .12 + h * .3; c.fillStyle = LANE_COL[q & 3]; c.fillRect(Math.round(x), Math.round(y), 5, 4); } c.globalAlpha = 1; }
  if (i === 3) for (let q = 0; q < 12; q++) { const x = 20 + q * 40, wv = Math.round(Math.sin(frame / 12 + q) * 3); c.fillStyle = ['#e8417a', '#ffd84a', '#5fe0e8'][q % 3]; c.beginPath(); c.moveTo(x, 22); c.lineTo(x + 16, 22); c.lineTo(x + 8 + wv, 36); c.fill(); }
  if (i === 4) for (let q = 0; q < 150; q++) { const x = rnd(q) * VW, y = 100 + Math.floor(rnd(q + 200) * 7) * 14, on = rnd(q + 400) < .2 + h; if (!on) continue; c.fillStyle = Math.floor(b * 2 + q) % 5 ? ['#7a78c0', '#c86a98', '#c8a85c'][q % 3] : '#ffffff'; c.fillRect(Math.round(x), Math.round(y + 4 - (h > .4 ? hopY(b, rnd(q)) * .6 : 0)), 3, 4); }
}

// --- Меню ---
const BIS = 3; // на сцене три песни, четвёртая — на бис
const Club = {
  from: null, scr: 'main', sel: 0, v: 0, top: 0, MAIN: ['Турне', 'Свободная игра', 'Репетиция', 'Гитары и костюмы', 'Настройка звука'],
  ALL: VENUE.flatMap(v => [...v.songs, v.bis]),
  enter(from) { if (from !== undefined) { this.from = from; this.scr = 'main'; this.sel = 0; for (let i = 0; i < VENUE.length; i++) if (TOUR.open(i)) this.v = i; } G.w = null; G.dlg = []; G.cut = false; this.t = 0; Sound.layer(9); Sound.setDrunk(0); this.listen(); },
  to(s, sel = 0) { this.scr = s; this.sel = sel; this.t = 0; Sound.sfx.menu(); this.listen(); },
  // без игрока песня звучит целиком: можно послушать, прежде чем играть
  song() { return this.scr === 'tour' ? (this.sel <= BIS ? this.list()[this.sel] : null) : this.scr === 'free' || this.scr === 'reh' ? this.ALL[this.sel] : this.scr === 'part' ? this.pk : null; },
  listen() { const k = this.song(); Sound.play(k || 'title'); }, list() { const V = VENUE[this.v]; return [...V.songs, V.bis]; },
  rows() { return { main: 5, tour: BIS + 2, free: this.ALL.length, reh: this.ALL.length, gear: 6, part: this.pk ? Sound.SONGS[this.pk].secs.length : 0 }[this.scr]; },
  lock() { return !TOUR.open(this.v) ? 'Сначала сыграй на бис на прошлой сцене' : this.sel === BIS && !TOUR.bis(this.v) ? 'На бис зовут, когда две песни получили звезду' : ''; },
  diff(i) { TOUR.d = (i + 3) % 3; TOUR.save(); Sound.sfx.menu(); },
  play(k, o = {}) { const s = TOUR_SONGS[k], v = venueOf(k); Sound.sfx.fire(); Gig.rate0 = 0; Gig.open({ k, d: TOUR.d, title: s.n, venue: v, mode: 'tour', done: r => this.record(k, v, r), leave: () => { scene = Club; this.enter(); }, ...o }); },
  record(k, v, r) {
    if (r.fail) return; const id = k + TOUR.d, old = TOUR.rec[id] || { a: 0, s: 0, c: 0 }, was = { t: TOUR.total(), g: Object.keys(GUITARS).filter(TOUR.hasG), s: Object.keys(SUITS).filter(TOUR.hasS), bis: TOUR.bis(v), next: v < 4 && TOUR.open(v + 1) }; r.best = r.score > old.s; TOUR.rec[id] = { a: Math.max(old.a, r.acc), s: Math.max(old.s, r.score), c: Math.max(old.c, r.max) };
    const g = Object.keys(GUITARS).find(q => TOUR.hasG(q) && !was.g.includes(q)), s = Object.keys(SUITS).find(q => TOUR.hasS(q) && !was.s.includes(q)); this.gifts = [g && ['gtr', g], s && ['suit', s]].filter(Boolean); if (!was.bis && TOUR.bis(v)) { r.news = 'Публика кричит: «БИС!»'; if (this.scr === 'tour') this.sel = BIS; } else if (v < 4 && !was.next && TOUR.open(v + 1)) { r.news = 'Открыта сцена: ' + VENUE[v + 1].n; } else if (this.scr === 'tour' && this.sel < BIS && r.stars) { const nx = [1, 2].map(q => (this.sel + q) % BIS).find(q => !TOUR.stars(this.list()[q])); if (nx !== undefined) this.sel = nx; } TOUR.save();
  },
  update() {
    this.t++; if (this.gifts && this.gifts.length) { this.gt = (this.gt || 0) + 1; if (this.gt === 2) { const [k, id] = this.gifts[0]; Sound.sfx.key(); Sound.sfx.cheer(1); TOUR[k] = id; TOUR.look(); TOUR.save(); } if (this.gt > 50 && (anyOk() || hit.esc)) { this.gifts.shift(); this.gt = 0; hit.ok = hit.j = hit.x = hit.esc = 0; } return; }
    const n = this.rows(), ok = this.t > 10 && anyOk(); if (hit.esc) { Sound.sfx.menu(); if (this.scr === 'main') return this.from === 'camp' ? goto(Play, 'camp') : goto(Title); return this.scr === 'part' ? this.to('reh', this.ALL.indexOf(this.pk)) : this.to('main', { tour: 0, free: 1, reh: 2, gear: 3 }[this.scr]); }
    if (hit.up || hit.d) { this.sel = (this.sel + (hit.d ? 1 : n - 1)) % n; Sound.sfx.menu(); if (this.scr !== 'main' && this.scr !== 'gear' && this.scr !== 'part' && this.song()) this.listen(); }
    if (this.scr === 'main') { if (ok) { if (this.sel === 4) { Sound.sfx.fire(); goto(Lag, { enter: () => { scene = Club; this.enter(); } }); } else { const s = ['tour', 'free', 'reh', 'gear'][this.sel]; this.col = 0; this.to(s); } } return; }
    if (this.scr === 'tour') { if (hit.l || hit.r) { if (this.sel > BIS) return this.diff(TOUR.d + (hit.r ? 1 : 2)); const v = this.v + (hit.r ? 1 : -1); if (v >= 0 && v < 5) { this.v = v; this.sel = Math.min(this.sel, BIS - 1); Sound.sfx.menu(); this.listen(); } } if (ok) { if (this.sel > BIS) return this.diff(TOUR.d + 1); if (this.lock()) { Sound.sfx.bad(); this.no = 40; } else this.play(this.song()); } if (this.no) this.no--; return; }
    if (this.scr === 'free' || this.scr === 'reh') { if (hit.l || hit.r) this.diff(TOUR.d + (hit.r ? 1 : 2)); if (ok) { if (this.scr === 'free') this.play(this.song()); else { this.pk = this.song(); this.to('part'); } } return; }
    if (this.scr === 'part') { if (hit.l || hit.r) this.diff(TOUR.d + (hit.r ? 1 : 2)); if (ok) { const s = Sound.SONGS[this.pk].secs[this.sel]; this.play(this.pk, { mode: 'reh', from: s.from, to: s.to }); } return; }
    if (hit.l || hit.r) { this.col = 1 - (this.col || 0); Sound.sfx.menu(); } if (ok) this.wear();
  },
  wear() { const g = !this.col, id = Object.keys(g ? GUITARS : SUITS)[this.sel]; if (!(g ? TOUR.hasG(id) : TOUR.hasS(id))) { Sound.sfx.bad(); this.no = 40; return; } if (g) TOUR.gtr = id; else TOUR.suit = id; TOUR.look(); TOUR.save(); this.str = 24; if (g) { Sound.guitar(64, .5); setTimeout(() => Sound.guitar(67, .4), 170); setTimeout(() => Sound.guitar(71, .9, { chord: 1 }), 340); } else Sound.sfx.item(); },
  tap(x, y) {
    if (this.gifts && this.gifts.length) { hit.ok = 1; return; } if (y > 244 && x > 330) { hit.esc = 1; return; } const go = i => { if (i < 0 || i >= this.rows()) return; if (i === this.sel) hit.ok = 1; else { this.sel = i; Sound.sfx.menu(); if (this.song()) this.listen(); } };
    if (this.scr === 'main') return go(Math.floor((y - 76) / 24)); if (this.scr === 'tour') { if (y < 84) { const v = clamp(Math.floor(x / 96), 0, 4); if (v !== this.v) { this.v = v; this.sel = 0; Sound.sfx.menu(); this.listen(); } return; } return go(Math.floor((y - 114) / 20)); }
    if (this.scr === 'gear') { const col = x > 170 ? 1 : 0; if (x > 340) return; const i = Math.floor((y - 58) / 22); if (col !== this.col) { this.col = col; this.sel = clamp(i, 0, 5); Sound.sfx.menu(); } else go(i); return; }
    if (y > (this.scr === 'part' ? 214 : 229) && y < (this.scr === 'part' ? 238 : 250)) return this.diff(clamp(Math.floor((x - 30) / 142), 0, 2)); if (this.scr === 'part') return go(Math.floor((y - 62) / 16)); go(Math.floor((y - 28) / 10));
  },
  head(s) { text(c, s, 240, 10, '#ffd84a', { align: 'center', scale: 2, line: INK }); }, foot(s) { if (TOUCH) text(c, 'Назад', 460, 254, '#ffe9b8', { align: 'right', line: INK }); else text(c, s, 240, 254, '#c6b8e8', { align: 'center', line: INK }); },
  starRow(x, y, n) { for (let q = 0; q < 3; q++) text(c, '★', x + q * 11, y, q < n ? '#ffd84a' : '#5a5470'); },
  levels(y) { LEVEL.forEach((q, i) => { const x = 30 + i * 142, on = i === TOUR.d; c.fillStyle = INK; c.fillRect(x, y, 136, 19); c.fillStyle = on ? '#2f7a46' : '#3a3450'; c.fillRect(x + 1, y + 1, 134, 17); text(c, q.n, x + 68, y + 6, on ? '#ffffff' : '#a8a4c0', { align: 'center' }); }); },
  draw() {
    const b = Sound.beat(), k = this.song(), vi = this.scr === 'tour' ? this.v : k ? venueOf(k) : 0; drawStage(vi, null, b, .5); c.fillStyle = 'rgba(12,10,16,.68)'; c.fillRect(0, 0, VW, VH); this['d_' + this.scr](b); if (this.gifts && this.gifts.length) this.drawGift(b);
  },
  d_main(b) {
    text(c, 'РОК-ГАРАЖ', 240, 18, '#ffd84a', { align: 'center', scale: 3, line: INK }); text(c, tr('Звёзды: ') + TOUR.total() + '/' + this.ALL.length * 3, 240, 52, '#c6b8e8', { align: 'center' }); this.MAIN.forEach((s, i) => { const y = 76 + i * 24, on = i === this.sel; c.fillStyle = INK; c.fillRect(40, y, 230, 21); c.fillStyle = on ? '#e8417a' : '#3a3450'; c.fillRect(41, y + 1, 228, 19); text(c, s, 52, y + 7, on ? '#ffffff' : '#c6b8e8'); });
    wrap(['Пять сцен от гаража до Эльбруса. На каждой свои песни, бис и гитара в подарок', 'Любая песня на любой сложности', 'Любой кусок по кругу: сначала медленно, потом быстрее', 'Гитары звучат по-разному. Играть с ними можно и в походе', 'Если в наушниках звук опаздывает'][this.sel], 54).forEach((l, i) => text(c, l, 240, 212 + i * 12, '#fff4dc', { align: 'center' })); img(c, danceOf('goat', b), 320, 196); drawHeroAt(c, 'b', 12 + Math.floor(b * 2) % 4, 384, 198, false, shortsK()); this.foot('↑ ↓ выбор   ENTER дальше   ESC назад');
  },
  d_tour(b) {
    const V = VENUE[this.v], open = TOUR.open(this.v); this.head('ТУРНЕ'); c.fillStyle = '#5a5470'; c.fillRect(48, 55, 384, 2); VENUE.forEach((v, i) => { const x = 48 + i * 96, on = i === this.v, o = TOUR.open(i), done = TOUR.stars(v.bis) > 0, q = on ? 13 : 9; for (const [w, col] of [[q + 2, INK], [q, done ? '#a8e85c' : o ? '#ffd84a' : '#5a5470']]) { c.fillStyle = col; c.beginPath(); c.arc(x, 56, w + (on && b % 1 < .25 ? 1 : 0), 0, 7); c.fill(); } text(c, o ? String(i + 1) : '×', x, 52, INK, { align: 'center' }); });
    text(c, V.n, 240, 78, open ? '#ffffff' : '#a8a4c0', { align: 'center', line: INK }); wrap(V.d, 56).forEach((l, i) => text(c, l, 240, 94 + i * 11, '#c6b8e8', { align: 'center' }));
    this.list().forEach((k, i) => { const y = 114 + i * 20, on = i === this.sel, ok = open && (i < BIS || TOUR.bis(this.v)), s = TOUR_SONGS[k]; c.fillStyle = INK; c.fillRect(30, y, 420, 19); c.fillStyle = on ? '#e8417a' : '#3a3450'; c.fillRect(31, y + 1, 418, 17); text(c, i === BIS ? (ok ? tr('БИС: ') + tr(s.n) : 'БИС: ???') : s.n, 40, y + 6, ok ? '#ffffff' : '#8a84a8'); if (on && (i < BIS || ok)) text(c, s.by, 240, 220, '#fff4dc', { align: 'center' }); if (ok) { const a = TOUR.acc(k, TOUR.d); if (a) text(c, a + '%', 398, y + 6, '#ffe9b8', { align: 'right' }); this.starRow(406, y + 6, TOUR.starsAt(k, TOUR.d)); } });
    { const y = 196, on = this.sel > BIS; c.fillStyle = INK; c.fillRect(30, y, 420, 20); c.fillStyle = on ? '#e8417a' : '#2f7a46'; c.fillRect(31, y + 1, 418, 18); text(c, tr('Сложность: ') + '← ' + tr(LEVEL[TOUR.d].n) + ' →', 240, y + 6, '#ffffff', { align: 'center' }); }
    const l = this.sel <= BIS ? this.lock() : ['Тут концерт не сорвётся. Нот меньше', 'Публика может уйти!', 'Всё сам. Публика строгая'][TOUR.d]; text(c, l || tr('Награда за бис: ') + tr('гитара ') + tr(GUITARS[V.gift][0]), 240, 235, this.no && frame & 4 ? '#ffffff' : l && this.sel <= BIS ? '#ff9a9a' : '#ffd84a', { align: 'center' }); this.foot('← → сцена   ↑ ↓ песня   ENTER играть   ESC назад');
  },
  songList(b) { this.ALL.forEach((k, i) => { const y = 29 + i * 10, on = i === this.sel, s = TOUR_SONGS[k]; if (on) { c.fillStyle = '#e8417a'; c.fillRect(24, y - 1, 432, 10); } text(c, s.n, 32, y, on ? '#ffffff' : '#c6b8e8'); const a = TOUR.acc(k, TOUR.d); if (a) text(c, a + '%', 402, y, on ? '#ffe9b8' : '#8a84a8', { align: 'right' }); this.starRow(412, y, TOUR.starsAt(k, TOUR.d)); }); this.levels(230); },
  d_free(b) { this.head('Свободная игра'); this.songList(b); this.foot('↑ ↓ песня   ← → сложность   ENTER играть'); }, d_reh(b) { this.head('Что репетируем?'); this.songList(b); this.foot('↑ ↓ песня   ← → сложность   ENTER дальше'); },
  d_part() { this.head('Репетиция'); text(c, TOUR_SONGS[this.pk].n, 240, 38, '#ffffff', { align: 'center' }); const S = Sound.SONGS[this.pk]; S.secs.forEach((s, i) => { const y = 62 + i * 16, on = i === this.sel; if (on) { c.fillStyle = '#e8417a'; c.fillRect(90, y - 4, 300, 15); } text(c, (i + 1) + '. ' + tr(s.n), 100, y, on ? '#ffffff' : '#c6b8e8'); text(c, Math.round((s.to - s.from) * 240 / S.bpm) + tr(' сек'), 380, y, on ? '#ffe9b8' : '#8a84a8', { align: 'right' }); }); this.levels(217); this.foot('↑ ↓ место   ← → сложность   ENTER начать'); },
  d_gear(b) {
    this.head('Гитары и костюмы'); if (this.no) this.no--; if (this.str) this.str--; [[GUITARS, 'gtr', TOUR.hasG, 14], [SUITS, 'suit', TOUR.hasS, 186]].forEach(([L, key, has, x], q) => { text(c, q ? 'Костюмы' : 'Гитары', x + 4, 42, '#5fe0e8'); Object.keys(L).forEach((id, i) => { const y = 58 + i * 22, on = (this.col || 0) === q && i === this.sel, h = has(id); c.fillStyle = INK; c.fillRect(x, y, q ? 138 : 164, 20); c.fillStyle = on ? '#e8417a' : TOUR[key] === id ? '#2f7a46' : '#3a3450'; c.fillRect(x + 1, y + 1, q ? 136 : 162, 18); text(c, h ? L[id][0] : q ? tr('Звёзд: ') + L[id][1] : '???', x + 8, y + 6, h ? '#ffffff' : '#8a84a8'); if (TOUR[key] === id) text(c, '♪', x + (q ? 128 : 154), y + 6, '#ffd84a'); }); });
    const g = !this.col, id = Object.keys(g ? GUITARS : SUITS)[this.sel], h = g ? TOUR.hasG(id) : TOUR.hasS(id), was = { ...LOOK }; c.fillStyle = INK; c.fillRect(338, 58, 128, 130); c.fillStyle = '#8accee'; c.fillRect(340, 60, 124, 126); if (h) LOOK[g ? 'gtr' : 'suit'] = id; drawHeroAt(c, 'b', 12 + (this.str ? this.str >> 2 & 3 : Math.floor(b) & 3), 396, 184, false, shortsK()); Object.assign(LOOK, was);
    const v = VENUE.find(q => q.gift === id); text(c, h ? (g ? GUITARS[id][1] : 'Носи на здоровье. Видно и в походе') : g ? tr('Сыграй на бис. Сцена: ') + tr(v.n) : tr('Нужно звёзд: ') + SUITS[id][1] + tr('. Есть: ') + TOUR.total(), 240, 204, this.no && frame & 4 ? '#ffffff' : h ? '#fff4dc' : '#ff9a9a', { align: 'center' }); this.foot('↑ ↓ ← → выбор   ENTER взять   ESC назад');
  },
  drawGift(b) { const [k, id] = this.gifts[0], t = clamp((this.gt || 0) / 16, 0, 1); c.fillStyle = 'rgba(24,14,40,.95)'; c.fillRect(0, 0, VW, VH); if (t < 1) return; for (let i = 0; i < 16; i++) { const a = this.gt / 50 + i * .3927; c.fillStyle = i & 1 ? '#ffd84a' : '#ff6fa0'; c.fillRect(Math.round(240 + Math.cos(a) * 80) - 2, Math.round(120 + Math.sin(a) * 74) - 2, 4, 4); } text(c, k === 'gtr' ? 'НОВАЯ ГИТАРА!' : 'НОВЫЙ КОСТЮМ!', 240, 20, '#ffd84a', { align: 'center', scale: 2, line: INK }); drawHeroAt(c, 'b', 12 + Math.floor(b * 2) % 4, 238, 170, false, shortsK()); text(c, k === 'gtr' ? GUITARS[id][0] : SUITS[id][0], 240, 200, '#ffffff', { align: 'center', scale: 2, line: INK }); text(c, k === 'gtr' ? GUITARS[id][1] : 'Носи на здоровье. Видно и в походе', 240, 226, '#ff9ac8', { align: 'center' }); if (frame & 16) text(c, keys('ENTER дальше'), 240, 246, '#a8e85c', { align: 'center' }); },
};

// --- Выступления на привалах: короткий кусок песни прямо в походе. Хорошо сыграл — местные пляшут, а ты полон сил ---
const Busk = {
  SONG: { m1: ['volt', 'c'], m2: ['bereza', 't'], c1: ['king', 'v'], c2: ['smoke', 'v'], i1: ['stair', 'c'], i2: ['ode', 'v'], d1: ['fog', 'c'], n1: ['three', 'c'] },
  seen: id => !!(save.busk && save.busk[id]),
  // Колонка встаёт на ровное место у одного из костров
  place(w) {
    if (!this.SONG[w.lid]) return; const fires = w.ents.filter(e => e.type === 'fire'), order = [...fires.slice(1), ...fires.slice(0, 1)]; for (const far of [66, 40]) for (const f of order) for (const d of [4, -4, 5, -5, 3, -3, 6, -6, 7, 8]) {
      const x = f.x + d * T, y = f.y, cx = Math.floor(x / T), cy = Math.floor((y + 2) / T); if ([-1, 0, 1].every(i => cellAt(w, cx + i, cy) === SOLID && cellAt(w, cx + i, cy - 1) === 0 && cellAt(w, cx + i, cy - 2) === 0 && cellAt(w, cx + i, cy - 3) === 0) && !w.ents.some(e => e !== f && e.type !== 'pick' && e.type !== 'bush' && Math.abs(e.x - x) < (e.type === 'sign' || e.type === 'npc' || FOE[e.type] ? far : far > 50 ? 28 : e.type === 'mush' || e.type === 'say' ? 0 : 20) && Math.abs(e.y - y) < 70)) { w.ents.push({ type: 'busk', x, y, hx: x, hy: y, t: 0 }); return; }
    }
  },
  go(e) {
    const w = G.w, [k, part] = this.SONG[w.lid], s = Sound.SONGS[k].secs.find(q => q.id === part), back = f => goto({ enter: () => { scene = Play; for (const q in held) held[q] = 0; Sound.play(w.song); w.beat = Sound.beat(); f && f(); } }); Sound.sfx.fire();
    Gig.open({ k, d: TOUR.d, title: TOUR_SONGS[k].n, back: w.theme, mode: 'busk', from: s.from, to: s.to, leave: () => back(), done: r => back(() => this.pay(e, r)) });
  },
  pay(e, r) {
    const w = G.w, id = w.lid, p = G.p, first = !this.seen(id); if (r.acc < 50) { float(w, p.x, p.y - 96, 'Точность ' + r.acc + '%. Нужно 50%!', '#ff9a9a', 130); return; } const n = first ? 10 + r.stars * 5 : 0; (save.busk = save.busk || {})[id] = Math.max(this.seen(id) ? save.busk[id] : 0, r.stars); save.picks += n; G.hp = G.maxHp(); G.flasks = Math.max(G.flasks, 1); store();
    for (const q of w.ents) if (FOE[q.type] && !q.charm && Math.abs(q.x - e.x) < 460) { q.need = 0; charm(q, w, 9); } Sound.sfx.win(); Sound.sfx.cheer(1); float(w, p.x, p.y - 96, n ? 'Местные в восторге! +' + n : 'Местные в восторге!', '#ffd84a', 130); burst(w, p.x, p.y - 40, 40, ['#ffd84a', '#ff6fa0', '#5fe0e8'], 3.4);
  },
};
