// Мини-игра «Розлив»: одна лента, три поста (налить, закупорить, наклеить), в каждый момент занят один.
// Посты разнесены так, что при шаге GAP бутылки проходят их строго по очереди: пробка → налив → этикетка → пробка…
{
  const GAP = 200, FL = 198, F0 = 72, F1 = 146, CX = 250, L0 = 350, L1 = 412, END = 446, LEN = 74 * 60;
  const LV = [{ v: 1.08, up: .3, crack: .1, gold: .1, slow: .09, goat: 1150, k: 1 }, { v: 1.24, up: .34, crack: .14, gold: .1, slow: .1, goat: 820, k: .88 }, { v: 1.4, up: .38, crack: .18, gold: .11, slow: .1, goat: 620, k: .78 }];
  const S3 = [.84, .8, .78], S2 = .6, S1 = .3; // пороги звёзд по доле качества
  // Формы: высота, полуширина тела, плечи, горлышко (полуширина 4), метка (доля высоты)
  const SHAPE = [{ h: 54, w: 11, sh: 34, mark: .6 }, { h: 46, w: 17, sh: 26, round: 1, mark: .5 }, { h: 48, w: 13, sh: 34, mark: .64 }, { h: 60, w: 8, sh: 42, mark: .66 }];
  const DRINK = [['#e8417a', '#ff9ac0'], ['#f0a028', '#ffe28a'], ['#7e3cd0', '#d0a4ff'], ['#38b8a0', '#b0f8e0']], GLASS = [['#1c4a3c', '#62b47c'], ['#28406a', '#7cbcf8'], ['#4a2c50', '#c08ad0'], ['#5a3418', '#dc9a50']];
  let G = null, K = null, A = null;
  const half = (s, y) => { const S = SHAPE[s]; if (y > S.h - 1) return 0; if (y > S.sh + 8) return 4; if (y > S.sh) return Math.round(lerp(S.w, 4, (y - S.sh) / 8)); return S.round ? Math.round(S.w * Math.sqrt(Math.max(.3, 1 - Math.pow((y - 15) / 19, 2)))) : y < 2 ? S.w - 1 : S.w; }; // y — от донышка вверх

  const art = () => {
    const bottle = (s, kind) => { // задняя стенка и передний слой: контур, блики, рисунок
      const S = SHAPE[s], W = 44, H = 64, gl = kind === 'gold' ? ['#8a5a10', '#ffd84a'] : kind === 'crack' ? ['#3c3c4c', '#a8a8c0'] : kind === 'slow' ? ['#2c4a78', '#8fc4f0'] : GLASS[s], b = new Px(W, H), f = new Px(W, H);
      for (let y = 0; y < S.h; y++) { const w = half(s, y), Y = H - 2 - y; for (let x = -w; x < w; x++) b.p(22 + x, Y, gl[0]); f.p(22 - w, Y, gl[1]).p(21 + w, Y, gl[1]).p(21 - w, Y, INK).p(22 + w, Y, INK); const wu = half(s, y + 1); for (let q = wu; q < w; q++) f.p(21 - q, Y - 1, INK).p(22 + q, Y - 1, INK); if (y > 4 && y < S.sh - 2 && y !== 12 && w > 5) f.p(22 - w + 3, Y, '#ffffff'); if (y > S.sh + 8 && y < S.h - 3) f.p(20, Y, gl[1]); }
      const w0 = half(s, 0); f.r(22 - w0, H - 1, w0 * 2, 1, INK); f.r(17, H - 1 - S.h, 10, 4, INK); f.r(18, H - S.h, 8, 2, gl[1]);
      if (kind === 'crack') { f.l(22, 24, 26, 32, '#ffffff'); f.l(26, 32, 20, 40, '#ffffff'); f.l(20, 40, 25, 50, '#ffffff'); f.l(26, 32, 31, 35, '#ffffff'); f.l(20, 40, 14, 43, '#ffffff'); f.l(25, 50, 22, 57, '#ffffff'); }
      if (kind === 'slow') { const y = H - 22; f.e(22, y, 11, 8, '#f4f4fa'); f.l(13, y + 1, 18, y - 1, '#24386f', 4); f.l(31, y + 1, 26, y - 1, '#24386f', 4); f.r(14, y, 4, 1, '#ffffff'); f.r(26, y, 4, 1, '#ffffff'); f.r(21, y + 1, 3, 2, '#24386f'); f.r(20, y + 5, 5, 1, '#24386f'); }
      if (kind === 'gold') { f.r(27, 14, 1, 5, '#ffffff'); f.r(25, 16, 5, 1, '#ffffff'); }
      return { b: b.canvas(), f: f.canvas() };
    };
    const lab = [['#fff4dc', '#e8417a'], ['#ffe254', '#2c58a8'], ['#e8f4ff', '#b4641c'], ['#ffd8e8', '#3a7a3a']].map(([p, q]) => spr(22, 18, g => { g.r(1, 1, 20, 16, p); g.r(1, 1, 20, 3, q); g.r(1, 14, 20, 3, q); g.s(6, 5, ['.##..##..', '#..##..#.', '#.......#', '.#.....#.', '..#...#..', '...###...', '....#....'], { '#': q }); }));
    const cork = spr(12, 14, g => { g.poly([[2, 1], [10, 1], [9, 13], [3, 13]], '#d4a468'); g.r(2, 1, 8, 2, '#f0cc98'); g.r(8, 3, 2, 9, '#b07c44'); for (const [x, y] of [[4, 5], [6, 8], [4, 10]]) g.p(x, y, '#7c4a24'); });
    // Корпус поста: стальной ящик с заклёпками, цветной полосой и окошком лампы
    const box = col => spr(76, 40, g => { g.r(2, 2, 72, 36, '#6c7494'); g.r(2, 2, 72, 3, '#cad2e2'); g.r(2, 2, 2, 36, '#9aa4be'); g.r(72, 4, 2, 34, '#484e6a'); g.r(2, 34, 72, 4, '#2c2e44'); g.r(5, 24, 66, 8, col[0]); g.r(5, 24, 66, 2, col[1]); for (let x = 5; x < 70; x += 10) g.l(x, 31, x + 6, 25, col[2], 2); for (const [x, y] of [[3, 21], [71, 21], [71, 5]]) { g.r(x, y, 2, 2, '#ffffff'); g.p(x + 1, y + 1, '#2c2e44'); } g.r(5, 7, 53, 14, '#141c2c'); g.r(61, 8, 9, 10, '#1e1d2e'); });
    const nozzle = spr(26, 30, g => { g.r(6, 1, 14, 9, '#d29c2c'); g.r(6, 1, 14, 2, '#ffea90'); g.r(16, 3, 4, 7, '#a26c1c'); g.r(3, 10, 20, 8, '#9aa4be'); g.r(3, 10, 20, 2, '#ffffff'); g.r(17, 12, 6, 6, '#6c7494'); g.r(9, 18, 8, 8, '#6c7494'); g.r(9, 18, 3, 8, '#cad2e2'); g.r(11, 26, 4, 3, '#cad2e2'); });
    const jaw = spr(28, 18, g => { g.r(8, 1, 12, 8, '#e43a40'); g.r(8, 1, 12, 2, '#ff7468'); g.r(2, 7, 24, 5, '#9aa4be'); g.r(2, 7, 24, 2, '#ffffff'); g.r(3, 12, 4, 5, '#6c7494'); g.r(21, 12, 4, 5, '#6c7494'); });
    const pad = spr(32, 26, g => { g.r(4, 1, 24, 6, '#4488dc'); g.r(4, 1, 24, 2, '#c8e8ff'); g.r(1, 7, 30, 18, '#6c7494'); g.r(1, 7, 30, 2, '#cad2e2'); g.r(28, 9, 3, 16, '#484e6a'); });
    const belt = spr(16, 20, g => { g.r(0, 0, 16, 20, '#2c2e44'); g.r(0, 0, 16, 2, '#686e8e'); g.r(0, 2, 16, 5, '#30314a'); g.r(0, 2, 2, 5, '#100f1a'); g.r(0, 7, 16, 1, '#100f1a'); g.r(0, 8, 16, 9, '#484b68'); g.r(0, 8, 16, 1, '#969db8'); g.r(0, 17, 16, 3, '#1e1d2e'); }, null);
    const roll = [0, 1].map(f => spr(12, 12, g => { g.e(5.5, 5.5, 5, 5, '#9aa4be', '#484e6a', '#ffffff'); if (f) g.r(5, 1, 2, 10, '#2c2e44'); else g.r(1, 5, 10, 2, '#2c2e44'); }));
    const reel = spr(30, 30, g => { g.e(14.5, 14.5, 13, 13, '#fff4dc', '#d8c8a8', '#ffffff'); g.e(14.5, 14.5, 8, 8, '#ffd8e8', '#e8a8c0'); g.e(14.5, 14.5, 3.5, 3.5, '#6c7494', '#2c2e44'); });
    const B = {}; for (const k of ['', 'gold', 'crack', 'slow']) B[k] = SHAPE.map((_, s) => bottle(s, k));
    return { B, lab, cork, box: [box(['#e8417a', '#ff9ac0', '#a02458']), box(['#d29c2c', '#ffea90', '#8a5a10']), box(['#4488dc', '#c8e8ff', '#1c3470'])], nozzle, jaw, pad, belt, roll, reel };
  };

  const ratio = () => G.max ? G.sum / G.max : 0, mult = () => 1 + Math.min(3, Math.floor(G.combo / 9));
  const V = [0, .35, .72, 1]; // вес оценки: мимо, так себе, хорошо, идеально
  function start(level) {
    A = A || art(); K = miniKit(); const lv = clamp(level, 1, 3), L = LV[lv - 1];
    G = { L, lv, t: 0, v: L.v * .8, dist: 0, next: 0, n: 0, b: [], combo: 0, best: 0, rub: 0, sum: 0, max: 0, nx: 60, spill: [], pour: 0, corkT: 0, corkX: CX, corkY: 0, labT: 0, labX: 380, goat: null, goatAt: L.goat * .8, bel: 'idle', belT: 0, act: null, m: 1, eaten: 0, perfect: 0, falls: [], punch: 0, quiet: 0 };
    K.banner('НАЛЕЙ ДО МЕТКИ И ОТПУСТИ', '#ff9ac0', 150);
  }
  function spawn() {
    const g = G, r = rng(), L = g.L; let kind = ''; // первые три обычные, особые не идут подряд
    if (g.n > 2 && !g.lastK) kind = r < L.crack ? 'crack' : r < L.crack + L.gold ? 'gold' : r < L.crack + L.gold + L.slow ? 'slow' : ''; if (g.n === 4) kind = 'gold'; if (g.n === 7) kind = 'crack'; if (g.n === 10) kind = 'slow'; g.lastK = kind;
    const s = kind === 'slow' ? 1 : kind === 'gold' ? 0 : ri(0, 3); g.b.push({ x: -28, s, kind, d: ri(0, 3), fill: 0, r: [null, null, null], n: g.n++, mark: SHAPE[s].mark + (g.lv > 1 ? (rng() - .5) * .12 : 0), wob: 0, lab: null, corkQ: null });
    if (kind) { K.banner({ gold: 'ЗОЛОТАЯ! ТРОЙНАЯ ЦЕНА', crack: 'ТРЕСНУТАЯ: НЕ ТРОГАЙ', slow: 'БУТЫЛКА-ЛЕНИВЕЦ: НЕ СПЕШИ' }[kind], { gold: '#ffd84a', crack: '#ff6a5a', slow: '#8fc4f0' }[kind], 100); Sound.sfx[kind === 'gold' ? 'crystal' : kind === 'crack' ? 'clank' : 'sloth'](); }
  }
  // Оценка поста: q 0..3
  function grade(b, i, q, word, x, y) {
    const g = G; b.r[i] = q; g.sum += V[q]; g.max++; const m0 = mult(); if (q >= 2) { g.combo++; g.best = Math.max(g.best, g.combo); } else if (!q) { if (g.combo > 8) K.pop('СЕРИЯ ПРОПАЛА', 240, 96, '#ff6a5a'); g.combo = 0; } if (q === 3) g.perfect++;
    K.pop(word || ['МИМО', 'ТАК СЕБЕ', 'ХОРОШО', 'ИДЕАЛЬНО!'][q], x, y, ['#ff6a5a', '#ff9a4a', '#a8e85c', '#ffd84a'][q]); if (q === 3) { K.burst(x, y + 16, 14, ['#ffd84a', '#fff4dc', DRINK[b.d][1]], 2); Sound.sfx.pick(Math.min(12, g.combo)); } else if (q === 2) Sound.sfx.item(); else if (q === 1) Sound.sfx.dead(); else { Sound.sfx.bad(); K.shake(3); b.wob = 20; }
    if (mult() > m0) { K.banner('СЕРИЯ! МНОЖИТЕЛЬ ×' + mult(), '#ffd84a'); Sound.sfx.fire(); K.burst(240, 60, 24, ['#ffd84a', '#e8417a', '#6cf04a'], 3); }
  }
  const tol = () => ({ p: 3 * G.L.k, g: 8.5 * G.L.k, m: 15 }); // кадры
  function smash(b) { const g = G; b.gone = true; b.broke = true; g.max++; g.combo = 0; K.pop('ТРЕСНУЛА!', b.x, 120, '#ff6a5a', 1); Sound.sfx.pop(); Sound.sfx.clank(); K.shake(5); K.burst(b.x, FL - 24, 22, ['#a8a8c0', '#ffffff', '#3c3c4c'], 2.6, { floor: FL + 14, life: 50 }); }
  function doneFill(b, over) {
    const e = (b.fill - b.mark) / rate(b), a = Math.abs(e), T = tol(); b.pour = 0; g0(); const q = over || a > T.m ? 0 : a <= T.p ? 3 : a <= T.g ? 2 : 1;
    grade(b, 0, q, q > 1 ? null : e > 0 ? 'ПЕРЕЛИЛ' : 'НЕДОЛИВ', b.x, 112); if (e > T.g) { for (let i = 0; i < 12; i++) K.part(b.x, FL - SHAPE[b.s].h, (rng() - .5) * 3, -1.5 - rng() * 1.5, DRINK[b.d][i & 1], { floor: FL + 1, life: 44 }); puddle(b.x, b.d); }
  }
  const g0 = () => { G.pour = 0; }, rate = b => G.v0 / 58 * (b.kind === 'slow' ? .6 : 1), puddle = (x, d) => { if (G.spill.length < 9) G.spill.push({ x, d, t: 0 }); };

  function pressA() {
    const g = G; g.punch = 9; const c0 = g.b.find(b => !b.gone && b.kind === 'crack' && (b.x > F0 - 4 && b.x < F1 || b.x > L0 && b.x < L1)); const b = g.b.find(q => !q.gone && q.r[2] === null && q.kind !== 'crack' && q.x >= L0 && q.x <= L1);
    if (c0) return smash(c0); if (!b) return;
    g.labT = 14; g.labX = b.x; if (g.goat && g.goat.st === 'eat') { b.lab = 'eat'; g.goat.chew = 30; g.eaten++; return grade(b, 2, 0, 'БОРИС СЪЕЛ!', b.x, 112); }
    const q = Sound.beat(), e = Math.abs(q - Math.round(q)) * 3600 / Sound.bpm, T = tol(), r = e <= T.p * 1.1 ? 3 : e <= T.g ? 2 : 1; b.lab = 'ok'; b.tilt = r === 1 ? (rng() < .5 ? -1 : 1) * .3 : r === 2 ? .08 : 0; Sound.sfx.land(); grade(b, 2, r, r === 1 ? 'НЕ В ТАКТ' : null, b.x, 112);
  }
  function pressB() {
    const g = G, T = tol(), near2 = g.b.filter(b => !b.gone && b.r[1] === null && Math.abs(b.x - CX) < 34).sort((p, q) => Math.abs(p.x - CX) - Math.abs(q.x - CX))[0], shoo = g.goat && g.goat.st !== 'go';
    if (near2 && (!shoo || Math.abs(near2.x - CX) < T.m * g.v)) {
      g.corkT = 16; g.punch = 9; if (near2.kind === 'crack') return smash(near2); const e = Math.abs(near2.x - CX) / g.v, q = e <= T.p ? 3 : e <= T.g ? 2 : e <= T.m ? 1 : 0; Sound.sfx.slam(); g.corkY = FL - SHAPE[near2.s].h;
      if (q) { near2.corkQ = q; near2.cd = q === 3 ? 0 : (CX - near2.x) * .4; } else { near2.corkQ = 0; g.falls.push({ x: CX, y: 130, vx: near2.x > CX ? -1.4 : 1.4, vy: 0, t: 0 }); } return grade(near2, 1, q, q === 1 ? 'КРИВОВАТО' : null, CX, 100);
    }
    if (shoo) { const h = g.goat; h.st = 'go'; h.t = 0; g.rub += 5; Sound.sfx.boing(); K.pop('БРЫСЬ! +5', 330, 186, '#a8e85c'); K.burst(h.x, 236, 10, ['#f0ead8', '#c0b498'], 2); return; }
    g.corkT = 16; g.corkY = 150; Sound.sfx.clank(); g.falls.push({ x: CX, y: 134, vx: 1, vy: 0, t: 0 });
  }
  function check(b) { // Белочка смотрит на готовую бутылку
    const g = G; b.seen = true; if (b.kind === 'crack') { g.bel = 'throw'; g.belT = 40; g.rub += 3; K.pop('В УТИЛЬ +3', 440, 112, '#cad2e2'); Sound.sfx.throw(); b.kick = { vx: 2.4, vy: -4.6, y: 0, r: 0 }; return; }
    const q = b.r.reduce((s, v) => s + V[v || 0], 0) / 3, sum = Math.round(9 * q * mult() * (b.kind === 'gold' ? 3 : 1)); g.rub += sum; const ok = q >= .5; g.bel = ok ? 'dance' : 'hit'; g.belT = 50; K.pop(ok ? (q > .95 ? 'ВЫСШИЙ СОРТ' : 'ГОДИТСЯ') : 'БРАК', 440, 100, ok ? '#a8e85c' : '#ff6a5a'); if (sum) K.pop('+' + sum, 440, 114, '#ffd84a'); if (ok) Sound.sfx.key(); else { Sound.sfx.boo(); b.kick = { vx: 1.6, vy: -4, y: 0, r: 0 }; } if (b.kind === 'gold' && ok) { K.burst(440, 150, 26, ['#ffd84a', '#ffea90', '#ffffff'], 3); Sound.sfx.crystal(); }
  }

  function step() {
    const g = G, L = g.L; g.t++; K.step(); const on = g.b.filter(b => !b.gone && !b.seen);
    // Скорость: растёт со временем и с серией; бутылка-ленивец усыпляет ленту, пока её наливают или клеят
    g.v0 = L.v * (.9 + Math.min(1, g.t / LEN) * L.up) + Math.min(.32, g.combo * .011); const lazy = on.some(b => b.kind === 'slow' && (b.x > F0 - 10 && b.x < F1 || b.x > L0 && b.x < L1 && b.r[2] === null)); g.lazy = lazy; g.v = near(g.v, g.v0 * (lazy ? .55 : 1), .03); g.dist += g.v;
    if (g.dist >= g.next && g.t < LEN) { g.next += GAP; spawn(); }
    for (const b of g.b) { if (b.kick) { const k = b.kick; k.y += k.vy; k.vy += .26; b.x += k.vx; k.r += .18; if (k.y > 90) b.gone = true; } else b.x += g.v; if (b.wob > 0) b.wob--; }
    // Активный пост: ближайшее незаконченное дело
    g.act = null; let best = 1e9; for (const b of on) if (b.kind !== 'crack') { const c0 = [[b.r[0], F0, F1], [b.r[1], CX, CX + 16], [b.r[2], L0, L1]]; c0.forEach(([r, a, z], i) => { if (r === null && b.x <= z) { const d = Math.max(0, a - b.x); if (d < best) { best = d; g.act = { b, i, d }; } } }); }
    if (hit.a) pressA(); if (hit.b) pressB();
    // Налив: держим {a}, пока бутылка едет вместе с краном
    const fb = on.find(b => b.kind !== 'crack' && b.r[0] === null && b.x >= F0 && b.x <= F1); g.fb = fb; g.pour = 0;
    if (held.a && fb) { fb.fill += rate(fb); fb.on = true; g.pour = 1; if (g.t % 6 === 0) Sound.sfx.blip(); if (fb.fill > 1.02) doneFill(fb, true); } else if (fb && fb.on) { fb.on = false; if (fb.fill > fb.mark * .45) doneFill(fb); } else if (held.a && !g.labT && !fb && g.t % 5 === 0 && !on.some(b => b.x > L0 - 20 && b.x < L1 + 20)) K.part(g.nx, 150, (rng() - .5) * .6, 1.5, '#ff9ac0', { floor: FL + 1, life: 40 });
    for (const b of on) if (b.kind !== 'crack') { if (b.r[0] === null && b.x > F1) { if (b.fill > .02) doneFill(b); else grade(b, 0, 0, 'ПУСТАЯ!', b.x, 112); } if (b.r[1] === null && b.x > CX + Math.max(16, tol().m * g.v)) { b.corkQ = 0; grade(b, 1, 0, 'БЕЗ ПРОБКИ', CX, 100); } if (b.r[2] === null && b.x > L1) grade(b, 2, 0, 'БЕЗ ЭТИКЕТКИ', b.x - 6, 112); }
    for (const b of on) if (b.x > END) check(b); g.b = g.b.filter(b => !b.gone && b.x < 540);
    const to = fb ? fb.x : F0; g.nx = near(g.nx, to, fb ? 9 : 3.4);
    goatStep(); if (g.corkT > 0) g.corkT--; if (g.labT > 0) g.labT--; if (g.belT > 0 && !--g.belT) g.bel = 'idle'; if (g.punch > 0) g.punch--;
    for (const f of g.falls) { f.t++; f.x += f.vx; f.y += f.vy; f.vy += .25; if (f.y > FL + 40) f.dead = 1; else if (f.y > FL - 6 && !f.b) { f.b = 1; f.vy = -2.4; } } g.falls = g.falls.filter(f => !f.dead); for (const p of g.spill) { p.x += g.v; p.t++; } g.spill = g.spill.filter(p => p.x < 500);
    // Никита бегает вдоль ленты к тому посту, где дело
    const px = [104, 226, 356][g.act ? g.act.i : 0]; g.hv = clamp((px - (g.hx === undefined ? (g.hx = 60) : g.hx)) * .16, -4.4, 4.4); g.hx += g.hv;
    if (g.t >= LEN && !g.b.some(b => !b.seen) && ++g.quiet > 40) finish();
  }
  function goatStep() {
    const g = G, h = g.goat; if (!h) { if (g.t > g.goatAt && g.t < LEN - 200) { g.goat = { st: 'in', x: 500, t: 0, chew: 0 }; g.goatAt = g.t + g.L.goat; K.banner('БОРИС ИДЁТ ЗА ЭТИКЕТКАМИ!', '#a8e85c'); Sound.sfx.charm(); } return; }
    h.t++; if (h.chew > 0) h.chew--; if (h.st === 'in') { h.x -= 1.3; if (h.x < 416) { h.st = 'eat'; h.t = 0; } } else if (h.st === 'eat') { if (h.t % 26 === 0) { Sound.sfx.dead(); K.part(h.x - 20, 226, -1, -1.4, '#fff4dc', { life: 40, s: 3 }); } if (h.t > 460) { h.st = 'go'; h.t = 0; } } else { h.x += 3.4; if (h.x > 520) g.goat = null; }
  }
  function finish() {
    const g = G, r = ratio(), stars = r >= S3[g.lv - 1] ? 3 : r >= S2 ? 2 : r >= S1 ? 1 : 0; K.done(); const k = 1 + (g.lv - 1) * .25;
    Mini2.fill.over = { stars, note: tr('Без брака') + ': ' + Math.round(r * 100) + '%. ' + tr('Лучшая серия') + ': ' + g.best, reward: { rub: g.sum ? Math.min(240, Math.round(g.rub * k * .4)) : 0, lit: stars ? Math.round(r * 12 * k) : 0 } };
  }

  // --- Рисование ---
  function drawBottle(b) {
    const S = SHAPE[b.s], a = A.B[b.kind][b.s], k = b.kick; c.save(); c.translate(Math.round(b.x * 2) / 2, FL + (k ? Math.round(k.y) : 0)); if (k) { c.translate(0, -24); c.rotate(k.r); c.translate(0, 24); } else if (b.wob) c.rotate(Math.sin(b.wob * .8) * .05);
    c.drawImage(a.b, -22, -62); const lv = Math.min(S.h - 2, Math.round(b.fill * S.h)); if (lv > 0) { const [d, l] = DRINK[b.d]; c.fillStyle = d; for (let y = 1; y < lv; y++) { const w = half(b.s, y); c.fillRect(-w + 1, -y, w * 2 - 2, 1); } const w = half(b.s, lv), sl = b.on && G.pour ? Math.sin(G.t * .6) : 0; c.fillStyle = l; c.fillRect(-w + 1, -lv, w * 2 - 2, 2); if (sl > 0) c.fillRect(-1, -lv - 1, 3, 1); c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const u = (G.t * .5 + i * 13) % 40; if (u < lv - 3) c.fillRect(-5 + i * 5, Math.round(-u), 1, 1); } }
    c.drawImage(a.f, -22, -62);
    if (b.lab === 'ok') { c.save(); c.translate(0, -(b.s === 1 ? 16 : 18)); c.rotate(b.tilt || 0); const w = Math.min(22, S.w * 2 - 2); c.drawImage(A.lab[b.d], -w / 2, -9, w, 18); c.restore(); } else if (b.lab === 'eat') { c.fillStyle = '#fff4dc'; c.fillRect(-8, -24, 6, 5); c.fillRect(3, -14, 4, 4); }
    if (b.corkQ) { c.save(); c.translate(b.cd || 0, -S.h); if (b.corkQ < 3) c.rotate(b.corkQ === 1 ? .35 : .12); c.drawImage(A.cork, -6, -10); c.restore(); }
    // Метка налива: зелёная полоса допуска и стрелки по бокам
    if (b.r[0] === null && b.kind !== 'crack' && b.x > -10) { const y = -Math.round(b.mark * S.h), T = Math.max(2, Math.round(tol().g * rate(b) * S.h)), w = half(b.s, -y) + 1; c.fillStyle = 'rgba(108,240,74,.5)'; c.fillRect(-w + 2, y - T, w * 2 - 4, T * 2); c.fillStyle = '#ffffff'; c.fillRect(-w, y, w * 2, 1); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { c.fillStyle = INK; c.fillRect(s * (w + 3 + i) - (s < 0 ? 1 : 0), y - i - 1, 1, i * 2 + 3); c.fillStyle = '#6cf04a'; if (i) c.fillRect(s * (w + 3 + i) - (s < 0 ? 1 : 0), y - i, 1, i * 2 + 1); } }
    if (b.kind === 'crack' && !k) { const f = G.t & 16 ? '#ff6a5a' : '#ffffff'; for (let i = 0; i < 9; i++) { c.fillStyle = INK; c.fillRect(-6 + i, -74 + i, 4, 3); c.fillRect(2 - i, -74 + i, 4, 3); } for (let i = 0; i < 9; i++) { c.fillStyle = f; c.fillRect(-5 + i, -74 + i, 2, 2); c.fillRect(3 - i, -74 + i, 2, 2); } }
    if (b.kind === 'gold' && !k && G.t % 20 < 10) { c.fillStyle = '#ffffff'; const q = (G.t / 20 | 0) % 3; c.fillRect([-14, 10, 4][q], [-40, -22, -56][q], 1, 5); c.fillRect([-16, 8, 2][q], [-38, -20, -54][q], 5, 1); }
    if (b.kind === 'slow' && !k) text(c, 'z', 14 + (G.t % 60) * .15, -50 - (G.t % 60) * .3, '#ffffff', { line: INK }); c.restore();
  }
  function post(i, x, name) {
    const g = G, on = g.act && g.act.i === i && g.act.d < 90; c.drawImage(A.box[i], x - 38, 42); text(c, name, x - 7, 52, on ? '#ffffff' : '#7a8098', { align: 'center' }); c.fillStyle = on ? (g.t & 8 ? '#6cf04a' : '#c8ff88') : '#5a2a34'; c.fillRect(x + 25, 52, 5, 6);
  }
  function draw() {
    const g = G, bt = Sound.beat(), bp = bt - Math.floor(bt); c.save(); c.translate(K.off(), 0); drawBg('conveyor', 56, g.t, {}); c.fillStyle = 'rgba(14,16,30,.62)'; c.fillRect(-8, 0, 500, 270);
    // Балка с трубами, на ней три поста
    c.fillStyle = INK; c.fillRect(-8, 42, 500, 8); c.fillStyle = '#6c7494'; c.fillRect(-8, 43, 500, 6); c.fillStyle = '#cad2e2'; c.fillRect(-8, 43, 500, 1); post(0, 110, 'НАЛИВ'); post(1, CX, 'ПРОБКА'); post(2, 381, 'НАКЛЕЙ');
    // Рельс и кран налива едут вместе с бутылкой
    const nx = Math.round(g.nx * 2) / 2, dn = g.fb ? 4 : 0; c.fillStyle = INK; c.fillRect(60, 84, 100, 5); c.fillStyle = '#9aa4be'; c.fillRect(61, 85, 98, 2); c.fillStyle = INK; c.fillRect(nx - 5, 82, 10, 24 + dn); c.fillStyle = '#e8417a'; c.fillRect(nx - 4, 82, 8, 24 + dn); c.fillStyle = '#ff9ac0'; c.fillRect(nx - 3, 82, 2, 24 + dn); c.drawImage(A.nozzle, nx - 13, 100 + dn);
    // Пробочник
    const ct = g.corkT, cy = ct ? lerp(100, g.corkY - 22, ct > 11 ? (16 - ct) / 5 : ct / 11) : 100; c.fillStyle = INK; c.fillRect(CX - 5, 80, 10, cy - 78); c.fillStyle = '#cad2e2'; c.fillRect(CX - 4, 80, 8, cy - 78); c.fillStyle = '#6c7494'; c.fillRect(CX + 1, 80, 3, cy - 78); if (!ct) c.drawImage(A.cork, CX - 6, 113); c.drawImage(A.jaw, CX - 14, Math.round(cy));
    const cb = g.b.find(b => b.r[1] === null && !b.gone && Math.abs(b.x - CX) < 60 && b.kind !== 'crack'), good = cb && Math.abs(cb.x - CX) <= tol().g * g.v; c.fillStyle = good ? '#6cf04a' : 'rgba(255,244,220,.5)'; for (let y = 130; y < FL; y += 6) c.fillRect(CX - (good ? 1 : 0), y, good ? 2 : 1, 3);
    // Наклейщик: ролик этикеток и плита сверху-сзади
    const lt = g.labT, lx = lt ? g.labX : 381, ly = lt ? lerp(92, 162, lt > 9 ? (14 - lt) / 5 : lt / 9) : 92 + Math.round(Math.max(0, .25 - bp) * 16); c.save(); c.translate(424, 66); c.rotate(-g.dist * .02); c.drawImage(A.reel, -15, -15); c.restore(); c.fillStyle = INK; c.fillRect(lx - 4, 80, 8, ly - 78); c.fillStyle = '#9aa4be'; c.fillRect(lx - 3, 80, 6, ly - 78); c.drawImage(A.pad, Math.round(lx - 16), Math.round(ly)); if (!lt) c.drawImage(A.lab[g.act && g.act.i === 2 ? g.act.b.d : 0], Math.round(lx - 11), Math.round(ly + 7));
    // Белочка и её табличка
    const bi = { idle: 0, throw: 1, hit: 2, dance: 3 }[g.bel], hop = g.bel === 'dance' ? Math.round(Math.abs(Math.sin(bt * Math.PI)) * 5) : 0; c.drawImage(ART.belka[bi][Math.floor(bt * (g.bel === 'dance' ? 2 : 1)) & 1], 426, 146 - hop, 55, 52); panel(438, 130, 36, 14, '#ffd84a'); text(c, 'ОТК', 456, 133, '#2a1c30', { align: 'center' });
    // Лента
    const off = g.dist % 16; for (let i = -1; i < 32; i++) c.drawImage(A.belt, Math.round((i * 16 + off) * 2) / 2, FL); for (let i = 0; i < 16; i++) c.drawImage(A.roll[(g.dist / 9 | 0) & 1], i * 32 + 4, FL + 7);
    for (const p of g.spill) { c.fillStyle = DRINK[p.d][0]; c.fillRect(Math.round(p.x) - 12, FL, 24, 2); c.fillRect(Math.round(p.x) + 6, FL + 2, 2, Math.min(9, p.t >> 3)); c.fillRect(Math.round(p.x) - 5, FL + 2, 2, Math.min(6, p.t >> 4)); c.fillStyle = DRINK[p.d][1]; c.fillRect(Math.round(p.x) - 8, FL, 6, 1); }
    if (g.pour && g.fb) { const b = g.fb, y0 = 128 + dn, y1 = FL - Math.round(b.fill * SHAPE[b.s].h), [d, l] = DRINK[b.d]; for (const q of g.b) if (q !== b) drawBottle(q); drawBottle(b); c.fillStyle = d; c.fillRect(nx - 2, y0, 4, Math.max(0, y1 - y0)); c.fillStyle = l; c.fillRect(nx - 1, y0, 1, Math.max(0, y1 - y0)); } else for (const b of g.b) drawBottle(b);
    for (const f of g.falls) { c.save(); c.translate(Math.round(f.x), Math.round(f.y)); c.rotate(f.t * .3); c.drawImage(A.cork, -6, -7); c.restore(); }
    // Такт: скобки сходятся на бутылке каждую долю
    const lb = g.b.find(b => b.r[2] === null && b.kind !== 'crack' && !b.gone && b.x > L0 - 34 && b.x <= L1); if (lb) { const near1 = Math.min(bp, 1 - bp), hot = near1 * 3600 / Sound.bpm <= tol().g && lb.x >= L0, r = 18 + Math.round((bp < .16 ? 0 : 1 - bp) * 22), y = FL - 46; for (const [w, col] of [[5, INK], [3, hot ? '#6cf04a' : lb.x >= L0 ? '#ffd84a' : '#9a8a9a']]) { c.fillStyle = col; const e = (5 - w) / 2; for (const s of [-1, 1]) { const X = Math.round(lb.x + s * r); c.fillRect(X - w / 2, y + e, w, 40 - e * 2); c.fillRect(s < 0 ? X : X - 8 + e, y + e, 8 - e, w); c.fillRect(s < 0 ? X : X - 8 + e, y + 40 - w - e, 8 - e, w); } } }
    K.drawParts();
    // Борис и Никита перед лентой
    if (g.goat) { const h = g.goat, w = h.st === 'eat' ? ART.goat.walk[h.t % 26 < 13 ? 1 : 0] : h.st === 'go' ? ART.goat.mad[h.t >> 2 & 1] : ART.goat.walk[h.t >> 3 & 3]; c.save(); c.translate(Math.round(h.x), 246); c.scale(h.st === 'go' ? 1.5 : -1.5, 1.5); c.drawImage(w, -22, -38); c.restore(); if (h.st === 'eat') { c.fillStyle = '#fff4dc'; c.fillRect(h.x - 28, 212, 9, 7); c.fillStyle = '#e8417a'; c.fillRect(h.x - 28, 212, 9, 2); } if (h.st === 'eat' && !TOUCH) K.key('b', 'ПРОГОНИ', 474, 250, { align: 'right', hot: 1, on: held.b }); if (h.st === 'eat' ? h.t % 120 < 50 : h.st === 'go') K.bub(h.st === 'go' ? 'МЕ-Е-Е!' : 'ХРУМ', h.x - 10, 208); }
    const mv = Math.abs(g.hv) > .8; drawHeroFrame(mv ? 4 + (g.t >> 2 & 3) : g.pour ? 110 : g.punch ? 100 : g.act && g.act.b.kind === 'slow' && g.lazy ? 2 : 0, g.hx, 258, mv ? Math.sign(g.hv) : 1);
    hints(); c.restore(); hud();
  }
  // Подсказка клавиши рядом с постом, у которого сейчас дело
  function hints() {
    const g = G, a = g.act; if (!a || a.d > 70) return; const b = a.b, w = ['ДЕРЖИ', 'ЖМИ', 'В ТАКТ'][a.i], hot = a.i === 0 ? b.x >= F0 && !b.on : a.i === 1 ? Math.abs(b.x - CX) <= tol().g * g.v : b.x >= L0; const lab2 = a.i === 0 && b.on ? (b.fill > b.mark - 3 * rate(b) ? 'ОТПУСКАЙ!' : 'ЛЕЙ...') : w; K.key(a.i === 1 ? 'b' : 'a', lab2, [138, CX + 10, 330][a.i], 230, { align: a.i === 2 ? 'right' : 'left', hot, on: a.i === 1 ? held.b : held.a });
  }
  function hud() {
    const g = G, m = mult(); c.fillStyle = 'rgba(12,10,16,.82)'; c.fillRect(0, 0, VW, 19); if (typeof Prop !== 'undefined') c.drawImage(Prop.get('coin', g.t >> 3), 5, 2); text(c, String(g.rub), 23, 6, '#ffd84a');
    text(c, tr('СЕРИЯ') + ' ' + g.combo, 190, 6, g.combo > 8 ? '#ffd84a' : '#fff4dc', { align: 'center' }); for (let i = 0; i < 9; i++) { c.fillStyle = m > 3 || i < g.combo % 9 ? '#e8417a' : '#4a3a4a'; c.fillRect(250 + i * 6, 6, 4, 8); } text(c, '×' + m, 310, 6, ['#fff4dc', '#a8e85c', '#ffd84a', '#ff9ac0'][m - 1]);
    bar(350, 6, 70, 7, 1 - g.t / LEN, '#7cbcf8'); text(c, Math.round(ratio() * 100) + '%', 474, 6, ratio() >= S3[g.lv - 1] ? '#a8e85c' : ratio() >= S2 ? '#ffd84a' : '#ff9a4a', { align: 'right' }); K.drawPops();
    if (TOUCH) K.keys(g.goat && g.goat.st === 'eat' ? 'ПРОГОНИ' : 'ПРОБКА', 'НАЛИТЬ, КЛЕИТЬ', g.act && g.act.i === 1 && g.act.d < 20, g.act && g.act.i !== 1 && g.act.d < 5);
  }

  Mini2.fill = { prize: 'Награда: рубли',
    name: 'РОЗЛИВ', bg: '#1c3a4a', music: 'm_fill', over: null, start, step, draw, touch: (x, y, id, ph) => K.touch(x, y, id, ph), get g() { return G; },
    rules: ['Держи {a}: наливай до метки и отпусти.', '{b}: пробка, когда горлышко под ней. И гони козла.', '{a} в такт музыке: этикетка.', 'Треснутую бутылку не трогай!'],
    // Для ботов: ближайшее дело, сколько кадров до идеального момента и козёл
    info() { const g = G, a = g.act; if (!a) return { act: null, goat: g.goat && g.goat.st }; const b = a.b, bt = Sound.beat(); return { act: a.i, n: b.n, x: b.x, in: a.i === 0 ? b.x >= F0 : a.i === 2 ? b.x >= L0 : true, on: !!b.on, left: a.i === 0 ? (b.mark - b.fill) / rate(b) : a.i === 1 ? (CX - b.x) / g.v : (Math.ceil(bt) - bt) * 3600 / Sound.bpm, room: a.i === 2 ? (L1 - b.x) / g.v : null, goat: g.goat && g.goat.st, ratio: ratio(), combo: g.combo, v: g.v }; },
    crackNear: () => G.b.some(b => !b.gone && b.kind === 'crack' && (b.x > F0 && b.x < F1 || Math.abs(b.x - CX) < 30 || b.x > L0 && b.x < L1)),
  };
}
addTR(`РОЗЛИВ|BOTTLING|EMBOTELLADO
Держи {a}: наливай до метки и отпусти.|Hold {a}: pour up to the mark, then let go.|Mantén {a}: llena hasta la marca y suelta.
{b}: пробка, когда горлышко под ней. И гони козла.|{b}: cork when the neck is right below. Shoos the goat too.|{b}: corcho cuando el cuello esté debajo. Y espanta al chivo.
{a} в такт музыке: этикетка.|{a} on the beat: label.|{a} al ritmo de la música: etiqueta.
Треснутую бутылку не трогай!|Never touch a cracked bottle!|¡No toques la botella rajada!
НАЛЕЙ ДО МЕТКИ И ОТПУСТИ|POUR TO THE MARK AND LET GO|LLENA HASTA LA MARCA Y SUELTA
ЗОЛОТАЯ! ТРОЙНАЯ ЦЕНА|GOLDEN! TRIPLE PRICE|¡DORADA! PRECIO TRIPLE
ТРЕСНУТАЯ: НЕ ТРОГАЙ|CRACKED: DON'T TOUCH|RAJADA: NO LA TOQUES
БУТЫЛКА-ЛЕНИВЕЦ: НЕ СПЕШИ|SLOTH BOTTLE: NO RUSH|BOTELLA PEREZOSA: SIN PRISA
СЕРИЯ ПРОПАЛА|STREAK LOST|RACHA PERDIDA
СЕРИЯ! МНОЖИТЕЛЬ ×|STREAK! MULTIPLIER ×|¡RACHA! MULTIPLICADOR ×
СЕРИЯ|STREAK|RACHA
МИМО|MISSED|FALLO
ТАК СЕБЕ|SO-SO|REGULAR
ХОРОШО|GOOD|BIEN
ТРЕСНУЛА!|IT BROKE!|¡SE ROMPIÓ!
ПЕРЕЛИЛ|OVERFILLED|TE PASASTE
НЕДОЛИВ|TOO LITTLE|FALTA
ПУСТАЯ!|EMPTY!|¡VACÍA!
БЕЗ ПРОБКИ|NO CORK|SIN CORCHO
БЕЗ ЭТИКЕТКИ|NO LABEL|SIN ETIQUETA
КРИВОВАТО|CROOKED|TORCIDO
НЕ В ТАКТ|OFF BEAT|SIN RITMO
БОРИС СЪЕЛ!|BORIS ATE IT!|¡BORIS SE LA COMIÓ!
БОРИС ИДЁТ ЗА ЭТИКЕТКАМИ!|BORIS IS AFTER THE LABELS!|¡BORIS VIENE POR LAS ETIQUETAS!
БРЫСЬ! +5|SHOO! +5|¡FUERA! +5
В УТИЛЬ +3|SCRAPPED +3|A LA BASURA +3
ВЫСШИЙ СОРТ|TOP GRADE|PRIMERA CLASE
ГОДИТСЯ|PASSED|APROBADA
БРАК|REJECT|DEFECTO
НАЛИВ|FILL|LLENAR
ПРОБКА|CORK|CORCHO
НАКЛЕЙ|LABEL|PEGAR
ОТК|QC|QC
МЕ-Е-Е!|BAA-AH!|¡BEE-EE!
ХРУМ|CRUNCH|ÑAM
ПРОГОНИ|SHOO|ESPANTA
ДЕРЖИ|HOLD|MANTÉN
ЖМИ|PRESS|PULSA
ОТПУСКАЙ!|LET GO!|¡SUELTA!
ЛЕЙ...|POUR...|LLENA...
НАЛИТЬ, КЛЕИТЬ|POUR, LABEL|LLENAR, PEGAR
Без брака|Quality|Calidad
Лучшая серия|Best streak|Mejor racha`);
