// Карта: один большой мир на все семь глав. Никита идёт по дороге, едет поездом в Муром, летит в Барселону и домой, в Башню.
// Наружу City: ch и sel (глава и точка, последняя точка — босс), pos(i) — где точка на экране, open(i), go(), world — виден ли весь мир.
// Боссы стоят на своих местах: пока к боссу не открыта дорога, это тёмный силуэт в нейтральной позе; побеждённые живут рядом с флажком.
// Имя главы на карте появляется, когда она пройдена; до этого «Глава N».
const City = (() => {
  const A = WorldArt, WW = A.W, WH = A.H, TOP = 22, BOT = 218, Z0 = VW / WW;
  // Точки глав по порядку, последняя — босс
  const AT = [
    [[80, 730], [165, 714], [245, 734], [325, 714], [404, 734], [484, 718]],
    [[566, 734], [644, 716], [722, 734], [812, 716]],
    [[796, 602], [714, 584], [634, 602], [552, 584]],
    [[468, 602], [390, 584], [306, 600]],
    [[986, 300], [1054, 270], [1130, 306], [1210, 286]],
    [[1004, 596], [1078, 570], [1150, 604], [1218, 648], [1290, 608], [1376, 572]],
    [[196, 602], [112, 604], [112, 262]],
  ];
  const cub = (a, b, d, e) => Array.from({ length: 61 }, (_, i) => { const t = i / 60, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k]); });
  // Особые переходы: ключ — номер точки, из которой выходим (сквозной)
  const G = [], FIRST = []; AT.forEach((l, k) => { FIRST.push(G.length); l.forEach((p, i) => G.push({ ch: k + 1, i, p, boss: i === l.length - 1 })); });
  const VIA = {
    [FIRST[2] - 1]: [['walk', [[850, 706], [866, 660], [848, 616]]]],
    [FIRST[4] - 1]: [['walk', [[262, 580], [238, 520], [236, 484]]], ['train', A.RAIL], ['walk', [[922, 312]]]],
    [FIRST[5] - 1]: [['walk', [[1262, 262], [1290, 256]]], ['plane', cub([1290, 256], [1500, 170], [1270, 470], [962, 590])], ['walk', []]],
    [FIRST[6] - 1]: [['walk', [[1408, 596]]], ['plane', cub([1408, 596], [1500, -120], [430, -110], [240, 606])], ['walk', []]],
    [G.length - 2]: [['walk', [[112, 576]]], ['lift', [[112, 570], [112, 268]]], ['walk', []]],
  };
  const P = []; // шаги по 2 точки: [x, y, вид]
  const put = (a, b, k) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, k]); };
  G.forEach((q, n) => { q.s = P.length; const to = G[n + 1]; if (!to) { P.push([...q.p, 'walk']); return; } let at = q.p; for (const [k, l] of VIA[n] || []) for (const p of l) { put(at, p, k); at = p; } put(at, to.p, 'walk'); });
  const RUN = []; P.forEach((p, i) => { const r = RUN[RUN.length - 1]; if (r && r.k === p[2]) r.b = i; else RUN.push({ k: p[2], a: i, b: i }); });
  const TRAIN = RUN.find(r => r.k === 'train'), FLY = RUN.filter(r => r.k === 'plane'), LIFT = RUN.find(r => r.k === 'lift');
  const COL = [['#dcd8e6', '#6a6684'], ['#ecdcc4', '#8a7466'], ['#d0daec', '#5a6a8c'], ['#dcd8e6', '#6a6684'], ['#ecd6a6', '#8a6a40'], ['#fdeccf', '#a86a50'], ['#dcd8e6', '#6a6684']];
  const roads = () => G.slice(0, -1).map((q, n) => ({ pts: P.slice(q.s, G[n + 1].s + 1).filter((p, i) => p[2] === 'walk' && i % 2 === 0), col: COL[q.ch - 1][0], edge: COL[q.ch - 1][1] })).filter(r => r.pts.length);
  const gi = (ch, i) => FIRST[ch - 1] + i, at = s => P[clamp(Math.round(s), 0, P.length - 1)];
  // Непройденные места серые. Чьё место: глава, чья дорога ближе (дорога в главу — уже её), край неровный
  let own = null; const mixes = new Map();
  function owner() {
    if (own) return own; own = new Uint8Array(WW * WH); const pts = []; G.forEach((q, n) => { const a = n ? G[n - 1].s : 0; for (let i = a; i <= q.s; i += 9) if (P[i][2] !== 'plane') pts.push([P[i][0], P[i][1], q.ch]); }); for (let y = 280; y < 560; y += 30) pts.push([112, y, 7]);
    const w = WW / 8, h = WH / 8 + 1 | 0, D = Array.from({ length: 7 }, () => new Float32Array((w + 2) * (h + 2)).fill(1e9)); for (let j = 0; j < h + 2; j++) for (let i = 0; i < w + 2; i++) for (const [a, b, ch] of pts) { const q = Math.hypot(a - i * 8, (b - j * 8) * 1.15), k = j * (w + 2) + i; if (q < D[ch - 1][k]) D[ch - 1][k] = q; }
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) { const i = x >> 3, j = y >> 3, u = (x & 7) / 8, v = (y & 7) / 8, k = j * (w + 2) + i, wob = Math.sin(x / 17 + y / 23) * 5 + Math.sin(y / 11 - x / 29) * 4 + BAYER[(y & 3) * 4 + (x & 3)] * 14; let m = 1e9, o = 1; for (let ch = 0; ch < 7; ch++) { const d = D[ch], q = (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + w + 2] * (1 - u) + d[k + w + 3] * u) * v + (ch & 1 ? wob : -wob); if (q < m) { m = q; o = ch + 1; } } own[y * WW + x] = o; } return own;
  }
  // Мир, в котором открыты главы до n включительно
  function mix(n) {
    const im = A.canvas(roads()); if (n >= CH_N) return im; let k = mixes.get(n); if (k && k.of === im) return k; const o = owner(); k = mkCanvas(WW, WH); k.of = im; const g = k.getContext('2d'); g.drawImage(im, 0, 0); const q = g.getImageData(0, 0, WW, WH), d = q.data; for (let i = 0, p = 0; i < o.length; i++, p += 4) if (o[i] > n) { const l = (d[p] * .3 + d[p + 1] * .55 + d[p + 2] * .15) * .72 + 34; d[p] = l * .97; d[p + 1] = l * .97; d[p + 2] = l * 1.06; } g.putImageData(q, 0, 0); if (mixes.size > 2) mixes.clear(); mixes.set(n, k); return k;
  }
  const greys = new WeakMap(), grey = im => { let k = greys.get(im); if (!k) { k = mkCanvas(im.width, im.height); const g = k.getContext('2d'); g.drawImage(im, 0, 0); const q = g.getImageData(0, 0, im.width, im.height), d = q.data; for (let p = 0; p < d.length; p += 4) { const l = (d[p] * .3 + d[p + 1] * .55 + d[p + 2] * .15) * .72 + 34; d[p] = d[p + 1] = l * .97; d[p + 2] = l * 1.06; } g.putImageData(q, 0, 0); greys.set(im, k); } return k; };
  const TX = {
    gena: [L0('С рюкзаком не положено. Без рюкзака тоже.|No backpacks allowed. No people either.|Con mochila no. Sin mochila, tampoco.'), L0('Проходите. Рюкзак узнаю.|Go on in. I know that backpack.|Pase. Esa mochila me suena.')],
    vadim: [L0('Вижу, идёте голодный! Я подожду!|I see a hungry man! I\'ll wait!|¡Veo que viene con hambre! ¡Le espero!'), L0('Вам добавки? Уже положил!|Seconds? Already served!|¿Repite? ¡Ya se lo he puesto!')],
    ivan: [L0('Заходи. Или не заходи. Дверь закрой!|Come in. Or don\'t. Shut the door!|Pasa. O no pases. ¡Cierra la puerta!'), L0('Я с вами. Или без вас. Но с вами.|I\'m with you. Or not. But with you.|Voy con vosotros. O no. Pero voy.')],
    kir: [L0('Сорок один... Не мешай, собьюсь!|Forty-one... Quiet, I\'ll lose count!|Cuarenta y uno... ¡Calla, que me pierdo!'), L0('Ты прошёл сорок шагов. Мало!|You walked forty steps. Not enough!|Has dado cuarenta pasos. ¡Pocos!')],
    ilia: [L0('А в Барселоне карта больше!|The map is bigger in Barcelona!|¡En Barcelona el mapa es más grande!'), L0('Садись на чемодан! Только не на этот!|Sit on a suitcase! Not this one!|¡Siéntate en una maleta! ¡En esta no!')],
    bodryak: [L0('Ты зевнул! Я всё видел!|You yawned! I saw that!|¡Has bostezado! ¡Lo he visto!'), L0('Хр-р-р... Бодрее... Хр-р...|Zzz... Wake up... Zzz...|Zzz... Despierta... Zzz...')],
    twin: [L0('Я уже наверху. А ты?|I\'m already up here. And you?|Yo ya estoy arriba. ¿Y tú?'), L0('Ладно. Прилягу. На минутку.|Fine. I\'ll lie down. One minute.|Vale. Me tumbo. Un minuto.')],
  };
  // --- Боссы: какой кадр откуда. ok — побеждён ---
  const cell = (k, f) => { if (k === 'vadim' && f > 15) { const im = friendSheet('vadim2'), [x, y] = VADIM2.at[f - 16]; return im && { im, sx: (f - 16) % 4 * 192, sy: (f - 16 >> 2) * 192, w: 192, h: 192, ax: x, ay: y, s: .5 }; } const im = friendSheet(k); return im && { im, sx: f % 4 * 192, sy: (f >> 2) * 192, w: 192, h: 192, ax: 96, ay: 182, s: .5 }; };
  function bossIm(id, t, ok, dark) {
    if (dark && ['vadim', 'ivan', 'kir', 'ilia'].includes(id)) return cell(id, 0); if (dark) t = 0;
    if (id === 'vadim') return cell('vadim', ok ? t % 200 < 120 ? 20 : 0 : t % 240 < 130 ? 2 : 0);
    if (id === 'ivan') return cell('ivan', ok ? 15 : t % 360 < 150 ? 2 : t % 360 < 300 ? 12 : 13);
    if (id === 'kir') return cell('kir', ok ? 15 : t % 90 < 46 ? 12 : 13);
    if (id === 'ilia') return cell('ilia', ok ? 15 : t % 300 < 150 ? 3 : 12);
    if (id === 'gena') { const a = enemyArt('gena', 0), im = ok ? a.extra.read[t % 300 < 200 ? 0 : 1] : a.idle[t >> 5 & 1]; return { im, sx: 0, sy: 0, w: im.width, h: im.height, ax: a.ax, ay: a.ay, s: .7 }; }
    if (id === 'bodryak') { const im = Bodryak.man(0); return { im, sx: 0, sy: 0, w: im.width, h: im.height, ax: 21, ay: 57, s: 1 }; }
    return H2.pants && { im: H2.pants, sx: (t >> 5 & 1) * 96, sy: 0, w: 96, h: 80, ax: 44, ay: 78, s: 1 };
  }
  const soft = new Map(); 
  // Тёмный силуэт с мягким краем. Без фильтров холста (в Safari их нет): уменьшаем со сглаживанием, закрашиваем и растягиваем обратно
  function blurred(id, b) { const K = id + b.sx + ',' + b.sy + (b.im.width || 0), Q = .62; let k = soft.get(K); if (!k) { k = mkCanvas(Math.ceil(130 * Q), Math.ceil(130 * Q)); const g = k.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.scale(Q, Q); g.translate(65, 118); g.scale(b.s, b.s); g.drawImage(b.im, b.sx, b.sy, b.w, b.h, -b.ax, -b.ay, b.w, b.h); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; const q = g.createLinearGradient(0, 0, 0, k.height); q.addColorStop(.1, '#4a3a78'); q.addColorStop(.9, '#170d2a'); g.fillStyle = q; g.fillRect(0, 0, k.width, k.height); if (soft.size > 40) soft.clear(); soft.set(K, k); } c.imageSmoothingEnabled = true; c.drawImage(k, -65, -118, 130, 130); c.imageSmoothingEnabled = false; }

  const BIG = 1.25; // боссы крупнее Никиты
  const chName = ch => save2.boss[C_(ch).boss] ? ch + '. ' + tr(C_(ch).name) : tr('Глава ') + ch;
  const M = {
    chName,
    id: 'city', pausable: true, help: L0('{move}: идти. {b}: ближе или дальше. Проиграл мини-игру? Не беда, путь открыт.|{move}: walk. {b}: zoom. Lost a mini-game? No matter, the way is open.|{move}: andar. {b}: acercar o alejar. ¿Perdiste un minijuego? Tranquilo, el camino sigue abierto.'), music: 'e_map', quit() { goto(Title2); },
    z: 1, s: undefined, near: false, // карта открывается целиком; near — игрок сам приблизил, помним до перезагрузки
    enter(ch, node) {
      save2.ch = chNow(save2); this.t = 0; this.st = 0; this.world = !this.near; this.z = this.world ? Z0 : 1; this.msg = null; const old = this.s, was = this.ch; this.ch = clamp(ch || save2.ch, 1, Math.min(CH_N, save2.ch)); const C = C_(this.ch), n = C.nodes.findIndex(q => !save2.done[q.id]); this.sel = node !== undefined ? clamp(node, 0, C.nodes.length) : n < 0 ? C.nodes.length : n; save2.at = 'city';
      const st = save2.stat, to = G[gi(this.ch, this.sel)].s, prev = this.sel > 0 ? G[gi(this.ch, this.sel) - 1].s : to; this.trip = 0; this.part = 0; this.show = 0;
      // Новая глава впервые: дорога от прошлого босса, серое место набирает цвет
      if (this.ch === save2.ch && this.ch > 1 && this.sel === 0 && !((+st.map || 1) >= this.ch)) { this.s = G[FIRST[this.ch - 1] - 1].s; this.trip = 1; this.part = 120; } else this.s = old !== undefined && was === this.ch && Math.abs(old - to) <= Math.max(60, Math.abs(prev - to)) ? old : to;
      if (this.ch === save2.ch) st.map = Math.max(+st.map || 1, this.ch); this.tip = !this.trip; if (this.tip) this.tips(); this.face = 1; this.cam = null; this.look(1); if (this.trip) { this.show = 130; this.z = Z0; } store();
    },
    tips() { const s = save2.stat; if (!s.tips || typeof s.tips !== 'object') s.tips = {}; if (this.ch === save2.ch) for (const [k, on, l, f] of TIPS) if (!s.tips[k] && on()) { s.tips[k] = 1; say(l, f); store(); break; } },
    last() { return C_(this.ch).nodes.length; },
    open(i) { const C = C_(this.ch); return i === 0 || !!save2.boss[C.boss] || !!save2.done[C.nodes[i - 1].id]; },
    // Камера держит Никиту чуть выше нижней плашки
    look(k) { const p = at(this.s), x = clamp(p[0], VW / 2, WW - VW / 2), y = clamp(p[1] + (G[gi(this.ch, this.sel)].boss && !this.trip ? -30 : 8), 135, WH - 135); if (!this.cam) this.cam = [x, y]; this.cam[0] += (x - this.cam[0]) * k; this.cam[1] += (y - this.cam[1]) * k; },
    scr(x, y) { const k = (1 - this.z) / (1 - Z0), X = lerp(this.cam[0], WW / 2, k), Y = lerp(this.cam[1], WH / 2, k); return [(x - X) * this.z + 240, (y - Y) * this.z + 135 - 13 * k]; }, // на общем виде мир чуть выше, под ним строка ленивца
    // Где точка на экране; что за краем, прижато к краю: касание туда всё равно ведёт к ней
    pos(i) { const [x, y] = this.scr(...G[gi(this.ch, i)].p); return [clamp(x, 8, VW - 8), clamp(y, TOP + 10, BOT - 8)]; },
    pick(n) { const q = G[n]; if (!q) return false; if (q.ch > save2.ch) { this.msg = { s: 'Сначала предыдущая точка', n: 110 }; Sound.sfx.dead(); return false; } this.ch = q.ch; this.sel = q.i; this.st = 0; this.msg = null; beep(); return true; },
    // Стрелка ведёт к соседней точке в эту сторону; если в эту сторону никого, вправо — вперёд, влево — назад
    step(dx, dy) { const n = gi(this.ch, this.sel), p = G[n].p, dot = q => { if (!q) return -1; const x = q.p[0] - p[0], y = q.p[1] - p[1]; return (x * dx + y * dy) / Math.hypot(x, y); }, a = dot(G[n + 1]), b = dot(G[n - 1]); if (Math.max(a, b) > .3) return this.pick(a >= b ? n + 1 : n - 1); if (dx) { if (a > 0 && b > 0 || a <= 0 && b <= 0) return this.pick(dx > 0 ? n + 1 : n - 1); return this.pick(a > b ? n + 1 : n - 1); } return false; },
    update() {
      this.t++; this.st++; if (this.msg && --this.msg.n <= 0) this.msg = null; if (this.show > 0) { this.show--; if (anyOk() || hit.l || hit.r || hit.u || hit.d || hit.c) { for (const k in hit) hit[k] = 0; this.show = 0; } if (this.show > 0) { if (this.part > 0 && this.t > 30) this.part--; return; } } if (this.part > 0) this.part--;
      const to = G[gi(this.ch, this.sel)].s, d = to - this.s, far = Math.abs(d); if (this.trip && this.z < 1) { /* осмотрелись и поехали */ } else if (far > .01) { const v = this.trip ? at(this.s)[2] === 'walk' ? 1 : at(this.s)[2] === 'plane' ? 3.4 : 2.2 : clamp(far / 14, 1.7, 22); this.s = near(this.s, to, v); }
      if (this.trip && far < .5) { this.trip = 0; this.st = 0; } if (!this.trip && !this.tip) { this.tip = true; this.tips(); }
      this.look(far > 200 && !this.trip ? .3 : .14); this.z = near(this.z, this.world && !this.trip ? Z0 : 1, .045);
      if (this.trip) { if (anyOk() || hit.l || hit.r || hit.u || hit.d || hit.c) { for (const k in hit) hit[k] = 0; this.s = to; this.part = Math.min(this.part, 30); } return; }
      if (hit.r) this.step(1, 0); else if (hit.l) this.step(-1, 0); else if (hit.u) this.step(0, -1); else if (hit.d) this.step(0, 1);
      if (hit.c && dealsOpen()) { goto(Deals); return; } if (hit.b) { this.zoom(); return; } if (hit.ok || hit.a) this.go();
    },
    zoom() { this.world = !this.world; this.near = !this.world; beep(); },
    go() { const C = C_(this.ch), i = this.sel; if (!this.open(i)) { Sound.sfx.dead(); this.msg = { s: 'Сначала предыдущая точка', n: 110 }; return; } playNode(i < this.last() ? C.nodes[i] : { id: C.boss, t: 'boss', name: WHO[bossWho(C.boss)][0] }, this.ch, i); },
    tap(x, y) {
      if (this.trip || this.show) { hit.ok = 1; return; } if (y < TOP) { if (x > 300) this.zoom(); else if (x > 200 && dealsOpen()) goto(Deals); return; }
      if (!this.world && y > BOT) { if (x > 300) this.go(); return; }
      let b = -1, m = this.world ? 24 : 34; G.forEach((q, n) => { if (q.ch > save2.ch) return; const [X, Y0] = this.scr(...q.p), Y = q.boss ? Y0 - 20 * this.z : Y0, D = Math.hypot(X - x, (Y - y) * .9); if (D < m) { m = D; b = n; } }); if (b >= 0) { if (b === gi(this.ch, this.sel)) this.go(); else this.pick(b); return; }
      if (this.world) return; const [hx, hy] = this.scr(...G[gi(this.ch, this.sel)].p), dx = x - hx, dy = y - hy; if (Math.abs(dx) > Math.abs(dy)) this.step(Math.sign(dx), 0); else this.step(0, Math.sign(dy));
    },
    // Нарисовать что-то в точке мира: f рисует вокруг нуля; big — во сколько уменьшить на общем виде
    obj(x, y, big, f) { const [X, Y] = this.scr(x, y), k = lerp(big, 1, (this.z - Z0) / (1 - Z0)); if (X < -140 || X > VW + 140 || Y < -60 || Y > VH + 150) return; c.save(); c.translate(Math.round(X * 2) / 2, Math.round(Y * 2) / 2); c.scale(k, k); if (k < 1) c.imageSmoothingEnabled = true; f(k); c.restore(); c.imageSmoothingEnabled = false; },
    draw() {
      const cur = gi(this.ch, this.sel), z = this.z, over = z < .999, ground = (im, al) => { const [X, Y] = this.scr(0, 0); c.save(); c.globalAlpha = al; c.imageSmoothingEnabled = over; c.imageSmoothingQuality = 'high'; c.translate(Math.round(X * 2) / 2, Math.round(Y * 2) / 2); if (z <= Z0 + .0001) { if (!im.far) { im.far = mkCanvas(VW * 2, VH * 2); const g = im.far.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, VW * 2, VH * 2); } c.drawImage(im.far, 0, 0, VW, VH); } else { c.scale(z, z); c.drawImage(im, 0, 0); } c.restore(); c.imageSmoothingEnabled = false; };
      ground(mix(save2.ch), 1); if (this.part > 0) ground(mix(save2.ch - 1), this.part / 120); // новое место набирает цвет
      const lock = q => q.ch > save2.ch, opened = n => { const q = G[n]; if (lock(q)) return false; const C = C_(q.ch); return q.i === 0 || !!save2.boss[C.boss] || !!save2.done[C.nodes[q.i - 1].id]; };
      // Путь: пунктир, пройденное светится; полёты белой дугой
      for (let n = 0; n + 1 < G.length; n++) { const on = opened(n + 1); for (let i = G[n].s + 5; i < G[n + 1].s - 3; i += P[i][2] === 'plane' ? 9 : 5) { const p = P[i]; if (p[2] === 'train' || p[2] === 'lift' || p[2] === 'plane' && !over && !on) continue; /* будущие рейсы видно только на общем виде */ const [x, y] = this.scr(p[0], p[1]); if (x < -5 || x > VW + 5 || y < -5 || y > VH + 5) continue; const w = over ? 2 : p[2] === 'plane' ? 5 : 4; c.fillStyle = p[2] === 'plane' ? 'rgba(28,16,48,.35)' : INK; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, over ? 3 : 5); c.fillStyle = p[2] === 'plane' ? '#ffffff' : on ? '#ffd84a' : '#8a84a0'; c.fillRect(Math.round(x), Math.round(y), w, over ? 1 : 3); } }
      const L = []; G.forEach((q, n) => { if (!q.boss) L.push({ y: q.p[1] - 6, f: () => this.tile(q, n, n === cur, opened(n)) }); });
      // Боссы
      G.forEach((q, n) => { if (!q.boss) return; const id = C_(q.ch).boss, ok = !!save2.boss[id], far = lock(q), o = { y: q.p[1], f: () => this.boss(q, id, ok, !ok && !opened(n), n === cur) }; L.push(o); });
      this.rides(L); this.hero(L); L.sort((a, b) => a.y - b.y).forEach(o => o.f());
      if (over) { this.plate(cur); this.names(); } else this.speech(cur);
      this.hud(cur);
    },
    tile(q, n, on, op) {
      const C = C_(q.ch), nd = C.nodes[q.i], did = save2.done[nd.id], r = 15 + (on ? Math.round(1 + Math.sin(this.t / 9)) : 0); this.obj(...q.p, .52, () => {
        c.fillStyle = on ? '#ffffff' : INK; c.fillRect(-r - 2, -r - 2, r * 2 + 4, r * 2 + 4); c.fillStyle = INK; c.fillRect(-r, -r, r * 2, r * 2); c.fillStyle = !op ? '#5a5474' : { mini: '#2e8ab0', ride: '#d88a2a' }[nd.t] || '#c04a38'; c.fillRect(-r + 1, -r + 1, r * 2 - 2, r * 2 - 2); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-r + 1, -r + 1, r * 2 - 2, 3);
        const im = nd.mini && typeof arcIcon === 'function' && arcIcon(nd.mini) || propImg(nd.id === 'lift' ? 'crate' : ICON[nd.mini || nd.t]), k = Math.min(1, 26 / im.width, 26 / im.height); c.globalAlpha = op ? 1 : .5; c.drawImage(op ? im : grey(im), Math.round(-im.width * k / 2), Math.round(-im.height * k / 2), im.width * k, im.height * k); c.globalAlpha = 1; if (did) starRow(-13, r + 4, save2.stars[nd.id] || 0);
      }); },
    boss(q, id, ok, far, on) {
      const t = this.t + q.ch * 57, b = bossIm(id, t, ok, far); if (!b) return; const face = id === 'twin' || id === 'gena' || id === 'bodryak' ? -1 : ['vadim', 'ilia'].includes(id) && !ok ? -1 : 1, hop = far ? Math.sin(t / 26) * .8 : id === 'bodryak' && !ok ? -Math.abs(Math.sin(t / 7) * 3) : 0;
      this.obj(...q.p, .62, () => { c.scale(BIG, BIG); c.globalAlpha = .4; c.fillStyle = INK; ell(0, 1, 24, 6); c.globalAlpha = 1; if (on) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 1, 28 + Math.sin(this.t / 9), 8, 0, 0, 7); c.stroke(); }
        if (ok) { const f = WorldArt.A.flag(); c.drawImage(f, 34, -29); } c.save(); c.translate(0, hop); c.scale(face, 1); if (far) blurred(id, b); else { c.scale(b.s, b.s); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(b.im, b.sx, b.sy, b.w, b.h, -b.ax, -b.ay, b.w, b.h); } c.restore(); if (far) text(c, '?', 0, -50 + hop, '#ffd84a', { align: 'center', scale: 2, line: INK });
        if (ok && (id === 'bodryak' || id === 'twin')) propAt('sleepZ', 16, -52 - (t >> 2) % 12, 0); }); },
    // Поезд и самолёт: везут Никиту либо стоят там, где он вышел
    rides(L) {
      const s = this.s, back = G[gi(this.ch, this.sel)].s < s, put = (p, y, f, k = .6) => L.push({ y, f: () => this.obj(p[0], p[1], k, f) });
      { const on = s >= TRAIN.a && s <= TRAIN.b, h = on ? s : s < TRAIN.a ? TRAIN.a + 48 : TRAIN.b, cs = ['#3a6aa8', '#3a8a6a']; [WorldArt.A.loco(), WorldArt.A.wagon(cs[0]), WorldArt.A.wagon(cs[1])].map(q => save2.ch < 5 || save2.ch === 5 && this.part > 60 ? grey(q) : q).forEach((im, i) => { const p = at(clamp(on && back ? h + 0 + i * 19 : h - i * 19, TRAIN.a, TRAIN.b)); put(p, p[1] + 2, () => { c.scale(on && back ? -1 : 1, 1); c.drawImage(im, -im.width / 2, -im.height + 5 + (on && this.t >> 2 & 1)); if (!i && on) for (let j = 0; j < 4; j++) { const q = (this.t + j * 9) % 36; c.globalAlpha = .7 - q / 55; c.fillStyle = '#ffffff'; ell(9 - q, -26 - q * .6, 3 + q / 7, 3 + q / 8); c.globalAlpha = 1; } }); }); }
      const f = FLY.find(r => s >= r.a && s <= r.b), im = save2.ch < 6 || save2.ch === 6 && this.part > 60 ? grey(WorldArt.A.plane()) : WorldArt.A.plane(); if (f) { const i = Math.round(s), p = at(i), a = at(Math.max(f.a, i - 6)), b = at(Math.min(f.b, i + 6)), q = (s - f.a) / (f.b - f.a), up = Math.sin(q * Math.PI) * 26; let dx = b[0] - a[0], dy = b[1] - a[1]; if (back) { dx = -dx; dy = -dy; } const sx = dx < 0 ? -1 : 1; put([p[0], p[1] + 18 + up], 2000, () => { c.globalAlpha = .25; c.fillStyle = INK; ell(0, 0, 26, 6); c.globalAlpha = 1; }); put([p[0], p[1]], 2001, () => { c.scale(sx, 1); c.rotate(clamp(Math.atan2(dy, Math.abs(dx)), -.7, .7)); c.drawImage(im, -34, -20); }); }
      else { const p = s < FLY[0].a ? [1330, 254] : s < FLY[1].a ? [1404, 604] : [240, 606]; if (s < FLY[1].b) put(p, p[1], () => { c.scale(s < FLY[0].a ? 1 : -1, 1); c.drawImage(im, -34, -30); }); }
    },
    hero(L) {
      const s = this.s, p = at(s), k = p[2]; if (k === 'train' || k === 'plane') return; const to = G[gi(this.ch, this.sel)], d = to.s - s, mv = Math.abs(d) > .5 && !(this.trip && this.z < 1); if (mv) { const q = at(s + Math.sign(d) * 5); if (Math.abs(q[0] - p[0]) > .8) this.face = Math.sign(q[0] - p[0]); }
      let m = 1e9, bo = false; for (const q of G) { const e = Math.abs(q.s - s) * 2; if (e < m) { m = e; bo = q.boss; } } const off = (bo ? 52 : 29) * clamp(1 - m / 40, 0, 1), left = k === 'lift' ? 0 : off * lerp(1.6, 1, (this.z - Z0) / (1 - Z0)); if (!mv) this.face = 1;
      L.push({ y: k === 'lift' ? 2000 : p[1] + 8, f: () => this.obj(p[0] - left, p[1] + (k === 'lift' ? 0 : 8), .72, () => { if (k === 'lift') { c.fillStyle = INK; c.fillRect(-17, -50, 34, 54); c.fillStyle = '#ffe08a'; c.fillRect(-15, -48, 30, 50); c.fillStyle = '#ffc05a'; c.fillRect(-15, -4, 30, 6); } else shadowMap(0, 1); drawHeroFrame(mv && k !== 'lift' ? 4 + (this.t >> 3) % 4 : (this.t >> 5) & 1, 0, 0, this.face); }) });
    },
    speech(cur) { const q = G[cur]; if (!q.boss || !this.open(this.sel) && !save2.boss[C_(q.ch).boss] || this.st < 26 || this.trip || Math.abs(q.s - this.s) > 2) return; const id = C_(q.ch).boss, l = wrap(tr(TX[id][save2.boss[id] ? 1 : 0]), 24), w = Math.max(...l.map(k => k.length)) * 8 + 12, h = l.length * 11 + 8, [X, Y] = this.scr(...q.p), top = id === 'gena' ? 88 : id === 'kir' ? 88 : id === 'twin' || id === 'bodryak' ? 60 : 80, x = Math.round(clamp(X - w / 2, 6, VW - w - 6)), y = Math.round(Math.max(TOP + 4, Y - top * BIG - h)); c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillRect(Math.round(X) - 4, y + h, 9, 5); c.fillStyle = '#fff4dc'; c.fillRect(x, y, w, h); c.fillRect(Math.round(X) - 3, y + h, 7, 4); l.forEach((k, i) => text(c, k, x + 6, y + 5 + i * 11, '#2a1c30')); },
    // Общий вид: имена глав над своими местами
    names() { const a = clamp((1 - (this.z - Z0) / (1 - Z0)) * 2 - 1, 0, 1); if (!a) return; c.globalAlpha = a; [[250, 782], [690, 782], [806, 438], [300, 412], [1080, 364], [1170, 716], [262, 262]].forEach(([x, y], k) => { const C = C_(k + 1), [X, Y] = this.scr(x, y), s = chName(k + 1), q = this.box, w = Type.width(c, s, 1.2) + 10, on = k + 1 === this.ch, ok = save2.boss[C.boss]; const x0 = Math.round(clamp(X - w / 2, 2, VW - w - 2)); if (q && x0 < q[0] + q[2] + 3 && x0 + w > q[0] - 3 && Y - 8 < q[1] + q[3] + 3 && Y + 9 > q[1] - 3) return; /* под табличкой не прячем половину подписи */ c.fillStyle = INK; c.fillRect(x0 - 1, Math.round(Y) - 8, w + 2, 17); c.fillStyle = on ? '#ffd84a' : ok ? '#a8e85c' : k + 1 > save2.ch ? '#b8b0cc' : '#fff4dc'; c.fillRect(x0, Math.round(Y) - 7, w, 15); text(c, s, x0 + 5, Math.round(Y) - 4, '#2a1c30', { scale: 1.2 }); }); c.globalAlpha = 1; },
    // Общий вид: имя выбранной точки над ней и строка ленивца внизу
    plate(cur) {
      this.box = null; if (this.z > Z0 + .01 || this.trip || this.show) return; const C = C_(this.ch), n = C.nodes[this.sel], op = this.open(this.sel), nm = tr(n ? n.name : op ? WHO[bossWho(C.boss)][0] : '???'), go = this.msg ? tr(this.msg.s) : op ? hintKeys('{ok}: играть') : '', w = Math.ceil(Math.max(Type.width(c, nm, 1.4), go.length * 8)) + 14, h = go ? 31 : 20, [X, Y] = this.scr(...G[cur].p); let y = Math.round(Y - (n ? 34 : 64) - h); if (y < TOP + 3) y = Math.round(Y + 8); const x = Math.round(clamp(X - (n ? 6 : 0) - w / 2, 3, VW - w - 3)); this.box = [x, y, w, h];
      c.fillStyle = INK; c.fillRect(x - 2, y - 2, w + 4, h + 4); c.fillStyle = '#ffffff'; c.fillRect(x, y, w, h); text(c, nm, x + w / 2, y + 4, '#2a1c30', { align: 'center', scale: 1.4 }); if (go) text(c, go, x + w / 2, y + 20, this.msg ? '#c8283a' : '#3a7a2a', { align: 'center' });
      const u = SLOTH[this.st > 1200 ? 'wait' : op ? n ? n.id : C.boss : 'shut'], ln = n && n.t === 'mini' ? '' : chargeLine(tr('В бой: ')); c.fillStyle = INK; c.fillRect(0, VH - 14, VW, 14); if (u) text(c, tr('Ленивец: ') + tr(u), 6, VH - 11, '#c8e0ff', { scale: 1.1 }); if (ln) text(c, ln, clamp(X, ln.length * 4 + 4, VW - ln.length * 4 - 4), y > Y ? y + h + 5 : y - 12, '#a8e85c', { align: 'center', shadow: INK });
    },
    hud(cur) {
      const C = C_(this.ch), n = C.nodes[this.sel], op = this.open(this.sel); c.fillStyle = 'rgba(18,10,28,.88)'; c.fillRect(0, 0, VW, TOP); text(c, chName(this.ch), 8, 5, '#ffd84a', { scale: 1.5 });
      let x = 472; if (dealsOpen()) { const s = String(save2.rub); propAt('coin', x - 6, 11, 0); text(c, s, x - 16, 8, '#ffe08a', { align: 'right' }); x -= 28 + s.length * 8; } { let s = keyName('b') + ': ' + tr(this.world ? 'ближе' : 'весь мир'); if (x - s.length * 8 - (dealsOpen() ? 16 + (keyName('c') + ': ' + tr('лавка') + '!').length * 8 : 0) < 14 + Type.width(c, chName(this.ch), 1.5)) s = keyName('b') + ': ' + (this.world ? '+' : '-'); /* длинные имена клавиш: коротко, чтобы не налезть на главу */ text(c, s, x, 8, '#fff4dc', { align: 'right' }); x -= s.length * 8 + 16; } if (dealsOpen()) { const can = TREE.some(q => !save2.tree.includes(q.id) && treeOpen(q) && save2.rub >= q.c); text(c, keyName('c') + ': ' + tr('лавка') + (can ? '!' : ''), x, 8, can && this.t & 16 ? '#ffd84a' : '#fff4dc', { align: 'right' }); }
      if (this.world || this.z < .9 || this.trip || this.show) return;
      c.fillStyle = INK; c.fillRect(0, BOT, VW, VH - BOT); c.fillStyle = '#fff4dc'; c.fillRect(0, BOT + 2, VW, VH - BOT - 2); const nm = tr(n ? n.name : op ? WHO[bossWho(C.boss)][0] : '???'); text(c, nm, 46, BOT + 7, '#2a1c30', { scale: 1.8 }); const w = Type.width(c, nm, 1.8), ty = this.msg ? this.msg.s : n ? { fight: 'драка', ride: 'драка на ходу', mini: 'мини-игра' }[n.t] : 'босс'; text(c, ty, 54 + w, BOT + 12, this.msg ? '#c8283a' : '#8a6a5a');
      text(c, hintKeys('{ok}: играть'), 470, BOT + 12, op ? '#3a7a2a' : '#a89a90', { align: 'right' }); const u = SLOTH[this.st > 1200 ? 'wait' : op ? n ? n.id : C.boss : 'shut']; c.drawImage(ART.sloth[0], 6, BOT + 12); propAt('sleepZ', 36, BOT + 12 - (this.t >> 2) % 10, 0); if (u) wrap(tr(u), 52).slice(0, 2).forEach((k, i) => text(c, k, 46, BOT + 27 + i * 11, '#5a4a58'));
      const ln = n && n.t === 'mini' ? '' : chargeLine(tr('В бой: ')); if (ln) text(c, ln, 240, BOT - 12, '#a8e85c', { align: 'center', shadow: INK });
    },
    state() { return { sel: this.sel, c: this.ch, s: this.s, z: this.z, trip: this.trip }; },
  };
  return M;
})();
addTR(`весь мир|whole world|mundo entero
ближе|closer|más cerca
Ленивец: |Sloth: |Perezoso: `);
