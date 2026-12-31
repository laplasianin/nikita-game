// Ядро: холст, ввод, сцены, диалоги, пауза, сохранение, главный цикл.
//
// Сцена — объект { enter(...a), update(), draw(), [tap(x,y)], [touch(x,y,id,phase)], [pausable], [restart()], [quit()], [music] }.
//   goto(scene, ...a)  — переход с затемнением; scene, frame — текущие сцена и кадр
//   held.l/r/u/d/a/b/c, hit.* — ввод первого игрока (a удар, b прыжок, c фляжка, ok, esc); pads[1] — второй игрок
//   say([[кто, текст], ...], then) — диалог поверх сцены; пока talk.length, сцена не обновляется
//   rng(), seed(n), ri(a,b), pick(arr) — случайность в логике; Math.random не использовать
//   save2, store() — прогресс; panel(), bar(), hintKeys() — детали интерфейса
const VW = 480, VH = 270, DT = 1 / 60, cv = document.getElementById('game'), sc = cv.getContext('2d'), buf = mkCanvas(VW * 2, VH * 2), c = buf.getContext('2d');
cv.width = VW * 2; cv.height = VH * 2; sc.imageSmoothingEnabled = c.imageSmoothingEnabled = false;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, near = (v, to, by) => v < to ? Math.min(to, v + by) : Math.max(to, v - by);
let rngS = 12345;
const seed = n => { rngS = (Math.abs(Math.floor(n)) % 2147483646) + 1; }, rng = () => (rngS = rngS * 16807 % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rng() * (b - a + 1)), pick = a => a[Math.floor(rng() * a.length)];

// --- Ввод ---
const mkPad = () => ({ held: {}, hit: {} }), pads = [mkPad(), mkPad()], held = pads[0].held, hit = pads[0].hit;
const KEY1 = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyJ: 'a', KeyX: 'a', KeyF: 'a', KeyK: 'b', KeyZ: 'b', Space: 'b', KeyG: 'b', KeyL: 'c', KeyC: 'c', KeyH: 'c', Enter: 'ok', Escape: 'esc', KeyP: 'esc', KeyM: 'm' };
const KEY2 = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyJ: 'a', KeyK: 'b', KeyL: 'c', Numpad1: 'a', Numpad2: 'b', Numpad3: 'c' }; // второй игрок, когда играют вдвоём
let coop = false; const setCoop = v => { coop = v; releaseAll(); };
function press(k, n = 0) { const p = pads[n]; if (!p.held[k]) p.hit[k] = 1; p.held[k] = 1; Sound.init(); }
function release(k, n = 0) { pads[n].held[k] = 0; }
function releaseAll() { for (const p of pads) for (const k in p.held) p.held[k] = 0; }
// Вдвоём стрелки и J K L у второго игрока только там, где он сам бегает; в меню, картах и одиночных мини-играх они общие
const duo = () => coop && !paused && !talk.length && (typeof Brawl !== 'undefined' && scene === Brawl || typeof MiniScene !== 'undefined' && scene === MiniScene && MiniScene.mid === 'run' && MiniScene.st === 'play'), downAt = {};
const route = e => Keys.route(e.code, duo()); // назначенные игроком клавиши: keys.js
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const q = route(e); if (scene && scene.key && !talk.length && !paused && scene.key(e.code, e.repeat)) { e.preventDefault(); return Sound.init(); } if (!q) return; e.preventDefault(); if (!e.repeat) { downAt[e.code] = q; press(...q); } });
addEventListener('keyup', e => { if (/^Meta/.test(e.code)) { releaseAll(); return; } const q = downAt[e.code] || route(e); delete downAt[e.code]; if (q) release(...q); }); // отпускаем ту же кнопку того же игрока, что нажимали
addEventListener('blur', () => { releaseAll(); if (scene && scene.pausable && !paused && !fadeTo && !talk.length) setPause(true); });
document.addEventListener('visibilitychange', () => { Sound.pause(document.hidden || !!paused); if (document.hidden) releaseAll(); });
for (const n of ['pointerup', 'touchend']) addEventListener(n, () => Sound.init()); // iOS разрешает звук только на отпускании
const TOUCH = matchMedia('(pointer:coarse)').matches || /[?&]touch/.test(location.search);
if (TOUCH) document.body.classList.add('touch');
// Стик: 8 направлений с мёртвой зоной; кнопки не залипают, даже если палец уехал
{ const st = document.getElementById('stick'), knob = st.firstElementChild; let id = null;
  const set = (x, y) => { const m = Math.hypot(x, y), on = m > .28, a = Math.atan2(y, x) / (Math.PI / 4), k = Math.round(a), dx = [1, 1, 0, -1, -1, -1, 0, 1][(k + 8) % 8], dy = [0, 1, 1, 1, 0, -1, -1, -1][(k + 8) % 8]; for (const [q, v] of [['l', dx < 0], ['r', dx > 0], ['u', dy < 0], ['d', dy > 0]]) { if (on && v) { if (!held[q]) press(q); } else release(q); } const q = m > 1 ? 1 / m : 1; knob.style.transform = on || m ? `translate(${x * q * 36}px,${y * q * 36}px)` : ''; };
  const mv = e => { if (e.pointerId !== id) return; const b = st.getBoundingClientRect(); set((e.clientX - b.left - b.width / 2) / (b.width * .38), (e.clientY - b.top - b.height / 2) / (b.height * .38)); };
  st.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { st.setPointerCapture(id); } catch (x) { /* синтетическое событие */ } mv(e); }); st.addEventListener('pointermove', mv);
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(n, e => { if (e.pointerId === id) { id = null; set(0, 0); } });
  addEventListener('resize', () => { id = null; set(0, 0); releaseAll(); });
}
for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* синтетическое событие */ } press(k); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => release(k)); }
const at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * VW, (e.clientY - b.top) / b.height * VH]; };
cv.addEventListener('pointerdown', e => { Sound.init(); if (!scene || fadeTo) return; const [x, y] = at(e); if (Keys.on) return Keys.tap(x, y); if (paused) return Pause.tap(x, y); if (talk.length) { hit.ok = 1; return; } if (scene.touch) { try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* синтетическое событие */ } if (scene.touch(x, y, e.pointerId, 'down')) return; } if (scene.tap) scene.tap(x, y); else hit.ok = 1; });
cv.addEventListener('pointermove', e => { if (scene && scene.touch && !paused && !talk.length) { const [x, y] = at(e); scene.touch(x, y, e.pointerId, 'move'); } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (scene && scene.touch) { const [x, y] = at(e); scene.touch(x, y, e.pointerId, 'up'); } });
const padWas = [{}, {}];
function gamepads() { const g = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; g.slice(0, 2).forEach((q, i) => { const n = coop ? (g.length > 1 ? i : 1) : 0; if (!coop && i) return; const b = j => q.buttons[j] && q.buttons[j].pressed, m = { l: b(14) || q.axes[0] < -.4, r: b(15) || q.axes[0] > .4, u: b(12) || q.axes[1] < -.4, d: b(13) || q.axes[1] > .4, a: b(2) || b(1), b: b(0), c: b(3), ok: b(8), esc: b(9) }; for (const k in m) { const to = k === 'esc' || k === 'ok' ? 0 : n; if (m[k] && !padWas[i][k]) press(k, to); if (!m[k] && padWas[i][k]) release(k, to); padWas[i][k] = m[k]; } }); }
const anyOk = () => hit.ok || hit.a || hit.b;
const keyName = (k, n = 0) => TOUCH ? { a: '[♪]', b: '[↑]', c: '[C]', ok: tr('ТАП'), esc: '[II]', l: '←', r: '→', u: '↑', d: '↓', move: tr('Стрелки'), moves: tr('Стрелки') }[k] : k === 'ok' ? 'ENTER' : k === 'esc' ? 'ESC' : Keys.name(k, n); // n — игрок: вдвоём клавиши у каждого свои
const hintKeys = s => tr(s).replace(/\{(\w+)\}/g, (m, k) => keyName(k)); // «{a} бить, {b} прыгать, {move}: ходить, {l} {r} {u} {d}»

// --- Сохранение. Любая порча данных даёт чистый старт, а не падение ---
const SAVE = 'nikita-empire-2';
const fresh = () => ({ v: 1, ch: 1, stars: {}, best: {}, done: {}, boss: {}, rub: 0, tree: [], charge: {}, seen: {}, diff: 1, falls: 0, minutes: 0, end: 0, at: '', stat: {}, opt: {} });
function cleanSave(o) { const s = fresh(); if (!o || typeof o !== 'object' || Array.isArray(o)) return s; for (const k in s) { const a = s[k], b = o[k]; if (b === undefined || b === null || typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) continue; if (typeof b === 'number' && !(Number.isFinite(b) && b >= 0)) continue; s[k] = b; } for (const k of ['stars', 'done', 'best']) for (const q in s[k]) { const v = Number(s[k][q]); s[k][q] = Number.isFinite(v) ? clamp(Math.floor(v), 0, k === 'stars' ? 3 : 1e6) : 0; } for (const [k, m] of [['flasks', 5], ['helpers', 3]]) if (s.charge[k] !== undefined) { const v = Number(s.charge[k]); if (v > 0) s.charge[k] = Math.min(m, Math.floor(v)); else delete s.charge[k]; } s.ch = clamp(Math.floor(s.ch), 1, 8); s.diff = clamp(Math.floor(s.diff), 0, 2); return s; }
let save2 = fresh();
try { save2 = cleanSave(JSON.parse(localStorage.getItem(SAVE))); } catch (e) { /* испорчено или недоступно */ }
// Выключенный звук помнится между запусками
{ const m = Sound.mute, K = 'nikita2-mute'; Sound.mute = () => { m(); try { localStorage.setItem(K, Sound.muted ? '1' : ''); } catch (e) { /* не страшно */ } }; try { if (localStorage.getItem(K)) m(); } catch (e) { /* не страшно */ } }
const store = () => { if (window.DEVMODE) return; /* просмотр уровней не трогает сохранение */ try { localStorage.setItem(SAVE, JSON.stringify(save2)); } catch (e) { /* играем без сохранений */ } };

// --- Сцены ---
let scene = null, frame = 0, fade = 0, fadeTo = null, paused = null;
function goto(s, ...a) { if (fadeTo) return; fade = 0; fadeTo = () => { talk.length = 0; talkThen = null; paused = null; scene = s; if (s.enter) s.enter(...a); if (s.music) Sound.play(typeof s.music === 'function' ? s.music() : s.music); }; }

// --- Диалоги ---
const talk = []; let talkThen = null;
const WHO = { nik: ['Никита', '#5aa06e'], gena: ['Геннадий', '#3a3a52'], guard: ['Охранник', '#4a4a5a'], ilia: ['Илюша', '#c86a4a'], vadim: ['Дядя Вадим', '#4a8a4a'], kir: ['Кирюшка', '#3a5a7a'], ivan: ['Иван-Не-Иван', '#a86a78'], bod: ['Эдуард Бодряк', '#6a3aa8'], twin: ['Никита-в-брюках', '#5a2a34'], sloth: ['Ленивец', '#e8a0c0'], boris: ['Козёл Борис', '#7a9a50'], dush: ['Валерий', '#4a6a9c'], dj: ['Нетопырь', '#3a2050'], step: ['Степаныч', '#5a7ab8'], bel: ['Белочка', '#5a2a8c'], gora: ['Гора Аркадьевна', '#3a2a5c'], me: ['', '#3a3a4a'] };
function L0(s) { addTR(s); return s.split('|')[0]; } // 'ру|en|es' → ключ перевода
const PORTRAIT = {}; // who -> (x, y, t) => рисует портрет 48×48; клип и фон уже готовы
function say(lines, then) { if (W && W.ents) for (const e of W.ents) e.flash = 0; talk.push(...lines.map(([who, s]) => ({ who, s, n: 0 }))); talkThen = then || null; }
const CHAVO = /^(чаво+|whaaa+|¡?peee+)/i; // коронная фраза Никиты идёт во весь экран
const ZAIM = L0('У меня для вас заимочка есть!|I\'ve got a lunchkin for you!|¡Tengo una manduquita para usted!'); // коронная фраза Дяди Вадима, тоже во весь экран (рисует Boss.vadim.shout). Заимочка — это его обед: lunchkin, manduquita
function stepTalk() {
  const d = talk[0], s = hintKeys(d.s), za = d.who === 'vadim' && d.s === ZAIM, big = za || d.who === 'nik' && CHAVO.test(d.s); d.t = (d.t || 0) + 1; if (big && d.t === 1) { Sound.sfx.slam(); if (za) Sound.sfx.key(); }
  if (d.n < s.length) { d.n += big ? .34 : .8; if (frame % 5 === 0) Sound.sfx.blip(); }
  if (hit.esc) talk.length = 0; else if (anyOk() && !(big && d.t < 40)) { if (d.n < s.length) d.n = s.length; else talk.shift(); }
  if (!talk.length) { const f = talkThen; talkThen = null; for (const p of pads) for (const k in p.hit) p.hit[k] = 0; if (f) f(); }
}
function drawTalk() {
  const d = talk[0], [name, col] = WHO[d.who] || WHO.me, s = hintKeys(d.s); if (d.who === 'nik' && CHAVO.test(d.s)) { drawChavo(d, s); return; } if (d.who === 'vadim' && d.s === ZAIM) { Boss.vadim.shout(d, s); return; }
  // Окно наверху, чтобы были видны сами говорящие. Крупно; длинное мельче
  const me = d.who === 'me', w = me ? 36 : 32; let ls = wrap(s, w), k = 1.5; if (Type.ready) { const q = wrap(s, me ? 46 : 38), m = me ? 432 : 380; if (q.length < 4 && q.every(l => Type.width(c, l, 1.65) <= m)) { ls = q; k = 1.65; } } if (ls.length > 3) { ls = wrap(s, me ? 53 : 46); k = 1; }
  const y = 8, h = Math.max(me ? 34 : 64, 30 + ls.length * (k > 1 ? 16 : 11) - (me ? 12 : 0)); c.fillStyle = 'rgba(14,8,26,.82)'; c.fillRect(0, 0, VW, h + 16); panel(10, y, 460, h); let x = 24;
  if (!me) { c.fillStyle = INK; c.fillRect(15, y + 6, 52, 52); c.fillStyle = col; c.fillRect(17, y + 8, 48, 48); if (PORTRAIT[d.who]) { c.save(); c.beginPath(); c.rect(17, y + 8, 48, 48); c.clip(); PORTRAIT[d.who](17, y + 8, frame); c.restore(); } text(c, name, 76, y + 8, '#d0386a'); x = 76; }
  let from = 0; ls.forEach((l, i) => { text(c, l.slice(0, Math.max(0, Math.floor(d.n) - from)), x, y + (me ? 10 : 22) + i * (k > 1 ? 16 : 11), '#2a1c30', { scale: k }); from += l.length + 1; }); if (d.n >= s.length && frame & 16) text(c, '→', 456, y + h - 13, '#d0386a');
}
function drawChavo(d, s) {
  const t = d.t || 0, n = Math.floor(d.n), q = d.n >= s.length ? 0 : 2, X = Math.round(Math.sin(frame * 2.7) * q), Y = Math.round(Math.cos(frame * 3.1) * q); c.fillStyle = '#d0386a'; c.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 14; i++) if (i & 1) { const a = i / 14 * 6.283 + t * .012; c.fillStyle = '#f0a02a'; c.beginPath(); c.moveTo(240, 168); c.lineTo(240 + Math.cos(a) * 420, 168 + Math.sin(a) * 420); c.lineTo(240 + Math.cos(a + .45) * 420, 168 + Math.sin(a + .45) * 420); c.fill(); }
  const z = 1 + Math.max(0, 8 - t) * .04; c.save(); c.translate(240 + X, 272 + Y); c.scale(z, z); NikBig.shout(-150, -222, t, d.n < s.length || t < 50); c.restore();
  const ls = wrap(s, 19); let from = 0; ls.forEach((l, i) => { const x0 = 240 - Type.width(c, l, 3.4) / 2; for (let k = 0; k < l.length && from + k < n; k++) text(c, l[k], x0 + Type.width(c, l.slice(0, k), 3.4) + X, 18 + i * 34 + Math.round(Math.sin(frame / 5 + k * .7) * 3) + Y, '#ffffff', { scale: 3.4, line: INK }); from += l.length + 1; });
}

// --- Детали интерфейса ---
function panel(x, y, w, h, col = '#fff4dc', edge = INK) { c.fillStyle = edge; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x + 2, y + 2, w - 4, h - 4); c.fillStyle = 'rgba(80,40,20,.22)'; c.fillRect(x + 2, y + h - 4, w - 4, 2); }
function bar(x, y, w, h, k, col, back = '#3a2a3a') { c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = back; c.fillRect(x, y, w, h); const q = Math.round(w * clamp(k, 0, 1) * 2) / 2; c.fillStyle = col; c.fillRect(x, y, q, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, q, 1); }
const starRow = (x, y, n, max = 3) => { for (let i = 0; i < max; i++) text(c, '★', x + i * 9, y, i < n ? '#ffd84a' : '#6a5a70', { shadow: INK }); };
function drawShade(k = .55) { c.fillStyle = `rgba(12,10,16,${k})`; c.fillRect(0, 0, VW, VH); }

// --- Пауза ---
const Pause = {
  items() { return ['Продолжить', ...(scene.restart ? ['Начать заново'] : []), ...(scene.quit ? ['На карту'] : []), ...(TOUCH ? [] : ['Управление']), Sound.muted ? 'Звук: выкл' : 'Звук: вкл', 'Язык: ' + LANG_N[lang]]; },
  update() { const it = this.items(); if (hit.u) { paused.sel = (paused.sel + it.length - 1) % it.length; Sound.sfx.menu(); } if (hit.d) { paused.sel = (paused.sel + 1) % it.length; Sound.sfx.menu(); } if (hit.esc) return setPause(false); if (anyOk()) this.go(it[paused.sel]); },
  go(s) { if (s === 'Продолжить') setPause(false); else if (s === 'Начать заново') { setPause(false); scene.restart(); } else if (s === 'На карту') { setPause(false); scene.quit(); } else if (s === 'Управление') Keys.open(); else if (s.startsWith('Звук')) Sound.mute(); else nextLang(); },
  tap(x, y) { const it = this.items(), i = Math.floor((y - 104) / 18); if (x > 130 && x < 350 && it[i]) { paused.sel = i; this.go(it[i]); } },
  draw() { drawShade(.6); const it = this.items(); panel(130, 74, 220, 46 + it.length * 18); text(c, 'ПАУЗА', 240, 84, '#d0386a', { align: 'center' }); it.forEach((s, i) => { if (i === paused.sel) { c.fillStyle = '#ffd84a'; c.fillRect(138, 104 + i * 18, 204, 14); } text(c, s, 240, 107 + i * 18, '#2a1c30', { align: 'center' }); }); if (scene.help) wrap(hintKeys(scene.help), 56).forEach((l, i, q) => text(c, l, 240, Math.min(240, 270 - q.length * 10) + i * (q.length > 3 ? 10 : 11), '#fff4dc', { align: 'center', shadow: INK })); },
};
function setPause(on) { paused = on ? { sel: 0 } : null; Sound.pause(!!on); for (const k in hit) hit[k] = 0; }

// --- Главный цикл ---
function fit() { const d = window.devicePixelRatio || 1, W = innerWidth * d, H = innerHeight * d; let s = Math.min((TOUCH && innerWidth > innerHeight ? W - 270 * d : W) / VW, H / VH); if (Math.floor(s) / s > .87) s = Math.floor(s); cv.style.width = VW * s / d + 'px'; cv.style.height = VH * s / d + 'px'; }
addEventListener('resize', fit); fit();
function tick() {
  frame++; gamepads(); if (hit.m) Sound.mute();
  if (fadeTo) { fade += 1 / 12; if (fade >= 1) { const f = fadeTo; fadeTo = null; f(); } }
  else { fade = Math.max(0, fade - 1 / 12); if (Keys.on) Keys.update(); else if (paused) Pause.update(); else if (talk.length) stepTalk(); else if (hit.esc && scene.pausable) setPause(true); else scene.update(); }
  for (const p of pads) for (const k in p.hit) p.hit[k] = 0;
}
function render() {
  c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; scene.draw(); c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = 1; if (talk.length) drawTalk(); if (paused) Pause.draw(); if (Keys.on) Keys.draw(); sc.drawImage(buf, 0, 0);
  if (fade > 0) { sc.fillStyle = INK; for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++) { const k = clamp(fade * 2 - (x + y) / 46, 0, 1), q = Math.round(32 * k); if (q) sc.fillRect(x * 32 + 16 - q / 2, y * 32 + 16 - q / 2, q, q); } }
}
let lastT = 0, acc = 0, slowN = 0;
function loop(t) { acc = Math.min(3 * DT, acc + Math.min(.05, (t - lastT) / 1000 || 0)); lastT = t; while (acc >= DT) { tick(); acc -= DT; } render(); requestAnimationFrame(loop); } // не больше трёх тиков за кадр: свёрнутая вкладка не проматывает бой
window.__state = () => ({ scene: scene && scene.id, ch: save2.ch, rub: save2.rub, stars: save2.stars, ...(scene && scene.state ? scene.state() : {}) });
function boot(first) { loadHero(() => { scene = first; if (first.enter) first.enter(); if (first.music) Sound.play(typeof first.music === 'function' ? first.music() : first.music); if (!window.__manual) requestAnimationFrame(loop); window.__ready = true; }); }
addTR(`ПАУЗА|PAUSED|PAUSA
Продолжить|Continue|Continuar
Начать заново|Restart|Reiniciar
На карту|To the map|Al mapa
Звук: вкл|Sound: on|Sonido: sí
Звук: выкл|Sound: off|Sonido: no
Язык: |Language: |Idioma: 
ПРОБЕЛ|SPACE|ESPACIO
ТАП|TAP|TOCA
Никита|Nikita|Nikita
Дядя Вадим|Uncle Vadim|Tío Vadim
Кирюшка|Kiryushka|Kiryushka
Иван-Не-Иван|Ivan-Not-Ivan|Iván-No-Iván
Эдуард Бодряк|Eduard Bodryak|Eduard Bodryak
Никита-в-брюках|Nikita-in-Trousers|Nikita-con-Pantalones
Ленивец|Sloth|Perezoso
Козёл Борис|Boris the Goat|Boris el Chivo
Валерий|Valery|Valery
Нетопырь|Netopyr|Netopyr
Степаныч|Stepanych|Stepanych
Белочка|Squirrel|Ardilla
Гора Аркадьевна|Mount Arkadyevna|Montaña Arkádievna`);
addTR(`Геннадий|Gennady|Guennadi
Охранник|Bouncer|Portero
Илюша|Ilyusha|Iliusha`);
