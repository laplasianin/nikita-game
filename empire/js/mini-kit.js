// Мелочи для мини-игр: частицы, оценки, облачка, подписи клавиш. miniKit() — новый набор на каждый запуск.
const miniKit = (() => {
  const kit = () => {
    const K = {
      parts: [], pops: [], ban: null, sh: 0,
      part(x, y, vx, vy, col, o = {}) { if (K.parts.length < 160) K.parts.push({ x, y, vx, vy, col, g: .12, life: 34, s: 2, t: 0, ...o }); },
      burst(x, y, n, cols, sp = 1.6, o) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rng() * .5, v = sp * (.5 + rng() * .8); K.part(x, y, Math.cos(a) * v, Math.sin(a) * v - .6, cols[i % cols.length], o); } },
      pop(s, x, y, col = '#ffd84a', big = 0) { for (const p of K.pops) if (Math.abs(p.x - x) < 70 && Math.abs(p.y - y) < 11) p.y -= 11; K.pops.push({ s, x, y, col, big, t: 0 }); if (K.pops.length > 8) K.pops.shift(); },
      banner(s, col = '#ffd84a', n = 110) { K.ban = { s, col, n, t: 0 }; }, shake(n) { K.sh = Math.max(K.sh, n); },
      step() {
        for (const p of K.parts) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += p.g; if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -.4; p.vx *= .6; } } K.parts = K.parts.filter(p => p.t < p.life);
        for (const p of K.pops) { p.t++; p.y -= p.t < 12 ? .8 : .22; } K.pops = K.pops.filter(p => p.t < 56); if (K.ban && ++K.ban.t > K.ban.n) K.ban = null; if (K.sh > 0) K.sh -= .5;
      },
      off() { return K.sh > 0 ? Math.round(Math.sin(frame * 2.4) * K.sh) : 0; },
      drawParts() { for (const p of K.parts) { c.globalAlpha = p.a ? p.a * (1 - p.t / p.life) : p.t > p.life * .7 ? .5 : 1; c.fillStyle = p.col; c.fillRect(Math.round(p.x), Math.round(p.y), p.w || p.s, p.s); } c.globalAlpha = 1; },
      drawPops() {
        for (const p of K.pops) { if (p.t > 46 && p.t & 1) continue; const w = tr(p.s).length * 4 * (p.big ? 2 : 1); text(c, p.s, clamp(p.x, w + 3, VW - w - 3), p.y, p.t < 5 ? '#ffffff' : p.col, { align: 'center', scale: p.big ? 2 : 1, line: INK }); }
        if (K.ban) { const b = K.ban, w = tr(b.s).length * 8 + 20, k = Math.min(1, b.t / 8, (b.n - b.t) / 8), q = Math.round(w * k / 2); c.fillStyle = INK; c.fillRect(240 - q, 22, q * 2, 16); c.fillStyle = b.col; c.fillRect(240 - q, 23, q * 2, 1); c.fillRect(240 - q, 36, q * 2, 1); if (k === 1) text(c, b.s, 240, 26, b.t & 8 && b.t < 50 ? '#ffffff' : b.col, { align: 'center' }); }
      },
      bub(s, x, y, col = '#2a1c30') { const w = tr(s).length * 8 + 8, l = Math.round(clamp(x - w / 2, 3, VW - w - 3)); c.fillStyle = INK; c.fillRect(l, y - 14, w, 14); c.fillRect(Math.round(x) - 3, y, 6, 3); c.fillStyle = '#fff4dc'; c.fillRect(l + 1, y - 13, w - 2, 12); c.fillRect(Math.round(x) - 2, y - 1, 4, 3); text(c, s, l + 4, y - 11, col); },
      // Клавиша с подписью; on — нажата, hot — просит нажать. Возвращает ширину
      key(k, label, x, y, { align = 'left', on, hot } = {}) {
        const n = hintKeys('{' + k + '}'), kw = n.length * 8 + 8, w = kw + 5 + tr(label).length * 8, l = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x), d = on ? 2 : 0, h = hot && frame & 8;
        c.fillStyle = INK; c.fillRect(l - 1, y - 1, kw + 2, 17); c.fillStyle = k === 'a' ? '#a02458' : '#8a7a5a'; c.fillRect(l, y + 2, kw, 13); c.fillStyle = h ? '#ffd84a' : k === 'a' ? '#e8417a' : '#fff4dc'; c.fillRect(l, y + d, kw, 12); text(c, n, l + 4, y + 2 + d, h || k !== 'a' ? '#2a1c30' : '#ffffff'); text(c, label, l + kw + 5, y + 3, h ? '#ffd84a' : '#fff4dc', { line: INK }); return w;
      },
      // Подсказки по углам: слева {b}, справа {a} — так же поделён экран для пальцев
      keys(lb, la, hb, ha) { if (TOUCH) { text(c, '← ' + tr(lb), 6, 256, hb && frame & 8 ? '#ffd84a' : '#fff4dc', { line: INK }); text(c, tr(la) + ' →', 474, 256, ha && frame & 8 ? '#ffd84a' : '#fff4dc', { line: INK, align: 'right' }); } else { K.key('b', lb, 6, 251, { on: held.b, hot: hb }); K.key('a', la, 474, 251, { align: 'right', on: held.a, hot: ha }); } },
      fingers: {},
      // Палец слева — {b}, справа — {a}; {a} держится, пока палец на экране
      touch(x, y, id, ph) { const F = K.fingers; if (ph === 'down') { F[id] = x < VW / 2 ? 'b' : 'a'; press(F[id]); } else if (ph === 'up' && F[id]) { const k = F[id]; delete F[id]; if (!Object.values(F).includes(k)) release(k); } },
      done() { K.fingers = {}; release('a'); release('b'); }, // иначе клавиша «залипнет» на экране итога: туда отпускание пальца не доходит
    }; return K;
  };
  return kit;
})();
