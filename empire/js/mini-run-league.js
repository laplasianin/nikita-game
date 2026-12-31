// Счёт «Доставки»: таблица друзей, «до следующего места осталось столько-то» и меню после проигрыша. Дорога — mini-run.js.
// RunLeague: PAR[заход] — очки пяти друзей снизу вверх; rank(L, sc) — скольких обогнал (0..5); next(L, sc) → { i, left } или null; stars(L, sc): выше Ивана 2★, выше Илюши 3★.
// Пороги стоят по замерам ботов (tests/mini-run.cjs league). Рекорд лежит в save2.stat.modes: rs_<заход>.
const RunLeague = (() => {
  const FR = [
    { who: 'vadim', n: 'ВАДИМ', to: 'ДО ВАДИМА', pass: 'Обогнал! Ну всё, я обиделся!', ahead: 'Я бежал не торопясь. Догоняй!' },
    { who: 'kir', n: 'КИРЮШКА', to: 'ДО КИРЮШКИ', pass: 'Это я тебе уступил!', ahead: 'Мой рекорд! Руками не трогать!' },
    { who: 'ivan', n: 'ИВАН', to: 'ДО ИВАНА', pass: 'Ладно. Но я бежал в тапках!', ahead: 'Мимо меня так просто не пробежишь!' },
    { who: 'ilia', n: 'ИЛЮША', to: 'ДО ИЛЮШИ', pass: 'Обогнал! Теперь слушай анекдот!', ahead: 'Догонишь меня, расскажу анекдот!' },
    { who: 'nik', n: 'НИКИТА ВЧЕРА', to: 'ДО СЕБЯ ВЧЕРА', pass: 'Вчера я бегал хуже!', ahead: 'Вчера колено не болело!' }];
  const PAR = [null, [900, 1800, 2700, 3700, 4700], [1400, 3200, 4700, 6200, 7200], [1200, 2200, 3000, 4000, 5200], [1200, 2200, 3200, 4000, 5000], [1200, 2200, 2900, 4000, 5700]];
  const rank = (L, sc) => { let n = 0; for (const q of PAR[L]) if (sc >= q) n++; return n; }, next = (L, sc) => { const i = rank(L, sc); return i > 4 ? null : { i, left: Math.ceil(PAR[L][i] - sc) }; }, stars = (L, sc) => { const r = rank(L, sc); return r > 3 ? 3 : r > 2 ? 2 : 1; };
  const best = L => +(mRec()['rs_' + L]) || 0, save = (L, sc) => { const R = mRec(), k = 'rs_' + L; if (sc > (+R[k] || 0)) { R[k] = sc; store(); return true; } return false; };
  const face = (who, x, y, z, t) => { c.save(); c.beginPath(); c.rect(x, y, 48 * z, 48 * z); c.clip(); c.translate(x, y); c.scale(z, z); (PORTRAIT[who] || PORTRAIT.nik)(0, 0, t); c.restore(); };
  // Таблица: строка игрока ползёт снизу на своё место. t — кадр экрана, old — прошлый рекорд
  function board(t, L, sc, old) {
    drawShade(.62 * Math.min(1, t / 14)); const r = rank(L, sc), H = 27, y0 = 34, slide = clamp((t - 24) / 70, 0, 1), at = lerp(0, r, slide * slide * (3 - 2 * slide)), shown = Math.round(sc * clamp((t - 10) / 70, 0, 1)); text(c, 'КТО ДАЛЬШЕ ВСЕХ', 240, 6, '#ffd84a', { align: 'center', scale: 2, line: INK });
    for (let i = 0; i < 5; i++) { const y = y0 + (4 - i + (at < i + .5 ? 0 : 1)) * H, F = FR[i], done = at >= i + .5; panel(66, Math.round(y), 348, 25, done ? '#d8ccc0' : '#fff4dc'); face(F.who, 71, Math.round(y) + 2, .43, t); text(c, (5 - i + (done ? 1 : 0)) + '', 104, y + 6, '#8a6a5a', { align: 'center', scale: 1.5 }); text(c, F.n, 118, y + 6, done ? '#8a7a70' : '#2a1c30', { scale: 1.5 }); text(c, '' + PAR[L][i], 402, y + 6, done ? '#8a7a70' : '#2a1c30', { align: 'right', scale: 1.5 }); }
    const my = Math.round(y0 + (5 - at) * H); panel(58, my - 1, 364, 27, '#ffd84a'); face('nik', 64, my + 2, .45, t); text(c, (6 - Math.round(at)) + '', 104, my + 6, '#7a3a10', { align: 'center', scale: 1.5 }); text(c, 'НИКИТА', 118, my + 6, '#7a1a3a', { scale: 1.5 }); text(c, '' + shown, 410, my + 6, '#7a1a3a', { align: 'right', scale: 1.5 });
    if (t > 90) { const nx = next(L, sc), q = nx ? FR[nx.i] : FR[4], s = nx ? q.ahead : 'Первое место! Дальше только лифт!'; panel(66, 200, 348, 34, '#fff4dc'); face(nx ? q.who : 'nik', 71, 203, .58, t); const k = Type.width(c, tr(s), 1.5) > 300 ? 1.2 : 1.5; text(c, s, 106, 211, '#2a1c30', { scale: k }); text(c, nx ? tr(q.to) + ': ' + nx.left : 'ВСЕХ ОБОГНАЛ!', 240, 238, nx ? '#ffffff' : '#a8ff7a', { align: 'center', scale: 1.5, line: INK }); }
    if (t > 60) text(c, sc > old ? 'НОВЫЙ РЕКОРД!' : tr('Рекорд: ') + old, 66, 240, sc > old && t & 16 ? '#a8ff7a' : '#ffffff', { line: INK }); if (t > 110 && t & 16) text(c, hintKeys('{ok}: дальше'), 240, 257, '#ffe9a8', { align: 'center', line: INK });
  }
  // Проиграли: с флажка, сначала или дальше по истории. M: { it: [{ k, s, sub }], sel, t }
  const MX = 90, MW = 300, MH = 40, rowY = (M, i) => 92 + i * (MH + 6);
  function menu(M, note, left) {
    const k = Math.min(1, M.t / 14); drawShade(.6 * k); text(c, 'ВСЕ ПРИЛЕГЛИ', 240, 16, '#ffd84a', { align: 'center', scale: 3, line: INK }); if (note) text(c, note, 240, 49, '#fff4dc', { align: 'center', scale: Type.width(c, tr(note), 1.4) > 440 ? 1.15 : 1.4, line: INK }); if (left) text(c, left, 240, 70, '#a8e8ff', { align: 'center', scale: 1.4, line: INK });
    M.it.forEach((q, i) => { const y = rowY(M, i), on = i === M.sel; panel(MX, y, MW, MH, on ? '#ffd84a' : '#e8dcc8'); text(c, q.s, 240, y + 6, on ? '#7a1a3a' : '#5a4a58', { align: 'center', scale: 1.8 }); text(c, q.sub, 240, y + 24, on ? '#5a3a20' : '#7a6a68', { align: 'center', scale: 1.25 }); if (on) text(c, '▶', MX + 10, y + 11, '#d0386a', { scale: 1.6 }); }); if (M.t & 16) text(c, hintKeys('{ok}: выбрать'), 240, 240, '#ffe9a8', { align: 'center', line: INK });
  }
  const hitMenu = (M, x, y) => { for (let i = 0; i < M.it.length; i++) if (x > MX && x < MX + MW && y > rowY(M, i) && y < rowY(M, i) + MH) return i; return -1; };
  addTR(`ВАДИМ|VADIM|VADIM
КИРЮШКА|KIRYUSHKA|KIRYUSHKA
ИВАН|IVAN|IVÁN
ИЛЮША|ILYUSHA|ILIUSHA
НИКИТА|NIKITA|NIKITA
НИКИТА ВЧЕРА|NIKITA YESTERDAY|NIKITA AYER
ДО ВАДИМА|TO VADIM|A VADIM
ДО КИРЮШКИ|TO KIRYUSHKA|A KIRYUSHKA
ДО ИВАНА|TO IVAN|A IVÁN
ДО ИЛЮШИ|TO ILYUSHA|A ILIUSHA
ДО СЕБЯ ВЧЕРА|TO YESTERDAY'S YOU|A TU YO DE AYER
Обогнал! Ну всё, я обиделся!|You passed me! That's it, I'm offended!|¡Me adelantaste! ¡Ya está, me ofendo!
Я бежал не торопясь. Догоняй!|I wasn't even hurrying. Catch me!|Yo iba sin prisa. ¡Alcánzame!
Это я тебе уступил!|I let you win!|¡Te he dejado ganar!
Мой рекорд! Руками не трогать!|My record! Hands off!|¡Mi récord! ¡No tocar!
Ладно. Но я бежал в тапках!|Fine. But I ran in slippers!|Vale. ¡Pero yo corría en zapatillas de casa!
Мимо меня так просто не пробежишь!|You won't get past me that easily!|¡No me pasarás tan fácil!
Обогнал! Теперь слушай анекдот!|You passed me! Now hear a joke!|¡Me pasaste! ¡Ahora escucha un chiste!
Догонишь меня, расскажу анекдот!|Catch me and I'll tell you a joke!|¡Si me alcanzas, te cuento un chiste!
Вчера я бегал хуже!|I ran worse yesterday!|¡Ayer corría peor!
Вчера колено не болело!|My knee was fine yesterday!|¡Ayer no me dolía la rodilla!
Первое место! Дальше только лифт!|First place! Only the lift is higher!|¡Primer puesto! ¡Más arriba, solo el ascensor!
ВСЕХ ОБОГНАЛ!|AHEAD OF EVERYONE!|¡POR DELANTE DE TODOS!
КТО ДАЛЬШЕ ВСЕХ|WHO GOT FURTHEST|QUIÉN LLEGÓ MÁS LEJOS
ВСЕ ПРИЛЕГЛИ|EVERYONE'S DOWN|TODOS AL SUELO
{ok}: выбрать|{ok}: choose|{ok}: elegir`);
  return { FR, PAR, rank, next, stars, best, save, board, menu, hitMenu, face };
})();
