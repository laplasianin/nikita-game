// Подмога: побеждённые боссы сами приходят в трудный момент. Один раз за арену, W.mods.helpers даёт ещё.
// Приём отыгрывается ровно один раз и не зависит от смены фаз: он только лечит, усиливает героя и вызывает hurt().
const HELP = {
  gena: { who: 'gena', say: ['Граждане, разошлись. Я на работе.', 'Без рюкзаков стоим!', 'Паспорт с собой? А рюкзак?'], crowd: 1, boss: 1, act(W, k) { if (k === 34) { Sound.sfx.slam(); shake(6); } if (k === 40) for (const e of foes()) { const h = W.heroes.find(live) || W.heroes[0]; hurt(e, { dmg: e.boss ? 28 : 14, src: h, dir: Math.sign(e.x - h.x) || 1, kb: e.boss ? 0 : 5, up: e.boss ? 0 : 3.4, stop: 6, heavy: true, type: 'assist' }); } } },
  ilia: { who: 'ilia', say: ['Все сюда! Фото с террасы покажу!', 'Вставай! Шезлонг стынет!', 'Прикол хотите?'], crowd: 1, boss: 1, act(W, k) { const h = W.heroes.find(live) || W.heroes[0], x = clamp(h.x + h.face * 46, W.cam + 50, W.cam + VW - 50); if (k === 24) Sound.sfx.charm(); if (k > 24 && k < 84) for (const e of foes()) if (!e.boss && !['fall', 'down', 'grabbed'].includes(e.st)) { e.x += clamp((x - e.x) * .07, -4, 4); e.z += clamp((h.z - e.z) * .07, -2, 2); e.st = 'dizzy'; e.t = 0; e.dizzy = 110; e.y = 0; e.tok = false; } if (k === 86) { shake(5); Sound.sfx.slam(); for (const e of foes()) hurt(e, { dmg: e.boss ? 28 : 9, src: h, dir: h.face, kb: .4, stop: 5, heavy: !!e.boss, type: 'assist' }); } } },
  vadim: { who: 'vadim', n: 0, get say() { return ['Обед! Горячий! Вы не заказывали!', this.n++ % 2 ? 'Лежите? А суп стынет!' : ZAIM, 'И начальнику второе!']; }, low: 1, act(W, k) { if (k === 45) { for (const h of W.heroes) if (live(h)) heal(h, Math.round(h.max * .5)); for (const e of foes()) if (!e.boss) { e.st = 'dance'; e.t = 0; e.dance = 200; e.y = 0; e.fed = W.t; fx('ВСУЧИЛИ!', e.x, 58, e.z, 60, { txt: '#ffd84a' }); } Sound.sfx.item(); } } },
  kir: { who: 'kir', say: ['Тридцать ударов! Двадцать девять мои!', L0('Лёг? Отлично. Теперь пресс!|Lying down? Great. Now sit-ups!|¿Tumbado? Genial. ¡Abdominales!'), 'Босс один? Маловато!'], crowd: 1, boss: 1, act(W, k) { if (k === 30) { for (const h of W.heroes) if (live(h)) h.buff = 600; Sound.sfx.fire(); } if (k > 30 && k < 84) for (const e of foes()) if (!e.boss && !W.as.hit.has(e.id) && Math.abs(e.z - W.as.z) < 16 && Math.abs(e.x - W.cam - (k - 30) * 10) < 24) { W.as.hit.add(e.id); hurt(e, { dmg: 20, src: W.heroes[0], dir: 1, kb: 4, up: 4, stop: 3, heavy: true, low: true, type: 'assist' }); } } },
  ivan: { who: 'ivan', say: ['Я помогу! Или помешаю!', L0('Тебе подушку? Или победу?|A pillow? Or a victory?|¿Una almohada? ¿O una victoria?'), 'АПЧХИ! Это вам. Или мне.'], crowd: 1, act(W, k) { if (k === 45) { for (const e of foes()) if (!e.boss) { e.st = 'dizzy'; e.t = 0; e.dizzy = 240; e.y = 0; e.tok = false; e.dbt = W.t + 240; } banner('ВРАГИ ЗАСОМНЕВАЛИСЬ', 80, '#ffb8c8'); Sound.sfx.charm(); } if (k === 40) { Sound.sfx.pshik(); shake(3); } if (k > 45 && k % 20 === 0) for (const e of foes()) if (e.dbt > W.t && e.st === 'dizzy') e.face = -e.face; } },
  bodryak: { who: 'bod', say: ['Хр-р… НЕ СПАТЬ!.. Хр-р…', 'Лежишь?.. Подвинься…', 'Мам, он дерётся…'], boss: 1, act(W, k) { if (k === 40) { W.flags.foeSlow = W.t + 480; for (const h of W.heroes) if (live(h)) { h.fast = 480; heal(h, 20); } flash('#d0ff5a', 8); Sound.sfx.fire(); } } },
};
const Assist = {
  have() { return Object.keys(HELP).filter(k => (W.opts.friends || []).includes(k)); },
  // Кого звать сейчас, или null
  check() {
    const h = W.heroes.find(live), fr = this.have(); if (!h || !fr.length || W.as.left <= 0 || !W.lock || W.t - W.as.t0 < 240 || W.soloT > 0 || W.t < (W.soloEnd || 0) || ['fall', 'down', 'getup', 'script', 'solo'].includes(h.st) || talk.length || W.stage.noAssist) return null; const n = foes().filter(e => !e.boss && Math.abs(e.x - h.x) < 130).length, low = h.hp < h.max * .25, last = W.boss && W.boss.phase >= (W.boss.phases || 3) - 1 && W.boss.hpK && W.boss.hpK() < .25, third = W.arenaFalls >= 3 && h.hp < h.max * .6 && W.t - W.as.t0 > 300;
    const f = k => { const l = fr.filter(i => HELP[i][k]); return l.length ? l[W.t % l.length] : null; }; if (low) return f('low') || f(W.boss ? 'boss' : 'crowd') || fr[0]; if (n >= 4) return f('crowd'); if (last || third) return f('boss') || f('low') || fr[W.t % fr.length]; return null;
  },
  play(id) { W.as.left--; W.as.id = id; W.as.k = 0; W.as.hit = new Set(); const h = W.heroes.find(live); W.as.z = h ? h.z : 35; W.as.side = h && h.x - W.cam > 240; { const l = HELP[id].say, h0 = W.heroes.find(live), i = W.boss && W.boss.phase >= 1 ? 2 : h0 && h0.hp < h0.max * .3 ? 1 : 0; W.as.say = l[Math.min(i, l.length - 1)]; } for (const q of W.heroes) if (live(q)) q.inv = Math.max(q.inv, 60); Sound.sfx.cheer(); },
  step() { const key = W.falls + ':' + W.ai + ':' + !!W.lock; if (!W.as) W.as = { extra: W.mods.helpers || 0 }; if (W.as.key !== key) { const used = W.as.key !== undefined && W.as.left <= 0; W.as = { extra: W.as.extra, key, left: 1, t0: W.t, id: W.as.id, k: W.as.k, hit: W.as.hit, z: W.as.z, side: W.as.side, say: W.as.say }; if (W.lock && W.as.extra > 0) { W.as.left++; W.as.extra--; } if (W.diff === 2 && W.flags.helped) W.as.left = W.as.extra > 0 ? 1 : 0; void used; }
    if (W.as.id) { W.as.k++; HELP[W.as.id].act(W, W.as.k); if (W.as.k > 120) { W.as.id = null; W.flags.helped = 1; } } else { const id = this.check(); if (id) this.play(id); } },
  // Крупная техника едет позади бойцов, чтобы не закрывать драку
  drawBack() {
    const a = W.as; if (!a) return; const k = a.k;
    if (a.id === 'vadim' && typeof VadimArt !== 'undefined') { const im = VadimArt.van((k >> 2) & 1), q = k < 40 ? 1 - k / 40 : k > 90 ? (k - 90) / 30 : 0, X = Math.round(a.side ? 16 - q * 230 : 270 + q * 240), Y = FLOOR + 6 - im.height, f = (k >> 2) & 1; c.drawImage(im, X, Y);
      c.save(); c.beginPath(); c.rect(X + 40, Y - 30, 120, 104 + f); c.clip(); drawFriend('vadim', k < 30 ? 29 : k < 100 ? 22 : 23, X + 104, Y + 107 + f, -1); c.restore(); c.fillStyle = '#ffe27a'; c.fillRect(X + 71, Y + 74 + f, 66, 1); } // Вадим в окошке фургона
  },
  draw() {
    if (W.flags.squirrel && W.t - W.flags.squirrel < 420 && ART.belka) { const k = W.t - W.flags.squirrel, x = Math.min(60, k * 3) - 60 + Math.max(0, k - 380) * -3; const im = ART.belka[0][(W.t >> 4) & 1]; c.drawImage(im, x, 60); if (k > 24 && k < 380) bubble(110, 70, 'Я просто в гости. С орешками!'); }
    const a = W.as; if (!a || !a.id) return; const H = HELP[a.id], k = a.k, x = k < 16 ? (k / 16 - 1) * 260 : k > 104 ? (104 - k) * 18 : 0;
    if (a.id === 'kir' && k > 6 && k <= 30) drawFriend('kir', k < 17 ? 4 + (k >> 2 & 3) : k < 27 ? 29 : 17, Math.min(26, (k - 17) * 5 + 26), FLOOR + a.z, 1); // вбежал, крикнул, пригнулся — и колесом
    if (a.id === 'kir' && k > 30 && k < 84) { const im = friendSheet('kir'); if (im) { c.save(); c.translate((k - 30) * 10, FLOOR + a.z - 40); c.rotate(k * .5); c.drawImage(im, 192, 576, 192, 192, -48, -48, 96, 96); c.restore(); } }
    if (a.id === 'gena' && k > 8) { // влетает плечом вперёд, топает, стоит, уходит
      const g = enemyArt('gena', 0), inn = clamp((k - 8) / 26, 0, 1), im = k < 34 ? g.extra.ram[k >> 2 & 1] : k < 48 ? g.hit[0] : k < 100 ? g.idle[k >> 5 & 1] : g.walk[k >> 2 & 3], X = 540 - inn * 140 + (k > 100 ? (k - 100) * 8 : 0), Y = FLOOR + 22;
      shadowAt(W.cam + X, 22, 22); drawSpr(im, X, Y, g.ax, g.ay, k > 100 ? 1 : -1, false);
    }
    if (a.id === 'ilia') drawFriend('ilia', k < 84 ? 2 + (k >> 3 & 1) : 13, 420 + (k > 100 ? (k - 100) * 8 : 0), FLOOR + 18, -1);
    if (a.id === 'ivan') { const go = k < 16 || k > 100, f = go ? 4 + (k >> 2 & 3) : k < 40 ? 22 : k < 56 ? 23 : k < 68 ? 27 : k < 84 ? 2 : 21; drawFriend('ivan', f, 420 + Math.max(0, 16 - k) * 10 + Math.max(0, k - 100) * 8, FLOOR + 13 - (f === 23 ? Math.round(Math.sin((k - 40) / 16 * Math.PI) * 8) : 0), k > 100 ? 1 : -1); }
    if (a.id === 'bodryak' && typeof Bodryak !== 'undefined') { const zz = k > 46 && k < 98, im = Bodryak.man(zz ? 0 : (k >> 3) & 1 ? 1 : 2), y = FLOOR - 20 - (zz ? 0 : k > 97 ? Math.sin(Math.min(1, (k - 97) / 14) * 3.14) * 26 : 0); if (zz) { c.save(); c.translate(412, y); c.rotate(1.57 * Math.min(1, (k - 46) / 8)); c.drawImage(im, -22, -im.height); c.restore(); if (k > 58) propAt('sleepZ', 372, y - 30 - (k >> 1) % 14, 0); } else c.drawImage(im, 390, Math.round(y - im.height)); }
    c.save(); c.translate(Math.round(x), 18); c.fillStyle = INK; c.fillRect(0, 40, 236, 54); c.fillStyle = '#ffd84a'; c.fillRect(0, 42, 234, 50); c.fillStyle = WHO[H.who][1]; c.fillRect(4, 43, 48, 48); if (PORTRAIT[H.who]) { c.save(); c.beginPath(); c.rect(4, 43, 48, 48); c.clip(); PORTRAIT[H.who](4, 43, W.t); c.restore(); } text(c, 'ПОДМОГА!', 60, 47, '#d0386a'); wrap(a.say, 21).slice(0, 3).forEach((l, i) => text(c, l, 60, 59 + i * 10, '#2a1c30')); c.restore();
  },
};
// Листы друзей (Иван, Кирюшка, Вадим): Image по имени или null, пока не загрузился
const friendIm = {}; function friendSheet(k) { if (!friendIm[k]) { const src = { ilia: typeof ILIA_PNG !== 'undefined' && ILIA_PNG, ivan: typeof IVAN_PNG !== 'undefined' && IVAN_PNG, ivan2: typeof IVAN2_PNG !== 'undefined' && IVAN2_PNG, kir: typeof KIR_PNG !== 'undefined' && KIR_PNG, kir2: typeof KIR2_PNG !== 'undefined' && KIR2_PNG, vadim: typeof VADIM_PNG !== 'undefined' && VADIM_PNG, vadim2: typeof VADIM2 !== 'undefined' && VADIM2.png }[k]; if (!src) return null; const im = new Image(); im.src = src; friendIm[k] = im; } const im = friendIm[k]; return im.complete && im.naturalWidth ? im : null; }
function drawFriend(k, f, x, y, face = 1, s = .5) { if (k === 'kir' && f > 15) { k = 'kir2'; f -= 16; } if (k === 'ivan' && f > 15) { k = 'ivan2'; f -= 16; } let ax = 96, ay = 182; if (k === 'vadim' && f > 15) { k = 'vadim2'; f -= 16; [ax, ay] = VADIM2.at[f]; } const im = friendSheet(k); if (!im) return; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(face * s, s); c.drawImage(im, f % 4 * 192, (f >> 2) * 192, 192, 192, -ax, -ay, 192, 192); c.restore(); }
for (const k of ['ivan', 'ivan2', 'kir', 'vadim', 'vadim2', 'ilia']) friendSheet(k); friendSheet('kir2');
{ // портреты тех, кого не завели авторы боссов
  const P = (k, f) => { if (!PORTRAIT[k]) PORTRAIT[k] = f; }, im = (i, sx, sy, sw, x, y) => c.drawImage(i, sx, sy, sw, sw, x, y, 48, 48), face = k => (x, y) => { const s = friendSheet(k); if (s) c.drawImage(s, 62, 26, 72, 72, x, y, 48, 48); };
  P('ilia', face('ilia')); P('ivan', face('ivan')); P('kir', face('kir')); P('vadim', face('vadim')); P('nik', (x, y) => { if (!NikBig.face(x - 2, y + 1, 54)) c.drawImage(heroSheet('b', 8), 22, 27, 48, 48, x + 1, y + 2, 48, 48); }); P('sloth', (x, y, t) => c.drawImage(ART.sloth[(t >> 4) & 1], x - 4, y - 2, 56, 56)); P('boris', (x, y) => im(ART.goat.walk[0], 18, 0, 26, x, y)); P('dush', (x, y) => im(ART.dush.idle[0], 6, 0, 32, x, y)); P('dj', (x, y) => im(ART.dj[0][1], 50, 8, 70, x, y)); P('step', (x, y) => im(ART.stepan[0][0], 28, 2, 76, x, y)); P('bel', (x, y, t) => im(ART.belka[0][(t >> 4) & 1], 40, 0, 66, x, y)); P('gora', (x, y, t) => im(ART.gora.sing[(t >> 3) & 1], 62, 48, 126, x, y));
  P('bod', (x, y) => { if (typeof Bodryak !== 'undefined') c.drawImage(Bodryak.man(0), 8, 0, 28, 28, x, y, 48, 48); }); P('twin', (x, y) => { drawHeroFrame(0, x + 22, y + 62, 1, 'pants'); });
}
addTR(`Обед! Горячий! Вы не заказывали!|Lunch! Hot! You didn't order it!|¡Comida! ¡Caliente! ¡No la pidió!
Лежите? А суп стынет!|Lying down? Your soup's getting cold!|¿Tumbado? ¡Se enfría la sopa!
И начальнику второе!|A main course for the boss!|¡Y al jefe, un segundo!
Тридцать ударов! Двадцать девять мои!|Thirty punches! Twenty-nine are mine!|¡Treinta golpes! ¡Veintinueve míos!
Ты упал. Засчитано.|You fell. I'm counting that.|Te has caído. Te lo cuento.
Босс один? Маловато!|Only one boss? Not enough!|¿Un solo jefe? ¡Es poco!
Я помогу! Или помешаю!|I'll help! Or get in the way!|¡Ayudaré! ¡O estorbaré!
Вставай. Или лежи. Там не дует.|Get up. Or stay. No draught there.|Levanta. O no. Ahí no hay corriente.
АПЧХИ! Это вам. Или мне.|ACHOO! That's for you. Or me.|¡ACHÍS! Para usted. O para mí.
Все сюда! Фото с террасы покажу!|Gather round! Terrace photos!|¡Venid todos! ¡Fotos de la terraza!
Вставай! Шезлонг стынет!|Get up! Your deckchair's getting cold!|¡Arriba! ¡Se enfría la tumbona!
Прикол хотите?|Wanna hear a joke?|¿Queréis un chiste?
Хр-р… НЕ СПАТЬ!.. Хр-р…|Zzz… NO SLEEPING!.. Zzz…|Zzz… ¡NO DURMÁIS!.. Zzz…
Лежишь?.. Подвинься…|Lying down?.. Budge up…|¿Tumbado?.. Hazme sitio…
Мам, он дерётся…|Mum, he's hitting people…|Mamá, me está pegando…
Граждане, разошлись. Я на работе.|Break it up, citizens. I am at work.|Circulen, ciudadanos. Estoy trabajando.
Без рюкзаков стоим!|No backpacks in the line!|¡Sin mochilas en la cola!
Паспорт с собой? А рюкзак?|Got your ID? And the backpack?|¿Lleva el DNI? ¿Y la mochila?
ДОСМОТР!|BAG CHECK!|¡REGISTRO!
Все ко мне! Обниму и поедем!|Everyone to me! A hug and off we go!|¡Todos aquí! ¡Un abrazo y nos vamos!
А вы когда в Барселону? Давайте сейчас!|When are you off to Barcelona? Let us go now!|¿Cuándo a Barcelona? ¡Vámonos ya!
Обед! Горячий! Почти!|Lunch! Hot! Nearly!|¡Comida! ¡Caliente! ¡Casi!
Голодный не воин. Держи!|Hungry men can't fight. Here!|Con hambre no se pelea. ¡Toma!
Норма: тридцать ударов. Засекаю!|Quota: thirty hits. Timing you!|Cuota: treinta golpes. ¡Cronometro!
Маловато бьёшь. Помогу!|Not enough hits. I'll help!|Pocos golpes. ¡Te ayudo!
А может, не надо?|Maybe let's not?|¿Y si mejor no?
Я, кажется, помочь... или нет.|I came to help, I think... or not.|Vine a ayudar, creo... o no.
БОДРОСТЬ В МАССЫ!|ENERGY TO THE MASSES!|¡ENERGÍA PARA TODOS!
Глотни! Без оборотов!|Have a sip! Zero proof!|¡Un trago! ¡Sin alcohol!
ВСУЧИЛИ!|SOLD TO YOU!|¡TE LO ENCAJÓ!
ВРАГИ ЗАСОМНЕВАЛИСЬ|FOES ARE HAVING DOUBTS|LOS RIVALES DUDAN
ПОДМОГА!|BACKUP!|¡REFUERZOS!
Я просто в гости. С орешками!|Just visiting. With nuts!|Solo de visita. ¡Con nueces!`);
