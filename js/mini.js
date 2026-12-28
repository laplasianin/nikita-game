// Мини-уровни между большими: необязательные, короткие, у каждого своя механика. Прохождение не блокируют.
const LANE = ['l', 'd', 'up', 'r'], LANE_CH = ['←', '↓', '↑', '→'], LANE_COL = ['#ff5f8f', '#4ac8f0', '#a8e85c', '#ffd84a'];
const QSLP = { KeyQ: 'l', KeyS: 'd', KeyL: 'up', KeyP: 'r' }, LANE_KEY = ['Q', 'S', 'L', 'P']; // по два пальца на руку; стрелки тоже работают
const lanesHit = () => LANE.map((k, i) => hit[k] || (i === 2 && hit.j) ? i : -1).filter(i => i >= 0); // ПРОБЕЛ и кнопка ↑ на телефоне — тоже «вверх»
function arrowBox(x, y, lane, { ghost, s = 1, dim, ch = LANE_CH } = {}) {
  const w = 24 * s, h = 18 * s, col = LANE_COL[lane]; x = Math.round(x - w / 2); y = Math.round(y - h / 2);
  c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = ghost ? '#3a3450' : dim ? '#6a6480' : col; c.fillRect(x, y, w, h); if (!ghost && !dim) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x, y, w, 2 * s); }
  text(c, ch[lane], x + w / 2, y + h / 2 - 4 * s, ghost ? col : INK, { align: 'center', scale: s });
}
function floorTiles(theme, y0 = 236, cam = 0) { const ts = ART.tiles[theme], o = Math.floor(cam / 16); for (let i = 0; i < 32; i++) for (let y = 0; y0 + y * 16 < VH; y++) c.drawImage(ts[y ? 15 : 14][((i + o) * 3 + y) & 3], (i + o) * 16 - Math.round(cam), y0 + y * 16); }
const hopY = (b, ph = 0) => Math.round(Math.abs(Math.sin((b + ph) * Math.PI)) * 5);
const danceOf = (k, b) => (k === 'sloth' ? ART.sloth : ART[k].dance)[Math.floor(b) & 1];
// Общий судья ритма: notes [{b, lane, st}], st: 0 ждёт, 1 попал, 2 мимо
const Judge = {
  press(m, b, lane, win) { let best = null; for (const n of m.notes) if (!n.st && Math.abs(n.b - b) < win && (!best || Math.abs(n.b - b) < Math.abs(best.b - b)) && (n.lane === lane || !best)) best = n; const same = m.notes.find(n => !n.st && n.lane === lane && Math.abs(n.b - b) < win); best = same || best; if (!best) return null; best.st = best.lane === lane ? 1 : 2; best.at = frame; return best; },
  late(m, b, win) { let k = 0; for (const n of m.notes) if (!n.st && b - n.b > win) { n.st = 2; k++; } return k; },
  pct(m) { return Math.max(0, Math.round((m.hits - m.extra * .25) / m.notes.length * 100)); },
};

const MINIS = {
  // Перекличка: друг играет такт, ты повторяешь следующий
  jam: {
    name: 'Джем у костра', after: 'm1', song: 'jam', unit: '%', goals: [40, 65, 88], who: 'boris', line: 'Покажу рифф, а ты повтори. Собьёшься, сделаем вид, что это джаз.',
    how: ['Слушай такт, потом повтори его стрелками', 'Нажимай в том же ритме, что и друг', 'Дальше стрелки прячутся: играй по памяти'],
    riffs: [['Проба пера', 'l...r...', 'goat'], ['Козлиная рысь', 'l.r.l.r.', 'goat'], ['Ленивый блюз', 'd.d.u...', 'sloth'], ['Лесенка в палатку', 'l.d.u.r.', 'sloth'], ['Ежовый панк', 'r.ru..l.', 'ezh'], ['Тихий час наоборот', 'd.udu...', 'dush'], ['Два шага до рассола', 'll..r.d.', 'ezh'], ['Соседи, простите', 'l.d.uurr', 'dush']],
    init(m) { m.notes = []; m.hits = m.extra = 0; this.riffs.forEach(([, s], r) => [...s].forEach((ch, i) => { if (ch !== '.') m.notes.push({ b: 8 + r * 8 + i / 2, r, i, lane: 'ldur'.indexOf(ch), st: 0 }); })); m.last = -1; m.str = 0; },
    update(m, b, w) {
      if (m.str) m.str--; if (m.lead) m.lead--; const q = b - 4, r = Math.floor(q / 8), slot = Math.floor((q - r * 8) * 2), id = r * 16 + slot;
      if (q >= 0 && r < 8 && slot < 8 && id !== m.last) { m.last = id; const ch = this.riffs[r][1][slot]; if (ch !== '.') { const l = 'ldur'.indexOf(ch); Sound.lead(l, 0); m.lead = 14; m.pop = { l, t: 0 }; w.parts.push({ x: 340, y: 170, vx: .3, vy: -.9, g: 0, note: 1, c: LANE_COL[l], t: 0, life: 50 }); } }
      if (m.pop) m.pop.t++; for (const l of lanesHit()) { const n = Judge.press(m, b, l, .34); m.str = 18; m.sn = (m.sn || 0) + 1; if (n && n.st === 1) { m.hits++; Sound.lead(l, 1); burst(w, 88 + n.i * 40, 60, 8, [LANE_COL[l], '#ffffff'], 1.8); } else { Sound.sfx.clank(); if (!n && q > 2) m.extra++; } }
      Judge.late(m, b, .34); m.score = Judge.pct(m);
      const rr = Math.floor((b - 12) / 8); if (rr >= 0 && rr < 8 && m.sung !== rr && b - 12 - rr * 8 > .4) { m.sung = rr; const a = m.notes.filter(n => n.r === rr), k = a.filter(n => n.st === 1).length; float(w, 130, 140, k === a.length ? 'Чисто!' : k > a.length / 2 ? 'Почти!' : 'Это джаз!', k === a.length ? '#ffd84a' : '#ffffff', 60); if (k === a.length) { Sound.sfx.charm(); burst(w, 130, 160, 20, ['#ffd84a', '#ff6fa0'], 2.6); } }
      if (b > 4 + 64 + 1) m.over = 1;
    },
    draw(m, b) {
      drawBack('forest', 40, 0, frame); floorTiles('forest'); img(c, ART.tent, 62, 238); img(c, ART.pine[0], 20, 238); img(c, ART.pine[1], 458, 238); c.fillStyle = 'rgba(20,10,50,.38)'; c.fillRect(0, 0, VW, VH); const g = 60 + Math.sin(frame / 9) * 5; c.fillStyle = 'rgba(255,170,60,.13)'; for (const k of [1.7, 1.3, .9]) { c.beginPath(); c.ellipse(236, 226, g * k * 1.5, g * k, 0, 0, 7); c.fill(); }
      const q = b - 4, r = clamp(Math.floor(q / 8), 0, 7), ans = q - r * 8 >= 4, [name, s, who] = this.riffs[r];
      [['goat', 340], ['sloth', 384], ['ezh', 296], ['dush', 426]].forEach(([k, x], i) => { const me = k === who; img(c, danceOf(k, b + i), x, 238 - (me && m.lead ? 9 : hopY(b, i * .3) >> (me ? 0 : 1)), true); if (me && !ans && q >= 0) text(c, '♪', x - 4, 172 + hopY(b), '#ffd84a', { line: INK }); });
      img(c, ART.fire[1 + ((frame >> 3) & 1)], 236, 240); drawHeroAt(c, 'b', m.str ? 12 + m.sn % 4 : 12, 130, 238, false, shortsK());
      c.fillStyle = INK; c.fillRect(60, 32, 360, 58); c.fillStyle = ans ? '#4a2458' : '#24304c'; c.fillRect(62, 34, 356, 54); text(c, q < 0 ? 'Приготовься...' : ans ? 'Повторяй!' : 'Слушай!', 70, 38, ans ? '#ffd84a' : '#8accee'); text(c, name, 410, 38, '#ffffff', { align: 'right' });
      if (q >= -1) for (let i = 0; i < 8; i++) { const x = 88 + i * 40 + 3, ch = s[i], l = 'ldur'.indexOf(ch), n = m.notes.find(z => z.r === r && z.i === i); c.fillStyle = i % 2 ? '#3a3450' : '#6a6480'; c.fillRect(x - 1, 74, 3, i % 2 ? 4 : 8); if (l < 0) continue; if (!ans) { if ((q - r * 8) * 2 >= i) arrowBox(x, 64, l); } else if (n.st === 1) arrowBox(x, 64 - Math.max(0, 6 - (frame - n.at)), l); else if (n.st === 2) { arrowBox(x, 64, l, { dim: 1 }); } else if (r < 4) arrowBox(x, 64, l, { ghost: 1 }); else { c.fillStyle = '#3a3450'; c.fillRect(x - 12, 55, 24, 18); text(c, '?', x, 60, '#c6b8e8', { align: 'center' }); } }
      if (q >= 0) { const x = 91 + ((q - r * 8) % 4) * 80; c.fillStyle = ans ? '#ffd84a' : '#8accee'; c.fillRect(Math.round(x) - 1, 50, 2, 34); } else text(c, String(Math.min(4, Math.floor(b) + 1)), 240, 58, '#ffd84a', { align: 'center', scale: 2 });
      for (let i = 0; i < 8; i++) { c.fillStyle = INK; c.fillRect(197 + i * 11, 95, 9, 6); c.fillStyle = i < r ? '#a8e85c' : i === r ? '#ffd84a' : '#5a5470'; c.fillRect(198 + i * 11, 96, 7, 4); }
    },
  },

  // Ленивцы падают с веток, башня на голове растёт
  fall: {
    name: 'Ленивцепад', after: 'valera', song: 'meadow', unit: '', goals: [20, 45, 80], who: 'sloth', line: 'Мы тут на ветке висели. Ветка кончилась. Лови!', time: 3000,
    how: ['← → бегай и лови ленивцев головой', 'Относи башню в палатку или к костру: чем выше, тем больше очков', 'Ёж рушит башню. Медиатор: +2'],
    init(m) { Object.assign(m, { x: 240, v: 0, st: [], items: [], beat: -1, n: 0, lean: 0, lv: 0, walk: 0, hurt: 0, left: this.time }); },
    update(m, b, w) {
      m.left--; if (m.hurt) m.hurt--; const slow = 1 - Math.min(10, m.st.length) * .035, dir = m.hurt > 30 ? 0 : (held.r ? 1 : 0) - (held.l ? 1 : 0), v0 = m.v; m.v = lerp(m.v, dir * 3.7 * slow, .24); m.x = clamp(m.x + m.v, 20, 460); m.walk += Math.abs(m.v) * .09; if (dir) m.face = dir;
      m.lv += -(m.v - v0) * .5 - m.lean * .07; m.lv *= .9; m.lean = clamp(m.lean + m.lv, -5, 5);
      const k = Math.floor(b), hard = 1 - m.left / this.time; if (k !== m.beat && m.left > 150) { m.beat = k; if (k % (hard < .25 ? 2 : 1) === 0 || rnd(k) < hard) { const i = m.n++, z = rnd(i + 5), near_ = clamp(m.x + (rnd(i * 3 + 1) - .5) * 340, 70, 410); m.items.push({ x: Math.round(near_), y: 56, vy: 0, t: 0, ph: i, k: z < .16 + hard * .16 && i > 3 ? 'ezh' : z > .9 ? 'pick' : 'sloth', hang: Math.round(50 - hard * 16) }); } }
      const top = 236 - 46 - m.st.length * 10;
      for (const q of m.items) {
        q.t++; if (q.t < q.hang) continue; if (q.t === q.hang) for (let i = 0; i < 5; i++) w.parts.push({ x: q.x + i * 4 - 8, y: 42, vx: 0, vy: .5, g: .04, c: '#6ab04c', t: 0, life: 40, s: 2 });
        if (q.run) { q.x += q.run * 3; q.dead = q.x < -20 || q.x > 500; continue; } q.vy = Math.min(q.vy + .07, q.k === 'sloth' ? 2 + hard * 1.1 : 2.8 + hard); q.y += q.vy; if (q.k === 'sloth') q.x += Math.sin(q.t / 16 + q.ph) * .7;
        const hx = m.x + m.lean * m.st.length * .5, touch = Math.abs(q.x - (q.y < 190 ? hx : m.x)) < (q.k === 'ezh' ? 17 : 23) && q.y > top - 2 && q.y < 238;
        if (touch && q.k === 'pick') { q.dead = 1; m.score += 2; Sound.sfx.item(); float(w, q.x, q.y - 10, '+2', '#ffd84a', 40); }
        else if (touch && q.k === 'ezh' && !m.hurt) { q.run = q.x < 240 ? -1 : 1; q.y = 236; Sound.sfx.hurt(); w.shake = 7; m.hurt = 60; for (const [i] of m.st.entries()) m.items.push({ k: 'sloth', x: m.x, y: 236, t: 99, hang: 0, vy: 0, ph: i, run: i & 1 ? 1.1 + i * .1 : -1.1 - i * .1 }); if (m.st.length) float(w, m.x, top, 'Разбежались!', '#ff9a9a', 60); m.st = []; }
        else if (touch && q.k === 'sloth' && m.st.length < 10 && !m.hurt) { q.dead = 1; m.st.push(q.ph); m.lv += (q.x - hx) * .03; Sound.sfx.pick(m.st.length); burst(w, q.x, q.y, 6, ['#8fc4f0', '#ffffff'], 1.5); if (m.st.length === 10) float(w, m.x, top - 14, 'Полна голова!', '#ffd84a', 60); }
        else if (q.y >= 236) { q.y = 236; q.run = q.x < 240 ? -1 : 1; if (q.k === 'pick') q.dead = 1; else if (q.k === 'sloth') Sound.sfx.pop(); }
      }
      m.items = m.items.filter(q => !q.dead);
      if (m.st.length && (m.x < 72 || m.x > 408)) { const n = m.st.length, p = n + Math.floor(n * (n - 1) / 4); m.score += p; m.st = []; Sound.sfx.sloth(); if (n > 5) Sound.sfx.win(); float(w, m.x < 240 ? 60 : 420, 176, '+' + p, '#ffd84a', 70); burst(w, m.x, 200, 8 + n * 4, ['#8fc4f0', '#ffd84a', '#ff9ac8'], 2.6); }
      if (m.left <= 0) m.over = 1;
    },
    draw(m, b) {
      drawBack('forest', 120, 0, frame); floorTiles('forest'); c.fillStyle = '#4a2c1c'; c.fillRect(0, 34, VW, 7); c.fillStyle = '#6e4427'; c.fillRect(0, 34, VW, 3); for (let i = 0; i < 24; i++) { c.fillStyle = i & 1 ? '#2f7a46' : '#4c9a50'; c.fillRect(i * 21 - 4, 24 + (i * 7) % 8, 24, 13); }
      img(c, ART.tent, 40, 238); img(c, ART.fire[1 + ((frame >> 3) & 1)], 440, 240); for (const x of [40, 440]) if (m.st.length) text(c, '↓', x, 168 + hopY(b), '#ffd84a', { align: 'center', line: INK, scale: 2 });
      for (const q of m.items) { const sh = q.t < q.hang ? Math.round(Math.sin(q.t * .9) * (q.t > q.hang - 22 ? 2 : 0)) : 0, y = q.t < q.hang ? 66 : q.y; if (q.t >= q.hang && !q.run) { c.fillStyle = 'rgba(12,10,16,.3)'; c.fillRect(Math.round(q.x) - 9, 236, 18, 2); } img(c, q.k === 'pick' ? ART.pick[(frame >> 3) & 3] : q.k === 'ezh' ? ART.ezh.roll[(q.t >> 2) % 3] : ART.sloth[(q.t >> 3) & 1], q.x + sh, y, q.run < 0); }
      const f = m.hurt > 30 ? 11 : Math.abs(m.v) > .5 ? 4 + (Math.floor(m.walk) & 3) : 0; if (!(m.hurt && frame & 4)) drawHeroAt(c, 's', f, m.x, 238, m.face < 0, shortsK()); m.st.forEach((q, i) => img(c, ART.sloth[(Math.floor(b) + i) & 1], m.x + m.lean * (i + 1) * .5 + Math.sin(frame / 12 + i) * i * .25, 238 - 42 - i * 10, i & 1));
      clockHud(m);
    },
  },

  // Концерт: мелодию песни играешь ты, группа подключается, когда попадаешь
  rock: {
    name: 'Козлиный рок', after: 'c2', qslp: 1, ch: matchMedia('(pointer:coarse)').matches ? LANE_CH : LANE_KEY, song: 'rock', unit: '%', goals: [40, 65, 88], who: 'dj', line: 'Живой звук? Ну-ну. Мелодия на тебе. Промажешь, будет тишина. Неловкая.',
    how: [matchMedia('(pointer:coarse)').matches ? 'Жми стрелку, когда нота дойдёт до линии' : 'Жми Q S L P, когда нота дойдёт до линии', 'Мелодию играешь ты: промах, и она молчит', 'Серия без ошибок приводит в группу бас и клавиши'],
    init(m) {
      const S = Sound.SONGS[this.song]; m.notes = []; m.hits = m.extra = m.combo = m.max = 0; m.crowd = 0;
      S.bars.forEach((bar, k) => { const ns = bar.filter(e => e.n), u = [...new Set(ns.map(e => e.n))].sort((a, z) => a - z); for (const e of ns) { e.auto = this.mine ? !this.mine(e) : k < 6 && e.t % 4 !== 0; if (!e.auto) m.notes.push({ b: k * 4 + e.t / 4, lane: u.length < 2 ? 1 : Math.round(u.indexOf(e.n) * 3 / (u.length - 1)), n: e.n, len: e.l, st: 0 }); } }); m.end = S.bars.length * 4;
    },
    update(m, b, w) {
      if (m.str) m.str--; const bpm = Sound.SONGS[this.song].bpm, win = (this.win || .13) * bpm / 60; for (const l of lanesHit()) { const n = Judge.press(m, b, l, win); m.str = 16; m.sn = (m.sn || 0) + 1; m.flash = [l, frame]; if (n && n.st === 1) { m.hits++; m.combo++; m.max = Math.max(m.max, m.combo); const top = Math.abs(n.b - b) < win * .45; Sound.lead(n.n, this.full ? 3 : 2, n.len * 15 / bpm); burst(w, 180 + l * 40, 212, top ? 14 : 7, [LANE_COL[l], '#ffffff'], top ? 2.8 : 1.8); if (top) m.top = frame; if ([10, 25, 45].includes(m.combo)) { float(w, 392, 120, (this.full ? ['Качает!', 'Соседи стучат в такт!', 'СТАДИОН ТВОЙ!'] : ['Бас вошёл!', 'Клавиши вошли!', 'ВСЯ ГРУППА!'])[[10, 25, 45].indexOf(m.combo)], '#ffd84a', 80); Sound.sfx.win(); w.shake = 5; } } else { if (!n && b > 6) m.extra++; if (n || b > 6) { if (m.combo > 9) float(w, 392, 120, 'Ой...', '#ff9a9a', 50); m.combo = 0; Sound.sfx.clank(); } } }
      if (Judge.late(m, b, win)) { if (m.combo > 9) float(w, 392, 120, 'Ой...', '#ff9a9a', 50); m.combo = 0; }
      const lay = m.combo >= 45 ? 3 : m.combo >= 25 ? 2 : m.combo >= 10 ? 1 : 0; Sound.layer(this.full ? 9 : lay); m.lay = lay; m.crowd = lerp(m.crowd, .25 + lay * .25, .03); m.score = Judge.pct(m); if (b > m.end + 1) m.over = 1; if (lay === 3 && frame % 24 === 0) burst(w, rnd(frame) * VW, 40 + rnd(frame + 1) * 40, 16, ['#ffd84a', '#ff6fa0', '#5fe0e8'], 2.4, .05);
    },
    tap(m, x) { const l = Math.floor((x - 160) / 40); if (l >= 0 && l < 4) hit[LANE[l]] = 1; },
    draw(m, b) {
      const px = this.full ? clamp(6600 / Sound.SONGS[this.song].bpm, 44, 88) : 48; drawBack(this.back || 'cave', 60 + frame * .1, 0, frame); for (let i = 0; i < 4; i++) { const on = (Math.floor(b) + i) % 2, x = [40, 130, 350, 440][i]; c.globalAlpha = (.1 + m.crowd * .22) * (on ? 1 : .45); c.fillStyle = LANE_COL[(i + Math.floor(b / 4)) & 3]; c.beginPath(); c.moveTo(x, 0); const a = Math.sin(b * .8 + i) * 50; c.lineTo(x + a - 40, 200); c.lineTo(x + a + 40, 200); c.fill(); c.globalAlpha = 1; }
      c.fillStyle = INK; c.fillRect(0, 196, VW, 74); c.fillStyle = '#5a3a6c'; c.fillRect(0, 198, VW, 8); img(c, ART.amp[b % 1 < .3 ? 1 : 0], 26, 198); img(c, ART.amp[b % 1 < .3 ? 1 : 0], 454, 198);
      drawHeroAt(c, 'b', m.str ? 12 + m.sn % 4 : 12, 88, 199, false, shortsK()); [['goat', 356, 0], ['ezh', 390, 1], ['bat', 424, 2]].forEach(([k, x, need]) => { const on = this.full || (m.lay || 0) > need; c.globalAlpha = on ? 1 : .35; img(c, danceOf(k, on ? b * 2 : 0), x, 198 - (on ? hopY(b, need * .3) : 0) - (k === 'bat' ? 20 : 0), true); c.globalAlpha = 1; });
      for (let i = 0; i < 17; i++) { const k = ['goat', 'babka', 'dush', 'ezh', 'sloth', 'muh'][i % 6]; img(c, danceOf(k, b + i), 8 + i * 29, 284 - Math.round(hopY(b, rnd(i)) * (.4 + m.crowd * 2)), i & 1); }
      c.fillStyle = 'rgba(12,10,16,.78)'; c.fillRect(158, 0, 164, 232); for (let i = 0; i < 4; i++) { const x = 180 + i * 40; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x - 1, 0, 2, 212); const f = m.flash && m.flash[0] === i ? frame - m.flash[1] : 99; if (f < 8) { c.globalAlpha = .3 - f * .035; c.fillStyle = LANE_COL[i]; c.fillRect(x - 19, 0, 38, 212); c.globalAlpha = 1; } arrowBox(x, 212 + (f < 5 ? 2 : 0), i, { ghost: 1, ch: this.ch }); }
      for (let k = Math.ceil(b); k < b + 4.5; k++) { c.fillStyle = k % 4 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.28)'; c.fillRect(160, Math.round(212 - (k - b) * px), 160, 1); }
      for (const n of m.notes) { const y = 212 - (n.b - b) * px; if (y < -10 || n.st === 1 || y > 236) continue; arrowBox(180 + n.lane * 40, y, n.lane, { dim: n.st === 2, ch: this.ch }); }
      if (b < 8) text(c, b < 4 ? 'Приготовься...' : String(8 - Math.floor(b)), 240, 90, '#ffd84a', { align: 'center', line: INK, scale: b < 4 ? 1 : 3 }); else if (m.combo > 2) { text(c, '×' + m.combo, 88, 108, m.lay === 3 ? '#ffd84a' : '#ffffff', { align: 'center', line: INK, scale: 2 }); }
    },
  },

  // Три стола, гости наступают, пустые бутылки летят обратно
  bar: {
    name: 'Бар «У Бориса»', after: 'i1', song: 'party', unit: '', goals: [12, 24, 36], who: 'boris', line: 'Постой за стойкой минутку. Гости вежливые, пока не хотят пить.', time: 3300, hp: 4, Y: [98, 158, 218],
    how: ['↑ ↓ выбрать стол, [X] пустить бутылку', 'Не подпускай гостей к стойке и не бросай впустую', 'Пустые бутылки возвращаются: лови их у своего стола'],
    init(m) { Object.assign(m, { ln: 1, g: [], bt: [], cd: 0, next: 20, n: 0, left: this.time, hp: this.hp, y: 158, thr: 0 }); },
    lose(m, w, x, y, s) { m.hp--; m.inv = 50; w.shake = 8; Sound.sfx.hurt(); float(w, x, y, s, '#ff9a9a', 70); burst(w, clamp(x, 20, 440), y, 14, ['#3a8a5c', '#a8e85c', '#ffffff'], 2.4); if (m.hp <= 0) m.over = 1; },
    tap(m, x, y) { const l = this.Y.findIndex(q => y > q - 48 && y < q + 12); if (l >= 0) { m.ln = l; hit.x = 1; } },
    update(m, b, w) {
      m.left--; if (m.inv) m.inv--; if (m.cd) m.cd--; if (m.thr) m.thr--; const hard = 1 - m.left / this.time, up = hit.up || (TOUCH && hit.j); if (up) m.ln = (m.ln + 2) % 3; if (hit.d) m.ln = (m.ln + 1) % 3; if (up || hit.d) Sound.sfx.menu(); m.y = lerp(m.y, this.Y[m.ln], .4);
      if ((hit.x || hit.ok || (!TOUCH && hit.j)) && !m.cd) { m.cd = 12; m.thr = 14; m.bt.push({ ln: m.ln, x: 404, v: -4.6 }); Sound.sfx.throw(); }
      if (--m.next <= 0 && m.left > 240) { const i = m.n++, cnt = m.g.filter(q => !q.bye).length; m.next = 82 - hard * 44 + rnd(i) * 26; if (cnt < 4 + hard * 6) { let ln = Math.floor(rnd(i * 7 + 3) * 3); if (i && ln === m.lastL && rnd(i + 50) < .6) ln = (ln + 1) % 3; m.lastL = ln; const k = ['goat', 'ezh', 'babka', 'dush', 'muh', 'yeti'][Math.floor(rnd(i * 5 + 2) * (hard > .4 ? 6 : 4))]; m.g.push({ ln, k, x: -16, v: (k === 'yeti' ? .42 : k === 'ezh' ? .85 : .62) * (1 + hard * .55), back: 0, wait: 0, ph: rnd(i) }); } }
      for (const q of m.bt) { q.x += q.v; q.t = (q.t || 0) + 1;
        if (q.v < 0) { const g = m.g.filter(e => e.ln === q.ln && !e.back && !e.bye && Math.abs(e.x + 12 - q.x) < 13).sort((a, z) => z.x - a.x)[0]; if (g) { q.dead = 1; g.back = 46; g.wait = 0; m.score++; Sound.sfx.item(); Sound.sfx.charm(); burst(w, g.x, this.Y[q.ln] - 24, 7, ['#ffd84a', '#ff6fa0'], 1.7); } else if (q.x < 8) { q.dead = 1; this.lose(m, w, 40, this.Y[q.ln] - 20, 'Мимо!'); } }
        else if (q.x > 404) { q.dead = 1; if (q.ln === m.ln) { m.score++; Sound.sfx.pick(5); float(w, 420, this.Y[q.ln] - 48, '+1', '#a8e85c', 36); } else this.lose(m, w, 412, this.Y[q.ln] - 20, 'Дзынь!'); } }
      m.bt = m.bt.filter(q => !q.dead);
      for (const g of m.g) { if (g.bye) { g.x -= 3; continue; } if (g.back) { g.back--; g.x -= 3; if (g.x < -10) g.bye = 1; else if (!g.back) { g.wait = 44; if (rnd(Math.round(g.x) + m.n) < .55) m.bt.push({ ln: g.ln, x: g.x + 10, v: 1.9 + hard * .7, empty: 1 }); } } else if (g.wait) g.wait--; else { g.x += g.v; if (g.x > 384) { for (const e of m.g) if (e.ln === g.ln) e.bye = 1; this.lose(m, w, 400, this.Y[g.ln] - 40, 'Где сервис?!'); } } }
      m.g = m.g.filter(g => !(g.bye && g.x < -40)); if (m.left <= 0) m.over = 1;
    },
    draw(m, b) {
      c.fillStyle = '#4a2c3c'; c.fillRect(0, 0, VW, VH); for (let y = 0; y < 17; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) & 1 ? '#54344a' : '#4e3044'; c.fillRect(x * 32 - (y & 1) * 16, y * 16, 31, 15); } for (let i = 0; i < 9; i++) { c.fillStyle = INK; c.fillRect(i * 56, 28 + (i & 1) * 2, 56, 1); c.fillStyle = LANE_COL[(i + Math.floor(b)) & 3]; c.fillRect(i * 56 + 25, 30, 6, 7); }
      this.Y.forEach((y, l) => { c.fillStyle = INK; c.fillRect(0, y - 1, 404, 17); c.fillStyle = l === m.ln ? '#d89a5c' : '#a86a3c'; c.fillRect(0, y, 403, 6); c.fillStyle = '#6e4427'; c.fillRect(0, y + 6, 403, 9); });
      c.fillStyle = INK; c.fillRect(403, 44, 60, 226); c.fillStyle = '#7a4a2c'; c.fillRect(405, 44, 56, 226); c.fillStyle = '#5a3420'; for (let y = 52; y < 270; y += 18) c.fillRect(405, y, 56, 2);
      this.Y.forEach((y, l) => { for (const g of m.g.filter(e => e.ln === l).sort((a, z) => a.x - z.x)) { const hap = g.back || g.wait || g.bye; img(c, hap ? danceOf(g.k, b * 2 + g.ph) : ART[g.k].walk ? ART[g.k].walk[(frame >> 3) % ART[g.k].walk.length] : ART[g.k].idle[(frame >> 3) & 1], g.x, y + 1 - (hap ? hopY(b * 2) : 0)); if (!hap && g.x > 270 && frame & 8) text(c, '!', g.x, y - 58, '#ff5f5f', { line: INK, align: 'center' }); } for (const q of m.bt) if (q.ln === l) { c.save(); c.translate(Math.round(q.x), y - 11); if (q.empty) { c.globalAlpha = .8; c.rotate(q.t * .12); } c.drawImage(ART.bottle, -9, -12); c.restore(); if (q.empty && q.x > 300 && l !== m.ln && frame & 8) text(c, '←', 408, y - 16, '#ffd84a', { line: INK }); } });
      if (!(m.inv && frame & 4)) drawHeroAt(c, 's', m.thr ? 9 : 0, 432, m.y + 8, true, shortsK()); for (let i = 0; i < this.hp; i++) c.drawImage(ART.heart[i < m.hp ? 0 : 1], 8 + i * 15, 8); clockHud(m, 240);
    },
  },

  // «Раз-два-три, гора, замри»
  hush: {
    name: 'Не буди Аркадьевну', after: 'belka', song: 'hush', unit: ' сек', goals: [1, 16, 26], who: 'sloth', line: 'Тсс! Она только задремала. Палатка вон там. Ветки не трогай.', time: 3600, L: 3300,
    how: ['Держи → и беги, пока гора храпит', 'Прислушалась? Отпусти сразу: по снегу скользко', 'Через ветки прыгай: хруст её будит'],
    init(m) { Object.assign(m, { x: 40, y: 0, v: 0, vy: 0, walk: 0, st: 'zz', until: 7, k: 0, left: this.time, hurt: 0, got: 0, tw: [], pk: [], cam: 0 }); for (let x = 430, i = 0; x < this.L - 160; x += 190 + rnd(i) * 150, i++) m.tw.push({ x: Math.round(x) }); for (let x = 260, i = 0; x < this.L - 80; x += 120, i++) m.pk.push({ x, y: rnd(i + 8) < .4 ? 62 : 20 }); },
    update(m, b, w) {
      m.left--; if (m.hurt) m.hurt--; const go = (s, d) => { m.st = s; m.until = b + d; m.t0 = b; }, hard = m.x / this.L;
      if (b > m.until) { m.k++; if (m.st === 'zz') { go('stir', 1.7 - hard * .4); Sound.sfx.hic(); } else if (m.st === 'stir') { if (rnd(m.k * 3) < .22 && m.k > 3) { go('zz', 2 + rnd(m.k) * 2); } else { go('up', 1.6 + rnd(m.k + 9) * 1.6); Sound.sfx.stomp(); w.shake = 5; } } else go('zz', 3 + rnd(m.k + 4) * 3.5 - hard); }
      const free = !m.hurt, dir = free ? (held.r ? 1 : 0) - (held.l ? 1 : 0) : 0; m.v = dir ? clamp(m.v + dir * .2, -2, 3.1) : m.v * .91; if (!m.hurt && Math.abs(m.v) < .08) m.v = 0; if (free && (hit.j || hit.up) && m.y === 0) { m.vy = 5.3; Sound.sfx.jump(); } m.vy -= .3; m.y = Math.max(0, m.y + m.vy); if (m.y === 0) m.vy = 0; m.x = Math.max(24, m.x + (m.hurt ? -4.2 * m.hurt / 50 : m.v)); m.walk += Math.abs(m.v) * .1;
      for (const q of m.tw) if (!q.hit && m.y < 6 && !m.hurt && Math.abs(q.x - m.x) < 11) { q.hit = 1; Sound.sfx.clank(); float(w, m.x - m.cam, 176, 'ХРУСТЬ!', '#ffd84a', 50); burst(w, m.x - m.cam, 232, 8, ['#a8703c', '#6e4427'], 1.6); if (m.st === 'zz') { go('stir', 1.4); } }
      for (const q of m.pk) if (!q.got && Math.abs(q.x - m.x) < 16 && Math.abs(q.y - m.y - 22) < 28) { q.got = 1; m.got++; Sound.sfx.pick(m.got % 12); }
      if (m.st === 'up' && b - m.t0 > .15 && !m.hurt && (Math.abs(m.v) > .45 || m.y > 0)) { m.hurt = 50; m.v = 0; m.caught = (m.caught || 0) + 1; w.shake = 14; Sound.sfx.hurt(); float(w, 240, 120, 'МОЛОДОЙ ЧЕЛОВЕК!', '#ff5f8f', 80); m.until = b + 1.6; }
      m.cam = clamp(lerp(m.cam, m.x - 150, .12), 0, this.L - VW + 60); m.score = 0; if (m.x >= this.L) { m.score = Math.floor(m.left / 60); m.over = 1; Sound.sfx.sloth(); } else if (m.left <= 0) m.over = 1;
    },
    draw(m, b) {
      const cam = m.cam; drawBack('night', cam * .5, 0, frame); const up = m.st === 'up', a = ART.gora[up ? 'angry' : m.st === 'stir' ? 'listen' : 'sing'], br = m.st === 'zz' ? Math.round(Math.sin(b * Math.PI / 2) * 3) : 0; c.drawImage(a[up ? (frame >> 3) & 1 : m.st === 'zz' && Math.sin(b * Math.PI / 2) > .3 ? 1 : 0], 115, 14 + br);
      if (m.st === 'zz') for (let i = 0; i < 3; i++) { const p = (b * .35 + i / 3) % 1; c.globalAlpha = 1 - p; text(c, 'Z', 300 + p * 60 + Math.sin(p * 9) * 6, 92 - p * 66, '#ffffff', { scale: 1 + Math.round(p * 2), line: INK }); c.globalAlpha = 1; } else if (m.st === 'stir') text(c, '?', 340, 60 - (frame >> 2 & 3), '#ffd84a', { scale: 3, line: INK }); else { c.fillStyle = 'rgba(255,40,80,.16)'; c.fillRect(0, 0, VW, VH); if (frame & 8) text(c, 'ЗАМРИ!', 240, 196, '#ffffff', { align: 'center', scale: 2, line: '#a8184a' }); }
      floorTiles('night', 236, cam); for (const q of m.pk) if (!q.got) img(c, ART.pick[(frame >> 3) & 3], q.x - cam, 232 - q.y); for (const q of m.tw) { const x = Math.round(q.x - cam); if (x < -20 || x > 500) continue; c.fillStyle = INK; c.fillRect(x - 13, 230, 26, 6); c.fillStyle = '#c08a4c'; if (q.hit) { c.fillRect(x - 12, 232, 9, 3); c.fillRect(x + 4, 231, 8, 3); } else { c.fillRect(x - 12, 231, 24, 4); c.fillRect(x - 2, 226, 3, 5); c.fillRect(x + 6, 228, 3, 3); } }
      img(c, ART.tent, this.L + 34 - cam, 238); for (let i = 0; i < 3; i++) img(c, ART.sloth[Math.floor(b + i) & 1], this.L - 26 + i * 24 - cam, 238 - hopY(b, i * .3)); const f = m.hurt ? 11 : m.y > 0 ? (m.vy > 0 ? 9 : 10) : Math.abs(m.v) > .45 ? 4 + (Math.floor(m.walk) & 3) : up ? 2 : 0; drawHeroAt(c, 's', f, m.x - cam, 238 - m.y, m.v < -.5, shortsK());
      c.fillStyle = INK; c.fillRect(120, 10, 240, 7); c.fillStyle = '#5a5470'; c.fillRect(121, 11, 238, 5); c.fillStyle = '#a8e85c'; c.fillRect(121, 11, Math.round(238 * clamp(m.x / this.L, 0, 1)), 5); clockHud(m, 60);
    },
  },
};
function clockHud(m, x = 240) { const s = Math.max(0, Math.ceil(m.left / 60)); text(c, '0:' + String(s).padStart(2, '0'), x, 10, s < 10 && frame & 16 ? '#ff5f5f' : '#ffffff', { align: 'center', line: INK, scale: 1 }); }
const MINI_AFTER = {}; for (const k in MINIS) MINI_AFTER[MINIS[k].after] = k;
const miniStars = () => Object.values(save.mini).reduce((a, b) => a + b, 0), MINI_HEART = 10;
// После уровня: новый мини-уровень предлагаем сразу, дальше он ждёт на карте
const afterLevel = id => { const k = MINI_AFTER[id]; if (k && save.mini[k] === undefined) goto(Mini, k); else goto(Map_); };

const Mini = {
  enter(id, club) { this.club = club || null; if (club) { this.id = id; this.g = club; this.paused = false; G.w = null; Sound.setDrunk(0); return this.start(); } this.id = id; this.g = MINIS[id]; this.st = 'card'; this.t = 0; this.paused = false; this.m = { score: 0 }; save.at = id; if (save.mini[id] === undefined) save.mini[id] = 0; store(); G.w = null; G.dlg = []; G.cut = false; Play.fresh = []; Play.boss = null; this.fx(); Sound.layer(9); Sound.setDrunk(0); Sound.play('title'); },
  fx() { this.w = { parts: [], floats: [], rings: [], light: 0, shake: 0 }; },
  start() { this.st = 'play'; this.t = 0; this.fx(); this.m = { score: 0 }; Sound.layer(9); Sound.play(this.g.song, true); this.b0 = Sound.beat(); this.g.init(this.m); },
  beat() { return Sound.beat() - this.b0; },
  pause(on) { if (this.st !== 'play' || this.paused === on) return; this.paused = on; this.sel = 0; Sound.pause(on); },
  finish() {
    if (this.club) { this.stars = this.g.goals.filter(q => this.m.score >= q).length; this.best = Club.done(this.g, this.m.score); this.heart = false; this.st = 'end'; this.t = 0; Sound.layer(9); Sound.play('title'); if (this.stars) Sound.sfx.win(); else Sound.sfx.bad(); return; }
    const g = this.g, n = g.goals.filter(q => this.m.score >= q).length, old = save.mini[this.id] || 0, was = miniStars(); this.stars = n; this.pay = Math.max(0, n - old) * 15 + 3 + Math.floor((this.m.got || 0) / 3); save.picks += this.pay; save.mini[this.id] = Math.max(old, n); this.heart = was < MINI_HEART && miniStars() >= MINI_HEART; store();
    this.st = 'end'; this.t = 0; Sound.layer(9); Sound.play('title'); if (n) Sound.sfx.win(); else Sound.sfx.bad();
  },
  leave() { if (this.paused) { this.paused = false; Sound.pause(false); } Sound.layer(9); goto(this.club ? Club : Map_); },
  items: ['Дальше', 'Сыграть сначала', 'На карту'],
  tap(x, y) { if (this.paused) { const i = Math.floor((y - 117) / 20); if (i >= 0 && i < 3) { this.sel = i; hit.ok = 1; } } else if (this.st === 'play') this.g.tap && this.g.tap(this.m, x, y); else if (this.st === 'end' && y > 212 && x > 240) hit.x = 1; else hit.ok = 1; },
  update() {
    if (this.paused) { if (hit.up || hit.d) { this.sel = (this.sel + (hit.d ? 1 : 2)) % 3; Sound.sfx.menu(); } if (hit.esc) return this.pause(false); if (anyOk()) { const s = this.sel; if (s === 2) return this.leave(); this.pause(false); if (s === 1) this.start(); } return; }
    this.t++; stepFx(this.w); if (this.st === 'card') { if (hit.esc) return this.leave(); if (this.t > 15 && anyOk()) { Sound.sfx.fire(); this.start(); } }
    else if (this.st === 'play') { if (hit.esc) return this.pause(true); const m = this.m; if (m.over) { if (++m.over > 50) this.finish(); } else this.g.update(m, this.beat(), this.w); }
    else if (this.t > 50) { if (hit.x) { Sound.sfx.fire(); this.start(); } else if (hit.ok || hit.j || hit.esc) this.leave(); }
  },
  star(x, y, on, s = 3) { text(c, '★', x, y, on ? '#ffd84a' : '#5a5470', { scale: s, line: INK, align: 'center' }); },
  draw() {
    const g = this.g, m = this.m, w = this.w;
    if (this.st === 'play') {
      c.save(); if (w.shake) c.translate(Math.round((Math.random() - .5) * w.shake * .5), Math.round((Math.random() - .5) * w.shake * .5)); g.draw(m, this.beat()); drawFx(w, { x: 0, y: 0 }); drawFloats(w, { x: 0, y: 0 }); c.restore();
      const n = g.goals.filter(q => m.score >= q).length; for (let i = 0; i < 3; i++) this.star(420 + i * 18, 6, i < n, 2); if (this.id !== 'hush') text(c, m.score + g.unit, 400, 10, '#ffd84a', { align: 'right', line: INK });
      if (this.paused) { c.fillStyle = 'rgba(12,10,16,.86)'; c.fillRect(0, 0, VW, VH); text(c, 'Перекур', 240, 48, '#ffd84a', { align: 'center', scale: 3 }); text(c, g.name, 240, 88, '#ff9ac0', { align: 'center' }); this.items.forEach((s, i) => text(c, (i === this.sel ? '→ ' : '') + tr(this.club && i === 2 ? 'К песням' : s), 240, 122 + i * 20, i === this.sel ? '#ffffff' : '#a8a4c0', { align: 'center' })); } return;
    }
    drawBack('dawn', frame * .3, 0, frame); c.fillStyle = 'rgba(12,10,16,.35)'; c.fillRect(0, 0, VW, VH); c.fillStyle = INK; c.fillRect(28, 16, 424, 238); c.fillStyle = '#fff4dc'; c.fillRect(30, 18, 420, 234); c.fillStyle = '#e8417a'; c.fillRect(30, 18, 420, 34); text(c, g.name, 240, 28, '#ffffff', { align: 'center', scale: 2 });
    if (this.st === 'card') {
      c.fillStyle = INK; c.fillRect(42, 62, 50, 50); portrait(g.who, 43, 63); wrap(g.line, 41).forEach((l, i) => text(c, l, 104, 68 + i * 12, '#d0386a')); let y = 124; for (const s of g.how) { text(c, '♪', 44, y, '#e8417a'); for (const l of wrap(keys(s), 47)) { text(c, l, 58, y, '#4a2c1c'); y += 11; } y += 4; }
      const n = save.mini[this.id]; for (let i = 0; i < 3; i++) { this.star(330 + i * 40, 202, i < n, 2); text(c, g.goals[i] + tr(g.unit).trim().slice(0, 1), 330 + i * 40, 220, '#8a6a5c', { align: 'center' }); } text(c, 'Мини-уровень', 44, 208, '#8a6a5c'); if (frame & 16) text(c, keys('ENTER играть'), 44, 236, '#2f7a46'); text(c, keys('ESC пропустить'), 436, 236, '#8a6a5c', { align: 'right' });
    } else {
      for (let i = 0; i < 3; i++) { const on = i < this.stars && this.t > 14 + i * 14; this.star(180 + i * 60, 70 - (on ? Math.max(0, 8 - (this.t - 14 - i * 14)) : 0), on, 5); } text(c, ['Главное, что все живы!', 'Для начала неплохо!', 'Публика просит ещё!', 'ЛЕГЕНДА!'][this.stars], 240, 126, '#d0386a', { align: 'center', scale: this.stars === 3 ? 2 : 1 });
      text(c, 'Результат: ' + m.score + g.unit, 240, 150, '#4a2c1c', { align: 'center' }); if (this.club) text(c, this.best ? 'Новый рекорд!' : 'Рекорд: ' + Club.best({ k: this.g.key }, '') + '%', 240, 172, '#a86a1c', { align: 'center' }); else { c.drawImage(ART.pick[0], 214, 163); text(c, '+' + this.pay, 232, 166, '#a86a1c'); const s = miniStars(); text(c, this.heart ? 'Сердце музыканта! Плюс одно сердце навсегда' : s >= MINI_HEART ? 'Все звёзды: ' + s + '/15' : 'Звёзд: ' + s + '. Сердце музыканта дадут за ' + MINI_HEART, 240, 190, this.heart ? '#e8303c' : '#2f7a46', { align: 'center' }); }
      text(c, keys('ENTER дальше'), 44, 236, '#2f7a46'); text(c, keys('X ещё раз'), 436, 236, '#8a6a5c', { align: 'right' }); drawFx(w, { x: 0, y: 0 });
    }
  },
};
