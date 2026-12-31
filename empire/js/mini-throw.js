// «Закинь рюкзак»: рогатка из канатного ограждения, окно второго этажа, внутри спит ленивец.
// Четыре точных броска, и каждый раз мешает кто-то один: соседка ловит и возвращает, ленивец спит за стеклом, голуби и кот, и наконец окно подальше.
// Помешали — попытка не тратится, а помеха после двух-трёх раз уходит сама. Промах тратит одну из пяти. Меньше промахов — больше фляжек.
// Управление: стрелки (вверх-вниз угол, влево-вправо сила) и {a}; пальцем или мышью — оттянуть и отпустить.
(() => {
  const OX = 92, OY = 196, G0 = .13, GY = 232, WX = [300, 368, 436], WY = 78, WW = 38, WH = 40, L1 = 122; // окна второго этажа и карниз под ними
  let S = null, K = null, art = null, seen = 0; const M = Mini2.throw = {
    name: 'ЗАКИНЬ РЮКЗАК', rules: ['Оттяни, прицелься, отпусти. Уснул ловец? Кинь в стекло.', TOUCH ? 'Тяни рюкзак пальцем назад' : 'Стрелки: угол и сила. {a}: бросок', '5 попыток. Помешали — не в счёт'], prize: 'Чем меньше промахов, тем больше фляжек', bg: '#2a2450', music: Sound.SONGS.m_throw ? 'm_throw' : 'm_run',
    over: null, start, step, draw, touch, info: () => S, aimAt, get help() { return this.rules[1]; },
  };
  const vel = (a, p) => { const v = 4.2 + p * 4.6, q = a * Math.PI / 180; return [Math.cos(q) * v, -Math.sin(q) * v]; };
  const bub = (who, s, n = 110) => { S.bub = { who, s, n, t: 0 }; };
  const go = (m, o) => { S.mode = m; S.t = 0; if (o) Object.assign(S, o); };
  function start(lv) {
    K = miniKit(); make(); S = { lv, mode: 'aim', t: 0, all: 0, a: 50, p: .5, round: 0, miss: 0, good: 0, thr: 0, row: 0, bag: { x: OX, y: OY, r: 0, on: 'sling' }, trail: [], old: [], bub: null, sloth: 'sleep', glass: false, target: 1, neigh: 0, neighX: 0, birds: null, cat: { x: 0, st: 'none', t: 0 }, guard: 'idle', guardX: 396, coat: -60, nik: 'idle', nx: 58, drag: null, wrong: 0, hint: 0 };
    if (seen || S.lv > 1 || MiniDemo.on) return ready(); seen = 1; go('talk'); say([['guard', 'Что в рюкзаке?'], ['nik', 'Ноты.']], () => { go('clink'); Sound.sfx.clank(); Sound.sfx.crystal(); });
  }
  function ready() { go('aim'); S.sloth = 'sleep'; S.nx = 58; S.coat = 999; S.bag.on = 'sling'; }
  const win = () => ({ x: WX[S.target], y: WY });
  function begin(r) { S.round = r; if (r === 1) { S.glass = true; } if (r === 2) { S.glass = false; S.birds = { x: 210, d: 1, y: 60, t: 0 }; } if (r === 3) { S.target = 2; S.birds = null; S.cat = { x: WX[1], st: 'walk', t: 0, d: 1 }; S.old = []; K.pop('ДРУГОЕ ОКНО!', WX[2] - 20, 50, '#ffd84a'); } }

  // --- Шаг ---
  function step() {
    S.t++; S.all++; K.step(); if (S.bub && ++S.bub.t > S.bub.n) S.bub = null; birds(); cat(); if (S.neigh > 0) S.neigh--;
    switch (S.mode) {
      case 'clink': if (S.t === 1) { K.pop('ДЗЫНЬ-ДЗЫНЬ!', S.nx - 6, 168, '#ffd84a', 1); K.shake(2); } if (S.t === 48) say([['guard', 'Звенят.'], ['nik', 'Высокие.']], () => go('queue')); break;
      case 'queue': { // два ленивца в одном пальто проходят контроль
        if (S.t < 130) S.coat = -40 + S.t * 2.95; if (S.t < 130 && S.t % 9 === 0) K.part(S.coat, GY, 0, -.3, '#a8a0c0', { life: 12, g: 0 });
        if (S.t === 134) bub('guard', 'Паспорт.', 60); if (S.t === 200) bub('coat', 'Верхнего или нижнего?', 100); if (S.t === 312) bub('guard', '…Проходите.', 66); if (S.t > 372) S.coat = Math.min(480, S.coat + 1.6); if (S.t === 386) { bub('nik', 'Их пустил?!', 74); K.shake(2); } if (S.t === 468) bub('guard', 'Они без рюкзака.', 90);
        if (S.t > 20 && anyOk() || S.t > 560) { S.bub = null; S.coat = 999; go('talk'); say([['nik', 'Я брошу, ты лови! Готов?'], ['sloth', 'Хр-р-р.'], ['nik', 'Готов.']], ready); } break; }
      case 'aim': aim(); break;
      case 'fly': fly(); break;
      case 'drop': { const b = S.bag; b.vy += .2; b.x += b.vx; b.y += b.vy; b.r += b.vx * .06; if (b.y > GY) { b.y = GY; if (!b.hop) { b.hop = 1; b.vy = -1.8; b.vx *= .5; Sound.sfx.clank(); K.burst(b.x, GY - 4, 7, ['#c8c0d8', '#8a80a8'], 1); } else { b.vy = 0; b.vx = 0; b.r = 0; if (S.t > (S.wait || 40)) go('fetch'); } } break; }
      // Никита бежит за рюкзаком и обратно
      case 'fetch': { const b = S.bag; if (!S.has) { S.nx += Math.sign(b.x - S.nx) * 5; if (Math.abs(b.x - S.nx) < 6) { S.has = 1; b.on = 'nik'; Sound.sfx.item(); } } else { S.nx -= 6; if (S.nx <= 58) { S.nx = 58; S.has = 0; if (S.miss >= 5) { finish(false); break; } b.on = 'sling'; b.x = OX; b.y = OY; b.r = 0; go('aim'); if (S.next !== undefined) { begin(S.next); S.next = undefined; } } } break; }
      // Соседка возвращает рюкзак прямо в руки
      case 'neigh': { if (S.t === 146 && S.nn >= 3) { S.neigh = 0; S.shut = 1; } const b = S.bag, t = S.t; if (t < 70) { b.x = lerp(b.x, S.neighX, .2); b.y = lerp(b.y, 92, .2); b.r = 0; } else if (t < 118) { if (t === 70) Sound.sfx.throw(); const k = (t - 70) / 48; b.x = lerp(S.neighX, 60, k); b.y = lerp(92, 190, k) - Math.sin(k * Math.PI) * 60; b.r = -k * 9; } else if (t === 118) { Sound.sfx.slam(); K.shake(5); K.burst(60, 188, 10, ['#ffd84a', '#ffffff'], 2); S.nik = 'bonk'; b.r = 0; } else if (t < 150) { b.x = 60; b.y = GY - 2; } else { S.nik = 'idle'; back(); } break; }
      // Кот: смотрит в глаза, лапой медленно двигает рюкзак к краю
      case 'cat': { const b = S.bag, q = S.cat, t = S.t; q.st = 'push'; q.x = lerp(q.x, b.x + 21, .16); b.y = L1; b.r = 0; if (t > 50 && t < 128) { if (t % 26 < 13) b.x -= .75; if (t % 26 === 0) Sound.sfx.tick(); } if (t === 128) { q.st = 'sit'; b.vx = -.7; b.vy = 0; b.hop = 0; S.wait = 60; Sound.sfx.boing(); bub('nik', 'Он специально! Он на меня смотрел!', 120); go('drop'); S.catAfter = 1; } break; }
      // Разбудили броском в стекло
      case 'wake': if (S.t === 34) { S.sloth = 'wake'; S.glass = false; Sound.sfx.door(); bub('sloth', 'Я не сплю. Я прицеливаюсь.', 130); } if (S.t === 60) go('drop'); break;
      case 'caught': { const b = S.bag; b.on = 'none'; if (S.t === 1) { Sound.sfx.slam(); K.shake(6); K.burst(win().x, WY, 18, ['#ffd84a', '#ff8fc0', '#ffffff'], 2.2); S.sloth = 'face'; } if (S.t === 40) { bub('sloth', 'Поймал. Лицом.', 120); Sound.sfx.cheer(); } if (S.t === 150) finish(true); break; }
      case 'stroll': S.nx += 2.2; if (S.nx > S.guardX - 40 && !S.said) { S.said = 1; go('hands'); say([['nik', 'Рюкзак в баре. Я на улице. План отличный.']], () => go('enter')); } break;
      case 'enter': S.nx += 1.7; if (S.t === 6) Sound.sfx.door(); if (S.nx > 436) over(); break;
      case 'carry': { const b = S.bag; b.on = 'guard'; if (S.guardX > S.nx + 44 && !S.has) S.guardX -= 2.4; else if (!S.has) { S.has = 1; Sound.sfx.item(); go('talk'); say([['guard', 'Мужчина, вы рюкзак забыли! Я вам внутрь занёс.']], () => go('carry')); } else { S.guardX += 2.4; if (S.guardX > 440) over(); } break; }
    }
  }
  const TH = 230;
  function aim() {
    const q = S.lv > 1 ? 1.1 : 1; if (!S.drag) { if (held.u) S.a += .7 * q; if (held.d) S.a -= .7 * q; if (held.r) S.p += .009 * q; if (held.l) S.p -= .009 * q; } S.a = clamp(S.a, 18, 82); S.p = clamp(S.p, .05, 1); if ((held.u || held.d || held.l || held.r) && S.t % 7 === 0) Sound.sfx.tick();
    const k = S.p * 26 + 6, r = S.a * Math.PI / 180; S.bag.x = OX - Math.cos(r) * k; S.bag.y = OY + Math.sin(r) * k; if (hit.a || hit.b || hit.ok) launch();
  }
  function launch() { const [vx, vy] = vel(S.a, S.p); S.thr++; S.trail = []; Object.assign(S.bag, { on: 'fly', x: OX, y: OY, vx, vy, r: 0, hop: 0 }); go('fly'); S.nik = 'throw'; Sound.sfx.throw(); Sound.sfx.boing(); K.shake(2); K.burst(OX, OY, 6, ['#ffd84a', '#d83a4a'], 1.2); S.seen2 = 0; }
  // Луч к цели: угол и сила, которыми попадают в точку (нужно боту и для первой наводки)
  function aimAt(a, tx = win().x, ty = WY) { let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const p = (lo + hi) / 2, [vx, vy] = vel(a, p), t = (tx - OX) / vx, y = OY + vy * t + G0 / 2 * t * t; if (y > ty) lo = p; else hi = p; } return (lo + hi) / 2; }
  function fly() {
    const b = S.bag; b.vy += G0; b.x += b.vx; b.y += b.vy; b.r += .16; if (S.t % 3 === 0) S.trail.push([b.x, b.y]); if (S.t > 12) S.nik = 'look';
    const w = win(), e = S.row >= 2 ? 5 : 0, inWin = Math.abs(b.x - w.x) < WW / 2 + 3 + e && Math.abs(b.y - w.y) < WH / 2 + 4 + e;
    if (S.round === 0 && inWin && b.x > w.x - 14 || S.round > 0 && !S.shut && Math.abs(b.x - WX[0]) < 17 && Math.abs(b.y - WY) < 20) { const good = S.round === 0; S.neighX = WX[0] + 8; S.neigh = 9999; S.nn = (S.nn || 0) + 1; Sound.sfx.boing(); bub('neigh', ['Молодой человек, вы обронили!', 'Опять обронил! Растяпа!', 'Да пришей ты его уже!'][Math.min(2, S.nn - 1)], 118); if (good) free(1); else spare(); go('neigh'); return; }
    if (S.birds) { const q = S.birds; for (let i = 0; i < 3; i++) { const x = q.x + i * 17 - 17, y = q.y + Math.sin(q.t * .08 + i) * 4 + (i & 1) * 9; if (Math.abs(b.x - x) < 14 && Math.abs(b.y - y) < 13) { K.burst(x, y, 14, ['#c8d0e0', '#8a94b0', '#ffffff'], 1.8, { g: .03, life: 50 }); Sound.sfx.pop(); K.pop('КУРЛЫ!', x, y - 14, '#c8d0e0'); q.scare = 60; b.vx *= -.25; b.vy = 0; b.hop = 0; spare(); S.bh = (S.bh || 0) + 1; if (S.bh > 1) q.scare = 1e9; S.wait = 30; go('drop'); return; } } }
    if (S.cat.st === 'walk' && S.round === 3 && Math.abs(b.x - S.cat.x) < 15 && b.y > L1 - 22 && b.y < L1 + 2) { spare(); S.catGo = 1; b.y = L1; b.x -= 6; go('cat'); return; }
    if (inWin && b.x > w.x - 12) { const n = S.round; S.good++;
      if (n === 1) { Sound.sfx.crash2(); Sound.sfx.clank(); K.shake(5); K.burst(b.x, b.y, 14, ['#c8f0ff', '#ffffff'], 1.6); K.pop('ТУК!', w.x, WY - 30, '#ffffff', 1); S.crack = 1; S.next = 2; S.row = 0; b.vx = -1.1; b.vy = -.6; b.hop = 0; S.wait = 70; free(); go('wake'); return; }
      if (n === 2) { S.next = 3; S.row = 0; b.x = w.x - 6; b.y = L1; S.birds.scare = 200; S.cat = { x: w.x + 60, st: 'push', t: 0, d: 1 }; free(); Sound.sfx.land(); go('cat'); return; }
      go('caught'); return; }
    // стена, крыша, мостовая
    // фасад виден спереди: рюкзак летит перед ним, промах — когда ушёл правее или ниже окна
    if (b.x > 268 && b.y > 36 && b.y < GY && !inWin && (b.x > w.x + 27 || b.y > L1 - 8 && (b.vy > 0 || b.y > L1 + 12))) { wall(b); return; }
    if (b.y > GY) { b.y = GY; b.vy = -1.8; b.vx *= .4; b.hop = 1; wall(b, 1); return; } if (b.x > 500) { b.x = 470; b.y = -10; b.vx = -1; b.vy = 1; wall(b, 1); }
  }
  function wall(b, soft) { if (!soft) { b.vx = -1.2; b.vy = Math.min(b.vy, 0) * .2; K.burst(b.x, b.y, 8, ['#c87a5a', '#8a4a3a'], 1.3); } Sound.sfx.slam(); Sound.sfx.clank(); K.shake(3); b.hop = 0; S.wait = 30; lose(); if (!S.wrong++) bub('nik', 'Это ветер! Все видели, ветер!', 130); go('drop'); }
  function lose() { S.miss++; S.row++; S.old = S.trail.slice(); K.pop('МИМО ' + S.miss + '/5', 72, 150, '#ff8a7a'); Sound.sfx.dead(); }
  function spare() { S.row++; S.old = S.trail.slice(); K.pop('ПОМЕШАЛИ! НЕ В СЧЁТ', 110, 150, '#ffd84a'); }
  function free(next) { K.pop('ТОЧНО!', 96, 150, '#a8e85c'); Sound.sfx.pick(6); S.old = S.trail.slice(); if (next !== undefined) { S.good++; S.row = 0; S.next = next; } }
  function back() { const b = S.bag; b.on = 'sling'; if (S.miss >= 5) return finish(false); go('aim'); if (S.next !== undefined) { begin(S.next); S.next = undefined; } }
  function finish(ok) { S.ok = ok; S.bub = null; S.nik = 'idle'; S.neigh = 0; if (ok) { S.has = 0; go('stroll'); } else { S.has = 0; S.bag.on = 'nikside'; Sound.sfx.tape(); go('carry'); } }
  function over() { K.done(); const st = S.ok ? S.miss <= 1 ? 3 : S.miss <= 3 ? 2 : 1 : S.good ? 1 : 0; M.over = { stars: st, reward: { rub: [10, 20, 35, 50][st], charge: st ? { flasks: st } : {} }, note: S.ok ? ['', 'Попал! Охрана сбилась со счёта.', 'Рюкзак внутри. Осталось занести Никиту.', 'Точно в окно! Ленивец просит больше не будить.'][st] : 'Рюкзак занёс сам охранник. Устал смотреть.' }; }
  function birds() { const q = S.birds; if (!q) return; q.t++; if (q.scare > 0) { q.scare--; q.y = near(q.y, -40, 2); } else { q.y = near(q.y, 50, 1.4); q.x += q.d * (.8 + S.lv * .2); if (q.x > 268) q.d = -1; if (q.x < 170) q.d = 1; } if (q.t % 50 === 0 && !q.scare) Sound.sfx.blip(); }
  function cat() { const q = S.cat; q.t++; if (S.catGo && S.mode === 'aim') { S.catGo = 0; q.st = 'walk'; q.d = -1; q.x = WX[1] - 30; q.home = 1; } if (q.home) { q.x -= .6; if (q.x < 262) q.st = 'none'; return; } if (q.st === 'walk') { if (q.t % 200 < 120) { q.x += q.d * (.55 + S.lv * .1); if (q.x > WX[2] + 14) q.d = -1; if (q.x < WX[1] - 20) q.d = 1; } } }
  function touch(x, y, id, ph) {
    if (S.mode !== 'aim') { if (ph === 'down') hit.ok = 1; return; } if (ph === 'down') { S.drag = { id, x, y, m: 0 }; return; } const d = S.drag; if (!d || d.id !== id) return; const dx = d.x - x, dy = y - d.y, l = Math.hypot(dx, dy);
    if (ph === 'move') { d.m = l; if (l > 8) { S.a = clamp(Math.atan2(dy, dx) * 180 / Math.PI, 18, 82); S.p = clamp((l - 8) / 92, .05, 1); } } else { const far = d.m > 16; S.drag = null; if (far) launch(); }
  }

  // --- Картинки ---
  function make() {
    if (art) return; const N = drawBg.kit, k = mkCanvas(480, 270); art = { bg: k }; const g = new N.G(480, 270);
    g.gr(0, 0, 480, 200, ['#141238', '#2a1f58', '#54306e', '#a04a70', '#e08860']); for (let i = 0; i < 46; i++) g.p(rnd(i) * 480, rnd(i + 70) * 96, i % 3 ? '#8a88c8' : '#ffffff'); g.e(208, 40, 14, 14, '#fff0c8', '#e8c890').e(203, 37, 3, 3, '#e8c890').e(213, 45, 2, 2, '#e8c890');
    const hs = (x, y, w, c1, c2, sd) => { g.r(x, y, w, 220 - y, c1).r(x + w - 5, y, 5, 220 - y, c2).r(x, y, w, 1, '#8a5a90'); for (let j = y + 8; j < 205; j += 13) for (let i = x + 6; i < x + w - 10; i += 11) { const q = rnd(i * 3 + j * 7 + sd); g.r(i, j, 5, 7, q < .38 ? '#ffd080' : '#2c1e48'); } }; hs(-4, 116, 58, '#3e2a5c', '#301f4c', 1); hs(58, 92, 50, '#46306a', '#362456', 5); hs(112, 128, 60, '#3a2858', '#2c1c46', 9); hs(176, 106, 52, '#442e64', '#342252', 3); hs(230, 124, 44, '#3a2858', '#2c1c46', 7);
    for (const [x, r] of [[24, 15], [150, 13], [212, 16]]) N.tree(g, x, 222, 40, r, ['#4a7a5c', '#2f5a50', '#22404a'], '#2a1c30');
    g.r(0, 218, 480, 14, '#5a4a6a').r(0, 218, 480, 1, '#a88ab0').r(0, 230, 480, 40, '#3c3250').r(0, 230, 480, 2, INK).r(0, 232, 480, 3, '#8a7a9a').r(0, 235, 480, 1, '#5a4a6a'); for (let i = 0; i < 14; i++) g.r(i * 36, 235, 1, 35, '#2c2440'); for (let i = 0; i < 60; i++) g.r(rnd(i + 4) * 480, 238 + rnd(i + 90) * 30, 3, 1, '#4a3e62');
    // дом с баром
    g.r(268, 32, 212, 200, INK).r(270, 34, 210, 198, '#8a4438').bricks(270, 34, 210, 198, '#6e3430', '#a05a48', 12, 6).r(262, 26, 218, 9, INK).r(263, 27, 217, 6, '#d8584a').r(263, 27, 217, 2, '#ff8a70').r(270, 128, 210, 6, INK).r(270, 129, 210, 4, '#e8c8a0').r(270, 129, 210, 1, '#fff0d0').r(264, 122, 216, 5, INK).r(265, 123, 215, 3, '#e8c8a0').r(265, 123, 215, 1, '#fff4dc');
    for (const x of WX) { g.r(x - 23, WY - 24, 46, 48, INK).r(x - 22, WY - 23, 44, 46, '#e8c8a0').r(x - 22, WY - 23, 44, 1, '#fff0d0').r(x - 19, WY - 20, 38, 40, '#2a1a34'); }
    // вход, козырёк, афиша
    g.r(408, 150, 62, 82, INK).r(410, 152, 58, 80, '#5a2c34').gr(414, 156, 50, 76, ['#ffb060', '#d86a3a', '#8a3434']).r(438, 156, 2, 76, '#5a2c34'); for (let i = 0; i < 9; i++) g.r(400 + i * 9, 138, 9, 12 + (i & 1) * 2, i & 1 ? '#fff4dc' : '#d8384a'); g.r(400, 136, 80, 3, INK); g.r(290, 150, 78, 60, INK).gr(292, 152, 74, 56, ['#ffd080', '#e8984a', '#a85a3a']).r(328, 152, 2, 56, INK).r(292, 178, 74, 2, INK); for (let i = 0; i < 5; i++) N.bottle(g, 297 + i * 14, 208, ['#3f7a50', '#a83a3a', '#3a6a9a'][i % 3], '#f0f0d0', 16);
    g.lit(438, 210, 60, 50, '#ffb060', .5, 5).lit(330, 232, 70, 24, '#ffb060', .35, 4); for (let y = 232; y < 262; y++) { const w = 34 + (y - 232); g.di(438 - w, y, w * 2 > 480 - 438 + w ? 42 + w : w * 2, 1, '#8a5a60', .5 - (y - 232) / 70); }
    // фонарь и флаг
    g.r(238, 120, 4, 112, INK).r(239, 120, 2, 112, '#5a5470').r(232, 112, 16, 10, INK).r(233, 113, 14, 8, '#ffe8a0').r(230, 109, 20, 4, INK); g.lit(240, 118, 40, 40, '#ffe8a0', .4, 4).lit(240, 232, 60, 14, '#ffe8a0', .35, 4);
    g.r(284, 2, 2, 26, INK).r(286, 4, 8, 20, '#48a0d8').r(286, 4, 2, 20, '#8ad0f8').r(290, 8, 2, 16, '#2a78a8'); // флаг висит: ветра нет
    k.getContext('2d').drawImage(g.canvas(), 0, 0); const x = k.getContext('2d'); N.sign(x, 'БАР БУФЕТ', 434, 110, { bg: '#2a1024', fr: '#ff5878', c: '#ffc0c8' }); art.lang = lang;
    art.neigh = spr(40, 40, g => { g.r(10, 24, 22, 16, '#d86a8a'); g.r(28, 24, 4, 16, '#a84468'); for (let i = 0; i < 4; i++) g.r(12 + i * 5, 28 + (i & 1) * 4, 2, 2, '#ffe0a0'); g.e(21, 15, 8, 9, '#f0b48c', '#d8946c', '#ffd4b0'); g.e(20, 7, 11, 6, '#c8804a', '#9a5a34', '#f0b070'); for (const [a, b] of [[11, 6], [16, 3], [22, 2], [28, 6]]) g.e(a, b, 3, 3, '#6ab8d8', '#4a90b0', '#b0e8f8'); g.r(15, 13, 3, 3, '#ffffff'); g.r(22, 13, 3, 3, '#ffffff'); g.r(15, 14, 2, 2, INK); g.r(22, 14, 2, 2, INK); g.e(13, 17, 2, 2, '#f08a80'); g.r(16, 19, 6, 2, '#a82438'); g.e(12, 17, 1.4, 1.4, '#f0a090'); });
    art.cat = [0, 1, 2, 3].map(f => spr(34, 26, g => { const B2 = '#e8903a', D = '#b8642a', W2 = '#fff0dc'; if (f < 2) { g.e(15, 14, 9, 5, B2, D, '#ffb868'); for (let i = 0; i < 3; i++) g.r(10 + i * 4, 9, 2, 5, D); const s = f ? 2 : -1; g.l(9, 17, 8 - s, 23, D, 3); g.l(13, 17, 13 + s, 23, B2, 3); g.l(19, 17, 19 - s, 23, D, 3); g.l(22, 17, 23 + s, 23, B2, 3); g.l(7, 12, 3, 6, B2, 2); g.l(3, 6, 5, 2, B2, 2); g.e(25, 10, 5, 5, B2, D, '#ffb868'); g.poly([[21, 7], [21, 1], [25, 5]], B2); g.poly([[29, 7], [30, 1], [26, 5]], B2); g.r(25, 9, 2, 2, INK); g.r(29, 9, 1, 2, INK); g.r(28, 12, 2, 1, '#f08a90'); }
      else { g.e(20, 18, 7, 7, B2, D, '#ffb868'); g.e(20, 20, 4, 5, W2); g.l(27, 22, 32, 18, B2, 3); g.e(18, 9, 7, 6, B2, D, '#ffb868'); g.poly([[11, 7], [11, 0], [16, 4]], B2); g.poly([[25, 7], [25, 0], [20, 4]], B2); g.r(13, 8, 4, 4, '#d8f070'); g.r(20, 8, 4, 4, '#d8f070'); g.r(14, 8, 2, 4, INK); g.r(21, 8, 2, 4, INK); g.r(18, 12, 2, 1, '#f08a90'); g.r(15, 14, 8, 1, D); if (f === 3) { g.l(14, 17, 3, 19, B2, 4); g.r(1, 18, 3, 4, W2); } else g.l(15, 18, 14, 24, W2, 3); } }));
    art.bird = [0, 1].map(f => spr(18, 16, g => { g.e(9, 9, 5, 3.4, '#8a94b0', '#6a7090', '#c8d0e0'); g.e(14, 7, 2.4, 2.4, '#5a8a8a'); g.p(15, 6, '#ff8a4a'); g.r(16, 7, 2, 1, '#f0c040'); g.l(4, 9, 1, 10, '#6a7090', 2); if (f) g.poly([[6, 9], [11, 8], [7, 1]], '#c8d0e0'); else g.poly([[6, 9], [11, 9], [7, 15]], '#a8b0c8'); }));
    art.coat = [0, 1].map(f => { const q = mkCanvas(40, 78), z = q.getContext('2d'); z.drawImage(spr(40, 78, g => { g.poly([[12, 26], [27, 26], [33, 68], [6, 68]], '#c8a070'); g.poly([[24, 26], [27, 26], [33, 68], [27, 68]], '#9a7448'); g.l(19, 28, 19, 67, '#8a6438'); for (let i = 0; i < 4; i++) g.r(21, 32 + i * 8, 2, 2, '#5a3a24'); g.r(8, 44, 24, 3, '#8a6438'); g.l(12, 29, 6, 46, '#b88c5c', 5); g.l(27, 29, 33, 46, '#9a7448', 5); for (const [x, y] of [[11, 71 - f], [17, 71 + f], [23, 71 - f], [29, 71 + f]]) g.e(x, y, 2.6, 3.4, '#8fc4f0', '#5a8fd6'); g.r(17, 55, 6, 5, INK); g.r(18, 56, 1, 2, '#ffffff'); g.r(21, 56, 1, 2, '#ffffff'); g.r(12, 24, 16, 3, '#e8cc98'); }), 0, 0); z.drawImage(ART.sloth[1], 4, 2, 20, 18, 6, 5, 28, 24); z.drawImage(spr(34, 14, g => { g.e(17, 10, 15, 2.6, '#5a4a6a', '#3a2e4a'); g.r(9, 1, 16, 8, '#5a4a6a'); g.r(9, 6, 16, 2, '#d8384a'); }), 3, 0); return q; });
  }
  function hero(x, y) { const m = S.nik, busyB = S.bag.on, bare = BarArt.bare(); let f = 0, face = 1; if (S.mode === 'fetch') { f = 4 + (S.t >> 2 & 3); face = S.has ? -1 : Math.sign(S.bag.x - S.nx) || 1; } else if (S.mode === 'stroll' || S.mode === 'enter') f = 4 + (S.t >> 3 & 3); else if (S.mode === 'aim') f = 110; else if (m === 'throw') f = 112; else if (m === 'bonk') f = 11; else if (S.mode === 'caught') f = 120; else if (S.mode === 'talk' || S.mode === 'clink' || S.mode === 'queue') f = S.bub && S.bub.who === 'nik' ? 10 : 0; else if (m === 'look') f = 2;
    drawHeroFrame(f, x, y, face, ['talk', 'clink', 'queue'].includes(S.mode) && busyB === 'sling' && !S.ok ? 'none' : bare); if (busyB === 'nik') BarArt.drawBag(x - face * 4, y - 40); }
  function draw() {
    if (art.lang !== lang) { art = null; make(); } const o = K.off(); c.save(); c.translate(o, 0); c.drawImage(art.bg, 0, 0); const b = S.bag, intro = ['talk', 'clink', 'queue'].includes(S.mode) && b.on === 'sling' && !S.ok && S.miss === 0 && S.thr === 0;
    // окна
    WX.forEach((x, i) => { const L = x - 19, T = WY - 20, tgt = i === S.target; c.fillStyle = tgt ? '#ffc870' : i === 0 && S.neigh > 0 ? '#f0a0b0' : '#3a2a58'; c.fillRect(L, T, 38, 40); if (tgt) { c.fillStyle = '#e8a04a'; c.fillRect(L, T + 26, 38, 14); } if (tgt) { const s = S.sloth, up = s === 'wake' || s === 'face' ? 1 : 0; c.save(); c.beginPath(); c.rect(L, T, 38, 40); c.clip(); if (s === 'face') { c.drawImage(ART.sloth[0], x - 14, WY - 6); BarArt.drawBag(x, WY + 14, 0); } else { c.save(); c.translate(x, WY + 8); if (!up) c.rotate(.35); c.drawImage(ART.sloth[up && S.all >> 4 & 1], -14, up ? -14 : -11); c.restore(); } c.restore(); if (!up && S.all % 90 < 60) propAt('sleepZ', x + 12, WY - 12 - (S.all % 90) / 6); }
      if (tgt && S.glass || !tgt && !(i === 0 && S.neigh > 0)) { c.fillStyle = tgt ? 'rgba(180,230,255,.38)' : 'rgba(140,170,230,.22)'; c.fillRect(L, T, 38, 40); c.fillStyle = '#e8c8a0'; c.fillRect(x - 1, T, 2, 40); c.fillRect(L, WY - 2, 38, 2); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(L + 4, T + 4, 2, 9); c.fillRect(L + 7, T + 4, 1, 5); } if (i === 1 && S.crack && !tgt) { c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.beginPath(); for (let q = 0; q < 5; q++) { c.moveTo(x, WY); c.lineTo(x + Math.cos(q * 1.3) * 15, WY + Math.sin(q * 1.3) * 16); } c.stroke(); }
      if (tgt && S.mode === 'aim') { const q = 2 + (S.all >> 3 & 3); c.strokeStyle = '#ffd84a'; c.lineWidth = 2; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = x + sx * (21 + q), Y = WY + sy * (22 + q); c.beginPath(); c.moveTo(X - sx * 8, Y); c.lineTo(X, Y); c.lineTo(X, Y - sy * 8); c.stroke(); } } });
    if (S.neigh > 0) { const u = S.mode === 'neigh' && S.t < 70; c.drawImage(art.neigh, WX[0] - 20, WY - 20 + (S.all >> 5 & 1)); if (u) { c.fillStyle = INK; c.fillRect(WX[0] + 6, 92, Math.max(8, b.x - WX[0]), 5); c.fillStyle = '#f0b48c'; c.fillRect(WX[0] + 6, 93, Math.max(8, b.x - WX[0]), 3); } }
    if (S.cat.st !== 'none') { const q = S.cat, f = q.st === 'walk' ? q.t % 200 < 120 ? q.t >> 3 & 1 : 2 : q.st === 'push' && S.mode === 'cat' && S.t > 46 && S.t % 26 < 13 ? 3 : 2; c.save(); c.translate(Math.round(q.x), L1); c.scale(q.st === 'walk' ? q.d : 1, 1); c.drawImage(art.cat[f], -17, -25); c.restore(); }
    // охранник и пальто
    { const a = enemyArt('guard', 0), walk = S.mode === 'carry', d = talk[0], f = walk ? S.has ? a.extra.carry[S.t >> 3 & 3] : a.walk[S.t >> 3 & 3] : d && d.who === 'guard' || S.bub && S.bub.who === 'guard' ? a.idle[1] : a.idle[0]; if (S.coat > 340 && S.coat < 470) drawCoat(); shadow(S.guardX, GY, 18); drawSpr(f, S.guardX, GY, a.ax, a.ay, walk && S.has ? 1 : -1); if (walk && S.has) BarArt.drawBag(S.guardX + 17, GY - 18); if (S.coat <= 340) drawCoat(); }
    sign2(); // табличка у входа
    // рогатка: два латунных столбика и канат
    const post = (x, y) => { c.fillStyle = INK; c.fillRect(x - 3, y - 42, 7, 44); c.fillStyle = '#f0c040'; c.fillRect(x - 2, y - 41, 5, 42); c.fillStyle = '#fff0a0'; c.fillRect(x - 2, y - 41, 1, 42); c.fillStyle = INK; c.fillRect(x - 5, y - 46, 11, 6); c.fillRect(x - 8, y - 1, 17, 5); c.fillStyle = '#f0c040'; c.fillRect(x - 4, y - 45, 9, 4); c.fillRect(x - 7, y, 15, 3); }; const rope = (x0, y0, x1, y1) => { for (const [w, col] of [[6, INK], [4, '#c82848'], [1, '#ff7a8a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } };
    const pull = b.on === 'sling' && S.mode === 'aim'; post(OX + 12, GY - 6); if (!intro) shadow(S.nx, GY + 6, 13); if (pull) rope(OX + 12, GY - 48, b.x, b.y - 4); else { const q = S.mode === 'fly' && S.t < 14 ? Math.sin(S.t * 1.4) * (14 - S.t) : 0; rope(OX + 12, GY - 48, OX + 4 + q, GY - 38); rope(OX + 4 + q, GY - 38, OX - 6, GY - 36); }
    if (pull) hero(b.x - 20, GY + 6); else hero(S.nx, GY + 6);
    // прицел: точки до двух третей пути, после промахов подсказка длиннее; прошлый бросок виден бледно
    if (S.mode === 'aim') { for (const [x, y] of S.old) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); } const [vx, vy] = vel(S.a, S.p), n = Math.min(.96, (S.lv > 1 ? .5 : .62) + S.row * .12), T1 = (win().x - OX) / vx * n; for (let i = 1; i <= 15; i++) { const t = T1 * i / 15 - (S.all % 12) / 12 * T1 / 15 + T1 / 15, x = OX + vx * t, y = OY + vy * t + G0 / 2 * t * t, r = i > 12 ? 2 : 3; c.fillStyle = INK; c.fillRect(Math.round(x) - r + 1, Math.round(y) - r + 1, r + 2, r + 2); c.fillStyle = i & 1 ? '#ffd84a' : '#fff4dc'; c.fillRect(Math.round(x) - r + 2, Math.round(y) - r + 2, r, r); } }
    if (['sling'].includes(b.on) && !intro && S.mode !== 'talk') BarArt.drawBag(b.x, b.y + 9); if (S.mode === 'talk' && b.on === 'sling' && !intro) BarArt.drawBag(OX, OY + 9); if (['fly'].includes(b.on)) { if (b.y < -8) { text(c, '▼', b.x, 6, '#ffd84a', { align: 'center', line: INK }); } BarArt.drawBag(b.x, b.y + (S.mode === 'fly' ? 11 : 2), 0, S.mode === 'fly' || S.mode === 'neigh' && b.r ? b.r : 0); if (S.mode === 'fly') { c.fillStyle = 'rgba(255,240,200,.35)'; for (const [x, y] of S.trail.slice(-7)) c.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); } }
    if (b.on === 'nikside') BarArt.drawBag(S.nx + 26, GY + 6); if (pull) rope(b.x, b.y - 4, OX - 6, GY - 42); post(OX - 6, GY + 4);
    if (S.birds) { const q = S.birds; for (let i = 0; i < 3; i++) { c.save(); c.translate(Math.round(q.x + i * 17 - 17), Math.round(q.y + Math.sin(q.t * .08 + i) * 4 + (i & 1) * 9)); c.scale(q.d, 1); c.drawImage(art.bird[(q.t >> 2) + i & 1], -9, -8); c.restore(); } }
    K.drawParts(); c.restore(); if (S.bub) { const w = S.bub.who, p = { guard: [S.guardX, GY - 68], nik: [S.nx + 6, GY - 48], neigh: [WX[0], WY - 34], coat: [S.coat, GY - 84], sloth: [win().x, WY - 34] }[w]; bubble(p[0], p[1], S.bub.s); }
    K.drawPops(); hud();
  }
  const shadow = (x, y, w) => { c.globalAlpha = .35; c.fillStyle = INK; ell(x, y, w, w * .24 + 1); c.globalAlpha = 1; };
  function drawCoat() { if (S.coat > 460) return; shadow(S.coat, GY + 1, 14); c.drawImage(art.coat[S.t >> 3 & 1], Math.round(S.coat) - 20, GY - 76); }
  function sign2() { drawBg.kit.sign(c, 'С РЮКЗАКАМИ НЕЛЬЗЯ', 332, 142, { bg: '#f4f4fa', fr: '#d8384a', c: '#a01828' }); }
  function hud() { if (['talk', 'clink', 'queue', 'hands'].includes(S.mode)) { if (S.mode === 'queue' && S.t > 60 && S.all & 32) text(c, hintKeys('{ok}: дальше'), 470, 256, '#fff4dc', { align: 'right', line: INK }); return; }
    for (let i = 0; i < 5; i++) { c.globalAlpha = i < 5 - S.miss ? 1 : .22; c.drawImage(BarArt.bag(0), 6 + i * 21, 4); c.globalAlpha = 1; if (i >= 5 - S.miss) text(c, '×', 14 + i * 21, 13, '#ff5a4a', { line: INK }); } for (let i = 0; i < 4; i++) text(c, '★', 8 + i * 11, 34, i < S.good + (S.ok ? 1 : 0) ? '#ffd84a' : '#5a4a78', { line: INK });
    if (S.mode === 'aim') { text(c, 'СИЛА', 8, 246, '#fff4dc', { line: INK }); bar(46, 247, 70, 6, S.p, '#ff8a4a'); text(c, 'УГОЛ', 8, 257, '#fff4dc', { line: INK }); bar(46, 258, 70, 6, (S.a - 18) / 64, '#5ac8e8'); text(c, hintKeys(TOUCH ? 'Тяни назад и отпусти' : 'Стрелки: целься  {a}: бросок'), 474, 254, S.all & 16 ? '#ffd84a' : '#fff4dc', { align: 'right', line: INK }); const s = ['Кинь в открытое окно', 'Уснул! Кинь в стекло', 'Голуби! Подожди просвет', 'Окно правее. Мимо кота!'][S.round]; const w = tr(s).length * 8 + 14; c.fillStyle = INK; c.fillRect(124, 5, w, 17); c.fillStyle = '#fff4dc'; c.fillRect(125, 6, w - 2, 15); text(c, s, 131, 10, '#2a1c30'); } }
  addTR(`ЗАКИНЬ РЮКЗАК|SNEAK THE BACKPACK IN|CUELA LA MOCHILA
С РЮКЗАКАМИ НЕЛЬЗЯ|NO BACKPACKS|SIN MOCHILAS
Оттяни, прицелься, отпусти. Уснул ловец? Кинь в стекло.|Pull, aim, let go. Catcher asleep? Hit the glass.|Tira, apunta y suelta. ¿Se ha dormido? Dale al cristal.
Тяни рюкзак пальцем назад|Drag the backpack back|Arrastra la mochila hacia atrás
Стрелки: угол и сила. {a}: бросок|Arrows: angle and power. {a}: throw|Flechas: ángulo y fuerza. {a}: lanzar
5 попыток. Помешали — не в счёт|5 misses allowed. Interference is free|5 fallos como máximo. Si estorban, no cuenta
Чем меньше промахов, тем больше фляжек|Fewer misses, more flasks|Menos fallos, más petacas
Что в рюкзаке?|What's in the backpack?|¿Qué lleva en la mochila?
Ноты.|Notes.|Notas.
Звенят.|They clink.|Tintinean.
Высокие.|High notes.|Son agudas.
ДЗЫНЬ-ДЗЫНЬ!|CLINK-CLINK!|¡TILÍN, TILÍN!
Паспорт.|ID, please.|Documentación.
Верхнего или нижнего?|Top half or bottom half?|¿Del de arriba o del de abajo?
…Проходите.|...Go on in.|...Pasen.
Их пустил?!|You let THEM in?!|¿¡Y a ellos sí!?
Они без рюкзака.|No backpack.|No llevan mochila.
Я брошу, ты лови! Готов?|I throw, you catch! Ready?|¡Yo la tiro y tú la coges! ¿Listo?
Хр-р-р.|Zzzzz.|Zzzzz.
Готов.|He's ready.|Listo.
Молодой человек, вы обронили!|Young man, you dropped this!|¡Joven, se le ha caído!
Опять обронил! Растяпа!|Dropped it again! Butterfingers!|¡Otra vez! ¡Manazas!
Да пришей ты его уже!|Oh, just sew it on!|¡Cósetela ya, hijo!
Он специально! Он на меня смотрел!|He did that on purpose! He looked at me!|¡Lo ha hecho aposta! ¡Me ha mirado!
Это ветер! Все видели, ветер!|That was the wind! You all saw it!|¡Ha sido el viento! ¡Lo ha visto todo el mundo!
Я не сплю. Я прицеливаюсь.|I'm not asleep. I'm aiming.|No duermo. Apunto.
Поймал. Лицом.|Caught it. With my face.|La tengo. Con la cara.
Рюкзак в баре. Я на улице. План отличный.|The backpack's in the bar. I'm outside. Great plan.|La mochila está dentro. Yo, fuera. Un plan perfecto.
Мужчина, вы рюкзак забыли! Я вам внутрь занёс.|Sir, you forgot your backpack! I took it inside for you.|¡Caballero, se dejaba la mochila! Se la he metido dentro.
МИМО |MISS |FALLO 
ТОЧНО!|SPOT ON!|¡CLAVADO!
ПОМЕШАЛИ! НЕ В СЧЁТ|BLOCKED! NO CHARGE|¡ESTORBO! NO CUENTA
ДРУГОЕ ОКНО!|OTHER WINDOW!|¡OTRA VENTANA!
КУРЛЫ!|COO!|¡CUCÚ!
ТУК!|BONK!|¡TOC!
СИЛА|POW|FZA
УГОЛ|ANG|ÁNG
Стрелки: целься  {a}: бросок|Arrows: aim  {a}: throw|Flechas: apunta  {a}: lanza
Тяни назад и отпусти|Pull back and let go|Tira atrás y suelta
Кинь в открытое окно|Throw it in the open window|Lánzala a la ventana abierta
Уснул! Кинь в стекло|Asleep! Hit the glass|¡Dormido! Dale al cristal
Голуби! Подожди просвет|Pigeons! Wait for a gap|¡Palomas! Espera un hueco
Окно правее. Мимо кота!|Next window. Dodge the cat!|Otra ventana. ¡Ojo al gato!
Промахов: |Misses: |Fallos: 
Ни одного промаха!|Not a single miss!|¡Ni un solo fallo!
Рюкзак занёс сам охранник. Устал смотреть.|The bouncer took it in himself. He couldn't watch.|Lo metió el portero. No podía ni mirar.
Попал! Охрана сбилась со счёта.|Got it! Security lost count.|¡Dentro! El portero perdió la cuenta.
Рюкзак внутри. Осталось занести Никиту.|The backpack's in. Now for Nikita.|La mochila, dentro. Falta Nikita.
Точно в окно! Ленивец просит больше не будить.|Right through the window! The sloth says: no more.|¡Por la ventana! El perezoso pide que no lo despierten.`);
})();
