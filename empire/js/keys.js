// Управление: игрок сам назначает клавиши (меню заставки и пауза). Живёт поверх любой сцены: Keys.on — экран открыт, бой под ним стоит.
//   Хранится отдельно от сохранения (KEY): семь кодов клавиш или ничего, если всё стандартное. Код физический (e.code): раскладка языка не мешает.
//   Назначенная клавиша главнее всего. Остальные стандартные (WASD, J K L, Z, F G H…) работают как запасные, пока их не назначили на другое.
//   Enter и Esc назначить нельзя: меню работает всегда. Без назначений KEY1 и KEY2 ровно такие, как в core.js.
//   Вдвоём: у первого назначенное, второму достаются свободные стрелки/WASD/… и J K L/F G H/…, что именно — написано на заставке.
const Keys = (() => {
  const KEY = 'nikita2-keys', ACT = ['l', 'r', 'u', 'd', 'a', 'b', 'c'], SPARE = { ...KEY1 }, SPARE2 = { ...KEY2 };
  const mk = s => Object.fromEntries(s.split(' ').map((q, i) => [ACT[i], q])), same = (a, b, l = ACT) => l.every(k => a[k] === b[k]);
  const STD = mk('ArrowLeft ArrowRight ArrowUp ArrowDown KeyX Space KeyC'), MOVE = ACT.slice(0, 4), WASD = mk('KeyA KeyD KeyW KeyS');
  const SETS = [[L0('Стрелки + X, пробел, C|Arrows + X, space, C|Flechas + X, espacio, C'), STD], [L0('WASD + J, K, L|WASD + J, K, L|WASD + J, K, L'), { ...WASD, a: 'KeyJ', b: 'KeyK', c: 'KeyL' }]];
  const NAMES = { l: 'Влево', r: 'Вправо', u: 'Вверх', d: 'Вниз', a: 'Удар', b: 'Прыжок', c: 'Фляжка или соло' };
  // Что вообще можно назначить: без Enter, Esc, Ctrl, Alt, Cmd, Caps Lock и F-клавиш — их забирает меню, браузер или система
  const can = q => typeof q === 'string' && /^(Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal|Comma|Equal)|Arrow(Left|Right|Up|Down)|Shift(Left|Right)|Space|Tab|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash|Intl(Backslash|Ro|Yen))$/.test(q);
  // --- Имена клавиш: не длиннее семи знаков и без пробелов. На знаках препинания по-русски ещё и русская буква: Ж(;) ---
  const NM = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'ПРОБЕЛ', ShiftLeft: L0('Л.SHIFT|L.SHIFT|SHIFT.I'), ShiftRight: L0('П.SHIFT|R.SHIFT|SHIFT.D'), Tab: 'TAB', Backspace: 'BACKSP', Delete: 'DEL', Insert: 'INS', Home: 'HOME', End: 'END', PageUp: 'PGUP', PageDown: 'PGDN', Minus: L0('МИНУС|MINUS|MENOS'), Equal: '=', BracketLeft: L0('Х([)|[|['), BracketRight: L0('Ъ(])|]|]'), Backslash: '\\', Semicolon: L0('Ж(;)|;|;'), Quote: L0('Э(\')|QUOTE|COMILLA'), Backquote: L0('Ё(`)|TILDE|TILDE'), Comma: L0('Б(,)|COMMA|COMA'), Period: L0('Ю(.)|DOT|PUNTO'), Slash: '/', IntlBackslash: '<', IntlRo: 'RO', IntlYen: 'YEN', NumpadAdd: 'NUM+', NumpadSubtract: 'NUM-', NumpadMultiply: 'NUM*', NumpadDivide: 'NUM/', NumpadDecimal: 'NUM.', NumpadComma: 'NUM,', NumpadEqual: 'NUM=' };
  const label = q => NM[q] ? tr(NM[q]) : q.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'NUM');
  // --- Раскладка ---
  let own = null, one = STD, two = {}, map1 = KEY1, map2 = KEY2; // own — назначенное игроком; one, two — клавиши первого и второго вдвоём
  const valid = o => o && typeof o === 'object' && ACT.every(k => can(o[k])) && new Set(ACT.map(k => o[k])).size === ACT.length;
  const MOVES = ['ArrowLeft ArrowRight ArrowUp ArrowDown', 'KeyA KeyD KeyW KeyS', 'KeyJ KeyL KeyI KeyK', 'KeyF KeyH KeyT KeyG', 'Numpad4 Numpad6 Numpad8 Numpad5'].map(s => s.split(' '));
  const HITS = ['KeyJ KeyK KeyL', 'KeyF KeyG KeyH', 'KeyU KeyI KeyO', 'KeyV KeyB KeyN', 'Numpad1 Numpad2 Numpad3'].map(s => s.split(' ')), ALL = [...MOVES, ...HITS].flat();
  function apply() {
    for (const k in KEY1) delete KEY1[k]; Object.assign(KEY1, SPARE); const me = own || STD; if (own) for (const k of ACT) KEY1[own[k]] = k;
    // Вдвоём стрелки у второго, пока первый их не переназначал: первый ходит на WASD
    one = { ...me }; if (same(me, STD, MOVE) && !['a', 'b', 'c'].some(k => Object.values(WASD).includes(me[k]))) Object.assign(one, WASD);
    if (!own) { two = mk('ArrowLeft ArrowRight ArrowUp ArrowDown KeyJ KeyK KeyL'); map1 = KEY1; map2 = KEY2; return; }
    const busy = new Set(ACT.map(k => one[k])), free = l => l.every(q => !busy.has(q)), take = l => { l.forEach(q => busy.add(q)); return l; }, any = n => { const o = []; for (const q of ALL) if (o.length < n && !busy.has(q) && !o.includes(q)) o.push(q); return o; };
    two = mk([...take(MOVES.find(free) || any(4)), ...take(HITS.find(free) || any(3))].join(' '));
    map2 = {}; for (const q in SPARE2) if (/^Numpad/.test(q) && !busy.has(q)) map2[q] = SPARE2[q]; for (const k of ACT) map2[two[k]] = k; map1 = { ...KEY1 }; for (const k of ACT) map1[one[k]] = k;
  }
  function use(o) { own = valid(o) && !same(o, STD) ? mk(ACT.map(k => o[k]).join(' ')) : null; apply(); }
  const save = () => { try { if (own) localStorage.setItem(KEY, JSON.stringify(own)); else localStorage.removeItem(KEY); } catch (e) { /* до закрытия страницы всё равно работает */ } };
  { let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* испорчено или недоступно: стандартные */ } use(o); }
  // --- Для подсказок. {move} — чем ходить (длинное заменяется словом), {moves} — всегда целиком ---
  function moves(o, full) { const l = ['u', 'l', 'd', 'r'].map(k => o[k]); if (same(o, STD, MOVE)) return tr('Стрелки'); if (l.every(q => /^Numpad\d$/.test(q))) return 'NUM ' + l.map(q => q.slice(6)).join(''); const n = l.map(label), s = n.join(n.every(q => q.length === 1) ? '' : ' '); return full || s.length < 12 ? s : tr('Ходьба'); }
  function name(k, n) { const o = !coop ? own || STD : n === 1 ? two : one; return k === 'move' || k === 'moves' ? moves(o, k === 'moves') : o[k] ? label(o[k]) : k; }
  const short = o => moves(o) + ' + ' + ['a', 'b', 'c'].map(k => label(o[k])).join(' ');
  // --- Экран ---
  const ROWS = [...SETS.map((q, i) => ({ set: i })), ...ACT.map(k => ({ k })), { go: 'std', s: 'Вернуть как было' }, { go: 'back', s: 'Готово' }], Y = ROWS.map((q, i) => 31 + i * 18 + (i > 1 ? 5 : 0) + (i > 8 ? 5 : 0)), X0 = 70, WD = 340;
  let sel = 0, wait = null, msg = null; const say1 = (s, bad) => { msg = { s, bad, n: 260 }; };
  const close = () => { api.on = false; wait = null; msg = null; for (const k in hit) hit[k] = 0; };
  function assign(k, q) {
    const o = { ...(own || STD) }, was = o[k], other = ACT.find(z => z !== k && o[z] === q); o[k] = q; if (other) o[other] = was; use(o); save(); wait = null; releaseAll();
    say1(tr(NAMES[k]) + ': ' + label(q) + (other ? '.  ' + tr(NAMES[other]) + ': ' + label(was) : '')); Sound.sfx.select ? Sound.sfx.select() : Sound.sfx.menu();
  }
  function go(i) { const q = ROWS[i]; sel = i; msg = null; if (q.go === 'back') { Sound.sfx.menu(); return close(); } Sound.sfx.menu(); if (q.k) { wait = q.k; return; } use(q.go ? null : SETS[q.set][1]); save(); releaseAll(); if (q.go) say1(tr('Клавиши снова обычные')); }
  // Ждём клавишу: ловим раньше всех, чтобы до игры и до служебных клавиш она не дошла
  addEventListener('keydown', e => {
    if (!wait) return; const mod = /^(Control|Alt|Meta|OS)/.test(e.code); if (!mod && (e.ctrlKey || e.metaKey || e.altKey)) return; /* сочетания браузера не трогаем */ e.stopImmediatePropagation(); if (!/^F\d/.test(e.code)) e.preventDefault(); if (e.repeat) return; Sound.init();
    if (e.code === 'Escape') { wait = null; Sound.sfx.menu(); } else if (/Enter$/.test(e.code)) say1(tr('ENTER нужен для меню. Нажми другую'), 1); else if (!can(e.code)) say1(tr('Эта не подойдёт. Нажми другую'), 1); else assign(wait, e.code);
  }, true);
  const cap = (s, x, y, on) => { const big = /^[←→↑↓]$/.test(s) ? 2 : 1.5, w = big > 1.5 ? 26 : Math.max(26, Math.ceil(Type.width(c, s, big)) + 14); c.fillStyle = INK; c.fillRect(x - w - 1, y - 1, w + 2, 17); c.fillStyle = on ? '#e8417a' : '#fff4dc'; c.fillRect(x - w, y, w, 13); c.fillStyle = on ? '#a02458' : '#b8a888'; c.fillRect(x - w, y + 13, w, 2); if (big > 1.5) { c.save(); c.translate(x - w / 2, y + 6.5); c.rotate({ '→': 0, '↓': 1, '←': 2, '↑': 3 }[s] * Math.PI / 2); c.fillStyle = on ? '#ffffff' : '#2a1c30'; c.fillRect(-5.5, -1.5, 6, 3); c.beginPath(); c.moveTo(5.5, 0); c.lineTo(-.5, -5); c.lineTo(-.5, 5); c.fill(); c.restore(); } else text(c, s, x - w / 2, y + 1, on ? '#ffffff' : '#2a1c30', { align: 'center', scale: big }); };
  const api = {
    on: false, KEY, ACT, SETS, label, name, short, valid,
    get own() { return own; }, get wait() { return wait; }, get sel() { return sel; }, get msg() { return msg && msg.s; }, get two() { return two; }, get one() { return one; }, rows: ROWS, rowY: Y,
    used: q => !!own && ACT.some(k => own[k] === q), // назначена самим игроком: служебные клавиши уступают
    route: (q, duo2) => duo2 ? map2[q] ? [map2[q], 1] : map1[q] ? [map1[q], 0] : null : KEY1[q] ? [KEY1[q], 0] : null,
    duoLine: () => own ? ['1: ' + short(one), '2: ' + short(two)] : null,
    open() { api.on = true; wait = null; msg = null; sel = own && same(own, SETS[1][1]) ? 1 : own ? 2 : 0; for (const k in hit) hit[k] = 0; }, close,
    update() {
      if (msg && --msg.n <= 0) msg = null; if (wait) { if (hit.esc) wait = null; return; } // Esc с клавиатуры ловится выше, это геймпад
      if (hit.u) { sel = (sel + ROWS.length - 1) % ROWS.length; Sound.sfx.menu(); } if (hit.d) { sel = (sel + 1) % ROWS.length; Sound.sfx.menu(); } if (hit.esc) return close(); if (anyOk()) go(sel);
    },
    tap(x, y) { const i = Y.findIndex(q => y >= q && y < q + 18), was = wait; wait = null; if (i >= 0 && x > X0 && x < X0 + WD && !(was && ROWS[i].k === was)) go(i); },
    draw() {
      c.fillStyle = '#241a3c'; c.fillRect(0, 0, VW, VH); text(c, 'УПРАВЛЕНИЕ', 240, 6, '#ffd84a', { align: 'center', scale: 2, line: INK }); const me = own || STD;
      panel(X0, 27, WD, Y[ROWS.length - 1] + 22 - 27);
      ROWS.forEach((q, i) => {
        const y = Y[i], on = i === sel, ask = wait && q.k === wait; if (on) { c.fillStyle = '#ffd84a'; c.fillRect(X0 + 6, y, WD - 12, 18); } if (i === 2 || i === 9) { c.fillStyle = 'rgba(80,40,20,.3)'; c.fillRect(X0 + 12, y - 3, WD - 24, 1); }
        if (q.k) { text(c, NAMES[q.k], X0 + 16, y + 4, '#2a1c30', { scale: 1.5 }); if (ask) cap(frame & 16 ? '?' : ' ', X0 + WD - 16, y + 2, true); else cap(label(me[q.k]), X0 + WD - 16, y + 2); }
        else text(c, q.s || SETS[q.set][0], 240, y + 4, q.set !== undefined && same(me, SETS[q.set][1]) ? '#2a7a3a' : '#2a1c30', { align: 'center', scale: 1.5 }); if (q.set !== undefined && same(me, SETS[q.set][1])) text(c, '★', X0 + 14, y + 1, '#2a7a3a', { scale: 2 });
      });
      const s = msg ? msg.s : wait ? tr('Нажми клавишу.  ESC: отмена') : hintKeys('{ok}: выбрать   {esc}: назад'), k = Math.min(1.5, 1.5 * 464 / Math.max(1, Type.width(c, s, 1.5))); text(c, s, 240, 253, msg && msg.bad ? '#ff9a8a' : msg ? '#a8e85c' : '#fff4dc', { align: 'center', scale: k });
    },
  };
  return api;
})();
addTR(`Управление|Controls|Controles
УПРАВЛЕНИЕ|CONTROLS|CONTROLES
Стрелки|Arrows|Flechas
Ходьба|Move keys|Mover
Влево|Left|Izquierda
Вправо|Right|Derecha
Вверх|Up|Arriba
Вниз|Down|Abajo
Фляжка или соло|Flask or solo|Petaca o solo
Вернуть как было|Back to standard|Como estaban
Готово|Done|Listo
Клавиши снова обычные|Standard keys are back|Teclas normales otra vez
Нажми клавишу.  ESC: отмена|Press a key.  ESC: cancel|Pulsa una tecla.  ESC: cancelar
ENTER нужен для меню. Нажми другую|ENTER is for menus. Press another key|ENTER es para el menú. Pulsa otra
Эта не подойдёт. Нажми другую|That key won't work. Press another|Esa tecla no sirve. Pulsa otra
{ok}: выбрать   {esc}: назад|{ok}: choose   {esc}: back|{ok}: elegir   {esc}: volver`);
