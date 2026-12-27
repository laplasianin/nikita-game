// Уровни собираются «курсором»: идём слева направо, меняя высоту, и вешаем объекты относительно последнего куска земли.
const T = 16, SOLID = 1, PLAT = 2, SPIKE = 3, HALLU = 4, BEAT_A = 5, BEAT_B = 6, BRIDGE = 7, CRUMB = 8, CRACK = 9, DOOR = 10, GATE = 11, SW_A = 12, SW_B = 13, AIR = 99;
class Lvl {
  constructor(theme, song, title, time) { Object.assign(this, { theme, song, title, time }); this.x = 0; this.y = 0; this.cols = []; this.ops = []; this.ents = []; this.ceil = 0; this.sx = 0; this.sloths = 0; this.zones = []; }
  // кусок земли шириной w со ступенькой dy (минус — вверх)
  go(w, dy = 0) { this.y += dy; this.sx = this.x; for (let i = 0; i < w; i++) this.cols.push({ y: this.y, c: this.ceil ? this.y - this.ceil : null }); this.x += w; return this; }
  gap(w) { this.sx = this.x; for (let i = 0; i < w; i++) this.cols.push({ gap: 1, y: this.y, c: this.ceil ? this.y - this.ceil : null }); this.x += w; return this; }
  tiles(t, dx, dy, w, h = 1, extra) { this.ops.push([t, this.sx + dx, this.y + dy, w, h, extra]); return this; }
  plat(dx, dy, w) { return this.tiles(PLAT, dx, dy, w); }
  block(dx, dy, w, h = 1) { return this.tiles(SOLID, dx, dy, w, h); }
  spikes(dx, w) { return this.tiles(SPIKE, dx, -1, w); }
  hallu(dx, dy, w) { return this.tiles(HALLU, dx, dy, w); }
  beat(dx, dy, w, ph) { return this.tiles(ph ? BEAT_B : BEAT_A, dx, dy, w); }
  // кристалл + мост, который он включает
  crystal(dx, dy, bx, by, bw) { const id = this.ents.filter(e => e.type === 'crystal').length + 1; this.e('crystal', dx, dy, { id }); return this.tiles(BRIDGE, bx, by, bw, 1, id); }
  e(type, dx, dy = 0, o = {}) { this.ents.push({ type, tx: this.sx + dx, ty: this.y + dy, ...o }); return this; }
  sloth(dx, dy) { return this.e('sloth', dx, dy, { id: this.sloths++ }); }
  spring(dx, dy = 0, pow) { return this.e('spring', dx, dy, { pow }); }
  crumb(dx, dy, w) { return this.tiles(CRUMB, dx, dy, w); }
  cspikes(dx, w) { return this.tiles(SPIKE, dx, 1 - this.ceil, w); } // шипы под потолком
  hole(dx, w) { for (let i = 0; i < w; i++) this.cols[this.sx + dx + i].c = null; return this; } // дыра в потолке
  flip(dx, to, dy = to < 0 ? 0 : 4 - this.ceil) { return this.e('flip', dx, dy, { to }); }
  meat(dx, dy) { return this.e('meat', dx, dy); }
  // песенные врата: стена до неба с проёмом, который открывают три удара в такт
  gate(dx) { return this.tiles(SOLID, dx, -16, 1, 12).tiles(GATE, dx, -4, 1, 4).e('gate', dx - 3); }
  // тайник под треснувшим полом: пробить можно только ударом оземь
  cellar(dx, w = 9) { this.tiles(AIR, dx, 2, w, 5).tiles(CRACK, dx + 1, 0, 3, 2).tiles(PLAT, dx + 1, 4, 2).meat(dx + w - 2, 7); for (let i = 0; i < 3; i++) this.e('pick', dx + 4 + i, 6); return this; }
  say(dx, who, text) { return this.e('say', dx, 0, { who, text }); }
  sign(dx, text) { return this.e('sign', dx, 0, { text }); }
  zone(kind, w0, w1, o = {}) { this.zones.push({ kind, x0: (this.sx + w0) * T, x1: (this.sx + w1) * T, ...o }); return this; }
  build(auto = true) {
    if (auto) this.autoCoins();
    let min = 1e9, max = -1e9; for (const c of this.cols) { min = Math.min(min, c.y, c.c ?? 1e9); max = Math.max(max, c.y); } for (const o of this.ops) min = Math.min(min, o[2]);
    const off = 14 - min, W = this.cols.length, H = max + off + 14, g = new Uint8Array(W * H), id = new Uint8Array(W * H), ref = [], kill = [], killTop = [], tall = [];
    this.cols.forEach((c, x) => {
      const y = c.y + off; ref.push(y * T); if (!c.gap) for (let r = y; r < H; r++) g[r * W + x] = SOLID; if (c.c !== null) for (let r = 0; r <= c.c + off; r++) g[r * W + x] = SOLID;
      tall.push(c.c !== null && c.y - c.c > 16); let n = x; while (n < W - 1 && this.cols[n].gap) n++; kill.push((c.gap ? Math.max(c.y, this.cols[n].y) + 9 : c.y + 14) * T + off * T); killTop.push(this.ceil ? (c.y - 20 + off) * T : -1e9);
    });
    for (const [t, x, y, w, h, extra] of this.ops) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (y + off + j) * W + x + i; if (x + i >= W || x + i < 0) continue; if (t === AIR) g[k] = 0; else if (g[k] !== SOLID || t === SOLID || t === CRACK) { g[k] = t; id[k] = extra || i % 2; } }
    const ents = this.ents.map(e => ({ ...e, x: e.tx * T + 8, y: (e.ty + off) * T }));
    return { theme: this.theme, song: this.song, title: this.title, time: this.time, W, H, g, id, ref, kill, killTop, tall, ents, zones: this.zones, slothTotal: this.sloths };
  }
  // медиаторы: дуги над ямами и кучки на ровных местах
  autoCoins() {
    const put = (tx, ty) => { if (!this.ents.some(e => Math.abs(e.tx - tx) < 1.5 && Math.abs(e.ty - ty) < 2.5) && !this.ops.some(o => o[0] !== AIR && tx >= o[1] && tx < o[1] + o[3] && ty > o[2] && ty <= o[2] + o[4])) this.ents.push({ type: 'pick', tx, ty }); };
    for (let x = 1; x < this.cols.length - 1; x++) {
      if (this.cols[x].gap && !this.cols[x - 1].gap) { let n = 0; while (this.cols[x + n] && this.cols[x + n].gap) n++; const m = Math.min(5, n + 1); for (let i = 0; i < m; i++) put(x + (i + .5) * n / m - .5, this.cols[x - 1].y - 3 - Math.round(Math.sin((i + .5) / m * Math.PI) * 1.5)); }
      else if (!this.cols[x].gap && x % 11 === 6) for (let i = 0; i < 3; i++) if (this.cols[x + i] && !this.cols[x + i].gap && this.cols[x + i].y === this.cols[x].y) put(x + i, this.cols[x].y - (rnd(x) > .5 ? 0 : 2));
    }
  }
}

function level1() {
  const L = new Lvl('meadow', 'meadow', 'Предгорье', '09:00');
  L.go(20).e('tent', 3).e('spawn', 6).sign(11, '← → идти. ПРОБЕЛ прыгать: чем дольше держишь, тем выше');
  L.go(7, -1).go(7, -2).e('bush', 3).go(6, 1).gap(3).go(12).plat(4, -4, 4).sloth(5.5, -4).say(2, 'nik', 'Один уже тут! Эй, ты с моих шорт!');
  L.go(20, 1).sign(3, '[X] ударить по струнам. Кто услышал, тот пляшет').e('goat', 13, 0, { a: 4, b: 3 });
  // пляшущий козёл — батут
  L.go(10).sign(1, 'Пляшущий козёл пружинит лучше батута').e('goat', 6, 0, { a: 3, b: 1 });
  L.go(12, -6).e('fire', 3).e('bush', 9).sign(6, 'Бей по струнам, когда нота внизу экрана вспыхнет: волна будет больше');
  L.gap(3).go(8, -1).e('goat', 4, 0, { a: 2, b: 2 }).gap(4).go(6, 1).gap(3).plat(0, -3, 3).sloth(1, -7);
  L.go(18, 1).e('dush', 13).say(4, 'dush', 'Гражданин! С гитарой в горах НЕ ПОЛОЖЕНО!').plat(6, -3, 4);
  L.go(10, -2).e('bottle', 4).sign(6, '[C] глотнуть бальзама. Всё, что мерещится, станет настоящим');
  L.gap(17).hallu(1, -1, 4).hallu(6, -2, 4).hallu(11, -2, 4).sloth(13, -5);
  L.go(20, -1).e('fire', 4).cellar(9).say(6, 'nik', 'Розовые ленивцы держали меня за ноги. Нормально.');
  // ступени наверх: гора начинается
  L.go(5, -3).go(5, -3).e('dush', 3).go(8, -3).e('goat', 4, 0, { a: 3, b: 3 }).go(9, -7).e('bottle', 6).plat(-5, 3, 3);
  L.gap(4).go(6).spikes(2, 2).go(6, -2).gap(5).go(12, 1).e('goat', 6, 0, { a: 4, b: 4 }).hallu(3, -5, 4).hallu(8, -8, 4).sloth(9.5, -8);
  L.go(8).e('pickle', 4).gap(4).plat(1, -2, 2).go(16, -1).e('dush', 6).e('goat', 12, 0, { a: 3, b: 2 }).plat(8, -4, 4);
  L.go(8, -3).gap(9).plat(1, -1, 2).plat(5, -3, 3).go(10, -4).e('fire', 3).sloth(8, 0);
  L.go(22, 1).e('goat', 5, 0, { a: 3, b: 2 }).e('goat', 10, 0, { a: 2, b: 3 }).say(13, 'nik', 'О, пещера. И комбик. Кто оставляет комбик у пещеры?').e('exit', 18);
  return L.build();
}

function level2() {
  const L = new Lvl('cave', 'cave', 'Пещера без каски', '18:00'); L.ceil = 12;
  L.go(16).e('spawn', 4).e('mush', 8).sign(10, 'Темно? Играй. Звук освещает стены').go(8, -1).e('mush', 5).go(10, -1).e('bat', 5, -3).e('mush', 8);
  L.go(12).e('stal', 4, -11).e('stal', 7, -11).e('stal', 9, -11).go(5, 2).e('bat', 3, -4).sloth(1, -7);
  L.go(8).e('mush', 1).sign(3, 'Кристаллы любят минор. Сыграй рядом').gap(13).crystal(-2, 0, 0, 0, 13).sloth(6, -3);
  L.go(22).e('fire', 3).e('dush', 9).cellar(12).say(5, 'dush', 'Стоять! В пещеру только В КАСКЕ и по записи!');
  // блоки, живущие в ритме музыки
  L.go(6, -2).sign(2, 'Блоки слушают барабан: меняются каждые 4 доли').gap(22).beat(1, 0, 4, 0).beat(6, -1, 4, 1).beat(11, -2, 4, 0).beat(16, -2, 5, 1).sloth(13, -5);
  L.go(9, -2).e('fire', 3).e('bottle', 6);
  // шахта вверх на пляшущих мышах
  L.ceil = 34; L.go(16).sign(1, 'Мыши тоже умеют плясать. И пружинить').e('bat', 6, -3, { still: 1 }).plat(10, -7, 4).e('bat', 8, -10, { still: 1 }).plat(2, -14, 4).e('mush', 13, -7).e('bat', 9, -17, { still: 1 }).plat(12, -20, 4).sloth(3, -14);
  L.ceil = 12; L.go(12, -22).e('fire', 3).say(5, 'nik', 'Голова кружится. То ли высота, то ли бальзам.').e('bottle', 9);
  L.gap(15).hallu(1, 0, 4).beat(6, -1, 3, 0).hallu(10, -2, 4).go(8, -1).e('dush', 5).e('pickle', 2);
  L.go(12).e('stal', 2, -11).e('stal', 5, -11).spikes(3, 1).e('stal', 9, -11).go(6, 2).e('bat', 3, -4);
  L.gap(24).crystal(-2, 0, 0, 0, 7).beat(8, -1, 4, 1).beat(13, -2, 4, 0).hallu(18, -3, 4).sloth(19.5, -5).e('bat', 17, -6);
  L.go(10, -1).e('fire', 3).e('bat', 7, -4).go(18, -1).e('mush', 3).e('dush', 8).e('mush', 12).say(10, 'nik', 'Холодом тянет. И кто-то поёт йодлем.').e('exit', 14);
  return L.build();
}

function level3() {
  const L = new Lvl('ice', 'ice', 'Ледник', '21:00');
  L.go(18).e('spawn', 5).e('snowpine', 2).say(8, 'nik', 'В шортах на ледник. Классика.').e('snowpine', 13).go(8, -1).go(8, -2).e('ice', 3, -9);
  L.go(16, 1).e('yeti', 10).sign(2, 'Йети глуховат: бей по струнам несколько раз. Зато пружинит до небес').go(8, -7).e('fire', 3).e('bottle', 6);
  L.gap(20).e('gondola', 4, -1, { dx: 48, dy: 0, per: 300 }).e('gondola', 14, -2, { dx: 40, dy: 24, per: 260 }).sloth(9.5, -7);
  L.go(10, -2).sign(2, 'Ветер дует порывами. Стой и жди или прыгай вместе с ним').zone('wind', 6, 40, { dir: 1 });
  L.gap(5).go(4).gap(6).sloth(3, -5).go(4, -1).gap(6).go(6, 1).spikes(3, 1).go(8, -2).e('fire', 4);
  L.go(16, 0).cellar(4).go(12, -1).e('ice', 3, -9).e('ice', 6, -9).e('ice', 9, -9).sloth(6.5, -4).go(16, -1).e('yeti', 9).plat(4, -4, 3).e('pickle', 5, -4);
  L.go(6, -6).e('bottle', 2).gap(18).hallu(1, -1, 4).hallu(6, -3, 4).e('gondola', 13, -4, { dx: 32, dy: 40, per: 280 }).sloth(7.5, -7);
  L.go(10, -5).e('fire', 3).e('dush', 7).say(4, 'dush', 'ТСС! Не шуметь! ЛАВИНООПАСНО!').go(18).sign(2, 'НЕ ШУМЕТЬ! ЛАВИНА! Ни в коем случае не трогать козла').sign(9, 'Памятка наезднику. Камни: короткий прыжок. Ямы: длинный').e('ridegoat', 15);
  // побег от лавины верхом на козле
  L.sx = L.x; const r0 = L.x; const seg = [[26, 0, [16]], 4, [18, 1, [9]], 5, [22, -1, [7, 14]], 5, [15, 1, [6]], 6, [24, 1, [7, 15]], 5, [12, -1, []], 6, [24, 1, [7, 16]], 5, [20, 1, [12]]];
  for (const s of seg) { if (typeof s === 'number') L.gap(s); else { L.go(s[0], s[1]); for (const r of s[2]) L.e('rock', r); if (s[0] === 15) L.sloth(4, -4); } }
  L.go(24, 0).e('rideend', 6).e('snowpine', 10).e('fire', 13).say(12, 'nik', 'Козёл, ты лучший. Приходи на вечеринку.').e('exit', 20);
  const lv = L.build(); lv.rideStart = r0 * T; return lv;
}

// --- Тихая роща ---
function levelForest() {
  const L = new Lvl('forest', 'forest', 'Роща Тихая-Но-Не-Очень', '14:00');
  L.go(18).e('spawn', 4).sign(9, 'Ёж сверху колючий. Сначала музыка, потом прыжки').go(14, -1).e('ezh', 8, 0, { a: 5, b: 4 });
  L.go(9, -2).sign(2, 'Рыжий гриб пружинит всегда. Уже наплясался').spring(6).go(12, -8).e('muh', 6);
  L.gap(17).crumb(1, -1, 3).crumb(6, -2, 3).crumb(11, -2, 4).sloth(7, -5).go(14, -1).e('fire', 3).e('muh', 8).e('ezh', 11, 0, { a: 2, b: 2 });
  L.go(22, 1).sign(1, 'Лесопилка. Пилы музыку не любят: обходи').e('saw', 7, -1, { dx: 34, per: 170 }).e('saw', 15, -3, { dy: 40, per: 150 }).plat(10, -4, 3).e('pickle', 19);
  L.go(16).sign(2, 'Песенные врата. Три удара В ТАКТ подряд').gate(10).e('bottle', 13);
  L.gap(4).go(6, -1).e('muh', 3, 0, { a: 1, b: 1 }).gap(5).go(6, -1).e('rat', 3, 0, { a: 2, b: 2 }).gap(5).crumb(1, -3, 3).sloth(2, -6);
  L.go(14, 1).e('fire', 2).spring(6).plat(8, -8, 4).spring(10, -8).plat(2, -15, 3).sloth(3, -15).go(12, -14).e('ezh', 7, 0, { a: 4, b: 3 });
  L.gap(14).crumb(1, -1, 3).plat(6, -2, 2).crumb(10, -3, 3).e('saw', 5, -2, { dy: 46, per: 130 }).e('saw', 9, -3, { dy: 46, per: 130, ph: 3 });
  L.go(20, -2).e('fire', 3).cellar(9).e('dush', 6).go(12, 1).e('muh', 4).e('muh', 8);
  L.gap(18).hallu(1, -1, 4).crumb(7, -2, 3).hallu(12, -4, 4).sloth(13.5, -7).e('bat', 9, -7).go(10, -3).e('rat', 5, 0, { a: 4, b: 4 });
  L.go(8, 2).e('saw', 4, -1, { dx: 40, per: 140 }).go(10, 1).spring(5).gap(4).go(26, -5).e('goat', 7).e('ezh', 13, 0, { a: 3, b: 3 }).sloth(10, -4).say(17, 'nik', 'Там впереди что-то тарахтит. И пахнет регламентом.').e('exit', 22);
  return L.build();
}

// --- Страна Похмелья: гравитация по настроению ---
function levelDream() {
  const L = new Lvl('dream', 'dream', 'Страна Похмелья', '??:??'); L.ceil = 11;
  L.go(16).e('spawn', 4).say(6, 'nik', 'Я прилёг на минутку. Почему небо смотрит на меня?').sign(9, 'Портал меняет пол и потолок. Наверху всё как внизу').flip(13, -1);
  L.gap(16).sloth(8, -8).go(14).flip(3, 1).sign(8, 'Чёртик стесняется. Отвернись, дождись и бей').e('imp', 12, -3);
  L.go(8).e('fire', 3).go(24).flip(1, -1).spikes(4, 15).cspikes(9, 3).e('muh', 21).flip(21, 1).sloth(15, -8);
  L.go(8).e('fire', 3).e('bottle', 5).go(27).flip(1, -1).spikes(4, 19).hole(7, 4).hole(15, 5).flip(24, 1).e('imp', 13, -5).sloth(17, -13);
  L.go(18).e('bottle', 3).e('imp', 5, -3).e('imp', 10, -5).cellar(7).e('dush', 15);
  L.gap(21).hallu(1, -1, 4).e('flip', 7, -3, { to: -1 }).flip(14, 1).hallu(16, -1, 4).sloth(11, -7).e('bat', 11, -4);
  L.go(8, -1).e('fire', 3).e('pickle', 6);
  L.go(34).flip(3, -1).spikes(5, 5).flip(10, 1).cspikes(12, 5).flip(17, -1).spikes(19, 5).flip(24, 1).cspikes(26, 5).e('saw', 14, -1, { dx: 0, dy: 0 }).e('imp', 30, -4);
  L.go(14).beat(3, -4, 3, 0).beat(8, -6, 3, 1).sloth(9, -8).e('ezh', 10, 0, { a: 4, b: 3 }).go(9).e('fire', 2);
  L.gap(12).flip(1, -1, -1).cspikes(5, 3).e('saw', 3.5, -9, { dy: 0 }).go(8).flip(2, 1).e('muh', 6);
  L.go(26).e('imp', 8, -4).e('imp', 14, -4).e('goat', 12).say(17, 'nik', 'Белочка? Настоящая? Или та самая?').e('exit', 22);
  return L.build();
}

// --- Последний подъём: экзамен на все способности ---
function levelSummit() {
  const L = new Lvl('night', 'summit', 'Последний подъём', '22:30');
  L.go(16).e('spawn', 4).sign(9, 'Дальше только с разбега: прыжок, прыжок, РЫВОК').gap(13).sloth(6, -6).go(8).e('fire', 3);
  L.go(9).sign(1, 'Ледорубы: прыгай от стены к стене').block(3, -16, 2, 13).go(16, -14).e('fire', 3).e('yeti', 11);
  L.gap(15).plat(6, -2, 2).e('saw', 3, -3, { dy: 50, per: 140 }).e('saw', 11, -3, { dy: 50, per: 140, ph: 2 }).go(18, -1).e('vent', 4).e('vent', 7, 0, { ph: 2 }).e('vent', 10).e('vent', 13, 0, { ph: 2 }).e('pickle', 16).sloth(10, -6);
  L.go(8).e('fire', 3).gap(27).beat(4, -1, 3, 0).beat(12, -2, 3, 1).beat(20, -3, 3, 0).e('bat', 9, -6).go(12, -2).e('babka', 7);
  L.go(5).zone('wind', 0, 46, { dir: -1 }).gap(9).go(4).gap(9).crumb(4, -1, 2).go(5, -1).e('rat', 2, 0, { a: 1, b: 2 }).gap(9).go(8, -1).e('fire', 4).sloth(1, -7);
  L.go(10).block(3, -21, 2, 18).e('bat', 7, -12, { still: 1 }).go(20, -19).e('fire', 2).cellar(9).e('ezh', 6, 0, { a: 2, b: 2 });
  L.gap(26).crumb(6, 0, 2).crumb(13, -2, 2).crumb(20, -3, 2).e('imp', 14, -7).sloth(13.5, -6).go(16, -2).e('dush', 8).e('dush', 12);
  L.go(16).gate(9).e('fire', 13).go(6).gap(20).e('gondola', 5, -1, { dx: 40, dy: 0, per: 200 }).e('gondola', 14, -3, { dx: 30, dy: 30, per: 170 }).e('saw', 10, -4, { dy: 40, per: 120 });
  L.go(12, -4).e('yeti', 7).go(9).block(3, -13, 2, 10).go(10, -12).e('ezh', 6, 0, { a: 3, b: 2 }).sloth(4, -4);
  L.go(26, 1).e('goat', 6).e('muh', 11).say(15, 'nik', 'Тишина такая, что слышно, как гора храпит. Сейчас исправим.').e('exit', 22);
  return L.build();
}

// --- Уровни из комнат 30x17. Комната — список [символ, x, y, ширина, высота]; open: L R U D — проёмы, u d — без потолка/пола ---
const RTILE = { '#': SOLID, '=': PLAT, '^': SPIKE, h: HALLU, a: BEAT_A, b: BEAT_B, '%': CRUMB, X: CRACK, D: DOOR, G: GATE, 1: SW_A, 2: SW_B, '.': 0 };
const RENT = { '@': 'spawn', o: 'pick', S: 'sloth', K: 'key', F: 'fire', B: 'bottle', P: 'pickle', E: 'exit', M: 'meat', C: 'chest', T: 'lever', y: 'lever', e: 'ezh', r: 'rat', t: 'bat', d: 'dush', w: 'babka', i: 'imp', v: 'vent', m: 'mush', s: 'saw', q: 'barrels', n: 'sign', N: 'say', g: 'gate', Y: 'yeti', U: 'muh', '*': 'spring' };
function fromRooms(theme, song, title, time, grid, rooms, extra = {}) {
  const GW = grid[0].length, GH = grid.length, W = GW * 30, H = GH * 17, g = new Uint8Array(W * H), id = new Uint8Array(W * H), ents = []; let sloths = 0;
  const set = (x, y, t, i = 0) => { if (x >= 0 && y >= 0 && x < W && y < H) { g[y * W + x] = t; id[y * W + x] = i; } };
  grid.forEach((row, ry) => row.forEach((name, rx) => {
    const X = rx * 30, Y = ry * 17, R = rooms[name], o = R ? R[0] : ''; for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++) if (!R || x === 0 || x === 29 || (y === 0 && !o.includes('u')) || (y > 14 && !o.includes('d'))) set(X + x, Y + y, SOLID); if (!R) return;
    if (o.includes('L')) for (const y of [12, 13, 14]) set(X, Y + y, 0); if (o.includes('R')) for (const y of [12, 13, 14]) set(X + 29, Y + y, 0);
    for (let x = 13; x < 17; x++) { if (o.includes('U')) set(X + x, Y, 0); if (o.includes('D')) { set(X + x, Y + 15, PLAT); set(X + x, Y + 16, 0); } }
  }));
  grid.forEach((row, ry) => row.forEach((name, rx) => { if (!rooms[name]) return; const X = rx * 30, Y = ry * 17; for (const [ch, x, y, w = 1, h = 1, ex] of rooms[name].slice(1)) {
    if (RTILE[ch] !== undefined) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(X + x + i, Y + y + j, RTILE[ch], i % 2); continue; }
    for (let i = 0; i < w; i++) { const e = { type: RENT[ch], x: (X + x + i) * T + 8, y: (Y + y + 1) * T, ...ex }; if (ch === 'S') e.id = sloths++; if (ch === 't') e.still = 1; if (ch === 'T') e.far = 1; if (ch === 's') e.y -= 8; ents.push(e); }
  } }));
  return { theme, song, title, time, W, H, g, id, ref: new Array(W).fill(1e9), kill: new Array(W).fill((H + 3) * T), killTop: new Array(W).fill(-1e9), ents, zones: [], slothTotal: sloths, rooms: true, ...extra };
}

// --- Винный погреб: вино поднимается ---
function levelCellar() {
  const R = {
    S: ['R', ['@', 3, 6], ['#', 1, 7, 28, 2], ['X', 13, 7, 3, 2], ['n', 9, 6, 1, 1, { text: 'Каска Валерия: в прыжке жми ВНИЗ. Пол проломится' }], ['S', 25, 6], ['o', 18, 6, 4], ['r', 20, 6], ['m', 6, 14], ['o', 20, 14, 5], ['r', 22, 14], ['N', 26, 14, 1, 1, { who: 'nik', text: 'Пахнет «Изабеллой» шестьдесят восьмого. И она... поднимается?!' }]],
    A: ['Lu', ['F', 4, 14], ['r', 16, 14], ['=', 8, 11, 6], ['=', 17, 8, 6], ['=', 8, 4, 6], ['=', 17, 1, 6], ['o', 18, 7, 4], ['o', 9, 3, 4]],
    B: ['ud', ['=', 8, 15, 6], ['%', 17, 12, 5], ['=', 8, 8, 6], ['r', 10, 7, 1, 1, { a: 2, b: 2 }], ['%', 17, 4, 5], ['=', 8, 1, 6], ['=', 25, 10, 3], ['S', 26, 9], ['o', 18, 11, 3], ['o', 18, 3, 3]],
    C: ['ud', ['=', 17, 15, 6], ['#', 1, 12, 14], ['q', 2, 11, 1, 1, { dir2: 1, per: 170 }], ['=', 18, 8, 6], ['#', 1, 5, 15], ['q', 2, 4, 1, 1, { dir2: 1, per: 150 }], ['=', 19, 3, 4], ['=', 23, 0, 4], ['=', 25, 7, 3], ['S', 26, 6], ['o', 7, 11, 5], ['o', 6, 4, 5]],
    G: ['ud', ['#', 7, 15, 13, 2], ['F', 10, 14], ['B', 14, 14], ['P', 18, 14], ['a', 17, 11, 6], ['b', 8, 7, 6], ['a', 17, 3, 6], ['b', 8, 0, 6], ['o', 9, 6, 4], ['o', 18, 2, 4]],
    H: ['ud', ['=', 16, 15, 6], ['h', 8, 11, 6], ['h', 16, 7, 6], ['=', 8, 3, 6], ['%', 17, 0, 5], ['=', 3, 7, 3], ['S', 4, 6], ['t', 13, 8], ['o', 9, 10, 4], ['o', 17, 6, 4]],
    I: ['ud', ['=', 8, 15, 6], ['=', 17, 12, 5], ['=', 9, 9, 5], ['=', 17, 6, 5], ['=', 9, 3, 5], ['=', 17, 0, 5], ['s', 14, 10, 1, 1, { dy: 26, per: 130 }], ['s', 15, 4, 1, 1, { dy: 26, per: 120 }], ['=', 25, 4, 3], ['M', 26, 3], ['o', 18, 5, 3]],
    J: ['d', ['=', 8, 15, 6], ['=', 17, 12, 6], ['#', 1, 8, 12], ['S', 3, 7], ['d', 6, 7], ['#', 15, 5, 14], ['F', 18, 4], ['E', 25, 4]],
  };
  return fromRooms('cellar', 'cellar', 'Винный погреб', '19:20', [['#', 'J'], ['#', 'I'], ['#', 'H'], ['#', 'G'], ['#', 'C'], ['#', 'B'], ['S', 'A']], R, { tower: true, flood: { trigger: (6 * 17 + 9) * T, speed: .4, col: ['#c02850', '#8a1c40', '#ff7a9a'] } });
}

// --- Санаторий «Вершина»: данжен с ключами ---
function levelSanat() {
  const R = {
    E: ['R', ['@', 3, 14], ['n', 8, 14, 1, 1, { text: 'Санаторий «Вершина». Ключи у завхоза. Завхоз на обходе' }], ['=', 11, 11, 5], ['o', 11, 10, 4], ['w', 21, 14, 1, 1, { a: 4 }], ['X', 24, 15, 3, 2], ['m', 12, 14]],
    F: ['LRUD', ['F', 3, 14], ['=', 4, 11, 4], ['=', 12, 8, 6], ['=', 20, 5, 4], ['=', 13, 2, 4], ['D', 28, 12, 1, 3], ['n', 23, 14, 1, 1, { text: 'Процедурная. Заперто. Ключ наверху, у часов' }], ['n', 8, 14, 1, 1, { text: 'ВНИЗ + прыжок: спуститься сквозь тонкий пол' }], ['t', 24, 8], ['o', 13, 7, 4], ['r', 20, 14, 1, 1, { a: 2, b: 2 }]],
    J: ['UR', ['=', 5, 11, 4], ['=', 12, 7, 6], ['=', 13, 3, 4], ['C', 3, 14], ['w', 8, 14, 1, 1, { a: 3 }], ['v', 17, 14], ['v', 20, 14, 1, 1, { ph: 2 }], ['v', 23, 14], ['1', 28, 12, 1, 3], ['P', 26, 14], ['o', 6, 10, 2]],
    K: ['LR', ['^', 6, 14, 13], ['=', 3, 11, 3], ['%', 8, 9, 3], ['=', 14, 6, 6], ['s', 12, 7, 1, 1, { dy: 38, per: 140 }], ['#', 21, 6, 8], ['G', 21, 1, 1, 5], ['g', 18, 5], ['K', 25, 5], ['F', 22, 14], ['=', 20, 11, 3], ['o', 24, 5]],
    L: ['L', ['^', 7, 14, 20], ['%', 6, 11, 3], ['a', 12, 10, 3], ['b', 18, 8, 3], ['=', 24, 6, 4], ['S', 25, 5], ['i', 15, 5], ['=', 3, 5, 3], ['o', 3, 4, 3]],
    B: ['DL', ['=', 6, 11, 4], ['=', 11, 6, 7], ['#', 22, 1, 1, 3], ['#', 22, 5, 7], ['T', 25, 4], ['1', 1, 12, 1, 3], ['n', 20, 14, 1, 1, { text: 'Рычаг за стеклом. Долети до него молнией: держи [X] и отпусти' }], ['i', 5, 4], ['e', 24, 14, 1, 1, { a: 3, b: 3 }]],
    A: ['R', ['^', 7, 14, 15], ['=', 22, 11, 3], ['a', 16, 9, 4], ['b', 10, 7, 4], ['#', 1, 5, 6], ['K', 2, 4], ['v', 5, 4, 1, 1, { h: 3 }], ['i', 14, 3], ['=', 25, 7, 3], ['S', 26, 6], ['o', 3, 14, 3]],
    G: ['LRU', ['F', 4, 14], ['y', 10, 14], ['2', 17, 1, 1, 14], ['=', 4, 11, 4], ['=', 10, 8, 4], ['=', 12, 4, 4], ['v', 20, 14], ['w', 23, 14, 1, 1, { a: 3 }], ['D', 28, 12, 1, 3], ['n', 7, 14, 1, 1, { text: 'Красное и синее меняются местами. Второй ключ внизу, под холлом' }], ['=', 20, 9, 5], ['o', 20, 8, 5]],
    C: ['D', ['^', 1, 14, 11], ['^', 18, 14, 11], ['%', 19, 11, 3], ['%', 24, 7, 3], ['%', 17, 5, 3], ['%', 9, 5, 3], ['=', 2, 4, 3], ['M', 3, 3], ['s', 14, 7, 1, 1, { dx: 40, per: 160 }], ['t', 6, 9]],
    H: ['LU', ['F', 4, 14], ['=', 20, 11, 6], ['e', 16, 14, 1, 1, { a: 4, b: 6 }], ['=', 7, 8, 6], ['s', 15, 9, 1, 1, { dx: 44, per: 150 }], ['=', 19, 5, 6], ['Y', 9, 7], ['=', 12, 2, 5], ['o', 20, 4, 4], ['S', 24, 4], ['B', 25, 14]],
    D: ['D', ['=', 4, 11, 4], ['=', 2, 7, 3], ['S', 3, 6], ['w', 21, 14, 1, 1, { a: 3 }], ['N', 19, 14, 1, 1, { who: 'nik', text: 'Табличка: «Завхоз. Приём с 9 до 9:05».' }], ['E', 26, 14]],
    I: ['', ['.', 24, 0, 3, 1], ['=', 23, 11, 5], ['=', 17, 8, 4], ['=', 23, 4, 4], ['S', 3, 14], ['P', 6, 14], ['o', 8, 14, 6], ['r', 12, 14], ['m', 16, 14]],
  };
  return fromRooms('sanat', 'sanat', 'Санаторий «Вершина»', '21:40', [['A', 'B', 'C', 'D'], ['E', 'F', 'G', 'H'], ['I', 'J', 'K', 'L']], R);
}

// --- Арены боссов ---
const arena = (theme, song, title, time, f) => () => { const L = new Lvl(theme, song, title, time); L.go(30).e('spawn', 4); f && f(L); const w = L.build(false); w.arena = true; return w; };
const arValera = arena('forest', 'boss', 'Инспектор Валерий', '16:00', L => L.plat(3, -4, 4).plat(13, -5, 4).plat(23, -4, 4));
const arDJ = arena('cellar', 'boss2', 'Диджей Нетопырь', '20:00', L => L.plat(5, -4, 5).plat(20, -4, 5));
const arStepan = arena('ice', 'boss3', 'Степаныч, завхоз', '22:00', L => L.plat(3, -5, 5).plat(12, -8, 6).plat(22, -5, 5));
const arBelka = arena('dream', 'belka', 'Белочка', '??:??', L => { L.tiles(SOLID, 0, -20, 30, 9); });
const arGora = arena('night', 'boss', 'Вершина. Тихий час', '23:00', L => L.plat(2, -4, 4).plat(24, -4, 4));

// Реестр. need — способности, доступные к этому моменту (для автотеста)
const LEVELS = {
  m1: { make: level1, name: 'Предгорье' }, m2: { make: levelForest, name: 'Тихая роща' }, valera: { make: arValera, name: 'Инспектор Валерий', boss: 1 },
  c1: { make: level2, name: 'Пещера без каски' }, c2: { make: levelCellar, name: 'Винный погреб' }, dj: { make: arDJ, name: 'Диджей Нетопырь', boss: 1 },
  i1: { make: level3, name: 'Ледник' }, i2: { make: levelSanat, name: 'Санаторий «Вершина»' }, stepan: { make: arStepan, name: 'Степаныч, завхоз', boss: 1 },
  d1: { make: levelDream, name: 'Страна Похмелья' }, belka: { make: arBelka, name: 'Белочка', boss: 1 },
  n1: { make: levelSummit, name: 'Последний подъём' }, gora: { make: arGora, name: 'Гора Аркадьевна', boss: 1 },
};
