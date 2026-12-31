// Противники «Доставки»: пять боссов и пять событий посередине захода. Картинки — RunBig (mini-run-bossart.js), дорога, пули и люди — mini-run.js.
// RunBoss(E) — E: то, что даёт дорога. Возвращает { begin, step, hit, hitHaz, ground, items, drawItem, drawActor, ... }.
// B — нынешний противник: { id, mid, st: 'come' | 'fight' | 'dead', mode, mt (сколько кадров в этом приёме), hp, max, x, d (расстояние от бригады), P, cyc, ph (фаза 0..2) }.
//   Каждый описан в FOES[id]: { name, d, w, sec (сколько секунд огня эталонной бригады держится), start, step, hit(b) → множитель урона или 0 (пуля мимо), draw }.
// ОПАСНОСТИ (HZ, пул) живут в координатах бригады: x поперёк, d вперёд. Любая сначала предупреждает (warn кадров), потом бьёт.
//   strip — полоса вдоль дороги, spot — пятно, ball — катится и лопается от пуль, sheet — лист с числом (как ворота, только летит), wall — двери с проходом, btn — кнопка этажа.
// Урон — доля бригады: hurt(x, полуширина, доля). Кто задел краем, теряет меньше. Со временем противник злится (rage), вечного боя нет.
const RunBoss = E => {
  const { S, sOf, X, Y, vr, part, float, quake, snd, crowd, lose, syncCrew, say2, talk1, tip, num, word, pill, R } = E, LX = [-60, 0, 60], NH = 32;
  const BL = () => ({ on: 0, k: '', x: 0, d: 0, w: 20, t: 0, warn: 0, act: 0, frac: 0, v: 0, vd: 0, vx: 0, cap: 0, hard: 1, hp: 0, max: 1, hit: 0, pop: 0, what: '', ph: 0, x0: 0, g: 0, got: 0, opt: 0 });
  const HZ = Array.from({ length: NH }, BL), ZERO = BL(), IT = new Int16Array(NH); let nIt = 0, A = null;
  function haz(k, x, d, o) { let h = null; for (const q of HZ) if (!q.on) { h = q; break; } if (!h) return ZERO; Object.assign(h, ZERO, o); h.on = 1; h.k = k; h.x = x; h.d = d; return h; }
  const clearHaz = () => { for (const h of HZ) h.on = 0; }, count = k => { let n = 0; for (const h of HZ) if (h.on && h.k === k) n++; return n; };
  const near1 = x => { let b = 0; for (let i = 1; i < 3; i++) if (Math.abs(LX[i] - x) < Math.abs(LX[b] - x)) b = i; return b; };
  // Сколько людей снимает удар: своя доля и доля эталонной бригады, чтобы маленькая не отделывалась мелочью
  function hurt(x, w, frac, quiet) {
    const r = R(), o = clamp((w + r - Math.abs(S.x - x)) / (Math.min(w, r) * 2), 0, 1); if (S.n <= 0 || S.st !== 'run' || o < .1 || !frac) return 0; const B = S.B, k = Math.max(1, Math.ceil((S.n * .5 + S.refN * .5) * frac * E.atk() * (B ? B.rage : 1) * o));
    const was = S.n; lose(Math.min(k, S.n), clamp(x, S.x - r, S.x + r), S.D + 6); if (!quiet) { quake(10); snd('hurt', 12); } E.onHurt(); if (S.n <= 0) E.die(); return was - S.n;
  }
  const go = (B, m) => { B.mode = m; B.mt = 0; };
  // ===== Ход опасностей =====
  function stepHaz() {
    for (const h of HZ) if (h.on) {
      h.t++; if (h.hit) h.hit--; if (h.pop) h.pop--; const a = h.t - h.warn;
      if (h.k === 'strip') { if (h.what === 'beam') { h.x += clamp(S.x - h.x, -h.v, h.v); } if (a === 0) { if (h.what === 'fire') snd('fire', 8); else if (h.what === 'jet') snd('dash', 4); else if (h.what === 'snip') { snd('clank', 4); snd('slam', 4); quake(8); } } if (a >= 0 && a < h.act && (h.what === 'snip' || h.what === 'dive' ? a === 0 : a % 8 === 0)) { const k = hurt(h.x, h.w, h.frac, a > 0); if (k && a === 0) E.minus(k); } if (a >= h.act) h.on = 0; }
      else if (h.k === 'spot') { if (a === 0) { const s = sOf(h.d); quake(9); snd(h.what === 'ice' ? 'slam' : 'stomp', 5); for (let i = 0; i < 12; i++) part('bit', X(h.x, s) + (vr() - .5) * 60, Y(s), (vr() - .5) * 12, -2 - vr() * 6, .4, 30, 4 + vr() * 6, h.what === 'ice' ? '#ff9ac0' : h.what === 'stamp' ? '#e8304a' : '#c8c0d8'); const k = hurt(h.x, h.w, h.frac); if (k) E.minus(k); } if (a > h.act) h.on = 0; }
      else if (h.k === 'ball') { h.d -= h.vd; if (h.d > 80) h.x += clamp(S.x - h.x, -h.vx, h.vx); h.ph += .1; if (h.d < 12) { const k = hurt(h.x, h.w, h.frac); if (k) E.minus(k); E.pop(h, '#c0b0d8'); h.on = 0; } }
      else if (h.k === 'sheet') { const q = Math.min(1, h.t / 26); if (h.t > 20) h.d -= h.vd; h.x = (h.x0 + (h.vx ? Math.sin(h.t * .035 + h.ph) * h.vx : 0)) * q; if (h.d < 9 && !h.got) { h.got = 1; let b = h; for (const o of HZ) if (o.on && o.k === 'sheet' && o.g === h.g) { o.got = 1; if (Math.abs(o.x - S.x) < Math.abs(b.x - S.x)) b = o; } if (Math.abs(b.x - S.x) < 34) takeSheet(b); for (const o of HZ) if (o.on && o.k === 'sheet' && o.g === h.g && o !== b) o.opt = 1; } if (h.d < -50) h.on = 0; }
      else if (h.k === 'wall') { if (h.t > h.warn) h.d -= h.vd; if (h.d < 8 && !h.got) { h.got = 1; const r = Math.min(R(), 40), o = clamp((Math.abs(S.x - h.x) + r - h.w) / (r * 2), 0, 1); if (o > .12) { const k = hurt(S.x, 60, h.frac * (.4 + o * .6)); if (k) E.minus(k); snd('clank', 4); } else { E.bonus(60, 'ПРОСКОЧИЛИ!'); } } if (h.d < -50) h.on = 0; }
    }
  }
  function takeSheet(h) { const v = Math.trunc(h.v), s = sOf(9), x = X(h.x, s); h.on = 0; if (v > 0) { S.n += v; syncCrew(); Sound.sfx.charm(); float('+' + v, x, Y(s) - 90, 56, 'g', 56); E.pts(20); } else if (v < 0) { lose(Math.min(S.n, -v), h.x, S.D + 6); S.lossSum = 0; float('' + v, x, Y(s) - 90, 56, 'p', 56); Sound.sfx.bad(); quake(7); E.onHurt(); if (S.n <= 0) E.die(); } for (let i = 0; i < 14; i++) part('bit', x, Y(s) - 60, (vr() - .5) * 11, -2 - vr() * 6, .35, 34, 5 + vr() * 6, i & 1 ? '#ffffff' : '#c8d8ff'); }
  // Пуля долетела? Возвращает true, если пуля израсходована. b.k 7 (рассол) летит насквозь
  function hitHaz(b, y0, s) {
    const d0 = y0 - S.D - 7, d1 = b.y - S.D + 7;
    for (const h of HZ) if (h.on && h.d >= d0 && h.d <= d1 && (h.k === 'ball' || h.k === 'sheet' && h.t > 16 || h.k === 'btn') && Math.abs(b.x - h.x) < h.w) {
      h.hit = 4; snd('tick', 6);
      if (h.k === 'sheet') { if (b.k === 7 && b.gate === h) return false; b.gate = h; const u = b.dmg * E.LOVE.gate[b.k], a = Math.trunc(h.v); h.v = Math.min(h.cap, h.v + u / h.hard); if (Math.trunc(h.v) !== a) { h.pop = 8; snd('pick', 4, Math.round(12 * clamp((h.v - h.cap + 20) / 20, 0, 1))); if (a < 0 && h.v >= 0) Sound.sfx.key(); } return b.k !== 7; }
      h.hp -= b.dmg * E.LOVE.boss[b.k]; if (h.hp <= 0) { h.hp = 0; if (h.k === 'ball') { E.pts(10); E.pop(h, h.what === 'bubble' ? '#a0e0ff' : '#c0b0d8'); h.on = 0; } else h.got = 1; } return true;
    } return false;
  }
  // ===== Противник: общее =====
  function begin(id, mid, it) {
    const F = FOES[id]; A = RunBig.get(id); clearHaz(); const k = E.band(it.P), hp = Math.max(8, Math.round(it.P * k * (F.sec || 1) * (mid ? 1 : E.C().hp) * (it.hk || 1)));
    const B = S.B = { id, mid, st: 'come', mode: 'idle', mt: 0, t: 0, hp, max: hp, x: 0, d: F.d + 260, D: F.d, z: 0, P: it.P * k, cyc: 0, ph: 0, rage: 1, hit: 0, hurtT: 0, jig: 0, step: 0, lastHit: 0, nohp: !F.sec, fin: 0, y: 0 }; if (F.start) F.start(B); say2(F.name, 110, '#ff8a80', 92); if (F.line) talk1(F.line, 150); Sound.sfx.rumble(); return B;
  }
  function damage(B, u, x, y) {
    if (B.st !== 'fight' || B.nohp) return; B.hp -= u; B.hit = 4; if (u > B.max * .0005) B.jig = Math.min(10, B.jig + 2); const n = Math.floor(10 * (1 - B.hp / B.max)); if (n > B.step) { B.step = n; B.jig = 16; B.hurtT = 12; snd('pick', 4, Math.min(12, n + 2)); for (let i = 0; i < 6; i++) part('coin', x, y, (vr() - .5) * 11, -5 - vr() * 6, .35, 46); }
    if (B.hp <= 0) { B.hp = 0; const F = FOES[B.id]; if (!F.fall || F.fall(B)) down(B); }
  }
  function down(B) { if (B.st === 'dead') return; B.hp = 0; B.st = 'dead'; B.t = 0; B.mode = 'dead'; B.mt = 0; clearHaz(); S.push = 0; Sound.sfx.stomp(); Sound.sfx.cheer(1.5); quake(16); E.beaten(B); }
  function hit(b, y0, s) {
    const B = S.B; if (!B || B.st !== 'fight' || B.nohp) return false; const F = FOES[B.id], m = F.hit(b, y0 - S.D, b.y - S.D, B); if (!m) return false; const x = X(b.x, s), y = Y(s) - (30 + vr() * 90) * s, u = b.dmg * E.LOVE.boss[b.k] * m;
    if (m < .5) { part('bit', x, y, (vr() - .5) * 8, -3, .4, 14, 4, '#c8d0e4'); snd('clank', 14); } else if (b.k === 3) { part('boom', x, y, 0, 0, 0, 12, .6 * s); quake(3); } else part(m > 1.4 ? 'star' : 'bit', x, y, (vr() - .5) * 6, -2.5, .3, 16, 4, '#fff4a0'); snd('tick', 5); damage(B, u, x, y); return true;
  }
  const inB = (b, d0, d1, B, w) => d1 >= B.d - 5 && d0 <= B.d + 22 && Math.abs(b.x - B.x) < w;
  function step() {
    const B = S.B; stepHaz(); if (!B) return; const F = FOES[B.id]; B.t++; B.mt++; if (B.hit) B.hit--; if (B.hurtT) B.hurtT--; if (B.jig) B.jig--;
    if (B.st === 'come') { B.d = near(B.d, B.D, 4.4); if (B.t > 70 && B.d === B.D) { B.st = 'fight'; B.t = 0; go(B, 'idle'); } if (F.come) F.come(B); return; }
    if (B.st === 'dead') { S.push = 0; if (B.t % 9 === 0 && B.t < 60) { const s = sOf(B.d); part('puff', X(B.x + (vr() - .5) * 60, s), Y(s) - vr() * 150 * s, (vr() - .5) * 3, -1, 0, 26, 1.6); for (let i = 0; i < 4; i++) part('coin', X(B.x, s), Y(s) - 60, (vr() - .5) * 14, -6 - vr() * 8, .35, 60); } if (B.t % 40 === 20) part('z', X(B.x, sOf(B.d)) + 40, Y(sOf(B.d)) - 90, .6, -1.2, 0, 44); if (B.mid && B.t > 90) { B.d -= S.sp; if (B.d < -60) B.fin = 1; } return; }
    B.ph = B.hp > B.max * .66 ? 0 : B.hp > B.max * .33 ? 1 : 2; const long = B.mid ? 24 : 58; B.rage = B.t > long * 60 ? 1 + (B.t - long * 60) / 600 : 1; if (!B.nohp && B.t === long * 60) say2(FOES[B.id].angry || 'ЗЛИТСЯ!', 90, '#ff8a80'); F.step(B);
  }
  const lvN = () => S.inf ? 2 + Math.min(4, S.leg) * .5 : S.lv; // чем дальше, тем чаще удары

  // ===== 1. Голубь района: прыгает по полосам, клюёт, хлеб его отвлекает =====
  const FOES = {
    pigeon: { name: 'ГОЛУБЬ РАЙОНА', line: 'Это голубь?! Он больше гаража!', d: 215, w: 36, sec: 25, angry: 'ГОЛУБЬ ЗЛИТСЯ!',
      start(B) { B.x0 = B.x1 = 0; B.px = 0; B.wd = 0; B.dbl = 0; B.told = 0; },
      hit(b, d0, d1, B) { if (B.mode === 'hop') return inB(b, d0, d1, B, 30) ? .7 : 0; if (B.mode === 'stuck' && d1 >= 14 && d0 <= 40 && Math.abs(b.x - B.px) < 28) return 2; return inB(b, d0, d1, B, 36) ? B.mode === 'eat' || B.mode === 'stuck' ? 2 : 1 : 0; },
      hop(B, x, then) { B.x0 = B.x; B.x1 = x; B.then = then; go(B, 'hop'); snd('jump', 4); },
      step(B) {
        const t = B.mt, ph = B.ph; if (B.t % 430 === 170 && B.mode !== 'eat') { let i = near1(B.x); i = (i + 1 + (B.cyc & 1)) % 3; S.boxes.push({ x: LX[i], y: S.D + 196, hp: Math.max(4, Math.round(B.P * .85)), b: 'bread', v: 0, fall: 24 }); if (!B.told) { B.told = 1; tip('ХЛЕБ!', 'Разбей батон: голубь отвлечётся и станет слабее'); } }
        if (B.bread) { const x = B.bread; B.bread = 0; B.crumb = x; for (const h of HZ) if (h.what === 'peck') h.on = 0; S.push = 0; if (Math.abs(x - B.x) > 6) this.hop(B, x, 'eat'); else go(B, 'eat'); return; }
        if (B.mode === 'idle') { B.x += clamp(B.x1 - B.x, -2, 2); if (t > 48 - ph * 10) { B.cyc++; B.dbl = 0; if (ph > 0 && B.cyc % 4 === 3) { B.wd = S.x > 0 ? 1 : -1; go(B, 'flap'); talk1('Держитесь! Он машет!', 90); } else if (ph > 1 && B.cyc % 4 === 1) go(B, 'call'); else { const x = LX[near1(S.x)]; if (Math.abs(x - B.x) > 8) this.hop(B, x, 'wind'); else go(B, 'wind'); } } }
        else if (B.mode === 'hop') { const k = t / 26; B.x = lerp(B.x0, B.x1, k); B.z = Math.sin(k * Math.PI) * 90; if (t >= 26) { B.z = 0; quake(6); snd('slam', 4); go(B, B.then); } }
        else if (B.mode === 'wind') { const w = B.dbl ? 44 : 58; if (t === 1) { B.px = clamp(S.x, -80, 80); haz('spot', B.px, 8, { w: 31, warn: w, act: 6, frac: .15, what: 'peck' }); snd('sloth', 9); } if (t >= w - 5) go(B, 'peck'); }
        else if (B.mode === 'peck') { if (t >= 10) go(B, 'stuck'); }
        else if (B.mode === 'stuck') { if (t > 54 - ph * 6) { if (ph > 0 && !B.dbl) { B.dbl = 1; go(B, 'wind'); } else go(B, 'idle'); } }
        else if (B.mode === 'eat') { if (t % 24 === 0) snd('tick', 2); if (t > 165) { B.crumb = null; go(B, 'idle'); } }
        else if (B.mode === 'flap') { S.push = t > 30 && t < 150 ? B.wd * 1.45 : 0; if (t === 1) haz('strip', B.wd * 88, 0, { w: 17, warn: 40, act: 110, frac: .022, what: 'edge' }); if (t % 16 === 0) snd('throw', 6); if (t % 3 === 0) part('drop', B.wd > 0 ? 0 : 960, 180 + vr() * 320, B.wd * (16 + vr() * 9), -.4, 0, 44, 4 + vr() * 5, vr() < .3 ? '#c4d2ea' : '#ffffff'); if (t > 156) { S.push = 0; go(B, 'idle'); } }
        else if (B.mode === 'call') { if (t === 26) { snd('boing', 3); for (const sd of [-1, 1]) crowd(sd * 74, S.D + B.d + 10, Math.round(B.P * .5), { act: true, sp: .55, chase: .7, k: 9 }); } if (t > 60) go(B, 'idle'); }
      },
      draw(B, x, y, s, z) {
        const m = B.mode, t = B.mt, p = B.st === 'dead' ? 'dead' : B.hurtT > 6 && m !== 'peck' && m !== 'stuck' ? 'hurt' : m === 'hop' ? t & 4 ? 'up' : 'down' : m === 'wind' ? 'wind' : m === 'peck' || m === 'stuck' ? 'low' : m === 'eat' ? t >> 3 & 1 ? 'eat0' : 'eat1' : m === 'flap' ? t >> 2 & 1 ? 'up' : 'down' : m === 'call' ? 'up' : S.t >> 4 & 1 ? 'idle0' : 'idle1';
        im(p, x, y - B.z * s, z, B); if (B.crumb !== null && B.crumb !== undefined && (m === 'eat' || m === 'hop')) { const s1 = sOf(B.d - 24); c.drawImage(RunBig.bit('crumb'), Math.round(X(B.crumb, s1) - 30), Math.round(Y(s1) - 20), 60, 39); }
      },
      // Голова летит к бригаде поверх людей
      over(B) { if (B.mode !== 'peck' && B.mode !== 'stuck' || B.st !== 'fight') return; const k = B.mode === 'peck' ? Math.min(1, B.mt / 5) : B.mt > 46 ? Math.max(0, 1 - (B.mt - 46) / 8) : 1, s0 = sOf(B.d), x0 = X(B.x, s0), y0 = Y(s0) - 130 * s0 * 1.45, s1 = sOf(16), x1 = lerp(x0, X(B.px, s1), k), y1 = lerp(y0, Y(s1) + 4, k), sh = B.mode === 'stuck' && B.mt < 40 ? Math.sin(B.mt * .9) * 3 : 0; for (let i = 0; i < 12; i++) { const q = i / 12, r = lerp(38, 66, q * k); c.drawImage(A.bead, Math.round(lerp(x0, x1, q) - r / 2 + sh * q), Math.round(lerp(y0, y1 - 96, q) - r / 2 - Math.sin(q * Math.PI) * 30 * k), Math.round(r), Math.round(r)); } const w = lerp(70, 128, k); c.drawImage(A.head, Math.round(x1 - w / 2 + sh), Math.round(y1 - w * 1.03), Math.round(w), Math.round(w * 1.083)); if (B.hit > 2) { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(x1, y1 - w * .6, w * .36, 0, 7); c.fill(); } } },

    // ===== 2. Принтер-начальник: стоит, плюётся листами с числами; зажуёт бумагу — открывается =====
    printer: { name: 'ПРИНТЕР-НАЧАЛЬНИК', line: 'Он жуёт наши накладные!', d: 225, w: 52, sec: 23, angry: 'БУМАГА КОНЧАЕТСЯ!',
      start(B) { B.vol = 0; B.told = 0; B.wad = 0; B.wmax = 1; B.gid = 0; },
      hit(b, d0, d1, B) { if (!inB(b, d0, d1, B, 52)) return 0; if (B.mode === 'chew') { B.wad -= b.dmg * E.LOVE.boss[b.k]; B.hit = 4; return .45; } return B.mode === 'jam' ? 2.2 : .45; },
      volley(B) { const b = 4 + 1.9 * Math.pow(Math.max(1, S.refN), .6), v = [Math.round(b * 1.05), -Math.round(b * 2.4), Math.round(b * .35)], sh = ri(0, 2), hard = B.P * 1.7 / b; B.gid++; for (let i = 0; i < 3; i++) { const q = v[(i + sh) % 3]; haz('sheet', 0, B.d - 6, { x0: LX[i], w: 27, v: q, cap: q > 0 ? Math.round(q * 1.6 + 2) : Math.round(-q * .3), hard: hard * (q > 0 ? 1.6 : 1.1), vd: 1.75 + B.ph * .2 + lvN() * .05, vx: B.ph > 1 ? 16 : 0, ph: B.gid, g: B.gid }); } snd('door', 6); },
      step(B) {
        const t = B.mt, ph = B.ph; if (B.mode === 'idle') { if (t > 34 - ph * 8) { B.cyc++; if (B.vol >= 2) { B.vol = B.stp = 0; B.wad = B.wmax = B.P * 1.75; go(B, 'chew'); if (!B.told) { B.told = 1; tip('ОН ЖУЁТ БУМАГУ', 'Стреляй в комок: зажуёт и откроется'); } } else if (ph > 0 && B.vol === 1 && !B.stp) { B.stp = 1; go(B, 'stamp'); } else { B.vol++; go(B, 'print'); } } }
        else if (B.mode === 'print') { if (t === 24) this.volley(B); if (t > (ph > 1 ? 96 : 118)) go(B, 'idle'); }
        else if (B.mode === 'stamp') { if (t === 1 || ph > 1 && t === 38) haz('spot', clamp(S.x, -76, 76), 10, { w: 33, warn: 58, act: 22, frac: .15, what: 'stamp' }); if (t > (ph > 1 ? 110 : 80)) go(B, 'idle'); }
        else if (B.mode === 'chew') { if (t % 14 === 0) snd('tape', 60); if (B.wad <= 0) { go(B, 'jam'); say2('ЗАЖЕВАЛО!', 80, '#a8ff7a', 92); Sound.sfx.crash2(); quake(8); } else if (t > 210) { crowd(B.x, S.D + B.d - 26, Math.round(B.P * (1 + ph * .15)), { act: true, sp: .7, chase: .9 }); snd('door', 4); talk1('Напечатал себе охрану!', 90); go(B, 'idle'); } }
        else if (B.mode === 'jam') { if (t % 10 === 0) { const s = sOf(B.d); part('puff', X(B.x + (vr() - .5) * 50, s), Y(s) - 210 * s, (vr() - .5) * 2, -2, 0, 26, 1.3); } if (t % 22 === 0) snd('clank', 6); if (t > 250) go(B, 'idle'); }
      },
      draw(B, x, y, s, z) { const m = B.mode, p = B.st === 'dead' ? 'dead' : m === 'jam' ? B.hurtT > 5 ? 'hurt' : 'jam' : m === 'print' ? 'print' : m === 'chew' ? S.t >> 3 & 1 ? 'chew0' : 'chew1' : m === 'stamp' ? 'idle1' : S.t % 120 < 60 ? 'idle0' : 'idle1', j = m === 'jam' || m === 'print' && B.mt < 26 ? (S.t & 2 ? 2 : -2) : m === 'chew' ? Math.sin(S.t * .5) * 2 : 0; im(p, x + j, y, z, B); if (m === 'chew' && B.wad > 0) { const k = 1 - B.mt / 210; num('' + Math.ceil(B.wad), x, y - 98 * z, 44, 'y'); barAt(x, y - 58 * z, 130, 12, k, '#ffb02a'); } } },

    // ===== 3. Змей Горыныч: у каждой головы своё число; голова «отрубилась» — это заснула, и если не уложить соседнюю, проснётся =====
    zmey: { name: 'ЗМЕЙ ГОРЫНЫЧ', line: 'Три головы! И все против меня!', d: 222, w: 100, sec: 18, angry: 'ЗМЕЙ ЗЛИТСЯ!',
      start(B) { B.h = [0, 1, 2].map(i => ({ hp: Math.round(B.max / 3), max: Math.round(B.max / 3), sl: 0, hit: 0, st: 'idle', t: 0, dy: 0 })); B.told = 0; B.who = 0; B.max = B.hp = B.h.reduce((a, h) => a + h.hp, 0); },
      hx: i => (i - 1) * 64,
      hit(b, d0, d1, B) { if (d1 < B.d - 8 || d0 > B.d + 18) return 0; for (let i = 0; i < 3; i++) { const h = B.h[i]; if (h.sl <= 0 && Math.abs(b.x - this.hx(i)) < 28) { const u = b.dmg * E.LOVE.boss[b.k] * (h.st === 'open' ? 1.35 : 1); h.hp -= u; h.hit = 5; const s = sOf(B.d); part('bit', X(b.x, s), Y(s) - 150 * s - vr() * 60 * s, (vr() - .5) * 6, -2, .3, 14, 4, '#fff4a0'); snd('tick', 5); B.hit = 0; if (h.hp <= 0) this.sleep(B, i); this.sum(B); return b.k === 7 ? 0 : 1e-6; } } return 0; },
      sum(B) { B.hp = Math.max(.01, B.h[0].hp + B.h[1].hp + B.h[2].hp); },
      sleep(B, i) { const h = B.h[i]; h.hp = 0; h.st = 'sleep'; h.t = 0; for (const q of B.h) if (q.sl > 0) q.sl = 60 * 13; h.sl = 60 * 13; for (const q of HZ) if (q.on && q.opt === i + 1 && q.k === 'strip') q.on = 0; const s = sOf(B.d); quake(9); Sound.sfx.stomp(); Sound.sfx.cheer(.7); for (let k = 0; k < 10; k++) part('star', X(this.hx(i), s), Y(s) - 170 * s, (vr() - .5) * 9, -3 - vr() * 5, .25, 36); E.pts(60); if (B.h.every(q => q.sl > 0)) { B.hp = 0; down(B); return; } say2('ОТРУБИЛАСЬ!', 80, '#a8ff7a', 92); if (!B.told) { B.told = 1; tip('ГОЛОВА ЗАСНУЛА', 'Уложи соседнюю, пока эта не проснулась!'); } },
      step(B) {
        const n = B.h.reduce((a, q) => a + (q.sl > 0), 0); for (let i = 0; i < 3; i++) { const h = B.h[i]; h.t++; if (h.hit) h.hit--; if (h.sl > 0 && --h.sl <= 0) { h.max = Math.max(4, Math.round(h.max * .7)); h.hp = Math.round(h.max * .75); h.st = 'idle'; h.t = 0; say2('ГОЛОВА ПРОСНУЛАСЬ!', 80, '#ff8a80', 92); Sound.sfx.boo(); this.sum(B); } }
        const per = [138, 120, 104][n] - lvN() * 3; if (B.mt > per) { B.mt = 0; let i = B.who; for (let k = 0; k < 3; k++) { i = (i + 1) % 3; if (B.h[i].sl <= 0) break; } B.who = i; const h = B.h[i]; if (h.sl > 0) return; h.st = 'wind'; h.t = 0; if (i === 0) { haz('strip', clamp(S.x, -76, 76), 0, { w: 25, warn: 58, act: 44, frac: .042, what: 'fire', opt: 1, x0: this.hx(0) }); if (n === 2) haz('strip', clamp(-S.x, -76, 76), 0, { w: 22, warn: 84, act: 40, frac: .042, what: 'fire', opt: 1, x0: this.hx(0) }); } }
        for (let i = 0; i < 3; i++) { const h = B.h[i]; if (h.st === 'wind' && h.t >= (i ? 40 : 56)) { h.st = 'open'; h.t = 0; if (i === 1) for (let k = 0; k <= (n > 1 ? 1 : 0); k++) haz('ball', this.hx(1) + (k ? S.x > 0 ? -60 : 60 : 0), B.d - 14, { w: 25, vd: 1.55, vx: .7, hp: Math.max(4, B.P * .72), max: B.P * .72, frac: .12, what: 'smoke' }); if (i === 2) { crowd(this.hx(2) * .8, S.D + B.d - 20, Math.round(B.P * (.42 + n * .08)), { act: true, sp: .7, chase: .9 }); snd('boo', 20); } } if (h.st === 'open' && h.t > 50) { h.st = 'idle'; h.t = 0; } }
      },
      draw(B, x, y, s, z) {
        const dead = B.st === 'dead'; im(S.t >> 4 & 1 ? 'body0' : 'body1', x, y, z, B); for (let i = 0; i < 3; i++) { const h = B.h[i], sl = h.sl > 0 || dead, hx = X(this.hx(i) * (sl ? .8 : 1), s) + Math.sin(S.t * .05 + i * 2) * 5, want = sl ? 60 : 218 - Math.abs(i - 1) * 18 + Math.sin(S.t * .08 + i * 1.7) * 7 - (h.st === 'open' ? 22 : 0) + (h.st === 'wind' ? 10 : 0); h.dy = near(h.dy || want, want, 6); const hy = y - h.dy * z * .92, bx = x + (i - 1) * 34 * z, by = y - 150 * z; for (let k = 0; k < 7; k++) { const q = k / 6, r = (46 - q * 10) * z, qx = lerp(bx, hx, q), qy = lerp(by, hy + 14 * z, q) - Math.sin(q * Math.PI) * (sl ? 34 : -8) * z; c.drawImage(A.bead, Math.round(qx - r / 2), Math.round(qy - r / 2), Math.round(r), Math.round(r)); }
          const p = sl ? 'sleep' : h.hit > 3 && h.hp < h.max * .5 ? 'hurt' : h.st, k = A[p + i] || A['idle' + i], w = 150 * z * .92, j = h.hit ? (h.hit & 1 ? 2 : -2) : 0; c.drawImage(k, Math.round(hx - w / 2 + j), Math.round(hy - w * .55), Math.round(w), Math.round(w)); if (dead) continue; if (sl) { num('' + Math.ceil(h.sl / 60), hx, hy + w * .56, 40, h.sl < 240 ? 'r' : 'g'); if (S.t % 34 === i * 9) part('z', hx + 30, hy - 40, .6, -1.2, 0, 40); } else pill('' + Math.ceil(h.hp), hx, hy + w * .56, 30, h.st === 'open' ? '#e8803a' : '#c0203e', 'w'); } } },

    // ===== 4. Чайка: налетает, хватает людей и уносит. Отстрелишь — вернутся с процентами =====
    gull: { name: 'ЧАЙКА В ШЛЯПЕ', line: 'Чайка уже в Барселоне!', who: 'ilia', d: 218, w: 34, sec: 25, angry: 'ЧАЙКА ЗЛИТСЯ!',
      start(B) { B.z = 30; B.carry = 0; B.ch = 0; B.cm = 1; B.sit = 0; B.told = 0; B.px = 0; B.dbl = 0; },
      hit(b, d0, d1, B) { const w = B.mode === 'sit' || B.mode === 'stuck' ? 34 : 30; if (d1 < B.d - 10 || d0 > B.d + 22 || Math.abs(b.x - B.x) > w) return 0; if (B.carry > 0) { B.ch -= b.dmg * E.LOVE.boss[b.k]; if (B.ch <= 0) this.drop(B); } return B.mode === 'stuck' ? 2 : B.mode === 'sit' ? 1.6 : B.mode === 'dive' ? .5 : 1; },
      drop(B) { const k = Math.ceil(B.carry * 1.5), s = sOf(B.d); B.carry = 0; S.n += k; syncCrew(); float('+' + k, X(S.x, 1), 300, 60, 'g', 60); say2('ВЕРНУЛИСЬ С ПРОЦЕНТАМИ!', 90, '#a8ff7a', 92); Sound.sfx.key(); Sound.sfx.cheer(.8); for (let i = 0; i < 12; i++) part('star', X(B.x, s), Y(s) - 80, (vr() - .5) * 10, -2 - vr() * 5, .25, 40); E.pts(80); if (B.mode === 'carry') go(B, 'idle'); },
      step(B) {
        const t = B.mt, ph = B.ph; if (B.mode === 'idle' || B.mode === 'carry') { B.d = near(B.d, B.D, 5); B.z = near(B.z, 26 + Math.sin(B.t * .07) * 9, 5); const tx = Math.sin(B.t * (.02 + ph * .004)) * (B.mode === 'carry' ? 58 : 66); B.x += clamp(tx - B.x, -2.6, 2.6); }
        if (B.mode === 'idle' && t > 74 - ph * 14) { B.cyc++; B.dbl = 0; const r = B.cyc % 5; if (r === 4) go(B, 'sit'); else if (ph > 0 && r === 2) go(B, 'bomb'); else if (ph > 1 && r === 0) go(B, 'flock'); else go(B, 'aim'); }
        else if (B.mode === 'aim') { const w = B.dbl ? 48 : 60; if (t === 1) { B.px = clamp(S.x, -78, 78); haz('strip', B.px, 0, { w: 24, warn: w + 14, act: 3, frac: 0, what: 'dive' }); snd('sloth', 8); } B.x += clamp(B.px - B.x, -4, 4); B.z = near(B.z, 46, 3); if (t >= w) { go(B, 'dive'); snd('dash', 4); } }
        else if (B.mode === 'dive') { B.x = near(B.x, B.px, 6); B.d -= 15; B.z = Math.max(0, B.z - 7); if (B.d < 14) { const k = hurt(B.px, 25, .17); if (k > 0) { B.carry = k; B.ch = B.cm = B.P * 2.1; go(B, 'carry'); B.d = 30; B.z = 30; E.minus(k); say2('УНОСИТ ЛЮДЕЙ!', 80, '#ff8a80', 92); if (!B.told) { B.told = 1; tip('ЧАЙКА УНОСИТ ЛЮДЕЙ', 'Попади по ней: вернутся с процентами'); } } else { B.d = 52; B.z = 0; go(B, 'stuck'); quake(8); snd('slam', 4); E.bonus(40, 'МИМО!'); } } }
        else if (B.mode === 'stuck') { if (t > 78) { if (ph > 1 && !B.dbl) { B.dbl = 1; B.d = B.D; go(B, 'aim'); } else go(B, 'idle'); } }
        else if (B.mode === 'carry') { if (t > 340) { B.carry = 0; talk1('Унесла! На бутерброды!', 110); Sound.sfx.boo(); go(B, 'idle'); } }
        else if (B.mode === 'sit') { B.z = near(B.z, 0, 4); B.x += clamp((B.cyc & 1 ? 46 : -46) - B.x, -2, 2); if (t % 30 === 0) snd('tick', 2); if (t > 150) go(B, 'idle'); }
        else if (B.mode === 'bomb') { B.x += clamp(S.x - B.x, -1.6, 1.6); if (t % (ph > 1 ? 26 : 34) === 4 && t < 110) haz('spot', clamp(S.x + (t > 40 ? ri(-50, 50) : 0), -80, 80), 12, { w: 26, warn: 56, act: 16, frac: .1, what: 'ice' }); if (t > 130) go(B, 'idle'); }
        else if (B.mode === 'flock') { if (t === 24) { snd('boing', 3); crowd(0, S.D + B.d + 6, Math.round(B.P * .85), { act: true, sp: .75, chase: .5, wide: 2.1, k: 10 }); } if (t > 60) go(B, 'idle'); }
      },
      draw(B, x, y, s, z) {
        const m = B.mode, f = S.t >> 2 & 3, p = B.st === 'dead' ? 'dead' : m === 'stuck' ? 'hurt' : m === 'sit' ? B.mt >> 4 & 1 ? 'sit1' : 'sit0' : m === 'dive' ? 'dive' : m === 'aim' || m === 'flock' ? 'yell' : B.hurtT > 6 ? 'hurt' : ['up', 'mid', 'down', 'mid'][f], q = Math.min(z, 1.25), yy = y - B.z * s * 1.6; im(p, x, yy, q, B, m === 'stuck' ? Math.PI : 0);
        if (B.carry > 0) { const X0 = x, Y0 = yy + 4 * q, X1 = clamp(x + (x > 640 ? -130 : 130), 70, 890); for (let i = 0; i < 3; i++) E.fig(E.ID.t0 + i, X0 + (i - 1) * 24, Y0 + 16 + Math.sin(S.t * .3 + i) * 4, .95); num('' + B.carry, X1, Y0 - 26, 50, 'y'); barAt(X1, Y0 + 8, 100, 11, B.ch / B.cm, '#ff5a7a'); } } },

    // ===== 5. Лифт, который не работает: на каждом этаже выходит другое, этажи кончаются =====
    lift: { name: 'ЛИФТ', line: 'Написано: не работает. А сам дерётся!', d: 228, w: 52, sec: 24, angry: 'ЛИФТ ТОРОПИТСЯ!',
      OPT: ['birds', 'paper', 'guard', 'fire', 'ice', 'our'],
      start(B) { B.op = 0; B.opt = -1; B.a = 2; B.b = 1; B.told = 0; B.gid = 0; B.sh = 0; B.say = 0; B.k = 0; },
      hit(b, d0, d1, B) { if (!inB(b, d0, d1, B, 52)) return 0; return B.op > .4 ? B.ph > 1 ? 1.15 : 1.5 : .2; },
      emit(B, o) {
        const k = this.OPT[o], r = B.P; B.k = o; if (k === 'birds') crowd(0, S.D + B.d - 26, Math.round(r * .95), { act: true, sp: .8, chase: .7, k: 9, wide: 2 }); else if (k === 'guard') crowd(0, S.D + B.d - 26, Math.round(r * 1.05), { act: true, sp: .66, chase: 1 });
        else if (k === 'paper') { FOES.printer.volley(B); } else if (k === 'fire') { haz('strip', clamp(S.x, -76, 76), 0, { w: 25, warn: 58, act: 44, frac: .042, what: 'fire', x0: 0 }); haz('strip', clamp(S.x > 0 ? S.x - 74 : S.x + 74, -76, 76), 0, { w: 22, warn: 96, act: 40, frac: .042, what: 'fire', x0: 0 }); }
        else if (k === 'ice') for (let i = 0; i < 3; i++) haz('spot', clamp(S.x + (i - 1) * 52, -80, 80), 12, { w: 25, warn: 56 + i * 24, act: 16, frac: .11, what: i & 1 ? 'stamp' : 'ice' });
        else { const v = Math.round(3 + 1.5 * Math.pow(Math.max(1, S.refN), .6)); B.gid++; haz('sheet', 0, B.d - 6, { x0: S.x > 0 ? -50 : 50, w: 27, v, cap: Math.round(v * 1.5 + 2), hard: r * 1.7 / v, vd: 1.9, g: B.gid }); } snd('door', 6);
      },
      doors(B) { haz('wall', pick(LX) * .95, B.d - 6, { w: 42, warn: 46, vd: 2.6, frac: .2, what: 'jaw' }); say2('ДВЕРИ ЗАКРЫВАЮТСЯ!', 70, '#ff8a80', 92); snd('rumble', 60); },
      step(B) {
        const t = B.mt, ph = B.ph; if (ph === 2 && !B.last) { B.last = 1; clearHaz(); go(B, 'free'); say2('ЛИФТ РАБОТАЕТ!', 110, '#ff8a80', 92); quake(16); Sound.sfx.crash2(); }
        const want = B.mode === 'open' || B.mode === 'free' ? 1 : 0; B.op = near(B.op, want, .05);
        if (B.mode === 'idle') { if (t === 10) { const bad = [0, 2, 1, 3, 4], i = B.cyc * 2 % 5, a = bad[i], b = B.cyc % 3 === 1 ? 5 : bad[(i + 1) % 5], sw = B.cyc & 1; for (let k = 0; k < 2; k++) haz('btn', k ? 50 : -50, 132, { w: 30, hp: Math.max(4, B.P * .8), max: B.P * .8, opt: (k ^ sw ? b : a) + 1 }); B.a = a; snd('menu', 3); if (!B.told) { B.told = 1; tip('ВЫБЕРИ ЭТАЖ', 'Стреляй по кнопке: кто выйдет, решаешь ты'); } } if (t > 10) { let got = -1, best = null; for (const h of HZ) if (h.on && h.k === 'btn') { if (h.got) got = h.opt - 1; if (!best || h.hp < best.hp) best = h; } if (got < 0 && t > 230) got = B.a; if (got >= 0) { for (const h of HZ) if (h.k === 'btn') h.on = 0; B.opt = got; B.cyc++; snd('key', 3); go(B, 'ride'); } } }
        else if (B.mode === 'ride') { if (t % 6 === 0) snd('tick', 3); if (t > 34) { go(B, 'open'); snd('charm', 3); } }
        else if (B.mode === 'open') { if (t === 26) this.emit(B, B.opt); if (t > 230) { go(B, ph > 0 ? 'jaws' : 'idle'); snd('door', 3); } }
        else if (B.mode === 'jaws') { if (t === 6) this.doors(B); if (t > 150) go(B, 'idle'); }
        else if (B.mode === 'free') { if (t % 128 === 30) { B.cyc++; const o = [3, 4, 1, -1, 2][B.cyc % 5]; if (o < 0) this.doors(B); else this.emit(B, o); } if (t % 40 === 0) quake(4); }
      },
      draw(B, x, y, s, z) {
        const dead = B.st === 'dead', free = B.mode === 'free', j = free || B.mode === 'ride' ? S.t & 2 ? 2 : -2 : 0, dy = free ? Math.sin(S.t * .06) * 8 : 0, w = 360 * z, h = 310 * z, x0 = Math.round(x - w / 2 + j), y0 = Math.round(y - h + dy + 6 * z); c.drawImage(A.frame, x0, y0, Math.round(w), Math.round(h));
        c.save(); c.beginPath(); c.rect(x0 + 48 * z, y0 + 82 * z, 264 * z, 222 * z); c.clip(); c.drawImage(A.cab, Math.round(x0 + 46 * z), Math.round(y0 + 80 * z), Math.round(268 * z), Math.round(226 * z)); if (B.mode === 'open' || free) { const i = free ? B.k : B.opt; if (i >= 0) optIcon(i, x0 + 180 * z, y0 + 210 * z, 110 * z); } const o = dead ? .55 : B.op; for (const [k, sd] of [[A.doorL, -1], [A.doorR, 1]]) c.drawImage(k, Math.round(x0 + (sd < 0 ? 44 : 178) * z + sd * o * 122 * z), Math.round(y0 + 80 * z), Math.round(138 * z), Math.round(226 * z)); c.restore();
        num('' + (dead ? 1 : Math.max(1, Math.ceil(41 * B.hp / B.max))), x0 + 180 * z, y0 + 41 * z, 34 * z * 1.1, B.ph > 1 ? 'r' : 'y'); const lx = clamp((X(S.x, 1) - x) * .02, -9, 9) * z; for (const sd of [-1, 1]) { const ex = x0 + (180 + sd * 122) * z, ey = y0 + 42 * z; if (dead) { c.fillStyle = INK; c.fillRect(Math.round(ex - 16 * z), Math.round(ey - 2), Math.round(32 * z), 5); } else { c.fillStyle = B.ph > 1 ? '#e8304a' : INK; c.beginPath(); c.arc(ex + lx, ey + 4 * z, 9 * z, 0, 7); c.fill(); c.fillStyle = '#5a4a80'; c.save(); c.translate(ex, ey - 17 * z); c.rotate(sd * -.32); c.fillRect(-24 * z, -9 * z, 48 * z, 13 * z); c.restore(); } }
        if (B.op < .15 && !dead) { const q = y0 + 176 * z, bw = 210 * z; c.save(); c.translate(x0 + 180 * z, q); c.rotate(-.05); c.fillStyle = INK; c.fillRect(-bw / 2 - 2, -20 * z - 2, bw + 4, 44 * z + 4); c.fillStyle = '#fff4dc'; c.fillRect(-bw / 2, -20 * z, bw, 44 * z); word('НЕ РАБОТАЕТ', 0, 2 * z, bw * .9, 2.8, '#ff5a6a'); c.restore(); } } },

    // ===== СЕРЕДИНА: переход, кулер, матрёшка, краб, портрет =====
    cross: { name: 'ПЕРЕХОД', line: 'Красный? У меня вообще колено красное!', d: 200, w: 0, start(B) { B.st = 'fight'; B.d = 200; B.n = 0; B.top = 0; const N = 5; for (let i = 0; i < N; i++) for (let k = 0; k < (i > 2 ? 2 : 1); k++) { const q = crowd(0, S.D + 470 + i * 270, Math.max(3, Math.round(B.P * (i > 2 ? .62 : .95))), { gate: 1, sw: 66, sv: .024 + i * .003, sp0: i * 1.9 + k * Math.PI }); if (q) B.top = Math.max(B.top, q.y); } B.y = S.D + 420; B.top = Math.max(B.top, S.D + 1200); },
      step(B) { if (S.D > B.top + 40) { E.pts(S.lostAt < B.y ? 150 : 40); if (S.lostAt < B.y) say2('БЕЗ ЕДИНОЙ ПОТЕРИ!', 90, '#a8ff7a'); B.fin = 1; } }, hit: () => 0, draw(B) { const d = B.y - S.D; if (d < -60 || d > 900) return; const s = sOf(d), h = 260 * s * 1.1, w = 90 * s * 1.1; for (const sd of [-1, 1]) c.drawImage(A.light, Math.round(X(sd * 112, s) - w / 2), Math.round(Y(s) - h), Math.round(w), Math.round(h)); } },
    cooler: { name: 'КУЛЕР', line: 'Попить не дадут! Сам дерётся!', d: 205, w: 34, sec: 8,
      hit(b, d0, d1, B) { return inB(b, d0, d1, B, 34) ? B.mode === 'low' ? 1.8 : 1 : 0; },
      step(B) { const t = B.mt; if (B.mode === 'idle') { if (t === 1) B.x1 = LX[near1(S.x)]; B.x += clamp((B.x1 || 0) - B.x, -3, 3); B.z = Math.abs(Math.sin(t * .2)) * (Math.abs((B.x1 || 0) - B.x) > 1 ? 26 : 0); if (t > 50) { B.z = 0; B.cyc++; go(B, B.cyc & 1 ? 'jet' : 'bub'); } }
        else if (B.mode === 'jet') { if (t === 1) haz('strip', clamp(S.x, -76, 76), 0, { w: 24, warn: 54, act: 40, frac: .04, what: 'jet', x0: B.x }); if (t > 96) go(B, 'low'); }
        else if (B.mode === 'bub') { if (t === 20 || t === 52) haz('ball', B.x + (t < 40 ? -34 : 34), B.d - 12, { w: 25, vd: 1.6, vx: .8, hp: Math.max(4, B.P * .55), max: B.P * .55, frac: .12, what: 'bubble' }); if (t > 100) go(B, 'idle'); }
        else if (B.mode === 'low') { if (t === 1) say2('ВОДА КОНЧИЛАСЬ!', 70, '#a8ff7a', 92); if (t > 110) go(B, 'idle'); } },
      draw(B, x, y, s, z) { const m = B.mode, p = B.st === 'dead' ? 'dead' : B.hurtT > 6 ? 'hurt' : m === 'low' ? 'low' : m === 'jet' && B.mt < 54 || m === 'bub' ? 'wind' : 'idle'; im(p, x + (m === 'jet' && B.mt < 54 ? S.t & 2 ? 2 : -2 : 0), y - B.z * s, z, B); } },
    matr: { name: 'МАТРЁШКА', line: 'Делится пополам! Как мой обед!', d: 205, w: 36, sec: 8.5,
      start(B) { B.sz = 0; B.all = B.max; B.hp = B.max = Math.max(4, Math.round(B.all * .5)); B.left = B.all; B.px = 0; B.top = 0; },
      hit(b, d0, d1, B) { if (B.mode === 'split') return 0; const w = 38 - B.sz * 5; return d1 >= B.d - 6 && d0 <= B.d + 22 && Math.abs(b.x - B.x) < w ? 1 : 0; },
      fall(B) { if (B.sz >= 3) return true; B.sz++; B.hp = B.max = Math.max(3, Math.round(B.max * .5)); B.step = 0; for (const h of HZ) h.on = 0; go(B, 'split'); B.top = 1; quake(9); Sound.sfx.door(); snd('pop', 2); say2('ПОПОЛАМ!', 60, '#ffe25a', 92); return false; },
      step(B) { const t = B.mt, q = B.sz; if (B.mode === 'split') { B.d = near(B.d, B.D, 8); if (t > 40) go(B, 'idle'); return; } if (B.mode === 'idle') { B.d = near(B.d, B.D, 7); B.x += clamp(Math.sin(B.t * (.03 + q * .012)) * 60 - B.x, -2.4 - q, 2.4 + q); if (t > 62 - q * 8) go(B, 'wind'); }
        else if (B.mode === 'wind') { if (t === 1) { B.px = clamp(S.x, -78, 78); haz('strip', B.px, 0, { w: 27 - q * 3, warn: 60, act: 3, frac: 0, what: 'dive' }); } B.x += clamp(B.px - B.x, -4, 4); if (t > 50) { go(B, 'dash'); snd('dash', 4); } }
        else if (B.mode === 'dash') { B.d -= 13; if (B.d < 10) { const k = hurt(B.px, 27 - q * 3, .15 - q * .02); if (k) E.minus(k); quake(6); go(B, 'back'); } } else if (B.mode === 'back') { B.d = near(B.d, B.D, 5); if (B.d >= B.D) go(B, 'idle'); } },
      draw(B, x, y, s, z) { const k = [1, .82, .66, .5][B.sz], m = B.mode; if (m === 'split') { const q = B.mt / 40, w = 200 * z * [1, 1, .82, .66][B.sz], h = w * 1.3; c.globalAlpha = 1 - q; c.drawImage(A.bot, Math.round(x - w / 2 - q * 90), Math.round(y - h), Math.round(w), Math.round(h)); c.drawImage(A.top, Math.round(x - w / 2 + q * 120), Math.round(y - h - q * 160), Math.round(w), Math.round(h)); c.globalAlpha = 1; } im(B.st === 'dead' ? 'dead' : m === 'split' || m === 'wind' ? 'wind' : B.hurtT > 6 ? 'hurt' : 'idle', x, y - (m === 'idle' ? Math.abs(Math.sin(S.t * .16)) * 8 : 0), z * k, B, m === 'dash' ? Math.sin(B.mt * .8) * .3 : Math.sin(S.t * .1) * .06); } },
    crab: { name: 'КРАБ-ВЫШИБАЛА', line: 'Он при бабочке! Значит, тут прилично!', d: 205, w: 52, sec: 8,
      start(B) { B.g = 0; B.side = 1; B.told = 0; },
      hit(b, d0, d1, B) { if (!inB(b, d0, d1, B, 50)) return 0; if (B.mode === 'guard') return .12; if (B.mode === 'idle') B.g += b.dmg * E.LOVE.boss[b.k]; return B.mode === 'tired' ? 1.8 : 1; },
      step(B) { const t = B.mt; if (B.mode === 'idle') { B.x += clamp(Math.sin(B.t * .035) * 48 - B.x, -2.2, 2.2); if (B.g > B.P * 1.5) { B.g = 0; go(B, 'guard'); snd('clank', 3); if (!B.told) { B.told = 1; tip('ЗАКРЫЛСЯ КЛЕШНЯМИ', 'Не трать пули: жди, когда замахнётся'); } } else if (t > 130) go(B, 'open'); }
        else if (B.mode === 'guard') { if (t > 100) go(B, 'open'); }
        else if (B.mode === 'open') { if (t === 1) { B.side = S.x > 0 ? 1 : -1; haz('strip', B.side * 50, 0, { w: 50, warn: 62, act: 12, frac: .16, what: 'snip', x0: B.side }); } if (t >= 60) { go(B, 'snip'); } } else if (B.mode === 'snip') { if (t > 22) go(B, 'tired'); } else if (B.mode === 'tired') { if (t > 80) { B.g = 0; go(B, 'idle'); } } },
      draw(B, x, y, s, z) { const m = B.mode; im(B.st === 'dead' ? 'dead' : m === 'guard' ? 'guard' : m === 'open' ? 'open' : m === 'snip' ? B.side < 0 ? 'snipL' : 'snipR' : S.t >> 3 & 1 ? 'idle0' : 'idle1', x + (m === 'open' ? S.t & 2 ? 2 : -2 : 0), y + (m === 'tired' ? 6 : 0), z, B); if (m === 'tired' && S.t % 9 === 0) part('drop', x + (vr() - .5) * 90, y - 150 * s, (vr() - .5) * 3, -2, .3, 20, 5, '#9adcff'); } },
    portrait: { name: 'ПОРТРЕТ ДИРЕКТОРА', line: 'Он на меня смотрит! Все сделайте вид, что работаем!', d: 215, w: 40, sec: 8.5,
      start(B) { B.lx = 0; B.told = 0; },
      hit(b, d0, d1, B) { return inB(b, d0, d1, B, 42) ? B.mode === 'rub' ? 1.8 : 1 : 0; },
      step(B) { const t = B.mt; B.x = Math.sin(B.t * .018) * 34; if (B.mode === 'idle') { B.lx = near(B.lx, S.x, 1.6); if (t > 54) { B.cyc++; go(B, B.cyc % 3 === 0 ? 'call' : 'look'); } }
        else if (B.mode === 'look') { if (t === 1) { haz('strip', clamp(S.x, -80, 80), 0, { w: 24, warn: 56, act: 150, v: .85, frac: .02, what: 'beam', opt: 9 }); if (!B.told) { B.told = 1; tip('ОН СМОТРИТ', 'Беги от света: под взглядом люди расходятся'); } } for (const h of HZ) if (h.on && h.what === 'beam') B.lx = h.x; if (t > 210) go(B, 'rub'); }
        else if (B.mode === 'rub') { if (t === 1) say2('ГЛАЗА УСТАЛИ!', 70, '#a8ff7a', 92); if (t > 90) go(B, 'idle'); }
        else if (B.mode === 'call') { if (t === 20) { crowd(B.x, S.D + B.d - 26, Math.round(B.P * .7), { act: true, sp: .7, chase: .9 }); snd('door', 4); } if (t > 70) go(B, 'idle'); } },
      draw(B, x, y, s, z) { const m = B.mode, p = B.st === 'dead' ? 'dead' : m === 'rub' || B.hurtT > 6 ? 'hurt' : m === 'look' ? 'mad' : 'ok', a = Math.sin(S.t * .05) * .05 + (B.st === 'dead' ? .3 : 0), yy = y - (B.st === 'dead' ? 0 : 16 + Math.sin(S.t * .06) * 6) * s; im(p, x, yy, z * .95, B, a); if (p === 'ok' || p === 'mad') { c.save(); c.translate(x, yy); c.rotate(a); const q = z * .95, dx = clamp((B.lx - B.x) * .12, -8, 8); for (const sd of [-1, 1]) { c.fillStyle = m === 'look' ? '#e8304a' : INK; c.beginPath(); c.arc((sd * 26 + dx) * q, (126 - 284 + 3) * q, 7 * q, 0, 7); c.fill(); } c.restore(); } } },
  };
  // ===== Рисование =====
  // Поза стоит на точке (x, y), z — физических пикселей на пиксель картинки
  function im(p, x, y, z, B, rot = 0) { const k = A[p], w = Math.round(k.width * z), h = Math.round(k.height * z), j = B.hit ? (B.hit & 1 ? 2 : -2) : 0; c.save(); c.translate(Math.round(x + j), Math.round(y)); if (rot === Math.PI) { c.translate(0, -h * .9); c.scale(1, -1); } else if (rot) c.rotate(rot); if (B.st === 'fight') { const b = 1 + Math.sin(S.t * .12) * .012; c.scale(2 - b, b); } c.drawImage(k, -(w >> 1), -h + Math.round(7 * z), w, h); if (B.hit > 2) { c.globalAlpha = .28; c.globalCompositeOperation = 'lighter'; c.drawImage(k, -(w >> 1), -h + Math.round(7 * z), w, h); } c.restore(); }
  function barAt(x, y, w, h, k, col) { x = Math.round(x - w / 2); y = Math.round(y); c.fillStyle = INK; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = '#4a3a5a'; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, Math.round(w * clamp(k, 0, 1)), h); }
  const optIcon = (i, x, y, z) => { c.imageSmoothingEnabled = true; const o = FOES.lift.OPT[i], d = (k, q = 1) => { const m = Math.max(k.width, k.height), w = k.width / m * z * q, h = k.height / m * z * q; c.drawImage(k, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h)); }; if (o === 'birds' || o === 'guard') E.fig(E.ID['f' + (o === 'birds' ? 9 : 6) + (S.t >> 3 & 3)], x, y + z * .36, Math.min(1.2, z / 46)); else if (o === 'our') d(E.ICON.man, .9); else d(o === 'paper' ? E.PIC.page : o === 'fire' ? E.PIC.boom : RunBig.bit('ice'), .9); };
  // Полосы и тени: лежат на дороге под всеми
  function strip(x, w, d0, d1, col) { const a = sOf(d0), b = sOf(d1); c.fillStyle = col; c.beginPath(); c.moveTo(X(x - w, a), Y(a)); c.lineTo(X(x + w, a), Y(a)); c.lineTo(X(x + w, b), Y(b)); c.lineTo(X(x - w, b), Y(b)); c.fill(); }
  function ground() {
    const far = S.B ? S.B.D : 215; for (const h of HZ) if (h.on) {
      const a = h.t - h.warn, k = clamp(h.t / Math.max(1, h.warn), 0, 1), on = h.t % 12 < 8 || a > -14;
      if (h.k === 'strip') { if (a < 0) { strip(h.x, h.w, far, -34, `rgba(255,${h.what === 'beam' ? 190 : 40},60,${on ? .26 + k * .26 : .16})`); strip(h.x - h.w, 1.6, far, -34, '#ffe25a'); strip(h.x + h.w, 1.6, far, -34, '#ffe25a'); const q = (h.t * 7) % 60; for (let i = 0; i < 4; i++) { const d = far - 20 - i * 60 - q; if (d > -20) chevron(h.x, d, h.w * .5); } }
        else if (h.what === 'beam') { strip(h.x, h.w, far, -34, 'rgba(255,240,140,.5)'); strip(h.x, h.w * .55, far, -34, 'rgba(255,255,230,.4)'); } else if (h.what === 'fire') { strip(h.x, h.w, far, -34, 'rgba(120,20,10,.5)'); } else if (h.what === 'jet') strip(h.x, h.w, far, -34, 'rgba(90,200,255,.6)'); else if (h.what === 'edge') strip(h.x, h.w, far, -34, `rgba(255,40,60,${.4 + (S.t & 8 ? .15 : 0)})`); else if (h.what === 'snip') strip(h.x, h.w, far, -34, 'rgba(255,255,255,.45)'); }
      else if (h.k === 'spot' && a < 0) { const s = sOf(h.d), rx = h.w * E.PX * s, x = X(h.x, s), y = Y(s); c.fillStyle = `rgba(255,40,60,${on ? .5 : .3})`; ell(x, y, rx, rx * .36); c.fillStyle = 'rgba(30,8,30,.55)'; ell(x, y, rx * k, rx * .36 * k); c.strokeStyle = '#ffe25a'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, rx, rx * .36, 0, 0, 7); c.stroke(); }
      else if (h.k === 'ball') { const s = sOf(h.d); c.fillStyle = 'rgba(20,10,40,.35)'; ell(X(h.x, s), Y(s), h.w * E.PX * s * .9, 12 * s); }
      else if (h.k === 'wall' && h.d > -40) strip(h.x, h.w, Math.max(-30, h.d), -34, `rgba(120,255,140,${on ? .4 : .24})`);
    }
  }
  function chevron(x, d, w) { const a = sOf(d), b = sOf(Math.max(-60, d - 16)), e = sOf(Math.max(-60, d - 8)); c.fillStyle = 'rgba(255,226,90,.8)'; c.beginPath(); c.moveTo(X(x - w, a), Y(a)); c.lineTo(X(x, e), Y(e)); c.lineTo(X(x + w, a), Y(a)); c.lineTo(X(x, b), Y(b)); c.fill(); }
  // Стоячие опасности раскладываются по глубине вместе с людьми: items() отдаёт их строки
  function items(put, base) { nIt = 0; for (let i = 0; i < NH; i++) { const h = HZ[i]; if (h.on && h.k !== 'strip' && h.d > -62) put(base + i, Y(sOf(h.d))); } }
  function drawItem(i) {
    const h = HZ[i], s = sOf(h.d), x = X(h.x, s), y = Y(s), a = h.t - h.warn; c.imageSmoothingEnabled = true;
    if (h.k === 'ball') { const w = Math.round(120 * s * (1 + Math.sin(h.ph) * .05)), yy = y - w * .5 - Math.abs(Math.sin(h.ph * .9)) * 16 * s; c.save(); c.translate(Math.round(x + (h.hit ? (h.hit & 1 ? 3 : -3) : 0)), Math.round(yy)); if (h.what === 'smoke') c.rotate(Math.sin(h.ph) * .14); c.drawImage(RunBig.bit(h.what), -w >> 1, -w >> 1, w, w); c.restore(); num('' + Math.ceil(h.hp), x, yy - w * .1, Math.max(16, 44 * s), 'w'); }
    else if (h.k === 'spot') { if (h.what === 'peck') return; const im1 = RunBig.bit(h.what), w = Math.round((h.what === 'stamp' ? 190 : 96) * s), hh = w * im1.height / im1.width, fall = a < 0 ? Math.pow(-a / 14, 2) * 150 + (a < -14 ? 900 : 0) : 0; if (fall > 700) return; c.globalAlpha = a > 10 ? Math.max(0, 1 - (a - 10) / 12) : 1; c.drawImage(im1, Math.round(x - w / 2), Math.round(y - hh - fall + 6), w, Math.round(hh)); c.globalAlpha = 1; }
    else if (h.k === 'sheet') { const w = Math.round(150 * s), hh = Math.round(128 * s), pop = 1 + h.pop * .03, v = Math.trunc(h.v), bad = v < 0, y0 = Math.round(y - hh - (h.t < 26 ? (26 - h.t) * 2 : 0) - Math.abs(Math.sin(h.t * .08 + h.x0)) * 10 * s), x0 = Math.round(x - w / 2); if (h.opt) c.globalAlpha = .45; c.fillStyle = 'rgba(20,10,40,.3)'; ell(x, y, w * .42, 9 * s); c.fillStyle = INK; c.fillRect(x0 - 3, y0 - 3, w + 6, hh + 6); c.fillStyle = bad ? '#ffd8d8' : '#e4f0ff'; c.fillRect(x0, y0, w, hh); c.fillStyle = bad ? '#ff4a5e' : '#3a8cff'; c.fillRect(x0, y0, w, Math.round(16 * s)); c.fillStyle = bad ? '#f0a8a8' : '#b4ccf0'; for (let k = 0; k < 2; k++) c.fillRect(x0 + Math.round(14 * s), y0 + Math.round((102 + k * 11) * s), Math.round((122 - k * 40) * s), Math.max(1, Math.round(4 * s))); const str = (v > 0 ? '+' : '') + v; num(str, x, y0 + hh * .47, Math.min(76 * s, w * .92 / str.length * 1.05) * pop, bad ? 'p' : v ? 'w' : 'y'); c.globalAlpha = 1; }
    else if (h.k === 'btn') { const z = s * 1.25, w = Math.round(130 * z), hh = Math.round(170 * z), x0 = Math.round(x - w / 2 + (h.hit ? (h.hit & 1 ? 2 : -2) : 0)), y0 = Math.round(y - hh); c.drawImage(RunBig.bit('call'), x0, y0, w, hh); optIcon(h.opt - 1, x0 + 65 * z, y0 + 48 * z, 62 * z); num('' + Math.ceil(h.hp), x, y0 - 14, 30, 'w'); barAt(x, y0 + 112 * z, Math.round(100 * z), 8, 1 - h.hp / h.max, '#5ae08a'); }
    else if (h.k === 'wall') { const hh = Math.round(230 * s * 1.3), a0 = X(-112, s), b0 = X(h.x - h.w, s), a1 = X(h.x + h.w, s), b1 = X(112, s), y0 = Math.round(y - hh), jw = RunBig.bit('jaw'), sl = h.t < h.warn ? 1 - h.t / h.warn : 0; c.globalAlpha = h.d < 0 ? clamp(1 + h.d / 50, 0, 1) : 1; if (b0 > a0) c.drawImage(jw, Math.round(a0 - sl * 300), y0, Math.round(b0 - a0), hh); if (b1 > a1) c.drawImage(jw, Math.round(a1 + sl * 300), y0, Math.round(b1 - a1), hh); c.globalAlpha = 1; if (h.d > 30) { const q = Math.round(30 * s * 1.4), yy = y0 + hh * .3 + Math.sin(S.t * .2) * 6, xx = X(h.x, s); c.fillStyle = INK; tri(xx, yy, q + 5); c.fillStyle = '#8af0a0'; tri(xx, yy, q); } }
    c.imageSmoothingEnabled = false;
  }
  const tri = (x, y, q) => { c.beginPath(); c.moveTo(x - q, y - q); c.lineTo(x + q, y - q); c.lineTo(x, y + q * .7); c.fill(); };
  function drawActor() {
    const B = S.B, F = FOES[B.id]; A = RunBig.get(B.id); if (B.d > 1500) return; const s = sOf(B.d), x = X(B.x, s), y = Y(s), z = s * 1.45; c.imageSmoothingEnabled = true; if (!B.nohp) { c.fillStyle = 'rgba(20,10,40,.35)'; const w = (B.id === 'zmey' ? 190 : B.id === 'lift' || B.id === 'crab' ? 150 : 100) * z / (1 + B.z * .012); ell(x, y, w, w * .16); }
    F.draw(B, x, y, s, z); if (B.st !== 'dead' && !B.nohp && B.id !== 'zmey' && B.hp > 0) { const k = B.hp / B.max, big = B.st === 'come' ? 30 : 44; pill('' + Math.ceil(B.hp), x + (B.jig & 1 ? 2 : -2) * (B.jig > 0), y + 24, big * (1 + B.jig * .015), k > .6 ? '#c0203e' : k > .3 ? '#d87a1a' : '#2f9a50', 'w'); } c.imageSmoothingEnabled = false;
  }
  // Поверх людей: шея голубя, огонь, вода
  function over() {
    const B = S.B; if (B && FOES[B.id].over) { c.imageSmoothingEnabled = true; FOES[B.id].over(B); c.imageSmoothingEnabled = false; } const far = B ? B.D : 215;
    for (const h of HZ) if (h.on && h.k === 'strip' && h.t >= h.warn) {
      if (h.what === 'fire') { for (let i = 0; i < 9; i++) { const q = (i * 27 + S.t * 9) % 243, d = far - 6 - q; if (d < -32) continue; const s = sOf(d), z = Math.round((90 + Math.sin(S.t * .7 + i * 2) * 14) * s); c.drawImage(E.PIC.boom, Math.round(X(h.x + Math.sin(i * 3 + S.t * .3) * 8, s) - z / 2), Math.round(Y(s) - z * .75), z, z); } }
      else if (h.what === 'jet') { for (let i = 0; i < 12; i++) { const d = far - 6 - (i * 20 + S.t * 11) % 240; if (d < -32) continue; const s = sOf(d), z = 34 * s; c.fillStyle = i & 1 ? '#e8fbff' : '#6ac8ff'; c.fillRect(Math.round(X(h.x + Math.sin(i * 5) * h.w * .7, s) - z / 2), Math.round(Y(s) - z * 1.6), Math.round(z), Math.round(z * 1.4)); } }
      else if (h.what === 'snip') { c.globalAlpha = 1 - (h.t - h.warn) / h.act; c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const s = sOf(20 + i * 60), y = Y(s) - 50 * s; c.fillRect(X(h.x - h.w, s), y, h.w * 2 * E.PX * s, 14 * s); } c.globalAlpha = 1; }
    }
  }
  return { FOES, HZ, haz, begin, step, hit, hitHaz, ground, items, drawItem, drawActor, over, damage, down, clearHaz, go, get act() { return S.B; } };
};
addTR(`ГОЛУБЬ РАЙОНА|THE LOCAL PIGEON|LA PALOMA DEL BARRIO
Это голубь?! Он больше гаража!|That's a pigeon?! It's bigger than the garage!|¿¡Eso es una paloma!? ¡Es más grande que el garaje!
ГОЛУБЬ ЗЛИТСЯ!|PIGEON IS ANGRY!|¡LA PALOMA SE ENFADA!
ХЛЕБ!|BREAD!|¡PAN!
Разбей батон: голубь отвлечётся и станет слабее|Smash the loaf: the pigeon will stop to eat|Rompe el pan: la paloma se parará a comer
Держитесь! Он машет!|Hold on! It's flapping!|¡Agarraos! ¡Está aleteando!
ПРИНТЕР-НАЧАЛЬНИК|PRINTER IN CHIEF|IMPRESORA JEFA
Он жуёт наши накладные!|It's eating our paperwork!|¡Se come nuestros albaranes!
БУМАГА КОНЧАЕТСЯ!|RUNNING OUT OF PAPER!|¡SE ACABA EL PAPEL!
ОН ЖУЁТ БУМАГУ|IT'S CHEWING PAPER|ESTÁ MASCANDO PAPEL
Стреляй в комок: зажуёт и откроется|Shoot the wad: it will jam and open up|Dispara a la bola: se atascará y se abrirá
ЗАЖЕВАЛО!|JAMMED!|¡ATASCO!
Напечатал себе охрану!|It printed itself some guards!|¡Se ha impreso guardias!
ЗМЕЙ ГОРЫНЫЧ|THREE-HEADED DRAGON|DRAGÓN DE TRES CABEZAS
Три головы! И все против меня!|Three heads! And all of them against me!|¡Tres cabezas! ¡Y todas contra mí!
ЗМЕЙ ЗЛИТСЯ!|DRAGON IS ANGRY!|¡EL DRAGÓN SE ENFADA!
ОТРУБИЛАСЬ!|OUT COLD!|¡FRITA!
ГОЛОВА ЗАСНУЛА|A HEAD FELL ASLEEP|UNA CABEZA SE DURMIÓ
Уложи соседнюю, пока эта не проснулась!|Put the next one down before this one wakes!|¡Duerme a la otra antes de que despierte!
ГОЛОВА ПРОСНУЛАСЬ!|A HEAD WOKE UP!|¡UNA CABEZA DESPERTÓ!
ЧАЙКА В ШЛЯПЕ|SEAGULL IN A HAT|GAVIOTA CON SOMBRERO
Чайка уже в Барселоне!|The seagull is in Barcelona already!|¡La gaviota ya está en Barcelona!
ЧАЙКА ЗЛИТСЯ!|SEAGULL IS ANGRY!|¡LA GAVIOTA SE ENFADA!
ВЕРНУЛИСЬ С ПРОЦЕНТАМИ!|BACK WITH INTEREST!|¡VUELVEN CON INTERESES!
УНОСИТ ЛЮДЕЙ!|IT'S TAKING PEOPLE!|¡SE LLEVA GENTE!
ЧАЙКА УНОСИТ ЛЮДЕЙ|IT'S CARRYING PEOPLE OFF|SE ESTÁ LLEVANDO GENTE
Попади по ней: вернутся с процентами|Hit it: they come back with interest|Dale: volverán con intereses
МИМО!|MISSED!|¡FALLÓ!
Унесла! На бутерброды!|Gone! For sandwiches!|¡Se los llevó! ¡Para bocadillos!
ЛИФТ|THE LIFT|EL ASCENSOR
Написано: не работает. А сам дерётся!|It says out of order. And yet it fights!|Pone que no funciona. ¡Pero pelea!
ЛИФТ ТОРОПИТСЯ!|THE LIFT IS IN A HURRY!|¡EL ASCENSOR TIENE PRISA!
НЕ РАБОТАЕТ|OUT OF ORDER|NO FUNCIONA
ДВЕРИ ЗАКРЫВАЮТСЯ!|DOORS CLOSING!|¡SE CIERRAN LAS PUERTAS!
ЛИФТ РАБОТАЕТ!|THE LIFT WORKS!|¡EL ASCENSOR FUNCIONA!
ВЫБЕРИ ЭТАЖ|PICK A FLOOR|ELIGE PLANTA
Стреляй по кнопке: кто выйдет, решаешь ты|Shoot a button: you decide who comes out|Dispara a un botón: tú decides quién sale
ПРОСКОЧИЛИ!|MADE IT!|¡PASAMOS!
ПЕРЕХОД|CROSSING|PASO DE PEATONES
Красный? У меня вообще колено красное!|Red light? My knee's red too!|¿Rojo? ¡Mi rodilla sí que está roja!
БЕЗ ЕДИНОЙ ПОТЕРИ!|NOT ONE LOST!|¡SIN PERDER A NADIE!
КУЛЕР|WATER COOLER|DISPENSADOR DE AGUA
Попить не дадут! Сам дерётся!|Can't even get a drink! It fights!|¡Ni beber te dejan! ¡Pelea él!
ВОДА КОНЧИЛАСЬ!|OUT OF WATER!|¡SIN AGUA!
МАТРЁШКА|NESTING DOLL|MATRIOSKA
Делится пополам! Как мой обед!|It splits in half! Like my lunch!|¡Se parte por la mitad! ¡Como mi almuerzo!
ПОПОЛАМ!|HALVED!|¡POR LA MITAD!
КРАБ-ВЫШИБАЛА|BOUNCER CRAB|CANGREJO PORTERO
Он при бабочке! Значит, тут прилично!|It's in a bow tie! Must be a classy place!|¡Lleva pajarita! ¡Será un sitio fino!
ЗАКРЫЛСЯ КЛЕШНЯМИ|HIDING BEHIND ITS CLAWS|SE TAPA CON LAS PINZAS
Не трать пули: жди, когда замахнётся|Hold on: wait until it swings|Espera a que levante la pinza
ПОРТРЕТ ДИРЕКТОРА|DIRECTOR'S PORTRAIT|RETRATO DEL DIRECTOR
Он на меня смотрит! Все сделайте вид, что работаем!|It's looking at me! Everyone look busy!|¡Me está mirando! ¡Haced como que trabajáis!
ОН СМОТРИТ|IT'S WATCHING|ESTÁ MIRANDO
Беги от света: под взглядом люди расходятся|Run from the light: it scares your people off|Huye de la luz: ahuyenta a tu gente
ГЛАЗА УСТАЛИ!|TIRED EYES!|¡OJOS CANSADOS!
ЗЛИТСЯ!|IT'S ANGRY!|¡SE ENFADA!`);
