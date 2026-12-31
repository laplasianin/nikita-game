// Босс «Кирюшка»: норма. Три подхода (коворкинг: норма строчек; площадка: турник и накат; код-ревью: «Копипаста!») и дуэль на подтягивания.
// Всю третью фазу и дуэль позади горит вывеска «ПРОД: РАБОТАЕТ»; в миг победы Никиты буквы падают на пол и там остаются.
// На экране один счётчик: строчки, а во время нормы на том же месте её задание.
//
// K — всё состояние боя, создаётся заново в start(). Ход Кирюшки — e.st:
//   idle → chase → wind → act → rest          удары рукой и ногой
//   aim → toss                                стикеры с задачами
//   flee → code → push                        ноутбук: щит, строчки кода, залп с одной свободной линией
//   order, small                              объявил норму / «Маловато!» и ударная волна
//   toBar → hop → sun → revv → roll           «солнышко» и накат колесом; стойка на пути — crash
//   leap → perch → dive                       третья фаза: прыжки по турникам
//   prod → fix → …                            «ПРОД УПАЛ!», один раз в третьей фазе: бросил драку и чинит, полоску «ЧИНИТ» сбивают удары
//       сбил: dizzy (долгое окно) → bell ×1;  починил: joy → bell ×3 (штанга в пол, волну перепрыгнуть) → dizzy, не может её поднять
//   leap → set                                «Ещё подход!»: висит и считает, герою норма на турнике
//   dizzy, flinch, out, in                    оглушён, сбит, смена подхода
{
  const DX = [0, 0, 10, 18, 0, 0, 0, 0, 0, 18, 8, 26, 0, 0, 0, 0], BAR_H = 71, THR = [2 / 3, 1 / 3], DUEL_AT = .08;
  const sheet = new Image(); if (typeof KIR_PNG !== 'undefined') sheet.src = KIR_PNG;
  const sheet2 = new Image(); if (typeof KIR2_PNG !== 'undefined') sheet2.src = KIR2_PNG; // второй лист: кадры 16–31, опора уже выровнена
  const ok = () => sheet.complete && sheet.naturalWidth > 0, ok2 = () => sheet2.complete && sheet2.naturalWidth > 0, OLD = [8, 8, 9, 1, 2, 14, 3, 1, 14, 14, 14, 14, 3, 3, 10, 1]; // OLD — чем заменить, пока второй лист не загрузился
  // Кадр листа: опора в подошвах; rot крутит вокруг точки (0, -py)
  function kir(f, x, y, face = 1, sc = .5, o = {}) {
    const S2 = f > 15 && ok2(); if (f > 15 && !S2) f = OLD[f - 16];
    if (!ok()) { c.fillStyle = '#3a5a7a'; c.fillRect(x - 14, y - 72, 28, 72); return; }
    c.save(); c.translate(Math.round(x), Math.round(y)); if (o.a !== undefined) c.globalAlpha = o.a; if (o.rot) { c.translate(0, -o.py); c.rotate(o.rot); c.translate(0, o.py); } c.scale(face * sc, sc * (o.sy || 1));
    const q = o.cut || 0, im = S2 ? sheet2 : sheet, g = f & 15; c.drawImage(o.white ? hitOf(im) : im, g % 4 * 192 + q, (g >> 2) * 192, 192 - q * 2, 192, -96 + q + (o.dx === undefined ? DX[f] || 0 : o.dx), -182 - (f === 13 ? 58 : 0), 192 - q * 2, 192); c.restore();
  }
  PORTRAIT.kir = (x, y, t) => { if (ok()) { const f = talk.length && talk[0].who === 'kir' && talk[0].n < tr(talk[0].s).length && (t >> 3) & 1 ? 1 : 0; c.drawImage(sheet, f * 192 + 52, f ? 34 : 24, 88, 88, x + 2, y + 4, 44, 44); } };

  // --- Мир третьей фазы: ночная крыша из кода, рисуется один раз ---
  const GL = '01<>{}[]();=+*/$#&!?xyifn'; let world = null, drops = [];
  function buildWorld() {
    if (world) return; world = mkCanvas(480, 270); const g = world.getContext('2d'), R = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const sky = ['#02060c', '#03100f', '#051c18', '#083024', '#0d4a34']; for (let y = 0; y < 180; y += 2) for (let x = 0; x < 480; x += 2) { const k = y / 180 * 4, i = Math.floor(k); R(x, y, 2, 2, sky[Math.min(4, i + (k - i > BAYER[(y / 2 % 4) * 4 + x / 2 % 4] ? 1 : 0))]); }
    const row = (s, n, h0, h1, col, top, win) => { let x = -10; for (let i = 0; i < n; i++) { const w = 34 + rnd(s + i) * 34, h = h0 + rnd(s + i * 3) * (h1 - h0), y = 178 - h; R(x, y, w, h, col); R(x, y, w, 1, top); R(x, y, 1, h, top); for (let q = y + 6; q < 172; q += 8) { const len = rnd(q + x) * (w - 12); if (len > 5) { const ind = rnd(q * 3 + x) * 8; R(x + 5 + ind, q, Math.min(len, w - 10 - ind), 2, win[Math.floor(rnd(q * 7 + x) * win.length)]); } } x += w + 2; } };
    row(11, 12, 70, 132, '#06201c', '#0f4a38', ['#0f5a40', '#0c4634', '#146a4a']); row(47, 11, 34, 84, '#03120f', '#17704e', ['#1f9a62', '#167a50', '#d8a83a', '#1f9a62', '#c84a5a']);
    for (let z = 0; z < 72; z++) { const k = z / 72; R(0, 178 + z, 480, 1, z % 2 ? '#0a1c1a' : '#0c2320'); if (rnd(z) < .3) R(rnd(z + 5) * 460, 178 + z, 12 + 20 * k, 1, '#123a30'); }
    for (const z of [0, 14, 30, 48, 69]) R(0, 178 + z, 480, 1, '#1c6a4c'); for (let i = -9; i <= 9; i++) for (let z = 0; z < 70; z++) R(240 + i * (34 + z * .32), 178 + z, 1, 1, '#154e3a');
    R(0, 248, 480, 2, '#3adf8a'); R(0, 250, 480, 20, '#04100e'); for (let x = 0; x < 480; x += 24) R(x, 252, 1, 18, '#0f4a38');
    drops = [0, 1, 2, 3, 4, 5].map(n => { const s = mkCanvas(8, 176), q = s.getContext('2d'), L = 10 + n * 2; for (let i = 0; i < L; i++) { q.globalAlpha = i === L - 1 ? 1 : (i + 1) / L * .75; text(q, GL[Math.floor(rnd(n * 31 + i) * GL.length)], 0, 168 - (L - 1 - i) * 8, i === L - 1 ? '#d8ffe8' : '#3adf8a'); } return s; });
  }
  const rain = (n, sp, a, w = 8) => { c.globalAlpha = a; for (let i = 0; i < n; i++) { const s = drops[i % 6], H = 176 * w / 8, v = (.8 + rnd(i + 9) * 1.4) * sp; c.drawImage(s, Math.floor(i * 480 / n + rnd(i) * 6), Math.round((frame * v + rnd(i * 7) * 900) % (270 + H * 1.4) - H), w, H); } c.globalAlpha = 1; };

  // --- Состояние ---
  let K = null; const D = () => W.diff, set = (e, st) => { e.st = st; e.t = 0; e.vx = e.vz = 0; e.rot = 0; };
  const CODE = ['x++', 'if(!x)', 'NaN', 'git add', 'null', 'while', '{ { {', 'TODO', '!== ==', 'x = x', 'npm i', 'return'];
  const HURT = ['Как это минус 300 строк?!', 'Верни строчки!', 'Это была лучшая часть!'], FIN = ['swing', 'upper', 'smash', 'tackle', 'air', 'slam'];
  const THROW = ['bottle', 'crate', 'barrel', 'lunchbox', 'mop', 'siphon'];
  const target = e => hero(e.x, e.z), L = () => W.cam, txtFx = (s, x, y, z, col = '#8affb0', n = 50) => fx(s, x, y, z, n, { txt: col });
  const say2 = (s, n = 110) => sayUp(K.e, s, n);
  // from — фаза, с которой продолжить после поражения
  function start(w, from = 0) {
    from = clamp(from | 0, 0, 2);
    buildWorld(); if (ok()) hitOf(sheet); if (ok2()) hitOf(sheet2); W.stage.noBg = false; W.items = []; for (const h of W.heroes) { h.hang = null; h.hangCd = 0; }
    const hp = Math.round([850, 1160, 1160][D()] * (W.opts.coop ? 1.7 : 1));
    const e = addEnt({ kind: 'boss', boss: true, heavy: true, noStagger: true, x: L() + 372, z: 36, hp, w: 14, ht: 72, dz: 3, face: -1, step: stepKir, draw: drawKir, onHit, onDead: q => { q.hp = 1; return false; }, st: 'idle' });
    K = { e, ph: 0, cd: 50, lines: 0, reps: 0, norm: null, fin: '', finN: 0, extra: 0, hint: null, hung: 0, normT: 420, combo: W.combo, bars: [], lap: [], weak: 0, poise: 0, minus: 0, last: '', chainN: 0, tr: null, duel: null, rainT: 120, itemT: 500, lost: 0, won: false, card: 0, trail: [], shown: 0, bumps: 0, big: 0, bigT: -999, pr: null, marks: [], t3: W.t, signT: 0, rage: 0 }; W.stage.noAssist = false;
    setPhase(from); if (from) { e.hp = Math.round(hp * THR[from - 1]); K.normT = 330; K.last = 'chase'; if (lesson()) K.normT = 60; if (from === 2 && W.flags.kirBig) { K.big = 2; e.hp = Math.round(hp * .28); } if (from === 2 && W.flags.kirSet) { K.extra = K.setWon = 1; e.hp = Math.round(hp * .14); } } W.botTarget = bot; // подход уже засчитан: после падения его не повторяем
    if (!from && !W.flags.kirCard) { W.flags.kirCard = 1; K.card = 170; } else say2('Ну что, новый подход?');
  }
  function setPhase(n) { K.ph = Boss.kir.phase = n; K.t3 = W.t; W.stage.noBg = n === 2; K.bars = [[], [[104, 22], [376, 22], [240, 52]], [[84, 40], [240, 18], [396, 40]]][n].map(([x, z]) => ({ x: L() + x, z, sh: 0 })); W.items = W.items.filter(i => i.name === 'coin'); supply(); }
  function supply() { const P = [[['bottle', 90, 60], ['crate', 250, 14], ['bottle', 420, 60]], [['bottle', 60, 60], ['crate', 300, 62], ['pickle', 200, 14], ['bottle', 440, 50]], [['crate', 60, 16], ['bottle', 430, 62], ['lunch', 240, 62], ['bottle', 170, 14]]][K.ph]; for (const [n, x, z] of P) item(n, L() + x, z, 60); }
  const hint = (s, n = 300) => { K.hint = { s, n }; }, barHint = () => { if (W.flags.kirRoll) return; W.flags.kirRoll = 1; hint('Прыгни к турнику и держи {b}: накат не достанет', 300); };
  // Боту: в норму бить ноутбуки, в дуэли жать только в зелёном
  function bot(h) { if (K.duel) { const d = K.duel, g = d.st === 'play' && !d.lock && Math.abs(d.u - d.gz) < d.gw; return { x: h.x + (g ? 24 : 300), z: h.z, w: 10 }; } if (K.norm && K.norm.kind === 'lines') { let b = null, bd = Math.abs(K.e.x - h.x); for (const q of K.lap) if (live(q)) { const d = Math.abs(q.x - h.x) + Math.abs(q.z - h.z); if (d < bd) { bd = d; b = q; } } return b; } if (K.norm && K.norm.kind === 'reps') { let b = null, bd = 1e9; for (const q of K.bars) if (!q.who && Math.abs(q.x - h.x) < bd) { bd = Math.abs(q.x - h.x); b = q; } return b && { x: b.x + (h.x < b.x ? 22 : -22), z: b.z, w: 1, st: 'down' }; } return null; }

  // --- Счётчики и норма ---
  function countHits() { const n = W.combo >= K.combo ? W.combo - K.combo : W.combo; K.combo = W.combo; if (!n) return; let a = 0; for (let i = 0; i < n; i++) a += 2 + Math.min(4, Math.floor((W.combo - i) / 5)); addLines(a); }
  function addLines(a) { K.lines += a; K.pop = 10; if (K.norm && K.norm.kind === 'lines') K.norm.got += a; }
  // Турник новичку: первая норма второй фазы всегда «на турник», и первые пять секунд никто не бьёт
  const lesson = () => K.ph === 1 && !W.flags.kirBar, calm = () => K.norm && K.norm.calm > 0;
  function order() {
    const first = lesson(), reps = K.ph > 0 && K.bars.length && (first || K.orders % 3 === 1); K.orders = (K.orders || 0) + 1; const need = reps ? [2, 3, 3][D()] : [28, 40, 50][D()] + K.ph * 5, sec = reps ? 12 : 10;
    K.norm = { kind: reps ? 'reps' : 'lines', need, got: 0, t: sec * 60 + 50, T: sec * 60, calm: first ? 300 : 0 }; if (first) W.calm = W.t + 300; banner(reps ? need + ' РАЗА НА ТУРНИКЕ!' : 'НОРМА СТРОК: ' + need + '!', 80, '#8affb0'); K.hint = null; say2(reps ? pick(['Теперь руками!', 'Пол отменили!']) : K.orders === 1 ? 'Гитара строчек не пишет!' : pick(['Норма выросла. Я кормил!', 'Клавиатура остыла!']), 120); Sound.sfx.power();
    if (!reps) { const h = target(K.e); for (let i = 0; i < 3; i++) { const x = clamp(h.x + [-90, 70, 170][i], L() + 40, L() + 440), z = [16, 58, 34][i]; K.lap.push(addEnt({ kind: 'laptop', part: true, boss: true, heavy: true, noStagger: true, x, z, hp: 12, w: 13, ht: 26, y: 90 + i * 24, face: 1, st: 'lap', step: q => { q.t++; if (q.t > 700) q.gone = true; }, draw: drawLap, onDead: q => { q.gone = true; addLines(6); txtFx('+6', q.x, 40, q.z); fx('smash', q.x, 14, q.z, 18, {}); fx('star', q.x, 30, q.z, 20); Sound.sfx.crystal(); return false; } })); } }
    if (!first) interns();
  }
  const interns = () => { if (W.ents.filter(q => q.intern && live(q)).length < 1) intern(1 + (W.opts.coop ? 1 : 0)); };
  function intern(n) { for (let i = 0; i < n; i++) { const s = K.e.x > L() + 240 ? -1 : 1, q = foe(['gop', 'bum', 'auditor'][K.ph], 2, L() + (s > 0 ? 504 : -24), 20 + i * 30 + ri(0, 16), { intern: true, bark: 0, coins: 1 }); q.hp = q.max = Math.round(q.max * .75); sayUp(q, pick(['Я на испытательном!', 'Я вообще-то дизайнер!', 'Мне обещали печеньки!', 'Это точно стажировка?']), 120); } }
  function normStep() {
    const n = K.norm; if (!n) { if (K.normT > 0) K.normT--; return; } n.t--; if (n.calm > 0 && --n.calm === 0) interns(); if (n.t < 180 && n.t % 60 === 0 && n.t > 0) Sound.sfx.tick();
    if (n.got >= n.need) { const l = n.kind === 'reps' && lesson(); if (n.kind === 'reps') W.flags.kirBar = 1; closeNorm(); K.roll = l; // урок сдан: короткая передышка, и сразу накат — от него спасает тот же турник
      K.normT = 1000; K.setWon = n.set; if (n.set) W.flags.kirSet = 1; flash('#a8ffc8', 14); shake(8); hitstop(8); slowmo(30); Sound.sfx.cheer(); banner('НОРМА ВЫПОЛНЕНА!', 90, '#ffd84a'); say2(pick(['Норма?! Не может быть!', 'А если пробелы не считать?', 'Пересчитаю. Дважды!']), 150); stun(l ? 110 : n.set ? 240 : [260, 220, 180][D()], 2, n.set ? 'bar' : 'sad'); }
    else if (n.t <= 0 && (n.kind !== 'reps' || (W.flags.kirBar = 1)) && ['idle', 'rest', 'chase', 'flinch', 'set'].includes(K.e.st)) { closeNorm(); K.normT = 780; banner('МАЛОВАТО!', 80, '#ff5a4a'); say2(pick(['Это аванс?', 'Это за пустые строки!', 'Я до завтрака больше пишу!'])); Sound.sfx.boo(); set(K.e, 'small'); }
  }
  function closeNorm() { if (calm()) interns(); W.calm = Math.min(W.calm || 0, W.t); K.norm = null; for (const q of K.lap) if (live(q)) { q.gone = true; puff(q.x, q.z, 0, 3); } K.lap = []; }
  // how и flip нужны только рисованию: что с ним случилось и куда он при этом смотрит
  function stun(n, mul, how = 'sad') { const e = K.e; e.flip = how === 'crash' ? K.dir : e.face; e.how = how; set(e, 'dizzy'); e.dizzy = n; e.y = 0; e.vy = 0; e.inv = 0; K.weak = mul; K.trail = []; e.x = clamp(e.x, L() + 40, L() + 440); W.zones = W.zones.filter(z => !z.kir); Sound.sfx.boing(); }

  // --- Попадания в Кирюшку ---
  function onHit(h, e) {
    if (K.tr || K.duel || K.won) return false; const thrown = h.type === 'body' || h.type === 'shot' && h.shot && THROW.includes(h.shot.name);
    if (e.st === 'roll' || e.st === 'revv' || e.st === 'sun') { if (!thrown) { if (K.minus <= 0) { K.minus = 12; Sound.sfx.clank(); fx('spark', e.x, 34, e.z + 1, 8); } return false; } K.minus = 0; }
    if (e.st === 'set' && h.src && h.src.team === 'h') { h.dmg *= .5; if (!K.mix && !K.mixed) { K.mix = 34; K.mixed = 1; sayUp(h.src, 'Сорок два!', 60); Sound.sfx.pick(6); } if (h.type === 'melee') return; }
    if (e.st === 'fix') { const p = K.pr; p.hits++; p.fix -= thrown ? 20 : [8, 7, 6][D()] * (h.heavy ? 1.7 : 1); K.jolt = W.t; h.dmg *= .5; Sound.sfx.clank(); if (thrown) txtFx('-300 СТРОК!', e.x, 116, e.z, '#ff5a4a', 80); else fx(pick(GL.split('')), e.x + ri(-14, 14), 40, e.z + 1, 30, { txt: '#8affb0', vx: (rng() - .5) * 2, vy: 1.4 }); if (p.hits > 3 && K.hint) K.hint.n = Math.min(K.hint.n, 130); if (p.fix <= 0) broken(); return; }
    if (thrown) { if (K.minus <= 0) { K.minus = 50; fx('-300 СТРОК!', e.x, 116, e.z, 80, { txt: '#ff5a4a' }); say2(pick(HURT), 130); h.dmg += 12; shake(5); Sound.sfx.boo(); if (e.st === 'roll' || e.st === 'sun' || e.st === 'revv') crash(); else if (e.st === 'code') breakCode(); else if (e.st !== 'dizzy') { set(e, 'flinch'); e.stunT = 56; e.flip = -(h.dir || -e.face); } } }
    else if (e.st === 'code') { K.shield -= h.heavy ? 2 : 1; K.jolt = W.t; h.dmg = 1; fx('spark', e.x + e.face * 16, 40, e.z + 1, 8); Sound.sfx.clank(); if (K.shield <= 0) breakCode(); return; }
    if (K.ph === 2 && h.type === 'melee' && h.src && FIN.includes(h.src.mv)) review(h, e);
    if (h.shot && h.shot.name === 'sticker' && rng() < .4) say2(pick(['Это не моя задача!', 'Возврат? На меня?!']));
    if (e.st === 'dizzy' && K.weak > 1) { h.dmg *= K.weak; if ((W.t & 3) === 0) txtFx('x2', e.x + 18, 84, e.z, '#ffd84a', 24); }
    else if (['idle', 'chase', 'wind', 'aim', 'rest'].includes(e.st) && h.dmg) { K.poise += h.dmg; if (K.poise > [34, 48, 62][D()]) { K.poise = 0; set(e, 'flinch'); e.stunT = 30; e.flip = -(h.dir || -e.face); e.vx = (h.dir || 1) * 2.4; } }
  }
  // Код-ревью: третий одинаковый сильный удар подряд списан наполовину, зато смена приёма после замечания бьёт в полтора раза
  function review(h, e) {
    const m = h.src.mv; if (m === K.fin) K.finN++; else { if (K.finN >= 3) { h.dmg *= 1.5; txtFx('СВОЙ КОД!', e.x, 112, e.z, '#8affb0', 60); Sound.sfx.strum(true, 7); K.hint = null; } K.fin = m; K.finN = 1; }
    if (K.finN < 3) return; h.dmg *= .5; txtFx('КОПИПАСТА!', e.x, 112, e.z, '#ff7a5a', 60); Sound.sfx.bad(); if (K.finN === 3) say2('Копипаста! Не считаю!', 90); if (!K.copy || K.finN % 3 === 0) hint('Меняй удар: {a} вместе с {u} или {d}', 260); K.copy = 1;
  }
  function breakCode() { const e = K.e; banner('НЕ СОХРАНИЛОСЬ!', 70, '#ffd84a'); say2('Я же не нажал «сохранить»!'); for (let i = 0; i < 9; i++) fx(pick(GL.split('')), e.x + ri(-20, 20), 20 + ri(0, 40), e.z + 1, 34, { txt: '#8affb0', vx: (i - 4) * .7, vy: 1.2 }); shake(5); stun([130, 105, 90][D()], 1.4); }
  function crash() { const e = K.e; shake(10); hitstop(8); slowmo(20); flash('#ffffff', 5); Sound.sfx.slam(); Sound.sfx.clank(); banner('В СТОЙКУ!', 60, '#ffd84a'); say2(pick(['Турник... подвинули...', 'Вас двое? Засчитаю... обоих...', 'Этот подход не считаем!']), 140); K.bumps++; K.hung = 1; K.hint = null; stun([220, 180, 150][D()], 1.7, 'crash'); }

  // --- «ПРОД УПАЛ!»: один раз в третьей фазе, до «Ещё подход!» ---
  // K.big: 0 ещё не было, 1 идёт, 2 позади. K.pr.st: crack вывеска трещит, down упала, fix чинит, off погасла (сбили), bell штанга
  const BELLW = () => [92, 74, 66][D()], hush = on => { W.stage.noAssist = on; };
  function endBig() { K.pr = null; K.big = 2; K.bigT = W.t; W.flags.kirBig = 1; hush(false); }
  function signOn() { K.signT = W.t + 300; Sound.sfx.power(); fx('star', L() + 410, 90, 0, 20); }
  function bigStep() {
    const e = K.e, p = K.pr; if (K.ph !== 2) return;
    if (!p) { if (!K.big && !K.extra) { e.hp = Math.max(e.hp, Math.round(e.max * .24)); if (W.t - K.t3 > 420 && (e.hp <= e.max * .3 || W.t - K.t3 > 1000) && live(target(e)) && ['idle', 'rest', 'chase', 'flinch', 'aim'].includes(e.st) && !(W.soloT > 0) && W.t >= (W.soloEnd || 0) && !(W.as && W.as.id) && !talk.length) beginBig(); } return; }
    p.t++; if (p.title > 0) p.title--; e.hp = Math.max(e.hp, Math.round(e.max * .1)); for (const h of W.heroes) h.courage = Math.min(h.courage, 99); // соло подождёт
    if (p.st === 'off' && p.t > 170) { signOn(); endBig(); }
  }
  function beginBig() {
    clean(); const e = K.e; K.big = 1; K.pr = { st: 'crack', t: 0, fix: 42, hits: 0 }; hush(true); set(e, 'prod'); e.y = 0; K.weak = K.poise = 0; K.hint = null; e.bub = null; K.bars[0].tilt = 1; hitstop(16); shake(9); Sound.sfx.crystal(); Sound.sfx.clank();
    for (let i = 0; i < 9; i++) K.marks.push({ k: 'note', x: L() + 36 + i * 50 + ri(-14, 14), z: 6 + (i * 23 + ri(0, 9)) % 60, a: rng() * 3, t: W.t + 34 + i * 2 });
  }
  function broken() { const e = K.e, p = K.pr; p.st = 'off'; p.t = 0; K.hint = null; K.rage = W.t - K.t3 < 2700; banner('НЕ ПОЧИНИЛ!', 90, '#ffd84a'); say2('Оно само!', 130); shake(10); hitstop(10); slowmo(24); Sound.sfx.crystal(); Sound.sfx.slam(); Sound.sfx.boo(); fx('smash', e.x + e.face * 14, 34, e.z + 1, 18, {}); for (let i = 0; i < 10; i++) fx(i & 1 ? 'spark' : pick(GL.split('')), e.x + e.face * 14 + ri(-16, 16), 26 + ri(0, 34), e.z + 1, 34, i & 1 ? {} : { txt: '#ffd84a', vx: (i - 5) * .6, vy: 1.6 }); stun([250, 215, 180][D()], 1.6, 'bar'); }
  function fixed() { const e = K.e, n = Math.round(Math.min(e.max * .08, e.max * THR[1] - e.hp)); if (n > 0) { e.hp += n; txtFx('+' + n, e.x, 118, e.z, '#8affb0', 70); } K.hint = null; K.pr.st = 'bell'; signOn(); banner('ПОЧИНИЛ!', 80, '#ff5a4a'); say2('Работает! Никто не заметил!', 170); Sound.sfx.cheer(); set(e, 'joy'); }
  function startBell(n) { K.pr = Object.assign(K.pr || { t: 0 }, { st: 'bell', n, i: 0 }); K.big = 1; hush(true); set(K.e, 'bell'); hint('ПРЫГАЙ ЧЕРЕЗ ВОЛНУ!', n > 1 ? 330 : 200); Sound.sfx.power(); }
  function bellHit(e) { shake(14); hitstop(5); Sound.sfx.slam(); Sound.sfx.stomp(); Sound.sfx.clank(); fx('ring', e.x, 0, e.z, 22); puff(e.x, e.z, 0, 8); if (K.marks.filter(q => q.k === 'crack').length < 3) K.marks.push({ k: 'crack', x: e.x + [0, -34, 36][K.pr.i], z: clamp(e.z + [2, 12, -8][K.pr.i], 6, 60), a: K.pr.i * 2.1 + 1, t: W.t }); K.pr.i++; }

  // --- Ход Кирюшки ---
  const walkTo = (e, x, z, sp) => { const dx = x - e.x, dz = z - e.z; e.vx = near(e.vx, clamp(dx * .1, -sp, sp), .3); e.vz = near(e.vz, clamp(dz * .1, -sp * .7, sp * .7), .2); e.walk = (e.walk || 0) + Math.abs(e.vx) + Math.abs(e.vz); return Math.abs(dx) < 5 && Math.abs(dz) < 4; };
  const face = (e, h) => { e.face = Math.sign(h.x - e.x) || e.face; };
  const windT = () => Math.max(30, [46, 38, 33][D()] - K.ph * 3), alert = e => fx('!', e.x, 92, e.z, 26, { txt: '#ff3a4a' });
  function choose(e) {
    // В третьей фазе задание одно: ещё подход (beginSet), потом дуэль. Две акробатики подряд он там не делает: иначе по нему некогда ударить
    if (!K.norm && K.normT <= 0 && K.ph < 2) { set(e, 'order'); order(); return; } if (calm()) { set(e, 'idle'); K.cd = 20; return; } const h = target(e), busy = !!K.norm; let o = K.ph === 0 ? [['chase', 5], ['aim', 3], ['flee', busy ? 0 : 3]] : K.ph === 1 ? [['chase', 4], ['aim', 1.5], ['flee', busy ? 0 : 1.2], ['toBar', busy && K.norm.kind === 'lines' ? 0 : 4]] : [['chase', 4], ['leap', 4], ['aim', 1], ['toBar', K.extra || busy && K.norm.kind === 'lines' ? 0 : 2.2]];
    const air = ['leap', 'toBar']; o = o.filter(q => (q[0] !== K.last || q[0] === 'chase') && !(K.ph === 2 && K.last === 'toBar' && air.includes(q[0]))); let r = rng() * o.reduce((s, q) => s + q[1], 0), a = o[0][0]; for (const [n, w] of o) { if (r < w) { a = n; break; } r -= w; } K.last = a; K.chainN = 0; set(e, a); face(e, h);
  }
  const rest = (e, n, how = '') => { set(e, 'rest'); e.how = how; e.restT = Math.round(n * [1.4, 1, .95][D()]); };
  function stepKir(e) {
    if (K.tr || K.duel || K.won) return; e.t++; if (e.inv > 0) e.inv--; if (K.minus > 0) K.minus--; if (W.t % 60 === 0 && K.poise > 0) K.poise = Math.max(0, K.poise - 10);
    const h = target(e), dx = h.x - e.x, dz = h.z - e.z; if (!live(h)) { e.vx = e.vz = 0; if (e.st !== 'smug') { if (K.pr) { K.pr = null; K.big = 2; K.bigT = W.t; hush(false); K.hint = null; } set(e, 'smug'); e.y = 0; K.trail = []; say2(pick(['Маловато!', 'Завтра повторим подход.', 'Растяжку сделай!']), 90); } return; }
    if (e.st === 'smug') set(e, 'idle');
    switch (e.st) {
      case 'idle': face(e, h); walkTo(e, clamp(h.x - Math.sign(dx || 1) * 96, L() + 40, L() + 440), clamp(h.z + Math.sin(W.t * .03) * 14, 6, 64), .8); if (--K.cd <= 0) { K.cd = Math.round([58, 38, 24][D()] * (K.norm ? 1.4 : 1)); choose(e); } break;
      case 'chase': face(e, h); if ((walkTo(e, h.x - Math.sign(dx || 1) * 40, h.z, 1.55 + K.ph * .25 + D() * .15) || Math.abs(dx) < 46 && Math.abs(dx) > 14 && Math.abs(dz) < 6) && h.y < 30) { set(e, 'wind'); e.mv = rng() < .55 ? 'punch' : 'kick'; } else if (e.t > 170) set(e, 'idle'); break;
      case 'wind': e.vx = near(e.vx, 0, .3); if (e.t === 1) { alert(e); Sound.sfx.tick(); } if (e.t < windT() - 12) face(e, h); if (e.t >= windT()) { set(e, 'act'); e.seen = {}; e.vx = e.face * (e.mv === 'punch' ? 3.4 : 2.2); Sound.sfx.throw(); if (rng() < .22 && (W.flags.kirFor = (W.flags.kirFor || 0) + 1) < 4) say2(['Это за пустые строки!', 'А это за комментарии!', 'А это я ещё не придумал!'][W.flags.kirFor - 1], 80); /* три шага, дальше бьёт молча */ } break;
      case 'act': e.vx = near(e.vx, 0, .22); if (e.t <= 7) strike(e, e.mv === 'punch' ? { box: [0, 54], y: [16, 56], dz: 8, dmg: 9, kb: 2, stun: 20, stop: 6 } : { box: [0, 62], y: [6, 66], dz: 9, dmg: 12, kb: 3.4, up: 3, stop: 8, heavy: true }); if (e.t > 24) { if (K.chainN < 1 + K.ph && rng() < [.2, .35, .35][K.ph] + D() * .1 && Math.abs(dx) < 100) { K.chainN++; const m = e.mv === 'punch' ? 'kick' : 'punch'; set(e, 'wind'); e.mv = m; } else rest(e, 46 - K.ph * 6); } break;
      case 'rest': face(e, h); if (e.t > e.restT) set(e, 'idle'); break;
      case 'flinch': e.vx = near(e.vx, 0, .14); if (e.t > e.stunT) { set(e, 'idle'); K.cd = Math.min(K.cd, 16); } break;
      case 'dizzy': e.vx = 0; if (e.t > e.dizzy) { K.weak = 0; e.inv = 20; set(e, 'idle'); K.cd = 20; if (K.rage) { K.rage = 0; if (!K.pr) startBell(1); } if (K.roll) { K.roll = 0; K.bar = null; K.last = 'toBar'; set(e, 'toBar'); } } break;
      // стикеры с задачами
      case 'aim': face(e, h); if (Math.abs(dx) < 120 && e.t < 50) { walkTo(e, clamp(e.x - Math.sign(dx || 1) * 60, L() + 34, L() + 446), e.z, 2.1); if (Math.abs(e.vx) > .4) break; } e.vx = e.vz = 0; set(e, 'toss'); alert(e); say2(pick(['Последняя задача! И ещё пять!', 'Оценка: пять минут!', 'Это на вчера!']), 80); break;
      case 'toss': { face(e, h); const n = 3 + D() + (K.ph > 0 ? 1 : 0), w = 38, gap = 15; if (e.t >= w && (e.t - w) % gap === 0) { const i = (e.t - w) / gap; if (i < n) { const v = 3 + D() * .3, T = Math.max(20, Math.abs(dx) / v); shot({ x: e.x + e.face * 26, z: e.z, y: 36, vx: e.face * v, vz: clamp(dz / T, -1, 1), vy: -12 / T, dmg: 7, r: 9, name: 'sticker', spin: 1, stun: 16, kb: 1 }); Sound.sfx.throw(); } else if (i >= n + 1) rest(e, 36); } break; }
      // ноутбук
      case 'flee': { const tx = L() + (h.x > L() + 240 ? 62 : 418); if (walkTo(e, tx, 35, 2.6) || e.t > 130) { set(e, 'code'); face(e, h); K.shield = 3 + (D() > 0 ? 1 : 0); say2(pick(['Не мешай, я в потоке!', 'Сейчас, только допишу!']), 100); Sound.sfx.power(); } else e.face = Math.sign(tx - e.x) || 1; break; }
      case 'code': face(e, h); if (e.t % 7 === 0) Sound.sfx.blip(); 
        if (e.t >= 44 && (e.t - 44) % [48, 38, 30][D()] === 0) codeShot(e, (e.t - 44) % 3 ? h.z : clamp(h.z + ri(-22, 22), 4, 66)); if (e.t > 300) { set(e, 'push'); K.gap = pick([0, 1, 2, 3].filter(i => i !== Math.round((h.z - 7) / 14))); K.gapT = 90; banner('ИЩИ ЩЕЛЬ!', 60, '#ff5a4a'); say2('Выкатываю! В пятницу вечером!', 80); for (let i = 0; i < 5; i++) if (i !== K.gap) zone({ x: L() + 240, z: 7 + i * 14, rx: 250, rz: 6, rect: 1, warn: 52, act: 1, dmg: 0, kir: 1, draw: laneDraw }); } break;
      case 'push': if (e.t === 52) { for (let i = 0; i < 5; i++) if (i !== K.gap) codeShot(e, 7 + i * 14, 4.4); Sound.sfx.fire(); shake(4); } if (e.t > 80) rest(e, 50, 'code'); break;
      // «ПРОД УПАЛ!». Чинить бежит между турниками: там его ничто не заслоняет. Волна идёт через 11 кадров после удара штанги: успеть подпрыгнуть и вплотную
      case 'prod': e.inv = 6; if (e.t % 8 === 0 && e.t < 34) { Sound.sfx.tick(); shake(3); } if (e.t === 34) { K.pr.st = 'down'; K.pr.title = 84; shake(14); Sound.sfx.slam(); Sound.sfx.crash2(); Sound.sfx.rumble(); say2('Кто выкатил в пятницу?!', 170); } { const to = L() + (e.x < L() + 240 ? 162 : 318), far = e.t > 72 && Math.abs(to - e.x) > 4; if (far) { e.vx = Math.sign(to - e.x) * 2.6; e.face = Math.sign(e.vx); e.walk = (e.walk || 0) + 2.6; } else e.vx = 0; } if (e.t === 118) hint('НЕ ДАЙ ПОЧИНИТЬ!', 260); if (e.t >= 128 && !e.vx) { e.inv = 0; set(e, 'fix'); K.pr.st = 'fix'; Sound.sfx.fire(); } break;
      case 'fix': { const p = K.pr; if (e.t % 30 === 1) face(e, h); p.fix += [.075, .1, .125][D()] * (W.opts.coop ? 1.4 : 1); if (e.t % 5 === 0) Sound.sfx.blip(); if (e.t % 12 === 0) fx(pick(GL.split('')), e.x + e.face * 12 + ri(-8, 8), 46, e.z + 1, 34, { txt: '#ff8a7a', vx: e.face * .5, vy: 1.3 }); if (p.fix > 72 && !p.near) { p.near = 1; say2('Почти! Не дышите!', 125); } if (p.fix >= 100) fixed(); break; }
      case 'joy': if (e.t % 28 === 1) Sound.sfx.jump(); if (e.t > 84) startBell(3); break;
      case 'bell': { const p = K.pr, w = BELLW(); if (e.t < 16) face(e, h); if (e.t === 1) { alert(e); zone({ x: L() + 240, z: 35, rx: 250, rz: 36, rect: 1, warn: w, act: 1, dmg: 0, kir: 1, draw: bellDraw }); } if (e.t === 16) Sound.sfx.jump(); if (e.t === w) bellHit(e); if (e.t === w + 11) for (const s of [-1, 1]) wave({ x: e.x + s * 12, vx: s * [2.2, 2.7, 3.1][D()], dmg: 10, h: 16, draw: waveDraw }); if (e.t > w + 48) { if (p.i < p.n) set(e, 'bell'); else { endBig(); K.hint = null; const n = [220, 185, 150][D()]; K.marks.push({ k: 'bell', x: e.x, z: e.z, t: W.t + (p.n > 1 ? Math.round(n * .45) : 1) }); if (p.n > 1) { stun(n, 1.6, 'heavy'); say2('Она потяжелела!', 130); } else rest(e, 70); } } break; }
      // норма
      case 'order': face(e, h); if (e.t > 62) set(e, 'idle'); break;
      case 'small': if (e.t === 1) { alert(e); zone({ x: e.x, z: e.z, rx: 52, rz: 18, warn: 50, act: 5, dmg: 11, up: 4, kir: 1 }); } e.y = e.t > 24 && e.t < 50 ? Math.sin((e.t - 24) / 26 * Math.PI) * 44 : 0; e.vy = 0; if (e.t === 50) { shake(12); Sound.sfx.stomp(); Sound.sfx.slam(); fx('ring', e.x, 0, e.z, 20); for (const s of [-1, 1]) wave({ x: e.x + s * 20, vx: s * [2.3, 2.8, 3.3][D()], dmg: 10, h: 16, draw: waveDraw }); } if (e.t > 90) rest(e, 40); break;
      // «солнышко» и колесо
      case 'toBar': { const b = K.bar = K.bar && e.t > 1 ? K.bar : pick(K.bars.filter(q => !q.who)) || null; if (!b) { set(e, 'idle'); break; } if (b.who) { K.bar = null; set(e, 'idle'); break; } if (walkTo(e, b.x, b.z + .4, 2.5) || e.t > 200) { e.x = b.x; e.z = b.z + .4; set(e, 'hop'); say2(pick(['Смотри, как надо!', 'Солнышко! Считай!']), 80); } else e.face = Math.sign(b.x - e.x) || 1; break; }
      case 'hop': if (e.t > 12) { set(e, 'sun'); zone({ x: e.x, z: e.z, rx: 50, rz: 15, warn: 42, act: 50, dmg: 10, up: 4, h: 90, kir: 1 }); } break;
      case 'sun': { if (e.t === 14) e.bub = null; e.ang = e.t === 1 ? 0 : e.ang + Math.min(.42, .03 + e.t * .0045) * e.face; if (Math.floor(e.ang * e.face / 6.283) > Math.floor((e.ang * e.face - Math.min(.42, .03 + e.t * .0045)) / 6.283)) { txtFx(String(Math.floor(e.ang * e.face / 6.283)), e.x, 150, e.z, '#ffd84a', 26); Sound.sfx.throw(); } if (e.t > 96) { K.pass = [2, 3, 4][D()]; K.dir = e.face; shake(5); Sound.sfx.dash(); revv(e); } break; }
      case 'revv': e.vx = e.vz = 0; e.ang += .3 * K.dir; K.trail = []; if (e.t % 6 === 0) puff(e.x - K.dir * 14, e.z, 0, 1); if (e.t < 26 && e.t > 1) { e.z = near(e.z, K.laneZ, 6); } if (e.t >= [68, 56, 46][D()]) { set(e, 'roll'); e.vx = K.dir * 1.6; Sound.sfx.dash(); e.hits = {}; } break;
      case 'roll': rollStep(e); break;
      // прыжки по турникам
      case 'leap': { if (e.t === 1) { const b = K.bars.filter(q => !q.who).sort((a, q) => Math.abs(q.x - e.x) - Math.abs(a.x - e.x))[0]; if (!b) { set(e, 'idle'); break; } K.bar = b; e.x0 = e.x; e.z0 = e.z; e.face = Math.sign(b.x - e.x) || 1; Sound.sfx.jump(); if (!K.setting) K.dives = K.dives > 0 ? K.dives : Math.max(1, D()); } const k = Math.min(1, e.t / 30); e.x = lerp(e.x0, K.bar.x, k); e.z = lerp(e.z0, K.bar.z + .4, k); e.y = Math.sin(k * Math.PI) * 66; e.vy = 0; if (e.t >= 30) { e.y = 0; if (K.setting) { K.setting = 0; beginSet(e); break; } set(e, 'perch'); face(e, h); Sound.sfx.clank(); K.bar.sh = 8; } break; }
      case 'set': face(e, h); if (e.t === 118) say2('Одиннадцать, двенадцать...', 100); if (e.t > 170 && e.t % 310 === 180) say2('Подбородок выше!', 80); if (K.mix > 0 && --K.mix === 0) { say2('Сорок три... Сбил! Заново!', 130); shake(4); Sound.sfx.boo(); e.t = 0; if (K.norm) K.norm.t = Math.min(K.norm.T, K.norm.t + 300); } if (e.t % 62 === 30) { const n = Math.floor(e.t / 62) + 1; txtFx(n + '!', e.x, 112, e.z, '#8affb0', 34); Sound.sfx.land(); K.bar.sh = 4; } if (!K.norm) set(e, 'idle'); break;
      case 'perch': face(e, h); if (e.t === 24) { Sound.sfx.tick(); } if (e.t > [52, 40, 30][D()]) { set(e, 'dive'); e.x0 = e.x; e.z0 = e.z; e.tx = clamp(h.x + h.vx * 10, L() + 24, L() + 456); e.tz = clamp(h.z + h.vz * 8, 3, 67); e.y0 = 20; face(e, h); zone({ x: e.tx, z: e.tz, rx: 36, rz: 14, warn: 46, act: 5, dmg: 13, up: 4, kir: 1 }); Sound.sfx.jump(); if (rng() < .5) say2('Лови релиз!', 60); } break;
      case 'dive': { const k = Math.min(1, e.t / 46); e.x = lerp(e.x0, e.tx, k); e.z = lerp(e.z0, e.tz, k); e.y = Math.sin(k * Math.PI) * 96 + (1 - k) * e.y0; e.vy = 0; if (e.t >= 46) { e.y = 0; e.slam = W.t; shake(8); Sound.sfx.stomp(); fx('ring', e.x, 0, e.z, 18); puff(e.x, e.z, 0, 8); if (--K.dives > 0) set(e, 'leap'); else if (K.last === 'leap') { stun([130, 110, 80][D()], 1.5, 'dive'); if (rng() < .5) say2('Тут пол хороший. Проверяю.', 90); } else rest(e, 64, 'slam'); /* запыхался: верный момент бить */ } break; }
    }
    if (['idle', 'chase', 'aim', 'flee', 'flinch', 'act', 'dizzy'].includes(e.st)) e.x = clamp(e.x, L() + 34, L() + 446);
  }
  // Штанга сейчас ударит: красный пол от неё к краям, перепрыгнуть можно где угодно
  function bellDraw(z, x, y, k) { if (z.t > z.warn) return; const X = K.e.x - W.cam, r = 24 + k * 460; c.globalAlpha = .16 + .1 * Math.sin(z.t * .22); c.fillStyle = '#ff3a4a'; c.fillRect(0, FLOOR, VW, DEPTH); c.globalAlpha = .3; c.fillRect(Math.round(X - r), FLOOR, Math.round(r * 2), DEPTH); c.globalAlpha = 1; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) text(c, s > 0 ? '→' : '←', X + s * (40 + (i * 90 + z.t * 3) % 360) - 8, FLOOR + 26, '#ffb0a0', { scale: 2 }); }
  // «Ещё подход!»: сам висит на дальнем турнике, герою 12 секунд на свою норму. Передышка от кода с неба
  function beginSet(e) { closeNorm(); set(e, 'set'); const need = [2, 3, 4][D()]; K.norm = { kind: 'reps', need, got: 0, t: 720, T: 720, set: 1 }; banner('ЕЩЁ ПОДХОД!', 90, '#ffd84a'); say2('Я не устал. Это пауза между подходами.', 110); Sound.sfx.power(); W.zones = []; if (W.ents.filter(q => q.intern && live(q)).length < 1) intern(1); }
  function codeShot(e, z, v = 0) { const s = pick(CODE); shot({ x: e.x + e.face * 24, z: e.z, y: 13, vx: e.face * (v || 2.7 + D() * .3), dmg: 8, r: s.length * 3, kb: 1.4, stun: 18, s, tz: z, step: q => { q.z = near(q.z, q.tz, 1.6); }, draw: codeDraw, onReflect: q => { q.dead = true; addLines(3); txtFx('УДАЛЕНО!', q.x, 40, q.z, '#ffd84a', 34); for (let i = 0; i < q.s.length; i++) if (q.s[i] !== ' ') fx(q.s[i], q.x + (i - q.s.length / 2) * 8, 16, q.z + 1, 30, { txt: '#8affb0', vx: (i - 2) * .6, vy: 1.4 }); } }); }
  function revv(e) { barHint(); const h = target(e); let z = clamp(h.z, 5, 65); for (const b of K.bars) if (Math.abs(b.z - z) < 7) z = b.z; const at = L() + (K.dir > 0 ? 16 : 464), from = e.x; set(e, 'revv'); e.x = at; e.ang = e.ang || 0; K.laneZ = z; e.z = z; if (Math.abs(from - at) > 60) for (let i = 0; i < 5; i++) puff(lerp(from, at, i / 5), z, 30, 1); const w = [68, 56, 46][D()];
    zone({ x: L() + 240, z, rx: 262, rz: 10, rect: 1, warn: w, act: 70, dmg: 1, kir: 1, lane: 1, onHit: () => false, draw: laneDraw }); }
  function rollStep(e) {
    e.vx = near(e.vx, K.dir * ([5.4, 6.4, 7.4][D()] + (K.ph === 2 ? .6 : 0)), .13 + K.ph * .03); e.ang += e.vx * .055; K.trail.unshift(e.x); K.trail.length = Math.min(K.trail.length, 9); if (e.t % 4 === 0) puff(e.x - K.dir * 22, e.z, 0, 1); if (e.t % 9 === 0) Sound.sfx.land(); shake(2);
    for (const h of W.heroes) if (live(h) && !h.hang && !e.hits[h.id] && Math.abs(h.x - e.x) < 25 && Math.abs(h.z - e.z) < 11 && h.y < 32) { e.hits[h.id] = 1; hurt(h, { dmg: 13, src: e, dir: K.dir, kb: 3.6, up: 4.4, stop: 8, heavy: true, type: 'melee' }); }
    aside(e, 130); // стажёров не давит, они расступаются
    for (const b of K.bars) if (Math.abs(b.z - e.z) < 8) { const px = b.x - K.dir * 40; if ((e.x - px) * K.dir >= 0 && (e.x - px) * K.dir < 14) { e.x = px; b.sh = 40; b.broke = (b.broke || 0) + 1; for (const h of W.heroes) if (h.hang === b) { K.reps++; txtFx('ЗАСЧИТАНО!', h.x, 100, h.z, '#ffd84a', 60); h.courage = Math.min(100, h.courage + 20); } crash(); return; } }
    if ((e.x - L() - 240) * K.dir > 270) { K.trail = []; W.zones = W.zones.filter(z => !z.lane); if (--K.pass > 0) { K.dir = -K.dir; revv(e); } else { e.x = L() + (K.dir > 0 ? 452 : 28); e.ang = 0; e.z = clamp(e.z, 4, 66); e.face = -K.dir; e.vx = 0; say2(pick(['Фух... подход закрыт.', 'Секунду... дыхание...'])); rest(e, 96, 'roll'); } }
  }

  // --- Общий шаг: счётчики, норма, дождь, смена подхода ---
  function step() {
    if (K.won) return; const e = K.e; countHits(); if (K.pop > 0) K.pop--; K.shown = K.shown + Math.ceil((K.lines - K.shown) / 4); for (const b of K.bars) { if (b.sh > 0) b.sh--; b.who = W.heroes.find(h => h.hang === b) || (['sun', 'hop', 'perch', 'set'].includes(e.st) && K.bar === b ? e : null); }
    if (K.tr) return stepTr(); if (K.duel) return; if (K.hint && --K.hint.n <= 0) K.hint = null; if (K.gapT > 0) K.gapT--; normStep(); bigStep();
    if (K.ph === 2 && !K.extra && K.big === 2 && !K.rage && (W.t - K.bigT > 300 || e.hp <= e.max * .16) && e.hp <= e.max * .28 && ['idle', 'rest', 'chase', 'flinch', 'aim'].includes(e.st)) { K.extra = 1; closeNorm(); K.setting = 1; K.dives = 0; K.poise = 0; set(e, 'leap'); say2('Ещё подход!', 80); }
    if (K.ph < 2 && e.hp <= e.max * THR[K.ph]) { e.hp = Math.round(e.max * THR[K.ph]); return beginTr(); }
    if (K.ph === 2 && e.hp <= e.max * DUEL_AT && K.extra && !K.setting && e.st !== 'set') return beginDuel(); if (K.ph === 2 && (!K.extra || K.setting || e.st === 'set')) e.hp = Math.max(e.hp, Math.round(e.max * DUEL_AT) + 1);
    if (--K.itemT <= 0) { K.itemT = [560, 640, 760][D()]; if (W.items.filter(i => THROW.includes(i.name)).length < 2) item(rng() < .7 ? 'bottle' : 'crate', L() + ri(60, 420), ri(10, 62), 90); if (W.mercy || rng() < .3) if (!W.items.some(i => i.name === 'pickle')) item('pickle', L() + ri(60, 420), ri(10, 62), 90); }
    if (K.ph === 2 && !K.extra && !K.pr && live(target(e)) && !['dizzy', 'set'].includes(e.st) && !K.setting && !calm() && --K.rainT <= 0) { K.rainT = [170, 130, 84][D()]; const h = target(e), n = D() === 2 ? 2 : 1; for (let i = 0; i < n; i++) { const s = pick(CODE); zone({ x: clamp(h.x + h.vx * 20 + (i ? ri(-90, 90) : ri(-14, 14)), L() + 24, L() + 456), z: clamp(h.z + (i ? ri(-26, 26) : 0), 4, 66), rx: 20 + s.length * 3, rz: 9, warn: 54, act: 4, dmg: 9, up: 2.6, col: '#ff5a4a', s, code: 1, onFire: z => { Sound.sfx.land(); shake(2); for (let j = 0; j < 5; j++) fx(pick(GL.split('')), z.x + (j - 2) * 12, 6, z.z + 1, 24, { txt: '#8affb0', vx: (j - 2) * .5, vy: 1 }); } }); } }
  }
  function clean() { W.zones = []; W.waves = []; W.shots = W.shots.filter(s => s.team === 'h'); closeNorm(); K.trail = []; for (const h of W.heroes) { if (h.hang) { h.hang = null; h.st = 'jump'; } if (h.hold) release2(h); } for (const q of W.ents) if (q.intern && live(q)) { q.gone = true; puff(q.x, q.z, 10, 4); } }
  function beginTr() { const e = K.e; clean(); set(e, 'out'); e.y = 0; e.rot = 0; K.weak = 0; K.tr = { t: 0 }; Boss.kir.phase = K.ph + 1; slowmo(24); shake(8); Sound.sfx.slam(); K.hint = null; say2(K.ph ? 'Открывай код! Я отвернусь.' : 'Печатал сидя? Теперь висим!', 100); }
  function stepTr() {
    const e = K.e, t = ++K.tr.t; e.t++; e.inv = 10; e.vx = e.vz = 0; for (const h of W.heroes) h.inv = Math.max(h.inv, h.inv > 0 ? 2 : 0);
    if (t === 62) { e.vy = 9; e.y = .1; Sound.sfx.jump(); puff(e.x, e.z, 0, 8); } if (t > 62 && t < 100) { e.y += 5; e.vy = 0; } if (t >= 100 && t < 158) { e.y = 260; e.vy = 0; }
    if (t === 100) { setPhase(K.ph + 1); flash('#d8ffe8', 12); Sound.sfx.cheer(); for (const h of W.heroes) if (live(h)) heal(h, [40, 35, 25][D()]); }
    if (t === 118) banner(K.ph === 1 ? 'ПОДХОД 2: ТУРНИК' : 'ПОДХОД 3: КОД-РЕВЬЮ', 110, K.ph === 1 ? '#ffb02a' : '#8affb0');
    if (t === 158) { e.x = L() + 240; e.z = 36; e.y = 200; } if (t >= 158 && t < 178) { e.y = Math.max(0, e.y - 11); e.vy = 0; } if (t === 178) { e.y = 0; shake(12); Sound.sfx.stomp(); fx('ring', e.x, 0, e.z, 20); puff(e.x, e.z, 0, 10); say2(K.ph === 1 ? 'Висим! Как сайт!' : 'Кто это писал?! …А, я.', 110); }
    if (t > 222) { K.tr = null; e.inv = 0; set(e, 'idle'); K.cd = 10; K.normT = 330; K.last = K.ph === 1 ? 'chase' : ''; if (lesson()) K.normT = 0; else if (K.ph === 1) { K.bar = null; set(e, 'toBar'); } }
  }

  // --- Герой на турнике: в прыжке у перекладины держать {b} ---
  function heroStep(h, H) {
    if (!K || W.boss !== Boss.kir) return; if (h.hangCd > 0) h.hangCd--;
    if (h.hang) {
      const b = h.hang; if (h.st !== 'script') { h.hang = null; h.hangCd = 40; return; } h.hangT++; h.vx = h.vz = h.vy = 0; h.x = near(h.x, b.x, 3); h.z = b.z + .5; const q = h.hangT % 46, up = q > 26; h.pose = up ? 122 : 113; h.y = up ? 40 : 26; h.buf = 0;
      if (q === 27) { K.reps++; h.courage = Math.min(100, h.courage + 5); txtFx('+1', h.x + 20, 104, h.z, '#ffd84a', 34); Sound.sfx.pick(Math.min(12, K.reps)); if (K.norm && K.norm.kind === 'reps') { K.norm.got++; K.pop = 10; } else addLines(5); }
      if (!H.b || h.hangT > 330) { h.hang = null; h.hangCd = h.hangT > 330 ? 90 : 26; h.st = 'jump'; h.t = 0; h.vy = 1.6; h.pose = undefined; } return true;
    }
    if ((h.st === 'jump' || h.st === 'mv' && MV[h.mv].air) && H.b && !h.carry && h.y > 14 && !(h.hangCd > 0)) for (const b of K.bars) if (!b.who && Math.abs(b.x - h.x) < 34 && Math.abs(b.z - h.z) < 15) { h.hang = b; b.who = h; h.hangT = 0; if (!K.hung) { K.hung = 1; K.hint = null; } h.st = 'script'; h.pose = 113; h.run = 0; b.sh = 6; Sound.sfx.clank(); return true; }
  }

  // --- Дуэль на подтягивания ---
  function beginDuel() { clean(); const e = K.e; set(e, 'duel'); e.y = 0; K.weak = 0; for (const h of W.heroes) if (live(h)) { h.st = 'walk'; h.t = 0; h.y = 0; h.vx = h.vy = h.vz = 0; h.pose = undefined; h.buf = 0; h.courage = Math.min(h.courage, 99); } W.ban = null; W.slow = 0; W.stop = 0;
    K.duel = { st: 'intro', t: 0, me: 0, his: 0, max: [7, 9, 11][D()], grip: 100, ph: 0, u: 0, gz: .5, gw: [.15, .115, .095][D()], lock: 0, mt: 0, ht: 0, hcd: 60, msg: null, slip: 0, zoom: 0, parts: [] }; Sound.sfx.power(); }
  const msg = (d, s, col, n = 40) => { d.msg = { s, col, n, m: n }; };
  function duelStep() {
    const d = K.duel; d.t++; if (d.msg && --d.msg.n <= 0) d.msg = null; if (d.mt > 0) d.mt--; if (d.ht > 0) d.ht--; if (d.slip > 0) d.slip--; if (d.shake > 0) d.shake--; if (d.talk && --d.talk.n <= 0) d.talk = null; for (const p of d.parts) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += .12; } d.parts = d.parts.filter(p => p.t < 60);
    const kick = pads.some((p, i) => p.hit.a && (i === 0 || W.opts.coop)), tell = (s, n = 90) => { d.talk = { s, n }; };
    if (d.st === 'intro') { if (d.t === 1) Sound.sfx.cheer(); if (d.t === 40) tell('Кто упадёт, чинит прод!', 110); if (d.t > 150 || d.t > 60 && kick) { d.st = 'play'; d.t = 0; msg(d, 'ПОЕХАЛИ!', '#ffd84a'); } return; }
    if (d.st === 'win') { if (d.t === 1) { Sound.sfx.win(); flash('#ffffff', 14); } if (d.t % 6 === 0 && d.t < 170) for (let i = 0; i < 3; i++) d.parts.push({ x: 60 + rng() * 360, y: 20 + rng() * 60, vx: (rng() - .5) * 3, vy: -1.5, t: 0, g: pick(GL.split('')), col: pick(['#8affb0', '#ffd84a', '#ff7ac0']) }); if (d.t === 34) { shake(12); Sound.sfx.slam(); Sound.sfx.cheer(); } if (d.t === 74) Sound.sfx.boing(); if (d.t === 104) { shake(16); d.shake = 20; Sound.sfx.slam(); Sound.sfx.crash2(); Sound.sfx.rumble(); flash('#ff5a4a', 10); } if (d.t === 124) Sound.sfx.boo(); if (d.t === 128) tell('Что упало?', 60); if (d.t === 190) d.talk = { s: 'Это не я!', n: 80, nik: 1 };
      if (d.t > 285 || d.t > 215 && kick) victory(); return; }
    if (d.st === 'lose') { if (d.t > 100) { const e = K.e; K.lost++; if (K.lost >= 3) { d.st = 'win'; d.t = 0; tell('Ладно. За упорство засчитаю!', 100); return; } K.duel = null; if (K.lost < 2) e.hp = Math.min(Math.round(e.max * THR[1]), Math.round(e.hp + e.max * .15)); rest(e, 60); K.normT = 500; banner('МАЛОВАТО!', 80, '#ff5a4a'); say2('Ещё подход! Я отдохнул!'); for (const h of W.heroes) if (live(h)) h.inv = 70; flash('#ffffff', 10); } return; }
    const last = d.me === d.max && d.his === d.max, wait = d.me === d.max && d.his < d.max; if (last && !d.last) { d.last = 1; d.gz = .5; d.lock = 50; msg(d, 'ПОСЛЕДНИЙ РАЗ!', '#ff7ac0', 90); tell('Не... могу... пальцы...', 80); Sound.sfx.rumble(); d.gw *= .95; }
    // Кирюшка подтягивается по расписанию и выдыхается к концу
    if (d.his < d.max && --d.hcd <= 0) { d.his++; d.ht = 30; d.hcd = wait ? 26 : Math.round(([72, 62, 56][D()]) * (.8 + d.his / d.max * .6)); Sound.sfx.land(); if (d.his === 3) tell('Подбородок выше!'); if (d.his === d.max - 1) tell('Ещё... один...'); }
    // Шкала: проход в две доли музыки, к концу быстрее; последний раз — в замедлении
    const sw = 120 / (Sound.bpm || 124) * 60 * [1.25, 1.06, .94][D()] * (1 - Math.min(.24, d.me * .022)) * (last ? 1.7 : 1); if (!wait) d.ph += 1 / sw; const k = d.ph % 2; d.u = k < 1 ? k : 2 - k; if (Math.floor(d.ph) !== d.pf) { d.pf = Math.floor(d.ph); Sound.sfx.tick(); }
    if (d.lock > 0) d.lock--; d.grip -= (last ? .03 : .062) * Math.pow(.75, K.lost) * (wait ? 0 : 1);
    if (kick && !d.lock && !wait) { const m = Math.abs(d.u - d.gz);
      if (m < d.gw) { const best = m < d.gw * .4; d.me++; K.reps++; d.mt = 30; d.lock = 24; d.grip = Math.min(100, d.grip + (best ? 7 : 3)); msg(d, best ? 'ИДЕАЛЬНО!' : 'ЗАСЧИТАНО', best ? '#ffd84a' : '#8affb0'); Sound.sfx.pick(Math.min(12, d.me)); if (best) Sound.sfx.strum(true, d.me); d.shake = 6; for (let i = 0; i < 6; i++) d.parts.push({ x: 60 + rng() * 40, y: 44 + rng() * 12, vx: (i - 2.5) * .9 + rng() - .5, vy: -1.2 - rng() * 1.6, t: 0, g: '★', col: '#ffd84a' }); if (d.me > d.max) { d.st = 'win'; d.t = 0; d.msg = null; d.talk = null; return; } if (d.me >= 2) d.gz = .5 + (rng() - .5) * Math.min(.5, d.me * .07); }
      else { const edge = m < d.gw * 1.8; d.slip = 30; d.lock = 34; d.grip -= edge ? 6 : 13; msg(d, edge ? 'ПОДБОРОДОК ВЫШЕ!' : 'СОРВАЛСЯ!', '#ff7a5a', 50); Sound.sfx.bad(); d.shake = 8; } }
    if (d.grip <= 0) { d.st = 'lose'; d.t = 0; d.msg = null; tell('Красиво висел. Мало.', 100); Sound.sfx.boo(); }
  }
  function victory() { K.duel = null; K.won = true; K.norm = null; W.stage.noBg = false; W.botTarget = null; for (const e of W.ents) if (e.team === 'e') e.gone = true; W.shots = []; W.zones = []; W.waves = []; W.items = W.items.filter(i => i.name === 'coin'); K.bars = []; W.heroes.forEach((h, i) => { h.x = W.cam + 180 - i * 40; h.z = 36 + i * 12; h.y = 0; h.face = 1; }); flash('#ffffff', 24); W.boss = null; } // героев ставим подальше от его кресла

  // --- Рисование ---
  // Кадры второго листа: 16 замах, 17 разгон, 18 удар, 19 возврат, 20 в панике печатает, 21 схватился за голову, 22 штанга над головой, 23 штанга в пол,
  //   24 летит назад, 25 лежит, 26 встаёт, 27 шатается, 28 злится, 29 кричит вверх, 30 прыжок, 31 кулаками в пол
  const hop = (k, h) => Math.sin(clamp(k, 0, 1) * Math.PI) * h, lift = t => t % 84 < 30 ? 23 : 22;
  function drawKir(e, x, y) {
    if (K.duel || K.won) return; const t = e.t; let face = e.face; const w = e.flash > 2, mv = Math.abs(e.vx) + Math.abs(e.vz) > .3, wk = 4 + (Math.floor((e.walk || 0) / 13) & 3); let f = 0, o = { white: w };
    switch (e.st) {
      case 'idle': f = mv ? wk : (W.t >> 5) & 1; break; case 'chase': case 'toBar': case 'flee': f = wk; break; case 'aim': f = mv ? wk : 3; break;
      case 'toss': f = t < 20 ? 3 : t < 32 ? 16 : t >= 38 + 15 * (3 + D() + (K.ph > 0 ? 1 : 0)) ? 19 : t < 38 || (t - 38) % 15 > 8 ? 17 : 18; break; // показал на жертву, замахнулся и кидает по одной
      case 'order': f = t < 28 ? 29 : 3; break; case 'smug': f = K.ph ? lift(t) : (W.t >> 6) & 1 ? 3 : 2; break; // на площадке хвастается штангой, в коворкинге — ноутбуком
      case 'wind': f = e.mv !== 'punch' ? 10 : windT() - t < 8 ? 17 : 16; if (e.t > windT() - 12) x += (e.t & 2) - 1; break; case 'act': f = e.t < 16 ? (e.mv === 'punch' ? 18 : 11) : e.mv === 'punch' ? 19 : 10; break;
      case 'rest': f = e.how === 'code' && t < 26 ? 21 : e.how === 'slam' && t < 18 ? 31 : e.how === 'roll' && t < 54 ? 27 : 1; if (f === 1) y += (W.t >> 4) & 1; else if (f === 27) x += Math.round(Math.sin(t * .2) * 3); break;
      case 'flinch': face = e.flip; if (e.stunT > 40) { f = t < 4 ? 14 : t < 16 ? 24 : t < 34 ? 25 : t < 47 ? 26 : 27; if (f === 24) y -= hop((t - 4) / 12, 9); } else { f = t < 4 ? 14 : t < 13 ? 24 : t < 22 ? 26 : 27; if (f === 24) y -= hop((t - 4) / 9, 6); } break; // брошенным предметом валит, серией ударов сажает
      case 'dizzy': { face = e.flip; const n = e.dizzy, air = e.how === 'dive' ? 12 : 0, up = Math.round(n * (e.how === 'dive' ? .5 : .36)); // сколько лежит — по длине оглушения
        if (e.how === 'sad') f = t < Math.min(76, n * .5) ? 21 : 27; else if (e.how === 'heavy') { f = t < n * .45 ? 23 : 27; if (f === 23 && t % 44 < 28) x += (t >> 1 & 1); } else f = t < air ? 31 : t < air + 13 ? 24 : t < up ? 25 : t < up + 18 ? 26 : 27; if (f === 24) y -= hop((t - air) / 13, 11); if (f === 31 && t < 5) o.sy = .94; if (f === 21) x += t < 30 ? (t >> 1 & 1) : 0; if (f === 27) x += Math.round(Math.sin(W.t * .15) * 3); break; }
      case 'code': f = K.shield <= 1 || t > 210 || W.t - (K.jolt || -99) < 40 ? 20 : 2; if (f === 20) x += (t >> 2) & 1; break; case 'push': f = t < 52 ? 20 : 21; if (t < 52) x += (t >> 1) & 1; break; // спокойно печатает, пока не подгоняют; код улетел — за голову
      case 'small': f = t < 10 ? 28 : t < 24 ? 29 : t < 50 ? 30 : t < 76 ? 31 : 1; if (f === 31 && t < 55) o.sy = .94; break; case 'hop': f = 12; y -= Math.min(2, e.t); break; case 'sun': f = 12; o.rot = Math.round(e.ang * 8) / 8; o.py = BAR_H; o.dx = 0; o.cut = 62; for (let i = 3; i > 0; i--) if (e.t > 30) kir(12, x, y - 2, e.face, .5, { rot: o.rot - i * .28 * e.face * Math.min(1, e.t / 70), py: BAR_H, cut: 62, a: .3 - i * .07 }); y -= 2; break;
      case 'revv': case 'roll': f = 1; o.rot = Math.round(e.ang * 6) / 6; o.py = 34; o.dx = 0; y -= Math.abs(Math.round(Math.sin(e.t * .4) * 3)); K.trail.forEach((q, i) => { if (i % 2 && i) kir(1, q - W.cam, y, K.dir, .5, { rot: o.rot - i * .4 * K.dir, py: 34, a: .4 - i * .04 }); }); break;
      case 'prod': f = t < 34 ? 1 : mv ? wk : 21; if (t >= 34) { y -= hop((t - 34) / 12, 12); if (t < 80) x += t >> 1 & 1; } break;
      case 'fix': f = 20; x += (t >> 1) & 1; y -= (t >> 2) & 1; if (W.t - (K.jolt || -99) < 6) x -= face * 3; break;
      case 'joy': f = t % 28 < 4 ? 1 : 30; if (f === 30) y -= hop((t % 28 - 4) / 24, 24); break;
      case 'bell': { const w = BELLW(); f = t < 16 || t >= w ? 23 : 22; if (t < 16 || f === 22 && t > w - 16) x += t >> 1 & 1; if (f === 22 && t < 22) o.sy = 1.04; if (t >= w && t < w + 5) o.sy = .94; break; } // присел, рванул, подержал над головой, грохнул
      case 'leap': f = t > 3 ? 30 : W.t - (e.slam || -99) < 8 ? 31 : 1; break; case 'set': f = e.t % 62 > 30 ? 13 : 12; y -= 2; break; case 'perch': f = e.t > 22 ? 13 : 12; y -= 2; break; case 'dive': f = t < 41 ? 30 : 31; break;
      case 'out': f = e.y > 0 ? 30 : t < 30 ? 28 : t < 54 ? 29 : t < 158 ? 1 : t < 206 ? 31 : K.ph === 2 ? 28 : 0; if (f === 31 && t < 183) o.sy = .94; break; // разозлился, крикнул, прыгнул; упал кулаками в пол
    }
    if (e.st === 'dizzy' && (f === 25 || f === 26 || f === 23)) { K.ht = K.ht || e.ht; e.ht = f === 25 ? 30 : 58; } // звёзды движок рисует на высоте ht: лежачему — ниже. В drawFront рост вернётся, на бой это не влияет
    if (e.st === 'dizzy' && K.weak > 1 && (W.t >> 3) & 1) { c.globalAlpha = .5; c.fillStyle = '#ffd84a'; ell(x, y, 26, 6); c.globalAlpha = 1; }
    kir(f, x, y, e.st === 'revv' || e.st === 'roll' ? K.dir : face, .5, o);
    if (e.st === 'roll' || e.st === 'revv') { const a = e.ang * 1.3; c.fillStyle = '#fff4dc'; for (let i = 0; i < 8; i++) { const q = a + i * .785; c.fillRect(Math.round(x + Math.cos(q) * 42), Math.round(y - 36 + Math.sin(q) * 38), i & 1 ? 2 : 3, 2); } }
    if (e.st === 'code' || e.st === 'push') { const n = 14; for (let i = 0; i < n; i++) { const a = W.t * .05 + i * 6.283 / n, ch = GL[(i * 5 + (W.t >> 4)) % GL.length]; text(c, ch, x - 4 + Math.cos(a) * 34, y - 42 + Math.sin(a) * 42, K.shield > 1 ? '#8affb0' : (W.t >> 2) & 1 ? '#ffffff' : '#ff7a5a', { shadow: '#04281c' }); } if (e.st === 'code') for (let i = 0; i < K.shield; i++) { c.fillStyle = INK; c.fillRect(x - 15 + i * 8, y - 94, 7, 6); c.fillStyle = '#8affb0'; c.fillRect(x - 14 + i * 8, y - 93, 5, 4); } }
  }
  function drawLap(q, x, y) { if (q.t > 560 && (q.t >> 2) & 1) return; const b = q.flash > 2 ? 2 : 0; propAt('laptop', x + (b ? (W.t & 2) - 1 : 0), y - b, 0, true); if (typeof Prop === 'undefined') { c.fillStyle = '#5ac8e8'; c.fillRect(x - 12, y - 18, 24, 16); } text(c, '▼', x, y - 38 + Math.sin(W.t * .15) * 2, '#8affb0', { align: 'center', shadow: INK }); }
  function codeDraw(s, x, y) { const w = s.s.length * 8 + 6, X = Math.round(x - w / 2), Y = Math.round(y - 6); c.globalAlpha = .35; c.fillStyle = '#3adf8a'; c.fillRect(X - Math.sign(s.vx) * 10, Y + 2, w, 8); c.globalAlpha = 1; c.fillStyle = INK; c.fillRect(X - 1, Y - 1, w + 2, 14); c.fillStyle = '#0c3a28'; c.fillRect(X, Y, w, 12); c.fillStyle = '#3adf8a'; c.fillRect(X, Y, w, 1); text(c, s.s, x, Y + 3, (W.t >> 2) & 1 ? '#d8ffe8' : '#8affb0', { align: 'center' }); }
  // Красная полоса: туда нельзя. Свободная линия подписана зелёным
  function laneDraw(z, x, y, k) { if (z.t > z.warn) return; const d = z.lane ? K.dir : K.e.face, h = z.lane ? 9 : 6; c.globalAlpha = .34 + .14 * Math.sin(z.t * .35); c.fillStyle = '#ff3a4a'; c.fillRect(0, Math.round(y - h), VW, h * 2); c.globalAlpha = .7; for (const q of [h - 1, -h]) c.fillRect(d > 0 ? 0 : Math.round(VW * (1 - k)), Math.round(y + q), Math.round(VW * k), 1); c.globalAlpha = 1; if (z.lane) for (let i = 0; i < 6; i++) text(c, d > 0 ? '→' : '←', (i * 80 + z.t * 3 * d + 960) % 480, y - 4, '#ffb0a0'); }
  function gapDraw() { if (!(K.gapT > 36)) return; const y = FLOOR + 7 + K.gap * 14; c.fillStyle = 'rgba(90,223,138,.45)'; c.fillRect(0, y - 6, VW, 12); for (let i = 0; i < 4; i++) text(c, 'СЮДА', 72 + i * 112, y - 4, (W.t >> 2) & 1 ? '#ffffff' : '#a8ffc8', { align: 'center', shadow: '#04281c' }); }
  function waveDraw(w, x) { for (let z = w.z0; z <= w.z1; z += 7) { const h = 9 + ((W.t * 2 + z * 3) % 11); c.fillStyle = INK; c.fillRect(Math.round(x - 6), FLOOR + z - h - 1, 11, h + 1); c.fillStyle = z % 14 ? '#ff7a4a' : '#ffd84a'; c.fillRect(Math.round(x - 5), FLOOR + z - h, 9, h); c.fillStyle = '#fff4dc'; c.fillRect(Math.round(x - 5), FLOOR + z - h, 9, 2); } }
  // Подписи у турников: поверх выносок. Норма «на турник» — большая стрелка, рядом с турником — какую кнопку держать
  function labels() {
    const o = [], h = W.heroes[0], reps = K.norm && K.norm.kind === 'reps'; if (K.duel || K.tr || K.won || K.pr || K.e.st === 'dizzy') return o; // оглушён или чинит прод: сейчас бить, а не висеть
    for (const b of K.bars) if (!b.who) { const x = b.x - W.cam, y = FLOOR + b.z; if (live(h) && Math.abs(h.x - b.x) < 40 && Math.abs(h.z - b.z) < 17) { const s = hintKeys('ДЕРЖИ {b}'), w = Type.width(c, s, 1.5) + 12; o.push([s, clamp(x, w / 2 + 4, VW - w / 2 - 4), y - 98, w]); } else if (reps) o.push(['▼', x, y - 100 + Math.round(Math.abs(Math.sin(W.t * .1)) * -8), 0]); }
    return o;
  }
  const keep = () => labels().map(([, x, y, w]) => w ? [x - w / 2, y - 3, w, 18] : [x - 9, y, 18, 18]);
  function drawTop() { for (const [s, x, y, w] of labels()) { if (w) { c.fillStyle = INK; c.fillRect(Math.round(x - w / 2), y - 3, Math.round(w), 17); text(c, s, x, y, '#ffd84a', { align: 'center', scale: 1.5, line: INK }); } else { const X = Math.round(x), col = (W.t >> 3) & 1 ? '#ffffff' : '#ffd84a'; for (const [o, k] of [[1, INK], [0, col]]) { c.fillStyle = k; c.fillRect(X - 3 - o, y - o, 6 + o * 2, 7 + o); for (let i = 0; i < 9 + o; i++) c.fillRect(X - 9 - o + i, y + 7 + i, 18 + o * 2 - i * 2, 1); } } } }
  function sprites() { return K.bars.map(b => ({ x: b.x, z: b.z, y: 0, draw(x, y) { const s = b.sh > 0 ? Math.round(Math.sin(b.sh * 1.3) * Math.min(4, b.sh / 6)) : 0; if (typeof Prop === 'undefined') { c.fillStyle = '#5a7ab8'; c.fillRect(x - 32, y - 76, 5, 76); c.fillRect(x + 28, y - 76, 5, 76); c.fillRect(x - 32, y - 76, 65, 4); } else if (b.tilt) { c.save(); c.translate(x + s - 30, y + 2); c.rotate(.075); c.translate(30 - x - s, -y - 2); propAt('bar', x + s, y + 2, 0, true); c.restore(); } else propAt('bar', x + s, y + 2, 0, true); } })); }
  // Вывеска «ПРОД»: пока бой, работает. Чем меньше у Кирюшки сил, тем хуже ей
  const prodState = () => { const p = K.pr && !K.duel ? K.pr.st : ''; if (p === 'down' || p === 'fix') return ['УПАЛ', '#ff4a3a']; if (p === 'off') return ['', '#33463e']; if (p || W.t < K.signT) return ['РАБОТАЕТ', '#5adf8a']; const k = K.e.hp / K.e.max; return k > .25 ? ['РАБОТАЕТ', '#5adf8a'] : k > .14 ? ['КАШЛЯЕТ', '#ffd84a'] : ['ДЕРЖИТСЯ', '#ff9a4a']; };
  function prodSign(x, y, st, jit = 0) { const [s, col] = st, j = jit ? Math.round(Math.sin(frame * .9) * jit) : 0; c.fillStyle = INK; c.fillRect(x + j - 58, y, 116, 46); c.fillStyle = '#14322a'; c.fillRect(x + j - 56, y + 2, 112, 42); text(c, 'ПРОД', x + j, y + 6, col, { align: 'center', scale: 3 }); text(c, s, x + j, y + 33, col, { align: 'center' }); c.fillStyle = (frame >> 4) & 1 ? col : INK; c.fillRect(x + j - 52, y + 34, 5, 5); c.fillRect(x + j + 47, y + 34, 5, 5); }
  // Упавшие буквы лежат на боку, как костяшки домино
  function prodLies(x, y, sc = 3, k = 1, up = 0) { const w = tr('ПРОД'); for (let i = 0; i < w.length; i++) { const q = 1, h = Math.max(0, 1 - k * (1 + i * .12)); c.save(); c.translate(Math.round(x + (i - (w.length - 1) / 2) * 31 * sc / 3), Math.round(y - 4 * sc - h * up)); c.rotate(k < 1 ? q * k * 1.571 : q * 1.571); c.translate(-4 * sc, -4 * sc); text(c, w[i], 0, 0, (frame >> 5) & 1 ? '#ff5a4a' : '#b83a3a', { scale: sc, line: INK }); c.restore(); } }
  // После «ПРОД УПАЛ!» вывеска висит криво и с трещиной; пока прод лежит, вокруг мягко дышит красный свет
  function sign() {
    const s = prodState(), p = K.pr; if (p && (p.st === 'down' || p.st === 'fix')) { c.fillStyle = `rgba(255,40,50,${(.13 + .08 * Math.sin(W.t * .07)).toFixed(3)})`; c.fillRect(-9, -9, 498, 290); } else if (p && p.st === 'off') { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-9, -9, 498, 290); }
    if (!K.big) return prodSign(410, 70, s, s[0] === 'ДЕРЖИТСЯ' ? 1 : 0);
    const k = p && p.st === 'crack' ? p.t / 34 : 1, y = p && p.st === 'down' && p.t < 60 ? Math.abs(Math.sin(p.t * .3)) * 5 * (1 - p.t / 60) : 0; c.save(); c.translate(354, 70); c.rotate(.085 * k * k); c.translate(-354, -70 + y); prodSign(410, 70, s, k < 1 ? 2 : s[0] === 'ДЕРЖИТСЯ' ? 1 : 0); c.fillStyle = '#04100e'; const n = Math.round(9 * k); for (let i = 0; i < n; i++) c.fillRect(438 + [0, 3, 1, 5, 2, 6, 4, 8, 7][i], 72 + i * 5, 2, 5); for (let i = 0; i < n - 4; i++) c.fillRect(440 - i * 4, 90 + [0, 2, 5, 6, 9][i], 4, 2); c.restore();
    if (p && p.st !== 'bell' && p.st !== 'off') for (let i = 0; i < 5; i++) { const q = (W.t * 1.7 + i * 23) % 60; c.fillStyle = i & 1 ? '#ffd84a' : '#fff4dc'; c.fillRect(Math.round(446 + Math.sin(i * 2.4) * q * .5), Math.round(104 + q * q * .02), 2, 2); }
  }
  // Следы приёма на полу: трещины от штанги, рассыпанные стикеры, сама штанга
  function marks() {
    for (const m of K.marks) { if (W.t < m.t) continue; const x = Math.round(m.x - W.cam), y = FLOOR + Math.round(m.z);
      if (m.k === 'crack') { for (let i = 0; i < 7; i++) { const a = m.a + i * .9, l = 16 + rnd(i + m.a) * 20; let X = x, Y = y; for (let j = 1; j < 6; j++) { const q = a + (rnd(i * 7 + j) - .5) * 1.1, nx = X + Math.cos(q) * l / 5 * 1.5, ny = Y + Math.sin(q) * l / 5 * .5, w = j < 3 ? 3 : 2; for (let v = 0; v < 4; v++) { const vx = Math.round(lerp(X, nx, v / 4)), vy = Math.round(lerp(Y, ny, v / 4)); c.fillStyle = '#2aa468'; c.fillRect(vx, vy + 1, w, 1); c.fillStyle = '#010605'; c.fillRect(vx, vy, w, 1); } X = nx; Y = ny; } } c.fillStyle = '#010605'; ell(x, y, 9, 3); }
      else if (m.k === 'note') { const s = Math.sin(m.a) > 0 ? 1 : -1; for (let i = 0; i < 5; i++) { c.fillStyle = i === 4 ? '#8a6a1a' : '#d8b03a'; c.fillRect(x + s * i, y + i, 10, 1); } c.fillStyle = '#7a5a1a'; c.fillRect(x + s + 2, y + 1, 5, 1); c.fillRect(x + s * 3 + 2, y + 3, 4, 1); }
      else if (ok2()) { c.fillStyle = 'rgba(0,0,0,.35)'; ell(x, y + 1, 44, 4); const q = (a, w, d, dw = w) => c.drawImage(sheet2, 384 + a, 192 + 14, w, 56, x + d / 2, y - 27, dw / 2, 28); c.drawImage(sheet2, 384 + 78, 192 + 36, 30, 8, x - 20, y - 16, 42, 4); q(12, 44, -82); q(131, 46, 37); } }
  }
  function drawBack() { if (K.ph === 2) { c.drawImage(world, 0, 0); rain(46, 1.5, .5); sign(); marks(); } gapDraw(); }
  function drawFront() {
    if (K.ht) { K.e.ht = K.ht; K.ht = 0; }
    if (K.ph === 2 && !K.duel) { rain(9, 3.4, .22, 16); for (const z of W.zones) if (z.code && z.t <= z.warn + 2) { const k = Math.min(1, z.t / z.warn), hw = z.s.length * 8 + 4, x = clamp(z.x - W.cam, hw, VW - hw), y = lerp(-40, FLOOR + z.z - 14, k * k); for (let i = 1; i < 4; i++) { c.globalAlpha = .3 - i * .07; text(c, z.s, x, y - i * 14, '#3adf8a', { align: 'center', scale: 2 }); } c.globalAlpha = 1; text(c, z.s, x, y, '#d8ffe8', { align: 'center', scale: 2, line: '#04281c' }); } }
  }
  const num = (n, w) => String(Math.max(0, n)).padStart(w, '0');
  // Единственный счётчик. Обычно строчки, во время нормы на этом же месте задание, сколько осталось и время
  function board() {
    const n = K.norm, x = 142, w = 164, p = K.pr; if (K.won || K.tr) return;
    if (p) { if (p.st === 'fix') { const k = clamp(p.fix / 100, 0, 1), hot = W.t - (K.jolt || -99) < 6, X = x - 14, w2 = w + 28; c.fillStyle = INK; c.fillRect(X, 3, w2, 32); c.fillStyle = '#4a1620'; c.fillRect(X + 1, 4, w2 - 2, 30); text(c, 'ЧИНИТ', X + 6, 8, hot ? '#ffffff' : '#ffd84a'); text(c, Math.round(k * 100) + '%', X + w2 - 6, 8, hot ? '#ffffff' : k > .72 && (W.t >> 3) & 1 ? '#ff5a4a' : '#ffd84a', { align: 'right' }); bar(X + 6, 20, w2 - 12, 9, k, hot ? '#ffffff' : k > .72 ? '#ff5a4a' : '#ffb02a'); } }
    else     if (!n) { c.fillStyle = INK; c.fillRect(x, 3, w, 15); c.fillStyle = '#14322a'; c.fillRect(x + 1, 4, w - 2, 13); text(c, 'СТРОК СЕГОДНЯ', x + 5, 7, '#a8d8b8'); text(c, num(K.shown, 4), x + w - 5, 7, K.pop ? '#ffffff' : '#8affb0', { align: 'right' }); }
    else { const k = clamp(n.t / n.T, 0, 1), low = n.t < 180 && (W.t >> 3) & 1, co = W.heroes.length > 1, X = co ? x : x - 14, w2 = co ? w : w + 28, ti = hintKeys(n.kind === 'reps' ? 'НА ТУРНИК! ДЕРЖИ {b}' : 'БЕЙ! УДАР = СТРОЧКИ'); c.fillStyle = INK; c.fillRect(X, 3, w2, 45); c.fillStyle = low ? '#5a1a24' : '#123428'; c.fillRect(X + 1, 4, w2 - 2, 43); text(c, ti.length * 8 > w2 - 6 ? ti.split('!')[0] + '!' : ti, X + w2 / 2, 8, '#ffd84a', { align: 'center' }); text(c, Math.min(n.got, n.need) + '/' + n.need, X + 6, 21, K.pop ? '#ffffff' : '#8affb0', { scale: 2 }); text(c, Math.max(0, Math.ceil(n.t / 60)) + tr(' с'), X + w2 - 6, 25, low ? '#ffffff' : '#ff9a6a', { align: 'right' }); bar(X + 6, 41, w2 - 12, 3, k, low ? '#ffffff' : '#ff7a4a'); }
    if (K.hint && !W.ban) { const s = hintKeys(K.hint.s), q = s.length * 8 + 12; c.fillStyle = INK; c.fillRect(240 - q / 2 - 1, 57, q + 2, 16); c.fillStyle = '#ffd84a'; c.fillRect(240 - q / 2, 58, q, 14); text(c, s, 240, 61, '#2a1c30', { align: 'center' }); }
  }
  // Название приёма: во весь экран внизу, где в это время никто не бьёт
  function title() { const p = K.pr; if (!p || !(p.title > 0)) return; const t = 84 - p.title, k = clamp(Math.min(t / 8, p.title / 8), 0, 1), s = tr('ПРОД УПАЛ!'), sc = (s.length > 14 ? 3 : s.length > 11 ? 4 : 5) + (t < 5 ? 1 : 0), h = 58 * k; c.fillStyle = 'rgba(30,4,10,.82)'; c.fillRect(0, 221 - h / 2, VW, h); c.fillStyle = '#ff4a3a'; c.fillRect(0, 221 - h / 2, VW, 2); c.fillRect(0, 219 + h / 2, VW, 2); if (k > .6) text(c, 'ПРОД УПАЛ!', 240, 221 - sc * 4, '#ff5a4a', { align: 'center', scale: sc, line: INK }); }
  function wipe() { const t = K.tr ? K.tr.t : 0; if (t < 74 || t > 132) return; for (let i = 0; i < 30; i++) { const a = rnd(i + 3) * 10, y0 = clamp((t - 74 - a) / 15, 0, 1), y1 = clamp((t - 106 - a) / 15, 0, 1); const A = Math.round(y1 * 270), B = Math.round(y0 * 270); if (B <= A) continue; c.fillStyle = i & 1 ? '#062018' : '#04160f'; c.fillRect(i * 16, A, 16, B - A); for (let y = B - 8; y > A; y -= 16) text(c, GL[(i * 7 + (y >> 4) + (t >> 2)) % GL.length], i * 16 + 4, y, y > B - 12 ? '#d8ffe8' : '#2a9a62'); } }
  function card() {
    const t = 170 - K.card, k = clamp(t / 14, 0, 1), q = clamp((K.card) / 12, 0, 1); c.save(); c.translate(Math.round((1 - q) * -480), 0); c.fillStyle = '#0e1626'; c.fillRect(0, 0, VW, VH); for (let i = -2; i < 14; i++) { c.fillStyle = i & 1 ? '#16283a' : '#1c3a4a'; const x = i * 48 + t % 96; for (let y = 0; y < 270; y += 6) c.fillRect(Math.round(x - y * .4) + 60, y, 24, 6); }
    c.globalAlpha = .5; rain(24, 1.2, .25); c.globalAlpha = 1; c.fillStyle = '#ffd84a'; c.fillRect(0, 178, Math.round(480 * k), 62); c.fillStyle = INK; c.fillRect(0, 182, Math.round(480 * k), 54);
    const f = t < 50 ? 2 : t < 96 ? 3 : t < 140 && (t - 96 >> 3) % 2 === 0 ? 12 : 13; const X = Math.round(lerp(560, 352, k)); if (f > 11) { c.fillStyle = '#5c6470'; c.fillRect(0, 44, 480, 7); c.fillStyle = '#a8b4c0'; c.fillRect(0, 44, 480, 2); } kir(f, X, f > 11 ? 46 + 142 : 196, -1, 1);
    if (t > 12) text(c, 'КИРЮШКА', 24 + Math.round((1 - clamp((t - 12) / 8, 0, 1)) * -300), 188, '#ffd84a', { scale: 4, line: '#d0386a' }); if (t > 34) text(c, 'СЧИТАЕТ ВСЁ. ТЕБЕ НАСЧИТАЛ МАЛО', 24, 226, '#8affb0');
    if (t > 34) { text(c, num(Math.min(4096, (t - 34) * 73), 4), 24, 60, '#8affb0', { scale: 5, line: INK }); text(c, 'СТРОК', 26, 104, '#a8d8b8', { scale: 2, line: INK }); } if (t > 96) { text(c, num(Math.min(21, Math.floor((t - 96) / 2)), 2), 24, 126, '#ffd84a', { scale: 4, line: INK }); text(c, 'РАЗ', 96, 142, '#d8c8a0', { scale: 2, line: INK }); } c.restore();
  }
  // Крупный план дуэли: оба на одной перекладине, счёт во весь экран
  function duelDraw() {
    const d = K.duel, BY = 74, sx = d.shake ? ((d.t & 2) - 1) * 2 : 0; c.save(); c.translate(sx, 0); c.drawImage(world, 0, -20, 480, 300); rain(40, d.last ? .6 : 1.6, .3);
    const win = d.st === 'win'; c.fillStyle = win ? 'rgba(60,40,0,.45)' : 'rgba(4,10,16,.5)'; c.fillRect(-4, 0, 488, 270); c.fillStyle = 'rgba(255,216,74,.10)'; for (let y = 0; y < 270; y += 3) c.fillRect(0, y, 240, 1); c.fillStyle = 'rgba(138,255,176,.10)'; for (let y = 1; y < 270; y += 3) c.fillRect(240, y, 240, 1);
    const fell = win && d.t > 104; if (!win && !d.talk) prodSign(241, 36, prodState(), d.last ? 2 : 0); const big = (n, x, col, p, dark) => { const s = String(n), sc = (s.length > 1 ? 6 : 12) + (p > 22 ? 2 : p > 16 ? 1 : 0); text(c, s, x + 4, 144 - sc * 4 + 4, dark, { align: 'center', scale: sc }); text(c, s, x, 144 - sc * 4, p > 24 ? '#ffffff' : col, { align: 'center', scale: sc }); }; big(d.me, 184, '#ffd84a', d.mt, '#6a3a1a'); big(d.his, 298, '#3adf8a', d.ht, '#0c4a34'); text(c, ':', 241, 132, '#fff4dc', { align: 'center', scale: 3 });
    // перекладина
    c.fillStyle = INK; c.fillRect(-4, BY - 5, 488, 10); c.fillStyle = '#5c6470'; c.fillRect(-4, BY - 4, 488, 8); c.fillStyle = '#a8b4c0'; c.fillRect(-4, BY - 3, 488, 2); c.fillStyle = '#343a46'; c.fillRect(-4, BY + 2, 488, 2);
    // Никита крупно: руки держатся за перекладину, тело плавно идёт вверх и вниз
    const nik = (n, x, sc) => { const mine = !W.opts.coop || (d.me + (d.mt ? 1 : 0)) % 2 === n, up = win ? d.t < 170 : d.mt > 6 && mine, kk = d.pull = d.pull || [0, 0]; if (frame !== d.pf) { d.pf = frame; for (let i = 0; i < 2; i++) { const u = win ? d.t < 170 : d.mt > 6 && (!W.opts.coop || (d.me + (d.mt ? 1 : 0)) % 2 === i); kk[i] += ((u ? 1 : 0) - kk[i]) * .22; } } NikBig.pull(x + (d.slip && mine ? Math.round(Math.sin(d.slip) * 3) : 0), BY, kk[n], sc, n ? 'rock' : 'none', d.slip && mine && !up ? 1 : 0); };
    if (W.opts.coop) { nik(1, 44, .3); nik(0, 122, .3); } else nik(0, 84, .42);
    const hx = 400 + (d.last && !win ? (d.t >> 1 & 1) : 0); if (win && d.t > 30) { const f = d.t < 43 ? 24 : d.t < 70 ? 25 : d.t < 88 ? 26 : d.t < 104 ? 27 : 21; kir(f, (f === 25 ? 388 : 398) + (f === 21 && d.t < 150 ? d.t >> 1 & 1 : 0), 214 - (f === 24 ? hop((d.t - 30) / 13, 18) : f === 21 ? hop((d.t - 104) / 12, 12) : 0), -1, 1); } else kir(d.ht > 6 ? 13 : 12, hx, BY + 142, -1, 1);
    // в победе: сорвался, полежал, встал — и тут упал прод
    if (d.last && !win) { c.fillStyle = '#9ad8ff'; for (let i = 0; i < 3; i++) c.fillRect(hx + 24 + i * 5, 96 + (d.t * 2 + i * 13) % 40, 2, 4); }
    for (const p of d.parts) text(c, p.g, p.x, p.y, p.col, { scale: 2 });
    // шапка: хват и имена
    c.fillStyle = 'rgba(12,10,16,.8)'; c.fillRect(-4, 0, 488, 34); text(c, 'ДУЭЛЬ НА ПОДТЯГИВАНИЯ', 240, 5, '#fff4dc', { align: 'center' }); text(c, 'Никита', 10, 5, '#ffd84a'); text(c, 'Кирюшка', 470, 5, '#8affb0', { align: 'right' }); text(c, 'ХВАТ', 10, 20, '#fff4dc'); bar(84, 20, 200, 7, d.grip / 100, d.grip < 30 && (d.t >> 2) & 1 ? '#ffffff' : d.grip < 30 ? '#ff3a4a' : '#ffb02a'); text(c, tr('НУЖНО: ') + (d.max + 1), 470, 20, '#ffd84a', { align: 'right' });
    // шкала
    if (d.st === 'play') { const X = 60, w = 360, y = 232, on = Math.abs(d.u - d.gz) < d.gw && !d.lock; c.fillStyle = INK; c.fillRect(X - 5, y - 5, w + 10, 26); c.fillStyle = '#fff4dc'; c.fillRect(X - 3, y - 3, w + 6, 22); c.fillStyle = '#3a2a3a'; c.fillRect(X, y, w, 16); const z = (q, col) => { const a = clamp(d.gz - q, 0, 1), b = clamp(d.gz + q, 0, 1); c.fillStyle = col; c.fillRect(Math.round(X + a * w), y, Math.round((b - a) * w), 16); }; z(d.gw * 1.8, '#b8702a'); z(d.gw, on ? '#8affb0' : '#2aaf62'); z(d.gw * .4, on ? '#ffffff' : '#8affb0'); const mx = Math.round(X + d.u * w); c.fillStyle = INK; c.fillRect(mx - 4, y - 8, 8, 32); c.fillStyle = d.lock ? '#8a8a9a' : '#ff5aa8'; c.fillRect(mx - 3, y - 7, 6, 30); c.fillStyle = '#fff4dc'; c.fillRect(mx - 3, y - 7, 2, 30); if (d.me < 2 || d.t & 32) text(c, hintKeys('{a}: жми в зелёной зоне'), 240, 257, '#fff4dc', { align: 'center', line: INK }); }
    if (d.st === 'intro') { const k = clamp(d.t / 12, 0, 1); c.fillStyle = INK; c.fillRect(0, 108, 480 * k, 58); text(c, 'КТО БОЛЬШЕ?', 240 + (1 - k) * 400, 116, '#ffd84a', { align: 'center', scale: tr('КТО БОЛЬШЕ?').length > 14 ? 3 : 4, line: '#d0386a' }); text(c, 'Нужно на один раз больше, чем у него', 240, 154, '#fff4dc', { align: 'center' }); }
    if (d.msg) { const s = tr(d.msg.s).length > 14 ? 2 : 3; text(c, d.msg.s, 240, 188 - (d.msg.m - d.msg.n) * .2, d.msg.col, { align: 'center', scale: s, line: INK }); } if (d.talk && (!win || d.t > 104)) { const w = Math.max(...wrap(d.talk.s, 24).map(q => q.length)) * 8 + 10; if (d.talk.nik) bubble(130 + w / 2, 74, d.talk.s); else bubble(340 - w / 2, 64, d.talk.s); }
    if (win && d.t > 34) { const k = clamp((d.t - 34) / 6, 0, 1), sc = k < 1 ? 7 : 5; c.fillStyle = 'rgba(12,10,16,.75)'; c.fillRect(-4, 206, 488, 60); if (!fell) text(c, 'ЗАСЧИТАНО', 240, 236 - sc * 4, '#ffd84a', { align: 'center', scale: sc, line: '#d0386a' }); else text(c, 'ПРОД УПАЛ', 240, 216, '#ff5a4a', { align: 'center', scale: tr('ПРОД УПАЛ').length > 11 ? 4 : 5, line: INK }); }
    if (win) { if (d.t < 74) prodSign(241, 36, ['ДЕРЖИТСЯ', '#ff9a4a'], d.t > 34 ? 3 : 0); else prodLies(241, 200, 5, clamp((d.t - 74) / 30, 0, 1), 130); } if (d.st === 'lose') { drawShade(.4); text(c, 'НЕ ЗАСЧИТАНО', 240, 126, '#ff5a4a', { align: 'center', scale: 3, line: INK }); }
    c.restore(); if (d.st === 'intro' && d.t < 10) { c.globalAlpha = 1 - d.t / 10; c.fillStyle = '#ffffff'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; } if (win && d.t < 14) { c.globalAlpha = 1 - d.t / 14; c.fillStyle = '#ffffff'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
  }

  Boss.kir = { name: 'Кирюшка', col: '#3adf8a', phases: 3, phase: 0, start, step, sprites, drawBack, drawFront, drawTop, keep, hpK: () => K.e.hp / K.e.max, dbg: () => K };
  BossStage.kir = {
    id: 'kir', bg: () => !K || K.won || K.ph === 0 || W.boss !== Boss.kir ? 'cowork' : 'gym', music: 'e_cowork', bossMusic: 'b_kir', len: 480, par: 150, winText: 'ЗАСЧИТАНО!', combo: 16, arenas: [{ x: 0, boss: 'kir' }],
    init() { K = null; },
    step() { if (!K || W.boss !== Boss.kir) return false; if (K.card > 0) { K.card--; if (K.card < 130 && K.card > 12 && pads.some(p => p.hit.a || p.hit.b || p.hit.ok)) K.card = 12; if (K.card === 157) Sound.sfx.slam(); if (K.card === 0) say2('Пять «о». Четыре — копипаста.', 150); return true; } if (K.duel) { duelStep(); return true; } return false; },
    // До боя стоит на виду, пока говорит; после победы сидит в кресле, а рядом лежит прод
    heroStep, sprites: () => !K ? [{ x: 372, z: 36, y: 0, draw(x, y) { shadowAt(372, 36, 20); kir(talk.length && talk[0].who === 'kir' ? 3 : 2, x, y, -1); } }] : K.won ? (W.heroes.forEach(h => { h.inv = 0; }), 0) || [{ x: W.cam + 352, z: 30, y: 0, draw: (x, y) => kir(15, x, y, -1) }, { x: W.cam + 262, z: 62, y: 0, draw(x, y) { shadowAt(W.cam + 262, 61, 46); prodLies(x, y); if (frame % 50 < 25) { c.fillStyle = '#ffd84a'; c.fillRect(Math.round(x - 30 + frame % 7 * 9), y - 28, 2, 2); } } }] : [],
    hud() { if (!K || W.ended && !K.won) return; if (K.card > 0) return card(); if (K.duel) return duelDraw(); board(); title(); wipe(); },
    intro: [['kir', 'Сколько строк ты сегодня вбил?'], ['nik', 'Ноль. Я на гитаре.'], ['kir', 'Тогда триста. И тридцать подтягиваний. До обеда.'], ['nik', 'ЧАВООООО УДУМАЛ!']],
    outro: [['kir', 'Засчитано. Но прод опять лёг.'], ['nik', 'Так подними! Ты вон какой!'], ['kir', 'Это другая группа мышц.'], ['kir', 'Нас спасёт только сила Святого Мурома!'], ['nik', 'Муром — это город.'], ['kir', 'Тем лучше. Там сто тысяч человек.'], ['nik', 'Туда же ехать! А у меня колено!'], ['kir', 'Одно? Норма два.']],
  };
}
addTR(`КИРЮШКА|KIRYUSHKA|KIRYUSHKA
СТРОК|LINES|LÍNEAS
РАЗ|REPS|REPES
СТРОК СЕГОДНЯ|LINES TODAY|LÍNEAS HOY
 РАЗА НА ТУРНИКЕ!| PULL-UPS ON THE BAR!| DOMINADAS EN LA BARRA
НОРМА ВЫПОЛНЕНА!|QUOTA MET!|¡CUOTA CUMPLIDA!
МАЛОВАТО!|NOT ENOUGH!|¡ES POCO!
Маловато!|Not enough!|¡Es poco!
-300 СТРОК!|-300 LINES!|¡-300 LÍNEAS!
В СТОЙКУ!|INTO THE POST!|¡CONTRA EL POSTE!
ПРОД|PROD|PROD
ПОДХОД 2: ТУРНИК|SET 2: THE BAR|SERIE 2: LA BARRA
ДЕРЖИ {b}|HOLD {b}|MANTÉN {b}
Прыгни к турнику и держи {b}: накат не достанет|Jump at a bar and hold {b}: he will roll under|Salta a la barra y mantén {b}: pasará por debajo
ДУЭЛЬ НА ПОДТЯГИВАНИЯ|PULL-UP DUEL|DUELO DE DOMINADAS
КТО БОЛЬШЕ?|WHO DOES MORE?|¿QUIÉN HACE MÁS?
Нужно на один раз больше, чем у него|You need just one more than he does|Necesitas solo una más que él
ХВАТ|GRIP|AGARRE
НУЖНО: |NEED: |META: 
{a}: жми в зелёной зоне|{a}: press in the green zone|{a}: pulsa en la zona verde
ПОЕХАЛИ!|LET'S GO!|¡VAMOS ALLÁ!
ПОСЛЕДНИЙ РАЗ!|ONE LAST REP!|¡LA ÚLTIMA!
ИДЕАЛЬНО!|PERFECT!|¡PERFECTO!
ЗАСЧИТАНО|COUNTED|CONTADA
ЗАСЧИТАНО!|COUNTED!|¡CONTADA!
НЕ ЗАСЧИТАНО|NOT COUNTED|NO CUENTA
ПОДБОРОДОК ВЫШЕ!|CHIN HIGHER!|¡SUBE LA BARBILLA!
СОРВАЛСЯ!|SLIPPED!|¡RESBALÓN!
Кто упадёт, чинит прод!|Whoever drops fixes the site!|¡Quien caiga arregla la web!
Ещё... один...|One... more...|Una... más...
Не... могу... пальцы...|Can't... my fingers...|No... puedo... mis dedos...
Красиво висел. Мало.|Nice hanging. Not enough.|Colgabas bonito. Es poco.
Это аванс?|An advance?|¿Un anticipo?
Тут пол хороший. Проверяю.|Good floor, this. Just testing.|Buen suelo. Lo estoy probando.
Ещё подход! Я отдохнул!|One more set! I'm rested!|¡Otra serie! ¡Ya descansé!
Ну что, новый подход?|Well, another set?|¿Qué, otra serie?
Печатал сидя? Теперь висим!|Typed sitting? Now we hang!|¿Tecleabas sentado? ¡A colgar!
Норма?! Не может быть!|The quota?! No way!|¿La cuota? ¡Imposible!
Это за пустые строки!|That's for the blank lines!|¡Por las líneas vacías!
А это за комментарии!|And that's for the comments!|¡Y esto por los comentarios!
А это я ещё не придумал!|This one's for... I'll think of it!|¡Y esto... ya se me ocurrirá!
Гитара строчек не пишет!|Guitars don't write code!|¡La guitarra no escribe código!
Я до завтрака больше пишу!|I write more before breakfast!|¡Yo escribo más antes de desayunar!
Как это минус 300 строк?!|What do you mean, minus 300 lines?!|¿Cómo que menos 300 líneas?
Верни строчки!|Give my lines back!|¡Devuélveme las líneas!
Это не моя задача!|Not my ticket!|¡No es mi tarea!
Возврат? На меня?!|Reassigned? To me?!|¿Devuelta? ¿A mí?
Турник... подвинули...|They moved... the bar...|Movieron... la barra...
Вас двое? Засчитаю... обоих...|Two of you? I'll count... both...|¿Sois dos? Cuento... a los dos...
Этот подход не считаем!|That set doesn't count!|¡Esa serie no cuenta!
Завтра повторим подход.|We'll repeat this set tomorrow.|Mañana repetimos la serie.
Растяжку сделай!|Do some stretching!|¡Haz estiramientos!
Последняя задача! И ещё пять!|Last ticket! And five more!|¡La última tarea! ¡Y cinco más!
Оценка: пять минут!|Estimate: five minutes!|Estimación: ¡cinco minutos!
Это на вчера!|Due yesterday!|¡Era para ayer!
Не мешай, я в потоке!|Don't disturb, I'm in the zone!|¡No molestes, estoy concentrado!
Сейчас, только допишу!|Wait, let me finish this line!|¡Espera, que termino la línea!
Смотри, как надо!|Watch how it's done!|¡Mira cómo se hace!
Солнышко! Считай!|Giant swing! Count!|¡Molino! ¡Cuenta!
Лови релиз!|Catch this release!|¡Ahí va la release!
Фух... подход закрыт.|Phew... set closed.|Uf... serie cerrada.
Секунду... дыхание...|One second... breathing...|Un segundo... respiro...
Висим! Как сайт!|We hang! Like the site!|¡Colgados! ¡Como la web!
Я на испытательном!|I'm on probation!|¡Estoy a prueba!
Это точно стажировка?|Is this really an internship?|¿Seguro que son prácticas?
НОРМА СТРОК: |LINE QUOTA: |CUOTA DE LÍNEAS: 
БЕЙ! УДАР = СТРОЧКИ|HIT! HITS = LINES|¡PEGA! GOLPE = LÍNEA
НА ТУРНИК! ДЕРЖИ {b}|TO THE BAR! HOLD {b}|¡BARRA! PULSA {b}
 с| s| s
СЮДА|HERE|AQUÍ
ИЩИ ЩЕЛЬ!|FIND THE GAP!|¡BUSCA EL HUECO!
Выкатываю! В пятницу вечером!|Shipping it! On a Friday night!|¡Lo lanzo! ¡Un viernes por la noche!
НЕ СОХРАНИЛОСЬ!|NOT SAVED!|¡NO SE GUARDÓ!
Я же не нажал «сохранить»!|I never pressed "save"!|¡No le di a «guardar»!
УДАЛЕНО!|DELETED!|¡BORRADO!
КОПИПАСТА!|COPY-PASTE!|¡COPIA Y PEGA!
СВОЙ КОД!|ORIGINAL CODE!|¡CÓDIGO PROPIO!
Меняй удар: {a} вместе с {u} или {d}|Mix it up: {a} together with {u} or {d}|Cambia de golpe: {a} con {u} o {d}
Это была лучшая часть!|That was the best part!|¡Era la mejor parte!
Норма выросла. Я кормил!|The quota grew. I fed it!|La cuota creció. ¡La alimenté!
Клавиатура остыла!|Your keyboard went cold!|¡Se te enfrió el teclado!
Теперь руками!|Now with your arms!|¡Ahora con los brazos!
Пол отменили!|No more floor!|¡Ya no hay suelo!
Пересчитаю. Дважды!|I'll recount. Twice!|Lo recuento. ¡Dos veces!
ПОДХОД 3: КОД-РЕВЬЮ|SET 3: CODE REVIEW|SERIE 3: REVISIÓN
Открывай код! Я отвернусь.|Open the code! I'll look away.|¡Abre el código! No miro.
Кто это писал?! …А, я.|Who wrote this?! ...Oh. Me.|¿Quién escribió esto? ...Ah. Yo.
ЕЩЁ ПОДХОД!|ONE MORE SET!|¡OTRA SERIE!
Ещё подход!|One more set!|¡Otra serie!
РАБОТАЕТ|RUNNING|FUNCIONA
КАШЛЯЕТ|COUGHING|TOSIENDO
ДЕРЖИТСЯ|HOLDING ON|AGUANTA
ПРОД УПАЛ|PROD IS DOWN|PROD HA CAÍDO
Что упало?|What fell?|¿Qué se cayó?
Это не я!|Wasn't me!|¡No fui yo!
Сколько строк ты сегодня вбил?|How many lines have you typed today?|¿Cuántas líneas has escrito hoy?
Ноль. Я на гитаре.|Zero. I play guitar.|Cero. Yo toco la guitarra.
Тогда триста. И тридцать подтягиваний. До обеда.|Three hundred, then. And thirty pull-ups. Before lunch.|Pues trescientas. Y treinta dominadas. Antes de comer.
ЧАВООООО УДУМАЛ!|YOU WHAAAAAT?!|¡¿PEEEEERO QUÉ DICES?!
Пять «о». Четыре — копипаста.|Five letter A's. Four are copy-paste.|Cinco «e». Cuatro son copia y pega.
Одиннадцать, двенадцать...|Eleven, twelve...|Once, doce...
Сорок два!|Forty-two!|¡Cuarenta y dos!
Сорок три... Сбил! Заново!|Forty-three... You made me lose count!|Cuarenta y tres... ¡Me has liado!
Копипаста! Не считаю!|Copy-paste! Doesn't count!|¡Copia y pega! ¡No vale!
Подбородок выше!|Chin over the bar!|¡La barbilla más arriba!
Я не устал. Это пауза между подходами.|I'm not tired. I'm resting between sets.|No estoy cansado. Es la pausa entre series.
А если пробелы не считать?|What if we don't count spaces?|¿Y sin contar los espacios?
Я вообще-то дизайнер!|I'm actually a designer!|¡Si yo soy diseñador!
Мне обещали печеньки!|They promised me biscuits!|¡Me prometieron galletas!
Засчитано. Но прод опять лёг.|It counts. But production's down again.|Vale, cuenta. Pero la web se ha vuelto a caer.
Так подними! Ты вон какой!|So lift it! Look at you!|¡Pues levántala! ¡Con esos brazos!
Это другая группа мышц.|Different muscle group.|Es otro grupo muscular.
Нас спасёт только сила Святого Мурома!|Only the power of Saint Murom can save us!|¡Solo nos salvará la fuerza de San Múrom!
Муром — это город.|Murom is a town.|Múrom es una ciudad.
Тем лучше. Там сто тысяч человек.|Even better. That's a hundred thousand people.|Mejor. Son cien mil personas.
Туда же ехать! А у меня колено!|But that's miles away! And my knee!|¡Pero está lejísimos! ¡Y mi rodilla!
Одно? Норма два.|One? The norm is two.|¿Una? La norma son dos.
СЧИТАЕТ ВСЁ. ТЕБЕ НАСЧИТАЛ МАЛО|COUNTS EVERYTHING. YOU CAME UP SHORT|LO CUENTA TODO. A TI TE FALTAN`);

addTR(`ПРОД УПАЛ!|PROD IS DOWN!|¡PROD HA CAÍDO!
УПАЛ|DOWN|CAÍDO
ЧИНИТ|FIXING|REPARANDO
НЕ ДАЙ ПОЧИНИТЬ!|DON'T LET HIM FIX IT!|¡QUE NO LO ARREGLE!
ПРЫГАЙ ЧЕРЕЗ ВОЛНУ!|JUMP OVER THE WAVE!|¡SALTA LA ONDA!
НЕ ПОЧИНИЛ!|NOT FIXED!|¡SIN ARREGLAR!
ПОЧИНИЛ!|FIXED IT!|¡ARREGLADO!
Кто выкатил в пятницу?!|Who shipped this on a Friday?!|¿Quién lo lanzó un viernes?
Почти! Не дышите!|Nearly there! Nobody breathe!|¡Casi! ¡Que nadie respire!
Оно само!|It broke by itself!|¡Se ha roto solo!
Работает! Никто не заметил!|It works! Nobody noticed!|¡Funciona! ¡Nadie lo ha notado!
Она потяжелела!|It got heavier!|¡Ahora pesa más!`);
addTR(`Ладно. За упорство засчитаю!|Fine. I'll count it for stubbornness!|Vale. ¡Te lo cuento por cabezón!`);
