// Мини-игра «Передел района»: маленькая стратегия на карте города.
//
// TurfLogic — чистые функции (состояние не портят, случайность только в порядке событий при создании партии):
//   create(level, { friends, seed }) -> s;  options(s, i) — пункты меню точки i;  act(s, a) -> новое s;  endTurn(s) -> новое s (с журналом s.log)
//   a = { t: 'take'|'ad'|'shop'|'bar', i } | { t: 'tech', id } | { t: 'card', id, [i] }
//   power(s, i, p) — влияние стороны p в точке: своё вложенное + 1 за каждую соседнюю свою точку (+2, если там музыка).
//   Чужую точку берут, только если влияние СТРОГО больше, чем у хозяина. Случайности в спорах нет.
// Стороны: 0 — «Тихий час», 1 — Барон Палёнка, 2 — Мадам Сивуха, -1 — ничья точка.
const TurfLogic = (() => {
  const TURNS = 12, SEASON = 9, TECH_AT = [2, 5, 8], EVENT_AT = [4, 7, 10], TECHS = ['label', 'fridge', 'jingle', 'goat', 'sign'], EVENTS = ['fest', 'rain', 'audit'];
  // n: [вид, спрос, x, y]; e — дороги, r — рельсы. ai: acts — число действий конкурента по ходам 1..12, сила рекламы, влияние при захвате
  const MAPS = [
    { name: 'Гаражный край', home: 0, dens: [9], ai: { acts: '112112112112', ad: 2, grip: 1 }, boxes: 5,
      n: [['home', 1, 48, 184], ['kiosk', 1, 122, 138], ['hostel', 2, 52, 92], ['market', 3, 176, 194], ['bar', 2, 138, 66], ['resort', 1, 222, 122], ['station', 2, 262, 66], ['club', 3, 306, 186], ['kiosk', 1, 334, 116], ['den', 1, 414, 178], ['hostel', 2, 406, 74]],
      e: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [1, 4], [2, 4], [1, 5], [3, 5], [3, 7], [4, 6], [5, 6], [5, 8], [6, 8], [7, 8], [7, 9], [8, 9], [8, 10], [9, 10]], r: [[6, 10]] },
    { name: 'Заречье', home: 0, dens: [10], ai: { acts: '112112222222', ad: 2, grip: 2 }, boxes: 5,
      n: [['home', 1, 44, 70], ['bar', 2, 120, 66], ['kiosk', 1, 70, 136], ['station', 2, 130, 192], ['market', 3, 200, 96], ['club', 3, 218, 180], ['hostel', 2, 276, 66], ['resort', 1, 296, 132], ['kiosk', 1, 356, 88], ['station', 2, 334, 194], ['den', 1, 416, 148], ['bar', 2, 416, 66]],
      e: [[0, 1], [0, 2], [1, 2], [1, 4], [2, 3], [2, 4], [3, 5], [4, 5], [4, 6], [4, 7], [5, 7], [6, 8], [6, 7], [7, 8], [7, 9], [8, 10], [8, 11], [9, 10], [10, 11]], r: [[3, 9]] },
    { name: 'Центр', home: 0, dens: [10, 11], ai: { acts: '112112112112', ad: 2, grip: 2 }, boxes: 6,
      n: [['home', 1, 230, 176], ['kiosk', 1, 158, 160], ['kiosk', 1, 304, 160], ['bar', 2, 230, 116], ['station', 2, 84, 200], ['club', 3, 146, 102], ['market', 3, 316, 102], ['hostel', 2, 48, 132], ['hostel', 2, 408, 132], ['resort', 1, 228, 66], ['den', 1, 78, 66], ['den', 1, 388, 66], ['station', 2, 384, 200]],
      e: [[0, 1], [0, 2], [0, 3], [1, 3], [1, 4], [1, 5], [2, 3], [2, 6], [2, 12], [3, 5], [3, 6], [3, 9], [4, 7], [5, 7], [5, 9], [5, 10], [6, 8], [6, 9], [6, 11], [7, 10], [8, 11], [8, 12]], r: [[4, 12]] },
  ];
  for (const m of MAPS) { m.adj = m.n.map(() => []); for (const [a, b] of [...m.e, ...m.r]) { m.adj[a].push(b); m.adj[b].push(a); } }
  const M = s => MAPS[s.lv - 1], kind = (s, i) => M(s).n[i][0], fort = (s, i) => kind(s, i) === 'home' || kind(s, i) === 'den', night = s => s.turn % 2 === 0;
  const clone = s => ({ ...s, own: s.own.slice(), inf: s.inf.map(a => a.slice()), b: s.b.slice(), tech: s.tech.slice(), cards: s.cards.slice(), plan: s.plan.map(p => ({ ...p })), log: [] });
  const event = s => (s.ev.find(e => e[0] === s.turn) || [])[1] || null, nextEvent = s => s.ev.find(e => e[0] > s.turn) || null;
  const demand = (s, i, turn = s.turn) => M(s).n[i][1] + (kind(s, i) === 'resort' && turn >= SEASON ? 2 : 0);
  const score = (s, p) => s.own.reduce((v, o, i) => v + (o === p ? demand(s, i) : 0), 0);
  const rivals = s => M(s).dens.map((_, k) => k + 1), bestRival = s => Math.max(...rivals(s).map(p => score(s, p)));
  const music = (s, i) => s.b[i] === 'bar' || kind(s, i) === 'bar' ? 1 : 0;
  function power(s, i, p) { let v = s.inf[i][p]; for (const j of M(s).adj[i]) if (s.own[j] === p) v += 1 + music(s, j); if (s.own[i] === p && kind(s, i) === 'club' && night(s)) v += 1; return v; }
  function reach(s, i, p = 0) { const A = M(s).adj; if (A[i].some(j => s.own[j] === p)) return true; return p === 0 && s.tech.includes('goat') && A[i].some(j => A[j].some(k => s.own[k] === 0)); }
  const cost = (s, t, i) => t === 'take' ? Math.max(1, (kind(s, i) === 'kiosk' ? 1 : demand(s, i) + 1) + (s.own[i] > 0 ? 1 : 0) - (s.tech.includes('label') ? 1 : 0) + (event(s) === 'rain' ? 1 : 0)) : t === 'ad' ? 1 : 3;
  const adPower = (s, i) => 1 + (kind(s, i) === 'hostel' ? 1 : 0) + (s.tech.includes('jingle') ? 1 : 0) + (event(s) === 'fest' ? 1 : 0);
  const shopYield = s => event(s) === 'audit' ? 0 : 2 + (s.tech.includes('fridge') ? 1 : 0);
  const income = s => s.own.reduce((v, o, i) => v + (o === 0 ? (s.b[i] === 'shop' ? shopYield(s) : 0) + (kind(s, i) === 'market' ? 1 : 0) : 0), 2);
  // Пункты меню; no — почему нельзя: 'far' | 'acts' | 'boxes' | 'power'
  function options(s, i) {
    const o = s.own[i], L = o === 0 ? [...(fort(s, i) ? [] : ['ad']), ...(s.b[i] ? [] : ['shop', ...(music(s, i) ? [] : ['bar'])])] : fort(s, i) || !reach(s, i) ? [] : ['take', 'ad'];
    return L.map(t => { const c = cost(s, t, i), weak = t === 'take' && o > 0 && power(s, i, 0) <= power(s, i, o); return { t, i, cost: c, no: s.acts < 1 ? 'acts' : weak ? 'power' : s.boxes < c ? 'boxes' : null }; });
  }
  const legal = s => s.over ? [] : s.own.flatMap((_, i) => options(s, i).filter(o => !o.no));
  const canCard = (s, id, i) => s.cards.includes(id) && (id !== 'vadim' || i === undefined ? id !== 'vadim' || s.own.some((_, k) => canCard(s, id, k)) : s.own[i] !== 0 && !fort(s, i) && reach(s, i));
  function grab(s, i, p, v) { s.own[i] = p; if (p) s.b[i] = null; s.inf[i] = s.inf[i].map((q, k) => k === p ? q + v : 0); }
  function act(s0, a) {
    const s = clone(s0);
    if (a.t === 'tech') { if (s.pickTech && !s.tech.includes(a.id)) { s.tech.push(a.id); s.pickTech = false; } return s; }
    if (a.t === 'card') {
      if (!canCard(s, a.id, a.i) || (a.id === 'vadim' && a.i === undefined)) return s; s.cards = s.cards.filter(k => k !== a.id);
      if (a.id === 'ilia') s.boxes += 4; else if (a.id === 'kir') s.acts++; else if (a.id === 'ivan') s.skip = true; else if (a.id === 'bodryak') s.boxes += income(s); else if (a.id === 'vadim') grab(s, a.i, 0, s.tech.includes('sign') ? 2 : 1); return s;
    }
    const o = options(s, a.i).find(q => q.t === a.t); if (!o || o.no) return s; s.boxes -= o.cost; s.acts--;
    if (a.t === 'take') grab(s, a.i, 0, s.tech.includes('sign') ? 2 : 1); else if (a.t === 'ad') s.inf[a.i][0] += adPower(s, a.i); else s.b[a.i] = a.t; return s;
  }
  // Правило конкурента (видимое): самая спросовая соседняя точка; чем больше не хватает влияния, тем меньше хочется
  function want(s, p) {
    let best = -1, bs = -1e9; for (let i = 0; i < s.own.length; i++) { const o = s.own[i]; if (o === p || fort(s, i) || !reach(s, i, p)) continue; const lack = o < 0 ? 0 : Math.max(0, power(s, i, o) - power(s, i, p) + 1), v = demand(s, i, s.turn + 2) * 3 - lack * 2 + (o === 0 ? 1 : 0); if (v > bs) { bs = v; best = i; } } return best;
  }
  // Чем кончится ход конкурента в точке i: 'take' | 'ad' | 'lost' (дорогу перерезали)
  const outcome = (s, p, i) => s.own[i] === p || !reach(s, i, p) ? 'lost' : s.own[i] < 0 || power(s, i, p) > power(s, i, s.own[i]) ? 'take' : 'ad';
  function rivalStep(s, p, i) { const r = outcome(s, p, i), was = s.own[i]; if (r === 'take') grab(s, i, p, M(s).ai.grip); else if (r === 'ad') s.inf[i][p] += M(s).ai.ad; s.log.push({ p, i, r, was }); }
  function makePlan(s) { const q = clone(s), L = []; for (const p of rivals(s)) for (let k = 0; k < +M(s).ai.acts[s.turn - 1]; k++) { const i = want(q, p); if (i < 0) continue; L.push({ p, i }); rivalStep(q, p, i); } return L; }
  // Ход соперников по одному (для анимации) и начало следующего хода
  function rivalAct(s0, k) { const s = clone(s0); if (s.skip) s.log.push({ skip: true }); else rivalStep(s, s.plan[k].p, s.plan[k].i); return s; }
  function nextTurn(s0) {
    const s = clone(s0); s.skip = false; if (s.turn >= TURNS) { const me = score(s, 0), r = bestRival(s), d = me - r; s.plan = []; s.over = { me, rival: r, win: d > 0, stars: d <= 0 ? 0 : d >= 11 ? 3 : d >= 5 ? 2 : 1 }; return s; }
    s.turn++; s.acts = 2; s.boxes += income(s); s.pickTech = TECH_AT.includes(s.turn); s.plan = makePlan(s); return s;
  }
  function endTurn(s0) { let s = s0; const log = []; for (let k = 0; k < s0.plan.length; k++) { s = rivalAct(s, k); log.push(...s.log); if (s0.skip) break; } s = nextTurn(s); s.log = log; return s; }
  function create(lv = 1, o = {}) {
    lv = Math.max(1, Math.min(3, lv)); const m = MAPS[lv - 1], ev = EVENTS.slice(); let r = (o.seed || 1) % 2147483646 + 1; for (let i = 2; i > 0; i--) { r = r * 16807 % 2147483647; const j = r % (i + 1); [ev[i], ev[j]] = [ev[j], ev[i]]; }
    const s = { lv, turn: 1, acts: 2, boxes: m.boxes, own: m.n.map((_, i) => i === m.home ? 0 : m.dens.indexOf(i) >= 0 ? m.dens.indexOf(i) + 1 : -1), inf: m.n.map((_, i) => [i === m.home ? 1 : 0, 0, 0]), b: m.n.map(() => null), tech: [], cards: (o.friends || []).filter((f, i, a) => ['ilia', 'vadim', 'kir', 'ivan', 'bodryak'].includes(f) && a.indexOf(f) === i), ev: EVENT_AT.map((t, i) => [t, ev[i]]), plan: [], pickTech: false, skip: false, over: null, log: [] };
    s.plan = makePlan(s); return s;
  }
  return { TURNS, SEASON, TECH_AT, EVENT_AT, TECHS, EVENTS, MAPS, create, options, legal, act, endTurn, rivalAct, nextTurn, canCard, power, demand, score, bestRival, rivals, income, cost, adPower, event, nextEvent, outcome, night, fort, kind, music, reach, map: M };
})();

const TURF_UI = (() => {
  const L = TurfLogic, TAU = Math.PI * 2, memo = f => { const m = {}; return (...a) => { const k = a.join('|'); return m[k] || (m[k] = f(...a)); }; };
  // Цвета сторон: [основной, тёмный, светлый]; последний — ничья
  const SIDE = [['#4cc860', '#1f7a3c', '#b8ffb0'], ['#e8483c', '#8a1c28', '#ffb09a'], ['#b060e0', '#5c2888', '#e8c0ff'], ['#b8ac98', '#6c6258', '#efe6d2']], col = o => SIDE[o < 0 ? 3 : o];
  const FOE = ['', 'Барон Палёнка', 'Мадам Сивуха'];

  // ---------- Домики точек: 44×40, опора (22, 37) ----------
  const win = (g, x, y, w, h, n) => { g.r(x, y, w, h, n ? '#ffd860' : '#4a86b8'); g.r(x, y, w, 1, n ? '#fff4b8' : '#a8dcf4'); };
  const box = (g, x, y, w, h, m, r) => { g.r(x, y, w, h, m[1]); g.r(x + w - 4, y, 4, h, m[0]); g.r(x, y, 2, h, m[2]); g.r(x - 2, y - 3, w + 4, 4, r[1]); g.r(x - 2, y - 3, w + 4, 1, r[2]); g.r(x - 2, y, w + 4, 1, r[0]); };
  const fir = (g, x, y, k = 1) => { g.r(x - 1, y - 2, 2, 3, '#6a4428'); for (let i = 0; i < 3; i++) g.poly([[x - 5 * k + i, y - 2 - i * 4 * k], [x, y - 8 * k - i * 4 * k], [x + 5 * k - i, y - 2 - i * 4 * k]], ['#1c6040', '#2a7c4a', '#48a05c'][i]); };
  const awn = (g, x, y, w, a, b) => { for (let i = 0; i < w; i++) { const q = (i >> 2) % 2 ? a : b; g.r(x + i, y, 1, 5, q); if (i % 4 === 1 || i % 4 === 2) g.p(x + i, y + 5, q); } g.r(x, y, w, 1, '#ffffff'); };
  const BRICK = ['#8a3c30', '#b8584a', '#d8806a'], CREAM = ['#b89868', '#e0c890', '#fff0c0'], GREY = ['#5a6478', '#8490a4', '#b4c0d0'], DARK = ['#241a3c', '#3c2c5c', '#5c4888'], TEAL = ['#28686c', '#409498', '#78ccc8'], ROOF = ['#4a2430', '#8a3444', '#c8586a'], SLATE = ['#2c3448', '#48546c', '#7080a0'];
  const HOUSE = {
    home(g, n) { box(g, 7, 14, 30, 23, GREY, ['#1f7a3c', '#4cc860', '#b8ffb0']); g.r(12, 20, 20, 17, '#3a4458'); for (let i = 0; i < 5; i++) g.r(13, 21 + i * 3, 18, 2, n ? '#6878a0' : '#c8d0dc'); g.r(13, 33, 18, 4, n ? '#ffd860' : '#2a2030'); g.r(10, 4, 24, 8, '#1f5a34'); g.r(11, 5, 22, 6, '#4cc860'); g.s(15, 5, ['.w..w..w', '.w..w..w', 'www.www.', 'www.www.', 'w...w...'].map(r => r + '......'), { w: '#fff4dc' }); },
    den(g, n) { box(g, 6, 17, 32, 20, DARK, ['#5a1020', '#a82438', '#e8483c']); g.r(18, 24, 10, 13, '#0c0a10'); g.r(19, 25, 8, 12, n ? '#8a2020' : '#2a1420'); win(g, 9, 23, 6, 6, 1); win(g, 31, 23, 5, 6, 1); g.e(22, 9, 9, 6.5, '#8a5a34', '#5a3420', '#b88450'); g.r(14, 6, 17, 1, '#3a4458'); g.r(14, 12, 17, 1, '#3a4458'); g.s(18, 6, ['.www.', 'wkwkw', 'wwwww', '.w.w.'].map(r => r + '...'), { w: '#fff4dc', k: INK }); },
    den2(g, n) { box(g, 6, 17, 32, 20, DARK, ['#3c1860', '#7838b0', '#b060e0']); g.r(18, 24, 10, 13, '#0c0a10'); g.r(19, 25, 8, 12, n ? '#6a2090' : '#241438'); win(g, 9, 23, 6, 6, 1); win(g, 31, 23, 5, 6, 1); g.poly([[13, 13], [17, 4], [28, 4], [32, 13]], '#7838b0'); g.r(10, 12, 25, 2, '#4a1c78'); g.l(28, 5, 34, 1, '#ffb0e0', 2); g.r(17, 9, 12, 2, '#ffd84a'); },
    kiosk(g, n) { box(g, 12, 18, 20, 19, TEAL, SLATE); win(g, 15, 23, 14, 7, n); g.r(14, 30, 16, 2, '#fff0c0'); for (const x of [16, 20, 24]) { g.r(x, 26, 2, 4, '#e8484c'); g.p(x, 25, '#ffd860'); } awn(g, 10, 16, 24, '#e8484c', '#fff4dc'); g.r(17, 9, 10, 5, '#ffd84a'); g.r(19, 11, 6, 1, '#a05a18'); },
    hostel(g, n) { box(g, 8, 6, 28, 31, BRICK, SLATE); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) win(g, 11 + x * 6, 9 + y * 7, 4, 4, n && (x * 3 + y * 5) % 4 !== 1); g.r(19, 30, 6, 7, '#4a2430'); g.r(16, 28, 12, 2, '#e8e0d0'); g.l(12, 14, 20, 15, '#fff4dc'); g.r(14, 15, 2, 2, '#5fb0e8'); g.r(17, 15, 2, 2, '#ff9ac0'); },
    market(g, n) { g.poly([[2, 16], [22, 3], [42, 16]], '#c8586a'); g.poly([[8, 15], [22, 6], [36, 15]], '#e88a7a'); box(g, 5, 16, 34, 21, CREAM, ROOF); g.e(22, 11, 3, 3, '#fff4dc'); g.r(22, 9, 1, 3, INK); for (const [x, a] of [[4, '#4c9cd8'], [17, '#e8a030'], [30, '#5cb85c']]) { awn(g, x, 20, 11, a, '#fff4dc'); g.r(x + 1, 29, 9, 6, '#8a5a34'); for (let i = 0; i < 4; i++) g.r(x + 1 + i * 2, 28, 2, 2, ['#e8484c', '#ffb030', '#7ccc50', '#e8484c'][i]); } if (n) for (const x of [9, 22, 35]) g.r(x, 26, 2, 2, '#fff0a0'); },
    bar(g, n) { box(g, 7, 13, 28, 24, ['#6a4028', '#94603c', '#c08850'], ['#3a2030', '#6a3444', '#a85a5c']); g.r(10, 19, 9, 10, '#4a2818'); win(g, 11, 20, 7, 8, 1); g.r(23, 22, 8, 15, '#3a1c18'); g.r(24, 23, 6, 13, '#7a3828'); g.p(28, 30, '#ffd84a'); g.r(12, 2, 10, 10, '#f0b030'); g.r(12, 1, 10, 3, '#ffffff'); g.r(13, 5, 2, 6, '#ffe080'); g.l(23, 5, 25, 7, '#e8f0f8', 2); g.l(25, 7, 23, 10, '#e8f0f8', 2); },
    resort(g, n) { g.poly([[2, 36], [12, 14], [22, 36]], '#8fa8c8'); g.poly([[8, 22], [12, 14], [16, 22], [12, 20]], '#ffffff'); g.poly([[13, 37], [26, 10], [39, 37]], '#6a3c28'); g.poly([[17, 37], [26, 17], [35, 37]], '#c88c50'); g.l(26, 9, 12, 37, '#c8586a', 2); g.l(26, 9, 40, 37, '#8a3444', 2); g.r(23, 30, 6, 7, '#4a2818'); win(g, 23, 22, 6, 5, n); fir(g, 6, 37); fir(g, 39, 38, .8); },
    station(g, n) { box(g, 3, 20, 38, 17, CREAM, TEAL); box(g, 16, 8, 12, 29, CREAM, TEAL); g.poly([[14, 6], [22, 0], [30, 6]], '#409498'); g.e(22, 12, 4, 4, '#fff4dc'); g.r(22, 9, 1, 4, INK); g.r(22, 12, 3, 1, INK); for (const x of [6, 11, 30, 35]) win(g, x, 24, 3, 6, n); g.r(19, 27, 6, 10, '#28686c'); g.r(3, 35, 38, 2, '#6c6258'); },
    club(g, n) { box(g, 4, 12, 36, 25, DARK, ['#6a1878', '#c838b0', '#ff90e8']); g.r(17, 24, 10, 13, '#0c0a10'); g.r(18, 25, 8, 12, n ? '#ff70d8' : '#6a2878'); for (const x of [7, 30]) { g.r(x, 17, 7, 16, '#1a1430'); g.e(x + 3, 21, 2.6, 2.6, n ? '#60e8ff' : '#5c78a8'); g.e(x + 3, 28, 2.6, 2.6, n ? '#ffe060' : '#5c78a8'); } g.r(20, 1, 2, 8, '#60e8ff'); g.r(20, 1, 8, 2, '#60e8ff'); g.r(26, 1, 2, 7, '#60e8ff'); g.r(17, 7, 4, 3, '#60e8ff'); g.r(23, 6, 4, 3, '#60e8ff'); },
  };
  const house = memo((k, n) => spr(44, 40, g => HOUSE[k](g, +n)));
  // Пристройки: цех с трубой и колонка с музыкой, 18×22, опора (9, 20)
  const annex = memo((k, n) => spr(20, 24, g => { if (k === 'shop') { g.r(12, 3, 4, 10, '#8a4a3c'); g.r(12, 3, 4, 2, '#d8d0c0'); g.r(2, 12, 15, 10, '#8490a4'); g.r(13, 12, 4, 10, '#5a6478'); g.poly([[2, 12], [2, 8], [7, 12], [7, 8], [12, 12]], '#c8586a'); g.e(7, 17, 3.4, 3.6, '#d88840', '#8a4c20', '#ffc880'); } else { g.r(3, 6, 13, 16, '#4a2c78'); g.r(4, 7, 11, 1, '#8a5cc8'); g.e(9, 17, 4, 4, '#1a1430'); g.e(9, 17, 2, 2, +n ? '#ff70d8' : '#a878d8'); g.e(9, 10, 2, 2, +n ? '#60e8ff' : '#7888b8'); } }));
  // Подставка точки: плашка настольной игры в цвете хозяина
  const plate = memo((o, hot) => spr(54, 24, g => { const [a, d, l] = SIDE[o]; g.e(26.5, 13, 25, 9.5, d); g.e(26.5, 10.5, 25, 9.5, a); g.e(26.5, 10.5, 21, 7.4, hot ? '#fff0a0' : l); g.e(26.5, 10.8, 19.5, 6.4, a); }));
  const bottle = memo(o => spr(8, 13, g => { const [a, d, l] = SIDE[o]; g.r(3, 1, 2, 3, o === 3 ? '#d8c8a0' : '#ffd84a'); g.r(2, 4, 4, 1, a); g.r(1, 5, 6, 7, a); g.r(5, 5, 2, 7, d); g.r(1, 5, 1, 6, l); g.r(2, 7, 4, 3, '#fff4dc'); }));
  const barrel = memo((p, f) => spr(20, 20, g => { const m = SIDE[p]; g.e(9.5, 9.5, 8.5, 8.5, '#5a3420'); g.e(9.5, 9.5, 7, 7, '#a06a3c', '#7a4a28', '#c89058'); g.e(9.5, 9.5, 4, 4, m[0]); const a = f * .785; g.l(9.5 - Math.cos(a) * 6, 9.5 - Math.sin(a) * 6, 9.5 + Math.cos(a) * 6, 9.5 + Math.sin(a) * 6, m[1]); g.r(8, 8, 3, 3, '#fff4dc'); }));
  // Соперники: барон в цилиндре и мадам в шляпе с пером, 24×24
  const mug = memo(p => spr(24, 24, g => { if (+p === 1) { g.r(7, 1, 10, 8, '#2a2038'); g.r(7, 6, 10, 2, '#e8483c'); g.r(4, 9, 16, 2, '#2a2038'); g.r(6, 11, 12, 9, '#e8b088'); g.r(15, 11, 3, 9, '#b87858'); g.r(8, 13, 3, 2, INK); g.r(14, 13, 3, 2, INK); g.r(10, 14, 5, 4, '#e07058'); g.l(5, 19, 11, 17, '#3a2430', 2); g.l(13, 17, 19, 19, '#3a2430', 2); g.r(5, 21, 14, 2, '#8a1c28'); } else { g.e(11, 13, 7, 8, '#f0c0a0', '#c88868'); g.e(11, 7, 10, 3, '#7838b0', '#4a1c78'); g.e(11, 5, 6, 4, '#9850d0', '#7838b0'); g.l(16, 4, 21, 1, '#ffb0e0', 2); g.r(7, 12, 3, 2, INK); g.r(13, 12, 3, 2, INK); g.r(6, 11, 4, 1, '#7838b0'); g.r(13, 11, 4, 1, '#7838b0'); g.r(9, 17, 5, 2, '#d0386a'); g.r(4, 15, 2, 3, '#ffd84a'); g.r(17, 15, 2, 3, '#ffd84a'); } }));

  // ---------- Значки 22×22 ----------
  const ICON = {
    take: g => { g.r(4, 2, 2, 18, '#8a5a34'); g.poly([[6, 2], [19, 4], [19, 11], [6, 12]], '#4cc860'); g.r(6, 9, 13, 2, '#1f7a3c'); g.r(12, 4, 2, 2, '#ffd84a'); g.r(11, 6, 4, 4, '#fff4dc'); g.r(1, 19, 8, 2, '#6a4428'); },
    ad: g => { g.poly([[3, 8], [8, 8], [17, 2], [17, 18], [8, 13], [3, 13]], '#ffb030'); g.poly([[8, 11], [17, 11], [17, 18], [8, 13]], '#c86a18'); g.r(17, 2, 2, 17, '#fff0c0'); g.r(5, 13, 4, 6, '#a04820'); g.r(20, 5, 1, 2, '#e8483c'); g.r(20, 10, 1, 2, '#e8483c'); g.r(20, 15, 1, 2, '#e8483c'); },
    shop: g => { g.r(14, 2, 4, 9, '#a85a4c'); g.r(13, 1, 6, 2, '#e8e0d0'); g.r(2, 11, 18, 9, '#8490a4'); g.r(16, 11, 4, 9, '#5a6478'); g.poly([[2, 11], [2, 6], [8, 11], [8, 6], [14, 11]], '#c8586a'); g.e(8, 15.5, 4, 4, '#d88840', '#8a4c20', '#ffc880'); g.r(15, 14, 3, 6, '#3a2430'); },
    bar: g => { g.e(6, 16, 4, 3.4, '#e0389c', '#a01868', '#ff90d0'); g.e(15, 14, 4, 3.4, '#e0389c', '#a01868', '#ff90d0'); g.r(8, 4, 2, 12, '#e0389c'); g.r(17, 2, 2, 12, '#e0389c'); g.poly([[8, 4], [19, 1], [19, 5], [8, 8]], '#ff70c4'); },
    label: g => { g.r(3, 3, 16, 16, '#fff4dc'); g.r(3, 3, 16, 3, '#4cc860'); g.r(3, 16, 16, 3, '#4cc860'); g.e(11, 11, 4, 3.6, '#a88060', '#7a5840'); g.r(8, 10, 2, 2, INK); g.r(12, 10, 2, 2, INK); g.r(5, 14, 12, 1, '#c8b898'); },
    fridge: g => { g.r(4, 1, 14, 19, '#d8ecf8'); g.r(15, 1, 3, 19, '#98b8d0'); g.r(4, 8, 14, 1, '#6888a0'); g.r(13, 4, 1, 3, '#405870'); g.r(13, 10, 1, 5, '#405870'); g.l(6, 13, 10, 17, '#58b8f0'); g.l(10, 13, 6, 17, '#58b8f0'); g.r(8, 12, 1, 7, '#58b8f0'); },
    jingle: g => { g.poly([[5, 15], [7, 6], [11, 3], [15, 6], [17, 15]], '#ffd84a'); g.poly([[12, 4], [15, 6], [17, 15], [13, 15]], '#d89820'); g.r(3, 15, 16, 2, '#ffe890'); g.e(11, 18.5, 2, 2, '#c87818'); g.r(1, 5, 2, 4, '#ff70c4'); g.r(19, 5, 2, 4, '#ff70c4'); },
    goat: g => { g.l(7, 6, 3, 2, '#a08050', 2); g.l(3, 2, 1, 6, '#a08050', 2); g.l(14, 6, 18, 2, '#c8a468', 2); g.l(18, 2, 20, 6, '#c8a468', 2); g.e(10.5, 11, 6, 7, '#f0ead8', '#c0b498'); g.r(6, 9, 3, 3, '#ffd84a'); g.r(12, 9, 3, 3, '#ffd84a'); g.r(7, 10, 1, 2, INK); g.r(13, 10, 1, 2, INK); g.r(8, 14, 5, 3, '#e8a8a0'); g.r(9, 18, 3, 3, '#c0b498'); },
    sign: g => { g.r(2, 3, 18, 12, '#3c2c5c'); g.r(3, 4, 16, 10, '#241a3c'); g.r(5, 6, 3, 6, '#ff70d8'); g.r(10, 6, 3, 6, '#60e8ff'); g.r(15, 6, 2, 6, '#ffe060'); g.r(5, 15, 2, 6, '#8490a4'); g.r(15, 15, 2, 6, '#8490a4'); },
    fest: g => { g.e(7, 7, 5, 6, '#e8483c', '#a82438', '#ffb09a'); g.e(14, 9, 5, 6, '#4c9cd8', '#28609c', '#a8dcf4'); g.l(7, 13, 10, 20, '#fff4dc'); g.l(14, 15, 11, 20, '#fff4dc'); },
    rain: g => { g.e(7, 8, 6, 5, '#a8b8d0', '#7888a8'); g.e(14, 7, 6, 5.4, '#c8d4e8', '#8898b8'); g.r(3, 9, 16, 3, '#8898b8'); for (const [x, y] of [[5, 14], [10, 16], [15, 14]]) g.l(x + 1, y, x - 1, y + 4, '#58b8f0', 2); },
    audit: g => { g.r(3, 4, 15, 15, '#a0683a'); g.r(5, 6, 11, 12, '#fffaf0'); g.r(8, 2, 5, 4, '#c8ccdc'); for (let i = 0; i < 3; i++) g.r(6, 8 + i * 3, 7 - i, 1, '#8890a8'); g.e(14, 15, 4.4, 4.4, '#e8483c'); g.l(12, 13, 16, 17, '#ffffff'); g.l(16, 13, 12, 17, '#ffffff'); },
    crate: g => { g.r(2, 6, 18, 13, '#b87c44'); g.r(2, 6, 18, 2, '#e0a868'); g.r(2, 12, 18, 1, '#7a4a28'); g.r(2, 18, 18, 1, '#7a4a28'); g.r(5, 6, 2, 13, '#8a5a34'); g.r(15, 6, 2, 13, '#8a5a34'); for (const x of [5, 10, 15]) { g.r(x, 2, 2, 4, '#4cc860'); g.r(x, 1, 2, 1, '#ffd84a'); } },
    hand: g => { g.r(5, 9, 12, 9, '#e8b088'); g.r(14, 9, 3, 9, '#b87858'); for (let i = 0; i < 4; i++) g.r(5 + i * 3, 3 + (i % 3 ? 0 : 2), 2, 8, '#f0c0a0'); g.l(4, 13, 2, 10, '#e8b088', 2); g.r(6, 18, 10, 3, '#8a1c28'); },
    moon: g => { g.e(11, 11, 8, 8, '#ffe890'); g.e(15, 8, 7, 7, '#1c2048'); },
    sun: g => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.l(11, 11, 11 + Math.cos(a) * 10, 11 + Math.sin(a) * 10, '#ffb030', 2); } g.e(11, 11, 6, 6, '#ffd84a', '#ffb030', '#fff4b8'); },
  };
  const icon = memo(n => spr(22, 22, g => ICON[n](g))), ic = (n, x, y, w = 22, a = 1) => { if (a < 1) c.globalAlpha = a; c.drawImage(icon(n), x, y, w, w); if (a < 1) c.globalAlpha = 1; };
  // Лица друзей на картах: детальные листы кадрируются один в один
  const FACES = {}, FACE = { ivan: [() => IVAN_PNG, 66, 31, 56], kir: [() => KIR_PNG, 79, 43, 46], vadim: [() => VADIM_PNG, 73, 42, 46] };
  function loadFaces(ids) { for (const id of ids) if (FACE[id] && !FACES[id]) { try { const im = new Image(); im.src = FACE[id][0](); FACES[id] = im; } catch (e) { FACES[id] = {}; } } }
  function face(id, x, y, w) { const f = FACE[id], im = FACES[id]; if (f) { if (im && im.complete && im.width) c.drawImage(im, f[1], f[2], f[3], f[3], x, y, w, w); } else if (id === 'ilia') { const q = friendSheet('ilia'); if (q) c.drawImage(q, 62, 26, 72, 72, x, y, w, w); } else if (id === 'bodryak') c.drawImage(Bodryak.man(0), 11, 1, 24, 24, x, y, w, w); }

  // ---------- Карта города: рисуется один раз на уровень, отдельно день и ночь ----------
  const RIVER = [[[196, 24], [186, 60], [204, 96], [178, 128], [214, 158], [244, 184], [238, 234]], [[4, 168], [60, 176], [96, 158], [160, 146], [214, 132], [262, 148], [300, 166], [372, 160], [446, 196]], [[4, 96], [52, 92], [112, 82], [160, 66], [186, 24]]];
  const GROUND = [['#a8c878', '#98b868'], ['#d8c898', '#c8b888'], ['#b8c8a0', '#a8b890'], ['#d0bca8', '#c0ac98']];
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const X0 = 4, Y0 = 24, X1 = 446, Y1 = 234;
  const board = memo((lv, nt) => {
    const m = L.MAPS[lv - 1], g = new Px(VW, VH), P = m.n.map(q => [q[2], q[3]]), R = RIVER[lv - 1], n = +nt, lights = [];
    const rd = (x, y) => { let d = 99; for (let i = 0; i + 1 < R.length; i++) d = Math.min(d, segD(x, y, R[i], R[i + 1])); return d; }, ed = (x, y) => Math.min(...[...m.e, ...m.r].map(([a, b]) => segD(x, y, P[a], P[b])));
    // Стол из досок и рамка поля
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const b = Math.floor(y / 18), k = rnd(b * 7 + Math.floor((x + b * 61) / 23) * .13); g.p(x, y, y % 18 === 0 ? '#3a2018' : (y + Math.floor(Math.sin(x * .05 + b) * 2)) % 6 === 0 ? '#5e3826' : k > .5 ? '#6e4430' : '#68402c'); }
    g.r(X0 - 3, Y0 - 3, X1 - X0 + 6, Y1 - Y0 + 6, '#2a1612'); g.r(X0 - 2, Y0 - 2, X1 - X0 + 4, Y1 - Y0 + 4, '#c89858'); g.r(X0 - 1, Y0 - 1, X1 - X0 + 2, Y1 - Y0 + 2, '#7a4a28');
    // Районы: каждый кусок земли тянется к своей точке
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      const wx = x + Math.sin(y * .11) * 7, wy = y + Math.sin(x * .09) * 6; let b = 0, bd = 1e9, b2 = 1e9; P.forEach((p, i) => { const d = Math.hypot(wx - p[0], (wy - p[1]) * 1.15); if (d < bd) { b2 = bd; bd = d; b = i; } else if (d < b2) b2 = d; });
      const q = GROUND[(b * 3 + lv) % 4], r = rd(x, y); let cl = b2 - bd < 1.6 && (x + y) % 4 < 2 ? '#fff4d0' : (x >> 3) + (y >> 3) & 1 ? q[0] : q[1]; if (rnd(x * 3.1 + y * 17.7) > .985) cl = '#e8e4a8';
      if (r < 15) cl = '#e8d8a0'; if (r < 13) cl = '#c8a870'; if (r < 12) cl = r < 4 ? '#3c88c8' : r < 9 ? '#4898d4' : '#70b8e8'; if (r < 11 && (x * 2 + y * 5) % 37 === 0) cl = '#a8e0f8'; g.p(x, y, cl);
    }
    // Домики и деревья фоном: приглушённые, чтобы точки читались
    const free = (x, y, k) => rd(x, y) > 15 + k && ed(x, y) > 7 + k && P.every(p => Math.hypot(x - p[0], (y + 10 - p[1]) * 1.2) > 30 + k) && x > X0 + 7 && x < X1 - 7 && y > Y0 + 9 && y < Y1 - 22;
    for (let j = 0; j < 14; j++) for (let i = 0; i < 26; i++) {
      const s = i * 13.7 + j * 71.3 + lv * 9, x = Math.round(X0 + 8 + i * 17 + rnd(s) * 6), y = Math.round(Y0 + 10 + j * 14 + rnd(s + 1) * 4), k = rnd(s + 2); if (!free(x, y, 4)) { if (free(x, y, -1) && k > .4) tree(x, y); continue; }
      if (k < .56) { const w = 9 + Math.floor(rnd(s + 3) * 4), c3 = [['#b87868', '#985848'], ['#8898a8', '#687888'], ['#c89c68', '#a07848'], ['#88a088', '#688068']][Math.floor(rnd(s + 4) * 4)]; g.r(x - 4, y + 5, w + 2, 2, '#7c8a5c'); g.r(x - 5, y, w, 6, '#efe4c8'); g.r(x - 6, y - 4, w + 2, 5, c3[0]); g.r(x - 6, y - 1, w + 2, 2, c3[1]); g.r(x - 6, y - 4, w + 2, 1, '#e8d0b0'); for (let q = 0; q < 2; q++) { g.r(x - 3 + q * 4, y + 2, 2, 2, '#6c88a0'); if (rnd(s + 5 + q) > .4) lights.push([x - 3 + q * 4, y + 2]); } }
      else if (k < .9) { tree(x - 3, y); if (k > .7) tree(x + 4, y + 3); }
    }
    function tree(x, y) { g.r(x - 2, y + 4, 6, 1, '#7c9a58'); g.r(x, y + 2, 1, 3, '#7a5030'); g.e(x, y - 1, 3.4, 3.6, '#4c9050', '#34703c', '#7cb868'); }
    // Рельсы, дороги, мосты
    const along = (a, b, f) => { const n2 = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= n2; d++) f(a[0] + (b[0] - a[0]) * d / n2, a[1] + (b[1] - a[1]) * d / n2, d, (b[0] - a[0]) / n2, (b[1] - a[1]) / n2); };
    for (const [a, b] of m.r) { along(P[a], P[b], (x, y) => g.r(Math.round(x) - 3, Math.round(y) - 3, 7, 7, '#a89880')); along(P[a], P[b], (x, y, d, u, v) => { if (d % 5 === 0) g.l(x - v * 4, y + u * 4, x + v * 4, y - u * 4, '#6a4428', 2); }); along(P[a], P[b], (x, y, d, u, v) => { g.p(x - v * 2, y + u * 2, '#3c4458'); g.p(x + v * 2, y - u * 2, '#3c4458'); }); }
    for (const [a, b] of m.e) along(P[a], P[b], (x, y) => { x = Math.round(x); y = Math.round(y); const w = rd(x, y) < 14; g.r(x - 4, y - 4, 9, 9, w ? '#6a4428' : '#8a8478'); });
    for (const [a, b] of m.e) along(P[a], P[b], (x, y, d) => { x = Math.round(x); y = Math.round(y); const w = rd(x, y) < 14; g.r(x - 3, y - 3, 7, 7, w ? (d % 4 < 1 ? '#8a5a34' : '#c08850') : '#c8c0b0'); });
    for (const [a, b] of m.e) along(P[a], P[b], (x, y, d) => { if (d % 8 < 4 && rd(x, y) >= 14) g.p(x, y, '#ffffff'); });
    for (const p of P) g.e(p[0], p[1] + 1, 27, 11, '#d8d0c0', '#c8c0b0');
    if (!n) return g.canvas();
    const road = new Set(); for (const [a, b] of [...m.e, ...m.r]) along(P[a], P[b], (x, y) => { for (let v = -3; v < 4; v++) for (let u = -3; u < 4; u++) road.add((Math.round(y) + v) * VW + Math.round(x) + u); });
    const D = g.d; for (let i = 0; i < D.length; i++) { const h = hex(D[i]), y = Math.floor(i / VW), x = i % VW, inb = x >= X0 && x < X1 && y >= Y0 && y < Y1, f = !inb ? [.6, .56, .7] : road.has(i) ? [.6, .62, .84] : [.36, .42, .68]; D[i] = '#' + h.map((v, k) => Math.round(Math.min(255, v * f[k] + (inb && k === 2 ? 14 : 0))).toString(16).padStart(2, '0')).join(''); }
    for (const [x, y] of lights) { g.r(x, y, 2, 2, '#ffd860'); g.p(x, y + 3, '#a08850'); }
    for (const [a, b] of m.e) along(P[a], P[b], (x, y, d) => { if (d % 34 === 17) { g.e(x, y, 4, 3, '#a09870'); g.p(x, y, '#fff4b0'); } });
    return g.canvas();
  });

  // ---------- Состояние экрана ----------
  let G, U, fx;
  const M = () => L.map(G), pos = i => [M().n[i][2], M().n[i][3]], N = () => M().n.length, skin = i => L.kind(G, i) === 'den' && M().dens.indexOf(i) === 1 ? 'den2' : L.kind(G, i);
  const NAME = { home: 'Гараж', den: 'Подвал', kiosk: 'Ларёк', hostel: 'Общага', market: 'Рынок', bar: 'Бар', resort: 'Турбаза', station: 'Вокзал', club: 'Клуб' };
  const TRAIT = { home: 'Свой дом: его не отнять', den: 'Логово: его не занять', kiosk: 'Занять стоит 1 ящик', hostel: 'Реклама тут на 1 сильнее', market: 'Даёт 1 ящик каждый ход', bar: 'Музыка: соседям +1 влияние', resort: 'С 9 хода туристы: спрос 3', station: 'Рельсы ведут далеко', club: 'Ночью +1 влияние хозяину' };
  const TECH = { label: ['Новая этикетка', 'Занимать точки на 1 ящик дешевле'], fridge: ['Холодильник', 'Каждый цех даёт ещё 1 ящик'], jingle: ['Джингл', 'Реклама на 1 сильнее'], goat: ['Козёл-курьер', 'Занимай точки через одну'], sign: ['Вывеска', 'Новая точка сразу с влиянием 2'] };
  const EV = { fest: ['Праздник', 'Праздник: реклама на 1 сильнее'], rain: ['Дождь', 'Дождь: занять точку на 1 ящик дороже'], audit: ['Ревизия', 'Ревизия: цеха в этот ход стоят'] };
  const CARD = { ilia: ['Илюша', 'Сразу 4 ящика'], vadim: ['Дядя Вадим', 'Точка рядом твоя, за обеды'], kir: ['Кирюшка', 'Ещё одно действие в этот ход'], ivan: ['Иван-Не-Иван', 'Соперник пропустит ход'], bodryak: ['Эдуард Бодряк', 'Доход этого хода ещё раз'] };
  const spark = (x, y, cl, n = 14) => { for (let i = 0; i < n && fx.length < 160; i++) { const a = rnd(fx.length + U.t * .7 + i) * TAU, v = .6 + rnd(i * 3 + U.t) * 1.8; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2, g: .08, t: 0, n: 26 + i % 9, cl: Array.isArray(cl) ? cl[i % cl.length] : cl }); } };
  const pop = (s, x, y, cl = '#fff4dc', n = 60) => fx.push({ s, x, y, vx: 0, vy: -.45, g: 0, t: 0, n, cl });
  const forecast = s => { const o = []; if (s.skip) return s.plan.map(p => ({ ...p, r: 'skip' })); let q = s; for (let k = 0; k < s.plan.length; k++) { q = L.rivalAct(q, k); o.push(...q.log); } return o; };
  function sync() { U.fc = forecast(G); U.opts = L.options(G, U.sel); peek(); }
  // Предпросмотр: состояние после выбранного пункта
  function peek() { U.pv = null; let a = null; if (U.mode === 'menu') { a = U.opts[U.m]; if (a && a.no) a = null; } else if (U.mode === 'aim' && L.canCard(G, 'vadim', U.sel)) a = { t: 'card', id: 'vadim', i: U.sel }; else if (U.mode === 'cards' && G.cards[U.k] !== 'vadim') a = { t: 'card', id: G.cards[U.k] }; if (a) { U.pv = L.act(G, a); U.pfc = forecast(U.pv); } }
  const mode = m => { U.mode = m; U.mt = 0; peek(); }, sfx = n => Sound.sfx[n] && Sound.sfx[n]();
  function select(i) { if (i === U.sel || i < 0) return; U.sel = i; U.opts = L.options(G, i); U.m = 0; peek(); sfx('menu'); }
  // Шаг курсора: сначала дороги из точки, потом любая точка в ту сторону
  function hop(dx, dy) { const [x, y] = pos(U.sel), len = Math.hypot(dx, dy); let b = -1, bs = 1e9; for (let i = 0; i < N(); i++) { if (i === U.sel) continue; const [u, v] = pos(i), d = Math.hypot(u - x, v - y), k = ((u - x) * dx + (v - y) * dy) / d / len, link = M().adj[U.sel].includes(i); if (k < (link ? .45 : .72)) continue; const s = d * (1 + (1 - k) * 2.4) + (link ? 0 : 130); if (s < bs) { bs = s; b = i; } } if (b >= 0) select(b); else sfx('tick'); }
  const say1 = (s, bad = 1) => { U.msg = { s, n: 110 }; if (bad) sfx('bad'); };
  function open() { U.opts = L.options(G, U.sel); if (!U.opts.length) return say1(G.own[U.sel] === 0 ? 'Здесь всё построено' : L.fort(G, U.sel) ? 'Логово: его не занять' : 'Далеко: сначала займи соседнюю'); U.m = Math.max(0, U.opts.findIndex(o => !o.no)); mode('menu'); sfx('pick'); }
  const WHY = { acts: 'Действия кончились', boxes: 'Не хватает ящиков', power: 'Влияния мало: подними рекламой' };
  function doIt() { const o = U.opts[U.m]; if (!o) return; if (o.no) return say1(WHY[o.no]); send({ t: o.t, i: o.i }); }
  // Отправить козла с заказом
  function send(a) {
    const i = a.i, A = M().adj; let path = null; if (i !== undefined) { const src = A[i].filter(j => G.own[j] === 0); if (src.length) path = [src.sort((p, q) => dist(p, i) - dist(q, i))[0], i]; else for (const j of A[i]) { const k = A[j].find(q => G.own[q] === 0 && q !== i); if (k !== undefined) { path = [k, j, i]; break; } } }
    U.job = { a, path: path || (i === undefined ? null : [i, i]), d: 0, len: 0 }; if (U.job.path) for (let k = 0; k + 1 < U.job.path.length; k++) U.job.len += dist(U.job.path[k], U.job.path[k + 1]); mode('run'); sfx('dash');
  }
  const dist = (a, b) => Math.hypot(pos(a)[0] - pos(b)[0], pos(a)[1] - pos(b)[1]);
  function arrive() {
    const { a } = U.job, was = G; G = L.act(G, a); U.job = null; U.acted = 1;
    if (a.i !== undefined) { const [x, y] = pos(a.i); U.goat = a.i; if (a.t === 'take' || a.t === 'card') { spark(x, y - 16, ['#4cc860', '#b8ffb0', '#ffd84a'], 24); U.pop[a.i] = 24; pop('+' + L.demand(G, a.i), x, y - 44, '#b8ffb0'); sfx('power'); if (was.own[a.i] > 0) { sfx('cheer'); U.shake = 8; } } else if (a.t === 'ad') { pop('+' + (G.inf[a.i][0] - was.inf[a.i][0]), x + 16, y - 44, '#ffe060'); spark(x, y - 24, ['#ffb030', '#fff0c0'], 10); U.pop[a.i] = 14; sfx('strum'); } else { spark(x - 14, y - 6, ['#d8d0c0', '#a89880', '#ffd84a'], 16); U.pop[a.i] = 20; sfx(a.t === 'shop' ? 'clank' : 'solo'); } }
    mode('map'); sync();
  }
  function useCard(i) {
    const id = G.cards[U.k]; if (!id) return; if (id === 'vadim' && i === undefined) { if (!L.canCard(G, 'vadim')) return say1('Рядом нет чужих точек'); U.sel = G.own.map((o, k) => k).filter(k => L.canCard(G, 'vadim', k)).sort((a, b) => L.demand(G, b, 12) + (G.own[b] > 0 ? 3 : 0) - L.demand(G, a, 12) - (G.own[a] > 0 ? 3 : 0))[0]; return mode('aim'); }
    U.cardFx = { id, n: 70 }; sfx('charm'); if (i !== undefined) return send({ t: 'card', id, i }); const b = G.boxes; G = L.act(G, { t: 'card', id }); if (G.boxes > b) pop('+' + (G.boxes - b), 34, 226, '#ffd84a'); U.k = 0; mode('map'); sync();
  }
  function finish() { const can = L.legal(G).length; if (G.acts > 0 && can && !U.sure) { U.sure = 150; U.msg = { s: 'Ещё есть действия. {c} ещё раз: закончить', n: 150 }; return sfx('tick'); } U.sure = 0; U.ri = 0; U.rt = 0; U.msg = null; mode('rival'); sfx('door'); }
  function newTurn() {
    const b = G.boxes; G = L.nextTurn(G); U.mt = 0; if (G.over) { mode('fin'); sfx('flip'); U.fc = []; return; }
    U.acted = 0; pop('+' + (G.boxes - b), 34, 226, '#ffd84a', 80); const e = L.event(G); U.ban = e ? { ic: e, s: EV[e][1], n: 120 } : G.turn === L.TURNS ? { ic: 'moon', s: 'Последний ход!', n: 120 } : G.turn === L.SEASON ? { ic: 'sun', s: 'Сезон! Турбаза: спрос 3', n: 120 } : { ic: L.night(G) ? 'moon' : 'sun', s: 'Ход ' + G.turn, n: 60, small: 1 }; sfx(e === 'fest' ? 'cheer' : e === 'rain' ? 'rumble' : e === 'audit' ? 'boo' : 'tick');
    U.te = 0; mode(G.pickTech ? 'tech' : 'map'); sync();
  }
  const techList = () => L.TECHS.filter(t => !G.tech.includes(t));

  // Ход соперника: бочка катится по стрелке
  function rivalFrame() {
    U.rt++; if (G.skip) { if (U.rt === 1) { G.plan.forEach(p => { const [x, y] = pos(M().dens[p.p - 1]); pop('?', x, y - 46, '#ffd84a', 80); }); sfx('hic'); } if (U.rt > 50) newTurn(); return; }
    if (U.ri >= G.plan.length) return newTurn(); const pl = G.plan[U.ri]; if (U.rt === 1) { U.roll = L.outcome(G, pl.p, pl.i) === 'lost' ? null : [near1(pl.p, pl.i), pl.i]; if (!U.roll) { const [x, y] = pos(pl.i); pop('Дорога закрыта!', x, y - 40, '#b8ffb0', 70); sfx('boo'); } }
    if (U.rt === 26) { const was = G.own[pl.i], r = L.outcome(G, pl.p, pl.i), b = G.inf[pl.i][pl.p]; G = L.rivalAct(G, U.ri); const [x, y] = pos(pl.i), cl = SIDE[pl.p]; if (r === 'take') { spark(x, y - 16, cl, 20); U.pop[pl.i] = 24; sfx('stomp'); if (was === 0) { U.shake = 10; sfx('bad'); pop('-' + L.demand(G, pl.i), x, y - 44, '#ff9a8a'); } } else if (r === 'ad') { pop('+' + (G.inf[pl.i][pl.p] - b), x - 16, y - 44, cl[2]); spark(x, y - 20, cl, 8); U.pop[pl.i] = 12; sfx('tape'); } U.fc = forecast({ ...G, plan: G.plan.slice(U.ri + 1) }); }
    if (U.rt > 48) { U.rt = 0; U.ri++; U.roll = null; }
  }
  const near1 = (p, i) => M().adj[i].filter(j => G.own[j] === p).sort((a, b) => dist(a, i) - dist(b, i))[0];
  function result() { const o = G.over, own = o.me; return { stars: o.stars, reward: o.win ? { rub: 40 + G.lv * 20 + own * 4, lit: 4 + o.stars * 2 } : { rub: 10 + own * 2 }, turf: { me: o.me, rival: o.rival }, note: o.win ? 'Район твой!' : o.me === o.rival ? 'Ничья: нужен перевес' : 'Соперник взял больше' }; }

  function step(self) {
    U.t++; U.mt++; const nk = L.night(G) ? 1 : 0; U.nk = near(U.nk, nk, .03); if (U.msg && --U.msg.n <= 0) U.msg = null; if (U.sure) U.sure--; if (U.ban && --U.ban.n <= 0) U.ban = null; if (U.cardFx && --U.cardFx.n <= 0) U.cardFx = null; U.shake = Math.max(0, U.shake - 1); for (let i = 0; i < U.pop.length; i++) if (U.pop[i]) U.pop[i]--;
    for (const f of fx) { f.t++; f.x += f.vx; f.y += f.vy; f.vy += f.g; } fx = fx.filter(f => f.t < f.n);
    // Стик и стрелки: шаг по нажатию, при удержании повтор
    const dx = (held.r || hit.r ? 1 : 0) - (held.l || hit.l ? 1 : 0), dy = (held.d || hit.d ? 1 : 0) - (held.u || hit.u ? 1 : 0), fresh = hit.l || hit.r || hit.u || hit.d; let mv = 0; if (!dx && !dy) U.rep = 0; else if (fresh && U.rep <= 14) { mv = 1; U.rep = 24; } else if (--U.rep <= 0) { mv = 1; U.rep = 11; }
    const ok = hit.a || hit.ok, back = hit.b, md = U.mode;
    if (md === 'map') { if (mv) hop(dx, dy); if (ok) open(); else if (hit.c) finish(); else if (back && G.cards.length) { U.k = 0; mode('cards'); sfx('pick'); } }
    else if (md === 'menu') { const n = U.opts.length; if (mv && (dx || dy)) { U.m = (U.m + (dx || dy) + n) % n; peek(); sfx('menu'); } if (ok) doIt(); else if (back) { mode('map'); sfx('tick'); } else if (hit.c) { mode('map'); finish(); } }
    else if (md === 'cards') { const n = G.cards.length; if (mv && dx < 0) mode('map'); else if (mv && dy) { U.k = (U.k + dy + n) % n; peek(); sfx('menu'); } if (U.mode === 'cards') { if (ok) useCard(); else if (back) mode('map'); } }
    else if (md === 'aim') { if (mv) hop(dx, dy); if (ok) { if (L.canCard(G, 'vadim', U.sel)) { U.k = G.cards.indexOf('vadim'); useCard(U.sel); } else say1('Нужна чужая точка рядом с твоей'); } else if (back) mode('map'); }
    else if (md === 'tech') { const T = techList(); if (mv && dx) { U.te = (U.te + dx + T.length) % T.length; sfx('menu'); } if (ok && U.mt > 14) learn(); }
    else if (md === 'run') { const j = U.job; if (!j.path) arrive(); else { j.d += (ok ? 30 : 0) + 2.8; if (j.d >= Math.max(j.len, 26)) arrive(); } }
    else if (md === 'rival') rivalFrame();
    else if (md === 'fin') { if (U.mt % 6 === 0 && U.mt < 60) sfx('tick'); if (U.mt === 64) sfx(G.over.win ? 'power' : 'boo'); if (U.mt > 130 || (U.mt > 70 && ok)) { U.out = 1; self.over = result(); } }
  }
  function learn() { const id = techList()[U.te]; G = L.act(G, { t: 'tech', id }); pop(tr(TECH[id][0]), 240, 120, '#ffd84a', 70); sfx('power'); mode('map'); sync(); }

  // ---------- Касание ----------
  const END = [392, 239, 86, 29], CARDY = 98, menuBox = () => { const [x, y] = pos(U.sel), w = U.opts.length * 42 + 6; return [clamp(x - w / 2, X0 + 2, X1 - w - 2), y > 122 ? y - 86 : y + 20, w, 44]; }, inB = (x, y, b, m = 0) => x >= b[0] - m && x < b[0] + b[2] + m && y >= b[1] - m && y < b[1] + b[3] + m;
  const nodeAt = (x, y) => { let b = -1, bd = 27; for (let i = 0; i < N(); i++) { const [u, v] = pos(i), d = Math.hypot(x - u, (y - v + 14) * .9); if (d < bd) { bd = d; b = i; } } return b; };
  const techBox = i => { const n = techList().length; return [240 - n * 28 + i * 56 + 4, 106, 48, 48]; };
  function touch(x, y, id, ph) {
    const down = ph === 'down', md = U.mode; if (ph === 'up') return;
    if (md === 'tech') { techList().forEach((_, i) => { if (inB(x, y, techBox(i), 3)) { if (down && U.te === i && U.mt > 14) learn(); else if (U.te !== i) { U.te = i; sfx('menu'); } } }); return; }
    if (md === 'menu') { const b = menuBox(), i = Math.floor((x - b[0] - 3) / 42); if (inB(x, y, b, 3) && U.opts[i]) { if (U.m !== i) { U.m = i; peek(); sfx('menu'); } else if (down) doIt(); return; } if (!down) return; const n = nodeAt(x, y); mode('map'); if (n >= 0 && n !== U.sel) { select(n); if (U.opts.length) open(); return; } if (inB(x, y, END, 3)) finish(); return; }
    if (!down) return; if (md === 'run') { hit.a = 1; return; } if (md === 'fin') { hit.ok = 1; return; } if (md !== 'map' && md !== 'cards' && md !== 'aim') return;
    if (inB(x, y, END, 3)) { if (md !== 'map') mode('map'); return finish(); }
    if (x >= 446 && y >= CARDY - 2) { const k = Math.floor((y - CARDY) / 27); if (G.cards[k]) { if (md === 'cards' && U.k === k) useCard(); else { U.k = k; mode('cards'); sfx('pick'); } } return; }
    const n = nodeAt(x, y); if (md === 'aim') { if (n < 0) return mode('map'); if (n === U.sel) { hit.a = 1; return; } return select(n); } if (md === 'cards') mode('map'); if (n >= 0) { select(n); open(); }
  }

  // ---------- Рисование ----------
  const chip = (s, x, y, cl, o = {}) => { const w = tr(s).length * 8 + 4; c.fillStyle = INK; c.fillRect(x, y, w, 11); c.fillStyle = cl; c.fillRect(x + 1, y + 1, w - 2, 9); text(c, s, x + 2.5, y + 2, o.ink || '#ffffff'); };
  function arrow(a, b, cl, t) { const [x0, y0] = pos(a), [x1, y1] = pos(b), D = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / D, v = (y1 - y0) / D, s = 22, e = D - 26; for (let q = 0; q < 2; q++) { for (let d = s; d < e; d += 1.5) { if (((d - t * .5) % 9 + 9) % 9 > 6) continue; const w = q ? 3 : 5; c.fillStyle = q ? cl : INK; c.fillRect(Math.round(x0 + u * d - w / 2), Math.round(y0 + v * d - w / 2), w, w); } for (let k = 0; k < 10; k++) for (let i = -k * .7; i <= k * .7; i += 1) { const d = e + 6 - k, w = q ? 2 : 4; c.fillStyle = q ? cl : INK; c.fillRect(Math.round(x0 + u * d - v * i - w / 2), Math.round(y0 + v * d + u * i - w / 2), w, w); } } }
  function drawNode(i, S, FC) {
    const [x, y] = pos(i), o = G.own[i], t = U.t, n = U.nk > .5 ? 1 : 0, k = U.pop[i], dy = k ? -Math.abs(Math.sin(k * .26)) * 7 : 0, can = o !== 0 && !L.fort(G, i) && L.reach(G, i), th = FC.filter(f => f.i === i && f.r !== 'lost'), lose = o === 0 && th.some(f => f.r === 'take'), sel = i === U.sel, pvO = S.own[i], ghost = pvO !== o && t & 8;
    c.drawImage(plate(o < 0 ? 3 : o, 0), x - 27, y - 9); if (lose && t & 16) { c.globalAlpha = .55; c.drawImage(plate(1, 0), x - 27, y - 9); c.globalAlpha = 1; } if (ghost) { c.globalAlpha = .8; c.drawImage(plate(pvO, 1), x - 27, y - 9); c.globalAlpha = 1; }
    if (can && G.acts > 0 && (U.mode === 'map' || U.mode === 'aim')) { const a = t * .03; for (let w = 1; w >= 0; w--) { c.fillStyle = w ? INK : '#ffd020'; for (let q = 0; q < 12; q++) c.fillRect(Math.round(x + Math.cos(a + q * TAU / 12) * 27) - 1 - w, Math.round(y + 1.5 + Math.sin(a + q * TAU / 12) * 11) - 1 - w, 3 + w * 2, 3 + w * 2); } }
    c.drawImage(house(skin(i), n), x - 22, Math.round(y - 36 + dy));
    const bd = S.b[i]; if (bd) { const g = bd !== G.b[i]; if (!g || t & 8) c.drawImage(annex(bd, n), x - 33, y - 16 + dy); if (bd === 'shop' && L.event(G) !== 'audit') for (let q = 0; q < 3; q++) { const a = (t * .6 + q * 13) % 39; c.fillStyle = `rgba(240,236,228,${.7 - a / 60})`; c.fillRect(Math.round(x - 18 + Math.sin(a * .2 + q) * 2), Math.round(y - 18 - a * .5), 3, 3); } }
    if (L.music(S, i) && o >= 0) { const a = (t * .5 + i * 9) % 40; text(c, '♪', x - 30 + Math.sin(a * .2) * 3, y - 28 - a * .35, a > 30 ? '#b06090' : '#ff90d0', { shadow: INK }); }
    // Спрос бутылками под точкой
    if (!L.fort(G, i)) { const d = L.demand(G, i), w = d * 8; for (let q = 0; q < d; q++) c.drawImage(bottle(o < 0 ? 3 : o), Math.round(x - w / 2 + q * 8), y + 5); }
    // Флажок с влиянием хозяина
    if (o >= 0) { const fx0 = x + 17, fy = y - 40 + dy, p0 = L.power(G, i, o), p1 = S.own[i] === o ? L.power(S, i, o) : p0, q = SIDE[o], own = L.fort(G, i), w = String(p1).length * 8 + 5; c.fillStyle = INK; c.fillRect(fx0 - 1, fy - 1, 3, 32); c.fillStyle = '#d8c8a0'; c.fillRect(fx0, fy, 1, 30); c.fillStyle = INK; c.fillRect(fx0 + 1, fy - 1, w + 2, 13); c.fillStyle = q[1]; c.fillRect(fx0 + 1, fy, w, 11); c.fillStyle = q[0]; c.fillRect(fx0 + 1, fy, w, 9); text(c, own ? '★' : '' + p1, fx0 + 4, fy + 1, p1 !== p0 && t & 8 ? '#ffe860' : '#ffffff', { shadow: q[1] }); }
    // Что собирается сделать соперник: значок у цели и сравнение влияния
    if (th.length && U.mode !== 'fin') { const f = th.find(q => q.r === 'take') || th[0], X = x - 32, Y = y - 44, b = Math.sin(t * .12) * 1.5; if (f.r === 'skip') text(c, '?', X + 6, Y + 4 + b, '#ffd84a', { line: INK }); else { c.drawImage(mug(f.p), X, Y + b, 20, 20); if (f.r === 'ad') c.drawImage(icon('ad'), X + 12, Y + 8 + b, 12, 12); else c.drawImage(icon('hand'), X + 12, Y + 8 + b, 12, 12); if (o >= 0) { const e = L.power(S, i, f.p), z = L.power(S, i, S.own[i]); chip(e + (e > z ? '>' : e === z ? '=' : '<') + z, X - 4, Y + 20 + b, f.r === 'take' ? '#c02838' : '#2c8a48'); } } }
    if (sel && U.mode !== 'rival' && U.mode !== 'fin') { const q = 29 + (Math.floor(t / 14) & 1), h = 25; c.fillStyle = INK; for (const w of [1, 0]) { c.fillStyle = w ? INK : '#ffe860'; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = x + u * q, py = y - 13 + v * (h + (v > 0 ? 6 : 4)); c.fillRect(px - (u > 0 ? 7 : 0) - w, py - w, 8 + w * 2, 2 + w * 2); c.fillRect(px - w, py - (v > 0 ? 6 : 0) - w, 2 + w * 2, 8 + w * 2); } } }
  }
  function drawGoat() { const j = U.job; let x, y, f = 1, run = 0; if (j && j.path) { let d = Math.min(j.d, j.len), k = 0; while (k + 2 < j.path.length && d > dist(j.path[k], j.path[k + 1])) d -= dist(j.path[k], j.path[k + 1]), k++; const a = pos(j.path[k]), b = pos(j.path[k + 1]), D = dist(j.path[k], j.path[k + 1]) || 1; x = a[0] + (b[0] - a[0]) * d / D; y = a[1] + (b[1] - a[1]) * d / D + 6; f = b[0] < a[0] ? -1 : 1; run = 1; if (U.t % 5 === 0) fx.push({ x: x - f * 8, y, vx: -f * .3, vy: -.2, g: 0, t: 0, n: 14, cl: '#e8dcc0' }); } else { [x, y] = pos(U.goat); x += 27; y += 10; }
    const im = !run && U.mode === 'fin' && G.over.win ? ART.goat.dance[(U.t >> 4) & 1] : ART.goat.walk[run ? (U.t >> 2) % 4 : 1], h = run ? Math.abs(Math.sin(U.t * .35)) * 3 : 0; c.save(); c.translate(Math.round(x * 2) / 2, Math.round((y - h) * 2) / 2); c.scale(f, 1); if (run && j.a.t !== 'ad') c.drawImage(icon('crate'), -13, -23, 12, 12); else if (run) c.drawImage(icon('ad'), -13, -23, 12, 12); c.drawImage(im, -14, -25, 30.8, 28); c.restore(); }
  function drawMenu() {
    const [x, y, w, h] = menuBox(); panel(x, y, w, h, '#fff4dc'); U.opts.forEach((o, i) => { const X = x + 3 + i * 42, s = i === U.m; c.fillStyle = s ? o.no ? '#c8b8a8' : '#ffd84a' : '#ead8b4'; c.fillRect(X + 1, y + 3, 40, h - 8); if (s) { c.strokeStyle = '#d0386a'; c.lineWidth = 1.5; c.strokeRect(X + 1.5, y + 3.5, 39, h - 9); } ic(o.t, X + 10, y + 4, 22, o.no ? .4 : 1); text(c, '' + o.cost, X + 10, y + 28, o.no === 'boxes' ? '#d02838' : o.no ? '#9a8a7a' : '#2a1c30'); ic('crate', X + 20, y + 26, 11, o.no ? .4 : 1); });
  }
  function drawTop(S) {
    c.fillStyle = '#1c1018'; c.fillRect(0, 0, VW, 21); c.fillStyle = '#c89858'; c.fillRect(0, 20, VW, 1); const me = L.score(G, 0), m2 = L.score(S, 0), R = L.rivals(G), tot = G.own.reduce((v, _, i) => v + (L.fort(G, i) ? 0 : L.demand(G, i)), 0) + 1 + R.length; let x = 26; const w = R.length > 1 ? 74 : 92; text(c, '' + (U.t & 8 ? m2 : me), 23, 6, m2 !== me && U.t & 8 ? '#ffe860' : '#8cf08c', { align: 'right' });
    c.fillStyle = INK; c.fillRect(x - 1, 4, w + 2, 12); c.fillStyle = '#7c7468'; c.fillRect(x, 5, w, 10); const q = w / tot; c.fillStyle = SIDE[0][0]; c.fillRect(x, 5, Math.round((U.t & 8 ? m2 : me) * q), 10); let r = x + w; for (const p of R) { const v = Math.round(L.score(S, p) * q); r -= v; c.fillStyle = SIDE[p][0]; c.fillRect(r, 5, v, 10); } c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x, 5, w, 2); let X = x + w + 4; for (const p of R) { const s = '' + L.score(S, p); text(c, s, X, 6, p === 1 ? '#ff8a7a' : '#d8a0ff'); X += Math.max(2, s.length) * 8 + 2; }
    // Лента ходов: где мы, когда открытие и событие
    const n0 = L.nextEvent(G), T0 = 147; for (let i = 1; i <= L.TURNS; i++) { const a = T0 + (i - 1) * 14 + (i > G.turn ? 7 : 0), cur = i === G.turn, past = i < G.turn, W2 = cur ? 20 : 13; c.fillStyle = INK; c.fillRect(a, 3, W2, 14); c.fillStyle = cur ? '#ffd84a' : past ? '#5a4a58' : i % 2 ? '#8c7c9c' : '#3c3c70'; c.fillRect(a + 1, 4, W2 - 2, 12); const ev = G.ev.find(e => e[0] === i); if (cur && !ev) text(c, '' + i, a + 10, 6, '#2a1c30', { align: 'center' }); else if (ev && (past || cur || i === G.turn + 1)) ic(ev[1], a + W2 / 2 - 6, 4, 12, past ? .4 : 1); else if (ev) text(c, '?', a + 2.5, 6, past ? '#7a6a78' : '#ffb0a0'); else if (L.TECH_AT.includes(i)) text(c, '★', a + 2.5, 6, past ? '#7a6a78' : '#ffd84a'); }
    const now = L.event(G), e = now ? [G.turn, now] : n0 && n0[0] === G.turn + 1 ? n0 : null; if (e) { ic(e[1], 328, 0, 20); text(c, now ? EV[e[1]][0] : tr('Завтра: ') + tr(EV[e[1]][0]).toLowerCase(), 351, 6, now ? '#ffd84a' : '#fff4dc'); } else { ic(L.night(G) ? 'moon' : 'sun', 330, 0, 20); text(c, 'Ход ' + G.turn + ' из 12', 351, 6, '#cdbccc'); }
  }
  function drawSide() {
    for (let i = 0; i < 3; i++) { const y = 26 + i * 23; c.fillStyle = INK; c.fillRect(451, y, 25, 22); c.fillStyle = G.tech[i] ? '#fff0c8' : '#4a3028'; c.fillRect(452, y + 1, 23, 20); if (G.tech[i]) ic(G.tech[i], 453.5, y + 1, 20); else text(c, '★', 460, y + 7, '#7a5a48'); }
    G.cards.forEach((id, i) => { const y = CARDY + i * 27, s = U.mode === 'cards' && U.k === i || U.mode === 'aim' && id === 'vadim', x = s ? 446 : 451; c.fillStyle = INK; c.fillRect(x, y, 27, 26); c.fillStyle = s ? '#ffd84a' : '#d0386a'; c.fillRect(x + 1, y + 1, 25, 24); c.fillStyle = '#ffe8c8'; c.fillRect(x + 2, y + 2, 23, 22); face(id, x + 2, y + 1.5, 22.5); });
  }
  // Подпись снизу: что выбрано и что будет
  function caption() {
    const i = U.sel, o = G.own[i], S = U.pv || G, md = U.mode;
    if (md === 'cards') { const q = CARD[G.cards[U.k]]; return q ? [q[0], q[1], '#d0386a'] : ['', '']; }
    if (md === 'tech') return ['Открытие', 'Выбери одно из списка']; if (md === 'rival') return ['Ход соперника', G.skip ? 'Засомневался и пропускает ход' : FOE[(G.plan[U.ri] || G.plan[0] || { p: 1 }).p]];
    if (md === 'aim') return ['Дядя Вадим', 'Выбери чужую точку рядом', '#d0386a'];
    if (md === 'menu') { const a = U.opts[U.m]; if (!a) return ['', '']; const T = { take: 'Занять', ad: 'Реклама', shop: 'Мини-цех', bar: 'Музыка' }[a.t]; if (a.no) return [T, a.no === 'power' ? tr('Твоё влияние ') + L.power(G, i, 0) + tr(', нужно ') + (L.power(G, i, o) + 1) : WHY[a.no], '#a02838']; const e = L.adPower(G, i); return [T, a.t === 'take' ? tr('Спрос +') + L.demand(G, i) + tr(', у соседей +1') : a.t === 'ad' ? tr(o === 0 ? 'Защита +' : 'Твоё влияние +') + e + (o > 0 ? ': ' + L.power(S, i, 0) + tr(' против ') + L.power(S, i, o) : '') : a.t === 'shop' ? tr('Ящики каждый ход: +') + (2 + (G.tech.includes('fridge') ? 1 : 0)) : 'Всем соседним точкам +1 влияние', '#1f7a3c']; }
    return [NAME[L.kind(G, i)], TRAIT[L.kind(G, i)]];
  }
  function drawBottom(S) {
    c.fillStyle = INK; c.fillRect(0, 236, VW, 34); c.fillStyle = '#5a3426'; c.fillRect(0, 237, VW, 33); c.fillStyle = '#8a5438'; c.fillRect(0, 237, VW, 1); const inc = L.income({ ...G, turn: G.turn + 1 }), in2 = L.income({ ...S, turn: G.turn + 1 }), fl = U.t & 8;
    panel(2, 239, 80, 29, '#3a2030', '#1c0e14'); ic('crate', 4, 241, 24); text(c, '' + (S.boxes !== G.boxes && fl ? S.boxes : G.boxes), 30, 242, S.boxes !== G.boxes && fl ? (S.boxes < G.boxes ? '#ff9a7a' : '#a8ff90') : '#ffffff', { scale: 1.5 }); text(c, '+' + (in2 !== inc && fl ? in2 : inc), 79, 245, in2 !== inc && fl ? '#a8ff90' : '#ffc870', { align: 'right' }); text(c, 'в ход', 31, 257, '#b89888');
    panel(84, 239, 30, 29, '#3a2030', '#1c0e14'); const n = Math.max(2, G.acts); for (let i = 0; i < n; i++) { const on = i < G.acts, use = on && i >= S.acts && fl; c.globalAlpha = use ? .35 : 1; c.drawImage(bottle(on ? 0 : 3), 99 - n * 4.5 + i * 9 + .5, 246); c.globalAlpha = 1; if (!on) { c.fillStyle = 'rgba(30,14,20,.65)'; c.fillRect(99 - n * 4.5 + i * 9, 246, 9, 14); } }
    const [a, b, cl] = caption(); panel(116, 239, 274, 29, '#fff4dc'); text(c, a, 122, 243, cl || '#d0386a'); wrap(b, 33).slice(0, 1).forEach(l => text(c, l, 122, 255, '#2a1c30')); if (U.mode === 'map' && G.own[U.sel] >= 0) text(c, G.own[U.sel] ? FOE[G.own[U.sel]] : 'Твоя точка', 384, 243, SIDE[G.own[U.sel]][1], { align: 'right' }); if (U.mode === 'map' && G.own[U.sel] < 0) text(c, tr('Спрос ') + L.demand(G, U.sel), 384, 243, '#6c6258', { align: 'right' }); if (U.mode === 'menu') text(c, hintKeys('{a}: да'), 384, 243, U.t & 16 ? '#8a4a6a' : '#c088a0', { align: 'right' });
    const done = !L.legal(G).length && U.mode === 'map', hot = done && U.t & 16 || U.sure; panel(...END, hot ? '#ffd84a' : U.mode === 'map' ? '#e8a058' : '#a08070'); text(c, 'Конец хода', END[0] + END[2] / 2, 243, '#2a1c30', { align: 'center' }); text(c, hintKeys('{c}'), END[0] + END[2] / 2, 255, '#8a2040', { align: 'center' });
  }
  function hint() {
    if (U.msg) return U.msg.s; if (U.mode === 'rival' || U.mode === 'fin' || U.mode === 'run') return null;
    if (G.turn === 1 && !G.over) return U.mode === 'menu' ? 'Цифра под значком: цена в ящиках. {a}: сделать' : G.acts > 1 ? 'Точки в огоньках можно занять. Выбери и жми {a}' : G.acts ? 'Стрелка: куда пойдёт соперник. Опереди его' : 'Всё сделал. {c}: конец хода';
    if (G.turn === 2 && U.mode !== 'tech') return U.mode === 'menu' ? 'Мигающие числа: что будет после действия' : G.acts > 1 ? 'Число на флаге: влияние. Реклама его поднимает' : G.acts ? 'Цех даёт ящики каждый ход, строй пораньше' : null;
    if (U.mode === 'aim') return '{a}: забрать, {b}: назад'; if (U.mode === 'cards') return 'Карта друга работает один раз. {a}: сыграть'; if (U.mode === 'map' && G.turn === 3 && G.cards.length) return '{b}: карты друзей справа'; const e = L.event(G); return e && U.mode === 'map' ? EV[e][1] : null;
  }
  function draw() {
    const S = U.pv && U.mode !== 'run' && U.mode !== 'rival' ? U.pv : G, FC = U.mode === 'rival' ? U.fc.filter(() => U.rt > 26 || true) : U.pv ? U.pfc : U.fc, sh = U.shake ? (U.t % 2 ? 1.5 : -1.5) : 0; c.save(); if (sh) c.translate(sh, 0);
    c.drawImage(board(G.lv, 0), 0, 0); if (U.nk > 0) { c.globalAlpha = U.nk; c.drawImage(board(G.lv, 1), 0, 0); c.globalAlpha = 1; }
    const riv = RIVER[G.lv - 1]; for (let i = 0; i < 16; i++) { const k = (U.t * .0012 + i / 16) % 1 * (riv.length - 1), a = Math.floor(k), f = k - a, p = riv[a], q = riv[a + 1] || p; c.fillStyle = U.nk > .5 ? 'rgba(200,220,255,.4)' : 'rgba(255,255,255,.65)'; c.fillRect(Math.round(p[0] + (q[0] - p[0]) * f + (rnd(i) - .5) * 12), Math.round(p[1] + (q[1] - p[1]) * f + (rnd(i + 9) - .5) * 10), 4, 1); }
    // Свои связи светятся
    for (const [a, b] of [...M().e, ...M().r]) if (S.own[a] >= 0 && S.own[a] === S.own[b]) { const A = pos(a), B = pos(b), D = Math.hypot(B[0] - A[0], B[1] - A[1]); for (let d = (U.t * .3) % 7; d < D; d += 7) { c.fillStyle = SIDE[S.own[a]][0]; c.fillRect(Math.round(A[0] + (B[0] - A[0]) * d / D) - 1, Math.round(A[1] + (B[1] - A[1]) * d / D) - 1, 3, 3); } }
    if (U.mode !== 'fin') { const seen = {}; for (const f of FC) { if (f.r === 'lost' || f.r === 'skip') continue; const a = near1(f.p, f.i) !== undefined ? near1(f.p, f.i) : M().adj[f.i].find(j => FC.some(q => q.p === f.p && q.i === j)); if (a === undefined || seen[a + '-' + f.i]) continue; seen[a + '-' + f.i] = 1; arrow(a, f.i, f.r === 'take' ? SIDE[f.p][0] : '#ffb030', U.t); } }
    const ord = U.ord; for (const i of ord) drawNode(i, S, FC); if (U.goat !== null) drawGoat();
    if (U.roll && U.rt < 27) { const [a, b] = U.roll.map(pos), k = U.rt / 26, p = G.plan[U.ri].p, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; c.drawImage(barrel(p, (U.t >> 2) % 4), x - 10, y - 16); c.drawImage(mug(p), x - 9, y - 32 + Math.sin(U.t * .5) * 1.5, 18, 18); }
    // Предпросмотр: где вырастет твоё влияние
    if (U.pv) for (let i = 0; i < N(); i++) { const d = L.power(S, i, 0) - L.power(G, i, 0); if (d > 0 && G.own[i] >= 0 && !L.fort(G, i) && i !== U.sel) { const [x, y] = pos(i), b = Math.sin(U.t * .15) * 1.5; chip('+' + d, x + 20, y - 25 + b, '#2c8a48'); } }
    const ev = L.event(G); if (ev === 'rain') { c.fillStyle = 'rgba(40,60,110,.22)'; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.fillStyle = 'rgba(190,220,255,.65)'; for (let i = 0; i < 70; i++) { const y = (rnd(i) * 210 + U.t * 5) % 208, x = (rnd(i + 50) * 440 + 440 - U.t * 1.2 % 440) % 440; c.fillRect(X0 + x, Y0 + y, 1, 6); } } else if (ev === 'fest') for (let i = 0; i < 46; i++) { const x = (rnd(i) * 440 + Math.sin(U.t * .03 + i) * 8 + 440) % 440, y = (rnd(i + 70) * 206 + U.t * (.4 + rnd(i + 5) * .5)) % 206; c.fillStyle = ['#ff70c4', '#ffd84a', '#60e8ff', '#8cf08c'][i % 4]; c.fillRect(X0 + x, Y0 + y, (U.t + i * 5) & 8 ? 3 : 1, 2); }
    for (const f of fx) if (f.s) { if (f.t < f.n - 12 || f.t & 2) text(c, f.s, clamp(f.x, 30, 440), f.y, f.cl, { align: 'center', line: INK }); } else { c.fillStyle = f.cl; const w = f.t < f.n * .6 ? 3 : 2; c.fillRect(Math.round(f.x), Math.round(f.y), w, w); }
    c.restore(); if (U.mode === 'menu') drawMenu(); drawTop(S); drawSide(); drawBottom(S);
    const ban = U.ban && !U.msg && (U.mode === 'map' || U.mode === 'cards'), h = hint(); if (h && !ban) { const s = hintKeys(h), w = s.length * 8 + 14; c.fillStyle = INK; c.fillRect(225 - w / 2, 218, w, 15); c.fillStyle = U.msg ? '#ffd84a' : '#fff4dc'; c.fillRect(226 - w / 2, 219, w - 2, 13); text(c, s, 225, 222, '#2a1c30', { align: 'center' }); }
    if (U.mode === 'tech') { const T = techList(); drawShade(.45); panel(60, 66, 360, 128); text(c, 'Открытие: выбери одно', 240, 76, '#d0386a', { align: 'center' }); T.forEach((id, i) => { const [x, y, w] = techBox(i), s = i === U.te; panel(x, y - (s ? 3 : 0), w, 48, s ? '#ffd84a' : '#ead8b4', s ? '#d0386a' : '#8a6a4a'); ic(id, x + 8, y + 7 - (s ? 3 : 0), 33); }); const q = TECH[T[U.te]]; text(c, q[0], 240, 162, '#1f7a3c', { align: 'center' }); text(c, q[1], 240, 176, '#2a1c30', { align: 'center' }); }
    else if (ban) { const b = U.ban, s = tr(b.s), k = Math.min(1, b.n / 10), w = s.length * 8 + 46; c.globalAlpha = k; panel(225 - w / 2, 205, w, 28, b.small ? '#fff4dc' : '#ffe8a0'); ic(b.ic, 232 - w / 2, 207); text(c, s, 262 - w / 2, 215, '#2a1c30'); c.globalAlpha = 1; }
    if (U.cardFx) { const q = CARD[U.cardFx.id], k = Math.min(1, (70 - U.cardFx.n) / 8, U.cardFx.n / 8), w = 64 + Math.max(tr(q[0]).length, tr(q[1]).length) * 8, x = 444 - w, y = Math.round(k * 88) - 60; panel(x, y, w, 54, '#ffe8c8'); face(U.cardFx.id, x + 5, y + 4, 46); text(c, q[0], x + 56, y + 14, '#d0386a'); text(c, q[1], x + 56, y + 30, '#2a1c30'); }
    if (U.mode === 'fin' && !U.out) { const o = G.over, k = Math.min(1, U.mt / 60), y = 88; drawShade(.35); const e = Math.max(o.me, o.rival, 1); panel(100, y, 280, 84); text(c, 'Подсчёт спроса', 240, y + 9, '#d0386a', { align: 'center' }); const best = L.rivals(G).sort((a, b) => L.score(G, b) - L.score(G, a))[0]; [[0, o.me], [best, o.rival]].forEach(([p, v], i) => { const Y = y + 28 + i * 26, q = Math.min(v, Math.round(e * k)); if (p) c.drawImage(mug(p), 108, Y - 4); else ic('goat', 109, Y - 4); bar(138, Y, 200, 14, q / e, SIDE[p][0]); text(c, '' + q, 370, Y + 3, SIDE[p][1], { align: 'right' }); }); }
  }
  function start(lv, o) {
    G = L.create(lv, { friends: o && o.friends, seed: o && o.seed || 1 + Math.floor(rng() * 1e6) }); fx = []; loadFaces(G.cards); board(G.lv, 0); board(G.lv, 1);
    U = { t: 0, mt: 0, mode: 'map', sel: M().home, m: 0, k: 0, te: 0, opts: [], fc: [], pv: null, nk: 0, pop: M().n.map(() => 0), goat: M().home, job: null, msg: null, ban: null, shake: 0, rep: 0, sure: 0, ri: 0, rt: 0, roll: null, cardFx: null, ord: M().n.map((_, i) => i).sort((a, b) => M().n[a][3] - M().n[b][3]) }; sync();
  }
  return { start, step, draw, touch, get G() { return G; }, get U() { return U; }, menuBox, techBox, END, CARDY, techList, TECH, EV, CARD, TRAIT, NAME };
})();

Mini2.turf = { prize: 'Награда: рубли',
  name: 'ПЕРЕДЕЛ РАЙОНА', music: 'm_turf', bg: '#2c4a3c', over: null,
  rules: ['12 ходов. Собери больше бутылок, чем соперник', 'Чужую точку берут влиянием: соседи и реклама', 'Стрелка: куда пойдёт соперник', '{a}: выбор, {b}: назад, карты, {c}: конец хода'],
  start(lv, o) { this.over = null; TURF_UI.start(lv, o); }, step() { TURF_UI.step(this); }, draw() { TURF_UI.draw(); }, touch(x, y, id, ph) { TURF_UI.touch(x, y, id, ph); },
};

addTR(`Передел района|Turf War|Guerra de barrios
12 ходов. Бери точки, где больше бутылок|12 turns. Take the spots with more bottles|12 turnos. Toma puntos con más botellas
Чужую точку берут влиянием: соседи и реклама|Influence takes rival spots: neighbours and ads|La influencia toma puntos: vecinos y anuncios
Стрелка: куда пойдёт соперник|The arrow shows the rival's next move|La flecha: adónde irá el rival
{a}: выбор, {b}: назад, карты, {c}: конец хода|{a}: pick, {b}: back, cards, {c}: end turn|{a}: elegir, {b}: atrás, cartas, {c}: fin
Барон Палёнка|Baron Hooch|Barón Garrafón
Мадам Сивуха|Madam Fusel|Madame Fusel
Гараж|Garage|Garaje
Подвал|Cellar|Sótano
Ларёк|Kiosk|Quiosco
Общага|Dorm|Residencia
Рынок|Market|Mercado
Бар|Bar|Bar
Турбаза|Camp|Refugio
Вокзал|Station|Estación
Клуб|Club|Club
Свой дом: его не отнять|Your home: safe forever|Tu casa: nadie la quita
Логово: его не занять|Rival's den: can't be taken|Guarida: no se puede tomar
Занять стоит 1 ящик|Costs just 1 crate to take|Tomarlo cuesta 1 caja
Реклама тут на 1 сильнее|Ads work +1 better here|Aquí los anuncios dan +1
Даёт 1 ящик каждый ход|Gives 1 crate every turn|Da 1 caja cada turno
Музыка: соседям +1 влияние|Music: neighbours +1 influence|Música: vecinos +1 influencia
С 9 хода туристы: спрос 3|Tourists from turn 9: demand 3|Turistas desde turno 9: vale 3
Рельсы ведут далеко|Rails lead far away|Las vías llevan lejos
Ночью +1 влияние хозяину|Owner gets +1 influence at night|De noche, +1 influencia al dueño
Новая этикетка|New label|Etiqueta nueva
Занимать точки на 1 ящик дешевле|Taking spots costs 1 crate less|Tomar puntos cuesta 1 caja menos
Холодильник|Fridge|Nevera
Каждый цех даёт ещё 1 ящик|Every workshop gives 1 more crate|Cada taller da 1 caja más
Джингл|Jingle|Jingle
Реклама на 1 сильнее|Ads are stronger by 1|Los anuncios dan 1 más
Козёл-курьер|Goat courier|Chivo mensajero
Занимай точки через одну|Take spots two steps away|Toma puntos a dos pasos
Вывеска|Neon sign|Letrero
Новая точка сразу с влиянием 2|New spots start with influence 2|Puntos nuevos con influencia 2
Праздник|Holiday|Fiesta
Дождь|Rain|Lluvia
Ревизия|Audit|Auditoría
Праздник: реклама на 1 сильнее|Holiday: ads are stronger by 1|Fiesta: los anuncios dan 1 más
Дождь: занять точку на 1 ящик дороже|Rain: taking a spot costs 1 more crate|Lluvia: tomar un punto cuesta 1 caja más
Ревизия: цеха в этот ход стоят|Audit: workshops gave nothing this turn|Auditoría: los talleres no dieron nada
Сезон! Турбаза: спрос 3|Season! Camp demand is 3|¡Temporada! El refugio vale 3
Сразу 4 ящика|4 crates right now|4 cajas ahora mismo
Точка рядом твоя, за обеды|A nearby spot, paid in lunches|Un punto cercano por almuerzos
Ещё одно действие в этот ход|One more action this turn|Una acción más este turno
Соперник пропустит ход|The rival skips a turn|El rival pierde un turno
Доход этого хода ещё раз|This turn's income once more|El ingreso del turno otra vez
Здесь всё построено|Everything is built here|Aquí ya está todo hecho
Далеко: сначала займи соседнюю|Too far: take a neighbour first|Lejos: toma antes un punto vecino
Действия кончились|No actions left|No quedan acciones
Влияния мало: подними рекламой|Not enough influence: advertise|Poca influencia: usa publicidad
Не хватает ящиков|Not enough crates|Faltan cajas
Рядом нет чужих точек|No spots nearby to take|No hay puntos cerca
Ещё есть действия. {c} ещё раз: закончить|You still have actions. {c} again: end turn|Aún hay acciones. {c} otra vez: terminar
Дорога закрыта!|Road cut!|¡Camino cortado!
Район твой!|The district is yours!|¡El barrio es tuyo!
Ничья: нужен перевес|A tie: you need a lead|Empate: hace falta ventaja
Соперник взял больше|The rival took more|El rival tomó más
Нужна чужая точка рядом с твоей|Pick a spot next to yours|Elige un punto junto al tuyo
Последний ход!|Last turn!|¡Último turno!
Завтра: |Next: |Luego: 
Ход |Turn |Turno 
 из 12| of 12| de 12
Открытие|Discovery|Invento
Выбери одно из списка|Pick one from the list|Elige uno de la lista
Ход соперника|Rival's turn|Turno del rival
Засомневался и пропускает ход|Full of doubt, skips the turn|Duda y pierde el turno
Выбери чужую точку рядом|Pick a spot nearby|Elige un punto cercano
Занять|Take|Tomar
Реклама|Ads|Anuncio
Мини-цех|Workshop|Taller
Музыка|Music|Música
Твоё влияние |Your influence |Tu influencia 
, нужно |, need |, hace falta 
Спрос +|Demand +|Demanda +
, у соседей +1|, neighbours +1|, vecinos +1
Защита +|Defence +|Defensa +
Твоё влияние +|Your influence +|Tu influencia +
 против | against | contra 
Ящики каждый ход: +|Crates every turn: +|Cajas cada turno: +
Всем соседним точкам +1 влияние|All neighbours get +1 influence|Todos los vecinos: +1 influencia
в ход|a turn|/turno
Твоя точка|Yours|Tuyo
Спрос |Demand |Demanda 
{a}: да|{a}: yes|{a}: sí
Конец хода|End turn|Fin turno
Цифра под значком: цена в ящиках. {a}: сделать|Number under the icon: price in crates. {a}: do it|Número bajo el icono: precio en cajas. {a}: hacer
Точки в огоньках можно занять. Выбери и жми {a}|Spots with lights can be taken. Pick one, press {a}|Los puntos con luces se pueden tomar. Elige: {a}
Стрелка: куда пойдёт соперник. Опереди его|The arrow is the rival's next move. Get ahead|La flecha es el plan del rival. Adelántate
Всё сделал. {c}: конец хода|All done. {c}: end turn|Todo hecho. {c}: fin del turno
Мигающие числа: что будет после действия|Blinking numbers: what the action will change|Números que parpadean: lo que va a cambiar
Число на флаге: влияние. Реклама его поднимает|Number on the flag: influence. Ads raise it|Número en la bandera: influencia. Sube con anuncios
Цех даёт ящики каждый ход, строй пораньше|A workshop gives crates every turn, build early|El taller da cajas cada turno, hazlo pronto
{a}: забрать, {b}: назад|{a}: take, {b}: back|{a}: tomar, {b}: atrás
Карта друга работает один раз. {a}: сыграть|A friend's card works once. {a}: play|La carta de un amigo vale una vez. {a}: usar
{b}: карты друзей справа|{b}: friends' cards on the right|{b}: cartas de amigos a la derecha
Открытие: выбери одно|Discovery: pick one|Invento: elige uno
Подсчёт спроса|Counting demand|Recuento`);
