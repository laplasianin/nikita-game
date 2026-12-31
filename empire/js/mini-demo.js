// Живая карточка мини-игры: вместо столбика правил игра сама показывает себя по кругу, под ней клавиши и одна строка.
// DEMO[id] = { line, crop: [x, y, ширина] окна, keys: [[клавиши, подпись]] ('lr', 'lrud', 'a', 'b', 'qslp'), tkeys: то же для пальца ('drag', 'tap', 'left', 'right'),
//   mouse: [призыв, как] — жёлтая строка «проще мышью» и курсор в окне (точку даёт finger); на телефоне её нет
//   skip, len — сколько кадров промотать и показать, init(m), play(t, m, H, K) — вместо игрока, finger(t, m) → [x, y, нажат] }
// Показ идёт в песочнице: без звука, случайность, ввод и диалоги возвращаются на место, настоящая партия начинается с нуля.
const MiniDemo = (() => {
  const CW = 340, CH = 136, CX = 70, CY = 41; let D = null, m = null, t = 0, snap = null, quiet = false, wrapped = false, beat = 0, shown = {}, st = {};
  const tapK = (H, K, k, v) => { if (v && !H[k]) K[k] = 1; H[k] = v ? 1 : 0; };
  const vis = k => { shown[k] = 9; }; // клавиша мигнула на карточке, но в игру не ушла
  const DEMO = {
    fly: { line: 'Верни бутылки, пока не ушёл автобус', crop: [0, 56, 480], keys: [['a', 'вниз, на голову гостю']], tkeys: [['tap', 'вниз, на голову гостю']], skip: 1, len: 420,
      init(m) { m.launch(); st = { w: 0, k: null }; }, play(t, m, H, K) { const g = m.info(), a = m.aim().g; H.a = 0; st.w--; if (a !== st.k) { st.k = a; st.w = 12; } if (g.mode === 'fly' && !g.slam && a && st.w < 0 && g.vy < .6) { K.a = 1; H.a = 1; st.k = null; st.up = 12; vis('a'); } if (st.up > 0) st.up--; },
      finger: () => [400, 200, st.up > 0] },
    throw: { line: 'Закинь рюкзак в окно к ленивцу', crop: [8, 54, 470], keys: [['lrud', 'целься'], ['a', 'бросай']], tkeys: [['drag', 'оттяни и отпусти']], skip: 2, len: 225,
      init(m) { const S = m.info(); S.round = 3; S.shut = 1; S.sloth = 'wake'; S.a = 30; S.p = .1; st = { a: 54 }; st.p = m.aimAt(54); },
      play(t, m, H, K) { const S = m.info(); if (S.mode !== 'aim') { for (const k of ['l', 'r', 'u', 'd']) H[k] = 0; return; } if (TOUCH) { const k = clamp((t - 14) / 44, 0, 1); S.a = lerp(30, st.a, k); S.p = lerp(.1, st.p, k); } else { tapK(H, K, 'u', t > 12 && S.a < st.a - .4); tapK(H, K, 'r', t > 12 && S.p < st.p - .005); } if (t > 72) { K.a = 1; vis('a'); } },
      finger(t, m) { const S = m.info(); return S.mode === 'aim' ? [S.bag.x - 4, S.bag.y + 8, t > 10] : [40, 236, false]; } },
    chase: { line: 'Догони чемодан и собери вещи', crop: [30, 84, 430], keys: [['b', 'прыжок'], ['a', 'пригнись']], tkeys: [['left', 'прыжок'], ['right', 'пригнись']], skip: 150, len: 420,
      play(t, m, H, K) { const S = m.peek(), n = S.next; H.a = 0; if (n) { if (n.duck) { if (n.d < 60) H.a = 1; } else if (n.d < S.v * 17 && n.d > 0 && S.y <= 0) { K.b = 1; H.b = 1; } } if (S.y > 0 && S.vy < 0) H.b = 0; },
      finger: () => held.a ? [420, 228, true] : held.b ? [70, 228, true] : null },
    fill: { line: 'Налей до метки и закрой пробкой', crop: [60, 62, 420], keys: [['a', 'держи: лей'], ['b', 'пробка']], tkeys: [['right', 'держи: лей'], ['left', 'пробка']], skip: 90, len: 400,
      init() { st = { key: '', was: 0, done: false }; },
      play(t, m, H, K) { const q = m.info(), k = q.act + ':' + q.n; H.b = 0; if (q.act !== null && k !== st.key) st = { key: k, was: 0, done: false }; if (q.act !== 0 || st.done) H.a = 0; if (q.act === null || st.done) return; if (q.act === 0 && q.in) { if (!st.was) { K.a = 1; H.a = 1; st.was = 1; } else if (q.left <= 0) { H.a = 0; st.done = true; } } else if (q.act === 1 && q.left <= 0) { K.b = 1; H.b = 1; st.done = true; } else if (q.act === 2 && q.in && q.left <= .5) { K.a = 1; st.done = true; } },
      finger: () => held.a ? [420, 214, true] : held.b ? [90, 214, true] : null },
    run: { place: true, line: 'Веди бригаду в выгодные ворота', crop: [60, 92, 360], keys: [['lr', 'рули']], tkeys: [['drag', 'веди пальцем']], skip: 60, len: 330,
      init(m) { const S = m.S; if (!m.LV[MiniScene.lv].line) return; const d = S.rows[1].y - 500; S.D = d; S.ri = 1; while (S.walls[S.wi] && S.walls[S.wi].y < d) S.wi++; while (S.plan[S.pli] && S.plan[S.pli].y < d) S.pli++; }, // у места своё правило: сразу его и показать
      play(t, m, H) { const S = m.S, R = S.rows[S.ri]; H.l = H.r = 0; if (!R) return; const g = R.g.slice().sort((a, b) => m.gv(b) - m.gv(a)).find(q => q.t === 'add' || q.t === 'mul') || R.g[0], x = (g.x0 + g.x1) / 2, d = R.y - S.D, tx = d < 420 ? x : S.x; H.l = S.x > tx + 3 ? 1 : 0; H.r = S.x < tx - 3 ? 1 : 0; },
      finger: (t, m) => [240 + m.S.x * .9, 236, true] },
    night: { line: 'Ставь друзей на пути у багов', crop: [0, 0, 480], mouse: ['Проще мышью:', 'кликни друга, потом клетку'], keys: [['lrud', 'клетка'], ['b', 'кто'], ['a', 'ставь']], tkeys: [['tap', 'друг, потом клетка']], skip: 1, len: 330,
      // T — кадр, когда друг встаёт: курсор за 58 кадров до него едет к карточке, жмёт её и везёт друга на клетку
      init(m) { const g = m.g; g.cof = g.shown = 500; g.tipT = 0; for (const q of g.cards) if (q.id !== 'coffee' && q.id !== 'vadim' && q.id !== 'ivan') q.open = false; else { q.open = true; q.born = 99; } g.q = [{ at: 4, kind: 'bug', r: 1 }, { at: 90, kind: 'bug', r: 2 }]; g.off = true; st = { x: 240, y: 150, on: 0, L: [[70, 'coffee', 1, 0], [150, 'vadim', 1, 2], [230, 'ivan', 2, 3]] }; for (let i = 0; i < 150; i++) step1(m); g.tipT = 0; },
      play(t, m) { const g = m.g, q = st.L.find(q => t <= q[0] + 14); g.tipT = 0; g.hov = null; if (st.on) st.on--; if (!q) { g.off = true; return; } const [T, id, r, k] = q, i = g.cards.findIndex(z => z.id === id), u = t - T + 58, A = [89 + i * 53, 24], B = [116 + k * 56, 90 + r * 42], go = (P, n) => { st.x += (P[0] - st.x) / Math.max(1, n); st.y += (P[1] - st.y) / Math.max(1, n); }; if (u < 0) return;
        if (u < 18) go(A, 18 - u); if (u >= 10 && u < 26) g.hov = { card: i }; if (u === 22) { g.sel = i; st.on = 8; vis('b'); } if (u >= 28 && u < 50) go(B, 50 - u); g.off = !(u > 36 && u < 66); if (!g.off) { g.r = r; g.k = k; if (u % 8 === 0 && u < 52) vis(k ? 'r' : 'd'); } if (t === T) { m.use(id, r, k); st.on = 8; vis('a'); } },
      finger: () => [st.x, st.y, st.on > 0] },
    izba: { line: 'Прыгай на сороковой этаж', crop: [70, 74, 340], keys: [['lr', 'беги'], ['b', 'прыгай']], tkeys: [['drag', 'веди'], ['tap', 'прыжок']], skip: 1, len: 400,
      play(t, m, H, K) { const g = m.g, h = g.h; g.say = null; let dir = 0; if (h.on) { const f = h.on.f, q = g.P.filter(p => !p.gone && p.k !== 'L' && p.f === f + 1).sort((a, b) => Math.abs(a.x + a.w / 2 - h.x) - Math.abs(b.x + b.w / 2 - h.x))[0]; st.q = q; } if (st.q) { const dx = clamp(h.x, st.q.x + 14, st.q.x + st.q.w - 14) - h.x - h.vx * (h.on ? 2 : 5); if (Math.abs(dx) > 4) dir = Math.sign(dx); } H.l = dir < 0 ? 1 : 0; H.r = dir > 0 ? 1 : 0; if (h.on && t > 24 && h.sagT <= 0 && m.seek(h, dir, true) === st.q && ++st.w > 12) { K.b = 1; H.b = 1; st.w = 0; } else if (h.vy < 0) H.b = 0; }, init() { st = { q: null, w: 0 }; } },
    beach: { line: 'Займи лежаков больше, чем туристы', crop: [54, 56, 420], keys: [['lrud', 'лежак'], ['a', 'занять']], tkeys: [['tap', 'по лежаку']], skip: 1, len: 330,
      init(m) { st = { w: 0, turn: 0 }; }, play(t, m, H) { const { s, U } = m.dbg; H.a = 0; for (const k of ['l', 'r', 'u', 'd']) H[k] = 0; U.tip = null; if (U.mode !== 'me') return; if (st.turn !== s.turn) { st.turn = s.turn; st.w = 0; const l = BeachLogic.legal(s); let b = l[0], v = -1e9; for (const a of l) { const n = BeachLogic.score(BeachLogic.round(s, a), 0); if (n > v) { v = n; b = a; } } st.a = b; } st.w++; if (st.a && st.w === 24) { const d = st.a.i - U.cur; if (d) vis(Math.abs(d) >= 5 ? d > 0 ? 'd' : 'u' : d > 0 ? 'r' : 'l'); U.cur = st.a.i; } if (st.a && st.w === 44) { m.act(st.a.i); vis('a'); } },
      finger(t, m) { const { U } = m.dbg; return U.mode === 'me' && st.w > 14 ? [96 + U.cur % 5 * 72, 96 + Math.floor(U.cur / 5) * 40, st.w > 38] : null; } },
    gig: { line: TOUCH ? 'Нота дошла до низа: тапни' : 'Нота дошла до клавиши: жми её', crop: [70, 112, 340], keys: [['qslp', 'в такт']], tkeys: [['tap', 'по дорожке']], skip: 1, len: 420, beats: true,
      init(m) { const g = m.dbg(); st = { p: {}, i: 0 }; const N = g.notes, i = N.findIndex((n, i) => new Set(N.slice(i, i + 9).map(q => q.lane)).size > 2); beat = Math.max(0, N[Math.max(0, i)].b - 3); }, play(t, m) { const g = m.dbg(), K4 = ['KeyQ', 'KeyS', 'KeyL', 'KeyP']; while (g.notes[st.i] && g.notes[st.i].b < beat - .5) st.i++; for (const k in st.p) if (st.p[k]) st.p[k]--; while (g.notes[st.i] && g.notes[st.i].b <= beat) { const n = g.notes[st.i++]; for (const l of [n.lane, n.lane2]) if (l >= 0) { m.key(K4[l], false); st.p[l] = 10; } } },
      finger(t, m) { const l = [0, 1, 2, 3].find(k => st.p[k]); return l === undefined ? null : [m.lanes.X0 + m.lanes.TW * (l + .5), 196, true]; } },
    turf: { line: 'Собери больше бутылок, чем соперник', crop: [4, 62, 440], keys: [['lrud', 'точка'], ['a', 'занять']], tkeys: [['tap', 'по точке']], skip: 1, len: 300,
      init() { st = { w: 0, n: -1 }; }, play(t, m, H, K) { const U = TURF_UI.U, G = TURF_UI.G; H.a = 0; for (const k of ['l', 'r', 'u', 'd']) H[k] = 0; U.msg = null; st.w++; if (U.mode === 'map' && G.acts > 0) { if (st.w === 40) { const a = TurfLogic.legal(G).filter(q => q.t === 'take').sort((x, y) => TurfLogic.demand(G, y.i) - TurfLogic.demand(G, x.i))[0]; if (a) { U.sel = a.i; vis('r'); } } if (st.w === 80) { K.a = 1; vis('a'); } } else if (U.mode === 'menu') { if (st.w === 125) { K.a = 1; vis('a'); st.w = 0; } } else if (U.mode === 'map' && st.w === 60) { K.c = 1; } if (st.w > 150) st.w = 0; } },
  };
  const wrapSfx = () => { if (wrapped) return; wrapped = true; for (const k in Sound.sfx) { const f = Sound.sfx[k]; if (typeof f === 'function') Sound.sfx[k] = (...a) => { if (!quiet) return f(...a); }; } };
  function sand(f) {
    wrapSfx(); const H = { ...held }, T = { ...hit }, R = rngS, own = { play: Sound.play, beat: Sound.beat, guitar: Sound.guitar }, tk = talk.length; quiet = true; api.on = true; for (const k in held) held[k] = 0; for (const k in hit) hit[k] = 0; Object.assign(held, api.H); rngS = api.R || R; Sound.play = Sound.guitar = () => {}; Sound.beat = () => beat;
    try { f(); } catch (e) { console.error('показ ' + api.id, e.stack); D = null; } api.R = rngS; api.H = { ...held }; if (!tk && talk.length) { talk.length = 0; talkThen = null; }
    rngS = R; Object.assign(Sound, own); for (const k in held) held[k] = 0; for (const k in hit) hit[k] = 0; Object.assign(held, H); Object.assign(hit, T); quiet = false; api.on = false;
  }
  function step1(m) { beat += Sound.bpm / 3600; m.step(); m.over = null; for (let n = 0; talk.length && n < 5; n++) { const f = talkThen; talk.length = 0; talkThen = null; if (f) f(); } for (const k in hit) hit[k] = 0; }
  function begin() { t = 0; beat = 0; for (const k in held) held[k] = 0; api.R = 4242; m.over = null; m.start(D.place ? MiniScene.lv : 1, { friends: ['vadim', 'ivan'], stock: 75, demo: true }); step1(m); if (D.init) D.init(m); for (let i = 0; i < D.skip; i++) one(-1); }
  function one(q) { D.play(q < 0 ? 0 : t, m, held, hit); step1(m); }
  const DUR = 6; // затемнение на стыке
  // --- Клавиши и жесты ---
  const cap = (x, y, w, h, col, on) => { const d = on ? 2 : 0; c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 5); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillStyle = on ? '#b88a2a' : '#8a7a68'; c.fillRect(x, y + 3, w, h); c.fillStyle = on ? '#ffd84a' : col; c.fillRect(x, y + d, w, h); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, y + d, w, 1); return y + d; };
  const tri = (x, y, r, k) => { const [a, b] = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k]; c.fillStyle = '#2a1c30'; c.beginPath(); c.moveTo(x + a * r, y + b * r); c.lineTo(x - a * r * .7 + b * r, y - b * r * .7 + a * r); c.lineTo(x - a * r * .7 - b * r, y - b * r * .7 - a * r); c.fill(); };
  const press1 = k => (api.H || {})[k] || shown[k] > 0, QS = [['Q', '#ff5a8a'], ['S', '#4ab8f8'], ['L', '#a8e85c'], ['P', '#ffd84a']];
  const std = () => TOUCH || keyName('l') + keyName('r') + keyName('u') + keyName('d') === '←→↑↓', capW = s => Math.max(19, Math.round(Type.width(c, s, 1.4)) + 10); // назначил своё — на клавишах буквы вместо стрелок
  const kw = k => k === '' ? 0 : k === 'lr' && !std() ? capW(keyName('l')) + 3 + capW(keyName('r')) : k === 'lrud' && !std() ? capW(keyName('move')) : k === 'lr' ? 42 : k === 'lrud' ? 58 : k === 'qslp' ? 90 : ['drag', 'tap', 'left', 'right'].includes(k) ? 34 : Math.max(20, Math.round(Type.width(c, hintKeys('{' + k + '}'), 1.4)) + 12);
  function keyDraw(k, x, y) {
    if (!std() && (k === 'lr' || k === 'lrud')) { let X = x; for (const [s, on] of k === 'lr' ? [[keyName('l'), press1('l')], [keyName('r'), press1('r')]] : [[keyName('move'), ['l', 'r', 'u', 'd'].some(press1)]]) { const w = capW(s), Y = cap(X, y, w, 17, '#fff4dc', on); text(c, s, X + w / 2, Y + 4, '#2a1c30', { align: 'center', scale: 1.4 }); X += w + 3; } }
    else if (k === 'lr') { cap(x, y, 19, 17, '#fff4dc', press1('l')); tri(x + 9.5, y + 8.5 + (press1('l') ? 2 : 0), 5, 'l'); cap(x + 22, y, 19, 17, '#fff4dc', press1('r')); tri(x + 31.5, y + 8.5 + (press1('r') ? 2 : 0), 5, 'r'); }
    else if (k === 'lrud') { const q = (s, X, Y) => { cap(X, Y, 17, 9, '#fff4dc', press1(s)); tri(X + 8.5, Y + 4.5 + (press1(s) ? 2 : 0), 3.4, s); }; q('u', x + 20, y - 6); q('l', x, y + 8); q('d', x + 20, y + 8); q('r', x + 40, y + 8); }
    else if (k === 'qslp') QS.forEach(([s, col], i) => { const on = st.p && st.p[i], Y = cap(x + i * 23, y, 20, 17, col, on); text(c, s, x + i * 23 + 10, Y + 4, '#2a1c30', { align: 'center', scale: 1.4 }); });
    else if (k === 'left' || k === 'right') { c.fillStyle = INK; c.fillRect(x - 1, y - 1, 34, 21); c.fillStyle = '#6a5a80'; c.fillRect(x + 1, y + 1, 30, 17); const X = k === 'left' ? x + 1 : x + 16; c.fillStyle = '#ffd84a'; c.fillRect(X, y + 1, 15, 17); c.fillStyle = INK; ell(X + 7.5, y + 9.5, 4, 4); }
    else if (k === 'drag' || k === 'tap') { const q = (frame % 60) / 60; if (k === 'tap') { c.strokeStyle = '#ffd84a'; c.lineWidth = 1.5; c.globalAlpha = 1 - q; c.beginPath(); c.arc(x + 16, y + 2, 4 + q * 7, 0, 7); c.stroke(); c.globalAlpha = 1; hand(x + 16, y + 2, .85); } else { for (const s of ['l', 'r']) { c.save(); c.translate(s === 'l' ? x + 2 : x + 32, y + 8); c.fillStyle = '#ffd84a'; c.beginPath(); const a = s === 'l' ? -1 : 1; c.moveTo(a * 5, 0); c.lineTo(-a * 3, -5); c.lineTo(-a * 3, 5); c.fill(); c.restore(); } hand(x + 17 + Math.sin(q * 6.283) * 5, y + 2, .85); } }
    else if (k) { const w = kw(k), Y = cap(x, y, w, 17, '#fff4dc', press1(k)); text(c, hintKeys('{' + k + '}'), x + w / 2, Y + 4, '#2a1c30', { align: 'center', scale: 1.4 }); }
  }
  // Указательный палец: кончик в точке x, y
  function hand(x, y, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-2.5, 1); c.quadraticCurveTo(0, -2.5, 2.5, 1); c.lineTo(2.5, 7); c.lineTo(8, 8.5); c.quadraticCurveTo(10, 9, 9.5, 12); c.lineTo(8, 18); c.lineTo(-3, 18); c.lineTo(-7, 11.5); c.quadraticCurveTo(-7.5, 9, -5, 9.5); c.lineTo(-2.5, 11.5); c.closePath(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.fillStyle = '#ffffff'; c.fill(); c.restore(); }
  // Курсор-стрелка и мышка с мигающей левой кнопкой
  function arrow(x, y, on) { if (on) { c.fillStyle = 'rgba(255,216,74,.5)'; ell(x, y, 11, 11); } c.save(); c.translate(x, y); c.scale(1.25, 1.25); c.lineJoin = 'round'; c.beginPath(); [[0, 0], [0, 13], [3.2, 10.2], [5.4, 15], [7.8, 13.9], [5.6, 9.3], [9.6, 9]].forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.fillStyle = '#ffffff'; c.fill(); c.restore(); }
  function mouseIcon(x, y, on) { c.save(); c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(x + 8, y); c.quadraticCurveTo(x + 8, y - 5, x + 14, y - 5); c.stroke(); const body = () => { c.beginPath(); c.moveTo(x, y + 8); c.quadraticCurveTo(x, y, x + 8, y); c.quadraticCurveTo(x + 16, y, x + 16, y + 8); c.lineTo(x + 16, y + 14); c.quadraticCurveTo(x + 16, y + 21, x + 8, y + 21); c.quadraticCurveTo(x, y + 21, x, y + 14); c.closePath(); }; body(); c.lineWidth = 3; c.stroke(); c.fillStyle = '#fff4dc'; c.fill(); c.save(); body(); c.clip(); c.fillStyle = on ? '#e8417a' : '#ffb02a'; c.fillRect(x, y, 8, 9); c.fillStyle = INK; c.fillRect(x, y + 9, 16, 1); c.fillRect(x + 7.5, y, 1, 9); c.restore(); c.restore(); }
  const api = {
    DEMO, on: false, H: {}, R: 0, id: '',
    open(id) { this.id = id; m = Mini2[id]; D = DEMO[id] || null; shown = {}; t = 0; if (D) sand(begin); },
    step() { if (!D) return; for (const k in shown) if (shown[k]) shown[k]--; sand(() => { if (++t >= D.len) begin(); else one(t); }); for (const k in this.H) if (this.H[k]) shown[k] = 9; },
    // Кадр игры целиком рисуем на основной холст, снимаем копию и вставляем вырезку в окно карточки
    draw(sceneM) {
      const o = sceneM.opts, lv = sceneM.lv; if (D) { c.save(); sand(() => m.draw()); c.restore(); c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = 1; if (!snap) { snap = mkCanvas(VW * 2, VH * 2); } const g = snap.getContext('2d'); g.drawImage(buf, 0, 0); }
      c.fillStyle = m.bg || '#3a2a4a'; c.fillRect(0, 0, VW, VH); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect((i * 53 + sceneM.t * .3) % 500 - 10, (i * 37) % 270, 14, 14); }
      const P = D && D.place && !o.endless && m.LV[lv] || {}, name = P.title || m.name, line = D && (P.line || D.line), k = Type.width(c, tr(name), 3) <= 400 ? 3 : 2.4; text(c, name, 240, k === 3 ? 9 : 12, '#ffd84a', { align: 'center', scale: k, line: INK });
      if (!D) return; c.fillStyle = INK; c.fillRect(CX - 4, CY - 4, CW + 8, CH + 8); c.fillStyle = '#fff4dc'; c.fillRect(CX - 2, CY - 2, CW + 4, CH + 4); const [sx, sy, sw] = D.crop, sh = sw * CH / CW; c.save(); c.beginPath(); c.rect(CX, CY, CW, CH); c.clip(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(snap, sx * 2, sy * 2, sw * 2, sh * 2, CX, CY, CW, CH); c.imageSmoothingEnabled = false;
      if (TOUCH && D.finger) { let f = null; const H = { ...held }; Object.assign(held, this.H); f = D.finger(t, m); for (const q in held) held[q] = 0; Object.assign(held, H); if (f) { const X = CX + (f[0] - sx) * CW / sw, Y = CY + (f[1] - sy) * CH / sh; if (f[2]) { c.fillStyle = 'rgba(255,216,74,.45)'; ell(X, Y, 11, 11); } hand(X, Math.min(Y, CY + CH - 22), 1.3); } }
      else if (D.mouse) { const f = D.finger(t, m); c.save(); c.beginPath(); c.rect(CX, CY, CW, CH); c.clip(); arrow(CX + (f[0] - sx) * CW / sw, CY + (f[1] - sy) * CH / sh, f[2]); c.restore(); }
      const e = Math.min(t, D.len - t); if (e < DUR) { c.globalAlpha = 1 - e / DUR; c.fillStyle = INK; c.fillRect(CX, CY, CW, CH); c.globalAlpha = 1; } { const q = D.place ? o.endless ? '' : tr(m.LV[lv].name) : lv > 1 ? tr('Уровень ') + lv : '', w = q.length * 8 + 10; if (q) { c.fillStyle = INK; c.fillRect(CX + CW - w, CY, w, 15); text(c, q, CX + CW - w + 5, CY + 4, '#ff9ac0'); } } c.restore(); // место или уровень: ярлычок в углу окна
      const ks = TOUCH && D.tkeys || D.keys, S = 1.5, wd = ks.map(([q, l]) => kw(q) + (q ? 6 : 0) + Type.width(c, tr(l), S)), all = wd.reduce((a, b) => a + b, 0) + (ks.length - 1) * 20, fitK = Math.min(1, 468 / all); let x = 0; const M = !TOUCH && D.mouse, dy = M ? 21 : 0; // мышь первой строкой, на жёлтой плашке; остальное ниже
      if (M) { const a = Type.width(c, tr(M[0]), 1.6), b = Type.width(c, tr(M[1]), 1.6), w = a + b + 48, X = Math.round(240 - w / 2); c.fillStyle = INK; c.fillRect(X, 179, w, 25); c.fillStyle = '#ffd84a'; c.fillRect(X + 1.5, 180.5, w - 3, 22); mouseIcon(X + 9, 181.5, D.finger(t, m)[2]); text(c, M[0], X + 33, 186, '#c02a5a', { scale: 1.6 }); text(c, M[1], X + 39 + a, 186, '#2a1c30', { scale: 1.6 }); }
      c.save(); c.translate(Math.round(240 - all * fitK / 2), 191 + dy); c.scale(fitK, fitK); ks.forEach(([q, l], i) => { keyDraw(q, Math.round(x), 0); text(c, l, Math.round(x + kw(q) + (q ? 6 : 0)), 4, '#fff4dc', { scale: S, line: INK }); x += wd[i] + 20; }); c.restore(); // длинные имена клавиш ужимаем вместе с подписями
      text(c, line, 240, M ? 235 : 217, '#ffffff', { align: 'center', scale: !M && Type.width(c, tr(line), 1.9) <= 460 ? 1.9 : M ? 1.5 : 1.6, line: INK }); if (m.prize) text(c, o.prize || m.prize, 240, M ? 250 : 240, '#a8e85c', { align: 'center', shadow: INK }); if (sceneM.t & 32) text(c, hintKeys(M ? 'КЛИК: начать' : '{ok}: начать'), 240, M ? 260 : 254, '#fff4dc', { align: 'center', shadow: INK });
    },
  };
  return api;
})();
addTR(`Закинь рюкзак в окно к ленивцу|Toss the backpack to the sloth's window|Lanza la mochila a la ventana del perezoso
Догони чемодан и собери вещи|Chase the suitcase, grab your things|Alcanza la maleta y recoge tus cosas
Налей до метки и закрой пробкой|Pour to the mark, then cork it|Llena hasta la marca y pon el corcho
Веди бригаду в выгодные ворота|Steer the crew through the best gate|Lleva la cuadrilla a la mejor puerta
Ставь друзей на пути у багов|Put friends in the bugs' way|Pon amigos en el camino de los bugs
Прыгай на сороковой этаж|Jump up to floor forty|Salta hasta el piso cuarenta
Займи лежаков больше, чем туристы|Take more loungers than the tourists|Ocupa más tumbonas que los turistas
Нота дошла до клавиши: жми её|When a note reaches its key, press it|Cuando la nota llegue a su tecla, púlsala
Нота дошла до низа: тапни|When a note gets to the bottom, tap|Cuando la nota llegue abajo, toca
Собери больше бутылок, чем соперник|Collect more bottles than your rival|Junta más botellas que tu rival
целься|aim|apunta
бросай|throw|lanza
оттяни и отпусти|pull back and let go|estira y suelta
прыжок|jump|saltar
пригнись|duck|agáchate
держи: лей|hold: pour|mantén: llena
пробка|cork|corcho
рули|steer|guía
веди пальцем|drag|arrastra
клетка|cell|casilla
кто|who|quién
ставь|place|coloca
Проще мышью:|Easier with a mouse:|Más fácil con ratón:
кликни друга, потом клетку|click a friend, then a cell|clic en amigo y casilla
КЛИК: начать|CLICK: start|CLIC: empezar
друг, потом клетка|friend, then a cell|amigo y luego casilla
беги|run|corre
веди|steer|guía
прыгай|jump|salta
лежак|lounger|tumbona
занять|take|ocupar
по лежаку|a lounger|la tumbona
в такт|on the beat|al compás
по дорожке|the lane|el carril
точка|spot|punto
по точке|a spot|el punto`);
