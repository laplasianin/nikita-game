// Босс 1: Геннадий, старший смены. Говорит как воспитатель в саду, устал с утра. Простой первый босс, две половины:
// 1) «Досмотр» (отойди, он обнимет пустоту) и «Фейсконтроль» (уйди из луча по глубине); 2) «Вход закрыт»: таран стойкой, увернулся — он застрял.
// После каждого промаха он открыт: урон ×1,6. Музыкальный автомат: «На работе не танцую», а потом всё-таки танцует.
(() => {
  const D3 = (a, b, q) => [a, b, q][W.diff], HP = [660, 800, 860]; let S = { mode: 'off' }, B;
  const go = (m, o = {}) => { S.mode = m; S.t = 0; Object.assign(S, o); };
  const alt = (k, ...l) => { const a = S.alt = S.alt || {}, i = a[k] = a[k] === undefined ? 0 : a[k] + 1; return l[i % l.length]; }; // во второй раз продолжает ту же процедуру, а не повторяет слово в слово
  const speak = (s, n = 100) => { S.e.bub = null; sayUp(S.e, s, n); }, L0 = () => W.cam + 52, R0 = () => W.cam + VW - 52;
  const OPEN = { rest: 1, stuck: 1, sway: 1 }, busy = { hold: 1, run: 1, breath: 1, end: 1, menu: 1, bag: 1, cup: 1, bye: 1, off: 1 };
  const order = () => S.phase ? ['ram', 'dark', 'pat', 'ram', 'dark'] : ['pat', 'face'];
  function freeHero() { const h = S.h; if (h) { h.st = 'walk'; h.t = 0; h.pose = undefined; h.inv = Math.max(h.inv, 20); S.h = null; } }

  function stepGena(e) {
    const h = hero(e.x, e.z), dx = h.x - e.x, ad = Math.abs(dx), slow = D3(1.3, 1, .85), T = n => Math.max(30, Math.round(n * slow)); S.t++; if (S.mode === 'off') return; e.vx = e.vz = 0;
    if (W.flags.slow > 0 && !busy[S.mode] && S.mode !== 'sway' && S.mode !== 'nodance') { if (S.danced) { go('sway'); speak('Последний.', 90); } else { S.danced = 1; go('nodance'); speak('На работе не танцую.', 90); } }
    if (!S.phase && e.hp <= e.max / 2) { e.hp = e.max / 2; if (!busy[S.mode]) return breath(); }
    switch (S.mode) {
      case 'walk': { e.face = Math.sign(dx) || e.face; if (!live(h)) return; const q = order()[S.n % order().length], want = q === 'pat' ? 58 : q !== 'ram' ? 150 : 170, tx = clamp(h.x - Math.sign(dx || 1) * want, L0(), R0()); e.vx = clamp((tx - e.x) * .05, -1.15, 1.15) * D3(.8, 1, 1.2); e.vz = clamp((h.z - e.z) * .05, -.8, .8); e.walk += Math.abs(e.vx) + Math.abs(e.vz);
        if (S.t > D3(70, 46, 30) && (Math.abs(tx - e.x) < 24 || S.t > 130)) { S.n++; e.vx = e.vz = 0; S.dark = q === 'dark'; go(q === 'pat' ? 'patW' : q === 'ram' ? 'ramW' : 'faceW'); S.z = h.z; if (q === 'pat') speak(alt('pat', 'Ручки в стороны, досмотрик!', 'Теперь второй кармашек!'), 90); else if (q === 'dark') { speak('Экономим свет.', 90); Sound.sfx.key(); } else if (q === 'face') speak(alt('face', 'Не жмуримся!', 'Теперь в профиль!'), 80); else { speak('Вход закрыт!', 80); S.runs = S.runs > 0 ? S.runs : D3(1, 1, 2); } Sound.sfx.boing(); } break; }
      // «Досмотр»: красная полоса перед ним, потом объятие
      case 'patW': if (S.t < T(46) * .5) { e.face = Math.sign(dx) || e.face; e.vz = clamp((h.z - e.z) * .04, -.5, .5); } if (S.t >= T(48)) { go('pat'); e.vx = e.face * 5; Sound.sfx.dash(); S.missed = 1; } break;
      case 'pat': e.vx = S.t < 7 ? e.face * 4.4 : 0; if (S.t < 9) for (const q of W.heroes) { const f = (q.x - e.x) * e.face; if (!S.h && live(q) && q.inv <= 0 && f > -6 && f < 66 && Math.abs(q.z - e.z) < 14 && q.y < 28 && !['down', 'ko', 'script'].includes(q.st)) { if (hurt(q, { dmg: 7, src: e, dir: e.face, kb: 0, stop: 7, stun: 10 })) { S.h = q; if (live(q)) { release2(q); q.st = 'script'; q.pose = 115; go('hold', { taps: 0 }); } else S.h = null; return; } } }
        if (S.t > 12) { go('rest', { why: 'pat', len: D3(110, 90, 66) }); } break;
      // трясёт вниз головой, из карманов сыплется
      case 'hold': { const q = S.h; if (!q || !live(q)) { S.h = null; go('walk'); break; } q.inv = 0; q.onHit = () => q.st !== 'script' ? undefined : false; q.st = 'script'; q.pose = 115; q.x = e.x + e.face * 46; q.z = e.z + .5; q.y = 42 + Math.abs(Math.sin(S.t * .35)) * 14; q.vy = 0; q.face = S.t >> 3 & 1 ? 1 : -1; if (S.t % 18 === 4) { Sound.sfx.clank(); shake(3); const n = S.t / 18 | 0; fx((x, y) => c.drawImage(POCKET[n % 4](), Math.round(x) - 9, Math.round(y) - 9), q.x, 50, q.z + 1, 60, { vx: (n % 2 ? 1 : -1) * .7, vy: -.8 }); if (S.found = (S.found || 0) + 1, S.found < 5) fx(['НОСОК', 'ШТОПОР', 'ЕЩЁ НОСОК', 'ОГУРЕЦ'][n % 4], q.x + e.face * 34, 30 + (S.found % 3) * 11, q.z, 46, { txt: '#ffd84a' }); }
        if (S.t > 74 - S.taps * 7) { q.st = 'walk'; q.pose = undefined; q.y = 24; q.inv = 0; hurt(q, { dmg: 3, src: e, dir: e.face, kb: 4.4, up: 2.6, stop: 4 }); S.h = null; Sound.sfx.throw(); go('rest', { why: 'done', len: D3(70, 50, 34) }); } break; }
      // «Фейсконтроль»: луч медленно идёт за лицом, глубина спасает
      case 'faceW': e.face = Math.sign(dx) || e.face; S.z = near(S.z, h.z, .8); if (S.t >= T(50)) { go('face'); S.hitF = 0; Sound.sfx.charm(); } break;
      case 'face': S.z = near(S.z, h.z, D3(.3, .42, .6)); for (const q of W.heroes) if (!S.hitF && live(q) && (q.x - e.x) * e.face > 14 && Math.abs(q.z - S.z) < 11 && q.inv <= 0) { if (hurt(q, { dmg: 6, src: e, dir: e.face, kb: 1, stun: 20, stop: 5 })) { S.hitF = 1; q.slowT = 110; speak(alt('hit', 'В паспорте вы добрее!', 'Вот теперь похож!'), 90); } } if (S.t > (S.dark ? 130 : 74)) go('rest', { dark: 0, why: 'face', len: S.hitF ? D3(70, 50, 34) : D3(120, 96, 70) }); break;
      // «Вход закрыт»: линия на полу, разбег через весь зал
      case 'ramW': { const n = T(56); e.face = Math.sign(dx) || e.face; const back = e.face > 0 ? L0() : R0(); if (S.t < n * .62) { e.z = near(e.z, h.z, 1.5); S.z = e.z; } if (ad < 130) e.vx = clamp((back - e.x) * .06, -2, 2); if (S.t === Math.round(n * .62)) Sound.sfx.tick(); if (S.t >= n) { go('run'); Sound.sfx.dash(); } break; }
      case 'run': { e.vx = e.face * D3(4.4, 5.2, 6); e.walk += 5; strike(e, { box: [-4, 56], y: [0, 26], dz: 11, dmg: 13, kb: 4.4, up: 3.6, stop: 8 }); if (S.t % 3 === 0) puff(e.x - e.face * 20, e.z, 0, 2); if (S.t % 8 === 0) shake(2);
        if ((e.x - W.cam - VW / 2) * e.face > VW / 2 - 78) { e.vx = 0; if (--S.runs > 0) { go('ramW'); S.t = 16; e.face *= -1; puff(e.x, e.z, 0, 6); break; } shake(10); hitstop(8); Sound.sfx.stomp(); Sound.sfx.crash2(); for (let i = 0; i < 5; i++) fx('smash', e.x + e.face * (20 + i * 7), 20 + i * 8, e.z + 1, 22, { name: 'crate' }); go('stuck', { len: D3(190, 150, 110) }); speak('Я не застрял. Это мой пост.', 120); } break; }
      case 'stuck': if (S.t > S.len) { puff(e.x, e.z, 0, 6); Sound.sfx.pop(); e.face *= -1; go('walk'); } break;
      case 'rest': if (S.t > S.len) go('walk'); break;
      // медляк: сначала только нога, потом сам
      case 'nodance': e.face = 1; if (S.t % 23 === 0) { Sound.sfx.land(); puff(e.x + 16, e.z, 0, 1); } if (S.t > 96) { speak('Один. Медленный.', 110); go('sway'); } break;
      case 'sway': if (!(W.flags.slow > 0)) go('walk'); break;
      case 'end': if (S.t === 2) { for (const q of foes()) if (q !== e) { puff(q.x, q.z, 0, 6); q.gone = true; } } if (S.t === 120) { go('bag'); W.tip = null; const h = W.heroes[0]; if (!W.opts.coop) h.suit = BarArt.bare(); talk1(); } break;
      case 'bag': break;
      case 'menu': if (S.t % 34 === 10 && S.t < 100) Sound.sfx.throw(); if (S.t === 170) { go('cup'); Sound.sfx.item(); talk2(); } break;
      case 'bye': if (S.t > 46) { e.gone = true; W.boss = null; } break;
    }
  }
  // Половина здоровья: оба согнулись и меряются болячками
  function breath() { const h = hero(), e = S.e; freeHero(); go('breath'); W.zones = []; W.shots = []; e.face = Math.sign(h.x - e.x) || 1; for (const q of W.heroes) if (live(q)) { release2(q); q.st = 'script'; q.pose = 117; q.vx = q.vz = 0; q.y = 0; q.vy = 0; } h.face = -e.face; W.shake = 0; e.bub = null;
    say([['gena', 'Погоди. Спина.'], ['nik', 'Колено.'], ['gena', 'Чем мажете?'], ['nik', 'Мазью. Не помогает.'], ['gena', 'И мне не помогает. …Продолжим?']], () => { S.phase = B.phase = 1; S.n = 0; for (const q of W.heroes) if (q.st === 'script') { q.st = 'walk'; q.t = 0; q.pose = undefined; q.inv = 50; } go('walk', { t: -70 }); team(); flash('#fff4dc', 6); }); }
  function team() { speak('Коллеги, у нас рюкзак.', 120); const n = D3(1, 2, 2); for (let i = 0; i < n; i++) foe('guard', i + 1, i ? W.cam - 24 : W.cam + VW + 24, 24 + i * 26, BarArt.guard({ hp: D3(34, 44, 56), max: D3(34, 44, 56), cd: 80 })); const j = W.ents.find(q => q.kind === 'juke'); if (j && !j.ready) { j.ready = 1; j.cool = 0; } }
  const talk1 = () => say([['gena', 'Это же алкоголь.'], ['nik', 'Ну да.'], ['gena', 'В бар. Со своим.'], ['nik', 'А вы цены видели?']], () => go('menu'));
  const talk2 = () => say([['gena', '…Мне тоже налейте.'], ['nik', 'Всё! Свой бар открою! С рюкзаками можно!'], ['gena', 'А на входе кто стоять будет?'], ['nik', 'Никто!'], ['gena', '…Как никто?']], () => go('bye'));

  // Что вытряхнул из карманов
  const mk = f => { let k; return () => k = k || spr(18, 18, f); }, POCKET = [
    mk(g => { g.r(6, 2, 6, 9, '#f4f4fa'); g.r(6, 3, 6, 2, '#d83a4a'); g.r(6, 10, 10, 5, '#f4f4fa'); g.r(13, 11, 3, 4, '#d83a4a'); }),
    mk(g => { g.r(4, 3, 10, 3, '#c8864e'); g.r(8, 6, 2, 3, '#b8c4dc'); for (let i = 0; i < 4; i++) g.r(7 + (i & 1) * 2, 9 + i * 2, 3, 2, '#b8c4dc'); }),
    mk(g => { g.r(6, 2, 6, 9, '#6ab8e0'); g.r(6, 3, 6, 2, '#ffd84a'); g.r(6, 10, 10, 5, '#6ab8e0'); g.r(13, 11, 3, 4, '#ffd84a'); }),
    mk(g => { g.e(9, 9, 7, 3.4, '#5aa83a', '#3a7a2a', '#a8e070'); })];

  function sprite(e) {
    const a = enemyArt('gena', 0), X = a.extra, t = S.t, m = S.mode, d = talk[0];
    if (d && d.who === 'gena' && /^Лицо/.test(d.s)) return X.lamp[d.n > 14 ? 1 : 0];
    if (m === 'walk') return Math.abs(e.vx) + Math.abs(e.vz) > .2 ? a.walk[Math.floor(e.walk / 11) % 4] : a.idle[W.t >> 5 & 1];
    if (m === 'patW') return a.wind[t > 22 ? 1 : 0]; if (m === 'pat') return a.hit[0]; if (m === 'hold') return X.hug[t >> 3 & 1]; if (m === 'faceW' || m === 'face') return X.lamp[m === 'face' ? 1 : 0]; if (m === 'ramW') return X.aim[t > 26 && t >> 2 & 1 ? 1 : 0]; if (m === 'run') return X.ram[t >> 2 & 1]; if (m === 'stuck') return t < 14 ? a.hurt[0] : X.ram[0];
    if (m === 'rest') return S.why === 'pat' ? a.hit[1] : S.why === 'face' ? X.read[0] : a.idle[W.t >> 5 & 1]; if (m === 'nodance') return a.idle[t % 23 < 8 ? 1 : 0]; if (m === 'sway') return a.dance[Math.floor(Sound.beat()) & 1]; if (m === 'breath') return a.hit[1]; if (m === 'end') return t < 16 ? a.fall[0] : a.down[0]; if (m === 'bag') return a.idle[0]; if (m === 'menu') return X.read[t > 40 ? 1 : 0]; if (m === 'cup') return X.cup[0]; if (m === 'bye') return X.read[1]; return a.idle[0];
  }
  function drawGena(e, x, y) {
    const a = enemyArt('gena', 0), im = sprite(e), m = S.mode, f = e.face; let ox = 0, oy = 0;
    if (m === 'patW' && S.t > 18) ox = S.t >> 1 & 1 ? 1 : -1; if (m === 'stuck') { ox = S.t % 30 < 6 ? -f * 2 : 0; }
    if (m === 'faceW' || m === 'face') { const X = x + f * 60, Y = y - 86, zy = FLOOR + S.z, far = f > 0 ? VW + 10 : -10; c.globalAlpha = m === 'face' ? .5 : .12 + .1 * (S.t >> 2 & 1); c.fillStyle = m === 'face' ? '#fff4b0' : '#ff7a5a'; c.beginPath(); c.moveTo(X, Y - 3); c.lineTo(far, zy - 34); c.lineTo(far, zy + 11); c.lineTo(x + f * 30, zy + 11); c.lineTo(x + f * 24, zy - 9); c.lineTo(X, Y + 4); c.fill(); c.globalAlpha = 1; }
    drawSpr(im, x + ox, y + oy, a.ax, a.ay, f, e.flash > 2);
    if (m === 'stuck' && S.t > 13) for (let i = 0; i < 5; i++) { c.fillStyle = i & 1 ? '#8a5434' : '#c8864e'; const X = x + f * (44 + i * 6), Y = y - 46 + (i * 17) % 38; c.fillRect(Math.round(X - 8), Math.round(Y), 16, 4); c.fillStyle = INK; c.fillRect(Math.round(X - 8), Math.round(Y) + 4, 16, 1); }
    if (OPEN[m] && !(m === 'rest' && S.why === 'done') && W.t >> 3 & 1) text(c, 'БЕЙ!', x, y - 124, '#ffd84a', { align: 'center', scale: 2, line: INK });
    if (m === 'breath') { if (W.t >> 4 & 1) text(c, '...', x, y - 112, '#fff4dc', { align: 'center', line: INK }); }
    if (['bag', 'menu', 'cup', 'bye'].includes(m)) { const X = x + f * 58; if (m === 'bag') { c.globalAlpha = .35; c.fillStyle = '#ffe89a'; for (let i = 0; i < 7; i++) { const q = -2.6 + i * .35 + Math.sin(W.t * .01) * .1; c.beginPath(); c.moveTo(X, y - 20); c.lineTo(X + Math.cos(q) * 90, y - 20 + Math.sin(q) * 90); c.lineTo(X + Math.cos(q + .16) * 90, y - 20 + Math.sin(q + .16) * 90); c.fill(); } c.globalAlpha = 1; } BarArt.drawBag(X, y + 2, 2, 0, 1.5); }
  }

  B = Boss.gena = {
    name: 'ГЕННАДИЙ', sub: 'Старший смены. Двенадцатый час на ногах.', win: 'СМЕНА ОКОНЧЕНА!', col: '#c8384a', phases: 2, phase: 0, hideBar: false,
    start(W, from) {
      const hp = HP[W.diff], p = from ? 1 : 0; S = { mode: 'walk', t: 0, n: 0, phase: p, h: null, runs: 0, intro: !from && !W.falls ? 1 : 0, gx: 0 }; B.phase = p; B.hideBar = false; W.flags.slow = 0;
      S.e = addEnt({ kind: 'gena', boss: true, heavy: true, noStagger: true, team: 'e', x: W.cam + 370, z: 34, hp: p ? hp / 2 : hp, max: hp, w: 24, ht: 100, dz: 7, face: -1, coins: 12, walk: 0, step: stepGena, draw: drawGena,
        onHit(h, e) { if (S.mode === 'end' || S.mode === 'breath' || S.mode === 'bag') return false; h.dmg *= !OPEN[S.mode] || S.mode === 'rest' && S.why === 'done' ? .6 : 1.4; if (!S.badge && e.hp < e.max * .85 && S.mode === 'rest') { S.badge = 1; speak('Бейджик не трогаем!', 80); } return undefined; },
        onSolo(e) { hurt(e, { dmg: 26 * (W.mods.solo > 1 ? 1.5 : 1), src: hero(), stop: 0, type: 'solo' }); },
        onDead(e) { if (!S.phase) { e.hp = 1; return false; } freeHero(); e.hp = 1; e.inv = 1e9; e.bub = null; B.hideBar = true; W.flags.slow = 0; W.shots = []; W.zones = []; go('end'); shake(9); slowmo(40); Sound.sfx.stomp(); for (const h of W.heroes) { if (!live(h)) { h.hp = 1; h.gone = h.dying = false; } release2(h); h.st = 'script'; h.pose = 0; h.vx = h.vz = 0; h.y = 0; h.vy = 0; h.carry = null; h.courage = 0; h.x = clamp(e.x + (e.x > W.cam + 240 ? -96 : 96), W.cam + 50, W.cam + 430); h.face = Math.sign(e.x - h.x); h.inv = 0; } e.face = Math.sign(hero().x - e.x) || 1; return false; },
      }); BarArt.addJuke(W); if (p) team();
    },
    step(W) { BarArt.stepSlow(W); if (S.intro) S.gx += 3; },
    hpK: () => S.e ? (S.mode === 'end' ? 0 : S.e.hp / S.e.max) : 1,
    drawBack(W) {
      if (S.mode === 'patW') { const e = S.e, x = e.x - W.cam + (e.face > 0 ? 6 : -90), y = FLOOR + e.z; c.globalAlpha = .3 + .2 * (S.t >> 2 & 1); c.fillStyle = '#ff3a4a'; c.fillRect(Math.round(x), Math.round(y - 13), 84, 26); c.globalAlpha = 1; }
      if (S.mode === 'ramW') { const y = Math.round(FLOOR + S.z); c.globalAlpha = .28 + .2 * (S.t >> 2 & 1); c.fillStyle = '#ff3a4a'; c.fillRect(0, y - 12, VW, 24); c.globalAlpha = 1; for (let i = 0; i < 4; i++) { const X = 60 + i * 110 + (S.t * 3 % 40) * S.e.face; text(c, S.e.face > 0 ? '→' : '←', X, y - 4, '#fff4dc', { shadow: INK }); } }
    },
    // в темноте видно только луч фонаря и глаза
    drawFront() {
      if (S.mode === 'menu' && S.t > 4) { // меню: список копится, пока он читает
        const l = ['ВОДА 400', 'ЛЁД 250', 'СТУЛ 300'], w = Math.max(...l.map(q => Type.width(c, tr(q), 2))) + 24, x = Math.round(clamp(S.e.x - W.cam + S.e.face * 62 - w / 2, 6, VW - w - 6)); c.fillStyle = INK; c.fillRect(x - 2, 38, w + 4, 72); c.fillStyle = '#fff4dc'; c.fillRect(x, 40, w, 68); c.fillStyle = '#c8384a'; c.fillRect(x, 40, w, 3);
        l.forEach((q, i) => { if (S.t >= 10 + i * 34) text(c, q, x + w / 2, 48 + i * 20 - Math.max(0, 14 + i * 34 - S.t), '#a82c40', { align: 'center', scale: 2 }); });
      }
      if (!S.dark || S.mode !== 'faceW' && S.mode !== 'face') return; const e = S.e, f = e.face, x = e.x - W.cam, y = FLOOR + e.z, X = x + f * 60, Y = y - 86, zy = FLOOR + S.z, far = f > 0 ? VW + 10 : -10, k = S.mode === 'face' ? 1 : Math.min(1, S.t / 24); c.save(); c.beginPath(); c.rect(0, 0, VW, VH); if (S.mode === 'face') { c.moveTo(X, Y - 3); c.lineTo(far, zy - 34); c.lineTo(far, zy + 11); c.lineTo(x + f * 30, zy + 11); c.lineTo(x + f * 24, zy - 9); c.closePath(); } c.globalAlpha = .86 * k; c.fillStyle = '#0a0614'; c.fill('evenodd'); c.globalAlpha = 1; for (const h of W.heroes) if (live(h) && W.t % 150 > 6) { const hx = Math.round(h.x - W.cam), hy = Math.round(FLOOR + h.z - h.y - 35); c.fillStyle = '#fff4dc'; c.fillRect(hx - 5, hy, 4, 4); c.fillRect(hx + 2, hy, 4, 4); c.fillStyle = INK; c.fillRect(hx - 4 + (h.face > 0 ? 1 : 0), hy + 1, 2, 2); c.fillRect(hx + 3 + (h.face > 0 ? 1 : 0), hy + 1, 2, 2); } c.restore();
    },
    sprites(W) { if (!S.intro || S.gx > 220) return []; return [{ x: W.cam + 440 + S.gx, z: 12, draw(x, y) { const a = enemyArt('guard', 0), d = talk[0], pt = d && d.who === 'guard'; drawSpr(pt ? a.extra.reach[1] : a.idle[0], x, y, a.ax, a.ay, S.gx ? 1 : -1, 0); } }]; },
  };
  BossStage.gena = {
    id: 'gena', bg: 'bar', music: Sound.SONGS.b_gena ? 'b_gena' : 'b_vadim', bossMusic: Sound.SONGS.b_gena ? 'b_gena' : 'b_vadim', len: 960, winText: 'СМЕНА ОКОНЧЕНА!', bgOpt: W => ({ slow: W.flags.slow > 0 }),
    arenas: [{ x: 480, boss: 'gena', items: [['bottle', 90, 20], ['pickle', 60, 58]], say: [['gena', 'Так. Кто это у нас тут дерётся?'], ['guard', 'Он первый начал!'], ['gena', 'Лицо проходит. Шорты нет.'], ['nik', 'Мы вместе пришли!']] }],
    init(W) { enemyArt('gena', 0); enemyArt('guard', 1); W.cam = W.minX = 480; W.heroes.forEach((h, i) => { h.x = 560 - i * 20; }); },
    heroStep(h, H, K) { if (S.mode === 'hold' && S.h === h) { if (K.a || K.b || K.l || K.r) { S.taps++; Sound.sfx.pick(S.taps); } return true; } return false; },
    hud(W) { if (S.mode === 'hold' && S.t < 60) text(c, hintKeys('ЖМИ {a}!'), 240, 96, '#ffd84a', { align: 'center', scale: 2, line: INK }); },
  };
  const face = (id, sx, sy, n) => (x, y) => { const a = enemyArt(id, 0); c.drawImage(a.idle[0], a.ax + sx, a.ay + sy, n, n, x, y, 48, 48); };
  PORTRAIT.gena = face('gena', -20, -110, 48); PORTRAIT.guard = face('guard', -11, -61, 24);
  addTR(`ГЕННАДИЙ|GENNADY|GUENNADI
Старший смены. Двенадцатый час на ногах.|Shift manager. Twelfth hour on his feet.|Jefe de turno. Doce horas de pie.
СМЕНА ОКОНЧЕНА!|SHIFT'S OVER!|¡FIN DEL TURNO!
Так. Кто это у нас тут дерётся?|Now then. Who's been fighting?|A ver. ¿Quién se está pegando aquí?
Он первый начал!|He started it!|¡Ha empezado él!
Лицо проходит. Шорты нет.|The face can come in. The shorts can't.|La cara pasa. El pantalón corto, no.
Мы вместе пришли!|We came together!|¡Venimos juntos!
Ручки в стороны, досмотрик!|Arms out, little pat-down!|¡Bracitos en cruz, cacheíto!
Теперь второй кармашек!|Now the other little pocket!|¡Ahora el otro bolsillito!
Теперь в профиль!|Now in profile!|¡Ahora de perfil!
Вот теперь похож!|Now it looks like you!|¡Ahora sí se parece!
Последний.|Last one.|El último.
Не жмуримся!|No squinting!|¡Sin cerrar los ojitos!
В паспорте вы добрее!|You look nicer in your passport!|¡En el carné sale más simpático!
Вход закрыт!|Entrance closed!|¡Cerrado el paso!
Я не застрял. Это мой пост.|I'm not stuck. This is my post.|No estoy atascado. Es mi puesto.
Коллеги, у нас рюкзак.|Colleagues, we have a backpack.|Compañeros, tenemos una mochila.
Бейджик не трогаем!|Hands off the name badge!|¡La chapita no se toca!
На работе не танцую.|I don't dance on duty.|De servicio no bailo.
Один. Медленный.|One. A slow one.|Uno. Lento.
Погоди. Спина.|Hang on. My back.|Espere. La espalda.
Колено.|Knee.|La rodilla.
Чем мажете?|What do you rub on it?|¿Y qué se da?
Мазью. Не помогает.|Ointment. Doesn't work.|Una pomada. No hace nada.
И мне не помогает. …Продолжим?|Mine neither. ...Shall we?|A mí tampoco. ...¿Seguimos?
Это же алкоголь.|This is alcohol.|Esto es alcohol.
Ну да.|Well, yes.|Pues sí.
В бар. Со своим.|To a bar. You brought your own.|A un bar. Se trae lo suyo.
А вы цены видели?|Have you seen the prices?|¿Ha visto los precios?
…Мне тоже налейте.|...Pour me one too.|...Póngame una a mí también.
Всё! Свой бар открою! С рюкзаками можно!|That's it! I'm opening my own bar! Backpacks welcome!|¡Se acabó! ¡Abro mi propio bar! ¡Con mochila, se entra!
А на входе кто стоять будет?|And who'll stand at the door?|¿Y quién estará en la puerta?
Никто!|Nobody!|¡Nadie!
…Как никто?|...What do you mean, nobody?|...¿Cómo que nadie?
НОСОК|A SOCK|CALCETÍN
ЕЩЁ НОСОК|ANOTHER SOCK|OTRO CALCETÍN
ШТОПОР|CORKSCREW|SACACORCHOS
ОГУРЕЦ|PICKLE|PEPINILLO
ВОДА 400|WATER 400|AGUA 400
ЛЁД 250|ICE 250|HIELO 250
СТУЛ 300|CHAIR 300|SILLA 300
БЕЙ!|HIT!|¡DALE!
ЖМИ {a}!|MASH {a}!|¡PULSA {a}!`);
})();

addTR(`Экономим свет.|Saving electricity.|Ahorramos luz.`);
