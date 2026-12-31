// Финальный концерт: четыре дорожки (Q S L P или четыре зоны под пальцы), шесть куплетов. Удался куплет — на сцену выходит друг со своим «инструментом»,
// не удался — концерт не прерывается, а становится смешнее. Песня m_gig, 56 тактов: 4 вступление, 6×8 куплеты, 4 кода.
// После последнего аккорда (LAST) дорожки уезжают, вся артель выходит вперёд и благодарит соседей: это кульминация, до END.
// В финале игры рядом с Никитой с первого такта играет двойник в шортах (G.dbl); в счёт куплетов он не входит.
// Мелодию играет игрок: сыгранная нота звучит гитарой, пропущенной не слышно; ноты, которых нет в партии уровня, доигрывает группа (e.auto).
Mini2.gig = (() => {
  const LV = [{ win: .2, top: .08, gap: .6, ease: .82, pass: .45, px: 46 }, { win: .16, top: .065, gap: .4, pass: .55, px: 54 }, { win: .13, top: .055, gap: .2, pass: .65, px: 64, two: 1 }]; // окна и промежутки в секундах, px — пикселей на долю
  const KEY = { KeyQ: 0, KeyS: 1, KeyL: 2, KeyP: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }, CH = ['Q', 'S', 'L', 'P'], COL = ['#ff5f8f', '#4ac8f0', '#a8e85c', '#ffd84a'], DARK = ['#a82860', '#24709c', '#4c8a2c', '#b07a18'];
  const TW = TOUCH ? 60 : 42, X0 = 240 - TW * 2, X1 = X0 + TW * 4, HY = 202, INTRO = 16, CP = 32, CODA = INTRO + CP * 6, LAST = CODA + 12, OUT = LAST + 4, END = LAST + 17, lx = l => X0 + TW * (l + .5);
  // Кто выходит: имя, место, что говорит на выходе, вывеска
  const CREW = [
    { k: 'vadim', n: 'Вадим', x: TOUCH ? 28 : 32, y: 190, f: 1, ban: 'ДЯДЯ ВАДИМ: ЛАНЧБОКСЫ', say: 'Том, том и компот!' },
    { k: 'ivan', n: 'Иван', x: X0 - (TOUCH ? 30 : 48), y: 192, f: 1, ban: 'ИВАН: ТРЕУГОЛЬНИК', say: 'Я играю. Или нет.' },
    { k: 'kir', n: 'Кирюшка', x: X1 + 36, y: 192, f: 1, ban: 'КИРЮШКА: КЛАВИАТУРА', say: 'Соло на сорок строк!' },
    { k: 'ilia', n: 'Илюша', x: 448, y: 190, f: -1, ban: 'ИЛЮША: ФЛАКОН-МАРАКАС', say: 'Дай запястье, зал!' },
    { k: 'bod', n: 'Бодряк', x: (X1 + 480) / 2 + 6, y: 214, f: -1, ban: 'БОДРЯК: КРИЧАЛКИ', say: 'КТО! ТУТ! СПИТ?' },
    { k: 'sloth', n: 'Ленивец', x: X0 - 40, y: 220, f: -1, ban: 'ЛЕНИВЕЦ: ГОНГ. ОДНА НОТА', say: 'Мне... когда?' },
  ];
  const GOOD = ['Ещё!', 'Громче!', 'Это наш сосед!', 'Шорты — огонь!', 'Я охрип!', L0('Колено, держись!|Hang in there, knee!|¡Aguanta, rodilla!')], BAD = ['А есть потише?', 'Он настраивает?', 'Это уже песня?', 'Джаз, что ли?', L0('Душевно. Но мимо.|Heartfelt. But off.|Con alma. Y sin tono.'), L0('А гитара согласна?|Does the guitar agree?|¿La guitarra quiere?')], EXC = ['Струна не та!', 'Так задумано!', 'Пальцы замёрзли!', 'Гриф скользкий!', 'Кто трогал колки?!'];
  let G = null, K = null, art = null;
  const mkArt = () => art || (art = {
    box: spr(26, 13, g => { g.r(1, 3, 24, 9, '#e8842a'); g.r(1, 3, 24, 2, '#ffd68a'); g.r(1, 1, 24, 3, '#f8ecd0'); g.r(10, 6, 6, 3, '#7a3410'); }),
    gong: spr(44, 50, g => { g.r(3, 4, 3, 44, '#7a3a22'); g.r(38, 4, 3, 44, '#7a3a22'); g.r(1, 2, 42, 4, '#a8542c'); g.r(1, 2, 42, 1, '#e08850'); g.r(1, 46, 8, 3, '#5a2a18'); g.r(35, 46, 8, 3, '#5a2a18'); g.l(15, 6, 17, 13, '#d8c8a0'); g.l(29, 6, 27, 13, '#d8c8a0'); g.e(22, 25, 14, 14, '#d89a28', '#8a5414', '#ffe890'); g.e(22, 25, 5, 5, '#f8c850', '#a8701c', '#fff4c0'); }),
    tom: spr(12, 12, g => { g.e(6, 7, 4.5, 4, '#e83a34', '#96201c', '#ff9a80'); g.r(5, 1, 3, 2, '#48a838'); }),
  });
  // --- Партия ---
  // Чем выше нота, тем правее клавиша; границы режем так, чтобы соседние ноты чаще попадали на разные клавиши, а клавиши были заняты поровну
  function lanes(seq) {
    const u = [...new Set(seq)].sort((a, b) => a - b), cnt = {}, id = {}; u.forEach((n, i) => { id[n] = i; }); for (const n of seq) cnt[n] = (cnt[n] || 0) + 1; let best = -1e9, cut = [1, 2, 3];
    for (let a = 1; a < u.length - 2; a++) for (let b = a + 1; b < u.length - 1; b++) for (let d = b + 1; d < u.length; d++) { const L = n => id[n] < a ? 0 : id[n] < b ? 1 : id[n] < d ? 2 : 3, w = [0, 0, 0, 0]; let s = 0; for (const n of u) w[L(n)] += cnt[n]; for (let i = 1; i < seq.length; i++) if (seq[i] !== seq[i - 1] && L(seq[i]) !== L(seq[i - 1])) s++; s -= (Math.max(...w) - Math.min(...w)) * .8; if (s > best) { best = s; cut = [a, b, d]; } }
    return n => { const i = id[n]; return i < cut[0] ? 0 : i < cut[1] ? 1 : i < cut[2] ? 2 : 3; };
  }
  function chart(D) {
    const S = Sound.SONGS.m_gig, st = 15 / S.bpm, all = []; S.bars.forEach((bar, i) => { for (const e of bar) if (e.n && !e.cnt) { e.auto = true; all.push({ e, bar: i, t: (i * 16 + e.t) * st, w: (e.t % 16 === 0 ? 4 : e.t % 8 === 0 ? 3 : e.t % 4 === 0 ? 2 : 1) + Math.min(e.l, 8) / 20 }); } });
    const ok = []; for (const q of [...all].sort((a, b) => b.w - a.w || a.t - b.t)) if (ok.every(o => Math.abs(q.t - o.t) >= (D.ease && Math.min(q.bar, o.bar) < 20 ? D.ease : D.gap) - .001)) { ok.push(q); q.e.auto = false; } ok.sort((a, b) => a.t - b.t);
    const L = lanes(ok.map(q => q.e.n)); return ok.map(q => { const b = q.bar * 4 + q.e.t / 4, lane = L(q.e.n); return { b, lane, lane2: D.two && q.e.t % 16 === 0 && q.e.l >= 4 ? (lane + 2) % 4 : -1, n: q.e.n, len: q.e.l * st, cp: clamp(Math.floor((b - INTRO) / CP), 0, 6), st: 0, p: 0 }; });
  }
  // --- События ---
  const bub = (s, side, n = 100, at) => { G.bub[side] = { s, n, t: 0, at }; }; // at: у кого хвостик, если это не Никита
  const ban = (s, col, n = 110) => { G.ban = { s, col, n, t: 0 }; }; // табло у края сцены: не закрывает ни ноты, ни клавиши
  const crowdSay = s => { G.cry = { s, t: 0, l: rng() < .5 }; };
  function join(late) {
    const q = CREW[G.crew.length]; if (!q) return; G.crew.push({ ...q, t: 0, from: q.x < 240 ? -50 : 530 }); ban(q.ban, '#a8e85c', 130); bub(late ? 'Я проспал?' : q.say, q.x < 240 ? 'l' : 'r', 120); Sound.sfx.cheer(1); G.heat = Math.min(1, G.heat + .25); G.flash = 14; K.shake(3);
    for (let i = 0; i < 18; i++) K.part(q.x + (rng() - .5) * 40, 150, (rng() - .5) * 3, -2 - rng() * 2, COL[i & 3], { s: 3, life: 50, g: .1 });
  }
  function flop() { // чем больше провалов, тем смешнее
    const n = G.flops++ % 5; G.gag = { n, t: 0 }; Sound.sfx.boo(); G.heat = Math.max(.15, G.heat - .1);
    if (n === 0) { ban('ВМЕСТО ДРУГА ВЫШЕЛ КОЗЁЛ', '#ffb0a0'); G.goat = { x: -30, t: 0 }; } else if (n === 1) { ban('ЗАЛ УГОЩАЕТ ПОМИДОРАМИ', '#ffb0a0'); G.toms = [0, 1, 2, 3, 4, 5].map(i => ({ t: -i * 9, x: 20 + rng() * 90, y: 250 })); } else if (n === 2) { ban('ВЫБИЛО ПРОБКИ', '#ffb0a0'); Sound.sfx.tape(); } else if (n === 3) { ban('ТОЛПА ПОЁТ САМА', '#ffb0a0'); } else { ban('ВЫВЕСКА ТОЖЕ УСТАЛА', '#ffb0a0'); }
  }
  function stepGag() {
    const g = G.gag; if (!g) return; g.t++; const t = g.t;
    if (g.n === 0) { if (t === 70) crowdSay('Козёл! Козёл!'); if (t === 130) bub('Это вы ему?!', 'l'); if (t === 230) crowdSay('Бис козлу!'); }
    if (g.n === 1 && t === 90) bub('О, на салат!', 'l'); if (g.n === 2) { if (t === 60) bub('Кто за свет не платил?!', 'l'); if (t === 290) Sound.sfx.door(); }
    if (g.n === 3) { if (t === 40) crowdSay('Давай мы сами!'); if (t === 120) bub('Э! Это моя песня!', 'l'); if (t < 300 && t % 9 === 0) K.part(rng() * VW, 236, (rng() - .5) * .6, -1.6, COL[t % 4], { g: 0, life: 60, s: 3 }); }
    if (g.n === 4) { if (t === 24) { Sound.sfx.slam(); K.shake(6); } if (t === 70) bub('Опять тихий час?!', 'l'); } if (t > 340) G.gag = null;
  }
  // --- Удар по дорожке ---
  function press(l) {
    if (!G || G.fin) return; const b = Sound.beat(), win = G.D.win * G.bpm / 60; G.fl[l] = G.t; let q = null; for (const n of G.notes) { if (n.b - b > win) break; if (n.st || n.p >> l & 1 || (n.lane !== l && n.lane2 !== l) || Math.abs(n.b - b) > win) continue; if (!q || Math.abs(n.b - b) < Math.abs(q.b - b)) q = n; }
    G.str = 12; G.sn++; if (!q) { Sound.sfx.dead(); G.stray++; return; } q.p |= 1 << l; if (q.lane2 >= 0 && !(q.p >> q.lane & 1 && q.p >> q.lane2 & 1)) return;
    const s = (b - q.b) * 60 / G.bpm, top = Math.abs(s) <= G.D.top; q.st = 1; q.q = top ? 1 : .8; G.off.push(s); G.combo++; G.bad = 0; G.best = Math.max(G.best, G.combo); G.heat = Math.min(1, G.heat + (top ? .022 : .014)); G.jd = { s: top ? 'Идеально!' : s < 0 ? 'Рано' : 'Поздно', col: top ? '#ffd84a' : s < 0 ? '#5fe0e8' : '#ff9ac8', t: 0 };
    Sound.guitar(q.n, q.len, { chord: q.lane2 >= 0, boost: G.combo >= 20 }); for (const k of [q.lane, q.lane2]) if (k >= 0) K.burst(lx(k), HY, top ? 10 : 5, [COL[k], '#ffffff'], top ? 2.6 : 1.6, { life: 22 });
    if (G.combo % 15 === 0) { K.pop('СЕРИЯ ' + G.combo + '!', 240, 120, '#a8e85c', 1); Sound.sfx.cheer(.6); crowdSay(GOOD[(G.cheer = (G.cheer === undefined ? -1 : G.cheer) + 1) % GOOD.length]); } if (q === G.notes[G.notes.length - 1]) { K.shake(6); G.flash = 12; }
  }
  function miss(n) { n.st = 2; n.q = 0; if (G.combo > 9) crowdSay('Эх-х-х!'); G.combo = 0; G.bad++; G.oops = 16; G.heat = Math.max(.12, G.heat - .02); G.jd = { s: 'Мимо', col: '#ff8a7a', t: 0 }; if (G.bad % 5 === 3 && !G.bub.l) bub(EXC[G.exc++ % EXC.length], 'l', 90); if (G.bad % 7 === 6) crowdSay(BAD[Math.floor(G.bad / 7) % BAD.length]); }
  // Инструменты друзей: звук заказываем чуть раньше доли, чтобы попал точно в неё
  function band(b) {
    const k = Math.floor((b + .3) * 2); if (k === G.half) return; G.half = k; const w = (k / 2 - b) * 60 / G.bpm - Sound.lag, q = k % 8, S = Sound.sfx, has = n => { const a = G.crew.find(z => z.k === n); return a && a.t > 40 ? a : null; }; if (k / 2 > LAST + .4) return;
    if (has('vadim') && [0, 3, 4, 6].includes(q)) S.box(w, q === 4); if (has('ivan') && ivanOn(k / 2) && q % 4 === 2) S.ting(w); if (has('kir') && (q === 1 || q === 5 || q === 6)) S.typing(w); if (has('ilia')) S.shake(w, q % 2 ? 1 : .6); if (has('bod') && k % 16 === 14) S.hey(w);
  }
  const ivanOn = b => Math.floor(b / 8) % 2 === 0;
  function finish() {
    const all = G.notes.length, sum = G.notes.reduce((s, n) => s + (n.q || 0), 0) / all, hits = G.notes.filter(n => n.st === 1).length, stars = sum >= .82 ? 3 : sum >= .6 ? 2 : sum >= .3 ? 1 : 0;
    Mini2.gig.over = { stars, reward: { rub: 20 + stars * 40 + (stars ? G.lv * 20 : 0), ...(stars > 1 && !G.final ? { charge: { flasks: stars - 1 } } : {}) }, ...(G.final ? { title: 'НА БИС!' } : {}), note: tr(['Соседи просят повторить. Но тише.', G.flops ? 'Козёл был в ударе. Ты тоже пытался.' : 'Местами играли вместе!', 'Ленивец проснулся. Это успех!', 'Соседи стучали в такт!'][stars]) + ' ' + tr('Нот: ') + hits + '/' + all }; G.endF = frame; Sound.play('e_final');
  }
  function step() {
    const g = G; g.t++; if (g.out === undefined && Sound.beat() >= OUT) { g.out = g.t; Sound.play('e_final'); } const b = beatN(); g.b = b; K.step(); if (g.fin) g.finT++;
    if (g.dbl && b >= 1 && !g.hi) { g.hi = 1; bub('Руками! Кто бы мог подумать!', 'l', 170, 'dbl'); } for (const [k, l] of [['l', 0], ['d', 1], ['u', 2], ['r', 3]]) if (hit[k]) press(l); // геймпад и стик
    if (g.str) g.str--; if (g.oops) g.oops--; if (g.flash) g.flash--; if (g.ban && ++g.ban.t > g.ban.n) g.ban = null; if (g.jd && ++g.jd.t > 34) g.jd = null; for (const k of ['l', 'r']) if (g.bub[k] && ++g.bub[k].t > g.bub[k].n) g.bub[k] = null; if (g.cry && ++g.cry.t > 90) g.cry = null; for (const a of g.crew) a.t++;
    const win = g.D.win * g.bpm / 60; for (const n of g.notes) { if (n.b - b > win) break; if (!n.st && b - n.b > win) miss(n); }
    if (g.cp < 6 && b >= INTRO + CP * (g.cp + 1) + .2) { const v = part(g.cp); g.cp++; if (v >= g.D.pass) join(); else flop(); g.res.push(v); }
    if (b >= CODA + 2 && g.crew.every(a => a.k !== 'sloth')) { while (g.crew.length < 5) { const q = CREW[g.crew.length]; g.crew.push({ ...q, t: 0, from: q.x < 240 ? -50 : 530 }); } join(1); ban('НА КОДУ ВЫХОДЯТ ВСЕ!', '#a8e85c', 130); }
    if (b >= LAST + .5 && !g.fin) { g.fin = 1; g.ban = g.cry = g.jd = g.gag = g.toms = null; g.bub = {}; g.heat = 1; Sound.sfx.cheer(1); }
    if (g.fin && g.finT === TXT) { Sound.sfx.slam(); K.shake(5); g.flash = 8; } if (g.finT > 100 && g.finT % 24 === 0) K.burst(40 + rng() * 400, 24 + rng() * 80, 16, [COL[ri(0, 3)], '#ffffff'], 2.4, { life: 40 }); if (g.finT > 150 && g.finT % 90 === 0) Sound.sfx.cheer(.8);
    if (g.fin && g.finT === 250) crowdSay('Ещё!');
    if (b >= LAST + 5.4 && !g.gong) { g.gong = 1; Sound.sfx.gong(); K.shake(7); g.flash = 10; bub('Моё соло!', 'l', 130, 'sloth'); for (let i = 0; i < 60; i++) K.part(rng() * VW, -6 - rng() * 50, (rng() - .5), 1 + rng(), COL[i & 3], { s: 3, life: 130, g: .01 }); }
    if (g.toms) { for (const q of g.toms) if (++q.t === 30) Sound.sfx.pop(); if (g.toms.every(q => q.t > 60)) g.toms = null; }
    stepGag(); if (g.goat) { g.goat.t++; const q = g.goat; q.x = q.t < 90 ? -30 + q.t * 1.5 : q.t > 520 ? q.x - 1.4 : q.x; if (q.x < -40) g.goat = null; } band(b); crowdLife(b); if (b >= END) finish();
  }
  const beatN = () => G.out === undefined ? Sound.beat() : OUT + (G.t - G.out) / 25; // после последнего такта песня кончилась: дальше считаем сами
  const part = cp => { const L = G.notes.filter(n => n.cp === cp); return L.length ? L.reduce((s, n) => s + (n.q || 0), 0) / L.length : 0; };
  function crowdLife(b) { if (G.heat > .7 && G.t % 14 === 0) K.part(rng() * VW, 232, (rng() - .5) * .8, -1.3 - rng(), COL[ri(0, 3)], { g: 0, life: 44, s: 2 }); if (G.crew.some(a => a.k === 'ilia' && a.t > 40) && b % 8 < 1 && G.t % 4 === 0) K.part(424, 146, -.9 - rng(), (rng() - .4) * .5, ['#ff9ac0', '#ffc8dc'][G.t >> 2 & 1], { g: -.004, life: 46, s: 4, a: .7 }); if (G.crew.some(a => a.k === 'kir' && a.t > 40) && G.t % 11 === 0) G.code.push({ s: '{}();=+<>'[ri(0, 8)], x: X1 + 46 + rng() * 14, y: 158, t: 0 }); for (const q of G.code) { q.t++; q.y -= .7; q.x += Math.sin(q.t * .14) * .4; } G.code = G.code.filter(q => q.t < 60); }
  // --- Картинка ---
  const hop = (b, k = 0) => Math.abs(Math.sin((b + k) * Math.PI)); // подпрыгивает ровно на долю
  // Поклон: куда каждый выходит, когда дорожки уехали
  const BOW = { vadim: [50, 196], ivan: [128, 194], kir: [342, 194], ilia: [424, 196], bod: [386, 222], sloth: [142, 222] }, TXT = 34, fk = () => { const k = clamp(G.finT / 50, 0, 1); return k * k * (3 - 2 * k); };
  // Два Никиты: место, масштаб, кадр. Перед гонгом ленивца двойник чуть теснится
  function duo(b) {
    const g = G, k = fk(), m = g.dbl ? clamp((b - CODA - 1) / 3, 0, 1) : 0, hero = (x0, x1, fx, dance) => ({ x: lerp(lerp(x0, x1, m), fx, k), y: 214 + k * 6, s: 1 + k * .9, f: dance });
    const nf = g.oops ? 11 : g.fin ? (g.finT < TXT ? 13 : [12, 14, 13, 14][Math.floor(b) & 3]) : g.str ? 12 + g.sn % 4 : g.combo >= 20 ? 118 + (Math.floor(b / 2) & 1) : 12 + (Math.floor(b) & 1) * 2, l = [{ ...hero(NX, TOUCH ? 24 : 26, g.dbl ? 206 : 240, nf), suit: 'none', jump: g.oops ? 0 : hop(b) * 3 }];
    if (g.dbl) l.push({ ...hero(TOUCH ? 92 : 114, TOUCH ? 52 : 62, 278, g.fin ? [14, 13, 12, 13][Math.floor(b) & 3] : 12 + (Math.floor(b) + 1 & 1) * 2), suit: 'snow', jump: hop(b, .5) * 3 }); return l;
  }
  function drawCrew(b) {
    for (const a of [...G.crew].sort((p, q) => p.y - q.y)) {
      const k = clamp(a.t / 44, 0, 1), F = BOW[a.k], q = G.fin ? fk() : 0, x = lerp(lerp(a.from, a.x, 1 - (1 - k) ** 2), F[0], q), go = k < 1 || q > 0 && q < 1, y = Math.round(lerp(a.y, F[1], q)), beat = Math.floor(b), up = b % 1 < .4, walk = 4 + (a.t >> 3 & 3), jump = Math.round(hop(b) * 3); c.globalAlpha = .3; c.fillStyle = INK; c.fillRect(Math.round(x) - 16, y - 2, 32, 4); c.globalAlpha = 1;
      if (a.k === 'vadim') { drawFriend('vadim', go ? walk : up ? 1 : 13, x, y, a.f); if (!go) for (let i = 0; i < 4; i++) c.drawImage(art.box, Math.round(x - 26 + (i & 1) * 27), Math.round(y - 5 - (i >> 1) * 11 + (up && (beat + i) % 4 === 0 ? 2 : 0))); }
      else if (a.k === 'ivan') { const on = G.fin || ivanOn(b); drawFriend('ivan', go ? walk : on ? (up ? 0 : 3) : 2, x, y - (on && !go ? jump : 0), a.f); if (!go && on) { const tx = Math.round(x + 14), ty = y - 60; c.strokeStyle = INK; c.lineWidth = 4; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - 8, ty + 14); c.lineTo(tx + 8, ty + 14); c.closePath(); c.stroke(); c.strokeStyle = b % 2 < .3 ? '#ffffff' : '#c8d8f0'; c.lineWidth = 2; } } else if (!go) text(c, '...', x + 4, y - 94, '#ffffff', { align: 'center', line: INK }); }
      else if (a.k === 'kir') { drawFriend('kir', go ? walk : G.fin && beat & 1 ? 30 : 2, x, y - (go ? 0 : jump), a.f); for (const q of G.code) text(c, q.s, q.x, q.y, q.t & 8 ? '#a8e85c' : '#5fe0e8', { line: INK }); }
      else if (a.k === 'ilia') { const f = go ? walk : b % 8 < 1 ? 9 : 8, sh = go || f === 9 ? 0 : (Math.floor(b * 4) & 1 ? 2 : 0); drawFriend('ilia', f, x + a.f * ILIA_DX[f] * .5, y - sh, a.f); }
      else if (a.k === 'bod') { const f = go ? 0 : b % 8 > 6.5 ? 2 : up ? 0 : 1; c.save(); c.translate(Math.round(x), y - (go ? 0 : Math.round(hop(b) * 6))); c.scale(a.f, 1); c.drawImage(Bodryak.man(f), -21, -57); c.restore(); }
      else { // Ленивец замахивается всю коду и опаздывает
        const gx = Math.round(x) + 2, late = G.gong ? 1 : clamp((b - CODA) / (LAST + 5.4 - CODA), 0, 1), sw = G.gong ? Math.sin(G.t * .9) * Math.max(0, 1 - (b - LAST - 5.4) / 3) * 2 : 0; c.drawImage(art.gong, Math.round(gx - 8 + sw), y - 50); c.drawImage(ART.sloth[G.gong ? 1 : 0], gx - 34, y - 25); c.save(); c.translate(gx - 14, y - 14); c.rotate(G.gong ? .5 : -.3 - late * 1.5); c.fillStyle = INK; c.fillRect(-2, -20, 4, 20); c.fillStyle = '#a86a38'; c.fillRect(-1, -19, 2, 19); c.fillStyle = INK; c.fillRect(-5, -26, 10, 8); c.fillStyle = '#e84a5a'; c.fillRect(-4, -25, 8, 6); c.restore(); if (!G.gong && G.t & 32) text(c, 'z', gx - 30, y - 34 - (G.t >> 2 & 7), '#ffffff', { line: INK }); }
    }
  }
  function say2(B, side) { // облачко держится своего края и не залезает на дорожки
    const max = Math.floor((X0 - 20) / 8), ls = wrap(tr(B.s), max), w = Math.max(...ls.map(s => s.length)) * 8 + 8, h = ls.length * 10 + 5, fin = G.fin && B.at === 'sloth', l = fin ? 142 - (w >> 1) : side === 'l' ? Math.round(clamp(NX - w / 2, 4, X0 - 8 - w)) : Math.round(clamp((X1 + 480) / 2 - w / 2, X1 + 8, 476 - w)), y = (fin ? 166 : 112) - h, tx = B.at === 'dbl' ? clamp((TOUCH ? 92 : 114) - l, 8, w - 8) : w >> 1; c.fillStyle = INK; c.fillRect(l - 1, y - 1, w + 2, h + 2); c.fillRect(l + tx - 3, y + h, 6, 5); c.fillStyle = '#fff4dc'; c.fillRect(l, y, w, h); c.fillRect(l + tx - 2, y + h - 1, 4, 5); ls.forEach((s, i) => text(c, s, l + 4, y + 4 + i * 10, '#2a1c30'));
  }
  const NX = TOUCH ? 52 : 66, PEOPLE = [['gop', 0], ['babka'], ['bum', 1], ['dush'], ['gop', 1], ['taster', 0], ['ezh'], ['babka'], ['bum', 2], ['gop', 2]];
  function crowd(b) {
    for (let r = 1; r >= 0; r--) for (let i = 0; i < 13; i++) { const [k, v] = PEOPLE[(i * 3 + r * 4) % PEOPLE.length], h = G.heat, live = h > .22, f = live ? Math.floor(b + (i & 1)) & 1 : 0, x = 12 + i * 38 + (r ? 19 : 0), y = 300 - r * 14 - (live ? Math.round(hop(b, h > .6 ? 0 : i * .37) * (2 + h * 9)) : 0); if (v !== undefined) { const a = enemyArt(k, v), im = (live ? a.dance : a.idle)[f % 2]; c.drawImage(im, Math.round(x - a.ax), y - a.ay); } else { const im = ART[k].dance[f]; c.drawImage(im, Math.round(x - im.width / 2), y - im.height); } }
    if (G.gag && G.gag.n === 2 && G.gag.t < 290) for (let i = 0; i < 12; i++) { const x = 20 + i * 40, y = 236 + (i % 3) * 5 + Math.round(Math.sin(b * 1.6 + i) * 3); c.fillStyle = 'rgba(255,244,200,.25)'; c.fillRect(x - 5, y - 5, 12, 12); c.fillStyle = '#fff8d8'; c.fillRect(x, y, 3, 3); }
    if (G.cry) { const s = tr(G.cry.s), w = s.length * 8 + 8, x = G.cry.l ? 8 : 472 - w, y = 232; c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, 15); c.fillRect(x + 12, y + 14, 6, 4); c.fillStyle = '#ffd84a'; c.fillRect(x, y, w, 13); c.fillRect(x + 13, y + 12, 4, 4); text(c, s, x + 4, y + 3, '#2a1c30'); }
  }
  function cap(l, y, on, hot) { // клавиша внизу дорожки: всегда видно, что жать; загорается, когда пора
    const w = TW - 8, h = 24, x = Math.round(lx(l) - w / 2), d = on ? 3 : 0; y -= 12; c.fillStyle = INK; c.fillRect(x - 2, y - 2, w + 4, h + 7); c.fillStyle = DARK[l]; c.fillRect(x, y + 3, w, h); c.fillStyle = hot ? '#ffffff' : on ? '#fff4dc' : COL[l]; c.fillRect(x, y + d, w, h - 1); text(c, TOUCH ? '♪' : CH[l], x + w / 2 + (TOUCH ? 0 : 1), y + 4 + d, INK, { align: 'center', scale: 2 });
  }
  function track(b) {
    const D = G.D; c.fillStyle = 'rgba(12,10,22,.84)'; c.fillRect(X0 - 2, 0, TW * 4 + 4, VH); c.fillStyle = G.combo >= 20 ? '#ffd84a' : '#6a5a8a'; c.fillRect(X0 - 3, 0, 1, VH); c.fillRect(X1 + 2, 0, 1, VH);
    for (let k = Math.ceil(b); k < b + 5; k++) { c.fillStyle = k % 4 ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.26)'; c.fillRect(X0, Math.round(HY - (k - b) * D.px), TW * 4, 1); }
    const hot = [0, 0, 0, 0]; for (const n of G.notes) { if (n.b - b > .3) break; if (!n.st && n.b - b > -.3) { hot[n.lane] = 1; if (n.lane2 >= 0) hot[n.lane2] = 1; } }
    for (let l = 0; l < 4; l++) { const f = G.t - G.fl[l]; c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(lx(l) - 1, 0, 2, HY - 14); if (f < 9) { c.globalAlpha = .3 - f * .03; c.fillStyle = COL[l]; c.fillRect(lx(l) - TW / 2 + 1, 0, TW - 2, HY); c.globalAlpha = 1; } cap(l, HY, f < 6, hot[l] && f >= 6); }
    for (const n of G.notes) { const y = Math.round(HY - (n.b - b) * D.px); if (y < -14) break; if (n.st === 1 || y > 262) continue; const L = n.lane2 >= 0 ? [n.lane, n.lane2] : [n.lane]; if (L.length > 1) { c.fillStyle = INK; c.fillRect(lx(Math.min(...L)), y - 3, TW * 2, 6); c.fillStyle = '#ffffff'; c.fillRect(lx(Math.min(...L)), y - 2, TW * 2, 4); }
      for (const l of L) { const w = TW - 14, x = Math.round(lx(l) - w / 2), bad = n.st === 2; c.fillStyle = INK; c.fillRect(x - 1, y - 8, w + 2, 16); c.fillStyle = bad ? '#4a4460' : COL[l]; c.fillRect(x, y - 7, w, 14); c.fillStyle = bad ? '#6a6480' : '#ffffff'; c.fillRect(x, y - 7, w, 2); if (!bad) text(c, TOUCH ? '♪' : CH[l], x + w / 2, y - 3, INK, { align: 'center' }); } }
    const f = G.notes[0], w = f.b - b; if (!f.st && w > .4) { text(c, w > 3.6 ? 'Готовься...' : String(Math.ceil(w - .4)), 240, 84, '#ffd84a', { align: 'center', line: INK, scale: w > 3.6 ? 1 : 4 }); }
    if (G.t < 1500 && G.notes.filter(n => n.st === 1).length < 3) { const n = G.notes.find(q => !q.st); if (n && n.b - b < 2.4 && w < .5) text(c, TOUCH ? 'Тапни снизу!' : 'Жми ' + CH[n.lane] + ' на клавише!', 240, 232, '#ffffff', { align: 'center', line: INK }); }
    if (G.jd) { c.globalAlpha = G.jd.t > 24 ? (34 - G.jd.t) / 10 : 1; text(c, G.jd.s, 240, 174 - Math.min(6, G.jd.t), G.jd.col, { align: 'center', line: INK }); c.globalAlpha = 1; }
  }
  function face(k, x, y) { c.save(); c.beginPath(); c.rect(x, y, 26, 26); c.clip(); if (k === 'bod') c.drawImage(Bodryak.man(0), 6, 0, 28, 28, x, y, 26, 26); else if (k === 'sloth') c.drawImage(ART.sloth[0], x - 1, y); else { const s = friendSheet(k); if (s) c.drawImage(s, 62, 26, 72, 72, x, y, 26, 26); } c.restore(); }
  function hud(b) {
    const nx = CREW[G.crew.length], w = X0 - 48, cp = G.cp; c.fillStyle = INK; c.fillRect(0, 0, VW, 4); c.fillStyle = '#ffd84a'; c.fillRect(0, 0, Math.round(VW * clamp(b / LAST, 0, 1)), 3); for (let i = 0; i <= 6; i++) { c.fillStyle = '#ffffff'; c.fillRect(Math.round(VW * (INTRO + CP * i) / LAST), 0, 1, 4); }
    if (nx && cp < 6) { const v = part(cp), ok = v >= G.D.pass; c.fillStyle = INK; c.fillRect(4, 8, 30, 30); c.fillStyle = ok && G.t & 8 ? '#a8e85c' : '#6a8a9a'; c.fillRect(6, 10, 26, 26); face(nx.k, 6, 10); text(c, nx.n, 40, 11, ok ? '#a8e85c' : '#ffffff', { line: INK }); bar(40, 24, w, 8, v / Math.min(1, G.D.pass * 1.5), ok ? '#a8e85c' : '#ff9a4a'); c.fillStyle = '#ffffff'; c.fillRect(40 + Math.round(w / 1.5), 21, 2, 14); text(c, ok ? 'уже идёт!' : 'ждёт куплета', 6, 42, ok ? '#a8e85c' : '#fff4dc', { line: INK }); }
    const played = G.notes.filter(n => n.st), s = played.reduce((q, n) => q + n.q, 0) / G.notes.length; for (let i = 0; i < 3; i++) text(c, '★', 416 + i * 20, 9, s >= [.3, .6, .82][i] ? '#ffd84a' : '#5a5470', { line: INK, scale: 2 }); if (G.combo > 3) text(c, 'Серия ' + G.combo, 474, 30, '#a8e85c', { align: 'right', line: INK });
  }
  function guests(b) { // остальные соседи поднимаются на сцену следом
    const l = [['boris', -40, 22, 1], ['dush', 520, 464, -1], ['pink', 540, 326, -1]]; if (!Boss.twin) return; for (const [k, x0, x1, f] of l) { if (k === 'boris' && G.goat) continue; const q = clamp((G.finT - 20) / 60, 0, 1), x = lerp(x0, x1, q); Boss.twin.actor(k, x, 224 - (q < 1 ? 0 : Math.round(hop(b, .3) * 3)), f, G.t, q < 1 ? 'walk' : 'dance', 1); }
  }
  function thanks(t) { // крупно, во всю сцену
    const l = tr('СПАСИБО! ВЫ ВСЕ СОСЕДИ!').split(/(?<=[!,]) /), s0 = Math.min(3.4, 440 / Math.max(...l.map(q => Type.ready ? Type.width(c, q, 1) : q.length * 8))), s = s0 * (1 + Math.max(0, 7 - t) * .12), h = s0 * 10; l.forEach((q, i) => text(c, q, 240, Math.round(18 + i * h), t & 8 && t < 60 ? '#ffffff' : i ? '#ffd84a' : '#fff4dc', { align: 'center', scale: s, line: INK }));
  }
  function draw() {
    const g = G, /* на экране итога играет уже другая песня */ b = g.endF ? END + (frame - g.endF) / 25 : beatN(), dark = g.gag && g.gag.n === 2 && g.gag.t > 8 && g.gag.t < 290; c.save(); c.translate(K.off(), 0); drawBg('roof', 0, g.t, {});
    c.fillStyle = INK; c.fillRect(0, 166, VW, 66); c.fillStyle = '#8a4a3a'; c.fillRect(0, 168, VW, 54); for (let i = 0; i < 25; i++) { c.fillStyle = i & 1 ? '#965442' : '#7e4234'; c.fillRect(i * 20 - 2, 168, 1, 54); } c.fillStyle = '#c87a54'; c.fillRect(0, 168, VW, 2); c.fillStyle = '#4a2430'; c.fillRect(0, 222, VW, 9); for (let i = 0; i < 24; i++) { c.fillStyle = (Math.floor(b) + i) % 3 ? '#8a5a3a' : '#ffe890'; c.fillRect(8 + i * 20, 225, 4, 3); }
    if (!dark) for (let i = 0; i < 4; i++) { const x = [30, 120, 360, 450][i], a = Math.sin(b * .8 + i) * 34; c.globalAlpha = (.08 + g.heat * .16) * ((Math.floor(b) + i) % 2 ? 1 : .5); c.fillStyle = COL[(i + Math.floor(b / 4)) & 3]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + a - 30, 222); c.lineTo(x + a + 30, 222); c.fill(); } c.globalAlpha = 1;
    { const am = ART.amp[b % 1 < .3 ? 1 : 0]; for (const x of [X0 - 20, X1 + 4]) c.drawImage(am, x - (x < 240 ? 16 : 0), 134); }
    const back = g.crew.filter(a => a.y < 200), keep = g.crew; g.crew = back; drawCrew(b); g.crew = keep; // Никита стоит между рядами
    const nk = () => { for (const q of duo(b)) { const x = Math.round(q.x), y = Math.round(q.y); c.globalAlpha = .3; c.fillStyle = INK; c.fillRect(Math.round(x - 18 * q.s), y - 2, Math.round(36 * q.s), 5); c.globalAlpha = 1; c.save(); c.translate(x, y - Math.round(q.jump)); c.scale(q.s, q.s); drawHeroFrame(q.f, 0, 0, 1, q.suit); c.restore(); } }; if (g.fin) guests(b); nk();
    g.crew = keep.filter(a => a.y >= 200); drawCrew(b); g.crew = keep;
    if (g.goat) { const q = g.goat, go = q.t < 90 || q.t > 520, D = ART.goat, im = go ? D.walk[q.t >> 3 & 3] : (D.dance || D.walk)[Math.floor(b) & 1]; c.save(); c.translate(Math.round(q.x) + 16, 222 - (go ? 0 : Math.round(hop(b) * 5))); if (q.t > 520) c.scale(-1, 1); c.drawImage(im, -im.width / 2, -im.height); c.restore(); if (!go) text(c, '♪', q.x + 34 + Math.sin(g.t * .1) * 4, 176 - (g.t >> 2 & 15), '#ffd84a', { line: INK }); }
    if (dark) { c.fillStyle = 'rgba(8,6,20,.78)'; c.fillRect(0, 0, VW, 231); }
    if (g.gag && g.gag.n === 4) { const t = g.gag.t, y = t < 24 ? -30 + t * t * .12 : t > 300 ? 40 - (t - 300) * 3 : 40, a = t < 24 ? 0 : Math.sin(t * .12) * .09 * Math.max(.3, 1 - t / 200); c.save(); c.translate(X0 / 2, y); c.rotate(a); const w = Math.max(42, tr('ТИХИЙ ЧАС').length * 4 + 5); c.fillStyle = INK; c.fillRect(-w - 2, 14, w * 2 + 4, 22); c.fillRect(-38, -60, 2, 76); c.fillStyle = '#e8d8b0'; c.fillRect(-w, 16, w * 2, 18); text(c, 'ТИХИЙ ЧАС', 0, 21, '#a82c34', { align: 'center' }); c.restore(); }
    if (g.toms) { for (const q of g.toms) { if (q.t < 0 || q.t > 60) continue; const k = Math.min(1, q.t / 30); if (k < 1) c.drawImage(art.tom, Math.round(lerp(q.x, NX, k)) - 6, Math.round(lerp(q.y, 178, k) - Math.sin(k * Math.PI) * 50)); else { c.fillStyle = '#d8322c'; c.fillRect(NX - 10 + q.x % 14, 176 + q.x % 9 + (q.t - 30 >> 2), 7, 5); } } }
    for (const k of ['l', 'r']) if (g.bub[k]) say2(g.bub[k], k); crowd(b); { const k = g.fin ? clamp(g.finT / 30, 0, 1) : 0; if (k < 1) { c.save(); c.translate(0, Math.round(k * k * 290)); track(b); c.restore(); c.save(); c.translate(0, -Math.round(k * 60)); hud(b); c.restore(); } } if (g.fin && g.finT > TXT && !g.endF) thanks(g.finT - TXT); if (g.ban) { const q = g.ban, w = tr(q.s).length * 8 + 20, k = Math.min(1, q.t / 8, (q.n - q.t) / 8), h = Math.round(w * k / 2); c.fillStyle = INK; c.fillRect(240 - h, 248, h * 2, 18); c.fillStyle = q.col; c.fillRect(240 - h, 249, h * 2, 1); c.fillRect(240 - h, 264, h * 2, 1); if (k === 1) text(c, q.s, 240, 253, q.t & 8 && q.t < 50 ? '#ffffff' : q.col, { align: 'center' }); } K.drawParts(); K.drawPops(); if (g.flash) { c.globalAlpha = g.flash / 40; c.fillStyle = '#ffffff'; c.fillRect(-10, 0, VW + 20, VH); c.globalAlpha = 1; } c.restore();
  }
  return {
    name: 'ФИНАЛЬНЫЙ КОНЦЕРТ', music: 'm_gig', bg: '#4a2050', prize: 'Награда: рубли и овации', over: null,
    rules: [TOUCH ? 'Нота дошла до низа: тапни её дорожку.' : 'Нота дошла до клавиши: жми Q, S, L или P.', 'Хороший куплет — на сцену выходит друг!'],
    start(lv, o = {}) { mkArt(); const D = LV[clamp(lv, 1, 3) - 1]; K = miniKit(); G = { lv: clamp(lv, 1, 3), D, final: !!o.final, dbl: !!(o.final || save2.boss && save2.boss.twin), finT: 0, notes: chart(D), bpm: Sound.SONGS.m_gig.bpm, t: 0, b: 0, cp: 0, crew: [], res: [], flops: 0, gag: null, goat: null, toms: null, bub: {}, cry: null, ban: null, code: [], fl: [-99, -99, -99, -99], jd: null, combo: 0, best: 0, bad: 0, exc: 0, stray: 0, off: [], heat: .35, str: 0, sn: 0, oops: 0, flash: 0, half: -1, fin: 0, gong: 0 }; },
    step, draw, key(code, rep) { const l = KEY[code]; if (l === undefined) return false; if (!rep) press(l); return true; },
    touch(x, y, id, ph) { if (ph === 'down') press(clamp(Math.floor((x - X0) / TW), 0, 3)); }, dbg: () => G, lanes: { X0, TW },
  };
})();
addTR(`ФИНАЛЬНЫЙ КОНЦЕРТ|THE FINAL GIG|CONCIERTO FINAL
Награда: рубли и овации|Reward: roubles and applause|Premio: rublos y ovaciones
Нота дошла до низа: тапни её дорожку.|When a note reaches the bottom, tap its lane.|Cuando la nota llegue abajo, toca su carril.
Нота дошла до клавиши: жми Q, S, L или P.|When a note reaches its key, hit Q, S, L or P.|Cuando la nota llegue a su tecla: Q, S, L o P.
Хороший куплет — на сцену выходит друг!|Play a verse well and a friend joins the band!|Si la estrofa sale bien, ¡sube un amigo!
Вадим|Vadim|Vadim
Иван|Ivan|Iván
Бодряк|Bodryak|Bodryak
ДЯДЯ ВАДИМ: ЛАНЧБОКСЫ|UNCLE VADIM: LUNCHBOXES|TÍO VADIM: TARTERAS
ИВАН: ТРЕУГОЛЬНИК|IVAN: TRIANGLE|IVÁN: TRIÁNGULO
КИРЮШКА: КЛАВИАТУРА|KIRYUSHKA: KEYBOARD|KIRYUSHKA: TECLADO
ИЛЮША: ФЛАКОН-МАРАКАС|ILYUSHA: PERFUME MARACA|ILIUSHA: MARACA DE PERFUME
БОДРЯК: КРИЧАЛКИ|BODRYAK: SHOUTING|BODRYAK: GRITOS
ЛЕНИВЕЦ: ГОНГ. ОДНА НОТА|SLOTH: GONG. ONE NOTE|PEREZOSO: GONG. UNA NOTA
Том, том и компот!|Tom, tom, tomato!|¡Tom, tom y tomate!
Я играю. Или нет.|I'm playing. Or not.|Toco. O no.
Соло на сорок строк!|A forty-line solo!|¡Solo de 40 líneas!
Дай запястье, зал!|Wrists up, crowd!|¡Muñecas arriba!
КТО! ТУТ! СПИТ?|WHO! IS! ASLEEP?|¿QUIÉN? ¿DUERME? ¿AQUÍ?
Руками! Кто бы мог подумать!|With your hands! Who'd have thought!|¡Con las manos! ¡Quién lo diría!
НА БИС!|ENCORE!|¡BIS!
Мне... когда?|Is it... my turn?|¿Ya... me toca?
Я проспал?|Did I oversleep?|¿Me dormí?
Моё соло!|My solo!|¡Mi solo!
Ещё!|More!|¡Otra!
Громче!|Louder!|¡Más fuerte!
Это наш сосед!|That's our neighbour!|¡Es mi vecino!
Шорты — огонь!|Hot shorts!|¡Qué shorts!
Я охрип!|I've lost my voice!|¡Estoy ronco!
А есть потише?|Got a quiet one?|¿Y algo suave?
Он настраивает?|Is he tuning up?|¿Está afinando?
Это уже песня?|Has it started?|¿Ya empezó?
Джаз, что ли?|Is this jazz?|¿Esto es jazz?
Эх-х-х!|Aww!|¡Ayyy!
Струна не та!|Wrong string!|¡Otra cuerda!
Так задумано!|I meant that!|¡Era a propósito!
Пальцы замёрзли!|Cold fingers!|¡Dedos fríos!
Гриф скользкий!|Slippery neck!|¡Resbala!
Кто трогал колки?!|Who touched my pegs?!|¿Quién lo desafinó?
ВМЕСТО ДРУГА ВЫШЕЛ КОЗЁЛ|A GOAT CAME OUT INSTEAD|EN SU LUGAR SALIÓ UN CHIVO
ЗАЛ УГОЩАЕТ ПОМИДОРАМИ|THE CROWD SHARES TOMATOES|EL PÚBLICO INVITA A TOMATES
ВЫБИЛО ПРОБКИ|THE FUSE BLEW|SALTARON LOS PLOMOS
ТОЛПА ПОЁТ САМА|THE CROWD SINGS ALONE|EL PÚBLICO CANTA SOLO
ВЫВЕСКА ТОЖЕ УСТАЛА|THE SIGN IS TIRED TOO|EL CARTEL TAMBIÉN SE CANSÓ
Козёл! Козёл!|Goat! Goat!|¡Chivo! ¡Chivo!
Это вы ему?!|You mean him?!|¿Es por él?
Бис козлу!|Encore, goat!|¡Otra, chivo!
О, на салат!|Ooh, salad!|¡Para ensalada!
Кто за свет не платил?!|Who didn't pay the bill?!|¿Quién no pagó la luz?
Давай мы сами!|We'll do it!|¡Ya cantamos!
Э! Это моя песня!|Hey! That's my song!|¡Eh! ¡Es mi canción!
Опять тихий час?!|Quiet hour again?!|¿Otra vez siesta?
ТИХИЙ ЧАС|QUIET HR|SIESTA
НА КОДУ ВЫХОДЯТ ВСЕ!|EVERYBODY FOR THE CODA!|¡TODOS PARA EL FINAL!
СПАСИБО! ВЫ ВСЕ СОСЕДИ!|THANK YOU, NEIGHBOURS!|¡GRACIAS, VECINOS!
Соседи просят повторить. Но тише.|Neighbours want it again. Quieter.|Los vecinos piden otra. Más bajo.
Козёл был в ударе. Ты тоже пытался.|The goat was on fire. You tried too.|El chivo brilló. Tú lo intentaste.
Местами играли вместе!|At times you played together!|¡A ratos tocasteis juntos!
Ленивец проснулся. Это успех!|The sloth woke up. A hit!|El perezoso despertó. ¡Éxito!
Соседи стучали в такт!|Neighbours banged in time!|¡Los vecinos golpeaban a ritmo!
Нот: |Notes: |Notas: 
СЕРИЯ |STREAK |RACHA 
Серия |Streak |Racha 
Идеально!|Perfect!|¡Perfecto!
Рано|Early|Pronto
Поздно|Late|Tarde
Мимо|Missed|Fallo
Готовься...|Get ready...|Prepárate...
Тапни снизу!|Tap below!|¡Toca abajo!
Жми |Press |¡Pulsa 
 на клавише!| on the key!| en la tecla!
уже идёт!|on the way!|¡ya viene!
ждёт куплета|waiting|esperando`);
