// Мир: тайлы, физика тела, сущности. Рисование сущностей рядом с их логикой.
const DT = 1 / 60;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

// Чем является клетка прямо сейчас (0 пусто, SOLID, PLAT — можно стоять, SPIKE)
function cellAt(w, tx, ty) {
  if (tx < 0 || tx >= w.W) return SOLID; if (ty < 0 || ty >= w.H) return 0;
  const k = ty * w.W + tx, t = w.g[k];
  if (t <= SPIKE) return t;
  switch (t) {
    case HALLU: return w.drunk > 0 ? PLAT : 0;
    case BRIDGE: return w.bridge[w.id[k]] > 0 ? PLAT : 0;
    case CRUMB: return w.crumb[k] > 34 ? 0 : PLAT;
    case CRACK: case DOOR: case GATE: return SOLID;
    case SW_A: return w.sw ? 0 : SOLID; case SW_B: return w.sw ? SOLID : 0;
    default: return beatPhase(w) === (t === BEAT_A ? 0 : 1) ? PLAT : 0;
  }
}
const beatPhase = w => Math.floor(w.beat / 4) & 1;
const BOX_W = 12, BOX_H = 34;
const top_ = p => p.grav < 0 ? p.y : p.y - BOX_H, bot_ = p => p.grav < 0 ? p.y + BOX_H : p.y, mid = p => p.grav < 0 ? p.y + 17 : p.y - 17;

// Шаг тела героя. p: x — центр, y — ступни. Никаких побочных эффектов кроме p и p.ev — это же гоняет автотест проходимости.
// При перевёрнутой гравитации считаем в зеркальных координатах, поэтому vy всегда «вниз к ступням».
function stepBody(p, inp, w) {
  const s = p.grav < 0 ? -1 : 1, ab = w.ab, cell = (x, r) => cellAt(w, x, s > 0 ? r : -1 - r); if (s < 0) p.y = -p.y;
  p.ev = null; p.cellK = -1; const ride = p.ride, ice = w.theme === 'ice' && p.ground && !p.mover;
  let d = (inp.r ? 1 : 0) - (inp.l ? 1 : 0); if (p.flip) d = -d; if (p.lock > 0) { p.lock--; d = 0; }
  if (p.dashCd > 0) p.dashCd--;
  if (ride) { p.vx = 3.5; d = 1; } else {
    const max = 2.35, acc = p.ground ? (ice ? .13 : .34) : .24, fr = p.lock > 0 ? 0 : p.ground ? (ice ? .045 : .36) : .1;
    if (d) { if (p.vx * d < 0 && !ice) p.vx *= .8; p.vx = Math.abs(p.vx) > max && p.vx * d > 0 ? p.vx - Math.sign(p.vx) * fr : clamp(p.vx + d * acc, -max, max); p.face = d; }
    else p.vx = Math.abs(p.vx) <= fr ? 0 : p.vx - Math.sign(p.vx) * fr;
  }
  if (inp.hp && ab.dash && !p.dashCd && !ride && p.dashAir && !p.slam) { p.dash = 11; p.dashCd = 34; if (!p.ground) p.dashAir = 0; p.ev = 'dash'; }
  p.buf = inp.jp ? 7 : Math.max(0, p.buf - 1); p.coy = p.ground ? 7 : Math.max(0, p.coy - 1); p.wcoy = Math.max(0, p.wcoy - 1); if (p.ground) { p.dj = 1; p.dashAir = 1; }
  if (p.buf && !p.slam) {
    if (p.coy) { if (inp.d && p.ground && p.onPlat) { p.drop = 8; p.ground = false; } else { p.vy = ride ? -6.6 : w.drunk > 0 ? -7.5 : -7; p.jumping = true; p.ground = false; p.mover = null; p.ev = 'jump'; } p.buf = p.coy = 0; p.dash = 0; }
    else if (p.wcoy && ab.wall) { p.vy = -6.7; p.vx = -p.wdir * 2.7; p.face = -p.wdir; p.lock = 9; p.jumping = true; p.wcoy = p.buf = 0; p.dj = 1; p.dashAir = 1; p.dash = 0; p.ev = 'wjump'; }
    else if (p.dj && ab.dbl && !ride) { p.dj = 0; p.vy = -6.3; p.jumping = true; p.buf = 0; p.dash = 0; p.ev = 'djump'; }
  }
  if (inp.dp && !p.ground && ab.slam && !p.slam && !ride && !p.coy) { p.slam = 1; p.vx = 0; p.vy = -1.6; p.dash = 0; p.jumping = false; }
  if (p.jumping && !inp.j && p.vy < -3) { p.vy = -3; p.jumping = false; } if (p.vy >= 0) p.jumping = false;
  if (p.drop) p.drop--;
  if (p.dash > 0) { p.dash--; p.vx = p.face * 5.6; p.vy = 0; if (!p.dash) p.vx = p.face * 2.6; }
  else if (p.slam) { p.vx = 0; p.slam++; p.vy = p.slam < 9 ? p.vy + .2 : Math.min(9.5, Math.max(p.vy, 6) + .8); }
  else p.vy = Math.min(7, p.vy + (Math.abs(p.vy) < .9 && inp.j ? .22 : .34));
  let push = 0; for (const z of w.zones) if (z.kind === 'wind' && p.x > z.x0 && p.x < z.x1 && gust(w, z)) push += z.dir * (p.ground ? (d ? .45 : .05) : .9);
  if (p.mover) { p.x += p.mover.vx; p.y += p.mover.vy; }
  // горизонталь
  const nx = p.x + p.vx + push, dir = Math.sign(nx - p.x), y0 = Math.floor((p.y - BOX_H + 1) / T), y1 = Math.floor((p.y - 2) / T);
  p.wall = false;
  if (dir) {
    const ex = Math.floor((nx + dir * BOX_W / 2 - (dir > 0 ? .01 : 0)) / T); let hit = false; for (let y = y0; y <= y1; y++) if (cell(ex, y) === SOLID) hit = true;
    if (hit && ride && cell(ex, y1 - 1) !== SOLID && cell(ex, y1 - 2) !== SOLID) { p.y = y1 * T; hit = false; } // козёл сам берёт ступеньку в один тайл
    if (hit) { p.x = dir > 0 ? ex * T - BOX_W / 2 : (ex + 1) * T + BOX_W / 2; p.vx = 0; p.wall = true; p.dash = 0; if (!p.ground && ab.wall && d === dir && p.vy > 0 && !p.slam) { p.vy = Math.min(p.vy, 1.4); p.slide = 3; } if (!p.ground && ab.wall) { p.wcoy = 7; p.wdir = dir; } } else { p.x = nx; const fr = Math.floor((p.y - .01) / T); if (p.vy >= 0 && fr > y1 && cell(ex, fr) === SOLID) p.y = fr * T; } // ступня чуть ниже кромки: встаём на неё, а не тонем
  }
  if (p.slide > 0) p.slide--;
  // вертикаль
  const was = p.ground, py = p.y, ny = p.y + p.vy; p.ground = false; p.onPlat = false; const mv = p.mover; p.mover = null;
  const xa = Math.floor((p.x - BOX_W / 2 + .01) / T), xb = Math.floor((p.x + BOX_W / 2 - .01) / T);
  if (p.vy < 0) { const r = Math.floor((ny - BOX_H) / T); let hit = false; for (let x = xa; x <= xb; x++) if (cell(x, r) === SOLID) hit = true; if (hit) { p.y = (r + 1) * T + BOX_H; p.vy = 0; } else p.y = ny; }
  else {
    p.y = ny;
    for (let r = Math.floor((py - .01) / T); r <= Math.floor(ny / T) && !p.ground; r++) for (let x = xa; x <= xb; x++) { const c = cell(x, r), top = r * T; if ((c === SOLID || (c === PLAT && !p.drop)) && py <= top + .01 && ny >= top) { p.y = top; p.ground = true; p.onPlat = c === PLAT; p.cellK = (s > 0 ? r : -1 - r) * w.W + x; break; } }
    if (s > 0) for (const m of w.movers) if (!p.drop && Math.abs(p.x - m.x) < m.w / 2 + 4 && py - (mv === m ? 0 : m.vy) <= m.y + 3 && p.y >= m.y - 1) { p.y = m.y; p.ground = true; p.onPlat = true; p.mover = m; }
    if (p.ground) { if (p.slam) { p.ev = 'slam'; p.slam = 0; } else if (!was && p.vy > 3) p.ev = 'land'; p.vy = 0; }
  }
  if (s < 0) p.y = -p.y;
}
const gust = (w, z) => (w.t + z.x0) % 320 < 150;
const newBody = (x, y) => ({ x, y, vx: 0, vy: 0, face: 1, ground: false, buf: 0, coy: 0, drop: 0, ride: false, flip: false, mover: null, grav: 1, dj: 0, dash: 0, dashCd: 0, dashAir: 1, wcoy: 0, wdir: 0, lock: 0, slam: 0, slide: 0, cellK: -1 });
function moveMover(m, t) { const a = t / m.per * Math.PI * 2 + (m.ph || 0), nx = m.hx + Math.sin(a) * m.dx, ny = m.hy + Math.sin(a) * m.dy; m.vx = nx - m.x; m.vy = ny - m.y; m.x = nx; m.y = ny; }
function setGrav(p, to) { if (p.grav === to) return false; p.y += to < 0 ? -BOX_H : BOX_H; p.grav = to; p.vy = Math.min(0, -p.vy * .5); p.ground = false; p.mover = null; p.slam = 0; p.dj = 1; return true; }

const NEED = { goat: 1, bat: 1, dush: 1, yeti: 3, ezh: 1, muh: 1, rat: 1, imp: 1, babka: 1 };
function makeWorld(id) {
  const w = LEVELS[id].make(); w.lid = id; w.t = 0; w.beat = 0; w.drunk = 0; w.bridge = {}; w.crumb = {}; w.sw = 0; w.keys = 0; w.ab = w.ab || save.ab; w.movers = []; w.parts = []; w.floats = []; w.shots = []; w.bolts = []; w.rings = []; w.light = 0; w.shake = 0;
  for (const e of w.ents) {
    e.hx = e.x; e.hy = e.y; e.t = Math.floor(rnd(e.x) * 100);
    if (e.type === 'gondola') { e.w = 58; e.vx = e.vy = 0; w.movers.push(e); }
    if (NEED[e.type]) { e.need = NEED[e.type]; e.dir = -1; }
    if (e.type === 'spawn') w.spawn = { x: e.x, y: e.y };
  }
  return w;
}
// Заливка: снять связную группу одинаковых тайлов (дверь, врата, треснувший пол)
function dissolve(w, k, cols) { const t = w.g[k]; if (!t) return; const st = [k]; while (st.length) { const q = st.pop(); if (w.g[q] !== t) continue; w.g[q] = 0; burst(w, (q % w.W) * T + 8, Math.floor(q / w.W) * T + 8, 5, cols, 2.4); st.push(q - 1, q + 1, q - w.W, q + w.W); } remask(w); }
function findTile(w, x, y, t, r) { let best = -1, bd = 1e9; const cx = Math.floor(x / T), cy = Math.floor(y / T); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = cx + i, b = cy + j; if (a < 0 || b < 0 || a >= w.W || b >= w.H) continue; const k = b * w.W + a, d = i * i + j * j; if (w.g[k] === t && d < bd) { bd = d; best = k; } } return best; }

const DUSH = ['Не положено!', 'А каска где?!', 'Это вообще-то опасно!', 'Я буду жаловаться!', 'По инструкции нельзя!', 'Вы нарушаете!', 'Вообще-то...', 'Где пропуск?!'];
const CHEER = ['Хэй!', 'Давай ещё!', 'Огонь!', 'Ля минор!', 'Пляшем!', 'Во даёт!'];
const FOE = { goat: { w: 28, h: 24, s: 'goat' }, bat: { w: 24, h: 16, s: 'bat' }, dush: { w: 16, h: 42, s: 'dush' }, yeti: { w: 36, h: 52, s: 'yeti' }, ezh: { w: 24, h: 18, s: 'ezh' }, muh: { w: 22, h: 28, s: 'muh' }, rat: { w: 26, h: 16, s: 'rat' }, imp: { w: 20, h: 26, s: 'imp' }, babka: { w: 20, h: 40, s: 'babka' } };
const near = (e, p, r) => Math.abs(e.x - p.x) < r && Math.abs(e.y - bot_(p)) < r;
const float = (w, x, y, s, col = '#ffffff', life = 70) => w.floats.push({ x, y, s: tr(s), col, t: 0, life });
function burst(w, x, y, n, cols, sp = 2, g = .1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (.4 + Math.random() * .8); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g, c: cols[i % cols.length], t: 0, life: 25 + Math.random() * 25, s: 1 + (i % 3 ? 1 : 0) }); } }
function note(w, x, y, col) { w.parts.push({ x, y, vx: Math.random() - .5, vy: -.6 - Math.random() * .5, g: 0, c: col || ['#ffd84a', '#ff6fa0', '#5fe0e8'][Math.floor(Math.random() * 3)], t: 0, life: 50, note: 1 }); }
// Рядом с героем? Для предметов: по центру тела
const reach = (e, p, r, h = 12) => Math.abs(e.x - p.x) < r && Math.abs(e.y - h - mid(p)) < r;
function charm(e, w, n) { // n — сила удара; true, если враг сдался
  const f = FOE[e.type]; e.need -= n; if (e.need > 0) { float(w, e.x, e.y - f.h - 14, 'Громче!', '#ffffff', 40); return false; }
  e.charm = 1; e.t = 0; if (e.type !== 'yeti') e.hx = e.x; if (e.type === 'muh') e.y = e.hy; Sound.sfx.charm(); float(w, e.x, e.y - f.h - 14, CHEER[Math.floor(Math.random() * CHEER.length)], '#ffd84a', 60); burst(w, e.x, e.y - f.h / 2, 14, ['#ff6fa0', '#ffd84a', '#5fe0e8'], 2.4); G.gain(2, e.x, e.y - f.h); return true;
}
// Слышит ли враг музыку: вахтёрша закрыта подносом спереди, чёртик затыкает уши, когда на него смотрят
function hears(e, w, x) { if (e.type === 'babka' && Math.sign(x - e.x) === e.dir) { float(w, e.x, e.y - 56, ['Поднос держит!', 'Со спины зайди!'][e.t & 1], '#ffffff', 50); Sound.sfx.clank(); return false; } if (e.type === 'imp' && e.shy) { float(w, e.x, e.y - 46, 'Не слышу! Ла-ла-ла!', '#ffb0d0', 50); return false; } return true; }

// Логика сущности за тик. G — игра (герой, урон, реплики)
function stepEnt(e, w, G) {
  const p = G.p; e.t++; const rest = (e.type === 'dush' || e.type === 'yeti' || e.type === 'imp') && w.ents.some(q => q.lit && near(q, p, 44)); // у костра не трогают
  if (e.charm) { // пляшет: безобиден и работает батутом
    if (e.type === 'yeti') e.x += clamp(e.hx - e.x, -1, 1);
    if (e.t % 34 === 0 && near(e, p, 260)) note(w, e.x, e.y - 30); e.boing = Math.max(0, (e.boing || 0) - 1);
    const f = FOE[e.type], top = e.y - f.h; if (p.grav > 0 && p.vy > 0 && !p.ride && Math.abs(p.x - e.x) < f.w / 2 + 9 && p.y > top - 2 && p.y - p.vy < top + 10) { p.vy = -9.6; p.y = p.camY = top - 2; p.ground = false; p.jumping = false; p.slam = 0; p.dj = 1; p.dashAir = 1; e.boing = 12; Sound.sfx.boing(); G.stat.boings++; burst(w, p.x, p.y, 6, ['#ffffff', '#ffd84a'], 1.5); }
    return;
  }
  const hurtBox = (bw, bh) => Math.abs(p.x - e.x) < (bw + BOX_W) / 2 - 2 && bot_(p) > e.y - bh + 4 && top_(p) < e.y - 2;
  const touch = spiky => { const f = FOE[e.type]; if (!hurtBox(f.w, f.h)) return; if (p.grav > 0 && p.vy > 1 && p.y < e.y - f.h + 16) { if (p.slam) { p.slam = 0; p.vy = -6; w.shake = 5; Sound.sfx.slam(); charm(e, w, 2); return; } if (!spiky) { p.vy = -5; p.jumping = false; p.dj = 1; Sound.sfx.pop(); float(w, e.x, e.y - f.h - 14, 'А вежливо?', '#ffffff'); return; } } if (p.dash > 0) return; G.hurt(e.x); };
  switch (e.type) {
    case 'goat': case 'ezh': {
      const ez = e.type === 'ezh', lo = e.hx - (e.a || 3) * T, hi = e.hx + (e.b || 3) * T, see = Math.abs(p.x - e.x) < (ez ? 130 : 105) && Math.abs(p.y - e.y) < 40;
      if (e.wind) { if (--e.wind === 0) { e.rush = ez ? 110 : 70; e.dir = Math.sign(p.x - e.x) || 1; } } else if (e.rush) { e.rush--; e.x += e.dir * (ez ? 2.7 : 2.1); if (e.x < lo || e.x > hi) { e.x = clamp(e.x, lo, hi); if (ez && e.rush > 20) e.dir = -e.dir; else { e.rush = 0; e.cool = 80; } } } else if (e.cool > 0) e.cool--;
      else if (see) { e.wind = ez ? 40 : 32; e.dir = Math.sign(p.x - e.x) || 1; float(w, e.x, e.y - 38, '!', '#ff5a4a', 30); } else { e.x += e.dir * .5; if (e.x < lo) e.dir = 1; if (e.x > hi) e.dir = -1; }
      touch(ez); break;
    }
    case 'rat': { const lo = e.hx - (e.a || 5) * T, hi = e.hx + (e.b || 5) * T; e.x += e.dir * 1.5; if (e.x < lo) e.dir = 1; if (e.x > hi) e.dir = -1; touch(); break; }
    case 'muh': { const bt = Math.floor(w.beat / 2); e.vy = (e.vy || 0) + .3; e.y += e.vy; if (e.y >= e.hy) { e.y = e.hy; e.vy = 0; if (bt !== e.bt) { e.bt = bt; e.vy = -5.6; e.go = near(e, p, 150) ? clamp((p.x - e.x) / 30, -1.2, 1.2) : (bt & 1 ? .8 : -.8); } else e.go = 0; } e.x = clamp(e.x + (e.go || 0), e.hx - (e.a || 4) * T, e.hx + (e.b || 4) * T); e.dir = Math.sign(p.x - e.x) || 1; touch(); break; }
    case 'imp': { const dx = p.x - e.x, dy = mid(p) + 14 - e.y, l = Math.hypot(dx, dy) || 1; e.shy = p.face === Math.sign(e.x - p.x); e.dir = Math.sign(dx) || 1; if (l < 230 && !rest) { if (!e.shy) { e.x += dx / l * .95; e.y += dy / l * .95; } } else { e.x += clamp(e.hx - e.x, -.5, .5); e.y += clamp(e.hy - e.y, -.5, .5); } touch(); break; }
    case 'babka': { const s = Math.sign(p.x - e.x) || 1; if (s !== e.dir) { if ((e.turn = (e.turn || 0) + 1) > 46) { e.dir = s; e.turn = 0; } } else e.turn = 0; if (Math.abs(p.x - e.x) < 170 && Math.abs(p.y - e.y) < 60) { if (e.t % 220 === 0) float(w, e.x, e.y - 56, ['Бахилы!', 'Куда по мытому?!', 'Приём окончен!'][Math.floor(e.t / 220) % 3], '#ffe0c0', 80); const nx = e.x + e.dir * .75; if (Math.abs(nx - e.hx) < (e.a || 5) * T) e.x = nx; } touch(true); break; }
    case 'bat': if (!e.still) { e.x = e.hx + Math.sin(e.t / 60) * 34; e.dir = Math.cos(e.t / 60) > 0 ? 1 : -1; } e.y = e.hy + Math.sin(e.t / 22) * (e.still ? 4 : 12); touch(); break;
    case 'dush': {
      e.dir = p.x > e.x ? 1 : -1; const d = Math.abs(p.x - e.x); if (e.atk) e.atk--;
      if (!rest && d < 210 && Math.abs(p.y - e.y) < 70 && (e.load = (e.load || 0) + 1) > 105) { e.load = 1; e.atk = 24; Sound.sfx.throw(); w.shots.push({ k: 'paper', x: e.x + e.dir * 16, y: e.y - 26, vx: e.dir * 1.7, vy: 0, t: 0 }); if (Math.random() < .7) float(w, e.x, e.y - 58, DUSH[Math.floor(Math.random() * DUSH.length)], '#ffe0c0', 80); }
      touch(); break;
    }
    case 'yeti': {
      const d = p.x - e.x; e.dir = Math.sign(d) || 1; if (e.atk) e.atk--;
      if (!rest && Math.abs(d) < 230 && Math.abs(p.y - e.y) < 120 && (e.load = (e.load || 40) + 1) > 120) { e.load = 1; e.atk = 22; Sound.sfx.throw(); w.shots.push({ k: 'snow', x: e.x + e.dir * 22, y: e.y - 52, vx: clamp(d / 55, -3, 3), vy: -3.6, g: .13, t: 0 }); }
      if (Math.abs(e.x - e.hx) < 40 || Math.sign(e.hx - e.x) === e.dir) e.x += e.dir * .25; touch(); break;
    }
    case 'pick': if (!e.got && reach(e, p, 19, 6)) { e.got = 1; G.gain(1, e.x, e.y - 6, true); } break;
    case 'sloth': if (!e.got && reach(e, p, 22)) { e.got = 1; G.gotSloth(e); } break;
    case 'meat': if (!e.got && reach(e, p, 22, 8)) { e.got = 1; G.gotMeat(e); } break;
    case 'key': if (!e.got && reach(e, p, 20, 8)) { e.got = 1; w.keys++; Sound.sfx.key(); float(w, e.x, e.y - 34, 'Ключ!', '#ffd84a', 80); burst(w, e.x, e.y - 8, 16, ['#ffd84a', '#ffffff']); } break;
    case 'chest': if (!e.got && p.ground && reach(e, p, 20)) { e.got = 1; G.power(e.item || 'solo'); } break;
    case 'lever': break;
    case 'bottle': case 'pickle': if (e.gone) { if (--e.gone === 0) burst(w, e.x, e.y - 12, 6, ['#ffffff']); } else if (reach(e, p, 20)) { if (e.type === 'bottle' ? G.addFlask() : G.heal()) { e.gone = 600; Sound.sfx.item(); burst(w, e.x, e.y - 12, 10, ['#ffd84a', '#ffffff', '#6cba3c']); } } break;
    case 'fire': if (!e.lit && near(e, p, 26)) { for (const o of w.ents) if (o.type === 'fire') o.lit = 0; e.lit = 1; w.spawn = { x: e.x, y: e.y }; Play.keep(); G.hp = G.maxHp(); if (G.flasks < 1) G.flasks = 1; Sound.sfx.fire(); float(w, e.x, e.y - 50, 'Привал!', '#ffd84a', 90); burst(w, e.x, e.y - 14, 18, ['#ffb830', '#f4602a', '#fff4a8'], 2.4); } break;
    case 'say': if (!e.done && Math.abs(p.x - e.x) < 14 && Math.abs(p.y - e.y) < 90) { e.done = 1; G.say(e.who, e.text); } break;
    case 'busk': case 'sign': case 'npc': e.show = Math.abs(p.x - e.x) < (e.type === 'npc' ? 26 : 34) && Math.abs(p.y - e.y) < 50 ? Math.min(1, (e.show || 0) + .12) : Math.max(0, (e.show || 0) - .12); break;
    case 'stal': case 'ice':
      if (e.st === undefined) { e.st = 0; e.y = e.hy + 28; } if (e.st === 0 && Math.abs(p.x - e.x) < 24 && p.y > e.y && p.y < e.y + 230) { e.st = 1; e.k = 26; }
      else if (e.st === 1 && --e.k <= 0) { e.st = 2; e.vy = 0; } else if (e.st === 2) { e.vy = Math.min(6, e.vy + .3); e.y += e.vy; if (hurtBox(10, 26)) G.hurt(e.x); if (cellAt(w, Math.floor(e.x / T), Math.floor(e.y / T)) === SOLID || e.y > e.hy + 400) { e.st = 3; e.k = 170; Sound.sfx.land(); burst(w, e.x, e.y - 6, 12, e.type === 'ice' ? ['#ffffff', '#bfe4fc'] : ['#8a6a9c', '#5c4274']); } } else if (e.st === 3 && --e.k <= 0) { e.st = 0; e.y = e.hy + 28; } break;
    case 'saw': { const a = w.t / (e.per || 160) * Math.PI * 2 + (e.ph || 0); e.x = e.hx + Math.sin(a) * (e.dx || 0); e.y = e.hy + Math.sin(a) * (e.dy || 0); if (Math.hypot(p.x - e.x, mid(p) - e.y) < 26 && Math.abs(p.x - e.x) < 20) G.hurt(e.x); break; }
    case 'vent': { const q = (w.beat + (e.ph || 0)) % 4; e.on = q >= 2; e.warn = q >= 1.2 && q < 2; const h = (e.h || 4) * T; if (e.on) { if (e.t % 2 === 0) w.parts.push({ x: e.x + (Math.random() - .5) * 12, y: e.y - 8, vx: (Math.random() - .5) * .6, vy: -h / 22, g: 0, c: ['#ffffff', '#d0e4f0'][e.t >> 1 & 1], t: 0, life: 20, s: 4 }); if (Math.abs(p.x - e.x) < 14 && bot_(p) > e.y - h && top_(p) < e.y) G.hurt(e.x); } break; }
    case 'spring': e.boing = Math.max(0, (e.boing || 0) - 1); if (p.grav > 0 && p.vy > 0 && Math.abs(p.x - e.x) < 20 && p.y > e.y - 22 && p.y - p.vy < e.y - 8) { p.vy = -(e.pow || 10.4); p.y = p.camY = e.y - 22; p.ground = false; p.jumping = false; p.slam = 0; p.dj = 1; p.dashAir = 1; e.boing = 12; Sound.sfx.boing(); } break;
    case 'flip': if (e.cd > 0) e.cd--; else if (Math.abs(p.x - e.x) < 14 && Math.abs(mid(p) - (e.y - 20)) < 34 && setGrav(p, e.to)) { e.cd = 30; Sound.sfx.flip(); burst(w, p.x, mid(p), 16, ['#c89aff', '#ffd84a', '#5fe0e8'], 2.6, 0); } break;
    case 'barrels': if (Math.abs(p.x - e.x) < 420 && Math.abs(p.y - e.y) < 330 && e.t % (e.per || 190) === 0) w.shots.push({ k: 'barrel', x: e.x, y: e.y - 14, vx: e.dir2 * 1.6, vy: 0, t: 0, hard: 1 }); break;
    case 'rock': if (!e.hit && hurtBox(20, 18)) { if (p.ride) { e.hit = 1; w.ava -= 52; w.shake = 10; Sound.sfx.hurt(); burst(w, e.x, e.y - 8, 16, ['#8a92b8', '#ffffff']); float(w, p.x, p.y - 60, 'Мееее!', '#ffffff'); } else G.hurt(e.x); } break;
    case 'ridegoat': if (!p.ride && !e.used && p.x > e.x - 10 && p.x < e.x + 60 && Math.abs(p.y - e.y) < 160) { e.used = 1; G.startRide(); } break;
    case 'rideend': if (p.ride && p.x > e.x) G.endRide(); break;
    case 'exit': if (!e.used && p.ground && Math.abs(p.x - e.x) < 18 && Math.abs(p.y - e.y) < 20) { e.used = 1; G.finish(); } break;
  }
}
// Удар по струнам (или молния) задел механизм
function ringHit(e, w, G, ok) {
  if (e.type === 'crystal') { w.bridge[e.id] = ok ? 480 : 360; Sound.sfx.crystal(); burst(w, e.x, e.y - 20, 14, ['#8ff8f0', '#ffffff']); }
  if (e.type === 'lever') { const p = G.p, xs = [p.x - 6, p.x + 6], ys = [top_(p) + 1, mid(p), bot_(p) - 1]; if (xs.some(x => ys.some(y => [SW_A, SW_B].includes(w.g[Math.floor(y / T) * w.W + Math.floor(x / T)])))) return; w.sw ^= 1; Sound.sfx.clank(); w.shake = 4; burst(w, e.x, e.y - 14, 14, w.sw ? ['#4ac8f0', '#ffffff'] : ['#ff5f5f', '#ffffff']); }
  if (e.type === 'gate' && !e.open) { e.n = ok ? (e.n || 0) + 1 : 0; if (e.n >= 3) { e.open = 1; const k = findTile(w, e.x, e.y, GATE, 8); if (k >= 0) dissolve(w, k, ['#b89aec', '#ffd84a']); Sound.sfx.door(); w.shake = 8; } else if (!ok) { Sound.sfx.bad(); float(w, e.x, e.y - 40, 'Мимо такта!', '#ff9a9a', 50); } }
}

function img(c, i, x, y, flip, sx = 1, sy = 1) { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(flip ? -sx : sx, sy); c.drawImage(i, -Math.floor(i.width / 2), -i.height); c.restore(); }
// Кадр врага: пляшет строго в долю
function foeFrame(e, w) {
  const a = ART[FOE[e.type].s]; if (e.charm) return a.dance[Math.floor(w.beat) & 1];
  switch (e.type) {
    case 'goat': return e.wind || e.rush ? a.mad[(e.t >> 2) & 1] : a.walk[(e.t >> 3) & 3]; case 'ezh': return e.wind || e.rush ? a.roll[(e.t >> 1) % 3] : a.walk[(e.t >> 3) & 1]; case 'bat': return a.fly[(e.t >> 2) & 3];
    case 'rat': return a.walk[(e.t >> 2) & 1]; case 'muh': return e.y < e.hy ? a.air[0] : a.idle[w.beat % 2 > 1.5 ? 1 : 0]; case 'imp': return e.shy ? a.shy[0] : a.fly[(e.t >> 3) & 1]; case 'babka': return a.walk[(e.t >> 3) & 1];
    default: return e.atk ? a.attack[0] : a.idle[(e.t >> 5) & 1];
  }
}
function drawEnt(c, e, w) {
  const b = w.beat % 1, hop = Math.abs(Math.sin(w.beat * Math.PI));
  if (FOE[e.type]) {
    const fly = e.type === 'bat' || e.type === 'imp', sq = e.boing ? 1 - e.boing / 12 * .4 : e.charm ? 1 - (b < .25 ? .12 : 0) : 1;
    img(c, foeFrame(e, w), e.x + (e.wind ? (e.t & 2) - 1 : 0), e.y + (fly ? 6 : 1) - (e.charm && !fly ? hop * 3 : 0), (e.charm ? (Math.floor(w.beat / 4) & 1 ? 1 : -1) : e.dir) < 0, 2 - sq, sq);
    if (e.type === 'yeti' && !e.charm && e.need < 3) for (let i = 0; i < 3; i++) { c.fillStyle = i < 3 - e.need ? '#ffd84a' : '#3a3050'; c.fillRect(Math.round(e.x) - 12 + i * 9, Math.round(e.y) - 70, 6, 3); } return;
  }
  const bob = Math.sin(e.t / 16) * 2;
  switch (e.type) {
    case 'pick': if (!e.got) img(c, ART.pick[(w.t >> 3) + (e.x >> 4) & 3], e.x, e.y - 1); break;
    case 'meat': if (!e.got) img(c, ART.meat, e.x, e.y - 3 + bob); break; case 'key': if (!e.got) img(c, ART.key, e.x, e.y - 3 + bob); break;
    case 'chest': img(c, ART.chest[e.got ? 1 : 0], e.x, e.y + 1); break; case 'lever': img(c, ART.lever[w.sw ? 1 : 0], e.x, e.y + 1); break;
    case 'spring': img(c, ART.spring[e.boing > 6 ? 1 : 0], e.x, e.y + 1); break; case 'flip': img(c, ART.flip[(e.t >> 3) % 3], e.x, e.y); break; case 'vent': img(c, ART.vent, e.x, e.y + 1); if (e.warn && e.t & 2) { c.fillStyle = '#ffffff'; c.fillRect(e.x - 3, e.y - 14, 2, 4); c.fillRect(e.x + 3, e.y - 17, 2, 4); } break;
    case 'saw': { c.fillStyle = 'rgba(12,10,16,.4)'; const n = Math.max(2, Math.round((Math.abs(e.dx || 0) + Math.abs(e.dy || 0)) / 8)); for (let i = -n; i <= n; i++) c.fillRect(Math.round(e.hx + (e.dx || 0) * i / n) - 1, Math.round(e.hy + (e.dy || 0) * i / n) - 1, 2, 2); img(c, ART.saw[(w.t >> 1) & 1], e.x, e.y + 20); break; }
    case 'gate': if (!e.open) { img(c, ART.guitarIcon, e.x, e.y - 14 + bob); for (let i = 0; i < 3; i++) { c.fillStyle = i < (e.n || 0) ? '#ffd84a' : '#2a1c40'; c.fillRect(Math.round(e.x) - 11 + i * 8, Math.round(e.y) - 8, 6, 5); } } break;
    case 'barrels': img(c, ART.barrel[0], e.x, e.y + 1); break;
    case 'sloth': if (!e.got) { c.globalAlpha = (save.sloths[w.lid] || []).includes(e.id) ? .45 : 1; const y = e.y - 3 + Math.sin(e.t / 18) * 2; img(c, ART.sloth[Math.floor(w.beat) & 1], e.x, y); c.globalAlpha = 1; if (e.t % 40 < 8) { c.fillStyle = '#ffffff'; const k = e.t % 40; c.fillRect(Math.round(e.x) + 10, Math.round(y) - 26, 1, 5); c.fillRect(Math.round(e.x) + 8, Math.round(y) - 24, 5, 1); } } break;
    case 'bottle': case 'pickle': if (!e.gone) img(c, ART[e.type], e.x, e.y - 3 + bob); else if (e.gone < 90 && e.gone & 4) { c.globalAlpha = .4; img(c, ART[e.type], e.x, e.y - 3); c.globalAlpha = 1; } break;
    case 'fire': img(c, ART.fire[e.lit ? 1 + ((e.t >> 3) & 1) : 0], e.x, e.y + 1); break;
    case 'crystal': img(c, ART.crystal[w.bridge[e.id] > 0 ? 1 : 0], e.x, e.y + 1); break;
    case 'sign': img(c, ART.sign, e.x, e.y + 1); break; case 'npc': e.draw(c, e, w); break; case 'busk': img(c, ART.amp[w.beat % 1 < .3 ? 1 : 0], e.x, e.y + 1); if (!Busk.seen(w.lid)) text(c, '♪', e.x, e.y - 44 - Math.round(Math.abs(Math.sin(e.t / 14)) * 6), '#ffd84a', { align: 'center', line: INK }); break;
    case 'tent': img(c, ART.tent, e.x, e.y + 1); break; case 'bush': img(c, ART.bush, e.x, e.y + 3); break; case 'mush': img(c, ART.mush, e.x, e.y + 1); break; case 'snowpine': img(c, ART.pine[2], e.x, e.y + 2); break; case 'stall': img(c, ART.stall, e.x, e.y + 1); break;
    case 'stal': case 'ice': if (e.st !== 3) img(c, e.type === 'ice' ? ART.icicle : ART.stalactite, e.x + (e.st === 1 ? (e.k & 2) - 1 : 0), e.y || 0); break;
    case 'rock': if (!e.hit) img(c, ART.rock, e.x, e.y + 2); break;
    case 'ridegoat': if (!e.used) { img(c, ART.goat.walk[(e.t >> 4) & 1], e.x, e.y + 1); text(c, '!', e.x, e.y - 44 + bob, '#ffd84a', { line: INK, align: 'center' }); } break;
    case 'camper': img(c, ART.sloth[Math.floor(w.beat + e.i * .5) & 1], e.x, e.y + 1 - Math.round(Math.abs(Math.sin((w.beat + e.i * .37) * Math.PI)) * 4)); break;
    case 'gondola': c.fillStyle = '#1a1830'; if (e.dx) c.fillRect(Math.round(e.x) - 200, Math.round(e.y) - 14, 400, 1); else c.fillRect(Math.round(e.x), Math.round(e.y) - 300, 1, 290); img(c, ART.gondola, e.x, e.y + 45); break;
    case 'exit': img(c, ART.amp[b < .3 ? 1 : 0], e.x + 14, e.y + 1); img(c, ART.amp[b < .3 ? 1 : 0], e.x + 14, e.y - 34); if ((e.t >> 4) & 1) img(c, ART.guitarIcon, e.x - 8, e.y - 44); break;
  }
}
