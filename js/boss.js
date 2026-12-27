// Гора Аркадьевна. Все атаки привязаны к долям музыки; урон ей наносят только удары по струнам, пока она «прислушивается».
const Gora = {
  max: 36,
  start(w) { return { st: 'attack', from: Math.ceil(w.beat) + 2, last: Math.floor(w.beat), slip: [], roll: [], mood: 'angry', mt: 0, notes: [], rise: 0, talk: 0 }; },
  phase: b => b.hp > 24 ? 1 : b.hp > 12 ? 2 : 3,
  retry(b, w) { b.st = 'attack'; b.from = Math.ceil(w.beat) + 3; b.slip = []; b.roll = []; b.notes = []; },
  strum(b, w, G, perfect) {
    if (b.st !== 'listen') return; const dmg = (perfect ? 1 : .25) * (w.drunk > 0 ? 1.5 : 1);
    b.notes.push({ x: G.p.x, y: G.p.y - 26, x0: G.p.x, y0: G.p.y - 26, t: 0, dmg, perfect });
  },
  hit(b, w, G, n) {
    const floor = w.ref[0];
    b.hp -= n.dmg; b.mt = n.perfect ? 16 : 0; w.shake = n.perfect ? 6 : 0; burst(w, 338, floor - 100, n.perfect ? 14 : 4, ['#ffd84a', '#ff6fa0', '#5fe0e8'], 2.6);
    if (n.perfect) Sound.sfx.charm(); else { Sound.sfx.bad(); float(w, 340, floor - 140, 'Фальшивите!', '#ff9a9a', 50); }
    if (b.hp <= 0) bossDown(b, w, G);
  },
  step(b, w, G) {
    const p = G.p, floor = w.ref[0], ph = Gora.phase(b), bt = Math.floor(w.beat), t = bt - b.from; b.rise = Math.min(1, b.rise + .012); if (b.mt) b.mt--; if (b.talk) b.talk--;
    for (const n of b.notes) { n.t += 1 / 26; n.x = lerp(n.x0, 331, n.t); n.y = lerp(n.y0, floor - 100, n.t) - Math.sin(n.t * Math.PI) * 40; if (n.t >= 1) Gora.hit(b, w, G, n); } b.notes = b.notes.filter(n => n.t < 1);
    if (b.st === 'won') return;
    if (bt !== b.last) {
      b.last = bt;
      if (b.st === 'attack' && t >= 0) {
        const every = [0, 8, 6, 5][ph]; if (t % every === 0 && t < 22) b.slip.push({ x: clamp(p.x + p.vx * 14, 50, 430), at: bt + 3 });
        if (t % 4 === 2 && t < 23) { b.talk = 30; Sound.sfx.throw(); const n = ph === 3 ? 2 : 1; for (let i = 0; i < n; i++) { const dx = p.x - 238 + (i ? 90 * Math.sign(238 - p.x) : 0), dy = p.y - 20 - 165, l = Math.hypot(dx, dy) || 1; w.shots.push({ k: 'paper', x: 238, y: 165, vx: dx / l * 1.9, vy: dy / l * 1.9, t: 0 }); } if (Math.random() < .6) float(w, 238, floor - 176, ['Полиция!', 'Я на вас в ЖЭК!', 'Дети спят!', 'Музыкант!..', 'Сколько можно?!'][bt % 5], '#ffc0d8', 70); }
        if (ph > 1 && t % 8 === 5 && t < 22) { const s = p.x > 240 ? 1 : -1; b.roll.push({ x: s > 0 ? -14 : 494, d: s, t: 0 }); }
        if (t >= 24) { b.st = 'listen'; b.from = bt + 1; float(w, 240, floor - 138, 'А это что за шум?..', '#ffffff', 110); if (w.ents.filter(e => e.type === 'bottle').length < 1) for (const [ty, x] of [['bottle', 432], ['pickle', 64]]) w.ents.push({ type: ty, x, y: floor - 64, t: 0 }); }
      } else if (b.st === 'listen' && t >= 14) { b.st = 'attack'; b.from = bt + 2; float(w, 240, floor - 138, 'ОДИННАДЦАТЬ ЧАСОВ!!!', '#ff7a9a', 90); }
    }
    for (const s of b.slip) { const left = s.at - w.beat; s.y = left > .5 ? -60 : left > 0 ? lerp(floor, -60, left / .5) : floor; if (left <= 0 && !s.hit) { s.hit = 1; w.shake = 14; Sound.sfx.stomp(); burst(w, s.x, floor - 4, 18, ['#ffffff', '#b8c4f0'], 3); if (Math.abs(p.x - s.x) < 46) G.hurt(s.x); if (ph > 1) for (const d of [-1, 1]) w.shots.push({ k: 'wave', x: s.x + d * 48, y: floor, vx: d * 2.4, vy: 0, t: 0, hard: 1 }); } if (left < -1.2) s.y = floor + (left + 1.2) * 160; } b.slip = b.slip.filter(s => s.at - w.beat > -3);
    for (const r of b.roll) { r.t++; r.x += r.d * (2 + ph * .2); if (Math.abs(r.x - p.x) < 14 && p.y > floor - 14) G.hurt(r.x); } b.roll = b.roll.filter(r => r.x > -30 && r.x < 510);
  },
  back(c, b, w) {
    const mood = b.st === 'won' ? 'sing' : b.mt ? 'hit' : b.st === 'listen' ? 'listen' : 'angry', m = b.st === 'won' ? Math.floor(w.beat * 2) % 3 : b.talk ? 1 + ((b.talk >> 3) & 1) : 0;
    const y = lerp(150, 22, 1 - Math.pow(1 - b.rise, 3)) + (w.beat % 1 < .2 ? 1 : 0); c.drawImage(ART.gora[mood][m], 115 + (b.mt ? (b.mt & 2) - 1 : 0), Math.round(y));
    if (b.st === 'listen' && !b.mt) { const f = 1 - w.beat % 1; ring(c, 331, 104 + y, 14 + f * 34, f < .22 || f > .85 ? '#ffd84a' : '#ffffff'); ring(c, 331, 104 + y, 14, '#ffd84a'); }
  },
  front(c, b, w) {
    const floor = w.ref[0];
    for (const s of b.slip) { const left = s.at - w.beat; if (left > 0) { const q = 46 * (1 - left / 3 * .6); c.fillStyle = Math.floor(w.beat * 4) & 1 ? '#ff3a5a' : '#8a1040'; for (let x = -q; x < q; x += 4) c.fillRect(Math.round(s.x + x), floor + 1, 2, 3); text(c, '!', s.x, floor - 26, '#ff5a6a', { line: INK, align: 'center', scale: 2 }); } if (left < .5) c.drawImage(ART.slipper, Math.round(s.x - 46), Math.round(s.y - 46)); }
    for (const r of b.roll) { c.save(); c.translate(Math.round(r.x), floor - 8); c.rotate(Math.floor(r.t / 5) * Math.PI / 4 * r.d); c.fillStyle = INK; c.fillRect(-9, -9, 18, 18); c.fillStyle = '#5fd0e0'; c.fillRect(-8, -8, 16, 16); c.fillStyle = '#2f8ab0'; for (let i = -6; i < 7; i += 4) for (let j = -6; j < 7; j += 4) c.fillRect(i, j, 2, 2); c.restore(); }
    for (const n of b.notes) text(c, '♪', n.x, n.y, n.perfect ? '#ffd84a' : '#8a86a8', { line: INK, scale: 2 });
  },
  hint: b => b.st === 'listen' ? 'ИГРАЙ В ТАКТ!' : '',
};
// Пиксельное кольцо без сглаживания
function ring(c, x, y, r, col, dot = 2) { c.fillStyle = col; const n = Math.max(12, Math.round(r * 4)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), dot, dot); } }

// --- Общее для боссов ---
const third = b => b.hp > b.max * 2 / 3 ? 1 : b.hp > b.max / 3 ? 2 : 3;
function bossDown(b, w, G) { if (b.st === 'won') return; b.hp = 0; b.st = 'won'; setGrav(G.p, 1); b.slip = []; b.roll = []; w.shots = []; w.ents = w.ents.filter(e => !FOE[e.type] || e.charm); w.shake = 20; Sound.sfx.win(); G.bossWon(); }
function bossHit(b, w, G, dmg, x, y) { if (b.st === 'won') return; b.hp -= dmg; b.wd = (b.wd || 0) + dmg; b.mt = 14; w.shake = 5; Sound.sfx.charm(); burst(w, x, y, 10 + dmg * 5, ['#ffd84a', '#ff6fa0', '#5fe0e8', '#ffffff'], 3); float(w, x, y - 40, dmg >= 2 ? 'В точку!' : 'Ай!', dmg >= 2 ? '#ffd84a' : '#ffffff', 40); if (b.hp <= 0) bossDown(b, w, G); }
function drop(w, b, kinds = ['bottle', 'pickle']) { for (const [i, k] of kinds.entries()) if (!w.ents.some(e => e.type === k)) w.ents.push({ type: k, x: i ? 72 : 408, y: w.ref[0], t: 0 }); }
const ringNear = (p, x, y, ok, r = 0) => Math.hypot(p.x - x, mid(p) - y) < (ok ? 98 : 66) + r;

// --- Инспектор Валерий: заставь его врезаться в стену ---
const Valera = {
  max: 27, start: () => ({ x: 400, d: -1, st: 'aim', k: 90, vx: 0, stamps: [], hits: 0 }), retry(b) { b.st = 'aim'; b.k = 90; b.stamps = []; b.vx = 0; },
  strum(b, w, G, ok) { if (b.st === 'dizzy' && ringNear(G.p, b.x, w.ref[0] - 40, ok, 40)) bossHit(b, w, G, ok ? 2 : 1, b.x, w.ref[0] - 70); else if (b.st !== 'won' && ringNear(G.p, b.x, w.ref[0] - 40, ok, 30)) float(w, b.x, w.ref[0] - 104, 'Я при исполнении!', '#ffe0c0', 50); },
  step(b, w, G) {
    const p = G.p, F = w.ref[0], ph = third(b); if (b.mt) b.mt--; if (b.st === 'won') return; b.k--;
    if (b.st === 'aim') { b.d = Math.sign(p.x - b.x) || 1; if (b.k % 6 === 0) w.parts.push({ x: b.x - b.d * 56, y: F - 20, vx: -b.d, vy: -.7, g: 0, c: '#6a6e88', t: 0, life: 30, s: 4 }); if (b.k <= 0) { b.st = 'drive'; b.again = ph === 3 ? 1 : 0; Sound.sfx.rumble(); float(w, b.x, F - 104, ['Пройдёмте!', 'По регламенту!', 'Освободить склон!'][ph - 1], '#ff9a5a', 60); } }
    else if (b.st === 'drive') { b.vx = Math.min(4 + ph * .7, Math.abs(b.vx) + .16); b.x += b.vx * b.d; if (w.t % 4 === 0) burst(w, b.x - b.d * 50, F - 4, 2, ['#c4844c', '#ffffff'], 1.4); if (b.x < 66 || b.x > 414) { b.x = clamp(b.x, 66, 414); w.shake = 14; Sound.sfx.stomp(); b.vx = 0; if (b.again) { b.again = 0; b.d = -b.d; } else { b.st = 'dizzy'; b.wd = 0; b.k = 210 - ph * 15; float(w, b.x, F - 104, 'Ой, регламент...', '#ffffff', 80); } } }
    else if (b.st === 'dizzy') { if (w.t % 14 === 0) w.parts.push({ x: b.x + Math.sin(w.t / 8) * 20, y: F - 86, vx: 0, vy: -.4, g: 0, c: '#ffd84a', t: 0, life: 26, s: 3 }); if (b.k <= 0 || b.wd >= 7) { b.st = 'stamp'; b.k = 150 + ph * 45; if (ph > 1) drop(w, b); } }
    else if (b.st === 'stamp') { if (b.k % (56 - ph * 8) === 0) b.stamps.push({ x: clamp(p.x + p.vx * 16, 40, 440), t: 0 }); if (b.k % 80 === 40) { Sound.sfx.throw(); for (const v of ph > 2 ? [-.6, 0, .6] : [0]) w.shots.push({ k: 'paper', x: b.x + b.d * 40, y: F - 50, vx: (Math.sign(p.x - b.x) || 1) * 1.9, vy: v || .01, t: 0 }); } if (b.k <= 0) { b.st = 'aim'; b.k = 88 - ph * 10; } }
    for (const q of b.stamps) { q.t++; q.y = q.t < 38 ? -80 : lerp(F - 240, F, clamp((q.t - 38) / 9, 0, 1)); if (q.t === 47) { w.shake = 9; Sound.sfx.stomp(); burst(w, q.x, F - 4, 12, ['#d6322c', '#ffffff'], 2.6); float(w, q.x, F - 66, 'ОТКАЗАНО', '#ff6a5a', 40); } if (q.t >= 44 && q.t < 54 && Math.abs(p.x - q.x) < 34) G.hurt(q.x); } b.stamps = b.stamps.filter(q => q.t < 76);
    if (b.st === 'drive' && Math.abs(p.x - b.x) < 50 && p.y > F - 62 && !p.dash) G.hurt(b.x);
  },
  back() {}, hint: b => b.st === 'dizzy' ? 'ОГЛУШЁН! БЕЙ!' : '',
  front(c, b, w) { const F = w.ref[0]; for (const q of b.stamps) { if (q.t < 44) { c.fillStyle = q.t & 4 ? '#ff3a5a' : '#8a1040'; for (let x = -32; x < 32; x += 4) c.fillRect(Math.round(q.x + x), F + 1, 2, 3); } if (q.t >= 38) img(c, ART.stamp, q.x, q.y + 1); } img(c, ART.valera[b.st === 'won' ? 2 : b.st === 'dizzy' ? 1 : 0][(w.t >> (b.st === 'drive' ? 2 : 4)) & 1], b.x + (b.st === 'aim' ? (w.t & 2) - 1 : b.mt ? (b.mt & 2) - 1 : 0), F + 1, b.d < 0); },
};

// --- Диджей Нетопырь: отбивай его пластинки ---
const DJ = {
  max: 36, start: () => ({ x: 240, y: 0, st: 'fly', k: 0, hot: [], warn: [], last: -1, from: 0 }), retry(b) { b.st = 'fly'; b.hot = []; b.warn = []; b.k = 0; },
  strum(b, w, G, ok) { if (b.st === 'dive' && b.wd < 4 && ringNear(G.p, b.x, b.y, ok, 20)) { bossHit(b, w, G, ok ? 2 : 1, b.x, b.y); } },
  step(b, w, G) {
    const p = G.p, F = w.ref[0], ph = third(b), bt = Math.floor(w.beat); if (b.mt) b.mt--; b.k++; if (!b.y) b.y = F - 150;
    if (b.st === 'won') { b.y = lerp(b.y, F - 90, .03); return; }
    if (b.st === 'fly') { b.x = lerp(b.x, 240 + Math.sin(b.k / 70) * 150, .05); b.y = lerp(b.y, F - 152 + Math.sin(b.k / 24) * 12, .06); }
    if (b.st === 'dive') { const q = b.k / 110; b.x = lerp(b.sx, b.tx, clamp(q * 1.6, 0, 1)); b.y = F - 152 + Math.sin(clamp(q, 0, 1) * Math.PI) * 122; if (Math.hypot(p.x - b.x, mid(p) - b.y) < 36 && !p.dash) G.hurt(b.x); if (q >= 1) { b.st = 'fly'; b.k = 0; } }
    if (bt !== b.last) {
      b.last = bt; const m = bt % 8; if (m === 0) { b.warn = []; b.hot = []; const safe = clamp(Math.floor(p.x / 48) + Math.floor(Math.random() * 7) - 3, 0, 9); for (let i = 0; i < 10; i++) if (Math.abs(i - safe) > (ph === 3 ? 0 : 1) && Math.random() < .4 + ph * .13) b.warn.push(i); } if (m === 3) { b.hot = b.warn; b.warn = []; w.shake = 4; Sound.sfx.pop(); } if (m === 5) b.hot = [];
      if (b.st === 'fly' && (m === 2 || m === 6 || (ph === 3 && m === 4))) { const dx = p.x - b.x, dy = mid(p) - b.y, l = Math.hypot(dx, dy) || 1; w.shots.push({ k: 'vinyl', x: b.x, y: b.y + 10, vx: dx / l * (1.7 + ph * .25), vy: dy / l * (1.7 + ph * .25), t: 0 }); Sound.sfx.throw(); }
      if (b.st === 'fly' && ph > 1 && bt % 24 === 20) { b.st = 'dive'; b.wd = 0; b.k = 0; b.sx = b.x; b.tx = p.x; float(w, b.x, b.y - 70, 'ДРОП!', '#ff6fa0', 60); } if (bt % 32 === 30) drop(w, b);
      if (bt % 32 === 16 && ph > 1 && w.ents.filter(e => e.type === 'bat' && !e.charm).length < 2) w.ents.push({ type: 'bat', x: 60, y: F - 100, hx: 60 + Math.random() * 360, hy: F - 100, t: 0, need: 1, dir: 1 });
    }
    if (b.hot.includes(clamp(Math.floor(p.x / 48), 0, 9)) && p.y > F - (28 + Math.min(ph, 2) * 14)) G.hurt(p.x - p.face);
    for (const s of w.shots) if (s.k === 'vinyl' && s.back) { const dx = b.x - s.x, dy = b.y - s.y, l = Math.hypot(dx, dy) || 1; s.vx = dx / l * 5; s.vy = dy / l * 5; if (l < 26) { s.dead = 1; bossHit(b, w, G, s.back, b.x, b.y); } }
  },
  hint: b => b.hot.length ? '' : b.warn.length ? 'ЭКВАЛАЙЗЕР!' : '',
  back(c, b, w) { const F = w.ref[0], ph = third(b); for (let i = 0; i < 10; i++) { const h = 10 + Math.abs(Math.sin(w.beat * 1.7 + i * 1.3)) * 36, col = ['#ff5f8f', '#ffd84a', '#5fe0e8'][i % 3]; c.globalAlpha = .28; c.fillStyle = col; for (let y = 0; y < h * 2; y += 6) c.fillRect(i * 48 + 4, F - y - 5, 40, 4); c.globalAlpha = 1; if (b.warn.includes(i) && w.t & 4) { c.fillStyle = '#ff3a5a'; c.fillRect(i * 48 + 2, F - 4, 44, 4); } if (b.hot.includes(i)) for (let y = 0; y < 28 + Math.min(ph, 2) * 14; y += 7) { c.fillStyle = ['#fff4a8', '#ffb830', '#f4602a', '#d6325a'][Math.min(3, y / 14 | 0)]; c.fillRect(i * 48 + 2, F - y - 6, 44, 5); } } },
  front(c, b, w) { img(c, ART.dj[b.st === 'won' ? 2 : b.mt ? 1 : 0][[0, 1, 2, 1][(w.t >> 3) & 3]], b.x, (b.y || w.ref[0] - 150) + 55 + (w.beat % 1 < .2 ? 2 : 0)); },
};

// --- Степаныч: сбей наушники ударом сверху ---
const Stepan = {
  max: 32, start: w => ({ x: 380, y: w.ref[0], d: -1, st: 'walk', k: 0, ears: true, n: 0 }), retry(b, w) { b.st = 'walk'; b.k = 0; b.y = w.ref[0]; b.ears = true; },
  strum(b, w, G, ok) { if (!ringNear(G.p, b.x, b.y - 50, ok, 34) || b.st === 'won') return; if (b.st === 'dizzy') bossHit(b, w, G, ok ? 2 : 1, b.x, b.y - 80); else { float(w, b.x, b.y - 130, ['Чего? Не слышу!', 'Громче говори!', 'Наушники у меня!'][b.n++ % 3], '#ffffff', 60); Sound.sfx.clank(); } },
  step(b, w, G) {
    const p = G.p, F = w.ref[0], ph = third(b); if (b.mt) b.mt--; if (b.st === 'won') { b.y = F; return; } b.k++;
    if (b.st === 'walk') { b.d = Math.sign(p.x - b.x) || 1; b.x = clamp(b.x + b.d * (.5 + ph * .15), 60, 420); if (b.k > 110 - ph * 15) { b.k = 0; b.st = b.n2 ? 'jump' : 'throw'; b.n2 = !b.n2; if (b.st === 'jump') { b.sx = b.x; b.tx = clamp(p.x, 60, 420); Sound.sfx.jump(); } } }
    else if (b.st === 'throw') { if (b.k === 24 || (ph > 1 && b.k === 54) || (ph > 2 && b.k === 84)) { Sound.sfx.throw(); w.shots.push({ k: 'bigsnow', x: b.x + b.d * 40, y: F - 70, vx: b.d * (1.9 + ph * .25), vy: -2.4, t: 0, hard: 1 }); } if (b.k > 40 + ph * 30) { b.st = 'walk'; b.k = 50; } }
    else if (b.st === 'jump') { const q = b.k / 58; b.x = lerp(b.sx, b.tx, q); b.y = F - Math.sin(clamp(q, 0, 1) * Math.PI) * 130; if (q >= 1) { b.y = F; b.st = 'stuck'; b.k = 0; w.shake = 18; Sound.sfx.stomp(); burst(w, b.x, F - 6, 30, ['#ffffff', '#bfe4fc'], 4); for (const d of [-1, 1]) w.shots.push({ k: 'wave', x: b.x + d * 40, y: F, vx: d * 2.6, vy: 0, t: 0, hard: 1 }); for (let i = 0; i < ph + 1; i++) w.shots.push({ k: 'icicle', x: 40 + Math.random() * 400, y: F - 250 - i * 40, vx: 0, vy: .01, g: .1, t: 0, hard: 1 }); if (Math.abs(p.x - b.x) < 44 && p.y > F - 60) G.hurt(b.x); } }
    else if (b.st === 'stuck') { if (p.slam > 8 && Math.abs(p.x - b.x) < 44 && p.y > F - 100) { p.slam = 0; p.vy = -7; p.dj = 1; b.st = 'dizzy'; b.k = 0; b.wd = 0; b.ears = false; w.shake = 14; Sound.sfx.slam(); burst(w, b.x, F - 90, 24, ['#e84a3a', '#ffd84a'], 4); float(w, b.x, F - 130, 'Наушники!!!', '#ff9a8a', 80); } else if (b.k > 150 - ph * 14) { b.st = 'walk'; b.k = 30; } }
    else if (b.st === 'dizzy' && (b.k > 260 - ph * 20 || b.wd >= 8)) { b.st = 'walk'; b.k = 0; b.ears = true; drop(w, b); float(w, b.x, F - 130, 'Где-то были запасные...', '#ffffff', 80); }
    if ((b.st === 'walk' || b.st === 'throw' || (b.st === 'jump' && b.k > 30)) && Math.abs(p.x - b.x) < 40 && bot_(p) > b.y - 92 && top_(p) < b.y && !p.dash) G.hurt(b.x);
  },
  back() {}, hint: b => b.st === 'stuck' ? 'СВЕРХУ! ПРЫЖОК + ВНИЗ!' : b.st === 'dizzy' ? 'СЛЫШИТ! БЕЙ!' : '',
  front(c, b, w) { const k = b.st === 'won' ? 4 : b.st === 'stuck' ? 2 : b.st === 'dizzy' ? 3 : b.st === 'throw' ? 1 : 0; img(c, ART.stepan[k][(w.t >> 4) & 1], b.x + (b.mt ? (b.mt & 2) - 1 : 0), b.y + 1, b.d < 0); },
};

// --- Белочка: какая из них настоящая? ---
const Belka = {
  max: 30, start: w => { const b = { st: 'play', k: 0, last: -1, real: 0, cl: [], flipN: 0 }; Belka.shuffle(b, w); return b; }, retry(b, w) { b.st = 'play'; Belka.shuffle(b, w); setGrav(G.p, 1); },
  shuffle(b, w) { const F = w.ref[0], xs = [60, 150, 240, 330, 420].sort(() => Math.random() - .5), n = third({ hp: b.hp || 30, max: 30 }) + 2; b.cl = xs.slice(0, Math.min(5, n)).map(x => ({ x, up: Math.random() < .5, t: 0 })); b.real = Math.floor(Math.random() * b.cl.length); for (const q of b.cl) burst(w, q.x, q.up ? F - 150 : F - 30, 8, ['#c89aff', '#ffffff'], 2, 0); },
  strum(b, w, G, ok) { if (b.st === 'won' || b.calm > 0) return; const F = w.ref[0]; let best = null, bd = 1e9; b.cl.forEach((q, i) => { const y = q.up ? F - 136 : F - 40, d = Math.hypot(G.p.x - q.x, mid(G.p) - y); if (!q.dead && d < (ok ? 98 : 66) + 26 && d < bd) { bd = d; best = i; } }); if (best === null) return; const q = b.cl[best], y = q.up ? F - 136 : F - 40; if (best === b.real) { bossHit(b, w, G, ok ? 2 : 1, q.x, y); if (b.st !== 'won' && b.hp > 0) { b.hits = (b.hits || 0) + 1; Belka.shuffle(b, w); b.calm = 26; } } else { q.dead = 1; Sound.sfx.bad(); float(w, q.x, y - 40, 'Обозналушки!', '#ffb0d0', 60); for (let i = -1; i < 2; i++) w.shots.push({ k: 'acorn', x: q.x, y, vx: i * 1.6, vy: q.up ? 1.2 : -3.4, g: q.up ? .05 : .13, t: 0 }); } },
  step(b, w, G) {
    const p = G.p, F = w.ref[0], ph = third(b), bt = Math.floor(w.beat); if (b.mt) b.mt--; b.k++; if (b.calm) b.calm--; if (b.st === 'won') { if (p.grav < 0) setGrav(p, 1); return; }
    if (bt !== b.last) { b.last = bt; const m = bt % 32, P = ph === 3 ? 16 : 32; if (bt % P === P - 4) { float(w, 240, F - 100, 'ПЕРЕВОРОТ!', '#ffd84a', 90); Sound.sfx.bad(); } if (bt % P === 0 && b.k > 60) { setGrav(p, -p.grav); Sound.sfx.flip(); w.shake = 10; } if (bt % 12 === 0 && b.k > 60) Belka.shuffle(b, w); if (m === 10) drop(w, b);
      if (bt % (ph === 1 ? 4 : 3) === 1) { const q = b.cl[Math.floor(Math.random() * b.cl.length)]; if (q && !q.dead) { const y = q.up ? F - 136 : F - 50, dx = p.x - q.x, dy = mid(p) - y, l = Math.hypot(dx, dy) || 1; q.t = 20; w.shots.push({ k: 'acorn', x: q.x, y, vx: dx / l * 2.3, vy: dy / l * 2.3, t: 0 }); Sound.sfx.throw(); } } }
    for (const q of b.cl) { if (q.t) q.t--; if (!q.dead && Math.abs(p.x - q.x) < 24 && (q.up ? top_(p) < F - 110 : bot_(p) > F - 56) && !p.dash && !b.calm) G.hurt(q.x); }
  },
  back() {}, hint: b => '', sub: 'Трезвому не разобрать. Настоящая не мигает',
  front(c, b, w) { const F = w.ref[0]; b.cl.forEach((q, i) => { if (q.dead) return; const real = i === b.real, won = b.st === 'won'; if (won && !real) return; const fake = !real && !won; if (fake && w.drunk > 0) c.globalAlpha = .3; if (fake && !w.drunk && (w.t + i * 23) % 70 < 5) return; const f = ART.belka[won ? 3 : real && b.mt ? 2 : q.t ? 1 : 0][(w.t >> 4) & 1], y = q.up && !won ? F - 176 : F + 1; c.save(); c.translate(Math.round(q.x), y); c.scale(q.x > G.p.x ? -.8 : .8, q.up && !won ? -.8 : .8); c.drawImage(f, -60, -f.height + 1); c.restore(); c.globalAlpha = 1; }); },
};
const BOSS = {
  valera: { ...Valera, power: 'slam', pay: 40, intro: [['dush', 'Стоять! Инспектор Валерий, отдел тишины и порядка.'], ['nik', 'Валера, какой отдел? Это лес.'], ['dush', 'Гитара без чехла! Шорты без ленивцев! ИЗЫМАЮ ВСЁ!']], win: [['dush', 'Знаете... я ведь в школе на барабанах играл.'], ['nik', 'Валера! Да ты же ритм-секция!'], ['dush', 'Возьмите каску. Ей можно ПОЛЫ ЛОМАТЬ. Регламент я беру на себя.']] },
  dj: { ...DJ, power: 'dbl', pay: 60, intro: [['dj', 'Йо-йо! Кто заказывал живую музыку? НИКТО!'], ['nik', 'Братан, у тебя одна и та же бочка третий час.'], ['dj', 'Это МИНИМАЛ, деревня! Лови пластинку!']], win: [['dj', 'Окей... это было свежо. Живой инструмент. Кто бы мог подумать.'], ['nik', 'Приходи на вершину. Только без минимала.'], ['dj', 'Держи мои запасные крылья. Прыгай дважды, бро.']] },
  stepan: { ...Stepan, power: 'wall', pay: 80, intro: [['step', 'Кто по мытому?! У нас ТИХИЙ ЧАС!'], ['nik', 'Степаныч, я ключи вернуть.'], ['step', 'Чего? Не слышу! Наушники! Производственный шум!']], win: [['step', 'Ой... А что это за красота играет? Я тридцать лет в наушниках...'], ['nik', 'Это ля минор, Степаныч.'], ['step', 'Бери ледорубы со склада. По стенам лазить. Под роспись!']] },
  belka: { ...Belka, power: 'dash', pay: 100, intro: [['bel', 'Привет, Никита. Узнал? Я та самая. БЕЛОЧКА.'], ['nik', 'Я же пил только на травах!'], ['bel', 'Все так говорят. Нас тут, кстати, несколько. Или одна?']], win: [['bel', 'Ладно, ладно. Ты вроде весёлый, а не грустный. К таким я просто в гости.'], ['nik', 'Тогда приходи на вечеринку. С орешками.'], ['bel', 'Держи кроссовки. Бегаю в них по потолку и по чужим головам.']] },
  gora: { ...Gora, pay: 200, intro: [['nik', 'Вершина! Ленивцы! Есть кто живой?'], ['nik', 'Ладно. Сыграю погромче, сами выйдут.'], ['gora', 'МОЛОДОЙ ЧЕЛОВЕК!'], ['nik', 'Гора... разговаривает? После белочки уже не удивляюсь.'], ['gora', 'ОДИННАДЦАТЬ ЧАСОВ ВЕЧЕРА! У меня режим! У меня лавины по расписанию!'], ['nik', 'Аркадьевна, один аккорд. Ну максимум три.']], win: [['gora', 'Стоп. Стоп-стоп-стоп.'], ['gora', '...А «Ой, то не вечер» знаете?'], ['nik', 'Аркадьевна! Обижаете. В какой тональности?'], ['gora', 'В соседской! Я эти двести миллионов лет ТИХО сидела!'], ['sloth', 'О, шорты пришли. Мы тут на бабушке загораем.'], ['gora', 'Зови всех. Тихий час ОТМЕНЯЕТСЯ!']] },
};
const POWERS = { slam: ['Каска Валерия', 'В прыжке жми ВНИЗ: удар оземь ломает треснувшие полы'], dbl: ['Крылья Нетопыря', 'Второй прыжок прямо в воздухе'], wall: ['Ледорубы', 'Прижмись к стене и прыгай: полезешь куда угодно'], dash: ['Кроссовки Белочки', '[Shift] рывок. Сквозь врагов можно'], solo: ['Медиатор-молния', 'Держи [X] и отпусти: соло летит далеко'] };
