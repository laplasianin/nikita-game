// Рок-гараж: песни на выбор, открыт с самого начала. Рекорды хранятся отдельно от прохождения.
// Четыре песни сочинены для игры, две — классика, давно перешедшая в общественное достояние (Григ, Бетховен).
(() => {
  const R = 'r.16', twice = a => [...a, ...a];
  const volt = ['A4.4 r.2 C5.2 D5.4 C5.2 A4.2', 'E5.4 D5.2 C5.2 A4.8', 'D5.4 F#5.2 A5.2 F#5.4 D5.4', 'E5.2 E5.2 C5.2 D5.2 A4.8', 'G5.4 B5.2 G5.2 D5.4 B4.4', 'F#5.2 A5.2 F#5.2 D5.2 A5.8', 'A5.4 G5.2 E5.2 D5.2 C5.2 A4.4', 'B4.4 E5.4 G#5.4 r.4'];
  const smoke = ['D5.2 D5.2 A5.4 G5.2 F5.2 D5.4', 'C5.4 F5.2 A5.2 C6.4 A5.4', 'G5.2 G5.2 E5.4 C5.2 E5.2 G5.4', 'B5.4 A5.2 G5.2 D5.8', 'D5.2 D5.2 A5.4 C6.2 A5.2 F5.4', 'A5.4 C6.2 A5.2 F5.4 C5.4', 'E5.2 G5.2 C6.4 G5.2 E5.2 C5.4', 'C#5.4 E5.4 A5.4 r.4'];
  const king = ['B4.2 C#5.2 D5.2 E5.2 F#5.2 D5.2 F#5.4', 'F5.2 C#5.2 F5.4 E5.2 C5.2 E5.4', 'B4.2 C#5.2 D5.2 E5.2 F#5.2 D5.2 F#5.2 B5.2', 'A5.2 F#5.2 D5.2 F#5.2 A5.8'];
  const king2 = ['F#5.2 G#5.2 A#5.2 B5.2 C#6.2 A#5.2 C#6.4', 'D6.2 A#5.2 D6.4 C#6.2 A#5.2 C#6.4', 'F#5.2 G#5.2 A#5.2 B5.2 C#6.2 A#5.2 C#6.4', 'D6.2 A#5.2 D6.4 C#6.8'];
  const odeA = ['F#5.4 F#5.4 G5.4 A5.4', 'A5.4 G5.4 F#5.4 E5.4', 'D5.4 D5.4 E5.4 F#5.4'], odeEnd = 'E5.6 D5.2 D5.8';
  const ode = [...odeA, 'F#5.6 E5.2 E5.8', ...odeA, odeEnd, 'E5.4 E5.4 F#5.4 D5.4', 'E5.4 F#5.2 G5.2 F#5.4 D5.4', 'E5.4 F#5.2 G5.2 F#5.4 E5.4', 'D5.4 E5.4 A4.8', ...odeA, odeEnd], odeCh = 'D A D A D A D D A D A A D A D D';
  const four = 'K.h.S.h.K.h.S.h.', fill = 'K.h.S.h.K.S.SSSS';
  const add = (k, s) => Sound.add(k, { lead: true, ...s, mel: [R, R, ...s.mel] });
  add('g_fog', { bpm: 76, style: 'organ', drums: ['K...h...S...h...', 'K...h...S.h.h.S.'], ch: 'Bm Bm Bm A G F# Bm A Em F# G D Em F# G A Bm Bm', mel: ['F#5.6 E5.2 D5.4 B4.4', 'C#5.4 E5.4 A5.6 G5.2', 'G5.6 F#5.2 D5.4 B4.4', 'C#5.4 A#4.4 F#4.4 C#5.4', 'D5.4 F#5.4 B5.6 A5.2', 'A5.4 E5.4 C#5.8', 'E5.4 G5.4 B5.4 G5.4', 'F#5.6 E5.2 C#5.8', 'D5.2 G5.2 B5.4 A5.2 G5.2 D5.4', 'F#5.4 A5.4 D6.6 C#6.2', 'B5.6 G5.2 E5.4 G5.4', 'A#5.4 C#6.4 F#5.8', 'B5.4 D6.4 B5.2 A5.2 G5.4', 'A5.4 C#6.4 E6.4 C#6.4', 'D6.6 C#6.2 B5.4 F#5.4', 'B5.12 r.4'] });
  add('g_volt', { bpm: 122, style: 'power', gtr: 'X.....X.X...X...', drums: ['K.h.S.h.K.K.S.h.', fill], ch: 'A A A A D A G D A E A A D D G D A A A A D A G D A E A', mel: [...volt, 'A5.2 C6.2 D6.4 C6.2 A5.2 G5.4', 'E5.2 G5.2 A5.4 E5.8', 'D6.4 A5.2 F#5.2 A5.4 D5.4', 'F#5.2 A5.2 D6.2 A5.2 F#5.8', 'G5.2 B5.2 D6.4 B5.2 G5.2 D5.4', 'A5.4 F#5.4 D5.2 F#5.2 A5.4', 'E6.4 C6.2 A5.2 G5.2 E5.2 D5.2 C5.2', 'A4.4 r.4 A5.8', ...volt, 'A4.4 E5.4 A5.8'] });
  add('g_smoke', { bpm: 114, style: 'power', organ: 1, gtr: 'X..X..X.X..X..X.', drums: [four, fill], ch: 'Dm Dm Dm F C G Dm F C A Bb C Dm Dm Bb C A A Dm F C G Dm F C A Dm', mel: [...smoke, 'D6.4 Bb5.2 F5.2 D5.4 F5.4', 'E5.2 G5.2 C6.2 G5.2 E6.4 C6.4', 'D6.2 C6.2 A5.2 F5.2 D5.4 F5.4', 'A5.6 G5.2 F5.4 D5.4', 'Bb5.2 D6.2 F6.4 D6.2 Bb5.2 F5.4', 'G5.4 C6.4 E6.4 C6.4', 'C#6.2 A5.2 E5.2 A5.2 C#6.4 E6.4', 'A5.8 r.8', ...smoke, 'D5.4 A5.4 D6.8'] });
  add('g_stair', { bpm: 88, style: 'arp', heavy: 10, gtr: 'X...X.X.X...X.X.', drums: ['K.......h.......', 'K...h...h...h.h.'], drums2: [four, fill], ch: 'Em Em Em C G D Em Am C B7 Em D C D Em C D Em', mel: ['E5.4 G5.4 B5.4 G5.4', 'C5.4 E5.4 G5.6 E5.2', 'D5.4 G5.4 B5.6 A5.2', 'A5.4 F#5.4 D5.8', 'B5.4 G5.2 F#5.2 E5.4 B4.4', 'C5.4 E5.4 A5.6 G5.2', 'G5.4 E5.4 C5.4 E5.4', 'D#5.4 F#5.4 B5.8', 'E6.4 B5.2 G5.2 E5.2 G5.2 B5.4', 'D6.4 A5.2 F#5.2 D5.2 F#5.2 A5.4', 'C6.4 G5.2 E5.2 C5.2 E5.2 G5.4', 'D6.4 C6.2 A5.2 F#5.4 A5.4', 'B5.2 E6.2 B5.2 G5.2 E5.4 G5.4', 'C6.2 E6.2 C6.2 G5.2 E5.4 G5.4', 'A5.2 D6.2 A5.2 F#5.2 D6.4 F#5.4', 'E5.4 B5.4 E6.8'] });
  add('g_king', { bpm: 138, style: 'power', gtr: 'X.x.X.x.X.x.X.x.', drums: [four, fill], ch: 'Bm Bm ' + 'Bm Bm Bm Bm '.repeat(2) + 'F# F# F# F# '.repeat(2) + 'Bm Bm Bm Bm '.repeat(2) + 'Bm', mel: [...twice(king), ...twice(king2), ...twice(king), 'B5.4 F#5.4 B4.8'] });
  add('g_ode', { bpm: 164, style: 'power', gtr: 'X.X.X.X.X.X.X.X.', drums: ['K.S.K.S.K.S.K.S.', 'K.S.K.S.K.S.SSSS'], ch: 'D D ' + odeCh + ' ' + odeCh, mel: twice(ode) });

  // Уровни сложности: что играешь сам (остальные ноты берёт на себя группа), окно попадания в секундах
  const DIFF = [
    { n: 'Полегче', win: .18, mine: e => e.t % 8 === 0 || (e.t % 4 === 0 && e.l >= 6) },
    { n: 'Нормально', win: .15, mine: e => e.t % 4 === 0 },
    { n: 'Все ноты', win: .13, mine: () => true },
  ];
  const SONGS = [
    { k: 'g_ode', n: 'Ода к радости', by: 'Бетховен, панк-версия', d: 'Мелодию знает каждый. Бетховен глухой, так что жаловаться не будет.', back: 'dawn' },
    { k: 'g_fog', n: 'Туман над стеной', by: 'в духе Pink Floyd', d: 'Медленно и печально. Козёл смотрит вдаль и всё понимает.', back: 'night' },
    { k: 'g_stair', n: 'Лестница на Эльбрус', by: 'в духе Led Zeppelin', d: 'Начинается тихо, а потом кто-то включает усилитель.', back: 'ice' },
    { k: 'g_smoke', n: 'Дым над мангалом', by: 'в духе Deep Purple', d: 'Орган, гитара и шашлык. Соседи уже знают слова.', back: 'forest' },
    { k: 'g_volt', n: 'Двести двадцать', by: 'в духе AC/DC', d: 'Три аккорда, шорты и розетка. Больше ничего не нужно.', back: 'meadow' },
    { k: 'g_king', n: 'В пещере горного короля', by: 'Григ, метал-версия', d: 'Написано про троллей, но ежи тоже довольны.', back: 'cave' },
  ];
  const KEY = 'nikita-garage'; let rec = {}; try { rec = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* без сохранений */ }
  const best = (s, d) => rec[s.k + d] || 0, stars = p => MINIS.rock.goals.filter(q => p >= q).length;

  const Club = {
    sel: 0, d: 0, SONGS, DIFF, best,
    enter() { Mini.club = null; G.w = null; G.dlg = []; G.cut = false; this.t = 0; Sound.layer(9); Sound.setDrunk(0); this.listen(); },
    listen() { Sound.play(SONGS[this.sel].k); }, // без игрока песня звучит целиком: можно послушать, прежде чем играть
    game() { const s = SONGS[this.sel], q = DIFF[this.d]; return Object.assign(Object.create(MINIS.rock), { name: s.n, song: s.k, back: s.back, full: 1, win: q.win, mine: q.mine, key: s.k + this.d }); },
    done(g, score) { const was = rec[g.key] || 0; rec[g.key] = Math.max(was, score); try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { /* без сохранений */ } return score > was; },
    pick(i) { this.sel = (i + SONGS.length) % SONGS.length; Sound.sfx.menu(); this.listen(); },
    diff(i) { this.d = clamp(i, 0, 2); Sound.sfx.menu(); },
    go() { Sound.sfx.fire(); goto(Mini, 'garage', this.game()); },
    tap(x, y) { if (y > 226) { if (x > 300) hit.esc = 1; else hit.ok = 1; return; } if (y > 196) { this.diff(Math.floor((x - 30) / 140)); return; } const i = Math.floor((y - 44) / 17); if (i >= 0 && i < SONGS.length) { if (i === this.sel) hit.ok = 1; else this.pick(i); } },
    update() { this.t++; if (hit.esc) return goto(Title); if (hit.up) this.pick(this.sel - 1); if (hit.d) this.pick(this.sel + 1); if (hit.l) this.diff(this.d - 1); if (hit.r) this.diff(this.d + 1); if (this.t > 10 && (hit.ok || hit.j || hit.x)) this.go(); },
    draw() {
      const b = Sound.beat(), cur = SONGS[this.sel]; drawBack(cur.back, 60 + frame * .2, 0, frame); c.fillStyle = 'rgba(12,10,16,.62)'; c.fillRect(0, 0, VW, VH);
      text(c, 'РОК-ГАРАЖ', 240, 12, '#ffd84a', { align: 'center', scale: 2, line: INK });
      SONGS.forEach((s, i) => { const y = 44 + i * 17, on = i === this.sel; if (on) { c.fillStyle = INK; c.fillRect(22, y - 1, 436, 17); c.fillStyle = '#e8417a'; c.fillRect(23, y, 434, 15); } text(c, s.n, 32, y + 4, on ? '#ffffff' : '#c6b8e8'); const p = best(s, this.d), n = stars(p); if (p) text(c, p + '%', 396, y + 4, on ? '#ffe9b8' : '#8a84a8', { align: 'right' }); for (let q = 0; q < 3; q++) text(c, '★', 408 + q * 14, y + 4, q < n ? '#ffd84a' : on ? '#8a2450' : '#4a4468'); });
      text(c, cur.by, 32, 154, '#5fe0e8'); wrap(cur.d, 42).forEach((l, i) => text(c, l, 32, 168 + i * 11, '#fff4dc'));
      img(c, danceOf('goat', b), 396, 192); drawHeroAt(c, 's', 12 + Math.floor(b * 2) % 4, 432, 193, true, shortsK());
      DIFF.forEach((q, i) => { const x = 30 + i * 142, on = i === this.d; c.fillStyle = INK; c.fillRect(x, 199, 136, 19); c.fillStyle = on ? '#2f7a46' : '#3a3450'; c.fillRect(x + 1, 200, 134, 17); text(c, q.n, x + 68, 205, on ? '#ffffff' : '#a8a4c0', { align: 'center' }); });
      if (TOUCH) { text(c, keys('ENTER играть'), 32, 236, '#a8e85c', { line: INK }); text(c, 'Назад', 448, 236, '#ffe9b8', { align: 'right', line: INK }); } else { text(c, 'ENTER играть', 32, 232, '#a8e85c', { line: INK }); text(c, 'ESC назад', 448, 232, '#ffe9b8', { align: 'right', line: INK }); text(c, '↑ ↓ песня   ← → сложность', 240, 250, '#c6b8e8', { align: 'center', line: INK }); }
    },
  };
  window.Club = Club;
})();
