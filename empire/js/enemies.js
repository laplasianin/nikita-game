// Рядовые враги: общий шаг, жетоны атаки и восемь характеров.
// foe(kind, variant, x, z) создаёт врага. Одновременно атакуют не больше tokMax() врагов, остальные кружат.
const FOE = {
  // hp, sp скорость, rng дальность удара, cd пауза; atk: wind замах, act [с,по], d всего, box, dmg, kb, up, lunge
  bum: { hp: 24, sp: .75, reach: 26, cd: 90, w: 10, ht: 42, coins: 1, atk: { wind: 26, act: [0, 5], d: 24, box: [0, 32], dmg: 7, kb: 1.2, stun: 18 } },
  gop: { hp: 28, sp: 1.35, reach: 30, cd: 70, w: 9, ht: 44, coins: 2, flank: true, atk: { wind: 24, act: [0, 5], d: 20, box: [0, 36], dmg: 8, kb: 1.4, stun: 18, lunge: 1.6 } },
  tray: { hp: 42, sp: .8, reach: 32, cd: 100, w: 13, ht: 46, coins: 3, block: true, atk: { wind: 32, act: [0, 6], d: 30, box: [0, 42], dmg: 13, kb: 3, up: 2.6, lunge: 2 } },
  scoot: { hp: 26, sp: 1.2, reach: 28, cd: 60, w: 11, ht: 46, coins: 2, atk: { wind: 24, act: [0, 5], d: 20, box: [0, 32], dmg: 7, kb: 1.2, stun: 16 } },
  taster: { hp: 26, sp: 1.05, reach: 170, cd: 100, w: 9, ht: 48, coins: 3, far: 130, atk: { wind: 30, act: [0, 0], d: 26, box: [0, 0], dmg: 0 } },
  loader: { hp: 78, sp: .7, reach: 36, cd: 95, w: 16, ht: 60, coins: 5, armor: 26, heavy: true, atk: { wind: 36, act: [0, 7], d: 34, box: [0, 52], dmg: 17, kb: 4, up: 3.4, lunge: 2.4 } },
  auditor: { hp: 34, sp: 1.1, reach: 40, cd: 130, w: 9, ht: 48, coins: 4, far: 110, atk: { wind: 26, act: [0, 5], d: 26, box: [0, 42], dmg: 5, kb: .8, stun: 14, slow: 150 } },
  lawyer: { hp: 46, sp: 1.2, reach: 34, cd: 85, w: 9, ht: 48, coins: 4, reflects: true, atk: { wind: 28, act: [0, 5], d: 22, box: [0, 42], dmg: 11, kb: 2.6, up: 2.4, lunge: 1.4 } },
};
const tokMax = () => Math.max(1, [1, 2, 3][W.diff] + (W.diff && W.stage.press && !W.arenaFalls ? 1 : 0)) + (W.flags.angry > W.t ? 1 : 0), tokUsed = () => W.ents.filter(e => e.tok && live(e)).length;
function stepFoes() { W.tokN = tokUsed(); }
function foe(kind, variant = 0, x = 0, z = 35, o = {}) {
  const F = FOE[kind], hp = Math.round(F.hp * [.8, 1, 1.25][W.diff] * (W.stage.hpK || 1) * (W.stage.boss ? 1 : Moves.tough()));
  return addEnt({ kind, variant, x, z, hp, w: F.w, ht: F.ht, block: !!F.block, armor: F.armor || 0, heavy: !!F.heavy, reflects: !!F.reflects, coins: F.coins, cd: 12 + ri(0, 30), step: stepFoe, draw: drawFoe, slot: rng() * 6.28, side: rng() < .5 ? 1 : -1, walk: rng() * 40, bark: rng() < .3 ? 60 + ri(0, 200) : 0, ...(kind === 'scoot' ? { ride: 2, st: 'aim' } : {}), ...o });
}
const BARK = {
  bum: { say: [L0('Я только спросить!|I just have a question!|¡Solo es una pregunta!'), L0('Вы за мной будете!|You\'re after me!|¡Usted va detrás de mí!'), L0('Меня просили очередь занять!|I\'m holding a place for someone!|¡Guardo sitio para otro!')], ko: [L0('Я тут с утра стою!|I\'ve been here since morning!|¡Llevo aquí desde la mañana!'), L0('Место моё… посторожите…|Save... my place...|Guárdeme... el sitio...')] },
  gop: { say: [L0('Чё такой музыкальный?|Why so musical?|¿Y tú por qué tan musical?'), L0('Сыграй чё-нить! Не это!|Play something! Not that!|¡Toca algo! ¡Eso no!'), L0('Семки есть? А водичка?|Got seeds? Got water?|¿Tienes pipas? ¿Y agüita?')], ko: [L0('Мне до девяти разрешили!|I\'m allowed out till nine!|¡Me dejan hasta las nueve!'), L0('Маме только не говорите!|Just don\'t tell my mum!|¡A mi madre ni palabra!')] },
  tray: { say: [L0('Ешь давай, пока дерёшься!|Eat something while you fight!|¡Come algo mientras peleas!'), L0('Руки помой!|Wash your hands!|¡Lávate las manos!')], hit: [L0('Это был свадебный!|That was from my wedding!|¡Era el de mi boda!'), L0('Я с него внуков кормлю!|My grandkids eat off this!|¡Aquí comen mis nietos!')] },
  scoot: { say: [L0('Дорогу! Где тут тормоз?!|Out of the way! Where\'s the brake?!|¡Paso! ¿Dónde se frena?'), L0('Оцените доставку!|Please rate your delivery!|¡Valore la entrega!')], ko: [L0('Пять звёзд… пожалуйста…|Five stars... please...|Cinco estrellas... porfa...'), L0('Заказ… я сам… съел…|Your order... I... ate it...|El pedido... me lo... comí yo...')] },
  taster: { say: [L0('Не то! Налейте, перепроверю!|No good! Pour again, I\'ll recheck!|¡Mal! ¡Otra, que lo compruebo!'), L0('Чувствую нотки… табуретки!|I\'m getting hints of... bar stool!|Noto un toque... ¡a taburete!')], hit: [L0('Нотки гитары… в челюсть…|Notes of guitar... to the jaw...|Notas de guitarra... en la mandíbula...'), L0('Долгое… послевкусие…|Long... finish...|Final... largo...')] },
  loader: { say: [L0('Куда вас ставить?|Where do you want yourself?|¿A usted dónde lo pongo?'), L0('Этаж какой? Лифт есть?|Which floor? Is there a lift?|¿Qué piso? ¿Hay ascensor?')], hit: [L0('Спина! Я ею работаю!|My back! I need it for work!|¡La espalda! ¡Es mi herramienta!'), L0('Ай! Там было написано «верх»!|Ow! It said THIS SIDE UP!|¡Ay! ¡Ponía «este lado arriba»!')], ko: [L0('Всё… обед…|Right... lunch break...|Hala... a comer...')] },
  auditor: { say: [L0('Где накладная на удар?|Where\'s the paperwork for that punch?|¿Y el albarán de ese golpe?'), L0('Акт приёма! Принимайте!|Delivery note! Take it!|¡Acta de entrega! ¡Tome!')], hit: [L0('Ай! В двух экземплярах!|Ow! In duplicate, please!|¡Ay! ¡Por duplicado!'), L0('Ай! Распишитесь!|Ow! Sign here!|¡Ay! ¡Firme aquí!')], ko: [L0('Акт… составлю… лёжа…|I\'ll file... the report... from here...|Haré... el acta... tumbado...')] },
  lawyer: { say: [L0('Мелкий шрифт читали?|Did you read the small print?|¿Ha leído la letra pequeña?')], hit: [L0('Зафиксировано! Ай! Зафиксировано!|Noted! Ow! Also noted!|¡Consta en acta! ¡Ay! ¡Consta!'), L0('Свидетели! Ай! Вы видели?!|Witnesses! Ow! Did you see that?!|¡Testigos! ¡Ay! ¿Lo han visto?')], ko: [L0('Увидимся в суде! Вход слева!|See you in court! Use the side door!|¡Nos vemos en el juzgado! ¡Entre por la izquierda!'), L0('Прошу считать меня стоящим…|Let the record show... I\'m standing...|Que conste... que sigo de pie...')] },
  guard: { say: [L0('Осторожно, ступенька!|Mind the step!|¡Cuidado con el escalón!'), L0('Летим аккуратно!|Fly safely!|¡Vuele con cuidado!'), L0('Не толкаемся, всех вынесем!|No pushing, we\'ll throw everyone out!|¡Sin empujar, que echamos a todos!')], ko: [L0('Хорошего вам вечера!|Have a lovely evening!|¡Que pase buena noche!')] },
};
// Возглас врага: say — сам по себе, hit — задели, ko — упал. Не чаще раза в 2.5 с на всех
const barkI = {}; // фразы идут по кругу; когда все сказаны, звучат реже
function barkOf(e, t) { const l = (e.barks || BARK[e.kind] || {})[t]; if (!l || !l.length || e.boss) return; if (t !== 'say' && (W.barkAt || 0) > W.t) return; if (W.skit && W.skit.wait > 0) return; W.barkAt = W.t + (t === 'hit' ? 300 : 150); let s = l; if (Array.isArray(l)) { const k = e.kind + t, i = (barkI[k] === undefined ? ri(0, l.length - 1) : barkI[k] + 1); if (t === 'say' && i >= l.length && W.t < (W.barkRest || 0)) return; if (t === 'say') W.barkRest = W.t + 420; barkI[k] = i; s = l[i % l.length]; } sayUp(e, s, 90); }
// Только что вышел из-за края: друзья, бонусы и сквозняк его три секунды не оглушают, иначе кажется, что голова закружилась сама
const newcomer = e => !e.on || W.t - e.on < 180;
// Задумался: стоит с вопросом над головой, без звёзд и птичек. Для правил это то же оглушение: можно бить и бросать
function ponder(e, n) { e.st = 'dizzy'; e.t = 0; e.dizzy = n; e.think = W.t + n; e.vx = e.vz = 0; e.tok = false; fx('?', e.x, e.ht + 16, e.z, n - 10, { txt: '#ffd84a' }); }
// Без жетона не стоит столбом: подскочил поближе, отошёл, сменил глубину, забежал с другой стороны
// Пока герой бьёт рядом, соседи и щитовик держат дорожку: серия не должна уходить в пустоту
function prowl(e, h) { const dz = e.z - h.z; if ((h.chain || h.st === 'mv') && Math.abs(e.x - h.x) < 60 && Math.abs(dz) < 14) { e.wz = dz; e.wr = clamp(Math.abs(e.x - h.x), 30, 60); e.ws = 0; e.wn = 24; return; } if (e.wn-- > 0) return; const q = rng(); e.wn = 40 + ri(0, 40); e.wr = q < .45 ? 44 + ri(0, 10) : 66 + ri(0, 40); e.wz = (rng() < .5 ? -1 : 1) * ri(13, 30); if (h.z + e.wz < 4 || h.z + e.wz > DEPTH - 4) e.wz = -e.wz; e.ws = q > .84 ? -(Math.sign(e.x - h.x) || 1) : 0; }
function stepFoe(e) {
  if (!e.on && e.x > W.cam + 4 && e.x < W.cam + VW - 4) { e.on = W.t; e.wn = 0; }
  const F = FOE[e.kind], A = F.atk; e.t++; if (e.inv > 0) e.inv--; if (e.cd > 0 && !(W.mods.perks.regl && W.t % 4 === 0)) e.cd--; if (e.blk > 0) e.blk--; if (e.bark > 0 && --e.bark === 0) barkOf(e, 'say');
  const h = e.tgt && live(e.tgt) && !e.tgt.gone && !e.tgt.rest ? e.tgt : hero(e.x, e.z), dx = h.x - e.x, dz = h.z - e.z, ad = Math.abs(dx), sp = F.sp * (W.mods.perks.tihiy && ad < 90 ? .6 : 1) * (W.flags.angry > W.t ? 1.35 : 1) * [.85, 1, 1.15][W.diff];
  switch (e.st) {
    case 'aim': { // курьер целится за краем экрана: игрок видит «!» на линии
      e.noShadow = true; e.vx = e.vz = 0; e.inv = 2; if (e.t === 1) { e.side2 = rng() < .5 ? -1 : 1; e.x = e.side2 > 0 ? W.cam + VW + 40 : W.cam - 40; e.z = clamp(h.z + ri(-4, 4), 4, 66); e.face = -e.side2; } if (e.t > (e.rode ? 34 : 48)) { e.rode = 1; e.st = 'ride'; e.t = 0; e.seen = {}; e.inv = 0; e.noShadow = false; Sound.sfx.dash(); } break; }
    case 'ride': e.vx = e.face * 4.3 * [.8, 1, 1.15][W.diff]; e.vz = 0; aside(e, 90); strike(e, { box: [-8, 18], y: [0, 34], dz: 8, dmg: 11, kb: 3, up: 3, stop: 6 }); if (e.t % 5 === 0) puff(e.x - e.face * 14, e.z, 0, 1); if ((e.x - W.cam - VW / 2) * e.face > VW / 2 + 34) { e.ride--; e.t = 0; if (e.ride > 0) e.st = 'aim'; else { e.st = 'walk'; e.foot = true; } } break;
    case 'walk': {
      e.foot = true; if (!live(h)) { e.vx = near(e.vx, 0, .1); e.vz = 0; e.st = 'dance'; e.dance = 60; break; } e.face = Math.sign(dx) || e.face; e.walk += Math.abs(e.vx) + Math.abs(e.vz);
      if (e.cd <= 0 && !e.tok && ad < 150 && (Math.abs(e.x - W.cam - VW / 2) < VW / 2 - 46 || ad < 44) && tokUsed() < tokMax()) { e.tok = true; e.tokT = 0; e.close = e.kind === 'auditor' && rng() < .4; } /* ревизор: издали свистит, а с актом подходит вплотную */
      const far = F.far && !(e.tok && e.close); let tx, tz; if (e.tok) { e.tokT++; tx = h.x - (e.side = F.flank && e.tokT < 5 ? -h.face * -1 : Math.sign(dx) || 1) * (far ? F.far : F.reach - 4); tz = h.z; const okX = far ? ad < Math.max(F.reach + 60, F.far + 24) && ad > 50 : ad < F.reach + 4 && ad > 6;
        if (okX && Math.abs(dz) < (far ? 60 : 7)) { e.st = 'wind'; e.t = 0; e.seen = {}; e.vx = e.vz = 0; e.mode = e.kind === 'gop' && rng() < .25 && ad > 24 ? 'spit' : e.kind === 'auditor' ? (far ? 'whistle' : 'run') : e.kind === 'loader' && rng() < .4 ? 'throw' : 'hit'; if (e.kind === 'lawyer' && rng() < .55) { e.st = 'vanish'; } break; } if (e.tokT > 200) { e.tok = false; e.cd = 40; } }
      else { prowl(e, h); const R = F.far ? F.far + 20 + (e.wr - 70) * .6 : e.wr; tx = h.x + (e.ws || Math.sign(e.x - h.x) || 1) * R; tz = h.z + e.wz; const Lm = W.cam + 54, Rm = W.cam + VW - 54; if (tx < Lm) tx = h.x - Lm < 60 ? h.x + R * .8 : Lm; else if (tx > Rm) tx = Rm - h.x < 60 ? h.x - R * .8 : Rm; }
      if (far && ad < 52) { tx = e.x - Math.sign(dx) * 60; if (tx < W.cam + 50 || tx > W.cam + VW - 50) tx = h.x + Math.sign(dx) * 90; }
      tx = clamp(tx, W.cam + 18, W.cam + VW - 18); tz = clamp(tz, 3, DEPTH - 3);
      const vx = clamp((tx - e.x) * .08, -sp, sp), vz = clamp((tz - e.z) * .08, -sp * .7, sp * .7); e.vx = near(e.vx, vx, .12); e.vz = near(e.vz, vz, .1);
      for (const q of W.ents) if (q !== e && q.team === 'e' && q.st === 'walk' && Math.abs(q.x - e.x) < 18 && Math.abs(q.z - e.z) < 9) { e.vz += (e.z >= q.z ? .12 : -.12); e.vx += (e.x >= q.x ? .06 : -.06); } break;
    }
    case 'wind': { e.vx = near(e.vx, 0, .2); e.vz = 0; const w = e.mode === 'whistle' ? 46 : Math.round(A.wind * [1.35, 1, .85][W.diff]); if (e.t === 1) fx('!', e.x, e.y + e.ht + 14, e.z, 20, { txt: '#ff3a4a' });
      if (e.t >= w) { e.st = 'hit'; e.t = 0; e.seen = {}; if (e.mode === 'hit' || e.mode === 'run') { if (A.lunge) e.vx = e.face * A.lunge; Sound.sfx.throw(); }
        if (e.kind === 'taster') { const n = W.diff === 2 && rng() < .4 ? 2 : 1; for (let i = 0; i < n; i++) { const tx = h.x + h.vx * 24 + (i ? ri(-50, 50) : 0), tz = clamp(h.z + h.vz * 20 + (i ? ri(-16, 16) : 0), 2, 68), T = 46; zone({ x: tx, z: tz, rx: 17, rz: 8, warn: T, act: 1, dmg: 0 }); shot({ x: e.x + e.face * 10, z: e.z, y: 44, vx: (tx - e.x) / T, vz: (tz - e.z) / T, vy: .2 * T / 2 - 44 / T, g: .2, dmg: 10, name: 'bottle', spin: 1, stun: 20 }); } Sound.sfx.throw(); }
        if (e.mode === 'spit') for (let i = 0; i < 3; i++) shot({ x: e.x + e.face * 12, z: e.z + (i - 1) * 2, y: 32 + i * 3, vx: e.face * (3 + i * .3), dmg: 3, r: 4, stun: 10, kb: .4, life: 40, draw: (s, x, y) => { c.fillStyle = '#e8d8a8'; c.fillRect(Math.round(x), Math.round(y), 3, 2); } });
        if (e.mode === 'throw') shot({ x: e.x + e.face * 16, z: e.z, y: 54, vx: e.face * 3.6, vy: 1, g: .1, dmg: 15, kb: 3, up: 3, name: 'crate', spin: 1, r: 13 });
        if (e.mode === 'whistle') { W.flags.angry = W.t + 320; Sound.sfx.boing(); if ((W.whN = (W.whN || 0) + 1) < 4) banner('СВИСТОК! ВРАГИ ЗЛЕЕ', 105, '#ff7a5a'); } } break; }
    case 'hit': e.vx = near(e.vx, 0, .12); e.vz = 0; if ((e.mode === 'hit' || e.mode === 'run') && e.kind !== 'taster' && e.t <= A.act[1]) { if (strike(e, { y: [0, 50], dz: 9, stop: 5, ...A }) && A.slow) { h.slowT = A.slow; fx('ШТРАФ!', h.x, 60, h.z, 60, { txt: '#ff7a5a' }); } } if (e.t >= A.d) { e.open = W.t + 34; e.st = 'walk'; e.t = 0; e.tok = false; e.cd = Math.round(F.cd * (.8 + rng() * .5) * [1.3, 1, .75][W.diff] * (W.boss ? 1 : Moves.haste())); } break;
    case 'vanish': e.vx = e.vz = 0; e.inv = 2; if (e.t === 1) Sound.sfx.charm(); if (e.t === 26) { e.x = clamp(h.x - h.face * 30, W.cam + 16, W.cam + VW - 16); e.z = h.z; e.face = Math.sign(h.x - e.x) || 1; } if (e.t > 40) { e.st = 'wind'; e.t = 0; e.mode = 'hit'; e.inv = 0; } break;
    case 'hurt': e.vx = near(e.vx, 0, .1); e.vz = 0; e.tok = false; if (e.t > e.stun) { e.st = 'walk'; e.t = 0; e.cd = Math.max(e.cd, 24); } break;
    case 'dizzy': e.vx = near(e.vx, 0, .2); e.vz = 0; e.tok = false; if (e.t > e.dizzy) { e.st = 'walk'; e.t = 0; if (F.armor) e.armor = F.armor * .7; } break;
    case 'grabbed': e.tok = false; if (!W.heroes.some(q => q.hold === e)) { e.st = 'hurt'; e.t = 0; e.stun = 12; } break;
    case 'dance': { const s = foes().find(q => q.enc && q.st === 'dance'), n = e.dance || 120; if (n < 0 && W.over) { e.vx = e.vz = 0; break; } e.vx = e.vz = 0; e.tok = false; if (s && s !== e && e.t > n) e.face = Math.sign(s.x - e.x) || e.face; if (s === e && e.t === n + 44) { Sound.sfx.tick(); fx('!', e.x, e.ht + 12, e.z, 24, { txt: '#ffd84a' }); } if (e.t <= n + (s ? 62 : 0)) break; e.enc = 0; }  if (e.t > (e.dance || 120)) { e.st = 'walk'; e.t = 0; } break;
    default: e.tok = false; e.foot = true; fallStep(e);
  }
}
const flashCache = new Map();
function whiteOf(im) { let k = flashCache.get(im); if (!k) { k = mkCanvas(im.width, im.height); const x = k.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, k.width, k.height); flashCache.set(im, k); } return k; }
// Попадание: сам спрайт, высветленный на 40 %, лицо видно
const hitCache = new Map(), hitOf = im => { let k = hitCache.get(im); if (!k) { k = mkCanvas(im.width, im.height); const x = k.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(0, 0, k.width, k.height); hitCache.set(im, k); } return k; };
function drawSpr(im, x, y, ax, ay, face, white, scale = 1) { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(face * scale, scale); c.drawImage(white ? hitOf(im) : im, -ax, -ay); c.restore(); }
function drawFoe(e, x, y) {
  if ((e.pup || e.duck > W.t) && Moves.drawPup(e, x, y)) return;
  if (e.st === 'aim') { const sx = e.face > 0 ? 14 : VW - 14; if ((W.t >> 2) & 1) text(c, '!', sx, y - 30, '#ff3a4a', { align: 'center', scale: 2, line: INK }); c.globalAlpha = .25; c.fillStyle = '#ff3a4a'; c.fillRect(0, Math.round(y) - 3, VW, 5); c.globalAlpha = 1; return; }
  if (typeof enemyArt !== 'function') { c.fillStyle = e.flash > 2 ? '#fff' : { bum: '#8a6a4a', gop: '#3a5aa8', tray: '#a84a6a', scoot: '#e8a02a', taster: '#6a3a8a', loader: '#4a6a4a', auditor: '#5a5a6a', lawyer: '#22222a' }[e.kind]; const dn = e.st === 'down' || e.st === 'fall'; c.fillRect(x - (dn ? 20 : e.w), y - (dn ? 14 : e.ht), dn ? 40 : e.w * 2, dn ? 14 : e.ht); c.fillStyle = '#f2b48c'; if (!dn) c.fillRect(x - 6 + e.face * 3, y - e.ht, 12, 12); return; }
  if (e.st === 'dizzy' && !(e.think > W.t) && Grab.drawWobble(e, x, y) || e.st === 'grabbed' && Grab.drawHeld(e, x, y) || e.st === 'fall' && e.proj && Grab.drawFly(e, x, y)) return;
  const a = enemyArt(e.kind, e.variant), g = k => a.extra && a.extra[k] ? [].concat(a.extra[k]) : null; let l, i = 0; const footed = e.foot && e.kind === 'scoot' && a.extra;
  if (e.st === 'vanish') { l = g('vanish') || a.idle; i = e.t < 26 ? Math.min(2, e.t >> 3) : Math.max(0, 2 - (e.t - 26 >> 2)); } else if (e.st === 'ride') { l = a.walk; i = e.t >> 2; } else if (e.st === 'walk' || e.st === 'getup') { const mv = Math.abs(e.vx) + Math.abs(e.vz) > .25; l = mv ? a.walk : a.idle; i = mv ? Math.floor(e.walk / 8) : W.t >> 5; if (!mv && !e.tok && (W.t + e.id * 97) % 420 < 150) { const q = g({ bum: 'beg', gop: 'squat', tray: 'guard', taster: 'sip' }[e.kind]); if (q) l = q; } if (footed) { const q = g(mv ? 'footWalk' : 'foot') || g('foot'); if (q) l = q; } } else if (e.st === 'wind') { l = e.mode === 'whistle' && g('whistle') || e.mode === 'throw' && g('hold') || footed && g('footWind') || a.wind; i = Math.min(l.length - 1, e.t >> 3); } else if (e.st === 'hit') { l = e.mode === 'whistle' && g('whistle') || e.mode === 'throw' && g('toss') || footed && g('footHit') || a.hit; i = Math.min(l.length - 1, e.t >> 2); } else if (e.st === 'fall') l = footed && g('footFall') || a.fall; else if (e.st === 'down' || e.st === 'ko') l = footed && g('footDown') || a.down; else if (e.st === 'dance' && e.t > (e.dance || 120) + (e.enc ? 44 : 0)) { l = a.idle; i = 0; } else if (e.st === 'dance') { l = footed && g('footDance') || a.dance; i = Math.floor(Sound.beat() * 2); } else l = footed && g('footHurt') || a.hurt;
  const j = e.st === 'grabbed' && (W.t >> 2) & 1 ? 1 : 0; drawSpr(l[((i % l.length) + l.length) % l.length], x + j, y, a.ax, a.ay, e.face, e.flash > 2);
  if (e.hp < e.max && e.hp > 0 && !e.boss) bar(x - 12, y - e.ht - 9, 24, 2, e.hp / e.max, '#ff5a4a');
}
addTR(`Мелочи не найдётся?|Any spare change?|¿Una monedita?
Уважаемый!|Good sir!|¡Oiga, buen hombre!
Закусить есть?|Got a snack?|¿Algo de picar?
Э, слышь!|Oi, you!|¡Eh, tú!
Семки есть?|Got seeds?|¿Tienes pipas?
Чё такой музыкальный?|Why so musical?|¿Tan musical eres?
Куда без очереди!|There's a queue!|¡A la cola!
Пирожки стынут!|Pies getting cold!|¡Se enfrían los pasteles!
Руки помой!|Wash your hands!|¡Lávate las manos!
Доставка!|Delivery!|¡Reparto!
Дорогу!|Make way!|¡Paso!
Опаздываю!|I'm late!|¡Llego tarde!
Нотки шиповника...|Notes of rosehip...|Notas de escaramujo...
Не то!|Not it!|¡No es esto!
Букет слабоват|Weak bouquet|Buqué flojo
Поберегись!|Watch out!|¡Cuidado!
Куда ставить?|Where to put it?|¿Dónde lo pongo?
Не кантовать!|This side up!|¡No volcar!
А накладная где?|Where's the invoice?|¿Y el albarán?
Штраф!|A fine!|¡Multa!
Нарушаем!|Violation!|¡Infracción!
Вас уведомили!|You've been served!|¡Notificado!
Повестка!|Summons!|¡Citación!
Увидимся в суде!|See you in court!|¡Nos vemos en el juicio!
СВИСТОК! ВРАГИ ЗЛЕЕ|WHISTLE! FOES ANGRIER|¡SILBATO! RIVALES FURIOSOS
ШТРАФ!|FINED!|¡MULTA!`);

addTR(`Где-то я вас видел…|I know you from somewhere...|Yo a usted lo conozco de algo...`);
