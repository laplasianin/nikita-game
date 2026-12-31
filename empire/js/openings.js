// Открытия глав 2–7: сценка (5 тактов, у четвёртой главы 6: sb) → силуэт босса (2) → чёрная карточка с целью (2 и до нажатия).
// Песни o_* в music2.js, на 4 такта длиннее сценки. Первая глава открывается в intro.js
const ChapterOpen = (() => {
  let S = null; const actor = (...a) => Boss.twin.actor(...a), at = (a, b) => clamp((S.t - a) / (b - a), 0, 1), ease = q => q * q * (3 - 2 * q), F = 252;
  const shade = (x, y, w) => { c.globalAlpha = .3; c.fillStyle = INK; ell(x, y, w, 5); c.globalAlpha = 1; };
  const nik = (x, m, s = 2.6, f = 1, t = S.t, y = F) => { shade(x, y, 10 * s); actor('nik', x, y, f, t, m, s); };
  const pal = (k, f, x, face = 1, s = .72, y = F) => { shade(x, y, 38 * s); drawFriend(k, f, x, y, face, s); };
  const balloons = (x, y, ls) => { const ts = ls.map(l => tr(l)), w = Math.max(...ts.map(l => l.length)) * 8 + 14, bx = clamp(x - w / 2, 6, VW - w - 6); panel(bx, y, w, 9 + ts.length * 11); ts.forEach((l, i) => text(c, l, bx + 7, y + 6 + i * 11, '#2a1c30')); };
  const balloon = (x, y, s) => { const l = tr(s).length * 8 + 14, bx = clamp(x - l / 2, 6, VW - l - 6); panel(bx, y, l, 20); text(c, s, bx + 7, y + 6, '#2a1c30'); };
  // Силуэт: рисуем на пустом экране, переносим на свой холст и заливаем. Звать до фона
  let off = null; const sil = (f, col) => { off = off || mkCanvas(VW * 2, VH * 2); c.clearRect(-20, -20, VW + 40, VH + 40); f(); const g = off.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(c.canvas, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, off.width, off.height); };
  const boxAt = (x, y, r = 0, s = 2) => { const im = propImg('lunchbox'); c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(r); c.drawImage(im, -im.width * s / 2, -im.height * s, im.width * s, im.height * s); c.restore(); };
  const OPEN = {
    2: { song: 'o_market', name: 'РЫНОК', num: 'ГЛАВА ВТОРАЯ', goal: 'Цель: продать бальзам. Обед не покупать', tease: 'Кто-то уже накрыл на стол', col: ['#3a8a44', '#2a6a34'], boss: () => drawFriend('vadim', 1, 240, 268, 1, 1.3),
      sfx(t, B) { if (t > 40 && t < 320 && (t - 14) % 36 === 0) Sound.sfx.item(); if (t === Math.round(B * 3.5)) Sound.sfx.clank(); if (t === Math.round(B * 4)) Sound.sfx.boing(); },
      draw(t, B) { // обеды сами слетаются на голову
        const go = Math.min(t, B * 3.15), n = 8, X = 150, Q = 1.1, im = propImg('lunchbox'), top = F - 116, h = Math.min(im.height * Q - 2, (top - 22) / n), fall = t - B * 3.5, last = clamp((t - B * 4 + 20) / 20, 0, 1); drawBg('market', 40 + go * 1.1, t, {}); nik(X, t < B * 3.15 ? 'walk' : last >= 1 ? 2 : fall > 26 ? 1 : 0, 2.6, 1, t * .7);
        for (let i = 0; i < n; i++) { const a = 14 + i * 36, q = clamp((t - a) / 36, 0, 1); if (t < a) break; const w = .8 + clamp((t - B * 2.8) / B, 0, 1) * 2.4, sx = X + Math.sin(t * .09 + i * .25) * i * w, sy = top - i * h; if (q < 1) boxAt(lerp(520, sx, q), lerp(110, sy, q) - Math.sin(q * Math.PI) * 50, (1 - q) * 5, Q); else if (fall < 0) boxAt(sx, sy, Math.sin(t * .09) * .02 * i, Q); else boxAt(sx + fall * (1.2 + i * .7), sy + fall * fall * .16 - fall * 1.5, fall * .06 * (i & 1 ? 1 : -1), Q); }
        if (last > 0) boxAt(X, lerp(-20, top, last * last), 0, Q);
        if (t > 14 && t < B * 1.9) balloon(330, 150, 'Я просто посмотреть!'); else if (t >= B * 2.1 && t < B * 3.5) balloon(330, 150, 'Да обедал я! ОБЕДАЛ!');
        const got = fall > 0 ? n + (last >= 1 ? 1 : 0) : clamp(Math.floor((t - 14) / 36), 0, n); if (got) text(c, tr('ОБЕДОВ: ') + got, 470, 14, '#ffd84a', { align: 'right', scale: 2, line: INK });
      } },
    3: { song: 'o_office', name: 'ОФИС', num: 'ГЛАВА ТРЕТЬЯ', goal: 'Цель: утвердить вывеску. Три буквы', tease: 'Кто-то закрыл все окна. Даже форточки', col: ['#c0607a', '#98445c'], boss: () => drawFriend('ivan', 2, 240, 268, 1, 1.3),
      sfx(t, B) { if (t < B * 4 && t % Math.round(B / 2) === 10) Sound.sfx.key(); if (t === Math.round(B * 4)) Sound.sfx.bad(); },
      draw(t, B) { // очередь, табло идёт назад
        drawBg('office', 60, t, {}); const now = 12 - Math.floor(Math.max(0, t - 10) / Math.round(B / 2)), fl = Math.max(0, t - 10) % Math.round(B / 2) < 8; c.fillStyle = INK; c.fillRect(272, 12, 132, 62); c.fillStyle = '#1c2a24'; c.fillRect(275, 15, 126, 56); text(c, 'СЕЙЧАС', 338, 20, '#8affb0', { align: 'center' }); if (t < B * 4) text(c, String(now), 338, 34, fl ? '#ffffff' : '#ff6a4a', { align: 'center', scale: 4 }); else if (t % 40 < 30) { const s = tr('ОБЕД'); text(c, s, 338, s.length > 5 ? 42 : 38, '#ffd84a', { align: 'center', scale: s.length > 5 ? 2 : 3 }); }
        [232, 296, 360].forEach((x, i) => { const a = enemyArt('auditor', i % 2), im = a.idle[((t >> 4) + i) % a.idle.length]; shade(x, F - 4, 24); c.save(); c.translate(x, F - 4); c.scale(2.2, 2.2); c.drawImage(im, -a.ax, -a.ay); c.restore(); }); pal('vadim', t > B * 4 ? 2 + ((t >> 5) & 1) : t > B * 3 ? 13 : (t >> 5) & 1, 436, -1, .74);
        const j = t - B * 4.1; nik(104, j > 40 ? j % 60 > 50 ? 1 : 0 : j > 0 ? 10 : t > B * 3 ? 2 : t > B * 1.5 ? 11 : t % 90 < 8 ? 1 : 0, 2.6, 1, t, j > 0 && j < 40 ? F - Math.sin(j / 40 * Math.PI) * 26 : F); if (t > 10 && t < B * 1.5) balloon(104, 104, 'У меня номер 4096.'); else if (t >= B * 1.5 && t < B * 3) balloon(140, 104, 'Почему оно идёт НАЗАД?!'); else if (t >= B * 3) balloon(400, 92, 'Долго ждать? Значит, обед!');
      } },
    4: { song: 'o_cowork', sb: 6, name: 'ПЛОЩАДКА', num: 'ГЛАВА ЧЕТВЁРТАЯ', goal: 'Цель: сделать сайт. Одну страницу', tease: 'Кто-то считает. И не собьётся', col: ['#3a5a8a', '#28406a'], boss: () => drawFriend('kir', 2, 240, 268, 1, 1.3),
      sfx(t, B) { if (t === Math.round(B * 2.95)) Sound.sfx.bad(); if (t === Math.round(B * 5.1)) { Sound.sfx.key(); Sound.sfx.boing(); } },
      draw(t, B) { // Иван объясняет, при чём тут турник; подтягивание, которое не доехало
        drawBg(typeof BG_IDS !== 'undefined' && BG_IDS.includes('gym') ? 'gym' : 'cowork', 30, t, {}); const q = (t - B * 2) / (B * 1.5), go = q > 0 && q < 1, k = go ? q < .7 ? ease(q / .7) * .52 : .52 * (1 - ease(Math.min(1, (q - .7) / .2))) : .03 + Math.sin(t * .07) * .03, shk = go && q > .35 && q < .72 ? Math.sin(t * 1.7) * 2 : 0, Y = 62;
        c.fillStyle = INK; c.fillRect(-4, Y - 6, 236, 12); c.fillRect(222, Y - 10, 12, 200); c.fillStyle = '#8a94a4'; c.fillRect(-4, Y - 4, 236, 8); c.fillRect(224, Y - 8, 8, 198); c.fillStyle = '#c8d0dc'; c.fillRect(-4, Y - 4, 236, 2); NikBig.pull(140 + shk, Y, k, .5);
        if (t > B * 2.1) { const cnt = t < B * 2.95 ? '0' : t < B * 5.1 ? '0,5' : '0,25'; text(c, cnt, 386, 30, '#ffd84a', { align: 'center', scale: cnt.length > 3 ? 5 : 6, line: INK }); text(c, 'РАЗ', 386, 84, '#fff4dc', { align: 'center', scale: 2, line: INK }); } pal('ivan', t < B * 2 ? t < B ? 3 : 2 : t > B * 4.6 && t < B * 5.6 ? 2 : (t >> 5) & 1, 390, -1, .8);
        if (t > 10 && t < B * 2.05) balloons(384, 50, ['Сайт делает Кирюшка.', 'Но сначала', 'двадцать раз.']); if (t > B * 3.1 && t < B * 4.5) balloon(176, 226, 'Половинка считается?!'); else if (t >= B * 4.6) balloon(384, 112, 'Наполовину.');
      } },
    5: { song: 'o_murom', name: 'МУРОМ', num: 'ГЛАВА ПЯТАЯ', goal: 'Цель: найти силу Святого Мурома', tease: 'Кто-то не понимает, почему вы не в Барселоне', col: ['#d0683a', '#a84c28'], boss: () => drawFriend('ilia', 13, 240, 268, 1, 1.3),
      sfx(t, B) { if (t > B * 1.4 && t < B * 3 && t % 7 === 0) Sound.sfx.tick(); if (t === Math.round(B * 4.1)) { Sound.sfx.slam(); Sound.sfx.door && Sound.sfx.door(); } },
      draw(t, B) { // камера едет вверх вдоль сорокаэтажной избы
        const FH = 62, N = 40, cam = Math.round(ease(at(B * 1.4, B * 3)) * (N - 2) * FH), sky = clamp(cam / 2300, 0, 1); if (cam < 280) { for (let i = 0; i < 27; i++) { c.fillStyle = mix('#8ac8f0', '#d8ecf0', i / 26); c.fillRect(-10, i * 10, VW + 20, 11); } c.save(); c.translate(0, cam); drawBg('murom', 80, t, {}); c.restore(); if (cam > 0) { c.fillStyle = '#8ac8f0'; c.fillRect(-10, -10, VW + 20, cam + 11); } } else for (let i = 0; i < 27; i++) { { const v = i / 26, q = (a, b, d, e) => Math.round(lerp(lerp(a, b, sky), lerp(d, e, sky), v)); c.fillStyle = `rgb(${q(138, 42, 216, 138)},${q(200, 74, 236, 184)},${q(240, 152, 240, 232)})`; } c.fillRect(-10, i * 10, VW + 20, 11); }
        c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 26; i++) { const y = cam - 200 - i * 90; if (y > -20 && y < 290) { const x = (i * 137 + t * .35) % 560 - 40; ell(x, y, 34, 8); ell(x + 12, y - 7, 18, 9); } }
        const X = 262, WD = 176, base = F - 8 + cam; for (let f = 0; f < N; f++) { const y = base - (f + 1) * FH; if (y > VH || y < -FH - 10) continue; c.fillStyle = INK; c.fillRect(X - 3, y, WD + 6, FH); for (let r = 0; r < 5; r++) { c.fillStyle = r & 1 ? '#9a6236' : '#8a542e'; c.fillRect(X, y + r * 12.4, WD, 11); c.fillStyle = '#b87c48'; c.fillRect(X, y + r * 12.4, WD, 2); for (const e of [X - 8, X + WD]) { c.fillStyle = INK; c.fillRect(e - 1, y + r * 12.4, 10, 11); c.fillStyle = '#d8a468'; c.fillRect(e, y + r * 12.4 + 2, 8, 7); } }
          if (!f) { c.fillStyle = INK; c.fillRect(X + 66, y + 6, 44, 56); c.fillStyle = '#5a341c'; c.fillRect(X + 69, y + 9, 38, 53); c.fillStyle = '#ffd84a'; c.fillRect(X + 98, y + 36, 4, 4); continue; }
          for (const wx of [X + 24, X + 116]) { c.fillStyle = INK; c.fillRect(wx - 6, y + 8, 48, 44); c.fillStyle = ['#e8f0ff', '#8ad0f0', '#f0a0a8'][f % 3]; c.fillRect(wx - 4, y + 10, 44, 40); for (let i = 0; i < 6; i++) c.fillRect(wx - 3 + i * 7.5, y + 5, 4, 6); c.fillStyle = '#2a4a6a'; c.fillRect(wx + 3, y + 16, 30, 28); c.fillStyle = '#ffe6a8'; if ((f * 7 + wx) % 5 < 2) c.fillRect(wx + 3, y + 16, 30, 28); c.fillStyle = '#f4f0ff'; c.fillRect(wx + 17, y + 16, 2, 28); c.fillRect(wx + 3, y + 28, 30, 2); }
          c.fillStyle = '#ffd84a'; c.fillRect(X + 76, y + 24, 26, 14); text(c, String(f + 1), X + 89, y + 27, '#2a1c30', { align: 'center' }); }
        const ry = base - N * FH; if (ry > -80) { c.fillStyle = INK; c.beginPath(); c.moveTo(X - 26, ry + 3); c.lineTo(X + WD / 2, ry - 68); c.lineTo(X + WD + 26, ry + 3); c.fill(); c.fillStyle = '#a8442e'; c.beginPath(); c.moveTo(X - 18, ry); c.lineTo(X + WD / 2, ry - 62); c.lineTo(X + WD + 18, ry); c.fill(); }
        if (cam > 1900) { const y = base - (N - 1) * FH, x = X + 24; c.fillStyle = INK; c.fillRect(x - 4, y - 0, 46, 48); c.fillStyle = '#ffe6a8'; c.fillRect(x - 1, y + 3, 40, 42); const j = t > B * 3.05 && t < B * 4.3 ? Math.round(Math.abs(Math.sin(t * .2)) * 2) : 0; c.fillStyle = INK; ell(x + 19, y + 26 - j, 17, 18); c.fillStyle = '#d0383a'; ell(x + 19, y + 26 - j, 15, 16); c.fillStyle = '#ffd84a'; for (const [a, b] of [[8, 16], [29, 15], [7, 28], [31, 28]]) c.fillRect(x + a, y + b - j, 3, 3); c.fillStyle = '#f0b890'; ell(x + 19, y + 27 - j, 9, 10); c.fillStyle = INK; c.fillRect(x + 14, y + 25 - j, 3, 3); c.fillRect(x + 22, y + 25 - j, 3, 3); c.fillStyle = '#a83a2a'; c.fillRect(x + 16, y + 32 - j, 7, j ? 4 : 2);
          const sh = t - Math.round(B * 4.1); if (sh > -4) { const w = Math.round(20 * clamp((sh + 4) / 4, 0, 1)), b = sh >= 0 && sh < 8 ? (sh & 1 ? 2 : -2) : 0; for (const d of [0, 1]) { const X2 = d ? x + 39 - w : x - 1; c.fillStyle = INK; c.fillRect(X2 + b, y + 3, w, 42); c.fillStyle = '#8ad0f0'; c.fillRect(X2 + 1 + b, y + 4, Math.max(0, w - 2), 40); c.fillStyle = '#4a90b8'; for (let i = 0; i < 6; i++) c.fillRect(X2 + 3 + b, y + 8 + i * 6, Math.max(0, w - 6), 2); } if (sh > 10) { const s = tr('ОБЕД'), q = s.length * 8 + 8, a = Math.sin(sh * .3) * Math.max(0, 1 - (sh - 10) / 50) * .3; c.save(); c.translate(x + 19, y + 14); c.rotate(a); c.fillStyle = INK; c.fillRect(-q / 2 - 1, 4, q + 2, 16); c.fillStyle = '#ffd84a'; c.fillRect(-q / 2, 5, q, 14); text(c, s, 0, 9, '#2a1c30', { align: 'center' }); c.restore(); } } }
        const ny = F + cam; if (ny < 420) { nik(96, t > 24 ? 10 : 0, 2.6, 1, t, ny); pal('kir', 3, 190, 1, .66, ny - 6); } if (t > 14 && t < B * 1.4) balloon(110, 108, 'Есть кто?!'); if (cam && t < B * 3) text(c, tr('ЭТАЖ') + ' ' + (1 + Math.round(cam / FH) + 1), 124, 118, '#ffffff', { align: 'center', scale: 3, line: INK }); if (t >= B * 3.05 && t < B * 4.1) balloon(126, 150, 'С двенадцатого века ждём!');
      } },
    6: { song: 'o_bcn', name: 'БАРСЕЛОНА', num: 'ГЛАВА ШЕСТАЯ', goal: 'Цель: отдохнуть. Рюкзак никому не показывать', tease: 'Кто-то не спит третий год', col: ['#6a3aa8', '#4c2880'], boss: () => { const im = Bodryak.robot(0, (S.t >> 4) & 1, 'idle'); c.drawImage(im, 240 - Bodryak.ax * 1.25, 262 - Bodryak.ay * 1.25, im.width * 1.25, im.height * 1.25); },
      sfx(t, B) { if (t === 12) Sound.sfx.cheer(.4); if (t === Math.round(B * 2.6) && Sound.sfx.cough) Sound.sfx.cough(); if (t === Math.round(B * 4.1)) Sound.sfx.item(); },
      draw(t, B) { // все отдыхают, Никита жалуется, Ивану дует
        drawBg('playa', 60, t, {});
        pal('ilia', t > B * 4.1 ? 15 : t > B * 3 ? 3 : [2, 13][(t >> 5) & 1], 404, -1, .8); pal('vadim', [1, 2][(t >> 5) & 1], 330, -1, .8); pal('kir', [0, 1][(t >> 5) & 1], 44, 1, .76); pal('ivan', t < B * 1.3 ? 2 : t > B * 2.6 && t < B * 3 ? 13 : 12, 246, -1, .8); 
        nik(140, t < B * 1.5 ? 11 : t > B * 4.3 ? 10 : t % 80 < 8 ? 1 : 2); c.fillStyle = '#8fd0ff'; for (let i = 0; i < 4; i++) { const q = (t * 1.4 + i * 22) % 60; ell(118 + i * 15 + (i - 1.5) * q * .3, 150 + q * .9, 2.5, 4); }
        if (t > 14 && t < B * 1.5) balloon(150, 104, 'Жарко! Кто так греет?!'); else if (t >= B * 1.5 && t < B * 3) balloon(246, 88, 'А мне сквозит. Из Африки.'); else if (t >= B * 3) balloon(380, 88, 'Видите море? Это я договорился!');
      } },
    7: { song: 'o_tower', name: 'БАШНЯ', num: 'ГЛАВА СЕДЬМАЯ', goal: 'Цель: подняться к директору. И пожаловаться', tease: 'Кто-то очень похож на тебя. Но в брюках', col: ['#5a2a34', '#401c26'], boss: () => actor('twin', 240, 266, 1, 0, 'idle', 4.4),
      sfx(t, B) { if (t === Math.round(B * 3.5)) Sound.sfx.clank(); if (t === Math.round(B * 1.9)) Sound.sfx.boing(); if (t > B * 3.7 && t % 12 === 0) Sound.sfx.tick(); },
      draw(t, B) { // лифт только для брюк: друзья уезжают, Никита остаётся
        drawBg('tower', 60, t, {}); drawShade(.18); const X = 300, W2 = 128, H = 162, y = F - 14, open = ease(at(B * .4, B * .7)) * (1 - ease(at(B * 3.2, B * 3.5))); c.fillStyle = INK; c.fillRect(X - 8, y - H - 8, W2 + 16, H + 8); c.fillStyle = '#c8a050'; c.fillRect(X - 5, y - H - 5, W2 + 10, H + 5); c.fillStyle = '#ffe6a8'; c.fillRect(X, y - H, W2, H); c.fillStyle = '#e0b868'; c.fillRect(X, y - 30, W2, 30);
        c.save(); c.beginPath(); c.rect(X, 0, W2, VH); c.clip(); const ORD = ['vadim', 'ivan', 'kir', 'ilia'], pos = i => { const a = B * (.8 + i * .5), q = clamp((t - a) / (B * .6), 0, 1); return [lerp(226 - i * 6, X + 22 + (3 - i) * 28, q), q]; }; ORD.forEach((k, i) => { const [x, q] = pos(i); if (q >= 1) pal(k, 0, x, -1, .7, y - 2); }); c.fillStyle = '#9aa0b0'; const d = (1 - open) * W2 / 2; c.fillRect(X, y - H, d, H); c.fillRect(X + W2 - d, y - H, d, H); c.fillStyle = INK; c.fillRect(X + d - 2, y - H, 2, H); c.fillRect(X + W2 - d, y - H, 2, H); c.restore(); if (t > B * 3.7) { c.fillStyle = INK; c.fillRect(X + W2 / 2 - 26, y - H + 24, 52, 28); text(c, String(Math.min(41, 1 + Math.floor((t - B * 3.7) / 4))), X + W2 / 2, y - H + 31, '#ff6a4a', { align: 'center', scale: 2 }); }
        ORD.forEach((k, i) => { const [x, q] = pos(i); if (q > 0 && q < 1) pal(k, 4 + ((t >> 3) & 3), x, 1, .7, y + 4); }); const w = Math.max(116, tr('ТОЛЬКО В БРЮКАХ').length * 8 + 12); c.fillStyle = INK; c.fillRect(X + W2 / 2 - w / 2 - 2, y - H - 36, w + 4, 22); c.fillStyle = '#ffd84a'; c.fillRect(X + W2 / 2 - w / 2, y - H - 34, w, 18); text(c, 'ТОЛЬКО В БРЮКАХ', X + W2 / 2, y - H - 29, '#2a1c30', { align: 'center' });
        nik(94, t > B * 4.4 ? t % 60 < 8 ? 1 : 2 : t < B * 3.5 ? t > B * 1.9 ? t % 90 < 8 ? 1 : 2 : 0 : 11); if (t > 12 && t < B * 1.6) balloon(140, 104, 'Сорок первый этаж?! ПЕШКОМ?!'); else if (t >= B * 1.9 && t < B * 3.4) balloon(94, 104, 'Ребята?..'); else if (t >= B * 3.6) balloon(120, 104, 'Предатели! В брюках!');
      } },
  };
  const out = () => { if (S.done) return; S.done = true; goto(City, S.ch, 0); };
  return {
    id: 'opening', tap() { hit.ok = 1; }, OPEN, state() { return S && { ch: S.ch, t: S.t, card: S.t >= S.C, done: S.done }; }, jump(t) { S.t = t; },
    enter(ch) { const O = OPEN[ch]; if (!O) { S = { done: false, ch, t: 0, C: 1e9 }; out(); return; } const s = Sound.SONGS[O.song], B = 14400 / s.bpm; Boss.twin.props(); S = { ch, O, B, P: B * (O.sb || 5), C: Math.round(B * ((O.sb || 5) + 2)), E: Math.round(B * ((O.sb || 5) + 4)) - 4, t: 0, rt: 0, done: false }; Sound.play(O.song, true); },
    update() {
      if (S.done) return; if (hit.esc) return out(); const { O, B, C } = S; S.t++; S.rt++; if (S.rt === S.E) Sound.play('hush', true);
      if (S.t < S.P) O.sfx(S.t, B); if (S.t === Math.round(S.P)) Sound.sfx.rumble(); if (S.t === C || S.t === C + 34) Sound.sfx.slam(); const u = S.t - C - 76; if (u > 0 && u < tr(O.goal).length * 1.7 && u % 6 === 0) Sound.sfx.key();
      if (anyOk()) { if (S.t < C && S.t > 20) { S.t = C - 1; return; } if (S.t > C + 40) return out(); } if (S.t > C + 480) out();
    },
    draw() {
      if (!S.O) { c.fillStyle = '#120a1c'; c.fillRect(0, 0, VW, VH); return; } const { O, B, C, t } = S;
      if (t < S.P) O.draw(t, B);
      else if (t < C) { // силуэт на лучах
        const u = t - S.P, k = 1 - clamp(u / 10, 0, 1), z = 1 + Math.max(0, 1 - (u % (B / 2)) / 10) * .04; sil(O.boss, '#120a1c'); c.fillStyle = O.col[1]; c.fillRect(-10, -10, VW + 20, VH + 20); c.fillStyle = O.col[0]; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + u * .01; c.beginPath(); c.moveTo(240, 160); c.lineTo(240 + Math.cos(a) * 480, 160 + Math.sin(a) * 480); c.lineTo(240 + Math.cos(a + .28) * 480, 160 + Math.sin(a + .28) * 480); c.fill(); }
        c.save(); c.translate(240, 268 + k * 200); c.scale(z, z); c.drawImage(off, -240, -268, VW, VH); c.restore(); if (u > 14) { const ls = wrap(tr(O.tease), 27), w = Math.max(...ls.map(l => l.length)) * 16 + 24, h = ls.length * 20 + 12; c.fillStyle = INK; c.fillRect(240 - w / 2 - 3, 9, w + 6, h + 6); c.fillStyle = '#ffd84a'; c.fillRect(240 - w / 2, 12, w, h); ls.forEach((l, i) => text(c, l, 240, 20 + i * 20, '#2a1c30', { align: 'center', scale: 2 })); }
      } else {
        const u = t - C; c.fillStyle = '#120a1c'; c.fillRect(-10, -10, VW + 20, VH + 20); text(c, O.num, 240, 62, '#c8b8d8', { align: 'center', scale: 2 }); if (u >= 34) { const s = tr(O.name), j = u < 44 ? Math.round(Math.sin(u * 2.4) * 3) : 0; text(c, s, 240 + j, 92, '#ffd84a', { align: 'center', scale: s.length > 11 ? 4.5 : s.length > 9 ? 5 : 6, line: '#5a2a34' }); }
        if (u > 76) { const s = tr(O.goal), ls = wrap(s, 44); let n = Math.floor((u - 76) / 1.7); ls.forEach((l, i) => { text(c, l.slice(0, Math.max(0, n)), 240 - Type.width(c, l, 1.6) / 2, 166 + i * 18, '#fff4dc', { scale: 1.6 }); n -= l.length + 1; }); } if (u > 150 && u & 16) text(c, hintKeys('{ok}: начать'), 240, 222, '#a8e85c', { align: 'center' });
      }
      if (t < C) { const s = hintKeys('{esc}: пропустить'), w = s.length * 8 + 10; c.fillStyle = 'rgba(18,10,28,.72)'; c.fillRect(VW - w, 254, w, 16); text(c, s, 475, 258, '#e8dcf0', { align: 'right' }); }
    },
  };
})();
addTR(`ГЛАВА ВТОРАЯ|CHAPTER TWO|CAPÍTULO DOS
ГЛАВА ТРЕТЬЯ|CHAPTER THREE|CAPÍTULO TRES
ГЛАВА ЧЕТВЁРТАЯ|CHAPTER FOUR|CAPÍTULO CUATRO
ГЛАВА ПЯТАЯ|CHAPTER FIVE|CAPÍTULO CINCO
ГЛАВА ШЕСТАЯ|CHAPTER SIX|CAPÍTULO SEIS
ГЛАВА СЕДЬМАЯ|CHAPTER SEVEN|CAPÍTULO SIETE
РЫНОК|MARKET|MERCADO
ОФИС|OFFICE|OFICINA
ПЛОЩАДКА|WORKOUT YARD|LAS BARRAS
МУРОМ|MUROM|MÚROM
БАРСЕЛОНА|BARCELONA|BARCELONA
БАШНЯ|TOWER|TORRE
Цель: продать бальзам. Обед не покупать|Goal: sell the balsam. Do not buy lunch|Meta: vender el bálsamo. No comprar comida
Цель: утвердить вывеску. Три буквы|Goal: get a sign approved. Three letters|Meta: aprobar el cartel. Tres letras
Цель: сделать сайт. Одну страницу|Goal: get a website. One page|Meta: hacer una web. Una página
Цель: найти силу Святого Мурома|Goal: find the power of Saint Murom|Meta: hallar la fuerza de San Múrom
Цель: отдохнуть. Рюкзак никому не показывать|Goal: relax. Show no one the backpack|Meta: descansar. No enseñar la mochila
Цель: подняться к директору. И пожаловаться|Goal: reach the director. And complain|Meta: subir al director. Y quejarse
Кто-то уже накрыл на стол|Someone has already set the table|Alguien ya ha puesto la mesa
Кто-то закрыл все окна. Даже форточки|Someone has shut every window. Even the tiny ones|Alguien cerró todas las ventanas. Hasta los ventanucos
Кто-то считает. И не собьётся|Someone is counting. And never loses count|Alguien está contando. Y no se pierde
Кто-то не понимает, почему вы не в Барселоне|Someone can't see why you're not in Barcelona|Alguien no entiende por qué no estáis en Barcelona
Кто-то не спит третий год|Someone hasn't slept for three years|Alguien lleva tres años sin dormir
Кто-то очень похож на тебя. Но в брюках|Someone looks just like you. But in trousers|Alguien se parece a ti. Pero con pantalones
Я просто посмотреть!|I'm just looking!|¡Solo estoy mirando!
Да обедал я! ОБЕДАЛ!|I've had lunch! I HAVE!|¡Que ya he comido! ¡YA!
ОБЕДОВ: |LUNCHES: |COMIDAS: 
СЕЙЧАС|NOW|AHORA
ОБЕД|LUNCH|COMIDA
У меня номер 4096.|I'm number 4096.|Tengo el 4096.
Почему оно идёт НАЗАД?!|Why's it going BACKWARDS?!|¿¡Por qué va HACIA ATRÁS!?
Долго ждать? Значит, обед!|Long wait? Lunch, then!|¿Hay que esperar? ¡A comer!
РАЗ|REPS|VECES
Сайт делает Кирюшка.|Kiryushka's got the website.|La web la hace Kiryushka.
Но сначала|But first,|Pero antes,
двадцать раз.|twenty reps.|veinte repeticiones.
Половинка считается?!|Does half count?!|¿¡La mitad cuenta!?
Наполовину.|Half of it does.|A medias.
Есть кто?!|Anybody home?!|¿¡Hay alguien!?
С двенадцатого века ждём!|Been waiting since the 12th century!|¡Lo esperamos desde el siglo XII!
Жарко! Кто так греет?!|It's hot! Who left it on?!|¡Qué calor! ¿¡Quién lo puso!?
А мне сквозит. Из Африки.|I feel a draught. From Africa.|Yo noto corriente. De África.
Видите море? Это я договорился!|See the sea? I arranged that!|¿Veis el mar? ¡Lo conseguí yo!
ТОЛЬКО В БРЮКАХ|TROUSERS ONLY|SOLO PANTALONES
Сорок первый этаж?! ПЕШКОМ?!|Forty-first floor?! ON FOOT?!|¿¡Piso cuarenta y uno!? ¿¡A PIE!?
Ребята?..|Guys?..|¿Chicos?..
Предатели! В брюках!|Traitors! In trousers!|¡Traidores! ¡Con pantalones!`);
