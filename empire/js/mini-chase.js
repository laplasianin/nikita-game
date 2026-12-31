// «Погоня за чемоданом»: чемодан катится вниз по городу, Никита за ним на самокате. Прыжок и пригнуться; столкновение только тормозит.
// Трасса — список кусков BEATS: у каждого уклон и помехи. Земля gy() хранится отсчётами через 8 пикселей. Вещи вылетают из чемодана, когда он проезжает их место.
{
  const HX = 118, V0 = 3.35, G0 = .36, JUMP = 5.9, ROAD = 24; // где Никита на экране, скорость, прыжок, на сколько ниже фасадов он едет
  // [длина, вид уклона, помехи [доля, вид], жалоба] — виды: table, pigeons, line, waiter, tourist, plant, dog, fountain; i — вещь над землёй, ig — на земле
  const BEATS = [
    [620, 'flat', [[.45, 'ig'], [.6, 'ig'], [.95, 'plant']], 'start'],
    [560, 'stairs', [[.3, 'ig'], [.55, 'ig'], [.8, 'ig']], 'stairs'],
    [900, 'flat', [[.18, 'table'], [.5, 'table'], [.62, 'ig'], [.86, 'table']], 'cafe'],
    [700, 'flat', [[.25, 'pigeons'], [.45, 'ig'], [.7, 'pigeons']], 'pigeons'],
    [900, 'flat', [[.2, 'line'], [.36, 'ig'], [.55, 'line'], [.85, 'table']], ''],
    [560, 'stairs', [[.35, 'ig'], [.7, 'i']], ''],
    [640, 'up', [[.3, 'ig'], [.55, 'ig'], [.8, 'plant']], 'up'],
    [700, 'flat', [], 'light'],
    [1000, 'flat', [[.12, 'waiter'], [.34, 'plant'], [.58, 'tourist'], [.7, 'ig'], [.88, 'table']], 'dog'],
    [600, 'stairs', [[.3, 'i'], [.65, 'ig']], ''],
    [760, 'flat', [[.42, 'fountain'], [.8, 'line']], 'fountain'],
    [1300, 'flat', [[.12, 'plant'], [.3, 'tourist'], [.46, 'table'], [.62, 'waiter'], [.78, 'pigeons'], [.94, 'line']], 'guitar'],
    [620, 'stairs', [[.3, 'ig'], [.6, 'i']], ''],
    [800, 'flat', [[.15, 'tourist'], [.42, 'table'], [.6, 'ig'], [.78, 'ig']], 'finish'],
    [700, 'flat', [], ''],
  ];
  const DUCK = { line: 1, waiter: 1, tourist: 1 }, OW = { table: 17, pigeons: 20, line: 26, waiter: 22, tourist: 26, plant: 10, fountain: 34 }, OH = { table: 20, pigeons: 12, plant: 20, fountain: 18 };
  const SLOPE = { flat: .07, stairs: .46, up: -.2 };
  const SAY = { start: 'Стой! Там мои вторые шорты!', stairs: 'Ступеньки?! Я только что из избы!', cafe: 'Простите! Приятного! Ой, вкусно!', pigeons: 'Разойдитесь! У вас же крылья!', pants: 'Снимите с меня брюки!', up: 'Почему в гору?! Море же внизу!', light: 'На красный стоит! Воспитанный!', dog: 'Не меня! Его! Он кожаный!', fountain: 'Кто налил воду в фонтан?!', guitar: 'Не подыгрывай! Я не успеваю!', miss: 'Беги! Я тебя завтра догоню!', finish: 'Вернись! Я больше не буду на тебе сидеть!' };

  // ---------- картинки ----------
  const memo = f => { const m = {}; return k => m[k] || (m[k] = f(k)); };
  const thing = memo(k => spr(20, 18, g => { // вещи из чемодана
    if (k === 0) g.poly([[3, 3], [17, 3], [18, 15], [11, 15], [10, 8], [9, 15], [2, 15]], '#5a9ae0').r(3, 3, 14, 2, '#8ac0ff').r(6, 9, 2, 2, '#ffffff').r(13, 11, 2, 2, '#ffffff');
    if (k === 1) g.r(6, 2, 6, 9, '#ffffff').r(6, 10, 11, 5, '#ffffff').r(6, 3, 6, 2, '#e8486a').r(14, 10, 3, 5, '#e8486a').r(6, 14, 9, 1, '#c8c8dc');
    if (k === 2) g.r(1, 6, 18, 2, '#2c2a3a').r(2, 6, 7, 6, '#2c2a3a').r(11, 6, 7, 6, '#2c2a3a').r(3, 7, 3, 2, '#7ae0e8').r(12, 7, 3, 2, '#7ae0e8');
    if (k === 3) g.e(10, 11, 7, 4.6, '#ffd23c', '#e09a28', '#ffec90').e(6, 6, 4, 4, '#ffd23c', '#e09a28', '#ffec90').r(1, 6, 3, 2, '#f07830').r(5, 5, 2, 2, '#1c1428');
    if (k === 4) g.e(10, 9, 5, 8, '#e8486a', '#a82c50', '#ff90a8').l(10, 4, 6, 9, '#ffd84a', 2).l(10, 4, 14, 9, '#ffd84a', 2);
    if (k === 5) g.poly([[6, 2], [14, 2], [19, 6], [16, 9], [14, 7], [14, 16], [6, 16], [6, 7], [4, 9], [1, 6]], '#58b878').r(6, 9, 8, 2, '#a8e8a0').r(8, 2, 4, 2, '#2c6a50');
  }));
  const scooter = memo(() => spr(46, 44, g => { g.r(4, 35, 30, 3, '#e8486a').r(4, 35, 30, 1, '#ff98a8').l(33, 36, 38, 8, '#c8d0e0', 3).l(34, 36, 39, 8, '#ffffff', 1).r(32, 6, 11, 3, '#2c2a3a').r(3, 32, 5, 3, '#8a2c4a'); }));
  const wheel = memo(f => spr(12, 12, g => { g.e(6, 6, 5, 5, '#2c2a3a').e(6, 6, 2.6, 2.6, '#c8d0e0'); if (f) g.r(2, 5, 2, 2, '#8a90a8').r(8, 5, 2, 2, '#8a90a8'); else g.r(5, 2, 2, 2, '#8a90a8').r(5, 8, 2, 2, '#8a90a8'); }));
  const table = memo(() => spr(52, 48, g => { // столик под зонтиком: зонт сбоку, чтобы видно было, что перепрыгнуть можно
    g.r(25, 24, 3, 20, '#8a90a8').r(18, 43, 17, 3, '#5a607a').e(26, 24, 17, 4, '#ffffff', '#c8c8dc').r(10, 24, 32, 5, '#e8486a'); for (let i = 0; i < 6; i++) g.r(12 + i * 6, 24, 3, 5, '#ffffff'); g.e(19, 20, 5, 2, '#fff4dc').e(19, 19, 3, 1.6, '#ff9060').r(30, 13, 4, 8, '#ffb040').r(30, 12, 4, 2, '#ffffff').r(1, 26, 8, 3, '#c88a4a').r(1, 14, 2, 14, '#a86a34').r(1, 28, 2, 16, '#a86a34').r(7, 28, 2, 16, '#a86a34').r(43, 26, 8, 3, '#c88a4a').r(49, 14, 2, 14, '#a86a34').r(43, 28, 2, 16, '#a86a34').r(49, 28, 2, 16, '#a86a34'); }));
  const plant = memo(() => spr(28, 36, g => { g.poly([[6, 20], [22, 20], [19, 34], [9, 34]], '#d8743c').r(5, 18, 18, 4, '#f09858').r(18, 22, 2, 11, '#a84c30'); g.e(14, 11, 10, 8, '#4aa050', '#2c6c4c', '#88d060'); for (const [x, y, k] of [[8, 8, '#ff7ab0'], [15, 5, '#ffd84a'], [20, 11, '#ff7ab0'], [12, 13, '#ffffff'], [6, 14, '#ffd84a']]) g.r(x, y, 3, 3, k); }));
  const fountain = memo(() => spr(84, 44, g => { g.e(42, 36, 39, 7, '#e8d8c0', '#b89c94', '#fff4e0').r(4, 26, 76, 10, '#e8d8c0').r(4, 34, 76, 3, '#b89c94').e(42, 26, 38, 5, '#58c0e0', '#3890c0', '#a8ecf8').r(38, 8, 8, 18, '#d8c4b0').e(42, 9, 13, 3, '#e8d8c0', '#b89c94', '#fff4e0'); drawBg.bcn.mosaic(g, 5, 28, 74, 6, drawBg.bcn.MOS); }));
  const pig = memo(f => spr(18, 16, g => { g.e(9, 9, 6, 4.6, '#8a94b4', '#5c6488', '#b8c0dc').e(14, 5, 3, 3, '#7a84a8').r(16, 5, 2, 1, '#f0a040').r(14, 4, 1, 1, '#1c1428').r(12, 7, 4, 1, '#58b090').r(8, 13, 1, 2, '#e87a5a').r(11, 13, 1, 2, '#e87a5a').poly([[1, 8], [5, 7], [4, 11]], '#5c6488'); if (f === 1) g.poly([[5, 8], [11, 8], [4, 0]], '#c8d0e8'); if (f === 2) g.poly([[5, 9], [11, 9], [5, 15]], '#c8d0e8'); }));
  const dogI = memo(f => spr(42, 30, g => { g.e(19, 15, 12, 6, '#c8884c', '#94583a', '#e8b070').e(32, 9, 6, 5, '#c8884c', '#94583a', '#e8b070').r(36, 9, 5, 4, '#e8b070').r(40, 9, 2, 2, '#1c1428').r(33, 7, 2, 2, '#1c1428').poly([[27, 4], [30, 5], [28, 12], [25, 9]], '#94583a').l(8, 12, 2, f ? 5 : 8, '#94583a', 3).r(35, 13, 4, 2, '#e8486a').r(27, 13, 3, 6, '#e8486a'); const L = f ? [[10, 26], [16, 22], [24, 22], [33, 26]] : [[13, 22], [10, 26], [28, 26], [24, 21]]; L.forEach(([x, y], i) => g.l([11, 14, 25, 28][i], 18, x, y, i & 1 ? '#94583a' : '#c8884c', 3)); }));
  const waiter = memo(f => spr(56, 78, g => { // паэлья на вытянутой руке: под ней и надо проехать
    g.r(33, 50, 5, 22 - f, '#2c2a3a').r(41, 50, 5, 20 + f, '#2c2a3a').r(31, 72 - f, 8, 4, '#1c1428').r(39, 70 + f, 9, 4, '#1c1428').poly([[31, 28], [47, 28], [49, 52], [30, 52]], '#ffffff').r(30, 42, 19, 12, '#2c2a3a').r(36, 28, 5, 3, '#e8486a').e(39, 19, 7, 8, '#e8a478', '#c88060', '#ffc8a0').e(39, 12, 7, 4, '#2a1c20').r(33, 21, 6, 2, '#2a1c20').r(34, 18, 2, 2, '#1c1428').l(33, 31, 17, 28, '#ffffff', 5).e(15, 27, 3, 3, '#e8a478');
    g.e(16, 21, 15, 4, '#3c3a4c').e(16, 19, 13, 3, '#f8b830', '#d88a28', '#ffd860').r(8, 17, 3, 2, '#e8583c').r(14, 18, 3, 2, '#e8583c').r(21, 17, 3, 2, '#58a048').r(17, 16, 3, 2, '#ff9070').r(0, 20, 3, 2, '#3c3a4c').r(29, 20, 4, 2, '#3c3a4c'); }));
  const player = memo(f => spr(40, 54, g => { g.r(8, 40, 22, 12, '#a86a34').r(8, 40, 22, 2, '#d89850').e(19, 30, 8, 11, '#2e7a8a', '#1e5468', '#58a8b0').l(14, 38, 9, 50, '#3c3450', 5).l(23, 38, 28, 50, '#3c3450', 5).e(20, 13, 7, 7.6, '#e8a478', '#c88060', '#ffc8a0').e(19, 6, 11, 2.4, '#2c2a3a').e(19, 4, 6, 4, '#2c2a3a').r(23, 13, 2, 2, '#1c1428').r(20, 17, 6, 1, '#7a3020').e(20, 34, 7, 5.6, '#e09a40', '#a8642c', '#ffc870').e(20, 34, 2, 2, '#3a1c18').l(26, 32, 37, 24, '#7a4a28', 3).e(33, 27, 2.4, 2.4, '#e8a478').e(20 - f, 32 + f * 3, 2.4, 2.4, '#e8a478'); }));
  const light = memo(f => spr(18, 70, g => { g.r(8, 30, 3, 40, '#5a607a').r(2, 1, 14, 30, '#2c2a3a'); g.e(9, 9, 4.6, 4.6, f ? '#5a2430' : '#ff4a48').e(9, 22, 4.6, 4.6, f ? '#50f080' : '#1e4a38'); }));
  const pants = memo(() => spr(30, 38, g => { g.poly([[4, 2], [26, 2], [28, 36], [18, 36], [15, 14], [12, 36], [2, 36]], '#4a6ab8').r(4, 2, 22, 3, '#7a9ae0').l(15, 5, 15, 13, '#2c4484').r(6, 34, 6, 2, '#2c4484').r(19, 34, 8, 2, '#2c4484'); }));

  let M = null; const gy = x => { const i = clamp(x / 8, 0, M.g.length - 2), k = Math.floor(i); return M.g[k] + (M.g[k + 1] - M.g[k]) * (i - k); };
  const inStairs = x => M.st.some(([a, b]) => x > a && x < b), road = x => { if (!inStairs(x)) return gy(x); const q = Math.floor(x / 20) * 20 + 10; return gy(q); };
  const say1 = (k, n = 150) => { if (M.said[k] || MiniDemo.on) return; if (M.bub && M.bub.t < 50) { M.wait = [k, n]; return; } M.said[k] = 1; M.bub = { s: SAY[k], t: 0, n }; };
  function build(lv) {
    const g = [0], ob = [], it = [], st = [], beats = []; let x = 0, y = 0, n = 0; const push = (len, sl) => { for (let i = 0; i < len / 8; i++) { y += sl * 8; g.push(y); x += 8; } };
    for (const [len, kind, list, joke] of BEATS) {
      const x0 = x, L = Math.round(len / 40) * 40; beats.push({ x: x0, joke, L }); if (kind === 'stairs') st.push([x0, x0 + L]); push(L, SLOPE[kind]);
      for (const [k, w] of list) { const X = x0 + L * k; if (w === 'i' || w === 'ig') it.push({ x: X, h: w === 'i' ? 58 : 12, k: n++ % 6 }); else { ob.push({ x: X, w, t: ri(0, 60), hit: 0 }); if (!DUCK[w]) it.push({ x: X, h: w === 'fountain' ? 68 : 64, k: n++ % 6 }); else if (w === 'line') it.push({ x: X + 4, h: 11, k: n++ % 6 }); } }
      if (lv > 1 && kind === 'flat' && list.length > 2) ob.push({ x: x0 + L * (list.some(q => q[0] < .1) ? .05 : .03), w: 'plant', t: 0, hit: 0 });
    }
    return { g, ob, it, st, beats, len: x };
  }
  Mini2.chase = {
    name: 'ПОГОНЯ ЗА ЧЕМОДАНОМ', rules: ['{b}: прыжок. Держи {a}: пригнуться', 'Лови вещи, которые теряет чемодан!'], bg: '#8a3c5c', prize: 'Награда: рубли и фляжки в следующий бой', over: null, get music() { return Sound.SONGS.m_chase ? 'm_chase' : 'e_run'; },
    start(lv) {
      M = { lv, k: miniKit(), t: 0, x: 0, v: 0, y: 0, vy: 0, duck: 0, camY: 0, got: 0, hits: 0, inv: 0, hat: null, fall: 0, said: {}, bub: null, wait: null, missRow: 0, end: 0, red: 0, photo: 0, jb: 0, last: [], ...build(lv) };
      M.camY = gy(0); M.sx = 150; M.sy = 0; M.vmax = V0 + (lv - 1) * .3; this.over = null;
    },
    touch(x, y, id, ph) { M.k.touch(x, y, id, ph); },
    step() {
      const K = M.k, S = Sound.sfx; M.t++; K.step(); M.camY += (lerp(gy(M.x + HX), gy(M.x + 260), .45) - M.camY) * .12; if (M.bub && ++M.bub.t > M.bub.n) M.bub = null; if (M.wait && !(M.bub && M.bub.t < 50)) { const [k, n] = M.wait; M.wait = null; say1(k, n); }
      if (M.end) { this.finale(); return; }
      const wx = M.x + HX, up = gy(wx + 20) < gy(wx - 20), stairs = inStairs(wx);
      // скорость: разгон, лестница быстрее, горка чуть медленнее
      const want = M.vmax * (stairs ? 1.16 : up ? .86 : M.fast ? 1.1 : 1); M.v += clamp(want - M.v, -.05, M.v < 1.6 ? .035 : .028); M.x += M.v;
      const air = M.y > 0; M.duck = (held.a || held.d) && !air ? 1 : 0; if (hit.b || hit.u) M.jb = 9; else if (M.jb > 0) M.jb--;
      if (M.jb && !air) { M.vy = JUMP; M.y = .1; M.jb = 0; S.jump(); K.burst(HX - 10, this.py() + 2, 5, ['#e8c8b0', '#ffffff'], 1); }
      if (M.y > 0) { M.vy -= G0 * (held.b || held.u ? .82 : 1.15) * (held.a || held.d ? 1.7 : 1); M.y += M.vy; if (M.y <= 0) { M.y = 0; M.vy = 0; M.land = 8; S.land(); K.burst(HX, this.py() + 2, 6, ['#e8c8b0', '#c89a90'], 1.2); } } if (M.land > 0) M.land--;
      if (stairs && !M.y && M.t % 7 === 0) { K.shake(1.6); S.tick(); } if (!M.y && M.t % 6 === 0 && M.v > 2) K.part(HX - 20, this.py(), -1.4, -.4, '#e8c8b0', { life: 16, a: .7, g: 0, s: 3 });
      // чемодан держится впереди: чем медленнее Никита, тем дальше
      const B = M.beats.find(b => b.joke === 'light'), F = M.beats[M.beats.length - 1], Lx = B.x + 520; let gap = 190 + (M.vmax - M.v) * 44; if (M.x + HX + gap > Lx && M.red < 90 && M.x > B.x - 260) { gap = Math.max(44, Lx - M.x - HX); if (gap < 100 && ++M.red === 90) { S.key(); M.sv = 3; } } const tx = M.x + HX + gap; M.sx = M.sx === 150 ? tx : M.sx + clamp(tx - M.sx, -2, 9);
      if (M.red > 0 && M.red < 90) { M.sy = 0; } else { M.sv = (M.sv || 0) - .32; M.sy += M.sv; if (M.sy <= 0) { M.sy = 0; M.sv = inStairs(M.sx) ? 3.2 : 1.5 + rng() * 1.2; if (M.t % 2) S.land(); } }
      // вещи: вылетают из чемодана дугой
      for (const q of M.it) { if (!q.on && M.sx >= q.x) { q.on = 1; q.a = 0; q.fx = M.sx; q.fy = gy(M.sx) - 26 - M.sy; S.throw(); } if (q.on && q.a < 1) q.a = Math.min(1, q.a + .05); if (q.on && !q.got && Math.abs(q.x - wx) < 19 && Math.abs((q.h - 8) - (M.y + (M.duck ? 12 : 22))) < 22) { q.got = 1; M.got++; S.item(); K.burst(HX, this.py() - 20 - M.y, 8, ['#ffd84a', '#ffffff', '#ff9ac0'], 1.6); K.pop('+1', HX, this.py() - 60 - M.y); } }
      // помехи
      if (M.inv > 0) M.inv--; for (const o of M.ob) { o.t++; const d = o.x - wx; if (o.w === 'pigeons' && d < 26 && !o.fly) { o.fly = 1; say1('pigeons'); S.flip(); } if (o.w === 'waiter') o.x -= .25; if (o.hit || M.inv || Math.abs(d) > OW[o.w] - 4 + 7) continue; if (o.w === 'table' && Math.abs(d) < 12) say1('cafe'); if (DUCK[o.w] ? !M.duck : M.y < OH[o.w]) this.bump(o); }
      for (const o of M.ob) if (!o.past && o.x < wx - 40) { o.past = 1; if (!o.hit) { M.missRow = 0; M.clean = (M.clean || 0) + 1; if (M.clean % 6 === 0) { K.banner(['КРАСИВО ЕДЕТ!', 'ЧЕМОДАН НЕРВНИЧАЕТ!'][(M.clean / 6 - 1) % 2], '#ffd84a', 80); S.cheer(); } } }
      for (const b of M.beats) if (b.joke && !b.on && M.x + HX > b.x - (b.joke === 'light' ? -330 : 60)) { b.on = 1; if (SAY[b.joke] && !['cafe', 'pigeons'].includes(b.joke)) { if (b.joke !== 'fountain') say1(b.joke, b.joke === 'finish' ? 190 : 150); } if (b.joke === 'dog') M.dog = 1; M.fast = b.joke === 'guitar'; if (b.joke === 'guitar') M.gx = b.x + 250; }
      if (M.dog) { M.dog++; if (M.dog % 70 === 20 && M.dog < 420) S.hic(); if (M.dog > 480) M.dog = 0; } if (M.hat && ++M.hat.t > 110) M.hat = null; if (M.photo) M.photo--;
      if (M.x + HX > F.x + 260) { M.end = 1; M.good = M.got >= M.it.length * .6; releaseAll(); }
    },
    bump(o) {
      const K = M.k, S = Sound.sfx, py = this.py(); o.hit = 1; M.hits++; M.missRow++; M.clean = 0; M.inv = 80; M.v = Math.min(M.v, 1.15); M.fall = 34; K.shake(6); (o.w === 'table' || o.w === 'waiter' || o.w === 'plant' ? S.crash2 : o.w === 'fountain' ? S.pop : S.boing)();
      if (o.w === 'line') { M.hat = { k: 'pants', t: 0 }; say1('pants'); } if (o.w === 'waiter') M.hat = { k: 'pan', t: 0 }; if (o.w === 'pigeons') M.hat = { k: 'pig', t: 0 }; if (o.w === 'plant') M.hat = { k: 'plant', t: 0 }; if (o.w === 'table') M.hat = { k: 'shrimp', t: 0 }; if (o.w === 'tourist') { M.photo = 110; S.crystal(); } if (o.w === 'fountain') { say1('fountain'); K.burst(HX, py - 10, 26, ['#a8ecf8', '#ffffff', '#58c0e0'], 3); } if (M.missRow >= 3) say1('miss');
      K.burst(HX + 10, py - 20, 14, { waiter: ['#f8b830', '#e8583c', '#ffd860'], pigeons: ['#c8d0e8', '#8a94b4', '#ffffff'], table: ['#ffffff', '#e8486a', '#ffb040'], plant: ['#d8743c', '#4aa050', '#ff7ab0'] }[o.w] || ['#ffffff', '#ffd84a', '#5a9ae0'], 2.6);
    },
    // Финиш: набрал много — догнал (внутри ласты); мало — чемодан уже сидит в кафе
    finale() {
      const e = ++M.end, F = M.beats[M.beats.length - 1], S = Sound.sfx, n = M.it.length, st = M.got >= n * .8 && M.hits <= 4 ? 3 : M.good ? 2 : 1; M.y = Math.max(0, M.y - 3); M.duck = 0; M.fall = 0; M.sy = 0; const stop = F.x + 420; M.v = clamp((stop - HX - 34 - M.x) * .04, 0, M.v); M.x += M.v; M.sx = Math.max(M.sx, stop); M.sx = stop; if (e === 80) { if (M.good) { S.pop(); M.open = 1; M.k.burst(HX + 60, this.py() - 26, 22, ['#38c0a8', '#ffd84a', '#ff8ab8'], 2.6); } else S.hic(); }
      if (e === (M.good ? 230 : 130) && !M.talked) { M.talked = 1; const end = () => { M.done = 1; this.fin(st, n); }; if (typeof say === 'function') say(M.good ? [['nik', 'Это не мой.'], ['ilia', 'Это мой! А ваш уже на пляже.']] : [['waiter', 'Он вам тоже заказал.']], end); else end(); }
      if (e > 400 && !this.over) this.fin(st, n);
    },
    fin(st, n) { if (this.over) return; M.k.done(); this.over = { stars: st, reward: { rub: 20 + M.got * 4 + (st - 1) * 20, charge: st > 1 ? { flasks: st - 1 } : {} }, note: tr('Спасено вещей: ') + M.got + '/' + n, got: M.got, n, hits: M.hits, time: Math.round(M.t / 60) }; },
    // Взгляд бота: ближайшая непройденная помеха
    peek() { const o = M.ob.filter(q => !q.hit && q.x > M.x + HX - 34).sort((a, b) => a.x - b.x)[0]; return { v: M.v, y: M.y, vy: M.vy, duck: M.duck, end: M.end, x: M.x, next: o && { o: M.ob.indexOf(o), d: o.x - M.x - HX, duck: !!DUCK[o.w], w: o.w } }; },
    py() { return Math.round(gy(M.x + HX) - M.camY + 178 + ROAD); },
    draw() {
      const K = M.k, B = drawBg.bcn, off = K.off(), D = Math.round(M.x) ; const cy = Math.round(M.camY) - 178, Y = x => Math.round(road(x)) - cy;
      c.save(); c.translate(0, off); B.far(D * .8, M.t, clamp(M.camY * .06, 0, 100));
      // фасады: каждый дом стоит на своей высоте, под ним каменный цоколь
      const town = B.town(), rep = Math.floor(D / 1440); for (let r = rep; r <= rep + 1; r++) for (const [sx, w] of B.SEG) { const x = r * 1440 + sx - D; if (x > VW || x + w < 0) continue; const wx = r * 1440 + sx, top = Math.round(Math.min(gy(wx), gy(wx + w))) - cy, low = Math.round(Math.max(gy(wx), gy(wx + w))) - cy; c.drawImage(town, sx, 0, w, 178, x, top - 178, w, 178); if (low > top) { c.fillStyle = '#7a4a68'; c.fillRect(x, top, w, low - top + 2); c.fillStyle = '#945c74'; for (let yy = top + 3; yy < low; yy += 9) for (let xx = (yy >> 1) % 13; xx < w - 8; xx += 17) c.fillRect(x + xx, yy, 11, 5); c.fillStyle = INK; c.fillRect(x, top, w, 1); } }
      // дорога
      for (let X = -(D % 20) - 20; X < VW; X += 20) { const wx = X + D, y = Y(wx + 10), s = inStairs(wx + 10); if (s) { c.fillStyle = '#c89a94'; c.fillRect(X, y, 20, 300); const id = Math.floor(wx / 20); for (let i = 0; i < 4; i++) { c.fillStyle = B.MOS ? ['#e85a48', '#38a0c0', '#ffd050', '#f4ead0', '#3868a8', '#58b090'][(id * 5 + i * 7) % 6] : '#fff'; c.fillRect(X + i * 5, y + 1, 5, 7); } c.fillStyle = '#fff0dc'; c.fillRect(X, y, 20, 2); c.fillStyle = 'rgba(60,20,60,.28)'; c.fillRect(X, y + 8, 20, 4); c.fillRect(X + 19, y, 1, 300); }
        else for (let q = 0; q < 20; q += 4) { const yy = Math.round(gy(wx + q)) - cy; c.fillStyle = '#c08a8c'; c.fillRect(X + q, yy, 4, 300); c.fillStyle = '#5a3048'; c.fillRect(X + q, yy, 4, 1); c.fillStyle = '#d8a49c'; c.fillRect(X + q, yy + 1, 4, 3); c.fillStyle = '#a87480'; if ((Math.floor((wx + q) / 4) % 9) === 0) c.fillRect(X + q, yy + 8, 1, 40); c.fillRect(X + q, yy + 26, 4, 1); c.fillStyle = '#fff0dc'; c.fillRect(X + q, yy + 50, 4, 3); c.fillStyle = ['#e85a48', '#38a0c0', '#ffd050', '#f4ead0', '#3868a8'][(Math.floor((wx + q) / 4) * 3) % 5]; c.fillRect(X + q, yy + 53, 4, 7); c.fillStyle = '#7a4a68'; c.fillRect(X + q, yy + 60, 4, 200); } }
      const at = x => [Math.round(x - D), Y(x) + ROAD], shadow = (x, y, w) => { c.globalAlpha = .3; c.fillStyle = '#2a1030'; c.beginPath(); c.ellipse(x, y, w, 3, 0, 0, 7); c.fill(); c.globalAlpha = 1; };
      if (M.gx) { const [x, y] = at(M.gx); if (x > -60 && x < 540) { c.drawImage(player((M.t >> 2) & 1), x - 20, y - 62); for (let i = 0; i < 3; i++) { const q = ((M.t * 1.6 + i * 24) % 72) / 72; text(c, '♪', x + 10 + q * 24, y - 60 - q * 30, i & 1 ? '#ffd84a' : '#ffffff', { shadow: INK }); } } }
      { const b = M.beats.find(q => q.joke === 'light'), [x, y] = at(b.x + 560); if (x > -40 && x < 520) c.drawImage(light(M.red >= 90 ? 1 : 0), x - 9, y - 76); }
      for (const o of M.ob) { const [x, y] = at(o.x), first = !M.ob.some(q => q !== o && q.x < o.x && !!DUCK[q.w] === !!DUCK[o.w]) ; if (x < -80 || x > 560) continue; this.ob(o, x, y, B); if (!o.hit && x > HX + 20 && (first || M.ob.filter(q => !!DUCK[q.w] === !!DUCK[o.w]).indexOf(o) < 3)) { const s = DUCK[o.w] ? '↓ ' + hintKeys('{a}') : hintKeys('{b}'), hot = x < HX + 130, yy = DUCK[o.w] ? y - 24 : y - 58 + ((M.t >> 3) & 1) * 2; const w = s.length * 8 + 10; c.fillStyle = INK; c.fillRect(x - w / 2 - 1, yy - 1, w + 2, 16); c.fillStyle = hot ? '#ffd84a' : '#fff4dc'; c.fillRect(x - w / 2, yy, w, 14); text(c, s, x, yy + 3, '#2a1c30', { align: 'center' }); if (!DUCK[o.w]) text(c, '↑', x, yy - 12, '#ffd84a', { align: 'center', line: INK }); } }
      for (const q of M.it) if (q.on && !q.got) { const gx = lerp(q.fx, q.x, q.a), [x] = at(gx), y1 = gy(q.x) - cy + ROAD - q.h, y0 = q.fy - cy + ROAD, y = lerp(y0, y1, q.a) - Math.sin(q.a * 3.14) * 34 + Math.sin(M.t * .1 + q.x) * 2; if (x > -20 && x < 500) { c.globalAlpha = .35; c.fillStyle = '#ffec90'; c.beginPath(); c.arc(x, y, 13 + Math.sin(M.t * .15) * 2, 0, 7); c.fill(); c.globalAlpha = 1; c.drawImage(thing(q.k), x - 10, Math.round(y) - 9); } }
      this.bag(at, shadow); if (M.dog) { const k = M.dog < 60 ? M.dog / 60 : M.dog > 420 ? 1 - (M.dog - 420) / 60 : 1, X = M.x + HX - 130 + k * 72, [x, y] = at(X); shadow(x, y, 14); c.drawImage(dogI((M.t >> 2) & 1), x - 20, y - 27 - ((M.t >> 2) & 1) * 3); if (M.dog % 70 > 20 && M.dog % 70 < 50) K.bub('Гав!', x + 4, y - 32); }
      this.nik(shadow); K.drawParts(); if (M.v > 2.6 && !M.end) { c.globalAlpha = .4; c.fillStyle = '#ffffff'; for (let i = 0; i < 7; i++) { const x = 480 - (M.t * (9 + i % 3 * 2) + i * 131) % 620; c.fillRect(x, 60 + (i * 47) % 190, 26 + i * 4, 1); } c.globalAlpha = 1; } c.restore();
      if (M.bub) { const s = tr(M.bub.s), l = wrap(s, 30), w = Math.max(...l.map(q => q.length)) * 8 + 12, h = l.length * 11 + 7, x = clamp(HX - 30, 4, VW - w - 4), y = Math.max(32, this.py() - 84 - h - Math.min(20, M.y)); c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillRect(HX - 2, y + h, 8, 5); c.fillStyle = '#fff4dc'; c.fillRect(x, y, w, h); c.fillRect(HX - 1, y + h - 1, 6, 4); l.forEach((q, i) => text(c, q, x + 6, y + 4 + i * 11, '#2a1c30')); }
      if (M.photo) { const k = Math.min(1, (110 - M.photo) / 8, M.photo / 10); if (M.photo > 100) { c.globalAlpha = (M.photo - 100) / 10; c.fillStyle = '#ffffff'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; } c.save(); c.translate(410, -40 + 120 * k); c.rotate(-.08); c.fillStyle = INK; c.fillRect(-41, -41, 82, 88); c.fillStyle = '#fffaf0'; c.fillRect(-40, -40, 80, 86); c.fillStyle = '#e88a78'; c.fillRect(-34, -34, 68, 56); c.save(); c.beginPath(); c.rect(-34, -34, 68, 56); c.clip(); c.scale(1.6, 1.6); for (let i = 0; i < 3; i++) { c.globalAlpha = .5; drawHeroFrame(11, -5 + i * 4, 32 - i, 1); } c.globalAlpha = 1; c.restore(); text(c, '★', 0, 29, '#d0386a', { align: 'center' }); c.restore(); }
      // приборы
      if (!M.end) { c.fillStyle = INK; c.fillRect(6, 6, 92, 20); c.fillStyle = '#fff4dc'; c.fillRect(7, 7, 90, 18); c.drawImage(thing(0), 9, 7); text(c, M.got + '/' + M.it.length, 34, 12, '#2a1c30'); const w = 250, p = clamp(M.x / M.beats[M.beats.length - 1].x, 0, 1); c.fillStyle = INK; c.fillRect(214, 11, w + 4, 9); c.fillStyle = '#5a3a60'; c.fillRect(216, 13, w, 5); c.fillStyle = '#ffd84a'; c.fillRect(216, 13, Math.round(w * p), 5); c.drawImage(B.bag(4), 216 + w * Math.min(1, p + .04) - 8, 4, 18, 20); K.keys('Прыжок', 'Пригнись', 0, 0); }
      K.drawPops();
    },
    ob(o, x, y, B) {
      const t = M.t, blow = o.hit ? Math.min(30, ++o.hit) : 0;
      if (o.w === 'table') { c.save(); c.translate(x, y + 2); if (blow) { c.translate(blow * 1.4, -Math.sin(blow / 30 * 3.14) * 18); c.rotate(blow * .06); } c.drawImage(table(0), -26, -46); c.restore(); }
      if (o.w === 'plant') { if (blow > 2) return; c.drawImage(plant(0), x - 14, y - 34); }
      if (o.w === 'fountain') { c.drawImage(fountain(0), x - 42, y - 40); for (let i = 0; i < 10; i++) { const q = ((t * 2 + i * 9) % 60) / 60, d = i & 1 ? 1 : -1; c.fillStyle = i % 3 ? '#a8ecf8' : '#ffffff'; c.fillRect(Math.round(x + d * q * 22), Math.round(y - 36 - Math.sin(q * 3.14) * 12 + q * 22), 2, 3); } }
      if (o.w === 'pigeons') for (let i = 0; i < 5; i++) { const f = o.fly ? (o.fly += .2) : 0; if (f > 60) return; const px = x - 22 + i * 11 + (f ? (i - 1) * f * 1.3 : 0), py = y - (f ? f * (2.2 + i % 2) : (t + i * 7) % 40 < 6 ? 2 : 0); c.drawImage(pig(f ? 1 + ((t >> 2) + i & 1) : 0), Math.round(px - 9), Math.round(py - 15 + (i & 1) * 4)); }
      if (o.w === 'line') { c.fillStyle = INK; c.fillRect(x - 46, y - 96, 3, 96); c.fillRect(x + 44, y - 96, 3, 96); c.fillStyle = '#8a5a34'; c.fillRect(x - 45, y - 95, 1, 95); c.fillRect(x + 45, y - 95, 1, 95); c.fillStyle = '#5a3a60'; for (let i = 0; i < 88; i += 2) c.fillRect(x - 43 + i, Math.round(y - 92 + Math.sin(i / 88 * 3.14) * 6), 2, 1); const f = Math.round(Math.sin(t * .1 + o.x) + 1); c.drawImage(B.cloth(1, f), x - 40, y - 88, 24, 52); if (!o.hit) c.drawImage(pants(0), x - 14, y - 87, 30, 54); c.drawImage(B.cloth(3, f), x + 18, y - 88, 24, 52); }
      if (o.w === 'waiter') { const im = waiter((t >> 3) & 1); c.drawImage(im, x - 18, y - 76 + (o.hit ? 0 : 0)); if (o.hit) { c.fillStyle = '#ffffff'; } }
      if (o.w === 'tourist') { const a = typeof enemyArt !== 'undefined' && enemyArt('selfie', 1), im = a && a.extra && a.extra.snap && a.extra.snap[0]; if (im) { c.save(); c.translate(x + 26, y); c.scale(-1.1, 1.1); c.drawImage(im, -a.ax, -a.ay); c.restore(); } c.globalAlpha = .28; c.fillStyle = '#ffffff'; c.fillRect(x - 32, y - 40, 34, 10); c.globalAlpha = 1; }
    },
    bag(at, shadow) {
      const [x, y] = at(M.sx), im = drawBg.bcn.bag(4), red = M.red > 0 && M.red < 90, cafe = M.end && !M.good; shadow(x, y, 13);
      if (cafe) { c.drawImage(table(0), x - 2, y - 44); c.drawImage(im, x - 22, y - 52); c.fillStyle = '#ffffff'; c.fillRect(x + 14, y - 28, 6, 5); c.fillRect(x + 30, y - 28, 6, 5); c.fillStyle = INK; c.fillRect(x - 17, y - 40, 20, 2); c.fillRect(x - 16, y - 40, 8, 5); c.fillRect(x - 6, y - 40, 8, 5); c.drawImage(waiter((M.t >> 4) & 1), x + 44, y - 76); return; }
      c.save(); c.translate(x, y - Math.round(M.sy)); if (M.end || red) { c.rotate(red ? Math.sin(M.t * .5) * .03 : 0); c.drawImage(im, -16, -33); } else { c.translate(0, -16); c.rotate(inStairs(M.sx) ? Math.floor(M.t / 4) * .785 : Math.sin(M.t * .3) * .22); c.drawImage(im, -16, -17); } c.restore();
      if (M.open) { c.fillStyle = INK; for (let i = 0; i < 9; i++) { const X = x - 24 + i * 6, h = 14 + (i * 7) % 12, k = ['#38c0a8', '#ffd84a', '#ff8ab8'][i % 3]; c.save(); c.translate(X, y - 26); c.rotate((i - 4) * .16); c.fillStyle = INK; c.fillRect(-4, -h - 8, 9, h + 8); c.fillStyle = k; c.fillRect(-3, -h - 7, 7, h + 6); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-2, -h - 6, 1, h); c.restore(); }
        c.drawImage(im, 0, 14, im.width, im.height - 14, x - 16, y - 19, im.width, im.height - 14); const X = 520 - (M.end - 100) * 2.1; if (X > -30 && M.end > 100) { c.drawImage(drawBg.bcn.bag(4), X, y + 6); c.fillStyle = INK; c.fillRect(X + 4, y + 18, 20, 2); c.fillRect(X + 5, y + 18, 8, 5); c.fillRect(X + 15, y + 18, 8, 5); } }
    },
    nik(shadow) {
      const x = HX, y = this.py(), Y = y - Math.round(M.y) - (inStairs(M.x + HX) && !M.y ? (M.t >> 2) & 1 : 0), end = M.end > 60, sl = clamp((gy(M.x + HX + 14) - gy(M.x + HX - 14)) / 28, -.3, .5); if (M.fall > 0) M.fall--; if (M.inv && !M.fall && (M.t >> 2) & 1 && !M.end) return; shadow(x, y, 18 - Math.min(8, M.y * .12));
      c.save(); c.translate(x, Y); c.rotate(M.y > 0 ? -.16 + M.vy * -.02 : sl * .6 + (M.fall ? Math.sin(M.fall * .8) * .18 : 0)); drawHeroFrame(end ? (M.open ? 122 : 1) : M.fall ? 11 : M.duck ? 111 : M.y > 0 ? 9 : M.land ? 8 : 110, -4, end ? 0 : -5, 1); if (!end) { c.drawImage(scooter(0), -22, -41); const f = Math.floor(M.x / 7) & 1; c.drawImage(wheel(f), -23, -10); c.drawImage(wheel(f), 9, -10); } const H = M.hat; if (H && !end) { const hy = M.duck ? -34 : -52; if (H.k === 'pants') { c.drawImage(pants(0), -17, hy - 6, 28, 36); } if (H.k === 'pan') { c.fillStyle = INK; c.fillRect(-20, hy - 2, 34, 7); c.fillStyle = '#3c3a4c'; c.fillRect(-19, hy - 1, 32, 5); c.fillStyle = '#f8b830'; c.fillRect(-13, hy + 5, 4, 7); c.fillRect(3, hy + 5, 3, 10); } if (H.k === 'pig') c.drawImage(pig(0), -11, hy - 13); if (H.k === 'plant') { c.fillStyle = '#4aa050'; c.fillRect(-11, hy - 4, 16, 6); c.fillStyle = '#ff7ab0'; c.fillRect(-6, hy - 8, 5, 5); } if (H.k === 'shrimp') { c.fillStyle = INK; c.fillRect(8, hy + 20, 11, 6); c.fillStyle = '#ff9060'; c.fillRect(9, hy + 21, 9, 4); c.fillRect(15, hy + 17, 3, 5); } } c.restore();
      if (end) { c.drawImage(scooter(0), x - 64, y - 41); c.drawImage(wheel(0), x - 65, y - 10); c.drawImage(wheel(0), x - 33, y - 10); }
    },
  };
  addTR(`ПОГОНЯ ЗА ЧЕМОДАНОМ|SUITCASE CHASE|TRAS LA MALETA
{b}: прыжок. Держи {a}: пригнуться|{b}: jump. Hold {a}: duck|{b}: saltar. Mantén {a}: agacharse
Лови вещи, которые теряет чемодан!|Catch what the suitcase drops!|¡Recoge lo que pierde la maleta!
Прыжок|Jump|Saltar
Пригнись|Duck|Agáchate
Гав!|Woof!|¡Guau!
Спасено вещей: |Things saved: |Cosas salvadas: 
КРАСИВО ЕДЕТ!|WHAT STYLE!|¡QUÉ ESTILO!
ЧЕМОДАН НЕРВНИЧАЕТ!|THE SUITCASE IS NERVOUS!|¡LA MALETA SE PONE NERVIOSA!
Стой! Там мои вторые шорты!|Stop! My other shorts are in there!|¡Para! ¡Llevas mis otros shorts!
Ступеньки?! Я только что из избы!|Stairs?! I've just had forty floors!|¿¡Escaleras!? ¡Vengo de subir cuarenta!
Простите! Приятного! Ой, вкусно!|Sorry! Enjoy! Ooh, tasty!|¡Perdón! ¡Que aproveche! ¡Uy, qué rico!
Разойдитесь! У вас же крылья!|Move! You've got wings, use them!|¡Quitad! ¡Que tenéis alas!
Снимите с меня брюки!|Get these trousers off me!|¡Quitadme estos pantalones!
Почему в гору?! Море же внизу!|Why uphill?! The sea's down there!|¿¡Por qué cuesta arriba!? ¡El mar está abajo!
На красный стоит! Воспитанный!|It stops at red! Such manners!|¡Para en rojo! ¡Qué educada!
Не меня! Его! Он кожаный!|Not me! Him! He's leather!|¡A mí no! ¡A ella, que es de cuero!
Кто налил воду в фонтан?!|Who put water in the fountain?!|¿¡Quién ha echado agua en la fuente!?
Не подыгрывай! Я не успеваю!|Stop playing along! I can't keep up!|¡No me acompañes! ¡No llego!
Беги! Я тебя завтра догоню!|Go on! I'll catch you tomorrow!|¡Corre! ¡Ya te pillo mañana!
Вернись! Я больше не буду на тебе сидеть!|Come back! I'll never sit on you again!|¡Vuelve! ¡No me sentaré más en ti!
Это не мой.|This isn't mine.|Esta no es la mía.
Это мой! А ваш уже на пляже.|That's mine! Yours is at the beach.|¡Es la mía! La suya ya está en la playa.
Он вам тоже заказал.|It ordered for you too.|Ha pedido también para usted.`);
}
